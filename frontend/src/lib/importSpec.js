/**
 * importSpec.js - READ A CHECKSHEET SPECIFICATION FROM THE COMPANY EXCEL FORM (.xlsx), NO LIBRARIES NEEDED
 *
 *   readSpecWorkbook(file)            -> [{ name, rows, merges }]   every sheet (rows keep their real row/column positions)
 *   pickSheet(sheets, formatKey)      -> the sheet for that format (FIBER / CHILDPART / BACKING MATERIAL), else the first one
 *   extractSpec(sheet, formatKey)     -> { spec, found, warnings }  checkpoints / specifications / dimensions / tools found
 *
 * The form is NOT read by fixed cell addresses: every table is found by its HEADING (Inspection Checkpoint, Specification,
 * Tools, Min, Max, Frequency per supplier lot), so the form can move rows up or down. It only holds the STANDARD (what to
 * check, the limits, the tools), no measured data. Merged checkpoint cells (same name over several rows) are followed.
 */
import { unzip } from './importSheet';
import { layoutOf, hasDims, hasAppr } from '../data/formats';

const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d)).replace(/&amp;/g, '&');
const textOf = (xml) => [...xml.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => unxml(m[1])).join('');
const colIndex = (ref) => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
const rowIndex = (ref) => parseInt(ref.replace(/\D+/g, ''), 10) - 1;

const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp' };
const dirOf = (p) => p.replace(/[^/]*$/, '');
const resolve = (base, t) => { const parts = (t.startsWith('/') ? t.slice(1) : dirOf(base) + t).split('/'); const o = []; for (const x of parts) { if (x === '..') o.pop(); else if (x !== '.') o.push(x); } return o.join('/'); };
const relsOf = (xml) => { const m = {}; for (const r of (xml || '').matchAll(/<Relationship\b([^>]*)\/?>/g)) { const id = (r[1].match(/\bId="([^"]+)"/) || [])[1], t = (r[1].match(/\bTarget="([^"]+)"/) || [])[1]; if (id && t) m[id] = t; } return m; };

// pictures placed on a sheet: [{ row, col, bytes, mime }] (row / col = where the top-left corner sits)
async function sheetImages(z, sheetPath) {
  try {
    const relPath = dirOf(sheetPath) + '_rels/' + sheetPath.split('/').pop() + '.rels';
    const sheetRels = relsOf(await z.text(relPath));
    const found = [];
    for (const t of Object.values(sheetRels)) {
      if (!/drawings\/drawing[^/]*\.xml$/.test(t)) continue;
      const dPath = resolve(sheetPath, t);
      const dxml = await z.text(dPath); if (!dxml) continue;
      const dRels = relsOf(await z.text(dirOf(dPath) + '_rels/' + dPath.split('/').pop() + '.rels'));
      for (const a of dxml.matchAll(/<xdr:(twoCellAnchor|oneCellAnchor|absoluteAnchor)\b[\s\S]*?<\/xdr:\1>/g)) {
        if (!a[0].includes('<xdr:pic>')) continue;
        const emb = (a[0].match(/r:embed="([^"]+)"/) || [])[1]; const target = emb && dRels[emb]; if (!target) continue;
        const mPath = resolve(dPath, target); const ext = (mPath.split('.').pop() || '').toLowerCase();
        if (!MIME[ext]) continue;
        const bytes = await z.bytes(mPath); if (!bytes) continue;
        const from = a[0].match(/<xdr:from>[\s\S]*?<xdr:col>(\d+)<\/xdr:col>[\s\S]*?<xdr:row>(\d+)<\/xdr:row>/);
        found.push({ col: from ? +from[1] : 0, row: from ? +from[2] : 0, bytes, mime: MIME[ext] });
      }
    }
    return found;
  } catch { return []; }
}

// the illustration of a form: the picture that is not the company banner / logo at the top of the sheet
// (skips pictures that start in the first rows or are very wide and flat); the biggest remaining one wins.
// Returns a small data URL, or '' when the sheet has no such picture (drawn shapes cannot be read).
export async function extractSketch(sheet, max = 500) {
  const cands = [];
  for (const im of sheet.images || []) {
    const url = URL.createObjectURL(new Blob([im.bytes], { type: im.mime }));
    const dim = await new Promise((res) => { const i = new Image(); i.onload = () => res({ i, w: i.width, h: i.height }); i.onerror = () => res(null); i.src = url; });
    if (!dim) { URL.revokeObjectURL(url); continue; }
    const banner = im.row < 5 || dim.w / dim.h > 6;
    cands.push({ ...dim, url, banner, area: dim.w * dim.h });
  }
  const pool = cands.filter((c) => !c.banner);
  pool.sort((a, b) => b.area - a.area);
  const pick = pool[0];
  let out = '';
  if (pick) {
    const k = Math.min(1, max / Math.max(pick.w, pick.h));
    const c = document.createElement('canvas'); c.width = Math.round(pick.w * k); c.height = Math.round(pick.h * k);
    const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(pick.i, 0, 0, c.width, c.height);
    out = c.toDataURL('image/png');
  }
  cands.forEach((c) => URL.revokeObjectURL(c.url));
  return out;
}

export async function readSpecWorkbook(file) {
  if (!/\.xlsx$/i.test(file.name)) throw new Error('Please choose an .xlsx file (older .xls: save it as .xlsx first).');
  const z = await unzip(await file.arrayBuffer());
  const shared = (await z.text('xl/sharedStrings.xml')) || '';
  const strings = [...shared.matchAll(/<si[^>]*>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]));
  const wb = (await z.text('xl/workbook.xml')) || '';
  const rels = (await z.text('xl/_rels/workbook.xml.rels')) || '';
  const target = {};
  for (const m of rels.matchAll(/<Relationship\b([^>]*)\/?>/g)) {
    const id = (m[1].match(/\bId="([^"]+)"/) || [])[1]; const t = (m[1].match(/\bTarget="([^"]+)"/) || [])[1];
    if (id && t) target[id] = 'xl/' + t.replace(/^\/?(xl\/)?/, '');
  }
  const out = [];
  for (const m of wb.matchAll(/<sheet\b([^>]*)\/?>/g)) {
    const name = unxml((m[1].match(/\bname="([^"]*)"/) || [])[1] || '');
    const rid = (m[1].match(/\br:id="([^"]+)"/) || [])[1];
    const path = target[rid];
    const xml = path ? await z.text(path) : null;
    if (!xml) continue;
    const rows = [];
    for (const rm of xml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = rm[1], body = rm[2] || '';
      const ref = (attrs.match(/\br="([A-Z]+\d+)"/) || [])[1]; const t = (attrs.match(/\bt="(\w+)"/) || [])[1];
      if (!ref) continue;
      let v = '';
      if (t === 's') v = strings[+(body.match(/<v>(\d+)<\/v>/) || [])[1]] ?? '';
      else if (t === 'inlineStr') v = textOf(body);
      else { const mm = body.match(/<v>([\s\S]*?)<\/v>/); v = mm ? unxml(mm[1]) : ''; }
      v = String(v).replace(/\s+/g, ' ').trim();
      if (v === '') continue;
      const r = rowIndex(ref); (rows[r] = rows[r] || [])[colIndex(ref)] = v;
    }
    const merges = [...xml.matchAll(/<mergeCell\b[^>]*ref="([A-Z]+\d+):([A-Z]+\d+)"/g)].map((mm) => ({
      c1: colIndex(mm[1]), r1: rowIndex(mm[1]), c2: colIndex(mm[2]), r2: rowIndex(mm[2]),
    }));
    out.push({ name, rows, merges, images: await sheetImages(z, path) });
  }
  if (!out.length) throw new Error('No sheet found in this file.');
  return out;
}

const key = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const SHEET_WORDS = { childpart: ['childpart', 'child'], backing: ['backing', 'backingmaterial'], fiber: ['fiber', 'fibre'] };
export function pickSheet(sheets, formatKey) {
  const words = SHEET_WORDS[formatKey] || [];
  return sheets.find((s) => words.some((w) => key(s.name).includes(w))) || sheets[0];
}

const cell = (sheet, r, c) => (sheet.rows[r] && sheet.rows[r][c]) || '';
const num = (v) => { const n = parseFloat(String(v).replace(/,/g, '')); return Number.isFinite(n) ? n : null; };
// text of a merged cell is held by its top-left cell only: find it for any cell inside the merge
function cellMerged(sheet, r, c) {
  const v = cell(sheet, r, c); if (v) return v;
  const m = sheet.merges.find((x) => r >= x.r1 && r <= x.r2 && c >= x.c1 && c <= x.c2);
  return m ? cell(sheet, m.r1, m.c1) : '';
}
function findCells(sheet, test) {
  const hits = [];
  sheet.rows.forEach((row, r) => row && row.forEach((v, c) => { if (v && test(key(v), v)) hits.push({ r, c, v }); }));
  return hits;
}
// value that sits to the right of a label (first non-empty cell on that row after the label)
function rightOf(sheet, r, c) {
  const row = sheet.rows[r] || [];
  for (let k = c + 1; k < row.length; k++) if (row[k]) return row[k];
  return '';
}
// first column of the NEXT table cell after c on the same row (used for "Specification" which spans several columns)
const LETTER = /^([a-j])\)?$/i;
const HEADWORDS = new Set(['no', 'inspectioncheckpoint', 'specification', 'tools', 'min', 'max', 'ok', 'ng', 'result', 'frequencypersupplierlot']);
const data = (v) => (v && !HEADWORDS.has(key(v)) ? v : '');
const MAX_ROWS = 40;

// ---- revision history: the table "Rev no | Rev Date | Rev Content | Prepared by | Approved by" at the top of the form ----
const dotFmt = (d) => `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${d.getUTCFullYear()}`;
// Excel keeps a date as a day number (e.g. 46000); a typed date stays text
const niceDate = (v) => { const t = String(v || '').trim(); if (/^\d{5}(\.\d+)?$/.test(t) && +t > 20000 && +t < 80000) return dotFmt(new Date(Math.round((+t - 25569) * 86400000))); return t.replace(/\//g, '.').replace(/-/g, '.'); };
export function extractRevisions(sheet) {
  const head = findCells(sheet, (k) => k === 'revno')[0]; if (!head) return [];
  const row = sheet.rows[head.r] || [];
  const col = (name) => { const i = row.findIndex((v) => v && key(v) === name); return i; };
  const cDate = col('revdate'), cCont = col('revcontent'), cBy = col('preparedby'), cAppr = col('approvedby');
  const out = [];
  for (let r = head.r + 1; r <= head.r + 12; r++) {
    const no = cell(sheet, r, head.c), date = cDate >= 0 ? cellMerged(sheet, r, cDate) : '', content = cCont >= 0 ? cellMerged(sheet, r, cCont) : '';
    if (!date && !content) continue;
    const n = parseInt(String(no).replace(/\D+/g, ''), 10);
    if (!Number.isFinite(n)) continue;
    const d = niceDate(date);
    out.push({ no: n, date: d, content: String(content).trim(), preparedBy: { name: cBy >= 0 ? cellMerged(sheet, r, cBy) : '', date: d, sig: '' }, approvedBy: { name: cAppr >= 0 ? cellMerged(sheet, r, cAppr) : '', date: d, sig: '' }, imported: true });
  }
  return out.sort((a, b) => b.no - a.no);   // newest first, like the printed form
}

export function extractSpec(sheet, formatKey) {
  const lay = layoutOf({ format: formatKey });
  const spec = {};
  const warnings = [];
  const found = { visual: 0, dims: 0, appr: 0 };

  // AQL / ECI header values
  const aql = findCells(sheet, (k) => k === 'aql')[0];
  if (aql) { const v = rightOf(sheet, aql.r, aql.c); if (v && num(v) !== null) spec.aql = String(num(v)); }

  // ---- 1. visual checkpoints: the table headed "Inspection checkpoint | Specification | OK | NG | Result"
  const heads = findCells(sheet, (k) => k === 'inspectioncheckpoint');
  const vHead = heads.map((h) => h.r).filter((r, i, a) => a.indexOf(r) === i).find((r) => (sheet.rows[r] || []).some((v) => key(v) === 'ok'));
  if (vHead !== undefined) {
    const row = sheet.rows[vHead];
    const blocks = [];   // each block: No column, checkpoint column, specification column
    row.forEach((v, c) => {
      if (key(v) === 'inspectioncheckpoint') {
        const no = (() => { for (let k = c - 1; k >= 0; k--) if (key(row[k]) === 'no') return k; return -1; })();
        const sp = (() => { for (let k = c + 1; k < row.length; k++) if (key(row[k]) === 'specification') return k; return -1; })();
        if (no >= 0 && sp >= 0) blocks.push({ no, cp: c, sp });
      }
    });
    const items = [];
    for (const b of blocks) {
      let last = '';
      for (let r = vHead + 1; r < vHead + 1 + MAX_ROWS; r++) {
        const a = cell(sheet, r, b.no);
        if (!LETTER.test(a)) { if (a && /overall|judgement/i.test(a)) break; if (!a && r > vHead + 12) break; continue; }
        const sp = data(cellMerged(sheet, r, b.sp));
        const cp = data(cellMerged(sheet, r, b.cp));
        if (!sp && !cp) continue;
        items.push({ letter: a[0].toLowerCase(), checkpoint: cp || last, spec: sp });
        if (cp) last = cp;
      }
    }
    items.sort((x, y) => x.letter.localeCompare(y.letter));
    spec.visual = items.map((x) => ({ checkpoint: x.checkpoint || 'Appearance', spec: x.spec || x.checkpoint, short: shortName(x.spec || x.checkpoint) }));
    found.visual = spec.visual.length;
    if (!spec.visual.length) warnings.push('No visual checkpoints were filled in on the form.');
  } else warnings.push('Could not find the "Inspection Checkpoint / Specification / OK / NG" table.');

  // ---- 2. the grid headed "No | Inspection checkpoint | Specification | Tools | Frequency per supplier lot" (dimensional or visual)
  const gHead = heads.map((h) => h.r).filter((r, i, a) => a.indexOf(r) === i).find((r) => (sheet.rows[r] || []).some((v) => key(v) === 'tools'));
  if (gHead !== undefined) {
    const row = sheet.rows[gHead];
    const colOf = (name) => row.findIndex((v) => key(v) === name);
    const cpC = colOf('inspectioncheckpoint'), spC = colOf('specification'), toC = colOf('tools'), noC = colOf('no');
    // is there a Min / Max row under the header?
    let minC = -1, maxC = -1, start = gHead + 1;
    for (let r = gHead + 1; r <= gHead + 3; r++) {
      const rowR = sheet.rows[r] || [];
      const i1 = rowR.findIndex((v) => key(v) === 'min'), i2 = rowR.findIndex((v) => key(v) === 'max');
      if (i1 >= 0 && i2 >= 0) { minC = i1; maxC = i2; start = r + 1; break; }
    }
    const items = [];
    const mergeAt = (r, c) => sheet.merges.find((x) => r >= x.r1 && r <= x.r2 && c >= x.c1 && c <= x.c2);
    for (let r = start; r < start + MAX_ROWS; ) {
      const label = cell(sheet, r, noC >= 0 ? noC : 0);
      if (/^(overall|judgement|judgment)/i.test(label)) break;
      // every entry of the table may be 1 or 2 rows tall (merged cells): read it once, from its top row
      const m = mergeAt(r, cpC >= 0 ? cpC : 0);
      const top = m ? m.r1 : r, bottom = m ? m.r2 : r;
      if (top < r) { r = bottom + 1; continue; }
      const name = data(cell(sheet, top, cpC));
      if (/^\d+$/.test(cell(sheet, r, cpC)) && !label) { r = bottom + 1; continue; }   // the 1..15 numbering row
      const tool = data(cell(sheet, top, toC));
      if (minC >= 0) {
        // two-row entry: printed spec text on the top row, Min / Max on the bottom row (or all on one row)
        const mn = num(cell(sheet, bottom, minC)) ?? num(cell(sheet, top, minC));
        const mx = num(cell(sheet, bottom, maxC)) ?? num(cell(sheet, top, maxC));
        const printed = data(cell(sheet, top, spC));
        if (name || mn !== null || mx !== null) items.push({ name, min: mn, max: mx, tool, printed: num(printed) === null || /[a-z±]/i.test(printed) ? printed : '' });
      } else {
        const sp = data(cell(sheet, top, spC));
        if (name || sp) items.push({ checkpoint: name, spec: sp, tool });
      }
      r = bottom + 1;
    }
    if (minC >= 0 && hasDims(formatKey)) {
      spec.dims = items.slice(0, lay.maxDims).map((d, i) => ({
        id: 'abcdefghijklmnop'[i] || String(i + 1),
        name: unitFree(d.name), unit: unitOf(d.name) || unitFromSpec(d.printed),
        nominal: d.printed || (d.min !== null && d.max !== null ? `${d.min} - ${d.max}${unitOf(d.name) ? ' ' + unitOf(d.name) : ''}` : ''),
        min: d.min ?? 0, max: d.max ?? 0, tool: d.tool || '',
      }));
      found.dims = spec.dims.length;
      if (!spec.dims.length) warnings.push('The dimensional table has no rows filled in.');
      if (items.length > lay.maxDims) warnings.push(`Only the first ${lay.maxDims} dimension rows are used.`);
    } else if (minC < 0 && hasAppr(formatKey)) {
      let lastCp = '';
      spec.appr = items.slice(0, lay.maxAppr).map((x) => { const cp = x.checkpoint || lastCp; if (x.checkpoint) lastCp = x.checkpoint; return { checkpoint: cp, spec: x.spec || cp, tool: x.tool || '' }; });
      found.appr = spec.appr.length;
    }
  }
  return { spec, found, warnings };
}

function shortName(s) { return String(s).replace(/\(.*?\)/g, '').replace(/^no\s+/i, '').replace(/\s+/g, ' ').trim().slice(0, 18); }
function unitOf(name) { const m = String(name).match(/\((mm|cm|kg|g|mg|um|µm|%|pcs|degree|°)\)/i); return m ? m[1] : ''; }
function unitFree(name) { return String(name).replace(/\s*\((mm|cm|kg|g|mg|um|µm|%|pcs|degree|°)\)\s*/i, '').trim(); }
// unit written after the number in the printed spec, e.g. "465mm ± 3mm" -> mm, "0.118kg ± 10%" -> kg
function unitFromSpec(t) { const m = String(t || '').match(/^[\d.,\s]+(mm|cm|kg|g|mg|um|µm|%|pcs|degree|°)/i); return m ? m[1] : ''; }
