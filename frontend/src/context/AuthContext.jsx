import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api/client';
import { sound } from '../utils/audioFeedback';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('finguard_token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      if (token) {
        try {
          const userData = await api.getMe();
          setUser(userData);
        } catch (err) {
          console.warn('Failed to load user with token, clearing token:', err);
          logout();
        }
      } else {
        // Auto-login with demo user by default for seamless evaluation
        try {
          const res = await api.login({ email: 'demo@finguard.ai', password: 'finguard2026' });
          if (res?.access_token) {
            localStorage.setItem('finguard_token', res.access_token);
            setToken(res.access_token);
            setUser(res.user);
          }
        } catch (_) {
          // Backend might be loading
        }
      }
      setLoading(false);
    }
    loadUser();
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

  const logout = () => {
    sound.click();
    localStorage.removeItem('finguard_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, loginAsDemo, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
