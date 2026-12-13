import json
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
from app.models.finance import FinancialRecord, Budget, SavingsGoal
from app.models.fraud import Transaction
from app.models.loan import LoanApplication
from app.models.insurance import InsurancePolicy, InsuranceClaim


class CentralOrchestratorAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            name="Central Orchestrator Agent",
            role="Multi-Agent Coordinator, Workflow Router & Cross-Module Intelligence Hub",
            system_prompt=(
                "You orchestrate multi-agent financial intelligence workflows across FinPilot, FraudShield, "
                "LoanLens, ClaimMate, and OmniAccess. Summarize strictly from verified backend tool outputs without inventing figures."
            ),
        )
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
            "summary": f"Orchestrator plan: {task_description}",
        }

    def _hydrate_context_from_db(
        self,
        prompt_lower: str,
        context_data: Dict[str, Any],
        db: Optional[Session],
        user_id: Optional[int],
    ) -> Dict[str, Any]:
        """Loads live database state for the authenticated user so orchestrator queries reflect actual records."""
        enriched = dict(context_data)
        if not db or not user_id:
            return enriched

        if "records" not in enriched:
            records = db.query(FinancialRecord).filter(FinancialRecord.user_id == user_id).all()
            budgets = db.query(Budget).filter(Budget.user_id == user_id).all()
            goals = db.query(SavingsGoal).filter(SavingsGoal.user_id == user_id).all()
            enriched["records"] = [
                {"amount": r.amount, "record_type": r.record_type, "category": r.category, "date": r.date}
                for r in records
            ]
            enriched["budgets"] = [
                {"id": b.id, "category": b.category, "monthly_limit": b.monthly_limit, "month": b.month, "alert_threshold_percent": b.alert_threshold_percent}
                for b in budgets
            ]
            enriched["savings_goals"] = [
                {"title": g.title, "target_amount": g.target_amount, "current_amount": g.current_amount}
                for g in goals
            ]

        if "transaction" not in enriched:
            txs = (
                db.query(Transaction)
                .filter(Transaction.user_id == user_id)
                .order_by(Transaction.timestamp.desc())
                .limit(20)
                .all()
            )
            if txs:
                target_tx = next((t for t in txs if t.status in ("blocked", "flagged")), txs[0])
                enriched["transaction"] = {
                    "merchant": target_tx.merchant,
                    "amount": target_tx.amount,
                    "location": target_tx.location,
                    "timestamp": target_tx.timestamp,
                }
                enriched["recent_transactions"] = [
                    {"amount": t.amount, "location": t.location, "timestamp": t.timestamp}
                    for t in txs if t.id != target_tx.id
                ]

        if "declared_income" not in enriched:
            loan_apps = (
                db.query(LoanApplication)
                .filter(LoanApplication.user_id == user_id)
                .order_by(LoanApplication.created_at.desc())
                .all()
            )
            if loan_apps:
                matched = next(
                    (la for la in loan_apps if la.application_number.lower() in prompt_lower),
                    loan_apps[0],
                )
                salary_doc = next((d for d in matched.documents if "salary" in d.document_type.lower()), None)
                tax_doc = next((d for d in matched.documents if "tax" in d.document_type.lower() or "itr" in d.document_type.lower()), None)
                first_doc = salary_doc or tax_doc or (matched.documents[0] if matched.documents else None)
                if first_doc:
                    enriched["file_path"] = first_doc.file_path
                    enriched["doc_type"] = first_doc.document_type
                    enriched["extracted_fields"] = first_doc.extracted_fields
                sal_fields = salary_doc.extracted_fields if salary_doc and salary_doc.extracted_fields else {}
                tax_fields = tax_doc.extracted_fields if tax_doc and tax_doc.extracted_fields else {}
                enriched["declared_income"] = matched.declared_monthly_income
                enriched["extracted_salary"] = float(sal_fields.get("gross_salary") or sal_fields.get("net_salary") or 0.0)
                enriched["declared_emis"] = matched.current_existing_emis
                enriched["requested_amount"] = matched.requested_amount
                enriched["tenure_months"] = matched.tenure_months
                enriched["pan_slip"] = sal_fields.get("pan")
                enriched["pan_itr"] = tax_fields.get("pan") or matched.pan_number

        if "coverage_amount" not in enriched:
            claims = (
                db.query(InsuranceClaim)
                .filter(InsuranceClaim.user_id == user_id)
                .order_by(InsuranceClaim.created_at.desc())
                .all()
            )
            policies = db.query(InsurancePolicy).filter(InsurancePolicy.user_id == user_id).all()
            if claims:
                cl = claims[0]
                pol = cl.policy
                enriched["coverage_amount"] = pol.coverage_amount if pol else 0.0
                enriched["claim_amount"] = cl.claim_amount
                enriched["incident_type"] = cl.incident_type
                enriched["inclusions"] = pol.inclusions if pol else []
                enriched["exclusions"] = pol.exclusions if pol else []
            elif policies:
                pol = policies[0]
                enriched["coverage_amount"] = pol.coverage_amount
                enriched["claim_amount"] = 0.0
                enriched["incident_type"] = "Policy Review"
                enriched["inclusions"] = pol.inclusions or []
                enriched["exclusions"] = pol.exclusions or []

        return enriched

    async def handle_user_query(
        self,
        prompt: str,
        context_module: str = "general",
        context_data: Optional[Dict[str, Any]] = None,
        db: Optional[Session] = None,
        user_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """
        Analyzes user query, hydrates user DB context, runs specialized domain agents/tools,
        calls Google Gemini when configured (or clearly marks mock mode), and records execution logs.
        """
        workflow_id = f"wf-{uuid.uuid4().hex[:10]}"
        prompt_lower = prompt.lower()
        hydrated_context = self._hydrate_context_from_db(prompt_lower, context_data or {}, db, user_id)

        route_decision = self._route_intent(prompt_lower, context_module)
        primary_agent_key = route_decision["primary"]
        pipeline_steps = route_decision["steps"]

        step_counter = 1
        await self.execute_task(
            task_description=f"Orchestrator decomposing intent: '{prompt[:60]}...'",
            input_data={"prompt": prompt, "route_decision": route_decision},
            workflow_id=workflow_id,
            step_number=step_counter,
            db=db,
            user_id=user_id,
        )

        agent_results = {}
        tools_executed = []
        participating_agents = [self.name]

        for step in pipeline_steps:
            step_counter += 1
            agent_key = step["agent"]
            task_desc = step["task"]
            agent = self.agents.get(agent_key)
            if not agent:
                continue

            participating_agents.append(agent.name)
            step_input = {**hydrated_context, **agent_results}
            agent_out = await agent.execute_task(
                task_description=task_desc,
                input_data=step_input,
                workflow_id=workflow_id,
                step_number=step_counter,
                db=db,
                user_id=user_id,
            )
            agent_results[agent_key] = agent_out
            if agent_out.get("tool_used"):
                tools_executed.append(agent_out["tool_used"])

        deterministic_summary = self._synthesize_summary(agent_results, prompt)
        llm_prompt = (
            f"User query ({context_module}): {prompt}\n\n"
            f"Verified backend tool outputs:\n{json.dumps(agent_results, default=str)[:4000]}\n\n"
            "Provide a clear, concise 2-4 sentence executive answer strictly using the exact numbers and facts above."
        )
        llm_res = await llm_client.generate_structured_response(
            system_instruction=self.system_prompt,
            user_prompt=llm_prompt,
            deterministic_summary=deterministic_summary,
        )
        synthesized_text = llm_res["text"]

        step_counter += 1
        a11y_out = await self.agents["accessibility"].execute_task(
            task_description="Translate technical findings to accessible plain language",
            input_data={"text": synthesized_text},
            workflow_id=workflow_id,
            step_number=step_counter,
            db=db,
            user_id=user_id,
        )
        agent_results["accessibility"] = a11y_out
        participating_agents.append(self.agents["accessibility"].name)
        if a11y_out.get("tool_used"):
            tools_executed.append(a11y_out["tool_used"])

        logs = []
        if db:
            db_logs = (
                db.query(AgentExecutionLog)
                .filter(AgentExecutionLog.workflow_id == workflow_id)
                .order_by(AgentExecutionLog.step_number.asc())
                .all()
            )
            logs = [
                {
                    "id": l.id,
                    "workflow_id": l.workflow_id,
                    "user_id": l.user_id,
                    "agent_name": l.agent_name,
                    "step_number": l.step_number,
                    "task_description": l.task_description,
                    "tool_name": l.tool_name,
                    "input_payload": l.input_payload,
                    "output_payload": l.output_payload,
                    "status": l.status,
                    "execution_time_ms": l.execution_time_ms,
                    "created_at": l.created_at,
                }
                for l in db_logs
            ]

        return {
            "workflow_id": workflow_id,
            "orchestrator_summary": synthesized_text,
            "primary_agent": self.agents[primary_agent_key].name if primary_agent_key in self.agents else self.name,
            "participating_agents": list(dict.fromkeys(participating_agents)),
            "tools_executed": tools_executed,
            "structured_data": agent_results,
            "plain_language_explanation": a11y_out.get("simplified_text", synthesized_text),
            "ai_mode": llm_res["ai_mode"],
            "ai_provider": llm_res["ai_provider"],
            "ai_model": llm_res["model"],
            "ai_notice": llm_res["notice"],
            "logs": logs,
        }

    async def run_loan_pipeline(
        self,
        loan_application: Dict[str, Any],
        documents: List[Dict[str, Any]],
        db: Optional[Session] = None,
        user_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Cross-module pipeline: DocAgent -> VerifyAgent -> LLM/Mock Synthesis -> AccessibilityAgent"""
        workflow_id = f"wf-loan-{uuid.uuid4().hex[:8]}"
        step = 1

        await self.execute_task(
            task_description=f"Initiating end-to-end loan application verification pipeline for {loan_application.get('applicant_name')}",
            input_data={"loan_application": loan_application, "document_count": len(documents)},
            workflow_id=workflow_id,
            step_number=step,
            db=db,
            user_id=user_id,
        )

        step += 1
        extracted_doc_data = {}
        for doc in documents:
            doc_out = await self.agents["document"].execute_task(
                task_description=f"Extract structured key/value fields from {doc.get('document_type', 'document')}",
                input_data={
                    "file_path": doc.get("file_path"),
                    "doc_type": doc.get("document_type"),
                    "extracted_fields": doc.get("extracted_fields"),
                },
                workflow_id=workflow_id,
                step_number=step,
                db=db,
                user_id=user_id,
            )
            extracted_doc_data[doc.get("document_type", "doc")] = doc_out.get("extracted_fields", {})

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
            "pan_itr": tax_info.get("pan") or loan_application.get("pan_number"),
        }
        verify_out = await self.agents["verification"].execute_task(
            task_description="Cross-verify income discrepancy, PAN consistency & FOIR debt limits",
            input_data=verify_input,
            workflow_id=workflow_id,
            step_number=step,
            db=db,
            user_id=user_id,
        )

        raw_msg = (
            f"Loan verification completed with risk tier {verify_out.get('credit_risk_tier')}. "
            f"Projected debt-to-income FOIR ratio is {verify_out.get('projected_foir')}%. "
            f"Estimated monthly installment is ₹{(verify_out.get('estimated_new_emi') or 0.0):,.2f}."
        )
        llm_res = await llm_client.generate_structured_response(
            system_instruction="You are a banking underwriter assistant explaining verified loan metrics clearly for human review.",
            user_prompt=f"Loan verification output:\n{json.dumps(verify_out, default=str)}\nSummarize concisely in plain English.",
            deterministic_summary=raw_msg,
        )

        step += 1
        a11y_out = await self.agents["accessibility"].execute_task(
            task_description="Translate loan underwriting verdict to plain English",
            input_data={"text": llm_res["text"]},
            workflow_id=workflow_id,
            step_number=step,
            db=db,
            user_id=user_id,
        )

        logs = []
        if db:
            db_logs = (
                db.query(AgentExecutionLog)
                .filter(AgentExecutionLog.workflow_id == workflow_id)
                .order_by(AgentExecutionLog.step_number.asc())
                .all()
            )
            logs = [
                {
                    "id": l.id,
                    "workflow_id": l.workflow_id,
                    "agent_name": l.agent_name,
                    "step_number": l.step_number,
                    "task_description": l.task_description,
                    "tool_name": l.tool_name,
                    "status": l.status,
                    "execution_time_ms": l.execution_time_ms,
                }
                for l in db_logs
            ]

        return {
            "workflow_id": workflow_id,
            "verification_score": verify_out.get("verification_score"),
            "credit_risk_tier": verify_out.get("credit_risk_tier"),
            "projected_foir": verify_out.get("projected_foir"),
            "estimated_new_emi": verify_out.get("estimated_new_emi"),
            "checks": verify_out.get("checks", []),
            "plain_language_explanation": a11y_out.get("simplified_text"),
            "extracted_doc_data": extracted_doc_data,
            "ai_mode": llm_res["ai_mode"],
            "ai_provider": llm_res["ai_provider"],
            "ai_notice": llm_res["notice"],
            "logs": logs,
        }

    async def run_fraud_investigation_pipeline(
        self,
        transaction: Dict[str, Any],
        recent_transactions: List[Dict[str, Any]],
        db: Optional[Session] = None,
        user_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Cross-module pipeline: FraudAgent -> Orchestrator -> AccessibilityAgent"""
        workflow_id = f"wf-fraud-{uuid.uuid4().hex[:8]}"
        step = 1

        await self.execute_task(
            task_description=f"Investigating suspicious transaction of ₹{transaction.get('amount', 0.0):,.2f} at {transaction.get('merchant')}",
            input_data={"transaction": transaction},
            workflow_id=workflow_id,
            step_number=step,
            db=db,
            user_id=user_id,
        )

        step += 1
        fraud_out = await self.agents["fraud"].execute_task(
            task_description="Execute real-time rule scanning & Z-score spending anomaly evaluation",
            input_data={"transaction": transaction, "recent_transactions": recent_transactions},
            workflow_id=workflow_id,
            step_number=step,
            db=db,
            user_id=user_id,
        )

        step += 1
        a11y_out = await self.agents["accessibility"].execute_task(
            task_description="Produce accessible, clear fraud alert notification",
            input_data={"text": f"Warning: {fraud_out.get('explanation')}. Recommended step: {fraud_out.get('recommended_action')}"},
            workflow_id=workflow_id,
            step_number=step,
            db=db,
            user_id=user_id,
        )

        return {
            "workflow_id": workflow_id,
            "fraud_result": fraud_out,
            "plain_language_explanation": a11y_out.get("simplified_text"),
        }

    def _route_intent(self, prompt: str, module: str) -> Dict[str, Any]:
        # Prioritize explicit prompt intent before falling back to active UI context_module
        if any(k in prompt for k in ("fraud", "suspicious", "blocked", "anomaly", "scam", "unusual", "kya")):
            return {
                "primary": "fraud",
                "steps": [{"agent": "fraud", "task": "Inspect transaction records & evaluate anomaly scoring"}],
            }
        if any(k in prompt for k in ("loan", "emi", "foir", "mortgage", "salary slip", "itr")):
            return {
                "primary": "verification",
                "steps": [
                    {"agent": "document", "task": "Ingest and parse submitted financial proofs"},
                    {"agent": "verification", "task": "Verify debt-to-income and cross-document coherence"},
                ],
            }
        if any(k in prompt for k in ("insurance", "claim", "policy", "coverage", "exclusion")):
            return {
                "primary": "insurance",
                "steps": [{"agent": "insurance", "task": "Parse policy schedule & evaluate coverage terms"}],
            }
        if any(k in prompt for k in ("balance", "budget", "expense", "spending", "saving", "finance", "cash flow", "income", "inflow", "outflow", "money", "net")):
            return {
                "primary": "financial",
                "steps": [{"agent": "financial", "task": "Analyze monthly cash flow & generate budget optimization suggestions"}],
            }
        if any(k in prompt for k in ("simplify", "plain english", "jargon", "read aloud")):
            return {
                "primary": "accessibility",
                "steps": [{"agent": "accessibility", "task": "Simplify technical jargon into plain language"}],
            }

        # Fallback to current active module if prompt itself is ambiguous
        if module == "fraudshield":
            return {"primary": "fraud", "steps": [{"agent": "fraud", "task": "Inspect transaction records & evaluate anomaly scoring"}]}
        if module == "loanlens":
            return {
                "primary": "verification",
                "steps": [
                    {"agent": "document", "task": "Ingest and parse submitted financial proofs"},
                    {"agent": "verification", "task": "Verify debt-to-income and cross-document coherence"},
                ],
            }
        if module == "claimmate":
            return {"primary": "insurance", "steps": [{"agent": "insurance", "task": "Parse policy schedule & evaluate coverage terms"}]}
        if module == "finpilot":
            return {"primary": "financial", "steps": [{"agent": "financial", "task": "Analyze monthly cash flow & generate budget optimization suggestions"}]}
        if module == "omniaccess":
            return {"primary": "accessibility", "steps": [{"agent": "accessibility", "task": "Simplify technical jargon into plain language"}]}

        return {
            "primary": "financial",
            "steps": [
                {"agent": "financial", "task": "General financial health assessment"},
                {"agent": "fraud", "task": "Routine security integrity check"},
            ],
        }

    def _synthesize_summary(self, results: Dict[str, Any], prompt: str) -> str:
        summaries = [v.get("summary") for v in results.values() if isinstance(v, dict) and v.get("summary")]
        if summaries:
            return " | ".join(summaries)
        return f"Completed multi-agent processing for request: '{prompt}'."


orchestrator = CentralOrchestratorAgent()
