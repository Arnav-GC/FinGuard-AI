import threading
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

SIGNIN_EXCEL_PATH = BACKEND_DIR / "user_signins_log.xlsx"
SIGNIN_SHEET_NAME = "SignInLogs"
SIGNIN_HEADERS = [
    "User ID",
    "Full Name",
    "Email",
    "Role",
    "Sign-In Count",
    "Session Type",
    "Signed In At (UTC)",
    "Client IP",
    "User-Agent",
]

_excel_lock = threading.Lock()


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
        wb.close()
    return EXCEL_FILE_PATH


def ensure_signin_excel_exists() -> Path:
    """Creates user_signins_log.xlsx with headers if it does not already exist."""
    if not SIGNIN_EXCEL_PATH.exists():
        wb = Workbook()
        ws = wb.active
        ws.title = SIGNIN_SHEET_NAME
        ws.append(SIGNIN_HEADERS)
        wb.save(SIGNIN_EXCEL_PATH)
        wb.close()
    return SIGNIN_EXCEL_PATH


def find_user_in_excel(email: str) -> Optional[Dict[str, Any]]:
    """Reads users_registry.xlsx and returns the user row matching email (case-insensitive)."""
    target = (email or "").strip().lower()
    if not target:
        return None

    with _excel_lock:
        ensure_excel_exists()
        wb = openpyxl.load_workbook(EXCEL_FILE_PATH, read_only=True, data_only=True)
        try:
            ws = wb[SHEET_NAME] if SHEET_NAME in wb.sheetnames else wb.active
            for row in ws.iter_rows(min_row=2, values_only=True):
                if not row or len(row) < 4:
                    continue
                row_email = str(row[1] or "").strip().lower()
                if row_email == target:
                    return {
                        "full_name": str(row[0] or "").strip(),
                        "email": row_email,
                        "password_hash": str(row[2] or "").strip(),
                        "role": str(row[3] or "user").strip(),
                        "created_at": str(row[4] or ""),
                    }
        finally:
            wb.close()
    return None


def append_user_to_excel(full_name: str, email: str, password_hash: str, role: str = "user") -> None:
    """Appends a newly registered user's info to users_registry.xlsx."""
    clean_email = (email or "").strip().lower()
    if not clean_email:
        return

    with _excel_lock:
        ensure_excel_exists()
        wb = openpyxl.load_workbook(EXCEL_FILE_PATH)
        try:
            ws = wb[SHEET_NAME] if SHEET_NAME in wb.sheetnames else wb.active
            for row in ws.iter_rows(min_row=2, values_only=True):
                if row and len(row) >= 2 and str(row[1] or "").strip().lower() == clean_email:
                    return
            ws.append([
                (full_name or "").strip(),
                clean_email,
                password_hash,
                role or "user",
                datetime.now(timezone.utc).isoformat(),
            ])
            wb.save(EXCEL_FILE_PATH)
        finally:
            wb.close()


def verify_login_against_excel(email: str, plain_password: str) -> Optional[Dict[str, Any]]:
    """Compares submitted login credentials against users_registry.xlsx."""
    record = find_user_in_excel(email)
    if not record:
        return None
    if not _verify_bcrypt(plain_password, record["password_hash"]):
        return None
    return record


def record_user_signin_in_excel(
    user_id: int,
    full_name: str,
    email: str,
    role: str = "user",
    client_ip: str = "",
    user_agent: str = "",
) -> int:
    """
    Logs every sign-in event into a dedicated Excel sheet (user_signins_log.xlsx),
    tracking whether it is a first-time or returning sign-in and total sign-in count.
    """
    clean_email = (email or "").strip().lower()
    with _excel_lock:
        ensure_signin_excel_exists()
        wb = openpyxl.load_workbook(SIGNIN_EXCEL_PATH)
        try:
            ws = wb[SIGNIN_SHEET_NAME] if SIGNIN_SHEET_NAME in wb.sheetnames else wb.active
            prior_count = 0
            for row in ws.iter_rows(min_row=2, values_only=True):
                if row and len(row) >= 3 and str(row[2] or "").strip().lower() == clean_email:
                    prior_count += 1

            sign_in_count = prior_count + 1
            session_type = "Returning Sign-In" if sign_in_count > 1 else "First Sign-In"
            ws.append([
                user_id,
                (full_name or "").strip(),
                clean_email,
                role or "user",
                sign_in_count,
                session_type,
                datetime.now(timezone.utc).isoformat(),
                (client_ip or "unknown").strip(),
                (user_agent or "unknown")[:200].strip(),
            ])
            wb.save(SIGNIN_EXCEL_PATH)
            return sign_in_count
        finally:
            wb.close()
