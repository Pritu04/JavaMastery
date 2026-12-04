import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Code2,
  Cpu,
  Database,
  Flag,
  Layers,
  Play,
  Terminal,
} from 'lucide-react';
import { ALL_TOPICS } from '../data/curriculum';
import { DEVSPACE_PROJECTS } from '../data/projects/devspaceProjects';

interface FlowStage {
  step: string;
  id: string;
  marker: string;
  title: string;
  shortTitle: string;
  volume: string;
  to: string;
  ctaLabel: string;
  startsFrom: string;
  leadsTo: string;
  summary: string;
  outcomes: string[];
  accentText: string;
  accentBorder: string;
  icon: 'terminal' | 'database' | 'cpu' | 'layers' | 'code' | 'award';
}

const FLOW_STAGES: FlowStage[] = [
  {
    step: '01',
    id: 'core-java',
    marker: 'START HERE',
    title: 'Core Java Foundations',
    shortTitle: 'Core Java',
    volume: '35 Chapters',
    to: '/learn/core-java',
    ctaLabel: 'Start Stage 01: Core Java',
    startsFrom: 'Zero prior coding experience required',
    leadsTo: 'Stage 02 (SQL & MySQL) + Stage 03 (Spring Boot)',
    summary:
      'Build rock-solid programming logic from JDK setup, variables, loops, and OOP principles through Collections, Generics, Exception Handling, and Java 21 Streams.',
    outcomes: [
      'Master OOP (Encapsulation, Inheritance, Polymorphism, Abstraction)',
      'Solve 12 pattern labs & core logic programs interactively',
      'Pass topic quizzes and unlock your first XP badges',
    ],
    accentText: 'text-sky-400',
    accentBorder: 'border-sky-400',
    icon: 'terminal',
  },
  {
    step: '02',
    id: 'sql',
    marker: 'DATA LAYER',
    title: 'SQL & MySQL Database',
    shortTitle: 'SQL & MySQL',
    volume: '24 Chapters',
    to: '/learn/sql',
    ctaLabel: 'Open Stage 02: SQL & MySQL',
    startsFrom: 'Stage 01 programming fundamentals',
    leadsTo: 'Stage 03 (JDBC, JPA & Spring Boot)',
    summary:
      'Design normalized relational schemas (1NF to 3NF), write multi-table Joins and Subqueries, tune B-Tree indexes, and understand ACID transactions.',
    outcomes: [
      'Write production SELECT, JOIN, GROUP BY & window queries',
      'Design foreign-key schemas ready for Spring Data JPA',
      'Practice query optimization asked in technical interviews',
    ],
    accentText: 'text-cyan-400',
    accentBorder: 'border-cyan-400',
    icon: 'database',
  },
  {
    step: '03',
    id: 'advanced-java',
    marker: 'BACKEND CORE',
    title: 'Advanced Java & Spring Boot',
    shortTitle: 'Spring Boot',
    volume: '30 Chapters',
    to: '/learn/advanced-java',
    ctaLabel: 'Open Stage 03: Spring Boot',
    startsFrom: 'Core Java OOP + SQL & MySQL queries',
    leadsTo: 'Stage 04 (React JS) + Stage 05 (DevSpace Projects)',
    summary:
      'Move from Servlets and JDBC into Spring Boot 3.4 REST APIs, Spring Data JPA, Spring Security with JWT authentication, JUnit 5 testing, Git, and Docker.',
    outcomes: [
      'Build layered Controller -> Service -> Repository REST APIs',
      'Secure endpoints with stateless JWT & role-based guards',
      'Containerize backend services cleanly with Maven & Docker',
    ],
    accentText: 'text-indigo-400',
    accentBorder: 'border-indigo-400',
    icon: 'cpu',
  },
  {
    step: '04',
    id: 'react-js',
    marker: 'FRONTEND UI',
    title: 'Web & React JS Integration',
    shortTitle: 'React JS',
    volume: '24 Chapters',
    to: '/learn/react-js',
    ctaLabel: 'Open Stage 04: React JS',
    startsFrom: 'REST API & JSON contract knowledge',
    leadsTo: 'Stage 05 (Full-Stack Projects & Arena)',
    summary:
      'Learn HTML5, CSS3, modern JavaScript, HTTP basics, React Hooks, routing, and Axios integration wired cleanly to your Spring Boot backend with CORS.',
    outcomes: [
      'Build responsive, state-driven React UIs with TypeScript',
      'Attach Bearer JWT headers & handle API error states cleanly',
      'Connect frontend forms directly to MySQL-backed APIs',
    ],
    accentText: 'text-blue-400',
    accentBorder: 'border-blue-400',
    icon: 'layers',
  },
  {
    step: '05',
    id: 'projects-arena',
    marker: 'PROOF & PRACTICE',
    title: 'DevSpace Projects & Live Arena',
    shortTitle: 'Projects + Arena',
    volume: `${DEVSPACE_PROJECTS.length} Apps + Quizzes`,
    to: '/projects',
    ctaLabel: 'Open Stage 05: Build Projects',
    startsFrom: 'Completed Java, SQL, Spring Boot & React tracks',
    leadsTo: 'Stage 06 (Placement Interviews & Offer)',
    summary:
      'Build 7 complete full-stack applications step by step in IntelliJ IDEA & VS Code, and prove speed under pressure in live multiplayer BattleZone quizzes.',
    outcomes: [
      'Complete 33 guided build steps per industry application',
      'Review tailored Project Defense Q&A for every app you ship',
      'Win live timed BattleZone rounds & earn Winner Certificates',
    ],
    accentText: 'text-emerald-400',
    accentBorder: 'border-emerald-400',
    icon: 'code',
  },
  {
    step: '06',
    id: 'interview-end',
    marker: 'END GOAL · HIRED',
    title: 'Technical & HR Placement Prep',
    shortTitle: 'Get Placed',
    volume: 'Tech + HR + PDF',
    to: '/interview',
    ctaLabel: 'Open Final Stage: Interview Prep',
    startsFrom: 'Verified full-stack portfolio & fundamentals',
    leadsTo: 'Campus & Off-Campus Software Engineer Offers',
    summary:
      'Rehearse high-frequency Technical round questions, HR STAR-method behavioral scripts, and project-specific viva answers—then export offline PDF packs for final revision.',
    outcomes: [
      '46+ curated Technical & HR placement Q&A with model answers',
      'Project-specific viva defense questions proving you wrote the code',
      'One-click A4 PDF downloads for offline interview preparation',
    ],
    accentText: 'text-amber-400',
    accentBorder: 'border-amber-400',
    icon: 'award',
  },
];

type RoadmapFilter = 'all' | 'beginner' | 'placement';

export function CourseFlowDiagram({ embedded = false }: { embedded?: boolean }) {
  const [activeStageId, setActiveStageId] = useState<string>('core-java');
  const [trackFilter, setTrackFilter] = useState<RoadmapFilter>('all');
  const prefersReducedMotion = useReducedMotion();

  const activeStage = FLOW_STAGES.find((s) => s.id === activeStageId) ?? FLOW_STAGES[0];
  const activeIdx = FLOW_STAGES.findIndex((s) => s.id === activeStageId);

  const isHighlightedByFilter = (id: string) => {
    if (trackFilter === 'all') return true;
    if (trackFilter === 'beginner') return ['core-java', 'sql', 'advanced-java'].includes(id);
    return ['projects-arena', 'interview-end'].includes(id);
  };

  const renderIcon = (icon: FlowStage['icon'], className = 'h-4 w-4') => {
    switch (icon) {
      case 'terminal':
        return <Terminal className={className} />;
      case 'database':
        return <Database className={className} />;
      case 'cpu':
        return <Cpu className={className} />;
      case 'layers':
        return <Layers className={className} />;
      case 'code':
        return <Code2 className={className} />;
      case 'award':
        return <Award className={className} />;
    }
  };

  const content = (
    <div className="space-y-5">
      {/* Header & Path Filter */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-sky-400 mb-1">
            Start-to-End Course Flow · {ALL_TOPICS.length} Chapters to Placement
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight text-balance">
            Know Exactly Where to Start &amp; Finish
          </h2>
        </div>

        <div
          role="group"
          aria-label="Highlight learning path"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-800 bg-[#070A12] p-1 self-start"
        >
          {(
            [
              { id: 'all', label: 'Full Path (01 → 06)' },
              { id: 'beginner', label: 'Core Track (01 → 03)' },
              { id: 'placement', label: 'Placement (05 → 06)' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setTrackFilter(f.id);
                if (f.id === 'beginner') setActiveStageId('core-java');
                if (f.id === 'placement') setActiveStageId('projects-arena');
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                trackFilter === f.id
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Start / End Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs border-y border-slate-800/80 py-3">
        <div className="flex items-center gap-2 font-mono text-sky-400">
          <Play className="h-3.5 w-3.5" />
          <span>START: Stage 01 Core Java</span>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-slate-400">
          <span>Sequential Progression</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">6 Stages</span>
        </div>
        <div className="flex items-center gap-2 font-mono text-amber-400">
          <Flag className="h-3.5 w-3.5" />
          <span>END: Stage 06 Placement &amp; PDFs</span>
        </div>
      </div>

      {/* Animated SVG Flow Line (Desktop) */}
      <div className="hidden lg:block relative h-5 -mb-1 px-8" aria-hidden="true">
        <svg viewBox="0 0 1000 20" className="w-full h-5 overflow-visible">
          <line
            x1="0"
            y1="10"
            x2="1000"
            y2="10"
            stroke="#1E293B"
            strokeWidth="2"
            strokeDasharray="6 6"
          />
          <motion.line
            x1="0"
            y1="10"
            x2="1000"
            y2="10"
            stroke="url(#jmFlowGradient)"
            strokeWidth="2.5"
            strokeDasharray="10 14"
            animate={
              prefersReducedMotion
                ? undefined
                : { strokeDashoffset: [0, -48] }
            }
            transition={{
              repeat: Infinity,
              ease: 'linear',
              duration: 2.2,
            }}
          />
          <defs>
            <linearGradient id="jmFlowGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="45%" stopColor="#818CF8" />
              <stop offset="75%" stopColor="#34D399" />
              <stop offset="100%" stopColor="#FBBF24" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* 6 Flow Nodes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 relative">
        {FLOW_STAGES.map((stage, index) => {
          const selected = stage.id === activeStageId;
          const inTrack = isHighlightedByFilter(stage.id);
          return (
            <div key={stage.id} className="flex items-stretch gap-1.5">
              <motion.button
                type="button"
                whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                onClick={() => setActiveStageId(stage.id)}
                className={`w-full rounded-xl border p-3.5 text-left flex flex-col justify-between transition-colors cursor-pointer ${
                  selected
                    ? `${stage.accentBorder} bg-[#141E33]`
                    : inTrack
                      ? 'border-slate-800 bg-[#090D16] hover:border-slate-600'
                      : 'border-slate-800/40 bg-[#070A12] opacity-50 hover:opacity-85'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className={stage.accentText}>{stage.step}</span>
                    <span className="text-slate-400 truncate">{stage.marker}</span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <span className={stage.accentText}>{renderIcon(stage.icon)}</span>
                    <h3 className="font-display text-sm font-bold text-white leading-snug">
                      {stage.shortTitle}
                    </h3>
                  </div>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
                  <span>{stage.volume}</span>
                  <span className={selected ? stage.accentText : 'text-slate-500'}>
                    {selected ? 'Active' : 'View'}
                  </span>
                </div>
              </motion.button>

              {index < FLOW_STAGES.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden lg:flex items-center justify-center shrink-0 -mx-1 text-slate-600"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Interactive Selected Stage Detail */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeStage.id}
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-xl border border-slate-800 bg-[#090D16] p-5"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className={`font-mono font-semibold ${activeStage.accentText}`}>
                  Stage {activeStage.step} · {activeStage.marker}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{activeStage.volume}</span>
              </div>

              <h3 className="font-display text-xl font-bold text-white">{activeStage.title}</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{activeStage.summary}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                <div className="rounded-lg border border-slate-800 bg-[#0F1624] p-3">
                  <span className="text-slate-400 block">Starts From</span>
                  <span className="text-white font-medium mt-0.5 block">{activeStage.startsFrom}</span>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#0F1624] p-3">
                  <span className="text-slate-400 block">Flows Into</span>
                  <span className={`${activeStage.accentText} font-medium mt-0.5 block`}>
                    {activeStage.leadsTo}
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between space-y-4 lg:border-l lg:border-slate-800 lg:pl-6">
              <div>
                <p className="text-xs font-semibold text-slate-300 mb-2.5">What You Complete Here</p>
                <ul className="space-y-2 text-xs text-slate-300">
                  {activeStage.outcomes.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className={`h-4 w-4 shrink-0 mt-0.5 ${activeStage.accentText}`} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    disabled={activeIdx <= 0}
                    onClick={() => activeIdx > 0 && setActiveStageId(FLOW_STAGES[activeIdx - 1].id)}
                    className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
                  >
                    ← Prev
                  </button>
                  <button
                    type="button"
                    disabled={activeIdx >= FLOW_STAGES.length - 1}
                    onClick={() =>
                      activeIdx < FLOW_STAGES.length - 1 &&
                      setActiveStageId(FLOW_STAGES[activeIdx + 1].id)
                    }
                    className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
                  >
                    Next →
                  </button>
                </div>

                <Link
                  to={activeStage.to}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{activeStage.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );

  if (embedded) {
    return (
      <section className="rounded-2xl border border-slate-800 bg-[#0F1624] p-5 sm:p-6">
        {content}
      </section>
    );
  }

  return (
    <section id="course-flow" className="border-t border-slate-800/80 bg-[#0B101B]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-800 bg-[#0F1624] p-5 sm:p-7">{content}</div>
      </div>
    </section>
  );
}
