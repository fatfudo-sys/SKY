// 99-rz-mz-4-sky.js — 城寨的天際線：各座塔與烽火、兩道暗紅瀑與石槽、黑岩峰簇、峰頂小塔、地圖外的岩針。
//   · 岩峰不是一根圓錐：Z.crag 由一根主柱與幾根斷柱併成，柱身多角、逐層收、每層轉一點，頂端斜斷或留平台（可以立塔）。
//   · 岩針在地圖邊外，依「由壇心看出去的方位、距離」擺，沒有碰撞也不投影；紅月（方位 195 度）前面留一道缺口。天色、霧在 99-rz-mz-6-state.js。
(() => {
  'use strict';
  const XX = window.XX, Z = XX && XX.mz, K = XX && XX.qzKit; if (!Z || !Z.wall) return;
  const L = Z.L, C = Z.C, M = K.M, P = K.parts, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, lerp = Z.lerp, sst = Z.sst, T = L.towers, H2 = Z.h2;
  const add = (d, s, h, o, fn) => Z.add(d, s, h, Object.assign({ k: 'mzsky' }, o), fn), ground = (d, s) => { const p = Z.uv(d, s); return XX.qingming.hq(p[0], p[1]); };

  // ---- 一根斷柱：r 底半徑、h 高、y0 埋深、top 頂的寬（0 尖 … .7 平台）、K 角數 ----
  function shaft(b, lod, x, y, z, r, h, y0, top, sd, lx, lz) {
    const n = [17, 12, 8, 7][lod], m = [16, 11, 7, 5][lod], N = 5 + (H2(sd * 91 | 0, 3) * 3 | 0), ly = Math.max(3, Math.round((h + y0) / (6 + 5 * H2(sd * 77 | 0, 5)))), flat = top > .3, sp = H2(sd * 47 | 0, 6) < .4, s1 = .48 + .18 * H2(sd * 53 | 0, 1), s2 = .80 + .10 * H2(sd * 31 | 0, 2), w1 = flat ? .92 : .84, w2 = flat ? .84 : sp ? .52 : .66, tip = flat ? top : sp ? .12 : .30, cut = flat ? 0 : sp ? .5 : 1.25, ca = sd * 9;
    const prof = t => t < s1 ? lerp(1.14, .92, Math.pow(t / s1, .5)) : t < s2 ? lerp(w1, flat ? w1 * .94 : w2 * 1.08, Math.pow((t - s1) / (s2 - s1), 1.3)) : flat ? lerp(w2, tip, (t - s2) / (1 - s2)) : lerp(w2, tip, Math.pow((t - s2) / (1 - s2), sp ? .85 : 1.5)), lay = [];
    for (let j = 0; j <= ly; j++) lay.push([(H2(j, sd * 19 | 0) - .5) * (lod > 1 ? .5 : 1), .92 + .14 * H2(j, sd * 7 | 0), (H2(j, sd * 23 | 0) - .5) * .18, (H2(j, sd * 29 | 0) - .5) * .18]);
    const at = (i, j) => { const a = -(i % n) / n * TAU, t = Math.min(1, j / (m - .5)), jt = (lod > 1 ? .9 : 2.2) * (Z.vn(cos(a) * 1.5 + sd * 3, sin(a) * 1.5 + 7) - .5) + .5 * H2(i % n, sd * 11 | 0), tp = Math.min(1, Math.max(0, t + (flat ? .04 : .30) * (Z.vn(cos(a) * 1.7 + sd * 5, sin(a) * 1.7 + 3) - .5) * Math.min(1, (1 - t) * 5) * Math.min(1, t * 3))), k = Math.min(ly, Math.max(0, Math.floor(t * ly + jt))), g = lay[k], e = TAU / N, u = -a + g[0], c = ((u % e) + e) % e - e / 2, f = Math.min(1, Math.max(0, t * ly + jt - k)), q = j >= m ? 0 : r * prof(tp) * g[1] * lerp(1, cos(e / 2) / cos(c), .9) * (1.06 - .12 * f) * (1 + .20 * (Z.vn(cos(a) * 2.3 + sd * 9, t * h * .22 + sin(a) * 2.3) - .5)), tl = t > s2 ? (cos(a + ca) - .3) * q * cut * (t - s2) / (1 - s2) : 0; return [x + lx * t * t + g[2] * r * Math.min(1, t * 3) + cos(a) * q, y - y0 + (h + y0) * t + tl, z + lz * t * t + g[3] * r * Math.min(1, t * 3) + sin(a) * q]; };
    if (lod === 3) { P.surf(b, (i, j) => { const q = at(Math.round(i * n), Math.round(j * m)); return [q[0], q[1], q[2], 0, 0]; }, n, m, false); return; }
    // 每一面各自平塗法線：岩面才有稜有角
    b.mat(M.ROCK, C.rock, .86 + .30 * H2(sd * 13 | 0, 7)).aux(3); b.seed(40); let A = []; for (let i = 0; i <= n; i++) A.push(at(i, 0)); for (let j = 0; j < m; j++) { const B = []; for (let i = 0; i <= n; i++) B.push(at(i, j + 1)); const o = v => .46 + .54 * Math.min(1, v / m * 2.2 + .05); for (let i = 0; i < n; i++) b.face(A[i], A[i + 1], B[i + 1], B[i], 0, 0, 0, o(j), o(j + 1)); A = B; }
  }
  // ---- 峰簇：o = { r, h, sd, n 斷柱數, top, lean:[x, z], y0, spread } ----
  Z.crag = function (b, lod, x, y, z, o) {
    const y0 = o.y0 === undefined ? 9 : o.y0, n = o.n === undefined ? 5 : o.n, ln = o.lean || [0, 0], sp = o.spread || 1; shaft(b, lod, x, y, z, o.r * .80, o.h, y0, o.top || 0, o.sd, ln[0], ln[1]);
    for (let i = 0; i < n; i++) { const u = H2(i, o.sd * 37 | 0), v = H2(i + 9, o.sd * 59 | 0), a = i * 2.4 + o.sd * 5, q = o.r * (.52 + .42 * u) * sp, r = o.r * (.52 - .18 * u), h = o.h * (.36 + .50 * v) * (i === 0 ? 1.12 : 1); shaft(b, lod, x + cos(a) * q, y, z + sin(a) * q, r, h, y0, 0, o.sd * 1.7 + i * .83, cos(a) * r * -.3, sin(a) * r * -.3); }
  };
  const low = (d, s, r) => Math.min(ground(d, s), ground(d + r * .7, s), ground(d - r * .7, s), ground(d, s + r * .7), ground(d, s - r * .7)) - 1;
  const crag = (d, s, o) => { (Z.crags = Z.crags || []).push([d, s, o.r, o.y1]);   /* 輿圖照這張表畫黑峰 */ const h0 = o.h0 === undefined ? low(d, s, o.r) : o.h0; add(d, s, h0, {}, (b, lod) => Z.crag(b, lod, 0, 0, 0, Object.assign({}, o, { h: o.y1 - h0 }))); return h0; };

  // ================= 塔 =================
  const tw = (q, o) => Z.towerAt(q.d, q.s, q.h, Object.assign({ w: q.w }, o));
  // 塔的掛飾：朝壇心與外側各一條長幡、第一層簷角四盞紅燈、頂窗遠光
  function dress(q, base, st, o) {
    o = o || {}; const w0 = st[0][0], e = w0 / 2 + .95, y = base + st[0][1] - .9, all = base + st.reduce((a, r) => a + r[1], 0);
    add(q.d, q.s, q.h, { solid: false }, (b, lod) => { if (lod === 3) return; Z.four(b, 1, 1, (w, g, i) => { if (o.flags !== 0 && i === (o.side || 0)) { const h = Math.min(base * .52, 11); Z.banner(b, lod, 0, base - .9, w0 / 2 + 1.0, w0 * .34, h, { tear: .3, at: .22 }); if (lod < 2) { b.mat(M.IRON, C.iron, .8); for (const s of [-1, 1]) b.beam([s * w0 * .15, base - .7, w0 / 2 - .1], [s * w0 * .15, base - .8, w0 / 2 + 1.05], .09, .12); } } if (lod < 2) b.pole([e, y + .9, e], [e, y + .25, e], .016, .016, 3, 0); Z.redLamp(b, lod, e, y - .1, e, .24, 0); }); });
    for (const [a, c] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) Z.lamp(q.d, q.s, q.h, a * e, y - .1, c * e, { R: 5, k: .9, h: .34 }); if (o.far !== 0) Z.lamp(q.d, q.s, q.h, 0, all - .4, st[st.length - 1][0] / 2 + 1.7, { R: 0, k: 1.3, h: .42, pri: 1, far: 900 });
  }
  const TW = { west: [24, [[6.8, 4.6], [5.6, 4.0]], 5, 'M'], east: [27, [[7.2, 4.8], [6.0, 4.2]], 9, 'M'], blood: [16, [[6.0, 4.2], [4.8, 3.6]], 13, 'M', 3], bell: [12, [[6.4, 5.2]], 17, 'M'], ridge: [9, [[5.6, 4.0], [4.4, 3.4]], 23, 'S'], gate: [12, [[6.0, 4.2]], 29, 'M'], spur: [6.5, [[5.4, 3.4], [4.3, 2.9]], 41, 'S', 3], crow: [4.5, [[5.0, 3.2], [4.0, 2.6]], 43, 'S'] };
  for (const k in TW) { const [base, st, sd, size, side] = TW[k]; tw(T[k], { base, st, sd, size }); dress(T[k], base, st, { side }); }
  // 烽臺：收分石臺、四角石牙、三腳大火盆，火晝夜不熄
  { const q = T.beacon; add(q.d, q.s, q.h, {}, (b, lod) => { const w = 7, H = 13; if (lod === 3) { b.tbox(0, -2, 0, w + 1, w + 1, w - 2, w - 2, H + 2, {}); return; } b.mat(M.ASHLAR, C.stone).aux(1); const i0 = b.nv; b.tbox(0, -2, 0, w + .9, w + .9, w - 1.8, w - 1.8, H + 2, { skip: 4, a0: .6 }); Z.up(b, i0, H - 7, H, .35); b.mat(M.STONE, C.pale, .8); b.box(0, H * .45, 0, w - .1, .4, w - .1, { ch: .05, skip: 0 }); b.box(0, H - .5, 0, w - .9, .6, w - .9, { ch: .05, skip: 0 }); Z.four(b, 1, 1, () => { Z.crown(b, lod, -w / 2 + .6, w / 2 - .6, H, w / 2 - .85); Z.horn(b, lod, [w / 2 - 1, H + .6, w / 2 - 1], .707, .707, 2.6); }); Z.brazier(b, lod, 0, H, 0, 2.2); });
    Z.fire(q.d, q.s, q.h, 0, 13, 0, 2.2, { pri: 1, h: 2.6, k: 1.5, far: 900 }); }

  // ================= 暗紅瀑 =================
  // 黑石水槽由岩壁伸出，水越過槽口散成幾股，半途打在岩坎上再散一次；潭是暗紅的靜水
  L.falls.forEach((F, i) => {
    const H = F.top - F.h, zb = -F.back, lip = zb + 4.0, W = i ? 1.35 : 1.6;
    // 岩壁：中間平頂，兩側高；東瀑緊貼東塔，塔那一側的岩要矮，不可吞掉窗
    crag(F.d + F.back + 3.6, F.s + (i ? 1.2 : 0), { r: i ? 5.6 : 6.6, y1: F.top + 1.0, h0: F.h - 1, sd: 8.3 + i, top: .72, n: 3, spread: .8 }); crag(F.d + F.back + (i ? .9 : 4.4), F.s + (i ? 3.4 : 6.6), { r: i ? 2.5 : 4.6, y1: F.top + (i ? 8 : 12), h0: F.h - 1, sd: 3.1 + i, n: i ? 2 : 4, spread: .8 });   // 東瀑外側要細：第二條路（way3）就在後面
   
    if (i) crag(F.d + F.back + 1.5, F.s - 4.6, { r: 2.9, y1: F.top - 10, h0: F.h - 1, sd: 5.7, n: 3, spread: .7 }); else crag(F.d + F.back + 4.6, F.s - 7.2, { r: 5.2, y1: F.top + 8, h0: F.h - 1, sd: 5.9, n: 4, spread: .8 });
    add(F.d, F.s, F.h, {}, (b, lod) => {   // 石槽、半途的岩坎
      if (lod === 3) { b.box(0, H - 1.1, zb + 1, W * 2 + 1.2, 1.0, 6.4, { skip: 0 }); return; }
      b.mat(M.ASHLAR, C.stone).aux(0); b.box(0, H - 1.15, zb + .8, W * 2 + 1.3, .85, 6.4, { ch: .06, skip: 0 }); for (const s of [-1, 1]) { b.box(s * (W + .36), H - .3, zb + .7, .62, 1.05, 6.6, { ch: .05, skip: 4 }); b.mat(M.STONE, C.pale, .85); b.box(s * (W + .36), H + .74, zb + .7, .82, .20, 6.8, { ch: .04, skip: 0 }); b.mat(M.STONE, C.pale, .8); b.beam([s * W * .8, H - 5.0, zb + .6], [s * W * .8, H - 1.1, lip - .7], .7, .8, { up: [0, 0, 1] }); Z.horn(b, lod, [s * (W + .36), H + .9, lip - .2], s * .5, .86, 1.7); b.mat(M.ASHLAR, C.stone).aux(0); }
      const y = H * .40, nq = lod === 2 ? 2 : 4; for (let q = 0; q < nq; q++) { b.mat(M.ROCK, C.rock).aux(3); b.lump((q / (nq - 1) - .5) * 2.6, y - .4 - .45 * (q & 1), zb + 2.3, 1.15, .75, 2.5, lod ? 7 : 11, lod ? 4 : 6, .28, P.rng(.13 * q + .21 + i * .3)); }
    });
    add(F.d, F.s, F.h, {}, (b, lod) => { const n = 12; for (let q = 0; q < n; q++) { const a = q / n * TAU; if (sin(a) < -.75) continue; const r = F.r + .35; Z.rock(b, lod === 3 ? 3 : Math.min(2, lod + 1), cos(a) * r, 0, sin(a) * r, { r: .7 + .5 * H2(q, i), h: .5 + .8 * H2(q, 3 + i), y0: .8, top: .5, sd: q * 1.7 + i }); } });
  });

  // ================= 城後與兩翼的黑峰；峰頂小塔 =================
  for (const [d, s, r, y1, sd, lx, top, n] of [[88, -17, 7.6, 128, 1.3, 0, .62, 5], [93, -2, 7, 138, 2.9, 0, 0, 5], [91, 21, 8.4, 130, 4.7, 0, .62, 5], [85, 38, 7.4, 138, 6.1, -2, 0, 5], [70, -31.5, 5.4, 131, 7.7, 1, 0, 4], [62, 56, 6, 134, 9.1, 0, 0, 4], [26, 76, 7, 119, 10.9, -2, 0, 5], [46, 67, 7.6, 137, 11.9, 0, 0, 5], [31, -70, 6, 113, 12.7, 1, 0, 5], [-13, -72, 4.6, 101, 14.1, 1, 0, 4], [52, -56, 7, 124, 15.3, 0, 0, 5], [-14, 70, 7, 116, 16.9, 0, 0, 5]]) crag(d, s, { r, y1, sd, lean: [lx, 0], top, n });
  crag(T.ridge.d, T.ridge.s, { r: 5.6, y1: T.ridge.h + .5, sd: 21.3, top: .85, n: 2, spread: .6 });
  const small = (d, s, h, w, base, st, sd) => { const q = { d, s, h, w }; Z.towerAt(d, s, h, { w, base, st, sd, size: 'S', steep: 1.05 }); dress(q, base, st, { flags: 0 }); };
  small(88, -17, 127.6, 5.2, 4.5, [[4.4, 3.0], [3.4, 2.6]], 31); small(91, 21, 129.6, 5.4, 4.5, [[4.6, 3.0], [3.6, 2.6]], 37);
  // 大鐵鏈：輔樓頂連到峰頂小塔，中段掛紅燈
  for (const [A0, B0, sag] of [[[62, -17, 122], [88, -17, 130], 3.2], [[62, 20, 122], [91, 21, 132.5], 3.6]]) { const m = [(A0[0] + B0[0]) / 2, (A0[1] + B0[1]) / 2, (A0[2] + B0[2]) / 2], f = q => [-(q[1] - m[1]), q[2] - m[2], -(q[0] - m[0])]; add(m[0], m[1], m[2], { solid: false }, (b, lod) => Z.chain(b, lod, f(A0), f(B0), sag, .10)); }

  // ================= 地圖外的岩針（方位、距離由壇心量；195 度前後留給紅月）=================
  const NE = [[262, 205, 126, 17], [253, 255, 136, 24], [245, 186, 122, 13], [238, 300, 138, 28], [231, 232, 131, 16], [224, 330, 138, 30], [216, 236, 136, 15], [207, 285, 132, 21], [202.5, 205, 118, 12], [195, 340, 108, 34], [187.5, 232, 122, 13], [183, 305, 137, 26], [175, 196, 124, 13], [167, 262, 138, 22], [159, 214, 127, 14], [151, 322, 138, 32], [142, 246, 130, 17]];
  NE.forEach(([a, r, y1, w], i) => { a *= PI / 180; const u = Z.OX - (780 + sin(a) * r), v = -100 + cos(a) * r - Z.OZ, sd = 1.1 + i * 1.37; add(Z.D(u, v), Z.S(u, v), -10, { noSh: true, solid: false }, (b, lod) => { if (lod !== 3) Z.crag(b, lod, 0, 0, 0, { r: w, h: Math.min(138, y1) + 10, sd, y0: 20, n: 5 }); }); });
})();
