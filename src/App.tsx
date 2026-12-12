import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ALGORITHMS, ALGO_MAP } from './Algorithms';
import { CompetitionTree } from './components/CompetitionTree';
import { GameBoard } from './components/GameBoard';
import { LandingPage } from './components/LandingPage';
import { Podium } from './components/Podium';
import { RankTable } from './components/RankTable';
import { ParadigmComparison } from './components/ParadigmComparison';
import { Battlefield } from './components/Battlefield';
import { ThemeToggle } from './components/ThemeToggle';

import {
  AlgorithmStanding,
  BracketMatchNode,
  MatchRecord,
  TicTacToeAlgorithm,
  TournamentBracket,
} from './types/arena';
import { checkWinner } from './utils/boardHeuristics';
import {
  Cell,
  createRoundLogEntry,
  loadMatchesFromStorage,
  loadRoundsFromStorage,
  Mark,
  RoundLogEntry,
  saveMatchesToStorage,
  saveRoundsToStorage,
} from './utils/jsonLedger';

type LearningOutcome = 'win' | 'loss' | 'draw';

interface LearnableAlgorithm extends TicTacToeAlgorithm {
  recordOutcome?: (outcome: LearningOutcome, movesPlayed: number[]) => void;
}

interface SimulatedRound {
  roundNumber: number;
  winnerMark: Mark | 'DRAW';
  winnerAlgoId: string | null;
  moves: number[];
  finalBoard: Cell[];
}

interface ActiveSimulation {
  match: SimulatedMatch;
  algoAId: string;
  algoBId: string;
  markA: Mark;
  markB: Mark;
  rounds: SimulatedRound[];
}

interface SimulatedMatch extends MatchRecord {
  algoA: string;
  algoB: string;
  winsA: number;
  winsB: number;
  draws: number;
}

interface TournamentQueueItem {
  id: string;
  label: string;
  p1: string;
  p2: string;
  tier: 'QF' | 'SF' | 'GF';
  index?: number;
}

interface PendingTransition {
  nextSlot: TournamentQueueItem | null;
  restartTournament: boolean;
  delayMs: number;
}

interface HeadToHeadRecord {
  winsA: number;
  winsB: number;
}

type AppStanding = Omit<AlgorithmStanding, 'mostWonAgainst' | 'mostLostAgainst'> & {
  id: string;
  algoId: string;
  iconSrc: string;
  played: number;
  matchesPlayed: number;
  points: number;
  avgMoves: number;
  tournamentsPlayed: number;
  totalTournaments: number;
  tournamentWins: number;
  mostWonAgainst: string | null;
  mostLostAgainst: string | null;
  wonAgainst: string | null;
  lostAgainst: string | null;
};

const VALID_ALGO_IDS = new Set<string>(ALGORITHMS.map((a) => a.id));
const TOURNAMENT_PAUSE_CAP = 100;

function findAlgorithm(id: string): LearnableAlgorithm {
  return (ALGO_MAP[id] || ALGORITHMS[0]) as LearnableAlgorithm;
}

function getAvailableCells(board: Cell[]): number[] {
  const empty: number[] = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] === null) empty.push(i);
  }
  return empty;
}

function notifyOutcome(
  algo: LearnableAlgorithm,
  outcome: LearningOutcome,
  movesPlayed: number[]
): void {
  if (typeof algo.recordOutcome === 'function') {
    algo.recordOutcome(outcome, movesPlayed);
  }
}

function getMatchParticipants(match: MatchRecord): { p1: string; p2: string } {
  const mAny = match as unknown as Record<string, unknown>;
  const p1 = String(mAny.algoA ?? match.playerX ?? '');
  const p2 = String(mAny.algoB ?? match.playerO ?? '');
  return { p1, p2 };
}

function getHeadToHeadBetween(
  logs: RoundLogEntry[],
  algoAId: string,
  algoBId: string
): HeadToHeadRecord {
  let winsA = 0;
  let winsB = 0;

  for (const r of logs) {
    if (r.winnerMark === 'DRAW' || !r.winnerAlgoId) continue;
    const isDirectPair =
      (r.algoA === algoAId && r.algoB === algoBId) ||
      (r.algoA === algoBId && r.algoB === algoAId);
    if (!isDirectPair) continue;

    if (r.winnerAlgoId === algoAId) winsA++;
    else if (r.winnerAlgoId === algoBId) winsB++;
  }

  return { winsA, winsB };
}

function breakTieByHeadToHeadWinRate(
  algoAId: string,
  algoBId: string,
  h2h: HeadToHeadRecord
): string {
  const totalDecided = h2h.winsA + h2h.winsB;
  if (totalDecided > 0) {
    const winRateA = h2h.winsA / totalDecided;
    const winRateB = h2h.winsB / totalDecided;
    if (winRateA > winRateB) return algoAId;
    if (winRateB > winRateA) return algoBId;
  }
  return Math.random() < 0.5 ? algoAId : algoBId;
}

function simulateRound(
  algoAId: string,
  algoBId: string,
  markA: Mark,
  markB: Mark,
  roundNumber: number
): SimulatedRound {
  const algoA = findAlgorithm(algoAId);
  const algoB = findAlgorithm(algoBId);

  const board: Cell[] = Array(9).fill(null);
  const moves: number[] = [];
  const movesA: number[] = [];
  const movesB: number[] = [];
  let turn: Mark = roundNumber % 2 === 1 ? 'X' : 'O';

  while (true) {
    const avail = getAvailableCells(board);
    if (avail.length === 0) break;

    const activeAlgo = turn === markA ? algoA : algoB;
    const result = activeAlgo.selectMove(board as never, turn);
    const chosenCell =
      typeof result.move === 'number' && board[result.move] === null
        ? result.move
        : avail[0];

    board[chosenCell] = turn;
    moves.push(chosenCell);
    if (turn === markA) {
      movesA.push(chosenCell);
    } else {
      movesB.push(chosenCell);
    }

    const outcome = checkWinner(board);
    const winningMark: Mark | null =
      outcome && (outcome.winner === 'X' || outcome.winner === 'O')
        ? outcome.winner
        : null;

    if (winningMark) {
      const winnerAlgoId = winningMark === markA ? algoA.id : algoB.id;
      notifyOutcome(algoA, winnerAlgoId === algoA.id ? 'win' : 'loss', movesA);
      notifyOutcome(algoB, winnerAlgoId === algoB.id ? 'win' : 'loss', movesB);
      return {
        roundNumber,
        winnerMark: winningMark,
        winnerAlgoId,
        moves,
        finalBoard: [...board],
      };
    }

    if (getAvailableCells(board).length === 0) {
      notifyOutcome(algoA, 'draw', movesA);
      notifyOutcome(algoB, 'draw', movesB);
      return {
        roundNumber,
        winnerMark: 'DRAW',
        winnerAlgoId: null,
        moves,
        finalBoard: [...board],
      };
    }

    turn = turn === 'X' ? 'O' : 'X';
  }

  notifyOutcome(algoA, 'draw', movesA);
  notifyOutcome(algoB, 'draw', movesB);
  return {
    roundNumber,
    winnerMark: 'DRAW',
    winnerAlgoId: null,
    moves,
    finalBoard: [...board],
  };
}

function simulateSeries(
  algoAId: string,
  algoBId: string,
  roundsCount: number,
  chosenMarkA: Mark,
  h2hHistory: HeadToHeadRecord = { winsA: 0, winsB: 0 },
  maxOvertimeRounds = 4
): { sim: ActiveSimulation; roundLogs: RoundLogEntry[]; winnerId: string } {
  const markB: Mark = chosenMarkA === 'X' ? 'O' : 'X';
  const matchId = `M-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const timestamp = new Date().toISOString();

  const rounds: SimulatedRound[] = [];
  let winsA = 0;
  let winsB = 0;
  let draws = 0;

  for (let r = 1; r <= roundsCount; r++) {
    const round = simulateRound(algoAId, algoBId, chosenMarkA, markB, r);
    rounds.push(round);
    if (round.winnerAlgoId === algoAId) winsA++;
    else if (round.winnerAlgoId === algoBId) winsB++;
    else draws++;
  }

  let ot = 0;
  while (winsA === winsB && ot < maxOvertimeRounds) {
    ot++;
    const otRound = simulateRound(algoAId, algoBId, chosenMarkA, markB, roundsCount + ot);
    rounds.push(otRound);
    if (otRound.winnerAlgoId === algoAId) winsA++;
    else if (otRound.winnerAlgoId === algoBId) winsB++;
    else draws++;
  }

  let winnerId: string;
  if (winsB > winsA) {
    winnerId = algoBId;
  } else if (winsA > winsB) {
    winnerId = algoAId;
  } else {
    winnerId = breakTieByHeadToHeadWinRate(algoAId, algoBId, h2hHistory);
  }

  const match: SimulatedMatch = {
    id: matchId,
    timestamp,
    mode: 'tournament',
    playerX: algoAId,
    playerO: algoBId,
    winner: winnerId,
    moves: rounds.length,
    algoA: algoAId,
    algoB: algoBId,
    winsA,
    winsB,
    draws,
  };

  const roundLogs = rounds.map((round) =>
    createRoundLogEntry({
      matchId,
      roundNumber: round.roundNumber,
      timestamp,
      algoA: algoAId,
      algoB: algoBId,
      markA: chosenMarkA,
      markB,
      winnerAlgoId: round.winnerAlgoId,
      winnerMark: round.winnerMark,
      moves: round.moves,
      finalBoard: round.finalBoard,
    })
  );

  return {
    sim: {
      match,
      algoAId,
      algoBId,
      markA: chosenMarkA,
      markB,
      rounds,
    },
    roundLogs,
    winnerId,
  };
}

function createEmptyTournamentBracket(seededIds?: string[]): TournamentBracket {
  const baseIds =
    seededIds && seededIds.length >= 8
      ? seededIds.slice(0, 8)
      : ALGORITHMS.slice(0, 8).map((a) => a.id);

  const qfPairs: [string | null, string | null][] = [
    [baseIds[0] ?? null, baseIds[7] ?? null],
    [baseIds[1] ?? null, baseIds[6] ?? null],
    [baseIds[2] ?? null, baseIds[5] ?? null],
    [baseIds[3] ?? null, baseIds[4] ?? null],
  ];

  const qf: BracketMatchNode[] = qfPairs.map(([p1, p2], index) => ({
    id: `QF-${index + 1}`,
    label: `QF ${index + 1}`,
    p1,
    p2,
    winner: null,
  })) as unknown as BracketMatchNode[];

  const sf: BracketMatchNode[] = [
    {
      id: 'SF-1',
      label: 'Semifinal 1',
      p1: null,
      p2: null,
      winner: null,
    },
    {
      id: 'SF-2',
      label: 'Semifinal 2',
      p1: null,
      p2: null,
      winner: null,
    },
  ] as unknown as BracketMatchNode[];

  const finalNode: BracketMatchNode = {
    id: 'GF-1',
    label: 'Grand Final',
    p1: null,
    p2: null,
    winner: null,
  } as unknown as BracketMatchNode;

  return {
    qf,
    sf,
    final: finalNode,
    champion: null,
  } as unknown as TournamentBracket;
}

function buildTournamentQueue(tree: TournamentBracket): TournamentQueueItem[] {
  const queue: TournamentQueueItem[] = [];
  tree.qf.forEach((node, idx) => {
    if (node.p1 && node.p2) {
      queue.push({
        id: node.id,
        label: node.label || `QF ${idx + 1}`,
        p1: node.p1,
        p2: node.p2,
        tier: 'QF',
        index: idx,
      });
    }
  });
  return queue;
}

function topOpponentId(counts: Record<string, number>): string | null {
  let bestId: string | null = null;
  let bestCount = 0;
  for (const [oppId, count] of Object.entries(counts)) {
    if (VALID_ALGO_IDS.has(oppId) && count > bestCount) {
      bestCount = count;
      bestId = oppId;
    }
  }
  return bestId;
}

export function App() {
  const [matches, setMatches] = useState<MatchRecord[]>(() => loadMatchesFromStorage());
  const [roundLogs, setRoundLogs] = useState<RoundLogEntry[]>(() => loadRoundsFromStorage());

  const [tournamentsPlayedMap, setTournamentsPlayedMap] = useState<Record<string, number>>(
    () => {
      const init: Record<string, number> = {};
      for (const a of ALGORITHMS) init[a.id] = 0;
      return init;
    }
  );
  const [tournamentWinsMap, setTournamentWinsMap] = useState<Record<string, number>>(
    () => {
      const init: Record<string, number> = {};
      for (const a of ALGORITHMS) init[a.id] = 0;
      return init;
    }
  );

  const [completedTournamentsCount, setCompletedTournamentsCount] = useState<number>(0);
  const [pausedAtCap, setPausedAtCap] = useState<boolean>(false);
  const [ignoreCapOnce, setIgnoreCapOnce] = useState<boolean>(false);

  const [algoAId, setAlgoAId] = useState<string>(ALGORITHMS[0].id);
  const [algoBId, setAlgoBId] = useState<string>(ALGORITHMS[1].id);
  const [markA] = useState<Mark>('X');
  const [roundsPerMatch] = useState<number>(3);

  const [continuousRun, setContinuousRun] = useState<boolean>(true);
  const [activeSim, setActiveSim] = useState<ActiveSimulation | null>(null);
  const [currentRoundIdx, setCurrentRoundIdx] = useState<number>(0);
  const [currentMoveIdx, setCurrentMoveIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [pendingTransition, setPendingTransition] = useState<PendingTransition | null>(null);

  const initialBracket = useMemo(() => createEmptyTournamentBracket(), []);
  const [bracket, setBracket] = useState<TournamentBracket>(initialBracket);
  const [activeBracketMatchId, setActiveBracketMatchId] = useState<string | null>('QF-1');
  const [matchLabel, setMatchLabel] = useState<string>('QF 1');

  const bracketRef = useRef<TournamentBracket>(initialBracket);
  const queueRef = useRef<TournamentQueueItem[]>([]);
  const currentSlotRef = useRef<TournamentQueueItem | null>(null);
  const workspaceRef = useRef<HTMLElement | null>(null);
  const hasInitializedRef = useRef<boolean>(false);
  const hasStartedOnScrollRef = useRef<boolean>(false);
  const standingsRef = useRef<AppStanding[]>([]);
  const roundLogsRef = useRef<RoundLogEntry[]>(roundLogs);

  useEffect(() => {
    bracketRef.current = bracket;
  }, [bracket]);

  useEffect(() => {
    roundLogsRef.current = roundLogs;
    saveRoundsToStorage(roundLogs);
  }, [roundLogs]);

  useEffect(() => {
    saveMatchesToStorage(matches);
  }, [matches]);

  const algoMatchCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const a of ALGORITHMS) counts[a.id] = 0;
    for (const m of matches) {
      const { p1, p2 } = getMatchParticipants(m);
      if (VALID_ALGO_IDS.has(p1)) {
        counts[p1] = (counts[p1] || 0) + 1;
      }
      if (VALID_ALGO_IDS.has(p2)) {
        counts[p2] = (counts[p2] || 0) + 1;
      }
    }
    return counts;
  }, [matches]);

  const standings: AppStanding[] = useMemo(() => {
    const h2hWins: Record<string, Record<string, number>> = {};
    const h2hLosses: Record<string, Record<string, number>> = {};

    for (const algo of ALGORITHMS) {
      h2hWins[algo.id] = {};
      h2hLosses[algo.id] = {};
    }

    const avgMovesByAlgo: Record<string, number> = {};
    for (const algo of ALGORITHMS) {
      let totalMoves = 0;
      let roundCount = 0;
      for (const r of roundLogs) {
        if (r.algoA === algo.id || r.algoB === algo.id) {
          roundCount++;
          totalMoves += r.movesCount || r.moves.length || 0;
        }
      }
      avgMovesByAlgo[algo.id] =
        roundCount > 0 ? Number((totalMoves / roundCount).toFixed(1)) : 0;
    }

    return ALGORITHMS.map((algo) => {
      let wins = 0;
      let losses = 0;
      let draws = 0;

      for (const m of matches) {
        const { p1, p2 } = getMatchParticipants(m);
        if (p1 !== algo.id && p2 !== algo.id) continue;
        const oppId = p1 === algo.id ? p2 : p1;

        if (!m.winner) {
          draws++;
        } else if (m.winner === algo.id) {
          wins++;
          if (VALID_ALGO_IDS.has(oppId)) {
            h2hWins[algo.id][oppId] = (h2hWins[algo.id][oppId] || 0) + 1;
          }
        } else {
          losses++;
          if (VALID_ALGO_IDS.has(oppId)) {
            h2hLosses[algo.id][oppId] = (h2hLosses[algo.id][oppId] || 0) + 1;
          }
        }
      }

      const played = algoMatchCounts[algo.id] || 0;
      const winRate = played > 0 ? Number(((wins / played) * 100).toFixed(1)) : 0;
      const points = wins * 3 + draws;
      const mostWonAgainstId = wins > 0 ? topOpponentId(h2hWins[algo.id]) : null;
      const mostLostAgainstId = losses > 0 ? topOpponentId(h2hLosses[algo.id]) : null;
      const tPlayed = tournamentsPlayedMap[algo.id] || 0;
      const tWins = Math.min(tPlayed, tournamentWinsMap[algo.id] || 0);

      return {
        ...algo,
        id: algo.id,
        algoId: algo.id,
        iconSrc: `/icons/${algo.id}.png`,
        wins,
        losses,
        draws,
        games: played,
        played,
        matchesPlayed: played,
        winRate,
        points,
        avgMoves: avgMovesByAlgo[algo.id] || 0,
        tournamentsPlayed: tPlayed,
        totalTournaments: tPlayed,
        tournamentWins: tWins,
        mostWonAgainst: mostWonAgainstId,
        mostLostAgainst: mostLostAgainstId,
        vsWins: h2hWins[algo.id],
        vsLosses: h2hLosses[algo.id],
        wonAgainst: mostWonAgainstId,
        lostAgainst: mostLostAgainstId,
      };
    }).sort((a, b) => b.wins - a.wins || b.winRate - a.winRate || b.points - a.points);
  }, [matches, roundLogs, algoMatchCounts, tournamentsPlayedMap, tournamentWinsMap]);

  useEffect(() => {
    standingsRef.current = standings;
  }, [standings]);

  const startSlotMatch = useCallback(
    (slot: TournamentQueueItem) => {
      if (!slot.p1 || !slot.p2) return;
      setPendingTransition(null);
      currentSlotRef.current = slot;

      const h2hHistory = getHeadToHeadBetween(
        roundLogsRef.current,
        slot.p1,
        slot.p2
      );
      const { sim, roundLogs: newRounds } = simulateSeries(
        slot.p1,
        slot.p2,
        roundsPerMatch,
        markA,
        h2hHistory
      );
      setMatches((prev) => [...prev, sim.match]);
      setRoundLogs((prev) => [...prev, ...newRounds]);
      setActiveSim(sim);
      setCurrentRoundIdx(0);
      setCurrentMoveIdx(0);
      setAlgoAId(slot.p1);
      setAlgoBId(slot.p2);
      setMatchLabel(slot.label);
      setActiveBracketMatchId(slot.id);
      if (!pausedAtCap) {
        setIsPlaying(true);
      }
    },
    [markA, roundsPerMatch, pausedAtCap]
  );

  const startFreshTournament = useCallback(
    (seededIds?: string[]) => {
      setPendingTransition(null);
      const freshTree = createEmptyTournamentBracket(seededIds);
      bracketRef.current = freshTree;
      setBracket(freshTree);

      const participants = new Set<string>();
      for (const node of freshTree.qf) {
        if (node.p1) participants.add(node.p1);
        if (node.p2) participants.add(node.p2);
      }

      setTournamentsPlayedMap((prev) => {
        const next = { ...prev };
        for (const id of participants) {
          if (VALID_ALGO_IDS.has(id)) {
            next[id] = (next[id] || 0) + 1;
          }
        }
        return next;
      });

      const queue = buildTournamentQueue(freshTree);
      queueRef.current = queue.slice(1);
      if (queue.length > 0) {
        startSlotMatch(queue[0]);
      }
    },
    [startSlotMatch]
  );

  useEffect(() => {
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;
    startFreshTournament();
  }, [startFreshTournament]);

  useEffect(() => {
    const el = workspaceRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry.isIntersecting && !hasStartedOnScrollRef.current) {
          hasStartedOnScrollRef.current = true;
          startFreshTournament(standingsRef.current.map((s) => s.algoId));
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [startFreshTournament]);

  const advanceTournamentOnMatchComplete = useCallback(
    (winnerId: string) => {
      const slot = currentSlotRef.current;
      if (!slot) return;
      currentSlotRef.current = null;

      if (slot.tier === 'GF' && VALID_ALGO_IDS.has(winnerId)) {
        setTournamentWinsMap((prev) => ({
          ...prev,
          [winnerId]: (prev[winnerId] || 0) + 1,
        }));
      }

      const prev = bracketRef.current;
      const nextQf = prev.qf.map((m) => ({ ...m }));
      const nextSf = prev.sf.map((m) => ({ ...m }));
      const nextFinal: BracketMatchNode = { ...prev.final };
      const treeAny = prev as unknown as Record<string, unknown>;
      let nextChampion: string | null =
        (treeAny.champion as string | null) || null;
      let isTournamentComplete = false;

      if (slot.tier === 'QF' && typeof slot.index === 'number') {
        (nextQf[slot.index] as unknown as Record<string, unknown>).winner = winnerId;
        const sfIdx = slot.index < 2 ? 0 : 1;
        const isFirstInSf = slot.index % 2 === 0;
        const sfNode = nextSf[sfIdx] as unknown as Record<string, unknown>;
        if (isFirstInSf) sfNode.p1 = winnerId;
        else sfNode.p2 = winnerId;
      } else if (slot.tier === 'SF' && typeof slot.index === 'number') {
        (nextSf[slot.index] as unknown as Record<string, unknown>).winner = winnerId;
        const gfNode = nextFinal as unknown as Record<string, unknown>;
        if (slot.index === 0) gfNode.p1 = winnerId;
        else gfNode.p2 = winnerId;
      } else if (slot.tier === 'GF') {
        (nextFinal as unknown as Record<string, unknown>).winner = winnerId;
        nextChampion = winnerId;
        isTournamentComplete = true;

        setCompletedTournamentsCount((prevCount) => {
          const nextCount = prevCount + 1;
          if (nextCount >= TOURNAMENT_PAUSE_CAP && !ignoreCapOnce) {
            setIsPlaying(false);
            setPausedAtCap(true);
          }
          return nextCount;
        });
      }

      nextSf.forEach((node, idx) => {
        const nAny = node as unknown as Record<string, unknown>;
        const alreadyQueued = queueRef.current.some((q) => q.id === node.id);
        const alreadyPlayed = Boolean(nAny.winner);
        if (nAny.p1 && nAny.p2 && !alreadyQueued && !alreadyPlayed) {
          queueRef.current.push({
            id: node.id,
            label: node.label || `Semifinal ${idx + 1}`,
            p1: String(nAny.p1),
            p2: String(nAny.p2),
            tier: 'SF',
            index: idx,
          });
        }
      });

      const gfAny = nextFinal as unknown as Record<string, unknown>;
      const gfQueued = queueRef.current.some((q) => q.id === nextFinal.id);
      if (gfAny.p1 && gfAny.p2 && !gfQueued && !gfAny.winner) {
        queueRef.current.push({
          id: nextFinal.id,
          label: nextFinal.label || 'Grand Final',
          p1: String(gfAny.p1),
          p2: String(gfAny.p2),
          tier: 'GF',
        });
      }

      const updatedBracket = {
        ...prev,
        qf: nextQf,
        sf: nextSf,
        final: nextFinal,
        champion: nextChampion,
      } as TournamentBracket;

      bracketRef.current = updatedBracket;
      setBracket(updatedBracket);

      const nextSlot = queueRef.current.shift() ?? null;
      const shouldRestart = Boolean(!nextSlot && isTournamentComplete && continuousRun);
      if (nextSlot || shouldRestart) {
        setPendingTransition({
          nextSlot,
          restartTournament: shouldRestart,
          delayMs: slot.tier === 'GF' ? 2000 : 1500,
        });
      }
    },
    [continuousRun, ignoreCapOnce]
  );

  useEffect(() => {
    if (!pendingTransition || !isPlaying || pausedAtCap) return;

    const timer = setTimeout(() => {
      const transition = pendingTransition;
      setPendingTransition(null);

      if (transition.nextSlot) {
        startSlotMatch(transition.nextSlot);
      } else if (transition.restartTournament) {
        startFreshTournament(standingsRef.current.map((s) => s.algoId));
      }
    }, pendingTransition.delayMs);

    return () => clearTimeout(timer);
  }, [pendingTransition, isPlaying, pausedAtCap, startSlotMatch, startFreshTournament]);

  useEffect(() => {
    if (!isPlaying || pendingTransition || !activeSim || pausedAtCap) return;
    const round = activeSim.rounds[currentRoundIdx];
    if (!round) return;

    const timer = setTimeout(() => {
      if (currentMoveIdx < round.moves.length) {
        setCurrentMoveIdx((m) => m + 1);
      } else if (currentRoundIdx < activeSim.rounds.length - 1) {
        setCurrentRoundIdx((r) => r + 1);
        setCurrentMoveIdx(0);
      } else if (currentSlotRef.current) {
        advanceTournamentOnMatchComplete(activeSim.match.winner);
      }
    }, 110);

    return () => clearTimeout(timer);
  }, [
    isPlaying,
    pendingTransition,
    activeSim,
    pausedAtCap,
    currentRoundIdx,
    currentMoveIdx,
    advanceTournamentOnMatchComplete,
  ]);

  const handleResumeAfterObservations = useCallback(() => {
    setPausedAtCap(false);
    setIgnoreCapOnce(true);
    setIsPlaying(true);
  }, []);

  const handleRunBatch = useCallback(
    (count = 25) => {
      const addedMatches: MatchRecord[] = [];
      const addedRounds: RoundLogEntry[] = [];
      const runningLogs = [...roundLogsRef.current];

      for (let i = 0; i < count; i++) {
        const idxA = Math.floor(Math.random() * ALGORITHMS.length);
        let idxB = Math.floor(Math.random() * ALGORITHMS.length);
        if (idxB === idxA) idxB = (idxA + 1) % ALGORITHMS.length;
        const aId = ALGORITHMS[idxA].id;
        const bId = ALGORITHMS[idxB].id;
        const h2hHistory = getHeadToHeadBetween(runningLogs, aId, bId);

        const { sim, roundLogs: rLogs } = simulateSeries(
          aId,
          bId,
          roundsPerMatch,
          i % 2 === 0 ? 'X' : 'O',
          h2hHistory
        );
        addedMatches.push(sim.match);
        addedRounds.push(...rLogs);
        runningLogs.push(...rLogs);
      }

      setMatches((prev) => [...prev, ...addedMatches]);
      setRoundLogs((prev) => [...prev, ...addedRounds]);
    },
    [roundsPerMatch]
  );

  const handleClearLogs = useCallback(() => {
    setMatches([]);
    setRoundLogs([]);
    roundLogsRef.current = [];
    const resetCounts: Record<string, number> = {};
    for (const a of ALGORITHMS) resetCounts[a.id] = 0;
    setTournamentsPlayedMap(resetCounts);
    setTournamentWinsMap(resetCounts);
    setCompletedTournamentsCount(0);
    setPausedAtCap(false);
    setIgnoreCapOnce(false);
    localStorage.removeItem('xo_arena_matches_ledger_v2');
    localStorage.removeItem('xo_arena_rounds_ledger_v2');
    startFreshTournament();
  }, [startFreshTournament]);

  const handleSelectForDuel = useCallback(
    (algoId: string) => {
      const nextB =
        algoBId !== algoId
          ? algoBId
          : ALGORITHMS.find((a) => a.id !== algoId)?.id || ALGORITHMS[1].id;
      startSlotMatch({
        id: 'EXH-1',
        label: 'Exhibition Duel',
        p1: algoId,
        p2: nextB,
        tier: 'QF',
        index: 0,
      });
    },
    [algoBId, startSlotMatch]
  );

  const handleSelectBracketMatch = useCallback(
    (node: BracketMatchNode) => {
      if (!node.p1 || !node.p2) return;
      startSlotMatch({
        id: node.id,
        label: node.label || node.id,
        p1: node.p1,
        p2: node.p2,
        tier: node.id.startsWith('QF')
          ? 'QF'
          : node.id.startsWith('SF')
          ? 'SF'
          : 'GF',
        index: node.id.startsWith('QF')
          ? Number(node.id.replace('QF-', '')) - 1
          : node.id.startsWith('SF')
          ? Number(node.id.replace('SF-', '')) - 1
          : undefined,
      });
    },
    [startSlotMatch]
  );

  return (
    <div className="min-h-screen bg-black text-zinc-100 flex flex-col">
      <ThemeToggle />

      <LandingPage
        totalMatches={matches.length}
        algoMatchCounts={algoMatchCounts}
        onRunBracket={() => startFreshTournament(standings.map((s) => s.algoId))}
        onSimToCap={() => handleRunBatch(25)}
        onExportJson={() => handleRunBatch(10)}
      />

      <main
        ref={workspaceRef}
        id="combat-workspace"
        className="max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-12 py-10 space-y-10"
      >
        <div className="text-center max-w-2xl mx-auto mb-0">
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-white">
            Arena
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Algorithms compete against eachother to become the winner.
          </p>
        </div>

        {/* <div className="glass-panel rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-mono text-xs uppercase tracking-wider text-emerald-400">
              {matches.length.toLocaleString()} MATCHES • {roundLogs.length.toLocaleString()} ROUNDS • {completedTournamentsCount}/{TOURNAMENT_PAUSE_CAP} TOURNAMENTS
            </span>
            {pausedAtCap && (
              <span className="px-2.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 font-mono text-[11px] text-amber-300">
                PAUSED AT 100 TOURNAMENTS — RECORD OBSERVATIONS
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {pausedAtCap && (
              <button
                type="button"
                onClick={handleResumeAfterObservations}
                className="px-3.5 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/50 text-cyan-300 font-mono text-xs font-semibold transition cursor-pointer"
              >
                RESUME GAMES →
              </button>
            )}

            <button
              type="button"
              onClick={() => setContinuousRun((v) => !v)}
              className={`px-3.5 py-2 rounded-lg font-mono text-xs font-semibold border transition ${
                continuousRun
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-300'
              }`}
            >
              {continuousRun ? 'CONTINUOUS LOOP: ON' : 'CONTINUOUS LOOP: PAUSED'}
            </button>

            <button
              type="button"
              onClick={() => startFreshTournament(standings.map((s) => s.algoId))}
              className="px-3.5 py-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 font-mono text-xs font-semibold transition"
            >
              NEW TOURNAMENT
            </button>

            <button
              type="button"
              onClick={() => handleRunBatch(25)}
              className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-mono text-xs font-semibold transition"
            >
              + RUN 25 MATCHES
            </button>

            <button
              type="button"
              onClick={handleClearLogs}
              className="px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-rose-950/40 border border-zinc-800 hover:border-rose-500/40 text-zinc-400 hover:text-rose-300 font-mono text-xs transition"
            >
              RESET STATS
            </button>
          </div>
        </div> */}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 min-w-0">
            <CompetitionTree
              bracket={bracket}
              activeMatchId={activeBracketMatchId}
              onSelectMatch={handleSelectBracketMatch}
            />
          </div>

          <div className="lg:col-span-4 min-w-0">
            <GameBoard
              playerXId={algoAId}
              playerOId={algoBId}
              matchLabel={matchLabel}
              bracketMatchId={activeBracketMatchId}
              algoMatchCounts={algoMatchCounts}
              onChangePlayers={(xId, oId) => {
                startSlotMatch({
                  id: 'EXH-1',
                  label: 'Exhibition Duel',
                  p1: xId,
                  p2: oId,
                  tier: 'QF',
                  index: 0,
                });
              }}
              onMatchFinished={(res) => advanceTournamentOnMatchComplete(res.winnerId)}
              onRequestNextMatch={() => startFreshTournament(standings.map((s) => s.algoId))}
            />
          </div>
        </div>

        <div className="pt-[20vh]">
          <Podium
            standings={standings.map((standing): AlgorithmStanding => ({
              ...standing,
              mostWonAgainst: standing.mostWonAgainst
                ? { algo: findAlgorithm(standing.mostWonAgainst), count: standing.vsWins[standing.mostWonAgainst] || 0 }
                : null,
              mostLostAgainst: standing.mostLostAgainst
                ? { algo: findAlgorithm(standing.mostLostAgainst), count: standing.vsLosses[standing.mostLostAgainst] || 0 }
                : null,
            }))}
          />
        </div>

        <div className="pt-[20vh]">
          <RankTable
            standings={standings}
            matches={matches}
            onSelectAlgorithm={(id: string) => handleSelectForDuel(id)}
          />
        </div>

        <div className="pt-[5vh]">
          <ParadigmComparison standings={standings} />
        </div>

        <div className="pt-[5vh]">
          <Battlefield />
        </div>
      </main>
    </div>
  );
}

export default App;
