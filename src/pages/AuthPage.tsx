import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FlaskConical, ArrowRight } from 'lucide-react';
import { PortalRoleKey, RoleAuthPortal } from '../components/RoleAuthPortal';
import { ForgotPasswordModal } from '../components/ForgotPasswordModal';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const [simRecoveryOpen, setSimRecoveryOpen] = useState(false);

  const modeParam = searchParams.get('mode');
  const roleParam = searchParams.get('role');
  const planParam = searchParams.get('plan');
  const billingParam = searchParams.get('billing') === 'lifetime' ? 'lifetime' : 'monthly';
  const rawNext = searchParams.get('next') ?? '';
  const safeNext =
    rawNext.startsWith('/') && !rawNext.startsWith('//') && !rawNext.startsWith('/auth')
      ? rawNext
      : null;

  const defaultRole: PortalRoleKey =
    roleParam === 'super-admin' ? 'super-admin' : roleParam === 'admin' ? 'admin' : 'student';
  const defaultMode: 'login' | 'register' =
    modeParam === 'register' || modeParam === 'signup' ? 'register' : 'login';

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-[#090D16] px-4 py-12 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-md space-y-4">
        <RoleAuthPortal
          defaultRole={defaultRole}
          defaultMode={defaultMode}
          planParam={planParam}
          billingParam={billingParam}
          safeNext={safeNext}
        />

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0F1624] dark:shadow-none flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <FlaskConical className="h-3.5 w-3.5 text-[#1463F3] dark:text-sky-400 shrink-0" />
              <span>Recovery Flow Quick-Test</span>
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              Verify the email &amp; mobile recovery modal locally without triggering real server SMTP.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSimRecoveryOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-[#1463F3] hover:bg-sky-100 dark:border-sky-500/40 dark:bg-sky-950/40 dark:text-sky-300 dark:hover:bg-sky-900/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Simulate Recovery Modal</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <ForgotPasswordModal
        open={simRecoveryOpen}
        onClose={() => setSimRecoveryOpen(false)}
        roleHint={defaultRole}
        simulationMode
      />
    </div>
  );
}
