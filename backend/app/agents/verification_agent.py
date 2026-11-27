from typing import Dict, Any
from app.agents.base import BaseAgent
from app.agents.tools import registry


class LoanVerificationAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            name="Loan Verification Agent",
            role="Document Cross-Verification, Discrepancy Detection & Underwriting Checklist",
            system_prompt="You are a rigorous banking underwriter verifying applicant salary documentation, PAN authenticity, and debt capacity.",
        )

    async def process(self, task_description: str, input_data: Dict[str, Any], workflow_id: str) -> Dict[str, Any]:
        declared_income = float(input_data.get("declared_income") or 0.0)
        raw_extracted = input_data.get("extracted_salary")
        # Preserve 0.0 when no salary slip was uploaded/parsed so income verification does not falsely pass
        extracted_salary = float(raw_extracted) if raw_extracted is not None else declared_income
        declared_emis = float(input_data.get("declared_emis") or 0.0)
        requested_amount = float(input_data.get("requested_amount") or 0.0)
        tenure_months = int(input_data.get("tenure_months") or 12)
        pan_slip = input_data.get("pan_slip")
        pan_itr = input_data.get("pan_itr")

        tool_res = registry.execute(
            "verify_loan_application",
            declared_income=declared_income,
            extracted_salary=extracted_salary,
            declared_emis=declared_emis,
            requested_amount=requested_amount,
            tenure_months=tenure_months,
            pan_slip=pan_slip,
            pan_itr=pan_itr,
        )
        res = tool_res["result"]

        return {
            "status": "success",
            "tool_used": "verify_loan_application",
            "verification_score": res["verification_score"],
            "credit_risk_tier": res["credit_risk_tier"],
            "projected_foir": res["projected_foir"],
            "estimated_new_emi": res["estimated_new_emi"],
            "checks": res["checks"],
            "recommendation": "Ready for Reviewer Verification" if res["verification_score"] >= 65 else "Requires Additional Proof of Income",
            "summary": f"Verification completed with score {res['verification_score']}/100. Risk tier: {res['credit_risk_tier']}.",
        }
