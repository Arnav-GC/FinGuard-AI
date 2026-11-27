from typing import List, Optional
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.agent_log import AgentExecutionLog, Notification
from app.schemas.agents import (
    AgentLogResponse, NotificationResponse, AgentQueryRequest, AgentQueryResponse
)
from app.routers.auth import get_current_user
from app.agents.orchestrator import orchestrator
from app.agents.tools import registry

router = APIRouter(prefix="/agents", tags=["Central Multi-Agent AI Orchestration"])


@router.post("/chat", response_model=AgentQueryResponse)
async def query_central_orchestrator(
    query_in: AgentQueryRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Submits user prompt to the Central Orchestrator Agent.
    Decomposes query, calls specialized agents on user's real DB data, executes tools,
    uses Gemini if configured (or transparently labels Mock Mode), logs timeline, and returns structured output.
    """
    return await orchestrator.handle_user_query(
        prompt=query_in.prompt,
        context_module=query_in.context_module or "general",
        context_data=query_in.context_data or {},
        db=db,
        user_id=current_user.id,
    )


@router.get("/logs", response_model=List[AgentLogResponse])
def get_execution_logs(
    workflow_id: Optional[str] = None,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Returns agent execution logs scoped to the current user (or all logs for reviewers)."""
    query = db.query(AgentExecutionLog)
    if current_user.role not in ("reviewer", "admin"):
        query = query.filter(AgentExecutionLog.user_id == current_user.id)
    if workflow_id:
        query = query.filter(AgentExecutionLog.workflow_id == workflow_id)
    return query.order_by(AgentExecutionLog.created_at.desc()).limit(limit).all()


@router.get("/tools")
def get_registered_tools():
    """Lists all active backend tools available to agents."""
    return registry.list_tools()


@router.get("/notifications", response_model=List[NotificationResponse])
def get_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(20)
        .all()
    )


@router.patch("/notifications/{notif_id}/read")
def mark_notification_read(
    notif_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notif = db.query(Notification).filter(Notification.id == notif_id, Notification.user_id == current_user.id).first()
    if notif:
        notif.is_read = True
        db.commit()
    return {"status": "success"}
