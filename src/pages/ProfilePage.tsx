import React, { useRef, useState } from 'react';
import {
  Download,
  Flame,
  Pencil,
  RotateCcw,
  Trash2,
  Trophy,
  Upload,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { RatingHistoryChart } from '../components/EvalChart';
import { Layout } from '../components/Layout';
import { useApp } from '../context/AppContext';
import { exportAllData, importAllData } from '../engine/storage';

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { profile, updateProfile, history, deleteGame, setReviewGameTarget, reloadFromStorage } =
    useApp();
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(profile.name);
  const [notice, setNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const totalGames = profile.wins + profile.losses + profile.draws;
  const winRate = totalGames === 0 ? 0 : Math.round((profile.wins / totalGames) * 100);

  const saveName = () => {
    const clean = draftName.trim().slice(0, 24) || 'Player';
    updateProfile({ name: clean });
    setEditing(false);
  };

  const handleExport = () => {
    const blob = new Blob([exportAllData()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gambit-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Backup exported.');
    window.setTimeout(() => setNotice(null), 2200);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = importAllData(text);
    if (ok) {
      reloadFromStorage();
      setNotice('Backup restored successfully.');
    } else {
      setNotice('Could not read backup file.');
    }
    e.target.value = '';
    window.setTimeout(() => setNotice(null), 2500);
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
        {/* Header Card */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-surface/90 p-5 sm:p-6">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent/20 font-display text-2xl font-bold text-accent sm:h-16 sm:w-16">
              {profile.name.slice(0, 1).toUpperCase()}
            </div>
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
              <p className="mt-0.5 text-xs text-ink-muted">
                Personal profile · Saved on this device
              </p>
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
            <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={handleImport} />
          </div>
        </div>

        {notice && (
          <div className="mt-3 rounded-xl border border-accent/30 bg-accent/10 px-4 py-2 text-xs font-medium text-accent">
            {notice}
          </div>
        )}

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
          <h2 className="mb-3 font-display text-lg font-semibold text-ink">Rating progression</h2>
          <RatingHistoryChart points={profile.ratingHistory} />
        </section>

        {/* Saved Games */}
        <section className="mt-6 rounded-2xl border border-white/10 bg-surface/90 p-5">
          <h2 className="mb-4 font-display text-lg font-semibold text-ink">
            Saved games ({history.length})
          </h2>
          {history.length === 0 ? (
            <p className="text-sm text-ink-muted">
              Finish a game on the board to see it recorded here with PGN export and full move review.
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
