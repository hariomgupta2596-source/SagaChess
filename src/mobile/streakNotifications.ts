import { LocalNotifications } from '@capacitor/local-notifications';
import { getLocalDateKey } from '../engine/streak';
import { SavedGame } from '../engine/types';
import { isNativeApp } from './nativeBridge';

const STREAK_NOTIF_ID = 7001;
const REMINDER_HOUR = 21; // 9:00 PM local time (3 hours before midnight)
const REMINDER_MINUTE = 0;
const LAST_WEB_REMINDER_KEY = 'gambit_last_streak_reminder_day';

export function hasPlayedGameToday(history: SavedGame[]): boolean {
  const today = getLocalDateKey();
  return history.some((g) => {
    try {
      return getLocalDateKey(new Date(g.date)) === today;
    } catch {
      return false;
    }
  });
}

export function getHoursLeftToday(): number {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return Math.max(1, Math.ceil((midnight.getTime() - now.getTime()) / (1000 * 60 * 60)));
}

/**
 * True when it's evening (8:00 PM or later) and the player has not finished a game today.
 */
export function isStreakAtRisk(history: SavedGame[]): boolean {
  const now = new Date();
  return now.getHours() >= 20 && !hasPlayedGameToday(history);
}

function buildReminderContent(streak: number): { title: string; body: string } {
  const title =
    streak >= 2
      ? `Don't lose your ${streak}-day streak! 🔥`
      : 'Keep your chess streak alive! 🔥';
  const body =
    'Only a few hours left today — play one quick game in Gambit to save your streak.';
  return { title, body };
}

function nextReminderDate(playedToday: boolean): Date {
  const now = new Date();
  const target = new Date(now);
  target.setHours(REMINDER_HOUR, REMINDER_MINUTE, 0, 0);
  if (playedToday || target.getTime() <= now.getTime() + 60_000) {
    target.setDate(target.getDate() + 1);
  }
  return target;
}

export async function getNotificationPermissionState(): Promise<'granted' | 'denied' | 'default'> {
  try {
    if (isNativeApp()) {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display === 'granted') return 'granted';
      if (perm.display === 'denied') return 'denied';
      return 'default';
    }
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'denied';
  } catch {
    return 'default';
  }
}

export async function requestStreakNotificationPermission(): Promise<boolean> {
  try {
    if (isNativeApp()) {
      const perm = await LocalNotifications.requestPermissions();
      return perm.display === 'granted';
    }
    if (typeof window !== 'undefined' && 'Notification' in window) {
      const res = await Notification.requestPermission();
      return res === 'granted';
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Schedules (or cancels) the end-of-day streak reminder notification.
 * - On Android app: schedules a real OS-level notification at 9:00 PM local time.
 * - If the player already played today, pushes the reminder to tomorrow at 9:00 PM.
 * - On Web: shows a single evening browser notification if permission is already granted.
 */
export async function syncStreakReminder(options: {
  enabled: boolean;
  streak: number;
  playedToday: boolean;
  requestIfDefault?: boolean;
}): Promise<void> {
  const { enabled, streak, playedToday, requestIfDefault = false } = options;

  try {
    if (isNativeApp()) {
      await LocalNotifications.cancel({ notifications: [{ id: STREAK_NOTIF_ID }] }).catch(() => {});
      if (!enabled) return;

      let perm = await LocalNotifications.checkPermissions();
      if (perm.display === 'prompt' && requestIfDefault) {
        perm = await LocalNotifications.requestPermissions();
      }
      if (perm.display !== 'granted') return;

      // High-importance Android channel so reminders appear visibly before end of day
      await LocalNotifications.createChannel?.({
        id: 'streak_reminders',
        name: 'Daily Streak Reminders',
        description: 'Reminds you a few hours before midnight to keep your streak alive.',
        importance: 4,
        visibility: 1,
        vibration: true,
      }).catch(() => {});

      const { title, body } = buildReminderContent(streak);
      const fireAt = nextReminderDate(playedToday);

      await LocalNotifications.schedule({
        notifications: [
          {
            id: STREAK_NOTIF_ID,
            title,
            body,
            channelId: 'streak_reminders',
            schedule: { at: fireAt, allowWhileIdle: true },
            sound: undefined,
            extra: { route: '/new-game' },
          },
        ],
      });
      return;
    }

    // Web browser fallback: send once per day if it's past 9:00 PM, not played yet, and allowed
    if (!enabled || playedToday) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    const now = new Date();
    if (now.getHours() < REMINDER_HOUR) return;

    const today = getLocalDateKey(now);
    if (localStorage.getItem(LAST_WEB_REMINDER_KEY) === today) return;

    localStorage.setItem(LAST_WEB_REMINDER_KEY, today);
    const { title, body } = buildReminderContent(streak);
    new Notification(title, {
      body,
      icon: '/icons/icon-192.png',
      tag: 'gambit-streak-reminder',
    });
  } catch {
    // Notifications are always best-effort
  }
}
