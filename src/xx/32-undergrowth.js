// 32-undergrowth.js — plants and small things on the forest floor, in meadows and along the water (docs/modules/undergrowth.md)
//   1. meshes: every species is modelled here from leaves, stems and stones, twice (near / far); nothing is loaded
//   2. placement: a pure function of the position (cells of 8 m for tall plants, 4 m for small things), built a few cells per frame and cached:
//      terrain mask, slope, shade, moisture, distance to roads, water, trees and rocks; never on paving, floors, buildings, fields or in reach of an interactable
//   3. drawing: per frame the visible cells are copied into one instance buffer; one draw per species and level of detail
// Works in both worlds (WO, the 青州 plain). Quality low: off (the engine's old look and cost). API: XX.under = { cfg, stats, near(x,z,r), flush() }
const XX = window.XX;
if (!XX || typeof PLANT_GLSL === 'undefined') return;
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, mn = Math.min, mx = Math.max;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const U = XX.under = { cfg: { on: true, dens: 1, shadow: true, ms: 1.6 }, stats: { cells: 0, inst: 0, tris: 0, shTris: 0, draws: 0, genMs: 0, verts: 0, buildMs: 0 } };

// ====================================================================================================
// 1. meshes. Vertex: position + sway | normal + part | uv + a + b | colour + translucency  (16 floats, metres, +Y up)
// ====================================================================================================
const LEAF = 0, STEM = 1, PETAL = 2, MOSS = 3, DEAD = 4, STONE = 5, WOOD = 6, SHROOM = 7, FUZZ = 8, DISC = 9;
let V = [], I = [];
let R = null;                                                    // random generator of the mesh being built
const ru = (a, b) => a + (b - a) * R();
const nrm3 = v => { const l = hyp(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const crs = V3.cross, dirOf = (yaw, pit) => [sin(yaw) * cos(pit), sin(pit), cos(yaw) * cos(pit)];
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const vert = (p, n, sway, part, u, v, a, b, c, tr) => { V.push(p[0], p[1], p[2], sway, n[0], n[1], n[2], part, u, v, a, b, c[0], c[1], c[2], tr); return V.length / 16 - 1; };
const swayOf = y => mx(0, y) * mx(0, y) * .9;
// a leaf: starts at p, leaves in direction (yaw,pit), bends down by `droop` rad over its length, half-width w·shape(t), halves folded up by `fold`
// o: {p,yaw,pit,L,w,droop,fold,n,shape,c,c2,part,a,b,roll,tr,flat,wave}. flat = two columns (far level)
function leaf(o) {
  const n = o.n || 3, part = o.part == null ? LEAF : o.part, sh = o.shape || (t => sin(Math.PI * Math.pow(t, .75))), fold = o.fold == null ? .35 : o.fold, roll = o.roll || 0, tr = o.tr == null ? 1 : o.tr, cols = o.flat ? 2 : 3, st = o.st || 0;
  let p = o.p.slice(), pit = o.pit, yaw = o.yaw; const ds = o.L / n, rows = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, d = dirOf(yaw, pit), s0 = [cos(yaw), 0, -sin(yaw)], up0 = crs(d, s0), cr = cos(roll), sr = sin(roll);
    const s = [s0[0] * cr + up0[0] * sr, s0[1] * cr + up0[1] * sr, s0[2] * cr + up0[2] * sr], up = nrm3(crs(d, s)), w = o.w * mx(sh(t), i === n || !i ? 0 : .04), c = mixc(o.c, o.c2 || o.c, t), wv = o.wave ? sin(t * 17 + o.L * 90) * o.wave * w : 0;
    const lf = w * sin(fold), lw = w * cos(fold), sw = o.sw != null ? o.sw + t * .15 * o.L : swayOf(p[1]) + t * .12 * o.L, row = [], vc = st + (1 - st) * t;
    for (let k = 0; k < cols; k++) {
      const u = cols === 2 ? k * 2 - 1 : k - 1, e = abs(u), q = [p[0] + s[0] * lw * u + up[0] * (lf * e + wv * u), p[1] + s[1] * lw * u + up[1] * (lf * e + wv * u), p[2] + s[2] * lw * u + up[2] * (lf * e + wv * u)];
      row.push(vert(q, nrm3([up[0] - s[0] * u * fold * .8, up[1] - s[1] * u * fold * .8, up[2] - s[2] * u * fold * .8]), sw, part, u, vc, o.a || 0, o.b || 0, c, tr));
    }
    rows.push(row); p = [p[0] + d[0] * ds, p[1] + d[1] * ds, p[2] + d[2] * ds]; pit -= (o.droop || 0) / n; yaw += (o.turn || 0) / n;
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < cols - 1; k++) { const A = rows[i], B = rows[i + 1]; if (i || sh(0) > .02) I.push(A[k], A[k + 1], B[k + 1]); if (i < n - 1 || sh(1) > .02) I.push(A[k], B[k + 1], B[k]); else if (!(i || sh(0) > .02)) I.push(A[k], A[k + 1], B[k + 1]); }
  return p;
}
function tube(pts, rad, sides, c, part, o = {}) {                        // rad(t)
  const n = pts.length - 1, rows = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, d = nrm3([0, 1, 2].map(k => pts[mn(i + 1, n)][k] - pts[mx(i - 1, 0)][k])), ref = abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], x = nrm3(crs(ref, d)), y = crs(d, x), r = rad(t), row = [], cc = Array.isArray(c[0]) ? mixc(c[0], c[1], t) : c;
    for (let k = 0; k <= sides; k++) { const a = k / sides * TAU, e = [x[0] * cos(a) + y[0] * sin(a), x[1] * cos(a) + y[1] * sin(a), x[2] * cos(a) + y[2] * sin(a)]; row.push(vert([pts[i][0] + e[0] * r, pts[i][1] + e[1] * r, pts[i][2] + e[2] * r], e, o.sw != null ? o.sw : swayOf(pts[i][1]), part == null ? STEM : part, k / sides, t, o.a || 0, o.b || 0, cc, o.tr || 0)); }
    rows.push(row);
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < sides; k++) I.push(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i][k], rows[i + 1][k + 1], rows[i + 1][k]);
}
// straight-to-curved stem: returns the point list
const curve = (p, yaw, pit, L, bend, n) => { const out = [p.slice()]; let q = p.slice(); for (let i = 0; i < n; i++) { const d = dirOf(yaw, pit); q = [q[0] + d[0] * L / n, q[1] + d[1] * L / n, q[2] + d[2] * L / n]; out.push(q); pit -= bend / n; } return out; };
const at = (pts, t) => { const f = clamp(t, 0, 1) * (pts.length - 1), i = mn(pts.length - 2, Math.floor(f)), k = f - i; return mixc(pts[i], pts[i + 1], k); };
// revolved profile [[r,y],…] around c0, tilted by (tx,tz)
function lathe(prof, sides, p, tilt, c, part, o = {}) {
  const rows = [], up = nrm3([tilt[0], 1, tilt[1]]), x = nrm3(crs(up, [0, 0, 1])), z = crs(x, up), n = prof.length - 1;
  for (let i = 0; i <= n; i++) { const [r, y] = prof[i], a0 = prof[mx(i - 1, 0)], a1 = prof[mn(i + 1, n)], nr = a1[1] - a0[1], ny = a0[0] - a1[0], row = [];
    for (let k = 0; k <= sides; k++) { const a = k / sides * TAU, e = [x[0] * cos(a) + z[0] * sin(a), x[1] * cos(a) + z[1] * sin(a), x[2] * cos(a) + z[2] * sin(a)], wob = 1 + (o.wob || 0) * sin(a * 3 + p[0] * 90) + (o.wob || 0) * .6 * sin(a * 5 + p[2] * 70);
      row.push(vert([p[0] + e[0] * r * wob + up[0] * y, p[1] + e[1] * r * wob + up[1] * y, p[2] + e[2] * r * wob + up[2] * y], nrm3([e[0] * nr + up[0] * ny, e[1] * nr + up[1] * ny, e[2] * nr + up[2] * ny]), o.sw != null ? o.sw : swayOf(p[1]), part, k / sides, i / n, o.a || 0, o.b || 0, Array.isArray(c[0]) ? mixc(c[0], c[1], i / n) : c, o.tr || 0)); }
    rows.push(row); }
  for (let i = 0; i < n; i++) for (let k = 0; k < sides; k++) { if (prof[i][0] > 1e-5) I.push(rows[i][k], rows[i][k + 1], rows[i + 1][k + 1]); if (prof[i + 1][0] > 1e-5) I.push(rows[i][k], rows[i + 1][k + 1], rows[i + 1][k]); }
}
function stone(p, r, sy, sub, c, part, o = {}) {                      // irregular boulder: sphere cut by a few planes
  const ico = icosphere(sub), base = V.length / 16, cut = []; for (let i = 0; i < (o.cuts == null ? 5 : o.cuts); i++) cut.push([nrm3([ru(-1, 1), ru(-.4, 1), ru(-1, 1)]), ru(.62, .9)]);
  const P = ico.v.map(v => { let q = v.slice(); for (const [n, d] of cut) { const e = q[0] * n[0] + q[1] * n[1] + q[2] * n[2] - d; if (e > 0) q = [q[0] - n[0] * e * .9, q[1] - n[1] * e * .9, q[2] - n[2] * e * .9]; } const j = 1 + (o.rough == null ? .10 : o.rough) * perlin(v[0] * 1.9 + p[0] * 31, v[2] * 1.9 + v[1] * 1.7 + p[2] * 17); return [q[0] * r * j, q[1] * r * sy * j, q[2] * r * j * (o.asp || 1)]; });
  const N = P.map(() => [0, 0, 0]); for (const [a, b, d] of ico.f) { const n = crs([0, 1, 2].map(k => P[b][k] - P[a][k]), [0, 1, 2].map(k => P[d][k] - P[a][k])); for (const k of [a, b, d]) for (let m = 0; m < 3; m++) N[k][m] += n[m]; }
  const ya = o.yaw || 0; P.forEach((q, i) => { const n = nrm3(N[i]), f = (x, z) => [x * cos(ya) + z * sin(ya), -x * sin(ya) + z * cos(ya)], a = f(q[0], q[2]), b = f(n[0], n[2]); vert([p[0] + a[0], p[1] + q[1], p[2] + a[1]], [b[0], n[1], b[1]], 0, part, ico.v[i][0], clamp(ico.v[i][1] * .5 + .5, 0, 1), o.a || 0, o.b || 0, c, 0); });
  for (const f of ico.f) { if (o.half && P[f[0]][1] < -r * sy * .35 && P[f[1]][1] < -r * sy * .35 && P[f[2]][1] < -r * sy * .35) continue; I.push(base + f[0], base + f[1], base + f[2]); }
}
const SH = {
  ovate: t => sin(Math.PI * Math.pow(t, .62)), lance: t => Math.pow(sin(Math.PI * Math.pow(t, .55)), .9) * (1 - .25 * t), strap: t => mn(1, t * 9 + .55) * Math.pow(mx(0, 1 - t), .45), heart: t => t < .02 ? .55 : Math.pow(sin(Math.PI * (.22 + .78 * t)), .8) * (t < .3 ? 1 : 1),
  obov: t => Math.pow(t, .8) * (t > .82 ? Math.sqrt(mx(0, 1 - sq2((t - .82) / .18))) : 1), blade: t => mn(1, .45 + t * 2.2) * (1 - Math.pow(t, 2.2)), petal: t => .32 + .68 * sin(Math.PI * mn(1, t * .62 + .12)) * (t > .9 ? .7 : 1)
};
function sq2(x) { return x * x; }

// ---------------------------------------------------------------------- species (f = true: far level)
function fern(f, o) {                                                                   // shuttlecock of arching fronds, twice divided
  const N = f ? Math.round(o.n * .75) : o.n;
  for (let k = 0; k < N; k++) {
    const yaw = k / N * TAU + ru(-.25, .25), L = o.L * ru(.72, 1.12), pit = ru(.85, 1.22) - (k % 3 === 0 ? .35 : 0), n = f ? 5 : 9, bend = ru(1.35, 2.0), p = curve([sin(yaw) * .02, 0, cos(yaw) * .02], yaw, pit, L, bend, n), dead = !f && o.dead && R() < .08, c = dead ? [.36, .30, .18] : mixc(o.c0, o.c1, R());
    tube(p, t => (f ? .0045 : .0035) * (1.1 - t), 3, dead ? c : [mixc([.30, .22, .13], c, .3), c], STEM);
    const pairs = f ? 7 : o.pairs;
    for (let i = 0; i < pairs; i++) {
      const t = .16 + .83 * (i + .5) / pairs, q = at(p, t), q1 = at(p, mn(1, t + .06)), d = nrm3([q1[0] - q[0], q1[1] - q[1], q1[2] - q[2]]), pn = Math.asin(clamp(d[1], -1, 1)), wd = o.wd * L * Math.pow(sin(Math.PI * Math.pow(t, .72)), .8) * (1 - .15 * t) + .008;
      for (const sd of [-1, 1]) leaf({ p: q, yaw: yaw + sd * (1.32 - .35 * t), pit: pn * .25 + ru(-.12, .10), L: wd * ru(.92, 1.06), w: (f ? 1.25 : .56) * L * .83 / pairs, n: f ? 1 : 2, droop: .45, fold: .12, roll: -sd * pn * .75, shape: t => f ? (t < .5 ? 1 : 0) : t < .1 ? .8 : Math.pow(1 - t, .55), c, c2: mixc(c, [c[0] * 1.2, c[1] * 1.12, c[2]], .6), a: 2, b: o.lob, flat: true, sw: swayOf(q[1]) });
    }
  }
}
function rosette(f, o) {
  for (let k = 0; k < (f ? Math.ceil(o.n * .7) : o.n); k++) { const r = k / o.n, yaw = k * 2.39996 + ru(-.2, .2), L = o.L * (.62 + .5 * r) * ru(.85, 1.12), pit = lerp(o.p0, o.p1, r) + ru(-.1, .1), stk = o.stalk * L, p = curve([0, 0, 0], yaw, pit, stk, .2, 2), e = p[p.length - 1], c = mixc(o.c0, o.c1, R());
    if (!f || stk > .12) tube(p, () => o.sr || .003, 3, mixc(c, [.45, .42, .25], .35), STEM);
    leaf({ p: e, yaw, pit: pit - .2, L, w: L * o.w, n: f ? 2 : o.seg || 4, droop: o.droop * ru(.8, 1.25), fold: o.fold, roll: ru(-.25, .25), shape: o.shape, c, c2: mixc(c, [c[0] * 1.15, c[1] * 1.1, c[2] * .9], 1), a: o.a, b: o.b || 0, flat: f && L < .3, wave: o.wave }); }
}
function herb(f, o) {                                                                 // several leafy stems, opposite leaves
  for (let k = 0; k < (f ? o.n - 2 : o.n); k++) { const a = k * 2.4 + ru(-.3, .3), r = o.spread * Math.sqrt((k + .3) / o.n), H = o.H * ru(.62, 1.1), p = curve([sin(a) * r, 0, cos(a) * r], a, 1.5 - r * 1.6, H, ru(-.1, .25), 4), c = mixc(o.c0, o.c1, R());
    tube(p, t => .0036 * (1.15 - .7 * t), 3, mixc(c, [.38, .25, .20], .4), STEM); const m = f ? o.nodes - 2 : o.nodes;
    for (let i = 0; i < m; i++) { const t = .22 + .78 * i / (m - 1), q = at(p, t), y0 = i * 1.5708 + a, L = o.L * (1.12 - .48 * t) * ru(.85, 1.15); for (let s = 0; s < 2; s++) leaf({ p: q, yaw: y0 + s * Math.PI + ru(-.2, .2), pit: .45 - (1 - t) * .3 + (i === m - 1 ? .5 : 0), L, w: L * o.w, n: f ? 1 : 3, droop: .9, fold: .3, shape: f ? t => t < .5 ? .8 : 0 : SH.ovate, c: mixc(c, [.44, .50, .22], t * .35), a: 3, b: o.ser || 0, flat: f }); }
    if (o.fl && k % 2 === 0) for (let i = 0; i < (f ? 3 : 7); i++) { const q = at(p, .80 + .2 * i / 7); leaf({ p: q, yaw: i * 2.4, pit: .5, L: .024, w: .011, n: 1, shape: t => t < .5 ? 1 : .6, part: PETAL, c: o.fl, a: 0, flat: true }); } }
}
function clover(f) {
  for (let k = 0; k < (f ? 15 : 36); k++) { const a = k * 2.39996, r = .30 * Math.sqrt((k + .5) / (f ? 15 : 36)), H = ru(.035, .085), x = sin(a) * r, z = cos(a) * r, L = ru(.013, .021) * (f ? 1.5 : 1), c = mixc([.19, .32, .11], [.30, .42, .17], R()), y0 = R() * TAU, tx = ru(-.25, .25);
    if (!f) leaf({ p: [x * .9, 0, z * .9], yaw: a, pit: 1.35, L: H, w: .0011, n: 1, shape: () => 1, c, a: 9, flat: true });
    for (let s = 0; s < 3; s++) leaf({ p: [x, H, z], yaw: y0 + s * TAU / 3, pit: .15 + tx * cos(s * 2.1), L, w: L * .62, n: f ? 1 : 2, droop: .3, fold: .22, shape: t => f ? .25 + t * .75 : t < .1 ? .15 : t > .9 ? .62 : 1, c, a: 5, flat: f, sw: .004 }); }
  for (let k = 0; k < (f ? 2 : 4); k++) { const a = k * 2.1 + .5, r = ru(.08, .26), H = ru(.08, .12), p = [sin(a) * r, H, cos(a) * r]; tube([[p[0], 0, p[2]], p], () => .0011, 3, [.32, .40, .18], STEM); lathe([[.001, -.004], [.007, 0], [.0075, .006], [.004, .012], [0, .0135]], f ? 4 : 7, p, [ru(-.2, .2), ru(-.2, .2)], k & 1 ? [.80, .70, .74] : [.82, .81, .74], PETAL, { a: 2 }); }
}
function shrub(f, o) {
  const tips = [];
  for (let k = 0; k < (f ? 4 : 7); k++) { const a = k * 2.4 + ru(-.3, .3), p = curve([sin(a) * .03, -.03, cos(a) * .03], a, ru(.8, 1.35), o.H * ru(.62, .95), ru(-.35, .2), 3); tube(p, t => .008 * (1.1 - .8 * t), 3, [.30, .25, .20], WOOD, { sw: .02 }); for (let i = 0; i < 3; i++) tips.push([p, at(p, .45 + .27 * i)]); if (!f) for (let i = 0; i < 2; i++) { const q = at(p, .5 + .25 * i), b = curve(q, a + (i ? 1.1 : -1.2), .7, o.H * .32, 0, 2); tube(b, t => .0045 * (1.1 - .7 * t), 3, [.33, .27, .21], WOOD, { sw: .04 }); tips.push([b, b[1]], [b, b[2]]); } }
  const M = f ? o.nl * .42 : o.nl, C = [0, o.H * .62, 0];
  for (let k = 0; k < M; k++) { const T = tips[k % tips.length][1], q = [T[0] + ru(-1, 1) * o.H * .17, mx(.05, T[1] + ru(-.7, 1) * o.H * .15), T[2] + ru(-1, 1) * o.H * .17], d = nrm3([q[0] - C[0], q[1] - C[1] + .08, q[2] - C[2]]), yaw = Math.atan2(d[0], d[2]) + ru(-.9, .9), L = o.L * ru(.7, 1.2) * (f ? 1.45 : 1), out = hyp(q[0], (q[1] - C[1]) * 1.2, q[2]) / (o.H * .55), c = mixc(mixc(o.c0, o.c1, R()), o.cn, out > .8 && R() < .30 ? .8 : 0);
    leaf({ p: q, yaw, pit: d[1] * .7 + ru(-.2, .5), L, w: L * o.w, n: f ? 1 : 2, droop: .5, fold: .32, shape: f ? t => t < .5 ? .75 : 0 : SH.ovate, c: [c[0] * (.62 + .38 * clamp(out, 0, 1)), c[1] * (.62 + .38 * clamp(out, 0, 1)), c[2] * (.62 + .38 * clamp(out, 0, 1))], a: 0, flat: f, sw: .05 + q[1] * .10 }); }
  if (o.fl) for (let k = 0; k < (f ? 14 : 24); k++) { const a = k * 2.4, e = Math.sqrt((k + .5) / 24), q = [sin(a) * o.H * .52 * e, o.H * (.98 - .38 * e * e) + ru(-.04, .05), cos(a) * o.H * .52 * e], nz = nrm3([q[0] * 1.3, .22, q[2] * 1.3]), ya = Math.atan2(nz[0], nz[2]), c = mixc(o.fl, [o.fl[0], o.fl[1] * 1.35, o.fl[2] * 1.12], R()); for (let s = 0; s < 5; s++) { const b = s * TAU / 5; leaf({ p: q, yaw: ya + sin(b) * .95, pit: .55 + cos(b) * .85, L: f ? .046 : .040, w: f ? .019 : .0165, n: f ? 1 : 2, droop: .7, fold: .1, shape: t => .35 + .65 * sin(Math.PI * mn(1, t * .8 + .08)), part: PETAL, c, a: 1, flat: true, sw: .09 }); } }
}
function reed(f) {
  for (let k = 0; k < (f ? 8 : 13); k++) { const a = k * 2.4, r = .42 * Math.sqrt((k + .4) / 13), H = ru(1.15, 1.95), p = curve([sin(a) * r, -.35, cos(a) * r], a + ru(-1, 1), 1.52 - ru(0, .10), H + .35, ru(.02, .22), 5), c = mixc([.33, .40, .19], [.45, .46, .25], R());
    tube(p, t => .0065 * (1.1 - .75 * t), 3, [mixc(c, [.50, .44, .27], .7), c], STEM); const m = f ? 4 : 7;
    for (let i = 0; i < m; i++) { const t = .32 + .6 * i / m, q = at(p, t), L = ru(.34, .52) * (1.1 - .4 * abs(t - .6)), b = i < 1 && R() < .7; leaf({ p: q, yaw: a + i * 2.6 + ru(-.4, .4), pit: ru(.75, 1.1), L, w: f ? .016 : .0135, n: f ? 2 : 5, droop: ru(1.3, 2.2), fold: .5, shape: SH.blade, c: b ? [.55, .47, .29] : c, c2: b ? [.58, .50, .32] : mixc(c, [.50, .50, .28], .30), a: 1, flat: true, tr: .9 }); }
    if (k % 3 !== 2) { const e = p[p.length - 1], ya = a + 1; for (let s = 0; s < (f ? 3 : 9); s++) leaf({ p: at(p, 1 - (f ? s * .03 : s * .014)), yaw: ya + (f ? (s - 1) * .5 : ru(-.9, .9)), pit: 1.42 - ru(0, .3), L: ru(.17, .30), w: f ? .026 : .0125, n: f ? 2 : 4, droop: ru(1.0, 1.9), fold: .1, roll: ru(-.8, .8), shape: t => .35 + .75 * sin(Math.PI * mn(1, t * .8 + .1)), part: FUZZ, c: [.43, .36, .30], c2: [.60, .55, .46], a: 0, flat: true, tr: .8 }); } }
}
function cattail(f) {
  for (let k = 0; k < (f ? 9 : 15); k++) { const a = k * 2.4, r = .012 * k + .01, H = ru(.85, 1.45), c = mixc([.24, .36, .17], [.36, .45, .22], R()); leaf({ p: [sin(a) * r, -.35, cos(a) * r], yaw: a + ru(-.6, .6), pit: 1.5 - ru(0, .16), L: H + .35, w: f ? .012 : .0085, n: f ? 3 : 7, droop: ru(.15, .75), fold: .35, shape: t => 1 - Math.pow(t, 5), c: mixc(c, [.42, .40, .25], .3), c2: c, a: 1, flat: true, turn: ru(-.8, .8) }); }
  for (let k = 0; k < 3; k++) { const a = k * 2.1 + .4, H = ru(1.05, 1.4), p = curve([sin(a) * .05, -.35, cos(a) * .05], a, 1.5, H + .35, .06, 3), e = p[3]; tube(p, () => .0042, 3, [.38, .42, .22], STEM); const g = at(p, .985); lathe([[.002, -.13], [.0115, -.122], [.0125, -.06], [.0115, -.004], [.002, 0]], f ? 5 : 9, [g[0], g[1], g[2]], [0, 0], [[.27, .165, .095], [.33, .21, .12]], FUZZ, { a: 2 }); tube([e, [e[0], e[1] + .11, e[2]]], t => .0028 * (1.2 - t), 3, [.52, .44, .27], STEM); }
}
function tuft(f, o) {                                                                 // tufted sedge / 書帶草
  for (let k = 0; k < (f ? o.n * .55 | 0 : o.n); k++) { const a = k * 2.39996 + ru(-.2, .2), r = .05 * Math.sqrt(k / o.n), q = k / o.n, dead = R() < .10, c = dead ? [.52, .44, .27] : mixc(o.c0, o.c1, R()); leaf({ p: [sin(a) * r, -.01, cos(a) * r], yaw: a, pit: lerp(1.45, .85, q) + ru(-.12, .1), L: o.L * ru(.7, 1.15), w: o.w * (f ? 1.6 : 1), n: f ? 3 : 6, droop: lerp(.9, 2.1, q) * ru(.8, 1.2), fold: .5, shape: SH.blade, c: mixc(c, [.44, .40, .25], .25), c2: c, a: 1, flat: true, turn: ru(-.4, .4) }); }
  if (o.head) for (let k = 0; k < 6; k++) { const a = k * 1.9, p = curve([0, 0, 0], a, ru(1.15, 1.4), o.L * ru(1.0, 1.3), .5, 4), e = p[4]; tube(p, () => .0014, 3, [.40, .42, .22], STEM); for (let s = 0; s < (f ? 2 : 4); s++) leaf({ p: e, yaw: a + s * 1.57, pit: .4, L: .028, w: .005, n: 1, shape: t => t < .5 ? 1 : .3, part: DEAD, c: [.36, .24, .13], flat: true }); }
}
function flowerHead(p, ax, r, n, w, c, o = {}) {                                 // open flower: n petals round the axis ax
  const yaw = Math.atan2(ax[0], ax[2]), pit = Math.asin(clamp(ax[1], -1, 1)), x = nrm3([cos(yaw), 0, -sin(yaw)]), y = crs(ax, x);
  for (let s = 0; s < n; s++) { const b = s / n * TAU + (o.off || 0), e = o.cup == null ? .35 : o.cup, d = nrm3([0, 1, 2].map(k => (x[k] * cos(b) + y[k] * sin(b)) * cos(e) + ax[k] * sin(e)));
    // petal strip with explicit frame (petals may point anywhere)
    const sd = nrm3(crs(ax, d)), m = o.f ? 1 : 3, rows = []; let q = p.slice(), dd = d;
    for (let i = 0; i <= m; i++) { const t = i / m, ww = w * r * (o.shape || SH.petal)(t), nn = nrm3(crs(dd, sd)), k = nn[0] * ax[0] + nn[1] * ax[1] + nn[2] * ax[2] < 0 ? -1 : 1, N = [nn[0] * k, nn[1] * k, nn[2] * k], cc = mixc(o.c2 || c, c, ss(.1, .5, t)); rows.push([-1, 1].map(u => vert([q[0] + sd[0] * ww * u, q[1] + sd[1] * ww * u, q[2] + sd[2] * ww * u], N, swayOf(q[1]), PETAL, u, t, o.a || 0, o.b || 0, cc, 1))); q = [q[0] + dd[0] * r / m, q[1] + dd[1] * r / m, q[2] + dd[2] * r / m]; const cu = (o.curl || 0) / m; dd = nrm3([dd[0] - ax[0] * cu, dd[1] - ax[1] * cu, dd[2] - ax[2] * cu]); }
    for (let i = 0; i < m; i++) I.push(rows[i][0], rows[i][1], rows[i + 1][1], rows[i][0], rows[i + 1][1], rows[i + 1][0]); }
}
function bellflower(f) {                                                                // 桔梗
  for (let k = 0; k < (f ? 4 : 6); k++) { const a = k * 2.4, r = .05 * Math.sqrt(k), H = ru(.32, .52), p = curve([sin(a) * r, 0, cos(a) * r], a, 1.42, H, ru(.1, .35), 5), c = mixc([.24, .36, .18], [.32, .43, .22], R()); tube(p, t => .0026 * (1.2 - .6 * t), 3, c, STEM);
    for (let i = 0; i < (f ? 5 : 11); i++) { const t = .12 + .68 * i / 11, L = .082 * (1.1 - .5 * t); leaf({ p: at(p, t), yaw: i * 2.4, pit: .55, L: L * (f ? 1.3 : 1), w: L * .3, n: f ? 1 : 2, droop: .7, fold: .3, shape: f ? t => t < .5 ? .8 : 0 : SH.lance, c, a: 3, flat: f }); }
    const e = p[5]; const ax = nrm3([sin(a) * .7 + ru(-.3, .3), .75, cos(a) * .7 + ru(-.3, .3)]); if (k % 3 < 2) flowerHead(e, ax, .034, 5, .52, mixc([.36, .30, .66], [.50, .44, .76], R()), { f, cup: .55, curl: .5, a: 1, c2: [.72, .70, .84], shape: t => .30 + .62 * sin(Math.PI * mn(1, t * .85 + .05)) * (t > .95 ? .3 : 1) }); else lathe([[.002, -.004], [.010, .002], [.012, .010], [.006, .019], [0, .021]], f ? 5 : 6, e, [ax[0], ax[2]], [.46, .48, .60], PETAL, { a: 0 }); }
}
function aster(f) {                                                                     // 馬蘭／野菊: bushy, many small heads
  for (let k = 0; k < (f ? 6 : 10); k++) { const a = k * 2.4, r = .10 * Math.sqrt(k / 10), H = ru(.24, .44), p = curve([sin(a) * r, 0, cos(a) * r], a, 1.35 - r * 2, H, ru(-.1, .3), 4), c = mixc([.22, .33, .15], [.31, .41, .19], R()); tube(p, t => .0024 * (1.2 - .6 * t), 3, mixc(c, [.36, .26, .20], .35), STEM);
    for (let i = 0; i < (f ? 4 : 9); i++) { const t = .15 + .72 * i / 9, L = .070 * (1.15 - .6 * t); leaf({ p: at(p, t), yaw: i * 2.4 + a, pit: .5, L: L * (f ? 1.4 : 1), w: L * .22, n: f ? 1 : 2, droop: .8, fold: .25, shape: f ? t => t < .5 ? 1 : 0 : SH.lance, c, a: 0, flat: f }); }
    for (let s = 0; s < (k % 2 ? 1 : 2); s++) { const e0 = p[s ? 3 : 4], e = s ? [e0[0] + sin(a + 1.2) * .035, e0[1] + .05, e0[2] + cos(a + 1.2) * .035] : e0; if (s) tube([e0, e], () => .0014, 3, c, STEM); const ax = nrm3([sin(a) * .5 + ru(-.35, .35), 1, cos(a) * .5 + ru(-.35, .35)]), rr = ru(.017, .022); flowerHead(e, ax, rr, f ? 7 : 15, f ? .34 : .15, mixc([.70, .66, .80], [.84, .83, .86], R()), { f: true, cup: .10, a: 2, shape: () => 1 }); lathe([[.0001, .003], [.0042, .0016], [.0048, 0]].reverse(), f ? 5 : 7, e, [ax[0], ax[2]], [[.70, .52, .10], [.80, .64, .16]], DISC); } }
}
function iris(f) {                                                                      // 鳶尾
  for (let k = 0; k < (f ? 9 : 13); k++) { const s = k % 2 ? 1 : -1, q = (k >> 1) / 6, H = ru(.34, .56), c = mixc([.23, .36, .20], [.34, .45, .25], R()); leaf({ p: [s * q * .07, -.02, ru(-.03, .03)], yaw: s * 1.57 + ru(-.35, .35), pit: 1.52 - q * .55, L: H, w: .0135, n: f ? 3 : 6, droop: .35 + q * .6, fold: .3, shape: SH.blade, c: mixc(c, [.42, .42, .24], .3), c2: c, a: 1, flat: true }); }
  for (let k = 0; k < 3; k++) { const a = k * 2.2 + .5, p = curve([sin(a) * .03, 0, cos(a) * .03], a, 1.42, ru(.40, .52), .1, 3), e = p[3], c = mixc([.36, .30, .62], [.52, .42, .72], R()); tube(p, () => .0032, 3, [.30, .41, .20], STEM); flowerHead(e, [0, 1, 0], .058, 3, .42, c, { f, cup: .5, curl: 1.9, a: 3, c2: [.82, .76, .52] }); flowerHead(e, [0, 1, 0], .042, 3, .28, mixc(c, [.7, .64, .84], .45), { f, cup: .95, curl: .5, off: 1.05, a: 1 }); if (!f) leaf({ p: at(p, .55), yaw: a, pit: 1.3, L: .12, w: .006, n: 2, shape: SH.lance, c: [.34, .42, .22], a: 1, flat: true }); }
}
function leopard(f) {                                                                   // 射干: fan of sword leaves, orange spotted flowers
  for (let k = 0; k < (f ? 7 : 9); k++) { const s = k - 4, c = mixc([.25, .37, .21], [.33, .44, .25], R()); leaf({ p: [s * .012, 0, 0], yaw: s < 0 ? -1.57 : 1.57, pit: 1.5 - abs(s) * .19, L: ru(.30, .42), w: .015, n: f ? 2 : 5, droop: .3, fold: .25, shape: SH.blade, c, c2: mixc(c, [.45, .48, .26], .4), a: 1, flat: true }); }
  const p = curve([0, 0, 0], .4, 1.45, .50, .1, 4); tube(p, () => .003, 3, [.33, .41, .22], STEM); for (let k = 0; k < (f ? 4 : 6); k++) { const a = k * 2.4, q = at(p, .74 + .05 * k), e = [q[0] + sin(a) * .06, q[1] + .055, q[2] + cos(a) * .06]; tube([q, e], () => .0018, 3, [.34, .42, .22], STEM); if (k % 3 < 2) flowerHead(e, nrm3([sin(a) * .5, 1, cos(a) * .5]),   .033, 6, .30, [.84, .42, .13], { f, cup: .12, a: 4, c2: [.86, .60, .22] }); else lathe([[.001, 0], [.005, .004], [.005, .013], [0, .018]], 5, e, [0, 0], [.42, .46, .22], STEM); }
}
function moss(f) { const n = f ? 4 : 8; for (let k = 0; k < n; k++) { const a = k * 2.4, r = .17 * Math.sqrt(k / n), s = ru(.06, .12) * (1 - r * 1.4); stone([sin(a) * r, -.010, cos(a) * r], s, ru(.42, .66), f ? 1 : 2, mixc([.15, .22, .09], [.25, .32, .14], R()), MOSS, { cuts: 0, rough: .5, half: true, asp: ru(.7, 1.2) }); } }
function litter(f, o) {
  for (let k = 0; k < (f ? o.n * .55 | 0 : o.n); k++) { const a = k * 2.39996 + ru(-.5, .5), r = .56 * Math.sqrt((k + .5) / o.n) * ru(.8, 1.2), L = o.L * ru(.65, 1.2), t = R(), c = t < .33 ? mixc(o.c[0], o.c[1], R()) : t < .75 ? mixc(o.c[1], o.c[2], R()) : o.c[3]; leaf({ p: [sin(a) * r, ru(.018, .04), cos(a) * r], yaw: R() * TAU, pit: ru(.0, .22), L, w: L * o.w * ru(.85, 1.15), n: f ? 1 : 3, droop: ru(-.35, .55), fold: ru(-.10, .42), roll: ru(-.28, .28), shape: f ? t => t < .5 ? .8 : .1 : o.shape, part: DEAD, c, c2: mixc(c, [c[0] * .8, c[1] * .74, c[2] * .7], R()), a: o.a || 0, b: R(), flat: f, sw: 0, tr: o.tr == null ? .5 : o.tr }); }
}
function twig(f) {
  const walk = (p, yaw, L, r, n, dep) => { const pts = [p.slice()]; let q = p.slice(), y = yaw; for (let i = 0; i < n; i++) { y += ru(-.42, .42); q = [q[0] + sin(y) * L / n, clamp(q[1] + ru(-.012, .014), r * .5, .045), q[2] + cos(y) * L / n]; pts.push(q); } tube(pts, t => r * (1.05 - .62 * t), f ? 3 : 5, [.31, .255, .205], WOOD, { sw: 0 }); if (dep) for (let i = 1; i < n; i++) if (R() < .6) walk(pts[i], y + (R() < .5 ? -1 : 1) * ru(.6, 1.1), L * ru(.25, .45), r * .55, f ? 2 : 3, dep - 1); };
  walk([-.02, .008, -.28], .1, ru(.5, .7), .0085, f ? 3 : 6, f ? 1 : 2); if (!f) walk([.12, .006, -.05], 1.9, .28, .005, 4, 1);
}
function mush(f, o) {
  for (let k = 0; k < (f ? 4 : 6); k++) { const a = k * 2.2 + ru(-.3, .3), r = .016 + .022 * k * ru(.6, 1), s = ru(.55, 1.15) * o.s, x = sin(a) * r, z = cos(a) * r, h = .055 * s * ru(.8, 1.3), tl = [sin(a) * .22, cos(a) * .22], top = [x + tl[0] * h, h, z + tl[1] * h];
    tube([[x, -.012, z], [x + tl[0] * h * .4, h * .5, z + tl[1] * h * .4], top], t => .0062 * s * (1.15 - .3 * t), f ? 4 : 7, [.74, .68, .56], SHROOM, { sw: 0, a: 1 }); const c = mixc(o.c0, o.c1, R());
    lathe([[.0052, -.006], [.021, -.0055], [.0265, -.0025], [.0275, .001], [.024, .008], [.015, .0142], [.006, .0165], [0, .0168]].map(q => [q[0] * s, q[1] * s * o.hk]), f ? 7 : 12, top, tl, c, SHROOM, { sw: 0, a: 0, wob: .035 }); }
}
function pebbles(f) { for (let k = 0; k < 8; k++) { const a = k * 2.4 + ru(-.5, .5), r = .36 * Math.sqrt((k + .3) / 8), s = k === 0 ? ru(.05, .075) : ru(.014, .042), g = ru(.86, 1.12); stone([sin(a) * r, s * .12, cos(a) * r], s, ru(.45, .75), f || s < .022 ? 0 + (f ? 0 : 1) : 2, R() < .25 ? [.47 * g, .455 * g, .42 * g] : [.44 * g, .445 * g, .44 * g], STONE, { cuts: 6, rough: .16, yaw: R() * TAU, asp: ru(.7, 1.1) }); } }
// ivy: x = arc length along the trunk or wall, y = height, z = distance from the surface (bent round in the VS); an apron creeps over the ground
function ivy(f) {
  for (let v = 0; v < (f ? 7 : 10); v++) { let x = ru(-1.0, 1.0), y = 0, dx = ru(-.4, .4); const top = ru(.45, 1.5) * (1 - abs(x) * .25), pts = [[x + ru(-.2, .2), .015, .30], [x, .02, .12]]; while (y < top) { pts.push([x, y + .02, .012]); y += .16; dx = clamp(dx + ru(-.35, .35), -.7, .7); x += dx * .16; } if (!f) tube(pts, t => .0045 * (1.1 - .75 * t), 3, [.30, .24, .18], WOOD, { sw: 0 });
    const m = f ? 13 : 28; for (let i = 0; i < m; i++) { const t = i / m, q = at(pts, t * .98 + .01), L = ru(.055, .095) * (f ? 1.5 : 1) * (1.1 - .45 * t), side = i % 2 ? 1 : -1, c = mixc([.15, .27, .10], [.27, .38, .15], sq2(R())); if (q[2] > .05) leaf({ p: [q[0] + side * .03, q[1] + ru(.01, .035), q[2] + ru(-.03, .03)], yaw: R() * TAU, pit: .3, L, w: L * .55, n: f ? 1 : 2, droop: .4, fold: .15, shape: t => t < .1 ? .55 : t > .9 ? .02 : 1, c, a: 4, flat: f, sw: 0 }); else leaf({ p: [q[0] + side * ru(.005, .085), q[1] + ru(-.03, .05), q[2] + ru(.012, .045)], yaw: side * ru(.2, 1.5), pit: ru(-1.3, -.75), L, w: L * .52, n: f ? 1 : 2, droop: -.2, fold: .12, shape: t => t < .1 ? .55 : t > .9 ? .02 : 1, c, a: 4, flat: f, sw: 0 }); } }
}
function shoot(f) { for (let k = 0; k < 2; k++) { const a = k * 2.6, x = sin(a) * .14 * k, z = cos(a) * .14 * k, H = k ? .15 : ru(.26, .42), r = .034 * (k ? .75 : 1); lathe([[r * .9, -.03], [r * 1.05, H * .12], [r, H * .34], [r * .8, H * .58], [r * .48, H * .8], [r * .16, H * .95], [0, H]], f ? 6 : 10, [x, 0, z], [ru(-.06, .06), ru(-.06, .06)], [[.30, .215, .13], [.36, .30, .15]], DEAD, { sw: 0, a: 6, tr: .1 }); if (!f) for (let i = 0; i < 6; i++) { const t = .2 + .13 * i, b = i * 2.6 + k, rr = r * (1 - t * .75); leaf({ p: [x + sin(b) * rr, H * t, z + cos(b) * rr], yaw: b, pit: 1.35, L: .085, w: .016, n: 2, droop: .5, fold: .4, shape: SH.lance, part: DEAD, c: [.36, .26, .15], c2: [.30, .33, .14], a: 1, flat: true, sw: 0, tr: .3 }); } } }

const GR = { fern: [[.17, .29, .10], [.26, .38, .13]], dark: [[.13, .25, .11], [.20, .33, .14]] };
const BROWN = [[.33, .22, .14], [.46, .31, .18], [.58, .44, .26], [.42, .36, .17]], RED = [[.46, .10, .06], [.62, .19, .09], [.70, .34, .12], [.42, .20, .12]], GOLD = [[.70, .52, .12], [.78, .62, .18], [.72, .60, .26], [.56, .42, .16]], PINK = [[.80, .62, .66], [.86, .72, .76], [.88, .80, .82], [.74, .56, .58]], STRAW = [[.52, .46, .30], [.60, .54, .36], [.64, .58, .40], [.44, .40, .24]];
const DEF = [
  // id, layer (0 tall: 8 m cells, 1 small: 4 m cells), build(far), {far: visible distance, near: distance of the near level, sh: casts shadow, gnd: vertices follow the ground, wrap, r: cull radius, tall}
  ['fernA', 0, f => fern(f, { n: 11, L: .66, pairs: 15, wd: .30, c0: GR.fern[0], c1: GR.fern[1], lob: 7, dead: 1 }), { far: 46, near: 10, sh: 1, r: .8, tall: 1 }],
  ['fernA2', 0, f => fern(f, { n: 8, L: .78, pairs: 16, wd: .26, c0: [.15, .27, .10], c1: [.23, .35, .13], lob: 8 }), { far: 46, near: 10, sh: 1, r: .9, tall: 1 }],
  ['fernB', 0, f => fern(f, { n: 9, L: .30, pairs: 10, wd: .24, c0: [.23, .36, .13], c1: [.33, .45, .17], lob: 0 }), { far: 26, near: 6, sh: 0, r: .4 }],
  ['taro', 0, f => rosette(f, { n: 7, L: .26, stalk: 1.15, p0: 1.4, p1: .85, w: .40, droop: 1.3, fold: .16, shape: SH.heart, c0: [.15, .28, .12], c1: [.24, .38, .15], a: 4, b: 1, seg: 5, sr: .006, wave: .10 }), { far: 44, near: 10, sh: 1, r: .7, tall: 1 }],
  ['hosta', 0, f => rosette(f, { n: 15, L: .19, stalk: .55, p0: 1.3, p1: .45, w: .30, droop: 1.15, fold: .34, shape: SH.ovate, c0: [.17, .31, .14], c1: [.27, .41, .19], a: 1, seg: 5, wave: .05 }), { far: 34, near: 8, sh: 1, r: .45 }],
  ['nettle', 0, f => herb(f, { n: 8, spread: .15, H: .42, nodes: 6, L: .125, w: .29, c0: [.20, .32, .12], c1: [.29, .41, .17], ser: 9 }), { far: 32, near: 7, sh: 1, r: .4 }],
  ['balsam', 0, f => herb(f, { n: 6, spread: .12, H: .34, nodes: 5, L: .105, w: .25, c0: [.23, .35, .16], c1: [.32, .43, .20], ser: 5, fl: [.72, .40, .58] }), { far: 30, near: 7, sh: 0, r: .35 }],
  ['shrub', 0, f => shrub(f, { H: .72, nl: 430, L: .084, w: .29, c0: [.17, .29, .11], c1: [.27, .38, .15], cn: [.42, .47, .20] }), { far: 64, near: 11, sh: 1, r: .8, tall: 1 }],
  ['azalea', 0, f => shrub(f, { H: .58, nl: 380, L: .062, w: .29, c0: [.18, .29, .12], c1: [.27, .38, .16], cn: [.38, .44, .19], fl: [.72, .30, .42] }), { far: 60, near: 11, sh: 1, r: .7, tall: 1 }],
  ['nandina', 0, f => shrub(f, { H: .95, nl: 420, L: .076, w: .19, c0: [.20, .31, .12], c1: [.29, .40, .16], cn: [.52, .27, .15] }), { far: 64, near: 11, sh: 1, r: .9, tall: 1 }],
  ['reed', 0, reed, { far: 95, near: 14, sh: 1, r: 1.6, tall: 1 }],
  ['cattail', 0, cattail, { far: 80, near: 12, sh: 1, r: 1.2, tall: 1 }],
  ['sedge', 0, f => tuft(f, { n: 44, L: .36, w: .0036, c0: [.17, .29, .13], c1: [.26, .37, .17] }), { far: 34, near: 8, sh: 0, r: .4 }],
  ['juncus', 0, f => tuft(f, { n: 36, L: .52, w: .0045, c0: [.27, .36, .16], c1: [.38, .43, .21], head: 1 }), { far: 38, near: 8, sh: 0, r: .5 }],
  ['iris', 0, iris, { far: 36, near: 9, sh: 0, r: .5 }],
  ['bell', 0, bellflower, { far: 34, near: 8, sh: 0, r: .4 }],
  ['aster', 0, aster, { far: 34, near: 8, sh: 0, r: .35 }],
  ['leopard', 0, leopard, { far: 34, near: 9, sh: 0, r: .5 }],
  ['ivy', 0, ivy, { far: 40, near: 9, sh: 0, wrap: 1, r: 1.6 }],
  ['clover', 1, clover, { far: 15, near: 5, sh: 0, gnd: 1, r: .4 }],
  ['plantain', 1, f => { rosette(f, { n: 9, L: .085, stalk: .45, p0: .75, p1: .22, w: .34, droop: .5, fold: .22, shape: SH.ovate, c0: [.21, .32, .13], c1: [.30, .41, .17], a: 1, seg: 4, wave: .06 }); for (let k = 0; k < 3; k++) { const p = curve([0, 0, 0], k * 2.2, 1.3, ru(.12, .18), .1, 3); tube(p, () => .0012, 3, [.36, .42, .20], STEM); tube([p[2], p[3]], t => .0032 * (1.1 - .5 * t), f ? 3 : 5, [.40, .36, .20], FUZZ, { a: 2 }); } }, { far: 17, near: 5, sh: 0, gnd: 1, r: .2 }],
  ['moss', 1, moss, { far: 20, near: 5, sh: 0, gnd: 1, r: .3 }],
  ['litter', 1, f => litter(f, { n: 26, L: .075, w: .30, shape: SH.ovate, c: BROWN }), { far: 20, near: 6, sh: 0, gnd: 1, r: .7 }],
  ['maple', 1, f => litter(f, { n: 24, L: .062, w: .52, shape: t => t < .05 ? .3 : 1 - .15 * t, c: RED, a: 5 }), { far: 22, near: 6, sh: 0, gnd: 1, r: .7 }],
  ['ginkgo', 1, f => litter(f, { n: 26, L: .052, w: .62, shape: t => .08 + .92 * Math.pow(t, .8), c: GOLD, a: 4 }), { far: 22, near: 6, sh: 0, gnd: 1, r: .7 }],
  ['petals', 1, f => litter(f, { n: 34, L: .017, w: .42, shape: SH.ovate, c: PINK, a: 3, tr: .9 }), { far: 16, near: 5, sh: 0, gnd: 1, r: .7 }],
  ['blades', 1, f => litter(f, { n: 26, L: .11, w: .075, shape: SH.lance, c: STRAW, a: 1 }), { far: 18, near: 6, sh: 0, gnd: 1, r: .7 }],
  ['twig', 1, twig, { far: 22, near: 6, sh: 0, gnd: 1, r: .5 }],
  ['mush', 1, f => mush(f, { s: 1, hk: 1.05, c0: [.44, .29, .17], c1: [.58, .42, .26] }), { far: 14, near: 4, sh: 0, gnd: 1, r: .2 }],
  ['mushW', 1, f => mush(f, { s: .82, hk: 1.5, c0: [.70, .66, .56], c1: [.80, .76, .66] }), { far: 14, near: 4, sh: 0, gnd: 1, r: .2 }],
  ['pebble', 1, pebbles, { far: 22, near: 5, sh: 0, gnd: 1, r: .5 }],
  ['shoot', 1, shoot, { far: 24, near: 6, sh: 0, gnd: 0, r: .3 }]
];
const NS = DEF.length, SPX = {}, SPEC = DEF.map((d, i) => { SPX[d[0]] = i; return Object.assign({ id: d[0], layer: d[1], build: d[2], m: [[0, 0], [0, 0]] }, d[3]); });
let vao = null, ib = null, prog = null, progSh = null, STAGE = null, ready = false;
const MAXI = 9000, FI = 12, MAXU = 26000, room = () => GQ.u('grass') || !GQ.own('grass') && XX.ultra() ? MAXU : MAXI;      // instances per pass: 極 has its own limit
function buildMeshes() {
  const t0 = performance.now(); V = []; I = [];
  SPEC.forEach((s, i) => { for (let f = 0; f < 2; f++) { R = XX.rng(9001 + i * 131); const a = I.length; s.build(!!f); s.m[f] = [a, I.length - a]; } });
  U.stats.verts = V.length / 16; U.stats.meshTris = SPEC.map(s => s.id + ' ' + s.m[0][1] / 3 + '/' + s.m[1][1] / 3).join(', ');
  vao = gl.createVertexArray(); gl.bindVertexArray(vao); const vb = buf(new Float32Array(V)); for (let k = 0; k < 4; k++) attr(k, vb, 4, 64, k * 16);
  buf(U.stats.verts > 65535 ? new Uint32Array(I) : new Uint16Array(I), gl.ELEMENT_ARRAY_BUFFER); U.itype = U.stats.verts > 65535 ? [gl.UNSIGNED_INT, 4] : [gl.UNSIGNED_SHORT, 2];
  STAGE = new Float32Array(MAXU * FI); ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, STAGE.byteLength, gl.DYNAMIC_DRAW);
  for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(4 + k); gl.vertexAttribDivisor(4 + k, 1); gl.vertexAttribPointer(4 + k, 4, gl.FLOAT, false, FI * 4, k * 16); }
  gl.bindVertexArray(null); V = I = null; U.stats.buildMs = Math.round(performance.now() - t0);
}

// ====================================================================================================
// 2. placement
// ====================================================================================================
const hsh = (a, b, c) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483629 ^ 1013904223); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const noi = (x, z) => vnoiseJ(x + 731.3, z + 517.7);
const cells = new Map(); let sigW = null, sigT = -1, sigR = -1, tGrid = null, rGrid = null, seenIt = new Map(), queue = [];
const GK = (i, j) => (i + 4096) * 8192 + j + 4096;
function gridOf(list, rad) { const G = new Map(); for (const o of list) { const r = rad(o), i0 = Math.floor((o.x - r) / 8), i1 = Math.floor((o.x + r) / 8), j0 = Math.floor((o.z - r) / 8), j1 = Math.floor((o.z + r) / 8); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = GK(i, j), L = G.get(k); if (L) L.push(o); else G.set(k, [o]); } } return G; }
const NONE = [];
const roadEdge = (x, z) => WO.low ? (XX.qingming && XX.qingming.road ? XX.qingming.road(x, z) : 99) : roadFG(x, z)[0] - RHW;
const waterLv = () => WO.o[1];
const wetAt = (x, z) => WO.low ? false /*下界岸邊不加水生草（量過的數量不變）*/ : hAt(x, z) < .05 && xwWet(x, z);
const paintAt = (x, z) => { if (!WO.low || !WO.P) return 0; const i = clamp(Math.round((x - WO.x + HALF) / CELL), 0, N - 1), j = clamp(Math.round((z - WO.z + HALF) / CELL), 0, N - 1); return WO.P[(j * N + i) * 4 + 3] / 255; };
let INTER = NONE;
// a clear spot of natural ground: no floor above the soil, no wall within r, no rock, trunk, collider or interactable
function clear(x, z, y, r, E) {
  if (XX.fields && XX.fields.areaAt(x, z, 2)) return false;      // 田裡與藥園不散野花草
  for (const t of E.trees) { const q = trunkR(t) * .9 + r * .5, dx = t.x - x, dz = t.z - z; if (dx * dx + dz * dz < q * q) return false; }
  for (const k of E.rocks) { const q = k.r * .82 + r * .3, dx = k.x - x, dz = k.z - z; if (dx * dx + dz * dz < q * q) return false; }
  for (const c of E.cols) { if (c.off) continue; const dx = x - c.x, dz = z - c.z; if (c.hw == null) { if (hyp(dx, dz) < (c.r || 0) + r) return false; } else { const w = c.yaw || 0, a = cos(w), b = sin(w), lx = dx * a - dz * b, lz = dx * b + dz * a; if (abs(lx) < c.hw + r && abs(lz) < c.hd + r) return false; } }
  for (const it of INTER) { const dx = it.x - x, dz = it.z - z; if (dx * dx + dz * dz < 1.7) return false; }
  if (WO.low && XX.qingming && XX.qingming.occupied && XX.qingming.occupied(x, z)) return false;
  const S0 = XX.solid; if (S0 && S0.ground) { const g = S0.ground(x, z, y + 2.2); if (g != null && g > y + .03) return false; if (S0.blocked(x, z, y, r)) return false; }
  return true;
}
const trunkR = t => (t.type === 0 ? .46 : t.type === 1 ? (Math.floor(t.seed || 0) === 4 ? .10 : .24) : .35) * t.s;
const canopyR = t => (t.type === 0 ? 4.2 : t.type === 1 ? 2.4 : 2.6) * t.s;
// what a spot is like: g grass, fl flowers, sh shade, wet 0..1, sl slope, ed metres to the nearest path edge, rock closeness, tree (nearest) and its distance
const E = { g: 0, fl: 0, dry: 0, sh: 0, wet: 0, sl: 0, ed: 0, y: 0, wy: 0, rk: 0, tree: null, td: 99, nx: 0, nz: 0, pt: 0, trees: NONE, rocks: NONE, cols: NONE, town: false };
function look(x, z) {
  E.g = maskAt(x, z, 0); E.fl = maskAt(x, z, 1); E.dry = maskAt(x, z, 2); E.sh = clamp(maskAt(x, z, 3) * 2.7, 0, 1); E.ed = roadEdge(x, z); E.pt = paintAt(x, z);
  E.y = hAt(x, z); E.wy = E.y - waterLv(); const a = hAt(x + .7, z) - hAt(x - .7, z), b = hAt(x, z + .7) - hAt(x, z - .7); E.nx = -a / 1.4; E.nz = -b / 1.4; E.sl = hyp(a, b) / 1.4;
  E.wet = 0; if (E.wy < 2.6) { let w = 0; for (let k = 0; k < 6; k++) { const an = k * 1.047, r = k & 1 ? 3 : 6; if (wetAt(x + sin(an) * r, z + cos(an) * r)) w += k & 1 ? .5 : .3; } E.wet = mn(1, w) * (1 - ss(.5, 2.6, E.wy)); }
  E.rk = 0; for (const k of E.rocks) { const d = hyp(k.x - x, k.z - z) - k.r * .8; if (d < 1.1) E.rk = mx(E.rk, 1 - mx(d, 0) / 1.1); }
  E.tree = null; E.td = 99; for (const t of E.trees) { const d = hyp(t.x - x, t.z - z); if (d < E.td) { E.td = d; E.tree = t; } }
}
let OUT = null;
const LIT = new Set(['litter', 'maple', 'ginkgo', 'petals', 'blades'].map(k => SPX[k]));
const put = (sp, x, z, y, yaw, sc, seed, tint, ex) => { (OUT[sp] || (OUT[sp] = [])).push(x, y, z, yaw, sc, seed, tint || 0, ex || 0, E.nx, E.nz, E.sh, LIT.has(sp) ? E.g * .24 : 0); };
function choose(u, L) { let s = 0; for (let i = 0; i < L.length; i += 2) { s += mx(0, L[i + 1]); if (u < s) return SPX[L[i]]; } return -1; }
const bare = (x, z) => { const D = x < -366 || x > 366 ? XX.rsite && XX.rsite.realmAt && XX.rsite.realmAt(x, z) : null; if (D) return !!D.bare; const Z = XX.mz; return !!Z && x > 590 && x < 910 && z > -220 && z < 20 && WO.low && Z.mask(1200 - x, z - 300) > .5; };   // 魔宗城寨：黑礫地，不長花草   // 祕境裡鋪了石板的場地不長草、不散石子
function genTall(ci, cj) {
  if (bare(ci * 8 + 4, cj * 8 + 4)) return;
  const x0 = ci * 8, z0 = cj * 8, K = 6, st = 8 / K;
  for (let q = 0; q < K * K; q++) {
    const qq = (q * 23) % 36, a = qq % K, b = qq / K | 0, x = x0 + (a + .1 + .8 * hsh(ci * 64 + a, cj * 64 + b, 1)) * st, z = z0 + (b + .1 + .8 * hsh(ci * 64 + a, cj * 64 + b, 2)) * st, u = hsh(ci * 64 + a, cj * 64 + b, 3), s = hsh(ci * 64 + a, cj * 64 + b, 4);
    if (!WO.low && hAt(x, z) < -6) continue; look(x, z); if (E.ed < .75 || E.sl > 1.3) continue; const water = E.wet > .15 && E.wy < .75;
    if (E.g < .07 && !water && !(E.sh > .5 && E.g > .03)) continue; if (E.pt > .42 && !water && E.sh < .25 && E.td > 7 && u > .05) continue; if (E.wy < -.02 && !(water && E.wy > -.50)) continue;
    const n1 = noi(x * .10, z * .10), n2 = noi(x * .26 + 40, z * .26), n3 = noi(x * .17 - 60, z * .17 + 9), veg = ss(.05, .30, E.g + E.sh * .3) * (E.pt > .42 ? .5 : 1) * (E.town ? .35 : 1), op = 1 - E.sh, far = ss(1.2, 3.4, E.ed), sl = E.sl; let k = -1;
    if (water && !E.town) k = choose(u, ['reed', .80 * ss(.40, .54, n1) * ss(1.6, 3.4, E.ed), 'cattail', .60 * ss(.52, .38, n1) * ss(.30, .50, n2) * ss(1.4, 3, E.ed), 'iris', E.wy > .02 ? .30 * ss(.45, .65, n3) : 0, 'juncus', E.wy > .02 ? .30 : 0, 'taro', E.wy > .05 ? .10 * E.sh + .04 : 0]);
    if (k < 0 && E.wy > .04) {
      const tE = E.tree ? 1 - ss(canopyR(E.tree) * .8, canopyR(E.tree) * 1.6, E.td) : 0, edge = E.tree ? ss(1, canopyR(E.tree) * .7, E.td) * tE : 0, v2 = (u * 7.13) % 1;
      k = choose(v2, ['fernA', veg * far * (.80 * E.sh * ss(.30, .48, n1) + .14 * E.rk + .12 * ss(.35, .8, sl) + .16 * tE * ss(.3, .5, n1)), 'fernA2', veg * far * (.70 * E.sh * ss(.64, .48, n1) + .06 * E.rk + .10 * tE * ss(.6, .4, n1)), 'fernB', veg * (.16 * E.sh + .22 * E.rk + .06 * E.wet + .05 * ss(.4, .9, sl)),
        'taro', veg * far * E.sh * (.16 * ss(.62, .78, n2) + .3 * E.wet), 'hosta', veg * E.sh * .15 * ss(.50, .68, n3), 'nettle', veg * (.06 + .16 * edge + .12 * E.sh) * ss(.50, .72, n2), 'balsam', veg * (.05 * E.sh + .12 * E.wet) * ss(.5, .7, n3),
        'shrub', veg * ss(2.5, 5, E.ed) * (.022 + .17 * edge + .05 * E.sh + .05 * ss(.3, .8, sl)) * ss(.42, .62, n1), 'azalea', veg * ss(2.2, 4, E.ed) * (.012 + .10 * edge + .04 * ss(.25, .7, sl)) * ss(.56, .70, n3), 'nandina', veg * ss(2.5, 5, E.ed) * (.004 + .06 * edge) * ss(.50, .36, n1),
        'sedge', .3 * veg * (.05 + .17 * E.sh + .10 * E.rk) * ss(.40, .62, n2), 'juncus', .3 * veg * op * (.035 + .3 * E.wet) * ss(.55, .75, n1), 'iris', veg * .25 * E.wet, 'bell', veg * op * .16 * ss(.2, .6, E.fl + .15) * ss(.60, .72, n3), 'aster', veg * op * .22 * ss(.15, .6, E.fl + .12) * ss(.58, .72, n2), 'leopard', veg * op * .10 * ss(.2, .6, E.fl + .12) * ss(.38, .28, n3)]);
    }
    if (k < 0) continue; const sp = SPEC[k], sc = .74 + .52 * s; if (!clear(x, z, E.y, mn(sp.r * .55, .42), E)) continue;
    put(k, x, z, E.y, hsh(ci * 64 + a, cj * 64 + b, 5) * TAU, sc, s, hsh(ci * 64 + a, cj * 64 + b, 6));
  }
  // ivy round trunks (and up garden walls below)
  for (const t of E.trees) { if (Math.floor(t.x / 8) !== ci || Math.floor(t.z / 8) !== cj || t.s < .7 || (t.type === 1 && Math.floor(t.seed || 0) === 4)) continue; const h = hsh(Math.round(t.x * 10), Math.round(t.z * 10), 7); look(t.x, t.z); if (E.g < .06 && E.sh < .4 || E.ed < 1 || h > .30 + .30 * E.sh) continue; const R0 = trunkR(t) * .98; for (let m = 0; m < (h < .16 ? 2 : 1); m++) { const yaw = h * 40 + m * 2.7; put(SPX.ivy, t.x + sin(yaw) * R0, t.z + cos(yaw) * R0, E.y, yaw, .85 + h, h, h * 3 % 1, R0); } }
  const S0 = XX.solid; if (S0 && S0.blocked) for (let m = 0; m < 5; m++) {
    const x = x0 + 8 * hsh(ci, cj, 20 + m), z = z0 + 8 * hsh(ci, cj, 40 + m); if (maskAt(x, z, 0) < .12 || roadEdge(x, z) < 1.6) continue; const y = hAt(x, z); if (S0.blocked(x, z, y, .1) || !S0.blocked(x, z, y, 1.3)) continue;
    let bd = 9, by = 0; for (let k = 0; k < 16; k++) { const a = k * TAU / 16; for (let d = .15; d < 1.4 && d < bd; d += .15) if (S0.blocked(x + sin(a) * d, z + cos(a) * d, y + .3, .05)) { bd = d; by = a; break; } } if (bd > 1.3) continue;
    const wall = (o, h) => { const px = x + cos(by) * o, pz = z - sin(by) * o; for (let d = mx(0, bd - .3); d < bd + .35; d += .04) if (S0.blocked(px + sin(by) * d, pz + cos(by) * d, y + h, .02)) return d; return -1; };
    const d0 = wall(0, .2), dA = wall(-.6, .2), dB = wall(.6, .2); if (d0 < 0 || dA < 0 || dB < 0 || abs(dA - d0) > .12 || abs(dB - d0) > .12) continue; const px = x + sin(by) * d0, pz = z + cos(by) * d0; look(x, z); if (E.wy < .1) continue; put(SPX.ivy, px, pz, hAt(px, pz), by + Math.PI, .8 + .4 * hsh(ci, cj, 60 + m), hsh(ci, cj, 61 + m), .5, 400); }
}
function genSmall(ci, cj) {
  if (bare(ci * 4 + 2, cj * 4 + 2)) return;
  const x0 = ci * 4, z0 = cj * 4, K = 6, st = 4 / K;
  for (let q = 0; q < K * K; q++) {
    const qq = (q * 23) % 36, a = qq % K, b = qq / K | 0, H = c => hsh(ci * 64 + a + 9e5, cj * 64 + b, c), x = x0 + (a + .1 + .8 * H(1)) * st, z = z0 + (b + .1 + .8 * H(2)) * st, u = H(3), s = H(4);
    if (!WO.low && hAt(x, z) < -6) continue; look(x, z); if (E.ed < .12 || E.sl > 1.2 || E.wy < .03) continue; if (E.g < .05 && !(E.ed < 1.2 && E.g > .02) && E.sh < .35) continue; if (E.g < .02) continue;
    const n1 = noi(x * .22 + 11, z * .22), n2 = noi(x * .5 - 30, z * .5 + 6), n3 = noi(x * .13 + 70, z * .13), veg = ss(.03, .25, E.g + E.sh * .3) * (E.pt > .42 ? .25 : 1), rim = 1 - ss(.9, 2.4, E.ed), t = E.tree, tt = t ? Math.floor(t.seed || 0) : 0, can = t ? 1 - ss(canopyR(t) * .75, canopyR(t) * 1.35, E.td) : 0, ft = t ? 1 - ss(trunkR(t) + .1, trunkR(t) + 1.2, E.td) : 0, bam = t && t.type === 1 && tt === 4 ? 1 : 0, con = t && t.type === 2 ? 1 : 0;
    const lit = E.town && E.ed < 3 ? .3 : 1, dead = mx(can, E.sh > .45 ? .5 : 0) * lit;
    let k = choose(u, ['clover', veg * .26 * ss(.56, .70, n1) * (1 - .7 * E.sh) * (1 - .5 * can), 'plantain', veg * (.02 + .12 * rim) * (1 - .6 * E.sh), 'moss', veg * (.12 * E.sh * ss(.45, .65, n2) + .30 * E.rk + .16 * ft * (1 - bam) + .05 * E.wet),
      bam ? 'blades' : tt === 2 ? 'maple' : tt === 1 ? 'ginkgo' : tt === 3 ? 'petals' : 'litter', dead * (tt >= 1 && tt <= 3 ? .50 : con ? .14 : .34) * (.4 + .9 * n2), 'twig', dead * .045 + .004, 'mush', E.sh * .022 * ss(.5, .7, n3) + .03 * ft * (1 - bam), 'mushW', E.sh * .018 * ss(.5, .3, n3),
      'pebble', (.03 + .10 * rim) * ss(.3, .7, n1 + .1) + .10 * ss(.35, .8, E.sl) + .16 * E.rk + .30 * E.wet * ss(.5, .15, E.wy), 'shoot', bam * .035 * can]);
    if (k < 0) continue; const sp = SPEC[k]; if (E.ed < .5 && k !== SPX.pebble && k !== SPX.plantain && k !== SPX.litter) continue; if (!clear(x, z, E.y, .16, E)) continue;
    put(k, x, z, E.y, H(5) * TAU, .75 + .5 * s, s, H(6));
  }
}
function genCell(layer, ci, cj) {
  const sz = layer ? 4 : 8, gi = Math.floor(ci * sz / 8), gj = Math.floor(cj * sz / 8), k = GK(gi, gj), bx = ci * sz + sz / 2, bz = cj * sz + sz / 2;
  E.trees = tGrid.get(k) || NONE; E.rocks = rGrid.get(k) || NONE; const C = XX.colliders || NONE; E.cols = NONE; for (const c of C) { if (!c) continue; const r = (c.hw == null ? c.r || 0 : hyp(c.hw, c.hd)) + sz * .75 + 1; if (abs(c.x - bx) < r && abs(c.z - bz) < r) { if (E.cols === NONE) E.cols = []; E.cols.push(c); } }
  E.town = !WO.low && !!(XX.world && XX.world.town && XX.world.town.isTown && XX.world.town.isTown(bx, bz));
  OUT = {}; (layer ? genSmall : genTall)(ci, cj);
  return pack(layer, bx, bz, sz * .71);
}
function pack(layer, bx, bz, r) {
  const ks = Object.keys(OUT).map(Number); let n = 0; for (const s of ks) n += OUT[s].length; const D = new Float32Array(n), sp = []; let o = 0, y0 = 1e9, y1 = -1e9;
  for (const s of ks) { D.set(OUT[s], o); sp.push([s, o, OUT[s].length / FI]); for (let i = 1; i < OUT[s].length; i += FI) { const y = OUT[s][i]; if (y < y0) y0 = y; if (y > y1) y1 = y; } o += OUT[s].length; }
  return { layer, x: bx, z: bz, r, D, sp, y0: y0 - .2, y1: y1 + (layer ? .4 : 2.1), n: n / FI };
}
// plants set by hand (gardens, pots, ruins): U.add([{ id, x, z, y?, yaw?, s?, tint?, R? }, …]) → remove(); keep a group within ~10 m
const extra = [];
U.add = list => { OUT = {}; let x = 0, z = 0, r = 0; for (const o of list) { x += o.x / list.length; z += o.z / list.length; } for (const o of list) { r = mx(r, hyp(o.x - x, o.z - z)); E.sh = clamp(maskAt(o.x, o.z, 3) * 2.7, 0, 1); E.nx = E.nz = 0; const h = hsh(Math.round(o.x * 20), Math.round(o.z * 20), 9); put(SPX[o.id], o.x, o.z, o.y == null ? hAt(o.x, o.z) : o.y, o.yaw == null ? h * TAU : o.yaw, o.s || 1, h, o.tint == null ? .5 : o.tint, o.R || 0); } const c = pack(SPEC[SPX[list[0].id]].layer, x, z, r + .5); extra.push(c); return () => { const i = extra.indexOf(c); if (i >= 0) extra.splice(i, 1); }; };
U.ids = SPEC.map(s => s.id);
// Grass and flowers must not grow through floors: 1 m cells covered by a walkable floor are marked in the engine's cut map (cutData, time 1e9 = never).
// The map is shared by both worlds, so the marks are undone when the world changes. Runs a slice per frame.
const FL = { w: null, j: 1024, sig: '', marks: [] };
function cutUp(a, b) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, cutTex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, a, 1024, b - a, gl.RED, gl.FLOAT, cutData, a * 1024); gl.activeTexture(gl.TEXTURE0); }
function floors(ms) {
  const S0 = XX.solid; if (!S0 || !S0.ground || typeof cutData === 'undefined' || !cutData) return; const sig = S0.stats.tris + '/' + S0.stats.bodies;
  if (FL.w !== WO.low) { if (FL.marks.length) { for (const m of FL.marks) if (cutData[m[0]] === 1e9) cutData[m[0]] = m[1]; cutUp(0, 1024); } FL.marks = []; FL.w = WO.low; FL.j = 0; FL.sig = sig; }
  if (FL.sig !== sig) { FL.sig = sig; FL.j = 0; } if (FL.j >= 1024) return;
  const t0 = performance.now(), ox = WO.low ? WO.x : 0, oz = WO.low ? WO.z : 0, a = FL.j; let hit = false; const cov = (x, z) => { if (WO.low && XX.grassCut && XX.grassCut(x, z)) return 1; const y = hAt(x, z), g = S0.ground(x, z, y + .95); return g != null && g > y + .035 ? 1 : 0; };
  for (; FL.j < 1024 && performance.now() - t0 < ms; FL.j++) for (let i = 0; i < 1024; i++) { const x = i - HALF + .5 + ox, z = FL.j - HALF + .5 + oz; if (maskAt(x, z, 0) < .015 && maskAt(x, z, 1) < .015) continue; const k = FL.j * 1024 + i; if (cutData[k] === 1e9 || !cov(x, z)) continue; if (cov(x - .32, z - .32) + cov(x + .32, z - .32) + cov(x - .32, z + .32) + cov(x + .32, z + .32) < 3) continue; FL.marks.push([k, cutData[k]]); cutData[k] = 1e9; hit = true; }
  if (hit) cutUp(a, FL.j); U.stats.floors = FL.marks.length;
}
const interList = () => { const p = XX.playerFx; const L = p && p.interactables; return Array.isArray(L) ? L.filter(o => !o.mover) : NONE; };      // mover：會走動的（隨行靈獸），不替它清草
function flush() { cells.clear(); queue.length = 0; }
let itT = 0;
function watch() {
  if (sigW !== WO.low || !tGrid) { sigW = WO.low; sigT = -1; flush(); }
  if (sigT !== trees.length || sigR !== rocks.length) { sigT = trees.length; sigR = rocks.length; tGrid = gridOf(trees, t => canopyR(t) * 1.7 + 1); rGrid = gridOf(rockList(), r => r.r + 1.5); flush(); }
  if (--itT < 0) { itT = 40; const L = interList(); INTER = L; let ch = false; if (L.length !== seenIt.size || !L.every(o => seenIt.has(o) && seenIt.get(o) === o.x + o.z)) ch = true; if (ch) { const old = seenIt; seenIt = new Map(); for (const o of L) { if (!isFinite(o.x)) continue; seenIt.set(o, o.x + o.z); if (old.get(o) !== o.x + o.z) for (const [k, c] of cells) if (abs(c.x - o.x) < c.r + 1.4 && abs(c.z - o.z) < c.r + 1.4) cells.delete(k); } } }
}
const lvT = (n, l) => { const q = n === 'low' ? 0 : n === 'med' ? 1 : n === 'high' ? 2 : 3; return AQ.on && l >= 3 ? 0 : AQ.on && l >= 2 ? mn(q, 1) : q; };
const tier = () => lvT(GQ.q('grass'), GQ.l('grass')), tierC = () => GQ.own('grass') ? lvT(qName, AQ.lvl) : tier();      // 草地 (04-gq.js); tierC: the shrubs other modules handed in (XX.under.add) follow 畫質, because the city's meshes leave theirs out at that level (99-qz-build.js)
const DIST = [0, .62, 1, 1.9], DENS = [0, .55, 1, 1];
// make sure the cells round (cx,cz) exist; a few per frame, near ones first
function fill(cx, cz, k, ms) {
  let worst = null, n = 0; const t0 = performance.now(), todo = [];
  for (let layer = 0; layer < 2; layer++) { const sz = layer ? 4 : 8, R0 = (layer ? 24 : 95) * k, i0 = Math.floor((cx - R0) / sz), i1 = Math.floor((cx + R0) / sz), j0 = Math.floor((cz - R0) / sz), j1 = Math.floor((cz + R0) / sz);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = hyp(i * sz + sz / 2 - cx, j * sz + sz / 2 - cz); if (d > R0) continue; const key = (i + 4096) * 16384 + (j + 4096) * 2 + layer; if (!cells.has(key)) todo.push([d, layer, i, j, key]); } }
  if (!todo.length) return 0; todo.sort((a, b) => a[0] - b[0]);
  for (const t of todo) { cells.set(t[4], genCell(t[1], t[2], t[3])); n++; if (performance.now() - t0 > ms) break; }
  if (cells.size > 3600) for (const [key, c] of cells) if (hyp(c.x - cx, c.z - cz) > Math.max(170, 115 * k)) cells.delete(key);
  U.stats.genMs = +(performance.now() - t0).toFixed(2); U.stats.cells = cells.size; return todo.length - n;
}

// ====================================================================================================
// 3. shaders
// ====================================================================================================
const VS = `layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aU;layout(location=3) in vec4 aC;layout(location=4) in vec4 iA;layout(location=5) in vec4 iB;layout(location=6) in vec4 iC;
uniform vec4 uUD; // fade start, fade end, follow ground, wrap
uniform vec4 uUP; // camera -> hero line: hero xyz, on
uniform vec2 uUL; // detail level: border distance (0: no fade), 0 near mesh / 1 far mesh
flat out float vLf;
out vec3 vPos;out vec3 vN;flat out float vPt;out vec4 vU;out vec3 vC;out vec4 vI; // vI: translucency, seed, contact ao, shade
void main(){
 vec3 b=iA.xyz;float dc=distance(b,uCam),sd=iB.y,sc=iB.x,k=1.-smoothstep(uUD.x,uUD.y,dc*(1.25-.42*fract(sd*7.7)));
 if(uUP.w>.5&&uUP.w<1.5){vec3 sg=uUP.xyz-uCam,q=b+vec3(0.,.35,0.)-uCam;float L2=dot(sg,sg);if(L2>1.){float t=clamp(dot(q,sg)/L2,0.,1.);k*=max(smoothstep(.35,.95,length(q-sg*t)),smoothstep(.86,.97,t));}k*=smoothstep(.5,1.3,dc);}   // nothing tall between the camera and the hero
 float ct=texelFetch(uCut,ivec2(clamp(b.xz-uWO.xz+HALF,vec2(0),vec2(1023.))),0).r;k*=uUD.z>.5?1.:mix(.12,1.,smoothstep(0.,30.,uTime-ct));
 if(k<.02){gl_Position=vec4(2.,2.,2.,1.);vPos=vec3(0);vN=vec3(0,1,0);vLf=0.;vPt=0.;vU=vec4(0);vC=vec3(0);vI=vec4(0);return;}
 vLf=uUL.x>0.?clamp((distance(b.xz,uCam.xz)/uUL.x-.86)*7.5,0.,1.):0.;vLf=uUL.y>.5?(uUL.x>0.?vLf-1.:0.):vLf;   // the two meshes of a plant dissolve into each other over the last 13 % before the border: > 0 this share of the near mesh is gone, < 0 this share of the far one
 vec3 p=aP.xyz*sc,n=aN.xyz;float c=cos(iA.w),s=sin(iA.w);
 if(uUD.w>.5){float R=iB.w,a=clamp(p.x/R,-3.1,3.1),r=R*(1.+.32*exp(-p.y*2.6)*step(R,99.))+p.z*k,ca=cos(a),sa=sin(a);p=vec3(sa*r,p.y*k,ca*r-R);n=vec3(n.x*ca+n.z*sa,n.y,n.z*ca-n.x*sa);if(p.y<.06){vec2 w=b.xz+vec2(c*p.x+s*p.z,-s*p.x+c*p.z);p.y+=hgt(w)-b.y;}}
 else p*=k;
 vec3 w=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);
 if(uUD.z>.5){w.y+=hgt(b.xz+w.xz)-b.y+iC.w*aU.w; // litter: some leaves hang in the grass
 n=normalize(n+vec3(iC.x,0.,iC.y)*max(n.y,0.));}
 else if(uUD.w<.5){w.y+=dot(w.xz,-iC.xy)*.55*exp(-p.y*6.);n=normalize(n+vec3(iC.x,0.,iC.y)*.25);}
 float sw=aP.w*sc*sc;
 if(sw>.0005){vec2 wd=uWind.xy;float g=gust(b.xz),f=sin(uTime*(1.7+sd)+dot(w.xz+b.xz,vec2(1.9,1.4))+sd*6.28),f2=sin(uTime*(4.1+sd*2.)+aU.y*3.+aP.x*21.+aP.z*17.);
  w.xz+=wd*uWind.z*sw*(.35+1.5*g+.35*f)+vec2(-wd.y,wd.x)*uWind.z*sw*f*.25;w.y+=uWind.z*sw*f2*.10-sw*g*uWind.z*.25;
  vec2 fuv=(b.xz-uField0.xy)/uField0.z+.5;float fe=smoothstep(0.,.1,min(min(fuv.x,fuv.y),min(1.-fuv.x,1.-fuv.y)));if(fe>0.){vec2 pu=(texture(uField,fuv).xy*.6+texture(uTrample,fuv).xy*.9)*fe;float l=min(length(pu),1.),m=min(sw*5.,w.y*.8+.01);w.xz+=pu*m;w.y-=l*m*.55;}}
 vPos=b+w;vN=n;vPt=aN.w;vU=aU;vI=vec4(aC.a,sd,clamp(aP.y*sc*5.+.22,0.,1.),iC.z);
 vC=aC.rgb*(.86+.28*iB.z)*mix(vec3(1.06,1.,.88),vec3(.93,1.,1.06),fract(sd*3.7));
 gl_Position=uVP*vec4(vPos,1.);}`;
const FS = `${window.XM_GLSL}
${PLANT_GLSL}
uniform vec4 uUP;flat in float vLf;in vec3 vPos;in vec3 vN;flat in float vPt;in vec4 vU;in vec3 vC;in vec4 vI;out vec4 o;
void main(){if(vPos.y<uClipY)discard;if(vLf!=0.&&(vLf>0.?SM_IGN<vLf:SM_IGN>=1.+vLf))discard;
 if(uUP.w>1.5){vec3 dc=vPos-uCam;float oc=smoothstep(2.4,5.2,length(dc));vec3 sg=uUP.xyz-uCam;float L2=dot(sg,sg);if(L2>1.){float t=clamp(dot(dc,sg)/L2,0.,1.),dl=length(dc-sg*t);oc=min(oc,max(smoothstep(.8,2.3,dl),smoothstep(.72,.9,t)));}
  if(oc<.999&&hash12(floor(gl_FragCoord.xy)+vI.y*9.)>oc)discard;}   // ivy goes with its trunk (treeFS, uOccP)
 int P=int(vPt+.5);vec3 V=normalize(uCam-vPos),N=normalize(vN),Ng=N;float d=distance(uCam,vPos),px=length(fwidth(vU.xy)),u=vU.x,v=vU.y,A=vU.z,al=1.;
 vec3 c=vC,tr=vec3(0.);float ao=mix(.30,1.,vI.z)*mix(1.,.86,vI.w),gl0=.5;bool face=dot(N,V)>=0.;
 float n1=vnoise(vPos.xz*31.+vPos.y*23.+vI.y*91.),det=1.-smoothstep(.10,.45,px);vec3 c2=vec3(0.);bool mat=false;float rough=.9;
 if(P==0||P==2||P==4||P==8){if(!face)N=-N;}
 if(P==0){ // ---- leaves: A 0 pinnate, 1 parallel, 2 fern pinna, 3 toothed, 4 broad heart, 5 trifoliate
  float e=abs(u);
  if(A>1.5&&A<2.5){float lo=vU.w;if(lo>.5){float w=1.-abs(fract(v*lo-e*.42)*2.-1.),lim=mix(.62,1.,pow(w,.55));lim=mix(lim,.88,smoothstep(.12,.5,px));al=smoothstep(lim+px*.7,lim-px*.7,e);if(al<.35)discard;c*=mix(1.,.80+.28*w,det);}c*=1.-.22*(1.-smoothstep(.0,.16,e))*det;gl0=.35;}
  else if(A>.5&&A<1.5){float r=sin(u*17.)*.5+.5;c*=1.+(.12*r-.06)*det*(1.-smoothstep(.5,1.,px*17.));c*=1.+.10*(1.-smoothstep(0.,.14,e));}
  else{float nv=A>4.5?5.:A>3.5?5.:7.,q=abs(fract((v-e*(A>3.5?.38:.30))*nv)-.5),vein=max(1.-smoothstep(.02,.09,q),1.-smoothstep(.015,.07,e));
   vein*=det*(1.-smoothstep(.12,.30,px*nv*.5));c*=1.+.16*vein;c*=1.+.10*(q-.25)*det;N=normalize(N+(q-.25)*.35*det*vec3(sin(vI.y*9.),0.,cos(vI.y*9.)));
   if(A>2.5&&A<3.5){float t=abs(fract(v*max(vU.w,6.)+e*.6)-.5)*2.;al=smoothstep(.0,px*1.2+.02,1.-.16*t*det-e);if(al<.35)discard;}
   if(A>4.5){float ch=smoothstep(.10,.02,abs(length(vec2(u*.8,v-.12))-.42));c=mix(c,vec3(.52,.60,.42),ch*.35*det);}}
  c*=.86+.28*n1;c=mix(c,vec3(.46,.40,.18),smoothstep(.80,1.,n1*.6+.45*fract(vI.y*17.+floor(vPos.y*40.)*.37))*.5);
  if(!face){c=mix(c,vec3(dot(c,vec3(.33)))*1.25,.30)*1.08;gl0*=.3;}
  tr=c*vec3(1.28,1.22,.55)*vI.x;}
 else if(P==1){c*=.88+.2*n1;gl0=.3;tr=c*.35;}
 else if(P==2){ // petals: A 0 plain, 1 veined, 2 ray, 3 iris fall, 4 spotted
  float s=sin(u*21.+n1*2.);if(A>.5&&A<1.5)c*=1.-.14*smoothstep(.5,1.,s)*(1.-v*.6)*det;else if(A>1.5&&A<2.5)c*=.90+.12*cos(u*9.);
  else if(A>2.5&&A<3.5)c=mix(c,mix(vec3(.88,.84,.70),vec3(.30,.20,.46),smoothstep(-.2,.6,s)),smoothstep(.55,.15,v)*.8);
  else if(A>3.5){float sp=smoothstep(.72,.80,vnoise(vec2(u*4.,v*9.)+vI.y*30.));c=mix(c,vec3(.45,.08,.04),sp*.85*det*smoothstep(1.,.75,v));}
  gl0=.2;tr=c*.95;ao=max(ao,.8);}
 else if(P==4){ // dead leaves; A 1 parallel, 3 petal, 4 ginkgo, 5 maple (five points), 6 bamboo-shoot sheath
  float e=abs(u);if(A>4.5&&A<5.5){vec2 q=vec2(u,v*2.-.9);float a=atan(q.x,q.y+.45),r=length(vec2(q.x,q.y+.45)),lb=.46+.62*pow(abs(cos(a*2.35)),1.6)*(1.-.22*abs(a));al=smoothstep(lb+.03+px,lb-px,r);if(al<.35)discard;c*=1.-.25*(1.-smoothstep(.02,.10,abs(sin(a*2.35))))*det;}
  else if(A>3.5&&A<4.5){if(e>.96-.1*n1||(v>.72&&e<.05))discard;c*=.94+.10*sin(atan(u,v+.05)*60.)*det;}
  else if(A>5.5){float r=fract(v*7.);c=mix(c*.62,c*1.12,smoothstep(0.,.25,r));c*=.86+.28*vnoise(vec2(u*70.,v*9.));}
  else if(A<.5){float q=abs(fract((v-e*.32)*7.)-.5),ve=max(1.-smoothstep(.02,.10,q),1.-smoothstep(.02,.08,e))*det;c*=1.-.16*ve;c=mix(c,vec3(.17,.115,.075),smoothstep(.62,.86,n1)*.6);float h=vnoise(vec2(u*3.,v*4.)+vU.w*50.);if(h>.86&&det>.3)discard;c*=1.-.25*smoothstep(.75,1.,e);}
  c*=.84+.30*n1;ao=max(ao,.62);gl0=.28;tr=c*vec3(1.1,.95,.7)*vI.x;}
 else if(P==8){if(A<1.5){float nn=vnoise(vec2(u*4.+vI.y*31.,v*31.-abs(u)*6.));al=1.-smoothstep(.22,.55+.45*nn,abs(u)*(.7+.5*nn));al=mix(al,.75,smoothstep(.2,.6,px));if(al<.18)discard;c*=.80+.4*nn;tr=c*.9;}else{c*=.80+.35*vnoise(vPos.xz*900.+vPos.y*500.);gl0=0.;}}
 else if(P==9){c*=.75+.45*step(.4,vnoise(vPos.xz*1100.));gl0=.05;}
 else if(P==3){ // moss: cushions of upright shoots
  float f1=vnoise(vPos.xz*210.+vPos.y*150.),f2=vnoise(vPos.xz*62.+vPos.y*40.),k=1.-smoothstep(2.5,9.,d);vec3 g=vec3(vnoise(vPos.xz*210.+vec2(1.3,0.)+vPos.y*150.)-f1,0.,vnoise(vPos.xz*210.+vec2(0.,1.3)+vPos.y*150.)-f1);
  c=mix(c*.62,c*vec3(1.28,1.30,1.22),mix(.5,f1,k)*.7+.3*f2);N=normalize(N-g*.55*k);c=mix(c,vec3(.34,.30,.17),smoothstep(.70,.92,f2)*.3);ao=mix(.45,1.,smoothstep(.05,.8,v))*mix(1.,.72+.4*f1,k);gl0=0.;tr=c*vec3(1.1,1.2,.5)*.8;}
 else if(P==5||P==6){int L=P==5?ROCK_KARST:BARK_BROAD;XMat m=xmTri(L,vPos*(P==5?1.:1.)+vI.y*13.,N,P==5?2.2:5.,d);c2=xmTint(m,L,c);N=m.n;rough=m.rough;ao*=m.ao;mat=true;if(P==5){c2=mix(c*dot(c2,vec3(.33))/max(dot(c,vec3(.33)),.05),c2,.35);}if(P==5)c2=mix(c2,vec3(.23,.25,.12),smoothstep(.62,.85,vnoise(vPos.xz*19.+vI.y*7.))*smoothstep(.2,.8,N.y)*(.25+.6*vI.w));}
 else if(P==7){if(A<.5){float rm=smoothstep(.12,.42,v);c=mix(vec3(.66,.58,.45)*(.72+.28*sin(u*300.)*det),c*(.80+.35*n1),rm);c=mix(c,c*vec3(1.25,1.2,1.1),smoothstep(.75,1.,v)*.4);ao=mix(.42,1.,rm)*mix(.6,1.,vI.z);gl0=.55*rm;}else{c*=.80+.22*vnoise(vec2(u*60.,v*5.));ao=mix(.4,.9,v);gl0=.1;}tr=c*.35;}
 float sh=castShadow(vPos.xz);sh*=d<11.?treeSh(vPos,Ng):treeSh1(vPos,Ng);
 vec3 col=mat?xmLight(c2,N,V,vPos,rough,0.,ao,sh):sqrt(max(plLeaf(c,tr,N,V,ao,sh,gl0),0.));
 o=vec4(fog(col,vPos),al);}`;
const SFS = `in vec3 vPos;in vec3 vN;flat in float vPt;in vec4 vU;in vec3 vC;in vec4 vI;out vec4 o;void main(){if(vPt>7.5&&vPt<8.5&&abs(vU.x)>.25+.5*fract(vU.y*13.+vI.y*7.))discard;o=vec4(1.);}`;

// ====================================================================================================
// 4. per frame
// ====================================================================================================
const LIST = Array.from({ length: NS * 2 }, () => []);
function occupy(on) { const b = XX.route && XX.route.build; if (b && b.cfg) { if (on && b.cfg.under && !U._r) { U._r = true; b.cfg.under = false; } else if (!on && U._r) { U._r = false; b.cfg.under = true; } } }   // the plain ferns of 47-route-build stand in at quality low
const nearK = k => (GQ.u('grass') ? 1.5 : mn(k, 1)) * .84;                       // 極: the fine mesh of a plant half as far again (its thin leaves drown in the lawn beyond that)
function stage(vis, k, dens, cx, cz, only) {                             // copies the visible cells to STAGE; LIST[s*2+lod] = [first, count]
  const nk = nearK(k), lim = room(); for (const L of LIST) L.length = 0;
  for (const src of [gOn ? cells.values() : NONE, cOn ? extra : NONE]) for (const c of src) { if (!c.n) continue; const dx = c.x - cx, dz = c.z - cz, d = Math.sqrt(dx * dx + dz * dz) - c.r; if (d > (c.layer ? 24 : 95) * k || (only && (c.layer || d > only))) continue; if (!vis(c)) continue; for (const e of c.sp) { const s = SPEC[e[0]]; if (d > s.far * k || (only && !s.sh)) continue; const nr = s.near * nk; if (only || d > nr) LIST[e[0] * 2 + 1].push(c, e); else { LIST[e[0] * 2].push(c, e); if (d + c.r * 2 > nr * .86) LIST[e[0] * 2 + 1].push(c, e); } } }
  let n = 0;
  for (let q = 0; q < LIST.length; q++) {
    const L = LIST[q], n0 = n, nr = SPEC[q >> 1].near * nk, n1 = nr * nr * .74, n2 = nr * nr, far = q & 1;
    for (let i = 0; i < L.length; i += 2) {                             // cells that straddle the level border appear in both lists; each plant picks its side, between .86 and 1 of the border it is drawn in both and dissolves (uUL)
      const c = L[i], e = L[i + 1], D = c.D, m = mn(Math.ceil(e[2] * dens), lim - n), cut = !only && hyp(c.x - cx, c.z - cz) - c.r <= nr; if (m <= 0) break;
      for (let w = 0, a = e[1]; w < m; w++, a += FI) { if (cut) { const x = D[a] - cx, z = D[a + 2] - cz; const q2 = x * x + z * z; if (far ? q2 < n1 : q2 > n2) continue; } for (let t = 0, b = n * FI; t < FI; t++) STAGE[b + t] = D[a + t]; n++; }
    }
    L.first = n0; L.cnt = n - n0;
  }
  if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, room() * FI * 4, gl.DYNAMIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, STAGE, 0, n * FI); }
  return n;
}
function drawAll(p, k, st) {
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, ib); let tris = 0, dr = 0; const lU = p.u('uUD'), lP = p.u('uUP'), P = S.player, third = S.cam.dist > 0 && !window.LOOK;
  for (let i = 0; i < LIST.length; i++) { const L = LIST[i]; if (!L.cnt) continue; const s = SPEC[i >> 1], m = s.m[i & 1]; if (lU) gl.uniform4f(lU, s.far * k * .72, s.far * k, s.gnd ? 1 : 0, s.wrap ? 1 : 0); gl.uniform2f(p.u('uUL'), st ? s.near * nearK(k) : 0, i & 1); if (lP) gl.uniform4f(lP, P.x, P.y + 1, P.z, third && s.tall ? 1 : s.wrap && S.cam.dist > 0 ? 2 : 0);
    for (let a = 0; a < 3; a++) gl.vertexAttribPointer(4 + a, 4, gl.FLOAT, false, FI * 4, L.first * FI * 4 + a * 16); gl.drawElementsInstanced(gl.TRIANGLES, m[1], U.itype[0], m[0] * U.itype[1], L.cnt); tris += m[1] / 3 * L.cnt; dr++; }
  gl.bindVertexArray(null); if (st) stats.draws += dr; return [tris, dr];
}
let gOn = true, cOn = true, lateU = null, lateS = null;
function active() { if (!ready || !U.cfg.on || !XX.game || S.grass === false) return 0; const g = tier(), c = tierC(); gOn = g > 0; cOn = c > 0; return g || (c && extra.length ? 1 : 0); }
function draw(refl) {
  if (refl) return; const t = active(); occupy(t > 0 && gOn); if (XX.game && S.grass !== false) floors(U.sync ? 1e4 : 1); if (!t) { U.stats.inst = 0; return; }
  const c = S.cam.pos, k = DIST[t]; watch(); U.stats.left = gOn ? fill(c[0], c[2], k, U.sync ? 4000 : U.cfg.ms) : 0; U.k = k;
  const n = stage(q => boxVisible(q.x - q.r - .8, q.y0, q.z - q.r - .8, q.x + q.r + .8, q.y1, q.z + q.r + .8), k, DENS[t] * U.cfg.dens * (XX.grass ? XX.grass.k : 1), c[0], c[2], 0); U.stats.inst = n; if (!n) return;
  if (!prog) prog = program(VS, FS, 'under');
  gl.useProgram(prog); setCommon(prog); gl.disable(gl.CULL_FACE); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); const r = drawAll(prog, k, true); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); U.stats.tris = r[0]; U.stats.draws = r[1];
}
draw.label = 'under:draw';
function shadow(c) {
  if (c.i || c.low || !U.cfg.shadow || active() < 2 || !cells.size) return; const n = stage(q => c.vis(q.x, (q.y0 + q.y1) / 2, q.z, q.r + 1), U.k || 1, 1, S.cam.pos[0], S.cam.pos[2], 17); U.stats.shTris = 0; if (!n) return;
  if (!progSh) progSh = program(VS, SFS, 'underSh'); gl.useProgram(progSh); setCommon(progSh); gl.disable(gl.CULL_FACE); U.stats.shTris = drawAll(progSh, U.k || 1, false)[0];
}
shadow.label = 'under:shadow';
U.flush = flush; U.near = (x, z, r) => { const o = []; for (const c of cells.values()) for (const e of c.sp) for (let i = 0; i < e[2]; i++) { const q = e[1] + i * FI; if (hyp(c.D[q] - x, c.D[q + 2] - z) < r) o.push({ id: SPEC[e[0]].id, x: c.D[q], y: c.D[q + 1], z: c.D[q + 2], s: c.D[q + 4] }); } return o; };
U.sync = /swiftshader|llvmpipe|software/i.test(typeof gpuName === 'string' ? gpuName : '');     // screenshots: complete at once
function init() { buildMeshes(); prog = program(VS, FS, 'under'); progSh = program(VS, SFS, 'underSh'); ready = true; }
XX.onReady(() => { if (tier() > 0 || tierC() > 0) init(); else XX.tick.push(function underInit() { if (ready || !(tier() > 0 || tierC() > 0)) return; if (GQ.soft('grass') && !U.sync) { lateU = lateU || progLate(VS, FS); lateS = lateS || progLate(VS, SFS); const a = lateU(), b = lateS(); if (!a || !b) return; } init(); }); });
XX.draw.push(draw); XX.drawShadow.push(shadow);
