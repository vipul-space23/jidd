import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export const SECURE_KEYS = {
  DEVICE_ID: 'jidd_device_id',
  LICENSE_CODE: 'jidd_license_code',
  STEP1_TEST: 'jidd_sec_step1_test',
} as const;

const WEB_PREFIX = 'jidd_sec_';
const memoryFallback = new Map<string, string>();

function getWebStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Restricted webview / SSR
  }
  return null;
}

/**
 * Store a sensitive string (e.g. Device ID or license code).
 * Uses expo-secure-store on iOS/Android and localStorage fallback on web.
 */
export async function setSecureItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    const ls = getWebStorage();
    if (ls) {
      ls.setItem(WEB_PREFIX + key, value);
    } else {
      memoryFallback.set(key, value);
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

/**
 * Retrieve a sensitive string. Returns null if not found.
 */
export async function getSecureItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    const ls = getWebStorage();
    return ls
      ? ls.getItem(WEB_PREFIX + key)
      : (memoryFallback.get(key) ?? null);
  }
  return SecureStore.getItemAsync(key);
}

/**
 * Delete a sensitive string.
 */
export async function deleteSecureItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    const ls = getWebStorage();
    if (ls) {
      ls.removeItem(WEB_PREFIX + key);
    } else {
      memoryFallback.delete(key);
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}
