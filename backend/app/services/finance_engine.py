from typing import List, Dict, Any, Tuple
from datetime import datetime, timezone
from collections import defaultdict


def _parse_record_month(dt_val: Any) -> Tuple[str, str]:
    """Returns (sortable_ym 'YYYY-MM', display_label 'Mon YYYY')."""
    if isinstance(dt_val, datetime):
        return dt_val.strftime("%Y-%m"), dt_val.strftime("%b %Y")
    if isinstance(dt_val, str) and len(dt_val) >= 7:
        try:
            parsed = datetime.fromisoformat(dt_val.replace("Z", "+00:00"))
            return parsed.strftime("%Y-%m"), parsed.strftime("%b %Y")
        except ValueError:
            ym = dt_val[:7]
            try:
                parsed = datetime.strptime(ym, "%Y-%m")
                return ym, parsed.strftime("%b %Y")
            except ValueError:
                return ym, ym
    now = datetime.now(timezone.utc)
    return now.strftime("%Y-%m"), now.strftime("%b %Y")


class FinanceEngine:
    """
    Analytics engine for FinPilot calculating spending trends, category breakdown,
    month-scoped budget utilization status, savings projection, and financial health insights.
    """

    @staticmethod
    def calculate_summary(
        records: List[Dict[str, Any]],
        budgets: List[Dict[str, Any]],
        savings_goals: List[Dict[str, Any]],
    ) -> Dict[str, Any]:
        total_income = 0.0
        total_expense = 0.0
        category_expenses = defaultdict(float)
        monthly_category_expenses = defaultdict(float)
        monthly_trend = defaultdict(lambda: {"income": 0.0, "expense": 0.0, "label": ""})

        for r in records:
            amt = float(r.get("amount", 0.0))
            rtype = r.get("record_type", "expense").lower()
            cat = r.get("category", "General")
            ym_key, label = _parse_record_month(r.get("date"))
            monthly_trend[ym_key]["label"] = label

            if rtype == "income":
                total_income += amt
                monthly_trend[ym_key]["income"] += amt
            else:
                total_expense += amt
                category_expenses[cat] += amt
                monthly_category_expenses[(ym_key, cat)] += amt
                monthly_trend[ym_key]["expense"] += amt

        net_savings = total_income - total_expense
        savings_rate = round((net_savings / total_income * 100), 1) if total_income > 0 else 0.0

        category_breakdown = [
            {
                "name": cat,
                "value": round(val, 2),
                "percentage": round((val / total_expense * 100), 1) if total_expense > 0 else 0.0,
            }
            for cat, val in sorted(category_expenses.items(), key=lambda x: x[1], reverse=True)
        ]

        # Chronological monthly trend sorted by YYYY-MM
        trend_list = [
            {
                "month": v["label"] or ym,
                "income": round(v["income"], 2),
                "expense": round(v["expense"], 2),
                "savings": round(v["income"] - v["expense"], 2),
            }
            for ym, v in sorted(monthly_trend.items(), key=lambda item: item[0])
        ]

        # Month-scoped budget utilization (falls back to overall category spend only when month isn't specified)
        budget_utilization = []
        for b in budgets:
            cat = b.get("category")
            b_month = b.get("month")
            limit = float(b.get("monthly_limit", 1.0))
            if b_month:
                spent = monthly_category_expenses.get((b_month, cat), 0.0)
            else:
                spent = category_expenses.get(cat, 0.0)
            pct = round((spent / limit * 100), 1) if limit > 0 else 0.0
            status = "safe"
            if pct >= 100.0:
                status = "exceeded"
            elif pct >= float(b.get("alert_threshold_percent", 80.0)):
                status = "warning"

            budget_utilization.append({
                "id": b.get("id"),
                "category": cat,
                "month": b_month,
                "limit": limit,
                "spent": round(spent, 2),
                "percentage": pct,
                "status": status,
                "remaining": max(round(limit - spent, 2), 0.0),
            })

        insights = []
        if total_income == 0 and total_expense == 0:
            insights.append("Welcome to FinPilot! Add your first income or expense transaction to generate live AI cash flow audits and savings projections.")
        elif savings_rate >= 25.0:
            insights.append(f"Excellent financial discipline: Your savings rate is {savings_rate}%, well above the standard 20% benchmark.")
        elif savings_rate > 0:
            insights.append(f"Moderate savings rate of {savings_rate}%. Consider optimizing discretionary entertainment and dining to cross 20%.")
        else:
            insights.append("Caution: Current recorded expenses meet or exceed current recorded income.")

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
            "ai_insights": insights,
        }
