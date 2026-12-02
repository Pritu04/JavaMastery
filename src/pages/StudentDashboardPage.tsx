import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, BookOpen, CheckCircle2, Flame, Swords } from 'lucide-react';
import { DashboardSidebar } from '../components/DashboardSidebar';
import { useAuth } from '../context/AuthContext';
import { api, ensureArray, extractApiError } from '../services/api';
import { ALL_TOPICS, COURSES, LEVEL_THRESHOLDS } from '../data/curriculum';
import { DailyMission } from '../types/domain';

export function StudentDashboardPage() {
  const { user, authLoading, isAuthenticated, isAdmin, loginDemoStudent, notify } = useAuth();
  const [missions, setMissions] = useState<DailyMission[]>([]);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [streakDates, setStreakDates] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !user?.id) return;
    setLoading(true);
    api
      .get('/student/dashboard')
      .then(({ data }) => {
        setMissions(ensureArray<DailyMission>(data?.missions));
        setAttempts(ensureArray(data?.attempts));
        setStreakDates(ensureArray<string>(data?.streakCalendar));
      })
      .catch((err) => notify(extractApiError(err, 'Failed to load dashboard'), 'error'))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated, user?.id]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-slate-400">
        Restoring your workspace...
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-5">
        <h1 className="font-display text-3xl font-bold text-white">Student Command Center</h1>
        <p className="text-sm text-slate-300 max-w-lg mx-auto">
          Sign in to track your XP Universe level, daily coding streaks, completed lessons, quiz analytics, and DevSpace milestones.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/auth" className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-500">
            Login / Register
          </Link>
          <button
            type="button"
            onClick={loginDemoStudent}
            className="rounded-lg border border-slate-700 bg-slate-900 px-6 py-2.5 text-sm font-semibold text-slate-200 hover:border-cyan-400 cursor-pointer"
          >
            Try Instant Demo Student
          </button>
        </div>
      </div>
    );
  }

  const nextLevel = LEVEL_THRESHOLDS.find((l) => l.level === user.currentLevel + 1);
  const currentThreshold = LEVEL_THRESHOLDS.find((l) => l.level === user.currentLevel)?.minXp ?? 0;
  const xpProgressPct = nextLevel
    ? Math.min(100, Math.round(((user.xpPoints - currentThreshold) / (nextLevel.minXp - currentThreshold)) * 100))
    : 100;

  const recommendedTopics = ALL_TOPICS.filter((t) => !user.completedTopicIds.includes(t.id)).slice(0, 3);

  // Build 28-day GitHub-style streak heatmap
  const calendarDays = Array.from({ length: 28 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (27 - idx));
    const iso = d.toISOString().slice(0, 10);
    return { iso, active: streakDates.includes(iso) };
  });

  return (
    <div className="flex flex-col lg:flex-row min-h-[calc(100vh-4rem)]">
      <DashboardSidebar />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-8 max-w-6xl">
        {isAdmin && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-500/30 bg-cyan-950/25 px-4 py-3 text-xs">
            <span className="text-cyan-200">
              Currently signed in with <span className="font-semibold">Admin</span> session (@{user.username}).
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={loginDemoStudent}
                className="rounded-lg bg-cyan-500/20 border border-cyan-400/40 px-3 py-1.5 font-semibold text-cyan-200 hover:bg-cyan-500/30 cursor-pointer"
              >
                Switch to Demo Student (@aarav_dev)
              </button>
              <Link
                to="/admin"
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-semibold text-slate-200 hover:text-white"
              >
                Admin Console →
              </Link>
            </div>
          </div>
        )}

        {/* Top Greeting & XP Bar */}
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-cyan-400">
                Level {user.currentLevel} · {user.levelTitle}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                Welcome back, {user.fullName}
              </h1>
            </div>
            <div className="flex items-center gap-5 font-mono tabular-nums">
              <div className="text-right">
                <span className="text-xs text-slate-400 block">Total XP</span>
                <span className="text-xl font-bold text-cyan-400">{user.xpPoints}</span>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-400 block">Streak</span>
                <span className="inline-flex items-center gap-1 text-xl font-bold text-amber-400">
                  <Flame className="h-5 w-5" />
                  {user.streakDays}d
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span>XP Progression</span>
              <span className="font-mono tabular-nums">
                {nextLevel ? `${user.xpPoints} / ${nextLevel.minXp} XP to ${nextLevel.title}` : 'Max Rank Reached'}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-300"
                style={{ width: `${xpProgressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-5">
            <p className="text-xs text-slate-400">Completed Lessons</p>
            <p className="mt-2 font-mono text-2xl font-bold text-white tabular-nums">
              {user.completedTopicIds.length} <span className="text-xs text-slate-500">/ {ALL_TOPICS.length}</span>
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-5">
            <p className="text-xs text-slate-400">Quiz Avg Score</p>
            <p className="mt-2 font-mono text-2xl font-bold text-cyan-400 tabular-nums">
              {user.averageQuizScore}%
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-5">
            <p className="text-xs text-slate-400">DevSpace Steps</p>
            <p className="mt-2 font-mono text-2xl font-bold text-violet-400 tabular-nums">
              {user.completedProjectSteps.length}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-5">
            <p className="text-xs text-slate-400">Unlocked Badges</p>
            <p className="mt-2 font-mono text-2xl font-bold text-amber-400 tabular-nums">
              {user.unlockedAchievementCodes.length} <span className="text-xs text-slate-500">/ 8</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Enrolled Courses Progress */}
          <section className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0B1120] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">Course Track Progress</h2>
              <Link to="/learn" className="text-xs font-medium text-cyan-400 hover:text-cyan-300">
                Open Curriculum →
              </Link>
            </div>

            <div className="space-y-4">
              {COURSES.map((c) => {
                const done = user.completedTopicIds.filter((id) => id.startsWith(c.slug)).length;
                const pct = Math.round((done / c.totalTopics) * 100);
                return (
                  <Link
                    key={c.slug}
                    to={`/learn/${c.slug}`}
                    className="block rounded-xl border border-slate-800/80 bg-[#060913] p-4 hover:border-slate-600 transition-colors"
                  >
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="font-semibold text-white">{c.title}</span>
                      <span className="font-mono text-xs text-slate-400 tabular-nums">
                        {done}/{c.totalTopics} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Daily Missions & Streak Calendar */}
          <section className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-white">Daily Missions</h2>
              {loading ? (
                <div className="h-28 animate-pulse rounded-lg bg-slate-900" />
              ) : (
                <div className="space-y-3">
                  {missions.map((m) => (
                    <div key={m.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#060913] px-3.5 py-2.5 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 ${m.completed ? 'text-emerald-400' : 'text-slate-600'}`}
                        />
                        <span className={m.completed ? 'text-slate-200 line-through' : 'text-slate-200'}>
                          {m.title}
                        </span>
                      </div>
                      <span className="font-mono text-cyan-400 shrink-0">+{m.xpReward} XP</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-white">28-Day Coding Streak</h2>
                <span className="font-mono text-xs text-amber-400">{user.streakDays} active days</span>
              </div>
              <div className="grid grid-cols-7 gap-2 pt-1">
                {calendarDays.map((day) => (
                  <div
                    key={day.iso}
                    title={day.iso}
                    className={`h-6 rounded ${
                      day.active ? 'bg-emerald-500/80 border border-emerald-400/50' : 'bg-slate-800/70'
                    }`}
                  />
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* Recommended Next Lessons & Recent Quiz History */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">Recommended Next Chapters</h2>
            <div className="space-y-2.5">
              {recommendedTopics.map((t) => (
                <Link
                  key={t.id}
                  to={`/learn/${t.courseSlug}/${t.slug}`}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#060913] px-4 py-3 hover:border-cyan-500/40 transition-colors"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{t.title}</p>
                    <p className="text-xs text-slate-400">{t.moduleTitle} · +{t.xpReward} XP</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-cyan-400" />
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">Recent Quiz Activity</h2>
              <Link to="/arena" className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400">
                <Swords className="h-3.5 w-3.5" />
                <span>Enter Arena</span>
              </Link>
            </div>
            {attempts.length === 0 ? (
              <p className="text-xs text-slate-400">
                You haven&apos;t submitted a topic quiz yet. Open any chapter and click Attempt Quiz!
              </p>
            ) : (
              <div className="space-y-2.5">
                {attempts.slice(0, 4).map((a) => (
                  <div key={a.id} className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#060913] px-4 py-3 text-xs">
                    <div>
                      <p className="font-semibold text-white">{a.topicTitle}</p>
                      <p className="text-slate-400">{new Date(a.submittedAt).toLocaleDateString()}</p>
                    </div>
                    <span className={`font-mono font-bold tabular-nums ${a.passed ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {a.percentage}% ({a.score} pts)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
