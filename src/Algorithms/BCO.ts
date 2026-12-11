import { BoardState, TicTacToeAlgorithm } from '../types/arena';
import { getEmptyCells } from '../utils/boardHeuristics';

let nectarTable = [1.0, 0.9, 1.0, 0.9, 1.1, 0.9, 1.0, 0.9, 1.0];

export const BCO: TicTacToeAlgorithm & {
  recordOutcome?: (outcome: 'win' | 'loss' | 'draw', movesPlayed: number[]) => void;
} = {
  id: 'bco',
  name: 'Bee Colony Optimization',
  shortName: 'BCO',
  fileName: 'src/Algorithms/BCO.ts',
  category: 'swarm',
  badge: 'Swarm Intelligence',
  color: '#fbbf24',
  accentClass: 'text-amber-400 border-amber-500/40 bg-amber-500/10',
  tttMechanism:
    'Bees pick cells from learned nectar patches with colony size = empty cells and random scout flights, updating patch quality after each game.',
  formulaNote: 'nectar[i] ← nectar[i] ± δ_outcome + scout_jitter',
  params: { centerBias: 1.1, cornerBias: 1.2, forkBias: 1.0, defenseBias: 1.0, noise: 0.4 },

  selectMove(board: BoardState, _mark: 'X' | 'O') {
    const empty = getEmptyCells(board);
    const popSize = empty.length;
    const scores = new Array(9).fill(0);

    const beeCandidates = empty.map((cellIdx, beeIdx) => {
      const jitter = (Math.random() - 0.5) * 10 * this.params.noise;
      const value = Math.max(0.1, nectarTable[cellIdx] * 10 + jitter);
      return { beeIdx, cellIdx, value };
    });

    for (const bee of beeCandidates) {
      scores[bee.cellIdx] = Number(bee.value.toFixed(2));
    }

    if (Math.random() < 0.25 && popSize > 0) {
      const scoutBee = beeCandidates[Math.floor(Math.random() * popSize)];
      const scoutMove = scoutBee.cellIdx;
      return {
        move: scoutMove,
        scores,
        confidence: 56,
        telemetry: `Scout bee (pop=${popSize}) explored [${scoutMove}] (nectar=${nectarTable[scoutMove].toFixed(2)})`,
      };
    }

    let bestMove = empty[0];
    let bestScore = -Infinity;

    for (const bee of beeCandidates) {
      if (bee.value > bestScore) {
        bestScore = bee.value;
        bestMove = bee.cellIdx;
      }
    }

    return {
      move: bestMove,
      scores,
      confidence: Math.min(95, Math.max(52, Math.round(bestScore * 3))),
      telemetry: `Bees (pop=${popSize}) patch [${bestMove}] | Nectar ${nectarTable[bestMove].toFixed(2)}`,
    };
  },

  recordOutcome(outcome, movesPlayed) {
    const delta = outcome === 'win' ? 0.3 : outcome === 'loss' ? -0.25 : -0.05;
    for (const idx of movesPlayed) {
      if (idx >= 0 && idx <= 8) {
        nectarTable[idx] = Math.min(4.5, Math.max(0.15, nectarTable[idx] + delta));
      }
    }
  },
};

export default BCO;
