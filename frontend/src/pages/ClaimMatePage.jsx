import React, { useState, useEffect, useCallback } from 'react';
import {
  Umbrella, Plus, CheckCircle2, AlertTriangle
} from 'lucide-react';
import { api } from '../api/client';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/audioFeedback';

export default function ClaimMatePage() {
  const { token } = useAuth();
  const { simplifiedMode } = useAccessibility();
  const [policies, setPolicies] = useState([]);
  const [claims, setClaims] = useState([]);

  // New Claim Modal
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [selectedPolicyId, setSelectedPolicyId] = useState('');
  const [hospitalName, setHospitalName] = useState('');
  const [claimAmount, setClaimAmount] = useState('');
  const [incidentType, setIncidentType] = useState('');
  const [description, setDescription] = useState('');

  // New Policy Modal
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [policyNumber, setPolicyNumber] = useState('');
  const [policyName, setPolicyName] = useState('');
  const [insurer, setInsurer] = useState('');
  const [coverageAmount, setCoverageAmount] = useState('');
  const [annualPremium, setAnnualPremium] = useState('');
  const [copayPercentage, setCopayPercentage] = useState('');

  const loadData = useCallback(async () => {
    if (!token) return;
    try {
      const [pols, clms] = await Promise.all([
        api.getInsurancePolicies(),
        api.getInsuranceClaims()
      ]);
      const polList = pols || [];
      setPolicies(polList);
      setClaims(clms || []);
      setSelectedPolicyId((prev) => {
        if (prev && polList.some((p) => String(p.id) === String(prev))) return prev;
        return polList.length > 0 ? String(polList[0].id) : '';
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
        const [pols, clms] = await Promise.all([
          api.getInsurancePolicies(),
          api.getInsuranceClaims()
        ]);
        if (!active) return;
        const polList = pols || [];
        setPolicies(polList);
        setClaims(clms || []);
        setSelectedPolicyId((prev) => {
          if (prev && polList.some((p) => String(p.id) === String(prev))) return prev;
          return polList.length > 0 ? String(polList[0].id) : '';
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

  const handleOpenClaimModal = () => {
    if (policies.length === 0) {
      sound.warning();
      alert('Please add an insurance policy first before submitting a reimbursement claim.');
      setShowPolicyModal(true);
      return;
    }
    if (!selectedPolicyId && policies.length > 0) {
      setSelectedPolicyId(String(policies[0].id));
    }
    setShowClaimModal(true);
  };

  const handleSubmitClaim = async (e) => {
    e.preventDefault();
    if (!selectedPolicyId) return;
    sound.click();
    try {
      await api.submitInsuranceClaim({
        policy_id: parseInt(selectedPolicyId, 10),
        hospital_or_garage: hospitalName,
        incident_date: new Date().toISOString(),
        claim_amount: parseFloat(claimAmount) || 0,
        incident_type: incidentType,
        description
      });
      sound.success();
      setShowClaimModal(false);
      setHospitalName('');
      setClaimAmount('');
      setIncidentType('');
      setDescription('');
      await loadData();
    } catch (err) {
      sound.error();
      alert('Error submitting claim: ' + err.message);
    }
  };

  const handleCreatePolicy = async (e) => {
    e.preventDefault();
    sound.click();
    try {
      const created = await api.createInsurancePolicy({
        policy_number: policyNumber,
        policy_name: policyName,
        insurer,
        coverage_amount: parseFloat(coverageAmount) || 0,
        annual_premium: parseFloat(annualPremium) || 0,
        copay_percentage: parseFloat(copayPercentage) || 0.0,
        category: 'Health'
      });
      sound.success();
      setShowPolicyModal(false);
      setPolicyNumber('');
      setPolicyName('');
      setInsurer('');
      setCoverageAmount('');
      setAnnualPremium('');
      setCopayPercentage('');
      if (created?.id) setSelectedPolicyId(String(created.id));
      await loadData();
    } catch (err) {
      sound.error();
      alert('Error adding policy: ' + err.message);
    }
  };

  const handleToggleChecklistItem = async (claimId, item) => {
    sound.click();
    try {
      await api.updateClaimChecklist(claimId, {
        item: item.item,
        submitted: !item.submitted
      });
      sound.success();
      await loadData();
    } catch (err) {
      sound.error();
      alert('Could not update checklist item: ' + err.message);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto bg-[#FAF7F2] text-[#111827]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-warm">
              <Umbrella className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#111827]">ClaimMate AI Insurance Assistant</h1>
          </div>
          <p className="text-xs text-[#6B7280] mt-1">
            {simplifiedMode
              ? 'Review your insurance policies and file claims with our AI document checklist helper.'
              : 'Policy clause extraction, cashless eligibility verification, and dynamic missing document detection.'}
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setShowPolicyModal(true)}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#F4EFE6] text-[#111827] border border-[#EAE3D2] font-bold text-xs flex items-center space-x-2 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4 text-emerald-600" />
            <span>Add Policy</span>
          </button>

          <button
            onClick={handleOpenClaimModal}
            disabled={policies.length === 0}
            title={policies.length === 0 ? 'Add an insurance policy first' : 'Submit a new reimbursement claim'}
            className="px-4 py-2.5 rounded-xl bg-[#111827] hover:bg-black text-white font-bold text-xs flex items-center space-x-2 shadow-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4 text-emerald-300" />
            <span>Submit Reimbursement Claim</span>
          </button>
        </div>
      </div>

      {/* Policies Overview */}
      <div className="space-y-4">
        <h3 className="font-bold text-base text-[#111827]">Active Insurance Policies</h3>
        {policies.length === 0 ? (
          <div className="p-6 rounded-3xl cream-card text-center text-xs text-[#9CA3AF]">
            No insurance policies added yet. Click "Add Policy" above to register a policy before submitting a claim.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {policies.map((pol) => (
              <div key={pol.id} className="p-6 rounded-3xl cream-card shadow-warm space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-mono text-[10px] text-emerald-700 font-bold">{pol.policy_number}</span>
                    <h4 className="font-extrabold text-[#111827] text-base mt-0.5">{pol.policy_name}</h4>
                    <p className="text-xs text-[#6B7280] font-medium">{pol.insurer}</p>
                  </div>
                  <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold uppercase">
                    {pol.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] font-mono">
                  <div>
                    <span className="text-[#6B7280] block text-[10px] font-semibold">SUM INSURED</span>
                    <span className="font-black text-emerald-700 text-sm">₹{pol.coverage_amount.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-[#6B7280] block text-[10px] font-semibold">ANNUAL PREMIUM</span>
                    <span className="font-black text-[#111827] text-sm">₹{pol.annual_premium.toLocaleString()}/yr</span>
                  </div>
                </div>

                {pol.simplified_summary && (
                  <div className="text-xs text-[#374151] p-3 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2]">
                    <span className="font-bold text-[#111827] block mb-0.5">Plain-Language Summary:</span>
                    {pol.simplified_summary}
                  </div>
                )}

                <div className="text-[11px] space-y-1.5 pt-1">
                  <span className="font-bold text-[#6B7280] block text-[10px] uppercase">Key Inclusions:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(pol.inclusions || []).slice(0, 4).map((inc, i) => (
                      <span key={i} className="px-2.5 py-0.5 rounded-lg bg-white border border-[#EAE3D2] text-[#374151] text-[10px] font-medium">
                        ✓ {inc}
                      </span>
                    ))}
                  </div>
                </div>

                {pol.exclusions && pol.exclusions.length > 0 && (
                  <div className="text-[11px] space-y-1.5 pt-1">
                    <span className="font-bold text-[#6B7280] block text-[10px] uppercase">Key Exclusions:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {pol.exclusions.slice(0, 3).map((exc, i) => (
                        <span key={i} className="px-2.5 py-0.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[10px] font-medium">
                          ✕ {exc}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Claims Tracking & Dynamic Checklists */}
      <div className="p-6 rounded-3xl cream-card shadow-warm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base text-[#111827]">Submitted Claims &amp; Document Checklists</h3>
            <p className="text-xs text-[#6B7280]">Click any checklist item to mark pending paperwork as verified or pending</p>
          </div>
          <span className="text-xs font-mono font-bold text-[#6B7280]">{claims.length} Registered</span>
        </div>

        <div className="space-y-4">
          {claims.length === 0 ? (
            <div className="text-center text-[#9CA3AF] text-xs py-6">
              No claims filed yet.
            </div>
          ) : (
            claims.map((claim) => (
              <div key={claim.id} className="p-5 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EAE3D2] pb-3">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-bold text-emerald-700 text-xs">{claim.claim_reference}</span>
                      <span className="text-xs text-[#111827] font-bold">— {claim.hospital_or_garage}</span>
                    </div>
                    <p className="text-xs text-[#6B7280] mt-0.5">{claim.incident_type} • ₹{claim.claim_amount.toLocaleString()}</p>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                      {claim.admissibility_status}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-100 text-amber-800 border border-amber-200">
                      {claim.status.toUpperCase()}
                    </span>
                  </div>
                </div>

                {claim.ai_guidance_notes && (
                  <div className="p-3.5 rounded-xl bg-white border border-[#EAE3D2] text-xs text-[#374151]">
                    <span className="font-bold text-[#111827] block mb-1">ClaimMate Agent Observation:</span>
                    {claim.ai_guidance_notes}
                  </div>
                )}

                {claim.required_documents_checklist && (
                  <div className="space-y-2 pt-1">
                    <span className="text-xs font-bold text-[#111827] block">Required Adjudication Checklist (Click to Toggle):</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {claim.required_documents_checklist.map((chk, idx) => (
                        <button
                          type="button"
                          key={idx}
                          onClick={() => handleToggleChecklistItem(claim.id, chk)}
                          className={`p-2.5 rounded-xl border text-xs flex items-center justify-between text-left transition-all ${
                            chk.submitted
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100'
                              : 'bg-rose-50 border-rose-200 text-rose-900 hover:bg-rose-100'
                          }`}
                        >
                          <div className="flex items-center space-x-2 truncate">
                            {chk.submitted ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            ) : (
                              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                            )}
                            <span className="truncate font-semibold">{chk.item}</span>
                          </div>
                          <span className="text-[10px] font-mono font-bold shrink-0 ml-2">
                            {chk.submitted ? 'VERIFIED' : 'PENDING'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Add Policy Modal */}
      {showPolicyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white border border-[#EAE3D2] rounded-3xl shadow-warm-lg p-6 space-y-4">
            <h3 className="font-black text-lg text-[#111827]">Add Insurance Policy</h3>
            <form onSubmit={handleCreatePolicy} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B5563] font-semibold mb-1">Policy Number</label>
                  <input
                    type="text"
                    required
                    value={policyNumber}
                    onChange={(e) => setPolicyNumber(e.target.value)}
                    placeholder="e.g. POL-HDFC-992819"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-mono font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[#4B5563] font-semibold mb-1">Policy Name</label>
                  <input
                    type="text"
                    required
                    value={policyName}
                    onChange={(e) => setPolicyName(e.target.value)}
                    placeholder="e.g. Comprehensive Health Shield"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B5563] font-semibold mb-1">Insurer Name</label>
                  <input
                    type="text"
                    required
                    value={insurer}
                    onChange={(e) => setInsurer(e.target.value)}
                    placeholder="e.g. HDFC ERGO General Insurance"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[#4B5563] font-semibold mb-1">Sum Insured (₹)</label>
                  <input
                    type="number"
                    required
                    value={coverageAmount}
                    onChange={(e) => setCoverageAmount(e.target.value)}
                    placeholder="e.g. 1000000"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-mono font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B5563] font-semibold mb-1">Annual Premium (₹)</label>
                  <input
                    type="number"
                    required
                    value={annualPremium}
                    onChange={(e) => setAnnualPremium(e.target.value)}
                    placeholder="e.g. 24000"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-mono font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[#4B5563] font-semibold mb-1">Copay Percentage (%)</label>
                  <input
                    type="number"
                    value={copayPercentage}
                    onChange={(e) => setCopayPercentage(e.target.value)}
                    placeholder="e.g. 10"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-mono font-medium"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPolicyModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#6B7280] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#111827] hover:bg-black text-white font-bold"
                >
                  Save Policy
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Submit Claim Modal */}
      {showClaimModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white border border-[#EAE3D2] rounded-3xl shadow-warm-lg p-6 space-y-4">
            <h3 className="font-black text-lg text-[#111827]">File Insurance Claim</h3>
            <form onSubmit={handleSubmitClaim} className="space-y-4 text-xs">
              <div>
                <label className="block text-[#4B5563] font-semibold mb-1">Policy</label>
                <select
                  value={selectedPolicyId}
                  onChange={(e) => setSelectedPolicyId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-medium"
                >
                  {policies.map((p) => (
                    <option key={p.id} value={p.id}>{p.policy_name} ({p.policy_number})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B5563] font-semibold mb-1">Hospital or Network Center</label>
                  <input
                    type="text"
                    required
                    value={hospitalName}
                    onChange={(e) => setHospitalName(e.target.value)}
                    placeholder="e.g. Apollo Hospitals, Mumbai"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[#4B5563] font-semibold mb-1">Estimated Claim Amount (₹)</label>
                  <input
                    type="number"
                    required
                    value={claimAmount}
                    onChange={(e) => setClaimAmount(e.target.value)}
                    placeholder="e.g. 45000"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-mono font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#4B5563] font-semibold mb-1">Incident / Diagnosis Type</label>
                <input
                  type="text"
                  required
                  value={incidentType}
                  onChange={(e) => setIncidentType(e.target.value)}
                  placeholder="e.g. Laparoscopic Surgery"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-medium"
                />
              </div>

              <div>
                <label className="block text-[#4B5563] font-semibold mb-1">Clinical Treatment Description</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Emergency procedure details, discharge summary notes..."
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] font-medium"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowClaimModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#6B7280] font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold"
                >
                  Submit &amp; Generate Checklist
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
