import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Award,
  CheckCircle2,
  ClipboardList,
  Download,
  Edit3,
  Eye,
  FileCheck2,
  FolderOpen,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  AdminAssignmentRecordsResponse,
  AssignmentRecordCellStatus,
  AssignmentSubmission,
  CourseSlug,
  StudentCertificate,
} from '../types/domain';
import { api, extractApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { downloadSubmissionAsZip } from '../utils/assignmentFiles';
import { SubmissionViewerModal } from './SubmissionViewerModal';
import { CertificateStudioModal } from './CertificateStudioModal';

type FacultyTab = 'submissions' | 'records' | 'certificates';

interface FacultyAssignmentsAndCertificatesProps {
  refreshTrigger?: number;
}

export function FacultyAssignmentsAndCertificates({ refreshTrigger = 0 }: FacultyAssignmentsAndCertificatesProps = {}) {
  const { isSuperAdmin, notify } = useAuth();
  const [activeTab, setActiveTab] = useState<FacultyTab>('submissions');
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<AdminAssignmentRecordsResponse | null>(null);

  // Filters
  const [submissionFilter, setSubmissionFilter] = useState<'ALL' | 'SUBMITTED' | 'NEEDS_RESUBMISSION' | 'APPROVED'>('ALL');
  const [submissionQuery, setSubmissionQuery] = useState('');

  const [recordStudentQuery, setRecordStudentQuery] = useState('');
  const [recordCourseFilter, setRecordCourseFilter] = useState<'ALL' | CourseSlug>('ALL');
  const [recordStatusFilter, setRecordStatusFilter] = useState<'ALL' | AssignmentRecordCellStatus>('ALL');
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>('ALL');

  // Modals
  const [inspectingSubmission, setInspectingSubmission] = useState<AssignmentSubmission | null>(null);
  const [certModal, setCertModal] = useState<{
    open: boolean;
    mode: 'view' | 'create' | 'edit';
    certificate?: StudentCertificate | null;
    initialStudentId?: number;
  }>({ open: false, mode: 'view' });

  const [confirmDeleteCertId, setConfirmDeleteCertId] = useState<number | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const { data } = await api.get<AdminAssignmentRecordsResponse>('/admin/assignments/records');
      setRecords(data);
    } catch (err) {
      notify(extractApiError(err, 'Failed to load assignment records & certificates'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [refreshTrigger]);

  const submissions = records?.submissions ?? [];
  const students = records?.students ?? [];
  const assignments = records?.assignments ?? [];
  const certificates = records?.certificates ?? [];

  const filteredSubmissions = useMemo(() => {
    const q = submissionQuery.trim().toLowerCase();
    return submissions.filter((s) => {
      if (submissionFilter !== 'ALL' && s.status !== submissionFilter) return false;
      if (!q) return true;
      return (
        s.studentFullName.toLowerCase().includes(q) ||
        s.studentUsername.toLowerCase().includes(q) ||
        s.assignmentTitle.toLowerCase().includes(q) ||
        (s.folderName ?? '').toLowerCase().includes(q)
      );
    });
  }, [submissions, submissionFilter, submissionQuery]);

  const filteredAssignmentsForMatrix = useMemo(() => {
    return assignments.filter((a) => {
      if (recordCourseFilter !== 'ALL' && a.courseSlug !== recordCourseFilter) return false;
      if (selectedAssignmentId !== 'ALL' && a.id !== selectedAssignmentId) return false;
      return true;
    });
  }, [assignments, recordCourseFilter, selectedAssignmentId]);

  const filteredStudentsForMatrix = useMemo(() => {
    const q = recordStudentQuery.trim().toLowerCase();
    return students.filter((st) => {
      if (
        q &&
        !st.fullName.toLowerCase().includes(q) &&
        !st.username.toLowerCase().includes(q) &&
        !(isSuperAdmin && st.email.toLowerCase().includes(q))
      ) {
        return false;
      }
      if (recordStatusFilter !== 'ALL') {
        const hasMatch = filteredAssignmentsForMatrix.some(
          (a) => (st.byAssignment[a.id]?.status ?? 'NOT_SUBMITTED') === recordStatusFilter
        );
        if (!hasMatch) return false;
      }
      return true;
    });
  }, [students, recordStudentQuery, recordStatusFilter, filteredAssignmentsForMatrix]);

  const pendingCount = submissions.filter((s) => s.status === 'SUBMITTED').length;
  const resubmitCount = submissions.filter((s) => s.status === 'NEEDS_RESUBMISSION').length;

  const openSubmissionById = async (submissionId: number) => {
    const local = submissions.find((s) => s.id === submissionId);
    if (local) {
      setInspectingSubmission(local);
      return;
    }
    try {
      const { data } = await api.get<AssignmentSubmission>(`/admin/assignments/submissions/${submissionId}`);
      setInspectingSubmission(data);
    } catch (err) {
      notify(extractApiError(err, 'Could not open submission'), 'error');
    }
  };

  const handleExportRecordsCsv = () => {
    if (!records) return;
    const cols = isSuperAdmin
      ? ['Student Name', 'Username', 'Email', 'Submitted', 'Approved', 'Resubmission', 'Not Submitted', 'Certificates']
      : ['Student Name', 'Username', 'Submitted', 'Approved', 'Resubmission', 'Not Submitted', 'Certificates'];
    for (const a of filteredAssignmentsForMatrix) {
      cols.push(`"${a.title.replace(/"/g, '""')}"`);
    }
    const rows = [cols.join(',')];
    for (const st of filteredStudentsForMatrix) {
      const base = isSuperAdmin
        ? [
            `"${st.fullName.replace(/"/g, '""')}"`,
            `"@${st.username}"`,
            `"${st.email}"`,
            String(st.submittedCount),
            String(st.approvedCount),
            String(st.needsResubmissionCount),
            String(st.notSubmittedCount),
            String(st.certificatesCount),
          ]
        : [
            `"${st.fullName.replace(/"/g, '""')}"`,
            `"@${st.username}"`,
            String(st.submittedCount),
            String(st.approvedCount),
            String(st.needsResubmissionCount),
            String(st.notSubmittedCount),
            String(st.certificatesCount),
          ];
      for (const a of filteredAssignmentsForMatrix) {
        const cell = st.byAssignment[a.id];
        base.push(cell?.status ?? 'NOT_SUBMITTED');
      }
      rows.push(base.join(','));
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `JavaMastery-Assignment-Records-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteCertificate = async (certId: number) => {
    try {
      await api.delete(`/admin/certificates/${certId}`);
      notify('Certificate deleted', 'success');
      setConfirmDeleteCertId(null);
      await loadAll();
    } catch (err) {
      notify(extractApiError(err, 'Could not delete certificate'), 'error');
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-[#0F1624] p-6 space-y-5">
      {/* Header & Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#1463F3] dark:bg-blue-950/50 dark:text-sky-400 shrink-0">
            <ClipboardList className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Assignments Review, Student Records &amp; Certificates
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Open submitted files/folders in the same window, download ZIPs, request resubmissions, track every student&apos;s submission records, and issue/edit certificates.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('submissions')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold transition-colors cursor-pointer ${
              activeTab === 'submissions'
                ? 'bg-[#1463F3] text-white'
                : 'border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/50'
            }`}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span>Submissions ({submissions.length})</span>
            {pendingCount > 0 && (
              <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                {pendingCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('records')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold transition-colors cursor-pointer ${
              activeTab === 'records'
                ? 'bg-[#1463F3] text-white'
                : 'border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/50'
            }`}
          >
            <FileCheck2 className="h-3.5 w-3.5" />
            <span>All Student Records ({students.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('certificates')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold transition-colors cursor-pointer ${
              activeTab === 'certificates'
                ? 'bg-[#1463F3] text-white'
                : 'border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/50'
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            <span>Certificates ({certificates.length})</span>
          </button>
          <button
            type="button"
            onClick={loadAll}
            title="Refresh records"
            aria-label="Refresh assignment records"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 text-slate-600 hover:text-[#1463F3] dark:border-slate-800 dark:text-slate-300 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {loading && !records ? (
        <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
          Loading assignment submissions, student records, and certificates...
        </div>
      ) : null}

      {/* TAB 1: SUBMISSIONS QUEUE */}
      {!loading && activeTab === 'submissions' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={submissionQuery}
                onChange={(e) => setSubmissionQuery(e.target.value)}
                placeholder="Search student, @username, assignment, or folder..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(
                [
                  { id: 'ALL', label: `All (${submissions.length})` },
                  { id: 'SUBMITTED', label: `Pending (${pendingCount})` },
                  { id: 'NEEDS_RESUBMISSION', label: `Resubmission (${resubmitCount})` },
                  { id: 'APPROVED', label: `Approved (${submissions.filter((s) => s.status === 'APPROVED').length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSubmissionFilter(tab.id)}
                  className={`rounded-xl px-3 py-1.5 font-semibold cursor-pointer ${
                    submissionFilter === tab.id
                      ? 'bg-[#1463F3] text-white'
                      : 'border border-slate-200 text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredSubmissions.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-[#090D16] p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No assignment submissions match your current filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredSubmissions.map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-[#090D16] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {sub.studentFullName}
                      </span>
                      <span className="font-mono text-slate-500 dark:text-slate-400">@{sub.studentUsername}</span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          sub.status === 'APPROVED'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : sub.status === 'NEEDS_RESUBMISSION'
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {sub.status === 'NEEDS_RESUBMISSION'
                          ? 'Resubmission Requested'
                          : sub.status === 'APPROVED'
                            ? 'Approved'
                            : 'Pending Review'}
                      </span>
                      <span className="font-mono text-[11px] text-[#1463F3] dark:text-sky-400">
                        Attempt #{sub.attemptNumber} · {sub.files.length} file{sub.files.length === 1 ? '' : 's'}
                        {sub.folderName ? ` (${sub.folderName})` : ''}
                      </span>
                    </div>
                    <p className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                      {sub.assignmentTitle}
                    </p>
                    {sub.notes && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1">
                        Student note: {sub.notes}
                      </p>
                    )}
                    {sub.facultyFeedback && (
                      <p className="text-xs text-rose-700 dark:text-rose-300">
                        Review feedback: {sub.facultyFeedback}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Submitted {new Date(sub.submittedAt).toLocaleString()}
                      {sub.gradeLabel ? ` · Grade: ${sub.gradeLabel}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setInspectingSubmission(sub)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1463F3] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F52D1] cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Open &amp; Review</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadSubmissionAsZip(sub)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#1463F3] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                    >
                      <Archive className="h-3.5 w-3.5" />
                      <span>Download (.zip)</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: EVERY STUDENT x EVERY ASSIGNMENT RECORDS LEDGER */}
      {!loading && activeTab === 'records' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative min-w-[210px] flex-1 max-w-xs">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={recordStudentQuery}
                  onChange={(e) => setRecordStudentQuery(e.target.value)}
                  placeholder="Filter student name or @username..."
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
                />
              </div>
              <select
                aria-label="Filter records by course"
                value={recordCourseFilter}
                onChange={(e) => {
                  setRecordCourseFilter(e.target.value as 'ALL' | CourseSlug);
                  setSelectedAssignmentId('ALL');
                }}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
              >
                <option value="ALL">All Courses ({assignments.length} assignments)</option>
                <option value="core-java">Core Java</option>
                <option value="advanced-java">Advanced Java</option>
                <option value="sql">SQL &amp; MySQL</option>
                <option value="react-js">React JS</option>
              </select>
              <select
                aria-label="Filter records by specific assignment"
                value={selectedAssignmentId}
                onChange={(e) => setSelectedAssignmentId(e.target.value)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 max-w-xs dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
              >
                <option value="ALL">All Assignments</option>
                {assignments
                  .filter((a) => recordCourseFilter === 'ALL' || a.courseSlug === recordCourseFilter)
                  .map((a, idx) => (
                    <option key={a.id} value={a.id}>
                      #{idx + 1} · {a.title}
                    </option>
                  ))}
              </select>
              <select
                aria-label="Filter records by submission status"
                value={recordStatusFilter}
                onChange={(e) => setRecordStatusFilter(e.target.value as 'ALL' | AssignmentRecordCellStatus)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="SUBMITTED">Submitted (Pending Review)</option>
                <option value="APPROVED">Approved</option>
                <option value="NEEDS_RESUBMISSION">Resubmission Requested</option>
                <option value="NOT_SUBMITTED">Not Submitted</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportRecordsCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-[#1463F3] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV Ledger</span>
            </button>
          </div>

          {/* Student Summary + Assignment Matrix Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-700 dark:bg-slate-900/70 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-3.5 sticky left-0 z-10 bg-slate-50 dark:bg-slate-900/95 min-w-[200px] border-r border-slate-200 dark:border-slate-800">
                    Student
                  </th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">Submitted</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">Approved</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">Resubmit</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">Not Submitted</th>
                  <th className="py-3 px-3 whitespace-nowrap border-r border-slate-200 dark:border-slate-800">
                    Certificate
                  </th>
                  {filteredAssignmentsForMatrix.map((a, idx) => (
                    <th key={a.id} className="py-3 px-2.5 min-w-[140px] font-medium" title={a.title}>
                      <div className="font-mono text-[10px] text-[#1463F3] dark:text-sky-400">A{idx + 1}</div>
                      <div className="truncate max-w-[140px]">{a.title.replace(/^Assignment\s*\d+:\s*/i, '')}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                {filteredStudentsForMatrix.map((st) => {
                  const studentCert = certificates.find((c) => c.studentUserId === st.studentUserId);
                  return (
                    <tr key={st.studentUserId} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/20">
                      <td className="py-2.5 px-3.5 sticky left-0 z-10 bg-white dark:bg-[#0F1624] border-r border-slate-200 dark:border-slate-800">
                        <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[185px]">
                          {st.fullName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate max-w-[185px]">
                          @{st.username} · Lv.{st.currentLevel}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-[#1463F3] dark:text-sky-400">
                        {st.submittedCount}/{st.totalAssignments}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                        {st.approvedCount}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-semibold text-rose-600 dark:text-rose-400">
                        {st.needsResubmissionCount}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono text-slate-500 dark:text-slate-400">
                        {st.notSubmittedCount}
                      </td>
                      <td className="py-2.5 px-3 border-r border-slate-200 dark:border-slate-800 whitespace-nowrap">
                        {studentCert ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setCertModal({ open: true, mode: 'view', certificate: studentCert })
                              }
                              className="rounded-lg bg-amber-50 border border-amber-300 px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-200 cursor-pointer"
                            >
                              View ({st.certificatesCount})
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setCertModal({ open: true, mode: 'edit', certificate: studentCert })
                              }
                              className="rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-[#1463F3] dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              title="Issue another certificate"
                              onClick={() =>
                                setCertModal({
                                  open: true,
                                  mode: 'create',
                                  initialStudentId: st.studentUserId,
                                })
                              }
                              className="rounded-lg border border-slate-300 px-1.5 py-1 text-[11px] font-semibold text-[#1463F3] hover:border-[#1463F3] dark:border-slate-700 dark:text-sky-400 cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setCertModal({
                                open: true,
                                mode: 'create',
                                initialStudentId: st.studentUserId,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-[#1463F3] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0F52D1] cursor-pointer"
                          >
                            <Award className="h-3 w-3" />
                            <span>Issue Cert</span>
                          </button>
                        )}
                      </td>
                      {filteredAssignmentsForMatrix.map((a) => {
                        const cell = st.byAssignment[a.id];
                        const status = cell?.status ?? 'NOT_SUBMITTED';
                        if (status === 'NOT_SUBMITTED') {
                          return (
                            <td key={a.id} className="py-2.5 px-2.5 text-[11px] text-slate-400 dark:text-slate-500">
                              Not Submitted
                            </td>
                          );
                        }
                        return (
                          <td key={a.id} className="py-2.5 px-2.5">
                            <button
                              type="button"
                              onClick={() => cell.submissionId && openSubmissionById(cell.submissionId)}
                              title="Click to open submitted files in same window"
                              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold whitespace-nowrap cursor-pointer ${
                                status === 'APPROVED'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-500/40'
                                  : status === 'NEEDS_RESUBMISSION'
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-500/40'
                                    : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-500/40'
                              }`}
                            >
                              {status === 'APPROVED' ? (
                                <CheckCircle2 className="h-3 w-3" />
                              ) : status === 'NEEDS_RESUBMISSION' ? (
                                <RotateCcw className="h-3 w-3" />
                              ) : (
                                <Eye className="h-3 w-3" />
                              )}
                              <span>
                                {status === 'APPROVED'
                                  ? `Approved (v${cell.attemptNumber})`
                                  : status === 'NEEDS_RESUBMISSION'
                                    ? `Resubmit (v${cell.attemptNumber})`
                                    : `Submitted (v${cell.attemptNumber})`}
                              </span>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: CERTIFICATES (ISSUE, EDIT, VIEW) */}
      {!loading && activeTab === 'certificates' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Provide verified A4 completion certificates to students, edit any certificate text or date anytime, and view or print in PDF/PNG/SVG.
            </p>
            <button
              type="button"
              onClick={() => setCertModal({ open: true, mode: 'create' })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1463F3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F52D1] cursor-pointer"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Issue New Certificate</span>
            </button>
          </div>

          {certificates.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-[#090D16] p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No certificates issued yet. Click &ldquo;Issue New Certificate&rdquo; to award one to a student.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="rounded-xl border border-amber-300/70 bg-amber-50/40 dark:border-amber-500/30 dark:bg-[#090D16] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="font-mono text-[11px] font-bold text-amber-700 dark:text-amber-300">
                        {cert.certificateCode}
                      </span>
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                        {cert.recipientName}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        @{cert.studentUsername} · {cert.programTitle}
                      </p>
                    </div>
                    <span className="rounded-lg bg-white dark:bg-slate-900 border border-amber-300/70 dark:border-amber-500/30 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-800 dark:text-amber-300 shrink-0">
                      {cert.issueDate}
                    </span>
                  </div>

                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5">
                    {cert.gradeOrScore && <p>Grade: <strong>{cert.gradeOrScore}</strong></p>}
                    <p>Issued by: {cert.issuedByName}</p>
                    {cert.remarks && <p className="text-slate-500 dark:text-slate-400">Note: {cert.remarks}</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-amber-200/70 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setCertModal({ open: true, mode: 'view', certificate: cert })}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>View &amp; Download</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCertModal({ open: true, mode: 'edit', certificate: cert })}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#1463F3] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit Certificate</span>
                    </button>
                    {confirmDeleteCertId === cert.id ? (
                      <div className="inline-flex items-center gap-1.5 ml-auto">
                        <button
                          type="button"
                          onClick={() => handleDeleteCertificate(cert.id)}
                          className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCertId(null)}
                          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCertId(cert.id)}
                        aria-label={`Delete certificate ${cert.certificateCode}`}
                        className="ml-auto rounded-lg p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <SubmissionViewerModal
        submission={inspectingSubmission}
        canReview={true}
        onClose={() => setInspectingSubmission(null)}
        onReviewed={() => loadAll()}
      />

      <CertificateStudioModal
        open={certModal.open}
        mode={certModal.mode}
        certificate={certModal.certificate}
        students={students}
        initialStudentId={certModal.initialStudentId}
        onClose={() => setCertModal({ open: false, mode: 'view' })}
        onSaved={() => loadAll()}
      />
    </section>
  );
}
