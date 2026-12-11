import { BoardState, TicTacToeAlgorithm } from '../types/arena';
import { getEmptyCells } from '../utils/boardHeuristics';

let particleWeights = [1.0, 0.85, 1.0, 0.85, 1.15, 0.85, 1.0, 0.85, 1.0];
let gBestIdx = 4;

export const PSO: TicTacToeAlgorithm & {
  recordOutcome?: (outcome: 'win' | 'loss' | 'draw', movesPlayed: number[]) => void;
} = {
  id: 'pso',
  name: 'Particle Swarm Optimization',
  shortName: 'PSO',
  fileName: 'src/Algorithms/PSO.ts',
  category: 'swarm',
  badge: 'Swarm Intelligence',
  color: '#38bdf8',
  accentClass: 'text-sky-400 border-sky-500/40 bg-sky-500/10',
  tttMechanism:
    'Swarm of size = empty cells moves toward learned attractors and current gBest with random velocity noise, updating weights on win/loss.',
  formulaNote: 'w[i] ← w[i] + c_learn·Δ(win/loss) + v_rand',
  params: { centerBias: 1.2, cornerBias: 1.1, forkBias: 1.0, defenseBias: 1.0, noise: 0.35 },

  selectMove(board: BoardState, _mark: 'X' | 'O') {
    const empty = getEmptyCells(board);
    const popSize = empty.length;
    const scores = new Array(9).fill(0);

    const swarm = empty.map((cellIdx, particleIdx) => {
      const gBestBonus = cellIdx === gBestIdx ? 2.5 : 0;
      const noise = (Math.random() - 0.5) * 10 * this.params.noise;
      const value = Math.max(0.1, particleWeights[cellIdx] * 10 + gBestBonus + noise);
      return { particleIdx, cellIdx, value };
    });

    for (const particle of swarm) {
      scores[particle.cellIdx] = Number(particle.value.toFixed(2));
    }

    if (Math.random() < 0.2 && popSize > 0) {
      const burstParticle = swarm[Math.floor(Math.random() * popSize)];
      const randMove = burstParticle.cellIdx;
      return {
        move: randMove,
        scores,
        confidence: 55,
        telemetry: `Swarm (pop=${popSize}) burst -> [${randMove}] (gBest=${gBestIdx})`,
      };
    }

    let bestMove = empty[0];
    let bestScore = -Infinity;

    for (const particle of swarm) {
      if (particle.value > bestScore) {
        bestScore = particle.value;
        bestMove = particle.cellIdx;
      }
    }

    gBestIdx = bestMove;

    return {
      move: bestMove,
      scores,
      confidence: Math.min(96, Math.max(53, Math.round(bestScore * 3))),
      telemetry: `Swarm (pop=${popSize}) -> [${bestMove}] (gBest=${gBestIdx}) | w=${particleWeights[bestMove].toFixed(2)}`,
    };
  },

  recordOutcome(outcome, movesPlayed) {
    const delta = outcome === 'win' ? 0.32 : outcome === 'loss' ? -0.25 : -0.04;
    for (const idx of movesPlayed) {
      if (idx >= 0 && idx <= 8) {
        particleWeights[idx] = Math.min(4.5, Math.max(0.15, particleWeights[idx] + delta));
      }
    }
    if (outcome === 'win' && movesPlayed.length > 0) {
      gBestIdx = movesPlayed[movesPlayed.length - 1];
    }
  },
};

export default PSO;