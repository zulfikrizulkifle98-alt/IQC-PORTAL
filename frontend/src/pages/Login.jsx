/**
 * Login.jsx - LOGIN SCREEN
 *
 * Shown by AuthGate when nobody is logged in. Asks for username and password and calls the
 * onSubmit function it receives (which calls POST /api/auth/login).
 *
 * Layout: dark brand panel on the left (desktop) + form card on the right, centred on the screen.
 * On phones the brand panel is replaced by a small logo above the card.
 * Features: show / hide password (eye button, hides itself after 15 s), Caps Lock warning,
 * remember username (username only, never the password), spinner, shake on a wrong password,
 * "session expired" notice, dark mode and EN / Bahasa Melayu buttons.
 * Styles: styles/login.css (classes start with lg-).
 */
import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ClipboardCheck, Eye, EyeOff, Info, Loader2, Lock, Moon, Search, ShieldCheck, Sun, User } from 'lucide-react';
import { setLang, setTheme, useLang, useTheme } from '../extras';
import '../styles/login.css';

const USER_KEY = 'iqc-last-user';
const readUser = () => { try { return localStorage.getItem(USER_KEY) || ''; } catch { return ''; } };
const saveUser = (v) => { try { if (v) localStorage.setItem(USER_KEY, v); else localStorage.removeItem(USER_KEY); } catch { /* ignore */ } };

export default function Login({ onSubmit, notice = '', info = '' }) {
  const theme = useTheme();
  const lang = useLang();
  const [username, setUsername] = useState(readUser);
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(() => !!readUser());
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);
  const userRef = useRef(null);
  const passRef = useRef(null);

  // put the cursor where the person needs it: password if the username is remembered
  useEffect(() => { (readUser() ? passRef : userRef).current?.focus(); }, []);
  // the password never stays visible for long
  useEffect(() => {
    if (!show) return undefined;
    const t = setTimeout(() => setShow(false), 15000);
    return () => clearTimeout(t);
  }, [show]);

  const capsCheck = (e) => setCaps(!!(e.getModifierState && e.getModifierState('CapsLock')));

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    setShow(false);
    try {
      await onSubmit(username.trim(), password);
      saveUser(remember ? username.trim() : '');
    } catch (err) {
      setError(err.message || 'Could not sign in.');
      setBusy(false);
      setShake(true);
      setTimeout(() => setShake(false), 500);
      passRef.current?.focus();
      passRef.current?.select();
    }
  };

  const canSubmit = !busy && username.trim() !== '' && password !== '';

  return (
    <div className="lg-root">
      {/* ---------- left: brand panel (desktop only) ---------- */}
      <section className="lg-brand" aria-hidden="true">
        <div className="lg-brand-top">
          <span className="lg-mark">IQC</span>
          <span className="lg-company">Sugihara Grand Industries Sdn. Bhd.</span>
        </div>
        <div className="lg-hero">
          <h2>Incoming Quality Control</h2>
          <p>Record every receiving, check each lot against its AQL sampling plan and keep all checksheets in one place.</p>
          <ul className="lg-feats">
            <li><ClipboardCheck size={18} /><span>Digital FR-QM-016(c) checksheets</span></li>
            <li><Search size={18} /><span>Lot check: New, Similar or Recheck</span></li>
            <li><ShieldCheck size={18} /><span>One shared record for the whole team</span></li>
          </ul>
        </div>
        <div className="lg-brand-foot">Incoming Quality Control Portal</div>
      </section>

      {/* ---------- right: sign-in form ---------- */}
      <main className="lg-main">
        <div className="lg-tools">
          <button type="button" className="lg-tool" onClick={() => setLang(lang === 'en' ? 'bm' : 'en')} aria-label="Language" title="EN / BM">
            {lang === 'en' ? 'EN' : 'BM'}
          </button>
          <button type="button" className="lg-tool" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle dark mode" title="Dark mode">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>

        <div className="lg-mbrand">
          <span className="lg-mark">IQC</span>
          <span className="lg-company">Sugihara Grand Industries Sdn. Bhd.</span>
        </div>

        <form className={'lg-card' + (shake ? ' lg-shake' : '')} onSubmit={submit} noValidate>
          <h1 className="lg-title">Welcome back</h1>
          <p className="lg-sub">Sign in to continue to the IQC Portal.</p>

          {info && !error && <div className="lg-alert info" role="status"><Info size={16} /><span>{info}</span></div>}
          {(error || notice) && <div className="lg-alert err" role="alert"><AlertTriangle size={16} /><span>{error || notice}</span></div>}

          <div className="lg-field">
            <label htmlFor="lg-user">Username</label>
            <div className="lg-input">
              <User size={18} className="lg-ico" aria-hidden="true" />
              <input
                id="lg-user" ref={userRef} value={username} onChange={(e) => setUsername(e.target.value)}
                autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required
              />
            </div>
          </div>

          <div className="lg-field">
            <label htmlFor="lg-pass">Password</label>
            <div className="lg-input">
              <Lock size={18} className="lg-ico" aria-hidden="true" />
              <input
                id="lg-pass" ref={passRef} type={show ? 'text' : 'password'} value={password}
                onChange={(e) => setPassword(e.target.value)} onKeyDown={capsCheck} onKeyUp={capsCheck} onBlur={() => setCaps(false)}
                autoComplete="current-password" required
              />
              <button
                type="button" className="lg-eye" onClick={() => setShow((s) => !s)} onMouseDown={(e) => e.preventDefault()}
                aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} title={show ? 'Hide password' : 'Show password'}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {caps && <div className="lg-caps" role="status"><AlertTriangle size={14} /><span>Caps Lock is on</span></div>}
          </div>

          <label className="lg-check">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            <span>Remember my username on this computer</span>
          </label>

          <button type="submit" className="lg-btn" disabled={!canSubmit}>
            {busy ? <><Loader2 size={18} className="lg-spin" /><span>Signing in...</span></> : <span>Sign in</span>}
          </button>

          <p className="lg-help">Forgot your password? Ask your administrator to reset it.</p>
        </form>
      </main>
    </div>
  );
}
