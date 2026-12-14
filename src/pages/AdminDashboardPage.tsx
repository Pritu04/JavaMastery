import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpenCheck,
  Crown,
  Play,
  PlusCircle,
  Shield,
  ShieldCheck,
  StopCircle,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { ALL_TOPICS } from '../data/curriculum';
import { CompetitionSummary } from '../types/domain';
import { api, ensureArray, extractApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatPortalRoleLabel } from '../utils/accessControl';
import { FacultyAssignmentsAndCertificates } from '../components/FacultyAssignmentsAndCertificates';

export function AdminDashboardPage() {
  const { user, authLoading, isAdmin, isSuperAdmin, claimOrLoginAdmin, loginDemoStudent, loginDemoFaculty, logout, notify } = useAuth();
  const navigate = useNavigate();

  // Bootstrap status
  const [bootstrap, setBootstrap] = useState<{ envPasscodeConfigured: boolean; adminClaimed: boolean } | null>(null);
  const [adminEmail, setAdminEmail] = useState('faculty@javamastery.dev');
  const [adminName, setAdminName] = useState('Faculty Administrator');
  const [adminPassword, setAdminPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Faculty / Admin workspace data
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [competitions, setCompetitions] = useState<CompetitionSummary[]>([]);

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
      notify(extractApiError(err, 'Failed to load Faculty / Admin overview'), 'error');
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

  const handleDemoFaculty = async () => {
    setAuthError('');
    try {
      await loginDemoFaculty();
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
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-[#0F1624] p-8 text-center text-sm text-slate-600 dark:text-slate-400">
          Verifying session...
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    const needsFirstClaim = bootstrap && !bootstrap.envPasscodeConfigured && !bootstrap.adminClaimed;
    return (
      <div data-role-theme="admin" className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0F1624] p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-[#1463F3] dark:text-sky-400">
              <Shield className="h-4 w-4" />
              <span>FACULTY / ADMIN PORTAL</span>
            </div>
            {user && (
              <Link to="/dashboard" className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white">
                Back to Student →
              </Link>
            )}
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {needsFirstClaim ? 'Claim Initial Faculty / Admin' : 'Faculty / Admin Sign-In'}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {needsFirstClaim
              ? 'No Faculty / Admin password has been claimed yet. Choose an 8+ character password to lock and initialize the Faculty / Admin Console.'
              : 'Enter the Faculty / Admin passcode or claimed password to manage competitions, quizzes, and students.'}
          </p>

          {user && !isAdmin && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-900 dark:border-blue-500/35 dark:bg-blue-950/35 dark:text-blue-100">
              Currently signed in as {formatPortalRoleLabel(user.role)} <span className="font-semibold">@{user.username}</span>. Unlocking below switches your session to Faculty / Admin.
            </div>
          )}

          {authError && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-950/50 px-3 py-2 text-xs text-rose-700 dark:text-rose-200">
              {authError}
            </div>
          )}

          <form onSubmit={handleClaimOrLogin} className="space-y-4">
            {needsFirstClaim && (
              <>
                <div>
                  <label htmlFor="admin-claim-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Faculty / Admin Email
                  </label>
                  <input
                    id="admin-claim-email"
                    name="adminEmail"
                    type="email"
                    autoComplete="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="admin-claim-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Display Name
                  </label>
                  <input
                    id="admin-claim-name"
                    name="adminName"
                    type="text"
                    autoComplete="name"
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                  />
                </div>
              </>
            )}
            <div>
              <label htmlFor="admin-claim-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {bootstrap?.envPasscodeConfigured ? 'Server ADMIN_PASSCODE' : 'Faculty / Admin Password (8+ chars)'}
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
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-[#1463F3] py-2.5 text-sm font-semibold text-white hover:bg-[#0F52D1] transition-colors cursor-pointer"
            >
              {needsFirstClaim ? 'Claim & Enter Faculty Console' : 'Unlock Faculty / Admin Console'}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <button
              type="button"
              onClick={handleDemoFaculty}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs font-semibold text-[#1463F3] hover:bg-blue-100 dark:border-blue-500/35 dark:bg-blue-950/30 dark:text-sky-300 dark:hover:bg-blue-950/50 transition-colors cursor-pointer"
            >
              <Shield className="h-4 w-4" />
              <span>Try Instant Demo Faculty (@faculty_demo)</span>
            </button>
            {bootstrap?.envPasscodeConfigured && (
              <p className="text-center text-[11px] text-slate-500 dark:text-slate-400">
                Opens in read-only preview mode while <code className="font-mono">ADMIN_PASSCODE</code> is active.
              </p>
            )}
          </div>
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

  const firstName = user?.fullName?.split(' ')[0] || 'Faculty';
  const liveRoomsCount = competitions.filter((c) => c.status === 'LIVE').length;
  const upcomingRoomsCount = competitions.filter((c) => c.status === 'UPCOMING').length;
  const totalStudents = stats?.totalStudents ?? users.length;
  const activeArenaPct = competitions.length > 0
    ? Math.min(100, Math.round(((liveRoomsCount + upcomingRoomsCount) / competitions.length) * 100))
    : 100;

  const ringRadius = 30;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.max(8, activeArenaPct) / 100);

  const kpiCards = [
    {
      label: 'Cohort Learners',
      value: `${totalStudents}`,
      subtext: `${stats?.totalTutorials ?? ALL_TOPICS.length} curriculum lessons active`,
      accentBorder: 'border-t-[3px] border-t-emerald-500',
      iconBox: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
      Icon: Users,
      Watermark: ShieldCheck,
    },
    {
      label: 'Arena Competitions',
      value: `${stats?.totalCompetitions ?? competitions.length} Rooms`,
      subtext: `${liveRoomsCount} live · ${upcomingRoomsCount} upcoming`,
      accentBorder: 'border-t-[3px] border-t-[#1463F3]',
      iconBox: 'bg-blue-50 text-[#1463F3] dark:bg-blue-950/50 dark:text-sky-400',
      Icon: Swords,
      Watermark: Trophy,
    },
    {
      label: 'Quiz Submissions',
      value: `${stats?.totalQuizAttempts ?? 0}`,
      subtext: `${stats?.totalQuizzes ?? ALL_TOPICS.length} topic quiz banks managed`,
      accentBorder: 'border-t-[3px] border-t-purple-500',
      iconBox: 'bg-purple-50 text-purple-600 dark:bg-purple-950/50 dark:text-purple-400',
      Icon: BookOpenCheck,
      Watermark: BookOpenCheck,
    },
  ];

  return (
    <div data-role-theme="admin" className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8 space-y-6">
      {user?.isDemoPreview && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-100">
          <div className="flex items-start sm:items-center gap-2">
            <Shield className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5 sm:mt-0" />
            <span>
              <strong>Demo Preview Mode (@{user.username})</strong> — Exploring Faculty / Admin Console in safe read-only mode. Unlock with your server <code className="font-mono">ADMIN_PASSCODE</code> to save live changes.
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
      {/* 1. Cobalt-Blue Faculty / Admin Hero Card */}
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
                Launch live BattleZone coding rooms, expand topic question banks, and monitor cohort progress across all tracks.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="#create-arena"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0D47C5] shadow-xs hover:bg-blue-50 transition-colors whitespace-nowrap"
              >
                <span>Create Arena Room</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#assignments-certificates"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/25 backdrop-blur-xs transition-colors whitespace-nowrap"
              >
                <span>Assignments &amp; Certificates</span>
              </a>
              <button
                type="button"
                onClick={handleSwitchToStudent}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/25 backdrop-blur-xs transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Preview Student View</span>
              </button>
              {isSuperAdmin && (
                <Link
                  to="/super-admin"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/25 backdrop-blur-xs transition-colors whitespace-nowrap"
                >
                  <Crown className="h-4 w-4" />
                  <span>Super Admin</span>
                </Link>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="rounded-xl border border-white/20 bg-white/12 px-4 py-3 backdrop-blur-xs">
                <span className="block text-[11px] font-medium text-blue-100/85">Portal Access</span>
                <span className="mt-0.5 block font-display text-base font-bold text-white">
                  Faculty / Admin
                </span>
              </div>
              <div className="rounded-xl border border-white/20 bg-white/12 px-4 py-3 backdrop-blur-xs">
                <span className="block text-[11px] font-medium text-blue-100/85">Active Arenas</span>
                <span className="mt-0.5 block font-mono text-base font-bold text-white tabular-nums">
                  {liveRoomsCount} Live · {upcomingRoomsCount} Queued
                </span>
              </div>
              <div className="rounded-xl border border-white/20 bg-white/12 px-4 py-3 backdrop-blur-xs">
                <span className="block text-[11px] font-medium text-blue-100/85">Cohort Workspace</span>
                <span className="mt-0.5 block font-display text-base font-bold text-white">
                  {totalStudents} Accounts
                </span>
              </div>
            </div>
          </div>

          {/* Right Stacked Glass Status Card */}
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
                <span className="absolute font-mono text-sm font-bold text-white tabular-nums">
                  {competitions.length}
                </span>
              </div>
              <div>
                <p className="text-[11px] font-medium text-blue-100/90">Arena Status</p>
                <p className="font-display text-sm font-bold text-white leading-snug">Console Ready</p>
                <p className="text-[11px] text-blue-100/80 mt-0.5 font-mono tabular-nums">
                  {liveRoomsCount} live now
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

      {/* 3. Two-Column Grid: BattleZone Creation (Left) + Royal-Blue Account Information (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          id="create-arena"
          className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-[#0F1624] space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-[#1463F3] dark:bg-blue-950/50 dark:text-sky-400">
                <Swords className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Create BattleZone Competition
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Launch a live multiplayer quiz room for your cohort</p>
              </div>
            </div>
            <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[10px] font-bold tracking-wider text-[#1463F3] uppercase dark:border-blue-500/35 dark:bg-blue-950/40 dark:text-sky-300">
              FACULTY / ADMIN
            </span>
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
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-slate-900 placeholder-slate-400 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white dark:placeholder-slate-500"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                id="admin-comp-topic"
                name="compTopicId"
                aria-label="Competition topic"
                value={compTopicId}
                onChange={(e) => setCompTopicId(e.target.value)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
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
                className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
              >
                <option value="EASY">EASY</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HARD">HARD</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="admin-comp-timer" className="text-slate-600 dark:text-slate-400 block mb-1 font-medium">
                  Seconds / Question
                </label>
                <input
                  id="admin-comp-timer"
                  name="compTimer"
                  type="number"
                  min={10}
                  max={45}
                  value={compTimer}
                  onChange={(e) => setCompTimer(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="admin-comp-max" className="text-slate-600 dark:text-slate-400 block mb-1 font-medium">
                  Max Participants
                </label>
                <input
                  id="admin-comp-max"
                  name="compMax"
                  type="number"
                  min={2}
                  max={500}
                  value={compMax}
                  onChange={(e) => setCompMax(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1463F3] px-4 py-2.5 font-semibold text-white hover:bg-[#0F52D1] transition-colors cursor-pointer"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Create Competition Room</span>
            </button>
          </form>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Manage Rooms</h3>
            {competitions.map((c) => (
              <div
                key={c.id}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                  c.status === 'LIVE'
                    ? 'border-emerald-200 bg-emerald-50/75 dark:border-emerald-500/40 dark:bg-emerald-950/25'
                    : c.status === 'UPCOMING'
                      ? 'border-blue-200 bg-blue-50/60 dark:border-blue-500/30 dark:bg-blue-950/20'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#090D16]'
                }`}
              >
                <div>
                  <span className="font-mono font-bold text-[#1463F3] dark:text-sky-400 mr-2">{c.roomCode}</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{c.title}</span>
                  <span
                    className={`ml-2 font-semibold ${
                      c.status === 'LIVE'
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : c.status === 'UPCOMING'
                          ? 'text-[#1463F3] dark:text-sky-300'
                          : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    ({c.status})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Link to={`/arena/${c.id}`} className="font-semibold text-[#1463F3] dark:text-sky-400 hover:underline">
                    Open Room
                  </Link>
                  {c.status === 'UPCOMING' && (
                    <button
                      type="button"
                      onClick={() => handleStartComp(c.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-white font-semibold hover:bg-emerald-500 cursor-pointer"
                    >
                      <Play className="h-3 w-3" /> Start
                    </button>
                  )}
                  {c.status === 'LIVE' && (
                    <button
                      type="button"
                      onClick={() => handleEndComp(c.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-white font-semibold hover:bg-rose-500 cursor-pointer"
                    >
                      <StopCircle className="h-3 w-3" /> End
                    </button>
                  )}
                </div>
              </div>
            ))}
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
          <p className="text-xs text-blue-200/80 mt-0.5">Your registered faculty &amp; admin account details</p>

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
              <dt className="text-blue-200/80">Access Tier</dt>
              <dd className="font-mono font-semibold text-emerald-300 text-right">{user?.planTier ?? 'PRO'}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-blue-200/80">Managed Cohorts</dt>
              <dd className="font-mono font-semibold text-white text-right tabular-nums">
                {totalStudents} learners · {competitions.length} rooms
              </dd>
            </div>
          </dl>

          <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <Link to="/arena" className="text-xs font-semibold text-sky-300 hover:text-white transition-colors">
              Open Arena Lobby →
            </Link>
            <Link
              to="/super-admin"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/12 border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
            >
              <Crown className="h-3.5 w-3.5" />
              <span>Super Admin Console</span>
            </Link>
          </div>
        </aside>
      </div>

      {/* 4. Add Question to Quiz Bank + Registered Accounts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-[#0F1624] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-950/50 dark:text-purple-400">
              <BookOpenCheck className="h-4 w-4" />
            </span>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Add Question to Quiz Bank</h2>
          </div>

          <form onSubmit={handleAddQuestion} className="space-y-3 text-xs">
            <select
              id="admin-q-topic"
              name="qTopicId"
              aria-label="Question topic"
              value={qTopicId}
              onChange={(e) => setQTopicId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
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
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 focus:border-[#1463F3] focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white dark:placeholder-slate-500"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input id="admin-q-opt-a" name="optA" aria-label="Option A" type="text" required value={optA} onChange={(e) => setOptA(e.target.value)} placeholder="Option A" className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#090D16] dark:text-white" />
              <input id="admin-q-opt-b" name="optB" aria-label="Option B" type="text" required value={optB} onChange={(e) => setOptB(e.target.value)} placeholder="Option B" className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#090D16] dark:text-white" />
              <input id="admin-q-opt-c" name="optC" aria-label="Option C" type="text" required value={optC} onChange={(e) => setOptC(e.target.value)} placeholder="Option C" className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#090D16] dark:text-white" />
              <input id="admin-q-opt-d" name="optD" aria-label="Option D" type="text" required value={optD} onChange={(e) => setOptD(e.target.value)} placeholder="Option D" className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#090D16] dark:text-white" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                id="admin-q-correct"
                name="correctLabel"
                aria-label="Correct option"
                value={correctLabel}
                onChange={(e) => setCorrectLabel(e.target.value as any)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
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
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#1463F3] px-4 py-2.5 font-semibold text-white hover:bg-[#0F52D1] transition-colors cursor-pointer"
            >
              Save Question
            </button>
          </form>
        </section>

        {/* Registered Accounts */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-[#0F1624] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                <Users className="h-4 w-4" />
              </span>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Registered Accounts</h2>
            </div>
            <Link to="/super-admin" className="text-xs font-semibold text-[#1463F3] hover:underline dark:text-sky-400">
              {isSuperAdmin ? 'Manage Roles & Permissions →' : 'Super Admin Governance →'}
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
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
                  <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                      {u.fullName} <span className="font-normal text-slate-500 dark:text-slate-400">(@{u.username})</span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{u.email}</td>
                    <td
                      className={`py-2.5 px-3 font-semibold ${
                        u.role === 'ROLE_SUPER_ADMIN'
                          ? 'text-purple-700 dark:text-purple-300'
                          : u.role === 'ROLE_ADMIN'
                            ? 'text-[#1463F3] dark:text-sky-300'
                            : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {formatPortalRoleLabel(u.role)}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-700 dark:text-slate-300">{u.planTier ?? 'FREE'}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">{u.currentLevel}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{u.xpPoints}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* 5. Student Assignment Submissions, All-Student Records Matrix & Certificates */}
      <div id="assignments-certificates">
        <FacultyAssignmentsAndCertificates />
      </div>
    </div>
  );
}
