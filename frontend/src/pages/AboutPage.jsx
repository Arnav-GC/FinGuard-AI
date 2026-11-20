import React from 'react';
import {
  Info, Cpu, ShieldAlert, Bot, Layers, CheckCircle2,
  GitBranch, Database, FileText, Code2, Globe
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';

export default function AboutPage() {
  const { simplifiedMode } = useAccessibility();

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-8 max-w-5xl mx-auto bg-[#FAF7F2] text-[#111827]">
      {/* Title */}
      <div>
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-warm">
            <Info className="w-5 h-5" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#111827]">FinGuard AI — System Architecture</h1>
        </div>
        <p className="text-xs sm:text-sm text-[#6B7280] mt-1 max-w-2xl leading-relaxed">
          Comprehensive architectural specification and technical engineering reference for the FinGuard AI enterprise BFSI intelligence platform.
        </p>
      </div>

      {/* 1. Problem Statement */}
      <div className="p-6 rounded-3xl cream-card shadow-warm space-y-3">
        <h3 className="font-extrabold text-base text-[#111827] flex items-center space-x-2">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
          <span>1. The BFSI Challenge</span>
        </h3>
        <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
          Modern Banking, Financial Services, and Insurance (BFSI) architectures operate in high-friction silos. Underwriting loan applications requires manually extracting and reconciling data across disparate documents (salary slips, ITR filings, and bank statements). Fraud detection engines generate high volumes of false alerts without transparent, explainable rationales. Insurance claims suffer from slow document turnaround and inaccessible policy terminology. Furthermore, financial platforms systematically exclude millions of individuals with visual, motor, or cognitive accessibility needs.
        </p>
      </div>

      {/* 2. Proposed Solution */}
      <div className="p-6 rounded-3xl cream-card shadow-warm space-y-3">
        <h3 className="font-extrabold text-base text-[#111827] flex items-center space-x-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
          <span>2. The Agentic AI Solution</span>
        </h3>
        <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
          <strong>FinGuard AI</strong> replaces brittle monolithic chat interfaces with an integrated multi-agent ecosystem. A Central Orchestrator Agent decomposes complex financial goals and dispatches tasks to five specialized domain agents. Crucially, agents execute <em>real deterministic backend tools</em> (PyMuPDF document OCR, statistical Z-score fraud heuristics, and loan DTI/FOIR math) rather than merely generating conversational text.
        </p>
      </div>

      {/* 3. Why Agentic AI? */}
      <div className="p-6 rounded-3xl cream-card shadow-warm space-y-4">
        <h3 className="font-extrabold text-base text-[#111827] flex items-center space-x-2">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
          <span>3. Agentic Multi-Agent vs. Monolithic LLM Chatbots</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-200/70 space-y-2">
            <h4 className="font-bold text-rose-800">Conventional Monolithic Chatbots</h4>
            <ul className="space-y-1.5 text-rose-900/80 list-disc list-inside">
              <li>Prone to hallucination when calculating financial ratios (FOIR/DTI).</li>
              <li>Cannot execute verifiable local database mutations or file parsing.</li>
              <li>Single prompt context degrades over multi-step workflows.</li>
              <li>Black-box responses with no explainable audit trail.</li>
            </ul>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200/70 space-y-2">
            <h4 className="font-bold text-emerald-800">FinGuard Agentic Architecture</h4>
            <ul className="space-y-1.5 text-emerald-900/80 list-disc list-inside">
              <li>Separation of responsibilities across domain-specific agents.</li>
              <li>Tool execution boundary: Agents call python routines for math and OCR.</li>
              <li>Persistent audit logging to database for every intermediate step.</li>
              <li>Human-in-the-loop review controls: AI assists underwriters, never overrides.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* 4. The 5 Modules & Agents Architecture */}
      <div className="p-6 rounded-3xl cream-card shadow-warm space-y-4">
        <h3 className="font-extrabold text-base text-[#111827] flex items-center space-x-2">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
          <span>4. Core Modules &amp; Agent Responsibilities</span>
        </h3>

        <div className="space-y-3 text-xs">
          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2]">
            <span className="font-extrabold text-emerald-800">FinPilot (Financial Agent):</span>
            <p className="text-[#4B5563] mt-1">Tracks monthly inflows and outflows, classifies expenditures, monitors budget utilization meters, and calculates predictive savings recommendations.</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2]">
            <span className="font-extrabold text-rose-700">FraudShield (Fraud Detection Agent):</span>
            <p className="text-[#4B5563] mt-1">Combines deterministic rules (velocity anomalies, nocturnal hour spikes) with statistical Z-score deviation against rolling baselines to produce explainable risk scores.</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2]">
            <span className="font-extrabold text-amber-700">LoanLens (Document, Verification &amp; Report Agents):</span>
            <p className="text-[#4B5563] mt-1">Uses PyMuPDF to extract payroll details and PAN identity from PDF documents, compares declared vs verified salary, and computes Fixed Obligation to Income Ratio (FOIR).</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2]">
            <span className="font-extrabold text-purple-700">ClaimMate (Insurance Agent):</span>
            <p className="text-[#4B5563] mt-1">Extracts policy schedules, room rent caps, and waiting periods; evaluates claim admissibility and generates dynamic required documentation checklists.</p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2]">
            <span className="font-extrabold text-teal-700">OmniAccess (Accessibility Agent):</span>
            <p className="text-[#4B5563] mt-1">Cross-platform accessibility incorporating Web Speech API voice navigation, Web Audio chimes, Lexend dyslexia typography, high contrast, and cognitive plain-English translation.</p>
          </div>
        </div>
      </div>

      {/* 5. Technologies Used */}
      <div className="p-6 rounded-3xl cream-card shadow-warm space-y-4">
        <h3 className="font-extrabold text-base text-[#111827] flex items-center space-x-2">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span>
          <span>5. Technology Stack</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
          <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#374151]">
            <span className="text-emerald-700 block font-bold mb-1">FRONTEND</span>
            React 18, Vite, Tailwind CSS, Framer Motion, Recharts, Lucide
          </div>
          <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#374151]">
            <span className="text-emerald-700 block font-bold mb-1">BACKEND</span>
            FastAPI, Python 3.12, Pydantic v2, Uvicorn, REST APIs
          </div>
          <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#374151]">
            <span className="text-emerald-700 block font-bold mb-1">DATABASE</span>
            SQLite, SQLAlchemy 2.0 ORM (PostgreSQL-ready schema)
          </div>
          <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#374151]">
            <span className="text-emerald-700 block font-bold mb-1">DOCS &amp; AI</span>
            PyMuPDF (fitz), Google Gemini API, Deterministic Mock Engine
          </div>
        </div>
      </div>

      {/* 6. Security and Responsible AI */}
      <div className="p-6 rounded-3xl cream-card shadow-warm space-y-3 text-xs text-[#4B5563] leading-relaxed">
        <h3 className="font-extrabold text-base text-[#111827]">6. Security &amp; Responsible AI Safeguards</h3>
        <p>
          • <strong>Human-in-the-Loop:</strong> AI agents assist loan underwriters and claim reviewers with verification scores and checklists, but do not issue irreversible approvals or rejections without human reviewer sign-off.<br />
          • <strong>User Isolation:</strong> Foreign key user constraints and JWT token authentication ensure strict privacy separation across all database tables.<br />
          • <strong>Zero Credential Storage:</strong> FinGuard AI never stores actual online banking credentials or plaintext passwords (passwords hashed using Bcrypt).
        </p>
      </div>
    </div>
  );
}
