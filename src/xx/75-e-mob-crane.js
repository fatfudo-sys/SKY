// 75-e-mob-crane.js — large birds on XX.mobKit (docs/modules/mobkit.md): KIT.bigBird(P) builds a complete kit definition (body, wings, legs, animation)
// from a table of measures; first use 霧隱鶴, model 'crane': a red-crowned crane 1.6 m tall, 2.8 m across the wings.
// Wings: three arm bones and one bone per pair of flight feathers. Everything is laid out in the plane of the wing, by the sweep angle of each bone
// (0 = outward, PI/2 = backward) and the elevation of each arm segment. Folded = the plane hangs down the flank and arm and feathers close like a fan.
// e.lift (metres above the ground, set by the gameplay module): > .3 = flying. The pose raises the body itself (less e.air, which the renderer adds).
const XX = window.XX, KIT = XX.mobKit; if (!KIT || !KIT.anim) return;
const { sst, clamp, norm3, cross3, spl, eul } = KIT.math, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sqrt = Math.sqrt, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, as = Object.assign;
const lerp = (a, b, t) => a + (b - a) * t, fr = x => x - Math.floor(x), gs = (x, w) => Math.exp(-x * x / (w * w)), hash = i => fr(sin(i * 91.7 + 3.1) * 437.5);
const SD = ['L', 'R'], E9 = new Float64Array(9), W9 = new Float64Array(9);

// ===============================================================================================================
// BODY
// ===============================================================================================================
// the feather fans of one wing, from the measures: [{arm bone, place along it, sweep when spread / folded, …}]
function fans(W) {
  const F = [], add = (k, arm, u, sp, fo, n) => F.push({ k, arm, u, sp, fo, n, i: F.length });
  for (let i = 0; i < 2; i++) add('t', i ? 1 : 0, i ? .02 : .55, W.ter.sp[i], W.ter.fo[i]);
  for (let i = 0; i < W.sec.g; i++) { const u = (i + .5) / W.sec.g; add('s', 1, .08 + .90 * u, lerp(W.sec.sp[0], W.sec.sp[1], u), lerp(W.sec.fo[0], W.sec.fo[1], u)); }
  for (let i = 0; i < W.pri.g; i++) { const u = i / (W.pri.g - 1); add('p', 2, .10 + .88 * u, lerp(W.pri.sp[0], W.pri.sp[1], Math.pow(u, .85)), lerp(W.pri.fo[0], W.pri.fo[1], u)); }
  return F;
}
function bigBody(b, P) {
  const W = P.wing, N = P.neck, T = P.tail, G = P.leg; P.fans = fans(W);
  b.bone('body', null, P.at, { flow: [0, -.12, -1] }); b.bone('tail', 'body', T.at, { flow: [0, -.1, -1] });
  const nm = N.pts.length - 1; for (let i = 0; i < N.n; i++) { const p = spl(N.pts, i / N.n * nm), q = spl(N.pts, (i + 1) / N.n * nm); b.bone('n' + i, i ? 'n' + (i - 1) : 'body', p, { flow: [p[0] - q[0], p[1] - q[1], p[2] - q[2]] }); }
  b.bone('head', 'n' + (N.n - 1), P.head.at, { flow: [0, -.1, -1] }); b.bone('beak', 'head', P.head.jaw, { flow: [0, 0, -1] });
  b.mirror(() => {
    b.bone('fem', 'body', G.hip, { flow: [0, -.8, -.5] }); b.bone('tib', 'fem', G.knee, { flow: [0, -1, -.3] }); b.bone('mt', 'tib', G.hock, { flow: [0, -1, 0] }); b.bone('foot', 'mt', G.foot, { flow: [0, 0, 1] });
    // arm and fans, spread flat
    let p = W.at; P.J = [p]; for (let j = 0; j < 3; j++) { b.bone('w' + j, j ? 'w' + (j - 1) : 'body', p, { flow: [.2, 0, -1] }); p = [p[0] + cos(W.sw[j]) * W.l[j], p[1], p[2] - sin(W.sw[j]) * W.l[j]]; P.J.push(p); }
    P.fans.forEach(f => { const a = P.J[f.arm], q = P.J[f.arm + 1]; f.at = [lerp(a[0], q[0], f.u), a[1], lerp(a[2], q[2], f.u) - .012 * W.q]; b.bone('f' + f.i, 'w' + f.arm, f.at, { flow: [cos(f.sp), 0, -sin(f.sp)] }); });
  });
  if (P.folded) b.mirror(() => b.bone('cl', 'body', P.wing.at, { flow: [0, -.2, -1] }));      // the closed wing: its own set of feathers on the flank, see setWing
  P.trunk(b);
  b.tube('n', N.pts, N.r, { seg: N.n * 3, k: .022, tag: 'neck', res: N.res || .013, uv: [1, 1] });
  P.skull(b);
  b.mirror(() => {
    // thigh and shank in feathers, bare tarsus, toes
    b.with({ res: G.res * 1.5, k: .035 }, () => { b.cap(['fem', 'tib'], [G.hip[0], G.hip[1] - .02, G.hip[2]], G.knee, G.r[0], G.r[1], { tag: 'thigh', bulge: G.r[0] * .12, flat: [[1, 0, 0], .8] }); const m = [0, 1, 2].map(k => lerp(G.knee[k], G.hock[k], G.sock)); b.cap('tib', G.knee, m, G.r[1], G.r[2], { tag: 'thigh', k: .02 }); });
    b.with({ res: G.res, k: .008, tag: 'leg' }, () => { b.cap('tib', G.knee, G.hock, G.r[2] * .95, G.r[3]); b.ell(['tib', 'mt'], G.hock, [G.r[3] * 1.35, G.r[3] * 1.9, G.r[3] * 1.6], { k: .010 }); b.cap('mt', G.hock, G.foot, G.r[3] * 1.05, G.r[3] * .92); b.ell('foot', [G.foot[0], G.foot[1], G.foot[2] + .002], [G.r[3] * 1.4, G.r[3] * 1.3, G.r[3] * 1.6], { k: .008 }); });
    const f = G.foot, t = G.toe, TO = { mode: 'pebble', col: G.col, col2: G.col2 || G.col, rough: .5, lod: 2 };
    for (const [a, l] of [[-.42, .92], [.04, 1.08], [.48, .95], [PI - .25, .36]]) { const s = sin(a), c = cos(a), r = G.r[3] * .72, up = l < .5 ? .030 * t / .12 : 0; b.rod('foot', [[f[0], f[1] - .003 + up, f[2]], [f[0] + s * t * l * .34, f[1] * .72 + up * .6, f[2] + c * t * l * .34], [f[0] + s * t * l * .7, f[1] * .32 + up * .1, f[2] + c * t * l * .7], [f[0] + s * t * l, f[1] * .20, f[2] + c * t * l]], [r * 1.15, r, r * .85, r * .55], as({ seg: 8, sides: 6 }, TO)); b.spike('foot', [f[0] + s * t * l * .97, f[1] * .24, f[2] + c * t * l * .97], [f[0] + s * t * l * (1 + G.claw), .001, f[2] + c * t * l * (1 + G.claw)], r * .55, { col: [.06, .055, .055], col2: [.16, .15, .15], bend: [0, r * G.claw * 2, 0], seg: 4, sides: 5, lod: 0 }); }
    wing(b, P); if (P.folded) P.folded(b);
  });
  // tail
  for (let i = 0; i < T.n; i++) { const a = (i / (T.n - 1) - .5) * T.fan, y = T.at[1] + .010 - abs(a) * .03, l = T.l * (1 - .18 * abs(a) / T.fan * 2), z = T.at[2] - .02; b.strip('tail', [[sin(a) * .03, y, z], [sin(a) * (.03 + l * .5), y - .012, z - cos(a) * l * .5], [sin(a) * (.03 + l * .86), y - .035, z - cos(a) * l * .86], [sin(a) * (.03 + l), y - .045, z - cos(a) * l]], [T.w * .6, T.w, T.w * .9, T.w * .15], [cos(a), 0, sin(a)], { mode: 'feather', fc: 'tail', cup: -.2, seg: 5, rough: .55, trans: .4, lod: 2 }); }
  P.extra && P.extra(b);
  // finer barbs, hardly any shaft line: the feather mode is drawn for a jay, on large white vanes its bars would read as dashes
  for (const h of b.hard) if (h.o.mode === 'feather') for (let i = 0; i < h.U.length; i += 2) { h.U[i] = .08 + .25 * abs(h.U[i]); h.U[i + 1] *= 2.6; }
}
function wing(b, P) {
  const W = P.wing, J = P.J, q = W.q, y0 = W.at[1];
  b.with({ res: .012 * q, k: .016 * q, tag: 'arm' }, () => {
    const fl = { flat: [[0, 1, 0], .72] }; b.cap(['w0', 'w1'], J[0], J[1], .040 * q, .026 * q, fl); b.cap(['w1', 'w2'], J[1], J[2], .027 * q, .019 * q, fl); b.cap('w2', J[2], J[3], .018 * q, .008 * q, fl);
  });
  // one feather: bone, root (x, y, z), sweep angle, length, half width
  const F = (bn, a, ph, l, w, fc, o) => { const x = cos(ph), z = -sin(ph), dr = (o && o.dy != null ? o.dy : -.05) * l, ta = o && o.nar || .86, sg = o && o.sg || 5; b.strip(bn, [a, [a[0] + x * l * .33, a[1] + dr * .02 + .010 * l, a[2] + z * l * .33], [a[0] + x * l * .66, a[1] + dr * .28, a[2] + z * l * .66], [a[0] + x * l * .90, a[1] + dr * .72, a[2] + z * l * .90], [a[0] + x * l, a[1] + dr, a[2] + z * l]], [w * .45, w * .95, w, w * ta, w * .12], [z, 0, -x], as({ mode: 'feather', fc, cup: -.20, seg: sg, rough: .5, trans: .45, col: [.8, .8, .8], col2: [.9, .92, .95] }, o)); };
  const seg = f => [P.J[f.arm], P.J[f.arm + 1]], at = (f, du, back, dy) => { const [a, c] = seg(f), u = f.u + du, s = W.sw[f.arm]; return [lerp(a[0], c[0], u) - sin(s) * back * q, y0 + dy * q, lerp(a[2], c[2], u) - cos(s) * back * q]; };
  const FS = P.fans, nx = (f, d) => { const g = FS[f.i + d]; return g && g.k === f.k ? g.sp : f.sp + d * (f.k === 'p' ? -.22 : -.06); };
  for (const f of FS) {
    const bn = 'f' + f.i;
    if (f.k === 'p') { const n = W.pri.g * 2; for (let e = 0; e < 2; e++) { const i = (FS.filter(g => g.k === 'p').indexOf(f)) * 2 + e, u = i / (n - 1), ph = lerp(f.sp, nx(f, 1), e * .5 - .12), l = W.pri.l * (.66 + .44 * sin(min(1, u * 1.05 + .10) * PI * .62)) * (u > .93 ? .93 : 1); F(bn, at(f, (e - .5) * .20, .012, -.010 - .0014 * i), ph, l, W.pri.w * (1 - .22 * u), 'pri', { lod: 2, nar: lerp(.90, .52, u), sg: 6, dy: -.03 }); if (e === 0 && W.mist) mist(b, P, f, at(f, 0, .012, -.012), ph, l); } }
    if (f.k === 's') { const n = 3; for (let e = 0; e < n; e++) { const d = (e - 1) / n; F(bn, at(f, d * .90 / W.sec.g, .012, .0012 * e - .004), lerp(f.sp, nx(f, d < 0 ? -1 : 1), abs(d)), W.sec.l * (1 + .03 * (e % 2)), W.sec.w, 'sec', { lod: e === 1 ? 2 : 2, dy: -.07 }); } }
    if (f.k === 't') for (let e = 0; e < W.ter.n; e++) { const d = e / (W.ter.n - 1) - .5, l = W.ter.l * (1 - .16 * abs(d) + .08 * hash(e + f.i * 7)); F(bn, at(f, d * .55, .010, .008 + .002 * e), f.sp - d * .16, l, W.ter.w * (.9 + .2 * hash(e + 3)), 'ter', { lod: 2, dy: -.16, nar: .7, sg: 7 }); }
    // coverts in four rows: the farther forward, the shorter; they ride on the fan so that they always lie along its feathers. One pale row lines the wing below
    const k = f.k === 'p' ? .85 : f.k === 't' ? 1.25 : 1, wd = f.k === 't' ? .62 : f.k === 's' ? 1 / W.sec.g : 1 / W.pri.g, n = f.k === 'p' ? 2 : 3, cw = wd * W.l[f.arm] / n * .95, H = f.k === 't' ? .012 : 0;
    const row = (fc, back, dy, l, ww, lod, sh, sg, no) => { for (let e = 0; e < n; e++) { const d = (e + .5) / n - .5 + (sh || 0) / n, r = hash(e * 5 + f.i * 11 + dy * 900); F(bn, at(f, clamp(d, -.6, .6) * wd, back, dy + H + .0010 * e), f.sp + .04 * (e - (n - 1) / 2) + (r - .5) * .05, l * k * (.94 + .12 * r), max(cw * ww, ww * .010 * q), fc, { lod, dy: no || -.04, sg }); } };
    if (f.k !== 't') row('und', .006, -.016, W.cov * .95, 1.0, 1, 0, 3, .02);
    row('cov', .002, .014, W.cov, 1.05, 2, 0, 3); row('cov', -.008, .020, W.cov * .70, 1.0, 1, .5, 3); row('les', -.020, .025, W.cov * .46, .95, 1, 0, 2, -.02); row('les', -.034, .021, W.cov * .32, .90, 0, .5, 2, .10);
  }
}
// breath of mist that lets the longest feathers fade out
function mist(b, P, f, a, ph, l) { const x = cos(ph), z = -sin(ph), A = u => [a[0] + x * l * u, a[1] + .004, a[2] + z * l * u]; b.strip('f' + f.i, [A(.62), A(.90), A(1.24)], [P.wing.pri.w * .6, P.wing.pri.w * 1.5, P.wing.pri.w * .4], [z, 0, -x], { mode: 'leaf', fc: 'mist', ghost: true, ao: false, lod: 1, seg: 5, cup: -.2, trans: 0, rough: .9, em: .10, col: P.mistCol || [.80, .88, .92], col2: P.mistCol || [.80, .88, .92] }); }

// ===============================================================================================================
// ANIMATION
// ===============================================================================================================
function bigRig(r, P) {
  for (const S of SD) r.addLeg('fem' + S, 'tib' + S, 'mt' + S, 'foot' + S, { ph: S === 'L' ? 0 : .5 });
  const R = r.rest, B = r.B, N = P.neck.n, nb = []; for (let i = 0; i < N; i++) nb.push(B['n' + i]); r.nb = nb; r.ne = new Float32Array(N); r.nq = new Float32Array(N);
  for (let i = 0; i < N; i++) { const a = nb[i] * 3, c = (i < N - 1 ? nb[i + 1] : B.head) * 3; r.ne[i] = Math.atan2(R[c + 1] - R[a + 1], R[c + 2] - R[a + 2]); }
  const basis = (x, z) => { const u = [x, 0, z], v = [0, 1, 0], w = cross3(u, v); return Float32Array.from([...u, ...v, ...w]); }, W = P.wing;
  r.wg = SD.map((S, s) => { const k = s ? -1 : 1; return { k, cl: P.folded ? B['cl' + S] : -1, arm: [0, 1, 2].map(j => ({ b: B['w' + j + S], bs: basis(k * cos(W.sw[j]), -sin(W.sw[j])) })), fan: P.fans.map(f => ({ b: B['f' + f.i + S], f, bs: basis(k * cos(f.sp), -sin(f.sp)) })), p: new Float32Array(12), f: new Float32Array(27) }; });
}
// set one wing: w = 0 folded … 1 spread; el = elevation of the three arm segments when spread, tw = twist (trailing edge down > 0), fw = whole wing swept forward
function setWing(r, P, g, w, e0, e1, e2, tw, fw, flex) {
  const W = P.wing, R = r.R, Q = r.P, B0 = r.B.body, br = B0 * 9, rt = r.rest, k = g.k, wa = sst(0, 1, w), wt = sst(.10, .95, w), out = 1 - wa, yc = cos(W.toe * out), ys = sin(W.toe * out), f0 = W.tuck * out;      // folded: elbows out and wrists tucked into the breast, feathers converging over the tail
  const hd = P.folded ? .3 + .7 * sst(.12, .30, w) : 1;             // a shut wing keeps its arm inside the body
  let x = W.at[0] + W.out * out, y = W.at[1] - P.at[1] + W.up * out, z = W.at[2] - P.at[2];
  for (let j = 0; j < 3; j++) {
    const el = lerp(W.foldEl, j === 0 ? e0 : j === 1 ? e1 : e2, wa), t = tw * wa * (.5 + .35 * j), sw = lerp(W.fsw[j], W.sw[j], wt) + (j === 0 ? -fw : j === 1 ? fw * -.4 - flex * .55 : flex * .75) * wa, ce = cos(el), se = sin(el), ct = cos(t), st = sin(t);
    // plane of this segment: a outward, c backward, n normal
    const ax = ce, ay = se, cx = st * se, cy = -st * ce, cz = -ct, nx = -se * ct, ny = ce * ct, nz = -st, cs = cos(sw), ss = sin(sw), dx = ax * cs + cx * ss, dy = ay * cs + cy * ss, dz = cz * ss, f = g.f, o = j * 9; f[o] = ax; f[o + 1] = ay; f[o + 2] = 0; f[o + 3] = cx; f[o + 4] = cy; f[o + 5] = cz; f[o + 6] = nx; f[o + 7] = ny; f[o + 8] = nz;
    const rt2 = j === 2 ? .30 * out : 0, q3 = g.p;      // folded: the bare wrist draws back under its coverts
    r.scl(g.arm[j].b, j === 1 ? 1 - .30 * out : 1, 1 - (j === 2 ? .94 : j ? .78 : .45) * out, 1 - (j === 2 ? .94 : j ? .78 : .45) * out); const ex = dx * yc - dz * ys, ez = dz * yc + dx * ys; put(r, br, Q, B0, g.arm[j].b, g.arm[j].bs, lerp(x, q3[3], rt2) * k * hd, lerp(y, q3[4], rt2) - (1 - hd) * .05 * W.q, lerp(z, q3[5], rt2), ex * k, dy, ez, (nx * yc - nz * ys) * k, ny, nz * yc + nx * ys); const p = g.p, c = j * 3; p[c] = x; p[c + 1] = y; p[c + 2] = z; x += ex * W.l[j]; y += dy * W.l[j]; z += ez * W.l[j]; p[c + 3] = x; p[c + 4] = y; p[c + 5] = z;
  }
  // closed wing ↔ flight feathers: thirty feathers folded into one plane never lie as cleanly as a wing modelled shut, so the two change places in the first moment of opening
  const sh = P.folded ? sst(.12, .30, w) : 1; if (P.folded) { const c = max(.001, 1 - sst(.16, .34, w)); r.scl(g.cl, c, c, c); if (sh < 1) for (const a of g.arm) { const c = max(.02, sh); r.scl(a.b, c, c, c); }; }
  for (let i = 0; i < g.fan.length; i++) {
    if (P.folded) { const c = max(.001, sh); r.scl(g.fan[i].b, c, c, c); }
    const G = g.fan[i], f = G.f, j = f.arm, o = j * 9, p = g.p, c = j * 3, u = f.u, A = g.f, ph = lerp(f.fo, f.sp, wt) + (f.k === 'p' ? flex * .35 : 0) * wa - fw * wa * (f.k === 'p' ? 1.25 : f.k === 's' ? .9 : .5), cs = cos(ph), ss = sin(ph);
    // folded feathers lie one over the other: tertials outside, primaries inside
    const s = (f.k === 't' ? .012 : f.k === 's' ? 0 : -.012) * out * W.q, X = lerp(p[c], p[c + 3], u) + A[o + 3] * .012 * W.q + A[o + 6] * s, Y = lerp(p[c + 1], p[c + 4], u) + A[o + 4] * .012 * W.q + A[o + 7] * s, Z = lerp(p[c + 2], p[c + 5], u) + A[o + 5] * .012 * W.q + A[o + 8] * s;
    const dx = A[o] * cs + A[o + 3] * ss, dz = A[o + 2] * cs + A[o + 5] * ss, nx = A[o + 6], nz = A[o + 8], ti = W.roof[f.k === 't' ? 0 : f.k === 's' ? 1 : 2] * out, tk = f0 * (f.k === 't' ? 3.4 : 1), fc = cos(tk), fs = sin(tk);
    put(r, br, Q, B0, G.b, G.bs, X * k, Y, Z, (dx * fc - dz * fs) * k, A[o + 1] * cs + A[o + 4] * ss, dz * fc + dx * fs, (nx * fc - nz * fs) * k, A[o + 7] + ti, nz * fc + nx * fs);
  }
}
function put(r, br, Q, B0, b, bs, x, y, z, dx, dy, dz, nx, ny, nz) {       // body space → creature space
  const R = r.R, q = B0 * 3, o = b * 3; Q[o] = Q[q] + R[br] * x + R[br + 1] * y + R[br + 2] * z; Q[o + 1] = Q[q + 1] + R[br + 3] * x + R[br + 4] * y + R[br + 5] * z; Q[o + 2] = Q[q + 2] + R[br + 6] * x + R[br + 7] * y + R[br + 8] * z;
  r._aim(b, bs, R[br] * dx + R[br + 1] * dy + R[br + 2] * dz, R[br + 3] * dx + R[br + 4] * dy + R[br + 5] * dz, R[br + 6] * dx + R[br + 7] * dy + R[br + 8] * dz, R[br] * nx + R[br + 1] * ny + R[br + 2] * nz, R[br + 3] * nx + R[br + 4] * ny + R[br + 5] * nz, R[br + 6] * nx + R[br + 7] * ny + R[br + 8] * nz);
}
function bigPose(r, A, e, P) {
  const B = r.B, s = r.st, t = A.t + (e.seed || 0) * 7, k = A.ak, pl = A.pull, ht = A.hit, d = A.die, dt = r.dt, fl = A.fl || 0, sd = s.side || 1, sc = s.fs || 1, v = s.v, G = P.leg, H = G.hip[1], NP = P.neck.pose, still = 1 - sst(0, .2, d);
  const cast = k === 'cast' || k === 'breath' || k === 'roar' || k === 'summon' || k === 'rain', sweep = k === 'sweep' || k === 'slam', dash = k === 'dash' || k === 'leap', stab = !cast && !sweep && !dash;
  // ---- flying or standing ----
  const up = max(0, (e.lift || 0)), fall = 1 - sst(0, .26, d), y0 = max(0, up - (e.air || 0)) / sc * fall, air = r.spring(up > .3 && d <= 0 ? 1 : 0, P.airHz || 1.7, .95), f = clamp(air, 0, 1), dq = sst(.01, .33, d);
  const run = sst(.05, .4, v) * (1 - f) * still, hurry = sst(P.walk || 1.1, (P.walk || 1.1) * 2.2, v), ppl = r.spring(pl, 3.2, .8), hh = r.spring(ht, 5, .8);
  const open = r.spring(d > 0 ? .30 * (1 - sst(.5, 1, d) * .4) : clamp(max(f * (dash ? 1 - .10 * pl - .62 * ht : 1), sweep ? max(pl, ht) : 0, cast ? max(pl, ht) : 0, dash ? (P.folded ? 0 : .35 * pl) + .55 * ht : 0, P.folded ? 0 : max(hurry * run * .25, fl * .35)), 0, 1), 2.6, .78), w = clamp(open, 0, 1);
  // ---- wing beat: strokes in bursts, gliding between them; slow and deep, faster while rising or hovering ----
  const hover = f * (1 - sst(.8, 2.6, v)), cy = fr(t / 6.2 + .3), burst = r.spring(max(cy < .62 ? 1 : 0, hover, f < .9 ? 1 : 0), 1.2, 1); s.fp = fr((s.fp || 0) + dt * (P.beat || 1.35) * (1 + .35 * hover)); const ph = s.fp * TAU, dn = cos(ph), rs = max(0, -sin(ph)), am = P.amp * burst * f * (1 - .85 * max(sweep ? max(pl, ht) : 0, dash ? max(pl * .6, ht) : 0, cast ? max(pl, ht) * .7 : 0));
  // ---- trunk ----
  const lam = (.62 + .40 * v) * sqrt(H / .9), duty = min(lerp(.66, .42, hurry), H * .85 / lam); s.ph = fr(s.ph + v * dt / max(.3, lam)); const wp = s.ph * TAU, inc = Math.atan(KIT.anim.slope(r, A, e, .5 * H)) * (1 - f);
  const turn = r.spring(clamp(s.turn, -2, 2), 1.4, .9), bank = turn * .32 * f, pit = r.spring(P.flyPitch * f + (stab ? -.10 * pl + .26 * ht : 0) * (1 - f * .4) + (cast ? -.30 * pl - .16 * ht : 0) + (sweep ? -.34 * pl + .10 * ht : 0) + (dash ? (f > .5 ? -.16 * pl + .42 * ht : .08 * pl + .10 * ht) : 0) - hover * .30 * (dash ? 1 - ht : 1), 2.8, .8);
  const crouch = (stab ? .05 * pl + .09 * ht : dash ? .16 * pl : sweep ? .05 * pl : 0) * H * (1 - f) + fl * .05 * H, bob = (-abs(cos(wp)) * .018 * run - dn * .035 * am / .6) * H / .9, near = A.near, sg = near && f < .5 ? 1 : 0;
  let gm = 0; for (let i = 0; i < 2; i++) { const L = r.legs[i], g = sg ? r.floor(L.rx, L.rz) : 0; s.gy[4 + i] += (g - s.gy[4 + i]) * (s.fresh ? 1 : min(1, dt * 10)); gm += s.gy[4 + i] * .5; }
  const rr = P.rr, by = P.at[1] + y0 + (gm * .8 - crouch + bob + A.br * .003) * (1 - dq) - (P.at[1] - rr) * dq * dq, rz = bank + sin(wp) * .035 * run + sd * 1.25 * dq * dq + fl * .10 * sd, rx = pit * (1 - dq) - inc * .6 + .10 * dq, bz = ((stab ? -.06 * pl + .20 * ht : dash ? -.10 * pl + .08 * ht : 0) * (1 - f * .5) - .02 * fl) * H;
  r.place(B.body, -sd * .10 * dq, by, P.at[2] + bz, rx, turn * .05, rz); r.scl(B.body, 1 + A.br * .010, 1 + A.br * .008, 1); r.lying = dq > .3;
  // ---- neck: elevation of each bone from tables ----
  const feed = P.neck.feed && !e.aggro && !(A.look > 0) ? idle(t, 9) * (1 - run) * (1 - f) * still * (1 - max(pl, ht, fl)) : 0, al = r.spring((e.aggro ? 1 : A.look * .5) * (1 - f), 1, .9), fd = r.spring(feed, .8, 1), nb = r.nb, n = nb.length, bobN = sin(wp * 2) * .06 * run; let pr = 0, tl = 0;
  for (let i = 0; i < n; i++) {
    let a = lerp(r.ne[i], NP.alert[i], al); a = lerp(a, NP.fly[i], f); a = lerp(a, NP.feed[i], fd); if (stab) { a = lerp(a, NP.back[i], clamp(ppl, 0, 1.1)); a = lerp(a, NP.stab[i], clamp(hh, 0, 1.1)); } else if (cast) { a = lerp(a, NP.call[i], clamp(ppl, 0, 1.1)); a = lerp(a, NP.back[i] * .5 + NP.alert[i] * .5, clamp(hh, 0, 1)); } else if (sweep) a = lerp(a, NP.back[i], clamp(ppl, 0, 1) * .6); else if (dash) { a = lerp(a, NP.back[i], clamp(ppl, 0, 1) * .5); a = lerp(a, NP.dive[i], clamp(hh, 0, 1)); }
    a += (i < 3 ? 1 : -1) * bobN + sin(t * .8 - i * .5) * .025 * still - fl * .25 * (i & 1 ? -.5 : 1); a = lerp(a, NP.dead[i], dq); const x = r.ne[i] - a; r.rot(nb[i], x - pr - (i ? 0 : rx * (1 - .5 * dq)), 0, 0); pr = x; tl = x;
  }
  const lk = A.look > 0 ? A.look : 0, ly = r.spring((lk > 0 ? clamp(A.lookYaw, -1.2, 1.2) * lk : sin(t * .41) * sin(t * .23) * 1.0 * (1 - .6 * f)) * still * (1 - .7 * max(pl, ht)), 1.8, .85), hx = stab ? .05 * pl + lerp(0, .55, ht) : cast ? -.75 * pl + .15 * ht : dash ? .10 * pl + .35 * ht : 0;
  r.rot(nb[0], 0, ly * .12, 0); r.rot(nb[n >> 1], 0, ly * .25, -bank * .3); r.rot(nb[n - 1], 0, ly * .28, 0); r.rot(B.head, lerp(hx + .10 * f + (lk > 0 ? clamp(A.lookPitch, -.4, .5) * .5 * lk : sin(t * .57) * .10) + fd * .95, .3, dq) - tl, ly * .30, -bank * .4);
  const ws = e.state === 'strike' ? clamp((e.stT || 0) / (e.actDur || .2), 0, 1) : 1; r.rot(B.beak, (stab ? .10 * pl + (ws < .6 ? .34 : .04) * ht : cast ? .30 * pl + .42 * ht : dash ? .25 * ht : sweep ? .25 * max(pl, ht) : 0) + fl * .25 + dq * .16 + fd * .06 * (1 + sin(t * 9)), 0, 0);
  // ---- wings ----
  const flap = lerp(0, dn, 1), gl = f * (1 - burst), st = sin(t * 23) * .02 * w * (sweep || cast ? max(pl, ht) : 0);
  for (let q = 0; q < 2; q++) {
    let e0 = f * (.12 + .10 * gl) + flap * am, e1 = f * (.02 + .02 * gl) + cos(ph - .55) * am * .80, e2 = f * (.03 + .14 * gl) + cos(ph - 1.05) * am * .85, tw = f * (.04 - sin(ph) * .22 * am), fw = 0, fx = rs * .85 * am / P.amp * .8 + gl * .10;
    if (sweep) { const a = ppl * (1 - hh), b = hh; e0 = lerp(e0, .95, a); e1 = lerp(e1, .75, a); e2 = lerp(e2, .60, a); e0 = lerp(e0, -.32, b); e1 = lerp(e1, -.42, b); e2 = lerp(e2, -.50, b); fw = -.20 * a + .80 * b; tw += .25 * a + .75 * b; fx = lerp(fx, .1, a) + .0 * b; }
    if (cast) { const a = max(ppl, hh); e0 = lerp(e0, .62 + .18 * hh, a); e1 = lerp(e1, .42 + .22 * hh, a); e2 = lerp(e2, .30 + .26 * hh, a); fw = .16 * a + .14 * hh; tw += .45 * a; fx = lerp(fx, 0, a); }
    if (dash) { const a = clamp(hh, 0, 1); e0 = lerp(e0, .22, a); e1 = lerp(e1, .02, a); e2 = lerp(e2, -.12, a); if (f > .4) { e0 = lerp(e0, .60, ppl * (1 - a)); e1 = lerp(e1, .45, ppl * (1 - a)); } fx = lerp(fx, 1.0, a); }
    if (d > 0) { e0 = lerp(e0, -.15, dq); e1 = lerp(e1, -.25, dq); e2 = lerp(e2, -.30, dq); fx = lerp(fx, .6, dq); }
    e0 += st + fl * .15; e1 += st; const k = q ? -1 : 1; setWing(r, P, r.wg[q], d > 0 && k * sd > 0 ? w * .5 : w, e0 - k * bank * .15, e1, e2, tw, fw, fx);
  }
  r.rot(B.tail, -.10 * f - .24 * (1 - w) + sin(ph + .8) * .06 * am - (cast ? .2 * pl : 0) + hover * .25 + dq * .1, 0, turn * .18 * f); r.scl(B.tail, 1 + .55 * f * (.4 + .6 * hover) + .4 * (sweep || cast ? max(pl, ht) : 0), 1, 1);
  // ---- legs: a stalking step, foot lifted high and folded; behind the tail in flight ----
  const mx = v > .05 ? s.vx / v : 0, mz = v > .05 ? s.vz / v : 1;
  for (let i = 0; i < 2; i++) {
    const L = r.legs[i], p = fr(s.ph + L.ph); let x, y = 0, a = 0; L.on = true; if (p < duty) { x = .5 - p / duty; const q = p / duty; a = q > .72 ? (q - .72) / .28 * .45 : 0; } else { const q = (p - duty) / (1 - duty); x = -.5 + q * q * (3 - 2 * q); y = sin(PI * Math.pow(q, .85)); a = q < .4 ? .45 + q * 2.0 : 1.25 * (1 - (q - .4) / .6); }
    const swp = duty * lam * run; let tx = L.rx * .82 + mx * x * swp, tz = L.rz + mz * x * swp, ty = L.ry + y * P.step * H * run, lp = a * run * .95, fp = a * run * 1.1 - inc; if (sg) ty += r.floor(tx, tz);
    // resting on one leg now and then
    if (P.oneLeg && i === 1) { const o = r.spring(!e.aggro && v < .05 && f < .05 && d <= 0 && !(pl > 0 || ht > 0 || fl > 0) ? idle(t + 40, 13) : 0, .9, 1); ty += o * H * .34; tz -= o * .02; tx -= o * L.rx * .3; lp += o * 1.35; fp += o * 1.75; }
    if (stab) { tz += (i ? .16 : -.03) * ht * H * (1 - f); }
    if (f > 0) { const drop = max(hover * .55, dash ? ht * .25 : 0), q = P.at[1] + y0 + bob, c = cos(rx), S = sin(rx), ly0 = lerp(-.06, -.62, drop) * H, lz0 = lerp(-1.06, -.34, drop) * H + (i ? .03 : 0), yy = q + ly0 * c - lz0 * S, zz = P.at[2] + bz + lz0 * c + ly0 * S; tx = lerp(tx, L.rx * .7, f); ty = lerp(ty, yy, f); tz = lerp(tz, zz, f); lp = lerp(lp, lerp(1.52, .75, drop) + rx, f); fp = lerp(fp, lerp(1.75, 1.0, drop), f); }
    L.tx = tx; L.ty = ty; L.tz = tz; L.lp = lp; L.fp = fp; if (dq > 0) { L.follow = sst(.1, .7, dq); L.lp = lp * (1 - dq) + .5 * dq; L.fp = fp * (1 - dq) + .9 * dq; }
  }
  s.run = run;
}
// slow idle business 0..1, not at the same time for every bird
const idle = (t, per) => { const q = t / per, c = Math.floor(q), f = q - c; return hash(c) > .55 ? 0 : sst(0, .14, f) * sst(1, .82, f); };
KIT.bigBird = P => as({
  mode: 'fur', furMax: .03, tipCol: [.95, .96, .97], tipAmt: .45, sheen: .8, strand: 1.1, furFreq: 26, wet: .2, relief: .22, aoR: .06, thinR: .012, lazy: true,
  body: b => bigBody(b, P), rig: r => bigRig(r, P), pose: (r, A, e) => bigPose(r, A, e, P)
}, P.def);

// ===============================================================================================================
// 霧隱鶴
// ===============================================================================================================
const INK = [.075, .080, .092], WH = [.835, .845, .850], SNOW = [.875, .885, .890], MIST = [.700, .765, .800];
const NK = [[0, .985, .225], [0, 1.075, .325], [0, 1.185, .372], [0, 1.300, .362], [0, 1.410, .336], [0, 1.490, .338], [0, 1.530, .368]];
const CR = {
  at: [0, .930, 0], rr: .150, walk: 1.0, beat: 1.30, amp: .62, step: .20, flyPitch: .06, oneLeg: true,
  neck: { n: 6, pts: NK, r: [.073, .049, .0355, .0290, .0262, .0252, .0265], res: .0125, feed: true, pose: {
    alert: [.82, 1.18, 1.62, 1.92, 1.80, 1.25], fly: [.20, .16, .10, .04, .00, -.02], feed: [-.10, -.62, -1.00, -1.22, -1.28, -1.20], back: [1.25, 2.05, 2.45, 1.95, .95, .05],
    stab: [.55, .32, .08, -.12, -.24, -.30], call: [1.25, 1.50, 1.62, 1.66, 1.62, 1.50], dive: [.10, .06, .02, .00, -.02, -.02], dead: [.10, .45, .75, .45, .0, -.35] } },
  head: { at: [0, 1.530, .368], jaw: [0, 1.522, .436] },
  tail: { at: [0, .925, -.300], n: 9, fan: .70, l: .200, w: .030 },
  leg: { hip: [.066, .890, .015], knee: [.088, .715, .105], hock: [.078, .385, -.030], foot: [.074, .030, .000], r: [.064, .040, .0160, .0112], sock: .52, res: .0095, toe: .125, claw: .10, col: [.095, .095, .100], col2: [.150, .148, .145] },
  wing: { q: 1, at: [.078, 1.010, .165], l: [.235, .300, .150], sw: [.26, -.24, .10], fsw: [1.46, -1.06, 1.38], foldEl: -1.46, out: .022, toe: .22, tuck: -.07, roof: [.30, .10, .05], up: .018, cov: .150, mist: true,
    ter: { n: 5, l: .47, w: .034, sp: [1.56, 1.50], fo: [1.44, 1.30] }, sec: { g: 5, l: .315, w: .036, sp: [1.48, 1.30], fo: [1.44, 1.56] }, pri: { g: 5, l: .600, w: .030, sp: [1.16, .13], fo: [1.52, 1.62] } },
  trunk(b) {
    b.with({ res: .020, k: .06 }, () => {
      b.ell('body', [0, .925, -.030], [.128, .130, .250], { rot: [-.16, 0, 0], tag: 'trunk' }); b.ell('body', [0, .930, .130], [.104, .122, .140], { rot: [-.45, 0, 0], tag: 'trunk' }); b.ell('body', [0, .985, .010], [.098, .075, .200], { rot: [-.12, 0, 0], tag: 'trunk' });
      b.cap(['body', 'tail'], [0, .905, -.190], [0, .915, -.345], .090, .030, { tag: 'rump', flat: [[0, 1, 0], .78] }); b.cap(['body', 'n0'], [0, .960, .150], [0, 1.030, .275], .098, .060, { tag: 'trunk', flat: [[1, 0, 0], .85] });
    });
  },
  skull(b) {
    b.with({ res: .0070, k: .014, tag: 'head' }, () => { b.ell('head', [0, 1.546, .398], [.0315, .0325, .0480], { rot: [.12, 0, 0], k: .018 }); b.cap('head', [0, 1.542, .425], [0, 1.533, .462], .0240, .0135, { flat: [[1, 0, 0], .85] }); b.ell('head', [0, 1.571, .398], [.0190, .0100, .0320], { tag: 'crown', k: .012 }); b.ell('head', [0, 1.526, .385], [.024, .021, .036]); });
    const BK = { mode: 'bone', col: [.235, .245, .205], col2: [.470, .475, .360], rough: .34, lod: 2 };
    b.spike('head', [0, 1.5395, .4480], [0, 1.5080, .6280], .0150, as({}, BK, { bend: [0, .0060, .004], flat: [[1, 0, 0], .72], pow: .62, seg: 9, sides: 9 })); b.spike('beak', [0, 1.5290, .4470], [0, 1.5040, .6200], .0118, as({}, BK, { bend: [0, -.0035, .004], flat: [[1, 0, 0], .74], pow: .60, seg: 8, sides: 8, col: [.25, .25, .20] }));
    b.mirror(() => { b.eye('head', [.0238, 1.5500, .4275], .0088, [.93, .10, .34], { iris: [.230, .085, .035], irisR: .93, sclera: [.05, .045, .045], seg: 8 }); b.point('eye', [.0285, 1.5505, .4290]); b.spike('head', [.0085, 1.5385, .4930], [.0070, 1.5350, .5200], .0026, { mode: 'bone', col: [.05, .05, .045], pow: .4, seg: 3, sides: 4, lod: 0 }); });
  },
  // the wing shut: white coverts in even rows over the flank, the long black tertials arching down over the tail
  folded(b) {
    const S = (a, z, u) => { const q = 1.02 - .80 * max(0, -.08 - z) - 1.1 * max(0, z - .13); u += .020 * gs(a - .95, .55) * gs(z - .09, .11); return [sin(a) * (.140 * q + u), .948 + cos(a) * (.124 * q + u), z]; };
    const R = [[.185, .105, .0225, .60, 1.75], [.140, .115, .0235, .50, 1.95], [.090, .120, .0245, .42, 2.02], [.038, .125, .0255, .36, 2.04], [-.016, .130, .0265, .34, 2.02], [-.070, .135, .0270, .34, 1.96]];
    R.forEach(([z, l, w, a0, a1], r) => { const n = Math.round((a1 - a0) * .135 / w * 1.45); for (let c = 0; c < n; c++) { const a = lerp(a0, a1, (c + (r & 1 ? .5 : 0)) / (n - .5)), L = l * (.96 + .08 * hash(c * 3 + r * 17)); b.strip('cl', [S(a, z, .004), S(a, z - L * .45, .019), S(a, z - L * .85, .022), S(a, z - L, .018)], [w * .7, w, w * .92, w * .25], [cos(a), -sin(a), 0], { mode: 'feather', ao: false, fc: r < 2 ? 'les' : 'cov', cup: .16, seg: 4, lod: r & 1 ? 1 : 2, rough: .6, trans: .2 }); } });
    for (let i = 0; i < 9; i++) { const u = i / 8, a = lerp(.16, 1.80, u), k = 1 - .30 * u + .05 * hash(i + 5), s = sin(a), c = cos(a); b.strip('cl', [[s * .098, .950 + c * .100, -.095], [s * .118, .945 + c * .092, -.200], [s * .112, .905 + c * .070, -.200 - .125 * k], [s * .090, .815 + c * .050, -.200 - .205 * k], [s * .066, .715 + c * .040 + .05 * u, -.200 - .235 * k]], [.020, .031, .032, .024, .004], [c, -s, 0], { mode: 'feather', ao: false, fc: 'ter', cup: .20, seg: 7, lod: 2, rough: .5, trans: .15 }); }
  },
  // mantle and scapulars: overlapping rows of contour feathers over the back and the root of the wing, breast plumes at the base of the neck
  extra(b) {
    let i = 0; const row = (r, z, k, l0, am, w) => { const n = Math.round(am * k * .135 / w * 1.25); for (let c = 0; c < n; c++, i++) { const a = ((c + .5 + (r & 1) * .5 - .25) / n - .5) * 2 * am, l = l0 * (.92 + .2 * hash(i)), P = (t, u) => { const zz = z - l * t, q = k - .55 * max(0, -.10 - zz) * 1.6 - .5 * max(0, zz - .12); return [sin(a) * (.137 * q + u), .948 + cos(a) * (.121 * q + u) - .02 * max(0, -zz) * 5 * t, zz]; }; b.strip('body', [P(0, -.012), P(.45, .009), P(.85, .012), P(1, .006)], [w * .6, w, w * .9, w * .12], [cos(a), -sin(a), 0], { mode: 'feather', fc: r < 3 ? 'les' : 'scap', cup: .22, seg: 3, lod: 1, rough: .62, trans: .2, ao: false }); } };
    row(0, .225, 1.00, .10, 2.10, .024); row(0, .190, 1.06, .115, 2.15, .026); row(1, .160, .98, .095, 1.80, .022); row(2, .110, 1.0, .105, 1.75, .024); row(3, .055, 1.0, .120, 1.55, .026); row(4, -.005, 1.0, .135, 1.25, .028); row(5, -.070, .98, .150, 1.05, .030); row(6, -.140, .92, .150, .95, .030);
  },
  def: {
    tris: [9500, 2900, 760], resK: 1.38, variants: { '': {} }, scale: 1,
    keep: (x, y, z) => y > 1.45 ? 3 : 0,
    hardPaint(o, V) { switch (o.fc) { case 'pri': return { col: V.pri || WH, col2: V.tip || MIST }; case 'sec': return { col: V.sec || INK, col2: V.sec2 || [.120, .130, .150] }; case 'ter': return { col: V.sec || INK, col2: V.ter2 || [.150, .165, .190] }; case 'cov': return { col: V.cov || SNOW, col2: V.cov || WH }; case 'les': case 'scap': return { col: V.cov || WH, col2: V.les || SNOW }; case 'und': return { col: V.und || [.74, .76, .78], col2: V.und || [.80, .82, .84] }; case 'tail': return { col: V.cov || SNOW, col2: V.tip || MIST }; } return null; },
    coat(v, V) {
      const n = v.fbm(30, 3), up = sst(-.5, .5, v.ny), hd = v.w('head') + v.w('crown'), nk = v.w('neck'); v.base(V.belly || [.760, .775, .785]).mix(V.white || SNOW, up).mix([.66, .69, .71], (n - .5) * .25); v.fur = .011; v.lean = .90; v.tip = .5; v.rough = .6;
      v.fur *= 1 - .45 * v.w('arm') - .35 * v.w('thigh'); if (v.w('thigh') > .3) v.fur = .010;
      if (hd + nk > .3) {
        // slate-black throat and neck, a white band from the eye down the nape, bare red crown
        const y = v.y, low = y - 1.115 - .045 * sst(.0, 1, v.nz) * -1 - (n - .5) * .03, nape = sst(.10, -.35, v.nz) * sst(1.330, 1.420, y), face = hd > .4 ? sst(1.549, 1.541, y + (.402 - v.z) * .30) : 1; v.fur = lerp(.010, .0048, sst(1.05, 1.30, y)); v.mark(V.ink || INK, sst(-.030, .030, low) * (1 - nape * .92) * (hd > .4 ? max(face, sst(.420, .437, v.z)) : 1)); if (y > 1.45) v.fur = .0040;
        const cr = sst(.45, .85, v.ny) * sst(1.566, 1.574, y) * sst(.366, .378, v.z); if (cr > .1) { v.pat *= 1 - cr; v.mix(V.crown || [.560, .060, .045], cr); if (cr > .5) { v.fur = 0; v.mode = 'pebble'; v.rough = .55; v.em = .10; } }
        if (v.near('eye', .010, .016) > .4) { v.base([.06, .06, .07]); v.pat = 0; v.fur = 0; }
      }
      if (v.w('leg') > .55) { v.base(V.leg || [.095, .095, .100]).mix([.17, .165, .16], v.n(60, 2) * .5); v.pat = 0; v.fur = 0; v.mode = 'pebble'; v.rough = .5; }
    }
  }
};
KIT.craneSpec = CR;
KIT.register('crane', KIT.bigBird(CR));
