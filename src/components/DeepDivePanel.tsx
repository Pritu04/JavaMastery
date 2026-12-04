import { useState } from 'react';
import { ChevronDown, ChevronUp, Cpu, GitBranch, Layers } from 'lucide-react';
import { DeepDiveReport } from '../utils/deepDiveBuilder';
import { IterationTracePanel } from './IterationTracePanel';

interface DeepDivePanelProps {
  report: DeepDiveReport;
  title?: string;
  compact?: boolean;
  defaultOpenSteps?: number;
}

export function DeepDivePanel({
  report,
  title = 'Deep Dive: Step-by-Step Iterations, Variable State & Logic Flow',
  compact = false,
  defaultOpenSteps = 8,
}: DeepDivePanelProps) {
  const [showAllSteps, setShowAllSteps] = useState(false);

  if (!report || (report.steps.length === 0 && report.loopTraces.length === 0)) {
    return null;
  }

  const limit = compact ? Math.min(4, defaultOpenSteps) : defaultOpenSteps;
  const visibleSteps = showAllSteps ? report.steps : report.steps.slice(0, limit);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-cyan-200 bg-white dark:border-cyan-500/30 dark:bg-[#080C18] overflow-hidden">
        {/* Header */}
        <div className="border-b border-slate-200 bg-slate-100 px-4 py-3 flex flex-wrap items-center justify-between gap-2 dark:border-slate-800 dark:bg-[#0B1222]">
          <div className="flex items-center gap-2 min-w-0">
            <Cpu className="h-4 w-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
            <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
              {title}
            </h3>
          </div>
          <span className="font-mono text-[11px] text-lime-700 dark:text-lime-400 tabular-nums shrink-0">
            {report.usedLiveExecution ? 'Live Runtime Trace' : 'Execution & Data Flow'} · {report.steps.length} step
            {report.steps.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="p-4 space-y-4">
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{report.summary}</p>

          {/* Variable & State Watchlist */}
          {report.variableWatchlist.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-400">
                <Layers className="h-3.5 w-3.5 shrink-0" />
                <span>Key Variables &amp; State Watched in This Step</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {report.variableWatchlist.map((v) => (
                  <div
                    key={v.name}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 flex items-start gap-2 dark:border-slate-800 dark:bg-[#050811]"
                  >
                    <code className="font-mono text-xs font-semibold text-lime-700 dark:text-lime-300 shrink-0">{v.name}</code>
                    <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{v.role}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Step-by-Step Timeline */}
          {visibleSteps.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <GitBranch className="h-3.5 w-3.5 shrink-0" />
                <span>Logic Flow &amp; Variable State Snapshots</span>
              </div>

              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/60 dark:divide-slate-800/80 dark:border-slate-800 dark:bg-[#050811]">
                {visibleSteps.map((step) => (
                  <div key={step.stepNumber} className="p-3.5 sm:p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-xs font-bold text-cyan-700 dark:text-cyan-400 tabular-nums shrink-0">
                          Step {String(step.stepNumber).padStart(2, '0')}
                        </span>
                        <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                          {step.stepTitle}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                        {step.phase}
                      </span>
                    </div>

                    <code className="block rounded-md border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-cyan-800 dark:border-slate-800/90 dark:bg-[#090E1C] dark:text-cyan-200 overflow-x-auto">
                      {step.codeOrClause}
                    </code>

                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                      <span className="font-semibold text-amber-700 dark:text-amber-300">Logic Flow: </span>
                      {step.logicFlow}
                    </p>

                    {step.variableStates.length > 0 && (
                      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 flex flex-wrap gap-x-4 gap-y-1.5 font-mono text-[11px] dark:border-slate-800/80 dark:bg-[#080C18]">
                        <span className="text-slate-500 dark:text-slate-400 font-sans font-semibold">Variables After:</span>
                        {step.variableStates.map((vs) => (
                          <span
                            key={vs.name}
                            className={vs.changed ? 'text-lime-700 dark:text-lime-300 font-semibold' : 'text-slate-700 dark:text-slate-300'}
                          >
                            <span className="text-slate-500 dark:text-slate-400">{vs.name}=</span>
                            {vs.value}
                            {vs.changed && <span className="text-cyan-600 dark:text-cyan-400 ml-1">(updated)</span>}
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      <span className="font-semibold text-cyan-700 dark:text-cyan-400">Annotation: </span>
                      {step.annotation}
                    </p>
                  </div>
                ))}
              </div>

              {report.steps.length > limit && (
                <button
                  type="button"
                  onClick={() => setShowAllSteps((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-cyan-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-[#0B1120] dark:text-cyan-300 dark:hover:border-cyan-400 cursor-pointer"
                >
                  {showAllSteps ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  <span>
                    {showAllSteps
                      ? `Show first ${limit} steps`
                      : `Show all ${report.steps.length} Deep Dive steps`}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Iteration-by-Iteration Loop & Stream Pass Table */}
      {report.loopTraces.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-[#0B1120]">
          <IterationTracePanel
            traces={report.loopTraces}
            title="Deep Dive: Every Loop & Stream Iteration Breakdown"
            defaultOpenCount={compact ? 2 : 3}
          />
        </div>
      )}
    </div>
  );
}
