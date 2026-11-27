import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldAlert, AlertTriangle, Zap, Plus
} from 'lucide-react';
import { api } from '../api/client';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/audioFeedback';

export default function FraudShieldPage() {
  const { token } = useAuth();
  const { simplifiedMode } = useAccessibility();
  const [transactions, setTransactions] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [filter, setFilter] = useState('all');
  const [simulating, setSimulating] = useState(false);

  // New Custom Transaction Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Retail');
  const [location, setLocation] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!token) return;
    try {
      const [txs, alts] = await Promise.all([
        api.getTransactions(),
        api.getFraudAlerts()
      ]);
      setTransactions(txs || []);
      setAlerts(alts || []);
    } catch (err) {
      console.error(err);
    }
  }, [token]);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!token) return;
      try {
        const [txs, alts] = await Promise.all([
          api.getTransactions(),
          api.getFraudAlerts()
        ]);
        if (!active) return;
        setTransactions(txs || []);
        setAlerts(alts || []);
      } catch (err) {
        console.error(err);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [token]);

  const handleCreateCustomTx = async (e) => {
    e.preventDefault();
    if (!merchant || !amount || isNaN(amount)) return;
    sound.click();
    setSubmitting(true);
    try {
      const created = await api.createTransaction({
        merchant,
        amount: parseFloat(amount),
        category,
        location,
        is_synthetic: false
      });
      if (created.status === 'blocked' || created.status === 'flagged') {
        sound.warning();
      } else {
        sound.success();
      }
      setShowCreateModal(false);
      setMerchant('');
      setAmount('');
      setLocation('');
      await loadData();
    } catch (err) {
      sound.error();
      alert('Error scanning transaction: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulate = async () => {
    sound.click();
    setSimulating(true);
    try {
      await api.simulateFraud();
      sound.warning();
      await loadData();
    } catch (err) {
      sound.error();
      alert('Error simulating: ' + err.message);
    } finally {
      setSimulating(false);
    }
  };

  const handleResolveAlert = async (alertId, resolutionStatus) => {
    sound.click();
    try {
      await api.resolveFraudAlert(alertId, {
        status: resolutionStatus,
        reviewer_notes: `Analyst marked transaction as ${resolutionStatus}.`
      });
      sound.success();
      await loadData();
    } catch (err) {
      sound.error();
      alert('Error resolving alert: ' + err.message);
    }
  };

  const pendingAlerts = alerts.filter(a => a.status === 'pending');
  const sortedAlerts = [...pendingAlerts, ...alerts.filter(a => a.status !== 'pending')];

  const filteredTransactions = transactions.filter((t) => {
    if (filter === 'flagged') return t.status === 'flagged';
    if (filter === 'blocked') return t.status === 'blocked';
    if (filter === 'cleared') return t.status === 'cleared';
    return true;
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto bg-[#FAF7F2] text-[#111827]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-500 text-white flex items-center justify-center shadow-warm">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#111827]">FraudShield AI Detection System</h1>
          </div>
          <p className="text-xs text-[#6B7280] mt-1">
            {simplifiedMode
              ? 'Monitors transactions for suspicious card activity, unusual locations, and weird timing.'
              : 'Deterministic security rule heuristics, statistical Z-score deviation, and explainable risk scores.'}
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 rounded-xl bg-[#111827] hover:bg-black text-white font-bold text-xs flex items-center space-x-2 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4 text-emerald-400" />
            <span>Test Custom Transaction</span>
          </button>

          <button
            onClick={handleSimulate}
            disabled={simulating}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#F4EFE6] text-[#111827] border border-[#EAE3D2] font-bold text-xs flex items-center space-x-2 transition-all shadow-sm"
          >
            <Zap className={`w-4 h-4 ${simulating ? 'animate-spin text-amber-500' : 'text-amber-500'}`} />
            <span>Simulate Scenarios</span>
          </button>
        </div>
      </div>

      {/* Top Threat Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl cream-card shadow-warm">
          <p className="text-[11px] text-[#6B7280] mb-1 font-semibold">Total Transactions Scanned</p>
          <p className="text-2xl font-black text-[#111827] font-mono">{transactions.length}</p>
          <span className="text-[10px] text-emerald-700 font-bold mt-1 block">Live Heuristic Guard Active</span>
        </div>

        <div className="p-5 rounded-2xl cream-card shadow-warm">
          <p className="text-[11px] text-[#6B7280] mb-1 font-semibold">Blocked Critical Risks</p>
          <p className="text-2xl font-black text-rose-600 font-mono">
            {transactions.filter(t => t.status === 'blocked').length}
          </p>
          <span className="text-[10px] text-rose-600 font-bold mt-1 block">Score &gt;= 80.0 Cutoff</span>
        </div>

        <div className="p-5 rounded-2xl cream-card shadow-warm">
          <p className="text-[11px] text-[#6B7280] mb-1 font-semibold">Pending Investigations</p>
          <p className="text-2xl font-black text-amber-600 font-mono">
            {pendingAlerts.length}
          </p>
          <span className="text-[10px] text-amber-700 font-bold mt-1 block">Under Analyst Review</span>
        </div>

        <div className="p-5 rounded-2xl cream-card shadow-warm">
          <p className="text-[11px] text-[#6B7280] mb-1 font-semibold">Dynamic Risk Engine</p>
          <p className="text-2xl font-black text-emerald-700 font-mono">Active</p>
          <span className="text-[10px] text-[#6B7280] font-medium mt-1 block">Personal baseline scoring</span>
        </div>
      </div>

      {/* Active & Resolved Alerts Panel */}
      {sortedAlerts.length > 0 && (
        <div className="p-6 rounded-3xl cream-card shadow-warm border-rose-200">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-rose-600" />
              <h3 className="font-bold text-base text-[#111827]">Security Alerts &amp; Adjudication</h3>
            </div>
            <span className="text-xs text-rose-600 font-bold font-mono px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200">
              {pendingAlerts.length} Pending
            </span>
          </div>

          <div className="space-y-3">
            {sortedAlerts.slice(0, 6).map((alert) => (
              <div
                key={alert.id}
                className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                      alert.severity === 'critical' ? 'bg-rose-600 text-white' : 'bg-amber-400 text-[#111827]'
                    }`}>
                      {alert.severity.toUpperCase()} RISK
                    </span>
                    <span className="font-mono text-[#6B7280] font-bold">Score: {alert.risk_score}/100</span>
                    <span className="font-mono text-[10px] text-[#9CA3AF]">{alert.rule_triggered}</span>
                    {alert.status !== 'pending' && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 font-mono text-[10px] font-bold">
                        {alert.status.replace('_', ' ').toUpperCase()}
                      </span>
                    )}
                  </div>
                  <p className="font-bold text-[#111827]">{alert.explanation}</p>
                  <p className="text-[11px] text-emerald-700 font-medium">Recommended Action: {alert.recommended_action}</p>
                </div>

                {alert.status === 'pending' && (
                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      onClick={() => handleResolveAlert(alert.id, 'false_positive')}
                      className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#F4EFE6] text-[#6B7280] text-xs border border-[#EAE3D2] font-semibold"
                    >
                      False Positive
                    </button>
                    <button
                      onClick={() => handleResolveAlert(alert.id, 'confirmed_fraud')}
                      className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                    >
                      Confirm &amp; Freeze Card
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Transaction Ledger Feed */}
      <div className="p-6 rounded-3xl cream-card shadow-warm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-bold text-base text-[#111827]">Real-Time Transaction Stream</h3>
            <p className="text-xs text-[#6B7280]">Continuous behavioural and anomaly verification</p>
          </div>

          <div className="flex items-center space-x-1.5 text-xs">
            {['all', 'flagged', 'blocked', 'cleared'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-xl capitalize transition-all font-semibold ${
                  filter === f
                    ? 'bg-[#111827] text-white'
                    : 'bg-[#FAF7F2] text-[#6B7280] hover:text-[#111827] border border-[#EAE3D2]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          {filteredTransactions.length > 0 ? (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EAE3D2] text-[#6B7280] uppercase text-[10px] font-mono">
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold">Risk Score</th>
                  <th className="pb-3 font-semibold">Merchant / Endpoint</th>
                  <th className="pb-3 font-semibold">Amount</th>
                  <th className="pb-3 font-semibold">Location</th>
                  <th className="pb-3 font-semibold">Risk Factors</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4EFE6]">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[#FAF7F2] transition-colors">
                    <td className="py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                          tx.status === 'blocked'
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : tx.status === 'flagged'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {tx.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 font-mono font-bold">
                      <span className={tx.risk_score >= 60 ? 'text-rose-600' : (tx.risk_score >= 35 ? 'text-amber-600' : 'text-[#6B7280]')}>
                        {tx.risk_score.toFixed(1)}/100
                      </span>
                    </td>
                    <td className="py-3 font-bold text-[#111827]">
                      {tx.merchant}
                      {tx.is_synthetic && (
                        <span className="ml-1.5 text-[9px] px-1.5 py-0.2 rounded bg-[#FAF7F2] border border-[#EAE3D2] text-[#6B7280] font-normal">sample</span>
                      )}
                    </td>
                    <td className="py-3 font-mono font-black text-[#111827]">₹{tx.amount.toLocaleString()}</td>
                    <td className="py-3 text-[#6B7280]">{tx.location}</td>
                    <td className="py-3 text-[11px] text-[#6B7280] max-w-xs truncate">
                      {tx.risk_factors && tx.risk_factors.length > 0 ? tx.risk_factors.join('; ') : 'Normal spending baseline'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center text-[#9CA3AF] text-xs py-8">
              No transactions matching the "{filter}" filter. Click "Test Custom Transaction" or "Simulate Scenarios" to run a scan.
            </div>
          )}
        </div>
      </div>

      {/* Test Custom Transaction Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white border border-[#EAE3D2] rounded-3xl shadow-warm-lg p-6 space-y-4">
            <h3 className="font-black text-lg text-[#111827]">Scan Custom Transaction for Fraud</h3>
            <form onSubmit={handleCreateCustomTx} className="space-y-4 text-xs">
              <div>
                <label className="block text-[#4B5563] font-semibold mb-1">Merchant / Recipient</label>
                <input
                  type="text"
                  required
                  value={merchant}
                  onChange={(e) => setMerchant(e.target.value)}
                  placeholder="e.g. Foreign Crypto Hub or Amazon India"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] focus:outline-none focus:border-emerald-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B5563] font-semibold mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="e.g. 85000"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-mono focus:outline-none focus:border-emerald-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[#4B5563] font-semibold mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] focus:outline-none focus:border-emerald-500 font-medium"
                  >
                    <option>Retail</option>
                    <option>Electronics</option>
                    <option>Crypto/Forex</option>
                    <option>Dining</option>
                    <option>Travel</option>
                    <option>Digital Goods</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[#4B5563] font-semibold mb-1">Transaction Location</label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Mumbai, India or Lagos, Nigeria"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] focus:outline-none focus:border-emerald-500 font-medium"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#6B7280] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold"
                >
                  {submitting ? 'Scanning...' : 'Scan & Evaluate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="p-4 rounded-2xl cream-card text-[11px] text-[#6B7280] leading-relaxed">
        <strong className="text-[#111827]">Responsible AI &amp; Security Disclosure:</strong> FraudShield demonstrates explainable heuristic scoring, dynamic Z-score variance computation against actual transaction histories, and multi-agent adjudication.
      </div>
    </div>
  );
}
