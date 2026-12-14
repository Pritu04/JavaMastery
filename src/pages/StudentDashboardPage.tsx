import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  Eye,
  Flame,
  FolderUp,
  LayoutGrid,
  RotateCcw,
  ShieldCheck,
  Swords,
} from 'lucide-react';
import { CourseFlowDiagram } from '../components/CourseFlowDiagram';
import { useAuth } from '../context/AuthContext';
import { api, ensureArray, extractApiError } from '../services/api';
import { ALL_TOPICS, COURSES, LEVEL_THRESHOLDS } from '../data/curriculum';
import { PROGRAMMING_ASSIGNMENTS } from '../data/curriculum/practicePrograms';
import { DEVSPACE_PROJECTS } from '../data/projects/devspaceProjects';
import { AssignmentSubmission, DailyMission, StudentCertificate } from '../types/domain';
import { formatPortalRoleLabel } from '../utils/accessControl';
import { AssignmentSubmissionModal } from '../components/AssignmentSubmissionModal';
import { SubmissionViewerModal } from '../components/SubmissionViewerModal';
import { CertificateStudioModal } from '../components/CertificateStudioModal';

const TOTAL_PROJECT_STEPS = DEVSPACE_PROJECTS.reduce((sum, proj) => sum + proj.steps.length, 0);

export function StudentDashboardPage() {
  const { user, authLoading, isAuthenticated, isAdmin, isSuperAdmin, loginDemoStudent, notify } = useAuth();
  const [missions, setMissions] = useState<DailyMission[]>([]);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [streakDates, setStreakDates] = useState<string[]>([]);
  const [assignmentSubmissions, setAssignmentSubmissions] = useState<AssignmentSubmission[]>([]);
  const [certificates, setCertificates] = useState<StudentCertificate[]>([]);
  const [resubmitTarget, setResubmitTarget] = useState<AssignmentSubmission | null>(null);
  const [viewingSubmission, setViewingSubmission] = useState<AssignmentSubmission | null>(null);
  const [viewingCert, setViewingCert] = useState<StudentCertificate | null>(null);
  const [loading, setLoading] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const loadStudentWorkspace = () => {
    setLoading(true);
    Promise.all([
      api.get('/student/dashboard'),
      api.get<AssignmentSubmission[]>('/student/assignments/submissions'),
      api.get<StudentCertificate[]>('/student/certificates'),
    ])
      .then(([dashRes, subRes, certRes]) => {
        setMissions(ensureArray<DailyMission>(dashRes.data?.missions));
        setAttempts(ensureArray(dashRes.data?.attempts));
        setStreakDates(ensureArray<string>(dashRes.data?.streakCalendar));
        setAssignmentSubmissions(ensureArray<AssignmentSubmission>(subRes.data));
        setCertificates(ensureArray<StudentCertificate>(certRes.data));
      })
      .catch((err) => notify(extractApiError(err, 'Failed to load dashboard'), 'error'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (authLoading || !isAuthenticated || !user?.id) return;
    loadStudentWorkspace();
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
          <Link to="/auth" className="rounded-xl bg-[#1463F3] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0F52D1]">
            Login / Register
          </Link>
          <button
            type="button"
            onClick={loginDemoStudent}
            className="rounded-xl border border-slate-300 bg-white px-6 py-2.5 text-sm font-semibold text-slate-700 hover:border-blue-500 dark:border-slate-700 dark:bg-[#0F1624] dark:text-slate-200 cursor-pointer"
          >
            Try Instant Demo Student
          </button>
        </div>
      </div>
    );
  }

  const firstName = user.fullName.split(' ')[0] || user.username;
  const lessonCompletionPct = Math.round((user.completedTopicIds.length / Math.max(1, ALL_TOPICS.length)) * 100);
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

  const ringRadius = 30;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.max(2, lessonCompletionPct) / 100);

  const kpiCards = [
    {
      label: 'Lesson Completion',
      value: `${lessonCompletionPct}%`,
      subtext: `${user.completedTopicIds.length} of ${ALL_TOPICS.length} lessons completed`,
      accentBorder: 'border-t-[3px] border-t-emerald-500',
      iconBox: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
      Icon: CheckCircle2,
      Watermark: ShieldCheck,
    },
    {
      label: 'DevSpace & Projects',
      value: `${user.completedProjectSteps.length}/${TOTAL_PROJECT_STEPS} Steps`,
      subtext: `${DEVSPACE_PROJECTS.length} full-stack Spring Boot + React builds`,
      accentBorder: 'border-t-[3px] border-t-[#1463F3]',
      iconBox: 'bg-blue-50 text-[#1463F3] dark:bg-blue-950/50 dark:text-sky-400',
      Icon: Code2,
      Watermark: Code2,
    },
    {
      label: 'Quiz Performance',
      value: attempts.length > 0 ? `${user.averageQuizScore}%` : 'Ready',
      subtext:
        attempts.length > 0
          ? `${attempts.length} checkpoint quiz${attempts.length === 1 ? '' : 'zes'} completed`
          : 'Take your first checkpoint quiz',
      accentBorder: 'border-t-[3px] border-t-purple-500',
      iconBox: 'bg-purple-50 text-purple-600 dark:bg-purple-950/50 dark:text-purple-400',
      Icon: LayoutGrid,
      Watermark: LayoutGrid,
    },
  ];

  const courseBarPalette: Record<string, string> = {
    'core-java': 'bg-[#1463F3]',
    sql: 'bg-emerald-500',
    'advanced-java': 'bg-indigo-600',
    'react-js': 'bg-sky-500',
  };

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8 space-y-6">
      {isAdmin && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs shadow-2xs dark:border-slate-800 dark:bg-[#0F1624]">
          <span className="text-slate-700 dark:text-slate-200">
            Elevated session active: <span className="font-semibold">{formatPortalRoleLabel(user.role)}</span> (@{user.username}).
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loginDemoStudent}
              className="rounded-xl bg-[#1463F3] px-3 py-1.5 font-semibold text-white hover:bg-[#0F52D1] cursor-pointer"
            >
              Switch to Demo Student (@aarav_dev)
            </button>
            {isSuperAdmin && (
              <Link
                to="/super-admin"
                className="rounded-xl border border-purple-200 bg-purple-50 px-3 py-1.5 font-semibold text-purple-700 hover:border-purple-400 dark:border-purple-500/40 dark:bg-purple-950/40 dark:text-purple-300"
              >
                Super Admin →
              </Link>
            )}
            <Link
              to="/admin"
              className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 font-semibold text-[#1463F3] hover:border-blue-400 dark:border-blue-500/40 dark:bg-blue-950/40 dark:text-sky-300"
            >
              Faculty / Admin →
            </Link>
          </div>
        </div>
      )}

      {/* 1. Interactive Course Flowchart First — Explore Start to Finish */}
      <CourseFlowDiagram embedded />

      {/* 2. Cobalt-Blue Hero Welcome Banner */}
      <motion.section
        initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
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
                Continue through all {COURSES.length} specialized JavaMastery tracks with hands-on Core Java, SQL, Spring Boot, and React JS labs.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/learn/core-java"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0D47C5] shadow-xs hover:bg-blue-50 transition-colors whitespace-nowrap"
              >
                <span>Continue Core Java</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/projects"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/25 backdrop-blur-xs transition-colors whitespace-nowrap"
              >
                <Code2 className="h-4 w-4" />
                <span>DevSpace Projects</span>
              </Link>
              <Link
                to="/achievements"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/25 backdrop-blur-xs transition-colors whitespace-nowrap"
              >
                <Award className="h-4 w-4" />
                <span>Achievements</span>
              </Link>
            </div>

            {/* 3 Translucent Mini Stat Boxes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="rounded-xl border border-white/20 bg-white/12 px-4 py-3 backdrop-blur-xs">
                <span className="block text-[11px] font-medium text-blue-100/85">Account Status</span>
                <span className="mt-0.5 block font-display text-base font-bold text-white">
                  Level {user.currentLevel} · {user.planTier === 'PRO' ? 'Pro' : 'Active'}
                </span>
              </div>
              <div className="rounded-xl border border-white/20 bg-white/12 px-4 py-3 backdrop-blur-xs">
                <span className="block text-[11px] font-medium text-blue-100/85">Overall Progress</span>
                <span className="mt-0.5 block font-mono text-base font-bold text-white tabular-nums">
                  {lessonCompletionPct}% · {user.xpPoints} XP
                </span>
              </div>
              <div className="rounded-xl border border-white/20 bg-white/12 px-4 py-3 backdrop-blur-xs">
                <span className="block text-[11px] font-medium text-blue-100/85">Student Workspace</span>
                <span className="mt-0.5 block font-display text-base font-bold text-white">
                  {COURSES.length} Tracks Ready
                </span>
              </div>
            </div>
          </div>

          {/* Right Stacked Glass Progress Ring Card */}
          <div className="relative self-start lg:self-center shrink-0 pr-2 pt-2">
            <div
              aria-hidden="true"
              className="absolute -top-1 right-0 left-3 bottom-3 rounded-2xl border border-white/20 bg-white/10 rotate-3"
            />
            <div className="relative flex items-center gap-4 rounded-2xl border border-white/25 bg-white/15 px-5 py-4 backdrop-blur-md shadow-lg min-w-[205px]">
              <div className="relative h-18 w-18 flex items-center justify-center shrink-0">
                <svg className="h-18 w-18 -rotate-90" viewBox="0 0 76 76" aria-hidden="true">
                  <circle
                    cx="38"
                    cy="38"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="6"
                  />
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
                  {lessonCompletionPct}%
                </span>
              </div>
              <div>
                <p className="text-[11px] font-medium text-blue-100/90">Readiness</p>
                <p className="font-display text-sm font-bold text-white leading-snug">Track Active</p>
                <p className="text-[11px] text-blue-100/80 mt-0.5 font-mono tabular-nums">
                  <Flame className="inline h-3 w-3 mr-0.5 text-amber-300" />
                  {user.streakDays}d streak
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 2. 3 Top-Bordered Crisp White KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {kpiCards.map((kpi, idx) => {
          const Icon = kpi.Icon;
          const Watermark = kpi.Watermark;
          return (
            <motion.div
              key={kpi.label}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, delay: idx * 0.04 }}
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
            </motion.div>
          );
        })}
      </div>

      {/* 3. Two-Column Main Workspace: Learning Modules (Left) + Royal-Blue Account Card (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Student Learning Modules */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-[#0F1624] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Student Learning Modules
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Your {COURSES.length}-track JavaMastery curriculum and interactive lab workspace
              </p>
            </div>
            <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[10px] font-bold tracking-wider text-[#1463F3] uppercase dark:border-blue-500/35 dark:bg-blue-950/40 dark:text-sky-300">
              STUDENT PORTAL
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {COURSES.map((c, idx) => {
              const done = user.completedTopicIds.filter((id) => id.startsWith(c.slug)).length;
              const pct = Math.round((done / c.totalTopics) * 100);
              const barColor = courseBarPalette[c.slug] ?? 'bg-[#1463F3]';
              return (
                <Link
                  key={c.slug}
                  to={`/learn/${c.slug}`}
                  className="group rounded-xl border border-slate-200 bg-slate-50/70 p-4 hover:border-[#1463F3]/60 hover:bg-white transition-all dark:border-slate-800 dark:bg-[#090D16] dark:hover:border-sky-400/50"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-display text-sm font-bold text-slate-900 group-hover:text-[#1463F3] dark:text-white dark:group-hover:text-sky-400 transition-colors">
                      {c.title}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {done}/{c.totalTopics}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <motion.div
                      initial={prefersReducedMotion ? { scaleX: pct / 100 } : { scaleX: 0 }}
                      animate={{ scaleX: pct / 100 }}
                      transition={{ duration: 0.45, delay: 0.06 * idx, ease: [0.16, 1, 0.3, 1] }}
                      style={{ transformOrigin: 'left' }}
                      className={`h-full w-full rounded-full ${barColor}`}
                    />
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                    <span>{pct}% complete</span>
                    <span className="font-semibold text-[#1463F3] dark:text-sky-400">Open →</span>
                  </p>
                </Link>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              <span className="font-semibold">XP Level Progress:</span>{' '}
              <span className="font-mono tabular-nums text-[#1463F3] dark:text-sky-400">
                {nextLevel ? `${user.xpPoints} / ${nextLevel.minXp} XP to ${nextLevel.title}` : 'Max Rank Reached'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/learn"
                className="text-xs font-semibold text-[#1463F3] hover:underline dark:text-sky-400"
              >
                Open Course Hub →
              </Link>
            </div>
          </div>
        </section>

        {/* Right: Deep Royal-Blue Account Information Card */}
        <aside
          className="lg:col-span-5 rounded-2xl p-6 text-white shadow-[0_14px_32px_rgba(10,27,90,0.22)]"
          style={{
            background: 'linear-gradient(155deg, #0D2D8A 0%, #091B5A 100%)',
          }}
        >
          <h2 className="font-display text-lg font-bold text-white">My Account Information</h2>
          <p className="text-xs text-blue-200/80 mt-0.5">Your registered student account details</p>

          <dl className="mt-5 divide-y divide-white/10 text-xs sm:text-sm">
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-blue-200/80">Full Name</dt>
              <dd className="font-semibold text-white text-right truncate">{user.fullName}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-blue-200/80">Username</dt>
              <dd className="font-mono font-semibold text-white text-right">@{user.username}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-blue-200/80">Email</dt>
              <dd className="font-medium text-white text-right truncate">{user.email}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-blue-200/80">Role</dt>
              <dd className="font-semibold text-sky-300 text-right">{formatPortalRoleLabel(user.role)}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-blue-200/80">Plan Tier</dt>
              <dd className="font-mono font-semibold text-emerald-300 text-right">{user.planTier ?? 'FREE'}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-blue-200/80">Level &amp; Streak</dt>
              <dd className="font-mono font-semibold text-white text-right tabular-nums">
                Lv.{user.currentLevel} · {user.streakDays}d streak
              </dd>
            </div>
          </dl>

          <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/profile"
              className="text-xs font-semibold text-sky-300 hover:text-white transition-colors"
            >
              Manage Profile →
            </Link>
            <Link
              to="/arena"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/12 border border-white/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
            >
              <Swords className="h-3.5 w-3.5" />
              <span>Join BattleZone</span>
            </Link>
          </div>
        </aside>
      </div>

      {/* 5. Recommended Next Chapters, Daily Missions & Streak */}
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Recommended Next Chapters */}
              <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xs dark:border-slate-800 dark:bg-[#0F1624]">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Recommended Next Chapters</h2>
                  <Link to="/learn" className="text-xs font-semibold text-[#1463F3] hover:underline dark:text-sky-400">
                    All {ALL_TOPICS.length} Chapters →
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {recommendedTopics.map((t) => (
                    <Link
                      key={t.id}
                      to={`/learn/${t.courseSlug}/${t.slug}`}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 hover:border-[#1463F3]/60 hover:bg-blue-50/40 dark:border-slate-800 dark:bg-[#090D16] dark:hover:border-sky-400/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#1463F3] dark:bg-blue-950/50 dark:text-sky-400">
                          <BookOpen className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{t.title}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t.moduleTitle} · <span className="text-[#1463F3] dark:text-sky-400 font-semibold">+{t.xpReward} XP</span>
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-[#1463F3] dark:text-sky-400 shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>

              {/* Daily Missions & Streak */}
              <div className="lg:col-span-5 space-y-6">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xs dark:border-slate-800 dark:bg-[#0F1624]">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Daily Missions</h2>
                    <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                      {pendingMissions.length} remaining
                    </span>
                  </div>
                  {loading ? (
                    <div className="h-24 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
                  ) : (
                    <div className="space-y-2.5">
                      {missions.map((m) => (
                        <div
                          key={m.id}
                          className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
                            m.completed
                              ? 'border-emerald-200 bg-emerald-50/75 dark:border-emerald-500/35 dark:bg-emerald-950/25'
                              : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-[#090D16]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <CheckCircle2
                              className={`h-4 w-4 shrink-0 ${m.completed ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-500'}`}
                            />
                            <span className={m.completed ? 'text-emerald-800 dark:text-emerald-300 line-through' : 'text-slate-800 dark:text-slate-200'}>
                              {m.title}
                            </span>
                          </div>
                          <span className="font-mono font-semibold text-[#1463F3] dark:text-sky-400 shrink-0">+{m.xpReward} XP</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 shadow-2xs dark:border-slate-800 dark:bg-[#0F1624]">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">28-Day Coding Streak</h2>
                    <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {user.streakDays} active days
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-2 pt-1">
                    {calendarDays.map((day) => (
                      <div
                        key={day.iso}
                        title={day.iso}
                        className={`h-6 rounded-md ${
                          day.active
                            ? 'bg-[#1463F3] dark:bg-sky-400'
                            : 'bg-slate-100 dark:bg-slate-800'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Quiz Activity */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xs dark:border-slate-800 dark:bg-[#0F1624]">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Recent Quiz Activity</h2>
                <Link to="/arena" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1463F3] hover:underline dark:text-sky-400">
                  <Swords className="h-3.5 w-3.5" />
                  <span>Enter Coding Arena</span>
                </Link>
              </div>
              {attempts.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  You haven&apos;t submitted a topic quiz yet. Open any chapter and click Attempt Quiz!
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {attempts.slice(0, 4).map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs dark:border-slate-800 dark:bg-[#090D16]"
                    >
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">{a.topicTitle}</p>
                        <p className="text-slate-500 dark:text-slate-400">{new Date(a.submittedAt).toLocaleDateString()}</p>
                      </div>
                      <span className={`font-mono font-bold tabular-nums ${a.passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-300'}`}>
                        {a.percentage}% ({a.score} pts)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Assignment Submissions, Resubmission Requests & Official Certificates */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xs dark:border-slate-800 dark:bg-[#0F1624]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      My Assignment Submissions
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {assignmentSubmissions.length} of {PROGRAMMING_ASSIGNMENTS.length} assignments submitted ·{' '}
                      {assignmentSubmissions.filter((s) => s.status === 'APPROVED').length} approved ·{' '}
                      {assignmentSubmissions.filter((s) => s.status === 'NEEDS_RESUBMISSION').length} need resubmission
                    </p>
                  </div>
                  <Link
                    to="/learn?tab=assignments"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1463F3] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F52D1] transition-colors"
                  >
                    <FolderUp className="h-3.5 w-3.5" />
                    <span>Submit Assignments</span>
                  </Link>
                </div>

                {assignmentSubmissions.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center space-y-2">
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      No assignment files or folders submitted yet. Open Programming Assignments to upload your solution files or folder.
                    </p>
                    <Link
                      to="/learn?tab=assignments"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1463F3] dark:text-sky-400 hover:underline"
                    >
                      Go to Assignments →
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {assignmentSubmissions.map((sub) => (
                      <div
                        key={sub.id}
                        className={`rounded-xl border p-4 space-y-2.5 text-xs ${
                          sub.status === 'NEEDS_RESUBMISSION'
                            ? 'border-amber-300 bg-amber-50/70 dark:border-amber-500/40 dark:bg-amber-950/20'
                            : sub.status === 'APPROVED'
                              ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/35 dark:bg-emerald-950/15'
                              : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-[#090D16]'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-sm text-slate-900 dark:text-white">{sub.assignmentTitle}</p>
                            <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                              {sub.folderName ? `Folder: ${sub.folderName} · ` : ''}
                              {sub.files.length} file{sub.files.length === 1 ? '' : 's'} · Attempt #{sub.attemptNumber} · Updated{' '}
                              {new Date(sub.updatedAt).toLocaleDateString()}
                            </p>
                          </div>
                          {sub.status === 'APPROVED' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" />
                              Approved{sub.gradeLabel ? ` · ${sub.gradeLabel}` : ''}
                            </span>
                          ) : sub.status === 'NEEDS_RESUBMISSION' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              <AlertTriangle className="h-3 w-3" />
                              Resubmit Requested
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                              <Clock className="h-3 w-3" />
                              Pending Review
                            </span>
                          )}
                        </div>

                        {sub.facultyFeedback && (
                          <div className="rounded-lg bg-white/80 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 px-3 py-2 text-slate-700 dark:text-slate-200">
                            <span className="font-semibold">Faculty Note:</span> {sub.facultyFeedback}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setViewingSubmission(sub)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:border-[#1463F3] hover:text-[#1463F3] dark:border-slate-700 dark:bg-[#0F1624] dark:text-slate-200 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>View Files</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setResubmitTarget(sub)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold cursor-pointer ${
                              sub.status === 'NEEDS_RESUBMISSION'
                                ? 'bg-amber-600 text-white hover:bg-amber-500'
                                : 'border border-blue-200 bg-blue-50 text-[#1463F3] hover:bg-blue-100 dark:border-blue-500/35 dark:bg-blue-950/35 dark:text-sky-300'
                            }`}
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>{sub.status === 'NEEDS_RESUBMISSION' ? 'Resubmit Assignment' : 'Update Files'}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xs dark:border-slate-800 dark:bg-[#0F1624]">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      My Official Certificates
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Verified credentials issued by Faculty &amp; Super Admin
                    </p>
                  </div>
                  <Award className="h-5 w-5 text-amber-500 shrink-0" />
                </div>

                {certificates.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    No certificates issued yet. Complete assignments and submit them for faculty approval to earn your verified certificate.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {certificates.map((cert) => (
                      <div
                        key={cert.id}
                        className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-2.5 dark:border-amber-500/30 dark:bg-amber-950/15"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-mono text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                              {cert.certificateCode}
                            </p>
                            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                              {cert.programTitle}
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                              {cert.gradeOrScore} · Issued {cert.issueDate}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setViewingCert(cert)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1463F3] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F52D1] transition-colors cursor-pointer"
                        >
                          <Award className="h-3.5 w-3.5" />
                          <span>View &amp; Download Certificate</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
      </div>

      <AssignmentSubmissionModal
        open={Boolean(resubmitTarget)}
        assignment={
          resubmitTarget
            ? PROGRAMMING_ASSIGNMENTS.find((a) => a.id === resubmitTarget.assignmentId) ?? null
            : null
        }
        existingSubmission={resubmitTarget}
        onClose={() => setResubmitTarget(null)}
        onSubmitted={(updated) => {
          setAssignmentSubmissions((prev) => {
            const idx = prev.findIndex((x) => x.id === updated.id);
            if (idx >= 0) {
              const next = [...prev];
              next[idx] = updated;
              return next;
            }
            return [updated, ...prev];
          });
        }}
      />

      <SubmissionViewerModal
        submission={viewingSubmission}
        canReview={false}
        onRequestResubmit={(sub) => setResubmitTarget(sub)}
        onClose={() => setViewingSubmission(null)}
      />

      <CertificateStudioModal
        open={Boolean(viewingCert)}
        mode="view"
        certificate={viewingCert}
        onClose={() => setViewingCert(null)}
      />
    </div>
  );
}
