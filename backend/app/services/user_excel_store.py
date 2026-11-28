import os
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional, Dict, Any
import openpyxl
from openpyxl import Workbook
import bcrypt

BACKEND_DIR = Path(__file__).resolve().parent.parent.parent
EXCEL_FILE_PATH = BACKEND_DIR / "users_registry.xlsx"
SHEET_NAME = "Users"
HEADERS = ["Full Name", "Email", "Password Hash", "Role", "Registered At (UTC)"]


def _verify_bcrypt(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password[:72].encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False


def ensure_excel_exists() -> Path:
    """Creates users_registry.xlsx with headers if it does not already exist."""
    if not EXCEL_FILE_PATH.exists():
        wb = Workbook()
        ws = wb.active
        ws.title = SHEET_NAME
        ws.append(HEADERS)
        wb.save(EXCEL_FILE_PATH)
    return EXCEL_FILE_PATH


def find_user_in_excel(email: str) -> Optional[Dict[str, Any]]:
    """Reads users_registry.xlsx and returns the user row matching email (case-insensitive)."""
    ensure_excel_exists()
    target = (email or "").strip().lower()
    if not target:
        return None

    wb = openpyxl.load_workbook(EXCEL_FILE_PATH, read_only=True, data_only=True)
    ws = wb[SHEET_NAME] if SHEET_NAME in wb.sheetnames else wb.active
    for row in ws.iter_rows(min_row=2, values_only=True):
        if not row or len(row) < 4:
            continue
        row_email = str(row[1] or "").strip().lower()
        if row_email == target:
            wb.close()
            return {
                "full_name": str(row[0] or "").strip(),
                "email": row_email,
                "password_hash": str(row[2] or "").strip(),
                "role": str(row[3] or "user").strip(),
                "created_at": str(row[4] or ""),
            }
    wb.close()
    return None


def append_user_to_excel(full_name: str, email: str, password_hash: str, role: str = "user") -> None:
    """Appends a newly registered user's info to users_registry.xlsx."""
    ensure_excel_exists()
    clean_email = (email or "").strip().lower()
    if find_user_in_excel(clean_email):
        return

    wb = openpyxl.load_workbook(EXCEL_FILE_PATH)
    ws = wb[SHEET_NAME] if SHEET_NAME in wb.sheetnames else wb.active
    ws.append([
        (full_name or "").strip(),
        clean_email,
        password_hash,
        role or "user",
        datetime.now(timezone.utc).isoformat(),
    ])
    wb.save(EXCEL_FILE_PATH)
    wb.close()


def verify_login_against_excel(email: str, plain_password: str) -> Optional[Dict[str, Any]]:
    """Compares submitted login credentials against users_registry.xlsx."""
    record = find_user_in_excel(email)
    if not record:
        return None
    if not _verify_bcrypt(plain_password, record["password_hash"]):
        return None
    return record
