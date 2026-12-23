/**
 * Approvals.jsx - SIGN-OFF LIST (/approvals)
 *
 * Every checksheet that is somewhere in the inspector -> executive -> manager chain.
 * "Needs my action" is the default view: executives see sheets waiting for verification, managers see
 * sheets waiting for approval (and verification), inspectors see sheets returned to them.
 * Click a row to open the checksheet.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useAuth } from '../api/authContext';
import { PageTitle } from '../components/ui';
import { panel } from '../components/styles';
import { ROLE_LABEL, STAGE_LABEL, STAGES, historyOf, lastEntry, sheetRows, waitingFor, nextAction } from '../lib/approval';
import { fmtDate } from '../lib/utils';
import '../styles/widgets.css';

export default function Approvals() {
  const { user } = useAuth();
  const inspections = useStore((s) => s.inspections);
  const rows = useMemo(() => sheetRows(inspections), [inspections]);
  const mine = (r) => waitingFor(user.role, r) || (r.returned && (user.role === 'inspector' || user.role === 'admin'));
  const FILTERS = [
    ['mine', 'Needs my action', mine],
    ['submitted', 'Waiting for verification', (r) => r.stage === 'submitted'],
    ['verified', 'Waiting for approval', (r) => r.stage === 'verified'],
    ['alert', 'NG / On hold', (r) => !!r.alert && r.stage !== 'approved'],
    ['returned', 'Returned', (r) => r.returned],
    ['approved', 'Approved', (r) => r.stage === 'approved'],
    ['all', 'All', () => true],
  ];
  const [f, setF] = useState('mine');
  const test = FILTERS.find((x) => x[0] === f)[2];
  const list = rows.filter(test).sort((a, b) => (b.alert && b.stage !== 'approved' ? 1 : 0) - (a.alert && a.stage !== 'approved' ? 1 : 0) || String(lastEntry(b.line)?.at || b.insp.dateReceived).localeCompare(String(lastEntry(a.line)?.at || a.insp.dateReceived)));

  // split view: pick a row, the detail shows on the right (bottom sheet on a phone); J / K or the arrow keys move
  const [sel, setSel] = useState(null);
  const cur = list.find((r) => r.key === sel) || null;
  const at = cur ? list.indexOf(cur) : -1;
  useEffect(() => { if (sel && !list.some((r) => r.key === sel)) setSel(null); }, [list, sel]);
  useEffect(() => {
    const f = (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') setSel(null);
      else if (e.key === 'j' || e.key === 'ArrowDown') { if (list.length) { e.preventDefault(); setSel(list[Math.min(at + 1, list.length - 1)].key); } }
      else if (e.key === 'k' || e.key === 'ArrowUp') { if (list.length) { e.preventDefault(); setSel(list[Math.max(at - 1, 0)].key); } }
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [list, at]);

  const act = cur ? nextAction(user.role, cur.line) : null;
  const openLabel = !cur ? '' : act === 'verify' ? 'Open and verify' : act === 'approve' ? 'Open and approve' : act === 'submit' ? 'Open and submit' : 'Open checksheet';
  const sh = (cur && cur.line.sheet) || {};
  const rank = cur ? STAGES.indexOf(cur.stage) : 0;
  const steps = ['Key in', 'Submitted', 'Verified', 'Approved'];

  return (
    <div className="space-y-4">
      <PageTitle title="Approvals" sub={`Signed in as ${ROLE_LABEL[user.role]}. Inspector keys in, executive verifies, manager approves.`} />
      <div className="apl-chips" role="tablist">
        {FILTERS.map(([k, label, fn]) => (
          <button key={k} type="button" role="tab" aria-selected={f === k} className={'apl-chip' + (f === k ? ' on' : '')} onClick={() => { setF(k); setSel(null); }}>
            {label}<span>{rows.filter(fn).length}</span>
          </button>
        ))}
      </div>
      <div className={'apl-split' + (cur ? ' has-sel' : '')}>
        <div className={panel + ' apl-list'}>
          {list.length === 0 && <p className="apl-empty">Nothing here.</p>}
          {list.map((r) => {
            const e = lastEntry(r.line);
            return (
              <button type="button" key={r.key} onClick={() => setSel(r.key)} className={'apl-row' + (r.key === sel ? ' apl-sel' : '')} aria-pressed={r.key === sel}>
                <div className="apl-main">
                  <b>{r.line.partNumber} {r.line.partName}</b>
                  <span>Lot {r.line.lotNumber || '-'} · DO {r.insp.doNumber} · {r.insp.supplier}</span>
                </div>
                <div className="apl-side">
                  {r.alert && <span className={'apl-alert a-' + r.alert.kind}>{r.alert.label}</span>}
                  <span className={'apl-badge s-' + r.stage}>{STAGE_LABEL[r.stage]}</span>
                  <small>{r.returned ? 'Returned' : e ? `${e.name || e.by} · ${fmtDate(String(e.at).slice(0, 10))}` : fmtDate(r.insp.dateReceived)}</small>
                </div>
              </button>
            );
          })}
        </div>
        {cur ? (
          <aside className="apl-det" aria-label="Checksheet preview">
            <div className="apl-det-top">
              <div className="apl-det-nav">
                <button type="button" onClick={() => setSel(list[Math.max(at - 1, 0)].key)} disabled={at <= 0} aria-label="Previous"><ChevronLeft size={18} /></button>
                <span>{at + 1} of {list.length}</span>
                <button type="button" onClick={() => setSel(list[Math.min(at + 1, list.length - 1)].key)} disabled={at >= list.length - 1} aria-label="Next"><ChevronRight size={18} /></button>
              </div>
              <button type="button" className="apl-det-x" onClick={() => setSel(null)} aria-label="Close preview"><X size={18} /></button>
            </div>
            <h3>{cur.line.partNumber} {cur.line.partName}</h3>
            <p className="apl-det-sub">Lot {cur.line.lotNumber || '-'} · DO {cur.insp.doNumber}<br />{cur.insp.supplier}{cur.insp.model ? ' · ' + cur.insp.model : ''}</p>
            <ol className="apl-steps">
              {steps.map((t, i) => <li key={t} className={rank > 0 && i <= rank ? 'done' : i === (rank === 0 ? 0 : rank + 1) ? 'now' : ''}><i>{rank > 0 && i <= rank ? '✓' : i + 1}</i><span>{t}</span></li>)}
            </ol>
            {cur.alert && <div className={'apl-det-alert a-' + cur.alert.kind}><b>{cur.alert.label}</b>{sh.holdQty ? ' · hold qty ' + sh.holdQty : ''}{sh.rejectQty ? ' · reject qty ' + sh.rejectQty : ''}{sh.scarNo ? ' · SCAR ' + sh.scarNo : ''}</div>}
            {cur.returned && <div className="apl-det-alert a-ng"><b>Returned</b> {lastEntry(cur.line).note}</div>}
            <div className="apl-det-h">History</div>
            <ul className="apl-hist">
              {historyOf(cur.line).length === 0 && <li><small>No sign-off yet.</small></li>}
              {historyOf(cur.line).slice().reverse().map((e, i) => <li key={i}><b>{STAGE_LABEL[e.stage] || e.stage}</b><small>{e.name || e.by} · {fmtDate(String(e.at).slice(0, 10))}{e.note ? ' · ' + e.note : ''}</small></li>)}
            </ul>
            <Link to={`/inspections/${cur.insp.id}/sheet/${cur.idx}`} className="apl-open">{openLabel}</Link>
          </aside>
        ) : <aside className="apl-det apl-det-empty"><p>Select a checksheet to preview it here.</p><small>Tip: press J / K to move down and up.</small></aside>}
      </div>
    </div>
  );
}
