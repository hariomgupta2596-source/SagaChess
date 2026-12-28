import {
  ActiveGameConfig,
  BOT_CONFIGS,
  BOT_TIME_CONTROLS,
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  GameSettings,
  PASS_TIME_CONTROLS,
  SavedGame,
  STARTING_RATING,
  UserProfile,
} from './types';

const KEYS = {
  settings: 'gambit_v2_settings',
  profile: 'gambit_v2_profile',
  history: 'gambit_v2_history',
  activeConfig: 'gambit_v2_active_config',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function loadSettings(): GameSettings {
  const stored = safeRead<Partial<GameSettings>>(KEYS.settings, {});
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return {
    ...DEFAULT_SETTINGS,
    reducedMotion: stored.reducedMotion ?? prefersReduced ?? false,
    ...stored,
  };
}

export function saveSettings(settings: GameSettings) {
  safeWrite(KEYS.settings, settings);
}

export function loadProfile(): UserProfile {
  const stored = safeRead<Partial<UserProfile>>(KEYS.profile, {});
  const totalGames = (stored.wins ?? 0) + (stored.losses ?? 0) + (stored.draws ?? 0);
  // Migrate untouched legacy 1200 starter profiles to the new 700 starting rating
  const isUntouchedLegacy =
    totalGames === 0 && stored.rating === 1200 && (stored.highestRating ?? 1200) === 1200;
  if (isUntouchedLegacy) {
    return {
      ...DEFAULT_PROFILE,
      name: stored.name ?? DEFAULT_PROFILE.name,
      avatarUrl: stored.avatarUrl ?? null,
      rating: STARTING_RATING,
      highestRating: STARTING_RATING,
      ratingHistory: [{ date: new Date().toISOString(), rating: STARTING_RATING }],
    };
  }
  return {
    ...DEFAULT_PROFILE,
    ...stored,
    ratingHistory:
      stored.ratingHistory && stored.ratingHistory.length > 0
        ? stored.ratingHistory
        : DEFAULT_PROFILE.ratingHistory,
  };
}

export function saveProfile(profile: UserProfile) {
  safeWrite(KEYS.profile, profile);
}

export function loadGameHistory(): SavedGame[] {
  return safeRead<SavedGame[]>(KEYS.history, []);
}

export function saveGameHistory(history: SavedGame[]) {
  safeWrite(KEYS.history, history.slice(0, 100));
}

export function calculateEloDelta(
  playerRating: number,
  opponentRating: number,
  score: 1 | 0.5 | 0,
  kFactor = 28
): number {
  const expected = 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
  return Math.round(kFactor * (score - expected));
}

export function recordFinishedGame(
  game: Omit<SavedGame, 'id' | 'ratingBefore' | 'ratingAfter' | 'ratingDelta'>
): { savedGame: SavedGame; profile: UserProfile } {
  const profile = loadProfile();
  const history = loadGameHistory();

  let delta = 0;
  if (game.mode === 'bot' && game.opponentRating !== null) {
    const score = game.result === 'win' ? 1 : game.result === 'draw' ? 0.5 : 0;
    delta = calculateEloDelta(profile.rating, game.opponentRating, score);
  }

  const ratingBefore = profile.rating;
  const ratingAfter = Math.max(200, ratingBefore + delta);

  const savedGame: SavedGame = {
    ...game,
    id: `g_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    ratingBefore,
    ratingAfter,
    ratingDelta: delta,
  };

  const nextStreak = game.result === 'win' ? profile.currentStreak + 1 : 0;
  const updatedProfile: UserProfile = {
    ...profile,
    rating: ratingAfter,
    wins: profile.wins + (game.result === 'win' ? 1 : 0),
    losses: profile.losses + (game.result === 'loss' ? 1 : 0),
    draws: profile.draws + (game.result === 'draw' ? 1 : 0),
    currentStreak: nextStreak,
    bestStreak: Math.max(profile.bestStreak, nextStreak),
    highestRating: Math.max(profile.highestRating, ratingAfter),
    ratingHistory:
      game.mode === 'bot'
        ? [...profile.ratingHistory.slice(-79), { date: savedGame.date, rating: ratingAfter, gameId: savedGame.id }]
        : profile.ratingHistory,
  };

  saveProfile(updatedProfile);
  saveGameHistory([savedGame, ...history]);
  return { savedGame, profile: updatedProfile };
}

export function resolveConfigFromSettings(settings: GameSettings): ActiveGameConfig {
  const pool = settings.defaultMode === 'bot' ? BOT_TIME_CONTROLS : PASS_TIME_CONTROLS;
  const tcId = settings.defaultMode === 'bot' ? settings.defaultBotTimeControl : settings.defaultPassTimeControl;
  const tc = pool.find((t) => t.id === tcId) ?? pool[0];
  const color =
    settings.defaultSide === 'random'
      ? Math.random() < 0.5
        ? 'w'
        : 'b'
      : settings.defaultSide === 'white'
        ? 'w'
        : 'b';
  return {
    mode: settings.defaultMode,
    botStrength: BOT_CONFIGS[settings.defaultBotStrength] ? settings.defaultBotStrength : 'club',
    playerColor: color,
    timeControlId: tc.id,
    timeControlLabel: tc.label,
    initialSeconds: tc.initialSeconds,
    incrementSeconds: tc.incrementSeconds,
  };
}

export function saveActiveGameConfig(config: ActiveGameConfig) {
  safeWrite(KEYS.activeConfig, config);
}

export function loadActiveGameConfig(settings: GameSettings): ActiveGameConfig {
  const stored = safeRead<ActiveGameConfig | null>(KEYS.activeConfig, null);
  if (stored && stored.mode && stored.botStrength && stored.playerColor) {
    return stored;
  }
  return resolveConfigFromSettings(settings);
}

export function exportAllData(): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'Gambit Chess v2',
      settings: loadSettings(),
      profile: loadProfile(),
      history: loadGameHistory(),
    },
    null,
    2
  );
}

export function importAllData(json: string): boolean {
  try {
    const parsed = JSON.parse(json) as {
      settings?: GameSettings;
      profile?: UserProfile;
      history?: SavedGame[];
    };
    if (parsed.settings) saveSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
    if (parsed.profile) saveProfile({ ...DEFAULT_PROFILE, ...parsed.profile });
    if (Array.isArray(parsed.history)) saveGameHistory(parsed.history);
    return true;
  } catch {
    return false;
  }
}

export function resetAllData() {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
}
