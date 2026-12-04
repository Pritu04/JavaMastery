import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronDown, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigation } from '../context/NavigationContext';
import { COURSES } from '../data/curriculum';
import { PROGRAMMING_ASSIGNMENTS } from '../data/curriculum/practicePrograms';

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { canGoBack, previousEntry, goBack } = useNavigation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [learnOpen, setLearnOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07090E]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Back button (when navigating history) + single clean wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          {canGoBack && previousEntry && (
            <button
              type="button"
              onClick={goBack}
              title={`Back to ${previousEntry.label}`}
              aria-label={`Back to ${previousEntry.label}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#111723] px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-lime-400/60 hover:text-lime-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-lime-400" />
              <span>Back</span>
            </button>
          )}
          <Link
            to="/"
            className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 rounded"
          >
            JavaMastery
          </Link>
        </div>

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
                isActive('/learn') ? 'text-lime-400' : 'text-slate-300 hover:text-white'
              }`}
            >
              <span>Learn</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </button>

            {learnOpen && (
              <div className="absolute left-0 top-full w-72 rounded-xl border border-white/10 bg-[#0D111A] p-2 shadow-2xl">
                {COURSES.map((c) => (
                  <Link
                    key={c.slug}
                    to={`/learn/${c.slug}`}
                    onClick={() => setLearnOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-white/5 hover:text-white"
                  >
                    {c.title} <span className="text-xs text-slate-400">· {c.totalTopics} Topics</span>
                  </Link>
                ))}
                <div className="my-1.5 border-t border-white/10" />
                <Link
                  to="/learn?tab=internship"
                  onClick={() => setLearnOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm text-amber-300 hover:bg-white/5 hover:text-white"
                >
                  12-Week Internship <span className="text-xs text-slate-400">· 10 Phases</span>
                </Link>
                <Link
                  to="/learn?tab=assignments"
                  onClick={() => setLearnOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm text-cyan-300 hover:bg-white/5 hover:text-white"
                >
                  Programming Assignments <span className="text-xs text-slate-400">· {PROGRAMMING_ASSIGNMENTS.length} Tasks</span>
                </Link>
                <Link
                  to="/learn?tab=programs"
                  onClick={() => setLearnOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm text-lime-300 hover:bg-white/5 hover:text-white"
                >
                  Logic Programs <span className="text-xs text-slate-400">· Even/Odd, Fibonacci</span>
                </Link>
                <Link
                  to="/learn?tab=patterns"
                  onClick={() => setLearnOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm text-emerald-300 hover:bg-white/5 hover:text-white"
                >
                  Pattern Programming Lab <span className="text-xs text-slate-400">· 12 Patterns</span>
                </Link>
              </div>
            )}
          </div>

          <Link
            to="/arena"
            className={`py-2 transition-colors whitespace-nowrap shrink-0 ${
              isActive('/arena') ? 'text-lime-400' : 'text-slate-300 hover:text-white'
            }`}
          >
            Coding Arena
          </Link>
          <Link
            to="/projects"
            className={`py-2 transition-colors whitespace-nowrap shrink-0 ${
              isActive('/projects') ? 'text-lime-400' : 'text-slate-300 hover:text-white'
            }`}
          >
            Projects
          </Link>
          <Link
            to="/leaderboard"
            className={`py-2 transition-colors whitespace-nowrap shrink-0 ${
              isActive('/leaderboard') ? 'text-lime-400' : 'text-slate-300 hover:text-white'
            }`}
          >
            Leaderboard
          </Link>
          <Link
            to="/community"
            className={`py-2 transition-colors whitespace-nowrap shrink-0 ${
              isActive('/community') ? 'text-lime-400' : 'text-slate-300 hover:text-white'
            }`}
          >
            Community
          </Link>
        </nav>

        {/* Zone 3: Single Primary Action / Account */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <div className="hidden lg:flex items-center gap-4">
              <Link
                to={isAdmin ? '/admin' : '/dashboard'}
                className="text-sm font-medium text-slate-200 hover:text-lime-400 transition-colors whitespace-nowrap shrink-0"
              >
                {isAdmin ? 'Admin Console' : 'Dashboard'}
              </Link>
              <Link
                to={isAdmin ? '/dashboard' : '/admin'}
                className="text-xs font-medium text-slate-400 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
              >
                {isAdmin ? 'Student View' : 'Admin'}
              </Link>
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="rounded-lg border border-white/15 bg-[#111723] px-3.5 py-2 text-xs font-semibold text-white hover:border-lime-400/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
              to="/auth?mode=register&next=%2Flearn"
              className="hidden lg:inline-flex items-center justify-center rounded-lg bg-lime-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-lime-300 transition-colors whitespace-nowrap shrink-0"
            >
              Get Started
            </Link>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex lg:hidden items-center justify-center rounded-lg border border-white/10 p-2 text-slate-200 hover:bg-white/5"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#0B0F17] px-4 py-4 space-y-1">
          {[
            { to: '/', label: 'Home' },
            { to: '/learn', label: 'Syllabus & Notes' },
            { to: '/learn?tab=internship', label: '12-Week Internship (10 Phases)' },
            { to: '/learn?tab=assignments', label: 'Programming Assignments' },
            { to: '/learn?tab=programs', label: 'Logic Programs (Even/Odd, Fibonacci)' },
            { to: '/learn?tab=patterns', label: 'Pattern Programming Lab' },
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
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/5"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-3 border-t border-white/10">
            {user ? (
              <div className="flex items-center justify-between px-3 py-2">
                <Link to="/profile" onClick={() => setMobileOpen(false)} className="text-sm font-semibold text-lime-400">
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
                to="/auth?mode=register&next=%2Flearn"
                onClick={() => setMobileOpen(false)}
                className="block w-full rounded-lg bg-lime-400 px-4 py-2.5 text-center text-sm font-semibold text-slate-950"
              >
                Get Started
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
