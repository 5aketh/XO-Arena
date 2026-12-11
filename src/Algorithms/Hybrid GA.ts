import { BoardState, TicTacToeAlgorithm } from '../types/arena';
import { getEmptyCells } from '../utils/boardHeuristics';

let memeticWeights = [1.05, 0.85, 1.05, 0.85, 1.2, 0.85, 1.05, 0.85, 1.05];

export const HybridGA: TicTacToeAlgorithm & {
  recordOutcome?: (outcome: 'win' | 'loss' | 'draw', movesPlayed: number[]) => void;
} = {
  id: 'ga-hybrid',
  name: 'Hybrid Genetic Algorithm',
  shortName: 'Hybrid GA',
  fileName: 'src/Algorithms/Hybrid GA.ts',
  category: 'ga',
  badge: 'GA Paradigm • Memetic Search',
  color: '#e879f9',
  accentClass: 'text-fuchsia-400 border-fuchsia-500/40 bg-fuchsia-500/10',
  tttMechanism:
    'Evaluates a memetic population = empty cells with small local perturbation noise and updates weights after each game.',
  formulaNote: 'memetic[i] ← memetic[i] + Δ(win/loss) + ε_local',
  params: { centerBias: 1.2, cornerBias: 1.15, forkBias: 1.15, defenseBias: 1.15, noise: 0.3 },

  selectMove(board: BoardState, _mark: 'X' | 'O') {
    const empty = getEmptyCells(board);
    const popSize = empty.length;
    const scores = new Array(9).fill(0);

    const memeticPop = empty.map((cellIdx, indIdx) => {
      const noise = (Math.random() - 0.5) * 10 * this.params.noise;
      const value = Math.max(0.1, memeticWeights[cellIdx] * 10 + noise);
      return { indIdx, cellIdx, value };
    });

    for (const ind of memeticPop) {
      scores[ind.cellIdx] = Number(ind.value.toFixed(2));
    }

    if (Math.random() < 0.18 && popSize > 0) {
      const localInd = memeticPop[Math.floor(Math.random() * popSize)];
      const localRand = localInd.cellIdx;
      return {
        move: localRand,
        scores,
        confidence: 58,
        telemetry: `Local tweak (pop=${popSize}) -> [${localRand}]`,
      };
    }

    let bestMove = empty[0];
    let bestScore = -Infinity;

    for (const ind of memeticPop) {
      if (ind.value > bestScore) {
        bestScore = ind.value;
        bestMove = ind.cellIdx;
      }
    }

    return {
      move: bestMove,
      scores,
      confidence: Math.min(97, Math.max(55, Math.round(bestScore * 3))),
      telemetry: `Memetic pop=${popSize} gene [${bestMove}] | w=${memeticWeights[bestMove].toFixed(2)}`,
    };
  },

  recordOutcome(outcome, movesPlayed) {
    const delta = outcome === 'win' ? 0.32 : outcome === 'loss' ? -0.25 : -0.05;
    for (const idx of movesPlayed) {
      if (idx >= 0 && idx <= 8) {
        memeticWeights[idx] = Math.min(4.5, Math.max(0.15, memeticWeights[idx] + delta));
      }
    }
  },
};

export default HybridGA;
