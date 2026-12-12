/**
 * Users.jsx - USER MANAGEMENT (/users, administrators only)
 *
 * Add people, choose their role (admin / inspector / viewer), switch accounts on or off, reset passwords
 * and delete users (click Delete, then click again to confirm; you cannot delete yourself).
 * Talks to GET/POST /api/users, PATCH and DELETE /api/users/:id.
 */
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../api/AuthGate';
import { Field, PageTitle } from '../components/ui';
import { btnGhost, btnPrimary, inputCls, panel } from '../components/styles';
import PasswordInput from '../components/PasswordInput';
import '../styles/widgets.css';

const ROLE_HELP = 'Inspector keys in checksheets. Executive verifies them. Manager approves them. Admin: everything and users. Viewer: read only.';

export default function Users() {
  const { user, setUser } = useAuth();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ username: '', name: '', password: '', role: 'inspector' });
  const [confirmId, setConfirmId] = useState(null);   // user whose Delete button is waiting for a second click

  const load = useCallback(async () => {
    try { setUsers(await api.get('/users')); } catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { if (user.role === 'admin') load(); }, [load, user.role]);
  useEffect(() => {                                   // the "click again" state cancels itself after 5 seconds
    if (confirmId === null) return undefined;
    const t = setTimeout(() => setConfirmId(null), 5000);
    return () => clearTimeout(t);
  }, [confirmId]);

  if (user.role !== 'admin') return <p className="text-mute">Only administrators can manage users.</p>;

  const patch = async (id, body) => {
    setError('');
    try { await api.patch('/users/' + id, body); await load(); } catch (e) { setError(e.message); await load(); }
  };
  const add = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/users', form);
      setForm({ username: '', name: '', password: '', role: 'inspector' });
      await load();
    } catch (err) { setError(err.message); }
  };
  const resetPassword = (u) => {
    const p = window.prompt(`New password for ${u.username} (at least 8 characters):`);
    if (p) patch(u.id, { password: p });
  };
  const remove = async (u) => {
    setError('');
    try { await api.del('/users/' + u.id); } catch (e) { setError(e.message); }
    setConfirmId(null);
    await load();
  };
  // stamp: shrink the picture (keeps a see-through background) and save it on the user
  const shrink = (file) => new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const max = 360, k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      let out = c.toDataURL('image/png');
      if (out.length > 500 * 1024) out = c.toDataURL('image/jpeg', 0.8);
      resolve(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This file is not a readable image.')); };
    img.src = url;
  });
  const setStamp = async (u, file) => {
    if (!file) return;
    setError('');
    try {
      const stamp = await shrink(file);
      await api.patch('/users/' + u.id, { stamp });
      if (u.id === user.id) setUser({ ...user, stamp });
      await load();
    } catch (e) { setError(e.message); }
  };
  const removeStamp = async (u) => {
    await patch(u.id, { stamp: '' });
    if (u.id === user.id) setUser({ ...user, stamp: '' });
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const th = 'px-4 py-2.5 font-medium whitespace-nowrap';
  const td = 'px-4 py-3 whitespace-nowrap';

  return (
    <div className="space-y-6">
      <PageTitle title="Users" sub={ROLE_HELP} />
      {error && <div className="rounded-md bg-reject-soft text-reject px-4 py-3 text-sm font-medium">{error}</div>}

      <form onSubmit={add} className={panel + ' p-4 space-y-4'}>
        <h2 className="font-semibold">Add a user</h2>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Username"><input className={inputCls} value={form.username} onChange={set('username')} required /></Field>
          <Field label="Full name"><input className={inputCls} value={form.name} onChange={set('name')} /></Field>
          <Field label="Password (min 8)"><PasswordInput value={form.password} onChange={set('password')} minLength={8} autoComplete="new-password" required /></Field>
          <Field label="Role">
            <select className={inputCls} value={form.role} onChange={set('role')}>
              <option value="inspector">Inspector (keys in)</option><option value="executive">Executive (verifies)</option><option value="manager">Manager (approves)</option><option value="viewer">Viewer (read only)</option><option value="admin">Admin</option>
            </select>
          </Field>
        </div>
        <button type="submit" className={btnPrimary}>Add user</button>
      </form>

      <div className={panel + ' overflow-x-auto'}>
        <table className="w-full text-sm">
          <thead className="bg-paper text-left text-mute"><tr>{['Username', 'Name', 'Role', 'Stamp', 'Active', ''].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {(users || []).map((u) => (
              <tr key={u.id}>
                <td className={td + ' font-medium'}>{u.username}{u.id === user.id && <span className="usr-you">(you)</span>}</td>
                <td className={td}>{u.name}</td>
                <td className={td}>
                  <select className="h-8 rounded border border-line bg-white px-1.5 text-sm" value={u.role} onChange={(e) => patch(u.id, { role: e.target.value })}>
                    <option value="admin">Admin</option><option value="manager">Manager</option><option value="executive">Executive</option><option value="inspector">Inspector</option><option value="viewer">Viewer</option>
                  </select>
                </td>
                <td className={td}>
                  <div className="usr-stamp">
                    {u.stamp ? <img src={u.stamp} alt={'Stamp of ' + u.username} /> : <span className="text-mute text-xs">No stamp</span>}
                    <label className={btnGhost + ' h-8 px-3 text-sm inline-flex items-center'}>{u.stamp ? 'Change' : 'Upload stamp'}
                      <input type="file" accept="image/*" hidden onChange={(e) => { setStamp(u, e.target.files[0]); e.target.value = ''; }} />
                    </label>
                    {u.stamp && <button type="button" className="usr-del" onClick={() => removeStamp(u)}>Remove</button>}
                  </div>
                </td>
                <td className={td}><input type="checkbox" className="w-5 h-5 accent-brand" checked={u.active} onChange={(e) => patch(u.id, { active: e.target.checked })} /></td>
                <td className={td}>
                  <div className="usr-actions">
                    <button type="button" className={btnGhost + ' h-8 px-3 text-sm'} onClick={() => resetPassword(u)}>Reset password</button>
                    {confirmId === u.id ? (
                      <>
                        <button type="button" className="usr-del sure" onClick={() => remove(u)}>Click again to delete</button>
                        <button type="button" className={btnGhost + ' h-8 px-3 text-sm'} onClick={() => setConfirmId(null)}>Cancel</button>
                      </>
                    ) : (
                      <button type="button" className="usr-del" disabled={u.id === user.id} title={u.id === user.id ? 'You cannot delete your own account' : 'Delete this user'} onClick={() => setConfirmId(u.id)}>Delete</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users === null && <p className="p-4 text-mute">Loading...</p>}
      </div>
    </div>
  );
}
