import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AlertTriangle, Bell, CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { UserProfile } from '../types/domain';
import {
  api,
  extractApiError,
  getInMemoryToken,
  registerUnauthorizedHandler,
  setInMemoryToken,
} from '../services/api';

import { isAdminOrHigher, isStandardUserRole, isSuperAdminRole } from '../utils/accessControl';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastMessage {
  id: number;
  type: ToastType;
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
  loginDemoFaculty: () => Promise<UserProfile>;
  loginDemoSuperAdmin: () => Promise<UserProfile>;
  claimOrLoginAdmin: (email: string, fullName: string, password: string) => Promise<UserProfile>;
  claimOrLoginSuperAdmin: (email: string, fullName: string, password: string) => Promise<UserProfile>;
  registerAdmin: (username: string, email: string, fullName: string, password: string, passcode?: string) => Promise<UserProfile>;
  registerSuperAdmin: (username: string, email: string, fullName: string, password: string, passcode?: string) => Promise<UserProfile>;
  upgradeToPro: (billingCycle: 'monthly' | 'lifetime') => Promise<UserProfile>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  notify: (text: string, type?: ToastType) => void;
  toasts: ToastMessage[];
  dismissToast: (id: number) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(() => Boolean(getInMemoryToken()));
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: ToastType = 'info') => {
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

  const loginDemoFaculty = useCallback(async () => {
    try {
      const { data } = await api.post('/auth/demo-faculty');
      setInMemoryToken(data.token);
      setUser(data.user);
      notify(`Signed in as Faculty / Admin (@${data.user.username})`, 'success');
      return data.user as UserProfile;
    } catch (err) {
      const msg = extractApiError(err, 'Demo Faculty sign-in failed');
      notify(msg, 'error');
      throw new Error(msg);
    }
  }, [notify]);

  const loginDemoSuperAdmin = useCallback(async () => {
    try {
      const { data } = await api.post('/auth/demo-super-admin');
      setInMemoryToken(data.token);
      setUser(data.user);
      notify(`Signed in as Super Admin (@${data.user.username})`, 'success');
      return data.user as UserProfile;
    } catch (err) {
      const msg = extractApiError(err, 'Demo Super Admin sign-in failed');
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
        loginDemoFaculty,
        loginDemoSuperAdmin,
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
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((t) => {
          const styles =
            t.type === 'success'
              ? {
                  card: 'border-emerald-300 bg-emerald-50 text-emerald-950 shadow-emerald-900/10 dark:border-emerald-400/50 dark:bg-[#07261D] dark:text-emerald-50',
                  iconWrap: 'bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300',
                  label: 'Success',
                  Icon: CheckCircle2,
                }
              : t.type === 'error'
                ? {
                    card: 'border-rose-300 bg-rose-50 text-rose-950 shadow-rose-900/10 dark:border-rose-500/50 dark:bg-[#2B0B14] dark:text-rose-50',
                    iconWrap: 'bg-rose-500/15 text-rose-700 dark:bg-rose-400/20 dark:text-rose-300',
                    label: 'Action Required',
                    Icon: ShieldAlert,
                  }
                : t.type === 'warning'
                  ? {
                      card: 'border-amber-300 bg-amber-50 text-amber-950 shadow-amber-900/10 dark:border-amber-400/50 dark:bg-[#271B06] dark:text-amber-50',
                      iconWrap: 'bg-amber-500/15 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300',
                      label: 'Warning',
                      Icon: AlertTriangle,
                    }
                  : {
                      card: 'border-indigo-300 bg-indigo-50 text-indigo-950 shadow-indigo-900/10 dark:border-indigo-400/50 dark:bg-[#101836] dark:text-indigo-50',
                      iconWrap: 'bg-indigo-500/15 text-indigo-700 dark:bg-indigo-400/20 dark:text-indigo-300',
                      label: 'Notification',
                      Icon: Bell,
                    };
          const ToastIcon = styles.Icon;

          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start justify-between gap-3 rounded-xl border px-3.5 py-3 text-sm shadow-lg backdrop-blur-md ${styles.card}`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${styles.iconWrap}`}>
                  <ToastIcon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider opacity-75">{styles.label}</p>
                  <p className="text-xs sm:text-sm font-medium leading-snug mt-0.5">{t.text}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(t.id)}
                className="rounded-lg p-1 opacity-65 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
