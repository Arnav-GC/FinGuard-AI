import asyncio
import os
from datetime import datetime, timezone
from unittest.mock import patch

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.config import settings
from app.database import Base, get_db
from app.main import app
from app.routers import demo
from app.services.fraud_engine import FraudEngine
from app.agents.tools import registry
from app.agents.llm_client import llm_client
from app.services import user_excel_store, transaction_excel_store


@pytest.fixture()
def isolated_client(tmp_path):
    db_file = tmp_path / "test_isolated.db"
    engine = create_engine(f"sqlite:///{db_file.as_posix()}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    with TestingSessionLocal() as db:
        demo.create_clean_users(db)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    test_uploads = tmp_path / "uploads"
    test_uploads.mkdir(parents=True, exist_ok=True)

    test_excel = tmp_path / "users_registry.xlsx"
    test_signin_excel = tmp_path / "user_signins_log.xlsx"
    test_tx_excel = tmp_path / "transactions_ledger.xlsx"
    app.dependency_overrides[get_db] = override_get_db
    with (
        patch.object(settings, "UPLOAD_DIR", str(test_uploads)),
        patch.object(user_excel_store, "EXCEL_FILE_PATH", test_excel),
        patch.object(user_excel_store, "SIGNIN_EXCEL_PATH", test_signin_excel),
        patch.object(transaction_excel_store, "TX_EXCEL_PATH", test_tx_excel),
    ):
        with TestClient(app) as c:
            yield c
    app.dependency_overrides.clear()
    engine.dispose()


def _login_headers(client: TestClient, email: str = "demo@finguard.ai", password: str = "finguard2026"):
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_unauthenticated_requests_rejected(isolated_client: TestClient):
    for path in ["/api/auth/me", "/api/finance/records", "/api/fraud/transactions", "/api/loans", "/api/insurance/claims", "/api/agents/logs"]:
        resp = isolated_client.get(path)
        assert resp.status_code == 401, f"Expected 401 on {path}, got {resp.status_code}"


def test_register_cannot_escalate_to_admin(isolated_client: TestClient):
    resp = isolated_client.post(
        "/api/auth/register",
        json={"email": "attacker@example.com", "password": "StrongPassword123!", "full_name": "Test User", "role": "admin"},
    )
    assert resp.status_code == 200
    assert resp.json()["user"]["role"] == "user"


def test_cors_allows_vite_origin_and_blocks_wildcard(isolated_client: TestClient):
    resp = isolated_client.options(
        "/api/health",
        headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": "GET"},
    )
    assert resp.status_code == 200
    assert resp.headers.get("access-control-allow-origin") == "http://localhost:5173"
    assert resp.headers.get("access-control-allow-origin") != "*"


def test_health_reports_effective_mock_mode(isolated_client: TestClient):
    with patch.object(settings, "MOCK_AI_MODE", False), patch.object(settings, "GEMINI_API_KEY", ""):
        resp = isolated_client.get("/api/health")
        assert resp.status_code == 200
        data = resp.json()
        assert data["mock_ai_mode"] is True
        assert data["gemini_configured"] is False
        assert data["ai_provider"] == "deterministic_mock"


def test_gemini_client_uses_header_and_fallback():
    class FakeResponse:
        def __init__(self, status_code=200, payload=None):
            self.status_code = status_code
            self._payload = payload or {
                "candidates": [{"content": {"parts": [{"text": "Gemini verified financial summary."}]}}]
            }

        def json(self):
            return self._payload

    class FakeAsyncClient:
        last_request = None
        next_status_code = 200

        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return False

        async def post(self, url, headers=None, json=None):
            FakeAsyncClient.last_request = {"url": url, "headers": headers, "json": json}
            return FakeResponse(status_code=FakeAsyncClient.next_status_code)

    with patch.object(settings, "MOCK_AI_MODE", False), patch.object(settings, "GEMINI_API_KEY", "test-secret-key-123"), patch.object(settings, "GEMINI_MODEL", "gemini-2.5-flash"), patch("app.agents.llm_client.httpx.AsyncClient", FakeAsyncClient):
        FakeAsyncClient.next_status_code = 200
        res = asyncio.run(llm_client.generate_structured_response("sys", "Check my budget"))
        assert res["ai_mode"] == "gemini"
        assert res["used_real_ai"] is True
        assert "test-secret-key-123" not in FakeAsyncClient.last_request["url"]
        assert FakeAsyncClient.last_request["headers"]["x-goog-api-key"] == "test-secret-key-123"

        FakeAsyncClient.next_status_code = 500
        fallback_res = asyncio.run(
            llm_client.generate_structured_response("sys", "Check my budget", deterministic_summary="Deterministic summary")
        )
        assert fallback_res["ai_mode"] == "fallback_mock"
        assert fallback_res["used_real_ai"] is False
        assert fallback_res["text"] == "Deterministic summary"


def test_finpilot_month_scoped_budgets_and_goals(isolated_client: TestClient):
    headers = _login_headers(isolated_client)
    current_ym = datetime.now(timezone.utc).strftime("%Y-%m")

    # Add income and expenses across two months
    r1 = isolated_client.post("/api/finance/records", json={"record_type": "income", "category": "Salary", "amount": 100000, "date": f"{current_ym}-05T10:00:00"}, headers=headers)
    r2 = isolated_client.post("/api/finance/records", json={"record_type": "expense", "category": "Groceries", "amount": 8000, "date": f"{current_ym}-10T10:00:00"}, headers=headers)
    r3 = isolated_client.post("/api/finance/records", json={"record_type": "expense", "category": "Groceries", "amount": 12000, "date": "2025-01-10T10:00:00"}, headers=headers)
    assert r1.status_code == 200 and r2.status_code == 200 and r3.status_code == 200

    b1 = isolated_client.post("/api/finance/budgets", json={"category": "Groceries", "monthly_limit": 10000, "month": current_ym}, headers=headers)
    assert b1.status_code == 200

    analytics = isolated_client.get("/api/finance/analytics", headers=headers).json()
    assert analytics["total_income"] == 100000.0
    assert analytics["total_expense"] == 20000.0
    # Budget for current month should count only 8000 (80%), not 20000 across all months
    groceries_budget = [b for b in analytics["budget_utilization"] if b["category"] == "Groceries"][0]
    assert groceries_budget["spent"] == 8000.0
    assert groceries_budget["status"] == "warning"

    # Goal creation & progress update
    g = isolated_client.post("/api/finance/goals", json={"title": "Emergency Fund", "target_amount": 50000, "current_amount": 10000}, headers=headers)
    assert g.status_code == 200
    gid = g.json()["id"]
    g_upd = isolated_client.patch(f"/api/finance/goals/{gid}", json={"current_amount": 50000}, headers=headers)
    assert g_upd.status_code == 200
    assert g_upd.json()["status"] == "achieved"


def test_fraudshield_timezone_iso_and_simulation_flow(isolated_client: TestClient):
    # Direct timezone-aware ISO check (previously raised TypeError)
    res = FraudEngine.evaluate_transaction(
        {"amount": 120000.0, "location": "Lagos, Nigeria", "timestamp": "2026-11-25T16:00:00Z"},
        [{"amount": 1000.0, "location": "Mumbai, India", "timestamp": datetime(2026, 11, 25, 15, 30, 0)}],
    )
    assert res["status"] in ("flagged", "blocked")

    headers = _login_headers(isolated_client)
    sim = isolated_client.post("/api/fraud/simulate", headers=headers)
    assert sim.status_code == 200
    assert sim.json()["count"] == 4

    alerts = isolated_client.get("/api/fraud/alerts", headers=headers).json()
    assert len(alerts) >= 1
    res_alert = isolated_client.patch(f"/api/fraud/alerts/{alerts[0]['id']}/resolve", json={"status": "false_positive"}, headers=headers)
    assert res_alert.status_code == 200
    assert res_alert.json()["status"] == "false_positive"


def test_loanlens_zero_doc_warning_and_full_pdf_verification_and_rbac(isolated_client: TestClient):
    user_headers = _login_headers(isolated_client, "demo@finguard.ai", "finguard2026")
    reviewer_headers = _login_headers(isolated_client, "underwriter@finguard.ai", "finguard2026")

    # 1. Loan without documents MUST NOT pass income verification
    no_doc_res = registry.execute(
        "verify_loan_application",
        declared_income=125000.0,
        extracted_salary=0.0,
        declared_emis=15000.0,
        requested_amount=500000.0,
        tenure_months=36,
    )["result"]
    assert no_doc_res["verification_score"] < 80.0
    assert any(c["status"] == "warning" and c["check_name"] == "Income Verification" for c in no_doc_res["checks"])

    # 2. Full LoanLens lifecycle using sample PDFs
    loan = isolated_client.post(
        "/api/loans",
        json={
            "applicant_name": "Arnav Sharma",
            "loan_type": "Personal Loan",
            "requested_amount": 500000,
            "tenure_months": 36,
            "declared_monthly_income": 125000,
            "current_existing_emis": 15000,
        },
        headers=user_headers,
    )
    assert loan.status_code == 200
    loan_id = loan.json()["id"]

    slip_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../samples/TCS_Salary_Slip_Arnav_Sharma.pdf"))
    assert os.path.exists(slip_path)
    with open(slip_path, "rb") as f:
        up = isolated_client.post(
            f"/api/loans/{loan_id}/upload",
            data={"document_type": "salary_slip"},
            files={"file": ("TCS_Salary_Slip_Arnav_Sharma.pdf", f, "application/pdf")},
            headers=user_headers,
        )
    assert up.status_code == 200
    assert up.json()["extracted_fields"]["gross_salary"] == 125000.0

    ver = isolated_client.post(f"/api/loans/{loan_id}/verify", headers=user_headers)
    assert ver.status_code == 200
    assert ver.json()["verification_score"] >= 80.0
    assert ver.json()["credit_risk_tier"] == "Low"

    # Applicant cannot self-approve
    forbidden = isolated_client.patch(f"/api/loans/{loan_id}/status", json={"status": "approved"}, headers=user_headers)
    assert forbidden.status_code == 403

    # Reviewer can approve
    approved = isolated_client.patch(f"/api/loans/{loan_id}/status", json={"status": "approved", "reviewer_notes": "All docs verified"}, headers=reviewer_headers)
    assert approved.status_code == 200
    assert approved.json()["status"] == "approved"


def test_claimmate_admissibility_and_checklist_toggle(isolated_client: TestClient):
    headers = _login_headers(isolated_client)
    pol = isolated_client.post(
        "/api/insurance/policies",
        json={
            "policy_number": "POL-TEST-101",
            "policy_name": "Optima Secure Health",
            "insurer": "HDFC ERGO",
            "coverage_amount": 1000000,
            "annual_premium": 24000,
        },
        headers=headers,
    )
    assert pol.status_code == 200
    pol_id = pol.json()["id"]

    # Laparoscopic Surgery must NOT be falsely rejected by "Cosmetic surgery" exclusion
    clm = isolated_client.post(
        "/api/insurance/claims",
        json={
            "policy_id": pol_id,
            "hospital_or_garage": "Apollo Hospitals, Mumbai",
            "incident_date": "2026-11-20T10:00:00",
            "claim_amount": 85000,
            "incident_type": "Laparoscopic Surgery",
            "description": "Emergency appendectomy laparoscopic procedure",
        },
        headers=headers,
    )
    assert clm.status_code == 200
    claim_data = clm.json()
    assert claim_data["admissibility_status"] == "Likely Admissible"
    assert len(claim_data["missing_items"]) == 2

    # Toggle one pending item to submitted
    pending_item = claim_data["missing_items"][0]
    toggled = isolated_client.patch(
        f"/api/insurance/claims/{claim_data['id']}/checklist",
        json={"item": pending_item, "submitted": True},
        headers=headers,
    )
    assert toggled.status_code == 200
    assert pending_item not in toggled.json()["missing_items"]


def test_omniaccess_and_orchestrator_mock_honesty(isolated_client: TestClient):
    with patch.object(settings, "MOCK_AI_MODE", True):
        headers = _login_headers(isolated_client)

        simp = isolated_client.post(
            "/api/accessibility/simplify",
            json={"text": "Your FOIR is 34% and copay is zero."},
        )
        assert simp.status_code == 200
        assert "percentage of salary spent on loan installments" in simp.json()["simplified_text"]

        wcag = isolated_client.get("/api/accessibility/wcag-status")
        assert wcag.status_code == 200
        assert wcag.json()["standard"] == "WCAG 2.2 AA"

        chat = isolated_client.post(
            "/api/agents/chat",
            json={"prompt": "Audit my monthly spending and budget utilization", "context_module": "finpilot"},
            headers=headers,
        )
        assert chat.status_code == 200
        body = chat.json()
        assert body["ai_mode"] == "mock"
        assert body["ai_provider"] == "deterministic_mock"
        assert "audit_finances" in body["tools_executed"]

        # Cross-module prompt routing should follow explicit user intent even when initiated from another tab
        cross_chat = isolated_client.post(
            "/api/agents/chat",
            json={"prompt": "Audit my monthly spending and budget utilization", "context_module": "claimmate"},
            headers=headers,
        )
        assert cross_chat.status_code == 200
        cross_body = cross_chat.json()
        assert cross_body["primary_agent"] == "Financial Agent"
        assert "audit_finances" in cross_body["tools_executed"]

        for step_id in (1, 2, 3, 4):
            step_res = isolated_client.post(f"/api/demo/guided-step?step_id={step_id}", headers=headers)
            assert step_res.status_code == 200
            step_body = step_res.json()
            assert step_body["step"] == step_id
            assert step_body["ai_mode"] == "mock"
        assert step_body["ai_provider"] == "deterministic_mock"


def test_excel_registration_and_returning_signin_log(isolated_client: TestClient):
    import openpyxl

    reg = isolated_client.post(
        "/api/auth/register",
        json={
            "full_name": "Returning User",
            "email": "returning@example.com",
            "password": "StrongPassword123!",
        },
    )
    assert reg.status_code == 200
    assert user_excel_store.find_user_in_excel("returning@example.com") is not None

    # 1st sign-in
    login1 = isolated_client.post(
        "/api/auth/login",
        json={"email": "returning@example.com", "password": "StrongPassword123!"},
    )
    assert login1.status_code == 200

    # 2nd sign-in (returning)
    login2 = isolated_client.post(
        "/api/auth/login",
        json={"email": "returning@example.com", "password": "StrongPassword123!"},
    )
    assert login2.status_code == 200

    wb = openpyxl.load_workbook(user_excel_store.SIGNIN_EXCEL_PATH, read_only=True, data_only=True)
    try:
        rows = [
            r for r in wb[user_excel_store.SIGNIN_SHEET_NAME].iter_rows(min_row=2, values_only=True)
            if r and r[2] == "returning@example.com"
        ]
    finally:
        wb.close()

    assert len(rows) == 2
    assert rows[0][4] == 1
    assert rows[0][5] == "First Sign-In"
    assert rows[1][4] == 2
    assert rows[1][5] == "Returning Sign-In"


def test_transactions_excel_logging(isolated_client: TestClient):
    import openpyxl

    reg = isolated_client.post(
        "/api/auth/register",
        json={
            "full_name": "Real Ledger User",
            "email": "realledger@example.com",
            "password": "StrongPassword123!",
        },
    )
    assert reg.status_code == 200
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    # 1. Create a FinPilot financial record
    rec_res = isolated_client.post(
        "/api/finance/records",
        json={"record_type": "income", "category": "Salary", "amount": 95000, "description": "Monthly Salary"},
        headers=headers,
    )
    assert rec_res.status_code == 200
    rec_id = rec_res.json()["id"]

    # 2. Scan a FraudShield transaction
    tx_res = isolated_client.post(
        "/api/fraud/transactions",
        json={"merchant": "Amazon India", "amount": 4200, "category": "Shopping", "location": "Mumbai, India"},
        headers=headers,
    )
    assert tx_res.status_code == 200
    tx_id = tx_res.json()["id"]

    wb = openpyxl.load_workbook(transaction_excel_store.TX_EXCEL_PATH, read_only=True, data_only=True)
    try:
        fin_rows = [
            r for r in wb[transaction_excel_store.FINPILOT_SHEET].iter_rows(min_row=2, values_only=True)
            if r and r[0] == rec_id
        ]
        fraud_rows = [
            r for r in wb[transaction_excel_store.FRAUD_SHEET].iter_rows(min_row=2, values_only=True)
            if r and r[0] == tx_id
        ]
    finally:
        wb.close()

    assert len(fin_rows) == 1
    assert fin_rows[0][3] == "INCOME"
    assert fin_rows[0][5] == 95000.0

    assert len(fraud_rows) == 1
    assert fraud_rows[0][4] == "Amazon India"
    assert fraud_rows[0][6] == 4200.0

    # 3. Verify per-user Excel export endpoint
    export_res = isolated_client.get("/api/finance/export-excel", headers=headers)
    assert export_res.status_code == 200
    assert "spreadsheetml.sheet" in export_res.headers.get("content-type", "")
