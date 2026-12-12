/**
 * Logkeeper.jsx - PAGE FOR THE LOGKEEPER (opened from the secret link, no login)
 *
 * Address:  <site>/#/logkeeper/<key>     (the key is made on the server; see Settings > Logkeeper link)
 * The Logkeeper chooses the supplier, keys in the DO number and presses Save. The server saves a PENDING receiving,
 * which then appears in the IQC portal (Inspections > Pending) for the IQC team to continue. Nothing else can be opened from here.
 */
import { useEffect, useState } from 'react';
import { Truck, CheckCircle2, AlertTriangle } from 'lucide-react';
import { today, cn } from '../lib/utils';
import { inputCls, btnPrimary, panel } from '../components/styles';

const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

async function call(method, path, body) {
  let res;
  try {
    res = await fetch(BASE + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  } catch { throw new Error('Cannot reach the server. Check the network and try again.'); }
  let data = null;
  try { data = await res.json(); } catch { /* empty */ }
  if (!res.ok) { const e = new Error(data?.error || 'Something went wrong.'); e.status = res.status; throw e; }
  return data;
}

export default function Logkeeper({ keyText }) {
  const [info, setInfo] = useState(null);            // { suppliers, recent }
  const [bad, setBad] = useState('');
  const [supplier, setSupplier] = useState('');
  const [doNumber, setDo] = useState('');
  const [date, setDate] = useState(today());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);              // { ok, text }

  useEffect(() => {
    call('GET', `/logkeeper/${encodeURIComponent(keyText)}`).then(setInfo).catch((e) => setBad(e.message));
  }, [keyText]);

  const save = async (e) => {
    e.preventDefault();
    setMsg(null);
    if (!supplier) return setMsg({ ok: false, text: 'Choose the supplier.' });
    if (!doNumber.trim()) return setMsg({ ok: false, text: 'Key in the DO number.' });
    setBusy(true);
    try {
      const r = await call('POST', `/logkeeper/${encodeURIComponent(keyText)}`, { supplier, doNumber, dateReceived: date });
      setInfo((i) => ({ ...i, recent: r.recent }));
      setMsg({ ok: true, text: `Saved: ${doNumber.trim()} from ${supplier}. The IQC team can see it now.` });
      setDo('');
    } catch (err) { setMsg({ ok: false, text: err.message }); }
    setBusy(false);
  };

  return (
    <div className="lk-wrap">
      <div className="lk-card">
        <div className="lk-head">
          <div className="lk-ico"><Truck size={22} /></div>
          <div>
            <div className="lk-title">Sugihara Grand Industries Sdn. Bhd.</div>
            <div className="lk-sub">Incoming goods log</div>
          </div>
        </div>

        {bad ? (
          <div className="lk-msg lk-bad"><AlertTriangle size={18} /> {bad}</div>
        ) : !info ? (
          <p className="text-sm text-mute">Loading...</p>
        ) : (
          <form onSubmit={save} className="space-y-3">
            <h1 className="lk-h">New delivery</h1>
            <label className="lk-field">Date received
              <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} required />
            </label>
            <label className="lk-field">Supplier
              <select className={inputCls} value={supplier} onChange={(e) => setSupplier(e.target.value)} required>
                <option value="">Choose supplier</option>
                {info.suppliers.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label className="lk-field">DO number
              <input className={inputCls} value={doNumber} onChange={(e) => setDo(e.target.value)} placeholder="Delivery order number" maxLength={40} autoComplete="off" />
            </label>
            <button className={cn(btnPrimary, 'w-full')} disabled={busy}>{busy ? 'Saving...' : 'Save'}</button>
            {msg && (
              <div className={cn('lk-msg', msg.ok ? 'lk-ok' : 'lk-bad')} role="status">
                {msg.ok ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />} {msg.text}
              </div>
            )}
            {info.suppliers.length === 0 && <p className="text-sm text-mute">No supplier is set up yet. Ask the IQC team to add suppliers in the Catalog.</p>}
          </form>
        )}

        {info && info.recent.length > 0 && (
          <div className={cn(panel, 'lk-recent')}>
            <div className="lk-recent-h">Recently entered</div>
            {info.recent.map((r, i) => (
              <div key={i} className="lk-row">
                <div><b>{r.doNumber}</b><span className="text-mute"> · {r.supplier}</span></div>
                <div className="text-xs text-mute">{r.dateReceived}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
