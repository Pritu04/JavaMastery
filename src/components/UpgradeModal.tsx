import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Crown, Lock, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ALL_TOPICS } from '../data/curriculum';
import { DEVSPACE_PROJECTS } from '../data/projects/devspaceProjects';

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  reason?: 'pro-chapter' | 'free-limit-reached' | 'pro-project' | 'pro-quiz';
  targetUrl?: string;
  onUpgraded?: () => void;
}

export function UpgradeModal({
  open,
  onClose,
  title,
  subtitle,
  reason = 'pro-chapter',
  targetUrl = '/learn',
  onUpgraded,
}: UpgradeModalProps) {
  const { isAuthenticated, upgradeToPro } = useAuth();
  const navigate = useNavigate();
  const [billingMode, setBillingMode] = useState<'monthly' | 'lifetime'>('monthly');
  const [upgrading, setUpgrading] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const badgeText =
    reason === 'free-limit-reached'
      ? 'Free Preview Completed (3/3 Lessons)'
      : reason === 'pro-project'
        ? 'DevSpace Pro Step'
        : reason === 'pro-quiz'
          ? 'Pro Topic Assessment'
          : 'Pro Lesson Locked';

  const heading = title || 'Continue Learning with JavaMastery Pro';
  const desc =
    subtitle ||
    'You have explored our free preview! Upgrade to the Pro Full-Stack Pass to unlock all chapters, quizzes, and step-by-step Spring Boot + React projects.';

  const handleContinuePaid = async () => {
    if (!isAuthenticated) {
      onClose();
      navigate(
        `/auth?mode=register&plan=pro&billing=${billingMode}&next=${encodeURIComponent(targetUrl)}`
      );
      return;
    }

    setUpgrading(true);
    try {
      await upgradeToPro(billingMode);
      onClose();
      if (onUpgraded) {
        onUpgraded();
      } else if (targetUrl) {
        navigate(targetUrl);
      }
    } catch {
      // Handled via AuthContext notification
    } finally {
      setUpgrading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 dark:bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-lime-500/40 dark:border-lime-400/40 bg-white dark:bg-[#0B1120] p-6 sm:p-8 shadow-2xl space-y-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close upgrade prompt"
          className="absolute right-4 top-4 rounded-lg border border-slate-200 bg-slate-100 p-1.5 text-slate-500 hover:text-slate-900 dark:border-slate-800 dark:bg-[#07090E] dark:text-slate-400 dark:hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="space-y-2 pr-6">
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-lime-500/35 bg-lime-50 px-2.5 py-1 text-[11px] font-semibold text-lime-800 dark:border-lime-400/30 dark:bg-lime-400/10 dark:text-lime-300">
            <Crown className="h-3.5 w-3.5" />
            <span>{badgeText}</span>
          </div>
          <h2 id="upgrade-modal-title" className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {heading}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{desc}</p>
        </div>

        {/* Billing Cycle Selector */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#07090E] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-lime-700 dark:text-lime-400 flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Pro Full-Stack Pass</span>
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {billingMode === 'monthly' ? '$19' : '$129'}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {billingMode === 'monthly' ? 'per month · cancel anytime' : 'one-time lifetime access'}
                </span>
              </div>
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#0B1120]">
              <button
                type="button"
                onClick={() => setBillingMode('monthly')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  billingMode === 'monthly'
                    ? 'bg-lime-500 text-slate-950 dark:bg-lime-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingMode('lifetime')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  billingMode === 'lifetime'
                    ? 'bg-lime-500 text-slate-950 dark:bg-lime-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Lifetime
              </button>
            </div>
          </div>

          <ul className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-3 text-xs text-slate-700 dark:text-slate-300">
            <li className="flex items-start gap-2">
              <Check className="h-4 w-4 text-lime-600 dark:text-lime-400 shrink-0 mt-0.5" />
              <span>All {ALL_TOPICS.length} Core Java, Spring Boot, SQL &amp; React chapters with Deep Dive traces</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="h-4 w-4 text-lime-600 dark:text-lime-400 shrink-0 mt-0.5" />
              <span>All {DEVSPACE_PROJECTS.length} guided Spring Boot + MySQL + React projects (33 steps each)</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="h-4 w-4 text-lime-600 dark:text-lime-400 shrink-0 mt-0.5" />
              <span>Unlimited chapter assessments, IntelliJ exports &amp; BattleZone certificates</span>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            disabled={upgrading}
            onClick={handleContinuePaid}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-lime-500 hover:bg-lime-400 dark:bg-lime-400 dark:hover:bg-lime-300 px-5 py-3 text-sm font-semibold text-slate-950 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Lock className="h-4 w-4" />
            <span>
              {upgrading
                ? 'Activating Pro Pass...'
                : isAuthenticated
                  ? `Continue with Pro (${billingMode === 'monthly' ? '$19/mo' : '$129'})`
                  : `Sign Up & Continue Paid (${billingMode === 'monthly' ? '$19/mo' : '$129'})`}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>

          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate(`/auth?mode=login&next=${encodeURIComponent(targetUrl)}`);
              }}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:border-cyan-500 hover:text-slate-950 dark:border-slate-700 dark:bg-[#07090E] dark:text-slate-200 dark:hover:border-cyan-400 dark:hover:text-white transition-colors cursor-pointer"
            >
              Already have a Pro account? Sign In
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors cursor-pointer"
          >
            Stay on Free Preview
          </button>
        </div>
      </div>
    </div>
  );
}
