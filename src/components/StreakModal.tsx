import React, { useEffect, useState } from 'react';
import { Bell, BellOff, Flame, LogIn, Play, Trophy, X } from 'lucide-react';
import { getLast7DaysStrip } from '../engine/streak';
import { SavedGame } from '../engine/types';
import {
  getHoursLeftToday,
  getNotificationPermissionState,
  hasPlayedGameToday,
  isStreakAtRisk,
  requestStreakNotificationPermission,
  syncStreakReminder,
} from '../mobile/streakNotifications';

interface StreakModalProps {
  open: boolean;
  onClose: () => void;
  dailyStreak: number;
  bestDailyStreak: number;
  flameLitToday: boolean;
  activeDays: string[];
  history: SavedGame[];
  remindersEnabled: boolean;
  onEnableReminders: () => void;
  isGuest: boolean;
  onPromptLogin: () => void;
  onPlayNow: () => void;
}

export const StreakModal: React.FC<StreakModalProps> = ({
  open,
  onClose,
  dailyStreak,
  bestDailyStreak,
  flameLitToday,
  activeDays,
  history,
  remindersEnabled,
  onEnableReminders,
  isGuest,
  onPromptLogin,
  onPlayNow,
}) => {
  const [perm, setPerm] = useState<'granted' | 'denied' | 'default'>('default');
  const [reminderMsg, setReminderMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setReminderMsg(null);
    void getNotificationPermissionState().then(setPerm);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const days = getLast7DaysStrip(activeDays);
  const playedToday = flameLitToday || hasPlayedGameToday(history);
  const atRisk = isStreakAtRisk(history) && !playedToday;
  const hoursLeft = getHoursLeftToday();
  const streakLabel =
    dailyStreak === 0
      ? 'Flame unlit'
      : dailyStreak === 1
        ? '1-day streak'
        : `${dailyStreak}-day streak`;
  const motivation = playedToday
    ? 'Your red flame is lit for today! Come back tomorrow and play a game to keep growing your streak.'
    : atRisk
      ? `Only ${hoursLeft} ${hoursLeft === 1 ? 'hour' : 'hours'} left today — finish one quick game before midnight to light up your flame!`
      : dailyStreak > 0
        ? 'Play one game today to light up your red flame and add another day!'
        : 'Finish your first game today to light up your red flame and start your streak.';

  const handleTurnOnReminder = async () => {
    const granted = await requestStreakNotificationPermission();
    setPerm(granted ? 'granted' : 'denied');
    if (granted) {
      onEnableReminders();
      await syncStreakReminder({
        enabled: true,
        streak: dailyStreak,
        playedToday,
      });
      setReminderMsg('Daily 9:00 PM reminder enabled!');
    } else {
      setReminderMsg('Notifications are blocked. Enable them in device or browser settings.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="streak-modal-title"
      onClick={onClose}
    >
      <div
        className={`animate-pop-in relative max-h-[calc(100svh-2rem)] w-full max-w-sm overflow-y-auto overflow-x-hidden rounded-3xl border bg-[#23201d] text-ink shadow-2xl ${
          playedToday
            ? 'border-red-500/35 shadow-red-950/35'
            : 'border-white/15 shadow-black/50'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient glow header (vibrant red only when lit today!) */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b to-transparent ${
            playedToday ? 'from-red-500/22 via-red-500/6' : 'from-white/6 via-transparent'
          }`}
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close streak panel"
          className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/30 text-ink-muted transition hover:bg-white/10 hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative p-6 text-center">
          {/* Flame Emblem (glowing red when played today, dim unlit before playing) */}
          <div
            className={`mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border transition ${
              playedToday
                ? 'border-red-500/45 bg-red-500/15 shadow-[0_0_28px_rgba(239,68,68,0.38)]'
                : 'border-dashed border-white/20 bg-white/[0.04]'
            }`}
          >
            <Flame
              className={`h-9 w-9 transition ${
                playedToday
                  ? 'fill-red-500 text-red-400 drop-shadow-[0_0_10px_rgba(239,68,68,0.75)]'
                  : 'fill-transparent text-ink-muted'
              }`}
            />
          </div>

          <h2 id="streak-modal-title" className="font-display text-3xl font-semibold tracking-tight text-ink">
            {streakLabel}
          </h2>
          <p
            className={`mt-1.5 text-xs leading-relaxed ${
              atRisk ? 'font-medium text-red-200' : 'text-ink-muted'
            }`}
          >
            {motivation}
          </p>

          {/* Urgent Evening Warning Badge */}
          {atRisk && (
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-red-500/45 bg-red-500/20 px-3 py-1 text-[11px] font-semibold text-red-100">
              <Flame className="h-3.5 w-3.5 animate-pulse fill-red-500 text-red-300" />
              Streak ending in {hoursLeft}h!
            </div>
          )}

          {/* 7-day flame strip */}
          <div className="mt-4 grid grid-cols-7 gap-1.5 rounded-2xl border border-white/10 bg-[#1a1815] p-3">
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
          <div className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#1a1815]/80 px-3.5 py-2 text-xs text-ink-muted">
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            <span>
              Best daily streak:{' '}
              <strong className="font-mono text-ink">
                {bestDailyStreak} {bestDailyStreak === 1 ? 'day' : 'days'}
              </strong>
            </span>
          </div>

          {/* Evening Notification Status / Opt-In */}
          <div className="mt-3">
            {perm === 'granted' && remindersEnabled ? (
              <p className="inline-flex items-center gap-1.5 text-[11px] text-accent">
                <Bell className="h-3 w-3" />
                Daily 9:00 PM streak reminder active
              </p>
            ) : perm === 'denied' ? (
              <p className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
                <BellOff className="h-3 w-3" />
                Reminders blocked in device settings
              </p>
            ) : (
              <button
                type="button"
                onClick={() => void handleTurnOnReminder()}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1.5 text-[11px] font-medium text-ink transition hover:border-red-400/45 hover:text-red-200"
              >
                <Bell className="h-3 w-3 text-red-400" />
                Remind me at 9:00 PM if I haven&apos;t played
              </button>
            )}
            {reminderMsg && (
              <p className="mt-1.5 text-[11px] text-accent">{reminderMsg}</p>
            )}
          </div>

          <div className="mt-4 flex flex-col gap-2">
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
