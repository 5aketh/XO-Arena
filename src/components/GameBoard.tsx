import React, { useEffect, useState } from 'react';
import { ALGORITHMS, ALGO_MAP } from '../Algorithms';
import { BoardState } from '../types/arena';
import { checkWinner } from '../utils/boardHeuristics';

interface GameBoardProps {
  playerXId: string;
  playerOId: string;
  matchLabel: string;
  bracketMatchId: string | null;
  algoMatchCounts: Record<string, number>;
  onChangePlayers: (xId: string, oId: string) => void;
  onMatchFinished: (result: {
    playerX: string;
    playerO: string;
    winnerId: string;
    isDraw: boolean;
    movesCount: number;
    bracketMatchId: string | null;
  }) => void;
  onRequestNextMatch: () => void;
}

const MOVE_DELAY_5X_MS = 110;

export const GameBoard: React.FC<GameBoardProps> = ({
  playerXId,
  playerOId,
  matchLabel,
  bracketMatchId,
  onMatchFinished,
}) => {
  const [board, setBoard] = useState<BoardState>(Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [movesCount, setMovesCount] = useState<number>(0);
  const [winLine, setWinLine] = useState<number[]>([]);
  const [winSide, setWinSide] = useState<'X' | 'O' | 'DRAW' | null>(null);

  const algoX = ALGO_MAP[playerXId] || ALGORITHMS[0];
  const algoO = ALGO_MAP[playerOId] || ALGORITHMS[1];

  useEffect(() => {
    setBoard(Array(9).fill(null));
    setTurn('X');
    setMovesCount(0);
    setWinLine([]);
    setWinSide(null);
  }, [playerXId, playerOId, matchLabel, bracketMatchId]);

  useEffect(() => {
    if (winSide !== null) return;

    const timer = setTimeout(() => {
      const isX = turn === 'X';
      const activeAlgo = isX ? algoX : algoO;
      const decision = activeAlgo.selectMove(board, turn);

      const nextBoard = board.slice();
      nextBoard[decision.move] = turn;
      const nextMoves = movesCount + 1;

      setBoard(nextBoard);
      setMovesCount(nextMoves);

      const outcome = checkWinner(nextBoard);
      if (outcome) {
        const isDraw = outcome.winner === 'DRAW';
        const winnerAlgo = isDraw
          ? algoX
          : outcome.winner === 'X'
            ? algoX
            : algoO;

        setWinLine(outcome.line);
        setWinSide(outcome.winner);

        onMatchFinished({
          playerX: algoX.id,
          playerO: algoO.id,
          winnerId: winnerAlgo.id,
          isDraw,
          movesCount: nextMoves,
          bracketMatchId,
        });
      } else {
        setTurn(isX ? 'O' : 'X');
      }
    }, MOVE_DELAY_5X_MS);

    return () => clearTimeout(timer);
  }, [board, turn, winSide, algoX, algoO, movesCount, bracketMatchId, onMatchFinished]);

  return (
    <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-5 overflow-hidden">
      <div className="flex items-center justify-between gap-2 sm:gap-3 pb-3 border-b border-zinc-900">
        <div
          className="flex-1 min-w-0 h-[76px] px-3 py-2.5 rounded-xl bg-zinc-950/90 border border-zinc-900 hover:border-cyan-500/40 transition flex flex-col items-center justify-center text-center overflow-hidden"
        >
          <h2 className="w-full font-display font-bold text-xs sm:text-sm text-white truncate">
            {algoX.shortName}
          </h2>
          <div className="w-full font-mono text-xs text-cyan-400 truncate mt-1">
            (X)
          </div>
        </div>

        <div className="shrink-0 px-2 font-display font-black text-xs sm:text-sm tracking-widest text-zinc-400 select-none">
          VS
        </div>

        <div
          className="flex-1 min-w-0 h-[76px] px-3 py-2.5 rounded-xl bg-zinc-950/90 border border-zinc-900 hover:border-cyan-500/40 transition flex flex-col items-center justify-center text-center overflow-hidden"
        >
          <h2 className="w-full font-display font-bold text-xs sm:text-sm text-white truncate">
            {algoO.shortName}
          </h2>
          <div className="w-full font-mono text-xs text-violet-400 truncate mt-1">
            (O)
          </div>
        </div>
      </div>

      <div className="flex justify-center">
        <div className="p-3 rounded-2xl bg-black border border-zinc-800 shrink-0">
          <div className="grid grid-cols-3 grid-rows-3 gap-2.5 w-[252px] h-[252px] sm:w-[276px] sm:h-[276px]">
            {board.map((cell, idx) => {
              const isWin = winLine.includes(idx);
              const winStyle =
                isWin && winSide === 'X'
                  ? 'ttt-cell-win-x bg-cyan-500/20 border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.35)]'
                  : isWin && winSide === 'O'
                    ? 'ttt-cell-win-o bg-violet-500/20 border-violet-400 shadow-[0_0_20px_rgba(168,85,247,0.35)]'
                    : 'ttt-cell bg-[#070709] border-zinc-800';

              return (
                <div
                  key={idx}
                  className={`w-full h-full min-w-0 min-h-0 overflow-hidden rounded-xl border flex items-center justify-center text-3xl sm:text-4xl font-display font-black select-none transition-colors ${winStyle}`}
                >
                  <span
                    className={`leading-none ${
                      cell
                        ? `mark-animate ${cell === 'X' ? 'text-cyan-400' : 'text-violet-400'}`
                        : 'opacity-0'
                    }`}
                  >
                    {cell || 'X'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameBoard;