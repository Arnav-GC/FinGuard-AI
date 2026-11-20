import React from 'react';
import {
  LayoutDashboard, Wallet, ShieldAlert, FileText,
  Umbrella, Bot, Info, Eye, Type, Volume2, Sparkles, HelpCircle
} from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';
import { sound } from '../../utils/audioFeedback';

export default function Sidebar({ activePage, setActivePage }) {
  const {
    highContrast, toggleHighContrast,
    fontScale, cycleFontScale,
    dyslexiaFont, toggleDyslexiaFont,
    simplifiedMode, toggleSimplifiedMode,
    setShowShortcutsHelp
  } = useAccessibility();

  const navItems = [
    { id: 'dashboard', label: 'Command Center', icon: LayoutDashboard, badge: null },
    { id: 'finpilot', label: 'FinPilot AI', icon: Wallet, desc: 'Personal Finance' },
    { id: 'fraudshield', label: 'FraudShield', icon: ShieldAlert, desc: 'Fraud Detection', badge: 'Active' },
    { id: 'loanlens', label: 'LoanLens', icon: FileText, desc: 'Loan Underwriting' },
    { id: 'claimmate', label: 'ClaimMate', icon: Umbrella, desc: 'Insurance Assistant' },
    { id: 'agents', label: 'AI Activity Hub', icon: Bot, desc: 'Multi-Agent Timeline', badge: '6 Agents' },
    { id: 'about', label: 'Architecture & Docs', icon: Info, desc: 'System Specification' },
  ];

  const handleNav = (id) => {
    sound.click();
    setActivePage(id);
  };

  return (
    <aside className="w-64 border-r border-[#EAE3D2] bg-[#FAF7F2] flex flex-col justify-between shrink-0 h-[calc(100vh-4rem)] sticky top-16 select-none">
      {/* Navigation Items */}
      <div className="p-3 space-y-1 overflow-y-auto">
        <div className="px-3 py-2 text-[10px] font-bold tracking-wider text-[#9CA3AF] uppercase">
          BFSI Modules &amp; Agents
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-[#111827] text-white shadow-warm'
                  : 'text-[#4B5563] hover:text-[#111827] hover:bg-[#F4EFE6]'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-[#6B7280]'}`} />
                <div>
                  <p className="font-bold">{item.label}</p>
                  {item.desc && <p className={`text-[10px] ${isActive ? 'text-[#9CA3AF]' : 'text-[#9CA3AF]'}`}>{item.desc}</p>}
                </div>
              </div>
              {item.badge && (
                <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold ${
                  isActive
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                    : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                }`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* OmniAccess Accessibility Suite Dock at bottom of Sidebar */}
      <div className="p-3.5 border-t border-[#EAE3D2] bg-[#F4EFE6]">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span className="text-[11px] font-extrabold text-[#111827]">OmniAccess AI</span>
          </div>
          <button
            onClick={() => setShowShortcutsHelp(true)}
            className="text-[#9CA3AF] hover:text-[#111827]"
            title="Accessibility Shortcuts (Alt+H)"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {/* Simplify Button */}
          <button
            onClick={toggleSimplifiedMode}
            className={`p-2 rounded-xl border text-center transition-all ${
              simplifiedMode
                ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm'
                : 'bg-white border-[#EAE3D2] text-[#4B5563] hover:text-[#111827]'
            }`}
            title="Toggle Plain-Language Text Simplifier (Alt+S)"
          >
            <Sparkles className="w-3.5 h-3.5 mx-auto" />
            <span className="text-[8px] block mt-0.5 font-bold">Simplify</span>
          </button>

          {/* High Contrast */}
          <button
            onClick={toggleHighContrast}
            className={`p-2 rounded-xl border text-center transition-all ${
              highContrast
                ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                : 'bg-white border-[#EAE3D2] text-[#4B5563] hover:text-[#111827]'
            }`}
            title="Toggle High Contrast Theme (Alt+C)"
          >
            <Eye className="w-3.5 h-3.5 mx-auto" />
            <span className="text-[8px] block mt-0.5 font-bold">Contrast</span>
          </button>

          {/* Font Scale */}
          <button
            onClick={cycleFontScale}
            className={`p-2 rounded-xl border text-center transition-all ${
              fontScale !== 'normal'
                ? 'bg-blue-600 text-white border-blue-700 shadow-sm'
                : 'bg-white border-[#EAE3D2] text-[#4B5563] hover:text-[#111827]'
            }`}
            title="Cycle Font Size: Normal, Large (+15%), Extra Large (+30%)"
          >
            <Type className="w-3.5 h-3.5 mx-auto" />
            <span className="text-[8px] block mt-0.5 font-bold uppercase">{fontScale}</span>
          </button>

          {/* Dyslexia Typography */}
          <button
            onClick={toggleDyslexiaFont}
            className={`p-2 rounded-xl border text-center transition-all ${
              dyslexiaFont
                ? 'bg-teal-600 text-white border-teal-700 shadow-sm'
                : 'bg-white border-[#EAE3D2] text-[#4B5563] hover:text-[#111827]'
            }`}
            title="Toggle Dyslexia-Friendly Typography (Lexend)"
          >
            <span className="text-xs font-mono font-bold block leading-none">Aa</span>
            <span className="text-[8px] block mt-0.5 font-bold">Dyslexic</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
