// 99-sx-fb-b1-0-kit.js — 〈汴河水寨・冬衣〉外觀的零件（XX.fuben.shui.art）：圓木寨柵、繩、漁網、高腳屋、箭樓、舢板、烏篷貨船、補過的帆、魚架、蓑衣、罈桶籃、冬衣包與小棉鞋、垂柳、水鳥。
//   全部是程式畫的靜態網格（XX.qzKit 的 Bld）。(b, lod)：0 近（中畫質以上）、1 中（低畫質近處也用它）、2 遠與影子、3 碰撞（這裡多半不做：東西擺在走不到的地方）。
//   原點在那件東西的腳下（船在水面），+z 朝前。擺在哪裡見 -1-place.js；說明見 docs/modules/fuben-shuizhai-look.md
const XX = window.XX, K = XX && XX.qzKit, FB = XX && XX.fuben; if (!K || !FB) return;
const M = K.M, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, max = Math.max, min = Math.min;
const NS = FB.shui = FB.shui || {}, A = NS.art = {};
const rnd = A.rnd = s => { let a = (Math.floor(abs(s) * 9973) + 11) | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const C = A.C = { wood: [.36, .29, .22], old: [.42, .37, .30], dark: [.20, .165, .13], wet: [.11, .105, .085], moss: [.13, .17, .09], bark: [.27, .21, .15], rope: [.34, .27, .17], straw: [.66, .52, .28], thatch: [.46, .37, .22], mat: [.34, .28, .18], sail: [.64, .53, .36], patch: [.44, .30, .22], patch2: [.30, .36, .44], indigo: [.07, .12, .30], burlap: [.55, .45, .29], iron: [.30, .29, .30], jar: [.30, .17, .11], red: [.55, .14, .10], paper: [.92, .52, .22], fur: [.62, .40, .16] };
const set = (b, id, c, k) => { b.mat(id, c, k == null ? 1 : k).aux(0); return b; };
const seg = (lod, a, c, d) => lod === 0 ? a : lod === 1 ? c : d;

// 繩：兩點之間垂下去的一段
A.rope = function (b, lod, P, Q, sag, r) {
  const n = lod === 0 ? 7 : lod === 1 ? 4 : 2; set(b, M.CLOTH, C.rope, .9); let p = P;
  for (let i = 1; i <= n; i++) { const t = i / n, q = [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t - sag * 4 * t * (1 - t), P[2] + (Q[2] - P[2]) * t]; b.beam(p, q, r || .035, r || .035, { noCap: true }); p = q; }
};
// 盤起來的纜
A.coil = function (b, lod, x, y, z, r) {
  set(b, M.CLOTH, C.rope, .85); const n = seg(lod, 16, 10, 7); const k = lod === 0 ? 4 : lod === 1 ? 3 : 1;
  for (let i = 0; i < k; i++) { const R = r * (1 - i * .19), yy = y + .035 + i * .012; b.lathe(x, yy, z, [[R - .045, -.035], [R, 0], [R - .045, .035], [R - .09, 0], [R - .045, -.035]], n); }
};
// 削尖的圓木樁：下面浸在水裡的一截深、帶青苔
A.stake = function (b, lod, x, z, y0, top, r, k, sharp) {
  const n = seg(lod, 8, 6, 4), wl = -1.2; if (y0 < wl + .1) { set(b, M.BARK, C.wet, .9 + .3 * k); b.pole([x, y0, z], [x, wl + .12, z], r * 1.05, r * 1.02, n); set(b, M.BARK, C.moss, .8 + .4 * k); b.pole([x, wl + .12, z], [x, wl + .42, z], r * 1.04, r, n); y0 = wl + .42; }
  set(b, M.BARK, C.bark, .72 + .5 * k); b.seed(k * 251 | 0); const t = sharp === false ? top : top - .34; b.pole([x, y0, z], [x, t, z], r, r * .9, n, 0);
  set(b, M.WOOD, C.old, .9 + .3 * k); if (sharp === false) b.lathe(x, t, z, [[r * .9, 0], [r * .5, .035], [0, .04]], n); else b.lathe(x, t, z, [[r * .9, 0], [0, .34]], n);
};
// 寨柵：沿 pts（[x, z] 依序）打一排粗細高低不一的圓木，兩道橫木、繩箍。H 木台面以上的高
A.palisade = function (b, lod, pts, H, sd) {
  const R = rnd(sd), tops = [];
  for (let s = 0; s < pts.length - 1; s++) { const [ax, az] = pts[s], [bx, bz] = pts[s + 1], L = hyp(bx - ax, bz - az), n = max(1, Math.round(L / .40)), ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, r = .14 + R() * .06, k = R(), h = H * (.78 + R() * .36), j = (R() - .5) * .08, x = ax + (bx - ax) * t - uz * j, z = az + (bz - az) * t + ux * j; if (lod === 2 && i % 2) continue; A.stake(b, lod, x, z, -2.1, h, lod === 2 ? r * 1.5 : r, k, true); }
    const nx = -uz, nz = ux; set(b, M.WOOD, C.dark, 1.1); for (const [y, o] of [[.38, .2], [H * .62, .2], [.38, -.2], [H * .62, -.2]]) b.beam([ax + nx * o, y, az + nz * o], [bx + nx * o, y + (R() - .5) * .12, bz + nz * o], .09, .14);
    if (lod < 2) { set(b, M.CLOTH, C.rope, .8); for (let i = 1; i * 1.25 < L; i++) { const x = ax + ux * i * 1.25, z = az + uz * i * 1.25; for (const y of [.38, H * .62]) b.box(x, y - .09, z, .08, .19, .5, {}); } } }
};
// 漁網：掛在 P→Q 兩點之間、往下垂 h。菱形網眼用細條拼，下緣有浮子或墜石
A.net = function (b, lod, P, Q, h, sag, sd) {
  const R = rnd(sd || P[0] * 3 + P[2]), L = hyp(Q[0] - P[0], Q[2] - P[2]), nu = max(3, Math.round(L / seg(lod, .24, .42, .9))), nv = max(2, Math.round(h / seg(lod, .24, .42, .8)));
  const at = (u, v) => { const x = P[0] + (Q[0] - P[0]) * u, z = P[2] + (Q[2] - P[2]) * u, y = P[1] + (Q[1] - P[1]) * u - sag * 4 * u * (1 - u) * (.6 + v * .7) - h * v * (.86 + .14 * sin(u * 11 + sd)); return [x + sin(u * 9 + v * 4) * .06 * v, y, z + cos(u * 7 + v * 5) * .08 * v]; };
  set(b, M.CLOTH, [.20, .17, .11], .85 + R() * .2); const w = seg(lod, .010, .015, .028);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const o = j & 1 ? .5 : 0, u0 = min(1, (i + o) / nu), u1 = min(1, (i + o + .5) / nu), u2 = min(1, (i + o + 1) / nu), v0 = j / nv, v1 = (j + 1) / nv; b.beam(at(u0, v0), at(u1, v1), w, w, { noCap: true }); if (u1 < 1) b.beam(at(u1, v1), at(u2, v0), w, w, { noCap: true }); }
  A.rope(b, lod, P, Q, sag * .6, .028); if (lod < 2) for (let i = 0; i <= 6; i++) { const p = at(i / 6, 1); set(b, M.STONE, [.44, .42, .40]); b.lathe(p[0], p[1] - .06, p[2], [[0, 0], [.05, .05], [0, .1]], 6); }
};
// 曬網架：兩副人字腳、一根橫桿
A.netRack = function (b, lod, L, H, sd) {
  set(b, M.BAMBOO, [.30, .23, .12]); for (const x of [-L / 2, L / 2]) { b.pole([x, -.1, -.5], [x, H + .15, .06], .055, .045, 6); b.pole([x, -.1, .5], [x, H + .15, -.06], .055, .045, 6); }
  b.pole([-L / 2 - .25, H, 0], [L / 2 + .25, H, 0], .05, .05, 7, 3); A.net(b, lod, [-L / 2 + .1, H - .02, 0], [L / 2 - .1, H - .02, 0], H - .35, .14, sd);
};
// 魚架：三根竿上掛著一尾一尾的乾魚
A.fishRack = function (b, lod, L, sd) {
  const R = rnd(sd); set(b, M.BAMBOO, [.50, .40, .22]); for (const x of [-L / 2, 0, L / 2]) b.pole([x, -.1, 0], [x, 1.75, 0], .05, .04, 6);
  for (const y of [1.72, 1.2]) { set(b, M.BAMBOO, [.55, .44, .24]); b.pole([-L / 2 - .15, y, 0], [L / 2 + .15, y, 0], .03, .03, 6); if (lod === 2) continue;
    for (let x = -L / 2 + .12; x < L / 2 - .05; x += .17 + R() * .08) { const s = .8 + R() * .4; set(b, M.IRON, [.50, .50, .46], .8 + R() * .4); b.lathe(x, y - .36 * s, 0, [[0, 0], [.045 * s, .03], [.02, .08 * s], [.055 * s, .18 * s], [.035, .28 * s], [0, .34 * s]], seg(lod, 8, 5, 4), 1, .34); } }
};
// 蓑衣與斗笠：掛在一根短樁上
A.raincoat = function (b, lod) {
  set(b, M.BARK, C.dark); b.pole([0, -.1, 0], [0, 1.5, 0], .06, .05, 6); const n = seg(lod, 14, 9, 6);
  set(b, M.THATCH, [.52, .40, .20]); b.lathe(0, .42, .03, [[.34, 0], [.30, .08], [.31, .09], [.24, .46], [.27, .47], [.13, .82], [.06, .86]], n, 1, .7); set(b, M.STRAW, [.62, .48, .24]); b.lathe(0, 1.34, .02, [[.34, 0], [.20, .09], [0, .22]], n);
};
A.jar = function (b, lod, x, y, z, s, k) {
  const n = seg(lod, 14, 9, 6); set(b, M.CERAMIC, C.jar, .7 + .6 * k); b.lathe(x, y, z, [[0, 0], [.19 * s, 0], [.31 * s, .22 * s], [.32 * s, .36 * s], [.22 * s, .55 * s], [.13 * s, .61 * s], [.16 * s, .66 * s], [.12 * s, .68 * s]], n);
  set(b, M.CLOTH, k > .5 ? C.red : C.burlap, .9); b.lathe(x, y + .63 * s, z, [[.17 * s, 0], [.18 * s, .045], [.08 * s, .10 * s], [0, .11 * s]], n);
};
A.barrel = function (b, lod, x, y, z, s) {
  const n = seg(lod, 14, 9, 6); set(b, M.PLANK, C.wood); b.lathe(x, y, z, [[.27 * s, 0], [.33 * s, .24 * s], [.34 * s, .42 * s], [.31 * s, .64 * s], [.27 * s, .78 * s], [.24 * s, .76 * s], [0, .76 * s]], n);
  set(b, M.IRON, C.iron); for (const [r, h] of [[.30, .08], [.345, .34], [.315, .66]]) b.lathe(x, y + h * s, z, [[r * s, 0], [r * s + .016, .022], [r * s, .045]], n);
};
A.basket = function (b, lod, x, y, z, s, full) {
  const n = seg(lod, 14, 9, 6); set(b, M.BAMBOO, [.58, .45, .22]); b.lathe(x, y, z, [[0, 0], [.18 * s, 0], [.28 * s, .16 * s], [.26 * s, .34 * s], [.29 * s, .37 * s], [.25 * s, .37 * s], [.2 * s, .3 * s], [0, .26 * s]], n);
  if (lod < 2) { set(b, M.BAMBOO, [.40, .30, .14]); for (const h of [.09, .2]) b.lathe(x, y + h * s, z, [[(.245 + h * .14) * s, 0], [(.265 + h * .14) * s, .015], [(.245 + h * .14) * s, .03]], n); if (full) { set(b, M.IRON, [.48, .50, .48]); for (let i = 0; i < 6; i++) { const a = i * 1.05; b.lathe(x + cos(a) * .12 * s, y + .29 * s, z + sin(a) * .1 * s, [[0, 0], [.05, .05], [.035, .13], [0, .19]], 6, 1, .5); } } }
};
A.sack = function (b, lod, x, y, z, s, k) { const n = seg(lod, 12, 8, 6); set(b, M.CLOTH, C.burlap, .75 + .4 * k); b.lathe(x, y, z, [[0, 0], [.27 * s, .02], [.32 * s, .18 * s], [.25 * s, .42 * s], [.09 * s, .54 * s], [.13 * s, .64 * s], [0, .6 * s]], n, 1, .8); set(b, M.CLOTH, C.rope); b.lathe(x, y + .52 * s, z, [[.095 * s, 0], [.115 * s, .025], [.09 * s, .05]], n, 1, .8); };
// 冬衣包：靛青粗棉布裹著，四角露出麻布，十字麻繩
A.bale = function (b, lod, s, k) {
  s = s || 1; k = k == null ? .5 : k; const w = 1.02 * s, h = (.60 + .14 * k) * s, d = .76 * s, nu = seg(lod, 20, 14, 8), nv = seg(lod, 10, 7, 4), sp = (v, e) => Math.sign(v) * Math.pow(abs(v), e);
  // 軟的一大包：圓角、中間鼓、頂上被繩子勒出凹痕
  const P = (u, v, o) => { const a = u * TAU, e = (v - .5) * PI, c = sp(cos(e), .55), y = h / 2 + h / 2 * sp(sin(e), .66), bulge = 1 + .07 * sin(a * 3 + k * 9) * sin(v * PI) - .07 * Math.exp(-Math.pow((sp(cos(a), .5) * c - .34) / .09, 2)); o = o || 1; return [w / 2 * c * sp(cos(a), .68) * bulge * o, y * (1 - .09 * Math.exp(-Math.pow(cos(a) * c / .2, 2))) , d / 2 * c * sp(sin(a), .68) * bulge * o]; };
  const plain = k * 7 % 1 > .62; set(b, M.CLOTH, plain ? [.50, .42, .27] : [.13, .22, .44], .75 + .4 * k);      /* 有的是靛青布裹著，有的外頭套了麻袋 */
  b.sheet((u, v) => P(u, v), nu, nv, w * 2.6, h * 1.6);
  if (lod < 2) { set(b, M.CLOTH, plain ? [.14, .24, .48] : [.80, .70, .50], .95); for (const u0 of [.07, .32, .57, .82]) b.sheet((u, v) => P(u0 + u * .11, .56 + v * .3, 1.025), 3, 3, .3, .3); }
  const n = seg(lod, 16, 10, 6); set(b, M.CLOTH, C.rope, 1.2);
  const ring = f => { let p = f(0); for (let i = 1; i <= n; i++) { const q = f(i / n * TAU); b.beam(p, q, .032, .032, { noCap: true }); p = q; } };
  for (const x of [-.34, .34]) { const c = Math.pow(1 - Math.pow(abs(x), 2.2), .42); ring(a => [x * w / 2 * 1.02, h / 2 + h / 2 * sp(sin(a), .55) * .99, d / 2 * sp(cos(a), .5) * c * 1.02]); }
  ring(a => [w / 2 * sp(cos(a), .45) * 1.015, h * .46, d / 2 * sp(sin(a), .45) * 1.015]);
  if (lod < 2) b.lathe(.34 * w / 2, h * .98, 0, [[0, 0], [.055, .02], [.028, .065], [0, .07]], 7);
};
// 一雙小棉鞋：巴掌大，一隻靠著另一隻
A.shoes = function (b, lod, x, y, z, yaw, c) {
  if (lod === 2) return; const n = seg(lod, 12, 8, 6); b.push(x, y, z, yaw);
  for (const [dx, dz, ry] of [[-.075, 0, .18], [.075, .045, -.3]]) { b.push(dx, 0, dz, ry); set(b, M.CLOTH, [.82, .76, .60]); b.lathe(0, 0, 0, [[0, 0], [.058, .004], [.062, .018], [.05, .03]], n, 1, 1.75); set(b, M.CLOTH, c || [.66, .16, .11]); b.lathe(0, .026, .012, [[.056, 0], [.054, .03], [.032, .055], [0, .06]], n, 1, 1.6); set(b, M.DARK, C.dark); b.lathe(0, .075, -.038, [[.034, 0], [.02, .006], [0, .002]], n); set(b, M.CLOTH, c || [.66, .16, .11]); b.lathe(0, .045, -.038, [[.042, 0], [.036, .032]], n); b.pop(); }
  b.pop();
};
A.stool = (b, lod, x, y, z) => { set(b, M.WOOD, C.wood); b.lathe(x, y + .36, z, [[0, 0], [.21, 0], [.22, .045], [0, .05]], seg(lod, 12, 8, 6)); if (lod < 2) for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4; b.beam([x + cos(a) * .2, y, z + sin(a) * .2], [x + cos(a) * .12, y + .37, z + sin(a) * .12], .055, .055); } };

// ---------------- 燈籠：紙身、竹骨、上下黑漆蓋、穗子。原點在燈籠中心 ----------------
A.lantern = function (b, lod, x, y, z, s, red) {
  const n = seg(lod, 12, 8, 6), c = red ? [.86, .20, .09] : C.paper;
  b.mat(M.GLOW, c, red ? .72 : .66).aux(0); b.lathe(x, y - .2 * s, z, [[.07 * s, 0], [.16 * s, .07 * s], [.19 * s, .2 * s], [.16 * s, .33 * s], [.07 * s, .4 * s]], n);
  if (lod === 2) return; set(b, M.DARK, C.dark); b.lathe(x, y + .19 * s, z, [[.085 * s, 0], [.09 * s, .03 * s], [.02, .06 * s]], n); b.lathe(x, y - .24 * s, z, [[.04, 0], [.085 * s, .02 * s], [.075 * s, .045 * s]], n);
  if (lod === 0) { for (let i = 0; i < 6; i++) { const a = i * PI / 3, cc = cos(a), ss = sin(a); b.beam([x + cc * .075 * s, y - .2 * s, z + ss * .075 * s], [x + cc * .195 * s, y, z + ss * .195 * s], .008, .008, { noCap: true }); b.beam([x + cc * .195 * s, y, z + ss * .195 * s], [x + cc * .075 * s, y + .2 * s, z + ss * .075 * s], .008, .008, { noCap: true }); } set(b, M.CLOTH, C.red); b.pole([x, y - .24 * s, z], [x, y - .40 * s, z], .008, .03 * s, 6); }
};
// 一串小燈籠：掛在兩點之間的繩上
A.lanternLine = function (b, lod, P, Q, n, sag) {
  A.rope(b, lod, P, Q, sag, .018); for (let i = 1; i <= n; i++) { const t = i / (n + 1); A.lantern(b, lod, P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t - sag * 4 * t * (1 - t) - .2, P[2] + (Q[2] - P[2]) * t, .62, i % 3 === 0); }
};
// 旗：竿子＋一面邊緣參差的布（會飄）
A.banner = function (b, lod, H, w, h, col, sd) {
  const R = rnd(sd || 3); set(b, M.BAMBOO, [.24, .18, .10]); b.pole([0, -2, 0], [0, H, 0], .075, .05, seg(lod, 8, 6, 4), 2); b.pole([0, H - .12, 0], [w + .1, H - .06, 0], .03, .025, 5);
  const nu = seg(lod, 6, 4, 2), nv = seg(lod, 9, 6, 3); b.mat(M.CLOTH, col, 1).aux(110); b.sheet((u, v) => [.06 + u * w, H - .16 - v * h * (1 - .14 * (u > .3 && u < .7 ? 0 : 1) * v) - (v > .99 ? sin(u * 19 + sd) * .09 : 0), sin(u * 3.4 + v * 4 + sd) * .09 * (u + v * .4)], nu, nv, w, h); b.aux(0);
  if (lod < 2) { set(b, M.CLOTH, C.patch); b.face([w * .3, H - h * .62, .12], [w * .62, H - h * .6, .13], [w * .6, H - h * .42, .11], [w * .28, H - h * .44, .1]); }
};

// ---------------- 屋：高腳屋（漁寮、貨倉、遠處的寨屋）。原點在地板中心的正下方、木台面高；+z 是門面 ----------------
// o = { w, d, h 牆高, fl 地板高, sd, open 門面敞開（貨倉）, lit 窗裡亮, roofC }
A.hut = function (b, lod, o) {
  const w = o.w || 4, d = o.d || 3.2, H = o.h || 2.1, fl = o.fl == null ? .5 : o.fl, R = rnd(o.sd || w * 7 + d), n = seg(lod, 8, 6, 4);
  const xs = [-w / 2 + .14, w / 2 - .14]; if (w > 5) xs.splice(1, 0, 0);
  for (const x of xs) for (const z of [-d / 2 + .14, d / 2 - .14]) A.stake(b, lod, x, z, -2.3, fl, .13, R(), false);
  if (lod < 2) { set(b, M.WOOD, C.dark); for (const z of [-d / 2 + .14, d / 2 - .14]) for (let i = 0; i < xs.length - 1; i++) { b.beam([xs[i], -1.05, z], [xs[i + 1], fl - .2, z], .07, .09); b.beam([xs[i], fl - .2, z], [xs[i + 1], -1.05, z], .07, .09); } }
  set(b, M.WOOD, C.dark, 1.15); for (const z of [-d / 2 + .06, d / 2 - .06]) b.beam([-w / 2 - .12, fl - .07, z], [w / 2 + .12, fl - .07, z], .13, .17);
  const pl = seg(lod, .3, .5, 1.6); for (let x = -w / 2; x < w / 2 - .01; x += pl) { const ww = min(pl, w / 2 - x) - .025; set(b, M.PLANK, C.old, .72 + R() * .4); b.box(x + ww / 2, fl + .01 + (R() - .5) * .02, (R() - .5) * .08, ww, .07, d + .1, {}); }
  const y0 = fl + .08, y1 = y0 + H;
  // 四角柱與橫枋
  set(b, M.BARK, C.bark, .8); for (const x of [-w / 2 + .1, w / 2 - .1]) for (const z of [-d / 2 + .1, d / 2 - .1]) b.pole([x, y0, z], [x, y1 + .12, z], .1, .085, n);
  set(b, M.WOOD, C.dark); for (const z of [-d / 2 + .1, d / 2 - .1]) b.beam([-w / 2 - .2, y1, z], [w / 2 + .2, y1, z], .1, .14); for (const x of [-w / 2 + .1, w / 2 - .1]) b.beam([x, y1 - .05, -d / 2 - .15], [x, y1 - .05, d / 2 + .15], .1, .13);
  // 豎板牆：寬窄深淺不一，有縫；窗留空
  const wall = (ax, az, bx, bz, holes) => { const L = hyp(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L; let s = .02; while (s < L - .05) { const ww = min(seg(lod, .2 + R() * .14, .42 + R() * .2, 1.4), L - s - .02), m = s + ww / 2, x = ax + ux * m, z = az + uz * m; let h0 = y0, h1 = y1 - .06 - R() * .05; const hole = holes && holes.find(q => m > q[0] && m < q[1]);
      set(b, M.PLANK, C.wood, .62 + R() * .5); if (abs(ux) > .5) { if (hole) { b.box(x, h0, z, ww - .018, hole[2] - h0, .07, {}); b.box(x, hole[3], z, ww - .018, h1 - hole[3], .07, {}); } else b.box(x, h0, z, ww - .018, h1 - h0, .07, {}); } else { if (hole) { b.box(x, h0, z, .07, hole[2] - h0, ww - .018, {}); b.box(x, hole[3], z, .07, h1 - hole[3], ww - .018, {}); } else b.box(x, h0, z, .07, h1 - h0, ww - .018, {}); } s += ww; } };
  const win = (cx, ww) => [cx - ww / 2, cx + ww / 2, y0 + .75, y0 + 1.4];
  wall(-w / 2 + .1, -d / 2 + .06, w / 2 - .1, -d / 2 + .06, null);
  wall(-w / 2 + .06, -d / 2 + .1, -w / 2 + .06, d / 2 - .1, [win(d / 2 - .1, .8)]); wall(w / 2 - .06, -d / 2 + .1, w / 2 - .06, d / 2 - .1, [win(d / 2 - .1, .8)]);
  if (!o.open) { const L = w - .2; wall(-w / 2 + .1, d / 2 - .06, w / 2 - .1, d / 2 - .06, [win(L * .22, .8), [L * .56, L * .56 + .95, y0, y0 + 1.75]]);
    set(b, M.WOOD, C.dark, 1.2); const dx = -w / 2 + .1 + L * .56; for (const x of [dx - .02, dx + .97]) b.box(x, y0, d / 2 - .03, .1, 1.82, .1, {}); b.box(dx + .475, y0 + 1.76, d / 2 - .03, 1.1, .11, .1, {}); set(b, M.DARK, C.dark); b.face([dx, y0, d / 2 - .12], [dx + .95, y0, d / 2 - .12], [dx + .95, y0 + 1.75, d / 2 - .12], [dx, y0 + 1.75, d / 2 - .12]);
    if (lod < 2) { set(b, M.PLANK, C.wood, 1.1); b.push(dx + .02, y0, d / 2 - .02, -1.0); for (let i = 0; i < 4; i++) b.box(.1 + i * .21, .02, 0, .2, 1.68, .05, {}); set(b, M.WOOD, C.dark); b.box(.42, .4, .035, .8, .09, .03, {}); b.box(.42, 1.25, .035, .8, .09, .03, {}); b.pop(); } }
  // 窗：紙糊的窗紙透著光、幾根窗櫺
  const panes = []; if (!o.open) panes.push([-w / 2 + .1 + (w - .2) * .22, d / 2 - .08, 0]); panes.push([-w / 2 + .08, 0, -PI / 2], [w / 2 - .08, 0, PI / 2]);
  for (const [x, z, yaw] of panes) { b.push(x, y0, z, yaw); if (o.lit !== false) { b.mat(M.GLOW, [.86, .50, .20], .36).aux(0); b.face([-.4, .75, 0], [.4, .75, 0], [.4, 1.4, 0], [-.4, 1.4, 0]); } set(b, M.WOOD, C.dark); if (lod < 2) for (const xx of [-.22, 0, .22]) b.box(xx, .75, .05, .035, .66, .03, {}); b.box(0, .70, .06, .92, .07, .09, {}); b.box(0, 1.39, .06, .92, .07, .09, {}); b.pop(); }
  // 草頂：兩面坡、一層一層、屋脊壓一根竿
  const rise = o.rise || d * .34, ov = .45, rows = seg(lod, 6, 4, 2), rc = o.roofC || C.thatch;
  for (const s of [1, -1]) for (let i = 0; i < rows; i++) { const t0 = i / rows, t1 = (i + 1.18) / rows, za = s * (d / 2 + ov) * (1 - t0), zb = s * (d / 2 + ov) * max(0, 1 - t1), ya = y1 - .08 + (rise + .18) * t0, yb = y1 - .08 + (rise + .18) * min(1.04, t1) - .02, cols = seg(lod, 5, 3, 1);
    for (let k = 0; k < cols; k++) { const x0 = -w / 2 - .35 + (w + .7) * k / cols, x1 = -w / 2 - .35 + (w + .7) * (k + 1) / cols, j = (R() - .5) * .07; set(b, M.THATCH, rc, .7 + R() * .45); const P = [x0, ya + j, za], Q = [x1, ya - j, za], S2 = [x1, yb + .07, zb], T = [x0, yb + .07, zb]; if (s > 0) b.face(P, Q, S2, T, x0, i * .4); else b.face(Q, P, T, S2, x0, i * .4); set(b, M.THATCH, rc, .42); if (s > 0) b.face([x0, ya + j - .1, za], [x1, ya - j - .1, za], Q, P); else b.face([x1, ya - j - .1, za], [x0, ya + j - .1, za], P, Q); } }
  set(b, M.PLANK, C.wood, .7); for (const x of [-w / 2 + .06, w / 2 - .06]) { b.tri([x, y1 - .05, -d / 2 + .1], [x, y1 - .05, d / 2 - .1], [x, y1 + rise - .06, 0]); b.tri([x, y1 - .05, d / 2 - .1], [x, y1 - .05, -d / 2 + .1], [x, y1 + rise - .06, 0]); }
  set(b, M.BARK, C.dark, 1.2); b.pole([-w / 2 - .42, y1 + rise + .17, 0], [w / 2 + .42, y1 + rise + .17, 0], .09, .09, n, 3);
  if (lod < 2) { for (const x of [-w / 2 - .34, w / 2 + .34]) for (const s of [1, -1]) b.beam([x, y1 - .1, s * (d / 2 + ov)], [x, y1 + rise + .28, -s * .1], .09, .09); }
};

// ---------------- 箭樓：四根斜腳、交叉撐、梯子、護板、補過的油布頂。原點在樓腳 ----------------
A.tower = function (b, lod, H, o) {
  o = o || {}; const R = rnd(o.sd || H), foot = o.foot || 1.45, top = foot * .72, n = seg(lod, 8, 6, 4), L = [[-1, -1], [1, -1], [1, 1], [-1, 1]], k = y => foot + (top - foot) * y / H;
  set(b, M.BARK, C.bark, .8); for (const [x, z] of L) b.pole([x * foot * 1.04, -1.9, z * foot * 1.04], [x * top, H + .1, z * top], .16, .11, n, 2);
  if (lod === 3) return;
  const floors = [.25, H * .5, H - .35]; set(b, M.WOOD, C.dark, 1.15);
  for (let i = 0; i < 4; i++) { const a = L[i], c = L[(i + 1) % 4]; for (let f = 0; f < 2; f++) { const y0 = floors[f], y1 = floors[f + 1]; b.beam([a[0] * k(y1), y1, a[1] * k(y1)], [c[0] * k(y1), y1, c[1] * k(y1)], .09, .11); b.beam([a[0] * k(y0), y0, a[1] * k(y0)], [c[0] * k(y1), y1, c[1] * k(y1)], .07, .09); b.beam([c[0] * k(y0), y0, c[1] * k(y0)], [a[0] * k(y1), y1, a[1] * k(y1)], .07, .09); } }
  if (lod < 2) { set(b, M.CLOTH, C.rope, .85); for (const [x, z] of L) for (const y of floors.slice(1)) b.lathe(x * k(y), y - .11, z * k(y), [[.135, 0], [.165, .05], [.14, .1], [.168, .15], [.135, .2]], n); }
  // 梯子
  set(b, M.BAMBOO, [.28, .22, .12]); for (const x of [-.3, .3]) b.pole([x, -.1, -foot - .5], [x, H - .1, -top - .06], .045, .04, 5); const rungs = seg(lod, H / .32 | 0, H / .55 | 0, 4); for (let i = 1; i < rungs; i++) { const t = i / rungs; b.pole([-.3, H * t, -foot - .5 + (foot - top + .44) * t], [.3, H * t, -foot - .5 + (foot - top + .44) * t], .025, .025, 4); }
  // 台板
  const W = top * 2 + .9, pl = seg(lod, .28, .55, 1.4); for (let x = -W / 2; x < W / 2 - .02; x += pl) { const ww = min(pl, W / 2 - x) - .02; set(b, M.PLANK, C.old, .7 + R() * .4); b.box(x + ww / 2, H + (R() - .5) * .02, 0, ww, .1, W + .1, {}); }
  set(b, M.WOOD, C.dark); for (const s of [1, -1]) { b.beam([-W / 2, H - .05, s * (top + .05)], [W / 2, H - .05, s * (top + .05)], .12, .14); }
  // 護板（半身高，留一個口子）與欄
  for (let s = 0; s < 4; s++) { b.push(0, 0, 0, s * PI / 2); const e = W / 2; let x = -e + .04; while (x < e - .1) { const ww = seg(lod, .24, .5, 1.2); const w2 = min(ww, e - .04 - x); if (!(s === 2 && x > -.5 && x < .35)) { set(b, M.PLANK, C.wood, .62 + R() * .45); b.box(x + w2 / 2, H + .1, e - .04, w2 - .03, (s === 0 ? .5 : .72) + R() * .16, .06, {}); } x += w2; } set(b, M.WOOD, C.dark, 1.2); if (s !== 2) b.beam([-e, H + .95, e - .02], [e, H + .95, e - .02], .08, .09); b.pop(); }
  set(b, M.BARK, C.bark, .7); for (const [x, z] of L) b.pole([x * (top + .36), H, z * (top + .36)], [x * (top + .36), H + 2.25, z * (top + .36)], .075, .06, n);
  // 頂：油布、竹竿、補丁
  const rw = top + .9; const tarp = (u, v) => { const x = (u - .5) * rw * 2, z = (v - .5) * rw * 2; return [x, H + 2.15 + (1 - abs(v - .5) * 2) * .85 - sin(u * PI) * .10 + sin(u * 9 + v * 7) * .025, z]; };
  set(b, M.MATTING, o.roof || C.mat); b.sheet(tarp, seg(lod, 9, 5, 2), seg(lod, 8, 4, 2), rw * 2, rw * 2);
  if (lod < 2) { set(b, M.CLOTH, C.patch, .9); const p = (u, v) => { const q = tarp(u, v); return [q[0], q[1] + .03, q[2]]; }; b.sheet((u, v) => p(.14 + u * .24, .10 + v * .22), 3, 3, 1, 1); set(b, M.CLOTH, C.patch2, .9); b.sheet((u, v) => p(.58 + u * .2, .62 + v * .24), 3, 3, 1, 1);
    set(b, M.BAMBOO, [.45, .36, .2]); b.pole(tarp(-.04, .5), tarp(1.04, .5), .045, .045, 6, 3); for (const v of [0, 1]) b.pole(tarp(0, v), tarp(1, v), .035, .035, 5, 3); }
};

// ---------------- 船。原點在水面中心，+x 是船頭方向 ----------------
// 船身：一段一段的肋，舷板外翻、有壓條；裡面看得到艙底與橫樑
A.hull = function (b, lod, L, W, H, o) {
  o = o || {}; const R = rnd(o.sd || L), n = seg(lod, 16, 10, 5);
  const P = t => { const e = abs(t * 2 - 1), w = W * .5 * Math.pow(max(0, 1 - Math.pow(e, 2.7)), .6) + .07, g = H * (.60 + .55 * Math.pow(e, 3) + (t > .5 ? .12 * Math.pow(e, 4) : 0)), k = -.28 + .34 * Math.pow(e, 4); return { x: (t - .5) * L, w, g, k }; };
  for (let i = 0; i < n; i++) { const a = P(i / n), c = P((i + 1) / n); for (const s of [1, -1]) {
      const rows = [[.55, 0, C.wet, 1], [.86, .42, C.dark, 1.15], [1.0, .72, C.wood, .9], [1.04, 1, C.wood, 1.12]];
      let p0 = [a.x, a.k, s * a.w * .28], p1 = [c.x, c.k, s * c.w * .28];
      for (const [wk, hk, col, k] of rows) { const q0 = [a.x, hk ? a.k + (a.g - a.k) * hk : a.k + .1, s * a.w * (hk ? wk : .62)], q1 = [c.x, hk ? c.k + (c.g - c.k) * hk : c.k + .1, s * c.w * (hk ? wk : .62)]; set(b, M.PLANK, col, k * (.9 + R() * .2)); if (s > 0) b.face(p0, p1, q1, q0, a.x, hk); else b.face(p1, p0, q0, q1, a.x, hk); p0 = q0; p1 = q1; }
      set(b, M.WOOD, C.old, .9); b.beam([a.x, a.g + .02, s * a.w * 1.05], [c.x, c.g + .02, s * c.w * 1.05], .13, .11, { noCap: lod > 0 });
      // 內側
      set(b, M.PLANK, C.dark, .95); const fy = .08, I0 = [a.x, fy, s * a.w * .7], I1 = [c.x, fy, s * c.w * .7], J0 = [a.x, a.g - .03, s * a.w * .93], J1 = [c.x, c.g - .03, s * c.w * .93]; if (s > 0) b.face(I1, I0, J0, J1); else b.face(I0, I1, J1, J0); }
    set(b, M.PLANK, C.old, .6 + R() * .3); b.face([a.x, .1, a.w * .72], [c.x, .1, c.w * .72], [c.x, .1, -c.w * .72], [a.x, .1, -a.w * .72]); }
  if (lod < 2) { set(b, M.WOOD, C.dark, 1.1); for (let i = 2; i < n - 1; i += 2) { const q = P(i / n); b.beam([q.x, q.g - .14, -q.w * .96], [q.x, q.g - .14, q.w * .96], .12, .07); b.beam([q.x, .1, -q.w * .68], [q.x, q.g - .1, -q.w * .9], .07, .09); b.beam([q.x, .1, q.w * .68], [q.x, q.g - .1, q.w * .9], .07, .09); }
    for (const t of [0, 1]) { const q = P(t), s = t ? 1 : -1; b.beam([q.x - s * .1, q.k, 0], [q.x + s * .12, q.g + .28, 0], .14, .14); } }
  return P;
};
// 舢板（老槳頭的那種）：篙、槳、魚簍、纜
A.sampan = function (b, lod, sd) {
  A.hull(b, lod, 4.8, 1.55, .62, { sd: sd || 4 }); if (lod === 3) return;
  set(b, M.BAMBOO, [.55, .45, .25]); b.pole([-2.0, .5, .3], [1.6, .82, .52], .032, .028, 6, 3); set(b, M.WOOD, C.old); b.pole([-1.5, .55, -.35], [.6, .48, -.42], .03, .03, 6); b.beam([.6, .48, -.42], [1.25, .46, -.44], .16, .04);
  A.basket(b, lod, .7, .1, .12, .85, true); if (lod < 2) { A.coil(b, lod, 1.55, .12, -.05, .24); set(b, M.MATTING, C.mat); b.box(-.9, .1, 0, .8, .06, .9, {}); }
};
// 補過的帆：竹編橫桿分成一條一條，每條顏色不一，幾塊補丁、一兩個破口
A.sail = function (b, lod, x, y0, z, w, h, sd, belly) {
  const R = rnd(sd), N = 7, B = belly == null ? .5 : belly;
  const at = (u, v) => [x - w * .72 + u * w * (1 - v * .14), y0 + v * h + u * u * .5 * v, z + sin(u * PI) * B * (.4 + .6 * sin(v * PI))];
  for (let i = 0; i < N; i++) { const v0 = i / N, v1 = (i + 1) / N; b.mat(M.CLOTH, C.sail, .72 + R() * .34).aux(0); b.sheet((u, v) => { const q = at(u, v0 + (v1 - v0) * v); q[2] += sin(v * PI) * .09; return q; }, seg(lod, 8, 5, 2), seg(lod, 3, 2, 1), w, h / N);
    set(b, M.BAMBOO, [.40, .32, .18]); b.pole(at(-.03, v0), at(.5, v0), .035, .035, 5); b.pole(at(.5, v0), at(1.03, v0), .035, .035, 5); }
  b.pole(at(-.03, 1), at(1.03, 1), .05, .05, 6, 3);
  if (lod < 2) for (const [u, v, a, c, col] of [[.12, .2, .2, .12, C.patch], [.55, .45, .16, .16, C.patch2], [.3, .72, .22, .09, C.burlap], [.68, .14, .14, .1, C.patch]]) { set(b, M.CLOTH, col); const f = (s, t) => { const q = at(u + a * s, v + c * t); return [q[0], q[1], q[2] + .11]; }; b.sheet(f, 2, 2, 1, 1); }
};
// 烏篷貨船：+x 船頭。長 17、寬 4.6。甲板上給冬衣包留的位子在 A.DECK（船的座標）
A.DY = 1.2;
A.DECK = [[-6.4, 0], [-5.1, .9], [-5.0, -.85], [-3.6, .1], [-2.0, .75], [-1.9, -.8], [-.4, .15], [1.1, -.35]];
A.cargo = function (b, lod) {
  A.hull(b, lod, 17, 4.6, 2.2, { sd: 9 }); const R = rnd(17), D = A.DY;
  // 甲板
  const pl = seg(lod, .34, .7, 1.8); for (let z = -1.75; z < 1.75; z += pl) { set(b, M.PLANK, C.old, .6 + R() * .42); b.box(-2.3, D - .09 + (R() - .5) * .02, z + pl / 2, 8.8 + R() * .5, .09, pl - .025, {}); }
  set(b, M.PLANK, C.dark); for (const x of [-6.75, 2.15]) b.box(x, .1, 0, .1, D - .14, 3.3, {});
  if (lod === 3) return;
  // 烏篷：三段拱，竹篾篷、竹箍
  for (let s = 0; s < 3; s++) { const x0 = 2.3 + s * 1.45, x1 = x0 + 1.55, r = 1.82 - (s === 1 ? 0 : .09), yb = D + .03; set(b, M.MATTING, [.16, .14, .11], s === 1 ? 1.35 : 1); b.sheet((u, v) => { const a = u * PI; return [x0 + (x1 - x0) * v, yb + sin(a) * r * .92, cos(a) * r]; }, seg(lod, 14, 9, 5), seg(lod, 3, 2, 1), r * PI, x1 - x0);
    set(b, M.BAMBOO, [.52, .40, .20]); const n = seg(lod, 12, 8, 4); for (const x of [x0, x1]) for (let i = 0; i < n; i++) { const a = i / n * PI, c = (i + 1) / n * PI; b.pole([x, yb + sin(a) * (r * .92 + .02), cos(a) * (r + .02)], [x, yb + sin(c) * (r * .92 + .02), cos(c) * (r + .02)], .045, .045, 5); } }
  set(b, M.DARK, C.dark); b.face([6.65, D, 1.45], [6.65, D, -1.45], [6.65, D + 1.2, -.95], [6.65, D + 1.2, .95]);
  // 桅、帆、纜
  set(b, M.BARK, C.bark, .8); b.pole([-.9, .2, 0], [-.9, 9.3, 0], .17, .08, seg(lod, 10, 7, 4), 2); A.sail(b, lod, -1.0, 3.4, .25, 4.6, 6.0, 5, .65);
  for (const [x, y, z] of [[-8.1, 2.3, 0], [8.2, 2.5, 0], [-3.5, 1.35, 2.25], [-3.5, 1.35, -2.25]]) A.rope(b, lod, [-.9, 9.1, 0], [x, y, z], .1, .03);
  // 舵、船頭的眼、燈
  set(b, M.WOOD, C.dark, 1.2); b.beam([-8.2, 2.1, 0], [-9.0, -.6, 0], .16, .12); b.box(-9.05, -.7, 0, .7, .9, .1, {}); b.beam([-8.2, 2.1, 0], [-6.9, 2.35, 0], .1, .1);
  if (lod < 2) { for (const s of [1, -1]) { set(b, M.PAPER, [.90, .86, .74]); b.push(7.0, 1.15, s * 1.36, s > 0 ? .42 : PI - .42); b.lathe(0, 0, 0, [[0, 0], [.13, 0], [.17, .13], [.13, .26], [0, .27]], 12, 1, .2); set(b, M.DARK, C.dark); b.lathe(0, .07, .03, [[0, 0], [.07, .04], [0, .12]], 10, 1, .4); b.pop(); }
    A.coil(b, lod, 1.4, D, -1.1, .42); A.basket(b, lod, 1.7, D, 1.0, 1.1, false); A.barrel(b, lod, -6.2, D, -1.0, .8); A.lantern(b, lod, -7.5, 3.2, .5, .9); set(b, M.BAMBOO, [.28, .22, .12]); b.pole([-7.5, .9, .5], [-7.5, 3.5, .5], .04, .035, 6);
    set(b, M.BAMBOO, [.30, .24, .13]); b.pole([-6, 1.8, 2.0], [3, 1.95, 2.15], .04, .035, 6, 3); }
};

// ---------------- 草木與鳥 ----------------
// 垂柳：斜斜伸出水面的老幹，一大蓬垂下來的枝條。原點在樹腳
A.willow = function (b, lod, sd, lean) {
  const R = rnd(sd), n = seg(lod, 10, 7, 5), L = lean || 1.1;
  set(b, M.BARK, [.24, .20, .15]); const trunk = [[0, -2, 0], [.15, .2, .05], [L * .5, 1.8, .25], [L * .75, 3.1, .15], [L * 1.25, 4.0, .4]]; for (let i = 0; i < trunk.length - 1; i++) b.pole(trunk[i], trunk[i + 1], .44 - i * .085, .36 - i * .08, n);
  const crown = []; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + R(), from = trunk[2 + (i % 3)], r = 1.2 + R() * 1.3, q = [from[0] + cos(a) * r, 3.7 + R() * 1.5, from[2] + sin(a) * r]; set(b, M.BARK, [.24, .20, .15]); b.pole(from, q, .12, .04, seg(lod, 6, 5, 4)); crown.push(q); }
  // 一條條細枝垂下來，枝上左右交錯的窄葉（不是一條一條的緞帶）
  const strands = seg(lod, 26, 14, 7), segs = seg(lod, 9, 5, 2);
  for (const q of crown) for (let i = 0; i < strands; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 1.15, x = q[0] + cos(a) * d, z = q[2] + sin(a) * d, y = q[1] + .25 - d * .3, len = 1.3 + R() * 2.2, c = cos(i * 2.4), s = sin(i * 2.4), tone = .55 + R() * .75; let p = [x, y, z];
    for (let k = 1; k <= segs; k++) { const t = k / segs, p2 = [x + cos(a) * t * t * .45 + sin(k * 2 + i) * .05, y - len * t + (1 - t) * .12 * sin(t * PI), z + sin(a) * t * t * .45];
      if (lod === 0) { set(b, M.BARK, [.20, .19, .11]); b.face([p[0] - c * .006, p[1], p[2] - s * .006], [p[0] + c * .006, p[1], p[2] + s * .006], [p2[0] + c * .006, p2[1], p2[2] + s * .006], [p2[0] - c * .006, p2[1], p2[2] - s * .006]); }
      const L = seg(lod, .17, .26, .5), w = seg(lod, .020, .032, .09), m = [(p[0] + p2[0]) / 2, (p[1] + p2[1]) / 2, (p[2] + p2[2]) / 2];
      for (const side of lod === 2 ? [k & 1 ? 1 : -1] : [1, -1]) { const o = side * .72, tip = [m[0] + c * L * o, m[1] - L * (.72 + R() * .4), m[2] + s * L * o], mid = [(m[0] + tip[0]) / 2, (m[1] + tip[1]) / 2 + .01, (m[2] + tip[2]) / 2]; b.mat(M.LEAF, [.17, .26, .12], tone * (.8 + R() * .5)).aux(0);
        const A0 = [mid[0] - s * w, mid[1], mid[2] + c * w], B0 = [mid[0] + s * w, mid[1], mid[2] - c * w]; b.tri(m, A0, tip); b.tri(m, tip, B0); b.tri(m, tip, A0); b.tri(m, B0, tip); }
      p = p2; } }
};
// 蒼鷺：單腳站著
A.heron = function (b, lod) {
  const n = seg(lod, 10, 7, 5); set(b, M.BAMBOO, [.55, .45, .2]); b.pole([.06, 0, 0], [.06, .62, -.02], .016, .016, 5); b.pole([-.07, .62, -.02], [-.07, .34, .14], .016, .016, 5); b.pole([-.07, .34, .14], [-.07, .42, -.06], .013, .013, 5);
  set(b, M.CLOTH, [.72, .76, .80]); b.pole([0, .66, -.2], [0, .82, .08], .10, .13, n, 1); b.pole([0, .82, .08], [0, .88, .2], .13, .06, n); set(b, M.CLOTH, [.40, .45, .52]); b.pole([0, .72, -.14], [0, .62, -.44], .09, .012, n);
  set(b, M.CLOTH, [.82, .84, .86]); b.pole([0, .86, .18], [0, 1.06, .26], .045, .032, n); b.pole([0, 1.06, .26], [0, 1.22, .2], .032, .03, n); b.lathe(0, 1.19, .22, [[0, 0], [.05, .03], [.04, .09], [0, .11]], n);
  set(b, M.BAMBOO, [.72, .52, .18]); b.pole([0, 1.25, .24], [0, 1.21, .48], .022, .003, 5); set(b, M.DARK, C.dark); b.pole([0, 1.3, .2], [0, 1.33, .02], .012, .004, 4);
};
A.nest = function (b, lod, sd) {
  const R = rnd(sd); set(b, M.STRAW, [.55, .42, .20]); b.lathe(0, 0, 0, [[0, 0], [.36, .02], [.44, .13], [.33, .19], [.2, .09], [0, .07]], seg(lod, 14, 9, 6));
  if (lod < 2) { for (let i = 0; i < 26; i++) { const a = R() * TAU, r = .25 + R() * .22; set(b, M.STRAW, [.6, .46, .22], .7 + R() * .6); b.beam([cos(a) * r, .08 + R() * .1, sin(a) * r], [cos(a + .9) * r, .08 + R() * .12, sin(a + .9) * r], .015, .015, { noCap: true }); } set(b, M.PAPER, [.78, .84, .76]); for (const [x, z] of [[-.07, .02], [.07, -.04], [.02, .09]]) b.lathe(x, .08, z, [[0, 0], [.05, .03], [.045, .07], [0, .11]], 9); }
};
// 水邊的石頭
A.rocks = function (b, lod, sd, s) { const R = rnd(sd); for (let i = 0; i < 5; i++) { set(b, M.ROCK, [.17, .18, .16], .6 + R() * .5); const r = (.28 + R() * .45) * (s || 1); b.lump((R() - .5) * 1.8, -.1 + R() * .12, (R() - .5) * 1.4, r, r * .55, r * .8, seg(lod, 9, 7, 5), seg(lod, 5, 4, 3), .22, R); } };

// ---------------- 虎皮大椅 ----------------
A.throne = function (b, lod) {
  const n = seg(lod, 10, 7, 5); set(b, M.BARK, C.bark, .9); for (const x of [-.75, .75]) { b.pole([x, 0, .42], [x, 1.02, .42], .095, .085, n); b.pole([x, 0, -.42], [x * 1.12, 2.15, -.62], .11, .07, n); b.pole([x, .98, .46], [x * 1.04, .95, -.5], .085, .085, n, 3); b.lathe(x, 1.0, .45, [[0, 0], [.13, .05], [.1, .16], [0, .2]], n); }
  set(b, M.WOOD, C.dark, 1.2); b.box(0, .5, 0, 1.55, .16, 1.0, { ch: .03 }); b.beam([-.95, 1.98, -.6], [.95, 1.98, -.6], .14, .2); b.beam([-.8, 1.05, -.54], [.8, 1.05, -.54], .1, .12);
  // 虎皮：椅背垂到腳前，一道一道黑紋
  const hide = (u, v) => { const x = (u - .5) * 1.34 * (1 - .12 * sin(v * PI * 3)), y = v < .5 ? 2.02 - v * 2 * 1.32 : v < .78 ? .70 : .70 - (v - .78) / .22 * .62, z = v < .5 ? -.55 + v * .1 : v < .78 ? -.48 + (v - .5) / .28 * 1.0 : .53 + (v - .78) * .5; return [x, y + sin(u * 11 + v * 9) * .015, z + .03]; };
  set(b, M.CLOTH, C.fur); b.sheet(hide, seg(lod, 12, 8, 4), seg(lod, 22, 14, 6), 1.3, 2.6);
  if (lod < 2) for (let i = 0; i < 9; i++) { const v = .05 + i * .105; for (const s of [-1, 1]) { set(b, M.CLOTH, [.09, .065, .045]); const f = (t, q) => { const p = hide(.5 + s * (.06 + t * .42), v + q * .034 * (1 - t * .7) + t * .045); return [p[0], p[1] + .008, p[2] + .016]; }; b.sheet(f, 4, 1, .5, .1); } }
  set(b, M.DARK, C.dark);
};
