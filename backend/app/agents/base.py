"""
Base Agent Class for FinGuard AI
Provides structured tool invocation, database execution logging,
and multi-agent context forwarding.
"""
from typing import Dict, Any, List, Optional
import time
from sqlalchemy.orm import Session
from app.models.agent_log import AgentExecutionLog
from app.agents.tools import registry
from app.agents.llm_client import llm_client

class BaseAgent:
    def __init__(self, name: str, role: str, system_prompt: str):
        self.name = name
        self.role = role
        self.system_prompt = system_prompt

    async def execute_task(
        self,
        task_description: str,
        input_data: Dict[str, Any],
        workflow_id: str,
        step_number: int,
        db: Optional[Session] = None,
        user_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """Runs the agent's task, executes necessary tools, logs to DB, and returns structured result."""
        start_time = time.time()
        tool_used = None
        tool_result = None

        # Execute agent-specific logic in child classes
        output_payload = await self.process(task_description, input_data, workflow_id)

        duration_ms = round((time.time() - start_time) * 1000, 2)
        tool_name = output_payload.get("tool_used", None)

        # Persist to database if db session provided
        if db:
            try:
                log_entry = AgentExecutionLog(
                    workflow_id=workflow_id,
                    user_id=user_id,
                    agent_name=self.name,
                    step_number=step_number,
                    task_description=task_description,
                    tool_name=tool_name,
                    input_payload={k: v for k, v in input_data.items() if k not in ["db", "password"]},
                    output_payload={k: v for k, v in output_payload.items() if k not in ["db"]},
                    status=output_payload.get("status", "success"),
                    execution_time_ms=duration_ms
                )
                db.add(log_entry)
                db.commit()
                db.refresh(log_entry)
            except Exception as e:
                print(f"[BaseAgent] Could not write agent log: {e}")
                db.rollback()

        return output_payload

    async def process(
        self,
        task_description: str,
        input_data: Dict[str, Any],
        workflow_id: str
    ) -> Dict[str, Any]:
        """Override in subclasses to provide specific agent capabilities."""
        raise NotImplementedError("Subclasses must implement process()")
