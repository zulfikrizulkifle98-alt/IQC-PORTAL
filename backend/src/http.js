/**
 * http.js - TINY WEB LAYER (router, JSON body, static files)
 *
 * Replaces a framework such as Express so the backend needs no npm install.
 *   HttpError        throw new HttpError(404, 'Not found') anywhere in a route to send that error
 *   createRouter     add(method, '/path/:param', handler, { roles: [...] })
 *   readJson         reads and checks the request body (size limited)
 *   serveStatic      serves the built frontend (frontend/dist) for everything that is not /api
 */
import fs from 'node:fs';
import path from 'node:path';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export function createRouter() {
  const routes = [];
  return {
    add(method, pattern, handler, opts = {}) {
      const keys = [];
      const re = new RegExp('^' + pattern.replace(/:([a-zA-Z]+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
      routes.push({ method, re, keys, handler, opts });
    },
    match(method, pathname) {
      let pathFound = false;
      for (const r of routes) {
        const m = r.re.exec(pathname);
        if (!m) continue;
        pathFound = true;
        if (r.method !== method) continue;
        const params = {};
        r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
        return { route: r, params };
      }
      return { pathFound };
    },
  };
}

export async function readJson(req, limit = 25 * 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > limit) throw new HttpError(413, 'Request is too large.');
    chunks.push(c);
  }
  if (size === 0) return undefined;
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new HttpError(400, 'Body is not valid JSON.'); }
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.map': 'application/json',
};

export function serveStatic(dir, pathname, res) {
  if (!fs.existsSync(path.join(dir, 'index.html'))) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Frontend is not built yet. Run "npm run build" in the frontend folder (or use npm run dev).');
    return;
  }
  let file = path.join(dir, decodeURIComponent(pathname));
  const rel = path.relative(dir, file);
  if (rel.startsWith('..') || path.isAbsolute(rel)) { res.writeHead(403); res.end(); return; } // block ../ tricks
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dir, 'index.html');
  const ext = path.extname(file);
  const headers = { 'Content-Type': TYPES[ext] || 'application/octet-stream' };
  if (/\/assets\//.test(file)) headers['Cache-Control'] = 'public, max-age=31536000, immutable';
  else headers['Cache-Control'] = 'no-cache';                                 // index.html, sw.js, manifest
  res.writeHead(200, headers);
  fs.createReadStream(file).pipe(res);
}

// return reply(201, {...}) from a route to choose the status code; plain values are sent as 200
export const reply = (status, body) => ({ __reply: true, status, body });
