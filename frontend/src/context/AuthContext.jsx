import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, getToken, setToken } from '../lib/api';

const AuthContext = createContext(null);

const STAFF_ROLES = [
  'super_admin', 'admin', 'branch_manager', 'fleet_manager', 'sales_manager',
  'rental_manager', 'finance_manager', 'support', 'employee',
];

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(Boolean(getToken()));

  const applySession = useCallback((data) => {
    setToken(data.accessToken);
    setUser(data.user);
    setPermissions(data.permissions || []);
  }, []);

  const loadSession = useCallback(async () => {
    if (!getToken()) {
      setLoading(false);
      return null;
    }
    setLoading(true);
    try {
      const res = await authApi.me();
      setUser(res.data.data.user);
      setPermissions(res.data.data.permissions || []);
      return res.data.data.user;
    } catch {
      setToken(null);
      setUser(null);
      setPermissions([]);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // The callback exchanges the new refresh cookie, even if an older token exists.
    if (window.location.pathname !== '/auth/callback') loadSession();
    else setLoading(false);
  }, [loadSession]);

  useEffect(() => {
    const handler = () => {
      setToken(null);
      setUser(null);
      setPermissions([]);
    };
    window.addEventListener('autolux:session-expired', handler);
    return () => window.removeEventListener('autolux:session-expired', handler);
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await authApi.login({ email, password });
    if (!res.data.data.mfaRequired) applySession(res.data.data);
    return res.data.data;
  }, [applySession]);

  const register = useCallback(async (payload) => {
    const res = await authApi.register(payload);
    applySession(res.data.data);
    return res.data.data;
  }, [applySession]);

  const logout = useCallback(async () => {
    try { await authApi.logout(); } catch { /* offline is fine */ }
    setToken(null);
    setUser(null);
    setPermissions([]);
  }, []);

  const can = useCallback((permission) => {
    if (!permission) return Boolean(user);
    if (!user) return false;
    if (user.role_key === 'super_admin') return true;
    return permissions.includes(permission) || permissions.includes('*');
  }, [permissions, user]);

  const value = useMemo(() => ({
    user,
    permissions,
    loading,
    login,
    register,
    logout,
    can,
    refresh: loadSession,
    applySession,
    isAuthenticated: Boolean(user),
    isStaff: Boolean(user && STAFF_ROLES.includes(user.role_key)),
    isAdmin: Boolean(user && ['super_admin', 'admin'].includes(user.role_key)),
    role: user?.role_key || null,
  }), [user, permissions, loading, login, register, logout, can, loadSession, applySession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export { STAFF_ROLES };
