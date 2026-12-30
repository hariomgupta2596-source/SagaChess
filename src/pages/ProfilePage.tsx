import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  Cloud,
  Download,
  Flame,
  Loader2,
  LogIn,
  LogOut,
  Pencil,
  RotateCcw,
  Trash2,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AVATAR_PRESETS, Avatar } from '../components/Avatar';
import { RatingHistoryChart } from '../components/EvalChart';
import { Layout } from '../components/Layout';
import { useApp } from '../context/AppContext';
import { getDisplayStreak, getLast7DaysStrip, isFlameLitToday } from '../engine/streak';
import { exportAllData, importAllData } from '../engine/storage';

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    user,
    syncingAccount,
    openAuthModal,
    signOut,
    profile,
    updateProfile,
    uploadAvatar,
    history,
    deleteGame,
    setReviewGameTarget,
    reloadFromStorage,
  } = useApp();

  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(profile.name);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const avatarFileRef = useRef<HTMLInputElement | null>(null);

  const totalGames = profile.wins + profile.losses + profile.draws;
  const winRate = totalGames === 0 ? 0 : Math.round((profile.wins / totalGames) * 100);

  const flashNotice = (msg: string) => {
    setErrorMsg(null);
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const flashError = (msg: string) => {
    setNotice(null);
    setErrorMsg(msg);
    window.setTimeout(() => setErrorMsg(null), 3200);
  };

  const saveName = () => {
    const clean = draftName.trim().slice(0, 24) || 'Player';
    updateProfile({ name: clean });
    setEditing(false);
    flashNotice(user ? 'Display name saved.' : 'Display name updated for this session.');
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      flashError('Please choose an image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      flashError('Please choose an image smaller than 5 MB.');
      return;
    }
    setAvatarBusy(true);
    try {
      await uploadAvatar(file);
      setPickerOpen(false);
      flashNotice(
        user
          ? 'Profile picture uploaded and saved.'
          : 'Picture selected. Log in to save it permanently.'
      );
    } catch (err) {
      flashError(err instanceof Error ? err.message : 'Could not update profile picture.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleSelectPreset = (presetId: string | null) => {
    updateProfile({ avatarUrl: presetId });
    setPickerOpen(false);
    flashNotice(
      user
        ? 'Profile picture updated.'
        : 'Picture selected. Log in to save it permanently.'
    );
  };

  const handleExport = () => {
    const blob = new Blob([exportAllData()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gambit-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flashNotice('Backup exported.');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = importAllData(text);
    if (ok) {
      reloadFromStorage();
      flashNotice('Backup restored successfully.');
    } else {
      flashError('Could not read backup file.');
    }
    e.target.value = '';
  };

  const downloadPgn = (pgn: string, id: string) => {
    const blob = new Blob([pgn], { type: 'application/x-chess-pgn' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gambit-${id}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Layout badge="PROFILE" backTo="/" backLabel="Back to home" maxWidth="max-w-5xl">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
        {/* Guest Save-Progress Notice */}
        {!user && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-amber-100">
                Playing as guest
              </p>
              <p className="mt-0.5 text-xs text-amber-200/85">
                Log in or sign up to permanently save your rating, match history, and profile picture. New players start at 700.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAuthModal('Log in or sign up in seconds to save all of your progress.')}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-ink transition hover:bg-accent-hover"
            >
              <LogIn className="h-3.5 w-3.5" />
              Log in / Sign up
            </button>
          </div>
        )}

        {/* Header Card */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-surface/90 p-5 sm:p-6">
          <div className="flex min-w-0 items-center gap-4">
            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              className="group relative shrink-0 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-accent"
              title="Change profile picture"
              aria-label="Change profile picture"
            >
              <Avatar
                name={profile.name}
                avatarUrl={profile.avatarUrl}
                sizeClass="h-16 w-16 sm:h-[72px] sm:w-[72px]"
                textClass="text-3xl sm:text-[34px]"
                roundedClass="rounded-2xl"
              />
              <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border border-[#1f1d1a] bg-accent text-accent-ink shadow-md transition group-hover:scale-105">
                {avatarBusy ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Camera className="h-3 w-3" />
                )}
              </span>
            </button>

            <div className="min-w-0">
              {editing ? (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && saveName()}
                    className="w-full min-w-0 max-w-[12rem] rounded-lg border border-white/20 bg-canvas px-2.5 py-1 text-base font-semibold text-ink outline-none focus:border-accent"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={saveName}
                    className="shrink-0 rounded-lg bg-accent px-3 py-1 text-xs font-semibold text-accent-ink"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <h1 className="truncate font-display text-2xl font-semibold text-ink sm:text-3xl">
                    {profile.name}
                  </h1>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(profile.name);
                      setEditing(true);
                    }}
                    className="shrink-0 rounded p-1 text-ink-muted hover:bg-white/5 hover:text-ink"
                    aria-label="Edit display name"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                {user ? (
                  <>
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-medium text-accent">
                      <Cloud className="h-3 w-3" />
                      {syncingAccount ? 'Syncing…' : 'Saved'}
                    </span>
                    <span className="truncate">{user.email}</span>
                  </>
                ) : (
                  <span>Guest player · Progress not saved</span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setPickerOpen((v) => !v)}
                className="mt-1.5 text-[11.5px] font-medium text-accent hover:underline"
              >
                {pickerOpen ? 'Close picture picker' : 'Change profile picture'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-canvas/60 px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-accent/50"
            >
              <Download className="h-3.5 w-3.5" /> Export data
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-canvas/60 px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-accent/50"
            >
              <Upload className="h-3.5 w-3.5" /> Import data
            </button>
            {user && (
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-canvas/60 px-3.5 py-2 text-xs font-semibold text-ink-muted transition hover:border-red-400/40 hover:text-red-300"
              >
                <LogOut className="h-3.5 w-3.5" /> Log out
              </button>
            )}
            <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={handleImport} />
            <input
              ref={avatarFileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={(e) => void handleAvatarUpload(e)}
            />
          </div>
        </div>

        {/* Profile Picture Selector & Uploader Panel */}
        {pickerOpen && (
          <section className="animate-fade-in mt-4 rounded-2xl border border-accent/30 bg-surface/95 p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">
                  Choose your profile picture
                </h2>
                <p className="text-xs text-ink-muted">
                  Pick a chess emblem below or upload your own photo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Close picker"
                className="rounded-lg p-1.5 text-ink-muted hover:bg-white/10 hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
              {AVATAR_PRESETS.map((preset) => {
                const selected = profile.avatarUrl === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    title={preset.label}
                    aria-label={preset.label}
                    className={`relative flex flex-col items-center gap-1.5 rounded-xl border p-2 transition ${
                      selected
                        ? 'border-accent bg-accent/15'
                        : 'border-white/10 bg-canvas/50 hover:border-white/25'
                    }`}
                  >
                    <Avatar
                      name={preset.label}
                      avatarUrl={preset.id}
                      sizeClass="h-11 w-11"
                      textClass="text-2xl"
                      roundedClass="rounded-xl"
                    />
                    {selected && (
                      <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-accent-ink">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-white/10 pt-4">
              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => avatarFileRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-ink transition hover:bg-accent-hover disabled:opacity-60"
              >
                {avatarBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                Upload your photo
              </button>
              {profile.avatarUrl && (
                <button
                  type="button"
                  onClick={() => handleSelectPreset(null)}
                  className="rounded-xl border border-white/15 px-3.5 py-2 text-xs font-medium text-ink-muted transition hover:text-ink"
                >
                  Use initial letter
                </button>
              )}
              {!user && (
                <span className="text-[11px] text-amber-200/90">
                  Tip: Log in so your uploaded photo stays saved across sessions.
                </span>
              )}
            </div>
          </section>
        )}

        {notice && (
          <div className="mt-3 rounded-xl border border-accent/30 bg-accent/10 px-4 py-2 text-xs font-medium text-accent">
            {notice}
          </div>
        )}
        {errorMsg && (
          <div className="mt-3 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-2 text-xs font-medium text-red-200">
            {errorMsg}
          </div>
        )}

        {/* Daily Flame Streak Card */}
        {(() => {
          const streakCount = getDisplayStreak(profile);
          const flameLit = isFlameLitToday(profile);
          return (
            <section
              className={`mt-6 overflow-hidden rounded-2xl border p-5 shadow-lg ${
                flameLit
                  ? 'border-red-500/30 bg-gradient-to-r from-[#2c1c1a]/95 via-surface/95 to-surface/95 shadow-red-950/20'
                  : 'border-white/10 bg-surface/90 shadow-black/20'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${
                      flameLit
                        ? 'border-red-500/45 bg-red-500/15 shadow-[0_0_20px_rgba(239,68,68,0.32)]'
                        : 'border-dashed border-white/20 bg-white/[0.04]'
                    }`}
                  >
                    <Flame
                      className={`h-7 w-7 ${
                        flameLit
                          ? 'fill-red-500 text-red-400 drop-shadow-[0_0_8px_rgba(239,68,68,0.75)]'
                          : 'fill-transparent text-ink-muted'
                      }`}
                    />
                  </div>
                  <div>
                    <p
                      className={`font-mono text-[10px] font-semibold uppercase tracking-[0.18em] ${
                        flameLit ? 'text-red-300' : 'text-ink-muted'
                      }`}
                    >
                      Daily streak
                    </p>
                    <p className="font-display text-2xl font-semibold text-ink">
                      {streakCount === 0
                        ? 'Flame unlit'
                        : `${streakCount} ${streakCount === 1 ? 'day' : 'days'} ${flameLit ? 'on fire' : 'pending'}`}
                    </p>
                    <p className="text-xs text-ink-muted">
                      Best: <strong className="font-mono text-ink">{profile.bestDailyStreak ?? 0}</strong> ·{' '}
                      {flameLit
                        ? 'Lit today! Play again tomorrow to keep it burning.'
                        : 'Play a game today to light up your flame.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {getLast7DaysStrip(profile.activeDays).map((d) => (
                    <div key={d.key} className="flex flex-col items-center gap-1">
                      <span
                        className={`text-[10px] font-semibold ${
                          d.isToday
                            ? d.active
                              ? 'text-red-300'
                              : 'text-ink'
                            : 'text-ink-muted'
                        }`}
                      >
                        {d.label}
                      </span>
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                          d.active
                            ? 'border-red-500/60 bg-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.32)]'
                            : d.isToday
                              ? 'border-dashed border-white/25 bg-white/[0.03]'
                              : 'border-white/10 bg-black/25'
                        }`}
                      >
                        <Flame
                          className={`h-4 w-4 ${
                            d.active ? 'fill-red-500 text-red-400' : 'text-white/18'
                          }`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        })()}

        {/* Stats Row */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="min-w-0 rounded-2xl border border-white/10 bg-surface/90 p-4 sm:p-5">
            <p className="text-xs text-ink-muted">Current rating</p>
            <p className="mt-1 font-mono text-2xl font-bold text-accent sm:text-3xl">{profile.rating}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-white/10 bg-surface/90 p-4 sm:p-5">
            <p className="flex items-center gap-1 text-xs text-ink-muted">
              <Trophy className="h-3.5 w-3.5 shrink-0 text-yellow-400" /> Peak rating
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink sm:text-3xl">{profile.highestRating}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-white/10 bg-surface/90 p-4 sm:p-5">
            <p className="text-xs text-ink-muted">Record ({winRate}% W)</p>
            <p className="mt-1 font-mono text-base font-bold text-ink sm:text-xl">
              <span className="text-accent">{profile.wins}W</span> · {profile.draws}D ·{' '}
              <span className="text-red-400">{profile.losses}L</span>
            </p>
          </div>
          <div className="min-w-0 rounded-2xl border border-white/10 bg-surface/90 p-4 sm:p-5">
            <p className="flex items-center gap-1 text-xs text-ink-muted">
              <Flame className="h-3.5 w-3.5 shrink-0 text-orange-400" /> Best streak
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink sm:text-3xl">{profile.bestStreak}</p>
          </div>
        </div>

        {/* Rating History Chart */}
        <section className="mt-6 rounded-2xl border border-white/10 bg-surface/90 p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-ink">Rating progression</h2>
            <span className="font-mono text-[11px] text-ink-muted">Starts at 700</span>
          </div>
          <RatingHistoryChart points={profile.ratingHistory} />
        </section>

        {/* Saved Games */}
        <section className="mt-6 rounded-2xl border border-white/10 bg-surface/90 p-5">
          <h2 className="mb-4 font-display text-lg font-semibold text-ink">
            Saved games ({history.length})
          </h2>
          {history.length === 0 ? (
            <p className="text-sm text-ink-muted">
              {user
                ? 'Finish a game on the board to see it recorded here with PGN export and full move review.'
                : 'Log in and finish a game to keep your match history and move reviews saved here.'}
            </p>
          ) : (
            <div className="divide-y divide-white/5">
              {history.map((g) => (
                <div key={g.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          g.result === 'win'
                            ? 'bg-accent/20 text-accent'
                            : g.result === 'loss'
                              ? 'bg-red-500/20 text-red-400'
                              : 'bg-white/10 text-ink-muted'
                        }`}
                      >
                        {g.result}
                      </span>
                      <span className="text-sm font-medium text-ink">vs {g.opponentName}</span>
                      {g.mode === 'bot' && (
                        <span
                          className={`font-mono text-xs font-semibold ${
                            g.ratingDelta >= 0 ? 'text-accent' : 'text-red-400'
                          }`}
                        >
                          {g.ratingDelta > 0 ? `+${g.ratingDelta}` : g.ratingDelta}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {new Date(g.date).toLocaleDateString()} · {g.openingName} · {g.resultReason} ·{' '}
                      {g.movesCount} moves
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setReviewGameTarget(g);
                        navigate('/play');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs font-medium text-ink hover:border-accent/50 hover:text-accent"
                    >
                      <RotateCcw className="h-3 w-3" /> Review
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadPgn(g.pgn, g.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
                    >
                      PGN
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteGame(g.id)}
                      className="rounded-lg p-1.5 text-ink-muted hover:bg-red-500/15 hover:text-red-400"
                      aria-label="Delete game"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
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
