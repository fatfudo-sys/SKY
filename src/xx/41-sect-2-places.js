// 41-sect-2-places.js — detail layer of the sect architecture, part 2b: pieces made for one building of 40-arch.js (hall porch, gate lions, bronze
// burner, stair treads, pagoda galleries …). docs/modules/arch.md "Detail layer".
const XX = window.XX, A = XX && XX.arch, D = A && A.sect; if (!D) return;
const K = A.kit, C = K.C, M0 = K.M, M = D.M, P = D.P, { sub, V, Q, face, style, toFine, ngon, rectPoly, polyInfo, offsetPoly } = K, { bbox, prof, psweep, rectProf, ringProf, turn, surf, extr, sculpt, part, put, putM, beam, fan } = D;
const PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, W1 = [1, 1, 1];
const yawX = (a, b) => Math.atan2(-(b[1] - a[1]), b[0] - a[0]);      // local +X along a → b

D.beamBox = (cx, y0, cz, sx, sy, sz) => { const al = sx > sz; beam(al ? [cx - sx / 2, cz] : [cx, cz - sz / 2], al ? [cx + sx / 2, cz] : [cx, cz + sz / 2], y0, sy, al ? sz : sx, sy > .42 ? 1 : 2); };
D.quetiPair = (a, b, y, s, r) => { const l = hyp(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, y0 = yawX(a, b), k = Math.min(s, (l - 2 * r) * .62); D.queti(a[0] + ux * r, y, a[1] + uz * r, y0, k); D.queti(b[0] - ux * r, y, b[1] - uz * r, y0 + PI, k); };
D.ceiling = (p, y) => toFine(() => { style(W1, M.PAINT, 0, 12); K.ao(.62); const I = polyInfo(p), c = V(I.cx, y, I.cz, 0, -1, 0, I.cx / .62 + .5, I.cz / .62 + .5), b = K.nv; for (const q of p) V(q[0], y, q[1], 0, -1, 0, q[0] / .62 + .5, q[1] / .62 + .5); for (let k = 0; k < p.length; k++) K.TRI(c, b + k, b + (k + 1) % p.length); K.ao(1); });
// hall porch: tie beams from the outer to the inner columns, brackets under the lintel, coffered ceiling with ribs
D.porch = (xs, y, z1, z0, r) => {
  toFine(() => {
    for (const x of xs) { style(P.red, M.LACQ, 0, 0); bbox(x, y - .72, (z0 + z1) / 2, .20, .30, z1 - z0 - r * 1.6, { bev: .02, bot: 1, ao0: .85, ao1: .7 }); style(P.redDk, M.LACQ, 0, 0); bbox(x, y - .18, (z0 + z1) / 2, .16, .16, z1 - z0, { bev: .015, bot: 1, ao0: .7, ao1: .6 }); bbox(x, y - .42, (z0 + z1) / 2, .16, .24, .26, { bev: .02, ao0: .7, ao1: .6 }); }
    const x0 = xs[0], x1 = xs[xs.length - 1], nx = Math.round((x1 - x0) / .62), nz = Math.round((z1 - z0) / .62), yc = y + .06; K.ao(.6); style(W1, M.PAINT, 0, 12); face([x0, yc, z0], [x1, yc, z0], [x1, yc, z1], [x0, yc, z1], 0, 0, nx, nz); style(P.redDk, M.LACQ, 0, 0);
    for (let i = 1; i < nx; i++) bbox(lerp(x0, x1, i / nx), yc - .05, (z0 + z1) / 2, .055, .05, z1 - z0, { bev: .008, bot: 1, noTop: 1 }); for (let j = 0; j <= nz; j++) bbox((x0 + x1) / 2, yc - .055, lerp(z0, z1, j / nz), x1 - x0, .055, .055, { bev: .008, bot: 1, noTop: 1 }); K.ao(1);
  });
  for (let i = 0; i < xs.length - 1; i++) D.quetiPair([xs[i], z1], [xs[i + 1], z1], y - .55, 1.15, r * .92);
};
// timber gallery rail round a pagoda storey
D.rail = (p, y, h) => {
  const n = p.length; for (let k = 0; k < n; k++) { const a = p[k], b = p[(k + 1) % n]; D.frieze(a, b, y + .06, h - .12); toFine(() => { style(P.red, M.LACQ, 0, 0); bbox(a[0], y - .06, a[1], .09, h + .16, .09, { bev: .012 }); psweep([[a[0], y + h - .05, a[1]], [b[0], y + h - .05, b[1]]], rectProf(.075, .06, 0, .012)); psweep([[a[0], y - .02, a[1]], [b[0], y - .02, b[1]]], rectProf(.07, .07, 0, .01)); style(P.gold, M0.GOLD, 0, 0); turn(a[0], y + h + .10, a[1], [[.045, 0], [.055, .02], [.03, .05], [.045, .08], [0, .13]], 8); }); }
};
D.head = (x, y, z, yaw, s) => put('chi', x, y, z, yaw, s, P.white);
D.drum = (x, y, z, yaw, s) => { D.drumP(); put('drum', x, y, z, yaw, s, P.white); };
// one tread of a path stair between two cross-sections a → b (40-arch.js buildStairs): rounded nosing on every exposed edge, hollow in the middle
const hs = (x, s) => { const f = i => { const t = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return t - Math.floor(t); }, i = Math.floor(x), u = x - i, w = u * u * (3 - 2 * u); return f(i) + (f(i + 1) - f(i)) * w; };
D.tread = (a, b, hw, y, yp, yn, big) => toFine(() => {
  const nose = d => [[-.024, d - .02, -1, 0, .5], [-.024, -.052, -1, .1, .7], [-.010, -.040, -.55, -.8, .8], [.002, -.026, -1, .1, 1], [-.004, -.007, -.7, .7, 1], [.022, 0, -.05, 1, 1]], R = [];
  if (y - yp > .012) for (const q of nose(yp - y)) R.push([a, q[0], q[1], q[2], q[3], q[4]]); else R.push([a, 0, 0, 0, 1, yp - y > .012 ? .72 : .95]);
  if (y - yn > .012) for (const q of nose(yn - y).reverse()) R.push([b, -q[0], q[1], -q[2], q[3], q[4]]); else R.push([b, .012, 0, 0, 1, yn - y > .012 ? .72 : .95]);
  const w = hw * 2, m = Math.max(3, Math.round(w / (big ? .85 : .5))), base = K.nv, sd = a.x * 3.1 + a.z * 1.7; let v = 0; const vs = R.map((r, i) => { if (i) { const q = R[i - 1]; v += hyp((r[0].x - q[0].x) * a.tx + (r[0].z - q[0].z) * a.tz + r[1] - q[1], r[2] - q[2]); } return v; });
  style(D.tint(P.stone, .90 + D.rnd() * .14), M0.STONE, 0, 8); K.grain(1);
  for (let i = 0; i <= m; i++) { const t = i / m, o = lerp(-hw, hw, t), c = Math.exp(-Math.pow((t - .5) * 3, 2)) * .014 + .009 * hs(t * w * 1.3, sd); R.forEach((r, j) => { const q = r[0], k = r[2] < -.053 ? 0 : 1; V(q.x + q.nx * o + q.tx * r[1], y + r[2] - c * k, q.z + q.nz * o + q.tz * r[1], q.tx * r[3], r[4], q.tz * r[3], o + hw, vs[j], r[5]); }); }
  K.grain(0); const n = R.length; for (let i = 0; i < m; i++) for (let j = 0; j < n - 1; j++) { const c = base + i * n + j; Q(c, c + n, c + n + 1, c + 1); }
});

// ================================================================ guardian lion ===================================================================
const lionPr = () => {
  const L = [[.27, .28, -.38, .31, .58, -.24, .33, .30, .1], [0, .45, -.36, 0, 1.12, .16, .40, .42, .14], [0, 1.02, .28, 0, .74, .36, .39, .33, .12], [.23, .12, .56, .25, .92, .36, .115, .18, .07], [.24, .085, .66, .245, .07, .80, .125, .11, .04], [.38, .09, .10, .38, .08, .42, .13, .125, .06],
    [0, 1.62, .40, 0, 1.60, .56, .35, .36, .1], [0, 1.51, .80, 0, 1.50, .97, .21, .175, .07], [0, 1.36, .70, 0, 1.33, .90, .16, .12, .05], [0, 1.415, .78, 0, 1.405, 1.15, .035, .06, -.03], [.05, 1.60, 1.10, .06, 1.60, 1.09, .06, .055, .03], [.13, 1.76, .82, .21, 1.79, .70, .085, .075, .04], [.135, 1.665, .885, .135, 1.665, .89, .055, .055, .012],
    [.33, 1.80, .46, .43, 1.90, .33, .085, .035, .04], [.10, 1.42, 1.06, .20, 1.36, .92, .03, .04, .03], [0, .40, -.66, 0, 1.05, -.80, .09, .12, .05], [0, 1.05, -.80, 0, 1.38, -.62, .12, .05, .05], [.10, .80, -.80, .15, 1.05, -.78, .08, .06, .04], [0, 1.02, .73, 0, 1.0, .74, .085, .085, .02], [0, 1.12, .66, 0, 1.12, .66, .07, .07, .02]];
  for (const [r, n, y, z, h] of [[.36, 9, 1.60, .34, .11], [.40, 10, 1.52, .20, .12], [.36, 9, 1.38, .05, .12], [.30, 7, 1.18, -.08, .11]]) for (let i = 0; i < n; i++) { const a = -PI * .42 + i / (n - 1) * PI * .92 + PI / 2 - .02, x = Math.cos(a) * r, yy = y + Math.sin(a) * r * .95; if (x < -.01) continue; L.push([x, yy, z, x, yy, z, h, h, .025]); }
  for (let i = 0; i < 6; i++) { const a = .5 + i * .42; L.push([Math.sin(a) * .37, 1.10 - i * .02, .32 + Math.cos(a) * .36, Math.sin(a) * .37, 1.10, .32 + Math.cos(a) * .36, .045, .045, .02]); }
  return L;
};
// the face once more on a finer grid, a few millimetres outside the body: heavy brows, broad nose, folded lips round an open mouth, tongue, beard, side locks
const facePr = () => [[0, 1.62, .46, 0, 1.60, .56, .358, .366, .08], [.080, 1.545, .82, .092, 1.535, .99, .150, .118, .035], [0, 1.33, .70, 0, 1.275, .94, .125, .105, .04, [1.45, 1, 1]],
   [0, 1.68, .84, 0, 1.615, 1.03, .070, .088, .04], [0, 1.612, 1.090, 0, 1.612, 1.090, .066, .066, .016], [.092, 1.590, 1.078, .100, 1.600, 1.03, .050, .044, .010],
   [.045, 1.482, 1.105, .215, 1.455, .90, .046, .052, .016], [.215, 1.455, .90, .245, 1.52, .80, .052, .04, .02], [0, 1.298, 1.030, .20, 1.330, .86, .036, .040, .026], [.29, 1.54, .66, .27, 1.44, .62, .10, .09, .05],
   [0, 1.388, .72, 0, 1.392, 1.24, .066, .064, -.012, [2.75, 1, 1]], [.052, 1.556, 1.130, .086, 1.562, 1.112, .024, .020, -.006],
   [0, 1.525, .98, 0, 1.505, 1.03, .075, .062, .02], [.332, 1.60, .56, .345, 1.55, .50, .060, .070, .015], [.325, 1.46, .55, .330, 1.42, .50, .058, .070, .015], [.275, 1.335, .56, .290, 1.30, .50, .055, .065, .015],
   [.045, 1.790, .925, .160, 1.842, .895, .046, .060, .02], [.160, 1.842, .895, .305, 1.825, .725, .060, .040, .02], [.312, 1.850, .700, .326, 1.892, .680, .045, .038, .012],
   [0, 1.335, .80, 0, 1.352, 1.05, .062, .050, .010, [1.5, .62, 1]],
   [0, 1.175, .90, 0, 1.13, .92, .055, .030, .015], [.09, 1.185, .86, .11, 1.13, .87, .052, .030, .012], [.175, 1.215, .80, .20, 1.15, .80, .050, .030, .012],
   [0, 1.93, .70, 0, 1.90, .80, .072, .055, .015], [.12, 1.93, .64, .13, 1.90, .74, .070, .050, .015]];
// eyes (drilled pupil, rolled rim) and teeth: small turned pieces, sharper than the sculpt grid could be
const lionBits = () => {
  const eye = [[.090, -.015], [.094, .014], [.087, .030], [.073, .033], [.067, .026], [.064, .046], [.050, .065], [.030, .075], [.022, .076], [.018, .065], [0, .062]], tooth = (x, y, z, r, h, dn) => { for (const s of [1, -1]) sub(s * x, y, z, 0, () => turn(0, 0, 0, [[r, 0], [r * .85, h * .45], [r * .12, h]], 6), { tx: dn ? PI : .001 }); };
  for (const s of [1, -1]) sub(s * .158, 1.712, .885, s * .42, () => turn(0, 0, 0, eye, 16, { ao: j => j === 4 || j > 8 ? .45 : 1 }), { tx: PI / 2 + .10 });
  tooth(.138, 1.462, 1.035, .024, .092, 1); tooth(.128, 1.312, 1.030, .021, .080, 0);
  for (let i = 0; i < 3; i++) { tooth(.024 + i * .036, 1.452, 1.092 - i * .010, .019, .036, 1); tooth(.022 + i * .034, 1.322, 1.062 - i * .008, .017, .030, 0); if (i < 2) { tooth(.168 + i * .012, 1.452, .975 - i * .055, .020, .036, 1); tooth(.158 + i * .012, 1.326, .965 - i * .055, .018, .032, 0); } }
};
const mane = (x, y, z) => K.setP((y > 1.0 && z < .52 + (y - 1.6) * .3 && z > -.3 + (1.6 - y) * .1) || (y < .4 && x > .08 && z > .66 && hyp(x - .30, y - .17, z - .84) < .21) ? 7 : 0);      // carved curls
const lionP = () => part('lion', [() => { style(W1, M.STONE, 0, 0); const p = lionPr(); for (let i = 6; i < 9; i++) { p[i][6] -= .045; p[i][7] -= .045; } p[9] = [0, 1.388, .70, 0, 1.392, 1.24, .080, .078, -.02, [2.6, 1, 1]]; p.splice(10, 3);      /* the head under the face mesh stays well inside it */ p.push([.30, .17, .84, .30, .17, .84, .20, .20, .03]); p[p.length - 1].solo = 1; sculpt(p, .062, { mirror: 1, uv: (x, y, z) => [x + z, y], col: mane }); K.setP(0); sculpt(facePr(), .0315, { mirror: 1 }); lionBits(); }, () => { style(W1, M.STONE, 0, 0); sculpt(lionPr(), .10, { mirror: 1 }); }, () => { style(W1, M.STONE, 0, 0); sculpt(lionPr(), .20, { mirror: 1 }); }], [16, 45, 190], { r: 1.4, sh: 1 });
D.lion = mirror => {
  lionP(); toFine(() => { const p = rectPoly(0, 0, .72, 1.02); ringProf(p, [[.06, -.6], [.06, .10], [.03, .13], [.03, .22], [0, .25, 1], [-.06, .33, 1], [-.08, .36], [-.08, .66], [-.06, .69, 1], [0, .76, 1], [.03, .79], [.03, .90], [.06, .93], [.06, 1.06], [.04, 1.09]], i => style(P.stone, M.STONE, 0, i === 3 ? 1 : i === 6 ? 3 : i === 10 ? 1 : 0)); style(P.stone, M.STONE, 0, 0); fan(offsetPoly(p, .04), 1.09); style(P.white, M.STONE, 0, 0); bbox(0, 1.09, .02, 1.24, .12, 1.86, { bev: .03 }); });
  putM('lion', [mirror ? -1 : 1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 1.2, -.12], P.white);
};

// moulded stone step of a dais or plinth (y0 = how deep it goes down, y1 = its top): kerb stones round slabs; carve: scroll band in the waist
D.dais = (p, y0, y1, o) => toFine(() => {
  o = o || {}; const st = q => style(P.stone, M.STONE, 0, q || 0), b = o.base === undefined ? y1 - .32 : o.base, h = y1 - b, y = t => b + h * t;
  ringProf(p, o.carve ? [[.05, y0], [.05, y(.14)], [.03, y(.19)], [.02, y(.22), 1], [-.03, y(.32), 1], [-.045, y(.36)], [-.045, y(.66)], [-.03, y(.70), 1], [.01, y(.79), 1], [.025, y(.82)], [.025, y(.95)], [.005, y1]]
    : [[.035, y0], [.035, y(.42)], [.012, y(.50)], [.012, y(.62)], [.03, y(.68), 1], [.045, y(.76)], [.045, y(.93)], [.022, y1]], i => o.carve ? st(i === 5 ? 3 : i === 3 || i === 4 ? 2 : i === 7 || i === 8 ? 5 : 0) : i ? st(0) : style(P.stone, M0.STONE, 0, 1));
  const a = offsetPoly(p, o.carve ? .005 : .022), c = offsetPoly(p, -(o.kerb || .40)), I = polyInfo(a), n = p.length; style(P.stone, M0.STONE, 0, 7);
  for (let k = 0; k < n; k++) { const k1 = (k + 1) % n, q = K.nv, L = I.len[k]; K.grain(1); V(a[k][0], y1, a[k][1], 0, 1, 0, 0, 0); V(a[k1][0], y1, a[k1][1], 0, 1, 0, L, 0); V(c[k1][0], y1, c[k1][1], 0, 1, 0, L - .12, .42); V(c[k][0], y1, c[k][1], 0, 1, 0, .12, .42); Q(q, q + 1, q + 2, q + 3); K.grain(0); }
  style(o.top || P.stone, M0.STONE, 0, 3); fan(c, y1);
});

// ================================================================ bronze burner ===================================================================
D.ding = () => toFine(() => {
  const bz = [.40, .315, .19], B = p => style(bz, M0.GOLD, 0, p || 1);
  for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + .5, x = Math.sin(a) * .74, z = Math.cos(a) * .74; B(); turn(x, .64, z, [[.0, 0], [.17, .0], [.20, .035], [.195, .08], [.13, .14], [.11, .24], [.13, .42], [.19, .60], [.24, .74], [.20, .90]], 18); sub(x + Math.sin(a) * .13, 1.24, z + Math.cos(a) * .13, a, () => { B(); sculpt(D.headPr, .022, { mirror: 1 }); }, { scale: 1.25, tx: .25 }); }
  B(); turn(0, 1.22, 0, [[0, 0], [.30, .0], [.62, .06], [.86, .20], [.98, .36], [1.04, .46]], 48); B(3); turn(0, 1.68, 0, [[1.04, 0], [1.075, .16], [1.06, .36]], 48); B(); turn(0, 2.03, 0, [[1.06, 0], [1.10, .015], [1.10, .045], [1.05, .06], [.95, .13], [.90, .22], [.90, .26]], 48); B(2); turn(0, 2.29, 0, [[.90, 0], [.905, .2]], 48); B(); turn(0, 2.49, 0, [[.905, 0], [.98, .04], [1.03, .08], [1.05, .13], [1.03, .17], [.96, .18], [.84, .17], [.82, .05], [.82, -.05]], 48);
  style([.36, .345, .32], M0.PLAIN); turn(0, 2.40, 0, [[.82, 0], [.5, .05], [0, .08]], 20);
  for (const s of [-1, 1]) { B(); const pt = []; for (let i = 0; i <= 14; i++) { const t = i / 14, a = PI * t; pt.push([s * (1.0 + .16 * Math.sin(a)), 2.30 + .70 * Math.min(1, Math.sin(a) * 1.7), -.27 + .54 * t]); } psweep(pt, prof([[-.05, -.045], [.05, -.045], [.05, .045], [-.05, .045]], .014)); }
  style([.30, .12, .07], M0.PLAIN); for (const [x, z, h] of [[.10, .16, .62], [-.14, .04, .55], [.03, -.17, .58]]) { turn(x, 2.45, z, [[.012, 0], [.010, h]], 6); style([1, .45, .16], M0.GLOW, 0, 255); K.emis(1); turn(x, 2.45 + h, z, [[.013, 0], [.013, .02], [0, .03]], 6); K.emis(0); style([.30, .12, .07], M0.PLAIN); }
  style([1, .42, .13], M0.GLOW, 0, 200); K.emis(.7); turn(0, 2.47, 0, [[.34, 0], [.2, .035], [0, .05]], 12); K.emis(0);
  // two-tier canopy on four posts
  for (const q of rectPoly(0, 0, .60, .60)) { B(); turn(q[0], 2.62, q[1], [[.09, 0], [.09, .04], [.055, .07], [.05, .62], [.075, .66], [.075, .70]], 12); }
  B(2); ringProf(rectPoly(0, 0, .66, .66), [[0, 3.22], [0, 3.40]]); B(); ringProf(rectPoly(0, 0, .66, .66), [[-.1, 3.20], [.02, 3.20], [.03, 3.22], [0, 3.225]]);
  const roof = (R, r, y0, y1, up) => { for (let k = 0; k < 4; k++) sub(0, 0, 0, k * PI / 2, () => {
    const f = (u, v) => { const w = lerp(r, R, v), c = Math.abs(u * 2 - 1), d = 1 - v; return [(u * 2 - 1) * w, lerp(y0, y1, d * (.4 + .6 * d)) + up * c * c * c * v * v, w]; }; B(); surf(10, 8, f, { uv: (u, v) => [u * R * 2, v * R] }); surf(10, 2, (u, v) => { const p = f(u, 1); return [p[0] * (1 - v * .06), p[1] - v * .07, p[2] * (1 - v * .06)]; });
    for (let i = -4; i <= 4; i++) { const x = i * R / 4.6, pt = []; for (let j = 0; j <= 7; j++) { const v0 = Math.max(0, (Math.abs(x) - r) / (R - r)), v = lerp(v0, 1, j / 7), w = lerp(r, R, v), p = f(x / w * .5 + .5, v); pt.push([p[0], p[1] - .004, p[2]]); } psweep(pt, prof([[-.028, 0], [.028, 0], [.02, .024, 1], [0, .034, 1], [-.02, .024, 1]], 0), { vert: 1 }); }
    const hp = []; for (let j = 0; j <= 9; j++) { const p = f(1, j / 9); hp.push([p[0], p[1] - .01, p[2]]); } const e = hp[9], g = hp[8]; hp.push([e[0] + (e[0] - g[0]) * .8, e[1] + .09, e[2] + (e[2] - g[2]) * .8]); psweep(hp, prof([[-.035, 0], [.035, 0], [.03, .06, 1], [0, .08, 1], [-.03, .06, 1]], 0), { vert: 1 }); turn(e[0] * .97, e[1] - .22, e[2] * .97, [[.052, 0], [.046, .02], [.038, .08], [.02, .105], [.006, .12], [.006, .17]], 10); }); };
  roof(1.05, .42, 3.40, 3.72, .16); B(2); ringProf(rectPoly(0, 0, .40, .40), [[0, 3.66], [0, 3.84]]); roof(.72, .05, 3.84, 4.16, .14); style(P.gold, M0.GOLD); turn(0, 4.12, 0, [[.10, 0], [.12, .03], [.06, .07], [.10, .13], [.115, .19], [.07, .26], [.03, .31], [.045, .35], [0, .46]], 16);
});

// ================================================================ bridge, screen walls, stone swords ===============================================
D.bridgeTrim = (hw, hd, dy, iy, span, th) => toFine(() => {
  const len = hd * 2, N = 40, cor = [[-.10, -.34], [.02, -.34], [.05, -.29], [.05, -.21], [.075, -.17, 1], [.125, -.12, 1], [.145, -.06], [.145, -.005], [.12, .02], [-.10, .02]], a = .5 - span / 2 + .003;
  for (const s of [1, -1]) {
    const pt = []; for (let i = 0; i <= N; i++) { const q = s > 0 ? i / N : 1 - i / N; pt.push([s * hw, dy(q), -hd + len * q]); } style(P.white, M.STONE, 0, 0); psweep(pt, prof(cor, .006), { vert: 1 });
    const ar = []; for (let i = 0; i <= 44; i++) { const t = -Math.cos(i / 44 * PI) * .5 + .5, q = lerp(a, 1 - a, t); ar.push([s * hw, iy(q), -hd + len * q]); } if (s < 0) ar.reverse();                      // voussoirs, then the thin outer ring (伏券)
    const r = (x, y0, y1) => prof(s > 0 ? [[-.05, y0], [x, y0], [x, y1], [-.05, y1]] : [[-.05, y0], [x, y0], [x, y1], [-.05, y1]], .014); style(P.white, M0.STONE, 0, 4); psweep(ar, r(.10, 0, .52), { noCap: 1 }); style(P.stone, M0.STONE, 0, 4); psweep(ar, r(.15, .52, .66), { noCap: 1 });
  }
});
D.screenWall = l => toFine(() => {
  style([.50, .19, .145], 14, 0, 0); const p = rectPoly(0, 0, .45, l / 2); ringProf(p, [[0, 1.42, 0, .85], [0, 4.6, 0, .6]]); style([.40, .405, .395], M0.STONE, 0, 6); ringProf(p, [[.05, 1], [.05, 1.30], [.03, 1.33], [.03, 1.40], [0, 1.42]]); style(P.stone, M.STONE, 0, 0); ringProf(p, [[.09, 1.0], [.09, 1.07], [.05, 1.10]]);
  for (const s of [1, -1]) sub(s * .45, 2.68, 0, s * PI / 2, () => { const w = l - 1.4, h = 1.9, q = K.nv; style(P.white, M.STONE, 0, 4); V(-w / 2, -h / 2, .025, 0, 0, 1, 0, 0); V(w / 2, -h / 2, .025, 0, 0, 1, 1, 0); V(w / 2, h / 2, .025, 0, 0, 1, 1, 1); V(-w / 2, h / 2, .025, 0, 0, 1, 0, 1); Q(q, q + 1, q + 2, q + 3); style(P.ridge, M.TILE, 0, 6); const f = prof([[-.06, -.02], [.06, -.02], [.06, .05], [.03, .08, 1], [-.03, .08, 1], [-.06, .05]], .006), c = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
    for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4], e = (b[0] - a[0]) || (b[1] - a[1]), hz = k % 2 === 0; sub((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, .02, 0, () => { const L = Math.abs(e) + .12; if (hz) bbox(0, -.055, .03, L, .11, .09, { bev: .02, bot: 1 }); else bbox(0, -L / 2, .03, .11, L, .09, { bev: .02 }); }); } });
});
// old stone blade: fullered section, chipped edges, jagged break
D.blade = (y0, y1, w0, w1, bt, cut) => toFine(() => {
  const S = prof([[-1, 0], [-.86, -.42], [-.30, -.95], [-.17, -.78], [.17, -.78], [.30, -.95], [.86, -.42], [1, 0], [.86, .42], [.30, .95], [.17, .78], [-.17, .78], [-.30, .95], [-.86, .42]], .02), m = S.length, n = Math.ceil((y1 - y0) / .28), b = K.nv, sd = D.rnd() * 99; style([.46, .465, .44], M.STONE, 0, 0);
  for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) { const q = S[j], t = i / n, w = lerp(w0, w1, t), e = Math.max(0, Math.abs(q[0]) - .5) * 2, y = lerp(y0, y1, t) + (cut ? t * t * (cut * (1 + q[0]) + (hs(q[0] * 3 + 9, sd) - .5) * cut * 1.6) : 0), chip = 1 - e * (.05 * hs(y * 3.1 + (q[0] > 0 ? 40 : 0), sd) + .13 * Math.max(0, hs(y * 1.1 + (q[0] > 0 ? 70 : 0), sd + 2) - .72) * 3.5), k = 1 + .06 * (hs(y * 2.3 + j, sd + 5) - .5), l = hyp(q[2] / w, q[3] / bt) || 1; V(q[0] * w * chip, y, q[1] * bt * k, q[2] / w / l, 0, q[3] / bt / l, q[4], y, .8 + .2 * t); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const j1 = (j + 1) % m, a = b + i * m; Q(a + j, a + j1, a + m + j1, a + m + j); }
  const c = V(0, y1 + cut * .6, 0, 0, 1, 0, 0, 0), e = b + n * m; for (let j = 0; j < m; j++) K.TRI(c, e + j, e + (j + 1) % m);
});
