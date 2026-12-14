import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Code2,
  Crown,
  FileCode2,
  Grid3X3,
  Layers,
  Lightbulb,
  Lock,
  Terminal,
} from 'lucide-react';
import { getCourseTopics, getTopicBySlugs, COURSES } from '../data/curriculum';
import { PROGRAMMING_ASSIGNMENTS } from '../data/curriculum/practicePrograms';
import { CodeBlock } from '../components/CodeBlock';
import { CodePlaygroundWindow } from '../components/CodePlaygroundWindow';
import { DeepDivePanel } from '../components/DeepDivePanel';
import { MobileSheetModal, useIsMobileViewport } from '../components/MobileSheetModal';
import { UpgradeModal } from '../components/UpgradeModal';
import { useAuth } from '../context/AuthContext';
import { api, extractApiError } from '../services/api';
import { buildDetailedStudyGuide } from '../utils/detailedNotes';
import { buildAssignmentDeepDive, buildTopicDeepDive } from '../utils/deepDiveBuilder';
import { loadLearnState } from '../utils/navigationHistory';
import {
  canAccessTopic,
  FREE_LESSON_LIMIT,
  getViewedFreeLessonIds,
  hasProAccess,
  recordFreeLessonView,
} from '../utils/accessControl';

const LOOP_LOGIC_TOPIC_IDS = new Set([
  'core-java-7',
  'core-java-8',
  'core-java-9',
  'core-java-10',
  'core-java-11',
  'core-java-12',
]);

export function TopicPage() {
  const { courseSlug = 'core-java', topicSlug = '' } = useParams();
  const navigate = useNavigate();
  const { user, setUser, isAuthenticated, notify } = useAuth();
  const [completing, setCompleting] = useState(false);
  const [openSolutions, setOpenSolutions] = useState<Record<string, boolean>>({});
  const [mobileAssignmentId, setMobileAssignmentId] = useState<string | null>(null);
  const isMobile = useIsMobileViewport(1024);

  const topic = getTopicBySlugs(courseSlug, topicSlug);
  const course = COURSES.find((c) => c.slug === courseSlug);
  const courseTopics = useMemo(() => (course ? getCourseTopics(course.slug) : []), [course]);
  const studyGuide = useMemo(() => (topic ? buildDetailedStudyGuide(topic) : null), [topic]);
  const topicDeepDive = useMemo(() => (topic ? buildTopicDeepDive(topic) : null), [topic]);
  const savedLearn = useMemo(() => loadLearnState(), []);

  const relatedAssignments = useMemo(() => {
    if (!topic) return [];
    const exact = PROGRAMMING_ASSIGNMENTS.filter((a) => a.relatedTopicIds.includes(topic.id));
    if (exact.length > 0) return exact;
    return PROGRAMMING_ASSIGNMENTS.filter((a) => a.courseSlug === topic.courseSlug).slice(0, 1);
  }, [topic]);

  const proAccess = hasProAccess(user);
  const access = useMemo(() => (topic ? canAccessTopic(topic, user) : null), [topic, user]);
  const [viewedCount, setViewedCount] = useState<number>(() => getViewedFreeLessonIds().length);
  const [upgradeModal, setUpgradeModal] = useState<{
    open: boolean;
    reason: 'pro-chapter' | 'free-limit-reached';
    title?: string;
    subtitle?: string;
    targetUrl: string;
  }>({
    open: false,
    reason: 'pro-chapter',
    targetUrl: '/learn',
  });

  useEffect(() => {
    if (!topic || !access) return;
    if (proAccess) {
      setUpgradeModal((prev) => ({ ...prev, open: false }));
      return;
    }
    if (access.allowed) {
      const updated = recordFreeLessonView(topic.id);
      setViewedCount(updated.length);
      setUpgradeModal((prev) => ({ ...prev, open: false }));
    } else {
      setUpgradeModal({
        open: true,
        reason: access.reason,
        targetUrl: `/learn/${topic.courseSlug}/${topic.slug}`,
        title:
          access.reason === 'free-limit-reached'
            ? 'Free Preview Completed — Continue with Pro'
            : `Unlock "${topic.title}" with Pro`,
        subtitle:
          access.reason === 'free-limit-reached'
            ? `You have completed your ${FREE_LESSON_LIMIT} free preview lessons. Upgrade to JavaMastery Pro to continue learning without limits.`
            : `"${topic.title}" (Chapter ${topic.chapterNumber}) is included in the JavaMastery Pro Full-Stack Pass.`,
      });
    }
  }, [topic?.id, proAccess]);

  if (!topic || !course || !studyGuide || !access) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Topic not found</h1>
        <Link
          to={savedLearn?.url || '/learn'}
          className="mt-4 inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
        >
          Return to Curriculum
        </Link>
      </div>
    );
  }

  const idx = courseTopics.findIndex((t) => t.id === topic.id);
  const prevTopic = idx > 0 ? courseTopics[idx - 1] : null;
  const nextTopic = idx >= 0 && idx < courseTopics.length - 1 ? courseTopics[idx + 1] : null;
  const isCompleted = user?.completedTopicIds.includes(topic.id) ?? false;
  const showProgramQuickLinks = topic.courseSlug === 'core-java' && LOOP_LOGIC_TOPIC_IDS.has(topic.id);

  const playgroundLang =
    topic.codeLanguage === 'sql' ? 'sql' : topic.codeLanguage === 'tsx' ? 'tsx' : 'java';

  const handleMarkCompleted = async () => {
    if (!isAuthenticated) {
      notify('Sign in to save lesson progress and earn XP', 'info');
      navigate('/auth');
      return;
    }
    setCompleting(true);
    try {
      const { data } = await api.post(`/student/topics/${topic.id}/complete`);
      setUser(data.user);
      if (data.xpAwarded > 0) {
        notify(`Chapter completed! +${data.xpAwarded} XP earned`, 'success');
      } else {
        notify('Chapter marked completed', 'success');
      }
    } catch (err) {
      notify(extractApiError(err, 'Could not mark chapter completed'), 'error');
    } finally {
      setCompleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Chapter Outline Rail */}
        <aside className="lg:w-72 shrink-0">
          <div className="rounded-xl border border-slate-200 bg-white p-4 lg:sticky lg:top-20 max-h-[75vh] overflow-y-auto shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
            <Link
              to={savedLearn?.course === course.slug && savedLearn.query ? savedLearn.url : `/learn/${course.slug}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700 hover:text-cyan-800 dark:text-cyan-400 dark:hover:text-cyan-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>
                {course.title} ({courseTopics.length} Chapters)
              </span>
            </Link>
            <div className="mt-3 space-y-1">
              {courseTopics.map((item) => {
                const active = item.id === topic.id;
                const done = user?.completedTopicIds.includes(item.id);
                const itemAccess = canAccessTopic(item, user);
                return (
                  <Link
                    key={item.id}
                    to={`/learn/${course.slug}/${item.slug}`}
                    onClick={(e) => {
                      if (!itemAccess.allowed) {
                        e.preventDefault();
                        setUpgradeModal({
                          open: true,
                          reason: itemAccess.reason,
                          targetUrl: `/learn/${course.slug}/${item.slug}`,
                          title:
                            itemAccess.reason === 'free-limit-reached'
                              ? 'Free Preview Completed — Continue with Pro'
                              : `Unlock "${item.title}" with Pro`,
                          subtitle:
                            itemAccess.reason === 'free-limit-reached'
                              ? `You have completed your ${FREE_LESSON_LIMIT} free preview lessons. Upgrade to JavaMastery Pro to continue learning without limits.`
                              : `"${item.title}" (Chapter ${item.chapterNumber}) is included in the JavaMastery Pro Full-Stack Pass.`,
                        });
                      }
                    }}
                    className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                      active
                        ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-200 dark:bg-blue-600/20 dark:text-white dark:border-blue-500/30'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200'
                    }`}
                  >
                    <span className="truncate">
                      {item.chapterNumber}. {item.title}
                    </span>
                    {done ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : !itemAccess.allowed ? (
                      <Lock className="h-3 w-3 text-amber-600 dark:text-amber-400 shrink-0" />
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Main Tutorial Content */}
        <article className="flex-1 min-w-0 space-y-8">
          {!proAccess && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-lime-500/40 bg-lime-50/70 px-4 py-3 text-xs dark:border-lime-400/30 dark:bg-[#0B1120]">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                <Crown className="h-4 w-4 text-lime-700 dark:text-lime-400 shrink-0" />
                <span>
                  <strong className="text-lime-800 dark:text-lime-300">Free Preview</strong> ·{' '}
                  <span className="font-mono text-cyan-700 dark:text-cyan-300 tabular-nums">
                    {Math.min(viewedCount, FREE_LESSON_LIMIT)}/{FREE_LESSON_LIMIT}
                  </span>{' '}
                  free chapters explored
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setUpgradeModal({
                    open: true,
                    reason: access.allowed ? 'pro-chapter' : access.reason,
                    targetUrl: `/learn/${course.slug}/${topic.slug}`,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-lime-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-lime-400 dark:bg-lime-400 dark:hover:bg-lime-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Continue with Pro</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <header className="border-b border-slate-200 dark:border-slate-800 pb-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{course.title}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Chapter {topic.chapterNumber} of {courseTopics.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>{topic.moduleTitle}</span>
              <span aria-hidden="true">·</span>
              <span>{topic.difficulty}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{topic.estimatedMinutes} min study</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-cyan-700 dark:text-cyan-400 tabular-nums">+{topic.xpReward} XP</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
                {topic.title}
              </h1>
              {access.allowed && (
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    disabled={completing}
                    onClick={handleMarkCompleted}
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isCompleted
                        ? 'border border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'border border-slate-300 bg-white text-slate-800 hover:border-cyan-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:border-cyan-400'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{isCompleted ? 'Completed' : 'Mark as Completed'}</span>
                  </button>
                  <Link
                    to={`/quiz/${topic.id}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
                  >
                    <ClipboardCheck className="h-4 w-4" />
                    <span>Attempt Quiz</span>
                  </Link>
                </div>
              )}
            </div>

            {access.allowed && (
              <nav aria-label="Study note sections" className="flex flex-wrap items-center gap-2 pt-1">
                {[
                  { href: '#notes-overview', label: '1. Simple Guide & Analogy' },
                  { href: '#notes-theory', label: '2. Theory & How It Works' },
                  { href: '#notes-runner', label: '3. Live Runner & Syntax' },
                  { href: '#notes-walkthrough', label: '4. Deep Dive & Code Trace' },
                  { href: '#notes-assignments', label: '5. Assignments & Pitfalls' },
                  { href: '#notes-interview', label: '6. Interview Q&A' },
                ].map((sec) => (
                  <a
                    key={sec.href}
                    href={sec.href}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-cyan-500 hover:text-cyan-700 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-cyan-400/50 dark:hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
                  >
                    {sec.label}
                  </a>
                ))}
              </nav>
            )}
          </header>

          {!access.allowed ? (
            <section className="rounded-2xl border border-lime-500/40 bg-white p-8 sm:p-10 text-center space-y-5 shadow-xs dark:shadow-none dark:border-lime-400/35 dark:bg-[#0B1120]">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-lime-400/50 bg-lime-100 text-lime-700 dark:border-lime-400/40 dark:bg-lime-400/10 dark:text-lime-300">
                <Lock className="h-6 w-6" />
              </div>
              <div className="space-y-2 max-w-lg mx-auto">
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {access.reason === 'free-limit-reached'
                    ? 'Free Preview Completed — Continue with Pro'
                    : `Pro Chapter Locked: ${topic.title}`}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {access.reason === 'free-limit-reached'
                    ? `You have completed your ${FREE_LESSON_LIMIT} free preview lessons. Upgrade to JavaMastery Pro to unlock every chapter, interactive code runner, quiz, and project guide.`
                    : `Chapter ${topic.chapterNumber} ("${topic.title}") is part of the Pro Full-Stack Pass. Upgrade now to continue reading and run this lesson in the interactive lab.`}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setUpgradeModal({
                      open: true,
                      reason: access.reason,
                      targetUrl: `/learn/${course.slug}/${topic.slug}`,
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-lime-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-lime-400 dark:bg-lime-400 dark:hover:bg-lime-300 transition-colors cursor-pointer"
                >
                  <Crown className="h-4 w-4" />
                  <span>Continue with Paid Pro</span>
                </button>
                <Link
                  to="/learn"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-5 py-3 text-sm font-medium text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-[#07090E] dark:text-slate-200 dark:hover:border-slate-500"
                >
                  <span>Back to Free Syllabus</span>
                </Link>
              </div>
            </section>
          ) : (
            <>

          {/* SECTION 1: Detailed Beginner-Friendly Study Notes & Analogy */}
          <section id="notes-overview" className="space-y-4 scroll-mt-24">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                1. Detailed Study Notes (Beginner-Friendly)
              </h2>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-400">
                  What Is {topic.title}?
                </h3>
                <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed">{studyGuide.whatItIs}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-slate-800/80">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2 dark:border-slate-800 dark:bg-[#080C18]">
                  <h4 className="inline-flex items-center gap-1.5 text-xs font-semibold text-lime-700 dark:text-lime-400">
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>Real-Life Analogy</span>
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{studyGuide.realLifeAnalogy}</p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2 dark:border-slate-800 dark:bg-[#080C18]">
                  <h4 className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    <Layers className="h-3.5 w-3.5" />
                    <span>Why Do We Need It?</span>
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{studyGuide.whyWeNeedIt}</p>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2 dark:border-slate-800 dark:bg-[#080C18]">
                <h4 className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                  Where You Use This in Real Industry Software
                </h4>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{studyGuide.industryUsage}</p>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{studyGuide.whenToUse}</p>
              </div>
            </div>

            {showProgramQuickLinks && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#080C18]">
                <span className="text-xs font-semibold text-lime-700 dark:text-lime-400">Practice Coding Programs for This Chapter:</span>
                <Link
                  to="/learn?tab=programs"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-cyan-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-[#0B1120] dark:text-cyan-300 dark:hover:border-cyan-400"
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  <span>Even/Odd, Fibonacci &amp; Prime</span>
                </Link>
                <Link
                  to="/learn?tab=patterns"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-700 hover:border-emerald-500 dark:border-slate-700 dark:bg-[#0B1120] dark:text-emerald-300 dark:hover:border-emerald-400"
                >
                  <Grid3X3 className="h-3.5 w-3.5" />
                  <span>Star &amp; Number Pattern Lab</span>
                </Link>
              </div>
            )}
          </section>

          {/* SECTION 2: Detailed Theory, Syntax Anatomy & Step-by-Step Internal Flow */}
          <section id="notes-theory" className="space-y-4 scroll-mt-24">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              2. Detailed Theory, Syntax Anatomy &amp; How It Works Step-by-Step
            </h2>

            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-400">
                Core Technical Concepts
              </h3>
              <ul className="space-y-2.5 text-sm sm:text-base text-slate-700 dark:text-slate-300 list-disc pl-5">
                {studyGuide.theoryPoints.map((pt, i) => (
                  <li key={i} className="leading-relaxed">
                    {pt}
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-lime-700 dark:text-lime-400">
                  Step-by-Step Execution Flow
                </h3>
                <ol className="space-y-3">
                  {studyGuide.howItWorksSteps.map((st, i) => (
                    <li key={i} className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-1 dark:border-slate-800/80 dark:bg-[#080C18]">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">{st.stage}</p>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{st.detail}</p>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-400">
                  Syntax Anatomy Breakdown
                </h3>
                <div className="space-y-3">
                  {studyGuide.syntaxBreakdown.map((syn, i) => (
                    <div key={i} className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-1.5 dark:border-slate-800/80 dark:bg-[#080C18]">
                      <code className="block font-mono text-xs text-cyan-700 dark:text-cyan-300 break-all">{syn.part}</code>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{syn.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 3: Syntax & Live Runner */}
          <section id="notes-runner" className="space-y-4 scroll-mt-24">
            <div className="flex items-center gap-2">
              <Terminal className="h-5 w-5 text-lime-700 dark:text-lime-400" />
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                3. Interactive Code Window &amp; IntelliJ Runner
              </h2>
            </div>
            <CodeBlock code={topic.syntax} language={topic.codeLanguage} title="Standard Syntax Pattern" />
            <CodePlaygroundWindow
              key={topic.id}
              initialCode={topic.codeExample}
              language={playgroundLang}
              title={topic.title}
              expectedOutput={topic.expectedOutput}
              layout="stacked"
            />
          </section>

          {/* SECTION 4: Deep Dive & Complete Line-by-Line Walkthrough */}
          <section id="notes-walkthrough" className="space-y-5 scroll-mt-24">
            <div className="flex items-center gap-2">
              <Code2 className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                4. Deep Dive: Iterations, Variable States &amp; Walkthrough ({studyGuide.completeLineByLine.length} Lines)
              </h2>
            </div>

            {topicDeepDive && (
              <DeepDivePanel
                report={topicDeepDive}
                title={`Deep Dive: Variable States, Logic Flow & Iterations (${topic.title})`}
              />
            )}

            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0B1120]">
              {studyGuide.completeLineByLine.map((item) => (
                <div key={item.lineNumber} className="p-4 sm:p-5 space-y-1.5">
                  <div className="flex items-start gap-3">
                    <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums pt-0.5 shrink-0">
                      {String(item.lineNumber).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <code className="block font-mono text-xs sm:text-sm text-cyan-700 dark:text-cyan-300 break-words">
                        {item.line}
                      </code>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{item.meaning}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 space-y-2 dark:border-emerald-500/25 dark:bg-emerald-950/15">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Why This Output Appears (Dry-Run Trace)
              </h3>
              <p className="text-xs sm:text-sm text-emerald-950 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                {studyGuide.outputTrace}
              </p>
            </div>
          </section>

          {/* SECTION 5: Programming Assignments, Common Mistakes & Exercises */}
          <section id="notes-assignments" className="space-y-4 scroll-mt-24">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                5. Programming Assignments, Pitfalls &amp; Practice Tasks
              </h2>
              <Link to="/learn?tab=assignments" className="text-xs font-semibold text-cyan-700 hover:text-cyan-800 dark:text-cyan-400 dark:hover:text-cyan-300">
                View all {PROGRAMMING_ASSIGNMENTS.length} assignments →
              </Link>
            </div>

            {relatedAssignments.map((assignment) => {
              const showSol = !!openSolutions[assignment.id];
              return (
                <div key={assignment.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-white">{assignment.title}</h3>
                    <span className="text-xs font-mono text-cyan-700 dark:text-cyan-400 tabular-nums">
                      {assignment.difficulty} · {assignment.estimatedMinutes}m
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{assignment.problemStatement}</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#080C18]">
                      <p className="font-semibold text-cyan-700 dark:text-cyan-400 mb-1">Sample Input</p>
                      <pre className="font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap">{assignment.sampleInput}</pre>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#080C18]">
                      <p className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">Expected Output</p>
                      <pre className="font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap">{assignment.expectedOutput}</pre>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (isMobile) {
                        setMobileAssignmentId(assignment.id);
                      } else {
                        setOpenSolutions((prev) => ({ ...prev, [assignment.id]: !prev[assignment.id] }));
                      }
                    }}
                    className="inline-flex items-center gap-2 rounded-lg border border-blue-300 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-600/20 dark:text-cyan-300 dark:hover:bg-blue-600/30 cursor-pointer"
                  >
                    {!isMobile && showSol ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    <span>{!isMobile && showSol ? 'Hide Solution & Runner' : 'Try / View Solution in Runner'}</span>
                  </button>

                  {!isMobile && showSol && (() => {
                    const solDeepDive = buildAssignmentDeepDive(assignment);
                    return (
                      <div className="space-y-4">
                        <CodePlaygroundWindow
                          key={assignment.id}
                          initialCode={assignment.solutionCode}
                          language={assignment.codeLanguage}
                          title={assignment.title}
                          expectedOutput={assignment.expectedOutput}
                          layout="stacked"
                        />
                        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                          {assignment.solutionExplanation}
                        </p>
                        <DeepDivePanel
                          report={solDeepDive}
                          title={`Deep Dive: Solution Variable States & Flow (${assignment.title})`}
                          compact
                          defaultOpenSteps={5}
                        />
                      </div>
                    );
                  })()}
                </div>
              );
            })}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-3">Common Mistakes to Avoid</h3>
                <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {topic.commonMistakes.map((m, i) => (
                    <li key={i} className="leading-relaxed">
                      {m}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-3">Chapter Mini Exercises</h3>
                <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-4">
                  {topic.practiceExercises.map((ex, i) => (
                    <li key={i} className="leading-relaxed">
                      {ex}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* SECTION 6: Interview Questions */}
          <section id="notes-interview" className="space-y-3 scroll-mt-24">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              6. Interview &amp; Viva Questions
            </h2>
            <div className="space-y-3">
              {topic.interviewQuestions.map((iq, i) => (
                <div key={i} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
                  <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">{iq.question}</h3>
                  <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{iq.answer}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Bottom Topic Navigation + Quiz CTA */}
          <footer className="pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            {prevTopic ? (
              <Link
                to={`/learn/${course.slug}/${prevTopic.slug}`}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-200 dark:hover:border-slate-600"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Prev: {prevTopic.title}</span>
              </Link>
            ) : (
              <div />
            )}

            <Link
              to={`/quiz/${topic.id}`}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
            >
              <ClipboardCheck className="h-4 w-4" />
              <span>Attempt {topic.title} Quiz</span>
            </Link>

            {nextTopic ? (() => {
              const nextAccess = canAccessTopic(nextTopic, user);
              return (
                <Link
                  to={`/learn/${course.slug}/${nextTopic.slug}`}
                  onClick={(e) => {
                    if (!nextAccess.allowed) {
                      e.preventDefault();
                      setUpgradeModal({
                        open: true,
                        reason: nextAccess.reason,
                        targetUrl: `/learn/${course.slug}/${nextTopic.slug}`,
                        title:
                          nextAccess.reason === 'free-limit-reached'
                            ? 'Free Preview Completed — Continue with Pro'
                            : `Unlock "${nextTopic.title}" with Pro`,
                      });
                    }
                  }}
                  className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-medium ${
                    nextAccess.allowed
                      ? 'border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-200 dark:hover:border-slate-600'
                      : 'border-amber-300 bg-amber-50 text-amber-800 hover:border-amber-400 dark:border-amber-400/35 dark:bg-amber-500/10 dark:text-amber-200'
                  }`}
                >
                  {!nextAccess.allowed && <Lock className="h-3.5 w-3.5" />}
                  <span>Next: {nextTopic.title}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              );
            })() : (
              <div />
            )}
          </footer>
            </>
          )}
        </article>
      </div>

      {(() => {
        const mobAssignment = relatedAssignments.find((a) => a.id === mobileAssignmentId);
        if (!mobAssignment) return null;
        const solDeepDive = buildAssignmentDeepDive(mobAssignment);
        return (
          <MobileSheetModal
            open={isMobile && mobileAssignmentId !== null}
            onClose={() => setMobileAssignmentId(null)}
            badge={`${mobAssignment.difficulty} · ${mobAssignment.estimatedMinutes}m`}
            title={mobAssignment.title}
            subtitle={mobAssignment.problemStatement}
          >
            <CodePlaygroundWindow
              key={`mob-${mobAssignment.id}`}
              initialCode={mobAssignment.solutionCode}
              language={mobAssignment.codeLanguage}
              title={mobAssignment.title}
              expectedOutput={mobAssignment.expectedOutput}
              layout="stacked"
            />
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {mobAssignment.solutionExplanation}
            </p>
            <DeepDivePanel
              report={solDeepDive}
              title={`Deep Dive: Solution Variable States & Flow (${mobAssignment.title})`}
              compact
              defaultOpenSteps={5}
            />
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
