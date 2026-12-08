/**
 * ApprGrid.jsx - APPEARANCE GRID KEY-IN (backing material)
 *
 * The same grid as the dimensional table of the child part, but each box takes text or a value instead of a measurement,
 * and the inspector chooses the grid's judgement (OK / NG). The checkpoints, specifications and tools come from the part's spec (set in Catalog).
 */
import { cn } from '../lib/utils';
import { btnGhost, panel } from './styles';
import { JudgeBadge } from './ui';


export default function ApprGrid({ spec, sheet, visual, lotQty, onChange }) {
  const a = visual.appr;
  if (!a) return null;
  const rows = a.rows;
  const get = (i, j) => sheet.appr?.[i]?.[j] ?? '';
  const set = (i, j, v) => {
    const row = [...(sheet.appr?.[i] ?? [])];
    row[j] = v;
    onChange({ appr: { ...(sheet.appr ?? {}), [i]: row } });
  };
  // Enter moves to the next box to the right, then to the first box of the next row
  const onKey = (e, i, j) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const last = j + 1 >= a.n;
    const next = document.querySelector(`[data-appr="${last ? i + 1 : i}-${last ? 0 : j + 1}"]`);
    if (next) { next.focus(); next.select(); }
  };
  const clear = () => { if (window.confirm('Clear the visual checkpoint grid?')) onChange({ appr: {}, apprJudge: '' }); };
  const pick = (v) => onChange({ apprJudge: sheet.apprJudge === v ? '' : v });
  return (
    <section className={cn(panel, 'overflow-hidden')}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line bg-paper px-4 py-3">
        <div>
          <h3 className="font-cond text-xl font-bold leading-tight">Visual checkpoint</h3>
          <div className="text-sm text-mute">Frequency per supplier lot: type the value or text for each sample, then choose the judgement. Press Enter to jump to the next box.</div>
        </div>
        {a.plan && (
          <div className="flex flex-wrap gap-x-4 gap-y-0.5 rounded-md border border-line bg-white px-3 py-1.5 text-sm">
            <span>Lot size <b>{lotQty}</b></span>
            <span>Sample (n) <b className="text-brand">{a.plan.n}</b></span>
            <span>Ac <b>{a.plan.ac}</b></span>
            <span>Re <b>{a.plan.re}</b></span>
          </div>
        )}
      </div>
      {a.n > 0 ? (
        <>
          <div className="overflow-x-auto p-2">
            <table className="min-w-full border-collapse">
              <thead>
                <tr className="bg-paper text-xs text-mute">
                  <th className="sticky left-0 z-[1] bg-paper p-2 text-left font-medium min-w-[200px]">Checkpoint</th>
                  {Array.from({ length: a.n }, (_, j) => <th key={j} className="p-2 font-medium min-w-[76px]">{j + 1}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className="border-t border-line">
                    <td className="sticky left-0 z-[1] bg-white p-2 align-top">
                      <div className="font-semibold text-sm">{i + 1}. {r.checkpoint || 'Appearance'}</div>
                      <div className="text-xs text-mute">{r.spec}</div>
                      {r.tool && <div className="text-xs text-mute">Tool: {r.tool}</div>}
                    </td>
                    {Array.from({ length: a.n }, (_, j) => (
                      <td key={j} className="p-1 align-middle">
                        <input
                          data-appr={`${i}-${j}`}
                          aria-label={`${r.spec || r.checkpoint} sample ${j + 1}`}
                          className="h-10 w-full min-w-[68px] px-1 text-center rounded-md border border-line bg-white text-sm text-ink"
                          value={get(i, j)}
                          onChange={(e) => set(i, j, e.target.value)}
                          onKeyDown={(e) => onKey(e, i, j)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="m-4 mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md bg-paper px-3 py-2 text-sm">
            <span className="text-mute">{a.inspected} of {a.n} samples filled in</span>
            <span className="inline-flex flex-wrap items-center gap-2 font-medium">
              Judgement (OK/NG)
              <button type="button" onClick={() => pick('OK')} className={cn('h-9 px-3 rounded-md border text-sm font-semibold', sheet.apprJudge === 'OK' ? 'bg-pass border-pass text-white' : 'border-line bg-white')}>OK</button>
              <button type="button" onClick={() => pick('NG')} className={cn('h-9 px-3 rounded-md border text-sm font-semibold', sheet.apprJudge === 'NG' ? 'bg-reject border-reject text-white' : 'border-line bg-white')}>NG</button>
              <JudgeBadge value={a.judgement} />
              <button type="button" className={cn(btnGhost, 'h-8 px-2 text-xs text-mute')} onClick={clear}>Clear grid</button>
            </span>
          </div>
        </>
      ) : <p className="p-4 text-sm text-mute">Waiting for the lot quantity.</p>}
    </section>
  );
}
