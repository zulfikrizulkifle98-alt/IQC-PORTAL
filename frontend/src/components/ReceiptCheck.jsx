/**
 * ReceiptCheck.jsx - STEP 0: WAS THE GOODS RECEIVED?
 *
 * Shown when IQC starts checking a receiving. IQC chooses "Received" or "Not received" (with a reason).
 * Stored on the receiving as insp.receipt = { received, reason, by, at }. The checking steps unlock when it is Received.
 */
import { useState } from 'react';
import { PackageCheck, PackageX } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useAuth } from '../api/authContext';
import { btnGhost, panel, inputCls } from './styles';
import { cn } from '../lib/utils';

export default function ReceiptCheck({ insp }) {
  const { user } = useAuth();
  const setup = useStore((s) => s.setup);
  const r = insp.receipt;
  const [reason, setReason] = useState(r?.reason || '');
  const [asking, setAsking] = useState(false);
  const canEdit = user && ['admin', 'manager', 'inspector'].includes(user.role);
  const save = (received) => {
    setup(insp.id, { receipt: { received, reason: received ? '' : reason.trim(), by: user.name || user.username, at: new Date().toISOString() } });
    setAsking(false);
  };

  return (
    <div className={cn(panel, 'p-4 space-y-3')}>
      <div className="font-semibold">Goods received?</div>
      {r?.received === true && <p className="rc-ok"><PackageCheck size={18} /> Received. Continue below.</p>}
      {r?.received === false && <p className="rc-no"><PackageX size={18} /> Not received{r.reason ? `: ${r.reason}` : ''}</p>}
      {canEdit && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={cn(btnGhost, 'h-10 px-4', r?.received === true && 'rc-picked')} onClick={() => save(true)}><PackageCheck size={16} /> Received</button>
          <button type="button" className={cn(btnGhost, 'h-10 px-4', r?.received === false && 'rc-picked-no')} onClick={() => setAsking(true)}><PackageX size={16} /> Not received</button>
        </div>
      )}
      {asking && (
        <div className="space-y-2">
          <input className={inputCls} placeholder="Reason (for example: goods not delivered yet)" value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
          <button type="button" className={cn(btnGhost, 'h-10 px-4')} onClick={() => save(false)}>Save as not received</button>
        </div>
      )}
    </div>
  );
}
