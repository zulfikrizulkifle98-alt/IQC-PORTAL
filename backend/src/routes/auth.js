/**
 * routes/auth.js - LOGIN
 *
 *   POST /api/auth/login      { username, password }          -> { token, user }   (public)
 *   GET  /api/auth/me                                          -> { user }
 *   POST /api/auth/password   { oldPassword, newPassword }     -> { ok: true }
 *
 * Wrong passwords are slowed down: 8 failed tries per user + address blocks login for 10 minutes.
 */
import { HttpError } from '../http.js';
import { hashPassword, verifyPassword, signToken } from '../auth.js';

export const publicUser = (u) => ({ id: u.id, username: u.username, name: u.name, role: u.role, stamp: u.stamp || '' });
const fails = new Map(); // "ip|username" -> { n, until }

export function authRoutes(router, { repo, config, secret }) {
  router.add('POST', '/auth/login', ({ body, ip }) => {
    const username = String(body?.username || '').trim();
    const password = String(body?.password || '');
    const key = `${ip}|${username.toLowerCase()}`;
    const f = fails.get(key);
    if (f && f.n >= 8 && f.until > Date.now()) throw new HttpError(429, 'Too many failed attempts. Try again in a few minutes.');
    const u = username ? repo.users.byName(username) : null;
    // verify even when the user is unknown, so the response time does not reveal which names exist
    const ok = verifyPassword(password, u?.pass_hash ?? 'scrypt$00$00') && u && u.active;
    if (!ok) {
      fails.set(key, { n: (f && f.until > Date.now() ? f.n : 0) + 1, until: Date.now() + 10 * 60_000 });
      throw new HttpError(401, 'Wrong username or password.');
    }
    fails.delete(key);
    return { token: signToken({ uid: u.id }, secret, config.tokenHours), user: publicUser(u) };
  }, { public: true });

  router.add('GET', '/auth/me', ({ user }) => ({ user: publicUser(user) }));

  // a person chooses his or her own stamp (the admin can also set it for anybody in Users)
  router.add('PUT', '/auth/stamp', ({ user, body }) => {
    const st = String(body?.stamp || '');
    if (st && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(st)) throw new HttpError(400, 'The stamp must be a PNG, JPEG or WEBP image.');
    if (st.length > 600 * 1024) throw new HttpError(413, 'The stamp image is too large (max about 400 KB).');
    repo.users.update(user.id, { stamp: st });
    return { stamp: st };
  });

  router.add('POST', '/auth/password', ({ user, body }) => {
    const next = String(body?.newPassword || '');
    if (!verifyPassword(String(body?.oldPassword || ''), user.pass_hash)) throw new HttpError(400, 'The current password is not correct.');
    if (next.length < 8) throw new HttpError(400, 'New password must be at least 8 characters.');
    repo.users.update(user.id, { pass_hash: hashPassword(next) });
    return { ok: true };
  });
}
