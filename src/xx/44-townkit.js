// 44-townkit.js — the mesh kit and renderer of 煙雨鎮 and the mountain route (45-town.js, 47-route-build.js).
// Same function names as XX.arch.kit, own vertex / index buffers, own shader on the shared material library (06-matlib.js).
// docs/modules/town.md §2.9
//
// · Every box knows its own size, so the shader rounds, chips and dirties real edges; boards, stones and tiles each get a seed.
// · K.fine(fn) / K.coarse(fn): near detail and its far stand-in, binned on a 24 m grid. Quality low never draws the near one.
// · Hero collision (XX.solid) gets the shell, the props and the coarse stand-ins, never the fine relief: walking is unchanged.
// · Colliders, ground prims, lights and contact blobs go to the arch kit, in world space.
const XX = window.XX;
if (!XX || !XX.arch || !XX.arch.kit) return;
const A = XX.arch, AK = A.kit;
const PI = Math.PI, TAU = PI * 2, hyp = Math.hypot;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const TK = XX.townKit = { ready: false, chunks: [], cfg: { enabled: true, near: 54, nearMed: 40, shadowNear: true }, stats: { tris: 0, verts: 0, solid: 0, drawn: 0, drawnTris: 0, buildMs: 0 } };

// ====================================================================================================
// 1. buffers + state
// ====================================================================================================
const FS_ = 9, VSZ = 36, BIN = 24;       // floats per vertex: pos3 uv2 | nor4b col4b mat4b ext2h
let cap = 300000, F = new Float32Array(cap * FS_), B8 = new Uint8Array(F.buffer), I8 = new Int8Array(F.buffer), U16 = new Uint16Array(F.buffer), nv = 0;
let icap = 1200000, IX = new Uint32Array(icap), ni = 0, scap = 500000, SI = new Uint32Array(scap), ns = 0;
let T = { m: [1, 0, 0, 0, 1, 0, 0, 0, 1], x: 0, y: 0, z: 0, k: 1, yaw: 0 }; const T0 = T, tS = [];
let cR = 1, cG = 1, cB = 1, cE = 0, cM = 0, cP1 = 0, cP2 = 0, cAO = 1, cS = 0, eX = 0, eY = 0, sol = 1;   // sol: 1 drawn + solid, 0 drawn only, 2 solid only
let x0 = 1e9, y0_ = 1e9, z0 = 1e9, x1 = -1e9, y1_ = -1e9, z1 = -1e9;
let rr = XX.rng ? XX.rng(4545) : Math.random; const rnd = () => rr();
const M = Object.assign({}, AK.M, { PLASTER: 14, WILLOW: 15, FLOAT: 16, CLAY: 17, BRICK: 18, ROCK: 19, WEAVE: 20, PAVE: 21, LEAF: 22, CERAMIC: 23, PAPER: 24, IRON: 25, BAMBOO: 26, BARK: 27, SOIL: 28, TAIJI: 29 });
const SOFT = { 8: 1, 13: 1, 15: 1, 22: 1 };
function grow() { cap = Math.ceil(cap * 1.6); const n = new Float32Array(cap * FS_); n.set(F); F = n; B8 = new Uint8Array(F.buffer); I8 = new Int8Array(F.buffer); U16 = new Uint16Array(F.buffer); }
function growI() { icap = Math.ceil(icap * 1.6); const n = new Uint32Array(icap); n.set(IX); IX = n; }
function growS() { scap = Math.ceil(scap * 1.6); const n = new Uint32Array(scap); n.set(SI); SI = n; }
function mul3(a, b) { const r = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; }
function sub(x, y, z, yaw, fn, o) {
  const c = Math.cos(yaw || 0), s = Math.sin(yaw || 0); let r = [c, 0, s, 0, 1, 0, -s, 0, c];
  if (o && o.tx) { const a = Math.cos(o.tx), b = Math.sin(o.tx); r = mul3(r, [1, 0, 0, 0, a, -b, 0, b, a]); }
  if (o && o.tz) { const a = Math.cos(o.tz), b = Math.sin(o.tz); r = mul3(r, [a, -b, 0, b, a, 0, 0, 0, 1]); }
  const sc = (o && o.scale) || 1; if (sc !== 1) for (let i = 0; i < 9; i++) r[i] *= sc;
  const m = T.m, n = { m: mul3(m, r), x: T.x + m[0] * x + m[1] * y + m[2] * z, y: T.y + m[3] * x + m[4] * y + m[5] * z, z: T.z + m[6] * x + m[7] * y + m[8] * z, k: T.k * sc, yaw: T.yaw + (yaw || 0) };
  tS.push(T); T = n; try { fn(); } finally { T = tS.pop(); }
}
const toW = (x, y, z) => { const m = T.m; return [T.x + m[0] * x + m[1] * y + m[2] * z, T.y + m[3] * x + m[4] * y + m[5] * z, T.z + m[6] * x + m[7] * y + m[8] * z]; };
const wy = y => T.y + T.k * y;
function V(x, y, z, nx, ny, nz, u, v, ao) {
  if (nv >= cap) grow();
  const m = T.m, o = nv * FS_, b = nv * VSZ + 20, ik = 127 / T.k, wx = T.x + m[0] * x + m[1] * y + m[2] * z, wyy = T.y + m[3] * x + m[4] * y + m[5] * z, wz = T.z + m[6] * x + m[7] * y + m[8] * z;
  F[o] = wx; F[o + 1] = wyy; F[o + 2] = wz; F[o + 3] = u; F[o + 4] = v;
  I8[b] = (m[0] * nx + m[1] * ny + m[2] * nz) * ik; I8[b + 1] = (m[3] * nx + m[4] * ny + m[5] * nz) * ik; I8[b + 2] = (m[6] * nx + m[7] * ny + m[8] * nz) * ik;
  const a = ao === undefined ? cAO : ao * cAO; I8[b + 3] = (a < 0 ? 0 : a > 1 ? 1 : a) * 127;
  B8[b + 4] = cR; B8[b + 5] = cG; B8[b + 6] = cB; B8[b + 7] = cE; B8[b + 8] = cM; B8[b + 9] = cP1; B8[b + 10] = cP2; B8[b + 11] = cS;
  U16[(b + 12) >> 1] = eX; U16[(b + 14) >> 1] = eY;
  if (wx < x0) x0 = wx; if (wx > x1) x1 = wx; if (wyy < y0_) y0_ = wyy; if (wyy > y1_) y1_ = wyy; if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
  return nv++;
}
function TRI(a, b, c) {
  if (sol !== 2) { if (ni + 3 > icap) growI(); IX[ni++] = a; IX[ni++] = b; IX[ni++] = c; }
  if (sol && !SOFT[cM]) { if (ns + 3 > scap) growS(); SI[ns++] = a; SI[ns++] = b; SI[ns++] = c; }
}
function Q(a, b, c, d) { TRI(a, b, c); TRI(a, c, d); }
function col(c, jit) { const j = jit ? 1 + (rnd() - .5) * 2 * jit : 1; cR = clamp(c[0] * j, 0, 1) * 255; cG = clamp(c[1] * j, 0, 1) * 255; cB = clamp(c[2] * j, 0, 1) * 255; }
function mat(id, p1, p2) { cM = id; cP1 = clamp(p1 || 0, 0, 255); cP2 = clamp(p2 || 0, 0, 255); }
function style(c, m, jit, p1, p2) { col(c, jit); mat(m || 0, p1, p2); cE = 0; }
const save = () => [cR, cG, cB, cE, cM, cP1, cP2, cAO, cS], load = s => { [cR, cG, cB, cE, cM, cP1, cP2, cAO, cS] = s; };
const seed = () => { cS = rnd() * 255; };
const ext = (a, b) => { eX = Math.min(a * T.k * 1000, 65535); eY = Math.min(b * T.k * 1000, 65535); };

// ====================================================================================================
// 2. chunks and level of detail
// ====================================================================================================
let chunk = null, bins = {}, deferOff = 0;
function openC(name, o) { chunk = Object.assign({ name, i0: ni, n: 0, x: 0, y: 0, z: 0, r: 0, far: 700, refl: false }, o); x0 = y0_ = z0 = 1e9; x1 = y1_ = z1 = -1e9; return chunk; }
function endChunk() {
  if (!chunk) return; const c = chunk; chunk = null; c.n = ni - c.i0;
  if (x1 >= x0) { c.x = (x0 + x1) / 2; c.y = (y0_ + y1_) / 2; c.z = (z0 + z1) / 2; c.r = hyp(x1 - x0, y1_ - y0_, z1 - z0) / 2 + .5; if (c.n > 0) TK.chunks.push(c); }
}
function beginChunk(name, o) { endChunk(); o = o || {}; return openC(name, { far: o.far || 700, farLow: o.farLow, refl: !!o.refl, xf: o.xf }); }
function bin(fine, fn, x, z) {
  const w = toW(x || 0, 0, z || 0), c = chunk || { far: 700 }, g = Math.floor(w[0] / BIN) + ',' + Math.floor(w[2] / BIN), b = bins[g] || (bins[g] = { near: [], far: {} }), it = [T, save(), fn];
  if (chunk) { x0 = Math.min(x0, w[0] - 1); x1 = Math.max(x1, w[0] + 1); y0_ = Math.min(y0_, w[1]); y1_ = Math.max(y1_, w[1] + 1); z0 = Math.min(z0, w[2] - 1); z1 = Math.max(z1, w[2] + 1); }   // the owner's bounds decide its range
  if (fine) b.near.push(it); else (b.far[c.name] || (b.far[c.name] = { par: c, l: [] })).l.push(it);
}
// near relief (never solid) and the plain shape that replaces it beyond the near range
function fine(fn, x, z) { if (deferOff) { const s = sol; sol = 0; try { fn(); } finally { sol = s; } } else bin(true, fn, x, z); }
function coarse(fn, x, z) { if (!deferOff) bin(false, fn, x, z); }
function runL(l) { for (const it of l) { T = it[0]; load(it[1]); eX = eY = 0; try { it[2](); } catch (e) { XX.logErr('townkit:lod', e); } } T = T0; cAO = 1; }
function flush() {
  endChunk(); deferOff = 1;
  const own = {};
  for (const g in bins) {
    const b = bins[g]; let near = null;
    if (b.near.length) { const q = g.split(','); near = { name: 'town:near:' + g, near: true, noShadow: true, ready: false, l: b.near, n: 0, i0: 0, x: (+q[0] + .5) * BIN, y: 4, z: (+q[1] + .5) * BIN, r: BIN * .75, far: -1 }; TK.chunks.push(near); }
    for (const k in b.far) (own[k] || (own[k] = [])).push([g, b.far[k], near]);
  }
  for (const k in own) for (const [g, f, near] of own[k]) { openC('town:far:' + g + ':' + k, { far: f.par.far, farLow: f.par.farLow, refl: f.par.refl, par: f.par, farOf: near }); runL(f.l); endChunk(); }   // one owner's bins lie side by side in the index buffer: the draw joins them
  bins = {}; deferOff = 0; sol = 1;
}
// The relief is built around the camera while the game runs (never at boot, never at 'low'): `budget` ms per call, one bin at a time,
// each into its own buffers; far bins are dropped again. Returns the finished chunk with its data in _buf().
let job = null;
function stepNear(cx, cz, range, budget) {
  const t1 = performance.now() + budget, dist = c => hyp(c.x - cx, c.z - cz) - c.r; if (job && dist(job.c) > range + 30) job = null;
  if (!job) {
    let c = null, bd = range; for (const q of TK.chunks) if (q.near && !q.ready && !q.empty) { const d = dist(q); if (d < bd) { bd = d; c = q; } } if (!c) return null;
    if (!F) { cap = 40000; icap = 120000; F = new Float32Array(cap * FS_); B8 = new Uint8Array(F.buffer); I8 = new Int8Array(F.buffer); U16 = new Uint16Array(F.buffer); IX = new Uint32Array(icap); }
    nv = ni = 0; x0 = y0_ = z0 = 1e9; x1 = y1_ = z1 = -1e9; job = { c, i: 0, r: XX.rng ? XX.rng((c.x * 7919 + c.z * 104729) | 0) : Math.random };
  }
  const c = job.c, r0 = rr; rr = job.r; deferOff = 1; sol = 0; let done = true;
  while (job.i < c.l.length) { runL([c.l[job.i++]]); if (performance.now() > t1 && job.i < c.l.length) { done = false; break; } }
  rr = r0; deferOff = 0; sol = 1; if (!done) return null; job = null;
  if (!ni) { c.empty = true; return null; } c.n = ni; c.x = (x0 + x1) / 2; c.y = (y0_ + y1_) / 2; c.z = (z0 + z1) / 2; c.r = hyp(x1 - x0, y1_ - y0_, z1 - z0) / 2 + .5; return c;
}

// ====================================================================================================
// 3. primitives
// ====================================================================================================
function face(p0, p1, p2, p3, u0, v0, u1, v1, aoA, aoB) {
  const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2]; let bx = p3[0] - p0[0], by = p3[1] - p0[1], bz = p3[2] - p0[2];
  if (bx * bx + by * by + bz * bz < 1e-10) { bx = p2[0] - p0[0]; by = p2[1] - p0[1]; bz = p2[2] - p0[2]; }
  let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = hyp(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  if (u0 === undefined) { u0 = 0; v0 = 0; u1 = hyp(ax, ay, az); v1 = hyp(bx, by, bz); }
  const a = V(p0[0], p0[1], p0[2], nx, ny, nz, u0, v0, aoA), b = V(p1[0], p1[1], p1[2], nx, ny, nz, u1, v0, aoA), c = V(p2[0], p2[1], p2[2], nx, ny, nz, u1, v1, aoB), d = V(p3[0], p3[1], p3[2], nx, ny, nz, u0, v1, aoB);
  Q(a, b, c, d);
}
// a whole face of a body: uv in metres from its corner, size kept for the edge shading; g = 1: grain along u
function fcE(p0, p1, p2, p3, su, sv, g, aoA, aoB) { const q = cP2; if (cM === 4) cP2 = g; ext(su, sv); face(p0, p1, p2, p3, 0, 0, su * T.k, sv * T.k, aoA, aoB); eX = eY = 0; cP2 = q; }
function box(cx, y0, cz, sx, sy, sz, o) {
  o = o || {}; const hx = sx / 2, hz = sz / 2, y1 = y0 + sy, a0 = o.ao0, a1 = o.ao1, X0 = cx - hx, X1 = cx + hx, Z0 = cz - hz, Z1 = cz + hz, L = sx >= sy && sx >= sz ? 0 : sy >= sz ? 1 : 2, gx = L === 0 ? 1 : 0, gz = L === 2 ? 1 : 0; seed();
  fcE([X0, y0, Z1], [X1, y0, Z1], [X1, y1, Z1], [X0, y1, Z1], sx, sy, gx, a0, a1); fcE([X1, y0, Z1], [X1, y0, Z0], [X1, y1, Z0], [X1, y1, Z1], sz, sy, gz, a0, a1);
  fcE([X1, y0, Z0], [X0, y0, Z0], [X0, y1, Z0], [X1, y1, Z0], sx, sy, gx, a0, a1); fcE([X0, y0, Z0], [X0, y0, Z1], [X0, y1, Z1], [X0, y1, Z0], sz, sy, gz, a0, a1);
  if (!o.noTop) fcE([X0, y1, Z1], [X1, y1, Z1], [X1, y1, Z0], [X0, y1, Z0], sx, sz, gx, a1, a1);
  if (o.bot) fcE([X0, y0, Z0], [X1, y0, Z0], [X1, y0, Z1], [X0, y0, Z1], sx, sz, gx, a0, a0);
}
// surface of revolution; normals run smooth over the profile where it bends less than ~50 degrees
function latheN(x, y, z, prof, n, o) {
  o = o || {}; seed(); const ph = o.phase || 0, m = prof.length, N = [], sq = o.sq || 0; let vv = 0;
  for (let j = 0; j < m - 1; j++) { let a = prof[j + 1][1] - prof[j][1], b = -(prof[j + 1][0] - prof[j][0]); const l = hyp(a, b) || 1; N.push([a / l, b / l, l]); }
  for (let j = 0; j < m - 1; j++) {
    const mixn = (p, q) => { if (!p || !q || p[0] * q[0] + p[1] * q[1] < .64) return null; const a = p[0] + q[0], b = p[1] + q[1], l = hyp(a, b) || 1; return [a / l, b / l]; };
    const n0 = mixn(N[j - 1], N[j]) || N[j], n1 = mixn(N[j], N[j + 1]) || N[j], [r0, y0] = prof[j], [r1, y1] = prof[j + 1], rr = Math.max(r0, r1), base = nv, a0 = o.ao ? o.ao(j, 0) : undefined, a1 = o.ao ? o.ao(j, 1) : undefined, v1 = vv + N[j][2] * T.k;
    for (let i = 0; i <= n; i++) {
      const a = ph + i / n * TAU, sa = Math.sin(a), ca = Math.cos(a), q = sq ? 1 / Math.pow(Math.pow(Math.abs(sa), sq) + Math.pow(Math.abs(ca), sq), 1 / sq) : 1, u = i / n * TAU * rr * T.k;
      V(x + sa * r0 * q, y + y0, z + ca * r0 * q, sa * n0[0], n0[1], ca * n0[0], u, vv, a0); V(x + sa * r1 * q, y + y1, z + ca * r1 * q, sa * n1[0], n1[1], ca * n1[0], u, v1, a1);
    }
    for (let i = 0; i < n; i++) { const a = base + i * 2; if (r0 < 1e-4) TRI(a, a + 3, a + 1); else if (r1 < 1e-4) TRI(a, a + 2, a + 1); else Q(a, a + 2, a + 3, a + 1); }
    vv = v1;
  }
}
// round profile: Catmull-Rom through the points (turned ware)
function smoothProf(p, k) {
  const r = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(i - 1, 0)], b = p[i], c = p[i + 1], d = p[Math.min(i + 2, p.length - 1)], sharp = hyp(c[0] - b[0], c[1] - b[1]) < .035; for (let q = 0; q < (sharp ? 1 : k); q++) { const t = q / (sharp ? 1 : k), t2 = t * t, t3 = t2 * t, f = (j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3); r.push([Math.max(f(0), 0), f(1)]); } }
  r.push(p[p.length - 1]); return r;
}
function lathe(x, y, z, prof, n, o) {
  let r = 0; for (const p of prof) r = Math.max(r, p[0]); r *= T.k;
  if (deferOff || r < .045 || (o && o.raw)) return latheN(x, y, z, prof, n, o);
  const n2 = Math.max(n, clamp(Math.round(8 + r * 18), 10, 28)); if (n2 <= n && !(o && o.sm)) return latheN(x, y, z, prof, n, o);
  coarse(() => latheN(x, y, z, prof, n, o), x, z); fine(() => latheN(x, y, z, o && o.sm ? smoothProf(prof, 3) : prof, n2, o), x, z);
}
const cyl = (x, y, z, r0, r1, h, n, o) => lathe(x, y, z, [[r0, 0], [r1, h], [0, h]], n || 8, o);
// box section along a polyline: v runs along it (grain), u across
function sweep(pts, w, h, o) {
  o = o || {}; const n = pts.length; if (n < 2) return; const sec = [], L = [0]; let len = 0; seed();
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, n - 1)]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = hyp(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    let sx = tz, sz = -tx, sl = hyp(sx, sz); if (sl < 1e-3) { sx = 1; sz = 0; sl = 1; } sx /= sl; sz /= sl;
    let ux = ty * sz, uy = tz * sx - tx * sz, uz = -ty * sx; if (o.vert) { ux = 0; uy = 1; uz = 0; }
    const k = o.taper ? o.taper(i / (n - 1)) : 1, hw = w * .5 * k, hh = h * k, p = pts[i], d = o.drop ? -hh : 0, P = (s, q) => [p[0] + sx * hw * s + ux * q, p[1] + uy * q, p[2] + sz * hw * s + uz * q];
    sec.push([P(-1, d), P(1, d), P(1, hh + d), P(-1, hh + d)]);
    if (i) { len += hyp(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]) * T.k; L.push(len); }
  }
  const q0 = cP2; if (cM === 4) cP2 = 0;
  for (let i = 0; i < n - 1; i++) { const a = sec[i], b = sec[i + 1]; for (let f = 0; f < 4; f++) { if (f === 0 && !o.bot) continue; const g = (f + 1) % 4, wd = f & 1 ? h : w; ext(wd, 0); face(a[f], a[g], b[g], b[f], 0, L[i], wd * T.k, L[i + 1], f ? undefined : o.aoB, f ? undefined : o.aoB); } }
  if (!o.noCap) { const a = sec[0], b = sec[n - 1]; ext(w, h); face(a[1], a[0], a[3], a[2], 0, 0, w * T.k, h * T.k); face(b[0], b[1], b[2], b[3], 0, 0, w * T.k, h * T.k); }
  eX = eY = 0; cP2 = q0;
}
// round pole / limb along a polyline; r = radius or f(t)
function tube(pts, r0, r1, n) {
  const m = pts.length, base = nv; let L = 0; seed(); let px = null;
  for (let i = 0; i < m; i++) {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, m - 1)]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = hyp(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    let ux = px ? px[0] : Math.abs(tz) > .9 ? 1 : 0, uy = px ? px[1] : 0, uz = px ? px[2] : Math.abs(tz) > .9 ? 0 : 1; const d = ux * tx + uy * ty + uz * tz; ux -= d * tx; uy -= d * ty; uz -= d * tz; const ul = hyp(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul; px = [ux, uy, uz];   // carried frame: no twist
    const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux, r = lerp(r0, r1, i / (m - 1)); if (i) L += hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]) * T.k;
    for (let k = 0; k <= n; k++) { const q = k / n * TAU, c = Math.cos(q), s = Math.sin(q), nx = ux * c + vx * s, ny = uy * c + vy * s, nz = uz * c + vz * s; V(pts[i][0] + nx * r, pts[i][1] + ny * r, pts[i][2] + nz * r, nx, ny, nz, k / n * TAU * r0 * T.k, L); }
  }
  for (let i = 0; i < m - 1; i++) for (let k = 0; k < n; k++) { const q = base + i * (n + 1) + k; Q(q, q + 1, q + n + 2, q + n + 1); }
  for (const e of [0, m - 1]) { const b = base + e * (n + 1), a = pts[e], g = pts[e ? m - 2 : 1], l = hyp(a[0] - g[0], a[1] - g[1], a[2] - g[2]) || 1, c = V(a[0], a[1], a[2], (a[0] - g[0]) / l, (a[1] - g[1]) / l, (a[2] - g[2]) / l, 0, 0); for (let k = 0; k < n; k++) TRI(c, b + k, b + k + 1); }
}
const { rectPoly, ngon, polyInfo, offsetPoly } = AK;
function band(p, y0, y1, out0, out1, o) {
  o = o || {}; const a = out0 ? offsetPoly(p, out0) : p, b = out1 ? offsetPoly(p, out1) : p, n = p.length;
  for (let k = 0; k < n; k++) {
    if (o.skip && o.skip(k)) continue; const k1 = (k + 1) % n, len = hyp(b[k1][0] - b[k][0], b[k1][1] - b[k][1]); let u1 = len, v1 = y1 - y0; if (o.unit) { u1 = Math.max(1, Math.round(len / o.unit)); v1 = 1; } if (o.vnorm) v1 = 1; seed();
    face([a[k][0], y0, a[k][1]], [a[k1][0], y0, a[k1][1]], [b[k1][0], y1, b[k1][1]], [b[k][0], y1, b[k][1]], 0, 0, u1, v1, o.ao0, o.ao1);
  }
}
function polyTop(p, y) { const I = polyInfo(p), c = V(I.cx, y, I.cz, 0, 1, 0, I.cx, I.cz), b = nv; for (const q of p) V(q[0], y, q[1], 0, 1, 0, q[0], q[1]); for (let k = 0; k < p.length; k++) TRI(c, b + k, b + (k + 1) % p.length); }
// curved sheet from f(u,v) -> [x,y,z], both 0..1; normals from the surface; su, sv = metres for the uv
function sheet(f, nu, nw, su, sv, o) {
  o = o || {}; const base = nv, e = .004; seed();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nw; j++) {
    const u = i / nu, v = j / nw, p = f(u, v), a = f(Math.max(u - e, 0), v), b = f(Math.min(u + e, 1), v), c = f(u, Math.max(v - e, 0)), d = f(u, Math.min(v + e, 1));
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = (hyp(x, y, z) || 1) * (o.flip ? -1 : 1);
    if (o.vtx) o.vtx(u, v); V(p[0], p[1], p[2], x / l, y / l, z / l, u * su, v * sv, o.ao ? o.ao(u, v) : undefined);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) { const q = base + i * (nw + 1) + j; Q(q, q + nw + 1, q + nw + 2, q + 1); }
}
// weathered boulder: a squashed ball pushed in and out by ridged noise, sat on y (material ROCK)
const h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function n3(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = t => t * t * (3 - 2 * t), a = s(x - X), b = s(y - Y), c = s(z - Z); let r = 0; for (let i = 0; i < 8; i++) { const p = i & 1, q = i >> 1 & 1, w = i >> 2; r += h3(X + p, Y + q, Z + w) * (p ? a : 1 - a) * (q ? b : 1 - b) * (w ? c : 1 - c); } return r; }
function rock(x, y, z, sx, sy, sz, sd, o) {
  o = o || {}; const f = (u, v, rough) => {
    const a = u * TAU, p = (v - .5) * PI, cy = Math.sin(p), cr = Math.cos(p), k = .5, dx = Math.sin(a) * cr, dz = Math.cos(a) * cr; let bx = Math.sign(dx) * Math.pow(Math.abs(dx), k), by = Math.sign(cy) * Math.pow(Math.abs(cy), .62), bz = Math.sign(dz) * Math.pow(Math.abs(dz), k); const l = Math.pow(hyp(bx, by, bz), .55); bx /= l; by /= l; bz /= l;
    const q = [bx * 1.3 + sd, by * 1.3 - sd * .7, bz * 1.3 + sd * 1.9], r = 1 + (n3(q[0], q[1], q[2]) - .5) * .62 - Math.abs(n3(q[0] * 2.3, q[1] * 2.3 + 9, q[2] * 2.3) - .5) * .34 + (rough ? (n3(q[0] * 5, q[1] * 6, q[2] * 5) - .5) * .10 : 0);
    return [x + bx * r * sx * .5, y + (by * .5 + .32) * sy * r, z + bz * r * sz * .5];
  };
  const big = Math.max(sx, sy, sz) * T.k, ao = (u, v) => clamp(.35 + v * 1.5, 0, 1);
  coarse(() => sheet((u, v) => f(u, v, 0), 9, 6, TAU * big * .4, big, { ao }), x, z); fine(() => sheet((u, v) => f(u, v, 1), clamp(Math.round(big * 9), 14, 40), clamp(Math.round(big * 6), 9, 26), TAU * big * .4, big, { ao }), x, z); return f;
}

// ====================================================================================================
// 4. tiled roofs. P(t, v): point on the roof plane, t metres along the eave, v 0 (ridge) .. 1 (eave)
// ====================================================================================================
const PT = .24;    // column pitch; the shader draws the same columns on the far sheet, so the change of detail does not move a tile
const RX = [-.5, -.29, -.20, 0, .20, .29, .5], RH = [-.012, .002, .036, .062, .036, .002, -.012], RN = [0, .35, .85, 0, -.85, -.35, 0], RA = [.42, .5, .9, 1, .9, .5, .42];
function frame(P, t, v) {
  const e = .01, a = P(t - .05, v), b = P(t + .05, v), v0 = Math.max(v - e, 0), v1 = Math.min(v + e, 1), c = P(t, v0), d = P(t, v1), n3_ = (p, q) => { const x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], l = hyp(x, y, z) || 1; return [x / l, y / l, z / l]; }, s = n3_(a, b), w = n3_(c, d);
  let n = [s[1] * w[2] - s[2] * w[1], s[2] * w[0] - s[0] * w[2], s[0] * w[1] - s[1] * w[0]]; if (n[1] < 0) n = [-n[0], -n[1], -n[2]]; return { s, w, n };
}
// o: t0,t1 extent along the eave; v0(t) top end of a column (hips); len slope length; rows; lift; edge(false = no eave tiles)
function tiles(P, o) {
  const i0 = Math.ceil(o.t0 / PT - .25), i1 = Math.floor(o.t1 / PT + .25), rows = o.rows || 6, tile = o.tile, dk = [tile[0] * .86, tile[1] * .86, tile[2] * .86];
  for (let i = i0; i < i1; i++) {
    const tc = (i + .5) * PT, va = o.v0 ? clamp(o.v0(tc), 0, 1) : 0; if (va > .985) continue; const nr = Math.max(1, Math.ceil(rows * (1 - va))), base = nv; let fr = null;
    style(tile, M.TILE, .05, 1, 0); cS = (i * 73 & 255);
    for (let j = 0; j <= nr; j++) {
      const v = lerp(va, 1, j / nr), p = P(tc, v); fr = frame(P, tc, v);
      for (let k = 0; k < 7; k++) { const x = RX[k] * PT, h = RH[k] + (o.lift || 0), nn = RN[k], c = Math.sqrt(1 - nn * nn), n = fr.n, s = fr.s; V(p[0] + s[0] * x + n[0] * h, p[1] + s[1] * x + n[1] * h, p[2] + s[2] * x + n[2] * h, n[0] * c - s[0] * nn, n[1] * c - s[1] * nn, n[2] * c - s[2] * nn, tc + x, v * o.len, RA[k] * (v < .12 ? .75 : 1)); }
    }
    for (let j = 0; j < nr; j++) for (let k = 0; k < 6; k++) { const q = base + j * 7 + k; Q(q, q + 1, q + 8, q + 7); }
    if (o.edge === false) continue;
    // 瓦當 closing the cover tile, 滴水 hanging from the pan tile
    const p = P(tc, 1), n = fr.n, w = fr.w, s = fr.s, ox = w[0], oz = w[2], ol = hyp(ox, oz) || 1, O = [ox / ol, 0, oz / ol], at = (a, b, d) => [p[0] + s[0] * a + O[0] * d, p[1] + b + s[1] * a, p[2] + s[2] * a + O[2] * d];
    style(dk, M.CLAY, .08); const R = .062, cy = .012, c = at(0, cy, .02), ci = V(c[0], c[1], c[2], O[0], .1, O[2], .5, .5), b0 = nv, m = o.lite ? 6 : 9;
    for (let k = 0; k <= m; k++) { const a = k / m * TAU, d = at(Math.cos(a) * R, cy + Math.sin(a) * R, .014); V(d[0], d[1], d[2], O[0] + s[0] * Math.cos(a) * .5, Math.sin(a) * .5, O[2] + s[2] * Math.cos(a) * .5, .5 + Math.cos(a) * .5, .5 + Math.sin(a) * .5); }
    for (let k = 0; k <= m; k++) { const a = k / m * TAU, d = at(Math.cos(a) * R, cy + Math.sin(a) * R, -.05); V(d[0], d[1], d[2], s[0] * Math.cos(a), Math.sin(a), s[2] * Math.cos(a), k / m, 0); }
    for (let k = 0; k < m; k++) { TRI(ci, b0 + k, b0 + k + 1); Q(b0 + k, b0 + m + 1 + k, b0 + m + 2 + k, b0 + k + 1); }
    const D = [[-.085, .004, 0], [-.045, -.018, .012], [.045, -.018, .012], [.085, .004, 0], [.055, -.075, .03], [0, -.115, .034], [-.055, -.075, .03]].map(q => at(q[0] + PT * .5, q[1], q[2])), d0 = nv; for (const q of D) V(q[0], q[1], q[2], O[0], -.15, O[2], .5, .3, .85);
    TRI(d0, d0 + 1, d0 + 6); TRI(d0 + 1, d0 + 5, d0 + 6); TRI(d0 + 1, d0 + 2, d0 + 5); TRI(d0 + 2, d0 + 4, d0 + 5); TRI(d0 + 2, d0 + 3, d0 + 4);
  }
}
// the far stand-in of a plane, and the boards under it
function roofSheet(P, o) {
  const nu = Math.max(2, Math.round((o.t1 - o.t0) / 1.6)), nw = Math.min(o.rows || 5, 5), edge = v => { if (!o.v0) return [o.t0, o.t1]; let a = o.t0, b = o.t1; const mid = (a + b) / 2, F_ = s => { let l = 0, h = 1; for (let i = 0; i < 12; i++) { const q = (l + h) / 2, t = mid + s * q * (b - a) / 2; if (o.v0(t) > v) h = q; else l = q; } return mid + s * l * (b - a) / 2; }; return [F_(-1), F_(1)]; };
  const E = []; for (let j = 0; j <= nw; j++) E.push(edge(j / nw));
  const f = d => (u, v) => { const j = Math.min(Math.floor(v * nw), nw - 1), q = v * nw - j, a = lerp(E[j][0], E[j + 1][0], q), b = lerp(E[j][1], E[j + 1][1], q), p = P(lerp(a, b, u), v); return [p[0], p[1] + d, p[2]]; };
  return { f, nu, nw, E };
}
function roofPlane(P, o) {
  const tile = o.tile, S_ = roofSheet(P, o), base = (d, m, up) => {   // uv must stay the true eave coordinate for the tile columns
    const b = nv, nu = S_.nu, nw = S_.nw; seed(); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nw; j++) { const v = j / nw, t = lerp(S_.E[j][0], S_.E[j][1], i / nu), p = P(t, v), n = frame(P, t, v).n; V(p[0], p[1] + d, p[2], n[0] * up, n[1] * up, n[2] * up, t, v * o.len, up > 0 ? lerp(.8, 1, clamp(v * 2.5, 0, 1)) : lerp(.35, .8, v)); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) { const q = b + i * (nw + 1) + j; Q(q, q + nw + 1, q + nw + 2, q + 1); }
  }, mx = P((o.t0 + o.t1) / 2, .6);
  coarse(() => { style(tile, M.TILE, .03, 0, 0); base(.03, 0, 1); style([tile[0] * .8, tile[1] * .8, tile[2] * .8], M.EAVE, 0, 1); const nn = S_.nu; for (let i = 0; i < nn; i++) { const ta = lerp(o.t0, o.t1, i / nn), tb = lerp(o.t0, o.t1, (i + 1) / nn), a = P(ta, 1), b = P(tb, 1); face([a[0], a[1] - .11, a[2]], [b[0], b[1] - .11, b[2]], [b[0], b[1] + .04, b[2]], [a[0], a[1] + .04, a[2]], ta, 0, tb, 1); } }, mx[0], mx[2]);
  if (o.board !== false) { style(o.wood || [.30, .22, .16], M.WOOD, .03, 1, 0); const s = sol; if (s === 1) sol = 0; base(-.05, 0, -1); sol = s; }
  fine(() => {
    tiles(P, o);
    if (o.board === false) return; const rv = o.raft || 0, step = PT, n = Math.floor((o.t1 - o.t0) / step);   // rafters
    for (let i = 0; i < n; i++) { const t = o.t0 + (i + .5) * (o.t1 - o.t0) / n, v0 = Math.max(rv, o.v0 ? o.v0(t) + .03 : 0); if (v0 > .93) continue; const a = P(t, v0), b = P(t, .985); style(o.wood || [.30, .22, .16], M.WOOD, .10); sweep([[a[0], a[1] - .05, a[2]], [b[0], b[1] - .05, b[2]]], .065, .075, { drop: 1, bot: 1, vert: 1, noCap: 0 }); }
  }, mx[0], mx[2]);
}
// ridge: plaster band, a course of tiles on edge, a cap; ends curl up
function ridge(a, b, o) {
  o = o || {}; const s = o.s || 1, dk = o.col || [.27, .28, .29], dx = b[0] - a[0], dz = b[2] - a[2], l = hyp(dx, dz) || 1, U = [dx / l, dz / l], n = 6, pts = []; for (let i = 0; i <= n; i++) { const t = i / n, q = Math.abs(2 * t - 1); pts.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) + (o.curl === undefined ? .16 : o.curl) * s * q * q * q, lerp(a[2], b[2], t)]); }
  const up = d => pts.map(p => [p[0], p[1] + d * s, p[2]]);
  if (o.white !== false) { style([.72, .71, .68], M.PLASTER, .02, 90, 60); sweep(up(-.05), .26 * s, .13 * s, { vert: 1 }); } else { style(dk, M.CLAY, .03); sweep(up(-.05), .26 * s, .13 * s, { vert: 1 }); }
  style(dk, M.CLAY, .03, 1); sweep(up(.08), .17 * s, .15 * s, { vert: 1 }); style(dk, M.CLAY, .03); sweep(up(.23), .22 * s, .045 * s, { vert: 1, bot: 1 });
  if (o.orn !== null) for (const e of [0, n]) { const p = pts[e], d = e ? 1 : -1, q = (u, y) => [p[0] + U[0] * d * u * s, p[1] + y * s, p[2] + U[1] * d * u * s]; style(dk, M.CLAY, .03); sweep([q(-.25, .22), q(.02, .25), q(.20, .36), q(.30, .54), q(.24, .72), q(.12, .78)], .15 * s, .12 * s, { taper: t => 1 - t * .55, bot: 1 }); sweep([q(-.02, .27), q(.05, .42), q(.0, .52)], .09 * s, .07 * s, { taper: t => 1 - t * .5, bot: 1 }); }
}
// curved roof skirt between an eave polygon and an inner polygon (same arguments as arch's)
function roofSkirt(out, inn, yE, yT, o) {
  o = o || {}; const n = out.length, I = polyInfo(out), sag = o.sag === undefined ? .5 : o.sag, up = o.up === undefined ? .8 : o.up, swp = o.swp === undefined ? .4 : o.swp, tile = o.tile || AK.C.tile;
  const dir = out.map(p => { const x = p[0] - I.cx, z = p[1] - I.cz, l = hyp(x, z) || 1; return [x / l, z / l]; });
  const S = (k, u, v) => { const k1 = (k + 1) % n, sl = I.len[k], uL = Math.min(o.upLen || 3, sl * .5), c = clamp(1 - Math.min(u, 1 - u) * sl / uL, 0, 1), w = c * c * (.35 + .65 * c) * v * v, kc = u < .5 ? k : k1, d = v * (1 - sag) + sag * (1 - (1 - v) * (1 - v)), L = (a, b) => lerp(lerp(inn[k][a], inn[k1][a], u), lerp(out[k][a], out[k1][a], u), v); return [L(0) + dir[kc][0] * swp * w, yT - (yT - yE) * d + up * w, L(1) + dir[kc][1] * swp * w]; };
  const tips = [], stone = o.stone || (tile[0] > .45);
  for (let k = 0; k < n; k++) {
    const k1 = (k + 1) % n, nr = I.nrm[k], ex = nr[2], ez = nr[3], pr = p => (p[0] - out[k][0]) * ex + (p[1] - out[k][1]) * ez, sl = I.len[k], a = pr(inn[k]), b = pr(inn[k1]), run = hyp((inn[k][0] + inn[k1][0] - out[k][0] - out[k1][0]) / 2, (inn[k][1] + inn[k1][1] - out[k][1] - out[k1][1]) / 2);
    const P = (t, v) => { const l = lerp(a, 0, v), r = lerp(b, sl, v); return S(k, clamp((t - l) / Math.max(r - l, 1e-3), 0, 1), v); }, len = hyp(run, yT - yE);
    if (stone || sl < 1.5) { style(tile, stone ? M.STONE : M.TILE, .02, 3); sheet((u, v) => S(k, u, v), 8, 4, sl, len, { flip: 1 }); style(tile, stone ? M.STONE : M.CLAY, .02, 3); const h = o.fh || .06; for (let i = 0; i < 8; i++) { const p = S(k, i / 8, 1), q = S(k, (i + 1) / 8, 1); face([p[0], p[1] - h, p[2]], [q[0], q[1] - h, q[2]], q, p); } sheet((u, v) => { const p = S(k, u, v); return [p[0], p[1] - h, p[2]]; }, 6, 2, sl, len, { ao: () => .6 }); }
    else roofPlane(P, { t0: 0, t1: sl, v0: t => t < a ? 1 - t / Math.max(a, 1e-3) : t > b ? 1 - (sl - t) / Math.max(sl - b, 1e-3) : 0, len, rows: 6, tile, raft: .35, wood: o.wood });
    tips.push(S(k, 0, 1));
  }
  if (o.hips !== false) for (let k = 0; k < n; k++) {
    const pts = [0, .2, .4, .6, .8, .92, 1].map(v => { const p = S(k, 0, v); return [p[0], p[1] + .02, p[2]]; }), tp = pts[6], pv = pts[5], dl = hyp(tp[0] - pv[0], tp[2] - pv[2]) || 1, ex = (tp[0] - pv[0]) / dl, ez = (tp[2] - pv[2]) / dl, tl = o.tipLen === undefined ? .45 : o.tipLen, hw = o.hipW || .26;
    pts.push([tp[0] + ex * tl * .5, tp[1] + tl * .24 + (tp[1] - pv[1]) * .5, tp[2] + ez * tl * .5], [tp[0] + ex * tl * .92, tp[1] + tl * .75 + (tp[1] - pv[1]), tp[2] + ez * tl * .92], [tp[0] + ex * tl * 1.05, tp[1] + tl * 1.15 + (tp[1] - pv[1]), tp[2] + ez * tl * 1.05]);
    style(o.ridge || AK.C.ridge, stone ? M.STONE : M.CLAY, .02, stone ? 3 : 1); sweep(pts, hw * .8, hw, { taper: t => t > .75 ? 1 - (t - .75) * 2.6 : 1 }); if (!stone) { style(o.ridge || AK.C.ridge, M.CLAY, .02); sweep(pts.slice(0, 8).map(p => [p[0], p[1] + hw * .95, p[2]]), hw * .95, hw * .22, { bot: 1 }); }
  }
  return tips;
}
function chiwen(x, y, z, yaw, s) {
  sub(x, y, z, yaw, () => { style([.27, .28, .29], M.CLAY, .02); sweep([[0, -.1, -.55], [0, .05, -.1], [0, .35, .22], [0, .8, .26], [0, 1.15, .02], [0, 1.25, -.22]], .3, .34, { taper: t => 1.15 - t * .7, bot: 1 }); sweep([[0, .55, .30], [0, .95, .50], [0, 1.3, .44]], .12, .16, { taper: t => 1 - t * .6, bot: 1 }); sweep([[0, .25, -.45], [0, .55, -.62], [0, .62, -.45]], .2, .12, { taper: t => 1 - t * .5, bot: 1 }); }, { scale: s || 1 });
}
function hipRoof(cx, cz, hx, hz, yE, rise, o) {
  o = o || {}; const ihx = Math.max(hx - hz * 1.05, .3), tips = roofSkirt(rectPoly(cx, cz, hx, hz), rectPoly(cx, cz, ihx, .07), yE, yE + rise, o), st = (o.tile || AK.C.tile)[0] > .45;
  if (st) { style(o.ridge || AK.C.ridge, M.STONE, .02, 3); sweep([[cx - ihx, yE + rise - .05, cz], [cx + ihx, yE + rise - .05, cz]], .24, .3); } else ridge([cx - ihx - .05, yE + rise, cz], [cx + ihx + .05, yE + rise, cz], { s: .8, col: o.ridge, orn: null, white: false, curl: .06 });
  const cs = o.chiwen === undefined ? .5 : o.chiwen; if (cs) { chiwen(cx + ihx, yE + rise + .1, cz, PI / 2, cs); chiwen(cx - ihx, yE + rise + .1, cz, -PI / 2, cs); } return tips;
}
function xieshan(cx, cz, hx, hz, yE, inset, rise, o) {
  o = o || {}; const ihx = hx - inset, ihz = hz - inset, yT = yE + rise, sag = o.sag === undefined ? .5 : o.sag, tips = roofSkirt(rectPoly(cx, cz, hx, hz), rectPoly(cx, cz, ihx, ihz), yE, yT, o), s2 = .28;
  let hR = rise * (1 + sag) / inset * ihz / (1 - s2); if (o.maxRidge) hR = Math.min(hR, o.maxRidge); const yR = yT + hR, d2 = v => v * (1 - s2) + s2 * (1 - (1 - v) * (1 - v)), len = hyp(ihz, hR), tile = o.tile || AK.C.tile;
  for (const sg of [1, -1]) roofPlane((t, v) => [cx + t, yR - hR * d2(v), cz + sg * ihz * v], { t0: -ihx, t1: ihx, len, rows: 4, tile, board: false, edge: false });
  for (const sx of [1, -1]) {
    const xg = cx + sx * (ihx - .35); style(o.gable || AK.C.ochre, M.PLASTER, .02, 40, 60);
    for (let j = 0; j < 4; j++) { const a = j / 4, b = (j + 1) / 4, y0 = yR - hR * d2(a), y1 = yR - hR * d2(b), za = ihz * a, zb = ihz * b; face([xg, y1, cz + sx * zb], [xg, y1, cz - sx * zb], [xg, y0, cz - sx * za], [xg, y0, cz + sx * za], 0, 1, 2 * zb, 1 + y0 - y1, .8, .55); }
    for (const sg of [1, -1]) { const p1 = [], p2 = []; for (let j = 0; j <= 4; j++) { const v = j / 4, y = yR - hR * d2(v); p1.push([cx + sx * (ihx - .06), y, cz + sg * ihz * v]); p2.push([cx + sx * (ihx + .02), y - .02, cz + sg * ihz * v]); } style(o.ridge || AK.C.ridge, M.CLAY, .02, 1); sweep(p1, .2, .2); style([.30, .15, .10], M.WOOD, .03); sweep(p2, .06, .3, { drop: 1, bot: 1 }); }
  }
  ridge([cx - ihx, yR, cz], [cx + ihx, yR, cz], { col: o.ridge, orn: null, s: .9 }); const cs = o.chiwen === undefined ? 1 : o.chiwen; if (cs) { chiwen(cx + ihx - .05, yR + .15, cz, PI / 2, cs); chiwen(cx - ihx + .05, yR + .15, cz, -PI / 2, cs); } return { yR: yR + .5, tips };
}

// ====================================================================================================
// 5. small parts
// ====================================================================================================
// red paper lantern: ribbed skin, turned caps, tassel
function lanternMesh(x, y, z, s, o) {
  o = o || {}; const g = n => {
    sub(x, y, z, 0, () => {
      style([.14, .12, .10], M.IRON); tube([[0, .02, 0], [0, -.36, 0]], .008, .008, 4);
      style([.20, .12, .07], M.WOOD, 0, 2); latheN(0, -.40, 0, [[.0, 0], [.105, .0], [.115, .03], [.10, .055], [0, .06]], n); latheN(0, -.875, 0, [[0, -.02], [.07, -.02], [.105, .0], [.11, .03], [.09, .055]], n);
      style(o.col || [.80, .13, .06], M.GLOW, 0, 0, 1); cE = 255; const pr = []; for (let k = 0; k <= (n > 8 ? 10 : 5); k++) { const t = k / (n > 8 ? 10 : 5), a = (t - .5) * PI * .82; pr.push([.235 * Math.pow(Math.cos(a), .72), -.62 + Math.sin(a) * .235]); } latheN(0, 0, 0, pr, n); cE = 0;
      style([.62, .10, .06], M.CLOTH, 0, 0, 3); latheN(0, -1.17, 0, [[.028, 0], [.022, .2], [.012, .26], [.022, .275], [.0, .30]], 6);
    }, { scale: s });
  };
  coarse(() => g(6), x, z); fine(() => g(16), x, z);
}
function light(x, y, z, r, c, k, kind, always) { const w = toW(x, y, z); AK.light(w[0], w[1], w[2], r * T.k, c, k, kind, always); }
function hangLantern(x, y, z, s, o) { o = o || {}; s = s || 1; lanternMesh(x, y, z, s, o); light(x, y - .6 * s, z, .9 * s, o.glow || AK.C.lanternGlow, 1, 'lantern'); }
function stoneLantern(x, y, z, yaw, s, o) {
  o = o || {}; s = (s || 1) * .74; const c = o.col || [.50, .50, .47];
  sub(x, y, z, yaw || 0, () => {
    style(c, M.STONE, .05, 3); box(0, -.3, 0, .66, .44, .66, { ao0: .7 }); box(0, .14, 0, .52, .12, .52); lathe(0, .26, 0, [[.23, 0], [.24, .05], [.15, .12], [.125, .4], [.15, .68], [.27, .84], [.29, .92], [0, .92]], 8);
    style(c, M.STONE, .05, 3); box(0, 1.18, 0, .6, .07, .6); for (const a of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) box(a[0], 1.25, a[1], .075, .38, .075, { noTop: 1 });
    style(AK.C.lampPaper, M.GLOW); cE = 255; box(0, 1.26, 0, .35, .36, .35, { noTop: 1 }); cE = 0; style([.26, .18, .12], M.WOOD); fine(() => { for (const q of [-.06, .06]) { for (const sg of [-1, 1]) { box(q, 1.26, sg * .18, .014, .36, .014, { noTop: 1 }); box(sg * .18, 1.26, q, .014, .36, .014, { noTop: 1 }); } } for (const sg of [-1, 1]) { box(0, 1.43, sg * .18, .36, .014, .014); box(sg * .18, 1.43, 0, .014, .014, .36); } });
    fine(() => { roofSkirt(rectPoly(0, 0, .46, .46), rectPoly(0, 0, .07, .07), 1.63, 1.92, { up: .12, upLen: .3, swp: .05, tile: [.52, .52, .49], ridge: c, hipW: .055, tipLen: .07, fh: .07, stone: true }); style(c, M.STONE, .05, 3); lathe(0, 1.88, 0, [[.07, 0], [.12, .06], [.05, .12], [.10, .20], [.07, .28], [0, .34]], 8); });
    coarse(() => { style([.50, .50, .47], M.STONE, .04, 3); for (let i = 0; i < 4; i++) sub(0, 1.63, 0, i * PI / 2, () => face([-.50, .06, .50], [.50, .06, .50], [.07, .29, .07], [-.07, .29, .07], undefined, 0, 0, 0, .9, 1)); box(0, 1.60, 0, .94, .05, .94, { bot: 1 }); lathe(0, 1.88, 0, [[.10, 0], [.10, .22], [0, .34]], 5); });
  }, { scale: s });
  light(x, y + 1.45 * s, z, 1.2 * s, AK.C.lanternGlow, 1.1, 'stone'); colCircle(x, z, .34 * s, y - .5, y + 2.1 * s);
}
// stone balustrade: posts with lotus buds, moulded rail, little vases over a carved panel
function balustrade(pts, o) {
  o = o || {}; const h = o.h || 1.05, sp = o.sp || 2.1, P = [], c = o.col || [.60, .59, .555], pc = o.panel || [.66, .65, .61];
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], l = hyp(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / sp)); for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n; P.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]); } }
  for (let i = 0; i < P.length; i++) {
    const p = P[i], q = P[i + 1], sk = o.sink || .1;
    coarse(() => { style(c, M.STONE, .03, 3); box(p[0], p[1] - sk, p[2], .2, h + .28 + sk, .2, { ao0: .8 }); if (q) { sweep([[p[0], p[1] + h - .12, p[2]], [q[0], q[1] + h - .12, q[2]]], .13, .12, { vert: 1, bot: 1, noCap: 1 }); style(pc, M.STONE, .03, 3); sweep([[p[0], p[1] + .06, p[2]], [q[0], q[1] + .06, q[2]]], .07, h - .3, { vert: 1, bot: 1, noCap: 1 }); } }, p[0], p[2]);
    fine(() => {
      const yaw = q ? Math.atan2(q[0] - p[0], q[2] - p[2]) : P[i - 1] ? Math.atan2(p[0] - P[i - 1][0], p[2] - P[i - 1][2]) : 0;
      sub(p[0], p[1], p[2], yaw, () => { style(c, M.STONE, .06, 3); box(0, -sk, 0, .2, h + .04 + sk, .2, { ao0: .75 }); box(0, h + .04, 0, .235, .035, .235); latheN(0, h + .075, 0, [[.06, 0], [.055, .02], [.095, .07], [.105, .12], [.08, .18], [.03, .225], [0, .235]], 10); });
      if (!q) return; const l = hyp(q[0] - p[0], q[2] - p[2]), dy = q[1] - p[1], at = (z, y) => [lerp(p[0], q[0], z / l), p[1] + dy * z / l + y, lerp(p[2], q[2], z / l)], gap = h > .7 ? .2 : .13, yp = h - .13 - gap, a = .1, b = l - .1; if (b - a < .1) return;
      style(c, M.STONE, .05, 3); sweep([at(a, h - .13), at(b, h - .13)], .125, .115, { vert: 1, bot: 1, noCap: 1 }); sweep([at(a, .0), at(b, .0)], .15, .09, { vert: 1, noCap: 1 });
      style(pc, M.STONE, .05, 3); sweep([at(a, .09), at(b, .09)], .075, yp - .09, { vert: 1, noCap: 1 }); style(c, M.STONE, .05, 3); const n = Math.max(1, Math.round(l / 1.1)), w = (b - a) / n;
      for (let k = 0; k < n; k++) { const z = a + (k + .5) * w, hv = w / 2 - .07; for (const e of [.13, yp - .05]) sweep([at(z - hv, e), at(z + hv, e)], .1, .03, { vert: 1, bot: 1 }); for (const e of [-hv, hv]) { const r = at(z + e, .13); sub(r[0], r[1], r[2], yaw, () => box(0, 0, 0, .1, yp - .15, .03)); } const v = at(z, yp - .005); latheN(v[0], v[1], v[2], [[.03, 0], [.05, gap * .35], [.045, gap * .5], [.025, gap * .75], [.045, gap]], 8); }
    }, p[0], p[2]);
    if (o.collide && q) { const a = toW(...p), b = toW(...q), dx = b[0] - a[0], dz = b[2] - a[2]; AK.colBox(a[0] + dx / 2, a[2] + dz / 2, .15 * T.k, hyp(dx, dz) / 2 + .08, Math.atan2(dx, dz), Math.min(a[1], b[1]) - .6, Math.max(a[1], b[1]) + (h + .15) * T.k); }
  }
  return P;
}
function stepsBlock(x, z, a, width, yLow, yHigh, n, run, o) {
  o = o || {}; sub(x, 0, z, a, () => {
    const rise = (yHigh - yLow) / (n + 1), hw = width / 2; for (let j = 0; j < n; j++) { const top = yLow + rise * (j + 1), len = (n - j) * run; style([.55, .55, .52], M.STONE, .06, 2); box(0, j ? top - rise : yLow - .6, len / 2, width, j ? rise : rise + .6, len, { ao0: .75 }); }
    const L = n * run + .25; for (const sx of [-1, 1]) { const c = sx * (hw + .22), a0 = c - .22, a1 = c + .22; style([.58, .57, .54], M.STONE, .03); for (const q of [a0, a1]) face([q, yLow - .6, L], [q, yLow - .6, 0], [q, yHigh + .12, 0], [q, yLow + .12, L], 0, 0, L, yHigh - yLow + .7, .8, 1); face([a0, yLow - .6, L], [a1, yLow - .6, L], [a1, yLow + .12, L], [a0, yLow + .12, L]); style([.66, .65, .61], M.STONE, .02, 1); sweep([[c, yHigh + .12, 0], [c, yLow + .12, L]], .5, .1, { vert: 1, bot: 1 }); if (o.drums !== false) { style([.58, .57, .54], M.STONE, .03, 3); box(c, yLow - .3, L + .32, .5, .95, .6); lathe(c, yLow + .65, L + .32, [[.24, 0], [.3, .1], [.2, .3], [0, .36]], 8); } }
    gRamp(0, n * run / 2, hw + .02, n * run / 2, 0, yHigh, yLow, n); for (const s of [-1, 1]) colBox(s * (hw + .22), L / 2, .22, L / 2, 0, yLow - 1, (yLow + yHigh) / 2 + .1);
  });
}
function cloth(f, nu, nw, sway) {
  if (!deferOff && chunk && nu * nw > 40) { const m = f(.5, .5); coarse(() => cloth(f, Math.max(3, nu >> 2), Math.max(3, nw >> 1), sway), m[0], m[2]); fine(() => cloth(f, nu, nw, sway), m[0], m[2]); return; }
  sheet(f, nu, nw, 1, 1, { vtx: (u, v) => { cP1 = clamp((sway ? sway(u, v) : v) * 255, 0, 255); } }); }
function banner(x, y, z, yaw, o) {
  o = o || {}; const h = o.h || 6.2, cw = o.w || .95, ch = o.len || 3.6;
  sub(x, y, z, yaw || 0, () => {
    style([.46, .46, .44], M.STONE, .03, 3); box(0, -.4, 0, .5, .75, .5); style([.36, .10, .07], M.WOOD, .02, 2); tube([[0, .3, 0], [0, h + .3, 0]], .065, .05, 8); style([.78, .58, .24], M.GOLD); lathe(0, h + .3, 0, [[.05, 0], [.1, .1], [.03, .28], [0, .4]], 8); style([.36, .10, .07], M.WOOD, .02, 2); tube([[-.12, h - .07, 0], [cw + .2, h - .07, 0]], .03, .025, 6);
    style(o.col || [.60, .48, .78], M.CLOTH, 0, 0, o.variant || 0); const top = h - .12; cloth((u, v) => [.1 + cw * u, top - ch * v - .05 * v * Math.sin(u * PI), .07 * v * Math.sin(u * 5 + v * 7)], 8, 16, (u, v) => v * (.35 + .65 * u));
  }); colCircle(x, z, .2, y - 1, y + 3);
}
function latticeWalls(p, y0, y1, o) { o = o || {}; style(o.col || [.36, .17, .11], M.LATTICE, .02, o.type || 0, (y1 - y0) * 20); band(p, y0, y1, 0, 0, { unit: o.leaf || 1, ao0: o.ao0 === undefined ? 1 : o.ao0, ao1: o.ao1 === undefined ? .5 : o.ao1, skip: o.skip }); }

// ---- registries of the arch kit, in world space ------------------------------------------------------
function colCircle(x, z, r, a, b) { const w = toW(x, 0, z); AK.colCircle(w[0], w[2], r * T.k, wy(a), wy(b)); }
function colBox(x, z, hw, hd, a, p, q) { const w = toW(x, 0, z); AK.colBox(w[0], w[2], hw * T.k, hd * T.k, T.yaw + (a || 0), wy(p), wy(q)); }
function gRamp(x, z, hw, hd, a, ya, yb, n, arch) { const w = toW(x, 0, z); AK.gRamp(w[0], w[2], hw * T.k, hd * T.k, T.yaw + (a || 0), wy(ya), wy(yb), n, (arch || 0) * T.k); }
const gBox = (x, z, hw, hd, y) => gRamp(x, z, hw, hd, 0, y, y, 0, 0);
function gCirc(x, z, r, y) { const w = toW(x, 0, z); AK.gCirc(w[0], w[2], r * T.k, wy(y)); }
function blob(x, z, rx, rz, k) { const w = toW(x, 0, z); AK.sub(w[0], w[1], w[2], T.yaw, () => AK.blob(0, 0, rx * T.k, rz * T.k, k)); }

// ---- sign atlas: 4 x 12 cells ------------------------------------------------------------------------
const PL = [], PS = [], CW = 384, CH = 192;
function plaqueTry(name, st) { const key = st && st.key ? name + '|' + st.key : name; let i = PL.indexOf(key); if (i < 0) { if (PL.length >= 48) return -1; i = PL.push(key) - 1; PS.push(Object.assign({ text: name, bg: '#14294a', bg2: '#0b1730', fg: '#f6cf6a', border: '#e8b84a' }, st || {})); } return i; }
let tex = null;
function atlas() {
  const cv = document.createElement('canvas'); cv.width = CW * 4; cv.height = CH * 12; const g = cv.getContext('2d'), font = fs => '900 ' + fs + 'px "Noto Serif TC","Noto Serif CJK TC","Songti TC","PMingLiU",serif'; g.fillStyle = '#222'; g.fillRect(0, 0, cv.width, cv.height);
  const R = XX.rng ? XX.rng(77) : Math.random;
  PS.forEach((st, i) => {
    const cx = (i % 4) * CW, cy = Math.floor(i / 4) * CH, t = st.text, n = Math.max(t.length, 1); g.save(); g.beginPath(); g.rect(cx, cy, CW, CH); g.clip(); const gr = g.createLinearGradient(0, cy, 0, cy + CH); gr.addColorStop(0, st.bg); gr.addColorStop(1, st.bg2 || st.bg); g.fillStyle = gr; g.fillRect(cx, cy, CW, CH);
    g.globalAlpha = st.cloth ? .05 : .10; for (let k = 0; k < (st.cloth ? 90 : 60); k++) { g.fillStyle = R() < .5 ? '#000' : '#fff'; if (st.cloth) g.fillRect(cx, cy + k * CH / 90, CW, 1); else g.fillRect(cx, cy + R() * CH, CW, 1 + R() * 2); } g.globalAlpha = 1;   // weave / wood grain
    if (st.border) { g.strokeStyle = st.border; g.lineWidth = 9; g.strokeRect(cx + 9, cy + 9, CW - 18, CH - 18); g.lineWidth = 2; g.strokeRect(cx + 22, cy + 22, CW - 44, CH - 44); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = st.fg; if (st.shadow !== false) { g.shadowColor = st.shadow || 'rgba(0,0,0,.65)'; g.shadowBlur = 5; g.shadowOffsetY = 2; }
    if (st.v) { g.translate(cx + CW / 2, cy + CH / 2); g.rotate(-PI / 2); const sq = st.squash || 1, fs = Math.min(150, 330 / n / sq), sp = Math.min(fs * 1.05, 354 / n / sq); g.scale(1, sq); g.font = font(fs); for (let k = 0; k < t.length; k++) g.fillText(t[k], 0, (k - (n - 1) / 2) * sp + 6); }
    else if (st.sq) { g.translate(cx + CW / 2, cy + CH / 2); g.scale(1.9, 1); g.font = font(147); g.fillText(t[0] || '', 0, 5); }
    else { const fs = Math.min(126, 315 / n), sp = Math.min(fs * 1.08, 324 / n); g.font = font(fs); for (let k = 0; k < t.length; k++) g.fillText(t[k], cx + CW / 2 + (k - (n - 1) / 2) * sp, cy + CH / 2 + 5); }
    g.restore();
    if (!st.cloth) { g.globalAlpha = .5; for (let k = 0; k < 60; k++) { g.fillStyle = st.bg; g.fillRect(cx + R() * CW, cy + R() * CH, 1 + R() * 5, 1 + R() * 2); } g.globalAlpha = 1; }   // flaked gilding
  });
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, XX.aniso(4)); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); tex = t;
}

const K = TK.kit = {
  sub, toW, V, Q, TRI, face, box, lathe, latheN, smoothProf, cyl, sweep, tube, band, polyTop, sheet, cloth, rock, tiles, roofPlane, ridge, roofSkirt, hipRoof, xieshan, chiwen, hangLantern, lanternMesh, stoneLantern, balustrade, stepsBlock, banner, latticeWalls,
  rectPoly, ngon, polyInfo, offsetPoly, beginChunk, endChunk, fine, coarse, flush, style, col, mat, emis(e) { cE = clamp(e, 0, 1) * 255; }, ao(a) { cAO = a; }, setEmis(e) { cE = clamp(e, 0, 255); }, setP(a, b) { if (a !== undefined) cP1 = clamp(a, 0, 255); if (b !== undefined) cP2 = clamp(b, 0, 255); },
  setExt(a, b) { ext(a || 0, b || 0); }, seed, solidMode(m) { const s = sol; sol = m; return s; }, colCircle, colBox, gRamp, gBox, gCirc, light, blob, plaqueTry, plaqueId: (n, s) => Math.max(plaqueTry(n, s), 0), plaqueCount: () => PL.length, C: AK.C, M, H: AK.H, rnd, chunks: TK.chunks, direct(on) { deferOff = on ? 1 : 0; },   // direct: near relief straight into the open chunk (things that are switched on and off as one)
  groundTarget: AK.groundTarget, groundEval: AK.groundEval, colTag: AK.colTag, noPool: AK.noPool, lastChunk: n => { const c = TK.chunks[TK.chunks.length - 1]; return c && c.name === n ? c : null; },
  get nv() { return nv; }, get ni() { return ni; }, get T() { return T; }, get inLod() { return !!deferOff; }
};
Object.assign(TK, { _step: stepNear, _buf: () => ({ F, B8, I8, IX, SI, nv, ni, ns }), _free() { F = B8 = I8 = U16 = IX = SI = null; }, atlas, tex: () => tex, VSZ, SOFT });
