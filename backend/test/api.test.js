/**
 * api.test.js - AUTOMATIC CHECKS FOR THE REST API
 *
 * Run with:  npm test   (inside /backend)
 * Starts the server in memory on a free port and tries login, roles, saving, deleting and sync.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { openDb, makeRepo } from '../src/db.js';
import { makeReports, columnsFor } from '../src/reports.js';
import { DEFAULT_TABLES } from '../src/aql.js';

const app = createApp(loadConfig({ dbPath: ':memory:', adminPassword: 'adminpass1', quiet: true, port: 0, staticDir: '/nonexistent' }));
const port = await app.listen(0);
const base = `http://localhost:${port}/api`;
test.after(() => app.close());

async function call(method, path, { token, body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await res.json().catch(() => null) };
}
const login = async (username, password) => (await call('POST', '/auth/login', { body: { username, password } }));
const insp = (id, extra = {}) => ({ id, supplier: 'ACME', doNumber: 'DO1', dateReceived: '2026-12-01', status: 'pending', model: '', lines: [], inspectedAt: null, ...extra });

let admin, inspector, viewer;

test('login: wrong password is refused, right one works', async () => {
  assert.equal((await login('admin', 'nope')).status, 401);
  const ok = await login('admin', 'adminpass1');
  assert.equal(ok.status, 200);
  admin = ok.json.token;
  assert.equal(ok.json.user.role, 'admin');
});

test('everything needs a token', async () => {
  assert.equal((await call('GET', '/inspections')).status, 401);
  assert.equal((await call('GET', '/inspections', { token: 'garbage.token' })).status, 401);
});

test('admin creates inspector and viewer accounts', async () => {
  assert.equal((await call('POST', '/users', { token: admin, body: { username: 'ina', name: 'Ina', password: 'inaspass123', role: 'inspector' } })).status, 201);
  assert.equal((await call('POST', '/users', { token: admin, body: { username: 'vic', name: 'Vic', password: 'vicspass123', role: 'viewer' } })).status, 201);
  assert.equal((await call('POST', '/users', { token: admin, body: { username: 'ina', password: 'inaspass123', role: 'viewer' } })).status, 409);
  inspector = (await login('ina', 'inaspass123')).json.token;
  viewer = (await login('vic', 'vicspass123')).json.token;
  assert.ok(inspector && viewer);
});

test('only admins manage users', async () => {
  assert.equal((await call('GET', '/users', { token: inspector })).status, 403);
  assert.equal((await call('GET', '/users', { token: admin })).json.length, 3);
});

test('inspector can save, viewer cannot', async () => {
  assert.equal((await call('PUT', '/inspections/a1', { token: viewer, body: insp('a1') })).status, 403);
  const r = await call('PUT', '/inspections/a1', { token: inspector, body: insp('a1') });
  assert.equal(r.status, 200);
  assert.equal(r.json.version, 1);
  const r2 = await call('PUT', '/inspections/a1', { token: inspector, body: insp('a1', { status: 'complete' }) });
  assert.equal(r2.json.version, 2);
  assert.equal((await call('GET', '/inspections/a1', { token: viewer })).json.status, 'complete');
});

test('bad documents are rejected', async () => {
  assert.equal((await call('PUT', '/inspections/a2', { token: inspector, body: insp('other') })).status, 400);
  assert.equal((await call('PUT', '/inspections/a2', { token: inspector, body: { id: 'a2' } })).status, 400);
  assert.equal((await call('PUT', '/suppliers/ACME', { token: admin, body: { supplier: 'ACME' } })).status, 400);
});

test('suppliers with spaces in the name', async () => {
  const name = 'Menang Nusantara / Sdn Bhd';
  const put = await call('PUT', '/suppliers/' + encodeURIComponent(name), { token: admin, body: { supplier: name, models: [] } });
  assert.equal(put.status, 200);
  assert.equal((await call('GET', '/suppliers', { token: viewer })).json[0].supplier, name);
});

test('AQL setting is admin only', async () => {
  const aql = { LOT_UPPER_BOUNDS: [8], LEVEL_LETTERS: {}, LETTER_N: {}, AQL_TABLE: {} };
  assert.equal((await call('PUT', '/settings/aql', { token: inspector, body: aql })).status, 403);
  assert.equal((await call('PUT', '/settings/aql', { token: admin, body: aql })).status, 200);
  assert.equal((await call('PUT', '/settings/nothing', { token: admin, body: aql })).status, 404);
});

test('sync returns only what changed, including deletes', async () => {
  const full = (await call('GET', '/sync?since=0', { token: viewer })).json;
  assert.equal(full.inspections.upserts.length, 1);
  assert.equal(full.suppliers.upserts.length, 1);
  assert.equal(full.settings.upserts.length, 1);
  const none = (await call('GET', `/sync?since=${full.seq}`, { token: viewer })).json;
  assert.equal(none.inspections.upserts.length + none.suppliers.upserts.length, 0);

  await call('PUT', '/inspections/a3', { token: inspector, body: insp('a3') });
  const del = await call('DELETE', '/inspections/a1', { token: inspector });
  assert.equal(del.status, 200);
  const diff = (await call('GET', `/sync?since=${full.seq}`, { token: viewer })).json;
  assert.deepEqual(diff.inspections.upserts.map((x) => x.key), ['a3']);
  assert.deepEqual(diff.inspections.deletes.map((x) => x.key), ['a1']);
  assert.equal((await call('GET', '/inspections/a1', { token: viewer })).status, 404);
});

test('cannot remove the last admin; deactivated users are locked out', async () => {
  assert.equal((await call('PATCH', '/users/1', { token: admin, body: { active: false } })).status, 400);
  const users = (await call('GET', '/users', { token: admin })).json;
  const vic = users.find((u) => u.username === 'vic');
  await call('PATCH', `/users/${vic.id}`, { token: admin, body: { active: false } });
  assert.equal((await call('GET', '/inspections', { token: viewer })).status, 401);
  assert.equal((await login('vic', 'vicspass123')).status, 401);
});

test('change own password', async () => {
  assert.equal((await call('POST', '/auth/password', { token: inspector, body: { oldPassword: 'bad', newPassword: 'newpassword1' } })).status, 400);
  assert.equal((await call('POST', '/auth/password', { token: inspector, body: { oldPassword: 'inaspass123', newPassword: 'newpassword1' } })).status, 200);
  assert.equal((await login('ina', 'newpassword1')).status, 200);
});

test('admin can delete a user; the deleted user is locked out', async () => {
  const made = await call('POST', '/users', { token: admin, body: { username: 'tmp', name: 'Temp', password: 'temppass123', role: 'inspector' } });
  assert.equal(made.status, 201);
  const tmpToken = (await login('tmp', 'temppass123')).json.token;
  assert.equal((await call('GET', '/inspections', { token: tmpToken })).status, 200);
  assert.equal((await call('DELETE', `/users/${made.json.id}`, { token: inspector })).status, 403);
  assert.equal((await call('DELETE', `/users/${made.json.id}`, { token: admin })).status, 200);
  assert.equal((await call('GET', '/inspections', { token: tmpToken })).status, 401);
  assert.equal((await login('tmp', 'temppass123')).status, 401);
  assert.equal((await call('DELETE', `/users/${made.json.id}`, { token: admin })).status, 404);
  assert.ok(!(await call('GET', '/users', { token: admin })).json.some((u) => u.username === 'tmp'));
});

test('cannot delete your own account', async () => {
  const me = (await call('GET', '/auth/me', { token: admin })).json.user;
  const r = await call('DELETE', `/users/${me.id}`, { token: admin });
  assert.equal(r.status, 400);
});

// ---------- approval workflow: inspector -> executive (verify) -> manager (approve) ----------
const sheetLine = (extra = {}) => ({ partNumber: 'P1', lotNumber: 'L1', category: 'new', spec: { aql: '1.5' }, sheet: { pieces: {}, checkedBy: { name: '', date: '' }, verifiedBy: { name: '', date: '' }, approvedBy: { name: '', date: '' } }, ...extra });
const mk = async (username, role) => {
  assert.equal((await call('POST', '/users', { token: admin, body: { username, name: username, password: 'passw0rd123', role } })).status, 201);
  return (await login(username, 'passw0rd123')).json.token;
};
const stage = (doc, to, by, extraSheet = {}, note) => ({
  ...doc, lines: doc.lines.map((l) => ({
    ...l, sheet: { ...l.sheet, ...extraSheet },
    flow: { stage: to, history: [...(l.flow?.history || []), { stage: to, by, at: '2026-12-04', ...(note ? { note } : {}) }] },
  })),
});

test('workflow: only the right role can move a checksheet forward', async () => {
  const insp1 = await mk('insp1', 'inspector'), exec1 = await mk('exec1', 'executive'), mgr1 = await mk('mgr1', 'manager');
  const base = insp('w1', { lines: [sheetLine()] });
  assert.equal((await call('PUT', '/inspections/w1', { token: exec1, body: base })).status, 403);      // executives cannot create
  assert.equal((await call('PUT', '/inspections/w1', { token: insp1, body: base })).status, 200);

  // submit needs the inspector's name on the sheet
  assert.equal((await call('PUT', '/inspections/w1', { token: insp1, body: stage(base, 'submitted', 'insp1') })).status, 403);
  const submitted = stage(base, 'submitted', 'insp1', { checkedBy: { name: 'Insp One', date: '2026-12-04' } });
  assert.equal((await call('PUT', '/inspections/w1', { token: exec1, body: submitted })).status, 403);   // executive cannot submit
  assert.equal((await call('PUT', '/inspections/w1', { token: insp1, body: submitted })).status, 200);

  // the inspector can no longer edit it, nor skip verification
  const edited = { ...submitted, lines: [{ ...submitted.lines[0], sheet: { ...submitted.lines[0].sheet, remark: 'sneaky' } }] };
  assert.equal((await call('PUT', '/inspections/w1', { token: insp1, body: edited })).status, 403);
  assert.equal((await call('PUT', '/inspections/w1', { token: insp1, body: stage(submitted, 'verified', 'insp1', { verifiedBy: { name: 'x', date: '' } }) })).status, 403);

  // executive verifies (own name only, no measurement edits), cannot approve
  const verified = stage(submitted, 'verified', 'exec1', { verifiedBy: { name: 'Exec One', date: '2026-12-04' } });
  assert.equal((await call('PUT', '/inspections/w1', { token: exec1, body: stage(submitted, 'verified', 'someone-else', { verifiedBy: { name: 'Exec One' } }) })).status, 403);
  assert.equal((await call('PUT', '/inspections/w1', { token: exec1, body: { ...verified, doNumber: 'HACK' } })).status, 403);
  assert.equal((await call('PUT', '/inspections/w1', { token: exec1, body: verified })).status, 200);
  const approvedByExec = stage(verified, 'approved', 'exec1', { approvedBy: { name: 'Exec One' } });
  assert.equal((await call('PUT', '/inspections/w1', { token: exec1, body: approvedByExec })).status, 403);

  // manager approves; afterwards everything is locked
  const approved = stage(verified, 'approved', 'mgr1', { approvedBy: { name: 'Mgr One', date: '2026-12-04' } });
  assert.equal((await call('PUT', '/inspections/w1', { token: mgr1, body: approved })).status, 200);
  assert.equal((await call('PUT', '/inspections/w1', { token: insp1, body: { ...approved, lines: [{ ...approved.lines[0], sheet: { ...approved.lines[0].sheet, remark: 'late' } }] } })).status, 403);
  assert.equal((await call('DELETE', '/inspections/w1', { token: insp1 })).status, 403);
});

test('workflow: return to inspector needs a reason; verifier cannot approve own work', async () => {
  const insp2 = await mk('insp2', 'inspector'), mgr2 = await mk('mgr2', 'manager');
  const base = insp('w2', { lines: [sheetLine()] });
  await call('PUT', '/inspections/w2', { token: insp2, body: base });
  const submitted = stage(base, 'submitted', 'insp2', { checkedBy: { name: 'I2', date: '' } });
  await call('PUT', '/inspections/w2', { token: insp2, body: submitted });
  // a manager can verify, but then cannot also approve it
  const verified = stage(submitted, 'verified', 'mgr2', { verifiedBy: { name: 'M2', date: '' } });
  assert.equal((await call('PUT', '/inspections/w2', { token: mgr2, body: verified })).status, 200);
  assert.equal((await call('PUT', '/inspections/w2', { token: mgr2, body: stage(verified, 'approved', 'mgr2', { approvedBy: { name: 'M2' } }) })).status, 403);
  // return without a note is refused, with a note it works and the inspector can edit again
  assert.equal((await call('PUT', '/inspections/w2', { token: mgr2, body: stage(verified, 'draft', 'mgr2') })).status, 403);
  const back = stage(verified, 'draft', 'mgr2', {}, 'Please recheck piece 12');
  assert.equal((await call('PUT', '/inspections/w2', { token: mgr2, body: back })).status, 200);
  const fixed = { ...back, lines: [{ ...back.lines[0], sheet: { ...back.lines[0].sheet, remark: 'rechecked' } }] };
  assert.equal((await call('PUT', '/inspections/w2', { token: insp2, body: fixed })).status, 200);
});

test('new roles can be listed and old accounts keep working (roles accepted by users route)', async () => {
  const users = (await call('GET', '/users', { token: admin })).json;
  assert.ok(users.some((u) => u.role === 'executive') && users.some((u) => u.role === 'manager'));
});

// ---------- per-format report tables ----------
const mkLine = (format, over = {}) => ({
  partNumber: 'P1', partName: 'Pad', lotNumber: 'L1', qty: '100', uom: 'PCS', aqlUom: 'PCS', category: 'new',
  spec: {
    ...(format ? { format } : {}), aql: '1.5', eciNumber: '-', eciDate: '-',
    visual: [{ id: 'a', spec: 'No Torn', short: 'Torn' }, { id: 'b', spec: 'No Dirty', short: 'Dirty' }],
    dims: [
      { key: 'w', name: 'Width', unit: 'mm', nominal: '', min: 10, max: 20, tool: 'Caliper' },
      { key: 't', name: 'Thickness', unit: 'mm', nominal: '', min: 1, max: 2, tool: 'Gauge' },
    ],
  },
  sheet: {
    dateInspected: '2026-12-04', photo: '', status: 'HOLD', holdQty: '5', rejectQty: '', scarNo: '', remark: 'check again',
    pieces: { 1: ['G'], 2: ['a'], 3: ['a', 'b'], 4: ['G'] },
    dims: { w: ['12', '13', '25'], t: ['1.5', '1.6', '1.7'] },
    checkedBy: { name: 'Ina', date: '2026-12-04' }, verifiedBy: { name: '', date: '' }, approvedBy: { name: '', date: '' },
  },
  ...over,
});

let reader;
test('reports: each format fills its own table with real columns', async () => {
  await call('POST', '/users', { token: admin, body: { username: 'rita', name: 'Rita', password: 'ritapass123', role: 'viewer' } });
  reader = (await login('rita', 'ritapass123')).json.token;
  // an earlier test saved a stub AQL table: put the real one back (this also rebuilds the report tables)
  assert.equal((await call('PUT', '/settings/aql', { token: admin, body: DEFAULT_TABLES })).status, 200);
  const doc = insp('r1', { supplier: 'ACME', model: 'M1', lines: [
    mkLine('backing', { partNumber: 'B1' }), mkLine('fiber', { partNumber: 'F1' }), mkLine(undefined, { partNumber: 'C1' }),
    { partNumber: 'S1', lotNumber: 'L9', category: 'similar' },   // similar lot: no checksheet, no row
  ] });
  assert.equal((await call('PUT', '/inspections/r1', { token: inspector, body: doc })).status, 200);

  const mine = async (f) => (await call('GET', `/reports/${f}?inspection=r1`, { token: reader })).json;
  assert.deepEqual([(await mine('childpart')).length, (await mine('backing')).length, (await mine('fiber')).length], [1, 1, 1]);
  assert.deepEqual((await call('GET', '/reports', { token: reader })).json.map((x) => x.format), ['childpart', 'backing', 'fiber']);

  const b = (await mine('backing'))[0];
  assert.equal(b.part_number, 'B1'); assert.equal(b.form_no, 'FR-QM-016(a) rev 5'); assert.equal(b.supplier, 'ACME');
  // lot of 100 at AQL 1.5: n = 13, Ac 0, Re 1 (both visual and dimensional)
  assert.deepEqual([b.visual_n, b.visual_ac, b.visual_re, b.dim_n], [13, 0, 1, 13]);
  assert.deepEqual([b.defect_a, b.defect_b, b.visual_ng_pieces, b.visual_inspected], [2, 1, 2, 4]);
  assert.equal(b.visual_judgement, 'NG'); assert.equal(b.dim_judgement, 'NG'); assert.equal(b.overall, 'NG');
  assert.equal(b.disposition, 'ON HOLD'); assert.equal(b.hold_qty, '5'); assert.equal(b.checked_by, 'Ina'); assert.equal(b.stage, 'draft');
  assert.equal(b.dim1_name, 'Width'); assert.equal(b.dim1_count, 3); assert.equal(b.dim1_low, 12); assert.equal(b.dim1_high, 25); assert.equal(b.dim1_ng, 1);
  assert.ok(Math.abs(b.dim1_avg - 50 / 3) < 1e-9);
  assert.ok(!('dim2_name' in b), 'backing has one dimension slot only');

  const f = (await mine('fiber'))[0];
  assert.equal(f.form_no, 'FR-QM-016(b) rev 5'); assert.equal(f.dim2_name, 'Thickness'); assert.equal(f.dim2_ng, 0); assert.ok(!('dim3_name' in f));
  const c = (await mine('childpart'))[0];
  assert.equal(c.part_number, 'C1'); assert.equal(c.form_no, 'FR-QM-016(c) rev 5');   // no format on the line = child part

  const one = (await call('GET', `/reports/backing/${b.report_id}`, { token: reader })).json;
  assert.deepEqual(one.pieces, [{ piece_no: 1, result: 'OK' }, { piece_no: 2, result: 'a' }, { piece_no: 3, result: 'a,b' }, { piece_no: 4, result: 'OK' }]);
  assert.equal(one.measurements.length, 6);
  assert.deepEqual(one.measurements[2], { dim_no: 1, dim_name: 'Width', sample_no: 3, value: 25, out_of_spec: 1 });
  assert.equal((await call('GET', '/reports/nope', { token: reader })).status, 404);
  assert.equal((await call('GET', '/reports/backing')).status, 401);
});

test('reports: a changed sheet replaces its rows, sign-off updates the stage, delete removes them', async () => {
  const d = (await call('GET', '/inspections/r1', { token: inspector })).json;
  d.lines[0].sheet.pieces = { 1: ['G'] };   // the defects are gone
  d.lines[0].sheet.dims = { w: ['12', '13'] };
  assert.equal((await call('PUT', '/inspections/r1', { token: inspector, body: d })).status, 200);
  const b = (await call('GET', '/reports/backing?inspection=r1', { token: reader })).json;
  assert.equal(b.length, 1); assert.equal(b[0].defect_a, 0); assert.equal(b[0].dim1_ng, 0); assert.equal(b[0].dim_judgement, 'PENDING');
  assert.equal((await call('GET', `/reports/backing/${b[0].report_id}`, { token: reader })).json.pieces.length, 1);

  assert.equal((await call('DELETE', '/inspections/r1', { token: inspector })).status, 200);
  for (const f of ['childpart', 'backing', 'fiber']) assert.equal((await call('GET', `/reports/${f}?inspection=r1`, { token: reader })).json.length, 0);
});

test('reports: a table from an older version gets its missing columns added and keeps its rows', () => {
  const db = openDb(':memory:');
  db.exec("CREATE TABLE report_fiber (report_id TEXT PRIMARY KEY, supplier TEXT); INSERT INTO report_fiber (report_id, supplier) VALUES ('x:0', 'OLD');");
  makeReports(db, makeRepo(db));
  const cols = db.prepare('PRAGMA table_info(report_fiber)').all().map((c) => c.name);
  for (const [name] of columnsFor('fiber')) assert.ok(cols.includes(name), `column ${name} added`);
  assert.equal(db.prepare('SELECT supplier FROM report_fiber').get().supplier, 'OLD');
  db.close();
});

test('reports: start-up rebuilds the tables from the saved inspections', () => {
  const db = openDb(':memory:');
  const repo = makeRepo(db);
  repo.inspections.put('z1', insp('z1', { lines: [mkLine('fiber')] }), 'test');
  const rep = makeReports(db, repo);
  rep.rebuildAll();
  assert.equal(rep.list('fiber').length, 1);
  db.exec('DELETE FROM report_fiber');
  rep.rebuildAll();
  assert.equal(rep.list('fiber').length, 1);
  db.close();
});

test('logkeeper link: key in DO + supplier without login, it appears as pending for the IQC team', async () => {
  await call('PUT', '/suppliers/ACME', { token: admin, body: { supplier: 'ACME', models: [] } });
  const key = (await call('GET', '/logkeeper-link', { token: admin })).json.key;
  assert.ok(key && key.length >= 20);
  assert.equal((await call('GET', '/logkeeper-link', { token: inspector })).status, 403);   // only admin / manager see the key
  assert.equal((await call('GET', '/logkeeper/wrongkey')).status, 404);
  const page = await call('GET', `/logkeeper/${key}`);
  assert.equal(page.status, 200);
  assert.ok(page.json.suppliers.includes('ACME'));
  const ok = await call('POST', `/logkeeper/${key}`, { body: { supplier: 'ACME', doNumber: ' DO 7788 ', dateReceived: '2026-12-09' } });
  assert.equal(ok.status, 201);
  const saved = await call('GET', `/inspections/${ok.json.id}`, { token: inspector });
  assert.equal(saved.json.status, 'pending');
  assert.equal(saved.json.doNumber, 'DO 7788');
  assert.equal(saved.json.supplier, 'ACME');
  // the same DO again, a supplier that is not in the catalog, an empty DO, and a bad key are all refused
  assert.equal((await call('POST', `/logkeeper/${key}`, { body: { supplier: 'ACME', doNumber: 'do 7788', dateReceived: '2026-12-09' } })).status, 409);
  assert.equal((await call('POST', `/logkeeper/${key}`, { body: { supplier: 'Nobody', doNumber: 'X1', dateReceived: '2026-12-09' } })).status, 400);
  assert.equal((await call('POST', `/logkeeper/${key}`, { body: { supplier: 'ACME', doNumber: '  ', dateReceived: '2026-12-09' } })).status, 400);
  assert.equal((await call('POST', '/logkeeper/nope', { body: { supplier: 'ACME', doNumber: 'X2', dateReceived: '2026-12-09' } })).status, 404);
  // the link opens nothing else
  assert.equal((await call('GET', `/inspections`)).status, 401);
  // a reset kills the old link
  const fresh = (await call('POST', '/logkeeper-link/reset', { token: admin })).json.key;
  assert.notEqual(fresh, key);
  assert.equal((await call('GET', `/logkeeper/${key}`)).status, 404);
  assert.equal((await call('GET', `/logkeeper/${fresh}`)).status, 200);
});

test('supplier report files: upload, download, read; wrong type refused; login needed', async () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64').toString('base64');
  assert.equal((await call('POST', '/report-files', { body: { name: 'a.png', mime: 'image/png', data: png } })).status, 401);
  const up = await call('POST', '/report-files', { token: inspector, body: { name: 'a b.png', mime: 'image/png', data: png } });
  assert.equal(up.status, 201);
  assert.equal((await call('POST', '/report-files', { token: inspector, body: { name: 'x.exe', mime: 'application/x-msdownload', data: png } })).status, 400);
  const got = await call('GET', `/report-files/${up.json.id}`, { token: inspector });
  assert.equal(got.json.data, png);
  assert.equal((await call('GET', '/report-files/..%2F..%2Fetc', { token: inspector })).status, 404);
  const rd = await call('POST', `/report-files/${up.json.id}/read`, { token: inspector });
  assert.equal(rd.status, 200);
  assert.ok(['tesseract', 'ollama', 'none'].includes(rd.json.engine));
});

test('user stamp: admin uploads it, the user gets it from /auth/me, bad data and non-admins refused, remove works', async () => {
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const users = (await call('GET', '/users', { token: admin })).json;
  const ins = users.find((u) => u.role === 'inspector');
  assert.equal((await call('PATCH', `/users/${ins.id}`, { token: admin, body: { stamp: png } })).json.stamp, png);
  assert.equal((await call('PATCH', `/users/${ins.id}`, { token: admin, body: { stamp: 'http://evil/x.png' } })).status, 400);
  assert.equal((await call('PATCH', `/users/${ins.id}`, { token: admin, body: { stamp: 'data:image/png;base64,' + 'A'.repeat(700 * 1024) } })).status, 413);
  assert.equal((await call('PATCH', `/users/${ins.id}`, { token: inspector, body: { stamp: png } })).status, 403);
  assert.equal((await call('GET', '/auth/me', { token: inspector })).json.user.stamp, png);
  assert.equal((await call('PATCH', `/users/${ins.id}`, { token: admin, body: { stamp: '' } })).json.stamp, '');
  // a person can choose his or her own stamp
  assert.equal((await call('PUT', '/auth/stamp', { token: inspector, body: { stamp: png } })).json.stamp, png);
  assert.equal((await call('GET', '/auth/me', { token: inspector })).json.user.stamp, png);
  assert.equal((await call('PUT', '/auth/stamp', { token: inspector, body: { stamp: 'http://evil/x.png' } })).status, 400);
  assert.equal((await call('PUT', '/auth/stamp', { body: { stamp: png } })).status, 401);
  assert.equal((await call('PUT', '/auth/stamp', { token: inspector, body: { stamp: '' } })).json.stamp, '');
});

test('checksheet revisions: executive can only prepare a draft, manager approves with own name, not own draft', async () => {
  const mgrU = (await call('GET', '/users', { token: admin })).json.find((u) => u.role === 'manager');
  const exU = (await call('GET', '/users', { token: admin })).json.find((u) => u.role === 'executive');
  const mk = async (u) => (await login(u.username, u.__pw)).json?.token;
  // create manager + executive with known passwords
  const mgrC = await call('POST', '/users', { token: admin, body: { username: 'rev_mgr', name: 'Rev Manager', role: 'manager', password: 'Passw0rd!23' } });
  const exeC = await call('POST', '/users', { token: admin, body: { username: 'rev_exe', name: 'Rev Exec', role: 'executive', password: 'Passw0rd!23' } });
  assert.equal(mgrC.status, 201); assert.equal(exeC.status, 201);
  const mgr = (await login('rev_mgr', 'Passw0rd!23')).json.token, exe = (await login('rev_exe', 'Passw0rd!23')).json.token;
  const sup = { supplier: 'REVCO', models: [{ model: 'M', parts: [{ partNumber: 'P1', partName: 'x', spec: { aql: '1.5', revisions: [] } }] }] };
  assert.equal((await call('PUT', '/suppliers/REVCO', { token: admin, body: sup })).status, 200);
  const withDraft = (d) => ({ ...sup, models: [{ model: 'M', parts: [{ ...sup.models[0].parts[0], specDraft: d }] }] });
  const draft = { no: 1, content: 'tighter', preparedBy: { name: 'Rev Exec', date: '10.12.2026', sig: '' }, spec: { aql: '1.0' } };
  assert.equal((await call('PUT', '/suppliers/REVCO', { token: exe, body: withDraft({ ...draft, preparedBy: { name: 'Someone Else' } }) })).status, 403);
  assert.equal((await call('PUT', '/suppliers/REVCO', { token: exe, body: withDraft(draft) })).status, 200);
  const live = (rev) => ({ ...sup, models: [{ model: 'M', parts: [{ partNumber: 'P1', partName: 'x', spec: { aql: '1.0', revisions: [rev] } }] }] });
  const rev = (by, who) => ({ no: 1, content: 'tighter', preparedBy: { name: by }, approvedBy: { name: who } });
  assert.equal((await call('PUT', '/suppliers/REVCO', { token: exe, body: live(rev('Rev Exec', 'Rev Exec')) })).status, 403);   // executive cannot approve
  assert.equal((await call('PUT', '/suppliers/REVCO', { token: mgr, body: live(rev('Rev Exec', 'Somebody')) })).status, 403);   // not own name
  assert.equal((await call('PUT', '/suppliers/REVCO', { token: mgr, body: live(rev('Rev Manager', 'Rev Manager')) })).status, 403);   // own draft
  assert.equal((await call('PUT', '/suppliers/REVCO', { token: mgr, body: live(rev('Rev Exec', 'Rev Manager')) })).status, 200);
  const other = { ...sup, supplier: 'REVCO', models: [{ model: 'M2', parts: [] }] };
  assert.equal((await call('PUT', '/suppliers/REVCO', { token: inspector, body: other })).status, 403);   // master data: an inspector can only view
  assert.equal((await call('DELETE', '/suppliers/REVCO', { token: inspector })).status, 403);
  assert.equal((await call('GET', '/suppliers/REVCO', { token: inspector })).status, 200);
  assert.equal((await call('PUT', '/suppliers/REVCO', { token: exe, body: other })).status, 200);   // executive may edit master data (specs still need approval)
});

test('revision history read from the Excel form: manager or admin loads it once, others and repeats are refused', async () => {
  await call('POST', '/users', { token: admin, body: { username: 'imp_mgr', name: 'Imp Manager', role: 'manager', password: 'Passw0rd!23' } });
  await call('POST', '/users', { token: admin, body: { username: 'imp_exe', name: 'Imp Exec', role: 'executive', password: 'Passw0rd!23' } });
  const mgr = (await login('imp_mgr', 'Passw0rd!23')).json.token, exe = (await login('imp_exe', 'Passw0rd!23')).json.token;
  const mk = (spec) => ({ supplier: 'IMPCO', models: [{ model: 'M', parts: [{ partNumber: 'P1', partName: 'x', spec }] }] });
  assert.equal((await call('PUT', '/suppliers/IMPCO', { token: admin, body: mk({ aql: '1.5', revisions: [] }) })).status, 200);
  const hist = [{ no: 1, date: '10.03.2026', content: 'b', preparedBy: { name: 'A' }, approvedBy: { name: 'B' }, imported: true }, { no: 0, date: '09.12.2025', content: 'New Establish', preparedBy: { name: 'A' }, approvedBy: { name: 'B' }, imported: true }];
  assert.equal((await call('PUT', '/suppliers/IMPCO', { token: exe, body: mk({ aql: '1.0', revisions: hist }) })).status, 403);   // executive cannot load it live
  assert.equal((await call('PUT', '/suppliers/IMPCO', { token: mgr, body: mk({ aql: '1.0', revisions: hist }) })).status, 200);
  assert.equal((await call('PUT', '/suppliers/IMPCO', { token: mgr, body: mk({ aql: '1.5', revisions: hist.map((r) => ({ ...r, content: 'changed' })) }) })).status, 403);   // history already there: no second import
});

test('first setup of a part is saved straight away; later spec changes still need a revision', async () => {
  await call('POST', '/users', { token: admin, body: { username: 'fs_exe', name: 'FS Exec', role: 'executive', password: 'Passw0rd!23' } });
  const exe = (await login('fs_exe', 'Passw0rd!23')).json.token;
  const mk = (spec) => ({ supplier: 'FSCO', models: [{ model: 'M', parts: [{ partNumber: 'P1', partName: 'x', ...(spec ? { spec } : {}) }] }] });
  assert.equal((await call('PUT', '/suppliers/FSCO', { token: admin, body: mk(null) })).status, 200);   // part created, not set up yet
  const first = [{ no: 0, date: '15.12.2026', content: 'New Establish', preparedBy: { name: 'FS Exec' }, approvedBy: { name: 'FS Exec' }, initial: true }];
  assert.equal((await call('PUT', '/suppliers/FSCO', { token: inspector, body: mk({ aql: '1.5', revisions: first }) })).status, 403);   // inspector: view only
  assert.equal((await call('PUT', '/suppliers/FSCO', { token: exe, body: mk({ aql: '1.5', revisions: [{ no: 0, content: 'x', preparedBy: { name: 'a' }, approvedBy: { name: 'b' } }] }) })).status, 403);   // not flagged
  assert.equal((await call('PUT', '/suppliers/FSCO', { token: exe, body: mk({ aql: '1.5', revisions: first }) })).status, 200);
  assert.equal((await call('PUT', '/suppliers/FSCO', { token: exe, body: mk({ aql: '1.0', revisions: first }) })).status, 403);   // now set up: a change needs an approved revision
});
