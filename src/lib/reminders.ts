import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { getItem, setItem, STORAGE_KEYS } from '@/lib/storage';

export type ReminderKey =
  | 'breakfast'
  | 'lunch'
  | 'dinner'
  | 'workout'
  | 'water'
  | 'weighIn';

export interface ReminderSchedule {
  enabled: boolean;
  hour: number; // 0-23
  minute: number; // 0-59
  /** 1 = Sunday ... 7 = Saturday (used for weekly weigh-in) */
  weekday?: number;
}

export type ReminderSettings = Record<ReminderKey, ReminderSchedule>;

export type NotificationHistoryType = 'reminder' | 'test' | 'alert';

export interface NotificationHistoryItem {
  id: string;
  title: string;
  body: string;
  type: NotificationHistoryType;
  reminderKey?: ReminderKey;
  timestamp: string;
}

export type NotificationPermissionState = 'granted' | 'denied' | 'undetermined' | 'unavailable';

// New channel ID ensures Android applies default pop sound & HIGH importance
// (Android caches channel settings permanently after first creation).
export const REMINDER_CHANNEL_ID = 'jidd-reminders-v2';
const MAX_HISTORY_ITEMS = 100;

export const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export const REMINDER_META: {
  key: ReminderKey;
  title: string;
  message: string;
  defaultEnabled: boolean;
  defaultHour: number;
  defaultMinute: number;
  weekly?: boolean;
  defaultWeekday?: number;
  icon: 'sunny-outline' | 'restaurant-outline' | 'moon-outline' | 'barbell-outline' | 'water-outline' | 'scale-outline';
}[] = [
  {
    key: 'breakfast',
    title: 'Breakfast',
    message: 'Time for a protein-rich breakfast',
    defaultEnabled: true,
    defaultHour: 8,
    defaultMinute: 30,
    icon: 'sunny-outline',
  },
  {
    key: 'lunch',
    title: 'Lunch',
    message: 'Log your lunch — hit your protein target',
    defaultEnabled: true,
    defaultHour: 13,
    defaultMinute: 0,
    icon: 'restaurant-outline',
  },
  {
    key: 'dinner',
    title: 'Dinner',
    message: 'Time for a balanced dinner & sabzi',
    defaultEnabled: true,
    defaultHour: 20,
    defaultMinute: 0,
    icon: 'moon-outline',
  },
  {
    key: 'workout',
    title: 'Workout',
    message: 'Time to train. Stay consistent!',
    defaultEnabled: true,
    defaultHour: 18,
    defaultMinute: 0,
    icon: 'barbell-outline',
  },
  {
    key: 'water',
    title: 'Water',
    message: 'Drink a glass of water and stay hydrated',
    defaultEnabled: false,
    defaultHour: 11,
    defaultMinute: 0,
    icon: 'water-outline',
  },
  {
    key: 'weighIn',
    title: 'Weekly Weigh-In',
    message: 'Log your morning weight to track progress',
    defaultEnabled: true,
    defaultHour: 8,
    defaultMinute: 0,
    weekly: true,
    defaultWeekday: 1, // Sunday
    icon: 'scale-outline',
  },
];

export const DEFAULT_REMINDERS: ReminderSettings = {
  breakfast: { enabled: true, hour: 8, minute: 30 },
  lunch: { enabled: true, hour: 13, minute: 0 },
  dinner: { enabled: true, hour: 20, minute: 0 },
  workout: { enabled: true, hour: 18, minute: 0 },
  water: { enabled: false, hour: 11, minute: 0 },
  weighIn: { enabled: true, hour: 8, minute: 0, weekday: 1 },
};

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.max(min, Math.min(max, num));
}

export function formatReminderTime(hour: number, minute: number, weekday?: number): string {
  const safeHour = clampInt(hour, 0, 23, 8);
  const safeMinute = clampInt(minute, 0, 59, 0);
  const period = safeHour >= 12 ? 'PM' : 'AM';
  const displayHour = safeHour % 12 === 0 ? 12 : safeHour % 12;
  const displayMin = String(safeMinute).padStart(2, '0');
  const timeStr = `${displayHour}:${displayMin} ${period}`;
  if (typeof weekday === 'number' && weekday >= 1 && weekday <= 7) {
    return `${WEEKDAY_LABELS[weekday - 1]} ${timeStr}`;
  }
  return timeStr;
}

export function normalizeReminders(raw: unknown): ReminderSettings {
  const record = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const result = {} as ReminderSettings;

  for (const meta of REMINDER_META) {
    const val = record[meta.key];
    if (typeof val === 'boolean') {
      // Legacy boolean format migration
      result[meta.key] = {
        enabled: val,
        hour: meta.defaultHour,
        minute: meta.defaultMinute,
        ...(meta.weekly ? { weekday: meta.defaultWeekday ?? 1 } : {}),
      };
    } else if (val && typeof val === 'object') {
      const obj = val as Record<string, unknown>;
      result[meta.key] = {
        enabled: typeof obj.enabled === 'boolean' ? obj.enabled : meta.defaultEnabled,
        hour: clampInt(obj.hour, 0, 23, meta.defaultHour),
        minute: clampInt(obj.minute, 0, 59, meta.defaultMinute),
        ...(meta.weekly
          ? { weekday: clampInt(obj.weekday, 1, 7, meta.defaultWeekday ?? 1) }
          : {}),
      };
    } else {
      result[meta.key] = {
        enabled: meta.defaultEnabled,
        hour: meta.defaultHour,
        minute: meta.defaultMinute,
        ...(meta.weekly ? { weekday: meta.defaultWeekday ?? 1 } : {}),
      };
    }
  }

  return result;
}

export async function loadReminders(): Promise<ReminderSettings> {
  const saved = await getItem<unknown>(STORAGE_KEYS.REMINDERS);
  return normalizeReminders(saved);
}

export async function saveReminders(settings: ReminderSettings): Promise<void> {
  await setItem(STORAGE_KEYS.REMINDERS, settings);
}

export async function loadNotificationHistory(): Promise<NotificationHistoryItem[]> {
  const saved = await getItem<NotificationHistoryItem[]>(STORAGE_KEYS.NOTIFICATION_HISTORY);
  return Array.isArray(saved) ? saved : [];
}

export async function appendNotificationHistory(
  entry: Omit<NotificationHistoryItem, 'id' | 'timestamp'> & { id?: string; timestamp?: string }
): Promise<NotificationHistoryItem[]> {
  const current = await loadNotificationHistory();
  const id = entry.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  // Avoid duplicating the same notification identifier
  if (current.some((item) => item.id === id)) {
    return current;
  }
  const nextItem: NotificationHistoryItem = {
    id,
    title: entry.title,
    body: entry.body,
    type: entry.type,
    reminderKey: entry.reminderKey,
    timestamp: entry.timestamp ?? new Date().toISOString(),
  };
  const next = [nextItem, ...current].slice(0, MAX_HISTORY_ITEMS);
  await setItem(STORAGE_KEYS.NOTIFICATION_HISTORY, next);
  return next;
}

export async function clearNotificationHistory(): Promise<void> {
  await setItem<NotificationHistoryItem[]>(STORAGE_KEYS.NOTIFICATION_HISTORY, []);
}

let handlerConfigured = false;

export function configureNotificationHandler(): void {
  if (Platform.OS === 'web' || handlerConfigured) return;
  handlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: 'JIDD Daily Reminders',
    description: 'Sound & pop alerts for your JIDD meals, workouts, water, and weigh-ins.',
    // eslint-disable-next-line import/namespace
    importance: Notifications.AndroidImportance.MAX,
    sound: 'default',
    enableVibrate: true,
    vibrationPattern: [0, 220, 120, 220],
    enableLights: true,
    lightColor: '#FF5A1F',
    // eslint-disable-next-line import/namespace
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
}

/** Synthesizes a clean pop chime on web with zero audio file bloat. */
export function playWebPopSound(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // Autoplay policy or restricted browser context
  }
}

export async function getNotificationPermissionStatus(): Promise<NotificationPermissionState> {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unavailable';
    if (window.Notification.permission === 'granted') return 'granted';
    if (window.Notification.permission === 'denied') return 'denied';
    return 'undetermined';
  }
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status === 'granted') return 'granted';
    if (status === 'denied') return 'denied';
    return 'undetermined';
  } catch {
    return 'unavailable';
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    try {
      const res = await window.Notification.requestPermission();
      return res === 'granted';
    } catch {
      return false;
    }
  }
  try {
    await ensureAndroidChannel();
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === 'granted') return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.status === 'granted';
  } catch {
    return false;
  }
}

export async function syncReminderNotifications(
  settings: ReminderSettings,
  options?: { requestPermission?: boolean }
): Promise<{ scheduled: number; granted: boolean }> {
  if (Platform.OS === 'web') {
    const enabledCount = REMINDER_META.filter((m) => settings[m.key].enabled).length;
    const perm = options?.requestPermission
      ? await requestNotificationPermission()
      : (await getNotificationPermissionStatus()) === 'granted';
    return { scheduled: perm ? enabledCount : 0, granted: perm };
  }

  try {
    await ensureAndroidChannel();
    const perm = options?.requestPermission
      ? await requestNotificationPermission()
      : (await getNotificationPermissionStatus()) === 'granted';

    if (!perm) {
      return { scheduled: 0, granted: false };
    }

    const existing = await Notifications.getAllScheduledNotificationsAsync();
    for (const req of existing) {
      if (req.content.data?.source === 'jidd_reminder') {
        await Notifications.cancelScheduledNotificationAsync(req.identifier);
      }
    }

    let scheduled = 0;
    for (const meta of REMINDER_META) {
      const cfg = settings[meta.key];
      if (!cfg.enabled) continue;

      const trigger = meta.weekly
        ? {
            type: Notifications.SchedulableTriggerInputTypes.WEEKLY as const,
            weekday: clampInt(cfg.weekday, 1, 7, meta.defaultWeekday ?? 1),
            hour: clampInt(cfg.hour, 0, 23, meta.defaultHour),
            minute: clampInt(cfg.minute, 0, 59, meta.defaultMinute),
            channelId: REMINDER_CHANNEL_ID,
          }
        : {
            type: Notifications.SchedulableTriggerInputTypes.DAILY as const,
            hour: clampInt(cfg.hour, 0, 23, meta.defaultHour),
            minute: clampInt(cfg.minute, 0, 59, meta.defaultMinute),
            channelId: REMINDER_CHANNEL_ID,
          };

      await Notifications.scheduleNotificationAsync({
        content: {
          title: `JIDD • ${meta.title}`,
          body: meta.message,
          sound: 'default',
          data: {
            source: 'jidd_reminder',
            reminderKey: meta.key,
          },
        },
        trigger,
      });
      scheduled += 1;
    }

    return { scheduled, granted: true };
  } catch {
    return { scheduled: 0, granted: false };
  }
}

export async function sendTestNotification(): Promise<{
  ok: boolean;
  reason?: 'web_logged' | 'permission_denied' | 'error';
}> {
  const title = 'JIDD • Test Alert';
  const body = 'Notifications are working! Your custom reminders will arrive on time.';

  if (Platform.OS === 'web') {
    playWebPopSound();
    let webShown = false;
    try {
      if (typeof window !== 'undefined' && 'Notification' in window) {
        if (window.Notification.permission === 'default') {
          await window.Notification.requestPermission();
        }
        if (window.Notification.permission === 'granted') {
          new window.Notification(title, {
            body,
            icon: '/icon-192.png',
          });
          webShown = true;
        }
      }
    } catch {
      // Fallback to history log only
    }
    await appendNotificationHistory({
      title,
      body: webShown ? body : `${body} (Logged in history — allow browser alerts for popups.)`,
      type: 'test',
    });
    return { ok: true, reason: webShown ? undefined : 'web_logged' };
  }

  try {
    const granted = await requestNotificationPermission();
    if (!granted) {
      return { ok: false, reason: 'permission_denied' };
    }

    await ensureAndroidChannel();
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        data: {
          source: 'jidd_test',
        },
      },
      trigger: null,
    });

    await appendNotificationHistory({
      id,
      title,
      body,
      type: 'test',
    });

    return { ok: true };
  } catch {
    return { ok: false, reason: 'error' };
  }
}
