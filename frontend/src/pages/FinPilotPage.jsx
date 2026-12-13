import React, { useState, useEffect, useCallback } from 'react';
import {
  Wallet, Plus, Trash2, TrendingUp, Download
} from 'lucide-react';
import { api } from '../api/client';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/audioFeedback';

export default function FinPilotPage() {
  const { token } = useAuth();
  const { simplifiedMode } = useAccessibility();
  const [records, setRecords] = useState([]);
  const [goals, setGoals] = useState([]);
  const [analytics, setAnalytics] = useState(null);

  // Modal for new record
  const [showAddModal, setShowAddModal] = useState(false);
  const [recordType, setRecordType] = useState('expense');
  const [category, setCategory] = useState('Groceries');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');

  // Modal for new budget
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [budgetCat, setBudgetCat] = useState('Groceries');
  const [budgetLimit, setBudgetLimit] = useState('');

  // Modal for new goal
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalCurrent, setGoalCurrent] = useState('');

  const loadData = useCallback(async () => {
    if (!token) return;
    try {
      const [recs, gls, an] = await Promise.all([
        api.getFinancialRecords().catch(() => []),
        api.getSavingsGoals().catch(() => []),
        api.getFinanceAnalytics().catch(() => null)
      ]);
      setRecords(recs || []);
      setGoals(gls || []);
      setAnalytics(an);
    } catch (err) {
      console.error(err);
    }
  }, [token]);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!token) return;
      try {
        const [recs, gls, an] = await Promise.all([
          api.getFinancialRecords().catch(() => []),
          api.getSavingsGoals().catch(() => []),
          api.getFinanceAnalytics().catch(() => null)
        ]);
        if (!active) return;
        setRecords(recs || []);
        setGoals(gls || []);
        setAnalytics(an);
      } catch (err) {
        console.error(err);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [token]);

  const handleCreateRecord = async (e) => {
    e.preventDefault();
    if (!amount || isNaN(amount)) return;
    sound.click();
    try {
      await api.createFinancialRecord({
        record_type: recordType,
        category,
        amount: parseFloat(amount),
        description: description || `${category} entry`
      });
      sound.success();
      setShowAddModal(false);
      setAmount('');
      setDescription('');
      await loadData();
    } catch (err) {
      sound.error();
      alert('Error creating record: ' + err.message);
    }
  };

  const handleCreateBudget = async (e) => {
    e.preventDefault();
    if (!budgetLimit || isNaN(budgetLimit)) return;
    sound.click();
    try {
      const currentMonth = new Date().toISOString().slice(0, 7);
      await api.createBudget({
        category: budgetCat,
        monthly_limit: parseFloat(budgetLimit),
        month: currentMonth
      });
      sound.success();
      setShowBudgetModal(false);
      setBudgetLimit('');
      await loadData();
    } catch (err) {
      sound.error();
      alert('Error configuring budget: ' + err.message);
    }
  };

  const handleDeleteBudget = async (id) => {
    if (!id || !confirm('Delete this monthly budget?')) return;
    sound.click();
    try {
      await api.deleteBudget(id);
      sound.success();
      await loadData();
    } catch (err) {
      sound.error();
      alert('Error deleting budget: ' + err.message);
    }
  };

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    if (!goalTitle || !goalTarget || isNaN(goalTarget)) return;
    sound.click();
    try {
      await api.createSavingsGoal({
        title: goalTitle,
        target_amount: parseFloat(goalTarget),
        current_amount: parseFloat(goalCurrent) || 0.0,
        category: 'General'
      });
      sound.success();
      setShowGoalModal(false);
      setGoalTitle('');
      setGoalTarget('');
      setGoalCurrent('');
      await loadData();
    } catch (err) {
      sound.error();
      alert('Error creating savings goal: ' + err.message);
    }
  };

  const handleDepositToGoal = async (goal, increment = 5000) => {
    sound.click();
    try {
      await api.updateSavingsGoal(goal.id, {
        current_amount: (goal.current_amount || 0) + increment,
      });
      sound.success();
      await loadData();
    } catch (err) {
      sound.error();
      alert('Error updating savings goal: ' + err.message);
    }
  };

  const handleDeleteGoal = async (id) => {
    if (!confirm('Delete this savings goal?')) return;
    sound.click();
    try {
      await api.deleteSavingsGoal(id);
      sound.success();
      await loadData();
    } catch (err) {
      sound.error();
      alert('Error deleting savings goal: ' + err.message);
    }
  };

  const handleDeleteRecord = async (id) => {
    if (!confirm('Are you sure you want to delete this record?')) return;
    sound.click();
    try {
      await api.deleteFinancialRecord(id);
      sound.success();
      await loadData();
    } catch (err) {
      sound.error();
      alert('Error deleting record: ' + err.message);
    }
  };

  const categories = [
    'Housing', 'Groceries', 'Utilities', 'Transportation',
    'Dining & Entertainment', 'Shopping', 'Health', 'Education', 'Salary', 'Investment'
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto bg-[#FAF7F2] text-[#111827]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-warm">
              <Wallet className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#111827]">FinPilot AI Personal Finance</h1>
          </div>
          <p className="text-xs text-[#6B7280] mt-1">
            {simplifiedMode
              ? 'Track your money in and out, monitor budgets, and set savings goals.'
              : 'Automated cash flow classification, budget variance monitoring, and predictive savings optimization.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              sound.click();
              api.downloadExcelReport();
            }}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#F4EFE6] text-[#111827] border border-[#EAE3D2] font-bold text-xs flex items-center space-x-2 shadow-sm transition-all"
            title="Download your financial & transaction report as Excel"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Download Excel (.xlsx)</span>
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 rounded-xl bg-[#111827] hover:bg-black text-white font-bold text-xs flex items-center space-x-2 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4 text-emerald-300" />
            <span>Add Transaction Record</span>
          </button>
        </div>
      </div>

      {/* Top 3 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl cream-card shadow-warm">
          <p className="text-xs text-[#6B7280] mb-1 font-semibold">Monthly Total Inflow</p>
          <p className="text-2xl font-black text-emerald-700 font-mono">
            ₹{(analytics?.total_income ?? 0).toLocaleString('en-IN')}
          </p>
          <span className="text-[11px] text-emerald-700 font-semibold flex items-center mt-2">
            <TrendingUp className="w-3.5 h-3.5 mr-1" />
            Verified Inflow Records
          </span>
        </div>

        <div className="p-5 rounded-2xl cream-card shadow-warm">
          <p className="text-xs text-[#6B7280] mb-1 font-semibold">Monthly Total Outflow</p>
          <p className="text-2xl font-black text-rose-600 font-mono">
            ₹{(analytics?.total_expense ?? 0).toLocaleString('en-IN')}
          </p>
          <span className="text-[11px] text-[#6B7280] mt-2 block font-medium">
            Across {records.filter(r => r.record_type === 'expense').length} tracked expenses
          </span>
        </div>

        <div className="p-5 rounded-2xl cream-card shadow-warm">
          <p className="text-xs text-[#6B7280] mb-1 font-semibold">Net Savings &amp; Rate</p>
          <p className="text-2xl font-black text-[#111827] font-mono">
            ₹{(analytics?.net_savings ?? 0).toLocaleString('en-IN')}
          </p>
          <span className="text-[11px] text-emerald-700 font-bold mt-2 block">
            {analytics?.savings_rate ?? 0}% Savings Rate
          </span>
        </div>
      </div>

      {/* Budget Gauges & Savings Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl cream-card shadow-warm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-base text-[#111827]">Monthly Budget Allocations</h3>
                <p className="text-xs text-[#6B7280]">Real-time spend tracking per category</p>
              </div>
              <button
                onClick={() => setShowBudgetModal(true)}
                className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#F4EFE6] text-emerald-800 border border-[#EAE3D2] text-xs font-bold flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Set Budget</span>
              </button>
            </div>

            <div className="space-y-4">
              {analytics?.budget_utilization && analytics.budget_utilization.length > 0 ? (
                analytics.budget_utilization.map((b, idx) => (
                  <div key={b.id || idx} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#111827]">
                        {b.category} {b.month ? <span className="text-[10px] text-[#6B7280] font-mono">({b.month})</span> : null}
                      </span>
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-[#6B7280] font-semibold">
                          ₹{b.spent.toLocaleString()} / ₹{b.limit.toLocaleString()} ({b.percentage}%)
                        </span>
                        {b.id && (
                          <button
                            onClick={() => handleDeleteBudget(b.id)}
                            className="p-1 rounded text-[#9CA3AF] hover:text-rose-600"
                            title="Delete Budget"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#F4EFE6] overflow-hidden border border-[#EAE3D2]">
                      <div
                        className={`h-full rounded-full transition-all ${
                          b.status === 'exceeded'
                            ? 'bg-rose-500'
                            : b.status === 'warning'
                            ? 'bg-amber-400'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(b.percentage, 100)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[#6B7280]">
                      <span>Status: <strong className={b.status === 'exceeded' ? 'text-rose-600' : (b.status === 'warning' ? 'text-amber-700' : 'text-emerald-700')}>{b.status.toUpperCase()}</strong></span>
                      <span className="font-mono font-semibold">₹{b.remaining.toLocaleString()} remaining</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center text-[#9CA3AF] text-xs py-8">
                  No monthly budget limits set yet. Click "Set Budget" to allocate category ceilings.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 rounded-3xl cream-card shadow-warm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-base text-[#111827]">Targeted Savings Milestones</h3>
                <p className="text-xs text-[#6B7280]">Goal progression &amp; projection</p>
              </div>
              <button
                onClick={() => setShowGoalModal(true)}
                className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] hover:bg-[#F4EFE6] text-emerald-800 border border-[#EAE3D2] text-xs font-bold flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Goal</span>
              </button>
            </div>

            <div className="space-y-4">
              {goals.length > 0 ? (
                goals.map((g) => {
                  const pct = g.target_amount > 0 ? Math.round((g.current_amount / g.target_amount) * 100) : 0;
                  return (
                    <div key={g.id} className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#111827]">{g.title}</span>
                        <div className="flex items-center space-x-2">
                          <span className="text-emerald-700 font-mono font-bold">{pct}%</span>
                          <button
                            onClick={() => handleDepositToGoal(g, 5000)}
                            className="px-2 py-0.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[10px] font-bold"
                            title="Add ₹5,000 toward this savings goal"
                          >
                            +₹5k
                          </button>
                          <button
                            onClick={() => handleDeleteGoal(g.id)}
                            className="p-1 rounded text-[#9CA3AF] hover:text-rose-600"
                            title="Delete Goal"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#EAE3D2] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${Math.min(pct, 100)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-[#6B7280] font-mono font-medium">
                        <span>Saved: ₹{g.current_amount.toLocaleString()}</span>
                        <span>Target: ₹{g.target_amount.toLocaleString()}</span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center text-[#9CA3AF] text-xs py-8">
                  No savings milestones configured yet. Click "Add Goal" to set a target.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Financial Records Table */}
      <div className="p-6 rounded-3xl cream-card shadow-warm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-base text-[#111827]">Financial Records Ledger</h3>
          <span className="text-xs text-[#6B7280] font-semibold">{records.length} total entries</span>
        </div>

        <div className="overflow-x-auto">
          {records.length > 0 ? (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EAE3D2] text-[#6B7280] uppercase text-[10px] font-mono">
                  <th className="pb-3 font-semibold">Type</th>
                  <th className="pb-3 font-semibold">Category</th>
                  <th className="pb-3 font-semibold">Description</th>
                  <th className="pb-3 font-semibold">Amount</th>
                  <th className="pb-3 font-semibold">Date</th>
                  <th className="pb-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4EFE6]">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-[#FAF7F2] transition-colors">
                    <td className="py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                          r.record_type === 'income'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-rose-100 text-rose-800 border border-rose-200'
                        }`}
                      >
                        {r.record_type.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 font-bold text-[#111827]">{r.category}</td>
                    <td className="py-3 text-[#4B5563]">{r.description || '—'}</td>
                    <td className="py-3 font-mono font-bold text-[#111827]">
                      {r.record_type === 'income' ? '+' : '-'}₹{r.amount.toLocaleString()}
                    </td>
                    <td className="py-3 text-[#6B7280] text-[11px] font-medium">
                      {new Date(r.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => handleDeleteRecord(r.id)}
                        className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-rose-600 hover:bg-rose-50 transition-all"
                        title="Delete Record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center text-[#9CA3AF] text-xs py-8">
              No transactions entered yet. Use the "Add Transaction Record" button above to record your first income or expense.
            </div>
          )}
        </div>
      </div>

      {/* Add Record Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white border border-[#EAE3D2] rounded-3xl shadow-warm-lg p-6 space-y-4">
            <h3 className="font-black text-lg text-[#111827]">Add Financial Record</h3>
            <form onSubmit={handleCreateRecord} className="space-y-4 text-xs">
              <div>
                <label className="block text-[#4B5563] font-semibold mb-1">Record Type</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRecordType('income')}
                    className={`p-2.5 rounded-xl border font-bold ${
                      recordType === 'income'
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                        : 'bg-[#FAF7F2] border-[#EAE3D2] text-[#6B7280]'
                    }`}
                  >
                    + Income
                  </button>
                  <button
                    type="button"
                    onClick={() => setRecordType('expense')}
                    className={`p-2.5 rounded-xl border font-bold ${
                      recordType === 'expense'
                        ? 'bg-rose-50 border-rose-400 text-rose-800'
                        : 'bg-[#FAF7F2] border-[#EAE3D2] text-[#6B7280]'
                    }`}
                  >
                    - Expense
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[#4B5563] font-semibold mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] focus:outline-none focus:border-emerald-500 font-medium"
                >
                  {categories.map((c, idx) => (
                    <option key={idx} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#4B5563] font-semibold mb-1">Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 4500"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] focus:outline-none focus:border-emerald-500 font-mono font-medium"
                />
              </div>

              <div>
                <label className="block text-[#4B5563] font-semibold mb-1">Description (Optional)</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Monthly grocery supplies"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] focus:outline-none focus:border-emerald-500 font-medium"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#6B7280] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#111827] hover:bg-black text-white font-bold"
                >
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Set Budget Modal */}
      {showBudgetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white border border-[#EAE3D2] rounded-3xl shadow-warm-lg p-6 space-y-4">
            <h3 className="font-black text-lg text-[#111827]">Set Category Monthly Budget</h3>
            <form onSubmit={handleCreateBudget} className="space-y-4 text-xs">
              <div>
                <label className="block text-[#4B5563] font-semibold mb-1">Expense Category</label>
                <select
                  value={budgetCat}
                  onChange={(e) => setBudgetCat(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-medium"
                >
                  {categories.filter(c => c !== 'Salary' && c !== 'Investment').map((c, idx) => (
                    <option key={idx} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#4B5563] font-semibold mb-1">Monthly Budget Limit (₹)</label>
                <input
                  type="number"
                  required
                  value={budgetLimit}
                  onChange={(e) => setBudgetLimit(e.target.value)}
                  placeholder="e.g. 15000"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-mono font-medium"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBudgetModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#6B7280] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#111827] hover:bg-black text-white font-bold"
                >
                  Save Budget
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Savings Goal Modal */}
      {showGoalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white border border-[#EAE3D2] rounded-3xl shadow-warm-lg p-6 space-y-4">
            <h3 className="font-black text-lg text-[#111827]">Create Targeted Savings Goal</h3>
            <form onSubmit={handleCreateGoal} className="space-y-4 text-xs">
              <div>
                <label className="block text-[#4B5563] font-semibold mb-1">Goal Title</label>
                <input
                  type="text"
                  required
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  placeholder="e.g. Emergency Reserve Fund"
                  className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B5563] font-semibold mb-1">Target Amount (₹)</label>
                  <input
                    type="number"
                    required
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                    placeholder="e.g. 200000"
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-mono font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[#4B5563] font-semibold mb-1">Initial Amount Saved (₹)</label>
                  <input
                    type="number"
                    value={goalCurrent}
                    onChange={(e) => setGoalCurrent(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-mono font-medium"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGoalModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#6B7280] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold"
                >
                  Create Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
