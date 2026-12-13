import math
from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.fraud import Transaction, FraudAlert
from app.models.agent_log import Notification
from app.schemas.fraud import (
    TransactionCreate, TransactionResponse, FraudAlertResponse, FraudAlertResolution
)
from app.routers.auth import get_current_user
from app.services.fraud_engine import FraudEngine
from app.services.transaction_excel_store import (
    append_fraud_transaction_to_excel,
    update_fraud_transaction_status_in_excel,
)

router = APIRouter(prefix="/fraud", tags=["FraudShield (Fraud Detection)"])


def utcnow_naive() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


@router.get("/transactions", response_model=List[TransactionResponse])
def get_transactions(
    status_filter: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Transaction).filter(Transaction.user_id == current_user.id)
    if status_filter:
        query = query.filter(Transaction.status == status_filter)
    return query.order_by(Transaction.timestamp.desc()).limit(100).all()


@router.post("/transactions", response_model=TransactionResponse)
def create_and_scan_transaction(
    tx_in: TransactionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    recent = (
        db.query(Transaction)
        .filter(Transaction.user_id == current_user.id)
        .order_by(Transaction.timestamp.desc())
        .limit(20)
        .all()
    )
    recent_dicts = [{"amount": t.amount, "location": t.location, "timestamp": t.timestamp} for t in recent]

    new_dict = tx_in.model_dump()
    new_dict["timestamp"] = utcnow_naive()

    if len(recent) >= 2:
        amounts = [t.amount for t in recent]
        user_avg = sum(amounts) / len(amounts)
        variance = sum((x - user_avg) ** 2 for x in amounts) / len(amounts)
        user_std = math.sqrt(variance) if variance > 0 else max(user_avg * 0.3, 100.0)
    else:
        user_avg = tx_in.amount
        user_std = max(tx_in.amount * 0.4, 500.0)

    eval_res = FraudEngine.evaluate_transaction(
        new_tx=new_dict,
        recent_transactions=recent_dicts,
        user_baseline_avg=user_avg,
        user_baseline_std=user_std,
    )

    tx = Transaction(
        user_id=current_user.id,
        account_number=tx_in.account_number or "SB-883920194",
        merchant=tx_in.merchant,
        category=tx_in.category or "Retail",
        amount=tx_in.amount,
        timestamp=new_dict["timestamp"],
        location=tx_in.location or "Mumbai, India",
        ip_address=tx_in.ip_address or "103.21.144.10",
        device_fingerprint=tx_in.device_fingerprint or "Chrome_Win11_DeviceA",
        risk_score=eval_res["risk_score"],
        status=eval_res["status"],
        risk_factors=eval_res["risk_factors"],
        is_synthetic=tx_in.is_synthetic or False,
    )
    db.add(tx)
    db.commit()
    db.refresh(tx)

    if not tx.is_synthetic and (current_user.email or "").strip().lower() not in {"demo@finguard.ai", "underwriter@finguard.ai"}:
        append_fraud_transaction_to_excel(
            transaction_id=tx.id,
            user_id=current_user.id,
            user_email=current_user.email,
            account_number=tx.account_number,
            merchant=tx.merchant,
            category=tx.category,
            amount=tx.amount,
            location=tx.location,
            status=tx.status,
            risk_score=tx.risk_score,
            risk_factors=tx.risk_factors,
            timestamp=tx.timestamp,
        )

    if eval_res["status"] in ["flagged", "blocked"]:
        alert = FraudAlert(
            transaction_id=tx.id,
            user_id=current_user.id,
            severity=eval_res["severity"],
            rule_triggered=eval_res["rule_triggered"],
            risk_score=eval_res["risk_score"],
            explanation=eval_res["explanation"],
            status="pending",
            investigation_summary=f"Automated risk detection triggered: {eval_res['explanation']}. Recommended immediate mitigation: {eval_res['recommended_action']}.",
            recommended_action=eval_res["recommended_action"],
        )
        db.add(alert)

        notif = Notification(
            user_id=current_user.id,
            title=f"Security Alert: {eval_res['severity'].upper()} Risk Transaction",
            message=f"Suspicious activity of ₹{tx.amount:,.2f} at {tx.merchant} was {eval_res['status']}. Reason: {eval_res['explanation']}",
            category="fraud_alert",
            severity="danger" if eval_res["severity"] in ["high", "critical"] else "warning",
        )
        db.add(notif)
        db.commit()

    return tx


@router.get("/alerts", response_model=List[FraudAlertResponse])
def get_alerts(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(FraudAlert).filter(FraudAlert.user_id == current_user.id).order_by(FraudAlert.created_at.desc()).all()


@router.patch("/alerts/{alert_id}/resolve", response_model=FraudAlertResponse)
def resolve_alert(
    alert_id: int,
    res_in: FraudAlertResolution,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    alert = db.query(FraudAlert).filter(FraudAlert.id == alert_id, FraudAlert.user_id == current_user.id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    alert.status = res_in.status
    alert.resolved_at = utcnow_naive()
    if res_in.reviewer_notes:
        alert.investigation_summary = f"{alert.investigation_summary or ''} | Resolution note: {res_in.reviewer_notes}"

    if alert.transaction:
        if res_in.status in ("false_positive", "dismissed"):
            alert.transaction.status = "cleared"
        elif res_in.status == "confirmed_fraud":
            alert.transaction.status = "blocked"
        update_fraud_transaction_status_in_excel(alert.transaction.id, alert.transaction.status)

    db.commit()
    db.refresh(alert)
    return alert


@router.post("/simulate")
def simulate_fraud_scenarios(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Simulates 4 diverse synthetic transactions demonstrating low, medium, high, and critical fraud cases."""
    scenarios = [
        {"merchant": "FreshMart Groceries", "amount": 620.0, "category": "Groceries", "location": "Mumbai, India"},
        {"merchant": "Apple Store Mumbai", "amount": 84900.0, "category": "Electronics", "location": "Mumbai, India"},
        {"merchant": "Lagos Crypto Exchange", "amount": 145000.0, "category": "Crypto/Forex", "location": "Lagos, Nigeria"},
        {"merchant": "Stripe Micro-Charge 01", "amount": 12.0, "category": "Digital Goods", "location": "Bucharest, Romania"},
    ]
    created = []
    for s in scenarios:
        tx_in = TransactionCreate(
            merchant=s["merchant"],
            amount=s["amount"],
            category=s["category"],
            location=s["location"],
            is_synthetic=True,
        )
        tx = create_and_scan_transaction(tx_in, current_user, db)
        created.append(tx)
    return {"status": "success", "message": "Generated 4 diverse demonstration transactions", "count": len(created)}
