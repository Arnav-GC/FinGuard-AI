from typing import Dict, Any
from app.agents.base import BaseAgent
from app.agents.tools import registry

class InsuranceAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            name="Insurance Agent",
            role="Policy Interpretation, Coverage Admissibility & Claims Checklist Specialist",
            system_prompt="You are an insurance underwriter explaining policy terms in plain language and validating claim documentation checklists."
        )

    async def process(self, task_description: str, input_data: Dict[str, Any], workflow_id: str) -> Dict[str, Any]:
        coverage = float(input_data.get("coverage_amount", 500000.0))
        claim_amount = float(input_data.get("claim_amount", 45000.0))
        incident_type = input_data.get("incident_type", "Hospitalization")
        inclusions = input_data.get("inclusions", ["Hospital Room Rent", "ICU Charges", "Daycare Procedures"])
        exclusions = input_data.get("exclusions", ["Cosmetic Treatment", "Self-Inflicted Injury", "Pre-existing initial window"])

        # Tool execution
        tool_res = registry.execute(
            "assess_insurance_claim",
            policy_coverage=coverage,
            inclusions=inclusions,
            exclusions=exclusions,
            claim_amount=claim_amount,
            incident_type=incident_type
        )
        data = tool_res["result"]

        return {
            "status": "success",
            "tool_used": "assess_insurance_claim",
            "admissibility_status": data["admissibility_status"],
            "concerns": data["concerns"],
            "checklist": data["checklist"],
            "next_steps": data["next_steps"],
            "summary": f"Claim assessment completed. Admissibility rating: {data['admissibility_status']}."
        }
