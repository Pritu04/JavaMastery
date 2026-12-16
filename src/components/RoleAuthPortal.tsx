import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  GraduationCap,
  KeyRound,
  Lock,
  LogOut,
  Shield,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { UserRole } from '../types/domain';
import { formatPortalRoleLabel, formatRoleLabel, isAdminOrHigher, isSuperAdminRole } from '../utils/accessControl';
import { ForgotPasswordModal } from './ForgotPasswordModal';

export type PortalRoleKey = 'student' | 'admin' | 'super-admin';

interface RoleAuthPortalProps {
  defaultRole?: PortalRoleKey;
  defaultMode?: 'login' | 'register';
  planParam?: string | null;
  billingParam?: 'monthly' | 'lifetime';
  safeNext?: string | null;
  compact?: boolean;
}

const ROLE_TABS: {
  id: PortalRoleKey;
  label: string;
  subtitle: string;
  accentText: string;
  accentBtn: string;
}[] = [
  {
    id: 'student',
    label: 'Student',
    subtitle: 'Courses, guided projects, quizzes & placement PDFs',
    accentText: 'text-sky-600 dark:text-sky-400',
    accentBtn: 'bg-sky-600 text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300',
  },
  {
    id: 'admin',
    label: 'Faculty / Admin',
    subtitle: 'Manage courses, quiz banks & live competition rooms',
    accentText: 'text-indigo-600 dark:text-indigo-400',
    accentBtn: 'bg-indigo-600 text-white hover:bg-indigo-500 dark:bg-indigo-500 dark:hover:bg-indigo-400',
  },
  {
    id: 'super-admin',
    label: 'Super Admin',
    subtitle: 'Govern all roles, Pro plans & platform audit logs',
    accentText: 'text-amber-600 dark:text-amber-400',
    accentBtn: 'bg-amber-500 text-slate-950 hover:bg-amber-400 dark:bg-amber-400 dark:hover:bg-amber-300',
  },
];

export function RoleAuthPortal({
  defaultRole = 'student',
  defaultMode = 'register',
  planParam = null,
  billingParam = 'monthly',
  safeNext = null,
  compact = false,
}: RoleAuthPortalProps) {
  const [roleTab, setRoleTab] = useState<PortalRoleKey>(defaultRole);
  const [mode, setMode] = useState<'login' | 'register'>(defaultMode);

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [passcode, setPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [pendingNotice, setPendingNotice] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);

  const [superStatus, setSuperStatus] = useState<{
    envPasscodeConfigured: boolean;
    superAdminClaimed: boolean;
    superAdminExists?: boolean;
  } | null>(null);

  const {
    user,
    isAdmin,
    isSuperAdmin,
    login,
    register,
    registerAdmin,
    registerSuperAdmin,
    upgradeToPro,
    logout,
  } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    setRoleTab(defaultRole);
  }, [defaultRole]);

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  useEffect(() => {
    api.get('/super-admin/bootstrap-status').then(({ data }) => setSuperStatus(data)).catch(() => {});
  }, []);

  const currentRoleMeta = ROLE_TABS.find((t) => t.id === roleTab) ?? ROLE_TABS[0];

  const superNeedsPasscode = Boolean(
    superStatus && (superStatus.envPasscodeConfigured || superStatus.superAdminClaimed)
  );

  const finishAuthNavigation = async (actualRole: UserRole) => {
    if (planParam === 'pro' && !isAdminOrHigher(actualRole)) {
      await upgradeToPro(billingParam);
    }
    const defaultDest = isSuperAdminRole(actualRole)
      ? '/super-admin'
      : isAdminOrHigher(actualRole)
        ? '/admin'
        : '/dashboard';
    navigate(safeNext || defaultDest, { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setPendingNotice('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const loggedUser = await login(email, password);
        if (roleTab === 'super-admin' && !isSuperAdminRole(loggedUser.role)) {
          setError(
            `Signed in as @${loggedUser.username} (${formatRoleLabel(loggedUser.role)}), which does not have Super Admin privileges.`
          );
          return;
        }
        if (roleTab === 'admin' && !isAdminOrHigher(loggedUser.role)) {
          setError(
            `Signed in as @${loggedUser.username} (${formatRoleLabel(loggedUser.role)}), which does not have Admin privileges.`
          );
          return;
        }
        await finishAuthNavigation(loggedUser.role);
        return;
      }

      if (roleTab === 'student') {
        const outcome = await register(username, email, fullName, password, 'ROLE_USER', mobileNumber);
        if (outcome.pendingApproval) {
          setPendingNotice(
            outcome.message ||
              'Registration submitted! Your Student account is awaiting Super Admin approval before you can sign in.'
          );
          setPassword('');
          setMode('login');
          return;
        }
        await finishAuthNavigation(outcome.user.role);
      } else if (roleTab === 'admin') {
        const outcome = await registerAdmin(username, email, fullName, password, undefined, mobileNumber);
        if (outcome.pendingApproval) {
          setPendingNotice(
            outcome.message ||
              'Faculty / Admin registration submitted! Your account is awaiting Super Admin approval before you can sign in.'
          );
          setPassword('');
          setMode('login');
          return;
        }
        await finishAuthNavigation(outcome.user.role);
      } else {
        const created = await registerSuperAdmin(username, email, fullName, password, passcode, mobileNumber);
        await finishAuthNavigation(created.role);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const renderRoleIcon = (id: PortalRoleKey) => {
    if (id === 'super-admin') return <Crown className="h-3.5 w-3.5 shrink-0" />;
    if (id === 'admin') return <Shield className="h-3.5 w-3.5 shrink-0" />;
    return <GraduationCap className="h-3.5 w-3.5 shrink-0" />;
  };

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white shadow-sm dark:shadow-none dark:border-slate-800 dark:bg-[#0F1624] ${
        compact ? 'p-5 sm:p-6' : 'p-6 sm:p-8'
      }`}
    >
      {/* Active Session Banner */}
      {user && (
        <div className="mb-5 rounded-xl border border-sky-200 bg-sky-50/80 dark:border-sky-400/35 dark:bg-sky-950/25 p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-sky-700 dark:text-sky-300">
                Active Session · {formatPortalRoleLabel(user.role)}
              </p>
              <p className="font-display text-base font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                {user.fullName} <span className="font-normal text-slate-500 dark:text-slate-400">@{user.username}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-950 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-300 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to={safeNext || (isSuperAdmin ? '/super-admin' : isAdmin ? '/admin' : '/dashboard')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0"
            >
              <span>
                {safeNext
                  ? 'Continue to Workspace'
                  : isSuperAdmin
                    ? 'Open Super Admin Console'
                    : isAdmin
                      ? 'Open Faculty / Admin Console'
                      : 'Open Learning Dashboard'}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="mb-4">
        <p className={`text-xs font-semibold ${currentRoleMeta.accentText}`}>
          Role Access · Student, Faculty / Admin &amp; Super Admin
        </p>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
          {mode === 'register'
            ? `Register ${currentRoleMeta.label} Account`
            : `${currentRoleMeta.label} Sign In`}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{currentRoleMeta.subtitle}</p>
      </div>

      {planParam === 'pro' ? (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-900 dark:border-sky-400/40 dark:bg-sky-400/10 dark:text-sky-200">
          <Crown className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
          <span>
            <strong>Pro Full-Stack Pass Selected</strong> ({billingParam === 'lifetime' ? '$129 lifetime' : '$19/mo'}) — activates right after sign-in.
          </span>
        </div>
      ) : safeNext && !user ? (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs text-indigo-900 dark:border-indigo-400/35 dark:bg-indigo-950/30 dark:text-indigo-200">
          <Lock className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
          <span>Sign up or sign in to open your module workspace.</span>
        </div>
      ) : null}

      {/* 3-Tier Role Selector */}
      <div
        role="tablist"
        aria-label="Select account role"
        className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1 mb-3 dark:border-slate-800 dark:bg-[#070A12]"
      >
        {ROLE_TABS.map((tab) => {
          const active = roleTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setRoleTab(tab.id);
                setError('');
              }}
              className={`relative flex items-center justify-center gap-1.5 rounded-lg py-2 px-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'text-slate-900 dark:text-white' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="portal-role-indicator"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-700 dark:bg-[#152036]"
                />
              )}
              <span className={`relative z-10 flex items-center gap-1.5 ${active ? tab.accentText : ''}`}>
                {renderRoleIcon(tab.id)}
                <span>{tab.label}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Sign In / Register Switcher */}
      <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 mb-4 dark:border-slate-800 dark:bg-[#070A12]">
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setError('');
          }}
          className={`rounded-md py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            mode === 'register'
              ? 'bg-white text-slate-900 shadow-xs dark:shadow-none dark:bg-slate-800 dark:text-white'
              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          Register / Sign Up
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setError('');
          }}
          className={`rounded-md py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            mode === 'login'
              ? 'bg-white text-slate-900 shadow-xs dark:shadow-none dark:bg-slate-800 dark:text-white'
              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          Sign In
        </button>
      </div>

      {error && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200">
          <span>{error}</span>
          {mode === 'register' && error.toLowerCase().includes('already registered') && (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className="font-semibold text-[#1463F3] underline hover:no-underline dark:text-sky-300 cursor-pointer whitespace-nowrap"
            >
              Switch to Sign In →
            </button>
          )}
        </div>
      )}

      {pendingNotice && (
        <div role="status" className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <span>{pendingNotice}</span>
        </div>
      )}

      {/* Animated Form Body */}
      <AnimatePresence mode="wait">
        <motion.form
          key={`${roleTab}-${mode}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          onSubmit={handleSubmit}
          className="space-y-3"
        >
          {mode === 'register' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor={`portal-fullname-${compact ? 'c' : 'f'}`} className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Full Name
                </label>
                <input
                  id={`portal-fullname-${compact ? 'c' : 'f'}`}
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={roleTab === 'student' ? 'Aarav Mehta' : roleTab === 'admin' ? 'Prof. Kavita Rao' : 'Platform Owner'}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#070A12] dark:text-white dark:placeholder-slate-500 dark:focus:border-sky-400"
                />
              </div>
              <div>
                <label htmlFor={`portal-username-${compact ? 'c' : 'f'}`} className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Username
                </label>
                <input
                  id={`portal-username-${compact ? 'c' : 'f'}`}
                  type="text"
                  autoComplete="username"
                  required
                  minLength={3}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={roleTab === 'student' ? 'aarav_codes' : roleTab === 'admin' ? 'kavita_admin' : 'owner_sa'}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#070A12] dark:text-white dark:placeholder-slate-500 dark:focus:border-sky-400"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor={`portal-email-${compact ? 'c' : 'f'}`} className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Email Address
            </label>
            <input
              id={`portal-email-${compact ? 'c' : 'f'}`}
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={
                roleTab === 'student'
                  ? 'you@college.edu'
                  : roleTab === 'admin'
                    ? 'admin@javamastery.dev'
                    : 'superadmin@javamastery.dev'
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#070A12] dark:text-white dark:placeholder-slate-500 dark:focus:border-sky-400"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label htmlFor={`portal-mobile-${compact ? 'c' : 'f'}`} className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Mobile Number <span className="font-normal text-slate-400">(for inbuilt password recovery)</span>
              </label>
              <input
                id={`portal-mobile-${compact ? 'c' : 'f'}`}
                type="tel"
                autoComplete="tel"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder="e.g., +91 98765 43210"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#070A12] dark:text-white dark:placeholder-slate-500 dark:focus:border-sky-400"
              />
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label htmlFor={`portal-password-${compact ? 'c' : 'f'}`} className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Password {mode === 'register' && `(${roleTab === 'student' ? '6+' : '8+'} characters)`}
              </label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="text-xs font-semibold text-[#1463F3] hover:underline dark:text-sky-400 cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <input
              id={`portal-password-${compact ? 'c' : 'f'}`}
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={roleTab === 'student' ? 6 : 8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={roleTab === 'student' ? 'Minimum 6 characters' : 'Minimum 8 characters'}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-[#070A12] dark:text-white dark:placeholder-slate-500 dark:focus:border-sky-400"
            />
          </div>

          {mode === 'register' && (roleTab === 'student' || roleTab === 'admin') && (
            <p className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
              <span>Registrations require Super Admin approval before you can sign in.</span>
            </p>
          )}

          {mode === 'register' && roleTab === 'super-admin' && (
            superNeedsPasscode ? (
              <div>
                <label htmlFor={`portal-sa-passcode-${compact ? 'c' : 'f'}`} className="block text-xs font-medium text-amber-700 dark:text-amber-300 mb-1">
                  Super Admin Authorization Passcode
                </label>
                <input
                  id={`portal-sa-passcode-${compact ? 'c' : 'f'}`}
                  type="password"
                  required
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder={superStatus?.envPasscodeConfigured ? 'Enter server SUPER_ADMIN_PASSCODE' : 'Enter existing Super Admin password'}
                  className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none dark:border-amber-400/40 dark:bg-[#070A12] dark:text-white dark:placeholder-slate-500 dark:focus:border-amber-400"
                />
                {superStatus?.envPasscodeConfigured && (
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Matches <code className="font-mono">SUPER_ADMIN_PASSCODE</code> in Settings → Secrets (or clear that secret to register directly).
                  </p>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-amber-700 dark:text-amber-300/90 flex items-center gap-1.5">
                <KeyRound className="h-3.5 w-3.5 shrink-0" />
                <span>First-time Super Admin setup: your password claims platform ownership.</span>
              </p>
            )
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`w-full inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer ${currentRoleMeta.accentBtn}`}
          >
            <span>
              {submitting
                ? 'Authenticating...'
                : mode === 'register'
                  ? `Create ${currentRoleMeta.label} Account`
                  : `Sign In as ${currentRoleMeta.label}`}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </motion.form>
      </AnimatePresence>

      {/* Role Footer Actions */}
      {(roleTab === 'admin' || roleTab === 'super-admin') && (
        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>Prefer the dedicated full-screen console?</span>
          <Link
            to={roleTab === 'super-admin' ? '/super-admin' : '/admin'}
            className={`font-semibold hover:underline ${currentRoleMeta.accentText}`}
          >
            Open {currentRoleMeta.label} Page →
          </Link>
        </div>
      )}

      <ForgotPasswordModal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        initialEmail={email}
        roleHint={roleTab}
        onSuccess={(resetEmail) => {
          setEmail(resetEmail);
          setPassword('');
          setMode('login');
          setError('');
        }}
      />
    </div>
  );
}
