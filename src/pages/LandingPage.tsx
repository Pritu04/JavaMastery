import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowRight, Award, Check, Code2, Users } from 'lucide-react';
import { ALL_TOPICS } from '../data/curriculum';
import { DEVSPACE_PROJECTS } from '../data/projects/devspaceProjects';
import { CourseFlowDiagram } from '../components/CourseFlowDiagram';
import { RoleAuthPortal } from '../components/RoleAuthPortal';
import { useAuth } from '../context/AuthContext';

export function LandingPage() {
  const [billingMode, setBillingMode] = useState<'monthly' | 'lifetime'>('monthly');
  const { isAuthenticated, isAdmin, isSuperAdmin } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  const workspaceHome = isSuperAdmin ? '/super-admin' : isAdmin ? '/admin' : '/dashboard';

  const plans = [
    {
      id: 'starter',
      name: 'Starter Free Trial',
      kicker: 'Explore fundamentals before upgrading',
      price: '$0',
      period: 'Free forever',
      highlight: false,
      ctaLabel: isAuthenticated ? 'Open Workspace Dashboard' : 'Start Free Account',
      ctaTo: isAuthenticated ? workspaceHome : '/auth?mode=register&next=%2Fdashboard',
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
      kicker: 'Built for instructors, admins & campuses',
      price: billingMode === 'monthly' ? '$99' : '$599',
      period: billingMode === 'monthly' ? 'per month · up to 100 seats' : 'per year · up to 100 seats',
      highlight: false,
      ctaLabel: 'Open Admin Console',
      ctaTo: '/admin',
      features: [
        'Host live multiplayer quizzes for up to 100 students per room',
        'One-click invite links with automatic Winner Voice Announcer',
        'Admin & Super Admin consoles for cohorts, roles & question banks',
        'Student progress analytics & verified completion certificates',
      ],
    },
  ];

  return (
    <div className="bg-slate-50 text-slate-900 dark:bg-[#090D16] dark:text-slate-100">
      {/* 1. Introductory Hero + Direct Role Sign Up / Sign In */}
      <section id="intro" className="border-b border-slate-200 dark:border-slate-800/80">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            {/* Introductory Copy */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 space-y-6"
            >
              <p className="text-xs font-semibold tracking-wide text-sky-600 dark:text-sky-400">
                JavaMastery Academy · Full-Stack Java Engineering
              </p>

              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08] text-balance">
                From Core Java to Full-Stack Production—Interview Ready.
              </h1>

              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                A structured developer workspace taking you cleanly from Core Java and MySQL through Spring Boot and React to guided full-stack projects and placement PDFs. Sign up on the right to open your animated module workspace.
              </p>

              {/* Inline Flow Summary (Unboxed) */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="text-sky-700 dark:text-sky-300">01. Core Java</span>
                <span aria-hidden="true">→</span>
                <span>02. SQL &amp; MySQL</span>
                <span aria-hidden="true">→</span>
                <span>03. Spring Boot</span>
                <span aria-hidden="true">→</span>
                <span>04. React JS</span>
                <span aria-hidden="true">→</span>
                <span>05. {DEVSPACE_PROJECTS.length} Projects</span>
                <span aria-hidden="true">→</span>
                <span className="text-amber-700 dark:text-amber-300">06. Placement PDFs</span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#course-flow"
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-3 text-sm font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Course Flowchart</span>
                  <ArrowDown className="h-4 w-4" />
                </a>
                <a
                  href="#plans"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:border-sky-500 dark:border-slate-700 dark:bg-[#0F1624] dark:text-white dark:hover:border-sky-400/60 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Explore Plans</span>
                  <ArrowRight className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                </a>
                {isAuthenticated && (
                  <Link
                    to={workspaceHome}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-sky-700 hover:border-sky-500 dark:border-slate-700 dark:bg-[#0F1624] dark:text-sky-300 dark:hover:border-sky-400/60 transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Open Dashboard</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>

              {/* Clean Metric Strip */}
              <div className="pt-6 border-t border-slate-200 dark:border-slate-800/80 grid grid-cols-3 gap-6 max-w-lg">
                <div>
                  <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {ALL_TOPICS.length}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Structured Chapters</div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                    {DEVSPACE_PROJECTS.length} Apps
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Full-Stack Portfolio</div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    46+ Q&amp;A
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Tech, HR &amp; PDFs</div>
                </div>
              </div>
            </motion.div>

            {/* Right Column: Unified 3-Role Auth Portal */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.26, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <RoleAuthPortal compact defaultRole="student" defaultMode="register" />
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Course Flowchart Diagram */}
      <CourseFlowDiagram />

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
              <span>Dedicated Student, Admin, and Super Admin workspaces</span>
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
