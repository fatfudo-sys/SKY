// 75-d-mob-centipede.js — 百足墨蚣 on XX.mobKit (docs/modules/mobkit.md): model 'centipede'. A scolopender 3.2 m long: 19 trunk segments under
// overlapping ink-black tergites with rust margins, 18 pairs of walking legs + the tail pair, antennae, venom claws.
// The rest of the body is dragged behind the front like a rope in world space, every foot is planted in the world and stepped in a metachronal wave.
// e.burrow (0..1, set by the gameplay module): the body slides head first over a short arch into the ground; 1 = hidden.
const XX = window.XX, KIT = XX.mobKit; if (!KIT || !KIT.anim) return;
const { sst, clamp, norm3, cross3, spl } = KIT.math, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sqrt = Math.sqrt, PI = Math.PI, TAU = PI * 2;
const lerp = (a, b, t) => a + (b - a) * t, fr = x => x - Math.floor(x), gs = (x, w) => Math.exp(-x * x / (w * w)), as = Object.assign, wrap = a => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a; };

const N = 19, LN = 18, K0 = 6, L = .160, Y0 = .185;                        // trunk bones, leg pairs, raised segments, segment length, height of the axis
const HW = [.128, .150, .160, .166, .170, .170, .166, .158, .144, .118], hw = i => spl(HW, clamp(i / (N - 1), 0, 1) * (HW.length - 1));      // half width of the tergite of segment i
const LONG = i => i === 2 || i === 4 || i === 7 || i === 9 || i === 11 || i === 13 ? 1.05 : i === 1 || i === 6 ? .93 : 1;                   // long and short segments take turns, as in a real scolopender
const legU = i => i / (LN - 1), hipX = i => hw(i) * .80, hipZ = i => -(i + .52) * L, hipY = Y0 - .040;
const legLen = i => .262 + .030 * sst(.55, 1, legU(i)) - .02 * sst(.12, 0, legU(i)), legYaw = i => lerp(.34, -.62, Math.pow(legU(i), 1.25));   // front legs reach forward, hind legs trail

// one tergite / sternite: a domed plate with rolled side margins, two long sutures and a lip that overlaps the next plate
const CQ = [0, .5, .90, 1], CA = [-1, -.90, -.42, 0, .42, .90, 1];            // rows and columns of the coarse plate: the red margin keeps its width
function plate(b, i, o) {
  const h = b._h(o, { mode: 'chitin', rough: .30, lod: 2 }), bi = b.bi['s' + i], w = hw(i) * (o.w || 1), z0 = -i * L + (o.f || .012), z1 = -(i + LONG(i)) * L - (o.back || .026), up = o.up || 1, H = o.h || .046, yc = o.y;
  const mk = (nx, nz, I, sink) => {      // sink: the coarse plate also casts the shadow and must stay below the fine one
    const base = h.P.length / 3, X = [], C = [], W = nx + 3, G = nz + 2;
    for (let r = 0; r < G; r++) for (let c = 0; c < W; c++) {
      const lipZ = r === G - 1, lipX = c === 0 || c === W - 1, q = sink ? CQ[min(r, nz)] : min(r, nz) / nz, a = sink ? CA[clamp(c - 1, 0, nx)] : clamp((c - 1) / nx * 2 - 1, -1, 1), s = abs(a), ends = 1 - .10 * Math.pow(1 - q, 3) - .055 * gs(1 - q, .14);
      let x = a * w * ends, y = H * (1 - Math.pow(s, 2.5)) - .030 * s * s + (lerp(-.010, .011, q)) + .010 * gs(q - .55, .42), z = lerp(z0, z1, q) - .016 * (1 - s * s) * q + .014 * Math.pow(s, 4) * (1 - q) * -1;
      if (!o.plain) { y -= .0055 * gs(s - .40, .035) * sst(0, .2, q); y += .0065 * gs(s - .955, .05); y -= .004 * gs(q - .90, .035); }                       // sutures, raised side margin, groove before the lip
      if (lipZ) { y -= .014; z += .008; } if (lipX) { y -= .015; x *= .965; }
      X.push(x, yc + (y - sink) * up, z); C.push(clamp(max(sst(.86, 1.0, s + .020 * sin(q * 9 + i * 1.7)), sst(.86, 1.0, q + .020 * sin(a * 7 + i))) * (o.red == null ? 1 : o.red), 0, 1));
    }
    for (let r = 0; r < G; r++) for (let c = 0; c < W; c++) {
      const at = (r, c) => { const k = (clamp(r, 0, G - 1) * W + clamp(c, 0, W - 1)) * 3; return [X[k], X[k + 1], X[k + 2]]; }, p = at(r, c - 1), q = at(r, c + 1), u = at(r - 1, c), v = at(r + 1, c);
      const n = norm3(cross3([q[0] - p[0], q[1] - p[1], q[2] - p[2]], [u[0] - v[0], u[1] - v[1], u[2] - v[2]])).map(x => -x * up), k = (r * W + c) * 3; if (n[1] * up < -.2) { n[0] = -n[0]; n[1] = -n[1]; n[2] = -n[2]; }
      h.P.push(X[k], X[k + 1], X[k + 2]); h.N.push(n[0], n[1], n[2]); h.T.push(0, 0, -1); h.C.push(C[r * W + c]); h.U.push(c / W, r / G); h.B.push(bi, bi, 0);
    }
    for (let r = 0; r < G - 1; r++) for (let c = 0; c < W - 1; c++) { const a = base + r * W + c, d = a + W; if (up > 0) I.push(a, a + 1, d + 1, a, d + 1, d); else I.push(a, d + 1, a + 1, a, d, d + 1); }
  };
  mk(o.nx || 20, o.nz || 6, h.I, 0); h.I1 = []; mk(6, 3, h.I1, .010);
}

// rod whose radii are given more finely than its path (joints, beads)
const limb = (b, bn, P, R, o) => b.rod(bn, R.map((_, i) => spl(P, i / (R.length - 1) * (P.length - 1))), R, o);
const INK = [.040, .038, .046], RUST = [.265, .100, .062], OCHRE = [.500, .345, .155], AMBER = [.355, .185, .085];
function body(b) {
  for (let i = 0; i < N; i++) b.bone('s' + i, i ? 's' + (i - 1) : null, [0, Y0, -i * L], { flow: [0, 0, -1] });
  b.bone('head', 's0', [0, Y0 + .004, .010], { flow: [0, 0, -1] });
  b.mirror(() => {
    b.bone('fc', 'head', [.082, Y0 - .050, .040], { flow: [0, 0, 1] }); b.bone('a0', 'head', [.040, Y0 + .012, .205], { flow: [.4, .2, 1] }); b.bone('a1', 'a0', [.200, Y0 + .150, .440], { flow: [.7, 0, .7] });
    b.bone('tl', 's' + (N - 1), [.062, Y0 - .010, -N * L + .020], { flow: [.2, 0, -1] });
    for (let i = 0; i < LN; i++) b.bone('g' + i, 's' + i, [hipX(i), hipY, hipZ(i)], { flow: [1, 0, 0] });
  });
  // soft trunk under the plates: pinched between the segments
  const pts = [], rad = []; for (let i = 0; i <= N * 2; i++) { const u = i / 2; pts.push([0, Y0 - .010, .02 - u * L]); rad.push(.082 * hw(u) / .17 * (i & 1 ? 1.03 : .90) * (i === N * 2 ? .55 : 1)); }
  b.tube('s', pts, rad, { seg: N * 4, k: .018, tag: 'trunk', res: .021, flat: [[1, 0, 0], 1.72] });
  b.mirror(() => { for (let i = 0; i < LN; i++) b.ell('s' + i, [hipX(i) - .006, hipY - .002, hipZ(i)], [.036, .034, .046], { k: .020, tag: 'coxa', res: .017 }); });
  // head: a flat rounded capsule, a groove down the middle; the wide poison plate below it carries the claws
  b.with({ res: .0115, k: .020, tag: 'head' }, () => {
    b.ell('head', [0, Y0 + .012, .108], [.118, .056, .122], { k: .02 }); b.ell('head', [0, Y0 + .020, .175], [.078, .036, .062], { k: .03 }); b.cap('head', [0, Y0 + .078, .215], [0, Y0 + .076, .060], .006, .005, { cut: true, k: .012, res: .010 });
    b.ell('head', [0, Y0 - .052, .070], [.108, .034, .088], { tag: 'jaw', k: .012 }); b.ell('head', [0, Y0 - .030, .200], [.050, .022, .034], { tag: 'mouth', k: .012 });
  });
  b.mirror(() => {
    b.with({ res: .0110, k: .012 }, () => { b.ell('head', [.040, Y0 + .012, .205], [.022, .019, .022], { tag: 'head', k: .014 }); b.cap('head', [.016, Y0 - .054, .125], [.020, Y0 - .052, .168], .018, .012, { tag: 'jaw', k: .012 });
      b.cap('fc', [.088, Y0 - .050, .050], [.128, Y0 - .050, .142], .043, .035, { tag: 'claw', k: .016, bulge: .006 }); b.cap('fc', [.128, Y0 - .050, .142], [.120, Y0 - .053, .205], .032, .024, { tag: 'claw', k: .007 }); });
    b.spike('fc', [.121, Y0 - .052, .190], [.018, Y0 - .066, .306], .0265, { mode: 'bone', bend: [.052, .004, .026], col: [.340, .120, .055], col2: [.030, .020, .022], rough: .16, seg: 12, sides: 9, pow: .62, lod: 2 });
    b.spike('fc', [.100, Y0 - .050, .150], [.064, Y0 - .056, .172], .012, { mode: 'chitin', col: [.10, .04, .03], col2: [.03, .02, .02], rough: .2, seg: 4, sides: 5, lod: 0 });
    // four simple eyes on each side
    for (const [x, y, z, r] of [[.088, .036, .176, .0092], [.098, .022, .158, .0085], [.099, .038, .150, .0080], [.104, .018, .136, .0070]]) b.ball('head', [x, Y0 + y, z], r, { mode: 'chitin', col: [.10, .15, .08], col2: [.30, .46, .22], em: .22, rough: .08, lod: 1, seg: 5 });
    // antennae: a string of beads
    { const P = [[.040, Y0 + .012, .212], [.082, Y0 + .070, .290], [.140, Y0 + .122, .365], [.200, Y0 + .150, .440], [.275, Y0 + .145, .530], [.350, Y0 + .105, .620], [.415, Y0 + .040, .700]], R = []; for (let i = 0; i <= 40; i++) R.push(lerp(.0165, .0035, Math.pow(i / 40, .8)) * (i & 1 ? 1.10 : .84)); limb(b, ['a0', 'a0', 'a1', 'a1', 'a1'], P, R, { mode: 'bone', col: [.30, .135, .065], col2: [.50, .315, .150], rough: .4, seg: 40, sides: 5, lod: 1 }); }
    // walking legs: five joints and a claw; coloured from ochre to a rust foot
    for (let i = 0; i < LN; i++) {
      const y = legYaw(i), l = legLen(i) / .245, c = cos(y), s = sin(y), H = [hipX(i), hipY, hipZ(i)], P = (d, h) => [H[0] + d * c * l, h, H[2] + d * s * l], t = lerp(.9, 1.08, legU(i));
      limb(b, 'g' + i, [[H[0] - .02, hipY, H[2]], P(.040, hipY + .030), P(.098, hipY + .062), P(.156, hipY + .036), P(.200, hipY - .040), P(.228, .040), P(.248, .002)], [.021, .0155, .0205, .0150, .0190, .0135, .0160, .0110, .0128, .0085, .0095, .0060, .0010].map(x => x * t), { far: 1, mode: 'bone', col: OCHRE, col2: AMBER, rough: .34, seg: 12, sides: 5, lod: 2 });
      b.ball('g' + i, P(.098, hipY + .062), [.0215 * t, .019 * t, .0215 * t], { mode: 'chitin', col: [.17, .075, .04], rough: .3, seg: 3, lod: 0 }); b.ball('g' + i, P(.198, hipY - .037), .0150 * t, { mode: 'chitin', col: [.17, .075, .04], rough: .3, seg: 3, lod: 0 });
    }
    // tail pair: thicker, spined, held backwards like a second pair of feelers
    const zt = -N * L + .02; limb(b, 'tl', [[.055, Y0 - .012, zt + .03], [.098, Y0 + .030, zt - .075], [.140, Y0 + .055, zt - .170], [.165, Y0 + .030, zt - .260], [.172, Y0 - .020, zt - .335], [.168, Y0 - .070, zt - .400]], [.030, .024, .034, .024, .030, .020, .025, .016, .018, .010, .011, .005, .001], { mode: 'bone', col: [.34, .135, .065], col2: [.10, .045, .035], rough: .26, seg: 18, sides: 8, lod: 2 });
    for (let k = 0; k < 4; k++) b.spike('tl', [.070 + .022 * k, Y0 + .022 + .012 * k, zt - .030 - .034 * k], [.052 + .024 * k, Y0 + .058 + .012 * k, zt - .060 - .034 * k], .0062, { mode: 'chitin', col: [.08, .04, .03], rough: .25, seg: 3, sides: 4, lod: 0 });
  });
  // plates
  for (let i = 0; i < N; i++) {
    plate(b, i, { y: Y0 + .046, h: .050, col: INK, col2: RUST, f: i ? .012 : .030, back: .026, rough: .30 });
    plate(b, i, { y: Y0 - .078, h: .016, w: .56, up: -1, col: [.225, .105, .055], col2: [.10, .05, .035], plain: true, nx: 8, nz: 4, f: -.008, back: -.012, rough: .36, lod: 1 });
  }
}

function coat(v, V) {
  const n = v.fbm(14, 2), ny = v.ny, f = fr(-v.z / L + .02), seam = max(gs(f, .10), gs(f - 1, .10));
  v.base([.150, .075, .050]).mix([.300, .150, .075], sst(-.1, -.7, ny) * .8).mix([.050, .036, .036], seam * .8).mul(.80 + .45 * n); v.rough = .46; v.mode = 'chitin';
  if (v.w('coxa') > .3) v.mix([.320, .165, .070], v.w('coxa') * .8);
  const hd = v.w('head'), jw = v.w('jaw'), cl = v.w('claw');
  if (hd + jw + cl + v.w('mouth') > .4) {
    v.base(INK); v.rough = .22; const rim = sst(.045, .0, abs(v.y - Y0 - .004)) * hd; v.mark(RUST, rim * .74 * sst(.16, .06, v.z) + .28 * n * rim); v.mix([.20, .075, .045], sst(.16, .22, v.z) * .55 * hd);
    if (jw > .4) { v.base([.270, .090, .045]).mix([.07, .03, .03], sst(.10, .17, v.z) * .8); v.pat = 0; v.rough = .26; } if (cl > .4) { v.base([.330, .130, .062]).mix([.20, .075, .042], n).mix([.09, .035, .03], gs(v.z - .150, .012) * .8); v.pat = 0; v.rough = .22; } if (v.w('mouth') > .5) { v.base([.12, .05, .04]); v.pat = 0; }
  }
}

// ===============================================================================================================
// ANIMATION. Elevation of the raised front, segment by segment from the ground to the head
// ===============================================================================================================
const T_LOW = [.10, .16, .14, .04, -.08, -.14], T_UP = [.62, 1.05, 1.22, 1.02, .55, .02], T_REAR = [.95, 1.42, 1.62, 1.55, 1.10, .30], T_BITE = [.62, .58, .22, -.22, -.58, -.74],
  T_SPIT = [.85, 1.32, 1.56, 1.60, 1.30, .85], T_SPAT = [.70, .98, .90, .52, .12, -.12], T_COIL = [.24, .40, .36, .10, -.12, -.20], T_DART = [.10, .10, .04, 0, -.04, -.07], T_ARCH = [1.02, .84, .38, -.32, -.90, -1.26];
const Q = new Float32Array(3 * (N + 2)), OL = [];                          // scratch: joints before the slide into the ground
function setup(r) {                                                         // rest frames of the legs, once per model
  const B = r.B, R = r.rest; for (let i = 0; i < LN; i++) for (const S of ['L', 'R']) {
    const k = S === 'L' ? 1 : -1, b = B['g' + i + S], y = legYaw(i), l = legLen(i) / .245 * .248, fx = (hipX(i) + cos(y) * l) * k, fz = hipZ(i) + sin(y) * l, v = [fx - R[b * 3], .002 - R[b * 3 + 1], fz - R[b * 3 + 2]], ln = Math.hypot(v[0], v[1], v[2]), u = norm3(v), q = u[1], p = norm3([-u[0] * q, 1 - u[1] * q, -u[2] * q]), w = cross3(u, p);
    OL.push({ b, s: i, k, i, j: OL.length, ln, bs: Float32Array.from([...u, ...p, ...w]), hx: R[b * 3], hy: R[b * 3 + 1] - Y0, hz: R[b * 3 + 2] + i * L, vx: v[0], vy: v[1], vz: v[2] });
  }
}
function pose(r, A, e) {
  if (!OL.length) setup(r);
  const B = r.B, s = r.st, R = r.R, P0 = r.P, k = A.ak, pl = A.pull, ht = A.hit, d = A.die, t = A.t, fl = A.fl || 0, sd = s.side || 1, dt = r.dt, sc = s.fs || 1, cy = cos(e.yaw), sy = sin(e.yaw), v = s.v, near = A.near, AG = KIT.anim.groundRel, ey = e.y || 0;
  const spit = k === 'cast' || k === 'breath' || k === 'summon' || k === 'roar' || k === 'rain', dash = k === 'dash' || k === 'leap', dq = sst(0, .34, d), bu = clamp(e.burrow || 0, 0, 1);
  const run = sst(.05, .5, v + abs(s.turn) * .12), fast = sst(1.2, 3.2, v), aw = r.spring((e.aggro ? 1 - .55 * fast : A.look > 0 ? .30 : 0) * (1 - dq), 1.1, .85), jp = r.spring(pl, 3.4, .8), jh = r.spring(ht, 5.5, .75), pp = max(0, jp), hh = max(0, jh);
  const G = (x, z) => near ? AG(e, e.x + (x * cy + z * sy) * sc, e.z + (-x * sy + z * cy) * sc) / sc : 0;
  // ---- state: heading of every trunk segment and the feet, in the world ----
  let C = s.cp; const z0 = .02 + (dash ? -.20 * pp + .30 * hh : -.06 * pp + .16 * hh) * (1 - dq), bx = e.x + z0 * sy * sc, bz = e.z + z0 * cy * sc;
  const reset = !C || s.fresh || (e.x - C.ex) * (e.x - C.ex) + (e.z - C.ez) * (e.z - C.ez) > 9;
  if (!C) C = s.cp = { X: new Float64Array(N + 1), Z: new Float64Array(N + 1), H: new Float64Array(N + 1), fx: new Float64Array(LN * 2), fz: new Float64Array(LN * 2), fy: new Float64Array(LN * 2), sx: new Float64Array(LN * 2), sz: new Float64Array(LN * 2), on: new Uint8Array(LN * 2), gy: new Float32Array(N + 1), ex: 0, ez: 0, w: 0 };
  C.ex = e.x; C.ez = e.z; const Lw = L * sc, q0 = (s.M.sd || e.seed || 0) * 6;
  if (reset) { let x = bx, z = bz; for (let j = K0; j < N; j++) { const a = e.yaw + .55 * sin((j - K0) * .42 + q0) * sst(0, 4, j - K0); C.X[j] = x; C.Z[j] = z; x -= sin(a) * Lw; z -= cos(a) * Lw; } C.X[N] = x; C.Z[N] = z; }
  C.X[K0] = bx; C.Z[K0] = bz; let pv = e.yaw;                               // dragged like a rope, with a limit to the bend of a joint
  for (let j = K0; j < N; j++) { const a = pv + clamp(wrap(Math.atan2(C.X[j] - C.X[j + 1], C.Z[j] - C.Z[j + 1]) - pv), -.40, .40); C.H[j] = a; C.X[j + 1] = C.X[j] - sin(a) * Lw; C.Z[j + 1] = C.Z[j] - cos(a) * Lw; pv = a; }
  // ---- trunk joints in the creature's space: the rope + a slight travelling wave, drawn into an S before a dash ----
  const P = r.pts || (r.pts = new Float32Array(3 * 64)), lam = .30 + .11 * v, duty = min(.62, .25 / lam); s.ph = fr(s.ph + (v + abs(s.turn) * .16) * dt / lam); C.w = fr(C.w + v * dt / 1.75 + dt * .02);
  const yr = lerp(Y0, .150, dq), wv = .10 + .13 * run + (dash ? .62 * pp * (1 - hh) : 0); let x = 0, z = z0, y;
  for (let j = K0; j <= N; j++) {
    const u = (j - K0) / (N - K0), g = G(x, z); C.gy[j] += (g - C.gy[j]) * (reset ? 1 : min(1, dt * 14)); P[j * 3] = x; P[j * 3 + 1] = C.gy[j] + yr + .006 * sin(s.ph * TAU * 2 - j) * run - .02 * (dash ? pp : 0); P[j * 3 + 2] = z; if (j === N) break;
    const a = C.H[j] - e.yaw + wv * sst(0, .2, u) * sin(u * TAU * 1.25 + C.w * TAU) + dq * sd * (.15 + 1.2 * u) + fl * .15 * sin(u * 9); x -= sin(a) * L; z -= cos(a) * L;
  }
  // ---- raised front ----
  const psi = r.spring(clamp(A.look > 0 ? A.lookYaw * A.look : sin(t * .5) * .30, -.9, .9) * (1 - dq) * .75 * (1 - .8 * max(pp, hh)), 1.6, .8) + (bu > 0 ? 0 : sin(t * 1.1) * .06 * aw) + fl * .35 * sd, bk = sst(0, .16, bu); let th = 0, a = 0; x = 0; z = z0; y = P[K0 * 3 + 1];
  for (let j = K0 - 1; j >= 0; j--) {
    const i = K0 - 1 - j, u = (i + .6) / K0; th = lerp(T_LOW[i], T_UP[i], aw) + (.05 * sin(t * 1.3 - i * .5)) * (.4 + aw * .6);
    th = lerp(th, spit ? T_SPIT[i] : dash ? T_COIL[i] : T_REAR[i], min(1, pp)); th = lerp(th, spit ? T_SPAT[i] : dash ? T_DART[i] : T_BITE[i], min(1.08, hh)); th -= fl * .25 * u; th = lerp(th, T_ARCH[i], bk) * (1 - dq); a = psi * u * (1 - bk) + dq * -sd * .12 * i;
    x += sin(a) * cos(th) * L; z += cos(a) * cos(th) * L; y += sin(th) * L; const g = G(x, z) + yr * .82; if (y < g && !(bk > 0)) y = g; P[j * 3] = x; P[j * 3 + 1] = y; P[j * 3 + 2] = z;
  }
  // ---- burrowing: every joint slides forward along the path body → arch → straight down ----
  let hp = -th, slide = 0;
  if (bu > 0) {
    slide = clamp((bu - .10) / .90, 0, 1) * ((N + 5.6) * L); for (let j = 0; j <= N * 3 + 2; j++) Q[j] = P[j]; const c = cos(a) * .20, sx = sin(a) * .20, D = slide / L;
    for (let j = 0; j <= N; j++) { const f = j - D, o = j * 3; if (f < 0) { P[o] = Q[0] - f * L * sx; P[o + 1] = Q[1] + f * L * .98; P[o + 2] = Q[2] - f * L * c; } else { const i = min(N - 1, Math.floor(f)), q = f - i, w = i * 3; P[o] = lerp(Q[w], Q[w + 3], q); P[o + 1] = lerp(Q[w + 1], Q[w + 4], q); P[o + 2] = lerp(Q[w + 2], Q[w + 5], q); } }
    hp = lerp(hp, 1.35, sst(0, .8, D)); if (bu > .985) for (let j = 0; j <= N; j++) P[j * 3 + 1] -= 2;
  }
  r.chain(B.s0, N, P, sd * dq * 1.6, 1 - 1.35 * dq, 0);
  // ---- head, claws, feelers ----
  const lp = clamp(A.look > 0 ? A.lookPitch : 0, -.3, .4) * .5 * aw * (1 - max(pp, hh)) * (1 - bk), hy = r.spring(psi * .35, 2.2, .7) * (1 - bk);
  r.place(B.head, P[0], P[1], P[2], hp + lp + .05 * sin(t * 1.7) * (1 - dq) - (spit ? .15 * pp : 0), a + hy, -sd * dq * 1.5 + sin(t * .9) * .05);
  const st = e.state === 'strike' ? clamp((e.stT || 0) / (e.actDur || .2), 0, 1) : 1, open = r.spring((spit ? .55 * pp + .75 * hh : .80 * pp + (st < .55 ? .85 : -.05) * hh) + .10 * aw * (1 + sin(t * 2.1)) + fl * .5 + bk * .2, 7, .75);
  for (let q = -1; q <= 1; q += 2) {
    const S = q > 0 ? 0 : 1, w = t * 1.35 + q * 1.1, still = 1 - dq; r.rot(FC[S] = B[S ? 'fcR' : 'fcL'], .10 * open, q * open * .62, 0);
    const back = r.spring(-.10 * v * .3 - bk * 1.1 - pp * .25, 1.8, .6); r.rot(B[S ? 'a0R' : 'a0L'], (sin(w) * .22 + sin(w * 2.7) * .08) * still - back * .3 + dq * .35, q * (sin(w * .73) * .24 * still - back * .9), 0); r.rot(B[S ? 'a1R' : 'a1L'], (sin(w - .9) * .26 + sin(w * 2.7 - 1) * .10) * still - back * .3 + dq * .3, q * (sin(w * .73 - .8) * .22 * still - back * .7), 0);
    r.rot(B[S ? 'tlR' : 'tlL'], .05 * sin(t * 1.2 + q) * still + aw * .22 + pp * .35 * still - dq * .2, q * (-.10 - .22 * pp + .10 * sin(s.ph * TAU + q) * run - .08 * sin(t * .8) + bk * .25), 0);
  }
  // ---- legs: planted in the world, stepped one after the other from the tail forward, left and right in turn ----
  const sweep = duty * lam;
  for (let m = 0; m < OL.length; m++) {
    const g = OL[m], j = g.s, o = j * 9, p3 = j * 3, hx = P0[p3] + R[o] * g.hx + R[o + 1] * g.hy + R[o + 2] * g.hz, hY = P0[p3 + 1] + R[o + 3] * g.hx + R[o + 4] * g.hy + R[o + 5] * g.hz, hz = P0[p3 + 2] + R[o + 6] * g.hx + R[o + 7] * g.hy + R[o + 8] * g.hz;
    const gb = j >= K0 ? C.gy[j] : C.gy[K0], h = P0[p3 + 1] - gb - yr, free = max(sst(.05, .15, h), sst(-.03, -.12, h), dq);
    // where the foot would stand under the segment as it is now
    const rx = R[o] * g.vx + R[o + 2] * g.vz, rz = R[o + 6] * g.vx + R[o + 8] * g.vz, nx = hx + rx, nz = hz + rz; let tx = nx, ty = gb, tz = nz;
    if (free < 1) {
      const wx = e.x + (nx * cy + nz * sy) * sc, wz = e.z + (-nx * sy + nz * cy) * sc, p = fr(s.ph + g.i * .145 + (g.k > 0 ? 0 : .5)), mx = v > .05 ? (s.vx * cy + s.vz * sy) / v : 0, mz = v > .05 ? (-s.vx * sy + s.vz * cy) / v : 0; let up = 0;
      if (reset) { C.fx[m] = wx; C.fz[m] = wz; C.fy[m] = near ? AG(e, wx, wz) + ey : ey; C.on[m] = 1; }
      if (p < duty) { if (!C.on[m]) { C.on[m] = 1; C.fy[m] = near ? AG(e, C.fx[m], C.fz[m]) + ey : ey; } }
      else { if (C.on[m]) { C.on[m] = 0; C.sx[m] = C.fx[m]; C.sz[m] = C.fz[m]; } const q = (p - duty) / (1 - duty), f = q * q * (3 - 2 * q), ah = (sweep * .5 + (1 - q) * (1 - duty) * lam) * run * sc; C.fx[m] = lerp(C.sx[m], wx + mx * ah, f); C.fz[m] = lerp(C.sz[m], wz + mz * ah, f); up = sin(PI * q) * .062 * run; }
      let dx = C.fx[m] - wx, dz = C.fz[m] - wz; const l = sqrt(dx * dx + dz * dz), lim = (sweep * .5 + .07) * sc; if (l > lim) { const c = lim / l; dx *= c; dz *= c; C.fx[m] = wx + dx; C.fz[m] = wz + dz; }
      dx = (C.fx[m] - e.x) / sc; dz = (C.fz[m] - e.z) / sc; tx = dx * cy - dz * sy; tz = dx * sy + dz * cy; ty = (C.fy[m] - ey) / sc + up;
    } else C.on[m] = 0;
    let dx = tx - hx, dy = ty - hY, dz = tz - hz;
    if (free > 0) { const cu = dq * .75, w = sin(t * (3.2 + 5 * bk + 3 * pp) - g.i * .9 + (g.k > 0 ? 0 : 2.6)) * (1 - dq), X = g.vx * (1 - cu), Y = g.vy * (1 - .25 * cu) + .05 * w + .04 * (1 - cu), Z = g.vz + (.055 * cos(t * 3.2 - g.i * .9) + .04) * (1 - cu), fx = R[o] * X + R[o + 1] * Y + R[o + 2] * Z, fy = R[o + 3] * X + R[o + 4] * Y + R[o + 5] * Z, fz = R[o + 6] * X + R[o + 7] * Y + R[o + 8] * Z; dx = lerp(dx, fx, free); dy = lerp(dy, fy, free); dz = lerp(dz, fz, free); }
    const l = sqrt(dx * dx + dy * dy + dz * dz) || 1; r._aim(g.b, g.bs, dx / l, dy / l, dz / l, R[o + 1], R[o + 4], R[o + 7]); const f = g.b * 3; P0[f] = hx; P0[f + 1] = hY; P0[f + 2] = hz; const q = clamp(l / g.ln, .78, 1.20); r.scl(g.b, q, q, q);
  }
  const bs = 1 + .010 * A.br; for (let i = 0; i < N; i++) r.scl(i, 1, bs, 1); s.run = run; s.hy = a + hy; s.hp = hp;
}
const FC = [0, 0];
// venom: dark green drops thrown from the claws while the spit is on its way
const VEN = [.36, .62, .16], VEN2 = [.62, .86, .30];
function fx(e, A, g) {
  if (!(A.ak === 'cast' || A.ak === 'breath') || e.burrow > .1 || A.die > 0) return; const s = e._mk; if (!s || !s.P) return; const x = s.P[HI * 3], y = s.P[HI * 3 + 1], z = s.P[HI * 3 + 2], k = (s.fs || 1) / (e.sc || 1);
  g.T(x * k, y * k, z * k); g.RY(s.hy || 0); g.RX(s.hp || 0);
  if (A.pull > .15) for (let q = -1; q <= 1; q += 2) { const u = .016 * A.pull; g.gat(g.SPH, q * .03, -.075 - .02 * fr(A.t * 1.3 + q * .3), .30, u, u * 1.35, u, VEN, .7, .85); }
  if (A.hit > .05) for (let i = 0; i < 9; i++) { const u = fr(i * .381 + A.t * 2.6), w = (i * 2.4), l = u * 2.6 * A.hit, c = .06 * u * (1 + (i % 3)), q = (.028 - .014 * u) * A.hit; g.gat(g.SPH, sin(w) * c, -.07 + cos(w) * c * .6 + .22 * u - .75 * u * u, .30 + l, q, q, q * 1.9, i & 1 ? VEN : VEN2, .6, .85 * (1 - u * .5)); }
}
let HI = N;
KIT.register('centipede', {
  tris: [6600, 2000, 520], resK: 2, noFur: true, mode: 'chitin', wet: .45, relief: 1, furFreq: 26, aoR: .09, thinR: .02, lazy: true, body, coat, pose, fx,
  variants: { '': {} }
});
