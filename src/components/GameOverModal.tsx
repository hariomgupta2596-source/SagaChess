import React, { useEffect, useMemo } from 'react';
import {
  ArrowLeftRight,
  Check,
  Copy,
  Eye,
  Flame,
  Loader2,
  Play,
  RotateCcw,
  Settings2,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import { GameReviewResult, PieceColor } from '../engine/types';

export interface GameOverModalProps {
  open: boolean;
  result: 'win' | 'loss' | 'draw';
  reason: string;
  winner?: PieceColor | 'draw';
  isBotMode: boolean;
  playerColor: PieceColor;
  opponentName: string;
  opponentRating: number | null;
  ratingDelta: number | null;
  movesCount: number;
  openingName: string;
  reducedMotion: boolean;
  reviewLoading: boolean;
  reviewProgress: number;
  reviewResult: GameReviewResult | null;
  copiedPgn: boolean;
  dailyStreak?: number;
  isGuest?: boolean;
  onPromptLogin?: () => void;
  onClose: () => void;
  onRematch: () => void;
  onSwapSidesRematch: () => void;
  onReplay: () => void;
  onReview: () => void;
  onCopyPgn: () => void;
  onNewSetup: () => void;
}

function computeStarRating(
  result: 'win' | 'loss' | 'draw',
  playerColor: PieceColor,
  movesCount: number,
  review: GameReviewResult | null
): { stars: 1 | 2 | 3; label: string; accuracy: number | null } {
  const accuracy = review
    ? playerColor === 'w'
      ? review.whiteAccuracy
      : review.blackAccuracy
    : null;
  const blunders = review
    ? (playerColor === 'w' ? review.whiteCounts.blunder : review.blackCounts.blunder)
    : 0;

  if (result === 'win') {
    if (accuracy !== null) {
      if (accuracy >= 82 && blunders === 0) return { stars: 3, label: 'Masterful victory', accuracy };
      if (accuracy >= 65) return { stars: 2, label: 'Solid win', accuracy };
      return { stars: 1, label: 'Scrappy win', accuracy };
    }
    if (movesCount <= 28) return { stars: 3, label: 'Decisive victory', accuracy: null };
    return { stars: 2, label: 'Well played', accuracy: null };
  }

  if (result === 'draw') {
    if (accuracy !== null && accuracy >= 80) return { stars: 3, label: 'Precise draw', accuracy };
    if (accuracy !== null && accuracy >= 60) return { stars: 2, label: 'Hard-fought draw', accuracy };
    return { stars: 2, label: 'Balanced battle', accuracy };
  }

  // Loss
  if (accuracy !== null && accuracy >= 78) return { stars: 2, label: 'Strong fight', accuracy };
  if (movesCount >= 25) return { stars: 1, label: 'Valiant effort', accuracy };
  return { stars: 1, label: 'Lesson learned', accuracy };
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  open,
  result,
  reason,
  isBotMode,
  playerColor,
  opponentName,
  opponentRating,
  ratingDelta,
  movesCount,
  openingName,
  reducedMotion,
  reviewLoading,
  reviewProgress,
  reviewResult,
  copiedPgn,
  dailyStreak,
  isGuest = false,
  onPromptLogin,
  onClose,
  onRematch,
  onSwapSidesRematch,
  onReplay,
  onReview,
  onCopyPgn,
  onNewSetup,
}) => {
  const { stars, label, accuracy } = useMemo(
    () => computeStarRating(result, playerColor, movesCount, reviewResult),
    [result, playerColor, movesCount, reviewResult]
  );

  // Subtle decorative confetti dots for victories (no motion if reducedMotion)
  const confetti = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        left: `${6 + ((i * 39) % 88)}%`,
        delay: `${(i % 8) * 0.08}s`,
        dur: `${1.8 + (i % 4) * 0.35}s`,
        color:
          i % 4 === 0
            ? '#81B64C'
            : i % 4 === 1
              ? '#FACC15'
              : i % 4 === 2
                ? '#E8E6E3'
                : '#60A5FA',
        size: 5 + (i % 3) * 3,
        rot: (i * 47) % 360,
      })),
    []
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const headline =
    result === 'win'
      ? isBotMode
        ? 'Victory!'
        : 'Checkmate!'
      : result === 'draw'
        ? 'Draw'
        : 'Defeat';

  const accentBorder =
    result === 'win'
      ? 'border-accent/45 shadow-accent/15'
      : result === 'draw'
        ? 'border-amber-300/35 shadow-amber-500/10'
        : 'border-red-400/35 shadow-red-500/10';

  const headerGlow =
    result === 'win'
      ? 'from-accent/25 via-accent/5 to-transparent'
      : result === 'draw'
        ? 'from-amber-400/20 via-amber-400/5 to-transparent'
        : 'from-red-500/20 via-red-500/5 to-transparent';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/68 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-over-title"
      onClick={onClose}
    >
      <div
        className={`animate-pop-in relative max-h-[calc(100svh-2rem)] w-full max-w-md overflow-y-auto overflow-x-hidden rounded-3xl border bg-surface shadow-2xl ${accentBorder}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient top gradient */}
        <div className={`pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b ${headerGlow}`} />

        {/* Confetti burst for wins */}
        {result === 'win' && !reducedMotion && (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-44 overflow-hidden" aria-hidden="true">
            {confetti.map((c) => (
              <span
                key={c.id}
                className="confetti-dot absolute -top-3 rounded-sm"
                style={{
                  left: c.left,
                  width: `${c.size}px`,
                  height: `${c.size * 0.6}px`,
                  backgroundColor: c.color,
                  animationDelay: c.delay,
                  animationDuration: c.dur,
                  transform: `rotate(${c.rot}deg)`,
                }}
              />
            ))}
          </div>
        )}

        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/30 text-ink-muted transition hover:bg-white/10 hover:text-ink"
          aria-label="Close result popup"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative p-5 text-center sm:p-6">
          {/* Crest icon */}
          <div
            className={`mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border shadow-lg ${
              result === 'win'
                ? 'border-accent/40 bg-accent/20 text-accent'
                : result === 'draw'
                  ? 'border-amber-400/35 bg-amber-400/15 text-amber-300'
                  : 'border-red-400/35 bg-red-500/15 text-red-300'
            }`}
          >
            <Trophy className="h-7 w-7" />
          </div>

          <h2 id="game-over-title" className="font-display text-3xl font-semibold tracking-tight text-ink">
            {headline}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {reason} · vs <span className="font-medium text-ink">{opponentName}</span>
            {opponentRating ? ` (${opponentRating})` : ''}
          </p>

          {/* 3-Star Performance Rating */}
          <div className="mt-4 flex flex-col items-center gap-1.5">
            <div className="flex items-center justify-center gap-2" aria-label={`${stars} out of 3 stars`}>
              {[1, 2, 3].map((idx) => {
                const earned = idx <= stars;
                return (
                  <Star
                    key={idx}
                    className={`h-9 w-9 transition-all duration-300 ${
                      idx === 2 ? '-translate-y-1.5 scale-110' : ''
                    } ${
                      earned
                        ? 'fill-[#FACC15] text-[#FACC15] drop-shadow-[0_0_12px_rgba(250,204,21,0.55)]'
                        : 'fill-white/5 text-white/20'
                    } ${earned && !reducedMotion ? 'star-pop' : ''}`}
                    style={earned && !reducedMotion ? { animationDelay: `${idx * 110}ms` } : undefined}
                  />
                );
              })}
            </div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-amber-300/90">
              {label}
            </span>
          </div>

          {/* Match Stats Grid */}
          <div className="mt-5 grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-white/10 bg-canvas/70 px-2.5 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Rating
              </p>
              <p
                className={`mt-0.5 font-mono text-base font-bold ${
                  ratingDelta === null || ratingDelta === 0
                    ? 'text-ink'
                    : ratingDelta > 0
                      ? 'text-accent'
                      : 'text-red-400'
                }`}
              >
                {ratingDelta === null
                  ? 'Casual'
                  : ratingDelta > 0
                    ? `+${ratingDelta}`
                    : `${ratingDelta}`}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-canvas/70 px-2.5 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Accuracy
              </p>
              <p className="mt-0.5 flex items-center justify-center gap-1 font-mono text-base font-bold text-ink">
                {reviewLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                    <span className="text-xs text-ink-muted">{reviewProgress}%</span>
                  </>
                ) : accuracy !== null ? (
                  `${accuracy}%`
                ) : (
                  '—'
                )}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-canvas/70 px-2.5 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Moves
              </p>
              <p className="mt-0.5 font-mono text-base font-bold text-ink">{movesCount}</p>
            </div>
          </div>

          <p className="mt-2.5 truncate text-[11px] text-ink-muted">
            Opening: <span className="text-ink/85">{openingName}</span>
          </p>

          {typeof dailyStreak === 'number' && dailyStreak >= 1 && (
            <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/15 px-3 py-1 text-[11px] font-semibold text-red-200 shadow-[0_0_12px_rgba(239,68,68,0.28)]">
              <Flame className="h-3.5 w-3.5 fill-red-500 text-red-400" />
              {dailyStreak === 1 ? 'Flame lit · 1-day streak!' : `${dailyStreak}-day streak lit!`}
            </div>
          )}

          {isGuest && onPromptLogin && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onPromptLogin();
              }}
              className="mt-3 w-full rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-[11.5px] font-medium text-amber-200 transition hover:bg-amber-500/15"
            >
              Playing as guest · <span className="font-semibold text-white underline underline-offset-2">Log in to save this game &amp; rating</span>
            </button>
          )}

          {/* Primary Actions */}
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRematch}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-accent py-3 text-sm font-semibold text-accent-ink shadow-lg shadow-accent/20 transition hover:bg-accent-hover"
            >
              <RotateCcw className="h-4 w-4" />
              Play again
            </button>
            <button
              type="button"
              onClick={onReview}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-accent/50 bg-accent/15 py-3 text-sm font-semibold text-accent transition hover:bg-accent/25"
            >
              <Sparkles className="h-4 w-4" />
              Review game
            </button>
          </div>

          {/* Secondary Actions */}
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onReplay}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-canvas py-2.5 text-xs font-semibold text-ink transition hover:border-white/25"
            >
              <Play className="h-3.5 w-3.5 text-accent" />
              Watch replay
            </button>
            {isBotMode ? (
              <button
                type="button"
                onClick={onSwapSidesRematch}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-canvas py-2.5 text-xs font-semibold text-ink transition hover:border-white/25"
              >
                <ArrowLeftRight className="h-3.5 w-3.5 text-ink-muted" />
                Swap sides
              </button>
            ) : (
              <button
                type="button"
                onClick={onCopyPgn}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-canvas py-2.5 text-xs font-semibold text-ink transition hover:border-white/25"
              >
                {copiedPgn ? <Check className="h-3.5 w-3.5 text-accent" /> : <Copy className="h-3.5 w-3.5 text-ink-muted" />}
                {copiedPgn ? 'Copied PGN' : 'Copy PGN'}
              </button>
            )}
          </div>

          {/* Tertiary Utility Strip */}
          <div className="mt-3 flex items-center justify-center gap-4 border-t border-white/10 pt-3 text-xs text-ink-muted">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 transition hover:text-ink"
            >
              <Eye className="h-3.5 w-3.5" /> View board
            </button>
            <button
              type="button"
              onClick={onCopyPgn}
              className="inline-flex items-center gap-1 transition hover:text-ink"
            >
              {copiedPgn ? <Check className="h-3.5 w-3.5 text-accent" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedPgn ? 'Copied' : 'PGN'}
            </button>
            <button
              type="button"
              onClick={onNewSetup}
              className="inline-flex items-center gap-1 transition hover:text-ink"
            >
              <Settings2 className="h-3.5 w-3.5" /> New setup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
