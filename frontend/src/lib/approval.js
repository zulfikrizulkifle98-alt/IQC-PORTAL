import { lineSheet } from './checksheet';
/**
 * approval.js - THE SIGN-OFF STEPS (inspector -> executive -> manager) AS THE SCREENS SEE THEM
 *
 * Stages of one checksheet line (line.flow.stage):
 *   draft -> submitted (inspector done) -> verified (executive signs) -> approved (manager signs)
 * Any reviewer can send it back to draft with a reason. The same rules are enforced again on the server
 * (backend/src/workflow.js), so these helpers only decide which buttons to show.
 */
export const ROLE_LABEL = { admin: 'Admin', manager: 'Manager', executive: 'Executive', inspector: 'Inspector', viewer: 'Viewer' };
export const STAGES = ['draft', 'submitted', 'verified', 'approved'];
export const STAGE_LABEL = { draft: 'Being inspected', submitted: 'Waiting for verification', verified: 'Waiting for approval', approved: 'Approved' };
const LEVEL = { viewer: 0, inspector: 1, executive: 2, manager: 3, admin: 4 };
export const atLeast = (role, min) => (LEVEL[role] ?? 0) >= LEVEL[min];

export const stageOf = (line) => (line && line.flow && line.flow.stage) || 'draft';
export const historyOf = (line) => (line && line.flow && line.flow.history) || [];
export const lastEntry = (line) => historyOf(line).slice(-1)[0] || null;
export const lastBy = (line, stage) => [...historyOf(line)].reverse().find((h) => h.stage === stage) || null;
// text of the most recent "returned" note, only while the sheet is back in draft
export const returnedNote = (line) => { const e = lastEntry(line); return stageOf(line) === 'draft' && e && e.stage === 'draft' && e.note ? e : null; };

// Status of a whole receiving as people see it:
//   pending   = goods received, not inspected yet
//   progress  = being inspected (finished on the screen but not yet submitted for verification)
//   finished  = every checksheet is submitted for verification (waiting for verify / approve)
//   complete  = every checksheet is approved by the manager (or there is no checksheet to sign off)
export function lotStatus(insp) {
  if (!insp || insp.status === 'pending') return 'pending';
  const sheets = (insp.lines || []).filter((l) => l.category !== 'similar' && l.sheet);
  if (!sheets.length) return 'complete';
  const ranks = sheets.map((l) => STAGES.indexOf(stageOf(l)));
  if (ranks.every((r) => r === 3)) return 'complete';
  if (ranks.every((r) => r >= 1)) return 'finished';
  return 'progress';
}

export const canKeyIn = (role, line) => (role === 'inspector' || role === 'admin') && stageOf(line) === 'draft';
// which action the person can take now: 'submit' | 'verify' | 'approve' | null
export function nextAction(role, line) {
  const s = stageOf(line);
  if (s === 'draft' && (role === 'inspector' || role === 'admin')) return 'submit';
  if (s === 'submitted' && atLeast(role, 'executive')) return 'verify';
  if (s === 'verified' && atLeast(role, 'manager')) return 'approve';
  return null;
}
export const canReturn = (role, line) => {
  const s = stageOf(line);
  return (s === 'submitted' && atLeast(role, 'executive')) || (s === 'verified' && atLeast(role, 'manager')) || (s === 'approved' && role === 'admin');
};

// every checksheet that needs a sign-off, for the Approvals page and the menu badge
export function sheetRows(inspections) {
  const out = [];
  (inspections || []).forEach((i) => (i.lines || []).forEach((l, idx) => {
    if (l.category === 'similar' || !l.sheet) return;
    out.push({ insp: i, line: l, idx, stage: stageOf(l), returned: !!returnedNote(l), alert: alertOf(l), key: i.id + '|' + idx });
  }));
  return out;
}
export const waitingFor = (role, row) => (row.stage === 'submitted' && atLeast(role, 'executive')) || (row.stage === 'verified' && atLeast(role, 'manager'));
export const countWaiting = (inspections, role) => sheetRows(inspections).filter((r) => waitingFor(role, r) || (r.returned && (role === 'inspector' || role === 'admin'))).length;

// ---- NG / On hold / Rejected: what the upper level must notice ----
// 'reject' and 'hold' are the disposition the inspector picked on the checksheet; 'ng' = the checksheet result is NG but no disposition is chosen yet.
export const ALERT_LABEL = { reject: 'Rejected', hold: 'On hold', ng: 'NG' };
export function alertOf(line) {
  if (!line || line.category === 'similar' || !line.sheet) return null;
  const st = line.sheet.status;
  if (st === 'REJECT') return { kind: 'reject', label: ALERT_LABEL.reject };
  if (st === 'HOLD') return { kind: 'hold', label: ALERT_LABEL.hold };
  try { if (lineSheet(line).overall === 'NG') return { kind: 'ng', label: ALERT_LABEL.ng }; } catch (e) { /* ignore */ }
  return null;
}
// not yet closed: anything unsigned, and approved lots that are still On hold
export const attentionRows = (inspections) => sheetRows(inspections).filter((r) => r.alert && (r.stage !== 'approved' || r.alert.kind === 'hold'));
// waiting for THIS role's signature and flagged
export const countAlerts = (inspections, role) => sheetRows(inspections).filter((r) => r.alert && waitingFor(role, r)).length;
