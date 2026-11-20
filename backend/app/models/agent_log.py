from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database import Base

class AgentExecutionLog(Base):
    __tablename__ = "agent_execution_logs"

    id = Column(Integer, primary_key=True, index=True)
    workflow_id = Column(String(100), index=True, nullable=False) # Groups a multi-agent workflow
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    agent_name = Column(String(100), nullable=False) # Central Orchestrator, Financial Agent, Fraud Detection Agent, Document Processing Agent, Loan Verification Agent, Insurance Agent, Accessibility Agent
    step_number = Column(Integer, default=1)
    task_description = Column(String(255), nullable=False)
    tool_name = Column(String(100), nullable=True) # e.g. "extract_pdf_metadata", "analyze_zscore_anomaly", "cross_verify_tax_income"
    input_payload = Column(JSON, default=dict)
    output_payload = Column(JSON, default=dict)
    status = Column(String(50), default="success") # pending, running, success, failed
    execution_time_ms = Column(Float, default=120.0)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="agent_logs")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    category = Column(String(50), default="system") # fraud_alert, loan_update, claim_status, budget_warning, a11y
    severity = Column(String(20), default="info") # info, warning, danger, success
    is_read = Column(Boolean, default=False)
    action_url = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="notifications")
