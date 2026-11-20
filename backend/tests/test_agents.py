import asyncio
from app.agents.tools import registry
from app.agents.orchestrator import CentralOrchestratorAgent

def test_tool_registry_execution():
    res = registry.execute("simplify_financial_text", text="The debt-to-income ratio indicates liquidity surplus.")
    assert "simplified_text" in res["result"]
    assert len(res["result"]["jargon_terms_explained"]) > 0

def test_loan_verification_tool():
    res = registry.execute(
        "verify_loan_application",
        declared_income=100000.0,
        extracted_salary=98000.0,
        declared_emis=15000.0,
        requested_amount=400000.0,
        tenure_months=36,
        pan_slip="ABCDE1234F",
        pan_itr="ABCDE1234F"
    )
    data = res["result"]
    assert data["verification_score"] >= 70.0
    assert data["credit_risk_tier"] in ["Low", "Moderate"]
    assert data["projected_foir"] < 50.0

def test_orchestrator_routing():
    orch = CentralOrchestratorAgent()
    resp = asyncio.run(orch.handle_user_query("Check whether this transaction is fraudulent or suspicious"))
    assert resp["primary_agent"] == "Fraud Detection Agent"
    assert "scan_transaction_fraud" in resp["tools_executed"]
    assert len(resp["plain_language_explanation"]) > 0
