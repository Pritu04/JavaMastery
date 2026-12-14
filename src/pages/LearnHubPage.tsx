import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Crown,
  Eye,
  FileCode2,
  FolderUp,
  Grid3X3,
  Laptop,
  Layers,
  ListChecks,
  Lock,
  Play,
  RotateCcw,
  Search,
  Workflow,
  X,
} from 'lucide-react';
import {
  clearSavedLearnSearch,
  loadLearnState,
  saveLearnState,
} from '../utils/navigationHistory';
import { ALL_TOPICS, COURSES } from '../data/curriculum';
import {
  LOGIC_PROGRAMS,
  LogicProgramItem,
  PATTERN_PROGRAMS,
  PatternProgramItem,
  PROGRAMMING_ASSIGNMENTS,
  ProgrammingAssignmentItem,
} from '../data/curriculum/practicePrograms';
import { AssignmentSubmission, CourseSlug, TopicItem } from '../types/domain';
import { useAuth } from '../context/AuthContext';
import { api, ensureArray } from '../services/api';
import { CodeBlock } from '../components/CodeBlock';
import { CodePlaygroundWindow } from '../components/CodePlaygroundWindow';
import { CourseFlowDiagram } from '../components/CourseFlowDiagram';
import { DeepDivePanel } from '../components/DeepDivePanel';
import { InternshipRoadmapView } from '../components/InternshipRoadmapView';
import { MobileSheetModal, useIsMobileViewport } from '../components/MobileSheetModal';
import { UpgradeModal } from '../components/UpgradeModal';
import { AssignmentSubmissionModal } from '../components/AssignmentSubmissionModal';
import { SubmissionViewerModal } from '../components/SubmissionViewerModal';
import {
  canAccessTopic,
  FREE_LESSON_LIMIT,
  getRemainingFreeLessonCount,
  hasProAccess,
  isFreePreviewTopic,
} from '../utils/accessControl';
import {
  buildPatternIterationGuide,
  getAssignmentExplanation,
  getLogicProgramExplanation,
} from '../utils/iterationExplainer';
import { buildAssignmentDeepDive, buildProgramDeepDive } from '../utils/deepDiveBuilder';
import { buildCompleteCodeLineNotes } from '../utils/detailedNotes';

type LearnTab = 'syllabus' | 'flow' | 'internship' | 'assignments' | 'programs' | 'patterns';

const ASSIGNMENTS_STORAGE_KEY = 'jm_completed_assignments';

const RUNNER_PRESETS = [
  {
    id: 'preset-hello',
    label: 'Hello Java',
    title: 'HelloJavaMastery',
    language: 'java' as const,
    code: `public class HelloJavaMastery {
    public static void main(String[] args) {
        String learner = "Java Developer";
        for (int day = 1; day <= 3; day++) {
            System.out.println("Day " + day + ": Practicing Core Java in " + learner + " Lab");
        }
    }
}`,
    output:
      'Day 1: Practicing Core Java in Java Developer Lab\nDay 2: Practicing Core Java in Java Developer Lab\nDay 3: Practicing Core Java in Java Developer Lab',
  },
  {
    id: 'preset-evenodd',
    label: 'Even / Odd',
    title: 'EvenOddCheck',
    language: 'java' as const,
    code: LOGIC_PROGRAMS[0].code,
    output: LOGIC_PROGRAMS[0].output,
  },
  {
    id: 'preset-fib',
    label: 'Fibonacci',
    title: 'FibonacciSeries',
    language: 'java' as const,
    code: LOGIC_PROGRAMS[1].code,
    output: LOGIC_PROGRAMS[1].output,
  },
  {
    id: 'preset-pattern',
    label: 'Star Pyramid',
    title: 'StarPyramid',
    language: 'java' as const,
    code: PATTERN_PROGRAMS[2].code,
    output: PATTERN_PROGRAMS[2].generatePreview(5),
  },
];

function buildAssignmentStarter(a: ProgrammingAssignmentItem): string {
  if (a.codeLanguage === 'sql') {
    return `-- Write your SQL solution for: ${a.title}\n-- Input: ${a.sampleInput}\nSELECT username, xp_points FROM users ORDER BY xp_points DESC;`;
  }
  if (a.codeLanguage === 'tsx') {
    return `// Starter TSX component for: ${a.title}\nimport { useState } from 'react';\n\nexport function PracticeComponent() {\n  const [count, setCount] = useState(0);\n  return <button onClick={() => setCount(c => c + 1)}>Count: {count}</button>;\n}`;
  }
  return `public class Solution {\n    public static void main(String[] args) {\n        // Task: ${a.title}\n        // Sample Input: ${a.sampleInput}\n        System.out.println("Start writing your solution here...");\n    }\n}`;
}

function loadCompletedAssignments(): string[] {
  try {
    const raw = localStorage.getItem(ASSIGNMENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function LearnHubPage() {
  const { courseSlug } = useParams<{ courseSlug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, notify } = useAuth();
  const runnerSectionRef = useRef<HTMLDivElement>(null);

  const rawTab = searchParams.get('tab');
  const activeTab: LearnTab =
    rawTab === 'flow' || rawTab === 'internship' || rawTab === 'assignments' || rawTab === 'programs' || rawTab === 'patterns'
      ? rawTab
      : 'syllabus';

  const activeCourse: CourseSlug | 'all' =
    courseSlug === 'core-java' || courseSlug === 'advanced-java' || courseSlug === 'sql' || courseSlug === 'react-js'
      ? courseSlug
      : 'all';

  const query = searchParams.get('q') ?? '';
  const rawLevel = searchParams.get('level');
  const difficulty: 'ALL' | 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' =
    rawLevel === 'BEGINNER' || rawLevel === 'INTERMEDIATE' || rawLevel === 'ADVANCED' ? rawLevel : 'ALL';
  const syllabusView: 'modules' | 'grid' = searchParams.get('view') === 'grid' ? 'grid' : 'modules';

  const [dismissedRestore, setDismissedRestore] = useState(false);
  const savedSearchCandidate = useMemo(() => {
    if (query.trim().length > 0 || dismissedRestore) return null;
    const saved = loadLearnState();
    if (!saved || !saved.query.trim()) return null;
    return saved;
  }, [query, dismissedRestore]);

  useEffect(() => {
    const hasFilter =
      query.trim().length > 0 ||
      difficulty !== 'ALL' ||
      activeTab !== 'syllabus' ||
      activeCourse !== 'all' ||
      syllabusView !== 'modules';
    if (!hasFilter) return;

    const fullUrl = `${location.pathname}${location.search}`;
    saveLearnState({
      url: fullUrl,
      query,
      course: activeCourse,
      tab: activeTab,
      difficulty,
    });
  }, [location.pathname, location.search, query, activeCourse, activeTab, difficulty, syllabusView]);

  const updateLearnQuery = (updates: { q?: string; level?: 'ALL' | 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED'; view?: 'modules' | 'grid' }) => {
    const nextParams = new URLSearchParams(searchParams);
    if (updates.q !== undefined) {
      if (updates.q.trim() === '' && updates.q === '') {
        nextParams.delete('q');
      } else {
        nextParams.set('q', updates.q);
      }
    }
    if (updates.level !== undefined) {
      if (updates.level === 'ALL') nextParams.delete('level');
      else nextParams.set('level', updates.level);
    }
    if (updates.view !== undefined) {
      if (updates.view === 'modules') nextParams.delete('view');
      else nextParams.set('view', updates.view);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const navigateWithFilters = (targetPath: string) => {
    const preserved = new URLSearchParams();
    if (query.trim()) preserved.set('q', query);
    if (difficulty !== 'ALL') preserved.set('level', difficulty);
    if (syllabusView !== 'modules') preserved.set('view', syllabusView);
    const qs = preserved.toString();
    navigate(qs ? `${targetPath}?${qs}` : targetPath);
  };

  // Syllabus Live Runner + IntelliJ Lab state
  const [showSyllabusRunner, setShowSyllabusRunner] = useState(true);
  const [runnerCode, setRunnerCode] = useState(RUNNER_PRESETS[0].code);
  const [runnerTitle, setRunnerTitle] = useState(RUNNER_PRESETS[0].title);
  const [runnerLanguage, setRunnerLanguage] = useState<'java' | 'sql' | 'tsx'>('java');
  const [runnerExpectedOutput, setRunnerExpectedOutput] = useState<string | undefined>(RUNNER_PRESETS[0].output);
  const [activePresetId, setActivePresetId] = useState<string>(RUNNER_PRESETS[0].id);
  const [openIntelliJInSyllabus, setOpenIntelliJInSyllabus] = useState(false);

  // Programming Assignments state
  const [assignmentCourse, setAssignmentCourse] = useState<CourseSlug | 'all'>('all');
  const [assignmentDifficulty, setAssignmentDifficulty] = useState<'ALL' | 'EASY' | 'MEDIUM' | 'HARD'>('ALL');
  const [assignmentQuery, setAssignmentQuery] = useState('');
  const [assignmentPage, setAssignmentPage] = useState(1);
  const [expandedSolutions, setExpandedSolutions] = useState<Record<string, boolean>>({});
  const [openPracticeIds, setOpenPracticeIds] = useState<Record<string, boolean>>({ 'assign-java-1': true });
  const [assignmentCustomCode, setAssignmentCustomCode] = useState<Record<string, string>>({});
  const [completedAssignments, setCompletedAssignments] = useState<string[]>(() => loadCompletedAssignments());
  const [submissionsByAssignmentId, setSubmissionsByAssignmentId] = useState<Record<string, AssignmentSubmission>>({});
  const [submitModalAssignmentId, setSubmitModalAssignmentId] = useState<string | null>(null);
  const [viewingSubmission, setViewingSubmission] = useState<AssignmentSubmission | null>(null);

  useEffect(() => {
    if (!user?.id) {
      setSubmissionsByAssignmentId({});
      return;
    }
    api
      .get<AssignmentSubmission[]>('/student/assignments/submissions')
      .then(({ data }) => {
        const list = ensureArray<AssignmentSubmission>(data);
        const map: Record<string, AssignmentSubmission> = {};
        for (const sub of list) {
          map[sub.assignmentId] = sub;
        }
        setSubmissionsByAssignmentId(map);
      })
      .catch(() => {});
  }, [user?.id]);

  // Classic Logic Programs state
  const [programCategory, setProgramCategory] = useState<'ALL' | LogicProgramItem['category']>('ALL');
  const [programQuery, setProgramQuery] = useState('');
  const [selectedProgramId, setSelectedProgramId] = useState<string>(LOGIC_PROGRAMS[0].id);

  // Pattern Programming Lab state
  const [patternCategory, setPatternCategory] = useState<'ALL' | PatternProgramItem['category']>('ALL');
  const [patternQuery, setPatternQuery] = useState('');
  const [selectedPatternId, setSelectedPatternId] = useState<string>(PATTERN_PROGRAMS[0].id);
  const [patternRows, setPatternRows] = useState<number>(5);

  const isMobile = useIsMobileViewport(1024);
  const [mobileRunnerOpen, setMobileRunnerOpen] = useState(false);
  const [mobileProgramOpen, setMobileProgramOpen] = useState(false);
  const [mobilePatternOpen, setMobilePatternOpen] = useState(false);
  const [mobileAssignmentModal, setMobileAssignmentModal] = useState<{
    id: string;
    mode: 'practice' | 'solution';
  } | null>(null);

  const completedSet = useMemo(() => new Set(user?.completedTopicIds ?? []), [user]);
  const completedAssignmentSet = useMemo(() => new Set(completedAssignments), [completedAssignments]);

  const proAccess = hasProAccess(user);
  const remainingFreeLessons = getRemainingFreeLessonCount();

  const [upgradeModal, setUpgradeModal] = useState<{
    open: boolean;
    title?: string;
    subtitle?: string;
    reason?: 'pro-chapter' | 'free-limit-reached' | 'pro-project' | 'pro-quiz';
    targetUrl?: string;
  }>({ open: false });

  const openUpgradePrompt = (opts: {
    title?: string;
    subtitle?: string;
    reason?: 'pro-chapter' | 'free-limit-reached' | 'pro-project' | 'pro-quiz';
    targetUrl?: string;
  }) => {
    setUpgradeModal({ open: true, ...opts });
  };

  const handleLockedTopicClick = (topic: TopicItem, reason: 'pro-chapter' | 'free-limit-reached') => {
    openUpgradePrompt({
      reason,
      targetUrl: `/learn/${topic.courseSlug}/${topic.slug}`,
      title:
        reason === 'free-limit-reached'
          ? 'Free Preview Finished — Continue with Pro'
          : `Unlock "${topic.title}" with Pro`,
      subtitle:
        reason === 'free-limit-reached'
          ? `You have viewed all ${FREE_LESSON_LIMIT} free preview lessons. Upgrade to JavaMastery Pro to unlock every chapter, code runner, and guided project.`
          : `"${topic.title}" (Chapter ${topic.chapterNumber}) is part of the Pro Full-Stack Pass. Start with our free preview chapters or upgrade anytime to unlock all ${ALL_TOPICS.length} chapters.`,
    });
  };

  const switchTab = (next: LearnTab) => {
    const nextParams = new URLSearchParams(searchParams);
    if (next === 'syllabus') {
      nextParams.delete('tab');
    } else {
      nextParams.set('tab', next);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const loadTopicIntoRunner = (topic: TopicItem, openIntelliJ = false) => {
    const access = canAccessTopic(topic, user);
    if (!access.allowed) {
      handleLockedTopicClick(topic, access.reason);
      return;
    }
    setActivePresetId(topic.id);
    setRunnerTitle(topic.title);
    setRunnerLanguage(topic.codeLanguage === 'sql' ? 'sql' : topic.codeLanguage === 'tsx' ? 'tsx' : 'java');
    setRunnerCode(topic.codeExample);
    setRunnerExpectedOutput(topic.expectedOutput);
    setOpenIntelliJInSyllabus(openIntelliJ);
    if (isMobile) {
      setMobileRunnerOpen(true);
      return;
    }
    setShowSyllabusRunner(true);
    window.requestAnimationFrame(() => {
      runnerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const loadPresetIntoRunner = (preset: (typeof RUNNER_PRESETS)[number]) => {
    setActivePresetId(preset.id);
    setRunnerTitle(preset.title);
    setRunnerLanguage(preset.language);
    setRunnerCode(preset.code);
    setRunnerExpectedOutput(preset.output);
    if (isMobile) {
      setMobileRunnerOpen(true);
      return;
    }
    setShowSyllabusRunner(true);
  };

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_TOPICS.filter((t) => {
      if (activeCourse !== 'all' && t.courseSlug !== activeCourse) return false;
      if (difficulty !== 'ALL' && t.difficulty !== difficulty) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.moduleTitle.toLowerCase().includes(q) ||
        t.beginnerExplanation.toLowerCase().includes(q) ||
        t.introduction.toLowerCase().includes(q)
      );
    });
  }, [activeCourse, difficulty, query]);

  // Group filtered topics cleanly by course + moduleTitle for the Syllabus Roadmap view
  const groupedModules = useMemo(() => {
    const groups: { key: string; courseTitle: string; moduleTitle: string; topics: TopicItem[] }[] = [];
    const indexMap = new Map<string, number>();

    for (const topic of filteredTopics) {
      const courseTitle = COURSES.find((c) => c.slug === topic.courseSlug)?.title ?? topic.courseSlug;
      const key = `${topic.courseSlug}::${topic.moduleTitle}`;
      const existingIdx = indexMap.get(key);
      if (existingIdx !== undefined) {
        groups[existingIdx].topics.push(topic);
      } else {
        indexMap.set(key, groups.length);
        groups.push({ key, courseTitle, moduleTitle: topic.moduleTitle, topics: [topic] });
      }
    }
    return groups;
  }, [filteredTopics]);

  const filteredAssignments = useMemo(() => {
    const effectiveFilter = activeCourse !== 'all' && assignmentCourse === 'all' ? activeCourse : assignmentCourse;
    const q = assignmentQuery.trim().toLowerCase();
    return PROGRAMMING_ASSIGNMENTS.filter((a) => {
      if (effectiveFilter !== 'all' && a.courseSlug !== effectiveFilter) return false;
      if (assignmentDifficulty !== 'ALL' && a.difficulty !== assignmentDifficulty) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.problemStatement.toLowerCase().includes(q) ||
        a.solutionExplanation.toLowerCase().includes(q)
      );
    });
  }, [activeCourse, assignmentCourse, assignmentDifficulty, assignmentQuery]);

  const ASSIGNMENTS_PER_PAGE = 10;
  const totalAssignmentPages = Math.max(1, Math.ceil(filteredAssignments.length / ASSIGNMENTS_PER_PAGE));
  const safeAssignmentPage = Math.min(assignmentPage, totalAssignmentPages);
  const paginatedAssignments = useMemo(() => {
    const start = (safeAssignmentPage - 1) * ASSIGNMENTS_PER_PAGE;
    return filteredAssignments.slice(start, start + ASSIGNMENTS_PER_PAGE);
  }, [filteredAssignments, safeAssignmentPage]);

  const assignmentIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    PROGRAMMING_ASSIGNMENTS.forEach((a, idx) => map.set(a.id, idx + 1));
    return map;
  }, []);

  useEffect(() => {
    setAssignmentPage(1);
  }, [activeCourse, assignmentCourse, assignmentDifficulty, assignmentQuery]);

  const FREE_ASSIGNMENT_IDS = useMemo(() => new Set(PROGRAMMING_ASSIGNMENTS.slice(0, 2).map((a) => a.id)), []);
  const FREE_PROGRAM_IDS = useMemo(() => new Set(LOGIC_PROGRAMS.slice(0, 2).map((p) => p.id)), []);
  const FREE_PATTERN_IDS = useMemo(() => new Set(PATTERN_PROGRAMS.slice(0, 2).map((p) => p.id)), []);

  const filteredPrograms = useMemo(() => {
    const q = programQuery.trim().toLowerCase();
    return LOGIC_PROGRAMS.filter((p) => {
      if (programCategory !== 'ALL' && p.category !== programCategory) return false;
      if (!q) return true;
      return p.title.toLowerCase().includes(q) || p.simpleSummary.toLowerCase().includes(q);
    });
  }, [programCategory, programQuery]);

  const rawActiveProgram =
    filteredPrograms.find((p) => p.id === selectedProgramId) ?? filteredPrograms[0] ?? LOGIC_PROGRAMS[0];
  const activeProgram =
    proAccess || FREE_PROGRAM_IDS.has(rawActiveProgram.id) ? rawActiveProgram : LOGIC_PROGRAMS[0];

  const filteredPatterns = useMemo(() => {
    const q = patternQuery.trim().toLowerCase();
    return PATTERN_PROGRAMS.filter((p) => {
      if (patternCategory !== 'ALL' && p.category !== patternCategory) return false;
      if (!q) return true;
      return p.title.toLowerCase().includes(q) || p.simpleRule.toLowerCase().includes(q);
    });
  }, [patternCategory, patternQuery]);

  const rawActivePattern =
    filteredPatterns.find((p) => p.id === selectedPatternId) ?? filteredPatterns[0] ?? PATTERN_PROGRAMS[0];
  const activePattern =
    proAccess || FREE_PATTERN_IDS.has(rawActivePattern.id) ? rawActivePattern : PATTERN_PROGRAMS[0];

  const activeProgramBundle = useMemo(
    () => getLogicProgramExplanation(activeProgram),
    [activeProgram]
  );

  const activeProgramDeepDive = useMemo(
    () => buildProgramDeepDive(activeProgram),
    [activeProgram]
  );

  const activePatternGuide = useMemo(
    () => buildPatternIterationGuide(activePattern, patternRows),
    [activePattern, patternRows]
  );

  const activePatternLines = useMemo(
    () => buildCompleteCodeLineNotes(activePattern.code, 'java', activePattern.title),
    [activePattern]
  );

  const toggleAssignmentDone = (id: string) => {
    setCompletedAssignments((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(ASSIGNMENTS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const toggleSolution = (id: string) => {
    setExpandedSolutions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const activeCourseInfo = COURSES.find((c) => c.slug === activeCourse);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-7">
        <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400 mb-2">
          Interactive Learning Academy · {ALL_TOPICS.length} Chapters · {PROGRAMMING_ASSIGNMENTS.length} Assignments ·{' '}
          {LOGIC_PROGRAMS.length + PATTERN_PROGRAMS.length} Coding Programs
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
          {activeTab === 'flow'
            ? 'Course Flowchart: Start to Placement'
            : activeTab === 'internship'
            ? '12-Week Industry Java Full Stack Internship'
            : activeTab === 'assignments'
            ? 'Hands-On Programming Assignments'
            : activeTab === 'programs'
            ? 'Essential Java Logic Programs'
            : activeTab === 'patterns'
            ? 'Pattern Programming Lab'
            : activeCourseInfo
            ? activeCourseInfo.title
            : 'Syllabus, Easy Notes & Live Java Runner'}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-3xl">
          {activeTab === 'flow'
            ? 'Interactive ANSI Flowchart mapping every step from Core Java Start through SQL, Spring Boot, React, Projects, the Quiz Gate, and Placement PDFs.'
            : activeTab === 'internship'
            ? 'Beginner-to-job-ready 10-phase roadmap covering Java, OOP, Collections, SQL, JDBC, Web, Spring Boot, JPA, DevOps tools, and Capstone delivery.'
            : activeTab === 'assignments'
            ? 'Write, run, and test real coding exercises across Core Java, Spring Boot, MySQL, and React JS—or export straight to IntelliJ IDEA.'
            : activeTab === 'programs'
            ? 'Run and experiment with Even/Odd, Fibonacci Series, Prime Check, Palindrome, Armstrong, and Sorting directly in your browser or IntelliJ IDEA.'
            : activeTab === 'patterns'
            ? 'Adjust the Rows slider to preview star pyramids, diamonds, hollow boxes, Floyd’s, and Pascal’s triangles—and run or export to IntelliJ IDEA.'
            : activeCourseInfo
            ? activeCourseInfo.description
            : 'Clear module-by-module syllabus, plain-English study notes, a built-in live code runner window, and one-click IntelliJ IDEA project downloads.'}
        </p>
      </div>

      {/* Primary Workspace Switcher */}
      <div className="flex flex-wrap items-center gap-2 mb-6 pb-4 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => switchTab('syllabus')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'syllabus'
              ? 'bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950'
              : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0F1624] dark:text-slate-200 dark:hover:border-slate-600'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          <span>Syllabus &amp; Easy Notes ({ALL_TOPICS.length})</span>
        </button>

        <button
          type="button"
          onClick={() => switchTab('flow')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'flow'
              ? 'bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950'
              : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0F1624] dark:text-slate-200 dark:hover:border-slate-600'
          }`}
        >
          <Workflow className="h-4 w-4" />
          <span>Course Flowchart</span>
        </button>

        <button
          type="button"
          onClick={() => switchTab('internship')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'internship'
              ? 'bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950'
              : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0F1624] dark:text-slate-200 dark:hover:border-slate-600'
          }`}
        >
          <Layers className="h-4 w-4" />
          <span>12-Week Internship (10 Phases)</span>
        </button>

        <button
          type="button"
          onClick={() => switchTab('assignments')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'assignments'
              ? 'bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950'
              : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0F1624] dark:text-slate-200 dark:hover:border-slate-600'
          }`}
        >
          <ListChecks className="h-4 w-4" />
          <span>Programming Assignments ({PROGRAMMING_ASSIGNMENTS.length})</span>
        </button>

        <button
          type="button"
          onClick={() => switchTab('programs')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'programs'
              ? 'bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950'
              : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0F1624] dark:text-slate-200 dark:hover:border-slate-600'
          }`}
        >
          <FileCode2 className="h-4 w-4" />
          <span>Logic Programs ({LOGIC_PROGRAMS.length})</span>
        </button>

        <button
          type="button"
          onClick={() => switchTab('patterns')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'patterns'
              ? 'bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950'
              : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:text-slate-900 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0F1624] dark:text-slate-200 dark:hover:border-slate-600'
          }`}
        >
          <Grid3X3 className="h-4 w-4" />
          <span>Pattern Programming ({PATTERN_PROGRAMS.length})</span>
        </button>
      </div>

      {/* Free Preview Status Strip */}
      {!proAccess && (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-sky-300 bg-sky-50 dark:border-sky-400/30 dark:bg-[#0F1624] px-4 py-3">
          <div className="flex items-start sm:items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200">
            <Crown className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5 sm:mt-0" />
            <span>
              <strong className="text-sky-800 dark:text-sky-300">Free Preview Mode:</strong> Explore Core Java Ch. 1–3 &amp; Track Ch. 1 free (
              <span className="font-mono text-sky-800 dark:text-sky-300 tabular-nums">
                {remainingFreeLessons} of {FREE_LESSON_LIMIT}
              </span>{' '}
              free chapters remaining).
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              openUpgradePrompt({
                reason: remainingFreeLessons === 0 ? 'free-limit-reached' : 'pro-chapter',
                targetUrl: `${location.pathname}${location.search}`,
              })
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Continue with Pro</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {activeTab === 'flow' && <CourseFlowDiagram embedded />}
      {activeTab === 'internship' && <InternshipRoadmapView />}

      {/* TAB 1: SYLLABUS & NOTES + LIVE RUNNER & INTELLIJ WORKSPACE */}
      {activeTab === 'syllabus' && (
        <>
          {/* Live Program Runner & IntelliJ IDEA Practice Window */}
          <div ref={runnerSectionRef} className="mb-8 rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Java Program Runner &amp; IntelliJ IDEA Window
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Write or edit Java code right here and click Run Program—or click <span className="text-cyan-700 dark:text-cyan-300 font-medium">Run Code</span> on any chapter below, or open in IntelliJ IDEA.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {RUNNER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => loadPresetIntoRunner(preset)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activePresetId === preset.id
                        ? 'bg-blue-600 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-[#07090E] dark:text-slate-300 dark:hover:border-slate-500'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    if (isMobile) {
                      setMobileRunnerOpen(true);
                    } else {
                      setShowSyllabusRunner((v) => !v);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {!isMobile && showSyllabusRunner ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  <span>{isMobile ? 'Pop Up Runner' : showSyllabusRunner ? 'Minimize' : 'Open Runner'}</span>
                </button>
              </div>
            </div>

            {!isMobile && showSyllabusRunner && (
              <CodePlaygroundWindow
                key={`${activePresetId}-${openIntelliJInSyllabus ? 'ij' : 'std'}`}
                initialCode={runnerCode}
                language={runnerLanguage}
                title={runnerTitle}
                expectedOutput={runnerExpectedOutput}
                defaultOpenIntelliJ={openIntelliJInSyllabus}
                layout="split"
              />
            )}
          </div>

          {/* Course Track Tabs */}
          <div className="flex flex-wrap items-center gap-2 mb-5">
            <button
              type="button"
              onClick={() => navigateWithFilters('/learn')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeCourse === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-slate-600'
              }`}
            >
              All Tracks ({ALL_TOPICS.length})
            </button>
            {COURSES.map((c) => (
              <button
                key={c.slug}
                type="button"
                onClick={() => navigateWithFilters(`/learn/${c.slug}`)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeCourse === c.slug
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {c.title} ({c.totalTopics})
              </button>
            ))}
          </div>

          {/* Search, Difficulty Filter & View Switcher */}
          <div className="space-y-3 mb-8">
            <div className="flex flex-col lg:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="learn-syllabus-search"
                  name="syllabusSearch"
                  aria-label="Search syllabus chapters"
                  type="text"
                  value={query}
                  onChange={(e) => updateLearnQuery({ q: e.target.value })}
                  placeholder="Search syllabus chapters, loops, Spring Boot, Joins, Hooks..."
                  className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder-slate-400 shadow-xs focus:border-cyan-500 focus:outline-none dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] dark:text-white dark:placeholder-slate-500 dark:focus:border-cyan-400"
                />
                {query.length > 0 && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      updateLearnQuery({ q: '' });
                      clearSavedLearnSearch();
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-1 overflow-x-auto">
                  {(['ALL', 'BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => updateLearnQuery({ level })}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        difficulty === level
                          ? 'bg-slate-900 text-white dark:bg-slate-800 dark:text-white'
                          : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      {level === 'ALL' ? 'All Levels' : level.charAt(0) + level.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-1">
                  <button
                    type="button"
                    onClick={() => updateLearnQuery({ view: 'modules' })}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      syllabusView === 'modules'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>Module Syllabus</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateLearnQuery({ view: 'grid' })}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      syllabusView === 'grid'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    <span>Chapter Cards</span>
                  </button>
                </div>
              </div>
            </div>

            {savedSearchCandidate && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-cyan-300 bg-cyan-50 dark:border-cyan-500/25 dark:bg-cyan-950/20 px-3.5 py-2 text-xs">
                <span className="text-slate-700 dark:text-slate-300">
                  Previous search saved: <strong className="text-cyan-800 dark:text-cyan-300">"{savedSearchCandidate.query}"</strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(savedSearchCandidate.url)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-cyan-100 border border-cyan-300 px-2.5 py-1 font-semibold text-cyan-800 hover:bg-cyan-200 dark:bg-cyan-500/20 dark:border-cyan-400/40 dark:text-cyan-200 dark:hover:bg-cyan-500/30 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Restore Previous Search</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDismissedRestore(true);
                      clearSavedLearnSearch();
                    }}
                    className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white px-1.5 py-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Syllabus Empty State */}
          {filteredTopics.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-10 text-center">
              <p className="text-base font-medium text-slate-900 dark:text-white">No chapters match your current filters.</p>
              <button
                type="button"
                onClick={() => {
                  updateLearnQuery({ q: '', level: 'ALL' });
                  clearSavedLearnSearch();
                }}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : syllabusView === 'modules' ? (
            <div className="space-y-6">
              {groupedModules.map((group) => (
                <section
                  key={group.key}
                  className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800/90 dark:bg-[#0B1120] overflow-hidden"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 dark:border-slate-800/80 dark:bg-[#0D1426] px-5 py-4">
                    <div>
                      <p className="text-xs font-semibold text-cyan-700 dark:text-cyan-400">{group.courseTitle}</p>
                      <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">{group.moduleTitle}</h2>
                    </div>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {group.topics.length} {group.topics.length === 1 ? 'Chapter' : 'Chapters'}
                    </span>
                  </div>

                  <div className="divide-y divide-slate-200 dark:divide-slate-800/70">
                    {group.topics.map((topic) => {
                      const done = completedSet.has(topic.id);
                      const access = canAccessTopic(topic, user);
                      const freeChapter = isFreePreviewTopic(topic);
                      return (
                        <div
                          key={topic.id}
                          className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors"
                        >
                          <Link
                            to={`/learn/${topic.courseSlug}/${topic.slug}`}
                            onClick={(e) => {
                              if (!access.allowed) {
                                e.preventDefault();
                                handleLockedTopicClick(topic, access.reason);
                              }
                            }}
                            className="group min-w-0 flex-1 space-y-1"
                          >
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                              <span className="font-mono text-cyan-700 dark:text-cyan-300 tabular-nums">
                                Ch. {String(topic.chapterNumber).padStart(2, '0')}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{topic.difficulty}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{topic.estimatedMinutes} min</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">+{topic.xpReward} XP</span>
                              {!proAccess && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  {access.allowed ? (
                                    <span className="font-medium text-lime-700 dark:text-lime-300">Free Preview</span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-300">
                                      <Lock className="h-3 w-3" />
                                      {freeChapter ? 'Free Limit Reached · Pro' : 'Pro'}
                                    </span>
                                  )}
                                </>
                              )}
                              {done && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Completed
                                  </span>
                                </>
                              )}
                            </div>
                            <h3 className="font-display text-base font-semibold text-slate-900 group-hover:text-cyan-700 dark:text-white dark:group-hover:text-cyan-300 transition-colors">
                              {topic.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                              {topic.introduction}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                              <span className="text-cyan-700 dark:text-cyan-400 font-medium">Key Idea: </span>
                              {topic.beginnerExplanation}
                            </p>
                          </Link>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => loadTopicIntoRunner(topic, false)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-lime-400 bg-lime-50 px-3 py-1.5 text-xs font-semibold text-lime-800 hover:bg-lime-100 dark:border-lime-400/40 dark:bg-lime-400/10 dark:text-lime-300 dark:hover:bg-lime-400/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {access.allowed ? (
                                <Play className="h-3 w-3 fill-current" />
                              ) : (
                                <Lock className="h-3 w-3" />
                              )}
                              <span>Run Code</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => loadTopicIntoRunner(topic, true)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-cyan-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-[#07090E] dark:text-cyan-300 dark:hover:border-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Laptop className="h-3.5 w-3.5" />
                              <span>IntelliJ</span>
                            </button>

                            <Link
                              to={`/learn/${topic.courseSlug}/${topic.slug}`}
                              onClick={(e) => {
                                if (!access.allowed) {
                                  e.preventDefault();
                                  handleLockedTopicClick(topic, access.reason);
                                }
                              }}
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                                access.allowed
                                  ? 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-500 hover:text-slate-900 dark:border-slate-800 dark:bg-[#080C18] dark:text-slate-200 dark:hover:border-blue-500/50 dark:hover:text-white'
                                  : 'border-amber-300 bg-amber-50 text-amber-800 hover:border-amber-400 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-200 dark:hover:border-amber-400'
                              }`}
                            >
                              {access.allowed ? (
                                <>
                                  <span>Detailed Notes</span>
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </>
                              ) : (
                                <>
                                  <Lock className="h-3.5 w-3.5" />
                                  <span>Unlock Pro</span>
                                </>
                              )}
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredTopics.map((topic) => {
                const done = completedSet.has(topic.id);
                const access = canAccessTopic(topic, user);
                return (
                  <div
                    key={topic.id}
                    className="rounded-xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800/90 dark:bg-[#0B1120] p-5 hover:border-blue-500/50 transition-colors flex flex-col justify-between"
                  >
                    <Link
                      to={`/learn/${topic.courseSlug}/${topic.slug}`}
                      onClick={(e) => {
                        if (!access.allowed) {
                          e.preventDefault();
                          handleLockedTopicClick(topic, access.reason);
                        }
                      }}
                      className="group block"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                        <span className="truncate">
                          Ch. {topic.chapterNumber} · {topic.moduleTitle}
                        </span>
                        {done ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium shrink-0">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Done
                          </span>
                        ) : !proAccess && !access.allowed ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300 font-medium shrink-0">
                            <Lock className="h-3 w-3" />
                            Pro
                          </span>
                        ) : !proAccess ? (
                          <span className="text-lime-700 dark:text-lime-300 font-medium shrink-0">Free</span>
                        ) : null}
                      </div>
                      <h2 className="font-display text-lg font-semibold text-slate-900 group-hover:text-cyan-700 dark:text-white dark:group-hover:text-cyan-300 transition-colors">
                        {topic.title}
                      </h2>
                      <p className="mt-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                        {topic.introduction}
                      </p>
                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {topic.beginnerExplanation}
                      </p>
                    </Link>

                    <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="tabular-nums truncate">
                        {topic.difficulty} · +{topic.xpReward} XP
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => loadTopicIntoRunner(topic, false)}
                          className="inline-flex items-center gap-1 text-lime-700 hover:text-lime-600 dark:text-lime-300 dark:hover:text-lime-200 font-semibold cursor-pointer"
                        >
                          {access.allowed ? (
                            <Play className="h-3 w-3 fill-current" />
                          ) : (
                            <Lock className="h-3 w-3" />
                          )}
                          <span>Run</span>
                        </button>
                        <Link
                          to={`/learn/${topic.courseSlug}/${topic.slug}`}
                          onClick={(e) => {
                            if (!access.allowed) {
                              e.preventDefault();
                              handleLockedTopicClick(topic, access.reason);
                            }
                          }}
                          className={`inline-flex items-center gap-1 font-semibold ${
                            access.allowed
                              ? 'text-cyan-700 hover:text-cyan-600 dark:text-cyan-400 dark:hover:text-cyan-300'
                              : 'text-amber-700 hover:text-amber-600 dark:text-amber-300 dark:hover:text-amber-200'
                          }`}
                        >
                          <span>{access.allowed ? 'Detailed Notes' : 'Unlock Pro'}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 2: PROGRAMMING ASSIGNMENTS */}
      {activeTab === 'assignments' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAssignmentCourse('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    assignmentCourse === 'all'
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#07090E] dark:text-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  All Courses ({PROGRAMMING_ASSIGNMENTS.length})
                </button>
                {COURSES.map((c) => {
                  const count = PROGRAMMING_ASSIGNMENTS.filter((a) => a.courseSlug === c.slug).length;
                  return (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => setAssignmentCourse(c.slug)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        assignmentCourse === c.slug
                          ? 'bg-blue-600 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#07090E] dark:text-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      {c.title} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums shrink-0">
                <span className="text-emerald-700 dark:text-emerald-400">
                  Completed: {completedAssignmentSet.size} / {PROGRAMMING_ASSIGNMENTS.length}
                </span>
                {Object.keys(submissionsByAssignmentId).length > 0 && (
                  <span className="text-sky-700 dark:text-sky-300">
                    Submitted: {Object.keys(submissionsByAssignmentId).length} · Approved:{' '}
                    {Object.values(submissionsByAssignmentId).filter((s) => s.status === 'APPROVED').length}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col md:flex-row gap-3 pt-2 border-t border-slate-200 dark:border-slate-800/80">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  aria-label="Search programming assignments"
                  value={assignmentQuery}
                  onChange={(e) => setAssignmentQuery(e.target.value)}
                  placeholder="Search assignments (Two-Sum, Matrix, OOP, SQL, Spring, React)..."
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 pl-9 pr-9 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-800 dark:bg-[#07090E] dark:text-white dark:placeholder-slate-500 dark:focus:border-sky-400"
                />
                {assignmentQuery.length > 0 && (
                  <button
                    type="button"
                    aria-label="Clear assignment search"
                    onClick={() => setAssignmentQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E] p-1 shrink-0 overflow-x-auto">
                {(['ALL', 'EASY', 'MEDIUM', 'HARD'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setAssignmentDifficulty(lvl)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      assignmentDifficulty === lvl
                        ? 'bg-slate-900 text-white dark:bg-slate-800 dark:text-white'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {lvl === 'ALL' ? 'All Difficulty' : lvl.charAt(0) + lvl.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredAssignments.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-8 text-center">
              <p className="text-sm font-medium text-slate-900 dark:text-white">No assignments match your current filter.</p>
              <button
                type="button"
                onClick={() => {
                  setAssignmentCourse('all');
                  setAssignmentDifficulty('ALL');
                  setAssignmentQuery('');
                }}
                className="mt-3 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300 cursor-pointer"
              >
                Reset Assignment Filters
              </button>
            </div>
          ) : null}

          {filteredAssignments.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800/80 dark:bg-[#0B1120] px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-mono tabular-nums">
                Showing {(safeAssignmentPage - 1) * ASSIGNMENTS_PER_PAGE + 1}–
                {Math.min(safeAssignmentPage * ASSIGNMENTS_PER_PAGE, filteredAssignments.length)} of{' '}
                {filteredAssignments.length} Assignments
              </span>
              {totalAssignmentPages > 1 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safeAssignmentPage <= 1}
                    onClick={() => setAssignmentPage((p) => Math.max(1, p - 1))}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#07090E] dark:text-slate-300 dark:hover:border-slate-600 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Prev
                  </button>
                  {Array.from({ length: totalAssignmentPages }, (_, idx) => idx + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setAssignmentPage(pageNum)}
                      className={`rounded-md px-2.5 py-1 text-xs font-mono font-semibold tabular-nums whitespace-nowrap shrink-0 cursor-pointer ${
                        pageNum === safeAssignmentPage
                          ? 'bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950'
                          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#07090E] dark:text-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={safeAssignmentPage >= totalAssignmentPages}
                    onClick={() => setAssignmentPage((p) => Math.min(totalAssignmentPages, p + 1))}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#07090E] dark:text-slate-300 dark:hover:border-slate-600 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="space-y-5">
            {paginatedAssignments.map((assignment) => {
              const done = completedAssignmentSet.has(assignment.id);
              const assignmentLocked = !proAccess && !FREE_ASSIGNMENT_IDS.has(assignment.id);
              const showSolution = !assignmentLocked && !!expandedSolutions[assignment.id];
              const showPractice = !assignmentLocked && !!openPracticeIds[assignment.id];
              const courseLabel =
                COURSES.find((c) => c.slug === assignment.courseSlug)?.title ?? assignment.courseSlug;
              const runnerInitial = assignmentCustomCode[assignment.id] ?? buildAssignmentStarter(assignment);
              const assignmentNum = assignmentIndexMap.get(assignment.id) ?? 1;
              const submission = submissionsByAssignmentId[assignment.id] ?? null;

              return (
                <article
                  key={assignment.id}
                  className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-5 sm:p-6 space-y-5"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                        <span className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                          #{String(assignmentNum).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-cyan-700 dark:text-cyan-400 font-semibold">{courseLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{assignment.difficulty}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{assignment.estimatedMinutes} min practice</span>
                        {!proAccess && (
                          <>
                            <span aria-hidden="true">·</span>
                            {assignmentLocked ? (
                              <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-300">
                                <Lock className="h-3 w-3" />
                                Pro Assignment
                              </span>
                            ) : (
                              <span className="font-medium text-lime-700 dark:text-lime-300">Free Preview</span>
                            )}
                          </>
                        )}
                        {submission && (
                          <>
                            <span aria-hidden="true">·</span>
                            {submission.status === 'APPROVED' ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Approved{submission.gradeLabel ? ` (${submission.gradeLabel})` : ''}
                              </span>
                            ) : submission.status === 'NEEDS_RESUBMISSION' ? (
                              <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-300">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                Resubmission Requested (Attempt #{submission.attemptNumber})
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-semibold text-sky-700 dark:text-sky-300">
                                <Clock className="h-3.5 w-3.5" />
                                Submitted · Attempt #{submission.attemptNumber} ({submission.files.length} files)
                              </span>
                            )}
                          </>
                        )}
                      </div>
                      <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">{assignment.title}</h2>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{assignment.problemStatement}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleAssignmentDone(assignment.id)}
                      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        done
                          ? 'border border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'border border-slate-300 bg-slate-50 text-slate-800 hover:border-lime-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:border-lime-400'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{done ? 'Solved' : 'Mark Completed'}</span>
                    </button>
                  </div>

                  {submission && submission.facultyFeedback && (
                    <div
                      className={`rounded-xl border px-4 py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        submission.status === 'NEEDS_RESUBMISSION'
                          ? 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-100'
                          : 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-500/40 dark:bg-emerald-950/25 dark:text-emerald-100'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold">
                          Faculty Review ({submission.reviewedByName ?? 'Faculty'})
                        </p>
                        <p className="leading-relaxed">{submission.facultyFeedback}</p>
                      </div>
                      {submission.status === 'NEEDS_RESUBMISSION' && (
                        <button
                          type="button"
                          onClick={() => setSubmitModalAssignmentId(assignment.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-500 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Resubmit Assignment</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Input / Output + Steps */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] p-4 space-y-3">
                      <div>
                        <p className="text-xs font-semibold text-cyan-700 dark:text-cyan-400 mb-1">Sample Input</p>
                        <pre className="font-mono text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap">{assignment.sampleInput}</pre>
                      </div>
                      <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                        <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">Expected Output</p>
                        <pre className="font-mono text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                          {assignment.expectedOutput}
                        </pre>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] p-4">
                      <p className="text-xs font-semibold text-lime-700 dark:text-lime-400 mb-2">Step-by-Step Hint Plan</p>
                      <ol className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 list-decimal pl-4">
                        {assignment.stepByStepPlan.map((step, i) => (
                          <li key={i} className="leading-relaxed">
                            {step}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  {/* Practice Runner + Solution Toggle + File/Folder Submission */}
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        if (assignmentLocked) {
                          openUpgradePrompt({
                            reason: 'pro-chapter',
                            title: `Unlock Assignment: ${assignment.title}`,
                            subtitle:
                              'The first 2 programming assignments are included in the Free Preview. Upgrade to JavaMastery Pro for all interactive coding assignments, verified solutions, and Deep Dive traces.',
                            targetUrl: '/learn?tab=assignments',
                          });
                          return;
                        }
                        if (isMobile) {
                          setMobileAssignmentModal({ id: assignment.id, mode: 'practice' });
                          return;
                        }
                        setOpenPracticeIds((prev) => ({ ...prev, [assignment.id]: !prev[assignment.id] }));
                      }}
                      className="inline-flex items-center gap-2 rounded-lg bg-lime-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-lime-400 dark:bg-lime-400 dark:hover:bg-lime-300 transition-colors cursor-pointer"
                    >
                      {assignmentLocked ? <Lock className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                      <span>
                        {assignmentLocked
                          ? 'Unlock Runner with Pro'
                          : !isMobile && showPractice
                            ? 'Hide Code Runner Window'
                            : 'Write & Run in Code Window'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (assignmentLocked) {
                          openUpgradePrompt({
                            reason: 'pro-chapter',
                            title: `Unlock Solution: ${assignment.title}`,
                            subtitle:
                              'The first 2 programming assignments are included in the Free Preview. Upgrade to JavaMastery Pro to unlock all verified solutions and line-by-line explanations.',
                            targetUrl: '/learn?tab=assignments',
                          });
                          return;
                        }
                        if (isMobile) {
                          setMobileAssignmentModal({ id: assignment.id, mode: 'solution' });
                          return;
                        }
                        toggleSolution(assignment.id);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-50 border border-blue-300 px-4 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-600/20 dark:border-blue-500/30 dark:text-cyan-300 dark:hover:bg-blue-600/30 transition-colors cursor-pointer"
                    >
                      {assignmentLocked ? (
                        <Lock className="h-3.5 w-3.5" />
                      ) : !isMobile && showSolution ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                      <span>
                        {assignmentLocked
                          ? 'Unlock Solution with Pro'
                          : !isMobile && showSolution
                            ? 'Hide Verified Solution'
                            : 'View Verified Solution & Explanation'}
                      </span>
                    </button>

                    {!isMobile && showPractice && (
                      <button
                        type="button"
                        onClick={() =>
                          setAssignmentCustomCode((prev) => ({
                            ...prev,
                            [assignment.id]: assignment.solutionCode,
                          }))
                        }
                        className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-cyan-500 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-cyan-400 dark:hover:text-white cursor-pointer"
                      >
                        Load Solution into Runner
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        if (!user) {
                          notify('Please sign in or use Demo Student to submit assignment files or folders.', 'info');
                          navigate('/auth');
                          return;
                        }
                        if (assignmentLocked) {
                          openUpgradePrompt({
                            reason: 'pro-chapter',
                            title: `Unlock Submission: ${assignment.title}`,
                            subtitle:
                              'Upgrade to JavaMastery Pro to submit solutions for all 28 assignments for faculty review and certificates.',
                            targetUrl: '/learn?tab=assignments',
                          });
                          return;
                        }
                        setSubmitModalAssignmentId(assignment.id);
                      }}
                      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        submission?.status === 'NEEDS_RESUBMISSION'
                          ? 'bg-amber-600 text-white hover:bg-amber-500'
                          : 'border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/60'
                      }`}
                    >
                      {submission?.status === 'NEEDS_RESUBMISSION' ? (
                        <RotateCcw className="h-3.5 w-3.5" />
                      ) : (
                        <FolderUp className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {submission?.status === 'NEEDS_RESUBMISSION'
                          ? 'Resubmit Files / Folder'
                          : submission
                            ? 'Resubmit / Update Files'
                            : 'Submit Files / Folder'}
                      </span>
                    </button>

                    {submission && (
                      <button
                        type="button"
                        onClick={() => setViewingSubmission(submission)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-[#1463F3] hover:text-[#1463F3] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-sky-400 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View Submitted ({submission.files.length})</span>
                      </button>
                    )}
                  </div>

                  {!isMobile && showPractice && (
                    <CodePlaygroundWindow
                      key={`${assignment.id}-${assignmentCustomCode[assignment.id] ? 'loaded' : 'starter'}`}
                      initialCode={runnerInitial}
                      language={assignment.codeLanguage}
                      title={assignment.title}
                      expectedOutput={assignment.expectedOutput}
                      layout="split"
                    />
                  )}

                  {!isMobile && showSolution && (() => {
                    const solExpl = getAssignmentExplanation(assignment);
                    const solDeepDive = buildAssignmentDeepDive(assignment);
                    return (
                      <div className="space-y-4">
                        <CodeBlock
                          code={assignment.solutionCode}
                          language={assignment.codeLanguage}
                          title={`${assignment.title} — Reference Solution`}
                        />
                        <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] p-4 space-y-2">
                          <h3 className="text-xs font-semibold text-lime-700 dark:text-lime-400">
                            How This Solution Logic Works
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                            {assignment.solutionExplanation}
                          </p>
                        </div>

                        <DeepDivePanel
                          report={solDeepDive}
                          title={`Deep Dive: Iterations, Variable States & Logic Flow (${assignment.title})`}
                          compact
                          defaultOpenSteps={6}
                        />

                        <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] overflow-hidden">
                          <div className="border-b border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-[#0B1222] px-4 py-2.5 flex items-center justify-between">
                            <h3 className="text-xs font-semibold text-cyan-700 dark:text-cyan-400">
                              Line-by-Line Solution Walkthrough ({solExpl.lineByLine.length} lines)
                            </h3>
                          </div>
                          <div className="divide-y divide-slate-200 dark:divide-slate-800/70">
                            {solExpl.lineByLine.map((ln, idx) => (
                              <div key={idx} className="p-3.5 space-y-1">
                                <code className="block font-mono text-xs text-cyan-700 dark:text-cyan-300 break-words">
                                  {idx + 1}. {ln.line}
                                </code>
                                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{ln.meaning}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </article>
              );
            })}
          </div>

          {totalAssignmentPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800/80 dark:bg-[#0B1120] px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-mono tabular-nums">
                Page {safeAssignmentPage} of {totalAssignmentPages} · {filteredAssignments.length} Assignments
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={safeAssignmentPage <= 1}
                  onClick={() => {
                    setAssignmentPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#07090E] dark:text-slate-300 dark:hover:border-slate-600 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Prev
                </button>
                {Array.from({ length: totalAssignmentPages }, (_, idx) => idx + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => {
                      setAssignmentPage(pageNum);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`rounded-md px-2.5 py-1 text-xs font-mono font-semibold tabular-nums whitespace-nowrap shrink-0 cursor-pointer ${
                      pageNum === safeAssignmentPage
                        ? 'bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#07090E] dark:text-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    {pageNum}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={safeAssignmentPage >= totalAssignmentPages}
                  onClick={() => {
                    setAssignmentPage((p) => Math.min(totalAssignmentPages, p + 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#07090E] dark:text-slate-300 dark:hover:border-slate-600 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: CLASSIC LOGIC PROGRAMS (EVEN/ODD, FIBONACCI, PRIME, ETC.) */}
      {activeTab === 'programs' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            {(['ALL', 'Number Logic', 'Series & Math', 'Array & Search', 'String Logic'] as const).map((cat) => {
              const count = cat === 'ALL' ? LOGIC_PROGRAMS.length : LOGIC_PROGRAMS.filter((p) => p.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setProgramCategory(cat);
                    const first = cat === 'ALL' ? LOGIC_PROGRAMS[0] : LOGIC_PROGRAMS.find((p) => p.category === cat);
                    if (first) setSelectedProgramId(first.id);
                  }}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    programCategory === cat
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {cat === 'ALL' ? `All Programs (${count})` : `${cat} (${count})`}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Program Selector Rail */}
            <aside className="w-full lg:w-80 shrink-0">
              <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-3 space-y-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    aria-label="Filter logic programs"
                    value={programQuery}
                    onChange={(e) => setProgramQuery(e.target.value)}
                    placeholder="Filter logic programs..."
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 pl-8 pr-8 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-800 dark:bg-[#07090E] dark:text-white dark:placeholder-slate-500 dark:focus:border-sky-400"
                  />
                  {programQuery.length > 0 && (
                    <button
                      type="button"
                      aria-label="Clear logic program filter"
                      onClick={() => setProgramQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-1 lg:max-h-[680px] lg:overflow-y-auto pr-1">
                  {filteredPrograms.length === 0 ? (
                    <p className="px-2 py-4 text-xs text-slate-500 dark:text-slate-400 text-center">No matching logic programs.</p>
                  ) : (
                    filteredPrograms.map((prog, index) => {
                      const selected = prog.id === activeProgram.id;
                      const progLocked = !proAccess && !FREE_PROGRAM_IDS.has(prog.id);
                      return (
                        <button
                          key={prog.id}
                          type="button"
                          onClick={() => {
                            if (progLocked) {
                              openUpgradePrompt({
                                reason: 'pro-chapter',
                                title: `Unlock Logic Program: ${prog.title}`,
                                subtitle:
                                  'The first 2 logic programs are included in the Free Preview. Upgrade to JavaMastery Pro to unlock all algorithms, dry-run traces, and live runner templates.',
                                targetUrl: '/learn?tab=programs',
                              });
                              return;
                            }
                            setSelectedProgramId(prog.id);
                            if (isMobile) {
                              setMobileProgramOpen(true);
                            }
                          }}
                          className={`w-full text-left rounded-lg px-3 py-2.5 transition-colors cursor-pointer ${
                            selected
                              ? 'bg-blue-50 border border-blue-300 text-blue-900 dark:bg-blue-600/20 dark:border-blue-500/40 dark:text-white'
                              : 'text-slate-700 hover:bg-slate-100 border border-transparent dark:text-slate-300 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span>
                              {String(index + 1).padStart(2, '0')} · {prog.category}
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono text-cyan-700 dark:text-cyan-400">
                              {progLocked && <Lock className="h-3 w-3 text-amber-600 dark:text-amber-400" />}
                              {prog.difficulty}
                            </span>
                          </div>
                          <p className="mt-0.5 text-sm font-semibold truncate">{prog.title}</p>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </aside>

            {/* Active Program Study & Interactive Runner Panel */}
            <section className="flex-1 min-w-0 space-y-5 rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-5 sm:p-6">
              <div>
                <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400 mb-1">
                  {activeProgram.category} · {activeProgram.difficulty}
                </p>
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{activeProgram.title}</h2>
                <p className="mt-2 text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed">
                  {activeProgram.simpleSummary}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] p-4 space-y-3">
                  <div>
                    <h3 className="text-xs font-semibold text-lime-700 dark:text-lime-400 mb-2">How the Logic Works</h3>
                    <ol className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 list-decimal pl-4">
                      {activeProgram.howItWorks.map((step, i) => (
                        <li key={i} className="leading-relaxed">
                          {step}
                        </li>
                      ))}
                    </ol>
                  </div>
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
                    <p className="text-xs font-semibold text-cyan-700 dark:text-cyan-400">Time &amp; Space Complexity</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{activeProgramBundle.complexityNote}</p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] p-4 space-y-3">
                  <div>
                    <h3 className="text-xs font-semibold text-cyan-700 dark:text-cyan-400 mb-1.5">How the Loop Progresses</h3>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {activeProgramBundle.loopNotes}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
                    <h4 className="text-xs font-semibold text-amber-700 dark:text-amber-300">When &amp; Why the Loop Stops</h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {activeProgramBundle.exitConditionNote}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                    <h4 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1">Quick Dry-Run Trace</h4>
                    <p className="font-mono text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                      {activeProgram.dryRun}
                    </p>
                  </div>
                </div>
              </div>

              <DeepDivePanel
                report={activeProgramDeepDive}
                title={`Deep Dive: Every Iteration, Variable State & Logic Flow (${activeProgram.title})`}
              />

              <CodePlaygroundWindow
                key={activeProgram.id}
                initialCode={activeProgram.code}
                language="java"
                title={activeProgram.title}
                expectedOutput={activeProgram.output}
                layout="stacked"
              />

              <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] overflow-hidden">
                <div className="border-b border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-[#0B1222] px-4 py-3 flex items-center justify-between">
                  <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                    Complete Line-by-Line Program Explanation ({activeProgramBundle.lineByLine.length} lines)
                  </h3>
                  <span className="text-[11px] font-mono text-cyan-700 dark:text-cyan-400">{activeProgram.title}</span>
                </div>
                <div className="divide-y divide-slate-200 dark:divide-slate-800/70">
                  {activeProgramBundle.lineByLine.map((item, idx) => (
                    <div key={idx} className="p-3.5 sm:p-4 space-y-1">
                      <code className="block font-mono text-xs text-cyan-700 dark:text-cyan-300 break-words">
                        {String(idx + 1).padStart(2, '0')}. {item.line}
                      </code>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{item.meaning}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 4: PATTERN PROGRAMMING LAB */}
      {activeTab === 'patterns' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            {(['ALL', 'Star Patterns', 'Number Patterns', 'Alphabet & Symmetrical'] as const).map((cat) => {
              const count = cat === 'ALL' ? PATTERN_PROGRAMS.length : PATTERN_PROGRAMS.filter((p) => p.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setPatternCategory(cat);
                    const first = cat === 'ALL' ? PATTERN_PROGRAMS[0] : PATTERN_PROGRAMS.find((p) => p.category === cat);
                    if (first) setSelectedPatternId(first.id);
                  }}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    patternCategory === cat
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {cat === 'ALL' ? `All Patterns (${count})` : `${cat} (${count})`}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Pattern List */}
            <aside className="w-full lg:w-80 shrink-0">
              <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-3 space-y-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    aria-label="Filter pattern programs"
                    value={patternQuery}
                    onChange={(e) => setPatternQuery(e.target.value)}
                    placeholder="Filter pattern programs..."
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 pl-8 pr-8 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-800 dark:bg-[#07090E] dark:text-white dark:placeholder-slate-500 dark:focus:border-sky-400"
                  />
                  {patternQuery.length > 0 && (
                    <button
                      type="button"
                      aria-label="Clear pattern program filter"
                      onClick={() => setPatternQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-1 lg:max-h-[680px] lg:overflow-y-auto pr-1">
                  {filteredPatterns.length === 0 ? (
                    <p className="px-2 py-4 text-xs text-slate-500 dark:text-slate-400 text-center">No matching patterns.</p>
                  ) : (
                    filteredPatterns.map((pat, index) => {
                      const selected = pat.id === activePattern.id;
                      const patLocked = !proAccess && !FREE_PATTERN_IDS.has(pat.id);
                      return (
                        <button
                          key={pat.id}
                          type="button"
                          onClick={() => {
                            if (patLocked) {
                              openUpgradePrompt({
                                reason: 'pro-chapter',
                                title: `Unlock Pattern Lab: ${pat.title}`,
                                subtitle:
                                  'The first 2 pattern labs are included in the Free Preview. Upgrade to JavaMastery Pro to unlock all nested-loop patterns and iteration tables.',
                                targetUrl: '/learn?tab=patterns',
                              });
                              return;
                            }
                            setSelectedPatternId(pat.id);
                            if (isMobile) {
                              setMobilePatternOpen(true);
                            }
                          }}
                          className={`w-full text-left rounded-lg px-3 py-2.5 transition-colors cursor-pointer ${
                            selected
                              ? 'bg-blue-50 border border-blue-300 text-blue-900 dark:bg-blue-600/20 dark:border-blue-500/40 dark:text-white'
                              : 'text-slate-700 hover:bg-slate-100 border border-transparent dark:text-slate-300 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                            <span>
                              {String(index + 1).padStart(2, '0')} · {pat.category}
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono text-cyan-700 dark:text-cyan-400">
                              {patLocked && <Lock className="h-3 w-3 text-amber-600 dark:text-amber-400" />}
                              {pat.difficulty}
                            </span>
                          </div>
                          <p className="mt-0.5 text-sm font-semibold truncate">{pat.title}</p>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </aside>

            {/* Interactive Pattern Lab */}
            <section className="flex-1 min-w-0 space-y-5 rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400 mb-1">
                    {activePattern.category} · {activePattern.difficulty}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{activePattern.title}</h2>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{activePattern.simpleRule}</p>
                </div>

                {/* Live Rows Control */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] px-4 py-3 shrink-0 min-w-[200px]">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="pattern-rows-slider" className="font-semibold text-slate-800 dark:text-slate-200">
                      Rows (N)
                    </label>
                    <span className="font-mono font-bold text-lime-700 dark:text-lime-400 tabular-nums">{patternRows} rows</span>
                  </div>
                  <input
                    id="pattern-rows-slider"
                    type="range"
                    min={3}
                    max={8}
                    value={patternRows}
                    onChange={(e) => setPatternRows(Number(e.target.value))}
                    className="w-full accent-lime-600 dark:accent-lime-400 cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] p-5">
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-3">
                    Visual Shape Preview (n = {patternRows})
                  </p>
                  <pre className="font-mono text-sm sm:text-base leading-6 text-cyan-700 dark:text-cyan-300 whitespace-pre overflow-x-auto">
                    {activePattern.generatePreview(patternRows)}
                  </pre>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] p-4 space-y-3">
                  <div>
                    <h3 className="text-xs font-semibold text-lime-700 dark:text-lime-400 mb-2">Nested Loop Formula &amp; Rules</h3>
                    <ol className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 list-decimal pl-4">
                      {activePattern.loopBreakdown.map((step, i) => (
                        <li key={i} className="leading-relaxed">
                          {step}
                        </li>
                      ))}
                    </ol>
                  </div>
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1 text-xs">
                    <p className="text-cyan-700 dark:text-cyan-300 font-semibold">How Outer &amp; Inner Loops Cooperate</p>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{activePatternGuide.formulaSummary}</p>
                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed">{activePatternGuide.outerLoopRule}</p>
                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed">{activePatternGuide.innerLoopRule}</p>
                  </div>
                </div>
              </div>

              {/* Dynamic Row-by-Row Deep Dive Iteration Table Synced to Slider */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] overflow-hidden">
                <div className="border-b border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-[#0B1222] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                    Deep Dive: Nested Loop Iterations, Variable States &amp; Formula (Synced to n = {patternRows})
                  </h3>
                  <span className="text-[11px] font-mono text-lime-700 dark:text-lime-400 tabular-nums">
                    {activePatternGuide.rows.length} outer iterations
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] text-slate-500 bg-slate-100 dark:border-slate-800/80 dark:text-slate-400 dark:bg-[#070B14]">
                        <th className="py-2 px-3 font-medium whitespace-nowrap">Pass</th>
                        <th className="py-2 px-3 font-medium whitespace-nowrap">Outer Variable</th>
                        <th className="py-2 px-3 font-medium">Spaces / Pre-Step</th>
                        <th className="py-2 px-3 font-medium">Inner Loop Action</th>
                        <th className="py-2 px-3 font-medium">Row Output</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                      {activePatternGuide.rows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-100/70 dark:hover:bg-white/[0.02]">
                          <td className="py-2 px-3 font-mono text-xs text-cyan-700 dark:text-cyan-300 whitespace-nowrap tabular-nums">
                            {row.rowLabel}
                          </td>
                          <td className="py-2 px-3 font-mono text-xs text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            {row.outerVar}
                          </td>
                          <td className="py-2 px-3 text-xs text-slate-600 dark:text-slate-300">{row.spacesNote}</td>
                          <td className="py-2 px-3 text-xs text-slate-600 dark:text-slate-300">{row.innerNote}</td>
                          <td className="py-2 px-3 font-mono text-xs text-emerald-700 dark:text-emerald-300 whitespace-pre">
                            {row.outputPreview}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <CodePlaygroundWindow
                key={activePattern.id}
                initialCode={activePattern.code}
                language="java"
                title={activePattern.title}
                expectedOutput={activePattern.generatePreview(5)}
                layout="stacked"
              />

              <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] overflow-hidden">
                <div className="border-b border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-[#0B1222] px-4 py-3">
                  <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                    Complete Line-by-Line Pattern Code Walkthrough ({activePatternLines.length} lines)
                  </h3>
                </div>
                <div className="divide-y divide-slate-200 dark:divide-slate-800/70">
                  {activePatternLines.map((item, idx) => (
                    <div key={idx} className="p-3.5 space-y-1">
                      <code className="block font-mono text-xs text-cyan-700 dark:text-cyan-300 break-words">
                        {String(idx + 1).padStart(2, '0')}. {item.line}
                      </code>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{item.meaning}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}
      <MobileSheetModal
        open={mobileRunnerOpen && activeTab === 'syllabus'}
        onClose={() => setMobileRunnerOpen(false)}
        badge={openIntelliJInSyllabus ? 'IntelliJ IDEA Practice' : 'Live Java Runner'}
        title={runnerTitle}
        subtitle="Edit and run code directly or export to IntelliJ IDEA."
      >
        <CodePlaygroundWindow
          key={`mob-syl-${activePresetId}-${openIntelliJInSyllabus ? 'ij' : 'std'}`}
          initialCode={runnerCode}
          language={runnerLanguage}
          title={runnerTitle}
          expectedOutput={runnerExpectedOutput}
          defaultOpenIntelliJ={openIntelliJInSyllabus}
          layout="stacked"
        />
      </MobileSheetModal>

      <MobileSheetModal
        open={mobileProgramOpen && activeTab === 'programs'}
        onClose={() => setMobileProgramOpen(false)}
        badge={`${activeProgram.category} · ${activeProgram.difficulty}`}
        title={activeProgram.title}
        subtitle={activeProgram.simpleSummary}
      >
        <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] p-3.5 space-y-2 text-xs">
          <h3 className="font-semibold text-lime-700 dark:text-lime-400">How the Logic Works</h3>
          <ol className="space-y-1 text-slate-700 dark:text-slate-300 list-decimal pl-4">
            {activeProgram.howItWorks.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
          <p className="pt-2 border-t border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
            <strong className="text-cyan-700 dark:text-cyan-400">Complexity:</strong> {activeProgramBundle.complexityNote}
          </p>
          <p className="text-slate-600 dark:text-slate-300">
            <strong className="text-emerald-700 dark:text-emerald-400">Dry Run:</strong>{' '}
            <span className="font-mono">{activeProgram.dryRun}</span>
          </p>
        </div>

        <CodePlaygroundWindow
          key={`mob-prog-${activeProgram.id}`}
          initialCode={activeProgram.code}
          language="java"
          title={activeProgram.title}
          expectedOutput={activeProgram.output}
          layout="stacked"
        />

        <DeepDivePanel
          report={activeProgramDeepDive}
          title={`Deep Dive: Variable States & Flow (${activeProgram.title})`}
          compact
        />
      </MobileSheetModal>

      <MobileSheetModal
        open={mobilePatternOpen && activeTab === 'patterns'}
        onClose={() => setMobilePatternOpen(false)}
        badge={`${activePattern.category} · ${activePattern.difficulty}`}
        title={activePattern.title}
        subtitle={activePattern.simpleRule}
      >
        <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] px-3.5 py-2.5">
          <div className="flex items-center justify-between text-xs mb-1">
            <label htmlFor="mob-pattern-rows-slider" className="font-semibold text-slate-800 dark:text-slate-200">
              Rows (N)
            </label>
            <span className="font-mono font-bold text-lime-700 dark:text-lime-400 tabular-nums">{patternRows} rows</span>
          </div>
          <input
            id="mob-pattern-rows-slider"
            type="range"
            min={3}
            max={8}
            value={patternRows}
            onChange={(e) => setPatternRows(Number(e.target.value))}
            className="w-full accent-lime-600 dark:accent-lime-400 cursor-pointer"
          />
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] p-3.5">
          <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
            Visual Shape Preview (n = {patternRows})
          </p>
          <pre className="font-mono text-sm leading-5 text-cyan-700 dark:text-cyan-300 whitespace-pre overflow-x-auto">
            {activePattern.generatePreview(patternRows)}
          </pre>
        </div>

        <CodePlaygroundWindow
          key={`mob-pat-${activePattern.id}`}
          initialCode={activePattern.code}
          language="java"
          title={activePattern.title}
          expectedOutput={activePattern.generatePreview(5)}
          layout="stacked"
        />

        <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] p-3 text-xs space-y-1.5">
          <p className="font-semibold text-lime-700 dark:text-lime-400">Loop Rules</p>
          <p className="text-slate-700 dark:text-slate-300">{activePatternGuide.formulaSummary}</p>
          <p className="text-slate-500 dark:text-slate-400">{activePatternGuide.outerLoopRule}</p>
          <p className="text-slate-500 dark:text-slate-400">{activePatternGuide.innerLoopRule}</p>
        </div>
      </MobileSheetModal>

      {(() => {
        const mobAssign = mobileAssignmentModal
          ? PROGRAMMING_ASSIGNMENTS.find((a) => a.id === mobileAssignmentModal.id)
          : undefined;
        if (!mobAssign || !mobileAssignmentModal) return null;
        const runnerInitial = assignmentCustomCode[mobAssign.id] ?? buildAssignmentStarter(mobAssign);
        const solDeepDive = buildAssignmentDeepDive(mobAssign);
        return (
          <MobileSheetModal
            open={isMobile && activeTab === 'assignments'}
            onClose={() => setMobileAssignmentModal(null)}
            badge={`${mobAssign.courseSlug} · ${mobAssign.difficulty} · ${mobAssign.estimatedMinutes}m`}
            title={mobAssign.title}
            subtitle={mobAssign.problemStatement}
          >
            <div className="flex gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#07090E]">
              <button
                type="button"
                onClick={() => setMobileAssignmentModal({ id: mobAssign.id, mode: 'practice' })}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold cursor-pointer ${
                  mobileAssignmentModal.mode === 'practice'
                    ? 'bg-lime-500 text-slate-950 dark:bg-lime-400 dark:text-[#07090E]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Code Runner
              </button>
              <button
                type="button"
                onClick={() => setMobileAssignmentModal({ id: mobAssign.id, mode: 'solution' })}
                className={`flex-1 rounded-lg py-1.5 text-xs font-semibold cursor-pointer ${
                  mobileAssignmentModal.mode === 'solution'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Verified Solution
              </button>
            </div>

            {mobileAssignmentModal.mode === 'practice' ? (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() =>
                    setAssignmentCustomCode((prev) => ({
                      ...prev,
                      [mobAssign.id]: mobAssign.solutionCode,
                    }))
                  }
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
                >
                  Load Solution into Runner
                </button>
                <CodePlaygroundWindow
                  key={`mob-assign-${mobAssign.id}-${assignmentCustomCode[mobAssign.id] ? 'loaded' : 'starter'}`}
                  initialCode={runnerInitial}
                  language={mobAssign.codeLanguage}
                  title={mobAssign.title}
                  expectedOutput={mobAssign.expectedOutput}
                  layout="stacked"
                />
              </div>
            ) : (
              <div className="space-y-3">
                <CodeBlock
                  code={mobAssign.solutionCode}
                  language={mobAssign.codeLanguage}
                  title={`${mobAssign.title} — Reference Solution`}
                />
                <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] p-3 text-xs space-y-1">
                  <h3 className="font-semibold text-lime-700 dark:text-lime-400">How This Solution Logic Works</h3>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{mobAssign.solutionExplanation}</p>
                </div>
                <DeepDivePanel
                  report={solDeepDive}
                  title={`Deep Dive (${mobAssign.title})`}
                  compact
                  defaultOpenSteps={5}
                />
              </div>
            )}
          </MobileSheetModal>
        );
      })()}

      <UpgradeModal
        open={upgradeModal.open}
        onClose={() => setUpgradeModal((prev) => ({ ...prev, open: false }))}
        title={upgradeModal.title}
        subtitle={upgradeModal.subtitle}
        reason={upgradeModal.reason}
        targetUrl={upgradeModal.targetUrl}
      />

      <AssignmentSubmissionModal
        open={Boolean(submitModalAssignmentId)}
        assignment={PROGRAMMING_ASSIGNMENTS.find((a) => a.id === submitModalAssignmentId) ?? null}
        existingSubmission={submitModalAssignmentId ? submissionsByAssignmentId[submitModalAssignmentId] ?? null : null}
        editorCode={
          submitModalAssignmentId
            ? assignmentCustomCode[submitModalAssignmentId] ??
              (() => {
                const found = PROGRAMMING_ASSIGNMENTS.find((a) => a.id === submitModalAssignmentId);
                return found ? buildAssignmentStarter(found) : undefined;
              })()
            : undefined
        }
        onClose={() => setSubmitModalAssignmentId(null)}
        onSubmitted={(updated) => {
          setSubmissionsByAssignmentId((prev) => ({ ...prev, [updated.assignmentId]: updated }));
          if (!completedAssignmentSet.has(updated.assignmentId)) {
            toggleAssignmentDone(updated.assignmentId);
          }
        }}
      />

      <SubmissionViewerModal
        submission={viewingSubmission}
        canReview={false}
        onRequestResubmit={(sub) => setSubmitModalAssignmentId(sub.assignmentId)}
        onClose={() => setViewingSubmission(null)}
      />
    </div>
  );
}
