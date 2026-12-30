import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Download,
  Flame,
  Info,
  MessageSquare,
  Palette,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar } from '../components/Avatar';
import { Board3D, InspectedPiece } from '../components/Board3D';
import { FaqAccordion } from '../components/FaqAccordion';
import { GambitLogo, Layout } from '../components/Layout';
import { useApp } from '../context/AppContext';
import {
  ABOUT_HIGHLIGHTS,
  ABOUT_PILLARS,
  ANDROID_APK_URL,
  APP_VERSION,
} from '../data/siteContent';
import { PIECE_EDUCATION, PieceType } from '../engine/types';
import { getDisplayStreak, isFlameLitToday } from '../engine/streak';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { isAppShell } from '../mobile/nativeBridge';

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
  const { settings, profile, user, openAuthModal, openStreakModal } = useApp();
  const { canPromptInstall, installed, promptInstall } = usePwaInstall();
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [introReplayKey, setIntroReplayKey] = useState(0);
  const [inspected, setInspected] = useState<InspectedPiece | null>(null);
  const [installTip, setInstallTip] = useState<string | null>(null);

  const inApp = isAppShell();

  const handleInspect = (info: InspectedPiece | null) => {
    setInspected(info);
    if (info) {
      const idx = SPOTLIGHT_ORDER.findIndex((s) => s.square === info.square);
      if (idx >= 0) setSpotlightIdx(idx);
    }
  };

  const handleWebInstall = async () => {
    const result = await promptInstall();
    if (result === 'accepted') {
      setInstallTip('Gambit Chess has been added to your home screen!');
    } else if (result === 'unavailable') {
      setInstallTip(
        'Open your browser menu and tap "Add to Home screen" or "Install app" to add Gambit right away.'
      );
    }
  };

  const edu = inspected ? PIECE_EDUCATION[inspected.type] : null;

  // =========================================================================
  // ANDROID APP / INSTALLED APP INTERFACE — focused mobile dashboard hub
  // =========================================================================
  if (inApp) {
    return (
      <Layout badge="APP">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-4">
          {/* Compact Greeting + Red Flame Streak Card */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-surface/90 p-3.5 shadow-lg">
            <Link to="/profile" className="flex min-w-0 items-center gap-3">
              <Avatar
                name={profile.name}
                avatarUrl={profile.avatarUrl}
                sizeClass="h-11 w-11"
                textClass="text-xl"
                roundedClass="rounded-xl"
              />
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-semibold leading-tight text-ink">
                  {user ? `Hi, ${profile.name}` : 'Ready to play?'}
                </p>
                <p className="text-xs text-ink-muted">
                  Rating <strong className="font-mono text-accent">{profile.rating}</strong>
                  {!user && ' · Guest'}
                </p>
              </div>
            </Link>

            {(() => {
              const streakCount = getDisplayStreak(profile);
              const flameLit = isFlameLitToday(profile);
              return (
                <button
                  type="button"
                  onClick={openStreakModal}
                  className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition active:scale-95 ${
                    flameLit
                      ? 'border-red-500/40 bg-red-500/14 text-red-200'
                      : 'border-white/15 bg-white/[0.04] text-ink-muted'
                  }`}
                >
                  <Flame
                    className={`h-4 w-4 ${
                      flameLit ? 'fill-red-500 text-red-400' : 'fill-transparent text-ink-muted'
                    }`}
                  />
                  <span className="font-mono">{streakCount}d</span>
                </button>
              );
            })()}
          </div>

          {/* Interactive 3D Board Card */}
          <div className="relative rounded-3xl border border-white/10 bg-surface/50 p-2 backdrop-blur-sm">
            <Board3D
              fen={HERO_FEN}
              mode="inspect"
              themeId={settings.boardTheme}
              reducedMotion={settings.reducedMotion}
              introAnimation
              alwaysPlayIntro
              introReplayKey={introReplayKey}
              onInspectPiece={handleInspect}
              className="aspect-square w-full"
            />

            {inspected && edu && (
              <div className="animate-fade-in mt-2 rounded-2xl border border-white/15 bg-surface/95 p-3 shadow-xl">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                      {inspected.color === 'w' ? 'White' : 'Black'} {edu.name} · {edu.points}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink/90">{edu.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspected(null)}
                    className="rounded p-0.5 text-ink-muted hover:bg-white/10 hover:text-ink"
                    aria-label="Close piece card"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {!inspected && (
              <div className="mt-2 flex items-center justify-center gap-2 pb-1">
                <span className="rounded-full border border-white/10 bg-surface/80 px-3 py-1 text-[10.5px] font-medium text-ink-muted">
                  Drag to spin · Tap any piece
                </span>
                <button
                  type="button"
                  onClick={() => setIntroReplayKey((k) => k + 1)}
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-surface/85 px-2.5 py-1 text-[10.5px] font-medium text-ink"
                >
                  <RotateCcw className="h-3 w-3" /> Replay
                </button>
              </div>
            )}
          </div>

          {/* Primary Play Action */}
          <Link
            to="/play"
            className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-accent py-3.5 text-base font-semibold text-accent-ink shadow-lg shadow-accent/25 transition active:scale-[0.99]"
          >
            Quick Play
            <ArrowRight className="h-4 w-4" />
          </Link>

          {/* 2x2 App Shortcut Grid */}
          <div className="grid grid-cols-2 gap-3">
            <Link
              to="/new-game"
              className="flex flex-col gap-1.5 rounded-2xl border border-white/10 bg-surface/90 p-4 transition hover:border-accent/40"
            >
              <Cpu className="h-5 w-5 text-accent" />
              <span className="text-sm font-semibold text-ink">New Match</span>
              <span className="text-[11px] text-ink-muted">Rivals &amp; Pass &amp; Play</span>
            </Link>
            <Link
              to="/settings"
              className="flex flex-col gap-1.5 rounded-2xl border border-white/10 bg-surface/90 p-4 transition hover:border-accent/40"
            >
              <Palette className="h-5 w-5 text-accent" />
              <span className="text-sm font-semibold text-ink">Customize</span>
              <span className="text-[11px] text-ink-muted">Themes, pieces &amp; sound</span>
            </Link>
            <Link
              to="/profile"
              className="flex flex-col gap-1.5 rounded-2xl border border-white/10 bg-surface/90 p-4 transition hover:border-accent/40"
            >
              <Trophy className="h-5 w-5 text-amber-400" />
              <span className="text-sm font-semibold text-ink">Profile</span>
              <span className="text-[11px] text-ink-muted">Avatar, stats &amp; history</span>
            </Link>
            <Link
              to="/about"
              className="flex flex-col gap-1.5 rounded-2xl border border-white/10 bg-surface/90 p-4 transition hover:border-accent/40"
            >
              <Info className="h-5 w-5 text-accent" />
              <span className="text-sm font-semibold text-ink">About Gambit</span>
              <span className="text-[11px] text-ink-muted">Guide, FAQ &amp; v{APP_VERSION}</span>
            </Link>
          </div>

          {!user && (
            <button
              type="button"
              onClick={() =>
                openAuthModal('Log in or sign up to keep your rating, games, and daily flame saved.')
              }
              className="rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-100 transition hover:bg-amber-500/15"
            >
              Playing as guest ·{' '}
              <span className="font-semibold text-white underline underline-offset-2">
                Log in to save progress
              </span>
            </button>
          )}
        </div>
      </Layout>
    );
  }

  // =========================================================================
  // WEBSITE INTERFACE — full professional showcase, download, About & FAQ
  // =========================================================================
  return (
    <Layout badge="3D BOARD" showWebNav>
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
              <a
                href="#download"
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-accent/35 bg-accent/10 px-4 text-sm font-medium text-accent transition hover:bg-accent/20"
              >
                <Download className="h-4 w-4" />
                Get App
              </a>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-muted sm:mt-8">
              <span>• 3D &amp; Classic 2D boards</span>
              <span>• 4 rival levels</span>
              <span>• Start at 700 rating</span>
            </div>
          </div>

          {/* Right 3D Interactive Board */}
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
      <section id="features" className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6">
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
      </section>

      {/* About Section */}
      <section
        id="about"
        className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:py-20"
      >
        <div className="overflow-hidden rounded-3xl border border-white/10 bg-surface/90 p-6 shadow-xl sm:p-10 lg:p-12">
          <div className="grid items-start gap-10 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-5">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
                About Gambit
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
                Chess designed for{' '}
                <span className="text-accent">focus and craft.</span>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
                Gambit blends the warmth of a classic wooden board with crisp modern analysis.
                Whether you want a calm five-minute match over coffee, a rated climb from 700,
                or a deeper understanding of every turning point, everything sits right at your
                fingertips.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                {ABOUT_HIGHLIGHTS.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-white/[0.08] bg-[#1a1815] px-4 py-3.5"
                  >
                    <p className="font-mono text-xl font-bold text-accent">{item.stat}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid min-w-0 gap-4 lg:col-span-7">
              {ABOUT_PILLARS.map((pillar, i) => {
                const Icon = i === 0 ? Sparkles : i === 1 ? Trophy : ShieldCheck;
                return (
                  <div
                    key={pillar.title}
                    className="flex items-start gap-4 rounded-2xl border border-white/[0.08] bg-[#1a1815]/85 p-5 transition hover:border-accent/35"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-xl font-semibold text-ink">
                        {pillar.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                        {pillar.body}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Direct Android App Download & Web Install Section */}
      <section
        id="download"
        className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:py-20"
      >
        <div
          className="relative overflow-hidden rounded-3xl border border-accent/30 p-6 shadow-2xl sm:p-10 lg:p-12"
          style={{
            background:
              'radial-gradient(circle at 85% 20%, rgba(129,182,76,0.22), transparent 55%), linear-gradient(135deg, #2b2722 0%, #1e1c18 100%)',
          }}
        >
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-accent/35 bg-accent/12 px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] text-accent">
                <Smartphone className="h-3.5 w-3.5" />
                Play on mobile
              </span>
              <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
                Get the Gambit Android app.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted sm:text-[15px]">
                Enjoy a dedicated mobile interface with bottom tab navigation, quick match
                launch, red flame daily streak reminders, and smooth haptic feedback on every
                move — free and direct from our website.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href={ANDROID_APK_URL}
                  download="GambitChess.apk"
                  className="inline-flex h-12 items-center gap-2 rounded-xl bg-accent px-6 text-sm font-semibold text-accent-ink shadow-lg shadow-accent/25 transition hover:bg-accent-hover"
                >
                  <Download className="h-4 w-4" />
                  Download for Android
                </a>
                <button
                  type="button"
                  onClick={() => void handleWebInstall()}
                  className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/15 bg-black/25 px-5 text-sm font-medium text-ink transition hover:border-white/30 hover:bg-white/10"
                >
                  {installed ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-accent" />
                      Installed
                    </>
                  ) : (
                    <>
                      <Smartphone className="h-4 w-4 text-accent" />
                      {canPromptInstall ? 'Install App' : 'Add to Home Screen'}
                    </>
                  )}
                </button>
              </div>

              {installTip && (
                <p className="mt-3 max-w-lg rounded-xl border border-accent/30 bg-accent/10 px-3.5 py-2 text-xs text-[#c8ee9e]">
                  {installTip}
                </p>
              )}

              <p className="mt-4 text-xs text-ink-muted">
                Version {APP_VERSION} · Free download · Updates automatically when you open the app
              </p>
            </div>

            {/* 3-Step Quick Install Card */}
            <div className="min-w-0 rounded-2xl border border-white/10 bg-[#181613]/90 p-5 lg:col-span-5">
              <p className="mb-3.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.2em] text-accent">
                Install in 3 easy steps
              </p>
              <ol className="space-y-3.5">
                {[
                  {
                    step: '1',
                    title: 'Tap Download for Android',
                    desc: 'The Gambit installer saves straight to your phone in seconds.',
                  },
                  {
                    step: '2',
                    title: 'Open the downloaded file',
                    desc: 'If prompted, allow installs from your browser, then tap Install.',
                  },
                  {
                    step: '3',
                    title: 'Launch & sign in',
                    desc: 'Log in to keep your 700+ rating, games, and daily flame synced.',
                  },
                ].map((item) => (
                  <li key={item.step} className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/20 font-mono text-xs font-bold text-accent">
                      {item.step}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">{item.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                        {item.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Frequently Asked Questions Section */}
      <section
        id="faq"
        className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6 lg:py-20"
      >
        <div className="mb-8 text-center">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
            FAQ
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Frequently asked questions
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl text-sm text-ink-muted sm:text-[15px]">
            Quick answers about ratings, accounts, daily streaks, game review, and our Android app.
          </p>
        </div>
        <FaqAccordion />
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6">
        <div className="flex flex-col items-center rounded-3xl border border-white/10 bg-surface/90 px-6 py-14 text-center shadow-xl">
          <h2 className="font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
            Your move.
          </h2>
          <p className="mt-3 max-w-md text-sm text-ink-muted sm:text-base">
            Play instantly as a guest, or sign in free to save your rating, games, daily streak, and profile picture. New players start at 700.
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

      {/* Professional Website Footer */}
      <footer className="border-t border-white/[0.08] bg-[#1a1815]/95">
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2 lg:col-span-1">
              <div className="flex items-center gap-2">
                <GambitLogo className="h-6 w-6" />
                <span className="font-display text-lg font-semibold text-ink">Gambit Chess</span>
              </div>
              <p className="mt-3 max-w-xs text-xs leading-relaxed text-ink-muted">
                A modern chess experience with 3D &amp; 2D boards, smart rivals, instant move review, daily flame streaks, and a dedicated Android app.
              </p>
            </div>

            <div>
              <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
                Play
              </p>
              <ul className="space-y-2 text-xs text-ink/80">
                <li><Link to="/play" className="hover:text-accent">Quick play</Link></li>
                <li><Link to="/new-game" className="hover:text-accent">New game setup</Link></li>
                <li><Link to="/profile" className="hover:text-accent">Player profile</Link></li>
                <li><Link to="/settings" className="hover:text-accent">Board settings</Link></li>
              </ul>
            </div>

            <div>
              <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
                Explore
              </p>
              <ul className="space-y-2 text-xs text-ink/80">
                <li><a href="#features" className="hover:text-accent">Features</a></li>
                <li><a href="#about" className="hover:text-accent">About Gambit</a></li>
                <li><a href="#faq" className="hover:text-accent">FAQ</a></li>
                <li><Link to="/about" className="hover:text-accent">About page</Link></li>
              </ul>
            </div>

            <div>
              <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
                Mobile App
              </p>
              <p className="text-xs leading-relaxed text-ink-muted">
                Play smoothly on Android with automatic updates.
              </p>
              <a
                href={ANDROID_APK_URL}
                download="GambitChess.apk"
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-accent/40 bg-accent/12 px-3.5 py-2 text-xs font-semibold text-accent transition hover:bg-accent/20"
              >
                <Download className="h-3.5 w-3.5" />
                Download Android App
              </a>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-6 text-[11px] text-ink-muted">
            <span>© {new Date().getFullYear()} Gambit Chess. All rights reserved.</span>
            <span>Version {APP_VERSION} · Web &amp; Android</span>
          </div>
        </div>
      </footer>
    </Layout>
  );
};
