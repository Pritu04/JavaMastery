import { KeyboardEvent, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  FolderArchive,
  Laptop,
  Play,
  Repeat,
  RotateCcw,
  Terminal,
} from 'lucide-react';
import { runPracticeSnippet, RunResult } from '../utils/javaRunner';
import {
  downloadIntelliJProjectZip,
  downloadSingleSourceFile,
  extractJavaClassName,
} from '../utils/intellijExport';
import { buildCompleteCodeLineNotes } from '../utils/detailedNotes';
import { buildDeepDiveFromRunResult } from '../utils/deepDiveBuilder';
import { DeepDivePanel } from './DeepDivePanel';

interface CodePlaygroundWindowProps {
  initialCode: string;
  language?: 'java' | 'sql' | 'tsx';
  title?: string;
  expectedOutput?: string;
  defaultOpenIntelliJ?: boolean;
  layout?: 'stacked' | 'split';
}

export function CodePlaygroundWindow({
  initialCode,
  language = 'java',
  title = 'Practice Program',
  expectedOutput,
  defaultOpenIntelliJ = false,
  layout = 'stacked',
}: CodePlaygroundWindowProps) {
  const [code, setCode] = useState(initialCode);
  const [stdinText, setStdinText] = useState('5 10');
  const [showStdin, setShowStdin] = useState(false);
  const [showIntelliJ, setShowIntelliJ] = useState(defaultOpenIntelliJ);
  const [copied, setCopied] = useState(false);
  const [downloadMsg, setDownloadMsg] = useState('');
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [outputTab, setOutputTab] = useState<'console' | 'iterations' | 'lines'>('console');

  useEffect(() => {
    setCode(initialCode);
    setRunResult(null);
    setOutputTab('console');
    setDownloadMsg('');
  }, [initialCode, title]);

  const fileName = useMemo(() => {
    if (language === 'java') return `${extractJavaClassName(code)}.java`;
    if (language === 'sql') return 'query.sql';
    return 'Example.tsx';
  }, [code, language]);

  const liveLineNotes = useMemo(
    () => buildCompleteCodeLineNotes(code, language, title),
    [code, language, title]
  );

  const liveDeepDive = useMemo(() => {
    if (!runResult || !runResult.ok) return null;
    if ((runResult.executionTimeline?.length ?? 0) === 0 && (runResult.iterationTraces?.length ?? 0) === 0) {
      return null;
    }
    return buildDeepDiveFromRunResult(code, title, runResult, language);
  }, [code, language, runResult, title]);

  const lineNumbers = useMemo(() => {
    const count = Math.max(1, code.split('\n').length);
    return Array.from({ length: count }, (_, idx) => idx + 1);
  }, [code]);

  const handleRun = () => {
    const res = runPracticeSnippet(code, language, stdinText, expectedOutput);
    setRunResult(res);
  };

  const handleOpenIterations = () => {
    if (!runResult && language === 'java') {
      const res = runPracticeSnippet(code, language, stdinText, expectedOutput);
      setRunResult(res);
    }
    setOutputTab('iterations');
  };

  const handleReset = () => {
    setCode(initialCode);
    setRunResult(null);
    setOutputTab('console');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored cleanly in sandboxed frames
    }
  };

  const handleDownloadSource = () => {
    const saved = downloadSingleSourceFile(code, language, title);
    setDownloadMsg(`Downloaded ${saved}`);
    window.setTimeout(() => setDownloadMsg(''), 3000);
  };

  const handleDownloadIntelliJZip = () => {
    const saved = downloadIntelliJProjectZip(code, title, language);
    setDownloadMsg(`Downloaded IntelliJ Project: ${saved}`);
    window.setTimeout(() => setDownloadMsg(''), 3500);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = code.slice(0, start) + '    ' + code.slice(end);
      setCode(next);
      window.requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      });
    } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRun();
    }
  };

  const hasEdited = code !== initialCode;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#050811]">
      {/* Window Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-100 px-4 py-3 dark:border-slate-800 dark:bg-[#0B1120]">
        <div className="flex items-center gap-2.5 min-w-0">
          <Terminal className="h-4 w-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
          <span className="font-mono text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
            {fileName}
          </span>
          <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
            · {language === 'java' ? 'Java 21 Runner' : language === 'sql' ? 'MySQL Sandbox' : 'React / TSX'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRun}
            className="inline-flex items-center gap-1.5 rounded-lg bg-lime-500 hover:bg-lime-400 dark:bg-lime-400 dark:hover:bg-lime-300 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Run Program</span>
          </button>

          {language === 'java' && (
            <button
              type="button"
              onClick={() => setShowStdin((v) => !v)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showStdin
                  ? 'border-cyan-500 bg-cyan-50 text-cyan-800 dark:border-cyan-400/50 dark:bg-cyan-950/50 dark:text-cyan-300'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-500'
              }`}
            >
              Input (stdin)
            </button>
          )}

          {hasEdited && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-400 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-500 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-cyan-500 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-cyan-500/50 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowIntelliJ((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showIntelliJ
                ? 'border-cyan-500 bg-cyan-100 text-cyan-900 dark:border-cyan-400 dark:bg-cyan-500/15 dark:text-cyan-200'
                : 'border-cyan-300 bg-cyan-50 text-cyan-800 hover:border-cyan-500 dark:border-cyan-500/40 dark:bg-cyan-950/40 dark:text-cyan-300 dark:hover:border-cyan-400'
            }`}
          >
            <Laptop className="h-3.5 w-3.5" />
            <span>Use in IntelliJ IDEA</span>
          </button>
        </div>
      </div>

      {/* Optional Stdin Bar */}
      {showStdin && language === 'java' && (
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2 dark:border-slate-800 dark:bg-[#080C18]">
          <label htmlFor={`stdin-${fileName}`} className="text-xs font-medium text-cyan-700 dark:text-cyan-300 whitespace-nowrap">
            Scanner Input (stdin):
          </label>
          <input
            id={`stdin-${fileName}`}
            name="stdin"
            type="text"
            value={stdinText}
            onChange={(e) => setStdinText(e.target.value)}
            placeholder="e.g. 5 10"
            className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-cyan-500 focus:outline-none dark:border-slate-700 dark:bg-[#050811] dark:text-white dark:placeholder-slate-500 dark:focus:border-cyan-400"
          />
          <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Used by Scanner.nextInt() / nextLine()
          </span>
        </div>
      )}

      {/* IntelliJ IDEA Quick-Start & Export Drawer */}
      {showIntelliJ && (
        <div className="border-b border-slate-200 bg-sky-50/60 p-4 sm:p-5 space-y-4 dark:border-slate-800 dark:bg-[#0A1224]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Run This Java Program in IntelliJ IDEA
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Download a ready-to-open IntelliJ IDEA starter project (includes <code className="text-cyan-700 dark:text-cyan-300">.idea/</code> config, JDK 21 module settings, and source folder) or grab the single <code className="text-cyan-700 dark:text-cyan-300">.java</code> file.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleDownloadSource}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-cyan-500 dark:border-slate-700 dark:bg-[#07090E] dark:text-white dark:hover:border-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>Download {fileName}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadIntelliJZip}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FolderArchive className="h-3.5 w-3.5" />
                <span>Download IntelliJ Project (.zip)</span>
              </button>
            </div>
          </div>

          {downloadMsg && (
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{downloadMsg}</p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1 dark:border-slate-800 dark:bg-[#070B16]">
              <p className="font-semibold text-cyan-700 dark:text-cyan-300">1. Install IntelliJ &amp; JDK 21</p>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                Use free IntelliJ IDEA Community Edition. Inside IntelliJ: <span className="text-slate-900 dark:text-slate-200">File → Project Structure → SDK → Download JDK (Temurin 21)</span>.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1 dark:border-slate-800 dark:bg-[#070B16]">
              <p className="font-semibold text-cyan-700 dark:text-cyan-300">2. Open Extracted Project</p>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                Unzip the downloaded folder, click <span className="text-slate-900 dark:text-slate-200">File → Open</span>, select the folder, and open <code className="text-slate-900 dark:text-slate-200">src/{fileName}</code>.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1 dark:border-slate-800 dark:bg-[#070B16]">
              <p className="font-semibold text-cyan-700 dark:text-cyan-300">3. Run &amp; Essential Shortcuts</p>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                Click the green <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Run ▶</span> arrow or press <kbd className="text-slate-900 dark:text-slate-200 font-mono">Shift+F10</kbd>. Type <code className="text-slate-900 dark:text-slate-200">psvm</code> + Tab or <code className="text-slate-900 dark:text-slate-200">sout</code> + Tab to code faster.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Editor + Output Split or Stacked */}
      <div className={layout === 'split' ? 'grid grid-cols-1 xl:grid-cols-2 divide-y xl:divide-y-0 xl:divide-x divide-slate-200 dark:divide-slate-800' : 'divide-y divide-slate-200 dark:divide-slate-800'}>
        {/* Code Editor Area */}
        <div className="flex bg-white dark:bg-[#050811] min-h-[240px]">
          <div
            aria-hidden="true"
            className="select-none border-r border-slate-200 bg-slate-100 px-3 py-4 text-right font-mono text-xs leading-6 text-slate-400 dark:border-slate-800/80 dark:bg-[#070B15] dark:text-slate-600 tabular-nums"
          >
            {lineNumbers.map((num) => (
              <div key={num}>{num}</div>
            ))}
          </div>
          <textarea
            id={`editor-${fileName}`}
            name="codeEditor"
            aria-label={`${title} code editor`}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            rows={Math.max(10, Math.min(20, code.split('\n').length + 1))}
            className="w-full resize-y bg-transparent p-4 font-mono text-xs sm:text-sm leading-6 text-slate-900 dark:text-slate-100 focus:outline-none overflow-x-auto"
          />
        </div>

        {/* Live Console Output, Iteration Tracer & Line-by-Line Explanation */}
        <div className="bg-slate-50/70 dark:bg-[#080C18] p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 border-b border-slate-200 dark:border-slate-800/80 pb-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setOutputTab('console')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    outputTab === 'console'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white border border-transparent'
                  }`}
                >
                  <Terminal className="h-3.5 w-3.5" />
                  <span>Console Output</span>
                </button>

                {language === 'java' && (
                  <button
                    type="button"
                    onClick={handleOpenIterations}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      outputTab === 'iterations'
                        ? 'bg-cyan-50 text-cyan-800 border border-cyan-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30'
                        : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white border border-transparent'
                    }`}
                  >
                    <Repeat className="h-3.5 w-3.5" />
                    <span>
                      Deep Dive Trace
                      {liveDeepDive
                        ? ` (${liveDeepDive.steps.length})`
                        : ''}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setOutputTab('lines')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    outputTab === 'lines'
                      ? 'bg-blue-50 text-blue-800 border border-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white border border-transparent'
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  <span>Explain Every Line ({liveLineNotes.length})</span>
                </button>
              </div>

              <span className="text-[11px] text-slate-500 font-mono">
                {runResult?.ok ? `Ran in ${runResult.elapsedMs} ms` : 'Editable · Ctrl+Enter'}
              </span>
            </div>

            {outputTab === 'console' && (
              <>
                {runResult ? (
                  <div className="space-y-3">
                    {runResult.output && (
                      <pre className="font-mono text-xs sm:text-sm text-slate-900 dark:text-slate-100 whitespace-pre-wrap leading-relaxed">
                        {runResult.output}
                      </pre>
                    )}
                    {runResult.error && (
                      <div className="rounded-lg border border-rose-300 bg-rose-50 p-3 text-xs font-mono text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200 whitespace-pre-wrap leading-relaxed">
                        {runResult.error}
                        {runResult.requiresExternalIde && (
                          <div className="mt-2.5">
                            <button
                              type="button"
                              onClick={handleDownloadIntelliJZip}
                              className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 font-sans text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
                            >
                              <FolderArchive className="h-3.5 w-3.5" />
                              <span>Download IntelliJ + Maven Project (.zip)</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : expectedOutput ? (
                  <pre className="font-mono text-xs sm:text-sm text-slate-600 dark:text-slate-400 whitespace-pre-wrap leading-relaxed">
                    {expectedOutput}
                  </pre>
                ) : (
                  <p className="font-mono text-xs text-slate-500">
                    Edit the code on the left and click Run Program to execute.
                  </p>
                )}
              </>
            )}

            {outputTab === 'iterations' && language === 'java' && (
              <div className="space-y-3">
                {liveDeepDive ? (
                  <DeepDivePanel
                    report={liveDeepDive}
                    title="Live Deep Dive: Iterations, Variable States & Logic Flow"
                    compact
                    defaultOpenSteps={6}
                  />
                ) : (
                  <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-700 dark:border-slate-800 dark:bg-[#070B14] dark:text-slate-300 space-y-1.5">
                    <p className="font-semibold text-slate-900 dark:text-white">No runtime timeline generated for this snippet.</p>
                    <p className="text-slate-600 dark:text-slate-400">
                      This program uses external Spring Boot/JDBC libraries or requires a <code className="text-cyan-700 dark:text-cyan-300">main(String[] args)</code> method. Switch to{' '}
                      <button
                        type="button"
                        onClick={() => setOutputTab('lines')}
                        className="text-cyan-700 dark:text-cyan-300 underline cursor-pointer"
                      >
                        Explain Every Line
                      </button>{' '}
                      to inspect each statement step-by-step.
                    </p>
                  </div>
                )}
              </div>
            )}

            {outputTab === 'lines' && (
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800/70 rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#070B14]">
                {liveLineNotes.map((item, idx) => (
                  <div key={idx} className="p-3 space-y-1">
                    <code className="block font-mono text-xs text-cyan-700 dark:text-cyan-300 break-words">
                      {idx + 1}. {item.line}
                    </code>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{item.meaning}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
