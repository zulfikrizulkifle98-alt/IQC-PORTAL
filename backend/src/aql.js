/**
 * aql.js - AQL SAMPLING TABLES, SERVER SIDE
 *
 * A copy of the maths in frontend/src/data/aql.js, so the server can work out the sample size (n), accept (Ac)
 * and reject (Re) numbers when it fills the per-format report tables (reports.js).
 * The tables an admin edits on the AQL page are saved on the server as the setting "aql"; when that exists it
 * is used, otherwise the built-in tables below. Visual = General Level I ("I"), dimensional = Special Level S-3 ("S3").
 * Keep this file in step with the frontend one if you ever change the built-in tables.
 */
export const DEFAULT_TABLES = {
  LOT_UPPER_BOUNDS: [8, 15, 25, 50, 90, 150, 280, 500, 1200, 3200, 10000, 35000, 150000, 500000],
  LEVEL_LETTERS: {
    I: ['A', 'A', 'B', 'C', 'C', 'D', 'E', 'F', 'G', 'H', 'J', 'K', 'L', 'M', 'N'],
    S3: ['A', 'A', 'B', 'B', 'C', 'C', 'D', 'D', 'E', 'E', 'F', 'F', 'G', 'G', 'H'],
  },
  LETTER_N: { A: 2, B: 3, C: 5, D: 8, E: 13, F: 20, G: 32, H: 50, J: 80, K: 125, L: 200, M: 315, N: 500, P: 800, Q: 1250, R: 2000 },
  AQL_TABLE: {
    '1.5': { first: 'E', plans: { E: ['E', 0, 1], F: ['F', 1, 2], G: ['G', 1, 2], H: ['H', 2, 3], J: ['J', 3, 4], K: ['K', 5, 6], L: ['L', 7, 8], M: ['M', 10, 11], N: ['N', 14, 15], P: ['P', 21, 22] } },
    '1.0': { first: 'E', plans: { E: ['E', 0, 1], F: ['H', 1, 2], G: ['H', 1, 2], H: ['H', 1, 2], J: ['J', 2, 3], K: ['K', 3, 4], L: ['L', 5, 6], M: ['M', 7, 8], N: ['N', 10, 11], P: ['P', 14, 15], Q: ['Q', 21, 22], R: ['Q', 21, 22] } },
  },
};
const LETTER_ORDER = 'ABCDEFGHJKLMNPQR';

// { letter, n, ac, re } or null when the lot size or the AQL is unknown
export function getPlan(level, aql, lotSize, tables = DEFAULT_TABLES) {
  if (!Number.isFinite(lotSize) || lotSize < 1) return null;
  const { LOT_UPPER_BOUNDS, LEVEL_LETTERS, LETTER_N, AQL_TABLE } = tables;
  let idx = LOT_UPPER_BOUNDS.findIndex((b) => lotSize <= b);
  if (idx === -1) idx = LOT_UPPER_BOUNDS.length;
  const t = AQL_TABLE[aql];
  if (!t || !LEVEL_LETTERS[level]) return null;
  let letter = LEVEL_LETTERS[level][idx];
  if (LETTER_ORDER.indexOf(letter) < LETTER_ORDER.indexOf(t.first)) letter = t.first;
  const plan = t.plans[letter];
  if (!plan) return null;
  const [used, ac, re] = plan;
  return { letter, n: Math.min(LETTER_N[used], lotSize), ac, re };
}
