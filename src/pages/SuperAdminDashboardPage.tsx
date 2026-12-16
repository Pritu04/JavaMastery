import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { PasswordResetRequestInfo, RoleAuditLog, UserProfile, UserRole } from '../types/domain';
import { api, ensureArray, extractApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatPortalRoleLabel, isStandardUserRole, isSuperAdminRole } from '../utils/accessControl';
import { FacultyAssignmentsAndCertificates } from '../components/FacultyAssignmentsAndCertificates';
import { ForgotPasswordModal } from '../components/ForgotPasswordModal';

interface SuperAdminStats {
  totalAccounts: number;
  superAdmins: number;
  admins: number;
  users: number;
  proAccounts: number;
  pendingAccounts?: number;
  suspendedAccounts: number;
  totalCompetitions: number;
  totalQuizAttempts: number;
}

export function SuperAdminDashboardPage() {
  const {
    user,
    authLoading,
    isSuperAdmin,
    isAdmin,
    login,
    claimOrLoginSuperAdmin,
    logout,
    notify,
  } = useAuth();

  // Bootstrap status
  const [bootstrap, setBootstrap] = useState<{
    envPasscodeConfigured: boolean;
    superAdminClaimed: boolean;
    superAdminExists?: boolean;
  } | null>(null);
  const [saEmail, setSaEmail] = useState('');
  const [saName, setSaName] = useState('');
  const [saPassword, setSaPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  // Governance data
  const [stats, setStats] = useState<SuperAdminStats | null>(null);
  const [accounts, setAccounts] = useState<UserProfile[]>([]);
  const [resetRequests, setResetRequests] = useState<PasswordResetRequestInfo[]>([]);
  const [auditLogs, setAuditLogs] = useState<RoleAuditLog[]>([]);
  const [emailConfigured, setEmailConfigured] = useState<boolean | null>(null);
  const [testingEmail, setTestingEmail] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [recordsRefreshTick, setRecordsRefreshTick] = useState(0);

  // Directory filters, credential reveal & inline delete confirmation
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'PENDING' | 'ROLE_SUPER_ADMIN' | 'ROLE_ADMIN' | 'ROLE_USER'>('ALL');
  const [busyUserId, setBusyUserId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [showAllPasswords, setShowAllPasswords] = useState(false);
  const [revealedPasswordIds, setRevealedPasswordIds] = useState<Record<number, boolean>>({});
  const [revealedResetEmails, setRevealedResetEmails] = useState<Record<string, boolean>>({});
  const [resetTargetUser, setResetTargetUser] = useState<UserProfile | null>(null);
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resettingPassword, setResettingPassword] = useState(false);

  // Create Account Form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newFullName, setNewFullName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newMobileNumber, setNewMobileNumber] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'ROLE_USER' | 'ROLE_ADMIN' | 'ROLE_SUPER_ADMIN'>('ROLE_USER');
  const [newPlanTier, setNewPlanTier] = useState<'FREE' | 'PRO'>('FREE');
  const [creatingAccount, setCreatingAccount] = useState(false);

  const loadGovernanceData = async () => {
    setLoadingData(true);
    try {
      const { data } = await api.get('/super-admin/overview');
      setStats(data?.stats ?? null);
      if (typeof data?.emailConfigured === 'boolean') {
        setEmailConfigured(data.emailConfigured);
      }
      setAccounts(ensureArray<UserProfile>(data?.users));
      setResetRequests(ensureArray<PasswordResetRequestInfo>(data?.passwordResetRequests));
      setAuditLogs(ensureArray<RoleAuditLog>(data?.auditLogs));
      setRecordsRefreshTick((t) => t + 1);
    } catch (err) {
      notify(extractApiError(err, 'Failed to load Super Admin governance data'), 'error');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    api
      .get('/super-admin/bootstrap-status')
      .then(({ data }) => setBootstrap(data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!authLoading && isSuperAdmin && user?.id) {
      loadGovernanceData();
    }
  }, [authLoading, isSuperAdmin, user?.id]);

  const handleClaimOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const needsFirstClaim = bootstrap && !bootstrap.envPasscodeConfigured && !bootstrap.superAdminClaimed;
      if (!needsFirstClaim) {
        try {
          const logged = await login(saEmail, saPassword);
          if (!isSuperAdminRole(logged.role)) {
            setAuthError(`Account @${logged.username} does not have Super Admin privileges.`);
            return;
          }
          setSaPassword('');
          return;
        } catch (loginErr) {
          const msg = (loginErr as Error).message || '';
          if (msg.toLowerCase().includes('pending') || msg.toLowerCase().includes('declined') || msg.toLowerCase().includes('suspended')) {
            setAuthError(msg);
            return;
          }
          // Fall back to bootstrap-claim check if signing in with primary claimed password or server SUPER_ADMIN_PASSCODE
        }
      }
      await claimOrLoginSuperAdmin(saEmail, saName, saPassword);
      setSaPassword('');
    } catch (err) {
      setAuthError((err as Error).message);
    } finally {
      setAuthSubmitting(false);
    }
  };

  const toggleRevealPassword = (id: number) => {
    setRevealedPasswordIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingAccount(true);
    try {
      const { data } = await api.post('/super-admin/users', {
        fullName: newFullName,
        username: newUsername,
        email: newEmail,
        mobileNumber: newMobileNumber,
        password: newPassword,
        role: newRole,
        planTier: newPlanTier,
      });
      notify(`Created ${formatPortalRoleLabel(data.user.role)} account @${data.user.username}`, 'success');
      setNewFullName('');
      setNewUsername('');
      setNewEmail('');
      setNewMobileNumber('');
      setNewPassword('');
      setShowCreateForm(false);
      await loadGovernanceData();
    } catch (err) {
      notify(extractApiError(err, 'Could not create account'), 'error');
    } finally {
      setCreatingAccount(false);
    }
  };

  const handleRoleChange = async (targetUser: UserProfile, nextRole: 'ROLE_USER' | 'ROLE_ADMIN' | 'ROLE_SUPER_ADMIN') => {
    if (targetUser.role === nextRole) return;
    setBusyUserId(targetUser.id);
    try {
      await api.patch(`/super-admin/users/${targetUser.id}/role`, { role: nextRole });
      notify(`Updated @${targetUser.username} to ${formatPortalRoleLabel(nextRole)}`, 'success');
      await loadGovernanceData();
    } catch (err) {
      notify(extractApiError(err, 'Failed to update user role'), 'error');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleTogglePlan = async (targetUser: UserProfile) => {
    const nextPlan = targetUser.planTier === 'PRO' ? 'FREE' : 'PRO';
    setBusyUserId(targetUser.id);
    try {
      await api.patch(`/super-admin/users/${targetUser.id}/plan`, { planTier: nextPlan });
      notify(`Set @${targetUser.username} plan to ${nextPlan}`, 'success');
      await loadGovernanceData();
    } catch (err) {
      notify(extractApiError(err, 'Failed to update plan tier'), 'error');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleApproveUser = async (targetUser: UserProfile) => {
    setBusyUserId(targetUser.id);
    try {
      await api.post(`/super-admin/users/${targetUser.id}/approve`);
      notify(`Approved @${targetUser.username} — user can now sign in`, 'success');
      await loadGovernanceData();
    } catch (err) {
      notify(extractApiError(err, 'Failed to approve user'), 'error');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRejectUser = async (targetUser: UserProfile) => {
    setBusyUserId(targetUser.id);
    try {
      await api.patch(`/super-admin/users/${targetUser.id}/status`, { status: 'REJECTED' });
      notify(`Declined registration for @${targetUser.username}`, 'info');
      await loadGovernanceData();
    } catch (err) {
      notify(extractApiError(err, 'Failed to decline registration'), 'error');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleToggleStatus = async (targetUser: UserProfile) => {
    const nextStatus = targetUser.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    setBusyUserId(targetUser.id);
    try {
      await api.patch(`/super-admin/users/${targetUser.id}/status`, { status: nextStatus });
      notify(
        nextStatus === 'SUSPENDED' ? `Suspended @${targetUser.username}` : `Activated @${targetUser.username}`,
        'success'
      );
      await loadGovernanceData();
    } catch (err) {
      notify(extractApiError(err, 'Failed to update account status'), 'error');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleDeleteUser = async (targetUser: UserProfile) => {
    setBusyUserId(targetUser.id);
    try {
      await api.delete(`/super-admin/users/${targetUser.id}`);
      notify(`Deleted account @${targetUser.username}`, 'success');
      setConfirmDeleteId(null);
      await loadGovernanceData();
    } catch (err) {
      notify(extractApiError(err, 'Failed to delete account'), 'error');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleDirectPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTargetUser) return;
    setResettingPassword(true);
    try {
      await api.patch(`/super-admin/users/${resetTargetUser.id}/password`, {
        newPassword: resetNewPassword,
      });
      notify(`Updated password for @${resetTargetUser.username}`, 'success');
      setResetTargetUser(null);
      setResetNewPassword('');
      await loadGovernanceData();
    } catch (err) {
      notify(extractApiError(err, 'Could not update password'), 'error');
    } finally {
      setResettingPassword(false);
    }
  };

  const handleGenerateRecoveryCode = async (targetUser: { id: number; username: string; email: string }) => {
    setBusyUserId(targetUser.id);
    try {
      const { data } = await api.post(`/super-admin/users/${targetUser.id}/reset-code`);
      if (data?.emailSent) {
        notify(
          `Generated recovery code for @${targetUser.username}: ${data.recoveryCode} (also emailed to ${targetUser.email})`,
          'success'
        );
      } else {
        notify(
          `Generated recovery code for @${targetUser.username}: ${data.recoveryCode}${
            data?.emailError
              ? ` (${data.emailError})`
              : data?.emailConfigured === false
                ? ' (Email delivery not configured — share code directly)'
                : ''
          }`,
          'success'
        );
      }
      setRevealedResetEmails((prev) => ({ ...prev, [targetUser.email]: true }));
      await loadGovernanceData();
    } catch (err) {
      notify(extractApiError(err, 'Could not generate recovery code'), 'error');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleTestEmailDelivery = async () => {
    setTestingEmail(true);
    try {
      const { data } = await api.post('/super-admin/test-email', {});
      notify(data?.message || 'Test recovery email sent!', 'success');
    } catch (err) {
      notify(extractApiError(err, 'Test email delivery failed'), 'error');
    } finally {
      setTestingEmail(false);
    }
  };

  const pendingAccounts = useMemo(
    () => accounts.filter((acc) => acc.status === 'PENDING'),
    [accounts]
  );

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (roleFilter === 'PENDING' && acc.status !== 'PENDING') return false;
      if (roleFilter === 'ROLE_USER' && !isStandardUserRole(acc.role)) return false;
      if (roleFilter === 'ROLE_ADMIN' && acc.role !== 'ROLE_ADMIN') return false;
      if (roleFilter === 'ROLE_SUPER_ADMIN' && acc.role !== 'ROLE_SUPER_ADMIN') return false;
      if (!q) return true;
      return (
        acc.fullName.toLowerCase().includes(q) ||
        acc.username.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q)
      );
    });
  }, [accounts, searchQuery, roleFilter]);

  if (authLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-[#0F1624] p-8 text-center text-sm text-slate-600 dark:text-slate-400">
          Verifying session...
        </div>
      </div>
    );
  }

  if (!isSuperAdmin) {
    const needsFirstClaim = bootstrap && !bootstrap.envPasscodeConfigured && !bootstrap.superAdminClaimed;
    return (
      <div data-role-theme="super-admin" className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0F1624] p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-[#1463F3] dark:text-sky-400">
              <Crown className="h-4 w-4" />
              <span>SUPER ADMIN GOVERNANCE</span>
            </div>
            {user && (
              <Link
                to={isAdmin ? '/admin' : '/dashboard'}
                className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white whitespace-nowrap shrink-0"
              >
                {isAdmin ? 'Back to Faculty / Admin →' : 'Back to Student →'}
              </Link>
            )}
          </div>

          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {needsFirstClaim ? 'Claim Initial Super Admin' : 'Super Admin Sign-In'}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {needsFirstClaim
              ? 'No Super Admin password has been claimed yet. Choose an 8+ character password to initialize full role, user, and platform governance.'
              : 'Authenticate with the Super Admin passcode or claimed password to manage Faculty / Admins, Students, Pro tiers, and audit logs.'}
          </p>

          {user && user.role !== 'ROLE_SUPER_ADMIN' && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-900 dark:border-blue-500/35 dark:bg-blue-950/35 dark:text-blue-100">
              Signed in as {formatPortalRoleLabel(user.role)} <span className="font-semibold">@{user.username}</span>. Unlocking below elevates this session to Super Admin.
            </div>
          )}

          {authError && (
            <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-950/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-200">
              {authError}
            </div>
          )}

          <form onSubmit={handleClaimOrLogin} className="space-y-4">
            <div>
              <label htmlFor="sa-claim-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Super Admin Email
              </label>
              <input
                id="sa-claim-email"
                name="saEmail"
                type="email"
                autoComplete="email"
                required
                value={saEmail}
                onChange={(e) => setSaEmail(e.target.value)}
                placeholder="Enter Super Admin email"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#090D16] dark:text-white dark:placeholder-slate-500"
              />
            </div>
            {needsFirstClaim && (
              <div>
                <label htmlFor="sa-claim-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Display Name
                </label>
                <input
                  id="sa-claim-name"
                  name="saName"
                  type="text"
                  autoComplete="name"
                  required
                  value={saName}
                  onChange={(e) => setSaName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                />
              </div>
            )}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label htmlFor="sa-claim-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {bootstrap?.envPasscodeConfigured
                    ? 'Account Password or Server SUPER_ADMIN_PASSCODE'
                    : 'Super Admin Password (8+ chars)'}
                </label>
                {!needsFirstClaim && (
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
                id="sa-claim-password"
                name="saPassword"
                type="password"
                autoComplete="current-password"
                required
                minLength={8}
                value={saPassword}
                onChange={(e) => setSaPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
              />
            </div>
            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1463F3] py-2.5 text-sm font-semibold text-white hover:bg-[#0F52D1] disabled:opacity-50 cursor-pointer transition-colors"
            >
              <KeyRound className="h-4 w-4" />
              <span>
                {authSubmitting
                  ? 'Verifying...'
                  : needsFirstClaim
                    ? 'Claim & Enter Super Admin Console'
                    : 'Sign In to Super Admin Console'}
              </span>
            </button>
          </form>

          {bootstrap?.envPasscodeConfigured && !bootstrap?.superAdminExists && (
            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800 pt-3">
              Your server has <code className="font-mono">SUPER_ADMIN_PASSCODE</code> configured in environment secrets. Enter that value above to initialize Super Admin access, or update/clear it in Settings → Secrets.
            </p>
          )}

          <ForgotPasswordModal
            open={forgotOpen}
            onClose={() => setForgotOpen(false)}
            initialEmail={saEmail}
            roleHint="super-admin"
            onSuccess={(resetEmail) => {
              setSaEmail(resetEmail);
              setSaPassword('');
              setAuthError('');
            }}
          />
        </div>
      </div>
    );
  }

  const firstName = user?.fullName?.split(' ')[0] || 'Super';
  const totalAccounts = stats?.totalAccounts ?? accounts.length;
  const proAccounts = stats?.proAccounts ?? 0;
  const proPct = totalAccounts > 0 ? Math.round((proAccounts / totalAccounts) * 100) : 0;

  const ringRadius = 30;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.max(8, proPct) / 100);

  const kpiCards = [
    {
      label: 'Platform Accounts',
      value: `${totalAccounts}`,
      subtext: `${stats?.users ?? 0} Students · ${stats?.admins ?? 0} Faculty/Admins · ${stats?.superAdmins ?? 0} Super`,
      accentBorder: 'border-t-[3px] border-t-emerald-500',
      iconBox: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
      Icon: Users,
      Watermark: ShieldCheck,
    },
    {
      label: 'Pro Subscriptions',
      value: `${proAccounts} Active`,
      subtext: `${proPct}% of registered accounts on Pro`,
      accentBorder: 'border-t-[3px] border-t-[#1463F3]',
      iconBox: 'bg-blue-50 text-[#1463F3] dark:bg-blue-950/50 dark:text-sky-400',
      Icon: Sparkles,
      Watermark: Crown,
    },
    {
      label: 'Governance & Audit',
      value: `${auditLogs.length} Events`,
      subtext: `${stats?.suspendedAccounts ?? 0} suspended account${(stats?.suspendedAccounts ?? 0) === 1 ? '' : 's'} flagged`,
      accentBorder: 'border-t-[3px] border-t-purple-500',
      iconBox: 'bg-purple-50 text-purple-600 dark:bg-purple-950/50 dark:text-purple-400',
      Icon: ShieldAlert,
      Watermark: ShieldAlert,
    },
  ];

  return (
    <div data-role-theme="super-admin" className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8 space-y-6">
      {user?.isDemoPreview && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-100">
          <div className="flex items-start sm:items-center gap-2">
            <Crown className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5 sm:mt-0" />
            <span>
              <strong>Demo Preview Mode (@{user.username})</strong> — Exploring Super Admin Governance in safe read-only mode. Unlock with your server <code className="font-mono">SUPER_ADMIN_PASSCODE</code> to modify live accounts.
            </span>
          </div>
          <button
            type="button"
            onClick={logout}
            className="shrink-0 rounded-lg border border-amber-400/70 bg-white px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-[#090D16] dark:text-amber-200 dark:hover:bg-amber-950/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            Unlock with Passcode
          </button>
        </div>
      )}
      {/* 1. Cobalt-Blue Super Admin Hero Welcome Card */}
      <section
        className="relative overflow-hidden rounded-2xl p-6 sm:p-8 text-white shadow-[0_14px_34px_rgba(13,71,197,0.22)]"
        style={{
          background: 'linear-gradient(135deg, #0D47C5 0%, #155DFC 55%, #0C3EB3 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-4 max-w-2xl">
            <div>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white">
                Welcome back, {firstName}!
              </h2>
              <p className="mt-1.5 text-sm text-blue-100/90 leading-relaxed max-w-xl">
                Full governance authority over Student, Faculty / Admin, and Super Admin accounts, Pro tier grants, and immutable audit trails.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setNewRole('ROLE_USER');
                  setNewPlanTier('FREE');
                  setShowCreateForm(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0D47C5] shadow-xs hover:bg-blue-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <UserPlus className="h-4 w-4" />
                <span>Add Student / Faculty</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/25 backdrop-blur-xs transition-colors whitespace-nowrap"
              >
                <Shield className="h-4 w-4" />
                <span>Faculty / Admin Console</span>
              </Link>
              <a
                href="#assignments-certificates"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/25 backdrop-blur-xs transition-colors whitespace-nowrap"
              >
                <span>Assignments &amp; Certificates</span>
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="rounded-xl border border-white/20 bg-white/12 px-4 py-3 backdrop-blur-xs">
                <span className="block text-[11px] font-medium text-blue-100/85">Governance Role</span>
                <span className="mt-0.5 block font-display text-base font-bold text-white">Super Admin</span>
              </div>
              <div className="rounded-xl border border-white/20 bg-white/12 px-4 py-3 backdrop-blur-xs">
                <span className="block text-[11px] font-medium text-blue-100/85">Total Accounts</span>
                <span className="mt-0.5 block font-mono text-base font-bold text-white tabular-nums">
                  {totalAccounts} Registered
                </span>
              </div>
              <div className="rounded-xl border border-white/20 bg-white/12 px-4 py-3 backdrop-blur-xs">
                <span className="block text-[11px] font-medium text-blue-100/85">Audit History</span>
                <span className="mt-0.5 block font-mono text-base font-bold text-white tabular-nums">
                  {auditLogs.length} Logged
                </span>
              </div>
            </div>
          </div>

          {/* Right Stacked Glass Pro Ratio Card */}
          <div className="relative self-start lg:self-center shrink-0 pr-2 pt-2">
            <div
              aria-hidden="true"
              className="absolute -top-1 right-0 left-3 bottom-3 rounded-2xl border border-white/20 bg-white/10 rotate-3"
            />
            <div className="relative flex items-center gap-4 rounded-2xl border border-white/25 bg-white/15 px-5 py-4 backdrop-blur-md shadow-lg min-w-[215px]">
              <div className="relative h-18 w-18 flex items-center justify-center shrink-0">
                <svg className="h-18 w-18 -rotate-90" viewBox="0 0 76 76" aria-hidden="true">
                  <circle cx="38" cy="38" r={ringRadius} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="6" />
                  <circle
                    cx="38"
                    cy="38"
                    r={ringRadius}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <span className="absolute font-mono text-sm font-bold text-white tabular-nums">{proPct}%</span>
              </div>
              <div>
                <p className="text-[11px] font-medium text-blue-100/90">Pro Adoption</p>
                <p className="font-display text-sm font-bold text-white leading-snug">Platform Active</p>
                <p className="text-[11px] text-blue-100/80 mt-0.5 font-mono tabular-nums">
                  {proAccounts} / {totalAccounts} Pro
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 3 Top-Bordered White KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {kpiCards.map((kpi) => {
          const Icon = kpi.Icon;
          const Watermark = kpi.Watermark;
          return (
            <div
              key={kpi.label}
              className={`relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-[#0F1624] ${kpi.accentBorder}`}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">{kpi.label}</p>
                <span className={`inline-flex h-8 w-8 items-center justify-center rounded-xl shrink-0 ${kpi.iconBox}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                {kpi.value}
              </p>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{kpi.subtext}</p>
              <Watermark
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-3 -right-2 h-20 w-20 text-slate-900/[0.04] dark:text-white/[0.04]"
              />
            </div>
          );
        })}
      </div>

      {/* 3. Two-Column Section: Role Distribution & Provisioning (Left) + Royal-Blue Account Info (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-[#0F1624] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Role Distribution &amp; Provisioning
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Create Student, Faculty / Admin, or Super Admin accounts and govern privileges
              </p>
            </div>
            <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[10px] font-bold tracking-wider text-[#1463F3] uppercase dark:border-blue-500/35 dark:bg-blue-950/40 dark:text-sky-300">
              SUPER ADMIN
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#090D16]">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">Students</span>
              <span className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 block tabular-nums">
                {stats?.users ?? 0}
              </span>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#090D16]">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">Faculty / Admins</span>
              <span className="mt-1 font-mono text-2xl font-bold text-[#1463F3] dark:text-sky-400 block tabular-nums">
                {stats?.admins ?? 0}
              </span>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#090D16]">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">Super Admins</span>
              <span className="mt-1 font-mono text-2xl font-bold text-purple-600 dark:text-purple-400 block tabular-nums">
                {stats?.superAdmins ?? 0}
              </span>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1463F3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F52D1] transition-colors cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>{showCreateForm ? 'Hide Provision Form' : 'Provision New Account'}</span>
            </button>
            <a href="#audit-log" className="text-xs font-semibold text-[#1463F3] hover:underline dark:text-sky-400">
              Jump to Audit Log ({auditLogs.length}) →
            </a>
          </div>
        </section>

        {/* Right: Royal-Blue My Account Information Card */}
        <aside
          className="lg:col-span-5 rounded-2xl p-6 text-white shadow-[0_14px_32px_rgba(10,27,90,0.22)]"
          style={{
            background: 'linear-gradient(155deg, #0D2D8A 0%, #091B5A 100%)',
          }}
        >
          <h2 className="font-display text-lg font-bold text-white">My Account Information</h2>
          <p className="text-xs text-blue-200/80 mt-0.5">Your registered Super Admin governance details</p>

          <dl className="mt-5 divide-y divide-white/10 text-xs sm:text-sm">
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-blue-200/80">Full Name</dt>
              <dd className="font-semibold text-white text-right truncate">{user?.fullName}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-blue-200/80">Username</dt>
              <dd className="font-mono font-semibold text-white text-right">@{user?.username}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-blue-200/80">Email</dt>
              <dd className="font-medium text-white text-right truncate">{user?.email}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-blue-200/80">Role</dt>
              <dd className="font-semibold text-sky-300 text-right">{formatPortalRoleLabel(user?.role)}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-blue-200/80">Authority</dt>
              <dd className="font-semibold text-emerald-300 text-right">Full RBAC &amp; Audit</dd>
            </div>
          </dl>
          <div className="mt-4 pt-3 border-t border-white/10 flex justify-end">
            <Link
              to="/profile#change-password"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-200 hover:text-white transition-colors"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Change My Password →</span>
            </Link>
          </div>
        </aside>
      </div>

      {/* Pending Approvals Queue (Only Super Admin sees Email ID, Password, and Approve/Decline controls) */}
      <section className="rounded-2xl border border-amber-200 bg-amber-50/60 shadow-2xs dark:border-amber-500/35 dark:bg-amber-950/15 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
              <Clock className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Pending Registration Approvals ({pendingAccounts.length})
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Registered Email IDs and passwords are visible only to Super Admin. Approve accounts so users can sign in.
              </p>
            </div>
          </div>
          {pendingAccounts.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAllPasswords((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-50 dark:border-amber-500/40 dark:bg-[#090D16] dark:text-amber-200 cursor-pointer"
            >
              {showAllPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>{showAllPasswords ? 'Hide Passwords' : 'Reveal Passwords'}</span>
            </button>
          )}
        </div>

        {pendingAccounts.length === 0 ? (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            No pending Student or Faculty registrations right now. New self-registrations will appear here for approval.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-amber-200/80 bg-white dark:border-amber-500/25 dark:bg-[#0F1624]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
                <tr>
                  <th className="py-2.5 px-3">Applicant</th>
                  <th className="py-2.5 px-3">Requested Role</th>
                  <th className="py-2.5 px-3">Email ID</th>
                  <th className="py-2.5 px-3">Registered Password</th>
                  <th className="py-2.5 px-3 text-right">Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                {pendingAccounts.map((acc) => {
                  const isBusy = busyUserId === acc.id;
                  const revealed = showAllPasswords || Boolean(revealedPasswordIds[acc.id]);
                  return (
                    <tr key={acc.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900 dark:text-white">{acc.fullName}</div>
                        <div className="text-slate-500 dark:text-slate-400 font-mono">@{acc.username}</div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-800 dark:text-slate-200">
                        {formatPortalRoleLabel(acc.role)}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-800 dark:text-slate-200">{acc.email}</td>
                      <td className="py-3 px-3">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-mono text-slate-800 dark:text-slate-200">
                            {revealed ? acc.registeredPassword || 'Unavailable' : '••••••••'}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleRevealPassword(acc.id)}
                            aria-label={revealed ? `Hide password for ${acc.username}` : `Show password for ${acc.username}`}
                            className="rounded-md p-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                          >
                            {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleApproveUser(acc)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRejectUser(acc)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-300 disabled:opacity-50 cursor-pointer"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Decline</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteUser(acc)}
                            aria-label={`Delete pending ${acc.username}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-slate-600 hover:border-rose-400 hover:text-rose-600 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Active Password Reset Requests & Email Delivery Diagnostics */}
      <section className="rounded-2xl border border-indigo-200 bg-indigo-50/60 shadow-2xs dark:border-indigo-500/35 dark:bg-indigo-950/20 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <KeyRound className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Password Reset Requests ({resetRequests.length})
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Inbuilt Email &amp; Mobile password recovery is active without Secrets. Recovery codes for all requests also appear here for instant Super Admin support.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-300 whitespace-nowrap shrink-0">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Inbuilt Recovery Active</span>
            </span>
            {emailConfigured && (
              <button
                type="button"
                disabled={testingEmail}
                onClick={handleTestEmailDelivery}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50 dark:border-indigo-500/40 dark:bg-[#0F1624] dark:text-indigo-300 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>{testingEmail ? 'Sending Test...' : 'Test Optional Email'}</span>
              </button>
            )}
          </div>
        </div>

        {resetRequests.length === 0 ? (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            No active password reset requests right now. When a Student, Faculty / Admin, or Super Admin uses Forgot Password, their recovery status appears here.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-indigo-200/80 bg-white dark:border-indigo-500/25 dark:bg-[#0F1624]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
                <tr>
                  <th className="py-2.5 px-3">Account</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Registered Email</th>
                  <th className="py-2.5 px-3">One-Time Recovery Code</th>
                  <th className="py-2.5 px-3">Email Delivery</th>
                  <th className="py-2.5 px-3">Expires</th>
                  <th className="py-2.5 px-3 text-right">Recovery Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                {resetRequests.map((reqItem) => {
                  const isRevealed = Boolean(revealedResetEmails[reqItem.email]);
                  const matchedAccount = accounts.find((a) => a.id === reqItem.userId);
                  const isBusy = busyUserId === reqItem.userId;
                  return (
                    <tr key={reqItem.email} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900 dark:text-white">{reqItem.fullName}</div>
                        <div className="font-mono text-slate-500 dark:text-slate-400">@{reqItem.username}</div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-800 dark:text-slate-200">
                        {formatPortalRoleLabel(reqItem.role)}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono text-slate-800 dark:text-slate-200">{reqItem.email}</div>
                        {reqItem.mobileNumber && (
                          <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {reqItem.mobileNumber}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-mono font-bold tracking-wider text-[#1463F3] dark:text-sky-300">
                            {isRevealed ? reqItem.recoveryCode || 'Unavailable' : '••••••••'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedResetEmails((prev) => ({
                                ...prev,
                                [reqItem.email]: !prev[reqItem.email],
                              }))
                            }
                            aria-label={isRevealed ? `Hide recovery code for ${reqItem.username}` : `Show recovery code for ${reqItem.username}`}
                            className="rounded-md p-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                          >
                            {isRevealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          </button>
                          {reqItem.recoveryCode && (
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(reqItem.recoveryCode || '').catch(() => {});
                                notify(`Copied recovery code for @${reqItem.username}`, 'info');
                              }}
                              aria-label={`Copy recovery code for ${reqItem.username}`}
                              className="rounded-md p-1 text-slate-500 hover:text-[#1463F3] dark:text-slate-400 dark:hover:text-sky-300 cursor-pointer"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${
                            reqItem.emailSent
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300'
                          }`}
                        >
                          {reqItem.emailSent ? 'Emailed' : 'Manual'}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {new Date(reqItem.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleGenerateRecoveryCode({
                                id: reqItem.userId,
                                username: reqItem.username,
                                email: reqItem.email,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/40 dark:bg-indigo-950/40 dark:text-indigo-300 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                          >
                            <Mail className="h-3 w-3" />
                            <span>New &amp; Email</span>
                          </button>
                          {matchedAccount && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setResetTargetUser(matchedAccount);
                                setResetNewPassword('');
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 font-semibold text-slate-700 hover:border-[#1463F3] hover:text-[#1463F3] dark:border-slate-700 dark:text-slate-300 whitespace-nowrap cursor-pointer"
                            >
                              <KeyRound className="h-3 w-3" />
                              <span>Set Pass</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 4. Accounts & Role Assignments Table */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-[#0F1624] p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Accounts, Credentials &amp; Role Assignments
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Add or delete Student &amp; Faculty accounts, inspect Email IDs and passwords (Super Admin only), approve registrations, and manage roles.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start">
            <button
              type="button"
              onClick={() => setShowAllPasswords((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-200 cursor-pointer"
            >
              {showAllPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>{showAllPasswords ? 'Hide Passwords' : 'Show Passwords'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setNewRole('ROLE_USER');
                setNewPlanTier('FREE');
                setShowCreateForm(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-300 cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Add Student</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setNewRole('ROLE_ADMIN');
                setNewPlanTier('PRO');
                setShowCreateForm(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1463F3] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F52D1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Add Faculty</span>
            </button>
          </div>
        </div>

        {/* Create Account Inline Panel */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateAccount}
            className="rounded-xl border border-blue-200 bg-blue-50/50 dark:border-blue-500/30 dark:bg-blue-950/20 p-5 space-y-4"
          >
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Provision New Account</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label htmlFor="sa-new-fullname" className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Full Name
                </label>
                <input
                  id="sa-new-fullname"
                  type="text"
                  required
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="e.g., Priya Verma"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="sa-new-username" className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Username
                </label>
                <input
                  id="sa-new-username"
                  type="text"
                  required
                  minLength={3}
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="e.g., priya_faculty"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="sa-new-email" className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Email Address
                </label>
                <input
                  id="sa-new-email"
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="priya@javamastery.dev"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="sa-new-mobile" className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Mobile Number (Optional)
                </label>
                <input
                  id="sa-new-mobile"
                  type="tel"
                  value={newMobileNumber}
                  onChange={(e) => setNewMobileNumber(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="sa-new-password" className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Password ({newRole === 'ROLE_USER' ? '6+' : '8+'} chars)
                </label>
                <input
                  id="sa-new-password"
                  type="password"
                  required
                  minLength={newRole === 'ROLE_USER' ? 6 : 8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum password length"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="sa-new-role" className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Assigned Role
                </label>
                <select
                  id="sa-new-role"
                  value={newRole}
                  onChange={(e) => {
                    const r = e.target.value as 'ROLE_USER' | 'ROLE_ADMIN' | 'ROLE_SUPER_ADMIN';
                    setNewRole(r);
                    if (r !== 'ROLE_USER') setNewPlanTier('PRO');
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                >
                  <option value="ROLE_USER">Student</option>
                  <option value="ROLE_ADMIN">Faculty / Admin</option>
                  <option value="ROLE_SUPER_ADMIN">Super Admin</option>
                </select>
              </div>
              <div>
                <label htmlFor="sa-new-plan" className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">
                  Plan Tier
                </label>
                <select
                  id="sa-new-plan"
                  value={newPlanTier}
                  onChange={(e) => setNewPlanTier(e.target.value as 'FREE' | 'PRO')}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                >
                  <option value="FREE">FREE</option>
                  <option value="PRO">PRO</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingAccount}
                className="rounded-xl bg-[#1463F3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F52D1] disabled:opacity-50 cursor-pointer"
              >
                {creatingAccount ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </form>
        )}

        {/* Search & Role Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search accounts"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, @username, or email..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-[#1463F3] focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                { id: 'ALL', label: 'All' },
                { id: 'PENDING', label: `Pending (${pendingAccounts.length})` },
                { id: 'ROLE_SUPER_ADMIN', label: 'Super Admin' },
                { id: 'ROLE_ADMIN', label: 'Faculty / Admin' },
                { id: 'ROLE_USER', label: 'Student' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoleFilter(tab.id)}
                className={`rounded-xl px-3 py-1.5 font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  roleFilter === tab.id
                    ? 'bg-[#1463F3] text-white'
                    : 'text-slate-600 border border-slate-200 hover:text-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Accounts Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
              <tr>
                <th className="py-2.5 px-3">Account</th>
                <th className="py-2.5 px-3">Email ID &amp; Password (Super Admin)</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3">Plan</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">XP</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
              {loadingData && accounts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 dark:text-slate-400">
                    Loading platform accounts...
                  </td>
                </tr>
              ) : filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 dark:text-slate-400">
                    No matching accounts found.
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((acc) => {
                  const isSelf = acc.id === user?.id;
                  const normalizedSelectRole: UserRole =
                    acc.role === 'ROLE_STUDENT' ? 'ROLE_USER' : acc.role;
                  const isBusy = busyUserId === acc.id;
                  const isPending = acc.status === 'PENDING';
                  const isRejected = acc.status === 'REJECTED';
                  const isSuspended = acc.status === 'SUSPENDED';
                  const revealed = showAllPasswords || Boolean(revealedPasswordIds[acc.id]);

                  return (
                    <tr key={acc.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {acc.fullName}{' '}
                          <span className="font-normal text-slate-500 dark:text-slate-400">@{acc.username}</span>
                          {isSelf && <span className="ml-2 text-[#1463F3] dark:text-sky-400 font-semibold">(You)</span>}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono text-slate-700 dark:text-slate-300">{acc.email}</div>
                        {acc.mobileNumber && (
                          <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{acc.mobileNumber}</div>
                        )}
                        <div className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <span>Pass:</span>
                          <span className="font-mono text-slate-800 dark:text-slate-200">
                            {acc.registeredPassword
                              ? revealed
                                ? acc.registeredPassword
                                : '••••••••'
                              : 'Protected'}
                          </span>
                          {acc.registeredPassword && (
                            <button
                              type="button"
                              onClick={() => toggleRevealPassword(acc.id)}
                              aria-label={revealed ? `Hide password for ${acc.username}` : `Show password for ${acc.username}`}
                              className="rounded p-0.5 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                            >
                              {revealed ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <select
                          aria-label={`Role for ${acc.username}`}
                          disabled={isSelf || isBusy}
                          value={normalizedSelectRole}
                          onChange={(e) =>
                            handleRoleChange(
                              acc,
                              e.target.value as 'ROLE_USER' | 'ROLE_ADMIN' | 'ROLE_SUPER_ADMIN'
                            )
                          }
                          className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white disabled:opacity-60"
                        >
                          <option value="ROLE_USER">Student</option>
                          <option value="ROLE_ADMIN">Faculty / Admin</option>
                          <option value="ROLE_SUPER_ADMIN">Super Admin</option>
                        </select>
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleTogglePlan(acc)}
                          className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            acc.planTier === 'PRO'
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:border-emerald-500 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'border-slate-300 bg-slate-50 text-slate-700 hover:border-blue-500 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-300'
                          }`}
                        >
                          {acc.planTier ?? 'FREE'}
                        </button>
                      </td>
                      <td className="py-3 px-3">
                        {isPending ? (
                          <span className="inline-flex items-center rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-800 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-300 whitespace-nowrap shrink-0">
                            PENDING
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={isSelf || isBusy}
                            onClick={() => handleToggleStatus(acc)}
                            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer ${
                              isSuspended || isRejected
                                ? 'border-rose-300 bg-rose-50 text-rose-700 hover:border-rose-500 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-300'
                                : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:border-amber-500 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-300'
                            }`}
                          >
                            {isRejected ? 'DECLINED' : isSuspended ? 'SUSPENDED' : 'ACTIVE'}
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                        {acc.xpPoints}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {isSelf ? (
                          <Link
                            to="/profile#change-password"
                            className="text-xs font-semibold text-[#1463F3] hover:underline dark:text-sky-400"
                          >
                            Change Password
                          </Link>
                        ) : confirmDeleteId === acc.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteUser(acc)}
                              className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-500 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-slate-300 px-2.5 py-1 text-slate-700 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {isPending && (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleApproveUser(acc)}
                                  aria-label={`Approve ${acc.username}`}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Approve</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleRejectUser(acc)}
                                  aria-label={`Decline ${acc.username}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-300 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  <span>Decline</span>
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setResetTargetUser(acc);
                                setResetNewPassword('');
                              }}
                              aria-label={`Reset password for ${acc.username}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-slate-600 hover:border-[#1463F3] hover:text-[#1463F3] dark:border-slate-800 dark:text-slate-400 dark:hover:border-sky-400/50 dark:hover:text-sky-300 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                              <span>Reset Pass</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(acc.id)}
                              aria-label={`Delete ${acc.username}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-slate-600 hover:border-rose-400 hover:text-rose-600 dark:border-slate-800 dark:text-slate-400 dark:hover:border-rose-500/50 dark:hover:text-rose-300 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {resetTargetUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sa-reset-user-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0F1624] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#1463F3] dark:text-sky-400">
                  Super Admin Password Recovery
                </p>
                <h3 id="sa-reset-user-title" className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  Reset Password · @{resetTargetUser.username}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{resetTargetUser.email}</p>
              </div>
              <button
                type="button"
                aria-label="Close reset dialog"
                onClick={() => setResetTargetUser(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleDirectPasswordReset} className="space-y-3">
              <div>
                <label htmlFor="sa-direct-reset-pass" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Set New Password Directly ({resetTargetUser.role === 'ROLE_USER' ? '6+' : '8+'} chars)
                </label>
                <input
                  id="sa-direct-reset-pass"
                  type="text"
                  required
                  minLength={resetTargetUser.role === 'ROLE_USER' ? 6 : 8}
                  value={resetNewPassword}
                  onChange={(e) => setResetNewPassword(e.target.value)}
                  placeholder="Enter new password for user"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  disabled={resetTargetUser.status !== 'ACTIVE'}
                  onClick={async () => {
                    const target = resetTargetUser;
                    setResetTargetUser(null);
                    await handleGenerateRecoveryCode(target);
                  }}
                  className="rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/40 dark:bg-indigo-950/30 dark:text-indigo-300 disabled:opacity-50 cursor-pointer"
                >
                  Generate Recovery Code Instead
                </button>
                <button
                  type="submit"
                  disabled={resettingPassword}
                  className="rounded-xl bg-[#1463F3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F52D1] disabled:opacity-50 cursor-pointer"
                >
                  {resettingPassword ? 'Saving...' : 'Save New Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Privilege & Role Audit Log */}
      <section
        id="audit-log"
        className="rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-[#0F1624] p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
            <ShieldAlert className="h-4 w-4" />
          </span>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Privilege &amp; Role Audit Log
          </h2>
        </div>

        {auditLogs.length === 0 ? (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            No role or account changes recorded yet. Changes to roles, plans, or account status appear here automatically.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
                <tr>
                  <th className="py-2.5 px-3">Time</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Actor</th>
                  <th className="py-2.5 px-3">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                {auditLogs.map((log) => {
                  const actionTone =
                    log.action.includes('DELETE') || log.action.includes('STATUS')
                      ? 'text-rose-700 dark:text-rose-300'
                      : log.action.includes('PLAN')
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : log.action.includes('ROLE')
                          ? 'text-[#1463F3] dark:text-sky-300'
                          : 'text-purple-700 dark:text-purple-300';
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className={`py-2.5 px-3 font-mono font-semibold whitespace-nowrap ${actionTone}`}>{log.action}</td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">{log.actorEmail}</td>
                      <td className="py-2.5 px-3 text-slate-900 dark:text-white">{log.detail}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 6. Student Assignment Submissions, All-Student Records Matrix & Certificates */}
      <div id="assignments-certificates">
        <FacultyAssignmentsAndCertificates refreshTrigger={recordsRefreshTick} />
      </div>
    </div>
  );
}
