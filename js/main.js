/* ══════════════════════════════════════════════════════════════
   BARANI S PORTFOLIO — MOTION, PHYSICS & INTERACTIVE ENGINE
   ══════════════════════════════════════════════════════════════ */

import Lenis from 'lenis';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
const COARSE = matchMedia('(pointer: coarse)').matches;
const root = document.documentElement;

// ─── TOAST HELPER ───
const toastEl = $('#toast');
let toastTimer = 0;
function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

// ─── SCROLL LOCK & LENIS ENGINE ───
let lenis = null, locks = 0;
window.__touching = false;
window.addEventListener('touchstart', () => window.__touching = true, { passive: true, capture: true });
window.addEventListener('touchend', () => window.__touching = false, { passive: true, capture: true });
window.addEventListener('touchcancel', () => window.__touching = false, { passive: true, capture: true });

window.__snapTo = top => {
  if (!COARSE && window.__lenis) {
    window.__lenis.scrollTo(top, { duration: 0.75, easing: x => 1 - Math.pow(1 - x, 3) });
  } else {
    window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
  }
};

function stopScroll() {
  locks++;
  lenis?.stop();
}

function startScroll() {
  locks = Math.max(0, locks - 1);
  if (locks) return;
  lenis?.start();
}

function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.pageYOffset;
  window.__snapTo(top);
}

// Initialize Lenis
(() => {
  if (COARSE) return;
  lenis = new Lenis({
    duration: 1.15,
    easing: x => Math.min(1, 1.001 - Math.pow(2, -10 * x)),
    orientation: 'vertical',
    smoothWheel: true
  });
  window.__lenis = lenis;

  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);
})();

// ─── STICKY HEADER & LIVE CLOCK ───
{
  const hdr = $('.hdr');
  let isStuck = false;
  const upd = () => {
    const s = (window.scrollY || window.pageYOffset || 0) > 24;
    if (s !== isStuck) {
      isStuck = s;
      hdr?.classList.toggle('stuck', s);
    }
  };
  window.addEventListener('scroll', upd, { passive: true });
}

function tickClock() {
  const now = new Date();
  try {
    const timeFmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
    const parts = timeFmt.formatToParts(now);
    const hour = parts.find(p => p.type === 'hour')?.value || '12';
    const minute = parts.find(p => p.type === 'minute')?.value || '00';
    const dayPeriod = (parts.find(p => p.type === 'dayPeriod')?.value || 'am').toLowerCase();
    const time = `${hour}:${minute}${dayPeriod}`;

    const dateFmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    const dParts = dateFmt.formatToParts(now);
    const day = dParts.find(p => p.type === 'day')?.value || String(now.getDate());
    const month = dParts.find(p => p.type === 'month')?.value || 'December';
    const year = dParts.find(p => p.type === 'year')?.value || String(now.getFullYear());
    const date = `${day} ${month}, ${year}`;
    const shortDate = `${day} ${month.slice(0, 3)}`;

    $$('[data-time]').forEach(e => e.textContent = time);
    $$('[data-date]').forEach(e => e.textContent = date);
    $$('[data-dshort]').forEach(e => e.textContent = shortDate);
    $$('[data-navtime]').forEach(e => e.textContent = ' — ' + time);
    $$('[data-ftime]').forEach(e => e.textContent = time);
    $$('[data-fyear]').forEach(e => e.textContent = year);
  } catch (e) {
    const h = now.getHours();
    const time = `${h % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`;
    $$('[data-time]').forEach(el => el.textContent = time);
    $$('[data-ftime]').forEach(el => el.textContent = time);
  }
}
tickClock();
setInterval(tickClock, 1000);

// ─── MODE (LIGHT / DARK) & PULL CORD VERLET SIMULATION ───
const MODE_KEY = 'barani-mode';
const themeMeta = document.querySelector('meta[name="theme-color"]');
function getMode() { return root.dataset.mode === 'dark' ? 'dark' : 'light'; }
function setMode(m, animate = true) {
  if (animate && !reduced && document.startViewTransition) {
    document.startViewTransition(() => setMode(m, false));
    return;
  }
  if (m === 'dark') root.dataset.mode = 'dark'; else delete root.dataset.mode;
  themeMeta?.setAttribute('content', m === 'dark' ? '#0B0F17' : '#F2F5F9');
  $('#cordHit')?.setAttribute('aria-checked', String(m === 'dark'));
  $('#themeBtn')?.setAttribute('aria-pressed', String(m === 'dark'));
  const lbl = $('#themeLbl');
  if (lbl) lbl.textContent = m === 'dark' ? 'Light' : 'Dark';
  try { localStorage.setItem(MODE_KEY, m); } catch (e) { }
}
const savedMode = (() => { try { return localStorage.getItem(MODE_KEY); } catch (e) { return null; } })();
if (savedMode) setMode(savedMode, false);
else setMode(getMode(), false);
const toggleMode = () => setMode(getMode() === 'dark' ? 'light' : 'dark');
$('#themeBtn')?.addEventListener('click', toggleMode);

(function pullCord() {
  const wrap = $('#cord'); if (!wrap) return;
  const cv = $('.cord__cv', wrap), hit = $('#cordHit');
  if (!cv || !hit) return;
  const ctx = cv.getContext('2d');
  const N = 26;
  const G = 4600;
  const STEP = 1 / 120;
  const ITER = 16;
  let dpr = 1, W = 300, H = 500;
  let L = 220, EXT_MAX = 46, HIDDEN = 70, seg = 10, ax = 200, thick = 3.2, knobS = 1;
  let pts = [];
  let ext = 0, extV = 0, armed = true;
  let grab = -1, grabOff = { x: 0, y: 0 }, target = null, ptr = null, ptrPrev = null;
  let downAt = 0, downPos = null, moved = 0;
  let acc = 0, lastT = 0, t = 0;
  let dropped = false, live = false;

  function layout() {
    const rem = parseFloat(getComputedStyle(root).fontSize) || 16;
    const vw = innerWidth, vh = innerHeight;
    let offset;
    if (vw >= 1024) { offset = 4.25 * rem; L = Math.min(270, Math.max(190, vh * .3)); EXT_MAX = 72; thick = 3.7; knobS = 1.3; }
    else if (vw >= 640) { offset = 5.9 * rem; L = Math.min(220, Math.max(160, vh * .2)); EXT_MAX = 62; thick = 3.4; knobS = 1.2; }
    else { offset = 5.7 * rem; L = 70; EXT_MAX = 54; thick = 3.1; knobS = 1.1; }
    HIDDEN = EXT_MAX + 18;
    W = Math.min(vw, 340);
    H = Math.round(L + EXT_MAX + 170);
    wrap.style.height = H + 'px';
    dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const ck = document.querySelector('.hdr .clock');
    if (ck && ck.offsetWidth) {
      offset = vw >= 1200 ? Math.max(1.2 * rem, vw - ck.getBoundingClientRect().right - 1.4 * rem) : 2.4 * rem;
    }
    const newAx = W - offset;
    const total = L + HIDDEN;
    seg = total / N;
    if (!pts.length) {
      for (let i = 0; i <= N; i++) {
        const x = newAx, y = -HIDDEN + i * seg;
        pts.push({ x, y, px: x, py: y, w: i === 0 ? 0 : i === N ? .28 : 1 });
      }
    } else {
      const dx = newAx - ax;
      for (const p of pts) { p.x += dx; p.px += dx; }
    }
    ax = newAx;
  }

  function step(dt) {
    if (!dropped) return;
    t += dt;
    if (grab < 0) {
      const K = 760, C = 21;
      extV += (-K * ext - C * extV) * dt;
      ext += extV * dt;
    }
    if (ext > EXT_MAX * .8 && armed && live) {
      armed = false;
      toggleMode();
      try {
        const actx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = actx.createOscillator();
        const gain = actx.createGain();
        osc.frequency.setValueAtTime(root.dataset.mode === 'dark' ? 880 : 540, actx.currentTime);
        gain.gain.setValueAtTime(0.08, actx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.08);
        osc.connect(gain); gain.connect(actx.destination);
        osc.start(); osc.stop(actx.currentTime + 0.08);
      } catch (e) { }
      try { navigator.vibrate?.(12); } catch (e) { }
    }
    if (ext < EXT_MAX * .22) armed = true;

    const a = pts[0];
    a.x = a.px = ax; a.y = a.py = -HIDDEN + ext;

    const wind = reduced ? 0 : (Math.sin(t * .63) * 16 + Math.sin(t * 1.71 + 1.3) * 7);
    const damp = grab >= 0 ? .992 : .9875;
    for (let i = 1; i <= N; i++) {
      if (i === grab) continue;
      const p = pts[i];
      const vx = (p.x - p.px) * damp, vy = (p.y - p.py) * damp;
      p.px = p.x; p.py = p.y;
      p.x += vx + wind * dt * dt * (i / N);
      p.y += vy + G * dt * dt;
    }
    if (grab >= 0 && target) {
      const g = pts[grab];
      g.px = g.x; g.py = g.y;
      g.x = target.x; g.y = target.y;
    }
    for (let k = 0; k < ITER; k++) {
      for (let i = 0; i < N; i++) {
        const p1 = pts[i], p2 = pts[i + 1];
        const w1 = (i === grab) ? 0 : p1.w, w2 = (i + 1 === grab) ? 0 : p2.w;
        const sw = w1 + w2; if (!sw) continue;
        const dx = p2.x - p1.x, dy = p2.y - p1.y;
        const d = Math.hypot(dx, dy) || 1e-6;
        const diff = (d - seg) / d / sw;
        p1.x += dx * diff * w1; p1.y += dy * diff * w1;
        p2.x -= dx * diff * w2; p2.y -= dy * diff * w2;
      }
    }
    for (let i = 1; i <= N; i++) {
      const p = pts[i];
      if (p.x < 14) { p.x = 14; } else if (p.x > W - 14) { p.x = W - 14; }
      if (p.y > H - 46) { p.y = H - 46; }
    }
  }

  function updateDrag() {
    if (grab < 0 || !ptr) return;
    let tx = ptr.x - grabOff.x, ty = ptr.y - grabOff.y;
    const bx = ax, by = -HIDDEN;
    const reach = grab * seg;
    let dx = tx - bx, dy = ty - by, d = Math.hypot(dx, dy) || 1e-6;
    let need = d - reach;
    if (need > EXT_MAX) {
      const over = need - EXT_MAX;
      const allowed = reach + EXT_MAX + over * .14 / (1 + over / 160);
      tx = bx + dx / d * allowed; ty = by + dy / d * allowed;
      need = EXT_MAX;
    }
    const targetExt = Math.max(0, need);
    const prevExt = ext;
    ext += (targetExt - ext) * .55;
    extV = (ext - prevExt) * 60;
    target = { x: Math.max(14, Math.min(W - 14, tx)), y: Math.min(H - 46, ty) };
  }

  const local = e => { const r = wrap.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function startDrag(e_, i_) { wake(); return startDrag_(e_, i_); }
  function startDrag_(e, idx) {
    grab = idx;
    const p = local(e), g = pts[idx];
    grabOff = { x: p.x - g.x, y: p.y - g.y };
    ptr = ptrPrev = p; target = { x: g.x, y: g.y };
    downAt = performance.now(); downPos = p; moved = 0;
    wrap.classList.add('dragging');
    addEventListener('pointermove', onMove, { passive: false });
    addEventListener('pointerup', endDrag);
    addEventListener('pointercancel', endDrag);
  }
  function onMove(e) {
    if (grab < 0) return;
    e.preventDefault();
    ptrPrev = ptr; ptr = local(e);
    moved = Math.max(moved, Math.hypot(ptr.x - downPos.x, ptr.y - downPos.y));
  }
  function endDrag() {
    if (grab < 0) return;
    const g = pts[grab];
    if (ptr && ptrPrev) {
      const vx = (ptr.x - ptrPrev.x), vy = (ptr.y - ptrPrev.y);
      g.px = g.x - vx * .5; g.py = g.y - vy * .5;
    }
    const tap = moved < 6 && performance.now() - downAt < 300;
    grab = -1; target = null; ptr = ptrPrev = null;
    wrap.classList.remove('dragging');
    removeEventListener('pointermove', onMove);
    removeEventListener('pointerup', endDrag);
    removeEventListener('pointercancel', endDrag);
    if (tap) tug();
  }
  function tug() { wake(); extV = EXT_MAX * 44; pts[N].px = pts[N].x + 1.5; }

  hit.addEventListener('pointerdown', e => {
    if (!dropped) return;
    e.preventDefault();
    try { hit.setPointerCapture(e.pointerId); } catch (_) { }
    startDrag(e, N);
  });
  hit.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tug(); } });
  hit.addEventListener('click', e => e.preventDefault());

  document.addEventListener('pointerdown', e => {
    if (!dropped || e.pointerType !== 'mouse' || e.button !== 0 || grab >= 0 || e.target === hit) return;
    const p = local(e);
    if (p.x < 0 || p.y < 0 || p.x > W || p.y > H) return;
    let best = -1, bd = 11;
    for (let i = 2; i <= N; i++) {
      if (pts[i].y < 0) continue;
      const d = Math.hypot(pts[i].x - p.x, pts[i].y - p.y);
      if (d < bd) { bd = d; best = i; }
    }
    if (best > 0) { e.preventDefault(); startDrag(e, best); }
  });

  const brush = { last: null };
  addEventListener('pointermove', e => {
    if (grab >= 0 || e.pointerType !== 'mouse') return;
    const p = local(e);
    if (p.x < -20 || p.y < -20 || p.x > W + 20 || p.y > H + 20) { brush.last = null; return; }
    if (brush.last) {
      wake();
      const vx = p.x - brush.last.x, vy = p.y - brush.last.y;
      for (let i = 2; i <= N; i++) {
        const q = pts[i], d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d < 16) { const f = (1 - d / 16) * .35; q.x += vx * f; q.y += vy * f * .5; }
      }
    }
    brush.last = p;
  }, { passive: true });

  function pathThrough(c, ps) {
    c.beginPath();
    c.moveTo(ps[0].x, ps[0].y);
    for (let i = 1; i < ps.length - 1; i++) {
      const mx = (ps[i].x + ps[i + 1].x) / 2, my = (ps[i].y + ps[i + 1].y) / 2;
      c.quadraticCurveTo(ps[i].x, ps[i].y, mx, my);
    }
    const l = ps[ps.length - 1]; c.lineTo(l.x, l.y);
  }
  function samples(ps, spacing) {
    const out = [];
    let carry = 0;
    for (let i = 0; i < ps.length - 1; i++) {
      const a = ps[i], b = ps[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1e-6;
      let s = carry;
      while (s < len) { out.push({ x: a.x + dx * s / len, y: a.y + dy * s / len, tx: dx / len, ty: dy / len }); s += spacing; }
      carry = s - len;
    }
    return out;
  }
  function knobPath(c) {
    c.beginPath();
    c.moveTo(-3.1, 6.2);
    c.bezierCurveTo(-3.6, 10.5, -9.6, 13.5, -9.6, 22.5);
    c.bezierCurveTo(-9.6, 30.5, -5.4, 35, 0, 35);
    c.bezierCurveTo(5.4, 35, 9.6, 30.5, 9.6, 22.5);
    c.bezierCurveTo(9.6, 13.5, 3.6, 10.5, 3.1, 6.2);
    c.closePath();
  }
  function drawKnob(c, x, y, ang, shadowOnly) {
    c.save();
    c.translate(x, y); c.rotate(ang - Math.PI / 2); c.scale(knobS, knobS);
    if (shadowOnly) {
      knobPath(c); c.fill();
      c.fillRect(-3.4, -.5, 6.8, 7.5);
      c.restore(); return;
    }
    const fg = c.createLinearGradient(-3.6, 0, 3.6, 0);
    fg.addColorStop(0, '#5b4a2c'); fg.addColorStop(.3, '#e8d59e'); fg.addColorStop(.55, '#b0924f'); fg.addColorStop(1, '#4a3a1f');
    c.fillStyle = fg;
    c.beginPath(); c.roundRect ? c.roundRect(-3.5, -.6, 7, 7.6, 1.2) : c.rect(-3.5, -.6, 7, 7.6); c.fill();
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-3.5, 2.6, 7, .7); c.fillRect(-3.5, 4.4, 7, .6);
    knobPath(c);
    const bg = c.createLinearGradient(-9.6, 0, 9.6, 0);
    bg.addColorStop(0, '#24150c'); bg.addColorStop(.22, '#6b3f22'); bg.addColorStop(.4, '#a8693d');
    bg.addColorStop(.58, '#7c4828'); bg.addColorStop(.85, '#3b2213'); bg.addColorStop(1, '#1d110a');
    c.fillStyle = bg; c.fill();
    c.save(); knobPath(c); c.clip();
    c.strokeStyle = 'rgba(30,14,6,.28)'; c.lineWidth = .55;
    for (let k = -3; k <= 3; k++) {
      c.beginPath(); c.moveTo(k * 2.4 - .6, 8); c.bezierCurveTo(k * 2.9 + 1, 16, k * 2.2 - 1, 26, k * 1.6, 35); c.stroke();
    }
    const hl = c.createRadialGradient(-3.6, 17, .5, -3.6, 17, 9);
    hl.addColorStop(0, 'rgba(255,226,190,.42)'); hl.addColorStop(1, 'rgba(255,226,190,0)');
    c.fillStyle = hl; c.fillRect(-10, 6, 20, 30);
    const bo = c.createLinearGradient(0, 24, 0, 35.5);
    bo.addColorStop(0, 'rgba(0,0,0,0)'); bo.addColorStop(1, 'rgba(0,0,0,.35)');
    c.fillStyle = bo; c.fillRect(-10, 6, 20, 30);
    c.restore();
    c.fillStyle = 'rgba(255,240,220,.38)';
    c.beginPath(); c.ellipse(-4.4, 20.5, 1.1, 5.2, -.08, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  function draw() {
    const c = ctx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    const ps = pts;
    const last = ps[N], prev = ps[N - 1];
    const ang = Math.atan2(last.y - prev.y, last.x - prev.x);

    const sa = parseFloat(getComputedStyle(root).getPropertyValue('--cord-shadow')) || .2;
    c.save();
    c.translate(7, 11);
    if ('filter' in c) c.filter = 'blur(3px)';
    c.strokeStyle = `rgba(0,0,0,${sa * .8})`; c.lineWidth = thick + 1; c.lineCap = 'round';
    pathThrough(c, ps); c.stroke();
    c.fillStyle = `rgba(0,0,0,${sa})`;
    drawKnob(c, last.x, last.y, ang, true);
    c.restore();

    c.lineCap = 'round'; c.lineJoin = 'round';
    pathThrough(c, ps);
    c.strokeStyle = '#6f6455'; c.lineWidth = thick + 1.3; c.stroke();
    c.strokeStyle = '#d6ccba'; c.lineWidth = thick; c.stroke();
    const sm = samples(ps, thick * 1.05);
    c.lineWidth = Math.max(.6, thick * .24);
    c.strokeStyle = 'rgba(96,82,64,.55)';
    c.beginPath();
    for (const q of sm) {
      if (q.y < -2) continue;
      const nx = -q.ty, ny = q.tx, h = thick * .5;
      c.moveTo(q.x - nx * h - q.tx * h * .7, q.y - ny * h - q.ty * h * .7);
      c.lineTo(q.x + nx * h + q.tx * h * .7, q.y + ny * h + q.ty * h * .7);
    }
    c.stroke();
    c.save();
    c.translate(-thick * .2, -thick * .05);
    pathThrough(c, ps);
    c.strokeStyle = 'rgba(255,252,244,.55)'; c.lineWidth = thick * .28; c.stroke();
    c.restore();

    drawKnob(c, last.x, last.y, ang, false);

    const kx = last.x + Math.cos(ang) * 20 * knobS, ky = last.y + Math.sin(ang) * 20 * knobS;
    hit.style.transform = `translate(${kx}px, ${ky}px)`;
  }

  let sleeping = false, still = 0, touchedAt = 0;
  function wake() { still = 0; touchedAt = performance.now(); if (!sleeping) return; sleeping = false; lastT = 0; acc = 0; requestAnimationFrame(loop); }
  window.__cordWake = wake;
  function loop(now) {
    if (!lastT) lastT = now;
    let dt = Math.min((now - lastT) / 1000, 1 / 20); lastT = now;
    updateDrag();
    acc += dt;
    while (acc >= STEP) { step(STEP); acc -= STEP; }
    if (dropped && live && grab < 0 && now - touchedAt > 2500) for (const q of pts) { q.px += (q.x - q.px) * .06; q.py += (q.y - q.py) * .06; }
    draw();
    let motion = Math.abs(extV) + Math.abs(ext);
    for (const q of pts) motion = Math.max(motion, Math.abs(q.x - q.px) + Math.abs(q.y - q.py));
    if (dropped && live && grab < 0 && motion < .06) { if (++still > 30) { for (const q of pts) { q.px = q.x; q.py = q.y; } sleeping = true; return; } } else still = 0;
    requestAnimationFrame(loop);
  }

  layout();
  pts.forEach((p, i) => { p.y = p.py = -HIDDEN - i * seg * .98; p.x = p.px = ax + Math.sin(i * .5) * 1.5; });
  const drop = () => {
    dropped = true;
    for (const p of pts) { p.px = p.x - .45; }
    setTimeout(() => { live = true; }, 900);
  };
  if (document.body.classList.contains('ready')) drop();
  else window.addEventListener('intro:ready', () => setTimeout(drop, 650), { once: true });
  addEventListener('resize', () => { wake(); clearTimeout(layout._t); layout._t = setTimeout(() => { layout(); wake(); }, 100); });
  new MutationObserver(wake).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
  requestAnimationFrame(loop);
})();

// ─── NAVIGATION & FULLSCREEN MENU ───
let closeMenuFn = () => {};
(() => {
  const hdr = $('.hdr'), navOpen = $('#menuBtn'), navClose = $('#navClose'), navm = $('#navm');
  if (!hdr) return;

  let lastY = 0;
  window.addEventListener('scroll', () => {
    const y = window.pageYOffset;
    if (y > 80) hdr.classList.add('scrolled');
    else hdr.classList.remove('scrolled');

    if (y > 300 && y > lastY && !navm?.classList.contains('on')) {
      hdr.classList.add('away');
    } else {
      hdr.classList.remove('away');
    }
    lastY = y;
  }, { passive: true });

  if (navOpen && navm) {
    navOpen.addEventListener('click', () => {
      navm.hidden = false;
      requestAnimationFrame(() => navm.classList.add('open', 'on'));
      stopScroll();
    });
  }

  function closeMenu() {
    if (!navm || navm.hidden) return;
    navm.classList.remove('open', 'on');
    setTimeout(() => { navm.hidden = true; startScroll(); }, 350);
  }
  closeMenuFn = closeMenu;

  navClose?.addEventListener('click', closeMenu);
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && navm && !navm.hidden) closeMenu(); });

  $$('[data-go]').forEach(b => {
    b.addEventListener('click', e => {
      e.preventDefault();
      closeMenu();
      scrollToId(b.dataset.go);
    });
  });
})();

// ─── 3D FLIP DESK CALENDAR (#cal) ───
(function flipCalendar() {
  const SKILLS = [
    'iOS Developer',
    'Android Developer',
    'Flutter Builder',
    'On-Device ML',
    'Full-Stack Dev'
  ];
  const HOLD = 1800, FLIP = 1250;
  const cal = $('#cal'); if (!cal) return;
  const body = $('.cal__body', cal), leaf = $('.cal__leaf', cal);
  const under = $('[data-under]', cal), face = $('.cal__face', cal);
  const measure = $('.cal__measure', cal), rings = $('.cal__rings', cal);
  const n = SKILLS.length;
  let i = 0, started = false;

  const paint = (page, k) => {
    $('.cal__word', page).textContent = SKILLS[k];
    $('.cal__no', page).textContent = `${String(k + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
  };
  paint(face, 0);
  paint(under, 1);

  function fit() {
    cal.style.fontSize = '';
    const fs = parseFloat(getComputedStyle(cal).fontSize) || 16;
    if (measure) {
      measure.innerHTML = SKILLS.map(w => `<span style="display:inline-block;white-space:nowrap">${w}</span>`).join('');
      const widths = Array.from(measure.children).map(c => c.getBoundingClientRect().width);
      const max = Math.max(0, ...widths);
      const wEm = max / fs + 1.45;
      body.style.setProperty('--cal-w', wEm.toFixed(3) + 'em');
      cal.style.setProperty('--cal-w', wEm.toFixed(3) + 'em');
      const avail = (cal.closest('.h1')?.getBoundingClientRect().width || window.innerWidth) - fs * 0.25;
      const need = wEm * fs;
      if (need > avail && avail > 0) {
        cal.style.fontSize = (fs * avail / need).toFixed(2) + 'px';
      }
      const count = Math.max(5, Math.round((wEm - 0.64) / 0.7) + 1);
      rings.innerHTML = '<i></i>'.repeat(count);
      cal.querySelectorAll('.cal__holes').forEach(h => h.innerHTML = '<i></i>'.repeat(count));
    }
  }
  fit();
  document.fonts?.ready.then(fit);
  window.addEventListener('resize', () => {
    clearTimeout(fit._t);
    fit._t = setTimeout(fit, 120);
  });

  function flip() {
    if (document.hidden) { setTimeout(flip, 600); return; }
    const next = (i + 1) % n;
    if (reduced) {
      i = next;
      paint(face, i);
      paint(under, (i + 1) % n);
      setTimeout(flip, HOLD + 700);
      return;
    }

    const timing = { duration: FLIP, easing: 'cubic-bezier(.5,.05,.2,1)', fill: 'forwards' };

    face.animate([
      { opacity: 1 },
      { opacity: 1, offset: .22 },
      { opacity: 0, offset: .24 },
      { opacity: 0 }
    ], { duration: FLIP, easing: 'linear', fill: 'forwards' });

    $('.cal__rear', leaf).animate([
      { filter: 'brightness(1)' },
      { filter: 'brightness(1.02)', offset: .29 },
      { filter: 'brightness(.96)', offset: .45 },
      { filter: 'brightness(.9)' }
    ], { duration: FLIP, easing: 'linear', fill: 'forwards' });

    const a = leaf.animate([
      { transform: 'translateZ(.004em) rotateX(0deg)' },
      { transform: 'translateZ(.004em) rotateX(352deg)' }
    ], timing);

    $('.cal__shade', face).animate([
      { opacity: 0 },
      { opacity: .45, offset: .2 },
      { opacity: 0, offset: .275 },
      { opacity: 0 }
    ], { duration: FLIP, easing: 'linear', fill: 'forwards' });

    $('.cal__shade', under).animate([
      { opacity: .7 },
      { opacity: 0 }
    ], { duration: FLIP * .9, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' });

    a.onfinish = () => {
      i = next;
      paint(face, i);
      leaf.getAnimations({ subtree: true }).forEach(x => x.cancel());
      cal.querySelectorAll('.cal__shade').forEach(sh => sh.getAnimations().forEach(x => x.cancel()));
      paint(under, (i + 1) % n);
      setTimeout(flip, HOLD);
    };
  }

  const start = () => {
    if (started) return;
    started = true;
    setTimeout(flip, 1400);
  };

  if (document.body.classList.contains('ready')) start();
  else window.addEventListener('intro:ready', start, { once: true });
})();

// ─── HERO PORTRAIT LIQUID SCRATCH REVEAL ───
function liquidReveal(stage, canvas, afterSrc, { brushRadius = 140, decay = 0.016 } = {}) {
  if (reduced) { canvas?.remove(); return; }
  const base = stage.querySelector('img');
  if (!base || !canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const mk = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; };
  const [bwC, bwX] = mk(), [colC, colX] = mk(), [mask, mX] = mk(), [tmp, tX] = mk();

  let w = 0, h = 0, dirty = false;
  const afterImg = new Image();
  afterImg.src = afterSrc;

  function resize() {
    w = stage.clientWidth; h = stage.clientHeight;
    if (!w || !h) return;
    [canvas, bwC, colC, mask, tmp].forEach(c => {
      c.width = w * dpr;
      c.height = h * dpr;
    });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const drawAspect = (context, img) => {
      if (!img.complete || !img.naturalWidth) return;
      const nw = img.naturalWidth, nh = img.naturalHeight;
      const s = Math.max((w * dpr) / nw, (h * dpr) / nh);
      const dw = nw * s, dh = nh * s;
      context.drawImage(img, (w * dpr - dw) / 2, (h * dpr - dh) / 2, dw, dh);
    };

    if (base.complete) drawAspect(bwX, base);
    if (afterImg.complete) drawAspect(colX, afterImg);
    dirty = true;
    scheduleRender();
  }

  base.onload = resize;
  afterImg.onload = resize;
  window.addEventListener('resize', resize);
  window.addEventListener('intro:ready', resize, { once: true });

  let trail = [];
  let rafId = null;

  function scheduleRender() {
    if (!rafId) rafId = requestAnimationFrame(render);
  }

  function addPoint(x, y) {
    trail.push({ x: x * dpr, y: y * dpr, r: brushRadius * dpr, a: 1 });
    dirty = true;
    scheduleRender();
  }

  stage.addEventListener('pointermove', e => {
    const r = stage.getBoundingClientRect();
    addPoint(e.clientX - r.left, e.clientY - r.top);
  });
  stage.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    const r = stage.getBoundingClientRect();
    addPoint(e.clientX - r.left, e.clientY - r.top);
  });
  stage.addEventListener('touchmove', e => {
    if (e.touches && e.touches[0]) {
      const r = stage.getBoundingClientRect();
      addPoint(e.touches[0].clientX - r.left, e.touches[0].clientY - r.top);
    }
  }, { passive: true });

  function render() {
    rafId = null;
    if (dirty && w && h) {
      mX.clearRect(0, 0, w * dpr, h * dpr);
      for (let i = trail.length - 1; i >= 0; i--) {
        const p = trail[i];
        p.a -= decay;
        if (p.a <= 0) { trail.splice(i, 1); continue; }
        const grad = mX.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        grad.addColorStop(0, `rgba(255,255,255,${p.a})`);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        mX.fillStyle = grad;
        mX.beginPath();
        mX.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        mX.fill();
      }

      tX.clearRect(0, 0, w * dpr, h * dpr);
      tX.drawImage(colC, 0, 0);
      tX.globalCompositeOperation = 'destination-in';
      tX.drawImage(mask, 0, 0);
      tX.globalCompositeOperation = 'source-over';

      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(bwC, 0, 0, w, h);
      ctx.drawImage(tmp, 0, 0, w, h);

      if (trail.length === 0) dirty = false;
      else scheduleRender();
    }
  }
  resize();
}

// ─── HOLOGRAPHIC 24K GOLD DEVELOPER CARD (#holo) ───
(() => {
  const layer = $('#holo'), openBtn = $('#holoOpen'), closeBtn = $('#holoClose');
  const hc = $('#hc'), ld = $('#holoLd'), lite = $('#holoLite'), pct = $('#holoPct');
  if (!layer || !openBtn || !hc) return;

  let isOpen = false, tx = 0, ty = 0, cx = 0, cy = 0, held = false, loop = 0, t0 = 0;
  const RX = 12, RY = 15;

  function step(now) {
    const sway = held ? 0 : 1;
    const t = (now - t0) / 1000;
    cx += ((tx + sway * Math.sin(t * 0.62) * 0.34) - cx) * 0.12;
    cy += ((ty + sway * Math.sin(t * 0.47 + 1.1) * 0.22) - cy) * 0.12;

    hc.style.setProperty('--px', cx.toFixed(4));
    hc.style.setProperty('--py', cy.toFixed(4));
    hc.style.setProperty('--ry', (cx * RY).toFixed(2) + 'deg');
    hc.style.setProperty('--rx', (-cy * RX).toFixed(2) + 'deg');
    hc.style.setProperty('--lift', Math.min(1, Math.hypot(cx, cy) * 1.3).toFixed(3));
    loop = requestAnimationFrame(step);
  }

  function openCard() {
    if (isOpen) return;
    isOpen = true;
    layer.hidden = false;
    requestAnimationFrame(() => layer.classList.add('on'));
    stopScroll();

    let p = 0;
    const iv = setInterval(() => {
      p += 14;
      if (pct) pct.textContent = `${Math.min(100, p)}%`;
      if (p >= 100) {
        clearInterval(iv);
        ld?.classList.add('out');
        lite.hidden = false;
        requestAnimationFrame(() => lite.classList.add('in'));
        t0 = performance.now();
        loop = requestAnimationFrame(step);
      }
    }, 30);
  }

  function closeCard() {
    if (!isOpen) return;
    isOpen = false;
    cancelAnimationFrame(loop);
    layer.classList.remove('on');
    lite.classList.remove('in');
    setTimeout(() => {
      layer.hidden = true;
      lite.hidden = true;
      ld?.classList.remove('out');
      if (pct) pct.textContent = '0%';
      startScroll();
    }, 350);
  }

  openBtn.addEventListener('click', e => { e.stopPropagation(); openCard(); });
  closeBtn?.addEventListener('click', closeCard);
  layer.addEventListener('click', e => { if (e.target === layer) closeCard(); });
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen) closeCard(); });

  hc.addEventListener('pointermove', e => {
    const r = hc.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    held = true;
  });
  hc.addEventListener('pointerleave', () => { tx = 0; ty = 0; held = false; });
  hc.addEventListener('click', () => { hc.classList.toggle('flip'); });
})();

// ─── HERO AUTOPLAY VIDEO & INTRO VIDEO REEL MODAL (#heroVideo & #reelModal) ───
(() => {
  const heroVideo = $('#heroVideo'), heroMuteBtn = $('#heroMuteBtn');
  if (heroVideo) {
    const startHeroPlay = () => {
      heroVideo.muted = true;
      heroVideo.play().catch(() => {});
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startHeroPlay, { once: true });
    else startHeroPlay();
    window.addEventListener('intro:ready', () => heroVideo.play().catch(() => {}), { once: true });

    heroMuteBtn?.addEventListener('click', e => {
      e.stopPropagation();
      heroVideo.muted = !heroVideo.muted;
      if (heroVideo.paused) heroVideo.play().catch(() => {});
      heroMuteBtn.textContent = heroVideo.muted ? '🔇 Sound' : '🔊 Sound On';
      heroMuteBtn.setAttribute('aria-pressed', String(!heroVideo.muted));
    });
  }

  const modal = $('#reelModal'), openBtn = $('#reelOpen'), closeBtn = $('#reelClose');
  const video = $('#reelVideo'), playBtn = $('#reelPlayBtn'), muteBtn = $('#reelMuteBtn');
  const bar = $('#reelBar'), fill = $('#reelFill');
  if (!modal || !openBtn || !video) return;

  function updateBtns() {
    if (playBtn) playBtn.textContent = video.paused ? '▶ Play' : '⏸ Pause';
    if (muteBtn) muteBtn.textContent = video.muted ? '🔇 Muted' : '🔊 Sound On';
  }

  function openReel() {
    if (heroVideo && !heroVideo.paused) heroVideo.pause();
    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add('open'));
    stopScroll();
    video.currentTime = heroVideo ? heroVideo.currentTime : 0;
    video.muted = false;
    video.play().catch(() => {
      video.muted = true;
      video.play().catch(() => {});
    }).finally(updateBtns);
  }

  function closeReel() {
    video.pause();
    modal.classList.remove('open');
    setTimeout(() => {
      modal.hidden = true;
      startScroll();
      if (heroVideo) heroVideo.play().catch(() => {});
    }, 350);
  }

  openBtn.addEventListener('click', e => { e.stopPropagation(); openReel(); });
  closeBtn?.addEventListener('click', closeReel);
  modal.addEventListener('click', e => { if (e.target === modal) closeReel(); });
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeReel(); });

  playBtn?.addEventListener('click', () => {
    if (video.paused) video.play(); else video.pause();
    updateBtns();
  });
  muteBtn?.addEventListener('click', () => {
    video.muted = !video.muted;
    updateBtns();
  });
  video.addEventListener('timeupdate', () => {
    if (video.duration && fill) {
      fill.style.width = `${(video.currentTime / video.duration) * 100}%`;
    }
  });
  bar?.addEventListener('click', e => {
    const r = bar.getBoundingClientRect();
    if (video.duration) video.currentTime = ((e.clientX - r.left) / r.width) * video.duration;
  });
})();

// ─── HERO ROTATING CONTROL CARD (#hcard) ───
(() => {
  const hcard = $('#hcard'); if (!hcard) return;
  const slides = $$('.slide', hcard);
  const dots = $$('.dots i', hcard);
  const iconImg = $('#hcardIcon');
  const prevBtn = $('#hcardPrev');
  const nextBtn = $('#hcardNext');
  const N = slides.length;
  if (!N) return;

  const ICONS = [
    'assets/renal-icon-appstore.png',
    'assets/corecare-icon-appstore.png',
    'assets/ashcrypt-icon.png',
    'assets/hair-icon-appstore.png',
    'assets/voxbuds-icon.png',
    'assets/hair-icon.png'
  ];

  let cur = 0, timer = null, isHovered = false;

  function show(i) {
    cur = (i + N) % N;
    slides.forEach((s, idx) => {
      const on = idx === cur;
      s.classList.toggle('active', on);
      s.style.opacity = on ? '1' : '0';
      s.style.transform = on ? 'none' : 'translateY(6px)';
      s.style.pointerEvents = on ? 'auto' : 'none';
    });
    dots.forEach((d, idx) => d.classList.toggle('on', idx === cur));
    if (iconImg && ICONS[cur]) {
      iconImg.style.opacity = '0.35';
      iconImg.style.transform = 'scale(0.92)';
      setTimeout(() => {
        iconImg.src = ICONS[cur];
        iconImg.style.opacity = '1';
        iconImg.style.transform = 'none';
      }, 150);
    }
  }

  function next() { show(cur + 1); }
  function prev() { show(cur - 1); }

  prevBtn?.addEventListener('click', e => { e.stopPropagation(); prev(); startTimer(); });
  nextBtn?.addEventListener('click', e => { e.stopPropagation(); next(); startTimer(); });
  dots.forEach((d, idx) => {
    d.style.cursor = 'pointer';
    d.addEventListener('click', e => { e.stopPropagation(); show(idx); startTimer(); });
  });

  hcard.addEventListener('click', () => {
    const activeSlide = slides[cur];
    const doorIdx = activeSlide ? parseInt(activeSlide.dataset.door || '0', 10) : 0;
    window.openDoor?.(doorIdx);
  });

  function startTimer() {
    if (timer) clearInterval(timer);
    timer = setInterval(() => {
      if (!isHovered && !document.hidden) next();
    }, 3800);
  }

  hcard.addEventListener('mouseenter', () => { isHovered = true; });
  hcard.addEventListener('mouseleave', () => { isHovered = false; });

  show(0);
  startTimer();
})();

// ══════════════════════════════════════════════════════════════
// ─── 3D DOORS SYSTEM & WALK-THROUGH EXHIBITION ROOM ───
// ══════════════════════════════════════════════════════════════

const ROOMS_DATA = [
  {
    id: 'ios',
    doorName: 'Door 01 · iOS & SwiftUI Apps',
    title: 'iOS Native & Apple App Store',
    desc: 'Native iOS applications built with Swift, SwiftUI, UIKit, Combine, Swift Concurrency, and on-device TensorFlow Lite — from interface design through TestFlight and App Store Connect releases.',
    count: '03 Featured App Store Apps',
    accent: '#22304a',
    projects: [
      {
        icon: '🔬',
        iconImg: 'assets/renal-icon-appstore.png',
        isStoreApp: true,
        screenshots: [
          'assets/renal-screen-1.png',
          'assets/renal-screen-2.png',
          'assets/renal-screen-3.png',
          'assets/renal-screen-4.png'
        ],
        iconBg: '#0c1b2e',
        num: '01 / 03',
        category: 'iOS · TFLite YOLOv8 CT AI',
        title: 'SIMATS Renal Calculi',
        sub: 'CT Scan Kidney Stone Detection · Apple App Store',
        desc: 'Detects kidney stones in CT scans by running a YOLOv8 TensorFlow Lite model fully on-device, with tensor decoding, confidence thresholding, and Non-Maximum Suppression in Swift. Features CT-image validation and separate patient/doctor PHP REST flows.',
        tags: ['SwiftUI', 'TensorFlow Lite', 'YOLOv8', 'PhotosUI', 'Network', 'CocoaPods'],
        liveLink: 'https://apps.apple.com/in/app/simats-renal-calculi/id6761052101',
        liveText: 'View on App Store ↗',
        gitLink: 'https://github.com/Barani2504/Renal-Calculi',
        gitText: 'GitHub Repo ↗',
        note: 'Live on Apple App Store · 52 MB · iOS & iPadOS',
        screenBg: 'radial-gradient(circle at 50% 20%, #102a43 0%, #09131f 80%)'
      },
      {
        icon: '❤️',
        iconImg: 'assets/corecare-icon-appstore.png',
        isStoreApp: true,
        screenshots: [
          'assets/corecare-screen-1.png',
          'assets/corecare-screen-2.png',
          'assets/corecare-screen-3.png',
          'assets/corecare-screen-4.png'
        ],
        iconBg: '#102b22',
        num: '02 / 03',
        category: 'iOS · AVFoundation PPG & PDFKit',
        title: 'CoreCare (iOS)',
        sub: 'Self-Monitoring & Cardiac Care · Apple App Store',
        desc: 'Measures heart rate from the iPhone camera and torch via PPG signal processing and tracks BP, blood sugar, weight/BMI, and guided breathing. Includes Swift Charts trend dashboards, multi-page PDFKit reports, and PHP/MySQL REST APIs.',
        tags: ['SwiftUI', 'AVFoundation', 'Swift Charts', 'PDFKit', 'URLSession', 'PHP/MySQL'],
        liveLink: 'https://apps.apple.com/in/app/corecare/id6753789920',
        liveText: 'View on App Store ↗',
        gitLink: 'https://github.com/Barani2504/Corecare_iOS',
        gitText: 'GitHub Repo ↗',
        note: 'Live on Apple App Store · Version 2.0 · 16 MB',
        screenBg: 'radial-gradient(circle at 50% 20%, #12352a 0%, #091913 80%)'
      },
      {
        icon: '🌿',
        iconImg: 'assets/hair-icon-appstore.png',
        isStoreApp: true,
        screenshots: [
          'assets/hair-screen-1.png',
          'assets/hair-screen-2.png',
          'assets/hair-screen-3.png',
          'assets/hair-screen-4.png',
          'assets/hair-screen-5.png',
          'assets/hair-screen-6.png',
          'assets/hair-screen-7.png'
        ],
        iconBg: '#2b2412',
        num: '03 / 03',
        category: 'iOS · SwiftUI MVVM',
        title: 'Hair Journey Tracker',
        sub: 'Patient–Doctor Hair Care Platform · Apple App Store',
        desc: 'Features a 13-question analysis quiz, 4 scalp photo uploads, baseline vs 3-month vs 6-month comparison via a custom draggable slider, doctor review & prescription workflows, and recurring serum-reminder notifications.',
        tags: ['SwiftUI', 'MVVM', 'UserNotifications', 'PhotosUI', 'URLSession', 'PHP/MySQL'],
        liveLink: 'https://apps.apple.com/in/app/hairjourneytracker/id6760697820',
        liveText: 'View on App Store ↗',
        gitLink: 'https://github.com/Barani2504/Hair-journey-tracker',
        gitText: 'GitHub Repo ↗',
        note: 'Live on Apple App Store · Size-Class Adaptive',
        screenBg: 'radial-gradient(circle at 50% 20%, #2f2612 0%, #141007 80%)'
      }
    ]
  },
  {
    id: 'android',
    doorName: 'Door 02 · Android & Flutter',
    title: 'Android (Kotlin/Compose) & Flutter',
    desc: 'Native Android engineering with Kotlin, Jetpack Compose (Material 3), Hilt DI, Room, WorkManager, CameraX, and Tink AES-256-GCM — alongside Flutter cross-platform builds.',
    count: '03 Featured Mobile Projects',
    accent: '#4a3540',
    projects: [
      {
        icon: '🔐',
        iconImg: 'assets/ashcrypt-icon.png',
        iconBg: '#0f0a12',
        num: '01 / 03',
        isStoreApp: true,
        storeType: 'web',
        category: 'Android (app/) + Spring Boot (backend/)',
        title: 'AshCrypt (Codeingo) — CNS Learning App',
        sub: 'Kotlin · Jetpack Compose · Hilt · Room · WorkManager · Tink',
        desc: 'Duolingo-style Cryptography & Network Security Android app with 290+ Kotlin source files, an 11-chapter curriculum, 35 interactive cipher arenas, offline-first Room + WorkManager outbox, Tink AES-256-GCM security, 30 unit tests & Macrobenchmark.',
        tags: ['Kotlin', 'Jetpack Compose', 'Hilt & Room', 'WorkManager', 'Tink AES-256-GCM', 'Macrobenchmark'],
        urlBar: 'github.com/Barani2504/Code_in_go_android',
        liveLink: 'https://github.com/Barani2504/Code_in_go_android',
        liveText: 'View Repo on GitHub ↗',
        note: '290+ Kotlin Files · 30 Unit Tests · R8 Minified',
        screenBg: '#0d1117',
        webMockupHtml: `
          <div style="padding:22px;color:#E8E4E0;font-family:ui-monospace,Menlo,monospace;font-size:12px;line-height:1.6;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
              <span style="color:#4ade80;font-weight:700;">● ASHCRYPT ANDROID (app/)</span>
              <span style="opacity:.65;">290+ .kt · 30 Tests</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
              <div style="background:rgba(255,255,255,.06);padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.1);">
                <div style="font-size:10px;opacity:.6;">CURRICULUM</div>
                <div style="font-size:15px;font-weight:700;color:#fde047;">11 Ch · 35 Arenas</div>
              </div>
              <div style="background:rgba(255,255,255,.06);padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.1);">
                <div style="font-size:10px;opacity:.6;">OFFLINE + VAULT</div>
                <div style="font-size:15px;font-weight:700;color:#93c5fd;">Room + Tink AES</div>
              </div>
            </div>
            <div style="background:rgba(34,197,94,.1);border:1px solid rgba(34,197,94,.3);padding:10px 12px;border-radius:10px;color:#bbf7d0;">
              WorkManager sync outbox ↔ backend/ Spring Boot REST API
            </div>
          </div>
        `
      },
      {
        icon: '💓',
        iconBg: '#122b23',
        num: '02 / 03',
        isStoreApp: true,
        storeType: 'web',
        category: 'Android (app/) · CameraX PPG',
        title: 'CoreCare (Android)',
        sub: 'Kotlin · Jetpack Compose · CameraX PPG · 19 PHP Endpoints',
        desc: 'Built with Material 3, Navigation Compose, and Retrofit/OkHttp across 19 PHP REST endpoints. Measures live BPM every 5s via CameraX red-channel extraction, FIR band-pass filtering, Savitzky–Golay smoothing, adaptive peak detection, and FFT, plus A4 PDF export.',
        tags: ['Kotlin', 'Jetpack Compose', 'CameraX PPG', 'Retrofit/OkHttp', 'DataStore', 'PdfDocument'],
        urlBar: 'github.com/Barani2504/Corecare_android',
        liveLink: 'https://github.com/Barani2504/Corecare_android',
        liveText: 'View Repo on GitHub ↗',
        note: 'Live BPM / 5s · Custom Canvas Charts · A4 PDF Export',
        screenBg: '#0d1117',
        webMockupHtml: `
          <div style="padding:22px;color:#E8E4E0;font-family:ui-monospace,Menlo,monospace;font-size:12px;line-height:1.6;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
              <span style="color:#4ade80;font-weight:700;">● CAMERAX PPG PIPELINE</span>
              <span style="opacity:.65;">5s Live BPM · 30fps</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
              <div style="background:rgba(255,255,255,.06);padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.1);">
                <div style="font-size:10px;opacity:.6;">SIGNAL DSP</div>
                <div style="font-size:15px;font-weight:700;color:#fde047;">FIR + Savitzky–Golay</div>
              </div>
              <div style="background:rgba(255,255,255,.06);padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.1);">
                <div style="font-size:10px;opacity:.6;">SYNC &amp; EXPORT</div>
                <div style="font-size:15px;font-weight:700;color:#93c5fd;">19 PHP APIs + PDF</div>
              </div>
            </div>
            <div style="background:rgba(34,197,94,.1);border:1px solid rgba(34,197,94,.3);padding:10px 12px;border-radius:10px;color:#bbf7d0;">
              Red-channel FFT peak detection + DataStore Flow session persistence
            </div>
          </div>
        `
      },
      {
        icon: '🎧',
        iconImg: 'assets/voxbuds-icon.png',
        iconBg: '#0c1024',
        num: '03 / 03',
        isStoreApp: true,
        storeType: 'web',
        category: 'Flutter (android/ + ios/) · Web (src/)',
        title: 'VoxBuds — Flutter Mobile & Web App',
        sub: 'Flutter · Dart · Android &amp; iOS · TypeScript/Vite Prototype',
        desc: 'Cross-platform Flutter mobile application targeting iOS and Android from a shared Dart codebase with localization (l10n), automated dart tests, and CI workflows—paired with the TypeScript/Vite voxbuds_proto web frontend.',
        tags: ['Flutter', 'Dart', 'Android & iOS', 'l10n', 'TypeScript', 'Vite'],
        urlBar: 'github.com/Barani2504/voxbuds_flutter',
        liveLink: 'https://github.com/Barani2504/voxbuds_flutter',
        liveText: 'Flutter Repo ↗',
        gitLink: 'https://github.com/Barani2504/voxbuds_proto',
        gitText: 'Web Repo ↗',
        note: 'Cross-Platform android/ + ios/ + Web Prototype',
        screenBg: '#0d1117',
        webMockupHtml: `
          <div style="padding:22px;color:#E8E4E0;font-family:ui-monospace,Menlo,monospace;font-size:12px;line-height:1.6;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
              <span style="color:#4ade80;font-weight:700;">● VOXBUDS MULTI-TARGET</span>
              <span style="opacity:.65;">Dart 3.14 + Vite</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
              <div style="background:rgba(255,255,255,.06);padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.1);">
                <div style="font-size:10px;opacity:.6;">MOBILE TARGETS</div>
                <div style="font-size:15px;font-weight:700;color:#fde047;">android/ + ios/</div>
              </div>
              <div style="background:rgba(255,255,255,.06);padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.1);">
                <div style="font-size:10px;opacity:.6;">WEB FRONTEND</div>
                <div style="font-size:15px;font-weight:700;color:#93c5fd;">TypeScript + Vite</div>
              </div>
            </div>
            <div style="background:rgba(34,197,94,.1);border:1px solid rgba(34,197,94,.3);padding:10px 12px;border-radius:10px;color:#bbf7d0;">
              lib/ + packages/ + l10n.yaml + dart_test.yaml
            </div>
          </div>
        `
      }
    ]
  },
  {
    id: 'fullstack',
    doorName: 'Door 03 · Full-Stack & RAG',
    title: 'Web Frontend & Backend Systems',
    desc: 'Dockerized load-balanced web frontend/backend clusters (codego-platform/ + backend/), NOVA React/Python full-stack assistant (nova-assistant/ + nova-backend/), and PHP/MySQL mobile REST APIs.',
    count: '03 Featured Web & Backend Systems',
    accent: '#7a8670',
    projects: [
      {
        icon: '⚡',
        iconBg: '#121820',
        num: '01 / 03',
        isStoreApp: true,
        storeType: 'web',
        category: 'Web Frontend (codego-platform/) + Backend (backend/)',
        title: 'CodeGoAI — Load-Balanced Judge0 & RAG',
        sub: 'React/Vite · NestJS · NGINX · 4× API + 4× Workers · Redis · Judge0',
        desc: 'Multi-language code execution platform orchestrating an NGINX load balancer across 4× NestJS API servers, 4× workers, Postgres, Redis caching, and Judge0 sandboxes—paired with a React/Vite frontend and RAG code assistant.',
        tags: ['React & Vite', 'NestJS', 'NGINX', 'Redis', 'Judge0', 'Docker', 'RAG AI'],
        urlBar: 'github.com/Barani2504/Codego_Compiler',
        liveLink: 'https://github.com/Barani2504/Codego_Compiler',
        liveText: 'View Repo on GitHub ↗',
        note: 'codego-platform/ + backend/ + nginx/ Docker Cluster',
        screenBg: '#0d1117',
        webMockupHtml: `
          <div style="padding:22px;color:#E8E4E0;font-family:ui-monospace,Menlo,monospace;font-size:12px;line-height:1.6;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
              <span style="color:#4ade80;font-weight:700;">● CODEGOAI CLUSTER</span>
              <span style="opacity:.65;">NGINX + 4× API + 4× Workers</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
              <div style="background:rgba(255,255,255,.06);padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.1);">
                <div style="font-size:10px;opacity:.6;">CACHE &amp; DB</div>
                <div style="font-size:15px;font-weight:700;color:#fde047;">Redis + Postgres</div>
              </div>
              <div style="background:rgba(255,255,255,.06);padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.1);">
                <div style="font-size:10px;opacity:.6;">SANDBOX</div>
                <div style="font-size:15px;font-weight:700;color:#93c5fd;">Judge0 Multi-Lang</div>
              </div>
            </div>
            <div style="background:rgba(34,197,94,.1);border:1px solid rgba(34,197,94,.3);padding:10px 12px;border-radius:10px;color:#bbf7d0;">
              codego-platform/ + backend/ NestJS + RAG Assistant
            </div>
          </div>
        `
      },
      {
        icon: '🎙️',
        iconBg: '#251e2c',
        num: '02 / 03',
        isStoreApp: true,
        storeType: 'web',
        category: 'Web Frontend (nova-assistant/) + Backend (nova-backend/)',
        title: 'NOVA (`skiba`) — AI Web & API Platform',
        sub: 'React + TypeScript + Vite · Python Docker Backend',
        desc: 'Full-stack voice-driven AI assistant combining a React/TypeScript/Vite frontend (nova-assistant/) with a Dockerized Python backend service (nova-backend/) for multi-modal reasoning and task automation.',
        tags: ['TypeScript', 'React & Vite', 'Python Backend', 'Docker', 'Render'],
        urlBar: 'github.com/Barani2504/skiba',
        liveLink: 'https://github.com/Barani2504/skiba',
        liveText: 'View Repo on GitHub ↗',
        note: 'nova-assistant/ Frontend + nova-backend/ API',
        screenBg: '#0d1117',
        webMockupHtml: `
          <div style="padding:22px;color:#E8E4E0;font-family:ui-monospace,Menlo,monospace;font-size:12px;line-height:1.6;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
              <span style="color:#4ade80;font-weight:700;">● NOVA FULL-STACK</span>
              <span style="opacity:.65;">Vite TS + Python API</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
              <div style="background:rgba(255,255,255,.06);padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.1);">
                <div style="font-size:10px;opacity:.6;">FRONTEND</div>
                <div style="font-size:15px;font-weight:700;color:#fde047;">nova-assistant/</div>
              </div>
              <div style="background:rgba(255,255,255,.06);padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.1);">
                <div style="font-size:10px;opacity:.6;">BACKEND</div>
                <div style="font-size:15px;font-weight:700;color:#93c5fd;">nova-backend/</div>
              </div>
            </div>
            <div style="background:rgba(34,197,94,.1);border:1px solid rgba(34,197,94,.3);padding:10px 12px;border-radius:10px;color:#bbf7d0;">
              Dockerfile + render.yaml + Vite TypeScript client
            </div>
          </div>
        `
      },
      {
        icon: '🗄️',
        iconBg: '#1b221e',
        num: '03 / 03',
        isStoreApp: true,
        storeType: 'web',
        category: 'Backend · 19+ PHP/MySQL Endpoints',
        title: 'Optimized Clinical Mobile REST Backends',
        sub: 'PHP · MySQL · Query Optimization · Auth & Offline Sync',
        desc: 'Built and query-optimized PHP/MySQL REST backends powering CoreCare (19 endpoints across iOS & Android), SIMATS Renal Calculi, and Hair Journey Tracker—reducing API latency for reliable mobile sync.',
        tags: ['PHP', 'MySQL', 'REST APIs', 'Query Tuning', 'JSON', 'Auth'],
        urlBar: 'github.com/Barani2504 · Clinical APIs',
        liveLink: 'https://apps.apple.com/in/app/corecare/id6753789920',
        liveText: 'See Live in CoreCare ↗',
        note: 'Powers Live App Store & Android Clients',
        screenBg: '#0e1411',
        webMockupHtml: `
          <div style="padding:22px;color:#E8E4E0;font-family:ui-monospace,Menlo,monospace;font-size:12px;line-height:1.6;">
            <div style="color:#D6B26E;font-weight:700;margin-bottom:10px;">19 PHP/MySQL Endpoints · Optimized Queries</div>
            <div style="background:rgba(255,255,255,.05);padding:12px;border-radius:10px;border:1px solid rgba(255,255,255,.1);">
              POST /vitals/sync · PPG BPM + BP + Sugar<br>
              POST /renal/case · CT Annotated Result<br>
              POST /hair/review · Doctor Remarks &amp; Rx
            </div>
          </div>
        `
      }
    ]
  },
  {
    id: 'ai',
    doorName: 'Door 04 · On-Device ML & AI',
    title: 'TensorFlow Lite, PPG DSP & Voice AI',
    desc: 'On-device YOLOv8 TensorFlow Lite inference in Swift, real-time smartphone camera PPG signal processing (FIR, Savitzky–Golay, FFT), and full-stack AI assistants.',
    count: '02 Featured On-Device AI Pipelines',
    accent: '#a4552c',
    projects: [
      {
        icon: '🧠',
        iconBg: '#2b1b16',
        num: '01 / 02',
        isStoreApp: true,
        storeType: 'web',
        category: 'On-Device ML · YOLOv8 & TFLite',
        title: 'YOLOv8 CT Scan Stone Detection',
        sub: 'TensorFlow Lite · Swift NMS · CT Validation',
        desc: 'Runs a YOLOv8 TensorFlow Lite model fully on-device in Swift—implementing tensor decoding, confidence thresholding, Non-Maximum Suppression, and aspect-ratio/grayscale CT validation.',
        tags: ['TensorFlow Lite', 'YOLOv8', 'Swift NMS', 'CT Image Check', 'Offline ML'],
        urlBar: 'github.com/Barani2504/Renal-Calculi',
        liveLink: 'https://apps.apple.com/in/app/simats-renal-calculi/id6761052101',
        liveText: 'App Store ↗',
        gitLink: 'https://github.com/Barani2504/Renal-Calculi',
        gitText: 'GitHub Repo ↗',
        note: '100% Offline Inference · Zero Server Dependency',
        screenBg: '#0d1117',
        webMockupHtml: `
          <div style="padding:22px;color:#E8E4E0;font-family:ui-monospace,Menlo,monospace;font-size:12px;line-height:1.6;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
              <span style="color:#4ade80;font-weight:700;">● YOLOV8 TFLITE INFERENCE</span>
              <span style="opacity:.65;">100% On-Device</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
              <div style="background:rgba(255,255,255,.06);padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.1);">
                <div style="font-size:10px;opacity:.6;">DETECTOR</div>
                <div style="font-size:15px;font-weight:700;color:#fde047;">Tensor + Swift NMS</div>
              </div>
              <div style="background:rgba(255,255,255,.06);padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.1);">
                <div style="font-size:10px;opacity:.6;">VALIDATION</div>
                <div style="font-size:15px;font-weight:700;color:#93c5fd;">CT Grayscale Check</div>
              </div>
            </div>
            <div style="background:rgba(34,197,94,.1);border:1px solid rgba(34,197,94,.3);padding:10px 12px;border-radius:10px;color:#bbf7d0;">
              Outputs stone count, estimated size (mm), location &amp; annotated scan
            </div>
          </div>
        `
      },
      {
        icon: '📈',
        iconBg: '#1b262c',
        num: '02 / 02',
        isStoreApp: true,
        storeType: 'web',
        category: 'Biomedical DSP · Camera PPG',
        title: 'CameraX & AVFoundation PPG Pipeline',
        sub: 'FIR Band-Pass · Savitzky–Golay · Adaptive Peaks · FFT',
        desc: 'Extracts red-channel intensity from the phone camera & torch, applies FIR band-pass filtering, Savitzky–Golay smoothing, adaptive peak detection, and FFT frequency analysis for live BPM every 5s.',
        tags: ['CameraX', 'AVFoundation', 'FIR Filter', 'Savitzky–Golay', 'FFT'],
        urlBar: 'github.com/Barani2504/Corecare_android',
        liveLink: 'https://github.com/Barani2504/Corecare_android',
        liveText: 'Android Repo ↗',
        gitLink: 'https://github.com/Barani2504/Corecare_iOS',
        gitText: 'iOS Repo ↗',
        note: 'Powers CoreCare iOS & Android Heart-Rate Measurement',
        screenBg: '#0d1117',
        webMockupHtml: `
          <div style="padding:22px;color:#E8E4E0;font-family:ui-monospace,Menlo,monospace;font-size:12px;line-height:1.6;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
              <span style="color:#4ade80;font-weight:700;">● CAMERA PPG DSP</span>
              <span style="opacity:.65;">Live BPM / 5s</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
              <div style="background:rgba(255,255,255,.06);padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.1);">
                <div style="font-size:10px;opacity:.6;">FILTERING</div>
                <div style="font-size:15px;font-weight:700;color:#fde047;">FIR + Savitzky–Golay</div>
              </div>
              <div style="background:rgba(255,255,255,.06);padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.1);">
                <div style="font-size:10px;opacity:.6;">PEAK + FREQ</div>
                <div style="font-size:15px;font-weight:700;color:#93c5fd;">Adaptive + FFT</div>
              </div>
            </div>
            <div style="background:rgba(34,197,94,.1);border:1px solid rgba(34,197,94,.3);padding:10px 12px;border-radius:10px;color:#bbf7d0;">
              Red-channel extraction on CameraX (Android) &amp; AVFoundation (iOS)
            </div>
          </div>
        `
      }
    ]
  }
];

// Doors Controller
(() => {
  const sec = $('#works'); if (!sec) return;
  const units = [...sec.querySelectorAll('.unit')];
  const MOB = matchMedia('(max-width: 639.98px)');
  const mRow = $('.doors__row', sec);
  const mDots = $('.doors__dots', sec);
  const dinfo = $('#dinfo'), wallEl = $('.doors__wall', sec);
  const badge = $('#doorCursor');
  const roomv = $('#roomv');
  const roomvDoor = $('#roomvDoor'), roomvTitle = $('#roomvTitle'), roomvDesc = $('#roomvDesc'), roomvCount = $('#roomvCount');
  const roomvStack = $('#roomvStack'), roomvBack = $('#roomvBack'), roomvBackBottom = $('#roomvBackBottom');

  function spring({ tension = 120, friction = 14 }, onUpdate) {
    let pos = 0, vel = 0, target = 0, raf = 0;
    function loop() {
      const f = -tension * (pos - target);
      const d = -friction * vel;
      vel += (f + d) * 0.016;
      pos += vel * 0.016;
      onUpdate(pos);
      if (Math.abs(pos - target) > 0.001 || Math.abs(vel) > 0.001) {
        raf = requestAnimationFrame(loop);
      } else {
        pos = target;
        onUpdate(pos);
        raf = 0;
      }
    }
    return {
      set(val) {
        target = val;
        if (!raf) raf = requestAnimationFrame(loop);
      }
    };
  }

  const doorsState = units.map(u => {
    const way = $('.doorway', u), door = $('.door', u);
    const s = spring({ tension: 130, friction: 15 }, v => {
      door.style.transform = `rotateY(${-v * 72}deg)`;
      const spill = $('.spill', u);
      if (spill) spill.style.opacity = String(Math.min(1, v * 1.5));
    });
    return { u, way, door, s };
  });

  const INFO = [
    ['iOS & SwiftUI', 'Swift, SwiftUI, UIKit, Combine & TFLite', [
      'SIMATS Renal Calculi — YOLOv8 TFLite (App Store)',
      'CoreCare (iOS) — AVFoundation PPG & PDFKit (App Store)',
      'Hair Journey Tracker — Patient–Doctor MVVM (App Store)',
      'TestFlight & App Store Connect Release Pipelines'
    ]],
    ['Android & Flutter', 'Kotlin, Jetpack Compose, Hilt, Room & Dart', [
      'AshCrypt (Codeingo) — 290+ Kotlin Files & Tink AES',
      'CoreCare (Android) — CameraX PPG DSP & 19 PHP APIs',
      'VoxBuds — Flutter (android/ + ios/) & Vite Web',
      '30 Unit Tests + Macrobenchmark + R8/ProGuard'
    ]],
    ['Full-Stack & RAG', 'Web Frontends + NestJS / Python / PHP Backends', [
      'CodeGoAI — codego-platform/ + backend/ + NGINX + Judge0',
      'NOVA (skiba) — nova-assistant/ + nova-backend/',
      '19+ Optimized PHP/MySQL Clinical REST Endpoints',
      'Redis Caching & RAG Code Assistant Pipelines'
    ]],
    ['On-Device ML & AI', 'TFLite YOLOv8 & Biomedical PPG Signal DSP', [
      'YOLOv8 TensorFlow Lite + Swift Non-Maximum Suppression',
      'CT Image Aspect Ratio & Grayscale Input Validation',
      'CameraX PPG: FIR Band-Pass, Savitzky–Golay & FFT',
      'Live Heart-Rate BPM Updates Every 5 Seconds'
    ]]
  ];

  const setInfo = i => {
    if (!dinfo || !INFO[i]) return;
    dinfo.querySelector('.dinfo__h').textContent = INFO[i][0];
    dinfo.querySelector('.dinfo__t').textContent = INFO[i][1];
    dinfo.querySelector('.dinfo__p').innerHTML = INFO[i][2].map(s => `<li>${s}</li>`).join('');
  };

  let badgeOver = false;
  const placeBadge = e => {
    if (!badge) return;
    badge.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
  };
  const showBadge = on => {
    badgeOver = on;
    badge?.classList.toggle('on', on);
  };

  if (canHover) {
    window.addEventListener('pointermove', e => { if (badgeOver) placeBadge(e); }, { passive: true });
    units.forEach(u => {
      const w = $('.doorway', u);
      w?.addEventListener('pointerenter', e => { placeBadge(e); if (!busy) showBadge(true); });
      w?.addEventListener('pointerleave', () => showBadge(false));
    });
  }

  let busy = false, inRoom = false;

  const showDoorInfo = i => {
    units.forEach((u, k) => u.classList.toggle('on', k === i));
    sec.classList.add('focus');

    const visible = units.filter(u => getComputedStyle(u).visibility !== 'hidden');
    const vi = visible.indexOf(units[i]); if (vi < 0) return;
    const wr = wallEl.getBoundingClientRect(), r = units[i].getBoundingClientRect();
    const rightSide = vi >= Math.ceil(visible.length / 2);
    const left = rightSide ? r.left - wr.left - 290 : r.right - wr.left + 36;
    dinfo.style.left = `${Math.max(16, left)}px`;
    dinfo.style.top = `${r.top - wr.top + 20}px`;
    dinfo.style.textAlign = rightSide ? 'right' : 'left';
    setInfo(i);
    dinfo.classList.add('on');
  };

  const hideDoorInfo = () => {
    units.forEach(u => u.classList.remove('on'));
    sec.classList.remove('focus');
    dinfo?.classList.remove('on');
  };

  doorsState.forEach((d, i) => {
    d.way = $('.doorway', d.u);
    if (canHover) {
      d.way.addEventListener('mouseenter', () => {
        if (!busy && !inRoom && !MOB.matches) {
          d.s.set(0.18);
          showDoorInfo(i);
        }
      });
      d.way.addEventListener('mouseleave', () => {
        if (!busy && !inRoom && !MOB.matches) {
          d.s.set(0);
          hideDoorInfo();
        }
      });
    }
    d.way.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      enterRoom(i);
    });
  });

  // Mobile horizontal wall scroll
  let mIdx = 0, mForce = -1, mShown = -1;
  const mSpan = () => Math.max(1, sec.offsetHeight - window.innerHeight);
  const mobY = i => sec.getBoundingClientRect().top + window.pageYOffset + (Math.min(3, Math.max(0, i)) / 3) * mSpan();
  let mCur = 0, mRaf = 0, mLast = 0, mSettle = 0, swipeLock = 0;

  const mDwell = f => {
    const i = Math.floor(f), t = f - i, u = Math.min(1, Math.max(0, (t - .2) / .6));
    return i + u * u * (3 - 2 * u);
  };
  const mProgress = () => Math.min(1, Math.max(0, -sec.getBoundingClientRect().top / mSpan()));
  const mTarget = () => mForce >= 0 ? mForce : mDwell(mProgress() * 3);

  function mShow(i) {
    if (i === mShown) return;
    mShown = i;
    setInfo(i);
    mDots?.querySelectorAll('i').forEach((d, k) => d.classList.toggle('on', k === Math.min(3, i)));
    dinfo?.getAnimations().forEach(a => a.cancel());
    if (!reduced && dinfo) {
      dinfo.animate([{ opacity: 0, transform: 'translateY(.4rem)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
  }

  function mFrame(now) {
    mRaf = 0;
    if (!MOB.matches) {
      if (mRow) mRow.style.transform = '';
      return;
    }
    const dt = Math.min(64, now - (mLast || now));
    mLast = now;
    const t = mTarget();
    mCur = reduced ? t : mCur + (t - mCur) * Math.min(1, dt / 1000 * 10);
    mCur = Math.max(t - 1, Math.min(t + 1, mCur));
    if (Math.abs(t - mCur) < 0.001) mCur = t;

    const step = units[1] && units[0] ? (units[1].offsetLeft - units[0].offsetLeft) : (window.innerWidth * 0.6);
    if (mRow) mRow.style.transform = `translate3d(${(-mCur * step).toFixed(2)}px, 0, 0)`;
    mIdx = Math.round(t);
    mShow(mForce >= 0 ? mForce : mIdx);

    if (mCur !== t) mRaf = requestAnimationFrame(mFrame);
  }

  function mApply() { if (!mRaf) mRaf = requestAnimationFrame(mFrame); }

  const mPin = $('.doors__pin', sec);
  function mSize() {
    if (!MOB.matches) {
      mPin?.style.removeProperty('--uw');
      sec.classList.remove('compact');
      return;
    }
    const fit = () => {
      const pr = mPin ? mPin.getBoundingClientRect() : { bottom: window.innerHeight };
      const rr = mRow ? mRow.getBoundingClientRect() : { top: 0 };
      const avail = pr.bottom - rr.top - (mRow ? parseFloat(getComputedStyle(mRow).paddingTop) : 0) - 2;
      return Math.min(window.innerWidth * 0.6, avail / 2.25);
    };
    sec.classList.remove('compact');
    let w = fit();
    if (w < 150) { sec.classList.add('compact'); w = fit(); }
    mPin?.style.setProperty('--uw', Math.max(110, w).toFixed(1) + 'px');
    mApply();
  }
  mSize();
  window.addEventListener('resize', mSize);
  document.fonts?.ready.then(mSize);

  const mGo = top => window.__snapTo(top);
  function mFromScroll() {
    if (!MOB.matches || busy) return;
    mApply();
    clearTimeout(mSettle);
    mSettle = setTimeout(function settle() {
      if (window.__touching) { mSettle = setTimeout(settle, 120); return; }
      if (busy || mForce >= 0 || performance.now() < swipeLock) return;
      const r = sec.getBoundingClientRect();
      if (r.top > 0 || r.bottom < window.innerHeight) return;
      const want = mobY(Math.round(mProgress() * 3));
      if (Math.abs(window.pageYOffset - want) > 2) mGo(want);
    }, 220);
  }

  window.addEventListener('scroll', mFromScroll, { passive: true });
  lenis?.on('scroll', mFromScroll);

  let tx0 = 0, ty0 = 0, i0 = 0;
  sec.addEventListener('touchstart', e => {
    tx0 = e.touches[0].clientX;
    ty0 = e.touches[0].clientY;
    i0 = Math.round(mProgress() * 3);
  }, { passive: true });

  sec.addEventListener('touchend', e => {
    if (!MOB.matches || busy || mForce >= 0) return;
    const dx = e.changedTouches[0].clientX - tx0;
    const dy = e.changedTouches[0].clientY - ty0;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    const to = Math.min(3, Math.max(0, i0 + (dx < 0 ? 1 : -1)));
    swipeLock = performance.now() + 700;
    mGo(mobY(to));
  }, { passive: true });

  if (MOB.matches) {
    mShown = -1;
    mShow(0);
    dinfo?.classList.add('on');
    mCur = mTarget();
    mApply();
  }

  let walkRaf = 0, currentRoomIdx = 0;

  function enterRoom(i) {
    if (busy || inRoom) return;
    busy = true;
    currentRoomIdx = i;
    showBadge(false);
    hideDoorInfo();

    const safetyTimer = setTimeout(() => {
      if (!inRoom) {
        busy = false;
        sec.style.transform = '';
        sec.classList.remove('through');
      }
    }, 2500);

    const d = doorsState[i];
    if (d && d.u) {
      doorsState.forEach((o, k) => { if (k !== i && o.s) o.s.set(0); });
      d.u.classList.add('press');
      setTimeout(() => d.u.classList.remove('press'), 240);
      setTimeout(() => d.s.set(1), reduced ? 0 : 80);
    }

    setTimeout(() => {
      const u = units[i];
      if (!u) {
        clearTimeout(safetyTimer);
        renderRoomContent(i);
        return;
      }
      const opening = $('.opening', u);
      const doorEl = $('.door', u);
      const r = opening ? opening.getBoundingClientRect() : u.getBoundingClientRect();
      const dr = doorEl ? doorEl.getBoundingClientRect() : r;
      const gapL = Math.min(Math.max(dr.right, r.left), r.right - 6);
      const gw = Math.max(r.right - gapL, 10), gh = Math.max(r.height, 10);
      const cx = (gapL + r.right) / 2, cy = r.top + gh * 0.5;
      const tx = window.innerWidth / 2 - cx, ty = window.innerHeight / 2 - cy;
      const sEnd = Math.min(18, Math.max(window.innerWidth / gw, window.innerHeight / gh) * 1.15);

      stopScroll();
      $('#cord')?.classList.add('away');
      $('.hdr')?.classList.add('away');

      const sr = sec.getBoundingClientRect();
      sec.style.transformOrigin = `${(cx - sr.left).toFixed(2)}px ${(cy - sr.top).toFixed(2)}px`;
      sec.classList.add('through');

      const t0 = performance.now(), D = reduced ? 1 : 650;
      const ease = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
      const zoomOf = e => Math.exp(Math.log(sEnd) * e);

      let handed = false;
      const step = now => {
        const p = Math.min(1, (now - t0) / D), e = ease(p), sc = zoomOf(e);
        const f = Math.min(1, e * 1.5);
        sec.style.transform = `translate(${(tx * f).toFixed(2)}px, ${(ty * f).toFixed(2)}px) scale(${sc.toFixed(3)})`;

        if (!handed && (sc >= sEnd / 1.15 || p >= 0.85)) {
          handed = true;
          clearTimeout(safetyTimer);
          renderRoomContent(i);
        }
        if (p < 1) walkRaf = requestAnimationFrame(step);
      };
      walkRaf = requestAnimationFrame(step);
    }, reduced ? 0 : 200);
  }

  function initVideoReels(container = document) {
    const reels = container.querySelectorAll('.video-reel');
    reels.forEach(reel => {
      if (reel.__initialized) return;
      reel.__initialized = true;

      const slides = reel.querySelectorAll('.video-reel__slide');
      const bar = reel.querySelector('.video-reel__bar i');
      const curEl = reel.querySelector('.reel-cur');
      const timeEl = reel.querySelector('[data-reel-time]');
      const statusEl = reel.querySelector('.video-reel__status-text');
      const playIcon = reel.querySelector('.video-reel__play-icon');
      const prevBtn = reel.querySelector('.reel-nav--prev');
      const nextBtn = reel.querySelector('.reel-nav--next');
      const N = slides.length;
      if (N <= 1) return;

      let cur = 0, playing = true, progress = 0, seconds = 1;
      const SLIDE_DURATION = 3200;
      let lastTime = performance.now();

      function setSlide(nextIdx) {
        slides[cur].classList.remove('active');
        cur = (nextIdx + N) % N;
        slides[cur].classList.add('active');
        if (curEl) curEl.textContent = String(cur + 1).padStart(2, '0');
        progress = 0;
        if (bar) bar.style.width = '0%';
      }

      function tick(now) {
        if (!inRoom) return;
        const dt = now - lastTime;
        lastTime = now;
        if (playing) {
          progress += dt / SLIDE_DURATION;
          if (bar) bar.style.width = `${Math.min(100, progress * 100).toFixed(1)}%`;
          if (progress >= 1) {
            setSlide(cur + 1);
            seconds = (seconds % 99) + 1;
            if (timeEl) timeEl.textContent = `00:${String(seconds).padStart(2, '0')}`;
          }
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);

      function pause() {
        playing = false;
        if (statusEl) statusEl.textContent = 'Paused · Tap to inspect';
        if (playIcon) playIcon.textContent = '⏸';
      }
      function resume() {
        playing = true;
        lastTime = performance.now();
        if (statusEl) statusEl.textContent = 'Playing App Demo';
        if (playIcon) playIcon.textContent = '▶';
      }

      reel.addEventListener('mouseenter', pause);
      reel.addEventListener('mouseleave', resume);
      prevBtn?.addEventListener('click', e => { e.stopPropagation(); setSlide(cur - 1); pause(); });
      nextBtn?.addEventListener('click', e => { e.stopPropagation(); setSlide(cur + 1); pause(); });
    });
  }

  function renderRoomContent(i) {
    try {
      const data = ROOMS_DATA[i];
      if (!data || !roomv) return;
      inRoom = true;

      roomvDoor.textContent = data.doorName;
      roomvTitle.textContent = data.title;
      roomvDesc.textContent = data.desc;
      roomvCount.textContent = data.count;

      roomvStack.innerHTML = data.projects.map((p, idx) => `
        <article class="card ${idx % 2 === 1 ? 'flip' : ''}" style="--i:${idx}" aria-labelledby="p${i}_${idx}">
          <div class="card__in">
            <div class="card__info">
              <div class="app">
                <div class="app__icon" style="background:${p.iconBg}">
                  ${p.iconImg ? `<img src="${p.iconImg}" alt="${p.title}" class="app__icon-img">` : p.icon}
                </div>
                <div class="card__meta">
                  <div class="card__tag-grp">
                    <span class="no">${p.num}</span><i></i><span class="card__cat">${p.category}</span>
                  </div>
                  ${p.isStoreApp ? (
                    p.storeType === 'web' ? `
                      <span class="app-store-pill app-store-pill--web">Live System</span>
                    ` : `
                      <span class="app-store-pill">
                        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.63-.77 1.06-1.82.94-2.87-.91.04-2.02.61-2.67 1.37-.58.67-1.08 1.75-.95 2.78 1.02.08 2.05-.52 2.68-1.28z"/></svg>
                        App Store
                      </span>
                    `
                  ) : ''}
                </div>
              </div>
              <h2 id="p${i}_${idx}">${p.title}</h2>
              <p class="sub">${p.sub}</p>
              <p class="desc">${p.desc}</p>
              <ul class="tags">${p.tags.map(t => `<li>${t}</li>`).join('')}</ul>
              <div class="card__actions">
                ${p.liveLink ? `<a href="${p.liveLink}" target="_blank" rel="noopener noreferrer" class="live-badge"><span>${p.liveText}</span></a>` : ''}
                ${p.gitLink ? `<a href="${p.gitLink}" target="_blank" rel="noopener noreferrer" class="git-badge"><span>${p.gitText}</span></a>` : ''}
              </div>
              <span class="note">${p.note}</span>
            </div>

            <div class="stage"${p.storeType === 'web' ? '' : ' aria-hidden="true"'}>
              ${p.storeType === 'web' ? `
                <div class="mac-frame mac-frame--web">
                  <div class="mac-frame__body">
                    <div class="mac-frame__topbar">
                      <div class="mac-frame__dots"><span class="m-dot red"></span><span class="m-dot yellow"></span><span class="m-dot green"></span></div>
                      <div class="mac-frame__urlbar"><span>${p.urlBar || 'barani.dev'}</span></div>
                      <span class="mac-frame__badge mac-frame__badge--live"><span class="live-dot"></span> ARCHITECTURE</span>
                    </div>
                    <div class="mac-frame__screen mac-frame__screen--web" style="background:${p.screenBg || '#0d1117'};display:block;">
                      ${p.webMockupHtml || ''}
                    </div>
                  </div>
                </div>
              ` : `
                <div class="phone">
                  <div class="phone__body">
                    <i class="phone__btn l" style="top:19%;height:4%"></i>
                    <i class="phone__btn l" style="top:26%;height:7.5%"></i>
                    <i class="phone__btn l" style="top:35%;height:7.5%"></i>
                    <i class="phone__btn r" style="top:28%;height:11%"></i>
                    <div class="phone__screen" style="background:${p.screenBg}">
                      <div class="island"></div>
                      <div class="sbar"><span>9:41</span><span>5G</span></div>
                      ${p.screenshots && p.screenshots.length > 0 ? `
                        <div class="video-reel" data-reel-id="${idx}">
                          <div class="video-reel__viewport">
                            <div class="video-reel__slides">
                              ${p.screenshots.map((src, sIdx) => `
                                <div class="video-reel__slide ${sIdx === 0 ? 'active' : ''}" data-idx="${sIdx}">
                                  <img src="${src}" alt="${p.title} Screen ${sIdx + 1}" loading="lazy">
                                </div>
                              `).join('')}
                            </div>
                          </div>
                          <div class="video-reel__overlay">
                            <div class="video-reel__badge">
                              <span class="video-reel__rec"></span>
                              <span class="video-reel__tag">APP STORE PREVIEW</span>
                              <span class="video-reel__time" data-reel-time>00:01</span>
                            </div>
                            <div class="video-reel__scrubber"><div class="video-reel__bar"><i style="width:0%"></i></div></div>
                            <div class="video-reel__foot">
                              <div class="video-reel__status"><span class="video-reel__play-icon">▶</span><span class="video-reel__status-text">Playing App Demo</span></div>
                              <div class="video-reel__counter"><span class="reel-cur">01</span> / <span>${String(p.screenshots.length).padStart(2, '0')}</span></div>
                            </div>
                          </div>
                          <button class="reel-nav reel-nav--prev" type="button" aria-label="Previous screenshot">‹</button>
                          <button class="reel-nav reel-nav--next" type="button" aria-label="Next screenshot">›</button>
                        </div>
                      ` : p.mockupContent}
                    </div>
                  </div>
                </div>
              `}
            </div>
          </div>
        </article>
      `).join('');

      roomv.scrollTop = 0;
      roomv.hidden = false;
      requestAnimationFrame(() => {
        roomv.classList.add('lit');
        initVideoReels(roomvStack);
      });
    } catch (err) {
      console.error('Error rendering room:', err);
      if (roomv) {
        inRoom = true;
        roomv.hidden = false;
        roomv.classList.add('lit');
      }
    }
  }

  function leaveRoom() {
    if (!inRoom) return;
    inRoom = false;
    roomv.classList.remove('lit');

    const safetyLeave = setTimeout(() => {
      busy = false;
      sec.style.transform = '';
      sec.classList.remove('through');
      startScroll();
    }, 1500);

    setTimeout(() => {
      roomv.hidden = true;
      cancelAnimationFrame(walkRaf);

      const from = sec.style.transform || '';
      const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)\s*scale\(([\d.]+)\)/.exec(from);
      const X = m ? parseFloat(m[1]) : 0;
      const Y = m ? parseFloat(m[2]) : 0;
      const S = m ? Math.max(1, parseFloat(m[3])) : 1;
      const t0 = performance.now(), D = reduced ? 1 : 650;
      const ease = x => 1 - Math.pow(1 - x, 3);

      const stepBack = now => {
        const p = Math.min(1, (now - t0) / D), e = ease(p);
        const sc = Math.exp(Math.log(S) * (1 - e));
        sec.style.transform = `translate(${(X * (1 - e)).toFixed(2)}px, ${(Y * (1 - e)).toFixed(2)}px) scale(${sc.toFixed(3)})`;

        if (p < 1) requestAnimationFrame(stepBack);
        else {
          clearTimeout(safetyLeave);
          sec.style.transform = '';
          sec.classList.remove('through');
          if (doorsState[currentRoomIdx]?.s) doorsState[currentRoomIdx].s.set(0);
          $('#cord')?.classList.remove('away');
          $('.hdr')?.classList.remove('away');
          busy = false;
          startScroll();
        }
      };
      requestAnimationFrame(stepBack);
    }, reduced ? 0 : 200);
  }

  roomvBack?.addEventListener('click', leaveRoom);
  roomvBackBottom?.addEventListener('click', leaveRoom);
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && inRoom) leaveRoom(); });

  let roomScrollRaf = 0;
  roomv?.addEventListener('scroll', () => {
    if (roomScrollRaf || !inRoom) return;
    roomScrollRaf = requestAnimationFrame(() => {
      roomScrollRaf = 0;
      const cards = roomvStack?.querySelectorAll('.card');
      if (!cards || cards.length <= 1) return;
      cards.forEach((card, idx) => {
        let totalProgress = 0;
        const cardRect = card.getBoundingClientRect();
        for (let k = idx + 1; k < cards.length; k++) {
          const kRect = cards[k].getBoundingClientRect();
          const overlap = Math.max(0, cardRect.bottom - kRect.top);
          if (overlap > 0) totalProgress += Math.min(1, overlap / (cardRect.height * 0.7));
        }
        if (totalProgress > 0) {
          card.style.transform = `scale(${Math.max(0.88, 1 - totalProgress * 0.03).toFixed(4)})`;
          card.style.filter = `brightness(${Math.max(0.68, 1 - totalProgress * 0.10).toFixed(3)})`;
        } else {
          card.style.transform = '';
          card.style.filter = '';
        }
      });
    });
  }, { passive: true });

  window.openDoor = i => {
    if (busy || inRoom) return;
    closeMenuFn();
    const secRect = sec.getBoundingClientRect();
    const isVisible = secRect.top >= -120 && secRect.bottom <= window.innerHeight + 120;
    if (!isVisible) {
      const top = secRect.top + window.pageYOffset;
      window.__snapTo ? window.__snapTo(top) : window.scrollTo({ top, behavior: 'smooth' });
      setTimeout(() => enterRoom(i), 480);
    } else {
      enterRoom(i);
    }
  };

  $$('[data-door]:not(.doorway)').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      const d = parseInt(btn.dataset.door, 10);
      if (!isNaN(d)) window.openDoor(d);
    });
  });
})();

// ─── ENHANCED HIRER STUDIO (#showcase): TABS, DEVICES, LIGHTBOX & SWIFT CODE ───
(() => {
  // Filter tabs
  $$('.sc-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      $$('.sc-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.dataset.app;
      $$('.sc-unit').forEach(unit => {
        unit.hidden = !(target === 'all' || unit.dataset.appId === target);
      });
    });
  });

  // Thumbnail screen switcher
  $$('.sc-thumbs').forEach(strip => {
    const app = strip.dataset.target;
    const activeImg = $(`#${app}-active-screen`);
    const capEl = $(`#${app}-caption`);
    const thumbs = $$('.sc-thumb:not(.sc-thumb--sheet)', strip);
    thumbs.forEach(thumb => {
      thumb.addEventListener('click', () => {
        thumbs.forEach(t => t.classList.remove('active'));
        thumb.classList.add('active');
        const chassis = $(`#${app}-chassis`);
        if (chassis) chassis.classList.toggle('ipad-mode', thumb.classList.contains('ipad-thumb'));
        const modeBtns = $$(`.sc-mode-group[data-app="${app}"] .sc-mode-btn`);
        modeBtns.forEach(b => b.classList.toggle('active', b.dataset.mode === (thumb.classList.contains('ipad-thumb') ? 'ipad' : 'iphone')));
        if (activeImg && thumb.dataset.screen) {
          activeImg.style.opacity = '0';
          setTimeout(() => {
            activeImg.src = thumb.dataset.screen;
            activeImg.style.opacity = '1';
          }, 140);
        }
        if (capEl && thumb.dataset.caption) capEl.textContent = thumb.dataset.caption;
      });
    });
  });

  // Device mode switcher (iPhone <-> iPad)
  $$('.sc-mode-group').forEach(group => {
    const app = group.dataset.app;
    const btns = $$('.sc-mode-btn', group);
    const strip = $(`.sc-thumbs[data-target="${app}"]`);
    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        const isIpad = btn.dataset.mode === 'ipad';
        const targetThumb = isIpad
          ? strip?.querySelector('.ipad-thumb')
          : strip?.querySelector('.sc-thumb:not(.ipad-thumb):not(.sc-thumb--sheet)');
        targetThumb?.click();
      });
    });
  });

  // Subtle 3D tilt on showcase device frames
  if (canHover) {
    $$('[data-tilt-stage]').forEach(stage => {
      const chassis = stage.querySelector('.sc-chassis');
      if (!chassis) return;
      stage.addEventListener('pointermove', e => {
        const r = stage.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        chassis.style.transform = `rotateX(${(-y * 12).toFixed(2)}deg) rotateY(${(x * 16).toFixed(2)}deg) translateY(-4px)`;
      });
      stage.addEventListener('pointerleave', () => { chassis.style.transform = ''; });
    });
  }

  // Full App Store Sheet Lightbox
  const sheetModal = $('#sheetModal'), sheetImg = $('#sheetImg'), sheetTitle = $('#sheetTitle');
  const sheetExtLink = $('#sheetExtLink'), sheetClose = $('#sheetClose');
  function closeSheet() {
    if (!sheetModal) return;
    sheetModal.classList.remove('open');
    setTimeout(() => { sheetModal.hidden = true; startScroll(); }, 300);
  }
  $$('.open-sheet-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!sheetModal) return;
      if (sheetImg && btn.dataset.img) sheetImg.src = btn.dataset.img;
      if (sheetTitle && btn.dataset.title) sheetTitle.textContent = btn.dataset.title;
      if (sheetExtLink && btn.dataset.link) sheetExtLink.href = btn.dataset.link;
      sheetModal.hidden = false;
      requestAnimationFrame(() => sheetModal.classList.add('open'));
      stopScroll();
    });
  });
  sheetClose?.addEventListener('click', closeSheet);
  sheetModal?.addEventListener('click', e => { if (e.target === sheetModal) closeSheet(); });
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && sheetModal && !sheetModal.hidden) closeSheet(); });

  // Xcode Swift Inspector
  const SNIPPETS = {
    renal: `<span class="c-comm">// SIMATS Renal Calculi — On-Device YOLOv8 TensorFlow Lite + Swift NMS</span>
<span class="c-kw">import</span> <span class="c-type">TensorFlowLite</span>
<span class="c-kw">import</span> <span class="c-type">UIKit</span>

<span class="c-kw">final class</span> <span class="c-type">RenalYOLODetector</span> {
    <span class="c-kw">private let</span> interpreter: <span class="c-type">Interpreter</span>
    <span class="c-kw">private let</span> confThreshold: <span class="c-type">Float</span> = 0.45

    <span class="c-kw">func</span> <span class="c-func">detectCalculi</span>(in ctImage: <span class="c-type">UIImage</span>) <span class="c-kw">throws</span> -> [<span class="c-type">StoneDetection</span>] {
        <span class="c-kw">guard</span> isValidCTScan(ctImage) <span class="c-kw">else</span> { <span class="c-kw">throw</span> <span class="c-type">ScanError</span>.invalidModality }
        <span class="c-kw">let</span> inputTensor = <span class="c-kw">try</span> preprocessPixelBuffer(ctImage, size: 640)
        <span class="c-kw">try</span> interpreter.copy(inputTensor, toInputAt: 0)
        <span class="c-kw">try</span> interpreter.invoke()
        <span class="c-kw">let</span> output = <span class="c-kw">try</span> interpreter.output(at: 0)
        <span class="c-kw">let</span> candidates = decodeYOLOTensor(output.data, threshold: confThreshold)
        <span class="c-kw">return</span> nonMaxSuppression(candidates, iouThreshold: 0.45)
    }
}`,
    ppg: `<span class="c-comm">// CoreCare Android — CameraX PPG Signal Processing &amp; FFT (5s Live BPM)</span>
<span class="c-kw">class</span> <span class="c-type">CameraPPGAnalyzer</span>(
    <span class="c-kw">private val</span> onBpmComputed: (<span class="c-type">Int</span>) -> <span class="c-type">Unit</span>
) : <span class="c-type">ImageAnalysis.Analyzer</span> {
    <span class="c-kw">private val</span> redBuffer = <span class="c-type">ArrayDeque</span>&lt;<span class="c-type">Double</span>&gt;(150)

    <span class="c-kw">override fun</span> <span class="c-func">analyze</span>(image: <span class="c-type">ImageProxy</span>) {
        <span class="c-kw">val</span> redMean = extractRedChannelMean(image)
        redBuffer.addLast(redMean)
        <span class="c-kw">if</span> (redBuffer.size == 150) { <span class="c-comm">// 5-second window @ 30fps</span>
            <span class="c-kw">val</span> filtered = firBandPass(redBuffer.toDoubleArray(), 0.7, 3.5)
            <span class="c-kw">val</span> smoothed = savitzkyGolay(filtered, window = 7)
            <span class="c-kw">val</span> bpm = computeFftAndAdaptivePeaks(smoothed)
            onBpmComputed(bpm)
            redBuffer.clear()
        }
        image.close()
    }
}`,
    ashcrypt: `<span class="c-comm">// AshCrypt — Offline-First Room Outbox + WorkManager + Tink AES-256-GCM</span>
<span class="c-kw">@HiltWorker</span>
<span class="c-kw">class</span> <span class="c-type">ProgressSyncWorker</span> <span class="c-kw">@AssistedInject constructor</span>(
    <span class="c-kw">@Assisted</span> ctx: <span class="c-type">Context</span>,
    <span class="c-kw">@Assisted</span> params: <span class="c-type">WorkerParameters</span>,
    <span class="c-kw">private val</span> outboxDao: <span class="c-type">SyncOutboxDao</span>,
    <span class="c-kw">private val</span> tokenVault: <span class="c-type">TinkJwtVault</span>,
    <span class="c-kw">private val</span> api: <span class="c-type">CodeingoSpringApi</span>
) : <span class="c-type">CoroutineWorker</span>(ctx, params) {
    <span class="c-kw">override suspend fun</span> <span class="c-func">doWork</span>(): <span class="c-type">Result</span> {
        <span class="c-kw">val</span> jwt = tokenVault.decryptJwt() ?: <span class="c-kw">return</span> <span class="c-type">Result</span>.failure()
        <span class="c-kw">val</span> pending = outboxDao.getPendingEvents()
        api.pushProgress(<span class="c-str">"Bearer $jwt"</span>, pending)
        outboxDao.markSynced(pending.map { it.id })
        <span class="c-kw">return</span> <span class="c-type">Result</span>.success()
    }
}`,
    hair: `<span class="c-comm">// Hair Journey Tracker — Baseline vs 3M vs 6M Comparison Slider</span>
<span class="c-kw">import</span> <span class="c-type">SwiftUI</span>

<span class="c-kw">struct</span> <span class="c-type">ScalpProgressSlider</span>: <span class="c-type">View</span> {
    <span class="c-kw">let</span> baseline: <span class="c-type">UIImage</span>
    <span class="c-kw">let</span> followUp: <span class="c-type">UIImage</span>
    <span class="c-kw">@State private var</span> splitRatio: <span class="c-type">CGFloat</span> = 0.5

    <span class="c-kw">var</span> body: <span class="c-kw">some</span> <span class="c-type">View</span> {
        <span class="c-type">GeometryReader</span> { geo <span class="c-kw">in</span>
            <span class="c-type">ZStack</span>(alignment: .leading) {
                <span class="c-type">Image</span>(uiImage: followUp).resizable().scaledToFill()
                <span class="c-type">Image</span>(uiImage: baseline).resizable().scaledToFill()
                    .mask(<span class="c-type">Rectangle</span>().frame(width: geo.size.width * splitRatio))
            }
            .gesture(<span class="c-type">DragGesture</span>().onChanged { v <span class="c-kw">in</span>
                splitRatio = min(max(v.location.x / geo.size.width, 0.05), 0.95)
            })
        }
    }
}`
  };

  $$('.sc-code__tab').forEach(tab => {
    tab.addEventListener('click', () => {
      $$('.sc-code__tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const body = $('#codeBody');
      if (body && SNIPPETS[tab.dataset.tab]) {
        body.innerHTML = `<pre><code>${SNIPPETS[tab.dataset.tab]}</code></pre>`;
      }
    });
  });

  $$('.code-jump-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = $(`.sc-code__tab[data-tab="${btn.dataset.tab}"]`);
      targetTab?.click();
      scrollToId('code');
    });
  });

  $('#copyCodeBtn')?.addEventListener('click', async () => {
    const txt = $('#codeBody')?.innerText || '';
    try { await navigator.clipboard.writeText(txt); } catch (e) {}
    showToast('Swift code copied to clipboard!');
  });

  // Animate skill bars on scroll
  const meters = $('#skillMeters');
  if (meters) {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        $$('.sc-skill-fill', meters).forEach(el => {
          el.style.width = el.dataset.w || '85%';
        });
        obs.disconnect();
      });
    }, { threshold: 0.2 });
    obs.observe(meters);
  }

  // Hero count-up metrics
  const countObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      countObs.unobserve(e.target);
      const target = +e.target.dataset.count;
      const suffix = e.target.dataset.suffix || '';
      const start = performance.now();
      function step(t) {
        const p = Math.min(1, (t - start) / 1200);
        const val = Math.round(target * (1 - Math.pow(1 - p, 3)));
        e.target.textContent = val + suffix;
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }, { threshold: 0.2 });
  $$('[data-count]').forEach(el => countObs.observe(el));
})();

// ─── STORY TIMELINE, ROLLING YEAR COUNTER & 3D CLOCK TUNNEL ───
(() => {
  const sec = $('.story'); if (!sec) return;
  const line = sec.querySelector('.story__line'), list = sec.querySelector('.story__list');
  const chs = [...list.querySelectorAll('.ch')], N = chs.length;
  const cols = [...sec.querySelectorAll('.dg__c')], when = sec.querySelector('.story__when'), count = sec.querySelector('.story__count');
  const rail = sec.querySelector('.story__rail'), cv = sec.querySelector('.story__bg');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  let shownYear = '', shown = -1;

  const setYear = y => {
    if (y === shownYear) return;
    shownYear = y;
    String(y).padStart(4, '0').split('').forEach((d, k) => {
      if (cols[k]) {
        cols[k].style.setProperty('--d', d);
        cols[k].style.transform = `translateY(-${Number(d) * 10}%)`;
      }
    });
  };

  const show = i => {
    if (i === shown) return;
    shown = i;
    chs.forEach((c, k) => c.classList.toggle('on', k === i));
    setYear(chs[i].dataset.y);
    if (when) when.textContent = chs[i].dataset.when;
    if (count) count.textContent = String(i + 1).padStart(2, '0');
    sec.classList.toggle('is-now', i === 0);
    sec.dataset.ch = i;
  };

  let W = 0, H = 0, dpr = 1, rgb = '26,24,24';
  const size = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
  };
  const readRgb = () => {
    rgb = (getComputedStyle(root).getPropertyValue('--fg-rgb') || '26,24,24').trim();
  };
  new MutationObserver(readRgb).observe(root, { attributes: true, attributeFilter: ['data-mode'] });

  const RINGS = 16, GAP = 340, FOCAL = 520, R = 620, TICKS = 60;
  const dust = Array.from({ length: 70 }, () => ({
    a: Math.random() * Math.PI * 2,
    r: 120 + Math.random() * 760,
    z: Math.random() * RINGS * GAP,
    s: .6 + Math.random() * 1.4
  }));

  function tunnel(p, t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const cx = W * .5, cy = H * .55, k = Math.min(W, H) / 900;
    const camZ = p * (N - 1) * GAP * 1.6 + t * 18;
    const spin = -p * Math.PI * 1.5 - t * .02;
    const len = RINGS * GAP;
    ctx.lineCap = 'round';

    for (let i = 0; i < RINGS; i++) {
      let z = ((i * GAP - camZ) % len + len) % len + 60;
      const s = FOCAL / z * k, fog = Math.min(1, Math.max(0, (z - 260) / 1100)) * Math.max(0, 1 - z / len);
      if (fog <= .01) continue;
      const rr = R * s, rot = spin + i * .21;

      ctx.strokeStyle = `rgba(${rgb}, ${(fog * .12).toFixed(3)})`;
      ctx.lineWidth = Math.max(.5, 1.2 * s);
      ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();

      const T = W < 768 ? 36 : TICKS, every = T / 12;
      for (const hour of [false, true]) {
        const l = (hour ? 46 : 18) * s;
        ctx.beginPath();
        for (let j = 0; j < T; j++) {
          if ((j % every === 0) !== hour) continue;
          const a = rot + j / T * Math.PI * 2, c = Math.cos(a), d = Math.sin(a);
          ctx.moveTo(cx + c * (rr - l), cy + d * (rr - l));
          ctx.lineTo(cx + c * rr, cy + d * rr);
        }
        ctx.strokeStyle = `rgba(${rgb}, ${(fog * (hour ? .3 : .14)).toFixed(3)})`;
        ctx.lineWidth = Math.max(.5, (hour ? 3 : 1.4) * s);
        ctx.stroke();
      }
    }

    for (const q of dust) {
      const z = ((q.z - camZ * 1.1) % len + len) % len + 40, s = FOCAL / z * k, fog = Math.min(1, Math.max(0, (z - 300) / 900)) * Math.max(0, 1 - z / len);
      const a = q.a + spin * .3;
      ctx.fillStyle = `rgba(${rgb}, ${(fog * .35).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * q.r * s, cy + Math.sin(a) * q.r * s, Math.max(.4, q.s * s * 2.2), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  let firstY = 0, lastY = 0, endY = 0;
  const measure = () => {
    if (!line || !list || !chs[0]) return;
    const mark = c => list.offsetTop + c.offsetTop + c.firstElementChild.offsetTop + 8;
    firstY = mark(chs[0]);
    lastY = mark(chs[N - 1]);
    const last = chs[N - 1];
    endY = list.offsetTop + last.offsetTop + last.offsetHeight - parseFloat(getComputedStyle(last).paddingBottom);
    for (const el of [rail, sec.querySelector('.story__dtrack'), sec.querySelector('.story__ttrack')]) {
      if (el) {
        el.style.setProperty('--r0', firstY + 'px');
        el.style.setProperty('--rh', (endY - firstY) + 'px');
      }
    }
    if (innerWidth >= 768) size();
  };

  let raf = 0, p = 0, lastT = 0;
  function update() {
    raf = 0;
    if (!line) return;
    const lr = line.getBoundingClientRect(), mid = innerHeight * .5;
    const y = Math.min(lastY, Math.max(firstY, mid - lr.top));
    p = (y - firstY) / Math.max(1, lastY - firstY);
    sec.style.setProperty('--p', p.toFixed(4));
    sec.style.setProperty('--warm', p.toFixed(3));
    sec.classList.toggle('at-start', p < .002);
    let i = 0;
    for (let k = 0; k < N; k++) {
      if (lr.top + list.offsetTop + chs[k].offsetTop < mid + 40) i = k;
    }
    show(i);
    if (innerWidth >= 768 && !reduced) tunnel(p, 0);
  }

  const q = () => { if (!raf) raf = requestAnimationFrame(update); };
  window.addEventListener('scroll', q, { passive: true });
  lenis?.on?.('scroll', q);
  window.addEventListener('resize', () => { measure(); q(); });
  new MutationObserver(() => { readRgb(); q(); }).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
  readRgb();
  measure();
  show(0);
  update();
  document.fonts?.ready?.then(() => { measure(); q(); });
  window.addEventListener('load', () => { measure(); q(); });

  let driftT = 0, driftRaf = null;
  function runDrift(now) {
    if (innerWidth < 768 || reduced) { driftRaf = null; return; }
    const dt = Math.min(64, now - (lastT || now));
    lastT = now;
    driftT += dt / 1000;
    tunnel(p, driftT);
    driftRaf = requestAnimationFrame(runDrift);
  }
  function checkDrift() {
    if (innerWidth >= 768 && !reduced) {
      if (!driftRaf) driftRaf = requestAnimationFrame(runDrift);
    } else if (driftRaf) {
      cancelAnimationFrame(driftRaf);
      driftRaf = null;
    }
  }
  checkDrift();
  window.addEventListener('resize', checkDrift, { passive: true });
})();

// ─── FLOATING BACK-TO-TOP BUTTON (.totop) ───
(() => {
  const btn = $('.totop'), circle = $('.totop .ring circle'), footer = $('#contact-footer');
  if (!btn || !circle) return;
  const r = parseFloat(circle.getAttribute('r')) || 24;
  const len = 2 * Math.PI * r;
  btn.style.setProperty('--len', len.toFixed(2));

  const update = () => {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = Math.min(1, Math.max(0, scrollY / maxScroll));
    btn.style.setProperty('--p', p.toFixed(4));
    btn.classList.toggle('show', scrollY > 420);
    if (footer) {
      const fRect = footer.getBoundingClientRect();
      btn.dataset.on = (fRect.top < window.innerHeight - 40 || getMode() === 'dark') ? 'dark' : 'light';
    }
  };
  window.addEventListener('scroll', update, { passive: true });
  new MutationObserver(update).observe(root, { attributes: true, attributeFilter: ['data-mode'] });
  update();
})();

// ─── CONTACT MODAL (#modal) ───
(() => {
  const modal = $('#modal'), closeBtn = $('#mClose'), form = $('#reqForm'), copyEmailBtn = $('#copyEmailBtn');
  const mFormWrap = $('#mForm'), mSuccessWrap = $('#mSuccess');
  const mGmailLink = $('#mGmailLink'), mMailtoLink = $('#mMailtoLink');
  const mCopyMsgBtn = $('#mCopyMsgBtn'), mResetBtn = $('#mResetBtn');
  if (!modal) return;

  let closeTimer = 0;
  let lastFormattedMsg = '';

  function openModal() {
    clearTimeout(closeTimer);
    closeMenuFn();
    const shouldLock = modal.hidden;
    if (mFormWrap) mFormWrap.hidden = false;
    if (mSuccessWrap) mSuccessWrap.hidden = true;
    modal.classList.remove('closing');
    modal.hidden = false;
    void modal.offsetWidth;
    modal.classList.add('open', 'on');
    if (shouldLock) stopScroll();
    setTimeout(() => $('#f-name')?.focus({ preventScroll: true }), 120);
  }

  function closeModal() {
    clearTimeout(closeTimer);
    const shouldUnlock = !modal.hidden;
    modal.classList.add('closing');
    modal.classList.remove('open', 'on');
    closeTimer = setTimeout(() => {
      modal.hidden = true;
      modal.classList.remove('closing');
      if (shouldUnlock) startScroll();
    }, 350);
  }

  // Expose helper and attach direct + delegated triggers so every Get in touch / Hire Me button works
  window.__openContactModal = openModal;
  $$('[data-contact], #navStart').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      openModal();
    });
  });

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-contact], #navStart');
    if (btn) {
      e.preventDefault();
      openModal();
    }
  });

  closeBtn?.addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

  copyEmailBtn?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('barani2504s@gmail.com'); } catch (e) {}
    showToast('barani2504s@gmail.com copied!');
  });

  mCopyMsgBtn?.addEventListener('click', async () => {
    const text = lastFormattedMsg || 'barani2504s@gmail.com';
    try { await navigator.clipboard.writeText(text); } catch (e) {}
    showToast('Formatted message copied!');
  });

  mResetBtn?.addEventListener('click', () => {
    if (mSuccessWrap) mSuccessWrap.hidden = true;
    if (mFormWrap) mFormWrap.hidden = false;
    $('#f-name')?.focus();
  });

  form?.addEventListener('submit', e => {
    e.preventDefault();
    const name = ($('#f-name')?.value || '').trim();
    const email = ($('#f-email')?.value || '').trim();
    const project = ($('#f-project')?.value || '').trim();
    const subjRaw = `Opportunity / Inquiry from ${name || 'Visitor'}`;
    const bodyRaw = `Hi Barani,\n\nName: ${name}\nEmail: ${email}\n\nDetails:\n${project}`;
    lastFormattedMsg = `To: barani2504s@gmail.com\nSubject: ${subjRaw}\n\n${bodyRaw}`;

    const mailtoHref = `mailto:barani2504s@gmail.com?subject=${encodeURIComponent(subjRaw)}&body=${encodeURIComponent(bodyRaw)}`;
    const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent('barani2504s@gmail.com')}&su=${encodeURIComponent(subjRaw)}&body=${encodeURIComponent(bodyRaw)}`;

    if (mGmailLink) mGmailLink.href = gmailHref;
    if (mMailtoLink) mMailtoLink.href = mailtoHref;
    if (mFormWrap) mFormWrap.hidden = true;
    if (mSuccessWrap) mSuccessWrap.hidden = false;
    showToast('Message ready — choose Gmail, Mail app, or Copy');
  });
})();

// ─── DYNAMIC FOOTER WATERMARK AUTO-FIT: "BARANI S" ───
(() => {
  let offCanvas = null;
  function fitFooterWord() {
    const wordEl = document.querySelector('.sf__word');
    const spanEl = document.querySelector('.sf__word .full');
    if (!wordEl || !spanEl) return;
    const availWidth = Math.max(300, window.innerWidth - 48);
    if (!offCanvas) offCanvas = document.createElement('canvas');
    const ctx = offCanvas.getContext('2d');
    ctx.font = '700 100px Onest, sans-serif';
    const textWidth = ctx.measureText(spanEl.textContent || 'BARANI S').width || 1;
    const scale = (availWidth * 0.90) / textWidth;
    const targetPx = Math.floor(100 * scale);
    const clampedPx = Math.max(22, Math.min(180, targetPx));
    wordEl.style.fontSize = `${clampedPx}px`;
    wordEl.style.setProperty('--wf', `${clampedPx}px`);
  }

  window.addEventListener('resize', fitFooterWord, { passive: true });
  window.addEventListener('orientationchange', fitFooterWord, { passive: true });
  document.fonts?.ready?.then(fitFooterWord);
  setTimeout(fitFooterWord, 300);
})();

// ─── INITIALIZATION & READY DISPATCH ───
function onReady(fn) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
  else fn();
}

onReady(() => {
  const fig = $('#fig'), figCanvas = $('#figCanvas');
  if (fig && figCanvas) {
    liquidReveal(fig, figCanvas, 'assets/hero-portrait.webp');
  }

  // ─── SCROLL PROGRESS HAIRLINE & ACTIVE NAV TRACKING ───
  const progressBar = $('#scrollProgress');
  const navSections = ['home', 'showcase', 'about']
    .map(id => ({ id, el: document.getElementById(id), btn: document.querySelector(`.nav button[data-go="${id}"]`) }))
    .filter(item => item.el && item.btn);

  function updateScrollUI() {
    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    if (progressBar) progressBar.style.setProperty('--scroll-p', p.toFixed(4));

    if (navSections.length) {
      const marker = window.scrollY + window.innerHeight * 0.35;
      let activeId = navSections[0].id;
      for (const item of navSections) {
        if (item.el.offsetTop <= marker) activeId = item.id;
      }
      for (const item of navSections) {
        const isCurrent = item.id === activeId;
        item.btn.classList.toggle('is-active', isCurrent);
        if (isCurrent) item.btn.setAttribute('aria-current', 'page');
        else item.btn.removeAttribute('aria-current');
      }
    }
  }
  window.addEventListener('scroll', updateScrollUI, { passive: true });
  window.addEventListener('resize', updateScrollUI, { passive: true });
  updateScrollUI();

  // ─── GITHUB ARCHITECTURE FILTER TABS ───
  const ghTabs = $$('.sc-gh-tab');
  const ghCards = $$('.sc-arch-card[data-gh-cat]');
  ghTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.gh || 'all';
      ghTabs.forEach(t => t.classList.toggle('active', t === tab));
      ghCards.forEach(card => {
        const match = target === 'all' || card.dataset.ghCat === target;
        card.hidden = !match;
        if (match) card.classList.add('is-revealed');
      });
    });
  });

  // ─── STAGGERED SCROLL REVEAL OBSERVER ───
  const revealEls = $$('[data-reveal]');
  if (revealEls.length) {
    if (reduced || !('IntersectionObserver' in window)) {
      revealEls.forEach(el => el.classList.add('is-revealed'));
    } else {
      const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      revealEls.forEach(el => io.observe(el));
    }
  }

  // ─── POINTER SPOTLIGHT SHEEN ON SHOWCASE CARDS ───
  if (!reduced) {
    $$('.sc-unit, .sc-arch-card, .sc-bento-card').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      }, { passive: true });
    });
  }

  const loader = $('#loader');
  if (loader && !loader.classList.contains('out')) {
    setTimeout(() => {
      loader.classList.add('out');
      setTimeout(() => { try { loader.remove(); } catch (e) { } }, 850);
      document.body.classList.add('ready');
      window.dispatchEvent(new CustomEvent('intro:ready'));
    }, 800);
  } else {
    document.body.classList.add('ready');
    window.dispatchEvent(new CustomEvent('intro:ready'));
  }
});
