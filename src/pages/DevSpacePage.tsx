import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Code2, Database, FolderTree, Layers, Server } from 'lucide-react';
import { DEVSPACE_PROJECTS } from '../data/projects/devspaceProjects';
import { CodeBlock } from '../components/CodeBlock';
import { useAuth } from '../context/AuthContext';
import { api, extractApiError } from '../services/api';

export function DevSpacePage() {
  const { projectSlug } = useParams<{ projectSlug?: string }>();
  const navigate = useNavigate();
  const { user, setUser, isAuthenticated, notify } = useAuth();

  const selectedProject =
    DEVSPACE_PROJECTS.find((p) => p.slug === projectSlug) ?? DEVSPACE_PROJECTS[0];

  const [activeStepNum, setActiveStepNum] = useState<number>(1);
  const [activeFileIdx, setActiveFileIdx] = useState<number>(0);
  const [leftTab, setLeftTab] = useState<'steps' | 'architecture'>('steps');
  const [savingStep, setSavingStep] = useState(false);

  const step = selectedProject.steps.find((s) => s.stepNumber === activeStepNum) ?? selectedProject.steps[0];
  const activeFile = step.files[activeFileIdx] ?? step.files[0];

  const completedStepsForProject = new Set(
    (user?.completedProjectSteps ?? [])
      .filter((k) => k.startsWith(`${selectedProject.id}:`))
      .map((k) => Number(k.split(':')[1]))
  );

  const handleMarkStepComplete = async () => {
    if (!isAuthenticated) {
      notify('Sign in to track DevSpace step progress and earn XP', 'info');
      navigate('/auth');
      return;
    }
    setSavingStep(true);
    try {
      const { data } = await api.post(
        `/student/projects/${selectedProject.id}/steps/${step.stepNumber}/complete`
      );
      setUser(data.user);
      notify(
        data.xpAwarded > 0
          ? `Step ${step.stepNumber} completed! +${data.xpAwarded} XP`
          : `Step ${step.stepNumber} already completed`,
        'success'
      );
    } catch (err) {
      notify(extractApiError(err, 'Failed to save step progress'), 'error');
    } finally {
      setSavingStep(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* DevSpace Project Selector Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-cyan-400 mb-1.5">
            DEVSPACE · BUILD REAL WORLD PROJECTS
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {selectedProject.title}
          </h1>
          <p className="mt-1 text-sm text-slate-300">{selectedProject.tagline}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {DEVSPACE_PROJECTS.map((proj) => {
            const active = proj.id === selectedProject.id;
            return (
              <button
                key={proj.id}
                type="button"
                onClick={() => {
                  navigate(`/projects/${proj.slug}`);
                  setActiveStepNum(1);
                  setActiveFileIdx(0);
                }}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-800 bg-[#0B1120] text-slate-300 hover:border-slate-600'
                }`}
              >
                0{proj.number}. {proj.title}
              </button>
            );
          })}
        </div>
      </div>

      {/* Progress Summary */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0B1120] px-5 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-slate-300">
          <span>{selectedProject.difficulty}</span>
          <span aria-hidden="true">·</span>
          <span>{selectedProject.estimatedHours} Hours</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-cyan-400">+{selectedProject.xpReward} XP</span>
          <span aria-hidden="true">·</span>
          <span>{selectedProject.techStack.join(' / ')}</span>
        </div>
        <div className="font-mono text-emerald-400 tabular-nums">
          {completedStepsForProject.size}/{selectedProject.steps.length} Steps Completed
        </div>
      </div>

      {/* 3-Panel Interactive Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT PANEL: Steps, Checklist & Architecture */}
        <section className="lg:col-span-3 rounded-2xl border border-slate-800 bg-[#0B1120] overflow-hidden">
          <div className="grid grid-cols-2 border-b border-slate-800 bg-[#080C18]">
            <button
              type="button"
              onClick={() => setLeftTab('steps')}
              className={`py-2.5 text-xs font-semibold cursor-pointer ${
                leftTab === 'steps' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400'
              }`}
            >
              33 Build Steps
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('architecture')}
              className={`py-2.5 text-xs font-semibold cursor-pointer ${
                leftTab === 'architecture' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-slate-400'
              }`}
            >
              Architecture &amp; ER
            </button>
          </div>

          {leftTab === 'steps' ? (
            <div className="max-h-[640px] overflow-y-auto p-2 space-y-1">
              {selectedProject.steps.map((s) => {
                const active = s.stepNumber === step.stepNumber;
                const done = completedStepsForProject.has(s.stepNumber);
                return (
                  <button
                    key={s.stepNumber}
                    type="button"
                    onClick={() => {
                      setActiveStepNum(s.stepNumber);
                      setActiveFileIdx(0);
                    }}
                    className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-600/20 text-white font-semibold border border-blue-500/30'
                        : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                    }`}
                  >
                    <span className="truncate">
                      {String(s.stepNumber).padStart(2, '0')}. {s.title}
                    </span>
                    {done && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="max-h-[640px] overflow-y-auto p-4 space-y-5 text-xs">
              <div>
                <h3 className="font-semibold text-white mb-1 flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-cyan-400" />
                  <span>System Pipeline</span>
                </h3>
                <p className="text-slate-300 leading-relaxed">{selectedProject.architectureSummary}</p>
              </div>

              <div>
                <h3 className="font-semibold text-white mb-2 flex items-center gap-1.5">
                  <Database className="h-3.5 w-3.5 text-cyan-400" />
                  <span>MySQL ER Entities</span>
                </h3>
                <div className="space-y-2.5">
                  {selectedProject.erEntities.map((ent) => (
                    <div key={ent.name} className="rounded-lg border border-slate-800 bg-[#060913] p-2.5">
                      <div className="font-mono font-semibold text-cyan-300">{ent.name}</div>
                      <div className="text-[11px] text-slate-400 mt-1">{ent.columns.join(', ')}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{ent.relations}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-white mb-2 flex items-center gap-1.5">
                  <FolderTree className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Folder Tree</span>
                </h3>
                <pre className="rounded-lg border border-slate-800 bg-[#060913] p-3 font-mono text-[11px] text-slate-300 overflow-x-auto">
                  {selectedProject.folderTree.join('\n')}
                </pre>
              </div>
            </div>
          )}
        </section>

        {/* CENTER PANEL: Code Explorer & Source */}
        <section className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-cyan-400">
                  Step {step.stepNumber} · {step.phaseName}
                </p>
                <h2 className="font-display text-xl font-bold text-white mt-0.5">{step.title}</h2>
              </div>
              <button
                type="button"
                disabled={savingStep}
                onClick={handleMarkStepComplete}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                  completedStepsForProject.has(step.stepNumber)
                    ? 'border border-emerald-500/40 bg-emerald-950/60 text-emerald-300'
                    : 'bg-blue-600 text-white hover:bg-blue-500'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  {completedStepsForProject.has(step.stepNumber) ? 'Completed' : 'Mark Step Done'}
                </span>
              </button>
            </div>

            {/* File Explorer Tabs */}
            <div className="flex flex-wrap gap-2">
              {step.files.map((f, idx) => (
                <button
                  key={f.path}
                  type="button"
                  onClick={() => setActiveFileIdx(idx)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
                    idx === activeFileIdx
                      ? 'border border-cyan-500/50 bg-slate-900 text-cyan-300'
                      : 'border border-slate-800 bg-[#060913] text-slate-400 hover:text-white'
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  <span>{f.path.split('/').pop()}</span>
                </button>
              ))}
            </div>

            {activeFile && (
              <CodeBlock
                code={activeFile.content}
                language={activeFile.language}
                title={activeFile.path}
              />
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={step.stepNumber <= 1}
                onClick={() => { setActiveStepNum((n) => Math.max(1, n - 1)); setActiveFileIdx(0); }}
                className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                ← Previous Step
              </button>
              <button
                type="button"
                disabled={step.stepNumber >= selectedProject.steps.length}
                onClick={() => {
                  setActiveStepNum((n) => Math.min(selectedProject.steps.length, n + 1));
                  setActiveFileIdx(0);
                }}
                className="rounded-lg bg-slate-800 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
              >
                Next Step →
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL: Mentor Explanation, Output, API & Testing */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 space-y-4 text-sm">
            <div>
              <h3 className="text-xs font-semibold text-cyan-400 mb-1">What Are We Building?</h3>
              <p className="text-slate-200 leading-relaxed">{step.whatBuilding}</p>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-violet-400 mb-1">Why Are We Building It?</h3>
              <p className="text-slate-300 leading-relaxed text-xs sm:text-sm">{step.whyBuilding}</p>
            </div>
            <div>
              <h3 className="text-xs font-semibold text-slate-300 mb-1">What Does This Code Do?</h3>
              <p className="text-slate-400 leading-relaxed text-xs sm:text-sm">{step.codeExplanation}</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 space-y-3">
            <h3 className="text-xs font-semibold text-emerald-400">Expected Output</h3>
            <pre className="rounded-lg border border-slate-800 bg-[#060913] p-3 font-mono text-xs text-slate-200 whitespace-pre-wrap">
              {step.expectedOutput}
            </pre>

            {step.apiExample && (
              <>
                <h3 className="text-xs font-semibold text-cyan-400 pt-1 flex items-center gap-1.5">
                  <Server className="h-3.5 w-3.5" />
                  <span>API Request Example</span>
                </h3>
                <pre className="rounded-lg border border-slate-800 bg-[#060913] p-3 font-mono text-xs text-cyan-200 whitespace-pre-wrap">
                  {step.apiExample}
                </pre>
              </>
            )}

            {step.dbResult && (
              <>
                <h3 className="text-xs font-semibold text-amber-400 pt-1">MySQL Result Snapshot</h3>
                <pre className="rounded-lg border border-slate-800 bg-[#060913] p-3 font-mono text-xs text-amber-100 whitespace-pre-wrap">
                  {step.dbResult}
                </pre>
              </>
            )}

            <div className="pt-1">
              <h3 className="text-xs font-semibold text-slate-300 mb-1">How to Test It</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{step.testingGuide}</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
