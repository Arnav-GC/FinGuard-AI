import { handleStandaloneFallback } from './standaloneFallback';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('finguard_token');
  const headers = {
    ...options.headers,
  };

  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Handle FormData vs JSON
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const config = {
    ...options,
    headers,
  };

  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, config);
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      const error = new Error(errData.detail || `Request failed with status ${response.status}`);
      error.status = response.status;
      error.data = errData;
      throw error;
    }
    return await response.json();
  } catch (err) {
    // Only fall back to standalone browser engine on true network/unreachable errors (e.g. static GitHub Pages host)
    if (err instanceof TypeError || (err.message && err.message.toLowerCase().includes('failed to fetch'))) {
      return handleStandaloneFallback(endpoint, options);
    }
    console.error(`API Error on ${endpoint}:`, err);
    throw err;
  }
}

export const api = {
  // System Health & AI Mode
  getHealth: () => apiRequest('/health'),

  // Auth
  login: (credentials) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (userData) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),
  getMe: () => apiRequest('/auth/me'),
  updatePreferences: (prefs) => apiRequest('/auth/preferences', { method: 'PATCH', body: JSON.stringify(prefs) }),

  // FinPilot
  getFinancialRecords: () => apiRequest('/finance/records'),
  createFinancialRecord: (record) => apiRequest('/finance/records', { method: 'POST', body: JSON.stringify(record) }),
  deleteFinancialRecord: (id) => apiRequest(`/finance/records/${id}`, { method: 'DELETE' }),
  getBudgets: () => apiRequest('/finance/budgets'),
  createBudget: (budget) => apiRequest('/finance/budgets', { method: 'POST', body: JSON.stringify(budget) }),
  deleteBudget: (id) => apiRequest(`/finance/budgets/${id}`, { method: 'DELETE' }),
  getSavingsGoals: () => apiRequest('/finance/goals'),
  createSavingsGoal: (goal) => apiRequest('/finance/goals', { method: 'POST', body: JSON.stringify(goal) }),
  updateSavingsGoal: (id, goal) => apiRequest(`/finance/goals/${id}`, { method: 'PATCH', body: JSON.stringify(goal) }),
  deleteSavingsGoal: (id) => apiRequest(`/finance/goals/${id}`, { method: 'DELETE' }),
  getFinanceAnalytics: () => apiRequest('/finance/analytics'),
  downloadExcelReport: async () => {
    const token = localStorage.getItem('finguard_token');
    try {
      const resp = await fetch(`${BASE_URL}/finance/export-excel`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!resp.ok) throw new Error(`Export failed (${resp.status})`);
      const blob = await resp.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'FinGuard_Financial_Report.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      // Static fallback: export localStorage records as CSV
      const recs = await api.getFinancialRecords();
      const rows = [
        ['ID', 'Type', 'Category', 'Amount', 'Description', 'Date'],
        ...(recs || []).map((r) => [r.id, r.record_type, r.category, r.amount, `"${(r.description || '').replace(/"/g, '""')}"`, r.date]),
      ];
      const csv = rows.map((r) => r.join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'FinGuard_Financial_Report.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    }
  },

  // FraudShield
  getTransactions: (status) => apiRequest(`/fraud/transactions${status ? `?status_filter=${status}` : ''}`),
  createTransaction: (tx) => apiRequest('/fraud/transactions', { method: 'POST', body: JSON.stringify(tx) }),
  getFraudAlerts: () => apiRequest('/fraud/alerts'),
  resolveFraudAlert: (id, resolution) => apiRequest(`/fraud/alerts/${id}/resolve`, { method: 'PATCH', body: JSON.stringify(resolution) }),
  simulateFraud: () => apiRequest('/fraud/simulate', { method: 'POST' }),

  // LoanLens
  getLoanApplications: () => apiRequest('/loans'),
  getLoanApplication: (id) => apiRequest(`/loans/${id}`),
  createLoanApplication: (appData) => apiRequest('/loans', { method: 'POST', body: JSON.stringify(appData) }),
  uploadLoanDocument: (id, formData) => apiRequest(`/loans/${id}/upload`, { method: 'POST', body: formData }),
  verifyLoanApplication: (id) => apiRequest(`/loans/${id}/verify`, { method: 'POST' }),
  updateLoanStatus: (id, statusData) => apiRequest(`/loans/${id}/status`, { method: 'PATCH', body: JSON.stringify(statusData) }),

  // ClaimMate
  getInsurancePolicies: () => apiRequest('/insurance/policies'),
  createInsurancePolicy: (policy) => apiRequest('/insurance/policies', { method: 'POST', body: JSON.stringify(policy) }),
  getInsuranceClaims: () => apiRequest('/insurance/claims'),
  submitInsuranceClaim: (claim) => apiRequest('/insurance/claims', { method: 'POST', body: JSON.stringify(claim) }),
  updateClaimChecklist: (id, itemData) => apiRequest(`/insurance/claims/${id}/checklist`, { method: 'PATCH', body: JSON.stringify(itemData) }),
  updateClaimStatus: (id, statusData) => apiRequest(`/insurance/claims/${id}/status`, { method: 'PATCH', body: JSON.stringify(statusData) }),

  // Central Agents
  chatWithOrchestrator: (query) => apiRequest('/agents/chat', { method: 'POST', body: JSON.stringify(query) }),
  getAgentLogs: (workflowId) => apiRequest(`/agents/logs${workflowId ? `?workflow_id=${workflowId}` : ''}`),
  getRegisteredTools: () => apiRequest('/agents/tools'),
  getNotifications: () => apiRequest('/agents/notifications'),
  markNotificationRead: (id) => apiRequest(`/agents/notifications/${id}/read`, { method: 'PATCH' }),

  // OmniAccess
  simplifyText: (text, grade = 'plain_english') => apiRequest('/accessibility/simplify', { method: 'POST', body: JSON.stringify({ text, target_grade: grade }) }),

  // Demo & Reset
  resetToZero: () => apiRequest('/demo/reset-to-zero', { method: 'POST' }),
  seedDemoData: () => apiRequest('/demo/seed', { method: 'POST' }),
  runGuidedStep: (stepId) => apiRequest(`/demo/guided-step?step_id=${stepId}`, { method: 'POST' }),
};
