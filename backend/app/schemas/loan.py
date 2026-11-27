from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict, Any, Literal
from datetime import datetime


class LoanApplicationCreate(BaseModel):
    applicant_name: str
    pan_number: Optional[str] = None
    aadhaar_masked: Optional[str] = None
    loan_type: str
    requested_amount: float
    tenure_months: int
    declared_monthly_income: float
    current_existing_emis: Optional[float] = 0.0
    employment_type: Optional[str] = "Salaried"
    employer_name: Optional[str] = None


class LoanDocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    loan_application_id: int
    document_type: str
    filename: str
    file_path: str
    file_size_kb: float
    extracted_text_snippet: Optional[str]
    extracted_fields: Dict[str, Any]
    ocr_confidence: float
    is_processed: bool
    created_at: datetime


class VerificationResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    loan_application_id: int
    check_name: str
    status: str
    details: str
    discrepancy_amount: Optional[float]
    created_at: datetime


class LoanApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    application_number: str
    applicant_name: str
    pan_number: Optional[str]
    aadhaar_masked: Optional[str]
    loan_type: str
    requested_amount: float
    tenure_months: int
    declared_monthly_income: float
    current_existing_emis: float
    employment_type: str
    employer_name: Optional[str]
    status: str
    credit_risk_tier: str
    verification_score: float
    ai_summary: Optional[str]
    ai_risk_observations: List[str]
    missing_documents: List[str]
    reviewer_notes: Optional[str]
    reviewed_by: Optional[str]
    created_at: datetime
    updated_at: datetime
    documents: List[LoanDocumentResponse] = []
    verification_results: List[VerificationResultResponse] = []


class LoanStatusUpdate(BaseModel):
    status: Literal["approved", "rejected", "needs_review", "verified"]
    reviewer_notes: Optional[str] = None
