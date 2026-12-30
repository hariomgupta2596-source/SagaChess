import { UserProfile } from './types';

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(now = new Date()): string {
  const prev = new Date(now);
  prev.setDate(prev.getDate() - 1);
  return getLocalDateKey(prev);
}

/**
 * True ONLY when the player actually finished a game today (flame is lit!).
 */
export function isFlameLitToday(profile: Pick<UserProfile, 'lastActiveDate' | 'activeDays'>): boolean {
  const today = getLocalDateKey();
  return profile.lastActiveDate === today || (Array.isArray(profile.activeDays) && profile.activeDays.includes(today));
}

/**
 * Returns the live displayed streak count:
 * - Lit today -> current dailyStreak (>= 1)
 * - Played yesterday (pending today's game) -> keeps current dailyStreak unlit
 * - Missed yesterday (or never played) -> 0 (unlit)
 */
export function getDisplayStreak(profile: Pick<UserProfile, 'dailyStreak' | 'lastActiveDate' | 'activeDays'>): number {
  const today = getLocalDateKey();
  const yesterday = getYesterdayDateKey();
  if (profile.lastActiveDate === today || (Array.isArray(profile.activeDays) && profile.activeDays.includes(today))) {
    return Math.max(0, profile.dailyStreak ?? 0);
  }
  if (profile.lastActiveDate === yesterday) {
    return Math.max(0, profile.dailyStreak ?? 0);
  }
  return 0;
}

/**
 * Called ONLY when the player finishes a game.
 * Lights up today's flame and increments the streak (once per day).
 */
export function recordGamePlayedStreak(profile: UserProfile): {
  changed: boolean;
  incremented: boolean;
  nextProfile: UserProfile;
} {
  const today = getLocalDateKey();
  const yesterday = getYesterdayDateKey();
  const existingDays = Array.isArray(profile.activeDays) ? profile.activeDays : [];
  const hasToday = existingDays.includes(today);

  // Already lit up today — keep streak count as-is
  if (profile.lastActiveDate === today && hasToday && (profile.dailyStreak ?? 0) >= 1) {
    return { changed: false, incremented: false, nextProfile: profile };
  }

  let nextStreak = 1;
  if (profile.lastActiveDate === yesterday && (profile.dailyStreak ?? 0) >= 1) {
    nextStreak = (profile.dailyStreak ?? 0) + 1;
  } else if (profile.lastActiveDate === today && (profile.dailyStreak ?? 0) >= 1) {
    nextStreak = profile.dailyStreak;
  }

  const nextBest = Math.max(profile.bestDailyStreak ?? 0, nextStreak);
  const nextDays = hasToday
    ? existingDays.slice(-14)
    : [...existingDays.filter((d) => d !== today), today].slice(-14);

  const nextProfile: UserProfile = {
    ...profile,
    dailyStreak: nextStreak,
    bestDailyStreak: nextBest,
    lastActiveDate: today,
    activeDays: nextDays,
  };

  return { changed: true, incremented: true, nextProfile };
}

/**
 * Normalizes a broken streak back to 0 on load if the player missed yesterday.
 * Never lights up today's flame or increments the streak just by opening the app!
 */
export function normalizeMissedStreak(profile: UserProfile): {
  changed: boolean;
  nextProfile: UserProfile;
} {
  const today = getLocalDateKey();
  const yesterday = getYesterdayDateKey();
  const last = profile.lastActiveDate;

  if (!last) {
    if ((profile.dailyStreak ?? 0) !== 0) {
      return { changed: true, nextProfile: { ...profile, dailyStreak: 0 } };
    }
    return { changed: false, nextProfile: profile };
  }

  if (last === today || last === yesterday) {
    return { changed: false, nextProfile: profile };
  }

  // Missed at least one full day — streak drops to 0 until they play again
  if ((profile.dailyStreak ?? 0) !== 0) {
    return { changed: true, nextProfile: { ...profile, dailyStreak: 0 } };
  }
  return { changed: false, nextProfile: profile };
}

export interface DayStripItem {
  key: string;
  label: string;
  active: boolean;
  isToday: boolean;
}

const WEEK_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/**
 * Today lights up ONLY when today's key is actually recorded in activeDays (after playing a game).
 */
export function getLast7DaysStrip(activeDays?: string[]): DayStripItem[] {
  const activeSet = new Set(Array.isArray(activeDays) ? activeDays : []);
  const todayKey = getLocalDateKey();
  const items: DayStripItem[] = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    const key = getLocalDateKey(d);
    items.push({
      key,
      label: WEEK_LABELS[d.getDay()],
      active: activeSet.has(key),
      isToday: key === todayKey,
    });
  }
  return items;
}
