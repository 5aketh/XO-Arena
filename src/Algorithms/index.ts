import ACO from './ACO';
import BCO from './BCO';
import PSO from './PSO';
import MessyGA from './Messy GA';
import AdaptiveGA from './Adaptive GA';
import HybridGA from './Hybrid GA';
import ParallelGA from './Parallel GA';
import Cuckoo from './Cuckoo';
import { TicTacToeAlgorithm } from '../types/arena';

export const ALGORITHMS: TicTacToeAlgorithm[] = [
  ACO,
  BCO,
  PSO,
  MessyGA,
  AdaptiveGA,
  HybridGA,
  ParallelGA,
  Cuckoo,
];

export const ALGO_MAP: Record<string, TicTacToeAlgorithm> = Object.fromEntries(
  ALGORITHMS.map((algo) => [algo.id, algo])
);

export {
  ACO,
  BCO,
  PSO,
  MessyGA,
  AdaptiveGA,
  HybridGA,
  ParallelGA,
  Cuckoo,
};
