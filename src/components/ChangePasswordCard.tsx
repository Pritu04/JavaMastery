import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Lock, Phone, ShieldCheck } from 'lucide-react';
import { api, extractApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { isAdminOrHigher } from '../utils/accessControl';

export function ChangePasswordCard() {
  const { user, setUser, notify } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Inbuilt recovery details (Mobile Number + Personal Recovery PIN)
  const [mobileNumber, setMobileNumber] = useState(user?.mobileNumber ?? '');
  const [recoveryPin, setRecoveryPin] = useState('');
  const [savingRecovery, setSavingRecovery] = useState(false);
  const [recoveryError, setRecoveryError] = useState('');
  const [recoverySavedMsg, setRecoverySavedMsg] = useState('');

  useEffect(() => {
    setMobileNumber(user?.mobileNumber ?? '');
  }, [user?.mobileNumber]);

  if (!user) return null;

  const minLen = isAdminOrHigher(user.role) ? 8 : 6;
  const inbuiltActive = Boolean(user.mobileNumber || user.hasRecoveryPin);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/change-password', {
        currentPassword,
        newPassword,
      });
      const msg = data?.message || 'Password updated successfully.';
      setSuccessMsg(msg);
      notify(msg, 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(extractApiError(err, 'Could not change password'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveRecoveryProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError('');
    setRecoverySavedMsg('');
    setSavingRecovery(true);
    try {
      const payload: { mobileNumber: string; recoveryPin?: string } = {
        mobileNumber: mobileNumber.trim(),
      };
      if (recoveryPin.trim()) {
        payload.recoveryPin = recoveryPin.trim();
      }
      const { data } = await api.patch('/auth/recovery-profile', payload);
      if (data?.user) {
        setUser(data.user);
      }
      const msg = data?.message || 'Inbuilt recovery details saved.';
      setRecoverySavedMsg(msg);
      setRecoveryPin('');
      notify(msg, 'success');
    } catch (err) {
      setRecoveryError(extractApiError(err, 'Could not save recovery details'));
    } finally {
      setSavingRecovery(false);
    }
  };

  return (
    <div className="space-y-6">
      <section
        id="change-password"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0F1624] space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#1463F3] dark:bg-blue-950/50 dark:text-sky-400">
              <KeyRound className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Password &amp; Account Security
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Update your password anytime ({minLen}+ characters required for your role).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-300 cursor-pointer"
          >
            {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{showPasswords ? 'Hide Passwords' : 'Show Passwords'}</span>
          </button>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200">
            {error}
          </div>
        )}

        {successMsg && (
          <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="cp-current-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Current Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="cp-current-password"
                type={showPasswords ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full rounded-xl border border-slate-300 bg-slate-50/70 pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cp-new-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              New Password ({minLen}+ chars)
            </label>
            <input
              id="cp-new-password"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={minLen}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
            />
          </div>

          <div>
            <label htmlFor="cp-confirm-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Confirm New Password
            </label>
            <input
              id="cp-confirm-password"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={minLen}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
            />
          </div>

          <div className="sm:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1463F3] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#0F52D1] disabled:opacity-50 cursor-pointer transition-colors"
            >
              {submitting ? 'Saving Password...' : 'Change Password'}
            </button>
          </div>
        </form>
      </section>

      {/* Inbuilt Password Recovery Details (No Secrets Needed) */}
      <section
        id="inbuilt-recovery"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#0F1624] space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              <ShieldCheck className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Inbuilt Recovery Details (Email &amp; Mobile)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Save your mobile number or a personal recovery PIN so you can reset your password inbuilt without any external secrets.
              </p>
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
              inbuiltActive
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'border-slate-300 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300'
            }`}
          >
            {inbuiltActive ? 'Inbuilt Recovery Active' : 'Add Mobile or PIN'}
          </span>
        </div>

        {recoveryError && (
          <div role="alert" className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-200">
            {recoveryError}
          </div>
        )}

        {recoverySavedMsg && (
          <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{recoverySavedMsg}</span>
          </div>
        )}

        <form onSubmit={handleSaveRecoveryProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label htmlFor="rp-mobile-number" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Registered Mobile Number
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="rp-mobile-number"
                type="tel"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder="e.g., +91 98765 43210"
                className="w-full rounded-xl border border-slate-300 bg-slate-50/70 pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="rp-recovery-pin" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Personal Recovery PIN {user.hasRecoveryPin ? '(Saved — enter to update)' : '(Optional, 4-12 chars)'}
            </label>
            <input
              id="rp-recovery-pin"
              type="password"
              value={recoveryPin}
              onChange={(e) => setRecoveryPin(e.target.value)}
              placeholder={user.hasRecoveryPin ? 'Leave blank to keep current PIN' : 'e.g., 4829'}
              className="w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={savingRecovery}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer transition-colors"
            >
              {savingRecovery ? 'Saving...' : 'Save Recovery Details'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
