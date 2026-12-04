import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRightLeft, Crown, LogOut, Play, PlusCircle, Shield, StopCircle } from 'lucide-react';
import { ALL_TOPICS } from '../data/curriculum';
import { CompetitionSummary } from '../types/domain';
import { api, ensureArray, extractApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatRoleLabel } from '../utils/accessControl';

export function AdminDashboardPage() {
  const { user, authLoading, isAdmin, isSuperAdmin, claimOrLoginAdmin, loginDemoStudent, logout, notify } = useAuth();
  const navigate = useNavigate();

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
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-cyan-700 dark:text-cyan-400 text-xs font-semibold">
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
            <div className="rounded-lg border border-cyan-300 bg-cyan-50 dark:border-cyan-500/30 dark:bg-cyan-950/30 px-3.5 py-2.5 text-xs text-cyan-800 dark:text-cyan-200">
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
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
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
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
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
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400 mb-1">
            Platform Administration · Signed in as {formatRoleLabel(user?.role)}
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">JavaMastery Admin Console</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/super-admin"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isSuperAdmin
                ? 'border-amber-300 bg-amber-50 text-amber-800 hover:border-amber-400 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-300 dark:hover:border-amber-400'
                : 'border-slate-300 bg-white text-slate-700 hover:border-amber-400 hover:text-amber-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-amber-400 dark:hover:text-amber-300'
            }`}
          >
            <Crown className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            <span>Super Admin</span>
          </Link>
          <button
            type="button"
            onClick={handleSwitchToStudent}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-cyan-500 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-cyan-400 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowRightLeft className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
            <span>Switch to User View</span>
          </button>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/auth');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-400 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 font-mono tabular-nums">
          {[
            { label: 'Total Users', val: stats.totalStudents },
            { label: 'Tutorials', val: stats.totalTutorials },
            { label: 'Topic Quizzes', val: stats.totalQuizzes },
            { label: 'Competitions', val: stats.totalCompetitions },
            { label: 'Projects', val: stats.totalProjects },
            { label: 'Quiz Attempts', val: stats.totalQuizAttempts },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-4">
              <span className="text-xs font-sans text-slate-500 dark:text-slate-400 block">{s.label}</span>
              <span className="text-2xl font-bold text-slate-900 dark:text-white mt-1 block">{s.val}</span>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Create & Control Competitions */}
        <section className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Create BattleZone Competition</h2>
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
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#060913] dark:text-white dark:placeholder-slate-500"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                id="admin-comp-topic"
                name="compTopicId"
                aria-label="Competition topic"
                value={compTopicId}
                onChange={(e) => setCompTopicId(e.target.value)}
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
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
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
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
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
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
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-500 cursor-pointer"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Create Competition Room</span>
            </button>
          </form>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Manage Rooms</h3>
            {competitions.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#060913] px-3.5 py-2.5 text-xs">
                <div>
                  <span className="font-mono text-cyan-700 dark:text-cyan-400 mr-2">{c.roomCode}</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{c.title}</span>
                  <span className="text-slate-500 dark:text-slate-400 ml-2">({c.status})</span>
                </div>
                <div className="flex items-center gap-2">
                  <Link to={`/arena/${c.id}`} className="text-cyan-700 dark:text-cyan-400 hover:underline">
                    Open Room
                  </Link>
                  {c.status === 'UPCOMING' && (
                    <button
                      type="button"
                      onClick={() => handleStartComp(c.id)}
                      className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-white font-semibold cursor-pointer"
                    >
                      <Play className="h-3 w-3" /> Start
                    </button>
                  )}
                  {c.status === 'LIVE' && (
                    <button
                      type="button"
                      onClick={() => handleEndComp(c.id)}
                      className="inline-flex items-center gap-1 rounded bg-rose-600 px-2.5 py-1 text-white font-semibold cursor-pointer"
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
        <section className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Add Question to Quiz Bank</h2>
          <form onSubmit={handleAddQuestion} className="space-y-3 text-xs">
            <select
              id="admin-q-topic"
              name="qTopicId"
              aria-label="Question topic"
              value={qTopicId}
              onChange={(e) => setQTopicId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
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
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#060913] dark:text-white dark:placeholder-slate-500"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input id="admin-q-opt-a" name="optA" aria-label="Option A" type="text" required value={optA} onChange={(e) => setOptA(e.target.value)} placeholder="Option A" className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#060913] dark:text-white dark:placeholder-slate-500" />
              <input id="admin-q-opt-b" name="optB" aria-label="Option B" type="text" required value={optB} onChange={(e) => setOptB(e.target.value)} placeholder="Option B" className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#060913] dark:text-white dark:placeholder-slate-500" />
              <input id="admin-q-opt-c" name="optC" aria-label="Option C" type="text" required value={optC} onChange={(e) => setOptC(e.target.value)} placeholder="Option C" className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#060913] dark:text-white dark:placeholder-slate-500" />
              <input id="admin-q-opt-d" name="optD" aria-label="Option D" type="text" required value={optD} onChange={(e) => setOptD(e.target.value)} placeholder="Option D" className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#060913] dark:text-white dark:placeholder-slate-500" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                id="admin-q-correct"
                name="correctLabel"
                aria-label="Correct option"
                value={correctLabel}
                onChange={(e) => setCorrectLabel(e.target.value as any)}
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#060913] dark:text-white"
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
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 placeholder-slate-400 dark:border-slate-700 dark:bg-[#060913] dark:text-white dark:placeholder-slate-500"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-500 cursor-pointer"
            >
              Save Question
            </button>
          </form>
        </section>
      </div>

      {/* User Directory */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Registered Accounts</h2>
          <Link to="/super-admin" className="text-xs font-medium text-amber-700 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300">
            {isSuperAdmin ? 'Manage Roles & Permissions →' : 'Super Admin Governance →'}
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <tr>
                <th className="py-2 pr-4">Account</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Plan</th>
                <th className="py-2 pr-4 text-right">Level</th>
                <th className="py-2 text-right">XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-4 font-semibold text-slate-900 dark:text-white">
                    {u.fullName} <span className="font-normal text-slate-500 dark:text-slate-400">(@{u.username})</span>
                  </td>
                  <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300">{u.email}</td>
                  <td
                    className={`py-2.5 pr-4 font-semibold ${
                      u.role === 'ROLE_SUPER_ADMIN'
                        ? 'text-amber-700 dark:text-amber-400'
                        : u.role === 'ROLE_ADMIN'
                          ? 'text-cyan-700 dark:text-cyan-400'
                          : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {formatRoleLabel(u.role)}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-slate-700 dark:text-slate-300">{u.planTier ?? 'FREE'}</td>
                  <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">{u.currentLevel}</td>
                  <td className="py-2.5 text-right font-mono tabular-nums text-slate-900 dark:text-white">{u.xpPoints}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
