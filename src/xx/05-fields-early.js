// 05-fields-early.js — 田地與藥園的版面（說明見 docs/modules/fields.md）：煙雨鎮東畈靈米田、雲夢靈藥園、青州平疇、雲階梯田、北岸稻田。
//   · 只有資料與純函數：地形怎麼挖、哪裡是水田哪裡是田埂、腳踩多高、靈草與蟲獸可以出現的點。模型在 99-s-field-*.js。
//   · 上界的地形在 05-world-early.js 的 XX_heightFn 經過 F.shape；青州的經過 XX.qmLate（不動用場景的亂數）。
//   · 地面是 2 m 的方格，田埂比方格細：方格一律壓到田面以下，看得見的泥、埂、水都是另外的模型，腳下的高度由 F.ground 給。
//   對外（座標都是世界公尺）：
//     F.areas { town, sect, qzP, qzT, qzN }：{ id, name, world:'up'|'qz', poly:[[x,z]…], bbox, c:[x,z], pest }
//     F.areaAt(x, z, margin) → area | null　　F.inside(x, z) → 真假　　F.kindAt(x, z) → 'paddy'|'bund'|'path'|'bed'|'riser'|null
//     F.ground(x, z) → 腳下高度 | null　　F.slots(id) → 靈草的點 [[x,z]…]　　F.spawnPts(id) → 蟲獸的點 [[x,z]…]
//     F.free(id, 'herb'|'pest', { rnd, avoid:[{x,z}…], gap, from:{x,z}, min, max }) → { x, y, z } | null
(() => {
'use strict';
const XX = window.XX; if (!XX) return;
const hyp = Math.hypot, sin = Math.sin, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const h2 = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + 4177; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const OX = 1200, OZ = 300, OY = -175, MUD = .34, WAT = .18, RS = .5;         // 青州：世界 x = 1200 − u，z = 300 + v，y = h − 175
const F = XX.fields = { MUD, WAT, OX, OY, OZ, areas: {}, sites: {}, h2 };
const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return hyp(x - a[0] - dx * t, z - a[1] - dz * t); };
const polyD = (P, x, z) => { let d = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const e = segD(x, z, P[j], P[i]); if (e < d) d = e; } return inPoly(P, x, z) ? -d : d; };      // 裡面為負

// ================= 平地的水田：格線 → 田塊與田埂 =================
// rows/L/R 是田埂的中線；cols 幾欄；lev(第幾列) 埂頂高；main 哪一條直線是大路
function lattice(o, seed) {
  const m = o.rows.length - 1, n = o.cols, N = [];
  for (let j = 0; j <= m; j++) { N[j] = []; for (let i = 0; i <= n; i++) { const t = i / n, e = i === 0 || i === n || i === o.main ? 0 : 1, f = j === 0 || j === m ? 0 : 1; N[j][i] = [lerp(o.L[j], o.R[j], t) + e * (h2(seed + i, j) - .5) * 2.0, o.rows[j] + f * (h2(seed + i + 40, j) - .5) * 1.7]; } }
  const curve = (a, b, k, main) => { const l = hyp(b[0] - a[0], b[1] - a[1]), s = Math.max(2, Math.round(l / 1.5)), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, q = main ? 0 : (h2(k, seed) - .5) * 1.5, r = main ? .1 : .28, P = []; for (let i = 0; i <= s; i++) { const t = i / s, w = q * sin(t * PI) + r * sin(t * 6.283 + k) * sin(t * PI); P.push([a[0] + (b[0] - a[0]) * t + nx * w, a[1] + (b[1] - a[1]) * t + nz * w]); } return P; };
  const E = [], H = [], V = [];
  for (let j = 0; j <= m; j++) { H[j] = []; for (let i = 0; i < n; i++) { if (o.open && j === 0) { H[j][i] = null; continue; } const rim = j === 0 || j === m, a = j > 0 ? o.lev(j - 1) : null, b = j < m ? o.lev(j) : null; H[j][i] = { p: curve(N[j][i], N[j][i + 1], 11 + j * 17 + i, rim), w: rim ? 2.4 : a !== b ? .95 : .62 + .14 * h2(i, j + seed), top: Math.max(a === null ? -1e9 : a, b === null ? -1e9 : b), rim, path: rim }; E.push(H[j][i]); } }
  for (let j = 0; j < m; j++) { V[j] = []; for (let i = 0; i <= n; i++) { const rim = i === 0 || i === n, mn = i === o.main; V[j][i] = { p: curve(N[j][i], N[j + 1][i], 311 + j * 13 + i, rim || mn), w: rim ? 2.4 : mn ? 2.1 : .60 + .16 * h2(i + 9, j + seed), top: o.lev(j), rim, path: rim || mn }; E.push(V[j][i]); } }
  const C = []; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const top = H[j][i] || (o.above ? { p: curve(N[j][i], N[j][i + 1], 0, true) } : null), P = top.p.concat(V[j][i + 1].p.slice(1), H[j + 1][i].p.slice().reverse().slice(1), V[j][i].p.slice().reverse().slice(1, -1)), r = h2(seed * 7 + i, j * 5 + 3); C.push({ p: P, top: o.lev(j), k: r < .10 ? 'open' : 'rice', tone: h2(i + seed, j + 77), id: j * n + i }); }
  const rim = []; for (let i = 0; i <= n; i++) rim.push(N[0][i]); for (let j = 1; j <= m; j++) rim.push(N[j][n]); for (let i = n - 1; i >= 0; i--) rim.push(N[m][i]); for (let j = m - 1; j > 0; j--) rim.push(N[j][0]);
  return { E, C, rim, o };
}
const TOWN = [
  lattice({ rows: [-350.4, -340.4, -330, -319.4, -309.2], L: [41.4, 40.6, 39.8, 39.2, 38.6], R: [66.4, 73, 77.4, 77.4, 73], cols: 3, lev: j => j < 2 ? 1.45 : 1.75 }, 3),
  lattice({ rows: [-309.2, -296.6, -284, -271.5], L: [38.6, 40.4, 41.4, 44.2], R: [55.7, 55.7, 55.7, 55.7], cols: 2, lev: () => 2.05, open: 1, above: 1 }, 9)];
for (const e of TOWN[0].E) if (e.rim && Math.abs(e.p[0][1] + 309.2) < .3 && Math.abs(e.p[e.p.length - 1][1] + 309.2) < .3) e.top = 2.05;      // 兩片田之間的橫路齊高的一邊
const QZP = [lattice({ rows: [103.4, 114.6, 125.8, 137, 148, 158.6], L: [-14.6, -14.6, -14.6, -14.6, -14.6, -14.6], R: [72.6, 72.6, 72.6, 72.6, 72.6, 72.6], cols: 6, main: 3, lev: () => 3.03 }, 21)];
const QZN = [lattice({ rows: [-47.4, -40.8, -34.4], L: [217, 217, 217], R: [256, 256, 256], cols: 3, lev: () => 3.03 }, 33)];
const outline = (B, w) => { const P = B.rim, n = P.length, O = []; for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n]; let nx = 0, nz = 0; for (const [p, q] of [[a, b], [b, c]]) { const l = hyp(q[0] - p[0], q[1] - p[1]) || 1; nx += (q[1] - p[1]) / l; nz -= (q[0] - p[0]) / l; } const l = hyp(nx, nz) || 1, k = Math.min(1.6, 2 / l); O.push([b[0] + nx / l * w * k, b[1] + nz / l * w * k]); } return O; };

// ================= 藥園：地整平，只有藥畦高起來 =================
// 藥畦：中心、長、寬、方向（0 = 南北長）、種什麼
const G = F.garden = { gate: [15.5, 78], gap: [36.2, 93.2], well: [35.2, 88.6], racks: [[31.6, 81.6], [34.6, 81.6]], pav: [43.4, 104.6], hut: [20.2, 0], y0: 155.0, y1: 154.5,
  poly: [[14, 78], [39, 78], [39, 90], [49, 91], [49, 111], [37, 111], [33.4, 95], [25, 93.4], [14, 93.4]],
  beds: [[18.9, 81.9, 0, 'hosta'], [21.4, 81.9, 0, 'balsam'], [23.9, 81.9, 0, 'nandina'], [26.4, 81.9, 0, 'iris'], [17.4, 89.6, 0, 'taro'], [19.9, 89.6, 0, 'nettle'], [22.4, 89.6, 0, 'bell'], [24.9, 89.6, 0, 'fernB'], [27.4, 89.6, 0, 'azalea'], [29.9, 90.2, 0, 'leopard'],
    [38.2, 96.2, 1, 'juncus'], [38.4, 99.0, 1, 'hosta'], [39.4, 107.6, 1, 'aster'], [45.4, 94.2, 1, 'balsam'], [45.6, 97.0, 1, 'nettle']].map(q => ({ x: q[0], z: q[1], L: 4.4, W: 1.5, r: q[2], sp: q[3] })),
  paths: [[[15.5, 77], [15.5, 85.7], [36.4, 85.7], [36.4, 91], [41.9, 93.4], [41.9, 109.6]], [[41.9, 101.8], [46.8, 101.8]]] };
const gardenY = (x, z) => lerp(G.y0, G.y1, ss(90.5, 95.5, z + (x < 33 ? -9 : 0)));

// ================= 梯田：第 k 道田坎在 s = S(k, u)（s = −v，往山上為正），階高 1.5 =================
const T = F.terr = { u0: -36, u1: 124, s0: 106.6, s1: 173.9, K: 10, H: 1.5, y0: 3.05, stairs: [8, 52, 96], sw: 1.15, cells: [] };
let TOP = null;                                                                        // 最上一道田坎順著原來的等高線（shape 時量好、抹平）
const topS = u => { if (!TOP) return 158; const x = clamp((u - T.u0) / 2, 0, TOP.length - 1.001), i = x | 0; return lerp(TOP[i], TOP[i + 1], x - i); };
const S = T.S = (k, u) => { if (k < 1) return 109.6; const w = 3.0 * sin(u * .041 + .7) + 1.5 * sin(u * .097 + 2.1), a = 117.4 + .72 * w, t = (k - 1) / (T.K - 1); return k > T.K ? topS(u) + 5 : a + (topS(u) - a) * Math.pow(t, .94) + w * .6 * sin(t * PI) + (.75 * sin(u * .23 + k * 1.7) + .28 * sin(u * .61 + k * 3.1)) * Math.min(1, .5 + k * .5); };
const lvK = T.lv = k => T.y0 + T.H * k;
for (let k = 0; k <= T.K; k++) { const L = []; let u = T.u0 + 9.5, i = 0; while (u < T.u1 - 9.5) { let v = u + 12 + 9 * h2(k * 31 + i, 5); if (v > T.u1 - 18) v = T.u1 - 9.5; const r = h2(k * 17 + i, 91), dry = r < (k > 6 ? .34 : k ? .13 : 0); L.push({ k, a: u, b: v, t: dry ? 'dry' : r > .90 ? 'open' : 'rice', tone: h2(k + 5, i + 21) }); u = v; i++; } T.cells[k] = L; }
const cellK = T.cellAt = (k, u) => { const L = T.cells[k]; if (L) for (const c of L) if (u >= c.a && u < c.b) return c; return null; };
let NAT = null;                                                                        // 青州原來的山坡（挖之前存下來的一份）
const nat = T.nat = (u, s) => { if (!NAT) return 3; const x = clamp((u - NAT.u0) / 2, 0, NAT.nu - 1.001), z = clamp((-s - NAT.v0) / 2, 0, NAT.nv - 1.001), i = x | 0, j = z | 0, f = x - i, g = z - j, k = j * NAT.nu + i, H = NAT.H; return lerp(lerp(H[k], H[k + 1], f), lerp(H[k + NAT.nu], H[k + NAT.nu + 1], f), g); };
const edgeA = T.edge = (u, s) => ss(3.2, 9, Math.min(u - T.u0, T.u1 - u)) * ss(T.s0, T.s0 + 1.2, s) * (1 - ss(S(T.K, u) + 4.4, Math.min(T.s1 - 1, S(T.K, u) + 9.5), s));
const R = { y: 0, k: null, a: 0, lv: 0 };
// 梯田的面：高度與種類（寫進 R）
T.at = (u, s) => {
  const a = edgeA(u, s); R.a = a; if (u <= T.u0 || u >= T.u1 || s <= T.s0 - .01 || s >= T.s1) { R.k = null; R.y = nat(u, s); return R; }
  let k = 0; while (k < T.K && s > S(k + 1, u) - .5) k++;
  const lo = lvK(k - 1), hi = lvK(k), d = s - S(k, u), c = cellK(k, u); let y, q;
  if (k === 0) { const e = Math.abs(d); y = e < 1.1 ? hi : e < 1.35 ? lerp(hi, hi - MUD, (e - 1.1) / .25) : d < 0 ? hi : hi - MUD; q = d < 1.35 ? 'path' : 'paddy'; }
  else if (d < .4) { y = lerp(lo - MUD, hi, clamp((d + .42) / .82, 0, 1)); q = 'riser'; }
  else if (d < 1.05) { y = hi; q = 'bund'; } else { y = hi - MUD * clamp((d - 1.05) / .25, 0, 1); q = 'paddy'; }
  if (q === 'paddy') { if (!c || a < .97) { y = hi - .02; q = 'dry'; } else { const e = Math.min(u - c.a, c.b - u); if (e < .32) { y = hi; q = 'bund'; } else if (c.t === 'dry') { y = Math.max(y, hi - .10); q = 'dry'; } } }
  for (const w of T.stairs) { const e = Math.abs(u - w); if (e > T.sw) continue; q = 'path'; const nx = S(k + 1, u) - s; y = k > 0 && d < .4 ? lerp(lo, hi, clamp((d + 1.7) / 2.1, 0, 1)) : k < T.K && nx < 1.7 ? hi + T.H * (1.7 - nx) / 2.1 : hi; }
  if (a < 1) { y = lerp(nat(u, s) + .03, y, a); if (a < .9) q = 'riser'; }
  R.y = y; R.k = q; R.lv = k; return R;
};

// ================= 區 =================
const wP = P => P.map(p => [OX - p[0], OZ + p[1]]);
const area = (id, name, world, poly, pest) => { let b = [1e9, -1e9, 1e9, -1e9], x = 0, z = 0; for (const p of poly) { b = [Math.min(b[0], p[0]), Math.max(b[1], p[0]), Math.min(b[2], p[1]), Math.max(b[3], p[1])]; x += p[0]; z += p[1]; } return F.areas[id] = { id, name, world, poly, bbox: b, c: [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2], pest: !!pest }; };
const oA = outline(TOWN[0], 1.2), oB = outline(TOWN[1], 1.2);
area('town', '東畈靈米田', 'up', [[40.3, -351.6], [67.2, -351.6], [74.2, -340.8], [78.6, -330], [78.6, -319], [74, -308], [56.9, -308], [56.9, -270.3], [43.2, -270.3], [40.2, -284], [39.2, -296.6], [37.4, -309], [38, -319.4], [38.6, -330]], false);
area('sect', '雲夢靈藥園', 'up', G.poly, true);
area('qzP', '青州平疇', 'qz', wP(outline(QZP[0], 1.2)), true);
area('qzT', '雲階梯田', 'qz', wP([[T.u0, -T.s0], [T.u1, -T.s0], [T.u1, -T.s1], [T.u0, -T.s1]]), true);
area('qzN', '北岸稻田', 'qz', wP(outline(QZN[0], 1.2)), false);
const AL = Object.values(F.areas);
F.areaAt = (x, z, m) => { m = m || 0; for (const a of AL) { const b = a.bbox; if (x < b[0] - m || x > b[1] + m || z < b[2] - m || z > b[3] + m) continue; if (inPoly(a.poly, x, z) || m > 0 && polyD(a.poly, x, z) < m) return a; } return null; };
F.inside = (x, z) => !!F.areaAt(x, z, 0); F.edgeDist = (id, x, z) => polyD(F.areas[id].poly, x, z);
F.sites = { town: { B: TOWN, qz: 0 }, qzP: { B: QZP, qz: 1 }, qzN: { B: QZN, qz: 1 } };

// ================= 腳下的細格（半公尺一格，用到才算） =================
const KN = [null, 'paddy', 'bund', 'path', 'bed', 'riser', 'dry'], KI = { paddy: 1, bund: 2, path: 3, bed: 4, riser: 5, dry: 6 }, RA = {};
function raster(id) {
  if (RA[id]) return RA[id]; const A = F.areas[id], b = A.bbox, qz = A.world === 'qz', x0 = Math.floor(b[0]) - 1, z0 = Math.floor(b[2]) - 1, nx = Math.ceil((b[1] - x0 + 1) / RS) + 1, nz = Math.ceil((b[3] - z0 + 1) / RS) + 1, Y = new Float32Array(nx * nz).fill(NaN), K = new Uint8Array(nx * nz);
  const q = { x0, z0, nx, nz, Y, K, c: null }, at = (i, j) => [x0 + i * RS, z0 + j * RS];
  if (id === 'qzT') for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const p = at(i, j), r = T.at(OX - p[0], OZ - p[1]); if (r.k) { Y[j * nx + i] = r.y + OY; K[j * nx + i] = KI[r.k]; } }
  else if (id === 'sect') { for (const e of G.beds) { const hx = (e.r ? e.L : e.W) / 2, hz = (e.r ? e.W : e.L) / 2; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const p = at(i, j); if (Math.abs(p[0] - e.x) < hx + .1 && Math.abs(p[1] - e.z) < hz + .1) { Y[j * nx + i] = gardenY(p[0], p[1]) + .24; K[j * nx + i] = 4; } } }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const o = j * nx + i, p = at(i, j); if (!K[o]) for (const P of G.paths) for (let s = 1; s < P.length; s++) if (segD(p[0], p[1], P[s - 1], P[s]) < .85) K[o] = 3; } }
  else {
    const loc = p => qz ? [OX - p[0], p[1] - OZ] : p, dy = qz ? OY : 0, D = new Float32Array(nx * nz).fill(9);
    for (const B of F.sites[id].B) for (const c of B.C) { let bb = [1e9, -1e9, 1e9, -1e9]; for (const p of c.p) { const w = qz ? [OX - p[0], OZ + p[1]] : p; bb = [Math.min(bb[0], w[0]), Math.max(bb[1], w[0]), Math.min(bb[2], w[1]), Math.max(bb[3], w[1])]; }
      for (let j = Math.max(0, Math.floor((bb[2] - z0) / RS)); j <= Math.min(nz - 1, Math.ceil((bb[3] - z0) / RS)); j++) for (let i = Math.max(0, Math.floor((bb[0] - x0) / RS)); i <= Math.min(nx - 1, Math.ceil((bb[1] - x0) / RS)); i++) { const p = loc(at(i, j)); if (inPoly(c.p, p[0], p[1])) { Y[j * nx + i] = c.top - MUD + dy; K[j * nx + i] = 1; } } }
    for (const B of F.sites[id].B) for (const e of B.E) if (e) for (let s = 1; s < e.p.length; s++) { const A0 = e.p[s - 1], B0 = e.p[s], w0 = qz ? [OX - A0[0], OZ + A0[1]] : A0, w1 = qz ? [OX - B0[0], OZ + B0[1]] : B0, m = e.w / 2 + .6;
      for (let j = Math.max(0, Math.floor((Math.min(w0[1], w1[1]) - m - z0) / RS)); j <= Math.min(nz - 1, Math.ceil((Math.max(w0[1], w1[1]) + m - z0) / RS)); j++) for (let i = Math.max(0, Math.floor((Math.min(w0[0], w1[0]) - m - x0) / RS)); i <= Math.min(nx - 1, Math.ceil((Math.max(w0[0], w1[0]) + m - x0) / RS)); i++) {
        const o = j * nx + i, p = at(i, j), d = segD(p[0], p[1], w0, w1) - e.w / 2; if (d > .28) continue; const y = e.top + dy - MUD * clamp(d / .26, 0, 1); if (Y[o] !== Y[o]) { if (d < .02) { Y[o] = y; K[o] = e.path ? 3 : 2; } } else if (y > Y[o] || d < D[o] && d < .1) { Y[o] = Math.max(Y[o], y); if (d < .1) K[o] = e.path || K[o] === 3 ? 3 : 2; } if (d < D[o]) D[o] = d; } }
  }
  return RA[id] = q;
}
const cellOf = (q, x, z) => { const i = Math.round((x - q.x0) / RS), j = Math.round((z - q.z0) / RS); return i < 0 || j < 0 || i >= q.nx || j >= q.nz ? -1 : j * q.nx + i; };
F.kindAt = (x, z) => { const a = F.areaAt(x, z, .4); if (!a) return null; const q = raster(a.id), o = cellOf(q, x, z); return o < 0 ? null : KN[q.K[o]]; };
// 腳下高度：四點內插，缺的點不算；沒有自己的地面就回 null（用原來的地形）
F.ground = (x, z) => { const a = F.areaAt(x, z, .6); if (!a) return null; const q = raster(a.id), u = (x - q.x0) / RS, v = (z - q.z0) / RS, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= q.nx - 1 || j >= q.nz - 1) return null; const f = u - i, g = v - j, Y = q.Y; let s = 0, w = 0; for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) { const y = Y[(j + b) * q.nx + i + c]; if (y !== y) continue; const k = (c ? f : 1 - f) * (b ? g : 1 - g); s += y * k; w += k; } return w < .35 ? null : s / w; };

// ================= 地形 =================
// 平地水田的方格：埂中線以內 → 田面以下；路邊齊平；往外四公尺接回原來的地
function flatten(B, x, z, h, qz) {
  let d = 1e9, b = null; for (const q of B) { const e = polyD(q.rim, x, z); if (e < d) { d = e; b = q; } } if (d > 5.4) return h; const O = b.o, lev = z0 => { const R0 = O.rows; let j = 0; while (j < R0.length - 2 && z0 > R0[j + 1]) j++; return O.lev(j); };
  const top = lev(z); if (d > .2) return lerp(top - .045, h, ss(1.3, 5.2, d)); return Math.min(lev(z - 3), lev(z + 3), B.length > 1 ? 1e9 : 1e9) - .8;
}
const bbT = F.areas.town.bbox, bbS = F.areas.sect.bbox;
F.shape = (x, z, h) => {
  if (x > bbT[0] - 6 && x < bbT[1] + 6 && z > bbT[2] - 6 && z < bbT[3] + 6) return flatten(TOWN, x, z, h);
  if (x > bbS[0] - 6 && x < bbS[1] + 6 && z > bbS[2] - 6 && z < bbS[3] + 6) { const d = polyD(G.poly, x, z); if (d < 4.5) return lerp(gardenY(x, z), h, ss(.6, 4.5, d)); }
  return h;
};
// 青州三處：各登記一個 qmLate，照原有的規矩改高度表、移樹、清佔用
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], GO = { g: 0, w: 0, r: 0, gr: 0, b: 0 }, VERGE = [.42, .47, .25], SOIL = [.44, .38, .26];
for (const [id, u0, u1, v0, v1] of [['qzP', -20, 80, 97, 165], ['qzN', 211, 262, -54, -29], ['qzT', T.u0, T.u1, -T.s1, -T.s0]]) {
  const terr = id === 'qzT', B = terr ? null : F.sites[id].B, dist = (u, v) => terr ? -Math.min(u - u0, u1 - u, v - v0, v1 - v) : polyD(B[0].rim, u, v);
  const late = { id: 'field_' + id, x0: u0, x1: u1, z0: v0, z1: v1,
    shape(Q) {
      const { Hq, GN, LH, QTREES, QROCKS, OCC, occKey, hq } = Q, i0 = Math.ceil((u0 + LH) / 2), i1 = Math.floor((u1 + LH) / 2), j0 = Math.ceil((v0 + LH) / 2), j1 = Math.floor((v1 + LH) / 2);
      for (const L of XX.qmLate) if (L !== late && L.x0 < u1 && L.x1 > u0 && L.z0 < v1 && L.z1 > v0) XX.logErr('fields:' + id, new Error('overlaps ' + L.id));
      const hit = t => t.x > u0 && t.x < u1 && t.z > v0 && t.z < v1 && dist(t.x, t.z) < (terr ? 0 : 3); for (const a of [QTREES, QROCKS]) for (let i = a.length - 1; i >= 0; i--) if (hit(a[i])) a.splice(i, 1);
      if (Q.drop) Q.drop((u, v) => u > u0 && u < u1 && v > v0 && v < v1 && dist(u, v) < 1.5);
      if (terr) { const a0 = i0 - 3, b0 = j0 - 3, nu = i1 - i0 + 7, nv = j1 - j0 + 7, H = new Float32Array(nu * nv); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) H[j * nu + i] = Hq[(b0 + j) * GN + a0 + i]; NAT = { u0: -LH + a0 * 2, v0: -LH + b0 * 2, nu, nv, H }; const n = (u1 - u0) / 2 + 1, W = []; for (let i = 0; i < n; i++) { let s = 140; while (s < 168 && nat(u0 + i * 2, s) < 17.2) s += .25; W.push(s); } TOP = W.map((_, i) => { let q = 0, w = 0; for (let d = -7; d <= 7; d++) { const k = 8 - Math.abs(d); q += W[clamp(i + d, 0, n - 1)] * k; w += k; } return q / w; }); }
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const u = -LH + i * 2, v = -LH + j * 2, k = j * GN + i;
        if (!terr) { Hq[k] = flatten(B, u, v, Hq[k], 1); if (dist(u, v) < 1.4) OCC.delete(occKey(u, v)); continue; }
        OCC.delete(occKey(u, v)); if (Math.min(u - u0, u1 - u, v - v0, v1 - v) < 3) continue; let m = 1e9; for (let b = -2; b <= 2; b += .5) for (let a = -2; a <= 2; a += .5) { const r = T.at(u + a, -v - b); if (r.y < m) m = r.y; } const o = T.at(u, -v), w = ss(0, .35, o.a); if (o.a > 0) Hq[k] = lerp(o.y - .03, m - .11, w) - .03; /* 外緣漸漸接回原來的山坡：一律壓低的話，模型蓋不到的地方會空一截 */ }
    },
    col(u, v, h, ny, c) { const d = dist(u, v); return d > 3 ? c : mix3(mix3(VERGE, SOIL, .35 * h2(u | 0, v | 0)), c, ss(-.5, 3, d)); },
    grid(u, v, sl, g, w, r, gr, b) { const d = dist(u, v), k = 1 - ss(-.5, terr ? 0 : 3, d), q = d < (terr ? -3 : .4) ? 0 : 1; GO.g = g * q; GO.w = lerp(w, .55, k); GO.r = lerp(r, VERGE[0], k); GO.gr = lerp(gr, VERGE[1], k); GO.b = lerp(b, VERGE[2], k); return GO; } };
  (XX.qmLate = XX.qmLate || []).push(late);
}

// ================= 靈草與蟲獸的點 =================
const PTS = {};
const qzw = (qz, p) => qz ? [OX - p[0], OZ + p[1]] : [p[0], p[1]];
function points(id) {
  if (PTS[id]) return PTS[id]; const A = F.areas[id], S1 = [], P1 = [], far = (L, p, d) => { for (const q of L) if (hyp(q[0] - p[0], q[1] - p[1]) < d) return false; return true; }, herb = (p, d) => { if (far(S1, p, d || 3.2)) S1.push(p); }, pest = (p, d) => { if (far(P1, p, d || 4.5)) P1.push(p); };
  if (id === 'sect') { let n = 0; for (const P of G.paths) for (let s = 1; s < P.length; s++) { const a = P[s - 1], b = P[s], l = hyp(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; for (let t = 1; t < l; t += 1.6) for (const e of [-1, 1]) { const p = [a[0] + (b[0] - a[0]) * t / l + nx * e * 1.25, a[1] + (b[1] - a[1]) * t / l + nz * e * 1.25]; if (polyD(G.poly, p[0], p[1]) > -1 || F.kindAt(p[0], p[1]) === 'bed') continue; herb(p, 1.9); if (e > 0) pest([a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l], 3); } }
    for (const e of G.beds) for (const [a, b] of [[1.25, 0], [-1.25, 0], [1.25, 1.6], [-1.25, -1.6]]) { const p = e.r ? [e.x + b, e.z + a] : [e.x + a, e.z + b]; if (polyD(G.poly, p[0], p[1]) < -1 && !G.beds.some(q => q !== e && Math.abs(p[0] - q.x) < (q.r ? q.L : q.W) / 2 + .3 && Math.abs(p[1] - q.z) < (q.r ? q.W : q.L) / 2 + .3)) { herb(p, 1.9); if (n++ % 2) pest(p, 3); } } }
  else if (id === 'qzT') {
    for (let k = 0; k <= T.K; k++) for (let u = T.u0 + 7; u < T.u1 - 7; u += 3.7) { const q = u + (h2(k, u * 3) - .5) * 2, bund = T.stairs.some(w => Math.abs(q - w) < 1.8); if (bund) continue; const s = k ? S(k, q) + .8 : S(0, q) + (h2(k + 3, u) < .5 ? 1.0 : -.9); if (s < T.s1 - 5 && h2(k * 7, u * 5) < .8) herb([OX - q, OZ - s], 3.2); }
    for (let k = 0; k <= T.K; k++) for (const c of T.cells[k]) { const q = (c.a + c.b) / 2; if (T.stairs.some(w => Math.abs(q - w) < 1.4)) continue; pest([OX - q, OZ - S(k, q) - (k ? .75 : 0)], 4.5); } for (const w of T.stairs) for (let k = 1; k <= T.K; k += 2) pest([OX - w, OZ - S(k, w) - 2], 4.5);
  } else { const qz = F.sites[id].qz; for (const B of F.sites[id].B) for (const [i, e] of B.E.entries()) { if (!e) continue; const L = e.p.length; for (let s = 1; s < L - 1; s++) { const a = e.p[s - 1], b = e.p[s + 1], l = hyp(b[0] - a[0], b[1] - a[1]) || 1, w = (h2(i, s) < .5 ? -1 : 1) * (e.w / 2 - .14), p = qzw(qz, [e.p[s][0] - (b[1] - a[1]) / l * w, e.p[s][1] + (b[0] - a[0]) / l * w]); herb(p, 2.6); if (e.path || s === (L >> 1)) pest(qzw(qz, e.p[s])); } } }
  return PTS[id] = { S: S1, P: P1 };
}
F.slots = id => F.areas[id] ? points(id).S : []; F.spawnPts = id => F.areas[id] ? points(id).P : [];
F.free = (id, kind, o) => {
  o = o || {}; const L = kind === 'pest' ? F.spawnPts(id) : F.slots(id), rnd = o.rnd || Math.random, gap = o.gap == null ? kind === 'pest' ? 4 : 6 : o.gap; if (!L.length) return null;
  for (let t = 0, i = rnd() * L.length | 0; t < L.length; t++, i = (i + 7) % L.length) { const p = L[i]; if (o.from) { const d = hyp(p[0] - o.from.x, p[1] - o.from.z); if (d < (o.min || 0) || d > (o.max || 1e9)) continue; } if (o.avoid && o.avoid.some(q => hyp(q.x - p[0], q.z - p[1]) < gap)) continue; const y = F.ground(p[0], p[1]); return { x: p[0], z: p[1], y: y == null ? XX.groundY ? XX.groundY(p[0], p[1]) : 0 : y }; }
  return null;
};
Object.assign(F, { raster, inPoly, polyD, segD, gardenY, clampA: clamp });
})();
