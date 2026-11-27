import React, { useState, useEffect, useCallback } from 'react';
import {
  Bot, Cpu, RefreshCw, Terminal
} from 'lucide-react';
import { api } from '../api/client';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/audioFeedback';

export default function AgentHubPage() {
  const { token, aiStatus } = useAuth();
  const { simplifiedMode } = useAccessibility();
  const [logs, setLogs] = useState([]);
  const [tools, setTools] = useState({});
  const [selectedLog, setSelectedLog] = useState(null);

  const loadLogs = useCallback(async () => {
    if (!token) return;
    try {
      const [lgs, tls] = await Promise.all([
        api.getAgentLogs(),
        api.getRegisteredTools()
      ]);
      const list = lgs || [];
      setLogs(list);
      setTools(tls || {});
      setSelectedLog((prev) => {
        if (!list.length) return null;
        if (!prev) return list[0];
        return list.find((l) => l.id === prev.id) || list[0];
      });
    } catch (err) {
      console.error(err);
    }
  }, [token]);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!token) return;
      try {
        const [lgs, tls] = await Promise.all([
          api.getAgentLogs(),
          api.getRegisteredTools()
        ]);
        if (!active) return;
        const list = lgs || [];
        setLogs(list);
        setTools(tls || {});
        setSelectedLog((prev) => {
          if (!list.length) return null;
          if (!prev) return list[0];
          return list.find((l) => l.id === prev.id) || list[0];
        });
      } catch (err) {
        console.error(err);
      }
    }
    init();
    const interval = setInterval(init, 8000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [token]);

  const agents = [
    { name: 'Central Orchestrator Agent', role: 'Decomposes intent, coordinates DAG workflows & synthesizes final outputs.', icon: '🧠', status: 'Active' },
    { name: 'Financial Agent', role: 'Audits personal finances, analyzes cashflow variance, and optimizes budgets.', icon: '📊', status: 'Active' },
    { name: 'Fraud Detection Agent', role: 'Evaluates transaction anomalies, odd-hour timing, and geo-velocity jumps.', icon: '🛡️', status: 'Active' },
    { name: 'Document Processing Agent', role: 'Parses PDFs, salary slips, and tax forms using PyMuPDF and OCR heuristics.', icon: '📄', status: 'Active' },
    { name: 'Loan Verification Agent', role: 'Cross-verifies income against tax filings and computes FOIR debt limits.', icon: '⚖️', status: 'Active' },
    { name: 'Insurance Agent', role: 'Interprets policy schedules, coverage exclusions, and validates claim documents.', icon: '☂️', status: 'Active' },
    { name: 'Accessibility Agent', role: 'Translates BFSI jargon to plain English and controls voice navigation cues.', icon: '✨', status: 'Active' },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto bg-[#FAF7F2] text-[#111827]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-warm">
              <Bot className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#111827]">Central Multi-Agent Activity Hub</h1>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
              aiStatus?.mock_ai_mode
                ? 'bg-amber-100 text-amber-800 border-amber-200'
                : 'bg-emerald-100 text-emerald-800 border-emerald-200'
            }`}>
              {aiStatus?.mock_ai_mode
                ? 'OFFLINE MOCK MODE (NO GEMINI KEY)'
                : `GEMINI AI ACTIVE (${aiStatus?.gemini_model || 'gemini-2.5-flash'})`}
            </span>
          </div>
          <p className="text-xs text-[#6B7280] mt-1">
            {simplifiedMode
              ? 'Watch our 6 specialized AI agents work together, run tools, and solve complex financial tasks in real time.'
              : 'Real-time multi-agent orchestration timeline, tool execution logs, input/output inspection, and latency metrics.'}
          </p>
        </div>

        <button
          onClick={() => {
            sound.click();
            loadLogs();
          }}
          className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#F4EFE6] text-[#111827] text-xs font-bold flex items-center space-x-2 border border-[#EAE3D2] shadow-sm transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5 text-emerald-600" />
          <span>Refresh Live Logs</span>
        </button>
      </div>

      {/* Specialized Agents Registry Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {agents.map((ag, idx) => (
          <div key={idx} className="p-4 rounded-2xl cream-card shadow-warm space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xl">{ag.icon}</span>
              <span className="text-[9px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                {ag.status}
              </span>
            </div>
            <h4 className="font-extrabold text-[#111827] text-xs leading-snug">{ag.name}</h4>
            <p className="text-[11px] text-[#6B7280] leading-relaxed">{ag.role}</p>
          </div>
        ))}
      </div>

      {/* Registered Backend Tools Bar */}
      <div className="p-5 rounded-2xl cream-card shadow-warm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <Cpu className="w-4 h-4 text-emerald-600" />
            <h4 className="font-extrabold text-xs text-[#111827] uppercase tracking-wider">Registered Deterministic Backend Tools</h4>
          </div>
          <span className="text-[10px] font-mono font-bold text-[#6B7280]">{Object.keys(tools).length} Tools Callable</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.entries(tools).map(([toolName, desc]) => (
            <div
              key={toolName}
              className="px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-xs flex items-center space-x-1.5"
              title={desc}
            >
              <Terminal className="w-3.5 h-3.5 text-emerald-600" />
              <span className="font-mono text-[#111827] font-semibold">{toolName}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Timeline & Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-3xl cream-card shadow-warm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base text-[#111827]">Live Execution Flow Timeline</h3>
            <span className="text-xs text-[#6B7280] font-mono font-bold">{logs.length} Recorded Steps</span>
          </div>

          <div className="space-y-3">
            {logs.length === 0 ? (
              <div className="text-center text-[#9CA3AF] text-xs py-10">
                No execution logs recorded yet. Click "Ask Central AI" or run "Workflow Tour" or LoanLens verification to inspect live multi-agent traces.
              </div>
            ) : (
              logs.map((log) => {
                const isSelected = selectedLog?.id === log.id;
                return (
                  <div
                    key={log.id}
                    onClick={() => {
                      sound.click();
                      setSelectedLog(log);
                    }}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-white border-[#111827] shadow-warm'
                        : 'bg-[#FAF7F2] border-[#EAE3D2] hover:bg-[#F4EFE6]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 font-mono font-bold text-[10px] flex items-center justify-center border border-emerald-200">
                            {log.step_number}
                          </span>
                          <span className="font-bold text-[#111827]">{log.agent_name}</span>
                          {log.tool_name && (
                            <span className="px-2 py-0.5 rounded-full font-mono text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold">
                              tool: {log.tool_name}
                            </span>
                          )}
                        </div>
                        <p className="text-[#4B5563] text-xs mt-1">{log.task_description}</p>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-[10px] font-mono text-emerald-800 px-2.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-200 font-bold">
                          {log.status.toUpperCase()}
                        </span>
                        <p className="text-[10px] text-[#9CA3AF] font-mono mt-1 font-medium">{log.execution_time_ms}ms</p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {selectedLog && (
          <div className="p-6 rounded-3xl cream-card shadow-warm space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAE3D2] pb-3">
              <div>
                <span className="text-[10px] font-mono text-emerald-700 font-bold block">WORKFLOW INSPECTOR</span>
                <h4 className="font-black text-base text-[#111827]">{selectedLog.agent_name}</h4>
              </div>
              <span className="text-xs font-mono font-bold text-[#6B7280]">Step #{selectedLog.step_number}</span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[#6B7280] block text-[10px] font-bold uppercase">TASK ASSIGNMENT</span>
                <p className="text-[#111827] mt-0.5 font-medium">{selectedLog.task_description}</p>
              </div>

              {selectedLog.tool_name && (
                <div>
                  <span className="text-[#6B7280] block text-[10px] font-bold uppercase">TOOL EXECUTED</span>
                  <p className="font-mono text-emerald-700 mt-0.5 font-bold">{selectedLog.tool_name}</p>
                </div>
              )}

              <div>
                <span className="text-[#6B7280] block text-[10px] font-bold uppercase mb-1">INPUT PAYLOAD</span>
                <pre className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] font-mono text-[10px] text-[#374151] overflow-x-auto max-h-36">
                  {JSON.stringify(selectedLog.input_payload, null, 2)}
                </pre>
              </div>

              <div>
                <span className="text-[#6B7280] block text-[10px] font-bold uppercase mb-1">OUTPUT PAYLOAD</span>
                <pre className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] font-mono text-[10px] text-emerald-800 overflow-x-auto max-h-48 font-bold">
                  {JSON.stringify(selectedLog.output_payload, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
