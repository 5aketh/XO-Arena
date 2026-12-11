import React, { useMemo, useState } from 'react';
import { ALGO_MAP } from '../Algorithms';
import { MatchRecord } from '../types/arena';

export interface RankTableRow {
  id?: string;
  algoId?: string;
  name: string;
  shortName?: string;
  iconSrc?: string;
  wins: number;
  losses?: number;
  draws?: number;
  games?: number;
  played?: number;
  matchesPlayed?: number;
  winRate: number;
  points?: number;
  tournamentsPlayed?: number;
  totalTournaments?: number;
  tournamentWins?: number;
  mostWonAgainst?: string | null;
  mostLostAgainst?: string | null;
  wonAgainst?: string | null;
  lostAgainst?: string | null;
}

interface RankTableProps {
  standings: RankTableRow[];
  matches?: MatchRecord[];
  onSelectAlgorithm?: (algoId: string) => void;
}

type SortKey =
  | 'rank'
  | 'wins'
  | 'winRate'
  | 'games'
  | 'tournamentsPlayed'
  | 'tournamentWins';

function formatOpponentLabel(oppId?: string | null): string {
  if (!oppId) return '—';
  const entry = ALGO_MAP[oppId];
  return entry?.shortName || entry?.name || oppId;
}

export const RankTable: React.FC<RankTableProps> = ({
  standings,
  onSelectAlgorithm,
}) => {
  const [sortBy, setSortBy] = useState<SortKey>('rank');
  const [asc, setAsc] = useState<boolean>(true);

  const sortedRows = useMemo(() => {
    const withRank = standings.map((row, idx) => ({
      ...row,
      rank: idx + 1,
      totalGames: row.games ?? row.played ?? row.matchesPlayed ?? 0,
      tournamentsCount: row.tournamentsPlayed ?? row.totalTournaments ?? 0,
      tWinsCount: row.tournamentWins ?? 0,
    }));

    return withRank.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'rank') cmp = a.rank - b.rank;
      else if (sortBy === 'wins') cmp = a.wins - b.wins;
      else if (sortBy === 'winRate') cmp = a.winRate - b.winRate;
      else if (sortBy === 'games') cmp = a.totalGames - b.totalGames;
      else if (sortBy === 'tournamentsPlayed')
        cmp = a.tournamentsCount - b.tournamentsCount;
      else if (sortBy === 'tournamentWins') cmp = a.tWinsCount - b.tWinsCount;
      return asc ? cmp : -cmp;
    });
  }, [standings, sortBy, asc]);

  const toggleSort = (key: SortKey) => {
    if (sortBy === key) {
      setAsc((prev) => !prev);
    } else {
      setSortBy(key);
      setAsc(key === 'rank');
    }
  };

  return (
    <>
      <div className="text-center max-w-2xl mx-auto mb-10">
        <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
          Algorithm Leaderboard
        </h2>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Rank all the algorithms for comparison.
        </p>
      </div>
      <section className="glass-panel rounded-2xl p-5 sm:p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse">
            <thead>
              <tr className="border-b border-zinc-800 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                <th className="py-3 px-3 text-center">
                  <button type="button" onClick={() => toggleSort('rank')}>
                    Rank
                  </button>
                </th>
                <th className="py-3 px-3 text-center">Algorithm</th>
                <th className="py-3 px-3 text-center">
                  <button type="button" onClick={() => toggleSort('games')}>
                    Total Games
                  </button>
                </th>
                <th className="py-3 px-3 text-center">
                  <button type="button" onClick={() => toggleSort('wins')}>
                    Wins
                  </button>
                </th>
                <th className="py-3 px-3 text-center">
                  <button type="button" onClick={() => toggleSort('winRate')}>
                    Win %
                  </button>
                </th>
                <th className="py-3 px-3 text-center">
                  <button type="button" onClick={() => toggleSort('tournamentsPlayed')}>
                    Total Tournaments
                  </button>
                </th>
                <th className="py-3 px-3 text-center">
                  <button type="button" onClick={() => toggleSort('tournamentWins')}>
                    Tournament Wins
                  </button>
                </th>
                <th className="py-3 px-3 text-center">Most Games Lost Against</th>
                <th className="py-3 px-3 text-center">Most Games Won Against</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900 text-sm">
              {sortedRows.map((row) => {
                const algoKey = row.algoId || row.id || '';
                const iconPath = row.iconSrc || `/icons/${algoKey}.png`;
                const wonOpp = formatOpponentLabel(row.mostWonAgainst ?? row.wonAgainst);
                const lostOpp = formatOpponentLabel(row.mostLostAgainst ?? row.lostAgainst);

                return (
                  <tr
                    key={algoKey || row.name}
                    onClick={() => algoKey && onSelectAlgorithm?.(algoKey)}
                    className="hover:bg-zinc-900/60 transition cursor-pointer"
                  >
                    <td className="py-3 px-3 font-mono text-xs text-zinc-400 text-center">
                      #{row.rank}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <div className="flex items-center justify-center gap-2.5">
                        <img
                          src={iconPath}
                          alt={row.name}
                          className="w-5 h-5 rounded object-contain shrink-0"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                        <span className="font-medium text-white">{row.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-amber-300 text-center">
                      {row.totalGames}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-cyan-400 text-center">
                      {row.wins}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-zinc-200 text-center">
                      {row.winRate.toFixed(1)}%
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-violet-300 text-center">
                      {row.tournamentsCount}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-amber-400 text-center">
                      {row.tWinsCount}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-rose-300 text-center">
                      {lostOpp}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-emerald-300 text-center">
                      {wonOpp}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
};

export default RankTable;