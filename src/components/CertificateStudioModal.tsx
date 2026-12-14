import React, { useEffect, useRef, useState } from 'react';
import { Award, Save, X } from 'lucide-react';
import { StudentAssignmentRecordRow, StudentCertificate } from '../types/domain';
import { OfficialCertificate } from './OfficialCertificate';
import { api, extractApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface CertificateStudioModalProps {
  open: boolean;
  mode: 'view' | 'create' | 'edit';
  certificate?: StudentCertificate | null;
  students?: StudentAssignmentRecordRow[];
  initialStudentId?: number;
  onClose: () => void;
  onSaved?: (cert: StudentCertificate) => void;
}

export function CertificateStudioModal({
  open,
  mode,
  certificate,
  students = [],
  initialStudentId,
  onClose,
  onSaved,
}: CertificateStudioModalProps) {
  const { user, notify } = useAuth();
  const initKeyRef = useRef<string>('');

  const [studentUserId, setStudentUserId] = useState<number>(0);
  const [recipientName, setRecipientName] = useState('');
  const [certificateHeading, setCertificateHeading] = useState('CERTIFICATE OF COMPLETION');
  const [bannerTitle, setBannerTitle] = useState('JAVA MASTERY GRADUATE');
  const [contextLine, setContextLine] = useState('for successfully completing required assignments and assessments in');
  const [programTitle, setProgramTitle] = useState('FULL-STACK JAVA & SPRING BOOT PROGRAM');
  const [gradeOrScore, setGradeOrScore] = useState('With Distinction · Grade A+');
  const [organizerLine, setOrganizerLine] = useState('');
  const [signatureLabel, setSignatureLabel] = useState('Faculty & Program Director');
  const [issueDate, setIssueDate] = useState(new Date().toISOString().slice(0, 10));
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      initKeyRef.current = '';
      return;
    }
    const key = `${mode}:${certificate?.id ?? 'new'}:${initialStudentId ?? 'none'}`;
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;

    if ((mode === 'edit' || mode === 'view') && certificate) {
      setStudentUserId(certificate.studentUserId);
      setRecipientName(certificate.recipientName);
      setCertificateHeading(certificate.certificateHeading);
      setBannerTitle(certificate.bannerTitle);
      setContextLine(certificate.contextLine);
      setProgramTitle(certificate.programTitle);
      setGradeOrScore(certificate.gradeOrScore);
      setOrganizerLine(certificate.organizerLine);
      setSignatureLabel(certificate.signatureLabel);
      setIssueDate(certificate.issueDate);
      setRemarks(certificate.remarks ?? '');
    } else if (mode === 'create') {
      const target = students.find((s) => s.studentUserId === initialStudentId) ?? students[0];
      setStudentUserId(target?.studentUserId ?? 0);
      setRecipientName(target?.fullName ?? '');
      setCertificateHeading('CERTIFICATE OF COMPLETION');
      setBannerTitle('JAVA MASTERY GRADUATE');
      setContextLine('for successfully completing required assignments and assessments in');
      setProgramTitle('FULL-STACK JAVA & SPRING BOOT PROGRAM');
      setGradeOrScore('With Distinction · Grade A+');
      setOrganizerLine(`Issued by ${user?.fullName || 'JavaMastery Faculty'} · JavaMastery Academy`);
      setSignatureLabel('Faculty & Program Director');
      setIssueDate(new Date().toISOString().slice(0, 10));
      setRemarks('');
    }
  }, [open, mode, certificate, initialStudentId, students, user?.fullName]);

  if (!open) return null;

  const handleStudentSelect = (id: number) => {
    setStudentUserId(id);
    const chosen = students.find((s) => s.studentUserId === id);
    if (chosen) {
      setRecipientName(chosen.fullName);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        studentUserId,
        recipientName,
        certificateHeading,
        bannerTitle,
        contextLine,
        programTitle,
        gradeOrScore,
        organizerLine,
        signatureLabel,
        issueDate,
        remarks,
      };
      const res =
        mode === 'edit' && certificate
          ? await api.patch(`/admin/certificates/${certificate.id}`, payload)
          : await api.post('/admin/certificates', payload);
      notify(mode === 'edit' ? 'Certificate updated successfully' : 'Official certificate issued!', 'success');
      onSaved?.(res.data.certificate);
      onClose();
    } catch (err) {
      notify(extractApiError(err, 'Failed to save certificate'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Certificate Viewer & Editor"
    >
      <div className="w-full max-w-6xl rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0F1624] overflow-hidden my-auto">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-6 py-4 print:hidden">
          <div className="flex items-center gap-2.5">
            <Award className="h-5 w-5 text-amber-500" />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {mode === 'view'
                  ? 'View Official Certificate'
                  : mode === 'edit'
                    ? `Edit Certificate (${certificate?.certificateCode})`
                    : 'Issue Official Certificate'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {mode === 'view'
                  ? 'Print A4 PDF, download 300 DPI PNG, or export SVG'
                  : 'Customize certificate fields with live A4 preview before saving'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close certificate modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 max-h-[85vh] overflow-y-auto space-y-6">
          {mode === 'view' ? (
            <OfficialCertificate
              recipientName={recipientName}
              certificateHeading={certificateHeading}
              bannerTitle={bannerTitle}
              contextLine={contextLine}
              programTitle={programTitle}
              gradeOrScore={gradeOrScore}
              organizerLine={organizerLine}
              signatureLabel={signatureLabel}
              issueDate={issueDate}
              certificateCode={certificate?.certificateCode}
              canDownloadOrPrint
            />
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <form onSubmit={handleSave} className="xl:col-span-5 space-y-3 text-xs print:hidden">
                {mode === 'create' && (
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Select Student
                    </label>
                    <select
                      required
                      value={studentUserId}
                      onChange={(e) => handleStudentSelect(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                    >
                      {students.map((s) => (
                        <option key={s.studentUserId} value={s.studentUserId}>
                          {s.fullName} (@{s.username}) — {s.submittedCount}/{s.totalAssignments} submitted
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Recipient Name (Printed on Certificate)
                  </label>
                  <input
                    type="text"
                    required
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Certificate Heading
                    </label>
                    <input
                      type="text"
                      required
                      value={certificateHeading}
                      onChange={(e) => setCertificateHeading(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Gold Banner Title
                    </label>
                    <input
                      type="text"
                      required
                      value={bannerTitle}
                      onChange={(e) => setBannerTitle(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Context Line
                  </label>
                  <input
                    type="text"
                    required
                    value={contextLine}
                    onChange={(e) => setContextLine(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Course / Program Title
                  </label>
                  <input
                    type="text"
                    required
                    value={programTitle}
                    onChange={(e) => setProgramTitle(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Grade / Distinction
                    </label>
                    <input
                      type="text"
                      value={gradeOrScore}
                      onChange={(e) => setGradeOrScore(e.target.value)}
                      placeholder="e.g., With Distinction · Grade A+"
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Issue Date
                    </label>
                    <input
                      type="date"
                      required
                      value={issueDate}
                      onChange={(e) => setIssueDate(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Organizer / Issuer Line
                    </label>
                    <input
                      type="text"
                      required
                      value={organizerLine}
                      onChange={(e) => setOrganizerLine(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Signature Label
                    </label>
                    <input
                      type="text"
                      required
                      value={signatureLabel}
                      onChange={(e) => setSignatureLabel(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Internal Remarks (Optional)
                  </label>
                  <input
                    type="text"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Notes about assignment completion or honors"
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || !studentUserId}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1463F3] px-5 py-2 font-semibold text-white hover:bg-[#0F52D1] disabled:opacity-50 cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{saving ? 'Saving...' : mode === 'edit' ? 'Save Certificate Changes' : 'Issue Certificate'}</span>
                  </button>
                </div>
              </form>

              <div className="xl:col-span-7 space-y-2">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 print:hidden">
                  Live A4 Certificate Preview
                </p>
                <OfficialCertificate
                  recipientName={recipientName}
                  certificateHeading={certificateHeading}
                  bannerTitle={bannerTitle}
                  contextLine={contextLine}
                  programTitle={programTitle}
                  gradeOrScore={gradeOrScore}
                  organizerLine={organizerLine}
                  signatureLabel={signatureLabel}
                  issueDate={issueDate}
                  certificateCode={certificate?.certificateCode}
                  canDownloadOrPrint={mode === 'edit'}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
