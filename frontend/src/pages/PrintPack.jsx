/**
 * PrintPack.jsx - ALL APPROVED CHECKSHEETS IN ONE GO (/print/:ids)
 *
 * :ids is one or more receiving ids joined by commas. Every checksheet that is fully approved
 * (manager stamp on it) is laid out on its own A4 page, in order. One click on "Print / Save as PDF"
 * prints them all, or saves them as one PDF file from the print window ("Save as PDF").
 */
import React, { useLayoutEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Printer, ArrowLeft } from 'lucide-react';
import { useStore } from '../store/useStore';
import { stageOf } from '../lib/approval';
import { DEFAULT_FORMAT, FORMATS, layoutOf } from '../data/formats';
import * as checksheet_1 from '../lib/checksheet';
import * as utils_1 from '../lib/utils';
import ChecksheetForm from '../components/ChecksheetForm';
import { btnPrimary } from '../components/styles';

export const approvedLines = (insp) => (insp.lines || []).map((line, idx) => ({ line, idx })).filter(({ line }) => line.category !== 'similar' && line.sheet && stageOf(line) === 'approved');

// on screen: scale the form to the width of the box, so there is no blank white space around it (printing is scaled by lib/printFit.js)
export function FitSheet({ land, children }) {
  const box = useRef(null);
  const [z, setZ] = useState(0.5);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const fw = land ? 1500 : 1100;
    const set = () => setZ(Math.max(0.2, Math.min(1, el.clientWidth / fw)));
    set();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(set) : null;
    if (ro) ro.observe(el);
    return () => { if (ro) ro.disconnect(); };
  }, [land]);
  return <div ref={box} className="pp-fit"><div className={'sheet-wrap' + (land ? ' land' : '')} style={{ zoom: z }}>{children}</div></div>;
}

export default function PrintPack() {
  const { ids = '' } = useParams();
  const nav = useNavigate();
  const inspections = useStore((s) => s.inspections);
  const catalog = useStore((s) => s.catalog);
  const wanted = ids.split(',').map((x) => decodeURIComponent(x).trim()).filter(Boolean);
  const rows = [];
  const byId = new Map();   // "id" = every approved sheet of that receiving, "id~2" = only line 2
  wanted.forEach((tok) => { const [id, n] = tok.split('~'); if (!byId.has(id)) byId.set(id, new Set()); if (n === undefined) byId.get(id).add('all'); else byId.get(id).add(Number(n)); });
  [...byId.keys()].forEach((id) => {
    const only = byId.get(id);
    const insp = inspections.find((i) => i.id === id);
    if (!insp) return;
    const parts = catalog.find((s) => s.supplier === insp.supplier)?.models.find((m) => m.model === insp.model)?.parts ?? [];
    approvedLines(insp).filter(({ idx }) => only.has('all') || only.has(idx)).forEach(({ line, idx }) => {
      const part = parts.find((p) => p.partNumber === line.partNumber);
      const base = line.spec ?? part?.spec ?? checksheet_1.DEFAULT_SPEC;
      const spec = FORMATS[base.format] ? base : { ...base, format: part?.format && FORMATS[part.format] ? part.format : DEFAULT_FORMAT };
      rows.push({ key: insp.id + '-' + idx, insp, line, spec, part, lotQty: utils_1.aqlLotSize(line).value });
    });
  });
  const lots = new Set(rows.map((r) => r.insp.id)).size;
  return (
    <div className="pp">
      <div className="no-print pp-bar">
        <button type="button" onClick={() => nav(-1)} className="text-sm font-medium text-brand inline-flex items-center gap-1"><ArrowLeft size={15} /> Back</button>
        <div className="pp-info"><b>{rows.length}</b> approved checksheet{rows.length === 1 ? '' : 's'} from <b>{lots}</b> receiving{lots === 1 ? '' : 's'}, one per page.</div>
        <button type="button" className={btnPrimary} disabled={!rows.length} onClick={() => window.print()}><Printer size={18} /> Print / Save as PDF</button>
      </div>
      <p className="no-print pp-hint">In the print window choose your printer, or "Save as PDF" to get one file with every checksheet. Only fully approved checksheets are included.</p>
      {!rows.length && <p className="no-print text-mute">No approved checksheets here yet.</p>}
      {rows.map((r) => (
        <div key={r.key} className={'pp-page ' + (layoutOf(r.spec).orientation === 'landscape' ? 'pp-land' : 'pp-port')}>
          <div className="no-print pp-cap">{r.insp.supplier} · DO {r.insp.doNumber} · {r.line.partNumber} {r.line.partName} · lot {r.line.lotNumber}</div>
          <FitSheet land={layoutOf(r.spec).orientation === 'landscape'}>
            <ChecksheetForm info={{ supplier: r.insp.supplier, partName: r.line.partName, partNumber: r.line.partNumber, doNumber: r.insp.doNumber, lotNumber: r.line.lotNumber, dateReceived: r.insp.dateReceived, lotQty: r.lotQty, image: r.part?.image }} spec={r.spec} sheet={r.line.sheet} />
          </FitSheet>
        </div>
      ))}
    </div>
  );
}
