import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  FileText,
  FolderOpen,
  History,
  Image as ImageIcon,
  RotateCcw,
  X,
} from 'lucide-react';
import { AssignmentFileItem, AssignmentSubmission } from '../types/domain';
import {
  createFileBlobUrl,
  downloadAssignmentFile,
  downloadSubmissionAsZip,
  formatBytes,
  getFileExtension,
} from '../utils/assignmentFiles';
import { api, extractApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface SubmissionViewerModalProps {
  submission: AssignmentSubmission | null;
  canReview?: boolean; // true for Faculty / Admin & Super Admin
  onClose: () => void;
  onReviewed?: (updated: AssignmentSubmission) => void;
  onRequestResubmit?: (submission: AssignmentSubmission) => void;
}

export function SubmissionViewerModal({
  submission,
  canReview = false,
  onClose,
  onReviewed,
  onRequestResubmit,
}: SubmissionViewerModalProps) {
  const { notify } = useAuth();
  const [selectedFileId, setSelectedFileId] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  // Review state (Faculty / Super Admin)
  const [feedback, setFeedback] = useState('');
  const [gradeLabel, setGradeLabel] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    if (!submission) return;
    setSelectedFileId(submission.files[0]?.id ?? '');
    setFeedback(submission.facultyFeedback ?? '');
    setGradeLabel(submission.gradeLabel ?? '');
    setReviewError('');
  }, [submission?.id, submission?.updatedAt]);

  const activeFile: AssignmentFileItem | null = useMemo(() => {
    if (!submission || submission.files.length === 0) return null;
    return submission.files.find((f) => f.id === selectedFileId) ?? submission.files[0];
  }, [submission, selectedFileId]);

  const previewBlobUrl = useMemo(() => {
    if (!activeFile) return null;
    const ext = getFileExtension(activeFile.name);
    const mime = activeFile.mimeType.toLowerCase();
    const isPdf = mime === 'application/pdf' || ext === 'pdf';
    const isImage = mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(ext);
    if (!isPdf && !isImage) return null;
    return createFileBlobUrl(activeFile);
  }, [activeFile]);

  useEffect(() => {
    return () => {
      if (previewBlobUrl) URL.revokeObjectURL(previewBlobUrl);
    };
  }, [previewBlobUrl]);

  if (!submission) return null;

  const activeExt = activeFile ? getFileExtension(activeFile.name) : '';
  const activeMime = activeFile?.mimeType.toLowerCase() ?? '';
  const isPdf = activeMime === 'application/pdf' || activeExt === 'pdf';
  const isImage = activeMime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(activeExt);

  const handleCopyCode = () => {
    if (!activeFile || activeFile.isBinary) return;
    navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleReview = async (nextStatus: 'APPROVED' | 'NEEDS_RESUBMISSION') => {
    setReviewError('');
    if (nextStatus === 'NEEDS_RESUBMISSION' && feedback.trim().length < 3) {
      setReviewError('Please enter feedback telling the student what is wrong or needs to be fixed.');
      return;
    }
    setSubmittingReview(true);
    try {
      const { data } = await api.patch(`/admin/assignments/submissions/${submission.id}/review`, {
        status: nextStatus,
        feedback: feedback.trim(),
        gradeLabel: gradeLabel.trim(),
      });
      notify(
        nextStatus === 'APPROVED'
          ? `Approved ${submission.studentFullName}'s assignment`
          : `Requested resubmission from ${submission.studentFullName}`,
        'success'
      );
      onReviewed?.(data.submission);
      onClose();
    } catch (err) {
      const msg = extractApiError(err, 'Could not save review');
      setReviewError(msg);
      notify(msg, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`Inspect submission for ${submission.assignmentTitle}`}
    >
      <div className="flex flex-col w-full max-w-6xl h-[90vh] rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0F1624] overflow-hidden">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5 bg-slate-50 dark:bg-[#0B1120]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-900 dark:text-white">
                {submission.studentFullName} (@{submission.studentUsername})
              </span>
              <span className="text-slate-400">·</span>
              <span className="font-mono text-[#1463F3] dark:text-sky-400">
                Attempt #{submission.attemptNumber}
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                  submission.status === 'APPROVED'
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : submission.status === 'NEEDS_RESUBMISSION'
                      ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                      : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                }`}
              >
                {submission.status === 'NEEDS_RESUBMISSION'
                  ? 'Resubmission Requested'
                  : submission.status === 'APPROVED'
                    ? 'Approved'
                    : 'Pending Review'}
              </span>
            </div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white truncate mt-0.5">
              {submission.assignmentTitle}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadSubmissionAsZip(submission)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-[#1463F3] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-sky-400 cursor-pointer"
            >
              <Archive className="h-3.5 w-3.5 text-[#1463F3] dark:text-sky-400" />
              <span>Download All (.zip)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close submission viewer"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Main Split Workspace (Same Window File Explorer + Previewer) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          {/* Left File / Folder Tree */}
          <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16] flex flex-col min-h-0 max-h-56 lg:max-h-none">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                <FolderOpen className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <span>{submission.folderName || 'Submitted Files'} ({submission.files.length})</span>
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {new Date(submission.submittedAt).toLocaleDateString()}
              </span>
            </div>

            {submission.notes && (
              <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-blue-50/60 dark:bg-blue-950/20 text-xs text-slate-700 dark:text-slate-300">
                <span className="font-semibold text-[#1463F3] dark:text-sky-400 block mb-0.5">Student Note:</span>
                <p className="leading-relaxed">{submission.notes}</p>
              </div>
            )}

            <div className="flex-1 overflow-y-auto divide-y divide-slate-200/70 dark:divide-slate-800/70">
              {submission.files.map((file) => {
                const isSelected = activeFile?.id === file.id;
                return (
                  <div
                    key={file.id}
                    className={`flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs transition-colors ${
                      isSelected
                        ? 'bg-blue-50 text-[#1463F3] dark:bg-sky-950/40 dark:text-sky-300'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedFileId(file.id)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      {getFileExtension(file.name) === 'pdf' ? (
                        <FileText className="h-4 w-4 shrink-0 text-rose-500" />
                      ) : ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(getFileExtension(file.name)) ? (
                        <ImageIcon className="h-4 w-4 shrink-0 text-emerald-500" />
                      ) : (
                        <FileCode2 className="h-4 w-4 shrink-0 text-[#1463F3] dark:text-sky-400" />
                      )}
                      <div className="min-w-0">
                        <p className="font-mono font-medium truncate">{file.relativePath}</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">{formatBytes(file.sizeBytes)}</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      title={`Download ${file.name}`}
                      onClick={() => downloadAssignmentFile(file)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-[#1463F3] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-sky-400 cursor-pointer shrink-0"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {submission.history && submission.history.length > 0 && (
              <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#0B1120]">
                <button
                  type="button"
                  onClick={() => setShowHistory((v) => !v)}
                  className="w-full px-4 py-2 flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:text-[#1463F3] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <History className="h-3.5 w-3.5" />
                    <span>Previous Attempts ({submission.history.length})</span>
                  </span>
                  <span>{showHistory ? 'Hide' : 'Show'}</span>
                </button>
                {showHistory && (
                  <div className="max-h-36 overflow-y-auto px-3 pb-3 space-y-1.5 text-[11px]">
                    {submission.history.map((h) => (
                      <div
                        key={h.attemptNumber}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#090D16] p-2 space-y-0.5"
                      >
                        <div className="flex items-center justify-between font-mono text-slate-700 dark:text-slate-200">
                          <span>Attempt #{h.attemptNumber} ({h.fileCount} files)</span>
                          <span className="text-[10px] text-slate-500">{new Date(h.submittedAt).toLocaleDateString()}</span>
                        </div>
                        {h.notes && <p className="text-slate-600 dark:text-slate-400">Note: {h.notes}</p>}
                        {h.facultyFeedback && (
                          <p className="text-rose-700 dark:text-rose-300">
                            Feedback ({h.reviewedByName || 'Faculty'}): {h.facultyFeedback}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </aside>

          {/* Right In-Window File Previewer */}
          <section className="lg:col-span-8 flex flex-col min-h-0 bg-white dark:bg-[#0B1120]">
            {activeFile ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#080C18] text-xs">
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {activeFile.relativePath} · {formatBytes(activeFile.sizeBytes)}
                  </span>
                  <div className="flex items-center gap-2">
                    {!activeFile.isBinary && (
                      <button
                        type="button"
                        onClick={handleCopyCode}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-slate-700 hover:border-[#1463F3] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copied ? 'Copied' : 'Copy'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => downloadAssignmentFile(activeFile)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#1463F3] px-3 py-1 font-semibold text-white hover:bg-[#0F52D1] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download File</span>
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-auto p-4">
                  {isPdf && previewBlobUrl ? (
                    <iframe
                      title={activeFile.name}
                      src={previewBlobUrl}
                      className="w-full h-full min-h-[380px] rounded-xl border border-slate-200 dark:border-slate-800"
                    />
                  ) : isImage && previewBlobUrl ? (
                    <div className="flex items-center justify-center h-full">
                      <img
                        src={previewBlobUrl}
                        alt={activeFile.relativePath}
                        className="max-h-full max-w-full rounded-xl border border-slate-200 dark:border-slate-800 object-contain"
                      />
                    </div>
                  ) : !activeFile.isBinary ? (
                    <pre className="rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-800 dark:border-slate-800 dark:bg-[#07090E] dark:text-slate-200 overflow-x-auto leading-relaxed whitespace-pre-wrap">
                      {activeFile.content}
                    </pre>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-3">
                      <FileText className="h-10 w-10 text-slate-400" />
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        Binary file preview not supported inline ({activeFile.name})
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Download this file directly to inspect it on your computer.
                      </p>
                      <button
                        type="button"
                        onClick={() => downloadAssignmentFile(activeFile)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#1463F3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F52D1] cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download {activeFile.name}</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="p-8 text-center text-xs text-slate-500">No files in this submission.</div>
            )}
          </section>
        </div>

        {/* Bottom Faculty / Super Admin Review Bar */}
        {canReview ? (
          <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] px-5 py-4 space-y-3">
            {reviewError && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200">
                {reviewError}
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
              <div className="md:col-span-6">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Faculty Feedback (Required if requesting resubmission)
                </label>
                <input
                  type="text"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="e.g., Logic is correct! OR: Missing edge case for n=0, please fix and resubmit."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Grade / Score (Optional)
                </label>
                <input
                  type="text"
                  value={gradeLabel}
                  onChange={(e) => setGradeLabel(e.target.value)}
                  placeholder="e.g., A+ · 95/100"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                />
              </div>
              <div className="md:col-span-4 flex flex-wrap items-end justify-end gap-2 pt-4 md:pt-5">
                <button
                  type="button"
                  disabled={submittingReview}
                  onClick={() => handleReview('NEEDS_RESUBMISSION')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-300 disabled:opacity-50 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Ask Resubmission</span>
                </button>
                <button
                  type="button"
                  disabled={submittingReview}
                  onClick={() => handleReview('APPROVED')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Approve</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          (submission.facultyFeedback || (submission.status === 'NEEDS_RESUBMISSION' && onRequestResubmit)) && (
            <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] px-5 py-3 text-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {submission.status === 'NEEDS_RESUBMISSION' ? (
                  <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                )}
                <span className="text-slate-700 dark:text-slate-300">
                  <strong>{submission.reviewedByName || 'Faculty'} Feedback:</strong>{' '}
                  {submission.facultyFeedback || 'Please update your files and resubmit.'}
                </span>
              </div>
              {onRequestResubmit && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onRequestResubmit(submission);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-1.5 font-semibold text-white hover:bg-amber-500 cursor-pointer shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{submission.status === 'NEEDS_RESUBMISSION' ? 'Resubmit Assignment' : 'Upload New Version'}</span>
                </button>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
}
