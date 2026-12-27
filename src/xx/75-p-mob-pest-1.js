// 75-p-mob-pest-1.js — 田間變異蟲獸的身體（一）：銅翅稻蝗 'pestlocust'、蝕月螟蛾 'pestmoth'（XX.mobKit；打法在 99-s-pest-1-kinds.js）
// Both are insects with true wings: 稻蝗 = bronze wing cases that lift and yaw out, four-rayed hind wings folding like a fan below them, six jointed legs placed
// by IK, the hind pair built for leaping. 螟蛾 = swept triangular fore wings with a pale crescent, hind wings that end in long streamers.
// Sheets (wings, wing cases) are painted vertex by vertex, see sheet(). e.lift as for the crane: metres above the ground, set by the gameplay module.
const XX = window.XX, KIT = XX.mobKit; if (!KIT || !KIT.anim) return;
const { sst, clamp, norm3, cross3, spl } = KIT.math, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, hyp = Math.hypot, PI = Math.PI, TAU = PI * 2, as = Object.assign, AN = KIT.anim;
const lerp = (a, b, t) => a + (b - a) * t, fr = x => x - Math.floor(x), hash = i => fr(sin(i * 91.7 + 3.1) * 437.5), gs = (x, w) => Math.exp(-x * x / (w * w)), mix = (a, b, t) => { t = clamp(t, 0, 1); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
const SD = ['L', 'R'];

// one thin sheet: o.pt(u, v) → [x, y, z] (left side), o.bone(u, v) → [name a, name b, weight of b], o.paint(u, v, p) → [colour, tip colour, glow 0..1, translucency 0..1]
function sheet(b, o) {
  const s = b.s, h = b._h({ mode: o.mode || 'fin', trans: o.trans == null ? .5 : o.trans, rough: o.rough || .6, metal: o.metal || 0, lod: 2, ao: false, ch: o.ch || 0 }), K = [];
  const grid = (nu, nv, I) => {
    const at = h.P.length / 3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv, p = o.pt(u, v), a = o.pt(min(1, u + .012), v), c = o.pt(max(0, u - .012), v), d = o.pt(u, min(1, v + .02)), e = o.pt(u, max(0, v - .02)), f = [d[0] - e[0], d[1] - e[1], d[2] - e[2]];
      let N = norm3(cross3(f, [a[0] - c[0], a[1] - c[1], a[2] - c[2]])); if (N[0] * (o.up ? o.up[0] : 0) + N[1] * (o.up ? o.up[1] : 1) + N[2] * (o.up ? o.up[2] : 0) < 0) N = [-N[0], -N[1], -N[2]];
      const T = norm3(f), w = o.bone(u, v), k = o.paint(u, v, p); h.P.push(p[0] * s, p[1], p[2]); h.N.push(N[0] * s, N[1], N[2]); h.T.push(T[0] * s, T[1], T[2]); h.C.push(v); h.U.push(u * (o.ribs || 8), v); h.B.push(b._b(w[0])[0], b._b(w[1])[0], w[2]); K.push(...k[0], ...k[1], k[2], k[3]);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const x = at + i * (nv + 1) + j, y = x + nv + 1; if (s > 0) I.push(x, y + 1, y, x, x + 1, y + 1); else I.push(x, y, y + 1, x, y + 1, x + 1); }
  };
  grid(o.n[0], o.n[1], h.I); h.I1 = []; grid(max(3, o.n[0] >> 1), max(3, o.n[1] >> 1), h.I1); h.I2 = []; grid(max(3, o.n[0] >> 2), 3, h.I2); h.K = K; return h;
}
KIT.sheet = sheet;

// ===============================================================================================================
// 銅翅稻蝗 — body .95 m from brow to wing tip, back .52 m high
// ===============================================================================================================
// hip, knee, foot of the three pairs (left)
const LL = [[[.060, .325, .150], [.180, .440, .235], [.245, .012, .330]], [[.072, .315, .045], [.225, .430, .035], [.335, .012, -.010]], [[.088, .350, -.055], [.185, .660, -.395], [.215, .020, -.300]]];
const HR = [[.665, .10], [.625, .50], [.520, .92], [.375, 1.32]], HP = [.055, .492, .000];      // hind wing: length and sweep of the four rays
const STRAW = [.560, .440, .215], HUSK = [.700, .590, .350], OLIVE = [.270, .285, .110], DARK = [.085, .070, .050], BRZ = [.470, .300, .130], BRZ2 = [.780, .560, .280], VERD = [.170, .345, .285], EMBER = [.86, .30, .10];
const SEG = [[-.115, .098, .108, .430], [-.190, .102, .112, .425], [-.262, .098, .106, .418], [-.332, .090, .096, .410], [-.400, .078, .083, .402], [-.462, .063, .067, .396], [-.515, .045, .048, .392], [-.558, .027, .029, .392]];
const abB = z => z > -.23 ? 'ab0' : z > -.43 ? 'ab1' : 'ab2';
function tegPt(u, v) {            // wing case, laid along the flank: u 0 = upper edge … 1 = lower edge, v 0 = shoulder … 1 = tip
  const w = .60 + .40 * sst(0, .22, v) - .62 * sst(.62, 1, v) * sst(.5, 1, v), a = lerp(.02, 1.92, u), rx = .126 - .046 * v, ry = .108 - .022 * v, y0 = .438 - .012 * v, q = lerp(.80, a, w);
  return [sin(q) * rx + .004 + .012 * v, y0 + cos(q) * ry + .010 * sin(PI * v), .070 - .830 * v - .035 * (u - .4) * (u - .4) * 4 * v];
}
function hinPt(u, v) {            // hind wing, spread flat: u along the fan, v from the root out; pleated along the rays
  const t = u * 3, i = min(2, Math.floor(t)), f = t - i, A = lerp(HR[i][1], HR[i + 1][1], f), R = spl(HR.map(r => [r[0], 0, 0]), t)[0] * (1 - .035 * (1 - abs(cos(u * PI * 9)))), r = .02 + v * R;
  return [HP[0] + cos(A) * r, HP[1] + .010 * cos(u * TAU * 6) * v + .035 * sin(PI * v) * (1 - u), HP[2] + .03 * (1 - v) - sin(A) * r];
}
function locustBody(b) {
  b.bone('body', null, [0, .420, 0], { flow: [0, 0, -1] }); b.bone('head', 'body', [0, .425, .190], { flow: [0, -1, .2] }); b.bone('ab0', 'body', [0, .425, -.090], { flow: [0, 0, -1] }); b.bone('ab1', 'ab0', [0, .415, -.260], { flow: [0, 0, -1] }); b.bone('ab2', 'ab1', [0, .400, -.440], { flow: [0, 0, -1] });
  b.mirror(() => {
    b.bone('an0', 'head', [.026, .500, .275], { flow: [.3, .6, 1] }); b.bone('an1', 'an0', [.085, .640, .420], { flow: [.3, .3, 1] }); b.bone('mn', 'head', [.034, .345, .262], { flow: [0, -1, 0] });
    b.bone('te', 'body', [.062, .500, .068], { flow: [0, 0, -1] }); b.bone('ti', 'te', [.062, .500, .068], { flow: [0, 0, -1] });
    b.bone('hw', 'body', HP, { flow: [1, 0, 0] }); HR.forEach((r, i) => b.bone('hr' + i, 'hw', HP, { flow: [cos(r[1]), 0, -sin(r[1])] }));
    LL.forEach((L, i) => { b.bone('lf' + i, 'body', L[0], { flow: [L[1][0] - L[0][0], L[1][1] - L[0][1], L[1][2] - L[0][2]] }); b.bone('lt' + i, 'lf' + i, L[1], { flow: [L[2][0] - L[1][0], L[2][1] - L[1][1], L[2][2] - L[1][2]] }); b.bone('lp' + i, 'lt' + i, L[2], { flow: [.2, 0, i === 2 ? -1 : 1] }); });
  });
  // thorax, saddle with its keel, belly plates
  b.with({ res: .013, k: .022 }, () => {
    b.ell('body', [0, .405, .015], [.098, .100, .165], { tag: 'tho' }); b.ell('body', [0, .352, .030], [.074, .055, .140], { tag: 'ven' });
    b.sdf('body', [0, .45, .08], .24, (x, y, z) => { const ax = abs(x), q = hyp(x / .112, (y - .420) / .122), d = (q - 1) * .105, back = -.075 - .055 * sst(.09, .0, ax) - z, front = z - .205 - .02 * sst(.0, .1, ax); return max(d - .012 * sst(.020, .0, ax) - .006 * sst(.012, .0, abs(z - .085)) * -1, back, front, .345 + .03 * sst(.05, .16, z) - y); }, { k: .007, res: .0095, tag: 'saddle' });
    SEG.forEach((s, i) => { b.ell(abB(s[0]), [0, s[3], s[0]], [s[1], s[2], .056 - .002 * i], { tag: i & 1 ? 'abA' : 'abB', k: .010, res: .0105 }); });
  });
  b.with({ res: .0085, k: .018, tag: 'head' }, () => {
    b.ell('head', [0, .430, .238], [.078, .098, .066], { rot: [-.12, 0, 0] }); b.ell('head', [0, .492, .245], [.050, .036, .055]); b.cap('head', [0, .470, .285], [0, .350, .268], .030, .040, { flat: [[1, 0, 0], .9], tag: 'face' }); b.ell('head', [0, .348, .255], [.046, .034, .036], { tag: 'face', k: .010 });
    b.mirror(() => { b.ell('head', [.060, .400, .225], [.026, .060, .045], { tag: 'head' }); });
  });
  b.mirror(() => {
    // compound eyes: long ovals with a dark band, a faint ember inside
    b.ball('head', [.0625, .470, .256], [.0290, .0430, .0330], { rot: [-.35, .25, .1], mode: 'chitin', col: [.200, .070, .040], col2: [.520, .190, .070], rough: .12, em: .30, ch: 1, seg: 12, lod: 2, ao: false }); b.ball('head', [.012, .478, .3045], .0060, { mode: 'chitin', col: [.30, .12, .05], rough: .15, seg: 6, lod: 0 });
    b.spike('mn', [.034, .350, .272], [.004, .300, .290], .0190, { mode: 'chitin', col: [.150, .080, .045], col2: [.045, .030, .025], rough: .22, bend: [.012, -.006, .008], flat: [[0, 0, 1], .7], seg: 6, sides: 7, lod: 1 });
    b.rod('head', [[.030, .335, .262], [.046, .300, .285], [.040, .262, .290], [.030, .250, .300]], [.0060, .0052, .0044, .0020], { mode: 'chitin', col: STRAW, col2: DARK, rough: .5, sides: 5, seg: 8, lod: 0 });
    // antennae: beaded, each second joint pale
    const AP = [[.026, .500, .275], [.050, .570, .350], [.085, .640, .420], [.130, .700, .520], [.180, .720, .640]]; b.rod(['an0', 'an1'], AP, [.0075, .0062, .0052, .0040, .0016], { mode: 'chitin', col: [.260, .170, .080], col2: [.480, .330, .150], rough: .45, sides: 5, seg: 22, lod: 1, ao: false });
    for (let i = 1; i < 11; i++) { const p = spl(AP, i / 11 * 4); b.ball(i < 6 ? 'an0' : 'an1', p, .0072 - .0004 * i, { mode: 'chitin', col: i & 1 ? DARK : HUSK, rough: .4, seg: 5, lod: 0, ao: false }); }
    // legs
    LL.forEach((L, i) => {
      const [H, K, F] = L, hind = i === 2, m = t => [lerp(K[0], F[0], t), lerp(K[1], F[1], t), lerp(K[2], F[2], t)], n = t => [lerp(H[0], K[0], t), lerp(H[1], K[1], t), lerp(H[2], K[2], t)];
      b.with({ res: hind ? .0105 : .0085, k: .010, tag: 'leg' }, () => {
        b.ell('body', [H[0] * .92, H[1] + .004, H[2]], hind ? [.036, .046, .048] : [.028, .034, .032], { tag: 'cox', k: .014 });
        if (hind) { b.cap(['lf2', 'lf2'], n(.02), n(.62), .058, .038, { bulge: .010, flat: [[1, 0, 0], .62], tag: 'fem' }); b.cap('lf2', n(.55), n(.97), .037, .021, { flat: [[1, 0, 0], .75], tag: 'fem' }); b.ell(['lf2', 'lt2'], K, [.021, .030, .030], { tag: 'knee', k: .008 }); b.cap('lt2', K, m(1), .0175, .0105, { tag: 'tib' }); }
        else { b.cap('lf' + i, H, n(.96), .0230, .0155, { bulge: .004 }); b.ell(['lf' + i, 'lt' + i], K, [.0165, .0185, .0175], { tag: 'knee', k: .006 }); b.cap('lt' + i, K, m(1), .0135, .0080, { tag: 'tib' }); }
        b.ell(['lt' + i, 'lp' + i], F, hind ? [.0135, .0150, .0135] : [.0105, .0115, .0105], { tag: 'tib', k: .006 }); b.cap('lp' + i, F, [F[0] + .012, .011, F[2] + (hind ? -.062 : .040)], .0095, .0065, { tag: 'tib', k: .006 });
      });
      const fz = hind ? -1 : 1; for (const e of [-1, 1]) b.spike('lp' + i, [F[0] + .012 + e * .004, .012, F[2] + fz * .040], [F[0] + .014 + e * .016, .001, F[2] + fz * .075], .0048, { mode: 'chitin', col: DARK, col2: [.32, .17, .08], bend: [0, .008, 0], seg: 4, sides: 5, lod: 0 });
      if (hind) {      // two rows of spines down the shin, chevrons are painted by the coat
        for (let j = 0; j < 9; j++) { const t = .16 + .78 * j / 8, p = m(t); for (const e of [-1, 1]) b.spike('lt2', [p[0] + e * .009, p[1], p[2] - .010], [p[0] + e * .026, p[1] - .020, p[2] - .040], .0044, { mode: 'chitin', col: [.52, .30, .12], col2: DARK, rough: .3, seg: 3, sides: 4, lod: j % 3 === 1 ? 1 : 0, ao: false }); }
      } else for (let j = 0; j < 4; j++) { const p = m(.35 + .18 * j); b.spike('lt' + i, p, [p[0] + .010, p[1] - .014, p[2] + (j & 1 ? .018 : -.018)], .0028, { mode: 'chitin', col: DARK, seg: 2, sides: 3, lod: 0, ao: false }); }
    });
    // wing case: beaten bronze with verdigris in the furrows, husk-shaped scales in rows, a pale leading edge
    sheet(b, { mode: 'metal', metal: .72, rough: .40, trans: 0, n: [14, 40], ribs: 5, up: [1, .7, 0], pt: tegPt, bone: () => ['ti', 'ti', 0], paint: (u, v, p) => {
      const n = KIT.math.fbm3(p[0] * 26, p[1] * 26, p[2] * 14, 3), row = v * 21 + (Math.floor(u * 6) & 1) * .5, hu = fr(row), hx = abs(fr(u * 6) - .5) * 2, husk = sst(.92, .55, hx * .75 + abs(hu - .5) * 1.1), edge = gs(u - .03, .05) + gs(u - .97, .04), vein = max(gs(fr(u * 3 + .02) - .02, .05), gs(fr(u * 3 + .02) - 1, .05));
      let c = mix(BRZ, BRZ2, husk * .75 + n * .25); c = mix(c, VERD, sst(.50, .72, n) * (1 - husk * .6) * .85); c = mix(c, DARK, gs(v - .36 - .05 * sin(u * 5), .030) * .55 + gs(v - .62 + .05 * sin(u * 5), .034) * .60 + sst(.94, 1, v) * .6); c = mix(c, HUSK, edge * .65); c = mix(c, [.30, .17, .07], vein * .45); return [c, mix(c, [.9, .72, .42], .25), 0, 0]; } });
    for (const u of [.02, .34, .67, .98]) { const P = []; for (let i = 0; i < 8; i++) { const p = tegPt(u, .02 + .93 * i / 7); P.push([p[0] + .0022, p[1] + .0016, p[2]]); } b.rod('ti', P, [.0062, .0056, .0050, .0042, .0034, .0028, .0022, .0012], { mode: 'metal', metal: .8, col: BRZ, col2: BRZ2, rough: .35, sides: 4, seg: 14, lod: u < .1 || u > .9 ? 1 : 0, ao: false }); }
    // hind wing: smoky amber membrane, a dark crescent band before the clear margin
    sheet(b, { mode: 'fin', rough: .35, n: [30, 14], ribs: 10, pt: hinPt, bone: u => { const t = u * 3, i = min(2, Math.floor(t)); return ['hr' + i, 'hr' + (i + 1), t - i]; }, paint: (u, v, p) => {
      const n = KIT.math.fbm3(p[0] * 9, p[2] * 9, 5, 2); let c = mix([.620, .330, .110], [.720, .520, .260], v); c = mix(c, [.075, .055, .050], sst(.60, .70, v + .07 * (n - .5)) * sst(.93, .84, v + .05 * (n - .5)) * .92); c = mix(c, [.62, .55, .40], sst(.90, .97, v) * .8); c = mix(c, [.28, .13, .05], max(0, cos(u * PI * 18)) ** 10 * .6); return [c, c, 0, .35 + .4 * sst(.2, .6, v) * (v < .62 || v > .9 ? 1 : .2)]; } });
    HR.forEach((r, i) => b.rod('hr' + i, [0, .33, .66, .97].map(q => { const p = hinPt(i / 3, q); return [p[0], p[1] + .002, p[2]]; }), [.0060 - .0012 * i, .0042 - .0008 * i, .0026, .0010], { mode: 'chitin', col: [.24, .13, .06], col2: [.45, .28, .12], rough: .5, sides: 4, seg: 8, lod: 1, ao: false }));
    b.spike(b.bones.length ? 'ab2' : 'ab2', [.012, .398, -.565], [.026, .412, -.635], .0085, { mode: 'chitin', col: OLIVE, col2: DARK, bend: [.004, .008, 0], seg: 4, sides: 5, lod: 1 });      // cerci
  });
}
function locustCoat(v) {
  const n = v.fbm(13, 3), n2 = v.fbm(44, 5), hd = v.w('head') + v.w('face'), ab = v.w('abA') + v.w('abB'), leg = v.w('leg') + v.w('fem') + v.w('tib') + v.w('knee') + v.w('cox'), sd = v.w('saddle');
  v.mode = 'chitin'; v.fur = 0; v.rough = .42; v.pat = 0; v.base(OLIVE).mix(STRAW, sst(.30, .70, n)).mix(HUSK, sst(.1, -.7, v.ny) * .7).mix(DARK, (n2 - .5) * .35);
  if (ab > .3) { const q = v.z, k = SEG.reduce((m, s) => min(m, abs(q - s[0] + .034)), 9); v.mix(DARK, sst(.016, .004, k) * .85); v.mix(EMBER, sst(-.1, -.6, v.ny) * .25); v.mix(BRZ2, gs(v.x, .018) * sst(.4, .9, v.ny) * .5); }
  if (sd > .3) { v.mix(BRZ, .55).mix(HUSK, gs(abs(v.x) - .060 - .02 * sin(v.z * 22), .010) * sst(.0, .5, v.ny) * .9).mix(DARK, gs(abs(v.x) - .083, .016) * .8 * sst(-.3, .3, v.ny)).mix(HUSK, gs(v.x, .007) * .6); v.rough = .34; }
  if (hd > .4) { v.mix(HUSK, .30).mix(DARK, v.near('eye', .004, .02) * .5).mix(DARK, gs(abs(v.x) - .052, .007) * sst(.45, .36, v.y) * .75).mix([.36, .19, .08], v.w('face') * .45); }
  if (leg > .4) { const f = v.w('fem'); v.base(STRAW).mix(OLIVE, n * .5); if (f > .3) { const t = (v.y - .35) * .67 + (-.055 - v.z) * .74, c = fr(t * 11 + abs(v.nz * .4 + v.ny * .3) * 1.2); v.mix(DARK, sst(.30, .10, abs(c - .5)) * .75 * sst(.2, .6, abs(v.nx))).mix(HUSK, sst(.7, 1, v.ny) * .5); } v.mix(DARK, v.w('knee') * .8); if (v.w('tib') > .4) v.mix([.46, .19, .09], .50).mix(STRAW, sst(.55, .75, fr(v.y * 9 + v.x * 2)) * .55).mix(DARK, sst(.10, .02, v.y) * .7); }
}
function locustPose(r, A, e) {
  const B = r.B, s = r.st, t = A.t + (e.seed || 0) * 9, k = A.ak, d = A.die, live = 1 - sst(0, .15, d), pl = A.pull * live, ht = A.hit * live, fl = A.fl || 0, sd = s.side || 1, v = s.v, dt = r.dt, dash = k === 'dash' || k === 'leap', bite = !dash;
  // slow: six feet in turn; faster: leaps, wings flicked open at the top
  const hop = r.spring(v > 1.25 && d <= 0 && !(pl > .1) ? 1 : 0, 3, 1), L = 1.15 + .16 * v; AN.multi(r, A, e, { stride: .42, lift: .075, duty: .62 }); s.hp = fr((s.hp || (e.seed || 0)) + v * dt / L); if (hop < .05) s.hp = 0;
  const GR = .34, c = s.hp, up = c < GR ? 0 : (c - GR) / (1 - GR), arc = hop * sin(PI * up), push = hop * (c < GR ? sst(.35, 1, c / GR) : 1 - sst(0, .55, up)), land = hop * (c < GR ? 1 - sst(0, .5, c / GR) : 0);
  const sq = dash ? clamp(e.state === 'strike' ? (e.stT || 0) / (e.actDur || .3) : ht > 0 ? 1 : 0, 0, 1) : 0, fly = dash ? (e.state === 'strike' ? sin(PI * clamp(sq * 1.02, 0, 1)) : 0) : 0, lift = max(0, (e.lift || 0) - (e.air || 0)) / (s.fs || 1);
  const air = clamp(max(arc, fly, lift * 2), 0, 1), y = arc * (.24 + .02 * v) + fly * .55 + lift + (s.gm || 0) * (1 - air) - .055 * land - (dash ? .085 : .035) * pl * (1 - air) + A.br * .004 - fl * .03;
  const P = r.spring(pl, 4, .8), Q = r.spring(ht, 6, .8), pit = -.30 * push * (1 - land) + .22 * hop * sst(.5, 1, up) - (dash ? .20 * P : -.10 * P) + (bite ? .30 * Q : 0) + (fly > 0 ? lerp(-.42, .40, sq) : 0) - AN.slope(r, A, e, .5) * .7 * (1 - air);
  r.mov(B.body, 0, y - .21 * sst(.1, .36, d), (bite ? -.06 * P + .20 * Q : -.08 * P)); r.rot(B.body, pit * live + fl * -.12, fl * .15 * sd, sin(s.ph * TAU) * .02 * (1 - hop) + sd * PI * .93 * sst(.03, .32, d));
  r.rot(B.head, (bite ? .16 * P - .34 * Q : -.1 * P) + .04 * sin(t * 1.3) + (A.look > 0 ? clamp(A.lookPitch || 0, -.3, .3) * .5 * A.look : 0), (A.look > 0 ? clamp(A.lookYaw || 0, -.6, .6) * A.look : .16 * sin(t * .53)) * live, 0);
  const pu = sin(t * 2.6) * .025; r.rot(B.ab0, pu + (dash ? .14 * P : 0) - .10 * air, 0, 0); r.rot(B.ab1, pu * 1.4 + (dash ? .16 * P : -.08 * Q) - .06 * air, .02 * sin(t * .9), 0); r.rot(B.ab2, pu * 1.8 - .1 * Q + .1 * sin(t * 1.7), 0, 0); r.scl(B.ab0, 1 + .02 * A.br, 1 + .03 * A.br, 1); r.scl(B.ab1, 1 + .02 * A.br, 1 + .03 * A.br, 1);
  // wings: open 0..1; the hind fan spreads only when the cases are out of its way
  const op = r.spring(clamp(max(air * 1.05, dash ? .30 * P * (1 - air) : 0, bite ? .22 * P + .35 * Q : 0, fl * .4, .45 * sst(.02, .2, d) * sst(1, .5, d) + (d > 0 ? .22 : 0)), 0, 1), 6, .85), o = clamp(op, 0, 1), fan = sst(.25, .85, o); s.fp = fr((s.fp || 0) + dt * (11 + 4 * air)); const bt = sin(s.fp * TAU) * o * live, buzz = sin(t * 61) * .03 * (dash ? P : 0);
  for (let i = 0; i < 2; i++) {
    const S = SD[i], q = i ? -1 : 1; r.rot(B['te' + S], .10 * o + .30 * bt * air + buzz, -q * (.02 + 1.28 * o), 0); r.rot(B['ti' + S], 0, 0, q * .92 * o); r.mov(B['te' + S], 0, .012 * o, 0);
    r.rot(B['hw' + S], 0, 0, q * (.10 * fan + .62 * bt * fan)); for (let j = 0; j < 4; j++) { const sw = HR[j][1], to = lerp(PI / 2 - .02 * j, sw - .12, fan), z = B['hr' + j + S]; r.rot(z, 0, q * (to - sw), 0); const g = lerp(.72, 1, fan); r.scl(z, g, 1, g); }
    r.rot(B['an0' + S], -.12 + .20 * sin(t * 1.9 + i * 1.7) * live - .55 * air + .5 * P, q * (.10 + .22 * sin(t * 1.3 + i * 2.1)), 0); r.rot(B['an1' + S], .24 * sin(t * 1.9 + i * 1.7 - .8) * live - .35 * air, q * .15 * sin(t * 2.2 + i), 0);
    r.rot(B['mn' + S], 0, 0, q * (.10 + .10 * sin(t * 7 + i) * (e.aggro ? 1 : .4) + (bite ? .60 * P : .2 * P) - (bite ? .75 * Q : 0)));
  }
  for (let i = 0; i < r.legs.length; i++) {
    const g = r.legs[i], j = i >> 1, hind = j === 2;
    if (hop > 0) { const z = c < GR ? (.5 - c / GR) * L * GR * .8 : 0; g.tx = lerp(g.tx, g.rx, hop); g.ty = lerp(g.ty, g.ry, hop); g.tz = lerp(g.tz, g.rz + z * (hind ? 1 : .5), hop); }
    if (air > 0) { const a = clamp(air * 1.6, 0, 1), ext = max(push * (1 - land), fly > 0 ? 1 - sst(.55, 1, sq) : 0); g.follow = a; if (hind) { g.tz += lerp(.06, -.34, ext) * a; g.ty += lerp(.08, -.02, ext) * a; } else { g.tz += (j ? -.02 : .05) * a; g.ty += .10 * a; g.tx *= 1 - .25 * a; } }
    else if (bite && j === 0) { const u = max(P, Q); g.ty += .13 * u; g.tz += lerp(.02, .15, Q) * u; g.tx *= 1 - .35 * u; }
    if (hind && dash) { g.tz += .05 * P * (1 - air); }
    // rubbing the hind legs on the wing cases, now and then
    if (hind && v < .05 && !e.aggro && d <= 0) { const w = sst(.70, .76, fr(t / 11)) * sst(.98, .92, fr(t / 11)); g.ty += w * (.07 + .035 * sin(t * 24 + i)); g.tz -= w * .05; }
    if (d > 0) { g.on = false; const q = sst(.04, .36, d) * (1 + .05 * sin(d * 70 + i) * (1 - sst(.25, .45, d))), dx = g.rx / g.len, w = g.side; r.rot(g.a, (hind ? -.5 : .15) * q, 0, -w * .45 * q); r.rot(g.b, (hind ? .55 : j ? -.2 : -.5) * q, 0, -w * (hind ? .25 : 1.15) * q); }
  }
  KIT.glow(s, clamp(.35 + .15 * sin(t * 1.7) + (e.aggro ? .25 : 0) + .4 * max(P, Q), 0, 1) * (1 - sst(.1, .5, d)), 0, 0);
}
KIT.register('pestlocust', {
  tris: [8200, 2400, 700], resK: 1, noFur: true, mats: true, mode: 'chitin', furMax: .01, relief: .9, aoR: .07, thinR: .012, lazy: true, lodK: 1.1, glow: [1, .36, .10, .9], variants: { '': {} }, scale: 1,
  body: locustBody, coat: locustCoat, pose: locustPose, rig: r => { for (let i = 0; i < 3; i++) for (const S of SD) r.addLeg('lf' + i + S, 'lt' + i + S, null, 'lp' + i + S, { ph: ((i + (S === 'L' ? 0 : 1)) & 1) * .5, pole: i === 2 ? [0, .8, -.6] : [0, 1, 0] }); }
});

// ===============================================================================================================
// 蝕月螟蛾 — 1.5 m across the wings, 1.1 m from palps to the end of the streamers
// ===============================================================================================================
const Y0 = .185, PEARL = [.690, .700, .620], SAGE = [.400, .470, .390], MOSS = [.215, .275, .235], MOON = [.900, .895, .760], INKG = [.085, .110, .105], ROSE = [.520, .300, .320];
// leading edge … trailing edge given at the root and at the margin, as control points
const FW = { root: [[.052, .090], [.050, .050], [.046, -.020]], m: [[.730, .080], [.770, -.040], [.700, -.110], [.560, -.140], [.430, -.170], [.300, -.185], [.170, -.150]], y: .010 };
const HW = { root: [[.048, .010], [.046, -.040], [.036, -.100]], m: [[.470, -.120], [.500, -.210], [.455, -.300], [.380, -.375], [.300, -.440], [.215, -.420], [.105, -.310]], y: -.010 };
const wpt = W => (u, v) => { const r = spl(W.root, u * 2), m = spl(W.m, u * (W.m.length - 1)), fw = W === FW, nick = 1 - .018 * (1 - sin(fr(u * 8) * PI)); return [r[0] + (m[0] - r[0]) * v * nick, Y0 + .052 + W.y + (fw ? .030 : .020) * sin(PI * min(1, v * 1.1)) * (1 - .4 * u) - .030 * v * v + .0040 * cos(u * 8 * TAU) * sst(.1, .6, v), r[1] + (m[1] - r[1]) * v * nick + (fw ? .060 : .02) * sin(PI * v) * (1 - u) * (1 - u)]; };
const fPt = wpt(FW), hPt = wpt(HW), CC = fPt(.42, .60), CR = .082;
function wPaint(W) {
  const fw = W === FW; return (u, v, p) => {
    const n = KIT.math.fbm3(p[0] * 8 + 3, p[2] * 8, 4, 3), n2 = KIT.math.noise3(p[0] * 60, p[2] * 60, 2), w = v + (n - .5) * .08 + .014 * sin(u * 8 * TAU); let c = mix(PEARL, SAGE, sst(.35, .7, n) * .55 + .45 * sst(.0, .8, v)), g = 0;
    c = mix(c, MOSS, gs(w - .30, .022) * .8 + gs(w - .82, .020) * .85 + sst(.92, .99, v) * .7); c = mix(c, [.80, .80, .70], gs(w - .345, .016) * .6 + gs(w - .865, .014) * .7); if (fw) c = mix(c, ROSE, sst(.07, .0, u) * .85); c = mix(c, MOSS, max(0, cos(u * 8 * TAU)) ** 14 * .35);
    if (fw) {      // the moon being eaten: a dark disc, the pale crescent left at its outer rim
      const x = p[0] - CC[0], z = p[2] - CC[2], a = hyp(x, z), b2 = hyp(x + .026, z + .012); c = mix(c, INKG, sst(CR * 1.22, CR * 1.06, a) * .85); const m = sst(CR * 1.01, CR * .94, a) * sst(CR * .80, CR * .88, b2); c = mix(c, MOON, m); g = m * .55;
    } else c = mix(c, INKG, sst(.050, .042, hyp(p[0] - .30, p[2] + .235)) * .8);
    const k = .88 + .22 * n2; return [c.map(q => q * k), c.map(q => q * k * lerp(1, .85, v)), g, .10 + .50 * sst(.5, 1, v) * (1 - g)];
  };
}
const TL = [[.320, Y0 + .036, -.425], [.350, Y0 + .030, -.540], [.335, Y0 + .022, -.670], [.365, Y0 + .018, -.800], [.350, Y0 + .014, -.900]];
const ML = [[.038, .140, .070, .175, .190], [.044, .135, .000, .215, .020], [.038, .140, -.070, .200, -.175]];
function mothBody(b) {
  b.bone('body', null, [0, Y0, 0], { flow: [0, -.15, -1] }); b.bone('ab0', 'body', [0, Y0 - .004, -.100], { flow: [0, -.1, -1] }); b.bone('ab1', 'ab0', [0, Y0 - .016, -.205], { flow: [0, -.15, -1] }); b.bone('ab2', 'ab1', [0, Y0 - .036, -.310], { flow: [0, -.2, -1] }); b.bone('head', 'body', [0, Y0 + .014, .108], { flow: [0, .2, -1] });
  b.mirror(() => {
    b.bone('an0', 'head', [.020, Y0 + .040, .160], { flow: [.8, .3, .4] }); b.bone('an1', 'an0', [.140, Y0 + .100, .270], { flow: [1, 0, -.2] }); b.bone('fw0', 'body', [.050, Y0 + .058, .035], { flow: [1, 0, -.2] }); b.bone('fw1', 'fw0', [.280, Y0 + .075, .030], { flow: [1, 0, -.2] }); b.bone('fw2', 'fw1', [.510, Y0 + .060, .000], { flow: [1, 0, -.2] });
    b.bone('hw0', 'body', [.046, Y0 + .040, -.040], { flow: [1, 0, -.8] }); b.bone('hw1', 'hw0', [.230, Y0 + .052, -.200], { flow: [.6, 0, -1] }); b.bone('tl0', 'hw1', TL[0], { flow: [0, 0, -1] }); b.bone('tl1', 'tl0', TL[1], { flow: [0, 0, -1] }); b.bone('tl2', 'tl1', TL[2], { flow: [0, 0, -1] }); b.bone('tl3', 'tl2', TL[3], { flow: [0, 0, -1] });
    ML.forEach((L, i) => b.bone('lg' + i, 'body', [L[0], L[1], L[2]], { flow: [0, -1, 0] }));
  });
  b.with({ res: .0115, k: .026 }, () => {
    b.ell('body', [0, Y0 + .004, .010], [.074, .076, .112], { tag: 'thorax' }); b.ell('body', [0, Y0 + .038, .040], [.056, .046, .066], { tag: 'thorax' }); b.ell('head', [0, Y0 + .012, .134], [.040, .038, .040], { tag: 'head', k: .014, res: .0080 }); b.cap('head', [0, Y0 + .008, .155], [0, Y0 - .006, .215], .020, .009, { tag: 'snout', k: .012, res: .0070 });
    b.tube(['body', 'ab0', 'ab1', 'ab2'], [[0, Y0, -.08], [0, Y0 - .004, -.17], [0, Y0 - .018, -.27], [0, Y0 - .042, -.36], [0, Y0 - .060, -.42]], [.054, .060, .052, .034, .010], { tag: 'abd', seg: 12, k: .018, res: .0105 }); b.mirror(() => b.ell('body', [.044, Y0 + .050, .018], [.026, .020, .070], { tag: 'collar', k: .018, rot: [0, .2, 0] }));
  });
  b.mirror(() => {
    b.ball('head', [.0330, Y0 + .018, .146], [.0205, .0230, .0225], { mode: 'chitin', col: [.055, .075, .060], col2: [.220, .300, .200], rough: .10, em: .40, ch: 2, seg: 10, lod: 2, ao: false });
    for (const [x, l] of [[.010, 1], [.017, .8]]) b.spike('head', [x, Y0 - .002, .190], [x * 1.3, Y0 + .012, .190 + .085 * l], .0090, { mode: 'hair', col: SAGE, col2: PEARL, bend: [.003, .010, 0], pow: .6, seg: 5, sides: 5, lod: 1, ao: false });      // long palps: the "snout" of these moths
    b.rod(['an0', 'an1'], [[.020, Y0 + .040, .160], [.075, Y0 + .085, .225], [.150, Y0 + .102, .275], [.245, Y0 + .090, .300], [.350, Y0 + .055, .285]], [.0048, .0042, .0036, .0026, .0008], { mode: 'chitin', col: PEARL, col2: SAGE, rough: .6, sides: 5, seg: 20, lod: 1, ao: false });
    ML.forEach((L, i) => { const kx = L[3] * .78, kz = lerp(L[2], L[4], .6), f = [L[3], .005, L[4]]; b.rod('lg' + i, [[L[0] * .7, L[1], L[2]], [kx, .115, kz], [lerp(kx, f[0], .7), .046, lerp(kz, f[2], .7)], f, [f[0] + .012, .003, f[2] + (i < 2 ? .022 : -.022)]], [.0115, .0075, .0044, .0030, .0008], { mode: 'chitin', col: SAGE, col2: MOSS, rough: .8, sides: 6, seg: 12, lod: 1, ao: false }); });
    const wt = (B, c0, c1) => (u, v) => v < c0 ? ['body', B[0], sst(0, .10, v) * .5 + .5] : v < c1 ? [B[0], B[1], sst(c0 - .02, c0 + .16, v)] : [B[1], B[2], sst(c1 - .02, c1 + .18, v)];
    sheet(b, { mode: 'fin', rough: .75, n: [40, 24], ribs: 8, ch: 1, pt: hPt, paint: wPaint(HW), bone: wt(['hw0', 'hw1', 'hw1'], .42, .9) }); sheet(b, { mode: 'fin', rough: .75, n: [44, 30], ribs: 8, ch: 1, pt: fPt, paint: wPaint(FW), bone: wt(['fw0', 'fw1', 'fw2'], .34, .66) });
    // streamers: a twisted ribbon that widens into a spoon at the end
    b.strip(['tl0', 'tl1', 'tl2', 'tl3'], TL, [.036, .017, .013, .024, .004], [1, 0, 0], { mode: 'fin', col: mix(PEARL, SAGE, .4), col2: ROSE, trans: .4, rough: .7, cup: .25, seg: 16, lod: 2, ao: false });
    for (let i = 0; i < 9; i++) { const u = .015 + .97 * i / 8, P = []; for (let j = 0; j < 6; j++) { const p = fPt(u, .03 + .92 * j / 5); P.push([p[0], p[1] + .0015, p[2]]); } const th = i ? .0034 : .0075; b.rod(['fw0', 'fw1', 'fw2'], P, [th, th * .7, th * .3], { mode: 'chitin', col: i ? [.30, .35, .29] : ROSE, col2: SAGE, rough: .6, sides: 4, seg: 9, lod: i ? 0 : 1, ao: false }); }
  });
  const hit = b.toSkin(); for (let i = 0; i < 22; i++) { const a = (i % 2 ? 1 : -1) * (.2 + 1.0 * hash(i)), z = .085 - .17 * fr(i * .618), h = hit([0, Y0, z], [sin(a), cos(a), .15]), p = h.p, n = h.n, L = .062 + .028 * hash(i + 5), D = [sin(a) * .3, -.1, -.92], at = (x, y) => [p[0] + n[0] * L * x + D[0] * L * y, p[1] + n[1] * L * x + D[1] * L * y, p[2] + n[2] * L * x + D[2] * L * y]; b.strip('body', [at(-.1, 0), at(.42, .3), at(.5, 1)], [.009, .011, .001], cross3(n, D), { mode: 'hair', col: hash(i) < .5 ? SAGE : [.60, .61, .54], col2: MOON, cup: .3, seg: 4, lod: 1, ao: false }); }
}
const SIDE = SD.map(S => as({ lg: [0, 1, 2].map(i => 'lg' + i + S), tl: [0, 1, 2, 3].map(i => 'tl' + i + S) }, ...['an0', 'an1', 'fw0', 'fw1', 'fw2', 'hw0', 'hw1'].map(n => ({ [n]: n + S }))));
KIT.register('pestmoth', {
  tris: [5200, 1600, 600], resK: 1, furMax: .034, relief: .45, tipCol: [.88, .88, .78], tipAmt: .55, sheen: .5, furFreq: 32, aoR: .06, thinR: .012, lazy: true, lodK: 1.1, variants: { '': {} }, scale: 1, body: mothBody,
  coat(v) {
    const n = v.fbm(16, 3), ab = v.w('abd'); v.base(PEARL).mix(SAGE, sst(.35, .7, n) * .8).mix(MOSS, sst(.2, -.7, v.ny) * .5); v.fur = .024 + .008 * n; v.lean = .5; v.tip = .6; v.comb(v.nx * .5, -.1, -.8, .5);
    if (ab > .2) { const q = fr((-v.z - .08) / .050 + .12 * (n - .5)); v.mix(MOSS, sst(.60, .74, q) * sst(1, .9, q) * .9).mix(ROSE, gs(v.x, .010) * sst(.5, .9, v.ny) * .6); v.fur = .017; v.lean = .7; } else v.mix(ROSE, v.w('collar') * .45);
    if (v.w('head') + v.w('snout') > .3) { v.mix(MOON, .35); v.fur = .012 * (1 - .6 * v.w('snout')); }
  },
  pose(r, A, e) {
    const B = r.B, s = r.st, t = A.t + (e.seed || 0) * 11, k = A.ak, d = A.die, live = 1 - sst(0, .12, d), P = r.spring(A.pull * live, 3.2, .8), Q = r.spring(A.hit * live, 5, .8), fl = A.fl || 0, sd = s.side || 1, dt = r.dt, cast = k === 'cast' || k === 'breath' || k === 'summon' || k === 'rain' || k === 'sweep' || k === 'slam';
    const f = clamp(r.spring((e.lift || 0) > .25 && d <= 0 ? 1 : 0, 1.8, .9), 0, 1), fall = sst(0, .44, d), dq = sst(.24, .42, d), rest = 1 - f, y0 = max(0, (e.lift || 0) - (e.air || 0)) / (s.fs || 1) * (1 - fall);
    // broad slow strokes; a glide with raised wings between them
    const gl = f * sst(.55, .62, fr(t / 4.3)) * sst(.92, .84, fr(t / 4.3)) * (1 - max(P, Q)), hz = 2.35 + .5 * sin(t * 1.3) + (cast ? 2.2 * P : 0); s.fp = fr((s.fp || 0) + dt * hz * (1 - .55 * gl)); const ph = s.fp * TAU, am = f * (1 - .75 * gl) * (1 - .45 * (cast ? P : 0)), st = sin(ph), lag = sin(ph - .9), hd = sin(ph - .4), j1 = sin(t * 1.7) * .6 + sin(t * 2.9 + 1) * .4, j2 = sin(t * 1.3 + 4) * .6 + sin(t * 3.1) * .4, calm = f * (1 - .8 * max(P, Q));
    const sway = r.spring(clamp(s.turn, -2, 2), 1.5, .8), by = y0 + f * (-.042 * st * am + .06 * j2) * (1 - fall) + rest * (.004 * A.br - .010) * (1 - dq) - .076 * dq + (cast ? .14 * P : 0) * f, pit = f * (-.20 + .05 * st) + (cast ? -.42 * P + .20 * Q : -.18 * P + .40 * Q) * (.3 + .7 * f) + clamp(s.vz * .06, -.15, .3) * f;
    r.mov(B.body, calm * j1 * .10, by, calm * j2 * .05 + (cast ? -.08 * P + .08 * Q : .12 * Q)); r.rot(B.body, pit * live - fl * .25, d > 0 ? sst(0, .5, d) * 5 * sd : calm * j1 * .14, calm * j1 * .20 - sway * .18 * f - fl * .3 * sd + sst(.03, .34, d) * 2.7 * sd); r.scl(B.body, 1 + A.br * .012, 1 + A.br * .012, 1);
    for (let i = 0; i < 2; i++) {
      const q = i ? -1 : 1, S = SIDE[i], roof = rest * (1 - dq) * live, a = cast ? max(P, Q) : 0;
      let e0 = f * (.20 + st * .80 * am) + gl * .22, e1 = f * (.05 + lag * .36 * am), e2 = f * (.08 + lag * .34 * am), h0 = f * (.12 + hd * .68 * am) + gl * .15, h1 = f * (.04 + sin(ph - 1.2) * .32 * am), sf = -.06 * f - .10 * gl, sh = -.05 * f, tw = -cos(ph) * .30 * am;
      e0 = lerp(e0, .70 - .95 * Q, a * .85); e1 = lerp(e1, .20 - .35 * Q, a * .8); h0 = lerp(h0, .42 - .6 * Q, a * .8); sf += .30 * Q * a;
      e0 -= roof * .34; e1 -= roof * .10; h0 -= roof * .22; sf += roof * .92; sh += roof * .42;
      if (d > 0) { const c = sst(.02, .26, d), w = q * sd > 0 ? 1 : .55; e0 = lerp(e0, lerp(.35 * w, q * sd * .32, dq), c); e1 = lerp(e1, lerp(.5 * w, -.1, dq), c); e2 = lerp(e2, lerp(-.8, -.35, dq), c); h0 = lerp(h0, lerp(.25 * w, q * sd * .32, dq), c); h1 = lerp(h1, .1, c); sf += .4 * c; sh += .3 * c; tw *= 1 - c; }
      const qv = sin(t * 43) * .03 * a; r.rot(B[S.fw0], tw, q * sf, q * (e0 + qv)); r.rot(B[S.fw1], tw * .5, 0, q * e1); r.rot(B[S.fw2], tw * .4, 0, q * e2); r.rot(B[S.hw0], tw * .7, q * sh, q * (h0 - qv)); r.rot(B[S.hw1], tw * .4, 0, q * h1);
      for (let j = 0; j < 4; j++) r.rot(B[S.tl[j]], f * (.16 * sin(ph - 1.6 - j * .75) * am + .05) + clamp(s.vz * .05, -.2, .3) * -.4 + rest * .02, q * (.13 * sin(t * 1.6 - j * .8 + i) * f) + sway * .12, 0);
      r.rot(B[S.an0], .12 * sin(t * 1.9 + i) - .3 * P + .3 * dq, q * -.14 * sin(t * 1.2 + i), 0); r.rot(B[S.an1], .18 * sin(t * 1.9 + i - .9), q * .14 * sin(t * 1.5), 0);
      for (let j = 0; j < 3; j++) r.rot(B[S.lg[j]], (j === 0 ? .7 : j === 1 ? -.3 : -.8) * f + .08 * sin(t * 2.6 + j * 2 + i) * f, q * (j === 0 ? -.3 : .2) * f, q * (-.8 * f + 1.05 * dq));
    }
    const ab = f * (.14 + .08 * st * am) + (cast ? .30 * P - .25 * Q : 0) - .3 * dq; r.rot(B.ab0, -ab * .5, 0, j1 * .05 * f); r.rot(B.ab1, -ab * .7, j1 * .07 * f, 0); r.rot(B.ab2, -ab * .8, 0, 0); r.rot(B.head, -pit * .5 * live + .25 * dq, (A.look > 0 ? clamp(A.lookYaw, -.7, .7) * A.look : sin(t * .5) * .25) * .7 * live, 0);
    s.pmY = by; s.dust = cast ? max(P * .8, Q) * live : f * .10 * live; KIT.glow(s, clamp(.55 + .18 * sin(t * 1.1) + .55 * (cast ? max(P, Q) : 0), 0, 1) * (1 - .9 * fall), clamp(.5 + .4 * max(P, Q), 0, 1) * (1 - fall), 0);
  },
  fx(e, A, g) {
    const s = e._mk, k = s ? s.dust || 0 : 0; if (!(k > .05) || A.die > .3) return; const sc = s.fs || 1, y0 = (s.pmY || 0) + .22, n = k > .35 ? 24 : 4, t = A.t;
    for (let i = 0; i < n; i++) { const q0 = t * (.36 + .12 * hash(i)) + hash(i + 30), p = fr(q0), c = Math.floor(q0), a = hash(i * 7 + c * 3) * TAU, R = .15 + .55 * hash(i + c * 5), q = (.0070 + .006 * hash(i + 9)) * sc * sin(PI * min(1, p * 1.1 + .05)); g.gatR(g.BOX, (sin(a) * R + .1 * sin(t * 3 + i * 2) * p) * sc, (y0 - p * (.5 + .4 * hash(i + 2))) * sc, (cos(a) * R * .5 - .05) * sc, t * 2 + i, i, t * 3 + i, q, q * .12, q * .75, i & 1 ? MOON : SAGE, .5 + .5 * k, .35 + .5 * k); }
  }
});
