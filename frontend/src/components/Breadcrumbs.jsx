/**
 * Breadcrumbs.jsx - "YOU ARE HERE" TRAIL + BACK BUTTON (second row of the top header)
 *
 * Example:  (<)  [home] / All inspections / DO 1234 - ACME / Checksheet
 * Kept light on purpose: menu headings (which are not pages) are left out, Back is an icon, the home link
 * is an icon, and on phones only the last two steps are shown.
 *  - Every word that has a page is a link, so you can jump back to any earlier step.
 *  - The Back button returns to the page you came from. If the page was opened directly (no history),
 *    it goes up one level in the trail instead.
 *  - The trail is built from the address by buildCrumbs() below. New page? add one line there.
 * Rendered by TopBar in extras.js. Styles: styles/widgets.css (classes start with fxcr-).
 */
import { Link, matchPath, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Home } from 'lucide-react';
import { useStore } from '../store/useStore';
import '../styles/widgets.css';

const HOME = { label: 'Dashboard', to: '/' };
const INSP = { label: 'Incoming inspection', group: true };      // menu heading, not a page

// pathname + ?query -> list of { label, to? }. The last one is the current page (no link).
export function buildCrumbs(pathname, search, names = {}) {
  const q = new URLSearchParams(search);
  const all = { label: 'All inspections', to: '/inspections' };
  if (pathname === '/') {
    return q.get('show') === 'recheck'
      ? [HOME, { label: 'Reports', group: true }, { label: 'Recheck due' }]
      : [{ label: 'Dashboard' }];
  }
  if (pathname === '/inspections/new') return [HOME, INSP, { label: 'New receiving' }];
  if (pathname === '/inspections') {
    const st = q.get('status');
    if (st === 'pending') return [HOME, INSP, all, { label: 'Pending' }];
    if (st === 'rejected') return [HOME, INSP, all, { label: 'Rejected' }];
    return [HOME, INSP, { label: 'All inspections' }];
  }
  let m = matchPath('/inspections/:id/sheet/:idx', pathname);
  if (m) return [HOME, INSP, all, { label: names.receiving || 'Receiving', to: `/inspections/${m.params.id}` }, { label: names.sheet || 'Checksheet' }];
  m = matchPath('/inspections/:id', pathname);
  if (m) return [HOME, INSP, all, { label: names.receiving || 'Receiving' }];
  if (pathname === '/approvals') return [HOME, { label: 'Approvals' }];
  if (pathname === '/lot-check') return [HOME, INSP, { label: 'Lot check' }];
  if (pathname === '/reports') return [HOME, { label: 'Reports', group: true }, { label: 'Rejection reports' }];
  if (pathname === '/catalog') return [HOME, { label: 'Master data', group: true }, { label: 'Catalog' }];
  if (pathname === '/aql') return [HOME, { label: 'Master data', group: true }, { label: 'AQL table' }];
  if (pathname === '/archive') return [HOME, { label: 'Records' }];
  if (pathname.startsWith('/print/')) return [HOME, { label: 'Records', to: '/archive' }, { label: 'Print checksheets' }];
  if (pathname === '/settings') return [HOME, { label: 'Settings' }];
  if (pathname === '/users') return [HOME, { label: 'Settings', to: '/settings' }, { label: 'Users' }];
  return [HOME, { label: 'Page not found' }];
}

export default function Breadcrumbs() {
  const loc = useLocation();
  const navigate = useNavigate();

  // names for the receiving / checksheet pages come from the saved data
  const sheetM = matchPath('/inspections/:id/sheet/:idx', loc.pathname);
  const recM = sheetM || matchPath('/inspections/:id', loc.pathname);
  const id = recM && recM.params.id !== 'new' ? recM.params.id : null;
  const insp = useStore((s) => (id ? s.inspections.find((i) => i.id === id) : undefined));
  const names = {};
  if (insp) {
    names.receiving = 'DO ' + (insp.doNumber || '-') + (insp.supplier ? ' \u00b7 ' + insp.supplier : '');
    const line = sheetM && insp.lines ? insp.lines[Number(sheetM.params.idx)] : null;
    if (line) names.sheet = 'Checksheet \u00b7 ' + (line.lotNumber || line.partNumber || '');
  }

  const crumbs = buildCrumbs(loc.pathname, loc.search, names).filter((c) => !c.group);   // headings are not pages
  const last = crumbs.length - 1;
  const parent = [...crumbs.slice(0, last)].reverse().find((c) => c.to);
  const goBack = () => {
    if (loc.key !== 'default') navigate(-1);            // there is a page before this one inside the app
    else navigate(parent ? parent.to : '/');            // opened directly: go up one level
  };

  return (
    <nav className="fxcr no-print" aria-label="Breadcrumb">
      {last > 0 && (
        <button type="button" className="fxcr-back" onClick={goBack} title="Back" aria-label="Go back">
          <ArrowLeft size={16} />
        </button>
      )}
      <ol className="fxcr-list">
        {crumbs.map((c, i) => (
          <li key={i} className={'fxcr-item' + (c.group ? ' fxcr-group' : '')}>
            {i > 0 && <ChevronRight size={14} className="fxcr-sep" aria-hidden="true" />}
            {c.to && i < last
              ? <Link to={c.to} className="fxcr-link">{i === 0 ? <><Home size={15} aria-hidden="true" /><span className="fxcr-sr">{c.label}</span></> : <span>{c.label}</span>}</Link>
              : <span className={i === last ? 'fxcr-cur' : 'fxcr-text'} aria-current={i === last ? 'page' : undefined}>{c.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
