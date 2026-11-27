from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from app.database import Base


def utcnow_naive() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    account_number = Column(String(50), default="SB-883920194")
    merchant = Column(String(255), nullable=False)
    category = Column(String(100), default="Retail")
    amount = Column(Float, nullable=False)
    timestamp = Column(DateTime, default=utcnow_naive, nullable=False)
    location = Column(String(150), default="Mumbai, India")
    ip_address = Column(String(50), default="103.21.144.10")
    device_fingerprint = Column(String(100), default="Chrome_Win11_DeviceA")
    risk_score = Column(Float, default=0.0)
    status = Column(String(50), default="cleared")  # cleared, flagged, blocked, under_investigation
    risk_factors = Column(JSON, default=list)
    is_synthetic = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utcnow_naive)

    user = relationship("User", back_populates="transactions")
    fraud_alert = relationship("FraudAlert", back_populates="transaction", uselist=False, cascade="all, delete-orphan")


class FraudAlert(Base):
    __tablename__ = "fraud_alerts"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(Integer, ForeignKey("transactions.id"), unique=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    severity = Column(String(20), default="medium")  # low, medium, high, critical
    rule_triggered = Column(String(255), nullable=False)
    risk_score = Column(Float, nullable=False)
    explanation = Column(Text, nullable=False)
    status = Column(String(50), default="pending")  # pending, confirmed_fraud, false_positive, dismissed
    investigation_summary = Column(Text, nullable=True)
    recommended_action = Column(String(255), default="Freeze Card & Prompt User Verification")
    resolved_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utcnow_naive)

    transaction = relationship("Transaction", back_populates="fraud_alert")
