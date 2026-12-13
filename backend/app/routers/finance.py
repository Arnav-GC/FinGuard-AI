import io
from typing import List
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
import openpyxl

from app.database import get_db
from app.models.user import User
from app.models.finance import FinancialRecord, Budget, SavingsGoal
from app.models.fraud import Transaction
from app.schemas.finance import (
    FinancialRecordCreate, FinancialRecordResponse,
    BudgetCreate, BudgetResponse, SavingsGoalCreate, SavingsGoalUpdate, SavingsGoalResponse,
    FinanceAnalyticsResponse,
)
from app.routers.auth import get_current_user
from app.services.finance_engine import FinanceEngine
from app.services.transaction_excel_store import (
    append_financial_record_to_excel,
    delete_financial_record_from_excel,
)

router = APIRouter(prefix="/finance", tags=["FinPilot (Personal Finance)"])


def utcnow_naive() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


# 1. Financial Records CRUD
@router.get("/records", response_model=List[FinancialRecordResponse])
def get_records(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(FinancialRecord)
        .filter(FinancialRecord.user_id == current_user.id)
        .order_by(FinancialRecord.date.desc())
        .all()
    )


@router.post("/records", response_model=FinancialRecordResponse)
def create_record(record_in: FinancialRecordCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rec_date = record_in.date or utcnow_naive()
    if rec_date.tzinfo is not None:
        rec_date = rec_date.astimezone(timezone.utc).replace(tzinfo=None)
    record = FinancialRecord(
        user_id=current_user.id,
        record_type=record_in.record_type,
        category=record_in.category,
        amount=record_in.amount,
        date=rec_date,
        description=record_in.description,
        payment_method=record_in.payment_method or "UPI/Bank Transfer",
        is_recurring=record_in.is_recurring or False,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    if (current_user.email or "").strip().lower() not in {"demo@finguard.ai", "underwriter@finguard.ai"}:
        append_financial_record_to_excel(
            record_id=record.id,
            user_id=current_user.id,
            user_email=current_user.email,
            record_type=record.record_type,
            category=record.category,
            amount=record.amount,
            description=record.description,
            payment_method=record.payment_method,
            is_recurring=record.is_recurring,
            recorded_at=record.date,
        )
    return record


@router.delete("/records/{record_id}")
def delete_record(record_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    record = db.query(FinancialRecord).filter(FinancialRecord.id == record_id, FinancialRecord.user_id == current_user.id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    db.delete(record)
    db.commit()
    delete_financial_record_from_excel(record_id)
    return {"status": "success", "message": "Record deleted"}


# 2. Budgets CRUD
@router.get("/budgets", response_model=List[BudgetResponse])
def get_budgets(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Budget).filter(Budget.user_id == current_user.id).all()


@router.post("/budgets", response_model=BudgetResponse)
def create_budget(budget_in: BudgetCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    existing = db.query(Budget).filter(
        Budget.user_id == current_user.id,
        Budget.category == budget_in.category,
        Budget.month == budget_in.month,
    ).first()
    if existing:
        existing.monthly_limit = budget_in.monthly_limit
        existing.alert_threshold_percent = budget_in.alert_threshold_percent or 80.0
        db.commit()
        db.refresh(existing)
        return existing

    budget = Budget(
        user_id=current_user.id,
        category=budget_in.category,
        monthly_limit=budget_in.monthly_limit,
        month=budget_in.month,
        alert_threshold_percent=budget_in.alert_threshold_percent or 80.0,
    )
    db.add(budget)
    db.commit()
    db.refresh(budget)
    return budget


@router.delete("/budgets/{budget_id}")
def delete_budget(budget_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    budget = db.query(Budget).filter(Budget.id == budget_id, Budget.user_id == current_user.id).first()
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    db.delete(budget)
    db.commit()
    return {"status": "success", "message": "Budget deleted"}


# 3. Savings Goals CRUD
@router.get("/goals", response_model=List[SavingsGoalResponse])
def get_goals(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(SavingsGoal).filter(SavingsGoal.user_id == current_user.id).all()


@router.post("/goals", response_model=SavingsGoalResponse)
def create_goal(goal_in: SavingsGoalCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goal = SavingsGoal(
        user_id=current_user.id,
        title=goal_in.title,
        target_amount=goal_in.target_amount,
        current_amount=goal_in.current_amount or 0.0,
        target_date=goal_in.target_date,
        category=goal_in.category or "General",
    )
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return goal


@router.patch("/goals/{goal_id}", response_model=SavingsGoalResponse)
def update_goal(goal_id: int, goal_in: SavingsGoalUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goal = db.query(SavingsGoal).filter(SavingsGoal.id == goal_id, SavingsGoal.user_id == current_user.id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    for field, val in goal_in.model_dump(exclude_unset=True).items():
        setattr(goal, field, val)
    if goal.current_amount >= goal.target_amount:
        goal.status = "achieved"
    db.commit()
    db.refresh(goal)
    return goal


@router.delete("/goals/{goal_id}")
def delete_goal(goal_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goal = db.query(SavingsGoal).filter(SavingsGoal.id == goal_id, SavingsGoal.user_id == current_user.id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    db.delete(goal)
    db.commit()
    return {"status": "success", "message": "Goal deleted"}


# 4. Analytics & AI Insights
@router.get("/analytics", response_model=FinanceAnalyticsResponse)
def get_analytics(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    records = db.query(FinancialRecord).filter(FinancialRecord.user_id == current_user.id).all()
    budgets = db.query(Budget).filter(Budget.user_id == current_user.id).all()
    goals = db.query(SavingsGoal).filter(SavingsGoal.user_id == current_user.id).all()

    rec_dicts = [{"amount": r.amount, "record_type": r.record_type, "category": r.category, "date": r.date} for r in records]
    budget_dicts = [
        {"id": b.id, "category": b.category, "month": b.month, "monthly_limit": b.monthly_limit, "alert_threshold_percent": b.alert_threshold_percent}
        for b in budgets
    ]
    goal_dicts = [{"title": g.title, "target_amount": g.target_amount, "current_amount": g.current_amount} for g in goals]

    return FinanceEngine.calculate_summary(rec_dicts, budget_dicts, goal_dicts)


@router.get("/export-excel")
def export_user_excel_report(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Generates a downloadable multi-sheet Excel (.xlsx) report scoped strictly to the authenticated user."""
    records = (
        db.query(FinancialRecord)
        .filter(FinancialRecord.user_id == current_user.id)
        .order_by(FinancialRecord.date.desc())
        .all()
    )
    txs = (
        db.query(Transaction)
        .filter(Transaction.user_id == current_user.id)
        .order_by(Transaction.timestamp.desc())
        .all()
    )

    rec_dicts = [{"amount": r.amount, "record_type": r.record_type, "category": r.category, "date": r.date} for r in records]
    summary = FinanceEngine.calculate_summary(rec_dicts, [], [])

    wb = openpyxl.Workbook()
    ws_sum = wb.active
    ws_sum.title = "Summary"
    ws_sum.append(["Account Holder", current_user.full_name])
    ws_sum.append(["Email", current_user.email])
    ws_sum.append(["Total Inflow (INR)", summary["total_income"]])
    ws_sum.append(["Total Outflow (INR)", summary["total_expense"]])
    ws_sum.append(["Net Savings (INR)", summary["net_savings"]])
    ws_sum.append(["Savings Rate (%)", summary["savings_rate"]])

    ws_fin = wb.create_sheet(title="FinPilot_Records")
    ws_fin.append(["Record ID", "Type", "Category", "Amount (INR)", "Description", "Payment Method", "Date (UTC)"])
    for r in records:
        ws_fin.append([
            r.id,
            r.record_type.upper(),
            r.category,
            float(r.amount),
            r.description or "",
            r.payment_method or "UPI/Bank Transfer",
            r.date.isoformat() if r.date else "",
        ])

    ws_fraud = wb.create_sheet(title="FraudShield_Transactions")
    ws_fraud.append(["Transaction ID", "Merchant", "Category", "Amount (INR)", "Location", "Status", "Risk Score", "Timestamp (UTC)"])
    for t in txs:
        ws_fraud.append([
            t.id,
            t.merchant,
            t.category,
            float(t.amount),
            t.location,
            (t.status or "").upper(),
            float(t.risk_score or 0.0),
            t.timestamp.isoformat() if t.timestamp else "",
        ])

    buf = io.BytesIO()
    wb.save(buf)
    wb.close()
    buf.seek(0)

    filename = f"FinGuard_Report_{current_user.id}.xlsx"
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
