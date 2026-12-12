/**
 * SamplingPlan.jsx - NORMAL OR TIGHTENED SAMPLING FOR ONE LOT, WITH THE 3-LOT TRACKER
 *
 * Shown on each lot that has a checksheet. The choice is saved on the lot (line.spec.sampling) and changes the sample size,
 * Ac and Re on the checksheet (tables: AQL table page). The first delivery under tightened starts a run of 3 consecutive lots
 * for that item; later deliveries of the same item are set to tightened automatically until the run is finished (lib/tightened.js).
 * The choice is locked once the checksheet is submitted.
 */
import { useStore } from '../store/useStore';
import { useAuth } from '../api/authContext';
import { trackerFor, describe, TIGHT_LOTS } from '../lib/tightened';
import { stageOf } from '../lib/approval';
import { cn } from '../lib/utils';

export default function SamplingPlan({ insp, line }) {
  const inspections = useStore((s) => s.inspections);
  const updateLine = useStore((s) => s.updateLine);
  const { user } = useAuth();
  if (!line.spec) return null;
  const mode = line.spec.sampling === 'tightened' ? 'tightened' : 'normal';
  const tr = trackerFor(inspections, insp.supplier, line.partNumber, insp.id);
  const info = describe(tr, mode);
  const locked = stageOf(line) !== 'draft' || !user || !['inspector', 'admin'].includes(user.role);
  const pick = (m) => { if (!locked && m !== mode) updateLine(insp.id, line.partNumber, { spec: { ...line.spec, sampling: m } }); };
  const lotNo = mode === 'tightened' ? tr.next : 0;

  return (
    <div className={cn('smp', mode === 'tightened' && 'tight')}>
      <div className="smp-row">
        <span className="smp-label">Sampling plan</span>
        <div className="smp-switch" role="group" aria-label="Sampling plan">
          <button type="button" className={mode === 'normal' ? 'on' : ''} onClick={() => pick('normal')} disabled={locked}>Normal</button>
          <button type="button" className={mode === 'tightened' ? 'on t' : ''} onClick={() => pick('tightened')} disabled={locked}>Tightened</button>
        </div>
        {mode === 'tightened' && (
          <span className="smp-dots" title={`Lot ${lotNo} of ${TIGHT_LOTS}`}>
            {Array.from({ length: TIGHT_LOTS }, (_, i) => <i key={i} className={i + 1 < lotNo ? 'done' : i + 1 === lotNo ? 'now' : ''} />)}
            <b>Lot {lotNo} of {TIGHT_LOTS}</b>
          </span>
        )}
      </div>
      {info && <div className={cn('smp-note', info.tone)}><b>{info.title}.</b> {info.text}</div>}
      {tr.state === 'running' && mode === 'tightened' && lotNo > 1 && <div className="smp-hint">Set automatically: the earlier delivery of this item was tightened.</div>}
    </div>
  );
}
