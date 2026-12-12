import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { COURSES } from '../data/curriculum';
import { PROGRAMMING_ASSIGNMENTS } from '../data/curriculum/practicePrograms';
import { formatPortalRoleLabel } from '../utils/accessControl';
import { ThemeToggle } from './ThemeToggle';

export function Navbar() {
  const { user, isAdmin, isSuperAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [learnOpen, setLearnOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#090D16]/95 transition-colors duration-150">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single clean wordmark */}
        <Link
          to="/"
          className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:focus-visible:ring-sky-400 rounded"
        >
          JavaMastery
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        {user ? (
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7 text-sm font-medium">
            <div
              className="relative"
              onMouseEnter={() => setLearnOpen(true)}
              onMouseLeave={() => setLearnOpen(false)}
            >
              <button
                type="button"
                onClick={() => navigate('/learn')}
                className={`flex items-center gap-1 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive('/learn')
                    ? 'text-sky-600 dark:text-sky-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <span>Modules</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-70" />
              </button>

              {learnOpen && (
                <div className="absolute left-0 top-full w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-800 dark:bg-[#0F1624] dark:shadow-2xl">
                  {COURSES.map((c) => (
                    <Link
                      key={c.slug}
                      to={`/learn/${c.slug}`}
                      onClick={() => setLearnOpen(false)}
                      className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-slate-800/70 dark:hover:text-white"
                    >
                      {c.title} <span className="text-xs text-slate-500 dark:text-slate-400">· {c.totalTopics} Topics</span>
                    </Link>
                  ))}
                  <div className="my-1.5 border-t border-slate-200 dark:border-slate-800" />
                  <Link
                    to="/learn?tab=internship"
                    onClick={() => setLearnOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-amber-700 hover:bg-slate-100 hover:text-amber-900 dark:text-amber-300 dark:hover:bg-slate-800/70 dark:hover:text-white"
                  >
                    12-Week Internship <span className="text-xs text-slate-500 dark:text-slate-400">· 10 Phases</span>
                  </Link>
                  <Link
                    to="/learn?tab=assignments"
                    onClick={() => setLearnOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-sky-700 hover:bg-slate-100 hover:text-sky-900 dark:text-sky-300 dark:hover:bg-slate-800/70 dark:hover:text-white"
                  >
                    Assignments <span className="text-xs text-slate-500 dark:text-slate-400">· {PROGRAMMING_ASSIGNMENTS.length} Tasks</span>
                  </Link>
                  <Link
                    to="/learn?tab=programs"
                    onClick={() => setLearnOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-emerald-700 hover:bg-slate-100 hover:text-emerald-900 dark:text-emerald-300 dark:hover:bg-slate-800/70 dark:hover:text-white"
                  >
                    Logic &amp; Pattern Labs <span className="text-xs text-slate-500 dark:text-slate-400">· Interactive</span>
                  </Link>
                </div>
              )}
            </div>

            <Link
              to="/projects"
              className={`py-2 transition-colors whitespace-nowrap shrink-0 ${
                isActive('/projects')
                  ? 'text-sky-600 dark:text-sky-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Projects
            </Link>
            <Link
              to="/arena"
              className={`py-2 transition-colors whitespace-nowrap shrink-0 ${
                isActive('/arena')
                  ? 'text-sky-600 dark:text-sky-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Coding Arena
            </Link>
            <Link
              to="/interview"
              className={`py-2 transition-colors whitespace-nowrap shrink-0 ${
                isActive('/interview')
                  ? 'text-sky-600 dark:text-sky-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Interview Prep
            </Link>
            <Link
              to="/leaderboard"
              className={`py-2 transition-colors whitespace-nowrap shrink-0 ${
                isActive('/leaderboard')
                  ? 'text-sky-600 dark:text-sky-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Leaderboard
            </Link>
          </nav>
        ) : (
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7 text-sm font-medium">
            <a
              href="/#intro"
              className="py-2 text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="/#plans"
              className="py-2 text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Plans
            </a>
            <Link
              to="/auth?mode=register&role=student"
              className="py-2 text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Student
            </Link>
            <Link
              to="/auth?mode=register&role=admin"
              className="py-2 text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Faculty / Admin
            </Link>
            <Link
              to="/auth?mode=register&role=super-admin"
              className="py-2 text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Super Admin
            </Link>
          </nav>
        )}

        {/* Zone 3: Theme Toggle + Single Primary Action / Account */}
        <div className="flex items-center gap-2.5 shrink-0">
          <ThemeToggle />

          {user ? (
            <div className="hidden lg:flex items-center gap-3">
              <Link
                to={isSuperAdmin ? '/super-admin' : isAdmin ? '/admin' : '/dashboard'}
                className="text-sm font-medium text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
              >
                {isSuperAdmin ? 'Super Admin' : isAdmin ? 'Faculty / Admin' : 'Dashboard'}
              </Link>
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-900 hover:border-sky-500/60 dark:border-slate-700 dark:bg-[#0F1624] dark:text-white dark:hover:border-sky-400/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                @{user.username} · {formatPortalRoleLabel(user.role)}
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign out
              </button>
            </div>
          ) : (
            <Link
              to="/auth?mode=login"
              className="hidden lg:inline-flex items-center justify-center rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </Link>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex lg:hidden items-center justify-center rounded-lg border border-slate-300 p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800/60 cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1 dark:border-slate-800 dark:bg-[#0B101B]">
          {(user
            ? [
                { to: '/profile', label: 'My Profile' },
                { to: '/dashboard', label: 'Dashboard' },
                { to: '/learn', label: 'Course Modules' },
                { to: '/projects', label: 'DevSpace Projects' },
                { to: '/arena', label: 'Coding Arena' },
                { to: '/interview', label: 'Interview Prep & PDFs' },
                { to: '/leaderboard', label: 'Leaderboard' },
                { to: '/achievements', label: 'Achievements' },
                { to: '/community', label: 'Community' },
                ...(isAdmin ? [{ to: '/admin', label: 'Faculty / Admin Console' }] : []),
                ...(isSuperAdmin ? [{ to: '/super-admin', label: 'Super Admin Console' }] : []),
              ]
            : [
                { to: '/', label: 'Overview & Registration' },
                { to: '/auth?mode=register&role=student', label: 'Student Sign Up' },
                { to: '/auth?mode=register&role=admin', label: 'Faculty / Admin Sign Up' },
                { to: '/auth?mode=register&role=super-admin', label: 'Super Admin Sign Up' },
              ]
          ).map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/60"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            {user ? (
              <div className="flex items-center justify-between px-3 py-2">
                <Link to="/profile" onClick={() => setMobileOpen(false)} className="text-sm font-semibold text-sky-600 dark:text-sky-400">
                  @{user.username} ({user.xpPoints} XP)
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                    navigate('/');
                  }}
                  className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <Link
                to="/auth?mode=register"
                onClick={() => setMobileOpen(false)}
                className="block w-full rounded-lg bg-sky-600 px-4 py-2.5 text-center text-sm font-semibold text-white dark:bg-sky-400 dark:text-slate-950"
              >
                Sign Up Free
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
