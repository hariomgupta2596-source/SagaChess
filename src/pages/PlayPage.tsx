import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  Box,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Flag,
  FlipVertical2,
  Handshake,
  History,
  Lightbulb,
  Loader2,
  MessageSquare,
  Pause,
  Play,
  Plus,
  Send,
  Sparkles,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { Board2D } from '../components/Board2D';
import { Board3D } from '../components/Board3D';
import { EvalBar } from '../components/EvalBar';
import { EvalSparkline } from '../components/EvalChart';
import { GameOverModal } from '../components/GameOverModal';
import { Layout } from '../components/Layout';
import { useApp } from '../context/AppContext';
import { formatScore } from '../engine/chessEngine';
import { generateCoachResponse } from '../engine/coachAnalyzer';
import { detectOpening } from '../engine/openings';
import { getDisplayStreak } from '../engine/streak';
import { soundEngine } from '../engine/soundEngine';
import { triggerHaptic } from '../mobile/nativeBridge';
import {
  BOT_CONFIGS,
  BoardArrow,
  BotStrength,
  GameReviewResult,
  MoveQuality,
  PIECE_VALUES,
  PieceColor,
  PieceType,
  UNICODE_PIECES,
} from '../engine/types';
import { useChessWorker } from '../hooks/useChessWorker';

type SidebarTab = 'game' | 'history' | 'coach';

interface ChatMessage {
  id: string;
  role: 'user' | 'coach';
  headline?: string;
  text: string;
  bullets?: string[];
  arrow?: { from: string; to: string };
}

const QUALITY_META: Record<MoveQuality, { label: string; color: string; bg: string }> = {
  book: { label: 'BOOK', color: '#D6B97D', bg: 'rgba(214,185,125,0.16)' },
  brilliant: { label: 'BRILLIANT', color: '#2DD4BF', bg: 'rgba(45,212,191,0.18)' },
  best: { label: 'BEST', color: '#81B64C', bg: 'rgba(129,182,76,0.20)' },
  excellent: { label: 'EXCELLENT', color: '#9BD15E', bg: 'rgba(155,209,94,0.16)' },
  good: { label: 'GOOD', color: '#A3A19C', bg: 'rgba(163,161,156,0.16)' },
  inaccuracy: { label: 'INACCURACY', color: '#FACC15', bg: 'rgba(250,204,21,0.18)' },
  mistake: { label: 'MISTAKE', color: '#FB923C', bg: 'rgba(251,146,60,0.20)' },
  blunder: { label: 'BLUNDER', color: '#F87171', bg: 'rgba(248,113,113,0.22)' },
};

function formatClock(secs: number): string {
  const s = Math.max(0, Math.floor(secs));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

function computeCaptured(chess: Chess): {
  capturedByW: PieceType[];
  capturedByB: PieceType[];
  advW: number;
} {
  const startCounts: Record<PieceType, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };
  const wCounts: Record<PieceType, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
  const bCounts: Record<PieceType, number> = { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 };
  for (const row of chess.board()) {
    for (const p of row) {
      if (!p) continue;
      if (p.color === 'w') wCounts[p.type]++;
      else bCounts[p.type]++;
    }
  }
  const order: PieceType[] = ['q', 'r', 'b', 'n', 'p'];
  const capturedByW: PieceType[] = [];
  const capturedByB: PieceType[] = [];
  let wMat = 0;
  let bMat = 0;
  for (const t of order) {
    for (let i = 0; i < Math.max(0, startCounts[t] - bCounts[t]); i++) capturedByW.push(t);
    for (let i = 0; i < Math.max(0, startCounts[t] - wCounts[t]); i++) capturedByB.push(t);
    wMat += wCounts[t] * PIECE_VALUES[t];
    bMat += bCounts[t] * PIECE_VALUES[t];
  }
  return { capturedByW, capturedByB, advW: wMat - bMat };
}

function renderBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={idx} className="rounded bg-black/35 px-1 py-0.5 font-mono text-[11px] text-accent">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={idx} className="italic text-ink/90">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const PlayPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    openAuthModal,
    settings,
    updateSettings,
    profile,
    history,
    saveGameResult,
    activeConfig,
    setActiveConfig,
    reviewGameTarget,
    setReviewGameTarget,
  } = useApp();
  const { requestBotMove, analyzePosition, runGameReview } = useChessWorker();

  const gameRef = useRef<Chess>(new Chess());
  const [fen, setFen] = useState(() => gameRef.current.fen());
  const [sanMoves, setSanMoves] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [orientation, setOrientation] = useState<'white' | 'black'>(
    activeConfig.playerColor === 'b' ? 'black' : 'white'
  );
  const [view3D, setView3D] = useState(false);

  const [tab, setTab] = useState<SidebarTab>('game');
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const botStrength: BotStrength = activeConfig.botStrength;
  const [botThinking, setBotThinking] = useState(false);
  const [evalCp, setEvalCp] = useState(15);
  const [mateIn, setMateIn] = useState<number | null>(null);
  const [hintArrow, setHintArrow] = useState<BoardArrow | null>(null);
  const [coachArrow, setCoachArrow] = useState<BoardArrow | null>(null);
  const [hintLoading, setHintLoading] = useState(false);
  const [copiedPgn, setCopiedPgn] = useState(false);

  // Clocks
  const [whiteTime, setWhiteTime] = useState(activeConfig.initialSeconds);
  const [blackTime, setBlackTime] = useState(activeConfig.initialSeconds);
  const [gameOverState, setGameOverState] = useState<{
    result: 'win' | 'loss' | 'draw';
    reason: string;
    winner?: PieceColor | 'draw';
  } | null>(null);
  const [showGameOverModal, setShowGameOverModal] = useState(false);
  const [lastRatingDelta, setLastRatingDelta] = useState<number | null>(null);
  const savedResultRef = useRef(false);

  // Review & Replay mode
  const [reviewMode, setReviewMode] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewProgress, setReviewProgress] = useState(0);
  const [reviewResult, setReviewResult] = useState<GameReviewResult | null>(null);
  const [reviewPly, setReviewPly] = useState(0);
  const [reviewSourceMoves, setReviewSourceMoves] = useState<string[]>([]);
  const [isReplaying, setIsReplaying] = useState(false);

  // Coach chat
  const [chatInput, setChatInput] = useState('');
  const [coachBusy, setCoachBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'coach',
      headline: 'Personal Chess Coach',
      text: 'Ask me about any position — I spot threats, hanging pieces, opening ideas, and your strongest next moves.',
    },
  ]);

  const botCfg = BOT_CONFIGS[botStrength];
  const isTimed = activeConfig.initialSeconds > 0;
  const isBotMode = activeConfig.mode === 'bot';
  const playerColor: PieceColor = activeConfig.playerColor;
  const botColor: PieceColor = playerColor === 'w' ? 'b' : 'w';

  const currentChess = useMemo(() => new Chess(fen), [fen]);
  const opening = useMemo(() => detectOpening(sanMoves), [sanMoves]);
  const captured = useMemo(() => computeCaptured(currentChess), [currentChess]);

  // Helper to record finished game once, announce result, and open GameOverModal
  const finalizeGame = useCallback(
    (result: 'win' | 'loss' | 'draw', reason: string, winner: PieceColor | 'draw') => {
      if (savedResultRef.current) return;
      savedResultRef.current = true;
      setGameOverState({ result, reason, winner });
      setShowGameOverModal(true);
      soundEngine.playGameEnd(result);
      void triggerHaptic(result);

      // Optional local voice announcement (honors soundEnabled setting)
      if (settings.soundEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const spoken =
            result === 'win'
              ? isBotMode
                ? `${reason}. Victory!`
                : `${reason}. ${winner === 'w' ? 'White' : 'Black'} wins!`
              : result === 'draw'
                ? `Game drawn by ${reason}.`
                : `${reason}. Better luck next game.`;
          const utter = new SpeechSynthesisUtterance(spoken);
          utter.rate = 1.02;
          utter.volume = Math.max(0.1, Math.min(1, settings.soundVolume));
          window.speechSynthesis.speak(utter);
        } catch {
          // ignore speech synthesis restrictions
        }
      }

      const moves = gameRef.current.history();
      if (moves.length > 0) {
        const saved = saveGameResult({
          date: new Date().toISOString(),
          mode: activeConfig.mode,
          playerColor,
          opponentName: isBotMode ? `Gambit Bot (${botCfg.name})` : 'Player 2',
          opponentRating: isBotMode ? botCfg.rating : null,
          botStrength: isBotMode ? botStrength : undefined,
          timeControlLabel: activeConfig.timeControlLabel,
          result,
          resultReason: reason,
          movesCount: Math.ceil(moves.length / 2),
          pgn: gameRef.current.pgn(),
          sanMoves: moves,
          openingName: detectOpening(moves).name,
        });
        setLastRatingDelta(isBotMode ? saved.ratingDelta : null);

        // Kick off automatic background review so star rating & accuracy update inside popup
        setReviewSourceMoves(moves);
        setReviewLoading(true);
        setReviewProgress(0);
        void runGameReview(moves, (pct) => setReviewProgress(pct))
          .then((res) => {
            if (res) setReviewResult(res);
          })
          .finally(() => setReviewLoading(false));
      } else {
        setLastRatingDelta(isBotMode ? 0 : null);
      }
    },
    [
      activeConfig,
      botCfg.name,
      botCfg.rating,
      botStrength,
      isBotMode,
      playerColor,
      runGameReview,
      saveGameResult,
      settings.soundEnabled,
      settings.soundVolume,
    ]
  );

  // Sync live eval from worker after moves
  const refreshEval = useCallback(
    async (targetFen: string) => {
      try {
        const res = await analyzePosition(targetFen, { depth: 2, timeLimitMs: 320, multiPv: 1 });
        setEvalCp(res.evalCp);
        setMateIn(res.mateIn);
      } catch {
        // ignore if superseded
      }
    },
    [analyzePosition]
  );

  // Apply move (shared by 2D, 3D, and Bot)
  const applyMove = useCallback(
    (from: string, to: string, promotion?: PieceType, isBotMove = false): boolean => {
      if (reviewMode || gameOverState) return false;
      const chess = gameRef.current;
      if (isBotMode && !isBotMove && chess.turn() !== playerColor) return false;

      let move;
      try {
        move = chess.move({ from, to, promotion: promotion ?? 'q' });
      } catch {
        return false;
      }
      if (!move) return false;

      // Increment clock for mover
      if (isTimed && activeConfig.incrementSeconds > 0 && chess.history().length > 1) {
        if (move.color === 'w') setWhiteTime((t) => t + activeConfig.incrementSeconds);
        else setBlackTime((t) => t + activeConfig.incrementSeconds);
      }

      // Sound & haptic feedback
      if (chess.isCheckmate()) {
        // end chime handled in finalizeGame
      } else if (chess.isCheck()) {
        soundEngine.playCheck();
        void triggerHaptic('check');
      } else if (move.flags.includes('k') || move.flags.includes('q')) {
        soundEngine.playCastle();
        void triggerHaptic('move');
      } else if (move.captured) {
        soundEngine.playCapture();
        void triggerHaptic('capture');
      } else {
        soundEngine.playMove();
        void triggerHaptic('move');
      }

      setHintArrow(null);
      setCoachArrow(null);
      setFen(chess.fen());
      setSanMoves(chess.history());
      setLastMove({ from: move.from, to: move.to });

      if (chess.isCheckmate()) {
        const winner: PieceColor = move.color;
        const result = isBotMode ? (winner === playerColor ? 'win' : 'loss') : 'win';
        finalizeGame(result, 'Checkmate', winner);
        return true;
      }
      if (chess.isDraw()) {
        const reason = chess.isStalemate()
          ? 'Stalemate'
          : chess.isThreefoldRepetition()
            ? 'Threefold repetition'
            : chess.isInsufficientMaterial()
              ? 'Insufficient material'
              : '50-move draw';
        finalizeGame('draw', reason, 'draw');
        return true;
      }

      void refreshEval(chess.fen());
      return true;
    },
    [activeConfig.incrementSeconds, finalizeGame, gameOverState, isBotMode, isTimed, playerColor, refreshEval, reviewMode]
  );

  // Trigger bot move when it's bot's turn
  useEffect(() => {
    if (!isBotMode || reviewMode || gameOverState) return;
    const chess = gameRef.current;
    if (chess.turn() !== botColor || chess.isGameOver()) return;

    let cancelled = false;
    setBotThinking(true);
    const delay = setTimeout(async () => {
      try {
        const bm = await requestBotMove(chess.fen(), chess.history(), botStrength);
        if (cancelled) return;
        if (bm) {
          applyMove(bm.from, bm.to, bm.promotion as PieceType | undefined, true);
        }
      } finally {
        if (!cancelled) setBotThinking(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(delay);
    };
  }, [fen, isBotMode, botColor, botStrength, gameOverState, reviewMode, requestBotMove, applyMove]);

  // Countdown clock
  useEffect(() => {
    if (!isTimed || reviewMode || gameOverState || sanMoves.length === 0) return;
    const timer = window.setInterval(() => {
      const turn = gameRef.current.turn();
      if (turn === 'w') {
        setWhiteTime((t) => Math.max(0, t - 1));
      } else {
        setBlackTime((t) => Math.max(0, t - 1));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [isTimed, reviewMode, gameOverState, sanMoves.length]);

  useEffect(() => {
    if (!isTimed || reviewMode || gameOverState || sanMoves.length === 0) return;
    if (whiteTime === 10 || blackTime === 10) {
      soundEngine.playLowTime();
    }
    if (whiteTime <= 0) {
      const res = isBotMode ? (playerColor === 'w' ? 'loss' : 'win') : 'win';
      finalizeGame(res, 'Time out', 'b');
    } else if (blackTime <= 0) {
      const res = isBotMode ? (playerColor === 'b' ? 'loss' : 'win') : 'win';
      finalizeGame(res, 'Time out', 'w');
    }
  }, [whiteTime, blackTime, isTimed, reviewMode, gameOverState, sanMoves.length, isBotMode, playerColor, finalizeGame]);

  // Start a new game in place
  const handleNewGame = useCallback(() => {
    gameRef.current = new Chess();
    savedResultRef.current = false;
    setFen(gameRef.current.fen());
    setSanMoves([]);
    setLastMove(null);
    setEvalCp(15);
    setMateIn(null);
    setHintArrow(null);
    setCoachArrow(null);
    setGameOverState(null);
    setShowGameOverModal(false);
    setLastRatingDelta(null);
    setIsReplaying(false);
    setBotThinking(false);
    setReviewMode(false);
    setReviewResult(null);
    setReviewGameTarget(null);
    setWhiteTime(activeConfig.initialSeconds);
    setBlackTime(activeConfig.initialSeconds);
    setOrientation(playerColor === 'b' ? 'black' : 'white');
  }, [activeConfig.initialSeconds, playerColor, setReviewGameTarget]);

  const handleSwapSidesRematch = useCallback(() => {
    const nextColor: PieceColor = playerColor === 'w' ? 'b' : 'w';
    setActiveConfig({ ...activeConfig, playerColor: nextColor });
    gameRef.current = new Chess();
    savedResultRef.current = false;
    setFen(gameRef.current.fen());
    setSanMoves([]);
    setLastMove(null);
    setEvalCp(15);
    setMateIn(null);
    setHintArrow(null);
    setCoachArrow(null);
    setGameOverState(null);
    setShowGameOverModal(false);
    setLastRatingDelta(null);
    setIsReplaying(false);
    setBotThinking(false);
    setReviewMode(false);
    setReviewResult(null);
    setReviewGameTarget(null);
    setWhiteTime(activeConfig.initialSeconds);
    setBlackTime(activeConfig.initialSeconds);
    setOrientation(nextColor === 'b' ? 'black' : 'white');
  }, [activeConfig, playerColor, setActiveConfig, setReviewGameTarget]);

  const handleUndo = () => {
    if (reviewMode || botThinking) return;
    const chess = gameRef.current;
    if (chess.history().length === 0) return;
    if (isBotMode) {
      // Undo bot reply + player move when appropriate
      if (chess.turn() === playerColor && chess.history().length >= 2) {
        chess.undo();
        chess.undo();
      } else {
        chess.undo();
      }
    } else {
      chess.undo();
    }
    savedResultRef.current = false;
    setGameOverState(null);
    setHintArrow(null);
    setCoachArrow(null);
    setFen(chess.fen());
    setSanMoves(chess.history());
    const hist = chess.history({ verbose: true });
    const prev = hist[hist.length - 1];
    setLastMove(prev ? { from: prev.from, to: prev.to } : null);
    void refreshEval(chess.fen());
  };

  const handleHint = async () => {
    if (reviewMode || gameOverState || hintLoading) return;
    setHintLoading(true);
    try {
      const res = await analyzePosition(gameRef.current.fen(), { depth: 3, timeLimitMs: 700, multiPv: 1 });
      const top = res.candidates[0];
      if (top) {
        setHintArrow({ from: top.from, to: top.to, color: 'rgba(129, 182, 76, 0.92)' });
        setEvalCp(res.evalCp);
        setMateIn(res.mateIn);
      }
    } finally {
      setHintLoading(false);
    }
  };

  const handleCopyPgn = async () => {
    try {
      await navigator.clipboard.writeText(gameRef.current.pgn());
      setCopiedPgn(true);
      window.setTimeout(() => setCopiedPgn(false), 1600);
    } catch {
      // ignore clipboard denial
    }
  };

  const startReview = useCallback(
    async (movesToReview: string[], jumpToPly = movesToReview.length) => {
      if (movesToReview.length === 0) return;
      setTab('game');
      setReviewMode(true);
      setReviewSourceMoves(movesToReview);
      setReviewPly(Math.max(1, Math.min(movesToReview.length, jumpToPly)));
      setHintArrow(null);
      setCoachArrow(null);

      // Build immediate preview FEN at jumpToPly
      const temp = new Chess();
      for (let i = 0; i < Math.min(jumpToPly, movesToReview.length); i++) {
        temp.move(movesToReview[i]);
      }
      setFen(temp.fen());
      const vh = temp.history({ verbose: true });
      const lm = vh[vh.length - 1];
      setLastMove(lm ? { from: lm.from, to: lm.to } : null);

      setReviewLoading(true);
      setReviewProgress(0);
      try {
        const res = await runGameReview(movesToReview, (pct) => setReviewProgress(pct));
        if (res) {
          setReviewResult(res);
          const idx = Math.max(0, Math.min(res.moves.length - 1, jumpToPly - 1));
          const am = res.moves[idx];
          if (am) {
            setEvalCp(am.evalAfter);
            setMateIn(am.mateAfter ?? null);
          }
        }
      } finally {
        setReviewLoading(false);
      }
    },
    [runGameReview]
  );

  // Auto-open review when arriving from History/Profile "Review" button
  useEffect(() => {
    if (reviewGameTarget && reviewGameTarget.sanMoves.length > 0) {
      setSanMoves(reviewGameTarget.sanMoves);
      void startReview(reviewGameTarget.sanMoves, 1);
      setReviewGameTarget(null);
    }
  }, [reviewGameTarget, startReview, setReviewGameTarget]);

  const jumpReviewPly = (targetPly: number) => {
    const clamped = Math.max(0, Math.min(reviewSourceMoves.length, targetPly));
    setReviewPly(clamped);
    const temp = new Chess();
    for (let i = 0; i < clamped; i++) {
      temp.move(reviewSourceMoves[i]);
    }
    setFen(temp.fen());
    const vh = temp.history({ verbose: true });
    const lm = vh[vh.length - 1];
    setLastMove(lm ? { from: lm.from, to: lm.to } : null);

    if (reviewResult && clamped > 0) {
      const am = reviewResult.moves[clamped - 1];
      if (am) {
        setEvalCp(am.evalAfter);
        setMateIn(am.mateAfter ?? null);
      }
    } else {
      setEvalCp(15);
      setMateIn(null);
    }
  };

  const exitReview = () => {
    setIsReplaying(false);
    setReviewMode(false);
    setFen(gameRef.current.fen());
    const vh = gameRef.current.history({ verbose: true });
    const lm = vh[vh.length - 1];
    setLastMove(lm ? { from: lm.from, to: lm.to } : null);
    void refreshEval(gameRef.current.fen());
  };

  // Watch animated replay of the finished game from move 1
  const handleWatchReplay = useCallback(() => {
    const src = sanMoves.length > 0 ? sanMoves : reviewSourceMoves;
    if (src.length === 0) return;
    setShowGameOverModal(false);
    setTab('game');
    setReviewMode(true);
    setReviewSourceMoves(src);
    setHintArrow(null);
    setCoachArrow(null);
    const start = new Chess();
    setFen(start.fen());
    setLastMove(null);
    setReviewPly(0);
    setIsReplaying(true);
  }, [reviewSourceMoves, sanMoves]);

  // Auto-advance timer when Replay is playing
  useEffect(() => {
    if (!isReplaying || !reviewMode) return;
    if (reviewPly >= reviewSourceMoves.length) {
      setIsReplaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      const nextPly = reviewPly + 1;
      const temp = new Chess();
      for (let i = 0; i < nextPly; i++) {
        temp.move(reviewSourceMoves[i]);
      }
      setReviewPly(nextPly);
      setFen(temp.fen());
      const vh = temp.history({ verbose: true });
      const lm = vh[vh.length - 1];
      setLastMove(lm ? { from: lm.from, to: lm.to } : null);
      if (temp.isCheck()) soundEngine.playCheck();
      else if (lm?.captured) soundEngine.playCapture();
      else if (lm?.flags.includes('k') || lm?.flags.includes('q')) soundEngine.playCastle();
      else soundEngine.playMove();
      if (reviewResult && reviewResult.moves[nextPly - 1]) {
        const am = reviewResult.moves[nextPly - 1];
        setEvalCp(am.evalAfter);
        setMateIn(am.mateAfter ?? null);
      }
    }, 680);
    return () => clearTimeout(timer);
  }, [isReplaying, reviewMode, reviewPly, reviewSourceMoves, reviewResult]);

  // Coach send
  const askCoach = async (prompt: string) => {
    const clean = prompt.trim();
    if (!clean || coachBusy) return;
    setChatInput('');
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: clean,
    };
    setMessages((prev) => [...prev, userMsg]);
    setCoachBusy(true);
    try {
      const activeFen = reviewMode ? fen : gameRef.current.fen();
      const activeSans = reviewMode ? reviewSourceMoves.slice(0, reviewPly) : gameRef.current.history();
      const analysis = await analyzePosition(activeFen, { depth: 3, timeLimitMs: 750, multiPv: 3 });
      setEvalCp(analysis.evalCp);
      setMateIn(analysis.mateIn);
      const insight = generateCoachResponse(
        clean,
        activeFen,
        activeSans,
        analysis.evalCp,
        analysis.candidates,
        analysis.mateIn
      );
      if (insight.suggestedArrow) {
        setCoachArrow({ ...insight.suggestedArrow, color: 'rgba(96, 165, 250, 0.9)' });
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `c_${Date.now()}`,
          role: 'coach',
          headline: insight.headline,
          text: insight.body,
          bullets: insight.bullets,
          arrow: insight.suggestedArrow,
        },
      ]);
    } finally {
      setCoachBusy(false);
    }
  };

  // Active review move details
  const activeReviewMove =
    reviewMode && reviewResult && reviewPly > 0 ? reviewResult.moves[reviewPly - 1] : null;

  // Arrows overlay
  const activeArrows: BoardArrow[] = useMemo(() => {
    if (reviewMode && activeReviewMove && activeReviewMove.bestFrom !== activeReviewMove.bestTo) {
      return [
        {
          from: activeReviewMove.bestFrom,
          to: activeReviewMove.bestTo,
          color: 'rgba(129, 182, 76, 0.9)',
        },
      ];
    }
    const arr: BoardArrow[] = [];
    if (hintArrow) arr.push(hintArrow);
    if (coachArrow) arr.push(coachArrow);
    return arr;
  }, [reviewMode, activeReviewMove, hintArrow, coachArrow]);

  // Pair up moves for 2-column algebraic display
  const moveRows = useMemo(() => {
    const src = reviewMode ? reviewSourceMoves : sanMoves;
    const rows: { num: number; w: string; b?: string; wPly: number; bPly?: number }[] = [];
    for (let i = 0; i < src.length; i += 2) {
      rows.push({
        num: i / 2 + 1,
        w: src[i],
        b: src[i + 1],
        wPly: i + 1,
        bPly: src[i + 1] ? i + 2 : undefined,
      });
    }
    return rows;
  }, [reviewMode, reviewSourceMoves, sanMoves]);

  // Player cards orientation
  const flipped = orientation === 'black';
  const topIsWhite = flipped;
  const topPlayer = {
    name: isBotMode
      ? topIsWhite === (playerColor === 'w')
        ? profile.name
        : 'Gambit Bot'
      : topIsWhite
        ? 'Player 1'
        : 'Player 2',
    rating: isBotMode
      ? topIsWhite === (playerColor === 'w')
        ? profile.rating
        : botCfg.rating
      : null,
    sub: isBotMode
      ? topIsWhite === (playerColor === 'w')
        ? topIsWhite
          ? 'White'
          : 'Black'
        : `${botCfg.name} · ${topIsWhite ? 'White' : 'Black'}`
      : topIsWhite
        ? 'White'
        : 'Black',
    time: topIsWhite ? whiteTime : blackTime,
    captured: topIsWhite ? captured.capturedByW : captured.capturedByB,
    adv: topIsWhite ? (captured.advW > 0 ? captured.advW : 0) : captured.advW < 0 ? -captured.advW : 0,
    active: currentChess.turn() === (topIsWhite ? 'w' : 'b') && !gameOverState && !reviewMode,
    capColor: topIsWhite ? 'b' : 'w',
  };

  const botPlayer = {
    name: isBotMode
      ? !topIsWhite === (playerColor === 'w')
        ? profile.name
        : 'Gambit Bot'
      : !topIsWhite
        ? 'Player 1'
        : 'Player 2',
    rating: isBotMode
      ? !topIsWhite === (playerColor === 'w')
        ? profile.rating
        : botCfg.rating
      : null,
    sub: isBotMode
      ? !topIsWhite === (playerColor === 'w')
        ? !topIsWhite
          ? 'White'
          : 'Black'
        : `${botCfg.name} · ${!topIsWhite ? 'White' : 'Black'}`
      : !topIsWhite
        ? 'White'
        : 'Black',
    time: !topIsWhite ? whiteTime : blackTime,
    captured: !topIsWhite ? captured.capturedByW : captured.capturedByB,
    adv: !topIsWhite ? (captured.advW > 0 ? captured.advW : 0) : captured.advW < 0 ? -captured.advW : 0,
    active: currentChess.turn() === (!topIsWhite ? 'w' : 'b') && !gameOverState && !reviewMode,
    capColor: !topIsWhite ? 'b' : 'w',
  };

  const badge = isBotMode ? 'VS BOT' : 'PASS & PLAY';

  return (
    <Layout
      badge={badge}
      backTo="/new-game"
      backLabel="Back to game setup"
      hideAppNav
      rightSlot={
        <div className="flex items-center gap-2">
          <span className="hidden font-mono text-xs text-ink-muted sm:inline">
            Full rules · {activeConfig.timeControlLabel}
          </span>
          <button
            type="button"
            onClick={() => setView3D((v) => !v)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition ${
              view3D
                ? 'border-accent/60 bg-accent/15 text-accent'
                : 'border-white/10 bg-white/[0.04] text-ink hover:border-white/25'
            }`}
            title="Toggle 3D / 2D board"
          >
            <Box className="h-3.5 w-3.5" />
            {view3D ? '3D' : '2D'}
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-ink-muted transition hover:text-ink"
            aria-label="Toggle sound"
          >
            {settings.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>
      }
    >
      <div className="play-shell">
        {/* Left / Main: Eval Bar + Board + Portrait Player Cards */}
        <div className="play-board-column flex w-full min-w-0 flex-1 flex-col items-center justify-center gap-1.5 lg:gap-2.5">
          {/* Top Player Card (shown in Portrait & Desktop; Landscape renders both in right panel) */}
          <div className="play-portrait-card flex w-full max-w-[590px] items-center justify-between rounded-xl border border-black/35 bg-surface/95 px-2.5 py-1.5 sm:px-3.5 sm:py-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {topPlayer.name === 'Gambit Bot' ? (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/20 font-display text-sm font-bold text-accent sm:h-9 sm:w-9">
                  G
                </div>
              ) : (
                <Avatar
                  name={topPlayer.name}
                  avatarUrl={topPlayer.name === profile.name ? profile.avatarUrl : null}
                  sizeClass="h-8 w-8 sm:h-9 sm:w-9"
                  textClass="text-base sm:text-lg"
                  roundedClass="rounded-lg"
                />
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-semibold text-ink sm:text-sm">{topPlayer.name}</span>
                  {topPlayer.rating !== null && (
                    <span className="rounded bg-black/35 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-muted sm:text-[11px]">
                      {topPlayer.rating}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-ink-muted sm:text-[11px]">
                  <span className="truncate">{topPlayer.sub}</span>
                  {topPlayer.captured.length > 0 && (
                    <span className="flex items-center text-ink/75">
                      {topPlayer.captured.slice(0, 8).map((p, i) => (
                        <span key={i} className="-ml-0.5 text-xs">
                          {UNICODE_PIECES[`${topPlayer.capColor}${p.toUpperCase()}`]}
                        </span>
                      ))}
                      {topPlayer.adv > 0 && (
                        <span className="ml-1 font-mono text-[10px] font-semibold text-ink sm:text-[11px]">
                          +{topPlayer.adv}
                        </span>
                      )}
                    </span>
                  )}
                </div>
              </div>
            </div>
            {isTimed && (
              <div
                className={`rounded-lg px-2.5 py-1 font-mono text-sm font-bold tabular-nums sm:px-3 sm:py-1.5 sm:text-base ${
                  topPlayer.time <= 15 && topPlayer.active
                    ? 'animate-pulse bg-red-500/25 text-red-300'
                    : topPlayer.active
                      ? 'bg-ink text-panel'
                      : 'bg-black/35 text-ink-muted'
                }`}
              >
                {formatClock(topPlayer.time)}
              </div>
            )}
          </div>

          {/* Eval Bar + Board */}
          <div className="play-board-wrap flex items-stretch gap-2">
            {settings.showEvalBar && (
              <EvalBar
                evalCp={evalCp}
                mateIn={mateIn}
                flipped={flipped}
                className="hidden lg:flex"
              />
            )}
            <div className="h-full min-w-0 flex-1">
              {view3D ? (
                <div className="relative aspect-square h-full w-full overflow-hidden rounded-xl border-2 border-black/45 bg-[#23211E] shadow-2xl">
                  <Board3D
                    fen={fen}
                    mode="play"
                    orientation={orientation}
                    themeId={settings.boardTheme}
                    reducedMotion={settings.reducedMotion}
                    lastMove={lastMove}
                    onMove={(from, to, promo) => applyMove(from, to, promo)}
                    className="h-full w-full"
                  />
                </div>
              ) : (
                <Board2D
                  fen={fen}
                  orientation={orientation}
                  themeId={settings.boardTheme}
                  pieceStyle={settings.pieceStyle}
                  showCoordinates={settings.showCoordinates}
                  showLegalMoves={settings.showLegalMoves}
                  interactive={!reviewMode && !gameOverState && !botThinking}
                  lastMove={lastMove}
                  bestMoveTarget={activeReviewMove?.bestTo ?? null}
                  arrows={activeArrows}
                  onMove={(from, to, promo) => applyMove(from, to, promo)}
                  className="h-full w-full"
                />
              )}
            </div>
          </div>

          {/* Bottom Player Card (Portrait & Desktop) */}
          <div className="play-portrait-card flex w-full max-w-[590px] items-center justify-between rounded-xl border border-black/35 bg-surface/95 px-2.5 py-1.5 sm:px-3.5 sm:py-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {botPlayer.name === 'Gambit Bot' ? (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/20 font-display text-sm font-bold text-accent sm:h-9 sm:w-9">
                  G
                </div>
              ) : (
                <Avatar
                  name={botPlayer.name}
                  avatarUrl={botPlayer.name === profile.name ? profile.avatarUrl : null}
                  sizeClass="h-8 w-8 sm:h-9 sm:w-9"
                  textClass="text-base sm:text-lg"
                  roundedClass="rounded-lg"
                />
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-semibold text-ink sm:text-sm">{botPlayer.name}</span>
                  {botPlayer.rating !== null && (
                    <span className="rounded bg-black/35 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-accent sm:text-[11px]">
                      {botPlayer.rating}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-ink-muted sm:text-[11px]">
                  <span className="truncate">{botPlayer.sub}</span>
                  {botPlayer.captured.length > 0 && (
                    <span className="flex items-center text-ink/75">
                      {botPlayer.captured.slice(0, 8).map((p, i) => (
                        <span key={i} className="-ml-0.5 text-xs">
                          {UNICODE_PIECES[`${botPlayer.capColor}${p.toUpperCase()}`]}
                        </span>
                      ))}
                      {botPlayer.adv > 0 && (
                        <span className="ml-1 font-mono text-[10px] font-semibold text-ink sm:text-[11px]">
                          +{botPlayer.adv}
                        </span>
                      )}
                    </span>
                  )}
                </div>
              </div>
            </div>
            {isTimed && (
              <div
                className={`rounded-lg px-2.5 py-1 font-mono text-sm font-bold tabular-nums sm:px-3 sm:py-1.5 sm:text-base ${
                  botPlayer.time <= 15 && botPlayer.active
                    ? 'animate-pulse bg-red-500/25 text-red-300'
                    : botPlayer.active
                      ? 'bg-ink text-panel'
                      : 'bg-black/35 text-ink-muted'
                }`}
              >
                {formatClock(botPlayer.time)}
              </div>
            )}
          </div>

          {/* Mobile Portrait Compact Status & Moves/Coach Drawer Trigger Strip */}
          <div className="play-portrait-strip hidden w-full items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-surface/85 px-2.5 py-1.5 text-[11px]">
            <div className="flex min-w-0 items-center gap-1.5">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  botThinking ? 'animate-pulse bg-yellow-400' : 'bg-accent'
                }`}
              />
              <span className="truncate font-semibold text-ink">
                {reviewMode
                  ? `Review ${reviewPly}/${reviewSourceMoves.length}`
                  : gameOverState
                    ? gameOverState.result === 'win'
                      ? 'Victory!'
                      : gameOverState.result === 'loss'
                        ? 'Defeat'
                        : 'Draw'
                    : botThinking
                      ? 'Thinking…'
                      : currentChess.isCheck()
                        ? 'Check!'
                        : isBotMode
                          ? currentChess.turn() === playerColor
                            ? 'Your turn'
                            : "Bot's turn"
                          : `${currentChess.turn() === 'w' ? 'White' : 'Black'}'s turn`}
              </span>
              <span className="shrink-0 font-mono text-[10px] text-ink-muted">
                {formatScore(evalCp, mateIn)}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setTab('game');
                  setMobileSheetOpen(true);
                }}
                className="rounded-lg border border-white/10 bg-canvas/80 px-2 py-1 text-[10.5px] font-semibold text-ink hover:border-accent/40"
              >
                Moves {sanMoves.length > 0 ? `(${sanMoves.length})` : ''}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('coach');
                  setMobileSheetOpen(true);
                }}
                className="rounded-lg border border-accent/35 bg-accent/12 px-2 py-1 text-[10.5px] font-semibold text-accent hover:bg-accent/20"
              >
                Coach
              </button>
              {gameOverState && (
                <button
                  type="button"
                  onClick={() => setShowGameOverModal(true)}
                  className="rounded-lg bg-accent px-2 py-1 text-[10.5px] font-semibold text-accent-ink"
                >
                  Result
                </button>
              )}
            </div>
          </div>

          <p className="hidden text-center text-[11px] text-ink-muted lg:block">
            {view3D
              ? 'Drag to orbit 3D camera · Tap piece then square to move'
              : 'Click or drag to move · castling, en passant and promotion supported'}
          </p>
        </div>

        {/* Mobile Landscape / Horizontal Side Panel (shown ONLY in landscape short viewports) */}
        <div className="play-landscape-panel hidden min-w-0 flex-col justify-between gap-2 overflow-hidden rounded-2xl border border-black/40 bg-surface/95 p-2.5 shadow-xl">
          {/* Compact Opponent + Player row */}
          <div className="space-y-1.5">
            {([topPlayer, botPlayer] as const).map((pl, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#1a1815] px-2.5 py-1.5"
              >
                <div className="flex min-w-0 items-center gap-2">
                  {pl.name === 'Gambit Bot' ? (
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-accent/20 font-display text-xs font-bold text-accent">
                      G
                    </div>
                  ) : (
                    <Avatar
                      name={pl.name}
                      avatarUrl={pl.name === profile.name ? profile.avatarUrl : null}
                      sizeClass="h-6 w-6"
                      textClass="text-xs"
                      roundedClass="rounded-md"
                    />
                  )}
                  <span className="truncate text-xs font-semibold text-ink">{pl.name}</span>
                  {pl.rating !== null && (
                    <span className="font-mono text-[10px] text-accent">{pl.rating}</span>
                  )}
                </div>
                {isTimed ? (
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-xs font-bold tabular-nums ${
                      pl.active ? 'bg-ink text-panel' : 'bg-black/35 text-ink-muted'
                    }`}
                  >
                    {formatClock(pl.time)}
                  </span>
                ) : (
                  <span className="text-[10px] text-ink-muted">{pl.sub}</span>
                )}
              </div>
            ))}
          </div>

          {/* Middle status + compact scrollable move list / drawer triggers */}
          <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-hidden rounded-xl border border-white/[0.06] bg-[#1a1815]/85 p-2">
            <div className="flex items-center justify-between gap-1 text-[10.5px]">
              <span className="truncate font-semibold text-ink">
                {botThinking
                  ? 'Thinking…'
                  : currentChess.isCheck()
                    ? 'Check!'
                    : gameOverState
                      ? gameOverState.reason
                      : `${currentChess.turn() === 'w' ? 'White' : 'Black'} to move`}
              </span>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setTab('game');
                    setMobileSheetOpen(true);
                  }}
                  className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted hover:text-ink"
                >
                  Review
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('coach');
                    setMobileSheetOpen(true);
                  }}
                  className="rounded border border-accent/35 bg-accent/10 px-1.5 py-0.5 text-[10px] font-semibold text-accent"
                >
                  Coach
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto font-mono text-[10.5px] leading-relaxed text-ink-muted">
              {moveRows.length === 0 ? (
                <p className="py-2 text-center text-[10.5px]">Tap a piece to start.</p>
              ) : (
                <div className="flex flex-wrap gap-x-2 gap-y-0.5">
                  {moveRows.map((row) => (
                    <span key={row.num} className="whitespace-nowrap">
                      <span className="text-ink-muted/60">{row.num}.</span>{' '}
                      <span className="text-ink">{row.w}</span>
                      {row.b ? ` ${row.b}` : ''}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 6-button action grid pinned to bottom of landscape side panel */}
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={handleNewGame}
              className="flex h-8 items-center justify-center gap-1 rounded-lg bg-accent text-[10.5px] font-semibold text-accent-ink"
            >
              <Plus className="h-3.5 w-3.5" /> New
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={sanMoves.length === 0 || reviewMode || botThinking}
              className="flex h-8 items-center justify-center gap-1 rounded-lg border border-white/10 bg-canvas text-[10.5px] font-medium text-ink disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" /> Undo
            </button>
            <button
              type="button"
              onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
              className="flex h-8 items-center justify-center gap-1 rounded-lg border border-white/10 bg-canvas text-[10.5px] font-medium text-ink"
            >
              <FlipVertical2 className="h-3.5 w-3.5" /> Flip
            </button>
            <button
              type="button"
              onClick={() => void handleHint()}
              disabled={reviewMode || Boolean(gameOverState) || hintLoading}
              className="flex h-8 items-center justify-center gap-1 rounded-lg border border-white/10 bg-canvas text-[10.5px] font-medium text-ink-muted disabled:opacity-40"
            >
              <Lightbulb className="h-3.5 w-3.5" /> {hintLoading ? '…' : 'Hint'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (sanMoves.length >= 2 && !gameOverState) {
                  finalizeGame('draw', 'Draw agreed', 'draw');
                }
              }}
              disabled={sanMoves.length < 2 || Boolean(gameOverState) || reviewMode}
              className="flex h-8 items-center justify-center gap-1 rounded-lg border border-white/10 bg-canvas text-[10.5px] font-medium text-ink-muted disabled:opacity-40"
            >
              <Handshake className="h-3.5 w-3.5" /> Draw
            </button>
            <button
              type="button"
              onClick={() => {
                if (!gameOverState && sanMoves.length > 0) {
                  finalizeGame('loss', 'Resigned', currentChess.turn() === 'w' ? 'b' : 'w');
                }
              }}
              disabled={sanMoves.length === 0 || Boolean(gameOverState) || reviewMode}
              className="flex h-8 items-center justify-center gap-1 rounded-lg border border-white/10 bg-canvas text-[10.5px] font-medium text-ink-muted hover:text-red-300 disabled:opacity-40"
            >
              <Flag className="h-3.5 w-3.5" /> Resign
            </button>
          </div>
        </div>

        {/* Desktop Sidebar (and Slide-up Sheet overlay on mobile when mobileSheetOpen=true) */}
        {mobileSheetOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileSheetOpen(false)}
          />
        )}
        <aside
          className={`${
            mobileSheetOpen
              ? 'fixed inset-x-0 bottom-0 z-50 flex max-h-[78svh] rounded-b-none rounded-t-3xl'
              : 'play-desktop-sidebar'
          } w-full min-w-0 max-w-full shrink-0 flex-col overflow-hidden rounded-2xl border border-black/40 bg-surface/98 shadow-2xl lg:relative lg:z-auto lg:h-[690px] lg:max-h-none lg:w-[375px] lg:rounded-2xl lg:bg-surface/95`}
        >
          {/* Tabs + Rating + Mobile Sheet Close */}
          <div className="flex items-center justify-between border-b border-black/35 px-2 pt-2">
            <div className="flex gap-1">
              {([
                { id: 'game', label: 'Game', icon: Sparkles },
                { id: 'history', label: 'History', icon: History },
                { id: 'coach', label: 'Coach', icon: MessageSquare },
              ] as const).map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition ${
                      active
                        ? 'border-accent text-ink'
                        : 'border-transparent text-ink-muted hover:text-ink'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>
            <div className="mb-1.5 mr-2 flex items-center gap-1.5">
              <span className="rounded bg-black/35 px-2 py-0.5 font-mono text-[11px] font-bold text-accent">
                {profile.rating}
              </span>
              {mobileSheetOpen && (
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(false)}
                  aria-label="Close panel"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-ink hover:bg-white/20 lg:hidden"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* GAME TAB */}
          {tab === 'game' && (
            <div className="flex flex-1 flex-col overflow-hidden p-4">
              {/* Status Banner */}
              <div className="mb-3 rounded-xl border border-white/5 bg-canvas/70 px-3.5 py-2.5">
                {reviewMode ? (
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-accent">Reviewing this game</p>
                      <p className="text-[11px] text-ink-muted">
                        Move {reviewPly} of {reviewSourceMoves.length}
                        {reviewResult
                          ? ` · W ${reviewResult.whiteAccuracy}% / B ${reviewResult.blackAccuracy}%`
                          : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={exitReview}
                      className="rounded-lg border border-white/15 px-2.5 py-1 text-[11px] font-semibold text-ink hover:bg-white/5"
                    >
                      Exit
                    </button>
                  </div>
                ) : gameOverState ? (
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-ink">
                        {gameOverState.result === 'win'
                          ? 'Victory!'
                          : gameOverState.result === 'loss'
                            ? 'Defeat'
                            : 'Draw'}
                      </p>
                      <p className="text-xs text-ink-muted">{gameOverState.reason}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowGameOverModal(true)}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-accent/50 hover:text-accent"
                      >
                        <Trophy className="h-3 w-3" /> Result
                      </button>
                      {sanMoves.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowGameOverModal(false);
                            if (reviewResult) {
                              setReviewMode(true);
                              setReviewSourceMoves(sanMoves);
                              jumpReviewPly(1);
                            } else {
                              void startReview(sanMoves, 1);
                            }
                          }}
                          className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-ink hover:bg-accent-hover"
                        >
                          Review
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            botThinking ? 'animate-pulse bg-yellow-400' : 'bg-accent'
                          }`}
                        />
                        {botThinking
                          ? 'Bot thinking...'
                          : currentChess.isCheck()
                            ? 'Check!'
                            : isBotMode
                              ? currentChess.turn() === playerColor
                                ? 'Your move'
                                : "Bot's turn"
                              : `${currentChess.turn() === 'w' ? 'White' : 'Black'} to move`}
                      </p>
                      <p className="text-[11px] text-ink-muted">{opening.name}</p>
                    </div>
                    <span className="font-mono text-xs font-bold text-ink-muted">
                      {formatScore(evalCp, mateIn)}
                    </span>
                  </div>
                )}
              </div>

              {/* Game Review Panel */}
              {reviewMode && (
                <div className="mb-3 space-y-2.5 rounded-xl border border-accent/25 bg-[#1E1C19] p-3">
                  {reviewLoading ? (
                    <div className="flex flex-col items-center gap-2 py-4 text-xs text-ink-muted">
                      <Loader2 className="h-5 w-5 animate-spin text-accent" />
                      <span>Analyzing your game… {reviewProgress}%</span>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full bg-accent transition-all duration-150"
                          style={{ width: `${reviewProgress}%` }}
                        />
                      </div>
                    </div>
                  ) : reviewResult ? (
                    <>
                      <EvalSparkline
                        moves={reviewResult.moves}
                        activePly={reviewPly}
                        onSelectPly={jumpReviewPly}
                      />
                      {/* Quality Summary Pills */}
                      <div className="flex flex-wrap gap-1.5">
                        {(['brilliant', 'best', 'excellent', 'good', 'inaccuracy', 'mistake', 'blunder'] as MoveQuality[])
                          .filter((q) => reviewResult.counts[q] > 0)
                          .map((q) => (
                            <span
                              key={q}
                              className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold"
                              style={{ color: QUALITY_META[q].color, backgroundColor: QUALITY_META[q].bg }}
                            >
                              {QUALITY_META[q].label} {reviewResult.counts[q]}
                            </span>
                          ))}
                      </div>
                      {activeReviewMove && (
                        <div className="rounded-lg border border-white/10 bg-surface p-2.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono font-semibold text-ink">
                              {Math.ceil(activeReviewMove.ply / 2)}.
                              {activeReviewMove.color === 'b' ? '.. ' : ' '}
                              {activeReviewMove.san}
                            </span>
                            <span
                              className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold"
                              style={{
                                color: QUALITY_META[activeReviewMove.quality].color,
                                backgroundColor: QUALITY_META[activeReviewMove.quality].bg,
                              }}
                            >
                              • {QUALITY_META[activeReviewMove.quality].label}
                            </span>
                          </div>
                          <div className="mt-1.5 text-[11px] text-ink-muted">
                            BEST MOVE:{' '}
                            <strong className="font-mono text-accent">
                              {activeReviewMove.bestSan}
                            </strong>{' '}
                            <span className="font-mono">
                              ({activeReviewMove.bestFrom} → {activeReviewMove.bestTo})
                            </span>
                          </div>
                        </div>
                      )}
                      {/* Review Transport */}
                      <div className="flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => jumpReviewPly(0)}
                          className="flex flex-1 justify-center rounded-lg border border-white/10 bg-canvas py-1.5 text-ink hover:border-white/25"
                          aria-label="First move"
                        >
                          <ChevronsLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => jumpReviewPly(reviewPly - 1)}
                          className="flex flex-1 justify-center rounded-lg border border-white/10 bg-canvas py-1.5 text-ink hover:border-white/25"
                          aria-label="Previous move"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!isReplaying && reviewPly >= reviewSourceMoves.length) {
                              jumpReviewPly(0);
                            }
                            setIsReplaying((p) => !p);
                          }}
                          className="flex flex-1 justify-center rounded-lg border border-accent/50 bg-accent/15 py-1.5 text-accent hover:bg-accent/25"
                          aria-label={isReplaying ? 'Pause replay' : 'Play replay'}
                        >
                          {isReplaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => jumpReviewPly(reviewPly + 1)}
                          className="flex flex-1 justify-center rounded-lg border border-white/10 bg-canvas py-1.5 text-ink hover:border-white/25"
                          aria-label="Next move"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => jumpReviewPly(reviewSourceMoves.length)}
                          className="flex flex-1 justify-center rounded-lg border border-white/10 bg-canvas py-1.5 text-ink hover:border-white/25"
                          aria-label="Last move"
                        >
                          <ChevronsRight className="h-4 w-4" />
                        </button>
                      </div>
                    </>
                  ) : null}
                </div>
              )}

              {/* Moves List */}
              <div className="flex items-center justify-between pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                <span>Moves ({reviewMode ? reviewSourceMoves.length : sanMoves.length})</span>
                {sanMoves.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleCopyPgn()}
                    className="inline-flex items-center gap-1 text-[11px] text-ink-muted hover:text-accent"
                  >
                    <Copy className="h-3 w-3" />
                    {copiedPgn ? 'Copied!' : 'PGN'}
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto rounded-xl border border-black/35 bg-[#1E1C19] p-2">
                {moveRows.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-ink-muted">
                    Click or drag a piece to start the game.
                  </div>
                ) : (
                  <div className="space-y-0.5 font-mono text-xs">
                    {moveRows.map((row) => (
                      <div key={row.num} className="grid grid-cols-[2rem_1fr_1fr] items-center gap-1">
                        <span className="text-right text-ink-muted/70">{row.num}.</span>
                        <button
                          type="button"
                          onClick={() =>
                            reviewMode ? jumpReviewPly(row.wPly) : void startReview(sanMoves, row.wPly)
                          }
                          className={`rounded px-2 py-1 text-left transition ${
                            reviewMode && reviewPly === row.wPly
                              ? 'bg-accent/25 font-semibold text-accent'
                              : 'text-ink hover:bg-white/10'
                          }`}
                        >
                          {row.w}
                        </button>
                        {row.b && row.bPly ? (
                          <button
                            type="button"
                            onClick={() =>
                              reviewMode
                                ? jumpReviewPly(row.bPly!)
                                : void startReview(sanMoves, row.bPly!)
                            }
                            className={`rounded px-2 py-1 text-left transition ${
                              reviewMode && reviewPly === row.bPly
                                ? 'bg-accent/25 font-semibold text-accent'
                                : 'text-ink hover:bg-white/10'
                            }`}
                          >
                            {row.b}
                          </button>
                        ) : (
                          <span />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Desktop Action Controls (Bot strength switcher intentionally removed for fair matches) */}
              <div className="mt-3 hidden grid-cols-3 gap-1.5 lg:grid">
                <button
                  type="button"
                  onClick={handleNewGame}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-accent py-2 text-xs font-semibold text-accent-ink transition hover:bg-accent-hover"
                >
                  <Plus className="h-3.5 w-3.5" /> New
                </button>
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={sanMoves.length === 0 || reviewMode || botThinking}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-canvas py-2 text-xs font-medium text-ink transition hover:border-white/25 disabled:opacity-40"
                >
                  <Undo2 className="h-3.5 w-3.5" /> Undo
                </button>
                <button
                  type="button"
                  onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-canvas py-2 text-xs font-medium text-ink transition hover:border-white/25"
                >
                  <FlipVertical2 className="h-3.5 w-3.5" /> Flip
                </button>
              </div>
              <div className="mt-1.5 hidden grid-cols-3 gap-1.5 lg:grid">
                <button
                  type="button"
                  onClick={() => void handleHint()}
                  disabled={reviewMode || Boolean(gameOverState) || hintLoading}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-canvas py-1.5 text-[11px] font-medium text-ink-muted transition hover:border-accent/40 hover:text-accent disabled:opacity-40"
                >
                  <Lightbulb className="h-3.5 w-3.5" /> {hintLoading ? '…' : 'Hint'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (sanMoves.length >= 2 && !gameOverState) {
                      finalizeGame('draw', 'Draw agreed', 'draw');
                    }
                  }}
                  disabled={sanMoves.length < 2 || Boolean(gameOverState) || reviewMode}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-canvas py-1.5 text-[11px] font-medium text-ink-muted transition hover:text-ink disabled:opacity-40"
                >
                  <Handshake className="h-3.5 w-3.5" /> Draw
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!gameOverState && sanMoves.length > 0) {
                      finalizeGame('loss', 'Resigned', currentChess.turn() === 'w' ? 'b' : 'w');
                    }
                  }}
                  disabled={sanMoves.length === 0 || Boolean(gameOverState) || reviewMode}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-canvas py-1.5 text-[11px] font-medium text-ink-muted transition hover:border-red-500/40 hover:text-red-300 disabled:opacity-40"
                >
                  <Flag className="h-3.5 w-3.5" /> Resign
                </button>
              </div>
            </div>
          )}

          {/* HISTORY TAB */}
          {tab === 'history' && (
            <div className="flex flex-1 flex-col overflow-hidden p-4">
              <div className="mb-3 rounded-xl border border-white/10 bg-canvas/70 p-3.5">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
                  Your record
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-ink">
                  <span className="text-accent">{profile.wins}W</span> · {profile.draws}D ·{' '}
                  <span className="text-red-400">{profile.losses}L</span>
                </p>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto">
                {history.length === 0 ? (
                  <p className="py-10 text-center text-xs text-ink-muted">
                    No finished games yet. Play one out and it lands here.
                  </p>
                ) : (
                  history.map((g) => (
                    <div
                      key={g.id}
                      className="rounded-xl border border-white/5 bg-canvas/60 p-3 transition hover:border-accent/40"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-ink">vs {g.opponentName}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            g.result === 'win'
                              ? 'bg-accent/20 text-accent'
                              : g.result === 'loss'
                                ? 'bg-red-500/20 text-red-400'
                                : 'bg-white/10 text-ink-muted'
                          }`}
                        >
                          {g.result}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-ink-muted">
                        {g.openingName} · {g.movesCount}m · {g.timeControlLabel}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="font-mono text-[11px] text-ink-muted">
                          {g.mode === 'bot'
                            ? `${g.ratingDelta >= 0 ? '+' : ''}${g.ratingDelta} Elo`
                            : 'Pass & Play'}
                        </span>
                        <button
                          type="button"
                          onClick={() => void startReview(g.sanMoves, 1)}
                          className="text-xs font-semibold text-accent hover:underline"
                        >
                          Review →
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="mt-3 rounded-xl border border-white/10 bg-canvas py-2 text-xs font-semibold text-ink hover:border-accent/40"
              >
                Open full profile
              </button>
            </div>
          )}

          {/* COACH TAB */}
          {tab === 'coach' && (
            <div className="flex flex-1 flex-col overflow-hidden p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-accent">
                  Personal coach
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCoachArrow(null);
                    setMessages([
                      {
                        id: 'reset',
                        role: 'coach',
                        headline: 'Fresh session',
                        text: 'Ready to inspect the current position on the board.',
                      },
                    ]);
                  }}
                  className="text-[11px] text-ink-muted hover:text-ink"
                >
                  New chat
                </button>
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl p-3 text-xs leading-relaxed ${
                      m.role === 'user'
                        ? 'ml-6 bg-accent/15 text-ink'
                        : 'mr-2 border border-white/10 bg-canvas/80 text-ink/90'
                    }`}
                  >
                    {m.headline && (
                      <p className="mb-1 font-semibold text-accent">{m.headline}</p>
                    )}
                    <p>{renderBold(m.text)}</p>
                    {m.bullets && (
                      <ul className="mt-2 space-y-1 pl-3 text-[11px] text-ink-muted">
                        {m.bullets.map((b, i) => (
                          <li key={i} className="list-disc">
                            {renderBold(b)}
                          </li>
                        ))}
                      </ul>
                    )}
                    {m.arrow && (
                      <button
                        type="button"
                        onClick={() => setCoachArrow({ ...m.arrow!, color: 'rgba(96, 165, 250, 0.92)' })}
                        className="mt-2 inline-flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-300 hover:bg-white/15"
                      >
                        Show arrow {m.arrow.from} → {m.arrow.to}
                      </button>
                    )}
                  </div>
                ))}
                {coachBusy && (
                  <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-canvas/70 p-3 text-xs text-ink-muted">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                    Scanning position…
                  </div>
                )}
              </div>

              {/* Quick prompts */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {[
                  'Analyze this position',
                  'Review my last move',
                  'Find tactics',
                  'Opening plan',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void askCoach(prompt)}
                    className="rounded-full border border-white/10 bg-canvas px-2.5 py-1 text-[11px] font-medium text-ink-muted transition hover:border-accent/40 hover:text-accent"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              {/* Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void askCoach(chatInput);
                }}
                className="mt-2.5 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask your coach..."
                  className="min-w-0 flex-1 rounded-xl border border-white/15 bg-canvas px-3 py-2 text-xs text-ink placeholder:text-ink-muted/60 outline-none focus:border-accent"
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || coachBusy}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-ink transition hover:bg-accent-hover disabled:opacity-40"
                  aria-label="Send message"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          )}
        </aside>
      </div>

      {/* Fixed Bottom Action Bar for Mobile Portrait / App (New, Undo, Flip, Hint, Draw, Resign) */}
      <nav
        aria-label="Game controls"
        className="play-mobile-actionbar fixed inset-x-0 bottom-0 z-30 hidden grid-cols-6 items-center gap-0.5 border-t border-white/10 bg-[#1f1d1a]/96 px-1 pt-1.5 backdrop-blur-lg"
        style={{ paddingBottom: 'max(6px, env(safe-area-inset-bottom))' }}
      >
        <button
          type="button"
          onClick={handleNewGame}
          className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold text-accent transition active:bg-accent/15"
        >
          <Plus className="h-[18px] w-[18px]" />
          <span>New</span>
        </button>
        <button
          type="button"
          onClick={handleUndo}
          disabled={sanMoves.length === 0 || reviewMode || botThinking}
          className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium text-ink transition active:bg-white/10 disabled:opacity-35"
        >
          <Undo2 className="h-[18px] w-[18px]" />
          <span>Undo</span>
        </button>
        <button
          type="button"
          onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
          className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium text-ink transition active:bg-white/10"
        >
          <FlipVertical2 className="h-[18px] w-[18px]" />
          <span>Flip</span>
        </button>
        <button
          type="button"
          onClick={() => void handleHint()}
          disabled={reviewMode || Boolean(gameOverState) || hintLoading}
          className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium text-ink transition active:bg-accent/15 disabled:opacity-35"
        >
          <Lightbulb className="h-[18px] w-[18px]" />
          <span>{hintLoading ? '…' : 'Hint'}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            if (sanMoves.length >= 2 && !gameOverState) {
              finalizeGame('draw', 'Draw agreed', 'draw');
            }
          }}
          disabled={sanMoves.length < 2 || Boolean(gameOverState) || reviewMode}
          className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium text-ink transition active:bg-white/10 disabled:opacity-35"
        >
          <Handshake className="h-[18px] w-[18px]" />
          <span>Draw</span>
        </button>
        <button
          type="button"
          onClick={() => {
            if (!gameOverState && sanMoves.length > 0) {
              finalizeGame('loss', 'Resigned', currentChess.turn() === 'w' ? 'b' : 'w');
            }
          }}
          disabled={sanMoves.length === 0 || Boolean(gameOverState) || reviewMode}
          className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium text-red-300 transition active:bg-red-500/15 disabled:opacity-35"
        >
          <Flag className="h-[18px] w-[18px]" />
          <span>Resign</span>
        </button>
      </nav>

      {/* Game Over Result Popup with Star Ratings, Replay, Review & Rematch */}
      {gameOverState && (
        <GameOverModal
          open={showGameOverModal}
          result={gameOverState.result}
          reason={gameOverState.reason}
          winner={gameOverState.winner}
          isBotMode={isBotMode}
          playerColor={playerColor}
          opponentName={isBotMode ? `Gambit Bot (${botCfg.name})` : 'Player 2'}
          opponentRating={isBotMode ? botCfg.rating : null}
          ratingDelta={lastRatingDelta}
          movesCount={Math.ceil(sanMoves.length / 2)}
          openingName={opening.name}
          reducedMotion={settings.reducedMotion}
          reviewLoading={reviewLoading}
          reviewProgress={reviewProgress}
          reviewResult={reviewResult}
          copiedPgn={copiedPgn}
          dailyStreak={getDisplayStreak(profile)}
          isGuest={!user}
          onPromptLogin={() =>
            openAuthModal('Log in or sign up to save this game, rating change, and history.')
          }
          onClose={() => setShowGameOverModal(false)}
          onRematch={handleNewGame}
          onSwapSidesRematch={handleSwapSidesRematch}
          onReplay={handleWatchReplay}
          onReview={() => {
            setShowGameOverModal(false);
            if (reviewResult) {
              setTab('game');
              setReviewMode(true);
              setReviewSourceMoves(sanMoves);
              jumpReviewPly(1);
            } else {
              void startReview(sanMoves, 1);
            }
          }}
          onCopyPgn={() => void handleCopyPgn()}
          onNewSetup={() => navigate('/new-game')}
        />
      )}
    </Layout>
  );
};
