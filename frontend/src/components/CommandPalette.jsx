import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, CornerDownLeft } from 'lucide-react';
import { useStore } from '../store/useStore';
import { STAGE_LABEL, lotStatus, stageOf } from '../lib/approval';

/* Quick search: press Ctrl+K (or / ) anywhere, or tap Search in the top bar.
   Type a part, lot, DO number, supplier or page name, use the arrow keys and press Enter to jump there. */
const PAGES = [
  ['Dashboard', '/', 'Home, KPIs, tasks'],
  ['Approvals', '/approvals', 'Verify and approve checksheets'],
  ['New receiving', '/inspections/new', 'Register material that arrived'],
  ['All inspections', '/inspections', 'Every receiving'],
  ['Pending inspections', '/inspections?status=pending', 'Waiting to be inspected'],
  ['Rejected', '/inspections?status=rejected', 'Rejected parts'],
  ['Lot check', '/lot-check', 'Is this lot new, similar or recheck'],
  ['Records (approved)', '/archive', 'Folders by model and supplier, print pack'],
  ['Rejection reports', '/reports', 'Reports'],
  ['Catalog', '/catalog', 'Parts, suppliers, specs'],
  ['AQL table', '/aql', 'Sampling plans'],
  ['Settings', '/settings', 'Sound, theme, account'],
];
const STATUS_TXT = { pending: 'Pending', progress: 'In progress', finished: 'Finished inspection', complete: 'Complete' };

export default function CommandPalette() {
  const nav = useNavigate();
  const inspections = useStore((s) => s.inspections);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  const input = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    const key = (e) => {
      const tag = (e.target && e.target.tagName) || '';
      const typing = /INPUT|TEXTAREA|SELECT/.test(tag) || (e.target && e.target.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((v) => !v); }
      else if (e.key === '/' && !typing && !open) { e.preventDefault(); setOpen(true); }
      else if (e.key === 'Escape') setOpen(false);
    };
    const ev = () => setOpen(true);
    window.addEventListener('keydown', key);
    window.addEventListener('iqc-open-search', ev);
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('iqc-open-search', ev); };
  }, [open]);
  useEffect(() => { if (open) { setQ(''); setAt(0); setTimeout(() => input.current && input.current.focus(), 30); } }, [open]);

  const all = useMemo(() => {
    const out = [];
    inspections.forEach((i) => {
      const st = lotStatus(i);
      i.lines.forEach((l, idx) => {
        const sheet = l.category !== 'similar' && l.sheet;
        out.push({ kind: 'lot', title: l.partNumber + ' ' + l.partName, sub: 'Lot ' + (l.lotNumber || '-') + ' · DO ' + i.doNumber + ' · ' + i.supplier, tag: sheet ? STAGE_LABEL[stageOf(l)] : STATUS_TXT[st], to: sheet ? `/inspections/${i.id}/sheet/${idx}` : `/inspections/${i.id}`, hay: [l.partNumber, l.partName, l.lotNumber, i.doNumber, i.supplier, i.model].join(' ').toLowerCase() });
      });
    });
    return out;
  }, [inspections]);

  const results = useMemo(() => {
    const toks = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const pages = PAGES.map(([title, to, sub]) => ({ kind: 'page', title, sub, to, hay: (title + ' ' + sub).toLowerCase() }));
    if (!toks.length) return [...pages.slice(0, 6), ...all.slice(0, 4)];
    const m = (x) => toks.every((t) => x.hay.includes(t));
    return [...pages.filter(m).slice(0, 5), ...all.filter(m).slice(0, 9)];
  }, [q, all]);
  useEffect(() => { setAt(0); }, [q]);
  useEffect(() => { const el = listRef.current && listRef.current.querySelector('.cp-on'); if (el) el.scrollIntoView({ block: 'nearest' }); }, [at]);

  const go = (r) => { if (!r) return; setOpen(false); nav(r.to); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setAt((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAt((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); go(results[at]); }
  };
  if (!open) return null;
  return (
    <div className="cp-back no-print" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }} role="dialog" aria-modal="true" aria-label="Quick search">
      <div className="cp-box">
        <div className="cp-in"><Search size={18} /><input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Search a part, lot, DO number, supplier or page" aria-label="Search" /><kbd>Esc</kbd></div>
        <ul className="cp-list" ref={listRef}>
          {results.length === 0 && <li className="cp-empty">Nothing found for "{q}".</li>}
          {results.map((r, i) => (
            <li key={r.kind + r.to + r.title + i} className={'cp-row' + (i === at ? ' cp-on' : '')} onMouseMove={() => setAt(i)} onClick={() => go(r)}>
              <span className={'cp-k cp-' + r.kind}>{r.kind === 'page' ? 'Page' : 'Lot'}</span>
              <span className="cp-t"><b>{r.title}</b><small>{r.sub}</small></span>
              {r.tag && <span className="cp-tag">{r.tag}</span>}
              {i === at && <CornerDownLeft size={15} />}
            </li>
          ))}
        </ul>
        <div className="cp-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Ctrl</kbd>+<kbd>K</kbd> anywhere</span></div>
      </div>
    </div>
  );
}
