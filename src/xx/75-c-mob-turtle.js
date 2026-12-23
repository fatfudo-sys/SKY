// 75-c-mob-turtle.js — 負碑老龜 qz_stele_turtle on XX.mobKit (model 'turtle'): a giant tortoise that has carried a broken stele for so long that roots
// have tied it to the shell. Shell 1.50 m high, 2.4 m from beak to tail. e.guard 0..1 (set by the gameplay module) draws head and legs in and sets the
// body on the ground. Variant qz_moon_turtle: dark shell, pale light in the seams, no stele. Guide: docs/modules/mobkit.md (section 負碑老龜).
const XX = window.XX, KIT = XX.mobKit; if (!KIT || !KIT.anim) return;
const { sst, clamp, norm3, cross3, mix3, noise3, fbm3 } = KIT.math, AN = KIT.anim, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sqrt = Math.sqrt, PI = Math.PI, TAU = PI * 2, lerp = (a, b, t) => a + (b - a) * t;

// ===============================================================================================================
// the shell: a domed surface with a flat map (px, pz) = direction × ρ, ρ = 0 on top … 1 at the rim. Scutes are the cells round fixed centres:
// 5 vertebral, 2 × 4 costal, 22 marginal. e = distance to the nearest seam in metres; growth rings are lines of equal e
// ===============================================================================================================
const SH = { y0: .600, z0: -.075, a: .655, b: .885, bl: .165, c: .870, p: 2.25 }, GN = 256, GR = 1.3, SITES = [];
for (const z of [.78, .40, 0, -.40, -.78]) SITES.push([0, z]);
for (const s of [1, -1]) for (const [x, z] of [[.46, .62], [.59, .21], [.59, -.21], [.46, -.62]]) SITES.push([s * x, z]);
for (let i = 0; i < 22; i++) { const a = (i + .5) / 22 * TAU; SITES.push([sin(a) * 1.13, cos(a) * 1.13]); }
let GE = null, GI = null;      // seam distance and scute id on a grid over the map: filled on the first build
function* seams() {             // def.prep: a few rows per slice, so that a phone does not stop when the first 負碑老龜 appears
  if (GE) return; const E = new Float32Array(GN * GN), I = new Uint8Array(GN * GN);
  for (let j = 0; j < GN; j++) { if (j && j % 8 === 0) yield; for (let i = 0; i < GN; i++) { const x = (i / (GN - 1) * 2 - 1) * GR, z = (j / (GN - 1) * 2 - 1) * GR, wx = x + (noise3(x * 5, 2, z * 5) - .5) * .035, wz = z + (noise3(x * 5, 7, z * 5) - .5) * .035; let b = 9, k = 0; for (let q = 0; q < SITES.length; q++) { const d = (wx - SITES[q][0]) ** 2 + (wz - SITES[q][1]) ** 2; if (d < b) { b = d; k = q; } }
    let e = 9; for (let q = 0; q < SITES.length; q++) if (q !== k) { const s = SITES[q], t = SITES[k], l = Math.hypot(s[0] - t[0], s[1] - t[1]), d = ((wx - s[0]) ** 2 + (wz - s[1]) ** 2 - b) / (2 * l); if (d < e) e = d; } E[j * GN + i] = e * 1.05; I[j * GN + i] = k; } }
  GE = E; GI = I;
}
const Q = { e: 0, id: 0, rho: 0, d: 0 };
function shellAt(x, y, z) {
  const S = SH, u = abs(x) / S.a, w = abs(z - S.z0) / S.c, v = abs(y - S.y0) / (y > S.y0 ? S.b : S.bl), p = S.p, k = Math.pow(Math.pow(u, p) + Math.pow(v, p) + Math.pow(w, p), 1 / p) || 1e-6, gu = Math.pow(u / k, p - 1) / S.a, gv = Math.pow(v / k, p - 1) / (y > S.y0 ? S.b : S.bl), gw = Math.pow(w / k, p - 1) / S.c;
  let d = (k - 1) / (sqrt(gu * gu + gv * gv + gw * gw) || 1); const V = clamp(v / k, 0, 1), rho = y > S.y0 ? Math.acos(V) / (PI / 2) : 1 + V * .25, l = Math.hypot(x / S.a, (z - S.z0) / S.c) || 1e-6, px = x / S.a / l * rho, pz = (z - S.z0) / S.c / l * rho;
  const fx = clamp((px / GR * .5 + .5) * (GN - 1), 0, GN - 1.001), fz = clamp((pz / GR * .5 + .5) * (GN - 1), 0, GN - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, o = j * GN + i, e = (GE[o] * (1 - a) + GE[o + 1] * a) * (1 - b) + (GE[o + GN] * (1 - a) + GE[o + GN + 1] * a) * b;
  Q.e = e; Q.id = GI[o]; Q.rho = rho; if (abs(d) < .34) {
    const main = Q.id < 13 ? 1 : 0, up = y > S.y0 ? 1 : 0; d -= (main ? .030 * sst(0, .055, e) + .034 * sst(.05, .21, e) : .018 * sst(0, .04, e)) * (up ? 1 : max(0, 1 - V * 3)) + .016 * (noise3(x * 5, y * 5, z * 5) - .5);
    // the rim flares out and up over the limbs
    const dr = (l - 1) * .74, h = y - (S.y0 + .012 + .022 * sst(.5, 1, abs(x) / S.a)), R = .050 + .012 * sst(0, .05, e) + .006 * cos(Math.atan2(px, pz) * 22 + PI); const q = sqrt(dr * dr * .55 + h * h) - R, kk = .085, m = kk - abs(d - q); d = min(d, q) - (m > 0 ? m * m * m / (kk * kk) / 6 : 0);
  }
  return Q.d = d * .86;
}
// point on the dome above map position (px, pz), lifted by h: used to lay roots on the shell
function onShell(px, pz, h) { const rho = min(1, Math.hypot(px, pz)), l = Math.hypot(px, pz) || 1, V = cos(rho * PI / 2), s = sin(rho * PI / 2), dx = px / l * s, dz = pz / l * s, S = SH; let lo = .5, hi = 1.4; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (shellAt(dx * S.a * m, S.y0 + V * S.b * m, S.z0 + dz * S.c * m) < h) lo = m; else hi = m; } return [dx * S.a * lo, S.y0 + V * S.b * lo, S.z0 + dz * S.c * lo]; }

const TB = {
  body: [0, .62, -.05], hips: [0, .60, -.40], chest: [0, .60, .30], neck: [0, .600, .470], neck1: [0, .660, .690], head: [0, .800, .905], jaw: [0, .775, .965],
  scap: [.260, .620, .440], hum: [.330, .600, .490], rad: [.455, .400, .640], mc: [.455, .165, .600], pawF: [.460, .055, .650],
  fem: [.310, .590, -.520], tib: [.430, .390, -.440], mt: [.420, .150, -.620], pawH: [.425, .055, -.575],
  tail: [[0, .47, -.80], [0, .40, -.95], [.02, .33, -1.04]], tails: 2
};
// grid of nu × nv quads through fn(u, v) → point; t(u, v) = second colour. Coarser copy for the LODs
function sheet(b, bone, nu, nv, fn, o) {
  const h = b._h(o, { mode: 'stone', lod: 2 }), B = b._b(bone)[0], t = o.t || (() => 0), mk = (nu, nv, I) => { const s = h.P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = fn(u, v), a = fn(min(1, u + .004), v), c = fn(max(0, u - .004), v), d = fn(u, min(1, v + .004)), e = fn(u, max(0, v - .004)), n = norm3(cross3([a[0] - c[0], a[1] - c[1], a[2] - c[2]], [d[0] - e[0], d[1] - e[1], d[2] - e[2]])); h.P.push(p[0], p[1], p[2]); h.N.push(n[0], n[1], n[2]); h.T.push(0, 1, 0); h.C.push(clamp(t(u, v), 0, 1)); h.U.push(u, v); h.B.push(B, B, 0); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = s + j * (nu + 1) + i, c = a + nu + 1; I.push(a, a + 1, c + 1, a, c + 1, c); } }; mk(nu, nv, h.I); h.I1 = []; mk(max(2, nu >> 2), max(2, nv >> 2), h.I1); return h;
}
// ---- the stele: broken across the top, edges worn round, rows of strokes nobody can read any more ----
const ST = { w: .315, th: .072, y: 1.36, z: -.115, tilt: -.085, roll: .045 };
function stele(b) {
  const crest = x => .86 - .20 * sst(-.1, 1, x) - .07 * sst(.18, .24, x) - .10 * sst(-.62, -.70, x) + .035 * noise3(x * 7 + 3, 1, 2) - .02 * noise3(x * 19, 4, 2), ct = cos(ST.tilt), st = sin(ST.tilt), cr = cos(ST.roll), sr = sin(ST.roll);
  const W = (x, y, z) => { const X = x * cr - y * sr, Y = x * sr + y * cr, Z = z; return [X, ST.y + Y * ct - Z * st, ST.z + Y * st + Z * ct]; };
  // strokes: 3 columns of 5 signs, each a few short bars; the lower right is rubbed away
  const bars = []; let q = 77; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let c = 0; c < 3; c++) for (let r = 0; r < 5; r++) { const cx = (c - 1) * .165, cy = .17 + r * .128, n = 4 + (rnd() * 3 | 0); for (let i = 0; i < n; i++) { const hz = rnd() < .58, l = .022 + rnd() * .026; bars.push([cx + (rnd() - .5) * .055, cy + (rnd() - .5) * .070, hz ? l : .0042, hz ? .0042 : l, (rnd() - .5) * .25]); } }
  const ink = (x, y) => { let k = 0; for (const e of bars) { if ((x - e[0]) * (x - e[0]) + (y - e[1]) * (y - e[1]) > .004) continue; const c = cos(e[4]), s = sin(e[4]), dx = x - e[0], dy = y - e[1], a = abs(dx * c + dy * s) - e[2], d = abs(-dx * s + dy * c) - e[3]; k = max(k, 1 - sst(-.003, .009, max(a, d))); } return k && k * sst(.72, .50, fbm3(x * 6 + 2, y * 6, 5, 3) + .25 * sst(.0, .30, x) * sst(.45, .1, y)); };
  const face = (s, u, v, front) => { const x = (u * 2 - 1), top = crest(x), y = v * top, ex = 1 - sst(.90, 1, abs(x)), ey = 1 - sst(.93, 1, v), round = 1 - .42 * (1 - ex) * (1 - ex) - .30 * (1 - ey), w = ST.w * (1 - .012 * sin(y * 19) - .02 * noise3(y * 9, s, 3)), n = (fbm3(x * 2.2, y * 7, s * 3 + 1, 3) - .5) * .016; return W(x * w, y, s * (ST.th * round + n - (front ? .0105 * ink(x * w, y) : 0))); };
  const col = [.445, .435, .405], dk = [.215, .210, .190], O = { mode: 'stone', col, col2: dk, rough: .9 };
  sheet(b, 'stele', 28, 42, (u, v) => face(1, u, v, true), Object.assign({ t: (u, v) => { const x = (u * 2 - 1), y = v * crest(x); return .85 * ink(x * ST.w, y) + .45 * sst(.55, .75, fbm3(x * 3, y * 4, 9, 3)); } }, O)); sheet(b, 'stele', 14, 18, (u, v) => face(-1, 1 - u, v, false), Object.assign({ t: (u, v) => .5 * sst(.5, .7, fbm3(u * 3, v * 4, 9, 3)) }, O));
  for (const s of [1, -1]) sheet(b, 'stele', 4, 14, (u, v) => { const f = face(1, s > 0 ? 1 : 0, v, false), g = face(-1, s > 0 ? 1 : 0, v, false), t = s > 0 ? u : 1 - u, r = sin(PI * t) * .010 * (.5 + noise3(v * 12, t * 3, s)); return [f[0] + (g[0] - f[0]) * t + s * r, f[1] + (g[1] - f[1]) * t, f[2] + (g[2] - f[2]) * t]; }, Object.assign({ t: () => .3 }, O));
  sheet(b, 'stele', 22, 5, (u, v) => { const f = face(1, u, 1, false), g = face(-1, u, 1, false); return [f[0] + (g[0] - f[0]) * v, f[1] + (g[1] - f[1]) * v + (noise3(u * 14, v * 3, 6) - .35) * .055 * sin(PI * v), f[2] + (g[2] - f[2]) * v]; }, Object.assign({ t: () => .12 }, O, { col: [.52, .505, .47] }));
  // roots: from the cracks of the stone over the dome into the seams
  const RT = { mode: 'wood', col: [.360, .300, .225], col2: [.270, .270, .165], rough: .85, sides: 6 }, at = (x, y, z) => W(x * ST.w, y, z), L = [
    [[at(1.02, .60, .015), at(.80, .50, .076), at(.38, .36, .080), at(.50, .12, .088)], [[.18, .20], [.30, .42], [.26, .62], [.33, .80]], .036], [[at(-.60, .66, -.076), at(-1.03, .55, .0), at(-.72, .38, .080), at(-.05, .27, .080), at(-.45, .10, .090)], [[-.16, .22], [-.20, .46], [-.36, .60], [-.40, .78]], .040],
    [[at(.30, .44, .076), at(.08, .30, .078), at(-.10, .12, .088)], [[-.02, .24], [.05, .48], [-.03, .66], [.02, .84]], .030], [[at(.70, .56, -.076), at(1.03, .42, .0), at(1.04, .16, .0)], [[.34, .04], [.52, .12], [.72, .02], [.88, .08]], .038],
    [[at(-.85, .42, .076), at(-1.03, .28, .0), at(-1.05, .10, .01)], [[-.36, -.06], [-.56, .02], [-.74, -.10], [-.90, -.04]], .034], [[at(-.98, .62, -.03), at(-.62, .46, -.078), at(-.30, .22, -.084)], [[-.14, -.26], [-.26, -.46], [-.24, -.66], [-.40, -.80]], .035],
    [[at(.95, .50, -.05), at(.50, .32, -.078), at(.25, .12, -.088)], [[.12, -.28], [.20, -.50], [.42, -.62], [.46, -.80]], .033], [[at(-1.04, .24, .03), at(-1.0, .04, .06)], [[-.34, .16], [-.52, .30], [-.60, .50]], .022], [[at(1.05, .14, -.05), at(1.0, .02, -.05)], [[.36, -.16], [.56, -.26], [.66, -.42]], .022]];
  for (const [up, dn, r] of L) { const P = up.concat(dn.map((m, i) => onShell(m[0], m[1], r * (i < dn.length - 1 ? .45 : .05)))), n = P.length; b.rod('stele', P, P.map((_, i) => r * (i < up.length ? .16 + .80 * i / (up.length - 1) : 1 - .86 * (i - up.length + 1) / dn.length)), Object.assign({ seg: n * 4, lod: r > .025 ? 2 : 1 }, RT));
    const e = P[n - 2], f = onShell(dn[dn.length - 2][0] + .10, dn[dn.length - 2][1] + (dn[0][1] < 0 ? -.10 : .10), .004); b.rod('stele', [P[n - 3], e, f], [r * .40, r * .30, .002], Object.assign({ seg: 7, lod: 0 }, RT, { sides: 5 })); }
  // small ferns in the lee of the stone
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .3, p = onShell(sin(a) * .36, cos(a) * .22, .0), d = [sin(a + i) * .5, 0, cos(a + i) * .5]; for (let k = 0; k < 3; k++) { const g = a + k * 1.9, l = .075 + .05 * ((i * 7 + k * 3) % 5) / 5; b.strip('stele', [p, [p[0] + sin(g) * l * .5, p[1] + l * .75, p[2] + cos(g) * l * .5], [p[0] + sin(g) * l * 1.1, p[1] + l * .70, p[2] + cos(g) * l * 1.1]], [.004, .015, .001], [cos(g), 0, -sin(g)], { mode: 'leaf', col: [.255, .345, .130], col2: [.36, .43, .19], trans: .5, seg: 4, lod: 0 }); } }
}
// ===============================================================================================================
// anatomy
// ===============================================================================================================
function turtleBody(b) {
  KIT.quadBones(b, TB); b.bone('stele', 'body', [0, 1.36, -.115], { flow: [0, 1, 0] });
  b.sdf('body', [0, 1.0, SH.z0], .98, shellAt, { k: .004, res: .0265, tag: 'shell', sk: .02 });
  b.with({ res: .026, k: .022, tag: 'cav' }, () => { b.ell('body', [0, .555, .760], [.500, .135, .345], { cut: true }); b.ell('body', [0, .640, .800], [.250, .200, .400], { cut: true }); b.ell('body', [0, .535, -.830], [.455, .130, .300], { cut: true }); b.mirror(() => { b.ell('body', [.520, .500, .560], [.190, .150, .240], { cut: true }); b.ell('body', [.520, .490, -.560], [.190, .145, .220], { cut: true }); }); });
  b.box('body', [0, .420, -.050], [.320, .008, .570], .076, { k: .05, res: .034, tag: 'plas' }); b.box('body', [0, .440, -.01], [.480, .030, .17], .060, { k: .09, res: .034, tag: 'plas' });
  // ---- limbs: columns of loose, plated skin ----
  b.mirror(() => {
    b.with({ res: .022, k: .05, tag: 'leg' }, () => {
      b.ell(['chest', 'scap'], [.260, .575, .440], [.140, .115, .150], { k: .02 }); b.cap(['hum'], [.320, .575, .480], [.445, .425, .620], .118, .112, { k: .06 }); b.cap(['hum', 'rad'], [.448, .440, .630], [.456, .370, .642], .112, .112);
      b.cap('rad', [.456, .390, .645], [.456, .190, .608], .112, .104, { flat: [[1, 0, .15], 1.10], k: .06 }); b.cap(['rad', 'mc'], [.456, .200, .608], [.457, .085, .620], .100, .108, { k: .05 }); b.cap('rad', [.470, .430, .560], [.460, .250, .540], .050, .036, { k: .05 });
      b.ell(['hips', 'fem'], [.250, .560, -.480], [.130, .110, .150], { k: .02 }); b.cap('fem', [.300, .560, -.510], [.420, .410, -.450], .120, .115, { k: .06 }); b.cap(['fem', 'tib'], [.422, .430, -.450], [.430, .360, -.460], .115, .112);
      b.cap('tib', [.430, .380, -.458], [.420, .190, -.590], .112, .100, { k: .06 }); b.cap(['tib', 'mt'], [.420, .190, -.592], [.422, .085, -.592], .098, .104, { k: .05 });
    });
    b.with({ res: .0185, k: .03, tag: 'foot' }, () => {
      for (const [m, p, x, z, n] of [['mc', 'pawF', .458, .632, 5], ['mt', 'pawH', .423, -.582, 4]]) { b.ell([m, p], [x, .058, z], [.118, .062, .122], { k: .035 });
        for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * (n > 4 ? .43 : .48) + .06, X = x + sin(a) * .098, Z = z + cos(a) * .102; b.ell(p, [X, .040, Z], [.029, .034, .034], { k: .018, res: .014 }); b.spike(p, [X + sin(a) * .010, .048, Z + cos(a) * .010], [X + sin(a) * .074, .004, Z + cos(a) * .074], .0215, { mode: 'bone', col: [.235, .205, .165], col2: [.52, .47, .38], bend: [sin(a) * .012, .016, cos(a) * .012], flat: [[0, 1, 0], .72], pow: .55, seg: 5, sides: 7, lod: 1, rough: .5 }); } }
    });
    // horny scales down the front of the forearm
    for (let i = 0; i < 21; i++) { const r = i / 4 | 0, c = i % 4 - 1.5 + (r & 1) * .5, y = .435 - r * .062, a = .20 + c * .42, q = .112 + .010 * sst(.3, .45, y), z0 = lerp(.606, .650, sst(.18, .42, y)), n = [sin(a), .10, cos(a)], X = .456 + n[0] * q * 1.02, Z = z0 + n[2] * q, l = .030 + .012 * ((i * 5) % 4) / 4; b.spike('rad', [X - n[0] * .012, y + .010, Z - n[2] * .012], [X + n[0] * .016, y - l, Z + n[2] * .016], .0265, { mode: 'bone', col: [.250, .225, .180], col2: [.400, .360, .285], flat: [n, .55], bend: [n[0] * .016, .004, n[2] * .016], pow: .42, seg: 4, sides: 6, lod: 0, rough: .62 }); }
  });
  b.tube('tail', TB.tail, [.062, .042, .012], { k: .03, res: .018, tag: 'leg' });
  // ---- neck: a sleeve of wrinkled skin ----
  { const P = [[0, .565, .34], [0, .595, .52], [0, .660, .72], [0, .815, .930]], n = 25, U = [], R = []; for (let i = 0; i < n; i++) { const t = i / (n - 1), q = KIT.math.spl(P, t * 3); U.push(q); R.push(lerp(.140, .104, sst(0, .85, t)) * (1 + .055 * cos(i * PI) * sst(0, .15, t) * sst(1, .82, t))); } b.tube(['neck', 'neck', 'neck1', 'neck1', 'head'], U, R, { seg: 30, k: .016, res: .0165, tag: 'neck', sk: .06 });
    b.mirror(() => { b.cap(['neck', 'neck1'], [.052, .535, .50], [.034, .700, .85], .040, .024, { tag: 'neck', k: .035, res: .018 }); }); b.cap(['neck', 'neck1'], [0, .490, .50], [0, .710, .88], .034, .026, { tag: 'neck', k: .03, res: .018 }); }
  b.xf(HD.at, HD.s, HD.by, () => turtleHead(b)); rimMoss(b); stele(b);
}
const HD = { at: [0, .800, .905], s: 1.30, by: [0, .030, .0] };
function turtleHead(b) {
  b.with({ res: .0125, k: .035, tag: 'head' }, () => {
    b.ell('head', [0, .830, .980], [.082, .070, .110], { k: .04 }); b.cap('head', [0, .846, 1.030], [0, .826, 1.142], .066, .044, { flat: [[1, 0, 0], .96], res: .0110 }); b.cap('jaw', [0, .772, .968], [0, .7705, 1.105], .056, .036, { flat: [[1, 0, 0], 1.08], tag: 'jaw', k: .014, res: .0110 });
  });
  b.with({ res: .0085, k: .012, tag: 'beak' }, () => { b.cap('head', [0, .812, 1.120], [0, .806, 1.160], .044, .031, { k: .014 }); b.cap('head', [0, .806, 1.166], [0, .777, 1.176], .0205, .0085, { k: .012 }); b.cap('jaw', [0, .7705, 1.100], [0, .7705, 1.137], .034, .022, { k: .012 }); });      // hooked upper beak over the lower one
  b.mirror(() => {
    b.with({ res: .0110, k: .026, tag: 'head' }, () => {
      b.ell('head', [.058, .806, .955], [.034, .048, .062], { k: .035 }); b.cap('head', [.052, .884, 1.000], [.046, .874, 1.082], .0220, .0170, { k: .022, res: .0085, tag: 'brow' });                                 // jaw muscle, brow shelf
      b.cap('head', [.066, .826, 1.018], [.056, .824, 1.066], .0125, .0100, { k: .012, res: .0080, tag: 'bag' }); b.cap('head', [.060, .806, 1.020], [.046, .802, 1.105], .0165, .0130, { k: .014, res: .0090, tag: 'beak' });       // heavy bags, cutting edge of the beak
    });
    b.ell('head', [.0895, .824, .948], [.0100, .0200, .0180], { cut: true, k: .010, res: .0085, tag: 'drum' });
    b.lidEye('head', [.0560, .8520, 1.0450], .0195, [.90, .06, .44], { gaze: [.72, .02, .62], open: [.0195, .0088], tilt: .26, lid: .0062, iris: [.46, .40, .19], sclera: [.13, .11, .075], irisR: .74, glow: .10, lidCol: [.26, .245, .20], res: .0060 });
    b.ell('head', [.0130, .8440, 1.1720], [.0050, .0040, .010], { cut: true, k: .003, res: .0050, tag: 'nostril' });
    b.cap('jaw', [.060, .7885, 1.010], [.028, .7850, 1.150], .0045, .0040, { cut: true, k: .005, res: .0075 }); b.point('lip', [.046, .787, 1.085]); b.point('corner', [.066, .789, 1.000]);
    // moss that has grown into a beard
    for (let i = 0; i < 7; i++) { const x = .008 + (i % 3) * .013, z = 1.00 + i * .017, l = .055 + .045 * ((i * 5) % 7) / 7; b.strip('jaw', [[x, .742 + .004 * (i % 2), z], [x * 1.25, .742 - l * .55, z - .006], [x * 1.1, .742 - l, z - .016]], [.008, .010, .001], [1, 0, .3 * (i % 3 - 1)], { mode: 'hair', col: [.215, .255, .120], col2: [.40, .43, .24], seg: 4, lod: 1 }); }
  });
  b.mouth('jaw', [.058, .7885, 1.012], [.028, .7850, 1.145], { gap: .0056, res: .0080 });
}
// moss trailing from the rim
function rimMoss(b) {
  for (let i = 0; i < 26; i++) { const a = (i / 26 + .013 * sin(i * 7)) * TAU, x = sin(a) * (SH.a + .030), z = SH.z0 + cos(a) * (SH.c + .030), l = .050 + .090 * noise3(i * 1.7, 3, 1); if (cos(a) > .90 || cos(a) < -.93 && i % 2) continue; b.strip('body', [[x, .600, z], [x * 1.012, .600 - l * .5, z + .01 * cos(a)], [x * 1.004, .600 - l, z]], [.014, .017, .002], [cos(a), 0, -sin(a)], { mode: 'hair', col: [.200, .245, .110], col2: [.375, .415, .215], seg: 4, lod: 1 }); }
}
// ===============================================================================================================
// coat
// ===============================================================================================================
const mz = (v, f, s) => v.fbm(f, s);
function turtleCoat(v, V) {
  const horn = V.horn || [.400, .345, .262], horn2 = V.horn2 || [.300, .252, .190], areo = V.areo || [.470, .420, .330], moss = V.moss || [.215, .245, .125], moss2 = V.moss2 || [.330, .345, .190], lich = V.lichen || [.570, .580, .490], skin = V.skin || [.375, .350, .300], sk2 = V.skin2 || [.255, .232, .195], pale = V.pale || [.480, .450, .385], deep = [.105, .090, .074];
  const n = v.fbm(4, 3), n2 = v.fbm(17, 7), ny = v.ny, y = v.y, sh = v.w('shell'), cav = v.w('cav');
  if (sh > .45) {
    shellAt(v.x, v.y, v.z); const e = Q.e, id = Q.id, rn = noise3(id * 3.7, 1.5, 2.5), main = id < 13, low = sst(.60, .56, y);
    v.base(horn).mix(horn2, sst(.35, .75, n) * .8).mix(areo, main ? sst(.13, .23, e) * .75 : 0).mix(horn2, sst(.70, 1, Q.rho) * .30).mix(deep, .55 * sst(.030, .006, e)).mul(.86 + .28 * rn); v.mix(lich, sst(.60, .70, v.fbm(9, 23)) * .55 * sst(-.1, .5, ny)); v.mul(.75 + .25 * sst(.2, .7, v.ao)); v.mix(pale, low * .35);
    v.mode = 'scale'; v.mark([v.r, v.g, v.bl], 1); v.rough = .62;
    // moss: in the seams, round the stone and on the shaded shoulders
    const nearS = sst(.42, .16, Q.rho) * (V.bare ? 0 : 1), m = sst(.53, .66, v.fbm(3.1, 11) * .85 + (n2 - .5) * .35 + .16 * sst(.05, .0, e) + .20 * nearS + .08 * ny - (V.bare ? .1 : 0)) * sst(-.25, .15, ny) * (1 - low);
    if (V.seam) { const g = sst(.019, .004, e) * sst(.55, .62, y); v.r2 += (V.seam[0] - v.r2) * g * .7; v.g2 += (V.seam[1] - v.g2) * g * .7; v.b2 += (V.seam[2] - v.b2) * g * .7; v.base(V.seam); v.em = .38 * g; }
    if (m > .28) { v.mode = 'fur'; v.pat = 0; v.base(moss).mix(moss2, sst(.35, .7, n2)).mix(horn2, .35 * sst(.6, .28, m)); v.fur = .030 * sst(.24, .62, m); v.lean = .15; v.tip = .5; v.rough = .9; v.em = 0; v.comb(v.nx, -.4, v.nz, .8); }
    if (cav > .4) { v.mode = 'skin'; v.pat = 0; v.fur = 0; v.base(deep); }
    return;
  }
  if (cav > .45) { v.base(deep); v.mode = 'skin'; v.rough = .8; return; }
  if (v.w('plas') > .45) { v.base([.42, .37, .27]).mix(horn2, sst(.4, .7, n) * .6).mix(deep, .4 * sst(.03, .0, abs(v.x))).mix(deep, .45 * sst(.7, .3, v.ao)); v.mode = 'chitin'; v.rough = .6; return; }
  // skin: grey-brown, plated on the legs, folded on the neck, dust at the feet
  v.local(HD.at, HD.s, HD.by); const leg = v.w('leg'), foot = v.w('foot'), neck = v.w('neck'), hd = min(1, v.w('head') + v.w('jaw') + v.w('brow') + v.w('bag') + v.w('lid')), beak = v.w('beak');
  v.base(skin).mix(sk2, sst(.35, .75, n) * .6 + .15 * leg).mix(pale, sst(.55, .8, n2) * .35).mix(deep, (.55 - .35 * neck) * sst(.75, .35, v.ao)); v.mix([.46, .41, .325], sst(.20, .02, y) * .35 * n2 * 1.5); v.mode = 'pebble'; v.rough = .78;
  v.mark(sk2, (leg + foot) * .5 * sst(.42, .70, v.fbm(26, 4))); if (neck > .2) { v.mix(sk2, neck * .5 * sst(.92, .72, v.ao)).mix(pale, neck * .30 * sst(-.2, -.8, ny)); }
  v.mix(moss, .35 * sst(.55, .75, v.fbm(5, 31)) * sst(.0, .7, ny) * (1 - hd));
  if (hd > .2) { v.pat = 0; v.mix(mix3(skin, pale, .35), hd * .5).mix(sk2, hd * .55 * sst(.40, .85, ny) * sst(.4, .7, n2 + .1)).mix(deep, hd * .65 * v.near('eye', .021 * HD.s, .031 * HD.s)).mix(pale, hd * .4 * v.w('bag')).mix(sk2, hd * .5 * v.w('brow') * n2).mix(deep, hd * .4 * v.near('corner', .008, .028)); v.rough = .70; }
  if (beak > .4) { v.base([.360, .300, .205]).mix([.200, .160, .110], sst(.35, .75, v.fbm(30, 5)) * .6).mix([.50, .44, .32], sst(1.13, 1.18, v.lz) * .4); v.mode = 'chitin'; v.rough = .42; v.pat = 0; }
  if (v.w('drum') > .3) v.mix(deep, .4); if (v.w('nostril') > .3) v.base(deep); { const lip = v.near('lip', .04, .115) * sst(.006, .002, abs(v.ly - .7865)); v.mix(deep, lip * .8); }
  const mo = v.mouth(); if (mo > .02) { v.mix([.27, .11, .10], mo * .9); if (mo > .5) { v.mode = 'skin'; v.rough = .35; v.pat = 0; } }
  if (v.w('lid') > .5) { v.mix(sk2, .45); v.mode = 'skin'; v.rough = .5; }
}
// ===============================================================================================================
// animation: a heavy four-beat walk, the shell hardly moves. g = how far everything is drawn in
// ===============================================================================================================
const G = { walk: 6, trot: 9, h: .62, rr: .5, lift: .070, stride: .74, bounce: .5, flex: 0, sway: .35, look: .9, tail: .6 };
function turtlePose(r, A, e) {
  const B = r.B, s = r.st, k = A.ak, pl = A.pull, ht = A.hit, d = A.die, fl = A.fl || 0, act = max(pl, ht), t = A.t, strike = e.state === 'strike';
  const gd = clamp(r.spring(clamp(e.guard || 0, 0, 1), 1.5, .95), 0, 1.02) * (1 - sst(0, .2, d)); let inn = gd, out = 0, dip = .345 * gd, pit = 0, jaw = .015, nk = 0, hdp = 0, roll = 0;
  if (gd < .5) {
    if (k === 'slam') { dip += -.085 * pl + .335 * ht; pit = -.14 * pl * (1 - ht) + .02 * ht; inn = max(inn, .45 * pl + .30 * ht); jaw += .12 * ht; }
    else if (k === 'cast' || k === 'roar' || k === 'summon' || k === 'breath' || k === 'rain') { dip += .05 * act; nk = -.55 * pl - .22 * ht; hdp = -.06 * pl - .16 * ht; out = .10 * pl + .12 * ht; jaw += .10 * pl + .46 * ht + .02 * sin(t * 30) * ht; pit = -.05 * pl; }
    else if (act > 0) { inn = max(inn, .62 * pl * (1 - ht)); out = .34 * ht; nk = -.10 * pl + .16 * ht; hdp = .05 * pl - .14 * ht; const o = e.state === 'windup' ? sst(.55, 1, A.wp) : strike ? 1 - sst(.62, .9, clamp(e.stT / (e.actDur || .2), 0, 1)) : 0; jaw += .55 * o; dip += .03 * pl; pit = -.03 * pl + .05 * ht; }
  }
  if (fl > 0) { inn = max(inn, .5 * fl); dip += .05 * fl; roll += .035 * fl; }
  const dead = sst(0, .34, d); if (d > 0) { inn = lerp(inn, 0, dead); out = lerp(out, .10, dead); }
  // trunk
  const ry = sin((s.ph || 0) * TAU) * .018 * (s.run || 0) * (1 - gd); r.rot(B.body, pit + dead * .035, 0, roll + ry + dead * .07 * (s.side || 1)); r.mov(B.body, 0, -dip * (1 - dead) - .335 * dead, 0);
  // neck and head: out in idle, the head weaves slowly; drawn in along its own axis
  const calm = (1 - inn) * (1 - act) * (1 - dead); r.mov(B.neck, 0, -.020 * inn, -.230 * inn + out * .30); r.mov(B.neck1, 0, -.055 * inn + .02 * out, -.130 * inn + out * .32); r.mov(B.head, 0, -.090 * inn, -.130 * inn + out * .45);
  r.rot(B.neck, nk * .55 + .10 * inn + calm * sin(t * .47) * .045 + dead * .34, calm * sin(t * .31) * .06, 0); r.rot(B.neck1, nk * .60 - .06 * inn + dead * .30, calm * sin(t * .31 - .6) * .08, 0); r.rot(B.head, hdp - nk * .85 - .02 * inn + calm * sin(t * .47 - .9) * .05 - dead * .50, calm * sin(t * .31 - 1.2) * .10, dead * .16 * (s.side || 1));
  A.look *= (1 - inn) * (1 - dead); AN.quad(r, A, e, G);
  r.rot(B.tail0, 0, 1.0 * gd, 0); r.rot(B.tail1, 0, .7 * gd, 0);
  // feet
  for (let i = 0; i < 4; i++) { const L = r.legs[i], S = L.side, f = L.front ? 1 : -1; let u = min(1, gd);
    if (u > 0) { L.tx = lerp(L.tx, S * (f > 0 ? .235 : .260), u); L.tz = lerp(L.tz, f > 0 ? .560 : -.560, u); L.ty = lerp(L.ty, f > 0 ? .115 : .110, u); L.lp = lerp(L.lp, f > 0 ? .55 : -.20, u); L.fp = L.lp; L.fy = -S * f * .35 * u; const z = 1 - .22 * u; r.mov(L.a, -S * .100 * u, .02 * u, -f * .150 * u); r.scl(L.b, z, z, z); r.scl(L.f, z, z, z); if (L.c >= 0) r.scl(L.c, z, z, z); r.scl(L.a, z, z, z); }
    if (k === 'slam' && gd < .5) { L.tx += S * .075 * ht; L.tz += f * .055 * ht; L.fy += S * f * .25 * ht; }
    if (dead > 0) { L.tx += S * .13 * dead; L.tz += f * .12 * dead; L.fy += S * f * .5 * dead; L.ty -= .008 * dead; }
  }
  if ((k === 'cast' || k === 'summon' || k === 'rain') && act > 0 && gd < .5) { const L = r.legs[(e.seed || 0) < .5 ? 1 : 3]; L.ty += .20 * pl * (1 - ht); L.tz += .10 * act; L.lp -= .25 * pl * (1 - ht); L.fp = L.lp; }      // a forefoot is lifted and stamped down
  r.rot(B.jaw, jaw * (1 - gd) + dead * .10 - .050, 0, 0);
  if (e.type === 'qz_moon_turtle') r.scl(B.stele, .001);
}
KIT.register('turtle', {
  tris: [18000, 5600, 1350], lodK: 1.6, prep: seams, resK: 1.83, furMax: .035, body: turtleBody, coat: turtleCoat, pose: turtlePose, mode: 'pebble', tipCol: [.50, .55, .28], tipAmt: .45, sheen: .2, strand: 1.2, furFreq: 15, wet: .16, relief: .55, aoR: .17, thinR: .03, lazy: true,
  keep: (x, y, z) => (z > .92 && y > .7 ? 2.2 : 0),
  // growth rings: the shell's texture coordinate u counts rings from the seam inwards (the ring rows of the 'scale' mode draw them per pixel)
  sculpt: function* (b, m) { let uv = null; Object.defineProperty(m, 'uv', { configurable: true, enumerable: true, get: () => uv, set(a) { uv = a; for (let i = 0; i < m.n; i++) { const y = m.pos[i * 3 + 1]; if (y < .5) continue; const x = m.pos[i * 3], z = m.pos[i * 3 + 2]; shellAt(x, y, z); const E = Q.e + .008 * (noise3(x * 11, y * 11, z * 11) - .5) * sst(0, .03, Q.e); a[i * 2] = (E < .13 ? E : .13 + .05 * (1 - Math.exp((.13 - E) / .05))) / (Q.id < 13 ? .0180 : .0150); a[i * 2 + 1] = 0; } } }); },
  // the shell is one stiff piece: neck and shoulders never pull at it
  skin: (x, y, z, w, B) => { if (y > .53 && w[B.neck] + w[B.neck1] + w[B.head] + w[B.scapL] + w[B.scapR] + w[B.humL] + w[B.humR] < .6 && abs(shellAt(x, y, z)) < .014) { w.fill(0); w[B.body] = 1; } },
  variants: { '': {}, qz_stele_turtle: {},
    qz_moon_turtle: { scale: 2.2, bare: 1, horn: [.175, .185, .215], horn2: [.120, .126, .150], areo: [.235, .250, .290], lichen: [.36, .40, .46], moss: [.150, .215, .175], moss2: [.24, .33, .27], seam: [.62, .74, .86], skin: [.245, .250, .265], skin2: [.165, .168, .185], pale: [.36, .37, .40], eye: { iris: [.62, .74, .86], glow: .5 } } }
});
