/**
 * auth.js - PASSWORDS AND LOGIN TOKENS
 *
 * hashPassword / verifyPassword : passwords are stored with scrypt + a random salt (never plain text).
 * signToken / verifyToken       : after login the browser gets a signed token (valid for TOKEN_HOURS).
 *                                 It is sent back on every request as "Authorization: Bearer <token>".
 * No extra libraries are used, only Node's built-in crypto.
 */
import crypto from 'node:crypto';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function verifyPassword(password, stored) {
  const [alg, saltHex, hashHex] = String(stored).split('$');
  if (alg !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

const b64 = (b) => Buffer.from(b).toString('base64url');

export function signToken(payload, secret, hours) {
  const body = b64(JSON.stringify({ ...payload, exp: Date.now() + hours * 3600_000 }));
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

// returns the payload, or null when the token is missing, altered or expired
export function verifyToken(token, secret) {
  const [body, sig] = String(token || '').split('.');
  if (!body || !sig) return null;
  const good = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  const a = Buffer.from(sig), b = Buffer.from(good);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString());
    return p.exp > Date.now() ? p : null;
  } catch { return null; }
}
