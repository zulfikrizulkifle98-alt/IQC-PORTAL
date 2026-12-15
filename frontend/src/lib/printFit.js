/**
 * printFit.js - MAKES EVERY PRINTED CHECKSHEET FIT THE A4 PAGE, CENTRED
 *
 * Just before the browser prints (also when saving as PDF), each .sheet-wrap is scaled so the whole form fits the
 * page's printable area (A4 portrait 196 x 283 mm, or landscape 283 x 196 mm, 7 mm margins) with the aspect ratio
 * kept. The CSS centres it (see "print: centred" in styles/widgets.css). Afterwards the screen zoom is put back.
 */
const PX = 96 / 25.4;
const PAGE = { portrait: { w: 196 * PX, h: 283 * PX }, land: { w: 283 * PX, h: 196 * PX } };
const MIN_H = { portrait: 1580, land: 1038 };       // the forms are stretched to at least this height when printed
const saved = [];

export function fitSheets() {
  document.querySelectorAll('.sheet-wrap').forEach((wrap) => {
    const form = wrap.querySelector('.iqc');
    if (!form) return;
    const key = wrap.classList.contains('land') ? 'land' : 'portrait';
    saved.push([wrap, wrap.style.zoom]);
    wrap.style.zoom = '1';
    const w = Math.max(form.offsetWidth, form.scrollWidth);
    // height as printed: the sheet is stretched to at least MIN_H, and whatever sits around it (form number line, stamp) is added
    const sheet = wrap.querySelector('.sheet');
    const around = Math.max(0, wrap.scrollHeight - (sheet ? sheet.offsetHeight : 0));
    const h = Math.max(wrap.scrollHeight, MIN_H[key] + around);
    const z = Math.min(PAGE[key].w / w, PAGE[key].h / h) * 0.97;
    wrap.style.setProperty('zoom', z.toFixed(4), 'important');
  });
}
export function unfitSheets() {
  while (saved.length) { const [wrap, z] = saved.pop(); wrap.style.removeProperty('zoom'); if (z) wrap.style.zoom = z; }
}
if (typeof window !== 'undefined' && !window.__iqcPrintFit) {
  window.__iqcPrintFit = true;
  window.addEventListener('beforeprint', fitSheets);
  window.addEventListener('afterprint', unfitSheets);
  const mq = window.matchMedia && window.matchMedia('print');
  if (mq && mq.addEventListener) mq.addEventListener('change', (e) => (e.matches ? fitSheets() : unfitSheets()));
}
