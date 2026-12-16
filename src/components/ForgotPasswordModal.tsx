import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Lock, Mail, X } from 'lucide-react';
import { api, extractApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface ForgotPasswordModalProps {
  open: boolean;
  onClose: () => void;
  initialEmail?: string;
  roleHint?: 'student' | 'admin' | 'super-admin';
  onSuccess?: (email: string) => void;
}

export function ForgotPasswordModal({
  open,
  onClose,
  initialEmail = '',
  roleHint = 'student',
  onSuccess,
}: ForgotPasswordModalProps) {
  const { notify } = useAuth();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState(initialEmail);
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (open) {
      setEmail(initialEmail);
      setError('');
      setStatusMessage('');
      setRecoveryCode('');
      setNewPassword('');
      setConfirmPassword('');
      setStep('request');
    }
  }, [open, initialEmail]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const minLen = roleHint === 'student' ? 6 : 8;

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStatusMessage('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password/request', { email });
      setStatusMessage(
        data?.message ||
          'Reset request logged! Enter your one-time recovery code from Super Admin (or your server passcode) below.'
      );
      setStep('reset');
    } catch (err) {
      setError(extractApiError(err, 'Could not submit password reset request'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password/reset', {
        email,
        recoveryCode,
        newPassword,
      });
      notify(data?.message || 'Password updated successfully! You can now sign in.', 'success');
      onSuccess?.(email.trim());
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Unable to reset password'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="forgot-password-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0F1624] space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#1463F3] dark:text-sky-400">
              Account Recovery
            </p>
            <h2 id="forgot-password-title" className="font-display text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {step === 'request' ? 'Forgot Password?' : 'Set New Password'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close password recovery dialog"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs dark:border-slate-800 dark:bg-[#070A12]">
          <button
            type="button"
            onClick={() => {
              setStep('request');
              setError('');
            }}
            className={`rounded-lg py-1.5 font-semibold transition-colors cursor-pointer ${
              step === 'request'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#152036] dark:text-white'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            1. Request Reset
          </button>
          <button
            type="button"
            onClick={() => {
              setStep('reset');
              setError('');
            }}
            className={`rounded-lg py-1.5 font-semibold transition-colors cursor-pointer ${
              step === 'reset'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#152036] dark:text-white'
                : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            2. Enter Code &amp; Reset
          </button>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200">
            {error}
          </div>
        )}

        {statusMessage && (
          <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
            <span>{statusMessage}</span>
          </div>
        )}

        {step === 'request' ? (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Enter your registered email address to request a one-time recovery code.
              {roleHint === 'super-admin'
                ? ' As a Super Admin, you can also reset directly in Step 2 using your server SUPER_ADMIN_PASSCODE.'
                : roleHint === 'admin'
                  ? ' Obtain the recovery code from a Super Admin, or use ADMIN_PASSCODE if configured.'
                  : ' Once submitted, your Super Admin can share your one-time recovery code from the Super Admin Console.'}
            </p>

            <div>
              <label htmlFor="fp-request-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="fp-request-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/70 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1463F3] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F52D1] disabled:opacity-50 cursor-pointer transition-colors"
            >
              <span>{submitting ? 'Submitting Request...' : 'Request Recovery Code'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <p className="text-center text-xs text-slate-500 dark:text-slate-400">
              Already have a recovery code or server passcode?{' '}
              <button
                type="button"
                onClick={() => {
                  setStep('reset');
                  setError('');
                }}
                className="font-semibold text-[#1463F3] hover:underline dark:text-sky-400 cursor-pointer"
              >
                Enter it now →
              </button>
            </p>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-3.5">
            <div>
              <label htmlFor="fp-reset-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <input
                id="fp-reset-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="fp-reset-code" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Recovery Code or Authorization Passcode
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="fp-reset-code"
                  type="text"
                  required
                  value={recoveryCode}
                  onChange={(e) => setRecoveryCode(e.target.value)}
                  placeholder={
                    roleHint === 'super-admin'
                      ? 'Recovery code or SUPER_ADMIN_PASSCODE'
                      : roleHint === 'admin'
                        ? 'Recovery code or ADMIN_PASSCODE'
                        : '8-character code from Super Admin'
                  }
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/70 pl-9 pr-3 py-2 text-sm font-mono text-slate-900 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="fp-new-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                New Password ({minLen}+ characters)
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="fp-new-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={minLen}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/70 pl-9 pr-10 py-2 text-sm text-slate-900 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="fp-confirm-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Confirm New Password
              </label>
              <input
                id="fp-confirm-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={minLen}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1463F3] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F52D1] disabled:opacity-50 cursor-pointer transition-colors"
            >
              <span>{submitting ? 'Updating Password...' : 'Update Password & Return to Sign In'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
