import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional
import openpyxl
from openpyxl import Workbook

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
TX_EXCEL_PATH = BACKEND_DIR / "transactions_ledger.xlsx"

FINPILOT_SHEET = "FinPilot_Records"
FINPILOT_HEADERS = [
    "Record ID",
    "User ID",
    "User Email",
    "Type (Income/Expense)",
    "Category",
    "Amount (INR)",
    "Description",
    "Payment Method",
    "Is Recurring",
    "Recorded At (UTC)",
]

FRAUD_SHEET = "FraudShield_Transactions"
FRAUD_HEADERS = [
    "Transaction ID",
    "User ID",
    "User Email",
    "Account Number",
    "Merchant",
    "Category",
    "Amount (INR)",
    "Location",
    "Status",
    "Risk Score",
    "Flag Reasons",
    "Timestamp (UTC)",
]

_tx_excel_lock = threading.Lock()


def ensure_transactions_excel_exists() -> Path:
    """Creates transactions_ledger.xlsx with FinPilot_Records and FraudShield_Transactions sheets if missing."""
    if not TX_EXCEL_PATH.exists():
        wb = Workbook()
        ws1 = wb.active
        ws1.title = FINPILOT_SHEET
        ws1.append(FINPILOT_HEADERS)

        ws2 = wb.create_sheet(title=FRAUD_SHEET)
        ws2.append(FRAUD_HEADERS)

        wb.save(TX_EXCEL_PATH)
        wb.close()
    else:
        wb = openpyxl.load_workbook(TX_EXCEL_PATH)
        changed = False
        if FINPILOT_SHEET not in wb.sheetnames:
            ws1 = wb.create_sheet(title=FINPILOT_SHEET)
            ws1.append(FINPILOT_HEADERS)
            changed = True
        if FRAUD_SHEET not in wb.sheetnames:
            ws2 = wb.create_sheet(title=FRAUD_SHEET)
            ws2.append(FRAUD_HEADERS)
            changed = True
        if changed:
            wb.save(TX_EXCEL_PATH)
        wb.close()
    return TX_EXCEL_PATH


def append_financial_record_to_excel(
    record_id: int,
    user_id: int,
    user_email: str,
    record_type: str,
    category: str,
    amount: float,
    description: Optional[str] = "",
    payment_method: str = "UPI/Bank Transfer",
    is_recurring: bool = False,
    recorded_at: Optional[datetime] = None,
) -> None:
    """Logs a FinPilot income or expense entry to transactions_ledger.xlsx -> FinPilot_Records."""
    with _tx_excel_lock:
        ensure_transactions_excel_exists()
        wb = openpyxl.load_workbook(TX_EXCEL_PATH)
        try:
            ws = wb[FINPILOT_SHEET]
            dt_str = (recorded_at or datetime.now(timezone.utc)).isoformat()
            ws.append([
                record_id,
                user_id,
                (user_email or "").strip().lower(),
                (record_type or "expense").upper(),
                category or "General",
                float(amount or 0.0),
                description or "",
                payment_method or "UPI/Bank Transfer",
                bool(is_recurring),
                dt_str,
            ])
            wb.save(TX_EXCEL_PATH)
        finally:
            wb.close()


def delete_financial_record_from_excel(record_id: int) -> None:
    """Removes a deleted FinPilot record from FinPilot_Records by Record ID."""
    with _tx_excel_lock:
        if not TX_EXCEL_PATH.exists():
            return
        wb = openpyxl.load_workbook(TX_EXCEL_PATH)
        try:
            if FINPILOT_SHEET not in wb.sheetnames:
                return
            ws = wb[FINPILOT_SHEET]
            for idx in range(ws.max_row, 1, -1):
                if ws.cell(idx, 1).value == record_id:
                    ws.delete_rows(idx)
            wb.save(TX_EXCEL_PATH)
        finally:
            wb.close()


def append_fraud_transaction_to_excel(
    transaction_id: int,
    user_id: int,
    user_email: str,
    account_number: str,
    merchant: str,
    category: str,
    amount: float,
    location: str,
    status: str,
    risk_score: float,
    risk_factors: Optional[List[str]] = None,
    timestamp: Optional[datetime] = None,
) -> None:
    """Logs a FraudShield scanned transaction to transactions_ledger.xlsx -> FraudShield_Transactions."""
    with _tx_excel_lock:
        ensure_transactions_excel_exists()
        wb = openpyxl.load_workbook(TX_EXCEL_PATH)
        try:
            ws = wb[FRAUD_SHEET]
            dt_str = (timestamp or datetime.now(timezone.utc)).isoformat()
            reasons_str = "; ".join(risk_factors or []) if risk_factors else "None"
            ws.append([
                transaction_id,
                user_id,
                (user_email or "").strip().lower(),
                account_number or "SB-883920194",
                merchant or "",
                category or "Retail",
                float(amount or 0.0),
                location or "Mumbai, India",
                (status or "cleared").upper(),
                float(risk_score or 0.0),
                reasons_str,
                dt_str,
            ])
            wb.save(TX_EXCEL_PATH)
        finally:
            wb.close()


def update_fraud_transaction_status_in_excel(transaction_id: int, new_status: str) -> None:
    """Updates transaction status in FraudShield_Transactions when a fraud alert is resolved."""
    with _tx_excel_lock:
        if not TX_EXCEL_PATH.exists():
            return
        wb = openpyxl.load_workbook(TX_EXCEL_PATH)
        try:
            if FRAUD_SHEET not in wb.sheetnames:
                return
            ws = wb[FRAUD_SHEET]
            for idx in range(2, ws.max_row + 1):
                if ws.cell(idx, 1).value == transaction_id:
                    ws.cell(idx, 9).value = (new_status or "").upper()
            wb.save(TX_EXCEL_PATH)
        finally:
            wb.close()
