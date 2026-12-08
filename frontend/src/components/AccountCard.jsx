/**
 * AccountCard.jsx - "WHO AM I" BOX (top of the Settings page)
 *
 * Shows the logged-in user and role, a Sign out button, change-my-password, and (for admins)
 * a link to the Users page. Uses POST /api/auth/password. Both password boxes have a show / hide eye.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../api/AuthGate';
import { btnGhost, btnPrimary, panel } from './styles';
import PasswordInput from './PasswordInput';

export default function AccountCard() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [oldPassword, setOld] = useState('');
  const [newPassword, setNew] = useState('');
  const [msg, setMsg] = useState(null);

  const change = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/password', { oldPassword, newPassword });
      setMsg({ ok: true, text: 'Password changed.' });
      setOld(''); setNew(''); setOpen(false);
    } catch (err) { setMsg({ ok: false, text: err.message }); }
  };

  return (
    <section className={panel + ' p-4 space-y-3'}>
      <h2 className="font-semibold">Account</h2>
      <p className="text-sm text-mute">Signed in as <b className="text-ink">{user.name || user.username}</b> ({user.username}), role: {user.role}.</p>
      {msg && <div className={'rounded-md px-3 py-2 text-sm font-medium ' + (msg.ok ? 'bg-pass-soft text-pass' : 'bg-reject-soft text-reject')}>{msg.text}</div>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnGhost} onClick={() => setOpen(!open)}>Change password</button>
        {user.role === 'admin' && <Link to="/users" className={btnGhost}>Manage users</Link>}
        <button type="button" className={btnPrimary} onClick={logout}>Sign out</button>
      </div>
      {open && (
        <form onSubmit={change} className="space-y-3">
          <PasswordInput placeholder="Current password" value={oldPassword} onChange={(e) => setOld(e.target.value)} autoComplete="current-password" required />
          <PasswordInput placeholder="New password (min 8)" value={newPassword} onChange={(e) => setNew(e.target.value)} minLength={8} autoComplete="new-password" required />
          <button type="submit" className={btnPrimary}>Save new password</button>
        </form>
      )}
    </section>
  );
}
