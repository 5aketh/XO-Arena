import { BoardState, TicTacToeAlgorithm } from '../types/arena';
import { getEmptyCells } from '../utils/boardHeuristics';

let islandWeights = [
  [1.0, 0.8, 1.0, 0.8, 1.1, 0.8, 1.0, 0.8, 1.0],
  [1.0, 0.8, 1.0, 0.8, 1.1, 0.8, 1.0, 0.8, 1.0],
  [1.0, 0.8, 1.0, 0.8, 1.1, 0.8, 1.0, 0.8, 1.0],
  [1.0, 0.8, 1.0, 0.8, 1.1, 0.8, 1.0, 0.8, 1.0],
];

export const ParallelGA: TicTacToeAlgorithm & {
  recordOutcome?: (outcome: 'win' | 'loss' | 'draw', movesPlayed: number[]) => void;
} = {
  id: 'ga-parallel',
  name: 'Parallel Genetic Algorithm',
  shortName: 'Parallel GA',
  fileName: 'src/Algorithms/Parallel GA.ts',
  category: 'ga',
  badge: 'GA Paradigm • Island Model',
  color: '#818cf8',
  accentClass: 'text-indigo-400 border-indigo-500/40 bg-indigo-500/10',
  tttMechanism:
    'Evaluates a candidate pool = empty cells across 4 sub-population islands with random migration jitter and updates island cell weights on win/loss.',
  formulaNote: 'mean_island(w[d][i]) + migration_noise',
  params: { centerBias: 1.15, cornerBias: 1.15, forkBias: 1.1, defenseBias: 1.1, noise: 0.35 },

  selectMove(board: BoardState, _mark: 'X' | 'O') {
    const empty = getEmptyCells(board);
    const popSize = empty.length;
    const numIslands = islandWeights.length;
    const scores = new Array(9).fill(0);

    const islandPool = empty.map((cellIdx, indIdx) => {
      const assignedIsland = islandWeights[indIdx % numIslands];
      const avgWeight =
        islandWeights.reduce((acc, deme) => acc + deme[cellIdx], 0) / numIslands;
      const islandBias = assignedIsland[cellIdx] * 0.15;
      const noise = (Math.random() - 0.5) * 10 * this.params.noise;
      const value = Math.max(0.1, (avgWeight + islandBias) * 10 + noise);
      return { indIdx, cellIdx, value };
    });

    for (const candidate of islandPool) {
      scores[candidate.cellIdx] = Number(candidate.value.toFixed(2));
    }

    if (Math.random() < 0.22 && popSize > 0) {
      const migrantCandidate = islandPool[Math.floor(Math.random() * popSize)];
      const migrant = migrantCandidate.cellIdx;
      return {
        move: migrant,
        scores,
        confidence: 57,
        telemetry: `Island migrant (pop=${popSize}) -> [${migrant}]`,
      };
    }

    let bestMove = empty[0];
    let bestScore = -Infinity;

    for (const candidate of islandPool) {
      if (candidate.value > bestScore) {
        bestScore = candidate.value;
        bestMove = candidate.cellIdx;
      }
    }

    return {
      move: bestMove,
      scores,
      confidence: Math.min(96, Math.max(54, Math.round(bestScore * 3))),
      telemetry: `4-Island (pop=${popSize}) [${bestMove}] | Score ${bestScore.toFixed(1)}`,
    };
  },

  recordOutcome(outcome, movesPlayed) {
    const delta = outcome === 'win' ? 0.3 : outcome === 'loss' ? -0.25 : -0.05;
    for (let d = 0; d < islandWeights.length; d++) {
      for (const idx of movesPlayed) {
        if (idx >= 0 && idx <= 8) {
          islandWeights[d][idx] = Math.min(4.5, Math.max(0.15, islandWeights[d][idx] + delta));
        }
      }
    }
  },
};

export default ParallelGA;
