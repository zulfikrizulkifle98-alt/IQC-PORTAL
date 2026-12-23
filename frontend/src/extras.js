/**
 * extras.js - THE "NEW FEATURES" TOOLBOX (largest file)
 *
 * Added after the base portal was built. Many pages import small pieces from here.
 * It writes React with h(...) (= React.createElement) instead of JSX.
 *
 * What is inside (search for the name to jump to it):
 *   verdict / entryVerdict / confetti / shake / flash ... celebration or warning effects after OK / NG
 *   CountUp ........................ numbers that count up on the dashboard
 *   recheckLots / RecheckBadge ..... finds lots due for recheck (3+ months) and shows the red badge
 *   BackupReminder ................. "please back up your data" banner
 *   setTheme / useTheme / useLang .. dark mode and English / Bahasa Melayu switch
 *   SideTools / MobileTools ........ sidebar and phone tool buttons (theme, language, install, shortcuts)
 *   GlobalExtras ................... keyboard shortcuts, undo, lot pop-up, help screen (loaded once in AppShell)
 *   SettingsExtras ................. extra blocks inside the Settings page
 *   crc32 / zip / makeXlsx ......... builds real .xlsx Excel files in the browser (no library needed)
 *   ExportBar / LotExcelButton ..... "Export Excel" buttons on Reports and on a checksheet
 *   DefectPhotos / FormPhotos / SigPad ... defect photos and signature pad for the checksheet
 *   DashboardTable / InspectionsTable .... the Dashboard and Inspections list screens actually shown
 *   Scorecard ...................... supplier scorecard on Reports
 *   TopBar ......................... company name + live clock + breadcrumb trail / Back button at the top
 *   NavTree / MobileMenu ........... collapsible sidebar menu (desktop) and slide-in menu (phone)
 *   InspectionDate / LotLink / LotDialog ... "date inspected" box and the "show every inspection of this lot" pop-up
 *   AqlPage ........................ the AQL table editor page (/aql)
 */
import * as React from "react";
import * as RR from "react-router-dom";
import * as U from "./lib/utils";
import * as CS from "./lib/checksheet";
import * as BK from "./lib/backup";
import * as IMG from "./lib/image";
import * as UI from "./components/ui";
import * as AQL from "./data/aql";
import { useStore } from "./store/useStore";
import { useAuth } from "./api/authContext";
import ArrivalAlerts from "./components/ArrivalAlerts";
import CommandPalette from "./components/CommandPalette";
import "./lib/printFit";
import { approvedLines } from "./pages/PrintPack";
import { getSyncStatus, subscribeSync } from "./api/sync";
import { lotStatus } from "./lib/approval";
import { dueInfo, dueList, dueText, dueClass, REGION_LABEL } from "./lib/due";
import Breadcrumbs from "./components/Breadcrumbs";
import { countWaiting, countAlerts, attentionRows, sheetRows } from "./lib/approval";

/* IQC Portal extras: dashboard widgets, recheck alerts, undo, shortcuts, theme, reports export, photos, signatures. */









const h = React.createElement;
const { useState, useEffect, useRef, useMemo } = React;


const LS = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
};
const motionOn = () => document.documentElement.classList.contains('fx-on');
const lastBackup = () => Number(LS.get('iqc-last-backup')) || 0;
const ago = (t) => { const d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? 'today' : d === 1 ? '1 day ago' : d + ' days ago'; };
function storageUsed() {
  try { let n = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += k.length + (localStorage.getItem(k) || '').length; } return Math.min(1, n / 5000000); } catch (e) { return 0; }
}
const ICON = {
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  sun: 'M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  key: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10',
  dl: 'M12 3v12m0 0l-4-4m4 4l4-4M4 21h16',
  x: 'M18 6L6 18M6 6l12 12',
  cam: 'M4 8h3l2-3h6l2 3h3v12H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  img: 'M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01',
  spark: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z',
  home: 'M3 11l9-8 9 8v10H3zM9 21v-6h6v6',
  clip: 'M9 4h6v3H9zM6 5h12v16H6zM9 12h6M9 16h4',
  bars: 'M5 21V10M12 21V4M19 21v-7',
  db: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6',
  chev: 'M6 9l6 6 6-6',
  menu: 'M4 6h16M4 12h16M4 18h16',
  pen: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  xls: 'M14 3H6v18h12V7zM14 3v4h4M9 12l5 5M14 12l-5 5',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
  print: 'M6 9V3h12v6M6 18H4v-7h16v7h-2M6 14h12v7H6z',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.3-4.3',
};
const Icon = (p) => h('svg', { width: p.size || 18, height: p.size || 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: ICON[p.n] }));

/* ================= verdict feedback ================= */
function confetti(x, y, n, spread) {
  const cv = document.createElement('canvas');
  cv.className = 'fx-confetti';
  cv.width = window.innerWidth; cv.height = window.innerHeight;
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const cols = ['#c85a32', '#2d7a58', '#b8721d', '#1f7a8c', '#6e44a2', '#f2b8a0'];
  const P = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * spread, s = 6 + Math.random() * 9;
    P.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, w: 5 + Math.random() * 6, h: 3 + Math.random() * 4, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4, c: cols[i % cols.length], life: 1 });
  }
  let t0 = performance.now();
  (function f(t) {
    const dt = Math.min(32, t - t0) / 16.67; t0 = t;
    ctx.clearRect(0, 0, cv.width, cv.height);
    let alive = 0;
    P.forEach((p) => {
      p.vy += 0.32 * dt; p.vx *= 0.992; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.life -= 0.0065 * dt;
      if (p.life > 0 && p.y < cv.height + 20) {
        alive++;
        ctx.save(); ctx.globalAlpha = Math.min(1, p.life * 1.6); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      }
    });
    if (alive) requestAnimationFrame(f); else cv.remove();
  })(t0);
}
function shake(el) {
  if (!el) return;
  el.classList.remove('fx-shake'); void el.offsetWidth; el.classList.add('fx-shake');
  setTimeout(() => el.classList.remove('fx-shake'), 750);
}
function flash() {
  const d = document.createElement('div');
  d.className = 'fx-flash';
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 900);
}
export const verdict = function (kind) {
  if (!motionOn()) return;
  if (kind === 'pass') confetti(window.innerWidth / 2, window.innerHeight * 0.4, 150, 2.4);
  else { flash(); shake(document.querySelector('.app-main')); }
};
export const entryVerdict = function (now, was) {
  if (!motionOn() || was === now) return;
  const el = document.querySelector('.app-main .sticky');
  if (now === 'OK') {
    const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: 80, width: 0, height: 0 };
    confetti(r.left + r.width / 2, r.top + r.height, 70, 2.8);
  } else if (now === 'NG') { shake(el); flash(); }
};

/* ================= count up ================= */
function CountUp({ value }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (rm || !motionOn() || !value) { setV(value); return; }
    let raf, t0 = null;
    const step = (t) => {
      if (t0 === null) t0 = t;
      const p = Math.min(1, (t - t0) / 900);
      setV(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return h('span', null, v);
}


/* ================= recheck alerts ================= */
function recheckLots(inspections) {
  const map = new Map();
  inspections.forEach((i) => i.lines.forEach((l) => {
    if (!l.lotNumber || U.isNaLot(l.lotNumber)) return;
    const k = [i.supplier, i.model, l.partNumber, l.lotNumber.trim().toLowerCase()].join('|');
    const m = map.get(k) || { key: k, supplier: i.supplier, model: i.model, partNumber: l.partNumber, partName: l.partName, lot: l.lotNumber.trim(), entries: [] };
    m.entries.push({ date: i.inspectedAt || i.dateReceived || '', category: l.category });
    map.set(k, m);
  }));
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const out = [];
  map.forEach((m) => {
    const sorted = m.entries.filter((e) => e.date).sort((a, b) => b.date.localeCompare(a.date));
    if (!sorted.length) return;
    const real = sorted.filter((e) => e.category !== 'similar');
    const last = (real.length ? real : sorted)[0].date;
    const due = U.recheckDate(last);
    const days = Math.round((due - now) / 86400000);
    if (days <= 14) out.push({ key: m.key, supplier: m.supplier, model: m.model, partNumber: m.partNumber, partName: m.partName, lot: m.lot, last, due, days });
  });
  return out.sort((a, b) => a.days - b.days);
}

export const useRecheckCount = function () { return 0; };   // the Recheck due list was removed from the portal
export const RecheckBadge = function RecheckBadge({ mobile }) {
  const n = useRecheckCount();
  if (!n) return null;
  return h('span', { className: 'fx-badge' + (mobile ? ' fx-badge-m' : ''), title: n + ' lot(s) need recheck' }, n);
};
/* ================= backup reminder ================= */
function BackupReminder() {
  const n = useStore((s) => s.inspections.length);
  const [t, setT] = useState(lastBackup());
  const [hide, setHide] = useState(false);
  useEffect(() => { const f = () => setT(lastBackup()); window.addEventListener('iqc-backup', f); return () => window.removeEventListener('iqc-backup', f); }, []);
  const full = storageUsed() > 0.7;
  const days = t ? Math.floor((Date.now() - t) / 864e5) : null;
  if (hide || n === 0 || (days !== null && days < 7 && !full)) return null;
  return h('div', { className: 'fxc-note' },
    h('div', { className: 'fxc-grow' }, h('b', null, full ? 'Storage is almost full. ' : 'Back up your data. '), full ? 'Export a backup, then remove old photos or data.' : days === null ? 'No backup yet. Everything is stored only in this browser.' : 'Your last backup was ' + days + ' days ago.'),
    h('div', { className: 'fxc-actions no-print' },
      h('button', { type: 'button', className: 'fxc-btn fxc-btn-p', onClick: () => { BK.downloadBackup(); setT(Date.now()); } }, 'Export backup'),
      h('button', { type: 'button', className: 'fxc-btn', onClick: () => setHide(true) }, 'Later')));
}


/* ================= theme ================= */
const getTheme = () => document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
function setTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  LS.set('iqc-theme', t);
  try { const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', t === 'dark' ? '#15100e' : '#3A2E2B'); } catch (e) {}
  window.dispatchEvent(new Event('iqc-theme'));
}
 
function useTheme() {
  const [t, set] = useState(getTheme());
  useEffect(() => { const f = () => set(getTheme()); window.addEventListener('iqc-theme', f); return () => window.removeEventListener('iqc-theme', f); }, []);
  return t;
}
function useLang() {
  const [l, set] = useState((window.__iqcLang && window.__iqcLang.get()) || 'en');
  useEffect(() => { const f = () => set(window.__iqcLang.get()); window.addEventListener('iqc-lang', f); return () => window.removeEventListener('iqc-lang', f); }, []);
  return l;
}
const setLang = (l) => window.__iqcLang && window.__iqcLang.set(l);

let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; window.dispatchEvent(new Event('iqc-install')); });
window.addEventListener('appinstalled', () => { deferredInstall = null; window.dispatchEvent(new Event('iqc-install')); });
function useInstall() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((x) => x + 1); window.addEventListener('iqc-install', f); return () => window.removeEventListener('iqc-install', f); }, []);
  return deferredInstall ? () => { deferredInstall.prompt(); deferredInstall = null; tick((x) => x + 1); } : null;
}

export const MobileTools = function MobileTools() {
  const t = useTheme(), l = useLang();
  return h('div', { className: 'fxc-mtools' },
    h('button', { type: 'button', 'aria-label': 'Toggle dark mode', onClick: () => setTheme(t === 'dark' ? 'light' : 'dark') }, h(Icon, { n: t === 'dark' ? 'sun' : 'moon', size: 18 })),
    h('button', { type: 'button', 'aria-label': 'Language', className: 'fxc-lang', onClick: () => setLang(l === 'en' ? 'bm' : 'en') }, l === 'en' ? 'EN' : 'BM'),
    h('button', { type: 'button', 'aria-label': 'Toggle animations', onClick: () => { const b = document.getElementById('fx-toggle'); if (b) b.click(); } }, h(Icon, { n: 'spark', size: 18 })));
};

export const SideTools = function SideTools() {
  const t = useTheme(), l = useLang(), install = useInstall();
  const [saved, setSaved] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((x) => x + 1); window.addEventListener('iqc-backup', f); return () => window.removeEventListener('iqc-backup', f); }, []);
  useEffect(() => {
    let timer = 0;
    const un = useStore.subscribe(() => { setSaved(true); clearTimeout(timer); timer = setTimeout(() => { setSaved(false); tick((x) => x + 1); }, 1500); });
    return () => { un(); clearTimeout(timer); };
  }, []);
  const sync = React.useSyncExternalStore(subscribeSync, getSyncStatus);
  const bad = sync.state === 'offline' || sync.state === 'error';
  const working = saved || sync.pending > 0;
  const label = sync.state === 'offline' ? 'Offline: ' + sync.pending + ' waiting' : sync.state === 'error' ? 'Not saved' : working ? 'Saving...' : 'Synced with server';
  const { user, logout } = useAuth();
  const role = user ? String(user.role).charAt(0).toUpperCase() + String(user.role).slice(1) : '';
  return h('div', { className: 'fxc-side no-print' },
    user && h('div', { className: 'fxc-acct' },
      h('div', { className: 'fxc-acct-text' }, h('b', null, user.name || user.username), h('span', null, role)),
      h('button', { type: 'button', title: 'Keyboard shortcuts (?)', 'aria-label': 'Keyboard shortcuts', onClick: () => window.dispatchEvent(new Event('iqc-help')) }, h(Icon, { n: 'key', size: 15 }))),
    h('div', { className: 'fxc-side-row' },
      h('button', { type: 'button', title: 'Dark mode (T)', 'aria-label': 'Toggle dark mode', onClick: () => setTheme(t === 'dark' ? 'light' : 'dark') }, h(Icon, { n: t === 'dark' ? 'sun' : 'moon', size: 17 })),
      h('button', { type: 'button', title: 'Language (B)', 'aria-label': 'Language', className: 'fxc-lang', onClick: () => setLang(l === 'en' ? 'bm' : 'en') }, h('span', { className: l === 'en' ? 'on' : '' }, 'EN'), h('span', { className: l === 'bm' ? 'on' : '' }, 'BM')),
      install && h('button', { type: 'button', title: 'Install app', 'aria-label': 'Install app', onClick: install }, h(Icon, { n: 'dl', size: 17 })),
      user && h('button', { type: 'button', className: 'fxc-signout', onClick: logout }, 'Sign out')),
    h('div', { className: 'fxc-saved' + (bad ? ' fxc-warnline' : '') }, h('span', { className: 'fxc-sdot' + (working ? ' on' : '') }), label));
};

/* ================= global: undo toast, shortcuts, help ================= */
const counts = (s) => { let m = 0, p = 0; s.catalog.forEach((c) => { m += c.models.length; c.models.forEach((x) => { p += x.parts.length; }); }); return { i: s.inspections.length, s: s.catalog.length, m, p }; };
const SHORTCUTS = [
  ['G then D / I / L / R / C / S', 'Go to Dashboard, Inspections, Lot check, Reports, Catalog, Settings'],
  ['N', 'New receiving'],
  ['/', 'Jump to the search box'],
  ['T', 'Switch dark or light mode'],
  ['B', 'Switch language (English / Bahasa Melayu)'],
  ['?', 'Show or hide this list'],
  ['Esc', 'Close this list or leave a field'],
  ['On a checksheet', ''],
  ['G', 'Mark pieces as Good'],
  ['1 to 9', 'Mark pieces with defect a, b, c ...'],
  ['A', 'Mark unchecked pieces good'],
  ['Enter', 'Next measurement box'],
  ['Alt + arrow keys', 'Move between measurement boxes'],
];
export const GlobalExtras = function GlobalExtras() {
  const nav = RR.useNavigate();
  const loc = RR.useLocation();
  const [toast, setToast] = useState(null);
  const [help, setHelp] = useState(false);
  const [lotQ, setLotQ] = useState(null);
  useEffect(() => { const f = (ev) => setLotQ(ev.detail); window.addEventListener('iqc-lot', f); return () => window.removeEventListener('iqc-lot', f); }, []);
  const undoing = useRef(false);
  useEffect(() => {
    const un = useStore.subscribe((s, prev) => {
      if (undoing.current) return;
      const a = counts(prev), b = counts(s);
      if (b.i < a.i || b.s < a.s || b.m < a.m || b.p < a.p) {
        const msg = (b.i < a.i && (b.s < a.s || b.i === 0)) ? 'Data removed' : b.i < a.i ? 'Receiving deleted' : b.s < a.s ? 'Supplier removed' : b.m < a.m ? 'Model removed' : 'Part removed';
        setToast({ id: Date.now(), msg, snap: { inspections: prev.inspections, catalog: prev.catalog } });
      }
    });
    return un;
  }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 9000); return () => clearTimeout(t); }, [toast && toast.id]);
  useEffect(() => { const f = () => setHelp((v) => !v); window.addEventListener('iqc-help', f); return () => window.removeEventListener('iqc-help', f); }, []);
  const undo = () => { if (!toast) return; undoing.current = true; useStore.setState({ inspections: toast.snap.inspections, catalog: toast.snap.catalog }); undoing.current = false; setToast(null); };

  useEffect(() => {
    let gt = 0;
    const typing = (t) => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
    const onSheet = () => /\/sheet\//.test(location.hash || location.pathname);
    const modeBox = () => { const c = Array.from(document.querySelectorAll('.app-main div.flex.flex-wrap')).find((d) => d.firstElementChild && d.firstElementChild.tagName === 'BUTTON' && d.firstElementChild.textContent.trim().charAt(0) === '\u2713'); return c || null; };
    const onKey = (e) => {
      if (e.defaultPrevented) return;
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.indexOf('Arrow') === 0) {
        const cell = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-cell');
        if (cell) {
          const p = cell.split('-').map(Number), d = { ArrowDown: [0, 1], ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowLeft: [-1, 0] }[e.key];
          const n = d && document.querySelector('[data-cell="' + (p[0] + d[0]) + '-' + (p[1] + d[1]) + '"]');
          if (n) { e.preventDefault(); n.focus(); if (n.select) n.select(); }
        }
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') { setHelp(false); setLotQ(null); if (typing(e.target)) e.target.blur(); return; }
      if (typing(e.target)) return;
      const k = e.key;
      if (k === '?') { e.preventDefault(); setHelp((v) => !v); return; }
      if (onSheet()) {
        const box = modeBox();
        if (box) {
          if (k === 'g' || k === 'G') { e.preventDefault(); box.firstElementChild.click(); return; }
          if (/^[1-9]$/.test(k) && box.children[Number(k)]) { e.preventDefault(); box.children[Number(k)].click(); return; }
          if (k === 'a' || k === 'A') { const b = box.parentElement && box.parentElement.querySelector('div.flex.flex-wrap.items-center button'); if (b) { e.preventDefault(); b.click(); } return; }
        }
      }
      if (gt && Date.now() - gt < 1300) {
        const to = { d: '/', i: '/inspections', l: '/lot-check', r: '/reports', c: '/catalog', s: '/settings' }[k.toLowerCase()];
        gt = 0; if (to) { e.preventDefault(); nav(to); } return;
      }
      if (k === 'g' || k === 'G') { gt = Date.now(); return; }
      if (k === 'n' || k === 'N') { nav('/inspections/new'); return; }
      if (k === '/') { const el = document.querySelector('.app-main input[placeholder*="earch"], .app-main input[aria-label="Lot number"]'); if (el) { e.preventDefault(); el.focus(); } return; }
      if (k === 't' || k === 'T') { setTheme(getTheme() === 'dark' ? 'light' : 'dark'); return; }
      if (k === 'b' || k === 'B') { const l = window.__iqcLang; if (l) l.set(l.get() === 'en' ? 'bm' : 'en'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [loc.pathname]);

  return h(React.Fragment, null,
    h(ArrivalAlerts, {}),
    h(CommandPalette, {}),
    toast && h('div', { className: 'fxc-toast no-print', role: 'status', key: toast.id }, h('span', null, toast.msg), h('button', { type: 'button', onClick: undo }, 'Undo'), h('button', { type: 'button', 'aria-label': 'Dismiss', className: 'fxc-x', onClick: () => setToast(null) }, h(Icon, { n: 'x', size: 15 }))),
    lotQ !== null && h(LotDialog, { lot: lotQ, onClose: () => setLotQ(null) }),
    help && h('div', { className: 'fxc-modal no-print', onClick: () => setHelp(false) },
      h('div', { className: 'fxc-dialog', onClick: (e) => e.stopPropagation(), role: 'dialog', 'aria-label': 'Keyboard shortcuts' },
        h('div', { className: 'fxc-row' }, h('h2', { className: 'fxc-h' }, 'Keyboard shortcuts'), h('button', { type: 'button', className: 'fxc-x', 'aria-label': 'Close', onClick: () => setHelp(false) }, h(Icon, { n: 'x', size: 18 }))),
        h('dl', { className: 'fxc-keys' }, SHORTCUTS.map((s, i) => s[1] === '' ? h('dt', { key: i, className: 'fxc-keyhead' }, s[0]) : h(React.Fragment, { key: i }, h('dt', null, h('kbd', null, s[0])), h('dd', null, s[1]))))))
  );
};

/* ================= settings extras ================= */
export const SettingsExtras = function SettingsExtras() {
  const t = useTheme(), l = useLang(), install = useInstall();
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((x) => x + 1); window.addEventListener('iqc-backup', f); return () => window.removeEventListener('iqc-backup', f); }, []);
  const lb = lastBackup();
  return h('section', { className: 'fxc-card fxc-stack' },
    h('h2', { className: 'fxc-h' }, 'Preferences'),
    h('div', null, h('div', { className: 'fxc-lbl' }, 'Appearance'), h('div', { className: 'fxc-seg' }, ['light', 'dark'].map((x) => h('button', { key: x, type: 'button', className: t === x ? 'on' : '', onClick: () => setTheme(x) }, x === 'light' ? 'Light' : 'Dark')))),
    h('div', null, h('div', { className: 'fxc-lbl' }, 'Language'), h('div', { className: 'fxc-seg' }, [['en', 'English'], ['bm', 'Bahasa Melayu']].map((x) => h('button', { key: x[0], type: 'button', className: l === x[0] ? 'on' : '', onClick: () => setLang(x[0]) }, x[1])))),
    h('div', null, h('div', { className: 'fxc-lbl' }, 'Install on this device'),
      install ? h('button', { type: 'button', className: 'fxc-btn fxc-btn-p', onClick: install }, 'Install app')
        : h('p', { className: 'fxc-sub' }, 'Open this page from a web address (https) in Chrome or Safari, then use Add to Home Screen or Install to run it like an app.')),
    h('div', null, h('div', { className: 'fxc-lbl' }, 'Last backup'), h('p', { className: 'fxc-sub' }, lb ? new Date(lb).toLocaleString() + ' (' + ago(lb) + ')' : 'No backup yet. Use Export below.'), h('p', { className: 'fxc-sub' }, 'Storage used on this device: ' + Math.round(storageUsed() * 100) + '%')),
    h('button', { type: 'button', className: 'fxc-btn', onClick: () => window.dispatchEvent(new Event('iqc-help')) }, 'Keyboard shortcuts'));
};

/* ================= xlsx export ================= */
function crc32(buf) {
  if (!crc32.t) { crc32.t = []; for (let n = 0, c; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crc32.t[n] = c >>> 0; } }
  let crc = -1;
  for (let i = 0; i < buf.length; i++) crc = crc32.t[(crc ^ buf[i]) & 255] ^ (crc >>> 8);
  return (crc ^ -1) >>> 0;
}
function zip(files) {
  const enc = new TextEncoder(), chunks = [], central = [];
  let offset = 0;
  const u16 = (n) => [n & 255, (n >> 8) & 255], u32 = (n) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255];
  files.forEach((f) => {
    const name = enc.encode(f.name), data = enc.encode(f.text), crc = crc32(data), size = data.length;
    const lh = new Uint8Array([0x50, 0x4b, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(size), ...u32(size), ...u16(name.length), ...u16(0)]);
    chunks.push(lh, name, data);
    central.push({ name, crc, size, offset });
    offset += lh.length + name.length + size;
  });
  let cdSize = 0;
  central.forEach((c) => {
    const ch = new Uint8Array([0x50, 0x4b, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c.crc), ...u32(c.size), ...u32(c.size), ...u16(c.name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(c.offset)]);
    chunks.push(ch, c.name); cdSize += ch.length + c.name.length;
  });
  chunks.push(new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...u16(files.length), ...u16(files.length), ...u32(cdSize), ...u32(offset), ...u16(0)]));
  return new Blob(chunks, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
const colName = (i) => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
function sheetXml(rows) {
  const w = [];
  rows.forEach((r) => r.forEach((v, c) => { const n = v === null || v === undefined ? 0 : String(v).length; w[c] = Math.max(w[c] || 8, Math.min(48, n + 2)); }));
  const cols = '<cols>' + w.map((x, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + x + '" customWidth="1"/>').join('') + '</cols>';
  const body = rows.map((r, ri) => '<row r="' + (ri + 1) + '">' + r.map((v, ci) => {
    if (v === null || v === undefined || v === '') return '';
    const ref = colName(ci) + (ri + 1), st = ri === 0 ? ' s="1"' : '';
    if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + st + '><v>' + v + '</v></c>';
    return '<c r="' + ref + '" t="inlineStr"' + st + '><is><t xml:space="preserve">' + esc(v) + '</t></is></c>';
  }).join('') + '</row>').join('');
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' + cols + '<sheetData>' + body + '</sheetData></worksheet>';
}
function makeXlsx(sheets) {
  const names = sheets.map((s, i) => esc(String(s.name).replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31) || 'Sheet' + (i + 1)));
  const files = [
    { name: '[Content_Types].xml', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((s, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>' },
    { name: '_rels/.rels', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { name: 'xl/workbook.xml', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + names.map((n, i) => '<sheet name="' + n + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>' },
    { name: 'xl/_rels/workbook.xml.rels', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((s, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
    { name: 'xl/styles.xml', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFC85A32"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>' },
  ];
  sheets.forEach((s, i) => files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', text: sheetXml(s.rows) }));
  return zip(files);
}

function download(blob, name) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* ================= reports: scorecard + export ================= */
function scorecardRows(results) {
  const by = new Map();
  results.forEach((r) => {
    const m = by.get(r.supplier) || { supplier: r.supplier, pass: 0, fail: 0, months: new Map() };
    const mo = (r.date || '').slice(0, 7);
    const x = m.months.get(mo) || { pass: 0, fail: 0 };
    if (r.judgment === 'pass') { m.pass++; x.pass++; } else { m.fail++; x.fail++; }
    m.months.set(mo, x); by.set(r.supplier, m);
  });
  return Array.from(by.values()).map((m) => ({ ...m, total: m.pass + m.fail, rate: (m.fail / (m.pass + m.fail)) * 100 })).sort((a, b) => b.rate - a.rate);
}
const lastMonths = (n) => { const out = [], d = new Date(); d.setDate(1); for (let i = n - 1; i >= 0; i--) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push(x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0')); } return out; };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const ExportBar = function ExportBar({ results }) {
  const run = () => {
    const sc = scorecardRows(results);
    const rows = [['Date', 'Supplier', 'DO number', 'Part number', 'Part name', 'Lot', 'Category', 'Result']].concat(results.map((r) => [r.date, r.supplier, r.doNumber, r.partNumber, r.partName, r.lot, U.CATEGORY_LABEL[r.category] || r.category, r.judgment === 'pass' ? 'Pass' : 'Reject']));
    const parts = new Map();
    results.forEach((r) => { const k = r.supplier + '|' + r.partNumber; const x = parts.get(k) || { supplier: r.supplier, pn: r.partNumber, name: r.partName, pass: 0, fail: 0 }; if (r.judgment === 'pass') x.pass++; else x.fail++; parts.set(k, x); });
    const prow = [['Supplier', 'Part number', 'Part name', 'Accepted', 'Rejected', 'Rejection rate %']].concat(Array.from(parts.values()).map((x) => [x.supplier, x.pn, x.name, x.pass, x.fail, Number(((x.fail / (x.pass + x.fail)) * 100).toFixed(1))]));
    const srow = [['Supplier', 'Lots', 'Accepted', 'Rejected', 'Rejection rate %']].concat(sc.map((x) => [x.supplier, x.total, x.pass, x.fail, Number(x.rate.toFixed(1))]));
    download(makeXlsx([{ name: 'Results', rows }, { name: 'By part', rows: prow }, { name: 'Supplier scorecard', rows: srow }]), 'iqc-report-' + U.today() + '.xlsx');
  };
  return h('div', { className: 'fxc-actions no-print' },
    h('button', { type: 'button', className: 'fxc-btn', disabled: !results.length, onClick: run }, h(Icon, { n: 'xls', size: 16 }), ' Excel'),
    h('button', { type: 'button', className: 'fxc-btn', disabled: !results.length, onClick: () => window.print() }, h(Icon, { n: 'print', size: 16 }), ' PDF'));
};
export const LotExcelButton = function LotExcelButton({ insp, line, spec, sheet, lotQty }) {
  const run = () => {
    const v = CS.computeVisual(sheet, spec, lotQty), d = CS.computeDim(sheet, spec, lotQty), overall = CS.computeOverall(v, d), disp = CS.dispositionOf(overall, sheet.status);
    const summary = [['Field', 'Value'], ['Supplier', insp.supplier], ['DO number', insp.doNumber], ['Model', insp.model], ['Part number', line.partNumber], ['Part name', line.partName], ['Lot number', line.lotNumber], ['Date received', insp.dateReceived], ['Date inspected', sheet.dateInspected], ['Lot size (AQL)', lotQty], ['AQL', spec.aql],
      ['Visual sample (n) / Ac / Re', v.plan ? v.n + ' / ' + v.plan.ac + ' / ' + v.plan.re : '-'], ['Visual defective pieces', v.defectives], ['Visual judgement', v.judgement],
      ['Dimensional sample (n) / Ac / Re', d.plan ? d.n + ' / ' + d.plan.ac + ' / ' + d.plan.re : '-'], ['Dimensional defective samples', d.defectives], ['Dimensional judgement', d.judgement],
      ['Overall', overall], ['Disposition', disp.label], ['Hold qty', sheet.holdQty], ['Reject qty', sheet.rejectQty], ['SCAR no', sheet.scarNo], ['Remark', sheet.remark],
      ['Checked by', (sheet.checkedBy && sheet.checkedBy.name) || ''], ['Verified by', (sheet.verifiedBy && sheet.verifiedBy.name) || ''], ['Approved by', (sheet.approvedBy && sheet.approvedBy.name) || '']];
    const vis = [['Piece', 'Result', ...spec.visual.map((c) => c.id.toUpperCase() + ' ' + c.short)]];
    for (let i = 1; i <= v.n; i++) { const m = sheet.pieces[i] || []; vis.push([i, !m.length ? '' : m.indexOf('G') >= 0 ? 'OK' : 'NG', ...spec.visual.map((c) => (m.indexOf(c.id) >= 0 ? 'X' : ''))]); }
    const dim = [['Sample', ...spec.dims.map((x) => x.name + (x.unit ? ' (' + x.unit + ')' : '')), 'Out of spec']];
    dim.push(['Min', ...spec.dims.map((x) => x.min), '']); dim.push(['Max', ...spec.dims.map((x) => x.max), '']);
    for (let j = 0; j < d.n; j++) { const vals = spec.dims.map((x) => CS.toNum(sheet.dims[x.key] && sheet.dims[x.key][j])); dim.push([j + 1, ...vals.map((x) => (x === null ? '' : x)), spec.dims.some((x) => d.bad[x.key + '-' + j]) ? 'YES' : '']); }
    download(makeXlsx([{ name: 'Summary', rows: summary }, { name: 'Visual', rows: vis }].concat(d.na ? [] : [{ name: 'Dimensions', rows: dim }])), ('iqc-' + line.partNumber + '-' + line.lotNumber + '-' + U.today()).replace(/[^\w.\-]+/g, '_') + '.xlsx');
  };
  return h('button', { type: 'button', className: 'fxc-btn-top no-print', onClick: run }, h(Icon, { n: 'xls', size: 18 }), ' Excel');
};

/* ================= defect photos + signature ================= */
export const DefectPhotos = function DefectPhotos({ sheet, onChange }) {
  const list = sheet.defectPhotos || [];
  const [err, setErr] = useState('');
  const add = async (e) => {
    const files = Array.from(e.target.files || []); e.target.value = '';
    if (!files.length) return;
    try {
      const out = [];
      for (const f of files) { if (list.length + out.length >= 6) break; out.push({ src: await IMG.fileToDataUrl(f, 640), note: '' }); }
      onChange({ defectPhotos: list.concat(out) });
      setErr(list.length + files.length > 6 ? 'Maximum 6 photos per lot.' : '');
    } catch (x) { setErr('Could not read that image.'); }
  };
  const patch = (i, p) => onChange({ defectPhotos: list.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  return h('section', { className: 'fxc-card fxc-stack' },
    h('div', null, h('h3', { className: 'fxc-h' }, 'Defect photos'), h('p', { className: 'fxc-sub' }, 'Optional. Up to 6 photos, printed on the checksheet.')),
    list.length > 0 && h('div', { className: 'fxc-photos' }, list.map((p, i) => h('figure', { key: i },
      h('img', { src: p.src, alt: 'Defect ' + (i + 1) }),
      h('input', { className: 'fxc-input', placeholder: 'Note (optional)', value: p.note || '', onChange: (e) => patch(i, { note: e.target.value }) }),
      h('button', { type: 'button', className: 'fxc-x', 'aria-label': 'Remove photo', onClick: () => onChange({ defectPhotos: list.filter((_, k) => k !== i) }) }, h(Icon, { n: 'x', size: 14 }))))),
    err && h('p', { className: 'fxc-sub fxc-badtext' }, err),
    list.length < 6 && h('div', { className: 'fxc-actions' },
      h('label', { className: 'fxc-btn fxc-btn-p' }, h(Icon, { n: 'cam', size: 16 }), ' Take photo', h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true, onChange: add })),
      h('label', { className: 'fxc-btn' }, h(Icon, { n: 'img', size: 16 }), ' Choose photos', h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onChange: add }))));
};
export const FormPhotos = function FormPhotos({ photos }) {
  if (!photos || !photos.length) return null;
  return h('div', { className: 'fx-form-photos' }, h('div', { className: 'section-h' }, 'Defect Photos'),
    h('div', { className: 'fx-fp-grid' }, photos.map((p, i) => h('figure', { key: i }, h('img', { src: p.src, alt: '' }), p.note ? h('figcaption', null, p.note) : null))));
};
export const SigPad = function SigPad({ value, onChange, label, auto }) {
  const { user } = useAuth();
  const stamp = (user && user.stamp) || '';
  // signer's own stamp (uploaded under Users): used instead of drawing; "auto" applies it as soon as the pad opens
  useEffect(() => { if (auto && stamp && !value) onChange(stamp); }, [auto, stamp]);
  if (stamp && value === stamp) {
    return h('div', { className: 'fxc-sig fxc-stamped' },
      h('img', { src: stamp, alt: label + ' stamp' }),
      h('span', { className: 'fxc-sig-hint2' }, 'Your stamp will be used'),
      h('button', { type: 'button', className: 'fxc-sig-clear', onClick: () => onChange('') }, 'Sign by hand instead'));
  }
  return h(SigCanvas, { value, onChange, label, stamp });
};
function SigCanvas({ value, onChange, label, stamp }) {
  const ref = useRef(null), drawing = useRef(false), dirty = useRef(false);
  const draw = (src) => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext('2d'); ctx.clearRect(0, 0, c.width, c.height);
    if (!src) return;
    const img = new Image(); img.onload = () => ctx.drawImage(img, 0, 0, c.width, c.height); img.src = src;
  };
  useEffect(() => { draw(value); }, []);
  const pos = (e) => { const r = ref.current.getBoundingClientRect(); return [(e.clientX - r.left) * (ref.current.width / r.width), (e.clientY - r.top) * (ref.current.height / r.height)]; };
  const down = (e) => { e.preventDefault(); drawing.current = true; dirty.current = true; ref.current.setPointerCapture(e.pointerId); const ctx = ref.current.getContext('2d'), p = pos(e); ctx.strokeStyle = '#1c2a6b'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + 0.1, p[1] + 0.1); ctx.stroke(); };
  const move = (e) => { if (!drawing.current) return; const ctx = ref.current.getContext('2d'), p = pos(e); ctx.lineTo(p[0], p[1]); ctx.stroke(); };
  const up = () => { if (!drawing.current) return; drawing.current = false; onChange(ref.current.toDataURL('image/png')); };
  const clear = () => { const c = ref.current; c.getContext('2d').clearRect(0, 0, c.width, c.height); dirty.current = false; onChange(''); };
  return h('div', { className: 'fxc-sig' },
    h('canvas', { ref, width: 360, height: 120, 'aria-label': label + ' signature', onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up }),
    !value && !dirty.current && h('span', { className: 'fxc-sig-hint' }, h(Icon, { n: 'pen', size: 14 }), ' Sign here'),
    value && h('button', { type: 'button', className: 'fxc-sig-clear', onClick: clear }, 'Clear signature'),
    stamp && !value && h('button', { type: 'button', className: 'fxc-sig-stamp', onClick: () => onChange(stamp) }, 'Use my stamp'));
}


/* ================= tables, top bar, sidebar tree ================= */
function dayKey(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
const fmtD = (iso) => (iso ? U.fmtDate(iso) : '');
const Tbl = (heads, rows, empty) => h('div', { className: 'fxc-tablewrap' }, h('table', { className: 'fxc-table' },
  h('thead', null, h('tr', null, heads.map((x, i) => h('th', { key: i, className: x && x.r ? 'r' : '' }, x && x.t !== undefined ? x.t : x)))),
  h('tbody', null, rows.length ? rows : h('tr', null, h('td', { colSpan: heads.length, className: 'fxc-empty' }, empty || 'No data')))));
const Sec = (title, note, body, extra, id) => h('section', { className: 'fxc-stack', id }, h('div', { className: 'fxc-row' }, h('div', null, h('h2', { className: 'fxc-h2' }, title), note && h('p', { className: 'fxc-sub' }, note)), extra), body);
const rowGo = (nav, id) => ({ className: 'click', tabIndex: 0, onClick: () => nav('/inspections/' + id), onKeyDown: (e) => { if (e.key === 'Enter') nav('/inspections/' + id); } });
const partsText = (i) => (i.lines.length ? i.lines.map((l) => l.partName + (l.lotNumber ? ' (' + l.lotNumber + ')' : '')).join(', ') : 'Parts not entered yet');
const resultText = (i) => { if (i.status !== 'complete') return ''; const p = i.lines.filter((l) => l.judgment === 'pass').length, r = i.lines.filter((l) => l.judgment === 'reject').length; return p + ' Pass / ' + r + ' Reject'; };

/* ---- small SVG charts for the dashboard ---- */
const COL = { pass: '#2d7a58', rej: '#c93b3b', wait: '#d98a1d', fin: '#2563eb', brand: '#c8502d', mute: '#9a8f88' };
const Donut = ({ parts, total }) => {
  const R = 52, C = 2 * Math.PI * R; let off = 0;
  return h('svg', { viewBox: '0 0 140 140', className: 'dp-donut', role: 'img', 'aria-label': 'Lots by status' },
    h('circle', { cx: 70, cy: 70, r: R, fill: 'none', stroke: 'rgb(var(--c-line))', strokeWidth: 16 }),
    total > 0 && parts.filter((x) => x.n > 0).map((x) => { const len = (x.n / total) * C, el = h('circle', { key: x.k, cx: 70, cy: 70, r: R, fill: 'none', stroke: x.c, strokeWidth: 16, strokeDasharray: len + ' ' + (C - len), strokeDashoffset: -off, transform: 'rotate(-90 70 70)' }); off += len; return el; }),
    h('text', { x: 70, y: 68, textAnchor: 'middle', className: 'dp-donut-n' }, total),
    h('text', { x: 70, y: 86, textAnchor: 'middle', className: 'dp-donut-l' }, 'receivings'));
};
const DayBars = ({ days }) => {
  const W = 640, H = 190, pad = 22, max = Math.max(4, ...days.map((x) => x.pass + x.rej)), bw = Math.min(34, (W - pad * 2) / days.length - 6);
  const step = (W - pad * 2) / days.length, yv = (v) => H - 26 - (v / max) * (H - 46);
  return h('svg', { viewBox: '0 0 ' + W + ' ' + H, className: 'dp-bars', role: 'img', 'aria-label': 'Parts accepted and rejected per day' },
    [0, 0.5, 1].map((f) => h('line', { key: f, x1: pad, x2: W - pad, y1: yv(max * f), y2: yv(max * f), stroke: 'rgb(var(--c-line))', strokeDasharray: f ? '3 4' : '' })),
    [0, 0.5, 1].map((f) => h('text', { key: 't' + f, x: 2, y: yv(max * f) + 4, className: 'dp-ax' }, Math.round(max * f))),
    days.map((x, i) => { const cx = pad + step * i + step / 2, hp = (x.pass / max) * (H - 46), hr = (x.rej / max) * (H - 46);
      return h('g', { key: x.k }, h('title', null, fmtD(x.k) + ': ' + x.pass + ' accepted, ' + x.rej + ' rejected'),
        h('rect', { x: cx - bw / 2, y: H - 26 - hp, width: bw, height: hp, fill: COL.pass, rx: 3 }),
        h('rect', { x: cx - bw / 2, y: H - 26 - hp - hr, width: bw, height: hr, fill: COL.rej, rx: 3 }),
        (days.length <= 14 || i % 3 === 0) && h('text', { x: cx, y: H - 8, textAnchor: 'middle', className: 'dp-ax' }, x.k.slice(8) + '/' + x.k.slice(5, 7))); }));
};
const HBar = ({ label, n, of, color, note }) => h('div', { className: 'dp-hb' },
  h('div', { className: 'dp-hb-top' }, h('span', null, label), h('b', null, note || n)),
  h('div', { className: 'dp-hb-track' }, h('div', { className: 'dp-hb-fill', style: { width: (of ? Math.max(of > 0 && n > 0 ? 3 : 0, (n / of) * 100) : 0) + '%', background: color } })));
const Panel = (title, sub, body, cls, action) => h('section', { className: 'dp-panel ' + (cls || '') },
  h('div', { className: 'dp-ph' }, h('div', null, h('h2', null, title), sub && h('p', null, sub)), action), body);

const STAGE_TXT = { draft: 'being keyed in', submitted: 'waiting for verification', verified: 'waiting for approval', approved: 'approved' };
// role-aware "what should I do now" strip at the top of the dashboard
const MyWork = function MyWork() {
  const { user } = useAuth();
  const ins = useStore((st) => st.inspections);
  const rows = useMemo(() => sheetRows(ins), [ins]);
  const hour = new Date().getHours();
  const hi = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const nm = ((user.name || user.username || '').split(' ')[0]) || '';
  const keyIn = rows.filter((r) => r.stage === 'draft' && (r.insp.status !== 'pending'));
  const back = rows.filter((r) => r.returned);
  const toVerify = rows.filter((r) => r.stage === 'submitted');
  const toApprove = rows.filter((r) => r.stage === 'verified');
  const waitIns = ins.filter((i) => lotStatus(i) === 'pending');
  const tiles = [];
  const role = user.role;
  if (role === 'inspector' || role === 'admin') {
    tiles.push({ n: waitIns.length, t: 'to inspect', d: 'Material waiting in Pending', to: '/inspections?status=pending', c: 'wait' });
    tiles.push({ n: back.length, t: 'returned to you', d: 'Fix and submit again', to: '/approvals', c: back.length ? 'rej' : '' });
    tiles.push({ n: keyIn.length - back.length < 0 ? 0 : keyIn.length - back.length, t: 'being keyed in', d: 'Continue where you stopped', to: '/inspections?status=pending', c: '' });
  }
  if (role === 'executive' || role === 'manager' || role === 'admin') tiles.push({ n: toVerify.length, t: 'to verify', d: 'Submitted by inspectors', to: '/approvals', c: 'fin' });
  if (role === 'manager' || role === 'admin') tiles.push({ n: toApprove.length, t: 'to approve', d: 'Verified by executive', to: '/approvals', c: 'pass' });
  const total = tiles.reduce((a, x) => a + x.n, 0);
  return h('div', { className: 'mw no-print' },
    h('div', { className: 'mw-hi' }, h('b', null, hi + (nm ? ', ' + nm : '')), h('span', null, total ? 'You have ' + total + ' thing' + (total === 1 ? '' : 's') + ' to do.' : 'You are all caught up.')),
    h('div', { className: 'mw-tiles' }, tiles.map((x) => h(RR.Link, { key: x.t, to: x.to, className: 'mw-tile ' + (x.n ? 'has ' : '') + x.c }, h('b', null, h(CountUp, { value: x.n })), h('span', null, x.t), h('small', null, x.d)))),
    h('button', { type: 'button', className: 'mw-search', onClick: () => window.dispatchEvent(new Event('iqc-open-search')) }, h(Icon, { n: 'search', size: 16 }), h('span', null, 'Find a part, lot, DO or supplier'), h('kbd', null, 'Ctrl K')));
};

export const DashboardTable = function DashboardTable() {
  const ins = useStore((s) => s.inspections);
  const catalog = useStore((s) => s.catalog);
  const nav = RR.useNavigate();
  const [range, setRange] = useState(14);
  const lines = ins.flatMap((i) => i.lines);
  const done = ins.filter((i) => i.status === 'complete');
  const rej = done.reduce((n, i) => n + i.lines.filter((l) => l.judgment === 'reject').length, 0);
  const st = useMemo(() => { const c = { pending: 0, progress: 0, finished: 0, complete: 0 }; ins.forEach((i) => { c[lotStatus(i)]++; }); return c; }, [ins]);
  const dl = useMemo(() => dueList(ins, catalog), [ins, catalog]);
  const att = useMemo(() => attentionRows(ins), [ins]);
  const late = dl.filter((x) => x.d.left < 0).length;
  const wait = useMemo(() => { const w = { v: 0, a: 0 }; lines.forEach((l) => { if (l.category === 'similar' || !l.sheet) return; const g = l.flow && l.flow.stage; if (g === 'submitted') w.v++; else if (g === 'verified') w.a++; }); return w; }, [lines]);
  const days = useMemo(() => {
    const m = new Map(), end = new Date(); end.setHours(0, 0, 0, 0);
    for (let i = range - 1; i >= 0; i--) { const d = new Date(end); d.setDate(d.getDate() - i); m.set(dayKey(d), { k: dayKey(d), pass: 0, rej: 0 }); }
    ins.forEach((i) => { if (i.status !== 'complete') return; const x = m.get((i.inspectedAt || i.dateReceived || '').slice(0, 10)); if (!x) return; i.lines.forEach((l) => { if (l.judgment === 'pass') x.pass++; else if (l.judgment === 'reject') x.rej++; }); });
    return Array.from(m.values());
  }, [ins, range]);
  const tp = days.reduce((a, x) => a + x.pass, 0), tr = days.reduce((a, x) => a + x.rej, 0);
  const sup = useMemo(() => { const m = new Map(); done.forEach((i) => i.lines.forEach((l) => { if (l.judgment !== 'pass' && l.judgment !== 'reject') return; const x = m.get(i.supplier) || { s: i.supplier, n: 0, r: 0 }; x.n++; if (l.judgment === 'reject') x.r++; m.set(i.supplier, x); })); return [...m.values()].sort((a, b) => b.r / b.n - a.r / a.n || b.n - a.n).slice(0, 5); }, [ins]);
  const go = (q) => () => nav('/inspections?status=' + q);
  const kpi = (label, v, cls, q) => h('button', { key: label, type: 'button', className: 'dp-kpi ' + cls, onClick: go(q) }, h('span', { className: 'dp-kl' }, label), h('span', { className: 'dp-kn' }, h(CountUp, { value: v })));
  return h('div', { className: 'space-y-5' },
    h(UI.PageTitle, { title: 'Dashboard', action: h(RR.Link, { to: '/inspections/new', className: 'fxc-btn fxc-btn-p' }, 'New receiving') }),
    h(BackupReminder),
    h(MyWork, null),
    h('div', { className: 'dp-kpis' },
      kpi('Received', ins.length, '', 'all'), kpi('Pending', st.pending + st.progress, 'k-wait', 'pending'), kpi('Finished inspection', st.finished, 'k-fin', 'finished'),
      kpi('Complete', st.complete, 'k-pass', 'complete'), kpi('Rejected parts', rej, 'k-rej', 'rejected')),
    att.length > 0 && Panel('Needs attention', att.length + ' checksheet' + (att.length === 1 ? '' : 's') + ' with an NG, On hold or Rejected result that is not closed yet.',
      h('ul', { className: 'dp-list dp-att' }, att.slice(0, 8).map((r) => { const sh = r.line.sheet || {}; const bits = [r.insp.supplier, 'DO ' + r.insp.doNumber, 'lot ' + (r.line.lotNumber || '-'), STAGE_TXT[r.stage]]; if (sh.holdQty) bits.push('hold ' + sh.holdQty); if (sh.rejectQty) bits.push('reject ' + sh.rejectQty); if (sh.scarNo) bits.push('SCAR ' + sh.scarNo);
        return h('li', { key: r.key, className: 'click', tabIndex: 0, onClick: () => nav('/inspections/' + r.insp.id + '/sheet/' + r.idx), onKeyDown: (e) => { if (e.key === 'Enter') nav('/inspections/' + r.insp.id + '/sheet/' + r.idx); } },
          h('div', null, h('b', null, r.line.partNumber + ' ' + r.line.partName), h('small', null, bits.join(' · '))), h('span', { className: 'apl-alert a-' + r.alert.kind }, r.alert.label)); })),
      'dp-att-panel', att.length > 8 && h(RR.Link, { to: '/approvals', className: 'fxc-link' }, 'View all ' + att.length)),
    h('div', { className: 'dp-grid' },
      Panel('Results by day', tp + tr ? tp + ' accepted, ' + tr + ' rejected (' + Math.round((tr / (tp + tr)) * 100) + '% rejected)' : 'No inspection results in this period.',
        h('div', null, h(DayBars, { days }), h('div', { className: 'dp-legend' }, h('span', null, h('i', { style: { background: COL.pass } }), 'Accepted'), h('span', null, h('i', { style: { background: COL.rej } }), 'Rejected'))), 'dp-8',
        h('div', { className: 'fxc-seg no-print' }, [7, 14, 30].map((r) => h('button', { key: r, type: 'button', className: range === r ? 'on' : '', onClick: () => setRange(r) }, r + 'd')))),
      Panel('Receivings by status', null, h('div', { className: 'dp-donutwrap' }, h(Donut, { total: ins.length, parts: [{ k: 'p', n: st.pending, c: COL.mute }, { k: 'i', n: st.progress, c: COL.wait }, { k: 'f', n: st.finished, c: COL.fin }, { k: 'c', n: st.complete, c: COL.pass }] }),
        h('ul', { className: 'dp-leg' }, [['Pending', st.pending, COL.mute], ['In progress', st.progress, COL.wait], ['Finished inspection', st.finished, COL.fin], ['Complete', st.complete, COL.pass]].map(([l, n, c]) => h('li', { key: l }, h('i', { style: { background: c } }), h('span', null, l), h('b', null, n))))), 'dp-4'),
      Panel('Inspection due', late ? late + ' overdue. Local suppliers: within 1 day. Overseas: within 3 days.' : 'Local suppliers: within 1 day. Overseas: within 3 days.',
        dl.length ? h('ul', { className: 'dp-list' }, dl.slice(0, 6).map((x) => h('li', { key: x.ins.id, className: 'click', tabIndex: 0, onClick: () => nav('/inspections/' + x.ins.id), onKeyDown: (e) => { if (e.key === 'Enter') nav('/inspections/' + x.ins.id); } },
          h('div', null, h('b', null, x.ins.supplier), h('small', null, x.ins.doNumber + ' · ' + REGION_LABEL[x.d.region] + ' · by ' + fmtD(x.d.due))), h('span', { className: 'fxc-pill ' + dueClass(x.d) }, dueText(x.d)))))
          : h('p', { className: 'dp-empty' }, 'Nothing is waiting for inspection.'), 'dp-7',
        dl.length > 6 && h(RR.Link, { to: '/inspections?status=pending', className: 'fxc-link' }, 'View all ' + dl.length)),
      Panel('Waiting for sign-off', null, h('div', { className: 'dp-wait' },
        h(RR.Link, { to: '/approvals', className: 'dp-wbox' }, h('b', null, wait.v), h('span', null, 'waiting for verification')),
        h(RR.Link, { to: '/approvals', className: 'dp-wbox' }, h('b', null, wait.a), h('span', null, 'waiting for approval'))), 'dp-5'),
      Panel('Rejection rate by supplier', 'Parts rejected out of parts inspected.', sup.length ? h('div', null, sup.map((x) => h(HBar, { key: x.s, label: x.s, n: x.r, of: x.n, color: x.r ? COL.rej : COL.pass, note: x.r + ' of ' + x.n + ' (' + Math.round((x.r / x.n) * 100) + '%)' }))) : h('p', { className: 'dp-empty' }, 'No finished inspections yet.'), 'dp-6'),
      Panel('Parts by lot category', null, h('div', null, ['new', 'similar', 'recheck'].map((c) => { const n = lines.filter((l) => l.category === c).length; return h(HBar, { key: c, label: U.CATEGORY_LABEL[c], n, of: lines.length, color: COL.brand, note: n + (lines.length ? ' (' + Math.round((n / lines.length) * 100) + '%)' : '') }); })), 'dp-6')),
    Panel('Latest receivings', null, Tbl(['Date received', 'Date inspected', 'Supplier', 'DO number', 'Model', 'Parts', 'Status'],
      ins.slice(0, 8).map((i) => h('tr', { key: i.id, ...rowGo(nav, i.id) }, h('td', null, fmtD(i.dateReceived)), h('td', null, i.inspectedAt ? fmtD(i.inspectedAt) : '-'), h('td', null, i.supplier), h('td', null, i.doNumber), h('td', null, i.model), h('td', { className: 'fxc-wrap' }, partsText(i)), h('td', null, h(UI.StatusBadge, { status: lotStatus(i) })))), 'Nothing received yet.'), 'dp-12',
      h(RR.Link, { to: '/inspections', className: 'fxc-link' }, 'View all')));
};

const packBtn = (list) => {
  const ids = list.filter((i) => approvedLines(i).length);
  const n = ids.reduce((a, i) => a + approvedLines(i).length, 0);
  if (!n) return null;
  return h('div', { className: 'no-print' }, h(RR.Link, { to: '/print/' + ids.map((i) => encodeURIComponent(i.id)).join(','), className: 'fxc-btn' }, h(Icon, { n: 'print', size: 16 }), ' Print all approved checksheets (' + n + ' from ' + ids.length + ' receiving' + (ids.length === 1 ? '' : 's') + ')'));
};
export const InspectionsTable = function InspectionsTable() {
  const ins = useStore((s) => s.inspections);
  const catalog = useStore((s) => s.catalog);
  const nav = RR.useNavigate(), loc = RR.useLocation();
  const param = new URLSearchParams(loc.search).get('status') || 'all';
  const [filter, setFilter] = useState(param);
  const [q, setQ] = useState('');
  useEffect(() => { setFilter(param); }, [param]);
  const list = ins.filter((i) => {
    if (filter === 'rejected') { if (!i.lines.some((l) => l.judgment === 'reject')) return false; }
    else if (filter === 'recheck') { if (!i.lines.some((l) => l.category === 'recheck')) return false; }
    else if (filter === 'pending') { if (!['pending', 'progress'].includes(lotStatus(i))) return false; }
    else if (filter !== 'all' && lotStatus(i) !== filter) return false;
    const s = q.trim().toLowerCase();
    return !s || [i.supplier, i.doNumber, i.model].concat(i.lines.flatMap((l) => [l.lotNumber, l.partName, l.partNumber])).some((v) => (v || '').toLowerCase().includes(s));
  });
  return h('div', { className: 'space-y-4' },
    h(UI.PageTitle, { title: 'Inspections', action: h(RR.Link, { to: '/inspections/new', className: 'fxc-btn fxc-btn-p' }, 'New receiving') }),
    h('div', { className: 'fxc-row' },
      h('input', { className: 'fxc-input fxc-search', value: q, onChange: (e) => setQ(e.target.value), placeholder: 'Search supplier, DO, part or lot number' }),
      h('div', { className: 'fxc-seg fxc-seg-n' }, ['all', 'pending', 'finished', 'complete', 'rejected', 'recheck'].map((f) => { const n = ins.filter((i) => f === 'all' ? true : f === 'rejected' ? i.lines.some((l) => l.judgment === 'reject') : f === 'recheck' ? i.lines.some((l) => l.category === 'recheck') : f === 'pending' ? ['pending', 'progress'].includes(lotStatus(i)) : lotStatus(i) === f).length; return h('button', { key: f, type: 'button', className: filter === f ? 'on' : '', onClick: () => setFilter(f) }, f, h('em', null, n)); }))),
    h('p', { className: 'fxc-sub' }, list.length, ' of ', ins.length),
    packBtn(list),
    Tbl(['Date received', 'Date inspected', 'Supplier', 'DO number', 'Model', 'Parts', 'Status', 'Result'],
      list.map((i) => h('tr', { key: i.id, ...rowGo(nav, i.id) }, h('td', null, fmtD(i.dateReceived)), h('td', null, i.inspectedAt ? fmtD(i.inspectedAt) : '-'), h('td', null, i.supplier), h('td', null, i.doNumber), h('td', null, i.model), h('td', { className: 'fxc-wrap' }, partsText(i)), h('td', null, h(UI.StatusBadge, { status: lotStatus(i) }), (() => { const d = dueInfo(i, catalog); return d ? h('span', { className: 'fxc-pill ' + dueClass(d), style: { marginLeft: 6 } }, dueText(d)) : null; })()), h('td', null, resultText(i)))), 'No match. Clear the search or filter.'));
};

export const Scorecard = function Scorecard({ results }) {
  const rows = useMemo(() => scorecardRows(results), [results]);
  if (!rows.length) return null;
  const months = lastMonths(6);
  return Sec('Supplier scorecard', 'Rejection rate per month for the last 6 months.', Tbl(['Supplier', { t: 'Lots', r: 1 }, { t: 'Accepted', r: 1 }, { t: 'Rejected', r: 1 }, { t: 'Rejection rate', r: 1 }].concat(months.map((m) => ({ t: MON[Number(m.slice(5)) - 1], r: 1 }))),
    rows.map((r) => h('tr', { key: r.supplier }, h('td', null, r.supplier), h('td', { className: 'r' }, r.total), h('td', { className: 'r' }, r.pass), h('td', { className: 'r' }, r.fail), h('td', { className: 'r fxc-rt' }, r.rate.toFixed(r.rate % 1 === 0 ? 0 : 1) + '%'),
      months.map((m) => { const x = r.months.get(m); return h('td', { key: m, className: 'r' }, x ? ((x.fail / (x.pass + x.fail)) * 100).toFixed(0) + '%' : '-'); })))));
};

export const TopBar = function TopBar() {
  const l = useLang();
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const loc = l === 'bm' ? 'ms-MY' : 'en-GB';
  return h('div', { className: 'fxc-top no-print' },
    h('div', { className: 'fxc-top-name' }, 'Sugihara Grand Industries Sdn. Bhd.', h('small', null, 'Incoming Quality Control (IQC)')),
    h('div', { className: 'fxc-top-clock', 'aria-live': 'off' },
      h('span', null, now.toLocaleDateString(loc, { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })),
      h('b', null, now.toLocaleTimeString(loc, { hour12: false }))),
    h('button', { type: 'button', className: 'cp-btn', onClick: () => window.dispatchEvent(new Event('iqc-open-search')), 'aria-label': 'Quick search' }, h(Icon, { n: 'search', size: 16 }), h('span', null, 'Search'), h('kbd', null, 'Ctrl K')),
    h(Breadcrumbs, null));
};

const NAV = [
  { to: '/', label: 'Dashboard', icon: 'home' },
  { to: '/approvals', label: 'Approvals', icon: 'key', approvals: true },
  { id: 'insp', label: 'Incoming inspection', icon: 'clip', kids: [['New receiving', '/inspections/new'], ['All inspections', '/inspections'], ['Pending', '/inspections?status=pending'], ['Rejected', '/inspections?status=rejected'], ['Lot check', '/lot-check']] },
  { to: '/archive', label: 'Records (approved)', icon: 'folder' },
  { id: 'rep', label: 'Reports', icon: 'bars', kids: [['Rejection reports', '/reports']] },
  { id: 'data', label: 'Master data', icon: 'db', kids: [['Catalog', '/catalog'], ['AQL table', '/aql']] },
];
// number of checksheets waiting for the logged-in person (shown on the Approvals menu item)
function useApprovalCount() {
  const { user } = useAuth();
  const ins = useStore((s) => s.inspections);
  return useMemo(() => (user ? countWaiting(ins, user.role) : 0), [ins, user]);
}
function useAlertCount() {
  const { user } = useAuth();
  const ins = useStore((s) => s.inspections);
  return useMemo(() => (user ? countAlerts(ins, user.role) : 0), [ins, user]);
}
function NavTree({ onGo }) {
  const loc = RR.useLocation();
  const apBadge = useApprovalCount();
  const alBadge = useAlertCount();
  const badge = useRecheckCount();
  const [open, setOpen] = useState(() => { try { return JSON.parse(LS.get('iqc-nav') || 'null') || { insp: true, rep: true, data: true }; } catch (e) { return { insp: true, rep: true, data: true }; } });
  const act = (to) => { const p = to.split('?'); return loc.pathname === p[0] && (p[1] ? loc.search === '?' + p[1] : !loc.search); };
  useEffect(() => { NAV.forEach((g) => { if (g.kids && g.kids.some((k) => act(k[1]))) setOpen((o) => (o[g.id] ? o : { ...o, [g.id]: true })); }); }, [loc.pathname, loc.search]);
  useEffect(() => { LS.set('iqc-nav', JSON.stringify(open)); }, [open]);
  return h('nav', { className: 'fxn' }, NAV.map((g) => {
    if (!g.kids) return h(RR.Link, { key: g.to, to: g.to, className: 'fxn-item' + (act(g.to) ? ' on' : ''), onClick: onGo }, h(Icon, { n: g.icon, size: 18 }), h('span', null, g.label), g.approvals && apBadge > 0 && h('span', { className: 'fx-badge' + (alBadge > 0 ? ' fx-badge-alert' : ''), title: alBadge > 0 ? alBadge + ' of them with an NG / On hold / Rejected result' : undefined }, (alBadge > 0 ? '\u26A0 ' : '') + apBadge));
    const has = g.kids.some((k) => act(k[1]));
    return h('div', { key: g.id, className: 'fxn-group' + (open[g.id] ? ' open' : '') + (has ? ' has' : '') },
      h('button', { type: 'button', className: 'fxn-head', 'aria-expanded': !!open[g.id], onClick: () => setOpen((o) => ({ ...o, [g.id]: !o[g.id] })) }, h(Icon, { n: g.icon, size: 18 }), h('span', null, g.label), h(Icon, { n: 'chev', size: 16 })),
      h('div', { className: 'fxn-kids' }, h('div', { className: 'fxn-in' }, g.kids.map((k, i) => h(RR.Link, { key: k[1], to: k[1], style: { '--i': i }, className: 'fxn-kid' + (act(k[1]) ? ' on' : ''), onClick: onGo }, h('span', null, k[0]), k[2] === 'badge' && badge > 0 && h('span', { className: 'fx-badge' }, badge))))));
  }));
}

export const MobileMenu = function MobileMenu() {
  const [o, setO] = useState(false);
  const loc = RR.useLocation();
  useEffect(() => { setO(false); }, [loc.pathname, loc.search]);
  return h(React.Fragment, null,
    h('button', { type: 'button', 'aria-label': 'Menu', className: 'fxc-hamb', onClick: () => setO(true) }, h(Icon, { n: 'menu', size: 22 })),
    o && h('div', { className: 'fxd no-print', onClick: () => setO(false) },
      h('div', { className: 'fxd-panel', onClick: (e) => e.stopPropagation() },
        h('div', { className: 'fxd-top' }, h('b', null, 'Sugihara Grand Industries Sdn. Bhd.'), h('button', { type: 'button', 'aria-label': 'Close', onClick: () => setO(false) }, h(Icon, { n: 'x', size: 20 }))),
        h(NavTree, { onGo: () => setO(false) }),
        h('div', { className: 'fxd-foot' }, h(RR.Link, { to: '/settings', className: 'fxn-item', onClick: () => setO(false) }, h('span', null, 'Settings'))))));
};


/* ================= inspection date, lot history, AQL table ================= */
export const InspectionDate = function InspectionDate({ insp }) {
  const onChange = (ev) => {
    const v = ev.target.value; if (!v) return;
    const s = useStore.getState();
    s.setup(insp.id, { inspectedAt: v });
    insp.lines.forEach((l) => { if (l.sheet) s.updateLine(insp.id, l.partNumber, { sheet: { ...l.sheet, dateInspected: v } }); });
  };
  return h('div', { className: 'fxc-card' },
    h('label', { className: 'fxc-lbl', htmlFor: 'fx-insp-date' }, 'Date inspected'),
    h('input', { id: 'fx-insp-date', type: 'date', className: 'fxc-input', style: { maxWidth: '14rem' }, value: insp.inspectedAt || U.today(), max: U.today(), onChange }),
    h('p', { className: 'fxc-sub', style: { marginTop: '.4rem' } }, 'Key in the day the lot was inspected. It shows in the lists, in Lot check and on checksheets already started.'));
};
export const LotLink = function LotLink({ lot }) {
  return h('button', { type: 'button', className: 'fxc-lotlink', title: 'Show every inspection with this lot', onClick: (ev) => { ev.stopPropagation(); window.dispatchEvent(new CustomEvent('iqc-lot', { detail: lot })); } }, 'Lot ' + lot);
};
function LotDialog({ lot, onClose }) {
  const ins = useStore((s) => s.inspections);
  const k = String(lot).trim().toLowerCase(), rows = [];
  ins.forEach((i) => i.lines.forEach((l) => { if (String(l.lotNumber || '').trim().toLowerCase() === k) rows.push({ i, l }); }));
  rows.sort((a, b) => (b.i.inspectedAt || b.i.dateReceived || '').localeCompare(a.i.inspectedAt || a.i.dateReceived || ''));
  return h('div', { className: 'fxc-modal no-print', onClick: onClose },
    h('div', { className: 'fxc-dialog fxc-wide', role: 'dialog', 'aria-label': 'Lot ' + lot, onClick: (ev) => ev.stopPropagation() },
      h('div', { className: 'fxc-row' }, h('div', null, h('h2', { className: 'fxc-h' }, 'Lot ' + lot), h('p', { className: 'fxc-sub' }, rows.length + ' inspection' + (rows.length === 1 ? '' : 's') + ' found')), h('button', { type: 'button', className: 'fxc-x', 'aria-label': 'Close', onClick: onClose }, h(Icon, { n: 'x', size: 18 }))),
      Tbl(['Date inspected', 'Date received', 'DO number', 'Supplier', 'Model', 'Part', 'Qty', 'Category', 'Result', ''],
        rows.map(({ i, l }, n) => h('tr', { key: i.id + '|' + n },
          h('td', null, i.inspectedAt ? fmtD(i.inspectedAt) : 'Pending'), h('td', null, fmtD(i.dateReceived)), h('td', null, i.doNumber), h('td', null, i.supplier), h('td', null, i.model),
          h('td', { className: 'fxc-wrap' }, l.partNumber + ' ' + l.partName), h('td', null, (l.qty || '-') + ' ' + (l.uom || '')), h('td', null, U.CATEGORY_LABEL[l.category] || l.category),
          h('td', null, l.judgment === 'pass' ? 'Pass' : l.judgment === 'reject' ? 'Reject' : '-'), h('td', null, h(RR.Link, { to: '/inspections/' + i.id, className: 'fxc-link', onClick: onClose }, 'Open')))))));
}

const LETTERS = 'ABCDEFGHJKLMNPQR';
export const AqlPage = function AqlPage() {
  const { user: me0 } = useAuth();
  const ro = me0.role !== 'admin';   // master data: only the admin edits the AQL table, everyone else can view
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const [d, setD] = useState(() => clone(AQL.getTables()));
  const [msg, setMsg] = useState(null);
  const [selAql, setSelAql] = useState('1.5');
  const [selMode, setSelMode] = useState('normal');
  const dirty = JSON.stringify(d) !== JSON.stringify(AQL.getTables());
  const set = (fn) => { setD((p) => { const c = clone(p); fn(c); return c; }); setMsg(null); };
  const In = (value, on, cls) => h('input', { disabled: ro, className: 'fxc-input fxt-in ' + (cls || ''), value: value === undefined ? '' : value, onChange: (ev) => on(ev.target.value) });
  const B = d.LOT_UPPER_BOUNDS;
  const check = () => {
    const b = B.map(Number);
    if (b.some((x) => !Number.isInteger(x) || x < 1) || b.some((x, i) => i && x <= b[i - 1])) return 'Lot size limits must be whole numbers that get larger down the table.';
    const lets = d.LEVEL_LETTERS.I.concat(d.LEVEL_LETTERS.S3);
    if (lets.some((x) => !x || LETTERS.indexOf(x) < 0)) return 'Code letters must be one of ' + LETTERS.split('').join(' ') + '.';
    if (Object.keys(d.LETTER_N).some((k) => !Number.isInteger(Number(d.LETTER_N[k])) || Number(d.LETTER_N[k]) < 1)) return 'Sample sizes must be whole numbers of 1 or more.';
    for (const [tn, TB] of [['normal', d.AQL_TABLE], ['tightened', d.AQL_TABLE_T]]) for (const k of Object.keys(TB)) {
      const t = TB[k];
      if (!t.plans[t.first]) return 'AQL ' + k + ' (' + tn + '): the first code letter must have a plan.';
      for (const L of Object.keys(t.plans)) {
        const p = t.plans[L], ac = Number(p[1]), re = Number(p[2]);
        if (LETTERS.indexOf(p[0]) < 0 || d.LETTER_N[p[0]] === undefined) return 'AQL ' + k + ' (' + tn + '), code letter ' + L + ': sample letter must be A to R.';
        if (!Number.isInteger(ac) || ac < 0 || !Number.isInteger(re) || re <= ac) return 'AQL ' + k + ' (' + tn + '), code letter ' + L + ': Re must be a whole number larger than Ac.';
      }
      for (const L of lets) { const eff = LETTERS.indexOf(L) < LETTERS.indexOf(t.first) ? t.first : L; if (!t.plans[eff]) return 'AQL ' + k + ' (' + tn + ') has no plan for code letter ' + L + '.'; }
    }
    return '';
  };
  const save = () => {
    const err = check(); if (err) { setMsg({ bad: true, t: err }); return; }
    const c = clone(d);
    c.LOT_UPPER_BOUNDS = c.LOT_UPPER_BOUNDS.map(Number);
    Object.keys(c.LETTER_N).forEach((k) => { c.LETTER_N[k] = Number(c.LETTER_N[k]); });
    ['AQL_TABLE', 'AQL_TABLE_T'].forEach((TN) => Object.keys(c[TN]).forEach((k) => Object.keys(c[TN][k].plans).forEach((L) => { const p = c[TN][k].plans[L]; c[TN][k].plans[L] = [p[0], Number(p[1]), Number(p[2])]; })));
    AQL.setTables(c); setD(clone(AQL.getTables())); setMsg({ t: 'Saved. Every checksheet now uses this table.' });
  };
  const reset = () => { if (!confirm('Put back the standard AQL table? Your edits will be lost.')) return; AQL.resetTables(); setD(clone(AQL.getTables())); setMsg({ t: 'Standard table restored.' }); };
  const lotRows = Array.from({ length: B.length + 1 }, (_, i) => h('tr', { key: i },
    h('td', null, i === 0 ? 1 : Number(B[i - 1]) + 1), h('td', null, i < B.length ? In(B[i], (v) => set((c) => { c.LOT_UPPER_BOUNDS[i] = v; })) : 'and over'),
    h('td', null, In(d.LEVEL_LETTERS.I[i], (v) => set((c) => { c.LEVEL_LETTERS.I[i] = v.toUpperCase().slice(0, 1); }), 'c')),
    h('td', null, In(d.LEVEL_LETTERS.S3[i], (v) => set((c) => { c.LEVEL_LETTERS.S3[i] = v.toUpperCase().slice(0, 1); }), 'c'))));
  return h('div', { className: 'space-y-6' + (ro ? ' aql-ro' : '') },
    h(UI.PageTitle, { title: 'AQL table', sub: ro ? 'Single sampling, normal and tightened inspection. View only: ask the admin to change it.' : 'Single sampling, normal and tightened inspection. Edit the values, then press Save.', action: h('div', { className: 'fxc-actions no-print' }, h('button', { type: 'button', className: 'fxc-btn', onClick: reset }, 'Reset to standard'), h('button', { type: 'button', className: 'fxc-btn', disabled: !dirty, onClick: () => { setD(clone(AQL.getTables())); setMsg(null); } }, 'Discard'), h('button', { type: 'button', className: 'fxc-btn fxc-btn-p', disabled: !dirty, onClick: save }, 'Save changes')) }),
    h('div', { className: 'fxc-note' }, h('div', { className: 'fxc-grow' }, h('b', null, 'Check before you save. '), 'Changes apply to every checksheet, including finished ones, the next time they are opened. Match these tables to your own standard (ISO 2859-1 / ANSI Z1.4).')),
    msg && h('div', { className: 'fxc-note', role: 'status', style: msg.bad ? { borderColor: 'rgb(201 59 59/.5)' } : { borderColor: 'rgb(45 122 88/.5)' } }, h('div', { className: 'fxc-grow' }, msg.t)),
    Sec('1. Lot size and code letter', 'The code letter for each lot size. Visual uses General Level I, dimensional uses Special Level S-3.', Tbl(['Lot size from', 'Lot size to', 'General Level I', 'Special S-3'], lotRows)),
    Sec('2. Sample size per code letter', 'Number of pieces to inspect (n). It is never more than the lot size.', Tbl(['Code letter', 'Sample size (n)'], LETTERS.split('').map((L) => h('tr', { key: L }, h('td', null, h('b', null, L)), h('td', null, In(d.LETTER_N[L], (v) => set((c) => { c.LETTER_N[L] = v; })))))))
    , Sec('3. Sampling plan: choose the AQL, then normal or tightened', 'Pick the AQL, then the type of sampling plan. The table for that choice opens below. Inspectors pick Normal or Tightened on each lot.',
      h('div', { className: 'space-y-4' },
      h('div', { className: 'aql-pick' },
        h('label', { className: 'fxc-sub' }, 'AQL ', h('select', { className: 'fxc-input aql-sel', value: selAql, onChange: (ev) => setSelAql(ev.target.value) }, Object.keys(d.AQL_TABLE).map((k) => h('option', { key: k, value: k }, k)))),
        h('div', { className: 'aql-types' }, [['normal', 'Normal sampling plan', 'Standard inspection'], ['tightened', 'Tightened sampling plan', 'Stricter Ac / Re, used after a problem']].map(([m, t, sub]) =>
          h('button', { key: m, type: 'button', className: 'aql-type' + (selMode === m ? ' on' : ''), 'aria-pressed': selMode === m, onClick: () => setSelMode(m) }, h('b', null, t), h('span', null, sub))))),
      (() => {
        const TN = selMode === 'tightened' ? 'AQL_TABLE_T' : 'AQL_TABLE', t = d[TN][selAql]; if (!t) return null;
        const planOf = (lvl, lot) => { let i = B.findIndex((x) => lot <= Number(x)); if (i < 0) i = B.length; let L = d.LEVEL_LETTERS[lvl][i]; if (LETTERS.indexOf(L) < LETTERS.indexOf(t.first)) L = t.first; const p = t.plans[L]; if (!p) return '-'; return Math.min(Number(d.LETTER_N[p[0]]), lot) + '  (Ac ' + p[1] + ' / Re ' + p[2] + ')'; };
        const lots = [5, 12, 20, 40, 70, 120, 200, 400, 800, 2000, 6000, 20000, 80000, 300000, 600000];
        return h('div', { className: 'space-y-4' },
          h('h3', { className: 'fxc-h2', style: { fontSize: '1rem' } }, (selMode === 'tightened' ? 'Tightened' : 'Normal') + ' sampling plan, AQL ' + selAql),
          Tbl(['Code letter', 'Sample letter used', 'Accept (Ac)', 'Reject (Re)'], Object.keys(t.plans).map((L) => { const p = t.plans[L]; const up = (i, v) => set((c) => { c[TN][selAql].plans[L][i] = i === 0 ? v.toUpperCase().slice(0, 1) : v; });
            return h('tr', { key: L }, h('td', null, h('b', null, L)), h('td', null, In(p[0], (v) => up(0, v), 'c')), h('td', null, In(p[1], (v) => up(1, v))), h('td', null, In(p[2], (v) => up(2, v)))); })),
          h('label', { className: 'fxc-sub' }, 'First code letter with a plan: ', In(t.first, (v) => set((c) => { c[TN][selAql].first = v.toUpperCase().slice(0, 1); }), 'c')),
          h('h3', { className: 'fxc-h2', style: { fontSize: '1rem' } }, 'What this means for a lot'),
          Tbl(['Lot size', 'General Level I (visual): sample', 'Special S-3 (dimensional): sample'], lots.map((lot) => h('tr', { key: lot }, h('td', null, lot), h('td', null, planOf('I', lot)), h('td', null, planOf('S3', lot))))));
      })())));
};

export { h, CountUp, recheckLots, BackupReminder, setTheme, getTheme, makeXlsx, NavTree };
// used by the login screen (pages/Login.jsx)
export { useTheme, useLang, setLang };
