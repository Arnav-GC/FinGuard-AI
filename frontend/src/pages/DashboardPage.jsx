import React, { useState, useEffect } from 'react';
import {
  Wallet, ShieldAlert, FileText, Umbrella, Bot,
  TrendingUp, AlertTriangle, CheckCircle2,
  ArrowUpRight, Sparkles, Clock, ChevronRight, Activity, Zap
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, PieChart, Pie, Cell
} from 'recharts';
import { api } from '../api/client';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage({ setActivePage, onOpenAssistant, onStartGuidedTour }) {
  const { token, loading: authLoading, aiStatus } = useAuth();
  const { simplifiedMode, speakText } = useAccessibility();
  const [analytics, setAnalytics] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [fraudAlerts, setFraudAlerts] = useState([]);
  const [loanApps, setLoanApps] = useState([]);
  const [claims, setClaims] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);

  useEffect(() => {
    if (authLoading || !token) return;
    let active = true;
    async function loadDashboardData() {
      try {
        const [an, txs, fa, loans, clms, logs] = await Promise.all([
          api.getFinanceAnalytics().catch(() => null),
          api.getTransactions().catch(() => []),
          api.getFraudAlerts().catch(() => []),
          api.getLoanApplications().catch(() => []),
          api.getInsuranceClaims().catch(() => []),
          api.getAgentLogs().catch(() => [])
        ]);
        if (!active) return;
        setAnalytics(an);
        setTransactions(txs || []);
        setFraudAlerts(fa || []);
        setLoanApps(loans || []);
        setClaims(clms || []);
        setRecentLogs(logs || []);
      } catch (err) {
        console.error('Dashboard load error:', err);
      }
    }
    loadDashboardData();
    return () => {
      active = false;
    };
  }, [authLoading, token]);

  const totalIncome = analytics?.total_income ?? 0;
  const totalExpense = analytics?.total_expense ?? 0;
  const netSavings = analytics?.net_savings ?? 0;
  const savingsRate = analytics?.savings_rate ?? 0;

  const flaggedTxs = transactions.filter(t => t.status === 'flagged' || t.status === 'blocked').length;
  const pendingLoans = loanApps.filter(l => l.status === 'submitted' || l.status === 'document_extracted' || l.status === 'needs_review').length;
  const activeClaimsCount = claims.length;

  const COLORS = ['#10B981', '#059669', '#F59E0B', '#3B82F6', '#8B5CF6', '#EC4899'];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto bg-[#FAF7F2] text-[#111827]">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 cream-card shadow-warm">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center space-x-1">
                <Sparkles className="w-3 h-3 text-emerald-600" />
                <span>ENTERPRISE BFSI AI PLATFORM</span>
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono border ${
                aiStatus?.mock_ai_mode
                  ? 'bg-amber-100 text-amber-800 border-amber-200'
                  : 'bg-emerald-100 text-emerald-800 border-emerald-200'
              }`}>
                {aiStatus?.mock_ai_mode ? 'MOCK AI MODE (OFFLINE DEMO)' : `GEMINI AI: ${aiStatus?.gemini_model || 'ACTIVE'}`}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#111827] tracking-tight">
              FinGuard AI Intelligence Command Center
            </h1>
            <p className="text-xs sm:text-sm text-[#4B5563] mt-1 max-w-2xl leading-relaxed">
              {simplifiedMode
                ? 'Welcome! This dashboard shows your money, checks for fraudulent activity, tracks loans, and manages insurance claims using cooperating AI agents.'
                : 'Unified BFSI orchestrator combining 5 specialized AI systems with real backend tools, deterministic rule-engines, and accessible cognitive computing.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              onClick={onStartGuidedTour}
              className="px-4 py-2.5 rounded-xl bg-[#111827] hover:bg-black text-white text-xs font-bold shadow-sm transition-all flex items-center space-x-2"
            >
              <Zap className="w-4 h-4 text-emerald-400" />
              <span>Workflow Tour</span>
            </button>
            <button
              onClick={onOpenAssistant}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#F4EFE6] border border-[#EAE3D2] text-[#111827] text-xs font-semibold flex items-center space-x-2 transition-all shadow-sm"
            >
              <Bot className="w-4 h-4 text-emerald-600" />
              <span>Central Assistant</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 Core Metric Cards Across Modules */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => setActivePage('finpilot')}
          className="p-5 rounded-2xl cream-card hover:border-[#BEB195] transition-all cursor-pointer group shadow-warm"
        >
          <div className="flex items-center justify-between text-xs text-[#6B7280] mb-3">
            <span className="font-bold text-[#111827]">FinPilot Cash Flow</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#111827] tracking-tight font-mono">
            ₹{netSavings.toLocaleString('en-IN')}
          </p>
          <div className="flex items-center justify-between mt-2 text-[11px]">
            <span className="text-emerald-700 font-semibold flex items-center">
              <TrendingUp className="w-3.5 h-3.5 mr-1" />
              {savingsRate}% Savings Rate
            </span>
            <span className="text-[#6B7280] group-hover:text-emerald-700 transition-colors flex items-center font-bold">
              Audit <ArrowUpRight className="w-3 h-3 ml-0.5" />
            </span>
          </div>
        </div>

        <div
          onClick={() => setActivePage('fraudshield')}
          className="p-5 rounded-2xl cream-card hover:border-[#BEB195] transition-all cursor-pointer group shadow-warm"
        >
          <div className="flex items-center justify-between text-xs text-[#6B7280] mb-3">
            <span className="font-bold text-[#111827]">FraudShield Anomaly</span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-rose-600 tracking-tight font-mono">
            {flaggedTxs} Flagged
          </p>
          <div className="flex items-center justify-between mt-2 text-[11px]">
            <span className="text-rose-700 font-semibold flex items-center">
              <AlertTriangle className="w-3.5 h-3.5 mr-1" />
              {fraudAlerts.length} Active Alerts
            </span>
            <span className="text-[#6B7280] group-hover:text-rose-600 transition-colors flex items-center font-bold">
              Inspect <ArrowUpRight className="w-3 h-3 ml-0.5" />
            </span>
          </div>
        </div>

        <div
          onClick={() => setActivePage('loanlens')}
          className="p-5 rounded-2xl cream-card hover:border-[#BEB195] transition-all cursor-pointer group shadow-warm"
        >
          <div className="flex items-center justify-between text-xs text-[#6B7280] mb-3">
            <span className="font-bold text-[#111827]">LoanLens Underwriting</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#111827] tracking-tight font-mono">
            {loanApps.length} Applications
          </p>
          <div className="flex items-center justify-between mt-2 text-[11px]">
            <span className="text-amber-700 font-semibold flex items-center">
              <Clock className="w-3.5 h-3.5 mr-1" />
              {pendingLoans} Awaiting Review
            </span>
            <span className="text-[#6B7280] group-hover:text-blue-600 transition-colors flex items-center font-bold">
              Verify <ArrowUpRight className="w-3 h-3 ml-0.5" />
            </span>
          </div>
        </div>

        <div
          onClick={() => setActivePage('claimmate')}
          className="p-5 rounded-2xl cream-card hover:border-[#BEB195] transition-all cursor-pointer group shadow-warm"
        >
          <div className="flex items-center justify-between text-xs text-[#6B7280] mb-3">
            <span className="font-bold text-[#111827]">ClaimMate Protection</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
              <Umbrella className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-[#111827] tracking-tight font-mono">
            {activeClaimsCount} Claims
          </p>
          <div className="flex items-center justify-between mt-2 text-[11px]">
            <span className="text-emerald-700 font-semibold flex items-center">
              <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
              Active Policies
            </span>
            <span className="text-[#6B7280] group-hover:text-indigo-600 transition-colors flex items-center font-bold">
              Checklist <ArrowUpRight className="w-3 h-3 ml-0.5" />
            </span>
          </div>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-3xl cream-card shadow-warm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base text-[#111827]">Monthly Cash Flow Trend</h3>
              <p className="text-xs text-[#6B7280]">Income vs Expenditure Analyzed by FinPilot</p>
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-[#FAF7F2] text-[#111827] border border-[#EAE3D2]">
              ₹{totalIncome.toLocaleString()} In / ₹{totalExpense.toLocaleString()} Out
            </span>
          </div>

          <div className="h-64 w-full">
            {analytics?.monthly_spending_trend && analytics.monthly_spending_trend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.monthly_spending_trend}>
                  <defs>
                    <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#F43F5E" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" stroke="#9CA3AF" fontSize={11} tickLine={false} />
                  <YAxis stroke="#9CA3AF" fontSize={11} tickLine={false} tickFormatter={(v) => `₹${v/1000}k`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#EAE3D2', borderRadius: '12px', fontSize: '11px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)' }}
                    formatter={(val) => `₹${Number(val).toLocaleString()}`}
                  />
                  <Area type="monotone" dataKey="income" stroke="#10B981" strokeWidth={2.5} fillOpacity={1} fill="url(#incomeGrad)" name="Income" />
                  <Area type="monotone" dataKey="expense" stroke="#F43F5E" strokeWidth={2.5} fillOpacity={1} fill="url(#expenseGrad)" name="Expense" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-[#9CA3AF] text-xs">
                <p>No transaction history recorded yet.</p>
                <button
                  onClick={() => setActivePage('finpilot')}
                  className="mt-2 text-emerald-700 hover:underline font-bold"
                >
                  Add entries in FinPilot
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="p-6 rounded-3xl cream-card shadow-warm flex flex-col justify-between">
          <div className="mb-3">
            <h3 className="font-bold text-base text-[#111827]">Expense Distribution</h3>
            <p className="text-xs text-[#6B7280]">Automated Classification Breakdown</p>
          </div>

          <div className="h-48 w-full flex items-center justify-center">
            {analytics?.category_breakdown && analytics.category_breakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.category_breakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={4}
                  >
                    {analytics.category_breakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#EAE3D2', borderRadius: '12px', fontSize: '11px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)' }}
                    formatter={(val) => `₹${Number(val).toLocaleString()}`}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-[#9CA3AF] text-xs py-10">
                No categorized expenses recorded yet.
              </div>
            )}
          </div>

          <div className="space-y-1.5 mt-2 max-h-24 overflow-y-auto pr-1">
            {(analytics?.category_breakdown || []).slice(0, 4).map((c, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs text-[#374151]">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
                  <span className="truncate max-w-[120px] font-medium">{c.name}</span>
                </div>
                <span className="font-mono text-[#6B7280] font-bold">₹{c.value.toLocaleString()} ({c.percentage}%)</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Activity Timeline & Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl cream-card shadow-warm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              <h3 className="font-bold text-base text-[#111827]">Recent Multi-Agent Timeline</h3>
            </div>
            <button
              onClick={() => setActivePage('agents')}
              className="text-xs text-emerald-700 font-bold hover:underline flex items-center"
            >
              Full Hub <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
            </button>
          </div>

          <div className="space-y-3">
            {recentLogs.length > 0 ? (
              recentLogs.slice(0, 4).map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] text-xs flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="font-bold text-[#111827]">{log.agent_name}</span>
                      {log.tool_name && (
                        <span className="px-1.5 py-0.2 rounded font-mono text-[9px] bg-emerald-100 text-emerald-800 border border-emerald-300 font-semibold">
                          {log.tool_name}
                        </span>
                      )}
                    </div>
                    <p className="text-[#6B7280] text-[11px] leading-relaxed">{log.task_description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] font-mono text-emerald-800 font-bold px-2 py-0.5 rounded-full bg-emerald-100 border border-emerald-200">
                      {log.status.toUpperCase()}
                    </span>
                    <p className="text-[10px] text-[#9CA3AF] font-mono mt-1">{log.execution_time_ms}ms</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center text-[#9CA3AF] text-xs py-8">
                No agent runs recorded yet. Open "Ask Central AI" or "Workflow Tour" to execute tools.
              </div>
            )}
          </div>
        </div>

        <div className="p-6 rounded-3xl cream-card shadow-warm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <h3 className="font-bold text-base text-[#111827]">Deterministic Finance Insights</h3>
              </div>
              <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                aiStatus?.mock_ai_mode
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}>
                {aiStatus?.mock_ai_mode ? 'RULE ENGINE (MOCK MODE)' : 'GEMINI + RULE ENGINE'}
              </span>
            </div>

            <div className="space-y-2.5">
              {(analytics?.ai_insights && analytics.ai_insights.length > 0 ? analytics.ai_insights : [
                'Add financial records in FinPilot to generate real-time spending insights and budget alerts.'
              ]).map((ins, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] text-xs text-[#374151] leading-relaxed flex items-start space-x-2"
                >
                  <span className="text-emerald-600 font-bold">•</span>
                  <span>{ins}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#F4EFE6] flex items-center justify-between text-xs">
            <span className="text-[#6B7280]">Need this read aloud or simplified?</span>
            <button
              onClick={() => speakText((analytics?.ai_insights || []).join('. '))}
              className="text-emerald-700 hover:underline font-bold"
            >
              Read Aloud (TTS)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
