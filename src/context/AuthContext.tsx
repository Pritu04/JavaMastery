import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { UserProfile } from '../types/domain';
import {
  api,
  extractApiError,
  getInMemoryToken,
  registerUnauthorizedHandler,
  setInMemoryToken,
} from '../services/api';

import { isAdminOrHigher, isStandardUserRole, isSuperAdminRole } from '../utils/accessControl';

interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  setUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  authLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isStandardUser: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (username: string, email: string, fullName: string, password: string) => Promise<UserProfile>;
  loginDemoStudent: () => Promise<UserProfile>;
  claimOrLoginAdmin: (email: string, fullName: string, password: string) => Promise<UserProfile>;
  claimOrLoginSuperAdmin: (email: string, fullName: string, password: string) => Promise<UserProfile>;
  registerAdmin: (username: string, email: string, fullName: string, password: string, passcode?: string) => Promise<UserProfile>;
  registerSuperAdmin: (username: string, email: string, fullName: string, password: string, passcode?: string) => Promise<UserProfile>;
  upgradeToPro: (billingCycle: 'monthly' | 'lifetime') => Promise<UserProfile>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
  toasts: ToastMessage[];
  dismissToast: (id: number) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(() => Boolean(getInMemoryToken()));
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Register global 401 handler so stale/invalid tokens never linger in UI state
  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setUser(null);
    });
    return () => registerUnauthorizedHandler(null);
  }, []);

  // Hydrate active tab session across refreshes silently
  useEffect(() => {
    const token = getInMemoryToken();
    if (!token) {
      setAuthLoading(false);
      return;
    }
    let active = true;
    api
      .get('/auth/me')
      .then(({ data }) => {
        if (active && data?.user) {
          setUser(data.user);
        }
      })
      .catch(() => {
        if (active) {
          setInMemoryToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setInMemoryToken(data.token);
      setUser(data.user);
      notify(`Welcome back, ${data.user.fullName}`, 'success');
      return data.user as UserProfile;
    } catch (err) {
      const msg = extractApiError(err, 'Unable to sign in');
      notify(msg, 'error');
      throw new Error(msg);
    }
  }, [notify]);

  const register = useCallback(async (username: string, email: string, fullName: string, password: string) => {
    try {
      const { data } = await api.post('/auth/register', { username, email, fullName, password });
      setInMemoryToken(data.token);
      setUser(data.user);
      notify(`Account created for @${data.user.username}`, 'success');
      return data.user as UserProfile;
    } catch (err) {
      const msg = extractApiError(err, 'Registration failed');
      notify(msg, 'error');
      throw new Error(msg);
    }
  }, [notify]);

  const loginDemoStudent = useCallback(async () => {
    try {
      const { data } = await api.post('/auth/demo-student');
      setInMemoryToken(data.token);
      setUser(data.user);
      notify(`Signed in as @${data.user.username}`, 'success');
      return data.user as UserProfile;
    } catch (err) {
      const msg = extractApiError(err, 'Demo sign-in failed');
      notify(msg, 'error');
      throw new Error(msg);
    }
  }, [notify]);

  const claimOrLoginAdmin = useCallback(async (email: string, fullName: string, password: string) => {
    try {
      const { data } = await api.post('/admin/bootstrap-claim', { email, fullName, password });
      setInMemoryToken(data.token);
      setUser(data.user);
      notify('Admin session verified', 'success');
      return data.user as UserProfile;
    } catch (err) {
      const msg = extractApiError(err, 'Admin authentication failed');
      notify(msg, 'error');
      throw new Error(msg);
    }
  }, [notify]);

  const claimOrLoginSuperAdmin = useCallback(async (email: string, fullName: string, password: string) => {
    try {
      const { data } = await api.post('/super-admin/bootstrap-claim', { email, fullName, password });
      setInMemoryToken(data.token);
      setUser(data.user);
      notify('Super Admin session verified', 'success');
      return data.user as UserProfile;
    } catch (err) {
      const msg = extractApiError(err, 'Super Admin authentication failed');
      notify(msg, 'error');
      throw new Error(msg);
    }
  }, [notify]);

  const registerAdmin = useCallback(
    async (username: string, email: string, fullName: string, password: string, passcode?: string) => {
      try {
        const { data } = await api.post('/admin/register', { username, email, fullName, password, passcode });
        setInMemoryToken(data.token);
        setUser(data.user);
        notify(`Admin account ready for @${data.user.username}`, 'success');
        return data.user as UserProfile;
      } catch (err) {
        const msg = extractApiError(err, 'Admin registration failed');
        notify(msg, 'error');
        throw new Error(msg);
      }
    },
    [notify]
  );

  const registerSuperAdmin = useCallback(
    async (username: string, email: string, fullName: string, password: string, passcode?: string) => {
      try {
        const { data } = await api.post('/super-admin/register', { username, email, fullName, password, passcode });
        setInMemoryToken(data.token);
        setUser(data.user);
        notify(`Super Admin account ready for @${data.user.username}`, 'success');
        return data.user as UserProfile;
      } catch (err) {
        const msg = extractApiError(err, 'Super Admin registration failed');
        notify(msg, 'error');
        throw new Error(msg);
      }
    },
    [notify]
  );

  const upgradeToPro = useCallback(async (billingCycle: 'monthly' | 'lifetime') => {
    try {
      const { data } = await api.post('/student/upgrade-plan', { billingCycle });
      setUser(data.user);
      notify(
        billingCycle === 'lifetime'
          ? 'Pro Lifetime Pass activated! All 113 chapters & 6 projects unlocked.'
          : 'Pro Monthly Pass activated! All 113 chapters & 6 projects unlocked.',
        'success'
      );
      return data.user as UserProfile;
    } catch (err) {
      const msg = extractApiError(err, 'Unable to activate Pro plan');
      notify(msg, 'error');
      throw new Error(msg);
    }
  }, [notify]);

  const logout = useCallback(() => {
    setInMemoryToken(null);
    setUser(null);
    notify('Signed out cleanly', 'info');
  }, [notify]);

  const refreshUser = useCallback(async () => {
    if (!getInMemoryToken()) return;
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      // ignore if signed out or token cleared by interceptor
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        authLoading,
        isAuthenticated: Boolean(user),
        isAdmin: isAdminOrHigher(user?.role),
        isSuperAdmin: isSuperAdminRole(user?.role),
        isStandardUser: isStandardUserRole(user?.role),
        login,
        register,
        loginDemoStudent,
        claimOrLoginAdmin,
        claimOrLoginSuperAdmin,
        registerAdmin,
        registerSuperAdmin,
        upgradeToPro,
        logout,
        refreshUser,
        notify,
        toasts,
        dismissToast,
      }}
    >
      {children}
      {/* Toast Notification Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg backdrop-blur-md ${
              t.type === 'success'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/90 dark:text-emerald-100'
                : t.type === 'error'
                  ? 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-500/40 dark:bg-rose-950/90 dark:text-rose-100'
                  : 'border-slate-200 bg-white/95 text-slate-900 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100'
            }`}
          >
            <span>{t.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-xs opacity-70 hover:opacity-100 px-1.5 py-0.5 rounded"
            >
              Dismiss
            </button>
          </div>
        ))}
      </div>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
