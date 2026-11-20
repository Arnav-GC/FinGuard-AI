from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class InsurancePolicy(Base):
    __tablename__ = "insurance_policies"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    policy_number = Column(String(100), unique=True, index=True, nullable=False)
    policy_name = Column(String(255), nullable=False) # e.g. "HDFC ERGO Optima Secure Health"
    insurer = Column(String(255), nullable=False)
    category = Column(String(50), default="Health") # Health, Motor, Life, Property
    coverage_amount = Column(Float, nullable=False) # Sum insured
    annual_premium = Column(Float, nullable=False)
    start_date = Column(DateTime, nullable=True)
    expiry_date = Column(DateTime, nullable=True)
    status = Column(String(50), default="active") # active, expired, lapsed
    raw_policy_text = Column(Text, nullable=True)
    inclusions = Column(JSON, default=list) # List of covered items
    exclusions = Column(JSON, default=list) # List of excluded conditions
    waiting_periods = Column(JSON, default=dict) # e.g. {"pre_existing": "36 months", "initial": "30 days"}
    copay_percentage = Column(Float, default=0.0)
    simplified_summary = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="insurance_policies")
    claims = relationship("InsuranceClaim", back_populates="policy", cascade="all, delete-orphan")


class InsuranceClaim(Base):
    __tablename__ = "insurance_claims"

    id = Column(Integer, primary_key=True, index=True)
    policy_id = Column(Integer, ForeignKey("insurance_policies.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    claim_reference = Column(String(50), unique=True, index=True, nullable=False) # e.g. CLM-2026-4421
    hospital_or_garage = Column(String(255), nullable=True)
    incident_date = Column(DateTime, nullable=False)
    claim_amount = Column(Float, nullable=False)
    incident_type = Column(String(100), nullable=False) # Inpatient Hospitalization, Accidental Damage, Daycare Procedure
    description = Column(Text, nullable=False)
    status = Column(String(50), default="submitted") # submitted, document_checklist_pending, under_review, approved, query_raised, rejected
    admissibility_status = Column(String(50), default="Likely Admissible")
    ai_guidance_notes = Column(Text, nullable=True)
    required_documents_checklist = Column(JSON, default=list) # [{"item": "Discharge Summary", "submitted": true}, ...]
    missing_items = Column(JSON, default=list)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    policy = relationship("InsurancePolicy", back_populates="claims")
    user = relationship("User", back_populates="insurance_claims")
