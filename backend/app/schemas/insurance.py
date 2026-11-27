from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime


class InsurancePolicyCreate(BaseModel):
    policy_number: str
    policy_name: str
    insurer: str
    category: Optional[str] = "Health"
    coverage_amount: float
    annual_premium: float
    start_date: Optional[datetime] = None
    expiry_date: Optional[datetime] = None
    inclusions: Optional[List[str]] = []
    exclusions: Optional[List[str]] = []
    copay_percentage: Optional[float] = 0.0


class InsurancePolicyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    policy_number: str
    policy_name: str
    insurer: str
    category: str
    coverage_amount: float
    annual_premium: float
    start_date: Optional[datetime]
    expiry_date: Optional[datetime]
    status: str
    inclusions: List[str]
    exclusions: List[str]
    waiting_periods: Dict[str, Any]
    copay_percentage: float
    simplified_summary: Optional[str]
    created_at: datetime


class InsuranceClaimCreate(BaseModel):
    policy_id: int
    hospital_or_garage: Optional[str] = None
    incident_date: datetime
    claim_amount: float
    incident_type: str
    description: str


class InsuranceClaimResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    policy_id: int
    user_id: int
    claim_reference: str
    hospital_or_garage: Optional[str]
    incident_date: datetime
    claim_amount: float
    incident_type: str
    description: str
    status: str
    admissibility_status: str
    ai_guidance_notes: Optional[str]
    required_documents_checklist: List[Dict[str, Any]]
    missing_items: List[str]
    created_at: datetime
    updated_at: datetime
    policy: Optional[InsurancePolicyResponse] = None


class ClaimStatusUpdate(BaseModel):
    status: str
    ai_guidance_notes: Optional[str] = None


class ClaimChecklistItemToggle(BaseModel):
    item: str
    submitted: bool
