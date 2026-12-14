import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Award, CheckCircle2, Eye, Lock } from 'lucide-react';
import { ACHIEVEMENTS, LEVEL_THRESHOLDS } from '../data/curriculum';
import { useAuth } from '../context/AuthContext';
import { api, ensureArray } from '../services/api';
import { StudentCertificate } from '../types/domain';
import { CertificateStudioModal } from '../components/CertificateStudioModal';

export function AchievementsPage() {
  const { user, isAuthenticated } = useAuth();
  const unlocked = new Set(user?.unlockedAchievementCodes ?? []);
  const [certificates, setCertificates] = useState<StudentCertificate[]>([]);
  const [viewingCert, setViewingCert] = useState<StudentCertificate | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setCertificates([]);
      return;
    }
    api
      .get<StudentCertificate[]>('/student/certificates')
      .then(({ data }) => setCertificates(ensureArray<StudentCertificate>(data)))
      .catch(() => {});
  }, [isAuthenticated, user?.id]);

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8 space-y-10">
      <div>
        <p className="text-xs font-medium text-sky-600 dark:text-sky-400 mb-1.5">XP Universe · Collection</p>
        <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">Achievements &amp; Level Ranks</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Earn badges automatically through verified lesson completions, 100% quiz scores, streaks, and BattleZone podiums.
        </p>
      </div>

      {/* Official Issued Certificates */}
      {isAuthenticated && (
        <section className="rounded-2xl border border-amber-200 bg-white p-6 shadow-xs dark:shadow-none dark:border-amber-500/30 dark:bg-[#0B1120] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Official Faculty &amp; Super Admin Certificates
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Download high-resolution A4 PDF, 300 DPI PNG, or SVG copies of your verified credentials.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
              {certificates.length} Issued
            </span>
          </div>

          {certificates.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No official certificates issued yet. Submit assignments and complete assessments to earn yours.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 flex flex-col justify-between gap-3 dark:border-amber-500/30 dark:bg-amber-950/15"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-amber-700 dark:text-amber-300">
                        {cert.certificateCode}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">{cert.issueDate}</span>
                    </div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mt-1">
                      {cert.programTitle}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {cert.recipientName} · {cert.gradeOrScore}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewingCert(cert)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1463F3] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F52D1] transition-colors cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View &amp; Download Certificate</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

        {/* Badge Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ACHIEVEMENTS.map((badge, idx) => {
            const isUnlocked = unlocked.has(badge.code);
            return (
              <motion.div
                key={badge.code}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.03 }}
                className={`rounded-2xl border p-5 flex flex-col justify-between shadow-xs dark:shadow-none ${
                  isUnlocked
                    ? 'border-cyan-400/70 bg-white dark:border-cyan-500/40 dark:bg-[#0B1120]'
                    : 'border-slate-200 bg-slate-100/80 opacity-80 dark:border-slate-800/70 dark:bg-[#080C18] dark:opacity-75'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs mb-3">
                    <span className="font-mono text-slate-500 dark:text-slate-400">{badge.tier}</span>
                    {isUnlocked ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Lock className="h-4 w-4 text-slate-400 dark:text-slate-600" />
                    )}
                  </div>
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-900">
                    <Award className={`h-5 w-5 ${isUnlocked ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400 dark:text-slate-600'}`} />
                  </div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">{badge.title}</h2>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{badge.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs font-mono">
                  <span className="text-cyan-700 dark:text-cyan-400">+{badge.xpBonus} XP</span>
                  <span className={isUnlocked ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-500'}>
                    {isUnlocked ? 'Unlocked' : 'Locked'}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </section>

        {/* 8 Student Level Tiers */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120]">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-4">8-Tier Developer Progression</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {LEVEL_THRESHOLDS.map((lvl) => {
              const reached = (user?.xpPoints ?? 0) >= lvl.minXp;
              return (
                <div
                  key={lvl.level}
                  className={`rounded-xl border p-4 ${
                    reached
                      ? 'border-blue-300 bg-blue-50 dark:border-blue-500/40 dark:bg-blue-950/20'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#060913]'
                  }`}
                >
                  <p className="font-mono text-xs text-cyan-700 dark:text-cyan-400">Level {lvl.level}</p>
                  <p className="font-display text-base font-bold text-slate-900 dark:text-white mt-0.5">{lvl.title}</p>
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400 mt-2 tabular-nums">{lvl.minXp}+ XP</p>
                </div>
              );
            })}
          </div>
        </section>

      <CertificateStudioModal
        open={Boolean(viewingCert)}
        mode="view"
        certificate={viewingCert}
        onClose={() => setViewingCert(null)}
      />
    </div>
  );
}
