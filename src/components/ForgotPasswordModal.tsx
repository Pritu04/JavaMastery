import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { api, extractApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface ForgotPasswordModalProps {
  open: boolean;
  onClose: () => void;
  initialEmail?: string;
  roleHint?: 'student' | 'admin' | 'super-admin';
  onSuccess?: (email: string) => void;
  simulationMode?: boolean;
}

const SIMULATION_ACCOUNT = {
  email: 'aarav.test@javamastery.dev',
  username: 'aarav_test',
  mobileNumber: '+91 98765 43210',
  recoveryPin: '2468',
};

function normalizeMobileDigits(val: string): string {
  return val.replace(/\D+/g, '');
}

function simMobilesMatch(input: string, saved: string): boolean {
  const a = normalizeMobileDigits(input);
  const b = normalizeMobileDigits(saved);
  if (!a || !b) return false;
  if (a === b) return true;
  return a.length >= 10 && b.length >= 10 && a.slice(-10) === b.slice(-10);
}

function createSimulatedCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export function ForgotPasswordModal({
  open,
  onClose,
  initialEmail = '',
  roleHint = 'student',
  onSuccess,
  simulationMode = false,
}: ForgotPasswordModalProps) {
  const { notify } = useAuth();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [verifyTab, setVerifyTab] = useState<'inbuilt' | 'code'>('inbuilt');
  const [identifier, setIdentifier] = useState(initialEmail);
  const [email, setEmail] = useState(initialEmail.includes('@') ? initialEmail : '');
  const [mobileNumber, setMobileNumber] = useState(initialEmail.includes('@') ? '' : initialEmail);
  const [username, setUsername] = useState('');
  const [recoveryPin, setRecoveryPin] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [hasRecoveryPinOnFile, setHasRecoveryPinOnFile] = useState(false);
  const [hasMobileOnFile, setHasMobileOnFile] = useState(true);
  const [simulatedCode, setSimulatedCode] = useState('');
  const [simAttempts, setSimAttempts] = useState(0);

  useEffect(() => {
    if (open) {
      const cleanInit = simulationMode ? SIMULATION_ACCOUNT.email : initialEmail.trim();
      setIdentifier(cleanInit);
      setEmail(cleanInit.includes('@') ? cleanInit : '');
      setMobileNumber(cleanInit && !cleanInit.includes('@') ? cleanInit : '');
      setUsername('');
      setRecoveryPin('');
      setRecoveryCode('');
      setNewPassword('');
      setConfirmPassword('');
      setError('');
      setStatusMessage('');
      setVerifyTab('inbuilt');
      setHasRecoveryPinOnFile(simulationMode);
      setHasMobileOnFile(true);
      setSimulatedCode('');
      setSimAttempts(0);
      setStep('request');
    }
  }, [open, initialEmail, simulationMode]);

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

  const dispatchRecoveryRequest = async (isResend = false) => {
    setError('');
    setStatusMessage('');
    if (isResend) setResending(true);
    else setSubmitting(true);
    try {
      const cleanId = identifier.trim() || email.trim() || mobileNumber.trim();
      if (simulationMode) {
        const matchesEmail = cleanId.toLowerCase() === SIMULATION_ACCOUNT.email;
        const matchesMobile = simMobilesMatch(cleanId, SIMULATION_ACCOUNT.mobileNumber);
        if (!matchesEmail && !matchesMobile) {
          setError(
            `Simulation: Enter ${SIMULATION_ACCOUNT.email} or ${SIMULATION_ACCOUNT.mobileNumber} (or 9876543210) to test account lookup.`
          );
          return;
        }
        const localCode = createSimulatedCode();
        setSimulatedCode(localCode);
        setSimAttempts(0);
        setEmail(SIMULATION_ACCOUNT.email);
        if (matchesMobile) {
          setMobileNumber(cleanId);
        } else if (!mobileNumber) {
          setMobileNumber('');
        }
        setHasMobileOnFile(true);
        setHasRecoveryPinOnFile(true);
        if (!isResend) {
          setVerifyTab('inbuilt');
        }
        setStatusMessage(
          `Simulation verified locally (zero server SMTP). Test Email & Mobile matching below or switch to Recovery Code (${localCode}).`
        );
        setStep('reset');
        return;
      }

      const { data } = await api.post('/auth/forgot-password/request', {
        identifier: cleanId,
        roleHint,
      });
      if (cleanId.includes('@')) {
        setEmail(cleanId);
      } else if (cleanId) {
        setMobileNumber(cleanId);
      }
      const canInbuilt = Boolean(data?.inbuiltVerifyAvailable);
      setHasMobileOnFile(Boolean(data?.hasMobileOnFile));
      setHasRecoveryPinOnFile(Boolean(data?.hasRecoveryPin));
      setVerifyTab(canInbuilt ? 'inbuilt' : 'code');
      setStatusMessage(
        data?.message ||
          'Account located! Complete your password reset below using Inbuilt Verification or your Super Admin recovery code.'
      );
      setStep('reset');
    } catch (err) {
      setError(extractApiError(err, 'Could not find a matching active account'));
    } finally {
      setSubmitting(false);
      setResending(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    await dispatchRecoveryRequest(false);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < minLen) {
      setError(`New password must be at least ${minLen} characters.`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setSubmitting(true);
    try {
      if (simulationMode) {
        if (simAttempts >= 5) {
          setError('Simulation lockout: 5 failed verification attempts reached. Click Find Account to reset the simulation.');
          return;
        }
        if (verifyTab === 'inbuilt') {
          const emailOk = email.trim().toLowerCase() === SIMULATION_ACCOUNT.email;
          const userOk = username.trim().toLowerCase() === SIMULATION_ACCOUNT.username;
          const mobileOk = simMobilesMatch(mobileNumber, SIMULATION_ACCOUNT.mobileNumber);
          const pinOk = !recoveryPin.trim() || recoveryPin.trim() === SIMULATION_ACCOUNT.recoveryPin;
          if (!emailOk || !userOk || !mobileOk || !pinOk) {
            const nextAttempts = simAttempts + 1;
            setSimAttempts(nextAttempts);
            setError(
              nextAttempts >= 5
                ? 'Simulation lockout triggered (429): 5 invalid verification attempts.'
                : `Simulation mismatch (${nextAttempts}/5): check ${SIMULATION_ACCOUNT.email}, @${SIMULATION_ACCOUNT.username}, and ${SIMULATION_ACCOUNT.mobileNumber}.`
            );
            return;
          }
        } else {
          const cleanId = (identifier.trim() || email.trim()).toLowerCase();
          const idOk =
            cleanId === SIMULATION_ACCOUNT.email ||
            simMobilesMatch(identifier.trim() || email.trim(), SIMULATION_ACCOUNT.mobileNumber);
          if (!idOk || !simulatedCode || recoveryCode.trim().toUpperCase() !== simulatedCode) {
            const nextAttempts = simAttempts + 1;
            setSimAttempts(nextAttempts);
            setError(
              !simulatedCode
                ? 'Simulation: click "Generate New Code" first to simulate a local 8-character recovery code.'
                : `Simulation code mismatch (${nextAttempts}/5): expected ${simulatedCode}.`
            );
            return;
          }
        }
        notify('Simulation passed! Email & mobile recovery modal verified without triggering server SMTP.', 'success');
        onClose();
        return;
      }

      const payload =
        verifyTab === 'inbuilt'
          ? {
              identifier: identifier.trim() || email.trim() || mobileNumber.trim(),
              email: email.trim(),
              mobileNumber: mobileNumber.trim(),
              username: username.trim(),
              recoveryPin: recoveryPin.trim(),
              verificationMethod: 'inbuilt',
              newPassword,
            }
          : {
              identifier: identifier.trim() || email.trim() || mobileNumber.trim(),
              email: email.trim(),
              recoveryCode: recoveryCode.trim(),
              newPassword,
            };

      const { data } = await api.post('/auth/forgot-password/reset', payload);
      notify(data?.message || 'Password updated successfully! You can now sign in.', 'success');
      onSuccess?.(email.trim() || identifier.trim());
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
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0F1624] space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#1463F3] dark:text-sky-400">
              {simulationMode ? 'Recovery Simulation Sandbox' : 'Inbuilt Account Recovery'}
            </p>
            <h2 id="forgot-password-title" className="font-display text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {step === 'request' ? 'Forgot Password?' : 'Verify & Set New Password'}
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

        {simulationMode && (
          <div className="rounded-xl border border-amber-300 bg-amber-50/90 px-3.5 py-2.5 text-[11px] text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-100 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold">Local Simulation Mode (No Real Server SMTP)</span>
              <button
                type="button"
                onClick={() => {
                  setIdentifier(SIMULATION_ACCOUNT.email);
                  setEmail(SIMULATION_ACCOUNT.email);
                  setUsername(SIMULATION_ACCOUNT.username);
                  setMobileNumber(SIMULATION_ACCOUNT.mobileNumber);
                  setRecoveryPin(SIMULATION_ACCOUNT.recoveryPin);
                  if (simulatedCode) setRecoveryCode(simulatedCode);
                  setError('');
                }}
                className="font-semibold text-[#1463F3] hover:underline dark:text-sky-300 cursor-pointer whitespace-nowrap"
              >
                Auto-fill Sample
              </button>
            </div>
            <p className="text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
              Test lookup by email (<code className="font-mono">{SIMULATION_ACCOUNT.email}</code>) or phone (<code className="font-mono">{SIMULATION_ACCOUNT.mobileNumber}</code>). Sample username: <code className="font-mono">{SIMULATION_ACCOUNT.username}</code> · PIN: <code className="font-mono">{SIMULATION_ACCOUNT.recoveryPin}</code>
              {simulatedCode ? (
                <>
                  {' '}· Sim Code: <code className="font-mono font-bold">{simulatedCode}</code>
                </>
              ) : null}
            </p>
          </div>
        )}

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
            1. Find Account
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
            2. Verify &amp; Reset
          </button>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200">
            {error}
          </div>
        )}

        {statusMessage && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
            <span>{statusMessage}</span>
          </div>
        )}

        {step === 'request' ? (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Enter your registered <strong>Email ID</strong> or <strong>Mobile Number</strong>. Password recovery works completely inbuilt—no external email or SMS secrets required.
            </p>

            <div>
              <label htmlFor="fp-request-identifier" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Registered Email ID or Mobile Number
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="fp-request-identifier"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="you@example.com or +91 98765 43210"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/70 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1463F3] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0F52D1] disabled:opacity-50 cursor-pointer transition-colors"
            >
              <span>{submitting ? 'Checking Account...' : 'Continue to Password Reset'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <p className="text-center text-xs text-slate-500 dark:text-slate-400">
              Already have a Super Admin recovery code?{' '}
              <button
                type="button"
                onClick={() => {
                  setVerifyTab('code');
                  setStep('reset');
                  setError('');
                }}
                className="font-semibold text-[#1463F3] hover:underline dark:text-sky-400 cursor-pointer"
              >
                Enter code now →
              </button>
            </p>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-3.5">
            {/* Verification Mode Tabs */}
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 text-[11px] dark:border-slate-800 dark:bg-[#090D16]">
              <button
                type="button"
                onClick={() => {
                  setVerifyTab('inbuilt');
                  setError('');
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 px-2 font-semibold transition-colors cursor-pointer ${
                  verifyTab === 'inbuilt'
                    ? 'bg-[#1463F3] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Inbuilt (Email &amp; Mobile)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setVerifyTab('code');
                  setError('');
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 px-2 font-semibold transition-colors cursor-pointer ${
                  verifyTab === 'code'
                    ? 'bg-[#1463F3] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Recovery Code</span>
              </button>
            </div>

            {verifyTab === 'inbuilt' ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="fp-inbuilt-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Registered Email ID
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        id="fp-inbuilt-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-slate-300 bg-slate-50/70 pl-8.5 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="fp-inbuilt-username" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Account Username
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        id="fp-inbuilt-username"
                        type="text"
                        required
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="your_username"
                        className="w-full rounded-xl border border-slate-300 bg-slate-50/70 pl-8.5 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                      />
                    </div>
                  </div>
                </div>

                {hasMobileOnFile && (
                  <div>
                    <label htmlFor="fp-inbuilt-mobile" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Registered Mobile Number
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        id="fp-inbuilt-mobile"
                        type="tel"
                        required
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value)}
                        placeholder="e.g., +91 98765 43210"
                        className="w-full rounded-xl border border-slate-300 bg-slate-50/70 pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                      />
                    </div>
                  </div>
                )}

                {hasRecoveryPinOnFile && (
                  <div>
                    <label htmlFor="fp-inbuilt-pin" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Personal Recovery PIN {hasMobileOnFile ? '(Optional if Mobile entered)' : '(Required)'}
                    </label>
                    <input
                      id="fp-inbuilt-pin"
                      type="password"
                      required={!hasMobileOnFile}
                      value={recoveryPin}
                      onChange={(e) => setRecoveryPin(e.target.value)}
                      placeholder="4-12 char personal recovery PIN"
                      className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                    />
                  </div>
                )}
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="fp-reset-identifier" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Registered Email ID or Mobile Number
                  </label>
                  <input
                    id="fp-reset-identifier"
                    type="text"
                    required
                    value={identifier || email}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (e.target.value.includes('@')) setEmail(e.target.value);
                    }}
                    placeholder="you@example.com or 9876543210"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label htmlFor="fp-reset-code" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Recovery / Super Admin Code
                    </label>
                    <button
                      type="button"
                      disabled={resending || !(identifier.trim() || email.trim())}
                      onClick={() => dispatchRecoveryRequest(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1463F3] hover:underline disabled:opacity-50 dark:text-sky-400 cursor-pointer"
                    >
                      <RefreshCw className={`h-3 w-3 ${resending ? 'animate-spin' : ''}`} />
                      <span>{resending ? 'Refreshing...' : 'Generate New Code'}</span>
                    </button>
                  </div>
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
                          ? '8-char code or SUPER_ADMIN_PASSCODE'
                          : '8-char code from Super Admin Console'
                      }
                      className="w-full rounded-xl border border-slate-300 bg-slate-50/70 pl-9 pr-3 py-2 text-sm font-mono text-slate-900 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                    />
                  </div>
                </div>
              </>
            )}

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
              <span>{submitting ? 'Updating Password...' : 'Verify & Update Password'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
