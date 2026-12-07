import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRightLeft,
  Bell,
  Crown,
  KeyRound,
  LogOut,
  Search,
  Shield,
  ShieldAlert,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { RoleAuditLog, UserProfile, UserRole } from '../types/domain';
import { api, ensureArray, extractApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatRoleLabel, isStandardUserRole } from '../utils/accessControl';
import { ROLE_THEMES } from '../utils/roleTheme';

interface SuperAdminStats {
  totalAccounts: number;
  superAdmins: number;
  admins: number;
  users: number;
  proAccounts: number;
  suspendedAccounts: number;
  totalCompetitions: number;
  totalQuizAttempts: number;
}

export function SuperAdminDashboardPage() {
  const { user, authLoading, isSuperAdmin, isAdmin, claimOrLoginSuperAdmin, loginDemoStudent, logout, notify } =
    useAuth();
  const navigate = useNavigate();
  const theme = ROLE_THEMES['super-admin'];

  // Bootstrap status
  const [bootstrap, setBootstrap] = useState<{ envPasscodeConfigured: boolean; superAdminClaimed: boolean } | null>(null);
  const [saEmail, setSaEmail] = useState('superadmin@javamastery.dev');
  const [saName, setSaName] = useState('Super Administrator');
  const [saPassword, setSaPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Governance data
  const [stats, setStats] = useState<SuperAdminStats | null>(null);
  const [accounts, setAccounts] = useState<UserProfile[]>([]);
  const [auditLogs, setAuditLogs] = useState<RoleAuditLog[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dismissedNotice, setDismissedNotice] = useState(false);

  // Directory filters & inline delete confirmation
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'ROLE_SUPER_ADMIN' | 'ROLE_ADMIN' | 'ROLE_USER'>('ALL');
  const [busyUserId, setBusyUserId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Create Account Form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newFullName, setNewFullName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'ROLE_USER' | 'ROLE_ADMIN' | 'ROLE_SUPER_ADMIN'>('ROLE_ADMIN');
  const [newPlanTier, setNewPlanTier] = useState<'FREE' | 'PRO'>('PRO');
  const [creatingAccount, setCreatingAccount] = useState(false);

  const loadGovernanceData = async () => {
    setLoadingData(true);
    try {
      const { data } = await api.get('/super-admin/overview');
      setStats(data?.stats ?? null);
      setAccounts(ensureArray<UserProfile>(data?.users));
      setAuditLogs(ensureArray<RoleAuditLog>(data?.auditLogs));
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
      await claimOrLoginSuperAdmin(saEmail, saName, saPassword);
      setSaPassword('');
    } catch (err) {
      setAuthError((err as Error).message);
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingAccount(true);
    try {
      const { data } = await api.post('/super-admin/users', {
        fullName: newFullName,
        username: newUsername,
        email: newEmail,
        password: newPassword,
        role: newRole,
        planTier: newPlanTier,
      });
      notify(`Created ${formatRoleLabel(data.user.role)} account @${data.user.username}`, 'success');
      setNewFullName('');
      setNewUsername('');
      setNewEmail('');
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
      notify(`Updated @${targetUser.username} to ${formatRoleLabel(nextRole)}`, 'success');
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

  const handleToggleStatus = async (targetUser: UserProfile) => {
    const nextStatus = targetUser.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    setBusyUserId(targetUser.id);
    try {
      await api.patch(`/super-admin/users/${targetUser.id}/status`, { status: nextStatus });
      notify(
        nextStatus === 'SUSPENDED' ? `Suspended @${targetUser.username}` : `Reactivated @${targetUser.username}`,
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

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accounts.filter((acc) => {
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
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-8 text-center text-sm text-slate-600 dark:text-slate-400">
          Verifying session...
        </div>
      </div>
    );
  }

  if (!isSuperAdmin) {
    const needsFirstClaim = bootstrap && !bootstrap.envPasscodeConfigured && !bootstrap.superAdminClaimed;
    return (
      <div data-role-theme="super-admin" className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
        <div className={`w-full max-w-md rounded-2xl border shadow-sm dark:shadow-none p-6 sm:p-8 space-y-5 ${theme.gateCard}`}>
          <div className="flex items-center justify-between gap-3">
            <div className={`flex items-center gap-2 text-xs font-semibold ${theme.gateEyebrow}`}>
              <Crown className="h-4 w-4" />
              <span>SUPER ADMIN GOVERNANCE</span>
            </div>
            {user && (
              <Link
                to={isAdmin ? '/admin' : '/dashboard'}
                className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white whitespace-nowrap shrink-0"
              >
                {isAdmin ? 'Back to Admin →' : 'Back to Dashboard →'}
              </Link>
            )}
          </div>

          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {needsFirstClaim ? 'Claim Initial Super Admin' : 'Super Admin Sign-In'}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {needsFirstClaim
              ? 'No Super Admin password has been claimed yet. Choose an 8+ character password to initialize full role, user, and platform governance.'
              : 'Authenticate with the Super Admin passcode or claimed password to manage Admins, Users, Pro tiers, and audit logs.'}
          </p>

          {user && user.role !== 'ROLE_SUPER_ADMIN' && (
            <div className={`rounded-lg border px-3.5 py-2.5 text-xs ${theme.gateNotice}`}>
              Signed in as {formatRoleLabel(user.role)} <span className="font-semibold">@{user.username}</span>. Unlocking below elevates this session to Super Admin.
            </div>
          )}

          {authError && (
            <div role="alert" className="rounded-lg border border-rose-300 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-950/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-200">
              {authError}
            </div>
          )}

          <form onSubmit={handleClaimOrLogin} className="space-y-4">
            {needsFirstClaim && (
              <>
                <div>
                  <label htmlFor="sa-claim-email" className="block text-xs text-slate-700 dark:text-slate-300 mb-1">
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
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="sa-claim-name" className="block text-xs text-slate-700 dark:text-slate-300 mb-1">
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
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
                  />
                </div>
              </>
            )}
            <div>
              <label htmlFor="sa-claim-password" className="block text-xs text-slate-700 dark:text-slate-300 mb-1">
                {bootstrap?.envPasscodeConfigured ? 'Server SUPER_ADMIN_PASSCODE' : 'Super Admin Password (8+ chars)'}
              </label>
              <input
                id="sa-claim-password"
                name="saPassword"
                type="password"
                autoComplete="current-password"
                required
                minLength={8}
                value={saPassword}
                onChange={(e) => setSaPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
              />
            </div>
            <button
              type="submit"
              disabled={authSubmitting}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold disabled:opacity-50 cursor-pointer ${theme.gateButton}`}
            >
              <KeyRound className="h-4 w-4" />
              <span>
                {authSubmitting
                  ? 'Verifying...'
                  : needsFirstClaim
                    ? 'Claim & Enter Super Admin Console'
                    : 'Unlock Super Admin Console'}
              </span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  const handleSwitchToUser = async () => {
    try {
      await loginDemoStudent();
      navigate('/dashboard');
    } catch {
      // handled by notify
    }
  };

  const metricCards = stats
    ? [
        {
          label: 'Total Accounts',
          val: stats.totalAccounts,
          card: 'border-indigo-300/90 bg-gradient-to-br from-indigo-50 to-blue-50/85 dark:border-indigo-500/40 dark:from-[#121638] dark:to-[#0E1A36]',
          tone: 'text-indigo-700 dark:text-indigo-300',
        },
        {
          label: 'Super Admins',
          val: stats.superAdmins,
          card: 'border-purple-300/90 bg-gradient-to-br from-purple-50 to-fuchsia-50/85 dark:border-purple-500/40 dark:from-[#230D38] dark:to-[#280D30]',
          tone: 'text-purple-800 dark:text-fuchsia-300',
        },
        {
          label: 'Admins',
          val: stats.admins,
          card: 'border-emerald-300/90 bg-gradient-to-br from-emerald-50 to-teal-50/85 dark:border-emerald-500/40 dark:from-[#07241D] dark:to-[#082226]',
          tone: 'text-emerald-800 dark:text-emerald-300',
        },
        {
          label: 'Users',
          val: stats.users,
          card: 'border-sky-300/90 bg-gradient-to-br from-sky-50 to-cyan-50/85 dark:border-sky-500/40 dark:from-[#082038] dark:to-[#08242E]',
          tone: 'text-sky-800 dark:text-sky-300',
        },
        {
          label: 'Pro Accounts',
          val: stats.proAccounts,
          card: 'border-amber-300/90 bg-gradient-to-br from-amber-50 to-orange-50/85 dark:border-amber-500/40 dark:from-[#291707] dark:to-[#27110D]',
          tone: 'text-amber-700 dark:text-amber-300',
        },
        {
          label: 'Suspended',
          val: stats.suspendedAccounts,
          card: 'border-rose-300/90 bg-gradient-to-br from-rose-50 to-pink-50/85 dark:border-rose-500/40 dark:from-[#2A0E1B] dark:to-[#270D21]',
          tone: 'text-rose-700 dark:text-rose-300',
        },
      ]
    : [];

  return (
    <div data-role-theme="super-admin" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Highlighted Super Admin Governance Banner */}
      <section className={`rounded-2xl border p-6 sm:p-7 shadow-sm dark:shadow-none ${theme.heroSection}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${theme.heroIconBox}`}>
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <p className={`text-xs font-semibold ${theme.heroEyebrow}`}>
                Super Admin Governance · @{user?.username}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
                Welcome back, {user?.fullName || 'Super Administrator'}
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                Full authority over platform roles, Pro plan grants, account suspensions, and immutable privilege audit trails.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:border-emerald-500 hover:bg-emerald-50 dark:border-emerald-500/40 dark:bg-[#07241D] dark:text-emerald-300 dark:hover:border-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Admin Console</span>
            </Link>
            <button
              type="button"
              onClick={handleSwitchToUser}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-white px-3.5 py-2 text-xs font-semibold text-sky-800 hover:border-sky-500 hover:bg-sky-50 dark:border-sky-500/40 dark:bg-[#0B1C2E] dark:text-sky-300 dark:hover:border-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              <span>Switch to User View</span>
            </button>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/auth');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </section>

      {/* Distinct Rose/Amber Security & Governance Notification Banner */}
      {!dismissedNotice && (
        <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs shadow-xs dark:shadow-none ${theme.notificationCard}`}>
          <div className="flex items-center gap-3 min-w-0">
            <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${theme.notificationIcon}`}>
              <Bell className="h-4 w-4" />
            </span>
            <p className="font-medium leading-snug">
              Governance Alert:{' '}
              {stats && stats.suspendedAccounts > 0
                ? `${stats.suspendedAccounts} suspended account${stats.suspendedAccounts === 1 ? '' : 's'} flagged and ${auditLogs.length} privilege audit event${auditLogs.length === 1 ? '' : 's'} logged.`
                : `${stats?.proAccounts ?? 0} Pro accounts active across ${stats?.totalAccounts ?? accounts.length} total accounts · ${auditLogs.length} audit log events tracked.`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="#audit-log"
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${theme.notificationAction}`}
            >
              View Audit Log
            </a>
            <button
              type="button"
              onClick={() => setDismissedNotice(true)}
              className="text-xs font-semibold opacity-75 hover:opacity-100 px-2 py-1 rounded cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Role & Platform Summary Metrics */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 font-mono tabular-nums">
          {metricCards.map((m) => (
            <div key={m.label} className={`rounded-xl border p-4 shadow-xs dark:shadow-none ${m.card}`}>
              <span className="text-xs font-sans font-medium text-slate-700 dark:text-slate-300 block">{m.label}</span>
              <span className={`text-2xl font-bold mt-1.5 block ${m.tone}`}>{m.val}</span>
            </div>
          ))}
        </div>
      )}

      {/* User & Role Directory */}
      <section className={`rounded-2xl border bg-white shadow-xs dark:shadow-none dark:bg-[#130C1B] p-6 space-y-5 ${theme.panelBorder}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Accounts &amp; Role Assignments</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Promote Users to Admin or Super Admin, grant Pro access, or suspend compromised accounts.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${theme.heroPrimaryButton}`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>{showCreateForm ? 'Close Form' : 'Create Account'}</span>
            </button>
          </div>
        </div>

        {/* Create Account Inline Panel */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateAccount}
            className="rounded-xl border border-purple-300/80 bg-purple-50/60 dark:border-purple-500/30 dark:bg-purple-950/20 p-5 space-y-4"
          >
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Provision New Account</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label htmlFor="sa-new-fullname" className="block text-slate-600 dark:text-slate-400 mb-1">
                  Full Name
                </label>
                <input
                  id="sa-new-fullname"
                  type="text"
                  required
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="e.g., Priya Verma"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#0B1120] dark:text-white dark:placeholder-slate-500"
                />
              </div>
              <div>
                <label htmlFor="sa-new-username" className="block text-slate-600 dark:text-slate-400 mb-1">
                  Username
                </label>
                <input
                  id="sa-new-username"
                  type="text"
                  required
                  minLength={3}
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="e.g., priya_admin"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#0B1120] dark:text-white dark:placeholder-slate-500"
                />
              </div>
              <div>
                <label htmlFor="sa-new-email" className="block text-slate-600 dark:text-slate-400 mb-1">
                  Email Address
                </label>
                <input
                  id="sa-new-email"
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="priya@javamastery.dev"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#0B1120] dark:text-white dark:placeholder-slate-500"
                />
              </div>
              <div>
                <label htmlFor="sa-new-password" className="block text-slate-600 dark:text-slate-400 mb-1">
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
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#0B1120] dark:text-white dark:placeholder-slate-500"
                />
              </div>
              <div>
                <label htmlFor="sa-new-role" className="block text-slate-600 dark:text-slate-400 mb-1">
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
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#0B1120] dark:text-white"
                >
                  <option value="ROLE_USER">User</option>
                  <option value="ROLE_ADMIN">Admin</option>
                  <option value="ROLE_SUPER_ADMIN">Super Admin</option>
                </select>
              </div>
              <div>
                <label htmlFor="sa-new-plan" className="block text-slate-600 dark:text-slate-400 mb-1">
                  Plan Tier
                </label>
                <select
                  id="sa-new-plan"
                  value={newPlanTier}
                  onChange={(e) => setNewPlanTier(e.target.value as 'FREE' | 'PRO')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#0B1120] dark:text-white"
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
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingAccount}
                className={`rounded-lg px-4 py-2 text-xs font-semibold disabled:opacity-50 cursor-pointer ${theme.heroPrimaryButton}`}
              >
                {creatingAccount ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </form>
        )}

        {/* Search & Role Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Search accounts"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, @username, or email..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-purple-500 focus:outline-none dark:border-slate-700 dark:bg-[#060913] dark:text-white dark:placeholder-slate-500 dark:focus:border-purple-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                { id: 'ALL', label: 'All' },
                { id: 'ROLE_SUPER_ADMIN', label: 'Super Admin' },
                { id: 'ROLE_ADMIN', label: 'Admin' },
                { id: 'ROLE_USER', label: 'User' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoleFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  roleFilter === tab.id
                    ? `${theme.filterActive} border`
                    : 'text-slate-600 border border-transparent hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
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
            <thead className={`border-b ${theme.tableHeader}`}>
              <tr>
                <th className="py-2.5 px-3">Account</th>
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
                  <td colSpan={6} className="py-8 text-center text-slate-500 dark:text-slate-400">
                    Loading platform accounts...
                  </td>
                </tr>
              ) : filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 dark:text-slate-400">
                    No matching accounts found.
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((acc) => {
                  const isSelf = acc.id === user?.id;
                  const normalizedSelectRole: UserRole =
                    acc.role === 'ROLE_STUDENT' ? 'ROLE_USER' : acc.role;
                  const isBusy = busyUserId === acc.id;
                  const isSuspended = acc.status === 'SUSPENDED';

                  return (
                    <tr key={acc.id} className={theme.tableRowHover}>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {acc.fullName}{' '}
                          <span className="font-normal text-slate-500 dark:text-slate-400">@{acc.username}</span>
                          {isSelf && <span className="ml-2 text-purple-700 dark:text-purple-300 font-medium">(You)</span>}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 mt-0.5">{acc.email}</div>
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
                          className="rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white disabled:opacity-60"
                        >
                          <option value="ROLE_USER">User</option>
                          <option value="ROLE_ADMIN">Admin</option>
                          <option value="ROLE_SUPER_ADMIN">Super Admin</option>
                        </select>
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleTogglePlan(acc)}
                          className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            acc.planTier === 'PRO'
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:border-emerald-500 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:border-emerald-400'
                              : 'border-slate-300 bg-slate-50 text-slate-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-[#060913] dark:text-slate-300 dark:hover:border-cyan-400'
                          }`}
                        >
                          {acc.planTier ?? 'FREE'}
                        </button>
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          onClick={() => handleToggleStatus(acc)}
                          className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer ${
                            isSuspended
                              ? 'border-rose-300 bg-rose-50 text-rose-700 hover:border-rose-500 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:border-rose-400'
                              : 'border-slate-300 bg-slate-50 text-slate-700 hover:border-amber-500 dark:border-slate-700 dark:bg-[#060913] dark:text-slate-200 dark:hover:border-amber-400'
                          }`}
                        >
                          {isSuspended ? 'SUSPENDED' : 'ACTIVE'}
                        </button>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                        {acc.xpPoints}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {isSelf ? (
                          <span className="text-slate-400 dark:text-slate-500">Protected</span>
                        ) : confirmDeleteId === acc.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteUser(acc)}
                              className="rounded bg-rose-600 px-2 py-1 font-semibold text-white hover:bg-rose-500 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-slate-300 px-2 py-1 text-slate-700 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(acc.id)}
                            aria-label={`Delete ${acc.username}`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-slate-600 hover:border-rose-400 hover:text-rose-600 dark:border-slate-800 dark:text-slate-400 dark:hover:border-rose-500/50 dark:hover:text-rose-300 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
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

      {/* Privilege Audit Log */}
      <section id="audit-log" className="rounded-2xl border border-rose-200/85 bg-white shadow-xs dark:shadow-none dark:border-rose-500/30 dark:bg-[#160B12] p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/15 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300">
            <ShieldAlert className="h-4 w-4" />
          </span>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Privilege &amp; Role Audit Log</h2>
        </div>

        {auditLogs.length === 0 ? (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            No role or account changes recorded yet. Changes to roles, plans, or account status appear here automatically.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-rose-200/80 bg-rose-50/75 text-rose-950 dark:border-rose-500/25 dark:bg-rose-950/25 dark:text-rose-200">
                <tr>
                  <th className="py-2.5 px-3">Time</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Actor</th>
                  <th className="py-2.5 px-3">Detail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                {auditLogs.map((log) => {
                  const actionTone = log.action.includes('DELETE') || log.action.includes('STATUS')
                    ? 'text-rose-700 dark:text-rose-300'
                    : log.action.includes('PLAN')
                      ? 'text-indigo-700 dark:text-indigo-300'
                      : log.action.includes('ROLE')
                        ? 'text-purple-700 dark:text-purple-300'
                        : 'text-fuchsia-700 dark:text-fuchsia-300';
                  return (
                    <tr key={log.id} className="hover:bg-rose-50/40 dark:hover:bg-rose-950/20">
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
    </div>
  );
}
