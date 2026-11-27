from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from app.database import Base


def utcnow_naive() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class InsurancePolicy(Base):
    __tablename__ = "insurance_policies"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    policy_number = Column(String(100), unique=True, index=True, nullable=False)
    policy_name = Column(String(255), nullable=False)
    insurer = Column(String(255), nullable=False)
    category = Column(String(50), default="Health")
    coverage_amount = Column(Float, nullable=False)
    annual_premium = Column(Float, nullable=False)
    start_date = Column(DateTime, nullable=True)
    expiry_date = Column(DateTime, nullable=True)
    status = Column(String(50), default="active")
    raw_policy_text = Column(Text, nullable=True)
    inclusions = Column(JSON, default=list)
    exclusions = Column(JSON, default=list)
    waiting_periods = Column(JSON, default=dict)
    copay_percentage = Column(Float, default=0.0)
    simplified_summary = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow_naive)

    user = relationship("User", back_populates="insurance_policies")
    claims = relationship("InsuranceClaim", back_populates="policy", cascade="all, delete-orphan")


class InsuranceClaim(Base):
    __tablename__ = "insurance_claims"

    id = Column(Integer, primary_key=True, index=True)
    policy_id = Column(Integer, ForeignKey("insurance_policies.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    claim_reference = Column(String(50), unique=True, index=True, nullable=False)
    hospital_or_garage = Column(String(255), nullable=True)
    incident_date = Column(DateTime, nullable=False)
    claim_amount = Column(Float, nullable=False)
    incident_type = Column(String(100), nullable=False)
    description = Column(Text, nullable=False)
    status = Column(String(50), default="submitted")
    admissibility_status = Column(String(50), default="Likely Admissible")
    ai_guidance_notes = Column(Text, nullable=True)
    required_documents_checklist = Column(JSON, default=list)
    missing_items = Column(JSON, default=list)
    created_at = Column(DateTime, default=utcnow_naive)
    updated_at = Column(DateTime, default=utcnow_naive, onupdate=utcnow_naive)

    policy = relationship("InsurancePolicy", back_populates="claims")
    user = relationship("User", back_populates="insurance_claims")
