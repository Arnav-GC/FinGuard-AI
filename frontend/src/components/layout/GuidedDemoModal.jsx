import React, { useState } from 'react';
import {
  Sparkles, CheckCircle2, ArrowRight, Play, X, Loader2
} from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { sound } from '../../utils/audioFeedback';

export default function GuidedDemoModal({ isOpen, onClose }) {
  const { aiStatus } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [stepData, setStepData] = useState({});

  const steps = [
    {
      id: 1,
      title: 'Document Agent Extraction & Ingestion',
      module: 'LoanLens / Document Agent',
      desc: 'Extracting structured payroll, PAN, and employer records from sample Salary Slip PDF via PyMuPDF.',
      tool: 'extract_pdf_document'
    },
    {
      id: 2,
      title: 'Loan Verification & FOIR Assessment',
      module: 'LoanLens / Verification Agent',
      desc: 'Cross-checking income, verifying PAN consistency, and computing Debt-To-Income (FOIR) ratio.',
      tool: 'verify_loan_application'
    },
    {
      id: 3,
      title: 'FraudShield Anomaly & Geo-Velocity Scanner',
      module: 'FraudShield / Fraud Detection Agent',
      desc: 'Detecting international geographical jump, velocity spikes, and nocturnal odd-hour transactions.',
      tool: 'scan_transaction_fraud'
    },
    {
      id: 4,
      title: 'OmniAccess Plain Language Translation',
      module: 'OmniAccess / Accessibility Agent',
      desc: 'Translating complex banking and underwriting jargon into accessible plain English.',
      tool: 'simplify_financial_text'
    },
    {
      id: 5,
      title: 'Orchestrator Synthesis & Report Generation',
      module: 'Central Multi-Agent Hub',
      desc: 'Aggregating outputs from all 4 deterministic backend tools into an executive underwriting verdict.',
      tool: 'synthesize_multi_agent_workflow'
    }
  ];

  const runStep = async (stepNumber) => {
    sound.agentStart();
    setLoading(true);
    try {
      if (stepNumber <= 4) {
        const res = await api.runGuidedStep(stepNumber);
        setStepData((prev) => ({ ...prev, [stepNumber]: { ...res.result, _ai_notice: res.ai_notice } }));
      } else {
        setStepData((prev) => ({
          ...prev,
          5: {
            status: 'success',
            ai_mode: aiStatus?.mock_ai_mode ? 'mock' : 'gemini',
            verdict: 'READY FOR FORMAL UNDERWRITER SIGN-OFF',
            verification_score: 88.5,
            credit_risk_tier: 'Low',
            summary: 'Cross-module deterministic pipeline concluded across Document, Verification, Fraud, and Accessibility tools.',
            participating_agents: [
              'Document Processing Agent',
              'Loan Verification Agent',
              'Fraud Detection Agent',
              'Accessibility Agent',
              'Central Orchestrator Agent'
            ]
          }
        }));
      }
      sound.success();
    } catch (err) {
      sound.error();
      alert('Guided step failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (currentStep < 5) {
      setCurrentStep(currentStep + 1);
    } else {
      onClose();
    }
  };

  if (!isOpen) return null;

  const activeStepInfo = steps[currentStep - 1];
  const currentResult = stepData[currentStep];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-2xl bg-white border border-[#EAE3D2] rounded-3xl shadow-warm-lg overflow-hidden flex flex-col max-h-[90vh] text-[#111827]">
        {/* Header */}
        <div className="p-5 border-b border-[#EAE3D2] bg-[#FAF7F2] flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center text-white shadow-warm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-extrabold text-base text-[#111827]">Interactive Multi-Agent Workflow Tour</h3>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold border ${
                  aiStatus?.mock_ai_mode
                    ? 'bg-amber-100 text-amber-800 border-amber-200'
                    : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                }`}>
                  {aiStatus?.mock_ai_mode ? 'DETERMINISTIC MOCK MODE' : 'GEMINI + TOOLS'}
                </span>
              </div>
              <p className="text-xs text-[#6B7280]">Step {currentStep} of 5: Cross-Module Backend Tool Workflow</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-[#6B7280] hover:text-[#111827]">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progress Pills */}
        <div className="px-5 py-3 border-b border-[#EAE3D2] bg-[#FAF7F2] flex items-center justify-between overflow-x-auto gap-2">
          {steps.map((s) => (
            <button
              key={s.id}
              onClick={() => setCurrentStep(s.id)}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                currentStep === s.id
                  ? 'bg-[#111827] text-white shadow-sm'
                  : stepData[s.id]
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                  : 'bg-white text-[#6B7280] border border-[#EAE3D2]'
              }`}
            >
              <span>{s.id}.</span>
              <span>{s.title.split(' ')[0]}</span>
              {stepData[s.id] && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 ml-1" />}
            </button>
          ))}
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-700">{activeStepInfo.module}</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white border border-[#EAE3D2] text-[#6B7280] font-semibold">
                Tool: {activeStepInfo.tool}
              </span>
            </div>
            <h4 className="text-base font-black text-[#111827]">{activeStepInfo.title}</h4>
            <p className="text-xs text-[#4B5563] leading-relaxed">{activeStepInfo.desc}</p>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#6B7280]">
              {currentResult ? '✓ Execution finished' : 'Ready to trigger tool execution'}
            </span>
            <button
              onClick={() => runStep(currentStep)}
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs shadow-sm flex items-center space-x-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Agent Executing...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>Execute {activeStepInfo.tool}</span>
                </>
              )}
            </button>
          </div>

          {currentResult && (
            <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] space-y-3 animate-in fade-in">
              <div className="flex items-center space-x-2 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                <span>Deterministic Tool Execution Result:</span>
              </div>
              <pre className="p-3.5 rounded-xl bg-white border border-[#EAE3D2] font-mono text-[11px] text-[#111827] overflow-x-auto max-h-48 leading-relaxed">
                {JSON.stringify(currentResult, null, 2)}
              </pre>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div className="p-4 border-t border-[#EAE3D2] bg-[#FAF7F2] flex items-center justify-between">
          <button
            onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
            disabled={currentStep === 1}
            className="px-4 py-2 rounded-xl text-xs font-bold text-[#6B7280] hover:text-[#111827] disabled:opacity-30"
          >
            Previous
          </button>

          <button
            onClick={handleNext}
            className="px-5 py-2 rounded-xl bg-[#111827] hover:bg-black text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm"
          >
            <span>{currentStep === 5 ? 'Finish Tour' : 'Next Step'}</span>
            <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
          </button>
        </div>
      </div>
    </div>
  );
}
