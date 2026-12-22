// 31-trees-gen.js — tree and bamboo geometry (pure CPU, no GL). docs/modules/trees.md
// Skeletons grow by space colonisation from a species-specific crown shape (guided limbs first, twigs after), radii follow the pipe model,
// foliage is hung on the twigs as cards that carry whole modelled sprays (31-trees-gl.js bakes the sprays from the leaf models below).
const TAU = Math.PI * 2, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, abs = Math.abs;
const cl = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => hyp(a[0], a[1], a[2]);
const nrm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rngOf = s => { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// kinds (meshes) and leaf layers (spray textures)
const KN = ['camphor', 'camphorB', 'ancient', 'ginkgo', 'maple', 'blossom', 'sweetgum', 'willow', 'bamboo', 'pine', 'fir', 'firBig'];
const K = {}; KN.forEach((n, i) => { K[n] = i; });
const LN = ['camphor', 'ginkgo', 'maple', 'blossom', 'sweetgum', 'willow', 'bamboo', 'pine', 'fir', 'giant'];                 // giant: the camphor spray of trees drawn at 2-3.5 x size, with leaves half as large
const LAYER = {}; LN.forEach((n, i) => { LAYER[n] = i; });

// ------------------------------------------------------------------------------------------------ skeleton
function Skel() { this.p = []; this.par = []; this.w = []; this.g = []; }          // point, parent, guide flag (1 trunk, 2 limb, 0 grown)
Skel.prototype.add = function (p, par, g) { this.p.push(p); this.par.push(par); this.g.push(g || 0); return this.p.length - 1; };
// guided branch: from node i to the target through a bent path; wob = sideways waviness, sag > 0 leaves flat then rises, < 0 rises then arches over
Skel.prototype.limb = function (i, to, D, rnd, wob, sag, g) {
  const a = this.p[i], L = len(sub(to, a)), n = max(2, Math.round(L / D)), d = nrm(sub(to, a)), s = nrm(crs(d, [.1, 1, .05])), u = crs(s, d), f1 = rnd() * 6, f2 = rnd() * 6, w = wob * L; let q = i;
  for (let k = 1; k <= n; k++) { const t = k / n, e = sin(t * Math.PI); const o = w * e * sin(t * 5.2 + f1), v = w * .7 * e * sin(t * 4.1 + f2) - sag * L * e; q = this.add(add(lerp3(a, to, t), add(mul(s, o), mul(u, v))), q, g || 2); }
  return q;
};
Skel.prototype.near = function (p, test) { let b = -1, bd = 1e9; for (let i = 0; i < this.p.length; i++) { if (test && !test(i)) continue; const d = len(sub(this.p[i], p)); if (d < bd) { bd = d; b = i; } } return b; };
// space colonisation inside lobes [x,y,z, rx,ry,rz, weight]
Skel.prototype.grow = function (lobes, o, rnd) {
  const A = [], W = lobes.reduce((s, l) => s + (l[6] || 1) * l[3] * l[5], 0);
  for (const l of lobes) { const n = Math.round(o.n * (l[6] || 1) * l[3] * l[5] / W); for (let i = 0; i < n; i++) { const a = rnd() * TAU, z = rnd() * 2 - 1, r = Math.cbrt(mix(o.in3 == null ? .2 : o.in3, 1, rnd())), q = Math.sqrt(1 - z * z); const p = [l[0] + cos(a) * q * r * l[3], l[1] + z * r * l[4], l[2] + sin(a) * q * r * l[5]]; if (p[1] > (o.y0 || 0)) A.push(p); } }
  const nA = A.length, bi = new Int32Array(nA), bd = new Float32Array(nA).fill(1e9), dead = new Uint8Array(nA), P = this.p, D = o.D, di2 = o.di * o.di, dk2 = o.dk * o.dk;
  const see = i => { const p = P[i]; for (let k = 0; k < nA; k++) { if (dead[k]) continue; const a = A[k], x = a[0] - p[0], y = a[1] - p[1], z = a[2] - p[2], d = x * x + y * y + z * z; if (d < bd[k]) { bd[k] = d; bi[k] = i; if (d < dk2) dead[k] = 1; } } };
  for (let i = o.from || 0; i < P.length; i++) see(i);
  for (let it = 0; it < (o.it || 60); it++) {
    const acc = new Map(); let any = false;
    for (let k = 0; k < nA; k++) { if (dead[k] || bd[k] > di2) continue; const i = bi[k], p = P[i], a = A[k], q = 1 / Math.sqrt(bd[k]); let v = acc.get(i); if (!v) acc.set(i, v = [0, 0, 0]); v[0] += (a[0] - p[0]) * q; v[1] += (a[1] - p[1]) * q; v[2] += (a[2] - p[2]) * q; }
    for (const [i, v] of acc) {
      const pr = this.par[i], pd = pr >= 0 ? nrm(sub(P[i], P[pr])) : [0, 1, 0]; let d = nrm(v); const j = o.jit || .3;
      d = nrm([d[0] + pd[0] * o.stiff + (rnd() - .5) * j, d[1] + pd[1] * o.stiff + o.up + (rnd() - .5) * j, d[2] + pd[2] * o.stiff + (rnd() - .5) * j]);
      const q = add(P[i], mul(d, D)); let bad = false; for (let c = i + 1; c < P.length; c++) if (this.par[c] === i && len(sub(P[c], q)) < D * .45) { bad = true; break; }
      if (bad || P.length > (o.max || 1500)) continue; any = true; see(this.add(q, i, 0));
    }
    if (!any) break;
  }
};
// radii (pipe model, exponent solved so that the root gets r0), children lists, heaviest child
Skel.prototype.solve = function (r0, rt, taper) {
  const n = this.p.length, P = this.p, ch = this.ch = P.map(() => []), tips = new Float32Array(n);
  for (let i = 1; i < n; i++) ch[this.par[i]].push(i);
  for (let i = n - 1; i >= 0; i--) { if (!ch[i].length) tips[i] = 1; else for (const c of ch[i]) tips[i] += tips[c]; }
  const e = cl(Math.log(tips[0]) / Math.log(r0 / rt), 2.2, 3.4), k = r0 / (rt * Math.pow(tips[0], 1 / e)); this.tips = tips;
  this.r = new Float32Array(n); for (let i = 0; i < n; i++) { const q = Math.pow(tips[i] / tips[0], .35); this.r[i] = rt * Math.pow(tips[i], 1 / e) * mix(1, k, q); }
  if (taper) { let t = 0; for (let i = 0; i < n; i++) if (this.g[i] === 1) t = i; const y1 = P[t][1]; for (let i = 0; i <= t; i++) if (this.g[i] === 1) this.r[i] = max(.02, r0 * Math.pow(cl(1 - max(0, P[i][1]) / (y1 + .15), 0, 1), taper)); }
  for (let s = 0; s < 2; s++) for (let i = 1; i < n; i++) if (!this.g[i] && ch[i].length) { const a = P[this.par[i]]; let c = ch[i][0]; for (const x of ch[i]) if (tips[x] > tips[c]) c = x; P[i] = lerp3(P[i], mul(add(a, P[c]), .5), .4); }
  this.chains = []; const st = [[0, -1]];
  while (st.length) { const [i0, par] = st.pop(), c = par >= 0 ? [par, i0] : [i0]; let i = i0; for (;;) { const L = ch[i]; if (!L.length) break; let b = L[0]; for (const x of L) if (tips[x] * (this.g[x] === 1 ? 9 : 1) > tips[b] * (this.g[b] === 1 ? 9 : 1)) b = x; for (const x of L) if (x !== b) st.push([x, i]); c.push(b); i = b; } this.chains.push(c); }
  // distance from the tip along the wood (metres): drives the wind and where twigs carry leaves
  this.tip = new Float32Array(n); for (let i = n - 1; i > 0; i--) this.tip[this.par[i]] = max(this.tip[this.par[i]], this.tip[i] + len(sub(P[i], P[this.par[i]])));
};

// ------------------------------------------------------------------------------------------------ mesh writer
// vertex: p3 f32, c3 f32 (card pivot | bark: straightened coordinates r cosθ, length, r sinθ), n + ao, t + rank, b + seed (snorm8), uv2 f32, part / flex / phase / fade (unorm8)
const VB = 48;
function Mesh() { this.cap = 9000; this.buf = new ArrayBuffer(this.cap * VB); this.f = new Float32Array(this.buf); this.i8 = new Int8Array(this.buf); this.u8 = new Uint8Array(this.buf); this.n = 0; }
Mesh.prototype.v = function (p, c, n, ao, t, rank, b, seed, u, v, part, flex, ph, w) {
  if (this.n === this.cap) { this.cap *= 2; const o = this.u8; this.buf = new ArrayBuffer(this.cap * VB); this.f = new Float32Array(this.buf); this.i8 = new Int8Array(this.buf); this.u8 = new Uint8Array(this.buf); this.u8.set(o); }
  const k = this.n * 12, q = this.n * VB, F = this.f, I = this.i8, U = this.u8; F[k] = p[0]; F[k + 1] = p[1]; F[k + 2] = p[2]; F[k + 3] = c[0]; F[k + 4] = c[1]; F[k + 5] = c[2];
  I[q + 24] = n[0] * 127; I[q + 25] = n[1] * 127; I[q + 26] = n[2] * 127; I[q + 27] = cl(ao, 0, 1) * 254 - 127; I[q + 28] = t[0] * 127; I[q + 29] = t[1] * 127; I[q + 30] = t[2] * 127; I[q + 31] = cl(rank, 0, 1) * 254 - 127;
  I[q + 32] = b[0] * 127; I[q + 33] = b[1] * 127; I[q + 34] = b[2] * 127; I[q + 35] = cl(seed, 0, 1) * 254 - 127; F[k + 9] = u; F[k + 10] = v; U[q + 44] = part * 255; U[q + 45] = cl(flex, 0, 1) * 255; U[q + 46] = ph * 255; U[q + 47] = cl(w == null ? 1 : w, 0, 1) * 255;
  return this.n++;
};
// light seen by a point inside the crown: density grid of the foliage, a few rays
function Vol(cards, g) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const c of cards) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], c.m[k]); hi[k] = max(hi[k], c.m[k]); } if (!cards.length) { lo.fill(0); hi.fill(1); }
  const N = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / g) + 5), o = lo.map(v => v - 2 * g), nx = N[0], nxy = N[0] * N[1]; let D = new Float32Array(nxy * N[2]);
  for (const c of cards) for (let s = 0; s < 3; s++) { const p = lerp3(c.p, c.tip, .2 + .35 * s), x = (p[0] - o[0]) / g | 0, y = (p[1] - o[1]) / g | 0, z = (p[2] - o[2]) / g | 0, i = x + y * nx + z * nxy; if (i >= 0 && i < D.length) D[i] += c.area / 3 / (g * g * g); }
  for (let s = 0; s < 2; s++) { const B = new Float32Array(D.length); for (let i = nxy; i < D.length - nxy; i++) B[i] = D[i] * .28 + .12 * (D[i - 1] + D[i + 1] + D[i - nx] + D[i + nx] + D[i - nxy] + D[i + nxy]); D = B; }
  const at = (x, y, z) => { x = (x - o[0]) / g - .5; y = (y - o[1]) / g - .5; z = (z - o[2]) / g - .5; const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); if (i < 0 || j < 0 || k < 0 || i >= N[0] - 1 || j >= N[1] - 1 || k >= N[2] - 1) return 0; x -= i; y -= j; z -= k; const q = i + j * nx + k * nxy;
    return mix(mix(mix(D[q], D[q + 1], x), mix(D[q + nx], D[q + nx + 1], x), y), mix(mix(D[q + nxy], D[q + nxy + 1], x), mix(D[q + nxy + nx], D[q + nxy + nx + 1], x), y), z); };
  const R = [[0, 1, 0, .3], [.72, .69, 0, .15], [-.72, .69, 0, .15], [0, .69, .72, .15], [0, .69, -.72, .15], [.8, -.1, .6, .06], [-.8, -.1, .6, .06], [.6, -.1, -.8, .06], [-.6, -.1, -.8, .06]], h = g * .9;
  this.ao = (p, k) => { let s = 0, w = 0; for (const r of R) { let a = 0; for (let i = 1; i <= 8; i++) a += at(p[0] + r[0] * h * i, p[1] + r[1] * h * i, p[2] + r[2] * h * i); s += r[3] * Math.exp(-a * h * k); w += r[3]; } return s / w; };
  this.grad = p => { const e = g * .9; return [at(p[0] - e, p[1], p[2]) - at(p[0] + e, p[1], p[2]), at(p[0], p[1] - e, p[2]) - at(p[0], p[1] + e, p[2]), at(p[0], p[1], p[2] - e) - at(p[0], p[1], p[2] + e)]; };
}

// ------------------------------------------------------------------------------------------------ foliage cards
// spray card: base p, growth direction b, face normal bias f, roll, size w × h, texture variant
function Cards(rnd) { this.L = []; this.rnd = rnd; }
Cards.prototype.spray = function (p, b, f, roll, w, h, o) {
  o = o || {}; b = nrm(b); let n = sub(f, mul(b, dot(f, b))); if (len(n) < .05) n = crs(b, [b[2] + .3, .1, .9]); n = nrm(n); let t = crs(b, n); const c = cos(roll), s = sin(roll); t = nrm(add(mul(t, c), mul(n, s)));
  const tip = add(p, mul(b, h)); this.L.push({ p, b, t, w, h, tip, m: lerp3(p, tip, .55), area: w * h * (o.cov || .5), vr: Math.floor(this.rnd() * 4), seed: this.rnd(), flex: o.flex == null ? .5 : o.flex, ph: this.rnd(), up: o.up || 0, piv: o.piv == null ? .4 : o.piv, hang: o.hang || 0 });
};

// ------------------------------------------------------------------------------------------------ species
// returns { sk, cards, roots, stubs, H (nominal), bark params, card scale }
const sph = (rnd, a) => { const z = rnd() * 2 - 1, q = rnd() * TAU, r = Math.sqrt(1 - z * z); return [cos(q) * r * a, z * a, sin(q) * r * a]; };
function leaves(T, o) {        // sprays on every twig: outward and upward, two faces per tuft so that a crown has no thin side
  const { sk, C, rnd } = T, P = sk.p, n = P.length;
  for (let i = 1; i < n; i++) {
    if (sk.g[i] === 1 || sk.tip[i] > o.tip || (sk.g[i] && sk.tip[i] > .3)) continue; const d = nrm(sub(P[i], P[sk.par[i]])), end = !sk.ch[i].length, m = end ? o.end : (rnd() < o.side ? 1 : 0);
    for (let k = 0; k < m; k++) {
      const out = nrm([P[i][0] - o.c[0], (P[i][1] - o.c[1]) * .7, P[i][2] - o.c[2]]), b = add(add(mul(d, end ? .8 : .25), mul(out, o.out)), add([0, o.up, 0], sph(rnd, o.jit)));
      const z = o.s * mix(.72, 1.18, rnd()), f = add([0, o.flat, 0], add(mul(out, .55), sph(rnd, .35))); C.spray(P[i], b, f, (rnd() - .5) * o.roll + (k & 1 ? 1.25 : 0), z * o.asp, z, { flex: .55 + .35 * rnd(), up: o.nup, cov: o.cov });
    }
  }
}
function broad(seed, q) {
  const rnd = rngOf(seed), sk = new Skel(), R = (a, b) => mix(a, b, rnd()), T = { rnd, sk, C: new Cards(rnd) }, bx = R(-.25, .25), bz = R(-.25, .25);
  let i = sk.add([0, -.5, 0], -1, 1); const nT = Math.ceil((q.fork + .5) / .32); for (let k = 1; k <= nT; k++) { const y = -.5 + (q.fork + .5) * k / nT, t = max(0, y) / q.fork; i = sk.add([bx * t * t + .1 * sin(t * 3.7 + seed) * t * q.bend, y, bz * t * t + .1 * cos(t * 3.1 + seed) * t * q.bend], i, 1); }
  const L = [];
  for (const g of q.rings) for (let k = 0; k < g[0]; k++) { const a = (k + R(-.28, .28)) / g[0] * TAU + g[5], r = g[1] * R(.86, 1.12), s = g[3] * R(.82, 1.16); L.push([cos(a) * r, g[2] + R(-.35, .35), sin(a) * r, s, s * g[4], s, g[6] || 1]); }
  if (q.lead) for (let k = 1; k <= q.lead.n; k++) i = sk.add([bx + .14 * sin(k * .9 + seed), q.fork + (q.lead.y - q.fork) * k / q.lead.n, bz + .14 * cos(k * .8 + seed)], i, 1);
  L.sort((a, b) => a[1] - b[1]);
  for (const l of L) { if (l[3] < q.lmin) continue; const r = hyp(l[0], l[2]), yj = q.lead ? cl(l[1] - r * q.lead.rise, q.fork, q.lead.y - .3) : q.fork - R(0, q.fork * .22); let j = sk.near([bx, yj, bz], k => sk.g[k] === 1); if (!q.lead && L.indexOf(l) > 3) { const m = sk.near(mul([l[0], l[1] * .75, l[2]], .55), k => sk.g[k] === 2 && sk.p[k][1] > q.fork + .3); if (m >= 0) j = m; }
    sk.limb(j, [l[0] * .8, l[1] - l[4] * .35, l[2] * .8], q.D, rnd, q.wob, q.sag); }
  sk.grow(L, { n: q.n, D: q.D, di: q.di || 2.4, dk: q.dk, stiff: q.stiff, up: q.gup, jit: q.gj, max: 1700, in3: q.in3 }, rnd); sk.solve(q.r0, q.rt);
  leaves(T, Object.assign({ c: [0, q.cy, 0] }, q.leaf)); T.H = q.H; T.r0 = q.r0; T.flare = q.flare; T.nr = q.nr; T.stub = q.stub; T.lobes = q.lobes; T.aoK = q.aoK || .55; return T;
}
const SPEC = {
  // 樟: short heavy bole, sinuous spreading limbs, a wide crown of separate billows
  camphor: s => broad(s, { H: 7.2, fork: 2.35, bend: 1.6, r0: .40, rt: .011, flare: .75, nr: 7, lobes: 5, stub: 2, cy: 5.4, D: .36, dk: .62, stiff: .55, gup: .10, gj: .42, n: 800, wob: .075, sag: -.10, lmin: 1.15,
    rings: [[1, .3, 8.1, 1.7, .66, 0], [5, 2.0, 7.2, 1.55, .66, .5], [7, 3.3, 6.0, 1.5, .62, .1], [6, 3.0, 4.6, 1.2, .55, .7, .9]], leaf: { tip: 1.15, end: 4, side: .95, out: .55, up: .22, jit: .55, flat: .9, roll: 1.7, s: 1.22, asp: 1, cov: .55, nup: .2 } }),
  camphorB: s => broad(s, { H: 7.2, fork: 1.9, bend: 2.6, r0: .40, rt: .011, flare: .9, nr: 6, lobes: 4, stub: 3, cy: 5.2, D: .36, dk: .62, stiff: .5, gup: .12, gj: .45, n: 780, wob: .10, sag: -.08, lmin: 1.1,
    rings: [[1, .9, 7.9, 1.6, .66, 1], [3, 1.9, 7.4, 1.4, .68, 1.3], [6, 3.3, 6.3, 1.55, .58, .4], [5, 3.4, 4.9, 1.25, .55, 1.1, .9], [3, 2.3, 4.0, 1.0, .55, 2.2, .85]], leaf: { tip: 1.15, end: 4, side: .95, out: .55, up: .22, jit: .55, flat: .9, roll: 1.7, s: 1.22, asp: 1, cov: .55, nup: .2 } }),
  // 古樟: the same tree seen at two to three and a half times the size: more limbs, much smaller sprays
  ancient: s => broad(s, { H: 7.2, fork: 2.0, bend: 2.2, r0: .44, rt: .0055, flare: 1.15, nr: 9, lobes: 7, stub: 5, cy: 5.2, D: .27, dk: .40, stiff: .5, gup: .08, gj: .5, n: 1250, wob: .11, sag: -.09, lmin: .95,
    rings: [[1, .4, 8.2, 1.35, .62, 0], [5, 2.0, 7.4, 1.2, .6, .5], [7, 3.3, 6.2, 1.2, .55, .1], [6, 3.4, 4.9, 1.0, .52, .7], [3, 2.6, 3.9, .75, .5, 1.7]], leaf: { tip: .62, end: 3, side: .6, out: .5, up: .2, jit: .55, flat: 1, roll: 1.6, s: .82, asp: 1, cov: .55, nup: .22 } }),
  // 銀杏: straight leader, steeply ascending limbs, foliage close along the spurs
  ginkgo: s => broad(s, { H: 7.6, fork: 1.9, bend: .7, r0: .36, rt: .010, flare: .6, nr: 6, lobes: 5, stub: 3, cy: 5.0, D: .36, dk: .60, stiff: .75, gup: .30, gj: .3, n: 640, wob: .045, sag: .06, lmin: .9, lead: { n: 16, y: 8.6, rise: 1.15 },
    rings: [[1, .1, 9.5, .85, 1.3, 0], [4, 1.05, 8.3, 1.0, 1.05, .3], [5, 1.95, 7.0, 1.15, .95, .9], [6, 2.75, 5.5, 1.25, .85, .2], [5, 2.6, 4.1, 1.0, .7, .8, .9]], leaf: { tip: 1.2, end: 4, side: 1, out: .35, up: .42, jit: .5, flat: .6, roll: 2.2, s: 1.12, asp: 1, cov: .5, nup: .12 } }),
  // 楓: forks low, thin wide limbs, foliage in level tiers with air between them
  maple: s => broad(s, { H: 6.8, fork: 1.45, bend: 1.8, r0: .33, rt: .010, flare: .65, nr: 6, lobes: 4, stub: 2, cy: 4.4, D: .35, dk: .56, stiff: .6, gup: .02, gj: .34, n: 700, wob: .07, sag: -.12, lmin: .9, in3: .05,
    rings: [[2, .7, 8.1, 1.3, .36, .4], [4, 1.9, 7.2, 1.45, .32, .9], [5, 2.9, 6.1, 1.5, .30, .2], [6, 3.4, 4.9, 1.35, .28, .6], [3, 2.5, 3.8, 1.0, .28, 1.2, .8]], leaf: { tip: 1.1, end: 4, side: .95, out: .6, up: .02, jit: .4, flat: 1.6, roll: .9, s: 1.15, asp: 1, cov: .55, nup: .5 } }),
  // 桃 / 梅: low, crooked, dark; blossom sits on bare twigs
  blossom: s => broad(s, { H: 6.2, fork: 1.15, bend: 3.2, r0: .30, rt: .010, flare: .6, nr: 5, lobes: 3, stub: 4, cy: 3.6, D: .34, dk: .52, stiff: .42, gup: .16, gj: .75, n: 620, wob: .15, sag: -.05, lmin: .8,
    rings: [[2, 1.0, 7.3, 1.1, .7, .4], [4, 2.0, 6.5, 1.25, .62, .9], [6, 3.1, 5.3, 1.3, .55, .2], [4, 3.2, 4.1, 1.0, .5, .8]], leaf: { tip: 1.3, end: 4, side: .9, out: .45, up: .3, jit: .55, flat: .5, roll: 2.4, s: 1.1, asp: 1, cov: .42, nup: .15 } }),
  // 楓香 / 楊: tall and narrow
  sweetgum: s => broad(s, { H: 9.5, fork: 2.9, bend: .8, r0: .185, rt: .0085, flare: .6, nr: 5, lobes: 5, stub: 3, cy: 6.4, D: .34, dk: .55, stiff: .7, gup: .22, gj: .34, n: 520, wob: .06, sag: .03, lmin: .6, lead: { n: 20, y: 9.7, rise: .9 },
    rings: [[1, .1, 10.4, .62, 1.3, 0], [3, .75, 9.3, .8, .95, .3], [4, 1.35, 8.0, .95, .85, .9], [4, 1.75, 6.6, 1.0, .8, .2], [4, 1.8, 5.2, .92, .75, .8], [3, 1.4, 4.0, .72, .7, .1]], leaf: { tip: 1.05, end: 5, side: 1, out: .5, up: .2, jit: .55, flat: .8, roll: 1.9, s: 1.02, asp: 1, cov: .55, nup: .15 } }),
  // 垂柳: leaning bole, arching boughs, long curtains
  willow(s) {
    const T = broad(s, { H: 7.4, fork: 1.75, bend: 3.0, r0: .29, rt: .010, flare: .6, nr: 5, lobes: 4, stub: 3, cy: 4.6, D: .36, dk: .66, stiff: .75, gup: .12, gj: .35, n: 420, wob: .09, sag: -.24, lmin: .7,
      rings: [[1, .3, 7.7, 1.0, .6, 0], [4, 1.35, 7.0, .95, .5, .4], [6, 2.35, 6.0, .95, .45, .1], [4, 2.55, 4.9, .75, .45, .9]], leaf: { tip: 1.0, end: 4, side: .8, out: .75, up: .22, jit: .6, flat: .8, roll: 2.0, s: .95, asp: .75, cov: .3, nup: .25 } });
    const { sk, C, rnd } = T, P = sk.p; T.flexV = 1;
    for (let i = 1; i < P.length; i++) { if (sk.tip[i] > 1.35 || P[i][1] < 3.4) continue; const m = sk.ch[i].length ? (rnd() < .7 ? 3 : 2) : 4; for (let k = 0; k < m; k++) { const a = Math.atan2(P[i][2], P[i][0]) + (rnd() - .5) * 2.2, r = hyp(P[i][0], P[i][2]), h = min(P[i][1] - mix(.9, 2.3, rnd() * rnd()), mix(1.7, 3.9, rnd()) * ss(.2, 1.9, r + .5)); if (h < .8) continue;
      C.spray(add(P[i], [(rnd() - .5) * .5, .06, (rnd() - .5) * .5]), [cos(a) * .10, -1, sin(a) * .10], [cos(a), .1, sin(a)], (rnd() - .5) * 1.8, .60, h, { flex: 1, up: .1, cov: .34, piv: .02, hang: 1 }); } }
    return T;
  },
  // 黃山松: bent bole with plated bark, few long level limbs, flat tables of needles, open air between
  pine(s) {
    const rnd = rngOf(s), sk = new Skel(), R = (a, b) => mix(a, b, rnd()), T = { rnd, sk, C: new Cards(rnd) }; let i = sk.add([0, -.5, 0], -1, 1); const a0 = rnd() * TAU, top = 9.6;
    for (let k = 1; k <= 34; k++) { const y = -.5 + (top + .5) * k / 34, t = max(0, y) / top, w = .42 * sin(t * 4.2) * t + .75 * t * t; i = sk.add([cos(a0) * w + .10 * sin(t * 11), y, sin(a0) * w + .10 * cos(t * 9)], i, 1); }
    const L = [], n = 13; for (let k = 0; k < n; k++) { const u = k / (n - 1), y = mix(3.9, 9.7, Math.pow(u, .85)), a = a0 + 2.4 * k + R(-.4, .4), r = mix(2.7, .55, Math.pow(u, 1.3)) * R(.72, 1.12), z = mix(1.28, .9, u) * R(.8, 1.12); const j = sk.near([0, y - .25 - .12 * r, 0], q => sk.g[q] === 1 && abs(sk.p[q][1] - y + .25 + .12 * r) < .4), c = sk.p[j] || [0, y, 0];
      const e = [c[0] + cos(a) * r, y + .12 * r - .02 * r * r, c[2] + sin(a) * r, z, z * .16, z, 1]; L.push(e); if (r > .3) sk.limb(j, [e[0], e[1] - .1, e[2]], .32, rnd, .07, .09); }
    L.push([sk.p[34][0], top + .25, sk.p[34][2], .75, .22, .75, 1.2]); sk.grow(L, { n: 760, D: .29, di: 1.8, dk: .40, stiff: .5, up: .02, jit: .4, max: 1300, in3: 0 }, rnd); sk.solve(.29, .011, .62);
    leaves(T, { c: [0, 4, 0], tip: .95, end: 4, side: .9, out: .35, up: .30, jit: .42, flat: 1.8, roll: 1.0, s: .88, asp: 1, cov: .42, nup: .55 }); T.H = 10.5; T.r0 = .30; T.flare = .55; T.nr = 5; T.lobes = 4; T.stub = 7; T.aoK = .55; return T;
  },
  // 杉: straight mast, whorls of drooping boughs
  fir(s, big) {
    const rnd = rngOf(s), sk = new Skel(), R = (a, b) => mix(a, b, rnd()), T = { rnd, sk, C: new Cards(rnd), H: 10.5, r0: .27, flare: big ? 1.0 : .7, nr: big ? 8 : 5, lobes: big ? 7 : 4, stub: big ? 12 : 9, aoK: .5 }; let i = sk.add([0, -.5, 0], -1, 1);
    const tr = [0]; for (let k = 1; k <= 38; k++) { const y = -.5 + 11.6 * k / 38, t = max(0, y) / 11; i = sk.add([.10 * sin(t * 5 + s), y, .10 * cos(t * 4 + s) - .1], i, 1); tr.push(i); }
    const nb = big ? 104 : 78, y0 = big ? 3.0 : 1.7, sc = big ? .66 : 1.05; for (let k = 0; k < nb; k++) {
      const u = (k + R(-.3, .3)) / nb, y = mix(y0, 10.75, Math.pow(cl(u, 0, 1), .92)), a = k * 2.399 + R(-.3, .3), Lb = (mix(2.7, .26, Math.pow(cl(u, 0, 1), .95)) * ss(-.25, .12, u) + .12) * R(.72, 1.14), j = sk.near([0, y, 0], q => sk.g[q] === 1), o = sk.p[j], n = max(2, Math.round(Lb / .42)), up = mix(-.06, .55, u); let q = j; const pts = [];
      for (let e = 1; e <= n; e++) { const t = e / n, w = a + .12 * sin(t * 3 + k); q = sk.add([o[0] + cos(w) * Lb * t, o[1] + (up * t - (.46 - .25 * u) * t * t + .16 * t * t * t) * Lb, o[2] + sin(w) * Lb * t], q, 0); pts.push(q); }
      const dir = [cos(a), up - .15, sin(a)], side = [-sin(a), 0, cos(a)];
      for (let e = 0; e < n; e++) { const p = sk.p[pts[e]], t = (e + 1) / n, z = sc * mix(1.0, 1.26, rnd()) * mix(1, .72, u); if (t > .2 || Lb < 1) for (const g of big ? [-1, 1, 0] : [-1, 1]) T.C.spray(p, add(add(mul(dir, .75), mul(side, g * mix(.85, .5, t))), [0, -.22 - .34 * rnd(), 0]), [0, 1, 0], g * -.45 + R(-.4, .4), z * .72, z, { flex: .35 + .45 * t, up: .35, cov: .55 });
        if (e === n - 1) for (let g = 0; g < 2; g++) T.C.spray(p, add(dir, [0, -.12, 0]), [0, 1, 0], g * 1.1 + R(-.3, .3), z * .72, z, { flex: .8, up: .35, cov: .55 }); } }
    for (let k = 0; k < 6; k++) T.C.spray([.1 * sin(5), 10.6 + k * .1, 0], [R(-.35, .35), 1, R(-.35, .35)], [cos(k * 2.1), .1, sin(k * 2.1)], 0, .5 * (big ? .8 : 1), .85 * (big ? .8 : 1), { flex: .5, up: .2, cov: .5 });
    sk.solve(.27, .012, .85); return T;
  },
  firBig(s) { return SPEC.fir(s, 1); },
  // 竹: one culm, arching at the tip, branches in pairs at the nodes of the upper half
  bamboo(s) {
    const rnd = rngOf(s), sk = new Skel(), T = { rnd, sk, C: new Cards(rnd), H: 15.2, r0: .062, flare: 0, nr: 0, lobes: 0, stub: 0, aoK: .42, culm: 1 }, top = 15.2, a0 = 0; let i = sk.add([0, -.4, 0], -1, 1); T.nodesY = [];
    let y = .05, d = .22; const bend = t => [cos(a0) * 1.9 * Math.pow(t, 3.4), sin(a0) * 1.9 * Math.pow(t, 3.4)]; const tr = []; while (y < top) { const t = y / top, b = bend(t); i = sk.add([b[0], y - .75 * Math.pow(t, 6), b[1]], i, 1); tr.push(i); T.nodesY.push(y); d = min(d + .035, .58) * (t > .7 ? .955 : 1); y += max(d, .3); }
    sk.solve(.062, .05); const n = tr.length; for (let k = 0; k < n; k++) sk.r[tr[k]] = .064 * Math.pow(1 - .93 * Math.pow(k / n, 1.6), 1); sk.r[0] = .066;
    for (let k = Math.floor(n * .40); k < n; k++) { const p = sk.p[tr[k]], u = (k / n - .40) / .60, a = k * 2.0 + rnd() * .8, m = u < .12 ? 1 : 2; for (let g = 0; g < m; g++) { const aa = a + g * 2.2 + (rnd() - .5) * .7, L = (.75 + .75 * sin(Math.PI * cl(u * .9 + .08, 0, 1))) * mix(.8, 1.2, rnd()), e = [p[0] + cos(aa) * L, p[1] + L * .55, p[2] + sin(aa) * L]; const b = sk.add(e, tr[k], 0); sk.r[b] = .004; sk.ch[tr[k]].push(b); sk.ch.push([]); sk.chains.push([tr[k], b]);
        for (let q = 0; q < 7; q++) { const t = .25 + .125 * q, z = lerp3(p, e, t), w = aa + (rnd() - .5) * 2.6; T.C.spray(z, [cos(w) * .75, .15 - .75 * rnd(), sin(w) * .75], [0, 1, 0], (rnd() - .5) * 2.4, .84, 1.0 * mix(.8, 1.2, rnd()), { flex: .8, up: .2, cov: .4 }); } } }
    for (let q = 0; q < 6; q++) T.C.spray(sk.p[tr[n - 1 - (q >> 1)]], [1, -.5 - .2 * q, (rnd() - .5) * 1.2], [0, 1, 0], rnd() * 2, .8, 1, { flex: .9, up: .2, cov: .4 });
    sk.tip = new Float32Array(sk.p.length); return T;
  }
};

// ------------------------------------------------------------------------------------------------ meshing
const noise1 = (x, s) => { const i = Math.floor(x), f = x - i, h = k => { const v = sin(k * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }; const u = f * f * (3 - 2 * f); return mix(h(i), h(i + 1), u); };
function build(kind, seed) {
  const T = SPEC[KN[kind]](seed), { sk, C, rnd } = T, P = sk.p, M = new Mesh(), vol = new Vol(C.L, .5), blocks = [];
  const aoAt = p => .16 + .84 * vol.ao(p, T.aoK), H = T.H;
  // tube along points with parallel-transported frame. o: seg, L0 (length offset), fn(θ, y, i) radius factor, flex(i), ph
  const tube = (pts, rad, I, o) => {
    const n = pts.length, S = o.seg, base = M.n; let bx = null, Ls = o.L0 || 0;
    for (let i = 0; i < n; i++) {
      const tg = nrm(sub(pts[min(i + 1, n - 1)], pts[max(i - 1, 0)])); if (!bx) { bx = abs(tg[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; } bx = nrm(sub(bx, mul(tg, dot(bx, tg)))); const by = crs(tg, bx); if (i) Ls += len(sub(pts[i], pts[i - 1]));
      const ao = o.ao ? o.ao(pts[i]) : aoAt(pts[i]), fx = o.flex ? o.flex(i) : 0;
      for (let k = 0; k <= S; k++) {
        const a = k / S * TAU, ca = cos(a), sa = sin(a), dir = add(mul(bx, ca), mul(by, sa)); let r = rad[i], nn = dir, A = ao;
        if (o.fn) { const y = pts[i][1], f = o.fn(a, y), e = .08, fa = (o.fn(a + e, y) - o.fn(a - e, y)) / (2 * e), fy = (o.fn(a, y + .05) - o.fn(a, y - .05)) * 10; const td = add(mul(bx, -sa), mul(by, ca)); r *= f; nn = nrm(sub(sub(dir, mul(td, fa / f)), mul(tg, fy * rad[i]))); A *= cl(.55 + .75 * (f - .55), .45, 1); }
        const pp = add(pts[i], mul(dir, r)); M.v(pp, [ca * r, Ls, sa * r], nn, A * (o.gnd ? mix(.55, 1, ss(-.15, .9, pp[1])) : 1), bx, 0, tg, o.sd || .5, k / S, i, 0, fx, o.ph || 0, o.w == null ? 1 : o.w);
      }
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < S; k++) { const a = base + i * (S + 1) + k, b = a + S + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  };
  // the bole's chain runs on into its strongest limb: melt the step in girth at the fork into a taper before it and a swell behind it
  let fork = -1; { const c = sk.chains[0]; let f = -1, d = .80; for (let q = 2; q < c.length - 1 && !T.culm; q++) { const k = sk.r[c[q + 1]] / sk.r[c[q]]; if (k < d && P[c[q]][1] < 4.5) { d = k; f = q; } }
    if (f > 0) { fork = c[f]; const R = sk.r[fork], a = .84, w = q => len(sub(P[c[q]], P[fork])); for (let q = 0; q <= f; q++) sk.r[c[q]] *= mix(a, 1, ss(0, 1.35, w(q))); let s = 0; for (let q = f + 1; q < c.length; q++) { s += len(sub(P[c[q]], P[c[q - 1]])); const r = sk.r[c[q]]; sk.r[c[q]] = r + max(0, R * a - r) * Math.exp(-s * s / .62); } }
    if (!T.culm) for (let k = 0; k < 4; k++) for (let q = 2; q < c.length - 1; q++) sk.r[c[q]] = .5 * sk.r[c[q]] + .25 * (sk.r[c[q - 1]] + sk.r[c[q + 1]]); }
  const yEnd = fork < 0 ? 4.4 : P[fork][1], knots = []; for (let k = 0; k < (T.lobes || 0) + 2; k++) knots.push([rnd() * TAU, mix(.7, max(.8, min(3.4, yEnd - 1)), rnd()), mix(.08, .17, rnd())]);
  const f0 = rnd() * TAU, trunkFn = (a, y) => { if (y < -.5) y = -.5; const h = max(0, y); let f = 1 + (T.flare || 0) * Math.exp(-h / .42) * (.42 + .58 * Math.pow(.5 + .5 * cos(a * T.lobes + f0 + .4 * sin(a * 2)), 1.4)); f *= 1 + .055 * sin(a * 3 + y * .9 + f0) + .035 * sin(a * 5 - y * 1.7 + 2 * f0) + .02 * sin(a * 9 + y * 2.3);
    for (const k of knots) { let d = abs(((a - k[0] + 9.42) % TAU) - Math.PI); const e = (y - k[1]) / .16, q = d / .42; f += k[2] * Math.exp(-(q * q + e * e)) * (1 - .8 * Math.exp(-(q * q + e * e) * 9)); } return f; };
  // resample the bole finely near the ground
  const trunkPts = (step) => { const c = sk.chains[0], p = [], r = []; let last = -9; for (let q = 0; q < c.length; q++) { const a = c[q]; if (q + 1 === c.length) { p.push(P[a]); r.push(sk.r[a]); break; } const b = c[q + 1], y = P[a][1]; const m = y < 1.2 && step < .3 ? 2 : 1; for (let k = 0; k < m; k++) { const t = k / m, z = lerp3(P[a], P[b], t); if (len(sub(z, p.length ? p[p.length - 1] : [0, -99, 0])) < step * .8 && y > .4) continue; p.push(z); r.push(mix(sk.r[a], sk.r[b], t)); } } return [p, r]; };
  const wood = (lod) => {
    const I = [];
    if (T.culm) {   // bamboo: two rings a node with a small swell (the scar is painted), plain rings on the lower levels
      const c = sk.chains[0], p = [P[c[0]]], r = [sk.r[c[0]]], S = lod === 0 ? 7 : lod === 1 ? 5 : 3;
      for (let q = 1; q < c.length; q++) { const a = c[q]; if (lod === 0) { const d = nrm(sub(P[a], P[c[q - 1]])); p.push(sub(P[a], mul(d, .035)), add(P[a], mul(d, .012))); r.push(sk.r[a] * .985, sk.r[a] * 1.10); } else if (q % (lod === 1 ? 4 : 7) === 0 || q === c.length - 1) { p.push(P[a]); r.push(sk.r[a]); } }
      tube(p, r, I, { seg: S, sd: lod ? .1 : .95 }); if (lod === 0) for (let q = 1; q < sk.chains.length; q++) { const k = sk.chains[q]; tube([P[k[0]], P[k[1]]], [.009, .004], I, { seg: 3, flex: i => i * .5, ph: rnd() }); } return I;
    }
    const seg0 = [16, 8, 5][lod], big = T.nr > 7; { const [p, r] = trunkPts([.2, .7, 1.4][lod]); { const n = p.length - 1, d = nrm(sub(p[n], p[n - 1])), R = r[n]; if (R > .06) { p.push(add(p[n], mul(d, R * .55)), add(p[n], mul(d, R * .95))); r.push(R * .55, R * .12); } } tube(p, r, I, { seg: seg0 + (big && !lod ? 4 : 0), fn: lod < 2 ? trunkFn : (a, y) => 1 + (T.flare || 0) * .5 * Math.exp(-max(0, y) / .42), gnd: 1, flex: i => 0, L0: 0 }); }
    if (lod < 2) for (let k = 0; k < (T.nr || 0); k++) {   // surface roots run out of the flare and dive
      const a = (k + (rnd() - .5) * .6) / T.nr * TAU, r0 = T.r0, L = r0 * mix(2.6, 4.4, rnd()), w = (rnd() - .5) * .9, p = [], r = []; const n = lod ? 3 : 6; for (let q = 0; q <= n; q++) { const t = q / n, b = a + w * t * t; p.push([cos(b) * mix(r0 * .55, L, t), mix(.42 * r0 / .4, -.16, Math.pow(t, .55)) - .22 * t * t, sin(b) * mix(r0 * .55, L, t)]); r.push(r0 * mix(.42, .07, Math.pow(t, .7))); } tube(p, r, I, { seg: lod ? 4 : 7, gnd: 1, L0: k * 3.3 }); }
    if (!lod) for (let k = 0; k < (T.stub || 0); k++) {     // snags: broken dead twigs on the bole
      const c = sk.chains[0], q = c[min(c.length - 2, Math.floor(mix(5, c.length * (T.nr === 5 || big ? .45 : .6), rnd())))], o = P[q], a = rnd() * TAU, L = sk.r[q] + mix(.07, .30, rnd() * rnd()), d = [cos(a), mix(.05, .7, rnd()), sin(a)]; if (o[1] < 1.9) continue; tube([add(o, mul(d, sk.r[q] * .7)), add(o, mul(d, L * .7)), add(add(o, mul(d, L)), [0, -.03, 0])], [.028, .019, .009], I, { seg: 4, L0: k }); }
    const rMin = [0, .034, .07][lod]; for (let q = 1; q < sk.chains.length; q++) {
      const c = sk.chains[q], p = [], r = [], tp = []; for (let k = 0; k < c.length; k++) { const i = c[k]; if (k > 1 && sk.r[i] < rMin) break; if (k && k < c.length - 1 && ((lod && k % 3) || (!lod && sk.r[i] < .03 && k % 2 === 0))) continue; p.push(P[i]); tp.push(sk.tip[i]); r.push(k ? sk.r[i] : min(sk.r[i], sk.r[c[1]] * 1.35)); }
      if (p.length < 2 || r[1] < rMin * 1.05) continue; if (lod === 2 && p.length < 3) continue; const R = r[1];
      if (R > .035) {   // branch collar: the limb starts inside its parent and swells towards it
        const par = sk.r[c[0]], on = sk.g[c[0]] === 1, end = c[0] === fork, T0 = max(R, end ? min(par * .95, R * 2.3) : min(par * .9, R * 1.7)); let s0 = 0; const k0 = end ? .75 : .30 + R; r[0] = T0;
        const p2 = [p[0]], r2 = [T0], t2 = [tp[0]]; for (let k = 1; k < p.length; k++) { const l = len(sub(p[k], p[k - 1])), m = k === 1 && lod < 2 ? 3 : 1; for (let j = 1; j <= m; j++) { const u = j / m, w = s0 + l * u, b = mix(k === 1 ? R : r[k - 1], r[k], u); p2.push(lerp3(p[k - 1], p[k], u)); t2.push(mix(tp[k - 1], tp[k], u)); r2.push(b + (T0 - R) * Math.exp(-w * w / (k0 * k0))); } s0 += l; }
        if (end) { const q = sk.par[c[0]]; if (q >= 0) { p2.unshift(lerp3(P[c[0]], P[q], .8)); r2.unshift(T0 * .72); t2.unshift(9); } } p.length = r.length = tp.length = 0; p.push(...p2); r.push(...r2); tp.push(...t2); }
      tube(p, r, I, { seg: lod ? (R > .1 ? 5 : 3) : R > .12 ? 9 : R > .06 ? 7 : R > .025 ? 5 : 3, flex: i => .45 * ss(2.6, 0, tp[i]), ph: (q * .618) % 1, L0: q * 1.7 % 13 });
    }
    return I;
  };
  // cards: shuffled, so that any prefix is a thinner version of the same crown (rank = position in the list)
  const cc = [0, 0, 0]; for (const c of C.L) { cc[0] += c.m[0]; cc[1] += c.m[1]; cc[2] += c.m[2]; } for (let k = 0; k < 3; k++) cc[k] /= C.L.length || 1; let rx = .1, ry = .1; for (const c of C.L) { rx = max(rx, hyp(c.m[0] - cc[0], c.m[2] - cc[2])); ry = max(ry, abs(c.m[1] - cc[1])); }
  const sh = rngOf(seed + 5), L = C.L; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(sh() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
  const w0 = wood(0), cardI = [], nC = L.length;
  L.forEach((c, i) => {
    const pv = lerp3(c.p, c.tip, c.piv), ao = aoAt(c.m), rank = i / nC, u0 = (c.vr & 1) * .5, v0 = (c.vr >> 1) * .5, e = .003, id = [], g0 = nrm(vol.grad(c.m));
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const q = add(add(c.p, mul(c.t, (u - .5) * c.w)), mul(c.b, v * c.h)), s = [(q[0] - cc[0]) / rx, (q[1] - cc[1]) / ry * .8, (q[2] - cc[2]) / rx], n = nrm(add(add(mul(s, .85), mul(g0, .5)), [0, c.up + .12, 0]));
      id.push(M.v(q, pv, n, mix(ao, aoAt(q), .5), c.t, rank, c.b, c.seed, u0 + mix(e, .5 - e, u), v0 + mix(e, .5 - e, v), 1, c.flex * (T.flexV ? (c.hang ? v * min(1, c.h / 2.6) : .3) : mix(.55, 1, v)), c.ph, v));
    }
    cardI.push(id[0], id[1], id[2], id[0], id[2], id[3]);
  });
  const w1 = wood(1), w2 = wood(2), idx = []; for (const w of [w0, w1, w2]) { const off = idx.length; for (const x of w) idx.push(x); for (const x of cardI) idx.push(x); blocks.push({ off, wood: w.length }); }
  let top = 0, rad = 0; for (let i = 0; i < M.n; i++) { const k = i * 12; top = max(top, M.f[k + 1]); rad = max(rad, hyp(M.f[k], M.f[k + 2])); }
  return { kind, name: KN[kind], vb: M.u8.slice(0, M.n * VB), idx: M.n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), verts: M.n, blocks, cards: nC, cardIdx: cardI.length, H, top, rad };
}

// ------------------------------------------------------------------------------------------------ sprays: modelled leaves in a unit square, v up from the twig
// float stream x y z nx ny nz across along tone class(0 leaf 1 wood 2 petal)
function Spray(rnd) { this.o = []; this.rnd = rnd; this.tg = 0; this.zg = 0; }     // tg, zg: tone and depth of the shoot being drawn: shoots of a spray lie in front of and behind each other
Spray.prototype.tri = function (a, b, c, n, k, tone, cls) { for (let i = 0; i < 3; i++) { const p = [a, b, c][i], m = n[i], q = k[i]; this.o.push(p[0], p[1], p[2] + this.zg, m[0], m[1], m[2], q[0], q[1], cls === 1 || cls === 4 ? tone : cl(tone + this.tg, .02, 1), cls); } };
// blade: base, in-plane angle (0 = +v), length, half width, profile, pitch (towards the viewer), roll, fold, curl
Spray.prototype.leaf = function (p, ang, L, W, prof, o) {
  o = o || {}; const pt = o.pitch || 0, a = [sin(ang) * cos(pt), cos(ang) * cos(pt), sin(pt)], s0 = [cos(ang), -sin(ang), 0], f0 = crs(s0, a), cr = cos(o.roll || 0), sr = sin(o.roll || 0), s = add(mul(s0, cr), mul(f0, sr)), f = crs(s, a), fd = o.fold == null ? .35 : o.fold, cf = cos(fd), sf = sin(fd), n = o.n || 4, cu = o.curl == null ? .12 : o.curl, tone = o.tone == null ? .5 : o.tone, cls = o.cls || 0;
  const nl = nrm(add(mul(f, cf), mul(s, sf))), nr = nrm(sub(mul(f, cf), mul(s, sf))), C = [], A = [], B = [], bn = o.bend || 0;
  for (let i = 0; i <= n; i++) { const t = i / n, w = W * prof(t), c = add(add(p, mul(a, L * t)), add(mul(f, -cu * L * t * t), mul(s0, bn * L * t * t))); C.push(c); A.push(add(c, add(mul(s, -w * cf), mul(f, w * sf)))); B.push(add(c, add(mul(s, w * cf), mul(f, w * sf)))); }
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; this.tri(A[i], C[i], C[i + 1], [nl, nl, nl], [[-1, t0], [0, t0], [0, t1]], tone, cls); if (i < n - 1 || prof(1) > .02) this.tri(A[i], C[i + 1], A[i + 1], [nl, nl, nl], [[-1, t0], [0, t1], [-1, t1]], tone, cls); this.tri(C[i], B[i], C[i + 1], [nr, nr, nr], [[0, t0], [1, t0], [0, t1]], tone, cls); if (i < n - 1 || prof(1) > .02) this.tri(B[i], B[i + 1], C[i + 1], [nr, nr, nr], [[1, t0], [1, t1], [0, t1]], tone, cls); }
};
Spray.prototype.twig = function (pts, r0, r1) { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], d = nrm(sub(b, a)), s = nrm([d[1], -d[0], 0]), ra = mix(r0, r1, i / (pts.length - 1)), rb = mix(r0, r1, (i + 1) / (pts.length - 1)), nl = nrm(add(mul(s, -.8), [0, 0, .6])), nr = nrm(add(mul(s, .8), [0, 0, .6])), A = sub(a, mul(s, ra)), B = add(a, mul(s, ra)), D = sub(b, mul(s, rb)), E = add(b, mul(s, rb)), k = [[0, 0], [0, 0], [0, 0]]; this.tri(A, B, D, [nl, nr, nl], k, .5, 1); this.tri(B, E, D, [nr, nr, nl], k, .5, 1); } };
const oval = t => Math.pow(sin(Math.PI * cl(Math.pow(t, .82), 0, 1)), .72), lance = t => Math.pow(sin(Math.PI * cl(Math.pow(t, .62), 0, 1)), .8) * (1 - .25 * t), lobe = t => sin(Math.PI * cl(Math.pow(t, .75) * .97 + .03, 0, 1)) * .95 + (t < .3 ? .12 * (1 - t / .3) : 0);
// a crooked shoot from (x,y) with side shoots; calls fn(point, angle, order, t) where leaves may sit
function shoots(S, rnd, o, fn) {
  const go = (p, a, L, r, ord) => { const st = o.step || .06, n = max(2, Math.round(L / st)), pts = [p], tg = (rnd() - .5) * (o.tv || .5), zg = ord ? (rnd() - .5) * .20 : 0; let q = p, b = a, sd = rnd() < .5 ? 1 : -1; for (let i = 1; i <= n; i++) { b += (rnd() - .5) * o.wob - b * o.straight * (ord ? .12 : 1); q = [q[0] + sin(b) * L / n, q[1] + cos(b) * L / n, q[2] + (rnd() - .5) * .025]; pts.push(q); const t = i / n; S.tg = tg; S.zg = zg; fn(q, b, ord, t); if (ord < o.ord && t < .95 && i % o.every === 0) { sd = -sd; go(q, b + sd * mix(o.a0 || .6, o.a1 || 1.0, rnd()), L * mix(.66, .30, t) * mix(.8, 1.15, rnd()) * (ord ? .8 : 1), r * .55, ord + 1); } } S.zg = zg; S.twig(pts, r, r * .4); S.tg = S.zg = 0; };
  go([.5 + (o.x || 0), 0, 0], o.a || 0, o.L, o.r, 0);
}
function spray(layer, variant) {
  const rnd = rngOf(977 * (layer + 1) + 131 * variant + 7), S = new Spray(rnd), R = (a, b) => mix(a, b, rnd()), nm = LN[layer], sg = variant & 1 ? 1 : -1;
  const jit = () => ({ pitch: R(-.6, .75), roll: R(-.7, .7), fold: R(.15, .5), curl: R(0, .3) });
  if (nm === 'camphor') { shoots(S, rnd, { L: .80, r: .007, wob: .35, straight: .3, ord: 2, every: 2, step: .055, a: .1 * sg }, (p, a, ord, t) => { if (!ord && t < .3) return; const m = t > .8 ? 3 : 2; for (let k = 0; k < m; k++) { const L = R(.070, .108); S.leaf([p[0], p[1], p[2] + R(-.06, .09)], a + (k === 2 ? R(-.35, .35) : (k ? 1 : -1) * R(.45, 1.3)), L, L * R(.21, .27), oval, Object.assign(jit(), { n: 3, tone: R(.25, .8) + (t > .9 && ord ? .14 : 0) })); } }); }
  else if (nm === 'giant') { shoots(S, rnd, { L: .84, r: .0055, wob: .3, straight: .3, ord: 2, every: 3, step: .030, a: .1 * sg }, (p, a, ord, t) => { if (!ord && t < .22) return; const m = t > .85 ? 3 : 2; for (let k = 0; k < m; k++) { const L = R(.038, .058); S.leaf([p[0], p[1], p[2] + R(-.05, .07)], a + (k === 2 ? R(-.35, .35) : (k ? 1 : -1) * R(.45, 1.3)), L, L * R(.22, .28), oval, Object.assign(jit(), { n: 2, tone: R(.2, .85) })); } }); }
  else if (nm === 'ginkgo') { shoots(S, rnd, { L: .82, r: .008, wob: .3, straight: .3, ord: 1, every: 2, a: .08 * sg }, (p, a, ord, t) => { for (let k = 0; k < 4; k++) { const b = a + R(-1.5, 1.5), pe = R(.03, .07), z = R(-.06, .1), c = [p[0] + sin(b) * pe, p[1] + cos(b) * pe, z]; S.twig([p, c], .0025, .002);
      const L = R(.058, .088), sp = R(.75, 1.0), n = 8, tone = R(.35, .9), pt = R(-.5, .6), rl = R(-.5, .5), nt = R(.10, .28), pr = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, g = b + u * sp, l = L * (1 - nt * Math.exp(-u * u * 40) - .10 * u * u + .035 * sin(u * 17 + k)); pr.push([[c[0] + sin(g) * l * cos(rl * .6), c[1] + cos(g) * l * cos(pt * .7), z + sin(pt) * l * cos(g - b) + sin(rl) * l * u * .6], u, nrm([-pt * sin(b) * .8 + u * .3 - rl * cos(b) * .7, -pt * cos(b) * .8 + rl * sin(b) * .7, 1])]); }
      for (let i = 0; i < n; i++) S.tri(c, pr[i][0], pr[i + 1][0], [pr[i][2], pr[i][2], pr[i + 1][2]], [[pr[i][1], 0], [pr[i][1], 1], [pr[i + 1][1], 1]], tone, 3); } }); }
  else if (nm === 'maple' || nm === 'sweetgum') { const five = nm === 'maple'; shoots(S, rnd, { L: .80, r: .0065, wob: .35, straight: .3, ord: 2, every: 2, step: .065, a: .1 * sg }, (p, a, ord, t) => { if (!ord && t < .25) return; const m = t > .95 ? 2 : ord > 1 ? 1 : 2; for (let k = 0; k < m; k++) { const b = a + R(-1.7, 1.7), pe = R(.02, .055), z = R(-.07, .1), c = [p[0] + sin(b) * pe, p[1] + cos(b) * pe, z]; S.twig([p, c], .0022, .0018); const L = five ? R(.058, .086) : R(.062, .092), tone = R(.25, .9), o = jit(), lb = five ? [[0, 1], [.72, .86], [-.72, .86], [1.42, .55], [-1.42, .55]] : [[0, 1], [.85, .82], [-.85, .82]]; for (const g of lb) S.leaf(c, b + g[0], L * g[1], L * (five ? .155 : .23), lobe, { pitch: o.pitch * cos(g[0]) - o.roll * sin(g[0]) * .8, roll: o.roll * cos(g[0]), fold: .12, curl: .12, n: 3, tone }); } }); }
  else if (nm === 'blossom') { shoots(S, rnd, { L: .82, r: .009, wob: .55, straight: .2, ord: 1, every: 3, a: .1 * sg }, (p, a, ord, t) => { const m = rnd() < .8 ? (rnd() < .5 ? 2 : 1) : 0; for (let k = 0; k < m; k++) { const b = a + R(-1.6, 1.6), c = [p[0] + sin(b) * R(.01, .035), p[1] + cos(b) * R(.01, .035), R(-.03, .08)], L = R(.034, .046), tl = R(-.5, .5), tone = R(.45, .95), g0 = rnd() * 6; if (rnd() < .16) { S.leaf(c, b, .03, .012, oval, { tone: .15, cls: 2, n: 2 }); continue; } for (let q = 0; q < 5; q++) { const g = g0 + q * TAU / 5; S.leaf(c, g, L, L * .50, t => sin(Math.PI * cl(.12 + .80 * t, 0, 1)), { pitch: .3 + tl * cos(g), fold: .1, curl: .1, n: 3, tone, cls: 2 }); } }
      if (rnd() < .22) S.leaf(p, a + R(-.8, .8), R(.05, .09), .010, lance, Object.assign(jit(), { tone: .02, cls: 4, n: 3 })); }); }
  else if (nm === 'willow') { for (let k = 0; k < 7; k++) { let p = [.08 + .84 * (k + R(.2, .8)) / 7, 0, R(-.05, .05)]; const L = R(.72, 1) * (k % 3 === 1 ? .8 : 1), n = 26, pts = [p]; let x = p[0]; for (let i = 1; i <= n; i++) { x += R(-.004, .004) + .002 * sin(i * .6 + k); p = [x, L * i / n, p[2]]; pts.push(p); for (const s of [-1, 1]) if (rnd() < .86) { const l = R(.042, .066) * (i > n - 4 ? .75 : 1); S.leaf(p, s * R(.25, .7), l * .62, .0135, lance, { pitch: R(-.4, .5), roll: R(-.8, .8), n: 3, tone: R(.3, .9), bend: -s * .2 }); } } S.twig(pts, .0032, .0018); } }
  else if (nm === 'bamboo') { shoots(S, rnd, { L: .84, r: .004, wob: .22, straight: .2, ord: 1, every: 2, a: .1 * sg, a0: .45, a1: .8 }, (p, a, ord, t) => { if (t < .16) return; const m = t > .9 ? 4 : 2, b = a + (rnd() < .5 ? -1 : 1) * .3; for (let k = 0; k < m; k++) { const L = R(.115, .18), g = b + (k - (m - 1) / 2) * R(.42, .62) + R(-.2, .2); S.leaf([p[0], p[1], p[2] + R(-.06, .1)], g, L, L * .062, lance, { pitch: R(-.45, .55), roll: R(-.7, .7), fold: .3, curl: .25, n: 5, tone: R(.25, .9), bend: g > 0 ? .10 : -.10 }); } }); }
  else if (nm === 'pine') { const tuft = (p, a, s, z) => { const n = 44; for (let i = 0; i < n; i++) { const g = a + (i / (n - 1) - .5) * 3.5 + R(-.1, .1), pt = R(-.9, 1.1), l = s * R(.75, 1.08), c = [p[0] - sin(a) * R(0, .075), p[1] - cos(a) * R(0, .075), z]; S.leaf(c, g, l * mix(1, .75, abs(pt)), .0034, t => 1 - .75 * t * t, { pitch: pt, fold: .1, curl: 0, n: 1, tone: R(.25, .95) * (.8 + .2 * cos(pt)), bend: R(-.1, .1) }); } }; const E = []; shoots(S, rnd, { L: .78, r: .010, wob: .3, straight: .3, ord: 1, every: 2, a0: .7, a1: 1.15, a: .1 * sg }, (p, a, ord, t) => { if (t > .97 || (ord && t > .62) || (!ord && t > .5 && rnd() < .4)) E.push([p, a, ord, t]); }); for (const e of E) { S.tg = R(-.22, .22); S.zg = R(-.08, .1); tuft(e[0], e[1], R(.12, .165), 0); } S.tg = S.zg = 0; }
  else if (nm === 'fir') { const needles = (p, a, z, k) => { for (const s of [-1, 1]) for (let q = 0; q < 2; q++) S.leaf([p[0], p[1], z], a + s * R(.45, .95), R(.030, .044) * k, .0038, t => 1 - .8 * t, { pitch: R(-.4, .8), fold: .2, curl: -.1, n: 1, tone: R(.25, .9) }); }; const arm = (p, a, L, z, ord) => { const n = Math.round(L / .017), pts = [p]; let q = p, b = a; for (let i = 1; i <= n; i++) { b += ord ? (a > 0 ? -1 : 1) * .012 + R(-.03, .03) : R(-.03, .03) - b * .05; q = [q[0] + sin(b) * L / n, q[1] + cos(b) * L / n, z]; pts.push(q); needles(q, b, z + R(0, .03), 1 - .3 * i / n); if (!ord && i > 3 && i % 3 === 0 && i < n - 3) { const u = i / n, s = i % 2 ? 1 : -1; S.tg = R(-.2, .2); arm(q, b + s * R(.75, .98), mix(.46, .10, u) * R(.8, 1.1), z + R(-.09, .09), 1); S.tg = 0; } } S.twig(pts, ord ? .0045 : .008, .002); }; arm([.5, 0, 0], .05 * sg, .95, 0, 0); }
  return new Float32Array(S.o);
}
XX.treeGen = { KN, K, LN, LAYER, VB, build, spray, SPEC };
