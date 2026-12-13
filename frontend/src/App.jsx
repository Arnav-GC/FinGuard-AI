import React, { useState, useEffect, Suspense, lazy } from 'react';
import { AuthProvider } from './context/AuthContext';
import { AccessibilityProvider } from './context/AccessibilityContext';

import Navbar from './components/layout/Navbar';
import Sidebar from './components/layout/Sidebar';
import CentralAssistantDrawer from './components/layout/CentralAssistantDrawer';
import GuidedDemoModal from './components/layout/GuidedDemoModal';
import ShortcutsModal from './components/common/ShortcutsModal';

import LandingPage from './pages/LandingPage';
const LoginPage = lazy(() => import('./pages/LoginPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const FinPilotPage = lazy(() => import('./pages/FinPilotPage'));
const FraudShieldPage = lazy(() => import('./pages/FraudShieldPage'));
const LoanLensPage = lazy(() => import('./pages/LoanLensPage'));
const ClaimMatePage = lazy(() => import('./pages/ClaimMatePage'));
const AgentHubPage = lazy(() => import('./pages/AgentHubPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));

import { Bot } from 'lucide-react';
import { sound } from './utils/audioFeedback';

function AppContent({ activePage, setActivePage }) {
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [isGuidedTourOpen, setIsGuidedTourOpen] = useState(false);

  if (activePage === 'landing') {
    return (
      <LandingPage
        onEnterDemo={() => setActivePage('dashboard')}
        onOpenAbout={() => setActivePage('about')}
        setActivePage={setActivePage}
      />
    );
  }

  if (activePage === 'login' || activePage === 'signup') {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center text-xs font-semibold text-[#6B7280]">Loading...</div>}>
        <LoginPage
          initialMode={activePage === 'signup' ? 'register' : 'login'}
          onLoginSuccess={() => setActivePage('dashboard')}
          onBackToLanding={() => setActivePage('landing')}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#111827] flex flex-col font-sans selection:bg-emerald-500/20 selection:text-emerald-800">
      <Navbar
        activePage={activePage}
        setActivePage={setActivePage}
        onStartGuidedTour={() => setIsGuidedTourOpen(true)}
      />

      <div className="flex flex-1">
        <Sidebar activePage={activePage} setActivePage={setActivePage} />

        <main className="flex-1 overflow-y-auto max-h-[calc(100vh-4rem)] bg-[#FAF7F2] pb-24">
          <Suspense fallback={<div className="p-8 text-xs font-semibold text-[#6B7280]">Loading module...</div>}>
            {activePage === 'dashboard' && (
              <DashboardPage
                setActivePage={setActivePage}
                onOpenAssistant={() => setIsAssistantOpen(true)}
                onStartGuidedTour={() => setIsGuidedTourOpen(true)}
              />
            )}
            {activePage === 'finpilot' && <FinPilotPage />}
            {activePage === 'fraudshield' && <FraudShieldPage />}
            {activePage === 'loanlens' && <LoanLensPage />}
            {activePage === 'claimmate' && <ClaimMatePage />}
            {activePage === 'agents' && <AgentHubPage />}
            {activePage === 'about' && <AboutPage />}
          </Suspense>
        </main>
      </div>

      {/* Floating Central AI Orchestrator Trigger Button */}
      <button
        onClick={() => {
          sound.click();
          setIsAssistantOpen(true);
        }}
        className="fixed bottom-6 right-6 z-40 px-4 py-3 rounded-full bg-[#111827] hover:bg-black text-white shadow-warm-lg hover:scale-105 active:scale-95 transition-all flex items-center space-x-2.5 border border-[#EAE3D2] group"
        title="Open Central AI Assistant Drawer"
      >
        <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center text-white">
          <Bot className="w-3.5 h-3.5" />
        </div>
        <span className="text-xs font-bold pr-1">Ask Central AI</span>
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
      </button>

      <CentralAssistantDrawer
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
        activePage={activePage}
      />

      <GuidedDemoModal
        isOpen={isGuidedTourOpen}
        onClose={() => setIsGuidedTourOpen(false)}
      />

      <ShortcutsModal />
    </div>
  );
}

const VALID_PAGES = new Set([
  'landing', 'login', 'signup', 'dashboard', 'finpilot', 'fraudshield',
  'loanlens', 'claimmate', 'agents', 'about',
]);

function getInitialPage() {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  return VALID_PAGES.has(hash) ? hash : 'landing';
}

export default function App() {
  const [activePage, setActivePageState] = useState(getInitialPage);

  const setActivePage = (page) => {
    const next = VALID_PAGES.has(page) ? page : 'landing';
    setActivePageState(next);
    const targetHash = `#/${next}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  };

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace(/^#\/?/, '').trim();
      if (VALID_PAGES.has(hash)) {
        setActivePageState(hash);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return (
    <AuthProvider>
      <AccessibilityProvider onNavigate={(page) => setActivePage(page)}>
        <AppContent activePage={activePage} setActivePage={setActivePage} />
      </AccessibilityProvider>
    </AuthProvider>
  );
}
