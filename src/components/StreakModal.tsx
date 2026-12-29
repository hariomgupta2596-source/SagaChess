import React, { useEffect } from 'react';
import { Flame, LogIn, Play, Trophy, X } from 'lucide-react';
import { getLast7DaysStrip } from '../engine/streak';

interface StreakModalProps {
  open: boolean;
  onClose: () => void;
  dailyStreak: number;
  bestDailyStreak: number;
  activeDays: string[];
  isGuest: boolean;
  onPromptLogin: () => void;
  onPlayNow: () => void;
}

export const StreakModal: React.FC<StreakModalProps> = ({
  open,
  onClose,
  dailyStreak,
  bestDailyStreak,
  activeDays,
  isGuest,
  onPromptLogin,
  onPlayNow,
}) => {

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const days = getLast7DaysStrip(activeDays);
  const streakLabel = dailyStreak === 1 ? '1-day streak' : `${dailyStreak}-day streak`;
  const motivation =
    dailyStreak >= 14
      ? 'Grandmaster discipline! Your board remembers every single day.'
      : dailyStreak >= 7
        ? 'A full week on fire! Keep your winning rhythm alive tomorrow.'
        : dailyStreak >= 3
          ? 'Momentum is building. Come back tomorrow to grow your flame!'
          : 'Check in and play a quick game every day to ignite your streak.';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="streak-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-pop-in relative w-full max-w-sm overflow-hidden rounded-3xl border border-red-500/30 bg-[#23201d] text-ink shadow-2xl shadow-red-950/35"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient red glow header */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-red-500/20 via-red-500/5 to-transparent" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close streak panel"
          className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/30 text-ink-muted transition hover:bg-white/10 hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative p-6 text-center">
          {/* Glowing Red Flame Emblem */}
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-red-500/40 bg-red-500/15 shadow-[0_0_28px_rgba(239,68,68,0.35)]">
            <Flame className="h-9 w-9 fill-red-500 text-red-400 drop-shadow-[0_0_10px_rgba(239,68,68,0.75)]" />
          </div>

          <h2 id="streak-modal-title" className="font-display text-3xl font-semibold tracking-tight text-ink">
            {streakLabel}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{motivation}</p>

          {/* 7-day flame strip */}
          <div className="mt-5 grid grid-cols-7 gap-1.5 rounded-2xl border border-white/10 bg-[#1a1815] p-3">
            {days.map((d) => (
              <div key={d.key} className="flex flex-col items-center gap-1.5">
                <span
                  className={`text-[10px] font-semibold ${
                    d.isToday ? 'text-red-300' : 'text-ink-muted'
                  }`}
                >
                  {d.label}
                </span>
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${
                    d.active
                      ? 'border-red-500/60 bg-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.35)]'
                      : 'border-white/10 bg-white/[0.03]'
                  } ${d.isToday ? 'ring-2 ring-red-400/50 ring-offset-1 ring-offset-[#1a1815]' : ''}`}
                >
                  <Flame
                    className={`h-4 w-4 ${
                      d.active ? 'fill-red-500 text-red-400' : 'text-white/15'
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Best streak stat */}
          <div className="mt-3.5 flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#1a1815]/80 px-3.5 py-2 text-xs text-ink-muted">
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            <span>
              Best daily streak:{' '}
              <strong className="font-mono text-ink">
                {bestDailyStreak} {bestDailyStreak === 1 ? 'day' : 'days'}
              </strong>
            </span>
          </div>

          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onPlayNow();
              }}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent text-sm font-semibold text-accent-ink transition hover:bg-accent-hover"
            >
              <Play className="h-4 w-4" />
              Play a quick game
            </button>
            {isGuest && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPromptLogin();
                }}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-red-400/30 bg-red-500/10 text-xs font-semibold text-red-200 transition hover:bg-red-500/20"
              >
                <LogIn className="h-3.5 w-3.5" />
                Log in to keep your streak saved
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
