import { useSearchParams } from 'react-router-dom';
import { PortalRoleKey, RoleAuthPortal } from '../components/RoleAuthPortal';

export function AuthPage() {
  const [searchParams] = useSearchParams();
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
      <div className="w-full max-w-md">
        <RoleAuthPortal
          defaultRole={defaultRole}
          defaultMode={defaultMode}
          planParam={planParam}
          billingParam={billingParam}
          safeNext={safeNext}
        />
      </div>
    </div>
  );
}
