import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Code2,
  Cpu,
  Database,
  Layers,
  Terminal,
  Trophy,
  Users,
  Volume2,
} from 'lucide-react';
import { COURSES, ALL_TOPICS } from '../data/curriculum';
import { DEVSPACE_PROJECTS } from '../data/projects/devspaceProjects';
import { CharacterAvatar, FUNNY_CHARACTERS, FUNNY_NICKNAMES } from '../components/FunnyCharacters';
import { playArenaChime } from '../services/announcer';
import { api, ensureArray } from '../services/api';

interface TopLearnerRow {
  rank: number;
  username: string;
  fullName: string;
  xpPoints: number;
  levelTitle?: string;
}

const HERO_SNIPPET_OPTIONS = [
  { id: 'a', label: 'A', text: 'Prints "1020" (left-to-right string concat)', isCorrect: false },
  { id: 'b', label: 'B', text: 'Prints "30Java" (adds ints before String)', isCorrect: true },
  { id: 'c', label: 'C', text: 'Compilation error on + operator', isCorrect: false },
];

export function LandingPage() {
  const [selectedSnippetOpt, setSelectedSnippetOpt] = useState<string | null>(null);
  const [activeCharIdx, setActiveCharIdx] = useState(0);
  const [topLearners, setTopLearners] = useState<TopLearnerRow[]>([]);
  const [billingMode, setBillingMode] = useState<'monthly' | 'lifetime'>('monthly');

  useEffect(() => {
    let active = true;
    api
      .get('/leaderboard')
      .then(({ data }) => {
        if (!active) return;
        setTopLearners(ensureArray<TopLearnerRow>(data?.global).slice(0, 3));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const activeChar = FUNNY_CHARACTERS[activeCharIdx] ?? FUNNY_CHARACTERS[0];
  const sampleNickname = FUNNY_NICKNAMES[activeCharIdx % FUNNY_NICKNAMES.length];
  const chosenOpt = HERO_SNIPPET_OPTIONS.find((o) => o.id === selectedSnippetOpt);

  const plans = [
    {
      id: 'starter',
      name: 'Starter Free Trial',
      kicker: 'Try the platform before upgrading',
      price: '$0',
      period: 'Free forever',
      highlight: false,
      ctaLabel: 'Start Free Preview',
      ctaTo: '/learn',
      features: [
        'First 3 Core Java chapters + Ch. 1 of SQL, Spring & React free',
        'Join any live teacher Quiz Arena link for free',
        'Preview Step 1–2 of Student Management DevSpace Project',
        'XP profile, streak tracking & global leaderboard',
      ],
    },
    {
      id: 'pro',
      name: 'Pro Full-Stack Pass',
      kicker: 'Most popular for students & job seekers',
      price: billingMode === 'monthly' ? '$19' : '$129',
      period: billingMode === 'monthly' ? 'per month · cancel anytime' : 'one-time lifetime access',
      highlight: true,
      ctaLabel: 'Get Pro Full-Stack Pass',
      ctaTo: `/auth?mode=register&plan=pro&billing=${billingMode}&next=%2Flearn`,
      features: [
        `All ${ALL_TOPICS.length} Java, Spring Boot, SQL & React chapters + Interview Q&A`,
        `All ${DEVSPACE_PROJECTS.length} step-by-step portfolio projects (33 guided steps each)`,
        'Exact IntelliJ IDEA, VS Code & MySQL Workbench setup code',
        'Host unlimited Quiz Arena rooms + printable A4 Winner Certificates',
      ],
    },
    {
      id: 'campus',
      name: 'Classroom & Campus Cohort',
      kicker: 'Built for teachers, colleges & bootcamps',
      price: billingMode === 'monthly' ? '$99' : '$599',
      period: billingMode === 'monthly' ? 'per month · up to 100 seats' : 'per year · up to 100 seats',
      highlight: false,
      ctaLabel: 'Launch Classroom Arena',
      ctaTo: '/arena',
      features: [
        'Host live multiplayer quizzes for up to 100 students per room',
        'One-click WhatsApp invite links with automatic Winner Voice Announcer',
        'Admin dashboard to create custom questions and manage cohorts',
        'Student progress analytics & verified completion certificates',
      ],
    },
  ];

  return (
    <div className="bg-[#07090E] text-slate-100">
      {/* 1. Clear Commercial Product Hero */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
            {/* Left Value Proposition */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-xs font-semibold tracking-wide text-lime-400 mb-4">
                JavaMastery Academy · Core Java, Spring Boot, MySQL &amp; React
              </p>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-white leading-[1.06] text-balance">
                Become a Job-Ready Java Full-Stack Developer.
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Learn backend and frontend engineering the practical way: master {ALL_TOPICS.length} structured lessons, compete in live classroom quiz battles with official winner certificates, and build {DEVSPACE_PROJECTS.length} real Spring Boot + React projects step by step.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/learn"
                  className="inline-flex items-center gap-2 rounded-lg bg-lime-400 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-lime-300 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Start Learning Free</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#plans"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0D111A] px-6 py-3 text-sm font-semibold text-white hover:border-lime-400/60 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Explore Plans &amp; Pricing</span>
                </a>
              </div>

              <div className="mt-10 pt-6 border-t border-white/10 grid grid-cols-3 gap-4 max-w-lg">
                <div>
                  <div className="font-mono text-2xl font-bold text-white tabular-nums">{ALL_TOPICS.length}</div>
                  <div className="text-xs text-slate-400 mt-1">Structured Lessons</div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold text-lime-400 tabular-nums">{DEVSPACE_PROJECTS.length} Apps</div>
                  <div className="text-xs text-slate-400 mt-1">Full-Stack Portfolio</div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold text-blue-400 tabular-nums">Live Quiz</div>
                  <div className="text-xs text-slate-400 mt-1">Certificates &amp; Voice</div>
                </div>
              </div>
            </motion.div>

            {/* Right Interactive Product Preview */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.06 }}
              className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0D111A] overflow-hidden"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                <img
                  src="/src/assets/images/hero_genz_coding_studio_1796191730698.jpg"
                  alt="Students coding Java and React together in a modern studio"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D111A] via-[#0D111A]/20 to-transparent" />
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-semibold text-white">Try an Interactive Java Question</span>
                  <span className="font-mono text-lime-400">Java 21 · Instant Feedback</span>
                </div>

                <pre className="rounded-lg border border-white/10 bg-[#07090E] px-4 py-3 font-mono text-xs text-slate-200 overflow-x-auto">
                  {`System.out.println(10 + 20 + "Java");`}
                </pre>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {HERO_SNIPPET_OPTIONS.map((opt) => {
                    const isPicked = selectedSnippetOpt === opt.id;
                    const stateClass = !selectedSnippetOpt
                      ? 'border-white/10 bg-[#07090E] text-slate-200 hover:border-lime-400/50'
                      : opt.isCorrect
                        ? 'border-lime-400 bg-lime-400/15 text-lime-200'
                        : isPicked
                          ? 'border-rose-500 bg-rose-500/15 text-rose-200'
                          : 'border-white/10 bg-[#07090E] text-slate-500';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedSnippetOpt(opt.id)}
                        className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${stateClass}`}
                      >
                        <span className="font-mono font-bold mr-1.5">{opt.label}.</span>
                        <span>{opt.text}</span>
                      </button>
                    );
                  })}
                </div>

                {chosenOpt && (
                  <div className="flex items-center justify-between gap-3 pt-1 text-xs">
                    <span className={chosenOpt.isCorrect ? 'text-lime-400 font-medium flex items-center gap-1.5' : 'text-amber-300 font-medium'}>
                      {chosenOpt.isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                      {chosenOpt.isCorrect
                        ? 'Correct! 10 + 20 evaluates to 30 before concatenating "Java".'
                        : 'Close — arithmetic runs left-to-right before "Java", printing "30Java".'}
                    </span>
                    <Link
                      to="/learn/core-java"
                      className="font-semibold text-white hover:text-lime-400 whitespace-nowrap shrink-0"
                    >
                      Start Free Course →
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. What Makes JavaMastery Worth Buying (Clear Pillars + Live Quiz Preview) */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-6">
            <div>
              <p className="text-xs font-semibold text-lime-400 mb-2">Why Students &amp; Colleges Choose JavaMastery</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
                Everything you need to learn, practice, and prove your skills in one workspace.
              </h2>
            </div>

            <div className="divide-y divide-white/10 border-y border-white/10">
              <div className="py-5">
                <h3 className="font-display text-lg font-semibold text-white">
                  01. Clear Lessons with Real Code &amp; Interview Answers
                </h3>
                <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                  Stop jumping between random videos. Every chapter explains the concept, line-by-line Java or React syntax, common pitfalls, and top interview questions tested in real hiring rounds.
                </p>
              </div>
              <div className="py-5">
                <h3 className="font-display text-lg font-semibold text-white">
                  02. Live Classroom Quizzes with Voice &amp; Winner Certificates
                </h3>
                <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                  Teachers share one quiz invite link—students join with a nickname and character, answer timed questions together, hear the winner announced aloud, and download a dated Winner Certificate.
                </p>
              </div>
              <div className="py-5">
                <h3 className="font-display text-lg font-semibold text-white">
                  03. Step-by-Step Spring Boot &amp; React Portfolio Projects
                </h3>
                <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                  Follow exact IDE instructions (IntelliJ IDEA, VS Code, MySQL Workbench), frontend-to-backend CORS + Axios connection guides, and terminal commands to build 6 working apps from scratch.
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Live Quiz Character Preview */}
          <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0D111A] p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-lime-400">Live Quiz Arena Preview</p>
                <h3 className="font-display text-xl font-bold text-white mt-0.5">
                  Pick a character &amp; preview your quiz entrance
                </h3>
              </div>
              <button
                type="button"
                onClick={() => playArenaChime('join')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#07090E] px-3 py-2 text-xs font-medium text-slate-200 hover:border-lime-400/60 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5 text-lime-400" />
                <span>Test Sound</span>
              </button>
            </div>

            <div className="grid grid-cols-4 gap-3">
              {FUNNY_CHARACTERS.map((ch, idx) => {
                const selected = idx === activeCharIdx;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setActiveCharIdx(idx);
                      playArenaChime('join');
                    }}
                    className={`flex flex-col items-center gap-2 rounded-xl border p-3 text-center transition-colors cursor-pointer ${
                      selected
                        ? 'border-lime-400 bg-lime-400/10 text-white'
                        : 'border-white/10 bg-[#07090E] text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <CharacterAvatar characterId={ch.id} size={46} />
                    <span className="text-[11px] font-semibold truncate w-full">{ch.name}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-white/10">
              <div className="flex items-center gap-3.5">
                <CharacterAvatar characterId={activeChar.id} size={52} />
                <div>
                  <p className="font-mono text-sm font-bold text-white">{sampleNickname}</p>
                  <p className="text-xs text-slate-400">
                    {activeChar.name} · {activeChar.tagline}
                  </p>
                </div>
              </div>
              <Link
                to="/arena"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-lime-400 px-4 py-2.5 text-xs font-semibold text-slate-950 hover:bg-lime-300 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Open Live Quiz Lobby</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Complete Full-Stack Curriculum Bento */}
      <section className="border-t border-white/10 bg-[#0A0D14]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold text-lime-400 mb-2">Included in JavaMastery</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
                Four complete tracks covering backend, database, and frontend
              </h2>
            </div>
            <Link to="/learn" className="text-sm font-semibold text-lime-400 hover:text-lime-300 whitespace-nowrap shrink-0">
              Browse all {ALL_TOPICS.length} chapters →
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-12">
            {COURSES.map((course, index) => {
              const spanClass = index === 0 || index === 3 ? 'lg:col-span-7' : 'lg:col-span-5';
              const Icon = index === 0 ? Terminal : index === 1 ? Cpu : index === 2 ? Database : Layers;
              return (
                <Link
                  key={course.slug}
                  to={`/learn/${course.slug}`}
                  className={`${spanClass} group rounded-2xl border border-white/10 bg-[#0D111A] p-6 sm:p-8 hover:border-lime-400/50 transition-colors flex flex-col justify-between`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-4">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span className="font-mono text-lime-400">0{index + 1}</span>
                        <span aria-hidden="true">·</span>
                        <span>{course.difficulty}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{course.totalTopics} Chapters</span>
                      </div>
                      <Icon className="h-5 w-5 text-slate-400 group-hover:text-lime-400 transition-colors shrink-0" />
                    </div>
                    <h3 className="font-display text-xl sm:text-2xl font-bold text-white group-hover:text-lime-300 transition-colors">
                      {course.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                      {course.description}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-sm font-medium text-slate-300 group-hover:text-white">
                    <span>{course.subtitle}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Two Core Product Experiences (Live Quizzes + Step-by-Step Portfolio Apps) */}
      <section className="border-t border-white/10 bg-[#07090E]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-stretch">
            {/* Live Quiz Arena */}
            <div className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0D111A]">
              <div className="relative aspect-video overflow-hidden bg-slate-900">
                <img
                  src="/src/assets/images/promo_battlezone_arena_1796191730698.jpg"
                  alt="Students participating in a live interactive coding competition"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D111A] via-transparent to-transparent" />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
                <div>
                  <p className="text-xs font-semibold text-lime-400 mb-2">Live Coding &amp; Quiz Arena</p>
                  <h3 className="font-display text-2xl font-bold text-white">
                    Host interactive quizzes with instant rankings &amp; certificates
                  </h3>
                  <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                    Create a quiz room in seconds, send the link on WhatsApp, watch students join with custom characters, and award the #1 winner with an automatic voice announcement and dated certificate.
                  </p>
                </div>
                <div className="mt-6">
                  <Link
                    to="/arena"
                    className="inline-flex items-center gap-2 rounded-lg bg-lime-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-lime-300 transition-colors whitespace-nowrap"
                  >
                    <Trophy className="h-4 w-4" />
                    <span>Explore Quiz Arena</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* DevSpace Projects */}
            <div className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0D111A]">
              <div className="relative aspect-video overflow-hidden bg-slate-900">
                <img
                  src="/src/assets/images/promo_devspace_build_1796191731135.jpg"
                  alt="Full-stack Spring Boot, MySQL, and React architecture workspace"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D111A] via-transparent to-transparent" />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
                <div>
                  <p className="text-xs font-semibold text-blue-400 mb-2">DevSpace · 6 Guided Industry Projects</p>
                  <h3 className="font-display text-2xl font-bold text-white">
                    Build &amp; run real React + Spring Boot + MySQL apps step by step
                  </h3>
                  <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                    Every project walks you through IntelliJ IDEA, VS Code, MySQL Workbench, JWT authentication, and frontend-to-backend integration so your code actually runs on your machine.
                  </p>
                </div>
                <div className="mt-6">
                  <Link
                    to="/projects"
                    className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#07090E] px-5 py-2.5 text-sm font-semibold text-white hover:border-lime-400/60 transition-colors whitespace-nowrap"
                  >
                    <Code2 className="h-4 w-4 text-lime-400" />
                    <span>Preview Step-by-Step Projects</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Live Leaderboard Proof Strip */}
          {topLearners.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-[#0D111A] p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-white/10">
                <div>
                  <p className="text-xs font-semibold text-lime-400">Active Student Community</p>
                  <h3 className="font-display text-xl font-bold text-white mt-0.5">
                    Top learners climbing the XP standings right now
                  </h3>
                </div>
                <Link to="/leaderboard" className="text-xs font-semibold text-white hover:text-lime-400 whitespace-nowrap">
                  View Full Leaderboard →
                </Link>
              </div>
              <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
                {topLearners.map((learner) => (
                  <div
                    key={learner.username}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-[#07090E] px-4 py-3.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-sm font-bold text-lime-400 tabular-nums">#{learner.rank}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{learner.fullName}</p>
                        <p className="text-xs text-slate-400 truncate">@{learner.username}</p>
                      </div>
                    </div>
                    <span className="font-mono text-sm font-bold text-white tabular-nums shrink-0 pl-2">
                      {learner.xpPoints} XP
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. Plans & Enrollment Section (Product Purchase Conversion) */}
      <section id="plans" className="border-t border-white/10 bg-[#0A0D14]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-semibold text-lime-400 mb-2">Choose Your Plan</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight text-balance">
                Simple pricing for learners, graduates, and campuses
              </h2>
              <p className="mt-2 text-sm text-slate-300 max-w-2xl">
                Start free with interactive lessons and live quizzes, or unlock every full-stack project, interview guide, and unlimited classroom hosting.
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-white/10 bg-[#07090E] p-1 self-start">
              <button
                type="button"
                onClick={() => setBillingMode('monthly')}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  billingMode === 'monthly'
                    ? 'bg-lime-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Monthly Billing
              </button>
              <button
                type="button"
                onClick={() => setBillingMode('lifetime')}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  billingMode === 'lifetime'
                    ? 'bg-lime-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                One-Time / Annual Save
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-2xl border p-6 sm:p-8 ${
                  plan.highlight
                    ? 'border-lime-400/60 bg-[#0D111A]'
                    : 'border-white/10 bg-[#0D111A]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={plan.highlight ? 'font-semibold text-lime-400' : 'text-slate-400'}>
                      {plan.kicker}
                    </span>
                    {plan.highlight && (
                      <span className="font-mono font-semibold text-lime-400">Recommended</span>
                    )}
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white mt-2">{plan.name}</h3>

                  <div className="mt-5 flex items-baseline gap-2.5 border-b border-white/10 pb-5">
                    <span className="font-display text-4xl font-bold text-white tabular-nums">{plan.price}</span>
                    <span className="text-xs text-slate-400">{plan.period}</span>
                  </div>

                  <ul className="mt-5 space-y-3 text-sm text-slate-300">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="h-4 w-4 text-lime-400 shrink-0 mt-0.5" />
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
                        ? 'bg-lime-400 text-slate-950 hover:bg-lime-300'
                        : 'border border-white/15 bg-[#07090E] text-white hover:border-lime-400/60'
                    }`}
                  >
                    <span>{plan.ctaLabel}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {/* Trust & Outcomes Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-white/10 pt-8 text-xs text-slate-300">
            <div className="flex items-center gap-3">
              <Award className="h-4 w-4 text-lime-400 shrink-0" />
              <span>Instant access to all lessons, IDE guides &amp; certificates</span>
            </div>
            <div className="flex items-center gap-3">
              <Users className="h-4 w-4 text-lime-400 shrink-0" />
              <span>Built for self-learners, college classes &amp; interview prep</span>
            </div>
            <div className="flex items-center gap-3">
              <Code2 className="h-4 w-4 text-lime-400 shrink-0" />
              <span>100% real Spring Boot 3.4, MySQL 8 &amp; React 19 codebases</span>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Final Call to Action */}
      <section className="border-t border-white/10 bg-[#07090E]">
        <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8 text-center">
          <p className="text-xs font-semibold tracking-wide text-lime-400 mb-3">
            Learn · Practice · Compete · Get Hired
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight text-balance">
            Start building your Java Full-Stack career today.
          </h2>
          <p className="mt-4 text-base text-slate-300 max-w-2xl mx-auto">
            Create your free student account in 15 seconds, explore our interactive curriculum, or invite your classmates to a live quiz battle.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to="/learn"
              className="rounded-lg bg-lime-400 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-lime-300 transition-colors whitespace-nowrap"
            >
              Start Learning Free
            </Link>
            <Link
              to="/projects"
              className="rounded-lg border border-white/15 bg-[#0D111A] px-6 py-3 text-sm font-semibold text-white hover:border-lime-400/60 transition-colors whitespace-nowrap"
            >
              Explore 6 Portfolio Projects
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
