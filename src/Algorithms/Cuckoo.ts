import { BoardState, TicTacToeAlgorithm } from '../types/arena';
import { getEmptyCells } from '../utils/boardHeuristics';

let nestWeights = [1.0, 0.8, 1.0, 0.8, 1.1, 0.8, 1.0, 0.8, 1.0];

export const Cuckoo: TicTacToeAlgorithm & {
  recordOutcome?: (outcome: 'win' | 'loss' | 'draw', movesPlayed: number[]) => void;
} = {
  id: 'cuckoo',
  name: 'Cuckoo Search',
  shortName: 'Cuckoo',
  fileName: 'src/Algorithms/Cuckoo.ts',
  category: 'swarm',
  badge: 'Lévy Flight Swarm',
  color: '#34d399',
  accentClass: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10',
  tttMechanism:
    'Combines learned nest weights over a nest population = empty cells with random Lévy jumps and nest abandonment, adapting weights after wins and losses.',
  formulaNote: 'x_next ← nest[i] + Lévy_jump + win/loss_update',
  params: { centerBias: 1.1, cornerBias: 1.15, forkBias: 1.1, defenseBias: 1.0, noise: 0.45 },

  selectMove(board: BoardState, _mark: 'X' | 'O') {
    const empty = getEmptyCells(board);
    const popSize = empty.length;
    const scores = new Array(9).fill(0);

    const nests = empty.map((cellIdx, nestIdx) => {
      const noise = (Math.random() - 0.5) * 10 * this.params.noise;
      const value = Math.max(0.1, nestWeights[cellIdx] * 10 + noise);
      return { nestIdx, cellIdx, value };
    });

    for (const nest of nests) {
      scores[nest.cellIdx] = Number(nest.value.toFixed(2));
    }

    if (Math.random() < 0.25 && popSize > 0) {
      const levyNest = nests[Math.floor(Math.random() * popSize)];
      const levyMove = levyNest.cellIdx;
      return {
        move: levyMove,
        scores,
        confidence: 57,
        telemetry: `Lévy jump (pop=${popSize}) -> [${levyMove}] (nest=${nestWeights[levyMove].toFixed(2)})`,
      };
    }

    let bestMove = empty[0];
    let bestScore = -Infinity;

    for (const nest of nests) {
      if (nest.value > bestScore) {
        bestScore = nest.value;
        bestMove = nest.cellIdx;
      }
    }

    return {
      move: bestMove,
      scores,
      confidence: Math.min(95, Math.max(51, Math.round(bestScore * 3))),
      telemetry: `Nests (pop=${popSize}) [${bestMove}] | weight=${nestWeights[bestMove].toFixed(2)}`,
    };
  },

  recordOutcome(outcome, movesPlayed) {
    const delta = outcome === 'win' ? 0.32 : outcome === 'loss' ? -0.25 : -0.05;
    for (const idx of movesPlayed) {
      if (idx >= 0 && idx <= 8) {
        nestWeights[idx] = Math.min(4.5, Math.max(0.15, nestWeights[idx] + delta));
      }
    }
  },
};

export default Cuckoo;
