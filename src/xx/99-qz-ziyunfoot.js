// 99-qz-ziyunfoot.js — 紫雲外麓（qz_ziyun_foot）的實景：朝聖石階、避雷亭廢墟、焦石盆地與銅雷柱、紫晶脈、雷劈焦木、風偃松、紫花矮叢、淺潭
//   · 地形在 98-qz-ziyun-ground.js（XX.ziyunFoot.L 是兩邊共用的版面）；物件全走 99-qz-bkit.js 的分級緩衝，沒有新的著色程式。
//   · 碰撞：lod 3 交給 XX.solid；主幹、柱、晶簇另登記 XX.colliders 給妖怪與鏡頭。地坪、石板薄於 6 公分，不進碰撞。
//   · 採集：每一簇紫晶、鐵脈、靈芝、靈草，沿用 91-world-gather.js 的節點與掉落。說明見 docs/modules/ziyunfoot.md
(() => {
  'use strict';
  const XX = window.XX; if (!XX || !XX.game) return;
  const F = XX.ziyunFoot, K = XX.qzKit, QM = XX.qingming, W2 = XX.ch2World;
  if (!F || !K || !QM || !K.parts) { XX.logErr && XX.logErr('ziyunFoot', new Error('ground / kit missing — 紫雲外麓的物件停用')); return; }
  const L = F.L, M = K.M, P = K.parts, hyp = Math.hypot, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, OX = 1200, OZ = 300, OY = -175;
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const gy = (x, z) => QM.hq(OX - x, z - OZ) + OY, wx = u => OX - u, wz = v => OZ + v;
  const C = { slab: [.64, .615, .66], dark: [.43, .41, .45], rock: [.80, .73, .86], cop: [.86, .66, .52], verd: [.52, .74, .67], char: [.17, .155, .165], pale: [1.5, 1.32, 1.08], cry: [.42, .27, .63], cryL: [.68, .53, .86], timber: [.62, .53, .50], moss: [.60, .62, .52] };
  const jit = (c, r, k) => { const f = 1 - k / 2 + r() * k; return [c[0] * f, c[1] * f, c[2] * f]; };
  const cols = [], stat = { items: 0, solids: 0, nodes: 0, heather: 0 };
  function item(x, z, fn, o) { stat.items++; return K.add(Object.assign({ x, z, k: 'ziyunfoot', fn }, o)); }
  function circle(x, z, r, y, h) { const c = { x, z, r, bot: y - .5, top: y + h }; cols.push(c); if (XX.colliders) XX.colliders.push(c); stat.solids++; }
  const safe = (n, f) => { try { f(); } catch (e) { XX.logErr('ziyunFoot:' + n, e); } };

  // ---- 零件 -------------------------------------------------------------------------------------------------------------
  // 六角晶柱（A 埋在岩裡的根、d 方向、len 全長、dep 埋深、r 半徑）：頂點色由根部的深紫過渡到尖端的淡紫；每面法線略向稜邊偏，反光沿面滑動；
  // hot：近根處隔面用較亮的紫，看來像光從石裡透上來（不用燈火材質：它壓低藍色，入夜會變粉紅色塊）；cut：採過以後的殘樁
  const CV = { deep: [.055, .012, .17], mid: [.235, .085, .57], top: [.70, .50, 1.08], edge: [1.0, .86, 1.42], hot: [.20, .12, .86], cut: [.42, .29, .76] }, mx3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], nrm = v => { const l = hyp(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  function spar(b, lod, A, d, len, dep, r, sd, hot, cut) {
    const h = P.rng(sd % 1 + .017), hx = Math.abs(d[1]) > .9 ? 1 : 0, hy = hx ? 0 : 1, s = nrm([hy * d[2], -hx * d[2], hx * d[1] - hy * d[0]]), u = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]];
    const E = [], K0 = [], tn = [], cv = [], hl = cut ? len : len - Math.min(r * (1.5 + h()), (len - dep) * .5), h1 = dep + (hl - dep) * .56, ox = (h() - .5) * r * .5, oz = (h() - .5) * r * .5, H = cut ? [] : null;
    for (let i = 0; i < 6; i++) { const t = i * PI / 3 + sd * 7, q = i & 1 ? 1 : .80 + .16 * h(); E.push([0, 1, 2].map(e => s[e] * cos(t) + u[e] * sin(t))); K0.push(q); tn.push(.50 + .80 * h()); cv.push(.72 + .5 * h()); if (cut) H.push(hl + (h() - .5) * r * .9); }
    const W = (i, y, k) => [0, 1, 2].map(e => A[e] + d[e] * y + E[i][e] * r * K0[i] * k), T = [0, 1, 2].map(e => A[e] + d[e] * (cut ? hl : len) + s[e] * ox + u[e] * oz), up = cut ? CV.mid : mx3(CV.mid, CV.top, .55);
    const pv = (m, p, n, c, q, ao) => { b.mat(m, c, q); b.seed(40); return b.V(p[0], p[1], p[2], n[0], n[1], n[2], d[0], d[1], d[2], 0, 0, ao); };
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6, f = nrm([0, 1, 2].map(e => E[i][e] + E[j][e])), nl = nrm(f.map((v, e) => v + E[i][e] * .34)), nr = nrm(f.map((v, e) => v + E[j][e] * .34)), q = tn[i], g = hot && !(i & 1), M0 = M.CERAMIC, y2i = cut ? H[i] : hl, y2j = cut ? H[j] : hl;
      const a = pv(M0, W(i, 0, .82), nl, g ? CV.hot : CV.deep, g ? 1 : q, .5), c = pv(M0, W(j, 0, .82), nr, g ? CV.hot : CV.deep, g ? 1 : q, .5), e = pv(M0, W(j, h1, .95), nr, CV.mid, q, .85), k = pv(M0, W(i, h1, .95), nl, CV.mid, q, .85); b.Q(a, c, e, k);
      const a2 = pv(M.CERAMIC, W(i, h1, .95), nl, CV.mid, q, .85), c2 = pv(M.CERAMIC, W(j, h1, .95), nr, CV.mid, q, .85), e2 = pv(M.CERAMIC, W(j, y2j, 1), nr, up, q * cv[i], 1), k2 = pv(M.CERAMIC, W(i, y2i, 1), nl, up, q * cv[j], 1); b.Q(a2, c2, e2, k2);
      const nt = cut ? d : nrm(f.map((v, e) => v + d[e] * .62)), qt = .78 + .5 * ((q * 7.3) % 1), a3 = pv(M.CERAMIC, W(i, y2i, 1), cut ? d : nrm(nt.map((v, e) => v + E[i][e] * .2)), cut ? CV.cut : up, qt, 1), c3 = pv(M.CERAMIC, W(j, y2j, 1), cut ? d : nrm(nt.map((v, e) => v + E[j][e] * .2)), cut ? CV.cut : up, qt, 1), e3 = pv(M.CERAMIC, T, nt, cut ? CV.top : CV.top, qt, 1); b.T(a3, c3, e3);
      if (lod === 0 && r > .07 && !cut) { // 稜線：細長的淺色倒角
        const w = Math.max(.006, r * .045), sj = [0, 1, 2].map(z => (d[(z + 1) % 3] * E[i][(z + 2) % 3] - d[(z + 2) % 3] * E[i][(z + 1) % 3]) * w), P0 = W(i, h1, .953), P1 = W(i, hl, 1.004), P2 = T.map((v, z) => v + E[i][z] * .003), o = (p, k) => p.map((v, z) => v + sj[z] * k);
        const v0 = pv(M.CERAMIC, o(P0, -.3), E[i], CV.mid, 1, 1), v1 = pv(M.CERAMIC, o(P0, .3), E[i], CV.mid, 1, 1), v2 = pv(M.CERAMIC, o(P1, 1), E[i], CV.edge, .8, 1), v3 = pv(M.CERAMIC, o(P1, -1), E[i], CV.edge, .8, 1), v4 = pv(M.CERAMIC, P2, nt, CV.edge, 1, 1); b.Q(v0, v1, v2, v3); b.T(v3, v2, v4); }
    }
  }
  // 一簇晶石 c = { p 岩面上的點、n 岩面法線、t1, t2 切向、s 大小、sd 亂數、wall }。根一律從岩面往裡埋 .22 + .2 s（沿法線），比各級岩面的落差深
  function crystals(b, lod, c, gone) {
    const r = P.rng(c.sd * .0731 + .013), N = lod === 2 ? 7 : 14, s = c.s;
    for (let i = 0; i < N; i++) {
      const big = i < 4, a = i * 2.39996 + c.sd, sp = i === 0 ? .06 : .26 + .74 * Math.sqrt(i / 14), tilt = sp * (i === 0 ? .8 : big ? .62 : 1.02), ca = cos(a), sa = sin(a), d = nrm([0, 1, 2].map(e => c.n[e] + (c.t1[e] * ca + c.t2[e] * sa) * tilt + (e === 1 && c.wall ? .42 : 0))), dn = Math.max(.45, d[0] * c.n[0] + d[1] * c.n[1] + d[2] * c.n[2]);
      const dep = (.22 + .2 * s) / dn, vis = s * (i === 0 ? 1.18 : big ? .66 + .28 * r() : .26 + .34 * r()), R = s * (i === 0 ? .165 : big ? .115 + .02 * r() : .045 + .045 * r()), q = s * .37 * sp, A = [0, 1, 2].map(e => c.p[e] + (c.t1[e] * ca + c.t2[e] * sa) * q - d[e] * dep), k = r();
      if (gone && i > 7 && i % 3) continue; spar(b, lod, A, d, dep + (gone ? (i < 8 ? s * (.10 + .10 * k) + .05 : vis * .5) : vis), dep, R, k + i * .137, i < 5, gone && i < 8);
    }
  }
  // 圍著晶根的碎岩（常駐，不隨採集消失）：中央一塊隆起，外圈七、八塊半埋的稜石
  // lod 1 以下（低畫質只用這幾級）沒有石紋，淺色的石頭會像黏上去的：改取腳下地色，陡處是岩、緩處是土
  const RKL = [.74, .62, .69], SOL = [.50, .41, .42];
  function collar(b, lod, c) {
    const RC = lod === 0 ? C.rock : c.wall ? mx3(RKL, SOL, sst(.55, .64, c.n[1])) : [.64, .57, .65];
    const s = c.s, at = (u, v, h) => [0, 1, 2].map(e => c.p[e] + c.t1[e] * u + c.t2[e] * v + c.n[e] * h);
    if (lod === 3) { const q = at(0, 0, c.wall ? -.12 * s : s * .25), k = c.wall ? [.34, .34] : [.42, .62]; b.lump(q[0], q[1], q[2], s * k[0], s * k[1], s * k[0], 7, 4, .05, P.rng(.3)); return; }
    const r = P.rng(c.sd * .0517 + .029); b.mat(M.ROCK, RC, 1.04); { const q = at(0, 0, -.40 * s); b.lump(q[0], q[1], q[2], s * .58, s * .55, s * .58, lod === 2 ? 7 : 11, lod === 2 ? 4 : 7, .10, r); }
    // 稜石：六邊截錐，平面法線；底埋在岩面以下，頂面歪斜
    const m = lod === 2 ? 5 : 11; for (let i = 0; i < m; i++) {
      const a = i / m * TAU + r() * .5, k = s * (.15 + .16 * r()), o = s * (.40 + .24 * r()), ca = cos(a), sa = sin(a), lo = [], hi = [], n = lod === 2 ? 4 : 6, ph = r() * 6, tx = (r() - .5) * .9, ty = (r() - .5) * .9, h = k * (.30 + .45 * r());
      for (let j = 0; j < n; j++) { const t = ph + j / n * TAU, w = k * (.80 + .45 * r()), v = w * (.50 + .28 * r()), u0 = cos(t), v0 = sin(t); lo.push(at(ca * o + u0 * w * 1.15, sa * o + v0 * w * 1.15, -k * .9 - .08 - .22 * s)); hi.push(at(ca * o + u0 * v, sa * o + v0 * v, h + (u0 * tx + v0 * ty) * v)); }
      b.mat(M.ROCK, RC, .92 + .3 * r()); const T = at(ca * o, sa * o, h * 1.06); if (lod && c.wall && (T[1] - gy(T[0], T[2])) * c.n[1] < h * .45) continue; /* 幾乎沒進土裡，只剩尖角露出來 */ for (let j = 0; j < n; j++) { const q = (j + 1) % n; b.face(lo[j], lo[q], hi[q], hi[j], 0, 0, 0, .55, 1); b.tri(hi[j], hi[q], T, 0, 0, 1); }
    }
  }
  // 雷劈焦木：焦黑樹身、劈開的淺色木心、斷枝
  function charred(b, lod, x, y, z, h, r0, a, sd) {
    const r = P.rng(sd * 131 + 7), n = lod === 2 ? 2 : 4, pt = []; for (let i = 0; i <= n; i++) { const t = i / n; pt.push([x + cos(a) * h * .13 * t * t + (i && i < n ? (r() - .5) * .16 : 0), y - .3 + (h * .74 + .3) * t, z + sin(a) * h * .13 * t * t + (i && i < n ? (r() - .5) * .16 : 0)]); }
    const seg = lod === 3 ? 7 : lod === 2 ? 5 : lod ? 7 : 11, R = t => r0 * (1 - .42 * t);
    if (lod !== 3) b.mat(M.BARK, C.char); for (let i = 0; i < n; i++) b.pole(pt[i], pt[i + 1], R(i / n) * (i ? 1 : 1.35), R((i + 1) / n), seg, i === n - 1 ? 2 : 0, i ? 1 : .8);
    if (lod === 3) return; const T = pt[n], rt = R(1);
    // 劈口：高低不齊的木刺，內側淺、外側焦
    const m = lod === 2 ? 3 : lod ? 6 : 10; for (let i = 0; i < m; i++) { const t = i / m * TAU + sd, k = .35 + .65 * Math.max(0, cos(t - a)) + r() * .22, hh = h * .30 * k, w = rt * (lod === 2 ? 1.1 : .62); b.mat(i % 3 ? M.WOOD : M.BARK, i % 3 ? jit(C.pale, r, .3) : C.char); b.beam([T[0] + cos(t) * rt * .62, T[1] - .25, T[2] + sin(t) * rt * .62], [T[0] + cos(t) * rt * (.75 + .5 * r()), T[1] + hh, T[2] + sin(t) * rt * (.75 + .5 * r())], w, w * .5, { w1: .02, h1: .015 }); }
    // 一道從上到下的雷痕
    if (lod < 2) { b.mat(M.WOOD, C.pale, .92); const q = a + 2.1; for (let i = 0; i < n; i++) { const e0 = R(i / n) * (i ? 1.0 : 1.3), e1 = R((i + 1) / n) * 1.0, s0 = q + .12 * i, s1 = q + .12 * (i + 1), w0 = .05 + .05 * i, w1 = .05 + .05 * (i + 1), c0 = [cos(s0), sin(s0)], c1 = [cos(s1), sin(s1)]; b.beam([pt[i][0] + c0[0] * e0, pt[i][1], pt[i][2] + c0[1] * e0], [pt[i + 1][0] + c1[0] * e1, pt[i + 1][1], pt[i + 1][2] + c1[1] * e1], w0, .05, { up: [c0[0], 0, c0[1]], w1 }); } }
    b.mat(M.BARK, C.char); const br = lod === 2 ? 2 : 6; for (let i = 0; i < br; i++) { const t = .38 + .55 * i / br, q = i * 2.4 + sd, j = Math.min(n - 1, t * n | 0), f = t * n - j, A = [0, 1, 2].map(e => lerp(pt[j][e], pt[j + 1][e], f)), len = h * (.16 + .16 * r()), B = [A[0] + cos(q) * len, A[1] + len * (.15 + .5 * r()), A[2] + sin(q) * len]; b.pole(A, B, r0 * .28, r0 * .11, lod ? 4 : 6, 0); if (lod < 2) { const D = [B[0] + cos(q + .7) * len * .5, B[1] + len * .30, B[2] + sin(q + .7) * len * .5]; b.pole(B, D, r0 * .11, r0 * .03, 4, 0); b.pole([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2], [B[0] + cos(q - 1) * len * .4, B[1] + len * .1, B[2] + sin(q - 1) * len * .4], r0 * .09, r0 * .025, 4, 0); } }
  }
  function log(b, lod, A, B, r, sd) {
    if (lod === 3) { b.pole(A, B, r, r * .7, 7, 3); return; } const q = P.rng(sd * 57 + 3);
    b.mat(M.BARK, C.char, 1.1).aux(1); b.pole(A, B, r, r * .7, lod === 2 ? 5 : lod ? 7 : 10, 0); b.mat(M.WOOD, C.pale, .8); const m = lod === 2 ? 2 : 7, d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = hyp(d[0], d[1], d[2]);
    for (let i = 0; i < m; i++) { const o = [(q() - .5) * r, (q() - .5) * r, (q() - .5) * r], k = .25 + .4 * q(); b.beam([A[0] + o[0], A[1] + o[1], A[2] + o[2]], [A[0] + o[0] - d[0] / l * k, A[1] + o[1] - d[1] / l * k, A[2] + o[2] - d[2] / l * k], r * .5, r * .3, { w1: .02, h1: .02 }); }
    if (lod < 2) for (let i = 0; i < 4; i++) { const t = .3 + .17 * i, S = [0, 1, 2].map(e => lerp(A[e], B[e], t)), a = i * 2.1 + sd; b.mat(M.BARK, C.char); b.pole(S, [S[0] + cos(a) * .7, S[1] + .35 + .4 * q(), S[2] + sin(a) * .7], r * .3, r * .06, 5, 0); }
  }
  // 雷柱：石礎、銅身、箍環、三叉尖；br 斷柱
  function pillar(b, lod, x, y, z, h, yaw, br, sd) {
    const r = P.rng(sd * 91 + 5), s = lod === 2 ? 7 : lod ? 10 : 16; b.push(x, y, z, yaw);
    if (lod === 3) { b.lathe(0, -.4, 0, [[1.18, 0], [1.18, .82], [.86, 1.0], [.5, 1.1], [.36, br ? h : 3.4], [0, br ? h : 3.4]], 8); b.pop(); return; }
    b.mat(M.STONE, C.dark, 1.15); b.box(0, -.4, 0, 2.05, .78, 2.05, { ch: .05, a0: .6 }); b.mat(M.STONE, C.slab); b.lathe(0, .38, 0, [[.98, 0], [1.02, .10], [.92, .20], [.72, .30], [.66, .44], [.58, .46]], s, .95);
    b.mat(M.BRONZE, C.cop); const top = br ? h : h - 1.5, rr = t => .40 - .16 * t;
    b.lathe(0, .82, 0, [[.52, 0], [.52, .16], [.42, .24], [rr(0), .4], [rr(.5), top * .5], [rr(1) * (br ? 1.3 : 1), top - .9]], s); if (!br) b.lathe(0, 0, 0, [[rr(1), top - .1], [.44, top], [.50, top + .12], [.20, top + .26], [.13, top + .6], [.06, h - .25], [0, h + .15]], s);
    // 銅綠：箍環與接縫下方
    for (let i = 0; i < (lod === 2 ? 3 : 7); i++) { const t = (i + .6) / (lod === 2 ? 3 : 7), yy = .95 + (top - 1.2) * t, q = rr(yy / top); b.mat(i % 2 ? M.SOIL : M.BRONZE, i % 2 ? C.verd : C.cop, i % 2 ? 1 : 1.1); b.lathe(0, yy, 0, [[q, -.10], [q + .075, -.07], [q + .075, .07], [q, .10]], s); }
    if (lod < 2) { b.mat(M.SOIL, C.verd, .72); for (let i = 0; i < 6; i++) { const a = i * PI / 3, y0 = 1.3 + r() * .4, y1 = y0 + 1 + r() * 1.6, q0 = rr(y0 / top) + .004, q1 = rr(y1 / top) + .004, w = .05 + .04 * r(); b.beam([cos(a) * q0, y0, sin(a) * q0], [cos(a) * q1, y1, sin(a) * q1], w, .012, { up: [cos(a), 0, sin(a)], w1: .02 }); } }
    if (!br) { b.mat(M.BRONZE, C.cop, 1.1); for (const e of [-1, 1]) { b.pole([0, top + .3, 0], [e * .46, top + .52, 0], .05, .045, lod === 2 ? 4 : 7, 0); b.pole([e * .46, top + .50, 0], [e * .50, h - .15, 0], .045, .008, lod === 2 ? 4 : 7, 0); } b.mat(M.GLOW, [.36, .5, 1.8], .8); b.lathe(0, top + .28, 0, [[0, -.10], [.17, 0], [0, .20]], lod === 2 ? 4 : 6); }
    else { b.mat(M.BRONZE, C.cop, .8); for (let i = 0; i < 6; i++) { const a = i * 1.05; b.beam([cos(a) * .22, top + .02 - .2, sin(a) * .22], [cos(a) * .30, top + .1 + .5 * r(), sin(a) * .30], .2, .03, { up: [cos(a), 0, sin(a)], w1: .02 }); } }
    b.pop();
  }

  // ---- 朝聖石階、步道石板、路旁石柱 ------------------------------------------------------------------------------------------
  // 沿折線每隔 ds 取點：[x, z, y, 前進方向 yaw, 斜率]
  function along(pt, ds) { const o = []; for (let i = 0; i < pt.length - 1; i++) { const a = pt[i], b = pt[i + 1], ax = wx(a[0]), az = wz(a[1]), bx = wx(b[0]), bz = wz(b[1]), l = hyp(bx - ax, bz - az), n = Math.max(1, Math.round(l / ds)); for (let k = 0; k < n; k++) { const t = (k + .5) / n; o.push([lerp(ax, bx, t), lerp(az, bz, t), OY + lerp(a[2], b[2], t), Math.atan2(bx - ax, bz - az), (b[2] - a[2]) / l, l / n]); } } return o; }
  safe('stair', () => {
    const S = L.paths.find(p => p.id === 'stair'), st = along(S.p, .335), r = P.rng(31);
    const D = st.map((q, i) => ({ q, w: 3.5 + (r() - .5) * .3, ox: (r() - .5) * .12, br: r() < .13 ? (r() < .5 ? -1 : 1) : 0, c: jit(C.slab, r, .3), t: (r() - .5) * .02 }));
    for (let g = 0; g < D.length; g += 10) {
      const G = D.slice(g, g + 10), m = G[G.length >> 1].q;
      item(m[0], m[1], (b, lod) => {
        if (lod === 3) { const A = G[0].q, Z = G[G.length - 1].q, f = (q, s, e) => [q[0] + sin(q[3]) * e + cos(q[3]) * s, q[2] + .07 + q[4] * e, q[1] + cos(q[3]) * e - sin(q[3]) * s]; b.face(f(A, -1.75, -.17), f(A, 1.75, -.17), f(Z, 1.75, .17), f(Z, -1.75, .17), 0, 0); return; }
        const sk = lod === 2 ? 2 : 1; for (let i = 0; i < G.length; i += sk) { const o = G[i], q = o.q; b.push(q[0], q[2] + .10, q[1], q[3], 0, o.t); b.mat(M.STONE, o.c); const w = o.br ? o.w * .68 : o.w; b.box(o.ox - o.br * o.w * .16, -.5, 0, w, .5, q[5] * sk + .06, { ch: .025, a0: .5, skip: 4 }); if (o.br && lod < 2) { b.mat(M.STONE, o.c, .85); b.push(o.br * o.w * .34, -.12, .1, .5 * o.br, .1, .16 * o.br); b.box(0, -.3, 0, o.w * .24, .3, .3, { ch: .02 }); b.pop(); } b.pop(); }
      });
    }
    // 階旁石柱：立的、斜的、倒的
    for (let i = 3, k = 0; i < st.length; i += 12, k++) for (const e of [-1, 1]) { const q = st[i], x = q[0] + cos(q[3]) * e * 2.15, z = q[1] - sin(q[3]) * e * 2.15, y = gy(x, z), fall = (k * 2 + (e > 0 ? 1 : 0)) % 5 === 3, tl = (r() - .5) * .16, yw = q[3], cc = jit(C.slab, r, .25);
      item(x, z, (b, lod) => { b.push(x, y - .1, z, yw, fall ? 1.42 : tl, tl * .7); b.mat(M.STONE, cc); if (lod === 3) b.box(0, 0, 0, .36, 1.15, .36); else { b.box(0, -.2, 0, .36, 1.1, .36, { ch: .03, a0: .6 }); b.box(0, .90, 0, .44, .10, .44, { ch: .02 }); b.tbox(0, 1.0, 0, .34, .34, .10, .10, .22); } b.pop(); }); if (!fall) circle(x, z, .2, y, 1.1); }
    // 其他步道：半埋的踏石
    for (const id of ['down', 'lip', 'ore', 'back']) { const T = along(L.paths.find(p => p.id === id).p, 1.02), R = P.rng(id.length * 71 + 9), A = T.map(q => ({ q, s: .5 + R() * .35, o: (R() - .5) * 1.1, y: R() * 6, c: jit(C.slab, R, .35), k: R() })).filter(a => a.k > .22);
      for (let g = 0; g < A.length; g += 9) { const G = A.slice(g, g + 9), m = G[G.length >> 1].q; item(m[0], m[1], (b, lod) => { if (lod === 3) return; for (const a of G) { const q = a.q, x = q[0] + cos(q[3]) * a.o, z = q[1] - sin(q[3]) * a.o; b.push(x, gy(x, z) + .045, z, q[3], -Math.atan(q[4])); b.mat(M.STONE, a.c); slab(b, lod, a.s * 1.35, a.s * .8, a.y); b.pop(); } }, { solid: false }); } }
  });
  // 不規則石板（頂面在 y = 0）
  function slab(b, lod, w, d, sd) { const n = lod === 2 ? 5 : 7, p = []; for (let i = 0; i < n; i++) { const a = -i / n * TAU + sd, k = .85 + .3 * Math.abs(sin(i * 3.7 + sd * 5)); p.push([cos(a) * w * .5 * k, 0, sin(a) * d * .5 * k]); } for (let i = 0; i < n; i++) { const a = p[i], c = p[(i + 1) % n]; b.tri([0, .004, 0], a, c, 0, 0, 1); if (lod < 2) b.face([a[0] * 1.03, -.16, a[2] * 1.03], [c[0] * 1.03, -.16, c[2] * 1.03], c, a, 0, 0, 0, .5, .9); } }

  // ---- 抵達石台：半埋的圓坪與兩方界石 -----------------------------------------------------------------------------------------
  safe('gate', () => {
    const gx = wx(L.gate.u), gz = wz(L.gate.v) + 3.5, y0 = OY + L.gate.h;
    item(gx, gz, (b, lod) => { if (lod === 3) return; const r = P.rng(5); for (const [r0, r1, n] of [[.0, 1.15, 6], [1.2, 2.3, 12], [2.36, 3.3, 18]]) for (let i = 0; i < n; i++) { if (r1 > 3 && r() < .22) continue; sector(b, lod, gx, y0 + .035 + .008 * r(), gz, r0, r1, i / n * TAU + .02, (i + 1) / n * TAU - .02 / Math.max(r1, 1), jit(C.slab, r, .3)); } }, { solid: false });
    for (const e of [-1, 1]) { const x = wx(L.gate.u) + e * 4.7, z = wz(L.gate.v) - 4.6, y = gy(x, z); item(x, z, (b, lod) => { b.push(x, y - .2, z, e * .25, e * .03, e * -.05); b.mat(M.STONE, C.slab, .95); if (lod === 3) b.box(0, 0, 0, .9, 2.4, .5); else { b.box(0, 0, 0, 1.2, .42, .8, { ch: .05, a0: .6 }); b.tbox(0, .42, 0, .86, .46, .74, .38, 1.75, { a0: .8 }); b.tbox(0, 2.17, 0, .74, .38, .44, .22, .20); if (lod < 2) { b.mat(M.DARK, [1.6, 1.4, 1.8]); for (let i = 0; i < 4; i++) b.beam([-.12 + (i % 2) * .22, .95 + i * .28, .235 - i * .008], [.14 - (i % 2) * .22, 1.16 + i * .28, .23 - i * .008], .05, .012, { up: [0, 0, 1] }); b.mat(M.BRONZE, C.cop); b.lathe(0, 2.36, 0, [[.10, 0], [.13, .08], [.04, .16], [.015, .75], [0, .8]], 8); } } b.pop(); }); circle(x, z, .52, y, 2.2); }
  });
  function sector(b, lod, x, y, z, r0, r1, a0, a1, c, k, m) { b.mat(m || M.STONE, c, k); const f = (r, a, yy) => [x + cos(a) * r, yy, z + sin(a) * r]; b.face(f(r1, a1, y), f(r1, a0, y), f(r0, a0, y), f(r0, a1, y), x + r1 * cos(a0), z + r1 * sin(a0)); if (lod < 2) { b.face(f(r1, a1, y - .12), f(r1, a0, y - .12), f(r1, a0, y), f(r1, a1, y), 0, 0, 0, .4, .8); b.face(f(r1, a0, y - .12), f(r0, a0, y - .12), f(r0, a0, y), f(r1, a0, y), 0, 0, 0, .4, .8); } }

  // ---- 避雷亭廢墟 --------------------------------------------------------------------------------------------------------
  safe('pavilion', () => {
    const x0 = wx(L.pav.u), z0 = wz(L.pav.v), y0 = OY + L.pav.h, YW = Math.atan2(wx(-196) - x0, wz(-424) - z0) + .12, HW = 2.15, E = 3.35, CH = 3.2, RH = 2.15, B0 = .52;
    const prof = t => RH * (.36 * t + .64 * Math.pow(t, 1.75)), pt = (f, s, t) => { const w = E * (1 - t), a = (2 * s - 1) * w, y = B0 + CH + .05 + prof(t) + .42 * Math.pow(Math.abs(2 * s - 1), 3) * (1 - t) * (1 - t), c = [0, 1, 0, -1][f], n = [1, 0, -1, 0][f]; return [a * n + w * c, y, w * n - a * c]; };
    item(x0, z0, (b, lod) => {
      b.push(x0, y0, z0, YW); const n = lod === 2 ? 5 : lod === 3 ? 6 : lod ? 9 : 14, r = P.rng(77);
      if (lod === 3) { b.box(0, -.5, 0, 6.2, B0 + .5, 6.2); b.tbox(0, -.5, 3.5, 2.4, .8, 2.4, .8, .76); for (const [i, k] of [[-1, 1], [1, 1], [1, -1]]) b.pole([i * HW, B0, k * HW], [i * HW, B0 + CH, k * HW], .2, .2, n, 0); b.pole([-HW, B0, -HW], [-HW, B0 + 1.1, -HW], .2, .2, n, 2); b.lathe(0, B0, 0, [[.62, 0], [.62, .8], [0, .8]], 8); for (const f of [0, 1]) b.tri(pt(f, 0, 0), pt(f, 1, 0), pt(f, .5, 1), 0, 0); b.pop(); return; }
      // 台基：大塊條石，角上缺一塊；兩級踏步
      b.mat(M.ASHLAR, C.slab).aux(1); b.box(0, -.5, 0, 6.1, B0 + .42, 6.1, { ch: .04, a0: .55 }); b.mat(M.STONE, C.slab, 1.06); for (const e of [-1, 1]) { b.box(0, B0 - .08, e * 2.86, 6.3, .09, .5, { ch: .02 }); b.box(e * 2.86, B0 - .08, 0, .5, .09, 5.3, { ch: .02 }); } b.mat(M.FLAG, C.slab, .92); b.box(0, B0 - .1, 0, 5.3, .10, 5.3);
      b.mat(M.STONE, C.slab, .95); b.box(0, -.5, 3.3, 2.5, .68, .5, { ch: .03 }); b.box(0, -.5, 3.7, 2.7, .52, .5, { ch: .03 });
      // 柱：三根還立著，西北一根劈斷
      const tm = C.timber; for (const [i, k] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { const bk = i < 0 && k < 0; b.mat(M.STONE, C.slab); b.lathe(i * HW, B0, k * HW, [[.32, 0], [.34, .08], [.24, .18]], n); b.mat(M.LACQ, [.62, .50, .46]); b.pole([i * HW, B0 + .15, k * HW], [i * HW, B0 + (bk ? 1.05 : CH), k * HW], .175, .16, n, bk ? 2 : 0); if (bk) { b.mat(M.WOOD, C.pale, .75); for (let j = 0; j < 5; j++) { const a = j * 1.26; b.beam([i * HW + cos(a) * .09, B0 + .95, k * HW + sin(a) * .09], [i * HW + cos(a) * .12, B0 + 1.25 + .4 * r(), k * HW + sin(a) * .12], .10, .05, { w1: .01, h1: .01 }); } b.mat(M.LACQ, [.40, .33, .31]); b.pole([-HW + .3, B0 + .16, -HW + .5], [-HW + 2.3, B0 + .16, -HW + 1.35], .165, .155, n, 3); } }
      // 枋：後邊與左邊的塌了，一頭落在台上
      b.mat(M.WOOD, tm); const by = B0 + CH - .32; b.beam([-HW - .4, by, HW], [HW + .4, by, HW], .16, .28, { ch: .02 }); b.beam([HW, by, HW + .4], [HW, by, -HW - .4], .16, .28, { ch: .02 }); b.beam([HW, by + .02, -HW], [-HW - .2, B0 + 1.15, -HW - .1], .15, .26, { ch: .02 }); b.beam([-HW, by, HW], [-HW - .3, B0 + .1, -HW + 1.4], .15, .26, { ch: .02 });
      if (lod < 2) { b.mat(M.WOOD, tm, .85); b.beam([-HW, by - .5, HW], [HW, by - .5, HW], .08, .14); for (let i = 0; i < 9; i++) b.box(-HW + .45 + i * .42, by - .44, HW, .05, .38, .05); }
      // 椽：四根角梁、每面三根
      b.mat(M.WOOD, tm, .8); for (let f = 0; f < 4; f++) { const c0 = pt(f, 0, 0), ct = pt(f, .5, .985); if (f !== 3) b.beam([c0[0], c0[1] - .14, c0[2]], [ct[0], ct[1] - .10, ct[2]], .13, .16); if (lod === 2 && f < 2) continue; const m = lod === 2 ? 3 : 7; for (let i = 1; i <= m; i++) { const s = i / (m + 1), t1 = 1 - Math.abs(2 * s - 1), gone = f === 3 ? (i % 3 === 1 ? .55 : i % 3 === 2 ? .9 : .35) : f === 2 && i % 2 ? .75 : 1; if (gone < .5 && lod === 2) continue; let q0 = null; for (let j = 0; j <= 3; j++) { const t = Math.max(.02, 1 - gone) * (1 - j / 3) * t1 + t1 * (j / 3) * .96, S = .5 + (2 * s - 1) * .5 / Math.max(1 - t, .02), p = pt(f, clamp(S, 0, 1), t); p[1] -= .08; if (q0) b.beam(q0, p, .075, .09); q0 = p; } } }
      // 瓦面：前、右還在，後面剩上半
      const nx = lod === 2 ? 6 : lod ? 12 : 20, ny = lod === 2 ? 3 : 7; b.mat(M.ROOF, [.80, .74, .88]).aux(1);
      for (const f of [0, 1, 2]) for (let rep = 0; rep < 1; rep++) P.surf(b, (s, j) => { const tb = f === 0 ? 0 : f === 1 ? .16 * sst(.55, 1, s) * (1 + .5 * sin(s * 40)) : .42 + .16 * sin(s * 9) + .07 * sin(s * 31), t = tb + (1 - tb) * j, p = pt(f, s, t), dr = f === 2 ? -.10 * (1 - j) : 0; return [p[0], p[1] + dr, p[2], (2 * s - 1) * E * (1 - t) / .27, t * 3.9]; }, nx, ny, false);
      b.mat(M.CERAMIC, [.30, .27, .33]); for (const f of [0, 1, 2]) { let q0 = null; for (let j = 0; j <= 5; j++) { const p = pt(f, f === 0 ? 1 : f === 1 ? 1 : 0, f === 1 ? .1 + .88 * j / 5 : .02 + .96 * j / 5); p[1] += .07; if (q0) b.beam(q0, p, .17, .16); q0 = p; } }
      // 寶頂銅針
      const ap = B0 + CH + .05 + RH; b.mat(M.BRONZE, C.cop); b.lathe(0, ap - .15, 0, [[.34, 0], [.38, .14], [.22, .24], [.30, .42], [.26, .60], [.09, .74], [.05, 1.0], [.12, 1.10], [.05, 1.22], [.025, 2.5], [0, 2.7]], n);
      // 亭心：石座與裂開的銅鐘
      b.mat(M.STONE, C.dark, 1.2); b.lathe(0, B0, 0, [[.66, 0], [.66, .14], [.52, .20], [.48, .52], [.62, .62], [.62, .76], [0, .78]], n); b.push(.05, B0 + .78, .02, .6, .22, .1); b.mat(M.SOIL, C.verd, .85); b.lathe(0, 0, 0, [[.36, 0], [.34, .06], [.29, .34], [.24, .54], [.12, .66], [0, .68]], n); b.pop();
      // 地上的碎瓦、落椽
      if (lod < 2) { for (let i = 0; i < 46; i++) { const a = 3.0 + (r() - .5) * 1.9, q = 2.9 + r() * 2.1; b.push(cos(a) * q, (q < 3.2 ? B0 : 0) + .03, sin(a) * q * .9, r() * 6, (r() - .5) * .6, (r() - .5) * .6); b.mat(M.CERAMIC, jit([.30, .27, .33], r, .4)); b.box(0, 0, 0, .24, .035, .17); b.pop(); } b.mat(M.WOOD, tm, .7); for (let i = 0; i < 5; i++) { const a = 2.6 + i * .3, q = 3.6 + r(); b.beam([cos(a) * q, .10, sin(a) * q], [cos(a + .35) * (q + 1.3), .06, sin(a + .35) * (q + 1.3)], .08, .09); } }
      b.pop();
    });
    circle(x0 + sin(YW) * 0, z0, .62, y0 + .5, .9); { const c = cos(YW), s = sin(YW); for (const [i, k] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) circle(x0 + i * HW * c + k * HW * s, z0 - i * HW * s + k * HW * c, .2, y0 + .5, 3); }
    // 四隅避雷銅竿與鐵鏈
    const c = cos(YW), s = sin(YW), top = y0 + B0 + CH + RH + .55; [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([i, k], q) => { const d = 4.55, x = x0 + i * d * c + k * d * s, z = z0 - i * d * s + k * d * c, y = gy(x, z), h = q === 3 ? 3.4 : 7.4 + q * .3, tl = q === 3 ? .42 : .02 * (q - 1);
      item(x, z, (b, lod) => { b.push(x, y - .15, z, YW + q * PI / 2 + .4, tl); if (lod === 3) { b.tbox(0, 0, 0, .8, .8, .56, .56, .7); b.pole([0, .6, 0], [0, h, 0], .09, .06, 6, 0); b.pop(); return; } const n = lod === 2 ? 5 : 9; b.mat(M.STONE, C.slab, .9); b.tbox(0, 0, 0, .86, .86, .56, .56, .72, { a0: .6 }); b.mat(M.BRONZE, C.cop); b.pole([0, .6, 0], [0, h, 0], .085, .05, n, 0); for (const yy of [.8, 2.6, 4.6]) if (yy < h - .5) { b.mat(M.SOIL, C.verd, .85); b.lathe(0, yy, 0, [[.08, -.10], [.15, -.05], [.15, .05], [.07, .10]], n); } b.mat(M.BRONZE, C.cop, 1.15); if (q !== 3) { b.lathe(0, h, 0, [[.05, -.1], [.16, .02], [.16, .08], [.05, .18], [.028, .3], [0, 1.25]], n); if (lod < 2) for (let e = 0; e < 3; e++) { const a = e * TAU / 3; b.pole([0, h + .05, 0], [cos(a) * .34, h + .50, sin(a) * .34], .022, .006, 5, 0); } } b.pop();
        if (q !== 3) { b.mat(M.IRON, [.8, .74, .78]); const A = [x, y + h - .7, z], B = [x0, top, z0], m = lod === 2 ? 4 : 9; let p0 = A; for (let j = 1; j <= m; j++) { const t = j / m, p1 = [lerp(A[0], B[0], t), lerp(A[1], B[1], t) - 4 * .85 * t * (1 - t), lerp(A[2], B[2], t)]; b.beam(p0, p1, .045, .045, { noCap: 1 }); p0 = p1; } } });
      circle(x, z, .4, y, .6); });
    F.pavYaw = YW;
  });

  // ---- 焦石盆地：同心石坪、雷紋、銅線、矮欄、四根雷柱 ----------------------------------------------------------------------------
  const PIL = [[15.4, 15.2, 8.6, 0], [-20.6, 6.6, 7.6, 0], [9.0, -19.7, 8.2, 0], [-14.2, -16.4, 3.1, 1]].map(p => [p[0], p[1], p[2], p[3]]);   // 盆地中心起算（世界 x、z），高，斷
  safe('arena', () => {
    const X = wx(L.arena.u), Z = wz(L.arena.v), Y = OY + L.arena.h, r = P.rng(411), RG = [[0, 1.9, 6], [1.95, 4.0, 12], [4.05, 6.4, 18], [6.45, 8.8, 24], [9.0, 11.0, 32], [11.05, 12.9, 38], [12.95, 14.9, 44], [14.95, 16.8, 48], [17.0, 18.6, 54], [18.65, 20.2, 58]], S = [];
    RG.forEach(([a, c, n], k) => { const of = r() * TAU; for (let i = 0; i < n; i++) { const t0 = of + i / n * TAU, t1 = of + (i + 1) / n * TAU, m = (t0 + t1) / 2, R = (a + c) / 2; if (r() < (k > 7 ? .09 : .02)) continue; const burn = F.noise(cos(m) * R * .22 + 9, sin(m) * R * .22 + 3), kk = lerp(.44, .94, sst(.28, .64, burn)) * (k < 2 ? .72 : 1); S.push({ x: X + cos(m) * R, z: Z + sin(m) * R, a, c, t0: t0 + .018 / Math.max(c, 1.2), t1: t1 - .018 / Math.max(c, 1.2), y: Y + .028 + r() * .010, col: jit([.84, .80, .87], r, .16), k: kk }); } });
    const cell = new Map(); for (const s of S) { const k = Math.floor(s.x / 11) + ',' + Math.floor(s.z / 11); let g = cell.get(k); if (!g) cell.set(k, g = []); g.push(s); }
    for (const g of cell.values()) item(g[0].x, g[0].z, (b, lod) => { if (lod === 3) return; for (const s of g) { const n = 1; for (let i = 0; i < n; i++) sector(b, lod, X, s.y, Z, s.a, s.c, lerp(s.t0, s.t1, i / n), lerp(s.t0, s.t1, (i + 1) / n), s.col, s.k, M.ROCK); } }, { solid: false });
    // 雷紋：中心劈出的焦痕，枝狀，貼在石面
    const J = []; const branch = (x, z, a, len, w, d) => { let q = [x, z]; const n = Math.max(2, Math.round(len / 1.05)); for (let i = 0; i < n; i++) { a += (r() - .5) * 1.0; const p = [q[0] + cos(a) * len / n, q[1] + sin(a) * len / n], w1 = w * (1 - (i + 1) / n * .75); J.push([q[0], q[1], p[0], p[1], w * (1 - i / n * .75), w1]); if (d && r() < .42) branch(p[0], p[1], a + (r() < .5 ? -1 : 1) * (.5 + r() * .5), len * (.28 + .22 * r()), w1 * .7, d - 1); q = p; } };
    for (let i = 0; i < 7; i++) branch(cos(i * .9) * .5, sin(i * .9) * .5, i * .9 + r() * .4, 8 + r() * 8, .24, 2);
    item(X + .1, Z + .1, (b, lod) => { if (lod === 3) return; b.mat(M.DARK, [1.15, 1.05, 1.25]); const y = Y + .048; for (const j of J) { if (lod === 2 && j[4] < .11) continue; const dx = j[2] - j[0], dz = j[3] - j[1], l = hyp(dx, dz) || 1, nx = -dz / l, nz = dx / l, a = j[4] / 2, c = j[5] / 2; b.face([X + j[0] + nx * a, y, Z + j[1] + nz * a], [X + j[2] + nx * c, y, Z + j[3] + nz * c], [X + j[2] - nx * c, y, Z + j[3] - nz * c], [X + j[0] - nx * a, y, Z + j[1] - nz * a], 0, 0); }
      b.mat(M.BRONZE, C.cop, .9); const m = lod === 2 ? 40 : 80; for (const [a, c] of [[8.84, 8.97], [16.84, 16.97]]) for (let i = 0; i < m; i++) { if (i % 13 === 5) continue; const t0 = i / m * TAU, t1 = (i + 1) / m * TAU, f = (R, t) => [X + cos(t) * R, Y + .045, Z + sin(t) * R]; b.face(f(c, t1), f(c, t0), f(a, t0), f(a, t1), 0, 0); }
      b.mat(M.SOIL, C.verd, .8); b.lathe(X, Y, Z, [[.62, .03], [.60, .062], [.44, .066], [.40, .052], [.16, .052], [.13, .07], [0, .072]], lod === 2 ? 10 : 26); }, { solid: false });
    // 外緣矮欄：斷續的條石，兩條進路留口
    const gap = [Math.atan2(wz(-455) - Z, wx(-184) - X), Math.atan2(wz(-443) - Z, wx(-154) - X)], ad = (a, c) => Math.abs(Math.atan2(sin(a - c), cos(a - c)));
    for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, h = .34 + .22 * r(), off = r(), tw = (r() - .5) * .14, cc = jit(C.slab, r, .3); if (gap.some(g => ad(a, g) < .17) || off < .24 || PIL.some(p => ad(a, Math.atan2(p[1], p[0])) < .09)) continue; const R = 21.1 + (r() - .5) * .2, x = X + cos(a) * R, z = Z + sin(a) * R, y = gy(x, z);
      item(x, z, (b, lod) => { b.push(x, y - .3, z, -a + PI / 2 + tw, 0, tw * .5); if (lod !== 3) b.mat(M.STONE, cc); b.box(0, 0, 0, 2.7, h + .3, .55, { ch: .05, a0: .55 }); b.pop(); }); }
    PIL.forEach((p, i) => { const x = X + p[0], z = Z + p[1], y = gy(x, z); item(x, z, (b, lod) => pillar(b, lod, x, y, z, p[2], i * .9 + .3, p[3], i + 1)); circle(x, z, 1.15, y, 1); circle(x, z, .5, y, p[2]); p.push(x, y, z); K.lamp({ x, y: y + 2.2, z, R: 9.5, k: .75, h: .0, c: [.52, .46, 1] }); });
    // 斷柱的上半截倒在旁邊
    { const p = PIL[3], x = X - 11.4, z = Z - 20.1, y = gy(x, z), A = [x, y + .34, z], B = [x + 3.8, gy(x + 3.8, z - 1.6) + .26, z - 1.6]; item(x, z, (b, lod) => { if (lod !== 3) b.mat(M.BRONZE, C.cop, .85); b.pole(A, B, .33, .24, lod === 2 ? 6 : 12, 3); if (lod !== 3) { b.mat(M.SOIL, C.verd, .8); for (const t of [.2, .5, .85]) { const q = [0, 1, 2].map(e => lerp(A[e], B[e], t)), w = [0, 1, 2].map(e => lerp(A[e], B[e], t + .04)); b.pole(q, w, .39 - .1 * t, .39 - .1 * t, lod === 2 ? 6 : 12, 3); } b.mat(M.BRONZE, C.cop); b.pole(B, [B[0] + 1.15, B[1] - .08, B[2] - .45], .10, .015, 7, 0); } }); }
    F.pillars = PIL;
  });

  // ---- 紫晶：晶台大簇、岩壁裸脈、盆地牆腳。每一簇都能採（nodes()），所以全放在站得到、伸手可及的地方 ------------------------------------------------
  // 岩壁座位 [x, y, z, 法線 xyz, 大小, 腳下 xyz]：對實際畫出來的岩面（低畫質地形網格、內縮後的地形、岩皮 lod 0–2）投射取得，見 docs/modules/ziyunfoot.md
  const SEAT = [
    [1337.67, -103.13, -114.79, 0.74, 0.65, 0.18, 1.7, 1338.97, -104.33, -114.04],
    [1341.72, -102.18, -120.72, 0.94, 0.31, 0.16, 1.2, 1342.6, -103.38, -120.72],
    [1343.87, -98.25, -168.28, 0.82, 0.51, 0.28, 1.5, 1344.56, -99.45, -167.09],
    [1345.75, -98.14, -172.79, 0.58, 0.68, 0.45, 0.9, 1346.47, -99.34, -171.53],
    [1349, -98.33, -176.35, 0.54, 0.65, 0.53, 1.8, 1349.73, -99.53, -175.08],
    [1355.01, -98.04, -180.53, 0.33, 0.64, 0.7, 1.1, 1355.01, -99.24, -179.1],
    [1385.56, -95.61, -180.91, -0.4, 0.63, -0.67, 0.9, 1384.83, -96.81, -182.18],
    [1343.59, -99.4, -154.76, 0.81, 0.59, -0.03, 1.2, 1344.7, -100, -154.76],
    [1393.25, -109.37, -132.68, -0.11, 0.52, 0.84, 1.2, 1393.25, -110.57, -131.51],
    [1400.51, -105.1, -134.96, 0.27, 0.57, 0.77, 0.8, 1399.64, -106.3, -133.46],
    [1367.08, -109.48, -123.43, 0.78, 0.58, 0.23, 1.3, 1368.49, -110.68, -124.24]
  ];
  const CR = [], CY = { m: null, S: null };
  safe('crystals', () => {
    const X = wx(L.cry.u), Z = wz(L.cry.v);
    const put = (p, n, s, wall, foot) => { const t1 = nrm(Math.abs(n[1]) > .95 ? [1, 0, 0] : [-n[2], 0, n[0]]), c = { p, n, t1, t2: [n[1] * t1[2] - n[2] * t1[1], n[2] * t1[0] - n[0] * t1[2], n[0] * t1[1] - n[1] * t1[0]], s, wall, foot: foot || p, sd: CR.length + 1, hide: false }; c.x = p[0]; c.y = p[1]; c.z = p[2]; CR.push(c); item(c.x, c.z, (b, lod) => collar(b, lod, c)); if (!wall) circle(c.x, c.z, s * .4, c.y, s); };
    for (const [a, d, s] of [[.3, 6.6, 2.5], [.95, 7.2, 1.5], [-.45, 7.0, 1.7], [-1.1, 6.6, 1.05], [2.6, 6.9, .8], [1.55, 7.0, .95]]) { const x = X - cos(a) * d, z = Z - sin(a) * d; put([x, gy(x, z), z], [0, 1, 0], s, false); }
    for (const q of SEAT) put([q[0], q[1], q[2]], nrm([q[3], q[4], q[5]]), q[6], true, [q[7], q[8], q[9]]);
    K.lamp({ x: X - 5, y: OY + L.cry.h + 1.6, z: Z - 1, R: 8, k: .5, h: .0, c: [.55, .42, 1] });
  });
  // 晶石自己一個緩衝（採過要換成殘樁）：S[殘樁][級][簇] = [起點, 數量]，同級相鄰的簇併成一次繪製；著色程式是 qzKit 的那一支
  function* cryBuild() {
    const b = new K.Bld(1 << 14), S = [[], []]; for (const g of [0, 1]) for (const l of [0, 1, 2]) { S[g][l] = CR.map(c => { const i = b.ni; b.lod = l; b.lt = null; b.ck = 0; b.ca = 255; b.cl = 0; crystals(b, l, c, g === 1); return [i, b.ni - i]; }); yield; }
    CY.m = K.upload(b); CY.S = S; stat.cryTris = b.ni / 3;
  }
  function cryRuns(level) { let a = -1, e = 0, n = 0; const go = () => { if (a >= 0) { gl.drawElements(gl.TRIANGLES, e - a, CY.m.ty, a * CY.m.sz); n++; } a = -1; }; gl.bindVertexArray(CY.m.vao); for (let i = 0; i < CR.length; i++) { const l = level(CR[i]); if (l < 0) continue; const q = CY.S[CR[i].hide ? 1 : 0][l][i]; if (a >= 0 && q[0] === e) e += q[1]; else { go(); a = q[0]; e = a + q[1]; } } go(); gl.bindVertexArray(null); stats.draws += n; }
  const cryNear = () => { const e = S.cam && S.cam.pos; return CY.m && K.on && K.p && e && e[1] < -40 && hyp(e[0] - wx(L.c[0]), e[2] - wz(L.c[1])) < 210 ? e : null; };
  const cryDraw = refl => { const e = cryNear(); if (!e) return; const p = K.p, q = refl ? 0 : K.tier(); K.bind(p); gl.uniform1fv(p.u('uCk'), K.sched()); XX.bindTex(K.txt, 7); gl.disable(gl.CULL_FACE); cryRuns(c => { if (!XX.sphereVisible(c.x, c.y + c.s * .3, c.z, c.s * 1.6)) return -1; const d = hyp(c.x - e[0], c.y - e[1], c.z - e[2]); return d < 20 && q ? 0 : d < 60 && !refl ? 1 : 2; }); };
  const cryShadow = k => { if (!cryNear() || !K.pD) return; K.bind(K.pD); cryRuns(c => k.vis(c.x, c.y + c.s * .3, c.z, c.s * 1.6) ? (k.i < 2 && !k.low ? 1 : 2) : -1); };
  cryDraw.label = 'ziyunFoot:crystals'; cryShadow.label = 'ziyunFoot:crystalShadow'; XX.draw.push(cryDraw); if (XX.drawShadow) XX.drawShadow.push(cryShadow);

  // ---- 焦木、倒木、風偃松 -------------------------------------------------------------------------------------------------
  const WA = Math.atan2(L.wind[1], L.wind[0]);
  safe('trees', () => {
    const T = [[-204.5, -379, 7.4, .42], [-183.5, -385, 5.4, .34], [-198.5, -431.5, 6.2, .40], [-183, -437.5, 4.2, .30], [-190, -447, 6.8, .40], [-222, -441, 5.8, .36], [-160, -404, 5.0, .32], [-139.5, -419, 6.4, .38], [-172, -407, 4.6, .3], [-220.5, -399, 5.6, .34], [-205, -458, 5.2, .34]];
    T.forEach(([u, v, h, r], i) => { if (F.pathD(u, v) < .8) return; const x = wx(u), z = wz(v), y = gy(x, z); if (hyp(gy(x + 1, z) - gy(x - 1, z), gy(x, z + 1) - gy(x, z - 1)) / 2 > 1.1) return; /* 陡壁上站不住 */ item(x, z, (b, lod) => charred(b, lod, x, y, z, h, r, WA + (i % 3 - 1) * .7, i + 1)); circle(x, z, r * 1.25, y, h * .8); });
    for (const [u, v, a, l, r] of [[-201, -381.5, 2.2, 3.4, .27], [-186, -431, .5, 3.8, .28], [-158, -418, 1.1, 3.0, .24], [-219, -454, 2.8, 3.6, .27]]) { const x = wx(u), z = wz(v), x1 = x + cos(a) * l, z1 = z + sin(a) * l; if (F.pathD(u, v) < .6) continue; const A = [x, gy(x, z) + r * .75, z], B = [x1, gy(x1, z1) + r * .55, z1]; item(x, z, (b, lod) => log(b, lod, A, B, r, l * 7 | 0)); for (const t of [.12, .38, .64, .9]) circle(lerp(x, x1, t), lerp(z, z1, t), r * .8, lerp(A[1], B[1], t), .2); }
    // 風偃松：全都倒向背風側
    if (XX.trees && XX.trees.add) { const E = XX.trees.extra, r = P.rng(909); let n = 0;
      const pine = (u, v, s, l) => { const x = wx(u), z = wz(v), y = gy(x, z), a = WA + (r() - .5) * .5; if (!XX.trees.add({ kind: 'pine', x, y: y - .12, z, s, rot: r() * 6.28, seed: r() })) return; const t = E[E.length - 1]; t.lx = cos(a) * l; t.lz = sin(a) * l; const R = .24 * s; item(x, z, (b, lod) => { if (lod === 3) b.pole([x, y - .3, z], [x + t.lx * 2.6, y + 2.6, z + t.lz * 2.6], R, R * .8, 7, 0); }); circle(x, z, R, y, 1.6); n++; };
      for (const [u, v, s, l] of [[-187, -378, 1.05, .34], [-205.5, -386, .8, .42], [-184.5, -391.5, .7, .5], [-201, -404, .75, .44], [-203.5, -432, .7, .36], [-222, -447.5, .95, .34], [-207, -457, .9, .36], [-184, -441, .8, .5], [-147, -400.5, .9, .4], [-139, -407, .8, .46], [-141, -428, .85, .4], [-191, -480, 1.0, .3], [-150, -483, 1.05, .3], [-136, -462, .95, .36], [-226, -418, .9, .34], [-229, -402, 1.0, .3], [-166, -399, .8, .4], [-157, -392, .95, .32]]) if (F.pathD(u, v) > .7) pine(u, v, s, l); stat.pines = n; }
  });

  // ---- 淺潭與谷底、矮叢 ---------------------------------------------------------------------------------------------------
  safe('tarn', () => {
    const T = L.tarn, x = wx(T.u), z = wz(T.v), y = OY + T.y, n = 28, ring = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; let d = 1.5; while (d < T.r * 1.7 && gy(x + cos(a) * d, z + sin(a) * d) < y + .02) d += .25; ring.push([x + cos(a) * (d + .25), y, z + sin(a) * (d + .25)]); }
    item(x, z, (b, lod) => { if (lod === 3) return; b.mat(M.POND, [.16, .17, .20]); for (let i = 0; i < n; i++) b.tri([x, y, z], ring[(i + 1) % n], ring[i], 0, 0, 1); }, { solid: false });
    // 水邊的石頭與蘆草由植被補；水面漣漪沿用既有材質
    const r = P.rng(66); const st = []; for (let i = 0; i < 22; i++) { const q = ring[(i * 5 + 2) % n], k = .16 + .34 * r(), o = 1 + (r() - .3) * .10; const sx = x + (q[0] - x) * o, sz = z + (q[2] - z) * o; if (gy(sx, sz) < y + .35) st.push([sx, sz, k, r()]); }
    item(x + .2, z, (b, lod) => { if (lod === 3) return; const q = P.rng(12); for (const s of st) { b.mat(M.ROCK, C.rock, .55 + .3 * s[3]); b.lump(s[0], gy(s[0], s[1]) + s[2] * .15, s[1], s[2] * 1.2, s[2] * .6, s[2], lod === 2 ? 5 : 8, lod === 2 ? 3 : 5, .18, q); } }, { solid: false });
  });
  const HE = [];
  safe('heather', () => {
    const r = P.rng(2027), sl = (x, z) => hyp(gy(x + .8, z) - gy(x - .8, z), gy(x, z + .8) - gy(x, z - .8)) / 1.6;
    for (let i = 0; i < 900 && HE.length < 150; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 50, u = L.c[0] + cos(a) * d, v = L.c[1] + sin(a) * d; if (!F.clear(u, v, .9) && !(hyp(u - L.gate.u, v - L.gate.v) > 6.2 && hyp(u - L.gate.u, v - L.gate.v) < L.gate.r + 1.5 && F.pathD(u, v) > .8)) continue; const x = wx(u), z = wz(v); if (F.noise(u * .12 + 2, v * .12) < .40 || sl(x, z) > .75 || CR.some(c => hyp(c.x - x, c.z - z) < c.s * .7 + .5 || hyp(c.foot[0] - x, c.foot[2] - z) < .7)) continue; HE.push([x, z, .30 + .34 * r(), r()]); }
    stat.heather = HE.length; const cell = new Map(); for (const h of HE) { const k = Math.floor(h[0] / 8) + ',' + Math.floor(h[1] / 8); let g = cell.get(k); if (!g) cell.set(k, g = []); g.push(h); }
    for (const g of cell.values()) item(g[0][0], g[0][1], (b, lod) => { if (lod === 3) return; for (const h of g) heath(b, lod, h[0], gy(h[0], h[1]), h[1], h[2], h[3]); }, { solid: false });
  });
  // 石楠似的紫花矮叢：伏地的枝團，頂上一層細穗
  function heath(b, lod, x, y, z, s, sd) {
    const r = P.rng(sd * 9999 | 0), n = lod === 2 ? 14 : lod ? 60 : 240, fl = sd < .72; b.mat(M.LEAF, [.145, .135, .115]); b.lump(x, y + s * .04, z, s * .74, s * .38, s * .74, lod === 2 ? 5 : 7, 3, .2, r);
    for (let i = 0; i < n; i++) { const a = r() * TAU, q = Math.sqrt(r()), g0 = fl && r() < .66, px = x + cos(a) * q * s, pz = z + sin(a) * q * s, h = s * (.62 + .34 * r()) * (1.12 - .72 * q * q), y1 = y + h * (g0 ? .46 : .10), w = s * (lod === 2 ? .17 : lod ? .06 : .028) * (.7 + .6 * r()), tx = cos(a) * q * s * .28, tz = sin(a) * q * s * .28, e = r() * 3.14, cx = cos(e) * w, cz = sin(e) * w; const g = g0 ? jit(r() < .5 ? [.50, .31, .49] : [.40, .26, .46], r, .5) : jit([.30, .31, .20], r, .4);
      b.mat(M.LEAF, g).aux(22); b.face([px - cx, y1, pz - cz], [px + cx, y1, pz + cz], [px + tx + cx * .6, y + h, pz + tz + cz * .6], [px + tx - cx * .6, y + h, pz + tz - cz * .6], 0, 0, 0, .45, 1); }
  }

  // ---- 進場後才做的事：蕨與矮灌木（分幀）、採集節點、氣氛 ------------------------------------------------------------------------------
  const X0 = wx(L.c[0]), Z0 = wz(L.c[1]); let job = null, wait = 0, glint = 0;
  function* plants() {
    const U = XX.under; if (!U || !U.add) return; const r = P.rng(515), G = new Map(), ids = [['fernA2', .8, 26], ['fernB', .9, 34], ['azalea', .8, 18], ['juncus', .8, 12]];
    for (const [id, s, n] of ids) for (let i = 0, k = 0; i < n * 14 && k < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 46; let u = L.c[0] + cos(a) * d, v = L.c[1] + sin(a) * d; if (id === 'juncus') { const q = L.tarn.r * (.95 + .3 * r()); u = L.tarn.u + cos(a) * q; v = L.tarn.v + sin(a) * q; } else if (!F.clear(u, v, .7)) continue; const x = wx(u), z = wz(v); if (hyp(gy(x + 1, z) - gy(x - 1, z), gy(x, z + 1) - gy(x, z - 1)) / 2 > .8 || F.blocked(x, z, gy(x, z))) continue; const key = Math.floor(x / 14) + ',' + Math.floor(z / 14); let g = G.get(key); if (!g) G.set(key, g = []); g.push({ id, x, z, y: gy(x, z), s: s * (.75 + .5 * r()) }); k++; if (!(k & 15)) yield; }
    let n = 0; for (const g of G.values()) { U.add(g); n += g.length; yield; } stat.plants = n;
  }
  function* nodes() {
    const ES = XX.enemySys, WG = XX.worldGather, FX = XX.playerFx; if (!ES || !ES.figure || !WG || !WG.gatherEcoNode) return; const LS = WG.ecoNodes();
    const near = (u, v, R) => { for (let k = 0; k < 40; k++) { const a = k * 2.4, d = k ? .5 * Math.sqrt(k) * R : 0, x = wx(u) + cos(a) * d, z = wz(v) + sin(a) * d, y = gy(x, z); if (hyp(gy(x + .7, z) - gy(x - .7, z), gy(x, z + .7) - gy(x, z - .7)) / 1.4 < .5 && !F.blocked(x, z, y)) return [x, y, z]; } return null; };
    const spec = [['iron', -140.5, -409], ['iron', -204, -426], ['iron', -190, -459.5], ['zhi', -184, -412], ['zhi', -220, -444], ['cao', -188, -429], ['cao', -203, -379], ['cao', -159, -413]];
    const ORE = { iron: ['玄鐵岩脈', 'tr_18', 8, 14, [.68, .74, .82]] }, HB = { zhi: ['九葉靈芝', 'tr_05', 'lingzhi', [.85, .34, .24], 20], cao: ['五行靈草', 'tr_01', 'spiritherb', [.42, .95, .62], 14] }; let i = 0;
    // 紫晶：眼睛看得到的每一簇就是一個節點。大簇（s ≥ 1.4）與小簇的產量、重生時間見 docs/modules/ziyunfoot.md「採集的量」
    for (const c of CR) { const big = c.s >= 1.4, f = c.foot, w = c.wall, n = { id: 'eco_zf_c' + c.sd, kind: 'ore', name: big ? '紫晶靈石簇' : '紫晶小簇', x: f[0], y: f[1], z: f[2], at: { x: c.x + c.n[0] * .3, y: c.y, z: c.z + c.n[2] * .3 }, drop: 'q2_array_stone', p: big ? 1 : .25, stones: big ? 12 : 4, xp: big ? 14 : 6, gx: big ? 18 : 8, cd: big ? 180000 : 120000, until: 0, fig: c, it: null };
      if (FX && FX.addInteractable) { n.it = { id: n.id, x: n.x, y: n.y, z: n.z, r: w ? 2.4 : 1.9 + c.s * .45, off: false, label: () => '探礦・' + n.name, onInteract: () => WG.gatherEcoNode(n) }; FX.addInteractable(n.it); } LS.push(n); stat.nodes++; }
    yield;
    for (const [k, u, v] of spec) { yield; const p = near(u, v, 1); if (!p) continue; const o = ORE[k], [x, y, z] = p, fig = o ? ES.figure({ T: { model: 'ore', hover: 0, far: 65 }, x, y, z, yaw: i * 1.7, sc: 1.05, r: .6, h: 1, ore: k, cmf: { vfxCol: o[4] } }) : ES.figure({ T: { model: HB[k][2], hover: 0, far: 60 }, x, y, z, yaw: i * 1.7, r: .4, h: .5, cmf: { vfxCol: HB[k][3] } }); ES.figures.push(fig);
      const n = { id: 'eco_zf_' + (i++), kind: o ? 'ore' : 'flora', name: o ? o[0] : HB[k][0], x, y, z, drop: o ? o[1] : HB[k][1], stones: o ? o[2] : 0, xp: o ? 14 : HB[k][4], until: 0, fig, it: null }; if (FX && FX.addInteractable) { n.it = { id: n.id, x, y, z, r: 2.4, off: false, label: () => (o ? '探礦・' : '採摘・') + n.name, onInteract: () => WG.gatherEcoNode(n) }; FX.addInteractable(n.it); } LS.push(n); stat.nodes++; }
  }
  function* setup() { yield* cryBuild(); yield* nodes(); yield* plants(); }
  F.blocked = (x, z, y) => { for (const c of cols) if (hyp(c.x - x, c.z - z) < c.r + .7 && y < c.top) return true; const S0 = XX.solid; return !!(S0 && S0.blocked && S0.blocked(x, z, y + .05, .5)); };
  let hooked = false;                                                                          // 99-saga-1 比這裡晚載入：第一幀才掛上「任務點避開障礙」
  const hookSaga = () => { hooked = true; if (XX.saga && XX.saga.blockers) XX.saga.blockers.push((x, z) => hyp(x - X0, z - Z0) < 70 && F.blocked(x, z, gy(x, z))); };

  // 氣氛：雲影壓低、陰影帶紫；黃昏到夜裡，遠山後偶爾一陣無聲的電光，慢起慢落，不閃爍
  const MO = { k: 0, t: 0, next: 9, a: -1, amb: [0, 0, 0], sun: [0, 0, 0] };
  const prev = window.XX_light;
  window.XX_light = function footLight(Li) {
    if (typeof prev === 'function') prev(Li); const k = MO.k; if (k < .003 || !Li.amb || !Li.sun) return; const g = MO.a >= 0 ? Math.sin(Math.min(1, MO.a / 1.5) * PI) : 0, n = Li.night == null ? 0 : Li.night, f = g * g * k * (.05 + .16 * n), A = Li.amb, S1 = Li.sun, a = MO.amb, s = MO.sun;
    a[0] = A[0] * (1 + .01 * k) + f * .55; a[1] = A[1] * (1 - .05 * k) + f * .55; a[2] = A[2] * (1 + .06 * k) + f; s[0] = S1[0] * (1 - .05 * k); s[1] = S1[1] * (1 - .08 * k); s[2] = S1[2] * (1 - .02 * k); Li.amb = a; Li.sun = s; Li.fogK = (Li.fogK == null ? 1 : Li.fogK) * (1 + .22 * k);
  };
  XX.reg('tick', function ziyunFootTick(dt) {
    if (!hooked) hookSaga(); dt = Math.min(.1, dt || 0); const c = S.cam && S.cam.pos; if (!c) return; const d = c[1] < -40 ? hyp(c[0] - X0, c[2] - Z0) : 1e9, t = 1 - sst(46, 86, d); MO.k += (t - MO.k) * (1 - Math.exp(-dt * 1.2)); if (Math.abs(t - MO.k) < .002) MO.k = t;
    if (d < 170 && job !== 0) { if (!job) { if (XX.solid && XX.solid.stats && !XX.solid.stats.tris) return; if ((wait += dt) < .3) return; job = setup(); } try { if (job.next().done) job = 0; } catch (e) { job = 0; XX.logErr('ziyunFoot:setup', e); } }
    if (MO.k < .2) { MO.a = -1; return; }
    if ((glint -= dt) < 0) { glint = .5 + Math.random() * .6; const L0 = CR.filter(q => !q.hide && hyp(q.x - c[0], q.z - c[2]) < 24), q = L0[Math.random() * L0.length | 0]; if (q) { const h = q.s * (.35 + .75 * Math.random()), e = (Math.random() - .5) * q.s * .5; spawnPart(q.x + q.n[0] * h + q.t1[0] * e, q.y + q.n[1] * h + (q.wall ? h * .4 : 0), q.z + q.n[2] * h + q.t1[2] * e, 0, .12, 0, [.80, .66, 1], .07, 1, .7, 5); parts[parts.length - 1].g = 0; } }
    MO.t += dt; if (MO.a >= 0) { MO.a += dt; if (MO.a > 1.5) MO.a = -1; } else if (MO.t > MO.next) { MO.t = 0; MO.next = 16 + Math.random() * 20; MO.a = 0; const q = PIL[Math.random() * 3 | 0]; if (q && q.length > 6 && XX.fx && XX.fx.bolt && hyp(c[0] - q[4], c[2] - q[6]) < 70) try { XX.fx.bolt(q[4] - .45, q[5] + q[2] - .3, q[6], q[4] + .35, q[5] + q[2] + .1, q[6] + .1, 'lightning', .16); } catch (e) { /* fx */ } }
  });
  Object.assign(F, { stat, colliders: cols, crystals: CR, crystalGeo: crystals, light: MO, ready: () => job === 0 });
})();
