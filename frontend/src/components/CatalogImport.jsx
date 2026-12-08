/**
 * CatalogImport.jsx - IMPORT SUPPLIERS / MODELS / PARTS FROM AN EXCEL OR CSV FILE (opened from Catalog)
 *
 * Choose a file, check the preview (blue = will be added, grey = already there, red = problem row),
 * press Import. Missing suppliers and models are created automatically. Nothing is saved until you press Import.
 * Parts come in with the starter checksheet for their format; open "Checksheet specs" afterwards to set limits
 * (the Catalog's "Needs setup" filter lists them).
 */
import { useState } from 'react';
import { X, Upload, Download } from 'lucide-react';
import { readFile, planImport } from '../lib/importSheet';
import { FORMATS } from '../data/formats';

const TEMPLATE = 'Supplier,Model,Part Number,Part Name,UOM,Format\nTecnotex Felt,PAD 4,TF-001,Felt pad,PCS,Child part\nDaiwa Fibre,DF-10,FB-100,White fibre,KG,Fibre\nMeisei,MB-200,BK-300,Backing sheet,PCS,Backing material\n';

export default function CatalogImport({ catalog, addSupplier, addModel, addPart, onClose, onDone }) {
  const [plan, setPlan] = useState(null);
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const pick = async (file) => {
    if (!file) return;
    setErr(''); setPlan(null); setName(file.name); setBusy(true);
    try {
      const rows = await readFile(file);
      if (!rows.length) throw new Error('The file is empty.');
      setPlan(planImport(rows, catalog));
    } catch (e) { setErr(e instanceof Error ? e.message : 'Could not read the file.'); }
    setBusy(false);
  };
  const template = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([TEMPLATE], { type: 'text/csv' }));
    a.download = 'catalog-import-template.csv'; a.click(); URL.revokeObjectURL(a.href);
  };
  const run = () => {
    const made = new Set(); let s = 0, m = 0, p = 0;
    plan.items.filter((i) => i.status === 'new').forEach((i) => {
      const sk = i.supplier.toLowerCase();
      if (i.newSupplier && !made.has('s|' + sk)) { addSupplier(i.supplier); made.add('s|' + sk); s++; }
      const mk = `m|${sk}|${i.model.toLowerCase()}`;
      if ((i.newModel || i.newSupplier) && !made.has(mk)) { addModel(i.supplier, i.model); made.add(mk); m++; }
      addPart(i.supplier, i.model, { partNumber: i.partNumber, partName: i.partName, uom: i.uom, aqlUom: i.aqlUom, perAql: undefined, format: i.format, image: undefined });
      p++;
    });
    onDone({ ok: true, text: `Imported ${p} part${p === 1 ? '' : 's'} (${s} new supplier${s === 1 ? '' : 's'}, ${m} new model${m === 1 ? '' : 's'}).${plan.counts.exists + plan.counts.error ? ` Skipped ${plan.counts.exists + plan.counts.error}.` : ''}` });
    onClose();
  };
  const n = plan?.counts.new ?? 0;
  return (
    <div className="fixed inset-0 z-20 bg-ink/80 flex items-center justify-center p-4" onClick={onClose}>
      <div className="ci-box" role="dialog" aria-label="Import catalog" onClick={(e) => e.stopPropagation()}>
        <div className="ci-top"><h2>Import from Excel or CSV</h2><button aria-label="Close" onClick={onClose}><X size={18} /></button></div>
        <p className="ci-hint">Columns: Supplier, Model, Part Number, Part Name, UOM, Format (Child part, Backing material or Fibre). Heading names can be in any order.</p>
        <div className="ci-actions">
          <label className="ci-file"><Upload size={16} />{name || 'Choose .xlsx or .csv file'}
            <input type="file" accept=".xlsx,.csv,.tsv,.txt" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          <button type="button" className="ci-link" onClick={template}><Download size={14} /> Template</button>
        </div>
        {busy && <p className="ci-hint">Reading file...</p>}
        {err && <p className="ci-err">{err}</p>}
        {plan && (
          <>
            <div className="ci-sum">
              <span className="ci-n new">{plan.counts.new} new</span>
              <span className="ci-n exists">{plan.counts.exists} already there</span>
              <span className="ci-n error">{plan.counts.error} problem</span>
              {!plan.usedHeader && <span className="ci-hint">No heading row found: used the order Supplier, Model, Part number, Part name, UOM, Format.</span>}
            </div>
            <div className="ci-scroll">
              <table className="ci-table">
                <thead><tr><th></th><th>Supplier</th><th>Model</th><th>Part number</th><th>Name</th><th>UOM</th><th>Format</th></tr></thead>
                <tbody>
                  {plan.items.slice(0, 300).map((i, k) => (
                    <tr key={k} className={`ci-${i.status}`} title={[i.reason, ...i.notes].filter(Boolean).join('; ')}>
                      <td>{i.status === 'new' ? 'New' : i.status === 'exists' ? 'Skip' : 'Fix'}</td>
                      <td>{i.supplier}{i.newSupplier && <b> +</b>}</td><td>{i.model}{i.newModel && !i.newSupplier && <b> +</b>}</td>
                      <td>{i.partNumber}</td><td>{i.partName}</td><td>{i.uom}</td>
                      <td>{i.status === 'error' ? <em>{i.reason}</em> : FORMATS[i.format].label}{i.status === 'exists' && <em> {i.reason}</em>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {plan.items.length > 300 && <p className="ci-hint">Showing the first 300 of {plan.items.length} rows; all new rows will be imported.</p>}
            </div>
          </>
        )}
        <div className="ci-foot">
          <button type="button" className="ci-cancel" onClick={onClose}>Cancel</button>
          <button type="button" className="ci-go" disabled={!n} onClick={run}>{n ? `Import ${n} part${n === 1 ? '' : 's'}` : 'Import'}</button>
        </div>
      </div>
    </div>
  );
}
