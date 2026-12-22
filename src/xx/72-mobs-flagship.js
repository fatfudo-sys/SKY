// 72-mobs-flagship.js — the three flagship creatures authored on XX.mobKit: 灰狼 greywolf, 白額山君 tiger, 寒潭蛟 serpent
// (docs/modules/mobkit.md; body(b) = anatomy in rest pose, coat(v) = colours / fur / wetness per vertex, pose(r, A, e) = animation)
const XX = window.XX, KIT = XX.mobKit; if (!KIT) return;
const { sst, clamp, norm3, mix3, spl } = KIT.math, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI;

// ===============================================================================================================
// 灰狼 — grey wolf: narrow deep chest, long legs, thick ruff, straight brush. Withers .84 m
// ===============================================================================================================
const WL = {
  body: [0, .74, -.08], hips: [0, .765, -.36], chest: [0, .75, .17], neck: [0, .80, .335], neck1: [0, .875, .455], head: [0, .945, .565], jaw: [0, .910, .635], ear: [.056, 1.015, .606],
  scap: [.045, .845, .19], hum: [.088, .60, .33], rad: [.098, .462, .222], mc: [.088, .208, .243], pawF: [.088, .058, .262],
  fem: [.07, .71, -.405], tib: [.098, .485, -.285], mt: [.084, .262, -.512], pawH: [.084, .056, -.478],
  tail: [[0, .80, -.50], [0, .765, -.60], [0, .64, -.68], [0, .48, -.725], [0, .36, -.735]], tails: 5
};
function wolfBody(b) {
  const L = WL; KIT.quadBones(b, L);
  b.with({ res: .021, k: .05 }, () => {
    b.ell('chest', [0, .665, .14], [.124, .192, .265], { rot: [.12, 0, 0], tag: 'ribs', k: .05 });
    b.ell('chest', [0, .605, .275], [.088, .13, .13], { rot: [-.5, 0, 0], k: .06 });                              // brisket
    b.cap(['body', 'hips'], [0, .70, .02], [0, .73, -.34], .142, .118, { flat: [[1, 0, 0], .92], tag: 'waist', k: .07 });
    b.cap(['chest', 'hips'], [0, .825, .19], [0, .815, -.36], .052, .055, { k: .07 });                              // back line
    b.ell('hips', [0, .745, -.415], [.103, .112, .135], { rot: [-.25, 0, 0], tag: 'rump', k: .06 });
    b.cap(['neck', 'head'], [0, .78, .29], [0, .925, .55], .135, .092, { flat: [[1, 0, 0], .86], tag: 'neck', k: .07 });
    b.cap(['chest', 'neck1'], [0, .69, .33], [0, .865, .54], .10, .078, { k: .06, tag: 'neck' });                    // throat
    b.tube('tail', L.tail, [.036, .037, .042, .036, .014], { k: .03, tag: 'tail', res: .02, seg: 9 });
  });
  b.mirror(() => {
    b.with({ res: .017, k: .04 }, () => {
      b.ell('scap', [.074, .725, .235], [.042, .15, .098], { rot: [-.42, 0, .1], tag: 'shoulder', k: .05 });        // scapula + deltoid
      b.cap(['scap', 'hum'], [.082, .665, .305], [.09, .565, .285], .062, .05, { flat: [[1, 0, 0], .8], tag: 'shoulder', k: .045 });
      b.cap(['hum', 'rad'], [.09, .60, .315], [.098, .468, .228], .052, .038, { tag: 'leg', k: .035, flat: [[1, 0, 0], .82] });
      b.cap('hum', [.088, .60, .215], [.097, .475, .205], .042, .028, { tag: 'leg', k: .04, flat: [[1, 0, 0], .7] });   // triceps
      b.ell('fem', [.08, .65, -.375], [.056, .14, .125], { rot: [-.35, 0, .1], tag: 'thigh', k: .05 });
      b.cap(['fem', 'tib'], [.082, .62, -.345], [.097, .487, -.292], .078, .05, { flat: [[1, 0, 0], .72], tag: 'thigh', k: .05 });
      b.cap(['fem', 'tib'], [.072, .69, -.475], [.09, .44, -.385], .05, .032, { flat: [[1, 0, 0], .75], tag: 'thigh', k: .05 }); // hamstring
    });
    b.with({ res: .0125, k: .022, tag: 'leg' }, () => {
      b.cap('rad', [.098, .462, .225], [.09, .215, .243], .038, .0225, { bulge: .003, flat: [[1, 0, 0], .84] });
      b.cap('rad', [.1, .455, .20], [.093, .33, .222], .022, .012);                                              // ulna / flexors
      b.ell(['rad', 'mc'], [.088, .208, .244], [.0225, .026, .0245], { k: .014 });                                 // carpus
      b.cap('mc', [.088, .205, .243], [.088, .062, .262], .021, .023, { flat: [[1, 0, 0], 1.12] });
      b.ell('mc', [.086, .165, .222], [.009, .013, .009], { k: .012 });                                            // carpal pad
      b.cap('tib', [.097, .485, -.292], [.086, .275, -.495], .047, .0195, { flat: [[1, 0, 0], .74], k: .035 });
      b.cap('tib', [.092, .43, -.36], [.085, .278, -.527], .026, .0085, { k: .02 });                                  // achilles
      b.ell(['tib', 'mt'], [.084, .264, -.515], [.0195, .026, .0235], { k: .014 });
      b.cap('mt', [.084, .262, -.51], [.084, .062, -.482], .020, .022, { flat: [[1, 0, 0], 1.08] });
    });
    // paws: a pad body and four toes, webbed by a small blend radius
    for (const [bn, z, w] of [['pawF', .262, 1.08], ['pawH', -.478, .98]]) b.group(.012, () => b.with({ res: .0085, k: .0075, tag: 'paw' }, () => {
      const cx = bn === 'pawF' ? .088 : .084; b.ell(bn, [cx, .038, z + .022], [.0305 * w, .0255, .035], { k: .012 });
      for (const [dx, l, y] of [[-.0245, .046, .021], [-.0088, .062, .0235], [.0088, .062, .0235], [.0245, .046, .021]]) { b.cap(bn, [cx + dx * w * .8, y + .012, z + .026], [cx + dx * w * 1.06, y - .001, z + l + .012], .0128, .0125, { bulge: .0014 }); b.spike(bn, [cx + dx * w * 1.08, y + .003, z + l + .02], [cx + dx * w * 1.14, .004, z + l + .044], .0042, { mode: 'bone', col: [.09, .08, .075], col2: [.22, .2, .18], bend: [0, .006, .003], seg: 4, sides: 5, lod: 0, rough: .35 }); }
    }));
  });
  // ---- head (drawn at its own scale) ----
  b.xf(WH.at, WH.s, WH.by, () => wolfHead(b));
}
const WH = { at: [0, .945, .565], s: 1.17, by: [0, .004, -.004] };
function wolfHead(b) {
  b.with({ res: .0085, k: .02, tag: 'head' }, () => {
    b.ell('head', [0, .957, .618], [.076, .066, .084], { k: .035, tag: 'skull' });
    b.ell('head', [0, .996, .650], [.050, .026, .048], { k: .025 });                                                // brow
    b.cap('head', [0, .950, .655], [0, .934, .803], .045, .0262, { flat: [[1, 0, 0], .84], tag: 'muzzle', k: .028, res: .0072 });
    b.cap('head', [0, .974, .690], [0, .9515, .812], .0165, .0125, { tag: 'muzzle', k: .018, res: .0072 });                                       // nasal bridge
    b.cap(['jaw', 'jaw'], [0, .905, .635], [0, .9045, .772], .033, .0150, { flat: [[1, 0, 0], .92], tag: 'jaw', k: .012, res: .0075 });
  });
  b.mirror(() => {
    b.with({ res: .0085, k: .022, tag: 'head' }, () => {
      b.ell('head', [.050, .933, .612], [.034, .048, .058], { rot: [.2, .15, 0], tag: 'cheek', k: .03 });              // masseter + zygoma
      b.cap('head', [.05, .955, .655], [.026, .953, .70], .012, .0095, { k: .016, tag: 'cheek' });                       // cheekbone
      b.cap('head', [.0185, .926, .70], [.0140, .9225, .802], .0178, .0138, { tag: 'muzzle', k: .011, res: .0065 });          // flews (upper lip)
      b.cap('head', [.035, .988, .678], [.016, .980, .704], .0095, .0085, { k: .014, res: .005 });                          // brow ridge over the eye
    });
    // ears: a leaf-shaped shell, hollow in front
    b.group(.016, () => b.with({ res: .0052, tag: 'ear' }, () => {
      b.cap('ear', [.050, .997, .610], [.067, 1.082, .596], .041, .0085, { flat: [[.42, .05, .9], .46], bulge: .004, k: .012 });
      b.cap('ear', [.0600, 1.0, .632], [.0750, 1.068, .608], .030, .004, { flat: [[.42, .05, .9], .56], bulge: .003, k: .006, cut: true, tag: 'earIn' });
    }));
    b.lidEye('head', [.0325, .9705, .690], .0118, [.66, .10, 1], { gaze: [.36, .03, 1], open: [.0126, .0060], tilt: -.42, lid: .0034, iris: [.80, .56, .16], sclera: [.30, .22, .16], irisR: .74, lidCol: [.1, .085, .075] });
    b.ell('head', [.0105, .9395, .8295], [.0048, .0042, .008], { cut: true, k: .004, res: .0036, tag: 'nostril', rot: [0, .5, 0] });
    b.point('nostril', [.010, .9395, .829]); b.point('lip', [.0185, .908, .76]); b.point('earTip', [.067, 1.082, .590]); b.point('cheek', [.055, .915, .60]);
  });
  b.ell('head', [0, .9405, .8235], [.0155, .0125, .0125], { k: .006, res: .0045, tag: 'nose' });
  b.cap('head', [0, .934, .834], [0, .918, .829], .0022, .0022, { cut: true, k: .003, res: .0036 });                       // philtrum
  b.point('noseTip', [0, .94, .832]); b.point('throat', [0, .84, .5]); b.point('eyeMid', [0, .985, .70]);
  b.mouth('jaw', [.0265, .9135, .672], [.0125, .9090, .788], { gap: .0042, res: .0055 });
  // mouth line between lips and jaw, teeth
  b.mirror(() => {
    b.cap('jaw', [.0265, .9135, .660], [.0125, .9085, .793], .0028, .0024, { cut: true, k: .004, res: .005 });
    const T = { mode: 'bone', col: [.72, .66, .52], col2: [.86, .83, .74], rough: .22, lod: 0, seg: 4, sides: 6 };
    b.spike('head', [.0122, .9165, .785], [.0122, .899, .788], .0044, Object.assign({ bend: [.001, 0, .003] }, T));
    b.spike('jaw', [.0096, .901, .770], [.0108, .9205, .775], .0042, Object.assign({ bend: [.001, 0, .003] }, T));
    for (let i = 0; i < 4; i++) { b.spike('head', [.0145 + i * .0018, .915, .762 - i * .020], [.0145 + i * .0018, .9035 - (i > 1 ? .003 : 0), .761 - i * .020], .0052, Object.assign({ flat: [[1, 0, 0], .5] }, T)); }
    for (let i = 0; i < 6; i++) b.rod('head', [[.017 + i % 3 * .001, .926 - (i % 3) * .005, .78 - (i >> 1) * .009], [.045 + i * .003, .925 - (i % 3) * .008, .782 - i * .006], [.082 + i * .004, .915 - (i % 3) * .013, .752 - i * .01]], [.0004, .0003, 0], { mode: 'hair', col: [.1, .09, .08], sides: 3, seg: 5, lod: 0, ao: false });
  });
}
KIT.wolfBody = wolfBody;

// ---- coat: dark grizzled saddle and cape line, grey-tan flanks, cream legs, belly, cheeks and lips; long ruff, short face and legs ----
function wolfCoat(v, V) {
  const back = V.back || [.235, .215, .20], mid = V.mid || [.50, .455, .40], tan = V.tan || [.58, .475, .35], cream = V.cream || [.80, .755, .665], dark = V.dark || [.135, .12, .115];
  const y = v.y, z = v.z, ax = abs(v.x), leg = v.w('leg'), paw = v.w('paw'), hd = v.w('head') + v.w('skull') + v.w('cheek') + v.w('jaw') + v.w('muzzle'), ear = v.w('ear') + v.w('earIn'), tail = v.w('tail'), neck = v.w('neck'), n = v.fbm(9, 3), n2 = v.fbm(26, 7);
  const spine = .845 + (z > .3 ? (z - .3) * .5 : 0), up = sst(-.30, .02, y - spine + (n - .5) * .13);        // 1 on the back → 0 on the belly
  v.base(mid).mix(tan, sst(.35, .65, n) * .45).mix(cream, (1 - sst(.05, .42, up)) * .95).mix(back, sst(.55, .98, up + (n2 - .5) * .22) * .8);
  { const g = sst(.50, .95, up + (n2 - .5) * .30) * (1 - leg) * (1 - .8 * hd) * (1 - min(1, ear * 2)) * (.93 + .07 * sst(.1, .5, z)); v.mark(dark, min(.5, .5 * g)); }                 // black guard hairs over the back: agouti, not a flat grey
  // cape: light band behind the shoulder, dark V along its edge
  const cape = Math.exp(-Math.pow((z - .06 + (y - .7) * .35) / .05, 2)) * sst(.55, .72, y) * (1 - tail); v.mix(dark, cape * .55 * sst(.2, .7, n2)); v.mix(dark, sst(.085, .02, ax) * sst(.7, .84, y) * .5 * (1 - tail)); v.mix(cream, Math.exp(-Math.pow((z + .03 + (y - .7) * .35) / .05, 2)) * .28 * sst(.5, .7, y));
  v.mix(cream, leg * .45).mix(tan, leg * (.12 + sst(.15, .5, y) * .3 + .2 * n)).mix(back, leg * sst(.3, .9, v.nz) * sst(.08, .2, y) * sst(.5, .3, y) * (z > 0 ? .35 : 0));
  v.mix(cream, paw * .35); v.mix(dark, paw * (1 - sst(.004, .014, y)) * .9);
  v.fur = .044 + .026 * up + .022 * (1 - sst(.1, .4, up)); v.tip = sst(.35, .9, up) * .9; v.lean = .62;
  if (tail > 0) { const t = sst(-.50, -.735, z) * .5 + sst(.74, .40, y) * .5; v.mix(mid, tail * .6).mix(cream, tail * .5 * sst(-.02, -.09, v.z + .70 - (y - .5) * .1 - .08)).mix(dark, tail * max(sst(.70, .95, t + (n2 - .5) * .15), .7 * Math.exp(-Math.pow((y - .70) / .03, 2)) * sst(0, 1, v.ny * 2))); v.fur = v.fur * (1 - tail) + tail * (.062 + .02 * sin(t * PI)); v.lean = .55; v.tip = max(v.tip, tail * .7); }
  v.fur += neck * (.030 + .012 * sst(.95, .7, y)) * (1 - hd); v.fur = v.fur * (1 - leg) + leg * (.012 + .03 * sst(.30, .62, y) + .024 * sst(.2, .8, -v.nz) * sst(.16, .3, y)); v.fur = v.fur * (1 - paw) + paw * .009; if (leg > .3) v.lean = .72;
  v.local(WH.at, WH.s, WH.by); if (hd > .02) {
    const z = v.lz, y = v.ly, ax = v.lx, f = min(1, hd), mz = sst(.665, .72, z), top = sst(.0, .55, v.ny), ck = v.near('cheek', .012, .055); let r = v.r, g = v.g, bl = v.bl;
    v.base(mix3(mid, back, .45)).mix(tan, .22 + .12 * mz).mix(cream, sst(.965, .925, y + (n - .5) * .012 + mz * .006) * .96).mix(back, top * (1 - mz) * .45 * sst(.3, .7, n2 + .1));
    v.mix(mix3(back, tan, .55), mz * sst(.945, .965, y) * .75); v.mix(cream, v.near('eye', .017, .036) * sst(.6, .95, v.ny + .35) * .75); v.mix(dark, v.near('eye', .0125, .020) * .92); v.mix(dark, Math.exp(-Math.pow((ax - .030 - (.70 - z) * .35) / .006, 2)) * sst(.72, .68, z) * sst(.62, .66, z) * sst(.95, .965, y) * .3);
    v.mix(cream, v.w('jaw') * .9 * (1 - top)); const lip = v.near('lip', .004, .05) * sst(.004, .0, abs(y - .9115 + (z - .665) * .033) - .0022); v.mix(dark, lip * .85);
    v.fur = v.fur * (1 - f) + f * (.018 * (1 - mz) + .0055 * mz + ck * .055 * (1 - mz) + v.near('throat', .05, .13) * .02); v.fur *= 1 - v.near('eye', .0135, .021); v.tip *= 1 - f * .7; v.lean = v.lean * (1 - f) + f * .82;
    if (mz > .2 && lip > .5) v.fur = .001; v.comb((ax > .012 ? v.side : 0) * .35 * f, -.12 * ck, -1, f * .5); v.r += (r - v.r) * (1 - f); v.g += (g - v.g) * (1 - f); v.bl += (bl - v.bl) * (1 - f);
    v.trans = 0;
  }
  if (ear > .05) { const y = v.ly, f = min(1, ear), inn = sst(.15, .75, v.nz * .9 + v.nx * v.side * .42) * sst(1.0, 1.03, y); v.mix(mix3(tan, back, .3), f * .8).mix(cream, f * inn * .8).mix([.50, .40, .35], f * inn * sst(.7, .3, v.ao) * .35); v.mix(dark, f * sst(1.045, 1.08, y) * .6 * (1 - inn)); v.fur = v.fur * (1 - f) + f * (.0035 + .008 * inn + .022 * sst(1.02, .985, y)); v.ao = max(v.ao, .5 * f); v.trans = f * .5 * v.thin; v.comb(0, 1, -.15, f * .8); }
  if (v.w('nose') > .3 || v.w('nostril') > .3) { v.base([.06, .055, .055]); v.fur = 0; v.mode = 'skin'; v.rough = .32; }
  const mo = v.mouth(); if (mo > .02) { v.mix([.20, .055, .055], mo); v.fur *= 1 - mo; if (mo > .5) { v.fur = 0; v.mode = 'skin'; v.rough = .35; } }
  if (v.w('lid') > .55) { v.mix(dark, .9); v.fur = min(v.fur, .0015); v.rough = .35; }
}
const wolfG = { walk: 1.5, trot: 3.4, h: .74, rr: .13, crouch: .20, jaw: .6 };
KIT.register('greywolf', {
  tris: [15500, 4000, 950], furMax: .10, body: wolfBody, coat: wolfCoat, tipCol: [.80, .76, .70], tipAmt: .55, sheen: .8, strand: 1.35, wet: .25, resK: 1.9,
  variants: { '': {}, qz_qingya_wolf: { back: [.22, .28, .25], mid: [.41, .45, .395], tan: [.49, .485, .37], cream: [.74, .76, .66], eye: { iris: [.45, .85, .55], glow: .25 } } },
  keep: (x, y, z) => (z > .6 && y > .85 ? 2.5 : 0),
  pose(r, A, e) { r.rot(r.B.neck, .14, 0, 0); r.rot(r.B.head, -.10, 0, 0); KIT.anim.hunter(r, A, e, wolfG); KIT.anim.quad(r, A, e, wolfG); KIT.anim.hunterFeet(r, A, e, wolfG); }
});

// ===============================================================================================================
// 白額山君 — tiger: heavy shoulders, low back, thick forearms, wide paws, short broad muzzle. Drawn at withers 1.00 m, shown at 1.42
// ===============================================================================================================
const TS = 1.42, T0 = [0, 0, 0], TF = [.87, .83, .755], TK = [.055, .045, .04];
const TL = {
  body: [0, .80, -.05], hips: [0, .84, -.55], chest: [0, .80, .30], neck: [0, .87, .50], neck1: [0, .905, .64], head: [0, .935, .765], jaw: [0, .89, .815], ear: [.09, 1.035, .79],
  scap: [.09, .93, .36], hum: [.15, .66, .53], rad: [.155, .50, .355], mc: [.146, .21, .378], pawF: [.145, .075, .395],
  fem: [.11, .80, -.60], tib: [.155, .53, -.42], mt: [.145, .27, -.72], pawH: [.145, .07, -.668],
  tail: [[0, .87, -.74], [0, .79, -.90], [0, .56, -1.04], [0, .38, -1.18], [0, .35, -1.35], [0, .43, -1.48]], tails: 7
};
function tigerBody(b) { b.xf(T0, TS, null, () => tigerParts(b)); }
function tigerParts(b) {
  const L = TL; KIT.quadBones(b, L);
  b.with({ res: .021, k: .07 }, () => {
    b.ell('chest', [0, .735, .22], [.195, .25, .40], { rot: [.06, 0, 0], tag: 'ribs' });
    b.ell('chest', [0, .665, .43], [.145, .175, .18], { rot: [-.4, 0, 0] });
    b.cap(['body', 'hips'], [0, .725, .02], [0, .765, -.50], .205, .172, { flat: [[1, 0, 0], .94], tag: 'waist', k: .09 });
    b.ell('body', [0, .635, -.16], [.145, .125, .36], { tag: 'belly', k: .09 });
    b.cap(['chest', 'hips'], [0, .925, .36], [0, .925, -.56], .075, .085, { k: .09 });
    b.ell('hips', [0, .825, -.62], [.165, .165, .19], { rot: [-.25, 0, 0], tag: 'rump', k: .08 });
    b.cap(['neck', 'head'], [0, .835, .45], [0, .935, .755], .19, .145, { flat: [[1, 0, 0], .94], tag: 'neck', k: .08 });
    b.cap(['chest', 'neck1'], [0, .72, .50], [0, .865, .735], .135, .105, { k: .07, tag: 'neck' });
    b.tube('tail', L.tail, [.056, .047, .045, .045, .043, .026], { k: .04, tag: 'tail', res: .017, seg: 16, uv: [1, 1] });
  });
  b.mirror(() => {
    b.with({ res: .021, k: .05 }, () => {
      b.ell('scap', [.055, .955, .335], [.058, .058, .125], { k: .06, tag: 'shoulder' });                                     // shoulder blade above the spine line
      b.ell('scap', [.135, .77, .38], [.075, .215, .145], { rot: [-.35, 0, .08], tag: 'shoulder', k: .06 });
      b.cap(['scap', 'hum'], [.142, .73, .49], [.158, .58, .44], .098, .08, { flat: [[1, 0, 0], .8], tag: 'shoulder', k: .055 });
      b.cap(['hum', 'rad'], [.15, .66, .505], [.155, .505, .365], .085, .070, { tag: 'leg', k: .05, flat: [[1, 0, 0], .88] });
      b.cap('hum', [.148, .69, .335], [.155, .505, .325], .076, .050, { tag: 'leg', k: .05, flat: [[1, 0, 0], .74] });
      b.ell('fem', [.13, .70, -.55], [.085, .215, .19], { rot: [-.3, 0, .08], tag: 'thigh', k: .07 });
      b.cap(['fem', 'tib'], [.135, .67, -.50], [.155, .535, -.43], .128, .080, { flat: [[1, 0, 0], .72], tag: 'thigh', k: .06 });
      b.cap(['fem', 'tib'], [.12, .76, -.70], [.15, .46, -.58], .082, .050, { flat: [[1, 0, 0], .75], tag: 'thigh', k: .06 });
    });
    b.with({ res: .0165, k: .035, tag: 'leg' }, () => {
      b.cap('rad', [.155, .50, .357], [.147, .225, .377], .068, .045, { bulge: .006, flat: [[1, 0, 0], .92] });
      b.cap('rad', [.158, .49, .32], [.15, .33, .345], .042, .025);
      b.ell(['rad', 'mc'], [.146, .21, .378], [.044, .046, .046], { k: .025 });
      b.cap('mc', [.146, .205, .377], [.145, .085, .396], .043, .048, { flat: [[1, 0, 0], 1.1] });
      b.cap('tib', [.155, .53, -.43], [.146, .285, -.70], .076, .037, { flat: [[1, 0, 0], .78], k: .05 });
      b.cap('tib', [.152, .46, -.56], [.145, .29, -.735], .042, .016, { k: .03 });
      b.ell(['tib', 'mt'], [.145, .272, -.722], [.036, .046, .043], { k: .025 });
      b.cap('mt', [.145, .27, -.715], [.145, .085, -.672], .037, .044, { flat: [[1, 0, 0], 1.08] });
    });
    for (const [bn, z, w] of [['pawF', .395, 1.1], ['pawH', -.668, .98]]) b.group(.022, () => b.with({ res: .0125, k: .014, tag: 'paw' }, () => {
      b.ell(bn, [.145, .055, z + .03], [.064 * w, .050, .072], { k: .02 });
      for (const [dx, l, y] of [[-.050, .078, .032], [-.018, .108, .036], [.018, .108, .036], [.050, .078, .032]]) {
        b.cap(bn, [.145 + dx * w * .8, y + .026, z + .045], [.145 + dx * w, y, z + l], .029, .0275, { bulge: .003 });
        b.spike(bn, [.145 + dx * w * 1.02, y + .008, z + l + .018], [.145 + dx * w * 1.06, y - .024, z + l + .046], .0075, { mode: 'bone', col: [.36, .30, .24], col2: [.72, .66, .55], bend: [0, .010, .006], seg: 5, sides: 6, lod: 0, rough: .28 });
      }
    }));
  });
  // ---- head ----
  b.with({ res: .0125, k: .035, tag: 'head' }, () => {
    b.ell('head', [0, .955, .80], [.118, .105, .125], { k: .05, tag: 'skull' });
    b.ell('head', [0, 1.006, .842], [.083, .048, .078], { k: .04 });
    b.cap('head', [0, .990, .875], [0, .947, 1.008], .046, .037, { flat: [[1, 0, 0], 1.18], tag: 'muzzle', k: .035, res: .0105 });
    b.ell('head', [0, .900, .962], [.066, .050, .076], { tag: 'muzzle', k: .03, res: .0105 });
    b.cap('jaw', [0, .855, .815], [0, .849, .945], .062, .034, { flat: [[1, 0, 0], 1.08], tag: 'jaw', k: .018, res: .0105 });
    b.ell('jaw', [0, .846, .958], [.034, .024, .028], { tag: 'jaw', k: .02, res: .0095 });
  });
  b.mirror(() => {
    b.with({ res: .0115, k: .03, tag: 'head' }, () => {
      b.ell('head', [.086, .905, .795], [.054, .085, .085], { rot: [.1, .15, 0], tag: 'cheek', k: .045 });
      b.ell('head', [.0345, .8955, .985], [.040, .036, .050], { tag: 'muzzle', k: .014, res: .0085 });                          // whisker pads
      b.cap('head', [.074, .965, .885], [.047, .942, .935], .022, .018, { k: .025, tag: 'cheek' });
      b.cap('head', [.066, 1.000, .888], [.030, .996, .920], .0175, .0150, { k: .022, res: .009 });
    });
    b.group(.02, () => b.with({ res: .009, tag: 'ear' }, () => {
      b.cap('ear', [.092, 1.030, .792], [.112, 1.074, .786], .048, .031, { flat: [[-.32, .05, 1], .42], k: .015 });
      b.cap('ear', [.091, 1.036, .822], [.108, 1.070, .812], .034, .020, { flat: [[-.32, .05, 1], .60], k: .008, cut: true, tag: 'earIn' });
    }));
    b.lidEye('head', [.0545, .9615, .9165], .0215, [.46, .07, 1], { gaze: [.20, .02, 1], open: [.0225, .0128], tilt: -.30, lid: .0050, iris: [.86, .62, .14], sclera: [.36, .28, .18], irisR: .80, lidCol: [.14, .10, .07], res: .0055 });
    b.ell('head', [.0155, .923, 1.047], [.0070, .0052, .012], { cut: true, k: .005, res: .005, tag: 'nostril', rot: [0, .45, 0] });
    b.point('ear', [.115, 1.115, .785]); b.point('cheek', [.115, .885, .775]); b.point('lip', [.036, .864, .955]);
    b.cap('jaw', [.066, .870, .868], [.024, .8665, 1.004], .0050, .0044, { cut: true, k: .006, res: .0075 });
    const T = { mode: 'bone', col: [.74, .66, .50], col2: [.90, .86, .76], rough: .2, lod: 0, seg: 6, sides: 7 };
    b.spike('head', [.0290, .884, .990], [.0275, .832, .992], .0105, Object.assign({ bend: [.002, 0, .008] }, T));
    b.spike('jaw', [.0215, .850, .967], [.0225, .888, .980], .0090, Object.assign({ bend: [.002, 0, .006] }, T));
    for (let i = 0; i < 3; i++) { b.spike('head', [.0405 + i * .005, .880, .945 - i * .030], [.0405 + i * .005, .857, .944 - i * .030], .0105, Object.assign({ flat: [[1, 0, 0], .5] }, T)); b.spike('head', [.004 + i * .0075, .880, 1.004 - i * .002], [.004 + i * .0075, .866, 1.006 - i * .002], .0042, T); }
    for (let i = 0; i < 9; i++) { const r = i % 3, c = (i / 3) | 0; b.rod('head', [[.050 - c * .006, .905 - r * .009, 1.000 + c * .007 - r * .002], [.105 + i * .004, .908 - r * .014, 1.005 - c * .012], [.185 + i * .004, .885 - r * .022 + c * .01, .95 - c * .02]], [.0009, .0006, 0], { mode: 'hair', col: [.9, .88, .82], sides: 3, seg: 6, lod: 0, ao: false }); }
  });
  b.ell('head', [0, .9265, 1.0365], [.0345, .0190, .0175], { k: .008, res: .0065, tag: 'nose' });
  b.cap('head', [0, .915, 1.050], [0, .886, 1.040], .0030, .0030, { cut: true, k: .004, res: .006 });
  b.point('throat', [0, .80, .68]); b.mouth('jaw', [.062, .8695, .875], [.026, .8665, .998], { gap: .0068, res: .0085 });
}
// stripe value for KIT paint marks: q = phase in stripes, w = half width 0..1; returns the ramp expected by v.mark
const stripe = (q, w, soft) => { const d = abs(q - Math.floor(q) - .5) * 2; return .5 + (w - (1 - d)) / (soft || .5); };
KIT.math.stripe = stripe;
function tigerCoat(v, V) {
  v.local(T0, TS); const x = v.lx, y = v.ly, z = v.lz, org = V.base || [.735, .445, .195], deep = V.deep || [.60, .325, .125], pale = V.pale || [.84, .635, .41], white = V.white || TF, blk = V.black || TK;
  const leg = v.w('leg'), paw = v.w('paw'), hd = min(1, v.w('head') + v.w('skull') + v.w('cheek') + v.w('jaw') + v.w('muzzle') + v.w('lid')), ear = min(1, v.w('ear') + v.w('earIn')), tail = v.w('tail'), neck = v.w('neck'), n = v.fbm(5, 3), n2 = v.fbm(14, 8), ny = v.ny;
  const spine = .97 + (z > .45 ? (z - .45) * .25 : 0), up = sst(-.42, -.02, y - spine + (n - .5) * .08), low = 1 - sst(.02, .38, up), inner = sst(-.1, -.6, v.nx * v.side) * sst(.75, .6, y);
  v.base(org).mix(deep, sst(.6, 1, up) * .75).mix(pale, sst(.62, .2, up) * .8).mix(white, max(low * (1 - leg), inner * .95 * max(leg, v.w('thigh') * .8)));
  v.mix(org, leg * .5 * (1 - inner)); v.mix(white, paw * .55); v.mix(white, leg * sst(.30, .10, y) * .25 * (z > 0 ? 1 : .6));
  v.fur = (.030 + .026 * low + .006 * up) * (1 - leg) + leg * .016; v.fur = v.fur * (1 - paw) + paw * .010; v.tip = .5 * up; v.lean = .80;
  // flank stripes: near vertical, leaning back towards the belly, tapering to points, some split in two
  if (hd < .9 && tail < .5) {
    const warp = (v.fbm(3.1, 1.7, 2) - .5) * 1.5 + (n2 - .5) * .35 * V0(V.wild, 1), lean = (y - .8) * (z < -.35 ? -2.8 : 1.6), q = z * 9.4 + lean + warp + (z > .1 ? -x * 1.2 : 0), k = Math.floor(q), id = Math.sin(k * 12.9898 + v.side * 2.1) * .5 + .5;
    let w = .20 + .13 * sst(.15, .95, up) + (id - .5) * .14; w *= sst(-.06, .24, up + (id - .5) * .2); w *= 1 - .75 * sst(.25, .55, z) * sst(.95, .7, y); w *= .72 + .75 * v.n(7, 21); w *= 1 - leg;
    v.mark(blk, stripe(q, w, .42)); const sp = stripe(q * 2 + .5, w * .52 * (id > .5 ? 1 : 0) * sst(.2, .5, up) * sst(1, .8, up), .5); v.mark(blk, sp);
    // legs: rings on the outside, open towards the inside
    const lq = y * 11.5 + (v.fbm(6, 4, 2) - .5) * 1.1 + (z < 0 ? z * 5.5 : z * 1.4), lw = (z < 0 ? .32 : .20) * leg * (1 - sst(.0, -.5, v.nx * v.side)) * sst(.10, .22, y) * (z > 0 ? sst(.62, .40, y) * .8 + sst(.45, .6, y) * .5 : 1) * (.7 + .6 * v.n(9, 5)); v.mark(blk, stripe(lq, lw, .5) * sst(.02, .2, leg));
  }
  if (tail > .3) { const t = v.u / (1.05 * TS), dn = sst(.3, -.8, ny); v.base(org).mix(white, dn * .8); v.mark(blk, max(stripe(t * 8.5 + .1, .30 + .28 * t, .5) * sst(.02, .12, t), sst(.86, .93, t))); v.fur = .020; v.lean = .8; }
  v.fur += neck * .016 * (1 - hd) + v.near('throat', .06, .26) * .022;
  if (hd > .02) {
    const mz = sst(.885, .955, z), an = Math.atan2(y - .915, z - .775), ck = v.near('cheek', .02, .12), ey = v.dist('eye') / TS, r = v.r, g = v.g, bl = v.bl; let p = 0;
    v.base(org).mix(deep, sst(1.0, 1.05, y) * .3).mix(deep, mz * sst(.965, .985, y) * sst(.05, .03, x) * .35);
    v.mix(white, sst(.925, .895, y + (n - .5) * .02) * (1 - mz * .0)).mix(white, mz * sst(.948, .93, y));                                   // chin, lips, cheeks
    v.mix(white, sst(.046, .030, hyp3(x - .060, y - 1.004, z - .905)) * sst(.966, .980, y));                                                    // 白額: white brow spots
    v.mix(white, sst(.040, .022, hyp3(x - .058, y - .937, z - .918)) * .85);                                                                      // under the eye
    v.mix(white, ck * sst(.98, .93, y) * .9);
    // 王: three bars across the forehead joined by a stem, then arcs over the crown
    const bar = (a, w, l, cv) => .5 + min((w - abs(an - a - x * cv)) / .055, (l - x) / .018);
    p = max(p, bar(.93, .050, .040, -1.6), bar(1.16, .055, .062, -1.4), bar(1.40, .060, .078, -1.2), bar(1.70, .070, .085, -1.0), bar(2.05, .080, .10, -.8), bar(2.42, .085, .11, -.6)); p = max(p, .5 + min((.0085 - x) / .012, (an - .86) / .05, (1.48 - an) / .05));
    // cheek arcs around the face, eye line
    const da = hyp3(x * .55, y - .925, z - 1.00), side = sst(.055, .085, x) * sst(1.02, .98, y) * sst(.835, .86, y); p = max(p, stripe(da * 17.5 + (y - .9) * 5 + (n2 - .5) * .7 + .35, .34 * side * (.75 + .5 * v.n(12, 3)), .55) * sst(.02, .3, side));
    p = max(p, .5 + (.0042 - (ey - .0195)) / .010); p = max(p, .5 + min((.006 - abs(y - .955 - (.915 - z) * .28)) / .009, (x - .068) / .01, (.115 - x) / .02));
    v.pat *= 1 - hd; v.mark(blk, p); if (mz > .4) { const row = abs(((y - .905) * 95) % 1 - .5); v.mul(1 - .22 * sst(.25, .05, row) * sst(.018, .03, x) * sst(.93, .915, y)); }
    const lip = v.near('lip', .02 * TS, .075 * TS) * sst(.0065, .003, abs(y - .8695 + (z - .868) * .0257)); v.mix([.10, .06, .05], lip * .9);
    v.fur = v.fur * (1 - hd) + hd * (.012 * (1 - mz) + .0045 * mz + ck * .066 * sst(.97, .90, y)); v.fur *= 1 - v.near('eye', .021 * TS, .030 * TS); if (lip > .5) v.fur = .001; v.lean = .8 - .45 * ck; v.tip *= 1 - hd; v.comb((x > .02 ? v.side : 0) * (.3 + ck * .9), -.55 * ck, -1 + ck * .3, hd * .7);
    v.r = r + (v.r - r) * hd; v.g = g + (v.g - g) * hd; v.bl = bl + (v.bl - bl) * hd;
  }
  if (ear > .05) { const inn = sst(.05, .7, v.nz); v.mix(blk, ear * (1 - inn) * .95).mix(white, ear * (1 - inn) * sst(.030, .018, hyp3(x - .108, y - 1.075, z - .765)) * .95).mix([.86, .80, .70], ear * inn * .85).mix(org, ear * sst(1.03, 1.0, y) * .8); v.pat *= 1 - ear; v.fur = v.fur * (1 - ear) + ear * (.004 + .014 * inn); v.ao = max(v.ao, .5 * ear); v.trans = ear * .5 * v.thin; v.comb(0, 1, -.1, ear * .7); }
  if (v.w('nose') > .35 || v.w('nostril') > .3) { v.base([.66, .37, .31]).mix([.12, .07, .06], v.w('nostril')); v.pat = 0; v.fur = 0; v.mode = 'skin'; v.rough = .38; }
  const mo = v.mouth(); if (mo > .02) { v.mix([.24, .06, .06], mo); v.pat *= 1 - mo; v.fur *= 1 - mo; if (mo > .5) { v.fur = 0; v.mode = 'skin'; v.rough = .35; } }
  if (v.w('lid') > .5) { v.fur = min(v.fur, .002); v.rough = .35; }
  if (paw > .5 && v.ny < -.5) { v.base([.16, .11, .10]); v.fur = 0; v.pat = 0; }
}
const V0 = (x, d) => x == null ? d : x, hyp3 = (a, b, c) => Math.sqrt(a * a + b * b + c * c);
const tigerG = { walk: 1.7, trot: 3.6, h: .80 * TS, rr: .20 * TS, crouch: .17, jaw: .75, lift: .13, stride: 1.05, sway: 1.5, bounce: .8, tail: 1.6, tailUp: .1, lunge: .9 };
KIT.register('tiger', {
  tris: [22000, 6800, 1400], furMax: .12, body: tigerBody, coat: tigerCoat, tipCol: [.95, .80, .58], tipAmt: .25, sheen: .9, strand: 1.3, wet: .25, aoR: .12, thinR: .03, resK: 1.5,
  variants: { '': {}, qz_valley_tiger: { base: [.74, .48, .24], deep: [.58, .36, .17], scale: .60 } }, keep: (x, y, z) => (z > .85 * TS && y > .8 * TS ? 2 : 0),
  pose(r, A, e) { const B = r.B; r.rot(B.neck, .20, 0, 0); r.rot(B.head, -.14, 0, 0); KIT.anim.hunter(r, A, e, tigerG); KIT.anim.quad(r, A, e, tigerG); KIT.anim.hunterFeet(r, A, e, tigerG); }
});

// ===============================================================================================================
// 寒潭蛟 — river dragon without legs: scaled trunk with belly plates, spined dorsal fin, pectoral and cheek fins, horns, barbels, mane.
// Modelled straight along −Z (total 5.6 m), head in front of z = 0; the pose lays the spine along a curve
// ===============================================================================================================
const JN = 22, JS = .25, JY = .30, JR = [.128, .142, .165, .190, .208, .215, .214, .206, .192, .172, .146, .116, .084, .052, .016], jr = s => spl(JR, clamp(s, 0, 1) * (JR.length - 1));
function serpentBody(b) {
  const Z = i => -i * JS; for (let i = 0; i < JN; i++) b.bone('s' + i, i ? 's' + (i - 1) : null, [0, JY, Z(i)], { flow: [0, 0, -1] });
  b.bone('head', 's0', [0, JY + .015, .03], { flow: [0, .05, -1] }); b.bone('jaw', 'head', [0, .262, .10], { flow: [0, -.1, -1] });
  b.mirror(() => { b.bone('pec', 's5', [.17, .22, -1.36], { flow: [1, -.3, -.6] }); b.bone('pec1', 'pec', [.40, .16, -1.52], { flow: [1, -.3, -.6] }); b.bone('ckf', 'head', [.12, .33, .02], { flow: [.6, 0, -1] }); b.bone('w0', 'head', [.062, .30, .52], { flow: [1, 0, -1] }); b.bone('w1', 'w0', [.20, .27, .50]); b.bone('w2', 'w1', [.33, .27, .32]); });
  const pts = [], rad = []; for (let i = 0; i <= 14; i++) { pts.push([0, JY, -i / 14 * JN * JS]); rad.push(JR[i]); }
  b.tube('s', pts, rad, { seg: 28, k: .03, tag: 'trunk', res: s => .030 - .010 * s, uv: [20, 21], flat: [[1, 0, 0], .93] });
  // ---- head ----
  b.with({ res: .0135, k: .04, tag: 'head' }, () => {
    b.ell('head', [0, .335, .115], [.128, .105, .165], { k: .06, tag: 'skull' });
    b.cap('head', [0, .347, .22], [0, .322, .535], .090, .058, { flat: [[1, 0, 0], 1.12], tag: 'snout', k: .045 });
    b.cap('head', [0, .395, .20], [0, .362, .50], .036, .022, { tag: 'snout', k: .03 });                                   // ridge of the snout
    b.ell('head', [0, .338, .560], [.066, .042, .046], { tag: 'snout', k: .025, res: .0115 });
    b.cap('jaw', [0, .232, .13], [0, .238, .50], .068, .040, { flat: [[1, 0, 0], 1.22], tag: 'jaw', k: .02, res: .0125 }); b.ell('jaw', [0, .230, .515], [.050, .030, .042], { tag: 'jaw', k: .02, res: .0115 });
  });
  b.mirror(() => {
    b.with({ res: .0125, k: .03, tag: 'head' }, () => {
      b.ell('head', [.092, .300, .085], [.060, .085, .115], { k: .05, tag: 'cheek' });
      b.cap('head', [.104, .405, .165], [.060, .402, .315], .034, .020, { k: .022, res: .0105, tag: 'brow' }); b.cap('head', [.112, .335, .22], [.082, .318, .36], .024, .016, { k: .03, tag: 'cheek' });
      b.cap('head', [.082, .290, .20], [.054, .284, .535], .030, .026, { k: .018, res: .0110, tag: 'lipU' });
      b.ell('head', [.040, .358, .555], [.030, .026, .038], { k: .014, res: .0095, tag: 'snout' }); b.ell('head', [.050, .366, .582], [.012, .010, .018], { cut: true, k: .007, res: .0075 });
      b.cap('head', [.105, .37, .02], [.125, .33, -.06], .035, .018, { k: .03 });
    });
    b.lidEye('head', [.0905, .372, .248], .0265, [.86, .16, .50], { gaze: [.72, .02, .70], open: [.0275, .0165], tilt: -.28, lid: .0062, iris: [.42, .86, .92], sclera: [.10, .22, .26], irisR: .86, pupil: .92, glow: .28, lidCol: [.08, .16, .20], res: .007 });
    // horns: main beam sweeping back, two tines
    const H = { mode: 'bone', col: [.40, .44, .46], col2: [.88, .92, .90], rough: .34, sides: 9, ridge: 9, lod: 2, pow: .7 };
    b.spike('head', [.062, .415, .07], [.190, .690, -.42], .034, Object.assign({ bend: [.03, .11, -.02], seg: 12 }, H)); b.spike('head', [.105, .565, -.12], [.225, .700, -.10], .018, Object.assign({}, H, { bend: [.03, -.01, 0], seg: 6, col: [.62, .66, .66] })); b.spike('head', [.135, .628, -.25], [.085, .775, -.36], .014, Object.assign({}, H, { bend: [-.02, .02, .01], seg: 6, col: [.70, .74, .74] }));
    // cheek fin (a small ear-like frill) and pectoral fin
    b.web('ckf', [[.10, .395, .02], [.125, .35, -.02], [.128, .29, -.03], [.11, .235, .0]], 'ckf', [[.20, .56, -.26], [.33, .43, -.32], [.32, .27, -.31], [.21, .15, -.22]], { ribs: 6, scallop: .28, nu: 24, nv: 6, col: [.09, .27, .33], col2: [.32, .58, .62], trans: .5, lod: 2 });
    b.web(['pec', 'pec'], [[.15, .24, -1.20], [.175, .21, -1.33], [.17, .19, -1.48]], ['pec1', 'pec1'], [[.56, .13, -1.42], [.66, .10, -1.74], [.36, .13, -1.96]], { ribs: 9, scallop: .22, nu: 27, nv: 8, col: [.08, .25, .31], col2: [.30, .56, .60], trans: .5, lod: 2 });
    // barbels
    b.rod(['w0', 'w1', 'w2'], [[.056, .305, .52], [.135, .292, .545], [.20, .27, .50], [.28, .262, .41], [.33, .27, .32], [.40, .30, .14], [.45, .38, .0]], [.0125, .0105, .0085, .0068, .0055, .0038, .0008], { mode: 'skin', col: [.13, .33, .40], col2: [.62, .84, .84], rough: .3, sides: 6, seg: 18, lod: 1 });
    b.rod('jaw', [[.03, .212, .50], [.05, .15, .47], [.045, .08, .40]], [.008, .005, .0006], { mode: 'skin', col: [.13, .33, .40], col2: [.62, .84, .84], rough: .3, sides: 5, seg: 8, lod: 0 });
    // teeth
    const T = { mode: 'bone', col: [.74, .72, .62], col2: [.94, .93, .88], rough: .16, lod: 0, seg: 5, sides: 6 };
    b.spike('head', [.050, .278, .515], [.053, .200, .522], .0135, Object.assign({ bend: [.006, 0, .012] }, T, { lod: 1 })); b.spike('jaw', [.040, .246, .505], [.045, .306, .522], .0105, Object.assign({ bend: [.006, 0, .010] }, T));
    for (let i = 0; i < 8; i++) { const z = .475 - i * .038, x = .056 + i * .0040; b.spike('head', [x, .272, z], [x + .003, .242 - (i % 2) * .006, z - .003], .0082, T); if (i < 7) b.spike('jaw', [x - .006, .250, z - .018], [x - .003, .276, z - .017], .0070, T); }
    // mane: locks along the back of the head and the nape
    for (let i = 0; i < 16; i++) { const u = i / 15, a = .12 + (i * .618 % 1) * 1.25, z = .03 - u * .42, r = .118, x = sin(a) * r, y = JY + .012 + cos(a) * r, l = .34 - .12 * u; b.strip(i < 7 ? 'head' : ['s0', 's1', 's2'], [[x * .8, y - .015, z], [x * 1.25, y + .055, z - l * .32], [x * 1.55, y + .070, z - l * .68], [x * 1.75, y + .02 + .05 * (i % 2), z - l * (1 + .25 * (i % 3))]], [.018, .026, .019, .002], [cos(a), -sin(a), 0], { mode: 'hair', col: [.10, .21, .25], col2: [.46, .70, .70], cup: .3, seg: 8, lod: 1 }); }
  });
  b.mouth('jaw', [.088, .262, .17], [.050, .262, .548], { gap: .0105, res: .0125, seg: 4 });
  b.point('noseTip', [0, .34, .60]); b.point('throat', [0, .22, .05]);
  // dorsal fin: long spined sail, tail fan
  const A = [], B = [], bn = []; for (let i = 0; i < JN; i++) bn.push('s' + i); for (let i = 0; i <= 42; i++) { const s = i / 42 * .985, z = -s * JN * JS, r = jr(s), h = (.10 + .10 * sin(Math.min(1, s * 1.12) * PI)) * sst(0, .05, s) + .03; A.push([0, JY + r * .93, z]); B.push([0, JY + r * .93 + h, z - h * .75 - .02]); }
  b.web(bn, A, bn, B, { ribs: 42, scallop: .38, nu: 168, nv: 4, col: [.08, .24, .30], col2: [.36, .62, .64], trans: .5, lod: 2 });
  const zt = -JN * JS; b.mirror(() => b.web('s' + (JN - 1), [[.0, JY + .02, zt + .30], [0, JY, zt + .10], [0, JY, zt - .02]], 's' + (JN - 1), [[.17, JY + .16, zt - .10], [.20, JY + .04, zt - .36], [.03, JY - .02, zt - .58]], { ribs: 6, scallop: .3, nu: 18, nv: 6, col: [.08, .24, .30], col2: [.38, .64, .66], trans: .5, lod: 2 }));
}
function serpentCoat(v, V) {
  const back = V.back || [.055, .150, .195], side = V.side || [.145, .325, .365], glint = V.glint || [.34, .53, .52], belly = V.belly || [.70, .745, .665], hd = min(1, v.w('head') + v.w('skull') + v.w('snout') + v.w('cheek') + v.w('brow') + v.w('lipU') + v.w('jaw') + v.w('lid')), n = v.fbm(4, 2), ny = v.ny;
  v.base(back).mix(side, sst(.62, -.05, ny + (n - .5) * .5)).mix(glint, sst(.15, -.45, ny + (n - .5) * .25) * .6); const band = v.fbm(2.2, 9, 2); v.mix(back, sst(.52, .66, band) * sst(-.3, .3, ny) * .55);
  v.mode = 'scale'; v.rough = .36; v.mark(belly, .5 + (-.60 - ny) * 1.6); v.em = 0;
  if (hd > .05) {
    const up = sst(.27, .36, v.y); v.mode = 'pebble'; v.rough = .34; const r = [v.r, v.g, v.bl]; v.base(side).mix(back, up * .85 * sst(.3, .7, n + ny * .25)).mix(glint, v.w('lipU') * .55 + v.w('brow') * .35).mix(belly, max(v.w('jaw') * sst(.2, -.4, ny), sst(.25, .19, v.y)) * .85).mix(back, sst(.45, .57, v.z) * up * .3); v.r = r[0] + (v.r - r[0]) * hd; v.g = r[1] + (v.g - r[1]) * hd; v.bl = r[2] + (v.bl - r[2]) * hd; v.pat *= sst(.5, .2, hd); if (hd < .5) v.mode = 'scale';
    if (v.near('eye', .030, .044) > .4) v.mix([.05, .09, .11], .8); const mo = v.mouth(); if (mo > .05) { v.mix([.26, .09, .13], mo); if (mo > .5) v.pat = 0; }
  }
}
const jG = { first: 0, n: JN, seg: JS, neck: 8, z0: -.32, rad: i => jr(i / JN) * .94, th: null, wave: .92, waves: 1.8, sweep: 0, tailUp: 0 };
const JT0 = [.32, .92, 1.45, 1.74, 1.72, 1.36, .78, .18], JTr = [.40, 1.15, 1.74, 2.06, 2.02, 1.52, .66, -.08], JTh = [.24, .55, .80, .86, .76, .56, .32, .10];
let jP = 0, jH = 0, jD = 0, jB = 0; jG.th = (i, u) => { const k = 7 - i; return (JT0[k] + (JTr[k] - JT0[k]) * jP + (JTh[k] - JT0[k]) * jH + jB * (.03 + .05 * u)) * (1 - jD); }; jG.psi = u => jPsi * u; let jPsi = 0;
KIT.register('serpent', {
  tris: [20000, 5600, 1300], noFur: true, mode: 'scale', body: serpentBody, coat: serpentCoat, wet: .55, relief: 1, aoR: .10, resK: 1.4,
  variants: { '': {}, qz_reef_jiao: { back: [.045, .10, .19], side: [.13, .27, .42], glint: [.36, .48, .66], belly: [.68, .66, .62], eye: { iris: [.95, .70, .28] } } },
  pose(r, A, e) {
    const B = r.B, k = A.ak, st = r.st, br = k === 'breath' || k === 'cast', sw = k === 'sweep', pl = A.pull, ht = A.hit, d = A.die, q = sst(0, .5, d); jP = r.spring(pl * (sw ? .35 : 1), 3.2, .8); jH = r.spring(ht * (br ? .45 : sw ? .15 : 1), 5, .75) + .10 * (st.run || 0) * (1 - pl); jD = q * .97; jB = sin(A.t * .9);
    jPsi = sin(A.t * .7) * .10 * (1 - pl) + (A.fl || 0) * .2; jG.sweep = sw ? (pl * -1 + ht * 1.6) : 0; jG.wave = .92 * (1 - .4 * pl) + .10 * (st.run || 0); jG.x = 0; jG.z0 = -.32 - .12 * pl + .10 * ht; jG.ux = q * .9 * (st.side || 1); jG.tailUp = sw ? .5 * (pl + ht) : 0;
    const h = KIT.anim.serpent(r, A, e, jG), ly = clamp(A.look > 0 ? A.lookYaw : sin(A.t * .4) * .35, -.8, .8) * (1 - q) * .7, lp = A.look > 0 ? clamp(A.lookPitch, -.2, .5) * .6 : .05, y = r.spring(ly, 1.4, .8), p = r.spring(br ? -.30 * pl + .10 * ht : k === 'bite' ? -.12 * pl + .16 * ht : lp, 3, .7) * (1 - q);
    r.place(B.head, h.x, h.y + .03 * (1 - q), h.z + .02, p + .04 * sin(A.t * 1.1), h.ps + y, q * .9 * (st.side || 1) + .05 * sin(A.t * .8)); const jw = br ? pl * .28 + ht * .62 : k === 'bite' ? pl * .62 + ht * (ht < .92 ? .55 : .55 - (ht - .92) * 6) : .035 + .03 * max(0, A.br) + sw * pl * .3; r.rot(B.jaw, jw + q * .3 + (A.fl || 0) * .2, 0, 0);
    for (let s = -1; s <= 1; s += 2) { const S = s > 0 ? 'L' : 'R', t = A.t + (s > 0 ? 0 : .6), run = st.run || 0; r.rot(B['pec' + S], .10 * sin(t * 1.6 + 1), s * (.12 * sin(t * 1.3) - .35 * run), s * (.22 * sin(t * 1.6) + .30 * pl - .15)); r.rot(B['pec1' + S], 0, s * .1 * sin(t * 1.3 - .8), s * .30 * sin(t * 1.6 - .8)); r.rot(B['ckf' + S], 0, s * (-.18 + .55 * max(pl, ht) + .08 * sin(t * 2.1)), 0);
      const a = r.spring(-y * .8 - st.turn * .1, 1.8, .3), b = r.spring(-p * 1.2, 1.8, .3); r.rot(B['w0' + S], b * .5 + .10 * sin(t * 1.9), a * .5 + s * .12 * sin(t * 1.4), 0); r.rot(B['w1' + S], b + .16 * sin(t * 1.9 - .9), a + s * .16 * sin(t * 1.4 - .9), 0); r.rot(B['w2' + S], b * 1.3 + .22 * sin(t * 1.9 - 1.8), a * 1.3 + s * .2 * sin(t * 1.4 - 1.8), 0); }
    const bs = 1 + .012 * A.br; for (let i = 3; i < 12; i++) r.scl(i, bs, bs, 1); h.p = p; h.yaw = h.ps + y;
  },
  // ice breath: the same cone the old model showed, from the mouth
  fx(e, A, g) { if (A.ak !== 'breath') return; const r = KIT.models.serpent.rig, h = r.hd; if (!h) return; g.T(h.x, h.y - .04, h.z); g.RY(h.yaw || 0); g.RX(h.p || 0); if (A.hit > .02) { g.gatR(g.CONE, 0, 0, .5, -PI / 2, 0, 0, 1.7 * A.hit, 7, 1.7 * A.hit, [.8, .95, 1], .9, .34 * A.hit); g.gatR(g.CONE, 0, 0, .5, -PI / 2, 0, 0, .8, 5.5, .8, [1, 1, 1], 1.2, .34 * A.hit); } if (A.pull > .05) g.gat(g.SPH, 0, 0, .52, .10 * A.pull, .10 * A.pull, .10 * A.pull, [.7, .92, 1], 2.4, .8); }
});

// 青州 valley tigers were drawn with the boar model for want of a tiger of their own size (99-qingzhou.js copies 野豬): give them the tiger body
if (XX.onReady) XX.onReady(function mobKitTypes() { const T = XX.enemySys && XX.enemySys.types; if (T && T.qz_valley_tiger) T.qz_valley_tiger.model = 'tiger'; }, 'mobKitTypes');
