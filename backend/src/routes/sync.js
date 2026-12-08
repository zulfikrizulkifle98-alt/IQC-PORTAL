/**
 * routes/sync.js - "WHAT CHANGED?" (keeps every browser up to date)
 *
 *   GET /api/sync?since=N
 *
 * Returns everything that was written after change-number N, plus the current number:
 *   { seq, inspections: { upserts: [{key, version, data}], deletes: [{key, version}] },
 *     suppliers: {...}, settings: {...} }
 * since=0 (or missing) returns the full state. The browser asks again every few seconds
 * with the "seq" it received last time, so only the changes travel.
 */
export function syncRoutes(router, { repo }) {
  const pack = (rows) => ({
    upserts: rows.filter((r) => !r.deleted).map(({ key, version, data }) => ({ key, version, data })),
    deletes: rows.filter((r) => r.deleted).map(({ key, version }) => ({ key, version })),
  });
  router.add('GET', '/sync', ({ query }) => {
    const since = Math.max(0, parseInt(query.get('since') || '0', 10) || 0);
    const seq = repo.currentSeq(); // read first: a write that lands meanwhile is simply picked up next time
    return {
      seq,
      inspections: pack(repo.inspections.since(since)),
      suppliers: pack(repo.suppliers.since(since)),
      settings: pack(repo.settings.since(since)),
    };
  });
}
