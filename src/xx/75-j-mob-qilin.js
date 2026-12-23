// 75-j-mob-qilin.js — 紫霄雷麟 qz_thunder_qilin on XX.mobKit (model 'qilin'): the adult thunder qilin, 2.6 m at the withers, 4.5 m from nose to tail tuft.
// A heavy deer-horse frame with a lion's chest; overlapping violet-bronze scales on back and flanks that break into fur at chest, elbows and hocks; cloven hooves,
// a mane and tail tuft like a storm cloud, swept-back branching antlers, whiskers and beard. Legs, hooves, antlers and most of the animation come from KIT.hoofed (75-h).
// e.charge 0..1 fills the antler veins, e.phase 2 lights the seams between the scales, 3 the mane and the tail from inside. variants.qz_thunder_cub = 紫霄幼麟.
// Guide: docs/modules/mobkit.md (section 紫霄雷麟).
const XX = window.XX, KIT = XX.mobKit; if (!KIT || !KIT.hoofed) return;
const { sst, clamp, norm3, cross3, spl } = KIT.math, HO = KIT.hoofed, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, hyp = Math.hypot, PI = Math.PI, TAU = PI * 2, as = Object.assign;
const lerp = (a, b, t) => a + (b - a) * t, fr = x => x - Math.floor(x), hash = i => fr(sin(i * 91.7 + 3.1) * 437.5), gs = (x, w) => Math.exp(-x * x / (w * w)), mid = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const QL = {
  body: [0, 2.040, -.10], hips: [0, 2.200, -1.000], chest: [0, 2.050, .520], neck: [0, 2.420, .820], neck1: [0, 2.920, 1.120], head: [0, 3.390, 1.380], jaw: [0, 3.250, 1.470], ear: [.150, 3.540, 1.380],
  scap: [.140, 2.420, .500], hum: [.255, 1.800, .860], rad: [.285, 1.500, .510], mc: [.262, .850, .575], pawF: [.258, .245, .600],
  fem: [.215, 2.090, -1.050], tib: [.295, 1.530, -.700], mt: [.262, 1.020, -1.350], pawH: [.258, .245, -1.235], tail: [[0, 2.360, -1.400], [0, 2.330, -1.700], [0, 2.080, -1.960], [0, 1.720, -2.060], [0, 1.420, -2.180], [0, 1.260, -2.400]], tails: 5
};
// axis of the scale rows: from the tail root over the back and up the neck, u in rows towards the tail, v in scales from the spine down
const AX = [], ROW = .082, WID = .094; { const P = [[2.28, -1.45], [2.14, -.95], [2.04, -.30], [2.04, .30], [2.28, .70], [2.66, .98], [3.04, 1.20], [3.42, 1.44]], n = 40; let s = 0; for (let i = 0; i <= n; i++) { const t = i / n * (P.length - 1), y = spl(P.map(p => p[0]), t), z = spl(P.map(p => p[1]), t); if (i) s += hyp(y - AX[i - 1].y, z - AX[i - 1].z); AX.push({ y, z, s, r: 0, ty: 0, tz: 0 }); } for (let i = 0; i <= n; i++) { const a = AX[max(0, i - 1)], b = AX[min(n, i + 1)], l = hyp(b.y - a.y, b.z - a.z); AX[i].ty = (b.y - a.y) / l; AX[i].tz = (b.z - a.z) / l; AX[i].r = lerp(.42, .24, sst(2.4, 3.2, AX[i].y)); } }
const SMAX = AX[AX.length - 1].s;
function uvOf(x, y, z, uv, o) {
  let b = 0, bd = 1e9; for (let i = 0; i < AX.length; i++) { const d = (y - AX[i].y) * (y - AX[i].y) + (z - AX[i].z) * (z - AX[i].z); if (d < bd) { bd = d; b = i; } }
  const a = AX[b], dy = y - a.y, dz = z - a.z, al = dy * a.ty + dz * a.tz, up = dy * a.tz - dz * a.ty, s = a.s + clamp(al, -.2, .2), ax = abs(x), v = up > 0 ? Math.atan2(ax, up) * a.r : a.r * PI / 2 - up; uv[o] = (SMAX - s) / ROW; uv[o + 1] = (x < 0 ? -v : v) / WID;
}
const QA = { q: 1.85, tip: [.60, .54, .66], pts: [[.082, 3.560, 1.440], [.150, 3.740, 1.300], [.262, 3.905, 1.040], [.372, 4.060, .760], [.440, 4.270, .560], [.420, 4.500, .480]], r: [.0330, .0275, .0235, .0205, .0165, .0085], tines: [
  { at: .10, r: .0190, pts: [[.040, .080, .110], [.085, .200, .190], [.090, .340, .215]] }, { at: .32, r: .0175, pts: [[.050, .110, .040], [.105, .250, .060], [.125, .420, .030]] }, { at: .55, r: .0170, pts: [[-.020, .120, -.020], [-.050, .270, -.030], [-.060, .440, -.070]] },
  { at: .70, r: .0150, pts: [[.080, .060, -.080], [.170, .150, -.140], [.215, .290, -.180]] }, { at: .86, r: .0130, pts: [[-.060, .080, -.040], [-.130, .190, -.080], [-.160, .330, -.110]] } ] };
const QTIP = []; for (const s of [1, -1]) { const l = QA.pts[QA.pts.length - 1]; QTIP.push([s * l[0], l[1], l[2]]); for (const T of QA.tines) { const o = spl(QA.pts, T.at * (QA.pts.length - 1)), p = T.pts[T.pts.length - 1]; QTIP.push([s * (o[0] + p[0]), o[1] + p[1], o[2] + p[2]]); } }
const CLOUD = [[.385, .370, .455], [.500, .485, .565], [.275, .255, .345]], CLOUD2 = [[.660, .645, .720], [.800, .790, .840], [.500, .480, .575]];

function* qilinBody(b) {
  KIT.quadBones(b, QL); b.bone('horn', 'head', [0, 3.540, 1.430], {}); b.bone('mn0', 'neck1', [0, 3.150, 1.180], { flow: [0, -.6, -1] }); b.bone('mn1', 'neck', [0, 2.720, .880], { flow: [0, -.6, -1] }); b.bone('mn2', 'chest', [0, 2.480, .480], { flow: [0, -.6, -1] });
  b.mirror(() => { b.bone('wh0', 'head', [.085, 3.200, 2.010], {}); b.bone('wh1', 'wh0', [.250, 3.170, 2.030], {}); b.bone('wh2', 'wh1', [.400, 3.040, 1.900], {}); });
  b.with({ res: .044, k: .13 }, () => {
    b.ell('chest', [0, 1.980, .280], [.425, .585, .750], { rot: [.08, 0, 0], tag: 'trunk' }); b.ell('chest', [0, 1.960, .770], [.365, .500, .360], { rot: [-.40, 0, 0], tag: 'brisket' }); b.cap(['body', 'hips'], [0, 2.020, -.10], [0, 2.120, -.800], .450, .350, { flat: [[1, 0, 0], .87], tag: 'trunk' }); b.cap(['chest', 'hips'], [0, 2.480, .380], [0, 2.410, -.960], .105, .125, { tag: 'trunk' }); b.ell('hips', [0, 2.150, -1.110], [.345, .350, .355], { rot: [-.25, 0, 0], tag: 'rump' });
    b.cap(['chest', 'neck'], [0, 2.220, .500], [0, 2.600, .880], .450, .345, { flat: [[1, 0, 0], .80], tag: 'neck' }); b.cap(['neck', 'neck1'], [0, 2.560, .860], [0, 2.990, 1.140], .350, .262, { flat: [[1, 0, 0], .80], tag: 'neck' }); b.cap(['neck1', 'head'], [0, 2.950, 1.120], [0, 3.340, 1.390], .240, .175, { flat: [[1, 0, 0], .84], tag: 'neck', k: .10 });
    b.tube('tail', QL.tail, [.105, .088, .066, .050, .036, .012], { tag: 'tail', res: .034, k: .07 });
  });
  b.mirror(() => {
    b.with({ res: .040, k: .10 }, () => b.ell('chest', [.150, 1.800, .930], [.155, .240, .150], { rot: [-.2, .2, 0], tag: 'brisket' }));
    limbs(b); const HF = { col: [.105, .090, .100], col2: [.260, .220, .200], rough: .34 }; HO.hoof(b, 'pawF', QL.pawF, 2.42, HF); HO.hoof(b, 'pawH', QL.pawH, 2.42, HF);
  });
  yield;
  // ---- head: broad brow, straight bridge with a line of scutes, deep square muzzle with flared nostrils, heavy cheeks ----
  b.with({ res: .0225, k: .060, tag: 'head' }, () => {
    b.ell('head', [0, 3.450, 1.470], [.168, .158, .205], { rot: [.30, 0, 0], k: .07 }); b.cap('head', [0, 3.385, 1.600], [0, 3.205, 1.930], .142, .108, { flat: [[1, 0, 0], .90], tag: 'muz' }); b.cap('head', [0, 3.500, 1.590], [0, 3.300, 1.955], .062, .058, { tag: 'bridge', k: .05 }); b.ell('head', [0, 3.212, 1.975], [.108, .086, .070], { rot: [.45, 0, 0], k: .045, tag: 'nose', res: .017 });
    b.cap('jaw', [0, 3.200, 1.500], [0, 3.040, 1.880], .104, .060, { tag: 'jaw', k: .03, flat: [[1, 0, 0], 1.02] }); b.ell('jaw', [0, 3.036, 1.905], [.066, .046, .054], { tag: 'jaw', k: .03 });
  });
  b.mirror(() => {
    b.with({ res: .0200, k: .045, tag: 'head' }, () => {
      b.ell('head', [.108, 3.290, 1.500], [.068, .135, .150], { rot: [.4, 0, 0], tag: 'cheek' }); b.cap('head', [.074, 3.462, 1.708], [.160, 3.505, 1.530], .034, .046, { tag: 'brow', k: .055, res: .015 }); b.cap('head', [.142, 3.365, 1.590], [.098, 3.255, 1.790], .036, .024, { k: .050, tag: 'cheek' }); b.cap('head', [.064, 3.180, 1.740], [.060, 3.118, 1.940], .044, .042, { tag: 'lip', k: .035, res: .015 });
      b.cap('head', [.060, 3.530, 1.445], [.084, 3.585, 1.430], .062, .052, { tag: 'ped', k: .03 }); b.ell('head', [.080, 3.235, 1.972], [.036, .048, .042], { rot: [.4, .3, -.3], tag: 'nose', k: .025, res: .013 });
    });
    b.lidEye('head', [.1220, 3.4250, 1.6320], .0370, [.80, .06, .60], { gaze: [.60, -.02, .80], open: [.0450, .0150], tilt: -.46, lid: .0085, iris: [.58, .36, .12], sclera: [.10, .075, .09], irisR: .90, pupil: .10, glow: .12, lidCol: [.10, .08, .11], res: .0105 });
    b.ell('head', [.086, 3.240, 2.010], [.017, .030, .040], { cut: true, k: .010, res: .0095, tag: 'nostril', rot: [.55, .55, -.45] });
    b.group(.030, () => b.with({ res: .0160, tag: 'ear' }, () => { b.cap('ear', [.135, 3.525, 1.385], [.270, 3.580, 1.280], .044, .058, { flat: [[-.10, .50, .86], .40], k: .022 }); b.cap('ear', [.270, 3.580, 1.280], [.405, 3.600, 1.180], .058, .010, { flat: [[-.10, .50, .86], .36], k: .026, bulge: .008 }); b.cap('ear', [.185, 3.560, 1.375], [.360, 3.608, 1.232], .040, .012, { flat: [[-.10, .50, .86], .55], cut: true, k: .010, bulge: .010, tag: 'earIn' }); }));
    b.point('horn', [.082, 3.560, 1.440]); b.point('hock', QL.mt); b.point('elbow', [QL.rad[0], QL.rad[1] + .05, QL.rad[2] - .10]); b.point('fet', QL.pawF); b.point('fet', QL.pawH);
    HO.antler(b, 'horn', QA, { col: [.150, .122, .150], col2: [.235, .195, .225], sides: 8 }, { col: [.62, .55, .88], col2: [.82, .78, 1] }); b.lathe('horn', [.0840, 3.570, 1.4340], [[.050, -.022], [.076, -.010], [.080, .012], [.052, .030]], { mode: 'bone', col: [.19, .155, .175], rot: [-.55, 0, -.32], sides: 14, rough: .6, lod: 1, ao: false });
    // long whiskers, fangs
    b.rod(['wh0', 'wh1', 'wh2'], [[.080, 3.205, 2.005], [.160, 3.215, 2.055], [.260, 3.165, 2.030], [.350, 3.080, 1.950], [.420, 3.020, 1.830], [.470, 3.040, 1.680]], [.0150, .0120, .0095, .0072, .0045, .0010], { mode: 'skin', col: [.46, .40, .48], col2: [.86, .82, .90], rough: .35, sides: 5, seg: 14, lod: 1, ao: false });
    b.spike('head', [.066, 3.125, 1.905], [.074, 3.035, 1.922], .0160, { col: [.72, .69, .62], col2: [.92, .90, .84], rough: .2, seg: 5, sides: 7, lod: 1, bend: [.008, 0, .010] }); b.spike('jaw', [.052, 3.060, 1.880], [.060, 3.125, 1.890], .0125, { col: [.72, .69, .62], col2: [.92, .90, .84], rough: .2, seg: 4, sides: 6, lod: 0, bend: [.006, 0, .008] });
  });
  b.mouth('jaw', [.100, 3.172, 1.690], [.080, 3.092, 1.975], { gap: .0045, res: .0150, seg: 4 });
  // ---- mane, beard, ridge, tufts ----
  yield; const hit = b.toSkin();
  for (let i = 0; i < 7; i++) { const u = i / 6, h = hit([0, lerp(3.47, 3.24, u), lerp(1.58, 1.93, u)], [0, .88, .48]), w = lerp(.040, .022, sin(u * 1.4)), p = h.p; b.spike('head', [0, p[1] - .010, p[2] + .012], [0, p[1] + .052 - .020 * u, p[2] - .085 + .018 * u], w, { mode: 'plate', col: [.300, .245, .270], col2: [.600, .490, .420], rough: .32, metal: .35, flat: [norm3([0, .85, .5]), .34], pow: .55, seg: 5, sides: 8, lod: 1, ao: false }); }      // scutes on the bridge of the nose
  const T3 = i => { const c = i % 3; return { mode: 'hair', col: CLOUD[c], col2: CLOUD2[c], em: .55, emTip: -1, ch: 3, trans: .35 }; };
  // crest: billowing locks thrown to both sides, long at the withers
  for (let i = 0; i < 190; i++) { if (i % 24 === 23) yield;
    const u = fr(i * .618 + .1), y = lerp(2.50, 3.50, u), z = lerp(.44, 1.300, Math.pow(u, .92)), a = (i % 2 ? 1 : -1) * (.05 + 1.02 * Math.pow(fr(i * .7549), 1.2)), c = [0, y - .06, z + .10], h = hit(c, [sin(a), cos(a) * .80, cos(a) * -.60]), L = lerp(.62, .36, u) * (.75 + .5 * hash(i)), bn = u > .72 ? ['neck1', 'mn0'] : u > .30 ? ['neck', 'mn1'] : ['chest', 'mn2'];
    cloud(b, bn, h.p, h.n, norm3([sin(a) * .55, -.15 - .95 * hash(i + 21) * (.4 + .6 * abs(sin(a))), -.45 - .60 * hash(i + 33)]), L * 1.08, .030 + .016 * hash(i + 3), T3(i * 7 + 1), i);
  }
  for (let i = 0; i < 26; i++) { if (i % 24 === 23) yield; const a = (i - 12.5) * .105, h = hit([0, 3.46, 1.44], [sin(a), 1.0 * cos(a), -.25 - .2 * hash(i)]); cloud(b, ['head', 'head', 'mn0'], h.p, h.n, norm3([sin(a) * .8, .10, -1]), .34 + .16 * hash(i), .024, T3(i * 5), i); }      // forelock between the antlers, laid back
  // chest and throat: thick fur hanging in points
  for (let i = 0; i < 120; i++) { if (i % 24 === 23) yield; const u = fr(i * .618), a = (i % 2 ? 1 : -1) * (.04 + 1.20 * fr(i * .7549 + .2)), h = hit(u < .5 ? mid([0, 1.98, .66], [0, 2.44, .80], u * 2) : mid([0, 2.44, .80], [0, 3.10, 1.22], u * 2 - 1), [sin(a), cos(a) * -.42, cos(a) * .90]), L = lerp(.46, .26, u) * (.8 + .4 * hash(i)); HO.mane(b, u < .40 ? 'chest' : u < .72 ? 'neck' : 'neck1', h.p, h.n, [0, -.97, -.20], L * 1.1, .026 + .013 * hash(i + 3), as(T3(i * 3 + 2), { lift: .30, em: .40, cup: 0, seg: 4, lod: i % 5 < 2 ? 0 : 1 })); }
  for (let i = 0; i < 18; i++) { const u = fr(i * .618), s = i % 2 ? 1 : -1, x = s * .062 * fr(i * .7549), h = hit([x, 3.08, lerp(1.62, 1.92, u)], [x * 3, -1, .1]); HO.mane(b, 'jaw', h.p, h.n, [x * 1.5, -.80, -.45], .20 + .16 * u * hash(i + 2) + .06 * hash(i), .026, as(T3(i), { lift: .10, em: .40 })); }      // beard
  b.mirror(k => { for (let i = 0; i < 7; i++) { const h = hit([k * .09, 3.24 + .035 * i, 1.46 - .02 * i], [k, -.20 + .02 * i, -.55]); HO.mane(b, 'head', h.p, h.n, [.35 * k, -.40, -.85], .22 + .08 * hash(i), .034, as(T3(i + 1), { lift: .22 })); } });      // cheek ruff
  for (let i = 0; i < 24; i++) { const u = i / 23, h = hit([(i % 3 - 1) * .03, 2.30, lerp(.38, -1.36, u)], [(i % 3 - 1) * .1, 1, 0]); HO.mane(b, u < .3 ? 'chest' : u < .62 ? 'body' : 'hips', h.p, h.n, [(i % 3 - 1) * .16, .05, -1], lerp(.36, .26, u), .052, as(T3(i), { lift: .13 })); }      // ridge along the back
  // tail: a storm cloud from the middle on
  for (let i = 0; i < 104; i++) { if (i % 24 === 23) yield; const t = i / 103, k = lerp(.32, .96, t), p = spl(QL.tail, k * 5), q = spl(QL.tail, min(1, k + .03) * 5), d = norm3([q[0] - p[0], q[1] - p[1], q[2] - p[2]]), a = i * 2.4, S = norm3(cross3([1, 0, 0], d)), n = [cos(a), S[1] * sin(a), S[2] * sin(a)], j = min(4, Math.floor(k * 5)), j2 = min(4, j + 1), rr = lerp(.05, .02, t); cloud(b, ['tail' + j, 'tail' + j2], [p[0] + n[0] * rr, p[1] + n[1] * rr, p[2] + n[2] * rr], n, norm3([d[0] + n[0] * .25, d[1] + n[1] * .25, d[2] + n[2] * .25]), lerp(.34, .52, sin(PI * min(1, t * 1.1))) * (.8 + .4 * hash(i)), .030 + .014 * hash(i + 1), T3(i * 11 + 3), i); }
  // feathering at elbows, hocks and fetlocks
  yield;
  b.mirror(k => { const L = QL, set = (bn, o, dir, n, l, w, dr) => { for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * .5, h = hit([(o[0] + (hash(i) - .5) * .02) * k, o[1] + .10 * (hash(i + 4) - .3), o[2]], [(dir[0] + sin(a) * .9) * k, dir[1], dir[2]]); if (abs(h.p[2] - o[2]) > .25) continue; HO.mane(b, bn, h.p, h.n, [dr[0] * k, dr[1], dr[2]], l * (.8 + .4 * hash(i + 2)), w, as(T3(i * 3 + 1), { lift: .22, em: 0 })); } };
    set('hum', [L.rad[0], L.rad[1] - .02, L.rad[2] - .02], [.2, .1, -1], 9, .30, .026, [.05, -.62, -.70]); set('mt', [L.mt[0], L.mt[1] + .02, L.mt[2]], [.1, .1, -1], 9, .30, .025, [.02, -.66, -.66]); set('pawF', [L.pawF[0], L.pawF[1], L.pawF[2]], [0, 0, -1], 6, .16, .022, [.02, -.80, -.55]); set('pawH', [L.pawH[0], L.pawH[1], L.pawH[2]], [0, 0, -1], 6, .16, .022, [.02, -.80, -.55]); });
}
const limbs = b => HO.limbs(b, QL, 2.50, { fet: 1.08 });
// a billowing lock: leaves the skin, swells outwards and curls up at the end
function cloud(b, bones, p, n, dir, L, w, o, i) {
  const sw = (hash(i + 11) - .5) * .5, side = norm3(cross3(dir, n)), cu = .10 + .16 * hash(i + 5), at = (a, c, g, s) => [p[0] + dir[0] * L * a + n[0] * L * c + side[0] * L * s, p[1] + dir[1] * L * a + n[1] * L * c + side[1] * L * s + L * g, p[2] + dir[2] * L * a + n[2] * L * c + side[2] * L * s];
  b.strip(bones, [at(-.06, -.04, 0, 0), at(.22, .20, .02, sw * .2), at(.50, .26, -.03, sw * .6), at(.78, .20, -.02, sw * .9), at(1, .18, cu, sw * .7)], [w * .60, w, w * 1.05, w * .72, w * .06], side, as({ mode: 'hair', cup: 0, seg: 5, lod: i % 5 < 2 ? 0 : 1, ao: false, rough: .6 }, o));
}
const sm = (a, b, x) => sst(a, b, x);
const SIDE = ['L', 'R'].map(S => ({ wh0: 'wh0' + S, wh1: 'wh1' + S, wh2: 'wh2' + S }));      // bone names, ready made
KIT.register('qilin', {
  tris: [13500, 3600, 1700], resK: 1.6, furMax: .11, relief: .85, tipCol: [.70, .67, .76], tipAmt: .40, sheen: .8, strand: 1.05, furFreq: 15, wet: .30, aoR: .22, thinR: .035, scale: 1, lazy: true, lodK: 1.6, tailR: .06,
  variants: { '': {}, qz_thunder_cub: { scale: .36 } },
  body: qilinBody, uvOf,
  coat(v) {
    const x = v.x, y = v.y, z = v.z, ax = abs(x), leg = max(v.w('leg'), v.w('fet')), hd = min(1, v.w('head') + v.w('muz') + v.w('bridge') + v.w('jaw') + v.w('nose') + v.w('cheek') + v.w('brow') + v.w('lip') + v.w('ped')), ear = min(1, v.w('ear') + v.w('earIn')), nk = v.w('neck'), br = v.w('brisket'), n = v.fbm(3.2, 3), n2 = v.fbm(11, 7), ny = v.ny;
    // scales: violet back, bronze lights on the flank, plates of dull bronze under the belly
    v.mode = 'scale'; v.rough = .36; v.metal = .38; v.base([.315, .258, .420]).mix([.455, .372, .455], sm(.5, -.15, ny + (n - .5) * .5)).mix([.620, .490, .410], sm(.42, .66, n + .22 * (1 - abs(ny)) - .10) * .65).mix([.180, .155, .235], sm(.45, .95, ny + (n2 - .5) * .3) * .7);
    v.r2 = .74; v.g2 = .62; v.b2 = 1; v.pat = 0; v.em = .60; v.ch = 2; const by = sm(-.42, -.72, ny) * (1 - leg) * sm(-1.02, -.80, z) * sm(1.75, 1.60, y); if (by > .02) { v.mark([.470, .390, .370], by); if (by > .45) { v.em = 0; } }
    // where hair takes over: chest, throat, elbows, hocks, the whole lower leg, the tail
    const fz = sm(.52, .74, z - .20 * abs(sin(y * 9 + x * 5)) * .3 + (n2 - .5) * .22 + .30 * sm(2.3, 1.8, y) * 0) * sm(-.10, .45, v.nz * .8 - ny * .35 + .15 * nk) , th = nk * sm(-.10, .45, v.nz - ny * .55 + (n2 - .5) * .5), cr = nk * sm(.05, .45, ny * .8 - v.nz * .6 + (n2 - .5) * .3), F = clamp(max(cr, br * sm(.62, .84, z + (n2 - .5) * .2), fz * (1 - hd), th, sm(.35, .62, leg + (n2 - .5) * .35), v.near('elbow', .11, .23), v.near('hock', .13, .27), v.w('tail') * sm(-1.46, -1.66, z), sm(1.72, 1.56, y + (n2 - .5) * .12) * v.w('thigh')), 0, 1);
    if (F > .04) { const cl = [.350, .325, .415], dk = [.205, .185, .255]; if (F > .5) { v.mode = 'fur'; v.metal = 0; v.rough = .8; v.em = .28 * (1 - leg); v.ch = 3; v.pat = 0; v.r2 = v.r; v.base(cl).mix([.480, .455, .545], sm(.45, .75, n) * .6).mix(dk, sm(.55, .25, n) * .6); v.mix(dk, max(leg * .55, cr * .8)).mix([.38, .335, .355], leg * sm(.0, -.7, v.nx * v.side) * .5); } v.fur = lerp(.030, .085, max(br, th, fz)) * sm(.10, .75, F); v.fur = lerp(v.fur, .020 * sm(.1, .7, F), leg * sm(.6, .9, leg)); if (v.w('tail') > .3) v.fur = .05 * F; v.lean = .62; v.tip = .5; }
    if (hd > .02) {
      const ed = v.dist('eye'), mz = sm(1.66, 1.86, z), top = v.w('bridge') + v.w('brow') + v.w('ped') * .5, sn = max(top, v.w('nose'), sm(1.74, 1.88, z + (3.3 - y) * .1) * .9); const c0 = [v.r, v.g, v.bl]; v.pat *= 1 - hd;
      if (hd > .45) { v.em = 0; v.ch = 0; v.metal = 0; if (sn + (n2 - .5) * .3 > .45) { v.mode = 'pebble'; v.rough = .42; v.fur = 0; v.metal = .10; } else { v.mode = 'fur'; v.fur = .026 * sm(.030, .060, ed) * (1 - .6 * mz); v.lean = .75; v.tip = .4; v.rough = .7; } }
      v.base([.400, .365, .450]).mix([.250, .220, .310], sm(.1, .9, ny) * .7).mix([.500, .425, .420], v.w('bridge') * .5 + v.w('lip') * .4).mix([.56, .52, .57], max(v.w('jaw') * .7, sm(-.2, -.7, ny) * .5)).mix([.215, .185, .255], v.w('brow') * .5).mix([.115, .095, .130], gs(ed - .050, .010) * .75 + sm(.050, .040, ed) * .9); if (hd < .999) { v.r = lerp(c0[0], v.r, hd); v.g = lerp(c0[1], v.g, hd); v.bl = lerp(c0[2], v.bl, hd); }
    }
    if (ear > .05) { const inn = sm(.1, .7, v.nz * .9 + ny * .3); v.mode = 'fur'; v.em = 0; v.metal = 0; v.pat = 0; v.rough = .8; v.base([.310, .280, .365]).mix([.66, .61, .67], inn * .75).mix([.17, .15, .21], sm(.33, .39, ax) * .8); v.fur = .016 + .028 * inn; v.trans = .5 * v.thin; v.ao = max(v.ao, .6); v.comb(v.side, .3, -.6, .9); }
    if (v.w('nose') > .4) { v.base([.235, .200, .250]); v.fur = 0; v.mode = 'pebble'; v.rough = .30; v.pat = 0; v.metal = 0; } if (v.w('nostril') > .4) v.mix([.03, .025, .03], .85); const mo = v.mouth(); if (mo > .1) { v.mix([.24, .10, .13], mo); v.fur *= 1 - mo; if (mo > .5) { v.mode = 'skin'; v.rough = .3; v.metal = 0; } } if (v.w('lid') > .55) { v.base([.120, .100, .135]); v.fur = 0; v.mode = 'pebble'; v.rough = .5; v.metal = 0; v.em = 0; }
  },
  keep: (x, y, z) => (z > 1.3 && y > 2.9 ? 1.6 : 0),
  pose(r, A, e) {
    const B = r.B, s = r.st, t = A.t, c = HO.pose(r, A, e, QG), ph = e.phase || 1, live = 1 - sst(.1, .8, A.die), cub = e.type === 'qz_thunder_cub', wk = s.run || 0;
    const p2 = r.spring(ph >= 2 ? 1 : 0, .5, 1), p3 = r.spring(ph >= 3 ? 1 : 0, .5, 1), pu = .5 + .5 * sin(t * 1.9), fl = max(0, sin(t * 23) * sin(t * 13.7 + 1) * sin(t * 3.1));
    KIT.glow(s, (.14 + .05 * pu + c * (.72 + .20 * sin(t * 31) * sin(t * 17)) + .14 * p3) * live, (p2 * (.34 + .16 * pu + .30 * c + .20 * p3) + .30 * c * (1 - p2) * .5) * live, (p3 * (.27 + .10 * pu + .40 * fl + .10 * c) + .05 * p2) * live);
    // mane, whiskers and the plume of the tail are never quite still
    const dr = r.spring(clamp(-s.vz * .07 + (A.pull - A.hit) * .30, -.6, .6), 1.5, .28), sd = r.spring(clamp(-s.turn * .16, -.5, .5), 1.4, .3); for (let i = 0; i < 3; i++) { const b = i === 0 ? B.mn0 : i === 1 ? B.mn1 : B.mn2, q = t * 1.25 - i * .8; r.rot(b, .05 * sin(q) + dr * -.5, .06 * sin(q * .8 + 1) + sd * .6, .05 * sin(q * .9 + 2) + sd * .4); }
    for (let i = 0; i < 2; i++) { const S = SIDE[i], k = i ? -1 : 1, q = t * 1.5 + i; r.rot(B[S.wh0], .10 * sin(q) + dr * .5, k * .08 * sin(q * .7), 0); r.rot(B[S.wh1], .14 * sin(q - .9) + dr * .7, k * .12 * sin(q * .7 - .8), 0); r.rot(B[S.wh2], .20 * sin(q - 1.8) + dr * .9, k * .18 * sin(q * .7 - 1.6), 0); }
    const T = r.tails; for (let i = 1; i < T.length; i++) r.rot(T[i], .07 * sin(t * 1.1 - i * .8) - .05 * wk, .09 * sin(t * .8 - i * .7) + sd * .25, 0);
    if (A.die > 0) { const q = sst(.10, .45, A.die); for (let i = 0; i < T.length; i++) r.rot(T[i], TD[i] * q, .16 * q * (s.side || 1), 0); }
    // the cub: large head, small knobs of antler
    if (cub) { const k = 1.34, H = B.head * 3, o = r.off; r.scl(B.head, k); for (const n of CUBB) { const b = B[n], q = b * 3; r.scl(b, k); r.mov(b, o[q] * (k - 1), o[q + 1] * (k - 1), o[q + 2] * (k - 1)); } r.scl(B.horn, .42); r.mov(B.horn, 0, o[B.horn * 3 + 1] * (k - 1), o[B.horn * 3 + 2] * (k - 1)); }
  },
  fx(e, A, g) { const M = KIT.models.qilin, s = e._mk; if (!M || !s || !(s.chg > .12) || A.die > .1 || e.type === 'qz_thunder_cub') return; const r = M.rig; r.R = s.R; r.P = s.P; HO.sparks(g, r, e, A, QTIP, s.chg, 1, 1.5); }
});
const TD = [.35, .35, .25, .20, .20], CUBB = ['jaw', 'earL', 'earR', 'wh0L', 'wh0R'];
const QG = { walk: 2.3, trot: 5.2, h: 2.04, rr: .42, hip: [2.090, -1.050], sh: [1.800, .860], lift: .30, stride: .95, bounce: 1.5, flex: .55, sway: .7, look: .8, tail: .5, tailUp: .25, low: .92, rear: .62, rainRear: 1, graze: false, swish: .35, lie: true };
