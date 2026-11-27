import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  FileText, Upload, CheckCircle2, AlertTriangle,
  Plus, Loader2, Sparkles
} from 'lucide-react';
import { api } from '../api/client';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/audioFeedback';

export default function LoanLensPage() {
  const { user, token } = useAuth();
  const { simplifiedMode } = useAccessibility();
  const [loans, setLoans] = useState([]);
  const [selectedLoan, setSelectedLoan] = useState(null);
  const [verifying, setVerifying] = useState(false);

  // New Application Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [applicantName, setApplicantName] = useState(user?.full_name || '');
  const [loanType, setLoanType] = useState('Personal Loan');
  const [requestedAmount, setRequestedAmount] = useState('');
  const [tenureMonths, setTenureMonths] = useState('');
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [existingEmis, setExistingEmis] = useState('');

  // File Upload
  const [uploadType, setUploadType] = useState('salary_slip');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const isReviewer = user?.role === 'reviewer' || user?.role === 'admin';

  const loadLoans = useCallback(async () => {
    if (!token) return;
    try {
      const data = await api.getLoanApplications();
      const list = data || [];
      setLoans(list);
      setSelectedLoan((prev) => {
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
        const data = await api.getLoanApplications();
        if (!active) return;
        const list = data || [];
        setLoans(list);
        setSelectedLoan((prev) => {
          if (!list.length) return null;
          if (!prev) return list[0];
          return list.find((l) => l.id === prev.id) || list[0];
        });
      } catch (err) {
        console.error(err);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [token]);

  const openCreateModal = () => {
    if (!applicantName && user?.full_name) {
      setApplicantName(user.full_name);
    }
    setShowCreateModal(true);
  };

  const handleCreateLoan = async (e) => {
    e.preventDefault();
    sound.click();
    try {
      const created = await api.createLoanApplication({
        applicant_name: applicantName,
        loan_type: loanType,
        requested_amount: parseFloat(requestedAmount) || 0,
        tenure_months: parseInt(tenureMonths, 10) || 12,
        declared_monthly_income: parseFloat(monthlyIncome) || 0,
        current_existing_emis: parseFloat(existingEmis) || 0
      });
      sound.success();
      setShowCreateModal(false);
      setApplicantName(user?.full_name || '');
      setRequestedAmount('');
      setTenureMonths('');
      setMonthlyIncome('');
      setExistingEmis('');
      await loadLoans();
      setSelectedLoan(created);
    } catch (err) {
      sound.error();
      alert('Error creating loan application: ' + err.message);
    }
  };

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    if (!selectedFile || !selectedLoan) return;
    sound.click();
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('document_type', uploadType);
      formData.append('file', selectedFile);

      await api.uploadLoanDocument(selectedLoan.id, formData);
      sound.success();
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      const updated = await api.getLoanApplication(selectedLoan.id);
      setSelectedLoan(updated);
      await loadLoans();
    } catch (err) {
      sound.error();
      alert('Upload error: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleTriggerAgentVerification = async () => {
    if (!selectedLoan) return;
    sound.agentStart();
    setVerifying(true);
    try {
      const verified = await api.verifyLoanApplication(selectedLoan.id);
      sound.success();
      setSelectedLoan(verified);
      await loadLoans();
    } catch (err) {
      sound.error();
      alert('Verification pipeline error: ' + err.message);
    } finally {
      setVerifying(false);
    }
  };

  const handleReviewerDecision = async (decisionStatus) => {
    if (!selectedLoan) return;
    sound.click();
    try {
      const updated = await api.updateLoanStatus(selectedLoan.id, {
        status: decisionStatus,
        reviewer_notes: `Underwriter decision marked as ${decisionStatus.toUpperCase()}.`
      });
      sound.success();
      setSelectedLoan(updated);
      await loadLoans();
    } catch (err) {
      sound.error();
      alert('Status update error: ' + err.message);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto bg-[#FAF7F2] text-[#111827]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-warm">
              <FileText className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#111827]">LoanLens AI Loan Processing</h1>
          </div>
          <p className="text-xs text-[#6B7280] mt-1">
            {simplifiedMode
              ? 'Upload your income documents. Our AI checks if you can afford the loan and helps human underwriters approve it.'
              : 'Multi-agent underwriting pipeline: PyMuPDF OCR extraction, PAN cross-verification, and DTI / FOIR capacity estimation.'}
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="px-4 py-2.5 rounded-xl bg-[#111827] hover:bg-black text-white font-bold text-xs flex items-center space-x-2 shadow-sm transition-all"
        >
          <Plus className="w-4 h-4 text-emerald-400" />
          <span>New Loan Application</span>
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Applications List */}
        <div className="space-y-3">
          <h3 className="font-bold text-xs text-[#6B7280] uppercase tracking-wider">Active Applications</h3>
          {loans.length === 0 ? (
            <div className="p-6 rounded-2xl cream-card text-center text-xs text-[#9CA3AF]">
              No loan applications yet. Click "New Loan Application" to start.
            </div>
          ) : (
            loans.map((app) => (
              <div
                key={app.id}
                onClick={() => setSelectedLoan(app)}
                className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                  selectedLoan?.id === app.id
                    ? 'bg-white border-[#111827] shadow-warm'
                    : 'cream-card hover:border-[#BEB195]'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-mono font-bold text-emerald-700">{app.application_number}</span>
                  <span className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                    app.status === 'verified'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : app.status === 'approved'
                      ? 'bg-blue-100 text-blue-800 border border-blue-200'
                      : app.status === 'rejected'
                      ? 'bg-rose-100 text-rose-800 border border-rose-200'
                      : 'bg-amber-100 text-amber-800 border border-amber-200'
                  }`}>
                    {app.status.toUpperCase()}
                  </span>
                </div>
                <p className="font-bold text-[#111827] text-sm">{app.applicant_name}</p>
                <div className="flex items-center justify-between mt-2 text-xs text-[#6B7280] font-mono">
                  <span className="font-bold text-[#111827]">₹{app.requested_amount.toLocaleString()}</span>
                  <span>Tier: {app.credit_risk_tier}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Detailed Application View */}
        {selectedLoan && (
          <div className="lg:col-span-2 space-y-6">
            <div className="p-6 rounded-3xl cream-card shadow-warm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EAE3D2] pb-4">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono font-bold text-base text-emerald-700">{selectedLoan.application_number}</span>
                    <span className="text-xs text-[#6B7280] font-semibold">({selectedLoan.loan_type})</span>
                  </div>
                  <h2 className="text-xl font-black text-[#111827] mt-1">{selectedLoan.applicant_name}</h2>
                </div>

                <button
                  onClick={handleTriggerAgentVerification}
                  disabled={verifying}
                  className="px-4 py-2.5 rounded-xl bg-[#111827] hover:bg-black text-white text-xs font-bold shadow-sm flex items-center space-x-2 disabled:opacity-50"
                >
                  {verifying ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                      <span>Coordinating Multi-Agent Pipeline...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      <span>Run Multi-Agent Verification</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] text-xs">
                  <span className="text-[#6B7280] block text-[10px] font-semibold">Requested Loan</span>
                  <span className="font-mono font-black text-[#111827] text-base">₹{selectedLoan.requested_amount.toLocaleString()}</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] text-xs">
                  <span className="text-[#6B7280] block text-[10px] font-semibold">Declared Income</span>
                  <span className="font-mono font-black text-emerald-700 text-base">₹{selectedLoan.declared_monthly_income.toLocaleString()}/mo</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] text-xs">
                  <span className="text-[#6B7280] block text-[10px] font-semibold">Verification Score</span>
                  <span className="font-mono font-black text-emerald-700 text-base">{selectedLoan.verification_score}/100</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] text-xs">
                  <span className="text-[#6B7280] block text-[10px] font-semibold">Credit Risk Tier</span>
                  <span className="font-mono font-black text-emerald-700 text-base">{selectedLoan.credit_risk_tier}</span>
                </div>
              </div>

              {selectedLoan.ai_summary && (
                <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] text-xs text-[#374151] leading-relaxed">
                  <span className="font-bold text-[#111827] block mb-1">AI Underwriting Synthesis:</span>
                  {selectedLoan.ai_summary}
                </div>
              )}
            </div>

            {/* Document Ingestion & PyMuPDF Upload Box */}
            <div className="p-6 rounded-3xl cream-card shadow-warm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-[#111827]">Document Extraction &amp; OCR Engine</h3>
                  <p className="text-xs text-[#6B7280]">PyMuPDF structured extraction from PDFs and images</p>
                </div>
                <span className="text-xs font-mono font-bold text-[#6B7280]">{selectedLoan.documents?.length || 0} Ingested</span>
              </div>

              <form onSubmit={handleUploadDocument} className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] flex flex-col sm:flex-row sm:items-center gap-3 text-xs">
                <select
                  value={uploadType}
                  onChange={(e) => setUploadType(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-white border border-[#EAE3D2] text-[#111827] font-medium"
                >
                  <option value="salary_slip">Salary Slip (Payslip PDF)</option>
                  <option value="tax_return_itr">Income Tax Return (ITR-V)</option>
                  <option value="bank_statement">Bank Account Statement</option>
                  <option value="id_proof">KYC / Identity Proof</option>
                </select>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.txt"
                  onChange={(e) => setSelectedFile(e.target.files[0] || null)}
                  className="text-xs text-[#6B7280] file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#111827] file:text-white hover:file:bg-black cursor-pointer"
                />

                <button
                  type="submit"
                  disabled={uploading || !selectedFile}
                  className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs disabled:opacity-50 flex items-center space-x-1.5 shadow-sm"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'Extracting...' : 'Upload & Extract'}</span>
                </button>
              </form>

              <div className="space-y-3">
                {(selectedLoan.documents || []).map((doc) => (
                  <div key={doc.id} className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <FileText className="w-4 h-4 text-emerald-600" />
                        <span className="font-bold text-[#111827]">{doc.filename}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white border border-[#EAE3D2] text-[#6B7280] uppercase font-bold">{doc.document_type}</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold text-emerald-700">OCR Confidence: {Math.round(doc.ocr_confidence * 100)}%</span>
                    </div>

                    {doc.extracted_fields && Object.keys(doc.extracted_fields).length > 0 && (
                      <div className="p-3 rounded-xl bg-white border border-[#EAE3D2] font-mono text-[11px] text-[#374151]">
                        <span className="text-[10px] font-bold text-emerald-800 block mb-1">PARSED FIELDS:</span>
                        <div className="grid grid-cols-2 gap-2">
                          {Object.entries(doc.extracted_fields).map(([k, v]) => (
                            <div key={k} className="truncate">
                              <span className="text-[#6B7280]">{k}: </span>
                              <span className="text-[#111827] font-bold">{String(v)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Verification Checklist */}
            <div className="p-6 rounded-3xl cream-card shadow-warm space-y-3">
              <h3 className="font-bold text-base text-[#111827]">Underwriting Verification Checklist</h3>
              <div className="space-y-2.5">
                {(selectedLoan.verification_results || []).map((vr) => (
                  <div
                    key={vr.id}
                    className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] flex items-start space-x-3 text-xs"
                  >
                    {vr.status === 'passed' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-bold text-[#111827]">{vr.check_name}</p>
                      <p className="text-[#6B7280] text-[11px] mt-0.5 leading-relaxed">{vr.details}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Human-in-the-Loop Reviewer Decision Bar */}
              <div className="mt-5 pt-4 border-t border-[#EAE3D2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-xs text-[#6B7280]">
                  {isReviewer
                    ? 'Human-in-the-Loop: Reviewer sign-off required for final sanctioning.'
                    : 'Human-in-the-Loop: Switch to "Reviewer View" in the top bar to sanction or reject applications.'}
                </span>
                {isReviewer && (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleReviewerDecision('rejected')}
                      className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200"
                    >
                      Reject Loan
                    </button>
                    <button
                      onClick={() => handleReviewerDecision('needs_review')}
                      className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold border border-amber-200"
                    >
                      Request Info
                    </button>
                    <button
                      onClick={() => handleReviewerDecision('approved')}
                      className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shadow-sm"
                    >
                      Sanction Loan
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* New Loan Application Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white border border-[#EAE3D2] rounded-3xl shadow-warm-lg p-6 space-y-4">
            <h3 className="font-black text-lg text-[#111827]">Create New Loan Application</h3>
            <form onSubmit={handleCreateLoan} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B5563] font-semibold mb-1">Applicant Name</label>
                  <input
                    type="text"
                    required
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder="Enter applicant full name"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[#4B5563] font-semibold mb-1">Loan Type</label>
                  <select
                    value={loanType}
                    onChange={(e) => setLoanType(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-medium"
                  >
                    <option>Personal Loan</option>
                    <option>Home Loan</option>
                    <option>Auto Loan</option>
                    <option>Education Loan</option>
                    <option>MSME Business Loan</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B5563] font-semibold mb-1">Requested Amount (₹)</label>
                  <input
                    type="number"
                    required
                    value={requestedAmount}
                    onChange={(e) => setRequestedAmount(e.target.value)}
                    placeholder="e.g. 500000"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-mono font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[#4B5563] font-semibold mb-1">Tenure (Months)</label>
                  <input
                    type="number"
                    required
                    value={tenureMonths}
                    onChange={(e) => setTenureMonths(e.target.value)}
                    placeholder="e.g. 36"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-mono font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B5563] font-semibold mb-1">Declared Monthly Income (₹)</label>
                  <input
                    type="number"
                    required
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(e.target.value)}
                    placeholder="e.g. 125000"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-mono font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[#4B5563] font-semibold mb-1">Existing Monthly EMIs (₹)</label>
                  <input
                    type="number"
                    value={existingEmis}
                    onChange={(e) => setExistingEmis(e.target.value)}
                    placeholder="e.g. 15000"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-mono font-medium"
                  />
                </div>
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
                  className="px-5 py-2 rounded-xl bg-[#111827] hover:bg-black text-white font-bold"
                >
                  Submit Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
