// 08-cliff-core.js — shape of the cliffs. window.XT_CLIFF() returns { init(world), chunk(lod, ix, iz), field(x, y, z) }.
// Pure function without outside references: its source also runs inside a Web Worker (31-cliff.js). The height field stays the truth for
// movement; on walls steeper than any walkable slope a skin of rock is grown OUTWARD from it (0 … ~4 m): beds with ledges and undercuts,
// joint-bounded columns, solution flutes, chimneys. Near ground somebody can stand on (foot, rim, ledges, paths) it lies flat on the wall.
window.XT_CLIFF = function XTC() {
  'use strict';
  const fl = Math.floor, mn = Math.min, mx = Math.max, ab = Math.abs, sq = Math.sqrt;
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  // ---- noise (integer lattice hashes in a table)
  const PT = new Uint8Array(1024), PV = new Float32Array(256); { let s = 90211; const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; for (let i = 0; i < 256; i++) PT[i] = i; for (let i = 255; i > 0; i--) { const j = fl(r() * (i + 1)), t = PT[i]; PT[i] = PT[j]; PT[j] = t; } for (let i = 0; i < 768; i++) PT[256 + i] = PT[i & 255]; for (let i = 0; i < 256; i++) PV[i] = i / 255; }
  const h2 = (i, j) => PV[PT[PT[i & 255] + (j & 255)]], h2b = (i, j) => PV[PT[PT[(i + 113) & 255] + ((j + 57) & 255)]];
  function n2(x, y) { const i = fl(x), j = fl(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = PT[i & 255], b = PT[(i + 1) & 255], J = j & 255, K = (j + 1) & 255; const p = PV[PT[a + J]], q = PV[PT[b + J]], r = PV[PT[a + K]], s = PV[PT[b + K]]; return mix(mix(p, q, u), mix(r, s, u), v); }
  function n3(x, y, z) {
    const i = fl(x), j = fl(y), k = fl(z); let u = x - i, v = y - j, w = z - k; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
    const I0 = PT[i & 255], I1 = PT[(i + 1) & 255], J = j & 255, J1 = (j + 1) & 255, K = k & 255, K1 = (k + 1) & 255, a = PT[I0 + J], b = PT[I1 + J], c = PT[I0 + J1], d = PT[I1 + J1];
    return mix(mix(mix(PV[PT[a + K]], PV[PT[b + K]], u), mix(PV[PT[c + K]], PV[PT[d + K]], u), v), mix(mix(PV[PT[a + K1]], PV[PT[b + K1]], u), mix(PV[PT[c + K1]], PV[PT[d + K1]], u), v), w);
  }
  // ---- world
  let W = null, N, C, HF, H, OX, OZ, WS, WL, REL, EX, ET, HM, HW, PD, FLOOR, SPK = [];
  // o: {H, N, cell, half, ox, oz, floor, soft: 0..1 (1 = keep the wall flat here), top: height up to which soft holds, paths: Uint8Array (1 = walked on, any slope), holes: [[x0, x1, y1, z0, z1]] no skin below y1}
  function init(o) { for (const g = initG(o); !g.next().done;); }
  function* initG(o) {   // in steps
    W = o; H = o.H; N = o.N; C = o.cell; HF = o.half; OX = o.ox; OZ = o.oz; FLOOR = o.floor; EX = o.soft; ET = o.top; const n = N * N, G = new Float32Array(n), walk = new Uint8Array(n); REL = new Float32Array(n); HM = Float32Array.from(H);
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const k = j * N + i, gx = mx(ab(H[k + 1] - H[k]), ab(H[k] - H[k - 1])) / C, gz = mx(ab(H[k + N] - H[k]), ab(H[k] - H[k - N])) / C; G[k] = mx(gx, gz);
      const lx = mn(ab(H[k + 1] - H[k]), ab(H[k] - H[k - 1])) / C, lz = mn(ab(H[k + N] - H[k]), ab(H[k] - H[k - N])) / C; walk[k] = (lx * lx + lz * lz < 1.9 && H[k] > FLOOR) || o.paths[k] ? 1 : 0;
    }
    PD = new Float32Array(n); for (let j = 3; j < N - 3; j++) for (let i = 3; i < N - 3; i++) if (o.paths[j * N + i]) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) PD[(j + b) * N + i + a] = 1;
    // walkable heights within 6 m of every node near a wall, merged when closer than 1.5 m, nearest three kept
    WS = new Int32Array(n); const L = [0, 0]; const near = new Uint8Array(n), R = 3;
    for (let j = 4; j < N - 4; j++) for (let i = 4; i < N - 4; i++) if (G[j * N + i] > 1.3) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) near[(j + b) * N + i + a] = 1;
    for (let j = 4; j < N - 4; j++) for (let i = 4; i < N - 4; i++) {
      if (i === 4 && !(j & 31)) yield;
      const k = j * N + i; if (!near[k]) continue; const hs = []; let lo = 1e9, hi = -1e9;
      for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const q = k + b * N + a, h = H[q]; if (h < lo) lo = h; if (h > hi) hi = h; const d2 = a * a + b * b; if (!walk[q] || d2 > R * R + 1) continue; const d = sq(d2) * C; let f = 0; for (const e of hs) if (ab(e[0] - h) < 1.5) { f = 1; if (d < e[1]) { e[1] = d; e[0] = h; } break; } if (!f) hs.push([h, d]); }
      let top = -1e9; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (a * a + b * b < 6) top = mx(top, H[k + b * N + a] - 1.2 * sq(a * a + b * b)); HM[k] = top;                      // rock never grows above the highest ground within 4 m, and stays lower the further out it stands: no fins along a rim
      REL[k] = hi - lo; if (!hs.length) continue; hs.sort((a, b) => a[1] - b[1]); const m = mn(hs.length, 4); WS[k] = L.length; L.push(m); for (let q = 0; q < m; q++) L.push(hs[q][0], hs[q][1]);
    }
    WL = Float32Array.from(L);
    // needles one node thick fall through the meshes of the coarse levels: a list of them
    yield; SPK = []; for (let j = 5; j < N - 5; j++) for (let i = 5; i < N - 5; i++) { const k = j * N + i, h = H[k]; let q = 0; if (h > FLOOR) for (const d of [1, N, N + 1, N - 1]) if (h - mx(H[k - d], H[k + d]) > 6) q++; if (q > 2) SPK.push(OX - HF + i * C, OZ - HF + j * C, h); }
    // a wall that runs askew over the 2 m grid is a row of equal folds: a blurred copy of the heights says where the wall would run without them
    HW = Float32Array.from(H); let B = new Float32Array(n); for (let q = 0; q < 8; q++) { yield; const d = q & 1 ? N : 1; B.set(HW); for (let k = N; k < n - N; k++) B[k] = .25 * (HW[k - d] + HW[k + d]) + .5 * HW[k]; const t = HW; HW = B; B = t; }
  }
  const gi = (x, o) => mn(mx((x - o + HF) / C, 0), N - 1.001);
  function hB(x, z) { const tx = gi(x, OX), tz = gi(z, OZ), i = fl(tx), j = fl(tz), u = tx - i, v = tz - j, k = j * N + i; return mix(mix(H[k], H[k + 1], u), mix(H[k + N], H[k + N + 1], u), v); }
  const sp = new Float64Array(3);
  function hS(x, z) {   // quadratic B-spline: value and gradient in sp
    const tx = mn(mx(gi(x, OX), 1), N - 2.001), tz = mn(mx(gi(z, OZ), 1), N - 2.001), i = fl(tx + .5), j = fl(tz + .5), f = tx - i, g = tz - j, a0 = .5 * (.5 - f) * (.5 - f), a1 = .75 - f * f, a2 = .5 * (.5 + f) * (.5 + f), b0 = .5 * (.5 - g) * (.5 - g), b1 = .75 - g * g, b2 = .5 * (.5 + g) * (.5 + g);
    let k = (j - 1) * N + i; const r0 = a0 * H[k - 1] + a1 * H[k] + a2 * H[k + 1], s0 = (f - .5) * H[k - 1] - 2 * f * H[k] + (.5 + f) * H[k + 1]; k += N; const r1 = a0 * H[k - 1] + a1 * H[k] + a2 * H[k + 1], s1 = (f - .5) * H[k - 1] - 2 * f * H[k] + (.5 + f) * H[k + 1]; k += N;
    const r2 = a0 * H[k - 1] + a1 * H[k] + a2 * H[k + 1], s2 = (f - .5) * H[k - 1] - 2 * f * H[k] + (.5 + f) * H[k + 1];
    sp[0] = b0 * r0 + b1 * r1 + b2 * r2; sp[1] = (b0 * s0 + b1 * s1 + b2 * s2) / C; sp[2] = ((g - .5) * r0 - 2 * g * r1 + (.5 + g) * r2) / C; return sp[0];
  }
  // everything of a column that does not depend on y
  function col(x, z, c) {
    const s = hS(x, z), gx = sp[1], gz = sp[2], g = sq(gx * gx + gz * gz), tx = gi(x, OX), tz = gi(z, OZ), i = fl(tx), j = fl(tz), u = tx - i, v = tz - j, k = j * N + i;
    c.x = x; c.z = z; c.hb = hB(x, z); c.hs = s; c.g = g; c.ny = 1 / sq(1 + g * g); c.gx = gx / (g + 1e-6); c.gz = gz / (g + 1e-6);
    { const bx = mix(H[k + 1] - H[k], H[k + N + 1] - H[k + N], v) / C, bz = mix(H[k + N] - H[k], H[k + N + 1] - H[k + 1], u) / C, b = sq(bx * bx + bz * bz); c.nb = 1 / sq(1 + b * b); c.Mb = ss(1.5, 2.3, b); }   // the same for the ground feet really stand on
    c.M = ss(1.5, 2.3, g); const w = c.w || (c.w = [0, 0, 0, 0]), q = c.q || (c.q = [0, 0, 0, 0]); w[0] = (1 - u) * (1 - v); w[1] = u * (1 - v); w[2] = (1 - u) * v; w[3] = u * v; q[0] = k; q[1] = k + 1; q[2] = k + N; q[3] = k + N + 1; let r = 0, e = 0, m = 0, pd = 0, et = -1e9, hw = 0; for (let a = 0; a < 4; a++) { hw += w[a] * HW[q[a]]; r += w[a] * REL[q[a]]; e += w[a] * EX[q[a]]; m += w[a] * HM[q[a]]; pd += w[a] * PD[q[a]]; if (EX[q[a]] > 0) et = mx(et, ET[q[a]]); } c.rel = r; c.ex = c.ey = e; c.et = et; c.hm = m; c.hw = hw; c.in = null; c.lo = c.hi = 0; c.sp = -1e9; c.win = -1; c.rl = 0;
    { const b = HF - mx(ab(x - OX), ab(z - OZ)); if (b < 17) { const t = ss(9, 17, b); c.M *= t; c.Mb *= t; } }                          // the grid ends here
    c.amp = mix(1.1, 4.1, ss(9, 46, r)) * c.M;
    // plan pattern: joint-bounded columns (voronoi), warped
    const wx = x + 15 * (n2(x * .026, z * .026) - .5) + 2 * n2(x * .19, z * .19 + 9), wz = z + 15 * (n2(x * .026 + 31, z * .026 + 7) - .5) + 2 * n2(x * .19 + 17, z * .19), S = 8.5,   // the slow warp makes slim and broad columns side by side
      X = wx / S, Z = wz / S, I = fl(X), J = fl(Z); let d1 = 9, d2 = 9, a1 = 0, b1 = 0, dx1 = 0, dz1 = 0, dx2 = 0, dz2 = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const ddx = I + a + .12 + .76 * h2(I + a, J + b) - X, ddz = J + b + .12 + .76 * h2b(I + a, J + b) - Z, d = ddx * ddx + ddz * ddz; if (d < d1) { d2 = d1; dx2 = dx1; dz2 = dz1; d1 = d; a1 = I + a; b1 = J + b; dx1 = ddx; dz1 = ddz; } else if (d < d2) { d2 = d; dx2 = ddx; dz2 = ddz; } }
    c.jx = wx + 1.1 * n2(x * .45, z * .45); c.jz = wz + 1.1 * n2(x * .45 + 5, z * .45 + 3); c.ca = a1; c.cb = b1; c.ce = (d2 - d1) * .5 / sq((dx2 - dx1) * (dx2 - dx1) + (dz2 - dz1) * (dz2 - dz1) + 1e-6) * S; c.ch = h2(a1 + 7, b1 + 3); c.bh = h2(fl((a1 + (b1 & 1)) / 3), fl(b1 / 3) + 60);   // bh: buttress, several columns that stand out or back together
    c.bw = 7 * n2(x * .018 + 3, z * .018) + 1.6 * n2(x * .085, z * .085) + (x * .06 + z * .035);                                         // dip and folding of the beds
    const th = x * -c.gz + z * c.gx; c.fx = x * .34 + 40 + n2(x * .3, z * .3) * .7; c.fz = z * .34; c.bg = n2(x * .021 + 50, z * .021 + 8);
    // rims nobody walks along on purpose break up: single blocks stand out by up to 3 m, their tops a little lower than the turf
    { const sx = fl(c.jx * .37 + c.ch * 3), sz = fl(c.jz * .37), k = h2(sx + 5, sz + 71), o = 1 - ss(0, .5, pd); c.lb = o <= 0 ? 0 : o * (.10 + 1.1 * ss(.35, .75, c.ch) + 1.35 * ss(.40, .85, k)) * (.6 + .7 * n2(x * .13 + 7, z * .13)); c.ld = .10 + .95 * h2(sx + 31, sz + 9); }
    return c;
  }
  let oCav = 0, oTone = 0, oD = 0, oR = 0, kR = 1, kF = 1;   // kR, kF: flutes / small lumps, faded where the voxels are too coarse for them
  function amp(c, y) {   // 0 beside walkable ground … 1 on open walls. c.rl: how much of a broken block hangs on the rim here
    // soft ends a few metres above the building it protects: the rock over a stair or a roof is free again
    let A = 0, L = 0; c.ey = c.ex > 0 ? c.ex * (1 - ss(c.et + 1, c.et + 6, y)) : 0; const lb = c.lb, d0 = c.ld; for (let a = 0; a < 4; a++) { const s = WS[c.q[a]]; let t = 1, l = 0; if (s) for (let m = WL[s], p = s + 1; m > 0; m--, p += 2) { const e = y - WL[p], far = WL[p + 1]; t = mn(t, e > 0 ? ss(1.6, 7.5, e + far * .35) : ss(.9, 5, -e + far * .3)); if (lb > 0 && e < 0 && e > -7) l = mx(l, ss(d0, d0 + .45, -e) * (1 - ss(2 + 3 * d0, 7, -e)) * (1 - ss(3, 5.6, far))); } A += c.w[a] * t; L += c.w[a] * l; } c.rl = L; return A;
  }
  function disp(c, y, A) {
    const rim = c.rl * c.lb * (1 - ss(0, .4, c.ey));
    const yb = y + c.bw, P = 6.2, r = yb / P, b0 = fl(r), sh = h2(b0, 11) * .5, b = r - b0 < sh ? b0 - 1 : b0, t0 = b === b0 ? b0 + sh : b0 - 1 + h2(b0 - 1, 11) * .5, t1 = b === b0 ? b0 + 1 + h2(b0 + 1, 11) * .5 : b0 + sh, len = (t1 - t0) * P, t = (yb - t0 * P) / len;
    const bh = h2(b, 23), jog = h2(c.ca * 3 + fl(b / (2 + 2 * c.ch)), c.cb * 5 + 1), foot = (yb - t0 * P);                                    // block of this column between two bedding planes
    const lat = n2(c.x * .055 + b * 7.3, c.z * .055 + b * 3.1), prot = (bh * .55 + jog * .45) * (.35 + 1.3 * lat);
    const nt = 1 - ss(0, .55 + .5 * bh, foot), top = ss(0, 1.3, (1 - t) * len), crk = 1 - ss(.05, .75 + 1.1 * h2(c.ca + 1, c.cb), c.ce), wide = ss(.55, .95, h2(c.ca + 19, c.cb + 4)) * (1 - ss(.3, 1.8, c.ce));
    const f1 = n3(c.x * .16, y * .10, c.z * .16), f2 = n3(c.fx, y * .11, c.fz), f3 = n3(c.x * 1.35 + 9, y * .42, c.z * 1.35), fl2 = 1 - ab(f2 * 2 - 1), rib = fl2 * fl2 * fl2 * ss(.3, .7, c.bg + (f1 - .5) * .6) * kR;
    // tiers: every twenty metres or so the wall steps back above a ledge; single slanted fractures cut through columns and beds
    const ty = (y + c.bw * 1.4 + (c.bh - .5) * 13) / 21, tb = fl(ty), tq = ss(.30, .55, n2(c.x * .042 + tb * 5.1, c.z * .042 + tb * 2.3)), tp = (ss(0, .30, ty - tb) - .62) * tq, tn = (1 - ss(0, .05, ty - tb)) * tq;
    const fu = (c.x * .62 + c.z * .47 + y * (c.bg > .5 ? .34 : -.27)) / 27 + .35 * n2(c.x * .06, c.z * .06 + 4), fw = fl(fu), fa = ab(fu - fw - .5) * 27, frc = h2(fw, 91) > .42 ? 1 - ss(.15, .85, fa) : 0;
    // spalled blocks: thin beds broken by joints about two metres apart, each a little further out or in than its neighbour; massive rock between such zones
    let blk = 0, gap = 0; if (kF > 0) { const v = yb * .62 + n2(c.x * .3, c.z * .3) * .5, sb = fl(v), ju = c.jx * (.36 + .3 * h2(sb, 5)) + sb * .37, jv = c.jz * (.36 + .3 * h2(sb, 6)) + sb * .71, ho = h2(fl(ju) + sb * 13, fl(jv) + sb * 5), z = ss(.34, .56, n3(c.x * .05 + 3, y * .045, c.z * .05 + 8)); blk = (ho - .5) * (.15 + .20 * z) * kF; gap = (1 - ss(.0, .13, v - sb)) * (.3 + .7 * z) * kF; }
    let s = .10 + blk - .045 * gap + .34 * prot + .30 * f1 + .16 * jog - .15 * nt * (.4 + bh) + .05 * top - .30 * crk - .34 * wide - .15 * rib + .11 * (f3 - .5) * kF + .30 * tp + .34 * (c.bh - .5) - .26 * frc;
    s = s < 0 ? s * .2 : s; if (s < .02) s = .02;
    oCav = cl(crk * .75 + frc * .7 + tn * .4 + nt * .65 + wide * .5 + rib * .55 + (.45 - f1) * .5 + gap * .28 - blk * 1.2); oTone = h2(b, 41);
    const small = .16 * (f3 * .5 + (1 - nt) * .3 + (1 - crk) * .2) - .02 * rib;                                                            // what is left where people pass: a hand's breadth
    return mix(-.30, .035 + small * (.45 + .55 * A) + c.amp * (1 - c.ey) * A * s + rim, mix(c.Mb, c.M, A * (1 - c.ey)));
  }
  // signed distance-like value: < 0 rock
  function f0(c, y, A) { const m = c.M * A * (1 - c.ey), h = mix(c.hb, c.hs, m); const ny = mix(c.nb, c.ny, m); oD = oR = (y - h) * ny; if (oD > 0 && m > 0) oD = mix(oD, mn(oD, mx((y - c.hw) * ny, oD - 1.5)), m); return mx(oD - disp(c, y, A), (y - c.hm) * .8); }
  // … and only where rock carries it: every step of the way back to the wall has to be rock too, otherwise a slab would hang in the air beyond a cleft
  let P = [], pn = 0; const neu = () => pn < P.length ? P[pn++] : P[pn++] = {};   // column records are used again from chunk to chunk
  const SO = [.5, 1, 1.6, 2.4, 3.3, 4.3];
  function f(c, y, A) {
    let v = f0(c, y, A); c.win = -1; if (v > .35 || oR < .6) return v; const a = oCav, b = oTone, L = c.in || (c.in = [null, null, null, null, null, null]);
    for (let k = 0; k < 6; k++) { const i = L[k] || (L[k] = col(c.x + c.gx * SO[k], c.z + c.gz * SO[k], neu())); if (y < mn(i.hs, i.hb)) break; const w = f0(i, y, amp(i, y)); if (w > v) { v = w; c.win = k; if (v > .35) break; } }
    oCav = a; oTone = b; return v;
  }
  const I1 = {};
  function fk(c, y, A, k) { let v = f0(c, y, A); if (k >= 0) { col(c.x + c.gx * SO[k], c.z + c.gz * SO[k], I1); v = mx(v, f0(I1, y, amp(I1, y))); } return v; }   // the same beside a point whose bearing step k is known
  const FC = {};
  function field(x, y, z) { pn = 0; kR = kF = 1; if (!W || ab(x - OX) > HF - 9 || ab(z - OZ) > HF - 9) return 9; col(x, z, FC); if (FC.M < .05) return 9; return f(FC, y, amp(FC, y)); }

  // surface nets over one square of the plan. lod 0..3: voxel .5 1 2 4 m, 32 voxels a side
  const NV = 32, VX = [.5, 1, 2, 4];
  // the samples of a column worth looking at; at the coarse levels also the needle that stands in its square
  function span(c, lod, s) {
    const a = mn(c.hb, c.hs), b = mx(c.hb, c.hs), d = .3 + c.amp * 1.05 + mx(c.lb, 1.5 * c.M); c.lo = fl(mx((a - .4 / c.ny) / s - 1, FLOOR / s)); c.hi = mx(c.lo, fl((b + d / c.ny) / s) + 2);
    if (lod > 1) for (let q = 0; q < SPK.length; q += 3) if (fl((SPK[q] - c.x) / s + .5) === 0 && fl((SPK[q + 1] - c.z) / s + .5) === 0) { c.sp = mx(c.sp, SPK[q + 2]); c.hi = mx(c.hi, fl(c.sp / s) + 1); }
    return c;
  }
  // … and there the bare ground between two samples must not look out of its skin
  function fv(c, y, lod, s) { y *= s; const v = f(c, y, amp(c, y)); return lod > 1 && (y < c.sp || (c.M > .5 && y < c.hb - .5)) ? mn(v, -.3 * s) : v; }
  function tidy(lod, n, s, x0, z0, cs, lo, hi, of, F) {
    // crumbs: a handful of rock samples (12 to 70, about the same size at every level) that touch nothing else would show as pebbles hovering before the wall. Neighbours beyond the edge are asked for, so both chunks decide alike
    const cap = [210, 120, 36, 36][lod], S1 = new Uint8Array(F.length), id = (a, b, h) => (b + 9) * 64 * 4096 + (a + 9) * 4096 + h + 600, far = {}, V6 = [1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1]; const rock = (i, j, y) => { if (i >= 0 && j >= 0 && i < n && j < n) { const k = j * n + i, p = y - lo[k]; return y < lo[k] || (y <= hi[k] && F[of[k] + p] < 0); } const q = i + ',' + j, c = far[q] || (far[q] = span(col(x0 + i * s, z0 + j * s, neu()), lod, s)); return y < c.lo || (y <= c.hi && fv(c, y, lod, s) < 0); };
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, c = cs[k]; for (let y = mx(lo[k], fl(mn(c.hb, c.hs) / s)); y <= hi[k]; y++) {
        const p = of[k] + y - lo[k]; if (F[p] >= 0) continue; if (y - 1 < lo[k] || S1[p - 1] || (i && y >= lo[k - 1] && y <= hi[k - 1] && S1[of[k - 1] + y - lo[k - 1]]) || (j && y >= lo[k - n] && y <= hi[k - n] && S1[of[k - n] + y - lo[k - n]])) S1[p] = 1; if (S1[p]) continue; const L = [i, j, y], in1 = new Set([id(i, j, y)]); let ok = false;
        for (let q = 0; q < L.length && !ok; q += 3) for (let e = 0; e < 18; e += 3) { const a = L[q] + V6[e], b = L[q + 1] + V6[e + 1], h = L[q + 2] + V6[e + 2], d = id(a, b, h); if (in1.has(d) || !rock(a, b, h)) continue; if (L.length >= cap) { ok = true; break; } in1.add(d); L.push(a, b, h); }
        if (ok) S1[p] = 1; for (let q = 0; q < L.length; q += 3) { const a = L[q], b = L[q + 1]; if (a < 0 || b < 0 || a >= n || b >= n) continue; const t = b * n + a, h = L[q + 2]; if (h >= lo[t] && h <= hi[t]) if (ok) S1[of[t] + h - lo[t]] = 1; else F[of[t] + h - lo[t]] = s * .2; } } }
      // then what one voxel cannot show: spurs that hang on by one side go, and at the coarse levels slits one voxel wide are closed
      const E = new Uint8Array(F.length); for (let p = 0; p < F.length; p++) E[p] = F[p] < 0 ? 1 : 0; const R = (i, j, y) => { if (i < 0 || j < 0 || i >= n || j >= n) return rock(i, j, y) ? 1 : 0; const k = j * n + i; return y < lo[k] ? 1 : y > hi[k] ? 0 : E[of[k] + y - lo[k]]; };
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, c = cs[k]; if (c.M < .05) continue; for (let y = mx(lo[k], fl(mx(c.hb, c.hs) / s) + (lod > 1 ? 0 : 1)), p = of[k] + y - lo[k]; y <= hi[k]; y++, p++) {
        if (E[p]) { if (c.sp > 0 || (y > lo[k] && E[p - 1] && y < hi[k] && E[p + 1])) continue; if (R(i - 1, j, y) + R(i + 1, j, y) + R(i, j - 1, y) + R(i, j + 1, y) + R(i, j, y - 1) + R(i, j, y + 1) < 2) F[p] = s * .2; }
        else if (lod > 1 && F[p] < 5 && ((R(i - 1, j, y) && R(i + 1, j, y)) || (R(i, j - 1, y) && R(i, j + 1, y)))) F[p] = -.2 * s; } }
  }
  // samples sit half a voxel off, so the outermost vertices lie on the border of the square and squares of different levels meet without a slit
  function chunk(lod, ix, iz) { pn = 0;
    const s = VX[lod], n = NV + 2; kR = lod > 2 ? .25 : 1; kF = lod > 2 ? 0 : lod > 1 ? .6 : 1; const x0 = OX - HF + (ix * NV - .5) * s, z0 = OZ - HF + (iz * NV - .5) * s, cs = new Array(n * n); let any = false;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + i * s, z = z0 + j * s; const c = col(x, z, neu()); cs[j * n + i] = c; if (c.M > .02 && mx(c.hb, c.hm) > FLOOR) any = true; }
    if (!any) return null;
    const lo = new Int32Array(n * n), hi = new Int32Array(n * n), of = new Int32Array(n * n); let tot = 0;
    for (let k = 0; k < n * n; k++) { const c = span(cs[k], lod, s); lo[k] = c.lo; hi[k] = c.hi; of[k] = tot; tot += hi[k] - lo[k] + 1; }
    const F = new Float32Array(tot);
    for (let k = 0; k < n * n; k++) { const c = cs[k]; for (let y = lo[k], p = of[k]; y <= hi[k]; y++, p++) F[p] = fv(c, y, lod, s); }
    tidy(lod, n, s, x0, z0, cs, lo, hi, of, F);
    const at = (k, y) => y < lo[k] ? -1 : y > hi[k] ? 1 : F[of[k] + y - lo[k]];
    const m = n - 1, BD = [], V = [], K = new Array(m * m), VC = [], Q = [], cell = new Float64Array(8), c8 = [0, 1, n, n + 1];
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      const k = j * n + i; let a = 1e9, b = -1e9; for (const q of c8) { a = mn(a, lo[k + q]); b = mx(b, hi[k + q]); } const map = new Int32Array(b - a + 2).fill(-1); K[j * m + i] = [a - 1, map];
      for (let y = a - 1; y <= b; y++) {
        let ms = 0; for (let q = 0; q < 8; q++) { const v = cell[q] = at(k + c8[q & 3], y + (q >> 2)); if (v < 0) ms |= 1 << q; } if (!ms || ms === 255) continue;
        let px = 0, py = 0, pz = 0, e = 0; const ed = (p, q, ax) => { const A = cell[p], B = cell[q]; if ((A < 0) === (B < 0)) return; const t = A / (A - B); e++; px += (p & 1) + (ax === 0 ? t : 0); pz += ((p >> 1) & 1) + (ax === 1 ? t : 0); py += (p >> 2) + (ax === 2 ? t : 0); };
        ed(0, 1, 0); ed(2, 3, 0); ed(4, 5, 0); ed(6, 7, 0); ed(0, 2, 1); ed(1, 3, 1); ed(4, 6, 1); ed(5, 7, 1); ed(0, 4, 2); ed(1, 5, 2); ed(2, 6, 2); ed(3, 7, 2);
        map[y - a + 1] = V.length / 3; V.push(x0 + (i + px / e) * s, (y + py / e) * s, z0 + (j + pz / e) * s); BD.push((i === 0 ? 1 : i === m - 1 ? 2 : 0) | (j === 0 ? 4 : j === m - 1 ? 8 : 0));
      }
    }
    if (!V.length) return null;
    const vi = (i, j, y) => { const e = K[j * m + i], q = y - e[0]; return q < 0 || q >= e[1].length ? -1 : e[1][q]; };
    const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? Q.push(a, c, b, b, c, d) : Q.push(a, b, c, b, d, c); };
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
      const k = j * n + i, a = mn(lo[k], lo[k + 1], lo[k + n]) - 1, b = mx(hi[k], hi[k + 1], hi[k + n]) + 1;
      for (let y = a; y <= b; y++) {
        const o = at(k, y) < 0, X = at(k + 1, y) < 0, Z = at(k + n, y) < 0, Y = at(k, y + 1) < 0;
        if (o !== X) quad(vi(i, j - 1, y - 1), vi(i, j, y - 1), vi(i, j - 1, y), vi(i, j, y), o);
        if (o !== Z) quad(vi(i - 1, j, y - 1), vi(i, j, y - 1), vi(i - 1, j, y), vi(i, j, y), !o);
        if (o !== Y) quad(vi(i - 1, j - 1, y), vi(i, j - 1, y), vi(i - 1, j, y), vi(i, j, y), o);
      }
    }
    // attributes; triangles whose corners all lie under the ground are dropped
    const nv = V.length / 3, nd = new Uint8Array(nv), U = new Uint8Array(nv * 8), I8 = new Int8Array(U.buffer), e = mx(.22, s * .3), cc = {}, c2 = {}; const pl = [], p0 = pn; let y0 = 1e9, y1 = -1e9;
    for (let v = 0; v < nv; v++) {
      const x = V[v * 3], y = V[v * 3 + 1], z = V[v * 3 + 2]; pn = p0; col(x, z, cc); const A = amp(cc, y); nd[v] = (cc.M > .14 || y > cc.hb + .35) && y > FLOOR + 2 ? 1 : 0; if (!nd[v]) continue; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (W.holes) { let q = false; for (const h of W.holes) if (x > h[0] && x < h[1] && y < h[2] && z > h[3] && z < h[4]) q = true; if (q) { nd[v] = 0; continue; } }   // 洞口：不長岩皮
      const v0 = f(cc, y, A), cav = oCav, tone = oTone; const bk = cc.win, rl = cc.rl, ey = cc.ey; let gy = fk(cc, y + e, cc.lb > 0 ? amp(cc, y + e) : A, bk) - v0; col(x + e, z, c2); c2.rl = rl; c2.ey = ey; let gx = fk(c2, y, A, bk) - v0; col(x, z + e, c2); c2.rl = rl; c2.ey = ey; let gz = fk(c2, y, A, bk) - v0; const l = sq(gx * gx + gy * gy + gz * gz) + 1e-9; gx /= l; gy /= l; gz /= l;
      // openness: how much air there is a little outside and above
      const q = 1.1; col(x + gx * q, z + gz * q, c2); c2.ey = ey; const o1 = f0(c2, y + gy * q + .5, A) / q; col(x + gx * 2.6, z + gz * 2.6, c2); c2.ey = ey; const o2 = f0(c2, y + gy * 2.6 + 1.6, A) / 3; const ao = cl(.28 + .42 * cl(o1) + .36 * cl(o2));
      const o = v * 8; I8[o] = gx * 127; I8[o + 1] = gy * 127; I8[o + 2] = gz * 127; I8[o + 3] = ao * 127; U[o + 4] = cl(cav) * 255; U[o + 5] = cl(ss(.45, .8, gy) * (1 - cav * .5)) * 255; U[o + 6] = tone * 255; U[o + 7] = A * 255;
      if (lod === 2 && gy > .52 && A > .25 && ao > .35) { const r = h2(fl(x * 3.1), fl(z * 3.7 + y)); if (r < .62) pl.push(x, y, z, gx, gy, gz, r / .62); } else if (lod === 2 && A > .5 && gy > -.15 && cav > .45) { const r = h2(fl(x * 2.3 + y), fl(z * 2.9)); if (r < .05) pl.push(x, y, z, gx, gy, gz, 2 + r * 20); }
    }
    const I = [], HM8 = []; for (let t = 0; t < Q.length; t += 3) if (nd[Q[t]] || nd[Q[t + 1]] || nd[Q[t + 2]]) I.push(Q[t], Q[t + 1], Q[t + 2]); if (!I.length) return null;
    // a hem along the border, folded into the rock: beside a square of another level the two surfaces do not quite meet
    { const ed = new Map(); for (let t = 0; t < I.length; t += 3) for (let q = 0; q < 3; q++) { const a = I[t + q], b = I[t + (q + 1) % 3]; if (!(BD[a] & BD[b])) continue; const k = a < b ? a * 1e6 + b : b * 1e6 + a; if (ed.has(k)) ed.set(k, null); else ed.set(k, [a, b]); }
      const hem = {}, h = v => { if (hem[v] === undefined) { hem[v] = V.length / 3; const o = v * 8, l = s * .9 / 127; V.push(V[v * 3] - I8[o] * l, V[v * 3 + 1], V[v * 3 + 2] - I8[o + 2] * l); HM8.push(v); } return hem[v]; };
      for (const e of ed.values()) if (e && nd[e[0]] && nd[e[1]]) { const a = h(e[0]), b = h(e[1]); I.push(e[1], e[0], a, e[1], a, b); } }
    const re = new Int32Array(V.length / 3).fill(-1), D = []; let c = 0; for (let t = 0; t < I.length; t++) { const v = I[t]; if (re[v] < 0) { re[v] = c++; D.push(v); } I[t] = re[v]; }
    const buf = new ArrayBuffer(c * 20), f32 = new Float32Array(buf), u8 = new Uint8Array(buf); for (let q = 0; q < c; q++) { const v = D[q]; f32[q * 5] = V[v * 3]; f32[q * 5 + 1] = V[v * 3 + 1]; f32[q * 5 + 2] = V[v * 3 + 2]; const w = v < nv ? v : HM8[v - nv]; if (nd[w]) u8.set(U.subarray(w * 8, w * 8 + 8), q * 20 + 12); else { u8[q * 20 + 13] = 127; u8[q * 20 + 15] = 100; } }
    return { v: buf, i: c > 65535 ? new Uint32Array(I) : new Uint16Array(I), nv: c, y0, y1, pl: pl.length ? new Float32Array(pl) : null };
  }
  return { init, initG, chunk, field, col, amp, disp, n2, n3 };
};
