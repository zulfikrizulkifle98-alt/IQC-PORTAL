/**
 * client.js - TALKS TO THE BACKEND (REST API)
 *
 * One small wrapper around fetch(). Every other file calls the server through it:
 *     await api.get('/inspections')      await api.put('/inspections/abc', doc)
 *     await api.post('/auth/login', {username, password})      await api.del('/suppliers/ACME')
 * It adds the login token to every request and turns failures into an ApiError
 * (status 0 = server not reachable, 401 = please log in again).
 *
 * Address of the API: VITE_API_URL (see frontend/.env.example). Default "/api" = same website address.
 */
const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const TOKEN_KEY = 'iqc-token';

export const getToken = () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } };
export const setToken = (t) => { try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ } };

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// Busy tracking for the progress bar: saving (POST/PUT/PATCH/DELETE) always counts, a read only when it is slow.
// The background sync poll is a read, so it never flashes the bar.
let inflight = 0;
const announce = () => { try { window.dispatchEvent(new CustomEvent('iqc-busy', { detail: inflight })); } catch { /* ignore */ } };
const track = async (method, run) => {
  const slowOnly = method === 'GET';
  let counted = false;
  const t = setTimeout(() => { counted = true; inflight++; announce(); }, slowOnly ? 700 : 0);
  try { return await run(); } finally { clearTimeout(t); if (counted) { inflight = Math.max(0, inflight - 1); announce(); } }
};

async function request(method, path, body) { return track(method, () => rawRequest(method, path, body)); }

async function rawRequest(method, path, body) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (getToken()) headers.Authorization = 'Bearer ' + getToken();
  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, 'Cannot reach the server.');
  }
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    // a logged-in user whose token stopped working (expired, account disabled) is sent back to the login screen
    if (res.status === 401 && getToken()) window.dispatchEvent(new Event('iqc-auth-expired'));
    throw new ApiError(res.status, data?.error || res.statusText || 'Request failed.');
  }
  return data;
}

export const api = {
  get: (p) => request('GET', p),
  post: (p, b) => request('POST', p, b),
  put: (p, b) => request('PUT', p, b),
  patch: (p, b) => request('PATCH', p, b),
  del: (p) => request('DELETE', p),
};
