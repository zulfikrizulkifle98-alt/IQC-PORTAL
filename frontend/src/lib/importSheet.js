/**
 * importSheet.js - READ A CATALOG LIST FROM EXCEL (.xlsx) OR CSV, NO LIBRARIES NEEDED
 *
 *   readFile(file)                 -> rows (array of arrays of text)
 *   planImport(rows, catalog)      -> { items, counts }   every row classed 'new' | 'exists' | 'error'
 *   setupIssue(part)               -> null, or why a part still "needs setup" (used by the Catalog flag)
 *
 * Columns are found by their heading (any order): Supplier, Model, Part number, Part name, UOM, AQL UOM, Format.
 * If the first row has no recognisable heading, the order Supplier, Model, Part number, Part name, UOM, Format is used.
 * The .xlsx reader unzips the file with the browser's built-in DecompressionStream and reads the first sheet.
 */
import { FORMAT_KEYS, DEFAULT_FORMAT, hasDims } from '../data/formats';
import { RECEIVE_UOMS, AQL_UOMS } from './utils';

/* ---------- reading files ---------- */
export function parseCsv(text) {
  const rows = []; let row = [], cell = '', q = false;
  const first = text.split(/\r?\n/, 1)[0] || '';
  const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : (first.includes('\t') && !first.includes(',') ? '\t' : ',');
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some((x) => x !== ''));
}

const u16 = (b, o) => b[o] | (b[o + 1] << 8);
const u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
async function inflate(bytes) {
  const ds = new DecompressionStream('deflate-raw');
  const out = new Response(new Blob([bytes]).stream().pipeThrough(ds));
  return new Uint8Array(await out.arrayBuffer());
}
export async function unzip(buf) {
  const b = new Uint8Array(buf); const files = {};
  let e = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 66000); i--) if (u32(b, i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('This is not an Excel (.xlsx) file.');
  let p = u32(b, e + 16); const n = u16(b, e + 10); const dec = new TextDecoder();
  for (let k = 0; k < n; k++) {
    if (u32(b, p) !== 0x02014b50) break;
    const method = u16(b, p + 10), csize = u32(b, p + 20), nl = u16(b, p + 28), xl = u16(b, p + 30), cl = u16(b, p + 32), lho = u32(b, p + 42);
    const name = dec.decode(b.subarray(p + 46, p + 46 + nl));
    const start = lho + 30 + u16(b, lho + 26) + u16(b, lho + 28);
    files[name] = { method, data: b.subarray(start, start + csize) };
    p += 46 + nl + xl + cl;
  }
  return {
    bytes: async (n2) => { const f = files[n2]; if (!f) return null; return f.method === 0 ? f.data : await inflate(f.data); },
    has: (n2) => !!files[n2], names: () => Object.keys(files),
    text: async (n2) => { const f = files[n2]; if (!f) return null; return dec.decode(f.method === 0 ? f.data : await inflate(f.data)); },
  };
}
const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d)).replace(/&amp;/g, '&');
const textOf = (xml) => [...xml.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => unxml(m[1])).join('');
const colIndex = (ref) => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };

export async function parseXlsx(buf) {
  const z = await unzip(buf);
  const shared = (await z.text('xl/sharedStrings.xml')) || '';
  const strings = [...shared.matchAll(/<si[^>]*>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]));
  const sheetName = z.names().filter((x) => /^xl\/worksheets\/sheet\d+\.xml$/.test(x)).sort((a, c) => parseInt(a.match(/\d+/g).pop()) - parseInt(c.match(/\d+/g).pop()))[0];
  if (!sheetName) throw new Error('No sheet found in this file.');
  const xml = await z.text(sheetName);
  const rows = [];
  for (const rm of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const row = [];
    for (const cm of rm[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = cm[1], body = cm[2] || '';
      const ref = (attrs.match(/\br="([A-Z]+\d+)"/) || [])[1]; const t = (attrs.match(/\bt="(\w+)"/) || [])[1];
      if (!ref) continue;
      let v = '';
      if (t === 's') v = strings[+(body.match(/<v>(\d+)<\/v>/) || [])[1]] ?? '';
      else if (t === 'inlineStr') v = textOf(body);
      else { const m = body.match(/<v>([\s\S]*?)<\/v>/); v = m ? unxml(m[1]) : ''; }
      row[colIndex(ref)] = String(v).trim();
    }
    rows.push(Array.from(row, (x) => x ?? ''));
  }
  return rows.filter((r) => r.some((x) => x !== ''));
}

export async function readFile(file) {
  if (/\.xlsx$/i.test(file.name)) return parseXlsx(await file.arrayBuffer());
  if (/\.(csv|txt|tsv)$/i.test(file.name)) return parseCsv(await file.text());
  throw new Error('Please choose an .xlsx or .csv file (older .xls: save it as .xlsx first).');
}

/* ---------- turning rows into catalog items ---------- */
const key = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const HEAD = {
  supplier: ['supplier', 'suppliername', 'vendor'],
  model: ['model', 'modelname', 'project'],
  partNumber: ['partnumber', 'partno', 'partnum', 'part', 'itemcode', 'itemno', 'partcode'],
  partName: ['partname', 'description', 'partdescription', 'itemname', 'name'],
  uom: ['uom', 'unit', 'receiveuom', 'receivinguom', 'receiveunit'],
  aqlUom: ['aqluom', 'aqlunit'],
  format: ['format', 'checksheet', 'checksheetformat', 'type', 'parttype'],
};
const FORMAT_WORDS = { childpart: 'childpart', child: 'childpart', childparts: 'childpart', backing: 'backing', backingmaterial: 'backing', fiber: 'fiber', fibre: 'fiber' };
const same = (a, b) => key(a) === key(b);

export function planImport(rows, catalog) {
  const empty = { items: [], counts: { new: 0, exists: 0, error: 0 }, usedHeader: false };
  if (!rows.length) return empty;
  const map = {}; const h = rows[0].map(key);
  Object.entries(HEAD).forEach(([f, names]) => { const i = h.findIndex((x) => names.includes(x)); if (i >= 0 && !Object.values(map).includes(i)) map[f] = i; });
  const usedHeader = map.supplier !== undefined && map.partNumber !== undefined;
  let body = rows;
  if (usedHeader) body = rows.slice(1);
  else ['supplier', 'model', 'partNumber', 'partName', 'uom', 'format'].forEach((f, i) => { map[f] = i; });
  if (map.model === undefined) map.model = -1;
  const seen = new Set(); const items = []; const counts = { new: 0, exists: 0, error: 0 };
  body.forEach((r, i) => {
    const g = (f) => (map[f] >= 0 ? (r[map[f]] ?? '').trim() : '');
    const item = { line: i + (usedHeader ? 2 : 1), supplier: g('supplier'), model: g('model'), partNumber: g('partNumber'), partName: g('partName'), notes: [] };
    const uom = g('uom').toUpperCase();
    item.uom = RECEIVE_UOMS.includes(uom) ? uom : 'PCS';
    if (uom && !RECEIVE_UOMS.includes(uom)) item.notes.push(`unit "${g('uom')}" not known, used PCS`);
    const au = g('aqlUom').toUpperCase();
    item.aqlUom = AQL_UOMS.includes(au) ? au : (AQL_UOMS.includes(item.uom) ? item.uom : 'PCS');
    const fw = FORMAT_WORDS[key(g('format'))];
    item.format = fw || DEFAULT_FORMAT;
    if (g('format') && !fw) item.notes.push(`format "${g('format')}" not known, used child part`);
    if (!item.partName) item.partName = item.partNumber;
    const miss = ['supplier', 'model', 'partNumber'].filter((f) => !item[f]);
    if (miss.length) { item.status = 'error'; item.reason = `missing ${miss.map((m) => m === 'partNumber' ? 'part number' : m).join(', ')}`; }
    else {
      const sup = catalog.find((s) => same(s.supplier, item.supplier));
      const mod = sup?.models.find((m) => same(m.model, item.model));
      const k = [item.supplier, item.model, item.partNumber].map(key).join('|');
      if (mod?.parts.some((p) => same(p.partNumber, item.partNumber))) { item.status = 'exists'; item.reason = 'already in catalog'; }
      else if (seen.has(k)) { item.status = 'exists'; item.reason = 'listed twice in the file'; }
      else { item.status = 'new'; item.newSupplier = !sup; item.newModel = !mod; }
      seen.add(k);
      if (sup) item.supplier = sup.supplier;
      if (mod) item.model = mod.model;
    }
    counts[item.status]++; items.push(item);
  });
  return { items, counts, usedHeader };
}

/* ---------- "needs setup" flag ---------- */
export function setupIssue(p) {
  if (p.uom && p.aqlUom && p.uom !== p.aqlUom && !(Number(p.perAql) > 0)) return 'Conversion missing';
  if (!p.spec) return 'Starter template';
  const dims = p.spec.dims || [];
  if (!hasDims(p.spec)) return null;   // backing material: appearance only, no limits to set
  if (dims.length && dims.every((d) => !Number(d.min) && !Number(d.max))) return 'Limits empty';
  return null;
}
