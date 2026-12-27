// 73-mob-beasts.js — mammals, birds and toads authored on XX.mobKit (docs/modules/mobkit.md):
//   fox 青狐 (two tails) / emberfox 赤霞靈狐 (three) · wolf 赤楓狼 · boar 山豬 / ironboar 鐵甲山豬 · hare 野兔 · rabbit 花田垂耳兔 (engine RB.list)
//   toad 石蟾 / lavatoad 熔岩赤蟾 · bird 碧羽靈雀 · deer 靈鹿
// body(b) = anatomy in rest pose (left side), coat(v) = paint per vertex, pose(r, A, e) = animation
const XX = window.XX, KIT = XX.mobKit; if (!KIT) return;
const { sst, clamp, norm3, mix3, spl, stripe } = KIT.math, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot;
const AN = KIT.anim, lerp = (a, b, t) => a + (b - a) * t, fr = x => x - Math.floor(x), gs = (x, w) => Math.exp(-x * x / (w * w)), as = Object.assign;

// ===============================================================================================================
// SHARED PARTS
// ===============================================================================================================
// chain of bones along a spline, each with the hair direction of its own segment
function chain(b, n, parent, pts, cnt) { const m = pts.length - 1; for (let i = 0; i < cnt; i++) { const p = spl(pts, i / cnt * m), q = spl(pts, (i + 1) / cnt * m); b.bone(n + i, i ? n + (i - 1) : parent, p, { flow: [q[0] - p[0], q[1] - p[1], q[2] - p[2]] }); } }
// dog paw: pad, four webbed toes, claws; at (cx, z of the paw joint), size s (1 = wolf)
function dogPaw(b, bn, cx, z, s, w, claw) {
  b.xf([cx, 0, z], s, null, () => b.group(.012, () => b.with({ res: .0085, k: .0075, tag: 'paw' }, () => {
    b.ell(bn, [cx, .038, z + .022], [.0305 * w, .0255, .035], { k: .012 });
    for (const [dx, l, y] of [[-.0245, .046, .021], [-.0088, .062, .0235], [.0088, .062, .0235], [.0245, .046, .021]]) {
      b.cap(bn, [cx + dx * w * .8, y + .012, z + .026], [cx + dx * w * 1.06, y - .001, z + l + .012], .0128, .0125, { bulge: .0014 });
      b.spike(bn, [cx + dx * w * 1.08, y + .003, z + l + .02], [cx + dx * w * 1.14, .004, z + l + .044], .0042, { mode: 'bone', col: claw || [.09, .08, .075], col2: [.22, .2, .18], bend: [0, .006, .003], seg: 4, sides: 5, lod: 0, rough: .35 });
    }
  })));
}
const TEETH = { mode: 'bone', col: [.72, .66, .52], col2: [.86, .83, .74], rough: .22, lod: 0, seg: 4, sides: 6 };
const WHISK = { mode: 'hair', col: [.1, .09, .08], sides: 3, seg: 5, lod: 0, ao: false };
// inside of the mouth, lids and nose leather: the same for every mammal
function wetParts(v, nose, dark) {
  if (v.w('nose') > .3 || v.w('nostril') > .3) { v.base(nose); v.pat = 0; v.fur = 0; v.mode = 'skin'; v.rough = .32; }
  const mo = v.mouth(); if (mo > .02) { v.mix([.20, .055, .055], mo); v.pat *= 1 - mo; v.fur *= 1 - mo; if (mo > .5) { v.fur = 0; v.mode = 'skin'; v.rough = .35; } }
  if (v.w('lid') > .55) { v.mix(dark, .9); v.pat = 0; v.fur = min(v.fur, .0015); v.rough = .35; }
}
// extra tails: list of bone chains, each with its own phase; up = lift at the root, w = sway
function tails(r, sets, A, up, w) {
  const s = r.st, run = s.run || 0, kg = s.gallop || 0, sw = r.spring(-clamp(s.turn, -3, 3) * .2 * run, 1.2, .35), u = r.spring(up - run * .30 - kg * .35 - A.pull * .22 - A.hit * .30, 1.5, .45);
  for (let k = 0; k < sets.length; k++) { const T = sets[k], n = T.length, ph = k * 2.1 + (r.st.M.sd || 0); for (let i = 0; i < n; i++) { const q = i / n, t = A.t; r.rot(T[i], (i ? .16 : 1) * -u + sin(t * 1.15 - i * .75 + ph) * .055 * w * (1 + q) + sin(s.ph * TAU * 2 - i * .8) * .05 * run, (sw + (i ? 0 : A.die > 0 ? (r.st.side || 1) * sst(.1, .45, A.die) * (n0(T, r) * (r.st.side || 1) > 0 ? .62 : -.18) * (n0(T, r) ? 1 : 0) : 0) + sin(t * .83 - i * .65 + ph * 1.7) * .11 * w * (1 - .5 * run) + sin(s.ph * TAU - i * .7) * .07 * run) * (i ? 1 : .8), 0); } }
}
const n0 = (T, r) => { const x = r.rest[T[2] * 3]; return x > .02 ? 1 : x < -.02 ? -1 : 0; };      // side of a tail
const chains = (r, names) => names.map(n => { const a = []; for (let i = 0; r.B[n.replace('#', i)] != null; i++) a.push(r.B[n.replace('#', i)]); return a; });
// slow idle business of an animal that stands about: returns 0..1 for behaviour k (sniffing the ground, scanning, …). Never while awake or moving
const idle = (r, A, k, per) => { const t = A.t / per + k * .37, c = Math.floor(t), f = t - c, h = fr(sin(c * 91.7 + k * 17.3) * 437.5); return h > .45 ? 0 : sst(0, .16, f) * sst(1, .84, f) * (1 - (r.st.run || 0)) * (1 - max(A.pull, A.hit)) * (1 - A.die); };

// ===============================================================================================================
// 狐 — fox, half again as large as a real one. Withers .60 m; long low back, thin legs, wide cheeks on a needle muzzle, great brushes
// ===============================================================================================================
const FL = {
  body: [0, .50, -.04], hips: [0, .525, -.28], chest: [0, .51, .13], neck: [0, .555, .235], neck1: [0, .625, .310], head: [0, .700, .385], jaw: [0, .676, .425], ear: [.036, .748, .402],
  scap: [.034, .580, .135], hum: [.060, .420, .225], rad: [.066, .320, .142], mc: [.061, .142, .157], pawF: [.061, .041, .170],
  fem: [.048, .485, -.305], tib: [.068, .335, -.205], mt: [.058, .180, -.362], pawH: [.058, .040, -.337]
};
const FT2 = [[.022, .545, -.360], [.045, .535, -.470], [.085, .455, -.600], [.120, .390, -.740], [.135, .400, -.880], [.120, .470, -.985]], FT3 = [[0, .555, -.360], [0, .590, -.480], [0, .600, -.640], [0, .640, -.790], [0, .740, -.900], [0, .850, -.940]];
const FR = [.020, .032, .046, .054, .046, .012];
function foxBody(b, three) {
  KIT.quadBones(b, FL); const P = three ? FT2.map((p, i) => [p[0] * 1.45, p[1] - .02 * i * .4, p[2] * (i ? .985 : 1)]) : FT2;
  b.mirror(() => chain(b, 'ta', 'hips', P, 6)); if (three) chain(b, 'tc', 'hips', FT3, 6);
  b.with({ res: .0165, k: .038 }, () => {
    b.ell('chest', [0, .458, .095], [.076, .122, .185], { rot: [.10, 0, 0], tag: 'ribs' });
    b.ell('chest', [0, .430, .185], [.056, .088, .085], { rot: [-.45, 0, 0] });
    b.cap(['body', 'hips'], [0, .478, 0], [0, .492, -.255], .089, .076, { flat: [[1, 0, 0], .90], k: .05 });
    b.cap(['chest', 'hips'], [0, .562, .13], [0, .558, -.28], .033, .036, { k: .05 });
    b.ell('hips', [0, .507, -.318], [.066, .076, .092], { rot: [-.2, 0, 0], tag: 'rump', k: .045 });
    b.cap(['neck', 'head'], [0, .535, .195], [0, .690, .370], .086, .056, { flat: [[1, 0, 0], .88], tag: 'neck', k: .05 });
    b.cap(['chest', 'neck1'], [0, .475, .215], [0, .640, .365], .062, .046, { k: .045, tag: 'neck' });
    if (three) b.tube('tc', FT3, FR, { k: .02, tag: 'tail', res: .017, seg: 10 });
  });
  b.mirror(() => {
    b.with({ res: .017 }, () => b.tube('ta', P, FR, { k: .02, tag: 'tail', seg: 10 }));
    b.with({ res: .014, k: .028 }, () => {
      b.ell('scap', [.050, .505, .165], [.028, .098, .064], { rot: [-.42, 0, .1], tag: 'shoulder', k: .035 });
      b.cap(['scap', 'hum'], [.055, .462, .212], [.060, .395, .197], .040, .032, { flat: [[1, 0, 0], .8], tag: 'shoulder', k: .03 });
      b.cap(['hum', 'rad'], [.061, .418, .218], [.066, .325, .147], .034, .0235, { tag: 'leg', k: .024, flat: [[1, 0, 0], .82] });
      b.cap('hum', [.060, .415, .145], [.065, .328, .134], .027, .018, { tag: 'leg', k: .026, flat: [[1, 0, 0], .7] });
      b.ell('fem', [.055, .452, -.288], [.038, .096, .086], { rot: [-.35, 0, .1], tag: 'thigh', k: .035 });
      b.cap(['fem', 'tib'], [.057, .428, -.255], [.067, .338, -.211], .053, .032, { flat: [[1, 0, 0], .72], tag: 'thigh', k: .035 });
      b.cap(['fem', 'tib'], [.050, .478, -.352], [.062, .305, -.278], .034, .021, { flat: [[1, 0, 0], .75], tag: 'thigh', k: .035 });
    });
    b.with({ res: .0098, k: .015, tag: 'leg' }, () => {
      b.cap('rad', [.066, .320, .144], [.062, .147, .157], .0235, .0140, { bulge: .002, flat: [[1, 0, 0], .84] });
      b.cap('rad', [.067, .315, .127], [.063, .230, .143], .0145, .008);
      b.ell(['rad', 'mc'], [.061, .142, .158], [.0145, .0170, .0155], { k: .009 });
      b.cap('mc', [.061, .140, .157], [.061, .044, .170], .0130, .0142, { flat: [[1, 0, 0], 1.1] });
      b.cap('tib', [.067, .335, -.210], [.059, .188, -.350], .030, .0125, { flat: [[1, 0, 0], .74], k: .024 });
      b.cap('tib', [.064, .298, -.255], [.058, .190, -.372], .017, .0055, { k: .012 });
      b.ell(['tib', 'mt'], [.058, .181, -.364], [.0125, .0165, .0150], { k: .009 });
      b.cap('mt', [.058, .180, -.361], [.058, .044, -.339], .0128, .0138, { flat: [[1, 0, 0], 1.06] });
    });
    dogPaw(b, 'pawF', .061, .170, .66, 1, [.07, .065, .06]); dogPaw(b, 'pawH', .058, -.337, .64, .95, [.07, .065, .06]);
  });
  // ---- head: broad flat skull, sudden stop, fine tapering muzzle, tall wide-set ears ----
  b.xf(FH.at, FH.s, FH.by, () => {
    b.with({ res: .0070, k: .015, tag: 'head' }, () => {
      b.ell('head', [0, .713, .425], [.0530, .0445, .0600], { k: .022, tag: 'skull' });
      b.ell('head', [0, .739, .446], [.0360, .0170, .0330], { k: .016 });
      b.cap('head', [0, .7085, .462], [0, .6915, .576], .0285, .0132, { flat: [[1, 0, 0], .84], tag: 'muzzle', k: .020, res: .0056 });
      b.cap('head', [0, .7235, .478], [0, .7030, .583], .0105, .0078, { tag: 'muzzle', k: .012, res: .0056 });
      b.cap('jaw', [0, .6745, .435], [0, .6735, .556], .0200, .0082, { flat: [[1, 0, 0], .9], tag: 'jaw', k: .008, res: .0056 });
    });
    b.mirror(() => {
      b.with({ res: .0070, k: .015, tag: 'head' }, () => {
        b.ell('head', [.0370, .697, .420], [.0235, .0335, .0415], { rot: [.15, .2, 0], tag: 'cheek', k: .020 });
        b.cap('head', [.0350, .7140, .455], [.0190, .7125, .490], .0085, .0065, { k: .011, tag: 'cheek' });
        b.cap('head', [.0128, .6900, .492], [.0088, .6850, .570], .0118, .0083, { tag: 'muzzle', k: .008, res: .0050 });
        b.cap('head', [.0255, .7345, .466], [.0125, .7275, .486], .0068, .0060, { k: .010, res: .0045 });
      });
      b.group(.012, () => b.with({ res: .0046, tag: 'ear' }, () => {
        b.cap('ear', [.0370, .7390, .4100], [.0590, .8400, .4000], .0345, .0050, { flat: [[.50, .05, .86], .44], bulge: .005, k: .010 });
        b.cap('ear', [.0465, .7390, .4280], [.0650, .8270, .4100], .0265, .0025, { flat: [[.50, .05, .86], .56], bulge: .0035, k: .005, cut: true, tag: 'earIn' });
      }));
      b.lidEye('head', [.0232, .7210, .4745], .0080, [.68, .10, 1], { gaze: [.44, .02, 1], open: [.0094, .0040], tilt: -.52, lid: .0025, iris: [.82, .58, .16], sclera: [.26, .19, .13], irisR: .80, pupil: .70, glow: .10, lidCol: [.07, .06, .055], res: .0034 });
      b.ell('head', [.0062, .6938, .5935], [.0030, .0027, .0055], { cut: true, k: .0025, res: .0026, tag: 'nostril', rot: [0, .5, 0] });
      b.point('earTip', [.061, .842, .393]); b.point('cheek', [.046, .688, .415]); b.point('lip', [.0115, .6795, .53]);
      b.cap('jaw', [.0185, .6805, .452], [.0082, .6765, .568], .0019, .0016, { cut: true, k: .0026, res: .0036 });
      b.spike('head', [.0078, .6815, .556], [.0078, .6700, .558], .0026, as({ bend: [.001, 0, .002] }, TEETH)); b.spike('jaw', [.0062, .6715, .545], [.0070, .6845, .549], .0024, as({ bend: [.001, 0, .002] }, TEETH));
      for (let i = 0; i < 3; i++) b.spike('head', [.0095 + i * .0014, .6805, .538 - i * .015], [.0095 + i * .0014, .6735, .537 - i * .015], .0032, as({ flat: [[1, 0, 0], .5] }, TEETH));
      for (let i = 0; i < 6; i++) b.rod('head', [[.0105 + i % 3 * .001, .690 - (i % 3) * .003, .562 - (i >> 1) * .007], [.034 + i * .002, .690 - (i % 3) * .006, .562 - i * .005], [.064 + i * .003, .682 - (i % 3) * .010, .540 - i * .008]], [.00032, .00024, 0], WHISK);
    });
    b.ell('head', [0, .6945, .5885], [.0092, .0076, .0078], { k: .004, res: .0032, tag: 'nose' });
    b.cap('head', [0, .690, .5955], [0, .680, .5915], .0014, .0014, { cut: true, k: .002, res: .0026 });
    b.point('brow', [0, .757, .462]); b.point('stop', [0, .728, .485]);
    b.mouth('jaw', [.0180, .6805, .462], [.0078, .6768, .566], { gap: .0028, res: .0038 });
  });
}
const FH = { at: [0, .700, .385], s: 1.16, by: [0, .002, -.004] };
function foxCoat(v, V) {
  const back = V.back || [.155, .225, .240], mid = V.mid || [.315, .425, .430], warm = V.warm || [.430, .490, .450], cream = V.cream || [.840, .845, .790], sock = V.sock || [.065, .080, .090], tip = V.tip || [.86, .90, .87], glow = V.glow || [.62, .90, .92];
  const y = v.y, z = v.z, leg = v.w('leg'), paw = v.w('paw'), hd = min(1, v.w('head') + v.w('skull') + v.w('cheek') + v.w('jaw') + v.w('muzzle')), ear = min(1, v.w('ear') + v.w('earIn')), tail = v.w('tail'), neck = v.w('neck'), n = v.fbm(11, 3), n2 = v.fbm(30, 7), ax = abs(v.x);
  const up = sst(-.17, .035, y - .565 - (z > .2 ? (z - .2) * .85 : 0) + (n - .5) * .07);
  v.base(mid).mix(warm, sst(.30, .7, n) * .5 * (1 - sst(.6, 1, up))).mix(back, sst(.58, 1, up + (n2 - .5) * .22) * .75);
  v.mix(cream, (1 - sst(.0, .22, up + (n2 - .5) * .1)) * .97 * (1 - leg)).mix(cream, sst(-.25, -.8, v.nx * v.side) * sst(.50, .38, y) * .8 * (1 - tail));      // belly, inner thighs
  { const bib = sst(.30, .70, v.nz * .7 - v.ny * .55 + (n - .5) * .3) * sst(.03, .15, z) * sst(.052, .028, ax + (n2 - .5) * .02) * max(neck, sst(.12, .22, z)); v.mix(cream, bib * .97 * (1 - hd)); }
  v.mark(back, min(.5, .5 * sst(.55, .95, up + (n2 - .5) * .3)) * (1 - leg) * (1 - .8 * hd) * (1 - tail));
  { const s = max(leg, paw) * sst(.40, .27, y + (n2 - .5) * .06 - (z < 0 ? .03 : 0) + (z < 0 ? -.35 : .2) * 0) * (z < 0 ? sst(-.6, .1, v.nz * .6 + abs(v.nx) * .7) * .9 + .1 : 1); v.mix(sock, s * .96); }
  v.fur = (.026 + .012 * up + .014 * (1 - sst(.1, .4, up))) + .020 * neck * (1 - hd); v.tip = sst(.4, .9, up) * .55; v.lean = .60;
  v.fur = lerp(v.fur, .0075 + .018 * sst(.20, .42, y) + .010 * sst(.3, .9, -v.nz) * sst(.12, .22, y), leg); if (paw > .3) v.fur = .0065; if (leg > .3) v.lean = .74;
  if (tail > .02) {
    const t = clamp(1 - Math.pow(hyp(z + .36, y - .55) / .72, 1), 0, 1), q = 1 - t;       // 0 at the root … 1 at the tip
    const r = v.r, g = v.g, bl = v.bl; v.base(mid).mix(warm, .35 * sst(.3, .7, n)).mix(back, sst(-.1, .9, v.ny + (n - .5) * .8) * .55 * sst(.85, .6, q)); v.mix(back, gs(q - .74, .07) * .5);
    v.r = lerp(r, v.r, tail); v.g = lerp(g, v.g, tail); v.bl = lerp(bl, v.bl, tail); v.mark(tip, (.5 + (q - .795 + (n2 - .5) * .10) * 5) * sst(.3, .6, tail)); if (V.tipEm) v.em = V.tipEm * sst(.74, 1, q) * tail;
    v.fur = lerp(v.fur, .030 + .052 * sst(0, .30, q) * sst(1.12, .86, q), tail); v.lean = lerp(v.lean, .50, tail); v.tip = max(v.tip, tail * .5 * (1 - sst(.7, .8, q)));
  }
  v.local(FH.at, FH.s, FH.by);
  if (hd > .02) {
    const x = v.lx, Y = v.ly, Z = v.lz, mz = sst(.462, .500, Z), r = v.r, g = v.g, bl = v.bl, ck = v.near('cheek', .008, .044), pat = v.pat, ey = v.dist('eye') / FH.s;
    v.pat = 0; v.base(mid).mix(warm, .35 + .3 * mz).mix(back, sst(.722, .748, Y) * .55 * (1 - mz) * sst(.25, .65, n2)).mix(back, mz * sst(.700, .712, Y) * .45);
    v.mix(cream, sst(.7015, .6925, Y + (n2 - .5) * .006 - (Z - .5) * -.09 + (1 - mz) * .004) * .97); v.mix(cream, ck * sst(.715, .700, Y) * .5); v.mix(cream, v.w('jaw') * .95);
    v.mix(sock, sst(.0085, .004, abs(x - .0148 + (Z - .49) * .06) + abs(Y - .7075 + (Z - .492) * .10) * .55) * sst(.478, .488, Z) * sst(.540, .515, Z) * .8);        // tear line down to the lips
    v.mix(cream, sst(.0052, .0025, abs(ey - .0165)) * sst(.0, .5, v.ny + .2) * .5); v.mix(sock, sst(.0150, .0108, ey) * .94);
    if (V.mark !== 0) { const dx = x, dy = Z - .470, m = max(sst(.0062, .0040, hyp(dx * 1.6, dy + .004) - .0022 * sin((Z - .452) * 170)), sst(.0036, .0020, hyp(dx - .0088, (dy + .0065) * .45))) * sst(.725, .738, Y); v.mix(glow, m * .92); v.em = max(v.em, m * .55); if (m > .5) v.fur *= .4; }       // spirit flame on the brow
    const lip = v.near('lip', .004, .045) * sst(.0028, .0, abs(Y - .6785 + (Z - .452) * .035) - .0010); v.mix(sock, lip * .9);
    v.r = lerp(r, v.r, hd); v.g = lerp(g, v.g, hd); v.bl = lerp(bl, v.bl, hd); v.pat = max(v.pat, pat * (1 - hd));
    v.fur = lerp(v.fur, .0135 * (1 - mz) + .0036 * mz + ck * .034 * (1 - mz), hd); v.fur *= 1 - v.near('eye', .0105, .0165); if (lip > .5) v.fur = .001; v.tip *= 1 - hd; v.lean = lerp(v.lean, .80, hd); v.comb((x > .008 ? v.side : 0) * (.35 + ck * .4), -.25 * ck, -1, hd * .55);
  }
  if (ear > .05) {
    const f = min(1, ear), inn = sst(.10, .70, v.nz * .86 + v.nx * v.side * .5) * sst(.752, .775, v.ly); v.pat *= 1 - f; v.mix(mix3(mid, back, .4), f * .7).mix(sock, f * (1 - inn) * sst(.765, .800, v.ly + (n2 - .5) * .012) * .95).mix(cream, f * inn * .85).mix([.50, .38, .34], f * inn * sst(.75, .35, v.ao) * .45);
    v.fur = lerp(v.fur, .0028 + .0085 * inn + .016 * sst(.765, .742, v.ly), f); v.ao = max(v.ao, .5 * f); v.trans = f * .55 * v.thin; v.comb(0, 1, -.15, f * .8); v.tip *= 1 - f;
  }
  wetParts(v, [.045, .042, .044], sock);
}
const foxG = { walk: 1.35, trot: 3.1, h: .50, rr: .085, crouch: .24, jaw: .62, lift: .11, stride: 1.02, bounce: 1.1, flex: 1.15, sway: .8, tail: 0 };
function foxPose(r, A, e) {
  const B = r.B, sn = idle(r, A, 1, 9), ls = idle(r, A, 2, 7); r.rot(B.neck, .10 + sn * .75, 0, 0); r.rot(B.neck1, sn * .35, 0, 0); r.rot(B.head, -.06 + sn * .15 + sin(A.t * 9) * .02 * sn, 0, ls * .30); r.rot(B.body, sn * .06, 0, 0);
  AN.hunter(r, A, e, foxG); AN.quad(r, A, e, foxG); AN.hunterFeet(r, A, e, foxG); r.rot(B.jaw, -.055, 0, 0); tails(r, r.tl, A, .10 + (e.aggro ? .22 : 0), 1);
}
const FOX0 = { tris: [15000, 4000, 1000], furMax: .085, coat: foxCoat, tipCol: [.78, .84, .82], tipAmt: .5, sheen: .9, strand: 1.3, furFreq: 26, wet: .3, aoR: .07, thinR: .016, pose: foxPose, keep: (x, y, z) => (z > .40 && y > .64 ? 2.5 : 0) };
KIT.register('fox', as({}, FOX0, { resK: 1.7, body: b => foxBody(b, false), rig: r => { r.tl = chains(r, ['ta#L', 'ta#R']); }, variants: { '': {} } }));
KIT.register('emberfox', as({}, FOX0, { resK: 1.57,
  body: b => foxBody(b, true), rig: r => { r.tl = chains(r, ['ta#L', 'ta#R', 'tc#']); }, tipCol: [.96, .72, .42],
  variants: { '': { back: [.34, .105, .045], mid: [.640, .255, .090], warm: [.720, .360, .140], cream: [.880, .800, .690], sock: [.070, .045, .040], tip: [.98, .74, .36], tipEm: .5, glow: [1, .70, .30], eye: { iris: [.95, .66, .20], glow: .30 } } }
}));

// ===============================================================================================================
// 赤楓狼 — maple wolf: the grey wolf's frame under a heavy ruff and a standing mane from nape to loins, rust red, leaves of the maple wood in its coat
// ===============================================================================================================
function mapleLeaf(b, bone, c, s, rx, ry, rz, col, col2) {
  const R = b._rot([rx, ry, rz]), P = [], N = [], I = [], T = [], n = 32, pt = (x, y, z, t) => { P.push(c[0] + (R[0] * x + R[1] * y + R[2] * z) * b.s * s, c[1] + (R[3] * x + R[4] * y + R[5] * z) * s, c[2] + (R[6] * x + R[7] * y + R[8] * z) * s); N.push(R[2] * b.s, R[5], R[8]); T.push(t); };
  pt(0, .1, .05, 0); for (let i = 0; i < n; i++) { const a = i / n * TAU, k = abs(cos(a * 2.5)), l = (.30 + .70 * Math.pow(k, 1.7)) * (.62 + .38 * cos(a)) * (1 + .10 * cos(a * 17)); pt(sin(a) * l, .1 + cos(a) * l, -.22 * l * l + .05, .3 + .7 * l); }
  for (let i = 0; i < n; i++) I.push(0, 1 + (i + 1) % n, 1 + i);
  b.mesh(bone, P.map((x, i) => i % 3 ? x : x * b.s), N.map((x, i) => i % 3 ? x : x * b.s), I, { mode: 'leaf', col, col2, t: T, rough: .55, trans: .6, lod: 1, ao: false });
}
function mapleWolfBody(b) {
  KIT.wolfBody(b);
  b.with({ res: .021, k: .06 }, () => {
    b.cap(['chest', 'neck1'], [0, .775, .25], [0, .885, .49], .152, .112, { flat: [[1, 0, 0], .92], tag: 'neck' });
    b.cap(['chest', 'neck1'], [0, .895, .10], [0, .990, .455], .040, .046, { tag: 'crest', k: .05 }); b.cap(['hips', 'chest'], [0, .855, -.28], [0, .895, .10], .030, .040, { tag: 'crest', k: .05 });
  });
  for (let i = 0; i < 46; i++) { const u = i / 45, z = .50 - u * .74, y = 1.0 - sst(0, .62, u) * .095 - sst(.6, 1, u) * .035, x = ((i * 7) % 5 - 2) * .014, l = .120 - .035 * u + .022 * ((i * 5) % 3 - 1) - .045 * sst(.10, 0, u), c = (i * 5) % 3; b.strip(z > .42 ? 'neck1' : z > .28 ? 'neck' : z > -.02 ? 'chest' : 'body', [[x, y - .025, z], [x * 1.7, y + l * .42, z - l * .55], [x * 2.6, y + l * .50, z - l * 1.35]], [.017, .020, .002], i % 3 ? [.4 * (i % 3 - 1.5), .5, 1] : [1, 0, .3], { mode: 'hair', col: [[.17, .050, .034], [.23, .068, .038], [.13, .040, .030]][c], col2: [[.46, .16, .065], [.60, .24, .085], [.34, .11, .05]][c], cup: .25, seg: 4, lod: 1 }); }
  const lc = [[.62, .16, .05], [.70, .30, .06], [.50, .10, .05]], lt = [[.80, .34, .08], [.86, .55, .12], [.72, .20, .07]];
  mapleLeaf(b, 'chest', [.155, .885, .20], .062, -1.0, .9, .5, lc[0], lt[0]); mapleLeaf(b, 'neck', [-.150, .945, .36], .054, -.8, -1.0, -.4, lc[1], lt[1]); mapleLeaf(b, 'body', [-.110, .895, -.07], .058, -1.2, -.7, .8, lc[2], lt[2]); mapleLeaf(b, 'hips', [.092, .893, -.32], .050, -1.25, .5, -.6, lc[1], lt[1]); mapleLeaf(b, 'neck1', [.112, 1.005, .43], .046, -.8, .7, 1.1, lc[2], lt[0]);
}
KIT.register('wolf', {
  resK: 2.1, tris: [16000, 4200, 1050], furMax: .11, body: mapleWolfBody, tipCol: [.93, .60, .34], tipAmt: .45, sheen: .9, strand: 1.3, wet: .25, scale: 1.04,
  coat(v, V) {
    KIT.defs.greywolf.coat(v, V); const cr = v.w('crest'), nk = v.w('neck') * (1 - min(1, v.w('head') + v.w('skull') + v.w('cheek') + v.w('jaw'))), tail = v.w('tail'), n = v.fbm(20, 5), leg = max(v.w('leg'), v.w('paw'));
    v.mix([.155, .045, .032], cr * sst(.2, .8, v.ny + .3) * .85); v.fur += cr * .030 + nk * .022 * sst(.95, .7, v.y); v.lean = lerp(v.lean, .42, cr); v.mix([.085, .038, .034], leg * sst(.42, .22, v.y + (n - .5) * .1) * .88);
    if (tail > .1) { const t = sst(-.56, -.735, v.z) * .5 + sst(.68, .38, v.y) * .5; v.mix([.88, .46, .14], tail * sst(.60, .85, t + (n - .5) * .2)); v.em = .30 * tail * sst(.68, .98, t + (n - .5) * .15); v.fur *= 1 + .2 * tail; }
  },
  variants: { '': { back: [.245, .070, .042], mid: [.475, .165, .075], tan: [.580, .265, .115], cream: [.790, .640, .470], dark: [.100, .040, .034], eye: { iris: [.96, .70, .22], glow: .28 } } },
  keep: (x, y, z) => (z > .6 && y > .85 ? 2.5 : 0),
  pose(r, A, e) { const B = r.B, g = mwG, sn = idle(r, A, 1, 11), hw = A.ak === 'cast' ? max(A.pull, A.hit) : 0; r.rot(B.neck, .12 + sn * .62 - hw * .25, 0, 0); r.rot(B.neck1, sn * .3 - hw * .25, 0, 0); r.rot(B.head, -.10 + sn * .1 - hw * .15, 0, 0); AN.hunter(r, A, e, g); AN.quad(r, A, e, g); AN.hunterFeet(r, A, e, g); r.rot(B.jaw, -.03 - hw * .22, 0, 0); }
});
const mwG = { walk: 1.5, trot: 3.4, h: .74, rr: .14, crouch: .22, jaw: .66 };

// ===============================================================================================================
// 山豬 — wild boar: a third of it is head; high narrow shoulders falling away to small hips, short thin legs, dorsal bristles, curved tusks. Withers .93 m.
// 鐵甲山豬 — the same beast armoured with overlapping plates of ore-stained hide
// ===============================================================================================================
const BL = {
  body: [0, .580, -.05], hips: [0, .610, -.42], chest: [0, .590, .22], neck: [0, .640, .40], neck1: [0, .650, .52], head: [0, .640, .62], jaw: [0, .530, .690], ear: [.092, .775, .640],
  scap: [.070, .745, .25], hum: [.128, .455, .375], rad: [.135, .375, .245], mc: [.125, .180, .265], pawF: [.125, .052, .275],
  fem: [.098, .565, -.47], tib: [.132, .365, -.335], mt: [.118, .210, -.540], pawH: [.118, .052, -.512],
  tail: [[0, .665, -.625], [0, .610, -.695], [0, .490, -.725], [0, .370, -.715]], tails: 4
};
function boarBody(b, iron) {
  KIT.quadBones(b, BL);
  b.with({ res: .022, k: .07 }, () => {
    b.ell('chest', [0, .560, .12], [.180, .275, .350], { tag: 'ribs' }); b.ell('chest', [0, .745, .235], [.088, .150, .235], { rot: [.16, 0, 0], tag: 'hump', k: .09 });
    b.cap(['body', 'hips'], [0, .535, -.03], [0, .570, -.40], .205, .180, { flat: [[1, 0, 0], .84], tag: 'waist', k: .09 }); b.ell('body', [0, .455, -.10], [.140, .125, .30], { tag: 'belly', k: .08 });
    b.ell('hips', [0, .590, -.47], [.140, .175, .160], { rot: [-.2, 0, 0], tag: 'rump', k: .07 });
    b.cap(['chest', 'head'], [0, .640, .30], [0, .630, .62], .215, .150, { flat: [[1, 0, 0], .80], tag: 'neck', k: .09 }); b.cap(['chest', 'neck1'], [0, .480, .34], [0, .545, .60], .130, .110, { flat: [[1, 0, 0], .9], tag: 'neck', k: .07 });
    b.tube('tail', BL.tail, [.024, .015, .010, .012], { k: .02, tag: 'tail', res: .012, seg: 8 });
  });
  b.mirror(() => {
    b.with({ res: .019, k: .05 }, () => {
      b.ell('scap', [.108, .605, .275], [.058, .185, .120], { rot: [-.30, 0, .06], tag: 'shoulder', k: .06 }); b.cap(['scap', 'hum'], [.112, .52, .355], [.130, .435, .325], .082, .064, { flat: [[1, 0, 0], .8], tag: 'shoulder', k: .05 });
      b.cap(['hum', 'rad'], [.128, .455, .352], [.135, .378, .250], .066, .047, { tag: 'leg', k: .04, flat: [[1, 0, 0], .85] }); b.cap('hum', [.124, .485, .245], [.134, .385, .222], .055, .035, { tag: 'leg', k: .045, flat: [[1, 0, 0], .72] });
      b.ell('fem', [.106, .520, -.435], [.068, .175, .150], { rot: [-.30, 0, .08], tag: 'thigh', k: .06 }); b.cap(['fem', 'tib'], [.112, .475, -.385], [.131, .370, -.340], .095, .056, { flat: [[1, 0, 0], .72], tag: 'thigh', k: .05 }); b.cap(['fem', 'tib'], [.098, .545, -.555], [.122, .320, -.450], .055, .032, { flat: [[1, 0, 0], .75], tag: 'thigh', k: .05 });
    });
    b.with({ res: .0125, k: .024, tag: 'leg' }, () => {
      b.cap('rad', [.135, .375, .247], [.126, .190, .264], .045, .0255, { bulge: .004, flat: [[1, 0, 0], .84] }); b.ell(['rad', 'mc'], [.125, .180, .266], [.0265, .031, .028], { k: .014 });
      b.cap('mc', [.125, .178, .265], [.125, .062, .273], .0225, .0255, { k: .012 }); b.cap('tib', [.131, .365, -.340], [.119, .222, -.522], .050, .0215, { flat: [[1, 0, 0], .76], k: .035 }); b.cap('tib', [.126, .315, -.415], [.118, .228, -.556], .026, .0085, { k: .02 });
      b.ell(['tib', 'mt'], [.118, .211, -.542], [.0215, .030, .0265], { k: .014 }); b.cap('mt', [.118, .208, -.538], [.118, .062, -.514], .0205, .0250, { k: .012 });
      for (const [bn, x, z] of [['pawF', .125, .275], ['pawH', .118, -.512]]) { b.ell(bn, [x, .056, z + .006], [.030, .026, .030], { k: .012, tag: 'paw' });
        for (const s of [-1, 1]) { b.spike(bn, [x + s * .0135, .058, z + .006], [x + s * .0165, .0, z + .046], .0235, { col: [.060, .050, .045], col2: [.16, .13, .11], pow: .42, seg: 5, sides: 7, flat: [[1, 0, 0], .72], bend: [0, .004, .012], rough: .5, lod: 2 }); b.spike(bn, [x + s * .020, .070, z - .022], [x + s * .031, .030, z - .036], .0095, { col: [.06, .05, .045], pow: .5, seg: 3, sides: 5, lod: 0 }); } }
    });
  });
  // ---- head: one long wedge ending in the snout disc ----
  b.with({ res: .0115, k: .040, tag: 'head' }, () => {
    b.ell('head', [0, .665, .655], [.112, .115, .130], { k: .06, tag: 'skull' }); b.cap('head', [0, .625, .700], [0, .510, .985], .108, .056, { flat: [[1, 0, 0], .82], tag: 'snout', k: .05 }); b.cap('head', [0, .735, .690], [0, .553, .985], .052, .034, { tag: 'snout', k: .04 });
    b.ell('head', [0, .503, 1.016], [.0560, .0600, .0230], { rot: [.16, 0, 0], tag: 'disc', k: .010, res: .0080 }); b.box('head', [0, .496, 1.075], [.09, .09, .036], .006, { rot: [.16, 0, 0], cut: true, k: .007, res: .008, tag: 'disc' }); b.cap('jaw', [0, .520, .690], [0, .437, .945], .074, .033, { flat: [[1, 0, 0], .95], tag: 'jaw', k: .016, res: .0105 });
  });
  b.mirror(() => {
    b.with({ res: .0115, k: .035, tag: 'head' }, () => {
      b.ell('head', [.076, .575, .665], [.050, .098, .092], { rot: [.15, .1, 0], tag: 'cheek', k: .05 }); b.cap('head', [.078, .650, .735], [.052, .590, .860], .026, .020, { k: .035, tag: 'cheek' }); b.cap('head', [.071, .700, .735], [.050, .672, .775], .019, .015, { k: .022, res: .009 });
      b.cap('head', [.046, .497, .860], [.036, .478, .965], .031, .025, { k: .018, tag: 'lip', res: .0090 }); b.ell('head', [.058, .505, .885], [.018, .022, .034], { k: .018, tag: 'lip', res: .009 });       // the upper lip lifts over the tusk
    });
    b.group(.02, () => b.with({ res: .0080, tag: 'ear' }, () => { b.cap('ear', [.090, .765, .640], [.150, .905, .618], .050, .011, { flat: [[.42, -.05, .9], .40], bulge: .010, k: .015 }); b.cap('ear', [.102, .768, .664], [.156, .888, .634], .036, .004, { flat: [[.42, -.05, .9], .55], bulge: .007, k: .007, cut: true, tag: 'earIn' }); }));
    b.lidEye('head', [.0705, .6620, .7690], .0135, [.86, .16, .52], { gaze: [.70, .04, .72], open: [.0150, .0082], tilt: -.35, lid: .0042, iris: iron ? [.70, .26, .10] : [.26, .15, .07], sclera: [.12, .08, .06], irisR: .88, glow: iron ? .25 : 0, lidCol: [.055, .045, .04], res: .0052 });
    b.ell('head', [.0210, .5030, 1.0400], [.0095, .0150, .022], { cut: true, k: .004, res: .0058, tag: 'nostril', rot: [0, .25, 0] });
    const K = iron ? 1.35 : 1, TK = { mode: 'bone', col: [.40, .33, .22], col2: iron ? [.58, .55, .50] : [.86, .80, .66], rough: .24, sides: 8, seg: 9, lod: 2, pow: .62, flat: [[.4, 0, .9], .78] };
    b.spike('jaw', [.040, .470, .890], [.112 + .02 * (K - 1), .600 + .10 * (K - 1), .835 - .04 * (K - 1)], .0175 * K, as({ bend: [.050, .012, .062] }, TK)); b.spike('head', [.050, .498, .862], [.108, .560, .860], .0155 * K, as({ bend: [.028, -.022, .010] }, TK));
    b.cap('jaw', [.060, .5080, .745], [.034, .4690, .975], .0050, .0044, { cut: true, k: .006, res: .0072 }); b.point('cheek', [.088, .560, .70]); b.point('lip', [.046, .4760, .90]); b.point('gland', [.066, .602, .845]);
    for (let i = 0; i < 9; i++) { const u = i / 8; b.strip('ear', [[.100 + .042 * u, .775 + .105 * u, .640 - .012 * u], [.125 + .048 * u, .800 + .110 * u, .625 - .03 * u], [.150 + .045 * u, .800 + .115 * u, .600 - .03 * u]], [.006, .007, .0005], [0, .3, 1], { mode: 'hair', col: [.10, .08, .07], col2: [.34, .27, .20], seg: 3, lod: 0 }); }
  });
  b.mouth('jaw', [.056, .5070, .755], [.030, .4685, .968], { gap: .0058, res: .0080 });
  // tail tassel and the standing comb of bristles from the brow to the loins
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; b.strip('tail3', [[cos(a) * .008, .385, -.716 + sin(a) * .008], [cos(a) * .020, .330, -.712 + sin(a) * .020], [cos(a) * .016, .255, -.705 + sin(a) * .016]], [.008, .012, .001], [-sin(a), 0, cos(a)], { mode: 'hair', col: [.09, .07, .06], col2: [.20, .15, .11], seg: 4, lod: 1 }); }
  const N = iron ? 24 : 64; for (let i = 0; i < N; i++) { const u = i / (N - 1), z = .69 - u * (iron ? .36 : 1.0) + .016 * (fr(i * .618) - .5), y = z > .24 ? lerp(.790, .895, sst(.66, .26, z)) : lerp(.895, .745, sst(.24, -.36, z)), x = ((i * 7) % 5 - 2) * .010, l = (.055 + .080 * sst(.66, .3, z) * sst(-.38, .05, z)) * (.62 + .45 * fr(i * .7548)), c = (i * 5) % 3; b.strip(z > .56 ? 'head' : z > .38 ? 'neck' : z > .02 ? 'chest' : z > -.22 ? 'body' : 'hips', [[x, y - .020, z], [x * 1.8, y + l * .46, z - l * .55], [x * 3.2, y + l * .56, z - l * 1.45]], [.0125, .0145, .0015], i % 3 ? [.35 * (i % 3 - 1.5), .5, 1] : [1, 0, .3], { mode: 'hair', col: [[.080, .062, .052], [.11, .085, .068], [.07, .055, .05]][c], col2: [[.36, .285, .205], [.46, .37, .27], [.24, .19, .15]][c], cup: .25, seg: 3, lod: 1 }); }
  if (iron) {      // plates: shells that follow the trunk, each rising towards its rear edge over the next one
    const E = [[.560, .12, .180, .275, .350], [.745, .235, .088, .150, .235], [.555, -.25, .172, .190, .36], [.590, -.47, .150, .180, .165], [.635, .44, .172, .205, .30]], TR = (x, y, z) => { let d = 9; for (const q of E) { const u = x / q[2], v = (y - q[0]) / q[3], w = (z - q[1]) / q[4], k = Math.sqrt(u * u + v * v + w * w), g = Math.sqrt(u * u / q[2] / q[2] + v * v / q[3] / q[3] + w * w / q[4] / q[4]) || 1, t = k * (k - 1) / g, h = max(0, .10 - abs(d - t)) / .10; d = min(d, t) - h * h * h * .10 / 6; } return d; };
    const PL = [[.50, .13], [.36, .15], [.205, .15], [.06, .15], [-.09, .15], [-.24, .15], [-.39, .15], [-.53, .12]];
    PL.forEach(([z1, w], i) => { const bn = z1 > .42 ? 'neck' : z1 > .1 ? 'chest' : z1 > -.2 ? 'body' : 'hips', yl = i < 2 ? .60 : i > 5 ? .52 : .545;
      b.sdf(bn, [0, .70, z1 - w * .5], .34, (x, y, z) => { const lean = (y - .7) * .22, q = (z1 + lean - z) / w, zig = .022 * abs(fr((x * (x > 0 ? 1 : -1)) * 9 + .1) - .5), sg = abs(fr(Math.atan2(x, y - .45) * 2.3 + (i & 1) * .5) - .5) * .17; return max(TR(x, y, z) - .018 - .020 * clamp(q, 0, 1) + max(0, .013 - sg) * .9, (q - 1) * w, -q * w - .012, yl + .05 * sin(z * 9 + 1) + zig - y); }, { k: .004, res: .0125, tag: 'plate', sk: .03 }); });
    b.mirror(() => b.sdf('head', [.0, .72, .70], .15, (x, y, z) => { const n = [0, .72, .52]; return max((y - .738) * .84 + (z - .70) * .54 - .020 + x * x * 2.0, abs(x) - .070 + (z - .66) * .16, .60 - z, z - .845 + abs(x) * .5, .69 - y); }, { k: .006, res: .0105, tag: 'plate' }));
  }
}
function boarCoat(v, V) {
  const back = V.back || [.185, .145, .112], mid = V.mid || [.345, .270, .200], tan = V.tan || [.520, .415, .300], pale = V.pale || [.600, .510, .400], blk = V.black || [.058, .048, .043], skin = V.skin || [.270, .185, .165];
  const y = v.y, z = v.z, leg = max(v.w('leg'), v.w('paw')), hd = min(1, v.w('head') + v.w('skull') + v.w('cheek') + v.w('jaw') + v.w('snout') + v.w('lip') + v.w('disc')), ear = min(1, v.w('ear') + v.w('earIn')), tail = v.w('tail'), n = v.fbm(7, 3), n2 = v.fbm(24, 7), ax = abs(v.x);
  const top = .86 - sst(.2, -.5, z) * .12 - sst(.28, .62, z) * .10, up = sst(-.42, .0, y - top + (n - .5) * .16);
  v.base(mid).mix(tan, sst(.36, .70, n) * .62 * sst(.95, .5, up)).mix(back, sst(.45, .95, up + (n2 - .5) * .3) * .85).mix(pale, sst(.34, .05, up) * .35 * (1 - leg)); v.mark(back, min(.5, .5 * sst(.25, .85, up + (n2 - .5) * .45)) * (1 - leg));
  v.mix(blk, leg * sst(.50, .30, y + (n2 - .5) * .1) * .92); v.mix([.30, .22, .155], sst(.34, .10, y + (n - .5) * .2) * .38);                         // dried mud on belly and legs
  { const cr = sst(.05, .015, ax) * sst(-.4, .0, z) * sst(.2, .8, v.ny); v.fur = .034 + .026 * sst(.7, 1, up) + .010 * n + .050 * cr; v.tip = .75 * sst(.2, .8, up); v.lean = .72 - .34 * cr; } v.fur = lerp(v.fur, .012 + .016 * sst(.25, .5, y), leg);
  if (tail > .3) v.fur = .010;
  if (hd > .02) {
    const sn = sst(.74, .92, z), r = v.r, g = v.g, bl = v.bl, pat = v.pat, ck = v.near('cheek', .02, .12); v.pat = 0;
    v.base(mix3(mid, tan, .35)).mix(back, sst(.0, .7, v.ny + (n2 - .5) * .5) * .7).mix(blk, sn * sst(.35, .8, n2 + .2 * v.ny + .1) * .55); v.mix(pale, gs(ax - .085, .03) * gs(y - .575 + (z - .75) * .55, .035) * sst(.93, .78, z) * .75); v.mix(tan, ck * .3);          // pale stripe from the mouth back over the jowl
    v.mix(blk, v.near('eye', .018, .040) * .9); v.fur = lerp(.030, .0055, sst(.68, .88, z)) + ck * .022; v.tip = .6 * (1 - sn); v.lean = .80; v.fur *= 1 - v.near('eye', .017, .028);
    const lip = v.near('lip', .02, .10) * sst(.010, .002, abs(y - (.5075 - (z - .755) * .18)) - .003); v.mix(blk, lip * .9); if (lip > .5) v.fur = .001;
    v.r = lerp(r, v.r, hd); v.g = lerp(g, v.g, hd); v.bl = lerp(bl, v.bl, hd); v.pat = max(v.pat, pat * (1 - hd)); v.comb((ax > .02 ? v.side : 0) * .25, .15 * sn - .1, -1, hd * .6);
    if (v.w('disc') > .45 || v.w('nostril') > .3) { v.base(skin).mix(mul3(skin, .45), sst(.3, .75, n2) * .5).mix([.06, .04, .04], v.w('nostril')); v.fur = 0; v.mode = 'skin'; v.rough = .36; v.pat = 0; }
  }
  if (ear > .05) { const f = min(1, ear), inn = sst(.1, .7, v.nz * .9 + v.nx * v.side * .42) * sst(.78, .81, y); v.pat *= 1 - f; v.mix(back, f * .8).mix(skin, f * inn * .55); v.fur = lerp(v.fur, .010 + .012 * inn, f); v.ao = max(v.ao, .45 * f); v.trans = f * .4 * v.thin; v.comb(0, 1, -.3, f * .8); }
  const pl = v.w('plate');
  if (pl > .02) { const f = sst(.25, .6, pl), rst = sst(.42, .70, v.fbm(9, 11) + .25 * (1 - v.ao)), e = sst(.6, .95, v.ao) * sst(.45, .75, n2); v.pat *= 1 - f; v.mix(V.plate || [.300, .295, .290], f).mix([.250, .125, .065], f * rst * .75).mix([.46, .45, .43], f * e * .35); v.fur *= 1 - f; v.tip *= 1 - f; if (f > .5) { v.mode = 'metal'; v.metal = .8 * (1 - rst); v.rough = .42 + .3 * rst; v.pat = 0; } }
  wetParts(v, skin, blk);
}
const mul3 = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const boarG = { walk: 1.35, trot: 2.7, h: .58, rr: .19, lift: .085, stride: .92, bounce: .9, flex: .55, sway: .8, look: .75, tail: 2.2, tailUp: .35 };
// charging beasts: paw the ground with the head down, run through the dash, hook upwards with the tusks
function boarPose(r, A, e) {
  const B = r.B, k = A.ak, pl = A.pull, ht = A.hit, s = r.st, dash = k === 'dash', sd = (e.seed || 0) < .5 ? 1 : -1, root = idle(r, A, 1, 6), fl = A.fl || 0; let jaw = .03 * (1 + A.br) * (s.run || 0) + root * .05 * (1 + sin(A.t * 9));
  r.rot(B.neck, .08 + root * .32, 0, 0); r.rot(B.head, root * .34 + sin(A.t * 4.3) * .05 * root, sin(A.t * 1.9) * .12 * root, 0); if (root > 0) r.crouch += root * .02;
  if (dash) { r.crouch += pl * .055; r.rot(B.body, pl * .07 - ht * .02, 0, 0); r.rot(B.neck, pl * .30 + ht * .20, 0, 0); r.rot(B.head, pl * .28 - ht * .05, 0, 0); r.mov(B.body, 0, 0, -pl * .07 + ht * .06); jaw += .12 * pl + .1 * ht; }
  else { r.crouch += pl * .045; r.rot(B.neck, pl * .38 - ht * .34, sd * (pl * .22 - ht * .20), 0); r.rot(B.head, pl * .24 - ht * .38, sd * (pl * .28 - ht * .30), sd * (pl * .22 - ht * .34)); r.rot(B.chest, -ht * .10, sd * pl * .06, 0); r.mov(B.body, 0, 0, -pl * .09 + ht * .17); jaw += .22 * ht + .1 * pl; }
  if (fl > 0) { r.rot(B.neck, fl * .10, fl * sd * .3, 0); r.rot(B.head, -fl * .25, fl * sd * .2, 0); r.rot(B.body, 0, 0, fl * .08); r.crouch += fl * .03; jaw += fl * .25; }
  AN.quad(r, A, e, boarG);
  if (dash && pl > .3 && ht <= 0) { const L = r.legs[sd > 0 ? 1 : 3], c = fr(A.t * 1.9), u = pl, z = c < .55 ? lerp(.10, -.14, c / .55) : lerp(-.14, .10, sst(0, 1, (c - .55) / .45)); L.tz += z * u; L.ty += (c < .55 ? .004 : .085 * sin((c - .55) / .45 * PI)) * u; L.lp += (c > .5 ? .5 : .1) * u; L.fp += (c > .5 ? .8 : .2) * u; }
  const d = A.die; if (d > 0) { const q = AN.fall(r, A, B.body, boarG.h, boarG.rr, s.side || 1); r.rot(B.neck, -q * .12, 0, 0); r.rot(B.head, -q * .05, 0, 0); jaw = lerp(jaw, .22, q); for (let i = 0; i < 4; i++) { r.legs[i].lp += q * .3; r.legs[i].fp += q * .35; } }
  r.rot(B.jaw, jaw - .02, 0, 0);
}
const BOAR0 = { furMax: .11, coat: boarCoat, pose: boarPose, tipCol: [.62, .50, .36], tipAmt: .5, sheen: .55, strand: 1.7, furFreq: 17, wet: .3, aoR: .12, thinR: .02, keep: (x, y, z) => (z > .72 ? 1.6 : 0) };
KIT.register('boar', as({}, BOAR0, { resK: 1.8, tris: [15500, 4200, 1000], body: b => boarBody(b, false), variants: { '': {} } }));
KIT.register('ironboar', as({}, BOAR0, { resK: 1.97, tris: [19000, 5200, 1200], body: b => boarBody(b, true), variants: { '': { back: [.150, .138, .130], mid: [.265, .238, .215], tan: [.400, .345, .285], pale: [.47, .42, .37], skin: [.215, .165, .155] } }, scale: 1.06 }));

// ===============================================================================================================
// 野兔 — brown hare (long ears, long thighs, amber eyes) and 垂耳兔 — the white lop rabbits of the flower meadows. One bounding gait
// ===============================================================================================================
const HL = {
  body: [0, .175, -.02], hips: [0, .168, -.115], chest: [0, .158, .085], neck: [0, .190, .145], neck1: [0, .218, .178], head: [0, .248, .208], jaw: [0, .229, .232], ear: [.014, .278, .218],
  scap: [.020, .188, .098], hum: [.034, .130, .132], rad: [.037, .098, .096], mc: [.034, .044, .116], pawF: [.034, .013, .126],
  fem: [.034, .152, -.118], tib: [.060, .118, -.022], mt: [.052, .040, -.158], pawH: [.052, .012, -.048], tail: [[0, .172, -.205], [0, .185, -.235], [0, .200, -.255]], tails: 2
};
const LP = {
  body: [0, .135, -.03], hips: [0, .128, -.12], chest: [0, .122, .06], neck: [0, .152, .105], neck1: [0, .176, .126], head: [0, .202, .142], jaw: [0, .180, .168], ear: [.024, .246, .140],
  scap: [.024, .150, .080], hum: [.038, .095, .110], rad: [.040, .070, .080], mc: [.035, .032, .100], pawF: [.034, .012, .110],
  fem: [.042, .115, -.108], tib: [.074, .086, -.020], mt: [.058, .034, -.145], pawH: [.058, .012, -.045], tail: [[0, .128, -.215], [0, .142, -.238], [0, .155, -.250]], tails: 2
};
// both are modelled standing a little tall, so that the hind legs are clear of the belly when the skin weights are made; the poses let them sink by LU again
const LU = .030, lup = L => { for (const k of ['body', 'hips', 'chest', 'neck', 'neck1', 'head', 'jaw', 'ear', 'scap', 'hum', 'fem']) L[k][1] += LU; for (const p of L.tail) p[1] += LU; L.rad[1] += .020; L.mc[1] += .008; L.tib[1] += .010; L.tib[2] -= .004; L.mt[2] -= .008; return L; };
lup(HL); lup(LP);
const up_ = (b, fn) => b.xf([0, 0, 0], 1, [0, LU, 0], fn);
function lagoLegs(b, L, k) {            // k = thickness
  const P = (n, dx, dy, dz) => [L[n][0] + (dx || 0), L[n][1] + (dy || 0), L[n][2] + (dz || 0)];
  b.mirror(() => {
    b.with({ res: .0074, k: .010, tag: 'leg' }, () => {
      b.cap(['hum', 'rad'], P('hum', -.002, .004), P('rad'), .0185 * k, .0125 * k, { k: .014 }); b.cap('rad', P('rad'), P('mc', 0, .004), .0120 * k, .0082 * k); b.cap('mc', P('mc'), P('pawF', 0, .004), .0085 * k, .0092 * k, { k: .006 });
      b.cap('tib', P('tib', -.002), P('mt', 0, .010, .010), .0225 * k, .0110 * k, { flat: [[1, 0, 0], .8], k: .012, w: 2 }); b.cap('mt', P('mt', 0, -.006, .006), P('pawH', 0, .002), .0128 * k, .0105 * k, { flat: [[0, 1, 0], .82], k: .008 });
    });
    b.with({ res: .0056, k: .005, tag: 'paw' }, () => {
      b.ell('pawF', P('pawF', 0, -.001, .006), [.0100 * k, .0085, .0145]); b.ell('pawH', P('pawH', 0, -.001, .012), [.0130 * k, .0092, .0230 * k]);
      for (const s of [-1, 0, 1]) { b.cap('pawF', P('pawF', s * .0055 * k, -.002, .010), P('pawF', s * .0068 * k, -.0045, .0205 - abs(s) * .002), .0050, .0042); b.cap('pawH', P('pawH', s * .0075 * k, -.001, .022), P('pawH', s * .0088 * k, -.0040, .0385 - abs(s) * .003), .0062, .0050); }
    });
  });
}
function lagoFace(b, H, o) {            // H = [y, z] of the nose tip; lateral eyes, cleft lip, whiskers
  b.mirror(() => {
    b.lidEye('head', o.eye, o.r, [1, .12, .30], { gaze: [1, .06, .34], open: [o.r * 1.06, o.r * .80], tilt: -.12, lid: o.r * .22, iris: o.iris, sclera: [.10, .07, .05], irisR: .93, pupil: 0, lidCol: o.lid, res: o.r * .36 });
    b.ell('head', [.0042, H[0] + .0008, H[1] - .0010], [.0022, .0030, .0034], { cut: true, k: .0018, res: .0022, tag: 'nostril', rot: [0, .5, -.5] });
    for (let i = 0; i < 6; i++) b.rod('head', [[.0085 + (i % 3) * .001, H[0] - .006 - (i % 3) * .0026, H[1] - .010 - (i >> 1) * .003], [.034 + i * .001, H[0] - .006 - (i % 3) * .006, H[1] - .012 - i * .003], [.064 + i * .002, H[0] - .010 - (i % 3) * .011, H[1] - .024 - i * .004]], [.00034, .00025, 0], as({}, WHISK, { col: o.wh || WHISK.col }));
    b.point('mouth', [.004, H[0] - .013, H[1] - .008]);
  });
  b.ell('head', [0, H[0], H[1] - .0035], [.0062, .0046, .0052], { k: .003, res: .0030, tag: 'nose' }); b.cap('head', [0, H[0] - .003, H[1] + .0015], [0, H[0] - .013, H[1] - .003], .0010, .0010, { cut: true, k: .0016, res: .0024 });
  b.ell('jaw', [0, H[0] - .0195, H[1] - .024], [.0100, .0070, .0180], { tag: 'jaw', k: .005, res: .0050 }); b.cap('head', [-.0085, H[0] - .0135, H[1] - .012], [.0085, H[0] - .0135, H[1] - .012], .0011, .0011, { cut: true, k: .002, res: .0030, tag: 'lipLine' });
}
function hareBody(b) {
  KIT.quadBones(b, HL); lagoLegs(b, HL, 1); up_(b, () => hareTrunk(b));
}
function hareTrunk(b) {
  b.mirror(() => b.bone('ear1', 'ear', [.0235, .340, .206], { flow: [0, 1, -.1] }));
  b.with({ res: .0125, k: .026 }, () => {
    b.ell('chest', [0, .160, .055], [.045, .056, .090], { rot: [-.12, 0, 0], tag: 'ribs' }); b.ell(['body', 'hips'], [0, .172, -.070], [.050, .062, .098], { rot: [.10, 0, 0], tag: 'loin', k: .035 }); b.ell('hips', [0, .150, -.145], [.044, .058, .060], { tag: 'rump', k: .03 });
    b.cap(['neck', 'head'], [0, .185, .118], [0, .240, .205], .040, .026, { tag: 'neck', k: .028 }); b.ell('chest', [0, .150, .115], [.034, .042, .036], { tag: 'neck' }); b.ell('tail0', [0, .190, -.228], [.015, .021, .026], { rot: [.6, 0, 0], tag: 'tail', k: .010, res: .009 });
  });
  b.mirror(() => b.with({ res: .0105, k: .018 }, () => {
    b.ell('scap', [.030, .150, .108], [.017, .046, .034], { rot: [-.35, 0, 0], tag: 'shoulder' }); b.ell('fem', [.040, .120, -.098], [.026, .064, .066], { rot: [-.35, 0, .1], tag: 'thigh', k: .018, w: 2 }); b.cap(['fem', 'tib'], [.045, .112, -.070], [.058, .096, -.030], .040, .026, { flat: [[1, 0, 0], .72], tag: 'thigh', k: .018, w: 2 });
  }));
  b.with({ res: .0068, k: .013, tag: 'head' }, () => { b.ell('head', [0, .256, .230], [.0265, .0290, .0400], { tag: 'skull', k: .018 }); b.cap('head', [0, .2490, .252], [0, .2385, .2970], .0210, .0148, { flat: [[1, 0, 0], .84], tag: 'muzzle' }); });
  b.mirror(() => {
    b.ell('head', [.0085, .2325, .2920], [.0098, .0092, .0125], { tag: 'muzzle', k: .006, res: .0046 }); b.ell('head', [.0170, .242, .236], [.0130, .0190, .0230], { tag: 'cheek', k: .012, res: .0066 });
    b.group(.008, () => b.with({ res: .0044, tag: 'ear' }, () => { b.cap('ear', [.0135, .272, .2200], [.0225, .335, .2060], .0110, .0165, { flat: [[.75, 0, .66], .40], k: .010 }); b.cap('ear1', [.0225, .335, .2060], [.0320, .412, .1900], .0165, .0050, { flat: [[.75, 0, .66], .36], bulge: .003, k: .010 });
      b.cap('ear', [.0190, .283, .2290], [.0285, .336, .2135], .0060, .0118, { flat: [[.75, 0, .66], .46], cut: true, k: .004, tag: 'earIn' }); b.cap('ear1', [.0285, .336, .2135], [.0360, .400, .1955], .0118, .0025, { flat: [[.75, 0, .66], .46], bulge: .002, cut: true, k: .004, tag: 'earIn' }); }));
  });
  lagoFace(b, [.2400, .3140], { eye: [.0215, .2620, .2560], r: .0088, iris: [.50, .30, .10], lid: [.12, .09, .07] });
}
function lopBody(b) {
  KIT.quadBones(b, LP); lagoLegs(b, LP, 1.22); up_(b, () => lopTrunk(b));
}
function lopTrunk(b) {
  b.mirror(() => { b.bone('ear1', 'ear', [.058, .240, .146], { flow: [.1, -1, .1] }); b.bone('ear2', 'ear1', [.074, .195, .154], { flow: [0, -1, .1] }); });
  b.with({ res: .0125, k: .030 }, () => {
    b.ell('chest', [0, .125, .020], [.064, .074, .098], { tag: 'ribs' }); b.ell(['body', 'hips'], [0, .133, -.075], [.078, .086, .100], { tag: 'loin', k: .04 }); b.ell('hips', [0, .110, -.140], [.066, .074, .066], { tag: 'rump', k: .035 });
    b.cap(['neck', 'head'], [0, .150, .075], [0, .195, .135], .056, .038, { tag: 'neck', k: .03 }); b.ell('chest', [0, .118, .092], [.050, .056, .042], { tag: 'neck' }); b.ell('tail0', [0, .140, -.222], [.025, .027, .026], { tag: 'tail', k: .008, res: .010 });
  });
  b.mirror(() => b.with({ res: .0110, k: .020 }, () => { b.ell('scap', [.040, .120, .090], [.022, .048, .036], { tag: 'shoulder' }); b.ell('fem', [.056, .090, -.090], [.034, .066, .072], { rot: [-.25, 0, .1], tag: 'thigh', k: .020, w: 2 }); b.cap(['fem', 'tib'], [.060, .078, -.064], [.072, .066, -.028], .044, .030, { flat: [[1, 0, 0], .8], tag: 'thigh', k: .020, w: 2 }); }));
  b.with({ res: .0074, k: .016, tag: 'head' }, () => { b.ell('head', [0, .213, .158], [.0440, .0430, .0510], { tag: 'skull', k: .024 }); b.ell('head', [0, .2010, .1950], [.0285, .0270, .0290], { tag: 'muzzle' }); });
  b.mirror(() => {
    b.ell('head', [.0130, .1935, .2110], [.0150, .0135, .0150], { tag: 'muzzle', k: .007, res: .0052 }); b.ell('head', [.0290, .1960, .1660], [.0200, .0265, .0310], { tag: 'cheek', k: .016, res: .0072 });
    b.group(.010, () => b.with({ res: .0062, tag: 'ear' }, () => { b.cap(['ear', 'ear1'], [.0140, .2320, .1410], [.0560, .2350, .1470], .0215, .0195, { flat: [[-.2, 1, 0], .58], k: .016 }); b.cap(['ear1', 'ear2'], [.0580, .2330, .1475], [.0760, .1880, .1560], .0195, .0250, { flat: [[1, .25, .1], .42], k: .012 }); b.cap('ear2', [.0760, .1880, .1560], [.0800, .1420, .1660], .0250, .0135, { flat: [[1, .1, .1], .42], bulge: .002, k: .012 }); }));
  });
  lagoFace(b, [.2010, .2290], { eye: [.0385, .2160, .1800], r: .0108, iris: [.10, .065, .05], lid: [.34, .26, .24], wh: [.75, .73, .70] });
}
function hareCoat(v) {
  const y = v.y, z = v.z, hd = min(1, v.w('head') + v.w('skull') + v.w('cheek') + v.w('muzzle') + v.w('jaw')), ear = min(1, v.w('ear') + v.w('earIn')), leg = max(v.w('leg'), v.w('paw')), n = v.fbm(26, 3), n2 = v.fbm(70, 7), up = sst(-.6, .7, v.ny + (n - .5) * .8), blk = [.075, .060, .050], cream = [.850, .810, .730];
  v.base([.455, .355, .235]).mix([.545, .400, .245], sst(.4, .7, n) * .6).mix([.255, .195, .135], up * .62).mix(cream, sst(-.35, -.85, v.ny + (n - .5) * .3) * (1 - .6 * hd)); v.mix([.560, .370, .215], v.w('neck') * sst(.1, .7, v.ny) * .7); v.mix(blk, up * sst(.52, .66, n2) * .55 * (1 - hd) * (1 - leg));
  v.mix([.60, .47, .32], leg * .7).mix(cream, v.w('paw') * .35 + leg * sst(-.2, -.8, v.ny) * .6); v.fur = lerp(.017 + .006 * n, .0045, leg); v.tip = .5 * up; v.lean = .74;
  if (v.w('tail') > .3) { v.pat = 0; v.base(cream).mix(blk, sst(.0, .5, v.ny * .8 + v.nz * .6)); v.fur = .020; v.lean = .4; }
  if (hd > .02) { const ey = v.dist('eye'); v.mix(cream, gs(ey - .0145, .0035) * .55 + v.w('jaw') * .9 + v.near('mouth', .003, .014) * .7); v.mix(blk, sst(.0115, .0088, ey) * .8); v.fur = lerp(v.fur, .0075 - .0045 * v.w('muzzle'), hd); v.fur *= 1 - sst(.0125, .0085, ey); v.lean = .84; }
  if (ear > .05) { const inn = sst(.25, .8, v.nx * v.side * .75 + v.nz * .66), t = sst(.405, .422, y + (n2 - .5) * .012); v.pat *= 1 - ear; v.base([.44, .345, .235]).mix([.60, .48, .37], inn * .7).mix(cream, gs(inn - .5, .2) * .35).mix(blk, t * .95); v.fur = .0024 + .003 * sst(.33, .31, y); v.trans = .75 * v.thin; v.ao = max(v.ao, .6 * ear); v.comb(0, 1, -.1, .9); }
  wetParts(v, [.30, .20, .17], blk);
}
function lopCoat(v, V) {
  const hd = min(1, v.w('head') + v.w('skull') + v.w('cheek') + v.w('muzzle') + v.w('jaw')), ear = v.w('ear'), leg = max(v.w('leg'), v.w('paw')), n = v.fbm(18, 3), W = [.845, .835, .810], WS = [.780, .760, .715], C = V.patch, blk = [.24, .19, .18];
  v.base(W).mix(WS, sst(.45, .7, n) * .15 + sst(.0, -.8, v.ny) * .4); v.fur = .021 + .006 * n; v.lean = .50; v.fur = lerp(v.fur, .0065, leg); if (v.w('tail') > .3) { v.fur = .024; v.lean = .3; }
  if (C) { const sad = sst(.44, .56, v.fbm(8, V.seed || 4, 2) + .10 * v.ny - .22 * v.w('neck') - (v.z > .05 && hd < .3 ? .25 : 0)) * (1 - leg) * (1 - v.w('tail')); v.mark(C, sad * (1 - hd)); if (hd > .1) v.mark(C, sst(.030, .015, v.near('eye', 0, .001) ? 0 : v.dist('eye')) * hd); v.mark(C, ear); }
  if (hd > .02) { const ey = v.dist('eye'); v.fur = lerp(v.fur, .0105 - .0055 * v.w('muzzle') + .006 * v.w('cheek'), hd); v.fur *= 1 - sst(.0155, .0105, ey); v.lean = .70; v.mix([.72, .56, .53], sst(.0145, .0112, ey) * .8); }
  if (ear > .05) { const inn = sst(.1, -.7, v.nx * v.side) * sst(.265, .245, v.y); v.pat *= 1 - inn; v.mix([.80, .62, .57], inn * .75); v.fur = lerp(v.fur, .0075 - .005 * inn, ear); v.trans = .7 * v.thin * ear; v.ao = max(v.ao, .55 * ear); v.lean = .8; v.comb(0, -1, .1, .8 * ear); }
  wetParts(v, [.78, .52, .50], blk);
}
// bounding gait. c = place in the cycle (0 = gathered on the hind feet, push … .28, stretched flight, landing on the forefeet .62, hind feet swing past them, 1 = 0);
// a = amount 0..1, hop = height of the trunk, L = ground covered in one cycle (model units)
function bound(r, c, a, hop, L) {
  const B = r.B, sw = min(L * .30, .15), up = hop * sin(PI * clamp((c - .10) / .66, 0, 1)) * a, pit = (-.42 * gs(c - .24, .15) + .34 * gs(c - .64, .14)) * a, ext = (gs(c - .38, .17) - .8 * gs(c - .90, .13)) * a, sq = (gs(c - .06, .07) + gs(c - .97, .06) * .6 + gs(c - .72, .06) * .5) * a;
  r.mov(B.body, 0, up - sq * .018, 0); r.rot(B.body, pit, 0, 0); r.rot(B.hips, ext * .42, 0, 0); r.rot(B.chest, -ext * .16, 0, 0); r.rot(B.neck, -pit * .5, 0, 0); r.rot(B.head, -pit * .4, 0, 0);
  for (let i = 0; i < 4; i++) {
    const g = r.legs[i], hind = !g.front, st = g.side > 0 ? 0 : hind ? .015 : .07; let q = fr(c + 1 - st), z, y, lp; g.on = true;
    if (hind) { const b = min(.28, 1.25 * sw / L); if (q < b) { const u = q / b; z = -1.25 * sw * u; y = 0; lp = 1.15 * u * u; } else { const u = (q - b) / (1 - b), s = sst(.12, .92, u); z = -1.25 * sw + 1.25 * sw * s + sw * .22 * sin(PI * s) * s; y = up * (1 - s * .5) + .045 * sin(PI * min(1, u * 1.1)); lp = 1.15 * (1 - sst(.15, .8, u)); } }
    else if (q < .62) { const u = q / .62, s = sst(.1, .95, u); z = sw * 1.15 * s; y = up * .95 + .040 * sin(PI * u) + .012 * sin(PI * min(1, q * 6)) * (1 - s); lp = .9 * sin(PI * min(1, u * 1.15)) * (1 - .4 * s); } else { const b = min(.30, 1.5 * sw / L), u = (q - .62) / b, w = (q - .62 - b) / (.38 - b); z = u < 1 ? sw * 1.15 - L * b * u : (sw * 1.15 - L * b) * (1 - sst(0, 1, w)); y = u < 1 ? 0 : .030 * sin(PI * w); lp = u < 1 ? .4 * u * u : .4 + .3 * sin(PI * w) - .4 * w; }      // both pairs stand still on the ground while the body passes over them
    g.tx = g.rx; g.tz = g.rz + z * a; g.ty = g.ry + y * a; g.lp = lp * a; g.fp = lp * a * (hind ? .9 : 1.2);
  }
  return up;
}
// sit up on the haunches: k 0..1, the trunk turns about the hips and the forepaws hang before the chest
function sitUp(r, k, ang) {
  if (k < .002) return; const B = r.B, R = r.rest, b = B.body * 3, h = B.hips * 3, y = R[h + 1] - R[b + 1], z = R[h + 2] - R[b + 2], t = -ang * k, c = cos(t), s = sin(t); r.rot(B.body, t, 0, 0); r.mov(B.body, 0, y - (y * c - z * s) - .012 * k, z - (y * s + z * c)); r.rot(B.neck, -t * .30, 0, 0); r.rot(B.neck1, -t * .25, 0, 0); r.rot(B.head, -t * .36, 0, 0);
  for (let i = 0; i < 4; i++) { const g = r.legs[i]; if (!g.front) continue; g.follow = max(g.follow, sst(0, .5, k)); g.lp += .9 * k; g.fp += 1.5 * k; g.tz -= .006 * k; }
}
function lagoLook(r, A, w, gl) {       // head and eyes: the player when near, slow glances otherwise
  const B = r.B, n1 = sin(A.t * .37 + 1.3) * sin(A.t * .23), y = r.spring((A.look > 0 ? clamp(A.lookYaw, -1, 1) * A.look * .6 : 0) + n1 * .4 * gl + (A.yaw || 0), 1.8, .85) * w, p = r.spring(A.look > 0 ? clamp(A.lookPitch, -.4, .3) * A.look * .5 : 0, 1.6, .9) * w; r.rot(B.neck, p * .3, y * .35, 0); r.rot(B.head, p * .5, y * .65, y * .1);
}
function harePose(r, A, e) {
  const B = r.B, s = r.st, v = s.v, run = sst(.05, .5, v), fast = sst(1.5, 5, v), L = .34 + .26 * v; s.ph = fr(s.ph + v * r.dt / L); if (run < .02) s.ph += (Math.round(s.ph) - s.ph) * min(1, r.dt * 8);
  const nib = idle(r, A, 1, 5), al = r.spring(A.look > .5 && run < .1 ? .8 : idle(r, A, 2, 8), 1.1, .9) * (1 - run) * (1 - A.die), d = A.die;
  bound(r, fr(s.ph), run, .05 + .13 * fast, L); sitUp(r, clamp(al, 0, 1), .95); r.rot(B.neck, nib * .55 * (1 - al), 0, 0); r.rot(B.head, nib * .25 * (1 - al) + sin(A.t * 13) * .025 * nib + .10 * run, 0, 0); lagoLook(r, A, 1 - run, 1);
  if (A.fl > 0) { r.rot(B.body, 0, 0, A.fl * .2); r.crouch += A.fl * .02; }
  // a cornered hare: gathers itself with flat ears, then darts forward, boxes with the forepaws and snaps
  const pl = A.pull * (1 - d), ht = A.hit * (1 - d); if (pl + ht > .001) { r.crouch += .022 * pl - .012 * ht; r.mov(B.body, 0, .030 * ht, .115 * ht - .035 * pl); r.rot(B.body, .10 * pl - .24 * ht, 0, 0); r.rot(B.neck, -.35 * pl + .50 * ht, 0, 0); r.rot(B.head, .22 * pl + .12 * ht, 0, 0); r.rot(B.jaw, .14 * pl + .62 * ht, 0, 0); for (let i = 0; i < 4; i++) { const g = r.legs[i]; if (g.front) { g.tz += .13 * ht; g.ty = (g.ty || 0) + (.075 + .03 * g.side) * ht; g.lp += .5 * ht; g.fp += .6 * ht; } } }
  const ep = r.spring(-1.05 * fast - .30 * run - .75 * nib * .3 - .9 * pl - .7 * ht, 3.2, .5), tw = sin(A.t * 1.7) > .9 ? sin(A.t * 34) * .12 : 0, br = A.br; for (const [S, k] of [['L', 1], ['R', -1]]) { r.rot(B['ear' + S], ep * .75 + .05 * sin(A.t * .9 + k), k * tw, k * (-.12 + ep * .12)); r.rot(B['ear1' + S], ep * .35 + .03 * sin(A.t * 1.3 + k), 0, 0); }
  r.scl(B.chest, 1 + br * .022, 1 + br * .016, 1); r.scl(B.hips, 1 + br * .012, 1 + br * .01, 1); r.scl(B.jaw, 1, 1 + .1 * nib * sin(A.t * 22), 1); r.rot(B.tail0, -.3 * run, 0, 0);
  AN.slope(r, A, e, .3); if (d <= 0) AN.settle(r, A, e, B.body, 1);
  const nose = .5 + .5 * sin(A.t * 24); r.mov(B.head, 0, .0006 * nose * (1 - run), 0); r.mov(B.body, 0, -r.crouch - LU * (1 - .75 * run) * (1 - .6 * clamp(al, 0, 1)), 0);
  if (d > 0) { const q = AN.fall(r, A, B.body, .17, .045, s.side || 1); for (let i = 0; i < 4; i++) { const g = r.legs[i]; g.tz += (g.front ? .05 : -.07) * q; g.lp += q * .5; g.fp += q * .7; } r.rot(B.neck, q * .2, 0, 0); r.rot(B.earL, -.6 * q, 0, 0); r.rot(B.earR, -.6 * q, 0, 0); }
}
// the meadow rabbits: e.rb = the engine's rabbit (st, hop, fast, sit, stun, ear, look …), see rabbits() below
function lopPose(r, A, e) {
  const B = r.B, R = e.rb || null, t = A.t, hopping = !!(R && R.st === 'hop'), u = hopping ? min(1, R.hop) : 0, fast = R && R.fast ? 1 : 0, a = r.spring(hopping ? 1 : 0, 9, 1), run = !R ? sst(.05, .5, r.st.v) : a, c = R ? (hopping ? u : 1) : fr(r.st.ph = r.st.ph + r.st.v * r.dt / .6);
  const stun = R ? min(1, R.stun * 2) : 0, sit = r.spring(R && R.sit && !hopping ? 1 : R && R.calm > (typeof time === 'number' ? time : 0) && !hopping ? .7 : 0, 1.3, .85), nib = idle(r, A, 1, 4) * (1 - sit) * (1 - run);
  bound(r, c, max(run, hopping ? .999 : 0), fast ? .20 : .13, fast ? .9 : .5); sitUp(r, clamp(sit, 0, 1), .80); r.rot(B.neck, nib * .55, 0, 0); r.rot(B.head, nib * .20 + sin(t * 13) * .03 * nib, 0, 0); A.yaw = R ? R.look * .6 : 0; lagoLook(r, A, 1 - run, .5); A.yaw = 0;
  AN.slope(r, A, e, .25); AN.settle(r, A, e, B.body, 1);
  if (stun > 0) { r.rot(B.body, 0, 0, sin(t * 11) * .16 * stun); r.rot(B.head, .1 * stun, sin(t * 8) * .35 * stun, cos(t * 8) * .3 * stun); }
  const lift = -.75 * sin(PI * clamp(u * 1.05, 0, 1)) * (hopping ? 1 : 0) + (R ? clamp(R.ear, -1, 1) * .25 : 0), ep = r.spring(lift, 4.5, .28), er = r.spring(-(r.st.turn || 0) * .08, 3, .3), br = A.br; for (const [S, k] of [['L', 1], ['R', -1]]) { r.rot(B['ear' + S], er * .5, 0, k * (-ep * .70 + .03 * sin(t * 1.1 + k)) - sit * k * .06); r.rot(B['ear1' + S], er + sit * .30, 0, k * -ep * .65); r.rot(B['ear2' + S], er * 1.2, 0, k * -ep * .35 + k * .02 * sin(t * 1.4 + k)); }
  r.scl(B.chest, 1 + br * .025, 1 + br * .018, 1); r.scl(B.hips, 1 + br * .018, 1 + br * .014, 1); r.mov(B.head, 0, .0008 * sin(t * 26) * (1 - run), 0); r.mov(B.body, 0, -LU * (1 - .6 * run) * (1 - .6 * clamp(sit, 0, 1)), 0);
}
const LAGO = { furMax: .034, tipAmt: .4, sheen: .7, strand: 1.2, furFreq: 40, wet: .35, aoR: .035, thinR: .009 };
KIT.register('hare', as({}, LAGO, { relief: .7, resK: 1.16, tris: [10000, 2600, 700], body: hareBody, coat: hareCoat, pose: harePose, tipCol: [.72, .60, .42], variants: { '': {} }, keep: (x, y, z) => (z > .22 ? 1.5 : 0) }));
KIT.register('rabbit', as({}, LAGO, { relief: .28, resK: 1.16, tris: [10000, 2600, 700], body: lopBody, coat: lopCoat, pose: lopPose, tipCol: [.95, .94, .92], variantOf: e => e.rb ? ['', '', '', 'fawn', '', 'grey', ''][(e.rb.seed * 7.13 | 0) % 7] : '', variants: { '': {}, fawn: { patch: [.560, .395, .240], seed: 4 }, grey: { patch: [.330, .310, .300], seed: 9 } }, keep: (x, y, z) => (z > .16 && y > .14 ? 1.5 : 0) }));

// the engine keeps its rabbits in RB.list (behaviour, petting and hits stay in src/engine.html); the kit draws them
const RBF = { d: 0, main: true, flash: 0, dis: 0, rim: 0, frozen: false, cmf: null }, RBA = { t: 0, ph: 0, mv: 0, br: 0, pull: 0, hit: 0, wp: 0, ak: '', fl: 0, hi: true, die: 0 }, RBS = [];
function rabbits() {
  if (typeof RB === 'undefined' || !RB.list || !KIT.gl.ok) return; const c = S.cam.pos, L = RB.list, q = typeof qName === 'string' ? qName : 'med', ul = XX.ultra(), far = q === 'low' ? 45 : ul ? 130 : 75, cap = q === 'low' ? 8 : ul ? 30 : 16; RBS.length = 0;
  for (let i = 0; i < L.length; i++) { const r = L[i]; if (r.dead) continue; const d = hyp(r.x - c[0], r.z - c[2]); r._d = d; if (d > far) continue; r._v = !XX.sphereVisible || XX.sphereVisible(r.x, r.y + .2, r.z, .5); if (r._v || d < 14 && KIT.hasShadow()) RBS.push(r); }
  if (!RBS.length) return; if (!KIT.ready('rabbit')) { KIT.want('rabbit'); return; }
  if (RBS.length > cap) { RBS.sort((a, b) => a._d - b._d); RBS.length = cap; }
  for (const r of RBS) {
    const e = r._fig || (Object.defineProperty(r, '_fig', { value: { T: { model: 'rabbit' }, type: 'rabbit', x: 0, y: 0, z: 0, yaw: 0, sc: 1, h: .42, r: .28, seed: r.seed * .01, air: 0, fl: 0, dieT: -1, alive: true, aggro: false, state: 'idle', rb: r }, enumerable: false, writable: true }), r._fig); let y = (r.yaw - e.yaw) % TAU; if (y > PI) y -= TAU; else if (y < -PI) y += TAU;
    if (e.t0 !== XX.time) { const dt = e.t0 == null ? 1 : clamp(XX.time - e.t0, 0, .2); e.yaw += y * (e.t0 == null ? 1 : 1 - Math.exp(-dt * 16)); e.t0 = XX.time; } e.x = r.x; e.y = r.y; e.z = r.z; e.sc = r.sc; RBA.t = XX.time + r.seed; RBA.br = sin(RBA.t * 5.5); RBA.mv = r.st === 'hop' ? 1 : 0; RBF.d = r._d; RBF.main = r._v; RBF.flash = clamp(r.flash * .7, 0, 1); KIT.add(e, RBA, RBF);
  }
}
{ const end = KIT.end; KIT.end = function () { try { rabbits(); } catch (err) { if (XX.logErr) XX.logErr('beasts.rabbits', err); } return end(); }; }
if (typeof window.drawRabbits === 'function') { const old = window.drawRabbits; window.drawRabbits = function (refl) { if (KIT.off || KIT.gl.fail || KIT.errors.rabbit) return old(refl); }; }

// ===============================================================================================================
// 石蟾 — a toad as large as a calf that has sat so long that slabs of rock, moss and jade have grown on it; 熔岩赤蟾 — the same under a crust of basalt with fire in the cracks
// ===============================================================================================================
function toadLimbs(b) {
  b.mirror(() => {
    b.bone('arm', 'body', [.255, .310, .150], { flow: [.6, -.7, -.3] }); b.bone('rad', 'arm', [.430, .235, .050], { flow: [-.1, -.8, .6] }); b.bone('han', 'rad', [.385, .040, .270], { flow: [-.4, -.1, 1] });
    b.bone('fem', 'hips', [.175, .330, -.335], { flow: [.7, 0, .7] }); b.bone('tib', 'fem', [.475, .330, -.075], { flow: [-.3, -.7, -.7] }); b.bone('mt', 'tib', [.375, .085, -.390], { flow: [.3, 0, 1] }); b.bone('fot', 'mt', [.470, .045, -.120], { flow: [.3, 0, 1] });
    b.with({ res: .020, k: .035, tag: 'leg' }, () => {
      b.cap(['arm', 'rad'], [.250, .305, .155], [.425, .240, .055], .095, .070, { k: .05 }); b.cap('rad', [.428, .235, .052], [.390, .075, .245], .074, .050, { bulge: .010 });
      b.cap(['fem', 'tib'], [.180, .330, -.320], [.465, .325, -.085], .130, .078, { bulge: .016, k: .055 }); b.cap('tib', [.470, .320, -.085], [.385, .110, -.375], .080, .052, { bulge: .020 }); b.cap('mt', [.380, .085, -.385], [.462, .052, -.135], .050, .042, { flat: [[0, 1, 0], .80] });
    });
    b.group(.016, () => b.with({ res: .0135, k: .012, tag: 'paw' }, () => {
      b.ell('han', [.380, .042, .285], [.054, .030, .050]); for (const [a, l] of [[-1.05, .115], [-.40, .140], [.20, .145], [.80, .115]]) { const x = sin(a), z = cos(a); b.cap('han', [.380 + x * .03, .038, .290 + z * .025], [.380 + x * l, .016, .285 + z * l], .0230, .0155); b.ell('han', [.380 + x * l, .016, .285 + z * l], [.0205, .015, .0205]); }
      b.ell('fot', [.476, .040, -.095], [.056, .026, .062]); for (const [a, l] of [[-.70, .110], [-.28, .160], [.10, .205], [.48, .180], [.88, .130]]) { const x = sin(a + .15), z = cos(a + .15); b.cap('fot', [.476 + x * .03, .034, -.090 + z * .03], [.476 + x * l, .014, -.095 + z * l], .0210, .0140); b.ell('fot', [.476 + x * l, .014, -.095 + z * l], [.0185, .014, .0185]); }
      b.ell('fot', [.500, .018, -.005], [.085, .0125, .092], { rot: [0, .25, 0], tag: 'web', k: .010 });
    }));
  });
}
function toadBody(b, lava) {
  b.bone('body', null, [0, .340, -.050], { flow: [0, -.2, -1] }); b.bone('hips', 'body', [0, .360, -.270], { flow: [0, -.3, -1] }); b.bone('head', 'body', [0, .420, .120], { flow: [0, 0, -1] }); b.bone('jaw', 'head', [0, .375, .135], { flow: [0, 0, -1] }); b.bone('sac', 'body', [0, .260, .260], { flow: [0, -.5, -1] }); for (let i = 0; i < 6; i++) b.bone('tg' + i, i ? 'tg' + (i - 1) : 'head', [0, .368 + .0008 * i, .200 + .044 * i]);
  toadLimbs(b);
  b.with({ res: .027, k: .09 }, () => {
    b.ell('body', [0, .350, -.050], [.350, .245, .370], { rot: [-.12, 0, 0], tag: 'trunk' }); b.ell('body', [0, .215, -.010], [.350, .165, .350], { tag: 'belly' }); b.ell('hips', [0, .390, -.290], [.215, .175, .200], { rot: [.35, 0, 0], tag: 'trunk' }); b.ell('hips', [0, .285, -.400], [.150, .130, .120], { tag: 'trunk' });
  });
  b.with({ res: .021, k: .045, tag: 'head' }, () => {
    b.ell('head', [0, .455, .230], [.285, .130, .215], { k: .08 }); b.ell('head', [0, .425, .375], [.235, .090, .150]); b.ell('jaw', [0, .335, .275], [.275, .085, .245], { tag: 'jaw', k: .035 }); b.ell('sac', [0, .255, .300], [.190, .085, .170], { tag: 'sac', k: .05 });
  });
  b.mirror(() => {
    b.ell('head', [.205, .535, .060], [.078, .058, .150], { rot: [.15, .28, 0], tag: 'gland', k: .022, res: .017 });
    b.ell('head', [.182, .535, .275], [.090, .078, .095], { k: .03, tag: 'head', res: .017 }); b.cap('head', [.105, .545, .330], [.150, .600, .240], .026, .030, { k: .025, tag: 'head', res: .015 });
    b.lidEye('head', [.200, .560, .285], .0600, [.80, .30, .52], { gaze: [.72, .10, .68], open: [.0600, .0420], tilt: -.10, lid: .012, iris: lava ? [.98, .58, .10] : [.78, .56, .16], sclera: [.10, .07, .04], irisR: .93, pupil: -1, glow: lava ? .55 : .14, lidCol: lava ? [.13, .06, .05] : [.22, .20, .15], res: .0130 });
    b.ell('head', [.048, .470, .505], [.0105, .0085, .018], { cut: true, k: .005, res: .0085, tag: 'nostril', rot: [.3, .4, 0] });
    // warts: a double row along the spine, smaller ones scattered over the flanks and thighs
    for (let i = 0; i < 27; i++) { const u = fr(i * .618 + .11), w = fr(i * .3819 + .27), z = .04 - u * .48, a = .25 + w * 1.15, R = .335 * Math.sqrt(max(.05, 1 - (z + .06) * (z + .06) / .19)), h = z < -.16 ? .37 : .355, s = .019 + .019 * fr(i * .77 + .3) * (1.2 - w * .5), o = 1.05 + .10 * sst(-.05, -.25, z) * sst(1.3, .6, a); b.ell(z < -.2 ? 'hips' : 'body', [sin(a) * R * o, h + cos(a) * R * .74 * o, z], [s, s * .9, s], { k: .009, res: .0135, tag: 'wart' }); }
    for (const [x, y, z, s] of [[.36, .425, -.18, .021], [.42, .405, -.11, .018], [.30, .435, -.25, .019], [.45, .30, -.24, .016], [.36, .335, .10, .018], [.45, .25, .10, .015], [.25, .45, .165, .014], [.265, .43, .09, .017]]) b.ell(z < -.05 ? (z < -.2 && x > .4 ? 'tib' : 'fem') : x > .4 ? 'rad' : x > .3 ? 'arm' : 'head', [x, y, z], s, { k: .010, res: .0135, tag: 'wart' });
    b.point('eye2', [.200, .560, .285]);
  });
  b.mouth('jaw', [.330, .3920, .130], [.300, .3780, .600], { gap: .0095, tongue: false, res: .0150 });
  b.rod(['tg0', 'tg1', 'tg2', 'tg3', 'tg4', 'tg5'], [[0, .364, .180], [0, .366, .300], [0, .372, .420]], [.050, .036, .030], { mode: 'skin', col: [.55, .20, .19], col2: [.72, .32, .29], rough: .18, seg: 20, sides: 8, lod: 2 }); b.ball('tg5', [0, .372, .425], [.050, .022, .052], { mode: 'skin', col: [.66, .27, .25], rough: .15, lod: 1 });
  // the load on its back
  const RK = lava ? [[[-.090, .600, -.020], [.120, .060, .110], .5, .12], [[.120, .585, -.070], [.095, .070, .100], -.6, -.18], [[-.020, .600, -.190], [.110, .066, .095], .2, .02], [[-.165, .520, -.200], [.085, .050, .095], .9, .38], [[.165, .510, -.225], [.085, .055, .085], -.3, -.36], [[.020, .530, -.345], [.105, .060, .080], .7, 0], [[-.220, .490, -.040], [.060, .045, .080], .1, .6], [[.235, .490, .010], [.055, .040, .070], .4, -.62]]
    : [[[-.070, .598, -.040], [.135, .052, .120], .5, .12], [[.130, .570, -.110], [.090, .060, .105], -.7, -.25], [[-.040, .575, -.215], [.115, .058, .085], .2, .10], [[.040, .520, -.350], [.095, .050, .070], .8, -.04], [[-.205, .505, -.150], [.070, .042, .090], 1.1, .5]];
  RK.forEach(([c, h, ry, rz], i) => b.box(c[2] < -.18 ? 'hips' : 'body', c, h, .022, { rot: [.10 + .22 * sin(i * 2.3) - c[2] * -.9, ry, rz + .10 * cos(i * 3.1)], tag: 'rock', k: .010, res: .0185, sk: .02 }));
  const GM = lava ? { col: [.34, .07, .03], col2: [1, .56, .16], em: .62, rough: .2 } : { col: [.10, .36, .27], col2: [.56, .88, .72], em: .20, rough: .16 };
  for (const [a, t, r, bn] of lava ? [[[-.03, .62, -.10], [-.07, .80, -.17], .036, 'body'], [[.06, .60, -.14], [.12, .74, -.22], .026, 'body'], [[-.12, .56, -.24], [-.20, .68, -.33], .026, 'hips']] : [[[-.02, .58, -.12], [-.05, .800, -.20], .036, 'body'], [[.05, .58, -.13], [.115, .725, -.18], .026, 'body'], [[-.07, .57, -.15], [-.155, .705, -.225], .024, 'body'], [[.02, .54, -.27], [.045, .665, -.385], .024, 'hips'], [[.15, .53, -.20], [.225, .630, -.250], .018, 'hips']]) b.gem(bn, a, t, r, GM);
  if (!lava) { for (let i = 0; i < 15; i++) { const a = i * 2.4, x = -.12 + .11 * sin(a) * (1 + (i % 3) * .3), z = -.05 + .12 * cos(a * 1.3), l = .05 + .035 * (i % 4) / 3; b.strip(z < -.18 ? 'hips' : 'body', [[x, .632 - abs(x) * .22, z], [x * 1.08, .632 + l - abs(x) * .22, z + .012 * sin(i)], [x * 1.2 + .03 * sin(i * 3), .632 + l * 1.35 - abs(x) * .22, z + .05 * cos(i * 2)]], [.0065, .0065, .0006], [cos(i), 0, sin(i)], { mode: 'leaf', col: [.13, .20, .06], col2: [.36, .46, .16], seg: 4, lod: 0, trans: .5 }); }
    b.strip('hips', [[.155, .53, -.29], [.20, .66, -.33], [.27, .73, -.38], [.36, .70, -.42]], [.004, .020, .026, .001], [.4, .3, -1], { mode: 'leaf', col: [.12, .22, .08], col2: [.30, .44, .15], cup: .3, seg: 7 }); b.strip('hips', [[.150, .53, -.30], [.13, .67, -.37], [.10, .74, -.46], [.08, .69, -.55]], [.004, .018, .023, .001], [1, .2, 0], { mode: 'leaf', col: [.11, .20, .07], col2: [.34, .44, .16], cup: .3, seg: 7 }); }
}
function toadCoat(v, V) {
  const n = v.fbm(5, 3), n2 = v.fbm(17, 7), bl = sst(.15, -.75, v.ny) * sst(.42, .26, v.y), wart = v.w('wart'), rock = v.w('rock'), leg = max(v.w('leg'), v.w('paw')), lava = V.lava;
  v.fur = 0; v.mode = 'pebble'; v.rough = .52; v.base(V.mid).mix(V.dark, sst(.48, .62, n + .10 * (n2 - .5) + .05 * v.ny) * .85).mix(V.light, sst(.36, .22, n) * .55).mix(V.pale, bl * (.75 + .3 * n2)); v.mix(V.wart, wart * .75); v.mix(V.dark, sst(.35, .8, v.ny) * .25);
  if (leg > .1) v.mix(V.dark, leg * sst(.55, .75, stripe(v.x * 5.5 - v.z * 4.0 + n * .8, .3, .2)) * .7 * (1 - bl)); if (v.w('gland') > .3) v.mix(V.wart, v.w('gland') * .55 * (.5 + n2)); if (v.w('web') > .4) { v.trans = .5; v.mix(V.light, .3); }
  v.mix(V.pale, v.w('sac') * sst(.33, .26, v.y) * .8); v.mix(V.dark, v.near('eye2', .066, .085) * .4);
  if (lava) { const c = 1 - abs(v.fbm(6.5, 21, 3) - .5) * 14, up = sst(-.55, .1, v.ny + v.y - .25), cr = max(0, c) * up * (1 - .4 * leg); v.mix([.95, .30, .05], cr * .9); v.em = max(v.em, cr * .8); v.mix([.90, .34, .07], bl * .35); v.em = max(v.em, bl * .16 + v.w('sac') * .12); }
  if (rock > .05) { const f = sst(.3, .65, rock); v.em *= 1 - f; v.mix(mix3(V.rock, V.rock2, sst(.35, .65, n2)), f); if (f > .5) { v.mode = 'stone'; v.rough = .82; if (!lava) { v.mark([.165, .215, .070], sst(.34, .62, v.fbm(9, 5) * .7 + v.ny * .38)); } else { const e = sst(.60, .30, v.ao); v.mix([1, .42, .08], e * .8); v.em = e * .7; } } }
  else if (!lava) v.mark([.170, .205, .075], .75 * sst(.60, .74, v.fbm(8, 5)) * sst(.4, .9, v.ny) * sst(.42, .5, v.y));
  if (v.w('nostril') > .4) v.mix([.05, .04, .03], .8); const m = v.mouth(); if (m > .05) { v.mix([.30, .10, .09], m); v.pat *= 1 - m; v.em *= 1 - m; if (m > .5) { v.mode = 'skin'; v.rough = .25; } } if (v.w('lid') > .6) { v.mode = 'skin'; v.rough = .4; }
}
function toadPose(r, A, e) {
  const B = r.B, s = r.st, t = A.t, v = s.v, k = A.ak, pl = A.pull, ht = A.hit, air = clamp((e.air || 0) / .5, 0, 1), d = A.die, act = 1 - sst(0, .4, max(pl, ht)), run = sst(.06, .45, v) * act, hopk = r.spring(v > .9 ? 1 : 0, 3, 1), L = lerp(.62, .75 + .22 * v, hopk), asc = r.spring(e.air || 0, 12, 1); s.va = lerp(s.va || 0, r.dt > 0 ? ((e.air || 0) - (s.a0 || 0)) / r.dt : 0, .4); s.a0 = e.air || 0;
  s.ph = fr(s.ph + v * r.dt / L); if (run < .02) s.ph += (Math.round(s.ph) - s.ph) * min(1, r.dt * 8); const c = s.ph, br = A.br, H = r.legs;
  // hop: push .0–.22, flight to .62, landing on the hands, hind feet drawn up under the body
  const up = .16 * sin(PI * clamp((c - .08) / .60, 0, 1)) * hopk * run, pit = (-.30 * gs(c - .20, .13) + .20 * gs(c - .64, .13)) * hopk * run, sq = (gs(c - .02, .07) + gs(c - 1, .06) + gs(c - .74, .06) * .6) * hopk * run, wk = (1 - hopk) * run;
  let y = up - sq * .04 - br * .004, rx = pit, z = 0; const crouch = (k === 'leap' ? pl * (1 - air) : k === 'bite' ? pl * .5 : pl * .4); y -= crouch * .085; rx += k === 'leap' ? -pl * .30 * (1 - air) : k === 'bite' ? pl * .10 - ht * .12 : k === 'cast' ? -pl * .22 + ht * .14 : 0; z += k === 'bite' ? -pl * .08 + ht * .10 : k === 'cast' ? -pl * .06 + ht * .10 : 0;
  rx += air * clamp(-s.va * .09, -.42, .42); y -= (k === 'leap' ? ht * (1 - air) * .10 : 0); r.mov(B.body, wk * .025 * sin(c * TAU), y, z); r.rot(B.body, rx, wk * .10 * sin(c * TAU), wk * .05 * cos(c * TAU));
  for (let i = 0; i < 4; i++) {
    const g = H[i], hind = !g.front, sd = g.side; g.on = true; g.tx = g.rx; g.tz = g.rz; g.ty = g.ry; g.lp = 0; g.fp = 0; 
    const hw = hopk * run;
    if (hw > .01) {      // on the ground a foot moves back by exactly what the body moves forward; the hind feet trail in flight, soles up, then swing under the belly
      if (hind) { const q = fr(c + .16); if (q < .38) { const u = max(0, (q - .16) / .22); g.tz += L * (.16 - q) * hw; g.lp = 1.5 * u * u * hw; } else { const u = (q - .38) / .62, w = sst(0, .22, u) * sst(.72, .30, u), b = sst(.25, .92, u); g.tz += (L * lerp(-.22, .16, b) - .20 * w) * hw; g.ty += (up * (1 - b) * .75 + .05 * sin(PI * min(1, u * 1.2))) * hw; g.lp = (1.5 * (1 - sst(.2, .75, u)) + .85 * w) * hw; } g.fp = g.lp; }
      else { const q = fr(c + .40); if (q < .30) g.tz += L * (.16 - q) * hw; else { const u = (q - .30) / .70, b = sst(.05, .85, u); g.tz += L * lerp(-.14, .16, b) * hw; g.ty += (up * .9 + .035 * sin(PI * u)) * hw; g.fp = .8 * sin(PI * u) * (1 - b * .5) * hw; } }
    }
    if (wk > .01) { const p = fr(c + (i === 0 || i === 3 ? 0 : .5)), b = .62, st = L * b; if (p < b) g.tz += st * (.5 - p / b) * wk; else { const q = (p - b) / (1 - b); g.tz += st * (-.5 + sst(0, 1, q)) * wk; g.ty += .07 * sin(PI * q) * wk; g.fp += .5 * sin(PI * q) * wk; } }
    if (air > 0) { const u = air * sst(-6, 3, s.va + 2); if (hind) { g.tx = lerp(g.tx, g.rx * .72, u); g.tz = lerp(g.tz, g.rz - .74, u); g.ty = lerp(g.ty, .16, u); g.lp = lerp(g.lp, 2.35, u); g.fp = lerp(g.fp, 2.5, u); } else { g.tz = lerp(g.tz, g.rz - .16 + .30 * (1 - u), air); g.ty = lerp(g.ty, .10, air); g.fp = lerp(g.fp, .9 * u, air); } }
    if (k === 'cast' && hind === false) g.tz += ht * .02 * sd;
  }
  AN.slope(r, A, e, .7); if (!air && d <= 0) AN.settle(r, A, e, B.body, 1);
  let hp = 0; const jaw = k === 'bite' ? sst(.0, .22, ht) * .62 + pl * .05 : k === 'cast' ? ht * .55 : k === 'leap' ? .05 * ht : 0, gu = .5 + .5 * sin(t * 7.5), sn = sin(t * .31) * sin(t * .17 + 1), fl = A.fl || 0;
  hp = (k === 'bite' ? -sst(0, .3, ht) * .24 : 0) - rx * .35 - fl * .15 + (A.look > 0 ? clamp(A.lookPitch, -.3, .2) * A.look * .4 : 0); r.rot(B.head, hp, clamp(r.spring(A.look > 0 ? clamp(A.lookYaw, -.7, .7) * A.look * .45 : sn * .18, 2, .9), -.4, .4) * (1 - pl), fl * .08); r.rot(B.jaw, jaw + fl * .10, 0, 0); r.rot(B.hips, -rx * .3 + sq * .15, 0, 0);
  const inf = r.spring(k === 'cast' ? pl : 0, 5, .5), q = 1 + .06 * gu * (1 - run) + inf * .85; r.scl(B.sac, 1 + (q - 1) * .7, q, 1 + (q - 1) * .75); r.scl(B.body, 1 + br * .022 + inf * .06 + fl * .04, 1 + br * .02, 1);
  // the tongue: six joints. It is thrown in a shallow arc, a wave runs out along it, and it comes back slack; it aims along the ground, up or down a slope
  if (k === 'bite' && ht > .02) {
    const sc = s.fs || 1, D = ht * 4.7 * (e.sc || 1) / sc, F = 4.7 * (e.sc || 1), gy = typeof hAt === 'function' && !(e.T.swim) ? clamp((hAt(e.x + sin(e.yaw) * F, e.z + cos(e.yaw) * F) - hAt(e.x, e.z)) / F, -.6, .6) : 0, back = e.state === 'recover' ? 1 : 0, am = ht * (.05 + (back ? .34 * (1 - ht) : .22 * (1 - ht)) + .03 * sin(t * 30)), w0 = back ? t * 9 : ht * 5; r.rot(B.tg0, -(rx + hp) + .045 * ht - (Math.atan(gy) - Math.atan(s.pit)) * ht, 0, 0); let ox = 0, oy = 0;
    for (let i = 1; i < 6; i++) { const u = i / 5, x = am * .8 * sin(u * 5.2 - w0) * u, y = am * 1.1 * sin(u * PI * .95) + am * .5 * sin(u * 7 - w0) * u; r.mov(B['tg' + i], x - ox, y - oy, D / 5); ox = x; oy = y; const q = 1 - (i < 5 ? .46 : -.9) * ht; r.scl(B['tg' + i], q, i < 5 ? q : 1 + .5 * ht, 1); } r.scl(B.tg0, 1 - .3 * ht, 1 - .4 * ht, 1);
  } else r.mov(B.tg0, 0, -.006, -.05);
  if (d > 0) { const w = sst(0, .34, d), a = w * w, sg = s.side || 1; r.rot(B.body, .10 * a, .3 * a * sg, sg * 2.98 * a); r.mov(B.body, -sg * .25 * a, .03 * a + .26 * sin(PI * a), 0); for (const g of H) { g.follow = max(g.follow, sst(.02, .3, w)); g.lp *= 1 - w; g.ty -= .10 * a; g.tx += g.side * .05 * a; g.fp = g.front ? .9 * a : -.5 * a; g.tz += (g.front ? -.05 : .10) * a; } r.rot(B.jaw, .16 * a, 0, 0); r.rot(B.head, -.14 * a, 0, 0); }
}
const TOAD0 = { mode: 'pebble', noFur: true, furMax: .01, relief: 1.2, aoR: .13, thinR: .03, coat: toadCoat, pose: toadPose, rig(r) { for (const s of ['L', 'R']) { r.addLeg('fem' + s, 'tib' + s, 'mt' + s, 'fot' + s, { front: false }); r.addLeg('arm' + s, 'rad' + s, null, 'han' + s, { front: true }); } }, keep: (x, y, z) => (z > .2 && y > .36 ? 1.6 : 0) };
KIT.register('toad', as({}, TOAD0, { resK: 1.9, tris: [17000, 4600, 1100], body: b => toadBody(b, false), variants: { '': { mid: [.390, .345, .240], dark: [.190, .165, .112], light: [.450, .400, .270], pale: [.640, .590, .450], wart: [.400, .270, .160], rock: [.365, .360, .335], rock2: [.250, .250, .240] } } }));
KIT.register('lavatoad', as({}, TOAD0, { resK: 1.88, tris: [17000, 4600, 1100], body: b => toadBody(b, true), scale: 1.05, variants: { '': { lava: 1, mid: [.330, .120, .075], dark: [.125, .065, .055], light: [.500, .205, .095], pale: [.680, .330, .160], wart: [.480, .180, .085], rock: [.115, .105, .105], rock2: [.185, .165, .160] } } }));

// ===============================================================================================================
// 碧羽靈雀 — a jay-sized spirit bird with two long tail streamers. Every flight feather is there; y = 0 is its middle (it only flies)
// ===============================================================================================================
function birdBody(b) {
  b.bone('body', null, [0, 0, 0], { flow: [0, -.1, -1] }); b.bone('neck', 'body', [0, .028, .080], { flow: [0, -.3, -1] }); b.bone('head', 'neck', [0, .052, .118], { flow: [0, .05, -1] }); b.bone('beak', 'head', [0, .044, .150]);
  b.bone('t0', 'body', [0, .004, -.112], { flow: [0, 0, -1] }); b.mirror(() => { b.bone('w0', 'body', [.030, .030, .050], { flow: [.5, 0, -1] }); b.bone('w1', 'w0', [.105, .034, .022], { flow: [.3, 0, -1] }); b.bone('w2', 'w1', [.200, .034, .058], { flow: [.6, 0, -.8] }); b.bone('w3', 'w2', [.265, .032, .050], { flow: [.8, 0, -.6] }); chain(b, 'st', 't0', [[.010, .006, -.150], [.020, .004, -.30], [.032, -.004, -.45], [.050, -.012, -.60]], 4); b.bone('ft', 'body', [.022, -.050, -.030], { flow: [0, 0, -1] }); });
  b.with({ res: .0085, k: .022 }, () => { b.ell('body', [0, -.004, .018], [.046, .050, .082], { rot: [-.12, 0, 0], tag: 'breast' }); b.cap(['body', 't0'], [0, .002, -.030], [0, .003, -.125], .040, .016, { tag: 'rump', flat: [[0, 1, 0], .8] }); b.cap(['body', 'neck'], [0, .018, .070], [0, .042, .105], .034, .025, { tag: 'breast' }); });
  b.with({ res: .0056, k: .012 }, () => { b.ell('head', [0, .055, .125], [.0250, .0250, .0295], { tag: 'head' }); b.ell('head', [0, .070, .108], [.012, .014, .026], { tag: 'head', rot: [.5, 0, 0] }); });
  b.spike('head', [0, .0535, .1445], [0, .0450, .1890], .0092, { mode: 'bone', col: [.10, .10, .11], col2: [.22, .20, .20], flat: [[1, 0, 0], .72], bend: [0, .006, 0], pow: .75, rough: .28, seg: 6 }); b.spike('beak', [0, .0465, .1440], [0, .0435, .1800], .0066, { mode: 'bone', col: [.09, .09, .10], flat: [[1, 0, 0], .8], pow: .7, rough: .3, seg: 4 });
  b.mirror(() => {
    b.with({ res: .0070, k: .012, tag: 'arm' }, () => { b.cap(['w0', 'w1'], [.026, .028, .048], [.105, .034, .022], .0205, .0135, { flat: [[0, 1, 0], .75], k: .018 }); b.cap(['w1', 'w2'], [.105, .034, .022], [.200, .034, .058], .0125, .0095, { flat: [[0, 1, 0], .8] }); b.cap(['w2', 'w3'], [.200, .034, .058], [.272, .032, .046], .0090, .0055, { flat: [[0, 1, 0], .8] }); });
    b.eye('head', [.0200, .0600, .1340], .0056, [.9, .12, .42], { iris: [.30, .12, .05], irisR: .95, sclera: [.08, .06, .05], seg: 7 });
    const F = (bn, a, dx, dz, l, w, fc, o) => { const n = hyp(dx, dz), x = dx / n, z = dz / n, dr = (o && o.dy) || -.012; b.strip(bn, [[a[0], a[1], a[2]], [a[0] + x * l * .5, a[1] + dr * .1, a[2] + z * l * .5], [a[0] + x * l * .86, a[1] + dr * .6, a[2] + z * l * .86], [a[0] + x * l, a[1] + dr, a[2] + z * l]], [w * .55, w, w * .86, w * .10], [z, 0, -x], as({ mode: 'feather', fc, cup: -.22, seg: 5, rough: .42, trans: .35, col: [.3, .5, .5], col2: [.1, .1, .12] }, o)); };
    for (let i = 0; i < 10; i++) { const u = i / 9; F(u < .45 ? 'w2' : 'w3', [.205 + .066 * u, .0325 - .0010 * i, .050 - .006 * u], .30 + 1.15 * u, -1 + .78 * u * u, .150 + .075 * sin(PI * min(1, u * .8 + .12)), .0135 - .003 * u, 'pri', { lod: 2 }); }       // primaries
    for (let i = 0; i < 9; i++) { const u = i / 8; F(u < .15 ? 'w0' : 'w1', [.080 + .120 * u, .0325 + .0004 * i, .024 + .026 * u], -.05 + .34 * u, -1, .118 + .018 * u, .0145, 'sec', { lod: 2 }); }
    for (let i = 0; i < 3; i++) F('w0', [.040 + .016 * i, .0335, .022], .02 + .04 * i, -1, .098 + .008 * i, .0145, 'sec', { lod: 1 });
    for (let i = 0; i < 13; i++) { const u = i / 12; F(u < .25 ? 'w0' : u < .72 ? 'w1' : 'w2', [.050 + .195 * u, .0455, .036 + .016 * sin(PI * u) + .010 * u], .05 + .75 * u * u, -1, .062 + .006 * (i % 2), .0120, 'cov', { lod: 1, dy: -.004 }); }
    for (let i = 0; i < 12; i++) { const u = i / 11; F(u < .28 ? 'w0' : u < .75 ? 'w1' : 'w2', [.045 + .180 * u, .0500, .044 + .010 * sin(PI * u) + .010 * u], .05 + .6 * u * u, -1, .034, .0105, 'les', { lod: 0, dy: -.003 }); }
    for (let i = 0; i < 4; i++) F('t0', [.003 + .003 * i, .005 - .0014 * i, -.118], .03 + .085 * i, -1, .165 - .012 * i, .0120, 'tai', { lod: 2 });
    b.strip(['st0', 'st1', 'st2', 'st3'], [[.007, .007, -.125], [.020, .004, -.30], [.032, -.004, -.45], [.050, -.012, -.60]], [.0055, .0058, .0062, .0105], [1, 0, 0], { mode: 'feather', fc: 'str', cup: -.2, seg: 14, lod: 2, trans: .4, rough: .4, col: [.3, .5, .5], col2: [.8, .9, .9] }); b.strip(['st3'], [[.047, -.0105, -.575], [.054, -.013, -.625], [.060, -.016, -.670]], [.008, .0200, .0015], [1, 0, .1], { mode: 'feather', fc: 'eye', cup: -.2, seg: 6, lod: 1, trans: .4, col: [.3, .5, .5], col2: [.8, .9, .9] });
    b.rod('ft', [[.020, -.044, -.022], [.021, -.050, -.050], [.020, -.043, -.074]], [.0045, .0026, .0020], { mode: 'skin', col: [.16, .13, .12], sides: 5, lod: 0 }); for (const a of [-.5, 0, .5]) b.rod('ft', [[.020, -.043, -.072], [.020 + a * .012, -.045, -.084], [.020 + a * .016, -.052, -.092]], [.0022, .0018, .0006], { mode: 'skin', col: [.14, .12, .11], sides: 4, seg: 3, lod: 0 });
  });
  for (let i = 0; i < 5; i++) b.strip('head', [[0, .074, .120 - i * .006], [0, .092 + .003 * i, .098 - i * .008], [0, .096 + .003 * i, .062 - i * .010]], [.0035, .0050, .0006], [1, .1, 0], { mode: 'feather', fc: 'cre', cup: -.3, seg: 4, lod: 1 });
}
const BV = { '': { back: [.105, .420, .355], fl: [.075, .310, .290], tip: [.050, .080, .095], cov: [.170, .560, .455], les: [.300, .690, .560], str: [.150, .520, .430], end: [.780, .900, .740], belly: [.860, .880, .800], mask: [.055, .075, .085] }, blue: { back: [.120, .300, .560], fl: [.085, .215, .455], tip: [.045, .060, .105], cov: [.200, .440, .720], les: [.420, .640, .850], str: [.170, .400, .690], end: [.850, .900, .950], belly: [.870, .880, .890], mask: [.050, .060, .090] } };
KIT.register('bird', {
  resK: 1, tris: [4600, 1500, 420], furMax: .012, mode: 'fur', tipCol: [.7, .9, .85], tipAmt: .15, sheen: 1.4, strand: .9, furFreq: 46, wet: .2, aoR: .03, thinR: .008, body: birdBody, scale: 1.12,
  variantOf: e => { const c = e.cmf && e.cmf.vfxCol; return c && c[2] > c[1] ? 'blue' : ''; }, variants: BV,
  hardPaint(o, V) { V = V.back ? V : BV['']; switch (o.fc) { case 'pri': case 'tai': return { col: V.fl, col2: V.tip }; case 'sec': return { col: V.fl, col2: V.cov }; case 'cov': return { col: V.cov, col2: V.back }; case 'les': return { col: V.les, col2: V.cov }; case 'str': return { col: V.fl, col2: V.str }; case 'eye': return { col: V.str, col2: V.end }; case 'cre': return { col: V.mask, col2: V.les }; } return null; },
  coat(v, V) { V = V.back ? V : BV['']; const n = v.fbm(40, 3), hd = v.w('head'), up = sst(-.25, .35, v.ny + (n - .5) * .3 - (v.z > .06 ? .2 : 0)); v.base(V.belly).mix(V.back, up).mix(V.les, v.w('breast') * gs(v.y + .002 - v.z * .3, .018) * .5); v.mix(V.back, v.w('arm')); v.mark(V.mask, hd * sst(.054, .066, v.y + (v.z - .12) * .25 + sst(.018, .024, v.z - .118) * .004)); v.fur = .0075 * (1 - .55 * hd) * (1 - .5 * v.w('arm')); v.lean = .82; v.tip = .5 * up; v.rough = .5; },
  pose(r, A, e) {
    const B = r.B, s = r.st, t = A.t + (e.seed || 0) * 9, cy = fr(t / 4.6), burst = r.spring(cy < .58 ? 1 : 0, 1.6, 1), w = 6.4, ph = t * w * TAU * .55, dn = cos(ph), f = burst, turn = r.spring(clamp(s.turn, -2, 2), 1.2, .9), soar = 1 - f;
    const amp = .80 * f, a0 = .10 + dn * amp + soar * .16, fold = max(0, -sin(ph)) * f;                                     // fold = upstroke: elbow and wrist close
    r.mov(B.body, 0, -dn * .018 * f, 0); r.rot(B.body, -.06 - .05 * f + sin(ph) * .035 * f, 0, clamp(turn * .75, -.75, .75)); r.rot(B.neck, .05, 0, 0); r.rot(B.head, .04 - sin(ph) * .03 * f, turn * .25 + sin(t * .9) * sin(t * .37) * .5, -clamp(turn * .6, -.6, .6));
    for (const [S, k] of [['L', 1], ['R', -1]]) { r.rot(B['w0' + S], 0, k * fold * .30, k * (a0 - fold * .10)); r.rot(B['w1' + S], 0, k * -fold * .62, k * (.05 + sin(ph) * .30 * f - soar * .10)); r.rot(B['w2' + S], sin(ph) * -.12 * f, k * fold * .85, k * (sin(ph) * .38 * f + soar * .10)); r.rot(B['w3' + S], 0, k * fold * .35, k * (sin(ph) * .20 * f + soar * .12)); for (let i = 0; i < 4; i++) r.rot(B['st' + i + S], sin(t * 5.2 - i * .9 + k * .5) * .055 + (i ? 0 : -.02) + sin(ph - i) * .03 * f, sin(t * 3.7 - i * .8 + k) * .05 - turn * .10, 0); }
    r.rot(B.t0, -.05 + sin(ph + .6) * .07 * f, 0, turn * .3); r.scl(B.body, 1 + A.br * .01, 1, 1);
  }
});

// ===============================================================================================================
// 靈鹿 — sika stag in summer coat: white spots, dark eel stripe, pale rump, four-point antlers whose tips keep a little light. Withers .97 m
// ===============================================================================================================
const DL = {
  body: [0, .800, -.05], hips: [0, .850, -.38], chest: [0, .800, .20], neck: [0, .915, .335], neck1: [0, 1.085, .455], head: [0, 1.255, .545], jaw: [0, 1.215, .585], ear: [.048, 1.305, .515],
  scap: [.050, .930, .205], hum: [.092, .700, .310], rad: [.098, .600, .205], mc: [.086, .335, .225], pawF: [.084, .082, .240],
  fem: [.078, .800, -.40], tib: [.104, .590, -.265], mt: [.086, .405, -.500], pawH: [.084, .082, -.455], tail: [[0, .865, -.525], [0, .815, -.575], [0, .740, -.590]], tails: 2
};
function deerBody(b) {
  KIT.quadBones(b, DL);
  b.with({ res: .0195, k: .055 }, () => {
    b.ell('chest', [0, .760, .115], [.118, .185, .265], { rot: [.08, 0, 0], tag: 'trunk' }); b.ell('chest', [0, .765, .245], [.092, .140, .115], { rot: [-.4, 0, 0], tag: 'trunk' }); b.cap(['body', 'hips'], [0, .775, -.04], [0, .805, -.33], .150, .122, { flat: [[1, 0, 0], .86], tag: 'trunk' }); b.cap(['chest', 'hips'], [0, .925, .16], [0, .915, -.36], .040, .044, { tag: 'trunk' }); b.ell('hips', [0, .825, -.435], [.108, .120, .125], { rot: [-.25, 0, 0], tag: 'rump' });
    b.cap(['chest', 'neck'], [0, .850, .225], [0, .960, .365], .122, .092, { flat: [[1, 0, 0], .74], tag: 'neck' }); b.cap(['neck', 'neck1'], [0, .950, .355], [0, 1.110, .460], .092, .070, { flat: [[1, 0, 0], .80], tag: 'neck' }); b.cap(['neck1', 'head'], [0, 1.095, .452], [0, 1.225, .525], .071, .054, { flat: [[1, 0, 0], .85], tag: 'neck', k: .04 });
    b.tube('tail', [[0, .870, -.520], [0, .815, -.575], [0, .735, -.590]], [.026, .023, .007], { tag: 'tail', res: .013, k: .02 });
  });
  b.mirror(() => {
    b.with({ res: .0185, k: .045 }, () => { b.ell('scap', [.078, .790, .230], [.045, .170, .095], { rot: [-.40, 0, .06], tag: 'trunk' }); b.cap(['scap', 'hum'], [.085, .765, .295], [.092, .690, .285], .072, .052, { flat: [[1, 0, 0], .75], tag: 'thigh' }); b.ell('fem', [.082, .745, -.385], [.058, .165, .140], { rot: [-.30, 0, .06], tag: 'thigh', k: .05 }); b.cap(['fem', 'tib'], [.088, .700, -.330], [.103, .595, -.275], .090, .050, { flat: [[1, 0, 0], .70], tag: 'thigh' }); b.cap(['fem', 'tib'], [.080, .745, -.490], [.092, .520, -.390], .054, .030, { flat: [[1, 0, 0], .75], tag: 'thigh' }); });
    b.with({ res: .0130, k: .024, tag: 'leg' }, () => {
      b.cap(['hum', 'rad'], [.092, .700, .290], [.098, .605, .212], .056, .040, { flat: [[1, 0, 0], .8], k: .035 }); b.cap('rad', [.098, .610, .215], [.087, .345, .226], .037, .0195, { bulge: .003, flat: [[1, 0, 0], .84] }); b.ell(['rad', 'mc'], [.086, .335, .227], [.0215, .029, .0235], { k: .012 }); b.cap('mc', [.086, .330, .225], [.084, .095, .238], .0165, .0155, { k: .010 }); b.ell('pawF', [.084, .082, .242], [.0195, .023, .0215], { k: .010, tag: 'fet' }); b.cap('pawF', [.084, .078, .243], [.084, .042, .262], .0165, .0185, { k: .008 });
      b.cap('tib', [.103, .585, -.280], [.087, .425, -.480], .044, .0195, { flat: [[1, 0, 0], .76], k: .035 }); b.cap('tib', [.098, .520, -.400], [.086, .420, -.515], .020, .0075, { k: .016 }); b.ell(['tib', 'mt'], [.086, .400, -.500], [.0190, .032, .0255], { k: .012 }); b.cap('mt', [.086, .400, -.497], [.084, .095, -.458], .0180, .0155, { k: .010 }); b.ell('pawH', [.084, .082, -.454], [.0195, .023, .0215], { k: .010, tag: 'fet' }); b.cap('pawH', [.084, .078, -.453], [.084, .042, -.434], .0165, .0185, { k: .008 });
    });
    for (const [bn, z] of [['pawF', .262], ['pawH', -.434]]) for (const s of [-1, 1]) { b.spike(bn, [.084 + s * .0098, .050, z - .004], [.084 + s * .0115, 0, z + .032], .0185, { col: [.055, .048, .044], col2: [.13, .11, .10], pow: .42, seg: 5, sides: 7, flat: [[1, 0, 0], .70], bend: [0, .003, .009], rough: .42, lod: 2 }); b.spike(bn, [.084 + s * .013, .076, z - .034], [.084 + s * .017, .050, z - .044], .0062, { col: [.06, .05, .045], pow: .5, seg: 3, sides: 5, lod: 0 }); }
  });
  b.with({ res: .0098, k: .026, tag: 'head' }, () => { b.ell('head', [0, 1.268, .575], [.052, .055, .082], { rot: [.30, 0, 0], k: .034 }); b.cap('head', [0, 1.250, .625], [0, 1.190, .765], .0405, .0270, { flat: [[1, 0, 0], .88], tag: 'muz' }); b.cap('head', [0, 1.283, .620], [0, 1.212, .762], .0200, .0190, { tag: 'muz' }); b.cap('jaw', [0, 1.214, .590], [0, 1.166, .740], .0330, .0165, { tag: 'jaw', k: .014 }); b.ell('head', [0, 1.198, .779], [.0225, .0185, .0170], { k: .010, tag: 'nose', res: .0070 }); });
  b.mirror(() => {
    b.with({ res: .0098, k: .020, tag: 'head' }, () => { b.ell('head', [.034, 1.236, .588], [.022, .042, .052], { rot: [.4, 0, 0] }); b.cap('head', [.040, 1.290, .610], [.030, 1.262, .655], .014, .011); b.cap('head', [.028, 1.305, .562], [.034, 1.335, .555], .017, .0145, { tag: 'ped', k: .012 }); });
    b.lidEye('head', [.0445, 1.2700, .6200], .0128, [.90, .14, .42], { gaze: [.86, .02, .50], open: [.0138, .0096], tilt: -.18, lid: .0032, iris: [.13, .075, .040], sclera: [.07, .05, .04], irisR: .95, pupil: -1, lidCol: [.06, .045, .04], res: .0050 }); b.ell('head', [.0135, 1.1980, .7900], [.0050, .0065, .0110], { cut: true, k: .003, res: .0045, tag: 'nostril', rot: [0, .6, .5] }); b.ell('head', [.0350, 1.2470, .6470], [.003, .004, .012], { cut: true, k: .004, res: .006, rot: [.5, 0, 0] });
    b.group(.012, () => b.with({ res: .0070, tag: 'ear' }, () => { b.cap('ear', [.046, 1.300, .512], [.110, 1.345, .478], .0195, .0290, { flat: [[-.10, .45, .90], .40], k: .010 }); b.cap('ear', [.110, 1.345, .478], [.176, 1.385, .448], .0290, .0060, { flat: [[-.10, .45, .90], .36], k: .012, bulge: .004 }); b.cap('ear', [.066, 1.318, .518], [.158, 1.380, .476], .0190, .0060, { flat: [[-.10, .45, .90], .55], cut: true, k: .005, bulge: .006, tag: 'earIn' }); }));
    b.point('cheek', [.050, 1.215, .60]);
    // antler: rough brown beam sweeping back, out and forward; brow, trez and end tines polished towards the tips
    const AT = { mode: 'bone', col: [.215, .150, .100], col2: [.520, .420, .300], rough: .55, lod: 2, sides: 7 }, TP = { mode: 'bone', col: [.360, .275, .190], col2: [.840, .800, .680], rough: .32, lod: 1, seg: 6, sides: 6, pow: .72, em: 0 };
    b.rod('head', [[.034, 1.325, .555], [.070, 1.420, .520], [.130, 1.540, .455], [.178, 1.660, .440], [.186, 1.770, .490]], [.0165, .0125, .0110, .0088, .0008], as({ seg: 20 }, AT)); b.lathe('head', [.0360, 1.3330, .5530], [[.015, -.006], [.0225, -.003], [.0235, .003], [.014, .008]], { mode: 'bone', col: [.30, .22, .15], rot: [-.3, 0, -.35], sides: 12, rough: .6, lod: 1 });
    b.spike('head', [.050, 1.375, .540], [.078, 1.455, .665], .0105, as({ bend: [.006, -.026, .018] }, TP)); b.spike('head', [.122, 1.520, .466], [.172, 1.610, .575], .0098, as({ bend: [.004, -.020, .022] }, TP)); b.spike('head', [.176, 1.650, .440], [.245, 1.745, .400], .0085, as({ bend: [.012, -.014, .000] }, TP)); b.ball('head', [.186, 1.772, .491], .0042, { mode: 'crystal', col: [.55, .85, .70], col2: [.8, 1, .9], em: .55, lod: 1, seg: 4 });
  });
  b.mouth('jaw', [.0300, 1.2010, .650], [.0135, 1.1800, .772], { gap: .0042, res: .0062 });
}
const spot = (u, v, s) => { let d = 9; const a = Math.floor(u), b = Math.floor(v); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const x = a + i, y = b + j, h = fr(sin(x * 127.1 + y * 311.7 + s) * 43758.5), k = fr(h * 57.3), q = hyp(u - x - .25 - .5 * h, v - y - .25 - .5 * k) - .10 * fr(h * 13.7); if (q < d) d = q; } return d; };
KIT.register('deer', {
  relief: .6,
  resK: 1.4, tris: [16000, 4300, 1050], furMax: .040, body: deerBody, tipCol: [.80, .62, .42], tipAmt: .35, sheen: .8, strand: 1.0, furFreq: 25, wet: .3, aoR: .10, thinR: .016, scale: 1, variants: { '': {} },
  coat(v) {
    const y = v.y, z = v.z, leg = max(v.w('leg'), v.w('fet')), hd = min(1, v.w('head') + v.w('muz') + v.w('jaw') + v.w('nose')), ear = min(1, v.w('ear') + v.w('earIn')), nk = v.w('neck'), n = v.fbm(8, 3), n2 = v.fbm(28, 7), ax = abs(v.x), dk = [.120, .082, .060], wh = [.880, .860, .800];
    v.base([.500, .285, .150]).mix([.590, .360, .195], sst(.4, .7, n) * .5).mix([.700, .560, .420], sst(-.1, -.8, v.ny + (n2 - .5) * .3) * .85 * (1 - .4 * nk)).mix([.390, .225, .125], sst(.3, .95, v.ny) * .5); const bk = sst(.022, .010, ax - .006 * n2) * sst(.3, .8, v.ny) * (1 - hd) * sst(.60, .40, z); v.mix(dk, bk * .8); v.mix([.42, .255, .150], leg * .6).mix([.62, .50, .38], leg * sst(.05, -.6, v.nx * v.side) * .5);
    v.fur = .017 + .012 * nk * sst(1.05, .9, y) + .004 * n; v.lean = .80; v.tip = .45; v.fur = lerp(v.fur, .0055, leg);
    const fl = max(v.w('trunk'), v.w('thigh') * sst(.62, .72, y), v.w('rump')) * (1 - leg); if (fl > .3 && ax > .014) { const q = spot(z * 9.5 + v.side * 3.7, y * 10.5 + z * 2, v.side * 7), row = ax > .018 && ax < .055 && v.ny > .55 ? 1 : 0; v.mark(wh, max(sst(.38, .16, q) * sst(.66, .76, y) * sst(.33, .18, z), row * sst(.42, .18, abs(fr(z * 11 + .5) - .5) * 2.2 - .05))); }
    const rp = sst(-.485, -.545, z + (y - .8) * .15) * sst(.62, .70, y); if (rp > .05) { v.mark(wh, rp); v.fur += .014 * rp; v.lean -= .25 * rp; } if (v.w('tail') > .3) { v.pat = 0; v.base(wh).mix(dk, sst(.2, .8, v.ny * .4 - v.nz * .9 + .1)); v.fur = .030; }
    if (hd > .02) { const m = v.w('muz') * sst(.66, .74, z); v.pat *= 1 - hd; v.base([.470, .300, .180]).mix([.33, .215, .140], sst(.2, .9, v.ny) * .6).mix([.72, .62, .50], max(v.w('jaw') * .9, sst(-.1, -.7, v.ny) * .8, gs(v.dist('eye') - .021, .005) * .5)).mix([.70, .62, .52], m * sst(.4, -.2, v.ny) * .7); v.fur = lerp(.012, .0035, sst(.62, .74, z)); v.fur *= 1 - sst(.019, .013, v.dist('eye')); v.lean = .84; }
    if (ear > .05) { const inn = sst(.1, .7, v.nz * .9 + v.ny * .3); v.pat = 0; v.base([.45, .29, .18]).mix([.80, .72, .62], inn * .75).mix(dk, sst(.155, .176, ax) * .7); v.fur = .005 + .010 * inn; v.trans = .7 * v.thin; v.ao = max(v.ao, .6); v.comb(v.side, .55, -.4, .9); }
    if (v.w('ped') > .5) v.mix([.30, .20, .13], .6); wetParts(v, [.075, .060, .055], [.06, .045, .04]);
  },
  keep: (x, y, z) => (z > .5 && y > 1.15 ? 1.7 : 0),
  pose(r, A, e) {
    const B = r.B, gz = idle(r, A, 1, 9), al = idle(r, A, 2, 7) * (1 - gz), ck = gz * sin(A.t * 7); r.crouch += gz * .015; r.rot(B.neck, gz * .95 - al * .10, 0, 0); r.rot(B.neck1, gz * .55, sin(A.t * .5) * gz * .3, 0); r.rot(B.head, gz * .15, sin(A.t * .5) * gz * .2 + al * .45 * sin(A.t * .4 + 2), 0);
    AN.quad(r, A, e, DG); r.rot(B.jaw, .02 * gz + .03 * ck * gz - .01, 0, 0); for (const [S, k] of [['L', 1], ['R', -1]]) { const tw = sin(A.t * 1.3 + k * 2.2) > .86 ? sin(A.t * 26) * .22 : 0; r.rot(B['ear' + S], tw, k * (.25 * sin(A.t * .6 + k) - al * .3), tw * .5); }
    if (A.fl > 0) { r.crouch += A.fl * .04; r.rot(B.neck, -A.fl * .2, 0, 0); } if (A.die > 0) AN.fall(r, A, B.body, .80, .13, r.st.side || 1);
  }
});
const DG = { walk: 1.6, trot: 3.6, h: .80, rr: .13, lift: .11, stride: 1.05, bounce: .8, flex: .8, sway: .7, look: .7, tail: 1.5, tailUp: 0 };

XX.onReady && XX.onReady(() => { const T = XX.enemySys && XX.enemySys.types; if (!T) return; for (const [id, m] of [['qz_ember_fox', 'emberfox'], ['qz_iron_boar', 'ironboar'], ['qz_lava_toad', 'lavatoad']]) if (T[id]) T[id].model = m; }, 'beastTypes');
