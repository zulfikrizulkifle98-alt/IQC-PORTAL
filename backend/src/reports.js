/**
 * reports.js - ONE SQLITE TABLE PER CHECKSHEET FORMAT, WITH A REAL COLUMN FOR EVERY FIELD
 *
 * The browsers still sync whole inspections as JSON (the "inspections" table, see db.js). On top of that, every
 * time an inspection is saved or deleted, this file rewrites its checksheets into readable report tables, so you can
 * open the database in any SQLite tool and query it with normal SQL:
 *
 *   report_childpart   FR-QM-016(c)   one row per checksheet (lot), 4 dimension slots
 *   report_backing     FR-QM-016(a)   one row per checksheet (lot), 1 dimension slot
 *   report_fiber       FR-QM-016(b)   one row per checksheet (lot), 2 dimension slots
 *   <table>_pieces     one row per inspected piece  (report_id, piece_no, result: OK or the defect letters)
 *   <table>_dims       one row per measurement      (report_id, dim_no, dim_name, sample_no, value, out_of_spec)
 *
 * Columns of a report row: supplier, DO, part, lot, quantity, dates, sampling plan (n / Ac / Re), visual and
 * dimensional judgement, overall result, disposition, HOLD / REJECT quantities, SCAR, remark, sign-off stage and the
 * three signatures, then defect_a ... defect_j (number of pieces with each defect) and, per dimension slot,
 * dimK_name / _min / _max / _tool / _count / _low / _high / _avg / _ng.
 *
 * NEW FIELD LATER? Add it to columnsFor() below. At start-up the server compares the table with this list and
 * ADDs the missing columns by itself (ALTER TABLE), keeping all old rows.
 *
 * The report tables are a derived copy: they are rebuilt from the inspection JSON at every start-up (and after the
 * AQL table is changed), so they can never drift from what people see on the form. Editing them by hand has no
 * effect on the portal.
 */
import { DEFAULT_TABLES, getPlan } from './aql.js';

export const REPORT_FORMATS = {
  childpart: { table: 'report_childpart', formNo: 'FR-QM-016(c) rev 5', maxDims: 4 },
  backing: { table: 'report_backing', formNo: 'FR-QM-016(a) rev 5', maxDims: 1 },
  fiber: { table: 'report_fiber', formNo: 'FR-QM-016(b) rev 5', maxDims: 2 },
};
const DEFAULT_FORMAT = 'childpart';
const LETTERS = 'abcdefghij';

const T = 'TEXT', I = 'INTEGER', R = 'REAL';
// every column of a report table except the key (report_id): [name, SQL type]
export function columnsFor(format) {
  const cols = [
    ['inspection_id', T], ['line_index', I], ['supplier', T], ['model', T], ['do_number', T], ['date_received', T],
    ['part_number', T], ['part_name', T], ['lot_number', T], ['category', T],
    ['lot_qty', R], ['uom', T], ['aql_lot_size', R], ['form_no', T], ['eci_number', T], ['eci_date', T], ['aql', T],
    ['date_inspected', T],
    ['visual_n', I], ['visual_ac', I], ['visual_re', I], ['visual_inspected', I], ['visual_ng_pieces', I], ['visual_judgement', T],
    ['dim_n', I], ['dim_ac', I], ['dim_re', I], ['dim_inspected', I], ['dim_ng_samples', I], ['dim_judgement', T],
    ['overall', T], ['disposition', T], ['status', T], ['hold_qty', T], ['reject_qty', T], ['scar_no', T], ['remark', T],
    ['stage', T],
    ['checked_by', T], ['checked_date', T], ['verified_by', T], ['verified_date', T], ['approved_by', T], ['approved_date', T],
    ['updated_at', I],
  ];
  for (const l of LETTERS) cols.push([`defect_${l}`, I]);
  for (let k = 1; k <= REPORT_FORMATS[format].maxDims; k++) {
    cols.push([`dim${k}_name`, T], [`dim${k}_min`, R], [`dim${k}_max`, R], [`dim${k}_tool`, T],
      [`dim${k}_count`, I], [`dim${k}_low`, R], [`dim${k}_high`, R], [`dim${k}_avg`, R], [`dim${k}_ng`, I]);
  }
  return cols;
}

// ---- the same maths as the printed form (frontend/src/lib/checksheet.js) ----
const toNum = (s) => { const v = parseFloat(s ?? ''); return Number.isFinite(v) ? v : null; };
const judge = (defectives, inspected, plan) => (!plan ? '-' : defectives >= plan.re ? 'NG' : inspected >= plan.n ? 'OK' : 'PENDING');

function aqlLotSize(l) {
  if (l.uom === l.aqlUom) return Number(l.qty);
  if (l.perAql > 0 && l.uom === l.convUom) return Math.ceil(Number(l.qty) / l.perAql);
  return Number(l.aqlQty);
}

function computeVisual(sheet, spec, plan) {
  const n = plan ? plan.n : 0;
  const counts = Object.fromEntries((spec.visual || []).map((c) => [c.id, 0]));
  let inspected = 0, defectives = 0;
  for (let i = 1; i <= n; i++) {
    const m = sheet.pieces?.[i];
    if (!m || m.length === 0) continue;
    inspected++;
    const defs = m.filter((x) => x !== 'G');
    if (defs.length > 0) { defectives++; defs.forEach((d) => { counts[d] = (counts[d] ?? 0) + 1; }); }
  }
  return { n, inspected, defectives, counts, judgement: judge(defectives, inspected, plan) };
}

function computeDim(sheet, spec, plan) {
  const dims = spec.dims || [];
  const n = plan ? plan.n : 0;
  let inspected = 0, defectives = 0;
  for (let j = 0; j < n; j++) {
    const vals = dims.map((s) => toNum(sheet.dims?.[s.key]?.[j]));
    let bad = false;
    vals.forEach((v, k) => { if (v !== null && (v < dims[k].min || v > dims[k].max)) bad = true; });
    if (bad) defectives++;
    if (bad || vals.every((v) => v !== null)) inspected++;
  }
  return { n, inspected, defectives, judgement: judge(defectives, inspected, plan) };
}

const overallOf = (v, d) => (v.judgement === 'NG' || d.judgement === 'NG' ? 'NG' : v.judgement === 'OK' && d.judgement === 'OK' ? 'OK' : 'PENDING');
const dispositionOf = (overall, status) => (overall === 'PENDING' || overall === '-' ? 'IN PROGRESS'
  : status === 'HOLD' ? 'ON HOLD' : status === 'REJECT' ? 'REJECTED' : overall === 'OK' ? 'ACCEPTED' : 'NG: CHOOSE DISPOSITION');

export const formatOfLine = (line) => (REPORT_FORMATS[line?.spec?.format] ? line.spec.format : DEFAULT_FORMAT);

// one checksheet (a line of an inspection) -> { row, pieces, dims }
export function buildReport(doc, line, index, tables = DEFAULT_TABLES) {
  const spec = line.spec || {};
  const sheet = line.sheet || {};
  const format = formatOfLine(line);
  const lotQty = aqlLotSize(line);
  const vPlan = getPlan('I', spec.aql, lotQty, tables);
  const dPlan = getPlan('S3', spec.aql, lotQty, tables);
  const visual = computeVisual(sheet, spec, vPlan);
  const dim = computeDim(sheet, spec, dPlan);
  const overall = overallOf(visual, dim);
  const sign = (k) => sheet[k] || {};
  const row = {
    report_id: `${doc.id}:${index}`, inspection_id: doc.id, line_index: index,
    supplier: doc.supplier ?? '', model: doc.model ?? '', do_number: doc.doNumber ?? '', date_received: doc.dateReceived ?? '',
    part_number: line.partNumber ?? '', part_name: line.partName ?? '', lot_number: line.lotNumber ?? '', category: line.category ?? '',
    lot_qty: Number.isFinite(Number(line.qty)) ? Number(line.qty) : null, uom: line.uom ?? '',
    aql_lot_size: Number.isFinite(lotQty) ? lotQty : null, form_no: REPORT_FORMATS[format].formNo,
    eci_number: spec.eciNumber ?? '', eci_date: spec.eciDate ?? '', aql: spec.aql ?? '', date_inspected: sheet.dateInspected ?? '',
    visual_n: visual.n, visual_ac: vPlan?.ac ?? null, visual_re: vPlan?.re ?? null, visual_inspected: visual.inspected,
    visual_ng_pieces: visual.defectives, visual_judgement: visual.judgement,
    dim_n: dim.n, dim_ac: dPlan?.ac ?? null, dim_re: dPlan?.re ?? null, dim_inspected: dim.inspected,
    dim_ng_samples: dim.defectives, dim_judgement: dim.judgement,
    overall, disposition: dispositionOf(overall, sheet.status), status: sheet.status ?? '',
    hold_qty: sheet.holdQty ?? '', reject_qty: sheet.rejectQty ?? '', scar_no: sheet.scarNo ?? '', remark: sheet.remark ?? '',
    stage: line.flow?.stage || 'draft',
    checked_by: sign('checkedBy').name ?? '', checked_date: sign('checkedBy').date ?? '',
    verified_by: sign('verifiedBy').name ?? '', verified_date: sign('verifiedBy').date ?? '',
    approved_by: sign('approvedBy').name ?? '', approved_date: sign('approvedBy').date ?? '',
    updated_at: Date.now(),
  };
  for (const l of LETTERS) row[`defect_${l}`] = visual.counts[l] ?? 0;

  const dims = [];
  (spec.dims || []).forEach((s, k) => {
    const vals = [];
    for (let j = 0; j < dim.n; j++) {
      const raw = sheet.dims?.[s.key]?.[j];
      const v = toNum(raw);
      if (v === null) continue;
      const out = v < s.min || v > s.max;
      vals.push({ v, out });
      dims.push({ dim_no: k + 1, dim_name: s.name ?? '', sample_no: j + 1, value: v, out_of_spec: out ? 1 : 0 });
    }
    if (k < REPORT_FORMATS[format].maxDims) {
      const n = k + 1, nums = vals.map((x) => x.v);
      Object.assign(row, {
        [`dim${n}_name`]: s.name ?? '', [`dim${n}_min`]: Number.isFinite(s.min) ? s.min : null, [`dim${n}_max`]: Number.isFinite(s.max) ? s.max : null,
        [`dim${n}_tool`]: s.tool ?? '', [`dim${n}_count`]: nums.length,
        [`dim${n}_low`]: nums.length ? Math.min(...nums) : null, [`dim${n}_high`]: nums.length ? Math.max(...nums) : null,
        [`dim${n}_avg`]: nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : null,
        [`dim${n}_ng`]: vals.filter((x) => x.out).length,
      });
    }
  });

  const pieces = Object.entries(sheet.pieces || {})
    .map(([no, marks]) => ({ piece_no: Number(no), result: marks.includes('G') && marks.length === 1 ? 'OK' : marks.filter((m) => m !== 'G').join(',') }))
    .filter((p) => p.result !== '' && Number.isFinite(p.piece_no))
    .sort((a, b) => a.piece_no - b.piece_no);
  return { format, row, pieces, dims };
}

export function makeReports(db, repo) {

  // create the tables, then add any column that is missing (new field, or a table made by an older version)
  function ensure() {
    for (const [format, def] of Object.entries(REPORT_FORMATS)) {
      const t = def.table;
      db.exec(`CREATE TABLE IF NOT EXISTS ${t} (report_id TEXT PRIMARY KEY)`);
      const have = new Set(db.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name));
      for (const [name, type] of columnsFor(format)) if (!have.has(name)) db.exec(`ALTER TABLE ${t} ADD COLUMN ${name} ${type}`);
      db.exec(`CREATE INDEX IF NOT EXISTS idx_${t}_insp ON ${t}(inspection_id)`);
      db.exec(`CREATE INDEX IF NOT EXISTS idx_${t}_lot ON ${t}(part_number, lot_number)`);
      db.exec(`CREATE TABLE IF NOT EXISTS ${t}_pieces (report_id TEXT NOT NULL, piece_no INTEGER NOT NULL, result TEXT, PRIMARY KEY (report_id, piece_no))`);
      db.exec(`CREATE TABLE IF NOT EXISTS ${t}_dims (report_id TEXT NOT NULL, dim_no INTEGER NOT NULL, dim_name TEXT, sample_no INTEGER NOT NULL, value REAL, out_of_spec INTEGER, PRIMARY KEY (report_id, dim_no, sample_no))`);
    }
  }
  ensure();

  const tables = () => {
    const t = repo.settings.get('aql')?.data;
    return t && t.AQL_TABLE && t.LETTER_N && t.LEVEL_LETTERS && t.LOT_UPPER_BOUNDS ? t : DEFAULT_TABLES;
  };
  const insert = (table, obj) => {
    const keys = Object.keys(obj);
    db.prepare(`INSERT OR REPLACE INTO ${table} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`).run(...keys.map((k) => obj[k]));
  };
  const clear = (id) => {
    for (const { table: t } of Object.values(REPORT_FORMATS)) {
      db.prepare(`DELETE FROM ${t}_pieces WHERE report_id IN (SELECT report_id FROM ${t} WHERE inspection_id = ?)`).run(id);
      db.prepare(`DELETE FROM ${t}_dims WHERE report_id IN (SELECT report_id FROM ${t} WHERE inspection_id = ?)`).run(id);
      db.prepare(`DELETE FROM ${t} WHERE inspection_id = ?`).run(id);
    }
  };
  const write = (doc, tbl) => {
    clear(doc.id);
    (doc.lines || []).forEach((line, i) => {
      if (!line || !line.sheet || !line.spec) return;   // similar lots have no checksheet
      const r = buildReport(doc, line, i, tbl);
      const t = REPORT_FORMATS[r.format].table;
      insert(t, r.row);
      for (const p of r.pieces) insert(`${t}_pieces`, { report_id: r.row.report_id, ...p });
      for (const d of r.dims) insert(`${t}_dims`, { report_id: r.row.report_id, ...d });
    });
  };

  return {
    ensure,
    // an inspection was saved
    save: (doc) => repo.tx(() => write(doc, tables())),
    // an inspection was deleted
    remove: (id) => repo.tx(() => clear(id)),
    // throw everything away and rebuild from the inspection JSON (start-up, or after the AQL table changed)
    rebuildAll: () => repo.tx(() => {
      for (const { table: t } of Object.values(REPORT_FORMATS)) {
        db.exec(`DELETE FROM ${t}_pieces; DELETE FROM ${t}_dims; DELETE FROM ${t};`);
      }
      const tbl = tables();
      for (const r of repo.inspections.list()) write(r.data, tbl);
    }),
    list: (format, { inspection } = {}) => {
      const t = REPORT_FORMATS[format].table;
      return inspection
        ? db.prepare(`SELECT * FROM ${t} WHERE inspection_id = ? ORDER BY line_index`).all(inspection)
        : db.prepare(`SELECT * FROM ${t} ORDER BY date_inspected DESC, report_id`).all();
    },
    one: (format, id) => {
      const t = REPORT_FORMATS[format].table;
      const row = db.prepare(`SELECT * FROM ${t} WHERE report_id = ?`).get(id);
      if (!row) return null;
      return {
        ...row,
        pieces: db.prepare(`SELECT piece_no, result FROM ${t}_pieces WHERE report_id = ? ORDER BY piece_no`).all(id),
        measurements: db.prepare(`SELECT dim_no, dim_name, sample_no, value, out_of_spec FROM ${t}_dims WHERE report_id = ? ORDER BY dim_no, sample_no`).all(id),
      };
    },
    summary: () => Object.entries(REPORT_FORMATS).map(([format, d]) => ({
      format, table: d.table, formNo: d.formNo, rows: db.prepare(`SELECT COUNT(*) c FROM ${d.table}`).get().c,
      columns: db.prepare(`PRAGMA table_info(${d.table})`).all().map((c) => c.name),
    })),
  };
}
