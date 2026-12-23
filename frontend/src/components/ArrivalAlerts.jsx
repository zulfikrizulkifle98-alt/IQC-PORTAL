/**
 * ArrivalAlerts - pop-up in the portal when new material has arrived.
 *
 * Fires when a receiving appears that THIS browser did not create: a Logkeeper entry from the
 * receiving staff's phone, or a "New receiving" made by a colleague. The list refreshes from the
 * server every 10 seconds, so the pop-up shows within about 10 seconds.
 * It also catches up on login: anything that arrived while you were away (still pending, logged in
 * the last 3 days) is shown once. Ids already seen are remembered on this browser, so nothing
 * pops up twice. Your own new receivings never pop up for you.
 */
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Package, X } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useAuth } from '../api/authContext';
import { isApplyingRemote } from '../api/sync';
import { playChime } from '../lib/alertSound';
import { sheetRows, waitingFor, lastBy } from '../lib/approval';

const MAX_SEEN = 600;
const RECENT_MS = 3 * 24 * 3600 * 1000;

const isRecent = (d) => {
  const t = d.loggedAt ? Date.parse(d.loggedAt) : Date.parse(d.dateReceived);
  return !isNaN(t) && Date.now() - t < RECENT_MS;
};

export default function ArrivalAlerts() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [items, setItems] = useState([]);
  const seen = useRef(null);
  const key = 'iqc-seen-' + ((user && (user.id || user.username)) || 'x');

  const save = () => { try { localStorage.setItem(key, JSON.stringify([...seen.current].slice(-MAX_SEEN))); } catch (e) { /* ignore */ } };

  useEffect(() => {
    if (!user) return undefined;
    seen.current = null;
    const handle = (list, initial) => {
      if (!list.length && !seen.current) return;
      if (!seen.current) {
        let stored = null;
        try { stored = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { stored = null; }
        if (!stored) { seen.current = new Set(list.map((i) => i.id)); save(); return; } // first time on this browser: no flood
        seen.current = new Set(stored);
      }
      const fresh = list.filter((i) => !seen.current.has(i.id));
      if (!fresh.length) return;
      const remote = initial || isApplyingRemote();
      fresh.forEach((i) => seen.current.add(i.id));
      save();
      // your own new receivings are remembered but never pop up for you
      const worth = fresh.filter((i) => i.status === 'pending' && !(i.lines && i.lines.length) && isRecent(i));
      if (!remote) return;
      if (!worth.length) return;
      playChime();
      setItems((cur) => [...worth.map((i) => ({ id: i.id, supplier: i.supplier, doNumber: i.doNumber, from: i.source === 'logkeeper' ? 'Logkeeper' : 'New receiving', at: Date.now() })), ...cur].slice(0, 6));
    };
    handle(useStore.getState().inspections, true);
    let last = useStore.getState().inspections;
    const un = useStore.subscribe((s) => { if (s.inspections !== last) { last = s.inspections; handle(s.inspections); } });
    return un;
  }, [user && (user.id || user.username)]);

  // NG / On hold / Rejected sheets that now wait for THIS person's signature (executive, manager, admin)
  useEffect(() => {
    if (!user) return undefined;
    const akey = 'iqc-seen-alert-' + ((user && (user.id || user.username)) || 'x');
    let aseen = null;
    const handle = (list, initial) => {
      if (!list.length) return;
      if (!aseen) { try { aseen = new Set(JSON.parse(localStorage.getItem(akey) || '[]')); } catch (e) { aseen = new Set(); } }
      const rows = sheetRows(list).filter((r) => r.alert && waitingFor(user.role, r));
      const fresh = rows.filter((r) => !aseen.has(r.key + '|' + r.stage + '|' + r.alert.kind));
      if (!fresh.length) return;
      const remote = initial || isApplyingRemote();
      fresh.forEach((r) => aseen.add(r.key + '|' + r.stage + '|' + r.alert.kind));
      try { localStorage.setItem(akey, JSON.stringify([...aseen].slice(-MAX_SEEN))); } catch (e) { /* ignore */ }
      if (!remote) return;
      playChime();
      const mk = (r) => ({ id: 'a' + r.key + r.stage, type: 'alert', kind: r.alert.kind, title: r.alert.label + ' result: your action needed', supplier: r.insp.supplier, doNumber: r.insp.doNumber, from: r.line.partNumber + ' ' + r.line.partName + ' · lot ' + (r.line.lotNumber || '-'), to: '/inspections/' + encodeURIComponent(r.insp.id) + '/sheet/' + r.idx, at: Date.now() });
      const add = fresh.length > 3
        ? [{ id: 'asum' + Date.now(), type: 'alert', kind: 'ng', title: fresh.length + ' checksheets with NG / On hold / Rejected', supplier: 'Open Approvals', doNumber: '', from: 'They are marked at the top of the list', to: '/approvals', at: Date.now() }]
        : fresh.map(mk);
      setItems((cur) => [...add, ...cur].slice(0, 6));
    };
    handle(useStore.getState().inspections, true);
    let last = useStore.getState().inspections;
    return useStore.subscribe((s) => { if (s.inspections !== last) { last = s.inspections; handle(s.inspections); } });
  }, [user && (user.id || user.username), user && user.role]);

  // The inspector is told when a checksheet he/she submitted has been APPROVED by the manager
  useEffect(() => {
    if (!user || (user.role !== 'inspector' && user.role !== 'admin')) return undefined;
    const akey = 'iqc-seen-approved-' + (user.id || user.username);
    let aseen = null;
    const handle = (list, initial) => {
      if (!list.length) return;
      if (!aseen) {
        let stored = null;
        try { stored = JSON.parse(localStorage.getItem(akey) || 'null'); } catch (e) { stored = null; }
        if (!stored) { aseen = new Set(sheetRows(list).filter((r) => r.stage === 'approved').map((r) => r.key)); try { localStorage.setItem(akey, JSON.stringify([...aseen])); } catch (e) { /* ignore */ } return; } // first time: no flood
        aseen = new Set(stored);
      }
      const mine = (r) => { const sub = lastBy(r.line, 'submitted'); return user.role === 'admin' || (sub && sub.by === user.username); };
      const fresh = sheetRows(list).filter((r) => r.stage === 'approved' && !aseen.has(r.key) && mine(r));
      sheetRows(list).filter((r) => r.stage === 'approved').forEach((r) => aseen.add(r.key));
      try { localStorage.setItem(akey, JSON.stringify([...aseen].slice(-MAX_SEEN))); } catch (e) { /* ignore */ }
      if (!fresh.length) return;
      if (!(initial || isApplyingRemote())) return;
      playChime();
      const mk = (r) => ({ id: 'ok' + r.key + Date.now(), type: 'approved', title: 'Checksheet approved', supplier: r.insp.supplier, doNumber: r.insp.doNumber, from: r.line.partNumber + ' ' + r.line.partName + ' · lot ' + (r.line.lotNumber || '-'), to: '/inspections/' + encodeURIComponent(r.insp.id) + '/sheet/' + r.idx, at: Date.now() });
      setItems((cur) => [...fresh.slice(0, 4).map(mk), ...cur].slice(0, 6));
    };
    handle(useStore.getState().inspections, true);
    let last = useStore.getState().inspections;
    return useStore.subscribe((s) => { if (s.inspections !== last) { last = s.inspections; handle(s.inspections); } });
  }, [user && (user.id || user.username), user && user.role]);

  useEffect(() => {
    if (!items.length) return undefined;
    const t = setTimeout(() => setItems((cur) => cur.filter((x) => Date.now() - x.at < 60000)), 61000);
    return () => clearTimeout(t);
  }, [items]);

  if (!items.length) return null;
  const close = (id) => setItems((cur) => cur.filter((x) => x.id !== id));
  return (
    <div className="arr-wrap no-print" role="status" aria-live="polite">
      {items.map((x) => (
        <div className={'arr-pop' + (x.type === 'alert' ? ' alert-' + x.kind : x.type === 'approved' ? ' alert-approved' : '')} key={x.id}>
          <div className="arr-ico">{x.type === 'alert' ? <AlertTriangle size={20} /> : x.type === 'approved' ? <CheckCircle2 size={20} /> : <Package size={20} />}</div>
          <div className="arr-body">
            <div className="arr-t">{x.type === 'alert' || x.type === 'approved' ? x.title : 'Material arrived'}</div>
            <div className="arr-s"><b>{x.supplier || 'Supplier'}</b>{x.doNumber ? ' · DO ' + x.doNumber : ''}</div>
            <div className="arr-f">{x.type === 'alert' || x.type === 'approved' ? x.from : x.from + ' · ready for inspection'}</div>
            <div className="arr-act">
              <button type="button" className="arr-open" onClick={() => { close(x.id); nav(x.to || '/inspections/' + encodeURIComponent(x.id)); }}>Open</button>
              <button type="button" className="arr-dis" onClick={() => close(x.id)}>Dismiss</button>
            </div>
          </div>
          <button type="button" className="arr-x" aria-label="Dismiss" onClick={() => close(x.id)}><X size={15} /></button>
        </div>
      ))}
      {items.length > 1 && <button type="button" className="arr-all" onClick={() => setItems([])}>Dismiss all</button>}
    </div>
  );
}
