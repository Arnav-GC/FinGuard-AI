import pytest
from app.services.fraud_engine import FraudEngine
from datetime import datetime, timedelta

def test_normal_transaction_cleared():
    tx = {
        "amount": 450.0,
        "location": "Mumbai, India",
        "timestamp": datetime.utcnow()
    }
    recent = []
    res = FraudEngine.evaluate_transaction(tx, recent)
    assert res["status"] == "cleared"
    assert res["severity"] == "low"
    assert res["risk_score"] < 35.0

def test_geographic_impossibility_flagged():
    now = datetime.utcnow()
    recent = [{
        "amount": 2500.0,
        "location": "Mumbai, India",
        "timestamp": now - timedelta(minutes=45)
    }]
    tx = {
        "amount": 120000.0,
        "location": "Lagos, Nigeria",
        "timestamp": now
    }
    res = FraudEngine.evaluate_transaction(tx, recent)
    assert res["status"] in ["flagged", "blocked"]
    assert res["severity"] in ["high", "critical"]
    assert any("Geographic Impossibility" in f for f in res["risk_factors"])

def test_odd_hour_anomaly():
    night_time = datetime(2026, 11, 20, 3, 15, 0) # 3:15 AM
    tx = {
        "amount": 65000.0,
        "location": "Mumbai, India",
        "timestamp": night_time
    }
    res = FraudEngine.evaluate_transaction(tx, [])
    assert any("Odd-Hour" in f for f in res["risk_factors"])
