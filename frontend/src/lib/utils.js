/**
 * utils.js - SMALL HELPERS AND LOT RULES
 *
 * Date formatting, ids, class-name joiner, label texts and UOM lists.
 * Important business rules live here: lotHistory, suggestCategory (New / Similar / Recheck after 3 months),
 * recheckDate and aqlLotSize (converts the received quantity into the AQL lot size).
 */


const cn = (...c) => c.filter(Boolean).join(' ');

const uid = () => Math.random().toString(36).slice(2, 10);

const today = () => {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const fmtDate = (s) => (s instanceof Date ? s : new Date(s.length === 10 ? s + 'T00:00:00' : s)).toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
});

export const statusLabel = {
    pending: 'Pending',
    complete: 'Complete',
    progress: 'In progress',
    finished: 'Finished inspection',
};
export const CATEGORY_LABEL = {
    new: 'New lot',
    similar: 'Similar lot',
    recheck: 'Recheck lot',
};
export const CATEGORY_NOTE = {
    new: 'Full inspection. This lot has not been received for this part before.',
    similar: 'Auto pass. No inspection needed.',
    recheck: 'Inspect again. The last inspection was 3 months ago or more.',
};
export const RECEIVE_UOMS = ['KG', 'MTR', 'G', 'L', 'PCS', 'BAG', 'BALE', 'CONE', 'BOX', 'ROLL', 'SET', 'PACK'];
export const AQL_UOMS = ['PCS', 'BAG', 'BALE', 'CONE', 'BOX'];
export const NA_LOT = 'N/A';
const isNaLot = (lot) => lot.trim().toUpperCase() === NA_LOT;

// Earlier receivings of the same lot number, matched on supplier + model + part number
// (other models or parts may share a lot number). Newest first.
function lotHistory(list, lot, supplier, model, partNumber, selfId = '') {
    if ((0, isNaLot)(lot))
        return []; // no lot number, nothing to match
    const key = lot.trim().toLowerCase();
    const out = [];
    list.forEach((i) => {
        if (i.id === selfId || i.supplier !== supplier || i.model !== model)
            return;
        i.lines.forEach((l) => {
            if (l.partNumber !== partNumber || l.lotNumber.trim().toLowerCase() !== key)
                return;
            out.push({
                date: i.inspectedAt ?? i.dateReceived,
                doNumber: i.doNumber,
                category: l.category,
                judgment: i.status === 'complete' ? l.judgment : null,
                status: i.status,
            });
        });
    });
    return out.sort((a, b) => b.date.localeCompare(a.date));
}
const recheckDate = (last) => {
    const d = new Date(last + 'T00:00:00');
    d.setMonth(d.getMonth() + 3);
    return d;
};

// New = never received. Similar = received before. Recheck = 3+ months since the last real inspection.
// Similar lots are auto-passed, so they do not restart the 3 month clock.
function suggestCategory(list, lot, selfId, supplier, model, partNumber) {
    const h = lotHistory(list, lot, supplier, model, partNumber, selfId);
    if (h.length === 0)
        return { category: 'new', last: null };
    const real = h.filter((e) => e.category !== 'similar');
    const last = (real.length > 0 ? real : h)[0].date;
    return { category: (0, recheckDate)(last) <= new Date() ? 'recheck' : 'similar', last };
}
// Lot size for AQL is counted in the AQL UOM (BAG, BALE...).
// Same UOM: use the received qty. Conversion set: qty / perAql, rounded up. Otherwise typed in by hand.
function aqlLotSize(l) {
    if (l.uom === l.aqlUom)
        return { value: Number(l.qty), auto: true };
    if (l.perAql > 0 && l.uom === l.convUom)
        return { value: Math.ceil(Number(l.qty) / l.perAql), auto: true };
    return { value: Number(l.aqlQty), auto: false };
}

export { lotHistory, suggestCategory, aqlLotSize, cn, uid, today, fmtDate, isNaLot, recheckDate };
