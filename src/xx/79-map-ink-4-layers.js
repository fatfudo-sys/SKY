// 79-map-ink-4-layers.js — 輿圖的圖層：什麼時候畫、畫多大、留幾張。畫的事全部切成小步，用瀏覽器的空檔做，不佔載入時間。
//   每塊地（仙山 sect、平原 plain）留：底本（量地的結果）、小地圖用的簡筆層、大地圖用的底層（整塊地剛好裝進螢幕）；
//   放大時另畫一張比畫面大一圈的清楚小塊（tile），關圖就丟。人在哪塊地就只留哪塊；青州大地圖（region）只留成品。說明見 docs/modules/inkmap.md
const XX = window.XX, I = XX.mapInk; if (!I || !I.paint) return;
const D = document, { C, rgb } = I.B, TOUCH = !!(D.body && D.body.classList.contains('touch')) || /[?&#]touch/.test(location.href);
const SIZE = I.size = { mini: TOUCH ? 1.1 : 1.4, max: TOUCH ? 2.4e6 : 4.2e6, tile: 1.5 };      // 簡筆層每公尺像素；大地圖畫布最多幾個像素；小塊最多是畫面的幾倍
const A = {}, ST = I.stats = { max: 0, steps: 0, ms: 0, frame: 0, jobs: {} }; let JOB = null, WANT = [], cur = null, raf = 0, cb = null, last = 0, prev = 0, ready = false, REG = null;
const cvs = (w, h) => { const c = D.createElement('canvas'); c.width = w; c.height = h; return c; }, drop = L => { if (L && L.cv) L.cv.width = L.cv.height = 0; };
const blank = (g, w, h) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = rgb(C.paper); g.fillRect(0, 0, w, h); g.restore(); };

// ---- 框：這塊地的中心與邊長（公尺）。大地圖倍率 1 ＝ 整塊地剛好裝進螢幕 --------------------------------------------------------------
const frameOf = id => { const W = XX.world || {}, q = XX.qingming; if (id === 'plain' && q) { const r = q.rect || q.mapLayer(); return { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, m: r.x1 - r.x0 + 30 }; } return W.town ? { x: 0, z: -40, m: 690 } : { x: 0, z: 0, m: 600 }; };
I.fit = (id, w, h) => { const f = frameOf(id), k = Math.min(w / f.m, h / f.m); return { x: f.x, z: f.z, m: f.m, k }; };      // w、h：CSS 像素；k：每公尺幾個 CSS 像素
I.ratio = (w, h) => Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(SIZE.max / (w * h)));
const baseView = (id, w, h) => { const f = I.fit(id, w, h), r = I.ratio(w, h), k = f.k * r, W = Math.round(w * r), H = Math.round(h * r); return { id, k, w: W, h: H, x1: f.x + W / k / 2, z1: f.z + H / k / 2, sig: W + 'x' + H }; };

function* build(a, what, V) {
  const id = a.id; while (id !== 'sect' && XX.qingming && !XX.qingming.prepared) yield 1;      // 平原的地形在標題畫面時才陸續做好
  if (!a.S) { const n0 = performance.now(); a.S = yield* I.scene(id); ST.jobs[id + '.scene'] = Math.round(performance.now() - n0); }
  if (what === 'scene') return;
  let L; if (what === 'mini') { const F = a.S.a, k = SIZE.mini; L = { cv: cvs(Math.round((F.x1 - F.x0) * k), Math.round((F.z1 - F.z0) * k)), x1: F.x1, z1: F.z1, k, mini: true }; } else L = { cv: cvs(V.w, V.h), x1: V.x1, z1: V.z1, k: V.k, ky: V.ky, sig: V.sig };
  a.wip = L; const g = L.cv.getContext('2d'); blank(g, L.cv.width, L.cv.height); if (what !== 'tile' && !a[what]) a[what] = L;      // 第一次：一邊畫一邊看得到；重畫時好了才換
  const n0 = performance.now(); yield* I.paint(g, a.S, { x1: L.x1, z1: L.z1, k: L.k, ky: L.ky, w: L.cv.width, h: L.cv.height, mini: L.mini }); L.done = true; a.wip = null; if (a[what] !== L) { drop(a[what]); a[what] = L; } ST.jobs[id + '.' + what] = Math.round(performance.now() - n0);
}
const area = id => A[id] || (A[id] = { id });
const stop = () => { const j = JOB; if (!j) return; JOB = null; if (j.it) j.it.return(); const a = A[j.id]; if (a && a.wip) { if (a.base === a.wip) a.base = null; if (a.region === a.wip) a.region = null; if (a.mini === a.wip) a.mini = null; drop(a.wip); a.wip = null; } };      // 半途不畫了
const begin = w => { JOB = w; w.it = build(area(w.id), w.what, w.V); };
function want(id, what, V, front) {
  const key = id + '.' + what + (V ? V.sig : ''); if (JOB && JOB.key === key || WANT.some(w => w.key === key)) return;
  WANT = WANT.filter(w => w.id !== id || w.what !== what); if (JOB && JOB.id === id && JOB.what === what) stop();      // 同一種圖只要最新的
  const w = { key, id, what, V }; if (front) WANT.unshift(w); else WANT.push(w); if (!raf) raf = requestAnimationFrame(run);
}
const loading = () => { if (ready) return false; const l = D.getElementById('loading'); if (l && getComputedStyle(l).display !== 'none') return true; ready = true; return false; };
const ended = j => { if (j.id === 'region') area('region').S = null; if (cb && j.what !== 'mini' && j.what !== 'scene') { last = performance.now(); cb(); } };
function run() {
  raf = 0; if (loading()) { raf = requestAnimationFrame(run); return; }
  const open = !!cb, t0 = performance.now(), gap = t0 - prev, ms = open ? 12 : XX.state === 'play' ? Math.max(2.5, Math.min(5, gap * .12)) : 6;      // 遊玩中：一格的一成二，2.5–5 ms（格子本來就長的手機才不會畫太久）
  prev = t0; let t = t0, wait = false;
  try {
    while (t - t0 < ms) {
      if (!JOB) { const w = WANT.shift(); if (!w) break; begin(w); }
      const j = JOB, r = j.it.next(), n = performance.now(); ST.steps++; ST.ms += n - t; if (n - t > ST.max) { ST.max = n - t; ST.at = j.key; } if (ST.log) ST.log.push([j.key, n - t]); t = n;
      if (r.done) { JOB = null; ended(j); } else if (r.value === 1) { wait = true; break; }
    }
  } catch (e) { XX.logErr('mapInk', e); JOB = null; }
  ST.frame = Math.max(ST.frame, performance.now() - t0);
  if (wait && WANT.length && JOB.id !== 'sect') { const j = JOB; JOB = null; WANT.push(j); j.it.return(); }      // 平原還沒好：先做別的
  if (open && JOB && JOB.what !== 'mini' && JOB.what !== 'tile' && t - last > 180) { last = t; cb(); }
  if (JOB || WANT.length) raf = requestAnimationFrame(run);
}
// 換了一塊地：另一塊只留簡筆層（手機連那張也不留）
function enter(id) {
  if (cur === id) return; cur = id; if (JOB && JOB.id !== id && JOB.id !== 'region') stop(); WANT = WANT.filter(w => w.id === id || w.id === 'region');
  for (const o of ['sect', 'plain']) if (o !== id && A[o]) { const a = A[o]; drop(a.base); drop(a.tile); a.base = a.tile = a.S = null; if (TOUCH) { drop(a.mini); a.mini = null; } }
  if (!area(id).mini) want(id, 'mini', null, true); if (!area(id).base) want(id, 'base', baseView(id, innerWidth, innerHeight)); if (!TOUCH && !REG) want('region', 'region', regGuess());
}
const here = P => XX.qingming && XX.qingming.inPlain(P.x, P.z) ? 'plain' : 'sect';
const regView = (w, h) => { const r = XX.qingming.rect; return REG = { x1: r.x1 + 40 / I.MK, z1: r.z1 + 70 / I.MK, k: w / 1000 * I.MK, ky: h / 920 * I.MK, w, h, sig: w + 'x' + h }; };

const regGuess = () => regView(Math.round((Math.min(1360, innerWidth * .96) - 294) * Math.min(2, devicePixelRatio || 1)), Math.round((Math.min(860, innerHeight * .94) - 50) * Math.min(2, devicePixelRatio || 1)));      // 桌機先畫好：89-ch2-world.js 那一頁的大小，差一點點沒關係

// 小地圖：以 (x, z) 為中心、半徑 R 公尺，畫滿 px×px
I.mini = (g, x, z, R, px) => { enter(here({ x, z })); const L = area(cur).mini; blank(g, px, px); if (L) g.drawImage(L.cv, (L.x1 - x - R) * L.k, (L.z1 - z - R) * L.k, 2 * R * L.k, 2 * R * L.k, 0, 0, px, px); };
// 大地圖：V = { id, x1, z1（左上角）, k（畫布像素／公尺）, w, h, css:[寬, 高], still }。先貼底層，再貼已有的清楚小塊；不夠清楚或蓋不滿時（而且畫面停住了）另畫一塊，好了叫 again()
I.big = (g, V, again) => {
  const a = area(V.id); cb = again || null; enter(V.id); blank(g, V.w, V.h); g.imageSmoothingQuality = 'high';
  const put = L => g.drawImage(L.cv, (V.x1 - L.x1) * V.k, (V.z1 - L.z1) * V.k, L.cv.width / L.k * V.k, L.cv.height / L.k * V.k), B = baseView(V.id, V.css[0], V.css[1]);
  if (!a.base || a.base.sig !== B.sig) want(V.id, 'base', B, true); if (a.base) put(a.base);
  const T = a.tile, x0 = V.x1 - V.w / V.k, z0 = V.z1 - V.h / V.k; if (T && T.k > B.k) put(T); if (!a.base || !a.base.done) return;
  if (V.k < B.k * 1.12) return; const e = 1, ok = T && T.k > V.k * .87 && T.x1 >= V.x1 - e && T.z1 >= V.z1 - e && T.x1 - T.cv.width / T.k <= x0 + e && T.z1 - T.cv.height / T.k <= z0 + e; if (ok || !V.still) return;
  const m = (Math.sqrt(Math.min(SIZE.tile, SIZE.max * 1.3 / (V.w * V.h))) - 1) / 2, mx = Math.round(V.w * Math.max(0, m)), mz = Math.round(V.h * Math.max(0, m));      // 四邊多畫一點，小小拖一下不必重畫
  const q = { x1: V.x1 + mx / V.k, z1: V.z1 + mz / V.k, k: V.k, w: V.w + mx * 2, h: V.h + mz * 2 }; q.sig = [q.x1, q.z1, q.k, q.w, q.h].map(v => v.toFixed(2)).join(); want(V.id, 'tile', q, true);
};
I.shut = () => { cb = null; WANT = WANT.filter(w => w.what !== 'tile'); if (JOB && JOB.what === 'tile') stop(); for (const o in A) { drop(A[o].tile); A[o].tile = null; } };      // 關圖：清楚小塊不留
// 青州大地圖：畫滿 w×h（1000×920 單位的整張圖）
I.region = (g, w, h, again) => { cb = again || null; const a = area('region'), q = g.getTransform().a || 1; w = Math.round(w * q); h = Math.round(h * q); const L = a.region; if (!L || Math.abs(L.cv.width - w) > w * .03 || Math.abs(L.cv.height - h) > h * .04) want('region', 'region', regView(w, h), true); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = 'high'; if (L) g.drawImage(L.cv, 0, 0, w, h); else { g.fillStyle = rgb(C.paper); g.fillRect(0, 0, w, h); } I.edge(g, w, h); g.restore(); };
// 舊紙的邊：四邊燻黃、角落更深
I.edge = (g, w, h) => {
  const m = Math.min(w, h), q = g.createRadialGradient(w / 2, h / 2, m * .46, w / 2, h / 2, Math.hypot(w, h) * .54); q.addColorStop(0, 'rgba(62,40,20,0)'); q.addColorStop(.55, 'rgba(62,40,20,.16)'); q.addColorStop(1, 'rgba(40,24,12,.62)'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = q; g.fillRect(0, 0, w, h); const e = m * .035;
  for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[0, 0, 0, e, 0, 0, w, e], [0, h, 0, h - e, 0, h - e, w, e], [0, 0, e, 0, 0, 0, e, h], [w, 0, w - e, 0, w - e, 0, e, h]]) { const l = g.createLinearGradient(x0, y0, x1, y1); l.addColorStop(0, 'rgba(48,30,14,.5)'); l.addColorStop(1, 'rgba(48,30,14,0)'); g.fillStyle = l; g.fillRect(rx, ry, rw, rh); } g.restore();
};
// 世界改了（XX.hud.rebuildMap）：重新量地重畫；新的好了才換掉舊的
I.rebuild = () => { const c = cur || 'sect'; stop(); WANT = []; for (const o in A) { A[o].S = null; drop(A[o].tile); A[o].tile = null; if (o !== c) { drop(A[o].mini); drop(A[o].base); A[o].mini = A[o].base = null; } else if (A[o].base) A[o].base.sig = ''; } cur = c; want(c, 'mini', null, true); want(c, 'base', baseView(c, innerWidth, innerHeight)); if (!TOUCH && XX.qingming) want('region', 'region', REG || regGuess()); };
I.busy = () => !!(JOB || WANT.length);
I.finish = () => { ready = true; for (let n = 0; (JOB || WANT.length) && n < 1e7; n++) { if (!JOB) begin(WANT.shift()); const j = JOB, r = j.it.next(); if (r.done) { JOB = null; if (j.id === 'region') area('region').S = null; } else if (r.value === 1) { const o = WANT.findIndex(w => w.id === 'sect'); if (o < 0) break; JOB = null; j.it.return(); WANT.push(j); WANT.unshift(WANT.splice(o, 1)[0]); } } if (cb) cb(); };      // 測試用：一口氣畫完
I.memory = () => { let n = 0; const L = {}; for (const o in A) for (const w of ['mini', 'base', 'tile', 'region', 'wip']) { const l = A[o][w]; if (l && l.cv && l.cv.width && !(w === 'wip' && (l === A[o].base || l === A[o].region || l === A[o].mini))) { const b = l.cv.width * l.cv.height * 4; n += b; L[o + '.' + w] = l.cv.width + 'x' + l.cv.height; } } return { bytes: n, layers: L }; };
I.layers = A;
