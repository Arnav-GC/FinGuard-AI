from typing import Dict, Any
from app.agents.base import BaseAgent
from app.agents.tools import registry

class FinancialAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            name="Financial Agent",
            role="Personal Finance Auditor, Spending Optimizer & Budget Advisor",
            system_prompt="You are a personal finance advisor analyzing cash flow, expense categories, and savings acceleration opportunities."
        )

    async def process(self, task_description: str, input_data: Dict[str, Any], workflow_id: str) -> Dict[str, Any]:
        records = input_data.get("records", [])
        budgets = input_data.get("budgets", [])
        savings_goals = input_data.get("savings_goals", [])

        # Tool execution
        tool_res = registry.execute("audit_finances", records=records, budgets=budgets, savings_goals=savings_goals)
        summary = tool_res["result"]

        return {
            "status": "success",
            "tool_used": "audit_finances",
            "total_income": summary["total_income"],
            "total_expense": summary["total_expense"],
            "net_savings": summary["net_savings"],
            "savings_rate": summary["savings_rate"],
            "monthly_spending_trend": summary["monthly_spending_trend"],
            "category_breakdown": summary["category_breakdown"],
            "budget_utilization": summary["budget_utilization"],
            "ai_insights": summary["ai_insights"],
            "summary": f"Financial audit complete. Monthly net savings: ₹{summary['net_savings']:,.2f} ({summary['savings_rate']}% savings rate)."
        }
