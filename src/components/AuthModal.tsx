import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  Loader2,
  Mail,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  EnabledAuthProviders,
  fetchEnabledAuthProviders,
  supabase,
} from '../lib/supabase';

export interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  contextMessage?: string;
}

type ViewMode = 'providers' | 'email' | 'verify' | 'help' | 'terms' | 'privacy';
type EmailMode = 'signin' | 'signup' | 'forgot';

function friendlyAuthError(raw: string, providerLabel?: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('unsupported provider') || lower.includes('provider is not enabled')) {
    return `${providerLabel ?? 'This'} sign-in is coming soon. Continue with email below to jump right in!`;
  }
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please try again.';
  }
  if (lower.includes('already registered') || lower.includes('user already exists')) {
    return 'An account with this email already exists. Try logging in instead.';
  }
  if (lower.includes('password should be at least')) {
    return 'Please use a password with at least 6 characters.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please check your inbox and confirm your email first.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (lower.includes('valid email') || lower.includes('invalid format')) {
    return 'Please enter a valid email address.';
  }
  return 'Something went wrong. Please try again.';
}

const GambitCrest = () => (
  <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
    <path
      fill="#81B64C"
      d="M23.2 25.5H9.3v-2.2l2.1-2.1c-2-1.1-2.9-3.2-2.2-5.7l1.3-4.1c-.9-.3-1.6-1-1.7-1.9.8-.4 1.7-.5 2.5-.3.8-1.8 2.4-3 4.3-3.3l-.3-2.3 2.7 2c3.2.6 5.4 3.5 5.4 6.8 0 1.6-.3 3.5-.9 5.7l-1.7 3.1 1.7 2.1v2.2z"
    />
    <circle cx="15.2" cy="11.2" r="1.2" fill="#16240E" />
  </svg>
);

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4.01-3.1z"
    />
    <path
      fill="#EA4335"
      d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.61l4.01 3.1C6.23 6.87 8.88 4.76 12 4.76z"
    />
  </svg>
);

const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
    <circle cx="12" cy="12" r="12" fill="#1877F2" />
    <path
      fill="#ffffff"
      d="M15.8 12.6l.4-2.8h-2.7V8c0-.8.4-1.5 1.6-1.5h1.2V4.1s-1.1-.2-2.2-.2c-2.2 0-3.7 1.4-3.7 3.8v2.1H8v2.8h2.4v6.7a9.7 9.7 0 0 0 3.1 0v-6.7h2.3z"
    />
  </svg>
);

const AppleIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-[#f1ede4]" aria-hidden="true">
    <path d="M16.36 12.7c.02 2.26 1.98 3.01 2 3.02-.02.05-.31 1.08-1.03 2.13-.62.91-1.26 1.82-2.28 1.84-1 .02-1.32-.59-2.46-.59s-1.5.57-2.44.61c-.98.04-1.73-.98-2.36-1.88-1.28-1.85-2.26-5.23-.95-7.51.65-1.13 1.82-1.85 3.08-1.87.96-.02 1.87.65 2.46.65.58 0 1.68-.8 2.84-.68.48.02 1.84.19 2.71 1.47-.07.04-1.62.95-1.57 2.81zM14.48 7.36c.52-.63.87-1.5.77-2.36-.75.03-1.66.5-2.19 1.13-.48.55-.9 1.44-.79 2.29.84.07 1.69-.42 2.21-1.06z" />
  </svg>
);

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose, contextMessage }) => {
  const [view, setView] = useState<ViewMode>('providers');
  const [emailMode, setEmailMode] = useState<EmailMode>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [highlightEmail, setHighlightEmail] = useState(false);
  const [providers, setProviders] = useState<EnabledAuthProviders | null>(null);
  const [verifyEmail, setVerifyEmail] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [resendCooldown]);

  useEffect(() => {
    if (open) {
      setView('providers');
      setError(null);
      setSuccess(null);
      setLoading(null);
      setHighlightEmail(false);
      void fetchEnabledAuthProviders(true).then(setProviders);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSocialLogin = async (provider: 'google' | 'facebook' | 'apple', label: string) => {
    setError(null);
    setSuccess(null);
    setLoading(provider);

    try {
      // Preflight check so players NEVER get redirected to a raw "Unsupported provider" JSON page
      const activeProviders = providers ?? (await fetchEnabledAuthProviders(true));
      setProviders(activeProviders);

      if (!activeProviders[provider]) {
        setHighlightEmail(true);
        setError(`${label} sign-in isn't turned on yet. Continue with email below to start right away!`);
        return;
      }

      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (authError) {
        setHighlightEmail(true);
        setError(friendlyAuthError(authError.message, label));
      }
    } catch (err) {
      setError(friendlyAuthError(err instanceof Error ? err.message : '', label));
    } finally {
      setLoading(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Please enter your email address.');
      return;
    }

    setLoading('email');
    try {
      if (emailMode === 'forgot') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: window.location.origin,
        });
        if (resetError) {
          setError(friendlyAuthError(resetError.message));
        } else {
          setSuccess('Password reset link sent. Please check your inbox.');
        }
        return;
      }

      if (password.length < 6) {
        setError('Please enter a password with at least 6 characters.');
        return;
      }

      if (emailMode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: displayName.trim().slice(0, 24) || cleanEmail.split('@')[0] || 'Player',
            },
          },
        });
        if (signUpError) {
          setError(friendlyAuthError(signUpError.message));
        } else if (data.session) {
          onClose();
        } else {
          setVerifyEmail(cleanEmail);
          setResendCooldown(30);
          setSuccess(null);
          setView('verify');
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInError) {
          if (signInError.message.toLowerCase().includes('email not confirmed')) {
            setVerifyEmail(cleanEmail);
            setError('Please verify your email address before logging in.');
            setView('verify');
          } else {
            setError(friendlyAuthError(signInError.message));
          }
        } else {
          onClose();
        }
      }
    } catch (err) {
      setError(friendlyAuthError(err instanceof Error ? err.message : ''));
    } finally {
      setLoading(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="animate-pop-in relative max-h-[calc(100svh-2rem)] w-full max-w-[420px] overflow-y-auto overflow-x-hidden rounded-[26px] border border-accent/25 bg-[#23201c] text-ink shadow-[0_24px_70px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Chess-themed header banner with subtle board squares & sage glow */}
        <div
          className="relative overflow-hidden border-b border-white/[0.08] px-6 pb-5 pt-6 sm:px-7"
          style={{
            background:
              'radial-gradient(circle at 20% 0%, rgba(129,182,76,0.22), transparent 62%), linear-gradient(180deg, #2b2722 0%, #23201c 100%)',
          }}
        >
          {/* Subtle decorative checkered corner motif */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-4 -top-4 h-36 w-36 rotate-12 opacity-[0.07]"
            style={{
              backgroundImage:
                'linear-gradient(45deg, #e8e6e3 25%, transparent 25%), linear-gradient(-45deg, #e8e6e3 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e8e6e3 75%), linear-gradient(-45deg, transparent 75%, #e8e6e3 75%)',
              backgroundSize: '28px 28px',
              backgroundPosition: '0 0, 0 14px, 14px -14px, -14px 0',
              maskImage: 'radial-gradient(circle at center, black 35%, transparent 80%)',
              WebkitMaskImage: 'radial-gradient(circle at center, black 35%, transparent 80%)',
            }}
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in"
            className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-black/25 text-ink-muted transition hover:bg-white/10 hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="relative flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-accent/35 bg-accent/12 shadow-[0_0_24px_rgba(129,182,76,0.22)]">
              <GambitCrest />
            </div>
            <div>
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                Gambit Chess
              </p>
              <p className="text-xs text-ink-muted">Your board, rating &amp; daily streak</p>
            </div>
          </div>

          {view === 'providers' && (
            <div className="relative mt-4">
              <h2
                id="auth-modal-title"
                className="font-display text-[28px] font-semibold leading-[1.1] tracking-tight text-ink sm:text-[31px]"
              >
                Take your seat at the{' '}
                <span className="text-accent">board.</span>
              </h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-ink-muted">
                {contextMessage || 'Log in or create a free account to save every game, rating jump, and daily streak.'}
              </p>
            </div>
          )}

          {view === 'email' && (
            <div className="relative mt-4">
              <h2
                id="auth-modal-title"
                className="font-display text-[26px] font-semibold leading-tight tracking-tight text-ink"
              >
                {emailMode === 'signin'
                  ? 'Welcome back.'
                  : emailMode === 'signup'
                    ? 'Join the club.'
                    : 'Reset your password.'}
              </h2>
              <p className="mt-1.5 text-[13px] text-ink-muted">
                {emailMode === 'signin'
                  ? 'Sign in to load your rating, saved games, and streak.'
                  : emailMode === 'signup'
                    ? 'Start your journey at a 700 rating and build your flame.'
                    : 'Enter your email and we will send a quick reset link.'}
              </p>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-6 sm:p-7">
          {view === 'providers' && (
            <div>
              {/* Chess Club Perks Strip */}
              <div className="mb-5 grid grid-cols-3 gap-2">
                <div className="flex flex-col items-center gap-1 rounded-xl border border-white/[0.08] bg-[#1a1815] px-2 py-2.5 text-center">
                  <Trophy className="h-4 w-4 text-amber-400" />
                  <span className="text-[10.5px] font-semibold text-ink">700 Start</span>
                </div>
                <div className="flex flex-col items-center gap-1 rounded-xl border border-red-500/20 bg-red-500/[0.07] px-2 py-2.5 text-center">
                  <Flame className="h-4 w-4 fill-red-500 text-red-400" />
                  <span className="text-[10.5px] font-semibold text-red-200">Daily Streak</span>
                </div>
                <div className="flex flex-col items-center gap-1 rounded-xl border border-accent/20 bg-accent/[0.07] px-2 py-2.5 text-center">
                  <ShieldCheck className="h-4 w-4 text-accent" />
                  <span className="text-[10.5px] font-semibold text-ink">Saved Games</span>
                </div>
              </div>

              {error && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-100">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={loading !== null}
                  onClick={() => void handleSocialLogin('google', 'Google')}
                  className="relative flex h-[48px] w-full items-center justify-center rounded-xl bg-[#f3efe6] px-4 text-[14px] font-semibold text-[#1c1a17] shadow-sm transition hover:bg-white active:scale-[0.99] disabled:opacity-60"
                >
                  <span className="absolute left-4">
                    {loading === 'google' ? (
                      <Loader2 className="h-5 w-5 animate-spin text-[#1c1a17]" />
                    ) : (
                      <GoogleIcon />
                    )}
                  </span>
                  <span>Continue with Google</span>
                  {providers && !providers.google && (
                    <span className="absolute right-3 rounded-full bg-black/10 px-2 py-0.5 text-[10px] font-semibold text-black/60">
                      Soon
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  disabled={loading !== null}
                  onClick={() => void handleSocialLogin('facebook', 'Facebook')}
                  className="relative flex h-[48px] w-full items-center justify-center rounded-xl border border-white/10 bg-[#2e2a25] px-4 text-[14px] font-semibold text-ink transition hover:border-white/20 hover:bg-[#36312b] active:scale-[0.99] disabled:opacity-60"
                >
                  <span className="absolute left-4">
                    {loading === 'facebook' ? (
                      <Loader2 className="h-5 w-5 animate-spin text-ink" />
                    ) : (
                      <FacebookIcon />
                    )}
                  </span>
                  <span>Continue with Facebook</span>
                  {providers && !providers.facebook && (
                    <span className="absolute right-3 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-ink-muted">
                      Soon
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  disabled={loading !== null}
                  onClick={() => void handleSocialLogin('apple', 'Apple')}
                  className="relative flex h-[48px] w-full items-center justify-center rounded-xl border border-white/10 bg-[#2e2a25] px-4 text-[14px] font-semibold text-ink transition hover:border-white/20 hover:bg-[#36312b] active:scale-[0.99] disabled:opacity-60"
                >
                  <span className="absolute left-4">
                    {loading === 'apple' ? (
                      <Loader2 className="h-5 w-5 animate-spin text-ink" />
                    ) : (
                      <AppleIcon />
                    )}
                  </span>
                  <span>Continue with Apple</span>
                  {providers && !providers.apple && (
                    <span className="absolute right-3 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-ink-muted">
                      Soon
                    </span>
                  )}
                </button>
              </div>

              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/10" />
                <span className="flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.2em] text-ink-muted">
                  <span className="text-accent">♞</span>
                  OR
                </span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              <button
                type="button"
                disabled={loading !== null}
                onClick={() => {
                  setError(null);
                  setSuccess(null);
                  setHighlightEmail(false);
                  setView('email');
                }}
                className={`relative flex h-[48px] w-full items-center justify-center rounded-xl px-4 text-[14px] font-semibold transition active:scale-[0.99] disabled:opacity-60 ${
                  highlightEmail
                    ? 'bg-accent text-accent-ink shadow-lg shadow-accent/25 hover:bg-accent-hover'
                    : 'border border-accent/45 bg-accent/12 text-ink hover:border-accent hover:bg-accent/20'
                }`}
              >
                <span className="absolute left-4">
                  <Mail className={`h-5 w-5 ${highlightEmail ? 'text-accent-ink' : 'text-accent'}`} />
                </span>
                Continue with email
              </button>

              <p className="mt-4 text-center text-[11.5px] text-ink-muted">
                Only signed-in players keep their rating, games, and daily flame.
              </p>

              <div className="mt-4 flex items-center justify-between border-t border-white/[0.08] pt-4 text-[12px]">
                <button
                  type="button"
                  onClick={() => setView('help')}
                  className="font-medium text-accent transition hover:underline"
                >
                  Need help?
                </button>
                <div className="flex items-center gap-3 text-ink-muted">
                  <button
                    type="button"
                    onClick={() => setView('terms')}
                    className="transition hover:text-ink hover:underline"
                  >
                    Terms
                  </button>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => setView('privacy')}
                    className="transition hover:text-ink hover:underline"
                  >
                    Privacy
                  </button>
                </div>
              </div>
            </div>
          )}

          {view === 'email' && (
            <div>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setSuccess(null);
                  setView('providers');
                }}
                className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted transition hover:text-ink"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                All sign-in options
              </button>

              {error && (
                <div className="mb-4 rounded-xl border border-red-400/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                  {error}
                </div>
              )}
              {success && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-accent/35 bg-accent/12 px-3.5 py-2.5 text-xs text-[#c2ec93]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              <form onSubmit={(e) => void handleEmailSubmit(e)} className="space-y-3.5">
                {emailMode === 'signup' && (
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-ink/85">
                      Display name
                    </label>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your player name"
                      maxLength={24}
                      className="h-11 w-full rounded-xl border border-white/12 bg-[#171512] px-3.5 text-sm text-ink placeholder:text-ink-muted/50 outline-none transition focus:border-accent"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink/85">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#171512] px-3.5 text-sm text-ink placeholder:text-ink-muted/50 outline-none transition focus:border-accent"
                  />
                </div>

                {emailMode !== 'forgot' && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-medium text-ink/85">Password</label>
                      {emailMode === 'signin' && (
                        <button
                          type="button"
                          onClick={() => {
                            setError(null);
                            setSuccess(null);
                            setEmailMode('forgot');
                          }}
                          className="text-[11px] font-medium text-accent hover:underline"
                        >
                          Forgot?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className="h-11 w-full rounded-xl border border-white/12 bg-[#171512] pl-3.5 pr-10 text-sm text-ink placeholder:text-ink-muted/50 outline-none transition focus:border-accent"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading !== null}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent text-sm font-semibold text-accent-ink shadow-lg shadow-accent/20 transition hover:bg-accent-hover disabled:opacity-60"
                >
                  {loading === 'email' && <Loader2 className="h-4 w-4 animate-spin" />}
                  {emailMode === 'signin'
                    ? 'Log in'
                    : emailMode === 'signup'
                      ? 'Create free account'
                      : 'Send reset link'}
                </button>
              </form>

              <div className="mt-5 text-center text-xs text-ink-muted">
                {emailMode === 'signin' ? (
                  <>
                    New to Gambit?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setSuccess(null);
                        setEmailMode('signup');
                      }}
                      className="font-semibold text-accent hover:underline"
                    >
                      Sign up free
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setSuccess(null);
                        setEmailMode('signin');
                      }}
                      className="font-semibold text-accent hover:underline"
                    >
                      Log in
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {view === 'verify' && (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-accent/35 bg-accent/15 shadow-[0_0_24px_rgba(129,182,76,0.22)]">
                <Mail className="h-7 w-7 text-accent" />
              </div>
              <h3 className="font-display text-2xl font-semibold text-ink">
                Verify your email
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-muted">
                We sent a verification link to{' '}
                <strong className="break-all text-ink">{verifyEmail || email}</strong>.
                Open your inbox and tap the link to activate your account and save your rating.
              </p>
              <p className="mt-2 text-[11.5px] text-ink-muted/80">
                Didn&apos;t see it? Check your Spam or Promotions folder.
              </p>

              {error && (
                <div className="mt-4 rounded-xl border border-red-400/35 bg-red-500/10 px-3.5 py-2.5 text-left text-xs text-red-200">
                  {error}
                </div>
              )}
              {success && (
                <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-accent/35 bg-accent/12 px-3.5 py-2.5 text-xs text-[#c2ec93]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  disabled={loading !== null || resendCooldown > 0}
                  onClick={() => {
                    void (async () => {
                      const target = (verifyEmail || email).trim();
                      if (!target) return;
                      setError(null);
                      setSuccess(null);
                      setLoading('resend');
                      try {
                        const { error: resendErr } = await supabase.auth.resend({
                          type: 'signup',
                          email: target,
                          options: { emailRedirectTo: window.location.origin },
                        });
                        if (resendErr) {
                          setError(friendlyAuthError(resendErr.message));
                        } else {
                          setResendCooldown(30);
                          setSuccess('Verification email sent again!');
                        }
                      } catch (err) {
                        setError(friendlyAuthError(err instanceof Error ? err.message : ''));
                      } finally {
                        setLoading(null);
                      }
                    })();
                  }}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent text-sm font-semibold text-accent-ink transition hover:bg-accent-hover disabled:opacity-55"
                >
                  {loading === 'resend' && <Loader2 className="h-4 w-4 animate-spin" />}
                  {resendCooldown > 0
                    ? `Resend email (${resendCooldown}s)`
                    : 'Resend verification email'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setSuccess(null);
                    setEmailMode('signin');
                    setView('email');
                  }}
                  className="flex h-10 w-full items-center justify-center rounded-xl border border-white/12 bg-canvas/60 text-xs font-medium text-ink-muted transition hover:text-ink"
                >
                  Back to log in
                </button>
              </div>
            </div>
          )}

          {(view === 'help' || view === 'terms' || view === 'privacy') && (
            <div>
              <button
                type="button"
                onClick={() => setView('providers')}
                className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted transition hover:text-ink"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>

              {view === 'help' && (
                <div className="space-y-3 text-[13px] leading-relaxed text-ink-muted">
                  <h3 className="font-display text-xl font-semibold text-ink">Need help?</h3>
                  <p>
                    Play right away as a guest, or create a free account to keep your{' '}
                    <strong className="text-ink">rating</strong>,{' '}
                    <strong className="text-ink">saved games</strong>,{' '}
                    <strong className="text-ink">profile picture</strong>, and{' '}
                    <strong className="text-red-300">daily flame streak</strong> synced on every device.
                  </p>
                  <p>
                    Every new account begins at <strong className="text-ink">700 rating</strong>.
                    Come back daily to keep your red flame streak burning!
                  </p>
                  <p>
                    Forgot your password? Choose <strong className="text-ink">Continue with email</strong>{' '}
                    and tap <strong className="text-accent">Forgot?</strong>.
                  </p>
                </div>
              )}

              {view === 'terms' && (
                <div className="space-y-3 text-[13px] leading-relaxed text-ink-muted">
                  <h3 className="font-display text-xl font-semibold text-ink">Terms of Service</h3>
                  <p>
                    Gambit is built for personal chess play, learning, and game review. Please choose
                    a respectful display name and profile picture.
                  </p>
                  <p>You can delete saved games or stop using your account anytime.</p>
                </div>
              )}

              {view === 'privacy' && (
                <div className="space-y-3 text-[13px] leading-relaxed text-ink-muted">
                  <h3 className="font-display text-xl font-semibold text-ink">Privacy Policy</h3>
                  <p>
                    When you sign in, we store only what belongs to your chess profile: display name,
                    profile picture, rating, daily streak, preferences, and saved games.
                  </p>
                  <p>Your profile is private to your account and never sold to third parties.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
