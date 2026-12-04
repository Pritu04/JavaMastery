import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Clock,
  Layers,
  ListChecks,
  Terminal,
} from 'lucide-react';
import {
  BATCH_TRACKS,
  BatchTrackId,
  DAILY_METHODOLOGY,
  EVALUATION_RUBRIC,
  FINAL_DELIVERABLES,
  INDUSTRY_READY_HABITS,
  INTERNSHIP_OVERVIEW,
  INTERNSHIP_PHASES,
  TRAINER_RECOMMENDATIONS,
} from '../data/curriculum/internshipSyllabus';

const DELIVERABLES_KEY = 'jm_internship_deliverables';
const TRACK_KEY = 'jm_internship_batch_track';

function loadCheckedDeliverables(): string[] {
  try {
    const raw = localStorage.getItem(DELIVERABLES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function loadSavedTrack(): BatchTrackId {
  try {
    const val = localStorage.getItem(TRACK_KEY);
    if (val === 'track-a' || val === 'track-b' || val === 'track-c' || val === 'track-d') {
      return val;
    }
  } catch {
    // ignore storage errors
  }
  return 'track-a';
}

export function InternshipRoadmapView() {
  const [selectedTrack, setSelectedTrack] = useState<BatchTrackId>(() => loadSavedTrack());
  const [checkedDeliverables, setCheckedDeliverables] = useState<string[]>(() => loadCheckedDeliverables());

  const checkedSet = useMemo(() => new Set(checkedDeliverables), [checkedDeliverables]);
  const activeTrack = BATCH_TRACKS.find((t) => t.id === selectedTrack) ?? BATCH_TRACKS[0];

  const handleTrackChange = (id: BatchTrackId) => {
    setSelectedTrack(id);
    try {
      localStorage.setItem(TRACK_KEY, id);
    } catch {
      // ignore storage errors
    }
  };

  const toggleDeliverable = (id: string) => {
    setCheckedDeliverables((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(DELIVERABLES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const totalMinutes = DAILY_METHODOLOGY.reduce((acc, s) => acc + s.minutes, 0);
  const totalWeight = EVALUATION_RUBRIC.reduce((acc, r) => acc + r.weightPct, 0);

  return (
    <div className="space-y-8">
      {/* Program Summary & Full Technology Stack */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-cyan-700 dark:text-cyan-400">
              {INTERNSHIP_OVERVIEW.subtitle}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {INTERNSHIP_OVERVIEW.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl">
              Structured from zero programming fundamentals to a database-backed Spring Boot + React Capstone project ready for technical interviews.
            </p>
          </div>
          <Link
            to="/projects/employee-management-system"
            className="inline-flex items-center gap-2 rounded-lg bg-lime-500 hover:bg-lime-400 dark:bg-lime-400 dark:hover:bg-lime-300 px-4 py-2.5 text-xs font-bold text-slate-950 transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
          >
            <Briefcase className="h-4 w-4" />
            <span>Open Capstone Projects</span>
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Duration</p>
            <p className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white tabular-nums">
              {INTERNSHIP_OVERVIEW.duration}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Training Level</p>
            <p className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
              {INTERNSHIP_OVERVIEW.level}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Training Approach</p>
            <p className="mt-1 font-display text-xl font-bold text-lime-700 dark:text-lime-400 tabular-nums">
              {INTERNSHIP_OVERVIEW.approach}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">Final Outcome</p>
            <p className="mt-1 font-display text-xl font-bold text-cyan-700 dark:text-cyan-300">
              {INTERNSHIP_OVERVIEW.outcome}
            </p>
          </div>
        </div>

        <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed pt-1">
          <span className="font-semibold text-slate-900 dark:text-white">Technology Stack: </span>
          <span>{INTERNSHIP_OVERVIEW.techStack.join(' · ')}</span>
        </div>
      </section>

      {/* Interactive Batch Level Selector (Track A / B / C / D) */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Customize Batch Pace by Student Background
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Select who you are training (or your own starting background) to adapt weekly pacing and lab depth.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {BATCH_TRACKS.map((track) => {
            const active = track.id === selectedTrack;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => handleTrackChange(track.id)}
                className={`text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                  active
                    ? 'border-lime-500 bg-lime-50 text-slate-900 dark:border-lime-400/70 dark:bg-lime-400/10 dark:text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#080C18] dark:text-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-mono font-semibold text-lime-700 dark:text-lime-400">{track.code}</div>
                <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{track.audience}</div>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm">
          <div>
            <p className="text-xs font-semibold text-cyan-700 dark:text-cyan-400 mb-1">Recommended Starting Point</p>
            <p className="text-slate-900 dark:text-white font-medium">{activeTrack.startingPhase}</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{activeTrack.recommendedWeekSplit}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-cyan-700 dark:text-cyan-400 mb-1">Batch Pacing Strategy</p>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{activeTrack.paceGuidance}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-cyan-700 dark:text-cyan-400 mb-1">Daily Practical Focus</p>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{activeTrack.dailyFocus}</p>
          </div>
        </div>
      </section>

      {/* 10-Phase Curriculum Roadmap (Week 1 to Week 12) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
              <span>10-Phase Industry Curriculum (Week 1 to Week 12)</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              Click any topic to open easy notes and runnable Java/SQL/React code windows.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {INTERNSHIP_PHASES.map((phase) => (
            <article
              key={phase.phaseNumber}
              className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] overflow-hidden"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 dark:border-slate-800/80 dark:bg-[#0D1426] px-5 py-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-semibold text-lime-700 dark:text-lime-400">
                      Phase {String(phase.phaseNumber).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-cyan-700 dark:text-cyan-300">{phase.duration}</span>
                    <span aria-hidden="true">·</span>
                    <span>{phase.badgeNote}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">{phase.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">{phase.objective}</p>
                </div>

                <Link
                  to={phase.practicePath}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-cyan-700 hover:border-cyan-500 hover:text-slate-950 dark:border-slate-700 dark:bg-[#080C18] dark:text-cyan-300 dark:hover:border-cyan-400 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
                >
                  <span>{phase.practiceLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="p-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
                    Chapters &amp; Practical Topics ({phase.topics.length})
                  </p>
                  <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/70 dark:divide-slate-800/70 dark:border-slate-800 dark:bg-[#080C18]">
                    {phase.topics.map((topicLink) => (
                      <Link
                        key={topicLink.label}
                        to={topicLink.path}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs sm:text-sm text-slate-700 hover:bg-slate-100 hover:text-cyan-700 dark:text-slate-200 dark:hover:bg-white/[0.03] dark:hover:text-cyan-300 transition-colors"
                      >
                        <span className="truncate">{topicLink.label}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-[#080C18] p-4 flex flex-col justify-between space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-lime-700 dark:text-lime-400 mb-1">
                      Industrial Practical &amp; Assignments
                    </p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white mb-2.5">
                      {phase.industrialPracticalTitle}
                    </p>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 list-disc pl-4">
                      {phase.industrialAssignments.map((item, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Daily 4-Hour Methodology & 100% Evaluation Rubric */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
              <span>Daily 4-Hour Industrial Teaching Pattern</span>
            </h2>
            <span className="font-mono text-xs text-lime-700 dark:text-lime-400 tabular-nums">
              Total: {totalMinutes / 60} Hours ({totalMinutes} min)
            </span>
          </div>

          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/70 dark:divide-slate-800 dark:border-slate-800 dark:bg-[#080C18]">
            {DAILY_METHODOLOGY.map((slot) => (
              <div key={slot.activity} className="p-3.5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{slot.activity}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">{slot.purpose}</p>
                </div>
                <span className="font-mono text-xs font-semibold text-cyan-700 dark:text-cyan-300 tabular-nums shrink-0">
                  {slot.minutes} min
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="h-5 w-5 text-lime-600 dark:text-lime-400" />
              <span>Practical Assessment &amp; Evaluation Rubric</span>
            </h2>
            <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
              Total: {totalWeight}%
            </span>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-[#080C18] p-4">
            {EVALUATION_RUBRIC.map((row) => (
              <div key={row.category} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                  <span className="font-semibold text-slate-900 dark:text-white">{row.category}</span>
                  <span className="font-mono font-bold text-lime-700 dark:text-lime-400 tabular-nums">{row.weightPct}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-cyan-500 dark:bg-cyan-400 rounded-full"
                    style={{ width: `${row.weightPct * 3.5}%` }}
                  />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">{row.focus}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Industry Habits, Trainer Recommendations & Interactive Deliverables Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Terminal className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
              <span>Industry-Ready Engineering Skills</span>
            </h2>
            <ul className="mt-3 space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 list-disc pl-4">
              {INDUSTRY_READY_HABITS.map((habit, i) => (
                <li key={i} className="leading-relaxed">
                  {habit}
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-sm font-bold text-lime-700 dark:text-lime-400">Core Training Principles</h3>
            {TRAINER_RECOMMENDATIONS.map((rec) => (
              <div key={rec.title} className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080C18] p-3.5">
                <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">{rec.title}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">{rec.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ListChecks className="h-5 w-5 text-lime-600 dark:text-lime-400" />
                <span>Final Internship Deliverables Checklist</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Track every required artifact before final graduation and viva.
              </p>
            </div>
            <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
              {checkedSet.size} / {FINAL_DELIVERABLES.length} Ready
            </span>
          </div>

          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/70 dark:divide-slate-800 dark:border-slate-800 dark:bg-[#080C18]">
            {FINAL_DELIVERABLES.map((item) => {
              const checked = checkedSet.has(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleDeliverable(item.id)}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-100 dark:hover:bg-white/[0.02] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        checked ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-600'
                      }`}
                    />
                    <span
                      className={`text-xs sm:text-sm truncate ${
                        checked ? 'text-emerald-700 dark:text-emerald-300 line-through' : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">{item.target}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
