/**
 * reportCheck.js - READ THE SPEC AND THE READINGS FROM A SUPPLIER REPORT AND CONFIRM THE READINGS ARE WITHIN THE SUPPLIER'S OWN TOLERANCE
 *
 * parseReport(text)  one row per line that has an item name, a spec and readings. The spec is understood as:
 *                    "2.5 ± 0.3", "2.5 +/- 0.3", "2.5 +0.2/-0.1", "2.0 - 2.8" / "2.0 ~ 2.8" / "2.0 to 2.8", "Min 2.0 Max 2.8", ">= 300", "<= 5".
 *                    Numbers after the spec are the readings (one or many samples).
 * checkRows(rows)    each row: every reading must be inside min..max.  Overall: 'pass' | 'fail' | 'incomplete'.
 */
const N = '(\\d+(?:\\.\\d+)?)';
const UNITS = 'mm|cm|m|µm|um|kg|g|mg|%|n|kn|mpa|gsm|g\\/m2|pcs|deg|°|°c|c|s|sec';
const UNIT = new RegExp('(?:^|\\s)(' + UNITS + ')(?=\\s|$)', 'i');

const clean = (s) => String(s).replace(/_/g, ' ')
  .replace(/(\d),(\d)/g, '$1.$2')
  .replace(/[–—~]/g, '-')
  .replace(/＋/g, '+').replace(/[±]/g, '±')
  .replace(/\+\s*\/\s*-|\+\s*-/g, '±')
  .replace(/≥|>=/g, ' >= ').replace(/≤|<=/g, ' <= ');

export function parseReport(text) {
  const rows = [];
  let id = 0;
  for (const raw of String(text || '').split(/\r?\n/)) {
    let l = clean(raw).replace(/\|/g, ' ').trim();
    if (!l || /\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}/.test(l)) continue;               // blank line or a date line
    let min = null, max = null, nominal = null, m;
    if ((m = new RegExp(N + '\\s*\\+\\s*' + N + '\\s*/\\s*-\\s*' + N).exec(l))) {                  // 2.5 +0.2/-0.1
      nominal = +m[1]; max = nominal + +m[2]; min = nominal - +m[3]; l = l.replace(m[0], ' ');
    } else if ((m = new RegExp(N + '\\s*±\\s*' + N).exec(l))) {                                      // 2.5 ± 0.3
      nominal = +m[1]; min = nominal - +m[2]; max = nominal + +m[2]; l = l.replace(m[0], ' ');
    }
    if (min === null && max === null) {
      const mn = new RegExp('\\bmin\\w*\\.?\\s*[:=]?\\s*' + N, 'i').exec(l);
      const mx = new RegExp('\\bmax\\w*\\.?\\s*[:=]?\\s*' + N, 'i').exec(l);
      if (mn || mx) { if (mn) { min = +mn[1]; l = l.replace(mn[0], ' '); } if (mx) { max = +mx[1]; l = l.replace(mx[0], ' '); } }
    }
    if (min === null && max === null) {
      const ge = new RegExp('>=\\s*' + N).exec(l), le = new RegExp('<=\\s*' + N).exec(l);
      if (ge || le) { if (ge) { min = +ge[1]; l = l.replace(ge[0], ' '); } if (le) { max = +le[1]; l = l.replace(le[0], ' '); } }
    }
    if (min === null && max === null) {
      const r = new RegExp(N + '\\s*(?:-|\\bto\\b)\\s*' + N, 'i').exec(l);                           // 2.0 - 2.8
      if (r && +r[1] < +r[2]) { min = +r[1]; max = +r[2]; l = l.replace(r[0], ' '); }
    }
    if (min === null && max === null) continue;                                                        // no spec on this line
    const unit = (UNIT.exec(' ' + l + ' ') || [])[1] || '';
    const nameEnd = l.search(/[\d(]/);
    const name = (nameEnd < 0 ? l : l.slice(0, nameEnd)).replace(/\s+/g, ' ').trim().replace(new RegExp('\\s(?:' + UNITS + ')$', 'i'), '').replace(/[:=\-]+$/, '').trim();
    const readings = (l.slice(Math.max(nameEnd, 0)).match(new RegExp(N, 'g')) || []).map((x) => x);
    if (!name || !/[a-z]/i.test(name)) continue;
    rows.push({ id: 'r' + id++, name, min: min === null ? '' : String(min), max: max === null ? '' : String(max), unit, readings: readings.join(' ') });
  }
  return rows;
}

const nums = (s) => (String(s || '').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
const EPS = 1e-9;

export function checkRows(rows) {
  const out = rows.map((r) => {
    const min = String(r.min).trim() === '' ? null : Number(String(r.min).replace(',', '.'));
    const max = String(r.max).trim() === '' ? null : Number(String(r.max).replace(',', '.'));
    const vals = nums(r.readings);
    const bad = vals.filter((v) => (min !== null && v < min - EPS) || (max !== null && v > max + EPS));
    const ok = vals.length === 0 || (min === null && max === null) ? null : bad.length === 0;
    return { ...r, ok, bad, count: vals.length };
  });
  const verdict = out.some((r) => r.ok === false) ? 'fail' : out.length && out.every((r) => r.ok === true) ? 'pass' : 'incomplete';
  return { verdict, rows: out };
}

export const fileToBase64 = (file) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(',')[1] || '');
  r.onerror = () => rej(new Error('Could not read the file.'));
  r.readAsDataURL(file);
});

// A phone photo is often 4-8 MB: shrink it (longest side 2000 px, JPEG) before it is uploaded. PDFs are sent as they are.
export async function prepareFile(file) {
  if (!/^image\//.test(file.type)) return { name: file.name, mime: file.type, data: await fileToBase64(file) };
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not open the photo.')); i.src = url; });
    const k = Math.min(1, 2000 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
    const data = c.toDataURL('image/jpeg', 0.85).split(',')[1];
    return { name: file.name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', data };
  } finally { URL.revokeObjectURL(url); }
}

// where the readings sit against the supplier's min..max, for the little gauge: positions are 0..100 (%)
export function gauge(row) {
  const min = String(row.min).trim() === '' ? null : Number(row.min), max = String(row.max).trim() === '' ? null : Number(row.max);
  const vals = (String(row.readings || '').replace(/,/g, '.').match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  const all = [...vals, ...(min === null ? [] : [min]), ...(max === null ? [] : [max])];
  if (!all.length) return null;
  let lo = Math.min(...all), hi = Math.max(...all);
  const span = hi - lo || Math.abs(hi) * 0.1 || 1;
  lo -= span * 0.25; hi += span * 0.25;
  const pos = (v) => Math.max(0, Math.min(100, ((v - lo) / (hi - lo)) * 100));
  return {
    from: min === null ? 0 : pos(min), to: max === null ? 100 : pos(max),
    dots: vals.map((v) => ({ v, at: pos(v), bad: (min !== null && v < min) || (max !== null && v > max) })),
  };
}
