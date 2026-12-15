/**
 * Archive.jsx - RECORDS: ALL APPROVED CHECKSHEETS, FILED LIKE FOLDERS (/archive)
 *
 * Only fully approved checksheets are listed. Open them by  Model > Supplier > Part  or  Supplier > Model > Part.
 * Every folder (and the search result) can be printed in one go: it opens /print/..., one A4 page per checksheet,
 * ready for "Print" or "Save as PDF", for example when an auditor asks.
 */
import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight, FileText, Folder, Printer, Search } from 'lucide-react';
import { useStore } from '../store/useStore';
import { historyOf } from '../lib/approval';
import { approvedLines } from './PrintPack';
import { btnGhost, btnPrimary } from '../components/styles';

const ORDER = { model: ['model', 'supplier', 'part'], supplier: ['supplier', 'model', 'part'] };
const LABEL = { model: 'Model', supplier: 'Supplier', part: 'Part' };
const keyOf = (r, f) => (f === 'part' ? r.partNumber + ' ' + r.partName : r[f] || '-');
const fmt = (d) => { if (!d) return '-'; const t = new Date(d); return isNaN(t) ? String(d) : t.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); };
const tok = (r) => encodeURIComponent(r.id) + '~' + r.idx;
const printTo = (rows) => '/print/' + rows.map(tok).join(',');

export default function Archive() {
  const inspections = useStore((s) => s.inspections);
  const nav = useNavigate();
  const [by, setBy] = useState('model');
  const [path, setPath] = useState([]);               // chosen folder names, one per level
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const all = useMemo(() => inspections.flatMap((insp) => approvedLines(insp).map(({ line, idx }) => {
    const ap = historyOf(line).filter((h) => h.stage === 'approved').slice(-1)[0];
    return { id: insp.id, idx, supplier: insp.supplier, model: insp.model || '-', doNumber: insp.doNumber, dateReceived: insp.dateReceived, dateInspected: (line.sheet && line.sheet.dateInspected) || insp.inspectedAt || '', partNumber: line.partNumber, partName: line.partName, lot: line.lotNumber, judgment: line.judgment, approvedBy: ap && ap.name, approvedAt: ap && ap.at };
  })), [inspections]);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return all.filter((r) => {
      if (s && ![r.supplier, r.model, r.doNumber, r.partNumber, r.partName, r.lot].some((v) => (v || '').toLowerCase().includes(s))) return false;
      const d = String(r.dateInspected || r.dateReceived || '').slice(0, 10);
      if (from && d < from) return false;
      if (to && d > to) return false;
      return true;
    }).sort((a, b) => String(b.dateInspected || b.dateReceived).localeCompare(String(a.dateInspected || a.dateReceived)));
  }, [all, q, from, to]);

  const levels = ORDER[by];
  const inFolder = rows.filter((r) => path.every((p, i) => keyOf(r, levels[i]) === p));
  const depth = path.length;
  const leaf = depth >= levels.length;                  // inside a part folder: show the checksheets
  const folders = useMemo(() => {
    if (leaf) return [];
    const m = new Map();
    inFolder.forEach((r) => { const k = keyOf(r, levels[depth]); const e = m.get(k) || { name: k, rows: [] }; e.rows.push(r); m.set(k, e); });
    return [...m.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [inFolder, depth, by, leaf]);

  const pick = (b) => { setBy(b); setPath([]); };
  const sub = (list) => { const s = new Set(); list.forEach((r) => s.add(keyOf(r, levels[Math.min(depth + 1, levels.length - 1)]))); return s.size; };

  return (
    <div className="ar space-y-4">
      <div className="ar-head">
        <div>
          <h1 className="font-cond text-3xl font-bold">Records</h1>
          <p className="text-sm text-mute">Every fully approved checksheet, filed by folder. Open a folder, or print everything in it.</p>
        </div>
        <div className="ar-seg" role="tablist">
          {['model', 'supplier'].map((b) => <button key={b} type="button" className={by === b ? 'on' : ''} onClick={() => pick(b)}>By {b}</button>)}
        </div>
      </div>

      <div className="ar-filters">
        <label className="ar-search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search supplier, model, DO, part or lot" /></label>
        <label className="ar-date">From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="ar-date">To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        {(q || from || to) && <button type="button" className="ar-clear" onClick={() => { setQ(''); setFrom(''); setTo(''); }}>Clear</button>}
      </div>

      <div className="ar-trail">
        <button type="button" onClick={() => setPath([])} className={depth ? 'link' : ''}>All records</button>
        {path.map((p, i) => (<React.Fragment key={i}><ChevronRight size={14} /><button type="button" className={i === depth - 1 ? '' : 'link'} onClick={() => setPath(path.slice(0, i + 1))}>{p}</button></React.Fragment>))}
        <span className="ar-count">{inFolder.length} checksheet{inFolder.length === 1 ? '' : 's'}</span>
        {inFolder.length > 0 && <Link to={printTo(inFolder)} className={btnPrimary + ' ar-print'}><Printer size={16} /> Print all ({inFolder.length})</Link>}
      </div>

      {!all.length && <p className="text-mute">No approved checksheets yet. They appear here once the manager has approved them.</p>}
      {all.length > 0 && !inFolder.length && <p className="text-mute">Nothing matches the search or dates.</p>}

      {!leaf && folders.length > 0 && (
        <div className="ar-grid">
          {folders.map((f) => (
            <div key={f.name} className="ar-folder">
              <button type="button" className="ar-open" onClick={() => setPath([...path, f.name])}>
                <Folder size={34} strokeWidth={1.6} />
                <span className="ar-name">{f.name}</span>
                <span className="ar-meta">{f.rows.length} checksheet{f.rows.length === 1 ? '' : 's'}{depth < levels.length - 1 ? ' · ' + sub(f.rows) + ' ' + LABEL[levels[depth + 1]].toLowerCase() + (sub(f.rows) === 1 ? '' : 's') : ''}</span>
                <span className="ar-meta">Latest {fmt(f.rows[0].dateInspected || f.rows[0].dateReceived)}</span>
              </button>
              <Link to={printTo(f.rows)} className="ar-fprint" title="Print everything in this folder"><Printer size={15} /> Print</Link>
            </div>
          ))}
        </div>
      )}

      {leaf && inFolder.length > 0 && (
        <div className="ar-tablewrap">
          <table className="ar-table">
            <thead><tr><th>Date inspected</th><th>DO number</th><th>Lot</th><th>Result</th><th>Approved</th><th /></tr></thead>
            <tbody>
              {inFolder.map((r) => (
                <tr key={r.id + r.idx}>
                  <td>{fmt(r.dateInspected || r.dateReceived)}</td><td>{r.doNumber}</td><td>{r.lot}</td>
                  <td><span className={'ar-res ' + (r.judgment === 'reject' ? 'bad' : 'ok')}>{r.judgment === 'reject' ? 'Rejected' : 'Accepted'}</span></td>
                  <td>{r.approvedBy ? r.approvedBy + (r.approvedAt ? ', ' + fmt(r.approvedAt) : '') : '-'}</td>
                  <td className="ar-act">
                    <button type="button" className={btnGhost + ' ra-sm'} onClick={() => nav('/inspections/' + encodeURIComponent(r.id) + '/sheet/' + r.idx)}><FileText size={15} /> View</button>
                    <Link to={printTo([r])} className={btnGhost + ' ra-sm'}><Printer size={15} /> Print</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
