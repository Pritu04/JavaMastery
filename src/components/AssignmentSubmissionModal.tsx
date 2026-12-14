import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Code2,
  FileCode2,
  FolderUp,
  History,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AssignmentFileItem, AssignmentSubmission } from '../types/domain';
import { ProgrammingAssignmentItem } from '../data/curriculum/practicePrograms';
import { formatBytes, readBrowserFilesForSubmission } from '../utils/assignmentFiles';
import { api, extractApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface AssignmentSubmissionModalProps {
  open: boolean;
  assignment: ProgrammingAssignmentItem | null;
  existingSubmission: AssignmentSubmission | null;
  editorCode?: string;
  onClose: () => void;
  onSubmitted: (submission: AssignmentSubmission) => void;
}

export function AssignmentSubmissionModal({
  open,
  assignment,
  existingSubmission,
  editorCode,
  onClose,
  onSubmitted,
}: AssignmentSubmissionModalProps) {
  const { refreshUser, notify } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  const [files, setFiles] = useState<AssignmentFileItem[]>([]);
  const [folderName, setFolderName] = useState<string | undefined>(undefined);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFiles([]);
    setFolderName(undefined);
    setNotes('');
    setErrorMsg('');
  }, [open, assignment?.id, existingSubmission?.attemptNumber]);

  useEffect(() => {
    if (folderInputRef.current) {
      folderInputRef.current.setAttribute('webkitdirectory', '');
      folderInputRef.current.setAttribute('directory', '');
    }
  }, [open]);

  if (!open || !assignment) return null;

  const isResubmit = Boolean(existingSubmission);
  const needsResubmission = existingSubmission?.status === 'NEEDS_RESUBMISSION';

  const handleFilesSelected = async (list: FileList | File[] | null, replaceFolder = false) => {
    if (!list || list.length === 0) return;
    setErrorMsg('');
    try {
      const read = await readBrowserFilesForSubmission(list);
      if (read.folderName) {
        setFolderName(read.folderName);
      }
      setFiles((prev) => {
        if (replaceFolder) return read.files;
        const merged = [...prev];
        for (const f of read.files) {
          const dupIdx = merged.findIndex((x) => x.relativePath === f.relativePath);
          if (dupIdx >= 0) merged[dupIdx] = f;
          else merged.push(f);
        }
        return merged.slice(0, 80);
      });
    } catch (err) {
      setErrorMsg((err as Error).message || 'Could not read selected files');
    }
  };

  const handleAttachEditorCode = () => {
    if (!editorCode || !editorCode.trim()) return;
    const ext = assignment.codeLanguage === 'sql' ? 'sql' : assignment.codeLanguage === 'tsx' ? 'tsx' : 'java';
    const fileName = ext === 'java' ? 'Solution.java' : ext === 'sql' ? 'solution.sql' : 'Solution.tsx';
    const editorFile: AssignmentFileItem = {
      id: `editor-${Date.now()}`,
      name: fileName,
      relativePath: fileName,
      mimeType: 'text/plain',
      sizeBytes: new Blob([editorCode]).size,
      isBinary: false,
      content: editorCode,
    };
    setFiles((prev) => {
      const filtered = prev.filter((f) => f.relativePath !== fileName);
      return [editorFile, ...filtered];
    });
    setErrorMsg('');
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await handleFilesSelected(e.dataTransfer.files);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0) {
      setErrorMsg('Please add at least one file or folder before submitting.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      const { data } = await api.post(`/student/assignments/${encodeURIComponent(assignment.id)}/submit`, {
        files,
        notes,
        folderName,
      });
      await refreshUser();
      const xpText = data.xpAwarded > 0 ? ` (+${data.xpAwarded} XP)` : '';
      notify(
        isResubmit
          ? `Assignment resubmitted (Attempt #${data.submission.attemptNumber})${xpText}`
          : `Assignment submitted for faculty review${xpText}`,
        'success'
      );
      onSubmitted(data.submission);
      onClose();
    } catch (err) {
      const msg = extractApiError(err, 'Failed to submit assignment');
      setErrorMsg(msg);
      notify(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Submit ${assignment.title}`}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0F1624] overflow-hidden my-auto">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono font-semibold text-[#1463F3] dark:text-sky-400">
                {isResubmit ? `Resubmission (Next: Attempt #${(existingSubmission?.attemptNumber ?? 1) + 1})` : 'New Submission'}
              </span>
              {existingSubmission && (
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                    existingSubmission.status === 'APPROVED'
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : existingSubmission.status === 'NEEDS_RESUBMISSION'
                        ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                  }`}
                >
                  {existingSubmission.status === 'NEEDS_RESUBMISSION'
                    ? 'Resubmission Requested'
                    : existingSubmission.status === 'APPROVED'
                      ? 'Approved'
                      : 'Pending Review'}
                </span>
              )}
            </div>
            <h2 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white truncate">
              {assignment.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close submission modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {needsResubmission && existingSubmission?.facultyFeedback && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-900 dark:border-rose-500/40 dark:bg-rose-950/35 dark:text-rose-100 space-y-1">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
                <span>Faculty Requested Resubmission ({existingSubmission.reviewedByName || 'Faculty'})</span>
              </div>
              <p className="leading-relaxed pl-6">{existingSubmission.facultyFeedback}</p>
            </div>
          )}

          {existingSubmission?.status === 'APPROVED' && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-950/30 dark:text-emerald-100 space-y-1">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Previously Approved {existingSubmission.gradeLabel ? `· ${existingSubmission.gradeLabel}` : ''}</span>
              </div>
              <p className="pl-6">Submitting new files will create Attempt #{existingSubmission.attemptNumber + 1} for re-review.</p>
            </div>
          )}

          {/* Upload Zone: Files or Folder */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${
              isDragging
                ? 'border-[#1463F3] bg-blue-50/70 dark:border-sky-400 dark:bg-sky-950/30'
                : 'border-slate-300 bg-slate-50/70 dark:border-slate-700 dark:bg-[#090D16]'
            }`}
          >
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Attach Assignment Files or Entire Project Folder
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Supports <code className="font-mono">.java</code>, <code className="font-mono">.sql</code>,{' '}
              <code className="font-mono">.tsx</code>, <code className="font-mono">.pdf</code>, screenshots, or entire folders (up to 80 files / 15 MB).
            </p>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
            />
            <input
              ref={folderInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                handleFilesSelected(e.target.files, true);
                e.target.value = '';
              }}
            />

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1463F3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F52D1] cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Add Files</span>
              </button>
              <button
                type="button"
                onClick={() => folderInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:border-[#1463F3] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-sky-400 cursor-pointer"
              >
                <FolderUp className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                <span>Upload Folder</span>
              </button>
              {editorCode && editorCode.trim().length > 0 && (
                <button
                  type="button"
                  onClick={handleAttachEditorCode}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-300 cursor-pointer"
                >
                  <Code2 className="h-3.5 w-3.5" />
                  <span>Attach Editor Code</span>
                </button>
              )}
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200">
              {errorMsg}
            </div>
          )}

          {/* Selected Files List */}
          {files.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900/70 px-4 py-2.5 text-xs border-b border-slate-200 dark:border-slate-800">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {folderName ? `Folder: ${folderName} · ` : ''}
                  {files.length} file{files.length === 1 ? '' : 's'} ready
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFiles([]);
                    setFolderName(undefined);
                  }}
                  className="text-rose-600 hover:underline dark:text-rose-400 font-medium cursor-pointer"
                >
                  Clear All
                </button>
              </div>
              <div className="max-h-44 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800/70">
                {files.map((f) => (
                  <div key={f.relativePath} className="flex items-center justify-between gap-3 px-4 py-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileCode2 className="h-3.5 w-3.5 text-[#1463F3] dark:text-sky-400 shrink-0" />
                      <span className="font-mono text-slate-800 dark:text-slate-200 truncate">{f.relativePath}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-slate-500 dark:text-slate-400">{formatBytes(f.sizeBytes)}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${f.relativePath}`}
                        onClick={() => setFiles((prev) => prev.filter((item) => item.relativePath !== f.relativePath))}
                        className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <label htmlFor="assign-submit-notes" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Submission Notes / Explanation (Optional)
            </label>
            <textarea
              id="assign-submit-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                isResubmit
                  ? 'Describe what you fixed or updated in this resubmission...'
                  : 'Add notes about how to run your code, edge cases handled, or questions for faculty...'
              }
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:border-[#1463F3] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
            />
          </div>

          {/* Previous Attempts History */}
          {existingSubmission && existingSubmission.history.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-[#090D16] p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <History className="h-3.5 w-3.5" />
                <span>Previous Attempts ({existingSubmission.history.length})</span>
              </div>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {existingSubmission.history.map((h) => (
                  <div key={h.attemptNumber} className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F1624] p-2.5 text-[11px] space-y-1">
                    <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                      <span className="font-mono font-semibold text-slate-900 dark:text-white">
                        Attempt #{h.attemptNumber} · {h.fileCount} file{h.fileCount === 1 ? '' : 's'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(h.submittedAt).toLocaleString()}
                      </span>
                    </div>
                    {h.facultyFeedback && (
                      <p className="text-rose-700 dark:text-rose-300">
                        Feedback ({h.reviewedByName || 'Faculty'}): {h.facultyFeedback}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || files.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1463F3] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0F52D1] disabled:opacity-50 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{submitting ? 'Uploading...' : isResubmit ? 'Resubmit Assignment' : 'Submit Assignment'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
