from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_login_demo_user():
    response = client.post("/api/auth/login", json={
        "email": "demo@finguard.ai",
        "password": "finguard2026"
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["email"] == "demo@finguard.ai"

def test_get_finance_analytics():
    # Login first
    login_res = client.post("/api/auth/login", json={
        "email": "demo@finguard.ai",
        "password": "finguard2026"
    })
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    response = client.get("/api/finance/analytics", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "total_income" in data
    assert "savings_rate" in data
    assert isinstance(data["category_breakdown"], list)

def test_get_registered_tools():
    response = client.get("/api/agents/tools")
    assert response.status_code == 200
    tools = response.json()
    assert "scan_transaction_fraud" in tools
    assert "verify_loan_application" in tools
    assert "extract_pdf_document" in tools
