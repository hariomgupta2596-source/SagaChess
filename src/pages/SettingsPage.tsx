import React, { useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { Layout } from '../components/Layout';
import { useApp } from '../context/AppContext';
import { getDisplayStreak } from '../engine/streak';
import {
  requestStreakNotificationPermission,
  syncStreakReminder,
  hasPlayedGameToday,
} from '../mobile/streakNotifications';
import {
  BOARD_THEMES,
  BOT_CONFIGS,
  BOT_TIME_CONTROLS,
  BoardThemeId,
  BotStrength,
  PASS_TIME_CONTROLS,
  PieceStyleId,
  SideChoice,
} from '../engine/types';

const ToggleRow: React.FC<{
  title: string;
  description: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}> = ({ title, description, checked, onChange }) => (
  <div className="flex items-center justify-between gap-4 py-3.5">
    <div>
      <p className="text-sm font-medium text-ink">{title}</p>
      <p className="text-xs text-ink-muted">{description}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
        checked ? 'bg-accent' : 'bg-white/15'
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'left-[22px]' : 'left-0.5'
        }`}
      />
    </button>
  </div>
);

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, profile, history, clearAllLocalData } = useApp();
  const [savedToast, setSavedToast] = useState(false);
  const [notifNote, setNotifNote] = useState<string | null>(null);

  const patch = (next: Parameters<typeof updateSettings>[0]) => {
    updateSettings(next);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1200);
  };

  return (
    <Layout badge="SETTINGS" backTo="/" backLabel="Back to home" maxWidth="max-w-3xl">
      <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Set the board your way.
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              Your preferences save automatically and update your board right away.
            </p>
          </div>
          {savedToast && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent">
              <Check className="h-3.5 w-3.5" /> Saved
            </span>
          )}
        </div>

        {/* Game Defaults */}
        <section className="mb-6 rounded-2xl border border-white/10 bg-surface/90 p-5">
          <p className="mb-4 font-mono text-[11px] font-semibold uppercase tracking-widest text-ink-muted">
            Game defaults
          </p>

          <div className="space-y-5">
            <div>
              <p className="mb-2 text-sm font-medium text-ink">Game mode</p>
              <div className="grid grid-cols-2 rounded-xl bg-canvas p-1">
                {([
                  { id: 'bot', label: 'Play the bot' },
                  { id: 'pass', label: 'Pass & play' },
                ] as const).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => patch({ defaultMode: m.id })}
                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                      settings.defaultMode === m.id
                        ? 'bg-white/10 text-ink'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-ink">Bot strength</p>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-canvas p-1 sm:grid-cols-4">
                {(Object.keys(BOT_CONFIGS) as BotStrength[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => patch({ defaultBotStrength: k })}
                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                      settings.defaultBotStrength === k
                        ? 'bg-white/10 text-ink'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {BOT_CONFIGS[k].name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-ink">Your side</p>
              <div className="grid grid-cols-3 rounded-xl bg-canvas p-1">
                {(['white', 'random', 'black'] as SideChoice[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => patch({ defaultSide: s })}
                    className={`rounded-lg py-2 text-xs font-semibold capitalize transition ${
                      settings.defaultSide === s
                        ? 'bg-white/10 text-ink'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-ink">Bot time control</p>
              <div className="flex flex-wrap gap-1 rounded-xl bg-canvas p-1">
                {BOT_TIME_CONTROLS.map((tc) => (
                  <button
                    key={tc.id}
                    type="button"
                    onClick={() => patch({ defaultBotTimeControl: tc.id })}
                    className={`flex-1 rounded-lg px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition ${
                      settings.defaultBotTimeControl === tc.id
                        ? 'bg-white/10 text-ink'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {tc.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 text-sm font-medium text-ink">Pass &amp; play time control</p>
              <div className="flex flex-wrap gap-1 rounded-xl bg-canvas p-1">
                {PASS_TIME_CONTROLS.map((tc) => (
                  <button
                    key={tc.id}
                    type="button"
                    onClick={() => patch({ defaultPassTimeControl: tc.id })}
                    className={`flex-1 rounded-lg px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition ${
                      settings.defaultPassTimeControl === tc.id
                        ? 'bg-white/10 text-ink'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {tc.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Board Appearance */}
        <section className="mb-6 rounded-2xl border border-white/10 bg-surface/90 p-5">
          <p className="mb-4 font-mono text-[11px] font-semibold uppercase tracking-widest text-ink-muted">
            Board &amp; theme
          </p>

          <div className="mb-5">
            <p className="mb-2.5 text-sm font-medium text-ink">Board theme</p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((id) => {
                const t = BOARD_THEMES[id];
                const selected = settings.boardTheme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => patch({ boardTheme: id })}
                    className={`flex flex-col items-center gap-2 rounded-xl border p-2.5 transition ${
                      selected
                        ? 'border-accent bg-accent/10'
                        : 'border-white/10 bg-canvas/60 hover:border-white/25'
                    }`}
                  >
                    <div className="grid h-10 w-10 grid-cols-2 overflow-hidden rounded-md border border-black/40">
                      <span style={{ backgroundColor: t.light }} />
                      <span style={{ backgroundColor: t.dark }} />
                      <span style={{ backgroundColor: t.dark }} />
                      <span style={{ backgroundColor: t.light }} />
                    </div>
                    <span className="text-[11px] font-medium text-ink">{t.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mb-3">
            <p className="mb-2 text-sm font-medium text-ink">Piece style</p>
            <div className="grid grid-cols-2 rounded-xl bg-canvas p-1">
              {([
                { id: 'neo', label: 'Neo-Staunton' },
                { id: 'unicode', label: 'Classic' },
              ] as { id: PieceStyleId; label: string }[]).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => patch({ pieceStyle: p.id })}
                  className={`rounded-lg py-2 text-xs font-semibold transition ${
                    settings.pieceStyle === p.id
                      ? 'bg-white/10 text-ink'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-white/5">
            <ToggleRow
              title="Show coordinates"
              description="File and rank labels on the board edges."
              checked={settings.showCoordinates}
              onChange={(v) => patch({ showCoordinates: v })}
            />
            <ToggleRow
              title="Show legal moves"
              description="Dots on the squares the selected piece can move to."
              checked={settings.showLegalMoves}
              onChange={(v) => patch({ showLegalMoves: v })}
            />
            <ToggleRow
              title="Show evaluation bar"
              description="Shows who has the advantage beside the board."
              checked={settings.showEvalBar}
              onChange={(v) => patch({ showEvalBar: v })}
            />
          </div>
        </section>

        {/* Audio & General */}
        <section className="rounded-2xl border border-white/10 bg-surface/90 p-5">
          <p className="mb-2 font-mono text-[11px] font-semibold uppercase tracking-widest text-ink-muted">
            Audio &amp; general
          </p>
          <div className="divide-y divide-white/5">
            <ToggleRow
              title="Sound effects"
              description="Crisp wooden taps, captures, checks, and victory chimes."
              checked={settings.soundEnabled}
              onChange={(v) => patch({ soundEnabled: v })}
            />
            {settings.soundEnabled && (
              <div className="flex items-center justify-between gap-4 py-3.5">
                <span className="text-sm font-medium text-ink">Volume</span>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.soundVolume}
                    onChange={(e) => patch({ soundVolume: parseFloat(e.target.value) })}
                    className="w-36 accent-[#81B64C]"
                  />
                  <span className="w-9 text-right font-mono text-xs text-ink-muted">
                    {Math.round(settings.soundVolume * 100)}%
                  </span>
                </div>
              </div>
            )}
            <ToggleRow
              title="Animated background"
              description="Drifting translucent chess pieces behind the app."
              checked={settings.animatedBackground}
              onChange={(v) => patch({ animatedBackground: v })}
            />
            <ToggleRow
              title="Reduced motion"
              description="Minimizes 3D gentle drift and UI motion for comfort."
              checked={settings.reducedMotion}
              onChange={(v) => patch({ reducedMotion: v })}
            />
            <ToggleRow
              title="Daily streak reminders"
              description="Reminds you at 9:00 PM if you haven't played yet today."
              checked={settings.streakRemindersEnabled}
              onChange={(v) => {
                void (async () => {
                  if (v) {
                    const granted = await requestStreakNotificationPermission();
                    if (!granted) {
                      setNotifNote('Notifications are blocked on this device. Enable them in app or browser settings.');
                    } else {
                      setNotifNote('Daily 9:00 PM reminder turned on!');
                    }
                    void syncStreakReminder({
                      enabled: true,
                      streak: getDisplayStreak(profile),
                      playedToday: hasPlayedGameToday(history),
                    });
                    window.setTimeout(() => setNotifNote(null), 3200);
                  }
                  patch({ streakRemindersEnabled: v });
                })();
              }}
            />
            {notifNote && (
              <p className="pb-2 text-xs text-accent">{notifNote}</p>
            )}
          </div>

          <div className="mt-5 border-t border-white/5 pt-4">
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset all settings, rating, and saved game history?')) {
                  clearAllLocalData();
                }
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset saved data
            </button>
          </div>
        </section>
      </div>
    </Layout>
  );
};
