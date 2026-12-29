import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Flame,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { FaqAccordion } from '../components/FaqAccordion';
import { GambitLogo, Layout } from '../components/Layout';
import {
  ABOUT_HIGHLIGHTS,
  ABOUT_PILLARS,
  APP_VERSION,
} from '../data/siteContent';
import { isAppShell } from '../mobile/nativeBridge';

export const AboutPage: React.FC = () => {
  const inApp = isAppShell();
  const [legalOpen, setLegalOpen] = useState<'terms' | 'privacy' | null>(null);

  return (
    <Layout
      badge="ABOUT"
      backTo={inApp ? undefined : '/'}
      backLabel="Back to home"
      maxWidth="max-w-4xl"
    >
      <div className="mx-auto w-full max-w-4xl px-4 py-7 sm:px-6 lg:py-10">
        {/* Hero Brand Card */}
        <section
          className="relative overflow-hidden rounded-3xl border border-accent/25 bg-surface/95 p-6 shadow-xl sm:p-8"
          style={{
            background:
              'radial-gradient(circle at 12% 0%, rgba(129,182,76,0.18), transparent 55%), linear-gradient(180deg, #2b2722 0%, #23201c 100%)',
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 -top-6 h-44 w-44 rotate-12 opacity-[0.07]"
            style={{
              backgroundImage:
                'linear-gradient(45deg, #e8e6e3 25%, transparent 25%), linear-gradient(-45deg, #e8e6e3 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e8e6e3 75%), linear-gradient(-45deg, transparent 75%, #e8e6e3 75%)',
              backgroundSize: '30px 30px',
              backgroundPosition: '0 0, 0 15px, 15px -15px, -15px 0',
              maskImage: 'radial-gradient(circle at center, black 35%, transparent 80%)',
              WebkitMaskImage: 'radial-gradient(circle at center, black 35%, transparent 80%)',
            }}
          />

          <div className="relative flex flex-wrap items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-accent/35 bg-accent/12 shadow-[0_0_28px_rgba(129,182,76,0.22)]">
              <GambitLogo className="h-9 w-9" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                  Gambit Chess
                </h1>
                <span className="rounded-full border border-accent/35 bg-accent/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-accent">
                  v{APP_VERSION}
                </span>
              </div>
              <p className="mt-1 text-sm text-ink-muted">
                Every move, crafted for focus, learning, and mastery.
              </p>
            </div>
          </div>

          <p className="relative mt-5 max-w-2xl text-sm leading-relaxed text-ink/85 sm:text-[15px]">
            Gambit was created to make classic chess feel warm, tactile, and inviting — whether
            you are learning how each piece moves for the very first time or sharpening endgames
            against a grandmaster rival.
          </p>

          <div className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {ABOUT_HIGHLIGHTS.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-white/[0.08] bg-[#1a1815]/80 px-3.5 py-3 text-center"
              >
                <p className="font-mono text-lg font-bold text-accent sm:text-xl">{item.stat}</p>
                <p className="mt-0.5 text-[11px] text-ink-muted">{item.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Three Pillars */}
        <section className="mt-6 grid gap-4 md:grid-cols-3">
          {ABOUT_PILLARS.map((pillar, i) => {
            const Icon = i === 0 ? Sparkles : i === 1 ? Trophy : ShieldCheck;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl border border-white/10 bg-surface/90 p-5"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="font-display text-xl font-semibold text-ink">{pillar.title}</h2>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted sm:text-[13px]">
                  {pillar.body}
                </p>
              </div>
            );
          })}
        </section>

        {/* Feature Checklist Strip */}
        <section className="mt-6 rounded-2xl border border-white/10 bg-surface/90 p-5">
          <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
            What&apos;s inside
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { icon: Sparkles, label: 'Interactive 3D & Classic 2D boards with 4 themes' },
              { icon: Trophy, label: 'Start at 700 rating and climb across 4 rival tiers' },
              { icon: MessageSquare, label: 'Personal Coach & full move-by-move Game Review' },
              { icon: Flame, label: 'Red flame daily streaks to build your chess habit' },
            ].map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.label}
                  className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-[#1b1916] px-3.5 py-3 text-xs text-ink/90 sm:text-[13px]"
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      row.icon === Flame ? 'fill-red-500 text-red-400' : 'text-accent'
                    }`}
                  />
                  <span>{row.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* FAQ inside About tab */}
        <section className="mt-8">
          <div className="mb-4">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
              Questions &amp; Answers
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-ink sm:text-3xl">
              Frequently asked questions
            </h2>
          </div>
          <FaqAccordion compact />
        </section>

        {/* Terms & Privacy Accordion Cards */}
        <section className="mt-8 space-y-2.5">
          {([
            {
              id: 'terms',
              title: 'Terms of Service',
              body: 'Gambit is built for personal chess play, learning, and game review. Please choose a respectful display name and profile picture. You can delete saved games or stop using your account at any time.',
            },
            {
              id: 'privacy',
              title: 'Privacy Policy',
              body: 'When you sign in, we store only what belongs to your chess profile: display name, chosen profile picture, rating, daily streak, preferences, and saved games. Your data stays private to your account and is never sold to third parties.',
            },
          ] as const).map((doc) => {
            const open = legalOpen === doc.id;
            return (
              <div
                key={doc.id}
                className="overflow-hidden rounded-2xl border border-white/10 bg-surface/85"
              >
                <button
                  type="button"
                  onClick={() => setLegalOpen(open ? null : doc.id)}
                  className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-medium text-ink"
                >
                  <span>{doc.title}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-ink-muted transition-transform ${
                      open ? 'rotate-180 text-accent' : ''
                    }`}
                  />
                </button>
                {open && (
                  <p className="border-t border-white/[0.06] px-4 py-3 text-xs leading-relaxed text-ink-muted">
                    {doc.body}
                  </p>
                )}
              </div>
            );
          })}
        </section>

        {/* CTA Footer */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-surface/90 p-5">
          <div>
            <p className="font-display text-lg font-semibold text-ink">Ready for your next move?</p>
            <p className="text-xs text-ink-muted">
              Gambit Chess v{APP_VERSION} · Automatic updates enabled
            </p>
          </div>
          <Link
            to="/new-game"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-5 text-xs font-semibold text-accent-ink transition hover:bg-accent-hover"
          >
            Play now
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </Layout>
  );
};
