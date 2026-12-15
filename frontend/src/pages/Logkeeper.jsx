/**
 * Logkeeper.jsx - PAGE FOR THE LOGKEEPER (opened from the secret link, no login)
 *
 * Address:  <site>/#/logkeeper/<key>     (the key is made on the server; see Settings > Logkeeper link)
 * The Logkeeper chooses the supplier, keys in the DO number and presses Save. The server saves a PENDING receiving,
 * which then appears in the IQC portal (Inspections > Pending) for the IQC team to continue. Nothing else can be opened from here.
 *
 * Made easy for a phone at the gate: the supplier and date stay after Save (one truck, many DOs), the supplier list can be searched,
 * a repeated DO number is warned about before Save, and an entry can be removed or corrected for 10 minutes from the phone that saved it.
 */
import { useEffect, useRef, useState } from 'react';
import { Truck, CheckCircle2, AlertTriangle, X, Search } from 'lucide-react';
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

const MINE_KEY = 'lk-mine', LAST_KEY = 'lk-last-suppliers', PAD_KEY = 'lk-pad';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const UNDO_MS = 10 * 60 * 1000;
const longDate = (iso) => { try { return new Date(iso + 'T00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }); } catch { return ''; } };
const hhmm = (iso) => { try { return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };

export default function Logkeeper({ keyText }) {
  const [info, setInfo] = useState(null);            // { suppliers, recent }
  const [bad, setBad] = useState('');
  const [supplier, setSupplier] = useState('');
  const [query, setQuery] = useState('');
  const [doNumber, setDo] = useState('');
  const [date, setDate] = useState(today());
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);              // { ok, text }
  const [dup, setDup] = useState(false);
  const [mine, setMine] = useState(() => read(MINE_KEY, []));   // entries made on this phone: { id, token, at }
  const [last, setLast] = useState(() => read(LAST_KEY, []));
  const [pad, setPad] = useState(() => read(PAD_KEY, 'abc'));  // keyboard for the DO number: 'num' or 'abc'
  const [asking, setAsking] = useState('');            // id of the entry waiting for "Remove? Yes / No"
  const [, tick] = useState(0);
  const doRef = useRef(null);

  const refresh = () => call('GET', `/logkeeper/${encodeURIComponent(keyText)}`).then(setInfo);
  useEffect(() => { refresh().catch((e) => setBad(e.message)); }, [keyText]);
  useEffect(() => { const t = setInterval(() => { tick((n) => n + 1); }, 30000); return () => clearInterval(t); }, []);
  useEffect(() => { const t = setInterval(() => { refresh().catch(() => {}); }, 20000); return () => clearInterval(t); }, [keyText]);

  // warn before Save when this DO number is already entered for this supplier
  useEffect(() => {
    setDup(false);
    if (!supplier || !doNumber.trim()) return undefined;
    const t = setTimeout(() => {
      call('GET', `/logkeeper/${encodeURIComponent(keyText)}/check?supplier=${encodeURIComponent(supplier)}&doNumber=${encodeURIComponent(doNumber.trim())}`).then((r) => setDup(!!r.dup)).catch(() => {});
    }, 350);
    return () => clearTimeout(t);
  }, [supplier, doNumber, keyText]);

  const choose = (name) => {
    setSupplier(name); setQuery('');
    setTimeout(() => doRef.current && doRef.current.focus(), 50);
  };

  const save = async (e) => {
    e.preventDefault();
    setMsg(null);
    if (!supplier) return setMsg({ ok: false, text: 'Choose the supplier.' });
    if (!doNumber.trim()) return setMsg({ ok: false, text: 'Key in the DO number.' });
    if (dup) return setMsg({ ok: false, text: 'This DO number is already entered for this supplier.' });
    setBusy(true);
    try {
      const r = await call('POST', `/logkeeper/${encodeURIComponent(keyText)}`, { supplier, doNumber, dateReceived: date });
      setInfo((i) => ({ ...i, recent: r.recent }));
      const nm = [{ id: r.id, token: r.undo, at: Date.now() }, ...mine].filter((x) => Date.now() - x.at < UNDO_MS * 3).slice(0, 30);
      setMine(nm); write(MINE_KEY, nm);
      const nl = [supplier, ...last.filter((x) => x !== supplier)].slice(0, 4);
      setLast(nl); write(LAST_KEY, nl);
      setMsg({ ok: true, text: `Saved ${doNumber.trim()} from ${supplier}. Next DO: the supplier and date stay.` });
      setDo('');
      setTimeout(() => doRef.current && doRef.current.focus(), 50);
    } catch (err) { setMsg({ ok: false, text: err.message }); }
    setBusy(false);
  };

  const remove = async (row, thenEdit) => {
    const m = mine.find((x) => x.id === row.id);
    if (!m) return;
    setAsking(''); setMsg(null);
    try {
      const r = await call('POST', `/logkeeper/${encodeURIComponent(keyText)}/${row.id}/remove`, { token: m.token });
      setInfo((i) => ({ ...i, recent: r.recent }));
      const nm = mine.filter((x) => x.id !== row.id); setMine(nm); write(MINE_KEY, nm);
      if (thenEdit) { setSupplier(row.supplier); setDo(row.doNumber); setDate(row.dateReceived); setMsg({ ok: true, text: 'Correct it and press Save.' }); setTimeout(() => doRef.current && doRef.current.focus(), 50); }
      else setMsg({ ok: true, text: `Removed ${row.doNumber}.` });
    } catch (err) { setMsg({ ok: false, text: err.message }); }
  };
  const canTake = (r) => r.status === 'pending' && mine.some((x) => x.id === r.id && Date.now() - x.at < UNDO_MS);

  const matches = info ? info.suppliers.filter((n) => n.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8) : [];
  const quick = info ? last.filter((n) => info.suppliers.includes(n)) : [];
  const togglePad = () => { const n = pad === 'num' ? 'abc' : 'num'; setPad(n); write(PAD_KEY, n); setTimeout(() => doRef.current && doRef.current.focus(), 30); };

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
              <span className="lk-date">{longDate(date)}</span>
            </label>

            <div className="lk-field">Supplier
              {supplier ? (
                <div className="lk-chosen"><b>{supplier}</b><button type="button" onClick={() => setSupplier('')}>Change</button></div>
              ) : (
                <>
                  {quick.length > 0 && !query && (
                    <div className="lk-quick">{quick.map((n) => <button key={n} type="button" onClick={() => choose(n)}>{n}</button>)}</div>
                  )}
                  <div className="lk-search"><Search size={16} />
                    <input className={inputCls} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Type to search supplier" autoComplete="off" />
                    {query && <button type="button" aria-label="Clear" onClick={() => setQuery('')}><X size={16} /></button>}
                  </div>
                  <div className="lk-list" role="listbox" aria-label="Suppliers">
                    {matches.length ? matches.map((n) => <button key={n} type="button" role="option" onClick={() => choose(n)}>{n}</button>) : <div className="lk-none">No supplier matches.</div>}
                  </div>
                </>
              )}
            </div>

            <label className="lk-field">
              <span className="lk-field-row">DO number
                <button type="button" className="lk-pad" onClick={togglePad}>{pad === 'num' ? 'Numbers: switch to ABC' : 'Letters: switch to 123'}</button>
              </span>
              <input ref={doRef} className={cn(inputCls, dup && 'lk-dup')} value={doNumber} onChange={(e) => setDo(e.target.value)} placeholder="Delivery order number"
                maxLength={40} autoComplete="off" inputMode={pad === 'num' ? 'numeric' : 'text'} enterKeyHint="done" />
              {dup && <span className="lk-warn"><AlertTriangle size={14} /> This DO number is already entered for this supplier.</span>}
            </label>
            <button className={cn(btnPrimary, 'w-full')} disabled={busy || dup}>{busy ? 'Saving...' : 'Save'}</button>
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
            {info.recent.map((r) => (
              <div key={r.id || r.doNumber + r.supplier} className="lk-row lk-row2">
                <div className="lk-row-main">
                  <div><b>{r.doNumber}</b><span className="text-mute"> · {r.supplier}</span></div>
                  <div className="lk-row-sub">
                    <span className={cn('lk-st', r.status === 'pending' ? 'lk-st-p' : 'lk-st-d')}>{r.status === 'pending' ? 'Pending' : 'Inspected'}</span>
                    <span className="text-mute">{r.dateReceived}{r.loggedAt ? ' · ' + hhmm(r.loggedAt) : ''}</span>
                  </div>
                  {canTake(r) && (asking === r.id ? (
                    <div className="lk-act">Remove this entry?
                      <button type="button" className="lk-yes" onClick={() => remove(r, false)}>Yes, remove</button>
                      <button type="button" onClick={() => setAsking('')}>No</button>
                    </div>
                  ) : (
                    <div className="lk-act"><button type="button" onClick={() => remove(r, true)}>Edit</button><button type="button" onClick={() => setAsking(r.id)}>Remove</button><span className="text-mute">for 10 min</span></div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
