/**
 * backup.js - EXPORT / IMPORT BACKUP FILE
 *
 * downloadBackup() saves inspections + catalog as a .json file.
 * parseBackup() checks an uploaded file really is an IQC Portal backup.
 * restoreBackup() either MERGES into this device or REPLACES everything.
 */
import * as useStore_1 from "../store/useStore";
import * as utils_1 from "./utils";

function downloadBackup() {
    const { inspections, catalog } = useStore_1.useStore.getState();
    const data = { app: 'iqc-portal', version: 1, exportedAt: new Date().toISOString(), inspections, catalog };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `iqc-portal-backup-${(0, utils_1.today)()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    try { localStorage.setItem('iqc-last-backup', String(Date.now())); window.dispatchEvent(new Event('iqc-backup')); } catch (e) { }
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function parseBackup(text) {
    let raw;
    try {
        raw = JSON.parse(text);
    }
    catch {
        throw new Error('This file is not a valid backup.');
    }
    const b = raw;
    const ok = b !== null && typeof b === 'object' && b.app === 'iqc-portal' &&
        Array.isArray(b.inspections) && Array.isArray(b.catalog) &&
        b.inspections.every((i) => typeof i?.id === 'string' && Array.isArray(i.lines)) &&
        b.catalog.every((c) => typeof c?.supplier === 'string' && Array.isArray(c.models));
    if (!ok)
        throw new Error('This file is not an IQC Portal backup.');
    return b;
}
// merge: add everything from the backup (the backup wins when the same inspection or supplier is in both); nothing is deleted
// replace: this device ends up with exactly what is in the backup
function restoreBackup(b, mode) {
    useStore_1.useStore.setState((s) => {
        if (mode === 'replace')
            return { inspections: b.inspections, catalog: b.catalog };
        const insp = new Map(s.inspections.map((i) => [i.id, i]));
        b.inspections.forEach((i) => insp.set(i.id, i));
        const cat = new Map(s.catalog.map((c) => [c.supplier, c]));
        b.catalog.forEach((c) => cat.set(c.supplier, c));
        return {
            inspections: Array.from(insp.values()).sort((a, c) => c.dateReceived.localeCompare(a.dateReceived)),
            catalog: Array.from(cat.values()).sort((a, c) => a.supplier.localeCompare(c.supplier)),
        };
    });
}

export { downloadBackup, parseBackup, restoreBackup };
