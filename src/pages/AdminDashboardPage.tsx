import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRightLeft,
  Bell,
  BookOpenCheck,
  Crown,
  LogOut,
  Play,
  PlusCircle,
  Shield,
  StopCircle,
  Swords,
  Users,
} from 'lucide-react';
import { ALL_TOPICS } from '../data/curriculum';
import { CompetitionSummary } from '../types/domain';
import { api, ensureArray, extractApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatRoleLabel } from '../utils/accessControl';
import { ROLE_THEMES } from '../utils/roleTheme';

export function AdminDashboardPage() {
  const { user, authLoading, isAdmin, isSuperAdmin, claimOrLoginAdmin, loginDemoStudent, logout, notify } = useAuth();
  const navigate = useNavigate();
  const theme = ROLE_THEMES.admin;

  // Bootstrap status
  const [bootstrap, setBootstrap] = useState<{ envPasscodeConfigured: boolean; adminClaimed: boolean } | null>(null);
  const [adminEmail, setAdminEmail] = useState('admin@javamastery.dev');
  const [adminName, setAdminName] = useState('Platform Admin');
  const [adminPassword, setAdminPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Admin workspace data
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [competitions, setCompetitions] = useState<CompetitionSummary[]>([]);
  const [dismissedNotice, setDismissedNotice] = useState(false);

  // Create Competition Form
  const [compTitle, setCompTitle] = useState('');
  const [compTopicId, setCompTopicId] = useState(ALL_TOPICS[0].id);
  const [compDiff, setCompDiff] = useState<'EASY' | 'MEDIUM' | 'HARD'>('MEDIUM');
  const [compTimer, setCompTimer] = useState(18);
  const [compMax, setCompMax] = useState(50);

  // Add Question Form
  const [qTopicId, setQTopicId] = useState(ALL_TOPICS[0].id);
  const [qPrompt, setQPrompt] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctLabel, setCorrectLabel] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [qExplanation, setQExplanation] = useState('');

  const loadAdminData = async () => {
    try {
      const [ov, comps] = await Promise.all([
        api.get('/admin/overview'),
        api.get<CompetitionSummary[]>('/competitions'),
      ]);
      setStats(ov.data?.stats);
      setUsers(ensureArray(ov.data?.users));
      setCompetitions(ensureArray<CompetitionSummary>(comps.data));
    } catch (err) {
      notify(extractApiError(err, 'Failed to load admin overview'), 'error');
    }
  };

  useEffect(() => {
    api.get('/admin/bootstrap-status').then(({ data }) => setBootstrap(data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!authLoading && isAdmin && user?.id) {
      loadAdminData();
    }
  }, [authLoading, isAdmin, user?.id]);

  const handleClaimOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      await claimOrLoginAdmin(adminEmail, adminName, adminPassword);
      setAdminPassword('');
    } catch (err) {
      setAuthError((err as Error).message);
    }
  };

  const handleCreateCompetition = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/admin/competitions', {
        title: compTitle,
        topicId: compTopicId,
        difficulty: compDiff,
        questionTimerSeconds: compTimer,
        maxParticipants: compMax,
      });
      notify(`Created room ${data.roomCode}`, 'success');
      setCompTitle('');
      loadAdminData();
    } catch (err) {
      notify(extractApiError(err, 'Failed to create competition'), 'error');
    }
  };

  const handleStartComp = async (id: number) => {
    try {
      await api.post(`/admin/competitions/${id}/start`);
      notify('Live competition launched!', 'success');
      loadAdminData();
    } catch (err) {
      notify(extractApiError(err, 'Could not start competition'), 'error');
    }
  };

  const handleEndComp = async (id: number) => {
    try {
      await api.post(`/admin/competitions/${id}/end`);
      notify('Competition ended & winners finalized', 'success');
      loadAdminData();
    } catch (err) {
      notify(extractApiError(err, 'Could not end competition'), 'error');
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/questions', {
        topicId: qTopicId,
        prompt: qPrompt,
        difficulty: 'MEDIUM',
        optionA: optA,
        optionB: optB,
        optionC: optC,
        optionD: optD,
        correctLabel,
        explanation: qExplanation,
      });
      notify('Question added to topic quiz bank', 'success');
      setQPrompt(''); setOptA(''); setOptB(''); setOptC(''); setOptD(''); setQExplanation('');
    } catch (err) {
      notify(extractApiError(err, 'Failed to add question'), 'error');
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-8 text-center text-sm text-slate-600 dark:text-slate-400">
          Verifying session...
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    const needsFirstClaim = bootstrap && !bootstrap.envPasscodeConfigured && !bootstrap.adminClaimed;
    return (
      <div data-role-theme="admin" className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
        <div className={`w-full max-w-md rounded-2xl border shadow-sm dark:shadow-none p-6 sm:p-8 space-y-5 ${theme.gateCard}`}>
          <div className="flex items-center justify-between">
            <div className={`flex items-center gap-2 text-xs font-semibold ${theme.gateEyebrow}`}>
              <Shield className="h-4 w-4" />
              <span>SECURED ADMIN CONSOLE</span>
            </div>
            {user && (
              <Link to="/dashboard" className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">
                Back to Student →
              </Link>
            )}
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {needsFirstClaim ? 'Claim Initial Admin Access' : 'Admin Sign-In'}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {needsFirstClaim
              ? 'No administrator password has been claimed yet. Choose an 8+ character password to lock and initialize the Admin Console.'
              : 'Enter the administrator passcode or claimed password to manage competitions, quizzes, and students.'}
          </p>

          {user && !isAdmin && (
            <div className={`rounded-lg border px-3.5 py-2.5 text-xs ${theme.gateNotice}`}>
              Currently signed in as {formatRoleLabel(user.role)} <span className="font-semibold">@{user.username}</span>. Unlocking below will switch your session to Admin.
            </div>
          )}

          {authError && (
            <div className="rounded-lg border border-rose-300 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-950/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-200">
              {authError}
            </div>
          )}

          <form onSubmit={handleClaimOrLogin} className="space-y-4">
            {needsFirstClaim && (
              <>
                <div>
                  <label htmlFor="admin-claim-email" className="block text-xs text-slate-700 dark:text-slate-300 mb-1">Admin Email</label>
                  <input
                    id="admin-claim-email"
                    name="adminEmail"
                    type="email"
                    autoComplete="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="admin-claim-name" className="block text-xs text-slate-700 dark:text-slate-300 mb-1">Display Name</label>
                  <input
                    id="admin-claim-name"
                    name="adminName"
                    type="text"
                    autoComplete="name"
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
                  />
                </div>
              </>
            )}
            <div>
              <label htmlFor="admin-claim-password" className="block text-xs text-slate-700 dark:text-slate-300 mb-1">
                {bootstrap?.envPasscodeConfigured ? 'Server ADMIN_PASSCODE' : 'Admin Password (8+ chars)'}
              </label>
              <input
                id="admin-claim-password"
                name="adminPassword"
                type="password"
                autoComplete="current-password"
                required
                minLength={8}
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
              />
            </div>
            <button
              type="submit"
              className={`w-full rounded-lg py-2.5 text-sm font-semibold cursor-pointer ${theme.gateButton}`}
            >
              {needsFirstClaim ? 'Claim & Enter Admin Console' : 'Unlock Admin Console'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const handleSwitchToStudent = async () => {
    try {
      await loginDemoStudent();
      navigate('/dashboard');
    } catch {
      // handled by AuthContext notify
    }
  };

  const liveRoomsCount = competitions.filter((c) => c.status === 'LIVE').length;
  const upcomingRoomsCount = competitions.filter((c) => c.status === 'UPCOMING').length;

  const adminMetricCards = stats
    ? [
        {
          label: 'Total Users',
          val: stats.totalStudents,
          card: 'border-emerald-300/90 bg-gradient-to-br from-emerald-50 to-teal-50/85 dark:border-emerald-500/40 dark:from-[#07241D] dark:to-[#082226]',
          valClass: 'text-emerald-700 dark:text-emerald-300',
        },
        {
          label: 'Tutorials',
          val: stats.totalTutorials,
          card: 'border-sky-300/90 bg-gradient-to-br from-sky-50 to-cyan-50/85 dark:border-sky-500/40 dark:from-[#082036] dark:to-[#08242D]',
          valClass: 'text-sky-700 dark:text-sky-300',
        },
        {
          label: 'Topic Quizzes',
          val: stats.totalQuizzes,
          card: 'border-violet-300/90 bg-gradient-to-br from-violet-50 to-purple-50/85 dark:border-violet-500/40 dark:from-[#1B1238] dark:to-[#201134]',
          valClass: 'text-violet-700 dark:text-violet-300',
        },
        {
          label: 'Competitions',
          val: stats.totalCompetitions,
          card: 'border-amber-300/90 bg-gradient-to-br from-amber-50 to-orange-50/85 dark:border-amber-500/40 dark:from-[#291707] dark:to-[#27120D]',
          valClass: 'text-amber-700 dark:text-amber-300',
        },
        {
          label: 'Projects',
          val: stats.totalProjects,
          card: 'border-indigo-300/90 bg-gradient-to-br from-indigo-50 to-blue-50/85 dark:border-indigo-500/40 dark:from-[#12173B] dark:to-[#0E1A36]',
          valClass: 'text-indigo-700 dark:text-indigo-300',
        },
        {
          label: 'Quiz Attempts',
          val: stats.totalQuizAttempts,
          card: 'border-rose-300/90 bg-gradient-to-br from-rose-50 to-pink-50/85 dark:border-rose-500/40 dark:from-[#2A0E1C] dark:to-[#240D20]',
          valClass: 'text-rose-700 dark:text-rose-300',
        },
      ]
    : [];

  return (
    <div data-role-theme="admin" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Highlighted Admin Command Header */}
      <section className={`rounded-2xl border p-6 sm:p-7 shadow-sm dark:shadow-none ${theme.heroSection}`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${theme.heroIconBox}`}>
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <p className={`text-xs font-semibold ${theme.heroEyebrow}`}>
                Operations &amp; Arena Command · {formatRoleLabel(user?.role)} (@{user?.username})
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
                Welcome back, {user?.fullName || 'Administrator'}
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                Launch live BattleZone rooms, expand topic question banks, and monitor active learners ({liveRoomsCount} live · {upcomingRoomsCount} upcoming rooms).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/super-admin"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isSuperAdmin
                  ? 'border-purple-300 bg-purple-50 text-purple-800 hover:border-purple-400 dark:border-purple-500/40 dark:bg-purple-950/40 dark:text-purple-300 dark:hover:border-purple-400'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-purple-400 hover:text-purple-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-purple-400 dark:hover:text-purple-300'
              }`}
            >
              <Crown className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
              <span>Super Admin</span>
            </Link>
            <button
              type="button"
              onClick={handleSwitchToStudent}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${theme.heroSecondaryButton}`}
            >
              <ArrowRightLeft className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-300" />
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

      {/* Distinct Indigo/Violet Admin Operations Notification Banner */}
      {!dismissedNotice && (
        <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs shadow-xs dark:shadow-none ${theme.notificationCard}`}>
          <div className="flex items-center gap-3 min-w-0">
            <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${theme.notificationIcon}`}>
              <Bell className="h-4 w-4" />
            </span>
            <p className="font-medium leading-snug">
              Operations Notice:{' '}
              {liveRoomsCount > 0 || upcomingRoomsCount > 0
                ? `${liveRoomsCount} live BattleZone room${liveRoomsCount === 1 ? '' : 's'} running and ${upcomingRoomsCount} upcoming room${upcomingRoomsCount === 1 ? '' : 's'} queued for launch.`
                : `All arenas are currently idle. Create a new BattleZone room or add fresh questions to keep learners engaged.`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/arena"
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${theme.notificationAction}`}
            >
              Open Arena Lobby
            </Link>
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

      {/* Distinct Colored Operational Stats Grid */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 font-mono tabular-nums">
          {adminMetricCards.map((s) => (
            <div key={s.label} className={`rounded-xl border p-4 shadow-xs dark:shadow-none ${s.card}`}>
              <span className="text-xs font-sans font-medium text-slate-700 dark:text-slate-300 block">{s.label}</span>
              <span className={`text-2xl font-bold mt-1.5 block ${s.valClass}`}>{s.val}</span>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Create & Control Competitions */}
        <section className={`lg:col-span-6 rounded-2xl border bg-white shadow-xs dark:shadow-none dark:bg-[#091514] p-6 space-y-5 ${theme.panelBorder}`}>
          <div className="flex items-center gap-2.5">
            <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${theme.panelIcon}`}>
              <Swords className="h-4 w-4" />
            </span>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Create BattleZone Competition</h2>
          </div>

          <form onSubmit={handleCreateCompetition} className="space-y-3 text-xs">
            <input
              id="admin-comp-title"
              name="compTitle"
              aria-label="Competition title"
              type="text"
              required
              value={compTitle}
              onChange={(e) => setCompTitle(e.target.value)}
              placeholder="Competition title (e.g., Weekend Java Streams Sprint)"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-[#060E0D] dark:text-white dark:placeholder-slate-500"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                id="admin-comp-topic"
                name="compTopicId"
                aria-label="Competition topic"
                value={compTopicId}
                onChange={(e) => setCompTopicId(e.target.value)}
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#060C11] dark:text-white"
              >
                {ALL_TOPICS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.courseSlug})
                  </option>
                ))}
              </select>
              <select
                id="admin-comp-difficulty"
                name="compDiff"
                aria-label="Competition difficulty"
                value={compDiff}
                onChange={(e) => setCompDiff(e.target.value as any)}
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#060C11] dark:text-white"
              >
                <option value="EASY">EASY</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HARD">HARD</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="admin-comp-timer" className="text-slate-600 dark:text-slate-400 block mb-1">Seconds / Question</label>
                <input
                  id="admin-comp-timer"
                  name="compTimer"
                  type="number"
                  min={10}
                  max={45}
                  value={compTimer}
                  onChange={(e) => setCompTimer(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#060C11] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="admin-comp-max" className="text-slate-600 dark:text-slate-400 block mb-1">Max Participants</label>
                <input
                  id="admin-comp-max"
                  name="compMax"
                  type="number"
                  min={2}
                  max={500}
                  value={compMax}
                  onChange={(e) => setCompMax(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#060C11] dark:text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 font-semibold cursor-pointer ${theme.heroPrimaryButton}`}
            >
              <PlusCircle className="h-4 w-4" />
              <span>Create Competition Room</span>
            </button>
          </form>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Manage Rooms</h3>
            {competitions.map((c) => (
              <div
                key={c.id}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
                  c.status === 'LIVE'
                    ? 'border-emerald-300 bg-emerald-50/75 dark:border-emerald-500/40 dark:bg-emerald-950/25'
                    : c.status === 'UPCOMING'
                      ? 'border-indigo-200 bg-indigo-50/60 dark:border-indigo-500/30 dark:bg-indigo-950/20'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#060C11]'
                }`}
              >
                <div>
                  <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300 mr-2">{c.roomCode}</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{c.title}</span>
                  <span
                    className={`ml-2 font-semibold ${
                      c.status === 'LIVE'
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : c.status === 'UPCOMING'
                          ? 'text-indigo-700 dark:text-indigo-300'
                          : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    ({c.status})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Link to={`/arena/${c.id}`} className="font-medium text-indigo-700 dark:text-indigo-300 hover:underline">
                    Open Room
                  </Link>
                  {c.status === 'UPCOMING' && (
                    <button
                      type="button"
                      onClick={() => handleStartComp(c.id)}
                      className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-white font-semibold hover:bg-emerald-500 cursor-pointer"
                    >
                      <Play className="h-3 w-3" /> Start
                    </button>
                  )}
                  {c.status === 'LIVE' && (
                    <button
                      type="button"
                      onClick={() => handleEndComp(c.id)}
                      className="inline-flex items-center gap-1 rounded bg-rose-600 px-2.5 py-1 text-white font-semibold hover:bg-rose-500 cursor-pointer"
                    >
                      <StopCircle className="h-3 w-3" /> End
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Add Custom Quiz Question */}
        <section className="lg:col-span-6 rounded-2xl border border-indigo-200/85 bg-white shadow-xs dark:shadow-none dark:border-indigo-500/30 dark:bg-[#0E1226] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-700 dark:bg-indigo-400/15 dark:text-indigo-300">
              <BookOpenCheck className="h-4 w-4" />
            </span>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Add Question to Quiz Bank</h2>
          </div>

          <form onSubmit={handleAddQuestion} className="space-y-3 text-xs">
            <select
              id="admin-q-topic"
              name="qTopicId"
              aria-label="Question topic"
              value={qTopicId}
              onChange={(e) => setQTopicId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#060C11] dark:text-white"
            >
              {ALL_TOPICS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.courseSlug})
                </option>
              ))}
            </select>
            <input
              id="admin-q-prompt"
              name="qPrompt"
              aria-label="Question prompt"
              type="text"
              required
              value={qPrompt}
              onChange={(e) => setQPrompt(e.target.value)}
              placeholder="Question prompt"
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#060915] dark:text-white dark:placeholder-slate-500"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input id="admin-q-opt-a" name="optA" aria-label="Option A" type="text" required value={optA} onChange={(e) => setOptA(e.target.value)} placeholder="Option A" className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#060915] dark:text-white dark:placeholder-slate-500" />
              <input id="admin-q-opt-b" name="optB" aria-label="Option B" type="text" required value={optB} onChange={(e) => setOptB(e.target.value)} placeholder="Option B" className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#060915] dark:text-white dark:placeholder-slate-500" />
              <input id="admin-q-opt-c" name="optC" aria-label="Option C" type="text" required value={optC} onChange={(e) => setOptC(e.target.value)} placeholder="Option C" className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#060915] dark:text-white dark:placeholder-slate-500" />
              <input id="admin-q-opt-d" name="optD" aria-label="Option D" type="text" required value={optD} onChange={(e) => setOptD(e.target.value)} placeholder="Option D" className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#060915] dark:text-white dark:placeholder-slate-500" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                id="admin-q-correct"
                name="correctLabel"
                aria-label="Correct option"
                value={correctLabel}
                onChange={(e) => setCorrectLabel(e.target.value as any)}
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#060915] dark:text-white"
              >
                <option value="A">Correct: A</option>
                <option value="B">Correct: B</option>
                <option value="C">Correct: C</option>
                <option value="D">Correct: D</option>
              </select>
              <input
                id="admin-q-explanation"
                name="qExplanation"
                aria-label="Question explanation"
                type="text"
                value={qExplanation}
                onChange={(e) => setQExplanation(e.target.value)}
                placeholder="Explanation shown after submission"
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#060915] dark:text-white dark:placeholder-slate-500"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-500 dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-400 cursor-pointer"
            >
              Save Question
            </button>
          </form>
        </section>
      </div>

      {/* User Directory */}
      <section className={`rounded-2xl border bg-white shadow-xs dark:shadow-none dark:bg-[#091514] p-6 ${theme.panelBorder}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${theme.panelIcon}`}>
              <Users className="h-4 w-4" />
            </span>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Registered Accounts</h2>
          </div>
          <Link to="/super-admin" className="text-xs font-semibold text-purple-700 hover:text-purple-800 dark:text-purple-300 dark:hover:text-purple-200">
            {isSuperAdmin ? 'Manage Roles & Permissions →' : 'Super Admin Governance →'}
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className={`border-b ${theme.tableHeader}`}>
              <tr>
                <th className="py-2.5 px-3">Account</th>
                <th className="py-2.5 px-3">Email</th>
                <th className="py-2.5 px-3">Role</th>
                <th className="py-2.5 px-3">Plan</th>
                <th className="py-2.5 px-3 text-right">Level</th>
                <th className="py-2.5 px-3 text-right">XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
              {users.map((u) => (
                <tr key={u.id} className={theme.tableRowHover}>
                  <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                    {u.fullName} <span className="font-normal text-slate-500 dark:text-slate-400">(@{u.username})</span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{u.email}</td>
                  <td
                    className={`py-2.5 px-3 font-semibold ${
                      u.role === 'ROLE_SUPER_ADMIN'
                        ? 'text-purple-700 dark:text-purple-300'
                        : u.role === 'ROLE_ADMIN'
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-sky-700 dark:text-sky-300'
                    }`}
                  >
                    {formatRoleLabel(u.role)}
                  </td>
                  <td className="py-2.5 px-3 font-mono font-semibold text-indigo-700 dark:text-indigo-300">{u.planTier ?? 'FREE'}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">{u.currentLevel}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{u.xpPoints}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
