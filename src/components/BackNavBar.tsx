import { ArrowLeft, Search } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getSmartBackInfo, performSmartBack } from '../utils/navigationHistory';

export function BackNavBar() {
  const location = useLocation();
  const navigate = useNavigate();

  if (location.pathname === '/') return null;

  const { target, label, learnResumeUrl, learnResumeLabel } = getSmartBackInfo(
    location.pathname,
    location.search
  );

  return (
    <div className="border-b border-white/8 bg-[#090D16]/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => performSmartBack(target, navigate)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#0D1322] px-3 py-1.5 text-xs font-semibold text-white hover:border-cyan-400 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-cyan-400" />
            <span>{label}</span>
          </button>

          {learnResumeUrl && learnResumeLabel && (
            <Link
              to={learnResumeUrl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#07090E] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-lime-400/50 hover:text-lime-300 transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="h-3 w-3 text-lime-400" />
              <span>{learnResumeLabel}</span>
            </Link>
          )}
        </div>

        <Link
          to="/"
          className="hidden sm:inline-block text-xs font-medium text-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
