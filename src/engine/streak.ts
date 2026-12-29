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
 * Updates daily login/play streak based on local calendar days.
 * Consecutive days increment the flame streak; missing a day restarts at 1.
 */
export function computeUpdatedDailyStreak(profile: UserProfile): {
  changed: boolean;
  incremented: boolean;
  nextProfile: UserProfile;
} {
  const today = getLocalDateKey();
  const yesterday = getYesterdayDateKey();
  const existingDays = Array.isArray(profile.activeDays) ? profile.activeDays : [];
  const hasToday = existingDays.includes(today);
  const nextDays = hasToday
    ? existingDays.slice(-14)
    : [...existingDays.filter((d) => d !== today), today].slice(-14);

  // Already checked in today
  if (profile.lastActiveDate === today && (profile.dailyStreak ?? 0) >= 1 && hasToday) {
    return { changed: false, incremented: false, nextProfile: profile };
  }

  let nextStreak = 1;
  let incremented = false;

  if (profile.lastActiveDate === yesterday && (profile.dailyStreak ?? 0) >= 1) {
    nextStreak = (profile.dailyStreak ?? 0) + 1;
    incremented = true;
  } else if (profile.lastActiveDate === today && (profile.dailyStreak ?? 0) >= 1) {
    nextStreak = profile.dailyStreak;
  } else {
    nextStreak = 1;
    incremented = (profile.dailyStreak ?? 0) === 0;
  }

  const nextBest = Math.max(profile.bestDailyStreak ?? 0, nextStreak);
  const nextProfile: UserProfile = {
    ...profile,
    dailyStreak: nextStreak,
    bestDailyStreak: nextBest,
    lastActiveDate: today,
    activeDays: nextDays,
  };

  return { changed: true, incremented, nextProfile };
}

export interface DayStripItem {
  key: string;
  label: string;
  active: boolean;
  isToday: boolean;
}

const WEEK_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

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
      active: activeSet.has(key) || key === todayKey,
      isToday: key === todayKey,
    });
  }
  return items;
}
