import { Link } from 'react-router-dom';
import { Award, Bell, Code2, Flame, Sparkles, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ALL_TOPICS } from '../data/curriculum';
import { DEVSPACE_PROJECTS } from '../data/projects/devspaceProjects';
import { formatRoleLabel } from '../utils/accessControl';
import { getRoleTheme } from '../utils/roleTheme';
import { ChangePasswordCard } from '../components/ChangePasswordCard';

export function ProfilePage() {
  const { user, isAuthenticated, isAdmin, isSuperAdmin } = useAuth();

  if (!isAuthenticated || !user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Developer Profile</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">Sign in to view your verified portfolio stats and unlocked achievements.</p>
        <Link to="/auth" className="inline-block rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300">
          Sign In
        </Link>
      </div>
    );
  }

  const theme = getRoleTheme(user.role);

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8 space-y-6">
      <section className={`rounded-2xl border p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-sm dark:shadow-none ${theme.heroSection}`}>
        <div className="flex items-center gap-4">
          <div className={`h-16 w-16 rounded-2xl border flex items-center justify-center font-display text-2xl font-bold shrink-0 ${theme.sidebarAvatar}`}>
            {user.fullName.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className={`inline-flex items-center gap-1.5 text-xs font-semibold ${theme.heroEyebrow}`}>
              <Sparkles className="h-3.5 w-3.5" />
              <span>{formatRoleLabel(user.role)} Profile · Level {user.currentLevel} ({user.levelTitle})</span>
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">{user.fullName}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
              @{user.username} · {user.email} · {user.planTier ?? 'FREE'} Plan
            </p>
            {(isSuperAdmin || isAdmin) && (
              <div className="mt-2.5 flex flex-wrap gap-3 text-xs">
                {isSuperAdmin && (
                  <Link to="/super-admin" className="font-semibold text-purple-700 dark:text-fuchsia-300 hover:underline">
                    Open Super Admin Console →
                  </Link>
                )}
                {isAdmin && (
                  <Link to="/admin" className="font-semibold text-emerald-700 dark:text-emerald-300 hover:underline">
                    Open Admin Console →
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-3.5 font-mono tabular-nums text-sm">
          <div className="rounded-xl border border-amber-300/90 bg-amber-50/95 px-4 py-2.5 dark:border-amber-400/40 dark:bg-[#23190B]">
            <span className="text-[11px] font-sans font-medium text-amber-800 dark:text-amber-200 block">XP</span>
            <span className="text-xl font-bold text-amber-700 dark:text-amber-300">{user.xpPoints}</span>
          </div>
          <div className="rounded-xl border border-orange-300/90 bg-orange-50/95 px-4 py-2.5 dark:border-orange-400/40 dark:bg-[#24130C]">
            <span className="text-[11px] font-sans font-medium text-orange-800 dark:text-orange-200 block">Streak</span>
            <span className="inline-flex items-center gap-1 text-xl font-bold text-orange-700 dark:text-orange-300">
              <Flame className="h-4 w-4 text-orange-600 dark:text-orange-400" />
              {user.streakDays}d
            </span>
          </div>
        </div>
      </section>

      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs shadow-xs dark:shadow-none ${theme.notificationCard}`}>
        <div className="flex items-center gap-3 min-w-0">
          <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${theme.notificationIcon}`}>
            <Bell className="h-4 w-4" />
          </span>
          <p className="font-medium leading-snug">
            Profile Summary: {user.completedTopicIds.length} of {ALL_TOPICS.length} chapters completed · {user.unlockedAchievementCodes.length} badges unlocked.
          </p>
        </div>
        <Link
          to={isSuperAdmin ? '/super-admin' : isAdmin ? '/admin' : '/dashboard'}
          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${theme.notificationAction}`}
        >
          Open Dashboard
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-amber-300/90 bg-gradient-to-br from-amber-50 to-orange-50/85 p-5 shadow-xs dark:shadow-none dark:border-amber-500/40 dark:from-[#291707] dark:to-[#27110D]">
          <div className="flex items-center gap-2 text-xs font-medium text-amber-800 dark:text-amber-200 mb-2">
            <Award className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span>Curriculum Progress</span>
          </div>
          <p className="font-mono text-2xl font-bold text-amber-700 dark:text-amber-300 tabular-nums">
            {user.completedTopicIds.length} / {ALL_TOPICS.length}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">Topics completed</p>
        </div>

        <div className="rounded-xl border border-sky-300/90 bg-gradient-to-br from-sky-50 to-indigo-50/85 p-5 shadow-xs dark:shadow-none dark:border-sky-500/40 dark:from-[#08203A] dark:to-[#0E1838]">
          <div className="flex items-center gap-2 text-xs font-medium text-sky-800 dark:text-sky-200 mb-2">
            <Trophy className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            <span>BattleZone Record</span>
          </div>
          <p className="font-mono text-2xl font-bold text-sky-700 dark:text-sky-300 tabular-nums">
            {user.competitionsWon} Wins
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{user.competitionsPlayed} matches played</p>
        </div>

        <div className="rounded-xl border border-emerald-300/90 bg-gradient-to-br from-emerald-50 to-teal-50/85 p-5 shadow-xs dark:shadow-none dark:border-emerald-500/40 dark:from-[#07261D] dark:to-[#082228]">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-800 dark:text-emerald-200 mb-2">
            <Code2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>DevSpace Progress</span>
          </div>
          <p className="font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
            {user.completedProjectSteps.length} Steps
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">Across {DEVSPACE_PROJECTS.length} industry apps</p>
        </div>
      </div>

      <ChangePasswordCard />
    </div>
  );
}
