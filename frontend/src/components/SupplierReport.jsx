/**
 * SupplierReport.jsx - SCAN THE SUPPLIER'S INSPECTION REPORT AND CONFIRM THE READINGS ARE WITHIN THEIR TOLERANCE (one part / lot)
 *
 * Made for a phone:  Take photo (opens the camera) or Upload file  ->  Scan report  ->  one card per item with a gauge showing
 * where each reading sits against the supplier's min..max (green = inside, red = outside)  ->  Save result.
 * No Catalog spec is needed: the report itself carries the spec. Tap an item's pencil to correct its name, min, max or readings.
 * Information only: it does not change the lot's judgement. File reading: routes/reportfiles.js. Maths: lib/reportCheck.js.
 */
import { useEffect, useState } from 'react';
import { Camera, FileUp, ScanSearch, Pencil, Plus, Trash2, FileText, Check, RotateCcw } from 'lucide-react';
import { api } from '../api/client';
import { useStore } from '../store/useStore';
import { parseReport, checkRows, prepareFile, gauge } from '../lib/reportCheck';
import { cn, uid } from '../lib/utils';

const ACCEPT = 'application/pdf,image/jpeg,image/png';

export default function SupplierReport({ insp, line }) {
  const updateLine = useStore((s) => s.updateLine);
  const rep = line.report || null;
  const [busy, setBusy] = useState('');             // '' | 'upload' | 'scan'
  const [err, setErr] = useState('');
  const [rows, setRows] = useState(rep?.rows || []);
  const [text, setText] = useState('');
  const [engine, setEngine] = useState(rep?.engine || '');
  const [note, setNote] = useState('');
  const [scanned, setScanned] = useState(!!rep?.rows?.length);
  const [editing, setEditing] = useState(null);
  const [preview, setPreview] = useState('');       // data URL of the photo, for the picture and the scan animation
  const [big, setBig] = useState(false);
  const [dirty, setDirty] = useState(false);
  const result = checkRows(rows);
  const save = (patch) => updateLine(insp.id, line.partNumber, { report: { ...(line.report || {}), ...patch } });
  const edit = (id, patch) => { setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r))); setDirty(true); };

  // show the picture when the report was uploaded earlier (photos only)
  const fileId = rep?.file?.id, isImg = /^image\//.test(rep?.file?.mime || '');
  useEffect(() => {
    if (!fileId || !isImg || preview) return;
    api.get(`/report-files/${fileId}`).then((f) => setPreview(`data:${f.mime};base64,${f.data}`)).catch(() => {});
  }, [fileId]); // eslint-disable-line

  const upload = async (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    setErr(''); setBusy('upload');
    try {
      const p = await prepareFile(f);
      const file = await api.post('/report-files', p);
      save({ file: { id: file.id, name: file.name, mime: file.mime }, rows: [], verdict: null });
      setRows([]); setText(''); setNote(''); setScanned(false); setDirty(false);
      setPreview(/^image\//.test(p.mime) ? `data:${p.mime};base64,${p.data}` : '');
    } catch (x) { setErr(x.message); }
    setBusy('');
  };
  const scan = async () => {
    setErr(''); setBusy('scan');
    try {
      const r = await api.post(`/report-files/${rep.file.id}/read`);
      setEngine(r.engine); setText(r.text);
      const found = parseReport(r.text);
      setRows(found); setScanned(true); setDirty(true); setEditing(null);
      setNote(r.engine === 'none'
        ? 'This server cannot read reports automatically. Add the items from the report with Add item.'
        : found.length ? '' : 'The scan found no item with a spec and readings. Add the items by hand, or retake a clearer photo.');
    } catch (x) { setErr(x.message); }
    setBusy('');
  };
  const saveResult = () => {
    save({ rows, engine, verdict: result.verdict, out: result.rows.filter((r) => r.ok === false).map((r) => r.name), checkedAt: new Date().toISOString() });
    setDirty(false); setEditing(null);
  };
  const openPdf = async () => {
    const f = await api.get(`/report-files/${rep.file.id}`);
    const bin = atob(f.data), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    window.open(URL.createObjectURL(new Blob([u], { type: f.mime })), '_blank');
  };

  const judged = result.rows.filter((r) => r.ok !== null);
  const good = result.rows.filter((r) => r.ok === true).length;
  const stepNow = !rep?.file ? 1 : !scanned ? 2 : 3;

  return (
    <div className="sr2">
      <div className="sr2-steps">
        {['Photo', 'Scan', 'Check'].map((t, i) => (
          <div key={t} className={cn('sr2-step', stepNow === i + 1 && 'now', stepNow > i + 1 && 'done')}><b>{stepNow > i + 1 ? <Check size={12} /> : i + 1}</b>{t}</div>
        ))}
      </div>
      <div className="sr2-title">Supplier inspection report</div>

      {!rep?.file ? (
        <div className="sr2-pick">
          <label className="sr2-btn main"><Camera size={22} /><span>Take photo</span>
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={upload} disabled={busy === 'upload'} /></label>
          <label className="sr2-btn"><FileUp size={22} /><span>Upload photo or PDF</span>
            <input type="file" accept={ACCEPT} className="hidden" onChange={upload} disabled={busy === 'upload'} /></label>
          {busy === 'upload' && <p className="sr2-hint">Uploading...</p>}
          <p className="sr2-hint">Lay the report flat, in good light, and keep the spec and the readings in the picture.</p>
        </div>
      ) : (
        <div className="sr2-file">
          <button type="button" className={cn('sr2-thumb', busy === 'scan' && 'scanning')} onClick={() => (isImg ? setBig(true) : openPdf())} aria-label="Open the report">
            {preview ? <img src={preview} alt="Supplier report" /> : <span className="sr2-pdf"><FileText size={34} /><small>{rep.file.name}</small></span>}
            {busy === 'scan' && <i className="sr2-line" />}
          </button>
          <div className="sr2-side">
            <div className="sr2-name">{rep.file.name}</div>
            {busy === 'scan' ? <div className="sr2-hint">Scanning the report...</div> : (
              <>
                <button type="button" className="sr2-btn main sm" onClick={scan}><ScanSearch size={18} /> {scanned ? 'Scan again' : 'Scan report'}</button>
                <div className="sr2-retake">
                  <label><Camera size={14} /> Retake<input type="file" accept="image/*" capture="environment" className="hidden" onChange={upload} /></label>
                  <label><RotateCcw size={14} /> Replace<input type="file" accept={ACCEPT} className="hidden" onChange={upload} /></label>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {big && preview && <div className="sr2-big" onClick={() => setBig(false)}><img src={preview} alt="Supplier report" /><span>Tap to close</span></div>}
      {err && <p className="sr2-err">{err}</p>}
      {note && <p className="sr2-note">{note}</p>}

      {scanned && (
        <div className="sr2-res">
          <div className={cn('sr2-banner', result.verdict)}>
            <div className="sr2-bigmark">{result.verdict === 'pass' ? '✓' : result.verdict === 'fail' ? '✕' : '?'}</div>
            <div>
              <div className="sr2-verdict">{result.verdict === 'pass' ? 'Within tolerance' : result.verdict === 'fail' ? 'Out of tolerance' : 'Not enough to decide'}</div>
              <div className="sr2-sub">{judged.length ? `${good} of ${judged.length} item${judged.length > 1 ? 's' : ''} inside the supplier's limits` : 'No item with both a limit and a reading yet'}
                {result.verdict === 'fail' && `. Check: ${result.rows.filter((r) => r.ok === false).map((r) => r.name).join(', ')}`}</div>
            </div>
          </div>

          {result.rows.map((r) => {
            const g = gauge(r), open = editing === r.id;
            return (
              <div key={r.id} className={cn('sr2-card', r.ok === false && 'bad', r.ok === true && 'good')}>
                <div className="sr2-card-h">
                  <span className="sr2-item">{r.name || 'New item'}</span>
                  <span className={cn('sr2-pill', r.ok === false ? 'bad' : r.ok === true ? 'good' : 'none')}>{r.ok === false ? 'Out' : r.ok === true ? 'OK' : 'No limit'}</span>
                  <button type="button" className="sr2-ico" onClick={() => setEditing(open ? null : r.id)} aria-label="Edit item"><Pencil size={15} /></button>
                </div>
                <div className="sr2-limits">{r.min !== '' || r.max !== '' ? `Limit ${r.min !== '' ? r.min : '...'} to ${r.max !== '' ? r.max : '...'} ${r.unit}` : 'No limit found'}</div>
                {g && (
                  <div className="sr2-gauge"><div className="sr2-band" style={{ left: g.from + '%', width: Math.max(g.to - g.from, 1) + '%' }} />
                    {g.dots.map((d, i) => <i key={i} className={cn('sr2-dot', d.bad && 'bad')} style={{ left: d.at + '%' }} title={String(d.v)} />)}</div>
                )}
                <div className="sr2-chips">{(String(r.readings).match(/-?\d+(?:[.,]\d+)?/g) || []).map((v, i) => {
                  const n = Number(v.replace(',', '.')), lo = r.min === '' ? null : Number(r.min), hi = r.max === '' ? null : Number(r.max);
                  const bad = (lo !== null && n < lo) || (hi !== null && n > hi);
                  return <span key={i} className={cn('sr2-chip', bad && 'bad')}>{v}</span>;
                })}{!String(r.readings).trim() && <span className="sr2-hint">No reading found</span>}</div>
                {open && (
                  <div className="sr2-edit">
                    <label>Item<input value={r.name} onChange={(e) => edit(r.id, { name: e.target.value })} /></label>
                    <label>Min<input inputMode="decimal" value={r.min} onChange={(e) => edit(r.id, { min: e.target.value })} /></label>
                    <label>Max<input inputMode="decimal" value={r.max} onChange={(e) => edit(r.id, { max: e.target.value })} /></label>
                    <label className="wide">Readings (space between)<input inputMode="decimal" value={r.readings} onChange={(e) => edit(r.id, { readings: e.target.value })} /></label>
                    <button type="button" className="sr2-del" onClick={() => { setRows((rs) => rs.filter((x) => x.id !== r.id)); setEditing(null); setDirty(true); }}><Trash2 size={14} /> Remove item</button>
                  </div>
                )}
              </div>
            );
          })}
          <button type="button" className="sr2-add" onClick={() => { const id = uid(); setRows((rs) => [...rs, { id, name: '', min: '', max: '', unit: '', readings: '' }]); setEditing(id); setDirty(true); }}><Plus size={16} /> Add item</button>
          <button type="button" className="sr2-btn main save" onClick={saveResult} disabled={!dirty && !!rep?.verdict}>
            {!dirty && rep?.verdict ? <><Check size={18} /> Result saved</> : 'Save result'}
          </button>
          {text && <details className="sr2-text"><summary>Text read from the report</summary><pre>{text}</pre></details>}
        </div>
      )}
    </div>
  );
}
