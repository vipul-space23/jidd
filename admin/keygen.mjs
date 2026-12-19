/* global Buffer */
/**
 * JIDD Admin License Tool (KEEP PRIVATE — NEVER SHIP IN APP)
 *
 * Usage:
 *   node admin/keygen.mjs generate-keys
 *   node admin/keygen.mjs sign JIDD-XXXX-XXXX-XXXX
 *
 * Note: This tool uses Node's built-in Ed25519 key format compatible with
 * tweetnacl's detached signature format (64-byte signature, 32-byte pubkey).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import nacl from 'tweetnacl';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PRIVATE_KEY_PATH = path.join(__dirname, 'private.key');
const PUBLIC_KEY_PATH = path.join(__dirname, 'public.key');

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

const [, , command, arg] = process.argv;

if (command === 'generate-keys') {
  if (fs.existsSync(PRIVATE_KEY_PATH)) {
    console.error(
      'ERROR: admin/private.key already exists! Delete or back it up first if you really want new keys.'
    );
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
    console.error('Usage: node admin/keygen.mjs sign <DEVICE_ID>');
    process.exit(1);
  }
  if (!fs.existsSync(PRIVATE_KEY_PATH)) {
    console.error('ERROR: admin/private.key not found. Run "node admin/keygen.mjs generate-keys" first.');
    process.exit(1);
  }

  const secretB64 = fs.readFileSync(PRIVATE_KEY_PATH, 'utf8').trim();
  const secretKey = new Uint8Array(Buffer.from(secretB64, 'base64'));
  const deviceId = normalizeDeviceId(arg);
  const message = new TextEncoder().encode(`JIDD|${deviceId}`);
  const signature = nacl.sign.detached(message, secretKey);
  const licenseCode = `JIDD1.${deviceId}.${toBase64Url(signature)}`;

  console.log('\nDevice ID:   ', deviceId);
  console.log('License Code:', licenseCode, '\n');
} else {
  console.log('Usage:');
  console.log('  node admin/keygen.mjs generate-keys');
  console.log('  node admin/keygen.mjs sign <DEVICE_ID>');
}
