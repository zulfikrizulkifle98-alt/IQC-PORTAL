/**
 * alertSound.js - the "material arrived" chime.
 * Browsers only allow sound after the person has tapped or clicked the page once, so a shared AudioContext
 * is unlocked on the first tap (this also happens when they press "Test sound" in Settings).
 * On/off is remembered on this browser (localStorage "iqc-sound", default on).
 */
let ctx = null;
const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);

export const soundOn = () => { try { return localStorage.getItem('iqc-sound') !== 'off'; } catch (e) { return true; } };
export const setSoundOn = (v) => { try { localStorage.setItem('iqc-sound', v ? 'on' : 'off'); } catch (e) { /* ignore */ } };

function ensure() {
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
// unlock on the first tap / key press anywhere
if (typeof window !== 'undefined') {
  const un = () => { ensure(); window.removeEventListener('pointerdown', un); window.removeEventListener('keydown', un); };
  window.addEventListener('pointerdown', un); window.addEventListener('keydown', un);
}

function tone(c, freq, t0, dur, vol) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = 'triangle'; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.05);
}

// three rising notes, played twice, clear but not harsh
export function playChime(force) {
  if (!force && !soundOn()) return false;
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) { /* ignore */ }
  const c = ensure();
  if (!c || c.state !== 'running') return false;
  const t = c.currentTime + 0.02;
  [0, 0.9].forEach((off) => { tone(c, 659, t + off, 0.32, 0.35); tone(c, 880, t + off + 0.16, 0.32, 0.35); tone(c, 1175, t + off + 0.32, 0.55, 0.35); });
  return true;
}
