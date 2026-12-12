import { Link, useLocation } from 'react-router-dom';
import { Award, BookOpen, Code2, Crown, LayoutDashboard, Shield, Swords, Trophy, User, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatPortalRoleLabel } from '../utils/accessControl';

export function DashboardSidebar() {
  const location = useLocation();
  const { user, isAdmin, isSuperAdmin } = useAuth();

  const items = [
    { to: '/profile', label: 'My Profile', icon: User },
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/learn', label: 'My Courses', icon: BookOpen },
    { to: '/arena', label: 'BattleZone', icon: Swords },
    { to: '/projects', label: 'DevSpace Projects', icon: Code2 },
    { to: '/achievements', label: 'Achievements', icon: Award },
    { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
    { to: '/community', label: 'Community', icon: Users },
  ];

  if (isAdmin) {
    items.push({ to: '/admin', label: 'Faculty / Admin', icon: Shield });
  }
  if (isSuperAdmin) {
    items.push({ to: '/super-admin', label: 'Super Admin', icon: Crown });
  }

  return (
    <aside className="w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#080C18] p-4 lg:p-6">
      {user && (
        <div className="mb-6 pb-5 border-b border-slate-200 dark:border-slate-800/80">
          <p className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">{user.fullName}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            @{user.username} · {formatPortalRoleLabel(user.role)}
          </p>
          <p className="text-xs font-mono text-cyan-700 dark:text-cyan-400 mt-2 tabular-nums">
            Level {user.currentLevel} · {user.xpPoints} XP · {user.streakDays}d Streak
          </p>
        </div>
      )}

      <nav aria-label="Student workspace" className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
        {items.map((item) => {
          const active = location.pathname === item.to;
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-sky-50 text-sky-700 border border-sky-200 dark:bg-blue-600/15 dark:text-cyan-300 dark:border-blue-500/30'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-100 border border-transparent'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
