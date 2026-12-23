/**
 * ApprovalPanel.jsx - SIGN-OFF STEPS OF ONE CHECKSHEET (top of the checksheet page)
 *
 * Shows where the checksheet is:  Inspected -> Verified -> Approved  (who and when for each step), and
 * only the button that the logged-in person's role is allowed to use:
 *   inspector  : "Submit for verification"  (when the inspection is finished and signed)
 *   executive+ : "Verify and sign"          (or "Return to inspector" with a reason)
 *   manager+   : "Approve and sign"         (or "Return" with a reason)
 *   admin      : can also reopen an approved checksheet
 * The server checks the same rules again (backend/src/workflow.js), so this panel cannot be used to cheat.
 * Names come from the login account, they are not typed. Styles: styles/widgets.css (apv-*).
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, CornerUpLeft, Send } from 'lucide-react';
import { useAuth } from '../api/authContext';
import { useStore } from '../store/useStore';
import StampPicker from './StampPicker';
import { fmtDate, aqlLotSize } from '../lib/utils';
import { today } from '../lib/utils';
import { STAGE_LABEL, canReturn, historyOf, lastBy, nextAction, returnedNote, stageOf } from '../lib/approval';
import { btnGhost, btnPrimary, inputCls } from './styles';
import '../styles/widgets.css';

const STEPS = [['submitted', 'Inspected'], ['verified', 'Verified'], ['approved', 'Approved']];
const RANK = { draft: 0, submitted: 1, verified: 2, approved: 3 };
const fmt = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' }); };

export default function ApprovalPanel({ insp, line, sheet, ready }) {
  const { user } = useAuth();
  const updateLine = useStore((s) => s.updateLine);
  const stage = stageOf(line);
  const action = nextAction(user.role, line);
  const [note, setNote] = useState('');
  const [returning, setReturning] = useState(false);
  const [msg, setMsg] = useState('');
  const [confirming, setConfirming] = useState(false);
  const nav = useNavigate();
  const [done, setDone] = useState(null);   // pop-up shown after verify / approve
  const me = user.name || user.username;
  const back = returnedNote(line);

  const stamp = (to, extraSheet, noteText) => {
    const entry = { stage: to, by: user.username, name: me, at: new Date().toISOString(), ...(noteText ? { note: noteText } : {}) };
    updateLine(insp.id, line.partNumber, { sheet: { ...sheet, ...extraSheet }, flow: { stage: to, history: [...historyOf(line), entry] } });
    setNote(''); setReturning(false); setMsg('');
  };

  const go = () => {
    setMsg('');
    if (action === 'submit') {
      if (!ready) return setMsg('Finish the inspection first: every required piece and measurement must be keyed in.');
      if (!user.stamp) return setMsg('Choose your stamp first (button under your name), then submit.');
      return setConfirming(true);   // the real submit happens after the person confirms (doSubmit)
    }
    const own = action === 'verify' ? lastBy(line, 'submitted') : lastBy(line, 'verified');
    if (user.role !== 'admin' && own && own.by === user.username) return setMsg(action === 'verify' ? 'You submitted this checksheet, so another person must verify it.' : 'You verified this checksheet, so another person must approve it.');
    if (!user.stamp) return setMsg('Choose your stamp first (button under your name), then ' + (action === 'verify' ? 'verify.' : 'approve.'));
    if (action === 'verify') {
      stamp('verified', { verifiedBy: { name: me, date: today(), sig: user.stamp } });
      return setDone({ title: 'This receiving is verified', text: `${line.partNumber} lot ${line.lotNumber} is verified. It now needs approval from the manager.` });
    }
    stamp('approved', { approvedBy: { name: me, date: today(), sig: user.stamp } });
    return setDone({ title: 'This receiving is approved', text: `${line.partNumber} lot ${line.lotNumber} is approved. The inspection is complete.` });
  };

  const doSubmit = () => {
    setConfirming(false);
    // name = full name of the account, date = inspection date of this checksheet, signature = the user's stamp
    stamp('submitted', { checkedBy: { name: me, date: sheet.dateInspected || today(), sig: user.stamp } });
    // go on to the next part, or to the results page (where "Finish inspection" is) when no part is left
    // several parts in one receiving: go on to the next part that still needs its checksheet
    const lines = insp.lines || [];
    const me0 = lines.findIndex((l) => l.partNumber === line.partNumber);
    const order = [...lines.keys()].filter((k) => k !== me0).sort((a, b) => ((a - me0 + lines.length) % lines.length) - ((b - me0 + lines.length) % lines.length));
    const next = order.find((k) => { const l = lines[k]; return l.category !== 'similar' && l.sheet && stageOf(l) === 'draft' && Number(l.qty) > 0 && aqlLotSize(l).value >= 1; });
    if (next !== undefined) nav(`/inspections/${insp.id}/sheet/${next}`, { state: { prevSubmitted: line.partNumber } });
    else nav(`/inspections/${insp.id}`, { state: { justSubmitted: line.partNumber } });
  };

  const sendBack = () => {
    if (!note.trim()) return setMsg('Write the reason for returning it.');
    stamp('draft', { verifiedBy: { name: '', date: '' }, approvedBy: { name: '', date: '' } }, note.trim());
  };

  const label = { submit: 'Submit for verification', verify: 'Verify and sign', approve: 'Approve and sign' }[action];
  const waiting = !action && stage !== 'draft' && stage !== 'approved';
  const waitText = stage === 'submitted' ? 'An executive (or above) must verify it next.' : 'A manager (or above) must approve it next.';

  return (
    <section className="apv no-print" aria-label="Sign-off">
      <ol className="apv-steps">
        {STEPS.map(([key, name]) => {
          const done = RANK[stage] >= RANK[key];
          const e = lastBy(line, key);
          return (
            <li key={key} className={'apv-step' + (done ? ' done' : '') + (RANK[stage] + 1 === RANK[key] ? ' now' : '')}>
              <span className="apv-dot">{done ? <Check size={14} /> : RANK[key]}</span>
              <span className="apv-txt"><b>{name}</b><small>{done && e ? `${e.name || e.by} · ${fmt(e.at)}` : RANK[stage] + 1 === RANK[key] ? 'Next' : 'Not yet'}</small></span>
            </li>
          );
        })}
      </ol>

      <div className="apv-state"><b>{STAGE_LABEL[stage]}</b>{waiting && <span> {waitText}</span>}{stage === 'approved' && <span> This checksheet is locked.</span>}</div>

      {back && <div className="apv-returned" role="status"><CornerUpLeft size={15} /><span><b>Returned by {back.name || back.by}:</b> {back.note}</span></div>}
      {stage === 'draft' && !action && <p className="apv-note">Only an inspector can key in this checksheet. It will appear here for sign-off once submitted.</p>}

      {action && (
        <div className="apv-sign">
          <StampPicker
            title={{ submit: 'Checked by', verify: 'Verified by', approve: 'Approved by' }[action]}
            role={{ submit: 'Quality inspector', verify: 'Executive', approve: 'Manager' }[action]}
            date={fmtDate(action === 'submit' ? (sheet.dateInspected || today()) : today())} />
          <p className="apv-note">Your name comes from Users{action === 'submit' ? ', the date is the inspection date' : ', the date is today'}, and your stamp is added automatically. Nothing to sign by hand.</p>
        </div>
      )}

      {done && (
        <div className="confirm-back" role="dialog" aria-modal="true" aria-label={done.title}>
          <div className="confirm-box">
            <h3>{done.title}</h3>
            <p>{done.text}</p>
            <div className="confirm-btns">
              <button type="button" className={btnPrimary} onClick={() => setDone(null)}>OK</button>
            </div>
          </div>
        </div>
      )}

      {confirming && (
        <div className="confirm-back" role="dialog" aria-modal="true" aria-label="Submit for verification">
          <div className="confirm-box">
            <h3>Submit for verification?</h3>
            <p><b>Warning:</b> after you submit, you cannot take it back or edit this checksheet. Only an executive or manager can return it to you.</p>
            <div className="confirm-btns">
              <button type="button" className={btnGhost} onClick={() => setConfirming(false)}>Cancel</button>
              <button type="button" className={btnPrimary} onClick={doSubmit}>Continue</button>
            </div>
          </div>
        </div>
      )}

      {msg && <div className="apv-msg" role="alert">{msg}</div>}

      {(action || canReturn(user.role, line)) && (
        <div className="apv-actions">
          {action === 'submit' && !ready && <p className="apv-note" style={{ width: '100%' }}>The Submit button unlocks when every piece and measurement is keyed in.</p>}
          {action && <button type="button" className={btnPrimary} onClick={go} disabled={action === 'submit' && !ready} style={action === 'submit' && !ready ? { opacity: .5, cursor: 'not-allowed' } : undefined}>{action === 'submit' ? <Send size={16} /> : <Check size={16} />} {label}</button>}
          {canReturn(user.role, line) && !returning && <button type="button" className={btnGhost} onClick={() => setReturning(true)}><CornerUpLeft size={16} /> {stage === 'approved' ? 'Reopen' : 'Return to inspector'}</button>}
        </div>
      )}
      {returning && (
        <div className="apv-return">
          <textarea className={inputCls + ' apv-ta'} rows={3} placeholder="Reason (the inspector will see this)" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="apv-actions">
            <button type="button" className={btnPrimary} onClick={sendBack}>Send back</button>
            <button type="button" className={btnGhost} onClick={() => { setReturning(false); setMsg(''); }}>Cancel</button>
          </div>
        </div>
      )}
    </section>
  );
}
