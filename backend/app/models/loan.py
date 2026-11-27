from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from app.database import Base


def utcnow_naive() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class LoanApplication(Base):
    __tablename__ = "loan_applications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    application_number = Column(String(50), unique=True, index=True, nullable=False)
    applicant_name = Column(String(255), nullable=False)
    pan_number = Column(String(20), nullable=True)
    aadhaar_masked = Column(String(20), nullable=True)
    loan_type = Column(String(50), nullable=False)
    requested_amount = Column(Float, nullable=False)
    tenure_months = Column(Integer, nullable=False)
    declared_monthly_income = Column(Float, nullable=False)
    current_existing_emis = Column(Float, default=0.0)
    employment_type = Column(String(50), default="Salaried")
    employer_name = Column(String(255), nullable=True)
    status = Column(String(50), default="submitted")
    credit_risk_tier = Column(String(20), default="Moderate")
    verification_score = Column(Float, default=0.0)
    ai_summary = Column(Text, nullable=True)
    ai_risk_observations = Column(JSON, default=list)
    missing_documents = Column(JSON, default=list)
    reviewer_notes = Column(Text, nullable=True)
    reviewed_by = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=utcnow_naive)
    updated_at = Column(DateTime, default=utcnow_naive, onupdate=utcnow_naive)

    user = relationship("User", back_populates="loan_applications")
    documents = relationship("LoanDocument", back_populates="loan_application", cascade="all, delete-orphan")
    verification_results = relationship("VerificationResult", back_populates="loan_application", cascade="all, delete-orphan")


class LoanDocument(Base):
    __tablename__ = "loan_documents"

    id = Column(Integer, primary_key=True, index=True)
    loan_application_id = Column(Integer, ForeignKey("loan_applications.id"), nullable=False)
    document_type = Column(String(50), nullable=False)
    filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_size_kb = Column(Float, default=0.0)
    extracted_text_snippet = Column(Text, nullable=True)
    extracted_fields = Column(JSON, default=dict)
    ocr_confidence = Column(Float, default=0.95)
    is_processed = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utcnow_naive)

    loan_application = relationship("LoanApplication", back_populates="documents")


class VerificationResult(Base):
    __tablename__ = "verification_results"

    id = Column(Integer, primary_key=True, index=True)
    loan_application_id = Column(Integer, ForeignKey("loan_applications.id"), nullable=False)
    check_name = Column(String(100), nullable=False)
    status = Column(String(50), default="passed")
    details = Column(Text, nullable=False)
    discrepancy_amount = Column(Float, nullable=True)
    created_at = Column(DateTime, default=utcnow_naive)

    loan_application = relationship("LoanApplication", back_populates="verification_results")
