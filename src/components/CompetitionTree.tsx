import React, { useEffect, useRef } from 'react';
import { ALGO_MAP } from '../Algorithms';
import { BracketMatchNode, TournamentBracket } from '../types/arena';

interface CompetitionTreeProps {
  bracket: TournamentBracket;
  activeMatchId: string | null;
  onSelectMatch: (match: BracketMatchNode) => void;
}

export const CompetitionTree: React.FC<CompetitionTreeProps> = ({
  bracket,
  activeMatchId,
  onSelectMatch,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const drawLines = () => {
      const wrapper = wrapperRef.current;
      const svg = svgRef.current;
      if (!wrapper || !svg) return;

      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      const wRect = wrapper.getBoundingClientRect();
      svg.setAttribute('viewBox', `0 0 ${wRect.width} ${wRect.height}`);
      svg.innerHTML = '';

      const pairs: [string, string][] = [
        ['node-QF-1', 'node-SF-1'],
        ['node-QF-2', 'node-SF-1'],
        ['node-QF-3', 'node-SF-2'],
        ['node-QF-4', 'node-SF-2'],
        ['node-SF-1', 'node-GF-1'],
        ['node-SF-2', 'node-GF-1'],
        ['node-GF-1', 'node-CHAMP'],
      ];

      for (const [fromId, toId] of pairs) {
        const elFrom = document.getElementById(fromId);
        const elTo = document.getElementById(toId);
        if (!elFrom || !elTo) continue;

        const r1 = elFrom.getBoundingClientRect();
        const r2 = elTo.getBoundingClientRect();

        const x1 = r1.left - wRect.left + r1.width / 2;
        const y1 = r1.bottom - wRect.top;
        const x2 = r2.left - wRect.left + r2.width / 2;
        const y2 = r2.top - wRect.top;
        const midY = (y1 + y2) / 2;

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', `M ${x1} ${y1} L ${x1} ${midY} L ${x2} ${midY} L ${x2} ${y2}`);
        path.setAttribute('fill', 'none');
        path.setAttribute(
          'stroke',
          toId === 'node-CHAMP'
            ? isLight
              ? 'rgba(217, 119, 6, 0.7)'
              : 'rgba(251, 191, 36, 0.55)'
            : isLight
              ? 'rgba(2, 132, 199, 0.45)'
              : 'rgba(34, 211, 238, 0.28)'
        );
        path.setAttribute('stroke-width', '1.6');
        svg.appendChild(path);
      }
    };

    const raf = requestAnimationFrame(drawLines);
    window.addEventListener('resize', drawLines);
    window.addEventListener('themechange', drawLines);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', drawLines);
      window.removeEventListener('themechange', drawLines);
    };
  }, [bracket, activeMatchId]);

  const renderMatchNode = (match: BracketMatchNode, isFinal = false) => {
    const p1 = match.p1 ? ALGO_MAP[match.p1] : null;
    const p2 = match.p2 ? ALGO_MAP[match.p2] : null;
    const isActive = activeMatchId === match.id;
    const p1Won = Boolean(match.winner && match.winner === match.p1);
    const p2Won = Boolean(match.winner && match.winner === match.p2);

    return (
      <div
        key={match.id}
        id={`node-${match.id}`}
        onClick={() => {
          if (match.p1 && match.p2) onSelectMatch(match);
        }}
        className={`rounded-xl p-2.5 cursor-pointer select-none transition border ${
          isActive
            ? 'border-cyan-400 bg-cyan-950/20 shadow-[0_0_20px_rgba(34,211,238,0.28)]'
            : isFinal
            ? 'border-amber-500/55 bg-amber-950/10'
            : 'border-zinc-800 bg-zinc-950 hover:border-cyan-500/50'
        } ${isFinal ? 'w-64' : 'w-full'}`}
      >
        <div className="flex items-center justify-between text-[9px] font-mono text-zinc-500 mb-1.5">
          <span className={`uppercase tracking-wider ${isFinal ? 'text-amber-400 font-bold' : ''}`}>
            {match.label}
          </span>
          <span>{match.winner ? 'DONE' : p1 && p2 ? 'READY' : 'WAIT'}</span>
        </div>

        <div className="space-y-1">
          <div
            className={`flex items-center justify-between px-2 py-1 rounded text-[11px] border ${
              p1Won
                ? 'bg-cyan-500/15 text-cyan-200 font-semibold border-cyan-500/30'
                : 'bg-black text-zinc-300 border-zinc-900'
            }`}
          >
            <span className="truncate">{p1 ? p1.shortName : 'TBD'}</span>
            <span className="font-mono text-[10px] text-cyan-400">{p1Won ? 'WIN' : ''}</span>
          </div>

          <div
            className={`flex items-center justify-between px-2 py-1 rounded text-[11px] border ${
              p2Won
                ? 'bg-cyan-500/15 text-cyan-200 font-semibold border-cyan-500/30'
                : 'bg-black text-zinc-300 border-zinc-900'
            }`}
          >
            <span className="truncate">{p2 ? p2.shortName : 'TBD'}</span>
            <span className="font-mono text-[10px] text-cyan-400">{p2Won ? 'WIN' : ''}</span>
          </div>
        </div>
      </div>
    );
  };

  const champAlgo = bracket.champion ? ALGO_MAP[bracket.champion] : null;

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5">
      <h3 className="font-display font-bold text-sm sm:text-base text-white tracking-wide">
        Tournament Map
      </h3>

      <div className="overflow-x-auto pb-2">
        <div ref={wrapperRef} className="relative min-w-[660px]">
          <svg ref={svgRef} className="absolute inset-0 w-full h-full pointer-events-none z-0" />

          <div className="relative z-10 space-y-6">
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 text-center mb-2">
              <div className="grid grid-cols-4 gap-3">
                {bracket.qf.map((m) => renderMatchNode(m))}
              </div>
            </div>

            <div className="pt-3">
              <div className="grid grid-cols-2 gap-10 px-10">
                {bracket.sf.map((m) => renderMatchNode(m))}
              </div>
            </div>

            <div className="pt-3">
              <div className="flex justify-center">{renderMatchNode(bracket.final, true)}</div>
            </div>

            <div className="pt-2 flex justify-center">
              <div
                id="node-CHAMP"
                className={`w-64 rounded-2xl p-3 text-center border ${
                  champAlgo
                    ? 'border-amber-400 bg-amber-500/10 glow-gold'
                    : 'border-zinc-800 bg-zinc-950'
                }`}
              >
                <div className="text-[10px] font-mono uppercase tracking-widest text-amber-400">
                  Winner
                </div>
                <div className="font-display font-black text-sm text-white mt-0.5">
                  {champAlgo ? `👑 ${champAlgo.name}` : 'Awaiting Finalist'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompetitionTree;