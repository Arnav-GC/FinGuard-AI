import React, { useState, useEffect } from 'react';
import {
  ShieldAlert, Wallet, FileText, Umbrella,
  ArrowRight, Eye, CreditCard, AlertTriangle, Sparkles, X
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/audioFeedback';

export default function LandingPage({ onEnterDemo, onOpenAbout, setActivePage }) {
  const { user, token, loading: authLoading, loginAsDemo, logout } = useAuth();
  const [commandQuery, setCommandQuery] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [records, setRecords] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loanApps, setLoanApps] = useState([]);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!token) {
      setAnalytics(null);
      setRecords([]);
      setTransactions([]);
      setLoanApps([]);
      return;
    }
    let active = true;
    async function loadUserData() {
      try {
        const [an, recs, txs, loans] = await Promise.all([
          api.getFinanceAnalytics().catch(() => null),
          api.getFinancialRecords().catch(() => []),
          api.getTransactions().catch(() => []),
          api.getLoanApplications().catch(() => []),
        ]);
        if (!active) return;
        setAnalytics(an);
        setRecords(recs || []);
        setTransactions(txs || []);
        setLoanApps(loans || []);
      } catch (err) {
        console.error('Landing page telemetry error:', err);
      }
    }
    loadUserData();
    return () => {
      active = false;
    };
  }, [authLoading, token, user?.id]);

  // Always start at 0; once signed in, populate strictly from the user's real records
  const totalIncome = user ? (analytics?.total_income ?? 0) : 0;
  const totalExpense = user ? (analytics?.total_expense ?? 0) : 0;
  const netSavings = user ? (analytics?.net_savings ?? 0) : 0;
  const savingsRate = user ? (analytics?.savings_rate ?? 0) : 0;
  const flaggedRiskTotal = user
    ? transactions
        .filter((t) => t.status === 'blocked' || t.status === 'flagged')
        .reduce((sum, t) => sum + (t.amount || 0), 0)
    : 0;

  const pillars = [
    {
      id: 'finpilot',
      title: 'FinPilot',
      subtitle: 'Personal finance & budgets',
      desc: 'Track monthly income and expenses, spot budget overruns early, and see your real savings rate.',
      icon: Wallet,
      color: 'from-emerald-500 to-green-600',
    },
    {
      id: 'fraudshield',
      title: 'FraudShield',
      subtitle: 'Real-time fraud detection',
      desc: 'Flag unusual transaction amounts, unfamiliar locations, and sudden spending spikes before funds settle.',
      icon: ShieldAlert,
      color: 'from-rose-500 to-amber-600',
    },
    {
      id: 'loanlens',
      title: 'LoanLens',
      subtitle: 'Loan document analysis',
      desc: 'Upload a loan or salary PDF to get an instant plain-language breakdown and debt-to-income check.',
      icon: FileText,
      color: 'from-blue-500 to-indigo-600',
    },
    {
      id: 'claimmate',
      title: 'ClaimMate',
      subtitle: 'Insurance claim review',
      desc: 'Check policy coverage, calculate copay deductions, and see which hospital documents are missing.',
      icon: Umbrella,
      color: 'from-purple-500 to-indigo-600',
    },
    {
      id: 'agents',
      title: 'OmniAccess',
      subtitle: 'Voice & reading accessibility',
      desc: 'Control the app with voice commands, listen to summaries out loud, or switch on dyslexia-friendly text.',
      icon: Eye,
      color: 'from-teal-500 to-emerald-600',
    },
  ];

  const navigateTo = (pageId) => {
    sound.click();
    if (setActivePage) {
      setActivePage(pageId);
    } else {
      onEnterDemo();
    }
  };

  const handleTryDemo = async () => {
    sound.click();
    if (!user) {
      try {
        await loginAsDemo('user');
      } catch {
        // Fallback still navigates cleanly
      }
    }
    navigateTo('dashboard');
  };

  const routeCommandQuery = async (queryText) => {
    const q = (queryText || '').toLowerCase();
    if (!user) {
      try {
        await loginAsDemo('user');
      } catch {
        // ignore
      }
    }
    if (q.includes('fraud') || q.includes('transaction') || q.includes('alert')) {
      navigateTo('fraudshield');
    } else if (q.includes('loan') || q.includes('pdf') || q.includes('eligib')) {
      navigateTo('loanlens');
    } else if (q.includes('claim') || q.includes('insurance') || q.includes('policy')) {
      navigateTo('claimmate');
    } else {
      navigateTo('finpilot');
    }
  };

  const handleCommandSubmit = (e) => {
    e.preventDefault();
    routeCommandQuery(commandQuery);
  };

  const examplePrompts = [
    'Audit my spending',
    'Scan for fraud',
    'Check loan eligibility',
    'Review insurance claim',
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#111827] flex flex-col justify-between selection:bg-emerald-500/20 selection:text-emerald-800 font-sans relative overflow-x-hidden">
      {/* Top Navigation Bar */}
      <header className="h-20 border-b border-[#EAE3D2] px-6 lg:px-12 flex items-center justify-between max-w-7xl mx-auto w-full sticky top-0 bg-[#FAF7F2]/95 backdrop-blur-md z-40">
        {/* Clean Brand Logo (no redundant AI badge) */}
        <button
          type="button"
          onClick={() => navigateTo('landing')}
          className="flex items-center space-x-2.5 cursor-pointer shrink-0"
        >
          <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white shadow-warm">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <span className="font-extrabold text-xl tracking-tight text-[#111827]">FinGuard</span>
        </button>

        {/* Center Nav Links with clear descriptive tooltips */}
        <nav className="hidden lg:flex items-center space-x-6 text-xs font-semibold text-[#4B5563]">
          <button
            onClick={() => navigateTo('finpilot')}
            title="FinPilot: Personal finance & budgets"
            className="hover:text-[#111827] transition-colors whitespace-nowrap"
          >
            FinPilot
          </button>
          <button
            onClick={() => navigateTo('fraudshield')}
            title="FraudShield: Real-time fraud detection"
            className="hover:text-[#111827] transition-colors whitespace-nowrap"
          >
            FraudShield
          </button>
          <button
            onClick={() => navigateTo('loanlens')}
            title="LoanLens: Loan document analysis"
            className="hover:text-[#111827] transition-colors whitespace-nowrap"
          >
            LoanLens
          </button>
          <button
            onClick={() => navigateTo('claimmate')}
            title="ClaimMate: Insurance claim review"
            className="hover:text-[#111827] transition-colors whitespace-nowrap"
          >
            ClaimMate
          </button>
          <button
            onClick={() => navigateTo('agents')}
            title="OmniAccess: Voice & reading accessibility"
            className="hover:text-[#111827] transition-colors whitespace-nowrap"
          >
            OmniAccess
          </button>
          <button
            onClick={onOpenAbout}
            title="System architecture & model details"
            className="hover:text-[#111827] transition-colors whitespace-nowrap"
          >
            Architecture
          </button>
        </nav>

        {/* Right Action Buttons (Clean & Non-Competing) */}
        <div className="flex items-center space-x-3 shrink-0">
          {user ? (
            <div className="flex items-center space-x-2.5">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-bold text-[#111827] whitespace-nowrap">{user.full_name}</p>
                <p className="text-[10px] text-emerald-700 font-semibold capitalize">{user.role}</p>
              </div>
              <button
                onClick={() => navigateTo('dashboard')}
                className="px-4 py-2 rounded-xl bg-[#111827] hover:bg-black text-white text-xs font-bold transition-all shadow-sm flex items-center space-x-1.5 whitespace-nowrap"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
              </button>
              <button
                onClick={logout}
                className="px-3 py-2 rounded-xl bg-[#F4EFE6] hover:bg-[#EAE3D2] text-[#111827] text-xs font-semibold border border-[#EAE3D2] transition-all whitespace-nowrap"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <>
              <button
                onClick={() => navigateTo('login')}
                className="text-xs font-semibold text-[#4B5563] hover:text-[#111827] transition-colors px-3 py-2 whitespace-nowrap"
              >
                Sign In
              </button>
              <button
                onClick={() => navigateTo('signup')}
                className="px-5 py-2.5 rounded-xl bg-[#111827] hover:bg-black text-white text-xs font-bold transition-all shadow-sm whitespace-nowrap"
              >
                Get Started
              </button>
            </>
          )}
        </div>
      </header>

      {/* Main Hero Container */}
      <main className="flex-1 max-w-7xl mx-auto px-6 lg:px-12 py-10 lg:py-16 w-full space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Clear Headline, Plain-Language Copy, Primary CTA, Command Box */}
          <div className="lg:col-span-6 space-y-7">
            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-black text-[#111827] tracking-tight leading-[1.14]">
                Your AI finance team: audit spending, catch fraud, check loans, file claims.
              </h1>

              <p className="text-sm sm:text-base text-[#4B5563] max-w-xl leading-relaxed">
                {user ? (
                  <>
                    Signed in as <strong className="text-[#111827]">{user.full_name}</strong>. Upload a loan PDF for a plain-language breakdown, spot unusual transactions before they settle, audit monthly spending, and enable voice or dyslexia-friendly reading anytime.
                  </>
                ) : (
                  'Upload a loan PDF for a plain-language breakdown, spot unusual transactions before they settle, audit monthly spending, and switch on voice navigation or dyslexia-friendly reading anytime.'
                )}
              </p>
            </div>

            {/* Primary CTA + Single Demo Option */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={user ? () => navigateTo('dashboard') : () => navigateTo('signup')}
                className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition-all flex items-center space-x-2"
              >
                <span>{user ? 'Go to Dashboard' : 'Get Started Free'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {!user && (
                <button
                  onClick={handleTryDemo}
                  className="px-5 py-3 rounded-xl bg-white hover:bg-[#F4EFE6] border border-[#EAE3D2] text-[#111827] text-sm font-semibold transition-all"
                >
                  Try Live Demo
                </button>
              )}
            </div>

            {/* Agent Command Box */}
            <div className="max-w-lg space-y-2.5 pt-2">
              <label htmlFor="hero-command-input" className="block text-xs font-bold text-[#374151] uppercase tracking-wider">
                Ask FinGuard anything
              </label>
              <form onSubmit={handleCommandSubmit} className="flex items-center p-1.5 rounded-2xl bg-[#F4EFE6] border border-[#EAE3D2] shadow-sm">
                <input
                  id="hero-command-input"
                  type="text"
                  placeholder="e.g. 'Audit my spending' or 'Check loan eligibility'"
                  value={commandQuery}
                  onChange={(e) => setCommandQuery(e.target.value)}
                  className="flex-1 bg-transparent px-4 py-2.5 text-xs sm:text-sm text-[#111827] placeholder-[#9CA3AF] focus:outline-none font-medium"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#111827] hover:bg-black text-white font-semibold text-xs sm:text-sm transition-all shadow-sm"
                >
                  Ask
                </button>
              </form>
              <div className="flex flex-wrap gap-2">
                {examplePrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => routeCommandQuery(prompt)}
                    className="px-3 py-1 rounded-full bg-white hover:bg-[#F4EFE6] border border-[#EAE3D2] text-[11px] font-medium text-[#4B5563] hover:text-[#111827] transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            {user && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[#6B7280]">
                <span className="px-3 py-1 rounded-xl bg-white border border-[#EAE3D2] font-semibold text-[#111827] shadow-sm">
                  {records.length} Financial Entries
                </span>
                <span className="px-3 py-1 rounded-xl bg-white border border-[#EAE3D2] font-semibold text-[#111827] shadow-sm">
                  {transactions.length} Transactions
                </span>
                <span className="px-3 py-1 rounded-xl bg-white border border-[#EAE3D2] font-semibold text-[#111827] shadow-sm">
                  {loanApps.length} Loan Files
                </span>
              </div>
            )}
          </div>

          {/* Right Column: Portfolio Card Composition with Surrounding Design Accents */}
          <div className="lg:col-span-6 relative flex justify-center items-center py-6">
            {/* Ambient Dual Radial Glowing Mesh */}
            <div className="absolute -inset-4 pointer-events-none flex items-center justify-center">
              <div className="w-72 h-72 rounded-full bg-gradient-to-tr from-amber-400/30 via-orange-400/25 to-rose-400/20 blur-3xl" />
              <div className="w-64 h-64 rounded-full bg-emerald-400/25 blur-3xl -translate-y-10 translate-x-14" />
            </div>

            {/* Decorative Geometric Floating Accents (safely inset so never clipped) */}
            <div className="hidden sm:block absolute top-1 left-4 w-8 h-8 rounded-full border-4 border-emerald-500 border-t-transparent -rotate-45 pointer-events-none" />
            <div className="hidden sm:block absolute top-3 right-6 w-10 h-10 rounded-full border-4 border-amber-400 border-b-transparent rotate-45 pointer-events-none" />
            <div className="hidden sm:block absolute bottom-2 left-8 w-6 h-6 rounded-full border-[3px] border-emerald-400/70 border-l-transparent rotate-12 pointer-events-none" />

            <div className="relative w-full max-w-[440px] space-y-4 z-10">
              {/* Top Card: Monthly Inflow */}
              <div
                onClick={() => navigateTo(user ? 'finpilot' : 'login')}
                className="p-4 rounded-2xl cream-card flex items-center justify-between shadow-warm transition-transform hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl border border-[#EAE3D2] bg-[#FAF7F2] flex items-center justify-center text-[#111827]">
                    <Wallet className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-[#6B7280]">Monthly Inflow</p>
                    <p className="text-base font-black text-[#111827] font-mono">
                      {user ? `₹${totalIncome.toLocaleString('en-IN')}` : 'Sign in to sync'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigateTo(user ? 'finpilot' : 'login');
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-[#111827] hover:bg-black text-white text-xs font-bold shadow-sm whitespace-nowrap"
                >
                  {user ? 'Add income' : 'Sign in'}
                </button>
              </div>

              {/* Center Hero Balance & Savings Card */}
              <div
                onClick={() => navigateTo(user ? 'finpilot' : 'login')}
                className="p-6 rounded-[28px] credit-card-gradient text-[#111827] shadow-credit-card space-y-5 relative overflow-hidden transition-transform hover:scale-[1.01] cursor-pointer"
              >
                {/* Watermark Waves */}
                <div className="absolute right-6 top-14 opacity-20 text-[#111827] pointer-events-none">
                  <svg width="64" height="32" viewBox="0 0 64 32" fill="none">
                    <path d="M0 10 Q16 0 32 10 T64 10" stroke="currentColor" strokeWidth="2" fill="none" />
                    <path d="M0 20 Q16 10 32 20 T64 20" stroke="currentColor" strokeWidth="2" fill="none" />
                    <path d="M0 30 Q16 20 32 30 T64 30" stroke="currentColor" strokeWidth="2" fill="none" />
                  </svg>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-[#111827]" />
                    <span className="text-xs font-bold text-[#111827]">FinGuard Balance</span>
                  </div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#111827] bg-white/40 px-2.5 py-0.5 rounded-full">
                    {user ? (user.role || 'Active') : 'Sign in to sync'}
                  </span>
                </div>

                <div>
                  <h3 className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-[#111827]">
                    {user ? `₹${netSavings.toLocaleString('en-IN')}` : 'Sign in to sync'}
                  </h3>
                  <div className="flex items-center justify-between mt-1 text-xs font-semibold text-[#1F2937]/85">
                    <span>Net Available Savings</span>
                    <span className="font-mono">
                      {user ? `Outflow: ₹${totalExpense.toLocaleString('en-IN')}` : 'Outflow: Sign in to sync'}
                    </span>
                  </div>
                </div>

                {/* Clean Inline Savings Rate Bar */}
                <div className="p-3 rounded-2xl bg-white/45 backdrop-blur-sm space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#111827]">
                    <span>Monthly Savings Rate</span>
                    <span className="font-mono">{user ? `${savingsRate}% saved` : 'Sign in to sync'}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-black/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#111827]"
                      style={{ width: `${user ? Math.min(Math.max(savingsRate, 0), 100) : 0}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="font-mono text-xs font-bold tracking-widest text-[#111827]">
                    •••• &nbsp; •••• &nbsp; •••• &nbsp; {user?.id ? String(user.id).padStart(4, '0') : '••••'}
                  </span>
                  <span className="text-[10px] font-mono font-bold bg-[#111827] text-white px-2.5 py-0.5 rounded-full uppercase">
                    {user?.full_name ? user.full_name.split(' ')[0] : 'Guest'}
                  </span>
                </div>
              </div>

              {/* Bottom Card: Fraud / Pending Alerts */}
              <div
                onClick={() => navigateTo(user ? 'fraudshield' : 'login')}
                className="p-4 rounded-2xl cream-card flex items-center justify-between shadow-warm transition-transform hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl border border-[#EAE3D2] bg-[#FAF7F2] flex items-center justify-center text-[#111827]">
                    {flaggedRiskTotal > 0 ? (
                      <AlertTriangle className="w-5 h-5 text-rose-600" />
                    ) : (
                      <CreditCard className="w-5 h-5 text-emerald-600" />
                    )}
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-[#6B7280]">
                      {flaggedRiskTotal > 0 ? 'Flagged for Review' : 'Fraud Monitor'}
                    </p>
                    <p className={`text-base font-black font-mono ${flaggedRiskTotal > 0 ? 'text-rose-600' : 'text-[#111827]'}`}>
                      {user ? `₹${flaggedRiskTotal.toLocaleString('en-IN')}` : 'Sign in to sync'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigateTo(user ? 'fraudshield' : 'login');
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-[#111827] hover:bg-black text-white text-xs font-bold shadow-sm whitespace-nowrap"
                >
                  {user ? (flaggedRiskTotal > 0 ? 'Review alerts' : 'Scan transaction') : 'Sign in'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 5 Specialized Modules Grid (Balanced 5-Column Layout on Desktop, Clean Descriptors) */}
        <div className="pt-8 border-t border-[#EAE3D2]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-2">
            <div>
              <h2 className="text-2xl font-black text-[#111827]">Five Tools, One Finance Team</h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Every tool shares your real records so budgets, fraud alerts, loans, and claims stay in sync
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {pillars.map((p) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.id}
                  className="p-5 rounded-2xl cream-card hover:border-[#BEB195] transition-all flex flex-col justify-between space-y-4 group cursor-pointer shadow-warm"
                  onClick={() => navigateTo(p.id)}
                >
                  <div className="space-y-3">
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-tr ${p.color} flex items-center justify-center text-white shadow-sm`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-[#111827] text-base">{p.title}</h3>
                      <p className="text-[11px] font-semibold text-emerald-700 mt-0.5">{p.subtitle}</p>
                    </div>
                    <p className="text-xs text-[#374151] leading-relaxed">{p.desc}</p>
                  </div>

                  <div className="pt-2 border-t border-[#F4EFE6] flex items-center justify-between text-xs font-bold text-emerald-700 group-hover:text-emerald-800">
                    <span>Open {p.title}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#EAE3D2] py-8 px-6 lg:px-12 text-center text-xs text-[#6B7280] bg-[#FAF7F2]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 FinGuard — Personal &amp; Financial Protection Suite · Powered by deterministic engines &amp; Google Gemini.</p>
          <div className="flex items-center space-x-6">
            <button onClick={onOpenAbout} className="hover:text-[#111827]">Architecture</button>
            <button onClick={() => navigateTo('login')} className="hover:text-[#111827]">Sign In</button>
            <button onClick={() => setShowPrivacyModal(true)} className="hover:text-[#111827]">Privacy Policy</button>
          </div>
        </div>
      </footer>

      {/* Privacy Policy Modal */}
      {showPrivacyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white border border-[#EAE3D2] rounded-3xl shadow-warm-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-black text-lg text-[#111827]">FinGuard Privacy &amp; Data Policy</h3>
              <button
                type="button"
                aria-label="Close privacy policy"
                onClick={() => setShowPrivacyModal(false)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#FAF7F2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-[#4B5563] space-y-2.5 leading-relaxed">
              <p>
                <strong className="text-[#111827]">Your Data Stays Isolated:</strong> Account passwords are stored using salted bcrypt hashes, and every financial, loan, and claim record is strictly scoped to your authenticated account.
              </p>
              <p>
                <strong className="text-[#111827]">Deterministic Calculations:</strong> All balances, fraud risk scores, loan eligibility ratios, and claim deductions are computed locally by deterministic rules before optional AI explanation synthesis.
              </p>
              <p>
                <strong className="text-[#111827]">Human Control:</strong> High-impact loan and fraud decisions always require explicit human review and confirmation.
              </p>
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowPrivacyModal(false)}
                className="px-4 py-2 rounded-xl bg-[#111827] text-white text-xs font-bold"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
