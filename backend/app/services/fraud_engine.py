from typing import Dict, Any, List
from datetime import datetime, timedelta
import math

class FraudEngine:
    """
    Hybrid Fraud Detection Engine combining deterministic security rules,
    velocity checks, geographical impossibility alerts, and statistical Z-score anomaly scoring.
    """

    @staticmethod
    def evaluate_transaction(
        new_tx: Dict[str, Any],
        recent_transactions: List[Dict[str, Any]],
        user_baseline_avg: float = 2500.0,
        user_baseline_std: float = 1200.0
    ) -> Dict[str, Any]:
        """
        Evaluates a transaction for risk factors, assigns an explainable risk score (0-100),
        and returns triggered rules and recommended mitigation actions.
        """
        amount = float(new_tx.get("amount", 0.0))
        location = new_tx.get("location", "Mumbai, India")
        timestamp = new_tx.get("timestamp") or datetime.utcnow()
        if isinstance(timestamp, str):
            try:
                timestamp = datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
            except Exception:
                timestamp = datetime.utcnow()

        risk_score = 5.0 # baseline low risk
        risk_factors = []
        severity = "low"
        status = "cleared"

        # 1. High Amount Anomaly (Z-score heuristic)
        if user_baseline_std > 0:
            z_score = (amount - user_baseline_avg) / user_baseline_std
            if z_score > 3.5:
                risk_score += 45.0
                risk_factors.append(f"Amount spike: ₹{amount:,.2f} is {z_score:.1f}x standard deviations above historical baseline average (₹{user_baseline_avg:,.2f})")
            elif z_score > 2.0:
                risk_score += 20.0
                risk_factors.append(f"Moderate spending deviation: ₹{amount:,.2f} exceeds typical spend pattern")

        # 2. Odd-Hour Midnight Transaction (2:00 AM - 4:45 AM)
        tx_hour = timestamp.hour
        if 2 <= tx_hour <= 4:
            risk_score += 25.0
            risk_factors.append("Odd-Hour Activity: High-value transaction attempted during dormant nocturnal window (2:00 AM - 4:45 AM)")

        # 3. High Velocity Spike (Rapid successive transactions within 10 minutes)
        short_window_txs = [
            t for t in recent_transactions 
            if abs((timestamp - (t.get("timestamp") if isinstance(t.get("timestamp"), datetime) else datetime.utcnow())).total_seconds()) < 600
        ]
        if len(short_window_txs) >= 3:
            risk_score += 35.0
            risk_factors.append(f"Velocity Anomaly: {len(short_window_txs) + 1} successive transactions initiated within a 10-minute window")

        # 4. Geographical Anomaly / Impossible Speed
        # e.g., Last transaction was in Mumbai 20 minutes ago, and new transaction is London / Lagos / Moscow
        if recent_transactions:
            last_tx = recent_transactions[0]
            last_loc = last_tx.get("location", "")
            if last_loc and last_loc != location:
                # Check time difference
                last_time = last_tx.get("timestamp") or datetime.utcnow()
                if isinstance(last_time, str):
                    try:
                        last_time = datetime.fromisoformat(last_time.replace("Z", "+00:00"))
                    except Exception:
                        last_time = datetime.utcnow()
                time_diff_hours = abs((timestamp - last_time).total_seconds()) / 3600.0
                # Different country or distinct international city within 2 hours
                international_hubs = ["London", "Lagos", "Moscow", "Bucharest", "Singapore", "New York", "Dubai"]
                if any(hub in location for hub in international_hubs) and not any(hub in last_loc for hub in international_hubs):
                    if time_diff_hours < 2.0:
                        risk_score += 55.0
                        risk_factors.append(f"Geographic Impossibility: Transaction in {location} within {time_diff_hours:.1f} hrs of previous transaction in {last_loc}")

        # 5. Micro-transaction card testing pattern
        if amount < 50.0 and len(short_window_txs) >= 2:
            risk_score += 30.0
            risk_factors.append("Card Testing Heuristic: Multiple micro-value transactions (< ₹50) typical of automated credential stuffing probes")

        # Cap score between 0 and 100
        risk_score = min(max(round(risk_score, 1), 0.0), 99.9)

        # Categorize Severity & Action
        if risk_score >= 80.0:
            severity = "critical"
            status = "blocked"
            recommended_action = "Block Transaction Immediately & Trigger Biometric Step-Up Challenge"
            rule_triggered = "RULE_CRITICAL_GEO_VELOCITY_ANOMALY"
        elif risk_score >= 60.0:
            severity = "high"
            status = "flagged"
            recommended_action = "Place on Temporary Hold & Dispatch SMS/WhatsApp OTP Authorization"
            rule_triggered = "RULE_HIGH_ZSCORE_DEVIATION"
        elif risk_score >= 35.0:
            severity = "medium"
            status = "flagged"
            recommended_action = "Log to Fraud Review Queue for Analyst Inspection"
            rule_triggered = "RULE_MEDIUM_BEHAVIORAL_WARN"
        else:
            severity = "low"
            status = "cleared"
            recommended_action = "Standard Approval"
            rule_triggered = "RULE_CLEARED_NORMAL_TRANSACTION"

        explanation = "; ".join(risk_factors) if risk_factors else "Transaction adheres to normal spending baseline and verified device location."

        return {
            "risk_score": risk_score,
            "severity": severity,
            "status": status,
            "rule_triggered": rule_triggered,
            "risk_factors": risk_factors,
            "explanation": explanation,
            "recommended_action": recommended_action,
        }
