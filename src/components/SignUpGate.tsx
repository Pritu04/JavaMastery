import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Lock, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface SignUpGateProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
  highlights?: string[];
}

export function SignUpGate({
  children,
  title = 'Create a Free Account to Continue',
  description = 'Sign up free to unlock all courses, Technical & HR placement interview questions, downloadable PDF study packs, and project defense guides.',
  highlights = [
    'Technical & HR round placement interview questions with model answers',
    'One-click A4 PDF downloads for offline interview revision',
    'Project-specific Viva & Architecture Q&A to prove hands-on ownership',
    'Interactive lessons, live code runner, XP progress, and quizzes',
  ],
}: SignUpGateProps) {
  const { isAuthenticated, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <div className="mx-auto h-10 w-10 rounded-full border-2 border-lime-600 dark:border-lime-400 border-t-transparent animate-spin" />
        <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">Verifying your session...</p>
      </div>
    );
  }

  if (isAuthenticated) {
    return <>{children}</>;
  }

  const nextUrl = encodeURIComponent(`${location.pathname}${location.search}`);

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:shadow-none dark:border-slate-800 dark:bg-[#0F1624] p-7 sm:p-10 space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 text-sky-600 dark:border-sky-400/35 dark:bg-sky-400/10 dark:text-sky-400 shrink-0">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-sky-600 dark:text-sky-400">Member Access · Sign Up Required</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              {title}
            </h1>
          </div>
        </div>

        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">{description}</p>

        <ul className="space-y-2.5 border-y border-slate-200 dark:border-slate-800 py-5 text-sm text-slate-700 dark:text-slate-200">
          {highlights.map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={`/auth?mode=register&next=${nextUrl}`}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-6 py-3 text-sm font-semibold text-white hover:bg-sky-500 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="h-4 w-4" />
            <span>Sign Up Free to Unlock</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to={`/auth?mode=login&next=${nextUrl}`}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-700 hover:border-sky-500 hover:text-slate-950 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-200 dark:hover:border-sky-400 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <span>Already have an account? Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
