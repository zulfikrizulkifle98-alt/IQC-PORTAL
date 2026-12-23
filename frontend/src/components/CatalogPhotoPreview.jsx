import { X } from 'lucide-react';
import { useStore } from '../store/useStore';
import { DEFAULT_FORMAT, FORMATS } from '../data/formats';
import * as checksheet_1 from '../lib/checksheet';
import ChecksheetForm from './ChecksheetForm';
import { FitSheet } from '../pages/PrintPack';
import { layoutOf } from '../data/formats';

/** "How the photo looks in the checksheet": the real form for this part, empty, with the Catalog photo placed in it. */
export default function CatalogPhotoPreview({ at, onClose }) {
  const catalog = useStore((s) => s.catalog);
  const part = catalog.find((s) => s.supplier === at.supplier)?.models.find((m) => m.model === at.model)?.parts.find((p) => p.partNumber === at.partNumber);
  if (!part) return null;
  const base = part.spec ?? checksheet_1.DEFAULT_SPEC;
  const spec = FORMATS[base.format] ? base : { ...base, format: part.format && FORMATS[part.format] ? part.format : DEFAULT_FORMAT };
  const lay = layoutOf(spec);
  const land = lay.orientation === 'landscape';
  const noBox = lay.sketch === 'none';
  return (
    <div className="fixed inset-0 z-30 bg-ink/60 flex items-start justify-center overflow-y-auto p-3 md:p-8" role="dialog" aria-label="Photo in checksheet" onClick={onClose}>
      <div className="cpv-box" onClick={(e) => e.stopPropagation()}>
        <div className="cpv-head">
          <div><b>How the photo looks in the checksheet</b><div className="text-sm text-mute">{part.partNumber} {part.partName}. {noBox ? 'This form type has no Sketch / Illustration box, so the photo is not printed on it. It is still used on the Catalog and the receiving pages.' : 'The picture is shown whole and centred in the Sketch / Illustration box.'}</div></div>
          <button type="button" aria-label="Close" onClick={onClose}><X size={20} /></button>
        </div>
        <FitSheet land={land}>
          <ChecksheetForm info={{ supplier: at.supplier, partName: part.partName, partNumber: part.partNumber, doNumber: '', lotNumber: '', dateReceived: '', lotQty: 0, image: part.image }} spec={spec} sheet={checksheet_1.EMPTY_SHEET} />
        </FitSheet>
        <div className="cpv-foot"><button type="button" className="cpv-close" onClick={onClose}>Close</button></div>
      </div>
    </div>
  );
}
