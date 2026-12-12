import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ALGORITHMS, ALGO_MAP } from '../Algorithms';
import { TicTacToeAlgorithm } from '../types/arena';
import { checkWinner } from '../utils/boardHeuristics';
import { Cell, Mark } from '../utils/jsonLedger';

type LearningOutcome = 'win' | 'loss' | 'draw';

interface LearnableAlgorithm extends TicTacToeAlgorithm {
  recordOutcome?: (outcome: LearningOutcome, movesPlayed: number[]) => void;
}

interface MoveExplanation {
  moveNumber: number;
  algoId: string;
  algoName: string;
  mark: Mark;
  cell: number;
  coordLabel: string;
  confidence: number;
  telemetry: string;
  mechanism: string;
  formulaNote: string;
  reason: string;
  scores: { cell: number; score: number }[];
}

const CELL_LABELS = [
  'Top-Left (0)',
  'Top-Center (1)',
  'Top-Right (2)',
  'Mid-Left (3)',
  'Center (4)',
  'Mid-Right (5)',
  'Bottom-Left (6)',
  'Bottom-Center (7)',
  'Bottom-Right (8)',
];

const MOVE_DELAY_1X_MS = 950;

function notifyBattleOutcome(
  algo: LearnableAlgorithm,
  outcome: LearningOutcome,
  movesPlayed: number[]
): void {
  if (typeof algo.recordOutcome === 'function') {
    algo.recordOutcome(outcome, movesPlayed);
  }
}

export const Battlefield: React.FC = () => {
  const [playerXId, setPlayerXId] = useState<string>(ALGORITHMS[0]?.id || 'aco');
  const [playerOId, setPlayerOId] = useState<string>(
    ALGORITHMS[4]?.id || ALGORITHMS[1]?.id || 'ga-adaptive'
  );

  const [board, setBoard] = useState<Cell[]>(() => Array(9).fill(null));
  const [turn, setTurn] = useState<Mark>('X');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [winner, setWinner] = useState<Mark | 'DRAW' | null>(null);
  const [winLine, setWinLine] = useState<number[]>([]);
  const [explanations, setExplanations] = useState<MoveExplanation[]>([]);
  const [highlightedCell, setHighlightedCell] = useState<number | null>(null);
  const [outcomeRecorded, setOutcomeRecorded] = useState<boolean>(false);

  const logEndRef = useRef<HTMLDivElement | null>(null);

  const algoX = useMemo(
    () => (ALGO_MAP[playerXId] || ALGORITHMS[0]) as LearnableAlgorithm,
    [playerXId]
  );
  const algoO = useMemo(
    () => (ALGO_MAP[playerOId] || ALGORITHMS[1] || ALGORITHMS[0]) as LearnableAlgorithm,
    [playerOId]
  );

  const resetBattlefield = useCallback((autoStart = false) => {
    setBoard(Array(9).fill(null));
    setTurn('X');
    setWinner(null);
    setWinLine([]);
    setExplanations([]);
    setHighlightedCell(null);
    setOutcomeRecorded(false);
    setIsRunning(autoStart);
  }, []);

  const handleStartMatch = () => {
    resetBattlefield(true);
  };

  useEffect(() => {
    if (!isRunning || winner !== null) return;

    const timer = setTimeout(() => {
      const currentAlgo = turn === 'X' ? algoX : algoO;
      const moveNumber = explanations.length + 1;

      const emptyIndices = board
        .map((val, idx) => (val === null ? idx : -1))
        .filter((idx) => idx !== -1);

      const output = currentAlgo.selectMove(board as never, turn);
      const chosenCell =
        typeof output.move === 'number' && board[output.move] === null
          ? output.move
          : emptyIndices[0] ?? 0;

      const rankedScores = (output.scores || [])
        .map((score, cell) => ({ cell, score: Number(score.toFixed(1)) }))
        .filter((entry) => board[entry.cell] === null && Number.isFinite(entry.score))
        .sort((a, b) => b.score - a.score)
        .slice(0, 4);

      const nextBoard = [...board];
      nextBoard[chosenCell] = turn;

      const telemetryText = output.telemetry || `Selected cell [${chosenCell}]`;
      const reasonText = `${telemetryText} — placed ${turn} on ${CELL_LABELS[chosenCell]} (${output.confidence}% confidence).`;

      const newExplanation: MoveExplanation = {
        moveNumber,
        algoId: currentAlgo.id,
        algoName: currentAlgo.name,
        mark: turn,
        cell: chosenCell,
        coordLabel: CELL_LABELS[chosenCell],
        confidence: output.confidence,
        telemetry: telemetryText,
        mechanism: currentAlgo.tttMechanism,
        formulaNote: currentAlgo.formulaNote,
        reason: reasonText,
        scores: rankedScores,
      };

      setBoard(nextBoard);
      setHighlightedCell(chosenCell);
      setExplanations((prev) => [...prev, newExplanation]);

      const outcome = checkWinner(nextBoard);
      if (outcome && (outcome.winner === 'X' || outcome.winner === 'O')) {
        setWinner(outcome.winner);
        setWinLine(outcome.line || []);
        setIsRunning(false);
        return;
      }

      if (nextBoard.every((c) => c !== null)) {
        setWinner('DRAW');
        setWinLine([]);
        setIsRunning(false);
        return;
      }

      setTurn((prev) => (prev === 'X' ? 'O' : 'X'));
    }, MOVE_DELAY_1X_MS);

    return () => clearTimeout(timer);
  }, [isRunning, winner, turn, algoX, algoO, board, explanations.length]);

  useEffect(() => {
    if (winner === null || outcomeRecorded) return;
    const movesX = explanations.filter((e) => e.mark === 'X').map((e) => e.cell);
    const movesO = explanations.filter((e) => e.mark === 'O').map((e) => e.cell);

    if (winner === 'X') {
      notifyBattleOutcome(algoX, 'win', movesX);
      notifyBattleOutcome(algoO, 'loss', movesO);
    } else if (winner === 'O') {
      notifyBattleOutcome(algoX, 'loss', movesX);
      notifyBattleOutcome(algoO, 'win', movesO);
    } else {
      notifyBattleOutcome(algoX, 'draw', movesX);
      notifyBattleOutcome(algoO, 'draw', movesO);
    }
    setOutcomeRecorded(true);
  }, [winner, outcomeRecorded, explanations, algoX, algoO]);

  useEffect(() => {
    if (explanations.length === 0) return;
    logEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [explanations.length]);

  return (
    <>
      <div className="text-center max-w-2xl mx-auto mb-10">
        <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
          Battlefield
        </h2>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Select two algorithms and watch them face off.
        </p>
      </div>
      <section className="glass-panel rounded-2xl p-5 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-end justify-end gap-2.5">
          <button
            type="button"
            onClick={handleStartMatch}
            className="px-4 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-cyan-300 font-mono text-xs font-semibold transition"
          >
            {explanations.length > 0 ? 'REMATCH' : 'START BATTLE'}
          </button>

          {explanations.length > 0 && winner === null && (
            <button
              type="button"
              onClick={() => setIsRunning((r) => !r)}
              className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-mono text-xs font-semibold transition"
            >
              {isRunning ? 'PAUSE' : 'RESUME'}
            </button>
          )}

          <button
            type="button"
            onClick={() => resetBattlefield(false)}
            className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 font-mono text-xs transition"
          >
            CLEAR BOARD
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-xl bg-zinc-950/90 border border-cyan-500/30 space-y-2">
            <label className="block font-mono text-[11px] uppercase tracking-wider text-cyan-400">
              X Player
            </label>
            <select
              value={playerXId}
              onChange={(e) => {
                setPlayerXId(e.target.value);
                resetBattlefield(false);
              }}
              className="w-full px-3 py-2 rounded-lg bg-black border border-zinc-800 text-sm text-white font-medium focus:outline-none focus:border-cyan-400"
            >
              {ALGORITHMS.map((algo) => (
                <option key={algo.id} value={algo.id}>
                  {algo.name} ({algo.shortName})
                </option>
              ))}
            </select>
          </div>

          <div className="p-3.5 rounded-xl bg-zinc-950/90 border border-violet-500/30 space-y-2">
            <label className="block font-mono text-[11px] uppercase tracking-wider text-violet-400">
              O Player
            </label>
            <select
              value={playerOId}
              onChange={(e) => {
                setPlayerOId(e.target.value);
                resetBattlefield(false);
              }}
              className="w-full px-3 py-2 rounded-lg bg-black border border-zinc-800 text-sm text-white font-medium focus:outline-none focus:border-violet-400"
            >
              {ALGORITHMS.map((algo) => (
                <option key={algo.id} value={algo.id}>
                  {algo.name} ({algo.shortName})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 h-[364px] sm:h-[388px] p-4 rounded-xl bg-zinc-950/90 border border-zinc-900 flex flex-col items-center justify-between">
            <div className="w-full flex items-center justify-between text-xs font-mono px-1">
              <span className="text-cyan-400 font-semibold truncate">{algoX.shortName} (X)</span>
              <span className="px-2.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300">
                {winner === 'DRAW'
                  ? 'DRAW MATCH'
                  : winner === 'X'
                    ? `${algoX.shortName} WINS`
                    : winner === 'O'
                      ? `${algoO.shortName} WINS`
                      : isRunning
                        ? `TURN: ${turn === 'X' ? algoX.shortName : algoO.shortName}`
                        : 'READY'}
              </span>
              <span className="text-violet-400 font-semibold truncate">{algoO.shortName} (O)</span>
            </div>

            <div className="p-3 rounded-2xl bg-black border border-zinc-800 shrink-0">
              <div className="grid grid-cols-3 grid-rows-3 gap-2.5 w-[240px] h-[240px] sm:w-[264px] sm:h-[264px]">
                {board.map((cell, idx) => {
                  const isWin = winLine.includes(idx);
                  const isLatest = highlightedCell === idx && !isWin;
                  const cellStyle = isWin
                    ? cell === 'X'
                      ? 'ttt-cell-win-x bg-cyan-500/20 border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.35)]'
                      : 'ttt-cell-win-o bg-violet-500/20 border-violet-400 shadow-[0_0_20px_rgba(168,85,247,0.35)]'
                    : isLatest
                      ? 'ttt-cell-latest bg-amber-500/10 border-amber-400/70'
                      : 'ttt-cell bg-[#070709] border-zinc-800';

                  return (
                    <div
                      key={idx}
                      className={`relative aspect-square w-full h-full min-w-0 min-h-0 overflow-hidden rounded-xl border flex items-center justify-center text-3xl font-display font-black select-none transition-colors ${cellStyle}`}
                    >
                      <span className="absolute top-1.5 left-2 text-[10px] font-mono font-normal leading-none text-zinc-600">
                        {idx}
                      </span>
                      <span
                        className={`leading-none ${cell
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

            <div className="w-full" />
          </div>

          <div className="lg:col-span-7 h-[364px] sm:h-[388px] max-h-[364px] sm:max-h-[388px] p-4 rounded-xl bg-zinc-950/90 border border-zinc-900 flex flex-col space-y-3 overflow-hidden">
            <div className="flex items-center justify-between pb-2.5 border-b border-zinc-900 shrink-0">
              <span className="font-mono text-xs uppercase tracking-wider text-zinc-300">
                Moves
              </span>
              <span className="font-mono text-[11px] text-zinc-500">
                {explanations.length} / 9 Moves
              </span>
            </div>

            <div className="flex-1 min-h-0 space-y-2.5 overflow-y-auto pr-1">
              {explanations.length === 0 ? (
                <div className="h-full flex items-center justify-center text-center text-xs text-zinc-500 font-mono">
                  No moves yet. Each placement displays the algorithm&apos;s live telemetry, confidence, and cell scores.
                </div>
              ) : (
                explanations.map((item) => (
                  <div
                    key={item.moveNumber}
                    className="p-3 rounded-lg bg-black/75 border border-zinc-800/90 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                      <div className="flex items-center gap-2">
                        <span className="text-zinc-500">{item.moveNumber}.</span>
                        <span
                          className={`font-bold ${item.mark === 'X' ? 'text-cyan-400' : 'text-violet-400'
                            }`}
                        >
                          {item.algoName} ({item.mark})
                        </span>
                        <span className="text-zinc-300">&rarr; {item.coordLabel}</span>
                      </div>
                      <span className="text-[10px] text-zinc-400">{item.confidence}% conf</span>
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">{item.reason}</p>
                  </div>
                ))
              )}
              <div ref={logEndRef} />
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Battlefield;