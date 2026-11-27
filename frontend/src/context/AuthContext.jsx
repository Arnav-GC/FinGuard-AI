import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';
import { sound } from '../utils/audioFeedback';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('finguard_token') || null);
  const [loading, setLoading] = useState(true);
  const [aiStatus, setAiStatus] = useState({
    mock_ai_mode: true,
    gemini_configured: false,
    ai_provider: 'deterministic_mock',
    gemini_model: null,
  });

  const logout = useCallback(() => {
    sound.click();
    localStorage.removeItem('finguard_token');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadHealth() {
      try {
        const health = await api.getHealth();
        if (active && health) {
          setAiStatus({
            mock_ai_mode: Boolean(health.mock_ai_mode),
            gemini_configured: Boolean(health.gemini_configured),
            ai_provider: health.ai_provider || (health.mock_ai_mode ? 'deterministic_mock' : 'google_gemini'),
            gemini_model: health.gemini_model || null,
          });
        }
      } catch {
        // Backend might still be starting up
      }
    }
    loadHealth();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadUser() {
      if (token) {
        try {
          const userData = await api.getMe();
          if (active) setUser(userData);
        } catch (err) {
          console.warn('Failed to load user with token, clearing token:', err);
          if (active) {
            localStorage.removeItem('finguard_token');
            setToken(null);
            setUser(null);
          }
        }
      } else {
        // Auto-login with demo user by default for seamless evaluation
        try {
          const res = await api.login({ email: 'demo@finguard.ai', password: 'finguard2026' });
          if (active && res?.access_token) {
            localStorage.setItem('finguard_token', res.access_token);
            setToken(res.access_token);
            setUser(res.user);
          }
        } catch {
          // Backend might be loading or offline
        }
      }
      if (active) setLoading(false);
    }
    loadUser();
    return () => {
      active = false;
    };
  }, [token]);

  const login = async (email, password) => {
    sound.click();
    try {
      const res = await api.login({ email, password });
      localStorage.setItem('finguard_token', res.access_token);
      setToken(res.access_token);
      setUser(res.user);
      sound.success();
      return res.user;
    } catch (err) {
      sound.error();
      throw err;
    }
  };

  const register = async (email, password, fullName, role = 'user') => {
    sound.click();
    try {
      const res = await api.register({ email, password, full_name: fullName, role });
      localStorage.setItem('finguard_token', res.access_token);
      setToken(res.access_token);
      setUser(res.user);
      sound.success();
      return res.user;
    } catch (err) {
      sound.error();
      throw err;
    }
  };

  const loginAsDemo = async (role = 'user') => {
    const creds = role === 'reviewer'
      ? { email: 'underwriter@finguard.ai', password: 'finguard2026' }
      : { email: 'demo@finguard.ai', password: 'finguard2026' };
    return await login(creds.email, creds.password);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, aiStatus, login, register, loginAsDemo, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// oxlint-disable-next-line react/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
