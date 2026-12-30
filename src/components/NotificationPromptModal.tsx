import React, { useEffect, useState } from 'react';
import { Bell, Flame, X } from 'lucide-react';

interface NotificationPromptModalProps {
  open: boolean;
  dailyStreak: number;
  onAllow: () => Promise<void>;
  onDismiss: () => void;
}

export const NotificationPromptModal: React.FC<NotificationPromptModalProps> = ({
  open,
  dailyStreak,
  onAllow,
  onDismiss,
}) => {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onDismiss]);

  if (!open) return null;

  const handleAllowClick = async () => {
    setBusy(true);
    try {
      await onAllow();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notif-prompt-title"
      onClick={onDismiss}
    >
      <div
        className="animate-pop-in relative w-full max-w-sm overflow-hidden rounded-3xl border border-red-500/30 bg-[#23201d] text-ink shadow-2xl shadow-black/50"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient red/sage top glow */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-32"
          style={{
            background:
              'radial-gradient(circle at 50% 0%, rgba(239,68,68,0.22), transparent 70%)',
          }}
        />

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Not now"
          className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/30 text-ink-muted transition hover:bg-white/10 hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative p-6 text-center">
          <div className="relative mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-red-500/40 bg-red-500/15 shadow-[0_0_26px_rgba(239,68,68,0.32)]">
            <Bell className="h-8 w-8 text-red-300" />
            <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#23201d] bg-red-500/95 shadow-md">
              <Flame className="h-3.5 w-3.5 fill-white text-white" />
            </span>
          </div>

          <h2
            id="notif-prompt-title"
            className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-[26px]"
          >
            Never lose your streak
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">
            Allow notifications to get a friendly reminder at{' '}
            <strong className="text-ink">9:00 PM</strong> if you haven&apos;t played yet today
            {dailyStreak >= 2 ? ` — keeping your ${dailyStreak}-day flame alive.` : '.'}
          </p>

          <p className="mt-3 rounded-xl border border-white/[0.07] bg-[#1a1815] px-3 py-2 text-[11px] text-ink-muted">
            We&apos;ll only ask this once. You can change it anytime in Settings.
          </p>

          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleAllowClick()}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent text-sm font-semibold text-accent-ink shadow-lg shadow-accent/20 transition hover:bg-accent-hover disabled:opacity-60"
            >
              <Bell className="h-4 w-4" />
              {busy ? 'Enabling…' : 'Allow notifications'}
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="flex h-10 w-full items-center justify-center rounded-xl border border-white/10 bg-transparent text-xs font-medium text-ink-muted transition hover:bg-white/5 hover:text-ink"
            >
              Not now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
