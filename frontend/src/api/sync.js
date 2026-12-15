/**
 * sync.js - KEEPS THIS BROWSER AND THE SERVER THE SAME
 *
 * The screens still read and write the zustand store exactly as before. This file sits beside it:
 *   - PUSH: when the store changes, the changed inspection / supplier is sent to the server
 *           (PUT /api/inspections/:id, PUT /api/suppliers/:name, DELETE ...). Sent after a short pause.
 *   - PULL: every 10 seconds (and when the tab comes back) it asks GET /api/sync?since=N and
 *           applies what other people changed.
 *   - AQL tables are shared too (PUT /api/settings/aql, admin only).
 *
 * Rules that avoid losing work:
 *   - A record you changed and not yet sent is never overwritten by a pull.
 *   - Versions: the server's version of your own save is remembered, so the echo is ignored.
 *   - No internet: changes wait in a queue and are retried every 5 seconds.
 *   - Two people editing the SAME inspection at the same moment: the last save wins.
 *
 * First login on a browser that still holds data from the old single-user version:
 * records the server does not have yet are uploaded once, then the server is the master copy.
 */
import { api } from './client';
import { useStore } from '../store/useStore';
import { getTables, setTables, onTablesChange } from '../data/aql';

const KINDS = ['inspections', 'suppliers'];
const keyOf = { inspections: (x) => x.id, suppliers: (x) => x.supplier };
const stateKey = { inspections: 'inspections', suppliers: 'catalog' };
const sorters = {
  inspections: (a, b) => String(b.dateReceived).localeCompare(String(a.dateReceived)),
  suppliers: (a, b) => a.supplier.localeCompare(b.supplier),
};
const pick = (s) => ({ inspections: s.inspections, catalog: s.catalog });

let running = false, seq = 0, remote = false, needResync = false, flushing = false;
let prev = null, unsub = null, offAql = null, pollTimer = null, flushTimer = null;
const known = { inspections: new Map(), suppliers: new Map(), settings: new Map() }; // key -> last server version
const dirty = { inspections: new Map(), suppliers: new Map(), aql: false };          // changes not sent yet

// ---------- status shown in the little badge ----------
let status = { state: 'idle', message: '', pending: 0, lastSync: 0 };
const pendingCount = () => dirty.inspections.size + dirty.suppliers.size + (dirty.aql ? 1 : 0);
function setStatus(patch) { status = { ...status, ...patch }; window.dispatchEvent(new Event('iqc-sync')); }
export const getSyncStatus = () => status;
export const subscribeSync = (cb) => { window.addEventListener('iqc-sync', cb); return () => window.removeEventListener('iqc-sync', cb); };

export const isApplyingRemote = () => remote;

// run a store update that came FROM the server, so the push watcher does not send it back
function applyRemote(fn) {
  remote = true;
  try { fn(); } finally { remote = false; }
  prev = pick(useStore.getState());
}

// ---------- PUSH ----------
function onStoreChange(s) {
  if (remote || !running || !prev) return;
  for (const kind of KINDS) {
    const list = s[stateKey[kind]], old = prev[stateKey[kind]];
    if (list === old) continue;
    const before = new Map(old.map((x) => [keyOf[kind](x), x]));
    for (const x of list) {
      const k = keyOf[kind](x);
      if (before.get(k) !== x) dirty[kind].set(k, 'put');
      before.delete(k);
    }
    for (const k of before.keys()) dirty[kind].set(k, 'del');
  }
  prev = pick(s);
  scheduleFlush();
}

function scheduleFlush(ms = 600) {
  clearTimeout(flushTimer);
  flushTimer = setTimeout(flush, ms);
  setStatus({ pending: pendingCount(), state: status.state === 'offline' ? 'offline' : 'syncing' });
}

async function send(kind, key, op) {
  const url = `/${kind}/${encodeURIComponent(key)}`;
  if (op === 'del') {
    try { const r = await api.del(url); known[kind].set(key, r.version); } catch (e) { if (e.status !== 404) throw e; }
    return;
  }
  const st = useStore.getState();
  const doc = kind === 'inspections' ? st.inspections.find((i) => i.id === key) : st.catalog.find((c) => c.supplier === key);
  if (!doc) return;
  const r = await api.put(url, doc);
  known[kind].set(key, r.version);
}

// returns true when it is fine to go on with the next item
function failed(e, requeue) {
  if (e.status === 401) return false;                       // AuthGate shows the login screen
  if (e.status === 0 || e.status >= 500) {                  // server down / no internet: try again later
    requeue();
    setStatus({ state: 'offline', message: e.message });
    scheduleFlush(5000);
    return false;
  }
  needResync = true;                                        // refused (e.g. viewer account): drop it and reload from the server
  setStatus({ state: 'error', message: e.message });
  return true;
}

async function flush() {
  if (flushing || !running) return;
  flushing = true;
  try {
    for (const kind of KINDS) {
      for (const [key, op] of [...dirty[kind]]) {
        dirty[kind].delete(key);
        try { await send(kind, key, op); }
        catch (e) { if (!failed(e, () => { if (!dirty[kind].has(key)) dirty[kind].set(key, op); })) return; }
      }
    }
    if (dirty.aql) {
      dirty.aql = false;
      try { const r = await api.put('/settings/aql', getTables()); known.settings.set('aql', r.version); }
      catch (e) { if (!failed(e, () => { dirty.aql = true; })) return; }
    }
  } finally {
    flushing = false;
    setStatus({ pending: pendingCount() });
  }
  if (!running) return;
  if (pendingCount()) scheduleFlush(300);
  else if (needResync) { needResync = false; await pull(true); }
  else setStatus({ state: 'online', message: '' });
}

// ---------- PULL ----------
function applyServer(data, full) {
  applyRemote(() => {
    const patch = {};
    for (const kind of KINDS) {
      const { upserts, deletes } = data[kind];
      const local = useStore.getState()[stateKey[kind]];
      if (full) {
        // replace the list with the server's records, but keep records with unsent local changes
        const next = upserts.filter((u) => !dirty[kind].has(u.key)).map((u) => u.data);
        local.forEach((x) => { if (dirty[kind].get(keyOf[kind](x)) === 'put') next.push(x); });
        patch[stateKey[kind]] = next.sort(sorters[kind]);
      } else {
        const fresh = (u) => !dirty[kind].has(u.key) && (known[kind].get(u.key) || 0) < u.version;
        const ups = upserts.filter(fresh), dels = deletes.filter(fresh);
        if (ups.length || dels.length) {
          const m = new Map(local.map((x) => [keyOf[kind](x), x]));
          ups.forEach((u) => m.set(u.key, u.data));
          dels.forEach((d) => m.delete(d.key));
          patch[stateKey[kind]] = [...m.values()].sort(sorters[kind]);
        }
      }
      [...upserts, ...deletes].forEach((u) => { if (!dirty[kind].has(u.key)) known[kind].set(u.key, u.version); });
    }
    if (Object.keys(patch).length) useStore.setState(patch);

    const aql = data.settings.upserts.find((u) => u.key === 'aql');
    if (aql && !dirty.aql && (full || (known.settings.get('aql') || 0) < aql.version)) {
      setTables(aql.data);
      known.settings.set('aql', aql.version);
    }
  });
}

async function pull(force = false) {
  if (!running) return;
  let data;
  try { data = await api.get('/sync?since=' + (force ? 0 : seq)); }
  catch (e) { if (e.status === 0 || e.status >= 500) setStatus({ state: 'offline', message: e.message }); return; }
  if (!running) return;
  if (!force && data.seq < seq) return pull(true);          // the server database was reset: start over
  applyServer(data, force);
  seq = data.seq;
  setStatus({ state: pendingCount() ? 'syncing' : 'online', lastSync: Date.now(), message: '' });
}

// ---------- start / stop ----------
const onVisible = () => { if (document.visibilityState === 'visible') pull(); };
const onOnline = () => { scheduleFlush(100); pull(); };

export async function startSync() {
  if (running) return;
  const data = await api.get('/sync?since=0');              // throws when the server cannot be reached or login is bad
  known.inspections.clear(); known.suppliers.clear(); known.settings.clear();
  dirty.inspections.clear(); dirty.suppliers.clear(); dirty.aql = false;

  // one-time upload of data kept in this browser by the old single-user version
  let migrated = false;
  try { migrated = !!localStorage.getItem('iqc-migrated'); } catch { /* ignore */ }
  if (!migrated) {
    const st = useStore.getState();
    const haveI = new Set(data.inspections.upserts.map((u) => u.key));
    const haveS = new Set(data.suppliers.upserts.map((u) => u.key));
    st.inspections.forEach((i) => { if (!haveI.has(i.id)) dirty.inspections.set(i.id, 'put'); });
    st.catalog.forEach((c) => { if (!haveS.has(c.supplier)) dirty.suppliers.set(c.supplier, 'put'); });
    let hasLocalAql = false;
    try { hasLocalAql = !!localStorage.getItem('iqc-aql-v1'); } catch { /* ignore */ }
    if (hasLocalAql && !data.settings.upserts.some((u) => u.key === 'aql')) dirty.aql = true;
    try { localStorage.setItem('iqc-migrated', '1'); } catch { /* ignore */ }
  }

  running = true;
  applyServer(data, true);
  seq = data.seq;
  unsub = useStore.subscribe(onStoreChange);
  offAql = onTablesChange(() => { if (remote || !running) return; dirty.aql = true; scheduleFlush(); });
  pollTimer = setInterval(() => { if (document.visibilityState === 'visible' && !flushing && !pendingCount()) pull(); }, 10000);
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', onOnline);
  setStatus({ state: 'online', message: '', lastSync: Date.now(), pending: pendingCount() });
  if (pendingCount()) scheduleFlush(300);
}

// clear = true on logout: send what is still waiting, then empty this browser's copy
export async function stopSync({ clear = false } = {}) {
  if (running && clear && pendingCount()) { try { await flush(); } catch { /* best effort */ } }
  running = false;
  clearTimeout(flushTimer); clearInterval(pollTimer);
  if (unsub) unsub(); if (offAql) offAql();
  unsub = offAql = null;
  document.removeEventListener('visibilitychange', onVisible);
  window.removeEventListener('online', onOnline);
  if (clear) applyRemote(() => useStore.setState({ inspections: [], catalog: [] }));
  setStatus({ state: 'idle', pending: 0, message: '' });
}
