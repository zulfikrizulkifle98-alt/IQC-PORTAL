/**
 * routes/logkeeper.js - LOGKEEPER LINK (the person at the gate keys in what arrived)
 *
 *   GET  /api/logkeeper/:key        PUBLIC (needs the secret link key)   -> { suppliers: [...], recent: [...] }
 *   POST /api/logkeeper/:key        PUBLIC (needs the secret link key)   -> saves a new PENDING receiving
 *                                    body { supplier, doNumber, dateReceived }
 *   GET  /api/logkeeper-link        admin / manager                      -> { key }  (to build the link in Settings)
 *   POST /api/logkeeper-link/reset  admin                                -> { key }  (new key; the old link stops working)
 *
 * The Logkeeper has NO login. The secret key inside the link is the only protection, so the link works for
 * exactly one thing: adding a pending receiving (supplier + DO number). It cannot read or change anything else.
 * The receiving is saved like one made on "New receiving", so it shows up in the IQC portal as Pending.
 */
import crypto from 'node:crypto';
import { HttpError, reply } from '../http.js';

const KEY_META = 'logkeeper_key';
const newKey = () => crypto.randomBytes(18).toString('base64url');
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function logkeeperRoutes(router, { repo, reports }) {
  const getKey = () => {
    let k = repo.getMeta(KEY_META);
    if (!k) { k = newKey(); repo.setMeta(KEY_META, k); }
    return k;
  };
  const checkKey = (given) => {
    const a = Buffer.from(String(given || '')), b = Buffer.from(getKey());
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new HttpError(404, 'This link is not valid any more. Ask the IQC team for the new link.');
  };

  // simple brake against guessing and spamming: 40 requests per minute per address
  const hits = new Map();
  const brake = (ip) => {
    const now = Date.now(), list = (hits.get(ip) || []).filter((t) => now - t < 60_000);
    list.push(now); hits.set(ip, list);
    if (hits.size > 500) for (const [k, v] of hits) if (!v.some((t) => now - t < 60_000)) hits.delete(k);
    if (list.length > 40) throw new HttpError(429, 'Too many requests. Wait a minute and try again.');
  };

  const supplierNames = () => repo.suppliers.list().map((r) => r.key).sort((a, b) => a.localeCompare(b));
  const recent = () => repo.inspections.list().map((r) => r.data).filter((d) => d.source === 'logkeeper')
    .sort((a, b) => String(b.loggedAt || '').localeCompare(String(a.loggedAt || ''))).slice(0, 15)
    .map((d) => ({ supplier: d.supplier, doNumber: d.doNumber, dateReceived: d.dateReceived, status: d.status }));

  router.add('GET', '/logkeeper/:key', ({ params, ip }) => {
    brake(ip); checkKey(params.key);
    return { suppliers: supplierNames(), recent: recent() };
  }, { public: true });

  router.add('POST', '/logkeeper/:key', ({ params, body, ip }) => {
    brake(ip); checkKey(params.key);
    const supplier = String(body?.supplier ?? '').trim();
    const doNumber = String(body?.doNumber ?? '').replace(/\s+/g, ' ').trim();
    const dateReceived = String(body?.dateReceived ?? '');
    if (!supplierNames().includes(supplier)) throw new HttpError(400, 'Choose the supplier from the list.');
    if (!doNumber) throw new HttpError(400, 'Key in the DO number.');
    if (doNumber.length > 40) throw new HttpError(400, 'The DO number is too long.');
    if (!DATE.test(dateReceived)) throw new HttpError(400, 'The date is not valid.');
    const dup = repo.inspections.list().some((r) => r.data.supplier === supplier && String(r.data.doNumber || '').trim().toLowerCase() === doNumber.toLowerCase());
    if (dup) throw new HttpError(409, 'This DO number is already entered for this supplier.');
    const id = crypto.randomBytes(5).toString('hex').slice(0, 8);
    const doc = { id, dateReceived, supplier, doNumber, status: 'pending', model: '', lines: [], inspectedAt: null, source: 'logkeeper', loggedAt: new Date().toISOString() };
    repo.inspections.put(id, doc, 'Logkeeper');
    try { reports.save(doc); } catch (e) { console.error('Report tables:', e); }
    return reply(201, { ok: true, id, recent: recent() });
  }, { public: true });

  router.add('GET', '/logkeeper-link', () => ({ key: getKey() }), { roles: ['admin', 'manager'] });
  router.add('POST', '/logkeeper-link/reset', () => { const k = newKey(); repo.setMeta(KEY_META, k); return { key: k }; }, { roles: ['admin'] });
}
