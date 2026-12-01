import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [learnOpen, setLearnOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060913]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single clean wordmark */}
        <Link
          to="/"
          className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded"
        >
          JavaMastery
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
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
                isActive('/learn') ? 'text-cyan-400' : 'text-slate-300 hover:text-white'
              }`}
            >
              <span>Learn</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </button>

            {learnOpen && (
              <div className="absolute left-0 top-full w-60 rounded-xl border border-slate-800 bg-[#0B1120] p-2 shadow-2xl">
                <Link
                  to="/learn/core-java"
                  onClick={() => setLearnOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-slate-800/70 hover:text-white"
                >
                  Core Java <span className="text-xs text-slate-400">· 35 Topics</span>
                </Link>
                <Link
                  to="/learn/advanced-java"
                  onClick={() => setLearnOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-slate-800/70 hover:text-white"
                >
                  Advanced Java <span className="text-xs text-slate-400">· 30 Topics</span>
                </Link>
                <Link
                  to="/learn/sql"
                  onClick={() => setLearnOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-slate-800/70 hover:text-white"
                >
                  SQL & MySQL <span className="text-xs text-slate-400">· 24 Topics</span>
                </Link>
                <Link
                  to="/learn/react-js"
                  onClick={() => setLearnOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-slate-800/70 hover:text-white"
                >
                  React JS <span className="text-xs text-slate-400">· 24 Topics</span>
                </Link>
              </div>
            )}
          </div>

          <Link
            to="/arena"
            className={`py-2 transition-colors whitespace-nowrap shrink-0 ${
              isActive('/arena') ? 'text-cyan-400' : 'text-slate-300 hover:text-white'
            }`}
          >
            Coding Arena
          </Link>
          <Link
            to="/projects"
            className={`py-2 transition-colors whitespace-nowrap shrink-0 ${
              isActive('/projects') ? 'text-cyan-400' : 'text-slate-300 hover:text-white'
            }`}
          >
            Projects
          </Link>
          <Link
            to="/leaderboard"
            className={`py-2 transition-colors whitespace-nowrap shrink-0 ${
              isActive('/leaderboard') ? 'text-cyan-400' : 'text-slate-300 hover:text-white'
            }`}
          >
            Leaderboard
          </Link>
          <Link
            to="/community"
            className={`py-2 transition-colors whitespace-nowrap shrink-0 ${
              isActive('/community') ? 'text-cyan-400' : 'text-slate-300 hover:text-white'
            }`}
          >
            Community
          </Link>
        </nav>

        {/* Zone 3: 1 Primary Action / User Account */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <div className="hidden lg:flex items-center gap-4">
              <Link
                to={isAdmin ? '/admin' : '/dashboard'}
                className="text-sm font-medium text-slate-200 hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0"
              >
                {isAdmin ? 'Admin Console' : 'Dashboard'}
              </Link>
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:border-cyan-500/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                @{user.username} · {user.xpPoints} XP
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="text-xs font-medium text-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign out
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="hidden lg:inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
            >
              Login / Register
            </Link>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex lg:hidden items-center justify-center rounded-lg border border-slate-800 p-2 text-slate-200 hover:bg-slate-900"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-[#080D1B] px-4 py-4 space-y-1">
          {[
            { to: '/', label: 'Home' },
            { to: '/learn', label: 'Learn Hub' },
            { to: '/learn/core-java', label: 'Core Java' },
            { to: '/learn/advanced-java', label: 'Advanced Java' },
            { to: '/learn/sql', label: 'SQL' },
            { to: '/learn/react-js', label: 'React JS' },
            { to: '/arena', label: 'Coding Arena' },
            { to: '/projects', label: 'Projects' },
            { to: '/leaderboard', label: 'Leaderboard' },
            { to: '/community', label: 'Community' },
            { to: '/dashboard', label: 'Student Dashboard' },
            { to: '/achievements', label: 'Achievements' },
            { to: '/admin', label: 'Admin Console' },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800/80"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-3 border-t border-slate-800">
            {user ? (
              <div className="flex items-center justify-between px-3 py-2">
                <Link to="/profile" onClick={() => setMobileOpen(false)} className="text-sm font-semibold text-cyan-400">
                  @{user.username} ({user.xpPoints} XP)
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                    navigate('/');
                  }}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMobileOpen(false)}
                className="block w-full rounded-lg bg-blue-600 px-4 py-2.5 text-center text-sm font-semibold text-white"
              >
                Login / Register
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
