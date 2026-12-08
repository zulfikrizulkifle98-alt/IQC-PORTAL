/**
 * routes/data.js - THE MAIN DATA: INSPECTIONS, SUPPLIERS (catalog) AND SETTINGS
 *
 *   GET    /api/inspections          -> list of all inspections
 *   GET    /api/inspections/:id      -> one inspection
 *   PUT    /api/inspections/:id      -> create or replace it         -> { key, version, seq }
 *   DELETE /api/inspections/:id      -> delete it                    -> { key, version, seq }
 *
 *   GET/PUT/DELETE /api/suppliers/:name   same idea; a supplier document contains its models and parts
 *
 *   GET /api/settings/:key           -> shared setting (only "aql" for now)
 *   PUT /api/settings/:key           -> admin only
 *
 * Read: any logged-in user.  Suppliers (catalog): write by admin or inspector.
 * Inspections: admin and inspector can write; executive and manager can only sign off (see workflow.js,
 * which checks every save). Viewers are read-only.
 * The server checks the basic shape of every document, so a broken browser cannot save rubbish.
 */
import { HttpError } from '../http.js';
import { checkInspectionWrite, checkInspectionDelete } from '../workflow.js';

const WRITE = { roles: ['admin', 'inspector'] };
const SIGN = { roles: ['admin', 'inspector', 'executive', 'manager'] };   // inspections: reviewers may sign off
const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

function checkInspection(id, d) {
  if (!isObj(d) || d.id !== id) throw new HttpError(400, 'Inspection "id" must match the address.');
  if (!Array.isArray(d.lines)) throw new HttpError(400, 'Inspection needs a "lines" list.');
  if (typeof d.supplier !== 'string' || typeof d.status !== 'string') throw new HttpError(400, 'Inspection needs "supplier" and "status".');
}
function checkSupplier(name, d) {
  if (!isObj(d) || d.supplier !== name) throw new HttpError(400, 'Supplier "supplier" must match the address.');
  if (!Array.isArray(d.models)) throw new HttpError(400, 'Supplier needs a "models" list.');
}
function checkAql(d) {
  if (!isObj(d) || !isObj(d.AQL_TABLE) || !isObj(d.LETTER_N) || !isObj(d.LEVEL_LETTERS) || !Array.isArray(d.LOT_UPPER_BOUNDS))
    throw new HttpError(400, 'Not a valid AQL table.');
}
const SETTINGS = { aql: checkAql };

// the report tables are a copy: a problem there must never stop people from saving their inspection
const safely = (fn) => { try { fn(); } catch (e) { console.error('Report tables:', e); } };

export function dataRoutes(router, { repo, reports }) {
  const collection = (path, table, check, { write = WRITE, beforePut, beforeDelete, afterPut, afterDelete } = {}) => {
    router.add('GET', `/${path}`, () => repo[table].list().map((r) => r.data));
    router.add('GET', `/${path}/:key`, ({ params }) => {
      const r = repo[table].get(params.key);
      if (!r) throw new HttpError(404, 'Not found.');
      return r.data;
    });
    router.add('PUT', `/${path}/:key`, ({ params, body, user }) => {
      check(params.key, body);
      // no await between the check and the save, so nobody can slip a change in between
      if (beforePut) beforePut(repo[table].get(params.key)?.data ?? null, body, user);
      const saved = repo[table].put(params.key, body, user.username);
      if (afterPut) safely(() => afterPut(body));
      return saved;
    }, write);
    router.add('DELETE', `/${path}/:key`, ({ params, user }) => {
      if (beforeDelete) beforeDelete(repo[table].get(params.key)?.data ?? null, user);
      const r = repo[table].remove(params.key, user.username);
      if (!r) throw new HttpError(404, 'Not found.');
      if (afterDelete) safely(() => afterDelete(params.key));
      return r;
    }, write === SIGN ? WRITE : write);
  };
  collection('inspections', 'inspections', checkInspection, { write: SIGN, beforePut: checkInspectionWrite, beforeDelete: checkInspectionDelete,
    afterPut: (doc) => reports.save(doc), afterDelete: (id) => reports.remove(id) });
  collection('suppliers', 'suppliers', checkSupplier);

  router.add('GET', '/settings/:key', ({ params }) => {
    if (!SETTINGS[params.key]) throw new HttpError(404, 'Unknown setting.');
    const r = repo.settings.get(params.key);
    if (!r) throw new HttpError(404, 'Not set yet.');
    return r.data;
  });
  router.add('PUT', '/settings/:key', ({ params, body, user }) => {
    if (!SETTINGS[params.key]) throw new HttpError(404, 'Unknown setting.');
    SETTINGS[params.key](body);
    const saved = repo.settings.put(params.key, body, user.username);
    if (params.key === 'aql') safely(() => reports.rebuildAll());   // sample sizes changed: refresh the report tables
    return saved;
  }, { roles: ['admin'] });
}
