import React from 'react';
import { AlgorithmStanding } from '../types/arena';

interface PodiumProps {
  standings: AlgorithmStanding[];
}

export const Podium: React.FC<PodiumProps> = ({ standings }) => {
  const ranked = [...standings].sort((a, b) => b.wins - a.wins || b.winRate - a.winRate);
  if (ranked.length < 3) return null;

  // 2nd (Left), 1st (Center), 3rd (Right)
  const slots = [
    {
      rank: 2,
      algo: ranked[1],
      height: 'h-44',
      border: 'border-zinc-500/50',
      badge: 'SILVER • #2',
      crown: '🥈',
    },
    {
      rank: 1,
      algo: ranked[0],
      height: 'h-56',
      border: 'border-amber-400/70 glow-gold',
      badge: 'APEX CHAMPION • #1',
      crown: '🥇',
    },
    {
      rank: 3,
      algo: ranked[2],
      height: 'h-36',
      border: 'border-amber-700/50',
      badge: 'BRONZE • #3',
      crown: '🥉',
    },
  ];

  return (
    <section id="podium-section" className="scroll-mt-6">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
          Champions Podium
        </h2>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Top 3 solvers ranked by total wins and win rate.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto items-end pt-4 px-2">
        {slots.map((s) => (
          <div key={s.rank} className="flex flex-col items-center">
            <div className={`w-full glass-panel rounded-2xl p-4 mb-3 border ${s.border} text-center`}>
              <div className="text-2xl mb-1">{s.crown}</div>
              <h3 className="font-display font-bold text-base sm:text-lg text-white mt-0.5">
                {s.algo.name}
              </h3>
              <div className="text-xs font-mono text-cyan-400 mt-1">
                {s.algo.wins} Wins • {s.algo.winRate.toFixed(1)}% WR
              </div>
              <div className="text-[11px] font-mono text-zinc-500 mt-0.5">
                {s.algo.games} Matches
              </div>
            </div>
            <div
              className={`w-full ${s.height} rounded-t-2xl bg-gradient-to-b from-zinc-900 to-black border-t border-x ${s.border} flex items-center justify-center`}
            >
              <span className="font-display font-black text-4xl text-zinc-800">#{s.rank}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default Podium;
