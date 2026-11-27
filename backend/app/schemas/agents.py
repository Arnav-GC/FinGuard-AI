from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime


class AgentLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    workflow_id: str
    user_id: Optional[int]
    agent_name: str
    step_number: int
    task_description: str
    tool_name: Optional[str]
    input_payload: Dict[str, Any]
    output_payload: Dict[str, Any]
    status: str
    execution_time_ms: float
    created_at: datetime


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    title: str
    message: str
    category: str
    severity: str
    is_read: bool
    action_url: Optional[str]
    created_at: datetime


class AgentQueryRequest(BaseModel):
    prompt: str
    context_module: Optional[str] = "general"
    context_data: Optional[Dict[str, Any]] = None


class AgentQueryResponse(BaseModel):
    workflow_id: str
    orchestrator_summary: str
    primary_agent: str
    participating_agents: List[str]
    tools_executed: List[str]
    structured_data: Dict[str, Any]
    plain_language_explanation: str
    ai_mode: str = "mock"
    ai_provider: str = "deterministic_mock"
    ai_model: Optional[str] = None
    ai_notice: str = ""
    logs: List[AgentLogResponse]


class CrossModuleWorkflowRequest(BaseModel):
    workflow_type: str
    entity_id: Optional[int] = None
    params: Optional[Dict[str, Any]] = None
