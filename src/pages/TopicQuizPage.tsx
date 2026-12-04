import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, Crown, Lock, RotateCcw, XCircle } from 'lucide-react';
import { ALL_TOPICS } from '../data/curriculum';
import { QuizQuestion } from '../types/domain';
import { api, ensureArray, extractApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { CodeBlock } from '../components/CodeBlock';
import { UpgradeModal } from '../components/UpgradeModal';
import { canAccessTopic, hasProAccess } from '../utils/accessControl';

interface QuizPayload {
  topicId: string;
  title: string;
  timeLimitSeconds: number;
  passingPercentage: number;
  xpReward: number;
  questions: QuizQuestion[];
}

interface QuizResultState {
  attemptId: number;
  score: number;
  totalQuestions: number;
  correctCount: number;
  percentage: number;
  passed: boolean;
  xpAwarded: number;
  breakdown: {
    questionId: string;
    selectedOptionId: string | null;
    correctOptionId: string;
    isCorrect: boolean;
    explanation: string;
  }[];
}

export function TopicQuizPage() {
  const { topicId = '' } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user, setUser, notify } = useAuth();

  const topic = ALL_TOPICS.find((t) => t.id === topicId);
  const proAccess = hasProAccess(user);
  const quizAccess = topic ? canAccessTopic(topic, user) : { allowed: true as const, reason: 'pro' as const };
  const [upgradeOpen, setUpgradeOpen] = useState(!quizAccess.allowed);

  const [quiz, setQuiz] = useState<QuizPayload | null>(null);
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(225);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizResultState | null>(null);
  const [history, setHistory] = useState<any[]>([]);

  const loadQuiz = async () => {
    setLoading(true);
    setResult(null);
    setAnswers({});
    setCurrentIdx(0);
    try {
      const { data } = await api.get<QuizPayload>(`/quizzes/${topicId}`);
      const qs = ensureArray<QuizQuestion>(data?.questions);
      setQuiz({ ...data, questions: qs });
      setQuestionCount(qs.length);
      setSecondsLeft(data.timeLimitSeconds);
      if (isAuthenticated) {
        const histRes = await api.get('/quiz-attempts/history');
        setHistory(ensureArray<any>(histRes.data).filter((a) => a.topicId === topicId));
      }
    } catch (err) {
      notify(extractApiError(err, 'Failed to load quiz'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!quizAccess.allowed) {
      setUpgradeOpen(true);
      setLoading(false);
      return;
    }
    setUpgradeOpen(false);
    loadQuiz();
  }, [topicId, proAccess]);

  useEffect(() => {
    if (!quiz || result || loading) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [quiz, result, loading]);

  const activeQuestions = quiz ? quiz.questions.slice(0, questionCount) : [];
  const activeQuestion = activeQuestions[currentIdx];

  const handleSubmit = async () => {
    if (!quiz) return;
    if (!isAuthenticated) {
      notify('Sign in first to submit and record your verified score', 'info');
      navigate('/auth');
      return;
    }
    setSubmitting(true);
    try {
      const elapsed = Math.max(1, quiz.timeLimitSeconds - secondsLeft);
      const { data } = await api.post(`/quizzes/${topicId}/submit`, {
        answers,
        durationSeconds: elapsed,
        questionIds: activeQuestions.map((q) => q.id),
      });
      setResult(data);
      if (data.user) setUser(data.user);
      const histRes = await api.get('/quiz-attempts/history');
      setHistory((histRes.data as any[]).filter((a) => a.topicId === topicId));
      notify(
        data.passed
          ? `Quiz passed with ${data.percentage}%!${data.xpAwarded ? ` +${data.xpAwarded} XP` : ''}`
          : `Scored ${data.percentage}%. Review explanations and retry!`,
        data.passed ? 'success' : 'info'
      );
    } catch (err) {
      notify(extractApiError(err, 'Failed to grade quiz'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!quizAccess.allowed) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14">
        <div className="rounded-2xl border border-lime-500/40 bg-white p-8 sm:p-10 text-center space-y-5 shadow-xs dark:shadow-none dark:border-lime-400/35 dark:bg-[#0B1120]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-lime-400/50 bg-lime-100 text-lime-700 dark:border-lime-400/40 dark:bg-lime-400/10 dark:text-lime-300">
            <Lock className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Pro Quiz Locked{topic ? `: ${topic.title}` : ''}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-md mx-auto">
              This assessment belongs to a Pro curriculum chapter. Upgrade to JavaMastery Pro to unlock all topic quizzes, explanations, and XP rewards.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setUpgradeOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-lime-500 px-6 py-3 text-sm font-semibold text-slate-950 hover:bg-lime-400 dark:bg-lime-400 dark:hover:bg-lime-300 cursor-pointer"
            >
              <Crown className="h-4 w-4" />
              <span>Continue with Paid Pro</span>
            </button>
            <Link
              to="/learn"
              className="rounded-xl border border-slate-300 bg-slate-50 px-5 py-3 text-sm font-medium text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-[#07090E] dark:text-slate-200 dark:hover:border-slate-500"
            >
              Back to Free Lessons
            </Link>
          </div>
        </div>
        <UpgradeModal
          open={upgradeOpen}
          onClose={() => setUpgradeOpen(false)}
          reason="pro-quiz"
          targetUrl={`/quiz/${topicId}`}
          title={topic ? `Unlock "${topic.title}" Quiz with Pro` : 'Unlock Pro Topic Quiz'}
          onUpgraded={loadQuiz}
        />
      </div>
    );
  }

  if (loading || !quiz) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-slate-200/70 dark:border-slate-800 dark:bg-[#0B1120]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <Link
            to={topic ? `/learn/${topic.courseSlug}/${topic.slug}` : '/learn'}
            className="text-xs font-medium text-cyan-700 hover:text-cyan-800 dark:text-cyan-400 dark:hover:text-cyan-300"
          >
            ← Back to Lesson
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">{quiz.title}</h1>
        </div>
        {!result && (
          <div className="flex items-center gap-4">
            <select
              id="quiz-question-count"
              name="questionCount"
              aria-label="Question count"
              value={questionCount}
              onChange={(e) => {
                setQuestionCount(Number(e.target.value));
                setCurrentIdx(0);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-[#0B1120] dark:text-slate-200"
            >
              {[3, 5, quiz.questions.length]
                .filter((v, i, arr) => v <= quiz.questions.length && arr.indexOf(v) === i)
                .map((cnt) => (
                  <option key={cnt} value={cnt}>
                    {cnt} Questions
                  </option>
                ))}
            </select>
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm text-cyan-700 dark:border-slate-700 dark:bg-[#0B1120] dark:text-cyan-400 tabular-nums">
              <Clock className="h-4 w-4" />
              <span>
                {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Results View */}
      {result ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className={`text-xs font-semibold ${result.passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                  {result.passed ? 'ASSESSMENT PASSED' : 'NEEDS REVIEW'}
                </p>
                <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                  {result.percentage}% ({result.correctCount}/{result.totalQuestions} Correct)
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  Score: {result.score} pts · XP Awarded: +{result.xpAwarded} XP
                </p>
              </div>
              <button
                type="button"
                onClick={loadQuiz}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reattempt Quiz</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">Answer Breakdown</h3>
            {quiz.questions.map((q, i) => {
              const br = result.breakdown.find((b) => b.questionId === q.id);
              if (!br) return null;
              return (
                <div key={q.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-2 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {i + 1}. {q.prompt}
                    </p>
                    {br.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                        <CheckCircle2 className="h-4 w-4" /> Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400 shrink-0">
                        <XCircle className="h-4 w-4" /> Incorrect
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Correct Option:{' '}
                    <span className="text-emerald-700 dark:text-emerald-300 font-medium">
                      {q.options.find((o) => o.id === br.correctOptionId)?.text}
                    </span>
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed pt-1">{br.explanation}</p>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        activeQuestion && (
          <div className="space-y-6">
            {secondsLeft === 0 && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-950/25 dark:text-amber-200">
                <span>Time has expired for this assessment. Submit your current answers or start a fresh attempt.</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={loadQuiz}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/60 px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-400/40 dark:text-amber-100 dark:hover:bg-amber-500/20 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reattempt Quiz</span>
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmit}
                    className="rounded-lg bg-blue-600 px-3.5 py-1.5 font-semibold text-white hover:bg-blue-500 cursor-pointer"
                  >
                    Submit Now
                  </button>
                </div>
              </div>
            )}
            {/* Question Navigation Numbers */}
            <div className="flex flex-wrap items-center gap-2">
              {activeQuestions.map((q, idx) => {
                const answered = Boolean(answers[q.id]);
                const active = idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-9 w-9 rounded-lg font-mono text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-600 text-white'
                        : answered
                          ? 'border border-cyan-400 bg-cyan-50 text-cyan-800 dark:border-cyan-500/40 dark:bg-cyan-950/50 dark:text-cyan-300'
                          : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Question {currentIdx + 1} of {activeQuestions.length} · {activeQuestion.difficulty}
                </span>
              </div>

              <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white leading-snug">
                {activeQuestion.prompt}
              </h2>

              {activeQuestion.codeSnippet && (
                <CodeBlock code={activeQuestion.codeSnippet} language={topic?.codeLanguage || 'java'} />
              )}

              <div className="space-y-3">
                {activeQuestion.options.map((opt) => {
                  const selected = answers[activeQuestion.id] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [activeQuestion.id]: opt.id }))}
                      className={`w-full flex items-start gap-3 rounded-xl border p-4 text-left text-sm transition-colors cursor-pointer ${
                        selected
                          ? 'border-blue-500 bg-blue-50 text-slate-900 dark:border-cyan-400 dark:bg-blue-600/15 dark:text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-[#060913] dark:text-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      <span className="font-mono text-xs font-bold text-cyan-700 dark:text-cyan-400 mt-0.5">{opt.label}.</span>
                      <span>{opt.text}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-transparent dark:text-slate-200 dark:hover:bg-slate-800/40 cursor-pointer"
                >
                  Previous
                </button>

                {currentIdx < activeQuestions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(activeQuestions.length - 1, i + 1))}
                    className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    Next Question
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSubmit}
                    className="rounded-lg bg-blue-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? 'Grading on Server...' : 'Submit Assessment'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )
      )}

      {/* Quiz History */}
      {history.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">Your Past Attempts</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Result</th>
                  <th className="py-2 pr-4">Correct</th>
                  <th className="py-2 pr-4 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2.5 pr-4 text-slate-700 dark:text-slate-300">{new Date(h.submittedAt).toLocaleString()}</td>
                    <td className={`py-2.5 pr-4 font-semibold ${h.passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                      {h.passed ? 'Passed' : 'Retry'} ({h.percentage}%)
                    </td>
                    <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {h.correctCount}/{h.totalQuestions}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-slate-900 dark:text-white">{h.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
