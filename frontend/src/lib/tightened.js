/**
 * tightened.js - TIGHTENED SAMPLING TRACKER (per supplier + part number)
 *
 * The inspector chooses Normal or Tightened on each lot (kept on the line as line.spec.sampling).
 * When Tightened is used the portal keeps count: the FIRST delivery under tightened is lot 1 of 3, and the next deliveries
 * of the same item are tightened by default until 3 consecutive lots have been inspected under tightened.
 * A lot inspected as Normal ends the run. Lots that were passed automatically (Similar lot, no checksheet) are not counted.
 *
 *   trackerFor(inspections, supplier, partNumber, exceptInspectionId)
 *     -> { run, next, state: 'none' | 'running' | 'done', defaultMode: 'normal' | 'tightened' }
 *        run  = tightened lots already inspected in the current run (0 to 3)
 *        next = which lot of the run a tightened lot would be (1 to 3)
 */
export const TIGHT_LOTS = 3;

const whenOf = (i) => String(i.inspectedAt || i.dateReceived || '').slice(0, 10);

export function trackerFor(inspections, supplier, partNumber, exceptId) {
  const lots = [];
  (inspections || []).forEach((i, idx) => {
    if (i.id === exceptId || i.supplier !== supplier) return;
    (i.lines || []).forEach((l) => { if (l.partNumber === partNumber && l.spec) lots.push({ when: whenOf(i), idx, tight: l.spec.sampling === 'tightened' }); });
  });
  lots.sort((a, b) => (a.when < b.when ? -1 : a.when > b.when ? 1 : b.idx - a.idx));   // oldest first; the list itself is newest first
  let run = 0;
  for (const l of lots) run = l.tight ? (run >= 1 && run < TIGHT_LOTS ? run + 1 : 1) : 0;
  const running = run >= 1 && run < TIGHT_LOTS;
  return { run, next: running ? run + 1 : 1, state: running ? 'running' : run >= TIGHT_LOTS ? 'done' : 'none', defaultMode: running ? 'tightened' : 'normal' };
}

// what to tell the inspector about the lot he or she is looking at
export function describe(tracker, mode) {
  if (mode === 'tightened') {
    if (tracker.next === 1) return { tone: 'warn', lot: 1, title: 'Tightened sampling started: first delivery', text: `This is the first delivery of this item under tightened sampling. Keep tightened for ${TIGHT_LOTS} consecutive lots (lot 1 of ${TIGHT_LOTS}).` };
    return { tone: 'warn', lot: tracker.next, title: `Tightened sampling: lot ${tracker.next} of ${TIGHT_LOTS}`, text: tracker.next === TIGHT_LOTS ? 'This is the last lot of the tightened run. After it the item can return to normal sampling.' : `Tightened must continue until ${TIGHT_LOTS} consecutive lots are done.` };
  }
  if (tracker.state === 'running') return { tone: 'bad', lot: 0, title: 'Tightened is still running for this item', text: `Lot ${tracker.next} of ${TIGHT_LOTS} should be inspected under tightened. Use Normal only if it is approved.` };
  if (tracker.state === 'done') return { tone: 'ok', lot: 0, title: 'Tightened completed', text: `${TIGHT_LOTS} consecutive tightened lots are done. This item is back to normal sampling.` };
  return null;
}
