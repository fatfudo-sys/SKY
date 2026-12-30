// 99-qz-ways.js — 往來青州的兩樣東西：城外的泊舟台（牌坊、繫舟樁、挑燈）與傳送陣（三階石臺、四根角柱、陣碑）。位置與整地在 98-z-travel-ground.js，光在 99-s-qzarray.js。
//   每個地方：r.dock 泊舟台、r.array 傳送陣；r.gate（「傳送陣」互動點、自動尋路的終點）＝陣心；r.arrive 仍是劇情的基準點。
//   API: XX.qzWays = { array(id) 陣的光, light(id), stepOff(id) 傳送落腳處, near(id, x, z, d) 人在這地方的泊台或陣邊 }
(() => {
'use strict';
const XX = window.XX, K = XX && XX.qzKit, T = XX && XX.qzTravel, QZ = XX && XX.qingzhou, W2 = XX && XX.ch2World; if (!K || !K.parts || !T || !QZ) return;
const { M, parts: P } = K, TC = P.TC, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, lerp = (a, b, t) => a + (b - a) * t;
const wd = w => { const i = K.WORDS.indexOf(w); return i >= 0 ? i : K.WORDS.push(w) - 1; }, W_DOCK = wd('飛舟渡'), W_ARR = wd('傳送陣');
// 宗門的陣不在平原：廣場東南，太極試劍台的對面
const SECT = { id: 'qz_yunmeng', kind: 'array', x: -19, z: -32, yaw: .81, y: 150, k: .8 };
const LT = [1.10, 1.09, 1.04], GY = [.92, .94, .94], DK = [.50, .52, .56], GOLD = [1.45, 1.18, .66], JADE = [.20, .40, .31];
// 各地的光色與石色：c 光；st 石；hn 角柱；in 鑲嵌
const LOOK = {
  qz_city: { c: [1, .78, .32] }, qz_forest: { c: [.36, 1, .58], st: [.86, .92, .84], hn: [.42, .52, .38] }, qz_mine: { c: [1, .66, .26], st: [.86, .82, .76], hn: [.44, .40, .36] }, qz_lake: { c: [.26, .66, 1] },
  qz_grotto_bixia: { c: [.40, 1, .80] }, qz_bone_cave: { c: [.46, .95, .42], st: [.66, .68, .66], hn: [1.12, 1.05, .90], in: [.26, .32, .22] }, qz_danxia: { c: [1, .46, .16], st: [.96, .84, .76], hn: [.52, .36, .30] },
  qz_ziyun: { c: [.66, .48, 1] }, qz_grotto_sword: { c: [.82, .90, 1], hn: [.52, .56, .62] }, qz_blood_altar: { c: [1, .20, .20], st: [.46, .43, .45], hn: [.30, .24, .26], in: [.42, .08, .08] }, qz_beast_valley: { c: [.78, .92, .30], hn: [.50, .44, .32] },
  qz_talisman_peak: { c: [1, .74, .36] }, qz_qinglan: { c: [.40, .88, 1] }, qz_east_sea: { c: [.22, .72, 1], hn: [.42, .56, .60] }, qz_arena_island: { c: [.92, .84, .50] }, qz_ziyun_foot: { c: [.62, .44, 1], st: [.74, .73, .80], hn: [.42, .40, .50] },
  qz_market: { c: [.52, .66, 1] }, qz_yunmeng: { c: [.36, .84, 1] }
};
const at = (p, fn) => (b, lod) => { b.push(p.x, p.y, p.z, p.yaw); fn(b, lod); b.pop(); };
const lampAt = (p, lx, y, lz, o) => { const s = sin(p.yaw), c = cos(p.yaw), l = Object.assign({ x: p.x + lx * c + lz * s, z: p.z - lx * s + lz * c, R: 8, k: .9, h: .5, c: [1, .62, .30], ck: 0 }, o); Object.defineProperty(l, 'y', { configurable: true, enumerable: true, get: () => (p.y == null ? 0 : p.y) + y }); return K.lamp(l); };

// ---- 傳送陣 ---------------------------------------------------------------------------------------------------------------
const TOP = .46, TRI = [7, 3, 5, 1, 6, 2, 4, 0], mix = (pts, m) => { const o = []; for (let i = 0; i < pts.length - 1; i++) { const p = [pts[Math.max(i - 1, 0)], pts[i], pts[i + 1], pts[Math.min(i + 2, pts.length - 1)]]; for (let j = 0; j < m; j++) { const t = j / m; o.push([0, 1, 2].map(k => .5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t * t * t))); } } o.push(pts[pts.length - 1]); return o; };
const HORN = [[5.0, TOP, .44], [5.22, 2.0, .38], [5.10, 3.9, .30], [4.55, 5.3, .21], [3.75, 6.15, .10]];   // 角柱：半徑、高、粗
function array(p) {
  const L = LOOK[p.id] || {}, st = L.st || LT, hn = L.hn || [.40, .52, .47], inl = L.in || JADE, k = p.k || 1, R = r => r * k;
  K.add({ x: p.x, z: p.z, k: 'ways', fn: at(p, (b, lod) => {
    const F = P.floor, n = lod === 0 ? 64 : lod === 1 ? 36 : 18, y = TOP + .004, f = lod < 2;
    b.mat(M.STONE, st); b.lathe(0, 0, 0, [[R(6.3), -.7], [R(6.3), .11], [R(6.22), .15], [R(5.86), .15], [R(5.86), .27], [R(5.78), .31], [R(5.42), .31], [R(5.42), .42], [R(5.34), TOP], [0, TOP]], n);
    if (lod === 3) { for (let i = 0; i < 4; i++) { const a = (i + .5) * PI / 2; b.pole([sin(a) * R(5.0), .3, cos(a) * R(5.0)], [sin(a) * R(5.2), 3.2, cos(a) * R(5.2)], .42 * k, .34 * k, 6, 0); } b.box(0, .3, -R(5.55), 1.1, 2.6, .4); return; }
    b.mat(M.FLAG, st.map(v => v * .92)).aux(0); F.ring(b, R(1.7), R(3.3), y, n); b.mat(M.STONE, DK.map(v => v * (st[0] < .6 ? .6 : 1))); F.ring(b, R(3.3), R(3.52), y + .002, n); F.ring(b, R(4.42), R(4.62), y + .002, n); F.ring(b, R(1.5), R(1.7), y + .002, n);
    b.mat(M.CERAMIC, inl); F.ring(b, R(3.52), R(4.42), y + .003, n); b.mat(M.BRONZE, GOLD); for (const r of [5.18, 4.52, 3.41, 1.6]) F.ring(b, R(r - .035), R(r + .035), y + .012, n);
    if (f) { b.mat(M.STONE, st.map(v => v * 1.06)); for (const r of [1.5, 1.7, 3.3, 3.52, 4.42, 4.62]) if (lod === 0 || r > 3) F.bead(b, R(r), y, .06, .024, n); F.taiji(b, R(1.46), y + .002, [1.2, 1.19, 1.15], [.36, .38, .42], lod === 0);
      b.mat(M.BRONZE, GOLD); for (let i = 0; i < 8; i++) { b.push(0, 0, 0, i * PI / 4); for (let j = 0; j < 3; j++) { const z = R(3.70 + j * .27), q = (x0, x1) => b.box((x0 + x1) / 2 * k, y, z, (x1 - x0) * k, .022, .13 * k); if (TRI[i] >> j & 1) q(-.58, .58); else { q(-.58, -.09); q(.09, .58); } } b.pop(); }
      if (lod === 0) { b.mat(M.STONE, st.map(v => v * 1.04)); F.petals(b, R(4.66), R(5.12), y, 28, .05, .022, 7); } }
    // 四根角柱：石座、彎角、銅箍、柱身的符
    for (let i = 0; i < 4; i++) { const a = (i + .5) * PI / 2; b.push(0, 0, 0, a); b.mat(M.STONE, st); if (f) b.lathe(0, TOP - .15, R(4.98), [[.80, 0], [.80, .2], [.70, .26], [.62, .30], [.62, .50], [.70, .54], [.60, .62], [0, .62]].map(q => [q[0] * k, q[1] * k]), lod ? 10 : 20); else b.box(0, .3, R(4.98), 1.4 * k, .6 * k, 1.4 * k);
      const w = f ? mix(HORN, lod ? 2 : 4) : HORN, sg = lod === 0 ? 14 : lod === 1 ? 8 : 5; b.mat(M.STONE, hn); for (let j = 0; j < w.length - 1; j++) b.pole([0, w[j][1] * k, w[j][0] * k], [0, w[j + 1][1] * k, w[j + 1][0] * k], w[j][2] * k, w[j + 1][2] * k, sg, j === w.length - 2 ? 2 : 0);
      if (f) { b.mat(M.BRONZE, GOLD); for (const j of lod ? [2, 4, 6] : [3, 6, 9, 12]) { const A = w[j], B = w[j + 1], l = hyp(B[0] - A[0], B[1] - A[1]), t = .13 / l; b.pole([0, A[1] * k, A[0] * k], [0, lerp(A[1], B[1], t) * k, lerp(A[0], B[0], t) * k], A[2] * 1.13 * k, A[2] * 1.12 * k, sg, 3); } }
      b.mat(M.CERAMIC, L.c.map(v => .25 + v * .75)); b.lathe(0, 6.12 * k, R(3.62), [[0, 0], [.20 * k, .30 * k], [.16 * k, .52 * k], [0, .95 * k]], f ? 6 : 4); if (f) { b.mat(M.BRONZE, GOLD); b.lathe(0, 6.05 * k, R(3.70), [[.05 * k, 0], [.17 * k, .14 * k], [.20 * k, .30 * k]], lod ? 6 : 12); } b.pop(); }
    // 陣碑：背後一方，「傳送陣」三字
    b.push(0, .15, -R(5.62)); b.mat(M.STONE, st); b.box(0, 0, 0, 1.5, .34, .8, { ch: .04 }); b.mat(M.STONE, hn.map(v => v * 1.15)); b.tbox(0, .34, 0, 1.06, .34, .94, .28, 2.2); b.mat(M.STONE, st); b.tbox(0, 2.54, 0, 1.2, .46, .7, .24, .28); if (f) { b.mat(M.BRONZE, GOLD); b.lathe(0, 2.80, 0, [[.10, 0], [.15, .08], [.05, .18], [0, .30]], 8); } P.textBoard(b, lod, 0, .62, .17, .74, 1.7, W_ARR, TC.dark, 1, { two: 1, fc: GOLD }); b.pop();
  }) });
  p.lamps = [lampAt(p, 0, 2.2, 0, { R: 11 * k, k: .85, c: L.c, h: 0 })];
}

// ---- 泊舟台 ---------------------------------------------------------------------------------------------------------------
const DW = 5.9, DL = 16.9, DT = .30;       // 半寬、半長、台面高
function dock(p) {
  const L = LOOK[p.id] || {}, st = L.st || LT, md = st.map(v => v * .9), o = (z, fn) => K.add({ x: p.x + sin(p.yaw) * z, z: p.z + cos(p.yaw) * z, k: 'ways', fn: at(p, fn) });
  for (const e of [-1, 1]) o(e * DL / 2, (b, lod) => {     // 台身分前後兩半
    const cz = e * DL / 2; b.mat(M.ASHLAR, md).aux(1); b.box(0, -.9, cz + e * .22, DW * 2 + .9, 1.05, DL + .44, { skip: 0 }); b.box(0, 0, cz, DW * 2, DT - .005, DL, { skip: 4 }); if (lod === 3) return;
    b.mat(M.FLAG, st).aux(0); b.face([-DW + .42, DT + .004, e > 0 ? DL - .42 : 0], [DW - .42, DT + .004, e > 0 ? DL - .42 : 0], [DW - .42, DT + .004, e > 0 ? 0 : -DL + .42], [-DW + .42, DT + .004, e > 0 ? 0 : -DL + .42], -DW, 0);
    b.mat(M.STONE, st.map(v => v * 1.04)); for (const s of [-1, 1]) b.box(s * (DW - .2), DT - .12, cz, .44, .15, DL, { ch: lod ? 0 : .02 }); b.box(0, DT - .12, e * (DL - .2), DW * 2, .15, .44, { ch: lod ? 0 : .02 });
    if (lod > 1) return; b.mat(M.BRONZE, GOLD); for (const s of [-1, 1]) b.box(s * 3.55, DT, cz, .07, .014, DL - 1.6); for (let i = 0; i < 4; i++) { const z = e * (2 + i * 3.8), q = .55; b.beam([-q, DT + .008, z - q], [0, DT + .008, z], .10, .014); b.beam([q, DT + .008, z - q], [0, DT + .008, z], .10, .014); }      // 台面的泊位線與箭頭
  });
  // 繫舟樁與纜繩：左右各四根
  for (const e of [-1, 1]) o(e * 7, (b, lod) => {
    for (const s of [-1, 1]) for (const z of [e * 3.4, e * 11.2]) { const x = s * (DW - .62); b.mat(M.STONE, st); if (lod > 1) { b.box(x, DT, z, .5, .95, .5); continue; } b.box(x, DT, z, .66, .16, .66, { ch: .02 }); b.lathe(x, DT + .16, z, [[.24, 0], [.21, .45], [.20, .52], [.33, .60], [.34, .72], [.24, .82], [0, .86]], lod ? 8 : 16); b.mat(M.STRAW, [.84, .74, .54]); for (let i = 0; i < 3; i++) b.lathe(x, DT + .34 + i * .08, z, [[.23, 0], [.27, .035], [.23, .07]], lod ? 7 : 14); if (!lod) { let a = null; for (let i = 0; i <= 10; i++) { const t = i / 10, g = t * 5.2, r = .42 + .16 * sin(t * 9), q = [x - s * (.25 + .30) + cos(g) * r * .7, DT + .03, z + sin(g) * r]; if (a) b.pole(a, q, .032, .032, 5, 0); a = q; } } }
  });
  // 牌坊：船頭前，進出都從底下走
  o(DL - 1.3, (b, lod) => {
    b.push(0, DT, DL - 1.3); const H = 5.5, X = 3.5, rd = L.hn && st[0] < .8 ? L.hn : TC.red; if (lod === 3) { for (const s of [-1, 1]) b.box(s * X, 0, 0, .75, H, .8); b.pop(); return; }
    for (const s of [-1, 1]) { b.mat(M.STONE, st); b.box(s * X, 0, 0, .95, .30, 1.7, { ch: .03 }); b.tbox(s * X, .30, 0, .72, 1.35, .60, .62, .82); P.column(b, lod, s * X, .30, 0, H - .3, .24, rd, { m: M.LACQ, stone: false }); if (lod < 2) { for (const z of [-1, 1]) { b.mat(M.LACQ, rd); b.beam([s * X, 2.7, 0], [s * X, .42, z * .74], .13, .13); } b.mat(M.BRONZE, GOLD); b.lathe(s * X, 1.12, 0, [[.25, 0], [.275, .03], [.275, .16], [.25, .19]], 14); } }
    b.mat(M.LACQ, rd); b.box(0, H - 1.72, 0, X * 2 + .3, .30, .24, { ch: .02, skip: 0 }); b.box(0, H - .42, 0, X * 2 + 1.1, .42, .32, { ch: .02, skip: 0 }); b.mat(M.LACQ, TC.green); b.box(0, H - 1.42, 0, X * 2 - .4, 1.0, .08, { skip: 0 }); P.textBoard(b, lod, 0, H - 1.44, .10, 2.7, .98, W_DOCK, TC.dark, 1, { fc: GOLD }); b.push(0, 0, 0, PI); P.textBoard(b, lod, 0, H - 1.44, .10, 2.7, .98, W_DOCK, TC.dark, 1, { fc: GOLD }); b.pop();
    if (lod < 2) for (let i = 0; i <= 6; i++) P.dougong(b, lod, lerp(-X, X, i / 6), H, 0, .55, TC.green); P.roof(b, lod, { kind: 'gable', hw: X + .5, hd: .75, ov: .62, ovx: .5, cy: H + .32, rh: 1.05, up: .4, rich: 1, wood: rd, tint: [.52, .68, .70], sd: 31 }); for (const s of [-1, 1]) P.lantern(b, lod, s * 2.35, H - 2.35, .02, .27, [1, .50, .22], { cord: .34 }); b.pop();
  });
  // 四角挑燈、候船的長凳與貨箱、船尾一桿風旗
  o(0, (b, lod) => { for (const s of [-1, 1]) for (const z of [-7.2, 7.4]) { P.hookLamp(b, lod, s * (DW - .32), DT, z, -s, .2, [1, .62, .30]); } });
  o(-DL + 2, (b, lod) => {
    if (lod === 3) { b.box(4.4, DT, -14.6, 1.5, .9, 1.5); b.pole([-5.1, DT, -15.9], [-5.1, 6.4, -15.9], .16, .12, 5, 0); return; } b.mat(M.STONE, st); b.box(-5.1, DT, -15.9, .8, .5, .8, { ch: .04 }); b.mat(M.WOOD, TC.mid); b.pole([-5.1, DT + .5, -15.9], [-5.1, 6.6, -15.9], .11, .07, lod ? 6 : 10, 2); b.mat(M.BRONZE, GOLD); b.lathe(-5.1, 6.6, -15.9, [[.09, 0], [.14, .08], [.05, .2], [0, .42]], 8);
    const c = L.c.map(v => .18 + v * .5); b.mat(M.CLOTH, c); b.sheet((u, v) => [-5.1 + .06 + u * 2.3, 6.3 - v * (1.1 - u * .55) - .1 * u, -15.9 + .22 * u * sin(u * 7)], lod ? 4 : 12, lod ? 1 : 4, 2.3, 1.1, u => u); if (lod > 1) { b.mat(M.PLANK, TC.wood); b.box(4.4, DT, -14.6, 1.4, .8, 1.4); return; } const r = P.rng(.31); P.crate(b, lod, 4.6, DT, -14.9, .9, .75, .8); P.crate(b, lod, 4.7, DT + .75, -14.85, .6, .5, .6); P.crate(b, lod, 3.9, DT, -14.0, .7, .55, .6); P.jar(b, lod, 5.0, DT, -13.9, .26, .6, [.42, .34, .28], 1); void r;
  });
  p.lamps = []; for (const s of [-1, 1]) for (const z of [-7.2, 7.4]) p.lamps.push(lampAt(p, s * (DW - .76), DT + 2.2, z, { R: 7.5, k: .8 })); for (const s of [-1, 1]) p.lamps.push(lampAt(p, s * 2.35, DT + 3.1, DL - 1.2, { R: 7, k: .8, c: [1, .52, .24] }));
}

for (const id in T) { const r = QZ.region(id); if (!r) continue; r.dock = T[id].dock; r.array = T[id].array; r.gate = { x: r.array.x, z: r.array.z }; dock(T[id].dock); array(T[id].array); }
array(SECT); if (K.space) K.space(SECT.x, SECT.y, SECT.z);

// ---- 陣的明滅、傳送落腳 ---------------------------------------------------------------------------------------------------
const H = {}, ALL = Object.keys(T).map(id => T[id].array).concat(SECT), lit = id => id === 'qz_yunmeng' || !!W2 && W2.state.arrays.indexOf(id) >= 0;
XX.onReady(() => {
  if (!XX.qzArray) return; const sync = () => { for (const p of ALL) { const h = H[p.id]; if (!h) continue; const v = lit(p.id) ? 1 : 0; if (v !== h.on) { h.on = v; if (v && h.init) XX.qzArray.flare(h, 1.2); } for (const l of p.lamps) l.off = !v; h.init = 1; } };
  let made = 0, t = 0; const make = () => { for (const p of ALL) if (p.y != null && !H[p.id]) { if (p.y == null) continue; const k = p.k || 1; H[p.id] = XX.qzArray.add({ x: p.x, y: p.y + TOP + .02, z: p.z, yaw: p.yaw, c: LOOK[p.id].c, on: 0, s: k }); made++; } };
  XX.reg('tick', dt => { if ((t -= dt) > 0) return; t = .5; if (made < ALL.length) make(); sync(); }, 'qzWays'); make(); sync();
  const N = XX.nav; if (N && N.anchors && XX.groundY) { let n = 0; for (const id in T) { const d = T[id].dock, r = QZ.region(id); if (d.y == null || !r) continue; const s = sin(d.yaw), c = cos(d.yaw), P3 = (x, z) => [x, XX.groundY(x, z, d.y + 1.5), z]; N.anchors.push({ map: 'qz', id: 'tv_' + id, pts: [-9, 0, 9, 19].map(f => P3(d.x + s * f - (f < 14 ? c * 4.4 : 0), d.z + c * f + (f < 14 ? s * 4.4 : 0))) }); n++; } if (n && N.regraph) N.regraph(); }
}, 'qz:ways');
const arrayOf = id => (id === 'qz_yunmeng' ? SECT : T[id] && T[id].array) || null;
XX.qzWays = {
  sect: SECT, array: id => H[id] || null, lit, flare(id) { const h = H[id]; if (h) XX.qzArray.flare(h); },
  /** 傳送過來站在陣心，面向來路 */ stepOff(id) { const p = arrayOf(id); return p && p.y != null ? { x: p.x, z: p.z, y: p.y + TOP, yaw: p.yaw } : null; },
  near(id, x, z, d) { const q = T[id]; return !!q && (hyp(q.dock.x - x, q.dock.z - z) < (d || 24) || hyp(q.array.x - x, q.array.z - z) < (d || 24)); }
};
// 劇情擺人擺怪的時候，別擺到泊台和陣上
XX.onReady(() => { if (XX.saga && XX.saga.blockers) XX.saga.blockers.push((x, z) => { for (const id in T) { const a = T[id].array, d = T[id].dock; if (hyp(x - a.x, z - a.z) < 7.2 * (a.k || 1)) return true; const X = x - d.x, Z = z - d.z; if (Math.abs(X) + Math.abs(Z) > 34) continue; const s = sin(d.yaw), c = cos(d.yaw); if (Math.abs(X * c - Z * s) < DW + 1 && Math.abs(X * s + Z * c) < DL + 1) return true; } return false; }); }, 'qz:ways-saga');
})();
