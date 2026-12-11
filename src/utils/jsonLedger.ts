import { MatchRecord } from '../types/arena';

export type Mark = 'X' | 'O';
export type Cell = Mark | null;

// No 1,000-match cap — unlimited continuous rounds and matches
export const MAX_MATCHES_PER_ALGO: number | null = null;
export const STORAGE_KEY = 'xo_arena_matches_ledger_v2';
export const ROUNDS_STORAGE_KEY = 'xo_arena_rounds_ledger_v2';

export interface RoundMoveEntry {
  moveNumber: number;
  player: Mark;
  algoId: string;
  cell: number;
  boardAfter: Cell[];
}

export interface RoundLogEntry {
  roundId: string;
  matchId: string;
  roundNumber: number;
  timestamp: string;
  algoA: string;
  algoB: string;
  markA: Mark;
  markB: Mark;
  winnerAlgoId: string | null;
  winnerMark: Mark | 'DRAW';
  movesCount: number;
  finalBoard: Cell[];
  moves: RoundMoveEntry[];
}

export interface LedgerFilePayload {
  schemaVersion: string;
  arena: string;
  unlimitedMatches: boolean;
  exportedAt: string;
  totalMatches: number;
  totalRounds: number;
  algoMatchCounts: Record<string, number>;
  matches: MatchRecord[];
  rounds: RoundLogEntry[];
}

export function loadMatchesFromStorage(): MatchRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMatchesToStorage(matches: MatchRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(matches));
  } catch (err) {
    console.warn('Failed to persist matches to localStorage:', err);
  }
}

export function loadRoundsFromStorage(): RoundLogEntry[] {
  try {
    const raw = localStorage.getItem(ROUNDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRoundsToStorage(rounds: RoundLogEntry[]): void {
  try {
    localStorage.setItem(ROUNDS_STORAGE_KEY, JSON.stringify(rounds));
  } catch (err) {
    console.warn('Failed to persist rounds to localStorage:', err);
  }
}

export function createRoundLogEntry(params: {
  matchId: string;
  roundNumber: number;
  timestamp: string;
  algoA: string;
  algoB: string;
  markA: Mark;
  markB: Mark;
  winnerAlgoId: string | null;
  winnerMark: Mark | 'DRAW';
  moves: number[];
  finalBoard: Cell[];
}): RoundLogEntry {
  const {
    matchId,
    roundNumber,
    timestamp,
    algoA,
    algoB,
    markA,
    markB,
    winnerAlgoId,
    winnerMark,
    moves,
    finalBoard,
  } = params;

  const boardState: Cell[] = Array(9).fill(null);
  const moveEntries: RoundMoveEntry[] = moves.map((cellIdx, idx) => {
    const player: Mark = idx % 2 === 0 ? 'X' : 'O';
    const algoId = player === markA ? algoA : algoB;
    boardState[cellIdx] = player;
    return {
      moveNumber: idx + 1,
      player,
      algoId,
      cell: cellIdx,
      boardAfter: [...boardState],
    };
  });

  return {
    roundId: `${matchId}-R${roundNumber}`,
    matchId,
    roundNumber,
    timestamp,
    algoA,
    algoB,
    markA,
    markB,
    winnerAlgoId,
    winnerMark,
    movesCount: moves.length,
    finalBoard: [...finalBoard],
    moves: moveEntries,
  };
}

export function buildLedgerFilePayload(
  matches: MatchRecord[],
  rounds: RoundLogEntry[]
): LedgerFilePayload {
  const algoMatchCounts: Record<string, number> = {};
  for (const r of rounds) {
    if (r.roundNumber === 1) {
      algoMatchCounts[r.algoA] = (algoMatchCounts[r.algoA] || 0) + 1;
      algoMatchCounts[r.algoB] = (algoMatchCounts[r.algoB] || 0) + 1;
    }
  }

  return {
    schemaVersion: '2.0.0-unlimited',
    arena: 'XO ARENA',
    unlimitedMatches: true,
    exportedAt: new Date().toISOString(),
    totalMatches: matches.length,
    totalRounds: rounds.length,
    algoMatchCounts,
    matches,
    rounds,
  };
}

export function exportLedgerToJsonFile(
  matches: MatchRecord[],
  rounds: RoundLogEntry[],
  fileName = 'xo_arena_rounds_ledger.json'
): void {
  const payload = buildLedgerFilePayload(matches, rounds);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}