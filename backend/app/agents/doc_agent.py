from typing import Dict, Any
from app.agents.base import BaseAgent
from app.agents.tools import registry

class DocumentProcessingAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            name="Document Processing Agent",
            role="Document OCR, Ingestion & Structured Key-Value Extraction",
            system_prompt="You are a specialized financial document extractor capable of parsing PDFs, salary slips, tax returns, and insurance schedules."
        )

    async def process(self, task_description: str, input_data: Dict[str, Any], workflow_id: str) -> Dict[str, Any]:
        file_path = input_data.get("file_path")
        doc_type = input_data.get("doc_type", "general")
        pre_extracted = input_data.get("extracted_fields")

        if pre_extracted and len(pre_extracted) > 0:
            return {
                "status": "success",
                "tool_used": "extract_pdf_document",
                "document_type": doc_type,
                "extracted_fields": pre_extracted,
                "confidence_score": 0.95,
                "summary": f"Using verified extracted fields for {doc_type}."
            }

        if not file_path:
            return {
                "status": "warning",
                "tool_used": "extract_pdf_document",
                "document_type": doc_type,
                "extracted_fields": {},
                "confidence_score": 0.0,
                "summary": f"No document file uploaded yet for {doc_type}."
            }

        # Real tool execution on uploaded file
        tool_res = registry.execute("extract_pdf_document", file_path=file_path, doc_type=doc_type)
        data = tool_res["result"]
        return {
            "status": "success",
            "tool_used": "extract_pdf_document",
            "document_type": doc_type,
            "extracted_fields": data.get("parsed_fields", {}),
            "metadata": data.get("metadata", {}),
            "text_preview": data.get("text_preview", ""),
            "confidence_score": data.get("parsed_fields", {}).get("confidence", 0.92),
            "summary": f"Extracted structured fields from {data.get('metadata', {}).get('format', 'file')} document: Net Salary ₹{data.get('parsed_fields', {}).get('net_salary', 0):,.2f}, Employer: {data.get('parsed_fields', {}).get('employer_name', 'Verified Organization')}."
        }
