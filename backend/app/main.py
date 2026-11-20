import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.database import engine, Base, SessionLocal
from app.models import *
from app.routers import auth, finance, fraud, loans, insurance, agents, accessibility, demo

# Create database tables
Base.metadata.create_all(bind=engine)

# Initialize clean base accounts if database is brand new (starting at 0 records)
try:
    with SessionLocal() as db:
        user_count = db.query(User).count()
        if user_count == 0:
            print("[Startup] Creating default accounts with zero records...")
            demo.create_clean_users(db)
except Exception as e:
    print(f"[Startup] User initialization note: {e}")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="FinGuard AI — Enterprise Agentic AI Financial Intelligence Platform for BFSI"
)

# CORS configuration for Vite frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount uploads directory for static document previews
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Include Routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(finance.router, prefix=settings.API_V1_STR)
app.include_router(fraud.router, prefix=settings.API_V1_STR)
app.include_router(loans.router, prefix=settings.API_V1_STR)
app.include_router(insurance.router, prefix=settings.API_V1_STR)
app.include_router(agents.router, prefix=settings.API_V1_STR)
app.include_router(accessibility.router, prefix=settings.API_V1_STR)
app.include_router(demo.router, prefix=settings.API_V1_STR)

@app.get("/")
def root():
    return {
        "platform": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "online",
        "modules": [
            "FinPilot (Personal Finance)",
            "FraudShield (Fraud Detection)",
            "LoanLens (Loan Processing)",
            "ClaimMate (Insurance Claims)",
            "OmniAccess (Universal Accessibility)"
        ],
        "multi_agent_orchestration": "active",
        "docs_url": "/docs"
    }

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "mock_ai_mode": settings.MOCK_AI_MODE,
        "database": "connected"
    }
