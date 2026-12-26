// 99-rp-sect-2-huang.js — 黃階洞府「雲棲小院」：後山南緣，背靠山壁。青瓦正屋與舊木屋同一塊地基（家具一件都不必挪），東邊是鑿進山裡的石室，
//   石室前砌一塊坡田，山泉從壁上落下來，穿過前院，小石橋過溪到院門。擴地（20 → 24）山壁往後退、前院往前長，石室多一進。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, SK = H && H.sect, Kt = IN && IN.kit; if (!SK) return;
const { M, C, parts: Q } = Kt, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, cos = Math.cos, sin = Math.sin, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const ID = 'home-huang', n2 = SK.n2, fb = SK.fb, leaf = Kt.farm.leaf, rng = Q.rng, LOW = SK.LOW, rnd = Math.random;
const FZ = 17, cz = x => FZ + .22 * sin(x * .62 + .6), hw = (x, W) => .82 + .10 * sin(x * 1.3) + .85 * sst(W - 4.6, W - 2.4, x);      // 溪的中線與半寬；到瀑布下面放寬成一潭
const TY = .6;      // 坡田高

// ---- 地 -----------------------------------------------------------------------------------------------------------------------------------
SK.earth = function (b, W, Z, m, B, carve, skip) {      // m：往前往左伸出去幾公尺；B：往山壁那兩邊；carve(x, z) → 往下挖多少；skip(x0, z0, x1, z1) 為真的那一格不做（臺地蓋著）
  // 平的地方一格兩公尺；有水道、池子的格子才細分。細格的高低照粗格內插，兩邊接得起來
  const st = LOW() ? .62 : qName === 'med' && W > 30 ? .54 : .42, k = Math.max(3, Math.round(1.9 / st)), T = st * k, nx = Math.ceil((W + m + B) / T), nz = Math.ceil((Z + m + B) / T), Y = (x, z) => { const o = Math.max(0, -x, z - Z); return -.022 - .024 * Math.pow(o, 1.4) - .018 * n2(x * 1.3, z * 1.3); }; b.mat(M.SOIL).aux(1);
  for (let q = 0; q < nz; q++) for (let p = 0; p < nx; p++) {
    const x0 = p * T - m, z0 = q * T - B, x1 = x0 + T, z1 = z0 + T; if (skip && skip(x0, z0, x1, z1)) continue; let d = 0; for (let e = -1; e <= k + 1 && !d; e++) for (let f = -1; f <= k + 1; f++) if (carve(x0 + f * st, z0 + e * st) > .001) { d = 1; break; }
    const a = Y(x0, z0), c = Y(x1, z0), e = Y(x0, z1), f = Y(x1, z1), n = d ? k : 1; Q.surf(b, (i, j) => { const x = x0 + i * T, z = z0 + j * T; return [x, (a * (1 - i) + c * i) * (1 - j) + (e * (1 - i) + f * i) * j - (d ? carve(x, z) : 0), z, x, z]; }, n, n, true);
  }
};
const carve = W => (x, z) => { const h = hw(x, W); return .52 * sst(h + .22, h - .30, Math.abs(z - cz(x))); };

// ---- 山壁的腳線：後面一排、轉個彎、右邊一排 ----------------------------------------------------------------------------------------------------------
const wallLine = SK.wallLine = (W, Z, x0, off, end) => { const r = 1.8, L1 = W + off - r - x0, La = r * PI / 2, L3 = Z + end + off - r, L = L1 + La + L3; return { L, foot(s) { if (s < L1) return [x0 + s, -off, 0, 1]; s -= L1; if (s < La) { const a = s / r; return [W + off - r + sin(a) * r, -off + r - cos(a) * r, -sin(a), cos(a)]; } s -= La; return [W + off, -off + r + s, -1, 0]; }, sz: z => L1 + La + (z + off - r), sx: x => x - x0 }; };

const scene = (b, o, lod) => {
  const W = o.W, Z = W, r = rng(.137), A = wallLine(W, Z, -4.5, .75, 4.5), sf = A.sz(cz(W)), low = lod > 0;
  const H0 = s => { const f = A.foot(s), e = Math.max(0, f[1] - (Z - 5)); return (6.6 + 2.6 * n2(s * .24, 3) + .7 * sin(s * .5)) * (1 - .50 * sst(0, 9, e)) * (.62 + .38 * sst(-4.5, 3, f[0])) - .5 * Math.exp(-((s - sf) ** 2) * 1.2); };
  const foot = s => { const f = A.foot(s), g = .75 * Math.exp(-((s - sf) ** 2) * .9); return [f[0] - f[2] * g, f[1] - f[3] * g, f[2], f[3]]; };
  const P = SK.crag(b, low, { L: A.L, foot, h: H0, back: 6.5, c0: 2, wet: p => p[0] > W - 1.5 ? Math.exp(-((p[2] - cz(W)) ** 2) * .5) : 0 });
  const on = (s, t) => P(s, H0(s) * t, H0(s));      // 山壁上的一點
  // 壁上的草木：蕨、灌木、垂藤
  for (let i = 0; i < (low ? 26 : 62); i++) { const s = 2 + r() * (A.L - 5), t = [.30, .62, .86, 1][r() * 4 | 0] + r() * .05; if (Math.abs(s - sf) < 1.1) continue; const p = on(s, t), f = A.foot(s); if (f[1] < 0 && p[0] > 15 && p[0] < W && t < .8) continue; SK.fern(b, p[0] + f[2] * .05, p[1] + .02, p[2] + f[3] * .05, .24 + r() * .22, r, low); }
  for (let i = 0; i < (low ? 12 : 24); i++) { const s = 1 + r() * (A.L - 3), p = on(s, r() < .6 ? 1 : .64); if (Math.abs(s - sf) < 1.3) continue; SK.bush(b, low, p[0], p[1] - .05, p[2], .22 + r() * .26); }
  for (let i = 0; i < (low ? 14 : 40); i++) { const s = 2 + r() * (A.L - 5); if (Math.abs(s - sf) < 1) continue; const f = A.foot(s), p = on(s, .97); SK.vine(b, p[0] + f[2] * .10, p[1], p[2] + f[3] * .10, .7 + r() * 1.5, r, low, f[2], f[3]); }
  for (let i = 0; i < (low ? 14 : 30); i++) { const s = A.L * r(), f = A.foot(s); if (Math.abs(s - sf) < 1.9 || f[1] < 0 && f[0] > 6 && f[0] < W) continue; const k = .35 + r() * .55; SK.stone(b, f[0] + f[2] * k, .04, f[1] + f[3] * k, .16 + r() * .24, r, low); if (r() < .6) SK.fern(b, f[0] + f[2] * (k + .25), 0, f[1] + f[3] * (k + .1), .26 + r() * .16, r, low); }
  // 潭後面、山腳外側的地：不然從山壁與院牆的縫會看到底下的雲
  { b.mat(M.SOIL).aux(1); Q.surf(b, (i, j) => { const x = lerp(W + .30, W + 4.6, i), z = lerp(W - 7, W + .9, j); return [x, -.05 + .55 * i + .05 * (n2(x * 1.7, z * 1.7) - .5), z, x, z]; }, 6, 8, true); }
  // 瀑布：兩段，落進潭裡
  { const x = W + .15, z = cz(W), top = on(sf, 1), mid = on(sf, .45), yaw = -PI / 2; SK.fall(b, top[0] - .02, mid[1] - .1, z, top[1] + .02, .85, yaw, .50, low); SK.fall(b, Math.min(mid[0] - .25, x), -.20, z + .06, mid[1] + .05, 1.35, yaw, .60, low); SK.foam(b, x - .75, -.155, z + .06, 1.15); for (const [dx, dz, s] of [[-.05, -.72, .34], [.0, .78, .38], [-.62, -.98, .22], [-.62, 1.05, .20]]) SK.stone(b, x + dx, .0, z + dz, s, r, low, [.86, .88, .86]); }
  // 溪水與兩岸的石頭
  SK.water(b, -4, FZ - 2, W + .3, FZ + 2, -.17); { const n = Math.round((W + 3) / (low ? .62 : .36)); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = -2.6 + (i + r() * .8) * (W + 3) / n, h = hw(x, W); if (Math.abs(x - 5) < 1.15) continue; SK.stone(b, x, -.10 + r() * .05, cz(x) + s * (h + .02 + r() * .14), .10 + r() * r() * .22, r, 1, r() < .3 ? [.84, .86, .80] : 0); if (r() < .30) SK.reed(b, x, -.04, cz(x) + s * (h + .24), r, low); } }
  for (let i = 0; i < 5; i++) SK.stone(b, 12.98 + .06 * sin(i * 4), -.17, 16.12 + i * .44, .24, r, 0, [1.06, 1.04, 1.0]);
  SK.lotus(b, W - 1.6, -.165, cz(W) + 1.0, r, low, low ? 7 : 13, 3); SK.lotus(b, 9.2, -.165, cz(9.2) - .25, r, low, low ? 4 : 7, 1); SK.lotus(b, 1.6, -.165, cz(1.6) + .2, r, low, 5, 1);
  SK.bridge(b, low, 5, FZ, 1.8, 4, .42, false);
  // 坡田：亂石駁岸，草頂，一道石階
  { const X0 = 16, Z0 = 8.5, Z1 = 15.5; b.mat(M.SOIL).aux(1); const top = (a, c, e, g) => Q.surf(b, (i, j) => { const x = lerp(a, e, i), z = lerp(c, g, j); return [x, TY + .004 + .014 * (n2(x * 1.7, z * 1.7) - .5), z, x, z]; }, Math.max(1, Math.ceil((e - a) / .6)), Math.max(1, Math.ceil((g - c) / .6)), true); top(X0 + .12, Z0 + .12, 17, 9.5); top(18.5, Z0 + .12, W + .7, 9.5); top(X0 + .12, 9.5, W + .7, Z1 - .12);
    const run = (x0, z0, x1, z1) => { const L = hyp(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L; for (let row = 0; row < 3; row++) { let t = 0; while (t < L - .02) { const l = Math.min(L - t, .34 + r() * .42), h = [.24, .22, .17][row], y = [-.03, .20, .42][row] - .0, k = .80 + r() * .3, cx = x0 + ux * (t + l / 2), c2 = z0 + uz * (t + l / 2), bump = r() * .035; b.mat(row === 2 ? M.STONE : M.ROCK, row === 2 ? C.stone : [1.10, 1.06, .98], k).aux(0); b.seed(r() * 255); const wx = Math.abs(ux) > .5 ? l - .014 : .30 + bump * 2, wz = Math.abs(ux) > .5 ? .30 + bump * 2 : l - .014; b.box(cx, y, c2, wx, h - .010, wz, { ch: low ? 0 : .025, a0: .62 + row * .16 }); t += l; } } for (let i = 0; i < L * 1.3; i++) { const t = r() * L, s = r() < .5; if (s) SK.vine(b, x0 + ux * t - uz * .17, TY - .02, z0 + uz * t + ux * .17, .22 + r() * .28, r, low); else SK.fern(b, x0 + ux * t - uz * .24, 0, z0 + uz * t + ux * .24, .18 + r() * .12, r, low); } };
    run(X0 + .1, Z0 + .1, X0 + .1, Z1 - .1); run(X0 + .1, Z1 - .1, W + .4, Z1 - .1); run(17, Z0 + .1, X0 + .1, Z0 + .1); run(W + .3, Z0 + .1, 18.5, Z0 + .1); run(17.02, 9.5, 17.02, Z0); run(18.48, Z0, 18.48, 9.5);
    for (let i = 0; i < (low ? 26 : 80); i++) { const x = X0 + .3 + r() * (W - X0 - .3), z = Z0 + .3 + r() * (Z1 - Z0 - .6); if (x > 17.3 && z > 9.7 && z < 14.8 || x > 16.8 && x < 18.7 && z < 9.7) continue; SK.grass(b, x, TY, z, .16, low ? 4 : 7, r); } }
};
IN.kind('h_huang', { tile: 8, layer: 'rug', size: [1, 1], h: 5, walk: 1, solid: false, contact: 0, noFade: 1, lod: 1, key: o => o.W + '', build: scene });
// 石室的頂：山石蓋著，長了草；用同一個高度函式，兩進接得起來
const dome = (x, z, W) => { const u = clamp((x - 14.6) / .9, 0, 1), f = clamp((7.95 - z) / 1.5, 0, 1); return 2.55 + (2.1 + 1.5 * n2(x * .7, z * .6)) * sst(0, .55, f) * (.30 + .70 * sst(0, 1, u)) + .9 * (fb(x * 1.1, z * 1.1) - .5) * sst(0, .3, f) + 1.5 * sst(5, -1, z) + .6 * sst(W - 2, W, x); };
const caveRoof = (x0, x1, W) => (b, h, lod) => {
  const st = lod ? .75 : .46, X0 = x0, X1 = x1 + (x1 >= W ? .9 : 0), nu = Math.ceil((X1 - X0) / st), nv = Math.ceil(8.6 / st), ox = h.x + h.w / 2, oz = h.z + h.d / 2, G = []; for (let j = 0; j <= nv + 1; j++) for (let i = 0; i <= nu; i++) { const x = lerp(X0, X1, i / nu), t = j / nv, z = j === 0 ? 7.45 : lerp(7.86 + .22 * n2(x * 1.7, 4), -.75, Math.pow((j - 1) / nv, 1.45)); G.push([x - ox, (j === 0 ? 2.32 : dome(x, z, W)) + .0, z - oz]); void t; }
  SK.facets(b, G, nu, nv + 1, { mix: 1, grassAt: .84, rockRow: lod ? 3 : 5, ao: (u, v) => v < .02 ? .5 : 1 }); const r = rng(.3 + x0 * .01); for (let i = 0; i < (lod ? 8 : 22); i++) { const x = lerp(X0 + .3, X1 - .3, r()), z = 7.4 - r() * 5; r() < .4 ? SK.bush(b, lod, x - ox, dome(x, z, W) - .08, z - oz, .18 + r() * .18) : SK.fern(b, x - ox, dome(x, z, W), z - oz, .24 + r() * .16, r, lod); } for (let i = 0; i < (lod ? 6 : 16); i++) { const x = lerp(X0 + .2, X1 - .2, r()); if (Math.abs(x - 17.5) < .75) continue; SK.vine(b, x - ox, 2.5, 8.06 - oz, .4 + r() * .8, r, lod); }
  if (x0 < 16) { b.mat(M.STONE, C.stone, .9); b.box(17.5 - ox, 2.42, 8.06 - oz, 1.25, .40, .10, { ch: .03, skip: 0 }); if (Kt.text) { b.mat(M.CLOTH, [.50, .15, .10]).aux(1); Kt.text(b, '石室', 17.5 - ox, 2.62, 8.117 - oz, .28, { n: lod ? 12 : 22, gap: 1.3 }); } }
};

// 正屋的頂連著簷柱、雀替與匾：進屋時一起散去
const mainRoof = R => (b, h, lod) => {
  const low = lod > 0; Kt.roof(b, Object.assign({}, h, { roof: R }), lod); b.push(-h.x - h.w / 2, -h.y, -h.z - h.d / 2); for (const x of [7.12, 9.55, 11.45, 14.75]) { b.mat(M.STONE, C.stone); b.box(x, .12, 7.86, .30, .12, .30, { ch: .03 }); b.mat(M.WOOD, C.dark); b.pole([x, .24, 7.86], [x, 2.82, 7.86], .082, .076, low ? 7 : 11, 2, .9); for (const s of [-1, 1]) if (x + s * .5 > 7 && x + s * .5 < 14.9) b.beam([x, 2.40, 7.86], [x + s * .40, 2.79, 7.86], .05, .06, { ch: .012 }); } b.mat(M.WOOD, C.dark); b.box(11, 2.72, 7.86, 8.0, .13, .11, { ch: .02, skip: 0 });
  { b.mat(M.PLANK, [.42, .30, .20]); b.box(10.5, 2.42, 7.20, 1.3, .38, .05, { ch: .015, skip: 0 }); if (Kt.text) { b.mat(M.CLOTH, [.92, .74, .36]).aux(1); Kt.text(b, '清心居', 10.5, 2.61, 7.232, .26, { n: low ? 12 : 22, gap: 1.18 }); } } b.pop();
};
SK.mainRoof = mainRoof;

// ---- 房間 -----------------------------------------------------------------------------------------------------------------------------------
const stones = []; const lay = (A, B, C1, E, n, w) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), u = 1 - t, f = k => u * u * u * A[k] + 3 * u * u * t * B[k] + 3 * u * t * t * C1[k] + t * t * t * E[k], s = w + .10 * sin(i * 2.3); stones.push({ x: +(f(0) - s / 2).toFixed(2), z: +(f(1) - s / 2).toFixed(2), w: s, d: s * .92, y: .02, mat: 'pave' }); } };
lay([10.5, 8.5], [9.9, 10.6], [6.2, 10.9], [5, 14.6], 9, 1.0); lay([11.3, 8.6], [13, 8.4], [14, 7.9], [15.4, 7.9], 5, .82); stones.push({ x: 4.45, z: 19.1, w: 1.1, d: .5, y: .02, mat: 'pave' });
{ const n = stones.length; lay([5, 19.8], [5.1, 20.6], [4.9, 21.6], [5, 22.6], 4, 1.0); lay([6.4, 20.4], [9, 21.6], [14, 19.6], [18.6, 21.8], 13, .84); for (let i = n; i < stones.length; i++) stones[i].grown = 1; }      // 擴地之後才有的路
const PATH = SK.path1 = stones;
const fixed = L => L.map(o => Object.assign({ fixed: true, free: true }, o));
function fit(d) {
  const T = H.TIERS[1], s = H.state(), W = T.size[s.tier === 'huang' ? s.grown | 0 : 0] || 20, big = W > 20; if (d.size[0] === W && d.houses.length) return; d.size = [W, W];
  d.houses = [
    { x: 7, z: 1, w: 8, d: 6, y: .15, h: 2.9, style: 'plaster', floor: 'plank', fill: .46, link: [1], roof: { build: mainRoof({ kind: 'gable', rh: 2.25, ov: 1.05, ovx: .5, tint: [.90, .98, 1.04], sd: 17, gable: { c: [1.04, 1.02, .97] } }) }, walls: { n: { win: [{ at: 4.4, w: 1.35, y: 1.0, h: 1.0, pat: 1 }, { at: 6.75, w: 1.25, y: 1.22, h: .85, pat: 1 }] }, e: null, s: { door: [{ at: 3.5, w: 1.35, style: 'open' }], win: [{ at: 1.35, w: 1.4, y: .95, h: 1.15, pat: 1 }, { at: 6.0, w: 1.7, y: .95, h: 1.15, pat: 1 }] }, w: { win: [{ at: 4.1, w: 1.5, y: .95, h: 1.15, pat: 1 }] } } },
    { x: 15, z: 1, w: 5, d: 6, y: .15, h: 2.65, style: 'rock', floor: 'flag', fill: .40, link: big ? [0, 2] : [0], ridge: 'x', roof: { build: caveRoof(14.75, big ? 20 : 20, W) }, walls: { w: null, n: {}, e: big ? null : {}, s: { door: [{ at: 2.5, w: 1.45, h: 2.15, style: 'curtain' }] } } }];
  if (big) d.houses.push({ x: 20, z: 1, w: 4, d: 6, y: .15, h: 2.65, style: 'rock', floor: 'flag', fill: .34, link: [1], ridge: 'x', roof: { build: caveRoof(20, 24, W) }, walls: { w: null, n: {}, e: {}, s: { win: [{ at: 2, w: 1.2, y: 1.0, h: .9, pat: 2 }] } } });
  d.walls = [{ house: 0, x0: 15, z0: 7, x1: 15, z1: 1, style: 'half', h: 2.65 }, { style: 'rubble', x0: .5, z0: .6, x1: .5, z1: 16, h: .72, t: .34 }, { style: 'rubble', x0: .5, z0: 18, x1: .5, z1: W - .5, h: .72, t: .34 }, { style: 'rubble', x0: .5, z0: W - .5, x1: W, z1: W - .5, h: .72, t: .34, door: [{ at: 4.5, w: 2.1, style: 'none' }] }];
  if (big) d.walls.push({ house: 1, x0: 20, z0: 7, x1: 20, z1: 1, style: 'rock', h: 2.65, door: [{ at: 1.5, w: 1.3, h: 2.1, style: 'none' }] });
  d.floors = [{ x: 7, z: 7, w: 8, d: 1, y: .15, mat: 'stone' }, { x: 0, z: 16, w: W, d: 2, y: 0, mat: 'water', walk: false, hide: 1 }, { x: W - 3.5, z: 15.5, w: 3.5, d: 3.5, y: 0, mat: 'water', walk: false, hide: 1 },
    { x: 4, z: 15, w: 2, d: 1.5, ramp: [0, .42, 'z'], y: .42, mat: 'bridge', hide: 1 }, { x: 4, z: 16.5, w: 2, d: 1, y: .42, mat: 'bridge', hide: 1 }, { x: 4, z: 17.5, w: 2, d: 1.5, ramp: [.42, 0, 'z'], y: .42, mat: 'bridge', hide: 1 }, { x: 12.5, z: 16, w: 1, d: 2, y: .02, mat: 'stone', hide: 1 },
    { x: 15.6, z: 7, w: W - 15.6, d: 1.45, y: .02, mat: 'flag' }, { x: 16, z: 8.5, w: 1, d: 1, y: TY, mat: 'grass', hide: 1 }, { x: 18.5, z: 8.5, w: W - 18.5, d: 1, y: TY, mat: 'grass', hide: 1 }, { x: 16, z: 9.5, w: W - 16, d: 6, y: TY, mat: 'grass', hide: 1 }, { x: 17, z: 8.5, w: 1.5, d: 1, ramp: [0, TY, 'z'], y: TY, mat: 'stone' }];
  d.ground = { mat: 'grass', tufts: .85, build: b => SK.earth(b, W, W, 4, 1.2, carve(W)) }; d.doors[0].z = W - .95; d.spawn = { x: 5, z: W - 2.4, yaw: PI };
  d.objects = fixed([{ k: 'h_huang', at: [0, 0], W }, { k: 'h_gate1', at: [5, W - .5] }, { k: 'c_cat', at: [11.12, 7.42] }, { k: 'h_crane', at: [9.5, 15.4] }, { k: 'h_crane', at: [2.2, 19], v: 1, yaw: 1.4 }, { k: 'h_koi', at: [W - 1.9, cz(W)], v: 0, y: -.155, R: [.9, .55] }, { k: 'h_koi', at: [W - 1.9, cz(W)], v: 1, y: -.155, R: [1.1, .7] }, { k: 'h_koi', at: [9, FZ], v: 2, y: -.155, R: [1.7, .3] }, { k: 'c_fly', at: [6.4, 13], c: 'w' }, { k: 'c_fly', at: [18, 12], c: 'y' },
    { k: 'pine', at: [-1.6, 6.4], y: -.3, s: 1.15 }, { k: 'pine', at: [W + 2.6, 11.5], y: 6.6, s: 1.1 }, { k: 'pine', at: [3.4, -2.8], y: 6.2, s: 1.2 }, { k: 'pine', at: [13.6, -3.0], y: 7.0, s: 1.25 }, { k: 'bamboo', at: [W + 1.7, W - 1], y: 3.4, s: 1.1 }, { k: 'bamboo', at: [W + 1.9, W - 2.4], y: 4, s: 1.2 }, { k: 'pine', at: [W + 1.8, 3.2], y: 6.8, s: .9 }].concat(big ? [{ k: 'h_lamp', at: [13.25, 21.75] }] : []));
}
const d = { id: ID, name: '雲棲小院', sub: '雲夢宗 · 後山南緣', size: [20, 20], back: 6, ground: { mat: 'grass' }, surround: { kind: 'cloud' }, spawn: { x: 5, z: 17.6, yaw: PI }, cam: { h: 12 }, houses: [], walls: [], floors: [], edit: true, layout: () => H.layout(ID), laid: () => H.laid(), extra: () => H.extra(ID), doors: [{ id: 'gate', x: 5, z: 19.05, yaw: PI, r: 1.4, to: 'exit', label: '出院門' }], objects: [], allow: { jump: true } };
SK.rooms = SK.rooms || {}; SK.rooms[ID] = fit; { const e0 = IN.enter; IN.enter = function (id, o) { const f = SK.rooms[id]; if (f && IN.defs[id]) f(IN.defs[id]); return e0.call(IN, id, o); }; }
IN.define(d); SK.huang = ID;

// ---- 住進來就有的東西（舊家的家當照原位帶來，這裡只列新添的）-----------------------------------------------------------------------------------------
SK.start1 = [
  ['lamp_sect', 6.75, 14.25], ['lamp_sect', 3.25, 18.75], ['lamp_sect', 15.25, 9.25],
  // 石室：蒲團、香爐、書架、劍架、石燈、掛軸
  ['mat_2', 17.5, 3], ['lowtable', 17.5, 2.5], ['h_censer', 17.5, 1.75], ['cushion_sage', 17.5, 3.25], ['scrolls', 17.25, 2.5], ['candle', 17.75, 2.25], ['shelf_book', 19.75, 3.75, 3], ['h_swords', 19, 6.75, 2], ['shelf_ware', 15.75, 1.25], ['w_scroll', 18.75, 1.25], ['lampstand', 19.75, 1.25], ['h_pinepot', 15.25, 6.75], ['chest_red', 15.25, 4.5, 1], ['vase', 15.25, 4.5],
  // 前院：溪邊石桌、蓮缸、盆松
  ['h_table', 9.5, 19], ['teaset', 9.25, 19], ['h_stool', 8.75, 18.75], ['h_stool', 10.25, 19.25], ['h_stool', 9.75, 18.25], ['h_lotusjar', 15.25, 10.75], ['h_pinepot2', 15.25, 7.75], ['h_basin', 16.5, 12.25],
  ['field', 18.75, 11], ['field', 18.75, 13.5],
  ['rock_b', 1.5, 15.25], ['flower_1', 16.25, 14.75], ['flower_2', 16.25, 10.25], ['flower_0', 7.25, 18.75], ['flower_2', 11.25, 18.75], ['bamboo_tall', 12.75, 19], ['maple_yard', 19.5, 9]
];
SK.toStart = L => L.map(q => ({ item: q[0], at: [q[1], q[2]], r: q[3] || 0 }));

// ---- 水聲旁的小動靜：瀑布的水霧、花瓣、螢火 -----------------------------------------------------------------------------------------------------------
let t1 = 0, t2 = 0, t3 = 0; const between = (a, b) => a <= b ? S.tod >= a && S.tod < b : S.tod >= a || S.tod < b;
SK.life = function (dt, W, fall, area) {      // fall：[x, z] 瀑布腳；area：[x0, z0, x1, z1] 螢火出沒的地方
  if (!IN.view || parts.length > 1200) return; const low = LOW(), O = IN.O, last = g => { const p = parts[parts.length - 1]; if (p) p.g = g; };
  if (fall && (t1 -= dt) < 0) { t1 = low ? .30 : .085; const x = fall[0] - rnd() * .7, z = fall[1] + (rnd() - .5) * 1.1; spawnPart(O[0] + x, O[1] + .02 + rnd() * .2, O[2] + z, -.12 - rnd() * .25, .30 + rnd() * .4, (rnd() - .5) * .4, [.88, .94, .96], .045 + rnd() * .05, .16, 1.0 + rnd() * .8, 3); last(.25); }
  if ((t2 -= dt) < 0) { t2 = low ? 1.0 : .42; const L = IN.objs.filter(o => o.k === 'c_plum' && !o.held), t = L[rnd() * L.length | 0]; if (t) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 1.7; spawnPart(O[0] + t.x + sin(a) * r, O[1] + t.y + 2.4 + rnd() * 1.4, O[2] + t.z + cos(a) * r, .1, -.1, .05, rnd() < .5 ? [.98, .86, .86] : [.95, .74, .78], .030, .8, 7 + rnd() * 4, 1); } }
  if (!between(5, 19) && (t3 -= dt) < 0) { t3 = low ? 1.0 : .28; const x = lerp(area[0], area[2], rnd()), z = lerp(area[1], area[3], rnd()), a = rnd() * TAU; spawnPart(O[0] + x, O[1] + .3 + rnd() * 1.1, O[2] + z, sin(a) * .16, .05 + rnd() * .10, cos(a) * .16, [.62, .95, .34], .020, 1, 2.2 + rnd() * 2, 5); last(0); }
};
IN._on.push({ tick(dt) { if (IN.room && IN.room.id === ID) { const W = IN.room.size[0]; SK.life(dt, W, [W - .4, cz(W)], [1, 14, W - 1, W - 1]); } } });
XX.on('interiorEnter', id => { if (!SK.rooms[id]) return; if (!IN.objs.some(o => o.k === 'c_coop')) return; });
if (/[#&]huang\b/.test(location.hash)) XX.on('state', s => { if (s === 'play' && !IN.active) setTimeout(() => { if (H.state().tier === 'cabin') H.promote('huang'); IN.enter(H.roomId(), { at: { x: 10.5, z: 9, yaw: PI } }); }, 1500); });
XX.onReady(() => { const I = (id, name, k, cat, sz, el, cost, o) => H.item(id, Object.assign({ name, k, cat, sz, el, cost: typeof cost === 'number' ? { 木材: cost } : cost, style: 'tile' }, o));
  I('lamp_sect', '宗門石燈', 'h_lamp', 'out', 'lamp', '火', { 靈石: 6, 舊鐵料: 1 }, { text: '後山小路上那種石燈，天一暗就自己亮' }); I('h_censer', '銅香爐', 'h_censer', 'furn', 's', '火', { 靈石: 8, 舊鐵料: 2 }, { text: '一線青煙，終日不散' }); I('h_table', '棋紋石桌', 'h_table', 'out', 'm', '土', { 靈石: 10 }); I('h_stool', '石鼓凳', 'h_stool', 'out', 's', '土', { 靈石: 4 }); I('h_lotusjar', '蓮缸', 'h_lotusjar', 'out', 'm', '水', { 靈石: 12 }); I('h_basin', '引泉石盆', 'h_basin', 'out', 'm', '水', { 靈石: 10, 青竹: 2 });
  I('h_pinepot', '盆松', 'h_pinepot', 'furn', 's', '木', 8); I('h_pinepot2', '紫砂盆松', 'h_pinepot', 'furn', 's', '木', 8, { opt: { v: 1 } }); I('h_swords', '劍架', 'h_swords', 'furn', 'm', '金', { 木材: 10, 舊鐵料: 4 }); I('h_qin', '琴案', 'h_qin', 'furn', 'm', '木', 20); I('h_desk', '書案', 'h_desk', 'furn', 'm', '木', 14); I('h_drugs', '百子藥櫃', 'h_drugs', 'furn', 'm', '木', 24); I('h_furnace', '三足丹爐', 'h_furnace', 'furn', 'l', '火', { 靈石: 40, 舊鐵料: 12 }, { text: '爐火養了多年，暖著一屋子藥香' });
  I('bamboo_tall', '修竹', 'bamboo', 'out', 'm', '木', { 青竹: 10 }, { opt: { s: 1.15 } }); I('pine_yard', '院松', 'pine', 'out', 'l', '木', { 木材: 24 }, { opt: { s: .85 } }); I('maple_yard', '紅楓', 'h_maple', 'out', 'l', '火', { 木材: 24 });
  H.room('huang', ID, SK.toStart(SK.start1), PATH);
}, 'sect:huang');
IN.treeKind('h_maple', 'maple', { s: .40 });
})();
