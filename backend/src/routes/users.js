/**
 * routes/users.js - USER MANAGEMENT (administrators only)
 *
 *   GET   /api/users                                             -> [ { id, username, name, role, active } ]
 *   POST  /api/users   { username, name, password, role }        -> the new user
 *   PATCH /api/users/:id  { name?, role?, active?, password?, stamp? }   (stamp = PNG/JPEG data URL, '' removes it)   -> the updated user
 *   DELETE /api/users/:id                                         -> { ok: true }  (not yourself, not the last admin)
 *
 * Roles: admin (everything + users), manager (approves checksheets), executive (verifies checksheets),
 * inspector (keys in checksheets and data), viewer (read only).
 * A user can be switched off (active = false) to keep the account, or deleted for good.
 * Records they saved keep their name in "updated by"; a deleted person's login stops working at once.
 */
import { HttpError, reply } from '../http.js';
import { hashPassword } from '../auth.js';

export const ROLES = ['admin', 'manager', 'executive', 'inspector', 'viewer'];
const shape = (u) => ({ id: u.id, username: u.username, name: u.name, role: u.role, active: !!u.active, createdAt: u.created_at, stamp: u.stamp || '' });

export function userRoutes(router, { repo }) {
  const admin = { roles: ['admin'] };

  router.add('GET', '/users', () => repo.users.list().map(shape), admin);

  router.add('POST', '/users', ({ body }) => {
    const username = String(body?.username || '').trim();
    if (!/^[A-Za-z0-9._-]{3,32}$/.test(username)) throw new HttpError(400, 'Username: 3-32 letters, numbers, dot, dash or underscore.');
    if (!ROLES.includes(body?.role)) throw new HttpError(400, 'Role must be admin, manager, executive, inspector or viewer.');
    if (String(body?.password || '').length < 8) throw new HttpError(400, 'Password must be at least 8 characters.');
    if (repo.users.byName(username)) throw new HttpError(409, 'That username is already used.');
    const id = repo.users.create({ username, name: String(body.name || '').trim(), role: body.role, passHash: hashPassword(body.password) });
    return reply(201, shape(repo.users.byId(id)));
  }, admin);

  router.add('PATCH', '/users/:id', ({ params, body, user }) => {
    const target = repo.users.byId(Number(params.id));
    if (!target) throw new HttpError(404, 'User not found.');
    const f = {};
    if (body?.name !== undefined) f.name = String(body.name).trim();
    if (body?.role !== undefined) { if (!ROLES.includes(body.role)) throw new HttpError(400, 'Bad role.'); f.role = body.role; }
    if (body?.active !== undefined) f.active = body.active ? 1 : 0;
    if (body?.stamp !== undefined) {
      const st = String(body.stamp || '');
      if (st && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(st)) throw new HttpError(400, 'The stamp must be a PNG, JPEG or WEBP image.');
      if (st.length > 600 * 1024) throw new HttpError(413, 'The stamp image is too large (max about 400 KB).');
      f.stamp = st;
    }
    if (body?.password !== undefined) {
      if (String(body.password).length < 8) throw new HttpError(400, 'Password must be at least 8 characters.');
      f.pass_hash = hashPassword(body.password);
    }
    // never leave the system without an active administrator
    const losesAdmin = target.role === 'admin' && target.active && ((f.role && f.role !== 'admin') || f.active === 0);
    if (losesAdmin && repo.users.activeAdmins() <= 1) throw new HttpError(400, 'There must be at least one active admin.');
    repo.users.update(target.id, f);
    return shape(repo.users.byId(target.id));
  }, admin);

  router.add('DELETE', '/users/:id', ({ params, user }) => {
    const target = repo.users.byId(Number(params.id));
    if (!target) throw new HttpError(404, 'User not found.');
    if (target.id === user.id) throw new HttpError(400, 'You cannot delete your own account.');
    if (target.role === 'admin' && target.active && repo.users.activeAdmins() <= 1) throw new HttpError(400, 'There must be at least one active admin.');
    repo.users.remove(target.id);
    return { ok: true, id: target.id };
  }, admin);
}
