from typing import Dict, Any
from app.agents.base import BaseAgent
from app.agents.tools import registry

class FraudDetectionAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            name="Fraud Detection Agent",
            role="Transaction Anomaly Scanner, Explainable Risk Scorer & Alert Mitigator",
            system_prompt="You are a bank fraud intelligence officer identifying compromised accounts, card-not-present fraud, and velocity anomalies."
        )

    async def process(self, task_description: str, input_data: Dict[str, Any], workflow_id: str) -> Dict[str, Any]:
        new_tx = input_data.get("transaction", {})
        recent_txs = input_data.get("recent_transactions", [])

        # Tool execution
        tool_res = registry.execute("scan_transaction_fraud", new_transaction=new_tx, recent_transactions=recent_txs)
        eval_res = tool_res["result"]

        return {
            "status": "success",
            "tool_used": "scan_transaction_fraud",
            "risk_score": eval_res["risk_score"],
            "severity": eval_res["severity"],
            "transaction_status": eval_res["status"],
            "rule_triggered": eval_res["rule_triggered"],
            "risk_factors": eval_res["risk_factors"],
            "explanation": eval_res["explanation"],
            "recommended_action": eval_res["recommended_action"],
            "summary": f"Fraud assessment finished. Risk score: {eval_res['risk_score']}/100 ({eval_res['severity'].upper()}). Action: {eval_res['recommended_action']}."
        }
