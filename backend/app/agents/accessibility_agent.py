from typing import Dict, Any
from app.agents.base import BaseAgent
from app.agents.tools import registry

class AccessibilityAgent(BaseAgent):
    def __init__(self):
        super().__init__(
            name="Accessibility Agent",
            role="Plain Language Financial Simplifier, Cognitive Clarifier & Universal Access Guide",
            system_prompt="You translate complex BFSI banking and insurance jargon into accessible, plain-English explanations for all users."
        )

    async def process(self, task_description: str, input_data: Dict[str, Any], workflow_id: str) -> Dict[str, Any]:
        text_to_simplify = input_data.get("text", "")
        reading_level = input_data.get("reading_level", "plain_english")

        if not text_to_simplify:
            text_to_simplify = "The debt-to-income ratio and foir calculation indicate sufficient liquidity to service the amortization schedule without sub-limit breaches."

        # Tool execution
        tool_res = registry.execute("simplify_financial_text", text=text_to_simplify, reading_level=reading_level)
        data = tool_res["result"]

        return {
            "status": "success",
            "tool_used": "simplify_financial_text",
            "original_text": data["original_text"],
            "simplified_text": data["simplified_text"],
            "jargon_terms_explained": data["jargon_terms_explained"],
            "speech_prompt": f"Here is the simplified explanation: {data['simplified_text']}",
            "summary": f"Translated {len(data['jargon_terms_explained'])} complex financial terms into accessible plain language."
        }
