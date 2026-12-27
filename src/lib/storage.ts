import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export const STORAGE_KEYS = {
  PROFILE: 'jidd_profile',
  WORKOUT_PLAN: 'jidd_workout_plan',
  WORKOUT_LOGS: 'jidd_workout_logs',
  FOOD_LOGS: 'jidd_food_logs',
  CUSTOM_FOODS: 'jidd_custom_foods',
  PLAN_90_DAYS: 'jidd_plan_90_days',
  WEIGHT_LOGS: 'jidd_weight_logs',
  WATER_LOGS: 'jidd_water_logs',
  REMINDERS: 'jidd_reminders',
  NOTIFICATION_HISTORY: 'jidd_notification_history',
  STEP1_CHECK: 'jidd_step1_check',
  FOOD_PREFS: 'jidd_food_prefs',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

const memoryFallback = new Map<string, string>();

function getWebStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Private browsing or restricted webview
  }
  return null;
}

async function readRaw(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    const ls = getWebStorage();
    return ls ? ls.getItem(key) : (memoryFallback.get(key) ?? null);
  }
  return AsyncStorage.getItem(key);
}

async function writeRaw(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    const ls = getWebStorage();
    if (ls) {
      ls.setItem(key, value);
    } else {
      memoryFallback.set(key, value);
    }
    return;
  }
  await AsyncStorage.setItem(key, value);
}

async function deleteRaw(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    const ls = getWebStorage();
    if (ls) {
      ls.removeItem(key);
    } else {
      memoryFallback.delete(key);
    }
    return;
  }
  await AsyncStorage.removeItem(key);
}

/**
 * Read and parse a JSON value from local storage.
 */
export async function getItem<T>(key: string): Promise<T | null> {
  const raw = await readRaw(key);
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/**
 * Serialize and store a JSON value in local storage.
 */
export async function setItem<T>(key: string, value: T): Promise<void> {
  await writeRaw(key, JSON.stringify(value));
}

/**
 * Remove a single key from local storage.
 */
export async function removeItem(key: string): Promise<void> {
  await deleteRaw(key);
}

/**
 * Clear all JIDD app data keys from local storage.
 */
export async function clearAll(): Promise<void> {
  const keys = Object.values(STORAGE_KEYS);
  if (Platform.OS === 'web') {
    const ls = getWebStorage();
    for (const k of keys) {
      if (ls) ls.removeItem(k);
      memoryFallback.delete(k);
    }
    return;
  }
  await AsyncStorage.multiRemove(keys);
}

/**
 * Export all JIDD app data as a plain JSON-serializable object.
 */
export async function exportAll(): Promise<Record<string, unknown>> {
  const result: Record<string, unknown> = {};
  for (const key of Object.values(STORAGE_KEYS)) {
    const val = await getItem<unknown>(key);
    if (val !== null) {
      result[key] = val;
    }
  }
  return result;
}

/**
 * Restore JIDD app data from a previously exported object.
 */
export async function importAll(data: Record<string, unknown>): Promise<void> {
  const allowed = new Set<string>(Object.values(STORAGE_KEYS));
  for (const [key, value] of Object.entries(data)) {
    if (allowed.has(key)) {
      await setItem(key, value);
    }
  }
}
