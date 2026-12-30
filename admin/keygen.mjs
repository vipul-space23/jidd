/* global Buffer */
/**
 * JIDD Admin License Tool (KEEP PRIVATE — NEVER SHIP IN APP)
 *
 * Usage:
 *   node admin/keygen.mjs generate-keys
 *   node admin/keygen.mjs sign JIDD-XXXX-XXXX-XXXX [1m|3m|6m|1y|lifetime]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nacl from 'tweetnacl';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PRIVATE_KEY_PATH = path.join(__dirname, 'private.key');
const PUBLIC_KEY_PATH = path.join(__dirname, 'public.key');

const DURATION_DAYS = {
  '1m': 30,
  '3m': 90,
  '6m': 180,
  '1y': 365,
};

function toBase64Url(bytes) {
  return Buffer.from(bytes)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function normalizeDeviceId(id) {
  return id.trim().toUpperCase();
}

function addDaysYmd(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = String(d.getFullYear());
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

const [, , command, arg, durationArg] = process.argv;

if (command === 'generate-keys') {
  if (fs.existsSync(PRIVATE_KEY_PATH)) {
    console.error('ERROR: admin/private.key already exists! Back it up before regenerating.');
    process.exit(1);
  }
  const kp = nacl.sign.keyPair();
  const secretB64 = Buffer.from(kp.secretKey).toString('base64');
  const publicB64 = Buffer.from(kp.publicKey).toString('base64');

  fs.writeFileSync(PRIVATE_KEY_PATH, secretB64, { encoding: 'utf8', mode: 0o600 });
  fs.writeFileSync(PUBLIC_KEY_PATH, publicB64, { encoding: 'utf8' });

  console.log('\nKeys generated!');
  console.log('Private key saved to: admin/private.key  (KEEP SECRET — never share!)');
  console.log('Public key saved to:  admin/public.key');
  console.log('\nPaste this PUBLIC_KEY_B64 into src/lib/license.ts:\n');
  console.log(`  ${publicB64}\n`);
} else if (command === 'sign') {
  if (!arg) {
    console.error('Usage: node admin/keygen.mjs sign <DEVICE_ID> [1m|3m|6m|1y|lifetime]');
    process.exit(1);
  }
  if (!fs.existsSync(PRIVATE_KEY_PATH)) {
    console.error('ERROR: admin/private.key not found.');
    process.exit(1);
  }

  const secretB64 = fs.readFileSync(PRIVATE_KEY_PATH, 'utf8').trim();
  const secretKey = new Uint8Array(Buffer.from(secretB64, 'base64'));
  const deviceId = normalizeDeviceId(arg);
  const dur = (durationArg || '3m').toLowerCase();

  let licenseCode = '';
  let expiryLabel = 'Lifetime';

  if (dur === 'lifetime') {
    const message = new TextEncoder().encode(`JIDD|${deviceId}`);
    const signature = nacl.sign.detached(message, secretKey);
    licenseCode = `JIDD1.${deviceId}.${toBase64Url(signature)}`;
  } else {
    const days = DURATION_DAYS[dur];
    if (!days) {
      console.error('Invalid duration. Use: 1m, 3m, 6m, 1y, or lifetime');
      process.exit(1);
    }
    const ymd = addDaysYmd(days);
    expiryLabel = `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)} (${dur})`;
    const message = new TextEncoder().encode(`JIDD|${deviceId}|${ymd}`);
    const signature = nacl.sign.detached(message, secretKey);
    licenseCode = `JIDD2.${deviceId}.${ymd}.${toBase64Url(signature)}`;
  }

  console.log('\nDevice ID:   ', deviceId);
  console.log('Expires:     ', expiryLabel);
  console.log('License Code:', licenseCode, '\n');
} else {
  console.log('Usage:');
  console.log('  node admin/keygen.mjs generate-keys');
  console.log('  node admin/keygen.mjs sign <DEVICE_ID> [1m|3m|6m|1y|lifetime]');
}
