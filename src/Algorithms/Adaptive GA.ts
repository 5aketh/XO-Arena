import { BoardState, TicTacToeAlgorithm } from '../types/arena';
import { getEmptyCells } from '../utils/boardHeuristics';

let geneWeights = [1.0, 0.85, 1.0, 0.85, 1.1, 0.85, 1.0, 0.85, 1.0];
let mutationRate = 0.28;

export const AdaptiveGA: TicTacToeAlgorithm & {
  recordOutcome?: (outcome: 'win' | 'loss' | 'draw', movesPlayed: number[]) => void;
} = {
  id: 'ga-adaptive',
  name: 'Adaptive Genetic Algorithm',
  shortName: 'Adaptive GA',
  fileName: 'src/Algorithms/Adaptive GA.ts',
  category: 'ga',
  badge: 'GA Paradigm • Dynamic Rates',
  color: '#a855f7',
  accentClass: 'text-violet-400 border-violet-500/40 bg-violet-500/10',
  tttMechanism:
    'Evaluates a candidate population = empty cells and adjusts its own mutation rate up on losses/draws and down on wins while updating gene weights per cell.',
  formulaNote: 'p_m ← clamp(p_m ± Δp_m), gene[i] ← gene[i] + Δfit',
  params: { centerBias: 1.15, cornerBias: 1.15, forkBias: 1.1, defenseBias: 1.1, noise: 0.35 },

  selectMove(board: BoardState, _mark: 'X' | 'O') {
    const empty = getEmptyCells(board);
    const popSize = empty.length;
    const scores = new Array(9).fill(0);

    const population = empty.map((cellIdx, indIdx) => {
      const jitter = (Math.random() - 0.5) * 10 * this.params.noise;
      const value = Math.max(0.1, geneWeights[cellIdx] * 10 + jitter);
      return { indIdx, cellIdx, value };
    });

    for (const ind of population) {
      scores[ind.cellIdx] = Number(ind.value.toFixed(2));
    }

    if (Math.random() < mutationRate && popSize > 0) {
      const mutInd = population[Math.floor(Math.random() * popSize)];
      const mutMove = mutInd.cellIdx;
      return {
        move: mutMove,
        scores,
        confidence: 56,
        telemetry: `Mutated (pop=${popSize}) -> [${mutMove}] (p_m=${mutationRate.toFixed(2)})`,
      };
    }

    let bestMove = empty[0];
    let bestScore = -Infinity;

    for (const ind of population) {
      if (ind.value > bestScore) {
        bestScore = ind.value;
        bestMove = ind.cellIdx;
      }
    }

    return {
      move: bestMove,
      scores,
      confidence: Math.min(96, Math.max(53, Math.round(bestScore * 3))),
      telemetry: `Pop=${popSize} Gene [${bestMove}] (p_m=${mutationRate.toFixed(2)}) | w=${geneWeights[bestMove].toFixed(2)}`,
    };
  },

  recordOutcome(outcome, movesPlayed) {
    if (outcome === 'win') {
      mutationRate = Math.max(0.12, mutationRate - 0.04);
      movesPlayed.forEach((idx) => {
        if (idx >= 0 && idx <= 8) geneWeights[idx] = Math.min(4.5, geneWeights[idx] + 0.3);
      });
    } else if (outcome === 'loss') {
      mutationRate = Math.min(0.55, mutationRate + 0.06);
      movesPlayed.forEach((idx) => {
        if (idx >= 0 && idx <= 8) geneWeights[idx] = Math.max(0.15, geneWeights[idx] - 0.25);
      });
    } else {
      mutationRate = Math.min(0.5, mutationRate + 0.03);
      movesPlayed.forEach((idx) => {
        if (idx >= 0 && idx <= 8) geneWeights[idx] = Math.max(0.15, geneWeights[idx] - 0.05);
      });
    }
  },
};

export default AdaptiveGA;
