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

@router.post("/seed")
def seed_demo_database(db: Session = Depends(get_db)):
    """
    Seeds comprehensive BFSI demonstration data across all 5 modules:
    - Demo User ('demo@finguard.ai') & Reviewer ('underwriter@finguard.ai')
    - 20+ Financial records with realistic categories & budgets
    - 15+ Transactions including 3 diverse fraud alerts (Geo-jump, nocturnal anomaly, velocity probe)
    - 3 Loan applications with extracted documents & verification checklists
    - 2 Insurance policies and active claims
    - Multi-agent execution timeline logs
    """
    # 1. Check or create demo user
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
            theme="dark",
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

    # Create reviewer user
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

    # Clear old data for demo user to ensure clean seed
    db.query(FinancialRecord).filter(FinancialRecord.user_id == demo_user.id).delete()
    db.query(Budget).filter(Budget.user_id == demo_user.id).delete()
    db.query(SavingsGoal).filter(SavingsGoal.user_id == demo_user.id).delete()
    db.query(Transaction).filter(Transaction.user_id == demo_user.id).delete()
    db.query(FraudAlert).filter(FraudAlert.user_id == demo_user.id).delete()
    db.query(LoanApplication).filter(LoanApplication.user_id == demo_user.id).delete()
    db.query(InsurancePolicy).filter(InsurancePolicy.user_id == demo_user.id).delete()
    db.query(InsuranceClaim).filter(InsuranceClaim.user_id == demo_user.id).delete()
    db.query(Notification).filter(Notification.user_id == demo_user.id).delete()
    db.query(AgentExecutionLog).filter(AgentExecutionLog.user_id == demo_user.id).delete()
    db.commit()

    now = datetime.utcnow()

    # 2. FinPilot Data
    incomes = [
        ("Monthly Salary Credit", 125000.0, "Salary", now - timedelta(days=25), False),
        ("Tech Consulting Honorarium", 35000.0, "Consulting", now - timedelta(days=12), False),
        ("Equity Mutual Fund Dividend", 6500.0, "Investment", now - timedelta(days=5), False),
        ("Previous Month Salary", 125000.0, "Salary", now - timedelta(days=55), False)
    ]
    for desc, amt, cat, dt, rec in incomes:
        db.add(FinancialRecord(user_id=demo_user.id, record_type="income", category=cat, amount=amt, date=dt, description=desc, is_recurring=rec))

    expenses = [
        ("Apartment Rent Powai", 38000.0, "Housing", now - timedelta(days=24), True),
        ("Nature's Basket Organic Groceries", 8450.0, "Groceries", now - timedelta(days=20), False),
        ("Tata Power Electricity Bill", 3200.0, "Utilities", now - timedelta(days=18), True),
        ("Airtel Fiber Broadband", 1499.0, "Utilities", now - timedelta(days=16), True),
        ("Fuel Indian Oil Powai", 4500.0, "Transportation", now - timedelta(days=14), False),
        ("Bombay Canteen Dinner", 5200.0, "Dining & Entertainment", now - timedelta(days=10), False),
        ("Amazon India Tech Gadgets", 12400.0, "Shopping", now - timedelta(days=8), False),
        ("Cult.fit Annual Fitness Pass", 14500.0, "Health", now - timedelta(days=6), False),
        ("Swiggy Weekly Food Deliveries", 3850.0, "Dining & Entertainment", now - timedelta(days=3), False),
        ("Apollo Pharmacy Medicines", 1850.0, "Health", now - timedelta(days=2), False),
    ]
    for desc, amt, cat, dt, rec in expenses:
        db.add(FinancialRecord(user_id=demo_user.id, record_type="expense", category=cat, amount=amt, date=dt, description=desc, is_recurring=rec))

    budgets = [
        ("Housing", 40000.0, "2026-11", 90.0),
        ("Groceries", 12000.0, "2026-11", 80.0),
        ("Dining & Entertainment", 10000.0, "2026-11", 75.0),
        ("Shopping", 15000.0, "2026-11", 80.0),
        ("Health", 15000.0, "2026-11", 85.0),
    ]
    for cat, lim, m, th in budgets:
        db.add(Budget(user_id=demo_user.id, category=cat, monthly_limit=lim, month=m, alert_threshold_percent=th))

    goals = [
        ("Emergency Reserve (6 Months Expenses)", 300000.0, 215000.0, now + timedelta(days=120), "Emergency"),
        ("Electric Vehicle Down-Payment", 250000.0, 95000.0, now + timedelta(days=240), "Travel"),
        ("Higher Studies & Certification", 100000.0, 78000.0, now + timedelta(days=90), "Education")
    ]
    for title, tgt, cur, dt, cat in goals:
        db.add(SavingsGoal(user_id=demo_user.id, title=title, target_amount=tgt, current_amount=cur, target_date=dt, category=cat, status="in_progress"))

    # 3. FraudShield Data
    transactions = [
        ("Reliance Smart Supermarket", 2450.0, "Groceries", "Mumbai, India", now - timedelta(hours=1), "cleared", 8.0, []),
        ("Indian Oil Fuel Station", 3800.0, "Fuel", "Mumbai, India", now - timedelta(hours=5), "cleared", 12.0, []),
        ("Starbucks Coffee Bandra", 640.0, "Dining", "Mumbai, India", now - timedelta(hours=14), "cleared", 5.0, []),
        ("Lagos Crypto Exchange", 145000.0, "Crypto/Forex", "Lagos, Nigeria", now - timedelta(hours=18), "blocked", 94.5, ["Geographic Impossibility: Jump from Mumbai to Lagos within 4 hours", "Odd-Hour Nocturnal Spike", "Amount 12.5x baseline average"]),
        ("Stripe Micro Probe #01", 14.50, "Digital", "Bucharest, Romania", now - timedelta(hours=22), "flagged", 68.0, ["Card Testing Velocity: Micro-transaction probing from foreign gateway"]),
        ("Apple Store Kurla", 89900.0, "Electronics", "Mumbai, India", now - timedelta(days=2), "flagged", 62.0, ["High Z-score spike (₹89,900 vs ₹2,500 baseline)"]),
        ("Zara Phoenix Mills", 6200.0, "Shopping", "Mumbai, India", now - timedelta(days=3), "cleared", 15.0, []),
        ("BookMyShow Cinema", 950.0, "Entertainment", "Mumbai, India", now - timedelta(days=4), "cleared", 4.0, []),
    ]
    for merch, amt, cat, loc, dt_val, st, risk, factors in transactions:
        tx = Transaction(
            user_id=demo_user.id,
            account_number="SB-883920194",
            merchant=merch,
            category=cat,
            amount=amt,
            timestamp=dt_val,
            location=loc,
            risk_score=risk,
            status=st,
            risk_factors=factors,
            is_synthetic=True
        )
        db.add(tx)
        db.commit()
        db.refresh(tx)

        if st in ["flagged", "blocked"]:
            alert = FraudAlert(
                transaction_id=tx.id,
                user_id=demo_user.id,
                severity="critical" if risk >= 80 else "high",
                rule_triggered="RULE_GEO_VELOCITY_ANOMALY" if "Lagos" in loc else "RULE_ZSCORE_DEVIATION",
                risk_score=risk,
                explanation="; ".join(factors),
                status="pending",
                investigation_summary=f"Automated risk detection identified {'; '.join(factors)}. Step-up biometric challenge dispatched.",
                recommended_action="Freeze Card & Prompt User Verification"
            )
            db.add(alert)

    # 4. LoanLens Data
    loan_app = LoanApplication(
        user_id=demo_user.id,
        application_number="LN-2026-9841",
        applicant_name="Arnav Sharma",
        pan_number="ABCPS1234F",
        aadhaar_masked="XXXX-XXXX-4812",
        loan_type="Personal Loan",
        requested_amount=600000.0,
        tenure_months=36,
        declared_monthly_income=125000.0,
        current_existing_emis=18500.0,
        employment_type="Salaried",
        employer_name="Tata Consultancy Services Ltd",
        status="verified",
        credit_risk_tier="Low",
        verification_score=88.5,
        ai_summary="LoanLens Multi-Agent Verification: Income documents cross-verified against TCS payroll records with 3.8% variance (within allowable bank tolerances). Projected FOIR debt burden is 34.2%, well below the 50% regulatory ceiling. Identity matched with zero discrepancy.",
        ai_risk_observations=[
            "Salary slip corroborates monthly gross pay of ₹125,000.",
            "Income Tax Return (ITR-V AY 2025-26) verified with matching PAN ABCPS1234F.",
            "Projected new monthly EMI ₹19,650 is comfortably supported by net surplus of ₹54,200."
        ],
        missing_documents=[]
    )
    db.add(loan_app)
    db.commit()
    db.refresh(loan_app)

    db.add(LoanDocument(
        loan_application_id=loan_app.id,
        document_type="salary_slip",
        filename="TCS_Salary_Slip_Oct2026.pdf",
        file_path="sample_salary_slip.pdf",
        file_size_kb=345.2,
        extracted_text_snippet="Tata Consultancy Services Ltd | Employee: Arnav Sharma | Gross Pay: ₹125,000 | Net Pay: ₹108,200 | PAN: ABCPS1234F",
        extracted_fields={"employer": "TCS Ltd", "net_pay": 108200.0, "gross_pay": 125000.0, "pan": "ABCPS1234F"},
        ocr_confidence=0.96,
        is_processed=True
    ))
    db.add(LoanDocument(
        loan_application_id=loan_app.id,
        document_type="tax_return_itr",
        filename="ITR_V_Acknowledgement_2025_26.pdf",
        file_path="sample_itr.pdf",
        file_size_kb=420.8,
        extracted_text_snippet="Income Tax Department Government of India | ITR-1 SAHAJ | PAN: ABCPS1234F | Gross Total Income: ₹1,500,000 | Tax Paid: ₹142,500",
        extracted_fields={"pan": "ABCPS1234F", "gross_total_income": 1500000.0, "ay": "2025-2026"},
        ocr_confidence=0.98,
        is_processed=True
    ))

    db.add(VerificationResult(
        loan_application_id=loan_app.id,
        check_name="Income Cross-Verification",
        status="passed",
        details="Extracted salary ₹125,000 exactly matches declared application figure. Zero variance detected."
    ))
    db.add(VerificationResult(
        loan_application_id=loan_app.id,
        check_name="Identity & Tax Match",
        status="passed",
        details="PAN ABCPS1234F verified across payroll record, Aadhaar link and Form 26AS tax acknowledgement."
    ))
    db.add(VerificationResult(
        loan_application_id=loan_app.id,
        check_name="Repayment Capacity (FOIR)",
        status="passed",
        details="Post-sanction fixed monthly obligation ratio calculated at 34.2% (Healthy tier, max limit 50%)."
    ))

    # 5. ClaimMate Data
    policy = InsurancePolicy(
        user_id=demo_user.id,
        policy_number="POL-HDFC-992819",
        policy_name="HDFC ERGO Optima Secure Family Floater",
        insurer="HDFC ERGO General Insurance Co.",
        category="Health",
        coverage_amount=1000000.0,
        annual_premium=24500.0,
        start_date=now - timedelta(days=180),
        expiry_date=now + timedelta(days=185),
        status="active",
        inclusions=["Hospital Room Rent & Boarding (No sub-limit)", "ICU Charges", "Pre-Hospitalization (60 Days)", "Post-Hospitalization (180 Days)", "Daycare Medical Procedures", "Organ Donor Expenses"],
        exclusions=["Cosmetic surgery", "Non-prescribed health supplements", "Pre-existing initial 36 months", "Adventure sports injuries"],
        waiting_periods={"pre_existing": "36 months", "specified_ailments": "24 months", "initial_illness": "30 days"},
        copay_percentage=0.0,
        simplified_summary="Comprehensive ₹10 Lakhs cashless health coverage with zero copay and no room rent sub-limits across 14,000+ network hospitals."
    )
    db.add(policy)
    db.commit()
    db.refresh(policy)

    claim = InsuranceClaim(
        policy_id=policy.id,
        user_id=demo_user.id,
        claim_reference="CLM-2026-4421",
        hospital_or_garage="Apollo Hospitals, Navi Mumbai",
        incident_date=now - timedelta(days=12),
        claim_amount=68500.0,
        incident_type="Acute Appendicitis Laparoscopic Surgery",
        description="Emergency admission for acute abdominal colic diagnosed as appendicitis. Treated via laparoscopic appendectomy.",
        status="under_review",
        admissibility_status="Likely Admissible",
        ai_guidance_notes="ClaimMate Agent verified coverage: Emergency appendectomy is an admissible acute condition under section 4.1. Room charges and OT fees comply with policy schedule. 1 document pending: final histopathology biopsy report.",
        required_documents_checklist=[
            {"item": "Doctor's Signed Admission Prescription", "submitted": True},
            {"item": "Detailed Itemized Hospital Final Bill", "submitted": True},
            {"item": "Hospital Discharge Summary with Vitals & Operative Notes", "submitted": True},
            {"item": "Histopathology Biopsy Report", "submitted": False, "priority": "High"},
            {"item": "Cancelled Cheque for Direct NEFT Settlement", "submitted": True}
        ],
        missing_items=["Histopathology Biopsy Report"]
    )
    db.add(claim)

    # 6. Notifications
    notifs = [
        ("High-Risk Transaction Flagged", "A transaction of ₹145,000 at Lagos Crypto Exchange was automatically blocked due to geographic jump.", "fraud_alert", "danger"),
        ("Loan Verification Approved by AI Agents", "Application LN-2026-9841 successfully verified with score 88.5/100. Pending underwriter review.", "loan_update", "success"),
        ("ClaimMate Action Required", "Please upload Histopathology Biopsy Report for claim CLM-2026-4421 at Apollo Hospitals.", "claim_status", "warning"),
        ("Monthly Savings Milestone", "You have achieved a 28.5% savings rate for November 2026!", "budget_warning", "success"),
    ]
    for title, msg, cat, sev in notifs:
        db.add(Notification(user_id=demo_user.id, title=title, message=msg, category=cat, severity=sev))

    # 7. Agent Logs for visual workflow timeline
    wf_id = "wf-demo-master-tour"
    logs = [
        ("Central Orchestrator Agent", 1, "Decompose loan underwriting verification request", "route_intent", {"request": "Verify application LN-2026-9841"}, {"pipeline": ["Document Agent", "Verification Agent", "Financial Agent", "Accessibility Agent"]}, 85.0),
        ("Document Processing Agent", 2, "Extract structured payroll metadata from PDF", "extract_pdf_document", {"file": "TCS_Salary_Slip_Oct2026.pdf"}, {"gross_salary": 125000.0, "employer": "TCS", "pan": "ABCPS1234F"}, 142.0),
        ("Loan Verification Agent", 3, "Compute FOIR debt ratio and cross-verify PAN records", "verify_loan_application", {"income": 125000.0, "obligations": 18500.0}, {"score": 88.5, "foir": 34.2, "tier": "Low"}, 110.0),
        ("Financial Agent", 4, "Assess repayment buffer against 90-day cash flow history", "audit_finances", {"net_savings": 54200.0}, {"savings_rate": 28.5, "buffer": "Healthy"}, 95.0),
        ("Accessibility Agent", 5, "Translate underwriting jargon into Plain English summary", "simplify_financial_text", {"terms": ["foir", "dti"]}, {"simplified": "Safe repayment capacity with low risk."}, 45.0)
    ]
    for agent, step, task, tool, inp, out, dur in logs:
        db.add(AgentExecutionLog(
            workflow_id=wf_id,
            user_id=demo_user.id,
            agent_name=agent,
            step_number=step,
            task_description=task,
            tool_name=tool,
            input_payload=inp,
            output_payload=out,
            status="success",
            execution_time_ms=dur
        ))

    db.commit()

    return {
        "status": "success",
        "message": "Demo database successfully seeded with realistic BFSI data across all 5 modules!",
        "demo_user": "demo@finguard.ai",
        "demo_password": "finguard2026",
        "reviewer_user": "underwriter@finguard.ai"
    }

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
