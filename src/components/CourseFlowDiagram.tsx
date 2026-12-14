import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, CheckCircle2, Layers } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { ALL_TOPICS } from '../data/curriculum';
import { DEVSPACE_PROJECTS } from '../data/projects/devspaceProjects';
import { MobileSheetModal } from './MobileSheetModal';

type RoadmapFilter = 'all' | 'beginner' | 'placement';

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
  accentHex: string;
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
      'Build solid programming logic from JDK setup, loops, and OOP principles through Collections, Generics, Exception Handling, and Java 21 Streams.',
    outcomes: [
      'Master OOP (Encapsulation, Inheritance, Polymorphism, Abstraction)',
      'Solve 12 pattern labs & core logic programs interactively',
      'Pass topic quizzes and unlock your first XP badges',
    ],
    accentText: 'text-sky-600 dark:text-sky-400',
    accentHex: '#38BDF8',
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
    accentText: 'text-cyan-700 dark:text-cyan-400',
    accentHex: '#22D3EE',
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
    accentText: 'text-indigo-600 dark:text-indigo-400',
    accentHex: '#818CF8',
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
    accentText: 'text-blue-600 dark:text-blue-400',
    accentHex: '#60A5FA',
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
    accentText: 'text-emerald-600 dark:text-emerald-400',
    accentHex: '#34D399',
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
    accentText: 'text-amber-600 dark:text-amber-400',
    accentHex: '#FBBF24',
  },
];

export function CourseFlowDiagram({ embedded = false }: { embedded?: boolean }) {
  const [activeStageId, setActiveStageId] = useState<string>('core-java');
  const [trackFilter, setTrackFilter] = useState<RoadmapFilter>('all');
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const { isDark } = useTheme();

  const svgColors = isDark
    ? {
        gridDot: '#1E293B',
        nodeBg: '#0F1624',
        nodeActiveBg: '#152036',
        nodeBorder: '#334155',
        diamondBg: '#111A2E',
        titleText: '#FFFFFF',
        subText: '#E2E8F0',
        mutedText: '#94A3B8',
        skyAccent: '#38BDF8',
        amberAccent: '#FBBF24',
        emeraldAccent: '#34D399',
        indigoAccent: '#818CF8',
        blueAccent: '#60A5FA',
      }
    : {
        gridDot: '#CBD5E1',
        nodeBg: '#FFFFFF',
        nodeActiveBg: '#EFF6FF',
        nodeBorder: '#CBD5E1',
        diamondBg: '#FFFBEB',
        titleText: '#0F172A',
        subText: '#1E293B',
        mutedText: '#475569',
        skyAccent: '#0284C7',
        amberAccent: '#D97706',
        emeraldAccent: '#059669',
        indigoAccent: '#4F46E5',
        blueAccent: '#2563EB',
      };

  const getStageHex = (id: string) => {
    if (id === 'core-java') return svgColors.skyAccent;
    if (id === 'sql') return isDark ? '#22D3EE' : '#0891B2';
    if (id === 'advanced-java') return svgColors.indigoAccent;
    if (id === 'react-js') return svgColors.blueAccent;
    if (id === 'projects-arena') return svgColors.emeraldAccent;
    return svgColors.amberAccent;
  };

  const activeStage = FLOW_STAGES.find((s) => s.id === activeStageId) ?? FLOW_STAGES[0];
  const activeIdx = FLOW_STAGES.findIndex((s) => s.id === activeStageId);

  const isHighlighted = (id: string) => {
    if (trackFilter === 'all') return true;
    if (trackFilter === 'beginner') return ['core-java', 'sql', 'advanced-java'].includes(id);
    return ['projects-arena', 'interview-end'].includes(id);
  };

  const getStage = (id: string) => FLOW_STAGES.find((s) => s.id === id)!;

  const nodeInteractiveProps = (stageId: string) => ({
    role: 'button' as const,
    tabIndex: 0,
    onClick: () => {
      setActiveStageId(stageId);
      setMobileInspectorOpen(true);
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setActiveStageId(stageId);
        setMobileInspectorOpen(true);
      }
    },
    style: { cursor: 'pointer' },
  });

  const animatedFlowProps = prefersReducedMotion
    ? {}
    : {
        animate: { strokeDashoffset: [0, -32] },
        transition: { repeat: Infinity, ease: 'linear' as const, duration: 1.8 },
      };

  const content = (
    <div className="space-y-5">
      {/* Header & Path Filter */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-sky-600 dark:text-sky-400 mb-1">
            Start-to-End Learning Flowchart · {ALL_TOPICS.length} Chapters to Placement
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight text-balance">
            Course Flowchart: Know Where to Start &amp; Finish
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Follow the arrows from Start to Placement Ready. Click any process block, diamond gate, or PDF output to inspect details.
          </p>
        </div>

        <div
          role="group"
          aria-label="Highlight learning path"
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 self-start dark:border-slate-800 dark:bg-[#070A12]"
        >
          {(
            [
              { id: 'all', label: 'Full Path (01 → 06)' },
              { id: 'beginner', label: 'Core (01–03)' },
              { id: 'placement', label: 'Placement (05–06)' },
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
                  ? 'bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive SVG Flowchart Canvas */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4 dark:border-slate-800 dark:bg-[#070A12]">
        <div className="overflow-x-auto pb-2">
          <svg
            viewBox="0 0 1000 405"
            className="w-full min-w-[760px] h-auto select-none"
            role="img"
            aria-label="Course Flowchart diagram from Beginner Start to Placement Ready"
          >
            <defs>
              <pattern id="bpGridFlow" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill={svgColors.gridDot} />
              </pattern>
              <marker id="arrowFlow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill={svgColors.skyAccent} />
              </marker>
              <marker id="arrowAmber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill={svgColors.amberAccent} />
              </marker>
            </defs>
            <rect width="1000" height="405" rx="10" fill="url(#bpGridFlow)" />

            {/* Connectors Row 1 */}
            <line x1="158" y1="68" x2="202" y2="68" stroke={svgColors.skyAccent} strokeWidth="2" markerEnd="url(#arrowFlow)" />
            <motion.line x1="392" y1="68" x2="438" y2="68" stroke={svgColors.skyAccent} strokeWidth="2" strokeDasharray="6 4" markerEnd="url(#arrowFlow)" {...animatedFlowProps} />
            <motion.line x1="628" y1="68" x2="674" y2="68" stroke={svgColors.indigoAccent} strokeWidth="2" strokeDasharray="6 4" markerEnd="url(#arrowFlow)" {...animatedFlowProps} />

            {/* Return connector from 03 Spring Boot -> 04 React JS */}
            <motion.path
              d="M 780 106 L 780 136 L 112 136 L 112 174"
              fill="none"
              stroke={svgColors.blueAccent}
              strokeWidth="2"
              strokeDasharray="6 4"
              markerEnd="url(#arrowFlow)"
              {...animatedFlowProps}
            />
            <text x="446" y="130" textAnchor="middle" fill={svgColors.mutedText} fontSize="10" fontFamily="JetBrains Mono, monospace">
              REST JSON + JWT Auth
            </text>

            {/* Connectors Row 2 */}
            <motion.line x1="208" y1="212" x2="254" y2="212" stroke={svgColors.emeraldAccent} strokeWidth="2" strokeDasharray="6 4" markerEnd="url(#arrowFlow)" {...animatedFlowProps} />
            <motion.line x1="464" y1="212" x2="512" y2="212" stroke={svgColors.emeraldAccent} strokeWidth="2" strokeDasharray="6 4" markerEnd="url(#arrowFlow)" {...animatedFlowProps} />

            {/* Decision YES branch */}
            <motion.line x1="686" y1="212" x2="740" y2="212" stroke={svgColors.amberAccent} strokeWidth="2" strokeDasharray="6 4" markerEnd="url(#arrowAmber)" {...animatedFlowProps} />
            <text x="712" y="203" textAnchor="middle" fill={svgColors.emeraldAccent} fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              YES
            </text>

            {/* Decision NO feedback loop */}
            <path
              d="M 600 264 L 600 308 L 360 308 L 360 256"
              fill="none"
              stroke={svgColors.amberAccent}
              strokeWidth="1.8"
              strokeDasharray="5 4"
              markerEnd="url(#arrowAmber)"
            />
            <text x="480" y="324" textAnchor="middle" fill={svgColors.amberAccent} fontSize="10" fontFamily="JetBrains Mono, monospace">
              NO → Revise Notes &amp; Retry Quiz
            </text>

            {/* Connector 06 Document -> END Terminal */}
            <line x1="842" y1="256" x2="842" y2="322" stroke={svgColors.amberAccent} strokeWidth="2" markerEnd="url(#arrowAmber)" />

            {/* START Terminal Capsule */}
            <g {...nodeInteractiveProps('core-java')}>
              <rect x="22" y="38" width="136" height="60" rx="30" fill={svgColors.nodeBg} stroke={svgColors.skyAccent} strokeWidth="2" />
              <text x="90" y="63" textAnchor="middle" fill={svgColors.skyAccent} fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                START
              </text>
              <text x="90" y="81" textAnchor="middle" fill={svgColors.subText} fontSize="11" fontWeight="600">
                Beginner Entry
              </text>
            </g>

            {/* Process 01, 02, 03 */}
            {[
              { id: 'core-java', x: 208, y: 32, w: 184, h: 74 },
              { id: 'sql', x: 444, y: 32, w: 184, h: 74 },
              { id: 'advanced-java', x: 680, y: 32, w: 200, h: 74 },
            ].map((box) => {
              const st = getStage(box.id);
              const active = activeStageId === st.id;
              const dim = !isHighlighted(st.id);
              const accent = getStageHex(st.id);
              return (
                <g key={st.id} opacity={dim ? 0.42 : 1} {...nodeInteractiveProps(st.id)}>
                  <rect
                    x={box.x}
                    y={box.y}
                    width={box.w}
                    height={box.h}
                    rx="6"
                    fill={active ? svgColors.nodeActiveBg : svgColors.nodeBg}
                    stroke={active ? accent : svgColors.nodeBorder}
                    strokeWidth={active ? '2.2' : '1.4'}
                  />
                  <text x={box.x + 14} y={box.y + 23} fill={accent} fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    PROCESS {st.step}
                  </text>
                  <text x={box.x + 14} y={box.y + 44} fill={svgColors.titleText} fontSize="13.5" fontWeight="700">
                    {st.shortTitle}
                  </text>
                  <text x={box.x + 14} y={box.y + 62} fill={svgColors.mutedText} fontSize="11" fontFamily="JetBrains Mono, monospace">
                    {st.volume}
                  </text>
                </g>
              );
            })}

            {/* Process 04 React JS */}
            {(() => {
              const st = getStage('react-js');
              const active = activeStageId === st.id;
              const accent = getStageHex(st.id);
              return (
                <g opacity={isHighlighted(st.id) ? 1 : 0.42} {...nodeInteractiveProps(st.id)}>
                  <rect
                    x="22"
                    y="176"
                    width="186"
                    height="74"
                    rx="6"
                    fill={active ? svgColors.nodeActiveBg : svgColors.nodeBg}
                    stroke={active ? accent : svgColors.nodeBorder}
                    strokeWidth={active ? '2.2' : '1.4'}
                  />
                  <text x="36" y="199" fill={accent} fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    PROCESS 04
                  </text>
                  <text x="36" y="220" fill={svgColors.titleText} fontSize="13.5" fontWeight="700">
                    {st.shortTitle}
                  </text>
                  <text x="36" y="238" fill={svgColors.mutedText} fontSize="11" fontFamily="JetBrains Mono, monospace">
                    {st.volume}
                  </text>
                </g>
              );
            })()}

            {/* Process 05 Projects + Arena */}
            {(() => {
              const st = getStage('projects-arena');
              const active = activeStageId === st.id;
              const accent = getStageHex(st.id);
              return (
                <g opacity={isHighlighted(st.id) ? 1 : 0.42} {...nodeInteractiveProps(st.id)}>
                  <rect
                    x="260"
                    y="176"
                    width="204"
                    height="74"
                    rx="6"
                    fill={active ? svgColors.nodeActiveBg : svgColors.nodeBg}
                    stroke={active ? accent : svgColors.nodeBorder}
                    strokeWidth={active ? '2.2' : '1.4'}
                  />
                  <text x="274" y="199" fill={accent} fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    PROCESS 05
                  </text>
                  <text x="274" y="220" fill={svgColors.titleText} fontSize="13.5" fontWeight="700">
                    {st.shortTitle}
                  </text>
                  <text x="274" y="238" fill={svgColors.mutedText} fontSize="11" fontFamily="JetBrains Mono, monospace">
                    {st.volume}
                  </text>
                </g>
              );
            })()}

            {/* Decision Diamond */}
            <g {...nodeInteractiveProps('projects-arena')}>
              <polygon
                points="600,160 686,212 600,264 514,212"
                fill={svgColors.diamondBg}
                stroke={svgColors.amberAccent}
                strokeWidth="2"
              />
              <text x="600" y="207" textAnchor="middle" fill={svgColors.titleText} fontSize="11" fontWeight="700">
                Quiz ≥ 70%
              </text>
              <text x="600" y="224" textAnchor="middle" fill={svgColors.amberAccent} fontSize="10.5" fontWeight="600">
                &amp; App Built?
              </text>
            </g>

            {/* Document Shape 06 Interview & PDFs */}
            {(() => {
              const st = getStage('interview-end');
              const active = activeStageId === st.id;
              const accent = getStageHex(st.id);
              return (
                <g opacity={isHighlighted(st.id) ? 1 : 0.42} {...nodeInteractiveProps(st.id)}>
                  <path
                    d="M 744 176 H 942 V 245 Q 892 260 843 245 T 744 245 Z"
                    fill={active ? svgColors.nodeActiveBg : svgColors.nodeBg}
                    stroke={active ? accent : svgColors.nodeBorder}
                    strokeWidth={active ? '2.2' : '1.5'}
                  />
                  <text x="760" y="198" fill={accent} fontSize="10" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                    OUTPUT 06 · PDF
                  </text>
                  <text x="760" y="219" fill={svgColors.titleText} fontSize="13.5" fontWeight="700">
                    Tech + HR + Viva
                  </text>
                  <text x="760" y="236" fill={svgColors.mutedText} fontSize="11" fontFamily="JetBrains Mono, monospace">
                    Downloadable Pack
                  </text>
                </g>
              );
            })()}

            {/* END Terminal Capsule */}
            <g {...nodeInteractiveProps('interview-end')}>
              <rect x="752" y="326" width="180" height="58" rx="29" fill={svgColors.nodeBg} stroke={svgColors.emeraldAccent} strokeWidth="2" />
              <text x="842" y="351" textAnchor="middle" fill={svgColors.emeraldAccent} fontSize="11" fontWeight="700" fontFamily="JetBrains Mono, monospace">
                END GOAL
              </text>
              <text x="842" y="369" textAnchor="middle" fill={svgColors.titleText} fontSize="12" fontWeight="700">
                Placement Ready
              </text>
            </g>
          </svg>
        </div>

        {/* Flowchart Symbol Legend */}
        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span>Flowchart Symbols: Rounded Capsule = Start / End · Rectangle = Process Stage · Diamond = Readiness Gate · Wavy Box = PDF Output</span>
          <span className="font-mono text-sky-600 dark:text-sky-400">Click any symbol to inspect stage</span>
        </div>
      </div>

      {/* Selected Stage Inspector Deck */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeStage.id}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-[#090D16]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className={`font-mono font-semibold ${activeStage.accentText}`}>
                  Stage {activeStage.step} · {activeStage.marker}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{activeStage.volume}</span>
              </div>

              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">{activeStage.title}</h3>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{activeStage.summary}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#0F1624]">
                  <span className="text-slate-500 dark:text-slate-400 block">Starts From</span>
                  <span className="text-slate-900 dark:text-white font-medium mt-0.5 block">{activeStage.startsFrom}</span>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#0F1624]">
                  <span className="text-slate-500 dark:text-slate-400 block">Flows Into</span>
                  <span className={`${activeStage.accentText} font-medium mt-0.5 block`}>{activeStage.leadsTo}</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between space-y-4 lg:border-l lg:border-slate-200 lg:dark:border-slate-800 lg:pl-6">
              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2.5 flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                  <span>Deliverables Unlocked Here</span>
                </p>
                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  {activeStage.outcomes.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className={`h-4 w-4 shrink-0 mt-0.5 ${activeStage.accentText}`} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    disabled={activeIdx <= 0}
                    onClick={() => activeIdx > 0 && setActiveStageId(FLOW_STAGES[activeIdx - 1].id)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-slate-700 hover:text-slate-950 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:text-white cursor-pointer"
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
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-slate-700 hover:text-slate-950 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:text-white cursor-pointer"
                  >
                    Next →
                  </button>
                </div>

                <Link
                  to={activeStage.to}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{activeStage.ctaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      <MobileSheetModal
        open={mobileInspectorOpen}
        onClose={() => setMobileInspectorOpen(false)}
        badge={`Stage ${activeStage.step} · ${activeStage.marker}`}
        title={activeStage.title}
        subtitle={activeStage.volume}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                disabled={activeIdx <= 0}
                onClick={() => activeIdx > 0 && setActiveStageId(FLOW_STAGES[activeIdx - 1].id)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-transparent dark:text-slate-300 cursor-pointer"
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
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-transparent dark:text-slate-300 cursor-pointer"
              >
                Next →
              </button>
            </div>
            <Link
              to={activeStage.to}
              onClick={() => setMobileInspectorOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950"
            >
              <span>{activeStage.ctaLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        }
      >
        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{activeStage.summary}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#090D16]">
            <span className="text-slate-500 dark:text-slate-400 block">Starts From</span>
            <span className="text-slate-900 dark:text-white font-medium mt-0.5 block">{activeStage.startsFrom}</span>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#090D16]">
            <span className="text-slate-500 dark:text-slate-400 block">Flows Into</span>
            <span className={`${activeStage.accentText} font-medium mt-0.5 block`}>{activeStage.leadsTo}</span>
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#090D16]">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            <span>Deliverables Unlocked Here</span>
          </p>
          <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
            {activeStage.outcomes.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className={`h-4 w-4 shrink-0 mt-0.5 ${activeStage.accentText}`} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </MobileSheetModal>
    </div>
  );

  if (embedded) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0F1624] p-5 sm:p-6">
        {content}
      </section>
    );
  }

  return (
    <section id="course-flow" className="border-b border-slate-200 bg-slate-100/60 dark:border-slate-800/80 dark:bg-[#0A0F1A]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:shadow-none dark:border-slate-800 dark:bg-[#0F1624] p-5 sm:p-7">{content}</div>
      </div>
    </section>
  );
}
