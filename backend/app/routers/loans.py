import os
import shutil
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from datetime import datetime

from app.config import settings
from app.database import get_db
from app.models.user import User
from app.models.loan import LoanApplication, LoanDocument, VerificationResult
from app.models.agent_log import Notification
from app.schemas.loan import (
    LoanApplicationCreate, LoanApplicationResponse, LoanStatusUpdate, LoanDocumentResponse
)
from app.routers.auth import get_current_user
from app.agents.orchestrator import orchestrator
from app.services.doc_processor import DocumentProcessor

router = APIRouter(prefix="/loans", tags=["LoanLens (Loan Processing)"])

@router.get("", response_model=List[LoanApplicationResponse])
def get_applications(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if current_user.role in ["reviewer", "admin"]:
        return db.query(LoanApplication).order_by(LoanApplication.created_at.desc()).all()
    return db.query(LoanApplication).filter(LoanApplication.user_id == current_user.id).order_by(LoanApplication.created_at.desc()).all()

@router.post("", response_model=LoanApplicationResponse)
def create_loan_application(
    app_in: LoanApplicationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    app_num = f"LN-{datetime.utcnow().year}-{random_suffix()}"
    loan_app = LoanApplication(
        user_id=current_user.id,
        application_number=app_num,
        applicant_name=app_in.applicant_name,
        pan_number=app_in.pan_number,
        aadhaar_masked=app_in.aadhaar_masked,
        loan_type=app_in.loan_type,
        requested_amount=app_in.requested_amount,
        tenure_months=app_in.tenure_months,
        declared_monthly_income=app_in.declared_monthly_income,
        current_existing_emis=app_in.current_existing_emis or 0.0,
        employment_type=app_in.employment_type or "Salaried",
        employer_name=app_in.employer_name,
        status="submitted",
        missing_documents=["salary_slip", "tax_return_itr", "bank_statement"],
        ai_risk_observations=["Initial application submitted. Pending document ingestion and agent verification."]
    )
    db.add(loan_app)
    db.commit()
    db.refresh(loan_app)
    return loan_app

def random_suffix() -> str:
    return str(uuid.uuid4().int)[:6]

@router.get("/{loan_id}", response_model=LoanApplicationResponse)
def get_application_by_id(loan_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    app = db.query(LoanApplication).filter(LoanApplication.id == loan_id).first()
    if not app:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if current_user.role not in ["reviewer", "admin"] and app.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to access this application")
    return app

@router.post("/{loan_id}/upload", response_model=LoanDocumentResponse)
async def upload_document(
    loan_id: int,
    document_type: str = Form(...), # salary_slip, bank_statement, tax_return_itr, id_proof
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    loan_app = db.query(LoanApplication).filter(LoanApplication.id == loan_id).first()
    if not loan_app:
        raise HTTPException(status_code=404, detail="Loan application not found")

    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    file_id = uuid.uuid4().hex[:8]
    safe_filename = f"{loan_id}_{document_type}_{file_id}_{file.filename}"
    file_path = os.path.join(settings.UPLOAD_DIR, safe_filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    file_size_kb = round(os.path.getsize(file_path) / 1024, 2)

    # Execute Document Processor extraction via PyMuPDF
    extracted_fields = {}
    ocr_confidence = 0.95
    snippet = ""
    try:
        extracted = DocumentProcessor.extract_text_from_file(file_path)
        text = extracted.get("text", "")
        snippet = text[:400] if text else ""
        if "salary" in document_type.lower():
            extracted_fields = DocumentProcessor.parse_salary_slip(text)
        elif "tax" in document_type.lower() or "itr" in document_type.lower():
            extracted_fields = DocumentProcessor.parse_tax_return(text)
        else:
            extracted_fields = {"text_preview": text[:200]}
    except Exception as e:
        snippet = f"Extraction note: {str(e)}"
        extracted_fields = {"error": str(e)}

    doc = LoanDocument(
        loan_application_id=loan_app.id,
        document_type=document_type,
        filename=file.filename,
        file_path=file_path,
        file_size_kb=file_size_kb,
        extracted_text_snippet=snippet,
        extracted_fields=extracted_fields,
        ocr_confidence=ocr_confidence,
        is_processed=True
    )
    db.add(doc)

    # Remove from missing documents list if present
    missing = [m for m in (loan_app.missing_documents or []) if m != document_type]
    loan_app.missing_documents = missing
    loan_app.status = "document_extracted"

    db.commit()
    db.refresh(doc)
    return doc

@router.post("/{loan_id}/verify", response_model=LoanApplicationResponse)
async def verify_application_agents(
    loan_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    loan_app = db.query(LoanApplication).filter(LoanApplication.id == loan_id).first()
    if not loan_app:
        raise HTTPException(status_code=404, detail="Loan application not found")

    docs = db.query(LoanDocument).filter(LoanDocument.loan_application_id == loan_id).all()
    doc_dicts = [
        {"document_type": d.document_type, "file_path": d.file_path, "extracted_fields": d.extracted_fields}
        for d in docs
    ]
    app_dict = {
        "applicant_name": loan_app.applicant_name,
        "declared_monthly_income": loan_app.declared_monthly_income,
        "current_existing_emis": loan_app.current_existing_emis,
        "requested_amount": loan_app.requested_amount,
        "tenure_months": loan_app.tenure_months,
        "pan_number": loan_app.pan_number
    }

    # Execute multi-agent loan pipeline
    res = await orchestrator.run_loan_pipeline(app_dict, doc_dicts, db=db, user_id=current_user.id)

    # Update database loan application with verified stats
    loan_app.verification_score = res.get("verification_score", 85.0)
    loan_app.credit_risk_tier = res.get("credit_risk_tier", "Low")
    loan_app.ai_summary = res.get("plain_language_explanation")
    loan_app.status = "verified"

    # Store verification results
    db.query(VerificationResult).filter(VerificationResult.loan_application_id == loan_id).delete()
    obs = []
    for c in res.get("checks", []):
        vr = VerificationResult(
            loan_application_id=loan_app.id,
            check_name=c["check_name"],
            status=c["status"],
            details=c["details"],
            discrepancy_amount=c.get("discrepancy_amount")
        )
        db.add(vr)
        obs.append(f"{c['check_name']}: {c['details']}")

    loan_app.ai_risk_observations = obs

    # Trigger notification
    notif = Notification(
        user_id=loan_app.user_id,
        title=f"Loan Verification Complete: {loan_app.application_number}",
        message=f"Multi-agent verification completed. Risk Tier: {loan_app.credit_risk_tier} ({loan_app.verification_score}/100). Status: Verified.",
        category="loan_update",
        severity="success" if loan_app.verification_score >= 70 else "warning"
    )
    db.add(notif)
    db.commit()
    db.refresh(loan_app)
    return loan_app

@router.patch("/{loan_id}/status", response_model=LoanApplicationResponse)
def update_loan_status(
    loan_id: int,
    status_in: LoanStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    loan_app = db.query(LoanApplication).filter(LoanApplication.id == loan_id).first()
    if not loan_app:
        raise HTTPException(status_code=404, detail="Loan application not found")

    loan_app.status = status_in.status
    if status_in.reviewer_notes:
        loan_app.reviewer_notes = status_in.reviewer_notes
    loan_app.reviewed_by = current_user.full_name
    loan_app.updated_at = datetime.utcnow()

    # User notification
    notif = Notification(
        user_id=loan_app.user_id,
        title=f"Loan Decision: {loan_app.application_number}",
        message=f"Your loan application has been updated to: {status_in.status.upper()} by underwriter {current_user.full_name}.",
        category="loan_update",
        severity="success" if status_in.status == "approved" else ("danger" if status_in.status == "rejected" else "info")
    )
    db.add(notif)
    db.commit()
    db.refresh(loan_app)
    return loan_app
