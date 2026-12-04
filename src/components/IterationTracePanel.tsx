import { useState } from 'react';
import { ChevronDown, ChevronUp, Repeat } from 'lucide-react';
import { LoopTraceBlock } from '../utils/javaRunner';

function formatVarMap(vars: Record<string, string>, prevVars?: Record<string, string>) {
  const entries = Object.entries(vars);
  if (entries.length === 0) {
    return <span className="text-slate-500 font-mono text-[11px]">(no local changes)</span>;
  }
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px]">
      {entries.map(([k, v]) => {
        const changed = prevVars && prevVars[k] !== undefined && prevVars[k] !== v;
        return (
          <span key={k} className={changed ? 'text-lime-700 dark:text-lime-300 font-semibold' : 'text-slate-700 dark:text-slate-300'}>
            <span className="text-slate-500 dark:text-slate-400">{k}=</span>
            {v}
          </span>
        );
      })}
    </div>
  );
}

function formatPrintedText(printed: string) {
  if (printed === '(exited loop)') {
    return <span className="text-amber-700 dark:text-amber-300 font-mono text-[11px]">Condition false → Loop exits</span>;
  }
  if (!printed) {
    return <span className="text-slate-500 font-mono text-[11px]">(no console print this turn)</span>;
  }
  if (/^\s+$/.test(printed)) {
    return (
      <span className="text-cyan-700 dark:text-cyan-300 font-mono text-[11px]">
        "{printed}" ({printed.length} space{printed.length === 1 ? '' : 's'})
      </span>
    );
  }
  return <span className="text-emerald-700 dark:text-emerald-300 font-mono text-[11px] break-words">"{printed}"</span>;
}

interface IterationTracePanelProps {
  traces: LoopTraceBlock[];
  title?: string;
  defaultOpenCount?: number;
}

export function IterationTracePanel({
  traces,
  title = 'Iteration-by-Iteration Variable Trace',
  defaultOpenCount = 3,
}: IterationTracePanelProps) {
  const [showAllLoops, setShowAllLoops] = useState(false);

  if (!traces || traces.length === 0) return null;

  const visibleTraces = showAllLoops ? traces : traces.slice(0, defaultOpenCount);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Repeat className="h-4 w-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
          <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">{title}</h3>
        </div>
        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
          {traces.length} loop execution{traces.length === 1 ? '' : 's'} traced
        </span>
      </div>

      <div className="space-y-3">
        {visibleTraces.map((loop, idx) => (
          <div
            key={`${loop.loopId}-${loop.line}-${idx}`}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#080C18]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-100 px-4 py-2.5 dark:border-slate-800 dark:bg-[#0B1222]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-[11px] font-semibold text-cyan-700 dark:text-cyan-400 tabular-nums shrink-0">
                  Loop {idx + 1} · Line {loop.line} ({loop.loopType})
                </span>
                <code className="font-mono text-xs text-slate-800 dark:text-slate-200 truncate">{loop.headerText}</code>
              </div>
              <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                Ran {loop.totalIterations} iteration{loop.totalIterations === 1 ? '' : 's'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] text-slate-600 bg-slate-50 dark:border-slate-800/80 dark:text-slate-400 dark:bg-[#070B14]">
                    <th className="py-2 px-3 font-medium whitespace-nowrap">Turn</th>
                    <th className="py-2 px-3 font-medium whitespace-nowrap">Condition</th>
                    <th className="py-2 px-3 font-medium">Before Body</th>
                    <th className="py-2 px-3 font-medium">After Body &amp; Update</th>
                    <th className="py-2 px-3 font-medium">Printed This Turn</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                  {loop.entries.map((entry) => {
                    const isStop = entry.conditionResult !== 'true';
                    return (
                      <tr
                        key={entry.iteration}
                        className={isStop ? 'bg-amber-50/70 dark:bg-amber-950/15' : 'hover:bg-slate-50 dark:hover:bg-white/[0.02]'}
                      >
                        <td className="py-2 px-3 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap align-top">
                          {isStop ? 'Exit' : `#${entry.iteration}`}
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] whitespace-nowrap align-top">
                          <span className={isStop ? 'text-amber-700 dark:text-amber-300 font-semibold' : 'text-emerald-700 dark:text-emerald-400'}>
                            {entry.conditionResult}
                          </span>
                        </td>
                        <td className="py-2 px-3 align-top">{formatVarMap(entry.beforeVars)}</td>
                        <td className="py-2 px-3 align-top">
                          {isStop ? (
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">Loop ends cleanly</span>
                          ) : (
                            formatVarMap(entry.afterVars, entry.beforeVars)
                          )}
                        </td>
                        <td className="py-2 px-3 align-top">{formatPrintedText(entry.printedOutput)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {traces.length > defaultOpenCount && (
        <button
          type="button"
          onClick={() => setShowAllLoops((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-cyan-700 hover:border-cyan-500 dark:border-slate-700 dark:bg-[#0B1120] dark:text-cyan-300 dark:hover:border-cyan-400 cursor-pointer"
        >
          {showAllLoops ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          <span>
            {showAllLoops
              ? `Show first ${defaultOpenCount} loops`
              : `Show all ${traces.length} loop executions`}
          </span>
        </button>
      )}
    </div>
  );
}
