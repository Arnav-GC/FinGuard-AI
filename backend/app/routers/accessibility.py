from pydantic import BaseModel
from typing import Optional, List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.routers.auth import get_current_user
from app.agents.tools import registry

router = APIRouter(prefix="/accessibility", tags=["OmniAccess (Universal Accessibility)"])

class SimplifyRequest(BaseModel):
    text: str
    target_grade: Optional[str] = "plain_english"

@router.post("/simplify")
def simplify_text(req: SimplifyRequest):
    tool_res = registry.execute("simplify_financial_text", text=req.text, reading_level=req.target_grade)
    return tool_res["result"]

@router.get("/wcag-status")
def get_wcag_status():
    return {
        "status": "compliant",
        "standard": "WCAG 2.2 AA",
        "features_active": [
            "Voice Navigation (Web Speech API Continuous & Push-to-Talk)",
            "Screen Reader & Read Aloud SpeechSynthesis with Word Boundaries",
            "Lexend & Atkinson Hyperlegible Dyslexia Typography",
            "High Contrast Dark & Yellow-on-Black Themes",
            "Simplified Plain-English Cognitive Comprehension Mode",
            "Full Keyboard Tab Traversal & ARIA Live Regions"
        ]
    }
