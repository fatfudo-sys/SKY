// 99-rz-mz-b1-beasts.js — 魔宗的獸：血獒三副身子（黑獒、赤紋獒、頭獒）、赤鱗貙、血鬃彘。骨架、肌肉、皮毛鱗甲、鐵項圈與斷鏈、烙印，全部由程式做出來。
//   · 血獒是自己的骨架：寬胸、粗頸、短闊的吻、割過的耳、外露的下犬齒。貙與彘用虎、豬的骨架，另外長出鱗、脊甲、長棘與尾錘。
//   · 項圈、皮帶、背甲都用 hit() 貼著皮走，毛在底下壓平。鏈子每節一根骨，永遠往下垂。
//   · 動作（b2-gait.js）只看 A.pull / A.hit，預警時間不變。說明：docs/modules/demon-beasts.md
const XX = window.XX, KIT = XX && XX.mobKit, F = XX && XX.mz && XX.mz.folk; if (!KIT || !F || !KIT.defs.tiger || !KIT.defs.ironboar) return;
const { sst, clamp, norm3, mix3, cross3, stripe } = KIT.math, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, lerp = (a, b, t) => a + (b - a) * t, as = Object.assign, gs = (x, w) => Math.exp(-x * x / (w * w)), h1 = i => { const x = sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const B = F.beasts = F.beasts || {};
const IRON = { mode: 'metal', col: [.20, .19, .195], col2: [.23, .115, .07], rough: .46, metal: .8, ao: false }, HIDE = { mode: 'skin', col: [.135, .070, .048], col2: [.21, .12, .08], rough: .55 };

// ---- 貼身零件 ----
// 一圈帶子：中心 c、軸 ax；沿 a0…a1 繞一圈，每一格由裡往外找到皮面。w 半寬，th 厚；回傳每格的 {p 皮面, n, t 切線}
function band(b, hit, bone, c, ax, w, th, o) {
  o = o || {}; const n = o.n || 26, A = norm3(ax), U = norm3(cross3(A, abs(A[0]) < .8 ? [1, 0, 0] : [0, 1, 0])), V = cross3(A, U), R = [], prof = [[-1, 0], [-1, .75], [-.78, 1], [.78, 1], [1, .75], [1, 0]], P = [], N = [], I = [], T = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, d = [0, 1, 2].map(k => U[k] * cos(a) + V[k] * sin(a)); let r = 0; for (const s of [-.8, 0, .8]) { const q = hit([0, 1, 2].map(k => c[k] + A[k] * w * s), d), l = hyp(q.p[0] - c[0] - A[0] * w * s, q.p[1] - c[1] - A[1] * w * s, q.p[2] - c[2] - A[2] * w * s); r = max(r, l); } R.push({ d, r }); }
  for (let k = 0; k < 2; k++) { const q = R.map(x => x.r); for (let i = 0; i < n; i++) R[i].r = max(q[i], (q[(i + n - 1) % n] + q[(i + 1) % n]) / 2); }      // 繃緊的帶子不會陷進凹處
  for (let i = 0; i <= n; i++) { const e = R[i % n], r = e.r + (o.gap || .003); for (let j = 0; j < prof.length; j++) { const [s, h] = prof[j], y = r + h * th; P.push(c[0] + A[0] * s * w + e.d[0] * y, c[1] + A[1] * s * w + e.d[1] * y, c[2] + A[2] * s * w + e.d[2] * y); const k = j === 0 || j === 1 ? -1 : j > 3 ? 1 : j === 2 ? -.5 : .5, m = norm3([0, 1, 2].map(q => e.d[q] * (abs(k) === 1 ? .35 : 1) + A[q] * k)); N.push(...m); T.push(h1(i * 7 + j) * .8 + (abs(s) > .9 ? .2 : 0)); } }
  const m = prof.length; for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, d = a + m; I.push(a, a + 1, d + 1, a, d + 1, d); } b.mesh(bone, P, N, I, as({ t: T, lod: 2 }, o.mat || IRON));
  return R.map((e, i) => ({ p: [0, 1, 2].map(k => c[k] + e.d[k] * (e.r + th)), n: e.d, t: cross3(A, e.d) }));
}
// 鏈節：直邊圓頭的環；u 為長軸，v 為寬軸
function link(b, bone, c, u, v, l, w, r, o) { const Q = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU, x = cos(a) * w, y = sin(a), z = (y > 0 ? 1 : -1) * (l - w) * min(1, abs(y) * 2.2) + y * w; Q.push([0, 1, 2].map(k => c[k] + u[k] * z + v[k] * x)); } b.rod(bone, Q, [r, r, r], as({}, IRON, { seg: 12, sides: 5, lod: 1 }, o)); }
// 斷鏈：從項圈的環往下 n 根骨，每根兩節
function chain(b, bone, p, n, st, k) { for (let i = 0; i < n; i++) { const y = p[1] - i * st; b.bone('lk' + i, i ? 'lk' + (i - 1) : bone, [p[0], y, p[2]]); for (let j = 0; j < 2; j++) if (i < n - 1 || !j) link(b, 'lk' + i, [p[0], y - st * (.27 + j * .5), p[2]], [0, 1, 0], j ? [1, 0, 0] : [0, 0, 1], st * .34 * k, st * .19 * k, st * .062 * k, i > 2 ? { lod: 0 } : null); } }
// 一片甲：貼在 hit 的點上，沿 f 方向長 l、寬 w；邊上起稜，微拱
function plate(b, bone, h, f, l, w, th, o) {
  const N0 = h.n, F0 = norm3([0, 1, 2].map(k => f[k] - N0[k] * (f[0] * N0[0] + f[1] * N0[1] + f[2] * N0[2]))), S = cross3(N0, F0), P = [], N = [], I = [], T = [], nu = 6, nv = 6; o = o || {}; const cv = o.curve || 1.2;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu * 2 - 1, v = j / nv * 2 - 1, ww = w * (1 - (o.taper || .25) * max(0, u) - .22 * u * u), rim = sst(.62, 1, max(abs(u), abs(v))), z = th * (1 - .8 * sst(.86, 1, max(abs(u), abs(v)))) - v * v * ww * ww * cv - (o.dip || .15) * u * u * l + (o.tilt || 0) * u * l + rim * .3 * th; P.push(...[0, 1, 2].map(k => h.p[k] + F0[k] * u * l + S[k] * v * ww + N0[k] * z)); const nn = norm3([0, 1, 2].map(k => N0[k] + S[k] * v * ww * cv * 2 + F0[k] * ((o.dip || .15) * 2 * u - (o.tilt || 0)))); N.push(...nn); T.push(.15 + .75 * rim * h1(i * 9 + j)); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, d = a + nv + 1; I.push(a, d, d + 1, a, d + 1, a + 1); } b.mesh(bone, P, N, I, as({ t: T, lod: 2 }, IRON, o.mat)); for (const s of [-1, 1]) { const q = [0, 1, 2].map(k => h.p[k] + F0[k] * l * .55 + S[k] * w * .52 * s + N0[k] * (th - .27 * w * w * cv - .05 * l)); b.ball(bone, q, [w * .10, w * .10, w * .10], as({}, IRON, { col: [.30, .27, .25], seg: 3, lod: 0 })); }
}
// 烙印：倒懸的燈，一滴火。用細稜貼著皮，微微發紅（光道 1：發怒時亮起）
function brand(b, hit, bone, c, dir, s, o) {
  const D = norm3(dir), U = [0, 1, 0], R = norm3(cross3(U, D)), at = (x, y) => { const q = hit([0, 1, 2].map(k => c[k] + R[k] * x * s + U[k] * y * s), D); return [0, 1, 2].map(k => q.p[k] + q.n[k] * .0012); }, L = (pts, r) => { const Q = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < 3; j++) Q.push(at(lerp(pts[i][0], pts[i + 1][0], j / 3), lerp(pts[i][1], pts[i + 1][1], j / 3))); Q.push(at(...pts[pts.length - 1])); b.rod(bone, Q, [r, r, r], as({ mode: 'skin', col: [.36, .095, .065], col2: [.44, .12, .07], rough: .5, em: .42, ch: 1, seg: Q.length * 1, sides: 4, lod: 0, ao: false }, o)); };
  L([[-.14, 1], [.14, 1]], .0045); L([[0, 1], [0, .45], [-.62, .02]], .0045); L([[0, .45], [.62, .02]], .0045); L([[-.74, -.02], [.74, -.02]], .006); L([[0, -.28], [.15, -.58], [0, -.86], [-.15, -.58], [0, -.28]], .0045);
}

// ===============================================================================================================
// 血獒 — 肩高 .90（頭獒 1.12）。前半身重、後腰收；頭寬，吻短，下顎前突
// ===============================================================================================================
const HL = {
  body: [0, .715, -.07], hips: [0, .735, -.37], chest: [0, .725, .18], neck: [0, .795, .345], neck1: [0, .885, .465], head: [0, .950, .575], jaw: [0, .912, .640], ear: [.088, 1.045, .600],
  scap: [.062, .850, .20], hum: [.128, .580, .345], rad: [.140, .450, .225], mc: [.128, .195, .245], pawF: [.126, .062, .265],
  fem: [.088, .690, -.415], tib: [.128, .470, -.290], mt: [.108, .250, -.530], pawH: [.106, .060, -.494],
  tail: [[0, .775, -.515], [0, .745, -.625], [0, .635, -.715], [0, .520, -.775], [0, .450, -.845]], tails: 5
};
const HH = { at: [0, .950, .575], s: 1.36, by: [0, .012, -.004] }, CC = [0, .868, .438], CA = norm3([0, .50, .866]);      // 頭自己的比例；項圈的中心與軸
function houndTrunk(b, o) {
  const k = o.lean ? .92 : 1; KIT.quadBones(b, HL);
  b.with({ res: .021, k: .055 }, () => {
    b.ell('chest', [0, .630, .155], [.176 * k, .240, .285], { rot: [.10, 0, 0], tag: 'ribs', k: .05 });
    b.ell('chest', [0, .550, .310], [.138 * k, .162, .155], { rot: [-.5, 0, 0], tag: 'ribs', k: .06 });
    b.cap(['body', 'hips'], [0, .678, .00], [0, .716, -.34], .158 * k, .112 * k, { flat: [[1, 0, 0], .90], tag: 'waist', k: .08 });
    b.cap(['chest', 'hips'], [0, .805, .20], [0, .775, -.38], .066, .055, { tag: 'ridge', k: .07 });
    b.ell('chest', [0, .868, .200], [.092 * k, .082, .175], { rot: [.10, 0, 0], tag: 'ridge', k: .06 });
    b.ell('hips', [0, .712, -.425], [.124 * k, .122, .140], { rot: [-.25, 0, 0], tag: 'rump', k: .06 });
    b.cap(['neck', 'head'], [0, .785, .285], [0, .950, .545], .178 * k, .128, { flat: [[1, 0, 0], .92], tag: 'neck', k: .07 });
    b.cap(['chest', 'neck1'], [0, .660, .335], [0, .875, .555], .128 * k, .098, { k: .06, tag: 'neck' });
    b.cap('neck', [0, .665, .440], [0, .800, .600], .042, .036, { flat: [[1, 0, 0], .50], k: .045, tag: 'dewlap' });
    b.tube('tail', HL.tail, [.044, .038, .032, .026, .010], { k: .03, tag: 'tail', res: .0175, seg: 9 });
  });
  b.mirror(() => {
    b.with({ res: .017, k: .036 }, () => {
      b.ell('scap', [.100 * k, .735, .235], [.055, .165, .112], { rot: [-.42, 0, .10], tag: 'shoulder', k: .042 });
      b.cap(['scap', 'hum'], [.112 * k, .665, .315], [.128, .555, .295], .092, .074, { flat: [[1, 0, 0], .82], tag: 'shoulder', k: .036 });
      b.cap(['hum', 'rad'], [.126, .590, .325], [.140, .458, .232], .076, .058, { tag: 'leg', k: .034, flat: [[1, 0, 0], .84] });
      b.cap('hum', [.124, .605, .215], [.138, .468, .205], .058, .038, { tag: 'leg', k: .036, flat: [[1, 0, 0], .74] });
      b.ell('fem', [.103, .635, -.385], [.071, .150, .138], { rot: [-.35, 0, .10], tag: 'thigh', k: .046 });
      b.cap(['fem', 'tib'], [.108, .600, -.345], [.126, .475, -.298], .092, .058, { flat: [[1, 0, 0], .74], tag: 'thigh', k: .042 });
      b.cap(['fem', 'tib'], [.095, .680, -.490], [.116, .420, -.395], .060, .037, { flat: [[1, 0, 0], .76], tag: 'thigh', k: .042 });
      if (o.lean) for (let i = 0; i < 5; i++) b.cap('chest', [.172, .745 - i * .006, .235 - i * .066], [.150, .560 + i * .012, .175 - i * .066], .010, .008, { cut: true, k: .020, res: .014, tag: 'rib' });      // 赤紋獒瘦，看得見肋
    });
    b.with({ res: .0128, k: .022, tag: 'leg' }, () => {
      b.cap('rad', [.139, .450, .228], [.129, .205, .243], .0590, .0370, { bulge: .004, flat: [[1, 0, 0], .88] });
      b.cap('rad', [.142, .440, .195], [.132, .320, .222], .031, .016);
      b.ell(['rad', 'mc'], [.128, .197, .244], [.0365, .039, .037], { k: .014 });
      b.cap('mc', [.128, .195, .243], [.126, .068, .262], .0345, .0370, { flat: [[1, 0, 0], 1.12] });
      b.ell('mc', [.125, .155, .213], [.013, .018, .012], { k: .012 });
      b.cap('tib', [.127, .470, -.298], [.110, .268, -.512], .0605, .0265, { flat: [[1, 0, 0], .76], k: .035 });
      b.cap('tib', [.119, .418, -.370], [.109, .270, -.552], .035, .011, { k: .02 });
      b.ell(['tib', 'mt'], [.108, .252, -.534], [.0275, .036, .033], { k: .014 });
      b.cap('mt', [.108, .250, -.528], [.106, .068, -.486], .0275, .0315, { flat: [[1, 0, 0], 1.1] });
    });
    for (const [bn, cx, z, w] of [['pawF', .126, .265, 1.12], ['pawH', .106, -.494, 1.02]]) b.group(.014, () => b.with({ res: .0098, k: .0085, tag: 'paw' }, () => {
      b.ell(bn, [cx, .044, z + .022], [.044 * w, .034, .048], { k: .016 });
      for (const [dx, l, y] of [[-.036, .062, .026], [-.0128, .086, .030], [.0128, .086, .030], [.036, .062, .026]]) { b.cap(bn, [cx + dx * w * .8, y + .018, z + .032], [cx + dx * w * 1.05, y - .003, z + l + .012], .0190, .0182, { bulge: .003 }); b.spike(bn, [cx + dx * w * 1.07, y + .004, z + l + .018], [cx + dx * w * 1.16, .003, z + l + .062], .0082, { mode: 'bone', col: [.075, .062, .058], col2: [.30, .25, .21], bend: [0, .014, .006], seg: 5, sides: 6, lod: 1, rough: .32 }); }
      b.spike(bn, [cx - .040 * w, .085, z - .010], [cx - .047 * w, .055, z + .020], .0062, { mode: 'bone', col: [.08, .065, .06], bend: [0, .010, .004], seg: 4, sides: 5, lod: 0 });
    }));
  });
}
function houndHead(b, o) {
  b.with({ res: .0085, k: .020, tag: 'head' }, () => {
    b.ell('head', [0, .962, .622], [.090, .068, .086], { k: .034, tag: 'skull' });
    b.ell('head', [0, 1.000, .650], [.064, .027, .050], { k: .022, tag: 'skull' });
    b.cap('head', [0, 1.038, .590], [0, .998, .705], .0065, .0045, { cut: true, k: .020, res: .0075 });                       // 額心的溝
    b.cap('head', [0, .952, .668], [0, .945, .772], .050, .040, { flat: [[1, 0, 0], 1.06], tag: 'muzzle', k: .022, res: .0074 });
    b.cap('head', [0, .983, .700], [0, .966, .792], .0195, .0170, { tag: 'muzzle', k: .014, res: .0070 });
    b.cap('jaw', [0, .892, .636], [0, .884, .776], .046, .031, { flat: [[1, 0, 0], 1.16], tag: 'jaw', k: .012, res: .0078 });
    b.ell('jaw', [0, .884, .790], [.031, .0195, .0180], { tag: 'jaw', k: .012, res: .0070 });
  });
  b.mirror(() => {
    b.with({ res: .0084, k: .018, tag: 'head' }, () => {
      b.ell('head', [.066, .930, .618], [.042, .058, .060], { rot: [.2, .15, 0], tag: 'cheek', k: .026 });
      b.cap('head', [.066, .962, .665], [.036, .955, .706], .0160, .0120, { k: .014, tag: 'cheek' });
      b.cap('head', [.0305, .929, .696], [.0245, .925, .794], .0260, .0215, { tag: 'muzzle', k: .012, res: .0068 });
      b.cap('head', [.0520, .9985, .675], [.0170, .9890, .714], .0145, .0115, { k: .010, res: .0055, tag: 'brow' });               // 壓下來的眉骨
      for (let i = 0; i < 3; i++) b.cap('head', [.010, .990 - i * .006, .722 + i * .021], [.043 - i * .004, .956 - i * .003, .716 + i * .022], .0030, .0020, { cut: true, k: .0070, res: .0045, tag: 'fold' });      // 齜牙時皺起的鼻樑
      b.cap('head', [.076, .985, .640], [.058, .930, .690], .0030, .0020, { cut: true, k: .010, res: .006, tag: 'fold' });
    });
    const torn = o.torn && b.s < 0, e = o.torn ? (torn ? [.071, 1.028, .605, .020] : [.098, 1.074, .585, .010]) : [.094, 1.064, .588, .010];
    b.group(.014, () => b.with({ res: .0056, tag: 'ear' }, () => { b.cap('ear', [.066, 1.006, .606], [e[0], e[1], e[2]], .037, e[3], { flat: [[.35, .05, .92], .46], bulge: .004, k: .012 }); b.cap('ear', [.072, 1.008, .628], [e[0] + .006, e[1] - .014, e[2] + .012], .026, .004, { flat: [[.35, .05, .92], .58], k: .006, cut: true, tag: 'earIn' }); }));
    b.lidEye('head', [.0410, .9755, .6985], .0128, [.55, .02, 1], { gaze: [.24, -.02, 1], open: [.0132, .0060], tilt: -.40, lid: .0040, iris: o.iris || [.92, .30, .07], sclera: [.24, .09, .07], irisR: .72, glow: .55, lidCol: [.07, .045, .042] });
    b.ell('head', [.0135, .9485, .8180], [.0060, .0050, .0100], { cut: true, k: .004, res: .0038, tag: 'nostril', rot: [0, .5, 0] });
    b.point('nostril', [.0135, .9485, .817]); b.point('lip', [.030, .906, .770]); b.point('cheek', [.080, .925, .612]);
  });
  b.ell('head', [0, .9495, .8085], [.0245, .0170, .0145], { k: .006, res: .0048, tag: 'nose' });
  b.cap('head', [0, .942, .823], [0, .918, .817], .0026, .0026, { cut: true, k: .003, res: .004 });
  b.point('eyeMid', [0, .985, .70]); b.mouth('jaw', [.044, .9075, .668], [.0265, .9030, .796], { gap: .0050, res: .0058 });
  b.mirror(() => {
    b.cap('jaw', [.044, .9075, .650], [.0265, .9025, .802], .0032, .0028, { cut: true, k: .004, res: .0055 });
    const T = { mode: 'bone', col: [.62, .53, .38], col2: [.86, .81, .68], rough: .22, lod: 0, seg: 5, sides: 6 };
    b.spike('jaw', [.0275, .893, .784], [.0345, .9440, .8010], .0082, as({ bend: [.007, 0, .003] }, T, { lod: 1 }));                    // 外露的下犬齒
    b.spike('head', [.0205, .912, .792], [.0212, .880, .7965], .0068, as({ bend: [.001, 0, .004] }, T)); b.spike('head', [.0350, .912, .752], [.0365, .889, .7535], .0052, as({ bend: [.002, 0, .002] }, T));
    for (let i = 0; i < 3; i++) { b.spike('head', [.0040 + i * .0056, .911, .8040 - i * .0024], [.0040 + i * .0056, .8985, .8055 - i * .0024], .0034, T); b.spike('jaw', [.0035 + i * .0056, .894, .7985 - i * .0020], [.0035 + i * .0056, .9075, .7995 - i * .0020], .0032, T); b.spike('head', [.0385 + i * .0022, .911, .732 - i * .019], [.0385 + i * .0022, .895, .731 - i * .019], .0072, as({ flat: [[1, 0, 0], .5] }, T)); b.spike('jaw', [.0325 + i * .0026, .893, .738 - i * .019], [.0325 + i * .0026, .910, .738 - i * .019], .0070, as({ flat: [[1, 0, 0], .5] }, T)); }
    for (let i = 0; i < 5; i++) b.rod('head', [[.034 + i % 3 * .002, .930 - (i % 3) * .006, .785 - (i >> 1) * .012], [.066 + i * .003, .926 - (i % 3) * .010, .792 - i * .006], [.104 + i * .004, .912 - (i % 3) * .015, .770 - i * .01]], [.0005, .0004, 0], { mode: 'hair', col: [.10, .07, .06], sides: 3, seg: 5, lod: 0, ao: false });
  });
}
// 鬃：一綹一綹從皮上長出來，往後披
function mane(b, hit, list, col, col2) { let i = 0; for (const [bn, o, d, L, w, dir] of list) { const q = hit(o, d), p = q.p, n = q.n, k = .8 + .45 * h1(i * 3 + 1), l = L * k; b.strip(bn, [0, .5, 1].map((t, j) => [0, 1, 2].map(a => p[a] + n[a] * (j === 0 ? -.012 : l * (.20 + .10 * t)) + dir[a] * l * (j === 0 ? 0 : j === 1 ? .42 : 1.08))), [w, w * 1.15, w * .08], cross3(n, dir), { mode: 'hair', col: col[i % col.length], col2: col2[i % col2.length], cup: .3, seg: 4, lod: 1, rough: .55, ao: false }); i++; } }
function ruffList(o) {
  const L = [], rows = o.rows; for (let r = 0; r < rows; r++) { const u = r / max(1, rows - 1), z = .400 - .215 * u, c = [0, .845 - .055 * u, z], m = o.per - (r & 1); for (let i = 0; i < m; i++) { const a = ((i + (r & 1) * .5 + (h1(r * 31 + i) - .5) * .5) / (o.per - 1) - .5) * o.arc, d = [sin(a), cos(a) * .866, -cos(a) * .5 * (cos(a) > 0 ? 1 : .2)]; L.push([u < .45 ? 'neck' : 'chest', c, d, o.len * (1 - .25 * u) * (.75 + .25 * cos(a)), .0085, norm3([d[0] * .25, -.30 - .25 * (1 - cos(a)), -1])]); } }
  for (let i = 0; i < (o.crest || 0); i++) { const u = i / o.crest, z = .30 - u * .62; L.push([z > -.02 ? 'chest' : 'body', [(h1(i * 5) - .5) * .05, .74, z], [(h1(i * 9) - .5) * .35, 1, 0], o.len * (.62 - .30 * u), .0075, norm3([(h1(i * 7) - .5) * .4, .10, -1])]); } return L;
}
function* houndBody(b, o) {
  houndTrunk(b, o); { const P0 = b._p; b._p = function (p) { return P0.call(this, p[2] > .69 ? [p[0], p[1], .69 + (p[2] - .69) * .74] : p); }; b.xf(HH.at, HH.s, HH.by, () => houndHead(b, o)); b._p = P0; } yield;      // 眼前的一段收短四分之一：獒的吻
  const hit = b.toSkin();
  // 鐵項圈：一圈鐵帶、倒刺、前面一個環，拖著半截斷鏈
  const R = band(b, hit, 'neck', CC, CA, o.lord ? .036 : .028, .011, { n: 28 }), n = R.length, sk = o.lord ? 14 : 11; yield;
  for (let i = 0; i < sk; i++) { const q = R[Math.round(i / sk * n) % n]; if (q.n[1] < -.62) continue; b.spike('neck', [0, 1, 2].map(k => q.p[k] - q.n[k] * .004), [0, 1, 2].map(k => q.p[k] + q.n[k] * (o.lord ? .070 : .050) - CA[k] * .012), o.lord ? .0135 : .0115, as({}, IRON, { col2: [.44, .42, .41], seg: 4, sides: 6, pow: .95, lod: 1 })); }
  let low = R[0]; for (const q of R) if (q.p[1] < low.p[1]) low = q; const lp = [0, low.p[1] - .012, low.p[2] + .004]; b.ball('neck', [0, lp[1] + .012, lp[2]], [.017, .010, .022], as({}, IRON, { seg: 4, lod: 1 })); link(b, 'neck', [0, lp[1] - .012, lp[2]], [0, 1, 0], [1, 0, 0], .030, .024, .0055); chain(b, 'neck', [0, lp[1] - .030, lp[2]], o.lord ? 6 : 5, .066, 1.12); yield;
  if (o.strap) {      // 赤紋獒：拖曳用的皮胸帶與肚帶，兩側鐵扣
    const S = band(b, hit, 'chest', [0, .665, .045], norm3([0, .06, 1]), .023, .008, { n: 26, mat: as({}, HIDE) }); yield; for (const s of [-1, 1]) { let q = S[0], bs = 9; for (const e of S) { const v = abs(e.n[0] - s * .93) + abs(e.n[1] - .35); if (v < bs) { bs = v; q = e; } } link(b, 'chest', [0, 1, 2].map(k => q.p[k] + q.n[k] * .008), norm3([0, .1, 1]), norm3([q.n[1] * -s, s * q.n[0], 0]), .032, .023, .005); b.ball('chest', q.p, [.014, .014, .014], as({}, IRON, { seg: 4, lod: 0 })); }
    for (const s of [-1, 1]) { const Q = []; for (let i = 0; i <= 9; i++) { const t = i / 9, q = hit([0, .690 + .040 * sin(t * PI), .06 + .26 * t], [s * cos(t * 1.25), -.05 - .55 * t, .15 + 1.0 * t]); Q.push([0, 1, 2].map(k => q.p[k] + q.n[k] * .008)); } b.strip('chest', Q, [.020, .020, .020], [0, 1, .1], as({}, HIDE, { mode: 'skin', trans: 0, seg: 14, lod: 2 })); b.strip('chest', Q.map(p => [p[0] + s * .001, p[1], p[2] + .001]), [.0035, .0035], [0, 1, .1], { mode: 'skin', trans: 0, col: [.30, .19, .12], seg: 14, lod: 0 }); }
  }
  if (o.lord) {      // 頭獒：頸後到腰一列鐵脊甲、額鐵
    for (let i = 0; i < 6; i++) { const z = .270 - i * .098, q = hit([0, .70, z], [0, 1, 0]); plate(b, i < 3 ? 'chest' : i < 5 ? 'body' : 'hips', { p: [0, q.p[1] + .014, q.p[2]], n: norm3([0, 1, q.n[2]]) }, [0, 0, -1], .070, .098 - .006 * i, .012, { curve: 3.4, tilt: .20, dip: .05 }); b.spike(i < 3 ? 'chest' : i < 5 ? 'body' : 'hips', [0, q.p[1] + .020, z + .01], [0, q.p[1] + .098 - i * .008, z - .055], .018, as({}, IRON, { col2: [.42, .40, .39], flat: [[1, 0, 0], .55], bend: [0, .02, .012], seg: 5, sides: 6, lod: 2 })); } yield;
    b.xf(HH.at, HH.s, HH.by, () => { const q = { p: [0, 1.018, .668], n: norm3([0, .92, .40]) }; plate(b, 'head', q, [0, -.4, .92], .056, .037, .006, { curve: 4, taper: .62, dip: .10 }); b.spike('head', [0, 1.024, .664], [0, 1.066, .650], .0085, as({}, IRON, { col2: [.42, .4, .39], seg: 4, sides: 6, lod: 1 })); });
  }
  yield; mane(b, hit, ruffList(o.ruff), o.rc, o.rt); yield;
  for (const s of [-1, 1]) if (!o.lean || s < 0) brand(b, hit, 'body', [s * .02, .700, -.115], [s, .10, 0], .060);
}
// ---- 毛色 ----
function houndCoat(v, V) {
  const back = V.back, mid = V.mid, low = V.low, red = V.red, dark = V.dark, leg = v.w('leg'), paw = v.w('paw'), hd = min(1, v.w('head') + v.w('skull') + v.w('cheek') + v.w('jaw') + v.w('muzzle') + v.w('brow') + v.w('fold') + v.w('lid')), ear = min(1, v.w('ear') + v.w('earIn')), tail = v.w('tail'), neck = v.w('neck'), dew = v.w('dewlap'), n = v.fbm(8, 3), n2 = v.fbm(24, 7), n3 = v.fbm(3.2, 5);
  const y = v.y, z = v.z, up = sst(-.32, .02, y - .83 + (n - .5) * .12);
  v.base(mid).mix(low, (1 - sst(.05, .45, up)) * .75).mix(back, sst(.45, .95, up + (n2 - .5) * .25) * .85).mix(red, sst(.45, .75, n3) * .30 * (1 - up * .5));
  v.fur = .017 + .010 * up + .006 * (1 - up); v.lean = .80; v.tip = .35 * up;
  if (V.brindle && hd < .9) { const q = z * 13 + (y - .7) * (z < -.3 ? -4 : 3.2) + (v.fbm(4, 9, 2) - .5) * 2.4 + v.side * .3; v.mark(dark, stripe(q, .30 * V.brindle * (1 - .5 * leg) * (.55 + .9 * v.n(8, 21)), .5) * (1 - hd)); }
  // 肌肉的陰影與舊疤：疤上不長毛
  v.mul(1 - .20 * sst(.55, .25, v.ao)); { const S = V.scars || []; for (let i = 0; i < S.length; i++) { const [sd, x0, y0, x1, y1, w] = S[i]; if (v.side !== sd || hd > .5) continue; const dx = x1 - x0, dy = y1 - y0, t = clamp(((z - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy), 0, 1), d = hyp(z - x0 - dx * t, y - y0 - dy * t) + (n2 - .5) * .008, k = sst(w * 2.2, w, d) * sst(.02, .06, abs(v.x)); if (k > 0) { v.mix([.36, .19, .165], k * .85); v.fur *= 1 - k; v.pat *= 1 - k; if (k > .75) { v.mode = 'skin'; v.rough = .5; } } } }
  { const d = hyp(z + .115, (y - .700) * 1.0), k = sst(.092, .062, d) * sst(.05, .09, abs(v.x)) * (V.oneBrand && v.side > 0 ? 0 : 1); v.mix([.21, .125, .108], k * .75); v.fur *= 1 - k; v.pat *= 1 - k; if (k > .7) { v.mode = 'skin'; v.rough = .55; } }      // 烙印四周燒禿
  v.mix(back, leg * .45 * sst(.5, .3, y)).mix(red, leg * .25 * sst(-.2, -.8, v.nx * v.side)); v.fur = lerp(v.fur, .010 + .016 * sst(.32, .6, y) + .014 * sst(.3, .9, -v.nz) * sst(.2, .3, y), leg); v.mix(dark, paw * .7); v.fur = lerp(v.fur, .008, paw); if (paw > .5 && v.ny < -.5) { v.base([.09, .06, .055]); v.fur = 0; v.pat = 0; }
  v.fur += neck * V.ruff * (1 - hd) * sst(.28, .42, z + .1); v.mix(red, neck * .35 * (1 - hd)); v.fur = lerp(v.fur, .014, dew);
  if (tail > 0) { const t = clamp((-.50 - z) / .34, 0, 1); v.mix(back, tail * .5).mix(red, tail * sst(.6, .95, t) * .6); v.fur = lerp(v.fur, .020 + .022 * sin(t * PI) , tail); v.lean = .7; }
  { const d = abs((v.x) * CA[0] + (y - CC[1]) * CA[1] + (z - CC[2]) * CA[2]), c = sst(V.cw + .030, V.cw + .004, d) * sst(.42, .25, hyp(v.x, y - CC[1], z - CC[2])) * (1 - hd * .8); v.fur *= 1 - .92 * c; v.mul(1 - .35 * c); }      // 項圈底下的毛壓平
  if (V.strap) { const c = sst(.052, .026, abs(z - .045 + (y - .665) * .06)) * sst(.14, .10, abs(y - .665) - .16) * (1 - leg); v.fur *= 1 - .9 * c; }
  if (hd > .02) {
    v.local(HH.at, HH.s, HH.by); const lz = v.lz > .69 ? .69 + (v.lz - .69) / .74 : v.lz, ly = v.ly, ax = v.lx, mz = sst(.665, .72, lz), top = sst(0, .55, v.ny), r = v.r, g = v.g, bl = v.bl;
    v.base(mix3(mid, back, .5)).mix(red, .22 * (1 - mz) * n + v.near('cheek', .012, .07) * .4).mix(dark, mz * .75).mix(low, v.w('jaw') * .30 * (1 - top)); v.mix(dark, v.near('eye', .015, .036) * .85); v.mix(red, gs(ly - 1.012, .010) * gs(ax - .030, .014) * sst(.66, .69, lz) * .8);
    v.mix(dark, v.w('fold') * .5); v.mul(1 - .35 * sst(.62, .35, v.ao)); const lip = v.near('lip', .004, .07) * sst(.0052, .0012, abs(ly - .9058 + (lz - .665) * .034) - .0024); v.mix([.055, .035, .034], lip * .95);
    v.fur = lerp(v.fur, .011 * (1 - mz) + .0038 * mz + v.near('cheek', .012, .06) * .030 * (1 - mz), hd); v.fur *= 1 - v.near('eye', .0135, .022); v.tip *= 1 - hd; v.lean = lerp(v.lean, .84, hd); if (lip > .5) v.fur = .001; v.comb((ax > .014 ? v.side : 0) * .35 * hd, -.12, -1, hd * .5); v.r = lerp(r, v.r, hd); v.g = lerp(g, v.g, hd); v.bl = lerp(bl, v.bl, hd); v.pat *= 1 - hd;
    if (V.gash && v.side < 0) { const k = sst(.0055, .002, abs(ax - .040 - (ly - .96) * .25 + (n2 - .5) * .004)) * sst(.925, .94, ly) * sst(1.02, 1.0, ly) * sst(.655, .67, lz); v.mix([.42, .23, .20], k * .9); v.fur *= 1 - k; }
  }
  if (ear > .05) { const f = min(1, ear), inn = sst(.15, .75, v.nz * .9 + v.nx * v.side * .4); v.pat *= 1 - f; v.mix(back, f * .7).mix([.26, .125, .105], f * inn * .8); v.fur = lerp(v.fur, .003 + .007 * inn, f); v.ao = max(v.ao, .45 * f); v.trans = f * .5 * v.thin; v.comb(0, 1, -.15, f * .8); }
  if (v.w('nose') > .3 || v.w('nostril') > .3) { v.base([.045, .035, .036]); v.fur = 0; v.pat = 0; v.mode = 'skin'; v.rough = .28; }
  const mo = v.mouth(); if (mo > .02) { v.mix([.25, .050, .048], mo); v.pat *= 1 - mo; v.fur *= 1 - mo; if (mo > .5) { v.fur = 0; v.mode = 'skin'; v.rough = .32; } }
  if (v.w('lid') > .55) { v.mix(dark, .9); v.pat = 0; v.fur = min(v.fur, .0015); v.rough = .35; }
}
const KEEP = (x, y, z) => (z > .62 && y > .82 ? 2.4 : 0);
const HB = { tris: [19000, 4600, 1050], furMax: .10, coat: houndCoat, tipAmt: .45, sheen: 1, strand: 1.35, wet: .30, resK: 1.75, aoR: .10, thinR: .02, lazy: true, onCall: true, far2: true, keep: KEEP, rig: r => { r.lk = []; for (let i = 0; r.B['lk' + i] != null; i++) r.lk.push(r.B['lk' + i]); } };
const sliced = KIT.arm && KIT.arm.sliced, hound = (n, o, V, x) => KIT.register(n, as({}, HB, { *body(b) { yield* houndBody(b, o); }, variants: { '': V }, tipCol: V.tipc || [.42, .20, .14] }, x));
const RC = [[.090, .062, .058], [.120, .062, .054], [.080, .060, .060]], RT = [[.250, .105, .075], [.310, .125, .080], [.190, .095, .075]];
hound('mzHoundA', { ruff: { rows: 8, per: 19, arc: 4.9, len: .130, crest: 22 }, rc: RC, rt: RT }, { back: [.115, .094, .092], mid: [.215, .150, .132], low: [.300, .195, .160], red: [.330, .120, .080], dark: [.070, .056, .056], ruff: .050, cw: .028, scars: [[1, .28, .70, .14, .58, .008], [-1, -.30, .72, -.44, .60, .010], [-1, .22, .66, .10, .74, .007]] });
hound('mzHoundB', { lean: true, torn: true, strap: true, ruff: { rows: 4, per: 13, arc: 2.8, len: .090, crest: 24 }, rc: [[.20, .070, .040], [.10, .045, .035]], rt: [[.42, .17, .085], [.30, .11, .06]], iris: [.95, .52, .10] }, { back: [.270, .125, .085], mid: [.350, .180, .120], low: [.460, .300, .215], red: [.380, .140, .085], dark: [.078, .054, .050], brindle: 1, ruff: .022, cw: .028, strap: true, oneBrand: true, gash: true, tipc: [.60, .28, .16], scars: [[1, .02, .74, -.12, .60, .011], [1, .06, .70, -.06, .57, .008], [-1, .30, .70, .22, .54, .009]] });
hound('mzHoundLord', { lord: true, ruff: { rows: 9, per: 20, arc: 5.0, len: .165, crest: 0 }, rc: [[.100, .060, .056], [.135, .058, .050], [.080, .058, .060]], rt: [[.330, .105, .070], [.400, .130, .080], [.230, .090, .070]], iris: [1, .24, .05] }, { back: [.105, .090, .096], mid: [.180, .140, .140], low: [.270, .180, .160], red: [.350, .115, .075], dark: [.062, .052, .056], ruff: .062, cw: .036, gash: true, scars: [[1, .30, .66, .12, .52, .012], [-1, .26, .74, .06, .62, .011], [1, -.32, .74, -.46, .58, .010]] }, { scale: 1.24, tris: [20000, 5000, 1200] });

// ===============================================================================================================
// 赤鱗貙 — 籠裡的大貓：虎的骨架放低、拉長，背上兩排立鱗，從肩到尾一身鱗，長下犬齒，尾端一枚骨錘
// ===============================================================================================================
const TS = 1.42;
function* chuBody(b) {
  KIT.defs.tiger.body(b); const T0 = [0, 0, 0];
  b.xf(T0, TS, null, () => { b.with({ res: .021, k: .06 }, () => { b.cap(['chest', 'neck1'], [0, .915, .34], [0, .990, .66], .110, .085, { tag: 'neck' }); b.cap('jaw', [0, .838, .84], [0, .828, .955], .050, .038, { tag: 'jaw', k: .02, res: .012 }); }); b.tube(['tail5', 'tail6'], [[0, .345, -1.33], [0, .40, -1.44], [0, .45, -1.52]], [.05, .066, .030], { k: .03, tag: 'club', res: .014, seg: 5 }); }); b.mirror(() => b.ell('chest', [.19, 1.26, .42], [.08, .08, .08], { res: .018, k: .03 }));      // 肩上補一塊細格：虎身放大後這裡會漏一格
  yield; const hit = b.toSkin(), S = TS;
  // 背上兩排立鱗：中間高、兩頭低
  const rowsN = 17; for (let i = 0; i < rowsN; i++) { const u = i / (rowsN - 1), z = (.62 - 1.32 * u) * S, bn = z > .32 * S ? 'neck' : z > .05 * S ? 'chest' : z > -.38 * S ? 'body' : 'hips', L = (.050 + .075 * Math.pow(sin(PI * min(1, u * .9 + .1)), 1.2)) * S; for (const s of [-1, 1]) { const q = hit([0, .72 * S, z + (s > 0 ? .02 * S : 0)], [s * .30, 1, 0]); b.spike(bn, [0, 1, 2].map(k => q.p[k] - q.n[k] * .012), [q.p[0] + q.n[0] * L * .9 + s * .01, q.p[1] + q.n[1] * L * .85, q.p[2] - L * .75], .036 * S * (.7 + .5 * sin(PI * u)), { mode: 'chitin', col: [.13, .075, .060], col2: [.50, .17, .075], rough: .36, flat: [[1, 0, .1], .34], bend: [s * .010, .020, .022], seg: 5, sides: 7, pow: .75, lod: 2 }); } if (i % 4 === 3) yield; }
  for (let i = 0; i < 9; i++) { const t = (i + .5) / 9, q = KIT.math.spl([[0, .87, -.74], [0, .79, -.90], [0, .56, -1.04], [0, .38, -1.18], [0, .35, -1.35]].map(p => p.map(x => x * S)), t * 4), bn = 'tail' + min(6, Math.floor(t * 5.6)); b.spike(bn, [q[0], q[1] + .045, q[2]], [q[0], q[1] + .045 + .075 * (1 - t * .4), q[2] - .06], .026, { mode: 'chitin', col: [.13, .075, .06], col2: [.46, .16, .075], flat: [[1, 0, 0], .36], seg: 4, sides: 6, lod: 1 }); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, y = i & 1 ? .03 : -.02; b.spike('tail6', [sin(a) * .06, .405 * S + cos(a) * .06, (-1.45 + y) * S], [sin(a) * .16, .415 * S + cos(a) * .16, (-1.49 + y) * S], .024, { mode: 'bone', col: [.24, .17, .13], col2: [.66, .58, .45], seg: 4, sides: 6, lod: 1 }); } yield;
  b.xf(T0, TS, null, () => b.mirror(() => { b.spike('jaw', [.034, .852, .955], [.050, .955, 1.000], .0150, { mode: 'bone', col: [.50, .40, .28], col2: [.88, .83, .70], bend: [.012, 0, .012], seg: 6, sides: 7, lod: 1, rough: .24 }); b.spike('head', [.031, .890, .985], [.033, .802, .992], .0125, { mode: 'bone', col: [.60, .50, .36], col2: [.90, .86, .74], bend: [.002, 0, .012], seg: 6, sides: 7, lod: 1, rough: .22 });
    for (let i = 0; i < 3; i++) b.spike('head', [.108 + i * .004, .985 - i * .045, .800 - i * .018], [.170 - i * .012, 1.010 - i * .070, .700 - i * .010], .017, { mode: 'chitin', col: [.13, .075, .06], col2: [.48, .16, .07], flat: [[0, 1, .2], .5], bend: [.012, .010, 0], seg: 5, sides: 6, lod: 1 }); })); yield;
  const R = band(b, hit, 'neck', [0, .865 * S, .600 * S], norm3([0, .30, .95]), .040, .014, { n: 28 }); for (let i = 0; i < 6; i++) { const q = R[Math.round(i / 6 * 28 + 2) % 28]; b.ball('neck', q.p, .020, as({}, IRON, { seg: 4, lod: 1 })); } let low = R[0]; for (const q of R) if (q.p[1] < low.p[1]) low = q; link(b, 'neck', [0, low.p[1] - .022, low.p[2]], [0, 1, 0], [1, 0, 0], .044, .034, .008); chain(b, 'neck', [0, low.p[1] - .055, low.p[2]], 6, .090, 1.1);
}
function chuUV(x, y, z, uv, o) { x /= TS; y /= TS; z /= TS; const cy = z > .4 ? .80 + (z - .4) * .35 : z < -.74 ? .60 : .76; uv[o] = z < -.72 ? 26 + (.87 - y) * 22 + (-.72 - z) * 26 : (.95 - z) * 26 * .6 + abs(y - .8) * 3; uv[o + 1] = Math.atan2(x, y - cy) / TAU * (z < -.74 ? 9 : 24) + 40; }
function chuCoat(v) {
  v.local([0, 0, 0], TS); const x = v.lx, y = v.ly, z = v.lz, leg = v.w('leg'), paw = v.w('paw'), hd = min(1, v.w('head') + v.w('skull') + v.w('cheek') + v.w('jaw') + v.w('muzzle') + v.w('lid')), ear = min(1, v.w('ear') + v.w('earIn')), tail = v.w('tail'), club = v.w('club'), n = v.fbm(5, 3), n2 = v.fbm(16, 8), up = sst(-.40, -.04, y - .96 + (n - .5) * .10), K = [.075, .050, .046], RD = [.310, .105, .066], OC = [.400, .205, .125], PL = [.360, .255, .195];
  v.base(RD).mix(K, sst(.55, 1, up + (n2 - .5) * .3) * .75).mix(OC, sst(.55, .2, up) * .65).mix(PL, (1 - sst(.05, .30, up)) * .85); v.mix(K, sst(.42, .60, v.fbm(3.4, 11, 2)) * .45 * up); v.fur = 0; v.mode = 'scale'; v.rough = .42; v.pat = 0; v.lean = .82;
  const fl = max(leg * sst(.62, .48, y), max(paw, max(hd * sst(.80, .86, z), (1 - sst(.02, .16, up)) * .9)));      // 腿下半、臉、腹是短毛
  if (fl > .5) { v.mode = 'fur'; v.fur = .012 + .014 * (1 - up) * (1 - leg) * (1 - hd); } v.mix(K, leg * .55 * sst(.45, .15, y)); v.mark(K, stripe(y * 12 + n * 2.6 + z, .17 * leg * sst(.10, .2, y), .5) * (fl > .5 ? 1 : 0));
  if (club > .4) { v.base([.20, .13, .10]); v.mode = 'skin'; v.rough = .5; } if (paw > .5 && v.ny < -.5) { v.base([.10, .065, .055]); v.fur = 0; }
  if (hd > .4) { const mz = sst(.885, .955, z), ey = v.dist('eye') / TS; v.base(RD).mix(K, sst(.98, 1.03, y) * .8).mix(PL, sst(.915, .885, y) * .8).mix(K, mz * sst(.93, .97, y) * .7); v.mark(K, .5 + (.012 - (ey - .020)) / .014); v.mark(K, .5 + min((.007 - abs(y - .950 - (.915 - z) * .5)) / .009, (x - .06) / .01)); v.mark(K, stripe(z * 16 + abs(x) * 9 + n, .32 * sst(.99, 1.02, y), .5)); const ck = v.near('cheek', .02, .12); v.fur = .010 * (1 - mz) + .004 * mz + ck * .045; v.fur *= 1 - v.near('eye', .030, .043); const lip = v.near('lip', .028, .107) * sst(.0065, .003, abs(y - .8695 + (z - .868) * .0257)); v.mix([.07, .04, .038], lip * .9); if (lip > .5) v.fur = .001; v.comb((x > .02 ? v.side : 0) * .5, -.4 * ck, -1, hd * .7); }
  if (ear > .05) { v.mode = 'fur'; const inn = sst(.05, .7, v.nz); v.mix(K, ear * (1 - inn) * .9).mix([.42, .24, .18], ear * inn * .85); v.pat *= 1 - ear; v.fur = .004 + .010 * inn; v.ao = max(v.ao, .5 * ear); v.trans = ear * .5 * v.thin; v.comb(0, 1, -.1, ear * .7); }
  { const d = abs((y - .865) * .30 + (z - .60) * .95), c = sst(.055, .034, d) * (1 - hd); v.mul(1 - .4 * c); if (c > .4) { v.fur = 0; v.mode = 'skin'; } }
  if (v.w('nose') > .35 || v.w('nostril') > .3) { v.base([.10, .05, .045]); v.pat = 0; v.fur = 0; v.mode = 'skin'; v.rough = .3; } const mo = v.mouth(); if (mo > .02) { v.mix([.26, .055, .05], mo); v.pat *= 1 - mo; v.fur *= 1 - mo; if (mo > .5) { v.fur = 0; v.mode = 'skin'; v.rough = .32; } } if (v.w('lid') > .5) { v.mode = 'fur'; v.fur = min(v.fur, .002); v.rough = .35; }
}
KIT.register('mzChu', { tris: [24000, 6200, 1400], furMax: .10, *body(b) { yield* chuBody(b); }, uvOf: chuUV, coat: chuCoat, tipCol: [.70, .34, .18], tipAmt: .25, sheen: .9, strand: 1.3, wet: .45, relief: 1.25, aoR: .12, thinR: .03, resK: 1.6, scale: .66, lazy: true, onCall: true, variants: { '': { eye: { iris: [.80, .95, .22], glow: .5 } } }, keep: (x, y, z) => (z > .85 * TS && y > .8 * TS ? 2 : 0), rig: HB.rig });

// ===============================================================================================================
// 血鬃彘 — 籠裡的野豬：鐵甲山豬的骨架，去甲，換一背長棘與燒過的鬃；獠牙套鐵，鼻穿鐵環
// ===============================================================================================================
function* zhiBody(b) {
  KIT.defs.boar.body(b); b.mirror(() => b.ell('ear', [.142, .884, .622], [.020, .026, .015], { res: .008, k: .012 })); yield; const hit = b.toSkin(); let i = 0;
  for (let r = 0; r < 5; r++) for (let j = 0; j < 15; j++) { const u = (j + (r & 1) * .5) / 15, z = .50 - u * .98, a = (r - 2) * .30 + (h1(i) - .5) * .12, bn = z > .34 ? 'neck' : z > .02 ? 'chest' : z > -.30 ? 'body' : 'hips', q = hit([0, .60, z], [sin(a), cos(a), 0]), L = (.13 + .11 * sin(PI * min(1, u * .8 + .28))) * (.8 + .4 * h1(i * 3 + 1)) * (1 - abs(r - 2) * .14); b.spike(bn, [0, 1, 2].map(k => q.p[k] - q.n[k] * .01), [q.p[0] + q.n[0] * L * .7, q.p[1] + q.n[1] * L * .62, q.p[2] - L * .85], .0088, { mode: 'bone', col: i % 3 ? [.10, .045, .036] : [.17, .055, .040], col2: i % 2 ? [.66, .50, .36] : [.50, .20, .12], bend: [0, .022, .02], seg: 4, sides: 5, pow: .55, lod: (r + j) % 3 ? 1 : 2, rough: .4 }); i++; } yield;
  const R = band(b, hit, 'neck', [0, .600, .435], norm3([0, -.05, 1]), .034, .013, { n: 28 }); let low = R[0]; for (const q of R) if (q.p[1] < low.p[1]) low = q; for (let k = 0; k < 7; k++) b.ball('neck', R[k * 4].p, .015, as({}, IRON, { seg: 4, lod: 0 })); link(b, 'neck', [0, low.p[1] - .012, low.p[2]], [0, 1, 0], [1, 0, 0], .030, .024, .0055); chain(b, 'neck', [0, low.p[1] - .034, low.p[2]], 4, .058, 1.1);
  link(b, 'head', [0, .448, 1.030], [0, 1, .15], [1, 0, 0], .036, .034, .0052);
}
KIT.register('mzZhi', as({}, KIT.defs.boar, { tris: [17000, 4600, 1100], *body(b) { yield* zhiBody(b); }, lazy: true, onCall: true, scale: 1.14, tipCol: [.52, .20, .12], variants: { '': { back: [.140, .098, .090], mid: [.255, .150, .120], tan: [.370, .205, .150], pale: [.44, .31, .25], skin: [.30, .165, .145], eye: { iris: [.95, .35, .08], glow: .5 } } }, rig: r => { if (KIT.defs.boar.rig) KIT.defs.boar.rig(r); HB.rig(r); } }));
Object.assign(B, { band, link, chain, plate, brand, HL, bodies: ['mzHoundA', 'mzHoundB', 'mzHoundLord', 'mzChu', 'mzZhi'] });
