/**
 * due.js - INSPECTION DEADLINE AFTER GOODS ARE RECEIVED
 * Local supplier: inspect within 1 day. Overseas supplier: within 3 days.
 * The supplier type is set in Catalog (supplier.region = 'local' | 'overseas'; not set = local).
 */
export const DUE_DAYS = { local: 1, overseas: 3 };
export const REGION_LABEL = { local: 'Local', overseas: 'Overseas' };

const parse = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

export const regionOf = (catalog, supplier) => (catalog.find((s) => s.supplier === supplier)?.region === 'overseas' ? 'overseas' : 'local');

// for a lot that is still pending: { region, allowed, due (YYYY-MM-DD), left } ; left < 0 = overdue by that many days
export function dueInfo(ins, catalog, now = new Date()) {
  if (!ins || ins.status === 'complete') return null;
  const rec = parse(ins.dateReceived); if (!rec) return null;
  const region = regionOf(catalog, ins.supplier), allowed = DUE_DAYS[region];
  const due = new Date(rec); due.setDate(due.getDate() + allowed);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return { region, allowed, due: ymd(due), left: Math.round((due - today) / 86400000) };
}
export const dueText = (d) => (d.left < 0 ? 'Overdue ' + (-d.left) + ' d' : d.left === 0 ? 'Due today' : 'Due in ' + d.left + ' d');
export const dueClass = (d) => (d.left < 0 ? 'fxc-bad' : d.left === 0 ? 'fxc-warn' : '');

export function dueList(inspections, catalog, now) {
  return inspections.map((i) => ({ ins: i, d: dueInfo(i, catalog, now) })).filter((x) => x.d).sort((a, b) => a.d.left - b.d.left);
}
