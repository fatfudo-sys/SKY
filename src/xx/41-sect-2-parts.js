// 41-sect-2-parts.js — detail layer of the sect architecture, part 2: roof tiles, eaves, ridges, bracket sets, beams, columns, doors, carved stone,
// lanterns. Every D.* function here is called by the function of the same job in 40-arch.js, in the same local frame. docs/modules/arch.md "Detail layer".
const XX = window.XX, A = XX && XX.arch, D = A && A.sect; if (!D) return;
const K = A.kit, C = K.C, M0 = K.M, M = D.M, { sub, V, Q, face, style, toFine, ngon, rectPoly, polyInfo, offsetPoly } = K, { bbox, prof, psweep, rectProf, ringProf, turn, surf, extr, sculpt, part, put, putM } = D;
const PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, r2 = v => Math.round(v * 100) / 100;
const W1 = [1, 1, 1], NOTINT = 255;
const P = {   // aged pigments and materials
  tile: [.235, .31, .315], ridge: [.18, .245, .255], red: [.325, .136, .110], redDk: [.245, .102, .084], timber: [.31, .195, .13], green: [.195, .315, .27], blue: [.15, .21, .30], line: [.52, .50, .41],
  stone: [.60, .59, .555], white: [.585, .575, .535], gold: [.80, .60, .25], nail: [.46, .43, .35], cream: [.72, .66, .52], ochre: [.50, .29, .17]
};
D.P = P;
const tint = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
// the live tile colours of 40-arch.js are the look of the far roofs; near tiles use the aged version of the same hue
const tileCol = t => (!t || t === C.tile ? P.tile : t), ridgeCol = t => (!t || t === C.ridge ? P.ridge : t);

// ================================================================ roof tiles =================================================================
// tile frame: x across in rows (±.5 = half a pitch), y up in pitches, z 0 (lower lip) … 1 (upper end)
function capRings(rings, seg) {                        // 筒瓦
  const b = K.nv; for (const [z, k] of rings) for (let i = 0; i <= seg; i++) { const a = PI * (i / seg * 1.12 - .06), c = Math.cos(a), s = Math.sin(a); V(c * .27 * k, .07 + s * .27 * k, z, c, s, 0, .5 + c * .27, z, .62 + .38 * Math.max(s, 0)); }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < seg; i++) { const a = b + j * (seg + 1) + i; Q(a, a + 1, a + seg + 2, a + seg + 1); }
}
function pan(xs, lip) {                                // 板瓦: half pans on both sides of the cap, each tile lifted over the next one below
  for (const s of [-1, 1]) { const b = K.nv, m = xs.length; for (let i = 0; i < m; i++) { const [x, y, nx, a] = xs[i], ny = Math.sqrt(1 - nx * nx); for (const z of [0, 1]) V(s * x, y + .075 * (1 - z), z, s * nx, ny, -.06, .5 + s * x, z, a); if (lip) { V(s * x, y + .075, 0, 0, .2, -.98, .5 + s * x, 0, a); V(s * x, y - .03, 0, 0, .2, -.98, .5 + s * x, 0, a * .4); } }
    const w = lip ? 4 : 2; for (let i = 0; i < m - 1; i++) { const a = b + i * w; Q(a, a + w, a + w + 1, a + 1); if (lip) Q(a + 2, a + w + 2, a + w + 3, a + 3); } }
}
const TILE_D = [13, 38, 150];
const tileP = () => part('tile', [
  () => { style(W1, M.TILE, 0, 0); capRings([[0, .90], [.05, 1.0], [1, .985]], 6); style(W1, M.TILE, 0, 1); pan([[.23, .11, -.75, .5], [.36, .035, -.4, .6], [.5, .0, 0, .68]], 1); },
  () => { style(W1, M.TILE, 0, 0); capRings([[0, 1], [1, .985]], 4); style(W1, M.TILE, 0, 1); pan([[.23, .1, -.7, .5], [.5, 0, 0, .68]], 0); },
  () => { style(W1, M.TILE, 0, 0); capRings([[0, 1], [1, 1]], 2); style(W1, M.TILE, 0, 1); const b = V(-.5, .02, 0, 0, 1, 0, 0, 0, .62); V(.5, .02, 0, 0, 1, 0, 1, 0, .62); V(.5, .02, 1, 0, 1, 0, 1, 1, .62); V(-.5, .02, 1, 0, 1, 0, 0, 1, .62); Q(b, b + 1, b + 2, b + 3); }
], TILE_D, { r: .5 });
// eave end of a row: 瓦當 disc with relief, 滴水 drip tile, 釘帽 nail cap; same frame, z = 0 at the edge
function disc(n, rings, ny0, p1) { const b = K.nv; for (const [r, z, nz] of rings) for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a), q = Math.sqrt(1 - nz * nz); V(c * r, ny0 + s * r, z, c * q, s * q, -nz, .5 + c * r / .6, .5 + s * r / .6, 1); } for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = b + j * (n + 1) + i; Q(a, a + 1, a + n + 2, a + n + 1); } }
const dripF = (u, v) => { const w = .27 * (1 - Math.pow(v, 2.6) * .82) * (1 + .12 * Math.sin(v * PI)), x = (u - .5) * 2; return [.5 + x * w, .075 + .05 * x * x * (1 - v) - v * .46 * (1 - .10 * x * x), -.03 - .06 * v * (1 - x * x * .4) + .03 * x * x]; };
const eaveP = () => part('eave', [
  () => { style(W1, M.TILE, 0, 2); disc(14, [[.29, .06, 0], [.29, -.045, 0], [.285, -.055, .7], [.245, -.055, 1], [.235, -.03, .8], [.0, -.03, 1]], .07); style(W1, M.TILE, 0, 3); surf(6, 5, dripF, { uv: (u, v) => [u, 1 - v], ao: () => .95 }); style(P.nail, M.PAINT, 0, 0, NOTINT); turn(0, .325, .42, [[.10, 0], [.095, .05], [.05, .095], [0, .105]], 7); },
  () => { style(W1, M.TILE, 0, 2); disc(9, [[.29, .06, 0], [.29, -.05, .3], [0, -.05, 1]], .07); style(W1, M.TILE, 0, 3); surf(3, 2, dripF, { uv: (u, v) => [u, 1 - v] }); },
  () => { style(W1, M.TILE, 0, 2); disc(5, [[.30, -.05, 1], [0, -.05, 1]], .07); style(W1, M.TILE, 0, 3); surf(1, 1, dripF, { uv: (u, v) => [u, 1 - v] }); }
], [11, 32, 150], { r: .5, sh: 1 });

const a3 = [0, 0, 0], b3 = [0, 0, 0], c3 = [0, 0, 0], d3 = [0, 0, 0];
// rows and courses over one roof face. pos(s, v, out): s along the eave (0..sl), v 0 top … 1 eave; ab(v) = [s0, s1] limits of the face
function tileFace(pos, ab, sl, col, o) {
  tileP(); eaveP(); const n = Math.max(2, Math.round(sl / o.pitch)), p = sl / n, N = 28, arc = [0], L = o.course || p * 1.18, rnd = D.rnd;
  for (let i = 1; i <= N; i++) { pos(sl / 2, 1 - (i - 1) / N, a3); pos(sl / 2, 1 - i / N, b3); arc.push(arc[i - 1] + hyp(a3[0] - b3[0], a3[1] - b3[1], a3[2] - b3[2])); }
  const vAt = l => { if (l >= arc[N]) return 0; let i = 0; while (arc[i + 1] < l) i++; return 1 - (i + (l - arc[i]) / (arc[i + 1] - arc[i] || 1)) / N; }, nc = Math.ceil(arc[N] / L - .15), vs = []; for (let j = 0; j <= nc; j++) vs.push(j === nc ? 0 : vAt(j * L));
  for (let i = 0; i < n; i++) {
    const s = (i + .5) * p; let vm = 0; for (let q = 0; q <= 24; q++) { const v = 1 - q / 24, l = ab(v); if (s < l[0] + p * .15 || s > l[1] - p * .15) { vm = v; break; } }
    const rc = .94 + rnd() * .12;
    for (let j = 0; j < nc; j++) {
      const v1 = vs[j]; let v0 = Math.max(vs[j + 1], vm); if (v1 <= vm + .004) break; if (v1 - v0 < .012 && j) break;
      pos(s, v1, a3); pos(s, v0, b3); const e = p * .5; pos(s - e, v1, c3); pos(s + e, v1, d3);
      const X = [d3[0] - c3[0], d3[1] - c3[1], d3[2] - c3[2]], Z = [b3[0] - a3[0], b3[1] - a3[1], b3[2] - a3[2]]; let ux = Z[1] * X[2] - Z[2] * X[1], uy = Z[2] * X[0] - Z[0] * X[2], uz = Z[0] * X[1] - Z[1] * X[0]; const l = hyp(ux, uy, uz) || 1, k = (uy < 0 ? -p : p) / l;
      const Y = [ux * k, uy * k, uz * k], t = rnd(), c = tint(col, rc * (.84 + t * .30) * (t > .965 ? 1.22 : t < .03 ? .72 : 1)); if (t > .90) { c[0] *= 1.10; c[2] *= .90; }
      putM('tile', X, Y, Z, [a3[0], a3[1] + .012, a3[2]], c);
      if (!j && o.ends !== false) { const zl = hyp(Z[0], Z[1], Z[2]) || 1, zk = p / zl; putM('eave', X, Y, [Z[0] * zk, Z[1] * zk, Z[2] * zk], [a3[0], a3[1] + .012, a3[2]], tint(col, .92 * rc)); }
    }
  }
}

// ================================================================ ridges =====================================================================
const hipShape = b => prof([[-.13, -.06], [.13, -.06], [.13, .045], [.10, .07], [.10, .155], [.125, .17], [.125, .20], [.085, .215, 1], [.07, .265, 1], [.0, .30, 1], [-.07, .265, 1], [-.085, .215, 1], [-.125, .20], [-.125, .17], [-.10, .155], [-.10, .07], [-.13, .045]], b);
const hipP = () => part('hipT', [
  () => { style(W1, M.TILE, 0, 4); psweep([[0, 0, 0], [0, 0, .955]], hipShape(.007), { vert: 1 }); K.root(() => { style(W1, M.TILE, 0, 4); psweep([[0, 0, .95], [0, 0, 1.01]], prof([[-.115, -.06], [.115, -.06], [.115, .19], [.075, .21, 1], [0, .285, 1], [-.075, .21, 1], [-.115, .19]], 0), { vert: 1, noCap: 1 }); }); },
  () => { style(W1, M.TILE, 0, 4); psweep([[0, 0, 0], [0, 0, 1]], prof([[-.13, -.06], [.13, -.06], [.11, .19], [.07, .265, 1], [-.07, .265, 1], [-.11, .19]], 0), { vert: 1, noCap: 1 }); }
], [19, 150], { r: .6 });
const ridgeP = () => part('ridgeT', [
  () => { style(W1, M.TILE, 0, 4); const S = b => prof([[-.18, -.05], [.18, -.05], [.18, .03], [.15, .05, 1], [.125, .085, 1], [.12, .10], [.12, .34], [.125, .355, 1], [.155, .385, 1], [.165, .41], [.165, .44], [.10, .455], [.085, .51, 1], [.0, .55, 1], [-.085, .51, 1], [-.10, .455], [-.165, .44], [-.165, .41], [-.155, .385, 1], [-.125, .355, 1], [-.12, .34], [-.12, .10], [-.125, .085, 1], [-.15, .05, 1], [-.18, .03]], b); psweep([[0, 0, .006], [0, 0, .985]], S(.006), { vert: 1 });
    style(W1, M.TILE, 0, 5); for (const s of [-1, 1]) { const b = K.nv; V(s * .124, .105, .04, s, 0, 0, 0, 0, .9); V(s * .124, .105, .96, s, 0, 0, 1, 0, .9); V(s * .124, .335, .96, s, 0, 0, 1, 1, .9); V(s * .124, .335, .04, s, 0, 0, 0, 1, .9); Q(b, b + 1, b + 2, b + 3); } },
  () => { style(W1, M.TILE, 0, 4); psweep([[0, 0, 0], [0, 0, 1]], prof([[-.18, -.05], [.18, -.05], [.125, .08], [.125, .35], [.165, .42], [.07, .52, 1], [-.07, .52, 1], [-.165, .42], [-.125, .35], [-.125, .08]], 0), { vert: 1, noCap: 1 }); }
], [30, 170], { r: .7, sh: 1 });
// pieces of a part along a 3D polyline; scale sx, sy; returns the resampled points
function along(name, pts, len, sx, sy, col, o) {
  o = o || {}; const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const L = cum[cum.length - 1], n = Math.max(1, Math.round(L / len)), at = l => { let i = 0; while (i < cum.length - 2 && cum[i + 1] < l) i++; const t = (l - cum[i]) / (cum[i + 1] - cum[i] || 1); return [lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t), lerp(pts[i][2], pts[i + 1][2], t)]; };
  let a = at(0); for (let i = 0; i < n; i++) {
    const b = at(L * (i + 1) / n), Z = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], h = hyp(Z[0], Z[2]) || 1e-6, k = o.taper ? o.taper((i + .5) / n) : 1, X = [Z[2] / h * sx * k, 0, -Z[0] / h * sx * k], l = hyp(Z[0], Z[1], Z[2]) || 1; let uy = h / l, uh = -Z[1] / l;
    putM(name, X, [Z[0] / h * uh * sy * k, uy * sy * k, Z[2] / h * uh * sy * k], Z, a, tint(col, .9 + D.rnd() * .2)); a = b;
  } return { at, L };
}
D.ridge = (pts, w, h, o) => { ridgeP(); const p = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 4; k++) p.push([lerp(pts[i][0], pts[i + 1][0], k / 4), lerp(pts[i][1], pts[i + 1][1], k / 4), lerp(pts[i][2], pts[i + 1][2], k / 4)]); p.push(pts[pts.length - 1]); along('ridgeT', p, .46, w / .34, h / .52, ridgeCol(o && o.ridge)); };

// sculpted ridge ornaments, glazed
const F2 = [.62, 1, 1];
const chiwenPr = [   // +Z = outward end of the ridge; the mouth bites the ridge
  [0, .16, .12, 0, .55, .30, .36, .34, .10, F2], [0, .55, .30, 0, 1.0, .26, .34, .25, .12, F2], [0, 1.0, .26, 0, 1.30, .02, .25, .17, .12, F2], [0, 1.30, .02, 0, 1.36, -.24, .17, .11, .1, F2], [0, 1.36, -.24, 0, 1.20, -.36, .11, .07, .08, F2], [0, 1.2, -.36, 0, 1.12, -.26, .07, .05, .05, F2],
  [0, .42, -.10, 0, .46, -.46, .27, .17, .10, F2], [0, .47, -.46, 0, .60, -.66, .14, .09, .08], [0, .12, -.05, 0, .06, -.52, .20, .10, .08, F2], [0, .06, -.52, 0, .12, -.62, .09, .05, .05], [0, .28, -.40, 0, .28, -.80, .12, .15, -.05],
  [.13, .62, -.26, .15, .64, -.30, .085, .07, .04], [.16, .74, -.12, .20, .92, .10, .06, .02, .04], [.17, .34, .02, .24, .40, .20, .09, .03, .05], [.19, .56, .10, .26, .74, .30, .07, .02, .05], [.15, .86, .30, .20, 1.02, .46, .06, .02, .05],
  [0, .22, .44, 0, .34, .60, .08, .03, .06, F2], [0, .50, .60, 0, .66, .74, .08, .03, .06, F2], [0, .82, .55, 0, 1.0, .68, .07, .03, .06, F2], [0, 1.12, .40, 0, 1.30, .46, .06, .02, .06, F2], [0, 1.38, .06, 0, 1.56, .08, .05, .02, .05, F2],
  [0, 1.18, .14, 0, 1.52, .20, .05, .045, .03], [0, 1.50, .20, 0, 1.60, .22, .09, .05, .03]
];
const glaze = () => style(W1, M.TILE, 0, 6);
const chiwenP = () => part('chiwen', [() => { glaze(); sculpt(chiwenPr, .045, { mirror: 1 }); }, () => { glaze(); sculpt(chiwenPr, .085, { mirror: 1 }); }, () => { glaze(); sculpt(chiwenPr, .17, { mirror: 1 }); }], [24, 60, 220], { r: 1.7, sh: 1 });
D.chiwen = (x, y, z, yaw, s) => { chiwenP(); put('chiwen', x, y - .12, z, yaw, (s || 1) * .95, P.ridge); };
const beastPr = [[0, .05, .0, 0, .13, -.06, .075, .085, .04], [0, .15, -.03, 0, .25, .05, .07, .055, .04], [.045, .02, .09, .04, .16, .06, .022, .025, .03], [0, .29, .08, 0, .29, .11, .065, .05, .04], [0, .27, .13, 0, .265, .17, .035, .028, .03], [.045, .35, .05, .055, .39, .03, .02, .008, .02], [.05, .28, .02, .055, .21, -.02, .035, .03, .03], [.06, .04, -.03, .07, .03, .04, .04, .03, .03], [0, .14, -.13, 0, .30, -.15, .03, .018, .03], [0, .33, -.13, 0, .35, -.08, .03, .012, .02]];
const immortalPr = [[0, .04, -.10, 0, .12, .12, .06, .05, .05], [0, .13, .12, 0, .24, .17, .035, .03, .04], [0, .25, .17, 0, .25, .23, .035, .012, .02], [0, .10, -.12, 0, .22, -.24, .05, .012, .04], [0, .14, -.02, 0, .27, -.01, .055, .04, .03], [0, .33, 0, 0, .35, 0, .042, .038, .02], [0, .39, 0, 0, .41, -.01, .02, .015, .02], [.05, .22, .02, .05, .17, .08, .02, .016, .02]];
const beastP = () => { part('beast', [() => { glaze(); sculpt(beastPr, .018, { mirror: 1 }); }, () => { glaze(); sculpt(beastPr, .032, { mirror: 1 }); }, () => { glaze(); sculpt(beastPr, .055, { mirror: 1 }); }, () => { glaze(); sculpt(beastPr, .10, { mirror: 1 }); }], [5, 14, 42, 75], { r: .4 }); part('immortal', [() => { glaze(); sculpt(immortalPr, .018, { mirror: 1 }); }, () => { glaze(); sculpt(immortalPr, .032, { mirror: 1 }); }, () => { glaze(); sculpt(immortalPr, .055, { mirror: 1 }); }, () => { glaze(); sculpt(immortalPr, .10, { mirror: 1 }); }], [5, 14, 42, 75], { r: .4 }); };
// dragon head on a neck, facing +Z: 螭首 under the balustrades (stone), 套獸 on the corner beams and 垂獸 on the hips (glaze)
const headPr = [[0, 0, -.12, 0, .02, .10, .115, .115, .04], [0, .03, .14, 0, .05, .22, .125, .10, .05], [0, .055, .24, 0, .075, .37, .075, .055, .04], [0, .10, .37, 0, .125, .40, .035, .02, .02], [0, -.055, .16, 0, -.06, .33, .07, .035, .03], [0, .0, .27, 0, .0, .46, .018, .04, -.02], [.065, .115, .18, .072, .118, .20, .038, .03, .02], [.06, .15, .10, .10, .21, -.06, .03, .012, .03], [.10, .03, .06, .15, .07, -.06, .045, .015, .03], [.10, -.05, .04, .14, -.06, -.08, .045, .015, .03], [.045, .10, .36, .055, .12, .35, .02, .015, .02]];
const headP = () => { part('chi', [() => { style(W1, M.STONE, 0, 0); sculpt(headPr, .020, { mirror: 1 }); }, () => { style(W1, M.STONE, 0, 0); sculpt(headPr, .04, { mirror: 1 }); }, () => { style(W1, M.STONE, 0, 0); sculpt(headPr, .085, { mirror: 1 }); }], [6, 18, 70], { r: .5, sh: 1 }); part('glzHead', [() => { glaze(); sculpt(headPr, .022, { mirror: 1 }); }, () => { glaze(); sculpt(headPr, .04, { mirror: 1 }); }, () => { glaze(); sculpt(headPr, .085, { mirror: 1 }); }], [6, 18, 80], { r: .5 }); };
const orbP = () => part('orb', [() => { style(P.ridge, M.TILE, 0, 6, NOTINT); turn(0, -.15, 0, [[.52, 0], [.5, .12], [.36, .2], [.30, .32], [.34, .38], [.30, .44], [.18, .52], [.16, .6]], 20); style(P.gold, M0.GOLD, 0, 0, NOTINT); turn(0, .42, 0, [[.17, 0], [.30, .08], [.36, .2], [.33, .34], [.2, .46], [.10, .54], [.085, .70], [.15, .78], [.17, .86], [.13, .95], [.07, 1.02], [.05, 1.16], [.075, 1.22], [.05, 1.30], [0, 1.52]], 20); }, () => { style(P.ridge, M.TILE, 0, 6, NOTINT); turn(0, -.15, 0, [[.52, 0], [.3, .3], [.16, .6]], 9); style(P.gold, M0.GOLD, 0, 0, NOTINT); turn(0, .42, 0, [[.17, 0], [.36, .2], [.1, .54], [.17, .86], [.05, 1.16], [0, 1.52]], 9); }], [22, 300], { r: 1.7, sh: 1 });
D.finial = (x, y, z, s) => { orbP(); put('orb', x, y, z, 0, s || 1); };

// ================================================================ eaves ======================================================================
const rafP = () => {
  const cyl = (n, cap) => { const b = K.nv; for (const z of [0, 1]) for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); V(c * .055, s * .055, z, c, s, 0, i / n * .345, z, z ? 1 : .55); } for (let i = 0; i < n; i++) Q(b + i, b + i + 1, b + n + 2 + i, b + n + 1 + i); if (cap) { style(P.green, M.PAINT, 0, 3); const c0 = V(0, 0, 1, 0, 0, 1, .5, .5), b1 = K.nv; for (let i = 0; i <= n; i++) { const a = i / n * TAU; V(Math.cos(a) * .055, Math.sin(a) * .055, 1, 0, 0, 1, .5 + Math.cos(a) * .5, .5 + Math.sin(a) * .5); } for (let i = 0; i < n; i++) K.TRI(c0, b1 + i, b1 + i + 1); } };
  part('rafR', [() => { style(P.redDk, M.LACQ, 0, 1); cyl(8, 1); }, () => { style(P.redDk, M.LACQ, 0, 1); cyl(4, 1); }], [12, 60], { r: 1.4 });
  const sq = b => { const w = .05, w2 = .042; style(P.green, M.LACQ, 0, 1); for (const [x, y] of [[1, 0], [-1, 0], [0, -1]]) { const q = K.nv, t = [y, -x]; for (const [z, h] of [[0, w], [1, w2]]) for (const s of [-1, 1]) V((x + t[0] * s) * h, (y + t[1] * s) * h, z, x, y, 0, s * h, z, z ? 1 : .6); Q(q, q + 1, q + 3, q + 2); } style(P.green, M.PAINT, 0, 4); const c = K.nv; V(-w2, -w2, 1, 0, 0, 1, 0, 0); V(w2, -w2, 1, 0, 0, 1, 1, 0); V(w2, w2, 1, 0, 0, 1, 1, 1); V(-w2, w2, 1, 0, 0, 1, 0, 1); Q(c, c + 1, c + 2, c + 3); };
  part('rafF', [sq], [70], { r: 1 });
};
const boardProf = (w, h, y) => prof([[-w / 2, y + h], [-w / 2, y], [w / 2, y], [w / 2, y + h]], 0, 1);          // boards under the tiles: front, underside, back
// everything a hip roof needs near the camera. R = { n, out, inn, I, S, yE, yT } from roofSkirt(); o.eIn = depth of the open eave (m)
D.skirt = (R, o) => {
  const { n, out, inn, I, S } = R, tc = tileCol(o.tile), rc = ridgeCol(o.ridge), big = Math.max(...I.len) > 5.5, pitch = o.pitch || (big ? .29 : .235); rafP(); hipP(); beastP(); headP();
  for (let k = 0; k < n; k++) {
    const k1 = (k + 1) % n, q = I.nrm[k], ex = q[2], ez = q[3], sl = I.len[k], ins = Math.max((out[k][0] - inn[k][0]) * q[0] + (out[k][1] - inn[k][1]) * q[1], .05), aI = (inn[k][0] - out[k][0]) * ex + (inn[k][1] - out[k][1]) * ez, bI = (inn[k1][0] - out[k][0]) * ex + (inn[k1][1] - out[k][1]) * ez;
    const ab = v => [aI * (1 - v), lerp(bI, sl, v)], pos = (s, v, r) => { const l = ab(v), w = l[1] - l[0]; return S(k, w > 1e-3 ? clamp((s - l[0]) / w, -.02, 1.02) : .5, v, r); };
    tileFace(pos, ab, sl, tc, { pitch });
    if (o.under === false) continue;
    // rafters: round ones from the wall line out, square flying rafters on their ends, fanning towards the corners
    const eIn = Math.min(o.eIn || Math.min(ins * .62, 2.4), ins * .94), fl = clamp(eIn * .36, .22, .85), rs = o.rs || (big ? .27 : .22), m = Math.max(3, Math.round(sl / rs)), kr = big ? 1 : .78, vI = 1 - eIn / ins, vM = 1 - fl * .8 / ins, vF0 = 1 - (fl + .30) / ins, vF1 = 1 - .05 / ins, lI = ab(vI), sgt = d => (o.sag === undefined ? .5 : o.sag) * 2 * (R.yT - R.yE) / (ins * ins) * d * d / 8;
    const fan = (s, l) => { const W = Math.min(eIn * 1.1, sl * .3); const f = x => x >= l[0] + W ? x : l[0] + .06 + (x / (l[0] + W)) * (W - .06); return s < sl / 2 ? f(s) : sl - (() => { const lm = [sl - l[1], 0], x = sl - s; return x >= lm[0] + W ? x : lm[0] + .06 + (x / (lm[0] + W)) * (W - .06); })(); };
    for (let i = 0; i < m; i++) {
      const s = (i + .5) / m * sl; for (const [nm, v0, v1, dr, th] of [['rafR', vI, vM, .10 * kr, 1], ['rafF', vF0, vF1, .055 * kr, 1]]) {
        const s0 = nm === 'rafR' ? fan(s, lI) : lerp(fan(s, lI), s, 1 - (1 - v0) / (1 - vI)), s1 = nm === 'rafR' ? lerp(s0, s, (v1 - vI) / (1 - vI)) : s; pos(s0, v0, a3); pos(s1, v1, b3); const d = dr + sgt((v1 - v0) * ins) + .02, Z = [b3[0] - a3[0], b3[1] - a3[1], b3[2] - a3[2]], h = hyp(Z[0], Z[2]) || 1, l = hyp(h, Z[1]);
        putM(nm, [Z[2] / h * kr, 0, -Z[0] / h * kr], [-Z[0] / h * Z[1] / l * kr, h / l * kr, -Z[2] / h * Z[1] / l * kr], Z, [a3[0], a3[1] - d, a3[2]]);
      }
    }
    toFine(() => { const ns = big ? 16 : 10, pt = v => { const L = []; for (let i = 0; i <= ns; i++) { const t = i / ns, w = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t); L.push(S(k, w, v, [0, 0, 0])); } return L; };
      style(P.red, M.LACQ, 0, 1); psweep(pt(1 - .035 / ins), boardProf(.06, .075, -.072), { vert: 1, noCap: 1 });                                   // 大連檐 board under the tile ends
      style(P.redDk, M.LACQ, 0, 1); psweep(pt(vM + .03 / ins), boardProf(.05, .05 * kr, -.10 * kr), { vert: 1, noCap: 1 }); });
  }
  if (o.hips === false) return;
  const hw = (o.hipW || .26) / .25, nb = o.beasts === undefined ? (big ? 5 : 2) : o.beasts;
  for (let k = 0; k < n; k++) {
    const pts = []; for (let i = 0; i <= 14; i++) pts.push(S(k, 0, i / 14, [0, 0, 0])); const tp = pts[14], pv = pts[12], dl = hyp(tp[0] - pv[0], tp[2] - pv[2]) || 1, ex = (tp[0] - pv[0]) / dl, ez = (tp[2] - pv[2]) / dl, sl = (tp[1] - pv[1]) / dl, tl = o.tipLen === undefined ? .45 : o.tipLen;
    for (const [d, u] of [[.35, .06], [.7, .30], [1, .62]]) pts.push([tp[0] + ex * tl * d, tp[1] + tl * (sl * d + u), tp[2] + ez * tl * d]);
    const nT = 14 / 17, al = along('hipT', pts, .36 * hw, hw, hw, rc, { taper: t => t > .9 ? 1 - (t - .9) * 5 : 1 }), yaw = Math.atan2(ex, ez), Lt = al.L - tl * 1.15;
    if (nb && !o.plain) { const st = .40 * Math.min(hw, 1.1), top = l => { const q = al.at(l); return [q[0], q[1] + .27 * hw, q[2]]; }, sz = Math.min(hw, 1.15) * 1.05; let l = Lt - .02, q = top(l); put('immortal', q[0], q[1], q[2], yaw, sz, rc); for (let i = 0; i < nb; i++) { l -= st; if (l < 1) break; q = top(l); put('beast', q[0], q[1], q[2], yaw, sz * (i % 2 ? .95 : 1.05), rc); } l -= st * 1.5; if (l > .8 && big) { q = top(l); put('glzHead', q[0], q[1] + .10, q[2], yaw, 1.5, rc, -.35); } }
    if (o.under === false) continue;
    const vI = Math.max(1 - (o.eIn || 1.8) * 1.05 / Math.max(hyp(out[k][0] - inn[k][0], out[k][1] - inn[k][1]) * .72, .1), .05), cb = [], w = big ? .20 : .13, h = big ? .26 : .17; for (let i = 0; i <= 8; i++) { const v = lerp(vI, .985, i / 8), q = S(k, 0, v, [0, 0, 0]); cb.push([q[0], q[1] - .05, q[2]]); }
    toFine(() => { style(P.green, M.PAINT, 0, 0); psweep(cb, rectProf(w, h, -h, .012)); });                                                     // 角梁
    const e = cb[8], g = cb[7]; put('glzHead', e[0] + ex * .05, e[1] - h * .5, e[2] + ez * .05, yaw, big ? .95 : .62, rc, -Math.atan2(e[1] - g[1], hyp(e[0] - g[0], e[2] - g[2])) * .7);
  }
};
// 歇山: tiles on the two upper slopes, gable boards, bargeboards, ridges
D.gables = (g, o) => {
  const { cx, cz, ihx, ihz, yT, yR, hR, d2, lift } = g, tc = tileCol(o.tile), rc = ridgeCol(o.ridge), big = ihx > 2.8; hipP(); ridgeP(); orbP();
  for (const sg of [1, -1]) tileFace((s, v, r) => { const x = s - ihx, t = clamp(x / ihx, -1, 1); r[0] = cx + sg * x; r[1] = yR - hR * d2(v) + lift(t) * (1 - v); r[2] = cz + sg * ihz * v; return r; }, () => [0, 2 * ihx], 2 * ihx, tc, { pitch: o.pitch || (big ? .29 : .235), ends: false });
  const rp = []; for (let i = 0; i <= 16; i++) { const t = i / 8 - 1; rp.push([cx + t * (ihx - .1), yR + lift(t) - .02, cz]); } along('ridgeT', rp, .46, big ? 1.12 : .8, big ? 1.18 : .85, rc);
  for (const sx of [1, -1]) {
    for (const sg of [1, -1]) { const pt = []; for (let i = 0; i <= 10; i++) { const v = i / 10; pt.push([cx + sx * (ihx - .16), yR - hR * d2(v) + lift(1) * (1 - v) + .02, cz + sg * ihz * v]); } along('hipT', pt, .38, 1.1, 1.05, rc); const e = pt[10]; put('glzHead', e[0], e[1] + .32, e[2] + sg * .02, sg > 0 ? 0 : PI, 1.35, rc, -.3); }
    toFine(() => {
      const xg = cx + sx * (ihx - .42), N = 12, prf = []; for (let i = 0; i <= N; i++) { const v = i / N; prf.push([ihz * v, yR - hR * d2(v) + lift(1) * (1 - v)]); }
      style(P.redDk, M.PAINT, 0, 6); const Hh = hR + .2; for (let i = 0; i < N; i++) { const [z0, y0] = prf[i], [z1, y1] = prf[i + 1], u = z => .5 + z / (2 * ihz), v = y => (y - yT) / Hh; for (const s of [1, -1]) { const b = K.nv; V(xg, y0, cz + s * z0, sx, 0, 0, u(s * z0), v(y0), .6); V(xg, y1, cz + s * z1, sx, 0, 0, u(s * z1), v(y1), .75); V(xg, yT - .1, cz + s * z1, sx, 0, 0, u(s * z1), 0, .85); V(xg, yT - .1, cz + s * z0, sx, 0, 0, u(s * z0), 0, .85); Q(b, b + 1, b + 2, b + 3); } }
      for (const s of [1, -1]) { style(P.red, M.LACQ, 0, 1); const xb = cx + sx * (ihx + .02), pp = prf.map(q => [xb, q[1] - .04, cz + s * q[0]]); pp[0][2] = cz; psweep(pp, prof([[-.035, -.40], [.035, -.40], [.045, -.37], [.045, -.34], [.035, -.32], [.035, -.02], [-.035, -.02]], .006), { vert: 1 });
        style(P.gold, M0.GOLD); for (let i = 1; i < 5; i++) { const q = pp[Math.round(i * N / 5)]; for (let j = 0; j < 7; j++) { const a = j / 6 * TAU, d = j === 6 ? 0 : .055; sub(q[0] + sx * .035, q[1] - .18 + Math.sin(a) * d, q[2] + Math.cos(a) * d, 0, () => turn(0, 0, 0, [[.021, 0], [.017, .012], [0, .018]], 6), { tz: -sx * PI / 2 }); } } }
      const y0 = yR + lift(1) - .30; sub(cx + sx * (ihx + .05), y0, cz, PI / 2, () => { style(P.gold, M0.GOLD, 0, 0); extr([[-.06, .06], [-.17, -.02], [-.20, -.14], [-.12, -.26], [-.17, -.34], [-.13, -.46], [-.05, -.52], [0, -.62], [.05, -.52], [.13, -.46], [.17, -.34], [.12, -.26], [.20, -.14], [.17, -.02], [.06, .06]], .05, .012); });     // 懸魚
    });
  }
  put('orb', cx, yR + .52, cz, 0, big ? .8 : .5);
};

// ================================================================ 斗拱 ========================================================================
function dou(x, y, z, w, h, c, lo) { const p = rectPoly(x, z, w / 2, w / 2); ringProf(p, lo ? [[-w * .15, y], [0, y + h * .45], [0, y + h]] : [[-w * .15, y, 1], [-w * .11, y + h * .2, 1], [0, y + h * .45], [0, y + h - .008], [-.008, y + h]], i => style(i === (lo ? 1 : 2) ? c : tint(c, .86), M.PAINT, 0, 0)); const b = K.nv; for (const q of p) V(q[0], y + h, q[1], 0, 1, 0, 0, 0, .5); Q(b, b + 1, b + 2, b + 3); }
const armP = (L, h, L0) => { const r = Math.min(.17, L * .22), a = L0 === undefined ? -L / 2 : L0, b = L0 === undefined ? L / 2 : L, l = s => [[s(0), h], [s(0), h * .56], [s(r * .16), h * .33, 1], [s(r * .5), h * .12, 1], [s(r), 0]]; return l(d => a + d).concat(l(d => b - d).reverse()); };
function arm(x, y, z, L, h, t, yaw, c, lod, L0, shape) {   // 拱: bottom ends rounded (卷殺), painted edge line
  sub(x, y, z, yaw, () => { const pts = shape || armP(L, h, L0); if (lod === 0) { style(c, M.PAINT, 0, 0); extr(pts, t, .006, { ring: .02, rc: P.line, mt: M.PAINT, c, rp: 0, aoF: .92 }); } else if (lod === 1) { style(c, M.PAINT, 0, 7); extr(pts.filter(q => !q[2]), t, .001); } else { style(c, M.PAINT, 0, 7); const x0 = Math.min(...pts.map(q => q[0])), x1 = Math.max(...pts.map(q => q[0])); bx(x0, x1, 0, h, t); } });
}
function bx(x0, x1, y0, y1, t) { const f = (a, b, c, d) => face(a, b, c, d), z = t / 2; f([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]); f([x1, y0, -z], [x0, y0, -z], [x0, y1, -z], [x1, y1, -z]); f([x0, y0, -z], [x1, y0, -z], [x1, y0, z], [x0, y0, z]); f([x0, y0, -z], [x0, y0, z], [x0, y1, z], [x0, y1, -z]); f([x1, y0, z], [x1, y0, -z], [x1, y1, -z], [x1, y1, z]); }
// 昂: long slanting lever with a beak, in (outward, up); 耍頭: ant-head beam end
const angP = r => [[-.12, .13], [-.12, .03], [r - .24, -.01], [r + .02, -.155], [r + .075, -.17], [r + .05, -.115, 1], [r - .02, -.03, 1], [r - .12, .13]];
const shuaP = r => [[-.12, .15], [-.12, 0], [r - .12, 0], [r - .07, .03], [r - .06, .06], [r - .015, .07], [r, .10], [r - .03, .15]];
function bracket(j2, lod, diag) {   // origin: top of the beam on the wall line; +Z out. j2: two jumps (H .84, reach .72) or one (H .60, reach .38)
  const G = P.green, B = P.blue, s = lod, F = -PI / 2;   // yaw −90°: local x runs along +Z
  const R1 = .36, g = (x, y, z, L, c) => arm(x, y, z, L, .145, .085, 0, c, s), f = (y, shape, c) => arm(0, y, 0, 0, .145, .085, F, c, s, 0, shape), dd = (x, y, z, c) => { if (s < 2) dou(x, y, z, .125, .085, c, s); };
  dou(0, 0, 0, .27, .16, B, s);
  g(0, .115, 0, .62, G); f(.115, armP(R1 + .09, .145, -.34), B); dd(-.25, .245, 0, B); dd(.25, .245, 0, B); dd(0, .245, R1, G);
  if (s < 2) g(0, .315, 0, .94, B); f(.315, j2 ? angP(R1 * 2) : shuaP(R1 + .16), G); g(0, .315, R1, .62, B);
  dd(-.25, .445, R1, G); dd(.25, .445, R1, G); if (s < 2) { dd(-.41, .445, 0, G); dd(.41, .445, 0, G); }
  const board = (y, z, w, h) => { style(z ? G : B, M.PAINT, 0, 7); sub(0, y, z, 0, () => bx(-w / 2, w / 2, 0, h, .07)); };
  if (!j2) { if (!diag) { board(.515, 0, 1.1, .11); board(.515, R1, 1.1, .11); } return; }
  dd(0, .445, R1 * 2, B); if (s < 2) g(0, .515, R1, .94, G); f(.515, shuaP(R1 * 2 + .17), B); g(0, .515, R1 * 2, .62, G); if (s < 2) for (const x of [-.25, 0, .25]) dd(x, .645, R1 * 2, B);
  if (!diag) { board(.69, 0, 1.1, .13); board(.69, R1, 1.1, .13); board(.72, R1 * 2, 1.1, .12); }
}
const dgP = () => { for (const [nm, j2, dg] of [['dg2', 1, 0], ['dg1', 0, 0], ['dg2c', 1, 1], ['dg1c', 0, 1]]) part(nm, [() => bracket(j2, 0, dg), () => bracket(j2, 1, dg), () => bracket(j2, 2, dg)], j2 ? [10, 28, 150] : [8, 22, 150], { r: .9, sh: 1 }); };
D.bracketRing = (p, y0, y1, out0, out1, o) => {
  dgP(); const n = p.length, w = offsetPoly(p, out0 - .06), I = polyInfo(w), H = y1 - y0, reach = out1 - out0, j2 = H > .62, h0 = j2 ? .84 : .62, s = H / h0, sz = Math.max(reach - .02, .2) / (j2 ? .72 : .38), nm = j2 ? 'dg2' : 'dg1', ang = PI / n;
  for (let k = 0; k < n; k++) {
    if (o && o.skip && o.skip(k)) continue; const a = w[k], b = w[(k + 1) % n], q = I.nrm[k], L = I.len[k], m = Math.max(2, Math.round(L / (1.04 * s))), yaw = Math.atan2(q[0], q[1]), sx = L / m / 1.06;
    for (let i = 1; i < m; i++) put(nm, lerp(a[0], b[0], i / m), y0, lerp(a[1], b[1], i / m), yaw, [Math.min(s, sx), s, sz]);
    const q0 = I.nrm[(k + n - 1) % n]; put(nm + 'c', a[0], y0, a[1], Math.atan2(q[0] + q0[0], q[1] + q0[1]), [s * .9, s, sz / Math.cos(ang)]); put(nm + 'c', a[0], y0, a[1], yaw, [s * .9, s, sz]); put(nm + 'c', a[0], y0, a[1], Math.atan2(q0[0], q0[1]), [s * .9, s, sz]);
  }
  toFine(() => {
    style(P.ochre, M.PAINT, 0, 8); ringProf(offsetPoly(w, -.03), [[0, y0, 0, .5], [0, y1 + .35, 0, .35]], null, { skip: o && o.skip, unit: 1.04 * s });                                                              // 栱眼壁
    const pu = offsetPoly(w, sz * (j2 ? .72 : .38)), yy = y1 - .01, r = .075 * Math.min(s * 1.2, 1.2);                                                                       // 挑檐檁 on its board
    for (let k = 0; k < n; k++) { if (o && o.skip && o.skip(k)) continue; const a = pu[k], b = pu[(k + 1) % n], pr = []; for (let i = 0; i < 10; i++) { const t = i / 10 * TAU; pr.push([Math.cos(t) * r, yy + r + Math.sin(t) * r, 1]); } style(P.blue, M.PAINT, 0, 9); psweep([[a[0], 0, a[1]], [lerp(a[0], b[0], .5), 0, lerp(a[1], b[1], .5)], [b[0], 0, b[1]]], prof(pr, 0), { vert: 1 }); }
  });
};

// ================================================================ beams, columns ==============================================================
// painted beam between two points (local xz), bottom y0, height h, thickness t; paint = 1 large / 2 small pattern
function beam(a, b, y0, h, t, pt) {
  const L = hyp(b[0] - a[0], b[1] - a[1]); if (L < .1) return; toFine(() => sub((a[0] + b[0]) / 2, y0, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => {
    const k = Math.min(.03, h * .12), z = t / 2, l = L / 2, Lh = clamp(L / h * 5, 1, 254);
    style(W1, M.PAINT, 0, pt || 1, Lh); for (const s of [-1, 1]) { const q = K.nv; V(-l, k, s * z, 0, 0, s, 0, k / h, .85); V(l, k, s * z, 0, 0, s, L / h, k / h, .85); V(l, h - k, s * z, 0, 0, s, L / h, 1 - k / h, .7); V(-l, h - k, s * z, 0, 0, s, 0, 1 - k / h, .7); Q(q, q + 1, q + 2, q + 3); }
    style(P.redDk, M.LACQ, 0, 1); K.grain(1); for (const s of [-1, 1]) for (const [y1, y2, z1, z2, ny] of [[0, k, z - k, z, -.7], [h - k, h, z, z - k, .7]]) { const q = K.nv; V(-l, y1, s * z1, 0, ny, s * .7, 0, 0, .7); V(l, y1, s * z1, 0, ny, s * .7, L, 0, .7); V(l, y2, s * z2, 0, ny, s * .7, L, k, .7); V(-l, y2, s * z2, 0, ny, s * .7, 0, k, .7); Q(q, q + 1, q + 2, q + 3); }
    for (const [y, ny] of [[0, -1], [h, 1]]) { const q = K.nv; V(-l, y, -z + k, 0, ny, 0, 0, 0, .7); V(l, y, -z + k, 0, ny, 0, L, 0, .7); V(l, y, z - k, 0, ny, 0, L, t, .7); V(-l, y, z - k, 0, ny, 0, 0, t, .7); Q(q, q + 1, q + 2, q + 3); } K.grain(0);
  }));
}
D.beam = beam;
D.beamRing = (p, y0, y1, out0, out1, o) => {
  const n = p.length, t = o && o.t || .24, w = offsetPoly(p, (out0 || 0) - t / 2 + .02), h = y1 - y0; if (o && o.inner) return;
  for (let k = 0; k < n; k++) { if (o && o.skip && o.skip(k)) continue; const a = w[k], b = w[(k + 1) % n], bays = [0, 1]; if (o && o.cuts) { const L = hyp(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; for (const c of o.cuts) { const u = (c[0] - a[0]) * dx + (c[1] - a[1]) * dz; if (Math.abs((c[0] - a[0]) * dz - (c[1] - a[1]) * dx) < .6 && u > .8 && u < L - .8) bays.push(u / L); } bays.sort((x, y) => x - y); }; for (let i = 0; i < bays.length - 1; i++) { const A0 = [lerp(a[0], b[0], bays[i]), lerp(a[1], b[1], bays[i])], B0 = [lerp(a[0], b[0], bays[i + 1]), lerp(a[1], b[1], bays[i + 1])]; beam(A0, B0, y0, h, t, h > .42 ? 1 : 2); } }
};
const quetiS = [[0, 0], [0, -.42], [.05, -.42], [.09, -.36, 1], [.16, -.34, 1], [.19, -.27], [.27, -.25, 1], [.32, -.18], [.42, -.17, 1], [.50, -.10], [.62, -.085, 1], [.70, -.04], [.72, 0]].reverse();
const quetiP = () => part('queti', [() => { style(P.green, M.PAINT, 0, 0); extr(quetiS, .07, .008, { ring: .022, rc: P.gold, rm: M0.GOLD, mt: M.PAINT, c: P.green, p1: 10 }); }, () => { style(P.green, M.PAINT, 0, 7); extr(quetiS.filter(q => !q[2]), .07, .002); }], [14, 60], { r: .8, sh: 1 });
D.queti = (x, y, z, yaw, s) => { quetiP(); put('queti', x, y, z, yaw, s || 1); };          // 雀替: local +X along the beam, away from the column
const colP = () => {
  const pr = [[1, 0], [1.0, .34], [.985, .6], [.95, .82], [.90, .95], [.86, 1]];
  part('col', [() => { style(W1, M.LACQ, 0, 2); turn(0, 0, 0, pr.map(q => [q[0], q[1], .55 + .45 * (1 - Math.pow(q[1], 5))]), 20); }, () => { style(W1, M.LACQ, 0, 2); turn(0, 0, 0, [[1, 0, 1], [.98, .6, .95], [.86, 1, .55]], 10); }], [14, 200], { r: 1, sh: 1 });
  part('plinth', [() => { style(W1, M.STONE, 0, 0); ringProf(rectPoly(0, 0, 1.72, 1.72), [[0, -.25], [0, .06, 0], [-.04, .10]]); face([-1.7, .10, 1.7], [1.7, .10, 1.7], [1.7, .10, -1.7], [-1.7, .10, -1.7]);
    const pet = (a, j) => j < 5 && j > 0 ? 1 + .045 * (Math.pow(Math.abs(Math.cos(a * 6)), .6) - .6) : 1; turn(0, .10, 0, [[1.62, 0, .7], [1.60, .10], [1.50, .24], [1.36, .36], [1.24, .43, .8], [1.17, .46, .6], [1.22, .50], [1.22, .57], [1.14, .62, .7], [1.05, .64, .6]], 48, { rad: pet }); }, () => { style(W1, M.STONE, 0, 0); ringProf(rectPoly(0, 0, 1.72, 1.72), [[0, -.25], [0, .10], [-1, .1]]); turn(0, .10, 0, [[1.62, 0], [1.5, .24], [1.2, .46], [1.2, .58], [1.0, .64]], 12); }], [10, 80], { r: 2.4 });
  part('colcap', [() => { style(P.gold, M0.GOLD, 0, 0, NOTINT); turn(0, 0, 0, [[1.005, 0], [1.05, .015], [1.05, .045], [1.0, .06]], 20); turn(0, .62, 0, [[.99, 0], [1.03, .015], [1.03, .045], [.98, .06]], 20); style(W1, M.PAINT, 0, 11, NOTINT); const b = K.nv; for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU; for (const [r, y, v] of [[1.012, .06, 0], [.995, .62, 1]]) V(Math.sin(a) * r, y, Math.cos(a) * r, Math.sin(a), 0, Math.cos(a), i / 20 * 4, v, .7); } for (let i = 0; i < 20; i++) Q(b + i * 2, b + i * 2 + 2, b + i * 2 + 3, b + i * 2 + 1); }], [60], { r: 1.3 });
};
D.column = (x, y, z, h, r, o) => { colP(); o = o || {}; const red = !o.col || o.col === C.verm, c = red ? P.red : o.col; put('plinth', x, y, z, 0, r, P.stone); put('col', x, y + r * .72, z, D.rnd() * 6, [r, h - r * .72, r], tint(c, .94 + D.rnd() * .12)); if (r > .13 && o.cap !== false) put('colcap', x, y + h - .62 - r * .7, z, 0, [r * .905, Math.min(1, r * 3), r * .905]); };

// ================================================================ doors, windows, walls =========================================================
const lat = (w, h, y0, st, t, z, c, kind) => {   // lattice bars (front, both sides); kind 0 square, 1 stepped 步步錦, 2 diagonal
  const nx = Math.max(2, Math.round(w / st)), ny = Math.max(2, Math.round(h / st)), hb = t / 2, bar = (x0, y0b, x1, y1, d) => { const L = hyp(x1 - x0, y1 - y0b), dx = (x1 - x0) / L, dy = (y1 - y0b) / L, nxx = -dy * hb, nyy = dx * hb, z1 = z + d, q = K.nv; for (const [a, b, zz, X, Y, Z] of [[1, 1, z1, 0, 0, 1], [-1, -1, z1, 0, 0, 1], [1, 1, z1, -dy, dx, 0], [1, 1, z - .012, -dy, dx, 0], [-1, -1, z1, dy, -dx, 0], [-1, -1, z - .012, dy, -dx, 0]]) { V(x0 + nxx * a, y0b + nyy * b, zz, X, Y, Z, 0, 0, Z ? 1 : .7); V(x1 + nxx * a, y1 + nyy * b, zz, X, Y, Z, L, 0, Z ? 1 : .7); } Q(q, q + 1, q + 3, q + 2); Q(q + 4, q + 5, q + 7, q + 6); Q(q + 8, q + 9, q + 11, q + 10); };
  if (kind === 2) { const s = st * 1.35, N = Math.ceil((w + h) / s); for (const sg of [1, -1]) for (let i = 1; i < N; i++) { const c0 = i * s; let xa = Math.max(0, c0 - h), ya = c0 - xa, xb = Math.min(w, c0), yb = c0 - xb; if (ya > h) continue; if (sg < 0) { xa = w - xa; xb = w - xb; } if (hyp(xa - xb, ya - yb) > .05) bar(xa - w / 2, y0 + ya, xb - w / 2, y0 + yb, sg > 0 ? .012 : .008); } return; }
  for (let i = 1; i < nx; i++) { if (kind === 1 && i % 2 && nx > 4) { const x = -w / 2 + w * i / nx; for (let j = 0; j < ny; j += 4) bar(x, y0 + h * j / ny, x, y0 + h * Math.min(j + 2, ny) / ny, .012); } else bar(-w / 2 + w * i / nx, y0, -w / 2 + w * i / nx, y0 + h, .012); }
  for (let j = 1; j < ny; j++) bar(-w / 2, y0 + h * j / ny, w / 2, y0 + h * j / ny, .008);
};
const paperQ = (w, h, y0, z, p1) => { for (const s of [1, -1]) { const q = K.nv; V(-w / 2, y0, s * z, 0, 0, s, -w / 2, y0, .8); V(w / 2, y0, s * z, 0, 0, s, w / 2, y0, .8); V(w / 2, y0 + h, s * z, 0, 0, s, w / 2, y0 + h, .7); V(-w / 2, y0 + h, s * z, 0, 0, s, -w / 2, y0 + h, .7); Q(q, q + 1, q + 2, q + 3); } };
// 格扇 door leaf / window leaf: frame, lattice over paper, carved lower panels. origin bottom centre, +Z out. kind 'd' door, 'w' window, 'f' open frieze
function leafP(w, h, kind) {
  w = r2(w); h = r2(h); const nm = 'leaf' + kind + w + 'x' + h; if (D.parts[nm]) return nm; const st = kind === 'f' ? .035 : clamp(w * .1, .042, .06), d = kind === 'f' ? .05 : .055, lk = kind === 'd' ? 2 : kind === 'w' ? 0 : 1, y1 = kind === 'd' ? h * .40 : kind === 'w' && h > 1.5 ? h * .17 : 0, sp = kind === 'f' ? .11 : clamp(w / 5.5, .085, .13);
  const frame = () => { style(W1, M.LACQ, 0, 0); for (const s of [-1, 1]) bbox(s * (w - st) / 2, 0, 0, st, h, d, { bev: .008, bot: 1 }); const rails = kind === 'd' ? [0, h * .30, y1 - st, h - st] : y1 ? [0, y1 - st, h - st] : [0, h - st]; for (const y of rails) bbox(0, y, 0, w - st * 2 + .01, st, d * .92, { bev: .007, bot: 1 }); };
  const panels = (lo) => { if (!y1) return; const iw = w - st * 2, pn = (a, b, p1) => { style(W1, M.LACQ, 0, p1); for (const s of [1, -1]) { const q = K.nv; V(-iw / 2, a, s * .010, 0, 0, s, 0, 0, .85); V(iw / 2, a, s * .010, 0, 0, s, 1, 0, .85); V(iw / 2, b, s * .010, 0, 0, s, 1, 1, .7); V(-iw / 2, b, s * .010, 0, 0, s, 0, 1, .7); Q(q, q + 1, q + 2, q + 3); } }; if (kind === 'd') { pn(st, h * .30, 3); pn(h * .30 + st, y1 - st, 4); } else pn(st, y1 - st, 4); };
  part(nm, [
    () => { frame(); panels(); style(W1, M.LACQ, 0, 0); lat(w - st * 2, h - y1 - st, y1, sp, kind === 'f' ? .016 : .017, .006, 0, lk); if (kind !== 'f') { style([.82, .76, .62], M.PAPER, 0, 0, NOTINT); paperQ(w - st * 2, h - y1 - st, y1, .004); } else { K.sub(0, 0, 0, PI, () => lat(w - st * 2, h - y1 - st, y1, sp, .016, .006, 0, lk)); } },
    () => { style(W1, M.LACQ, 0, 0); for (const s of [-1, 1]) sub(s * (w - st) / 2, 0, 0, 0, () => bx(-st / 2, st / 2, 0, h, d)); for (const y of y1 ? [0, y1 - st, h - st] : [0, h - st]) sub(0, y, 0, 0, () => bx(-w / 2 + st, w / 2 - st, 0, st, d * .9)); panels(); style(W1, M.PAPER, 0, (kind === 'f' ? 11 : 1) + lk, clamp(sp * 1000, 0, 254)); paperQ(w - st * 2, h - y1 - st, y1, .008); }
  ], kind === 'f' ? [10, 70] : [11, 170], { r: h * .6, sh: kind !== 'f' });
  return nm;
}
D.leafP = leafP;
// one bay between two wall points (local xz), opening y0..y1. type 0 doors, 1 sill wall + windows, 2 band of windows, 3 doors with transom
function bay(a, b, y0, y1, type, o) {
  o = o || {}; const L = hyp(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, pad = o.pad === undefined ? .16 : o.pad, W = L - pad * 2, H = y1 - y0, cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2, yaw = Math.atan2(-dz, dx), jb = .075, c = o.col || P.red, sill = type === 1 ? clamp(H * .34, .3, 1.25) : 0; if (W < .3) return;
  const tr = (type === 0 || type === 3) && H > 2.7 ? clamp(H * .19, .4, .85) : 0, hd = .085, hL = H - sill - tr - hd - (tr ? .07 : 0) - (sill ? .06 : .05), yL = y0 + sill + (sill ? .06 : .05), n = Math.max(1, Math.round((W - jb * 2) / (o.leaf || (type === 2 ? .85 : .62)))), lw = (W - jb * 2) / n;
  const at = (u, y, z) => [cx + dx * u - dz * -z * -1, y, cz + dz * u + dx * z];
  sub(cx, 0, cz, yaw, () => {
    toFine(() => {
      style(c, M.LACQ, 0, 0); for (const s of [-1, 1]) bbox(s * (W / 2 - jb / 2), y0, 0, jb, H, .13, { bev: .01, ao1: .6 }); bbox(0, y1 - hd, 0, W, hd, .14, { bev: .012, bot: 1, ao0: .7, ao1: .55 }); bbox(0, y0 + sill, .0, W, sill ? .06 : .05, .17, { bev: .014, bot: 1 }); if (tr) bbox(0, yL + hL, 0, W, .07, .13, { bev: .01, bot: 1, ao0: .8 });
      for (const s of [-1, 1]) if (pad > .05) { bbox(s * (W / 2 + pad / 2 + .05), y0, -.02, pad + .12, H, .08, { bev: .006, ao1: .6 }); }
      if (sill) { style([.40, .405, .395], M0.STONE, .02, 6); bbox(0, y0, 0, W, sill, .20, { bev: .012, noTop: 1 }); }
    });
    const yc = o.flip ? PI : 0; for (let i = 0; i < n; i++) put(leafP(lw - .012, hL, type === 0 || type === 3 ? 'd' : 'w'), -W / 2 + jb + (i + .5) * lw, yL, .01, yc, 1, tint(c, .93 + D.rnd() * .14)); if (tr) for (let i = 0; i < Math.max(1, Math.round(n / 2)); i++) { const m = Math.max(1, Math.round(n / 2)), w = (W - jb * 2) / m; put(leafP(w - .012, tr - .01, 'w'), -W / 2 + jb + (i + .5) * w, yL + hL + .07, .01, yc, 1, c); }
  });
}
D.bay = bay;
D.walls = (p, y0, y1, o) => { const n = p.length; for (let k = 0; k < n; k++) { if (o.skip && o.skip(k)) continue; const a = p[k], b = p[(k + 1) % n], L = hyp(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / 4.2)); for (let i = 0; i < m; i++) bay([lerp(a[0], b[0], i / m), lerp(a[1], b[1], i / m)], [lerp(a[0], b[0], (i + 1) / m), lerp(a[1], b[1], (i + 1) / m)], y0, y1, o.type || 0, { col: !o.col || o.col === C.verm ? P.red : o.col, flip: false }); } };
// open lattice band between posts (掛落 / rail panels), a → b
D.frieze = (a, b, y0, h, o) => { const L = hyp(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.1)), w = L / n, yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), nm = leafP(w, h, 'f'); for (let i = 0; i < n; i++) put(nm, lerp(a[0], b[0], (i + .5) / n), y0, lerp(a[1], b[1], (i + .5) / n), yaw, 1, o && o.col || P.red); };

// ================================================================ carved stone ==================================================================
const FL = [.56, .555, .53];
D.platform = (p, h, o, ext) => {
  const sink = o && o.sink || 1.2, big = h > .85, n = p.length; toFine(() => {
    const st = (c, p1, m) => style(c, m || M.STONE, 0, p1 || 0);
    if (big) {   // 須彌座: plinth, lower fascia, 仰覆蓮 mouldings round the waist, upper fascia, slab
      const e = ext, y = t => h * t, rows = [[.25, -sink], [.25, y(.07)], [.22, y(.085)], [.22, y(.21)], [.20, y(.225)], [.19, y(.235), 1], [.17, y(.27), 1], [.10, y(.33), 1], [.03, y(.365), 1], [.02, y(.375)], [-.05, y(.385), 0, .8], [-.05, y(.60), 0, .75], [.0, y(.61), 0, .8], [.01, y(.62), 1], [.05, y(.65), 1], [.11, y(.70), 1], [.125, y(.735), 1], [.13, y(.745)], [.13, y(.835)], [e - .015, y(.85)], [e, y(.862)], [e, h - .025], [e - .025, h]];
      ringProf(p, rows, i => { i === 0 ? style(P.stone, M0.STONE, 0, 1) : i === 3 || i === 2 ? st(P.stone, 1) : i > 4 && i < 9 ? st(P.white, 2) : i === 10 ? st(P.stone, 3) : i > 12 && i < 17 ? st(P.white, 5) : i === 17 ? st(P.stone, 1) : st(P.white, 0); });
    } else if (h > .3) ringProf(p, [[.2, -sink], [.2, h * .55], [.17, h * .62], [ext - .035, h * .62, 0, .8], [ext - .035, h * .80], [ext + .0, h * .84], [ext, h - .02], [ext - .02, h]], i => i ? st(P.white, 0) : style(P.stone, M0.STONE, 0, 1));
    else ringProf(p, [[ext, -sink], [ext, h - .025], [ext - .025, h]], () => st(P.white, 0));
    // paving: kerb stones round the edge, slabs inside
    const a = offsetPoly(p, ext - .025), b = offsetPoly(p, -.42); if (h > .3 && !(o && o.noPave)) { style(P.stone, M0.STONE, 0, 7); const I = polyInfo(a); for (let k = 0; k < n; k++) { const k1 = (k + 1) % n, q = K.nv, L = I.len[k]; K.grain(1); V(a[k][0], h, a[k][1], 0, 1, 0, 0, 0); V(a[k1][0], h, a[k1][1], 0, 1, 0, L, 0); V(b[k1][0], h, b[k1][1], 0, 1, 0, L - .42, .44); V(b[k][0], h, b[k][1], 0, 1, 0, .42, .44); Q(q, q + 1, q + 2, q + 3); K.grain(0); } style(FL, M0.STONE, 0, 3); fan(b, h); } else { style(FL, M0.STONE, 0, 3); fan(a, h); }
  });
  if (big && o && o.heads) { headP(); const q = offsetPoly(p, ext - .02), I = polyInfo(q); for (let k = 0; k < n; k++) { const L = I.len[k], m = Math.max(1, Math.round(L / 2.1)), nr = I.nrm[k], a = q[k], b = q[(k + 1) % n], y = Math.atan2(nr[0], nr[1]); for (let i = 1; i < m; i++) { const x = lerp(a[0], b[0], i / m), z = lerp(a[1], b[1], i / m); if (o.heads(x, z)) put('chi', x, h * .795, z, y, .72, P.white); } const n0 = I.nrm[(k + n - 1) % n]; put('chi', a[0], h * .79, a[1], Math.atan2(nr[0] + n0[0], nr[1] + n0[1]), 1.25, P.white); } }
};
function fan(p, y) { const I = polyInfo(p), c = V(I.cx, y, I.cz, 0, 1, 0, I.cx, I.cz), b = K.nv; for (const q of p) V(q[0], y, q[1], 0, 1, 0, q[0], q[1]); for (let k = 0; k < p.length; k++) K.TRI(c, b + k, b + (k + 1) % p.length); }
const wn = (x, s) => { const f = i => { const t = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return t - Math.floor(t); }, i = Math.floor(x), u = x - i, w = u * u * (3 - 2 * u); return f(i) + (f(i + 1) - f(i)) * w; };
D.steps = (x, z, a, width, yLow, yHigh, n, run, o) => {
  sub(x, 0, z, a, () => {
    const rise = (yHigh - yLow) / (n + 1), hw = width / 2; toFine(() => {
      for (let j = 0; j < n; j++) {   // treads: rounded nosing, hollowed by feet in the middle of the flight
        const top = yLow + rise * (j + 1), zF = (n - j) * run, zB = zF - run - .03, yB = j ? top - rise - .02 : yLow - .6, m = Math.max(6, Math.round(width / .28)), b = K.nv, wear = (t, k) => { const c = Math.exp(-Math.pow((t - .5) * 3.1, 2)); return (.010 * c + .007 * wn(t * width * 1.7 + j * 7, 3) * (.4 + c)) * k; };
        style(tint(P.stone, .93 + D.rnd() * .1), M0.STONE, 0, 8); const row = [[zF - .028, yB, 0, 1, 0, 0, .55], [zF - .028, top - .058, 0, 1, 0, 1, .72], [zF - .012, top - .046, -.55, .84, .2, 1, .8], [zF, top - .030, .1, .99, .5, 1, 1], [zF - .008, top - .008, .7, .7, 1, 1, 1], [zF - .032, top, 1, .06, 1, 1, 1], [zB, top, 1, 0, .25, 1, .86]];
        for (let i = 0; i <= m; i++) { const t = i / m, xx = -hw + width * t; let s = 0; K.grain(1); row.forEach((r, q) => { if (q) s += hyp(r[0] - row[q - 1][0], r[1] - row[q - 1][1]); const w = q < 2 ? 0 : wear(t, r[4]) * (q === 6 ? 1 : 1); V(xx, r[1] - w, r[0] - (q > 1 && q < 6 ? w * .5 : 0), 0, r[2], r[3], xx + hw, q < 2 ? q * rise : rise + s, r[6]); }); } K.grain(0);
        const R = row.length; for (let i = 0; i < m; i++) for (let q = 0; q < R - 1; q++) { const c = b + i * R + q; Q(c, c + R, c + R + 1, c + 1); }
      }
      const L = n * run + .25; for (const s of [-1, 1]) {   // 垂帶 with moulded edge, 象眼 side stepping in twice
        const ck = s * (hw + .22); style(P.white, M.STONE, 0, 0); psweep([[ck, yHigh + .12, 0], [ck, yLow + .12, L]], prof([[-.25, -.07], [-.235, -.10], [.235, -.10], [.25, -.07], [.25, .07], [.215, .10, 1], [-.215, .10, 1], [-.25, .07]], .008), { vert: 1 });
        for (const q of [-1, 1]) { const xs = ck + q * .22; style(P.stone, M0.STONE, 0, 0); const nx = [q, 0, 0], tri = (d, xx) => { const h = yHigh - yLow, g = d * 1.6; return [[xx, yLow - .6 + (d ? .6 + d : 0), L - g * 1.7], [xx, yLow - .6 + (d ? .6 + d : 0), d * .7], [xx, yHigh + .06 - g, d * .7], [xx, yLow + .04 + (d ? d * .2 : 0), L - g * 1.7]]; };
          const lay = (T0) => { const b = K.nv; for (const p of T0) V(p[0], p[1], p[2], nx[0], 0, 0, p[2], p[1] - yLow, .9); Q(b, b + 1, b + 2, b + 3); }; lay(tri(0, xs)); if (yHigh - yLow > 1.2) { style(P.white, M.STONE, 0, 0); lay(tri(.16, xs + q * .012)); style(tint(P.stone, .85), M.STONE, 0, 0); lay(tri(.23, xs + q * .016)); } }
        style(P.stone, M0.STONE, 0, 0); face([ck - .22, yLow - .6, L], [ck + .22, yLow - .6, L], [ck + .22, yLow + .06, L], [ck - .22, yLow + .06, L]);
      }
    });
    if (!o || o.drums !== false) for (const s of [-1, 1]) { drumP(); put('drum', s * (hw + .22), yLow, n * run + .25 + .30, 0, 1, P.white); }
  });
};
// 抱鼓石: drum with spiral relief on a moulded foot; the disc plane is y–z
const drumP = () => part('drum', [() => { const f = [[-.24, -.32], [.24, -.32], [.24, .30], [-.24, .30]].map(q => [q[0], q[1]]); ringProf(f, [[.02, -.35], [.02, .10], [0, .12], [-.03, .14, 1], [-.06, .19, 1], [-.05, .21], [-.05, .27], [-.20, .30]], i => style(W1, M.STONE, 0, i === 4 ? 1 : 0)); sub(0, .66, -.02, PI / 2, () => { style(W1, M.STONE, 0, 0); sub(0, 0, 0, 0, () => turn(0, -.17, 0, [[.33, 0], [.40, .015], [.415, .05], [.395, .08], [.40, .11], [.40, .23], [.395, .26], [.415, .29], [.40, .325], [.33, .34]], 32), { tx: PI / 2 }); style(W1, M.STONE, 0, 6); for (const s of [-1, 1]) { const b = K.nv, c = V(0, 0, s * .162, 0, 0, s, .5, .5, 1); for (let i = 0; i <= 32; i++) { const a = i / 32 * TAU; V(Math.cos(a) * .335, Math.sin(a) * .335, s * .168, 0, 0, s, .5 + Math.cos(a) * .5, .5 + Math.sin(a) * .5, 1); } for (let i = 0; i < 32; i++) K.TRI(c, b + 1 + i, b + 2 + i); } }); }, () => { style(W1, M.STONE, 0, 0); bbox(0, -.35, 0, .5, .64, .64); sub(0, .66, -.02, PI / 2, () => sub(0, 0, 0, 0, () => turn(0, -.17, 0, [[0, 0], [.4, .02], [.4, .32], [0, .34]], 14), { tx: PI / 2 })); }], [14, 90], { r: 1.1, sh: 1 });
// balustrade: 望柱 with carved head, 欄板 with 淨瓶 vases under a round handrail (length 2.1 m, stretched to the span)
const balP = () => {
  const post = (cap, lo) => { style(W1, M.STONE, 0, 0); const w = .105; ringProf(rectPoly(0, 0, w, w), lo ? [[0, -.6], [0, 1.15]] : [[0, -.6, 0, .8], [0, .0, 0, .85], [0, 1.12], [-.012, 1.135]]); if (!lo) for (let k = 0; k < 4; k++) sub(0, 0, 0, k * PI / 2, () => { const fr = [[-.068, .16], [.068, .16], [.068, 1.05], [-.068, 1.05]], q = K.nv; for (const [x, y] of fr) V(x, y, w + .001, 0, 0, 1, x, y, .9); for (const [x, y] of fr) V(x * .80, y + (y > .5 ? -.014 : .014), w - .012, 0, 0, 1, x, y, .75); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; Q(q + i, q + j, q + 4 + j, q + 4 + i); } Q(q + 4, q + 5, q + 6, q + 7); });
    if (lo) { turn(0, 1.13, 0, [[.07, 0], [.12, .07], [.12, .24], [.05, .33], [0, .35]], 8); return; }
    if (cap) { turn(0, 1.13, 0, [[.075, 0], [.075, .02], [.10, .035], [.118, .05], [.118, .065], [.09, .078], [.085, .085]], 20); turn(0, 1.215, 0, [[.085, 0, .8], [.115, .035], [.122, .075], [.112, .12], [.08, .165], [.04, .195], [.0, .212]], 32, { rad: (a, j) => 1 + (j < 5 ? .07 : 0) * (Math.pow(Math.abs(Math.cos(a * 4)), .7) - .55) }); }
    else { turn(0, 1.13, 0, [[.08, 0], [.08, .02], [.115, .035], [.12, .055], [.10, .07], [.095, .08]], 20); style(W1, M.STONE, 0, 7); turn(0, 1.21, 0, [[.095, 0, .85], [.108, .02], [.108, .17], [.10, .19], [.07, .215], [.03, .23], [0, .232]], 20); } };
  part('bPostA', [() => post(1), () => post(1, 1)], [12, 170], { r: 1.2, sh: 1 }); part('bPostB', [() => post(0), () => post(0, 1)], [12, 170], { r: 1.2, sh: 1 });
  part('bPan', [() => { const L = 2.1, l = L / 2; style(W1, M.STONE, 0, 0); psweep([[0, 0, -l], [0, 0, l]], prof([[-.085, -.10], [.085, -.10], [.085, .07], [.055, .10], [-.055, .10], [-.085, .07]], .006), { vert: 1, noCap: 1 }); psweep([[0, 0, -l], [0, 0, l]], prof([[-.045, .09], [.045, .09], [.045, .47], [.062, .485], [.062, .525], [.045, .54], [-.045, .54], [-.062, .525], [-.062, .485], [-.045, .47]], .005), { vert: 1, noCap: 1 });
    const rp = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; rp.push([Math.cos(a) * .062, .915 + Math.sin(a) * .058, 1]); } psweep([[0, 0, -l], [0, 0, l]], prof(rp, 0), { vert: 1, noCap: 1 }); psweep([[0, 0, -l], [0, 0, l]], rectProf(.055, .03, .84, .006), { vert: 1, noCap: 1 });
    for (const z of [-l + .13, -.42, .42, l - .13]) sub(0, .54, z, 0, () => turn(0, 0, 0, [[.045, 0], [.05, .015], [.03, .03], [.05, .07], [.062, .11], [.05, .155], [.028, .185], [.03, .20], [.085, .24], [.10, .27], [.095, .30]], 14, { rad: (a, j) => j > 7 ? 1 - .38 * Math.abs(Math.sin(a)) : 1 }));
    style(W1, M.STONE, 0, 4); for (const s of [1, -1]) for (const [z0, z1] of [[-l + .12, -.04], [.04, l - .12]]) { const q = K.nv; V(s * .0465, .125, z0, s, 0, 0, 0, 0, .9); V(s * .0465, .125, z1, s, 0, 0, 1, 0, .9); V(s * .0465, .44, z1, s, 0, 0, 1, 1, .9); V(s * .0465, .44, z0, s, 0, 0, 0, 1, .9); Q(q, q + 1, q + 2, q + 3); } },
  () => { const l = 1.05; style(W1, M.STONE, 0, 0); for (const [w, y0, y1] of [[.17, -.10, .10], [.09, .1, .54], [.11, .85, .975]]) psweep([[0, 0, -l], [0, 0, l]], rectProf(w, y1 - y0, y0, .001), { vert: 1, noCap: 1 }); for (const z of [-.42, .42]) sub(0, .54, z, 0, () => bx(-.05, .05, 0, .31, .1)); }], [13, 170], { r: 1.3, sh: 1 });
};
D.balustrade = (P0, o) => {
  balP(); o = o || {}; const c = P.white, h = (o.h || 1.05) / 1.05, n = P0.length, dir = i => { const a = P0[Math.max(i - 1, 0)], b = P0[Math.min(i + 1, n - 1)]; return Math.atan2(b[0] - a[0], b[2] - a[2]); };
  for (let i = 0; i < n; i++) { const p = P0[i], q = P0[i + 1]; put((o.head === undefined ? i % 2 : o.head) ? 'bPostB' : 'bPostA', p[0], p[1], p[2], dir(i), h, tint(c, .95 + D.rnd() * .1)); if (!q) continue; const dx = q[0] - p[0], dz = q[2] - p[2], l = hyp(dx, dz) || 1, k = (l - .16) / l, kz = k / 2.1; putM('bPan', [dz / l, 0, -dx / l], [0, h, 0], [dx * kz, (q[1] - p[1]) * kz, dz * kz], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], tint(c, .92 + D.rnd() * .12)); }
};

// ================================================================ lanterns, plaques, banners =====================================================
const lanP = () => part('lantern', [
  () => { style([.12, .09, .08], M0.PLAIN, 0, 0, NOTINT); turn(0, -.36, 0, [[.012, 0], [.012, .36]], 5); style(P.gold, M0.GOLD, 0, 0, NOTINT); turn(0, -.375, 0, [[.105, 0], [.13, .01], [.13, .028], [.09, .045], [.05, .06], [.022, .085]], 16); style(W1, M0.GLOW, 0, 9); K.emis(1); turn(0, -.83, 0, [[.105, 0, .8], [.165, .045], [.21, .115], [.232, .20], [.232, .27], [.205, .355], [.155, .42], [.105, .455, .8]], 48, { rad: (a) => 1 - .045 * Math.pow(Math.abs(Math.sin(a * 6)), .45) + .03 }); K.emis(0); style([.16, .10, .07], M0.PLAIN, 0, 0, NOTINT); turn(0, -.865, 0, [[.06, 0], [.12, .008], [.12, .03], [.10, .038]], 16); style(P.gold, M0.GOLD, 0, 0, NOTINT); turn(0, -.93, 0, [[0, 0], [.03, .012], [.035, .03], [.012, .05], [.012, .07]], 8); style([.62, .12, .09], M0.CLOTH, 0, 0, 3); turn(0, -1.26, 0, [[.045, 0], [.04, .18], [.026, .30], [.03, .325], [.0, .34]], 18, { rad: (a, j) => 1 - (j < 2 ? .22 : .05) * Math.abs(Math.sin(a * 6)) }); },
  () => { style([.12, .09, .08], M0.PLAIN, 0, 0, NOTINT); turn(0, -.36, 0, [[.012, 0], [.012, .36]], 3); style(P.gold, M0.GOLD, 0, 0, NOTINT); turn(0, -.375, 0, [[.12, 0], [.02, .08]], 8); style(W1, M0.GLOW, 0, 9); K.emis(1); turn(0, -.83, 0, [[.105, 0], [.21, .115], [.232, .24], [.105, .455]], 12); K.emis(0); style([.62, .12, .09], M0.PLAIN, 0, 0, NOTINT); turn(0, -1.26, 0, [[.045, 0], [.025, .4]], 5); }
], [12, 170], { r: .8, sh: 1 });
D.lantern = (x, y, z, s, o) => { lanP(); put('lantern', x, y, z, D.rnd() * 6, s || 1, o && o.col && o.col !== C.lantern ? o.col : [.70, .17, .085]); };
const sLanP = () => {
  const roof = (N, R, y0, y1, up, m) => { for (let k = 0; k < N; k++) { const a0 = (k - .5) * TAU / N, a1 = (k + .5) * TAU / N; surf(m, m, (u, v) => { const r = R * v, c = Math.abs(u - .5) * 2, x = lerp(Math.sin(a0), Math.sin(a1), u) * r, z = lerp(Math.cos(a0), Math.cos(a1), u) * r, d = 1 - v; return [x, lerp(y0, y1, Math.pow(d, 1.7) * .75 + d * .25) + up * c * c * c * v * v, z]; }, { uv: (u, v) => [u * R, v * R] }); } };
  part('sLantern', [() => {
    const h6 = r => ngon(6, r); style(W1, M.STONE, 0, 0);
    ringProf(h6(.40), [[0, -.3, 0, .8], [0, .05], [-.03, .07], [-.03, .10], [-.06, .115, 1], [-.12, .15, 1], [-.125, .16]], i => style(W1, M.STONE, 0, 0)); fan(h6(.275), .16);
    turn(0, .16, 0, [[.265, 0, .8], [.26, .03], [.21, .085], [.165, .105], [.15, .11], [.165, .125], [.165, .145], [.145, .16]], 36, { rad: (a, j) => j < 4 ? 1 + .06 * (Math.pow(Math.abs(Math.cos(a * 4)), .6) - .6) : 1 });                 // 覆蓮
    ringProf(h6(.145), [[0, .31], [-.015, .55, 1], [-.02, .70, 1], [-.005, .93]], () => style(W1, M.STONE, 0, 0)); style(W1, M.STONE, 0, 0); turn(0, .60, 0, [[.13, 0], [.155, .015], [.155, .045], [.13, .06]], 18);
    turn(0, .92, 0, [[.13, 0], [.165, .02], [.165, .04], [.17, .055], [.24, .11], [.29, .17], [.30, .20, .9]], 36, { rad: (a, j) => j > 3 ? 1 + .06 * (Math.pow(Math.abs(Math.cos(a * 4)), .6) - .6) : 1 });                    // 仰蓮 bowl
    ringProf(h6(.315), [[0, 1.12], [0, 1.175], [-.012, 1.19]]); fan(h6(.30), 1.19);
    for (let k = 0; k < 6; k++) { const a = (k + .5) * TAU / 6; sub(Math.sin(a) * .235, 0, Math.cos(a) * .235, a, () => bbox(0, 1.19, 0, .06, .40, .05, { bev: .01 })); sub(0, 0, 0, k * TAU / 6, () => { style(W1, M.STONE, 0, 0); bbox(0, 1.19, .205, .21, .055, .045, { bev: .008 }); bbox(0, 1.535, .205, .21, .055, .045, { bev: .008, bot: 1 }); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) sub(s * (.075 - i * .03), 1.515 - i * .0, .205, 0, () => bbox(0, -.02 + i * .008, 0, .035, .03 - i * .012, .035, { bev: .008, bot: 1 })); }); }
    style([1, .72, .40], M0.GLOW, 0, 0, NOTINT); K.emis(1); ringProf(h6(.195), [[0, 1.19], [0, 1.57]], null); K.emis(0);
    style(W1, M.STONE, 0, 0); ringProf(h6(.30), [[-.05, 1.575, 0, .7], [.0, 1.585], [.03, 1.61], [.10, 1.62, 0, .7]]); roof(6, .46, 1.635, 1.90, .075, 7); for (let k = 0; k < 6; k++) { const a = (k + .5) * TAU / 6, pt = []; for (let i = 0; i <= 7; i++) { const v = i / 7, r = .47 * v, d = 1 - v; pt.push([Math.sin(a) * r, lerp(1.64, 1.905, Math.pow(d, 1.7) * .75 + d * .25) + .075 * v * v, Math.cos(a) * r]); } psweep(pt, prof([[-.022, -.01], [.022, -.01], [.02, .022, 1], [0, .034, 1], [-.02, .022, 1]], 0), { taper: t => 1 }); const e = pt[7]; sub(e[0], e[1], e[2], a, () => turn(0, 0, 0, [[.028, -.02], [.032, .01], [.018, .05], [0, .062]], 8)); }
    turn(0, 1.885, 0, [[.10, 0], [.115, .02], [.10, .045], [.055, .06], [.05, .075], [.085, .10], [.095, .135], [.075, .18], [.03, .215], [0, .235]], 18);
  }, () => { style(W1, M.STONE, 0, 0); ringProf(ngon(6, .40), [[0, -.3], [0, .1], [-.13, .16]]); turn(0, .16, 0, [[.25, 0], [.15, .12], [.13, .4], [.14, .76], [.30, 1.0], [.31, 1.03], [0, 1.03]], 10); for (let k = 0; k < 6; k++) { const a = (k + .5) * TAU / 6; sub(Math.sin(a) * .235, 1.19, Math.cos(a) * .235, a, () => bx(-.03, .03, 0, .4, .05)); } style([1, .72, .40], M0.GLOW, 0, 0, NOTINT); K.emis(1); ringProf(ngon(6, .195), [[0, 1.19], [0, 1.57]], null); K.emis(0); style(W1, M.STONE, 0, 0); roof(6, .46, 1.60, 1.90, .075, 2); turn(0, 1.885, 0, [[.10, 0], [.05, .07], [.09, .13], [0, .235]], 7); }], [11, 170], { r: 1.5, sh: 1 });
};
D.stoneLantern = (x, y, z, yaw, s, o) => { sLanP(); put('sLantern', x, y, z, yaw || 0, (s || 1) * .74, tint(P.stone, .9 + D.rnd() * .1)); };
D.plaques = [];
D.plaque = (x, y, z, w, h, name, yaw, tilt) => {   // carved board: bevelled gilt frame with cloud corners, glyphs with relief
  let i = D.plaques.indexOf(name); if (i < 0) { i = D.plaques.length; D.plaques.push(name); }
  toFine(() => sub(x + Math.sin(yaw || 0) * (tilt > .1 ? h * .30 : 0), y, z + Math.cos(yaw || 0) * (tilt > .1 ? h * .30 : 0), yaw || 0, () => {   // hung clear of the bracket sets
    style([.16, .09, .07], M.LACQ, 0, 0); bbox(0, -h / 2 - .05, -.075, w + .1, h + .1, .07, { bev: .015, bot: 1 }); const t = Math.min(.13, h * .13), a = [[-w / 2 - .09, -h / 2 - .09], [w / 2 + .09, -h / 2 - .09], [w / 2 + .09, h / 2 + .09], [-w / 2 - .09, h / 2 + .09]], b = [[-w / 2 + t - .09, -h / 2 + t - .09], [w / 2 - t + .09, -h / 2 + t - .09], [w / 2 - t + .09, h / 2 - t + .09], [-w / 2 + t - .09, h / 2 - t + .09]];
    style(P.gold, M0.GOLD, 0, 0); for (let k = 0; k < 4; k++) { const k1 = (k + 1) % 4, m = q => [q[0], q[1]], f = (p0, p1, q0, q1, z0, z1, nx, ny, nz) => { const v = K.nv; V(p0[0], p0[1], z0, nx, ny, nz, 0, 0); V(p1[0], p1[1], z0, nx, ny, nz, 1, 0); V(q1[0], q1[1], z1, nx, ny, nz, 1, 1); V(q0[0], q0[1], z1, nx, ny, nz, 0, 1); Q(v, v + 1, v + 2, v + 3); }, ox = [0, 1, 0, -1][k], oy = [-1, 0, 1, 0][k], mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; f(a[k], a[k1], a[k], a[k1], -.06, .035, ox, oy, 0); f(a[k], a[k1], mid(a[k], b[k]), mid(a[k1], b[k1]), .035, .05, ox * .3, oy * .3, .95); f(mid(a[k], b[k]), mid(a[k1], b[k1]), b[k], b[k1], .05, .012, -ox * .5, -oy * .5, .86); }
    for (const [cx, cy, r] of [[-1, 1, 0], [1, 1, 0], [-1, -1, 0], [1, -1, 0], [0, 1, 1]]) sub(cx * (w / 2 + .04), cy * (h / 2 + .06), .03, 0, () => sub(0, 0, 0, 0, () => turn(0, -.02, 0, [[.0, .05], [.05, .045], [.075, .03], [.085, 0]].reverse().map(q => [q[0] * (r ? 1.5 : 1.15), q[1]]), 10, { rad: q => 1 + .16 * Math.cos(q * 5) }), { tx: PI / 2 }));
    style(W1, M.PLQ, 0, i); const iw = w - t * 2 + .18, ih = h - t * 2 + .18, v = K.nv; V(-iw / 2, -ih / 2, .012, 0, 0, 1, 0, 0); V(iw / 2, -ih / 2, .012, 0, 0, 1, 1, 0); V(iw / 2, ih / 2, .012, 0, 0, 1, 1, 1); V(-iw / 2, ih / 2, .012, 0, 0, 1, 0, 1); Q(v, v + 1, v + 2, v + 3);
  }, { tx: tilt || 0 }));
};
D.banner = (x, y, z, yaw, o) => {
  o = o || {}; const h = o.h || 6.2, cw = o.w || .95, ch = o.len || 3.6; toFine(() => sub(x, y, z, yaw || 0, () => {
    ringProf(rectPoly(0, 0, .26, .26), [[.05, -.4], [.05, .10], [.03, .13], [0, .14, 1], [-.03, .20, 1], [-.03, .30], [-.05, .33], [-.2, .35]], () => style(P.stone, M.STONE, 0, 0)); style(P.redDk, M.LACQ, 0, 2); turn(0, .3, 0, [[.075, 0], [.072, h * .5], [.052, h]], 12); style(P.gold, M0.GOLD); turn(0, .33, 0, [[.095, 0], [.105, .03], [.10, .07], [.078, .10]], 14); turn(0, h + .3, 0, [[.055, 0], [.10, .04], [.115, .09], [.09, .15], [.04, .19], [.03, .24], [.06, .28], [.05, .34], [.02, .40], [0, .55]], 14);
    style(P.redDk, M.LACQ, 0, 0); bbox(cw / 2 + .02, h - .1, 0, cw + .25, .05, .05, { bot: 1, bev: .012 }); style(P.gold, M0.GOLD); sub(cw + .14, h - .075, 0, 0, () => turn(0, -.03, 0, [[0, 0], [.04, .015], [.04, .045], [0, .06]], 8)); const R = 22, W = 5, top = h - .12, b = K.nv; K.col(o.col || C.lilac); K.mat(M0.CLOTH, 0, o.variant || 0);
    for (let j = 0; j <= R; j++) for (let i = 0; i <= W; i++) { K.setP(j / R * 255); V(.1 + cw * i / W, top - ch * j / R, 0, 0, 0, 1, i / W, j / R); } for (let j = 0; j < R; j++) for (let i = 0; i < W; i++) { const a = b + j * (W + 1) + i; Q(a, a + 1, a + W + 2, a + W + 1); }
  }));
};
Object.assign(D, { dou, arm, fan, bx, tint, lat, along, tileFace, headPr, drumP });
