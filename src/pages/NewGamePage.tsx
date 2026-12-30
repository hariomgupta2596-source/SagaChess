import React, { useMemo, useState } from 'react';
import { ArrowRight, Clock, Cpu, Flame, History, RotateCcw, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Board2D } from '../components/Board2D';
import { Layout } from '../components/Layout';
import { useApp } from '../context/AppContext';
import {
  BOT_CONFIGS,
  BOT_TIME_CONTROLS,
  BotStrength,
  GameMode,
  PASS_TIME_CONTROLS,
  SideChoice,
} from '../engine/types';
import { getHoursLeftToday, isStreakAtRisk } from '../mobile/streakNotifications';
import { getDisplayStreak } from '../engine/streak';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 1 1';

export const NewGamePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    openAuthModal,
    settings,
    updateSettings,
    profile,
    history,
    setActiveConfig,
    setReviewGameTarget,
  } = useApp();

  const [mode, setMode] = useState<GameMode>(settings.defaultMode);
  const [strength, setStrength] = useState<BotStrength>(settings.defaultBotStrength);
  const [side, setSide] = useState<SideChoice>(settings.defaultSide);
  const [botTcId, setBotTcId] = useState<string>(settings.defaultBotTimeControl);
  const [passTcId, setPassTcId] = useState<string>(settings.defaultPassTimeControl);

  const timeControls = mode === 'bot' ? BOT_TIME_CONTROLS : PASS_TIME_CONTROLS;
  const activeTcId = mode === 'bot' ? botTcId : passTcId;
  const selectedTc = useMemo(
    () => timeControls.find((t) => t.id === activeTcId) ?? timeControls[0],
    [timeControls, activeTcId]
  );

  const atRisk = isStreakAtRisk(history);
  const hoursLeft = getHoursLeftToday();

  const handleStart = () => {
    updateSettings({
      defaultMode: mode,
      defaultBotStrength: strength,
      defaultSide: side,
      defaultBotTimeControl: botTcId,
      defaultPassTimeControl: passTcId,
    });
    const playerColor =
      mode === 'pass'
        ? 'w'
        : side === 'random'
          ? Math.random() < 0.5
            ? 'w'
            : 'b'
          : side === 'white'
            ? 'w'
            : 'b';
    setActiveConfig({
      mode,
      botStrength: strength,
      playerColor,
      timeControlId: selectedTc.id,
      timeControlLabel: selectedTc.label,
      initialSeconds: selectedTc.initialSeconds,
      incrementSeconds: selectedTc.incrementSeconds,
    });
    setReviewGameTarget(null);
    navigate('/play');
  };

  const previewOrientation = side === 'black' && mode === 'bot' ? 'black' : 'white';

  return (
    <Layout badge="NEW GAME" backTo="/" backLabel="Back to home">
      <div className="mx-auto w-full max-w-6xl px-3 py-3 sm:px-6 sm:py-5 lg:py-7">
        {/* Optional compact streak-ending reminder strip in final hours of the day */}
        {atRisk && (
          <div className="mb-2.5 flex items-center justify-center gap-1.5 rounded-xl border border-red-500/35 bg-red-500/12 px-3 py-1.5 text-[11px] font-medium text-red-100">
            <Flame className="h-3.5 w-3.5 shrink-0 fill-red-500 text-red-400" />
            <span>
              {getDisplayStreak(profile) > 0
                ? <>Play one quick match in the next {hoursLeft}h to light your flame &amp; save your <strong>{getDisplayStreak(profile)}-day streak</strong>!</>
                : <>Play one quick match in the next {hoursLeft}h to light up your daily streak flame!</>}
            </span>
          </div>
        )}

        {/* Board at TOP on mobile (order-1), right column on desktop (lg:order-2), left in landscape */}
        <div className="setup-grid grid gap-3 lg:grid-cols-12 lg:items-start lg:gap-6">
          {/* Board Preview */}
          <div className="setup-board-col order-1 flex min-w-0 flex-col items-center lg:order-2 lg:col-span-5">
            <div className="w-full rounded-2xl border border-white/10 bg-surface/90 p-2.5 sm:p-4">
              <div className="mb-2 flex items-center justify-between gap-2 px-0.5 text-[11px] text-ink-muted">
                <span className="truncate font-medium text-ink/90">
                  {mode === 'bot'
                    ? `Gambit Bot · ${BOT_CONFIGS[strength].name} (${BOT_CONFIGS[strength].rating})`
                    : 'Player 2 · Black'}
                </span>
                <span className="shrink-0 rounded bg-black/35 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                  {selectedTc.shortLabel}
                </span>
              </div>

              {/* Compact centered square board on mobile so options + Play now fit above the fold */}
              <div className="setup-board-inner mx-auto w-full max-w-[232px] sm:max-w-[270px] lg:max-w-none">
                <Board2D
                  fen={START_FEN}
                  orientation={previewOrientation}
                  themeId={settings.boardTheme}
                  pieceStyle={settings.pieceStyle}
                  showCoordinates={settings.showCoordinates}
                  interactive={false}
                />
              </div>

              <div className="mt-2 hidden items-center justify-between text-xs text-ink-muted lg:flex">
                <span>
                  {profile.name} · <strong className="text-accent">{profile.rating}</strong>
                </span>
                <span>{previewOrientation === 'black' ? 'Black' : 'White'} bottom</span>
              </div>
            </div>

            {/* Desktop profile summary card */}
            <div className="setup-desktop-profile mt-4 hidden w-full rounded-2xl border border-white/10 bg-surface/90 p-4 lg:block">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-display text-lg font-semibold text-ink">{profile.name}</p>
                  <p className="text-xs text-ink-muted">
                    {profile.wins}W · {profile.draws}D · {profile.losses}L · Peak {profile.highestRating}
                  </p>
                </div>
                <Link
                  to="/profile"
                  className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-ink transition hover:border-accent/50 hover:text-accent"
                >
                  Profile
                </Link>
              </div>
            </div>
          </div>

          {/* Compressed Setup Options (BELOW board on mobile, LEFT on desktop, RIGHT in landscape) */}
          <div className="setup-options-col order-2 flex min-w-0 flex-col gap-2.5 lg:order-1 lg:col-span-7 lg:gap-3.5">
            {/* Title shown on desktop only so mobile stays ultra-compact above the fold */}
            <div className="setup-desktop-title hidden lg:block">
              <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                Take a seat at the board.
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                Pick your mode, rival, and clock — and jump straight into your next match.
              </p>
            </div>

            {/* Game Mode — Compact segmented bar */}
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/10 bg-surface/90 p-1">
              <button
                type="button"
                onClick={() => setMode('bot')}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition sm:h-10 sm:text-sm ${
                  mode === 'bot'
                    ? 'bg-accent text-accent-ink shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Cpu className="h-3.5 w-3.5" />
                Play the bot
              </button>
              <button
                type="button"
                onClick={() => setMode('pass')}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition sm:h-10 sm:text-sm ${
                  mode === 'pass'
                    ? 'bg-accent text-accent-ink shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                Pass &amp; play
              </button>
            </div>

            {/* Bot Strength — Compact 4-column pill row */}
            {mode === 'bot' && (
              <div className="rounded-xl border border-white/10 bg-surface/90 p-2 sm:p-3">
                <div className="grid grid-cols-4 gap-1.5">
                  {(Object.keys(BOT_CONFIGS) as BotStrength[]).map((key) => {
                    const cfg = BOT_CONFIGS[key];
                    const selected = strength === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setStrength(key)}
                        className={`flex flex-col items-center justify-center rounded-lg border px-1 py-1.5 text-center transition sm:py-2 ${
                          selected
                            ? 'border-accent/80 bg-accent/15 text-ink'
                            : 'border-white/10 bg-canvas/50 text-ink-muted hover:border-white/25 hover:text-ink'
                        }`}
                      >
                        <span className="text-[11.5px] font-semibold leading-tight sm:text-xs">
                          {key === 'grandmaster' ? (
                            <>
                              <span className="sm:hidden">GM</span>
                              <span className="hidden sm:inline">{cfg.name}</span>
                            </>
                          ) : (
                            cfg.name
                          )}
                        </span>
                        <span className="font-mono text-[10px] font-semibold text-accent">
                          {cfg.rating}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Time Control — Single-line scrollable row on mobile, wrapped on desktop */}
            <div className="rounded-xl border border-white/10 bg-surface/90 px-2.5 py-2 sm:p-3">
              <div className="mb-1.5 flex items-center justify-between gap-2 text-[10.5px] text-ink-muted">
                <span className="flex items-center gap-1 font-semibold uppercase tracking-wider">
                  <Clock className="h-3 w-3" />
                  Clock
                </span>
                <span className="truncate">{selectedTc.description}</span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-wrap lg:overflow-visible">
                {timeControls.map((tc) => {
                  const selected = tc.id === activeTcId;
                  return (
                    <button
                      key={tc.id}
                      type="button"
                      onClick={() => (mode === 'bot' ? setBotTcId(tc.id) : setPassTcId(tc.id))}
                      className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[11.5px] font-semibold whitespace-nowrap transition ${
                        selected
                          ? 'border-accent/70 bg-accent/15 text-accent'
                          : 'border-white/10 bg-canvas/50 text-ink-muted hover:border-white/25 hover:text-ink'
                      }`}
                    >
                      {tc.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Side — Compact 3-column chips */}
            {mode === 'bot' ? (
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-surface/90 p-2 sm:p-2.5">
                {([
                  { id: 'white', label: 'White', icon: '♔' },
                  { id: 'random', label: 'Random', icon: '◩' },
                  { id: 'black', label: 'Black', icon: '♚' },
                ] as const).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSide(opt.id)}
                    className={`flex h-9 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition sm:h-10 ${
                      side === opt.id
                        ? 'border-accent/80 bg-accent/15 text-ink'
                        : 'border-white/10 bg-canvas/50 text-ink-muted hover:border-white/25 hover:text-ink'
                    }`}
                  >
                    <span className="text-sm">{opt.icon}</span>
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex h-11 items-center justify-between rounded-xl border border-white/10 bg-surface/90 px-4 text-xs">
                <span>♔ Player 1 · <strong>White</strong></span>
                <span className="text-ink-muted">vs</span>
                <span>♚ Player 2 · <strong>Black</strong></span>
              </div>
            )}

            {/* Primary Play Now CTA — right on the first screen without scrolling! */}
            <button
              type="button"
              onClick={handleStart}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent text-sm font-semibold text-accent-ink shadow-lg shadow-accent/25 transition hover:bg-accent-hover active:scale-[0.99] sm:text-base"
            >
              Play now
              <ArrowRight className="h-4 w-4" />
            </button>

            {!user && (
              <p className="text-center text-[11px] text-ink-muted">
                Playing as guest ·{' '}
                <button
                  type="button"
                  onClick={() =>
                    openAuthModal('Log in or sign up to save your rating, games, and daily streak.')
                  }
                  className="font-semibold text-accent hover:underline"
                >
                  Log in to save progress
                </button>
              </p>
            )}
          </div>
        </div>

        {/* Game History (below the fold) */}
        <section className="mt-8 rounded-2xl border border-white/10 bg-surface/90 p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
              <History className="h-5 w-5 text-accent" />
              Game history
            </h2>
            <span className="font-mono text-xs text-ink-muted">
              {history.length} saved
            </span>
          </div>

          {history.length === 0 ? (
            <p className="text-sm text-ink-muted">
              No finished games yet. Play your first match and every result, rating shift, and full move review lands here.
            </p>
          ) : (
            <div className="divide-y divide-white/5">
              {history.slice(0, 6).map((g) => (
                <div
                  key={g.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex h-7 w-14 items-center justify-center rounded-md font-mono text-[11px] font-bold uppercase ${
                        g.result === 'win'
                          ? 'bg-accent/20 text-accent'
                          : g.result === 'loss'
                            ? 'bg-red-500/20 text-red-400'
                            : 'bg-white/10 text-ink-muted'
                      }`}
                    >
                      {g.result}
                    </span>
                    <div>
                      <p className="font-medium text-ink">
                        vs {g.opponentName}{' '}
                        {g.opponentRating && (
                          <span className="font-mono text-xs text-ink-muted">
                            ({g.opponentRating})
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {g.openingName} · {g.timeControlLabel} · {g.movesCount} moves
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {g.mode === 'bot' && (
                      <span
                        className={`font-mono text-xs font-semibold ${
                          g.ratingDelta > 0
                            ? 'text-accent'
                            : g.ratingDelta < 0
                              ? 'text-red-400'
                              : 'text-ink-muted'
                        }`}
                      >
                        {g.ratingDelta > 0 ? `+${g.ratingDelta}` : g.ratingDelta}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setReviewGameTarget(g);
                        navigate('/play');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-xs font-medium text-ink transition hover:border-accent/50 hover:text-accent"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Review
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
};
