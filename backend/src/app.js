/**
 * app.js - BUILDS THE SERVER
 *
 * createApp(config) opens the database, makes sure the first admin exists, registers all routes and
 * returns a Node http server. Used by server.js (real run) and by test/api.test.js (tests).
 *
 * For each request it does:  CORS -> find route -> check login token -> check role -> read JSON body
 *                            -> run the route -> send JSON (or an error).
 * Anything that is not /api/... is treated as a request for the website files (frontend/dist).
 */
import http from 'node:http';
import crypto from 'node:crypto';
import { openDb, makeRepo } from './db.js';
import { hashPassword, verifyToken } from './auth.js';
import { HttpError, createRouter, readJson, serveStatic } from './http.js';
import { authRoutes } from './routes/auth.js';
import { userRoutes } from './routes/users.js';
import { dataRoutes } from './routes/data.js';
import { syncRoutes } from './routes/sync.js';
import { reportRoutes } from './routes/reports.js';
import { logkeeperRoutes } from './routes/logkeeper.js';
import { reportFileRoutes } from './routes/reportfiles.js';
import { makeReports } from './reports.js';

export function createApp(config) {
  const log = (...a) => { if (!config.quiet) console.log(...a); };
  const db = openDb(config.dbPath);
  const repo = makeRepo(db);

  // token secret: from .env, otherwise created once and remembered in the database
  let secret = config.secret || repo.getMeta('secret');
  if (!secret) { secret = crypto.randomBytes(32).toString('hex'); repo.setMeta('secret', secret); }

  // first start: create the administrator
  if (repo.users.count() === 0) {
    const generated = !config.adminPassword;
    const password = config.adminPassword || crypto.randomBytes(9).toString('base64url');
    repo.users.create({ username: config.adminUser, name: 'Administrator', role: 'admin', passHash: hashPassword(password) });
    log(`\n  First admin created.  Username: ${config.adminUser}` + (generated ? `   Password: ${password}   (change it after logging in)\n` : '\n'));
  }

  // readable per-format report tables (childpart / backing / fiber), rebuilt from the saved inspections at every start
  const reports = makeReports(db, repo);
  try { reports.rebuildAll(); } catch (e) { console.error('Could not rebuild the report tables:', e); }

  const router = createRouter();
  const ctxShared = { repo, config, secret, reports };
  authRoutes(router, ctxShared);
  userRoutes(router, ctxShared);
  dataRoutes(router, ctxShared);
  syncRoutes(router, ctxShared);
  reportRoutes(router, ctxShared);
  logkeeperRoutes(router, ctxShared);
  reportFileRoutes(router, ctxShared);

  const send = (res, status, body) => {
    const json = JSON.stringify(body ?? null);
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(json);
  };

  async function handle(req, res) {
    const url = new URL(req.url, 'http://localhost');
    if (config.corsOrigin) {
      res.setHeader('Access-Control-Allow-Origin', config.corsOrigin);
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Vary', 'Origin');
      if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
    }
    if (!url.pathname.startsWith('/api/')) {
      if (req.method === 'GET' || req.method === 'HEAD') return serveStatic(config.staticDir, url.pathname, res);
      return send(res, 404, { error: 'Not found.' });
    }
    try {
      const { route, params, pathFound } = router.match(req.method, url.pathname.slice(4));
      if (!route) throw new HttpError(pathFound ? 405 : 404, pathFound ? 'Method not allowed.' : 'Unknown API address.');

      let user = null;
      if (!route.opts.public) {
        const m = /^Bearer (.+)$/.exec(req.headers.authorization || '');
        const payload = m && verifyToken(m[1], secret);
        user = payload && repo.users.byId(payload.uid);
        if (!user || !user.active) throw new HttpError(401, 'Please log in.');
        if (route.opts.roles && !route.opts.roles.includes(user.role)) throw new HttpError(403, 'Your account is not allowed to do this.');
      }
      const body = ['POST', 'PUT', 'PATCH'].includes(req.method) ? await readJson(req) : undefined;
      const out = await route.handler({ req, params, query: url.searchParams, body, user, ip: req.socket.remoteAddress || '' });
      if (out && out.__reply) send(res, out.status, out.body); else send(res, 200, out);
    } catch (e) {
      if (e instanceof HttpError) return send(res, e.status, { error: e.message });
      console.error('Unexpected error:', e);
      send(res, 500, { error: 'Server error.' });
    }
  }

  const server = http.createServer((req, res) => { handle(req, res); });
  return {
    server, repo, config,
    listen: (port = config.port) => new Promise((ok) => server.listen(port, () => ok(server.address().port))),
    close: () => new Promise((ok) => { server.close(() => { db.close(); ok(); }); server.closeAllConnections?.(); }),
  };
}
