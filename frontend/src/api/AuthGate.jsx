/**
 * AuthGate.jsx - "MUST LOG IN FIRST"
 *
 * Wraps the whole app (see main.jsx). Without a valid login it shows the Login screen instead of the app.
 * After login it downloads the shared data and starts the background sync (see sync.js).
 * Also provides useAuth() -> { user, logout } to any screen, and shows a small badge when saving fails or the
 * connection is lost (normal sync status is shown in the sidebar). Shows "session expired" on the login screen.
 */
import BusyBar from '../components/BusyBar';
import Splash from '../components/Splash';
import Welcome from '../components/Welcome';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { api, getToken, setToken } from './client';
import { startSync, stopSync, getSyncStatus, subscribeSync } from './sync';
import Login from '../pages/Login';
import { AuthCtx, useAuth } from './authContext';

export { useAuth };   // older files import it from here

// small badge in the corner, only shown when there is a problem: offline (changes wait) or not saved
function SyncBadge() {
  const s = useSyncExternalStore(subscribeSync, getSyncStatus);
  if (s.state !== 'offline' && s.state !== 'error') return null;
  const text = s.state === 'offline' ? `Offline. ${s.pending || 0} change(s) waiting`
    : s.state === 'error' ? `Not saved: ${s.message}`
    : s.pending ? 'Saving...' : 'Synced';
  const bad = s.state === 'offline' || s.state === 'error';
  return (
    <div className="no-print" role="status" style={{
      position: 'fixed', left: 12, bottom: 76, zIndex: 40, padding: '4px 10px', borderRadius: 999, fontSize: 12, fontWeight: 600,
      background: bad ? '#B3261E' : 'rgba(58,46,43,.85)', color: '#fff', pointerEvents: 'none', opacity: bad || s.pending ? 1 : 0.7,
    }}>{text}</div>
  );
}

export default function AuthGate({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [bootError, setBootError] = useState('');
  const [info, setInfo] = useState('');
  const [welcome, setWelcome] = useState(null);   // animation shown right after a successful sign-in

  const logout = useCallback(async () => {
    await stopSync({ clear: true });
    setToken(null);
    setUser(null);
  }, []);

  // when the page opens: if a token is saved, check it and load the data
  useEffect(() => {
    (async () => {
      if (getToken()) {
        try {
          const me = await api.get('/auth/me');
          await startSync();
          setUser(me.user);
          // opening the portal in a new tab / browser session counts as signing in: play the welcome once
          try { if (!sessionStorage.getItem('iqc-welcomed')) { sessionStorage.setItem('iqc-welcomed', '1'); setWelcome(me.user); } } catch { /* ignore */ }
        } catch (e) {
          if (e.status === 0) setBootError('Cannot reach the server. Check the connection and reload.');
          else setToken(null);
        }
      }
      setReady(true);
    })();
  }, []);

  // token expired or account switched off while using the app
  useEffect(() => {
    const f = () => { stopSync({ clear: false }); setToken(null); setUser(null); setInfo('Your session has expired. Please sign in again.'); };
    window.addEventListener('iqc-auth-expired', f);
    return () => window.removeEventListener('iqc-auth-expired', f);
  }, []);

  const signIn = async (username, password) => {
    const r = await api.post('/auth/login', { username, password });
    setToken(r.token);
    try { await startSync(); } catch (e) { setToken(null); throw e; }
    setInfo('');
    setUser(r.user);
    try { sessionStorage.setItem('iqc-welcomed', '1'); } catch { /* ignore */ }
    setWelcome(r.user);
  };

  if (!ready) return <Splash />;
  if (!user) return <><BusyBar /><Login onSubmit={signIn} notice={bootError} info={info} /></>;
  return (
    <AuthCtx.Provider value={{ user, logout, setUser }}>
      {children}
      <BusyBar />
      <SyncBadge />
      {welcome && <Welcome user={welcome} onDone={() => setWelcome(null)} />}
    </AuthCtx.Provider>
  );
}
