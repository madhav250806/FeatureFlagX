import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authApi from '../api/authApi';

const AuthContext = createContext(null);

const TOKEN_KEY = 'ffx_token';
const USER_KEY = 'ffx_user';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authLoading, setAuthLoading] = useState(false);

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  // Listen for 401 unauthorized events dispatched by the Axios interceptor.
  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };
    window.addEventListener('ffx:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('ffx:unauthorized', handleUnauthorized);
  }, [logout]);

  const login = useCallback(
    async (credentials) => {
      setAuthLoading(true);
      try {
        const result = await authApi.login(credentials);
        persistSession(result.token, result.user);
        return result;
      } finally {
        setAuthLoading(false);
      }
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload) => {
      setAuthLoading(true);
      try {
        const result = await authApi.register(payload);
        persistSession(result.token, result.user);
        return result;
      } finally {
        setAuthLoading(false);
      }
    },
    [persistSession]
  );

  const role = user?.role || 'VIEWER';
  const value = useMemo(
    () => ({
      token,
      user,
      role,
      authLoading,
      isAuthenticated: Boolean(token && user),
      isAdmin: role === 'ADMIN',
      isViewer: role === 'VIEWER',
      canEdit: role === 'ADMIN' || role === 'DEVELOPER',
      login,
      register,
      logout,
    }),
    [token, user, role, authLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
