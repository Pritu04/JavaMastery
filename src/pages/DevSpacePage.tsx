import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  BookOpen,
  Briefcase,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Crown,
  Database,
  Download,
  FileText,
  FolderTree,
  Laptop,
  Layers,
  Lock,
  Play,
  Server,
  Terminal,
  Wrench,
} from 'lucide-react';
import { DEVSPACE_PROJECTS } from '../data/projects/devspaceProjects';
import { CodeBlock } from '../components/CodeBlock';
import { DeepDivePanel } from '../components/DeepDivePanel';
import { ErDiagramView } from '../components/ErDiagramView';
import { MobileSheetModal } from '../components/MobileSheetModal';
import { UpgradeModal } from '../components/UpgradeModal';
import { buildProjectStepDeepDive } from '../utils/deepDiveBuilder';
import { useAuth } from '../context/AuthContext';
import { api, extractApiError } from '../services/api';
import { hasProAccess, isFreePreviewProjectStep } from '../utils/accessControl';
import { downloadProjectInterviewPdf } from '../utils/interviewPdf';
import type { ProjectInterviewQuestion } from '../types/domain';

function CopyCmdButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked in sandboxed iframe
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-lime-600 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-lime-400/50 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
    >
      {copied ? <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3 w-3" />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

export function DevSpacePage() {
  const { projectSlug } = useParams<{ projectSlug?: string }>();
  const navigate = useNavigate();
  const { user, setUser, isAuthenticated, notify } = useAuth();

  const selectedProject =
    DEVSPACE_PROJECTS.find((p) => p.slug === projectSlug) ?? DEVSPACE_PROJECTS[0];

  const [viewMode, setViewMode] = useState<'steps' | 'setup' | 'interview'>('steps');
  const [interviewCategory, setInterviewCategory] = useState<'ALL' | ProjectInterviewQuestion['category']>('ALL');
  const [activeStepNum, setActiveStepNum] = useState<number>(1);
  const [activeFileIdx, setActiveFileIdx] = useState<number>(0);
  const [leftTab, setLeftTab] = useState<'steps' | 'architecture'>('steps');
  const [savingStep, setSavingStep] = useState(false);
  const [mobileStepOpen, setMobileStepOpen] = useState(false);
  const [mobileStepTab, setMobileStepTab] = useState<'code' | 'guide' | 'deepdive'>('code');

  const proAccess = hasProAccess(user);
  const projectLocked = !proAccess && selectedProject.number > 1 && viewMode !== 'interview';
  const [upgradeModal, setUpgradeModal] = useState<{
    open: boolean;
    title?: string;
    subtitle?: string;
    targetUrl?: string;
  }>(() => ({
    open: !proAccess && selectedProject.number > 1,
    title: projectLocked ? `Unlock Project 0${selectedProject.number}: ${selectedProject.title}` : undefined,
    targetUrl: `/projects/${selectedProject.slug}`,
  }));

  const step =
    selectedProject.steps.find((s) => s.stepNumber === activeStepNum) ?? selectedProject.steps[0];
  const activeFile = step.files[activeFileIdx] ?? step.files[0];

  const completedStepsForProject = new Set(
    (user?.completedProjectSteps ?? [])
      .filter((k) => k.startsWith(`${selectedProject.id}:`))
      .map((k) => Number(k.split(':')[1]))
  );

  const openProjectUpgradePrompt = (title: string, subtitle: string, targetSlug = selectedProject.slug) => {
    setUpgradeModal({
      open: true,
      title,
      subtitle,
      targetUrl: `/projects/${targetSlug}`,
    });
  };

  const jumpToStep = (stepNumber: number) => {
    if (!proAccess && !isFreePreviewProjectStep(selectedProject.number, stepNumber)) {
      openProjectUpgradePrompt(
        `Continue Building ${selectedProject.title} with Pro`,
        `Project 01 Steps 1–2 are included in the Free Preview. Upgrade to the Pro Full-Stack Pass to unlock all ${selectedProject.steps.length} build steps across all ${DEVSPACE_PROJECTS.length} full-stack projects.`
      );
      return;
    }
    setActiveStepNum(stepNumber);
    setActiveFileIdx(0);
    setViewMode('steps');
    setMobileStepTab('code');
    setMobileStepOpen(true);
  };

  const handleMarkStepComplete = async () => {
    if (!isAuthenticated) {
      notify('Sign in to track DevSpace step progress and earn XP', 'info');
      navigate('/auth');
      return;
    }
    setSavingStep(true);
    try {
      const { data } = await api.post(
        `/student/projects/${selectedProject.id}/steps/${step.stepNumber}/complete`
      );
      setUser(data.user);
      notify(
        data.xpAwarded > 0
          ? `Step ${step.stepNumber} completed! +${data.xpAwarded} XP`
          : `Step ${step.stepNumber} already completed`,
        'success'
      );
    } catch (err) {
      notify(extractApiError(err, 'Failed to save step progress'), 'error');
    } finally {
      setSavingStep(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header & Project Selector Strip */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-5 border-b border-slate-200 dark:border-slate-800/90 pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-widest text-lime-700 dark:text-lime-400">
            DevSpace · Step-by-Step Full-Stack Builder
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            {selectedProject.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">{selectedProject.tagline}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {DEVSPACE_PROJECTS.map((proj) => {
            const active = proj.id === selectedProject.id;
            const lockedProj = !proAccess && proj.number > 1;
            return (
              <button
                key={proj.id}
                type="button"
                onClick={() => {
                  if (lockedProj && viewMode !== 'interview') {
                    openProjectUpgradePrompt(
                      `Unlock Project 0${proj.number}: ${proj.title}`,
                      'Project 01 (Steps 1–2) is free to preview. Upgrade to JavaMastery Pro to build all Spring Boot + MySQL + React projects, or switch to the Interview Q&A tab to prepare your project defense.',
                      proj.slug
                    );
                    return;
                  }
                  navigate(`/projects/${proj.slug}`);
                  setActiveStepNum(1);
                  setActiveFileIdx(0);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-lime-500 text-slate-950 dark:bg-lime-400 dark:text-[#07090E]'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0D111A] dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-white'
                }`}
              >
                {lockedProj && <Lock className="h-3 w-3 text-amber-600 dark:text-amber-400" />}
                <span>0{proj.number}. {proj.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {!proAccess && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-lime-300 bg-lime-50 dark:border-lime-400/30 dark:bg-[#0D111A] px-4 py-3 text-xs">
          <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
            <Crown className="h-4 w-4 text-lime-700 dark:text-lime-400 shrink-0" />
            <span>
              <strong className="text-lime-800 dark:text-lime-300">Free DevSpace Preview:</strong> Project 01 Steps 1 &amp; 2 + IDE Setup Guide are free to explore. Upgrade to unlock all {selectedProject.steps.length} steps &amp; {DEVSPACE_PROJECTS.length} projects.
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              openProjectUpgradePrompt(
                `Unlock All ${DEVSPACE_PROJECTS.length} DevSpace Projects`,
                'Get full access to every Spring Boot, MySQL, and React code file, step-by-step instructions, and Deep Dive architecture breakdowns.'
              )
            }
            className="rounded-lg bg-lime-500 px-3.5 py-1.5 font-semibold text-slate-950 hover:bg-lime-400 dark:bg-lime-400 dark:text-[#07090E] dark:hover:bg-lime-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Continue with Pro
          </button>
        </div>
      )}

      {/* Metadata Bar + Primary Workspace Mode Switch */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0D111A] px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
          <span className="font-semibold text-slate-900 dark:text-white">{selectedProject.difficulty}</span>
          <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
          <span className="tabular-nums">{selectedProject.estimatedHours} Hours</span>
          <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
          <span className="font-mono text-lime-700 dark:text-lime-400 tabular-nums">+{selectedProject.xpReward} XP</span>
          <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
          <span className="text-slate-500 dark:text-slate-400">{selectedProject.techStack.join(' · ')}</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
            {completedStepsForProject.size}/{selectedProject.steps.length} Steps Done
          </span>
          <div className="flex flex-wrap rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-[#07090E] p-1 gap-1">
            <button
              type="button"
              onClick={() => setViewMode('steps')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'steps'
                  ? 'bg-lime-500 text-slate-950 dark:bg-lime-400 dark:text-[#07090E]'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Step-by-Step Guide ({selectedProject.steps.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('setup')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'setup'
                  ? 'bg-lime-500 text-slate-950 dark:bg-lime-400 dark:text-[#07090E]'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>IDE Setup, Stack &amp; Run Guide</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('interview');
                setUpgradeModal((prev) => ({ ...prev, open: false }));
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'interview'
                  ? 'bg-lime-500 text-slate-950 dark:bg-lime-400 dark:text-[#07090E]'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              <span>Interview Q&amp;A ({selectedProject.interviewQuestions.length})</span>
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'interview' ? (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0D111A] p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1 max-w-3xl">
                <p className="text-xs font-semibold text-lime-700 dark:text-lime-400">
                  Project Defense · Prove Hands-On Engineering Ownership
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  {selectedProject.title} — Interview Questions &amp; Viva Answers
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Practice these project-specific questions covering your exact Spring Boot classes, MySQL constraints, JWT security, and live modification probes so interviewers immediately know you built this project yourself.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const filtered =
                      interviewCategory === 'ALL'
                        ? selectedProject.interviewQuestions
                        : selectedProject.interviewQuestions.filter((q) => q.category === interviewCategory);
                    downloadProjectInterviewPdf({
                      project: selectedProject,
                      questions: filtered,
                      learnerName: user ? `${user.fullName} (@${user.username})` : 'JavaMastery Student',
                    });
                    notify(`Downloaded ${selectedProject.title} Interview PDF`, 'success');
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-lime-500 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-lime-400 dark:bg-lime-400 dark:text-[#07090E] dark:hover:bg-lime-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Project Q&amp;A PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/interview')}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:border-cyan-500 hover:text-slate-900 dark:border-slate-700 dark:bg-[#07090E] dark:text-slate-200 dark:hover:border-cyan-400 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileText className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                  <span>Tech &amp; HR Interview Hub</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              {(
                [
                  'ALL',
                  'Architecture & Flow',
                  'Database & SQL',
                  'Security & Auth',
                  'Live Change Probe',
                  'Debugging & Edge Cases',
                ] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setInterviewCategory(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    interviewCategory === cat
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#07090E] dark:text-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {cat === 'ALL' ? `All Questions (${selectedProject.interviewQuestions.length})` : cat}
                </button>
              ))}
            </div>
          </section>

          <div className="space-y-4">
            {selectedProject.interviewQuestions
              .filter((q) => interviewCategory === 'ALL' || q.category === interviewCategory)
              .map((iq, idx) => (
                <article
                  key={iq.id}
                  className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0D111A] p-5 sm:p-6 space-y-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-lime-700 dark:text-lime-400 tabular-nums">
                        Q{String(idx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-cyan-700 dark:text-cyan-300 font-medium">{iq.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedProject.title}</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">{iq.question}</h3>
                  </div>

                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed border-t border-slate-200 dark:border-slate-800/80 pt-4">
                    {iq.answer}
                  </p>

                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-slate-900 dark:text-white">Exact Files to Name: </span>
                    <span className="font-mono text-cyan-700 dark:text-cyan-300">{iq.filesToMention.join('  ·  ')}</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E] p-3.5 text-xs">
                      <div className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">What Proves You Built It</div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{iq.whatProvesYouBuiltIt}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E] p-3.5 text-xs">
                      <div className="font-semibold text-amber-700 dark:text-amber-300 mb-1">Follow-Up Trap to Avoid</div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{iq.followUpTrap}</p>
                    </div>
                  </div>
                </article>
              ))}
          </div>
        </div>
      ) : projectLocked ? (
        <div className="rounded-2xl border border-lime-300 bg-white shadow-xs dark:shadow-none dark:border-lime-400/35 dark:bg-[#0D111A] p-8 sm:p-10 text-center space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-lime-300 bg-lime-50 text-lime-700 dark:border-lime-400/40 dark:bg-lime-400/10 dark:text-lime-300">
            <Lock className="h-6 w-6" />
          </div>
          <div className="space-y-2 max-w-lg mx-auto">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Pro Project Locked: {selectedProject.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Project 01 (Steps 1–2) is available in the Free Preview. Upgrade to JavaMastery Pro to unlock all 33 guided build steps, production source files, and MySQL schemas for this project.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() =>
                openProjectUpgradePrompt(
                  `Unlock Project 0${selectedProject.number}: ${selectedProject.title}`,
                  `Upgrade to the Pro Full-Stack Pass to build all ${DEVSPACE_PROJECTS.length} Spring Boot + MySQL + React projects step by step.`
                )
              }
              className="inline-flex items-center gap-2 rounded-xl bg-lime-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-lime-400 dark:bg-lime-400 dark:text-[#07090E] dark:hover:bg-lime-300 cursor-pointer"
            >
              <Crown className="h-4 w-4" />
              <span>Continue with Paid Pro</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('interview')}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-300 bg-cyan-50 px-5 py-3 text-sm font-semibold text-cyan-800 hover:bg-cyan-100 dark:border-cyan-500/40 dark:bg-cyan-950/30 dark:text-cyan-200 dark:hover:bg-cyan-950/60 cursor-pointer"
            >
              <Briefcase className="h-4 w-4" />
              <span>Practice Project Interview Q&amp;A</span>
            </button>
            <button
              type="button"
              onClick={() => {
                navigate(`/projects/${DEVSPACE_PROJECTS[0].slug}`);
                setActiveStepNum(1);
                setActiveFileIdx(0);
              }}
              className="rounded-xl border border-slate-300 bg-slate-50 px-5 py-3 text-sm font-medium text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-[#07090E] dark:text-slate-200 dark:hover:border-slate-500 cursor-pointer"
            >
              Preview Project 01 Free
            </button>
          </div>
        </div>
      ) : viewMode === 'setup' ? (
        /* SETUP, IDE, TECH STACK & FRONTEND-BACKEND CONNECTION MASTER GUIDE */
        <div className="space-y-6">
          {/* 1. IDEs & Where to Write Code */}
          <section className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0D111A] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Laptop className="h-5 w-5 text-lime-700 dark:text-lime-400" />
                  <span>1. Which IDEs to Install &amp; Where to Code</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Open backend and frontend in their dedicated IDEs so Java Maven dependencies and React TypeScript tooling work smoothly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => jumpToStep(7)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-lime-700 hover:border-lime-500 dark:border-slate-700 dark:bg-[#07090E] dark:text-lime-400 dark:hover:border-lime-400/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Step 07 (pom.xml &amp; package.json) →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {selectedProject.ideGuides.map((guide) => (
                <div
                  key={guide.tool}
                  className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E] p-4 space-y-3"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{guide.tool}</div>
                    <div className="text-xs font-medium text-lime-700 dark:text-lime-400 mt-0.5">{guide.role}</div>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#0D111A] px-3 py-2 font-mono text-[11px] text-slate-700 dark:text-slate-200">
                    Open: {guide.openFolder}
                  </div>
                  <ol className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-decimal list-inside leading-relaxed">
                    {guide.setupSteps.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </section>

          {/* 2. Technologies Used & Why */}
          <section className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0D111A] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="h-5 w-5 text-lime-700 dark:text-lime-400" />
              <span>2. Technologies Used in {selectedProject.title}</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {selectedProject.techBreakdown.map((item) => (
                <div
                  key={item.layer}
                  className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E] p-4 space-y-1.5"
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {item.layer}
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{item.technology}</div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.purpose}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 3. How Frontend Connects to Backend */}
          <section className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0D111A] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ArrowLeftRight className="h-5 w-5 text-lime-700 dark:text-lime-400" />
                  <span>3. How React Frontend Connects to Spring Boot Backend</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Follow these 4 checkpoints so browser requests from port 5173 talk to Spring Boot on port 8080 without CORS or 403 errors.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => jumpToStep(21)}
                  className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-lime-500 dark:border-slate-700 dark:bg-[#07090E] dark:text-slate-200 dark:hover:border-lime-400/50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  View Step 21 (CORS &amp; Security)
                </button>
                <button
                  type="button"
                  onClick={() => jumpToStep(25)}
                  className="rounded-xl bg-lime-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-lime-400 dark:bg-lime-400 dark:text-[#07090E] dark:hover:bg-lime-300 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  View Step 25 (Axios api.ts)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {selectedProject.frontendBackendBridge.map((bridge) => (
                <div
                  key={bridge.title}
                  className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E] p-4 space-y-1.5"
                >
                  <div className="text-sm font-semibold text-lime-700 dark:text-lime-400">{bridge.title}</div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{bridge.detail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 4. Exact Run Order to Start the Project */}
          <section className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0D111A] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Play className="h-5 w-5 text-lime-700 dark:text-lime-400" />
                  <span>4. How to Run This Project End-to-End</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Start services in this exact order: Database → Spring Boot Backend → React Vite Frontend.
                </p>
              </div>
              <button
                type="button"
                onClick={() => jumpToStep(26)}
                className="rounded-xl bg-lime-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-lime-400 dark:bg-lime-400 dark:text-[#07090E] dark:hover:bg-lime-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Jump to Live CRUD &amp; Run (Step 26) →
              </button>
            </div>

            <div className="space-y-3">
              {selectedProject.runOrder.map((run) => (
                <div
                  key={run.step}
                  className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3 text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">{run.step}</span>
                      <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                      <span className="text-lime-700 dark:text-lime-400 font-medium">{run.ideOrTerminal}</span>
                    </div>
                    <CopyCmdButton text={run.command} />
                  </div>
                  <pre className="rounded-lg border border-slate-200 bg-slate-900 dark:border-slate-800 dark:bg-[#050810] px-3 py-2 font-mono text-xs text-slate-100 overflow-x-auto">
                    {run.command}
                  </pre>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">Verify: {run.verify}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        /* 3-PANEL INTERACTIVE STEP-BY-STEP WORKSPACE */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT PANEL: 33 Build Steps & Architecture/ER */}
          <section className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0D111A] overflow-hidden">
            <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E]">
              <button
                type="button"
                onClick={() => setLeftTab('steps')}
                className={`py-2.5 text-xs font-semibold cursor-pointer ${
                  leftTab === 'steps'
                    ? 'text-lime-700 border-b-2 border-lime-600 dark:text-lime-400 dark:border-lime-400'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                33 Build Steps
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('architecture')}
                className={`py-2.5 text-xs font-semibold cursor-pointer ${
                  leftTab === 'architecture'
                    ? 'text-lime-700 border-b-2 border-lime-600 dark:text-lime-400 dark:border-lime-400'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Architecture &amp; ER
              </button>
            </div>

            {leftTab === 'steps' ? (
              <div className="max-h-[700px] overflow-y-auto p-2 space-y-1">
                {selectedProject.steps.map((s) => {
                  const active = s.stepNumber === step.stepNumber;
                  const done = completedStepsForProject.has(s.stepNumber);
                  const stepLocked = !proAccess && !isFreePreviewProjectStep(selectedProject.number, s.stepNumber);
                  return (
                    <button
                      key={s.stepNumber}
                      type="button"
                      onClick={() => jumpToStep(s.stepNumber)}
                      className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-lime-50 text-lime-900 font-semibold border border-lime-300 dark:bg-lime-400/15 dark:text-white dark:border-lime-400/40'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200'
                      }`}
                    >
                      <span className="truncate tabular-nums">
                        {String(s.stepNumber).padStart(2, '0')}. {s.title}
                      </span>
                      {done ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : stepLocked ? (
                        <Lock className="h-3 w-3 text-amber-600 dark:text-amber-400 shrink-0" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="max-h-[700px] overflow-y-auto p-4 space-y-5 text-xs">
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white mb-1 flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-lime-700 dark:text-lime-400" />
                    <span>System Pipeline</span>
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{selectedProject.architectureSummary}</p>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Database className="h-3.5 w-3.5 text-lime-700 dark:text-lime-400" />
                      <span>ER Diagram &amp; Entities</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => jumpToStep(11)}
                      className="text-[11px] font-semibold text-indigo-700 hover:underline dark:text-indigo-300 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Step 11 Full ER →
                    </button>
                  </div>
                  <ErDiagramView key={`${selectedProject.id}-compact`} project={selectedProject} compact />
                  <div className="space-y-2.5 mt-3">
                    {selectedProject.erEntities.map((ent) => (
                      <div key={ent.name} className="rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E] p-2.5">
                        <div className="font-mono font-semibold text-lime-700 dark:text-lime-400">{ent.name}</div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">{ent.columns.join(', ')}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{ent.relations}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white mb-2 flex items-center gap-1.5">
                    <FolderTree className="h-3.5 w-3.5 text-lime-700 dark:text-lime-400" />
                    <span>Folder Tree &amp; IDEs</span>
                  </h3>
                  <pre className="rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E] p-3 font-mono text-[11px] text-slate-700 dark:text-slate-300 overflow-x-auto leading-relaxed">
                    {selectedProject.folderTree.join('\n')}
                  </pre>
                </div>
              </div>
            )}
          </section>

          {/* RIGHT WORKSPACE AREA: Full-Width ER Diagram on Step 11 + Center & Right Panels */}
          <div className="lg:col-span-9 space-y-5">
            {step.stepNumber === 11 && (
              <ErDiagramView key={selectedProject.id} project={selectedProject} />
            )}

            <div className="grid grid-cols-1 lg:grid-cols-9 gap-5 items-start">
              {/* CENTER PANEL: IDE Target, Files, Code & Run Command */}
              <section className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0D111A] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-lime-700 dark:text-lime-400 tabular-nums">
                    Step {step.stepNumber} · {step.phaseName}
                  </p>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mt-0.5">{step.title}</h2>
                </div>
                <button
                  type="button"
                  disabled={savingStep}
                  onClick={handleMarkStepComplete}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    completedStepsForProject.has(step.stepNumber)
                      ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-lime-500 text-slate-950 hover:bg-lime-400 dark:bg-lime-400 dark:text-[#07090E] dark:hover:bg-lime-300'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>
                    {completedStepsForProject.has(step.stepNumber) ? 'Completed' : 'Mark Step Done'}
                  </span>
                </button>
              </div>

              {/* Where to Code + IDE + Tech Stack strip */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E] p-3.5 space-y-2 text-xs">
                <div className="flex items-start gap-2">
                  <Laptop className="h-3.5 w-3.5 text-lime-700 dark:text-lime-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">IDE / Tool: </span>
                    <span className="font-semibold text-slate-900 dark:text-white">{step.ideName}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <FolderTree className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" />
                  <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300 break-all">
                    {step.whereToCode}
                  </div>
                </div>
                <div className="pt-1 border-t border-slate-200 dark:border-slate-800/80 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Technologies: </span>
                  {step.technologiesUsed.join(' · ')}
                </div>
              </div>

              {/* File Explorer Tabs */}
              <div className="flex flex-wrap gap-2">
                {step.files.map((f, idx) => (
                  <button
                    key={f.path}
                    type="button"
                    onClick={() => setActiveFileIdx(idx)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
                      idx === activeFileIdx
                        ? 'border border-lime-500 bg-lime-50 text-lime-800 dark:border-lime-400/50 dark:bg-[#07090E] dark:text-lime-300'
                        : 'border border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-[#07090E] dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    <span>{f.path.split('/').pop()}</span>
                  </button>
                ))}
              </div>

              {activeFile && (
                <CodeBlock
                  code={activeFile.content}
                  language={activeFile.language}
                  title={activeFile.path}
                />
              )}

              {step.runCommand && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-lime-700 dark:text-lime-400">
                      <Terminal className="h-3.5 w-3.5" />
                      <span>Run / Verify Command</span>
                    </span>
                    <CopyCmdButton text={step.runCommand} />
                  </div>
                  <pre className="font-mono text-xs text-slate-800 dark:text-slate-200 overflow-x-auto whitespace-pre-wrap">
                    {step.runCommand}
                  </pre>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  disabled={step.stepNumber <= 1}
                  onClick={() => {
                    setActiveStepNum((n) => Math.max(1, n - 1));
                    setActiveFileIdx(0);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:border-slate-500 disabled:opacity-40 cursor-pointer"
                >
                  ← Previous Step
                </button>
                <button
                  type="button"
                  disabled={step.stepNumber >= selectedProject.steps.length}
                  onClick={() => jumpToStep(Math.min(selectedProject.steps.length, step.stepNumber + 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  {!proAccess && !isFreePreviewProjectStep(selectedProject.number, step.stepNumber + 1) && (
                    <Lock className="h-3.5 w-3.5 text-amber-400" />
                  )}
                  <span>Next Step →</span>
                </button>
              </div>
            </div>
          </section>

          {/* RIGHT PANEL: Step-Wise Student Instructions, Why/What, Output & API */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0D111A] p-5 space-y-4 text-sm">
              <div>
                <h3 className="text-xs font-semibold text-lime-700 dark:text-lime-400 mb-2">
                  How to Follow This Step
                </h3>
                <ol className="space-y-2 text-xs text-slate-700 dark:text-slate-200 list-decimal list-inside leading-relaxed">
                  {step.howToDoIt.map((instruction, idx) => (
                    <li key={idx}>{instruction}</li>
                  ))}
                </ol>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-1">What Are We Building?</h3>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-xs sm:text-sm">{step.whatBuilding}</p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">Why Are We Building It?</h3>
                <p className="text-slate-500 dark:text-slate-400 leading-relaxed text-xs sm:text-sm">{step.whyBuilding}</p>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">What Does This Code Do?</h3>
                <p className="text-slate-500 dark:text-slate-400 leading-relaxed text-xs sm:text-sm">{step.codeExplanation}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0D111A] p-5 space-y-3">
              <h3 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Expected Output</h3>
              <pre className="rounded-lg border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-[#07090E] p-3 font-mono text-xs dark:text-slate-200 whitespace-pre-wrap">
                {step.expectedOutput}
              </pre>

              {step.apiExample && (
                <>
                  <h3 className="text-xs font-semibold text-lime-700 dark:text-lime-400 pt-1 flex items-center gap-1.5">
                    <Server className="h-3.5 w-3.5" />
                    <span>Frontend ↔ Backend Flow / API</span>
                  </h3>
                  <pre className="rounded-lg border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-[#07090E] p-3 font-mono text-xs dark:text-slate-200 whitespace-pre-wrap">
                    {step.apiExample}
                  </pre>
                </>
              )}

              {step.dbResult && (
                <>
                  <h3 className="text-xs font-semibold text-amber-700 dark:text-amber-400 pt-1">MySQL Result Snapshot</h3>
                  <pre className="rounded-lg border border-slate-200 bg-slate-50 text-amber-900 dark:border-slate-800 dark:bg-[#07090E] p-3 font-mono text-xs dark:text-amber-100 whitespace-pre-wrap">
                    {step.dbResult}
                  </pre>
                </>
              )}

              <div className="pt-1">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">How to Test &amp; Verify</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{step.testingGuide}</p>
              </div>
            </div>

            <DeepDivePanel
              report={buildProjectStepDeepDive(selectedProject, step)}
              title={`Deep Dive: Step ${step.stepNumber} Logic Flow & Data State`}
              compact
            />
          </aside>
            </div>
          </div>
        </div>
      )}

      <MobileSheetModal
        open={mobileStepOpen && viewMode === 'steps' && !projectLocked}
        onClose={() => setMobileStepOpen(false)}
        badge={`Step ${step.stepNumber} of ${selectedProject.steps.length} · ${step.phaseName}`}
        title={step.title}
        subtitle={`${step.ideName} · ${step.whereToCode}`}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={step.stepNumber <= 1}
                onClick={() => {
                  setActiveStepNum((n) => Math.max(1, n - 1));
                  setActiveFileIdx(0);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 cursor-pointer"
              >
                ← Prev
              </button>
              <button
                type="button"
                disabled={step.stepNumber >= selectedProject.steps.length}
                onClick={() => jumpToStep(Math.min(selectedProject.steps.length, step.stepNumber + 1))}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40 dark:bg-slate-800 cursor-pointer"
              >
                {!proAccess && !isFreePreviewProjectStep(selectedProject.number, step.stepNumber + 1) && (
                  <Lock className="h-3 w-3 text-amber-400" />
                )}
                <span>Next →</span>
              </button>
            </div>
            <button
              type="button"
              disabled={savingStep}
              onClick={handleMarkStepComplete}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                completedStepsForProject.has(step.stepNumber)
                  ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : 'bg-lime-500 text-slate-950 dark:bg-lime-400 dark:text-[#07090E]'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{completedStepsForProject.has(step.stepNumber) ? 'Completed' : 'Mark Done'}</span>
            </button>
          </div>
        }
      >
        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#07090E]">
          {(
            [
              { id: 'code', label: 'Code & Run' },
              { id: 'guide', label: 'Steps & Output' },
              { id: 'deepdive', label: 'Deep Dive' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMobileStepTab(t.id)}
              className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                mobileStepTab === t.id
                  ? 'bg-lime-500 text-slate-950 dark:bg-lime-400 dark:text-[#07090E]'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {mobileStepTab === 'code' && (
          <div className="space-y-3">
            {step.stepNumber === 11 && <ErDiagramView key={`${selectedProject.id}-mob`} project={selectedProject} />}
            <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E] p-3 text-xs space-y-1">
              <div className="font-mono text-[11px] text-slate-700 dark:text-slate-200 break-all">{step.whereToCode}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{step.technologiesUsed.join(' · ')}</div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {step.files.map((f, idx) => (
                <button
                  key={f.path}
                  type="button"
                  onClick={() => setActiveFileIdx(idx)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-mono text-xs cursor-pointer ${
                    idx === activeFileIdx
                      ? 'border border-lime-500 bg-lime-50 text-lime-800 dark:border-lime-400/50 dark:bg-[#07090E] dark:text-lime-300'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-[#07090E] dark:text-slate-400'
                  }`}
                >
                  <Code2 className="h-3 w-3" />
                  <span>{f.path.split('/').pop()}</span>
                </button>
              ))}
            </div>
            {activeFile && (
              <CodeBlock code={activeFile.content} language={activeFile.language} title={activeFile.path} />
            )}
            {step.runCommand && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E] p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-lime-700 dark:text-lime-400">
                    <Terminal className="h-3.5 w-3.5" />
                    <span>Run Command</span>
                  </span>
                  <CopyCmdButton text={step.runCommand} />
                </div>
                <pre className="font-mono text-xs text-slate-800 dark:text-slate-200 overflow-x-auto whitespace-pre-wrap">
                  {step.runCommand}
                </pre>
              </div>
            )}
          </div>
        )}

        {mobileStepTab === 'guide' && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E] p-3.5 space-y-2">
              <h3 className="font-semibold text-lime-700 dark:text-lime-400">How to Follow This Step</h3>
              <ol className="space-y-1.5 text-slate-700 dark:text-slate-200 list-decimal list-inside leading-relaxed">
                {step.howToDoIt.map((instruction, idx) => (
                  <li key={idx}>{instruction}</li>
                ))}
              </ol>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E] p-3.5 space-y-2">
              <div>
                <h4 className="font-semibold text-slate-900 dark:text-white">What Are We Building?</h4>
                <p className="mt-0.5 text-slate-600 dark:text-slate-300 leading-relaxed">{step.whatBuilding}</p>
              </div>
              <div>
                <h4 className="font-semibold text-slate-900 dark:text-white">Why Are We Building It?</h4>
                <p className="mt-0.5 text-slate-500 dark:text-slate-400 leading-relaxed">{step.whyBuilding}</p>
              </div>
              <div>
                <h4 className="font-semibold text-slate-900 dark:text-white">Code Explanation</h4>
                <p className="mt-0.5 text-slate-500 dark:text-slate-400 leading-relaxed">{step.codeExplanation}</p>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E] p-3.5 space-y-2">
              <h4 className="font-semibold text-emerald-700 dark:text-emerald-400">Expected Output</h4>
              <pre className="font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap">{step.expectedOutput}</pre>
              {step.apiExample && (
                <>
                  <h4 className="font-semibold text-lime-700 dark:text-lime-400 pt-1">API Flow</h4>
                  <pre className="font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap">{step.apiExample}</pre>
                </>
              )}
              {step.dbResult && (
                <>
                  <h4 className="font-semibold text-amber-700 dark:text-amber-400 pt-1">MySQL Snapshot</h4>
                  <pre className="font-mono text-amber-900 dark:text-amber-100 whitespace-pre-wrap">{step.dbResult}</pre>
                </>
              )}
              <div>
                <h4 className="font-semibold text-slate-700 dark:text-slate-300">How to Test &amp; Verify</h4>
                <p className="mt-0.5 text-slate-500 dark:text-slate-400 leading-relaxed">{step.testingGuide}</p>
              </div>
            </div>
          </div>
        )}

        {mobileStepTab === 'deepdive' && (
          <DeepDivePanel
            report={buildProjectStepDeepDive(selectedProject, step)}
            title={`Deep Dive: Step ${step.stepNumber} Logic Flow & Data State`}
            compact
          />
        )}
      </MobileSheetModal>

      <UpgradeModal
        open={upgradeModal.open}
        onClose={() => setUpgradeModal((prev) => ({ ...prev, open: false }))}
        title={upgradeModal.title}
        subtitle={upgradeModal.subtitle}
        reason="pro-project"
        targetUrl={upgradeModal.targetUrl}
        onUpgraded={() => {
          setUpgradeModal((prev) => ({ ...prev, open: false }));
          if (upgradeModal.targetUrl) {
            navigate(upgradeModal.targetUrl);
          }
        }}
      />
    </div>
  );
}
