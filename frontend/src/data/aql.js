/**
 * aql.js - AQL SAMPLING TABLES (the rules that decide sample size)
 *
 * Single sampling, normal and tightened inspection (ISO 2859-1 / ANSI Z1.4). Visual = General Level I, dimensional = S-3.
 * getPlan(level, aql, lotSize, mode) (mode 'tightened' or normal) returns { letter, n (sample size), ac (accept), re (reject) }.
 * The tables can be edited on the AQL page. Admin edits are saved on the server (shared by all users);
 * a copy is kept in the browser (key iqc-aql-v1).
 * IMPORTANT: check these numbers against your own standard.
 */


// Single sampling, normal inspection (ISO 2859-1 / ANSI Z1.4).
// Visual uses General Level I, dimensional uses Special Level S-3, as on form FR-QM-016(c).
// Check these tables against your own standard.

let LOT_UPPER_BOUNDS = [8, 15, 25, 50, 90, 150, 280, 500, 1200, 3200, 10000, 35000, 150000, 500000];
let LEVEL_LETTERS = {
    I: ['A', 'A', 'B', 'C', 'C', 'D', 'E', 'F', 'G', 'H', 'J', 'K', 'L', 'M', 'N'],
    S3: ['A', 'A', 'B', 'B', 'C', 'C', 'D', 'D', 'E', 'E', 'F', 'F', 'G', 'G', 'H'],
};
const LETTER_ORDER = 'ABCDEFGHJKLMNPQR';
let LETTER_N = {
    A: 2, B: 3, C: 5, D: 8, E: 13, F: 20, G: 32, H: 50, J: 80, K: 125, L: 200, M: 315, N: 500, P: 800, Q: 1250, R: 2000,
};
// Per AQL: the first code letter with a plan (smaller letters use it), then
// code letter -> [letter whose sample size is used, Ac, Re]
let AQL_TABLE = {
    '1.5': {
        first: 'E',
        plans: {
            E: ['E', 0, 1], F: ['F', 1, 2], G: ['G', 1, 2], H: ['H', 2, 3], J: ['J', 3, 4],
            K: ['K', 5, 6], L: ['L', 7, 8], M: ['M', 10, 11], N: ['N', 14, 15], P: ['P', 21, 22],
        },
    },
    '1.0': {
        first: 'E',
        plans: {
            E: ['E', 0, 1], F: ['H', 1, 2], G: ['H', 1, 2], H: ['H', 1, 2], J: ['J', 2, 3],
            K: ['K', 3, 4], L: ['L', 5, 6], M: ['M', 7, 8], N: ['N', 10, 11], P: ['P', 14, 15],
            Q: ['Q', 21, 22], R: ['Q', 21, 22],
        },
    },
};
// Single sampling, TIGHTENED inspection (ISO 2859-1 Table II-B). Same code letters and sample sizes; the accept / reject numbers are stricter.
// The tightened plan for an AQL follows the normal plan of the next smaller AQL step (1.5 uses the 1.0 numbers, 1.0 uses the 0.65 numbers).
// IMPORTANT: check these numbers against your own standard and edit them on the AQL page if they differ.
let AQL_TABLE_T = {
    '1.5': {
        first: 'E',
        plans: {
            E: ['E', 0, 1], F: ['H', 1, 2], G: ['H', 1, 2], H: ['H', 1, 2], J: ['J', 2, 3],
            K: ['K', 3, 4], L: ['L', 5, 6], M: ['M', 7, 8], N: ['N', 10, 11], P: ['P', 14, 15],
            Q: ['Q', 21, 22], R: ['Q', 21, 22],
        },
    },
    '1.0': {
        first: 'F',
        plans: {
            F: ['F', 0, 1], G: ['J', 1, 2], H: ['J', 1, 2], J: ['J', 1, 2], K: ['K', 2, 3],
            L: ['L', 3, 4], M: ['M', 5, 6], N: ['N', 7, 8], P: ['P', 10, 11], Q: ['Q', 14, 15], R: ['R', 21, 22],
        },
    },
};
const AQL_KEY = 'iqc-aql-v1';
const listeners = new Set();
const notify = () => listeners.forEach((f) => f());
// api/sync.js listens here so edited AQL tables are shared with everyone
export const onTablesChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const DEFAULT_T = JSON.parse(JSON.stringify({ LOT_UPPER_BOUNDS, LEVEL_LETTERS, LETTER_N, AQL_TABLE, AQL_TABLE_T }));
function applyT(o) { LOT_UPPER_BOUNDS = o.LOT_UPPER_BOUNDS; LEVEL_LETTERS = o.LEVEL_LETTERS; LETTER_N = o.LETTER_N; AQL_TABLE = o.AQL_TABLE; AQL_TABLE_T = o.AQL_TABLE_T || JSON.parse(JSON.stringify(DEFAULT_T.AQL_TABLE_T)); }
try { const o = JSON.parse(localStorage.getItem(AQL_KEY) || 'null'); if (o && o.AQL_TABLE && o.LETTER_N && o.LEVEL_LETTERS && o.LOT_UPPER_BOUNDS) applyT(o); } catch (e) { }
export const getTables = () => JSON.parse(JSON.stringify({ LOT_UPPER_BOUNDS, LEVEL_LETTERS, LETTER_N, AQL_TABLE, AQL_TABLE_T }));
export const setTables = (o) => { applyT(JSON.parse(JSON.stringify(o))); try { localStorage.setItem(AQL_KEY, JSON.stringify(o)); } catch (e) { } notify(); };
export const resetTables = () => { applyT(JSON.parse(JSON.stringify(DEFAULT_T))); try { localStorage.removeItem(AQL_KEY); } catch (e) { } notify(); };
export const defaults = () => JSON.parse(JSON.stringify(DEFAULT_T));
function getPlan(level, aql, lotSize, mode) {
    if (!Number.isFinite(lotSize) || lotSize < 1)
        return null;
    let idx = LOT_UPPER_BOUNDS.findIndex((b) => lotSize <= b);
    if (idx === -1)
        idx = LOT_UPPER_BOUNDS.length;
    const t = (mode === 'tightened' ? AQL_TABLE_T : AQL_TABLE)[aql];
    if (!t || !LEVEL_LETTERS[level])
        return null;
    let letter = LEVEL_LETTERS[level][idx];
    if (LETTER_ORDER.indexOf(letter) < LETTER_ORDER.indexOf(t.first))
        letter = t.first;
    const [used, ac, re] = t.plans[letter];
    return { letter, n: Math.min(LETTER_N[used], lotSize), ac, re };
}

export { getPlan };
