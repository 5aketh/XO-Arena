import { BoardState, TicTacToeAlgorithm } from '../types/arena';
import { getEmptyCells } from '../utils/boardHeuristics';

let schemaPool = [1.0, 0.9, 1.0, 0.9, 1.05, 0.9, 1.0, 0.9, 1.0];

export const MessyGA: TicTacToeAlgorithm & {
  recordOutcome?: (outcome: 'win' | 'loss' | 'draw', movesPlayed: number[]) => void;
} = {
  id: 'ga-messy',
  name: 'Messy Genetic Algorithm',
  shortName: 'Messy GA',
  fileName: 'src/Algorithms/Messy GA.ts',
  category: 'ga',
  badge: 'GA Paradigm • Variable-Length',
  color: '#c084fc',
  accentClass: 'text-purple-400 border-purple-500/40 bg-purple-500/10',
  tttMechanism:
    'Uses a variable-weight schema gene population = empty cells with random cut-and-splice picks and win/loss reinforcement.',
  formulaNote: 'schema[i] ← schema[i] + splice_delta + rand',
  params: { centerBias: 1.1, cornerBias: 1.15, forkBias: 1.1, defenseBias: 1.0, noise: 0.45 },

  selectMove(board: BoardState, _mark: 'X' | 'O') {
    const empty = getEmptyCells(board);
    const popSize = empty.length;
    const scores = new Array(9).fill(0);

    const messyGenes = empty.map((cellIdx, geneIdx) => {
      const noise = (Math.random() - 0.5) * 10 * this.params.noise;
      const value = Math.max(0.1, schemaPool[cellIdx] * 10 + noise);
      return { geneIdx, cellIdx, value };
    });

    for (const gene of messyGenes) {
      scores[gene.cellIdx] = Number(gene.value.toFixed(2));
    }

    if (Math.random() < 0.26 && popSize > 0) {
      const spliceGene = messyGenes[Math.floor(Math.random() * popSize)];
      const spliceMove = spliceGene.cellIdx;
      return {
        move: spliceMove,
        scores,
        confidence: 55,
        telemetry: `Cut-and-splice (pop=${popSize}) -> [${spliceMove}]`,
      };
    }

    let bestMove = empty[0];
    let bestScore = -Infinity;

    for (const gene of messyGenes) {
      if (gene.value > bestScore) {
        bestScore = gene.value;
        bestMove = gene.cellIdx;
      }
    }

    return {
      move: bestMove,
      scores,
      confidence: Math.min(95, Math.max(51, Math.round(bestScore * 3))),
      telemetry: `Messy pop=${popSize} gene [${bestMove}] | weight=${schemaPool[bestMove].toFixed(2)}`,
    };
  },

  recordOutcome(outcome, movesPlayed) {
    const delta = outcome === 'win' ? 0.32 : outcome === 'loss' ? -0.25 : -0.05;
    for (const idx of movesPlayed) {
      if (idx >= 0 && idx <= 8) {
        schemaPool[idx] = Math.min(4.5, Math.max(0.15, schemaPool[idx] + delta));
      }
    }
  },
};

export default MessyGA;
