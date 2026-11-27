from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from datetime import datetime


class FinancialRecordCreate(BaseModel):
    record_type: str  # income or expense
    category: str
    amount: float
    date: Optional[datetime] = None
    description: Optional[str] = None
    payment_method: Optional[str] = "UPI/Bank Transfer"
    is_recurring: Optional[bool] = False


class FinancialRecordUpdate(BaseModel):
    record_type: Optional[str] = None
    category: Optional[str] = None
    amount: Optional[float] = None
    date: Optional[datetime] = None
    description: Optional[str] = None
    payment_method: Optional[str] = None
    is_recurring: Optional[bool] = None


class FinancialRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    record_type: str
    category: str
    amount: float
    date: datetime
    description: Optional[str]
    payment_method: str
    is_recurring: bool
    created_at: datetime


class BudgetCreate(BaseModel):
    category: str
    monthly_limit: float
    month: str  # YYYY-MM
    alert_threshold_percent: Optional[float] = 80.0


class BudgetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    category: str
    monthly_limit: float
    month: str
    alert_threshold_percent: float
    created_at: datetime


class SavingsGoalCreate(BaseModel):
    title: str
    target_amount: float
    current_amount: Optional[float] = 0.0
    target_date: Optional[datetime] = None
    category: Optional[str] = "General"


class SavingsGoalUpdate(BaseModel):
    title: Optional[str] = None
    target_amount: Optional[float] = None
    current_amount: Optional[float] = None
    target_date: Optional[datetime] = None
    status: Optional[str] = None
    category: Optional[str] = None


class SavingsGoalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    title: str
    target_amount: float
    current_amount: float
    target_date: Optional[datetime]
    status: str
    category: str
    created_at: datetime


class FinanceAnalyticsResponse(BaseModel):
    total_income: float
    total_expense: float
    net_savings: float
    savings_rate: float
    monthly_spending_trend: List[dict]
    category_breakdown: List[dict]
    budget_utilization: List[dict]
    ai_insights: List[str]
