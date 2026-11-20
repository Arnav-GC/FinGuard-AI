import React from 'react';
import { HelpCircle, X, Keyboard, Mic, Eye, Sparkles, Volume2 } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext';

export default function ShortcutsModal() {
  const { showShortcutsHelp, setShowShortcutsHelp } = useAccessibility();

  if (!showShortcutsHelp) return null;

  const shortcuts = [
    { key: 'Alt + V', desc: 'Toggle Voice Navigation (continuous speech listening)', icon: Mic },
    { key: 'Alt + S', desc: 'Toggle Plain English Text Simplifier (Cognitive ease)', icon: Sparkles },
    { key: 'Alt + C', desc: 'Toggle High Contrast Theme', icon: Eye },
    { key: 'Alt + H', desc: 'Open / Close this Accessibility Help Dialog', icon: HelpCircle },
  ];

  const voiceCommands = [
    { cmd: '"go to dashboard"', action: 'Navigates to Unified Command Center' },
    { cmd: '"open finpilot"', action: 'Opens Personal Finance & Budgeting module' },
    { cmd: '"open fraud shield"', action: 'Opens Fraud Detection & Alerts module' },
    { cmd: '"open loan lens"', action: 'Opens Loan Processing & Verification module' },
    { cmd: '"open insurance"', action: 'Opens ClaimMate Insurance Assistant' },
    { cmd: '"open agents"', action: 'Opens AI Activity Timeline Hub' },
    { cmd: '"simplify page"', action: 'Converts financial jargon to Plain English' },
    { cmd: '"high contrast"', action: 'Toggles high-contrast accessible mode' },
    { cmd: '"scroll down" / "scroll up"', action: 'Scrolls page vertically for hands-free reading' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white border border-[#EAE3D2] rounded-3xl shadow-warm-lg overflow-hidden p-6 text-[#111827]">
        <div className="flex items-center justify-between pb-4 border-b border-[#EAE3D2]">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-warm">
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[#111827]">OmniAccess Keyboard &amp; Voice Guide</h3>
              <p className="text-[11px] text-[#6B7280]">WCAG 2.2 Compliant Accessibility Features</p>
            </div>
          </div>
          <button
            onClick={() => setShowShortcutsHelp(false)}
            className="p-1 rounded-lg text-[#6B7280] hover:text-[#111827]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Shortcuts */}
        <div className="mt-4 space-y-2">
          <p className="text-xs font-bold text-emerald-800 tracking-wider uppercase">Keyboard Hotkeys</p>
          <div className="space-y-1.5">
            {shortcuts.map((s, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-xs"
              >
                <div className="flex items-center space-x-2 text-[#374151]">
                  <s.icon className="w-4 h-4 text-emerald-600" />
                  <span className="font-medium">{s.desc}</span>
                </div>
                <kbd className="px-2 py-0.5 rounded-lg bg-white border border-[#EAE3D2] font-mono text-[10px] font-bold text-[#111827] shadow-sm">
                  {s.key}
                </kbd>
              </div>
            ))}
          </div>
        </div>

        {/* Voice Commands */}
        <div className="mt-4 space-y-2">
          <p className="text-xs font-bold text-emerald-800 tracking-wider uppercase">Voice Commands</p>
          <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
            {voiceCommands.map((v, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[11px]"
              >
                <code className="text-emerald-700 font-mono font-bold">{v.cmd}</code>
                <span className="text-[#6B7280]">{v.action}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 pt-3 border-t border-[#EAE3D2] flex justify-end">
          <button
            onClick={() => setShowShortcutsHelp(false)}
            className="px-5 py-2 rounded-xl bg-[#111827] hover:bg-black text-white text-xs font-bold shadow-sm"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
