// 37-gpuprof.js — GPU time per pass on the player's own machine (設定 → 效能詳情). Off = no wrapper installed, no query, no DOM.
// The engine calls gpm(id) at every pass boundary (render() in engine.html). A mark closes the running TIME_ELAPSED query and opens the next one,
// so queries can neither nest nor overlap; the sum of the segments is the frame. docs/modules/perf.md
const XX = window.XX; if (!XX) return;
// by gpm() id. 2 = everything solid that is not a house, a person or the ground
const NAMES = ['陰影', '倒影', '物件', '樹', '草', '天空', '水', '特效', '後製', '建築', '人物', '地面'], ORD = [0, 1, 9, 10, 11, 2, 3, 4, 5, 6, 7, 8].map(i => NAMES[i]), N = NAMES.length;
const ext = typeof timerExt !== 'undefined' ? timerExt : null;
const DR = ['drawArrays', 'drawElements', 'drawRangeElements', 'drawArraysInstanced', 'drawElementsInstanced'];
let on = false, el = null, cur = null, seg = 0, F = null, wrapped = [], timer = 0, last = null;
const pool = [], pend = [];            // pend: frames in flight, oldest first: {q:[[query,id]…], skip}
const acc = { ms: new Float64Array(N), tri: new Float64Array(N), dr: new Float64Array(N), gf: 0, f: 0, t: 0, js: 0, jt: 0 };
const zero = () => { acc.ms.fill(0); acc.tri.fill(0); acc.dr.fill(0); acc.gf = acc.f = acc.js = 0; acc.t = performance.now(); };

function mark(id) {
  const T = ext && ext.TIME_ELAPSED_EXT;
  if (id === 0 && !F) { F = { q: [], skip: !ext || pend.length > 6 }; acc.jt = performance.now(); }
  if (!F) return; if (cur && cur[1] === id) return;
  if (cur) { gl.endQuery(T); F.q.push(cur); cur = null; }
  if (id < 0) { acc.f++; acc.js += performance.now() - acc.jt; if (!F.skip) pend.push(F); F = null; poll(); return; }
  seg = id; if (!F.skip) { const q = pool.pop() || gl.createQuery(); gl.beginQuery(T, q); cur = [q, id]; }
}
function poll() {
  if (!ext || !pend.length) return; const bad = gl.getParameter(ext.GPU_DISJOINT_EXT);
  while (pend.length) {
    const f = pend[0], l = f.q[f.q.length - 1]; if (!bad && l && !gl.getQueryParameter(l[0], gl.QUERY_RESULT_AVAILABLE)) break;      // results arrive in order: the last one is enough
    pend.shift(); let sum = 0; for (const [q, id] of f.q) { if (!bad) { const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; acc.ms[id] += ms; sum += ms; } pool.push(q); }
    if (!bad) { acc.gf++; const v = Math.min(sum, 500); gq.last = gq.last == null ? v : lerp(gq.last, v, .1); }      // the governor keeps its input
  }
}
// ---- triangles: the draw entry points are wrapped only while the readout is on
const tris = (m, n) => m === 4 ? n / 3 : m === 5 || m === 6 ? Math.max(0, n - 2) : 0, add = (m, n, k) => { acc.tri[seg] += tris(m, n) * k; acc.dr[seg]++; };
const groupOf = n => /^(\w+:plants|under:draw)$/.test(n) ? 4 : /^(arch:|townkit:|qingming:|qzbuild:|route:under|boat:draw)/.test(n) ? 9 : /^(enemiesDraw|town:folk|route:fig|qzLife:)/.test(n) ? 10 : 0;   // hooks of XX.draw / XX.drawOcc; the rest is 物件
function wrap() {
  const own = (o, n, f) => { const had = Object.prototype.hasOwnProperty.call(o, n), old = o[n]; o[n] = f(old); const w = o[n]; wrapped.push(() => { if (o[n] !== w) return; if (had) o[n] = old; else delete o[n]; }); };
  const A = { drawArrays: a => add(a[0], a[2], 1), drawElements: a => add(a[0], a[1], 1), drawRangeElements: a => add(a[0], a[3], 1), drawArraysInstanced: a => add(a[0], a[2], a[3]), drawElementsInstanced: a => add(a[0], a[1], a[4]) };
  for (const n of DR) own(gl, n, f => function () { A[n](arguments); return f.apply(gl, arguments); });
  const md = gl.getExtension('WEBGL_multi_draw'); if (md && md.multiDrawElementsWEBGL) own(md, 'multiDrawElementsWEBGL', f => function (m, c, co, ty, o, oo, n) { let v = 0; for (let i = 0; i < n; i++) v += c[co + i]; add(m, v, 1); return f.apply(md, arguments); });
  for (const L of [XX.draw, XX.drawOcc]) if (L) for (let i = 0; i < L.length; i++) { const f = L[i], g = typeof f === 'function' ? groupOf(f.label || f.name || '') : 0; if (!g) continue;
    const w = function (a, b) { if (a) return f(a, b); gpm(g); try { return f(a, b); } finally { gpm(2); } }; w.label = f.label || f.name; L[i] = w; wrapped.push(() => { const k = L.indexOf(w); if (k >= 0) L[k] = f; }); }
}
function set(v) {
  v = !!v; if (v === on) return on; on = v;
  if (on) {
    if (!el) { el = document.createElement('div'); el.id = 'xhGpu'; el.style.cssText = 'position:fixed;z-index:60;pointer-events:none;font:13px/1.45 ui-monospace,Consolas,"Noto Sans TC","Microsoft JhengHei",monospace;color:#eef3ea;background:rgba(12,16,18,.78);border:1px solid rgba(220,205,160,.35);border-radius:6px;padding:8px 11px;white-space:pre'; document.body.appendChild(el); }
    place();
    el.textContent = '效能詳情：量測中 …'; el.style.display = ''; zero(); wrap(); GPM.mark = mark; GPM.on = true; timer = setInterval(show, 1000);
  } else {
    GPM.on = false; if (cur) { try { gl.endQuery(ext.TIME_ELAPSED_EXT); } catch (e) { /* lost */ } pool.push(cur[0]); cur = null; } F = null;
    for (const f of pend) for (const [q] of f.q) pool.push(q); pend.length = 0; for (const q of pool) gl.deleteQuery(q); pool.length = 0;
    for (const f of wrapped) f(); wrapped = []; clearInterval(timer); if (el) el.style.display = 'none';
  }
  return on;
}
// bottom left, the one corner no other panel uses; on touch 81-touch-ui.js puts it in the top-centre column, so it is only a few lines there
let small = false; const touch = () => document.body.classList.contains('touch');
function place() { small = touch() || innerHeight < 900; Object.assign(el.style, { left: '10px', top: '', bottom: '24px', transform: '' }, small ? { fontSize: '10px', lineHeight: '1.22', padding: '4px 7px', minWidth: '0' } : { fontSize: '13px', lineHeight: '1.45', padding: '8px 11px', minWidth: '330px' }); }
const pad = (s, n) => { let w = 0; for (const c of s) w += c.charCodeAt(0) > 255 ? 2 : 1; return s + ' '.repeat(Math.max(0, n - w)); };
const M = n => n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(Math.round(n));
function read() {
  const s = (performance.now() - acc.t) / 1000, f = Math.max(1, acc.f), g = acc.gf, r = { fps: acc.f / s, frameMs: acc.f ? s * 1000 / acc.f : 0, jsMs: acc.js / f, gpu: g > 0, frames: acc.f, ms: {}, tris: {}, draws: {}, total: 0, trisTotal: 0, drawsTotal: 0 };
  NAMES.forEach((n, i) => { r.ms[n] = g ? acc.ms[i] / g : null; r.tris[n] = acc.tri[i] / f; r.draws[n] = acc.dr[i] / f; r.total += g ? acc.ms[i] / g : 0; r.trisTotal += acc.tri[i] / f; r.drawsTotal += acc.dr[i] / f; });
  r.gapMs = r.gpu ? Math.max(0, r.frameMs - r.total) : null;
  r.w = rndW(); r.h = rndH(); r.ow = canvas.width; r.oh = canvas.height; r.msaa = SF.samples; r.hdr = !!SF.hdr; r.quality = qName; r.auto = XX.autoState ? XX.autoState() : null; return r;
}
// which chip the browser really uses (a laptop may have two): vendor and model without the noise of the ANGLE string
const gpuLine = () => '顯示卡 ' + String(gpuName).replace(/^ANGLE \((.*)\).*$/, '$1').replace(/^([^,]+), \1/, '$1').replace(/\s*(vs_\d_\d|ps_\d_\d)/g, '').slice(0, small ? 58 : 76);
function show() {
  place(); if (!acc.f) { el.textContent = '效能詳情：畫面暫停中'; zero(); return; }
  const r = last = read(), L = [], a = r.auto, Qn = { low: '低', med: '中', high: '高', ultra: '極' }[r.quality] || r.quality;
  L.push(r.fps.toFixed(0) + ' FPS　每幀 ' + r.frameMs.toFixed(1) + ' ms　程式 ' + r.jsMs.toFixed(1) + ' ms' + (r.gapMs != null ? '　計時外 ' + r.gapMs.toFixed(1) + ' ms' : ''));
  L.push('算繪 ' + r.w + '×' + r.h + (r.w !== r.ow ? ' → ' + r.ow + '×' + r.oh : '') + '　MSAA×' + (r.msaa || 1) + (r.hdr ? '　HDR' : ''));
  L.push('畫質 ' + Qn + '　動態 ' + (a && (a.on || a.ultra) ? a.label : '關' + (a && a.real < 1 ? ' · 解析度 ' + Math.round(a.real * 100) + '%' : ''))); if (!small) L.push('');
  if (!ext) L.push('此瀏覽器不提供 GPU 計時，以下只有三角形數'); else if (!r.gpu) L.push('GPU 計時尚無結果（顯示卡忙碌或計時中斷）');
  L.push(pad('項目', 10) + (r.gpu ? pad('GPU ms', 9) : '') + pad('三角形', 9) + '繪製');
  if (touch()) {      // phone: three items per line
    const c = n => pad(n + ' ' + (r.gpu ? r.ms[n].toFixed(1) + '/' : '') + M(r.tris[n]), 17); L.length = 2;
    for (let i = 0; i < N; i += 3) L.push(ORD.slice(i, i + 3).map(c).join(''));
    L.push('合計 ' + (r.gpu ? r.total.toFixed(1) + ' ms　' : '') + M(r.trisTotal) + ' 三角　' + Math.round(r.drawsTotal) + ' 繪製', gpuLine()); el.textContent = L.join('\n'); zero(); return;
  }
  const mx = Math.max(.01, ...NAMES.map(n => r.ms[n] || 0));
  for (const n of ORD) L.push(pad(n, 10) + (r.gpu ? pad(r.ms[n].toFixed(2), 9) : '') + pad(M(r.tris[n]), 9) + pad(String(Math.round(r.draws[n])), 5) + (r.gpu ? '▇'.repeat(Math.round(r.ms[n] / mx * 10)) : ''));
  L.push(pad('合計', 10) + (r.gpu ? pad(r.total.toFixed(2), 9) : '') + pad(M(r.trisTotal), 9) + Math.round(r.drawsTotal)); if (!small) L.push(''); L.push(gpuLine());
  el.textContent = L.join('\n'); zero();
}
// XX.gpuProf.set(true|false) · .on() · .supported · .read() = the last published second
XX.gpuProf = { set, on: () => on, supported: !!ext, names: NAMES, read: () => last || (acc.f ? read() : null) };
