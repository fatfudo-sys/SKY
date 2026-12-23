// 75-i-mob-moth.js — 噬靈蛾 qz_spirit_moth on XX.mobKit (model 'moth'): a spirit-eating moth, 1.5 m across, body .55 m: furred thorax and abdomen, feathered
// antennae, coiled proboscis, four scaled wings with real veins, ragged margins and eye spots that glimmer weakly.
// e.lift (metres above the ground) as for the crane: the pose raises the body itself, less what e.air already lifts. Guide: docs/modules/mobkit.md (section 噬靈蛾).
const XX = window.XX, KIT = XX.mobKit; if (!KIT || !KIT.anim) return;
const { sst, clamp, norm3, cross3, spl } = KIT.math, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, hyp = Math.hypot, PI = Math.PI, TAU = PI * 2, as = Object.assign;
const lerp = (a, b, t) => a + (b - a) * t, fr = x => x - Math.floor(x), hash = i => fr(sin(i * 91.7 + 3.1) * 437.5), gs = (x, w) => Math.exp(-x * x / (w * w)), mix = (a, b, t) => { t = clamp(t, 0, 1); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
const GREY = [.470, .455, .425], ASH = [.330, .318, .305], BONE = [.720, .675, .580], TEAL = [.270, .430, .425], UMB = [.165, .150, .145], PALE = [.800, .770, .690], GLOW = [.420, .780, .720];
const Y0 = .205;                                     // height of the thorax when the moth sits on its feet

// ---- wings: a fan of veins from the root to the margin. u 0 = leading edge … 1 = trailing edge, v 0 = root … 1 = margin ----
const FW = { rib: 9, root: [[.062, .080], [.058, .040], [.055, -.055]], m: [[.700, .262], [.762, .190], [.735, .085], [.672, -.015], [.590, -.090], [.470, -.150], [.330, -.168], [.190, -.140]], bow: .050, y: 0, eye: [.44, .60, .052], b: ['fw0', 'fw1', 'fw2'], cut: [.38, .70] };
const HW = { rib: 8, root: [[.058, .000], [.055, -.050], [.045, -.125]], m: [[.470, -.055], [.532, -.135], [.530, -.240], [.470, -.335], [.385, -.405], [.290, -.470], [.200, -.420], [.105, -.330]], bow: .020, y: -.012, eye: [.42, .60, .062], b: ['hw0', 'hw1', 'hw1'], cut: [.50, .90] };
function wingPt(W, u, v, o, whole) {
  const r = spl(W.root, u * (W.root.length - 1)), m = spl(W.m, u * (W.m.length - 1)), q = fr(u * W.rib), nick = 1 - .030 * (1 - sin(q * PI)) - .055 * sst(.72, .95, hash(Math.floor(u * 23) + (W === HW ? 40 : 0))) * sin(fr(u * 23) * PI), kk = whole ? 1 : nick, x = r[0] + (m[0] - r[0]) * v * kk, z = r[1] + (m[1] - r[1]) * v * kk + W.bow * sin(PI * v) * (1 - u) * (1 - u);
  o[0] = x; o[1] = Y0 + .055 + W.y + .030 * sin(PI * min(1, v * 1.1)) * (1 - .5 * u) - .020 * v * v + .0045 * cos(u * W.rib * TAU) * sst(.1, .6, v); o[2] = z; return o;
}
// the place (u, v) of the wing under a point x, z (Newton steps from a guess)
function wingUV(W, x, z, uv) { const p = [0, 0, 0], a = [0, 0, 0], c = [0, 0, 0], e = .01; for (let i = 0; i < 6; i++) { wingPt(W, uv[0], uv[1], p, true); wingPt(W, uv[0] + e, uv[1], a, true); wingPt(W, uv[0], uv[1] + e, c, true); const A = (a[0] - p[0]) / e, B = (c[0] - p[0]) / e, C = (a[2] - p[2]) / e, D = (c[2] - p[2]) / e, k = A * D - B * C || 1e-6, dx = x - p[0], dz = z - p[2]; uv[0] = clamp(uv[0] + (dx * D - dz * B) / k, .02, .97); uv[1] = clamp(uv[1] + (A * dz - C * dx) / k, .02, .97); } return uv; }
function wingPaint(W, u, v, x, z, K, i) {
  const s = i * 8, n = KIT.math.fbm3(x * 7 + 5, z * 7, 3, 2), n2 = KIT.math.noise3(x * 46, z * 46, 7), zz = .022 * sin(u * W.rib * TAU) + (n - .5) * .07, w = v + zz, hw = W === HW; let c = mix(hw ? BONE : GREY, hw ? GREY : BONE, sst(.35, .7, n) * .75);
  c = mix(c, TEAL, sst(.66, .74, w) * sst(.93, .84, w) * (hw ? .75 : .62)); c = mix(c, ASH, sst(.30, .02, v) * .8); if (!hw) c = mix(c, ASH, sst(.16, .02, u) * .7);
  c = mix(c, UMB, gs(w - .30, .024) * .95 + gs(w - .375, .016) * .5); c = mix(c, PALE, gs(w - .338, .018) * .8);      // inner line
  c = mix(c, UMB, gs(w - .765, .022) * .95); c = mix(c, PALE, gs(w - .805, .018) * .80); c = mix(c, UMB, sst(.90, .97, v) * .75 * (.6 + .4 * sin(u * W.rib * TAU + 1)));      // outer line, margin
  const E = W.eye, d = hyp(u - E[0], (v - E[1]) * .8); c = mix(c, UMB, sst(.17, .10, d) * .5); const k = .86 + .28 * n2; for (let j = 0; j < 3; j++) { K[s + j] = c[j] * k; K[s + 3 + j] = c[j] * k * lerp(1, .80, v); }
  K[s + 6] = 0; K[s + 7] = .12 + .55 * sst(.55, 1, v);
}
function* wing(b, W) {
  const s = b.s, B = W.b.map(n => b._b(n)[0]), wt = v => v < W.cut[0] ? [B[0], B[1], sst(W.cut[0] - .24, W.cut[0] + .10, v) * .5] : v < W.cut[1] ? [B[0], B[1], .5 + .5 * sst(W.cut[0] - .10, W.cut[0] + .22, v)] : [B[1], B[2], sst(W.cut[1] - .12, W.cut[1] + .18, v)], p = [0, 0, 0], a = [0, 0, 0], c = [0, 0, 0];
  const h = b._h({ mode: 'fin', trans: .5, rough: .7, lod: 2, ao: false }), K = [], base = () => h.P.length / 3;
  const grid = function* (nu, nv, I) { const o = base(); for (let i = 0; i <= nu; i++) { if (i % 12 === 11) yield; for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, q = wt(v); wingPt(W, u, v, p); wingPt(W, min(1, u + .012), v, a); wingPt(W, max(0, u - .012), v, c); const e = [a[0] - c[0], a[1] - c[1], a[2] - c[2]]; wingPt(W, u, min(1, v + .02), a); wingPt(W, u, max(0, v - .02), c); const f = [a[0] - c[0], a[1] - c[1], a[2] - c[2]]; let N = norm3(cross3(f, e)); if (N[1] < 0) N = [-N[0], -N[1], -N[2]]; const T = norm3(f);
      h.P.push(p[0] * s, p[1], p[2]); h.N.push(N[0] * s, N[1], N[2]); h.T.push(T[0] * s, T[1], T[2]); h.C.push(v); h.U.push(u * W.rib, v); h.B.push(q[0], q[1], q[2]); wingPaint(W, u, v, p[0], p[2], K, base() - 1); } }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const x = o + i * (nv + 1) + j, y = x + nv + 1; if (s > 0) I.push(x, y + 1, y, x, x + 1, y + 1); else I.push(x, y, y + 1, x, y + 1, x + 1); } };
  yield* grid(W.rib * 5, 25, h.I); h.I1 = []; yield* grid(W.rib * 3, 9, h.I1); h.I2 = []; yield* grid(W.rib, 4, h.I2); h.K = K; yield;
  // veins stand up a little: thin ribs of chitin on the upper side
  for (let i = 0; i <= W.rib; i++) { const u = clamp(i / W.rib, .004, .996), P = []; for (let j = 0; j < 7; j++) { wingPt(W, u, .02 + .93 * j / 6, p); P.push([p[0], p[1] + .0015, p[2]]); } const th = i === 0 && W === FW ? .0085 : .0040; b.rod(W.b.slice(0, W === FW ? 3 : 2), P, [th, th * .72, th * .30], { mode: 'chitin', col: [.250, .232, .220], col2: [.330, .320, .300], rough: .55, sides: 4, seg: 9, lod: 0, ao: false }); }
  yield;
  // eye spot: rings of scales on both faces, bound to the wing like the sheet itself
  const E = W.eye, g = b._h({ mode: 'fin', trans: .3, rough: .55, lod: 1, ao: false }), G = [], RC = [[0, [.86, .93, .88], .55], [.16, [.86, .93, .88], .55], [.18, [.055, .070, .080], .10], [.44, [.070, .095, .105], .16], [.48, GLOW.map(x => x * .62), .60], [.62, GLOW.map(x => x * .50), .45], [.66, [.13, .11, .11], .04], [.80, [.15, .125, .12], 0], [.84, [.78, .70, .54], 0], [.96, [.60, .54, .43], 0], [1, [.26, .24, .22], 0]], na = 22;
  const C0 = [0, 0, 0], uv = [E[0], E[1]]; wingPt(W, E[0], E[1], C0, true);
  for (const f of [1, -1]) { const o = g.P.length / 3; for (let r = 0; r < RC.length; r++) for (let j = 0; j <= na; j++) { const an = j / na * TAU, R = RC[r][0] * E[2] * (1 + .05 * sin(an * 3 + 1)); uv[0] = E[0]; uv[1] = E[1]; wingUV(W, C0[0] + cos(an) * R * 1.12, C0[2] + sin(an) * R * .92, uv); wingPt(W, uv[0], uv[1], p, true); const q = wt(uv[1]); g.P.push(p[0] * s, p[1] + f * .0030, p[2]); g.N.push(0, f, 0); g.T.push(s, 0, 0); g.C.push(0); g.U.push(.5, .1); g.B.push(q[0], q[1], q[2]); const c = RC[r][1]; G.push(c[0], c[1], c[2], c[0], c[1], c[2], RC[r][2], .1); }
    for (let r = 0; r < RC.length - 1; r++) for (let j = 0; j < na; j++) { const x = o + r * (na + 1) + j, y = x + na + 1; if (s * f > 0) g.I.push(x, y + 1, y, x, x + 1, y + 1); else g.I.push(x, y, y + 1, x, y + 1, x + 1); } }
  g.o.ch = 1; g.K = G; g.I1 = g.I;
}
const LEG = [[.040, .150, .075, .20, .175], [.046, .145, .005, .225, .020], [.040, .150, -.070, .205, -.170]];      // hip x, y, z, foot x, z
function* mothBody(b) {
  b.bone('body', null, [0, Y0, 0], { flow: [0, -.15, -1] }); b.bone('ab0', 'body', [0, Y0 - .005, -.105], { flow: [0, -.1, -1] }); b.bone('ab1', 'ab0', [0, Y0 - .020, -.215], { flow: [0, -.15, -1] }); b.bone('ab2', 'ab1', [0, Y0 - .040, -.315], { flow: [0, -.2, -1] });
  b.bone('head', 'body', [0, Y0 + .012, .118], { flow: [0, .2, -1] }); for (let i = 0; i < 5; i++) b.bone('pr' + i, i ? 'pr' + (i - 1) : 'head', [0, Y0 - .030 - .018 * i, .195 + i * .056], { flow: [0, -.3, 1] });
  b.mirror(() => { b.bone('an0', 'head', [.022, Y0 + .045, .175], { flow: [.5, .3, 1] }); b.bone('an1', 'an0', [.105, Y0 + .095, .275], { flow: [.6, .1, 1] }); const q = Y0 + .055; b.bone('fw0', 'body', [.060, q, .030], { flow: [1, 0, 0] }); b.bone('fw1', 'fw0', [.290, q + .02, .040], { flow: [1, 0, 0] }); b.bone('fw2', 'fw1', [.500, q + .01, .050], { flow: [1, 0, 0] }); b.bone('hw0', 'body', [.055, q - .012, -.050], { flow: [1, 0, -.4] }); b.bone('hw1', 'hw0', [.250, q - .005, -.160], { flow: [1, 0, -.6] }); LEG.forEach((L, i) => b.bone('lg' + i, 'body', [L[0], L[1], L[2]], { flow: [0, -1, 0] })); });
  b.with({ res: .0125, k: .030 }, () => {
    b.ell('body', [0, Y0 + .004, .012], [.088, .088, .122], { tag: 'thorax' }); b.ell('body', [0, Y0 + .040, .045], [.066, .052, .070], { tag: 'thorax' }); b.ell('head', [0, Y0 + .008, .148], [.044, .042, .044], { tag: 'head', k: .016, res: .0085 }); b.ell('head', [0, Y0 - .014, .180], [.024, .024, .026], { tag: 'face', k: .012, res: .0075 });
    const A = [[0, Y0 + .000, -.09], [0, Y0 - .006, -.18], [0, Y0 - .022, -.27], [0, Y0 - .048, -.36], [0, Y0 - .066, -.41]]; b.tube(['body', 'ab0', 'ab1', 'ab2'], A, [.064, .076, .066, .044, .014], { tag: 'abd', seg: 12, k: .02, res: .0115 });
    b.mirror(() => { b.ell('body', [.052, Y0 + .052, .022], [.030, .022, .074], { tag: 'collar', k: .020, rot: [0, .2, 0] }); });
  });
  b.mirror(() => {
    b.ball('head', [.0365, Y0 + .012, .166], [.0215, .0245, .0235], { mode: 'chitin', col: [.045, .058, .062], col2: [.10, .16, .165], rough: .12, lod: 2, seg: 9, em: .35, ch: 1, ao: false });
    b.spike('head', [.012, Y0 - .026, .196], [.018, Y0 + .012, .232], .0085, { mode: 'hair', col: [.42, .40, .37], col2: [.62, .58, .50], pow: .5, seg: 3, sides: 5, lod: 0, ao: false });      // palps
    // comb antennae: a curved shaft with two rows of teeth, longest in the middle
    const SP = [[.022, Y0 + .045, .175], [.055, Y0 + .082, .225], [.105, Y0 + .098, .280], [.165, Y0 + .088, .335], [.225, Y0 + .060, .375]], n = 20; b.rod(['an0', 'an1'], SP, [.0052, .0044, .0034, .0022, .0008], { mode: 'chitin', col: [.34, .31, .27], col2: [.50, .46, .39], rough: .6, sides: 5, seg: 12, lod: 1, ao: false });
    for (let i = 0; i < n; i++) { const t = .10 + .88 * i / (n - 1), p = spl(SP, t * 4), q = spl(SP, min(1, t + .03) * 4), d = norm3([q[0] - p[0], q[1] - p[1], q[2] - p[2]]), S = norm3(cross3([0, 1, 0], d)), L = .056 * sin(PI * Math.pow(t, .62)) + .004, bn = t < .42 ? 'an0' : 'an1'; for (const k of [1, -1]) b.strip(bn, [p, [p[0] + S[0] * k * L * .55 + d[0] * L * .30, p[1] + S[1] * k * L * .55 - L * .06, p[2] + S[2] * k * L * .55 + d[2] * L * .30], [p[0] + S[0] * k * L + d[0] * L * .85, p[1] - L * .20, p[2] + S[2] * k * L + d[2] * L * .85]], [.0040, .0034, .0006], [0, 1, 0], { mode: 'leaf', col: [.36, .33, .29], col2: [.58, .53, .45], seg: 2, lod: 1, ao: false, rough: .7 }); }
    LEG.forEach((L, i) => { const f = [L[3], .006, L[4]], k = [L[3] * .80, .122, lerp(L[2], L[4], .62)]; b.rod('lg' + i, [[L[0] * .7, L[1], L[2]], k, [lerp(k[0], f[0], .7), .050, lerp(k[2], f[2], .7)], [f[0], f[1], f[2]], [f[0] + .012, .003, f[2] + (i < 2 ? .022 : -.022)]], [.0115, .0078, .0046, .0032, .0008], { mode: 'chitin', col: [.31, .29, .27], col2: [.20, .18, .17], rough: .8, sides: 6, seg: 12, lod: 1, ao: false }); });
  });
  const PP = []; for (let i = 0; i < 6; i++) PP.push([0, Y0 - .030 - .018 * i, .195 + i * .056]); b.rod(['pr0', 'pr1', 'pr2', 'pr3', 'pr4'], PP, [.0062, .0055, .0048, .0040, .0030, .0010], { mode: 'chitin', col: [.17, .13, .12], col2: [.42, .30, .26], rough: .3, sides: 6, seg: 24, lod: 1, ao: false });
  for (const W of [HW, FW]) for (const k of [1, -1]) { yield; b.s = k; b.sfx = k > 0 ? 'L' : 'R'; yield* wing(b, W); } b.s = 1; b.sfx = ''; yield;      // b.mirror by hand: a callback cannot yield
  // tufts: shoulder plumes over the wing roots and the brush at the end of the abdomen
  const hit = b.toSkin(), tuft = (bn, o, d, L, w, dir, i) => { const h = hit(o, d), p = h.p, n = h.n; b.strip(bn, [[p[0] - n[0] * .006, p[1] - n[1] * .006, p[2] - n[2] * .006], [p[0] + n[0] * L * .45 + dir[0] * L * .3, p[1] + n[1] * L * .45 + dir[1] * L * .3, p[2] + n[2] * L * .45 + dir[2] * L * .3], [p[0] + n[0] * L * .55 + dir[0] * L, p[1] + n[1] * L * .55 + dir[1] * L, p[2] + n[2] * L * .55 + dir[2] * L]], [w * .8, w, w * .1], cross3(n, dir), { mode: 'hair', col: hash(i) < .5 ? [.40, .38, .35] : [.55, .52, .45], col2: [.72, .68, .58], cup: .3, seg: 4, lod: 1, ao: false }); };
  for (let i = 0; i < 26; i++) { const a = (i % 2 ? 1 : -1) * (.25 + 1.0 * hash(i)), z = .10 - .20 * fr(i * .618); tuft('body', [0, Y0, z], [sin(a), cos(a), .15], .075 + .03 * hash(i + 5), .013, [sin(a) * .35, -.1, -.9], i); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; tuft('ab2', [0, Y0 - .055, -.36], [cos(a), sin(a), -.4], .060, .010, [cos(a) * .15, -.25, -.95], i + 40); }
}
const SIDE = ['L', 'R'].map(S => ({ an0: 'an0' + S, an1: 'an1' + S, fw0: 'fw0' + S, fw1: 'fw1' + S, fw2: 'fw2' + S, hw0: 'hw0' + S, hw1: 'hw1' + S, lg: ['lg0' + S, 'lg1' + S, 'lg2' + S] })), PRN = ['pr0', 'pr1', 'pr2', 'pr3', 'pr4'];      // bone names, ready made
KIT.register('moth', {
  tris: [6000, 1800, 700], resK: 1, furMax: .042, relief: .45, tipCol: [.86, .82, .72], tipAmt: .5, sheen: .5, strand: 1.0, furFreq: 30, wet: .0, aoR: .06, thinR: .012, scale: 1, lazy: true, lodK: 1.1, variants: { '': {} },
  body: mothBody,
  coat(v) {
    const n = v.fbm(16, 3), ab = v.w('abd'), hd = min(1, v.w('head') + v.w('face')), a = Math.atan2(v.x, v.y - Y0 + .02);
    v.base([.470, .450, .415]).mix([.62, .585, .505], sst(.35, .7, n) * .7).mix([.300, .285, .275], sst(.3, -.7, v.ny) * .6); v.fur = .030 + .010 * n; v.lean = .45; v.tip = .6; v.comb(v.nx * .5, -.1, -.8, .5);
    // dark bands and a pale crown on the thorax, rings on the abdomen
    if (ab > .2) { const q = fr((-v.z - .09) / .052 + .15 * (n - .5)), rg = sst(.55, .72, q) * sst(1, .9, q); v.base([.560, .530, .460]).mix([.235, .215, .205], rg * .85).mix([.330, .420, .405], sst(.35, .2, abs(a)) * .5 * (1 - rg)); v.fur = .026 - .014 * rg; v.lean = .62; } else { v.mix([.220, .200, .195], gs(v.z - .055 + .02 * n, .014) * .9 * (1 - hd)).mix([.300, .400, .390], v.w('collar') * .55).mix([.76, .72, .62], gs(v.z - .10, .018) * .8 * (1 - hd)); }
    if (hd > .3) { v.base([.500, .470, .420]).mix([.26, .24, .23], v.w('face') * .8); v.fur = .016 * (1 - .7 * v.w('face')); }
  },
  pose(r, A, e) {
    const B = r.B, s = r.st, t = A.t + (e.seed || 0) * 11, k = A.ak, pl = A.pull, ht = A.hit, d = A.die, fl = A.fl || 0, sd = s.side || 1, sc = s.fs || 1, dt = r.dt, live = 1 - sst(0, .12, d);
    const dash = k === 'dash' || k === 'leap', cast = k === 'cast' || k === 'breath' || k === 'roar' || k === 'summon' || k === 'rain' || k === 'sweep' || k === 'slam', bite = !dash && !cast, P = r.spring(pl * live, 3.2, .8), Q = r.spring(ht * live, 5, .8), up = max(0, e.lift || 0), f = clamp(r.spring(up > .25 && d <= 0 ? 1 : 0, 1.8, .9), 0, 1), fallen = sst(0, .44, d), dq = sst(.24, .42, d), rq = sst(.03, .34, d);
    // ---- wing beat: uneven strokes, short pauses; the body sinks and jumps against them ----
    const er = sin(t * 1.9) * sin(t * 1.13 + 1), hz = 3.1 * (1 + .30 * er + .5 * (cast ? P : 0) * .6 + .25 * (dash ? Q : 0)); s.fp = fr((s.fp || 0) + dt * hz * (d > 0 ? .6 : 1)); const ph = s.fp * TAU, am = f * (.88 + .22 * sin(t * 2.7 + 2)) * (1 - .55 * (dash ? Q : 0)) * (1 - .35 * (bite ? Q : 0)), st = sin(ph), lag = sin(ph - .85), hd = sin(ph - .45);
    const j1 = sin(t * 2.3) * .5 + sin(t * 3.7 + 1) * .3 + sin(t * 5.9 + 2) * .2, j2 = sin(t * 1.7 + 4) * .5 + sin(t * 4.3) * .3 + sin(t * 6.7) * .2, calm = f * (1 - .8 * max(P, Q)), y0 = max(0, up - (e.air || 0)) / sc * (1 - fallen);
    const spin = d > 0 ? sst(0, .5, d) * (1.1 + up) * 4.2 * sd : 0, sr = d > 0 ? .28 * sin(PI * min(1, d * 2.1)) * min(1, up) : 0, rest = 1 - f;
    const by = y0 + f * (.030 * -st * am + .075 * j2) * (d > 0 ? 1 - fallen : 1) + rest * (.004 * A.br - .010) * (1 - dq) - .088 * dq + (cast ? .16 * P + .05 * Q : 0) * f - (bite ? .06 * Q : 0) * f, pit = f * (-.30 + .05 * st) + (dash ? .22 * P + .55 * Q : bite ? -.18 * P + .42 * Q : -.34 * P - .10 * Q) * (.35 + .65 * f) + clamp(s.vz * .07, -.2, .35) * f + .5 * sin(PI * min(1, d * 2.2));
    r.rot(B.body, pit * live + fl * -.25, spin + r.spring(clamp(-s.turn * .12, -.4, .4), 2, .7) + calm * j1 * .16, calm * (j1 * .24) - fl * .3 * sd + rq * 2.78 * sd); r.mov(B.body, calm * j1 * .085 + sr * cos(spin), by, calm * j2 * .05 - sr * sin(spin) + (dash ? -.10 * P + .12 * Q : bite ? -.08 * P + .16 * Q : 0));
    r.scl(B.body, 1 + A.br * .012, 1 + A.br * .012, 1);
    // ---- wings: e = elevation of the root, middle and tip, sw = sweep back ----
    const roof = rest * (1 - dq) * live, op = rest * .5 * (1 + sin(t * .7)) * sst(.55, .75, fr(t / 9)), quiver = sin(t * 47) * .035 * (cast ? max(P, Q) : 0) + sin(t * 39) * .02 * rest * fl;
    for (let i = 0; i < 2; i++) {
      const q = i ? -1 : 1, S = SIDE[i], ro = roof * (1 - op); let e0 = f * (.16 + st * .92 * am), e1 = f * (.05 + lag * .34 * am), e2 = f * (.10 + lag * .30 * am), h0 = f * (.10 + hd * .78 * am), h1 = f * (.06 + sin(ph - 1.2) * .30 * am), sf = -.10 * f, sh = -.08 * f, tw = -cos(ph) * .32 * am * f;
      if (dash) { e0 = lerp(e0, .75, P * (1 - Q)); e1 = lerp(e1, .20, P * (1 - Q)); h0 = lerp(h0, .55, P * (1 - Q)); sf += .15 * P + .75 * Q; sh += .10 * P + .55 * Q; e0 = lerp(e0, .12, Q * .7); }
      if (cast) { const a = max(P, Q); e0 = lerp(e0, .32 + .10 * st, a * .8); e1 = lerp(e1, .12, a * .7); h0 = lerp(h0, .10 + .06 * st, a * .8); sf -= .12 * a; sh -= .05 * a; }
      if (bite) { e0 = lerp(e0, .80, Q * .45); sf += .12 * Q; }
      e0 += ro * -.27 + rest * (1 - ro) * .03; e1 += ro * -.07; h0 += ro * -.20; sf += ro * 1.02; sh += ro * .50;      // at rest: roofed over the back, or opened flat to show the eyes
      if (d > 0) { const c = sst(.02, .26, d), w = q * sd > 0 ? 1 : .55; e0 = lerp(e0, .30 * w + .12 * sin(t * 21) * (1 - dq), c); e1 = lerp(e1, .55 * w, c); e2 = lerp(e2, -.9, c); h0 = lerp(h0, .25 * w, c); h1 = lerp(h1, .5, c); sf += lerp(1.05, .35, dq) * c; sh += lerp(.6, .3, dq) * c; tw += .5 * c * w; if (dq > 0) { const z = q * sd * .36; e0 = lerp(e0, z, dq); e1 = lerp(e1, -.10, dq); e2 = lerp(e2, -.45 * w, dq); h0 = lerp(h0, z + .02, dq); h1 = lerp(h1, -.12, dq); tw *= 1 - dq;  } }
      e0 += quiver; h0 -= quiver; r.rot(B[S.fw0], tw, q * sf, q * e0); r.rot(B[S.fw1], tw * .5, 0, q * e1); r.rot(B[S.fw2], tw * .4, 0, q * e2); r.rot(B[S.hw0], tw * .7, q * sh, q * h0); r.rot(B[S.hw1], tw * .4, 0, q * h1);
      const an = r.spring(-s.vz * .04 * f - Q * .25 + fl * .5, 3, .3); r.rot(B[S.an0], .10 * sin(t * 2.1 + q) + an + .35 * dq, q * (-.10 * sin(t * 1.3) + .25 * P), 0); r.rot(B[S.an1], .16 * sin(t * 2.1 + q - .9) + an * .8, q * .12 * sin(t * 1.7), 0);
      for (let j = 0; j < 3; j++) { const L = B[S.lg[j]], dr = f * (1 - (bite ? Q * .6 : 0)); r.rot(L, (j === 0 ? .75 : j === 1 ? -.35 : -.85) * dr + .10 * sin(t * 3 + j * 2 + q) * f + (bite && j < 2 ? -.55 * Q : 0), q * (j === 0 ? -.3 : .2) * dr, q * (-.75 * dr + 1.1 * dq * (j === 1 ? .7 : .9)) + .02 * sin(t * 1.1 + j) * rest); }
    }
    // ---- abdomen, head, proboscis ----
    const ab = f * (.16 + .10 * st * am) + (dash ? -.15 * Q : 0) + (bite ? .30 * Q : 0) + (cast ? .20 * P : 0) + dq * -.35; r.rot(B.ab0, -ab * .5 + .02 * A.br, 0, j1 * .06 * f); r.rot(B.ab1, -ab * .7 + .02 * A.br, j1 * .08 * f, 0); r.rot(B.ab2, -ab * .8, j2 * .10 * f, 0);
    const ly = A.look > 0 ? clamp(A.lookYaw, -.7, .7) * A.look : sin(t * .5) * .25; r.rot(B.head, -pit * .45 * live + (bite ? .10 * P : 0) + .25 * dq, ly * .7 * live, 0);
    const un = r.spring(clamp(bite ? P * .35 + Q * 1.1 : .06 + .05 * sin(t * .8), 0, 1) * live + .3 * dq, 3.5, .7), co = 1 - clamp(un, 0, 1); for (let i = 0; i < 5; i++) r.rot(B[PRN[i]], co * (i ? 1.62 : .95) - (i ? 0 : .28 * un) + (i === 4 ? .5 * un : .06 * un) + (bite ? .10 * Q * sin(t * 26 - i) : 0), 0, 0);
    s.mothY = by; KIT.glow(s, clamp(.80 + .14 * sin(t * 1.3) + .55 * (cast ? max(P, Q) : 0) + .40 * (bite ? Q : 0) + .25 * f * .5, 0, 1) * (1 - .8 * fallen), 0, 0); s.dust = cast ? max(P * .7, Q) * live : f * .12 * live;
  },
  // scales shed from the wings: always the same few flakes, each on its own loop; more of them while it casts
  fx(e, A, g) {
    const s = e._mk, k = s ? s.dust || 0 : 0; if (!(k > .05) || A.die > .3) return; const sc = s.fs || 1, y0 = (s.mothY || 0) + .25, n = k > .4 ? 22 : 5, t = A.t;
    for (let i = 0; i < n; i++) { const p = fr(t * (.34 + .12 * hash(i)) + hash(i + 30)), c = Math.floor(t * (.34 + .12 * hash(i)) + hash(i + 30)), a = hash(i * 7 + c * 3) * TAU, R = .18 + .60 * hash(i + c * 5), w = .10 * sin(t * 3 + i * 2) * p, q = (.0075 + .006 * hash(i + 9)) * sc * sin(PI * min(1, p * 1.1 + .05)); g.gatR(g.BOX, (sin(a) * R + w) * sc, (y0 - p * (.55 + .5 * hash(i + 2))) * sc, (cos(a) * R * .55 - .05 + w * .6) * sc, t * 2 + i, i, t * 3 + i, q, q * .12, q * .75, i & 1 ? GLOW : PALE, .55 + .5 * k, .35 + .5 * k); }
  }
});
