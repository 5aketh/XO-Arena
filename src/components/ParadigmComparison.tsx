import React, { useMemo } from 'react';
import { ALGORITHMS } from '../Algorithms';
import { RankTableRow } from './RankTable';

interface ParadigmComparisonProps {
  standings: RankTableRow[];
}

const SWARM_IDS = new Set(['aco', 'bco', 'pso', 'cuckoo']);
const GENETIC_IDS = new Set(['adaptive_ga', 'parallel_ga', 'messy_ga', 'hybrid_ga']);

function matchesCategory(
  algoId: string,
  name: string,
  category: 'swarm' | 'genetic'
): boolean {
  const id = algoId.toLowerCase();
  const lowerName = name.toLowerCase();
  if (category === 'swarm') {
    return (
      SWARM_IDS.has(id) ||
      ['ant', 'bee', 'particle', 'pso', 'aco', 'bco', 'cuckoo'].some((k) =>
        lowerName.includes(k)
      )
    );
  }
  return (
    GENETIC_IDS.has(id) ||
    lowerName.includes('genetic') ||
    lowerName.includes('ga')
  );
}

export const ParadigmComparison: React.FC<ParadigmComparisonProps> = ({ standings }) => {
  const analysis = useMemo(() => {
    const fallbackRows: RankTableRow[] = ALGORITHMS.map((a) => ({
      id: a.id,
      algoId: a.id,
      name: a.name,
      shortName: a.shortName,
      wins: 0,
      games: 0,
      winRate: 0,
      tournamentsPlayed: 0,
      tournamentWins: 0,
    }));

    const rows = standings.length > 0 ? standings : fallbackRows;

    const swarmRows = rows.filter((r) =>
      matchesCategory(r.algoId || r.id || '', r.name, 'swarm')
    );
    const geneticRows = rows.filter((r) =>
      matchesCategory(r.algoId || r.id || '', r.name, 'genetic')
    );

    const summarize = (group: RankTableRow[]) => {
      const totalGames = group.reduce(
        (sum, r) => sum + (r.games ?? r.played ?? r.matchesPlayed ?? 0),
        0
      );
      const totalWins = group.reduce((sum, r) => sum + r.wins, 0);
      const totalTournamentWins = group.reduce(
        (sum, r) => sum + (r.tournamentWins ?? 0),
        0
      );
      const avgWinRate =
        group.length > 0
          ? group.reduce((sum, r) => sum + r.winRate, 0) / group.length
          : 0;

      return {
        group,
        totalGames,
        totalWins,
        totalTournamentWins,
        avgWinRate,
      };
    };

    const swarm = summarize(swarmRows);
    const genetic = summarize(geneticRows);

    const winnerSide: 'genetic' | 'swarm' | 'tie' =
      genetic.avgWinRate > swarm.avgWinRate
        ? 'genetic'
        : swarm.avgWinRate > genetic.avgWinRate
          ? 'swarm'
          : 'tie';

    return {
      swarm,
      genetic,
      winnerSide,
      hasData: rows.some((r) => (r.games ?? r.played ?? r.matchesPlayed ?? 0) > 0),
    };
  }, [standings]);

  const { swarm, genetic, winnerSide, hasData } = analysis;

  return (
    <>
      <div className="text-center max-w-2xl mx-auto mb-10">
        <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
          Swarm VS Genetic
        </h2>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Look at the Algorithms from a broader view.
        </p>
      </div>
      <section className="glass-panel rounded-2xl p-5 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-4 sm:p-5 rounded-xl bg-zinc-950/90 border border-zinc-900 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-900">
              <h3 className="font-display font-bold text-base sm:text-lg text-cyan-400">
                Swarm Optimization Algorithm
              </h3>
              <div className="text-right font-mono">
                <div className="text-sm font-bold text-white">
                  {swarm.avgWinRate.toFixed(1)}%
                </div>
                <div className="text-[11px] text-zinc-400">Avg Win %</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs bg-black/50 p-2.5 rounded-lg border border-zinc-900">
              <div>
                <div className="text-zinc-400 text-[10px] uppercase">Wins</div>
                <div className="text-cyan-400 font-bold mt-0.5">{swarm.totalWins}</div>
              </div>
              <div>
                <div className="text-zinc-400 text-[10px] uppercase">Games</div>
                <div className="text-amber-300 font-bold mt-0.5">{swarm.totalGames}</div>
              </div>
              <div>
                <div className="text-zinc-400 text-[10px] uppercase">Tournament Wins</div>
                <div className="text-amber-400 font-bold mt-0.5">{swarm.totalTournamentWins}</div>
              </div>
            </div>

            <ul className="space-y-2">
              {swarm.group.map((algo) => {
                const id = algo.algoId || algo.id || '';
                return (
                  <li
                    key={id || algo.name}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-zinc-900/50 border border-zinc-800/70 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={algo.iconSrc || `/icons/${id}.png`}
                        alt={algo.name}
                        className="w-5 h-5 rounded object-contain shrink-0"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                      <span className="font-medium text-white truncate">{algo.name}</span>
                    </div>
                    <div className="flex items-center gap-3 font-mono shrink-0">
                      <span className="text-cyan-400">{algo.wins}W</span>
                      <span className="text-zinc-300">{algo.winRate.toFixed(1)}%</span>
                      <span className="text-amber-400">{algo.tournamentWins ?? 0}T</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="p-4 sm:p-5 rounded-xl bg-zinc-950/90 border border-zinc-900 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-900">
              <h3 className="font-display font-bold text-base sm:text-lg text-violet-400">
                Genetic Optimization Algorithm
              </h3>
              <div className="text-right font-mono">
                <div className="text-sm font-bold text-white">
                  {genetic.avgWinRate.toFixed(1)}%
                </div>
                <div className="text-[11px] text-zinc-400">Avg Win %</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs bg-black/50 p-2.5 rounded-lg border border-zinc-900">
              <div>
                <div className="text-zinc-400 text-[10px] uppercase">Wins</div>
                <div className="text-cyan-400 font-bold mt-0.5">{genetic.totalWins}</div>
              </div>
              <div>
                <div className="text-zinc-400 text-[10px] uppercase">Games</div>
                <div className="text-amber-300 font-bold mt-0.5">{genetic.totalGames}</div>
              </div>
              <div>
                <div className="text-zinc-400 text-[10px] uppercase">Tournament Wins</div>
                <div className="text-amber-400 font-bold mt-0.5">{genetic.totalTournamentWins}</div>
              </div>
            </div>

            <ul className="space-y-2">
              {genetic.group.map((algo) => {
                const id = algo.algoId || algo.id || '';
                return (
                  <li
                    key={id || algo.name}
                    className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-zinc-900/50 border border-zinc-800/70 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={algo.iconSrc || `/icons/${id}.png`}
                        alt={algo.name}
                        className="w-5 h-5 rounded object-contain shrink-0"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                      <span className="font-medium text-white truncate">{algo.name}</span>
                    </div>
                    <div className="flex items-center gap-3 font-mono shrink-0">
                      <span className="text-cyan-400">{algo.wins}W</span>
                      <span className="text-zinc-300">{algo.winRate.toFixed(1)}%</span>
                      <span className="text-amber-400">{algo.tournamentWins ?? 0}T</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-xl bg-zinc-950/90 border border-zinc-800/90 space-y-2">
          <div className="text-xs font-mono uppercase tracking-widest text-emerald-400">
            Why It Performs Better Based on Results
          </div>

          {hasData ? (
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              {winnerSide === 'genetic' && (
                <>
                  <span className="text-violet-300 font-semibold">Genetic algorithms</span> perform
                  better in the recorded results with an average win rate of{' '}
                  <span className="font-mono text-white">{genetic.avgWinRate.toFixed(1)}%</span> (
                  {genetic.totalWins} wins, {genetic.totalTournamentWins} tournament wins) vs.{' '}
                  <span className="text-cyan-300 font-semibold">Swarm algorithms</span> at{' '}
                  <span className="font-mono text-white">{swarm.avgWinRate.toFixed(1)}%</span> (
                  {swarm.totalWins} wins, {swarm.totalTournamentWins} tournament wins). Because a 3×3
                  Tic-Tac-Toe board is discrete and tactic-heavy, evolutionary recombination,
                  adaptive exploration, and local refinement preserve exact winning/blocking lines
                  more reliably than continuous movement or wide jumps.
                </>
              )}
              {winnerSide === 'swarm' && (
                <>
                  <span className="text-cyan-300 font-semibold">Swarm algorithms</span> perform
                  better in the recorded results with an average win rate of{' '}
                  <span className="font-mono text-white">{swarm.avgWinRate.toFixed(1)}%</span> (
                  {swarm.totalWins} wins, {swarm.totalTournamentWins} tournament wins) vs.{' '}
                  <span className="text-violet-300 font-semibold">Genetic algorithms</span> at{' '}
                  <span className="font-mono text-white">{genetic.avgWinRate.toFixed(1)}%</span> (
                  {genetic.totalWins} wins, {genetic.totalTournamentWins} tournament wins). Collective
                  reinforcement and exploratory jumps allow Swarm solvers to quickly lock onto
                  high-value center/corner lanes and punish openings in the current match set.
                </>
              )}
              {winnerSide === 'tie' && (
                <>
                  <span className="text-white font-semibold">Swarm and Genetic algorithms</span> are
                  currently tied in average win rate (
                  <span className="font-mono text-cyan-300">{swarm.avgWinRate.toFixed(1)}%</span> vs.{' '}
                  <span className="font-mono text-violet-300">
                    {genetic.avgWinRate.toFixed(1)}%
                  </span>
                  ), reflecting how closely matched collective swarm attraction and evolutionary
                  selection are across 3×3 board positions.
                </>
              )}
            </p>
          ) : (
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Play matches or run a tournament to compare Swarm and Genetic average win rates, total
              wins, and tournament titles from live results.
            </p>
          )}
        </div>
      </section>
    </>
  );
};

export default ParadigmComparison;
