// 93-e-fuse-stage.js — 三合升品的陣圖（XX.fuseStage）：三個格子、中間的成品、之間的靈氣。只用一張 2D 畫布，不碰 3D。畫面在 93-f-fuse-ui.js（docs/modules/fuseui.md）
//   const G = XX.fuseStage(畫布)
//   G.place(w, h, { pts: [[x, y]×3], c: [x, y], r 成品半徑, s 格子邊長 })   量好版面後叫一次
//   G.look({ c 顏色, on: [三格有沒有東西], flow 靈氣要不要流動 })            內容變了就叫；沒有流動時畫一張就停
//   await G.play({ c, roll: null | { p 機會 0–1, ok } })                     收進去、（裝備）轉針、綻開。G.skip() 立刻到最後
//   G.stop()
const XX = window.XX; if (!XX) return; const TAU = Math.PI * 2, still = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { return false; } };
const rgb = h => { h = String(h || '#c9a55c').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }, ca = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
const ease = t => t * t * (3 - 2 * t), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

XX.fuseStage = cv => {
  const x = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, P = null, L = { c: '#c9a55c', on: [], flow: false }, run = null, raf = 0, last = 0, gone = false, dot = null, dotC = '';
  function place(w, h, p) { dpr = Math.min(w < 700 ? 1.5 : 2, window.devicePixelRatio || 1); W = w; H = h; P = p; const a = Math.round(w * dpr), b = Math.round(h * dpr); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } cv.style.width = w + 'px'; cv.style.height = h + 'px'; wake(); }
  function look(o) { L = Object.assign({ on: [] }, o); wake(); }
  /** 光點先畫好一顆，之後只搬圖 */
  function sprite(c) { const k = c.join(); if (dot && dotC === k) return dot; dotC = k; dot = document.createElement('canvas'); dot.width = dot.height = 32; const g = dot.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(.22, ca(c, .95)); r.addColorStop(1, ca(c, 0)); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return dot; }
  /** 從第 i 格彎進中心：t 0–1 */
  function path(i, t) { const a = P.pts[i], c = P.c, b = P.pts[(i + 1) % 3], k = .3, mx = (a[0] + c[0]) / 2 + (b[0] - c[0]) * k, my = (a[1] + c[1]) / 2 + (b[1] - c[1]) * k, u = 1 - t; return [u * u * a[0] + 2 * u * t * mx + t * t * c[0], u * u * a[1] + 2 * u * t * my + t * t * c[1]]; }
  function draw(now) {
    if (!P || !W) return; const c = rgb(L.c), gold = [201, 165, 92], cx = P.c[0], cy = P.c[1], R = P.r; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    let gather = 0, spin = 0, boom = 0; if (run) { const t = now - run.t0; gather = clamp(t / run.a, 0, 1); spin = run.b ? clamp((t - run.a) / run.b, 0, 1) : t > run.a ? 1 : 0; boom = clamp((t - run.a - run.b) / run.c, 0, 1); }
    const lit = L.on.filter(Boolean).length / 3, g = x.createRadialGradient(cx, cy, R * .3, cx, cy, R * 3.1); g.addColorStop(0, ca(c, .16 + .2 * lit + .3 * gather)); g.addColorStop(1, ca(c, 0)); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // 陣圖：兩圈、八方的短劃，慢慢轉
    const rot = L.flow || run ? now * .00012 * (1 + gather * 9) : 0, R1 = R * 1.24, R2 = R * 1.42; x.lineWidth = 1; x.strokeStyle = ca(gold, .55); x.beginPath(); x.arc(cx, cy, R1, 0, TAU); x.stroke(); x.strokeStyle = ca(gold, .28); x.beginPath(); x.arc(cx, cy, R2, 0, TAU); x.stroke();
    x.strokeStyle = ca(gold, .6); x.lineWidth = 2; for (let i = 0; i < 24; i++) { const a = rot + i * TAU / 24, big = i % 3 === 0; x.beginPath(); x.moveTo(cx + Math.cos(a) * (R1 + 3), cy + Math.sin(a) * (R1 + 3)); x.lineTo(cx + Math.cos(a) * (R1 + (big ? R * .15 : R * .07)), cy + Math.sin(a) * (R1 + (big ? R * .15 : R * .07))); x.stroke(); }
    // 三道氣
    x.lineCap = 'round'; for (let i = 0; i < 3; i++) { const on = !!L.on[i]; for (const [w, a] of on ? [[7, .1], [2, .75]] : [[1.5, .3]]) { x.lineWidth = w; x.strokeStyle = ca(on ? c : gold, a); x.setLineDash(on ? [] : [3, 6]); x.beginPath(); const s = path(i, 0); x.moveTo(s[0], s[1]); for (let t = .06; t <= 1.001; t += .0588) { const q = path(i, t); if (Math.hypot(q[0] - cx, q[1] - cy) < R1) break; x.lineTo(q[0], q[1]); } x.stroke(); } } x.setLineDash([]);
    if (L.flow || run) { const sp = sprite(c); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { if (!L.on[i]) continue; const n = run ? 12 : 5; for (let j = 0; j < n; j++) { const t = (now * (run ? .0011 : .00032) + j / n + i * .11) % 1, q = path(i, t), z = (run ? 13 : 9) * (.5 + t * .6); x.globalAlpha = Math.sin(t * Math.PI) * (run ? 1 - boom : .85); x.drawImage(sp, q[0] - z, q[1] - z, z * 2, z * 2); } } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
    // 裝備：一圈是機會，針停在哪裡就是哪裡
    if (run && run.roll && gather >= 1) { const p = clamp(run.roll.p, 0, 1), a0 = -Math.PI / 2, rr = R * 1.12, al = 1 - boom; x.lineCap = 'butt'; x.lineWidth = Math.max(7, R * .17); x.strokeStyle = 'rgba(14,9,8,' + .82 * al + ')'; x.beginPath(); x.arc(cx, cy, rr, 0, TAU); x.stroke(); x.lineWidth -= 3; x.strokeStyle = ca(c, .95 * al); x.beginPath(); x.arc(cx, cy, rr, a0, a0 + TAU * p); x.stroke();
      const e = 1 - Math.pow(1 - spin, 3), A = a0 + (3 + run.at) * TAU * e, ux = Math.cos(A), uy = Math.sin(A); x.lineCap = 'round'; x.strokeStyle = 'rgba(255,248,226,' + al + ')'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx + ux * (rr - R * .2), cy + uy * (rr - R * .2)); x.lineTo(cx + ux * (rr + R * .2), cy + uy * (rr + R * .2)); x.stroke(); }
    if (boom > 0 && boom < 1) { const good = !run.roll || run.roll.ok, q = good ? c : [150, 138, 122]; x.globalCompositeOperation = 'lighter'; const f = x.createRadialGradient(cx, cy, 0, cx, cy, R * 2.6); f.addColorStop(0, ca([255, 250, 230], (good ? .95 : .35) * (1 - boom))); f.addColorStop(.35, ca(q, .5 * (1 - boom))); f.addColorStop(1, ca(q, 0)); x.fillStyle = f; x.fillRect(0, 0, W, H); if (good) { const sp = sprite(c); for (let i = 0; i < 18; i++) { const a = i * 2.399, d = R * (.8 + ease(boom) * (1.6 + (i % 5) * .22)), z = 9 * (1 - boom); x.globalAlpha = 1 - boom; x.drawImage(sp, cx + Math.cos(a) * d - z, cy + Math.sin(a) * d * .86 - z, z * 2, z * 2); } } x.globalAlpha = 1; x.lineWidth = 3 * (1 - boom) + .5; x.strokeStyle = ca(q, .9 * (1 - boom)); x.beginPath(); x.arc(cx, cy, R * (1.1 + boom * 1.5), 0, TAU); x.stroke(); x.globalCompositeOperation = 'source-over'; }
  }
  function frame() { raf = 0; if (gone) return; const now = performance.now(); const calm = !run; if (calm && L.flow && now - last < 32) { raf = requestAnimationFrame(frame); return; } last = now; draw(now); if (run && now - run.t0 >= run.a + run.b + run.c) { const f = run.done; run = null; f(); wake(); return; } if (run || L.flow && !still() && !document.hidden) raf = requestAnimationFrame(frame); }
  function wake() { gone = false; if (!raf) raf = requestAnimationFrame(frame); }
  function play(o) {
    if (run) skip(); if (o.c) L.c = o.c; const roll = o.roll || null, q = still() || o.fast; return new Promise(r => { const p = roll ? clamp(roll.p, 0, 1) : 0, m = Math.random() * .8 + .1; run = { t0: performance.now(), a: q ? 120 : 560, b: roll ? (q ? 200 : 1150) : 0, c: q ? 160 : 420, roll, at: roll ? (roll.ok ? p * m : p + (1 - p) * m) : 0, done: r, cue: o.cue }; wake(); });
  }
  /** 直接跳到綻開 */
  function skip() { if (run) { run.t0 = Math.min(run.t0, performance.now() - run.a - run.b - run.c * .55); wake(); } }
  return { place, look, play, skip, draw: () => draw(performance.now()), stop() { gone = true; if (raf) cancelAnimationFrame(raf); raf = 0; if (run) { const f = run.done; run = null; f(); } }, wake: () => wake(), get busy() { return !!run; } };
};
