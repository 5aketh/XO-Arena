import React, { useState } from 'react';
import { ALGORITHMS } from '../Algorithms';
import { MAX_MATCHES_PER_ALGO } from '../utils/jsonLedger';

interface AlgorithmLogicProps {
  algoMatchCounts: Record<string, number>;
  onSelectForDuel: (algoId: string) => void;
}

export const AlgorithmLogic: React.FC<AlgorithmLogicProps> = ({
  algoMatchCounts,
  onSelectForDuel,
}) => {
  const [selectedId, setSelectedId] = useState<string>(ALGORITHMS[0].id);
  const activeAlgo = ALGORITHMS.find((a) => a.id === selectedId) || ALGORITHMS[0];

  return (
    <section className="glass-panel rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 mb-5 border-b border-zinc-900">
        <div>
          <div className="text-xs font-mono uppercase tracking-widest text-violet-400 mb-1">
            Solver Architecture // src/Algorithms/*
          </div>
          <h2 className="font-display font-bold text-xl sm:text-2xl text-white">
            How Each Algorithm Solves Tic-Tac-Toe
          </h2>
        </div>
        <div className="text-xs font-mono text-zinc-500">
          GA Paradigm treated as 4 distinct evolutionary strategies
        </div>
      </div>

      {/* Selector Pills */}
      <div className="flex flex-wrap gap-2 mb-5">
        {ALGORITHMS.map((algo) => {
          const isSelected = algo.id === activeAlgo.id;
          return (
            <button
              key={algo.id}
              onClick={() => setSelectedId(algo.id)}
              className={`px-3 py-1.5 rounded-lg font-mono text-xs border transition flex items-center gap-2 ${
                isSelected
                  ? 'bg-cyan-500/15 border-cyan-500/60 text-white'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: algo.color }}
              />
              <span>{algo.shortName}</span>
            </button>
          );
        })}
      </div>

      {/* Active Algorithm Deep-Dive Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 bg-black/80 border border-zinc-900 rounded-xl p-4 sm:p-5">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="font-display font-bold text-lg text-white">{activeAlgo.name}</h3>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${activeAlgo.accentClass}`}>
              {activeAlgo.badge}
            </span>
            <span className="text-[11px] font-mono text-zinc-500">{activeAlgo.fileName}</span>
          </div>

          <p className="text-sm text-zinc-300 leading-relaxed">{activeAlgo.tttMechanism}</p>

          <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 font-mono text-xs text-cyan-300">
            <span className="text-zinc-500 block text-[10px] uppercase mb-1">Decision Rule / Operator</span>
            {activeAlgo.formulaNote}
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between bg-zinc-950 border border-zinc-900 rounded-xl p-4">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 mb-2.5">
              3×3 Heuristic Bias Weights
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-xs">
              <div className="p-2 rounded bg-black border border-zinc-900 flex justify-between">
                <span className="text-zinc-500">Center:</span>
                <span className="text-cyan-400">{activeAlgo.params.centerBias}×</span>
              </div>
              <div className="p-2 rounded bg-black border border-zinc-900 flex justify-between">
                <span className="text-zinc-500">Corner:</span>
                <span className="text-cyan-400">{activeAlgo.params.cornerBias}×</span>
              </div>
              <div className="p-2 rounded bg-black border border-zinc-900 flex justify-between">
                <span className="text-zinc-500">Fork:</span>
                <span className="text-violet-400">{activeAlgo.params.forkBias}×</span>
              </div>
              <div className="p-2 rounded bg-black border border-zinc-900 flex justify-between">
                <span className="text-zinc-500">Defense:</span>
                <span className="text-emerald-400">{activeAlgo.params.defenseBias}×</span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-zinc-900 flex items-center justify-between">
            <span className="font-mono text-xs text-zinc-400">
              Logged: {algoMatchCounts[activeAlgo.id] || 0} / {MAX_MATCHES_PER_ALGO}
            </span>
            <button
              onClick={() => onSelectForDuel(activeAlgo.id)}
              className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 font-mono text-xs text-cyan-300 transition"
            >
              Load into Live Arena →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AlgorithmLogic;
