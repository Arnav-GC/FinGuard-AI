import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime

from app.database import get_db
from app.models.user import User
from app.models.insurance import InsurancePolicy, InsuranceClaim
from app.models.agent_log import Notification
from app.schemas.insurance import (
    InsurancePolicyCreate, InsurancePolicyResponse,
    InsuranceClaimCreate, InsuranceClaimResponse, ClaimStatusUpdate
)
from app.routers.auth import get_current_user
from app.agents.tools import registry

router = APIRouter(prefix="/insurance", tags=["ClaimMate (Insurance & Claims)"])

@router.get("/policies", response_model=List[InsurancePolicyResponse])
def get_policies(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(InsurancePolicy).filter(InsurancePolicy.user_id == current_user.id).all()

@router.post("/policies", response_model=InsurancePolicyResponse)
def create_policy(pol_in: InsurancePolicyCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    policy = InsurancePolicy(
        user_id=current_user.id,
        policy_number=pol_in.policy_number,
        policy_name=pol_in.policy_name,
        insurer=pol_in.insurer,
        category=pol_in.category or "Health",
        coverage_amount=pol_in.coverage_amount,
        annual_premium=pol_in.annual_premium,
        start_date=pol_in.start_date or datetime.utcnow(),
        expiry_date=pol_in.expiry_date or datetime.utcnow(),
        inclusions=pol_in.inclusions or ["Room Rent & Nursing", "Surgeon Charges", "ICU Expenses", "Daycare Procedures"],
        exclusions=pol_in.exclusions or ["Pre-existing initial 36 months", "Cosmetic surgery", "Self-inflicted injury"],
        waiting_periods={"pre_existing": "36 months", "initial_illness": "30 days"},
        copay_percentage=pol_in.copay_percentage or 0.0,
        simplified_summary=f"Covers up to ₹{pol_in.coverage_amount:,.2f} for hospitalization. Excludes pre-existing conditions during waiting period."
    )
    db.add(policy)
    db.commit()
    db.refresh(policy)
    return policy

@router.get("/claims", response_model=List[InsuranceClaimResponse])
def get_claims(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role in ["reviewer", "admin"]:
        return db.query(InsuranceClaim).order_by(InsuranceClaim.created_at.desc()).all()
    return db.query(InsuranceClaim).filter(InsuranceClaim.user_id == current_user.id).order_by(InsuranceClaim.created_at.desc()).all()

@router.post("/claims", response_model=InsuranceClaimResponse)
def submit_claim(claim_in: InsuranceClaimCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    policy = db.query(InsurancePolicy).filter(InsurancePolicy.id == claim_in.policy_id, InsurancePolicy.user_id == current_user.id).first()
    if not policy:
        raise HTTPException(status_code=404, detail="Selected insurance policy not found")

    claim_ref = f"CLM-{datetime.utcnow().year}-{str(uuid.uuid4().int)[:5]}"

    # Execute Insurance Agent Tool for initial evaluation
    tool_res = registry.execute(
        "assess_insurance_claim",
        policy_coverage=policy.coverage_amount,
        inclusions=policy.inclusions,
        exclusions=policy.exclusions,
        claim_amount=claim_in.claim_amount,
        incident_type=claim_in.incident_type
    )
    eval_data = tool_res["result"]

    missing_items = [c["item"] for c in eval_data["checklist"] if not c.get("submitted", False)]

    claim = InsuranceClaim(
        policy_id=policy.id,
        user_id=current_user.id,
        claim_reference=claim_ref,
        hospital_or_garage=claim_in.hospital_or_garage,
        incident_date=claim_in.incident_date,
        claim_amount=claim_in.claim_amount,
        incident_type=claim_in.incident_type,
        description=claim_in.description,
        status="under_review",
        admissibility_status=eval_data["admissibility_status"],
        ai_guidance_notes=f"AI Admissibility: {eval_data['admissibility_status']}. Checklist Generated: {len(missing_items)} pending documents required before adjudicator dispatch.",
        required_documents_checklist=eval_data["checklist"],
        missing_items=missing_items
    )
    db.add(claim)

    notif = Notification(
        user_id=current_user.id,
        title=f"Claim Registered: {claim_ref}",
        message=f"Claim of ₹{claim.claim_amount:,.2f} recorded under {policy.policy_name}. Admissibility: {claim.admissibility_status}.",
        category="claim_status",
        severity="info"
    )
    db.add(notif)
    db.commit()
    db.refresh(claim)
    return claim

@router.patch("/claims/{claim_id}/status", response_model=InsuranceClaimResponse)
def update_claim_status(
    claim_id: int,
    status_in: ClaimStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    claim = db.query(InsuranceClaim).filter(InsuranceClaim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Claim not found")

    claim.status = status_in.status
    if status_in.ai_guidance_notes:
        claim.ai_guidance_notes = status_in.ai_guidance_notes
    claim.updated_at = datetime.utcnow()

    notif = Notification(
        user_id=claim.user_id,
        title=f"Claim Status Update: {claim.claim_reference}",
        message=f"Claim status updated to: {status_in.status.upper()}.",
        category="claim_status",
        severity="success" if status_in.status == "approved" else "warning"
    )
    db.add(notif)
    db.commit()
    db.refresh(claim)
    return claim
