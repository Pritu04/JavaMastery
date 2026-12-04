import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Crown, Lock, Shield, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const modeParam = searchParams.get('mode');
  const planParam = searchParams.get('plan');
  const billingParam = searchParams.get('billing') === 'lifetime' ? 'lifetime' : 'monthly';
  const rawNext = searchParams.get('next') ?? '';
  const safeNext =
    rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.startsWith('/auth')
      ? rawNext
      : null;

  const [mode, setMode] = useState<'login' | 'register'>(() =>
    modeParam === 'register' || modeParam === 'signup' ? 'register' : 'login'
  );
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const { user, isAdmin, login, register, loginDemoStudent, upgradeToPro, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (modeParam === 'register' || modeParam === 'signup') {
      setMode('register');
    } else if (modeParam === 'login') {
      setMode('login');
    }
  }, [modeParam]);

  const finishAuthNavigation = async (role: 'ROLE_STUDENT' | 'ROLE_ADMIN') => {
    if (planParam === 'pro' && role !== 'ROLE_ADMIN') {
      await upgradeToPro(billingParam);
    }
    const dest = safeNext || (role === 'ROLE_ADMIN' ? '/admin' : '/learn');
    navigate(dest, { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const u = await login(email, password);
        await finishAuthNavigation(u.role);
      } else {
        const u = await register(username, email, fullName, password);
        await finishAuthNavigation(u.role);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoStudent = async () => {
    setError('');
    setSubmitting(true);
    try {
      const u = await loginDemoStudent();
      await finishAuthNavigation(u.role);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#060913] px-4 py-12 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0B1120] p-6 sm:p-8 shadow-2xl">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold text-white">
            {mode === 'login' ? 'Sign in to JavaMastery' : 'Create Student Account'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            {planParam === 'pro'
              ? `Create your account or sign in to activate Pro Full-Stack Pass (${billingParam === 'lifetime' ? '$129 lifetime' : '$19/mo'}).`
              : safeNext
                ? 'Sign up free or sign in to save XP and continue learning.'
                : 'Track XP, access all tutorials & projects, submit timed quizzes, and save DevSpace progress.'}
          </p>
        </div>

        {planParam === 'pro' ? (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-lime-400/40 bg-lime-400/10 px-3.5 py-2.5 text-xs text-lime-200">
            <Crown className="h-4 w-4 text-lime-400 shrink-0 mt-0.5" />
            <span>
              <strong>Pro Full-Stack Pass Selected</strong> — signing up or signing in activates full access to all 113 chapters and 6 DevSpace projects.
            </span>
          </div>
        ) : safeNext && !user ? (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-cyan-400/30 bg-cyan-950/30 px-3.5 py-2.5 text-xs text-cyan-200">
            <Lock className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
            <span>
              Sign up or sign in to unlock your lesson progress and continue learning.
            </span>
          </div>
        ) : null}

        {user && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-500/30 bg-cyan-950/25 px-3.5 py-2.5 text-xs text-cyan-200">
            <span>
              Signed in as <strong className="text-white">@{user.username}</strong> ({isAdmin ? 'Admin' : 'Student'})
            </span>
            <div className="flex items-center gap-2">
              <Link
                to={safeNext || (isAdmin ? '/admin' : '/learn')}
                className="font-semibold text-cyan-300 hover:underline"
              >
                {safeNext ? 'Continue to Lesson' : isAdmin ? 'Open Admin' : 'Open Courses'}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                Sign out
              </button>
            </div>
          </div>
        )}

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#060913] p-1 border border-slate-800 mb-6">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); }}
            className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'login' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(''); }}
            className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'register' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-lg border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="auth-full-name" className="block text-xs font-medium text-slate-300 mb-1.5">Full Name</label>
                <input
                  id="auth-full-name"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Aarav Mehta"
                  className="w-full rounded-lg border border-slate-700 bg-[#060913] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="auth-username" className="block text-xs font-medium text-slate-300 mb-1.5">Username</label>
                <input
                  id="auth-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  minLength={3}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g., aarav_codes"
                  className="w-full rounded-lg border border-slate-700 bg-[#060913] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300 mb-1.5">Email Address</label>
            <input
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@college.edu"
              className="w-full rounded-lg border border-slate-700 bg-[#060913] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-lg border border-slate-700 bg-[#060913] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {submitting ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-800 space-y-3">
          <button
            type="button"
            disabled={submitting}
            onClick={handleDemoStudent}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-cyan-500/50 hover:text-white transition-colors cursor-pointer"
          >
            <UserCheck className="h-4 w-4 text-cyan-400" />
            <span>Instant Demo Student Sign-In (@aarav_dev)</span>
          </button>

          <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
            <span>Managing competitions or courses?</span>
            <Link to="/admin" className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-medium">
              <Shield className="h-3.5 w-3.5" />
              <span>Admin Console</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
