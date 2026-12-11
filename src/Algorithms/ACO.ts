import { BoardState, TicTacToeAlgorithm } from '../types/arena';
import { getEmptyCells } from '../utils/boardHeuristics';

let pheromones = [1.0, 0.8, 1.0, 0.8, 1.2, 0.8, 1.0, 0.8, 1.0];

export const ACO: TicTacToeAlgorithm & {
  recordOutcome?: (outcome: 'win' | 'loss' | 'draw', movesPlayed: number[]) => void;
} = {
  id: 'aco',
  name: 'Ant Colony Optimization',
  shortName: 'ACO',
  fileName: 'src/Algorithms/ACO.ts',
  category: 'swarm',
  badge: 'Swarm Intelligence',
  color: '#22d3ee',
  accentClass: 'text-cyan-400 border-cyan-500/40 bg-cyan-500/10',
  tttMechanism:
    'Selects cells purely from digital pheromone trails τ[i] with ant population = empty cells, stochastic exploration, and win/loss pheromone reinforcement.',
  formulaNote: 'τ[i] ← (1 - ρ)·τ[i] + Δτ(win/loss) + ε_noise',
  params: { centerBias: 1.2, cornerBias: 1.1, forkBias: 1.0, defenseBias: 1.0, noise: 0.35 },

  selectMove(board: BoardState, _mark: 'X' | 'O') {
    const empty = getEmptyCells(board);
    const popSize = empty.length;
    const scores = new Array(9).fill(0);

    pheromones = pheromones.map((tau) => Math.max(0.2, tau * 0.97));

    const antCandidates = empty.map((cellIdx, antIdx) => {
      const noise = (Math.random() - 0.5) * 10 * this.params.noise;
      const value = Math.max(0.1, pheromones[cellIdx] * 10 + noise);
      return { antIdx, cellIdx, value };
    });

    for (const ant of antCandidates) {
      scores[ant.cellIdx] = Number(ant.value.toFixed(2));
    }

    if (Math.random() < 0.22 && popSize > 0) {
      const chosenAnt = antCandidates[Math.floor(Math.random() * popSize)];
      const randomMove = chosenAnt.cellIdx;
      return {
        move: randomMove,
        scores,
        confidence: 58,
        telemetry: `Ant scout (pop=${popSize}) -> [${randomMove}] (τ=${pheromones[randomMove].toFixed(2)})`,
      };
    }

    let bestMove = empty[0];
    let bestScore = -Infinity;

    for (const ant of antCandidates) {
      if (ant.value > bestScore) {
        bestScore = ant.value;
        bestMove = ant.cellIdx;
      }
    }

    pheromones[bestMove] = Math.min(4.0, pheromones[bestMove] + 0.12);

    return {
      move: bestMove,
      scores,
      confidence: Math.min(96, Math.max(52, Math.round(bestScore * 3))),
      telemetry: `Ants (pop=${popSize}) τ[${bestMove}]=${pheromones[bestMove].toFixed(2)} | Score ${bestScore.toFixed(1)}`,
    };
  },

  recordOutcome(outcome, movesPlayed) {
    for (const idx of movesPlayed) {
      if (idx < 0 || idx > 8) continue;
      if (outcome === 'win') {
        pheromones[idx] = Math.min(4.5, pheromones[idx] + 0.35);
      } else if (outcome === 'loss') {
        pheromones[idx] = Math.max(0.15, pheromones[idx] - 0.25);
      } else {
        pheromones[idx] = Math.max(0.2, pheromones[idx] - 0.05);
      }
    }
  },
};

export default ACO;
