from datetime import datetime, timedelta, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
import bcrypt
import jwt

from app.config import settings
from app.database import get_db
from app.models.user import User, UserPreference
from app.schemas.auth import (
    UserCreate, UserLogin, UserResponse, TokenResponse,
    UserPreferenceUpdate, UserPreferenceResponse
)
from app.services.user_excel_store import (
    find_user_in_excel,
    append_user_to_excel,
    verify_login_against_excel,
    record_user_signin_in_excel,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_STR}/auth/login", auto_error=False)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password[:72].encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False


def get_password_hash(password: str) -> str:
    return bcrypt.hashpw(password[:72].encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    now = datetime.now(timezone.utc)
    expire = now + (expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire, "iat": now})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def get_current_user(token: Optional[str] = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id_raw = payload.get("sub")
        if user_id_raw is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token payload")
        user_id = int(user_id_raw)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token has expired")
    except (jwt.InvalidTokenError, ValueError, TypeError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token signature")

    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found or inactive")
    return user


def require_reviewer(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role not in ("reviewer", "admin"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Reviewer or admin privileges required for this action",
        )
    return current_user


@router.post("/register", response_model=TokenResponse)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    clean_email = (user_in.email or "").strip().lower()
    existing_sql = db.query(User).filter(User.email == clean_email).first()
    existing_excel = find_user_in_excel(clean_email)
    if existing_sql or existing_excel:
        raise HTTPException(status_code=400, detail="User with this email already exists")

    hashed = get_password_hash(user_in.password)
    # Record registration details in Excel registry sheet
    append_user_to_excel(user_in.full_name, clean_email, hashed, role="user")

    # Public self-registration always assigns standard 'user' role to prevent privilege escalation
    user = User(
        email=clean_email,
        hashed_password=hashed,
        full_name=user_in.full_name,
        role="user",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    prefs = UserPreference(
        user_id=user.id,
        theme="light",
        high_contrast=False,
        font_scale="normal",
        dyslexia_font=False,
        simplified_mode=False,
        voice_navigation=True,
        tts_enabled=True,
        demo_mode=True,
    )
    db.add(prefs)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id), "email": user.email, "role": user.role})
    return {"access_token": token, "token_type": "bearer", "user": user}


DEMO_EMAILS = {"demo@finguard.ai", "underwriter@finguard.ai"}


@router.post("/login", response_model=TokenResponse)
def login(login_in: UserLogin, request: Request, db: Session = Depends(get_db)):
    clean_email = (login_in.email or "").strip().lower()

    # 1. Compare credentials against users_registry.xlsx (for real registered users)
    excel_record = None if clean_email in DEMO_EMAILS else verify_login_against_excel(clean_email, login_in.password)
    if excel_record:
        user = db.query(User).filter(User.email == clean_email).first()
        if not user:
            # Sync Excel-registered user into SQLite if missing
            user = User(
                email=clean_email,
                hashed_password=excel_record["password_hash"],
                full_name=excel_record["full_name"],
                role=excel_record["role"] or "user",
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            db.add(UserPreference(user_id=user.id, theme="light"))
            db.commit()
    else:
        # 2. Check SQLite (e.g. demo accounts or existing DB users)
        user = db.query(User).filter(User.email == clean_email).first()
        if not user or not verify_password(login_in.password, user.hashed_password):
            raise HTTPException(status_code=400, detail="Incorrect email or password")
        if clean_email not in DEMO_EMAILS:
            append_user_to_excel(user.full_name, user.email, user.hashed_password, role=user.role)

    # Record sign-in event to dedicated Excel sheet (real users only; never demo accounts)
    if clean_email not in DEMO_EMAILS:
        client_ip = request.client.host if request.client else "unknown"
        user_agent = request.headers.get("user-agent", "unknown")
        record_user_signin_in_excel(
            user_id=user.id,
            full_name=user.full_name,
            email=user.email,
            role=user.role,
            client_ip=client_ip,
            user_agent=user_agent,
        )

    token = create_access_token({"sub": str(user.id), "email": user.email, "role": user.role})
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.patch("/preferences", response_model=UserPreferenceResponse)
def update_preferences(
    prefs_in: UserPreferenceUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prefs = current_user.preferences
    if not prefs:
        prefs = UserPreference(user_id=current_user.id)
        db.add(prefs)

    for field, val in prefs_in.model_dump(exclude_unset=True).items():
        setattr(prefs, field, val)

    db.commit()
    db.refresh(prefs)
    return prefs
