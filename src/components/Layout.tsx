import React from 'react';
import {
  ChevronLeft,
  Flame,
  Home,
  Info,
  LogIn,
  Settings,
  Swords,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { getDisplayStreak, isFlameLitToday } from '../engine/streak';
import { isAppShell } from '../mobile/nativeBridge';
import { AnimatedBackground } from './AnimatedBackground';
import { Avatar } from './Avatar';

interface LayoutProps {
  badge: string;
  backTo?: string;
  backLabel?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: string;
  hideAppNav?: boolean;
  showWebNav?: boolean;
}

export const GambitLogo: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <path
      fill="#81B64C"
      d="M23.2 25.5H9.3v-2.2l2.1-2.1c-2-1.1-2.9-3.2-2.2-5.7l1.3-4.1c-.9-.3-1.6-1-1.7-1.9.8-.4 1.7-.5 2.5-.3.8-1.8 2.4-3 4.3-3.3l-.3-2.3 2.7 2c3.2.6 5.4 3.5 5.4 6.8 0 1.6-.3 3.5-.9 5.7l-1.7 3.1 1.7 2.1v2.2z"
    />
    <circle cx="15.2" cy="11.2" r="1.2" fill="#16240E" />
  </svg>
);

export const Layout: React.FC<LayoutProps> = ({
  badge,
  backTo,
  backLabel = 'Back',
  rightSlot,
  children,
  maxWidth = 'max-w-7xl',
  hideAppNav = false,
  showWebNav = false,
}) => {
  const { settings, updateSettings, profile, user, openAuthModal, openStreakModal } = useApp();
  const location = useLocation();
  const appMode = isAppShell();
  const showBottomTabs = appMode && !hideAppNav;
  const streakCount = getDisplayStreak(profile);
  const flameLit = isFlameLitToday(profile);

  return (
    <div className="relative min-h-screen w-full max-w-full overflow-x-clip bg-canvas text-ink">
      <AnimatedBackground />

      <header className="sticky top-0 z-40 w-full border-b border-black/35 bg-surface/95 backdrop-blur-md">
        <div className={`app-header-inner mx-auto flex h-14 w-full ${maxWidth} items-center justify-between gap-2 px-3 sm:px-6`}>
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            {backTo && (
              <Link
                to={backTo}
                title={backLabel}
                aria-label={backLabel}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted transition hover:bg-white/5 hover:text-ink"
              >
                <ChevronLeft className="h-4 w-4" />
              </Link>
            )}
            <Link to="/" className="flex shrink-0 items-center gap-1.5 transition hover:opacity-90 sm:gap-2">
              <GambitLogo className="h-5 w-5 shrink-0 sm:h-6 sm:w-6" />
              <span
                className={`font-display text-base font-semibold tracking-tight text-ink sm:text-lg ${
                  backTo ? 'hidden min-[400px]:inline' : ''
                }`}
              >
                Gambit
              </span>
            </Link>
            <span className="hidden rounded border border-white/10 bg-black/30 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-muted sm:inline-block">
              {badge}
            </span>
          </div>

          {/* Website section navigation (desktop web only — never shown in Android app) */}
          {showWebNav && !appMode && (
            <nav
              aria-label="Site sections"
              className="hidden items-center gap-6 text-xs font-medium text-ink-muted md:flex"
            >
              <a href="#features" className="transition hover:text-ink">
                Features
              </a>
              <a href="#about" className="transition hover:text-ink">
                About
              </a>
              <a href="#download" className="transition hover:text-accent">
                Get App
              </a>
              <a href="#faq" className="transition hover:text-ink">
                FAQ
              </a>
            </nav>
          )}

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {rightSlot ? (
              rightSlot
            ) : (
              <>
                <button
                  type="button"
                  onClick={openStreakModal}
                  className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-xs font-bold transition sm:h-8 ${
                    flameLit
                      ? 'border-red-500/35 bg-red-500/12 text-red-300 hover:border-red-400/55 hover:bg-red-500/20'
                      : 'border-white/12 bg-white/[0.04] text-ink-muted hover:border-white/25 hover:text-ink'
                  }`}
                  title={flameLit ? `${streakCount}-day streak lit!` : 'Play a game today to light your streak flame'}
                  aria-label={`${streakCount} day streak${flameLit ? ', active today' : ', play to light up'}`}
                >
                  <Flame
                    className={`h-3.5 w-3.5 transition ${
                      flameLit
                        ? 'fill-red-500 text-red-400 drop-shadow-[0_0_6px_rgba(239,68,68,0.65)]'
                        : 'fill-transparent text-ink-muted'
                    }`}
                  />
                  <span className="font-mono text-[11px] tabular-nums">{streakCount}</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
                  className="hidden h-7 w-7 items-center justify-center rounded-lg border border-transparent text-ink-muted transition hover:border-white/10 hover:bg-white/5 hover:text-ink sm:flex sm:h-8 sm:w-8"
                  title={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
                  aria-label={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
                >
                  {settings.soundEnabled ? (
                    <Volume2 className="h-4 w-4" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-ink-muted/60" />
                  )}
                </button>
                <Link
                  to="/settings"
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-ink-muted transition hover:border-white/10 hover:bg-white/5 hover:text-ink sm:h-8 sm:w-8"
                  title="Settings"
                  aria-label="Settings"
                >
                  <Settings className="h-4 w-4" />
                </Link>
                {user ? (
                  <Link
                    to="/profile"
                    className="flex h-8 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] pl-1.5 pr-2 text-xs font-medium text-ink transition hover:border-accent/40 hover:bg-white/[0.08]"
                  >
                    <Avatar
                      name={profile.name}
                      avatarUrl={profile.avatarUrl}
                      sizeClass="h-5 w-5"
                      textClass="text-[11px]"
                      roundedClass="rounded-md"
                    />
                    <span className="hidden max-w-[110px] truncate sm:inline">{profile.name}</span>
                    <span className="rounded bg-black/35 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-accent">
                      {profile.rating}
                    </span>
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/profile"
                      title="Profile"
                      aria-label="Profile"
                      className="flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2 text-xs font-medium text-ink transition hover:border-accent/40 hover:bg-white/[0.08]"
                    >
                      <Avatar
                        name={profile.name}
                        avatarUrl={profile.avatarUrl}
                        sizeClass="h-5 w-5"
                        textClass="text-[11px]"
                        roundedClass="rounded-md"
                      />
                      <span className="font-mono text-[11px] font-semibold text-accent">
                        {profile.rating}
                      </span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => openAuthModal()}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-2.5 text-xs font-semibold text-accent-ink transition hover:bg-accent-hover sm:px-3"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      <span>Log in</span>
                    </button>
                  </>
                )}
                {user && (
                  <Link
                    to="/new-game"
                    className="hidden h-8 items-center rounded-lg bg-accent px-3.5 text-xs font-semibold text-accent-ink transition hover:bg-accent-hover sm:inline-flex"
                  >
                    Play
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      </header>

      <main className={`relative z-10 ${showBottomTabs ? 'app-main-with-tabs pb-24' : ''}`}>{children}</main>

      {/* Native Android App / Installed App Bottom Navigation Bar */}
      {showBottomTabs && (
        <nav
          aria-label="App navigation"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#1f1d1a]/95 backdrop-blur-lg"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="app-bottom-nav-inner mx-auto grid h-16 max-w-lg grid-cols-4 items-center px-2">
            {([
              { to: '/', label: 'Home', icon: Home },
              { to: '/new-game', label: 'Play', icon: Swords },
              { to: '/profile', label: 'Profile', icon: User },
              { to: '/about', label: 'About', icon: Info },
            ] as const).map((tab) => {
              const Icon = tab.icon;
              const active = location.pathname === tab.to;
              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10.5px] font-semibold transition ${
                    active ? 'text-accent' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <span
                    className={`flex h-6 w-10 items-center justify-center rounded-full transition sm:h-7 sm:w-11 ${
                      active ? 'bg-accent/15' : 'bg-transparent'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <span className="app-bottom-nav-label">{tab.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
};
