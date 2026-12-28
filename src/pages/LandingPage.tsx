import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Cpu,
  MessageSquare,
  RotateCcw,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Board3D, InspectedPiece } from '../components/Board3D';
import { Layout } from '../components/Layout';
import { useApp } from '../context/AppContext';
import { PIECE_EDUCATION, PieceType } from '../engine/types';

const HERO_FEN = 'rnbqkbnr/pppppppp/8/8/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 1';

const MARQUEE_ITEMS = [
  'FULL RULES',
  'COACH ON CALL',
  'TIMED GAMES',
  'GAME REVIEW',
  'PLAY THE BOT',
  'PASS & PLAY',
  '3D & 2D BOARDS',
  'INSTANT PLAY',
];

const SPOTLIGHT_ORDER: { square: string; type: PieceType; color: 'w' | 'b' }[] = [
  { square: 'c1', type: 'b', color: 'w' },
  { square: 'e4', type: 'p', color: 'w' },
  { square: 'f3', type: 'n', color: 'w' },
];

export const LandingPage: React.FC = () => {
  const { settings } = useApp();
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [introReplayKey, setIntroReplayKey] = useState(0);
  const [inspected, setInspected] = useState<InspectedPiece | null>(null);

  const handleInspect = (info: InspectedPiece | null) => {
    setInspected(info);
    if (info) {
      const idx = SPOTLIGHT_ORDER.findIndex((s) => s.square === info.square);
      if (idx >= 0) setSpotlightIdx(idx);
    }
  };

  const edu = inspected ? PIECE_EDUCATION[inspected.type] : null;

  return (
    <Layout badge="3D BOARD">
      {/* Hero Section */}
      <section className="mx-auto flex min-h-[calc(100svh-3.5rem)] w-full max-w-7xl flex-col justify-center overflow-x-clip px-4 py-8 sm:px-6 lg:py-14">
        <div className="grid w-full items-center gap-8 lg:grid-cols-12 lg:gap-8">
          {/* Left Copy */}
          <div className="flex min-w-0 flex-col items-start lg:col-span-5">
            <span className="mb-4 inline-flex max-w-full items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-accent sm:text-[11px]">
              <Sparkles className="h-3 w-3 shrink-0" />
              Gambit · Play &amp; Master
            </span>
            <h1 className="font-display text-[clamp(2.4rem,10vw,4.5rem)] font-semibold leading-[1.03] tracking-tight text-ink">
              Know every{' '}
              <span className="text-accent">piece.</span>
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-muted sm:mt-5 sm:text-lg">
              Spin the board. Tap a piece. Challenge a smart opponent, review every move with precision, or ask your personal coach why.
            </p>
            <div className="mt-7 flex w-full flex-wrap items-center gap-3 sm:mt-8">
              <Link
                to="/new-game"
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-accent px-6 text-sm font-semibold text-accent-ink shadow-lg shadow-accent/20 transition hover:bg-accent-hover"
              >
                Start a game
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/play"
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/15 bg-surface px-5 text-sm font-medium text-ink transition hover:border-white/30 hover:bg-white/[0.06]"
              >
                Quick play
              </Link>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-muted sm:mt-8">
              <span>• 3D &amp; Classic 2D boards</span>
              <span>• 4 rival levels</span>
              <span>• Ratings &amp; move review</span>
            </div>
          </div>

          {/* Right 3D Interactive Board (floating directly over ambient backdrop — no card background) */}
          <div className="relative min-w-0 w-full lg:col-span-7">
            <div className="relative mx-auto w-full max-w-[660px]">
              <Board3D
                fen={HERO_FEN}
                mode="inspect"
                themeId={settings.boardTheme}
                reducedMotion={settings.reducedMotion}
                introAnimation
                alwaysPlayIntro
                introReplayKey={introReplayKey}
                onInspectPiece={handleInspect}
                className="aspect-square w-full sm:aspect-[11/9]"
              />

              {/* Educational Piece Popover (shown when user taps a piece) */}
              {inspected && edu && (
                <div className="animate-fade-in mt-2 rounded-2xl border border-white/15 bg-surface/92 p-3.5 shadow-xl backdrop-blur-md sm:absolute sm:left-2 sm:top-2 sm:z-20 sm:mt-0 sm:max-w-[260px] sm:bg-surface/88">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                        {inspected.color === 'w' ? 'White' : 'Black'} {edu.name} · {edu.points} ·{' '}
                        {inspected.square.toUpperCase()}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink/90">
                        {edu.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspected(null)}
                      className="rounded p-0.5 text-ink-muted transition hover:bg-white/10 hover:text-ink"
                      aria-label="Close piece card"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      {SPOTLIGHT_ORDER.map((item, idx) => (
                        <button
                          key={item.square}
                          type="button"
                          onClick={() => {
                            setSpotlightIdx(idx);
                            setInspected({
                              square: item.square,
                              type: item.type,
                              color: item.color,
                              legalTargets: [],
                            });
                          }}
                          className={`h-1.5 rounded-full transition-all ${
                            spotlightIdx === idx ? 'w-4 bg-accent' : 'w-1.5 bg-white/25 hover:bg-white/45'
                          }`}
                          aria-label={`Inspect ${item.square}`}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] text-ink-muted">Drag to spin</span>
                  </div>
                </div>
              )}

              {!inspected && (
                <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:absolute sm:bottom-2 sm:left-1/2 sm:mt-0 sm:-translate-x-1/2 sm:flex-nowrap">
                  <span className="pointer-events-none rounded-full border border-white/10 bg-surface/75 px-3 py-1.5 text-center text-[11px] font-medium text-ink-muted backdrop-blur-sm sm:whitespace-nowrap">
                    Drag to orbit · Tap any piece
                  </span>
                  <button
                    type="button"
                    onClick={() => setIntroReplayKey((k) => k + 1)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 bg-surface/80 px-3 py-1.5 text-[11px] font-medium text-ink backdrop-blur-sm transition hover:border-accent/50 hover:text-accent"
                    title="Replay 3D piece placement"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Replay
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Scroll Hint */}
        <div className="mt-10 flex justify-center">
          <a
            href="#features"
            aria-label="Scroll to features"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-surface/70 text-ink-muted transition hover:border-accent/50 hover:text-accent"
          >
            <ChevronDown className="h-4 w-4" />
          </a>
        </div>
      </section>

      {/* Marquee Ticker */}
      <div className="overflow-hidden border-y border-black/40 bg-surface/90 py-3.5">
        <div className="flex w-max animate-marquee items-center gap-8">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span
              key={idx}
              className="flex items-center gap-3 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted"
            >
              <span className="text-accent">♞</span>
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Feature Cards */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-surface/90 p-6 transition hover:border-accent/40">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-accent/15 text-accent">
              <Cpu className="h-5 w-5" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-ink">Pick your rival</h2>
            <p className="mt-1 font-mono text-xs uppercase tracking-wider text-accent">
              Casual · Club · Master · Grandmaster
            </p>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Sharp, responsive opponents that match your pace — from relaxed casual games to tough grandmaster challenges.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-surface/90 p-6 transition hover:border-accent/40">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-accent/15 text-accent">
              <Users className="h-5 w-5" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-ink">Two players</h2>
            <p className="mt-1 font-mono text-xs uppercase tracking-wider text-accent">
              One board, together
            </p>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Play over-the-board Pass &amp; Play with bullet, blitz, rapid, or classic clocks, instant flip, and automatic game saving.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-surface/90 p-6 transition hover:border-accent/40">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-accent/15 text-accent">
              <MessageSquare className="h-5 w-5" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-ink">Coach on call</h2>
            <p className="mt-1 font-mono text-xs uppercase tracking-wider text-accent">
              Ask why after any move
            </p>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted">
              Get instant guidance on threats, hanging pieces, opening plans, and your strongest next move after any turn.
            </p>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="mt-16 flex flex-col items-center rounded-3xl border border-white/10 bg-surface/90 px-6 py-14 text-center shadow-xl">
          <h2 className="font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
            Your move.
          </h2>
          <p className="mt-3 max-w-md text-sm text-ink-muted sm:text-base">
            Play instantly as a guest, or sign in free to save your rating, games, and profile picture. New players start at 700.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/new-game"
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-accent px-7 text-sm font-semibold text-accent-ink transition hover:bg-accent-hover"
            >
              Start a game
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/settings"
              className="inline-flex h-12 items-center rounded-xl border border-white/15 px-5 text-sm font-medium text-ink transition hover:bg-white/5"
            >
              Customize board
            </Link>
          </div>
        </div>
      </section>
    </Layout>
  );
};
