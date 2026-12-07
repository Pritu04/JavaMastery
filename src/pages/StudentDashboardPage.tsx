import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  CheckCircle2,
  Code2,
  Flame,
  Sparkles,
  Swords,
  Target,
} from 'lucide-react';
import { CourseFlowDiagram } from '../components/CourseFlowDiagram';
import { useAuth } from '../context/AuthContext';
import { api, ensureArray, extractApiError } from '../services/api';
import { ALL_TOPICS, COURSES, LEVEL_THRESHOLDS } from '../data/curriculum';
import { DailyMission } from '../types/domain';
import { formatRoleLabel } from '../utils/accessControl';
import { ROLE_THEMES } from '../utils/roleTheme';

export function StudentDashboardPage() {
  const { user, authLoading, isAuthenticated, isAdmin, isSuperAdmin, loginDemoStudent, notify } = useAuth();
  const [missions, setMissions] = useState<DailyMission[]>([]);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [streakDates, setStreakDates] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'flow'>('overview');
  const [dismissedNotice, setDismissedNotice] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const theme = ROLE_THEMES.student;

  useEffect(() => {
    if (authLoading || !isAuthenticated || !user?.id) return;
    setLoading(true);
    api
      .get('/student/dashboard')
      .then(({ data }) => {
        setMissions(ensureArray<DailyMission>(data?.missions));
        setAttempts(ensureArray(data?.attempts));
        setStreakDates(ensureArray<string>(data?.streakCalendar));
      })
      .catch((err) => notify(extractApiError(err, 'Failed to load dashboard'), 'error'))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, user?.id]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-slate-500 dark:text-slate-400">
        Restoring your workspace...
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-5">
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Student Command Center</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-lg mx-auto">
          Sign in to track your XP Universe level, daily coding streaks, completed lessons, quiz analytics, and DevSpace milestones.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/auth" className="rounded-lg bg-sky-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300">
            Login / Register
          </Link>
          <button
            type="button"
            onClick={loginDemoStudent}
            className="rounded-lg border border-slate-300 bg-white px-6 py-2.5 text-sm font-semibold text-slate-700 hover:border-sky-500 dark:border-slate-700 dark:bg-[#0F1624] dark:text-slate-200 dark:hover:border-sky-400 cursor-pointer"
          >
            Try Instant Demo Student
          </button>
        </div>
      </div>
    );
  }

  const nextLevel = LEVEL_THRESHOLDS.find((l) => l.level === user.currentLevel + 1);
  const currentThreshold = LEVEL_THRESHOLDS.find((l) => l.level === user.currentLevel)?.minXp ?? 0;
  const xpProgressPct = nextLevel
    ? Math.min(100, Math.round(((user.xpPoints - currentThreshold) / (nextLevel.minXp - currentThreshold)) * 100))
    : 100;

  const recommendedTopics = ALL_TOPICS.filter((t) => !user.completedTopicIds.includes(t.id)).slice(0, 3);
  const pendingMissions = missions.filter((m) => !m.completed);

  const calendarDays = Array.from({ length: 28 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (27 - idx));
    const iso = d.toISOString().slice(0, 10);
    return { iso, active: streakDates.includes(iso) };
  });

  const kpis = [
    {
      label: 'Completed Lessons',
      value: `${user.completedTopicIds.length}`,
      suffix: `/ ${ALL_TOPICS.length}`,
      icon: BookOpen,
      cardClass: 'border-sky-300/90 bg-gradient-to-br from-sky-50 to-blue-50/85 dark:border-sky-500/40 dark:from-[#08203A] dark:to-[#0A1833]',
      iconClass: 'bg-sky-500/20 text-sky-700 dark:bg-sky-400/20 dark:text-sky-300',
      valueClass: 'text-sky-700 dark:text-sky-300',
    },
    {
      label: 'Quiz Avg Score',
      value: `${user.averageQuizScore}%`,
      suffix: '',
      icon: Target,
      cardClass: 'border-emerald-300/90 bg-gradient-to-br from-emerald-50 to-teal-50/85 dark:border-emerald-500/40 dark:from-[#07261D] dark:to-[#082228]',
      iconClass: 'bg-emerald-500/20 text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300',
      valueClass: 'text-emerald-700 dark:text-emerald-300',
    },
    {
      label: 'DevSpace Steps',
      value: `${user.completedProjectSteps.length}`,
      suffix: 'steps',
      icon: Code2,
      cardClass: 'border-violet-300/90 bg-gradient-to-br from-violet-50 to-indigo-50/85 dark:border-violet-500/40 dark:from-[#1B123A] dark:to-[#131438]',
      iconClass: 'bg-violet-500/20 text-violet-700 dark:bg-violet-400/20 dark:text-violet-300',
      valueClass: 'text-violet-700 dark:text-violet-300',
    },
    {
      label: 'Unlocked Badges',
      value: `${user.unlockedAchievementCodes.length}`,
      suffix: '/ 8',
      icon: Award,
      cardClass: 'border-amber-300/90 bg-gradient-to-br from-amber-50 to-orange-50/85 dark:border-amber-500/40 dark:from-[#291707] dark:to-[#27110D]',
      iconClass: 'bg-amber-500/20 text-amber-700 dark:bg-amber-400/20 dark:text-amber-300',
      valueClass: 'text-amber-700 dark:text-amber-300',
    },
  ];

  const courseBarPalette: Record<string, string> = {
    'core-java': 'bg-gradient-to-r from-sky-500 to-blue-500 dark:from-sky-400 dark:to-blue-400',
    sql: 'bg-gradient-to-r from-emerald-500 to-teal-500 dark:from-emerald-400 dark:to-teal-400',
    'advanced-java': 'bg-gradient-to-r from-violet-500 to-indigo-500 dark:from-violet-400 dark:to-indigo-400',
    'react-js': 'bg-gradient-to-r from-amber-500 to-orange-500 dark:from-amber-400 dark:to-orange-400',
  };

  return (
    <div data-role-theme="student" className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8 space-y-6">
      {isAdmin && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-300 bg-slate-100/90 px-4 py-3 text-xs dark:border-slate-700 dark:bg-slate-900/75">
          <span className="text-slate-800 dark:text-slate-200">
            Elevated session active: <span className="font-semibold">{formatRoleLabel(user.role)}</span> (@{user.username}).
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loginDemoStudent}
              className="rounded-lg bg-sky-600 px-3 py-1.5 font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300 cursor-pointer"
            >
              Switch to Demo User (@aarav_dev)
            </button>
            {isSuperAdmin && (
              <Link
                to="/super-admin"
                className="rounded-lg border border-purple-300 bg-purple-50 px-3 py-1.5 font-semibold text-purple-800 hover:border-purple-400 dark:border-purple-400/40 dark:bg-purple-950/40 dark:text-purple-300"
              >
                Super Admin →
              </Link>
            )}
            <Link
              to="/admin"
              className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800 hover:border-emerald-400 dark:border-emerald-400/40 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              Admin Console →
            </Link>
          </div>
        </div>
      )}

      {/* Highlighted Welcome & XP Progression Card */}
      <motion.section
        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className={`rounded-2xl border p-6 sm:p-7 shadow-sm dark:shadow-none ${theme.heroSection}`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className={`inline-flex items-center gap-1.5 text-xs font-semibold ${theme.heroEyebrow}`}>
              <Sparkles className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
              <span>Student Workspace · Level {user.currentLevel} · {user.levelTitle}</span>
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1.5">
              Welcome back, {user.fullName}
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              Keep your momentum going—complete today&apos;s missions or jump straight back into your active module.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3.5 font-mono tabular-nums">
            <div className="rounded-xl border border-amber-300/90 bg-amber-50/95 px-4 py-2.5 dark:border-amber-400/40 dark:bg-[#23190B]">
              <span className="text-[11px] font-sans font-medium text-amber-800 dark:text-amber-200 block">Total XP</span>
              <span className="text-xl font-bold text-amber-700 dark:text-amber-300">{user.xpPoints} XP</span>
            </div>
            <div className="rounded-xl border border-orange-300/90 bg-orange-50/95 px-4 py-2.5 dark:border-orange-400/40 dark:bg-[#24130C]">
              <span className="text-[11px] font-sans font-medium text-orange-800 dark:text-orange-200 block">Streak</span>
              <span className="inline-flex items-center gap-1 text-xl font-bold text-orange-700 dark:text-orange-300">
                <Flame className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                {user.streakDays}d
              </span>
            </div>
          </div>
        </div>

        {/* Compositor-Only Animated XP Fill Bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-200 mb-2">
            <span className="font-medium">XP Progression</span>
            <span className={`font-mono font-semibold tabular-nums ${theme.heroEyebrow}`}>
              {nextLevel ? `${user.xpPoints} / ${nextLevel.minXp} XP to ${nextLevel.title}` : 'Max Rank Reached'}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/85 border border-indigo-200/80 dark:border-indigo-400/30 dark:bg-slate-950/75">
            <motion.div
              initial={prefersReducedMotion ? { scaleX: xpProgressPct / 100 } : { scaleX: 0 }}
              animate={{ scaleX: xpProgressPct / 100 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: 'left' }}
              className="h-full w-full rounded-full bg-gradient-to-r from-indigo-500 via-sky-500 to-emerald-400 dark:from-indigo-400 dark:via-cyan-400 dark:to-emerald-400"
            />
          </div>
        </div>

        {/* Dashboard View Switcher */}
        <div className="mt-6 pt-4 border-t border-indigo-200/80 dark:border-indigo-400/25 flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Dashboard view"
            className="inline-flex rounded-xl border border-indigo-200/90 bg-white/85 p-1 dark:border-indigo-400/30 dark:bg-[#0A132B]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'overview'}
              onClick={() => setActiveTab('overview')}
              className={`relative rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'overview'
                  ? 'text-white dark:text-slate-950'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {activeTab === 'overview' && (
                <motion.span
                  layoutId="dashboard-view-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-gradient-to-r from-indigo-600 to-sky-500 dark:from-cyan-400 dark:to-indigo-400"
                />
              )}
              <span className="relative z-10">Overview &amp; Progress</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'flow'}
              onClick={() => setActiveTab('flow')}
              className={`relative rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'flow'
                  ? 'text-white dark:text-slate-950'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {activeTab === 'flow' && (
                <motion.span
                  layoutId="dashboard-view-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-lg bg-gradient-to-r from-indigo-600 to-sky-500 dark:from-cyan-400 dark:to-indigo-400"
                />
              )}
              <span className="relative z-10">Course Flowchart (01 → 06)</span>
            </button>
          </div>

          <Link
            to="/learn"
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${theme.heroPrimaryButton}`}
          >
            <span>Resume Curriculum</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </motion.section>

      {/* Distinct Warm Amber/Orange Notification Banner */}
      {!dismissedNotice && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs shadow-xs dark:shadow-none ${
            pendingMissions.length > 0
              ? theme.notificationCard
              : 'border-emerald-400/80 bg-gradient-to-r from-emerald-50 via-teal-50 to-cyan-50 text-emerald-950 dark:border-emerald-400/45 dark:from-[#06271C] dark:via-[#072426] dark:to-[#082233] dark:text-emerald-100'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                pendingMissions.length > 0
                  ? theme.notificationIcon
                  : 'bg-emerald-500/20 text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300'
              }`}
            >
              <Bell className="h-4 w-4" />
            </span>
            <p className="font-medium leading-snug">
              {pendingMissions.length > 0
                ? `Daily Alert: ${pendingMissions.length} active mission${pendingMissions.length === 1 ? '' : 's'} remaining today. Complete them to earn bonus XP and protect your ${user.streakDays}-day coding streak.`
                : `All daily missions completed! Your ${user.streakDays}-day streak is locked in for today.`}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/arena"
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                pendingMissions.length > 0
                  ? theme.notificationAction
                  : 'border-emerald-400/70 bg-white/80 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-400/40 dark:bg-emerald-400/15 dark:text-emerald-200 dark:hover:bg-emerald-400/25'
              }`}
            >
              Join BattleZone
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

      {/* Staggered KPI Row with Distinct Color Highlights */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={prefersReducedMotion ? undefined : { y: -2 }}
              transition={{ duration: 0.2, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
              className={`rounded-xl border p-5 shadow-xs dark:shadow-none ${kpi.cardClass}`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">{kpi.label}</p>
                <span className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${kpi.iconClass}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className={`mt-2.5 font-mono text-2xl font-bold tabular-nums ${kpi.valueClass}`}>
                {kpi.value}{' '}
                {kpi.suffix && <span className="text-xs font-normal text-slate-500 dark:text-slate-400">{kpi.suffix}</span>}
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* Animated Tab Body */}
      <AnimatePresence mode="wait">
        {activeTab === 'flow' ? (
          <motion.div
            key="flow-view"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            <CourseFlowDiagram embedded />
          </motion.div>
        ) : (
          <motion.div
            key="overview-view"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Enrolled Courses Progress */}
              <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0F1624]">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Course Track Progress</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('flow')}
                    className="text-xs font-semibold text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300 cursor-pointer"
                  >
                    View Flow Diagram →
                  </button>
                </div>

                <div className="space-y-3">
                  {COURSES.map((c, idx) => {
                    const done = user.completedTopicIds.filter((id) => id.startsWith(c.slug)).length;
                    const pct = Math.round((done / c.totalTopics) * 100);
                    const barColor = courseBarPalette[c.slug] ?? 'bg-sky-600 dark:bg-sky-400';
                    return (
                      <Link
                        key={c.slug}
                        to={`/learn/${c.slug}`}
                        className="block rounded-xl border border-slate-200 bg-slate-50/90 p-4 hover:border-sky-500/60 hover:bg-sky-50/40 dark:border-slate-800/80 dark:bg-[#090D16] dark:hover:border-sky-400/50 dark:hover:bg-[#0C1424] transition-colors"
                      >
                        <div className="flex items-center justify-between text-sm mb-2">
                          <span className="font-semibold text-slate-900 dark:text-white">{c.title}</span>
                          <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                            {done}/{c.totalTopics} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <motion.div
                            initial={prefersReducedMotion ? { scaleX: pct / 100 } : { scaleX: 0 }}
                            animate={{ scaleX: pct / 100 }}
                            transition={{ duration: 0.5, delay: 0.08 * idx, ease: [0.16, 1, 0.3, 1] }}
                            style={{ transformOrigin: 'left' }}
                            className={`h-full w-full rounded-full ${barColor}`}
                          />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>

              {/* Daily Missions & Streak Calendar */}
              <section className="lg:col-span-5 space-y-6">
                <div className="rounded-2xl border border-amber-200/85 bg-white p-6 space-y-4 shadow-xs dark:shadow-none dark:border-amber-500/25 dark:bg-[#0F1624]">
                  <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Daily Missions</h2>
                  {loading ? (
                    <div className="h-28 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-900" />
                  ) : (
                    <div className="space-y-2.5">
                      {missions.map((m) => (
                        <div
                          key={m.id}
                          className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs ${
                            m.completed
                              ? 'border-emerald-300 bg-emerald-50/75 dark:border-emerald-500/35 dark:bg-emerald-950/25'
                              : 'border-amber-200/80 bg-amber-50/45 dark:border-amber-500/20 dark:bg-[#19140E]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <CheckCircle2
                              className={`h-4 w-4 shrink-0 ${m.completed ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500 dark:text-amber-400'}`}
                            />
                            <span className={m.completed ? 'text-emerald-800 dark:text-emerald-300 line-through' : 'text-slate-800 dark:text-slate-200'}>
                              {m.title}
                            </span>
                          </div>
                          <span className="font-mono font-semibold text-amber-600 dark:text-amber-300 shrink-0">+{m.xpReward} XP</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-emerald-300/85 bg-gradient-to-br from-emerald-50/75 to-teal-50/60 p-6 space-y-3 shadow-xs dark:shadow-none dark:border-emerald-500/30 dark:from-[#091D1A] dark:to-[#091A26]">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">28-Day Coding Streak</h2>
                    <span className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300">{user.streakDays} active days</span>
                  </div>
                  <div className="grid grid-cols-7 gap-2 pt-1">
                    {calendarDays.map((day, idx) => (
                      <motion.div
                        key={day.iso}
                        title={day.iso}
                        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.85 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.16, delay: idx * 0.01 }}
                        className={`h-6 rounded ${
                          day.active
                            ? 'bg-emerald-500 border border-emerald-600/30 dark:bg-emerald-400 dark:border-emerald-300/50'
                            : 'bg-slate-200/80 dark:bg-slate-800/80'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </section>
            </div>

            {/* Recommended Next Lessons & Recent Quiz History */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className={`rounded-2xl border bg-white p-6 space-y-4 shadow-xs dark:shadow-none dark:bg-[#0F1624] ${theme.panelBorder}`}>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Recommended Next Chapters</h2>
                <div className="space-y-2.5">
                  {recommendedTopics.map((t) => (
                    <Link
                      key={t.id}
                      to={`/learn/${t.courseSlug}/${t.slug}`}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-sky-50/45 px-4 py-3 hover:border-sky-500/60 hover:bg-sky-50 dark:border-slate-800 dark:bg-[#090D16] dark:hover:border-sky-400/50 dark:hover:bg-[#0D1628] transition-colors"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">{t.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {t.moduleTitle} · <span className="text-sky-700 dark:text-sky-300 font-medium">+{t.xpReward} XP</span>
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                    </Link>
                  ))}
                </div>
              </div>

              <div className={`rounded-2xl border bg-white p-6 space-y-4 shadow-xs dark:shadow-none dark:bg-[#0F1624] ${theme.panelBorder}`}>
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Recent Quiz Activity</h2>
                  <Link to="/arena" className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-800 dark:text-sky-300 dark:hover:text-sky-200">
                    <Swords className="h-3.5 w-3.5" />
                    <span>Enter Arena</span>
                  </Link>
                </div>
                {attempts.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    You haven&apos;t submitted a topic quiz yet. Open any chapter and click Attempt Quiz!
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {attempts.slice(0, 4).map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs dark:border-slate-800 dark:bg-[#090D16]"
                      >
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">{a.topicTitle}</p>
                          <p className="text-slate-500 dark:text-slate-400">{new Date(a.submittedAt).toLocaleDateString()}</p>
                        </div>
                        <span className={`font-mono font-bold tabular-nums ${a.passed ? 'text-sky-600 dark:text-sky-400' : 'text-slate-600 dark:text-slate-300'}`}>
                          {a.percentage}% ({a.score} pts)
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

