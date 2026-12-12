/**
 * LogkeeperLink.jsx - SETTINGS PANEL: THE LINK TO GIVE THE LOGKEEPER
 *
 * Shows the secret link (admin / manager). The Logkeeper opens it on a phone or PC, keys in the supplier and DO number,
 * and the receiving appears as Pending in this portal. "Make a new link" stops the old link working (admin only).
 * The server address is typed here because the Logkeeper's device must reach the server (do not use "localhost").
 */
import { useEffect, useState } from 'react';
import { Link2, Copy, RefreshCw, Check } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../api/authContext';
import { btnGhost, panel, inputCls } from './styles';
import { cn } from '../lib/utils';

const ADDR_KEY = 'iqc-logkeeper-addr';
const read = () => { try { return localStorage.getItem(ADDR_KEY); } catch { return null; } };

export default function LogkeeperLink() {
  const { user } = useAuth();
  const [key, setKey] = useState('');
  const [addr, setAddr] = useState(read() || window.location.origin);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { api.get('/logkeeper-link').then((r) => setKey(r.key)).catch((e) => setErr(e.message)); }, []);
  if (user.role !== 'admin' && user.role !== 'manager') return null;

  const link = key ? `${addr.replace(/\/+$/, '')}/#/logkeeper/${key}` : '';
  const local = /localhost|127\.0\.0\.1/.test(addr);
  const saveAddr = (v) => { setAddr(v); try { localStorage.setItem(ADDR_KEY, v); } catch { /* ignore */ } };
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { window.prompt('Copy this link:', link); }
  };
  const renew = async () => {
    if (!window.confirm('Make a new link? The old link will stop working and you must send the new one to the Logkeeper.')) return;
    try { setKey((await api.post('/logkeeper-link/reset')).key); } catch (e) { setErr(e.message); }
  };

  return (
    <section className={cn(panel, 'p-4 space-y-3')}>
      <h2 className="font-semibold flex items-center gap-2"><Link2 size={18} /> Logkeeper link</h2>
      <p className="text-sm text-mute">Send this link to the Logkeeper. They choose the supplier and key in the DO number, and it shows up under Pending for the IQC team. The link opens nothing else. Anyone who has it can add entries, so share it only with the Logkeeper.</p>
      {err && <p className="text-sm text-reject">{err}</p>}
      <label className="text-xs text-mute block">Server address the Logkeeper can reach
        <input className={cn(inputCls, 'mt-1')} value={addr} onChange={(e) => saveAddr(e.target.value)} placeholder="http://192.168.1.10:3001" />
      </label>
      {local && <p className="text-xs text-wait">This address only works on this computer. Type the server's network address (for example http://192.168.1.10:3001) so the Logkeeper's device can open it.</p>}
      <div className="rounded-md border border-line bg-paper p-2 text-sm break-all select-all">{link || '...'}</div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={cn(btnGhost, 'h-10 px-4')} onClick={copy} disabled={!link}>{copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Copied' : 'Copy link'}</button>
        {user.role === 'admin' && <button type="button" className={cn(btnGhost, 'h-10 px-4 text-mute')} onClick={renew}><RefreshCw size={16} /> Make a new link</button>}
      </div>
    </section>
  );
}
