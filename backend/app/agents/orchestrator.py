import uuid
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session

from app.agents.base import BaseAgent
from app.agents.doc_agent import DocumentProcessingAgent
from app.agents.verification_agent import LoanVerificationAgent
from app.agents.financial_agent import FinancialAgent
from app.agents.fraud_agent import FraudDetectionAgent
from app.agents.insurance_agent import InsuranceAgent
from app.agents.accessibility_agent import AccessibilityAgent
from app.agents.llm_client import llm_client
from app.models.agent_log import AgentExecutionLog

class CentralOrchestratorAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            name="Central Orchestrator Agent",
            role="Multi-Agent Coordinator, Workflow Router & Cross-Module Intelligence Hub",
            system_prompt="You orchestrate multi-agent financial intelligence workflows, coordinating between FinPilot, FraudShield, LoanLens, ClaimMate, and OmniAccess."
        )
        # Register specialized agents
        self.agents = {
            "financial": FinancialAgent(),
            "fraud": FraudDetectionAgent(),
            "document": DocumentProcessingAgent(),
            "verification": LoanVerificationAgent(),
            "insurance": InsuranceAgent(),
            "accessibility": AccessibilityAgent(),
        }

    async def process(self, task_description: str, input_data: Dict[str, Any], workflow_id: str) -> Dict[str, Any]:
        """Orchestrator execution logic for tracking intent and dispatching tasks."""
        return {
            "status": "success",
            "tool_used": "route_intent",
            "task_description": task_description,
            "dispatched_to": input_data.get("route_decision", {}).get("primary", "general"),
            "summary": f"Orchestrator plan: {task_description}"
        }

    async def handle_user_query(
        self,
        prompt: str,
        context_module: str = "general",
        context_data: Optional[Dict[str, Any]] = None,
        db: Optional[Session] = None,
        user_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        Analyzes user query, selects appropriate agent(s), executes tool chain,
        and provides structured output with plain-language explanation and execution logs.
        """
        workflow_id = f"wf-{uuid.uuid4().hex[:10]}"
        context_data = context_data or {}
        prompt_lower = prompt.lower()

        # Step 1: Orchestrator identifies route
        route_decision = self._route_intent(prompt_lower, context_module)
        primary_agent_key = route_decision["primary"]
        pipeline_steps = route_decision["steps"]

        step_counter = 1
        # Log orchestrator initial dispatch
        await self.execute_task(
            task_description=f"Orchestrator decomposing intent: '{prompt[:60]}...'",
            input_data={"prompt": prompt, "route_decision": route_decision},
            workflow_id=workflow_id,
            step_number=step_counter,
            db=db,
            user_id=user_id
        )

        agent_results = {}
        tools_executed = []
        participating_agents = [self.name]

        # Step 2: Execute each agent in the decided pipeline
        for step in pipeline_steps:
            step_counter += 1
            agent_key = step["agent"]
            task_desc = step["task"]
            agent = self.agents.get(agent_key)
            if not agent:
                continue

            participating_agents.append(agent.name)
            # Combine context with any prior step outputs
            step_input = {**context_data, **agent_results}
            agent_out = await agent.execute_task(
                task_description=task_desc,
                input_data=step_input,
                workflow_id=workflow_id,
                step_number=step_counter,
                db=db,
                user_id=user_id
            )
            agent_results[agent_key] = agent_out
            if agent_out.get("tool_used"):
                tools_executed.append(agent_out["tool_used"])

        # Step 3: Accessibility Agent converts findings into Plain English
        step_counter += 1
        summary_raw = self._synthesize_summary(agent_results, prompt)
        a11y_out = await self.agents["accessibility"].execute_task(
            task_description="Translate technical findings to accessible plain language",
            input_data={"text": summary_raw},
            workflow_id=workflow_id,
            step_number=step_counter,
            db=db,
            user_id=user_id
        )
        agent_results["accessibility"] = a11y_out
        participating_agents.append(self.agents["accessibility"].name)
        if a11y_out.get("tool_used"):
            tools_executed.append(a11y_out["tool_used"])

        # Fetch all execution logs from db for this workflow
        logs = []
        if db:
            db_logs = db.query(AgentExecutionLog).filter(AgentExecutionLog.workflow_id == workflow_id).order_by(AgentExecutionLog.step_number.asc()).all()
            logs = [
                {
                    "id": l.id,
                    "workflow_id": l.workflow_id,
                    "agent_name": l.agent_name,
                    "step_number": l.step_number,
                    "task_description": l.task_description,
                    "tool_name": l.tool_name,
                    "input_payload": l.input_payload,
                    "output_payload": l.output_payload,
                    "status": l.status,
                    "execution_time_ms": l.execution_time_ms,
                    "created_at": l.created_at
                }
                for l in db_logs
            ]

        return {
            "workflow_id": workflow_id,
            "orchestrator_summary": summary_raw,
            "primary_agent": self.agents[primary_agent_key].name if primary_agent_key in self.agents else self.name,
            "participating_agents": list(dict.fromkeys(participating_agents)),
            "tools_executed": tools_executed,
            "structured_data": agent_results,
            "plain_language_explanation": a11y_out.get("simplified_text", summary_raw),
            "logs": logs
        }

    async def run_loan_pipeline(
        self,
        loan_application: Dict[str, Any],
        documents: List[Dict[str, Any]],
        db: Optional[Session] = None,
        user_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """Cross-module pipeline: DocAgent -> VerifyAgent -> FinancialAgent -> AccessibilityAgent"""
        workflow_id = f"wf-loan-{uuid.uuid4().hex[:8]}"
        step = 1

        # Step 1: Orchestrator kick-off
        await self.execute_task(
            task_description=f"Initiating end-to-end loan application verification pipeline for {loan_application.get('applicant_name')}",
            input_data={"loan_application": loan_application, "document_count": len(documents)},
            workflow_id=workflow_id,
            step_number=step,
            db=db,
            user_id=user_id
        )

        # Step 2: Document Extraction
        step += 1
        extracted_doc_data = {}
        for doc in documents:
            doc_out = await self.agents["document"].execute_task(
                task_description=f"Extract structured key/value fields from {doc.get('document_type', 'document')}",
                input_data={
                    "file_path": doc.get("file_path"),
                    "doc_type": doc.get("document_type"),
                    "extracted_fields": doc.get("extracted_fields")
                },
                workflow_id=workflow_id,
                step_number=step,
                db=db,
                user_id=user_id
            )
            extracted_doc_data[doc.get("document_type", "doc")] = doc_out.get("extracted_fields", {})

        # Step 3: Loan Verification Agent
        step += 1
        salary_slip_info = extracted_doc_data.get("salary_slip", {})
        tax_info = extracted_doc_data.get("tax_return_itr", {})
        
        declared_inc = float(loan_application.get("declared_monthly_income", 0.0))
        extracted_sal = float(salary_slip_info.get("gross_salary") or salary_slip_info.get("net_salary") or 0.0)

        verify_input = {
            "declared_income": declared_inc,
            "extracted_salary": extracted_sal,
            "declared_emis": float(loan_application.get("current_existing_emis", 0.0)),
            "requested_amount": float(loan_application.get("requested_amount", 100000.0)),
            "tenure_months": int(loan_application.get("tenure_months", 12)),
            "pan_slip": salary_slip_info.get("pan"),
            "pan_itr": tax_info.get("pan") or loan_application.get("pan_number")
        }
        verify_out = await self.agents["verification"].execute_task(
            task_description="Cross-verify income discrepancy, PAN consistency & FOIR debt limits",
            input_data=verify_input,
            workflow_id=workflow_id,
            step_number=step,
            db=db,
            user_id=user_id
        )

        # Step 4: Plain Language explanation
        step += 1
        raw_msg = (
            f"Loan verification completed with risk tier {verify_out.get('credit_risk_tier')}. "
            f"Projected debt-to-income FOIR ratio is {verify_out.get('projected_foir')}%. "
            f"Estimated monthly installment is ₹{verify_out.get('estimated_new_emi'):,.2f}."
        )
        a11y_out = await self.agents["accessibility"].execute_task(
            task_description="Translate loan underwriting verdict to plain English",
            input_data={"text": raw_msg},
            workflow_id=workflow_id,
            step_number=step,
            db=db,
            user_id=user_id
        )

        # Gather logs
        logs = []
        if db:
            db_logs = db.query(AgentExecutionLog).filter(AgentExecutionLog.workflow_id == workflow_id).order_by(AgentExecutionLog.step_number.asc()).all()
            logs = [{"id": l.id, "workflow_id": l.workflow_id, "agent_name": l.agent_name, "step_number": l.step_number, "task_description": l.task_description, "tool_name": l.tool_name, "status": l.status, "execution_time_ms": l.execution_time_ms} for l in db_logs]

        return {
            "workflow_id": workflow_id,
            "verification_score": verify_out.get("verification_score"),
            "credit_risk_tier": verify_out.get("credit_risk_tier"),
            "projected_foir": verify_out.get("projected_foir"),
            "estimated_new_emi": verify_out.get("estimated_new_emi"),
            "checks": verify_out.get("checks", []),
            "plain_language_explanation": a11y_out.get("simplified_text"),
            "extracted_doc_data": extracted_doc_data,
            "logs": logs
        }

    async def run_fraud_investigation_pipeline(
        self,
        transaction: Dict[str, Any],
        recent_transactions: List[Dict[str, Any]],
        db: Optional[Session] = None,
        user_id: Optional[int] = None
    ) -> Dict[str, Any]:
        """Cross-module pipeline: FraudAgent -> Orchestrator -> AccessibilityAgent"""
        workflow_id = f"wf-fraud-{uuid.uuid4().hex[:8]}"
        step = 1

        # Step 1: Orchestrator dispatch
        await self.execute_task(
            task_description=f"Investigating suspicious transaction of ₹{transaction.get('amount', 0.0):,.2f} at {transaction.get('merchant')}",
            input_data={"transaction": transaction},
            workflow_id=workflow_id,
            step_number=step,
            db=db,
            user_id=user_id
        )

        # Step 2: Fraud Detection Agent
        step += 1
        fraud_out = await self.agents["fraud"].execute_task(
            task_description="Execute real-time rule scanning & Z-score spending anomaly evaluation",
            input_data={"transaction": transaction, "recent_transactions": recent_transactions},
            workflow_id=workflow_id,
            step_number=step,
            db=db,
            user_id=user_id
        )

        # Step 3: Accessibility Agent
        step += 1
        a11y_out = await self.agents["accessibility"].execute_task(
            task_description="Produce accessible, clear fraud alert notification",
            input_data={"text": f"Warning: {fraud_out.get('explanation')}. Recommended step: {fraud_out.get('recommended_action')}"},
            workflow_id=workflow_id,
            step_number=step,
            db=db,
            user_id=user_id
        )

        return {
            "workflow_id": workflow_id,
            "fraud_result": fraud_out,
            "plain_language_explanation": a11y_out.get("simplified_text")
        }

    def _route_intent(self, prompt: str, module: str) -> Dict[str, Any]:
        if "fraud" in prompt or "suspicious" in prompt or "blocked" in prompt or module == "fraudshield":
            return {
                "primary": "fraud",
                "steps": [{"agent": "fraud", "task": "Inspect transaction records & evaluate anomaly scoring"}]
            }
        elif "loan" in prompt or "emi" in prompt or "foir" in prompt or "mortgage" in prompt or module == "loanlens":
            return {
                "primary": "verification",
                "steps": [
                    {"agent": "document", "task": "Ingest and parse submitted financial proofs"},
                    {"agent": "verification", "task": "Verify debt-to-income and cross-document coherence"}
                ]
            }
        elif "insurance" in prompt or "claim" in prompt or "policy" in prompt or module == "claimmate":
            return {
                "primary": "insurance",
                "steps": [{"agent": "insurance", "task": "Parse policy schedule & evaluate coverage terms"}]
            }
        elif "budget" in prompt or "expense" in prompt or "saving" in prompt or module == "finpilot":
            return {
                "primary": "financial",
                "steps": [{"agent": "financial", "task": "Analyze monthly cash flow & generate budget optimization suggestions"}]
            }
        elif "simplify" in prompt or "read" in prompt or module == "omniaccess":
            return {
                "primary": "accessibility",
                "steps": [{"agent": "accessibility", "task": "Simplify technical jargon into plain language"}]
            }
        else:
            return {
                "primary": "financial",
                "steps": [
                    {"agent": "financial", "task": "General financial health assessment"},
                    {"agent": "fraud", "task": "Routine security integrity check"}
                ]
            }

    def _synthesize_summary(self, results: Dict[str, Any], prompt: str) -> str:
        summaries = [v.get("summary") for v in results.values() if isinstance(v, dict) and v.get("summary")]
        if summaries:
            return " | ".join(summaries)
        return f"Completed multi-agent processing for request: '{prompt}'."

orchestrator = CentralOrchestratorAgent()
