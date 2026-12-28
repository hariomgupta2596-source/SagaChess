import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, Mail, X } from 'lucide-react';
import { supabase } from '../lib/supabase';

export interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  contextMessage?: string;
}

type ViewMode = 'providers' | 'email' | 'help' | 'terms' | 'privacy';
type EmailMode = 'signin' | 'signup' | 'forgot';

function friendlyAuthError(raw: string, providerLabel?: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('unsupported provider') || lower.includes('provider is not enabled')) {
    return `${providerLabel ?? 'This'} sign-in isn't enabled yet. Please continue with email for now.`;
  }
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please try again.';
  }
  if (lower.includes('already registered') || lower.includes('user already exists')) {
    return 'An account with this email already exists. Try signing in instead.';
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
  <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-white" aria-hidden="true">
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

  useEffect(() => {
    if (open) {
      setView('providers');
      setError(null);
      setSuccess(null);
      setLoading(null);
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

  const handleOAuth = async (provider: 'google' | 'facebook' | 'apple', label: string) => {
    setError(null);
    setSuccess(null);
    setLoading(provider);
    try {
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (authError) {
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
          setSuccess('Check your email to confirm your account, then sign in.');
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInError) {
          setError(friendlyAuthError(signInError.message));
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
        className="animate-pop-in relative max-h-[calc(100svh-2rem)] w-full max-w-[400px] overflow-y-auto rounded-[28px] border border-white/10 bg-[#1f1f22] p-6 text-[#f2f2f3] shadow-2xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {view === 'providers' && (
          <div>
            <h2
              id="auth-modal-title"
              className="pr-8 font-sans text-[26px] font-bold leading-[1.18] tracking-tight text-white"
            >
              Play and track your progress for free
            </h2>
            <p className="mt-2.5 text-[14px] leading-relaxed text-[#a1a1aa]">
              {contextMessage || 'Log in or sign up in seconds to continue using Gambit'}
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                {error}
              </div>
            )}

            <div className="mt-6 space-y-3">
              <button
                type="button"
                disabled={loading !== null}
                onClick={() => void handleOAuth('google', 'Google')}
                className="relative flex h-[50px] w-full items-center justify-center rounded-xl bg-white px-4 text-[14px] font-semibold text-[#18181b] transition hover:bg-white/92 active:scale-[0.99] disabled:opacity-60"
              >
                <span className="absolute left-4">
                  {loading === 'google' ? (
                    <Loader2 className="h-5 w-5 animate-spin text-[#18181b]" />
                  ) : (
                    <GoogleIcon />
                  )}
                </span>
                Continue with Google
              </button>

              <button
                type="button"
                disabled={loading !== null}
                onClick={() => void handleOAuth('facebook', 'Facebook')}
                className="relative flex h-[50px] w-full items-center justify-center rounded-xl bg-[#2d2d31] px-4 text-[14px] font-semibold text-white transition hover:bg-[#37373c] active:scale-[0.99] disabled:opacity-60"
              >
                <span className="absolute left-4">
                  {loading === 'facebook' ? (
                    <Loader2 className="h-5 w-5 animate-spin text-white" />
                  ) : (
                    <FacebookIcon />
                  )}
                </span>
                Continue with Facebook
              </button>

              <button
                type="button"
                disabled={loading !== null}
                onClick={() => void handleOAuth('apple', 'Apple')}
                className="relative flex h-[50px] w-full items-center justify-center rounded-xl bg-[#2d2d31] px-4 text-[14px] font-semibold text-white transition hover:bg-[#37373c] active:scale-[0.99] disabled:opacity-60"
              >
                <span className="absolute left-4">
                  {loading === 'apple' ? (
                    <Loader2 className="h-5 w-5 animate-spin text-white" />
                  ) : (
                    <AppleIcon />
                  )}
                </span>
                Continue with Apple
              </button>
            </div>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-[11px] font-medium uppercase tracking-widest text-[#8f8f99]">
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
                setView('email');
              }}
              className="relative flex h-[50px] w-full items-center justify-center rounded-xl border border-white/10 bg-[#2a2a2e] px-4 text-[14px] font-semibold text-white transition hover:border-white/20 hover:bg-[#333338] active:scale-[0.99] disabled:opacity-60"
            >
              <span className="absolute left-4">
                <Mail className="h-5 w-5 text-white/75" />
              </span>
              Continue with email
            </button>

            <p className="mt-4 text-center text-[11.5px] text-[#9b9ba6]">
              Start at <strong className="text-white">700 rating</strong> · Only signed-in players save progress.
            </p>

            <div className="mt-5">
              <button
                type="button"
                onClick={() => setView('help')}
                className="text-[13px] font-medium text-[#7b7dff] transition hover:underline"
              >
                Need help?
              </button>
            </div>

            <p className="mt-5 text-[11.5px] leading-relaxed text-[#94949e]">
              By signing up, you agree to our{' '}
              <button
                type="button"
                onClick={() => setView('terms')}
                className="text-[#7b7dff] hover:underline"
              >
                Terms of Service
              </button>{' '}
              and{' '}
              <button
                type="button"
                onClick={() => setView('privacy')}
                className="text-[#7b7dff] hover:underline"
              >
                Privacy Policy
              </button>
              .
            </p>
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
              className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#a1a1aa] transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All sign-in options
            </button>

            <h2 id="auth-modal-title" className="font-sans text-2xl font-bold tracking-tight text-white">
              {emailMode === 'signin'
                ? 'Welcome back'
                : emailMode === 'signup'
                  ? 'Create your account'
                  : 'Reset your password'}
            </h2>
            <p className="mt-1.5 text-[13px] text-[#a1a1aa]">
              {emailMode === 'signin'
                ? 'Sign in to load your rating, saved games, and avatar.'
                : emailMode === 'signup'
                  ? 'Begin your chess journey at a 700 starting rating.'
                  : 'Enter your email and we will send a reset link.'}
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                {error}
              </div>
            )}
            {success && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-accent/35 bg-accent/10 px-3.5 py-2.5 text-xs text-[#b7ea83]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <form onSubmit={(e) => void handleEmailSubmit(e)} className="mt-5 space-y-3.5">
              {emailMode === 'signup' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#c5c5ce]">
                    Display name
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your player name"
                    maxLength={24}
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#161618] px-3.5 text-sm text-white placeholder:text-white/35 outline-none transition focus:border-[#7b7dff]"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#c5c5ce]">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-xl border border-white/12 bg-[#161618] px-3.5 text-sm text-white placeholder:text-white/35 outline-none transition focus:border-[#7b7dff]"
                />
              </div>

              {emailMode !== 'forgot' && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-medium text-[#c5c5ce]">Password</label>
                    {emailMode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setSuccess(null);
                          setEmailMode('forgot');
                        }}
                        className="text-[11px] text-[#7b7dff] hover:underline"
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
                      className="h-11 w-full rounded-xl border border-white/12 bg-[#161618] pl-3.5 pr-10 text-sm text-white placeholder:text-white/35 outline-none transition focus:border-[#7b7dff]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading !== null}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent text-sm font-semibold text-accent-ink transition hover:bg-accent-hover disabled:opacity-60"
              >
                {loading === 'email' && <Loader2 className="h-4 w-4 animate-spin" />}
                {emailMode === 'signin'
                  ? 'Log in'
                  : emailMode === 'signup'
                    ? 'Create account'
                    : 'Send reset link'}
              </button>
            </form>

            <div className="mt-5 text-center text-xs text-[#a1a1aa]">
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
                    className="font-semibold text-[#7b7dff] hover:underline"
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
                    className="font-semibold text-[#7b7dff] hover:underline"
                  >
                    Log in
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {(view === 'help' || view === 'terms' || view === 'privacy') && (
          <div>
            <button
              type="button"
              onClick={() => setView('providers')}
              className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#a1a1aa] transition hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>

            {view === 'help' && (
              <div className="space-y-3 text-[13px] leading-relaxed text-[#b4b4be]">
                <h2 className="font-sans text-xl font-bold text-white">Need help?</h2>
                <p>
                  You can play Gambit right away as a guest, or create a free account to save your
                  rating, match history, board preferences, and profile picture across devices.
                </p>
                <p>
                  Every new account starts at a <strong className="text-white">700 rating</strong> and
                  climbs as you win rated matches against our four rival tiers.
                </p>
                <p>
                  If you forgot your password, choose <strong className="text-white">Continue with email</strong>{' '}
                  and tap <strong className="text-white">Forgot?</strong> to receive a reset link.
                </p>
              </div>
            )}

            {view === 'terms' && (
              <div className="space-y-3 text-[13px] leading-relaxed text-[#b4b4be]">
                <h2 className="font-sans text-xl font-bold text-white">Terms of Service</h2>
                <p>
                  Gambit is provided for personal chess play, learning, and game review. Please pick
                  a respectful display name and profile picture when using an account.
                </p>
                <p>
                  You may delete your saved games or stop using your account at any time.
                </p>
              </div>
            )}

            {view === 'privacy' && (
              <div className="space-y-3 text-[13px] leading-relaxed text-[#b4b4be]">
                <h2 className="font-sans text-xl font-bold text-white">Privacy Policy</h2>
                <p>
                  When you sign in, we store only what is needed for your chess profile: display name,
                  chosen profile picture, rating, preferences, and saved games.
                </p>
                <p>
                  Your data is private to your account and never sold to third parties.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
