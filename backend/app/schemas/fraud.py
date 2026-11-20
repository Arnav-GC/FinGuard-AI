from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import datetime

class TransactionCreate(BaseModel):
    merchant: str
    category: Optional[str] = "Retail"
    amount: float
    account_number: Optional[str] = "SB-883920194"
    location: Optional[str] = "Mumbai, India"
    ip_address: Optional[str] = "103.21.144.10"
    device_fingerprint: Optional[str] = "Chrome_Win11_DeviceA"
    is_synthetic: Optional[bool] = False

class TransactionResponse(BaseModel):
    id: int
    user_id: int
    account_number: str
    merchant: str
    category: str
    amount: float
    timestamp: datetime
    location: str
    ip_address: str
    device_fingerprint: str
    risk_score: float
    status: str
    risk_factors: List[str]
    is_synthetic: bool
    created_at: datetime

    class Config:
        from_attributes = True

class FraudAlertResponse(BaseModel):
    id: int
    transaction_id: int
    user_id: int
    severity: str
    rule_triggered: str
    risk_score: float
    explanation: str
    status: str
    investigation_summary: Optional[str]
    recommended_action: str
    resolved_at: Optional[datetime]
    created_at: datetime
    transaction: Optional[TransactionResponse] = None

    class Config:
        from_attributes = True

class FraudAlertResolution(BaseModel):
    status: str # confirmed_fraud, false_positive, dismissed
    reviewer_notes: Optional[str] = None
