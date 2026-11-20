from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime

class AgentLogResponse(BaseModel):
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

    class Config:
        from_attributes = True

class NotificationResponse(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    category: str
    severity: str
    is_read: bool
    action_url: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True

class AgentQueryRequest(BaseModel):
    prompt: str
    context_module: Optional[str] = "general" # finpilot, fraudshield, loanlens, claimmate, omniaccess, general
    context_data: Optional[Dict[str, Any]] = None

class AgentQueryResponse(BaseModel):
    workflow_id: str
    orchestrator_summary: str
    primary_agent: str
    participating_agents: List[str]
    tools_executed: List[str]
    structured_data: Dict[str, Any]
    plain_language_explanation: str
    logs: List[AgentLogResponse]

class CrossModuleWorkflowRequest(BaseModel):
    workflow_type: str # loan_verification_pipeline, fraud_investigation_pipeline, claim_assessment_pipeline, monthly_audit_pipeline
    entity_id: Optional[int] = None
    params: Optional[Dict[str, Any]] = None
