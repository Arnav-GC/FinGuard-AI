# FinGuard AI — An All-in-One Agentic AI Financial Intelligence Platform

[![Python](https://img.shields.io/badge/Python-3.12-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688.svg)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB.svg)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-6.0+-646CFF.svg)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC.svg)](https://tailwindcss.com/)
[![PyMuPDF](https://img.shields.io/badge/PyMuPDF-2.1+-FF0000.svg)](https://pymupdf.readthedocs.io/)
[![WCAG](https://img.shields.io/badge/WCAG-2.2%20AA-success.svg)](https://www.w3.org/WAI/standards-guidelines/wcag/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> **IIT Bombay AI Hackathon (BFSI Domain)** & Professional Software Engineering Portfolio Showcase.  
> An integrated, professional-grade financial intelligence platform uniting **five domain modules** under a central multi-agent AI orchestration architecture with deterministic backend tools, explainable risk models, and universal cognitive accessibility.

---

## 1. Executive Summary & Problem Statement

Modern Banking, Financial Services, and Insurance (**BFSI**) platforms operate in isolated silos:
1. **Loan Underwriting Friction:** Loan officers waste hours manually transcribing data between payslips, Form 16 / ITR tax filings, and bank statements, slowing down decisions and causing errors.
2. **Black-Box Fraud Detection:** Legacy rules flag transactions without providing clear, human-understandable explanations for why a card was blocked.
3. **Inaccessible Insurance Claims:** Customers struggle with dense policy terminology and lack clear visibility into why claims are stalled or which documents are missing.
4. **Digital Accessibility Barriers:** Over 1 billion individuals with visual, motor, or cognitive disabilities face impenetrable barriers when managing their personal finances.

**FinGuard AI solves this** by orchestrating **six specialized AI agents** that collaborate across five core banking and insurance systems, executing *real backend tools* (PyMuPDF document OCR, statistical Z-score fraud heuristics, and loan FOIR/DTI capacity mathematics) while providing universal WCAG 2.2 accessibility.

---

## 2. The Five Interconnected Modules

```
┌────────────────────────────────────────────────────────────────────────┐
│                        FINGUARD AI PLATFORM                            │
│                 Central Multi-Agent AI Orchestrator                     │
└───────┬──────────────┬──────────────┬──────────────┬───────────────────┘
        │              │              │              │
        ▼              ▼              ▼              ▼
   ┌─────────┐    ┌──────────┐   ┌─────────┐   ┌───────────┐  ═════════════════
   │FinPilot │    │FraudShield│  │LoanLens │   │ ClaimMate │  ║  OmniAccess    ║
   │Personal │    │Real-Time │   │Multi-   │   │ Insurance │  ║  Universal     ║
   │Finance  │    │Detection │   │Agent OCR│   │ Adjudicate│  ║  Accessibility ║
   └─────────┘    └──────────┘   └─────────┘   └───────────┘  ═════════════════
```

### 1. FinPilot — AI Personal Finance Assistant
- Automated monthly inflow/outflow reconciliation.
- Multi-category expense breakdown (Housing, Groceries, Utilities, Healthcare, Entertainment).
- Interactive budget gauges with warning (`>80%`) and breach (`>100%`) meters.
- Targeted savings milestones with real-time progression tracking.
- Autonomous spending optimization recommendations.

### 2. FraudShield — AI Fraud Detection System
- Real-time transaction stream scanning combining deterministic security heuristics and statistical anomaly scoring.
- **Explainable Risk Indicators:**
  - **Z-Score Anomaly:** Detects deviations $>3.0\sigma$ above personal 90-day baseline spend.
  - **Odd-Hour Heuristic:** Highlights high-ticket nocturnal transactions (02:00 AM – 04:45 AM).
  - **Geo-Velocity Jump:** Flags geographically impossible location shifts (e.g. Mumbai to Lagos in 45 minutes).
  - **Card Probing:** Unmasks automated micro-charge probing sequences ($<\text{₹}50$).
- Investigation drawer allowing underwriters to confirm fraud or dismiss false positives.
- *Responsible AI:* Synthetic transaction demonstration; clearly separated from live core banking firewalls.

### 3. LoanLens — AI Loan Processing Assistant
- Multi-document upload (PDF, PNG, JPEG) with **PyMuPDF OCR extraction**.
- Extracts structured fields: employer name, net salary, gross salary, deductions, PAN.
- **Multi-Agent Verification Pipeline:**
  - *Document Agent* parses raw streams into structured entities.
  - *Verification Agent* computes Fixed Obligation to Income Ratio (**FOIR / DTI**) and reconciles payroll gross against ITR-V tax filings.
  - *Financial Agent* checks 90-day cash surplus to confirm repayment buffer.
- Human-in-the-Loop decision controls: AI assists reviewers; irreversible sanctions require underwriter sign-off.

### 4. ClaimMate — AI Insurance Assistant
- Automated policy schedule ingestion with sum insured, premium, and copay breakdowns.
- Inclusions and exclusions parser explaining complex policy clauses in Plain English.
- Claim submission guidance with **dynamic required document checklists**.
- Identifies missing documentation (e.g. histopathology reports) before adjudicator dispatch.

### 5. OmniAccess — AI Universal Accessibility Suite
*Works seamlessly across all pages on the platform (adapted from Think AI 4.0 techniques):*
- **Voice Navigation:** Web Speech API continuous speech-to-text with command dispatching (`"open finpilot"`, `"open fraud shield"`, `"simplify page"`, `"scroll down"`).
- **SpeechSynthesis Read Aloud:** Audio screen reader for loan verdicts, fraud warnings, and spending audits.
- **Audio Chimes:** Web Audio API synthesized frequencies for non-visual state cues.
- **Cognitive Text Simplifier:** Translates dense BFSI jargon (FOIR, Amortization, Copay, Deductible, Z-score) into Grade 8 Plain English.
- **Dyslexia Typography:** Lexend and Atkinson Hyperlegible typefaces with optimized tracking.
- **High Contrast:** Dark and Yellow-on-Black modes complying with WCAG 2.2 AA standards.
- **Keyboard Shortcuts:** `Alt+V` (Voice), `Alt+S` (Simplify), `Alt+C` (Contrast), `Alt+H` (Help).

---

## 3. Central Multi-Agent Orchestration Architecture

```mermaid
graph TD
    User([User / Underwriter]) -->|Query or Document Upload| Orch[Central Orchestrator Agent]
    
    subgraph MultiAgentCore [Collaborating Domain Agents]
        Orch -->|Route: Ingestion| DocA[Document Processing Agent]
        Orch -->|Route: Underwriting| VerA[Loan Verification Agent]
        Orch -->|Route: Cash Flow| FinA[Financial Agent]
        Orch -->|Route: Risk Anomaly| FraudA[Fraud Detection Agent]
        Orch -->|Route: Policy Terms| InsA[Insurance Agent]
        Orch -->|Route: Plain English| A11yA[Accessibility Agent]
    end
    
    subgraph BackendTools [Deterministic Backend Tools]
        DocA -->|PyMuPDF & Regex| Tool1[(extract_pdf_document)]
        VerA -->|FOIR & PAN Math| Tool2[(verify_loan_application)]
        FraudA -->|Z-Score & Velocity| Tool3[(scan_transaction_fraud)]
        FinA -->|Budget Optimization| Tool4[(audit_finances)]
        InsA -->|Coverage Admissibility| Tool5[(assess_insurance_claim)]
        A11yA -->|Jargon Replacement| Tool6[(simplify_financial_text)]
    end

    MultiAgentCore --> DB[(SQLite / PostgreSQL Schema)]
    DB --> Timeline[Visual Execution Timeline & Audit Log]
    Timeline --> User
```

### Specialized Agents & Responsibilities
| Agent | Role | Tools Executed |
|---|---|---|
| **Central Orchestrator** | Intent decomposition, DAG planning, and final structured response synthesis | `route_intent`, workflow dispatch |
| **Document Processing Agent** | PDF stream parsing, OCR, and structured field extraction | `extract_pdf_document` |
| **Loan Verification Agent** | Discrepancy detection, PAN cross-verification, and FOIR ratio estimation | `verify_loan_application` |
| **Financial Agent** | Budget auditing, spending variance analysis, and cash flow forecasting | `audit_finances` |
| **Fraud Detection Agent** | Real-time multi-rule scoring, nocturnal checks, and geo-velocity inspection | `scan_transaction_fraud` |
| **Insurance Agent** | Clause breakdown, coverage checks, and dynamic checklist generation | `assess_insurance_claim` |
| **Accessibility Agent** | Cognitive Plain English simplification and voice control grammar handling | `simplify_financial_text` |

---

## 4. Cross-Module Intelligence Workflows

1. **Scenario 1 (Loan Application Processing):** An applicant uploads a payslip PDF. The *Document Agent* extracts $\text{₹}125,000$ gross salary and PAN `ABCPS1234F`. The *Verification Agent* reconciles this against Form 26AS tax filings, calculating an allowable $34.2\%$ FOIR. The *Accessibility Agent* translates the ratio into plain terms for the applicant.
2. **Scenario 2 (Fraud Detection & Automated Mitigation):** A $\text{₹}145,000$ charge in Lagos, Nigeria triggers FraudShield. The *Fraud Detection Agent* detects a geographic jump from Mumbai within 4 hours. The *Orchestrator* blocks the card, files an investigation alert, and pushes an urgent plain-English notification.
3. **Scenario 3 (Insurance Claim Checklist):** An emergency hospital bill is uploaded to ClaimMate. The *Insurance Agent* verifies that laparoscopic surgery is admissible under Section 4.1 with zero copay, detects a missing biopsy report, and updates the applicant's checklist.

---

## 5. Technology Stack

### Backend
- **Framework:** Python 3.12, FastAPI, Uvicorn
- **ORM & Database:** SQLAlchemy 2.0 with SQLite (production-compatible with PostgreSQL)
- **Validation:** Pydantic v2, Pydantic-Settings
- **Security:** PyJWT, Bcrypt password hashing, User isolation
- **Document OCR:** PyMuPDF (`fitz`), Regex heuristic pattern recognition
- **Testing:** Pytest, HTTPX, FastAPI TestClient

### Frontend
- **Framework:** React 18, Vite
- **Styling:** Modern CSS, Tailwind CSS
- **Visualizations:** Recharts (Area, Bar, Pie charts)
- **Iconography:** Lucide React
- **Audio & Accessibility:** Web Speech API (Recognition & Synthesis), Web Audio API chimes

---

## 6. Installation & Quickstart

### Prerequisites
- Python 3.10+
- Node.js 18+ and npm

### 1. Clone the Repository
```bash
git clone https://github.com/Arnav-GC/FinGuard-AI.git
cd FinGuard-AI
```

### 2. Backend Setup
```bash
cd backend
python -m venv venv

# Windows:
.\venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
```

Create a `.env` file from `.env.example`:
```bash
cp .env.example .env
```

Start the FastAPI backend server:
```bash
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
*The backend automatically seeds demo data on its first run and creates `finguard.db`!*  
API documentation is live at: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup
In a new terminal:
```bash
cd frontend
npm install
npm run dev
```
Open your browser at: `http://127.0.0.1:5173/`

---

## 7. Automated Test Suite

FinGuard AI includes automated test coverage verifying API endpoints, authentication, fraud engine heuristics, document extraction, and multi-agent orchestration.

```bash
cd backend
python -m pytest -v
```

**Test Breakdown:**
- `test_fraud_engine.py`: Verifies low-risk clearance, nocturnal odd-hour spikes, and geo-velocity anomaly alerts.
- `test_docs.py`: Validates real PyMuPDF extraction of salary slips, PAN matching, and tax return filings from PDF files.
- `test_agents.py`: Tests tool registry execution, FOIR loan calculation, and orchestrator intent routing.
- `test_api.py`: Tests health checks, JWT authentication, and financial analytics endpoints.

---

## 8. Hackathon Demonstration Mode

FinGuard AI features a dedicated demonstration mode designed specifically for judges:
- **1-Click Demo Login:**
  - **Applicant View:** `demo@finguard.ai` / `finguard2026`
  - **Chief Underwriter View:** `underwriter@finguard.ai` / `finguard2026`
- **1-Click Demo Seeder:** Click `Seed Demo` in the top navigation bar to reset the database to realistic BFSI datasets across all 5 modules.
- **Judges' Guided Demo:** Click `Judges' Guided Demo` in the top navbar to launch a 5-step interactive walkthrough executing real tools live before your eyes.
- **Sample PDFs:** Pre-generated sample documents (`samples/TCS_Salary_Slip_Arnav_Sharma.pdf`, `samples/ITR_V_Acknowledgement_AY_2025_26.pdf`, `samples/HDFC_ERGO_Health_Policy_Schedule.pdf`) are included to test drag-and-drop document uploads in LoanLens.

---

## 9. Database Architecture

```
┌──────────────────┐       ┌──────────────────────┐       ┌──────────────────┐
│      users       │───<   │  financial_records   │       │   transactions   │
├──────────────────┤       ├──────────────────────┤       ├──────────────────┤
│ id (PK)          │       │ id (PK)              │       │ id (PK)          │
│ email            │       │ user_id (FK)         │       │ user_id (FK)     │
│ hashed_password  │       │ record_type          │       │ merchant         │
│ full_name        │       │ amount, category     │       │ amount, location │
│ role             │       │ date, is_recurring   │       │ risk_score       │
└────────┬─────────┘       └──────────────────────┘       │ status           │
         │                                                └────────┬─────────┘
         │                                                         │
         │ 1:1                     1:N                             │ 1:1
         ├───< user_preferences    ├───< loan_applications         ▼
         │                         │     ├───< loan_documents   ┌─────────────┐
         │                         │     └───< verif_results    │fraud_alerts │
         │                         │                            └─────────────┘
         │                         ├───< insurance_policies
         │                         │     └───< insurance_claims
         │                         │
         │                         └───< agent_execution_logs
```

---

## 10. Security & Responsible AI Standards

- **Human-in-the-Loop:** LoanLens and ClaimMate assist underwriters and claim examiners with verification metrics, but enforce human reviewer sign-off for financial commitments.
- **Password Hashing:** Passwords encrypted using cryptographic Bcrypt salts with byte-length safeguards.
- **Tenant Isolation:** All records, budgets, loan applications, and fraud alerts enforce strict user ID authorization boundaries.
- **Zero Banking Credential Exposure:** FinGuard AI never asks for or stores net-banking PINs, CVVs, or account passwords.

---

## 11. Project Directory Structure

```
FinGuard-AI/
├── backend/
│   ├── app/
│   │   ├── agents/          # Multi-agent architecture (Orchestrator, 6 domain agents, Tools)
│   │   ├── models/          # SQLAlchemy database models
│   │   ├── routers/         # FastAPI REST API endpoints
│   │   ├── schemas/         # Pydantic request/response validation schemas
│   │   ├── services/        # PyMuPDF doc processor, Fraud engine, Finance engine
│   │   ├── config.py        # Environment settings & LLM configuration
│   │   ├── database.py      # SQLAlchemy connection & session manager
│   │   └── main.py          # Application entrypoint & static upload mounting
│   ├── tests/               # Automated pytest suite (13 unit & integration tests)
│   ├── requirements.txt     # Python dependencies
│   └── .env.example         # Example environment configuration
├── frontend/
│   ├── src/
│   │   ├── api/             # Unified fetch client with JWT interceptor
│   │   ├── context/         # AuthContext & OmniAccess AccessibilityContext
│   │   ├── components/      # Navbar, Sidebar, CentralAssistantDrawer, GuidedDemoModal
│   │   ├── pages/           # Landing, Dashboard, FinPilot, FraudShield, LoanLens, ClaimMate, AgentHub, About
│   │   ├── utils/           # Web Audio API chime synthesis
│   │   ├── App.jsx          # Root application routing & modal management
│   │   └── index.css        # Tailwind directives, dark theme & high-contrast styles
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── samples/                 # Sample PDFs for LoanLens & ClaimMate testing
├── .gitignore
└── README.md
```

---

## 12. Future Roadmap

- [ ] **LangGraph DAG Visualizer:** Interactive canvas displaying live multi-agent graph branching.
- [ ] **Direct Account Aggregator (AA) Integration:** Open Banking Sahamati / RBI Account Aggregator protocol integration.
- [ ] **Multi-Lingual Voice Support:** Expanding OmniAccess speech navigation to Hindi, Marathi, and regional Indian languages.
- [ ] **On-Device Edge OCR:** Client-side WebAssembly OCR parsing for zero-latency document processing.

---

## 13. License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

Developed with precision for the **IIT Bombay AI Hackathon 2026**.
