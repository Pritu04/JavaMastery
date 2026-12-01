import { Link } from 'react-router-dom';
import { Award, Code2, Flame, Trophy } from 'lucide-react';
import { DashboardSidebar } from '../components/DashboardSidebar';
import { useAuth } from '../context/AuthContext';
import { ALL_TOPICS } from '../data/curriculum';
import { DEVSPACE_PROJECTS } from '../data/projects/devspaceProjects';

export function ProfilePage() {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">Developer Profile</h1>
        <p className="text-sm text-slate-300">Sign in to view your verified portfolio stats and unlocked achievements.</p>
        <Link to="/auth" className="inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row min-h-[calc(100vh-4rem)]">
      <DashboardSidebar />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-8 max-w-5xl">
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl border border-cyan-500/40 bg-blue-600/20 flex items-center justify-center font-display text-2xl font-bold text-cyan-300">
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-white">{user.fullName}</h1>
              <p className="text-sm text-slate-400">
                @{user.username} · {user.email}
              </p>
              <p className="text-xs font-medium text-cyan-400 mt-1">
                Level {user.currentLevel} · {user.levelTitle}
              </p>
            </div>
          </div>

          <div className="flex gap-6 font-mono tabular-nums text-sm">
            <div>
              <span className="text-xs text-slate-400 block">XP</span>
              <span className="text-lg font-bold text-cyan-400">{user.xpPoints}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 block">Streak</span>
              <span className="inline-flex items-center gap-1 text-lg font-bold text-amber-400">
                <Flame className="h-4 w-4" />
                {user.streakDays}d
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-5">
            <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
              <Award className="h-4 w-4 text-amber-400" />
              <span>Curriculum Progress</span>
            </div>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">
              {user.completedTopicIds.length} / {ALL_TOPICS.length}
            </p>
            <p className="text-xs text-slate-400 mt-1">Topics completed</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-5">
            <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
              <Trophy className="h-4 w-4 text-cyan-400" />
              <span>BattleZone Record</span>
            </div>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">
              {user.competitionsWon} Wins
            </p>
            <p className="text-xs text-slate-400 mt-1">{user.competitionsPlayed} matches played</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-5">
            <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
              <Code2 className="h-4 w-4 text-violet-400" />
              <span>DevSpace Progress</span>
            </div>
            <p className="font-mono text-2xl font-bold text-white tabular-nums">
              {user.completedProjectSteps.length} Steps
            </p>
            <p className="text-xs text-slate-400 mt-1">Across {DEVSPACE_PROJECTS.length} industry apps</p>
          </div>
        </div>
      </main>
    </div>
  );
}
