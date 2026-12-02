import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  FileCode2,
  Grid3X3,
} from 'lucide-react';
import { getCourseTopics, getTopicBySlugs, COURSES } from '../data/curriculum';
import { PROGRAMMING_ASSIGNMENTS } from '../data/curriculum/practicePrograms';
import { CodeBlock } from '../components/CodeBlock';
import { CodePlaygroundWindow } from '../components/CodePlaygroundWindow';
import { useAuth } from '../context/AuthContext';
import { api, extractApiError } from '../services/api';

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

  const topic = getTopicBySlugs(courseSlug, topicSlug);
  const course = COURSES.find((c) => c.slug === courseSlug);
  const courseTopics = useMemo(() => (course ? getCourseTopics(course.slug) : []), [course]);

  const relatedAssignments = useMemo(() => {
    if (!topic) return [];
    const exact = PROGRAMMING_ASSIGNMENTS.filter((a) => a.relatedTopicIds.includes(topic.id));
    if (exact.length > 0) return exact;
    return PROGRAMMING_ASSIGNMENTS.filter((a) => a.courseSlug === topic.courseSlug).slice(0, 1);
  }, [topic]);

  if (!topic || !course) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-white">Topic not found</h1>
        <Link to="/learn" className="mt-4 inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white">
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
          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-4 lg:sticky lg:top-20 max-h-[75vh] overflow-y-auto">
            <Link to={`/learn/${course.slug}`} className="text-xs font-semibold text-cyan-400 hover:text-cyan-300">
              ← {course.title} ({courseTopics.length} Chapters)
            </Link>
            <div className="mt-3 space-y-1">
              {courseTopics.map((item) => {
                const active = item.id === topic.id;
                const done = user?.completedTopicIds.includes(item.id);
                return (
                  <Link
                    key={item.id}
                    to={`/learn/${course.slug}/${item.slug}`}
                    className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                      active
                        ? 'bg-blue-600/20 text-white font-semibold border border-blue-500/30'
                        : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                    }`}
                  >
                    <span className="truncate">
                      {item.chapterNumber}. {item.title}
                    </span>
                    {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />}
                  </Link>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Main Tutorial Content */}
        <article className="flex-1 min-w-0 space-y-8">
          <header className="border-b border-slate-800 pb-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-3">
              <span>{course.title}</span>
              <span aria-hidden="true">·</span>
              <span>
                Chapter {topic.chapterNumber} of {courseTopics.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>{topic.moduleTitle}</span>
              <span aria-hidden="true">·</span>
              <span>{topic.difficulty}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-cyan-400">+{topic.xpReward} XP</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
                {topic.title}
              </h1>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  disabled={completing}
                  onClick={handleMarkCompleted}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    isCompleted
                      ? 'border border-emerald-500/40 bg-emerald-950/60 text-emerald-300'
                      : 'border border-slate-700 bg-slate-900 text-white hover:border-cyan-400'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{isCompleted ? 'Completed' : 'Mark as Completed'}</span>
                </button>
                <Link
                  to={`/quiz/${topic.id}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  <span>Attempt Quiz</span>
                </Link>
              </div>
            </div>
          </header>

          {/* Easy Study Notes & Quick Summary */}
          <section className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-white">Easy Study Notes &amp; Core Concept</h2>
            <p className="text-slate-200 leading-relaxed">{topic.introduction}</p>

            <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-5 space-y-3">
              <h3 className="text-xs font-semibold text-cyan-400">In Simple Words (Quick Revision Notes)</h3>
              <ul className="space-y-2 text-sm text-slate-300">
                <li>
                  <strong className="text-white">Core Idea: </strong>
                  {topic.beginnerExplanation}
                </li>
                <li>
                  <strong className="text-white">Key Rule / Syntax: </strong>
                  <code className="font-mono text-xs text-cyan-300">{topic.syntax.split('\n')[0]}</code>
                </li>
                <li>
                  <strong className="text-white">Where It Is Used: </strong>
                  {topic.realWorldExample}
                </li>
              </ul>
            </div>

            {showProgramQuickLinks && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-800 bg-[#080C18] p-4">
                <span className="text-xs font-semibold text-lime-400">Practice Coding Programs for This Chapter:</span>
                <Link
                  to="/learn?tab=programs"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-xs font-medium text-cyan-300 hover:border-cyan-400"
                >
                  <FileCode2 className="h-3.5 w-3.5" />
                  <span>Even/Odd, Fibonacci &amp; Prime</span>
                </Link>
                <Link
                  to="/learn?tab=patterns"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-1.5 text-xs font-medium text-emerald-300 hover:border-emerald-400"
                >
                  <Grid3X3 className="h-3.5 w-3.5" />
                  <span>Star &amp; Number Pattern Lab</span>
                </Link>
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-semibold text-white">Detailed Theory &amp; How It Works</h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">{topic.detailedTheory}</p>
          </section>

          <section className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-white">
              Interactive Code Window &amp; IntelliJ Runner
            </h2>
            <CodeBlock code={topic.syntax} language={topic.codeLanguage} title="Syntax Pattern" />
            <CodePlaygroundWindow
              key={topic.id}
              initialCode={topic.codeExample}
              language={playgroundLang}
              title={topic.title}
              expectedOutput={topic.expectedOutput}
              layout="stacked"
            />
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-semibold text-white">Line-by-Line Program Walkthrough</h2>
            <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-[#0B1120]">
              {topic.lineByLine.map((item, i) => (
                <div key={i} className="p-4 space-y-1">
                  <code className="text-xs font-mono text-cyan-300">{item.line}</code>
                  <p className="text-sm text-slate-300">{item.meaning}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Programming Assignments & Exercises */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-white">
                Programming Assignments &amp; Practice Tasks
              </h2>
              <Link to="/learn?tab=assignments" className="text-xs font-semibold text-cyan-400 hover:text-cyan-300">
                View all {PROGRAMMING_ASSIGNMENTS.length} assignments →
              </Link>
            </div>

            {relatedAssignments.map((assignment) => {
              const showSol = !!openSolutions[assignment.id];
              return (
                <div key={assignment.id} className="rounded-xl border border-slate-800 bg-[#0B1120] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base sm:text-lg font-semibold text-white">{assignment.title}</h3>
                    <span className="text-xs font-mono text-cyan-400">
                      {assignment.difficulty} · {assignment.estimatedMinutes}m
                    </span>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">{assignment.problemStatement}</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-lg border border-slate-800 bg-[#080C18] p-3">
                      <p className="font-semibold text-cyan-400 mb-1">Sample Input</p>
                      <pre className="font-mono text-slate-200 whitespace-pre-wrap">{assignment.sampleInput}</pre>
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-[#080C18] p-3">
                      <p className="font-semibold text-emerald-400 mb-1">Expected Output</p>
                      <pre className="font-mono text-slate-200 whitespace-pre-wrap">{assignment.expectedOutput}</pre>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setOpenSolutions((prev) => ({ ...prev, [assignment.id]: !prev[assignment.id] }))}
                    className="inline-flex items-center gap-2 rounded-lg border border-blue-500/30 bg-blue-600/20 px-3.5 py-2 text-xs font-semibold text-cyan-300 hover:bg-blue-600/30 cursor-pointer"
                  >
                    {showSol ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    <span>{showSol ? 'Hide Solution & Runner' : 'Try / View Solution in Runner'}</span>
                  </button>

                  {showSol && (
                    <div className="space-y-3">
                      <CodePlaygroundWindow
                        key={assignment.id}
                        initialCode={assignment.solutionCode}
                        language={assignment.codeLanguage}
                        title={assignment.title}
                        expectedOutput={assignment.expectedOutput}
                        layout="stacked"
                      />
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        {assignment.solutionExplanation}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-5">
                <h3 className="font-display text-lg font-semibold text-white mb-3">Common Mistakes to Avoid</h3>
                <ul className="space-y-2 text-sm text-slate-300 list-disc pl-4">
                  {topic.commonMistakes.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-5">
                <h3 className="font-display text-lg font-semibold text-white mb-3">Chapter Mini Exercises</h3>
                <ul className="space-y-2 text-sm text-slate-300 list-disc pl-4">
                  {topic.practiceExercises.map((ex, i) => (
                    <li key={i}>{ex}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-semibold text-white">Interview Questions</h2>
            <div className="space-y-3">
              {topic.interviewQuestions.map((iq, i) => (
                <div key={i} className="rounded-xl border border-slate-800 bg-[#0B1120] p-5">
                  <h3 className="text-sm font-semibold text-white">{iq.question}</h3>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">{iq.answer}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Bottom Topic Navigation + Quiz CTA */}
          <footer className="pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            {prevTopic ? (
              <Link
                to={`/learn/${course.slug}/${prevTopic.slug}`}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0B1120] px-4 py-2.5 text-xs font-medium text-slate-200 hover:border-slate-600"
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

            {nextTopic ? (
              <Link
                to={`/learn/${course.slug}/${nextTopic.slug}`}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-[#0B1120] px-4 py-2.5 text-xs font-medium text-slate-200 hover:border-slate-600"
              >
                <span>Next: {nextTopic.title}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <div />
            )}
          </footer>
        </article>
      </div>
    </div>
  );
}
