/**
 * ReceivingActions.jsx - EDIT OR DELETE A RECEIVING (shown on the receiving's pages)
 *
 *   Edit    DO number, date received and (only while no parts are set up yet) the supplier.
 *   Delete  removes the whole receiving with its lots and checksheets; the "Undo" bar offers to bring it back.
 *
 * Who: an inspector while every checksheet is still being keyed in (nothing submitted), and an admin always.
 * The server enforces the same rule, so a submitted or signed receiving can only be deleted by an admin.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Trash2 } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useAuth } from '../api/authContext';
import { stageOf } from '../lib/approval';
import { btnGhost, btnPrimary, panel } from './styles';

export default function ReceivingActions({ insp }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const catalog = useStore((s) => s.catalog);
  const inspections = useStore((s) => s.inspections);
  const setup = useStore((s) => s.setup);
  const remove = useStore((s) => s.removeInspection);
  const [mode, setMode] = useState(null);           // null | 'edit' | 'delete'
  const [doNo, setDoNo] = useState(insp.doNumber);
  const [date, setDate] = useState(insp.dateReceived);
  const [supplier, setSupplier] = useState(insp.supplier);
  const [err, setErr] = useState('');

  const started = insp.lines.some((l) => stageOf(l) !== 'draft');
  const allowed = user && (user.role === 'admin' || (user.role === 'inspector' && !started));
  if (!allowed) return null;
  const supplierEditable = insp.lines.length === 0;

  const open = (m) => { setMode(m); setErr(''); setDoNo(insp.doNumber); setDate(insp.dateReceived); setSupplier(insp.supplier); };
  const save = (e) => {
    e.preventDefault();
    const d = doNo.trim();
    if (!d) return setErr('DO number cannot be empty.');
    if (inspections.some((i) => i.id !== insp.id && i.supplier === supplier && i.doNumber.trim().toLowerCase() === d.toLowerCase())) {
      return setErr(`${supplier} already has a receiving with DO ${d}.`);
    }
    setup(insp.id, { doNumber: d, dateReceived: date, ...(supplierEditable ? { supplier } : {}) });
    setMode(null);
  };
  const del = () => { remove(insp.id); nav('/inspections'); };

  return (
    <div className={panel + ' p-3 space-y-3'}>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btnGhost + ' ra-sm'} onClick={() => (mode === 'edit' ? setMode(null) : open('edit'))}><Pencil size={15} /> Edit DO / date</button>
        <button type="button" className={btnGhost + ' ra-sm ra-danger'} onClick={() => (mode === 'delete' ? setMode(null) : open('delete'))}><Trash2 size={15} /> Delete receiving</button>
      </div>
      {mode === 'edit' && (
        <div className="ra-grid" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); save(e); } }}>
          <label className="block text-sm font-semibold">DO number
            <input className="mt-1 w-full h-11 px-3 rounded-md border border-line bg-white text-[15px] font-normal" value={doNo} onChange={(e) => setDoNo(e.target.value)} autoFocus />
          </label>
          <label className="block text-sm font-semibold">Date received
            <input type="date" className="mt-1 w-full h-11 px-3 rounded-md border border-line bg-white text-[15px] font-normal" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          {supplierEditable && (
            <label className="block text-sm font-semibold ra-span">Supplier
              <select className="mt-1 w-full h-11 px-3 rounded-md border border-line bg-white text-[15px] font-normal" value={supplier} onChange={(e) => setSupplier(e.target.value)}>
                {catalog.map((s) => <option key={s.supplier} value={s.supplier}>{s.supplier}</option>)}
              </select>
            </label>
          )}
          {!supplierEditable && <p className="text-xs text-mute ra-span">The supplier cannot change once parts are set up. Delete the receiving and make a new one if the supplier is wrong.</p>}
          {err && <p className="text-sm font-semibold text-reject ra-span">{err}</p>}
          <div className="flex gap-2 ra-span">
            <button type="button" onClick={save} className={btnPrimary + ' ra-md'}>Save changes</button>
            <button type="button" className={btnGhost + ' ra-md'} onClick={() => setMode(null)}>Cancel</button>
          </div>
        </div>
      )}
      {mode === 'delete' && (
        <div className="ra-warn">
          <p className="ra-title">Delete DO {insp.doNumber} ({insp.supplier})?</p>
          <p className="text-sm text-ink">
            {insp.lines.length ? `This also removes its ${insp.lines.length} lot${insp.lines.length === 1 ? '' : 's'} and checksheets` : 'It has no lots yet'}
            {started ? ', including checksheets that were already submitted or signed (admin only)' : ''}. You can press Undo straight after.
          </p>
          <div className="flex gap-2">
            <button type="button" className={btnPrimary + ' ra-md ra-solid'} onClick={del}>Yes, delete</button>
            <button type="button" className={btnGhost + ' ra-md'} onClick={() => setMode(null)}>Keep it</button>
          </div>
        </div>
      )}
    </div>
  );
}
