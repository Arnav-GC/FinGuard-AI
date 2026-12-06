import React, { useState } from 'react';
import {
  Bot, X, Send, Sparkles, Volume2, Cpu, Loader2
} from 'lucide-react';
import { api } from '../../api/client';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useAuth } from '../../context/AuthContext';
import { sound } from '../../utils/audioFeedback';

export default function CentralAssistantDrawer({ isOpen, onClose, activePage }) {
  const { aiStatus } = useAuth();
  const { speakText, isSpeaking, stopSpeaking } = useAccessibility();
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'orchestrator',
      text: 'Hello, I am the Central Multi-Agent Orchestrator for FinGuard AI. I coordinate between FinPilot, FraudShield, LoanLens, ClaimMate, and OmniAccess using your real database records and deterministic backend tools. How can I assist you today?',
      tools: [],
      participating_agents: ['Central Orchestrator Agent'],
      plain: 'Hello! I am your financial assistant. Ask me to check fraud, verify loans, analyze spending, or explain insurance terms.',
      ai_mode: null,
      ai_notice: null,
    }
  ]);

  const handleSend = async (customPrompt) => {
    const textToSend = customPrompt || prompt;
    if (!textToSend.trim() || loading) return;

    sound.agentStart();
    const userMsg = { sender: 'user', text: textToSend };
    setMessages((prev) => [...prev, userMsg]);
    setPrompt('');
    setLoading(true);

    try {
      const resp = await api.chatWithOrchestrator({
        prompt: textToSend,
        context_module: activePage || 'general'
      });

      const orchMsg = {
        sender: 'orchestrator',
        text: resp.orchestrator_summary,
        tools: resp.tools_executed || [],
        participating_agents: resp.participating_agents || [],
        plain: resp.plain_language_explanation,
        structured: resp.structured_data,
        ai_mode: resp.ai_mode || 'mock',
        ai_model: resp.ai_model,
        ai_notice: resp.ai_notice,
      };

      setMessages((prev) => [...prev, orchMsg]);
      sound.agentDone();
    } catch (err) {
      sound.error();
      setMessages((prev) => [
        ...prev,
        {
          sender: 'orchestrator',
          text: `Request failed: ${err.message}. Verify the backend server is running and you are signed in.`,
          tools: [],
          participating_agents: ['Central Orchestrator Agent'],
          ai_mode: 'mock',
          ai_notice: 'Error state — no AI model executed.',
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const sampleQueries = [
    'Why was my transaction at Lagos Crypto Exchange blocked?',
    'Audit my monthly spending and budget utilization',
    'Verify my latest loan application',
    'Explain my health insurance coverage and exclusions in plain English'
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-[460px] bg-white border-l border-[#EAE3D2] shadow-2xl z-50 flex flex-col backdrop-blur-xl animate-in slide-in-from-right duration-200 text-[#111827]">
      {/* Header */}
      <div className="p-4 border-b border-[#EAE3D2] flex items-center justify-between bg-[#FAF7F2]">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center text-white shadow-warm">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="font-extrabold text-sm text-[#111827]">Central AI Orchestrator</h3>
              <span className={`text-[9px] px-2 py-0.5 rounded-full font-mono font-bold border ${
                aiStatus?.mock_ai_mode
                  ? 'bg-amber-100 text-amber-800 border-amber-200'
                  : 'bg-emerald-100 text-emerald-800 border-emerald-200'
              }`}>
                {aiStatus?.mock_ai_mode ? 'MOCK MODE' : 'GEMINI LIVE'}
              </span>
            </div>
            <p className="text-[11px] text-[#6B7280]">
              {aiStatus?.mock_ai_mode
                ? 'Deterministic backend tools + offline mock summary'
                : `Coordinating 6 agents via ${aiStatus?.gemini_model || 'Gemini'}`}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label="Close AI Assistant"
          className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-[#F4EFE6]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#FAF7F2]">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[90%] p-3.5 rounded-2xl text-xs ${
                m.sender === 'user'
                  ? 'bg-[#111827] text-white rounded-br-none shadow-sm'
                  : 'cream-card text-[#111827] rounded-bl-none shadow-warm'
              }`}
            >
              {/* Agent Badge & TTS Button */}
              {m.sender === 'orchestrator' && (
                <div className="flex items-center justify-between mb-2 pb-2 border-b border-[#F4EFE6]">
                  <div className="flex items-center space-x-1.5 text-[10px] font-bold">
                    <Sparkles className={`w-3.5 h-3.5 ${m.ai_mode === 'gemini' ? 'text-emerald-600' : 'text-amber-600'}`} />
                    <span className={m.ai_mode === 'gemini' ? 'text-emerald-700' : 'text-amber-800'}>
                      {m.ai_mode === 'gemini'
                        ? `Google Gemini (${m.ai_model || 'Live'})`
                        : m.ai_mode === 'fallback_mock'
                        ? 'Fallback Mock (Gemini Unavailable)'
                        : m.ai_mode === 'mock'
                        ? 'Offline Mock + Backend Tools'
                        : 'Orchestrator Ready'}
                    </span>
                  </div>
                  <button
                    onClick={() => (isSpeaking ? stopSpeaking() : speakText(m.plain || m.text))}
                    className="p-1 rounded bg-[#FAF7F2] text-[#6B7280] hover:text-[#111827] border border-[#EAE3D2]"
                    title="Read Aloud in Plain English"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>

              {m.ai_notice && (
                <p className="mt-1.5 text-[10px] text-[#6B7280] font-mono">{m.ai_notice}</p>
              )}

              {/* Plain Language Box (OmniAccess) */}
              {m.plain && m.plain !== m.text && (
                <div className="mt-2.5 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px]">
                  <span className="font-bold block text-emerald-800 mb-0.5">Plain English Translation:</span>
                  {m.plain}
                </div>
              )}

              {/* Tools Executed Real-Time Pill */}
              {m.tools && m.tools.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-[#F4EFE6] flex flex-wrap gap-1">
                  <span className="text-[10px] text-[#6B7280] block w-full font-mono font-semibold">Tools Executed:</span>
                  {m.tools.map((t, tidx) => (
                    <span
                      key={tidx}
                      className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center space-x-1 font-semibold"
                    >
                      <Cpu className="w-3 h-3" />
                      <span>{t}</span>
                    </span>
                  ))}
                </div>
              )}

              {/* Participating Agents */}
              {m.participating_agents && m.participating_agents.length > 1 && (
                <div className="mt-2 text-[10px] text-[#6B7280] font-medium">
                  Agents: {m.participating_agents.join(' ➔ ')}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center space-x-2 text-xs text-emerald-800 p-3 bg-emerald-50 rounded-2xl border border-emerald-200">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            <span>Orchestrating agents and executing backend tools...</span>
          </div>
        )}
      </div>

      {/* Suggested Quick Prompts */}
      <div className="px-4 py-2.5 bg-white border-t border-[#EAE3D2]">
        <p className="text-[10px] font-bold text-[#6B7280] mb-1.5 uppercase tracking-wide">SUGGESTED BFSI QUERIES</p>
        <div className="flex flex-wrap gap-1.5">
          {sampleQueries.map((q, qidx) => (
            <button
              key={qidx}
              onClick={() => handleSend(q)}
              className="text-[10px] px-2.5 py-1 rounded-full bg-[#FAF7F2] hover:bg-[#F4EFE6] text-[#4B5563] hover:text-[#111827] border border-[#EAE3D2] transition-all truncate max-w-[200px] font-medium"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Prompt Input Box */}
      <div className="p-3 border-t border-[#EAE3D2] bg-white">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center space-x-2"
        >
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask central orchestrator across any BFSI module..."
            className="flex-1 px-3.5 py-2.5 text-xs bg-[#FAF7F2] border border-[#EAE3D2] rounded-xl text-[#111827] placeholder-[#9CA3AF] focus:outline-none focus:border-emerald-500 font-medium"
          />
          <button
            type="submit"
            aria-label="Send message"
            disabled={loading || !prompt.trim()}
            className="p-2.5 rounded-xl bg-[#111827] hover:bg-black text-white disabled:opacity-50 transition-all shadow-sm"
          >
            <Send className="w-4 h-4 text-emerald-400" />
          </button>
        </form>
      </div>
    </div>
  );
}
