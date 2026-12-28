// 99-rz-mz-e1-0-kit.js — 迎客廊的零件：鞋（五種）、弧形的石臺與欄、鞋格、收鞋的櫃檯、倒懸油燈、鐵柵、吊籠、漆柱。別層也能借（XX.mz.e1）。
//   座標：fn(b, lod) 裡的區域座標；弧形零件用 (r, a)：x = sin a·r、z = cos a·r。lod 0 近、1 中、2 遠、3 碰撞
const XX = window.XX, Z = XX && XX.mz, K = XX && XX.qzKit; if (!Z || !Z.C || !K || !K.parts) return;
const M = K.M, P = K.parts, C = Z.C, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, lerp = (a, b, t) => a + (b - a) * t, E = Z.e1 = {};
E.C = { lacq: [.27, .24, .26], black: [.12, .40, .50], rail: [.52, .52, .52], stone: [.275, .285, .35], pale: [.38, .39, .465], dark: [.20, .205, .25], iron: [.62, .60, .63], bronze: [.62, .50, .36], flame: [1, .60, .22] };

// ================= 鞋 =================
// 一圈一圈往上疊：R = [[半寬, 半長, 前後偏移, 高（c = 朝鞋頭的程度）, 法線外, 法線上, 遮蔽], …]
const loft = (b, n, R) => { const i0 = b.nv; b.need((n + 1) * R.length, n * (R.length - 1) * 6); for (const q of R) for (let i = 0; i <= n; i++) { const a = i / n * TAU, s = sin(a), c = cos(a); b.V(s * q[0] * (1 + .13 * c), typeof q[3] === 'function' ? q[3](c) : q[3], c * q[1] + q[2], s * q[4], q[5], c * q[4], c, 0, -s, a * .06, q[1] + (typeof q[3] === 'number' ? q[3] : 0), q[6]); } for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = i0 + j * (n + 1) + i; b.Q(a, a + 1, a + n + 2, a + n + 1); } };
const cap = (b, n, w, l, z, y, ao) => { const i0 = b.nv; b.need(n, n * 3); for (let i = 0; i < n; i++) { const a = i / n * TAU, s = sin(a), c = cos(a); b.V(s * w * (1 + .13 * c), y, c * l + z, 0, 1, 0, 1, 0, 0, s * w, c * l, ao); } for (let i = 1; i < n - 1; i++) b.T(i0, i0 + i, i0 + i + 1); };
const SOLE = [.74, .70, .62], NS = [8, 6, 4];
// k：0 布鞋 1 繡鞋 2 草鞋 3 靴 4 木屐；鞋頭朝 +z，原點在鞋底中央
E.shoe = function (b, lod, k, c) {
  if (lod === 3) return; const n = NS[lod], far = lod === 2;
  if (k === 2) { b.mat(M.STRAW, [.92, .82, .62]).aux(0); loft(b, n, [[.046, .130, 0, 0, 1, .1, .5], [.047, .131, 0, .020, .8, .6, .9]]); cap(b, n, .047, .131, 0, .020, .9); if (far) { b.box(0, .02, .03, .085, .022, .05, { skip: 12 }); return; } b.mat(M.STRAW, [.70, .60, .44]); b.beam([-.045, .018, -.01], [0, .046, .062], .016, .010); b.beam([.045, .018, -.01], [0, .046, .062], .016, .010); b.beam([-.044, .018, -.07], [0, .052, -.100], .014, .010); b.beam([.044, .018, -.07], [0, .052, -.100], .014, .010); if (!lod) b.beam([0, .046, .060], [0, .020, .096], .012, .010); return; }
  if (k === 4) { b.mat(M.WOOD, [.62, .46, .34]).aux(0); b.box(0, .045, 0, .092, .020, .245, { ch: .006, skip: 0 }); b.box(0, 0, .055, .086, .046, .022, { skip: 12 }); b.box(0, 0, -.065, .086, .046, .022, { skip: 12 }); b.mat(M.CLOTH, c); b.beam([-.040, .062, -.02], [0, .082, .055], .018, .012); b.beam([.040, .062, -.02], [0, .082, .055], .018, .012); return; }
  const boot = k === 3, tip = k === 1 ? .030 : .004, up = q => .042 + tip * Math.pow(Math.max(0, q), 4), z1 = -.032;
  if (!lod) { b.mat(M.CLOTH, SOLE).aux(0); loft(b, n, [[.045, .130, 0, 0, 1, 0, .45], [.047, .133, 0, .017, 1, .2, .8]]); }
  b.mat(M.CLOTH, c).aux(0); const lo = lod ? 0 : .017;
  if (boot) { loft(b, n, far ? [[.047, .132, 0, lo, 1, .1, .6], [.040, .105, -.020, .060, .7, .7, .9], [.046, .054, -.066, .27, 1, .1, 1]] : [[.046, .131, 0, lo, 1, .1, .6], [.045, .124, -.004, .050, .8, .5, .9], [.040, .062, -.052, .105, .9, .4, .95], [.043, .055, -.064, .19, 1, .1, 1], [.047, .057, -.066, .285, 1, .1, 1]]); b.mat(M.DARK, [1, 1, 1]); cap(b, n, .044, .052, -.066, far ? .262 : .272, .3); return; }
  loft(b, n, far ? [[.047, .132, 0, lo, 1, .1, .6], [.032, .078, z1, .058, .4, .9, 1]] : [[.046, .131, 0, lo, 1, .1, .6], [.043, .122, -.002, up, .75, .65, .92], [.033, .076, z1, q => .062 - .010 * q, .4, .9, 1]].concat(lod ? [] : [[.029, .071, z1, q => .060 - .010 * q, -.4, .8, .7]])); b.mat(M.DARK, [1, 1, 1]); cap(b, n, .030, .072, z1, far ? .0585 : .030, .3);
  if (!lod && k === 1) { b.mat(M.CLOTH, [.80, .60, .28]); b.lathe(0, .040, .100, [[0, .016], [.010, .012], [.014, 0]], 6); }
};
// 布色：洗舊的深色居多，偶爾一雙亮的
const DY = [[.15, .16, .20], [.20, .17, .16], [.12, .12, .13], [.26, .22, .18], [.17, .21, .19], [.23, .15, .15], [.32, .29, .25], [.14, .18, .25]], FI = [[.50, .16, .15], [.24, .34, .42], [.46, .36, .16], [.30, .20, .36]];
E.pair = function (b, lod, r, o) { const q = r(), k = o && o.k != null ? o.k : q < .46 ? 0 : q < .56 ? 1 : q < .76 ? 2 : q < .92 ? 3 : 4, c = o && o.c || (k === 1 ? FI[r() * 4 | 0] : DY[r() * 8 | 0]), g = .058 + r() * .008, s = (o && o.s || 1) * (.94 + r() * .12); b.seed(r() * 250 | 0); for (const e of [-1, 1]) { const m = (r() - .5); b.push(e * g * s, 0, m * .012, e * .03 + (r() - .5) * .06); if (s !== 1) { b.m = b.m.map(v => v * s); } E.shoe(b, lod ? 2 : o && o.lo ? 1 : 0, k, c); b.pop(); } };

// ================= 弧形零件 =================
const V2 = (r, a, y) => [sin(a) * r, y, cos(a) * r];
// 弧形的方塊：內外半徑、底、頂、起訖角、段數；skip 1 內 2 外 4 底 8 頂 16 起端 32 訖端
E.arc = function (b, r0, r1, y0, y1, a0, a1, n, skip, o) { skip = skip == null ? 4 : skip; const A = o && o.a0 != null ? o.a0 : 1, L = a1 - a0; for (let i = 0; i < n; i++) { const p = a0 + L * i / n, q = a0 + L * (i + 1) / n, u = p * r1; if (!(skip & 1)) b.face(V2(r0, q, y0), V2(r0, p, y0), V2(r0, p, y1), V2(r0, q, y1), -q * r0, y0, 0, A, 1); if (!(skip & 2)) b.face(V2(r1, p, y0), V2(r1, q, y0), V2(r1, q, y1), V2(r1, p, y1), u, y0, 0, A, 1); if (!(skip & 8)) b.face(V2(r1, p, y1), V2(r1, q, y1), V2(r0, q, y1), V2(r0, p, y1), u, 0); if (!(skip & 4)) b.face(V2(r0, p, y0), V2(r0, q, y0), V2(r1, q, y0), V2(r1, p, y0), u, 0, 0, A); } if (!(skip & 16)) b.face(V2(r0, a0, y0), V2(r1, a0, y0), V2(r1, a0, y1), V2(r0, a0, y1), 0, y0); if (!(skip & 32)) b.face(V2(r1, a1, y0), V2(r0, a1, y0), V2(r0, a1, y1), V2(r1, a1, y1), 0, y0); };
// 平鋪的石環：一塊一塊的扇形石板，縫與深淺錯開
E.pave = function (b, lod, r0, r1, y, n, c, k, mt) { for (let i = 0; i < n; i++) { const a = i / n * TAU, e = (i + 1) / n * TAU, g = lod ? 0 : .010 / r1; b.mat(mt == null ? M.STONE : mt, c, k * (.86 + .26 * Z.h2(i, r0 * 10 | 0))); b.seed(i * 37); b.face(V2(r1, a + g, y), V2(r1, e - g, y), V2(r0, e - g, y), V2(r0, a + g, y), a * r1, r0 * .7, 0, 1); } };

// ================= 倒懸油燈 =================
// 掛著的鐵燈：銅蓋在上、火在籠中。(0, 0, 0) 是火心；top：鏈往上多長；s 尺寸
E.oil = function (b, lod, s, top) {
  if (lod === 3) return; const n = lod === 0 ? 14 : lod ? 8 : 5, H = .42 * s; b.mat(M.GLOW, E.C.flame).aux(0); b.lathe(0, -.17 * s, 0, [[0, 0], [.085 * s, .07 * s], [.070 * s, .18 * s], [0, .40 * s]], lod === 2 ? 4 : 8);
  b.mat(M.BRONZE, E.C.bronze); b.lathe(0, H * .72, 0, [[.36 * s, -.03 * s], [.37 * s, .01 * s], [.24 * s, .12 * s], [.09 * s, .20 * s], [.055 * s, .34 * s], [0, .36 * s]], n); b.lathe(0, -H * .92, 0, [[0, -.10 * s], [.07 * s, -.04 * s], [.10 * s, .02 * s], [.25 * s, .10 * s], [.27 * s, .15 * s], [.20 * s, .13 * s], [0, .12 * s]], n);
  b.mat(M.IRON, C.iron, .7); const m = lod === 2 ? 3 : 6; for (let i = 0; i < m; i++) { const a = (i + .5) / m * TAU, p = (r, y) => [sin(a) * r * s, y * s, cos(a) * r * s], w = (lod === 2 ? .045 : .022) * s; b.beam(p(.25, -.34), p(.33, -.05), w, w, { noCap: 1 }); b.beam(p(.33, -.05), p(.33, .29), w, w, { noCap: 1 }); }
  if (top > .7 * s) Z.chain(b, Math.max(1, lod), [0, .66 * s, 0], [0, top, 0], 0, .030);
};
// 掛到頂上的一盞；q：燈的選項（R, k, h…），l：第幾廳（醒來之前暗一點）
E.hang = function (o, x, z, y, q) { const v = window.XX.modi.shell.vault(o.cv, o.F.shell && o.F.shell.dome), gy = o.h(x, z) + y, top = q.top || v(x + o.x, z + o.z) - o.y - gy; o.at(x, z, q.yaw || 0, (b, lod) => E.oil(b, lod, q.s || 1, top), { y: gy, r: 3, dark: true, noSh: true, solid: false }); return o.lamp(Object.assign({ x, z, y: gy, h: .42 * (q.s || 1), R: 10, k: 1, c: [1, .47, .18] }, q)); };
// 壁燈：鐵托一碗油，貼牆（原點在牆面，+z 朝廳內）
E.sconce = function (b, lod, s) { if (lod === 3) return; b.mat(M.IRON, C.iron, .8); b.box(0, -.16 * s, .03, .16 * s, .44 * s, .05, { ch: .01, skip: 16 }); b.beam([0, -.10 * s, .04], [0, -.02 * s, .30 * s], .035 * s, .05 * s); b.mat(M.BRONZE, E.C.bronze); b.lathe(0, 0, .30 * s, [[.03 * s, -.04 * s], [.13 * s, .02 * s], [.16 * s, .09 * s], [.13 * s, .07 * s], [0, .06 * s]], lod === 2 ? 5 : 10); b.mat(M.GLOW, E.C.flame).aux(0); b.lathe(0, .07 * s, .30 * s, [[0, 0], [.05 * s, .05 * s], [.04 * s, .12 * s], [0, .26 * s]], lod === 2 ? 4 : 7); };

// ================= 漆柱 =================
// h 高、r 半徑；石礎、朱黑兩截漆身、鐵箍、柱頭往外挑。hoop：在這些高度加鐵環扣（鍊子纏的地方）
E.pillar = function (b, lod, h, r, o) {
  o = o || {}; if (lod === 3) { b.lathe(0, 0, 0, [[r * 1.58, -.6], [r * 1.58, .30], [r * 1.44, .5], [r * 1.10, (o.base || .9) + .05], [r * 1.10, h]], 8); return; } const n = lod === 0 ? 24 : lod ? 14 : 8, i0 = b.nv, bh = o.base || .9;
  b.mat(M.STONE, E.C.pale, .92).aux(0); b.lathe(0, 0, 0, [[r * 1.62, -.5], [r * 1.62, .16], [r * 1.52, .22], [r * 1.36, .26], [r * 1.42, bh * .52], [r * 1.30, bh * .84], [r * 1.12, bh], [r * .98, bh + .02]], lod === 2 ? 8 : n);
  const g = h - bh, lo = bh + g * (o.split || .30); b.mat(M.LACQ, E.C.black); b.lathe(0, 0, 0, [[r * 1.0, bh], [r * 1.01, lo]], n); b.mat(M.LACQ, o.c || E.C.lacq); b.lathe(0, 0, 0, [[r * 1.0, lo], [r * .98, h * .7], [r * .92, h - .9]], n);
  b.mat(M.BRONZE, E.C.bronze, .8); const band = (y, w, k) => b.lathe(0, y, 0, lod === 2 ? [[r * k, 0], [r * k, w]] : [[r * .98, -.02], [r * k, .02], [r * k * 1.02, w * .5], [r * k, w - .02], [r * .98, w + .02]], n); band(lo - .14, .28, 1.07); band(h - 1.05, .20, 1.03); if (lod < 2) { b.mat(M.IRON, C.iron, .75); band(bh + .10, .16, 1.06); band(lerp(lo, h, .42), .14, 1.05); band(lerp(lo, h, .72), .14, 1.04); }
  b.mat(M.STONE, E.C.pale, .8); b.lathe(0, h - .92, 0, [[r * .95, 0], [r * 1.18, .22], [r * 1.28, .30], [r * 1.60, .72], [r * 1.72, .80], [r * 1.72, 1.6]], n);
  for (const y of o.hoop || []) { b.mat(M.IRON, C.iron, .95); band(y, .34, 1.10); if (lod < 2) for (let i = 0; i < 4; i++) { const a = i * PI / 2 + (o.turn || 0); b.push(sin(a) * r * 1.12, y + .10, cos(a) * r * 1.12, a); b.lathe(0, 0, 0, [[.10, -.05], [.12, .04], [.09, .12]], 6); const q = lod ? 6 : 10; for (let j = 0; j < q; j++) { const e = j / q * TAU, f = (j + 1) / q * TAU, w = .24; b.beam([sin(e) * w, -.22 + cos(e) * w, .10], [sin(f) * w, -.22 + cos(f) * w, .10], .055, .055, { up: [0, 0, 1], noCap: 1 }); } b.pop(); } }
  if (o.up !== 0) Z.up(b, i0, 0, h * .55, o.up || .34);
};

// ================= 鐵柵、欄 =================
// 沿弧的一排鐵柵：半徑 r、y0…y1；疏密隨距離
E.bars = function (b, lod, r, y0, y1, a0, a1, gap, w) { if (lod === 3) return; gap = gap * [1, 1.5, 3][lod]; w = (w || .045) * [1, 1.2, 1.9][lod]; const n = Math.max(1, Math.round((a1 - a0) * r / gap)); b.mat(M.IRON, C.iron, .75); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + .5) / n; b.push(sin(a) * r, 0, cos(a) * r, a); b.box(0, y0, 0, w, y1 - y0, w, { skip: 12, a0: .8 }); b.pop(); } };

// ================= 鞋格：黑漆木架，一格一雙（原點在背面中央地面，+z 朝外） =================
E.rack = function (b, lod, nx, ny, sd) {
  const cw = .40, ch = .33, d = .36, W = nx * cw + .06, H = ny * ch + .30, y0 = .18, r = P.rng((sd * .137 + .211) % 1); if (lod === 3) { b.box(0, 0, d / 2, W + .1, H + .12, d + .06, { skip: 4 }); return; }
  b.mat(M.LACQ, E.C.black, .8).aux(0); b.box(0, 0, .03, W, H, .05, { skip: 28, a0: .35, a1: .5 }); b.mat(M.LACQ, E.C.lacq, .9); b.box(0, 0, d / 2, W + .08, y0 - .03, d + .02, { skip: 20 }); for (let j = 0; j <= ny; j++) b.box(0, y0 + j * ch - .015, d / 2 + .01, W, .03, d - .02, { skip: 16 | (lod === 2 ? 4 : 0) }); for (let i = 0; i <= nx; i++) if (lod < 2 || i % 2 === 0) b.box(-W / 2 + .03 + i * cw, y0, d / 2 + .005, lod === 2 ? .05 : .028, ny * ch, d - .03, { skip: 28 });
  for (const s of [-1, 1]) b.box(s * (W / 2 + .02), 0, d / 2 + .01, .07, H, d + .04, { ch: .01, skip: 20 }); b.box(0, H - .10, d / 2 + .02, W + .22, .12, d + .14, { ch: .02, skip: 16 }); if (lod < 2) { b.mat(M.BRONZE, E.C.bronze); for (const s of [-1, 1]) b.box(s * (W / 2 + .02), y0, d + .03, .085, .10, .02, { skip: 16 }); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const e = r(); if (e < .05) { r(); continue; } b.push(-W / 2 + .03 + (i + .5) * cw, y0 + j * ch + .016, d * .52, PI + (r() - .5) * .05); E.pair(b, lod, r, { lo: 1 }); b.pop(); }      // 鞋頭朝裡
};

// ================= 收鞋的櫃檯（+z 朝來客） =================
E.counter = function (b, lod) {
  if (lod === 3) { b.box(0, 0, 0, 4.2, 1.06, .95, { skip: 4 }); return; } b.mat(M.LACQ, E.C.black, .9).aux(0); b.box(0, 0, 0, 4.0, .98, .78, { skip: 12, a0: .5 }); b.mat(M.LACQ, E.C.lacq); b.box(0, .98, 0, 4.24, .08, .98, { ch: .02, skip: 0 }); b.box(0, 0, .02, 4.1, .12, .86, { ch: .02, skip: 4, a0: .5 }); if (lod < 2) { for (let i = 0; i < 5; i++) { const x = -1.6 + i * .8; b.mat(M.LACQ, E.C.lacq, .8); for (const s of [-1, 1]) b.box(x + s * .34, .16, .395, .06, .78, .03, { ch: .008, skip: 16 }); b.box(x, .16, .395, .74, .06, .03, { ch: .008, skip: 16 }); b.box(x, .88, .395, .74, .06, .03, { ch: .008, skip: 16 }); b.mat(M.BRONZE, E.C.bronze); b.lathe(x, .52, .40, [[0, -.05], [.05, -.03], [.05, .03], [0, .05]], 6); }
    b.mat(M.PAPER, [.86, .80, .66]); b.box(-.30, 1.06, .06, .58, .035, .40, { skip: 4 }); b.mat(M.DARK, [1, 1, 1]); b.box(-.30, 1.0962, .06, .012, .001, .38, { skip: 0 }); b.mat(M.WOOD, [.80, .62, .44]); const r = P.rng(.31); for (let i = 0; i < 26; i++) b.box(.62 + (i % 4) * .13, 1.06 + (i >> 2) * .021, -.05 + (r() - .5) * .03, .10, .018, .30, { skip: 0 });      // 一疊空白的木牌
    b.mat(M.WOOD, [.50, .34, .26]); b.box(-1.35, 1.06, .02, .62, .05, .30, { ch: .008, skip: 4 }); b.box(-1.35, 1.06, .16, .62, .075, .02, { skip: 4 }); b.box(-1.35, 1.06, -.12, .62, .075, .02, { skip: 4 }); b.mat(M.LACQ, [.30, .3, .3]); for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) b.box(-1.60 + i * .062, 1.105, -.075 + j * .035 + (j > 3 ? .03 : 0), .046, .024, .024, { skip: 4 });      // 算盤
    b.mat(M.STONE, [.32, .32, .34]); b.box(.22, 1.06, .10, .17, .035, .24, { ch: .01, skip: 4 }); b.mat(M.BAMBOO, [.8, .7, .5]); b.pole([.24, 1.105, -.05], [.20, 1.105, .22], .008, .007, 5, 3); }
  b.push(1.62, 1.06, .02); b.mat(M.BRONZE, E.C.bronze); b.lathe(0, 0, 0, [[.13, 0], [.13, .02], [.03, .05], [.025, .24], [.11, .30], [.13, .35], [0, .33]], lod ? 6 : 12); b.mat(M.GLOW, E.C.flame).aux(0); b.lathe(0, .33, 0, [[0, 0], [.038, .04], [.03, .10], [0, .20]], lod ? 5 : 8); b.pop();
};

// ================= 吊籠：原點在底板中央；門朝 +z =================
E.cage = function (b, lod, top) {
  const W = 1.0, H = 2.5; if (lod === 3) { b.box(0, 0, 0, W * 2, H + .3, W * 2, { skip: 4 }); return; } b.mat(M.PLANK, [.42, .34, .30]).aux(0); b.box(0, .06, 0, W * 2 - .06, .06, W * 2 - .06, { skip: 0 }); b.mat(M.IRON, C.iron, .85); for (const s of [-1, 1]) { b.box(0, 0, s * W, W * 2 + .14, .14, .14, { ch: .02, skip: 0 }); b.box(s * W, 0, 0, .14, .14, W * 2 - .14, { ch: .02, skip: 0 }); b.box(0, H, s * W, W * 2 + .14, .12, .14, { ch: .02, skip: 0 }); b.box(s * W, H, 0, .14, .12, W * 2 - .14, { ch: .02, skip: 0 }); for (const t of [-1, 1]) b.box(s * W, .12, t * W, .13, H - .1, .13, { ch: .02, skip: 12 }); }
  const n = lod === 0 ? 9 : lod ? 6 : 3; b.mat(M.IRON, C.iron, .7); for (let k = 0; k < 4; k++) { b.push(0, 0, 0, k * PI / 2); for (let i = 1; i < n; i++) b.box(-W + i * 2 * W / n, .12, W, lod === 2 ? .06 : .035, H - .1, lod === 2 ? .06 : .035, { skip: 12 }); b.box(0, 1.15, W, W * 2, .06, .05, { skip: 0 }); b.beam([-W, H + .1, W], [0, H + .85, 0], .07, .09); b.pop(); }
  b.mat(M.BRONZE, E.C.bronze); b.lathe(0, H + .72, 0, [[.16, 0], [.20, .10], [.12, .24], [.05, .30], [0, .36]], lod ? 6 : 12); if (lod < 2) { b.box(W * .62, 1.02, W + .05, .24, .30, .08, { ch: .015, skip: 0 }); b.mat(M.DARK, [1, 1, 1]); b.box(W * .62, 1.10, W + .092, .035, .09, .004, { skip: 0 }); } Z.chain(b, Math.max(1, lod), [0, H + 1.0, 0], [0, top, 0], 0, .055);
};

// 登記到第一層；同一個 tag 再登記一次就換掉舊的掛鉤（開發時整檔重載用）
E.reg = (tag, part) => { const MD = window.XX.modi, F = MD.floor('well', 1); for (const h of MD.HOOKS) if (part[h]) { F.H[h] = F.H[h].filter(q => q.e1 !== tag); part[h].e1 = tag; } return MD.floor('well', 1, part); };
