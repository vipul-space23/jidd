import nacl from 'tweetnacl';

import { en } from '@/i18n/en';
import { getSecureItem, SECURE_KEYS, setSecureItem } from '@/lib/secureStore';

/**
 * Embedded Ed25519 PUBLIC key (safe to ship inside the app).
 * Corresponding PRIVATE key lives only in admin/private.key (never ship it).
 */
export const PUBLIC_KEY_B64 = 'wZd1+LOxsIvrrrmDZrEJo1MmPymkpUrVJkP0AQIM2RU=';

const LICENSE_PREFIX_V1 = 'JIDD1';
const LICENSE_PREFIX_V2 = 'JIDD2';
const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function decodeBase64(input: string): Uint8Array | null {
  const clean = input.replace(/=+$/, '').replace(/\s+/g, '');
  if (clean.length % 4 === 1) return null;

  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;

  for (let i = 0; i < clean.length; i++) {
    const val = BASE64_CHARS.indexOf(clean[i]);
    if (val === -1) return null;
    buffer = (buffer << 6) | val;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return new Uint8Array(bytes);
}

function decodeBase64Url(input: string): Uint8Array | null {
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/');
  return decodeBase64(b64);
}

function encodeUtf8(str: string): Uint8Array {
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else {
      bytes.push(
        0xe0 | (code >> 12),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f)
      );
    }
  }
  return new Uint8Array(bytes);
}

function randomChunk(len: number): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

function getTodayYmd(): string {
  const now = new Date();
  const y = String(now.getFullYear());
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export function formatYmd(ymd: string): string {
  if (!/^\d{8}$/.test(ymd)) return ymd;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const y = ymd.slice(0, 4);
  const m = Number(ymd.slice(4, 6)) - 1;
  const d = Number(ymd.slice(6, 8));
  return `${d} ${months[m] ?? ''} ${y}`;
}

export function normalizeDeviceId(id: string): string {
  return id.trim().toUpperCase();
}

/**
 * Returns the persistent Device ID for this phone/browser, creating one if missing.
 */
export async function getOrCreateDeviceId(): Promise<string> {
  const existing = await getSecureItem(SECURE_KEYS.DEVICE_ID);
  if (existing && existing.length > 0) {
    return existing;
  }
  const newId = `JIDD-${randomChunk(4)}-${randomChunk(4)}-${randomChunk(4)}`;
  await setSecureItem(SECURE_KEYS.DEVICE_ID, newId);
  return newId;
}

export type VerifyResult =
  | { ok: true; expiresYmd: string | null }
  | { ok: false; error: string; expired?: boolean; expiresYmd?: string };

/**
 * Verifies a license code offline using the embedded Ed25519 public key.
 * - V2 (with expiry): JIDD2.<DEVICE_ID>.<YYYYMMDD>.<BASE64URL_SIGNATURE>
 * - V1 (legacy lifetime): JIDD1.<DEVICE_ID>.<BASE64URL_SIGNATURE>
 */
export function verifyLicenseCode(code: string, expectedDeviceId: string): VerifyResult {
  const trimmed = code.trim();
  if (!trimmed) {
    return { ok: false, error: en.license.errorEmpty };
  }

  const parts = trimmed.split('.');
  const publicKey = decodeBase64(PUBLIC_KEY_B64);
  if (!publicKey) {
    return { ok: false, error: en.license.errorInvalidFormat };
  }

  const targetDeviceId = normalizeDeviceId(expectedDeviceId);

  // V2: expiring license (1 month / 3 months / 6 months / 1 year)
  if (parts.length === 4 && parts[0] === LICENSE_PREFIX_V2) {
    const codeDeviceId = normalizeDeviceId(parts[1]);
    const expiresYmd = parts[2];
    const signature = decodeBase64Url(parts[3]);

    if (codeDeviceId !== targetDeviceId) {
      return { ok: false, error: en.license.errorDeviceMismatch };
    }
    if (!/^\d{8}$/.test(expiresYmd) || !signature || signature.length !== nacl.sign.signatureLength) {
      return { ok: false, error: en.license.errorInvalidFormat };
    }

    const message = encodeUtf8(`JIDD|${codeDeviceId}|${expiresYmd}`);
    const valid = nacl.sign.detached.verify(message, signature, publicKey);
    if (!valid) {
      return { ok: false, error: en.license.errorBadSignature };
    }

    if (getTodayYmd() > expiresYmd) {
      return {
        ok: false,
        expired: true,
        expiresYmd,
        error: `Your license expired on ${formatYmd(expiresYmd)}. Request a renewal code from Help below.`,
      };
    }

    return { ok: true, expiresYmd };
  }

  // V1: legacy lifetime license (kept working for old customers)
  if (parts.length === 3 && parts[0] === LICENSE_PREFIX_V1) {
    const codeDeviceId = normalizeDeviceId(parts[1]);
    const signature = decodeBase64Url(parts[2]);

    if (codeDeviceId !== targetDeviceId) {
      return { ok: false, error: en.license.errorDeviceMismatch };
    }
    if (!signature || signature.length !== nacl.sign.signatureLength) {
      return { ok: false, error: en.license.errorInvalidFormat };
    }

    const message = encodeUtf8(`JIDD|${codeDeviceId}`);
    const valid = nacl.sign.detached.verify(message, signature, publicKey);
    if (!valid) {
      return { ok: false, error: en.license.errorBadSignature };
    }
    return { ok: true, expiresYmd: null };
  }

  return { ok: false, error: en.license.errorInvalidFormat };
}

/**
 * Checks whether a valid, non-expired license for this device is stored.
 */
export async function isLicenseValid(): Promise<boolean> {
  const deviceId = await getSecureItem(SECURE_KEYS.DEVICE_ID);
  const code = await getSecureItem(SECURE_KEYS.LICENSE_CODE);
  if (!deviceId || !code) return false;
  return verifyLicenseCode(code, deviceId).ok;
}

/**
 * Returns the stored license verification status (useful to show expired notice).
 */
export async function getStoredLicenseStatus(): Promise<VerifyResult | null> {
  const deviceId = await getSecureItem(SECURE_KEYS.DEVICE_ID);
  const code = await getSecureItem(SECURE_KEYS.LICENSE_CODE);
  if (!deviceId || !code) return null;
  return verifyLicenseCode(code, deviceId);
}

/**
 * Verifies a license code against this device and saves it if valid.
 */
export async function activateWithCode(code: string): Promise<VerifyResult> {
  const deviceId = await getOrCreateDeviceId();
  const result = verifyLicenseCode(code, deviceId);
  if (result.ok) {
    await setSecureItem(SECURE_KEYS.LICENSE_CODE, code.trim());
  }
  return result;
}
