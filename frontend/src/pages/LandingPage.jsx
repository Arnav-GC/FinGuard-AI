import React, { useState } from 'react';
import {
  ShieldAlert, Bot, Wallet, FileText, Umbrella,
  Sparkles, ArrowRight, CheckCircle2, ChevronRight, Eye, Cpu, Zap,
  Search, CreditCard, Bell, ArrowDown, MoreHorizontal, Layers, Plus
} from 'lucide-react';
import { sound } from '../utils/audioFeedback';

export default function LandingPage({ onEnterDemo, onOpenAbout }) {
  const [searchQuery, setSearchQuery] = useState('');

  const pillars = [
    {
      title: 'FinPilot',
      subtitle: 'AI Personal Finance',
      desc: 'Autonomous budget audits, cash flow tracking, expense categorization, and predictive savings optimization.',
      icon: Wallet,
      color: 'from-emerald-500 to-green-600',
      badge: 'FinPilot AI'
    },
    {
      title: 'FraudShield',
      subtitle: 'Intelligent Fraud Guard',
      desc: 'Real-time transaction anomaly detection via Z-score spending variance, nocturnal timing, and geo-velocity jumps.',
      icon: ShieldAlert,
      color: 'from-rose-500 to-amber-600',
      badge: 'FraudShield AI'
    },
    {
      title: 'LoanLens',
      subtitle: 'Loan Processing Assistant',
      desc: 'PyMuPDF document extraction, cross-verification against ITR/PAN records, and automated FOIR debt capacity assessment.',
      icon: FileText,
      color: 'from-blue-500 to-indigo-600',
      badge: 'LoanLens AI'
    },
    {
      title: 'ClaimMate',
      subtitle: 'AI Insurance Assistant',
      desc: 'Instant policy clause translation, cashless admissibility ratings, and dynamic missing document checklists.',
      icon: Umbrella,
      color: 'from-purple-500 to-indigo-600',
      badge: 'ClaimMate AI'
    },
    {
      title: 'OmniAccess',
      subtitle: 'Cross-Platform Accessibility',
      desc: 'Voice control navigation, speech-to-text, text-to-speech, Lexend dyslexia typography, and plain-language assistance.',
      icon: Eye,
      color: 'from-emerald-500 to-teal-600',
      badge: 'OmniAccess AI'
    }
  ];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    sound.click();
    onEnterDemo();
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#111827] flex flex-col justify-between selection:bg-emerald-500/20 selection:text-emerald-800 font-sans relative overflow-x-hidden">
      {/* Top Navigation Bar matching SmartPay aesthetic */}
      <header className="h-20 border-b border-[#EAE3D2] px-6 lg:px-12 flex items-center justify-between max-w-7xl mx-auto w-full sticky top-0 bg-[#FAF7F2]/90 backdrop-blur-md z-40">
        {/* Brand */}
        <div className="flex items-center space-x-2.5 cursor-pointer" onClick={onEnterDemo}>
          <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white shadow-warm">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <span className="font-extrabold text-xl tracking-tight text-[#111827]">FinGuard</span>
        </div>

        {/* Center Nav Links */}
        <nav className="hidden md:flex items-center space-x-7 text-xs font-semibold text-[#4B5563]">
          <button onClick={onEnterDemo} className="hover:text-[#111827] transition-colors">Home</button>
          <button onClick={onOpenAbout} className="hover:text-[#111827] transition-colors">Features</button>
          <button onClick={onEnterDemo} className="hover:text-[#111827] transition-colors">FinPilot</button>
          <button onClick={onEnterDemo} className="hover:text-[#111827] transition-colors">FraudShield</button>
          <button onClick={onEnterDemo} className="hover:text-[#111827] transition-colors">LoanLens</button>
          <button onClick={onEnterDemo} className="hover:text-[#111827] transition-colors">ClaimMate</button>
        </nav>

        {/* Right Action Buttons */}
        <div className="flex items-center space-x-4">
          <button
            onClick={() => {
              sound.click();
              onEnterDemo();
            }}
            className="text-xs font-semibold text-[#4B5563] hover:text-[#111827] transition-colors"
          >
            Login
          </button>
          <button
            onClick={() => {
              sound.success();
              onEnterDemo();
            }}
            className="px-5 py-2.5 rounded-lg bg-[#111827] hover:bg-black text-white text-xs font-bold transition-all shadow-sm flex items-center space-x-1.5"
          >
            <span>Launch Platform</span>
          </button>
        </div>
      </header>

      {/* Main Hero Container matching reference image */}
      <main className="flex-1 max-w-7xl mx-auto px-6 lg:px-12 py-10 lg:py-16 w-full space-y-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Hero Headline, Organic Circle Doodle, Input Capsule, Squiggle */}
          <div className="lg:col-span-6 space-y-8">
            <div className="space-y-4">
              <h1 className="text-5xl sm:text-6xl lg:text-[64px] font-black text-[#111827] tracking-tight leading-[1.12]">
                Find a Better <br />
                <span className="relative inline-block px-1">
                  Platform
                  {/* Organic Green Circle Doodle SVG */}
                  <svg
                    className="absolute -inset-x-4 -inset-y-3 w-[calc(100%+32px)] h-[calc(100%+24px)] pointer-events-none text-emerald-500"
                    viewBox="0 0 260 84"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M16 42 C 22 14, 185 6, 245 28 C 265 44, 238 72, 138 77 C 42 79, 6 64, 18 36 C 26 20, 95 12, 178 14"
                      stroke="#10B981"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span> For <br />
                Review.
              </h1>

              <p className="text-sm sm:text-base text-[#4B5563] max-w-lg leading-relaxed pt-2">
                From autonomous debt consolidation to real-time fraud defense and instant multi-agent loan underwriting, find an agentic system that meets your needs.
              </p>
            </div>

            {/* Search Input Bar with Green Button */}
            <form onSubmit={handleSearchSubmit} className="max-w-md flex items-center p-1.5 rounded-2xl bg-[#F4EFE6] border border-[#EAE3D2] shadow-sm">
              <input
                type="text"
                placeholder="Search for Money..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 bg-transparent px-4 py-2.5 text-xs sm:text-sm text-[#111827] placeholder-[#9CA3AF] focus:outline-none"
              />
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-xs sm:text-sm transition-all shadow-sm"
              >
                Submit
              </button>
            </form>

            {/* Scroll Down Badge & Organic Hand-Drawn Wavy Graph */}
            <div className="pt-4 flex items-center space-x-6">
              {/* Circular Warm Gradient Scroll Down Pill */}
              <div
                onClick={onEnterDemo}
                className="relative w-24 h-24 rounded-full flex flex-col items-center justify-center cursor-pointer group shadow-coral-badge"
              >
                {/* Thin outer ring */}
                <div className="absolute -inset-1.5 rounded-full border border-emerald-400/50 -translate-x-1 translate-y-1 pointer-events-none group-hover:scale-105 transition-transform" />
                
                {/* Main coral gradient circle */}
                <div className="w-full h-full rounded-full coral-badge-gradient flex flex-col items-center justify-center text-white text-center p-2">
                  <span className="text-[11px] font-bold leading-tight">Scroll Down</span>
                  <ArrowDown className="w-4 h-4 mt-1 group-hover:translate-y-0.5 transition-transform" />
                </div>
              </div>

              {/* Hand-drawn organic black wavy line curve */}
              <div className="flex-1 max-w-[200px] overflow-hidden">
                <svg viewBox="0 0 160 50" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-12 text-[#111827]">
                  <path
                    d="M 5 40 Q 15 5 25 40 T 45 40 T 65 15 T 85 45 T 105 10 T 125 45 T 145 25"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Right Column: Floating 3D Card Composition with Ambient Mesh Glow */}
          <div className="lg:col-span-6 relative flex justify-center items-center min-h-[460px]">
            {/* Ambient Radial Glowing Mesh in the Background */}
            <div className="absolute -inset-4 pointer-events-none flex items-center justify-center">
              <div className="w-72 h-72 rounded-full bg-gradient-to-tr from-amber-400/30 via-orange-400/25 to-rose-400/20 blur-3xl" />
              <div className="w-64 h-64 rounded-full bg-emerald-400/25 blur-3xl -translate-y-12 translate-x-16" />
            </div>

            {/* Decorative 3D geometric floating elements */}
            <div className="absolute top-2 left-6 w-8 h-8 rounded-full border-4 border-emerald-500 border-t-transparent -rotate-45 pointer-events-none" />
            <div className="absolute top-4 right-12 w-10 h-10 rounded-full border-4 border-amber-400 border-b-transparent rotate-45 pointer-events-none" />

            {/* Cards Stack Container */}
            <div className="relative w-full max-w-[420px] space-y-4 z-10">
              
              {/* Card 1: Top Floating Balance Pill */}
              <div className="p-3.5 rounded-2xl cream-card flex items-center justify-between shadow-warm transition-transform hover:-translate-y-0.5">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl border border-[#EAE3D2] bg-[#FAF7F2] flex items-center justify-center text-[#111827]">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-[#6B7280]">Current Balance</p>
                    <p className="text-base font-extrabold text-[#111827] font-mono">₹ 1,25,000.00</p>
                  </div>
                </div>
                <button
                  onClick={onEnterDemo}
                  className="px-3.5 py-1.5 rounded-lg bg-[#111827] hover:bg-black text-white text-xs font-semibold"
                >
                  Add More
                </button>
              </div>

              {/* Center Row: Micro Dashboard + Hero Gradient Credit Card */}
              <div className="relative">
                {/* Floating Micro Dashboard Behind / Left */}
                <div className="hidden sm:flex absolute -left-16 top-6 flex-col space-y-2 z-20">
                  {/* Black Mini Bar Chart Card */}
                  <div className="p-2.5 rounded-xl bg-[#111827] text-white shadow-lg space-y-1.5 w-24">
                    <span className="text-[8px] font-bold text-[#9CA3AF] uppercase block">Dashboard</span>
                    <div className="flex items-end justify-between h-8 px-1">
                      <div className="w-2 bg-rose-500 rounded-t h-4" />
                      <div className="w-2 bg-amber-400 rounded-t h-7" />
                      <div className="w-2 bg-emerald-400 rounded-t h-5" />
                      <div className="w-2 bg-blue-400 rounded-t h-8" />
                    </div>
                  </div>

                  {/* White Mini Radial Gauge Card */}
                  <div className="p-2.5 rounded-xl bg-white border border-[#EAE3D2] shadow-lg text-center space-y-1 w-24">
                    <div className="flex justify-between text-[7px] text-[#6B7280]">
                      <span className="text-emerald-600 font-bold">• ₹500+</span>
                      <span>• ₹50</span>
                    </div>
                    {/* Semi-circle gauge */}
                    <div className="relative w-12 h-6 mx-auto overflow-hidden">
                      <div className="w-12 h-12 rounded-full border-4 border-emerald-500 border-b-transparent border-l-transparent -rotate-45" />
                    </div>
                    <span className="text-[9px] font-extrabold font-mono text-[#111827] block">₹15,000+</span>
                  </div>
                </div>

                {/* Card 2: Center Hero Credit Card (Green to Amber Gradient) */}
                <div className="p-6 rounded-[28px] credit-card-gradient text-[#111827] shadow-credit-card space-y-6 relative overflow-hidden transition-transform hover:scale-[1.01]">
                  {/* Watermark Waves */}
                  <div className="absolute right-4 bottom-4 opacity-30 text-[#111827] pointer-events-none">
                    <svg width="64" height="32" viewBox="0 0 64 32" fill="none">
                      <path d="M0 10 Q16 0 32 10 T64 10" stroke="currentColor" strokeWidth="2" fill="none" />
                      <path d="M0 20 Q16 10 32 20 T64 20" stroke="currentColor" strokeWidth="2" fill="none" />
                      <path d="M0 30 Q16 20 32 30 T64 30" stroke="currentColor" strokeWidth="2" fill="none" />
                    </svg>
                  </div>

                  {/* Card Header */}
                  <div className="flex items-center justify-between">
                    <div className="w-6 h-6 rounded-full bg-[#111827] flex items-center justify-center text-emerald-400">
                      <span className="text-[10px] font-black">✦</span>
                    </div>
                    <MoreHorizontal className="w-5 h-5 text-[#111827]" />
                  </div>

                  {/* Card Balance */}
                  <div>
                    <h3 className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-[#111827]">
                      ₹ 1,08,200.50
                    </h3>
                    <p className="text-xs font-semibold text-[#1F2937]/80 mt-0.5">Balance</p>
                  </div>

                  {/* Card Number Mask & Chip */}
                  <div className="flex items-center justify-between pt-2">
                    <span className="font-mono text-xs font-bold tracking-widest text-[#111827]">
                      •••• &nbsp; •••• &nbsp; •••• &nbsp; 3667
                    </span>
                    <span className="text-[10px] font-mono font-bold bg-[#111827]/10 px-2 py-0.5 rounded text-[#111827]">
                      VALID
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 3: Floating Outstanding / Flagged Card */}
              <div className="p-3.5 rounded-2xl cream-card flex items-center justify-between shadow-warm transition-transform hover:-translate-y-0.5">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl border border-[#EAE3D2] bg-[#FAF7F2] flex items-center justify-center text-[#111827]">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-[#6B7280]">Outstanding Scanned</p>
                    <p className="text-base font-extrabold text-[#111827] font-mono">₹ 89.50</p>
                  </div>
                </div>
                <button
                  onClick={onEnterDemo}
                  className="px-3.5 py-1.5 rounded-lg bg-[#111827] hover:bg-black text-white text-xs font-semibold"
                >
                  Add more
                </button>
              </div>

              {/* Card 4: Bottom Glass Action Dock */}
              <div className="p-3 rounded-2xl glass-pill-bar flex items-center justify-between shadow-warm">
                <div className="flex items-center space-x-4 pl-2 text-[#4B5563]">
                  <Wallet className="w-5 h-5 hover:text-[#111827] cursor-pointer" />
                  <CreditCard className="w-5 h-5 hover:text-[#111827] cursor-pointer" />
                  <Bell className="w-5 h-5 hover:text-[#111827] cursor-pointer" />
                </div>
                <button
                  onClick={onEnterDemo}
                  className="px-6 py-2 rounded-xl bg-[#111827] hover:bg-black text-white text-xs font-bold transition-all shadow-sm"
                >
                  Pay
                </button>
              </div>

            </div>
          </div>
        </div>

        {/* 5 Interconnected Intelligence Modules Grid */}
        <div className="pt-8 border-t border-[#EAE3D2]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-2">
            <div>
              <h2 className="text-2xl font-black text-[#111827]">Five Specialized Intelligence Modules</h2>
              <p className="text-xs text-[#6B7280] mt-0.5">Unified platform sharing the same orchestrator, deterministic tools, and database</p>
            </div>
            <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 self-start sm:self-auto">
              100% FUNCTIONAL
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {pillars.map((p, idx) => {
              const Icon = p.icon;
              return (
                <div
                  key={idx}
                  className="p-5 rounded-2xl cream-card hover:border-[#BEB195] transition-all flex flex-col justify-between space-y-4 group cursor-pointer"
                  onClick={onEnterDemo}
                >
                  <div className="space-y-3">
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-tr ${p.color} flex items-center justify-center text-white shadow-sm`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-mono font-bold text-emerald-700 uppercase tracking-wide">{p.badge}</span>
                      <h3 className="font-extrabold text-[#111827] text-base mt-0.5">{p.title}</h3>
                      <p className="text-[11px] text-[#6B7280] mt-0.5">{p.subtitle}</p>
                    </div>
                    <p className="text-xs text-[#374151] leading-relaxed">{p.desc}</p>
                  </div>

                  <div className="pt-2 border-t border-[#F4EFE6] flex items-center justify-between text-xs font-bold text-emerald-700 group-hover:text-emerald-800">
                    <span>Explore Module</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#EAE3D2] py-8 px-6 lg:px-12 text-center text-xs text-[#6B7280] bg-[#FAF7F2]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 FinGuard AI — Enterprise Agentic BFSI Intelligence Platform.</p>
          <div className="flex items-center space-x-6">
            <button onClick={onOpenAbout} className="hover:text-[#111827]">Architecture</button>
            <button onClick={onEnterDemo} className="hover:text-[#111827]">Documentation</button>
            <button onClick={onEnterDemo} className="hover:text-[#111827]">Privacy Policy</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
