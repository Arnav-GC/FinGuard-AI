from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import random

from app.database import get_db
from app.models.user import User, UserPreference
from app.models.finance import FinancialRecord, Budget, SavingsGoal
from app.models.fraud import Transaction, FraudAlert
from app.models.loan import LoanApplication, LoanDocument, VerificationResult
from app.models.insurance import InsurancePolicy, InsuranceClaim
from app.models.agent_log import AgentExecutionLog, Notification
from app.routers.auth import get_password_hash
from app.agents.orchestrator import orchestrator

router = APIRouter(prefix="/demo", tags=["Sample Data & Guided Tour"])


def create_clean_users(db: Session):
    """
    Creates base demonstration and reviewer user accounts with clean zero data.
    """
    demo_user = db.query(User).filter(User.email == "demo@finguard.ai").first()
    if not demo_user:
        demo_user = User(
            email="demo@finguard.ai",
            hashed_password=get_password_hash("finguard2026"),
            full_name="Arnav Sharma",
            role="user"
        )
        db.add(demo_user)
        db.commit()
        db.refresh(demo_user)

        prefs = UserPreference(
            user_id=demo_user.id,
            theme="light",
            high_contrast=False,
            font_scale="normal",
            dyslexia_font=False,
            simplified_mode=False,
            voice_navigation=True,
            tts_enabled=True,
            demo_mode=True
        )
        db.add(prefs)
        db.commit()

    reviewer_user = db.query(User).filter(User.email == "underwriter@finguard.ai").first()
    if not reviewer_user:
        reviewer_user = User(
            email="underwriter@finguard.ai",
            hashed_password=get_password_hash("finguard2026"),
            full_name="Priya Varma (Chief Underwriter)",
            role="reviewer"
        )
        db.add(reviewer_user)
        db.commit()


@router.post("/reset-to-zero")
def reset_database_to_zero(db: Session = Depends(get_db)):
    """
    Wipes all records across all 5 modules so the user starts with clean 0 state.
    Leaves user accounts intact.
    """
    create_clean_users(db)
    db.query(FinancialRecord).delete()
    db.query(Budget).delete()
    db.query(SavingsGoal).delete()
    db.query(Transaction).delete()
    db.query(FraudAlert).delete()
    db.query(LoanApplication).delete()
    db.query(LoanDocument).delete()
    db.query(VerificationResult).delete()
    db.query(InsurancePolicy).delete()
    db.query(InsuranceClaim).delete()
    db.query(Notification).delete()
    db.query(AgentExecutionLog).delete()
    db.commit()

    return {
        "status": "success",
        "message": "All database records reset to zero. Clean slate active.",
        "metrics": {
            "total_income": 0.0,
            "total_expense": 0.0,
            "net_savings": 0.0,
            "savings_rate": 0.0
        }
    }


@router.post("/seed")
def seed_demo_database(db: Session = Depends(get_db)):
    """
    Resets database to clean zero-state for live user-driven input.
    """
    return reset_database_to_zero(db)


@router.post("/guided-step")
async def run_guided_demonstration_step(step_id: int, db: Session = Depends(get_db)):
    """Executes a specific live demonstration step for platform evaluation."""
    demo_user = db.query(User).filter(User.email == "demo@finguard.ai").first()
    user_id = demo_user.id if demo_user else None

    if step_id == 1:
        # Document Extraction & OCR on actual sample PDF
        import os
        sample_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../samples/TCS_Salary_Slip_Arnav_Sharma.pdf"))
        file_to_use = sample_path if os.path.exists(sample_path) else None
        doc_out = await orchestrator.agents["document"].execute_task(
            task_description="Extract structured payroll metadata from salary slip PDF via PyMuPDF",
            input_data={"file_path": file_to_use, "doc_type": "salary_slip"},
            workflow_id="wf-demo-guided-1",
            step_number=1,
            db=db,
            user_id=user_id
        )
        return {"step": 1, "agent": "Document Processing Agent", "result": doc_out}

    elif step_id == 2:
        # Verification Agent Check
        verify_out = await orchestrator.agents["verification"].execute_task(
            task_description="Cross-check salary against declared income & compute FOIR ratio",
            input_data={"declared_income": 125000.0, "extracted_salary": 125000.0, "declared_emis": 18500.0, "requested_amount": 600000.0, "tenure_months": 36},
            workflow_id="wf-demo-guided-2",
            step_number=2,
            db=db,
            user_id=user_id
        )
        return {"step": 2, "agent": "Loan Verification Agent", "result": verify_out}

    elif step_id == 3:
        # FraudShield Detection
        fraud_out = await orchestrator.agents["fraud"].execute_task(
            task_description="Scan transaction for international velocity jump",
            input_data={"transaction": {"amount": 145000.0, "merchant": "Lagos Crypto Hub", "location": "Lagos, Nigeria"}, "recent_transactions": [{"amount": 2500.0, "location": "Mumbai, India"}]},
            workflow_id="wf-demo-guided-3",
            step_number=3,
            db=db,
            user_id=user_id
        )
        return {"step": 3, "agent": "Fraud Detection Agent", "result": fraud_out}

    elif step_id == 4:
        # OmniAccess Plain English Translation
        a11y_out = await orchestrator.agents["accessibility"].execute_task(
            task_description="Explain complex loan terms in Plain English",
            input_data={"text": "The borrower FOIR of 34.2% demonstrates sufficient liquidity to service the loan amortization schedule without sub-limit breaches."},
            workflow_id="wf-demo-guided-4",
            step_number=4,
            db=db,
            user_id=user_id
        )
        return {"step": 4, "agent": "Accessibility Agent", "result": a11y_out}

    return {"status": "completed"}
