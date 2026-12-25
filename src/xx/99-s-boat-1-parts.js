// 99-s-boat-1-parts.js — 飛舟（一）：網格寫入器與零件。船殼曲面、纜繩、帆、燈、船首雕刻、武裝、陣盤、裝潢都在這裡，船型在 99-s-boat-2-hulls.js。
//   座標：船頭 +z、左舷 +x、甲板中心為原點（公尺）。寫入器沿用 99-qz-bkit.js 的 Bld，另加一組頂點資料：骨、搖動、換色槽、組裝先後。
//   說明：docs/modules/boat.md
(() => {
'use strict';
const XX = window.XX, K = XX && XX.qzKit; if (!K || !K.parts) return;
const PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const BK = XX.boatKit = {}, P = K.parts;

// ---- 材質。前半與青州建築同號（屋頂、格窗、欄杆可以直接借用），後面是船專用 --------------------------------------------------
const M = BK.M = { WOOD: 0, PLANK: 1, LACQ: 2, ROOF: 3, PAN: 4, RIB: 5, CARVE: 6, ASHLAR: 8, FLAG: 9, HULL: 10, THATCH: 11, PAPER: 12, CLOTH: 13, IRON: 14, BAMBOO: 15, CRYS: 16, GLOW: 17, DARK: 18, MATTING: 19, TEXT: 20, CERAMIC: 21, RUNE: 22, JADE: 23, LATT: 24, BRONZE: 25, STONE: 26, GOLD: 27, SILK: 28, FLAGC: 29, LEAF: 30, SAIL: 31 };
BK.LY = 'WOOD_BEAM,WOOD_PLANK,LACQUER,TILE_CLAY,TILE_CLAY,TILE_CLAY,WOOD_BEAM,BRICK_GREY,ASHLAR,FLAGSTONE,WOOD_PLANK,THATCH,PAPER,CLOTH,IRON,BAMBOO,MARBLE,PAPER,WOOD_BEAM,WOOD_PLANK,WOOD_PLANK,MARBLE,METAL_BRONZE,MARBLE,WOOD_BEAM,METAL_BRONZE,ASHLAR,METAL_GOLD,SILK,CLOTH,SILK,CLOTH'.split(',');
const S = BK.S = { NONE: 0, HULL: 1, SAIL: 2, TRIM: 3, LAMP: 4, EL: 5, CORE: 6 };            // 換色槽
const KD = BK.KD = { RIGID: 0, BILLOW: 1, FLUTTER: 2, HANG: 3, SWAY: 4, EL: 8 };               // 會動的方式；8–12 只在該五行時出現（木火土金水）
const BN = BK.BN = { HULL: 0, SAIL1: 1, SAIL2: 2, SAIL3: 3, RUDDER: 4, WINGL: 5, WINGR: 6, DISCL: 7, DISCR: 8, CORE: 9, RING1: 10, RING2: 11, RING3: 12, FLOAT: 13 };

const segs = r => r < .024 ? 3 : r < .035 ? 4 : r < .06 ? 5 : r < .11 ? 6 : r < .2 ? 8 : r < .34 ? 10 : r < .6 ? 14 : 40;
class B extends K.Bld {
  constructor(cap) { super(cap || 8192); this.e = new Uint8Array(this.cap * 4); this.clr(); }
  clr() { this.rg = null; this.bn = 0; this.sl = 0; this.kd = 0; this.hy = 0; this.od = 0; this.oj = 0; this.auto = null; this.cl = 0; }
  get fk() { return this.lod ? .45 : 1; }                         // 中、遠景的圓只留輪廓
  need(v, i) { super.need(v, i); if (this.e && this.e.length < this.cap * 4) { const a = new Uint8Array(this.cap * 4); a.set(this.e); this.e = a; } }
  mat(id, c, k) { super.mat(id, c, k); this.sl = this.auto && this.auto[id] || 0; this.oj = (this.oj * 5 + 3) & 15; return this; }
  s(n) { this.sl = n; return this; }                            // 換色槽
  bone(n) { this.bn = n; return this; }
  kind(k, y) { this.kd = k; if (y !== undefined) this.hy = y; return this; }   // HANG：y = 掛點高（世界座標）
  // 越小的東西段數越少：遠看一樣，三角形少一半
  lathe(cx, y0, cz, pr, seg, ao, sq) { let R = 0; for (const q of pr) R = Math.max(R, q[0]); return super.lathe(cx, y0, cz, pr, Math.min(seg, segs(R * this.fk)), ao, sq); }
  pole(A, C, r0, r1, seg, cap) { return super.pole(A, C, r0, r1, Math.min(seg, segs(Math.max(r0, r1) * this.fk)), cap); }
  box(x, y, z, w, h, d, o) { if (o && o.ch && Math.min(w, h, d) < .11) o = Object.assign({}, o, { ch: 0 }); return super.box(x, y, z, w, h, d, o); }
  el(k, f) { const a = this.ni; this.kd = 0; f(); (this.rg = this.rg || []).push([k, a, this.ni]); }   // 只有某一五行才畫的一段
  ord(v) { this.od = clamp(v, 0, 1) * 224; return this; }        // 升階時組裝的先後 0..1
  V(x, y, z, nx, ny, nz, tx, ty, tz, u, v, a) {
    const n = super.V(x, y, z, nx, ny, nz, tx, ty, tz, u, v, a), q = n * 4, e = this.e;
    e[q] = this.bn; e[q + 1] = this.kd === KD.HANG ? clamp((this.hy - this.f[n * 7 + 1]) * 80, 0, 255) : 0; e[q + 2] = this.sl | this.kd << 3; e[q + 3] = this.od + this.oj; return n;
  }
}
BK.B = B;
const rng = BK.rng = P.rng;
// 欄杆：近處用真的細條，其餘用鏤空格子（aux 3 = 沒有糊紙）
BK.rail = (b, lod, L, h) => { const i0 = b.nv; b.auto = { [M.LACQ]: S.TRIM }; P.rail(b, lod, L, 0, h, [1, 1, 1], { m: M.LACQ }); b.auto = null; for (let i = i0; i < b.nv; i++) if ((b.u8[i * K.STR + 23] & 31) === M.LATT) b.u8[i * K.STR + 27] = 3; };

// ---- 曲線工具 ---------------------------------------------------------------------------------------------------------------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nor = a => { const l = hyp(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
// 平滑通過各點（Catmull-Rom）
const curve = (pts, n) => { const o = [], m = pts.length - 1; for (let i = 0; i <= n; i++) { const f = i / n * m, k = Math.min(Math.floor(f), m - 1), t = f - k, a = pts[Math.max(k - 1, 0)], b = pts[k], c = pts[k + 1], d = pts[Math.min(k + 2, m)]; o.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } return o; };
// 每一點的截面座標軸；up 供參考。side = up × 前進
function frames(pts, up) { const n = pts.length, F = []; let u0 = up || [0, 1, 0]; for (let i = 0; i < n; i++) { const t = nor(sub(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)])); let s = crs(u0, t); if (hyp(...s) < .08) s = F.length ? F[F.length - 1][1] : crs([0, 0, 1], t); s = nor(s); const u = crs(t, s); F.push([t, s, u]); if (!up) u0 = u; } return F; }
// 圓管：r 可為函式 t → 半徑（或 [橫, 縱]）
function tube(b, pts, r, seg, o) {
  o = o || {}; { let R = 0; for (const t of [0, .33, .66, 1]) { const q = typeof r === 'function' ? r(t) : r; R = Math.max(R, q.length ? Math.max(q[0], q[1]) : q); } seg = Math.min(seg, segs(R * b.fk)); } const n = pts.length, F = frames(pts, o.up), i0 = b.nv; let v = 0; b.need((seg + 1) * n + 2, seg * n * 6);
  for (let i = 0; i < n; i++) { const p = pts[i], [t, s, u] = F[i], q = typeof r === 'function' ? r(i / (n - 1)) : r, rx = q.length ? q[0] : q, ry = q.length ? q[1] : q; if (i) v += hyp(...sub(p, pts[i - 1]));
    const dr = typeof r === 'function' ? (x => x.length ? x[0] : x)(r(Math.min(1, (i + .5) / (n - 1)))) - (x => x.length ? x[0] : x)(r(Math.max(0, (i - .5) / (n - 1)))) : 0, sl = dr / (hyp(...sub(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)])) * .5 + 1e-4);
    for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, c = cos(a), z = sin(a), N = nor([s[0] * c * ry + u[0] * z * rx - t[0] * sl * rx, s[1] * c * ry + u[1] * z * rx - t[1] * sl * rx, s[2] * c * ry + u[2] * z * rx - t[2] * sl * rx].map(x => x + 0)); const T = [s[0] * z - u[0] * c, s[1] * z - u[1] * c, s[2] * z - u[2] * c]; b.V(p[0] + s[0] * c * rx + u[0] * z * ry, p[1] + s[1] * c * rx + u[1] * z * ry, p[2] + s[2] * c * rx + u[2] * z * ry, N[0], N[1], N[2], T[0], T[1], T[2], -a * Math.max(rx, ry), v, o.ao); } }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i0 + i * (seg + 1) + j; b.Q(a, a + 1, a + seg + 2, a + seg + 1); }
  if (!o.open) for (const e of [0, n - 1]) { const k = e ? 1 : -1, t = F[e][0], c = b.V(pts[e][0], pts[e][1], pts[e][2], t[0] * k, t[1] * k, t[2] * k, F[e][1][0], F[e][1][1], F[e][1][2], 0, 0, o.ao), q = i0 + e * (seg + 1); for (let j = 0; j < seg; j++) e ? b.T(c, q + j, q + j + 1) : b.T(c, q + j + 1, q + j); }
}
// 方料沿曲線：截面 w（橫）× h（縱），底在線上（o.mid 置中）。稜角分明，接頭斜接。o.taper(t)、o.up
function rib(b, pts, w, h, o) {
  o = o || {}; const n = pts.length, F = frames(pts, o.up || [0, 1, 0]), c = b.lod === 0 && !o.sharp && Math.min(w, h) > .09 ? Math.min(.018, w * .2, h * .2) : 0, y0 = o.mid ? -h / 2 : 0, W = w / 2;
  const sec = c ? [[-W + c, y0], [W - c, y0], [W, y0 + c], [W, y0 + h - c], [W - c, y0 + h], [-W + c, y0 + h], [-W, y0 + h - c], [-W, y0 + c]] : [[-W, y0], [W, y0], [W, y0 + h], [-W, y0 + h]], m = sec.length; let L = 0; const V = [0]; for (let i = 1; i < n; i++) V.push(L += hyp(...sub(pts[i], pts[i - 1])));
  const at = (i, q) => { const k = o.taper ? o.taper(i / (n - 1)) : 1, [, s, u] = F[i], p = pts[i]; return [p[0] + (s[0] * q[0] + u[0] * q[1]) * k, p[1] + (s[1] * q[0] + u[1] * q[1]) * k, p[2] + (s[2] * q[0] + u[2] * q[1]) * k]; };
  b.need(m * n * 2 + 2 * m, m * n * 6 + m * 6); let uu = 0;
  for (let j = 0; j < m; j++) { const q = sec[j], r = sec[(j + 1) % m], dx = r[0] - q[0], dy = r[1] - q[1], l = hyp(dx, dy), nx = dy / l, ny = -dx / l, i0 = b.nv; if (o.skipBot && dy === 0 && dx > 0) { uu += l; continue; }
    for (let i = 0; i < n; i++) { const [, s, u] = F[i], N = [s[0] * nx + u[0] * ny, s[1] * nx + u[1] * ny, s[2] * nx + u[2] * ny], T = [(s[0] * dx + u[0] * dy) / l, (s[1] * dx + u[1] * dy) / l, (s[2] * dx + u[2] * dy) / l], A = at(i, q), C = at(i, r), a = o.ao || 1; b.V(...A, ...N, ...T, uu, V[i], a); b.V(...C, ...N, ...T, uu + l, V[i], a); }
    for (let i = 0; i < n - 1; i++) { const a = i0 + i * 2; b.Q(a, a + 1, a + 3, a + 2); } uu += l; }
  if (!o.noCap) for (const e of [0, n - 1]) { const k = e ? 1 : -1, t = F[e][0], s = F[e][1], i0 = b.nv; for (const q of sec) b.V(...at(e, q), t[0] * k, t[1] * k, t[2] * k, ...s, q[0], q[1], .9); for (let j = 1; j < m - 1; j++) e ? b.T(i0, i0 + j, i0 + j + 1) : b.T(i0, i0 + j + 1, i0 + j); }
}
// 繩：兩端之間自然下垂 sag 公尺
const rope = (b, A, C, r, sag, seg) => { const n = b.lod ? 4 : seg || 8, p = []; for (let i = 0; i <= n; i++) { const t = i / n, q = mix3(A, C, t); q[1] -= (sag || 0) * 4 * t * (1 - t); p.push(q); } b.mat(M.CLOTH, [.62, .50, .34]).aux(1); tube(b, p, r || .016, 3, { open: 1 }); };
// 橢球；o.n：圓滑度
const ball = (b, x, y, z, rx, ry, rz, sg, o) => { const s = Math.min(b.lod ? Math.max(5, sg * .5 | 0) : sg || 12, rx < .05 ? 4 : rx < .11 ? 6 : rx < .2 ? 8 : 14); b.lump(x, y, z, rx, ry, rz, s, Math.max(3, s * .6 | 0), 0, () => .5); void o; };
// 葉片／羽毛：自 p 沿 d 長 l、寬 w，up 方向彎 cv；兩面都看得到
function blade(b, p, d, up, l, w, cv, ns, o) {
  d = nor(d); let s = nor(crs(up, d)); const u = crs(d, s), n = Math.min(ns || (b.lod ? 3 : 5), l < .25 || b.lod ? 2 : l < .7 ? 3 : 5), i0 = b.nv, th = o && o.ridge || .16, wf = o && o.shape || (t => Math.pow(sin(PI * Math.min(1, .12 + t * .92)), .75)); b.need((n + 1) * 3, n * 12);
  for (let i = 0; i <= n; i++) { const t = i / n, c = p.map((q, k) => q + d[k] * l * t + u[k] * cv * l * t * t), hw = w * .5 * (i === n ? .02 : wf(t)), tg = nor(add(d, u, 2 * cv * t)), nn = nor(crs(tg, s)); for (const e of [-1, 0, 1]) { const N = nor(add(nn, s, e * .35)), h = e ? 0 : hw * th; b.V(c[0] + s[0] * hw * e + nn[0] * h, c[1] + s[1] * hw * e + nn[1] * h, c[2] + s[2] * hw * e + nn[2] * h, ...N, ...s, e * hw, t * l, .75 + .25 * t); } }
  for (let i = 0; i < n; i++) for (const e of [0, 1]) { const a = i0 + i * 3 + e; b.Q(a, a + 1, a + 4, a + 3); }
}
// 薄板：中心 c、兩軸半長 ax、ay（向量），貼圖 0..1；aux 圖案
function decal(b, c, ax, ay, two) { const N = nor(crs(ax, ay)), T = nor(ax), i0 = b.nv; for (const k of two ? [1, -1] : [1]) { const j = b.nv; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.V(c[0] + ax[0] * x + ay[0] * y + N[0] * .012 * k, c[1] + ax[1] * x + ay[1] * y + N[1] * .012 * k, c[2] + ax[2] * x + ay[2] * y + N[2] * .012 * k, N[0] * k, N[1] * k, N[2] * k, ...T, (x * k + 1) / 2, (y + 1) / 2, 1); b.Q(j, j + 1, j + 2, j + 3); } void i0; }
Object.assign(BK, { sub, add, crs, nor, dot, mix3, curve, frames, tube, rib, rope, ball, blade, decal, lerp, clamp, sst });

// ---- 燈：type round 圓燈、palace 宮燈、lotus 蓮燈、plain 竹骨紙燈。掛點 (x, y, z)，隨風擺 ------------------------------------------
BK.LAMPS = [];                                              // 由船型在建造時收集：{x, y, z, s, bone}
function lamp(b, x, y, z, s, type, o) {
  o = o || {}; const w = P.wp(b, x, y, z), L0 = b.lod === 0, c = o.cord === undefined ? .14 : o.cord, kd = b.kd, hy = b.hy; b.kind(KD.HANG, w[1]);
  b.mat(M.IRON); b.pole([x, y, z], [x, y - c, z], .008, .008, 3, 0); const cy = y - c - .17 * s; BK.LAMPS.push({ x: w[0], y: w[1] - c - .17 * s, z: w[2], s, bone: b.bn });
  if (type === 'palace') {                                     // 六角宮燈：木框絹面、上下雲頭、流蘇
    const hx = (r, y0, y1, r1) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, e = (i + 1) / 6 * TAU, q = r1 === undefined ? r : r1; b.face([x + sin(a) * r, y0, z + cos(a) * r], [x + sin(e) * r, y0, z + cos(e) * r], [x + sin(e) * q, y1, z + cos(e) * q], [x + sin(a) * q, y1, z + cos(a) * q], 0, 0); } };
    b.mat(M.GLOW, [1, 1, 1]).s(S.LAMP); hx(.13 * s, cy - .14 * s, cy + .14 * s); b.mat(M.LACQ, [.9, .8, .7]).s(S.TRIM); hx(.19 * s, cy + .14 * s, cy + .20 * s, .10 * s); hx(.10 * s, cy + .20 * s, cy + .25 * s, .05 * s); hx(.15 * s, cy - .18 * s, cy - .14 * s, .15 * s);
    if (L0) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.pole([x + sin(a) * .135 * s, cy - .15 * s, z + cos(a) * .135 * s], [x + sin(a) * .135 * s, cy + .15 * s, z + cos(a) * .135 * s], .010 * s, .010 * s, 4, 0); b.mat(M.GOLD); blade(b, [x + sin(a) * .18 * s, cy + .15 * s, z + cos(a) * .18 * s], [sin(a), .4, cos(a)], [0, 1, 0], .10 * s, .03 * s, .7, 2); b.mat(M.LACQ, [.9, .8, .7]).s(S.TRIM); } }
    b.mat(M.SILK, [1, 1, 1]).s(S.TRIM); b.pole([x, cy - .18 * s, z], [x, cy - .46 * s, z], .012 * s, .030 * s, L0 ? 6 : 3, 2);
  } else if (type === 'lotus') {                               // 蓮燈：兩重花瓣托著燈心
    b.mat(M.GLOW, [1, 1, 1]).s(S.LAMP); b.lathe(x, cy, z, [[.03 * s, -.10 * s], [.10 * s, -.04 * s], [.11 * s, .04 * s], [.05 * s, .13 * s], [0, .15 * s]], L0 ? 10 : 6);
    for (let k = 0; k < (L0 ? 2 : 1); k++) for (let i = 0; i < 7; i++) { const a = (i + k * .5) / 7 * TAU; b.mat(M.SILK, k ? [1.25, .80, .90] : [1.3, .95, 1]); blade(b, [x + sin(a) * .05 * s, cy - .12 * s, z + cos(a) * .05 * s], [sin(a), .35 + k * .5, cos(a)], [0, 1, 0], (.24 - k * .03) * s, .14 * s, .75, 3); }
    b.mat(M.SILK, [.5, .75, .45]); b.pole([x, cy - .12 * s, z], [x, cy - .34 * s, z], .010, .022, 4, 2);
  } else {
    const r = .15 * s, pr = type === 'plain' ? [[.6, -1.05], [1, -.8], [1, .8], [.6, 1.05]] : [[.45, -.95], [.82, -.62], [1, -.18], [1, .18], [.82, .62], [.45, .95]];
    b.mat(M.GLOW, [1, 1, 1]).s(S.LAMP); b.lathe(x, cy, z, pr.map(q => [q[0] * r, q[1] * r]), L0 ? 12 : 7); b.mat(type === 'plain' ? M.BAMBOO : M.LACQ, [.9, .85, .8]).s(type === 'plain' ? 0 : S.TRIM); for (const e of [-1, 1]) b.lathe(x, cy + e * r * (type === 'plain' ? 1.07 : .97) - .015, z, [[0, 0], [r * .58, 0], [r * .58, .03], [0, .03]], L0 ? 10 : 6);
    if (L0) { const f = q => { let i = 0; while (i < pr.length - 2 && pr[i + 1][1] < q) i++; const a = pr[i], c2 = pr[i + 1]; return lerp(a[0], c2[0], (q - a[1]) / (c2[1] - a[1])) * r * 1.015; }; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, p = []; for (let j = 0; j <= 4; j++) { const q = lerp(pr[0][1], pr[pr.length - 1][1], j / 4); p.push([x + sin(a) * f(q), cy + q * r, z + cos(a) * f(q)]); } tube(b, p, .005 * s, 3, { open: 1 }); } }
    b.mat(M.SILK, [1, 1, 1]).s(S.TRIM); b.pole([x, cy - r, z], [x, cy - r - .20 * s, z], .010 * s, .024 * s, L0 ? 6 : 3, 2);
  }
  b.kd = kd; b.hy = hy;
}
BK.lamp = lamp;

// ---- 船首飾與雕像 ------------------------------------------------------------------------------------------------------------
const wood = (b, k) => b.mat(M.CARVE, [1, 1, 1], k || 1).aux(255), eye = (b, x, y, z, r) => { b.mat(M.GOLD); ball(b, x, y, z, r * 1.25, r * 1.25, r * 1.25, 8); b.mat(M.CRYS, [1, 1, 1]).s(S.CORE); ball(b, x * 1.10, y, z + r * .55, r * .8, r * .8, r * .8, 8); };
// 羽列：沿一條線往後鋪
const plume = (b, pts, dir, up, l, w, cv, o) => { for (let i = 0; i < pts.length; i++) blade(b, pts[i], typeof dir === 'function' ? dir(i / Math.max(1, pts.length - 1)) : dir, up, typeof l === 'function' ? l(i / Math.max(1, pts.length - 1)) : l, w, cv, 0, o); };
// 木雕魚：弓身翹尾，像要躍出去
BK.fish = (b, s) => {
  const p = curve([[0, .16 * s, -.62 * s], [0, .02 * s, -.30 * s], [0, .04 * s, .02 * s], [0, .18 * s, .34 * s], [0, .30 * s, .56 * s]], b.lod ? 6 : 12); wood(b).s(S.TRIM); tube(b, p, t => { const q = Math.pow(sin(PI * (.10 + t * .82)), .8); return [.13 * s * q, .19 * s * q]; }, b.lod ? 7 : 12);
  b.mat(M.GOLD); for (const e of [-1, 1]) { for (let i = 0; i < 3; i++) blade(b, [0, .17 * s, -.60 * s], [e * (.25 + i * .30), .55 - i * .25, -1], [0, 1, 0], .40 * s, .13 * s, .3); blade(b, [e * .10 * s, .06 * s, .16 * s], [e, -.35, -.75], [0, 1, 0], .32 * s, .16 * s, .4); }
  for (let i = 0; i < 6; i++) blade(b, [0, (.14 + .04 * i) * s, (-.18 + i * .09) * s], [0, 1, -.9], [1, 0, 0], .16 * s, .07 * s, 0, 2); if (!b.lod) { b.mat(M.GOLD); for (const e of [-1, 1]) for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const z = -.34 + i * .10 + (j & 1) * .05, y = .10 + Math.max(0, z) * .42 + (j - 1.5) * .058; blade(b, [e * .118 * s * (1 - Math.abs(j - 1.5) * .10), y * s, z * s], [e * .2, 0, -1], [e, 0, 0], .085 * s, .062 * s, .1, 2); } }
  for (const e of [-1, 1]) { eye(b, e * .088 * s, .27 * s, .44 * s, .032 * s); b.mat(M.GOLD); tube(b, curve([[e * .05 * s, .25 * s, .56 * s], [e * .16 * s, .18 * s, .62 * s], [e * .22 * s, .22 * s, .50 * s]], 5), t => .010 * s * (1.1 - t), 4); }
};
// 青鳥：展翅
BK.bird = (b, s) => {
  const p = curve([[0, .05 * s, -.42 * s], [0, .08 * s, -.10 * s], [0, .22 * s, .16 * s], [0, .46 * s, .24 * s], [0, .56 * s, .34 * s]], 10); wood(b).s(S.TRIM); tube(b, p, t => .15 * s * (t < .5 ? Math.pow(sin(PI * (.12 + t * .8)), .8) : lerp(.94, .42, sst(.5, .9, t))), b.lod ? 7 : 11);
  b.mat(M.GOLD); blade(b, [0, .57 * s, .38 * s], [0, -.12, 1], [0, 1, 0], .20 * s, .07 * s, -.25, 3); for (const e of [-1, 1]) eye(b, e * .058 * s, .585 * s, .36 * s, .022 * s);
  for (const e of [-1, 1]) { for (let i = 0; i < 9; i++) { const t = i / 8; b.mat(i < 3 ? M.GOLD : M.JADE, [.42 + t * .2, .78, .80]); blade(b, [e * (.10 + t * .16) * s, (.18 + t * .16) * s, (.06 - t * .10) * s], [e * (1 - t * .55), .35 + t * .2, -.25 - t * .85], [0, 1, 0], (.62 - t * .14) * s, .12 * s, .10); } }
  for (let i = -2; i <= 2; i++) { b.mat(M.JADE, [.42, .74, .82]); blade(b, [0, .06 * s, -.38 * s], [i * .16, .14, -1], [0, 1, 0], (.66 - Math.abs(i) * .1) * s, .11 * s, .3); } b.mat(M.GOLD); for (let i = 0; i < 3; i++) blade(b, [0, .62 * s, .30 * s], [0, .8 + i * .1, -.6 - i * .3], [1, 0, 0], .20 * s, .04 * s, .5);
};
// 雲獸頭：獨角、鬃成雲卷；小麒麟與地階船首共用。原點在頸根，臉朝 +z
BK.beast = (b, s, o) => {
  o = o || {}; const g = b.lod ? 8 : 14, skin = () => o.metal ? b.mat(M.BRONZE, [1.05, 1, .92]) : wood(b).s(S.TRIM);
  skin(); tube(b, curve([[0, -.50 * s, -.62 * s], [0, -.12 * s, -.40 * s], [0, .18 * s, -.10 * s], [0, .30 * s, .10 * s]], 8), t => [lerp(.36, .25, t) * s, lerp(.42, .27, t) * s], g); ball(b, 0, .30 * s, .12 * s, .27 * s, .25 * s, .30 * s, g); // 頸、顱
  tube(b, [[0, .27 * s, .24 * s], [0, .25 * s, .44 * s], [0, .235 * s, .58 * s]], t => [lerp(.20, .16, t) * s, lerp(.13, .10, t) * s], g); ball(b, 0, .30 * s, .59 * s, .115 * s, .075 * s, .07 * s, 8); // 上吻、鼻
  tube(b, [[0, .12 * s, .20 * s], [0, .055 * s, .40 * s], [0, .075 * s, .54 * s]], t => [lerp(.17, .11, t) * s, lerp(.075, .045, t) * s], g); b.mat(M.DARK, [.9, .25, .2]); b.box(0, .125 * s, .36 * s, .22 * s, .05 * s, .30 * s, { skip: 0 });
  b.mat(M.CERAMIC, [.92, .88, .78]); for (const e of [-1, 1]) { for (let i = 0; i < 4; i++) b.pole([e * (.125 - i * .008) * s, .165 * s, (.36 + i * .06) * s], [e * (.125 - i * .008) * s, (.10 - (i === 3 ? .04 : 0)) * s, (.365 + i * .06) * s], .019 * s, .003 * s, 5, 0); b.pole([e * .095 * s, .085 * s, .52 * s], [e * .10 * s, .16 * s, .53 * s], .017 * s, .003 * s, 5, 0); }
  for (const e of [-1, 1]) { eye(b, e * .185 * s, .385 * s, .33 * s, .042 * s); b.mat(M.GOLD); tube(b, curve([[e * .08 * s, .42 * s, .42 * s], [e * .20 * s, .48 * s, .34 * s], [e * .31 * s, .47 * s, .20 * s], [e * .34 * s, .56 * s, .10 * s]], 7), t => .034 * s * (1.05 - t), 6); // 眉
    for (let i = 0; i < 2; i++) tube(b, curve([[e * .12 * s, .27 * s, .60 * s], [e * (.30 + i * .06) * s, (.20 - i * .10) * s, .66 * s], [e * (.42 + i * .05) * s, (.28 - i * .16) * s, .50 * s], [e * (.36 + i * .1) * s, (.36 - i * .18) * s, .40 * s]], 8), t => .014 * s * (1.1 - t), 4); // 鬚
    skin(); blade(b, [e * .20 * s, .42 * s, .06 * s], [e * .9, .5, -.5], [0, 0, 1], .26 * s, .13 * s, .2);                                                                                    // 耳
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const a = .35 + i * .62, R = (.27 + r * .045) * s, q = [e * sin(a) * R, .16 * s + cos(a) * R * .95, (.06 - r * .17) * s]; b.mat(M.GOLD, [1, 1, 1], r & 1 ? .85 : 1); const d = [e * sin(a) * .8, cos(a) * .8, -.75]; const A = b.lod ? 5 : 12, l = (.34 + .05 * ((i + r) & 1)) * s, pp = []; for (let j = 0; j <= A; j++) { const u = j / A, w = u < .55 ? 0 : (u - .55) / .45, th = w * 4.4, R2 = .062 * s * (1 - w * .45), k = Math.min(u / .55, 1); pp.push(add(add(q, d, l * k + sin(th) * R2), [0, 1, 0], .05 * s * sin(k * PI * .5) * k + (1 - cos(th)) * R2)); } tube(b, pp, t => .046 * s * (1.05 - Math.pow(t, 1.4) * .80), b.lod ? 4 : 6); } } // 雲卷鬃
  b.mat(M.JADE, [.80, .92, .86]); tube(b, curve([[0, .50 * s, .16 * s], [0, .72 * s, .10 * s], [0, .92 * s, -.06 * s], [0, 1.02 * s, -.28 * s]], 8), t => .055 * s * (1.03 - t), b.lod ? 5 : 8); b.mat(M.GOLD); b.lathe(0, .49 * s, .16 * s, [[.085 * s, 0], [.09 * s, .03 * s], [.06 * s, .07 * s]], 8);
};
BK.bell = (b, s) => { b.mat(M.LACQ, [1, 1, 1]).s(S.TRIM); tube(b, curve([[0, -.2 * s, -.2 * s], [0, .35 * s, 0], [0, .72 * s, .20 * s], [0, .74 * s, .46 * s], [0, .60 * s, .52 * s]], 10), t => .045 * s * (1.1 - t * .5), 7); const w = P.wp(b, 0, .60 * s, .5 * s); b.kind(KD.HANG, w[1]); b.mat(M.BRONZE); b.lathe(0, .16 * s, .5 * s, [[.19 * s, 0], [.17 * s, .05 * s], [.14 * s, .20 * s], [.10 * s, .30 * s], [.03 * s, .34 * s], [.02 * s, .44 * s]], 12); b.mat(M.GOLD); b.lathe(0, .235 * s, .5 * s, [[.162 * s, 0], [.17 * s, .015 * s], [.155 * s, .035 * s]], 12); b.mat(M.IRON); b.pole([0, .3 * s, .5 * s], [0, .12 * s, .5 * s], .008 * s, .008 * s, 4); ball(b, 0, .11 * s, .5 * s, .035 * s, .035 * s, .035 * s, 6); b.mat(M.SILK, [1, 1, 1]).s(S.TRIM); b.pole([0, .09 * s, .5 * s], [0, -.18 * s, .5 * s], .008 * s, .028 * s, 5, 2); b.kind(0); };

// ---- 護陣、武裝、陣盤 ---------------------------------------------------------------------------------------------------------
// 圓盤，面朝 +z，半徑 r；q 品級 1–4
BK.disc = (b, r, q, slot) => {
  const g = b.lod ? 12 : 24, ring = (R, t, z) => { const p = []; for (let i = 0; i <= g; i++) p.push([cos(i / g * TAU) * R, sin(i / g * TAU) * R, z]); tube(b, p, t, b.lod ? 4 : 6, { open: 1, up: [0, 0, 1] }); };
  b.mat(q > 2 ? M.GOLD : q > 1 ? M.BRONZE : M.IRON); ring(r, r * .085, 0); b.mat(M.RUNE, [1, 1, 1]).aux(1).s(slot || S.EL); for (const k of [1, -1]) { const i0 = b.nv; b.V(0, 0, .03 * k, 0, 0, k, 1, 0, 0, 0, 0); for (let i = 0; i <= g; i++) { const a = i / g * TAU; b.V(cos(a) * r, sin(a) * r, .012 * k, 0, 0, k, 1, 0, 0, cos(a), sin(a)); } for (let i = 0; i < g; i++) b.T(i0, i0 + 1 + i, i0 + 2 + i); }
  if (q > 1) { b.mat(q > 3 ? M.JADE : M.BRONZE, [.62, .92, .80]); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; blade(b, [cos(a) * r * 1.02, sin(a) * r * 1.02, 0], [cos(a), sin(a), 0], [0, 0, 1], r * (q > 2 ? .34 : .22), r * .20, 0, 2); } }
  b.mat(M.CRYS, [1, 1, 1]).s(slot || S.EL); ball(b, 0, 0, .03, r * .16, r * .16, r * .12, 10);
};
// 連弩：雙弓、匣、轉座；朝 +z
BK.bow = (b, s, q) => {
  b.mat(q > 2 ? M.BRONZE : M.IRON); b.lathe(0, 0, 0, [[.22 * s, 0], [.22 * s, .05 * s], [.10 * s, .10 * s], [.08 * s, .46 * s], [.15 * s, .50 * s], [.15 * s, .56 * s]], 10); b.mat(M.LACQ, [1, 1, 1]).s(S.TRIM); b.box(0, .56 * s, .10 * s, .20 * s, .16 * s, 1.25 * s, { ch: .02, skip: 0 }); b.box(0, .72 * s, .02 * s, .17 * s, .26 * s, .44 * s, { ch: .015 });
  b.mat(q > 1 ? M.GOLD : M.IRON); for (const z of [-.18, .22]) b.box(0, .715 * s, z * s, .19 * s, .28 * s, .035 * s); b.box(0, .60 * s, .74 * s, .23 * s, .10 * s, .05 * s, { skip: 0 });
  for (let k = 0; k < (q > 2 ? 2 : 1); k++) { const z0 = (.55 - k * .24) * s, y = (.70 + k * .10) * s; for (const e of [-1, 1]) { b.mat(q > 3 ? M.JADE : M.BAMBOO, q > 3 ? [.6, .9, .8] : [1, .9, .7]); tube(b, curve([[0, y, z0], [e * .34 * s, y, z0 + .05 * s], [e * .62 * s, y, z0 - .10 * s], [e * .78 * s, y + .02 * s, z0 - .30 * s], [e * .84 * s, y + .03 * s, z0 - .22 * s]], 9), t => [.026 * s * (1.2 - t * .7), .045 * s * (1.2 - t * .7)], 6); b.mat(M.SILK, [1.1, 1.05, .95]); b.pole([e * .80 * s, y, z0 - .29 * s], [0, y, (-.18 - k * .05) * s], .006 * s, .006 * s, 3, 0); } }
  b.mat(M.IRON, [1.3, 1.3, 1.35]); for (const x of [-.045, 0, .045]) { b.pole([x * s, .755 * s, -.1 * s], [x * s, .755 * s, .80 * s], .011 * s, .011 * s, 4, 0); b.pole([x * s, .755 * s, .80 * s], [x * s, .755 * s, .92 * s], .022 * s, .002 * s, 4, 0); } if (q > 1) { b.mat(M.CRYS).s(S.EL); ball(b, 0, 1.0 * s, .02 * s, .05 * s, .07 * s, .05 * s, 8); }
  b.mat(M.WOOD); for (const e of [-1, 1]) b.pole([e * .06 * s, .62 * s, -.50 * s], [e * .13 * s, .50 * s, -.74 * s], .02 * s, .018 * s, 6, 2);
};
// 雷音炮：銅炮身，口作雲獸吐珠
BK.cannon = (b, s, q) => {
  b.mat(M.LACQ, [1, 1, 1]).s(S.TRIM); for (const e of [-1, 1]) { b.push(e * .24 * s, 0, 0, 0); b.box(0, .16 * s, -.06 * s, .09 * s, .22 * s, .95 * s, { ch: .02 }); b.tbox(0, .36 * s, .02 * s, .09 * s, .44 * s, .08 * s, .20 * s, .18 * s); b.pop(); } b.mat(M.IRON); for (const e of [-1, 1]) for (const z of [-.36, .28]) { b.pole([e * .30 * s, .13 * s, z * s], [e * .40 * s, .13 * s, z * s], .13 * s, .13 * s, b.lod ? 8 : 14, 3); }
  const y = .56 * s, bz = b.lod ? 10 : 18, at = (z, r) => [r, z]; b.push(0, y, 0, 0, PI / 2 - .10); b.mat(q > 2 ? M.GOLD : M.BRONZE, [1, .95, .85]); b.lathe(0, -.62 * s, 0, [at(0, 0), at(.02 * s, .10 * s), at(.10 * s, .17 * s), at(.16 * s, .21 * s), at(.20 * s, .24 * s), at(.24 * s, .21 * s), at(.62 * s, .185 * s), at(.66 * s, .215 * s), at(.71 * s, .215 * s), at(.75 * s, .175 * s), at(1.12 * s, .155 * s), at(1.17 * s, .20 * s), at(1.26 * s, .24 * s), at(1.36 * s, .235 * s), at(1.37 * s, .17 * s), at(1.20 * s, .12 * s), at(1.12 * s, 0)], bz); b.mat(M.CRYS).s(S.EL); ball(b, 0, .60 * s, 0, .13 * s, .13 * s, .13 * s, 10); for (let k = 0; k < q; k++) { b.mat(M.RUNE).aux(0).s(S.EL); const Y = (-.30 + k * .20) * s, g = 16, p = []; for (let i = 0; i <= g; i++) p.push([cos(i / g * TAU) * (.215 - k * .012) * s, Y, sin(i / g * TAU) * (.215 - k * .012) * s]); tube(b, p, .009 * s, 4, { open: 1, up: [0, 1, 0] }); } b.pop();
};
// 晶核：多面晶體，外有爪座
BK.crystal = (b, r, h, n, bare) => { const k = n || 6; b.mat(M.CRYS, [1, 1, 1]).s(S.CORE); const P0 = [0, h, 0], P1 = [0, -h, 0], R = (y, q, o) => { const a = []; for (let i = 0; i < k; i++) { const t = (i + (o || 0)) / k * TAU; a.push([cos(t) * q, y, sin(t) * q]); } return a; }, A = R(h * .42, r * .86), C = R(-h * .38, r); for (let i = 0; i < k; i++) { const j = (i + 1) % k; b.tri(P0, A[j], A[i]); b.face(C[i], C[j], A[j], A[i]); b.tri(P1, C[i], C[j]); } if (bare) return; b.mat(M.GOLD); for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * TAU, c = cos(a), s = sin(a); tube(b, curve([[c * r * .3, -h * 1.15, s * r * .3], [c * r * 1.25, -h * .75, s * r * 1.25], [c * r * 1.30, -h * .1, s * r * 1.30], [c * r * 1.02, h * .25, s * r * 1.02]], 7), t => r * .10 * (1.15 - t * .8), 5); } };
BK.ring = (b, R, w, t, slot, n) => { const g = n || (b.lod ? 20 : 40); b.mat(M.GOLD); for (const q of [R - w / 2, R + w / 2]) { const p = []; for (let i = 0; i <= g; i++) p.push([cos(i / g * TAU) * q, 0, sin(i / g * TAU) * q]); tube(b, p, t, b.lod ? 3 : 5, { open: 1, up: [0, 1, 0] }); } b.mat(M.RUNE, [1, 1, 1]).aux(2).s(slot || S.CORE); const i0 = b.nv; for (let i = 0; i <= g; i++) for (const q of [R - w / 2, R + w / 2]) { const a = i / g * TAU; b.V(cos(a) * q, 0, sin(a) * q, 0, 1, 0, -sin(a), 0, cos(a), i / g * Math.round(R * 6), q > R ? 1 : 0, 1); } for (let i = 0; i < g; i++) { const a = i0 + i * 2; b.Q(a, a + 1, a + 3, a + 2); } };

// ---- 裝潢 --------------------------------------------------------------------------------------------------------------------
const pot = (b, x, z, r, h) => { b.mat(M.CERAMIC, [.62, .74, .72]); b.lathe(x, 0, z, [[r * .7, 0], [r, h * .5], [r * 1.05, h * .92], [r * 1.12, h], [r * .92, h], [r * .85, h * .8]], b.lod ? 7 : 12); b.mat(M.DARK, [2.2, 1.6, 1.1]); b.lathe(x, h * .82, z, [[r * .9, 0], [0, .02]], 8); };
const flower = (b, p, s, c, rd) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + rd; b.mat(M.SILK, c); blade(b, p, [cos(a), .45, sin(a)], [0, 1, 0], s, s * .75, .25, 2); } b.mat(M.GOLD); if (!b.lod) ball(b, p[0], p[1] + s * .12, p[2], s * .16, s * .14, s * .16, 5); };
BK.DECO = {
  planter(b) { const r = rng(.31); b.mat(M.LACQ, [1, 1, 1]).s(S.TRIM); b.box(0, 0, 0, 1.1, .07, .5, { ch: .012 }); for (const x of [-.32, .05, .36]) { const R = x === .05 ? .17 : .13, h = x === .05 ? .30 : .22; b.push(x, .07, (r() - .5) * .1, 0); pot(b, 0, 0, R, h); for (let i = 0; i < (b.lod ? 7 : 16); i++) { const a = r() * TAU, l = .22 + r() * .16; b.mat(M.LEAF, [.24 + r() * .1, .40 + r() * .12, .18]); blade(b, [cos(a) * R * .5, h * .85, sin(a) * R * .5], [cos(a), 1.1, sin(a)], [0, 1, 0], l, .06, -.5, 3); } for (let i = 0; i < (b.lod ? 3 : 6); i++) { const a = r() * TAU, y = h + .16 + r() * .16; b.mat(M.LEAF, [.28, .40, .18]); b.pole([0, h * .8, 0], [cos(a) * R * .8, y, sin(a) * R * .8], .006, .004, 3, 0); flower(b, [cos(a) * R * .8, y, sin(a) * R * .8], .065, x < 0 ? [1.25, .62, .72] : x > .1 ? [1.2, 1.15, .95] : [.95, .70, 1.15], r()); } b.pop(); } },
  tea(b) { const L0 = !b.lod; b.mat(M.MATTING, [1, .95, .8]); b.box(0, 0, 0, 1.7, .02, 1.25); b.mat(M.CLOTH, [.5, .3, .22]).aux(1).s(S.TRIM); for (const z of [-.62, .62]) b.box(0, .001, z, 1.7, .024, .05); b.mat(M.LACQ, [.75, 1.6, 1.6]); b.box(0, .24, 0, .86, .045, .56, { ch: .012, skip: 0 }); for (const x of [-.37, .37]) for (const z of [-.22, .22]) b.tbox(x, .02, z, .05, .05, .07, .07, .22); for (const e of [-1, 1]) { b.mat(M.SILK, [1, 1, 1]).s(S.SAIL); b.lathe(0, .02, e * .52, [[0, 0], [.21, 0], [.235, .045], [.21, .09], [0, .105]], L0 ? 16 : 8, undefined, .9); } b.mat(M.BAMBOO, [.8, .7, .5]); b.box(.06, .285, 0, .50, .022, .32); b.mat(M.CERAMIC, [.52, .30, .22]); b.lathe(-.04, .307, .02, [[.045, 0], [.075, .035], [.078, .065], [.045, .10], [.022, .108], [.022, .125], [0, .13]], 10); b.pole([.03, .35, .02], [.10, .395, .02], .014, .007, 5); b.mat(M.CERAMIC, [.9, .93, .88]); for (const q of [[.17, -.08], [.20, .06], [-.17, -.08]]) b.lathe(q[0], .307, q[1], [[.014, 0], [.032, .028], [.028, .028], [0, .012]], 8); P.vase(b, -.33, .285, -.12, .55, [.62, .78, .76]); if (L0) { b.mat(M.LEAF, [.5, .3, .25]); blade(b, [-.33, .48, -.12], [.3, 1, .1], [0, 0, 1], .30, .02, .3, 3); flower(b, [-.26, .70, -.10], .03, [1.25, .7, .8], .4); flower(b, [-.29, .62, -.09], .026, [1.25, .75, .85], 1); } },
  cushion(b) { for (const [x, z] of [[-.34, 0], [.34, .1]]) { b.mat(M.MATTING, [1.05, .92, .66]); b.lathe(x, 0, z, [[0, 0], [.25, 0], [.29, .05], [.27, .11], [.14, .135], [0, .13]], b.lod ? 9 : 18); b.mat(M.CLOTH, [1, 1, 1]).aux(1).s(S.TRIM); b.lathe(x, .032, z, [[.288, 0], [.302, .018], [.290, .036]], b.lod ? 9 : 18); } b.mat(M.BRONZE); b.push(0, 0, -.34, 0); b.lathe(0, 0, 0, [[.05, 0], [.085, .04], [.095, .09], [.07, .12], [.05, .12], [.055, .09]], 10); b.pop(); },
  shelf(b) { b.mat(M.LACQ, [.62, 1.3, 1.3]); for (const x of [-.5, .5]) b.box(x, 0, 0, .05, 1.25, .30, { ch: .01 }); for (const y of [.05, .45, .84, 1.22]) b.box(0, y, 0, 1, .035, .30, { ch: .006, skip: 0 }); b.box(0, .06, -.14, 1, 1.18, .02); const r = rng(.77), C = [[.22, .34, .50], [.55, .22, .18], [.72, .62, .40], [.28, .42, .32], [.80, .76, .66]]; for (const y of [.085, .485, .875]) { let x = -.44; while (x < .40) { const w = .035 + r() * .03, h = .20 + r() * .08; if (r() < .16 && !b.lod) { b.mat(M.CERAMIC, [.6, .76, .74]); b.lathe(x + .06, y, 0, [[.03, 0], [.055, .06], [.03, .13], [.035, .15]], 8); x += .13; continue; } b.mat(M.CLOTH, C[r() * 5 | 0]).aux(1); b.box(x + w / 2, y, .01, w * .9, h, .19); x += w; } } b.mat(M.PAPER); for (let i = 0; i < 4; i++) b.pole([-.28 + i * .09, 1.29 + (i & 1) * .0, -.10], [-.28 + i * .09, 1.29, .12], .032, .032, 8, 3); },
  bed(b) { b.mat(M.LACQ, [1, 1, 1]).s(S.TRIM); b.lathe(0, 0, 0, [[.56, 0], [.60, .06], [.58, .15], [.50, .17]], b.lod ? 12 : 24, undefined, .82); b.mat(M.SILK, [1, 1, 1]).s(S.SAIL); b.lathe(0, .10, 0, [[0, .02], [.38, .02], [.52, .10], [.50, .17], [.36, .10], [0, .07]], b.lod ? 12 : 24, undefined, .82); b.mat(M.GOLD); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.push(sin(a) * .59, .09, cos(a) * .59 * .82, a); b.lathe(0, 0, 0, [[0, -.03], [.03, 0], [0, .03]], 6); b.pop(); } b.mat(M.CLOTH, [.9, .35, .28]).aux(1); ball(b, .20, .26, .10, .08, .08, .08, 8); },
  flags(b) { for (const e of [-1, 1]) { b.mat(M.LACQ, [1, 1, 1]).s(S.TRIM); b.pole([e * .30, 0, 0], [e * .42, 2.5, -.12], .028, .020, 7, 2); b.mat(M.GOLD); b.push(e * .42, 2.5, -.12, 0); b.lathe(0, 0, 0, [[.03, 0], [.05, .04], [.02, .09], [.035, .13], [0, .26]], 7); b.pop(); BK.pennant(b, [e * .418, 2.42, -.115], 1.15, .62, 1); } }
};
// 旗：自旗竿往 −z 飄；sw 尾端燕尾
BK.pennant = (b, p, l, h, sw, slot) => { const n = b.lod ? 5 : 10; b.kind(KD.FLUTTER); b.mat(M.FLAGC, [1, 1, 1]).s(slot || S.SAIL); b.sheet((s, t) => { const k = 1 - .35 * s * (sw ? .6 : 1), y = (t - .5) * k; return [p[0], p[1] - h * .5 + y * h, p[2] - l * s * (sw ? 1 - .22 * (1 - Math.abs(y / k) * 2) * sst(.7, 1, s) : 1)]; }, n, 3, l, h, s => .15 + s * .85); b.kind(0); };

// ---- 貨艙、箱籠 ---------------------------------------------------------------------------------------------------------------
BK.cargo = (b, q) => {
  const r = rng(.12), box = (x, y, z, w, h, d) => { b.mat(q > 2 ? M.LACQ : M.PLANK, q > 2 ? [.8, 1.1, 1.1] : [1, .95, .85]); b.box(x, y, z, w, h, d, { ch: .014, a0: .75 }); b.mat(q > 3 ? M.JADE : q > 1 ? M.BRONZE : M.WOOD, q > 3 ? [.62, .9, .78] : q > 1 ? [1, 1, 1] : [.62, .55, .5]); for (const s of [-1, 1]) { b.box(x + s * (w / 2 - .03), y - .004, z, .06, h + .012, d + .014); if (!b.lod) b.box(x, y + h * .5 - .02, z + s * (d / 2 + .004), .08, .09, .02); } };
  box(-.42, 0, 0, .62, .46, .52); box(.28, 0, .02, .66, .40, .56); box(-.05, .46, 0, .58, .36, .46); if (q > 1) box(.92, 0, 0, .54, .52, .5); if (q > 2) box(.60, .52, .02, .60, .38, .46);
  if (q === 1 || q > 1 && !b.lod) P.sack(b, b.lod, -1.0, 0, .06, .85, [.95, .86, .66], r, 0); b.auto = null;
  if (!b.lod) { b.mat(M.CLOTH, [.62, .50, .34]).aux(1); const x0 = -.78, x1 = q > 1 ? 1.2 : .64, top = q > 2 ? .95 : .86; for (let i = 0; i <= 6; i++) { const x = lerp(x0, x1, i / 6), h = x > -.36 && x < .28 ? top : .52; tube(b, curve([[x, 0, .33], [x, h * .9, .30], [x, h + .02, 0], [x, h * .9, -.30], [x, 0, -.33]], 8), .010, 4, { open: 1 }); } for (const [y, z] of [[.22, .335], [.22, -.335], [.48, .325], [.48, -.325]]) rope(b, [x0, y, z], [x1, y, z], .010, .02, 6); }
};
// 船名木牌：aux 0 = 圖集第一列（船名）
BK.nameBoard = (b, w, h, gold) => { b.mat(M.LACQ, gold ? [.6, 1.2, 1.2] : [1, 1, 1]); if (!gold) b.mat(M.WOOD, [1.05, 1, .92]); b.box(0, -h / 2, 0, w, h, .045, { ch: .012, skip: 0 }); if (gold) { b.mat(M.GOLD); for (const e of [-1, 1]) { b.box(0, e * h / 2 - .015, .01, w, .03, .06, { skip: 0 }); b.box(e * w / 2, -h / 2, .01, .03, h, .06, { skip: 0 }); } } b.mat(M.TEXT, gold ? [1, .82, .42] : [.10, .08, .07]).aux(0).seed(gold ? 255 : 0); decal(b, [0, 0, .024], [w * .47, 0, 0], [0, h * .42, 0]); };
})();
