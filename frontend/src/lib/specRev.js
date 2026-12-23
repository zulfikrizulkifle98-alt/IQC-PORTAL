/**
 * specRev.js - REVISIONS OF A PART'S CHECKSHEET (Rev no, date, content of change, prepared by, approved by)
 *
 * A saved change in the catalog is only a DRAFT (part.specDraft). It becomes the live spec (part.spec) when a manager or admin
 * approves it: the portal then adds the revision to spec.revisions (newest first). Every lot copies the live spec when it is created,
 * so a lot always shows the revision it was inspected under, even after newer revisions are approved.
 */
import { FORMATS, DEFAULT_FORMAT } from '../data/formats';

export const dotDate = (d = new Date()) => `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
const real = (r) => r && (r.date || r.content);

export const histOf = (part) => part?.spec?.revisions ?? (FORMATS[part?.format || DEFAULT_FORMAT] || FORMATS[DEFAULT_FORMAT]).revisions;
export const realHist = (part) => histOf(part).filter(real);
export const currentNo = (part) => { const r = realHist(part); return r.length ? Math.max(...r.map((x) => parseInt(x.no, 10) || 0)) : -1; };
export const nextNo = (part) => currentNo(part) + 1;
// revision history: the NAME only, no stamp picture (stamps are for the checksheet sign-off)
export const signOf = (user) => ({ name: user.name, date: dotDate(), sig: '' });

// history read from the Excel form (spec.revisions of an imported form) is the base when the part has no history of its own yet
export function makeDraft(part, spec, content, user, imported = []) {
  const base = imported.length && !realHist(part).length ? imported : realHist(part);
  const no = base.length ? Math.max(...base.map((x) => parseInt(x.no, 10) || 0)) + 1 : 0;
  return { no, content, preparedBy: signOf(user), spec: { ...spec, revisions: base } };
}
export function approvedPatch(part, user) {
  const d = part.specDraft;
  const rev = { no: d.no, date: dotDate(), content: d.content, preparedBy: d.preparedBy, approvedBy: signOf(user) };
  return { spec: { ...d.spec, revisions: [rev, ...(realHist(part).length ? realHist(part) : (d.spec.revisions || []).filter(real))] }, specDraft: undefined };
}
// who may approve: manager or admin; nobody approves his or her own draft, except the admin
export const canApprove = (user, part) => !!part.specDraft && (user.role === 'admin' || (user.role === 'manager' && part.specDraft.preparedBy?.name !== user.name));
export const canDiscard = (user, part) => !!part.specDraft && (['admin', 'manager'].includes(user.role) || part.specDraft.preparedBy?.name === user.name);
