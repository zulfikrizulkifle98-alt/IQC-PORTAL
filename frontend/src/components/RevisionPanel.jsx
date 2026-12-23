/**
 * RevisionPanel.jsx - REVISION HISTORY OF ONE PART'S CHECKSHEET, WITH APPROVAL OF A DRAFT
 * Shows the revision waiting for approval (prepared by ... ), the Approve / Discard buttons (manager or admin, never the preparer
 * except the admin), and the table of approved revisions: Rev no, Rev date, Rev content, Prepared by, Approved by.
 */
import { X, CheckCircle2, Trash2 } from 'lucide-react';
import { useAuth } from '../api/authContext';
import { useStore } from '../store/useStore';
import { realHist, approvedPatch, canApprove, canDiscard } from '../lib/specRev';

const nameOf = (v) => (typeof v === 'string' ? v : v?.name || '');
const Sig = () => null;   // revisions show the name only, never a stamp (also hides stamps saved on older revisions)

export default function RevisionPanel({ partKey, onClose }) {
  const { user } = useAuth();
  const catalog = useStore((s) => s.catalog);
  const updatePart = useStore((s) => s.updatePart);
  let part = null;
  for (const sp of catalog) for (const m of sp.models) for (const p of m.parts) if (sp.supplier === partKey.supplier && m.model === partKey.model && p.partNumber === partKey.partNumber) part = { ...p, supplier: sp.supplier, model: m.model };
  if (!part) return null;
  const d = part.specDraft;
  const hist = realHist(part).slice().sort((a, b) => (parseInt(b.no, 10) || 0) - (parseInt(a.no, 10) || 0));
  const upd = (patch) => updatePart(part.supplier, part.model, part.partNumber, patch);

  return (
    <div className="rev-back" role="dialog" aria-label="Checksheet revisions" onClick={onClose}>
      <div className="rev-box" onClick={(e) => e.stopPropagation()}>
        <div className="rev-head">
          <div><h2>Checksheet revisions</h2><p>{part.partNumber} {part.partName}</p></div>
          <button type="button" aria-label="Close" onClick={onClose}><X size={22} /></button>
        </div>

        {d ? (
          <div className="rev-draft">
            <b>Rev {d.no} is waiting for approval</b>
            <p>{d.content}</p>
            <div className="rev-by"><span>Prepared by <b>{nameOf(d.preparedBy)}</b> · {d.preparedBy?.date}</span><Sig v={d.preparedBy} /></div>
            <p className="rev-note">Lots created now still use the current approved revision. It changes only after approval.</p>
            <div className="rev-actions">
              {canApprove(user, part) && <button type="button" className="rev-ok" onClick={() => upd(approvedPatch(part, user))}><CheckCircle2 size={16} /> Approve Rev {d.no}</button>}
              {canDiscard(user, part) && <button type="button" className="rev-del" onClick={() => { if (confirm('Discard this draft revision?')) upd({ specDraft: undefined }); }}><Trash2 size={16} /> Discard draft</button>}
              {!canApprove(user, part) && <span className="rev-note">{['manager', 'admin'].includes(user.role) ? 'You prepared this revision, so another manager must approve it.' : 'A manager approves this revision.'}</span>}
            </div>
          </div>
        ) : <p className="rev-note">No revision is waiting for approval. Change the checksheet specs in the Catalog to prepare a new one.</p>}

        <h3>Approved revisions</h3>
        <table className="rev-tbl">
          <thead><tr><th>Rev no</th><th>Rev date</th><th>Rev content</th><th>Prepared by</th><th>Approved by</th></tr></thead>
          <tbody>
            {hist.map((r) => (
              <tr key={r.no}><td>{r.no}</td><td>{r.date}</td><td>{r.content}</td>
                <td>{nameOf(r.preparedBy)}<Sig v={r.preparedBy} /></td><td>{nameOf(r.approvedBy)}<Sig v={r.approvedBy} /></td></tr>
            ))}
            {hist.length === 0 && <tr><td colSpan={5} className="rev-note">No approved revision yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
