/**
 * Collapse.jsx - EXPAND / COLLAPSE FOR LONG LISTS OF PARTS
 *
 * When one DO has many parts, every part card is tall. These pieces let you fold a card down to one line:
 *   useCollapse()      remembers which cards are folded (all open to start with)
 *   PartHeader         the clickable top line of a card: photo, part, small tags and the chevron button
 *   CollapseToolbar    "Expand all" / "Collapse all" above the list (only shown when there are 2 or more cards)
 * Used by pages/InspectionSetup.jsx (step 1) and pages/InspectionResult.jsx (step 2). Styles: styles/widgets.css (cl-*).
 */
import { useState } from 'react';
import { ChevronDown, ChevronRight, ChevronUp } from 'lucide-react';

export function useCollapse() {
  const [closed, setClosed] = useState(() => new Set());
  return {
    isClosed: (key) => closed.has(key),
    toggle: (key) => setClosed((s) => { const n = new Set(s); if (n.has(key)) n.delete(key); else n.add(key); return n; }),
    expandAll: () => setClosed(new Set()),
    collapseAll: (keys) => setClosed(new Set(keys)),
    closedCount: (keys) => keys.filter((k) => closed.has(k)).length,
  };
}

export function PartHeader({ image, title, name, sub, tags, open, onToggle, size = 'w-12 h-12' }) {
  // a click anywhere on the line folds the card, except on the buttons / links inside it
  const click = (e) => { if (!e.target.closest('button,a,input,select,label')) onToggle(); };
  return (
    <div className="cl-head" onClick={click}>
      {image && <img src={image} alt="" className={`${size} rounded-md object-cover shrink-0`} />}
      <div className="min-w-0 flex-1">
        <div className="font-semibold">{title} <span className="font-normal text-mute">{name}</span></div>
        {sub ? <div className="text-sm text-mute">{sub}</div> : null}
      </div>
      {tags ? <div className="cl-tags">{tags}</div> : null}
      <button type="button" className="cl-btn" aria-expanded={open} aria-label={open ? 'Collapse this part' : 'Expand this part'}
        onClick={(e) => { e.stopPropagation(); onToggle(); }}>
        {open ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
      </button>
    </div>
  );
}

export function CollapseToolbar({ keys, c }) {
  if (keys.length < 2) return null;
  const n = c.closedCount(keys);
  return (
    <div className="cl-bar">
      <span className="text-sm text-mute">{keys.length} parts{n > 0 ? `, ${n} collapsed` : ''}</span>
      <span className="cl-bar-btns">
        <button type="button" className="cl-tool" onClick={c.expandAll} disabled={n === 0}><ChevronDown size={16} /> Expand all</button>
        <button type="button" className="cl-tool" onClick={() => c.collapseAll(keys)} disabled={n === keys.length}><ChevronUp size={16} /> Collapse all</button>
      </span>
    </div>
  );
}
