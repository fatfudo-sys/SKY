// 75-b-mob-ape.js — 玄鐵礦猿 qz_ore_ape on XX.mobKit (model 'ape'): a heavy cave ape that has slept so long on iron ore that the ore grows on it.
// Knuckle-walker: withers 1.50 m, crest 1.75 m, standing 2.4 m. Variant qz_silver_ape 銀背山魈: larger, silver saddle, coloured face ridges.
// Guide: docs/modules/mobkit.md (section 玄鐵礦猿).
const XX = window.XX, KIT = XX.mobKit; if (!KIT || !KIT.anim) return;
const { sst, clamp, norm3, cross3, mix3 } = KIT.math, AN = KIT.anim, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, lerp = (a, b, t) => a + (b - a) * t, fr = x => x - Math.floor(x);

// ---- broken ore: a convex polyhedron cut by random planes, flat faces. c centre, r [x, y, z] half sizes, seed, o = hard-part options ----
function chunk(b, bone, c, r, seed, o) {
  const h = b._h(o, { mode: 'metal', lod: 2 }), B = b._b(bone)[0]; let q = seed * 7919 + 13; const rnd = () => { q = Math.imul(q ^ (q >>> 15), 2246822519) + 0x6D2B79F5 | 0; const t = Math.imul(q ^ (q >>> 13), 3266489909); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
  const PL = [], n = o && o.faces || 13; for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996 + rnd() * .8, s = Math.sqrt(1 - y * y); PL.push([norm3([s * cos(a) + (rnd() - .5) * .3, y + (rnd() - .5) * .3, s * sin(a) + (rnd() - .5) * .3]), .74 + rnd() * .30]); }
  const m = b._rot(o && o.rot), P0 = b._p(c), S = b.q, out = p => { const x = p[0] * r[0] * S, y = p[1] * r[1] * S, z = p[2] * r[2] * S; return [P0[0] + m[0] * x + m[1] * y + m[2] * z, P0[1] + m[3] * x + m[4] * y + m[5] * z, P0[2] + m[6] * x + m[7] * y + m[8] * z]; };
  for (const [N, d] of PL) {
    const u = norm3(cross3(abs(N[1]) < .9 ? [0, 1, 0] : [1, 0, 0], N)), w = cross3(N, u); let poly = [[-4, -4], [4, -4], [4, 4], [-4, 4]].map(e => [N[0] * d + u[0] * e[0] + w[0] * e[1], N[1] * d + u[1] * e[0] + w[1] * e[1], N[2] * d + u[2] * e[0] + w[2] * e[1]]);
    for (const [M, k] of PL) { if (M === N || !poly.length) continue; const t = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], e = poly[(i + 1) % poly.length], da = a[0] * M[0] + a[1] * M[1] + a[2] * M[2] - k, de = e[0] * M[0] + e[1] * M[1] + e[2] * M[2] - k; if (da <= 0) t.push(a); if (da * de < 0) { const s = da / (da - de); t.push([a[0] + (e[0] - a[0]) * s, a[1] + (e[1] - a[1]) * s, a[2] + (e[2] - a[2]) * s]); } } poly = t; }
    if (poly.length < 3) continue; const p = poly.map(out), e1 = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], e2 = [p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]]; let nn = norm3(cross3(e1, e2)); const cn = [p[0][0] - P0[0], p[0][1] - P0[1], p[0][2] - P0[2]], fl = nn[0] * cn[0] + nn[1] * cn[1] + nn[2] * cn[2] < 0; if (fl) nn = [-nn[0], -nn[1], -nn[2]];
    const base = h.P.length / 3, t = rnd(); p.forEach((v, i) => { h.P.push(v[0], v[1], v[2]); h.N.push(nn[0], nn[1], nn[2]); h.T.push(m[1], m[4], m[7]); h.C.push(clamp(t * .75 + .25 * (i & 1), 0, 1)); h.U.push(v[0] + v[2], v[1]); h.B.push(B, B, 0); }); for (let i = 1; i < p.length - 1; i++) fl ? h.I.push(base, base + i + 1, base + i) : h.I.push(base, base + i, base + i + 1);
  }
  return h;
}
KIT.chunk = chunk;

// ===============================================================================================================
// anatomy
// ===============================================================================================================
const AL = {
  body: [0, 1.10, -.10], hips: [0, .98, -.42], chest: [0, 1.18, .14], neck: [0, 1.36, .36], neck1: [0, 1.43, .48], head: [0, 1.47, .58], jaw: [0, 1.385, .665], ear: [.118, 1.50, .625],
  scap: [.17, 1.36, .20], hum: [.335, 1.24, .27], rad: [.430, .745, .185], mc: [.385, .275, .325], pawF: [.385, .125, .345],
  fem: [.170, .92, -.42], tib: [.270, .555, -.135], mt: [.225, .130, -.430], pawH: [.240, .050, -.245]
};
const HD = { at: [0, 1.47, .58], s: 1.06, by: [0, .0, .02] };
function apeBody(b) {
  KIT.quadBones(b, AL); b.sfx = 'R'; b.s = -1; b.bone('rock', 'pawF', [.385, .02, .37], { flow: [0, -1, 0] }); b.sfx = ''; b.s = 1;
  // ---- trunk: a barrel hung between huge shoulders, falling away to a small rump ----
  b.with({ res: .028, k: .10 }, () => {
    b.ell('chest', [0, 1.115, .150], [.350, .335, .345], { rot: [-.25, 0, 0], tag: 'ribs' }); b.ell('chest', [0, 1.335, .145], [.295, .150, .260], { rot: [.10, 0, 0], tag: 'ribs' });
    b.cap(['body', 'hips'], [0, 1.045, -.04], [0, .965, -.40], .318, .245, { tag: 'waist', k: .12 }); b.ell('body', [0, .890, -.115], [.345, .300, .345], { tag: 'belly', k: .11 });
    b.ell('hips', [0, .925, -.475], [.215, .215, .185], { rot: [-.3, 0, 0], tag: 'rump' });
    b.cap(['chest', 'neck1'], [0, 1.375, .170], [0, 1.455, .470], .215, .160, { tag: 'neck', k: .09 }); b.cap(['chest', 'neck1'], [0, 1.195, .335], [0, 1.330, .530], .200, .130, { tag: 'neck', k: .07 });
  });
  b.mirror(() => {
    b.with({ res: .024, k: .055 }, () => {
      b.ell('chest', [.125, 1.085, .405], [.150, .150, .095], { rot: [-.10, .30, 0], tag: 'pec', k: .05 });                                                     // pectoral
      b.cap(['neck', 'scap'], [.080, 1.450, .330], [.265, 1.375, .220], .105, .110, { tag: 'neck', k: .09 });                                                  // trapezius
      b.ell('scap', [.215, 1.300, .070], [.120, .200, .175], { rot: [.35, .1, -.35], tag: 'ribs', k: .09 });                                                       // scapular mass, latissimus
      b.ell(['scap', 'hum'], [.366, 1.245, .245], [.142, .188, .165], { rot: [.05, 0, .22], tag: 'shoulder', k: .06 });                                               // deltoid
      b.cap('hum', [.365, 1.140, .285], [.425, .800, .225], .100, .072, { bulge: .012, tag: 'arm', k: .06 });                                                      // biceps
      b.cap('hum', [.375, 1.130, .175], [.432, .775, .135], .098, .066, { bulge: .014, tag: 'arm', k: .06 });                                                      // triceps
      b.cap(['fem', 'tib'], [.165, .880, -.420], [.262, .580, -.165], .186, .106, { tag: 'thigh', k: .08 }); b.cap(['fem', 'tib'], [.155, .860, -.510], [.245, .480, -.290], .122, .070, { tag: 'thigh', k: .07 });
    });
    b.with({ res: .0185, k: .035 }, () => {
      b.cap(['hum', 'rad'], [.430, .775, .165], [.432, .720, .175], .074, .080, { tag: 'arm', k: .04 }); b.cap('rad', [.428, .720, .195], [.390, .320, .318], .088, .054, { bulge: .016, tag: 'fore', k: .04 });
      b.cap('rad', [.452, .690, .190], [.420, .430, .290], .060, .030, { tag: 'fore', k: .035 }); b.ell(['rad', 'mc'], [.386, .275, .326], [.060, .052, .048], { tag: 'fore', k: .025 });
      b.cap('tib', [.265, .555, -.160], [.228, .180, -.415], .098, .056, { bulge: .010, tag: 'shin', k: .045 }); b.cap('tib', [.250, .460, -.270], [.225, .190, -.450], .055, .030, { tag: 'shin', k: .04 }); b.ell(['tib', 'mt'], [.225, .132, -.430], [.050, .055, .055], { tag: 'shin', k: .03 });
    });
    // ---- hand: metacarpals upright, the fingers folded under so that the middle joints carry the weight ----
    b.group(.020, () => b.with({ res: .0125, k: .014, tag: 'hand' }, () => {
      b.cap('mc', [.386, .262, .328], [.386, .140, .342], .050, .052, { flat: [[1, 0, 0], 1.42], k: .02 });
      for (let i = 0; i < 4; i++) { const x = .386 + (i - 1.5) * .0415, l = i === 0 || i === 3 ? .92 : 1; b.cap('pawF', [x, .130, .352], [x, .046, .352 + .046 * l], .0275, .0250, { bulge: .001 }); b.cap('pawF', [x, .040, .352 + .042 * l], [x, .030, .318], .0245, .0205, { k: .010 }); b.cap('pawF', [x, .032, .314], [x, .078, .300], .0205, .0170, { k: .008 }); }
      b.cap('pawF', [.330, .205, .345], [.318, .120, .342], .024, .0185, { k: .014 }); b.cap('pawF', [.318, .120, .342], [.330, .085, .322], .0180, .0145, { k: .008 });                       // short thumb
    }));
    // ---- foot: flat sole, heel, spread big toe ----
    b.group(.024, () => b.with({ res: .0130, k: .018, tag: 'foot' }, () => {
      b.cap('mt', [.224, .062, -.452], [.236, .058, -.270], .052, .056, { flat: [[0, 1, 0], .84], k: .025 }); b.ell('mt', [.224, .058, -.470], [.050, .054, .052], { k: .025 });
      for (let i = 0; i < 4; i++) { const x = .222 + i * .0335, z = -.108 - i * .017 - (i === 0 ? .012 : 0); b.cap('pawH', [x + .002, .046, -.232], [x + .010, .030, z], .0225, .0185, { bulge: .002 }); b.ell('pawH', [x + .0115, .040, z + .012], [.0110, .0050, .0110], { k: .004, res: .008, tag: 'nail' }); }
      b.cap('mt', [.190, .050, -.330], [.142, .036, -.205], .030, .0240, { bulge: .003 });
    }));
  });
  b.xf(HD.at, HD.s, HD.by, () => apeHead(b));
  // ---- iron ore: scabs that have grown through the hide over the shoulders, the nape and the back of the forearms ----
  const IR = { mode: 'metal', col: [.470, .475, .490], col2: [.400, .325, .275], rough: .42, metal: .45, faces: 13 };
  const put = (bn, p, n, sz, sd, k) => { n = norm3(n); const rx = Math.atan2(n[2], n[1]), rz = -Math.asin(n[0]); chunk(b, bn, [p[0] + n[0] * sz * .18, p[1] + n[1] * sz * .18, p[2] + n[2] * sz * .18], [sz * (.80 + .3 * fr(sd * .37)), sz * (k || .62), sz * (.85 + .4 * fr(sd * .71))], sd, Object.assign({ rot: [rx, 0, rz] }, IR, { col: mix3(IR.col, [.44, .435, .43], fr(sd * .618) * .6), lod: sz > .055 ? 2 : 1 })); b.point(sz > .05 ? 'ore' : 'oreS', p); };
  b.mirror(s => { const k = s > 0 ? 0 : 40;
    for (const [bn, p, n, sz, h] of [['scap', [.300, 1.465, .205], [.45, .88, -.05], .092, .80], ['scap', [.395, 1.405, .285], [.72, .62, .25], .074, .75], ['scap', [.355, 1.415, .110], [.58, .74, -.34], .070, .8], ['scap', [.225, 1.510, .275], [.28, .95, .10], .062, .75], ['hum', [.490, 1.290, .240], [.95, .28, .05], .064, .7], ['scap', [.255, 1.482, .095], [.35, .85, -.35], .058, .8], ['hum', [.460, 1.300, .345], [.75, .30, .55], .046], ['hum', [.490, 1.175, .280], [.96, .05, .22], .044], ['chest', [.170, 1.475, .035], [.25, .90, -.32], .050],
      ['rad', [.502, .640, .170], [.90, .20, -.35], .058, .7], ['rad', [.498, .555, .205], [.92, .02, -.32], .050, .75], ['rad', [.478, .650, .105], [.52, .28, -.80], .046], ['rad', [.474, .475, .225], [.88, -.05, -.42], .040], ['rad', [.505, .610, .245], [.95, 0, .25], .036], ['rad', [.458, .400, .262], [.88, 0, -.42], .030]])
      if (s > 0 || sz !== .046) put(bn, s > 0 ? p : [p[0] - .008, p[1] + .012, p[2] + .02 * sin(k + p[1] * 40)], n, sz * (s > 0 ? 1 : .92 + .16 * fr(p[2] * 31)), k + Math.round(p[1] * 97 + p[2] * 53), h);
  });
  for (const [z, x, y, sz, sd] of [[.02, .02, 1.550, .056, 71], [.12, -.045, 1.575, .066, 72], [-.10, .03, 1.425, .044, 73], [.22, .05, 1.580, .050, 74], [-.19, -.03, 1.322, .034, 75]]) put(z > -.05 ? 'chest' : 'body', [x, y, z], [x * 2, 1, -.35], sz, sd, .75);
  // the boulder of the throw: carried by the right fist, scaled to nothing the rest of the time
  b.sfx = 'R'; b.s = -1; chunk(b, 'rock', [.385, -.035, .385], [.205, .175, .195], 5, { mode: 'stone', col: [.33, .31, .29], col2: [.40, .37, .33], rough: .9, faces: 17, ao: false }); chunk(b, 'rock', [.300, .010, .440], [.090, .075, .085], 9, Object.assign({}, IR, { ao: false })); b.sfx = ''; b.s = 1;
}
function apeHead(b) {
  b.with({ res: .0135, k: .045, tag: 'head' }, () => {
    b.ell('head', [0, 1.525, .625], [.112, .098, .132], { tag: 'skull', k: .06 });
    b.cap('head', [0, 1.592, .690], [0, 1.668, .545], .044, .058, { flat: [[1, 0, 0], .72], tag: 'crest', k: .06 }); b.cap(['head', 'neck1'], [0, 1.668, .545], [0, 1.555, .380], .058, .100, { flat: [[1, 0, 0], .92], tag: 'crest', k: .08 });
    b.ell('head', [0, 1.412, .788], [.084, .070, .092], { tag: 'face', k: .035, res: .0115 }); b.ell('head', [0, 1.388, .838], [.068, .040, .048], { tag: 'face', k: .025, res: .0105 });                        // muzzle, long upper lip
    b.cap('jaw', [0, 1.330, .672], [0, 1.322, .815], .070, .048, { flat: [[1, 0, 0], 1.14], tag: 'jaw', k: .016, res: .0115 }); b.ell('jaw', [0, 1.324, .842], [.047, .035, .032], { tag: 'jaw', k: .02, res: .0105 });
    b.cap('head', [0, 1.530, .772], [0, 1.468, .832], .020, .021, { tag: 'face', k: .022, res: .0095 });                                                                                  // bridge of the nose
  });
  b.mirror(() => {
    b.with({ res: .0125, k: .035, tag: 'head' }, () => {
      b.ell('head', [.066, 1.560, .610], [.056, .090, .100], { tag: 'skull', k: .05 }); b.ell('head', [.084, 1.425, .672], [.044, .096, .072], { rot: [.1, .1, 0], tag: 'cheek', k: .045 });                      // temporalis, masseter
      b.cap('head', [0, 1.571, .776], [.052, 1.572, .770], .0265, .0265, { tag: 'brow', k: .022, res: .0095 }); b.cap('head', [.052, 1.572, .770], [.092, 1.543, .722], .0265, .0200, { tag: 'brow', k: .022, res: .0095 });     // brow ridge
      b.cap('head', [.080, 1.500, .738], [.052, 1.468, .785], .0230, .0220, { tag: 'face', k: .026, res: .0095 });                                                                          // cheekbone
      b.cap('head', [.029, 1.500, .800], [.044, 1.432, .848], .0110, .0150, { tag: 'ridge', k: .010, res: .0075 }); b.cap('head', [.053, 1.486, .788], [.063, 1.428, .824], .0075, .0100, { tag: 'ridge', k: .009, res: .0075 });       // folds beside the nose
    });
    b.group(.012, () => b.with({ res: .0068, k: .010, tag: 'nose' }, () => { b.cap('head', [.010, 1.458, .858], [.0345, 1.440, .853], .0180, .0145, {}); b.cap('head', [.0345, 1.440, .853], [.012, 1.424, .872], .0130, .0100, {}); b.ell('head', [.0185, 1.4395, .876], [.0098, .0088, .016], { cut: true, k: .005, res: .0050, tag: 'nostril', rot: [.35, .35, 0] }); }));
    b.group(.012, () => b.with({ res: .0072, tag: 'ear' }, () => { b.ell('ear', [.128, 1.512, .628], [.0125, .036, .027], { rot: [0, -.45, -.1], k: .012 }); b.ell('ear', [.140, 1.512, .634], [.0100, .024, .017], { rot: [0, -.45, -.1], cut: true, k: .006, tag: 'earIn' }); }));
    b.lidEye('head', [.0465, 1.5265, .7730], .0165, [.30, -.02, 1], { gaze: [.10, 0, 1], open: [.0165, .0086], tilt: -.12, lid: .0052, iris: [.86, .52, .12], sclera: [.10, .07, .055], irisR: .70, glow: .50, lidCol: [.10, .088, .085], res: .0052 });
    b.point('bag', [.048, 1.500, .788]); b.point('cheek', [.10, 1.41, .66]); b.point('lip', [.050, 1.352, .840]);
    b.cap('jaw', [.076, 1.3555, .745], [.046, 1.3530, .890], .0048, .0044, { cut: true, k: .006, res: .0080 });
    const T = { mode: 'bone', col: [.62, .54, .40], col2: [.80, .74, .60], rough: .25, lod: 0, seg: 5, sides: 6 };
    b.spike('head', [.0360, 1.366, .840], [.0350, 1.324, .845], .0098, Object.assign({ bend: [.002, 0, .006] }, T)); b.spike('jaw', [.0290, 1.336, .838], [.0300, 1.374, .845], .0092, Object.assign({ bend: [.002, 0, .005] }, T));
    for (let i = 0; i < 2; i++) { b.spike('head', [.008 + i * .0145, 1.368, .860 - i * .003], [.008 + i * .0145, 1.3490, .861 - i * .003], .0078, Object.assign({}, T, { pow: .35, flat: [[0, 0, 1], .6] })); b.spike('jaw', [.006 + i * .0115, 1.336, .852 - i * .002], [.006 + i * .0115, 1.353, .853 - i * .002], .0064, Object.assign({}, T, { pow: .35, flat: [[0, 0, 1], .6] })); }
    for (let i = 0; i < 4; i++) b.spike(i & 1 ? 'jaw' : 'head', [.037 + i * .002, i & 1 ? 1.334 : 1.370, .815 - i * .015], [.037 + i * .002, i & 1 ? 1.3515 : 1.3550, .814 - i * .015], .0080, Object.assign({}, T, { pow: .4 }));
  });
  b.mouth('jaw', [.072, 1.3555, .752], [.048, 1.3530, .886], { gap: .0060, res: .0085, tongue: false }); b.ball('jaw', [0, 1.3440, .800], [.032, .0060, .046], { mode: 'skin', col: [.40, .16, .16], col2: [.50, .24, .23], rough: .3, lod: 0 });
}

// ===============================================================================================================
// coat: coarse charcoal hair, long on the arms, short on the saddle; bare leaden face, chest, hands and feet; rust where the ore breaks through
// ===============================================================================================================
function apeCoat(v, V) {
  const fur = V.fur || [.315, .292, .275], dark = V.dark || [.225, .208, .198], grey = V.grey || [.480, .460, .435], rust = V.rust || [.375, .260, .185], skin = V.skin || [.225, .203, .198], deep = [.085, .073, .073], pale = V.pale || [.315, .285, .272];
  const y = v.y, z = v.z, ax = abs(v.x), n = v.fbm(6, 3), n2 = v.fbm(21, 7), arm = v.w('arm') + v.w('shoulder'), fore = v.w('fore'), leg = v.w('thigh') + v.w('shin'), hand = v.w('hand'), foot = v.w('foot') + v.w('nail'), hd = min(1, v.w('head') + v.w('skull') + v.w('crest') + v.w('cheek') + v.w('jaw') + v.w('face') + v.w('brow') + v.w('ridge') + v.w('nose') + v.w('lid')), ear = min(1, v.w('ear') + v.w('earIn'));
  const up = sst(-.1, .75, v.ny), back = up * sst(.42, .10, z) * (1 - hd) * (1 - min(1, arm * 1.2)) * (1 - fore);
  v.base(fur).mix(dark, .55 * min(1, arm + fore + leg)).mix(rust, .35 * sst(.45, .75, n)).mix(grey, back * (.35 + .4 * n)); v.mark(grey, min(.5, .5 * sst(.35, .9, n2 + .25 * up - .1) * (1 - hd * .8)));
  v.fur = .060 + .018 * n - .026 * back; v.lean = .66; v.tip = .45 * (.4 + .6 * up);
  v.fur = lerp(v.fur, .078 + .020 * n, min(1, arm)); v.fur = lerp(v.fur, .098 * sst(.24, .42, y) + .012, min(1, fore)); v.fur = lerp(v.fur, .074, min(1, leg)); if (fore > .3) { v.lean = .58; v.comb(v.side * .25, -.62, -.72, .55 * fore); } if (arm > .3) v.comb(v.side * .15, -.95, -.35, .6 * min(1, arm));
  if (V.silver) { const sd = sst(.35, -.02, z) * sst(.78, 1.02, y + up * .12 + (n - .5) * .16) * (1 - min(1, arm * 1.3)) * (1 - fore) * (1 - hd); v.mix(V.silver, sd * .92); v.mark(V.silver, .5 * sst(0, .5, sd) + (n2 - .5) * .3 * sd); v.tip = lerp(v.tip, .9, sd); }
  // chest and belly: hair thins out to bare hide
  const bare = sst(.10, .55, v.nz * .75 - .62 * v.ny + (n2 - .5) * .35) * sst(.285, .200, ax + (n - .5) * .06) * sst(1.30, 1.18, y) * sst(.02, .20, z + (n2 - .5) * .08) * (1 - hd); v.mix(skin, bare).mix(pale, bare * .70 * sst(.15, .65, n2)); v.fur = lerp(v.fur, .0022, bare); v.pat *= 1 - bare; v.rough = lerp(v.rough, .64, bare); v.mix(deep, bare * .45 * sst(.030, .0, ax));
  // hands and feet
  { const f = hand * sst(.215, .150, y + (n2 - .5) * .05), g = foot * sst(.085, .045, y + (n2 - .5) * .03 + (z + .30) * -.22), q = max(f, g); v.mix(skin, q).mix(deep, q * .45 * sst(.05, .02, y)); v.fur = lerp(lerp(v.fur, .030, hand), 0, q); v.fur = lerp(v.fur, .018 * (1 - g), min(1, foot)); v.pat *= 1 - q; v.rough = lerp(v.rough, .55, q); v.tip *= 1 - q; if (v.w('nail') > .45) { v.base([.055, .048, .045]); v.rough = .35; v.fur = 0; } }
  v.local(HD.at, HD.s, HD.by); if (hd > .02) {
    const x = v.lx, y = v.ly, z = v.lz, hf = min(1, hd), ey = v.dist('eye') / HD.s, crown = sst(1.565, 1.62, y);
    const face = sst(.700, .728, z + (n2 - .5) * .020 - max(0, x - .06) * .25 + sst(1.45, 1.36, y) * .004) * sst(1.606, 1.590, y + (n2 - .5) * .014) * sst(1.293, 1.312, y + (n2 - .5) * .01);
    v.mix(dark, hf * .5).mix(rust, hf * crown * .50); v.fur = lerp(v.fur, .034 + .026 * v.w('crest') + v.near('cheek', .02, .12) * .022, hf); v.lean = .72; v.comb((x > .02 ? v.side : 0) * .4, crown * .25 - .25 * (1 - crown), -1, hf * .6);
    if (V.mane) { v.mix(V.mane, hf * (1 - face) * .94); v.tip = lerp(v.tip, .9, hf * (1 - face)); v.fur += .03 * hf * (1 - face); }      // 白首（99-qz-fort-6-raid.js 的朱厭）
    if (face > 0) {
      const f = face * hf; v.mix(skin, f); v.fur *= 1 - f; v.pat *= 1 - f; v.tip *= 1 - f; v.rough = lerp(v.rough, .60, f);
      v.mix(pale, f * .40 * v.w('brow') * sst(.1, .8, v.ny + .3)).mix(pale, f * .35 * sst(1.41, 1.35, y) * sst(.80, .86, z)).mix(deep, f * .75 * sst(.034, .019, ey)).mix(pale, f * .30 * v.near('bag', .006, .018)); v.mix(deep, f * .5 * sst(.75, .45, v.ao)); v.mul(1 - f * .22 * sst(.3, .1, abs(fr(y * 62 + x * 8 + n2 * .8) - .5)) * sst(.79, .76, z) * (1 - v.w('nose')));                      // fine wrinkles
      v.mix(deep, f * .55 * v.w('nose') * .6); v.mix(deep, v.w('nostril'));
      if (V.ridge) { const rg = v.w('ridge') + v.w('face') * .5, a = sst(.012, .022, x) * sst(.076, .062, x) * sst(1.408, 1.424, y) * sst(1.520, 1.500, y) * sst(.765, .785, z), r2 = sst(.024, .013, x) * sst(1.445, 1.46, y) * sst(1.565, 1.54, y); v.mix(V.ridge, a * .9 * (.75 + .5 * rg)).mix(mix3(V.ridge, deep, .55), a * sst(.72, .45, v.ao) * .8).mix(V.noseCol, max(r2, v.w('nose') * .85) * .85); v.em = .05 * a; }
    } else if (V.beard) v.mix(V.beard, hf * sst(1.40, 1.34, y) * sst(.66, .70, z) * .7);
    const lip = v.near('lip', .02, .09) * sst(.0070, .0025, abs(y - 1.3545)); v.mix(deep, lip * .85); if (lip > .5) v.fur = 0;
  }
  if (ear > .1) { v.mix(skin, min(1, ear) * .95); v.fur *= 1 - min(1, ear); v.pat *= 1 - min(1, ear); v.trans = .3 * v.thin; v.rough = .5; }
  // hide round the ore: crusted, stained with rust, hair worn away
  { const o = max(v.near('ore', .055, .125), v.near('oreS', .030, .075)) * (1 - hd); if (o > 0) { const q = sst(.15, .65, o + (n2 - .5) * .5); v.mix([.175, .125, .098], q * .75).mix([.27, .155, .09], q * sst(.55, .8, n2) * .6); v.fur *= 1 - .80 * q; v.pat *= 1 - q; v.rough = lerp(v.rough, .8, q); v.tip *= 1 - q; } }
  const mo = v.mouth(); if (mo > .02) { v.mix([.20, .060, .058], mo); v.fur *= 1 - mo; if (mo > .5) { v.fur = 0; v.mode = 'skin'; v.rough = .32; } }
  if (v.w('lid') > .5) { v.mix(deep, .55); v.fur = 0; v.rough = .38; }
}

// ===============================================================================================================
// animation. Fists and feet are IK targets; every attack adds a rearing angle of the trunk about the hips and moves the fists
// ===============================================================================================================
const G = { walk: 1.7, trot: 3.6, h: 1.02, rr: .30, lift: .085, stride: .92, bounce: .9, flex: .62, sway: 1.15, look: .8 };
const DY = AL.body[1] - AL.hips[1], DZ = AL.body[2] - AL.hips[2], CY = AL.chest[1] - AL.body[1], CZ = AL.chest[2] - AL.body[2], CP = [0, 0];
// fist → (x, y, z) in the creature's space by the amount u; lp pitch of the hand (0 hangs down, −π/2 points forward, −π up), fy its heading, out = how far the elbow turns outwards
function fist(L, u, x, y, z, lp, fy, out) { L.tx = lerp(L.tx, x, u); L.ty = lerp(L.ty, y, u); L.tz = lerp(L.tz, z, u); L.lp = lerp(L.lp, lp, u); L.fp = L.lp; L.fy = lerp(L.fy, fy, u); const p = L.pole, q = L.pole0, k = u * out; p[0] = lerp(q[0], L.side * .95, k); p[1] = lerp(q[1], -.30, k); p[2] = lerp(q[2], -.10, k); }
function apePose(r, A, e) {
  const B = r.B, s = r.st, k = A.ak, pl = A.pull, ht = A.hit, d = A.die, fl = A.fl || 0, sd = (e.seed || 0) < .5 ? 1 : -1, wind = e.state === 'windup', act = max(pl, ht), FL = r.legs[1], FR = r.legs[3];
  let rear = 0, fwd = 0, dip = 0, tw = 0, jaw = .02 * (1 + A.br), nod = 0, dig = 0, up = 0;
  if (k === 'slam') { rear = .86 * pl - .10 * ht; fwd = -.02 * pl + .17 * ht; dip = .11 * ht; nod = -.16 * pl + .10 * ht; jaw += .45 * pl * sst(.5, 1, A.wp) + .30 * ht; }
  else if (k === 'cast') { up = wind ? sst(.42, .86, A.wp) : pl; dig = wind ? sst(0, .26, A.wp) * (1 - sst(.40, .62, A.wp)) : 0; rear = .80 * up + .22 * ht - .16 * dig; dip = .16 * dig; fwd = .10 * dig - .05 * up + .13 * ht; tw = -.42 * up + .50 * ht - .20 * dig; nod = .10 * dig; jaw += .16 * up + .42 * ht; }
  else if (k === 'sweep') { rear = .30 * pl + .16 * ht; tw = sd * (-.52 * pl + .62 * ht); fwd = -.05 * pl + .10 * ht; dip = .05 * act; jaw += .14 * pl + .38 * ht; }
  else if (k === 'roar' || k === 'summon' || k === 'breath' || k === 'rain') { rear = .84 * act; nod = -.12 * pl - .22 * ht; jaw += .16 * pl + .62 * ht + .03 * sin(A.t * 34) * ht; }
  else if (act > 0) { dip = .10 * pl; rear = -.05 * pl + .10 * ht; fwd = -.12 * pl + .26 * ht; nod = .12 * pl - .10 * ht; jaw += .22 * pl * (1 - ht) + .50 * sin(PI * min(1, ht)) + .12 * ht; }      // bite, charge
  if (fl > 0) { rear += .22 * fl; tw += .22 * fl * sd; nod -= .18 * fl; jaw += .30 * fl; fwd -= .07 * fl; }
  const alive = 1 - sst(0, .22, d); rear *= alive; rear = max(-.2, rear); const q = clamp(rear, 0, 1.1);
  // rest carriage
  const idle = 1 - min(1, (s.run || 0) + act + d * 4), t = A.t; r.rot(B.neck, .05 + nod * .4, 0, 0); r.rot(B.head, .05 + nod * .6 + idle * sin(t * .61) * .03, 0, idle * sin(t * .43 + 2) * .04);
  // trunk about the hips
  { const c = cos(rear), n = sin(rear); r.rot(B.body, -rear, 0, 0); r.mov(B.body, 0, -.050 * q + DY * c + DZ * n - DY - dip, .13 * q - DY * n + DZ * c - DZ + fwd); r.rot(B.hips, rear * .30, -tw * .25, 0); r.rot(B.chest, -rear * .10, tw, tw * .10); r.rot(B.neck, rear * .30, -tw * .35, 0); r.rot(B.neck1, rear * .28, -tw * .25, 0); r.rot(B.head, rear * .42, -tw * .25, 0); }
  r.crouch = .055 * (1 - min(1, q)) * alive; AN.quad(r, A, e, G);
  for (let i = 0; i < 4; i++) { const L = r.legs[i], p = L.pole, o = L.pole0; p[0] = o[0]; p[1] = o[1]; p[2] = o[2]; if (L.front) L.fp = L.lp *= .8; else { L.tz += .14 * q; L.tx += L.side * .09 * q; } }
  // the shoulders roll forward over the planted fist
  if (act > 0) {
    if (k === 'slam') for (let i = 1; i < 4; i += 2) { const L = r.legs[i], S = L.side; fist(L, pl, S * .24, 2.33, .18, -2.65, 0, .9); fist(L, ht, S * .20, .135 + 1.15 * sin(PI * ht) * (e.state === 'strike' ? 1 : .15), .98 + .22 * sin(PI * ht), -.30, 0, .35); }
    else if (k === 'cast') {      // right arm: tears a boulder out of the ground, swings it back over the shoulder, hurls it
      fist(FR, dig, -.30, .10, .80, -.35, 0, .3); fist(FR, up, -.58, 2.18, -.42, -3.45, 0, .8); fist(FR, ht, -.16, 1.42 + .75 * sin(PI * ht) * (e.state === 'strike' ? 1 : 0), 1.10, -1.75, 0, .5);
      fist(FL, .85 * up, .40, 1.45, .72, -1.35, -.2, .7); fist(FL, ht * .7, .46, .55, .30, -.2, 0, .4);
    }
    else if (k === 'sweep') { const L = sd > 0 ? FL : FR, S = L.side; fist(L, pl, -S * .26, 1.02, .74, -1.15, -S * .95, .85); fist(L, ht, S * lerp(-.10, 1.12, ht), 1.02, .62 + .42 * sin(PI * ht), -1.35, S * lerp(-.4, 1.15, ht), .75); }
    else if (k === 'roar' || k === 'summon' || k === 'breath' || k === 'rain') {      // the fists drum on the chest in turn
      const c = cos(rear), n = sin(rear); for (let i = 1; i < 4; i += 2) { const L = r.legs[i], S = L.side, bt = .5 + .5 * sin(t * 15 + (S > 0 ? 0 : PI)), o = Math.pow(bt, .7), y = .90 - .22 * o, z = .40 + .14 * o, yy = y - AL.hips[1], zz = z - AL.hips[2]; CP[0] = AL.hips[1] - .050 * q + yy * c + zz * n; CP[1] = AL.hips[2] + .13 * q - yy * n + zz * c; fist(L, sst(.25, .8, act), S * (.140 + .20 * o), CP[0], CP[1], -1.75, -S * 1.15, 1); }
    }
    else if (k === 'dash' || k === 'leap') { for (let i = 1; i < 4; i += 2) { const L = r.legs[i]; fist(L, ht * .8, L.side * .34, .42, .95, -.8, 0, .2); } }
  }
  if (k !== 'slam' && k !== 'cast' && k !== 'sweep' && fl > 0) { const L = sd > 0 ? FR : FL; fist(L, fl * .7, L.side * .40, .55, .55, -.6, 0, .4); }
  // boulder: grows out of the ground as the fist closes on it, gone once it is thrown
  { let g = 0; if (k === 'cast') g = wind ? sst(.24, .44, A.wp) : e.state === 'strike' ? (ht < .62 ? 1 : 0) : 0; r.scl(B.rockR, max(.001, g)); }
  if (d > 0) {      // knees give, the ape topples over a shoulder; fists open the way down
    const u = AN.fall(r, A, B.body, G.h, G.rr, s.side || 1); r.rot(B.neck, u * .22, 0, -(s.side || 1) * .20 * u); r.rot(B.head, u * .18, 0, -(s.side || 1) * .12 * u); jaw = lerp(jaw, .20, u); for (let i = 0; i < 4; i++) { const L = r.legs[i]; L.lp -= u * (L.front ? .7 : -.25); L.fp = L.lp; }
  }
  r.rot(B.jaw, jaw - .070, 0, 0); r.mov(B.jaw, 0, -jaw * .006, 0);
}
KIT.register('ape', {
  tris: [21000, 5400, 1300], lodK: 1.2, resK: 1.85, furMax: .125, body: apeBody, coat: apeCoat, pose: apePose, tipCol: [.42, .39, .36], tipAmt: .45, sheen: .55, strand: 1.5, furFreq: 16, wet: .14, aoR: .16, thinR: .025, lazy: true,
  rig: r => { for (const L of r.legs) L.pole0 = Float32Array.from(L.pole); },
  keep: (x, y, z) => (z > .70 && y > 1.28 ? 2.2 : 0),
  variants: { '': {}, qz_ore_ape: {},
    qz_silver_ape: { scale: 1.24, fur: [.235, .230, .238], dark: [.165, .162, .172], silver: [.600, .605, .620], ridge: [.250, .340, .470], noseCol: [.500, .165, .130], beard: [.480, .330, .160], skin: [.150, .138, .145], eye: { iris: [.92, .60, .16], glow: .7 } } },
  hardPaint(o, V) { return V.silver && o.mode === 'metal' ? { col: [o.col[0] * 1.25, o.col[1] * 1.3, o.col[2] * 1.4], col2: [.30, .30, .33] } : null; }
});
