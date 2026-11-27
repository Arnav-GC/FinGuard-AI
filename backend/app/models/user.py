from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


def utcnow_naive() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(String(50), default="user")  # user, reviewer, admin
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow_naive)

    # Relationships
    preferences = relationship("UserPreference", back_populates="user", uselist=False, cascade="all, delete-orphan")
    financial_records = relationship("FinancialRecord", back_populates="user", cascade="all, delete-orphan")
    budgets = relationship("Budget", back_populates="user", cascade="all, delete-orphan")
    savings_goals = relationship("SavingsGoal", back_populates="user", cascade="all, delete-orphan")
    transactions = relationship("Transaction", back_populates="user", cascade="all, delete-orphan")
    loan_applications = relationship("LoanApplication", back_populates="user", cascade="all, delete-orphan")
    insurance_policies = relationship("InsurancePolicy", back_populates="user", cascade="all, delete-orphan")
    insurance_claims = relationship("InsuranceClaim", back_populates="user", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")
    agent_logs = relationship("AgentExecutionLog", back_populates="user", cascade="all, delete-orphan")


class UserPreference(Base):
    __tablename__ = "user_preferences"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    theme = Column(String(50), default="light")
    high_contrast = Column(Boolean, default=False)
    font_scale = Column(String(20), default="normal")  # normal, large, xlarge
    dyslexia_font = Column(Boolean, default=False)
    simplified_mode = Column(Boolean, default=False)
    voice_navigation = Column(Boolean, default=True)
    tts_enabled = Column(Boolean, default=True)
    tts_rate = Column(String(20), default="1.0")
    demo_mode = Column(Boolean, default=True)

    user = relationship("User", back_populates="preferences")
