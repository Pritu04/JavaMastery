import { useEffect, useState } from 'react';
import { Award, Flame, Trophy } from 'lucide-react';
import { api, ensureArray, extractApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';

export function LeaderboardPage() {
  const [globalRows, setGlobalRows] = useState<any[]>([]);
  const [hallOfFame, setHallOfFame] = useState<any[]>([]);
  const [tab, setTab] = useState<'global' | 'hall'>('global');
  const [loading, setLoading] = useState(true);
  const { notify } = useAuth();

  useEffect(() => {
    api
      .get('/leaderboard')
      .then(({ data }) => {
        setGlobalRows(ensureArray(data?.global));
        setHallOfFame(ensureArray(data?.hallOfFame));
      })
      .catch((err) => notify(extractApiError(err, 'Unable to fetch leaderboard'), 'error'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400 mb-2">XP Universe &amp; Hall of Fame</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
            Global Rankings &amp; Arena Champions
          </h1>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-1">
          <button
            type="button"
            onClick={() => setTab('global')}
            className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'global'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Global XP Standings
          </button>
          <button
            type="button"
            onClick={() => setTab('hall')}
            className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'hall'
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            BattleZone Hall of Fame
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0B1120]" />
      ) : tab === 'global' ? (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#080C18] dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3.5">Rank</th>
                  <th className="px-5 py-3.5">Developer</th>
                  <th className="px-5 py-3.5">Level</th>
                  <th className="px-5 py-3.5 text-right">Streak</th>
                  <th className="px-5 py-3.5 text-right">Total XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70">
                {globalRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                    <td className="px-5 py-3.5 font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">#{row.rank}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900 dark:text-white">{row.fullName}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">@{row.username}</div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      Lvl {row.currentLevel} · {row.levelTitle}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums text-xs text-amber-700 dark:text-amber-300">
                      <span className="inline-flex items-center gap-1">
                        <Flame className="h-3.5 w-3.5" />
                        {row.streakDays}d
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-bold text-cyan-700 dark:text-cyan-400 tabular-nums">
                      {row.xpPoints.toLocaleString()} XP
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {hallOfFame.length === 0 ? (
            <div className="col-span-2 rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-10 text-center text-sm text-slate-600 dark:text-slate-400">
              Complete a live BattleZone match to crown the first champion!
            </div>
          ) : (
            hallOfFame.map((entry) => (
              <div key={entry.competitionId} className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-6 space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{entry.topicCategory}</span>
                  <Trophy className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                </div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">{entry.title}</h2>
                <div className="rounded-xl border border-amber-300 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-950/20 p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">Champion</p>
                    <p className="text-base font-bold text-slate-900 dark:text-white">{entry.champion.fullName}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">@{entry.champion.username}</p>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <p className="text-lg font-bold text-cyan-700 dark:text-cyan-400">{entry.champion.totalPoints} pts</p>
                    <p className="text-xs text-emerald-700 dark:text-emerald-400">{entry.champion.accuracyPct}% accuracy</p>
                  </div>
                </div>
                <div className="space-y-1.5 pt-1">
                  {entry.podium.map((p: any) => (
                    <div key={p.userId} className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 font-mono tabular-nums">
                      <span>#{p.rank} {p.fullName}</span>
                      <span>{p.totalPoints} pts</span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
