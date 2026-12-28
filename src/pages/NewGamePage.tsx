import React, { useMemo, useState } from 'react';
import { ArrowRight, Clock, Cpu, History, RotateCcw, Users } from 'lucide-react';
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

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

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

  const handleStart = () => {
    // Persist user choices as defaults so reloads & direct /play honor them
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
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-7">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Setup Form */}
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-7">
            <div>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                Take a seat at the board.
              </h1>
              <p className="mt-1.5 text-sm text-ink-muted">
                Pick your mode, rival, and clock — and jump straight into your next match.
              </p>
              {!user && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
                  <span>Playing as guest — log in to save your rating and game history.</span>
                  <button
                    type="button"
                    onClick={() => openAuthModal('Log in or sign up to save your rating, games, and profile picture.')}
                    className="shrink-0 font-semibold text-amber-100 underline underline-offset-2 hover:text-white"
                  >
                    Log in
                  </button>
                </div>
              )}
            </div>

            {/* Game Mode */}
            <div className="rounded-2xl border border-white/10 bg-surface/90 p-5">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Game mode
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setMode('bot')}
                  className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                    mode === 'bot'
                      ? 'border-accent/70 bg-accent/10'
                      : 'border-white/10 bg-canvas/50 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <Cpu className={`h-4 w-4 ${mode === 'bot' ? 'text-accent' : 'text-ink-muted'}`} />
                    Play the bot
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    An adaptive opponent that answers every move.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('pass')}
                  className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                    mode === 'pass'
                      ? 'border-accent/70 bg-accent/10'
                      : 'border-white/10 bg-canvas/50 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <Users className={`h-4 w-4 ${mode === 'pass' ? 'text-accent' : 'text-ink-muted'}`} />
                    Pass &amp; play
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    Two players on one board — unrated.
                  </p>
                </button>
              </div>
            </div>

            {/* Bot Strength */}
            {mode === 'bot' && (
              <div className="rounded-2xl border border-white/10 bg-surface/90 p-5">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Bot strength
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {(Object.keys(BOT_CONFIGS) as BotStrength[]).map((key) => {
                    const cfg = BOT_CONFIGS[key];
                    const selected = strength === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setStrength(key)}
                        className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                          selected
                            ? 'border-accent/70 bg-accent/10'
                            : 'border-white/10 bg-canvas/50 hover:border-white/25'
                        }`}
                      >
                        <span className="text-sm font-semibold text-ink">{cfg.name}</span>
                        <span className="font-mono text-[11px] font-semibold text-accent">
                          {cfg.rating}
                        </span>
                        <span className="mt-1 text-[11px] leading-tight text-ink-muted">
                          {cfg.tagline}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Time Control */}
            <div className="rounded-2xl border border-white/10 bg-surface/90 p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  <Clock className="h-3.5 w-3.5" />
                  Time control
                </p>
                <span className="text-xs text-ink-muted">{selectedTc.description}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {timeControls.map((tc) => {
                  const selected = tc.id === activeTcId;
                  return (
                    <button
                      key={tc.id}
                      type="button"
                      onClick={() => (mode === 'bot' ? setBotTcId(tc.id) : setPassTcId(tc.id))}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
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

            {/* Side */}
            {mode === 'bot' ? (
              <div className="rounded-2xl border border-white/10 bg-surface/90 p-5">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Your side
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  {([
                    { id: 'white', label: 'White', sub: 'Moves first' },
                    { id: 'random', label: 'Random', sub: 'Coin flip' },
                    { id: 'black', label: 'Black', sub: 'Answers second' },
                  ] as const).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSide(opt.id)}
                      className={`flex flex-col items-center rounded-xl border py-3 px-2 transition ${
                        side === opt.id
                          ? 'border-accent/70 bg-accent/10 text-ink'
                          : 'border-white/10 bg-canvas/50 text-ink-muted hover:border-white/25 hover:text-ink'
                      }`}
                    >
                      <span className="text-lg">
                        {opt.id === 'white' ? '♔' : opt.id === 'black' ? '♚' : '◩'}
                      </span>
                      <span className="text-sm font-semibold">{opt.label}</span>
                      <span className="text-[11px] text-ink-muted">{opt.sub}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-white/10 bg-surface/90 p-5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Players
                </p>
                <div className="flex items-center justify-between text-sm">
                  <span>♔ Player 1 · <strong>White</strong></span>
                  <span className="text-ink-muted">vs</span>
                  <span>♚ Player 2 · <strong>Black</strong></span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleStart}
              className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-accent py-3.5 text-base font-semibold text-accent-ink shadow-lg shadow-accent/20 transition hover:bg-accent-hover"
            >
              Play now
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Right Live Preview */}
          <div className="flex min-w-0 flex-col gap-5 lg:col-span-5">
            <div className="rounded-2xl border border-white/10 bg-surface/90 p-4">
              <div className="mb-3 flex items-center justify-between text-xs text-ink-muted">
                <span>
                  {mode === 'bot'
                    ? `Gambit Bot · ${BOT_CONFIGS[strength].name} (${BOT_CONFIGS[strength].rating})`
                    : 'Player 2 · Black'}
                </span>
                <span className="font-mono text-[11px] uppercase tracking-wider">
                  {selectedTc.shortLabel}
                </span>
              </div>
              <Board2D
                fen={START_FEN}
                orientation={previewOrientation}
                themeId={settings.boardTheme}
                pieceStyle={settings.pieceStyle}
                showCoordinates={settings.showCoordinates}
                interactive={false}
              />
              <div className="mt-3 flex items-center justify-between text-xs text-ink-muted">
                <span>
                  {profile.name} · <strong className="text-accent">{profile.rating}</strong>
                </span>
                <span className="capitalize">
                  {previewOrientation === 'black' ? 'Black' : 'White'} bottom
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-surface/90 p-5">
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
        </div>

        {/* Local Game History */}
        <section className="mt-10 rounded-2xl border border-white/10 bg-surface/90 p-6">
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
