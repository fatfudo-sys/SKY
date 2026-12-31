// 71-mobkit.js — XX.mobKit, the creature kit (docs/VISUAL_SPEC.md §5, authoring guide: docs/modules/mobkit.md)
//   A. small maths            D. octree surface extraction      G. LODs (half-edge collapse, shared vertex buffer)
//   B. body description DSL   E. skin weights, AO, comb field   H. build job (time-sliced) and registry
//   C. blended volume field   F. paint pass
// 72-mobkit-anim.js = rig, gaits, springs; 72-mobkit-gl.js = instanced renderer; 72-mobs-flagship.js = 灰狼 / 山君 / 寒蛟.
// Model space: metres at scale 1, feet at y = 0, +Y up, +Z forward, +X = the creature's left. Colours are display-space albedo.
const XX = window.XX;
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sqrt = Math.sqrt, hyp = Math.hypot;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const nowMs = () => performance.now();

// ===============================================================================================================
// A. MATHS — Euler rotation order is Ry·Rx·Rz everywhere (yaw, then pitch, then roll), radians
// ===============================================================================================================
function eul(rx, ry, rz, o) {
  const cx = cos(rx), sx = sin(rx), cy = cos(ry), sy = sin(ry), cz = cos(rz), sz = sin(rz);
  o[0] = cy * cz + sy * sx * sz; o[1] = -cy * sz + sy * sx * cz; o[2] = sy * cx;
  o[3] = cx * sz; o[4] = cx * cz; o[5] = -sx;
  o[6] = -sy * cz + cy * sx * sz; o[7] = sy * sz + cy * sx * cz; o[8] = cy * cx; return o;
}
const norm3 = v => { const l = hyp(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hash3 = (x, y, z) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise3(x, y, z) {               // value noise 0..1
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t, h = hash3;
  return l(l(l(h(ix, iy, iz), h(ix + 1, iy, iz), fx), l(h(ix, iy + 1, iz), h(ix + 1, iy + 1, iz), fx), fy),
    l(l(h(ix, iy, iz + 1), h(ix + 1, iy, iz + 1), fx), l(h(ix, iy + 1, iz + 1), h(ix + 1, iy + 1, iz + 1), fx), fy), fz);
}
const fbm3 = (x, y, z, n) => { let a = .5, s = 0, w = 0; for (let i = 0; i < (n || 3); i++) { s += a * noise3(x, y, z); w += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 5.3; z = z * 2.03 + 9.7; } return s / w; };
// Catmull–Rom through a list of points / numbers, u in 0..n-1
function spl(P, u) {
  const n = P.length, i = clamp(Math.floor(u), 0, n - 2), t = clamp(u - i, 0, 1), a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(n - 1, i + 2)];
  const f = (a, b, c, d) => .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  return typeof b === 'number' ? f(a, b, c, d) : b.map((_, k) => f(a[k], b[k], c[k], d[k]));
}

// ===============================================================================================================
// B. BODY DESCRIPTION
// ===============================================================================================================
const ELL = 0, CAP = 1, BOX = 2, TOR = 3, FUN = 4, VS = 20;
// surface modes (shader switch in 72-mobkit-gl.js)
const MODE = { fur: 0, scale: 1, pebble: 2, chitin: 3, skin: 4, feather: 5, stone: 6, wood: 7, bamboo: 8, bone: 9, cloth: 10, crystal: 11, metal: 12, eye: 13, fin: 14, hair: 15, leaf: 16, plate: 17 };

class Body {
  constructor(def) {
    this.def = def; this.bones = []; this.bi = Object.create(null); this.V = []; this.G = []; this.hard = []; this.pts = []; this.eyes = [];
    this.s = 1; this.sfx = ''; this.grp = -1; this.k = def.k || .03; this.res = def.res || .02; this.tag = null; this.q = 1; this.xs = [];
  }
  // ---- context ----
  // run fn twice: once for the creature's left (names get the suffix L), once mirrored (suffix R). Give coordinates for the left side.
  mirror(fn) { this.s = 1; this.sfx = 'L'; fn(1); this.s = -1; this.sfx = 'R'; fn(-1); this.s = 1; this.sfx = ''; }
  // volumes added inside fn are blended among themselves first and then joined to the rest of the body with radius k (toes, lips, fingers …)
  group(k, fn) { const o = this.grp; this.G.push(k * this.q); this.grp = this.G.length - 1; fn(); this.grp = o; }
  // default options for everything inside fn: {k, res, tag}
  with(o, fn) { const k = this.k, r = this.res, t = this.tag; if (o.k != null) this.k = o.k; if (o.res != null) this.res = o.res; if (o.tag != null) this.tag = o.tag; fn(); this.k = k; this.res = r; this.tag = t; }
  // everything placed inside fn is scaled by `s` about the point `at` (and moved by `by`): resize a head or a paw without touching its numbers. In the coat use v.local(at, s, by) for the original coordinates
  xf(at, s, by, fn) { this.xs.push([at, s, by || [0, 0, 0]]); this.q *= s; fn(); this.q /= s; this.xs.pop(); }
  _p(p) { let x = p[0], y = p[1], z = p[2]; for (let i = this.xs.length - 1; i >= 0; i--) { const t = this.xs[i], c = t[0], s = t[1], d = t[2]; x = c[0] + (x - c[0]) * s + d[0]; y = c[1] + (y - c[1]) * s + d[1]; z = c[2] + (z - c[2]) * s + d[2]; } return [x * this.s, y, z]; }
  _d(p) { return [p[0] * this.s, p[1], p[2]]; }                          // directions: mirrored only
  _b(n) {
    if (Array.isArray(n)) return [this._b(n[0])[0], this._b(n[n.length - 1])[0]];
    let i = this.bi[n + this.sfx]; if (i == null) i = this.bi[n]; if (i == null) throw new Error('mobKit: unknown bone "' + n + '" in ' + this.def.name); return [i, i];
  }
  _rot(r) { const m = new Float64Array(9); r = r || [0, 0, 0]; eul(r[0], r[1] * this.s, r[2] * this.s, m); return m; }
  // ---- bones: name, parent, joint position. opt.flow = fur/scale comb direction, opt.frame = [rx,ry,rz] axes used by pose rotations ----
  bone(n, parent, p, o) {
    o = o || {}; const b = { n: n + this.sfx, p: this._p(p), par: parent == null ? -1 : this._b(parent)[0], flow: o.flow ? norm3(this._d(o.flow)) : null, frame: o.frame ? this._rot(o.frame) : null };
    if (this.bi[b.n] != null) throw new Error('mobKit: bone ' + b.n + ' twice'); this.bi[b.n] = this.bones.length; this.bones.push(b); return this;
  }
  // straight or curved chain of n bones 'name0'..; pts = control points (spline)
  bones_(n, parent, pts, cnt, o) { for (let i = 0; i < cnt; i++) { const p = spl(pts, i / cnt * (pts.length - 1)); this.bone(n + i, i ? n + (i - 1) : parent, p, o); } return this; }
  // named anchor for v.near() in the coat function
  point(n, p) { this.pts.push({ n, p: this._p(p) }); return this; }
  // ---- volumes ----
  _add(t, bone, o, minR, f) {
    o = o || {}; const B = this._b(bone), k = (o.k != null ? o.k : this.k) * this.q;
    const v = { t, b0: B[0], b1: B[1], k, sk: o.sk != null ? o.sk : max(k, minR * .55), w: o.w != null ? o.w : 1, cut: !!o.cut, tag: o.tag || this.tag, grp: this.grp, side: this.s, sfx: this.sfx,
      res: (o.res != null ? o.res : this.res) * this.q, u0: 0, u1: 1, f, chain: null, c: null, R: 0, minR };
    if (!f.every(isFinite) || !isFinite(k + v.res + minR)) throw new Error('mobKit: bad numbers in volume ' + this.V.length + ' (bone ' + bone + ', tag ' + v.tag + ')');
    if (o.cut && o.w == null) v.w = 0; this.V.push(v); return v;
  }
  ell(bone, c, r, o) {                                                  // ellipsoid: centre, [rx, ry, rz] (or one radius); o.rot
    if (typeof r === 'number') r = [r, r, r]; r = r.map(x => x * this.q); c = this._p(c); const m = this._rot(o && o.rot), f = [c[0], c[1], c[2], m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8], r[0], r[1], r[2]];
    const v = this._add(ELL, bone, o, min(r[0], r[1], r[2]), f); v.c = c; v.R = max(r[0], r[1], r[2]); return this;
  }
  // tapered capsule a→b, radii ra→rb; bone may be [boneA, boneB] (weights run along it); o.bulge = extra belly radius in the middle;
  // o.flat = [axis, f]: thickness along `axis` multiplied by f (f < 1 thin, > 1 thick) — legs, tails, muscles
  cap(bone, a, b, ra, rb, o) {
    o = o || {}; a = this._p(a); b = this._p(b); ra *= this.q; rb *= this.q; const bu = (o.bulge || 0) * this.q, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1e-9;
    const f = [a[0], a[1], a[2], d[0], d[1], d[2], 1 / l2, ra, rb, bu, 0, 0, 0, 0]; if (o.flat) { const u = norm3(this._d(o.flat[0])); f[10] = u[0]; f[11] = u[1]; f[12] = u[2]; f[13] = 1 / o.flat[1] - 1; }
    const v = this._add(CAP, bone, o, min(ra, rb), f); v.c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; v.R = sqrt(l2) / 2 + max(ra, rb) * max(1, o.flat ? o.flat[1] : 1) + bu; return this;
  }
  // rounded box: centre, half sizes, corner radius
  box(bone, c, h, r, o) { if (typeof r !== 'number') { o = r; r = min(h[0], h[1], h[2]) * .3; } c = this._p(c); h = h.map(x => x * this.q); r *= this.q; const m = this._rot(o && o.rot), v = this._add(BOX, bone, o, min(h[0], h[1], h[2]) + r, [c[0], c[1], c[2], m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8], h[0], h[1], h[2], r]); v.c = c; v.R = hyp(h[0], h[1], h[2]) + r; return this; }
  // ring in the local XZ plane (axis = local Y): centre, ring radius, tube radius
  ring(bone, c, R, r, o) { c = this._p(c); R *= this.q; r *= this.q; const m = this._rot(o && o.rot), v = this._add(TOR, bone, o, r, [c[0], c[1], c[2], m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8], R, r]); v.c = c; v.R = R + r; return this; }
  // any signed distance function f(x, y, z) (x already un-mirrored), with bounding sphere c, R
  sdf(bone, c, R, fn, o) { c = this._p(c); R *= this.q; const s = this.s, v = this._add(FUN, bone, o, R * .3, [c[0], c[1], c[2]]); v.fn = s > 0 ? fn : (x, y, z) => fn(-x, y, z); v.c = c; v.R = R; return this; }
  // tube through control points: radii per point; bones = 'name' (bones name0..nameN-1 from bones_) or [names]; o.seg capsules; o.uv = [around, rowsPerMetre] → scale coordinates
  tube(bones, pts, radii, o) {
    o = o || {}; const bn = Array.isArray(bones) ? bones.map(b => this._b(b)[0]) : (() => { const a = []; for (let i = 0; ; i++) { const j = this.bi[bones + i + this.sfx] != null ? this.bi[bones + i + this.sfx] : this.bi[bones + i]; if (j == null) break; a.push(j); } return a.length ? a : [this._b(bones)[0]]; })();
    const n = o.seg || max(4, (pts.length - 1) * 4), P = pts.map(p => this._p(p)); let u = 0; const names = bn.map(i => i);
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, m = pts.length - 1, a = spl(P, t0 * m), b = spl(P, t1 * m), ra = this.q * max(.001, spl(radii, t0 * m)), rb = this.q * max(.001, spl(radii, t1 * m)), L = hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const s = this.s; this.s = 1; const sv = this.sfx; this.sfx = '';
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [a[0], a[1], a[2], d[0], d[1], d[2], 1 / (L * L || 1e-9), ra, rb, 0, 0, 0, 0, 0]; if (o.flat) { const q = norm3([o.flat[0][0] * s, o.flat[0][1], o.flat[0][2]]); f[10] = q[0]; f[11] = q[1]; f[12] = q[2]; f[13] = 1 / o.flat[1] - 1; }
      this.s = s; this.sfx = sv;
      const v = { t: CAP, b0: names[0], b1: names[0], k: o.k != null ? o.k : max(.004, min(ra, rb) * .5), sk: o.sk != null ? o.sk : max(.01, ra * .5), w: 1, cut: false, tag: o.tag || this.tag, grp: this.grp, side: this.s, sfx: this.sfx, res: o.res != null ? (typeof o.res === 'function' ? o.res(t0) : o.res) : this.res,
        u0: u, u1: u + L, f, minR: min(ra, rb), chain: { n: names, t0, t1, around: o.uv ? o.uv[0] : 0, rows: o.uv ? o.uv[1] : 0, up: o.up || [0, 1, 0] }, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], R: L / 2 + max(ra, rb) * max(1, o.flat ? o.flat[1] : 1) };
      this.V.push(v); u += L;
    }
    return this;
  }
}
// ---- hard-surface parts: separate sharp geometry bound to bones. Every part takes the common options
//   {mode, col, col2 (tip / second colour), rough, em (emissive 0..1), metal, lod (last LOD that still shows it, default 1), ghost (drawn translucent in the late pass), ao (default true)}
Object.assign(Body.prototype, {
  _h(o, d) { o = Object.assign({ mode: 'bone', col: [.8, .75, .65], col2: null, rough: .45, em: 0, metal: 0, lod: 1, ghost: false, ao: true, trans: 0, grp: '' }, d, o); const h = { o, P: [], N: [], C: [], U: [], T: [], B: [], I: [], I1: null }; this.hard.push(h); return h; },
  // curved tapered spike (claw, tooth, tusk, horn, thorn): base, tip, radius; o.bend = [x,y,z] offset of the mid control point, o.flat = [axis, f], o.seg/sides, o.pow taper exponent, o.ridge ring ridges (horn), o.twist
  spike(bone, a, b, r, o) {
    o = o || {}; const B = this._b(bone), h = this._h(o, { mode: 'bone' }); a = this._p(a); b = this._p(b); const q = this.q, bd = o.bend ? this._d(o.bend).map(x => x * q) : [0, 0, 0], sg = o.seg || 6, sd = o.sides || 7, c = [(a[0] + b[0]) / 2 + bd[0], (a[1] + b[1]) / 2 + bd[1], (a[2] + b[2]) / 2 + bd[2]];
    const at = t => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1], u * u * a[2] + 2 * u * t * c[2] + t * t * b[2]]; };
    this._tube(h, at, t => q * r * Math.pow(max(0, 1 - t), o.pow || .8) * (1 + (o.ridge ? .07 * sin(t * o.ridge * TAU) : 0)), sg, sd, t => [B[0], B[1], t], o); return this;
  },
  // round tube through points with bones along it: whiskers, antennae, vines, antler beams
  rod(bones, pts, radii, o) {
    o = o || {}; const h = this._h(o, { mode: 'bone' }), P = pts.map(p => this._p(p)), bn = (Array.isArray(bones) ? bones : [bones]).map(b => this._b(b)[0]), m = pts.length - 1, q = this.q;
    this._tube(h, t => spl(P, t * m), t => q * max(0, spl(radii, t * m)), o.seg || m * 4, o.sides || 6, t => { const u = t * (bn.length - 1), i = min(bn.length - 1, Math.floor(u)); return [bn[i], bn[min(bn.length - 1, i + 1)], u - i]; }, o); return this;
  },
  _tube(h, at, rad, sg, sd, bw, o) {
    const mk = (sg, sd, I) => {
      const base = h.P.length / 3, fl = o.flat ? norm3(this._d(o.flat[0])) : null, fk = o.flat ? o.flat[1] : 1; let up = null;
      for (let i = 0; i <= sg; i++) {
        const t = i / sg, p = at(t), q = at(min(1, t + .01)), q0 = at(max(0, t - .01)), d = norm3([q[0] - q0[0], q[1] - q0[1], q[2] - q0[2]]), r = rad(t), dr = (rad(min(1, t + .02)) - rad(max(0, t - .02))) / (hyp(q[0] - q0[0], q[1] - q0[1], q[2] - q0[2]) * 2 || 1);
        if (!up) up = abs(d[1]) < .9 ? [0, 1, 0] : [0, 0, 1]; let x = norm3(cross3(up, d)); const y = norm3(cross3(d, x)); up = y; const w = bw(t);
        for (let j = 0; j <= sd; j++) {
          const a = j / sd * TAU, c = cos(a), s = sin(a); let n = [x[0] * c + y[0] * s, x[1] * c + y[1] * s, x[2] * c + y[2] * s], e = [n[0] * r, n[1] * r, n[2] * r];
          if (fl) { const k = e[0] * fl[0] + e[1] * fl[1] + e[2] * fl[2]; e = [e[0] + fl[0] * k * (fk - 1), e[1] + fl[1] * k * (fk - 1), e[2] + fl[2] * k * (fk - 1)]; const kn = n[0] * fl[0] + n[1] * fl[1] + n[2] * fl[2]; n = norm3([n[0] + fl[0] * kn * (1 / fk - 1), n[1] + fl[1] * kn * (1 / fk - 1), n[2] + fl[2] * kn * (1 / fk - 1)]); }
          n = norm3([n[0] - d[0] * dr, n[1] - d[1] * dr, n[2] - d[2] * dr]);
          h.P.push(p[0] + e[0], p[1] + e[1], p[2] + e[2]); h.N.push(n[0], n[1], n[2]); h.T.push(d[0], d[1], d[2]); h.C.push(t); h.U.push(t, j / sd); h.B.push(w[0], w[1], w[2]);
        }
      }
      for (let i = 0; i < sg; i++) for (let j = 0; j < sd; j++) { const a = base + i * (sd + 1) + j, b = a + 1, c = a + sd + 1, d = c + 1; I.push(a, b, d, a, d, c); }
      const cb = h.P.length / 3, p = at(0), d = at(.02), n = norm3([p[0] - d[0], p[1] - d[1], p[2] - d[2]]), w = bw(0); h.P.push(p[0], p[1], p[2]); h.N.push(n[0], n[1], n[2]); h.T.push(n[0], n[1], n[2]); h.C.push(0); h.U.push(0, 0); h.B.push(w[0], w[1], w[2]);
      for (let j = 0; j < sd; j++) I.push(cb, base + j + 1, base + j);
    };
    mk(sg, sd, h.I); if (h.o.lod >= 1 && sg * sd > 14) { h.I1 = []; mk(max(2, sg >> 1), max(3, (sd >> 1) + 1), h.I1); if (h.o.far) { h.I2 = []; mk(3, 3, h.I2); } }
  },
  // eyeball: a true sphere shaded with sclera, iris, pupil, wet cornea and glint. pos, radius, gaze direction; o.iris, o.sclera, o.pupil (0 round … 1 vertical slit, -1 horizontal), o.irisR (fraction .3–.8), o.glow, o.lid colour used when it blinks
  eye(bone, c, r, dir, o) {
    o = o || {}; const B = this._b(bone)[0], h = this._h(o, { mode: 'eye', lod: 2 }); c = this._p(c); r *= this.q; const g = norm3(this._d(dir)), R = norm3(cross3([0, 1, 0], g)), U = cross3(g, R), n = o.seg || 12; h.eye = { iris: o.iris || [.75, .5, .12], sclera: o.sclera || [.5, .42, .34], pupil: o.pupil || 0, irisR: o.irisR || .62, glow: o.glow || 0, lid: o.lid || [.12, .09, .08] };
    this.eyes.push(c); const mk = (n, I) => {
      const base = h.P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= n * 2; j++) {
        const th = i / n * PI * .62, ph = j / (n * 2) * TAU, s = sin(th), a = s * cos(ph), b = s * sin(ph), d = cos(th), nn = [g[0] * d + R[0] * a + U[0] * b, g[1] * d + R[1] * a + U[1] * b, g[2] * d + R[2] * a + U[2] * b];
        h.P.push(c[0] + nn[0] * r, c[1] + nn[1] * r, c[2] + nn[2] * r); h.N.push(...nn); h.T.push(...g); h.C.push(0); h.U.push(a, b); h.B.push(B, B, 0);
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < n * 2; j++) { const a = base + i * (n * 2 + 1) + j, b = a + n * 2 + 1; I.push(a, b, b + 1, a, b + 1, a + 1); }
    }; mk(n, h.I); h.I1 = []; mk(5, h.I1); return this;
  },
  // eyeball + lids: a lid volume around the ball with an almond opening carved along the gaze. o.open = [half width, half height], o.tilt (outer corner up = negative on the left side), o.lid thickness, o.gaze = looking direction when it differs from the direction the opening faces; other options as eye()
  lidEye(bone, c, r, dir, o) {
    o = o || {}; const g = norm3(dir), yaw = Math.atan2(g[0], g[2]), pit = -Math.asin(g[1]), ld = o.lid != null ? o.lid : r * .25, op = o.open || [r * 1.1, r * .65], res = o.res || r * .3, tag = o.tag || 'lid';
    this.ell(bone, c, r + ld, { k: o.k || r * .8, res: res * 1.2, tag });
    this.ell(bone, [c[0] + g[0] * r * 1.02, c[1] + g[1] * r * 1.02, c[2] + g[2] * r * 1.02], [op[0], op[1], r * .95], { rot: [pit, yaw, o.tilt || 0], cut: true, k: r * .16, res });
    this.point('eye', c); return this.eye(bone, c, r, o.gaze || dir, Object.assign({}, o, { lid: o.lidCol }));
  },
  // mouth: a flat slit between upper jaw and lower jaw (so that turning `jaw` opens a real mouth) and a tongue. back / front = [x half width, y, z] at the corner and at the lips
  // The coat gets it as v.mouth() 0..1: paint it dark red, fur 0. o.gap = slit thickness, o.tongue = false to leave it out
  mouth(jaw, back, front, o) {
    o = o || {}; const g = o.gap || .005, q = this.q, S = 20, a = back, c = front, dy = c[1] - a[1], dz = c[2] - a[2], n = o.seg || 3; for (let i = 0; i < n; i++) { const t = (i + .5) / n, w = a[0] + (c[0] - a[0]) * t; this.box(jaw, [0, a[1] + dy * t, a[2] + dz * t], [max(.001, w), g * .15, dz / n * .5], g * .4, { rot: [Math.atan2(-dy, dz), 0, 0], cut: true, k: o.k || g * .8, res: o.res || g * 1.6 }); }
    (this.mouths || (this.mouths = [])).push([this._p(a), this._p(c), g * q]);
    if (o.tongue !== false) this.ball(jaw, [0, a[1] + dy * .55 - g * 1.1, a[2] + dz * .55], [(a[0] + c[0]) * .27, g * .9, dz * .40], { rot: [Math.atan2(-dy, dz), 0, 0], mode: 'skin', col: [.50, .20, .20], col2: [.62, .30, .29], rough: .3, lod: 0 }); return this;
  },
  // sphere / ellipsoid with crisp edges elsewhere in the body: beads, warts, spider eyes, buds
  ball(bone, c, r, o) {
    o = o || {}; if (typeof r === 'number') r = [r, r, r]; r = r.map(x => x * this.q); const B = this._b(bone)[0], h = this._h(o, { mode: 'skin' }), m = this._rot(o.rot); c = this._p(c);
    const mk = (n, I) => { const base = h.P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= n * 2; j++) { const th = i / n * PI, ph = j / (n * 2) * TAU, x = sin(th) * cos(ph), y = cos(th), z = sin(th) * sin(ph), p = [x * r[0], y * r[1], z * r[2]], q = norm3([x / r[0], y / r[1], z / r[2]]);
      h.P.push(c[0] + m[0] * p[0] + m[1] * p[1] + m[2] * p[2], c[1] + m[3] * p[0] + m[4] * p[1] + m[5] * p[2], c[2] + m[6] * p[0] + m[7] * p[1] + m[8] * p[2]); h.N.push(m[0] * q[0] + m[1] * q[1] + m[2] * q[2], m[3] * q[0] + m[4] * q[1] + m[5] * q[2], m[6] * q[0] + m[7] * q[1] + m[8] * q[2]);
      h.T.push(m[1], m[4], m[7]); h.C.push(1 - i / n); h.U.push(j / n, i / n); h.B.push(B, B, 0); }
      for (let i = 0; i < n; i++) for (let j = 0; j < n * 2; j++) { const a = base + i * (n * 2 + 1) + j, b = a + n * 2 + 1; I.push(a, a + 1, b + 1, a, b + 1, b); } }; mk(o.seg || 7, h.I); h.I1 = []; mk(4, h.I1); return this;
  },
  // solid of revolution about local Y: profile [[radius, y], …] — bamboo nodes, gourds, bells, collars
  lathe(bone, c, prof, o) {
    o = o || {}; prof = prof.map(p => [p[0] * this.q, p[1] * this.q]); const B = this._b(bone)[0], h = this._h(o, { mode: 'stone' }), m = this._rot(o.rot), sd = o.sides || 14; c = this._p(c); const n = prof.length;
    const mk = (sd, I) => { const base = h.P.length / 3; let len = 0, L = [0]; for (let i = 1; i < n; i++) { len += hyp(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]); L.push(len); }
      for (let i = 0; i < n; i++) { const a = prof[max(0, i - 1)], b = prof[min(n - 1, i + 1)], nx = b[1] - a[1], ny = a[0] - b[0], nl = hyp(nx, ny) || 1; for (let j = 0; j <= sd; j++) { const an = j / sd * TAU, C = cos(an), S = sin(an), p = [prof[i][0] * C, prof[i][1], prof[i][0] * S], q = [nx / nl * C, ny / nl, nx / nl * S];
        h.P.push(c[0] + m[0] * p[0] + m[1] * p[1] + m[2] * p[2], c[1] + m[3] * p[0] + m[4] * p[1] + m[5] * p[2], c[2] + m[6] * p[0] + m[7] * p[1] + m[8] * p[2]); h.N.push(m[0] * q[0] + m[1] * q[1] + m[2] * q[2], m[3] * q[0] + m[4] * q[1] + m[5] * q[2], m[6] * q[0] + m[7] * q[1] + m[8] * q[2]); h.T.push(m[1], m[4], m[7]); h.C.push(L[i] / len); h.U.push(j / sd, L[i]); h.B.push(B, B, 0); } }
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < sd; j++) { const a = base + i * (sd + 1) + j, b = a + sd + 1; I.push(a, b, b + 1, a, b + 1, a + 1); } }; mk(sd, h.I); h.I1 = []; mk(max(5, sd >> 1), h.I1); return this;
  },
  // bevelled block: centre, half sizes, bevel; flat faces — armour plates, stone slabs, wooden parts
  block(bone, c, hs, bev, o) {
    o = o || {}; hs = hs.map(x => x * this.q); bev *= this.q; const B = this._b(bone)[0], h = this._h(o, { mode: 'stone', lod: 2 }), m = this._rot(o.rot); c = this._p(c); const tp = o.taper != null ? o.taper : 1;
    const V = (p, q) => { const k = p[1] > 0 ? tp : 1; p = [p[0] * k, p[1], p[2] * k]; h.P.push(c[0] + m[0] * p[0] + m[1] * p[1] + m[2] * p[2], c[1] + m[3] * p[0] + m[4] * p[1] + m[5] * p[2], c[2] + m[6] * p[0] + m[7] * p[1] + m[8] * p[2]); h.N.push(m[0] * q[0] + m[1] * q[1] + m[2] * q[2], m[3] * q[0] + m[4] * q[1] + m[5] * q[2], m[6] * q[0] + m[7] * q[1] + m[8] * q[2]); h.T.push(m[1], m[4], m[7]); h.C.push(p[1] > 0 ? 1 : 0); h.U.push(p[0] + p[2], p[1]); h.B.push(B, B, 0); return h.P.length / 3 - 1; };
    const f = []; for (let a = 0; a < 3; a++) for (const s of [1, -1]) { const b = (a + 1) % 3, d = (a + 2) % 3, q = [0, 0, 0]; q[a] = s; const vs = []; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[a] = s * hs[a]; p[b] = i * (hs[b] - bev); p[d] = j * (hs[d] - bev); vs.push(V(p, q)); } f.push({ a, s, vs }); if (s > 0) h.I.push(vs[0], vs[1], vs[2], vs[0], vs[2], vs[3]); else h.I.push(vs[0], vs[2], vs[1], vs[0], vs[3], vs[2]); }
    const corner = (a, s, i, j) => { const F = f[a * 2 + (s > 0 ? 0 : 1)]; return F.vs[j < 0 ? (i < 0 ? 0 : 1) : (i < 0 ? 3 : 2)]; };
    for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, d = (a + 2) % 3; for (const sa of [1, -1]) for (const sb of [1, -1]) { const p0 = corner(a, sa, sb, -1), p1 = corner(a, sa, sb, 1), q0 = corner(b, sb, -1, sa), q1 = corner(b, sb, 1, sa); if (sa * sb > 0) h.I.push(p0, q0, q1, p0, q1, p1); else h.I.push(p0, q1, q0, p0, p1, q1); } }
    for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) { const a = corner(0, x, y, z), b = corner(1, y, z, x), d = corner(2, z, x, y); if (x * y * z > 0) h.I.push(a, b, d); else h.I.push(a, d, b); } return this;
  },
  // faceted crystal: base point, tip, radius, sides; flat-shaded — 11 crystal mode
  gem(bone, a, b, r, o) {
    o = o || {}; const B = this._b(bone)[0], h = this._h(o, { mode: 'crystal', lod: 2 }), n = o.sides || 6, sh = o.shoulder || .72, lo = o.low != null ? o.low : .12; r *= this.q; a = this._p(a); b = this._p(b); const d = norm3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), L = hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]), x = norm3(cross3(abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0], d)), y = cross3(d, x);
    const at = (t, k, j) => { const an = (j + .5 * 0) / n * TAU, R = r * k * (1 + .18 * sin(j * 2.7 + 1)); return [a[0] + d[0] * L * t + (x[0] * cos(an) + y[0] * sin(an)) * R, a[1] + d[1] * L * t + (x[1] * cos(an) + y[1] * sin(an)) * R, a[2] + d[2] * L * t + (x[2] * cos(an) + y[2] * sin(an)) * R]; };
    const tri = (p, q, s, ts) => { const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [s[0] - p[0], s[1] - p[1], s[2] - p[2]], N = norm3(cross3(u, v)); [p, q, s].forEach((P, i) => { h.P.push(...P); h.N.push(...N); h.T.push(...d); h.C.push(ts[i]); h.U.push(ts[i], i / 3); h.B.push(B, B, 0); h.I.push(h.P.length / 3 - 1); }); };
    for (let j = 0; j < n; j++) { const s = sh + .08 * sin(j * 1.9), s1 = sh + .08 * sin((j + 1) % n * 1.9); tri(at(0, .35, j), at(lo, 1, j + 1), at(lo, 1, j), [0, lo, lo]); tri(at(0, .35, j), at(0, .35, j + 1), at(lo, 1, j + 1), [0, 0, lo]); tri(at(lo, 1, j), at(lo, 1, j + 1), at(s1, .8, j + 1), [lo, lo, s1]); tri(at(lo, 1, j), at(s1, .8, j + 1), at(s, .8, j), [lo, s1, s]); tri(at(s, .8, j), at(s1, .8, j + 1), b, [s, s1, 1]); } return this;
  },
  // thin two-sided strip: pts (spline) with half widths and a side vector — hair locks, mane tufts, fins between spines, leaves, feathers, cloth tails. bones along the length
  strip(bones, pts, widths, side, o) {
    o = o || {}; const h = this._h(o, { mode: 'hair', trans: .5 }), P = pts.map(p => this._p(p)), bn = (Array.isArray(bones) ? bones : [bones]).map(b => this._b(b)[0]), m = pts.length - 1, S = norm3(this._d(side)), sq = this.q, cup = o.cup || 0;
    const mk = (sg, w3, I) => { const base = h.P.length / 3; for (let i = 0; i <= sg; i++) { const t = i / sg, p = spl(P, t * m), q = spl(P, min(1, t + .01) * m), q0 = spl(P, max(0, t - .01) * m), d = norm3([q[0] - q0[0], q[1] - q0[1], q[2] - q0[2]]), w = sq * max(0, spl(widths, t * m)), N = norm3(cross3(d, S)), X = norm3(cross3(N, d)), u = t * (bn.length - 1), bi = min(bn.length - 1, Math.floor(u));
      for (let j = 0; j <= w3; j++) { const a = j / w3 * 2 - 1, c = cup * w * (1 - a * a), nn = norm3([N[0] - X[0] * a * cup * 1.2, N[1] - X[1] * a * cup * 1.2, N[2] - X[2] * a * cup * 1.2]); h.P.push(p[0] + X[0] * a * w + N[0] * c, p[1] + X[1] * a * w + N[1] * c, p[2] + X[2] * a * w + N[2] * c); h.N.push(...nn); h.T.push(...d); h.C.push(t); h.U.push(a, t); h.B.push(bn[bi], bn[min(bn.length - 1, bi + 1)], u - bi); } }
      for (let i = 0; i < sg; i++) for (let j = 0; j < w3; j++) { const a = base + i * (w3 + 1) + j, b = a + w3 + 1; I.push(a, a + 1, b + 1, a, b + 1, b); } }; mk(o.seg || m * 3, cup ? 2 : 1, h.I); h.I1 = []; mk(max(2, m), 1, h.I1); return this;
  },
  // membrane between two edges (each a point list): wing web, dragon fin, frill, sail. ea[i] ↔ eb[i]; bonesA / bonesB per edge; o.ribs = number of rays drawn
  web(bonesA, ea, bonesB, eb, o) {
    o = o || {}; const h = this._h(o, { mode: 'fin', trans: .7, rough: .35 }), A = ea.map(p => this._p(p)), C = eb.map(p => this._p(p)), ba = (Array.isArray(bonesA) ? bonesA : [bonesA]).map(b => this._b(b)[0]), bb = (Array.isArray(bonesB) ? bonesB : [bonesB]).map(b => this._b(b)[0]), m = ea.length - 1, same = ba.length > 1 && ba.join() === bb.join();      // the same bones on both edges: blend along the edge (dorsal fins)
    const mk = (nu, nv, I) => { const base = h.P.length / 3, pt = (u, v) => { const p = spl(A, u * m), q = spl(C, u * m), sc = o.scallop ? 1 - o.scallop * v * v * (.5 - .5 * cos(u * (o.ribs || 5) * TAU)) : 1; return mix3(p, q, v * sc); };
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = pt(u, v), du = pt(min(1, u + .02), v), d0 = pt(max(0, u - .02), v), e1 = pt(u, min(1, v + .05)), e0 = pt(u, max(0, v - .05)), n = norm3(cross3([du[0] - d0[0], du[1] - d0[1], du[2] - d0[2]], [e1[0] - e0[0], e1[1] - e0[1], e1[2] - e0[2]])), x = u * (ba.length - 1), y = u * (bb.length - 1);
        h.P.push(...p); h.N.push(...n); h.T.push(...norm3([e1[0] - e0[0], e1[1] - e0[1], e1[2] - e0[2]])); h.C.push(v); h.U.push(u * (o.ribs || 5), v); if (same) { const f = Math.min(Math.floor(x), ba.length - 2); h.B.push(ba[f], ba[f + 1], x - f); } else h.B.push(ba[Math.round(x)], bb[Math.round(y)], v); }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = base + i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, b + 1, a, b + 1, a + 1); } }; mk(o.nu || (o.ribs || 5) * 4, o.nv || 4, h.I); h.I1 = []; mk(max(3, (o.ribs || 5)), 2, h.I1); return this;
  },
  // your own triangles: P, N flat arrays, I indices, t per vertex (0 base … 1 tip colour)
  mesh(bone, P, N, I, o) { o = o || {}; const B = this._b(bone)[0], h = this._h(o, { mode: 'stone', lod: 2 }); for (let i = 0; i < P.length / 3; i++) { h.P.push(P[i * 3] * this.s, P[i * 3 + 1], P[i * 3 + 2]); h.N.push(N[i * 3] * this.s, N[i * 3 + 1], N[i * 3 + 2]); h.T.push(0, 1, 0); h.C.push(o.t ? o.t[i] : 0); h.U.push(P[i * 3], P[i * 3 + 1]); h.B.push(B, B, 0); } for (let i = 0; i < I.length; i += 3) this.s > 0 ? h.I.push(I[i], I[i + 1], I[i + 2]) : h.I.push(I[i], I[i + 2], I[i + 1]); return this; }
});

// ===============================================================================================================
// C. FIELD — sequential cubic smooth union / subtraction with a blend radius per volume; groups blend first
// ===============================================================================================================
let VT, VP, VK, VC, VG, GK, VF;              // type, params, blend, cut flag, group, group blend, custom fns of the body being built
function packField(b) {
  const n = b.V.length; VT = new Uint8Array(n); VP = new Float64Array(n * VS); VK = new Float64Array(n); VC = new Uint8Array(n); VG = new Int16Array(n); GK = Float64Array.from(b.G); VF = [];
  for (let i = 0; i < n; i++) { const v = b.V[i]; VT[i] = v.t; VP.set(v.f, i * VS); VK[i] = max(v.k, 1e-5); VC[i] = v.cut ? 1 : 0; VG[i] = v.grp; VF.push(v.fn || null); }
}
let capT = 0;                                // capsule parameter of the last CAP evaluation (used by weights / uv)
function vol(i, x, y, z) {
  const o = i * VS, P = VP, t = VT[i]; x -= P[o]; y -= P[o + 1]; z -= P[o + 2];
  if (t === CAP) {
    const dx = P[o + 3], dy = P[o + 4], dz = P[o + 5]; let s = (x * dx + y * dy + z * dz) * P[o + 6]; s = s < 0 ? 0 : s > 1 ? 1 : s; capT = s;
    x -= dx * s; y -= dy * s; z -= dz * s; const r = P[o + 7] + (P[o + 8] - P[o + 7]) * s + P[o + 9] * 4 * s * (1 - s), f = P[o + 13];
    if (f === 0) return sqrt(x * x + y * y + z * z) - r;
    const ux = P[o + 10], uy = P[o + 11], uz = P[o + 12], k = (x * ux + y * uy + z * uz) * f; x += ux * k; y += uy * k; z += uz * k; const l = sqrt(x * x + y * y + z * z); if (l < 1e-9) return -r;
    const q = (x * ux + y * uy + z * uz) / l * f; const nx = x / l + ux * q, ny = y / l + uy * q, nz = z / l + uz * q; return (l - r) / sqrt(nx * nx + ny * ny + nz * nz);
  }
  if (t === FUN) return VF[i](x + P[o], y + P[o + 1], z + P[o + 2]);
  const a = P[o + 3] * x + P[o + 4] * y + P[o + 5] * z, b = P[o + 6] * x + P[o + 7] * y + P[o + 8] * z, c = P[o + 9] * x + P[o + 10] * y + P[o + 11] * z;
  if (t === ELL) {
    const rx = P[o + 12], ry = P[o + 13], rz = P[o + 14], u = a / rx, v = b / ry, w = c / rz, k0 = sqrt(u * u + v * v + w * w); if (k0 < 1e-6) return -min(rx, ry, rz);
    const u1 = u / rx, v1 = v / ry, w1 = w / rz; return k0 * (k0 - 1) / sqrt(u1 * u1 + v1 * v1 + w1 * w1);
  }
  if (t === BOX) { const qx = abs(a) - P[o + 12], qy = abs(b) - P[o + 13], qz = abs(c) - P[o + 14], mx = max(qx, 0), my = max(qy, 0), mz = max(qz, 0); return sqrt(mx * mx + my * my + mz * mz) + min(max(qx, qy, qz), 0) - P[o + 15]; }
  const q = sqrt(a * a + c * c) - P[o + 12]; return sqrt(q * q + b * b) - P[o + 13];
}
let LST = new Uint16Array(1 << 18), lstN = 0;    // pooled volume lists of octree nodes
const DT = new Float64Array(4096);
function smin(a, b, k) { let h = k - abs(a - b); if (h <= 0) return a < b ? a : b; h /= k; return (a < b ? a : b) - h * h * h * k / 6; }
function smax(a, b, k) { let h = k - abs(a - b); if (h <= 0) return a > b ? a : b; h /= k; return (a > b ? a : b) + h * h * h * k / 6; }
function field(off, n, x, y, z) {
  let d = 1e3, m = 0, g = -1;
  for (let j = 0; j < n; j++) {
    const i = LST[off + j], gi = VG[i]; if (gi !== g) { if (g >= 0) d = smin(m, d, GK[g]); if (gi >= 0) { m = d; d = 1e3; } g = gi; }
    const q = vol(i, x, y, z); d = VC[i] ? smax(d, -q, VK[i]) : smin(d, q, VK[i]);
  }
  return g >= 0 ? smin(m, d, GK[g]) : d;
}
function fieldD(off, n) {                    // same, from the distances already in DT[0..n)
  let d = 1e3, m = 0, g = -1;
  for (let j = 0; j < n; j++) { const i = LST[off + j], gi = VG[i]; if (gi !== g) { if (g >= 0) d = smin(m, d, GK[g]); if (gi >= 0) { m = d; d = 1e3; } g = gi; } const q = DT[j]; d = VC[i] ? smax(d, -q, VK[i]) : smin(d, q, VK[i]); }
  return g >= 0 ? smin(m, d, GK[g]) : d;
}

// for body(b), after the volumes: hit(o, dir) walks from the point o inside the body outwards and returns { p, n } on its surface — roots for locks of hair, plates, fringes
Body.prototype.toSkin = function () {
  packField(this); const n = this.V.length, off = lstN = 0; for (let i = 0; i < n; i++) LST[i] = i; const f = (x, y, z) => field(off, n, x, y, z);
  return (o, d) => { d = norm3(d); let t = 0; for (let i = 0; i < 60; i++) { const v = f(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t); if (v > -.0008) break; t += max(.0015, -v * .85); } const p = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t], e = .006; return { p, n: norm3([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]) }; };
};

// ===============================================================================================================
// D. SURFACE EXTRACTION — adaptive octree: cells shrink near small volumes (each volume carries its own `res`), one vertex per crossing
//    cell (surface-nets mean, then projected onto the iso-surface), polygons around minimal edges → crack-free at any size mix
// ===============================================================================================================
const CX = [0, 1, 0, 1, 0, 1, 0, 1], CY = [0, 0, 1, 1, 0, 0, 1, 1], CZ = [0, 0, 0, 0, 1, 1, 1, 1];
const EDG = [[0, 1, 0], [2, 3, 0], [4, 5, 0], [6, 7, 0], [0, 2, 1], [1, 3, 1], [4, 6, 1], [5, 7, 1], [0, 4, 2], [1, 5, 2], [2, 6, 2], [3, 7, 2]];
const DEPTH = 10, FULL = 1 << DEPTH;
// time slicing: hot loops live in plain functions (generator bodies are not optimised well), called in chunks
function* loop(n, step, fn) { for (let i = 0; i < n; i += step) { fn(i, min(n, i + step)); if (nowMs() > KIT.deadline) yield; } }
class Grow { constructor(T, n) { this.a = new T(n); this.n = 0; } push(v) { if (this.n >= this.a.length) { const b = new this.a.constructor(this.a.length * 2); b.set(this.a); this.a = b; } this.a[this.n++] = v; } }

function* extract(b, budget, rs) {
  packField(b); lstN = 0; const V = b.V, nv = V.length;
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  for (const v of V) if (!v.cut) { x0 = min(x0, v.c[0] - v.R); x1 = max(x1, v.c[0] + v.R); y0 = min(y0, v.c[1] - v.R); y1 = max(y1, v.c[1] + v.R); z0 = min(z0, v.c[2] - v.R); z1 = max(z1, v.c[2] + v.R); }
  const SZ = max(x1 - x0, y1 - y0, z1 - z0) * 1.06 + .02, U = SZ / FULL, ox = (x0 + x1) / 2 - SZ / 2 + .00137, oy = (y0 + y1) / 2 - SZ / 2 + .00071, oz = (z0 + z1) / 2 - SZ / 2 + .00093;
  const RES = V.map(v => min(v.res * rs, max(v.res, v.minR * 1.1))), KK = V.map(v => max(v.k, v.grp >= 0 ? b.G[v.grp] : 0) * .8), GR = .32;
  RES.forEach((r, i) => { if (!(r > 0) || !isFinite(r) || !isFinite(V[i].R)) throw new Error('mobKit: volume ' + i + ' (tag ' + V[i].tag + ') has no valid cell size or radius'); });
  for (let i = 0; i < nv; i++) LST[i] = i; lstN = nv;
  // leaves (all visited ones, so that neighbours can be found)
  const Lx = new Grow(Int16Array, 8192), Ly = new Grow(Int16Array, 8192), Lz = new Grow(Int16Array, 8192), Ls = new Grow(Int16Array, 8192), Lo = new Grow(Int32Array, 8192), Ln = new Grow(Int16Array, 8192), Ao = new Grow(Int32Array, 8192), An = new Grow(Int16Array, 8192), Lm = new Grow(Uint8Array, 8192), Lc = new Grow(Float32Array, 65536);
  let HB = 1 << 17; const HK = new Int32Array(HB).fill(-1), HV = new Float32Array(HB);                      // corner value cache
  let hashN = 0; const CH = new Map();
  const corner = (ix, iy, iz, off, n) => {
    const key = ((ix * 1025 + iy) * 1025 + iz) | 0; if (hashN > HB * .7) { const v = CH.get(key); if (v !== undefined) return v; const w = field(off, n, ox + ix * U, oy + iy * U, oz + iz * U); CH.set(key, w); return w; }
    let h = Math.imul(key, 0x9E3779B1) >>> 15; for (;;) { const k = HK[h]; if (k === key) return HV[h]; if (k === -1) break; h = (h + 1) & (HB - 1); }
    HK[h] = key; hashN++; return HV[h] = field(off, n, ox + ix * U, oy + iy * U, oz + iz * U);
  };
  const st = new Int32Array(8 * 4096); let sp = 8; st[3] = FULL; st[5] = nv; st[7] = nv; const LB = 1 << 17, LK = new Int32Array(LB), LI = new Int32Array(LB).fill(-1);
  const lput = (x, y, z, i) => { const key = (x * 1024 + y) * 1024 + z; let h = Math.imul(key, 0x9E3779B1) >>> 15; while (LI[h] !== -1) h = (h + 1) & (LB - 1); LK[h] = key; LI[h] = i; };
  const walk = () => { let it = 0; while (sp && ++it < 160) {
    sp -= 8; const ix = st[sp], iy = st[sp + 1], iz = st[sp + 2], s = st[sp + 3], off = st[sp + 4], n = st[sp + 5], ao = st[sp + 6], an = st[sp + 7], hs = s * U * .5, cx = ox + ix * U + hs, cy = oy + iy * U + hs, cz = oz + iz * U + hs, R = hs * 1.7321;
    let tg = 1e9; for (let j = 0; j < n; j++) { const i = LST[off + j], q = vol(i, cx, cy, cz); DT[j] = q; const t = RES[i] + GR * max(0, abs(q) - R); if (t < tg) tg = t; }
    const f = fieldD(off, n); if (abs(f) > R * 1.16) continue;
    if (s > 1 && s * U > tg * 1.41) {
      if (lstN + n > LST.length) { const a = new Uint16Array(LST.length * 2); a.set(LST); LST = a; }
      const o2 = lstN; for (let j = 0; j < n; j++) { const i = LST[off + j]; if (DT[j] < R * 1.45 + KK[i]) LST[lstN++] = i; } const n2 = lstN - o2, h = s >> 1, big = s * U > .16;
      for (let c = 0; c < 8; c++) { st[sp] = ix + CX[c] * h; st[sp + 1] = iy + CY[c] * h; st[sp + 2] = iz + CZ[c] * h; st[sp + 3] = h; st[sp + 4] = o2; st[sp + 5] = n2; st[sp + 6] = big ? o2 : ao; st[sp + 7] = big ? n2 : an; sp += 8; }
      continue;
    }
    if (lstN + n > LST.length) { const a = new Uint16Array(LST.length * 2); a.set(LST); LST = a; }
    const lo = lstN; for (let j = 0; j < n; j++) { const i = LST[off + j]; if (DT[j] < R * 1.6 + KK[i]) LST[lstN++] = i; } const ln = lstN - lo;
    const li = Lx.n; Lx.push(ix); Ly.push(iy); Lz.push(iz); Ls.push(s); Lo.push(lo); Ln.push(ln); Ao.push(ao); An.push(an); if (li < LB * .7) lput(ix, iy, iz, li);
    let m = 0; for (let c = 0; c < 8; c++) { const v = corner(ix + CX[c] * s, iy + CY[c] * s, iz + CZ[c] * s, lo, ln); Lc.push(v); if (v < 0) m |= 1 << c; } Lm.push(m);
  } };
  while (sp) { walk(); if (nowMs() > KIT.deadline) yield; }
  const nl = Lx.n, vi = new Int32Array(nl).fill(-1), P = new Grow(Float32Array, 24576), VL = new Grow(Int32Array, 8192), I = new Grow(Int32Array, 65536);
  const lx = Lx.a, ly = Ly.a, lz = Lz.a, ls = Ls.a, lc = Lc.a, lm = Lm.a; let smin_ = FULL, smax_ = 1; for (let i = 0; i < nl; i++) { if (ls[i] < smin_) smin_ = ls[i]; if (ls[i] > smax_) smax_ = ls[i]; }
  const find = (x, y, z) => { if (x < 0 || y < 0 || z < 0 || x >= FULL || y >= FULL || z >= FULL) return -1; for (let s = smin_; s <= smax_; s <<= 1) { const m = ~(s - 1), key = ((x & m) * 1024 + (y & m)) * 1024 + (z & m); let h = Math.imul(key, 0x9E3779B1) >>> 15; while (LI[h] !== -1) { if (LK[h] === key && ls[LI[h]] === s) return LI[h]; h = (h + 1) & (LB - 1); } } return -1; };
  const vert = (l, fx, fy, fz) => {
    if (vi[l] >= 0) return vi[l]; let x = 0, y = 0, z = 0, c = 0; const m = lm[l], s = ls[l], o = l * 8;
    if (m !== 0 && m !== 255) for (let e = 0; e < 12; e++) { const E = EDG[e], a = E[0], q = E[1], sa = m >> a & 1, sb = m >> q & 1; if (sa === sb) continue; const va = lc[o + a], vb = lc[o + q], t = va / (va - vb); x += CX[a] + (CX[q] - CX[a]) * t; y += CY[a] + (CY[q] - CY[a]) * t; z += CZ[a] + (CZ[q] - CZ[a]) * t; c++; }
    if (c) { x = ox + (lx[l] + x / c * s) * U; y = oy + (ly[l] + y / c * s) * U; z = oz + (lz[l] + z / c * s) * U; } else { x = fx; y = fy; z = fz; }
    P.push(x); P.push(y); P.push(z); VL.push(l); return vi[l] = VL.n - 1;
  };
  const q4 = [0, 0, 0, 0], DB = [0, 1, 1, 0], DC = [0, 0, 1, 1], p = [0, 0, 0], r = [0, 0, 0];
  const tri = (x, y, z, sa) => { if (x !== y && y !== z && x !== z) { I.push(x); if (sa) { I.push(y); I.push(z); } else { I.push(z); I.push(y); } } };
  const dd = (i, j) => { const Q = P.a, x = Q[i * 3] - Q[j * 3], y = Q[i * 3 + 1] - Q[j * 3 + 1], z = Q[i * 3 + 2] - Q[j * 3 + 2]; return x * x + y * y + z * z; };
  const poly = (l0, l1) => { for (let l = l0; l < l1; l++) {
    const m = lm[l]; if (m === 0 || m === 255) continue; const s = ls[l], o = l * 8;
    for (let e = 0; e < 12; e++) {
      const E = EDG[e], a = E[0], q = E[1], ax = E[2], sa = m >> a & 1; if (sa === (m >> q & 1)) continue;
      const b1 = (ax + 1) % 3, c1 = (ax + 2) % 3; let ok = true; p[0] = lx[l] + CX[a] * s; p[1] = ly[l] + CY[a] * s; p[2] = lz[l] + CZ[a] * s;
      for (let k = 0; k < 4; k++) { r[0] = p[0]; r[1] = p[1]; r[2] = p[2]; r[ax] += s >> 1; r[b1] -= DB[k]; r[c1] -= DC[k]; const t = find(r[0], r[1], r[2]); if (t < 0 || ls[t] < s || (ls[t] === s && t < l)) { ok = false; break; } q4[k] = t; }
      if (!ok) continue; const va = lc[o + a], vb = lc[o + q], t = va / (va - vb); r[0] = ox + p[0] * U; r[1] = oy + p[1] * U; r[2] = oz + p[2] * U; r[ax] += t * s * U; const fx = r[0], fy = r[1], fz = r[2];
      const A = vert(q4[0], fx, fy, fz), B = vert(q4[1], fx, fy, fz), C = vert(q4[2], fx, fy, fz), D = vert(q4[3], fx, fy, fz);
      if (dd(A, C) <= dd(B, D)) { tri(A, B, C, sa); tri(A, C, D, sa); } else { tri(A, B, D, sa); tri(B, C, D, sa); }
    }
  } };
  yield* loop(nl, 256, poly);
  // ---- relax tangentially, project onto the surface, gradient normals ----
  const n = VL.n, pos = P.a.slice(0, n * 3), idx = I.a.slice(0, I.n), N = new Float32Array(n * 3), cell = new Float32Array(n), off = new Int32Array(n), cnt = new Int16Array(n), aoo = new Int32Array(n), aon = new Int16Array(n);
  for (let i = 0; i < n; i++) { const l = VL.a[i]; cell[i] = ls[l] * U; off[i] = Lo.a[l]; cnt[i] = Ln.a[l]; aoo[i] = Ao.a[l]; aon[i] = An.a[l]; }
  const nb = neighbours(n, idx), g = [0, 0, 0, 0];
  const grad = (o, c, x, y, z, e) => { const a = field(o, c, x + e, y - e, z - e), b = field(o, c, x - e, y - e, z + e), d = field(o, c, x - e, y + e, z - e), f = field(o, c, x + e, y + e, z + e); g[0] = (a - b - d + f) / (4 * e); g[1] = (-a - b + d + f) / (4 * e); g[2] = (-a + b - d + f) / (4 * e); g[3] = (a + b + d + f) / 4; };
  const relax = (i0, i1, pass) => { for (let i = i0; i < i1; i++) {
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; const e = cell[i] * .3;
    if (pass) { let mx = 0, my = 0, mz = 0; const a = nb.o[i], b = nb.o[i + 1]; for (let j = a; j < b; j++) { const k = nb.a[j] * 3; mx += pos[k]; my += pos[k + 1]; mz += pos[k + 2]; } const w = 1 / max(1, b - a), k = .45, nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2]; mx = (mx * w - x) * k; my = (my * w - y) * k; mz = (mz * w - z) * k; const d = mx * nx + my * ny + mz * nz; x += mx - nx * d; y += my - ny * d; z += mz - nz * d; }
    if (pass) { const f = field(off[i], cnt[i], x, y, z), k = clamp(-f, -cell[i] * .6, cell[i] * .6); pos[i * 3] = x + N[i * 3] * k; pos[i * 3 + 1] = y + N[i * 3 + 1] * k; pos[i * 3 + 2] = z + N[i * 3 + 2] * k; continue; }
    grad(off[i], cnt[i], x, y, z, e); let gl_ = g[0] * g[0] + g[1] * g[1] + g[2] * g[2]; if (gl_ > .04) { let k = -g[3] / gl_; const lim = cell[i] * .8 / sqrt(gl_); k = clamp(k, -lim, lim); x += g[0] * k; y += g[1] * k; z += g[2] * k; }
    const l = sqrt(gl_) || 1; N[i * 3] = g[0] / l; N[i * 3 + 1] = g[1] / l; N[i * 3 + 2] = g[2] / l; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
  } };
  yield* loop(n, 128, (a, b) => relax(a, b, 0)); yield* loop(n, 128, (a, b) => relax(a, b, 1));
  yield* loop(n, 128, (i0, i1) => { for (let i = i0; i < i1; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; grad(off[i], cnt[i], x, y, z, cell[i] * .28); const l = hyp(g[0], g[1], g[2]) || 1; N[i * 3] = g[0] / l; N[i * 3 + 1] = g[1] / l; N[i * 3 + 2] = g[2] / l; } });
  return { n, pos, N, idx, cell, off, cnt, aoo, aon, nb, leaves: nl };
}
function neighbours(n, idx) {                // CSR vertex → unique neighbour vertices
  const c = new Int32Array(n + 1), m = idx.length; for (let i = 0; i < m; i++) c[idx[i] + 1] += 1; for (let i = 0; i < n; i++) c[i + 1] += c[i];
  const o = c.slice(), a = new Int32Array(m); // each closed-manifold edge i→j appears once per direction, so the successor in each triangle lists every neighbour once
  for (let i = 0; i < m; i += 3) for (let k = 0; k < 3; k++) a[o[idx[i + k]]++] = idx[i + (k + 1) % 3];
  return { o: c, a };
}

// ===============================================================================================================
// E. SKIN WEIGHTS, OCCLUSION, COMB FIELD
// ===============================================================================================================
function* finish(b, m) {
  const V = b.V, nB = b.bones.length, n = m.n, W = new Float32Array(n * nB), tags = [], tix = {}; for (const v of V) if (v.tag && tix[v.tag] == null) { tix[v.tag] = tags.length; tags.push(v.tag); }
  const nT = tags.length, TW = new Float32Array(n * max(1, nT)), ao = new Float32Array(n), thin = new Float32Array(n), uv = new Float32Array(n * 2);
  const infl = (i0, i1) => { for (let i = i0; i < i1; i++) {
    const x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2], o = m.off[i], c = m.cnt[i]; let dm = 1e9;
    for (let j = 0; j < c; j++) { const v = LST[o + j]; if (V[v].w > 0) { const d = vol(v, x, y, z); DT[j] = d; if (d < dm) dm = d; } }
    let tw = 0, bd = 1e9;
    for (let j = 0; j < c; j++) {
      const vi = LST[o + j], v = V[vi]; if (!(v.w > 0)) continue; const q = (DT[j] - dm) / (v.sk * 1.6); if (q > 1) continue; let w = 1 - q; w = w * w * w * v.w; tw += w;
      if (v.tag) TW[i * nT + tix[v.tag]] += w;
      if (v.chain) { vol(vi, x, y, z); const C = v.chain, nn = C.n.length, u = (C.t0 + (C.t1 - C.t0) * capT) * nn - .5, k = Math.floor(u), f = u - k, a = clamp(k, 0, nn - 1), e = clamp(k + 1, 0, nn - 1); W[i * nB + C.n[a]] += w * (1 - f); W[i * nB + C.n[e]] += w * f;
        if (C.around && DT[j] < bd) { bd = DT[j]; const p = v.f, dx = p[3], dy = p[4], dz = p[5], L = hyp(dx, dy, dz) || 1, D = [dx / L, dy / L, dz / L]; let S = norm3(cross3(C.up, D)); const T = cross3(D, S), px = x - p[0] - dx * capT, py = y - p[1] - dy * capT, pz = z - p[2] - dz * capT; const an = Math.atan2(px * S[0] + py * S[1] + pz * S[2], px * T[0] + py * T[1] + pz * T[2]); uv[i * 2] = (v.u0 + (v.u1 - v.u0) * capT) * C.rows; uv[i * 2 + 1] = an / TAU * C.around; } }
      else if (v.b0 === v.b1) W[i * nB + v.b0] += w; else { let t = .5; if (v.t === CAP) { vol(vi, x, y, z); t = sst(.12, .88, capT); } W[i * nB + v.b0] += w * (1 - t); W[i * nB + v.b1] += w * t; }
    }
    if (tw > 0) { tw = 1 / tw; for (let k = 0; k < nB; k++) W[i * nB + k] *= tw; for (let k = 0; k < nT; k++) TW[i * nT + k] *= tw; } else W[i * nB] = 1;
    // occlusion: how much closer than expected the body is along the normal; thinness: does the ray inwards leave the body again
    const nx = m.N[i * 3], ny = m.N[i * 3 + 1], nz = m.N[i * 3 + 2], a0 = m.aoo[i], a1 = m.aon[i], sc = b.def.aoR || .09; let oc = 0, wt = 1;
    for (let k = 1; k <= 4; k++) { const h = sc * k * k / 16 + .004, d = field(a0, a1, x + nx * h, y + ny * h, z + nz * h); oc += clamp((h - d) / h, 0, 1) * wt; wt *= .75; } ao[i] = clamp(1 - oc * .5, .08, 1);
    const ti = b.def.thinR || .022, dI = field(o, c, x - nx * ti, y - ny * ti, z - nz * ti); thin[i] = sst(-ti * .55, ti * .1, dI);
  } };
  yield* loop(n, 128, infl);
  // smooth the weights over the surface (3 rounds) so every joint bends as skin, then keep the 4 strongest
  const nb = m.nb, T = new Float32Array(n * nB);
  let A = W, B = T; const blur = (i0, i1) => { for (let i = i0; i < i1; i++) { const a = nb.o[i], e = nb.o[i + 1], k = .5 / max(1, e - a), io = i * nB; for (let j = 0; j < nB; j++) B[io + j] = A[io + j] * .5; for (let q = a; q < e; q++) { const jo = nb.a[q] * nB; for (let j = 0; j < nB; j++) B[io + j] += A[jo + j] * k; } } };
  for (let r = 0; r < 3; r++) { yield* loop(n, 512, blur); const t = A; A = B; B = t; }
  if (b.def.skin) { const w = new Float32Array(nB); for (let i = 0; i < n; i++) { for (let j = 0; j < nB; j++) w[j] = A[i * nB + j]; b.def.skin(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2], w, b.bi); for (let j = 0; j < nB; j++) A[i * nB + j] = w[j]; } }
  const J = new Uint8Array(n * 4), WW = new Uint8Array(n * 4), comb = new Float32Array(n * 3), bi = [0, 0, 0, 0], bw = [0, 0, 0, 0];
  yield* loop(n, 1024, (i0, i1) => { for (let i = i0; i < i1; i++) {
    const io = i * nB; let s = 0; bi.fill(0); bw.fill(0); let cx = 0, cy = 0, cz = 0;
    for (let j = 0; j < nB; j++) { const w = A[io + j]; if (w <= .001) continue; const fl = b.bones[j].flow || FLOW0; cx += fl[0] * w; cy += fl[1] * w; cz += fl[2] * w; if (w > bw[3]) { let k = 3; while (k > 0 && bw[k - 1] < w) { bw[k] = bw[k - 1]; bi[k] = bi[k - 1]; k--; } bw[k] = w; bi[k] = j; } }
    s = bw[0] + bw[1] + bw[2] + bw[3] || 1; let q = 0; for (let k = 3; k > 0; k--) { const w = Math.round(bw[k] / s * 255); WW[i * 4 + k] = w; q += w; J[i * 4 + k] = bi[k]; } WW[i * 4] = 255 - q; J[i * 4] = bi[0];
    comb[i * 3] = cx; comb[i * 3 + 1] = cy; comb[i * 3 + 2] = cz;
  } });
  Object.assign(m, { J, W: WW, ao, thin, uv, comb, TW, tags, tix, nT });
}
function furTris(A, D) { const o = new Int32Array(A.length); let k = 0; for (let i = 0; i < A.length; i += 3) if (D[A[i] * PST + 12] > 6 || D[A[i + 1] * PST + 12] > 6 || D[A[i + 2] * PST + 12] > 6) { o[k++] = A[i]; o[k++] = A[i + 1]; o[k++] = A[i + 2]; } return o.slice(0, k); }
const FLOW0 = norm3([0, -.35, -1]);

// ===============================================================================================================
// F. PAINT — def.coat(v) runs once per vertex; v carries the inputs and receives the outputs
// ===============================================================================================================
const Z3 = [0, 0, 0];
class PaintV {
  constructor(b, m) { this.b = b; this.m = m; this.i = 0; this.x = this.y = this.z = this.nx = this.ny = this.nz = 0; this.ao = 1; this.thin = 0; this.u = 0; this.v = 0; this.side = 1; this.variant = null; this.reset(); }
  reset() { this.r = this.g = this.bl = .5; this.r2 = this.g2 = this.b2 = .1; this.pat = 0; this.fur = 0; this.rough = .7; this.em = 0; this.tip = 0; this.trans = 0; this.cx = this.cy = this.cz = 0; this.mode = -1; this.lean = .75; this.metal = 0; this.ch = 0; }
  // ---- queries ----
  w(tag) { const m = this.m, t = m.tix[tag]; return t == null ? 0 : m.TW[this.i * m.nT + t]; }                      // 0..1 influence of volumes with this tag
  near(name, r0, r1) { let d = 1e9; const P = this.b.pts; for (let i = 0; i < P.length; i++) if (P[i].n === name) d = min(d, hyp(this.x - P[i].p[0], this.y - P[i].p[1], this.z - P[i].p[2])); return 1 - sst(r0, r1, d); }   // 1 within r0 of the anchor → 0 at r1
  dist(name) { let d = 1e9; const P = this.b.pts; for (let i = 0; i < P.length; i++) if (P[i].n === name) d = min(d, hyp(this.x - P[i].p[0], this.y - P[i].p[1], this.z - P[i].p[2])); return d; }
  n(f, s) { s = s || 0; return noise3(this.x * f + s, this.y * f + s * 1.7, this.z * f - s); }                       // value noise 0..1 at frequency f (1/m), seed s
  fbm(f, s, o) { s = s || 0; return fbm3(this.x * f + s, this.y * f + s * 1.7, this.z * f - s, o || 3); }
  mouth() { const L = this.b.mouths; if (!L) return 0; let m = 0; for (const q of L) { const a = q[0], c = q[1], t = (this.z - a[2]) / (c[2] - a[2]), h = this.y - a[1] - (c[1] - a[1]) * clamp(t, 0, 1), w = a[0] + (c[0] - a[0]) * clamp(t, 0, 1); m = max(m, (1 - sst(q[2] * .9, q[2] * 1.6, abs(h))) * (1 - sst(w - q[2] * .2, w + q[2] * .7, abs(this.x))) * sst(-.15, .02, t) * (1 - sst(1, 1.06, t)) * sst(.2, .6, abs(this.ny))); } return m; }      // inside of Body.mouth()
  local(at, s, by) { by = by || Z3; this.lx = at[0] + (abs(this.x) - by[0] - at[0]) / s; this.ly = at[1] + (this.y - by[1] - at[1]) / s; this.lz = at[2] + (this.z - by[2] - at[2]) / s; return this; }      // undo Body.xf: v.lx (≥ 0, left side), v.ly, v.lz
  band(a, b, c, d, q) { return sst(a, b, q) * (1 - sst(c, d, q)); }
  // ---- outputs ----
  base(c) { this.r = c[0]; this.g = c[1]; this.bl = c[2]; return this; }
  mix(c, w) { w = clamp(w, 0, 1); this.r += (c[0] - this.r) * w; this.g += (c[1] - this.g) * w; this.bl += (c[2] - this.bl) * w; return this; }
  mul(k) { this.r *= k; this.g *= k; this.bl *= k; return this; }
  // second colour + pattern value: the shader paints col2 where the interpolated value exceeds .5, with a crisp, hair-broken edge.
  // Pass a smooth signed ramp (0 = far outside, .5 = edge, 1 = far inside), never a hard 0/1 step.
  mark(c, val) { val = clamp(val, 0, 1); if (val > this.pat) { this.pat = val; this.r2 = c[0]; this.g2 = c[1]; this.b2 = c[2]; } return this; }
  comb(x, y, z, w) { w = w == null ? 1 : w; this.cx += (x - this.cx) * w; this.cy += (y - this.cy) * w; this.cz += (z - this.cz) * w; return this; }
}
const s8 = x => Math.round(clamp(x, -1, 1) * 127), u8 = x => Math.round(clamp(x, 0, 1) * 255);
// paint buffer: 20 bytes per vertex — comb.xyz + translucency | colour A + ao | colour B + pattern | fur, mode, emissive, roughness | tip, lean, metal, glow channel
const PST = 20;
function* paint(M, variant) {
  const { b, m, def } = M, n = m.n, tot = M.nv, buf = new ArrayBuffer(tot * PST), S = new Int8Array(buf), D = new Uint8Array(buf), v = new PaintV(b, m), md = MODE[def.mode || 'fur'], maxF = def.furMax || .05, C = new Float32Array(n * 3), FR = new Float32Array(n);
  v.variant = variant || {}; M.furMax = maxF;
  const run = (i0, i1) => { for (let i = i0; i < i1; i++) {
    v.reset(); v.i = i; v.x = m.pos[i * 3]; v.y = m.pos[i * 3 + 1]; v.z = m.pos[i * 3 + 2]; v.nx = m.N[i * 3]; v.ny = m.N[i * 3 + 1]; v.nz = m.N[i * 3 + 2]; v.ao = m.ao[i]; v.thin = m.thin[i]; v.u = m.uv[i * 2]; v.v = m.uv[i * 2 + 1]; v.side = v.x < 0 ? -1 : 1;
    v.cx = m.comb[i * 3]; v.cy = m.comb[i * 3 + 1]; v.cz = m.comb[i * 3 + 2]; v.trans = 0;
    if (def.coat) def.coat(v, v.variant); C[i * 3] = v.cx; C[i * 3 + 1] = v.cy; C[i * 3 + 2] = v.cz; FR[i] = v.fur;
    const o = i * PST; S[o + 3] = s8(v.trans); D[o + 4] = u8(v.r); D[o + 5] = u8(v.g); D[o + 6] = u8(v.bl); D[o + 7] = u8(v.ao); D[o + 8] = u8(v.r2); D[o + 9] = u8(v.g2); D[o + 10] = u8(v.b2); D[o + 11] = u8(v.pat);
    D[o + 12] = u8(v.fur / maxF); D[o + 13] = v.mode < 0 ? md : MODE[v.mode] != null ? MODE[v.mode] : v.mode; D[o + 14] = u8(v.em); D[o + 15] = u8(v.rough); D[o + 16] = u8(v.tip); D[o + 17] = u8(v.lean); D[o + 18] = u8(v.metal); D[o + 19] = v.ch;
  } };
  yield* loop(n, 128, run);
  // smooth the comb field, project it on the tangent plane
  const nb = m.nb; for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { let x = C[i * 3], y = C[i * 3 + 1], z = C[i * 3 + 2]; const a = nb.o[i], e = nb.o[i + 1]; for (let q = a; q < e; q++) { const j = nb.a[q] * 3; x += C[j]; y += C[j + 1]; z += C[j + 2]; } const l = hyp(x, y, z) || 1; C[i * 3] = x / l; C[i * 3 + 1] = y / l; C[i * 3 + 2] = z / l; }
  for (let i = 0; i < n; i++) { const nx = m.N[i * 3], ny = m.N[i * 3 + 1], nz = m.N[i * 3 + 2]; let x = C[i * 3], y = C[i * 3 + 1], z = C[i * 3 + 2]; const d = x * nx + y * ny + z * nz; x -= nx * d; y -= ny * d; z -= nz * d; const l = hyp(x, y, z) || 1, o = i * PST; S[o] = s8(x / l); S[o + 1] = s8(y / l); S[o + 2] = s8(z / l); }
  // hard parts
  for (const h of M.hardP) {
    let H = h.o; if (def.hardPaint) H = Object.assign({}, H, def.hardPaint(H, v.variant) || null); const mdh = MODE[H.mode], c2 = H.col2 || H.col, E = h.eye ? Object.assign({}, h.eye, v.variant.eye || null) : null;
    for (let i = 0; i < h.n; i++) {
      const o = (h.v0 + i) * PST, t = h.C[i]; S[o] = s8(h.T[i * 3]); S[o + 1] = s8(h.T[i * 3 + 1]); S[o + 2] = s8(h.T[i * 3 + 2]); S[o + 3] = s8(H.trans); D[o + 7] = u8(h.AO[i]);
      if (E) { for (let k = 0; k < 3; k++) { D[o + 4 + k] = u8(E.iris[k]); D[o + 8 + k] = u8(E.sclera[k]); } D[o + 11] = u8(E.pupil * .5 + .5); D[o + 12] = u8(E.irisR); D[o + 14] = u8(E.glow); D[o + 15] = u8(E.lid[0]); D[o + 16] = u8(E.lid[1]); D[o + 17] = u8(E.lid[2]); }
      else { for (let k = 0; k < 3; k++) { D[o + 4 + k] = u8(H.col[k] + (c2[k] - H.col[k]) * t); D[o + 8 + k] = u8(c2[k]); } D[o + 11] = u8(t); D[o + 12] = 0; D[o + 14] = u8(H.em * (H.emTip ? (H.emTip < 0 ? 1 - t : t) : 1)); D[o + 15] = u8(H.rough); D[o + 16] = u8(H.tip || 0); D[o + 17] = u8(.75); }
      if (h.K) { const K = h.K, q = i * 8; for (let k = 0; k < 3; k++) { D[o + 4 + k] = u8(K[q + k]); D[o + 8 + k] = u8(K[q + 3 + k]); } D[o + 14] = u8(K[q + 6]); S[o + 3] = s8(K[q + 7]); }      // a part painted vertex by vertex: colour, second colour, emissive, translucency
      D[o + 13] = mdh; D[o + 18] = u8(H.metal); D[o + 19] = H.ch || 0;
    }
  }
  return buf;
}

// ===============================================================================================================
// G. LODs — quadric half-edge collapse: vertices are only dropped, never moved, so every LOD indexes the same vertex buffer
// ===============================================================================================================
function* simplify(m, src, target, imp, sid) {
  const n = m.n, P = m.pos, nt = src.length / 3, T = Int32Array.from(src), dead = new Uint8Array(nt), Q = new Float64Array(n * 10), nrm = new Float32Array(nt * 3);
  const area = t => { const a = T[t * 3] * 3, b = T[t * 3 + 1] * 3, c = T[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = sqrt(x * x + y * y + z * z) || 1e-12; nrm[t * 3] = x / l; nrm[t * 3 + 1] = y / l; nrm[t * 3 + 2] = z / l; return l; };
  for (let t = 0; t < nt; t++) { if (!(t & 1023) && nowMs() > KIT.deadline) yield; const w = area(t), a = nrm[t * 3], b = nrm[t * 3 + 1], c = nrm[t * 3 + 2], p = T[t * 3] * 3, d = -(a * P[p] + b * P[p + 1] + c * P[p + 2]); for (let k = 0; k < 3; k++) { const q = T[t * 3 + k] * 10; Q[q] += a * a * w; Q[q + 1] += a * b * w; Q[q + 2] += a * c * w; Q[q + 3] += a * d * w; Q[q + 4] += b * b * w; Q[q + 5] += b * c * w; Q[q + 6] += b * d * w; Q[q + 7] += c * c * w; Q[q + 8] += c * d * w; Q[q + 9] += d * d * w; } }
  // vertex → triangles as linked lists
  const head = new Int32Array(n).fill(-1), next = new Int32Array(nt * 3); for (let i = 0; i < nt * 3; i++) { next[i] = head[T[i]]; head[T[i]] = i; }
  const qe = (q, r, p) => { const x = P[p * 3], y = P[p * 3 + 1], z = P[p * 3 + 2]; q *= 10; r *= 10; const A = Q; return (A[q] + A[r]) * x * x + 2 * (A[q + 1] + A[r + 1]) * x * y + 2 * (A[q + 2] + A[r + 2]) * x * z + 2 * (A[q + 3] + A[r + 3]) * x + (A[q + 4] + A[r + 4]) * y * y + 2 * (A[q + 5] + A[r + 5]) * y * z + 2 * (A[q + 6] + A[r + 6]) * y + (A[q + 7] + A[r + 7]) * z * z + 2 * (A[q + 8] + A[r + 8]) * z + A[q + 9] + A[r + 9]; };
  const len2 = (a, b) => { const x = P[a * 3] - P[b * 3], y = P[a * 3 + 1] - P[b * 3 + 1], z = P[a * 3 + 2] - P[b * 3 + 2]; return x * x + y * y + z * z; };
  // moving vertex a onto b: cost = quadric error at b + small length term, scaled by the importance of a
  const cost = (a, b) => (abs(qe(a, b, b)) + (sid[a] !== sid[b] ? 3e-5 : 1e-7) * len2(a, b)) * imp[a];      // sid: painted area of the vertex; edges across a marking are expensive to collapse
  const mark = new Int32Array(n).fill(-1); let live = nt, stamp = 0;
  // binary heap of pooled candidates (typed arrays: no garbage)
  let cap = nt * 4 + 64, HC = new Float64Array(cap), HA = new Int32Array(cap), HB_ = new Int32Array(cap), HX = new Int32Array(cap), HY = new Int32Array(cap), H = new Int32Array(cap), pn = 0, hn = 0;
  const push = (c, a, b, va, vb) => { if (pn >= cap) { const g = A => { const B = new A.constructor(cap * 2); B.set(A); return B; }; HC = g(HC); HA = g(HA); HB_ = g(HB_); HX = g(HX); HY = g(HY); H = g(H); cap *= 2; } const e = pn++; HC[e] = c; HA[e] = a; HB_[e] = b; HX[e] = va; HY[e] = vb; let i = hn++; while (i) { const p = (i - 1) >> 1; if (HC[H[p]] <= c) break; H[i] = H[p]; i = p; } H[i] = e; };
  const pop = () => { const r = H[0], e = H[--hn]; if (hn) { let i = 0; const ec = HC[e]; for (;;) { let c = i * 2 + 1; if (c >= hn) break; if (c + 1 < hn && HC[H[c + 1]] < HC[H[c]]) c++; if (HC[H[c]] >= ec) break; H[i] = H[c]; i = c; } H[i] = e; } return r; };
  const ver = new Int32Array(n), gone = new Uint8Array(n), add = (a, b) => { const x = cost(a, b), y = cost(b, a); if (x <= y) push(x, a, b, ver[a], ver[b]); else push(y, b, a, ver[b], ver[a]); };
  for (let t = 0; t < nt; t++) { if (!(t & 511) && nowMs() > KIT.deadline) yield; for (let k = 0; k < 3; k++) { const a = T[t * 3 + k], b = T[t * 3 + (k + 1) % 3]; if (a < b) add(a, b); } }
  const step = () => { let it = 0; while (live > target && hn && ++it < 200) {
    const e = pop(), a = HA[e], b = HB_[e]; if (gone[a] || gone[b] || ver[a] !== HX[e] || ver[b] !== HY[e]) continue;
    // link condition: exactly two shared neighbours; no flipped triangle
    stamp++; let bad = false, sh = 0; for (let i = head[b]; i >= 0; i = next[i]) { const t = (i / 3) | 0; if (dead[t]) continue; for (let k = 0; k < 3; k++) mark[T[t * 3 + k]] = stamp; } mark[b] = -1; const st2 = stamp; stamp++;
    for (let i = head[a]; i >= 0 && !bad; i = next[i]) {
      const t = (i / 3) | 0; if (dead[t]) continue; let has = false; for (let k = 0; k < 3; k++) { const v = T[t * 3 + k]; if (v === b) has = true; else if (v !== a && mark[v] === st2) { sh++; mark[v] = stamp; } }
      if (has) continue; const k = i - t * 3, p = b * 3, q = T[t * 3 + (k + 1) % 3] * 3, r = T[t * 3 + (k + 2) % 3] * 3, ux = P[q] - P[p], uy = P[q + 1] - P[p + 1], uz = P[q + 2] - P[p + 2], vx = P[r] - P[p], vy = P[r + 1] - P[p + 1], vz = P[r + 2] - P[p + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = sqrt(x * x + y * y + z * z);
      if (l < 1e-10 || (x * nrm[t * 3] + y * nrm[t * 3 + 1] + z * nrm[t * 3 + 2]) / l < .35 || l < .06 * max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz)) bad = true;
    }
    if (bad || sh !== 2) continue;
    for (let i = head[a]; i >= 0;) { const nx = next[i], t = (i / 3) | 0; if (!dead[t]) { if (T[t * 3] === b || T[t * 3 + 1] === b || T[t * 3 + 2] === b) { dead[t] = 1; live--; } else { T[i] = b; next[i] = head[b]; head[b] = i; area(t); } } i = nx; }
    gone[a] = 1; for (let k = 0; k < 10; k++) Q[b * 10 + k] += Q[a * 10 + k]; ver[b]++;
    stamp++; for (let i = head[b]; i >= 0; i = next[i]) { const t = (i / 3) | 0; if (dead[t]) continue; for (let k = 0; k < 3; k++) { const v = T[t * 3 + k]; if (v !== b && mark[v] !== stamp) { mark[v] = stamp; add(v, b); } } }
  } };
  while (live > target && hn) { step(); if (nowMs() > KIT.deadline) yield; }
  const out = new Int32Array(live * 3); let k = 0; for (let t = 0; t < nt; t++) if (!dead[t]) { out[k++] = T[t * 3]; out[k++] = T[t * 3 + 1]; out[k++] = T[t * 3 + 2]; } return out;
}

// ===============================================================================================================
// H. BUILD JOB + REGISTRY
// ===============================================================================================================
// geometry buffer: 32 bytes per vertex — position (3 f32) | normal + – (s8×4) | bones (u8×4) | weights (u8×4) | uv (2 f32)
const GST = 32;
function* build(name, def) {
  if (def.prep) { yield* def.prep(); yield; }        // tables the body needs, filled in slices
  const t0 = nowMs(), b = new Body(def); def.name = name; const bg = def.body(b); if (bg && bg.next) yield* bg;      // body may be a generator that yields between its parts
   if (!b.bones.length) throw new Error('mobKit: ' + name + ' has no bones');
  for (const p of b.bones) if (!p.flow) p.flow = FLOW0;
  const T = def.tris || [12000, 3600, 900]; let m = null, RS = def.resK || 1;   // def.resK: put the value reported in info.resK here to skip the correcting second extraction
  if (b.V.length) {
    m = yield* extract(b, T[0], RS); const k = m.idx.length / 3 / T[0]; if (k > 1.25 || k < .55) m = yield* extract(b, T[0], RS *= clamp(sqrt(k), .5, 3));   // one correction towards the triangle budget
    if (def.sculpt) { yield; yield* def.sculpt(b, m); }          // fine relief in the mesh itself (73-mob-materials.js)
    yield* finish(b, m);
    if (def.uvOf) yield* loop(m.n, 512, (i0, i1) => { for (let i = i0; i < i1; i++) def.uvOf(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2], m.uv, i * 2); });      // rows of scales on a body that is not one tube
  } else m = { n: 0, pos: new Float32Array(0), N: new Float32Array(0), idx: new Int32Array(0), cell: new Float32Array(0), J: new Uint8Array(0), W: new Uint8Array(0), ao: new Float32Array(0), thin: new Float32Array(0), uv: new Float32Array(0), comb: new Float32Array(0), TW: new Float32Array(0), tix: {}, nT: 0, nb: { o: new Int32Array(1), a: new Int32Array(0) } };
  // hard parts: append vertices; occlusion from the body field at the root of each vertex
  let nv = m.n; const hp = b.hard; for (const h of hp) { h.n = h.P.length / 3; h.v0 = nv; nv += h.n; h.AO = new Float32Array(h.n); let all = 0; let hx = 0, hy = 0, hz = 0, hr = 0; for (let i = 0; i < h.P.length; i += 3) { hx += h.P[i]; hy += h.P[i + 1]; hz += h.P[i + 2]; } hx /= h.n; hy /= h.n; hz /= h.n; for (let i = 0; i < h.P.length; i += 3) hr = max(hr, hyp(h.P[i] - hx, h.P[i + 1] - hy, h.P[i + 2] - hz));
    const hb = lstN; if (lstN + b.V.length > LST.length) { const a = new Uint16Array(LST.length * 2); a.set(LST); LST = a; } if (b.V.length && h.o.ao) for (let i = 0; i < b.V.length; i++) if (vol(i, hx, hy, hz) < hr * 1.4 + .06 + b.V[i].k) LST[hb + all++] = i;
    yield* loop(h.n, 64, (i0, i1) => { for (let i = i0; i < i1; i++) { if (!h.o.ao || !all) { h.AO[i] = 1; continue; } let oc = 0; for (let k = 1; k <= 3; k++) { const e = .006 * k * k, d = field(hb, all, h.P[i * 3] + h.N[i * 3] * e, h.P[i * 3 + 1] + h.N[i * 3 + 1] * e, h.P[i * 3 + 2] + h.N[i * 3 + 2] * e); oc += clamp((e - d) / e, 0, 1.4) / k; } h.AO[i] = clamp(1 - oc * .5, .12, 1); } }); }
  const buf = new ArrayBuffer(nv * GST), F = new Float32Array(buf), S = new Int8Array(buf), U = new Uint8Array(buf); const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  const put = (i, x, y, z, nx, ny, nz, u, v) => { F[i * 8] = x; F[i * 8 + 1] = y; F[i * 8 + 2] = z; S[i * GST + 12] = s8(nx); S[i * GST + 13] = s8(ny); S[i * GST + 14] = s8(nz); F[i * 8 + 6] = u; F[i * 8 + 7] = v; mn[0] = min(mn[0], x); mn[1] = min(mn[1], y); mn[2] = min(mn[2], z); mx[0] = max(mx[0], x); mx[1] = max(mx[1], y); mx[2] = max(mx[2], z); };
  for (let i = 0; i < m.n; i++) { put(i, m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2], m.N[i * 3], m.N[i * 3 + 1], m.N[i * 3 + 2], m.uv[i * 2], m.uv[i * 2 + 1]); for (let k = 0; k < 4; k++) { U[i * GST + 16 + k] = m.J[i * 4 + k]; U[i * GST + 20 + k] = m.W[i * 4 + k]; } }
  for (const h of hp) for (let i = 0; i < h.n; i++) { const o = h.v0 + i; put(o, h.P[i * 3], h.P[i * 3 + 1], h.P[i * 3 + 2], h.N[i * 3], h.N[i * 3 + 1], h.N[i * 3 + 2], h.U[i * 2], h.U[i * 2 + 1]); const w = u8(h.B[i * 3 + 2]); U[o * GST + 16] = h.B[i * 3]; U[o * GST + 17] = h.B[i * 3 + 1]; U[o * GST + 20] = 255 - w; U[o * GST + 21] = w; }
  const M = { name, def, b, m, hardP: hp, nv, nb: b.bones.length, geo: buf, bmin: mn, bmax: mx, paints: new Map(), info: null, lods: [], ghost: null, gl: null, ready: false };
  yield; const pv = yield* paint(M, (def.variants && def.variants['']) || null); M.paints.set('', pv);
  // LODs: body by quadric collapse (seams of paint and the face are kept longer), then hard parts and the fur-only index list
  const D = new Uint8Array(pv), imp = new Float32Array(m.n), sid = new Uint8Array(m.n); for (let i = 0; i < m.n; i++) { const o = i * PST; sid[i] = (D[o + 11] > 127 ? 1 : 0) + D[o + 13] * 2; imp[i] = (1 + 2.5 * (D[o + 11] > 60 && D[o + 11] < 200 ? 1 : 0)) * (def.keep ? 1 + def.keep(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]) : 1); }
  const L0 = m.idx.length / 3 > T[0] * 1.3 ? yield* simplify(m, m.idx, T[0], imp, sid) : m.idx, L1 = m.n ? yield* simplify(m, L0, T[1], imp, sid) : L0, L2 = m.n ? yield* simplify(m, L1, T[2], imp, sid) : L0, bodyL = [L0, L1, L2]; for (let l = 3; l < T.length; l++) bodyL.push(m.n ? yield* simplify(m, bodyL[l - 1], T[l], imp, sid) : L0);      // a fourth number in def.tris: one more level, for herds (99-sx-sc-1)
  const parts = [], range = []; let cnt = 0; const app = a => { const r = [cnt, a.length]; parts.push(a); cnt += a.length; return r; };
  for (let l = 0; l < bodyL.length; l++) {
    const solid = [], gh = []; for (const h of hp) { if (h.o.lod < l) continue; const I = l > 1 && h.I2 ? h.I2 : l && h.I1 ? h.I1 : h.I, dst = h.o.ghost ? gh : solid; for (let i = 0; i < I.length; i++) dst.push(I[i] + h.v0); }
    const fr = furTris(bodyL[l], D);
    const r = app(bodyL[l]), s = app(Int32Array.from(solid)); range.push({ solid: [r[0], r[1] + s[1]], fur: app(fr), ghost: app(Int32Array.from(gh)), tris: (r[1] + s[1]) / 3 });
    yield;
  }
  const idx = nv < 65536 ? new Uint16Array(cnt) : new Uint32Array(cnt); let o = 0; for (const p of parts) { idx.set(p, o); o += p.length; }
  M.idx = idx; M.lods = range; M.info = { verts: nv, tris: range.map(r => r.tris), bones: M.nb, volumes: b.V.length, leaves: m.leaves || 0, resK: +RS.toFixed(2), ms: +(nowMs() - t0).toFixed(1) };
  if (KIT.setupRig) KIT.setupRig(M); return M;
}

const KIT = XX.mobKit = {
  MODE, Body, GST, PST, defs: Object.create(null), models: Object.create(null), deadline: 0, budget: 3.5, hurry: 9, rush: 0, queue: [], job: null, log: [], errors: Object.create(null),
  math: { eul, norm3, cross3, mix3, noise3, fbm3, sst, clamp, spl },
  // register(modelName, def): from now on every creature whose T.model is modelName is drawn by the kit once its body has been built
  register(name, def) { KIT.defs[name] = def; def.name = name; delete KIT.models[name]; delete KIT.errors[name]; const q = KIT.queue.indexOf(name); if (q < 0 && !def.lazy) KIT.queue.push(name); return def; },      // def.lazy: built on the first want()
  has(name) { return !!KIT.defs[name] && !KIT.errors[name]; },
  ready(name) { const m = KIT.models[name]; return !!m && m.ready; },
  // move a model to the front of the build queue (called every frame while a creature of that kind is in view without a body: the build then gets KIT.hurry ms per frame)
  want(name) { KIT.rush = 2; if (KIT.models[name] || (KIT.job && KIT.job.name === name)) return; const q = KIT.queue.indexOf(name); if (q < 0 && !KIT.has(name)) return; if (q) { if (q > 0) KIT.queue.splice(q, 1); KIT.queue.unshift(name); } },
  // any other sliced work: generator + callback (extra paint jobs, textures); runs before the model queue
  later(g, done) { KIT.tasks.push({ name: '', g, done, ms: 0 }); }, tasks: [],
  // run build work for up to `ms` milliseconds
  work(ms) {
    if (!KIT.job && !KIT.queue.length && !KIT.tasks.length) return false; const t0 = nowMs(); KIT.deadline = t0 + ms;
    do {
      if (!KIT.job) {
        if (KIT.tasks.length) KIT.job = KIT.tasks.shift();
        else { const n = KIT.queue.shift(); if (!n) return false; if (KIT.models[n]) continue; const def = KIT.defs[n]; KIT.job = { name: n, g: build(n, def), ms: 0, done: M => { M.info.ms = +KIT.job.ms.toFixed(1); if (KIT.defs[n] === def) KIT.models[n] = M; KIT.log.push(Object.assign({ name: n }, M.info)); M.ready = true; } }; }
      }
      const j = KIT.job, a = nowMs(); try { const r = j.g.next(); j.ms += nowMs() - a; if (r.done) { j.done(r.value); KIT.job = null; } } catch (e) { if (j.name) KIT.errors[j.name] = e; KIT.job = null; if (XX.logErr) XX.logErr('mobKit.build ' + j.name, e); else throw e; }
    } while (nowMs() < KIT.deadline); return true;
  },
  // build now, synchronously (tools, tests)
  flush(names) { if (names) for (let i = names.length - 1; i >= 0; i--) KIT.want(names[i]); const need = () => names ? names.some(n => KIT.defs[n] && !KIT.models[n] && !KIT.errors[n]) || KIT.tasks.length || KIT.job && !KIT.job.name : KIT.queue.length || KIT.job || KIT.tasks.length; let k = 0; while (need() && k++ < 1e4) KIT.work(1e9); return KIT.log; },
  paint, buildSync(name, def) { KIT.deadline = 1e18; const g = build(name, def); let r; do r = g.next(); while (!r.done); return r.value; },
  runSync(g) { const d = KIT.deadline; KIT.deadline = 1e18; let r; do r = g.next(); while (!r.done); KIT.deadline = d; return r.value; }
};
