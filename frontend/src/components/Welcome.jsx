import { useEffect, useState } from 'react';

/* Welcome animation after signing in, in the spirit of an inspection: a clipboard whose checks tick off
   one by one (sign-in, inspections, sync), then the greeting. Fades out by itself, or on a tap. */
const STEPS = ['Sign-in verified', 'Inspections loaded', 'Records synced'];

export default function Welcome({ user, onDone }) {
  const [out, setOut] = useState(false);
  const [phase, setPhase] = useState('hello');   // hello (clipboard) -> load (spinning ring, same as the QMP portal) -> gone
  useEffect(() => {
    const a = setTimeout(() => setPhase('load'), 2700);
    const b = setTimeout(() => setOut(true), 4300);
    const c = setTimeout(onDone, 4800);
    return () => { clearTimeout(a); clearTimeout(b); clearTimeout(c); };
  }, []);
  const name = user.name || user.username || '';
  const role = { inspector: 'Inspector', executive: 'Executive', manager: 'Manager', admin: 'Administrator' }[user.role] || '';
  return (
    <div className={'wel' + (out ? ' wel-out' : '')} role="status" aria-live="polite" onClick={() => { if (phase === 'hello') { setPhase('load'); } else { setOut(true); setTimeout(onDone, 350); } }}>
      {phase === 'load' ? (
        <div className="wel-load2">
          <div className="wel-spin"><i /><span>IQC</span></div>
          <div className="wel-lt">Loading your dashboard<span className="busy-dots"><b /><b /><b /></span></div>
        </div>
      ) : (<>
      <div className="wel-board">
        <div className="wel-clip" />
        <div className="wel-head">IQC<small>Incoming quality control</small></div>
        <ul className="wel-list">
          {STEPS.map((t, i) => (
            <li key={t} style={{ animationDelay: (0.35 + i * 0.5) + 's' }}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect className="wel-box" x="2.5" y="2.5" width="19" height="19" rx="4" /><path className="wel-tick" style={{ animationDelay: (0.55 + i * 0.5) + 's' }} d="M7 12.5 L10.8 16.3 L17.5 8" /></svg>
              <span>{t}</span>
            </li>
          ))}
        </ul>
        <div className="wel-stamp">PASSED</div>
      </div>
      <div className="wel-hi">Welcome{name ? ', ' + name : ''}</div>
      {role && <div className="wel-role">{role}</div>}
      </>)}
    </div>
  );
}
