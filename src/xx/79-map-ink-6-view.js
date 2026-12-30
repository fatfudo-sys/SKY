// 79-map-ink-6-view.js — 輿圖這一頁：滿版的圖、左上題名、右側縮放、圖例、指到哪裡說哪裡；滾輪／拖曳／雙指／鍵盤，手把由 83-gamepad.js 叫同一組函式。
//   XX.mapInk.view = { html, init, open, close, draw, set, zoomAt, pan, home, at, X, Y, z, cx, cz, k … }。投影：上北、+x 在左。80-hud.js 只負責開關面板。
//   別的模組：I.over.push(fn(g, {X, Y, d, k, mini})) 在記號底下畫東西（例如自動前往的路線，大小地圖都叫）；I.picks.push(fn(hit)) 點了記號要做什麼，回 true 就不跳說明。
const XX = window.XX, I = XX.mapInk; if (!I || !I.big || !I.place) return;
const D = document, { SERIF, KAI } = I.fonts, clamp = (v, a, b) => v < a ? a : v > b ? b : v, hyp = Math.hypot;
const V = I.view = { on: false, z: 1, cx: 0, cz: 0, W: 0, H: 0, k: 1, r: 1, zMax: 8, f: null, id: 'sect', stats: { draws: 0, ms: 0, max: 0 } };
I.over = I.over || []; I.picks = I.picks || [];
let el = null, cv = null, g = null, tip = null, leg = null, knob = null, sub = null, lv = () => '', still = true, stT = 0, raf = 0, box = [], sel = null, peerT = 0;
const $ = (s, r) => (r || D).querySelector(s), S0 = () => (typeof S !== 'undefined' ? S : window.S), me = () => XX.interior && XX.interior.active ? XX.interior.outside : XX.modi && XX.modi.live ? XX.modi.outside() : S0().player;
const TOUCH = !!(D.body && D.body.classList.contains('touch'));
const HEAD = new Set(['sect', 'town', 'swordTomb', 'maple', 'lake', 'bamboo', 'qz_cityzone', 'qz_market', 'qz_lake', 'qz_ziyun', 'qz_qinglan', 'qz_talisman_peak', 'qz_danxia', 'qz_blood_altar', 'qz_beast_valley']);      // 立名牌的大地方
const SEAL = { home: '家', hall: '祠', dojo: '武', board: '鏢', inn: '客', smith: '鐵', clinic: '醫', shop: '貨', tea: '茶', pawn: '當', temple: '廟', ferry: '渡', gate: '坊' };

const css = D.createElement('style'); css.textContent = `
#xhMapP.xh-panel{position:fixed;inset:0;width:100vw;max-width:none;height:100vh;height:100dvh;max-height:none;margin:0;padding:0;border:0;border-radius:0;background:#d9c49a;overflow:hidden;box-shadow:none}
#xhMapP.xh-panel::before,#xhMapP.xh-panel::after{display:none}
#xhMapP canvas.mi-cv{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab;outline:0}#xhMapP canvas.mi-cv.dn{cursor:grabbing}#xhMapP canvas.mi-cv.pt{cursor:pointer}
.mi-t{position:absolute;left:calc(env(safe-area-inset-left,0px) + 26px);top:calc(env(safe-area-inset-top,0px) + 20px);display:grid;grid-template-columns:auto auto;gap:3px 13px;align-items:center;justify-content:start;padding:10px 46px 10px 14px;pointer-events:none;color:#26201a;background:linear-gradient(90deg,rgba(250,240,214,.95) 58%,rgba(250,240,214,0));border-left:3px solid #a8301f}
.mi-t .xh-seal{font-size:19px;grid-row:1/3}.mi-t b{font:900 29px/1.1 ${KAI};letter-spacing:.2em}.mi-t em{font:600 14.5px/1.3 ${SERIF};letter-spacing:.1em;font-style:normal;color:#4d3f2e}.mi-t em:empty{display:none}
#xhMapP .xh-x{right:calc(env(safe-area-inset-right,0px) + 18px);top:calc(env(safe-area-inset-top,0px) + 16px);width:44px;height:44px;font-size:21px;color:#2b2119;background:rgba(250,240,214,.92);border:1.5px solid rgba(43,33,25,.75)}
.mi-r{position:absolute;right:calc(env(safe-area-inset-right,0px) + 18px);top:50%;transform:translateY(-50%);display:flex;flex-direction:column;align-items:center;gap:7px}
.mi-r button,.mi-lb{width:44px;height:44px;padding:0;font:900 20px/1 ${KAI};color:#2b2119;background:rgba(250,240,214,.92);border:1.5px solid rgba(43,33,25,.75);border-radius:50%;cursor:pointer;touch-action:manipulation}
.mi-r button:hover,.mi-lb:hover{background:#fff6de;color:#a8301f;border-color:#a8301f}.mi-r button:focus-visible,.mi-lb:focus-visible{outline:2px solid #a8301f;outline-offset:2px}.mi-r .me{background:#a8301f;color:#fff3da;border-color:#fff3da;box-shadow:0 0 0 1.5px #5c1a10;margin-top:7px}.mi-r .me:hover{background:#c23c28;color:#fff}
.mi-s{position:relative;width:44px;height:120px;cursor:pointer;touch-action:none}.mi-s::before{content:'';position:absolute;left:19.5px;top:4px;bottom:4px;width:5px;border-radius:3px;background:#2b2119;box-shadow:0 0 0 2px rgba(250,240,214,.8)}.mi-s i{position:absolute;left:11px;width:22px;height:12px;margin-top:-6px;border-radius:3px;background:#a8301f;border:1.5px solid #fff3da;box-shadow:0 0 0 1px #2b2119}
.mi-l{position:absolute;left:calc(env(safe-area-inset-left,0px) + 26px);bottom:calc(env(safe-area-inset-bottom,0px) + 22px);display:none;grid-template-columns:auto auto;gap:4px 16px;padding:13px 30px 12px 12px;font:600 12.5px/1.3 ${SERIF};color:#33271b;background:rgba(250,240,214,.9);border:1px solid rgba(43,33,25,.5);border-radius:2px;box-shadow:inset 0 0 0 3px rgba(250,240,214,.9),inset 0 0 0 4px rgba(43,33,25,.25)}.mi-l.on{display:grid}
.mi-l span{display:flex;align-items:center;gap:7px;white-space:nowrap}.mi-l canvas{width:24px;height:24px;flex:none}.mi-l p{grid-column:1/-1;margin:3px 0 0;padding-top:6px;border-top:1px solid rgba(43,33,25,.25);font-weight:500;font-size:12px;color:#5a4a37}
.mi-lb{position:absolute;left:calc(env(safe-area-inset-left,0px) + 26px);bottom:calc(env(safe-area-inset-bottom,0px) + 22px);width:auto;height:44px;padding:0 15px;border-radius:22px;font-size:15px;letter-spacing:.1em}.mi-l.on~.mi-lb{display:none}
.mi-l .c{position:absolute;right:0;top:0;width:30px;height:30px;padding:0;border:0;background:none;font:400 15px/30px ${SERIF};color:#5a4a37;cursor:pointer}
.mi-tip{position:absolute;left:0;top:0;z-index:2;max-width:min(270px,70vw);padding:7px 13px 8px;pointer-events:none;opacity:0;transition:opacity .12s;font:600 12.5px/1.45 ${SERIF};color:#f3e6c8;background:rgba(30,23,17,.93);border-radius:3px;box-shadow:0 0 0 1px rgba(214,178,104,.7),0 4px 14px rgba(0,0,0,.35)}.mi-tip.on{opacity:1}.mi-tip b{display:block;font:900 16.5px/1.35 ${KAI};letter-spacing:.06em;color:#ffe9b8}
body.touch .mi-t{left:calc(env(safe-area-inset-left,0px) + 8px);top:calc(env(safe-area-inset-top,0px) + 6px);padding:7px 34px 7px 9px;gap:1px 9px}body.touch .mi-t b{font-size:22px}body.touch .mi-t em{font-size:12.5px}body.touch .mi-t .xh-seal{font-size:16px}
body.touch #xhMapP .xh-x{right:calc(env(safe-area-inset-right,0px) + 10px);top:calc(env(safe-area-inset-top,0px) + 10px)}body.touch .mi-r{right:calc(env(safe-area-inset-right,0px) + 10px)}body.touch :is(.mi-l,.mi-lb){left:calc(env(safe-area-inset-left,0px) + 10px);bottom:calc(env(safe-area-inset-bottom,0px) + 10px)}body.touch .mi-l .c{width:44px;height:44px;line-height:44px}body.touch .mi-l{padding-right:44px}
@media (orientation:portrait) and (max-width:760px){.mi-s{display:none}.mi-r{top:auto;transform:none;bottom:calc(env(safe-area-inset-bottom,0px) + 10px);flex-direction:row-reverse}.mi-r .me{order:-1;margin:0 0 0 4px}body .mi-l,body.touch .mi-l{bottom:calc(env(safe-area-inset-bottom,0px) + 64px)}body.xp-pad .mi-r{top:auto;bottom:60px}}
@media (max-height:520px){.mi-s{display:none}.mi-r{top:auto;bottom:calc(env(safe-area-inset-bottom,0px) + 10px);transform:none;gap:5px}.mi-r .me{margin-top:3px}.mi-l.on{grid-template-columns:repeat(4,auto)}}
@media (min-height:521px) and (min-width:761px){body.xp-pad .mi-r{top:46%}}body.xp-pad .mi-lb{display:none}
@media (prefers-reduced-motion:reduce){.mi-tip{transition:none}}`; D.head.appendChild(css);

V.html = '<canvas class="mi-cv" tabindex="-1" role="img" aria-label="輿圖：滾輪縮放，拖曳移動"></canvas><div class="mi-t"><span class="xh-seal">圖</span><b></b><em></em></div><button type="button" class="xh-x" aria-label="關閉">✕</button>' +
  '<div class="mi-r"><button type="button" data-m="in" aria-label="放大" title="放大">＋</button><div class="mi-s" aria-hidden="true"><i></i></div><button type="button" data-m="out" aria-label="縮小" title="縮小">－</button><button type="button" class="me" data-m="me" aria-label="回到自己" title="回到自己">我</button></div>' +
  '<div class="mi-l"></div><button type="button" class="mi-lb" data-m="leg">圖例</button><div class="mi-tip" role="status"></div>';
const LEG = [['you', '自己'], ['quest', '主線・差事'], ['rumor', '待訪的人・傳聞'], ['place', '去處'], ['array', '傳送陣'], ['dock', '飛舟泊台'], ['home', '家・洞府'], ['boss', '首領'], ['yao', '妖物來犯'], ['safe', '淨地'], ['town', '城鎮'], ['wild', '妖獸野地'], ['scenic', '勝境'], ['bossland', '首領凶地'], ['peer', '同道']];

// ---- 視野 -------------------------------------------------------------------------------------------------------------------
function geo() {
  const P = me(), q = XX.qingming, id = q && q.inPlain(P.x, P.z) ? 'plain' : 'sect', w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight;
  if (V.W !== w || V.H !== h || V.id !== id || !V.f) { V.W = w; V.H = h; V.id = id; V.f = I.fit(id, w, h); V.r = I.ratio(w, h); V.zMax = Math.max(4, 5.2 / V.f.k); box = null; }
  V.k = V.f.k * V.z;
}
const lim = () => { const f = V.f, a = V.W / f.k / 2 * (1 - 1 / V.z), b = V.H / f.k / 2 * (1 - 1 / V.z); V.cx = clamp(V.cx, f.x - a, f.x + a); V.cz = clamp(V.cz, f.z - b, f.z + b); };
V.X = x => V.W / 2 - (x - V.cx) * V.k; V.Y = z => V.H / 2 - (z - V.cz) * V.k;      // CSS 像素，從圖的左上角算
V.wx = px => V.cx - (px - V.W / 2) / V.k; V.wz = py => V.cz - (py - V.H / 2) / V.k;
const moved = () => { lim(); still = false; clearTimeout(stT); stT = setTimeout(() => { still = true; V.draw(); }, 140); if (!raf) raf = requestAnimationFrame(() => { raf = 0; V.draw(); }); };
V.set = (z, x, zz) => { geo(); V.z = clamp(z, 1, V.zMax); if (x != null) { V.cx = x; V.cz = zz; } V.k = V.f.k * V.z; moved(); };
V.zoomAt = (px, py, m) => { const x = V.wx(px), z = V.wz(py); V.z = clamp(V.z * m, 1, V.zMax); V.k = V.f.k * V.z; V.cx = x + (px - V.W / 2) / V.k; V.cz = z + (py - V.H / 2) / V.k; moved(); };
V.pan = (dx, dy) => { V.cx += dx / V.k; V.cz += dy / V.k; moved(); };
V.home = z => { const P = me(); V.set(Math.max(V.z, z || (V.W < 700 ? 2.4 : 1.8)), P.x, P.z); };
V.me0 = me;
V.settle = () => { clearTimeout(stT); still = true; };      // 測試與手把用：當作畫面已經停住

// ---- 要標的東西 ----------------------------------------------------------------------------------------------------------------
// 回 [{ k 種類, x, z, name, s 大小, p 先後, key 蓋不得, ch, lv, note }]
function marks() {
  const W = XX.world || {}, L = [], P = me(), up = V.id === 'sect', inA = q => up ? !(XX.qingming && XX.qingming.inPlain(q.x, q.z)) : XX.qingming.inPlain(q.x, q.z), tl = XX.townLife, mk = tl && tl.markers ? tl.markers() : [];
  for (const m of mk || []) if (inA(m) || m.kind === 'quest') { const k = m.kind === 'quest' ? 'quest' : m.kind === 'yao' ? 'yao' : m.kind === 'place' ? 'place' : 'rumor'; L.push({ k, x: m.x, z: m.z, name: (inA(m) ? '' : up ? '青州・' : '仙山・') + (m.name || '').replace(/^[！？!?]/, ''), out: !inA(m), s: k === 'quest' ? 7.5 : k === 'yao' ? 6.5 : 5.6, p: k === 'quest' ? 0 : k === 'yao' ? 1 : k === 'place' ? 5 : 7, key: k === 'quest' || k === 'yao', note: k === 'quest' ? '主線・差事' : k === 'yao' ? m.note || '妖物來犯' : k === 'place' ? '去處' : '待訪', col: k === 'quest' ? '#6b3f06' : k === 'yao' ? '#8a2015' : k === 'place' ? '#613a0c' : '#1d5747', from: k === 'rumor' ? 1.7 : k === 'place' ? 1.15 : 0 }); }
  const hs = up && XX.home && XX.home.mapSpot ? XX.home.mapSpot() : null; if (hs) L.push({ k: 'home', x: hs.x, z: hs.z, name: hs.name || '家', s: 6.6, p: 2, key: true, note: '自己的家', col: '#7d2517', from: 0 });
  const b = XX.enemySys && XX.enemySys.boss; if (b && b.alive && inA(b)) L.push({ k: 'boss', x: b.x, z: b.z, name: b.name || '', s: 7, p: 1.5, key: true, note: '首領', col: '#6e160d', from: 0 });
  if (up && W.town) for (const s of W.town.sites || []) if (SEAL[s.id] && !(hs && hyp(hs.x - s.x, hs.z - s.z) < 9)) L.push({ k: 'seal', ch: SEAL[s.id], x: s.x, z: s.z, name: s.name, s: 6.6, p: 6, note: (W.town.name || '煙雨鎮'), from: 2.1, show: 1.05 });
  if (up) for (const s of W.sites || []) if (s.name && !/stairs|lanternPath/.test(s.kind)) L.push({ k: '', x: s.x, z: s.z, name: s.name, s: 0, p: 6.5, note: '', from: .95 });
  if (!up && I.demon) for (const n of I.demon.names()) L.push({ k: '', x: n.x, z: n.z, name: n.t, s: 0, p: n.p, note: '', col: '#4a1610', from: n.from });      // 城寨裡的小地名
  if (I.fieldNames) L.push(...I.fieldNames(up));      // 田與藥園
  if (!up && XX.cityShop && XX.cityShop.marks) L.push(...XX.cityShop.marks());      // 青州城的店鋪
  { const V = XX.qzWays, NM = (XX.ch2World && XX.ch2World.NODES) || {}, put = (q, id, k, t) => { if (!q || !inA(q)) return; const on = k !== 'array' || !V || V.lit(id); L.push({ k, x: q.x, z: q.z, name: t, full: (NM[id] ? NM[id].name : '') + '・' + t, s: 5.6, p: 8, note: on ? t : '還沒點亮', from: 2.6, show: 1.2 }); };
    if (up) { if (V) put(V.sect, 'qz_yunmeng', 'array', '傳送陣'); put(XX.ch2World && XX.ch2World.POS_BOAT, 'qz_yunmeng', 'dock', '泊舟台'); } else for (const id in XX.qzTravel || {}) { put(XX.qzTravel[id].array, id, 'array', '傳送陣'); put(XX.qzTravel[id].dock, id, 'dock', '泊舟台'); } }
  try { if (XX.mp && XX.mp.peers) for (const q of XX.mp.peers()) if (inA(q) && (q.x || q.z)) L.push({ k: 'peer', x: q.x, z: q.z, name: q.name || '', s: 5.4, p: 7.5, note: '同道', col: '#28436f', from: 1.1 }); } catch (e) { /* 連線 */ }
  return L;
}
function zones() {
  const L = [], seen = [], up = V.id === 'sect'; for (const z of (XX.world && XX.world.zones) || []) {
    if (/_(gate|dock)$/.test(z.id) || z.id === 'qz_plain' || !z.name) continue; const x = z.r ? z.x : (z.x0 + z.x1) / 2, zz = z.r ? z.z : (z.z0 + z.z1) / 2, q = XX.qingming; if (up === !!(q && q.inPlain(x, zz))) continue;
    if (seen.some(s => s.name === z.name && hyp(s.x - x, s.z - zz) < 260)) continue; seen.push({ name: z.name, x, z: zz });
    L.push({ z, name: z.name, x, zz, r: z.r || Math.min(z.x1 - z.x0, z.z1 - z.z0) / 2, kind: z.kind, lv: !z.safe && z.lv ? lv(z) : '', flag: HEAD.has(z.id) });
  } return L;
}

// ---- 畫 --------------------------------------------------------------------------------------------------------------------
const rects = () => { if (box) return box; const o = cv.getBoundingClientRect(); box = []; for (const e of el.querySelectorAll('.mi-t,.xh-x,.mi-r,.mi-l.on,.mi-lb')) { const r = e.getBoundingClientRect(); if (r.width) box.push([r.left - o.left + r.width / 2, r.top - o.top + r.height / 2, r.width + 8, r.height + 8]); } return box; };
const NP = { x: 0, y: 0 };
function north(d) { const x = NP.x * d, y = NP.y * d, s = 15 * d; g.save(); g.translate(x, y); g.beginPath(); g.arc(0, 0, s * 1.28, 0, 7); g.fillStyle = 'rgba(250,240,214,.86)'; g.fill(); g.lineWidth = 1.2 * d; g.strokeStyle = '#2b2119'; g.stroke(); for (const [u, c] of [[-1, '#a8301f'], [1, '#2b2119']]) { g.beginPath(); g.moveTo(0, u * s); g.lineTo(s * .3, 0); g.lineTo(-s * .3, 0); g.closePath(); g.fillStyle = c; g.fill(); } g.font = '900 ' + 13 * d + 'px ' + KAI; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4 * d; g.lineJoin = 'round'; g.strokeStyle = 'rgba(250,240,214,.95)'; g.strokeText('北', 0, -s * 1.7); g.fillStyle = '#a8301f'; g.fillText('北', 0, -s * 1.7); g.restore(); }
// 出了畫面的主線與自己：貼著邊指方向
function rim(x, y, k, d, w, h, yaw) { const m = 24 * d, cx = w / 2, cy = h / 2, a = Math.atan2(y - cy, x - cx), R = rects(); let t = Math.min((cx - m) / Math.abs(Math.cos(a) || 1e-6), (cy - m) / Math.abs(Math.sin(a) || 1e-6)), px, py; for (let i = 0; i < 60; i++, t -= 6 * d) { px = cx + Math.cos(a) * t; py = cy + Math.sin(a) * t; if (!R.some(b => Math.abs(b[0] * d - px) < b[2] / 2 * d + m && Math.abs(b[1] * d - py) < b[3] / 2 * d + m)) break; } g.save(); g.translate(px + Math.cos(a) * 15 * d, py + Math.sin(a) * 15 * d); g.rotate(a); g.beginPath(); g.moveTo(8 * d, 0); g.lineTo(-3 * d, -7 * d); g.lineTo(-3 * d, 7 * d); g.closePath(); g.fillStyle = '#a8301f'; g.fill(); g.lineWidth = 1.5 * d; g.strokeStyle = '#fff3da'; g.stroke(); g.restore(); I.mark(g, k, px, py, 6.5 * d, d, yaw); return [px, py, 24 * d, 24 * d]; }
V.draw = () => {
  if (!V.on || !cv || !cv.isConnected) return; const n0 = performance.now(); geo(); lim(); const d = V.r, w = Math.round(V.W * d), h = Math.round(V.H * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  g = g || cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); const k = V.k * d, X = x => w / 2 - (x - V.cx) * k, Y = z => h / 2 - (z - V.cz) * k, P = me(), inn = (x, y, m) => x > -m && x < w + m && y > -m && y < h + m;
  I.big(g, { id: V.id, x1: V.cx + w / k / 2, z1: V.cz + h / k / 2, k, w, h, css: [V.W, V.H], still }, V.draw); g.globalAlpha = .8; I.edge(g, w, h); g.globalAlpha = 1;
  for (const f of I.over) { g.save(); try { f(g, { X, Y, d, k, mini: false, id: V.id }); } catch (e) { XX.logErr('mapInk.over', e); } g.restore(); }
  NP.x = V.W - (V.H < 520 ? 92 : 40); NP.y = V.H < 520 ? 46 : 112; const kc = V.k, M = marks(), hard = rects().map(r => r.map(v => v * d)).concat([[NP.x * d, NP.y * d - 6 * d, 44 * d, 58 * d]]), soft = [], LS = [], shown = [];
  // 記號：重要的先站，小的擠在一起時先不畫（放大就出來）；真的位置，一步不挪
  M.sort((a, b) => a.p - b.p || a.x - b.x || a.z - b.z); const px = X(P.x), py = Y(P.z), pin = inn(px, py, 0); if (pin) hard.push([px, py, 30 * d, 30 * d]);
  for (const m of M) {
    const x = X(m.x), y = Y(m.z); if (m.out || !inn(x, y, 0)) { if (m.k === 'quest') { const q = rim(x, y, 'quest', d, w, h); hard.push(q); LS.push({ t: m.name, x: q[0], y: q[1], p: 0, st: 'mid', col: m.col, must: true, gap: 15 }); } continue; }
    const s = m.s * (V.W < 700 && !m.key ? .9 : 1) * d; m.px = x / d; m.py = y / d;
    if (m.k && !m.key) { if (kc < (m.show || 0)) continue; if (shown.some(q => q.k && Math.abs(q.px * d - x) < (q.s + m.s) * d * .82 && Math.abs(q.py * d - y) < (q.s + m.s) * d * .82) || pin && hyp(px - x, py - y) < 13 * d) continue; }
    shown.push(m); if (m.key) hard.push([x, y, s * 2.4, s * 2.7]); else if (m.k) soft.push([x, y, s * 2.1, s * 2.1]);
    if (m.name && (m.key || kc >= m.from)) LS.push({ t: m.name, x, y, p: m.p, st: m.k === 'quest' || m.k === 'yao' ? 'mid' : 'sm', col: m.col || '#3b2d20', must: m.k === 'quest' || m.k === 'yao', gap: m.s ? m.s * 1.35 + 1 : 3, up: m.k === 'quest' });
  }
  const Z = zones(); for (const z of Z) { const x = X(z.x), y = Y(z.zz); if (!inn(x, y, 40 * d)) continue; const c = (I.KIND[z.kind] || I.KIND.wild)[1], p = z.flag ? 3 : 4 - Math.min(.9, z.r / 100); LS.push({ t: z.name, x, y, p, st: z.flag ? 'flag' : 'big', col: c, lv: z.lv, kind: z.kind, r: z.r * k }); }
  if (V.W > 1500 && V.H > 800) for (const L of LS) L.big = 1.16; const sc = I.layers[V.id].S, roofs = sc ? sc.a.build.filter(b => b.x != null && (b.big || b.base || b.k !== 'house')).map(b => { const q = (b.w || b.s) * (V.id === 'plain' ? 1.45 : 1) * k, t = (b.h || b.s * (b.k === 'pagoda' ? 1.7 : .8)) * 1.3 * k; return [X(b.x), Y(b.z) - t * .42, q, t]; }) : null, T = I.place(g, LS, hard, soft, w, h, d, roofs);
  for (let i = shown.length - 1; i >= 0; i--) { const m = shown[i]; if (m.k && !m.key) I.mark(g, m.k, m.px * d, m.py * d, m.s * (V.W < 700 ? .9 : 1) * d, d, m.ch); } I.write(g, T, d);
  for (let i = shown.length - 1; i >= 0; i--) { const m = shown[i]; if (m.key) I.mark(g, m.k, m.px * d, m.py * d, m.s * d, d); }
  north(d); if (pin) I.mark(g, 'you', px, py, 8.6 * d, d, P.yaw); else rim(px, py, 'you', d, w, h, P.yaw);
  V.shown = shown; V.labels = T.map(t => ({ t: t.L.t, x: t.x / d, y: t.y / d, w: t.w / d, h: t.h / d, ax: t.L.x / d, ay: t.L.y / d, flag: !!t.s.flag, must: !!t.L.must })); V.zones = Z; V.me = { px: px / d, py: py / d, on: pin };
  if (knob) knob.style.top = (6 + (1 - Math.log(V.z) / Math.log(V.zMax)) * ((knob.parentNode.clientHeight || 120) - 12)).toFixed(1) + 'px'; if (sel) showTip(sel);
  const ms = performance.now() - n0; V.stats.draws++; V.stats.ms += ms; V.stats.max = Math.max(V.stats.max, ms);
};

// ---- 指到什麼 ---------------------------------------------------------------------------------------------------------------
// px、py：CSS 像素；回 { name, kind, lv, x, z, note, m } 或 null
V.at = (px, py, rad) => {
  let b = null, bd = rad || 15; for (const m of V.shown || []) { const e = Math.max(0, hyp(m.px - px, m.py - py) - m.s * .5); if (e < bd - (m.key ? 0 : .01)) { bd = e; b = m; } } if (b) return { name: b.full || b.name || b.note, note: b.note, x: b.x, z: b.z, kind: b.k || 'site', m: b };
  const lb = (V.labels || []).find(l => Math.abs(l.x - px) < l.w / 2 && Math.abs(l.y - py) < l.h / 2), byName = lb && ((V.zones || []).find(z => z.name === lb.t) || (V.zones || []).find(z => z.lv === lb.t && hyp(V.X(z.x) - lb.ax, V.Y(z.zz) - lb.ay) < 2)), mk = lb && (V.shown || []).find(m => m.name === lb.t); if (mk) return { name: mk.full || mk.name, note: mk.note, x: mk.x, z: mk.z, kind: mk.k || 'site', m: mk };
  const wx = V.wx(px), wz = V.wz(py); let z = byName && byName.z; if (!z && XX.zoneAt) { z = XX.zoneAt(wx, wz); if (z && z.id === 'qz_plain') z = null; } if (!z) return null;
  return { name: z.name.replace(/・傳送陣$/, ''), note: I.KNAME[z.kind] || '', lv: !z.safe && z.lv ? lv(z) : '', x: byName ? byName.x : wx, z: byName ? byName.zz : wz, kind: 'zone', zone: z };
};
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function showTip(q) { if (!tip) return; if (!q) { sel = null; tip.classList.remove('on'); return; } const P = me(), m = hyp(q.x - P.x, q.z - P.z) / 3.3, x = V.X(q.x), y = V.Y(q.z), t = '<b>' + esc(q.name) + '</b>' + [q.note && q.note !== q.name ? q.note : '', q.lv, m > 3 ? '約 ' + Math.round(m) + ' 丈' : '就在這裡'].filter(s => s).map(esc).join('　'); if (tip._t !== t) tip.innerHTML = tip._t = t; tip.classList.toggle('on', x > 0 && x < V.W && y > 0 && y < V.H); const w = tip.offsetWidth, h = tip.offsetHeight; tip.style.transform = 'translate(' + clamp(x - w / 2, 6, V.W - w - 6).toFixed(0) + 'px,' + (y - h - 16 > 4 ? y - h - 16 : y + 18).toFixed(0) + 'px)'; }
V.tip = q => { sel = q || null; showTip(sel); };
function pick(px, py, rad) { const q = V.at(px, py, rad); if (q) for (const f of I.picks) try { if (f(q)) return; } catch (e) { XX.logErr('mapInk.pick', e); } const same = sel && q && sel.name === q.name && sel.kind === q.kind; if (q) q.keep = true; V.tip(same && sel.keep ? null : q); }

// ---- 手：滑鼠、觸控、鍵盤 ----------------------------------------------------------------------------------------------------------
const PT = new Map(); let far = 0, t0 = 0, two = false;
const loc = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function wire() {
  cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button > 1) return; e.stopPropagation(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 假指標 */ } if (!PT.size) { far = 0; t0 = performance.now(); two = false; } PT.set(e.pointerId, loc(e)); if (PT.size > 1) two = true; cv.classList.add('dn'); });
  cv.addEventListener('pointermove', e => {
    const p = PT.get(e.pointerId), n = loc(e); if (!p) { if (e.pointerType === 'mouse') { const q = V.at(n[0], n[1], 12), h = q && q.m ? q : null; cv.classList.toggle('pt', !!h); if (h) { if (!sel || sel.m !== h.m) V.tip(h); } else if (sel && sel.m && !sel.keep) V.tip(null); } return; }
    e.stopPropagation(); const dx = n[0] - p[0], dy = n[1] - p[1]; if (PT.size === 1) { far += Math.abs(dx) + Math.abs(dy); if (far > 5 || two) V.pan(dx, dy); }
    else { const o = [...PT].find(q => q[0] !== e.pointerId)[1], a = hyp(p[0] - o[0], p[1] - o[1]), b = hyp(n[0] - o[0], n[1] - o[1]); V.pan(dx / 2, dy / 2); if (a > 8 && b > 8) V.zoomAt((n[0] + o[0]) / 2, (n[1] + o[1]) / 2, b / a); }
    PT.set(e.pointerId, n);
  });
  const up = e => { if (!PT.has(e.pointerId)) return; e.stopPropagation(); const n = loc(e), tap = e.type === 'pointerup' && PT.size === 1 && !two && far <= 5 && performance.now() - t0 < 600; PT.delete(e.pointerId); if (!PT.size) cv.classList.remove('dn'); if (tap) pick(n[0], n[1], e.pointerType === 'touch' ? 24 : 15); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('dblclick', e => { e.preventDefault(); V.zoomAt(...loc(e), 1.8); });
  el.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); V.zoomAt(...loc(e), Math.exp(-clamp(e.deltaY * (e.deltaMode === 1 ? 30 : e.deltaMode === 2 ? 300 : 1), -240, 240) * .0016)); }, { passive: false });
  for (const n of ['touchstart', 'touchmove', 'touchend', 'contextmenu']) cv.addEventListener(n, e => { if (e.cancelable) e.preventDefault(); e.stopPropagation(); }, { passive: false });
  el.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-m]'); if (!b) return; const a = b.dataset.m; if (a === 'in') V.zoomAt(V.W / 2, V.H / 2, 1.5); else if (a === 'out') V.zoomAt(V.W / 2, V.H / 2, 1 / 1.5); else if (a === 'me') V.home(); else { V.leg(a === 'leg'); try { sessionStorage.setItem('mi-leg', a === 'leg' ? 1 : 0); } catch (x) { /* 私密視窗 */ } } });
  const sl = $('.mi-s', el), at = e => { const r = sl.getBoundingClientRect(), t = clamp(1 - (e.clientY - r.top - 6) / (r.height - 12), 0, 1); V.zoomAt(V.W / 2, V.H / 2, Math.pow(V.zMax, t) / V.z); }; sl.addEventListener('pointerdown', e => { e.stopPropagation(); try { sl.setPointerCapture(e.pointerId); } catch (x) { /* */ } sl._d = 1; at(e); }); sl.addEventListener('pointermove', e => { if (sl._d) at(e); }); for (const n of ['pointerup', 'pointercancel']) sl.addEventListener(n, () => { sl._d = 0; });
  addEventListener('keydown', e => { if (!V.on || e.ctrlKey || e.metaKey || e.altKey) return; const s = 70, q = { ArrowLeft: [s, 0], ArrowRight: [-s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.code]; if (q) V.pan(q[0], q[1]); else if (e.code === 'Equal' || e.code === 'NumpadAdd') V.zoomAt(V.W / 2, V.H / 2, 1.3); else if (e.code === 'Minus' || e.code === 'NumpadSubtract') V.zoomAt(V.W / 2, V.H / 2, 1 / 1.3); else if (e.code === 'Home') V.home(); else return; e.preventDefault(); e.stopPropagation(); }, true);
  addEventListener('resize', () => { if (V.on) { box = null; moved(); } });
}
V.leg = on => { if (on && !leg.childNodes.length) { const d = Math.min(2, window.devicePixelRatio || 1); for (const [k, t] of LEG) { const s = D.createElement('span'), c = D.createElement('canvas'); c.width = c.height = 24 * d; I.mark(c.getContext('2d'), k, 12 * d, 12 * d, (k === 'you' || k === 'quest' ? 5.6 : k === 'yao' ? 6 : 6.4) * d, d); s.append(c, t); leg.appendChild(s); } const p = D.createElement('p'); p.textContent = TOUCH ? '雙指縮放・拖曳移動・點記號看說明' : '滾輪縮放・拖曳移動・點一下看地名與境界'; const x = D.createElement('button'); x.type = 'button'; x.className = 'c'; x.dataset.m = 'leg0'; x.textContent = '✕'; x.setAttribute('aria-label', '收起圖例'); leg.append(p, x); } leg.classList.toggle('on', !!on); box = null; if (V.on) V.draw(); };
V.init = (panel, o) => { el = panel; cv = $('.mi-cv', el); tip = $('.mi-tip', el); leg = $('.mi-l', el); knob = $('.mi-s i', el); lv = o && o.lv || lv; wire(); };
V.open = () => {
  if (!el) return; V.on = true; V.f = null; V.W = 0; sel = null; showTip(null); PT.clear(); cv.classList.remove('dn'); const P = me(); geo(); V.z = 1; if (V.W < 700 || V.H < 520) V.z = V.H > V.W ? 1.7 : 1.35; V.cx = P.x; V.cz = P.z; V.k = V.f.k * V.z; lim(); V.settle();
  $('.mi-t b', el).textContent = V.id === 'plain' ? '青州' : '雲夢仙山'; sub = XX.zoneAt ? XX.zoneAt(P.x, P.z) : null; $('.mi-t em', el).textContent = sub && sub.name !== (V.id === 'plain' ? '青州' : '') ? '身在' + sub.name.replace(/・傳送陣$/, '') : '';
  let q = null; try { q = sessionStorage.getItem('mi-leg'); } catch (e) { /* */ } V.leg(q != null ? q === '1' : innerWidth > 1100 && innerHeight > 620 && !TOUCH); setTimeout(() => { box = null; V.draw(); }, 0); clearInterval(peerT); peerT = setInterval(() => { if (XX.mp && XX.mp.peers && XX.mp.peers().length) V.draw(); }, 1000);
};
V.close = () => { V.on = false; clearInterval(peerT); clearTimeout(stT); PT.clear(); showTip(null); I.shut(); if (cv) { cv.width = cv.height = 1; } };      // 畫布也放掉，手機的記憶體要省
