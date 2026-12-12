/**
 * fx.js - MOTION LAYER (background and effects)
 *
 * Moving coloured background, particles, tap ripples, card glow and the scroll progress bar.
 * It builds its own elements outside #root so React never touches them.
 * Turned on/off from the sidebar tools. The device "reduce motion" setting is checked in boot.js.
 */
/* Moving background, tap ripples, card glow, scroll bar, animation toggle. */
(function () {
  'use strict';
  var root = document.documentElement;
  var KEY = 'iqc-fx';
  var COLORS = ['200,90,50', '31,122,140', '184,114,29', '110,68,162', '45,122,88', '58,46,43'];
  var INTERACTIVE = 'button,a,input,select,textarea,label,summary,[role="button"],[role="tab"]';
  var BLANK_STOP = INTERACTIVE + ',.bg-white,aside,header,table,svg,img,nav';
  var GLOW = '.app-main .grid>.bg-white.rounded-lg,.app-main a.bg-white.rounded-lg,.app-main button.bg-white.rounded-lg';

  function store(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function isOn() { return root.classList.contains('fx-on'); }

  /* ---------- build DOM outside #root so React never touches it ---------- */
  var bg = document.createElement('div');
  bg.id = 'fx-bg';
  bg.setAttribute('aria-hidden', 'true');
  bg.innerHTML =
    '<div class="fx-grid"></div>' +
    '<div class="fx-par"><i class="fx-blob b1"></i><i class="fx-blob b2"></i><i class="fx-blob b3"></i>' +
    '<i class="fx-blob b4"></i><i class="fx-blob b5"></i></div>' +
    '<canvas id="fx-cv"></canvas>';
  document.body.insertBefore(bg, document.body.firstChild);
  /* GEARS (theme "Graphite and orange"): slowly turning gears, drawn as SVG. Meshing pairs turn in opposite directions,
     the time of one turn is in proportion to the number of teeth. */
  function gearSvg(teeth, R, o) {
    var r = R * 0.82, hole = R * 0.28, n = teeth * 4, pts = [], i, a, rad;
    for (i = 0; i < n; i++) {
      a = (i / n) * Math.PI * 2; rad = (i % 4 === 0 || i % 4 === 1) ? R : r;
      pts.push((R + rad * Math.cos(a)).toFixed(1) + ',' + (R + rad * Math.sin(a)).toFixed(1));
    }
    var spokes = '';
    for (i = 0; i < 6; i++) { a = (i / 6) * Math.PI * 2 + 0.26; spokes += 'M' + (R + (hole + 6) * Math.cos(a)).toFixed(1) + ' ' + (R + (hole + 6) * Math.sin(a)).toFixed(1) + 'L' + (R + (r * 0.78) * Math.cos(a)).toFixed(1) + ' ' + (R + (r * 0.78) * Math.sin(a)).toFixed(1); }
    return '<polygon points="' + pts.join(' ') + '"/><circle cx="' + R + '" cy="' + R + '" r="' + hole + '" fill="none"/>' +
      '<circle cx="' + R + '" cy="' + R + '" r="' + (r * 0.8) + '" fill="none"/><path d="' + spokes + '" fill="none"/>';
  }
  function gear(x, y, teeth, R, secs, dir, cls, rot) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('class', 'fx-gear ' + (cls || ''));
    s.setAttribute('viewBox', '0 0 ' + R * 2 + ' ' + R * 2); s.setAttribute('width', R * 2); s.setAttribute('height', R * 2);
    s.style.left = (x - R) + 'px'; s.style.top = (y - R) + 'px';
    s.style.setProperty('--t', secs + 's'); s.style.setProperty('--dir', dir > 0 ? 'normal' : 'reverse');
    s.innerHTML = gearSvg(teeth, R);
    if (rot) s.style.transform = 'rotate(' + rot + 'deg)';
    return s;
  }
  function buildGears() {
    var g = document.createElement('div'); g.className = 'fx-gears';
    var W = window.innerWidth, H = window.innerHeight, big = Math.max(W, H) * 0.30, R1 = Math.max(150, Math.min(320, big));
    var T1 = 24, T2 = 14, T3 = 10, base = 150;                 /* teeth and seconds per turn (base for T1) */
    var R2 = R1 * T2 / T1, R3 = R1 * T3 / T1, p1 = R1 * 0.91, p2 = R2 * 0.91, p3 = R3 * 0.91;
    var cx = W - R1 * 0.35, cy = H - R1 * 0.30;                  /* big gear, bottom right, partly off screen */
    g.appendChild(gear(cx, cy, T1, R1, base, 1, '', 0));
    var a2 = -Math.PI * 0.80;                                    /* second gear meshes up and to the left of the big one */
    g.appendChild(gear(cx + (p1 + p2) * Math.cos(a2), cy + (p1 + p2) * Math.sin(a2), T2, R2, base * T2 / T1, -1, 'o', 180 / T2));
    var a3 = a2 - 0.72, x2 = cx + (p1 + p2) * Math.cos(a2), y2 = cy + (p1 + p2) * Math.sin(a2);
    g.appendChild(gear(x2 + (p2 + p3) * Math.cos(a3), y2 + (p2 + p3) * Math.sin(a3), T3, R3, base * T3 / T1, 1, '', 180 / T3));
    /* a pair in the top left corner */
    var R4 = R1 * 0.62, R5 = R4 * 0.55, q4 = R4 * 0.91, q5 = R5 * 0.91, x4 = R4 * 0.15, y4 = R4 * 0.1;
    g.appendChild(gear(x4, y4, 18, R4, base * 0.75, -1, '', 0));
    g.appendChild(gear(x4 + (q4 + q5) * Math.cos(0.62), y4 + (q4 + q5) * Math.sin(0.62), 10, R5, base * 0.75 * 10 / 18, 1, 'o', 18));
    bg.insertBefore(g, bg.firstChild.nextSibling);
  }
  if (root.getAttribute('data-skin') === 'graphite') buildGears();


  var prog = document.createElement('div');
  prog.className = 'fx-prog';
  prog.setAttribute('aria-hidden', 'true');
  document.body.appendChild(prog);

  var btn = document.createElement('button');
  btn.id = 'fx-toggle';
  btn.type = 'button';
  btn.title = 'Toggle animations';
  btn.setAttribute('aria-label', 'Toggle animations');
  btn.className = 'no-print';
  btn.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 3v4M17 5h4"/></svg>';
  document.body.appendChild(btn);

  var par = bg.querySelector('.fx-par');
  var cv = document.getElementById('fx-cv');
  var ctx = cv.getContext('2d');

  /* ---------- particles ---------- */
  var W = 0, H = 0, dpr = 1, P = [], B = [];
  var px = -9999, py = -9999, pActive = false, pTimer = 0;
  var tx = 0, ty = 0, cx = 0, cy = 0;
  var raf = 0, last = 0;

  function mk() {
    var a = Math.random() * Math.PI * 2, s = 0.08 + Math.random() * 0.22;
    return {
      x: Math.random() * W, y: Math.random() * H,
      bx: Math.cos(a) * s, by: Math.sin(a) * s - 0.04,
      vx: 0, vy: 0,
      r: 1.3 + Math.random() * 2.2,
      c: COLORS[(Math.random() * COLORS.length) | 0]
    };
  }
  function seed() {
    var n = Math.max(18, Math.min(60, Math.round((W * H) / 26000)));
    while (P.length < n) P.push(mk());
    if (P.length > n) P.length = n;
    for (var i = 0; i < P.length; i++) {
      if (P[i].x > W) P[i].x = Math.random() * W;
      if (P[i].y > H) P[i].y = Math.random() * H;
    }
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
  }

  function burst(x, y) {
    for (var i = 0; i < 9; i++) {
      var a = (i / 9) * Math.PI * 2 + Math.random() * 0.5, s = 1.2 + Math.random() * 2.2;
      B.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, r: 1.6 + Math.random() * 2, c: COLORS[(Math.random() * 5) | 0] });
    }
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(32, t - last) / 16.67; last = t;
    var LD = W < 700 ? 95 : 135, PR = 150, i, j, p, q, dx, dy, d, f;
    var dark = root.getAttribute('data-theme') === 'dark', LC = dark ? '255,255,255' : '58,46,43', LA = dark ? 0.16 : 0.2;

    ctx.clearRect(0, 0, W, H);

    for (i = 0; i < P.length; i++) {
      p = P[i];
      if (pActive) {
        dx = p.x - px; dy = p.y - py; d = dx * dx + dy * dy;
        if (d < 19600) {
          d = Math.sqrt(d) || 1; f = (1 - d / 140) * 0.9;
          p.vx += (dx / d) * f * 0.14 * dt; p.vy += (dy / d) * f * 0.14 * dt;
        }
      }
      p.vx += (p.bx - p.vx) * 0.02 * dt;
      p.vy += (p.by - p.vy) * 0.02 * dt;
      p.x += p.vx * dt * 3; p.y += p.vy * dt * 3;
      if (p.x < -20) p.x = W + 20; else if (p.x > W + 20) p.x = -20;
      if (p.y < -20) p.y = H + 20; else if (p.y > H + 20) p.y = -20;
    }

    ctx.lineWidth = 1;
    for (i = 0; i < P.length; i++) {
      p = P[i];
      for (j = i + 1; j < P.length; j++) {
        q = P[j]; dx = p.x - q.x; dy = p.y - q.y; d = dx * dx + dy * dy;
        if (d < LD * LD) {
          ctx.strokeStyle = 'rgba(' + LC + ',' + ((1 - Math.sqrt(d) / LD) * LA).toFixed(3) + ')';
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
      }
      if (pActive) {
        dx = p.x - px; dy = p.y - py; d = Math.sqrt(dx * dx + dy * dy);
        if (d < PR) {
          ctx.strokeStyle = 'rgba(200,90,50,' + ((1 - d / PR) * 0.5).toFixed(3) + ')';
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(px, py); ctx.stroke();
        }
      }
    }
    for (i = 0; i < P.length; i++) {
      p = P[i];
      ctx.fillStyle = 'rgba(' + (dark && p.c === '58,46,43' ? '230,220,214' : p.c) + ',0.55)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
    }

    for (i = B.length - 1; i >= 0; i--) {
      p = B[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.95; p.vy *= 0.95; p.life -= 0.022 * dt;
      if (p.life <= 0) { B.splice(i, 1); continue; }
      ctx.fillStyle = 'rgba(' + p.c + ',' + (p.life * 0.7).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.5 + p.life * 0.5), 0, 6.2832); ctx.fill();
    }

    /* smooth parallax for the colour blobs (pointer + scroll) */
    cx += (tx - cx) * 0.05; cy += (ty - cy) * 0.05;
    par.style.transform = 'translate3d(' + (cx * -26).toFixed(1) + 'px,' + (cy * -18 - (window.scrollY || 0) * 0.07).toFixed(1) + 'px,0)';
  }

  function start() {
    if (raf || !isOn() || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    ctx.clearRect(0, 0, W, H);
  }

  /* ---------- pointer interaction ---------- */
  var glowEl = null, glowX = 0, glowY = 0, glowRaf = 0;
  function applyGlow() {
    glowRaf = 0;
    if (!glowEl) return;
    var r = glowEl.getBoundingClientRect();
    glowEl.style.setProperty('--mx', (glowX - r.left) + 'px');
    glowEl.style.setProperty('--my', (glowY - r.top) + 'px');
  }

  window.addEventListener('pointermove', function (e) {
    if (!isOn()) return;
    px = e.clientX; py = e.clientY; pActive = true;
    tx = (e.clientX / (W || 1)) * 2 - 1; ty = (e.clientY / (H || 1)) * 2 - 1;
    clearTimeout(pTimer);
    if (e.pointerType === 'touch') pTimer = setTimeout(function () { pActive = false; }, 700);
    if (e.pointerType === 'mouse' && e.target && e.target.closest) {
      var el = e.target.closest(GLOW);
      if (el) {
        glowEl = el; glowX = e.clientX; glowY = e.clientY;
        if (!glowRaf) glowRaf = requestAnimationFrame(applyGlow);
      }
    }
  }, { passive: true });

  document.addEventListener('pointerleave', function () { pActive = false; }, { passive: true });
  window.addEventListener('blur', function () { pActive = false; });

  window.addEventListener('pointerdown', function (e) {
    if (!isOn() || !e.target || !e.target.closest) return;
    if (e.target.closest(INTERACTIVE)) {
      var ring = document.createElement('span');
      ring.className = 'fx-ring';
      ring.style.left = e.clientX + 'px'; ring.style.top = e.clientY + 'px';
      document.body.appendChild(ring);
      var kill = function () { if (ring.parentNode) ring.parentNode.removeChild(ring); };
      ring.addEventListener('animationend', kill);
      setTimeout(kill, 900);
    } else if (!e.target.closest(BLANK_STOP) && e.target !== btn) {
      burst(e.clientX, e.clientY);
    }
  }, { passive: true });

  /* ---------- scroll progress ---------- */
  var scRaf = 0;
  function updateProg() {
    scRaf = 0;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    prog.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, (window.scrollY || 0) / h) : 0).toFixed(4) + ')';
  }
  window.addEventListener('scroll', function () {
    if (isOn() && !scRaf) scRaf = requestAnimationFrame(updateProg);
  }, { passive: true });

  /* ---------- on / off ---------- */
  function sync() {
    btn.setAttribute('aria-pressed', isOn() ? 'true' : 'false');
    if (isOn()) { resize(); start(); updateProg(); } else { stop(); }
  }
  btn.addEventListener('click', function () {
    root.classList.toggle('fx-on');
    store(isOn() ? 'on' : 'off');
    sync();
  });

  window.addEventListener('resize', function () { if (isOn()) resize(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (raf) { cancelAnimationFrame(raf); raf = 0; } } else { start(); }
  });

  sync();

  /* installable app + offline cache: only when served from http(s) with sw.js next to this page */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
