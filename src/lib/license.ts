import nacl from 'tweetnacl';

import { en } from '@/i18n/en';
import { getSecureItem, SECURE_KEYS, setSecureItem } from '@/lib/secureStore';

/**
 * Embedded Ed25519 PUBLIC key (safe to ship inside the app).
 * Corresponding PRIVATE key lives only in admin/private.key (never ship it).
 */
export const PUBLIC_KEY_B64 = 'wZd1+LOxsIvrrrmDZrEJo1MmPymkpUrVJkP0AQIM2RU=';

const LICENSE_PREFIX = 'JIDD1';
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
    let code = str.charCodeAt(i);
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
  | { ok: true }
  | { ok: false; error: string };

/**
 * Verifies a license code offline using the embedded Ed25519 public key.
 * Expected format: JIDD1.<DEVICE_ID>.<BASE64URL_SIGNATURE>
 */
export function verifyLicenseCode(code: string, expectedDeviceId: string): VerifyResult {
  const trimmed = code.trim();
  if (!trimmed) {
    return { ok: false, error: en.license.errorEmpty };
  }

  const parts = trimmed.split('.');
  if (parts.length !== 3 || parts[0] !== LICENSE_PREFIX) {
    return { ok: false, error: en.license.errorInvalidFormat };
  }

  const codeDeviceId = normalizeDeviceId(parts[1]);
  const targetDeviceId = normalizeDeviceId(expectedDeviceId);
  if (codeDeviceId !== targetDeviceId) {
    return { ok: false, error: en.license.errorDeviceMismatch };
  }

  const signature = decodeBase64Url(parts[2]);
  const publicKey = decodeBase64(PUBLIC_KEY_B64);
  if (!signature || signature.length !== nacl.sign.signatureLength || !publicKey) {
    return { ok: false, error: en.license.errorInvalidFormat };
  }

  const message = encodeUtf8(`JIDD|${codeDeviceId}`);
  const valid = nacl.sign.detached.verify(message, signature, publicKey);

  if (!valid) {
    return { ok: false, error: en.license.errorBadSignature };
  }
  return { ok: true };
}

/**
 * Checks whether a valid license for this device is already stored.
 */
export async function isLicenseValid(): Promise<boolean> {
  const deviceId = await getSecureItem(SECURE_KEYS.DEVICE_ID);
  const code = await getSecureItem(SECURE_KEYS.LICENSE_CODE);
  if (!deviceId || !code) return false;
  return verifyLicenseCode(code, deviceId).ok;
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
