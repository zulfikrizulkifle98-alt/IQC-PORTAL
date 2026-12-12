/**
 * checksheet.js - CHECKSHEET MATHS AND JUDGEMENT
 *
 * No screens here, only calculations: sample size from AQL, counting defective pieces,
 * OK / NG / PENDING for visual and dimensional, the overall result, averages / min / max, and the
 * disposition (Accepted / On hold / Rejected). Used by the checksheet screens and the store.
 */
import * as aql_1 from "../data/aql";
import { hasDims, hasAppr } from "../data/formats";
import * as utils_1 from "./utils";
import {
  FORM_INFO,
  REVISIONS,
  MAX_PIECES,
  PIECES_PER_ROW,
  MAX_VISUAL,
  MAX_DIMS,
  DEFAULT_SPEC,
} from "../data/checksheetSpec";

/* Calculations and helpers for the IQC checksheet FR-QM-016(c) rev 5 */

function newSheet(dateInspected = '') {
  return {
    dateInspected,
    photo: '',
    pieces: {},
    dims: {},
    appr: {},
    apprJudge: '',
    status: '',
    holdQty: '',
    rejectQty: '',
    scarNo: '',
    remark: '',
    checkedBy: { name: '', date: '' },
    verifiedBy: { name: '', date: '' },
    approvedBy: { name: '', date: '' },
  };
}

export const EMPTY_SHEET = newSheet();

const toNum = (s) => {
  const v = parseFloat(s ?? '');
  return Number.isFinite(v) ? v : null;
};

const fmtFormDate = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

function judge(defectives, inspected, plan) {
  if (!plan) return '-';
  if (defectives >= plan.re) return 'NG';
  if (inspected >= plan.n) return 'OK';
  return 'PENDING';
}

function computeVisual(sheet, spec, lotQty) {
  const plan = (0, aql_1.getPlan)('I', spec.aql, lotQty, spec.sampling);
  const n = plan ? plan.n : 0;
  const counts = Object.fromEntries(spec.visual.map((c) => [c.id, 0]));
  let inspected = 0;
  let defectives = 0;
  for (let i = 1; i <= n; i++) {
    const m = sheet.pieces[i];
    if (!m || m.length === 0) continue;
    inspected++;
    const defs = m.filter((x) => x !== 'G');
    if (defs.length > 0) {
      defectives++;
      defs.forEach((d) => {
        counts[d] = (counts[d] ?? 0) + 1;
      });
    }
  }
  const r = { plan, n, inspected, defectives, counts, judgement: judge(defectives, inspected, plan) };
  // backing material: the appearance grid belongs to the visual judgement too
  const appr = computeAppr(sheet, spec, lotQty);
  if (appr) {
    r.appr = appr;
    r.pieceJudgement = r.judgement;
    if (r.judgement !== '-') r.judgement = r.judgement === 'NG' || appr.judgement === 'NG' ? 'NG' : r.judgement === 'OK' && appr.judgement === 'OK' ? 'OK' : 'PENDING';
  }
  return r;
}

// Visual checkpoint grid (backing material): each box holds a typed value or text per sample; the inspector picks the grid's
// judgement (OK / NG) himself, as on the paper form.
function computeAppr(sheet, spec, lotQty) {
  const rows = spec.appr ?? [];
  if (!hasAppr(spec) || rows.length === 0) return null;
  const plan = (0, aql_1.getPlan)('S3', spec.aql, lotQty, spec.sampling);
  const n = plan ? plan.n : 0;
  let inspected = 0;
  for (let j = 0; j < n; j++) if (rows.every((_, i) => String(sheet.appr?.[i]?.[j] ?? '').trim() !== '')) inspected++;
  const pick = sheet.apprJudge === 'OK' || sheet.apprJudge === 'NG' ? sheet.apprJudge : 'PENDING';
  return { plan, n, rows, inspected, defectives: pick === 'NG' ? 1 : 0, bad: {}, judgement: plan ? pick : '-' };
}

function computeDim(sheet, spec, lotQty) {
  // backing material has no dimensional section: nothing to measure, so it never holds up the overall result
  if (!hasDims(spec)) return { plan: null, n: 0, inspected: 0, defectives: 0, bad: {}, judgement: 'NA', na: true };
  const plan = (0, aql_1.getPlan)('S3', spec.aql, lotQty, spec.sampling);
  const n = plan ? plan.n : 0;
  let inspected = 0;
  let defectives = 0;
  const bad = {}; // `${key}-${j}`
  for (let j = 0; j < n; j++) {
    const vals = spec.dims.map((s) => (0, toNum)(sheet.dims[s.key]?.[j]));
    let sampleBad = false;
    vals.forEach((v, k) => {
      if (v !== null && (v < spec.dims[k].min || v > spec.dims[k].max)) {
        sampleBad = true;
        bad[`${spec.dims[k].key}-${j}`] = true;
      }
    });
    if (sampleBad) defectives++;
    if (sampleBad || vals.every((v) => v !== null)) inspected++;
  }
  return { plan, n, inspected, defectives, bad, judgement: judge(defectives, inspected, plan) };
}

function computeOverall(visual, dim) {
  const dj = dim.judgement === 'NA' ? 'OK' : dim.judgement;
  if (visual.judgement === 'NG' || dj === 'NG') return 'NG';
  if (visual.judgement === 'OK' && dj === 'OK') return 'OK';
  return 'PENDING';
}

// Everything the portal needs to know about one part line's checksheet
function lineSheet(l) {
  const spec = l.spec ?? DEFAULT_SPEC;
  const sheet = l.sheet ?? EMPTY_SHEET;
  const lotQty = (0, utils_1.aqlLotSize)(l).value;
  const visual = computeVisual(sheet, spec, lotQty);
  const dim = computeDim(sheet, spec, lotQty);
  return { spec, sheet, lotQty, visual, dim, overall: computeOverall(visual, dim) };
}

function dimStats(sheet, spec, n) {
  if (!hasDims(spec)) return [];
  return spec.dims.map((s) => {
    const vals = [];
    let out = 0;
    for (let j = 0; j < n; j++) {
      const v = (0, toNum)(sheet.dims[s.key]?.[j]);
      if (v === null) continue;
      vals.push(v);
      if (v < s.min || v > s.max) out++;
    }
    const count = vals.length;
    return {
      spec: s,
      count,
      avg: count > 0 ? vals.reduce((a, b) => a + b, 0) / count : null,
      low: count > 0 ? Math.min(...vals) : null,
      high: count > 0 ? Math.max(...vals) : null,
      out,
      status: count === 0 ? '-' : out > 0 ? 'NG' : 'OK',
    };
  });
}

const fmtNum = (v, unit = '') => (v === null ? '-' : `${Number(v.toFixed(3))}${unit ? ' ' + unit : ''}`);

// What happens to the lot, from the checksheet result and the disposition picked
function dispositionOf(overall, status) {
  if (overall === 'PENDING' || overall === '-') return { label: 'IN PROGRESS', tone: 'mute' };
  if (status === 'HOLD') return { label: 'ON HOLD', tone: 'wait' };
  if (status === 'REJECT') return { label: 'REJECTED', tone: 'reject' };
  return overall === 'OK' ? { label: 'ACCEPTED', tone: 'pass' } : { label: 'NG: CHOOSE DISPOSITION', tone: 'reject' };
}

export {
  FORM_INFO,
  REVISIONS,
  MAX_PIECES,
  PIECES_PER_ROW,
  MAX_VISUAL,
  MAX_DIMS,
  DEFAULT_SPEC,
  newSheet,
  judge,
  computeVisual,
  computeDim,
  computeAppr,
  computeOverall,
  lineSheet,
  dimStats,
  dispositionOf,
  toNum,
  fmtFormDate,
  fmtNum,
};
