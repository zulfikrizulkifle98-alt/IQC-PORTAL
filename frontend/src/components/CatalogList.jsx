/**
 * CatalogList.jsx - COMPACT TABLE VIEW OF THE CATALOG (Catalog > List)
 * One line per part: part number, name, supplier, model, format, units and a "needs setup" flag.
 * "Specs" opens the same checksheet editor as the card view.
 */
import { Trash2 } from 'lucide-react';
import { FORMATS, DEFAULT_FORMAT } from '../data/formats';
import { setupIssue } from '../lib/importSheet';

export function SetupFlag({ part }) {
  const why = setupIssue(part);
  return why
    ? <span className="cs-flag" title={why === 'Conversion missing' ? 'Receiving unit differs from the AQL unit: set the conversion on the part card' : why === 'Limits empty' ? 'Dimension limits are still 0 to 0: set them in Checksheet specs' : 'Using the starter checkpoints: set this part in Checksheet specs'}>Needs setup</span>
    : <span className="cs-ok">Ready</span>;
}

export default function CatalogList({ parts, onSpecs, onRemove }) {
  return (
    <div className="cs-wrap">
      <table className="cs-table">
        <thead><tr><th>Part number</th><th>Name</th><th>Supplier</th><th>Model</th><th>Format</th><th>Unit</th><th>Setup</th><th></th></tr></thead>
        <tbody>
          {parts.map((p) => (
            <tr key={`${p.supplier}|${p.model}|${p.partNumber}`}>
              <td className="cs-pn">{p.partNumber}</td><td>{p.partName}</td><td>{p.supplier}</td><td>{p.model}</td>
              <td>{FORMATS[p.format || DEFAULT_FORMAT].label}</td><td>{p.uom ?? 'PCS'}</td>
              <td><SetupFlag part={p} /></td>
              <td className="cs-act">
                <button type="button" onClick={() => onSpecs(p)}>{!onRemove ? 'View specs' : p.spec ? 'Specs' : 'Set up'}</button>
                {onRemove && <button type="button" aria-label={`Remove ${p.partNumber}`} onClick={() => onRemove(p)}><Trash2 size={15} /></button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
