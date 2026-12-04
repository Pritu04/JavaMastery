import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Download,
  Eye,
  EyeOff,
  FileText,
  FolderGit2,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { PLACEMENT_INTERVIEW_QUESTIONS } from '../data/interview/placementQuestions';
import { DEVSPACE_PROJECTS } from '../data/projects/devspaceProjects';
import { CodeBlock } from '../components/CodeBlock';
import { useAuth } from '../context/AuthContext';
import type { PlacementRound, PlacementTrack } from '../types/domain';
import {
  downloadPlacementInterviewPdf,
  downloadProjectInterviewPdf,
} from '../utils/interviewPdf';

type InterviewMode = 'ALL' | 'TECHNICAL' | 'HR' | 'PROJECTS';

const PRACTICED_STORAGE_PREFIX = 'jm_interview_practiced_v1_';

function loadPracticedIds(userId: number | undefined): Set<string> {
  if (!userId) return new Set();
  try {
    const raw = localStorage.getItem(`${PRACTICED_STORAGE_PREFIX}${userId}`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x): x is string => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function InterviewPrepPage() {
  const { user, notify } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawRound = searchParams.get('round')?.toUpperCase();
  const initialMode: InterviewMode =
    rawRound === 'TECHNICAL' || rawRound === 'HR' || rawRound === 'PROJECTS' ? rawRound : 'ALL';

  const [mode, setMode] = useState<InterviewMode>(initialMode);
  const [selectedTrack, setSelectedTrack] = useState<'ALL' | PlacementTrack>('ALL');
  const [selectedProjectSlug, setSelectedProjectSlug] = useState<string>(DEVSPACE_PROJECTS[0].slug);
  const [query, setQuery] = useState('');
  const [onlyUnpracticed, setOnlyUnpracticed] = useState(false);
  const [selfTestMode, setSelfTestMode] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());
  const [practicedIds, setPracticedIds] = useState<Set<string>>(() => loadPracticedIds(user?.id));

  useEffect(() => {
    setPracticedIds(loadPracticedIds(user?.id));
  }, [user?.id]);

  const handleModeChange = (next: InterviewMode) => {
    setMode(next);
    setSelectedTrack('ALL');
    const params = new URLSearchParams(searchParams);
    if (next === 'ALL') params.delete('round');
    else params.set('round', next.toLowerCase());
    setSearchParams(params, { replace: true });
  };

  const togglePracticed = (id: string) => {
    setPracticedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      if (user?.id) {
        try {
          localStorage.setItem(`${PRACTICED_STORAGE_PREFIX}${user.id}`, JSON.stringify(Array.from(next)));
        } catch {
          // Ignore storage quota issues
        }
      }
      return next;
    });
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const availableTracks = useMemo<PlacementTrack[]>(() => {
    if (mode === 'TECHNICAL') {
      return ['Core Java', 'Spring Boot & Adv. Java', 'SQL & MySQL', 'React JS'];
    }
    if (mode === 'HR') {
      return ['HR & Behavioral', 'Situational & Career'];
    }
    return [
      'Core Java',
      'Spring Boot & Adv. Java',
      'SQL & MySQL',
      'React JS',
      'HR & Behavioral',
      'Situational & Career',
    ];
  }, [mode]);

  const filteredQuestions = useMemo(() => {
    if (mode === 'PROJECTS') return [];
    const q = query.trim().toLowerCase();
    return PLACEMENT_INTERVIEW_QUESTIONS.filter((item) => {
      if (mode === 'TECHNICAL' && item.round !== 'TECHNICAL') return false;
      if (mode === 'HR' && item.round !== 'HR') return false;
      if (selectedTrack !== 'ALL' && item.track !== selectedTrack) return false;
      if (onlyUnpracticed && practicedIds.has(item.id)) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.track.toLowerCase().includes(q) ||
        item.keyPoints.some((kp) => kp.toLowerCase().includes(q))
      );
    });
  }, [mode, selectedTrack, query, onlyUnpracticed, practicedIds]);

  const activeProject = useMemo(
    () => DEVSPACE_PROJECTS.find((p) => p.slug === selectedProjectSlug) ?? DEVSPACE_PROJECTS[0],
    [selectedProjectSlug]
  );

  const filteredProjectQuestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeProject.interviewQuestions.filter((item) => {
      if (onlyUnpracticed && practicedIds.has(item.id)) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.filesToMention.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [activeProject, query, onlyUnpracticed, practicedIds]);

  const totalPlacementCount = PLACEMENT_INTERVIEW_QUESTIONS.length;
  const technicalCount = PLACEMENT_INTERVIEW_QUESTIONS.filter((q) => q.round === 'TECHNICAL').length;
  const hrCount = PLACEMENT_INTERVIEW_QUESTIONS.filter((q) => q.round === 'HR').length;
  const practicedPlacementCount = PLACEMENT_INTERVIEW_QUESTIONS.filter((q) => practicedIds.has(q.id)).length;

  const learnerLabel = user ? `${user.fullName} (@${user.username})` : 'JavaMastery Student';

  const handleDownloadCurrentPdf = () => {
    if (mode === 'PROJECTS') {
      const list = filteredProjectQuestions.length > 0 ? filteredProjectQuestions : activeProject.interviewQuestions;
      downloadProjectInterviewPdf({
        project: activeProject,
        questions: list,
        learnerName: learnerLabel,
      });
      notify(`Downloaded ${activeProject.title} Interview PDF (${list.length} questions)`, 'success');
      return;
    }

    const list = filteredQuestions.length > 0 ? filteredQuestions : PLACEMENT_INTERVIEW_QUESTIONS;
    const roundTitle =
      mode === 'TECHNICAL'
        ? 'Technical Round Interview Questions'
        : mode === 'HR'
          ? 'HR & Behavioral Round Interview Questions'
          : 'Complete Technical + HR Placement Pack';
    const sub =
      selectedTrack !== 'ALL'
        ? `Track: ${selectedTrack}`
        : mode === 'ALL'
          ? 'Core Java, Spring Boot, MySQL, React JS & HR Rounds'
          : `${mode} Placement Preparation`;
    const slugName =
      selectedTrack !== 'ALL'
        ? selectedTrack.toLowerCase().replace(/[^a-z0-9]+/g, '-')
        : mode.toLowerCase();

    downloadPlacementInterviewPdf({
      questions: list,
      title: roundTitle,
      subtitle: sub,
      learnerName: learnerLabel,
      filename: `JavaMastery-${slugName}-interview-questions.pdf`,
    });
    notify(`Downloaded PDF with ${list.length} placement questions`, 'success');
  };

  const handleDownloadFullPackPdf = () => {
    downloadPlacementInterviewPdf({
      questions: PLACEMENT_INTERVIEW_QUESTIONS,
      title: 'JavaMastery Complete Placement Interview Pack',
      subtitle: 'Technical Round (Java, Spring Boot, SQL, React) + HR & Behavioral Round',
      learnerName: learnerLabel,
      filename: 'JavaMastery-Complete-Technical-and-HR-Interview-Pack.pdf',
    });
    notify(`Downloaded Complete Placement PDF (${PLACEMENT_INTERVIEW_QUESTIONS.length} questions)`, 'success');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-7">
      {/* Header + Primary PDF Download Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-2 max-w-3xl">
          <p className="text-xs font-semibold text-lime-700 dark:text-lime-400">
            Placement Interview Hub · Technical + HR + Project Defense
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight text-balance">
            Placement-Ready Interview Questions &amp; PDF Packs
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            High-frequency Technical and HR questions designed to help you clear campus and full-stack developer interviews, plus project-specific defense answers and instant A4 PDF downloads.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleDownloadCurrentPdf}
            className="inline-flex items-center gap-2 rounded-xl bg-lime-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-lime-400 dark:bg-lime-400 dark:hover:bg-lime-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>
              {mode === 'PROJECTS'
                ? 'Download Project Q&A PDF'
                : mode === 'ALL' && selectedTrack === 'ALL' && !query.trim()
                  ? `Download Full Pack PDF (${PLACEMENT_INTERVIEW_QUESTIONS.length})`
                  : `Download Filtered PDF (${filteredQuestions.length})`}
            </span>
          </button>

          {(mode !== 'ALL' || selectedTrack !== 'ALL' || query.trim().length > 0) && (
            <button
              type="button"
              onClick={handleDownloadFullPackPdf}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-cyan-500 hover:text-slate-900 dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-200 dark:hover:border-cyan-400 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="h-4 w-4 text-cyan-700 dark:text-cyan-400" />
              <span>Full Tech + HR PDF</span>
            </button>
          )}
        </div>
      </div>

      {/* Quantitative Readiness Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
          <div className="text-xs text-slate-500 dark:text-slate-400">Technical Round Bank</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">{technicalCount} Qs</div>
          <div className="mt-1 text-xs text-cyan-700 dark:text-cyan-400">Java · Spring Boot · SQL · React</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
          <div className="text-xs text-slate-500 dark:text-slate-400">HR &amp; Behavioral Round</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">{hrCount} Qs</div>
          <div className="mt-1 text-xs text-lime-700 dark:text-lime-400">STAR scripts &amp; salary tips</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
          <div className="text-xs text-slate-500 dark:text-slate-400">Project Defense Banks</div>
          <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">{DEVSPACE_PROJECTS.length} Apps</div>
          <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">Prove real coding ownership</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
          <div className="text-xs text-slate-500 dark:text-slate-400">Your Practice Progress</div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {practicedPlacementCount} / {totalPlacementCount}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Tech &amp; HR questions marked ready</div>
        </div>
      </div>

      {/* Round Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'ALL' as const, label: `All Tech & HR (${totalPlacementCount})`, icon: Briefcase },
            { id: 'TECHNICAL' as const, label: `Technical Round (${technicalCount})`, icon: Code2 },
            { id: 'HR' as const, label: `HR & Behavioral (${hrCount})`, icon: UserCheck },
            { id: 'PROJECTS' as const, label: `Project Defense Q&A (${DEVSPACE_PROJECTS.length} Projects)`, icon: FolderGit2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleModeChange(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-lime-500 text-slate-950 dark:bg-lime-400'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-200 dark:hover:border-slate-600'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelfTestMode((v) => !v);
              setRevealedIds(new Set());
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selfTestMode
                ? 'border-cyan-400 bg-cyan-50 text-cyan-800 dark:border-cyan-400/50 dark:bg-cyan-950/40 dark:text-cyan-200'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-slate-600'
            }`}
          >
            {selfTestMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{selfTestMode ? 'Mock Test: Answers Hidden' : 'Mock Self-Test Mode'}</span>
          </button>

          <button
            type="button"
            onClick={() => setOnlyUnpracticed((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              onlyUnpracticed
                ? 'border-lime-500/60 bg-lime-100 text-lime-900 dark:border-lime-400/50 dark:bg-lime-400/15 dark:text-lime-200'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-slate-600'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Only Unpracticed</span>
          </button>
        </div>
      </div>

      {/* Sub-Filters & Search */}
      <div className="space-y-4">
        {mode !== 'PROJECTS' ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedTrack('ALL')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedTrack === 'ALL'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-slate-600'
              }`}
            >
              All Tracks
            </button>
            {availableTracks.map((track) => (
              <button
                key={track}
                type="button"
                onClick={() => setSelectedTrack(track)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedTrack === track
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {track}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {DEVSPACE_PROJECTS.map((proj) => (
              <button
                key={proj.id}
                type="button"
                onClick={() => setSelectedProjectSlug(proj.slug)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeProject.slug === proj.slug
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-slate-600'
                }`}
              >
                0{proj.number}. {proj.title}
              </button>
            ))}
          </div>
        )}

        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search interview questions"
            placeholder={
              mode === 'PROJECTS'
                ? `Search ${activeProject.title} interview questions, files, or SQL constraints...`
                : 'Search questions by keyword (HashMap, JWT, N+1, STAR, salary, React hooks)...'
            }
            className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-lime-500 focus:outline-none dark:border-slate-800 dark:bg-[#0B1120] dark:text-white dark:placeholder-slate-500 dark:focus:border-lime-400"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* QUESTIONS LIST */}
      {mode !== 'PROJECTS' ? (
        filteredQuestions.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
            <p className="text-base font-medium text-slate-900 dark:text-white">No interview questions match your current filters.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedTrack('ALL');
                setOnlyUnpracticed(false);
              }}
              className="rounded-lg bg-lime-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-lime-400 dark:bg-lime-400 cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredQuestions.map((item, idx) => {
              const isPracticed = practicedIds.has(item.id);
              const showAnswer = !selfTestMode || revealedIds.has(item.id);
              const roundLabel: Record<PlacementRound, string> = {
                TECHNICAL: 'Technical Round',
                HR: 'HR Round',
              };

              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-lime-700 dark:text-lime-400 tabular-nums">
                          Q{String(idx + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className={item.round === 'HR' ? 'text-cyan-700 dark:text-cyan-300 font-medium' : 'text-emerald-700 dark:text-emerald-300 font-medium'}>
                          {roundLabel[item.round]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.track}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.frequency}</span>
                      </div>
                      <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-white">
                        {item.question}
                      </h2>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {selfTestMode && (
                        <button
                          type="button"
                          onClick={() => toggleReveal(item.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-300 bg-cyan-50 px-3 py-1.5 text-xs font-semibold text-cyan-800 hover:bg-cyan-100 dark:border-cyan-500/40 dark:bg-cyan-950/30 dark:text-cyan-200 dark:hover:bg-cyan-950/60 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {showAnswer ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          <span>{showAnswer ? 'Hide Answer' : 'Reveal Answer'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => togglePracticed(item.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isPracticed
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'border-slate-300 bg-slate-50 text-slate-700 hover:border-lime-500 hover:text-slate-900 dark:border-slate-700 dark:bg-[#07090E] dark:text-slate-300 dark:hover:border-lime-400/50 dark:hover:text-white'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{isPracticed ? 'Practiced' : 'Mark Ready'}</span>
                      </button>
                    </div>
                  </div>

                  {showAnswer && (
                    <div className="space-y-4 border-t border-slate-200 dark:border-slate-800/80 pt-4">
                      <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{item.answer}</p>

                      {item.codeSnippet && (
                        <CodeBlock
                          code={item.codeSnippet}
                          language={item.codeLanguage ?? 'java'}
                          title={`${item.track} Reference Snippet`}
                        />
                      )}

                      <div className="space-y-1.5">
                        <div className="text-xs font-semibold text-cyan-700 dark:text-cyan-300">Key Points to Speak Clearly</div>
                        <ul className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                          {item.keyPoints.map((kp) => (
                            <li key={kp} className="flex items-start gap-2">
                              <span className="text-lime-700 dark:text-lime-400 mt-0.5" aria-hidden="true">-</span>
                              <span>{kp}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-[#07090E]">
                          <div className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">What the Interviewer Checks</div>
                          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{item.interviewerIntent}</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-[#07090E]">
                          <div className="font-semibold text-amber-700 dark:text-amber-300 mb-1">Common Mistake to Avoid</div>
                          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{item.avoidMistake}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )
      ) : (
        /* PROJECT DEFENSE QUESTIONS TAB */
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
            <div className="space-y-1">
              <div className="text-xs font-medium text-cyan-700 dark:text-cyan-400">
                Project 0{activeProject.number} · {activeProject.techStack.join(' · ')}
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">{activeProject.title} — Interview Defense</h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Architecture, SQL constraint, security, and live modification questions interviewers ask to confirm you genuinely coded this project.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleDownloadCurrentPdf}
                className="inline-flex items-center gap-1.5 rounded-lg bg-lime-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-lime-400 dark:bg-lime-400 dark:hover:bg-lime-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Project PDF</span>
              </button>
              <Link
                to={`/projects/${activeProject.slug}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-cyan-500 hover:text-slate-900 dark:border-slate-700 dark:bg-[#07090E] dark:text-slate-200 dark:hover:border-cyan-400 dark:hover:text-white whitespace-nowrap shrink-0"
              >
                <span>Open in DevSpace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {filteredProjectQuestions.map((pq, idx) => {
            const isPracticed = practicedIds.has(pq.id);
            const showAnswer = !selfTestMode || revealedIds.has(pq.id);
            return (
              <article
                key={pq.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-lime-700 dark:text-lime-400 tabular-nums">
                        P{String(idx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-cyan-700 dark:text-cyan-300 font-medium">{pq.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeProject.title}</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">{pq.question}</h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {selfTestMode && (
                      <button
                        type="button"
                        onClick={() => toggleReveal(pq.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-300 bg-cyan-50 px-3 py-1.5 text-xs font-semibold text-cyan-800 hover:bg-cyan-100 dark:border-cyan-500/40 dark:bg-cyan-950/30 dark:text-cyan-200 dark:hover:bg-cyan-950/60 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {showAnswer ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        <span>{showAnswer ? 'Hide Answer' : 'Reveal Answer'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => togglePracticed(pq.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isPracticed
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'border-slate-300 bg-slate-50 text-slate-700 hover:border-lime-500 hover:text-slate-900 dark:border-slate-700 dark:bg-[#07090E] dark:text-slate-300 dark:hover:border-lime-400/50 dark:hover:text-white'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{isPracticed ? 'Practiced' : 'Mark Ready'}</span>
                    </button>
                  </div>
                </div>

                {showAnswer && (
                  <div className="space-y-4 border-t border-slate-200 dark:border-slate-800/80 pt-4">
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{pq.answer}</p>

                    <div className="text-xs text-slate-700 dark:text-slate-300">
                      <span className="font-semibold text-slate-900 dark:text-white">Exact Files to Name in Interview: </span>
                      <span className="font-mono text-cyan-700 dark:text-cyan-300">{pq.filesToMention.join('  ·  ')}</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-[#07090E]">
                        <div className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">Why This Proves You Built It</div>
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{pq.whatProvesYouBuiltIt}</p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-[#07090E]">
                        <div className="font-semibold text-amber-700 dark:text-amber-300 mb-1">Follow-Up Trap to Watch Out For</div>
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{pq.followUpTrap}</p>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
