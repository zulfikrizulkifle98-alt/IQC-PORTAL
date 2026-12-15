import { useState } from 'react';
import { useAuth } from '../api/authContext';
import { api } from '../api/client';
import { shrinkStamp } from '../lib/stamp';

// The sign-off card used by every step (inspector, executive, manager):
// name = full name from Users, date = given by the caller, stamp = the person's own stamp (choose / change it here).
export default function StampPicker({ title, role, date }) {
  const { user, setUser } = useAuth();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    setErr(''); setBusy(true);
    try {
      const stamp = await shrinkStamp(file);
      const r = await api.put('/auth/stamp', { stamp });
      setUser({ ...user, stamp: r.stamp });
    } catch (x) { setErr(x.message || 'Could not save the stamp.'); }
    setBusy(false);
  };
  return (
    <div className="cby stp">
      <div className="cby-h">{title}</div>
      <div className="cby-body">
        <div className="cby-info">
          <div className="cby-name">{user.name || user.username}</div>
          <div className="cby-sub">{role}</div>
          <div className="cby-sub">Date: <b>{date}</b></div>
        </div>
        {user.stamp
          ? <img className="cby-stamp" src={user.stamp} alt="Your stamp" />
          : <div className="cby-nostamp">Choose your stamp before you continue.</div>}
      </div>
      <label className="stp-btn">{busy ? 'Saving...' : user.stamp ? 'Change my stamp' : 'Choose my stamp'}
        <input type="file" accept="image/*" hidden disabled={busy} onChange={pick} />
      </label>
      {err && <p className="stp-err" role="alert">{err}</p>}
    </div>
  );
}
