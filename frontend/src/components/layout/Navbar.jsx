import React, { useState, useEffect } from 'react';
import {
  ShieldAlert, Sparkles, Bell, Mic, MicOff, RefreshCw
} from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import { sound } from '../../utils/audioFeedback';

export default function Navbar({ activePage, setActivePage, onStartGuidedTour }) {
  const { user, token, aiStatus, loginAsDemo, logout } = useAuth();
  const { isListening, toggleListening, transcript } = useAccessibility();
  const [notifications, setNotifications] = useState([]);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;
    async function fetchNotifs() {
      try {
        const notifs = await api.getNotifications();
        if (active) setNotifications(notifs || []);
      } catch {
        // Ignore transient polling failures
      }
    }
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 10000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [token]);

  const handleSeedDemo = async () => {
    sound.click();
    setSeeding(true);
    try {
      await api.resetToZero();
      sound.success();
      alert('All module records successfully cleared and reset to 0!');
      window.location.reload();
    } catch (err) {
      sound.error();
      alert('Failed to reset data: ' + err.message);
    } finally {
      setSeeding(false);
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <header className="h-16 border-b border-[#EAE3D2] bg-[#FAF7F2]/95 backdrop-blur-md sticky top-0 z-40 px-4 lg:px-8 flex items-center justify-between text-[#111827]">
      {/* Brand & Active Module Breadcrumb */}
      <div className="flex items-center space-x-3">
        <div className="flex items-center space-x-2.5 cursor-pointer" onClick={() => setActivePage('dashboard')}>
          <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-warm">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="font-extrabold text-lg tracking-tight text-[#111827]">FinGuard</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">AI</span>
            </div>
            <p className="text-[9px] text-[#6B7280] font-semibold tracking-wider uppercase">BFSI AGENTIC SUITE</p>
          </div>
        </div>

        <div className="hidden md:flex items-center space-x-2 pl-4 border-l border-[#EAE3D2] text-xs">
          <span className="text-[#6B7280]">Module:</span>
          <span className="px-2.5 py-0.5 rounded-full bg-[#F4EFE6] text-[#111827] font-semibold capitalize border border-[#EAE3D2]">
            {activePage}
          </span>
          <span
            className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold border ${
              aiStatus?.mock_ai_mode
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
            }`}
            title={
              aiStatus?.mock_ai_mode
                ? 'Offline deterministic tools & mock heuristics active (Gemini API key not active)'
                : `Google Gemini active (${aiStatus?.gemini_model || 'gemini-2.5-flash'})`
            }
          >
            {aiStatus?.mock_ai_mode ? 'Mock Mode (Offline)' : `Gemini AI: ${aiStatus?.gemini_model || 'Active'}`}
          </span>
        </div>
      </div>

      {/* Voice Recognition Live Transcribed HUD */}
      {isListening && (
        <div className="hidden lg:flex items-center space-x-2 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs animate-pulse">
          <span className="w-2 h-2 rounded-full bg-rose-500"></span>
          <span>Voice HUD: {transcript ? `"${transcript}"` : 'Listening for command...'}</span>
        </div>
      )}

      {/* Right Controls & Accessibility Bar */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        <button
          onClick={onStartGuidedTour}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-black text-white text-xs font-semibold transition-all shadow-sm"
          title="Start interactive multi-agent system demonstration"
        >
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden sm:inline">Workflow Tour</span>
        </button>

        <button
          onClick={handleSeedDemo}
          disabled={seeding}
          className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg bg-[#F4EFE6] hover:bg-[#EAE3D2] text-[#111827] border border-[#EAE3D2] text-xs flex items-center space-x-1.5 transition-all font-medium"
          title="Reset all database records to 0 for a clean slate"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${seeding ? 'animate-spin text-emerald-600' : ''}`} />
          <span className="hidden md:inline">Reset to 0</span>
        </button>

        <button
          onClick={toggleListening}
          className={`p-2 rounded-lg border text-xs flex items-center transition-all ${
            isListening
              ? 'bg-rose-100 text-rose-700 border-rose-300'
              : 'bg-[#F4EFE6] text-[#6B7280] border-[#EAE3D2] hover:text-[#111827]'
          }`}
          title="Toggle Voice Navigation (Alt+V)"
          aria-label="Toggle Voice Control"
        >
          {isListening ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
        </button>

        {/* Notifications Popover */}
        <div className="relative">
          <button
            onClick={() => setShowNotifMenu(!showNotifMenu)}
            className="p-2 rounded-lg bg-[#F4EFE6] border border-[#EAE3D2] text-[#6B7280] hover:text-[#111827] relative"
            title="Notifications"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifMenu && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-[#EAE3D2] rounded-2xl shadow-warm-lg p-3 z-50">
              <div className="flex items-center justify-between pb-2 border-b border-[#F4EFE6]">
                <span className="font-bold text-xs text-[#111827]">Notifications ({unreadCount} new)</span>
                <span className="text-[10px] text-emerald-600 font-semibold cursor-pointer" onClick={() => setShowNotifMenu(false)}>Close</span>
              </div>
              <div className="max-h-64 overflow-y-auto mt-2 space-y-2">
                {notifications.length === 0 ? (
                  <p className="text-xs text-[#9CA3AF] text-center py-4">No recent notifications</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-2.5 rounded-xl border text-xs transition-all ${
                        n.severity === 'danger'
                          ? 'bg-rose-50 border-rose-200 text-rose-900'
                          : n.severity === 'warning'
                          ? 'bg-amber-50 border-amber-200 text-amber-900'
                          : 'bg-[#FAF7F2] border-[#EAE3D2] text-[#111827]'
                      }`}
                    >
                      <p className="font-bold">{n.title}</p>
                      <p className="text-[11px] text-[#6B7280] mt-0.5">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile / Switch Demo Role */}
        <div className="flex items-center space-x-2 pl-2 border-l border-[#EAE3D2]">
          <div className="hidden sm:block text-right">
            <p className="text-xs font-bold text-[#111827]">{user?.full_name || 'Demo User'}</p>
            <p className="text-[10px] text-emerald-700 font-semibold capitalize">{user?.role || 'Applicant'}</p>
          </div>
          <button
            onClick={() => loginAsDemo(user?.role === 'reviewer' ? 'user' : 'reviewer')}
            className="px-2.5 py-1 rounded-lg bg-[#F4EFE6] border border-[#EAE3D2] text-[10px] font-semibold text-[#111827] hover:bg-[#EAE3D2]"
            title="Toggle between Applicant and Chief Underwriter reviewer view"
          >
            {user?.role === 'reviewer' ? 'Applicant View' : 'Reviewer View'}
          </button>
          <button
            onClick={() => {
              logout();
              setActivePage('login');
            }}
            className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-semibold transition-all"
            title="Sign out of current account"
          >
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}
