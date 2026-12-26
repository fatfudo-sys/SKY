// 99-rv-canal-1-rules.js — 五行靈渠（一）：規則與路線。靈泉四級以後，從泉眼挖渠到田，一塊接一塊；水照「木 → 火 → 土 → 金 → 水」走，
//   每接對一段，渠水流得到的田生長 +6%，最多 +24%。接錯的那一段不算，也不扣；挖渠、填渠都不用錢。
//   玩家只決定「先到哪塊、再到哪塊」，中間怎麼走由這裡找：走半格的格網，不穿房子、不壓家具，少走石階；遇到臺邊就跌下去。搬了東西會自己改道。
//   XX.home.canal：data()、stops()、links() → [{ a, b, ok }]、n() 接對幾段、pct()、has(uid)、set([uid…])、route([uid…]) → { cells, legs, cut }、auto(幾塊)、open() 可不可以挖
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, F = XX && XX.farm; if (!H || !F || !H.data || !H.cropMul) return;
const CN = H.canal = { STEP: .06, MAX: 4, NEXT: { wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' } }, NEED = 4;
const data = CN.data = () => { const d = H.data('canal'); if (!Array.isArray(d.s)) d.s = []; if (!(d.cut >= 0)) d.cut = 99; return d; };
CN.can = () => H.level('well') >= NEED; CN.need = NEED;
const plot = uid => F.plots.find(p => p.home && p.uid === uid) || null;
CN.plot = plot; CN.stops = s => (s || data().s).map(plot).filter(Boolean);
// 調和靈土跟誰都接得上
CN.fits = (a, b) => a === 'balanced' || b === 'balanced' || CN.NEXT[a] === b;
CN.links = function (s) { const L = CN.stops(s), R = []; for (let i = 1; i < L.length; i++) R.push({ a: L[i - 1], b: L[i], ok: CN.fits(L[i - 1].el, L[i].el) }); return R; };
const live = () => { const d = data(); return d.s.slice(0, d.cut); };
let ck = '', SET = new Set(), NN = 0;
const calc = () => { const d = data(), on = CN.can(); let k = on + '|' + d.cut + '|'; for (const u of d.s) { const p = plot(u); k += u + (p ? p.el[0] + p.el[1] : '-'); } if (k === ck) return; ck = k; const s = on ? live() : []; SET = new Set(CN.stops(s).map(p => p.uid)); NN = CN.links(s).filter(q => q.ok).length; };
CN.n = () => { calc(); return NN; }; CN.pct = () => Math.min(CN.MAX, CN.n()) * CN.STEP; CN.has = uid => { calc(); return SET.has(uid); };
CN.mul = p => { calc(); return p && SET.has(p.uid) ? 1 + CN.pct() : 1; };
{ const f = H.cropMul; H.cropMul = p => f(p) * CN.mul(p); }
H.canalN = () => Math.max(2, Math.min(CN.MAX, CN.n()));      // 歸墟潮蛟的「引靈渠」：還沒挖渠時算兩段，不因為挖了渠變少

// ---- 找路：半格的格網，四個方向 ---------------------------------------------------------------------------------------------------------------------------
const DX = [1, -1, 0, 0], DZ = [0, 0, 1, -1], SOFT = /^(jrail|mute|rail|bank)/;
let NV = -1, NN_ = null;
function net() {      // 每格：能不能挖、挖起來多麻煩；格與格之間有沒有牆
  const G = IN.grid; if (NN_ && NV === G.ver && NN_.room === IN.room) return NN_; const nx = G.nx, nz = G.nz, c = new Float32Array(nx * nz), e = new Uint8Array(nx * nz), y = new Float32Array(nx * nz), R = IN.room, at = (i, j) => j * nx + i;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = i / 2 + .25, z = j / 2 + .25, k = at(i, j); y[k] = IN.heightAt(x, z); let v = 1; if (i < 1 || j < 1 || i > nx - 2 || j > nz - 2 || G.edge[k] & 4) v = 0; for (const h of R.houses) if (v && x > h.x - .1 && x < h.x + h.w + .1 && z > h.z - .1 && z < h.z + h.d + .1) v = 0; const o = v && G.occ[1][k] ? IN.byId(G.occ[1][k]) : null; if (o && !(o.kind.walk && !/^(field|f_)/.test(o.k))) v = 0; if (v) { const m = IN.floorMat(x, z); if (m && m !== 'grass' && m !== 'dirt') v = 1.5; for (const f of IN.floors()) if (f.ramp && x > f.x && x < f.x + f.w && z > f.z && z < f.z + f.d) v = 5; if (IN.room.doors.some(d => Math.hypot(d.x - x, d.z - z) < 1.6)) v = 9; } c[k] = v; }
  for (const w of IN.walls()) { if (SOFT.test(w.style)) continue; const m = Math.round(w.L * 2); for (let q = 0; q < m; q++) { const t = q / 2 + .25; if (w.open.some(o => o.kind === 'door' && t > o.a && t < o.b)) continue; const x = w.x0 + w.ux * t, z = w.z0 + w.uz * t; if (Math.abs(w.ux) > .5) { const j = Math.round(z * 2) - 1, i = Math.floor(x * 2); if (i >= 0 && j >= 0 && i < nx && j < nz) e[at(i, j)] |= 2; } else { const i = Math.round(x * 2) - 1, j = Math.floor(z * 2); if (i >= 0 && j >= 0 && i < nx && j < nz) e[at(i, j)] |= 1; } } }
  NV = G.ver; return NN_ = { nx, nz, c, e, y, at, room: IN.room };
}
const spring = CN.spring = () => H.find('well_farm').find(o => !o.held && !o.gone) || null;
// 貼著一個東西四邊的格子
function rim(N, o) { const i0 = Math.round((o.x - o.w / 2) * 2), j0 = Math.round((o.z - o.d / 2) * 2), n = Math.round(o.w * 2), m = Math.round(o.d * 2), R = [], add = (i, j) => { if (i >= 0 && j >= 0 && i < N.nx && j < N.nz && N.c[N.at(i, j)] > 0) R.push(N.at(i, j)); }; for (let i = i0; i < i0 + n; i++) { add(i, j0 - 1); add(i, j0 + m); } for (let j = j0; j < j0 + m; j++) { add(i0 - 1, j); add(i0 + n, j); } return R; }
// 從已經有水的地方到 goals；own：這條渠已經挖過的格子（走回頭幾乎不費力）
let BF = null; function find(N, from, goals, own, last) {
  const S = N.nx * N.nz * 4; if (!BF || BF.S !== S) BF = { S, g: new Float32Array(S), p: new Int32Array(S) }; const g = BF.g.fill(1e9), pr = BF.p.fill(-2), Q = [], push = (f, s) => { let k = Q.length; Q.push([f, s]); while (k) { const p = k - 1 >> 1; if (Q[p][0] <= Q[k][0]) break; [Q[p], Q[k]] = [Q[k], Q[p]]; k = p; } }, pop = () => { const t = Q[0], l = Q.pop(); if (Q.length) { Q[0] = l; let k = 0; for (;;) { let a = k * 2 + 1; if (a >= Q.length) break; if (a + 1 < Q.length && Q[a + 1][0] < Q[a][0]) a++; if (Q[k][0] <= Q[a][0]) break; [Q[a], Q[k]] = [Q[k], Q[a]]; k = a; } } return t; }, D = new Set(goals);
  for (const s of from) for (let d = 0; d < 4; d++) { const c = last && s !== last ? .25 : 0; if (c < g[s * 4 + d]) { g[s * 4 + d] = c; pr[s * 4 + d] = -1; push(c, s * 4 + d); } }
  while (Q.length) { const [f, s] = pop(); if (f > g[s] + 1e-4) continue; const c = s >> 2, d0 = s & 3; if (D.has(c)) { const P = []; let q = s; while (q >= 0) { const e = q >> 2; if (P[P.length - 1] !== e) P.push(e); q = pr[q]; } return P.reverse(); } const i = c % N.nx, j = c / N.nx | 0;
    for (let d = 0; d < 4; d++) { const a = i + DX[d], b = j + DZ[d]; if (a < 0 || b < 0 || a >= N.nx || b >= N.nz) continue; const t = N.at(a, b); if (!N.c[t]) continue; if (d < 2 ? N.e[d ? t : c] & 1 : N.e[d === 3 ? t : c] & 2) continue; const h = N.y[t] - N.y[c]; if (Math.abs(h) > 1.4) continue; const w = (own.has(t) ? .3 : N.c[t]) + (d !== d0 && pr[s] !== -1 ? .55 : 0) + (h < -.3 ? 2 : h > .3 ? 12 : h > .02 ? 1 : 0), k = t * 4 + d; if (f + w < g[k] - 1e-5) { g[k] = f + w; pr[k] = s; push(f + w, k); } } }
  return null;
}
// 整條渠：cells 每格 { i, j, x, z, y, leg, s 從泉眼算起第幾格, m 接通的方向位元 }、legs 每段的格子、cut 流得到前幾塊
CN.route = function (uids) {
  const N = net(), sp = spring(), L = CN.stops(uids), R = { cells: [], legs: [], cut: 0, L, sp }, by = new Map(), own = new Set(); if (!sp || !L.length) return R; let from = rim(N, sp), last = 0, dist = 0; const obj = p => H.byUid(p.uid);
  const put = (c, leg) => { let q = by.get(c); if (!q) { const i = c % N.nx, j = c / N.nx | 0; q = { c, i, j, x: i / 2 + .25, z: j / 2 + .25, y: N.y[c], leg, s: dist++, m: 0, nx: -1 }; by.set(c, q); R.cells.push(q); own.add(c); } return q; };
  for (let k = 0; k < L.length; k++) {
    const o = obj(L[k]); if (!o) break; const T = rim(N, o); if (!T.length || !from.length) break; const P = find(N, from, T, own, last); if (!P) break; const leg = { p: L[k], o, P: [] };
    P.forEach((c, i) => { const q = put(c, k); leg.P.push(q); if (i) { const a = leg.P[i - 1], d = q.i > a.i ? 0 : q.i < a.i ? 1 : q.j > a.j ? 2 : 3; a.m |= 1 << d; q.m |= 1 << (d ^ 1); if (a.nx < 0) a.nx = d; if (q.pv == null) q.pv = d ^ 1; } }); leg.end = leg.P[leg.P.length - 1]; R.legs.push(leg); R.cut = k + 1; last = leg.end.c; from = own.size > 1 ? [...own] : [last];
  } return R;
};
// 照五行自動排：近的先接，接得上的優先；接滿四段以後，剩下的田順路也接過去（接錯不扣，流到的田一樣長得快）
CN.auto = function (max) {
  const sp = spring(), O = p => H.byUid(p.uid), A = F.plots.filter(p => p.home && O(p)), y = o => IN.heightAt(o.x, o.z), D = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z) + Math.abs(y(a) - y(b)) * 6; if (!sp || !A.length) return []; let best = [], bs = 1e9;
  for (const s of A.slice().sort((a, b) => D(sp, O(a)) - D(sp, O(b))).slice(0, 8)) { const L = [s], U = new Set([s.uid]); let c = D(sp, O(s)), n = 0; while (L.length < (max || 99)) { const e = L[L.length - 1], oe = O(e); let q = null, b = 1e9; for (const p of A) { if (U.has(p.uid)) continue; const v = D(oe, O(p)) + (CN.fits(e.el, p.el) ? 0 : n < CN.MAX ? 60 : 3.5); if (v < b) { b = v; q = p; } } if (!q) break; c += D(oe, O(q)); if (CN.fits(e.el, q.el)) n++; L.push(q); U.add(q.uid); } const v = c - Math.min(CN.MAX, n) * 60 - n * 1.5; if (v < bs) { bs = v; best = L; } }
  let u = best.map(p => p.uid); for (let g = 0; g < 30; g++) { const R = CN.route(u); if (R.cut >= u.length) break; u.splice(R.cut, 1); } return u;      // 到不了的跳過
};
const EL = p => F.elLabel(p.el);
CN.set = function (s, quiet) { const d = data(), k0 = d.s.join(); settle(); d.s = s.slice(); d.cut = 99; const R = H.isHome() ? CN.route(d.s) : null; if (R) d.cut = R.cut; ck = ''; F.saveState(); H.save(true); F.changed(); XX.emit('canalChange', { quiet: !!quiet, first: !k0, R }); return R; };
// 換算法以前先把每塊田結到現在，免得把加成倒算回去
function settle() { const t = F.now(); for (const p of F.plots) { if (!p.home) continue; const st = F.cropOf(p); if (st) F.advance(p, st, t); } }
CN.settle = settle;
// 屋裡東西搬動以後：重找一次路，流不到的先不算（田還留著，挪開就又通了）
CN.check = function () { if (!H.isHome()) return null; const d = data(); if (!d.s.length) return null; const R = CN.route(d.s); if (R.cut !== d.cut) { settle(); d.cut = R.cut; ck = ''; H.save(); F.changed(); } return R; };
CN.word = function () { const n = CN.n(), s = CN.stops(live()); return s.length ? s.map(EL).join('→') + '　接對 ' + n + ' 段，生長 +' + Math.round(CN.pct() * 100) + '%' : ''; };
XX.on('saveModeChanged', () => { ck = ''; NN_ = null; });
})();
