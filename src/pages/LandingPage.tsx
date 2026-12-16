import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Award,
  BarChart3,
  Check,
  Code2,
  Crown,
  Database,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Link2,
  Lock,
  LogOut,
  Mail,
  MonitorPlay,
  Phone,
  Shield,
  ShieldCheck,
  TrendingUp,
  User,
  Users,
  Wrench,
} from 'lucide-react';
import { ALL_TOPICS } from '../data/curriculum';
import { DEVSPACE_PROJECTS } from '../data/projects/devspaceProjects';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { UserRole } from '../types/domain';
import { formatPortalRoleLabel, isAdminOrHigher, isSuperAdminRole } from '../utils/accessControl';
import { ForgotPasswordModal } from '../components/ForgotPasswordModal';

type PortalMode = 'login' | 'register';
type PortalRole = 'student' | 'admin' | 'super-admin';

interface OrbitNodeConfig {
  id: string;
  label: string;
  sublabel: string;
  radius: number;
  startDeg: number;
  duration: number;
  direction: 1 | -1;
  to: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const ORBIT_NODES: OrbitNodeConfig[] = [
  {
    id: 'labs',
    label: 'Interactive Video & Code Labs',
    sublabel: 'Core Java + React live runner',
    radius: 176,
    startDeg: -42,
    duration: 28,
    direction: 1,
    to: '/learn/core-java',
    Icon: MonitorPlay,
  },
  {
    id: 'database',
    label: 'SQL & MySQL Schema Labs',
    sublabel: '24 chapters · Joins & Indexing',
    radius: 132,
    startDeg: 26,
    duration: 22,
    direction: 1,
    to: '/learn/sql',
    Icon: Database,
  },
  {
    id: 'curriculum',
    label: '113 Chapters & Certificates',
    sublabel: 'Verified placement tracks',
    radius: 176,
    startDeg: 120,
    duration: 28,
    direction: 1,
    to: '/learn',
    Icon: GraduationCap,
  },
  {
    id: 'security',
    label: 'Spring Security & Coding Arena',
    sublabel: 'Live multiplayer rooms',
    radius: 88,
    startDeg: 196,
    duration: 18,
    direction: -1,
    to: '/arena',
    Icon: ShieldCheck,
  },
];

const STACK_SHORTCUTS = [
  { label: 'Core Java', to: '/learn/core-java' },
  { label: 'SQL & MySQL', to: '/learn/sql' },
  { label: 'Spring Boot', to: '/learn/advanced-java' },
  { label: 'React JS', to: '/learn/react-js' },
  { label: 'DevSpace', to: '/projects' },
  { label: 'Interview PDF', to: '/interview' },
];

const DAILY_QUOTES = [
  {
    quote: 'Programs must be written for people to read, and only incidentally for machines to execute.',
    author: 'Harold Abelson',
  },
  {
    quote: 'First, solve the problem. Then, write the code.',
    author: 'John Johnson',
  },
  {
    quote: 'Simplicity is prerequisite for reliability.',
    author: 'Edsger W. Dijkstra',
  },
];

const REMEMBERED_EMAIL_KEY = 'jm_remembered_email';

export function LandingPage() {
  const [billingMode, setBillingMode] = useState<'monthly' | 'lifetime'>('monthly');
  const [portalMode, setPortalMode] = useState<PortalMode>('login');
  const [portalRole, setPortalRole] = useState<PortalRole>('student');

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(REMEMBERED_EMAIL_KEY) || '';
    } catch {
      return '';
    }
  });
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [passcode, setPasscode] = useState('');
  const [rememberEmail, setRememberEmail] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [pendingNotice, setPendingNotice] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);

  const [hoveredOrbit, setHoveredOrbit] = useState<OrbitNodeConfig | null>(null);
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [joinPopoverOpen, setJoinPopoverOpen] = useState(false);
  const [roomCodeInput, setRoomCodeInput] = useState('');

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
    logout,
  } = useAuth();

  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    api.get('/super-admin/bootstrap-status').then(({ data }) => setSuperStatus(data)).catch(() => {});
  }, []);

  const workspaceHome = isSuperAdmin ? '/super-admin' : isAdmin ? '/admin' : '/dashboard';
  const activeQuote = DAILY_QUOTES[quoteIdx];

  const superNeedsPasscode = Boolean(
    superStatus && (superStatus.envPasscodeConfigured || superStatus.superAdminClaimed)
  );

  const finishAuthNavigation = (actualRole: UserRole) => {
    const dest = isSuperAdminRole(actualRole)
      ? '/super-admin'
      : isAdminOrHigher(actualRole)
        ? '/admin'
        : '/dashboard';
    navigate(dest, { replace: true });
  };

  const persistRememberedEmail = (addr: string) => {
    try {
      if (rememberEmail && addr.trim()) {
        localStorage.setItem(REMEMBERED_EMAIL_KEY, addr.trim());
      } else {
        localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }
    } catch {
      // ignore storage errors
    }
  };

  const handlePortalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setPendingNotice('');
    setSubmitting(true);
    try {
      persistRememberedEmail(email);

      if (portalMode === 'login') {
        const loggedUser = await login(email, password);
        if (portalRole === 'super-admin' && !isSuperAdminRole(loggedUser.role)) {
          setError(
            `Signed in as @${loggedUser.username} (${formatPortalRoleLabel(loggedUser.role)}), which does not have Super Admin privileges.`
          );
          return;
        }
        if (portalRole === 'admin' && !isAdminOrHigher(loggedUser.role)) {
          setError(
            `Signed in as @${loggedUser.username} (${formatPortalRoleLabel(loggedUser.role)}), which does not have Faculty / Admin privileges.`
          );
          return;
        }
        finishAuthNavigation(loggedUser.role);
        return;
      }

      if (portalRole === 'student') {
        const outcome = await register(username, email, fullName, password, 'ROLE_USER', mobileNumber);
        if (outcome.pendingApproval) {
          setPendingNotice(
            outcome.message ||
              'Registration submitted! Your Student account is awaiting Super Admin approval before you can sign in.'
          );
          setPassword('');
          setPortalMode('login');
          return;
        }
        finishAuthNavigation(outcome.user.role);
        return;
      }

      if (portalRole === 'admin') {
        const outcome = await registerAdmin(username, email, fullName, password, undefined, mobileNumber);
        if (outcome.pendingApproval) {
          setPendingNotice(
            outcome.message ||
              'Faculty / Admin registration submitted! Your account is awaiting Super Admin approval before you can sign in.'
          );
          setPassword('');
          setPortalMode('login');
          return;
        }
        finishAuthNavigation(outcome.user.role);
        return;
      }

      const created = await registerSuperAdmin(username, email, fullName, password, passcode, mobileNumber);
      finishAuthNavigation(created.role);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinRoomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = roomCodeInput.trim().toUpperCase();
    if (!clean) return;
    setJoinPopoverOpen(false);
    navigate(`/arena/join/${encodeURIComponent(clean)}`);
  };

  const plans = [
    {
      id: 'starter',
      name: 'Starter Free Trial',
      kicker: 'Explore fundamentals before upgrading',
      price: '$0',
      period: 'Free forever',
      highlight: false,
      ctaLabel: user ? 'Open Workspace Dashboard' : 'Start Free Account',
      ctaTo: user ? workspaceHome : '/auth?mode=register&next=%2Fdashboard',
      features: [
        'First 3 Core Java chapters + Ch. 1 of SQL, Spring Boot & React',
        'Interactive Left-Drawer learning workspace & animated progress tracker',
        'Join any live teacher Quiz Arena link with zero setup',
        'Preview Step 1–2 of the Student Management DevSpace project',
      ],
    },
    {
      id: 'pro',
      name: 'Pro Full-Stack Pass',
      kicker: 'Recommended for students & job seekers',
      price: billingMode === 'monthly' ? '$19' : '$129',
      period: billingMode === 'monthly' ? 'per month · cancel anytime' : 'one-time lifetime access',
      highlight: true,
      ctaLabel: 'Get Pro Full-Stack Pass',
      ctaTo: `/auth?mode=register&plan=pro&billing=${billingMode}&next=%2Fdashboard`,
      features: [
        `All ${ALL_TOPICS.length} Java, SQL, Spring Boot & React chapters + Deep Dives`,
        `All ${DEVSPACE_PROJECTS.length} step-by-step full-stack projects + Project Defense Q&A`,
        'Technical, HR & Project Interview Prep with one-click PDF export',
        'Host unlimited Quiz Arena rooms + printable A4 Winner Certificates',
      ],
    },
    {
      id: 'campus',
      name: 'Classroom & Campus Cohort',
      kicker: 'Built for faculty, admins & campuses',
      price: billingMode === 'monthly' ? '$99' : '$599',
      period: billingMode === 'monthly' ? 'per month · up to 100 seats' : 'per year · up to 100 seats',
      highlight: false,
      ctaLabel: 'Open Faculty / Admin Console',
      ctaTo: '/admin',
      features: [
        'Host live multiplayer quizzes for up to 100 students per room',
        'One-click invite links with automatic Winner Voice Announcer',
        'Faculty / Admin & Super Admin consoles for cohorts, roles & question banks',
        'Student progress analytics & verified completion certificates',
      ],
    },
  ];

  return (
    <div className="bg-white text-slate-900 dark:bg-[#090D16] dark:text-slate-100">
      {/* 1. Split-Screen Cohort Portal Hero */}
      <section id="intro" className="grid grid-cols-1 lg:grid-cols-12 min-h-[calc(100vh)] border-b border-slate-200 dark:border-slate-800/80">
        {/* LEFT PANEL: Cobalt Blue Showcase + Moving Orbiting Icons around the D */}
        <div
          className="lg:col-span-6 relative overflow-hidden text-white flex flex-col justify-between px-6 py-8 sm:px-10 sm:py-10 lg:px-12 lg:py-10"
          style={{
            background: 'linear-gradient(155deg, #0D47C5 0%, #1151DA 48%, #0A37A3 100%)',
          }}
        >
          {/* Subtle Architectural Grid Overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'linear-gradient(rgba(255,255,255,0.065) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.065) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
            }}
          />

          {/* Top-Left Brand Lockup */}
          <div className="relative z-20 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400/90 to-blue-600/90 border border-white/30 shadow-[0_8px_24px_rgba(8,30,90,0.4)] font-display text-xl font-bold text-white select-none">
                D
              </div>
              <div>
                <div className="font-display text-lg font-bold tracking-tight text-white leading-tight">
                  JavaMastery
                </div>
                <div className="text-[10px] font-semibold tracking-[0.22em] text-blue-100/85 uppercase mt-0.5">
                  — Developer Portal
                </div>
              </div>
            </div>
          </div>

          {/* Middle Hero Copy + Orbiting D Hub */}
          <div className="relative z-10 my-8 lg:my-auto py-4">
            {/* Orbiting Visual Stage (Positioned on right half of blue panel on desktop, stacked cleanly on smaller screens) */}
            <div className="hidden lg:block pointer-events-none lg:pointer-events-auto lg:absolute lg:-right-8 xl:right-4 lg:top-1/2 lg:-translate-y-1/2 z-10">
              <OrbitAroundD
                prefersReducedMotion={Boolean(prefersReducedMotion)}
                onHoverNode={setHoveredOrbit}
                onSelectNode={(to) => navigate(to)}
              />
            </div>

            {/* Hero Copy Stack */}
            <div className="relative z-20 max-w-md space-y-5">
              <div className="inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.12em] uppercase text-blue-50 backdrop-blur-xs">
                Welcome to the Developer Portal
              </div>

              <h1 className="font-display text-4xl sm:text-[2.85rem] font-bold tracking-tight text-white leading-[1.08] text-balance">
                Master Java.
                <br />
                Build real projects.
                <br />
                Launch your career.
              </h1>

              <p className="text-sm sm:text-[15px] text-blue-100/90 leading-relaxed max-w-[390px]">
                One connected platform to master Core Java, SQL, Spring Boot, and React JS with interactive labs and industry projects.
              </p>

              {/* 3 Feature Highlight Rows */}
              <div className="space-y-3.5 pt-2 max-w-[360px]">
                <div className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 backdrop-blur-xs">
                    <BarChart3 className="h-4.5 w-4.5 text-white" />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-white leading-snug">
                      Structured {ALL_TOPICS.length}-chapter curriculum
                    </h2>
                    <p className="text-xs text-blue-100/80 mt-0.5 leading-relaxed">
                      Core Java, SQL, Spring Boot, and React JS in one place.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 backdrop-blur-xs">
                    <TrendingUp className="h-4.5 w-4.5 text-white" />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-white leading-snug">
                      Interactive labs &amp; progress tracking
                    </h2>
                    <p className="text-xs text-blue-100/80 mt-0.5 leading-relaxed">
                      Live Java runner, topic quizzes, XP streaks, and cohort rankings.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 backdrop-blur-xs">
                    <Link2 className="h-4.5 w-4.5 text-white" />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-white leading-snug">
                      Connected arena &amp; project defense
                    </h2>
                    <p className="text-xs text-blue-100/80 mt-0.5 leading-relaxed">
                      {DEVSPACE_PROJECTS.length} portfolio projects, live BattleZone rooms, and certificates.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Mobile/Tablet Orbit Display */}
            <div className="mt-8 flex justify-center lg:hidden">
              <div className="scale-[0.82] sm:scale-95 origin-center">
                <OrbitAroundD
                  prefersReducedMotion={Boolean(prefersReducedMotion)}
                  onHoverNode={setHoveredOrbit}
                  onSelectNode={(to) => navigate(to)}
                />
              </div>
            </div>

            {/* Active Orbit Hover Callout (when user hovers an orbiting icon) */}
            <div className="relative z-20 mt-3 min-h-[24px]">
              <AnimatePresence mode="wait">
                {hoveredOrbit && (
                  <motion.div
                    key={hoveredOrbit.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15 }}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/12 px-3 py-1 text-xs text-white backdrop-blur-md"
                  >
                    <hoveredOrbit.Icon className="h-3.5 w-3.5 text-sky-200" />
                    <span className="font-semibold">{hoveredOrbit.label}</span>
                    <span className="text-blue-100/80">· {hoveredOrbit.sublabel}</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Bottom Tech Stack Horizontal Marquee + Thought of the Day Card */}
          <div className="relative z-20 space-y-4 min-w-0">
            <div
              className="jm-marquee-mask relative overflow-hidden py-0.5"
              style={{
                maskImage: 'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
              }}
            >
              <div className="jm-marquee-track items-center">
                {[0, 1].map((dupIdx) => (
                  <div key={dupIdx} className="flex items-center gap-2.5 pr-2.5" aria-hidden={dupIdx === 1}>
                    {STACK_SHORTCUTS.map((item) => (
                      <Link
                        key={`${dupIdx}-${item.label}`}
                        to={item.to}
                        tabIndex={dupIdx === 1 ? -1 : undefined}
                        className="rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-xs font-medium text-white/95 hover:bg-white/25 hover:border-white/45 transition-colors whitespace-nowrap shrink-0"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-white/20 bg-white/10 backdrop-blur-sm p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <button
                  type="button"
                  onClick={() => setQuoteIdx((prev) => (prev + 1) % DAILY_QUOTES.length)}
                  className="text-[11px] font-semibold tracking-[0.14em] uppercase text-blue-100/80 hover:text-white transition-colors cursor-pointer"
                  title="Show next engineering quote"
                >
                  — Thought of the Day
                </button>
                <span aria-hidden="true" className="font-serif text-2xl leading-none text-white/35 select-none">
                  ”
                </span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-white/95 leading-relaxed">
                “{activeQuote.quote}” <span className="text-blue-100/85 font-normal">— {activeQuote.author}</span>
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Clean White Portal Auth Workspace */}
        <div className="lg:col-span-6 bg-white dark:bg-[#0B111E] flex flex-col justify-between px-6 py-7 sm:px-10 lg:px-14">
          {/* Top Utility Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <a
              href="#tools-stack"
              className="text-xs sm:text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              View Full-Stack Curriculum Stack
            </a>

            <div className="flex items-center gap-2.5 relative">
              <ThemeToggle compact />
              <button
                type="button"
                onClick={() => setJoinPopoverOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-blue-500 hover:text-blue-700 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-200 dark:hover:border-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Award className="h-3.5 w-3.5 text-blue-600 dark:text-sky-400" />
                <span>Join Quiz Room</span>
              </button>

              {joinPopoverOpen && (
                <form
                  onSubmit={handleJoinRoomSubmit}
                  className="absolute right-0 top-full mt-2 z-30 w-72 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl dark:border-slate-700 dark:bg-[#0F172A] space-y-2.5"
                >
                  <label htmlFor="quick-room-code" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Enter BattleZone Room Code
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="quick-room-code"
                      type="text"
                      value={roomCodeInput}
                      onChange={(e) => setRoomCodeInput(e.target.value)}
                      placeholder="e.g. JM-CORE01"
                      className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-mono text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[#1463F3] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F52D1] whitespace-nowrap cursor-pointer"
                    >
                      Join
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Center Portal Form */}
          <div className="my-auto py-8 w-full max-w-[430px] mx-auto">
            {user ? (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Welcome back, {user.fullName.split(' ')[0]}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                    Active session as <span className="font-semibold text-slate-800 dark:text-slate-200">@{user.username}</span> ·{' '}
                    {formatPortalRoleLabel(user.role)}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-[#0F172A] space-y-4">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#090D16]">
                      <span className="text-slate-500 dark:text-slate-400 block">XP Balance</span>
                      <span className="font-mono text-lg font-bold text-blue-600 dark:text-sky-400 tabular-nums">
                        {user.xpPoints} XP
                      </span>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#090D16]">
                      <span className="text-slate-500 dark:text-slate-400 block">Completed Topics</span>
                      <span className="font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                        {user.completedTopicIds.length} / {ALL_TOPICS.length}
                      </span>
                    </div>
                  </div>

                  <Link
                    to={workspaceHome}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1463F3] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0F52D1] transition-colors"
                  >
                    <span>
                      {isSuperAdmin
                        ? 'Open Super Admin Dashboard'
                        : isAdmin
                          ? 'Open Faculty / Admin Dashboard'
                          : 'Open Student Dashboard'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>

                  <div className="grid grid-cols-2 gap-2.5">
                    <Link
                      to="/learn"
                      className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-blue-500 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-200"
                    >
                      Course Modules
                    </Link>
                    <button
                      type="button"
                      onClick={logout}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-rose-400 hover:text-rose-600 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-200 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-5">
                  <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {portalMode === 'register'
                      ? `Register ${portalRole === 'super-admin' ? 'Super Admin' : portalRole === 'admin' ? 'Faculty / Admin' : 'Student'}`
                      : `${portalRole === 'super-admin' ? 'Super Admin' : portalRole === 'admin' ? 'Faculty / Admin' : 'Student'} Sign In`}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                    Access your syllabus modules, interactive labs, DevSpace projects, and certificate tracker.
                  </p>
                </div>

                {/* 3-Role Selector directly on Login / Register Page */}
                <div
                  role="tablist"
                  aria-label="Select portal role"
                  className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 mb-3 dark:bg-[#11192B] border border-slate-200/70 dark:border-slate-800"
                >
                  {(
                    [
                      { id: 'student', label: 'Student' },
                      { id: 'admin', label: 'Faculty / Admin' },
                      { id: 'super-admin', label: 'Super Admin' },
                    ] as const
                  ).map((r) => {
                    const active = portalRole === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setPortalRole(r.id);
                          setError('');
                          setPendingNotice('');
                        }}
                        className={`rounded-lg py-2 px-2 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1A253C] dark:text-white'
                            : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        {r.label}
                      </button>
                    );
                  })}
                </div>

                {/* Sign In / Register Switcher */}
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 mb-5 dark:bg-[#11192B] border border-slate-200/70 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setPortalMode('login');
                      setError('');
                    }}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      portalMode === 'login'
                        ? 'bg-[#1463F3] text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPortalMode('register');
                      setError('');
                      setPendingNotice('');
                    }}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      portalMode === 'register'
                        ? 'bg-[#1463F3] text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    Register
                  </button>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200"
                  >
                    <span>{error}</span>
                    {portalMode === 'register' && error.toLowerCase().includes('already registered') && (
                      <button
                        type="button"
                        onClick={() => {
                          setPortalMode('login');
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
                  <div
                    role="status"
                    className="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200"
                  >
                    {pendingNotice}
                  </div>
                )}

                <form onSubmit={handlePortalSubmit} className="space-y-4">
                  {/* Full Name + Username when Registering */}
                  {portalMode === 'register' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="portal-fullname" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                          Full Name
                        </label>
                        <div className="relative">
                          <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <input
                            id="portal-fullname"
                            type="text"
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder={portalRole === 'admin' ? 'Prof. Kavita Rao' : 'Aarav Mehta'}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0F172A] dark:text-white dark:placeholder-slate-500"
                          />
                        </div>
                      </div>
                      <div>
                        <label htmlFor="portal-username" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                          Username
                        </label>
                        <input
                          id="portal-username"
                          type="text"
                          required
                          minLength={3}
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder={portalRole === 'admin' ? 'kavita_faculty' : 'aarav_codes'}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0F172A] dark:text-white dark:placeholder-slate-500"
                        />
                      </div>
                    </div>
                  )}

                  {/* Email Address */}
                  <div>
                    <label htmlFor="portal-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        id="portal-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={
                          portalRole === 'super-admin'
                            ? 'superadmin@javamastery.dev'
                            : portalRole === 'admin'
                              ? 'faculty@javamastery.dev'
                              : 'student@university.edu'
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0F172A] dark:text-white dark:placeholder-slate-500"
                      />
                    </div>
                  </div>

                  {portalMode === 'register' && (
                    <div>
                      <label htmlFor="portal-mobile" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Mobile number <span className="font-normal text-slate-400">(for inbuilt password recovery)</span>
                      </label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          id="portal-mobile"
                          type="tel"
                          autoComplete="tel"
                          value={mobileNumber}
                          onChange={(e) => setMobileNumber(e.target.value)}
                          placeholder="e.g., +91 98765 43210"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0F172A] dark:text-white dark:placeholder-slate-500"
                        />
                      </div>
                    </div>
                  )}

                  {/* Password */}
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label htmlFor="portal-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Password{' '}
                        {portalRole !== 'student' && (
                          <span className="font-normal text-slate-400">(8+ characters)</span>
                        )}
                      </label>
                      {portalMode === 'login' && (
                        <button
                          type="button"
                          onClick={() => setForgotOpen(true)}
                          className="text-xs font-semibold text-[#1463F3] hover:underline dark:text-sky-400 cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        id="portal-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={portalMode === 'register' ? 'new-password' : 'current-password'}
                        required
                        minLength={portalRole !== 'student' ? 8 : 6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0F172A] dark:text-white dark:placeholder-slate-500"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {portalMode === 'register' && (portalRole === 'student' || portalRole === 'admin') && (
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                      <KeyRound className="h-3.5 w-3.5 shrink-0 text-[#1463F3]" />
                      <span>Your registration will be reviewed and approved by Super Admin before you can sign in.</span>
                    </p>
                  )}

                  {/* Passcode for Super Admin registration when already claimed */}
                  {portalMode === 'register' && portalRole === 'super-admin' && (
                    superNeedsPasscode ? (
                      <div>
                        <label htmlFor="portal-sa-passcode" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                          Super Admin Authorization Passcode
                        </label>
                        <div className="relative">
                          <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <input
                            id="portal-sa-passcode"
                            type="password"
                            required
                            value={passcode}
                            onChange={(e) => setPasscode(e.target.value)}
                            placeholder={superStatus?.envPasscodeConfigured ? 'Enter server SUPER_ADMIN_PASSCODE' : 'Enter existing Super Admin password'}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0F172A] dark:text-white"
                          />
                        </div>
                        {superStatus?.envPasscodeConfigured && (
                          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                            Matches <code className="font-mono">SUPER_ADMIN_PASSCODE</code> in Settings → Secrets (or clear that secret to register directly).
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-[11px] text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                        <KeyRound className="h-3.5 w-3.5 shrink-0" />
                        <span>First-time Super Admin setup: your password claims platform governance.</span>
                      </p>
                    )
                  )}

                  {/* Remember Email Checkbox */}
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberEmail}
                      onChange={(e) => setRememberEmail(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-[#1463F3] focus:ring-[#1463F3]"
                    />
                    <span>Remember my email</span>
                  </label>

                  {/* Primary Submit Button */}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1463F3] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#0F52D1] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <span>
                      {submitting
                        ? 'Authenticating...'
                        : portalMode === 'register'
                          ? `Register ${portalRole === 'super-admin' ? 'Super Admin' : portalRole === 'admin' ? 'Faculty / Admin' : 'Student'} Account`
                          : `Sign in as ${portalRole === 'super-admin' ? 'Super Admin' : portalRole === 'admin' ? 'Faculty / Admin' : 'Student'}`}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                {/* Secondary Account Toggle Link */}
                <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
                  {portalMode === 'register' ? (
                    <>
                      Already approved?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setPortalMode('login');
                          setError('');
                        }}
                        className="font-semibold text-[#1463F3] hover:underline dark:text-sky-400 cursor-pointer"
                      >
                        Sign in to your portal
                      </button>
                    </>
                  ) : (
                    <>
                      New to JavaMastery?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setPortalMode('register');
                          setError('');
                          setPendingNotice('');
                        }}
                        className="font-semibold text-[#1463F3] hover:underline dark:text-sky-400 cursor-pointer"
                      >
                        Register for approval
                      </button>
                    </>
                  )}
                </p>

                <ForgotPasswordModal
                  open={forgotOpen}
                  onClose={() => setForgotOpen(false)}
                  initialEmail={email}
                  roleHint={portalRole}
                  onSuccess={(resetEmail) => {
                    setEmail(resetEmail);
                    setPassword('');
                    setPortalMode('login');
                    setError('');
                  }}
                />
              </div>
            )}
          </div>

          {/* Quiet Portal Footer Strip */}
          <div className="pt-2 text-center text-[11px] text-slate-400 dark:text-slate-500">
            JavaMastery Portal · Full-Stack Cohort Program · {ALL_TOPICS.length} Chapters &amp; {DEVSPACE_PROJECTS.length} Projects
          </div>
        </div>
      </section>

      {/* 2. Tools You Will Learn */}
      <section id="tools-stack" className="bg-white dark:bg-[#090D16] border-b border-slate-200 dark:border-slate-800/80 py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0F1624]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  <Wrench className="h-4.5 w-4.5 text-[#1463F3] dark:text-sky-400 shrink-0" />
                  <span>Tools You Will Learn</span>
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Core industry toolkit required for job-ready Full-Stack Java Developers (Beginner to Advanced).
                </p>
              </div>
              <Link
                to="/learn"
                className="text-xs font-semibold text-[#1463F3] hover:underline dark:text-sky-400 whitespace-nowrap shrink-0"
              >
                4 Core Stack Platforms
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* 1. Core Java */}
              <Link
                to="/learn/core-java"
                className="group flex items-start gap-3.5 rounded-xl border border-slate-200 bg-slate-50/50 p-4 hover:border-blue-400 hover:bg-white transition-all dark:border-slate-800 dark:bg-[#0B111E] dark:hover:border-sky-400/60"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-700 dark:bg-[#111A2E]">
                  <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
                    <path d="M15 7c2 2-1.5 3.5 0 5.5M20 6c2 2-1.5 3.5 0 5.5" fill="none" stroke="#EA580C" strokeWidth="2" strokeLinecap="round" />
                    <path d="M9 15h14v7a6 6 0 0 1-6 6h-2a6 6 0 0 1-6-6v-7z" fill="#2563EB" />
                    <path d="M23 16.5h2.5a2.5 2.5 0 0 1 0 5H23" fill="none" stroke="#2563EB" strokeWidth="2.2" />
                    <path d="M8 30h17" stroke="#EA580C" strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-bold text-slate-900 group-hover:text-[#1463F3] dark:text-white dark:group-hover:text-sky-400 transition-colors">
                    Core Java
                  </h3>
                  <p className="text-xs font-semibold text-[#1463F3] dark:text-sky-400 mt-0.5 leading-snug">
                    OOP, Collections &amp; Streams
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                    Classes, Generics, Exception Handling, Java 21 Lambdas
                  </p>
                </div>
              </Link>

              {/* 2. SQL & MySQL */}
              <Link
                to="/learn/sql"
                className="group flex items-start gap-3.5 rounded-xl border border-slate-200 bg-slate-50/50 p-4 hover:border-blue-400 hover:bg-white transition-all dark:border-slate-800 dark:bg-[#0B111E] dark:hover:border-sky-400/60"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-700 dark:bg-[#111A2E]">
                  <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
                    <ellipse cx="18" cy="10" rx="9" ry="4" fill="#0EA5E9" />
                    <path d="M9 10v6c0 2.2 4 4 9 4s9-1.8 9-4v-6" fill="#0284C7" />
                    <path d="M9 16v6c0 2.2 4 4 9 4s9-1.8 9-4v-6" fill="#0369A1" />
                    <path d="M9 22v5c0 2.2 4 4 9 4s9-1.8 9-4v-5" fill="#1E40AF" />
                    <text x="18" y="21" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#FFFFFF" fontFamily="monospace">
                      SQL
                    </text>
                  </svg>
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-bold text-slate-900 group-hover:text-[#1463F3] dark:text-white dark:group-hover:text-sky-400 transition-colors">
                    SQL &amp; MySQL
                  </h3>
                  <p className="text-xs font-semibold text-[#1463F3] dark:text-sky-400 mt-0.5 leading-snug">
                    Relational Databases &amp; Querying
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                    Joins, Subqueries, B-Tree Indexes, ACID, 3NF Schemas
                  </p>
                </div>
              </Link>

              {/* 3. Spring Boot */}
              <Link
                to="/learn/advanced-java"
                className="group flex items-start gap-3.5 rounded-xl border border-slate-200 bg-slate-50/50 p-4 hover:border-blue-400 hover:bg-white transition-all dark:border-slate-800 dark:bg-[#0B111E] dark:hover:border-sky-400/60"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-700 dark:bg-[#111A2E]">
                  <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
                    <polygon points="18,4 30,11 30,25 18,32 6,25 6,11" fill="#16A34A" />
                    <path d="M18 10v14M18 10l-5 5M18 10l5 5" fill="none" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
                    <circle cx="18" cy="25" r="2" fill="#FFFFFF" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-bold text-slate-900 group-hover:text-[#1463F3] dark:text-white dark:group-hover:text-sky-400 transition-colors">
                    Spring Boot
                  </h3>
                  <p className="text-xs font-semibold text-[#1463F3] dark:text-sky-400 mt-0.5 leading-snug">
                    REST APIs, JPA &amp; Security
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                    Spring Boot 3.4, JWT Auth, JUnit 5, Maven &amp; Docker
                  </p>
                </div>
              </Link>

              {/* 4. React JS */}
              <Link
                to="/learn/react-js"
                className="group flex items-start gap-3.5 rounded-xl border border-slate-200 bg-slate-50/50 p-4 hover:border-blue-400 hover:bg-white transition-all dark:border-slate-800 dark:bg-[#0B111E] dark:hover:border-sky-400/60"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-700 dark:bg-[#111A2E]">
                  <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
                    <circle cx="18" cy="18" r="2.6" fill="#0EA5E9" />
                    <ellipse cx="18" cy="18" rx="12" ry="4.8" fill="none" stroke="#0EA5E9" strokeWidth="1.8" />
                    <ellipse cx="18" cy="18" rx="12" ry="4.8" fill="none" stroke="#0EA5E9" strokeWidth="1.8" transform="rotate(60 18 18)" />
                    <ellipse cx="18" cy="18" rx="12" ry="4.8" fill="none" stroke="#0EA5E9" strokeWidth="1.8" transform="rotate(120 18 18)" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-bold text-slate-900 group-hover:text-[#1463F3] dark:text-white dark:group-hover:text-sky-400 transition-colors">
                    React JS
                  </h3>
                  <p className="text-xs font-semibold text-[#1463F3] dark:text-sky-400 mt-0.5 leading-snug">
                    Modern UI &amp; API Integration
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                    Hooks, Router, TypeScript, Axios, Tailwind CSS
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Plans & Enrollment Section */}
      <section id="plans" className="bg-slate-100/70 dark:bg-[#0B101B]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-semibold text-sky-600 dark:text-sky-400 mb-2">Learning &amp; Cohort Plans</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight text-balance">
                Simple plans for students, graduates, and campuses
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
                Start free inside the workspace, or unlock every full-stack project, interview PDF pack, and unlimited live classroom hosting.
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 self-start shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#090D16]">
              <button
                type="button"
                onClick={() => setBillingMode('monthly')}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  billingMode === 'monthly'
                    ? 'bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Monthly Billing
              </button>
              <button
                type="button"
                onClick={() => setBillingMode('lifetime')}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  billingMode === 'lifetime'
                    ? 'bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                One-Time / Annual Save
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {plans.map((plan, idx) => (
              <motion.div
                key={plan.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.22, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                className={`flex flex-col justify-between rounded-2xl border p-6 sm:p-8 shadow-xs dark:shadow-none ${
                  plan.highlight
                    ? 'border-sky-500/70 bg-sky-50/70 dark:border-sky-400/55 dark:bg-[#111A2E]'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F1624]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={plan.highlight ? 'font-semibold text-sky-600 dark:text-sky-400' : 'text-slate-500 dark:text-slate-400'}>
                      {plan.kicker}
                    </span>
                    {plan.highlight && (
                      <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">Recommended</span>
                    )}
                  </div>
                  <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-2">{plan.name}</h3>

                  <div className="mt-5 flex items-baseline gap-2.5 border-b border-slate-200 dark:border-slate-800 pb-5">
                    <span className="font-display text-4xl font-bold text-slate-900 dark:text-white tabular-nums">{plan.price}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{plan.period}</span>
                  </div>

                  <ul className="mt-5 space-y-3 text-sm text-slate-700 dark:text-slate-300">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8">
                  <Link
                    to={plan.ctaTo}
                    className={`flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                      plan.highlight
                        ? 'bg-sky-600 text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300'
                        : 'border border-slate-300 bg-slate-50 text-slate-900 hover:border-sky-500 dark:border-slate-700 dark:bg-[#090D16] dark:text-white dark:hover:border-sky-400/60'
                    }`}
                  >
                    <span>{plan.ctaLabel}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Quiet Outcomes Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-200 dark:border-slate-800/80 pt-8 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-3">
              <Award className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <span>Instant access to left-drawer modules, IDE guides &amp; certificates</span>
            </div>
            <div className="flex items-center gap-3">
              <Users className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>Dedicated Student, Faculty / Admin, and Super Admin workspaces</span>
            </div>
            <div className="flex items-center gap-3">
              <Code2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Real Spring Boot 3.4, MySQL 8 &amp; React 19 production codebases</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function OrbitAroundD({
  prefersReducedMotion,
  onHoverNode,
  onSelectNode,
}: {
  prefersReducedMotion: boolean;
  onHoverNode: (node: OrbitNodeConfig | null) => void;
  onSelectNode: (to: string) => void;
}) {
  return (
    <div
      className="relative w-[370px] h-[370px] flex items-center justify-center select-none"
      aria-label="Interactive learning ecosystem orbiting the D hub"
    >
      {/* Soft radial backlight behind the D */}
      <div
        aria-hidden="true"
        className="absolute h-64 w-64 rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(56, 189, 248, 0.28) 0%, rgba(17, 81, 218, 0) 70%)',
        }}
      />

      {/* Concentric Circular Orbit Rings */}
      <div
        aria-hidden="true"
        className="absolute w-[176px] h-[176px] rounded-full border border-white/18 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute w-[264px] h-[264px] rounded-full border border-white/14 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute w-[352px] h-[352px] rounded-full border border-white/10 pointer-events-none"
      />

      {/* Center Glowing "D" Emblem */}
      <div className="relative z-10 flex h-[78px] w-[78px] items-center justify-center rounded-[20px] border border-white/35 bg-gradient-to-br from-[#2B98FF] via-[#1B70FF] to-[#1248CE] shadow-[0_0_46px_rgba(43,152,255,0.55),inset_0_1px_1px_rgba(255,255,255,0.45)]">
        <span className="font-display text-3xl font-bold text-white tracking-tight">D</span>
      </div>

      {/* Moving Orbiting Icons around the D */}
      {ORBIT_NODES.map((node) => {
        const NodeIcon = node.Icon;
        const endDeg = node.startDeg + 360 * node.direction;

        return (
          <motion.div
            key={node.id}
            className="absolute left-1/2 top-1/2 w-0 h-0 pointer-events-none"
            initial={{ rotate: node.startDeg }}
            animate={prefersReducedMotion ? { rotate: node.startDeg } : { rotate: endDeg }}
            transition={
              prefersReducedMotion
                ? undefined
                : { repeat: Infinity, duration: node.duration, ease: 'linear' }
            }
          >
            <div
              className="w-0 h-0"
              style={{ transform: `translateX(${node.radius}px)` }}
            >
              <motion.button
                type="button"
                aria-label={node.label}
                title={`${node.label} — ${node.sublabel}`}
                onMouseEnter={() => onHoverNode(node)}
                onMouseLeave={() => onHoverNode(null)}
                onFocus={() => onHoverNode(node)}
                onBlur={() => onHoverNode(null)}
                onClick={() => onSelectNode(node.to)}
                initial={{ rotate: -node.startDeg }}
                animate={prefersReducedMotion ? { rotate: -node.startDeg } : { rotate: -endDeg }}
                transition={
                  prefersReducedMotion
                    ? undefined
                    : { repeat: Infinity, duration: node.duration, ease: 'linear' }
                }
                whileHover={prefersReducedMotion ? undefined : { scale: 1.12 }}
                className="pointer-events-auto -ml-[22px] -mt-[22px] flex h-11 w-11 items-center justify-center rounded-xl border border-white/25 bg-[#1B5CE0]/75 text-white shadow-[0_10px_25px_rgba(6,24,74,0.4)] backdrop-blur-md hover:border-white/55 hover:bg-[#236BF5]/90 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <NodeIcon className="h-5 w-5" />
              </motion.button>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
