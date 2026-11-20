import React, { useState } from 'react';
import { ShieldAlert, ArrowRight, Lock, Mail, User, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/audioFeedback';

export default function LoginPage({ onLoginSuccess, onBackToLanding }) {
  const { login, register, loginAsDemo } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    sound.click();
    setLoading(true);
    try {
      if (isRegister) {
        await register(email, password, fullName);
      } else {
        await login(email, password);
      }
      sound.success();
      onLoginSuccess();
    } catch (err) {
      sound.error();
      alert(err.message || 'Authentication error');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (role = 'user') => {
    sound.click();
    setLoading(true);
    try {
      await loginAsDemo(role);
      sound.success();
      onLoginSuccess();
    } catch (err) {
      sound.error();
      alert('Demo login error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-4 selection:bg-emerald-500/20 selection:text-emerald-800 font-sans">
      <div className="w-full max-w-md cream-card rounded-3xl shadow-warm-lg p-6 sm:p-8 space-y-6">
        {/* Brand */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500 flex items-center justify-center mx-auto shadow-warm text-white">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-[#111827]">
            {isRegister ? 'Join FinGuard AI' : 'Sign in to FinGuard AI'}
          </h2>
          <p className="text-xs text-[#6B7280]">
            Unified Agentic AI BFSI Intelligence Platform
          </p>
        </div>

        {/* Quick Demo Fill Buttons */}
        <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#EAE3D2] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-emerald-700 flex items-center space-x-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>1-Click Role Preview</span>
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleQuickDemo('user')}
              disabled={loading}
              className="p-2.5 rounded-xl bg-white hover:bg-[#F4EFE6] text-[#111827] border border-[#EAE3D2] text-xs font-bold transition-all shadow-sm"
            >
              Demo: Applicant
            </button>
            <button
              type="button"
              onClick={() => handleQuickDemo('reviewer')}
              disabled={loading}
              className="p-2.5 rounded-xl bg-white hover:bg-[#F4EFE6] text-[#111827] border border-[#EAE3D2] text-xs font-bold transition-all shadow-sm"
            >
              Demo: Underwriter
            </button>
          </div>
        </div>

        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-[#EAE3D2]"></div>
          <span className="flex-shrink mx-3 text-[#9CA3AF] text-[10px] uppercase font-mono font-bold">Or Use Credentials</span>
          <div className="flex-grow border-t border-[#EAE3D2]"></div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {isRegister && (
            <div>
              <label className="block text-[#4B5563] font-semibold mb-1">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Full Name"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] focus:outline-none focus:border-emerald-500 font-medium"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[#4B5563] font-semibold mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.com"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] focus:outline-none focus:border-emerald-500 font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-[#4B5563] font-semibold mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE3D2] text-[#111827] focus:outline-none focus:border-emerald-500 font-medium"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#111827] hover:bg-black text-white font-bold text-xs shadow-sm transition-all disabled:opacity-50"
          >
            {loading ? 'Authenticating...' : (isRegister ? 'Create Account' : 'Sign In')}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-[#6B7280] pt-2 border-t border-[#EAE3D2]">
          <button
            type="button"
            onClick={() => setIsRegister(!isRegister)}
            className="text-emerald-700 font-bold hover:underline"
          >
            {isRegister ? 'Already have an account? Sign in' : "Don't have an account? Register"}
          </button>
          <button
            type="button"
            onClick={onBackToLanding}
            className="hover:text-[#111827] font-semibold"
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}
