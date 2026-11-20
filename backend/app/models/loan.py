from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class LoanApplication(Base):
    __tablename__ = "loan_applications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    application_number = Column(String(50), unique=True, index=True, nullable=False) # e.g. LN-2026-9841
    applicant_name = Column(String(255), nullable=False)
    pan_number = Column(String(20), nullable=True)
    aadhaar_masked = Column(String(20), nullable=True)
    loan_type = Column(String(50), nullable=False) # Personal, Home, Auto, Education, MSME
    requested_amount = Column(Float, nullable=False)
    tenure_months = Column(Integer, nullable=False)
    declared_monthly_income = Column(Float, nullable=False)
    current_existing_emis = Column(Float, default=0.0)
    employment_type = Column(String(50), default="Salaried") # Salaried, Self-Employed, Business
    employer_name = Column(String(255), nullable=True)
    status = Column(String(50), default="submitted") # submitted, document_extracted, verified, needs_review, approved, rejected
    credit_risk_tier = Column(String(20), default="Moderate") # Low, Moderate, High
    verification_score = Column(Float, default=0.0) # 0 - 100
    ai_summary = Column(Text, nullable=True)
    ai_risk_observations = Column(JSON, default=list) # List of observations
    missing_documents = Column(JSON, default=list) # List of missing items
    reviewer_notes = Column(Text, nullable=True)
    reviewed_by = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="loan_applications")
    documents = relationship("LoanDocument", back_populates="loan_application", cascade="all, delete-orphan")
    verification_results = relationship("VerificationResult", back_populates="loan_application", cascade="all, delete-orphan")


class LoanDocument(Base):
    __tablename__ = "loan_documents"

    id = Column(Integer, primary_key=True, index=True)
    loan_application_id = Column(Integer, ForeignKey("loan_applications.id"), nullable=False)
    document_type = Column(String(50), nullable=False) # salary_slip, bank_statement, tax_return_itr, id_proof, address_proof
    filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_size_kb = Column(Float, default=0.0)
    extracted_text_snippet = Column(Text, nullable=True)
    extracted_fields = Column(JSON, default=dict) # e.g. {"monthly_salary": 85000, "employer": "TCS", "pan": "ABCDE1234F"}
    ocr_confidence = Column(Float, default=0.95)
    is_processed = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    loan_application = relationship("LoanApplication", back_populates="documents")


class VerificationResult(Base):
    __tablename__ = "verification_results"

    id = Column(Integer, primary_key=True, index=True)
    loan_application_id = Column(Integer, ForeignKey("loan_applications.id"), nullable=False)
    check_name = Column(String(100), nullable=False) # "Income Cross-Verification", "Employer Match", "Identity Verification", "FOIR / DTI Calculation"
    status = Column(String(50), default="passed") # passed, warning, failed
    details = Column(Text, nullable=False)
    discrepancy_amount = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    loan_application = relationship("LoanApplication", back_populates="verification_results")
