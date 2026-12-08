/**
 * workflow.js - WHO MAY SIGN WHAT (inspector -> executive -> manager)
 *
 * Every checksheet line has a "flow" with a stage:
 *     draft      inspector is keying in (only inspector / admin can edit the sheet)
 *     submitted  inspector pressed Submit; waiting for an executive (or above) to VERIFY
 *     verified   executive signed; waiting for a manager (or above) to APPROVE only
 *     approved   finished and locked
 * A reviewer can also RETURN a sheet to draft (a note is required).
 *
 * The browser shows the right buttons, but this file is the real lock: every save of an inspection goes
 * through checkInspectionWrite(), which compares the old and new version and refuses anything the user's
 * role is not allowed to do. It also checks that the signature is the logged-in person's own account name,
 * and that nobody verifies their own submission or approves what they verified (admin is exempt).
 */
import { HttpError } from './http.js';

export const stageOf = (line) => line?.flow?.stage || 'draft';
const LEVEL = { viewer: 0, inspector: 1, executive: 2, manager: 3, admin: 4 };
const atLeast = (user, role) => (LEVEL[user.role] ?? 0) >= LEVEL[role];

// stable JSON text (same content = same text, whatever the key order)
const canon = (v) => JSON.stringify(v, (_, x) =>
  x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x);
const same = (a, b) => canon(a ?? null) === canon(b ?? null);

// the part of a line nobody may change once it has been submitted
const frozen = (l) => {
  const { verifiedBy, approvedBy, ...rest } = l?.sheet || {};
  return { sheet: rest, spec: l?.spec ?? null };
};
const signs = (l) => ({ v: l?.sheet?.verifiedBy ?? null, a: l?.sheet?.approvedBy ?? null });
const last = (l) => (l?.flow?.history || []).slice(-1)[0] || {};
const lastBy = (l, stage) => [...(l?.flow?.history || [])].reverse().find((h) => h.stage === stage)?.by;
const fail = (msg) => { throw new HttpError(403, msg); };

function checkLine(o, n, user, label) {
  const a = stageOf(o), b = stageOf(n);
  const sameFrozen = same(frozen(o), frozen(n));
  const entry = last(n);
  const mine = entry.by === user.username;

  if (a === b) {
    if (a === 'draft') {
      const edits = user.role === 'inspector' || user.role === 'admin';
      if (!same(signs(o), signs(n))) fail(`${label}: verify and approve signatures cannot be typed in.`);
      if (!edits && !sameFrozen) fail(`${label}: only an inspector can edit a checksheet.`);
      return;
    }
    if (!sameFrozen || !same(signs(o), signs(n)) || !same(o?.flow, n?.flow)) fail(`${label}: this checksheet is ${a} and locked.`);
    return;
  }
  if (a === 'draft' && b === 'submitted') {
    if (!(user.role === 'inspector' || user.role === 'admin')) fail(`${label}: only an inspector can submit a checksheet.`);
    if (!n?.sheet?.checkedBy?.name) fail(`${label}: "Checked by" name is required before submitting.`);
    if (!mine || entry.stage !== 'submitted') fail(`${label}: the submit record must be your own.`);
    if (!same(signs(o), signs(n))) fail(`${label}: verify and approve signatures must be empty.`);
    return;
  }
  if (a === 'submitted' && b === 'verified') {
    if (!atLeast(user, 'executive')) fail(`${label}: only an executive or above can verify.`);
    if (!sameFrozen) fail(`${label}: the measurements cannot be changed while verifying.`);
    if (!n?.sheet?.verifiedBy?.name) fail(`${label}: "Verified by" name is required.`);
    if (!mine || entry.stage !== 'verified') fail(`${label}: the verify record must be your own.`);
    if (user.role !== 'admin' && lastBy(o, 'submitted') === user.username) fail(`${label}: you cannot verify a checksheet you submitted yourself.`);
    if (!same(signs(o).a, signs(n).a)) fail(`${label}: approve signature cannot be typed in.`);
    return;
  }
  if (a === 'verified' && b === 'approved') {
    if (!atLeast(user, 'manager')) fail(`${label}: only a manager or above can approve.`);
    if (!sameFrozen || !same(signs(o).v, signs(n).v)) fail(`${label}: nothing but the approval can change now.`);
    if (!n?.sheet?.approvedBy?.name) fail(`${label}: "Approved by" name is required.`);
    if (!mine || entry.stage !== 'approved') fail(`${label}: the approve record must be your own.`);
    if (user.role !== 'admin' && lastBy(o, 'verified') === user.username) fail(`${label}: you cannot approve a checksheet you verified yourself.`);
    return;
  }
  if (b === 'draft' && (a === 'submitted' || a === 'verified' || a === 'approved')) {   // return to inspector
    const need = a === 'submitted' ? 'executive' : a === 'verified' ? 'manager' : 'admin';
    if (!atLeast(user, need)) fail(`${label}: you are not allowed to return a ${a} checksheet.`);
    if (!sameFrozen) fail(`${label}: returning must not change the measurements.`);
    if (!mine || entry.stage !== 'draft' || !String(entry.note || '').trim()) fail(`${label}: a reason is required when returning a checksheet.`);
    return;
  }
  fail(`${label}: that change of stage is not allowed (${a} -> ${b}).`);
}

// oldDoc is null for a new inspection
export function checkInspectionWrite(oldDoc, newDoc, user) {
  const oldLines = oldDoc?.lines || [], newLines = newDoc.lines || [];
  const reviewer = user.role === 'executive' || user.role === 'manager';

  if (reviewer) {
    if (!oldDoc) fail('Executives and managers cannot create receivings.');
    if (oldLines.length !== newLines.length) fail('Only sign-off changes are allowed for your role.');
    const strip = (d) => ({ ...d, lines: (d.lines || []).map((l) => { const { flow, ...r } = l; const { verifiedBy, approvedBy, ...sh } = l.sheet || {}; return { ...r, sheet: l.sheet ? sh : undefined }; }) });
    if (!same(strip(oldDoc), strip(newDoc))) fail('Only sign-off changes are allowed for your role.');
    newLines.forEach((n, i) => {
      if (oldLines[i].partNumber !== n.partNumber) fail('Only sign-off changes are allowed for your role.');
      if (!n.sheet && !oldLines[i].sheet) return;
      checkLine(oldLines[i], n, user, `Lot ${n.lotNumber || n.partNumber}`);
    });
    return;
  }

  // inspector / admin: pair lines by position when it is the same part + lot, otherwise the line is new
  const used = new Set();
  newLines.forEach((n, i) => {
    const o = oldLines[i] && oldLines[i].partNumber === n.partNumber && oldLines[i].lotNumber === n.lotNumber ? oldLines[i] : null;
    if (o) { used.add(i); checkLine(o, n, user, `Lot ${n.lotNumber || n.partNumber}`); }
    else if (stageOf(n) !== 'draft' || (n.flow?.history || []).length) fail('A new checksheet must start as a draft.');
  });
  oldLines.forEach((o, i) => {
    if (!used.has(i) && stageOf(o) !== 'draft' && user.role !== 'admin') fail('A checksheet that was already submitted cannot be removed or replaced.');
  });
}

// deleting a whole inspection that holds submitted / signed sheets is for admins only
export function checkInspectionDelete(oldDoc, user) {
  if (user.role === 'admin') return;
  if ((oldDoc?.lines || []).some((l) => stageOf(l) !== 'draft')) fail('This receiving has submitted checksheets. Only an admin can delete it.');
}
