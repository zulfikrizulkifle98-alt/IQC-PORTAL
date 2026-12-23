import { useEffect, useState } from 'react';

/* Thin animated bar at the very top while the portal is saving or waiting for the server,
   plus a small "Saving..." chip. It shows after a short delay so quick actions do not flicker. */
export default function BusyBar() {
  const [n, setN] = useState(0);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const f = (e) => setN(e.detail || 0);
    window.addEventListener('iqc-busy', f);
    return () => window.removeEventListener('iqc-busy', f);
  }, []);
  useEffect(() => {
    if (n > 0) { const t = setTimeout(() => setShow(true), 150); return () => clearTimeout(t); }
    const t = setTimeout(() => setShow(false), 350); // keep it a moment so it never blinks
    return () => clearTimeout(t);
  }, [n]);
  if (!show) return null;
  return (
    <div className="busy-wrap no-print" role="status" aria-live="polite">
      <div className="busy-bar"><i /></div>
      <div className="busy-chip"><span className="busy-dots"><b /><b /><b /></span>{n > 0 ? 'Saving...' : 'Done'}</div>
    </div>
  );
}
