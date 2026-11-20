import os
from app.services.doc_processor import DocumentProcessor

def test_salary_slip_pdf_extraction():
    path = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../samples/TCS_Salary_Slip_Arnav_Sharma.pdf"))
    if os.path.exists(path):
        res = DocumentProcessor.extract_text_from_file(path)
        fields = DocumentProcessor.parse_salary_slip(res["text"])
        assert fields["gross_salary"] == 125000.0
        assert fields["net_salary"] == 108200.0
        assert fields["pan"] == "ABCPS1234F"

def test_tax_return_pdf_extraction():
    path = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../samples/ITR_V_Acknowledgement_AY_2025_26.pdf"))
    if os.path.exists(path):
        res = DocumentProcessor.extract_text_from_file(path)
        fields = DocumentProcessor.parse_tax_return(res["text"])
        assert fields["pan"] == "ABCPS1234F"
        assert fields["gross_total_income"] == 1500000.0

def test_insurance_policy_pdf_extraction():
    path = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../samples/HDFC_ERGO_Health_Policy_Schedule.pdf"))
    if os.path.exists(path):
        res = DocumentProcessor.extract_text_from_file(path)
        fields = DocumentProcessor.parse_insurance_policy(res["text"])
        assert fields["policy_number"] == "POL-HDFC-992819"
        assert fields["sum_insured"] == 1000000.0
