export type CellMark = 'X' | 'O' | null;
export type BoardState = CellMark[];

export interface MoveDecision {
  move: number;
  scores: number[];
  confidence: number;
  telemetry: string;
}

export interface HeuristicParams {
  centerBias: number;
  cornerBias: number;
  forkBias: number;
  defenseBias: number;
  noise: number;
}

export interface TicTacToeAlgorithm {
  id: string;
  name: string;
  shortName: string;
  fileName: string;
  category: 'swarm' | 'ga';
  badge: string;
  color: string;
  accentClass: string;
  tttMechanism: string;
  formulaNote: string;
  params: HeuristicParams;
  selectMove: (board: BoardState, mark: 'X' | 'O') => MoveDecision;
}

export interface MatchRecord {
  id: string;
  timestamp: string;
  mode: 'tournament' | 'exhibition' | 'cap-simulation';
  playerX: string;
  playerO: string;
  winner: string | 'DRAW';
  moves: number;
}

export interface MatchLedgerSchema {
  schemaVersion: string;
  maxMatchesPerAlgorithm: number;
  updatedAt: string;
  matches: MatchRecord[];
}

export interface BracketMatchNode {
  id: string;
  label: string;
  p1: string | null;
  p2: string | null;
  winner: string | null;
  score: string | null;
}

export interface TournamentBracket {
  qf: BracketMatchNode[];
  sf: BracketMatchNode[];
  final: BracketMatchNode;
  champion: string | null;
}

export interface AlgorithmStanding extends TicTacToeAlgorithm {
  games: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  vsWins: Record<string, number>;
  vsLosses: Record<string, number>;
  mostLostAgainst: { algo: TicTacToeAlgorithm; count: number } | null;
  mostWonAgainst: { algo: TicTacToeAlgorithm; count: number } | null;
}
