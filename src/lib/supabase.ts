import { createClient } from '@supabase/supabase-js';
import {
  DEFAULT_PROFILE,
  GameSettings,
  RatingPoint,
  SavedGame,
  STARTING_RATING,
  UserProfile,
} from '../engine/types';

// Public client configuration (protected by Row-Level Security policies).
// Override with VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env when needed.
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://mfpscfoxwwqghmnfevaf.supabase.co';
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  'sb_publishable_F9GmTjAT4dbWBy8ADL-ncg_2xKXxz4Z';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: 'gambit_auth_session',
  },
});

export interface EnabledAuthProviders {
  google: boolean;
  facebook: boolean;
  apple: boolean;
}

let cachedProviders: EnabledAuthProviders | null = null;

/**
 * Checks which social sign-in methods are currently active so we never
 * redirect players to an "Unsupported provider" error page.
 */
export async function fetchEnabledAuthProviders(force = false): Promise<EnabledAuthProviders> {
  if (cachedProviders && !force) return cachedProviders;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: SUPABASE_KEY },
    });
    if (!res.ok) {
      return { google: false, facebook: false, apple: false };
    }
    const json = (await res.json()) as {
      external?: Record<string, boolean>;
    };
    const ext = json.external ?? {};
    cachedProviders = {
      google: Boolean(ext.google),
      facebook: Boolean(ext.facebook),
      apple: Boolean(ext.apple),
    };
    return cachedProviders;
  } catch {
    return { google: false, facebook: false, apple: false };
  }
}

interface ProfileRow {
  id: string;
  display_name: string;
  avatar_url: string | null;
  rating: number;
  highest_rating: number;
  wins: number;
  losses: number;
  draws: number;
  current_streak: number;
  best_streak: number;
  daily_streak: number | null;
  best_daily_streak: number | null;
  last_active_date: string | null;
  active_days: string[] | null;
  notification_prompted: boolean | null;
  rating_history: RatingPoint[] | null;
  settings: Partial<GameSettings> | null;
}

interface GameRow {
  id: string;
  user_id: string;
  played_at: string;
  mode: SavedGame['mode'];
  player_color: SavedGame['playerColor'];
  opponent_name: string;
  opponent_rating: number | null;
  bot_strength: SavedGame['botStrength'] | null;
  time_control_label: string;
  result: SavedGame['result'];
  result_reason: string;
  rating_before: number;
  rating_after: number;
  rating_delta: number;
  moves_count: number;
  pgn: string;
  san_moves: string[] | null;
  opening_name: string;
  accuracy: number | null;
}

function rowToProfile(row: ProfileRow): UserProfile {
  const history =
    Array.isArray(row.rating_history) && row.rating_history.length > 0
      ? row.rating_history
      : [{ date: new Date().toISOString(), rating: row.rating ?? STARTING_RATING }];
  return {
    name: row.display_name || DEFAULT_PROFILE.name,
    avatarUrl: row.avatar_url ?? null,
    rating: row.rating ?? STARTING_RATING,
    highestRating: row.highest_rating ?? STARTING_RATING,
    wins: row.wins ?? 0,
    losses: row.losses ?? 0,
    draws: row.draws ?? 0,
    currentStreak: row.current_streak ?? 0,
    bestStreak: row.best_streak ?? 0,
    dailyStreak: row.daily_streak ?? 1,
    bestDailyStreak: row.best_daily_streak ?? row.daily_streak ?? 1,
    lastActiveDate: row.last_active_date ?? null,
    activeDays: Array.isArray(row.active_days) ? row.active_days : [],
    notificationPrompted: Boolean(row.notification_prompted),
    ratingHistory: history,
  };
}

function rowToGame(row: GameRow): SavedGame {
  return {
    id: row.id,
    date: row.played_at,
    mode: row.mode,
    playerColor: row.player_color,
    opponentName: row.opponent_name,
    opponentRating: row.opponent_rating,
    botStrength: row.bot_strength ?? undefined,
    timeControlLabel: row.time_control_label,
    result: row.result,
    resultReason: row.result_reason,
    ratingBefore: row.rating_before,
    ratingAfter: row.rating_after,
    ratingDelta: row.rating_delta,
    movesCount: row.moves_count,
    pgn: row.pgn,
    sanMoves: Array.isArray(row.san_moves) ? row.san_moves : [],
    openingName: row.opening_name,
    accuracy: row.accuracy ?? undefined,
  };
}

export async function fetchUserProfileAndSettings(
  userId: string
): Promise<{ profile: UserProfile; settings: Partial<GameSettings> | null } | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, display_name, avatar_url, rating, highest_rating, wins, losses, draws, current_streak, best_streak, daily_streak, best_daily_streak, last_active_date, active_days, notification_prompted, rating_history, settings'
    )
    .eq('id', userId)
    .maybeSingle<ProfileRow>();

  if (error || !data) return null;
  return {
    profile: rowToProfile(data),
    settings: data.settings ?? null,
  };
}

export async function upsertUserProfile(
  userId: string,
  profile: UserProfile,
  settings?: GameSettings
): Promise<boolean> {
  const payload: Record<string, unknown> = {
    id: userId,
    display_name: profile.name.trim().slice(0, 24) || 'Player',
    avatar_url: profile.avatarUrl ?? null,
    rating: profile.rating,
    highest_rating: profile.highestRating,
    wins: profile.wins,
    losses: profile.losses,
    draws: profile.draws,
    current_streak: profile.currentStreak,
    best_streak: profile.bestStreak,
    daily_streak: profile.dailyStreak ?? 1,
    best_daily_streak: profile.bestDailyStreak ?? profile.dailyStreak ?? 1,
    last_active_date: profile.lastActiveDate ?? null,
    active_days: (profile.activeDays ?? []).slice(-14),
    notification_prompted: Boolean(profile.notificationPrompted),
    rating_history: profile.ratingHistory.slice(-80),
    updated_at: new Date().toISOString(),
  };
  if (settings) {
    payload.settings = settings;
  }
  const { error } = await supabase.from('profiles').upsert(payload, { onConflict: 'id' });
  return !error;
}

export async function fetchUserGames(userId: string): Promise<SavedGame[]> {
  const { data, error } = await supabase
    .from('games')
    .select('*')
    .eq('user_id', userId)
    .order('played_at', { ascending: false })
    .limit(100)
    .returns<GameRow[]>();

  if (error || !data) return [];
  return data.map(rowToGame);
}

export async function insertUserGame(userId: string, game: SavedGame): Promise<boolean> {
  const { error } = await supabase.from('games').upsert(
    {
      id: game.id,
      user_id: userId,
      played_at: game.date,
      mode: game.mode,
      player_color: game.playerColor,
      opponent_name: game.opponentName,
      opponent_rating: game.opponentRating,
      bot_strength: game.botStrength ?? null,
      time_control_label: game.timeControlLabel,
      result: game.result,
      result_reason: game.resultReason,
      rating_before: game.ratingBefore,
      rating_after: game.ratingAfter,
      rating_delta: game.ratingDelta,
      moves_count: game.movesCount,
      pgn: game.pgn,
      san_moves: game.sanMoves,
      opening_name: game.openingName,
      accuracy: game.accuracy ?? null,
    },
    { onConflict: 'id' }
  );
  return !error;
}

export async function deleteUserGame(userId: string, gameId: string): Promise<boolean> {
  const { error } = await supabase
    .from('games')
    .delete()
    .eq('user_id', userId)
    .eq('id', gameId);
  return !error;
}

/**
 * Compresses an uploaded image file to a crisp 256x256 square WebP/JPEG blob.
 */
async function resizeAvatarImage(file: File, size = 256): Promise<{ blob: Blob; ext: string; type: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not process image'));
        return;
      }
      // Center-crop to square
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve({ blob, ext: 'webp', type: 'image/webp' });
          } else {
            canvas.toBlob(
              (jpegBlob) => {
                if (jpegBlob) resolve({ blob: jpegBlob, ext: 'jpg', type: 'image/jpeg' });
                else reject(new Error('Could not encode image'));
              },
              'image/jpeg',
              0.86
            );
          }
        },
        'image/webp',
        0.86
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Invalid image file'));
    };
    img.src = objectUrl;
  });
}

export async function uploadAvatarImage(userId: string, file: File): Promise<string> {
  const { blob, ext, type } = await resizeAvatarImage(file, 256);
  const path = `${userId}/avatar.${ext}`;
  const { error } = await supabase.storage.from('avatars').upload(path, blob, {
    contentType: type,
    upsert: true,
    cacheControl: '3600',
  });
  if (error) {
    throw new Error('Could not upload photo right now. Please try another image.');
  }
  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  return `${data.publicUrl}?v=${Date.now()}`;
}

export async function createLocalAvatarDataUrl(file: File): Promise<string> {
  const { blob } = await resizeAvatarImage(file, 192);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.readAsDataURL(blob);
  });
}
