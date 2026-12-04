import { ArrowLeft, ChevronRight, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useNavigation } from '../context/NavigationContext';

export function BackNavBar() {
  const {
    visibleBreadcrumbs,
    currentEntry,
    previousEntry,
    canGoBack,
    learnResumeUrl,
    learnResumeLabel,
    goBack,
    jumpToBreadcrumb,
  } = useNavigation();

  if (currentEntry.pathname === '/') return null;

  return (
    <div className="border-b border-slate-200 bg-white/90 backdrop-blur-sm dark:border-white/8 dark:bg-[#090D16]/90">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          {previousEntry && (
            <button
              type="button"
              onClick={goBack}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-cyan-500 hover:text-cyan-700 dark:border-slate-700 dark:bg-[#0D1322] dark:text-white dark:hover:border-cyan-400 dark:hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
              <span>Back to {previousEntry.label}</span>
            </button>
          )}

          {visibleBreadcrumbs.length > 1 && (
            <nav
              aria-label="Breadcrumb history"
              className="hidden md:flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 min-w-0 overflow-hidden"
            >
              {visibleBreadcrumbs.map((crumb, idx) => {
                const isLast = idx === visibleBreadcrumbs.length - 1;
                return (
                  <span key={`${crumb.url}-${idx}`} className="inline-flex items-center gap-1 min-w-0">
                    {idx > 0 && <ChevronRight className="h-3 w-3 text-slate-400 dark:text-slate-600 shrink-0" aria-hidden="true" />}
                    {isLast ? (
                      <span className="truncate max-w-[180px] font-semibold text-slate-800 dark:text-slate-200">
                        {crumb.label}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => jumpToBreadcrumb(crumb.url)}
                        className="truncate max-w-[160px] text-slate-500 hover:text-cyan-700 dark:text-slate-400 dark:hover:text-cyan-300 transition-colors cursor-pointer"
                        title={`Return to ${crumb.label}`}
                      >
                        {crumb.label}
                      </button>
                    )}
                  </span>
                );
              })}
            </nav>
          )}

          {learnResumeUrl && learnResumeLabel && (
            <Link
              to={learnResumeUrl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-lime-500/50 hover:text-lime-700 dark:border-slate-800 dark:bg-[#07090E] dark:text-slate-300 dark:hover:border-lime-400/50 dark:hover:text-lime-300 transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="h-3 w-3 text-lime-600 dark:text-lime-400" />
              <span>{learnResumeLabel}</span>
            </Link>
          )}
        </div>

        <Link
          to="/"
          className="hidden sm:inline-block text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
