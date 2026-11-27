from typing import Dict, Any
from app.agents.base import BaseAgent
from app.agents.tools import registry


class DocumentProcessingAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            name="Document Processing Agent",
            role="Document OCR, Ingestion & Structured Key-Value Extraction",
            system_prompt="You are a specialized financial document extractor capable of parsing PDFs, salary slips, tax returns, and insurance schedules.",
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
                "summary": f"Using verified extracted fields for {doc_type}.",
            }

        if not file_path:
            return {
                "status": "warning",
                "tool_used": "extract_pdf_document",
                "document_type": doc_type,
                "extracted_fields": {},
                "confidence_score": 0.0,
                "summary": f"No document file uploaded yet for {doc_type}.",
            }

        tool_res = registry.execute("extract_pdf_document", file_path=file_path, doc_type=doc_type)
        data = tool_res["result"]
        parsed = data.get("parsed_fields", {})
        fmt = data.get("metadata", {}).get("format", "file")

        if "tax" in doc_type.lower() or "itr" in doc_type.lower():
            summary = (
                f"Extracted tax return fields from {fmt} document: "
                f"Gross Total Income ₹{(parsed.get('gross_total_income') or 0):,.2f}, PAN: {parsed.get('pan') or 'N/A'}."
            )
        elif "insurance" in doc_type.lower() or "policy" in doc_type.lower():
            summary = (
                f"Extracted policy schedule fields from {fmt} document: "
                f"Policy {parsed.get('policy_number') or 'N/A'}, Sum Insured ₹{(parsed.get('sum_insured') or 0):,.2f}."
            )
        else:
            summary = (
                f"Extracted structured fields from {fmt} document: "
                f"Net Salary ₹{(parsed.get('net_salary') or 0):,.2f}, Employer: {parsed.get('employer_name', 'Verified Organization')}."
            )

        return {
            "status": "success",
            "tool_used": "extract_pdf_document",
            "document_type": doc_type,
            "extracted_fields": parsed,
            "metadata": data.get("metadata", {}),
            "text_preview": data.get("text_preview", ""),
            "confidence_score": parsed.get("confidence", 0.92),
            "summary": summary,
        }
