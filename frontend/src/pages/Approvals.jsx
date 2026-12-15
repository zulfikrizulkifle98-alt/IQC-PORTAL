/**
 * Approvals.jsx - SIGN-OFF LIST (/approvals)
 *
 * Every checksheet that is somewhere in the inspector -> executive -> manager chain.
 * "Needs my action" is the default view: executives see sheets waiting for verification, managers see
 * sheets waiting for approval (and verification), inspectors see sheets returned to them.
 * Click a row to open the checksheet.
 */
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { useAuth } from '../api/authContext';
import { PageTitle } from '../components/ui';
import { panel } from '../components/styles';
import { ROLE_LABEL, STAGE_LABEL, lastEntry, sheetRows, waitingFor } from '../lib/approval';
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

  return (
    <div className="space-y-4">
      <PageTitle title="Approvals" sub={`Signed in as ${ROLE_LABEL[user.role]}. Inspector keys in, executive verifies, manager approves.`} />
      <div className="apl-chips" role="tablist">
        {FILTERS.map(([k, label, fn]) => (
          <button key={k} type="button" role="tab" aria-selected={f === k} className={'apl-chip' + (f === k ? ' on' : '')} onClick={() => setF(k)}>
            {label}<span>{rows.filter(fn).length}</span>
          </button>
        ))}
      </div>
      <div className={panel + ' apl-list'}>
        {list.length === 0 && <p className="apl-empty">Nothing here.</p>}
        {list.map((r) => {
          const e = lastEntry(r.line);
          return (
            <Link key={r.key} to={`/inspections/${r.insp.id}/sheet/${r.idx}`} className="apl-row">
              <div className="apl-main">
                <b>{r.line.partNumber} {r.line.partName}</b>
                <span>Lot {r.line.lotNumber || '-'} · DO {r.insp.doNumber} · {r.insp.supplier}</span>
              </div>
              <div className="apl-side">
                {r.alert && <span className={'apl-alert a-' + r.alert.kind}>{r.alert.label}</span>}
                <span className={'apl-badge s-' + r.stage}>{STAGE_LABEL[r.stage]}</span>
                <small>{r.returned ? 'Returned' : e ? `${e.name || e.by} · ${fmtDate(String(e.at).slice(0, 10))}` : fmtDate(r.insp.dateReceived)}</small>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
