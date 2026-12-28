// 99-hd-1-rats.js — 田鼠鬧秋的身體（XX.mobKit，寫法見 docs/modules/mobkit.md）：地老鼠 'hdrat'（平常、小快腿、背稻束的老鼠王、金毛鼠）、刺蝟 'hdhog'、土洞 'hdhole'
//   姿勢由活動給：e.hk 直起身 0..1、e.nib 啃、e.diz 暈、e.spin 翻滾、e.tun 頭往哪邊轉；其餘（跑、耳朵、鬍鬚、呼吸）照走動自己來
//   模型用到才建（lazy），走近田邊有活動時先排隊
(() => {
'use strict';
const XX = window.XX, KIT = XX && XX.mobKit; if (!KIT || !KIT.anim) return;
const { sst, clamp, norm3, cross3 } = KIT.math, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, AN = KIT.anim;
const lerp = (a, b, t) => a + (b - a) * t, fr = x => x - Math.floor(x), hash = i => fr(sin(i * 91.7 + 3.1) * 437.5), gs = (x, w) => Math.exp(-x * x / (w * w));
const WH = { mode: 'hair', col: [.62, .56, .46], col2: [.80, .75, .66], sides: 3, seg: 6, lod: 0, ao: false }, STRAW = [.700, .560, .270], GRAIN = [.800, .600, .235];

// ===============================================================================================================
// 地老鼠 — 肥身子、短脖子、鼓腮、圓耳、長尾；直起身時前掌抱在胸前
// ===============================================================================================================
const RT = {
  body: [0, .140, -.03], hips: [0, .134, -.115], chest: [0, .130, .065], neck: [0, .152, .112], neck1: [0, .166, .136], head: [0, .180, .160], jaw: [0, .154, .186], ear: [.038, .216, .156],
  scap: [.030, .148, .085], hum: [.050, .106, .100], rad: [.056, .070, .078], mc: [.048, .036, .100], pawF: [.046, .013, .114],
  fem: [.056, .120, -.105], tib: [.088, .082, -.045], mt: [.068, .036, -.135], pawH: [.068, .013, -.060], tail: [[0, .108, -.215], [0, .070, -.290], [.012, .036, -.370], [-.012, .018, -.455], [.020, .012, -.540]], tails: 5
};
function rice(b, bone, a, d, L, n, seed, R, gk) { gk = gk || 1;      // 一束稻：稈並著，穗頭垂下來
  const X = norm3(cross3(d, [0, 1, .01])), Y = norm3(cross3(X, d));
  for (let i = 0; i < n; i++) { const an = hash(seed + i) * TAU, r = R * Math.sqrt(hash(seed + i * 3)), u = cos(an) * r, w = sin(an) * r, s = 1.7 + hash(seed + i * 5) * .9, l = L * (.88 + .24 * hash(seed + i * 7)), p = t => { const k = lerp(s * .8, 1, 1 - abs(t - .42) * 1.7), g = t * l; return [a[0] + d[0] * g + (X[0] * u + Y[0] * w) * k, a[1] + d[1] * g + (X[1] * u + Y[1] * w) * k, a[2] + d[2] * g + (X[2] * u + Y[2] * w) * k]; };
    b.rod(bone, [p(0), p(.4), p(.8), p(1)], [.0046, .0040, .0032, .0022], { mode: 'leaf', col: STRAW, col2: [.60, .55, .25], sides: 3, seg: 3, lod: i % 2 ? 0 : 1, ao: false });
    const q = p(1), o = [X[0] * u + Y[0] * w, X[1] * u + Y[1] * w, X[2] * u + Y[2] * w], h = norm3([o[0] + d[0] * R * .6, o[1] + d[1] * R * .6 - R * .3, o[2] + d[2] * R * .6]), D = .085 * gk * (.8 + .4 * hash(seed + i * 11)), z = t => [q[0] + h[0] * D * t, q[1] + h[1] * D * t - D * t * t * .9, q[2] + h[2] * D * t];
    b.rod(bone, [z(0), z(.35), z(.7), z(1)], [.0030, .0085 * gk, .0080 * gk, .0020], { mode: 'pebble', col: GRAIN, col2: [.92, .76, .40], rough: .55, sides: 5, seg: 5, lod: i % 3 ? 1 : 2, ao: false });
  }
}
function ratBody(b) {
  KIT.quadBones(b, RT); b.bone('grain', 'chest', [0, .050, .170], {}); b.bone('sheaf', 'body', [0, .245, -.03], {});
  b.mirror(() => {
    b.with({ res: .0085, k: .012, tag: 'leg' }, () => {
      b.cap(['hum', 'rad'], [.047, .112, .100], RT.rad, .0240, .0155, { k: .018 }); b.cap('rad', RT.rad, [.048, .036, .098], .0150, .0105); b.cap('rad', [.048, .038, .097], [.046, .018, .110], .0105, .0092); b.cap('tib', [.084, .086, -.048], [.069, .044, -.128], .0280, .0135, { k: .016, w: 2 }); b.cap('mt', [.068, .036, -.128], [.068, .016, -.062], .0125, .0118, { flat: [[0, 1, 0], .85] });
    });
    b.with({ res: .0056, k: .0055, tag: 'paw' }, () => {
      b.ell('pawF', [.046, .014, .114], [.0125, .0085, .0145]); b.ell('pawH', [.068, .012, -.046], [.0145, .0090, .0230]);
      for (const s of [-1.5, -.5, .5, 1.5]) { b.cap('pawF', [.046 + s * .0062, .013, .121], [.046 + s * .0088, .0085, .139 - abs(s) * .003], .0046, .0036); b.spike('pawF', [.046 + s * .0088, .0095, .1385 - abs(s) * .003], [.046 + s * .0096, .003, .1470 - abs(s) * .003], .0026, { mode: 'bone', col: [.62, .50, .38], col2: [.86, .78, .64], seg: 3, sides: 4, lod: 0 }); }
      for (const s of [-2, -1, 0, 1, 2]) b.cap('pawH', [.068 + s * .0055, .011, -.030], [.068 + s * .0078, .0070, -.006 - abs(s) * .005], .0050, .0040);
    });
  });
  b.with({ res: .0150, k: .040 }, () => {
    b.ell('hips', [0, .124, -.120], [.106, .108, .108], { tag: 'rump' }); b.ell('body', [0, .128, -.025], [.103, .102, .110], { tag: 'belly', k: .05 }); b.ell('chest', [0, .132, .065], [.076, .080, .085], { tag: 'ribs' }); b.cap(['chest', 'head'], [0, .142, .095], [0, .178, .168], .066, .050, { tag: 'neck' });
    b.tube('tail', RT.tail, [.0195, .0140, .0100, .0070, .0030], { k: .016, tag: 'tail', res: .0070, seg: 12 });
  });
  b.mirror(() => { b.ell('fem', [.070, .100, -.095], [.040, .066, .072], { tag: 'thigh', k: .026, w: 2, res: .0125 }); b.ell('scap', [.052, .122, .090], [.026, .048, .040], { tag: 'shoulder', k: .022, res: .0115 }); });
  b.with({ res: .0076, k: .018, tag: 'head' }, () => {
    b.ell('head', [0, .187, .180], [.0480, .0450, .0540], { tag: 'skull', k: .026 }); b.cap('head', [0, .182, .206], [0, .168, .280], .0365, .0150, { tag: 'snout', k: .022 }); b.cap('jaw', [0, .156, .198], [0, .150, .254], .0230, .0110, { tag: 'jaw', k: .010 }); b.ell('head', [0, .1700, .2905], [.0105, .0088, .0085], { tag: 'nose', k: .004, res: .0040 });
  });
  b.mirror(() => {
    b.ell('head', [.0310, .167, .204], [.0290, .0300, .0340], { tag: 'cheek', k: .018, res: .0074 }); b.ell('head', [.0095, .1625, .2720], [.0115, .0110, .0150], { tag: 'snout', k: .007, res: .0050 });
    b.group(.006, () => b.with({ res: .0050, tag: 'ear' }, () => { b.ell('ear', [.0500, .2330, .1500], [.0330, .0360, .0092], { k: .012, rot: [-.12, .42, -.30] }); b.ell('ear', [.0535, .2355, .1590], [.0245, .0275, .0080], { cut: true, k: .004, tag: 'earIn', rot: [-.12, .42, -.30] }); }));
    b.lidEye('head', [.0380, .1985, .2210], .0129, [1, .30, .62], { gaze: [1, .22, .72], open: [.0132, .0118], tilt: .06, lid: .0024, iris: [.085, .040, .022], sclera: [.05, .035, .03], irisR: .96, pupil: 0, lidCol: [.16, .11, .09], res: .0046 });
    b.ell('head', [.0052, .1712, .2960], [.0023, .0028, .0030], { cut: true, k: .0016, res: .0024, tag: 'nostril' }); b.point('mouth', [.004, .156, .284]);
    for (let i = 0; i < 9; i++) { const r = i % 3, c = i / 3 | 0; b.rod('head', [[.0130 + c * .003, .1660 - r * .0035, .2790 - c * .0060], [.050 + c * .006, .1690 - r * .010 + c * .004, .2800 - c * .013], [.098 + c * .010, .1600 - r * .020 + c * .008, .2620 - c * .024]], [.00062, .00046, 0], WH); }
  });
  b.cap('head', [0, .1645, .2990], [0, .1545, .2930], .0011, .0011, { cut: true, k: .0016, res: .0026 });
  // 門牙：上兩顆長、下兩顆短，陳年的黃
  b.mirror(() => { b.spike('head', [.0052, .1580, .2870], [.0040, .1310, .2885], .0060, { mode: 'bone', col: [.800, .600, .250], col2: [.930, .830, .560], rough: .2, bend: [0, .002, .010], flat: [[0, 0, 1], .62], pow: .3, seg: 5, sides: 7, lod: 1 }); b.spike('jaw', [.0042, .1440, .2570], [.0034, .1580, .2740], .0044, { mode: 'bone', col: [.780, .580, .240], col2: [.900, .800, .520], rough: .2, pow: .4, seg: 4, sides: 6, lod: 0 }); });
  // 手上的稻穗；背上的一大束（只有老鼠王背得動，其餘縮到看不見）
  rice(b, 'grain', [.004, .030, .118], [.10, .55, .80], .060, 3, 5, .005, .6); rice(b, 'sheaf', [0, .240, -.215], [0, .06, 1], .34, 34, 40, .036, .72);
  b.cap('sheaf', [0, .200, -.08], [0, .200, -.08], .001, .001, { res: .004 }); b.rod('sheaf', Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU; return [cos(a) * .044, .258 + sin(a) * .044, -.095 + .004 * sin(a * 3)]; }), Array(13).fill(.0052), { mode: 'wood', col: [.50, .36, .18], col2: [.66, .52, .30], sides: 5, seg: 24, lod: 1, ao: false });
}
const COL = { '': { a: [.560, .410, .260], b: [.330, .225, .145], c: [.850, .745, .580] }, hdrat_q: { a: [.540, .490, .425], b: [.300, .265, .230], c: [.830, .790, .710], scale: .74 }, hdrat_b: { a: [.430, .335, .250], b: [.200, .150, .115], c: [.720, .620, .480], scale: 1.30, gr: .7 }, hdrat_g: { a: [.900, .680, .270], b: [.860, .620, .220], c: [.970, .900, .720], em: .12 } };
function ratCoat(v, V) {
  const C = V && V.a ? V : COL[''], n = v.fbm(14, 3), n2 = v.fbm(44, 5), up = sst(-.35, .6, v.ny + (n - .5) * .5), leg = max(v.w('leg'), v.w('paw')), hd = min(1, v.w('head') + v.w('skull') + v.w('cheek') + v.w('snout') + v.w('jaw')), ear = min(1, v.w('ear') + v.w('earIn'));
  const under = max(sst(.12, -.50, v.ny + (n - .5) * .25) * (1 - hd * .3), v.z > -.14 && v.z < .15 ? sst(.085, .045, v.y + (n - .5) * .02) * (1 - leg) : 0), front = v.z > .04 && v.z < .17 ? sst(.125, .075, v.y) : 0; v.base(C.a).mix(C.b, up * .62).mix(C.c, max(under, front * .8)); v.mix(C.b, sst(.55, .72, n2) * .45 * (1 - under)); if (C.gr) v.mix([.62, .57, .50], sst(.58, .74, v.fbm(60, 9)) * C.gr * (1 - under));
  v.fur = .0165 + .008 * n; v.lean = .66; v.tip = .55 * (1 - under); v.rough = .72; v.fur = lerp(v.fur, .005, leg); if (C.em) { v.em = C.em * (.6 + .6 * up); v.rough = .5; }
  if (v.w('rump') > .3) { v.fur += .006 * v.w('rump'); v.lean = .56; }
  if (hd > .05) { const ey = v.dist('eye'); v.mix(C.c, v.w('cheek') * .42 + v.w('jaw') * .7 + v.near('mouth', .006, .022) * .6).mix(C.b, gs(ey - .021, .007) * .45); v.fur = lerp(v.fur, .0125 - .0085 * v.w('snout'), hd); v.fur *= 1 - sst(.0215, .0150, ey); v.lean = .8; v.mix([.10, .07, .06], sst(.0205, .0165, ey) * .85); }
  if (ear > .05) { v.base([.585, .400, .345]).mix([.42, .27, .23], n2 * .5).mix(C.a, sst(.2, .8, -v.nz * .7 - v.nx * v.side * .3) * .75); v.fur = .0028; v.trans = .85 * v.thin; v.ao = max(v.ao, .65 * ear); v.comb(0, 1, 0, .9); }
  if (v.w('nose') > .35 || v.w('nostril') > .3) { v.base([.700, .420, .395]).mix([.42, .20, .19], v.w('nostril')); v.fur = 0; v.mode = 'skin'; v.rough = .28; }
  if (v.w('paw') > .35) { v.base([.690, .480, .425]).mix([.40, .29, .21], sst(.45, .75, n2) * .5); v.fur = .0012; v.mode = v.w('paw') > .6 ? 'skin' : 'fur'; v.rough = .5; v.trans = .3 * v.thin; }
  if (v.w('tail') > .45) { v.base([.585, .425, .375]).mix([.34, .245, .205], sst(-.2, .8, v.ny) * .6 + n * .2); v.fur = .0022; v.mode = 'pebble'; v.rough = .58; }
  const mo = v.mouth(); if (mo > .3) { v.mix([.25, .07, .07], mo); v.fur = 0; }
}
const RG = { walk: .8, trot: 1.9, stride: .40, lift: .045, bounce: 1.1, flex: .7, sway: 1.3, look: .5, tail: 1.1, reach: 1.0 };
const M3 = [0, 0, 0];
function ratPose(r, A, e) {
  const B = r.B, t = A.t, R = r.rest, up = r.spring(e.hk || 0, 5.5, .72), sp = e.spin || 0, dz = e.diz || 0, nb = r.spring(e.nib || 0, 4, 1), k = clamp(up, 0, 1.12), run = r.st.v > .12 ? 1 : 0;
  AN.quad(r, A, e, RG);
  // 直起身：繞著胯轉，頭仍朝前看
  const an = -1.18 * k + .06 * sin(t * 2.1) * k, h = B.hips * 3, b = B.body * 3, y = R[h + 1] - R[b + 1], z = R[h + 2] - R[b + 2], c = cos(an), s = sin(an);
  if (k > .002) { r.rot(B.body, an, 0, 0); r.mov(B.body, 0, y - (y * c - z * s), z - (y * s + z * c)); r.rot(B.neck, -an * .30, 0, 0); r.rot(B.neck1, -an * .25, 0, 0); r.rot(B.head, -an * .38, 0, 0); r.rot(B.chest, .10 * k, 0, 0); }
  // 前掌：捧著穗子往嘴邊送，或垂在胸前；慌張時張開
  const pan = r.spring(e.pan || 0, 6, .6), up2 = .006 * nb * sin(t * 17), px = lerp(.022, .080, pan), py = lerp(lerp(.292, .338, nb), .372, pan), pz = lerp(lerp(.078, .104, nb), .060, pan);
  for (let i = 0; i < 4; i++) { const L = r.legs[i]; if (L.front && k > .002) { M3[0] = L.side * px; M3[1] = py + up2 + .008 * pan * sin(t * 21 + L.side); M3[2] = pz + up2 * .5; L.tx = lerp(L.tx, M3[0], k); L.ty = lerp(L.ty, M3[1], k); L.tz = lerp(L.tz, M3[2], k); L.lp += (an + .5) * k; L.fp += (an + .9 - pan * 1.1) * k; }
    else if (!L.front && k > .002) { L.tz += .035 * k; } if (sp) { L.follow = 1; L.fp += .5 * sin(t * 26 + i * 1.7); L.lp += .4 * sin(t * 24 + i * 2.1); } }
  // 東張西望、嗅、啃
  const sn = sst(.35, .8, sin(t * .9 + (e.seed || 0) * 9)) * k * (1 - nb), tw = r.spring(e.tun || 0, 3.2, .7); r.rot(B.neck1, 0, tw * .45, 0); r.rot(B.head, .035 * sin(t * 24) * sn - .10 * sn + nb * (.22 + .05 * sin(t * 17)), tw * .75, -tw * .10); r.rot(B.jaw, (.10 + .10 * sin(t * 34)) * nb + .42 * pan + .05 * run, 0, 0); r.mov(B.head, 0, .0007 * sin(t * 40) * (1 - nb), 0);
  const ep = r.spring(-.5 * run - .75 * pan + .12 * sn, 5, .45), q = sin(t * 1.9 + 1) > .93 ? sin(t * 42) * .2 : 0; r.rot(B.earL, ep, q, .25 * ep); r.rot(B.earR, ep, -q * .6, -.25 * ep);
  if (dz > 0) { r.rot(B.body, 0, 0, .22 * sin(t * 6.5) * dz); r.rot(B.neck, .10 * dz, .32 * sin(t * 7.3) * dz, 0); r.rot(B.head, .12 * dz + .12 * cos(t * 7.3) * dz, .3 * sin(t * 7.3 + .5) * dz, .34 * cos(t * 7.3) * dz); r.rot(B.jaw, .2 * dz, 0, 0); }
  if (sp) { r.rot(B.body, sp, 0, sp * .35); for (const i of r.tails) r.rot(i, .16 * sin(sp * 1.3), .22 * sin(t * 13 + i), 0); }
  r.scl(B.chest, 1 + A.br * .02, 1 + A.br * .02, 1); r.scl(B.grain, nb > .3 && e.type !== 'hdrat_b' ? 1 : .0001); r.scl(B.sheaf, e.type === 'hdrat_b' && !e.lost ? 1 : .0001);
}
// 眼冒金星：小晶片在頭上轉（舊的零件畫法，只有暈的時候）
const starFx = h => (e, A, g) => { if (!(e.diz > .25)) return; for (let i = 0; i < 4; i++) { const a = XX.time * 5 + i * TAU / 4; g.gat(g.CRY, cos(a) * .17, h * (e.h || .95) + .02 * sin(a * 2 + i), sin(a) * .17, .030, .044, .030, [1, .86, .35], 1.1, .95 * e.diz); } };
KIT.register('hdrat', { tris: [9000, 2600, 750], resK: 1, furMax: .034, tipCol: [.74, .64, .48], tipAmt: .45, sheen: .7, strand: 1.15, furFreq: 36, wet: .45, relief: .8, aoR: .045, thinR: .010, tailR: .014, lazy: true, lodK: .8, variants: COL, scale: 1.68, body: ratBody, coat: ratCoat, pose: ratPose, fx: starFx(.80), keep: (x, y, z) => z > .20 ? 1.7 : 0 });

// ===============================================================================================================
// 刺蝟 — 田裡吃蟲的好幫手，打不得
// ===============================================================================================================
const HG = {
  body: [0, .105, -.02], hips: [0, .100, -.090], chest: [0, .098, .060], neck: [0, .105, .100], neck1: [0, .108, .118], head: [0, .112, .136], jaw: [0, .092, .160], ear: [.036, .142, .128],
  scap: [.028, .105, .072], hum: [.044, .072, .084], rad: [.050, .048, .066], mc: [.044, .026, .086], pawF: [.042, .010, .096], fem: [.046, .080, -.080], tib: [.066, .054, -.044], mt: [.054, .026, -.096], pawH: [.054, .010, -.050], tail: [[0, .070, -.150], [0, .062, -.164], [0, .056, -.176]], tails: 1
};
function hogBody(b) {
  KIT.quadBones(b, HG);
  b.mirror(() => b.with({ res: .0075, k: .010, tag: 'leg' }, () => { b.cap(['hum', 'rad'], HG.hum, HG.rad, .0190, .0130); b.cap('rad', HG.rad, HG.mc, .0125, .0090); b.cap('tib', HG.tib, HG.mt, .0200, .0110); b.cap('mt', HG.mt, HG.pawH, .0105, .0100); for (const [p, q] of [['pawF', HG.pawF], ['pawH', HG.pawH]]) { b.ell(p, [q[0], .010, q[2] + .004], [.0115, .0080, .0150], { k: .006 }); for (const s of [-1, 0, 1]) b.spike(p, [q[0] + s * .006, .010, q[2] + .014], [q[0] + s * .008, .002, q[2] + .027], .0030, { mode: 'bone', col: [.35, .27, .20], col2: [.62, .52, .40], seg: 3, sides: 4, lod: 0 }); } }));
  b.with({ res: .0130, k: .032 }, () => { b.ell('body', [0, .104, -.030], [.094, .088, .128], { tag: 'dome' }); b.ell('chest', [0, .098, .055], [.074, .070, .070], { tag: 'dome' }); b.cap(['neck', 'head'], [0, .100, .085], [0, .112, .140], .056, .044, { tag: 'face' }); });
  b.with({ res: .0068, k: .014, tag: 'face' }, () => { b.ell('head', [0, .114, .150], [.042, .038, .044]); b.cap('head', [0, .108, .172], [0, .101, .232], .0270, .0085, { k: .018 }); b.ell('head', [0, .1025, .2400], [.0088, .0078, .0080], { tag: 'nose', k: .003, res: .0036 }); b.cap('jaw', [0, .092, .165], [0, .091, .205], .0160, .0075, { k: .008 }); });
  b.mirror(() => { b.lidEye('head', [.0285, .1215, .1830], .0098, [1, .35, .75], { gaze: [1, .25, .85], open: [.0100, .0090], lid: .0020, iris: [.06, .035, .022], sclera: [.04, .03, .03], irisR: .97, pupil: 0, lidCol: [.13, .10, .08], res: .0036 }); b.group(.005, () => { b.ell('ear', [.0400, .1460, .1300], [.0160, .0170, .0062], { tag: 'ear', res: .0044, k: .008, rot: [0, .5, -.35] }); b.ell('ear', [.0420, .1470, .1345], [.0110, .0118, .0050], { tag: 'ear', res: .0044, cut: true, k: .003, rot: [0, .5, -.35] }); });
    for (let i = 0; i < 4; i++) b.rod('head', [[.009, .099 - i * .002, .222], [.028, .100 - i * .005, .220 - i * .004], [.046, .094 - i * .009, .208 - i * .006]], [.0005, .0004, 0], WH); });
  // 一身的刺：順著背脊往後倒，根深梢白
  const hit = b.toSkin(); let i = 0; for (let z = .100; z > -.165; z -= .0185) { const w = Math.sqrt(max(0, 1 - ((z + .035) / .150) ** 2)), n = Math.round(6 + 17 * w); for (let j = 0; j < n; j++, i++) { const a = ((j + .5 + .4 * (hash(i) - .5)) / n - .5) * 2.75, c = hit([0, .095, z + (hash(i + 7) - .5) * .012], [sin(a), cos(a), -.12]), l = .046 + .016 * hash(i + 3), sx = (hash(i + 5) - .5) * .5, d = norm3([c.n[0] + sx * .6, c.n[1] + .10, c.n[2] - .55 + (hash(i + 9) - .5) * .5]); b.spike(z > .04 ? 'chest' : z > -.07 ? 'body' : 'hips', [c.p[0] - c.n[0] * .006, c.p[1] - c.n[1] * .006, c.p[2] - c.n[2] * .006], [c.p[0] + d[0] * l, c.p[1] + d[1] * l, c.p[2] + d[2] * l], .0036, { mode: 'bone', col: [.230, .165, .115], col2: [.980, .930, .820], rough: .5, seg: 2, sides: 3, pow: .6, lod: i % 3 ? 1 : 2, ao: false }); } }
}
function hogCoat(v) {
  const n = v.fbm(20, 3), f = min(1, v.w('face') + v.w('ear')); v.base([.200, .145, .105]).mix([.52, .43, .32], sst(-.1, -.6, v.ny)); v.fur = .006; v.lean = .6; v.rough = .8;
  if (f > .05) { const ey = v.dist('eye'); v.mix([.660, .545, .410], f).mix([.250, .175, .125], gs(ey - .010, .010) * .75 * f).mix([.80, .71, .57], sst(.1, -.6, v.ny) * f * .6); v.fur = lerp(.006, .010, f) * (1 - sst(.016, .011, ey)) * (1 - .6 * sst(.19, .23, v.z)); v.mix([.3, .22, .16], n * .25); }
  if (v.w('ear') > .4) { v.base([.42, .30, .24]); v.fur = .003; v.trans = .6 * v.thin; } if (v.w('nose') > .35) { v.base([.07, .055, .055]); v.fur = 0; v.mode = 'skin'; v.rough = .22; } if (v.w('leg') > .4) { v.base([.44, .33, .25]); v.fur = .003; }
}
function hogPose(r, A, e) {
  const B = r.B, t = A.t, R = r.rest, k = clamp(r.spring(e.hk || 0, 4, .8), 0, 1.1), cu = r.spring(e.pan || 0, 6, .8); AN.quad(r, A, e, { walk: .6, trot: 1.6, stride: .3, lift: .03, look: .6 });
  const an = -.62 * k, h = B.hips * 3, b = B.body * 3, y = R[h + 1] - R[b + 1], z = R[h + 2] - R[b + 2], c = cos(an), s = sin(an); r.rot(B.body, an, 0, 0); r.mov(B.body, 0, y - (y * c - z * s), z - (y * s + z * c)); r.rot(B.neck, -an * .3, 0, 0); r.rot(B.head, -an * .5 + .07 * sin(t * 15) * sst(.2, .7, sin(t * .8)) + .9 * cu, .35 * sin(t * .7) * k, 0); r.rot(B.neck1, .5 * cu, 0, 0); r.rot(B.chest, .35 * cu, 0, 0);
  for (let i = 0; i < 4; i++) { const L = r.legs[i]; if (L.front) { L.follow = k; L.fp += .9 * k; L.lp += .4 * k; } }
}
KIT.register('hdhog', { tris: [6500, 1900, 600], resK: 1, furMax: .016, tipCol: [.8, .72, .56], tipAmt: .3, sheen: .4, strand: 1.2, furFreq: 40, wet: .4, aoR: .04, thinR: .009, lazy: true, lodK: .8, variants: { '': {} }, scale: 1.75, body: hogBody, coat: hogCoat, pose: hogPose, keep: (x, y, z) => z > .13 ? 1.6 : 0 });

// ===============================================================================================================
// 土洞 — 一圈翻出來的濕泥，碎土塊、斷根、幾根稻稈；中間一個黑窟窿
// ===============================================================================================================
function holeBody(b) {
  b.bone('body', null, [0, .1, 0], {});
  b.with({ res: .026, k: .06 }, () => { b.ell('body', [0, -.05, 0], [.60, .20, .58], { tag: 'soil' }); for (let i = 0; i < 19; i++) { const a = (i + hash(i) * .7) / 19 * TAU, d = .30 + .09 * hash(i + 4), q = .055 + .055 * hash(i + 6); b.ell('body', [cos(a) * d, .115 + .045 * hash(i + 2) - (d - .3) * .5, sin(a) * d], [q * 1.25, q * (.7 + .4 * hash(i + 8)), q], { tag: 'rim', k: .035, res: .02, rot: [hash(i + 11), hash(i + 12) * 3, hash(i + 13)] }); }
    for (let i = 0; i < 54; i++) { const a = hash(i + 20) * TAU, d = .27 + .31 * Math.sqrt(hash(i + 50)), s = .014 + .034 * hash(i + 70) * hash(i + 71), y = .185 - .275 * sst(.33, .60, d); b.ell('body', [cos(a) * d, y, sin(a) * d], [s * 1.25, s * .85, s], { tag: 'clod', k: .006, res: .013, rot: [hash(i) * 3, hash(i + 1) * 3, 0] }); }
    b.ell('body', [.01, .30, 0], [.235, .285, .225], { cut: true, k: .035, tag: 'pit', res: .022 }); });
  for (let i = 0; i < 10; i++) { const a = hash(i + 90) * TAU, d = .27 + .08 * hash(i + 91), l = .10 + .10 * hash(i + 92), q = a + (hash(i + 93) - .5) * 2.4; b.rod('body', [[cos(a) * d, .13, sin(a) * d], [cos(a) * d + cos(q) * l * .5, .19 + .05 * hash(i + 94), sin(a) * d + sin(q) * l * .5], [cos(a) * d + cos(q) * l, .13 + .04 * hash(i + 95), sin(a) * d + sin(q) * l]], [.0050, .0036, .0012], { mode: 'wood', col: [.40, .29, .19], col2: [.62, .50, .35], sides: 4, seg: 6, lod: i % 2, ao: false }); }
  for (let i = 0; i < 9; i++) { const a = hash(i + 120) * TAU, d = .34 + .16 * hash(i + 121), q = hash(i + 122) * TAU, l = .16 + .14 * hash(i + 123), y = .235 - .26 * sst(.34, .60, d); b.strip('body', [[cos(a) * d - cos(q) * l * .5, y, sin(a) * d - sin(q) * l * .5], [cos(a) * d, y + .02, sin(a) * d], [cos(a) * d + cos(q) * l * .5, y - .02, sin(a) * d + sin(q) * l * .5]], [.006, .007, .003], [-sin(q), .2, cos(q)], { mode: 'leaf', col: [.62, .52, .27], col2: [.74, .64, .38], seg: 4, lod: i % 2, ao: false }); }
}
function holeCoat(v) {
  const n = v.fbm(7, 3), n2 = v.fbm(26, 5), d = Math.hypot(v.x, v.z), y = v.y; v.mode = 'stone'; v.base([.275, .215, .155]).mix([.400, .325, .240], sst(.35, .75, n2) * .7 * sst(-.1, .7, v.ny)).mix([.150, .105, .072], sst(.10, -.02, y + (n - .5) * .08) * .8).mix([.46, .36, .25], v.w('clod') * sst(.5, .8, n) * .5); v.rough = .93; v.fur = 0;
  const p = sst(.245, .10, y) * sst(.27, .17, d); v.mix([.012, .008, .006], p); v.ao = min(v.ao, 1 - .92 * p);
}
KIT.register('hdhole', { tris: [3400, 1100, 380], resK: 1, noFur: true, mode: 'stone', furMax: .01, wet: .15, relief: 1.5, aoR: .10, thinR: .02, lazy: true, lodK: .9, variants: { '': {} }, scale: 1, body: holeBody, coat: holeCoat, pose() {} });

// 紙燈 — 竹竿挑著一盞白紙燈，夜裡才插
KIT.register('hdlamp', { tris: [900, 400, 200], resK: 1, noFur: true, mode: 'stone', furMax: .01, wet: .1, aoR: .05, thinR: .02, lazy: true, lodK: .9, variants: { '': {} }, scale: 1, pose() {},
  body(b) { b.bone('body', null, [0, .1, 0], {}); b.with({ res: .03, k: .02 }, () => b.ell('body', [0, .02, 0], [.09, .05, .09], { tag: 'soil' })); const w = { mode: 'wood', col: [.36, .30, .16], col2: [.58, .50, .28], sides: 7, seg: 8, lod: 2, ao: false }; b.rod('body', [[0, 0, 0], [.01, .8, 0], [0, 1.62, .01], [.05, 1.86, .10], [.06, 1.88, .30]], [.020, .018, .015, .012, .008], w); b.rod('body', [[.06, 1.88, .30], [.06, 1.79, .30]], [.004, .004], { ...w, sides: 4, seg: 1 });
    const gl = { mode: 'cloth', col: [.98, .47, .17], col2: [.90, .36, .12], rough: .9, em: .42, ao: false, lod: 2, sides: 12 }; b.ball('body', [.06, 1.62, .30], [.115, .155, .115], { ...gl, seg: 10 }); for (const y of [1.765, 1.475]) b.rod('body', [[.06, y - .012, .30], [.06, y + .012, .30]], [.062, .062], { mode: 'wood', col: [.16, .09, .05], col2: [.25, .15, .08], sides: 10, seg: 1, lod: 2, ao: false }); b.rod('body', [[.06, 1.46, .30], [.06, 1.36, .30], [.062, 1.27, .302]], [.006, .012, .003], { mode: 'hair', col: [.55, .10, .06], col2: [.7, .2, .1], sides: 5, seg: 3, lod: 1, ao: false }); },
  coat(v) { v.mode = 'stone'; v.base([.16, .12, .08]); v.fur = 0; v.rough = .95; } });

XX.hdRats = { names: ['hdrat', 'hdhog', 'hdhole'], want() { for (const n of this.names) KIT.want(n); }, ready() { return this.names.every(n => KIT.models[n] || KIT.errors[n]) || !!KIT.off || !(KIT.gl && KIT.gl.ok); } };
})();
