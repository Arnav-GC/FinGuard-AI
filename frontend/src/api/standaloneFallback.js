// Standalone Browser Engine Fallback for static deployments (e.g., GitHub Pages)
// Used ONLY when the remote FastAPI backend is unreachable (network / mixed-content error).
// Starts all user metrics at 0 and dynamically computes everything from user inputs.

const DB_KEY = 'finguard_standalone_db_v1';

function loadDB() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore corrupted storage
  }
  const initial = {
    users: [
      {
        id: 1,
        email: 'demo@finguard.ai',
        password: 'finguard2026',
        full_name: 'Arnav Sharma',
        role: 'user',
        preferences: {
          theme: 'light',
          high_contrast: false,
          font_scale: 'normal',
          dyslexia_font: false,
          simplified_mode: false,
          voice_navigation: true,
          tts_enabled: true,
        },
      },
      {
        id: 2,
        email: 'underwriter@finguard.ai',
        password: 'finguard2026',
        full_name: 'Priya Varma (Chief Underwriter)',
        role: 'reviewer',
        preferences: {
          theme: 'light',
          high_contrast: false,
          font_scale: 'normal',
          dyslexia_font: false,
          simplified_mode: false,
          voice_navigation: true,
          tts_enabled: true,
        },
      },
    ],
    records: [],
    budgets: [],
    goals: [],
    transactions: [],
    alerts: [],
    loans: [],
    policies: [],
    claims: [],
    logs: [],
    notifications: [],
    nextId: 100,
  };
  saveDB(initial);
  return initial;
}

function saveDB(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors
  }
}

function getAuthUser(db) {
  const token = localStorage.getItem('finguard_token') || '';
  if (token.startsWith('standalone-user-')) {
    const uid = parseInt(token.replace('standalone-user-', ''), 10);
    const found = db.users.find((u) => u.id === uid);
    if (found) return found;
  }
  return db.users[0];
}

function sanitizeUser(u) {
  const { password, ...rest } = u;
  return rest;
}

export function handleStandaloneFallback(endpoint, options = {}) {
  const db = loadDB();
  const method = (options.method || 'GET').toUpperCase();
  let body = {};
  if (options.body && typeof options.body === 'string') {
    try {
      body = JSON.parse(options.body);
    } catch {
      body = {};
    }
  }

  const cleanPath = endpoint.split('?')[0];
  const currentUser = getAuthUser(db);

  // Health
  if (cleanPath === '/health') {
    return {
      status: 'healthy',
      mock_ai_mode: true,
      gemini_configured: false,
      ai_provider: 'standalone_browser_engine',
      gemini_model: null,
      database: 'browser_localstorage',
    };
  }

  // Auth
  if (cleanPath === '/auth/register' && method === 'POST') {
    const email = (body.email || '').trim().toLowerCase();
    if (!email || !body.password) {
      throw new Error('Email and password are required');
    }
    const existing = db.users.find((u) => u.email.toLowerCase() === email);
    if (existing) {
      throw new Error('User with this email already exists');
    }
    const newUser = {
      id: db.nextId++,
      email,
      password: body.password,
      full_name: body.full_name || email.split('@')[0],
      role: body.role || 'user',
      preferences: {
        theme: 'light',
        high_contrast: false,
        font_scale: 'normal',
        dyslexia_font: false,
        simplified_mode: false,
        voice_navigation: true,
        tts_enabled: true,
      },
    };
    db.users.push(newUser);
    saveDB(db);
    return {
      access_token: `standalone-user-${newUser.id}`,
      token_type: 'bearer',
      user: sanitizeUser(newUser),
    };
  }

  if (cleanPath === '/auth/login' && method === 'POST') {
    const email = (body.email || '').trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === email && u.password === body.password);
    if (!user) {
      throw new Error('Incorrect email or password');
    }
    if (!Array.isArray(db.signInLogs)) db.signInLogs = [];
    const prior = db.signInLogs.filter((l) => l.email === email).length;
    const count = prior + 1;
    db.signInLogs.push({
      user_id: user.id,
      full_name: user.full_name,
      email,
      role: user.role,
      sign_in_count: count,
      session_type: count > 1 ? 'Returning Sign-In' : 'First Sign-In',
      signed_in_at: new Date().toISOString(),
    });
    saveDB(db);
    return {
      access_token: `standalone-user-${user.id}`,
      token_type: 'bearer',
      user: sanitizeUser(user),
    };
  }

  if (cleanPath === '/auth/me') {
    return sanitizeUser(currentUser);
  }

  if (cleanPath === '/auth/preferences' && method === 'PATCH') {
    currentUser.preferences = { ...currentUser.preferences, ...body };
    saveDB(db);
    return currentUser.preferences;
  }

  // FinPilot
  if (cleanPath === '/finance/records') {
    if (method === 'GET') {
      return db.records.filter((r) => r.user_id === currentUser.id).sort((a, b) => new Date(b.date) - new Date(a.date));
    }
    if (method === 'POST') {
      const rec = {
        id: db.nextId++,
        user_id: currentUser.id,
        record_type: body.record_type || 'expense',
        category: body.category || 'General',
        amount: parseFloat(body.amount) || 0,
        description: body.description || '',
        date: body.date || new Date().toISOString(),
        is_recurring: Boolean(body.is_recurring),
      };
      db.records.push(rec);
      saveDB(db);
      return rec;
    }
  }

  if (cleanPath.startsWith('/finance/records/') && method === 'DELETE') {
    const id = parseInt(cleanPath.split('/').pop(), 10);
    db.records = db.records.filter((r) => !(r.id === id && r.user_id === currentUser.id));
    saveDB(db);
    return { status: 'success' };
  }

  if (cleanPath === '/finance/budgets') {
    if (method === 'GET') return db.budgets.filter((b) => b.user_id === currentUser.id);
    if (method === 'POST') {
      const b = {
        id: db.nextId++,
        user_id: currentUser.id,
        category: body.category || 'General',
        monthly_limit: parseFloat(body.monthly_limit) || 0,
        month: body.month || new Date().toISOString().slice(0, 7),
        alert_threshold_percent: body.alert_threshold_percent || 80,
      };
      db.budgets.push(b);
      saveDB(db);
      return b;
    }
  }

  if (cleanPath === '/finance/goals') {
    if (method === 'GET') return db.goals.filter((g) => g.user_id === currentUser.id);
    if (method === 'POST') {
      const g = {
        id: db.nextId++,
        user_id: currentUser.id,
        title: body.title || 'Savings Goal',
        target_amount: parseFloat(body.target_amount) || 0,
        current_amount: parseFloat(body.current_amount) || 0,
        category: body.category || 'General',
        status: 'in_progress',
      };
      db.goals.push(g);
      saveDB(db);
      return g;
    }
  }

  if (cleanPath === '/finance/analytics') {
    const recs = db.records.filter((r) => r.user_id === currentUser.id);
    const budgets = db.budgets.filter((b) => b.user_id === currentUser.id);
    let totalIncome = 0;
    let totalExpense = 0;
    const catMap = {};
    const trendMap = {};

    recs.forEach((r) => {
      const amt = parseFloat(r.amount) || 0;
      const monthKey = new Date(r.date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      if (!trendMap[monthKey]) trendMap[monthKey] = { month: monthKey, income: 0, expense: 0, savings: 0 };
      if (r.record_type === 'income') {
        totalIncome += amt;
        trendMap[monthKey].income += amt;
      } else {
        totalExpense += amt;
        catMap[r.category] = (catMap[r.category] || 0) + amt;
        trendMap[monthKey].expense += amt;
      }
      trendMap[monthKey].savings = trendMap[monthKey].income - trendMap[monthKey].expense;
    });

    const netSavings = totalIncome - totalExpense;
    const savingsRate = totalIncome > 0 ? Math.round((netSavings / totalIncome) * 1000) / 10 : 0;
    const categoryBreakdown = Object.entries(catMap)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({
        name,
        value,
        percentage: totalExpense > 0 ? Math.round((value / totalExpense) * 1000) / 10 : 0,
      }));

    const budgetUtilization = budgets.map((b) => {
      const spent = catMap[b.category] || 0;
      const pct = b.monthly_limit > 0 ? Math.round((spent / b.monthly_limit) * 1000) / 10 : 0;
      return {
        category: b.category,
        limit: b.monthly_limit,
        spent,
        percentage: pct,
        status: pct >= 100 ? 'exceeded' : pct >= (b.alert_threshold_percent || 80) ? 'warning' : 'safe',
        remaining: Math.max(b.monthly_limit - spent, 0),
      };
    });

    const insights = [];
    if (totalIncome === 0 && totalExpense === 0) {
      insights.push('Welcome to FinPilot! Add your first income or expense transaction to generate live AI cash flow audits.');
    } else if (savingsRate >= 25) {
      insights.push(`Excellent financial discipline: Your savings rate is ${savingsRate}%, well above the 20% benchmark.`);
    } else if (savingsRate > 0) {
      insights.push(`Moderate savings rate of ${savingsRate}%. Consider optimizing discretionary expenses to reach 20%.`);
    } else {
      insights.push('Caution: Current recorded expenses meet or exceed current recorded income.');
    }

    return {
      total_income: totalIncome,
      total_expense: totalExpense,
      net_savings: netSavings,
      savings_rate: savingsRate,
      monthly_spending_trend: Object.values(trendMap),
      category_breakdown: categoryBreakdown,
      budget_utilization: budgetUtilization,
      ai_insights: insights,
    };
  }

  // FraudShield
  if (cleanPath === '/fraud/transactions') {
    if (method === 'GET') {
      return db.transactions.filter((t) => t.user_id === currentUser.id).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    }
    if (method === 'POST') {
      const amt = parseFloat(body.amount) || 0;
      const loc = (body.location || '').toLowerCase();
      const cat = (body.category || '').toLowerCase();
      const factors = [];
      let risk = 10;

      if (amt >= 50000) {
        risk += 45;
        factors.push(`High value transaction spike (₹${amt.toLocaleString('en-IN')})`);
      }
      if (cat.includes('crypto') || cat.includes('forex')) {
        risk += 25;
        factors.push('High-risk merchant category: Crypto/Forex');
      }
      if (loc && !loc.includes('india') && !loc.includes('mumbai') && !loc.includes('delhi')) {
        risk += 30;
        factors.push(`Cross-border geolocation anomaly (${body.location})`);
      }

      const status = risk >= 75 ? 'blocked' : risk >= 45 ? 'flagged' : 'cleared';
      const tx = {
        id: db.nextId++,
        user_id: currentUser.id,
        merchant: body.merchant || 'Merchant',
        amount: amt,
        category: body.category || 'Retail',
        location: body.location || 'India',
        timestamp: new Date().toISOString(),
        status,
        risk_score: Math.min(risk, 99),
        flag_reasons: factors,
      };
      db.transactions.push(tx);

      if (status === 'blocked' || status === 'flagged') {
        db.alerts.push({
          id: db.nextId++,
          user_id: currentUser.id,
          transaction_id: tx.id,
          transaction: tx,
          severity: status === 'blocked' ? 'critical' : 'high',
          status: 'pending_review',
          anomaly_reasons: factors,
          created_at: new Date().toISOString(),
        });
      }
      saveDB(db);
      return tx;
    }
  }

  if (cleanPath === '/fraud/simulate' && method === 'POST') {
    const tx = {
      id: db.nextId++,
      user_id: currentUser.id,
      merchant: 'Lagos Crypto Exchange',
      amount: 145000,
      category: 'Crypto/Forex',
      location: 'Lagos, Nigeria',
      timestamp: new Date().toISOString(),
      status: 'blocked',
      risk_score: 94.5,
      flag_reasons: ['Cross-border geo-velocity jump', 'High amount spike (₹1,45,000)', 'Crypto/Forex high-risk merchant'],
    };
    db.transactions.push(tx);
    db.alerts.push({
      id: db.nextId++,
      user_id: currentUser.id,
      transaction_id: tx.id,
      transaction: tx,
      severity: 'critical',
      status: 'pending_review',
      anomaly_reasons: tx.flag_reasons,
      created_at: new Date().toISOString(),
    });
    saveDB(db);
    return tx;
  }

  if (cleanPath === '/fraud/alerts') {
    return db.alerts.filter((a) => a.user_id === currentUser.id);
  }

  if (cleanPath.startsWith('/fraud/alerts/') && cleanPath.endsWith('/resolve') && method === 'PATCH') {
    const id = parseInt(cleanPath.split('/')[3], 10);
    const alert = db.alerts.find((a) => a.id === id);
    if (alert) {
      alert.status = body.status || 'resolved';
      alert.reviewer_notes = body.reviewer_notes || '';
      saveDB(db);
    }
    return alert || { status: 'resolved' };
  }

  // LoanLens
  if (cleanPath === '/loans') {
    if (method === 'GET') {
      if (currentUser.role === 'reviewer' || currentUser.role === 'admin') return db.loans;
      return db.loans.filter((l) => l.user_id === currentUser.id);
    }
    if (method === 'POST') {
      const reqAmt = parseFloat(body.requested_amount) || 0;
      const tenure = parseInt(body.tenure_months, 10) || 12;
      const income = parseFloat(body.declared_monthly_income) || 0;
      const existingEmi = parseFloat(body.current_existing_emis) || 0;
      const estEmi = tenure > 0 ? reqAmt / tenure : 0;
      const foir = income > 0 ? Math.round(((existingEmi + estEmi) / income) * 1000) / 10 : 0;

      const loan = {
        id: db.nextId++,
        user_id: currentUser.id,
        application_number: `LN-2026-${Math.floor(100000 + Math.random() * 900000)}`,
        applicant_name: body.applicant_name || currentUser.full_name,
        loan_type: body.loan_type || 'Personal Loan',
        requested_amount: reqAmt,
        tenure_months: tenure,
        declared_monthly_income: income,
        current_existing_emis: existingEmi,
        status: 'submitted',
        calculated_foir: foir,
        verification_score: foir <= 50 ? 90 : 60,
        credit_risk_tier: foir <= 45 ? 'Low' : foir <= 60 ? 'Moderate' : 'High',
        documents: [],
        verification_results: [],
        created_at: new Date().toISOString(),
      };
      db.loans.push(loan);
      saveDB(db);
      return loan;
    }
  }

  if (cleanPath.match(/^\/loans\/\d+$/) && method === 'GET') {
    const id = parseInt(cleanPath.split('/').pop(), 10);
    return db.loans.find((l) => l.id === id) || null;
  }

  if (cleanPath.match(/^\/loans\/\d+\/verify$/) && method === 'POST') {
    const id = parseInt(cleanPath.split('/')[2], 10);
    const loan = db.loans.find((l) => l.id === id);
    if (loan) {
      const foirOk = (loan.calculated_foir || 0) <= 50;
      loan.status = 'verified';
      loan.verification_results = [
        {
          id: db.nextId++,
          check_name: 'FOIR Debt-to-Income Audit',
          status: foirOk ? 'passed' : 'warning',
          details: `Calculated FOIR is ${loan.calculated_foir}% (statutory threshold: 50%).`,
        },
        {
          id: db.nextId++,
          check_name: 'Income & Eligibility Validation',
          status: loan.declared_monthly_income > 0 ? 'passed' : 'warning',
          details: `Declared monthly income ₹${(loan.declared_monthly_income || 0).toLocaleString('en-IN')} audited.`,
        },
      ];
      loan.ai_summary = `Applicant FOIR is ${loan.calculated_foir}%. Risk tier assessed as ${loan.credit_risk_tier}.`;
      saveDB(db);
    }
    return loan;
  }

  if (cleanPath.match(/^\/loans\/\d+\/status$/) && method === 'PATCH') {
    const id = parseInt(cleanPath.split('/')[2], 10);
    const loan = db.loans.find((l) => l.id === id);
    if (loan) {
      loan.status = body.status || loan.status;
      loan.reviewer_notes = body.reviewer_notes || '';
      saveDB(db);
    }
    return loan;
  }

  // ClaimMate
  if (cleanPath === '/insurance/policies') {
    if (method === 'GET') return db.policies.filter((p) => p.user_id === currentUser.id);
    if (method === 'POST') {
      const pol = {
        id: db.nextId++,
        user_id: currentUser.id,
        policy_number: body.policy_number || `POL-${Math.floor(100000 + Math.random() * 900000)}`,
        policy_name: body.policy_name || 'Health Shield',
        insurer: body.insurer || 'General Insurance',
        coverage_amount: parseFloat(body.coverage_amount) || 0,
        annual_premium: parseFloat(body.annual_premium) || 0,
        copay_percentage: parseFloat(body.copay_percentage) || 0,
        status: 'active',
      };
      db.policies.push(pol);
      saveDB(db);
      return pol;
    }
  }

  if (cleanPath === '/insurance/claims') {
    if (method === 'GET') return db.claims.filter((c) => c.user_id === currentUser.id);
    if (method === 'POST') {
      const pol = db.policies.find((p) => p.id === parseInt(body.policy_id, 10));
      const amt = parseFloat(body.claim_amount) || 0;
      const copayPct = pol ? pol.copay_percentage || 0 : 0;
      const copay = Math.round((amt * copayPct) / 100);
      const claim = {
        id: db.nextId++,
        user_id: currentUser.id,
        policy_id: parseInt(body.policy_id, 10),
        claim_number: `CLM-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        hospital_or_garage: body.hospital_or_garage || 'Hospital',
        claim_amount: amt,
        copay_deduction: copay,
        admissible_amount: Math.max(amt - copay, 0),
        incident_type: body.incident_type || 'Hospitalization',
        status: 'under_review',
        missing_documents: ['Itemized Hospital Bill', 'Signed Discharge Summary'],
        cashless_approved: true,
        created_at: new Date().toISOString(),
      };
      db.claims.push(claim);
      saveDB(db);
      return claim;
    }
  }

  // Central Orchestrator Chat
  if (cleanPath === '/agents/chat' && method === 'POST') {
    const prompt = (body.prompt || '').toLowerCase();
    const recs = db.records.filter((r) => r.user_id === currentUser.id);
    const txs = db.transactions.filter((t) => t.user_id === currentUser.id);
    const loans = db.loans.filter((l) => l.user_id === currentUser.id);

    let summary = '';
    let primary = 'Central Orchestrator Agent';
    let tools = ['route_intent'];

    if (prompt.includes('fraud') || prompt.includes('block') || prompt.includes('transaction')) {
      primary = 'Fraud Detection Agent';
      tools.push('scan_transaction_fraud');
      const flagged = txs.filter((t) => t.status === 'blocked' || t.status === 'flagged');
      summary = flagged.length > 0
        ? `Found ${flagged.length} flagged/blocked transaction(s) out of ${txs.length} scanned. Latest: ${flagged[0].merchant} (₹${flagged[0].amount.toLocaleString('en-IN')}) with risk score ${flagged[0].risk_score}/100.`
        : `Scanned ${txs.length} transaction(s) on file. Fraud detection monitors high-value spikes, unusual merchant categories (Crypto/Forex), and cross-border geo-velocity jumps.`;
    } else if (prompt.includes('loan') || prompt.includes('foir') || prompt.includes('verify')) {
      primary = 'Loan Verification Agent';
      tools.push('verify_loan_application');
      summary = loans.length > 0
        ? `Latest loan (${loans[loans.length - 1].application_number}): Requested ₹${loans[loans.length - 1].requested_amount.toLocaleString('en-IN')}, FOIR ${loans[loans.length - 1].calculated_foir}%, Risk Tier: ${loans[loans.length - 1].credit_risk_tier}.`
        : 'No loan applications submitted yet. Submit an application in LoanLens to run FOIR and eligibility underwriting.';
    } else if (prompt.includes('spend') || prompt.includes('budget') || prompt.includes('saving') || prompt.includes('income')) {
      primary = 'Personal Finance Agent';
      tools.push('audit_personal_finances');
      const inc = recs.filter((r) => r.record_type === 'income').reduce((s, r) => s + r.amount, 0);
      const exp = recs.filter((r) => r.record_type === 'expense').reduce((s, r) => s + r.amount, 0);
      summary = `Based on your ${recs.length} recorded entries: Total Inflow is ₹${inc.toLocaleString('en-IN')}, Total Outflow is ₹${exp.toLocaleString('en-IN')}, and Net Savings is ₹${(inc - exp).toLocaleString('en-IN')}.`;
    } else {
      summary = `FinGuard AI Orchestrator is active for ${currentUser.full_name}. You currently have ${recs.length} financial records, ${txs.length} scanned transactions, and ${loans.length} loan applications. Ask me to audit spending, inspect fraud risks, verify loans, or explain insurance clauses.`;
    }

    tools.push('simplify_financial_text');
    return {
      workflow_id: `wf-local-${Date.now()}`,
      orchestrator_summary: summary,
      primary_agent: primary,
      participating_agents: ['Central Orchestrator Agent', primary, 'Accessibility Agent'],
      tools_executed: tools,
      plain_language_explanation: summary,
      ai_mode: 'mock',
      ai_provider: 'standalone_browser_engine',
      ai_notice: 'Running in standalone browser mode (local FastAPI backend not reachable from this origin).',
      logs: [],
    };
  }

  if (cleanPath === '/agents/logs') return db.logs;
  if (cleanPath === '/agents/notifications') return db.notifications;
  if (cleanPath === '/agents/tools') {
    return ['audit_personal_finances', 'scan_transaction_fraud', 'verify_loan_application', 'analyze_insurance_claim', 'simplify_financial_text'];
  }

  if (cleanPath === '/demo/reset-to-zero' || cleanPath === '/demo/seed') {
    db.records = [];
    db.budgets = [];
    db.goals = [];
    db.transactions = [];
    db.alerts = [];
    db.loans = [];
    db.policies = [];
    db.claims = [];
    db.logs = [];
    db.notifications = [];
    saveDB(db);
    return { status: 'success', message: 'All records reset to 0.' };
  }

  return {};
}
