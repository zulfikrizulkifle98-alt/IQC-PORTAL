import { Link } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { approvedLines } from '../pages/PrintPack';
import { btnGhost, panel } from './styles';

/** On a receiving's page: appears once at least one checksheet is fully approved. */
export default function PrintPackButton({ insp }) {
  const n = approvedLines(insp).length;
  if (!n) return null;
  const total = (insp.lines || []).filter((l) => l.category !== 'similar' && l.sheet).length;
  return (
    <div className={panel + ' p-3 flex flex-wrap items-center gap-3 no-print'}>
      <Link to={'/print/' + encodeURIComponent(insp.id)} className={btnGhost + ' ra-sm'}><Printer size={15} /> Print all checksheets ({n})</Link>
      <span className="text-sm text-mute">{n === total ? 'All approved. Prints or saves them as one PDF.' : n + ' of ' + total + ' approved so far. Only approved ones are included.'}</span>
    </div>
  );
}
