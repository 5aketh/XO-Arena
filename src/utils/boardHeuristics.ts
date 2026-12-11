import { BoardState, HeuristicParams } from '../types/arena';

export const WIN_LINES: [number, number, number][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

export function getEmptyCells(board: BoardState): number[] {
  const empty: number[] = [];
  for (let i = 0; i < 9; i++) {
    if (board[i] === null) empty.push(i);
  }
  return empty;
}

export function checkWinner(board: BoardState): { winner: 'X' | 'O' | 'DRAW'; line: number[] } | null {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a] as 'X' | 'O', line: [a, b, c] };
    }
  }
  if (!board.includes(null)) return { winner: 'DRAW', line: [] };
  return null;
}

export function findImmediateMove(board: BoardState, mark: 'X' | 'O'): number {
  for (const [a, b, c] of WIN_LINES) {
    const line = [board[a], board[b], board[c]];
    const idxs = [a, b, c];
    if (line.filter(v => v === mark).length === 2 && line.includes(null)) {
      return idxs[line.indexOf(null)];
    }
  }
  return -1;
}

export function countForks(board: BoardState, mark: 'X' | 'O'): number {
  let threats = 0;
  for (const [a, b, c] of WIN_LINES) {
    const vals = [board[a], board[b], board[c]];
    if (vals.filter(v => v === mark).length === 2 && vals.filter(v => v === null).length === 1) {
      threats++;
    }
  }
  return threats;
}

export function evaluateCellFitness(
  board: BoardState,
  idx: number,
  mark: 'X' | 'O',
  params: HeuristicParams
): number {
  const opp = mark === 'X' ? 'O' : 'X';
  const simBoard = board.slice();
  simBoard[idx] = mark;

  let score = 0;

  // 1. Immediate Win
  const winCheck = checkWinner(simBoard);
  if (winCheck && winCheck.winner === mark) score += 1000;

  // 2. Immediate Block
  const oppWinCell = findImmediateMove(board, opp);
  if (idx === oppWinCell) score += 820;

  // 3. Fork Creation
  const forksCreated = countForks(simBoard, mark);
  if (forksCreated >= 2) score += 260 * params.forkBias;
  else if (forksCreated === 1) score += 65 * params.forkBias;

  // 4. Opponent Fork Prevention
  const oppSim = board.slice();
  oppSim[idx] = opp;
  if (countForks(oppSim, opp) >= 2) score += 190 * params.defenseBias;

  // 5. Positional Geometry (Center > Corners > Edges)
  if (idx === 4) score += 95 * params.centerBias;
  else if ([0, 2, 6, 8].includes(idx)) score += 60 * params.cornerBias;
  else score += 28;

  // 6. Line Synergy
  for (const [a, b, c] of WIN_LINES) {
    if (![a, b, c].includes(idx)) continue;
    const line = [simBoard[a], simBoard[b], simBoard[c]];
    if (!line.includes(opp)) {
      const myCount = line.filter(v => v === mark).length;
      score += myCount * 22;
    }
  }

  return score;
}
