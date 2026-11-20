from typing import List, Dict, Any
from datetime import datetime
from collections import defaultdict

class FinanceEngine:
    """
    Analytics engine for FinPilot calculating spending trends, category breakdown,
    budget utilization status, savings projection, and financial health score.
    """

    @staticmethod
    def calculate_summary(
        records: List[Dict[str, Any]],
        budgets: List[Dict[str, Any]],
        savings_goals: List[Dict[str, Any]]
    ) -> Dict[str, Any]:
        total_income = 0.0
        total_expense = 0.0
        category_expenses = defaultdict(float)
        monthly_trend = defaultdict(lambda: {"income": 0.0, "expense": 0.0})

        for r in records:
            amt = float(r.get("amount", 0.0))
            rtype = r.get("record_type", "expense").lower()
            cat = r.get("category", "General")
            dt = r.get("date")
            if isinstance(dt, datetime):
                month_key = dt.strftime("%b %Y")
            elif isinstance(dt, str) and len(dt) >= 7:
                month_key = dt[:7]
            else:
                month_key = datetime.utcnow().strftime("%b %Y")

            if rtype == "income":
                total_income += amt
                monthly_trend[month_key]["income"] += amt
            else:
                total_expense += amt
                category_expenses[cat] += amt
                monthly_trend[month_key]["expense"] += amt

        net_savings = total_income - total_expense
        savings_rate = round((net_savings / total_income * 100), 1) if total_income > 0 else 0.0

        # Category breakdown for charts
        category_breakdown = [
            {"name": cat, "value": round(val, 2), "percentage": round((val / total_expense * 100), 1) if total_expense > 0 else 0.0}
            for cat, val in sorted(category_expenses.items(), key=lambda x: x[1], reverse=True)
        ]

        # Monthly trend sorted list
        trend_list = [
            {"month": k, "income": round(v["income"], 2), "expense": round(v["expense"], 2), "savings": round(v["income"] - v["expense"], 2)}
            for k, v in monthly_trend.items()
        ]

        # Budget utilization
        budget_utilization = []
        for b in budgets:
            cat = b.get("category")
            limit = float(b.get("monthly_limit", 1.0))
            spent = category_expenses.get(cat, 0.0)
            pct = round((spent / limit * 100), 1) if limit > 0 else 0.0
            status = "safe"
            if pct >= 100.0:
                status = "exceeded"
            elif pct >= float(b.get("alert_threshold_percent", 80.0)):
                status = "warning"

            budget_utilization.append({
                "category": cat,
                "limit": limit,
                "spent": round(spent, 2),
                "percentage": pct,
                "status": status,
                "remaining": max(round(limit - spent, 2), 0.0)
            })

        # Generate intelligent insights
        insights = []
        if total_income == 0 and total_expense == 0:
            insights.append("Welcome to FinPilot! Add your first income or expense transaction to generate live AI cash flow audits and savings projections.")
        elif savings_rate >= 25.0:
            insights.append(f"Excellent financial discipline: Your savings rate is {savings_rate}%, well above the standard 20% benchmark.")
        elif savings_rate > 0:
            insights.append(f"Moderate savings rate of {savings_rate}%. Consider optimizing discretionary entertainment and dining to cross 20%.")
        else:
            insights.append("Caution: Current recorded expenses meet or exceed current recorded income.")

        # Top expense category alert
        if category_breakdown:
            top_cat = category_breakdown[0]
            insights.append(f"Primary spending driver: '{top_cat['name']}' accounts for {top_cat['percentage']}% (₹{top_cat['value']:,.2f}) of total monthly outflows.")

        for bu in budget_utilization:
            if bu["status"] == "exceeded":
                insights.append(f"Budget Breach: '{bu['category']}' has exceeded its allocation by ₹{abs(bu['limit'] - bu['spent']):,.2f} ({bu['percentage']}%).")
            elif bu["status"] == "warning":
                insights.append(f"Budget Caution: '{bu['category']}' is at {bu['percentage']}% capacity with ₹{bu['remaining']:,.2f} remaining.")

        return {
            "total_income": round(total_income, 2),
            "total_expense": round(total_expense, 2),
            "net_savings": round(net_savings, 2),
            "savings_rate": savings_rate,
            "monthly_spending_trend": trend_list,
            "category_breakdown": category_breakdown,
            "budget_utilization": budget_utilization,
            "ai_insights": insights
        }
