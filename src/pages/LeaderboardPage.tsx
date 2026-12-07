import { useEffect, useState } from 'react';
import { Award, Crown, Flame, Medal, Trophy } from 'lucide-react';
import { api, ensureArray, extractApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface PodiumStyle {
  rankLabel: string;
  card: string;
  row: string;
  rankText: string;
  nameText: string;
  xpText: string;
  iconBg: string;
  iconColor: string;
  Icon: typeof Crown;
}

const TOP_THREE_STYLES: Record<number, PodiumStyle> = {
  1: {
    rankLabel: '1st Place',
    card: 'border-amber-300 bg-gradient-to-br from-amber-50 via-yellow-50/70 to-white shadow-xs dark:shadow-none dark:border-amber-500/45 dark:from-[#261B06] dark:via-[#1C1407] dark:to-[#0F1422]',
    row: 'bg-amber-50/85 hover:bg-amber-100/75 dark:bg-amber-500/12 dark:hover:bg-amber-500/18',
    rankText: 'text-amber-700 dark:text-amber-300',
    nameText: 'text-amber-950 dark:text-amber-100',
    xpText: 'text-amber-700 dark:text-amber-300',
    iconBg: 'bg-amber-500/15 dark:bg-amber-400/20',
    iconColor: 'text-amber-600 dark:text-amber-300',
    Icon: Crown,
  },
  2: {
    rankLabel: '2nd Place',
    card: 'border-sky-300 bg-gradient-to-br from-sky-50 via-cyan-50/60 to-white shadow-xs dark:shadow-none dark:border-sky-500/45 dark:from-[#081F36] dark:via-[#0A1829] dark:to-[#0F1422]',
    row: 'bg-sky-50/85 hover:bg-sky-100/75 dark:bg-sky-500/12 dark:hover:bg-sky-500/18',
    rankText: 'text-sky-700 dark:text-sky-300',
    nameText: 'text-sky-950 dark:text-sky-100',
    xpText: 'text-sky-700 dark:text-sky-300',
    iconBg: 'bg-sky-500/15 dark:bg-sky-400/20',
    iconColor: 'text-sky-600 dark:text-sky-300',
    Icon: Award,
  },
  3: {
    rankLabel: '3rd Place',
    card: 'border-emerald-300 bg-gradient-to-br from-emerald-50 via-teal-50/60 to-white shadow-xs dark:shadow-none dark:border-emerald-500/45 dark:from-[#07241B] dark:via-[#0A1B17] dark:to-[#0F1422]',
    row: 'bg-emerald-50/85 hover:bg-emerald-100/75 dark:bg-emerald-500/12 dark:hover:bg-emerald-500/18',
    rankText: 'text-emerald-700 dark:text-emerald-300',
    nameText: 'text-emerald-950 dark:text-emerald-100',
    xpText: 'text-emerald-700 dark:text-emerald-300',
    iconBg: 'bg-emerald-500/15 dark:bg-emerald-400/20',
    iconColor: 'text-emerald-600 dark:text-emerald-300',
    Icon: Medal,
  },
};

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

  const topThree = globalRows.slice(0, 3);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cyan-700 dark:text-cyan-400 mb-2">XP Universe &amp; Hall of Fame</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
            Global Rankings &amp; Arena Champions
          </h1>
        </div>

        <div className="flex flex-wrap rounded-lg border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-1 gap-1">
          <button
            type="button"
            onClick={() => setTab('global')}
            className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
            className={`rounded-md px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
        <div className="space-y-6">
          {topThree.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {topThree.map((row, idx) => {
                const rankPos = Number(row.rank) || idx + 1;
                const style = TOP_THREE_STYLES[rankPos] ?? TOP_THREE_STYLES[1];
                const RankIcon = style.Icon;
                return (
                  <div
                    key={row.id ?? idx}
                    className={`rounded-2xl border p-5 space-y-3 ${style.card}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${style.iconBg}`}>
                          <RankIcon className={`h-4 w-4 ${style.iconColor}`} />
                        </span>
                        <span className={`font-mono text-xs font-bold tabular-nums ${style.rankText}`}>
                          #{rankPos} · {style.rankLabel}
                        </span>
                      </div>
                      <span className={`font-mono text-xs font-semibold tabular-nums ${style.rankText}`}>
                        {row.streakDays}d streak
                      </span>
                    </div>

                    <div>
                      <p className={`font-display text-lg font-bold truncate ${style.nameText}`}>{row.fullName}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                        @{row.username} · Lvl {row.currentLevel} · {row.levelTitle}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800/70 flex items-center justify-between">
                      <span className="text-xs text-slate-600 dark:text-slate-400">Total XP</span>
                      <span className={`font-mono text-lg font-bold tabular-nums ${style.xpText}`}>
                        {Number(row.xpPoints ?? 0).toLocaleString()} XP
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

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
                  {globalRows.map((row, idx) => {
                    const rankPos = Number(row.rank) || idx + 1;
                    const podium = rankPos <= 3 ? TOP_THREE_STYLES[rankPos] : undefined;
                    const PodiumIcon = podium?.Icon;

                    return (
                      <tr
                        key={row.id ?? idx}
                        className={podium ? podium.row : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'}
                      >
                        <td className="px-5 py-3.5 font-mono font-bold tabular-nums">
                          {podium && PodiumIcon ? (
                            <span className={`inline-flex items-center gap-1.5 ${podium.rankText}`}>
                              <PodiumIcon className={`h-4 w-4 shrink-0 ${podium.iconColor}`} />
                              <span>#{rankPos}</span>
                              <span className="text-[11px] font-sans font-semibold">· {podium.rankLabel}</span>
                            </span>
                          ) : (
                            <span className="text-slate-600 dark:text-slate-400">#{rankPos}</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className={`font-semibold ${podium ? podium.nameText : 'text-slate-900 dark:text-white'}`}>
                            {row.fullName}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">@{row.username}</div>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                          Lvl {row.currentLevel} · {row.levelTitle}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums text-xs text-amber-700 dark:text-amber-300">
                          <span className="inline-flex items-center justify-end gap-1">
                            <Flame className="h-3.5 w-3.5" />
                            {row.streakDays}d
                          </span>
                        </td>
                        <td
                          className={`px-5 py-3.5 text-right font-mono font-bold tabular-nums ${
                            podium ? podium.xpText : 'text-cyan-700 dark:text-cyan-400'
                          }`}
                        >
                          {Number(row.xpPoints ?? 0).toLocaleString()} XP
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {hallOfFame.length === 0 ? (
            <div className="md:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-xs dark:shadow-none dark:border-slate-800 dark:bg-[#0B1120] p-10 text-center text-sm text-slate-600 dark:text-slate-400">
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
                  {entry.podium.map((p: any, pIdx: number) => {
                    const podiumRank = Number(p.rank) || pIdx + 1;
                    const podium = podiumRank <= 3 ? TOP_THREE_STYLES[podiumRank] : undefined;
                    return (
                      <div
                        key={p.userId}
                        className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-mono tabular-nums ${
                          podium ? podium.row : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className={podium ? `font-semibold ${podium.rankText}` : ''}>
                          #{podiumRank} {p.fullName}
                        </span>
                        <span className={podium ? `font-bold ${podium.xpText}` : ''}>{p.totalPoints} pts</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

