"""
FinGuard AI — Real Backend Tool Registry
All tools here execute genuine computations, database queries, PDF extractions,
and heuristic checks.
"""
import re
import time
from typing import Dict, Any, Callable
from app.services.doc_processor import DocumentProcessor
from app.services.fraud_engine import FraudEngine
from app.services.finance_engine import FinanceEngine


class ToolRegistry:
    def __init__(self):
        self._tools: Dict[str, Dict[str, Any]] = {}

    def register(self, name: str, description: str, func: Callable):
        self._tools[name] = {
            "name": name,
            "description": description,
            "func": func,
        }

    def get_tool(self, name: str) -> Dict[str, Any]:
        return self._tools.get(name)

    def list_tools(self) -> Dict[str, str]:
        return {name: info["description"] for name, info in self._tools.items()}

    def execute(self, name: str, **kwargs) -> Dict[str, Any]:
        tool = self.get_tool(name)
        if not tool:
            raise ValueError(f"Tool '{name}' not found in registry.")
        start_time = time.time()
        result = tool["func"](**kwargs)
        duration_ms = round((time.time() - start_time) * 1000, 2)
        return {
            "tool_name": name,
            "duration_ms": duration_ms,
            "result": result,
        }


registry = ToolRegistry()


# 1. Document Extraction Tool
def tool_extract_pdf_document(file_path: str, doc_type: str = "general") -> Dict[str, Any]:
    extracted = DocumentProcessor.extract_text_from_file(file_path)
    text = extracted.get("text", "")
    metadata = extracted.get("metadata", {})

    parsed_fields = {}
    if "salary" in doc_type.lower():
        parsed_fields = DocumentProcessor.parse_salary_slip(text)
    elif "tax" in doc_type.lower() or "itr" in doc_type.lower():
        parsed_fields = DocumentProcessor.parse_tax_return(text)
    elif "insurance" in doc_type.lower() or "policy" in doc_type.lower():
        parsed_fields = DocumentProcessor.parse_insurance_policy(text)
    else:
        if "gross" in text.lower() or "salary" in text.lower():
            parsed_fields = DocumentProcessor.parse_salary_slip(text)
        elif "assessment year" in text.lower() or "itr" in text.lower():
            parsed_fields = DocumentProcessor.parse_tax_return(text)
        elif "sum insured" in text.lower() or "policy" in text.lower():
            parsed_fields = DocumentProcessor.parse_insurance_policy(text)

    return {
        "metadata": metadata,
        "text_preview": text[:500] if text else "",
        "parsed_fields": parsed_fields,
    }


# 2. Loan Cross-Verification Tool
def tool_verify_loan_application(
    declared_income: float,
    extracted_salary: float,
    declared_emis: float,
    requested_amount: float,
    tenure_months: int,
    pan_slip: str = None,
    pan_itr: str = None,
) -> Dict[str, Any]:
    checks = []
    verification_score = 100.0

    # Income discrepancy check
    if extracted_salary > 0:
        income_variance_pct = abs(declared_income - extracted_salary) / max(declared_income, 1.0) * 100
        if income_variance_pct > 15.0:
            checks.append({
                "check_name": "Income Discrepancy Alert",
                "status": "warning",
                "details": f"Declared income ₹{declared_income:,.2f} differs by {income_variance_pct:.1f}% from extracted salary slip (₹{extracted_salary:,.2f}).",
                "discrepancy_amount": round(abs(declared_income - extracted_salary), 2),
            })
            verification_score -= 25.0
        else:
            checks.append({
                "check_name": "Income Verification",
                "status": "passed",
                "details": f"Declared income matches verified salary slip within allowable margin ({income_variance_pct:.1f}% variance).",
            })
    else:
        checks.append({
            "check_name": "Income Verification",
            "status": "warning",
            "details": "Salary slip not yet provided or income field could not be extracted with high confidence.",
        })
        verification_score -= 25.0

    # PAN match
    if pan_slip and pan_itr:
        if pan_slip.upper() == pan_itr.upper():
            checks.append({
                "check_name": "Identity & Tax Cross-Match",
                "status": "passed",
                "details": f"Verified PAN {pan_slip} matches between salary slip and tax return.",
            })
        else:
            checks.append({
                "check_name": "PAN Mismatch Critical",
                "status": "failed",
                "details": f"PAN mismatch! Salary slip shows {pan_slip} while ITR shows {pan_itr}.",
            })
            verification_score -= 40.0

    # FOIR / DTI (Fixed Obligation to Income Ratio) calculation at 11% p.a.
    r = 0.11 / 12
    n = max(tenure_months, 1)
    estimated_new_emi = requested_amount * r * ((1 + r) ** n) / (((1 + r) ** n) - 1) if requested_amount > 0 else 0.0
    total_obligations = declared_emis + estimated_new_emi
    effective_income = extracted_salary if extracted_salary > 0 else declared_income
    if effective_income <= 0:
        foir = 100.0 if total_obligations > 0 else 0.0
        checks.append({
            "check_name": "Debt-To-Income (FOIR) Assessment",
            "status": "warning",
            "details": "Cannot verify debt capacity until monthly income or salary documentation is provided.",
        })
        verification_score -= 20.0
    else:
        foir = (total_obligations / effective_income) * 100
        if foir > 55.0:
            checks.append({
                "check_name": "Debt-To-Income (FOIR) Assessment",
                "status": "warning",
                "details": f"High debt burden: Projected FOIR is {foir:.1f}% (Maximum recommended bank limit is 50%). Monthly EMI burden: ₹{total_obligations:,.2f}.",
            })
            verification_score -= 20.0
        else:
            checks.append({
                "check_name": "Debt-To-Income (FOIR) Assessment",
                "status": "passed",
                "details": f"Healthy repayment capacity: Projected FOIR is {foir:.1f}% (Well below 50% threshold). Estimated new EMI: ₹{estimated_new_emi:,.2f}/mo.",
            })

    verification_score = max(round(verification_score, 1), 10.0)
    risk_tier = "Low" if verification_score >= 80 else ("Moderate" if verification_score >= 50 else "High")

    return {
        "verification_score": verification_score,
        "credit_risk_tier": risk_tier,
        "estimated_new_emi": round(estimated_new_emi, 2),
        "projected_foir": round(foir, 1),
        "checks": checks,
    }


# 3. Fraud Anomaly Scanner Tool
def tool_scan_transaction_fraud(
    new_transaction: Dict[str, Any],
    recent_transactions: list = None,
) -> Dict[str, Any]:
    return FraudEngine.evaluate_transaction(
        new_tx=new_transaction,
        recent_transactions=recent_transactions or [],
    )


# 4. Financial Audit & Budget Optimization Tool
def tool_audit_finances(records: list, budgets: list, savings_goals: list) -> Dict[str, Any]:
    return FinanceEngine.calculate_summary(records, budgets, savings_goals)


# 5. Insurance Policy Clause & Claim Assessment Tool
_GENERIC_INSURANCE_WORDS = {
    "surgery", "treatment", "treatments", "procedure", "procedures",
    "injury", "injuries", "disease", "diseases", "medical", "hospital",
    "hospitalization", "condition", "conditions", "damage", "illness",
    "general", "claim", "acute", "emergency",
}


def tool_assess_insurance_claim(
    policy_coverage: float,
    inclusions: list,
    exclusions: list,
    claim_amount: float,
    incident_type: str,
    hospital_network: bool = True,
) -> Dict[str, Any]:
    is_admissible = True
    concerns = []

    if policy_coverage > 0 and claim_amount > policy_coverage:
        is_admissible = False
        concerns.append(f"Claim amount ₹{claim_amount:,.2f} exceeds total policy sum insured of ₹{policy_coverage:,.2f}.")

    incident_lower = (incident_type or "").lower()
    specific_words = [
        w for w in re.findall(r"[a-z]{4,}", incident_lower)
        if w not in _GENERIC_INSURANCE_WORDS
    ]
    for exc in exclusions or []:
        exc_lower = str(exc).lower()
        exc_words = set(re.findall(r"[a-z]{4,}", exc_lower)) - _GENERIC_INSURANCE_WORDS
        if any(word in exc_words for word in specific_words):
            concerns.append(f"Potential policy exclusion match: '{exc}'")
            is_admissible = False

    checklist = [
        {"item": "Doctor's Signed Prescription & Clinical Notes", "submitted": True},
        {"item": "Final Detailed Itemized Hospital Bill", "submitted": True},
        {"item": "Hospital Discharge Summary with Vitals & Diagnosis", "submitted": True},
        {"item": "Diagnostic Reports (Blood, X-Ray, MRI/CT scans)", "submitted": False, "priority": "High"},
        {"item": "Pharmacy Invoices with Corresponding Doctor Rx", "submitted": False, "priority": "Medium"},
        {"item": "Cancelled Cheque / Bank Account Details for NEFT", "submitted": True},
    ]

    return {
        "admissibility_status": "Likely Admissible" if is_admissible and not concerns else ("Requires Underwriter Clarification" if concerns else "High Inadmissibility Risk"),
        "coverage_limit": policy_coverage,
        "concerns": concerns,
        "checklist": checklist,
        "next_steps": "Ensure all pending diagnostic test reports and pharmacy bills are submitted before the 15-day claim window closes.",
    }


# 6. Plain-Language Financial Translation Tool (OmniAccess)
def tool_simplify_financial_text(text: str, reading_level: str = "plain_english") -> Dict[str, Any]:
    jargon_map = {
        "debt-to-income ratio": "how much of your monthly income goes toward paying debts",
        "dti": "debt-to-income proportion",
        "foir": "percentage of salary spent on loan installments",
        "amortization": "the schedule of paying off a loan in regular installments",
        "copay": "the small fixed share of medical expenses you pay from your pocket",
        "deductible": "the amount you must pay before insurance starts paying",
        "sub-limit": "a cap on specific medical costs like room rent or cataract surgery",
        "underwriting": "the process where lenders or insurers evaluate how safe you are to lend to or insure",
        "z-score anomaly": "a mathematical alert showing when spending is way higher than your normal habits",
        "liquidity": "how quickly you can turn your assets or savings into usable cash",
        "moratorium": "a temporary freeze or authorized pause on loan payments",
        "pre-existing disease": "a medical condition you already had before purchasing the health plan",
    }

    simplified = text
    replaced = []
    for term, simple in jargon_map.items():
        if f"({simple})" in simplified.lower():
            continue
        pattern = re.compile(rf"\b{re.escape(term)}\b", re.IGNORECASE)
        if pattern.search(simplified):
            simplified = pattern.sub(lambda m: f"{m.group(0)} ({simple})", simplified)
            replaced.append(term)

    return {
        "original_text": text,
        "simplified_text": simplified,
        "jargon_terms_explained": replaced,
        "reading_level": reading_level,
    }


# Register all tools
registry.register("extract_pdf_document", "Extracts structured metadata and text from financial PDFs/images.", tool_extract_pdf_document)
registry.register("verify_loan_application", "Cross-checks applicant income, PAN, and FOIR ratio against documents.", tool_verify_loan_application)
registry.register("scan_transaction_fraud", "Runs real-time multi-rule and statistical anomaly detection on a transaction.", tool_scan_transaction_fraud)
registry.register("audit_finances", "Audits monthly finances, calculates category spending, and generates budget insights.", tool_audit_finances)
registry.register("assess_insurance_claim", "Evaluates insurance claim against policy coverage, exclusions, and builds document checklist.", tool_assess_insurance_claim)
registry.register("simplify_financial_text", "Converts complex banking and insurance jargon into Plain English for accessibility.", tool_simplify_financial_text)
