/**
 * routes/reports.js - READ THE PER-FORMAT REPORT TABLES (see src/reports.js)
 *
 *   GET /api/reports                     -> the three tables: name, form number, row count, column names
 *   GET /api/reports/:format             -> all rows of that table (format = childpart | backing | fiber)
 *                                           optional  ?inspection=ID  to see one receiving only
 *   GET /api/reports/:format/:id         -> one checksheet row plus its pieces and measurements
 *
 * Read-only, for any logged-in user. The tables are filled by the server whenever an inspection is saved.
 */
import { HttpError } from '../http.js';
import { REPORT_FORMATS } from '../reports.js';

export function reportRoutes(router, { reports }) {
  const need = (format) => { if (!REPORT_FORMATS[format]) throw new HttpError(404, 'Unknown format. Use childpart, backing or fiber.'); return format; };
  router.add('GET', '/reports', () => reports.summary());
  router.add('GET', '/reports/:format', ({ params, query }) => reports.list(need(params.format), { inspection: query.get('inspection') || '' }));
  router.add('GET', '/reports/:format/:id', ({ params }) => {
    const r = reports.one(need(params.format), params.id);
    if (!r) throw new HttpError(404, 'Not found.');
    return r;
  });
}
