// 86-g2-gear-sabre-pole.js — 裝備圖像：刀 24、長兵 26、eq_wp_01、eq_wp_12（docs/modules/gearicons.md）
// One painter per base. Shared tools first: dao (one edge), head (two edges and a ridge), pole, dragon and small fittings.
const XX = window.XX; if (!XX || !XX.gearIcons) return;
const GI = XX.gearIcons, RED = '#c2271f';
/** def with the materials and grade at hand and a ground shadow already laid. */
const wrap = f => (g, K, o) => { K.shadow(49, 94, 29, 4.4, .34); f(g, K, o, o.mat, o.g); }, def = (c, n, f, q) => GI.def(c, n, wrap(f), q), defFixed = (n, f, q) => GI.defFixed(n, wrap(f), q);

// ===== shared tools =====
const segs = L => typeof L[0][0] === 'number' ? [L] : L;
/** Points on the canvas of a line made of smooth parts; parts meet in sharp corners. */
const trace = (K, A, L) => [].concat(...segs(L).map(s => s.length > 2 ? K.curve(A.map(s), s.length * 4) : A.map(s)));
const span = L => { const q = [].concat(...segs(L)).map(e => e[0]); return [Math.min(...q), Math.max(...q)]; };
const dull = (K, r, w) => w ? r.map(c => K.mix(c, r[2], .3)) : r;
/** Surface of a blade inside the clip: folded steel, rust, glints. */
function skin(K, o, A, u0, u1, w, r, q) {
  const g = K.g, G = o.g, al = K.al;
  if (G >= 2 && q.damask !== 0) { g.strokeStyle = al(r[4], .2); g.lineWidth = .55; g.beginPath(); for (let u = u0 + 2; u < u1; u += K.rr(1.8, 3.2)) { const s = K.rr(-2.6, 2.6), a = A.p(u, -w), b = A.p(u + s + 2, -w * .3), c = A.p(u - s, w * .3), d = A.p(u + 2, w); g.moveTo(a[0], a[1]); g.bezierCurveTo(b[0], b[1], c[0], c[1], d[0], d[1]); } g.stroke(); }
  if (o.mat.worn && q.rust !== 0) for (let i = 0; i < 9; i++) { const e = A.p(K.rr(u0, u1), K.rr(-w, w)); if (i < 5) K.soft(e[0], e[1], K.rr(3, 7), i % 2 ? '#8a4a26' : '#2c2624', .42); else { const f = A.p(K.rr(u0, u1), K.rr(-w, w)); K.line(K.poly([e, [e[0] + (f[0] - e[0]) * .12, e[1] + (f[1] - e[1]) * .12]], true), al(i % 2 ? r[4] : r[0], .5), .5); } }
}
const glint = (K, o, A, L, u0, u1, w) => { if (!o.mat.worn) for (const t of L) { const u = u0 + (u1 - u0) * t; K.fill(A.poly([[u + 1, -w], [u + w * .6, -w], [u - w * .5, w], [u - w * 1, w]]), K.al('#ffffff', .24 + .07 * o.g)); } };
/**
 * Single-edged blade. sp, ed: back and edge, root to point ([u, v] lists, or lists of lists with sharp corners between); they need not end together.
 * o: bw (ground edge), r (ramp), fu (fuller lines [[u, v]…], width), in(P), orn (scrolls at the root from 地), glint, damask, rust, light.
 */
function dao(K, o, A, q) {
  const g = K.g, G = o.g, al = K.al, sp = trace(K, A, q.sp), ed = trace(K, A, q.ed), P = K.poly(sp.concat(ed.slice().reverse())), [u0, u1] = span(segs(q.sp).concat(segs(q.ed))), vs = [].concat(...segs(q.sp), ...segs(q.ed)).map(e => e[1]), w = Math.max(...vs.map(Math.abs)), r = K.ramp(q.r || o.mat.blade), k = dull(K, r, o.mat.worn), bw = q.bw || w * .3, E = K.poly(ed, true);
  K.fill(P, A.along(u0, u1, 0, k[2], .13, k[3], .3, k[4], .4, k[3], .54, k[2], .66, k[2], .84, k[3], 1, k[4])); g.save(); g.clip(P);
  K.fill(P, A.across((u0 + u1) / 2, w, 0, al(k[3], .7), .3, al(k[3], .05), .52, al(k[1], .25), 1, al(k[1], .75))); skin(K, o, A, u0, u1, w, r, q); if (q.in) { g.save(); q.in(P, r); g.restore(); }
  for (const f of q.fu || []) { const F = f.length > 2 && typeof f[f.length - 1] === 'number' ? f.slice(0, -1) : f, lw = typeof f[f.length - 1] === 'number' ? f[f.length - 1] : 1.8, L = A.line(F); K.line(L, r[1], lw); K.line(L, al(r[0], .55), lw * .5); K.line(A.line(F.map(e => [e[0], e[1] + lw * .55])), al(r[4], .8), lw * .35); if (G >= 3 && q.light !== 0) K.beam(L, q.light || o.el.glow, lw * .42); }
  if (q.edge !== 0) { K.line(E, al(r[0], .65), bw * 2 + 1.7, 'butt'); K.line(E, A.along(u0, u1, 0, k[3], .22, k[4], .46, k[3], .6, k[2], .78, k[4], 1, k[4]), bw * 2, 'butt'); K.line(E, al(r[4], .9), 1.6); }
  glint(K, o, A, q.glint || [.44, .8], u0, u1, w); if (G >= 3 && q.orn) orn(K, o, A, ...q.orn);
  g.translate(.7, .8); K.line(K.poly(sp, true), al(r[4], o.mat.worn ? .5 : .95), 1.3); g.translate(-.7, -.8); g.restore();
  if (o.mat.worn && q.nicks !== 0) { g.save(); g.globalCompositeOperation = 'destination-out'; for (const t of [.35, .56, .72]) { const e = ed[Math.round(t * (ed.length - 1))]; g.beginPath(); g.arc(e[0] + .5, e[1] + .5, 1.3, 0, 7); g.fill(); } g.restore(); }
  K.line(P, al(r[0], .85), .9); return P;
}
/** Two-edged head from its right half, root to point. Light left face, dark right face, ground edges, ridge. o: bw, r, fu [u0, u1, w], in, orn, dark (keep the right face light 0–1). */
function head(K, o, A, half, q) {
  q = q || {}; const g = K.g, G = o.g, al = K.al, R = trace(K, A, half), L = trace(K, A, segs(half).map(s => s.map(e => [e[0], -e[1]]))), [u0, u1] = span(half), w = Math.max(...[].concat(...segs(half)).map(e => e[1])), P = K.poly(L.concat(R.slice().reverse())), r = K.ramp(q.r || o.mat.blade), k = dull(K, r, o.mat.worn), bw = q.bw || w * .26, ax = [...Array(q.wavy ? 33 : 2)].map((_, i, a) => [u0 - 2 + (u1 - u0 + 4) * i / (a.length - 1), 0]), mid = A.poly(ax.concat(ax.map(e => [e[0], w + 3]).reverse()));
  K.fill(P, A.along(u0, u1, 0, k[2], .16, k[3], .34, k[4], .46, k[3], .62, k[2], .8, k[3], 1, k[4])); g.save(); g.clip(P); K.fill(mid, A.along(u0, u1, 0, r[0], .2, k[1], .42, r[0], .6, k[1], .8, k[2], 1, k[2])); skin(K, o, A, u0, u1, w, r, q); if (q.in) { g.save(); q.in(P, r); g.restore(); }
  for (const [e, a, b] of [[L, k[3], k[4]], [R, k[2], k[3]]]) { const E = K.poly(e, true); K.line(E, al(r[0], .5), bw * 2 + 1.3, 'butt'); K.line(E, A.along(u0, u1, 0, a, .35, b, .6, a, 1, r[4]), bw * 2, 'butt'); K.line(E, al(r[4], .85), 1.2); }
  if (q.fu) { const F = A.line([[q.fu[0], 0], [q.fu[1], 0]]); K.line(F, r[0], q.fu[2] * 2); K.line(A.line([[q.fu[0], q.fu[2] * .9], [q.fu[1], q.fu[2] * .9]]), al(r[4], .8), .6); if (G >= 3) K.beam(F, q.light || o.el.glow, q.fu[2] * .8); } if (q.ridge !== 0) K.line(q.wavy ? A.line(ax) : A.line([[q.fu ? q.fu[1] : u0, 0], [u1, 0]]), al(r[4], .9), .9);
  glint(K, o, A, q.glint || [.5], u0, u1, w); if (G >= 3 && q.orn) orn(K, o, A, ...q.orn); g.restore(); K.line(P, al(r[0], .85), .9); return P;
}
/** Gold scrolls in a row: from u, count, size, distance from the middle. */
const orn = (K, o, A, u, n, s, v, one) => { for (let i = 0; i < n; i++) for (const f of one ? [one] : [-1, 1]) A.at(u + i * s * .85, (v || 0) * (one || f) * (one ? one : 1), f * 14, 1, () => K.scroll(0, 0, s * (1 - i * .08), 0, o.mat.trim, s * .1, f)); };
const stud = (K, o, A, u, v, r, c, rp) => { const p = A.p(u, v); K.stud(p[0], p[1], r, c || o.mat.gem, rp); };
/** Round shaft: wood for 凡 黃, lacquer above; a, b = two colours along it when b is given. */
const pole = (K, o, A, u0, u1, w0, w1, c, q) => K.bar(A, u0, u1, w0, w1, c || ['#a67c4c', '#a8703c', '#6a3628', '#5c1c24', '#4a2028'][o.g], Object.assign({ grain: o.g < 2 ? 'wood' : 'lacquer' }, q));
const collars = (K, A, L, w, h, r, n) => { for (const u of L) K.collar(A, u, w, h, r, { n: n || 2 }); };
const pommel = (K, A, u, r) => K.guard(A, u, [[-3.8, 0], [-3.4, 4.2], [.8, 5.3], [3, 4], [3, 0]], r);
/** Disc guard seen edge-on. */
const disc = (K, o, A, u, w, h, r) => K.guard(A, u, [[-h, 0], [-h * 1.1, w * .7], [-h * .5, w], [h * .5, w], [h * 1.1, w * .7], [h, 0]], r || o.mat.trim, { bevel: 2 });
/** Outline of points around the axis, sharp. */
const mpoly = (K, A, L, r, q) => { const p = K.poly(trace(K, A, L)); K.metal(p, r, q); return p; };
const i2 = (K, c) => K.lit(c, .15);
/** Silk ends flying from a point, offsets in L. */
const sash = (K, x, y, c, L) => L.forEach((e, i) => K.ribbon([[x, y]].concat(e.map(v => [x + v[0], y + v[1]])), t => 4.6 + 3.4 * t, i ? K.shade(c, .16) : c, { turns: 3, ph: i * 2 }));
/** Dragon head in profile, snout to +x, about 44 units long at s = 1. c hide, h horn and brow metal, m mane. */
function dragon(K, x, y, rot, s, c, h, m, q) {
  q = q || {}; const g = K.g; K.at(x, y, rot, s, () => {
    K.locks([[-15, 9], [-19, 0], [-13, -10]], 7, t => 15 + 5 * Math.sin(t * 9), 6, t => -118 + 62 * t, m, { bend: 26 }); K.tube([[-5, -10], [-13, -17], [-24, -18], [-30, -24]], 5.6, 1, h); K.tube([[-9, -8], [-15, -10], [-21, -9]], 3.4, .8, h);
    if (q.mouth !== 0) K.fill(K.P('M0 -4 L20 -4 L18 6 L2 7Z'), '#4a0e14'); if (q.tongue) K.tube([[4, 3], [12, 2], [19, -1]], 3, .8, '#d83a34');
    K.solid(K.P('M-16 0 C-8 2 -2 3 4 4.6 C9 6.4 14 6 20 3.4 C22 8 17 12.6 9 12.6 C1 13.4 -9 14 -16 10Z'), K.shade(c, .12), { bevel: 3 }); for (const e of [17, 12.6]) K.fill(K.P(`M${e - 1.4} 5.6 L${e + .6} -.4 L${e + 1.8} 5Z`), '#fff4dc');
    const up = K.P('M-18 9 C-21 -1 -17 -11 -8 -13 C-3 -14 1 -13 4 -10 C8 -8.6 12 -9 15 -11.4 C20 -14 26 -10 25 -5 C24 -1.6 21 -1.6 18 -1.2 C12 -1 7 0 3.6 4 C-2 7 -10 4 -18 9Z'); K.solid(up, c, { bevel: 3.6, in() { K.clip(K.P('M-20 12 L-20 -14 L-2 -14 L-4 8Z'), () => K.scales([-21, -13, -2, 10], 5, c)); } });
    for (const e of [[21.6, 5], [16.6, 3.6], [12, 3.2]]) K.fill(K.P(`M${e[0] - 1.5} -2 L${e[0] + .2} ${-2 + e[1]} L${e[0] + 1.5} -2Z`), '#fff4dc'); K.fill(K.ell(21.4, -7, 1.5, 1), '#2a0e12'); K.solid(K.P('M-6 -7 C-2 -12 5 -12 9 -8 C4 -8.6 0 -7 -3 -4Z'), h, { bevel: 1.2, mat: 'metal' }); K.eye(2.4, -5.4, 2.5, q.eye || '#ffd23c', { rot: 8, slit: 1 });
    if (q.whisker !== 0) K.tube([[21, -10], [28, -14], [27, -21], [21, -22]], 1.6, .5, h);
  });
}

// ===== 刀 =====
// 柴刀: firewood chopper, square blade with a forward beak, straw rope round a split-wood handle
def('sabre', '0:柴刀', (g, K, o, M, G) => {
  const A = K.axis(11, 91, 86, 16); const e = A.p(3, 0);
  K.rope([[e[0], e[1]], [e[0] + 9, e[1] - 1], [e[0] + 14, e[1] - 9], [e[0] + 7, e[1] - 12], [e[0] + 3, e[1] - 5]], 2, '#b89a64');
  pole(K, o, A, 1, 42, 5, 4.2, M.wood, { grain: 'wood', w: t => .9 + .22 * Math.pow(1 - t, 4) - .1 * Math.sin(t * 6) });
  dao(K, o, A, { sp: [[[41, -4], [47, -10]], [[47, -10], [72, -12], [92, -12]], [[92, -12], [104, -9], [108, 3], [104, 15], [97, 26]]], ed: [[[41, 4], [47, 9]], [[47, 9], [68, 9], [82, 10], [90, 16], [97, 26]]], bw: 4.6, fu: [[[50, -6], [94, -6], 1.4]], orn: [54, 3, 8, 0], glint: [.62] });
  K.collar(A, 36, 5.6, 7, M.trim, { n: 2 }); for (let u = 12; u < 28; u += 3.1) K.rope(A.map([[u, -5], [u + 1.4, 0], [u, 5]]), 2.6, o.g ? M.cord : '#a88a58'); if (o.g > 1) stud(K, o, A, 52, -1, 2.4);
}, { fx: [[76, 32, 18], [26, 70, 14]] });

// 樸刀: soldier's half-pole, broad cleaving blade on a two-hand shaft
def('sabre', '1:樸刀', (g, K, o, M, G) => {
  const A = K.axis(6, 95, 93, 9), P = A.p(2, 0); sash(K, P[0] + 1, P[1] - 2, M.dye('#3c6a8a'), [[[10, 0], [18, -5], [28, -1]]]);
  pole(K, o, A, 3, 58, 3.7, 3.5); K.grip(A, 22, 46, 4, { kind: 'leather' }); K.collar(A, 47, 4.4, 3, M.trim); K.ring(P[0], P[1], 4.6, 4.6, 0, 2.4, M.trim[2]);
  dao(K, o, A, { sp: [[[59, -5], [80, -6.4], [104, -6.6]], [[104, -6.6], [109, -3], [116, 0], [122, 6]]], ed: [[59, 5], [72, 8], [92, 13.6], [106, 15.4], [116, 12.6], [122, 6]], bw: 4.4, fu: [[[62, -2.6], [100, -2.6], 1.7]], orn: [66, 3, 7.4, 2, 1], glint: [.4, .7] });
  K.bar(A, 53, 58, 4.4, 5.4, M.trim); disc(K, o, A, 59, 9.4, 1.7); if (o.g > 1) stud(K, o, A, 59, 0, 2.4);
}, { fit: .95, dy: -1, fx: [[76, 28, 18], [28, 72, 14]] });

// 雁翎刀: straight back, the point lifted like a goose quill; a wing feather tied at the guard
def('sabre', '2:雁翎刀', (g, K, o, M, G) => {
  const A = K.axis(10, 90, 91, 10, -5), q = A.p(22, 2);
  K.feather(q[0], q[1], 118, 34, 12, o.g ? '#e6e4e0' : '#c8c0b0', { tip: '#6a6a74' }); K.feather(q[0] - 1, q[1] + 2, 146, 24, 9, o.g ? '#d6d4d2' : '#b4aa9a', { tip: '#54545e' });
  dao(K, o, A, { sp: [[[30, -5], [60, -5.4], [88, -5]], [[88, -5], [93, -3], [114, -2]]], ed: [[30, 5.4], [60, 5.8], [92, 7], [105, 4.6], [114, -2]], bw: 2.7, fu: [[[32, -2.2], [86, -2.2], 1.6]], glint: [.36, .74], orn: [36, 3, 5.6, 1, 1] });
  K.grip(A, 6, 27, 3.7); K.guard(A, 28, [[-2, 0], [-1.6, 6], [.4, 10.6], [2.4, 10], [2.2, 5], [2.4, 0]], M.trim); K.collar(A, 30, 5.6, 4.6, M.trim); pommel(K, A, 4, M.trim); if (o.g > 1) stud(K, o, A, 28.4, 0, 2.3);
}, { fx: [[76, 26, 17], [32, 66, 14]] });

// 柳葉刀: the whole blade one willow leaf, S guard with a knuckle bow, green silk
def('sabre', '3:柳葉刀', (g, K, o, M, G) => {
  const A = K.axis(17, 88, 78, 8, -20), P = A.p(5, 0), green = M.dye('#4f8a4a');
  sash(K, P[0], P[1], green, [[[13, 1], [21, -5], [33, 0]], [[8, 5], [18, 4], [25, 8]]]);
  dao(K, o, A, { sp: [[29, -3], [46, -6], [66, -7], [84, -5], [100, 0]], ed: [[29, 3.4], [42, 6.4], [60, 9.6], [76, 9.6], [90, 6], [100, 0]], bw: 3.4, fu: [[[33, -1.6], [62, -1.8], [88, -.4], 1.5]], in(P, r) { for (let u = 38; u < 86; u += 7) K.line(A.line([[u, -1.6], [u + 4, 1.4], [u + 9, 3.4]]), K.al(r[1], .5), .7); }, orn: [36, 2, 6, 2, 1] });
  K.tube(A.map([[27, 5], [22, 12], [12, 12], [4, 5]]), 2.6, 2.4, M.trim[2]); K.grip(A, 6, 25, 3.5); K.guard(A, 27, [[-2, 0], [-2.2, 5], [-1.2, 9], [2, 9], [2.2, 4], [2.4, 0]], M.trim); K.tube(A.map([[27, -7], [29, -12], [33, -11.6]]), 3.4, 2, M.trim[2]); K.stud(P[0], P[1], 3.4, o.g > 1 ? M.gem : M.trim[2], null); if (o.g > 1) stud(K, o, A, 27.3, 0, 2.2);
}, { fit: .94, dy: 2, fx: [[72, 24, 17], [34, 66, 14]] });

// 鬼頭刀: executioner's weight, notched back running to a horn, a carved ghost's head for a pommel
def('sabre', '4:鬼頭刀', (g, K, o, M, G) => {
  const A = K.axis(18, 83, 89, 9), P = A.p(1, 0), bone = ['#9a8a70', '#b88a3c', '#c8ccd4', '#e0a83a', '#e8b84a'][G];
  dao(K, o, A, { sp: [[[30, -5], [58, -7]], [[58, -7], [61, -3.4], [64, -7.4]], [[64, -7.4], [84, -10], [104, -17]], [[104, -17], [99, -6], [100, 4], [106, 13]]], ed: [[30, 6], [52, 8], [78, 14.6], [106, 13]], bw: 5, fu: [[[34, -2.4], [80, -3], 1.8]], glint: [.4, .72], orn: [40, 3, 8, 2, 1] });
  K.grip(A, 12, 28, 4.2, { kind: 'cross', c: G ? '#7a2420' : '#6a4a38' }); disc(K, o, A, 29, 10, 2);
  for (const s of [-1, 1]) K.tube([[P[0] + s * 6, P[1] - 6], [P[0] + s * 12, P[1] - 9], [P[0] + s * 12.6, P[1] - 16]], 5, .8, K.lit(bone, .2));
  K.solid(K.P(`M${P[0]} ${P[1] - 11} C${P[0] + 11} ${P[1] - 11} ${P[0] + 13} ${P[1] - 1} ${P[0] + 9} ${P[1] + 4} L${P[0] + 6} ${P[1] + 11} L${P[0] - 6} ${P[1] + 11} L${P[0] - 9} ${P[1] + 4} C${P[0] - 13} ${P[1] - 1} ${P[0] - 11} ${P[1] - 11} ${P[0]} ${P[1] - 11}Z`), bone, { bevel: 4, mat: G ? 'metal' : '' });
  for (const s of [-1, 1]) { const X = v => P[0] + s * v; K.fill(K.P(`M${X(1.6)} ${P[1] - .6} L${X(8.4)} ${P[1] - 5} Q${X(8.6)} ${P[1] + 1.6} ${X(4.4)} ${P[1] + 2}Z`), '#1c0e12'); K.fill(K.ell(X(5.4), P[1] - 1, 1.6), G > 1 ? o.el.light : '#d8402a'); K.solid(K.P(`M${X(.8)} ${P[1] - 3} L${X(9)} ${P[1] - 8.6} L${X(9.6)} ${P[1] - 5.4} L${X(1.6)} ${P[1] - .4}Z`), bone, { bevel: 1 }); }
  K.fill(K.P(`M${P[0] - 6} ${P[1] + 5} L${P[0] + 6} ${P[1] + 5} L${P[0] + 4.4} ${P[1] + 10} L${P[0] - 4.4} ${P[1] + 10}Z`), '#1c0e12'); for (const x of [-4.6, -1.6, 1.6, 4.6]) K.fill(K.P(`M${P[0] + x - 1.4} ${P[1] + 4.8} L${P[0] + x} ${P[1] + (Math.abs(x) > 3 ? 11.6 : 8)} L${P[0] + x + 1.4} ${P[1] + 4.8}Z`), '#fff2d8');
}, { fit: .92, dy: 2, fx: [[76, 30, 20], [36, 62, 14]] });

// 九環刀: nine loose rings through the back of a wide, late-swelling blade
def('sabre', '5:九環刀', (g, K, o, M, G) => {
  const A = K.axis(12, 90, 88, 12), P = A.p(2, 0), sp = u => -5.4 - 3 * Math.pow((u - 30) / 70, 2), U = [...Array(9)].map((_, i) => 35 + i * 7.6), ring = f => { for (const u of U) { const q = A.p(u, sp(u) - 1); K.ring(q[0], q[1], 2.9, 3.6, 45, 1.7, G ? M.trim[2] : '#a89c88', f); } }, red = M.dye(RED);
  sash(K, P[0], P[1], red, [[[-3, -11], [2, -22], [-4, -33]], [[12, 2], [21, -4], [33, 1]]]); ring('back');
  dao(K, o, A, { sp: [[[29, sp(29)], [64, sp(64)], [98, sp(98)]], [[98, sp(98)], [101, -2], [111, -1]]], ed: [[29, 5.6], [54, 7], [80, 14], [96, 15], [105, 9], [111, -1]], bw: 4.6, fu: [[[33, -1], [84, -2], 1.6]], orn: [40, 3, 8, 3, 1] });
  for (const u of U) { const q = A.p(u, sp(u) + 2); K.fill(K.ell(q[0], q[1], .9), '#17141a'); } ring('front');
  K.grip(A, 7, 26, 3.8); disc(K, o, A, 28, 10.6, 2.2); K.ring(P[0], P[1], 5.2, 5.2, 0, 2.9, M.trim[2]); if (G > 1) stud(K, o, A, 28, 0, 2.6);
}, { fx: [[80, 34, 18], [40, 78, 14]] });

// 斬馬刀: long two-hand hilt, slab of a blade cut off like a chisel
def('sabre', '6:斬馬刀', (g, K, o, M, G) => {
  const A = K.axis(5, 97, 95, 6), P = A.p(5, 0); K.tuft(P[0], P[1], 98, 19, 6, o.g ? '#3a2a2a' : '#6a5444', { spread: 22, n: 34, grav: .1 });
  dao(K, o, A, { sp: [[[47, -8], [116, -8.6]], [[116, -8.6], [126, 8.6]]], ed: [[47, 8], [126, 8.6]], bw: 3.6, fu: [[[50, -4.6], [112, -4.8], 1.7], [[50, -.6], [114, -.8], 1.7]], glint: [.3, .62], orn: [56, 3, 6, 2, 1] });
  K.grip(A, 6, 24, 3.8, { kind: 'cross' }); K.grip(A, 27, 43, 3.9, { kind: 'cross' }); collars(K, A, [23.4, 4], 4.6, 4, M.trim, 1);
  mpoly(K, A, [[[43, -11]], [[47, -12.6], [47, 12.6]], [[43, 11]]], M.trim, { bevel: 2 }); K.collar(A, 47, 8.4, 5, M.trim, { n: 2 }); if (o.g > 1) for (const v of [-7, 0, 7]) stud(K, o, A, 45.2, v, v ? 1.4 : 2.2);
}, { fit: .91, dx: .5, dy: -3, fx: [[72, 32, 18], [26, 74, 13]] });

// 苗刀: a rice shoot, long, slim and curved, lying over its black scabbard
def('sabre', '7:苗刀', (g, K, o, M, G) => {
  const B = K.axis(12, 22, 90, 82, 12), A = K.axis(9, 91, 84, 9, -20), lac = M.dye('#2a2a38');
  K.bar(B, 2, 96, 4.4, 3.4, lac, { grain: 'lacquer' }); K.collar(B, 0, 5, 6, M.trim); K.collar(B, 26, 4.8, 4, M.trim, { n: 2 }); K.bar(B, 86, 98, 3.9, 3, M.trim); const q = B.p(28, 4); K.line(K.P(`M${q[0]} ${q[1]} q-1 8 4 11 M${q[0]} ${q[1]} q5 5 3 13`), M.cord, 1.8);
  dao(K, o, A, { sp: [[[36, -3.7], [66, -4], [100, -3.4]], [[100, -3.4], [112, 0]]], ed: [[36, 3.8], [66, 4.2], [96, 4.6], [106, 3.4], [112, 0]], bw: 2.2, fu: [[[46, -1.4], [70, -1.6], [96, -1.2], 1.3]], glint: [.35, .72] });
  K.bar(A, 34, 44, 4.6, 4.2, M.trim2); K.grip(A, 3, 31, 3.5, { kind: 'cross' }); disc(K, o, A, 33, 8.6, 1.8); K.collar(A, 1.6, 4.2, 4, M.trim); if (o.g > 1) stud(K, o, A, 33, 0, 2);
}, { fit: .94, dy: 3, fx: [[70, 22, 16], [28, 74, 13]] });

// 金背砍山刀: a ridge of golden peaks forged on the back of a mountain cleaver
def('sabre', '8:金背砍山刀', (g, K, o, M, G) => {
  const A = K.axis(12, 90, 88, 14), gold = K.ramp(['brass', 'brass', 'gold', 'gold', 'gold'][G]), P = A.p(3, 0); sash(K, P[0], P[1], M.dye('#c88a2a'), [[[12, 2], [21, -4], [33, 0]]]);
  dao(K, o, A, { sp: [[[31, -5], [104, -5]], [[104, -5], [110, 3]]], ed: [[31, 7], [52, 10], [80, 17], [98, 16.6], [110, 3]], bw: 5.2, glint: [.34, .68], orn: [40, 3, 8.6, 4, 1] });
  mpoly(K, A, [[[31, -1.5]], [[31, -7], [38, -8], [44, -13], [50, -8.4]], [[50, -8.4], [57, -12], [64, -19], [70, -11]], [[70, -11], [76, -13], [82, -17], [88, -10]], [[88, -10], [95, -11], [104, -7]], [[104, -7], [110, 3]], [[103, 0], [96, -2.4], [31, -1.5]]], gold, { bevel: 2.6, matte: !G, in(r) { for (const e of [[44, -13, 0], [64, -19, 0], [82, -17, 0]]) for (const s of [-1, 1]) K.line(A.line([[e[0], e[1] + 2], [e[0] + s * 3, e[1] + 8], [e[0] + s * 5, e[1] + 14]]), K.al(s < 0 ? r[4] : r[0], .6), 1); } });
  K.grip(A, 8, 27, 4.1); disc(K, o, A, 29, 10.6, 2.2, gold); K.ball(P[0], P[1], 4.6, gold[2], { gloss: .8 }); if (G > 1) { stud(K, o, A, 29, 0, 2.6, null, gold); stud(K, o, A, 64, -11.6, 2.2, null, gold); }
}, { fx: [[78, 36, 18], [36, 76, 14]] });

// 紫金八卦刀: ox-tail blade of purple gold, trigrams let into it, an eight-sided taiji guard
def('sabre', '9:紫金八卦刀', (g, K, o, M, G) => {
  const A = K.axis(9, 92, 90, 12, -10), pur = K.tint(M.blade, '#8a4a9c', .5), gold = K.ramp(G < 1 ? 'brass' : 'gold');
  dao(K, o, A, { r: pur, sp: [[[36, -5], [66, -6], [88, -8]], [[88, -8], [94, -4], [113, -9]]], ed: [[36, 6], [60, 8], [84, 14.6], [100, 11], [113, -9]], bw: 4, damask: 0, glint: [.9], in() {
    [[1, 1, 1], [0, 1, 0], [1, 0, 1], [0, 0, 1]].forEach((t, i) => { const u = 49 + i * 11.4, h = 3.1 + i * .55, c = -.4 + i * .3; t.forEach((s, j) => { for (const e of s ? [[-h, h]] : [[-h, -.8], [.8, h]]) K.relief(A.poly([[u + j * 2.9, c + e[0]], [u + j * 2.9, c + e[1]]], true), gold, 1.5); }); }); } });
  K.grip(A, 5, 24, 3.7, { c: G ? '#4a2458' : null }); const C = A.p(31, 0), oct = r => K.poly([...Array(8)].map((_, i) => { const a = (i + .5) * Math.PI / 4; return [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r]; })); K.metal(oct(12.4), gold, { bevel: 2.6 }); K.metal(oct(9.4), pur, { bevel: 1.4 });
  const T = (r, a, b) => { K.fill(K.ell(C[0], C[1], r), a); K.fill(K.P(`M${C[0]} ${C[1] - r} A${r} ${r} 0 0 1 ${C[0]} ${C[1] + r} A${r / 2} ${r / 2} 0 0 1 ${C[0]} ${C[1]} A${r / 2} ${r / 2} 0 0 0 ${C[0]} ${C[1] - r}Z`), b); K.fill(K.ell(C[0], C[1] - r / 2, r * .17), b); K.fill(K.ell(C[0], C[1] + r / 2, r * .17), a); K.line(K.ell(C[0], C[1], r), gold[1], .9); }; T(6.6, '#f4ecdc', '#2a1836'); K.soft(C[0] - 2, C[1] - 3, 5, '#ffffff', .5);
  pommel(K, A, 3, gold);
}, { fit: .95, dy: 1.5, fx: [[80, 34, 18], [46, 80, 13]] });

// 斷水刀: breakers curl along the back, a slot is cut right through the blade
def('sabre', '10:斷水刀', (g, K, o, M, G) => {
  const A = K.axis(12, 90, 88, 12, -7), r = K.tint(M.blade, '#4a90b8', .3), P = A.p(3, 0); const crest = (u, h, k) => [[[u, -4], [u + 7 * k, -6], [u + 13 * k, -4 - h * .85], [u + 20 * k, -5 - h], [u + 26 * k, -4 - h * .5], [u + 24 * k, -4 - h * .28]], [[u + 24 * k, -4 - h * .28], [u + 21 * k, -4 - h * .62], [u + 17.5 * k, -4 - h * .4], [u + 19 * k, -5], [u + 25 * k, -4]]];
  dao(K, o, A, { r, sp: [[[31, -4], [40, -4]], ...crest(40, 11, 1), ...crest(65, 13, 1.1), [[92.5, -4], [100, -3], [110, 1]]], ed: [[31, 6], [54, 8], [80, 11], [98, 8.6], [110, 1]], bw: 3.6, glint: [.3, .7], damask: 0, in() { for (const [u, h] of [[40, 11], [65, 13]]) for (const d of [3, 6]) K.line(A.line([[u + d + 1, -3 + d * .5], [u + 10 + d * .5, -4 - h * .45 + d], [u + 17, -4 - h + d * 1.1]]), K.al(d < 4 ? '#ffffff' : r[1], .6), 1.1); } });
  g.save(); g.globalCompositeOperation = 'destination-out'; const S = A.sym([[44, 0], [47, 1.7], [80, 1.7], [84, 0]]); g.fill(S); g.restore(); K.line(S, r[0], .9); if (G > 1) K.line(A.line([[47, 0], [80, 0]]), K.al(o.el.light, .8), 1);
  K.grip(A, 8, 27, 3.7, { c: G ? '#2a4a6a' : null }); K.guard(A, 29, [[-2, 0], [-3.6, 5], [-2, 10], [2.4, 12], [4, 9], [1.6, 7], [2.4, 0]], M.trim); K.ball(P[0], P[1], 4.6, G > 1 ? M.gem : '#7a9aa8', { gloss: 1, sss: '#bfe8ff' }); K.collar(A, 6, 4.6, 3, M.trim); if (G > 1) stud(K, o, A, 29, 0, 2.4);
}, { fx: [[72, 36, 18], [30, 74, 14]] });

// 霜月刀: pale sabre rising out of a crescent-moon guard; hoarfrost has grown one cluster of crystals along the root
def('sabre', '11:霜月刀', (g, K, o, M, G) => {
  const A = K.axis(9, 92, 86, 13), r = K.tint(G ? M.blade : 'steel', '#a8dcf0', .4), P = A.p(3, 0), moon = K.ramp(['iron', 'silver', 'silver', 'silver', 'gold'][G]);
  if (G) K.pendant(P[0], P[1] - 1, 12, { s: .7, sway: 6, c: M.dye('#7ab4cc') });
  for (const [u, a, l, w] of [[62, -40, 15, 3.4], [44, -62, 19, 4], [52, -34, 25, 5]]) A.at(u, 0, a, 1, () => K.gem([[-w, 2], [-w * 1.1, -l * .66], [0, -l], [w * 1.1, -l * .66], [w, 2]], '#b4e4f8', { table: .3 }));
  dao(K, o, A, { r, sp: [[36, -5.6], [62, -7.6], [86, -10], [109, -17]], ed: [[36, 6], [60, 7.6], [82, 5.6], [98, -2.6], [109, -17]], bw: 3.4, glint: [.42, .8], fu: [[[40, -1.6], [64, -3], [88, -5.6], 1.8]] });
  K.clip(A.blob([[34, -7], [66, -9], [58, -2], [62, 3], [48, 4], [50, 8], [34, 8]]), () => { K.fill(A.poly([[30, -12], [70, -12], [70, 12], [30, 12]]), A.along(36, 66, 0, 'rgba(255,255,255,.95)', 1, 'rgba(214,242,255,.35)')); });
  K.grip(A, 7, 27, 3.8, { c: G ? '#46708c' : null }); mpoly(K, A, [[[52, -21], [35, -17], [25, -7], [24, 3], [29, 12], [40, 18]], [[40, 18], [35, 9], [34, 1], [38, -9], [52, -21]]], moon, { bevel: 2.6 }); if (G > 1) stud(K, o, A, 29.4, 1, 2.8, null, moon); K.ball(P[0], P[1], 4, moon[2], { gloss: 1 });
}, { fit: .95, dy: -1, fx: [[82, 40, 13], [28, 66, 11]] });

// 修羅刀: black blade with four hooked flames, an eye open in the guard, horns for quillons
def('sabre', '12:修羅刀', (g, K, o, M, G) => {
  const A = K.axis(12, 90, 88, 14, -10), r = ['#08040a', '#1a0e18', '#34202c', '#6c4450', '#e8b8b4'], glow = o.els[0] ? o.el.glow : '#e0402c', P = A.p(3, 0); const barb = (u, h) => [[[u, -4], [u + 5, -5 - h * .3], [u + 6, -4 - h]], [[u + 6, -4 - h], [u + 11, -5 - h * .5], [u + 15, -4]]];
  dao(K, o, A, { r, sp: [[[32, -4], [40, -4]], ...barb(40, 9), ...barb(55, 12), ...barb(70, 10), [[85, -4], [90, -8], [92, -14]], [[92, -14], [98, -6], [112, -2]]], ed: [[[32, 5.6], [42, 8], [56, 7]], [[56, 7], [68, 13], [80, 9.6]], [[80, 9.6], [94, 12], [112, -2]]], bw: 2.6, damask: 0, glint: [.52], in() { K.line(A.line([[38, 0], [54, -1], [72, 2], [90, 0], [104, -2]]), K.al(glow, .4), 5); K.beam(A.line([[38, 0], [54, -1], [72, 2], [90, 0], [104, -2]]), glow, .9); for (const e of [[48, -8], [63, -10], [78, -8], [62, 7], [86, 7]]) K.beam(A.line([[e[0] - 4, 0], [e[0], e[1]]]), glow, .5); } });
  K.grip(A, 7, 25, 3.7, { c: '#3a1420' }); for (const s of [-1, 1]) K.tube(A.map([[30, s * 5], [27, s * 13], [32, s * 19], [41, s * 18]]), 6, .8, M.trim[2]);
  K.guard(A, 30, [[-6, 0], [-4, 5.4], [0, 8], [4, 5.4], [7, 0]], M.trim); const q = A.p(30.4, 0); K.eye(q[0], q[1], 4.4, G >= 4 ? '#ffd040' : '#e83020', { rot: -45, slit: 1 }); mpoly(K, A, [[-3, 0], [1, -4.4], [7, -3.6], [7, 3.6], [1, 4.4]], M.trim, { bevel: 1.8 });
}, { fx: [[74, 30, 20], [30, 66, 14]] });

// 破軍刀: a raked battle cleaver; the seven stars of the Dipper are nailed through the blade, 破軍 the last and largest
def('sabre', '13:破軍刀', (g, K, o, M, G) => {
  const A = K.axis(8, 93, 90, 10), P = A.p(3, 0), S = [[104, -4], [95, -1], [84, -1], [73, 0], [66, 4], [54, 3], [57, -4]]; K.ribbon([[P[0] + 1, P[1] - 1], [P[0] + 15, P[1] + 1], [P[0] + 28, P[1] - 7], [P[0] + 45, P[1] - 3]], t => 9 - 2 * t, M.dye(RED), { turns: 3, edge: M.trim[3] });
  dao(K, o, A, { sp: [[[37, -7], [74, -7]], [[74, -7], [78, -12]], [[78, -12], [114, -9]], [[114, -9], [109, 4], [98, 20]]], ed: [[[37, 7], [66, 7]], [[66, 7], [71, 11]], [[71, 11], [84, 13], [98, 20]]], bw: 4.2, glint: [.36, .72], in() { K.line(A.line([[42, -4], [72, -4]]), K.al('#101420', .6), 1.6); K.relief(K.poly(A.map(S), true), M.trim2, 1.2); } });
  S.forEach((e, i) => stud(K, o, A, e[0], e[1], i ? 1.7 : 3.1, i ? (G > 2 ? '#fff2c0' : M.trim[3]) : G > 1 ? M.gem : '#d0a040'));
  K.bar(A, 8, 30, 3.9, 3.9, M.leather, { in() { for (let u = 7; u < 32; u += 5) for (const s of [-1, 1]) K.line(A.line([[u - 3.6 * s, -4], [u + 3.6 * s, 4]]), i2(K, M.cord), 1.5); } }); mpoly(K, A, [[[31, -8], [34, -14], [38, -13]], [[38, -13], [37, 0], [38, 13]], [[38, 13], [34, 14], [31, 8]]], M.trim, { bevel: 2.4 }); K.ring(P[0], P[1], 5.6, 5.6, 0, 3, M.trim[2]);
}, { fx: [[80, 32, 19], [34, 72, 14]] });

// 冷月寶刀: broad scimitar carrying a full moon in its belly, eagle-beak hilt set with stones
def('sabre', '14:冷月寶刀', (g, K, o, M, G) => {
  const A = K.axis(8, 82, 95, 30, -32), r = K.tint(M.blade, '#a8c8ec', .3), sil = K.ramp(G > 2 ? 'gold' : 'silver');
  dao(K, o, A, { r, sp: [[[30, -4], [58, -6], [84, -9]], [[84, -9], [88, -4], [108, -1]]], ed: [[30, 6], [52, 10], [74, 18], [92, 14], [108, -1]], bw: 3.6, glint: [.3], orn: [36, 2, 7, 1, 1] });
  const C = A.p(74, 3); K.fill(K.ell(C[0], C[1], 9.6), r[1]); K.metal(K.ell(C[0], C[1], 9), sil, { bevel: 1.6 }); K.ball(C[0], C[1], 7.4, '#eaf2fb', { gloss: 0, sss: '#ffffff', in() { for (const e of [[-2, -1, 2.2], [2.4, 2, 2.8], [1.6, -3.4, 1.4], [-3, 3.6, 1.5]]) K.soft(C[0] + e[0], C[1] + e[1], e[2] * 1.5, '#8aa8cc', .75); } }); if (G > 1) K.glow(C[0], C[1], 26, '#d4e8ff', .5);
  K.bar(A, 6, 27, 4.4, 4, M.dye('#28406a'), { grain: 'lacquer', in() { K.relief(A.line([[8, -1.5], [13, 1.5], [18, -1.5], [23, 1.5], [27, -1]]), sil, 1); } }); for (const u of [10.5, 17, 23.4]) stud(K, o, A, u, 0, 1.9, G > 1 ? M.gem : '#6a8ab8', sil);
  const Q = A.p(5, 0); K.metal(K.P(`M${Q[0] + 4} ${Q[1] - 7} C${Q[0] - 4} ${Q[1] - 9} ${Q[0] - 7} ${Q[1] - 1} ${Q[0] - 4} ${Q[1] + 5} C${Q[0] - 2} ${Q[1] + 9} ${Q[0] + 4} ${Q[1] + 13} ${Q[0] + 9} ${Q[1] + 11} C${Q[0] + 5} ${Q[1] + 8} ${Q[0] + 5} ${Q[1] + 5} ${Q[0] + 7} ${Q[1] + 1}Z`), sil, { bevel: 2 }); K.fill(K.ell(Q[0] - .4, Q[1] - 1.6, 1.3), '#1a1420');
  K.guard(A, 28, [[-2, 0], [-3, 7], [-6, 12], [-2, 14], [2, 9], [2.6, 0]], sil);
}, { fit: .92, dy: 4, fx: [[72, 26, 18], [28, 66, 14]] });

// 血刀: thin crimson blade that writhes like a tongue, bandaged grip, no guard at all
def('sabre', '15:血刀', (g, K, o, M, G) => {
  const A = K.axis(12, 90, 86, 14), r = ['#26040a', '#6a0c16', '#b01c22', '#ee6a54', '#ffe0d0'], wav = u => 7.5 * Math.sin((u - 28) / 86 * Math.PI * 2.1), B = Object.assign({}, A), p0 = A.p;
  B.p = (u, v) => p0(u, v + wav(u)); B.map = L => L.map(e => B.p(e[0], e[1])); B.line = L => K.blob(B.map(L), true); B.poly = (L, op) => K.poly(B.map(L), op); const uu = [28, 40, 52, 64, 76, 88, 100], P = A.p(4, 0), rag = '#cfc0a4';
  K.ribbon([[P[0], P[1]], [P[0] + 10, P[1] - 1], [P[0] + 18, P[1] - 8], [P[0] + 28, P[1] - 4]], t => 4.6 - t, rag, { turns: 2 }); K.ribbon([[P[0], P[1]], [P[0] - 5, P[1] - 9], [P[0] + 1, P[1] - 18], [P[0] - 3, P[1] - 27]], t => 4.2 - t, K.shade(rag, .14), { turns: 2 });
  dao(K, o, B, { r, sp: [uu.map((u, i) => [u, -4.6 - (i > 1 && i < 5 ? 1.2 : 0)]).concat([[113, 1]])], ed: [uu.map((u, i) => [u, [4, 5, 6.4, 7.4, 8, 7, 4.4][i]]).concat([[113, 1]])], bw: 2.4, damask: 0, rust: 0, glint: [.5], fu: [[...uu.slice(0, 6).map(u => [u + 2, -1]), 1.7]], light: '#ff5a3c' });
  K.bar(A, 3, 32, 3.8, 4.2, rag, { in() { for (let u = 0; u < 36; u += 4.4) { K.line(A.line([[u - 2, -5], [u + 2.4, 5]]), K.al('#5a4a3c', .8), 1.1); K.line(A.line([[u - .8, -5], [u + 3.6, 5]]), K.al('#fff6e4', .6), .8); } const q = A.p(27, 1); K.soft(q[0], q[1], 7, '#8a1418', .6); } }); K.collar(A, 2, 4.6, 3, G ? M.trim : 'dark');
  for (const e of [[66, 12, 1.6], [84, 8.6, 1.9], [48, 14, 1.2]]) { const q = B.p(e[0], e[1]), s = e[2]; K.solid(K.P(`M${q[0]} ${q[1] - s * 2.6} C${q[0] + s * .4} ${q[1] - s} ${q[0] + s * 1.2} ${q[1]} ${q[0]} ${q[1] + s * 1.3} C${q[0] - s * 1.2} ${q[1]} ${q[0] - s * .4} ${q[1] - s} ${q[0]} ${q[1] - s * 2.6}Z`), '#c01c20', { bevel: 1, gloss: 1 }); }
}, { fx: [[72, 28, 18], [32, 66, 14]] });

// 鴛刀 and 鴦刀: a short pair, mirrored; the drake with crest and sail feather, the duck brown and plain with a knuckle guard
function duck(K, o, x, y, s, f, male) {
  const g = K.g, D = o.mat.dye; g.save(); g.translate(x, y); g.scale(s * f, s);                                  // beak to −x, crest over the nape
  const L = male ? [[6, -7, 104, 23, 9, '#2c6a56'], [8, -3, 122, 22, 8, '#6a3a78'], [8, 2, 142, 19, 7, '#b8562a'], [6, 6, 162, 15, 6, '#e8d8b8']] : [[7, -5, 108, 18, 8, '#8a6648'], [8, 0, 132, 15, 7, '#b08e6c']];
  for (const e of L) K.leaf(e[0] - 3, e[1], e[2], e[3], e[4], D(e[5]), { prof: 'lance', bend: 26, vein: 2 });
  K.solid(K.P('M-10 0 C-10 -6 -4 -9.6 2 -9.6 C9 -9.6 14 -5 13 2 C12 8 8 10.6 2 10 C-4 9.4 -9 6 -10 0Z'), D(male ? '#f0e4cc' : '#b08e6c'), { bevel: 3, in() { K.fill(K.P('M-11 -3 C-6 -7 2 -7 9 -4 L15 1 L15 -12 L-11 -12Z'), D(male ? '#2c6a56' : '#8a6648')); if (male) K.fill(K.P('M-11 -5 C-8 -9 -3 -10 2 -10 L2 -7.6 C-3 -7.6 -7 -6 -10 -3Z'), D('#c85a2a')); else { K.fill(K.P('M-10 4 C-4 5 3 7 10 5 L10 12 L-10 12Z'), D('#dccfba')); K.line(K.P('M-1 -2 C4 -3 8 -1 13 3'), '#fff8ea', 1.5); } } });
  if (male) for (const e of [[-5, 3.6, 176, 9], [-2, 3.4, 158, 11], [1, 2.6, 142, 12], [4, 1, 126, 11]]) K.leaf(e[0], e[1], e[2], e[3], 4, D('#c8602a'), { prof: 'lance', vein: 0, line: .7 });
  K.solid(K.P('M-8.6 -3.6 C-11 -2.4 -14 -1.6 -17 -1.4 C-20.4 -1 -20.6 3.6 -17.4 3.8 C-13 4.6 -11 4.4 -8.6 4Z'), D(male ? '#d23a2c' : '#c08a4a'), { bevel: 1.6, gloss: .8 }); K.line(K.P('M-18.6 1.8 C-15 2.2 -12 1.6 -9.4 1'), '#2a1414', .7); if (!male) K.fill(K.ell(-4, -1.6, 2.5), '#fff8ea'); K.ball(-4, -1.6, 1.5, '#241410', { gloss: 1 }); g.restore();
}
// 鴛刀: the drake: his orange sail feather is the guard, his crested head the pommel
def('sabre', '16:鴛刀', (g, K, o, M, G) => {
  const A = K.axis(20, 82, 88, 14, -8), D = M.dye;
  dao(K, o, A, { sp: [[[32, -4.6], [58, -5.4], [76, -7]], [[76, -7], [81, -2.6], [98, -3]]], ed: [[32, 6], [54, 8.4], [76, 12], [88, 9], [98, -3]], bw: 3.2, glint: [.34, .74], in(P, r) { for (let u = 40; u < 78; u += 7.4) for (const k of [0, 2.4]) K.line(A.line([[u + k, 4], [u + 4 + k, 0], [u + k, -4]]), K.al(r[1], .5), .9); }, orn: [38, 2, 6.6, 1, 1] });
  A.at(30, 3, 88, 1, () => { const p = K.P('M-6 1 C-10 -10 -6 -22 8 -27 C5 -21 8 -16 12 -14 C12 -6 8 0 4 2Z'); K.solid(p, D('#e8842a'), { bevel: 2.4, in() { for (const e of [-6, -2, 2, 6]) K.line(K.P(`M${e * .5} 1 Q${e - 2} -10 ${e + 3} -24`), K.al('#7a2c10', .6), .9); } }); K.line(K.P('M-6 1 C-10 -10 -6 -22 8 -27'), '#fff0d0', 1.6); });
  K.grip(A, 9, 27, 3.7, { c: D('#8a3a22') }); disc(K, o, A, 29.6, 7.4, 1.8); if (G > 1) stud(K, o, A, 29.6, 0, 2.2);
  K.at(23, 76, 0, 1.16, () => {                                     // head to the left: green crown swept back, cream eye stripe, chestnut ruff
    K.solid(K.P('M-6 -6 C0 -14 12 -13 21 -3 C26 3 27 10 25 16 C20 10 14 8 8 8Z'), D('#2c6a56'), { bevel: 2.4, in() { K.fill(K.P('M6 -2 C14 0 20 6 25 16 L30 16 L24 -4 L10 -12Z'), K.al(D('#6a3a88'), .8)); for (const e of [0, 4, 8]) K.line(K.P(`M${e} ${-9 + e * .4} Q${12 + e * .6} ${-6 + e} ${22 + e * .3} ${8 + e * .6}`), K.al('#c8f0d0', .45), .7); } });
    K.solid(K.P('M-6 2 C2 0 12 2 19 12 C15 12 15 15 16 18 C12 16 10 17 10 20 C6 17 3 17 1 19 C-3 14 -7 9 -6 2Z'), D('#c8602a'), { bevel: 2, in() { for (const e of [0, 1, 2, 3]) K.line(K.P(`M-3 ${4 + e * 1.4} Q${5 - e} ${6 + e * 2} ${15 - e * 5} ${15 + e * 1.4}`), K.al('#ffd8a0', .7), .9); } });
    K.solid(K.P('M-11 1 C-11 -5 -6 -9 0 -9 C6 -9 9 -5 8 0 C6 6 0 8 -5 7 C-9 6 -11 4 -11 1Z'), D('#f2e6cc'), { bevel: 2.4, in() { K.fill(K.P('M-12 -2 C-7 -5 -2 -6 4 -6 L10 -12 L-12 -12Z'), D('#2c6a56')); } }); K.solid(K.P('M-6 -2 C0 -6 8 -5 19 4 C11 2 4 3 -3 2Z'), '#fff8e8', { bevel: .8, line: .6 });
    K.solid(K.P('M-9.4 -3 C-12 -2 -15 -1.4 -18 -1.2 C-21.4 -.8 -21.6 4 -18.4 4.2 C-14 5 -12 5 -9.4 4.6Z'), D('#d8382a'), { bevel: 1.8, gloss: .9 }); K.line(K.P('M-19.6 2 C-16 2.6 -13 1.8 -10 1.2'), '#2a1414', .8); K.ball(-4, -1.4, 2.1, '#241410', { gloss: 1 });
  });
}, { fit: .95, dx: 1, dy: -1.5, fx: [[74, 30, 18], [44, 80, 13]] });
def('sabre', '17:鴦刀', (g, K, o, M, G) => {
  const A = K.axis(80, 82, 13, 13, 0), ac = A.across; A.across = (u, h, ...s) => ac(u, -h, ...s);
  dao(K, o, A, { sp: [[[32, 7], [66, 7]], [[66, 7], [68, 9.6], [96, 8]]], ed: [[32, -7], [62, -8.6], [84, -11], [94, -6], [96, 8]], bw: 3.2, glint: [.36, .7], in(P, r) { for (let u = 42; u < 90; u += 9) { const q = A.p(u, 1); K.line(K.ell(q[0], q[1], 3.4), K.al(r[1], .45), .9); K.line(K.ell(q[0], q[1], 1.5), K.al(r[4], .6), .8); } } });
  K.tube(A.map([[31, -6], [28, -14], [15, -15], [6, -7]]), 4, 3.4, M.trim[2]); K.tube(A.map([[31, 6], [36, 12], [43, 11]]), 4, 1.4, M.trim[2]); K.grip(A, 7, 27, 3.7, { c: M.dye('#6a5a4c') }); K.collar(A, 26, 6.4, 6, M.trim, { n: 2 }); if (o.g > 1) stud(K, o, A, 29, 0, 2.2, M.jade); duck(K, o, 77, 77, 1.1, -1, 0);
}, { dx: -3, fx: [[28, 30, 18], [56, 80, 13]] });

// 碧玉刀: ritual jade blade, notched flanges and three drilled holes, light coming through the stone
def('sabre', '18:碧玉刀', (g, K, o, M, G) => {
  const A = K.axis(12, 91, 88, 13), c = ['#8fa089', '#7fb48c', '#46a878', '#3fb880', '#58cf98'][G], P = A.p(3, 0); if (G) K.pendant(P[0] + 1, P[1] - 1, 12, { s: .75, sway: 8 });
  const notch = [[34, -8], [42, -8], [42, -11.4], [45, -11.4], [45, -8.6], [48, -8.6], [48, -12.4], [52, -12.4], [52, -9.4], [55, -9.4], [55, -12], [58, -12], [58, -9.4], [98, -11]], ed = [[34, 7], [60, 9.4], [86, 14.4], [107, 16]], p = K.poly(A.map(notch).concat(trace(K, A, [[98, -11], [100, 2], [107, 16]]), trace(K, A, ed).reverse()));
  K.jade(p, c, { bevel: 3.6, in() { const E = K.poly(trace(K, A, ed), true); K.line(E, K.al(K.shade(c, .6), .7), 9.4); K.line(E, K.al(K.lit(c, .75), .85), 7.4); K.line(E, '#f4fff6', 1.6); K.engrave(A.line([[36, -4.6], [66, -5], [96, -6.6]]), c, .9); for (let i = 0; i < 4; i++) A.at(42 + i * 9, 1.4, 0, 1, () => K.engrave(K.P('M-3 2 C-3 -3 3 -3 3 0 C3 2 0 2 0 .4'), c, 1)); K.soft(82, 30, 16, '#eafff0', .5); } });
  for (const u of [66, 77, 88]) { const q = A.p(u, -4.4); g.save(); g.globalCompositeOperation = 'destination-out'; g.fill(K.ell(q[0], q[1], 2.3)); g.restore(); K.line(K.ell(q[0], q[1], 2.5), K.shade(c, .75), 1); K.line(K.P(`M${q[0] - 1.2} ${q[1] + 2.6} A2.8 2.8 0 0 0 ${q[0] + 2.8} ${q[1] - .6}`), K.lit(c, .85), .8); if (G > 2) K.line(K.ell(q[0], q[1], 3.4), M.trim[3], 1.1); }
  K.grip(A, 7, 27, 4, { kind: 'plain', c: G > 1 ? '#f0ead8' : '#c8c0a4' }); for (const u of [11, 17, 23]) K.collar(A, u, 4.6, 2.2, M.trim); mpoly(K, A, [[[27, -5], [29, -11], [36, -10]], [[36, -10], [39, -4], [36, 0], [39, 4], [36, 10]], [[36, 10], [29, 11], [27, 5]]], M.trim, { bevel: 2.2 }); if (G > 1) stud(K, o, A, 31.4, 0, 2.6); pommel(K, A, 4, M.trim);
}, { fit: .95, dy: -3, fx: [[74, 32, 18], [28, 66, 14]] });

// 圓月彎刀: the blade goes round almost to its own hilt and holds the moon inside
def('sabre', '19:圓月彎刀', (g, K, o, M, G) => {
  const cx = 51, cy = 49, R = 32, A = K.axis(20, 80, 80, 20), a0 = 2.75; A.p = (u, v) => { const a = a0 - u / R; return [cx + Math.cos(a) * (R + v), cy + Math.sin(a) * (R + v)]; }; A.along = (a, b, ...s) => K.lin(82, 88, 20, 12, ...s); A.across = (u, h, ...s) => { const a = a0 - u / R, C = Math.cos(a), S = Math.sin(a); return K.lin(cx + C * (R - h), cy + S * (R - h), cx + C * (R + h), cy + S * (R + h), ...s); };
  if (G > 1) { K.fill(K.ell(cx, cy, 20), K.rad(cx - 5, cy - 6, 27, 0, '#fffdf0', .55, '#ece4c8', 1, '#a8a49c')); for (const e of [[-6, -4, 6], [5, 6, 8], [7, -7, 4], [-5, 9, 4]]) K.soft(cx + e[0], cy + e[1], e[2], '#9a96a0', .5); K.line(K.ell(cx, cy, 20), '#8a8690', .8); K.glow(cx, cy, 40, '#fff4d0', .5); }
  const arc = e => [...Array(13)].map((_, i) => { const t = i / 12, h = Math.sin(Math.PI * Math.pow(t, .85)); return [31 + t * 135, e ? 5 - 3 * t + 8 * h : -4 + 6 * t * t * t - 3.4 * h]; });
  dao(K, o, A, { sp: arc(0), ed: arc(1), bw: 3.6, glint: [], damask: 0, fu: [[...arc(0).slice(1, 10).map(e => [e[0], e[1] + 3.6]), 1.5]], in() { if (G > 2) for (let u = 40; u < 74; u += 9) A.at(u, 2.6, 0, 1, () => K.scroll(0, 2, 6.6, 0, M.trim, .9)); } });
  K.grip(A, 3, 27, 4); K.guard(A, 29, [[-2, 0], [-2.6, 6], [-5, 11], [-1, 12.4], [2.4, 7], [2.6, 0]], M.trim); pommel(K, A, 1, M.trim); if (G > 1) { stud(K, o, A, 29, 0, 2.6); stud(K, o, A, 0, 0, 2); }
}, { fx: [[80, 60, 17], [26, 26, 13]] });

// 飛刀: three throwing knives fanned out, ringed ends with red silk
def('sabre', '20:飛刀', (g, K, o, M, G) => {
  const red = M.dye(RED);
  [[30, 74, 17, 9, 0], [31, 83, 95, 57, 2], [22, 82, 78, 14, 1]].forEach(([x0, y0, x1, y1, k], i) => {
    const A = K.axis(x0, y0, x1, y1), T = A.len, P = A.p(2, 0), f = T / 88; K.ribbon([[P[0], P[1]], ...[[[-9, -5], [-13, -15], [-20, -22]], [[13, 5], [26, 3], [36, 10]], [[-6, 6], [-5, 13], [-15, 15]]][i].map(v => [P[0] + v[0], P[1] + v[1]])], t => 5 + 3 * t, i === 1 ? K.shade(red, .18) : red, { turns: 3, ph: i });
    K.ring(P[0], P[1], 4, 4, 0, 2.2, M.trim[2]); K.bar(A, 5, 30 * f, 2.6, 3.4, M.blade, { in() { for (let u = 9; u < 28 * f; u += 3) K.line(A.line([[u, -4], [u + .6, 4]]), K.al('#10141c', .7), .9); } });
    head(K, o, A, [[[28 * f, 3], [33 * f, 7.4], [38 * f, 4.6]], [[38 * f, 4.6], [50 * f, 9.6], [62 * f, 9], [T, 0]]], { bw: 2.2, orn: [41 * f, 1, 8, 0], glint: [.62] }); if (o.g > 1) stud(K, o, A, 33 * f, 0, 2.1, k === 1 ? M.gem : null);
  });
}, { fit: .95, dx: 1, dy: -1.5, fx: [[76, 34, 17], [30, 40, 14]] });

// 屠龍刀: black iron slab breathed out by a golden dragon, its back a row of dorsal spines
def('sabre', '21:屠龍刀', (g, K, o, M, G) => {
  const A = K.axis(7, 95, 91, 9), r = ['#050609', '#12151c', '#262b36', '#4a5262', '#b8c2d4'], gold = K.ramp('gold'), P = A.p(3, 0), fin = (u, h) => [[[u, -9], [u + 2, -10 - h * .6], [u + 2, -9 - h]], [[u + 2, -9 - h], [u + 6, -9 - h * .5], [u + 10, -9]]];
  mpoly(K, A, [[[50, -6]], ...fin(56, 6), ...fin(67, 8), ...fin(78, 9), ...fin(89, 7), [[100, -9], [100, 0], [50, 0]]], gold, { bevel: 1.6 });
  dao(K, o, A, { r, sp: [[[42, -8.6], [100, -9]], [[100, -9], [105, -14], [116, -15]]], ed: [[42, 9], [66, 11.4], [88, 17], [104, 14], [112, 2], [116, -15]], bw: 4.4, damask: 0, glint: [.62, .84], fu: [[[58, -4.4], [98, -4.8], 2]], light: '#ff8a3a', in() { for (let i = 0; i < 4; i++) A.at(66 + i * 9, 3.4, 14, 1, () => K.scroll(0, 0, 9.4 - i, 0, gold, 1.1)); } });
  K.grip(A, 8, 28, 4.2, { c: '#5c1a1e' }); pommel(K, A, 4, gold); const q = A.p(41, 0); dragon(K, q[0], q[1], -44, .92, '#d9962a', '#fff0c0', '#b8421e', { mouth: 0, eye: '#ff4a2a' }); stud(K, o, A, 4, 0, 2.4);
}, { fit: .95, dx: 1, fx: [[78, 36, 20], [42, 82, 13]] });

// 青龍偃月刀: green dragon at the socket, crescent moon of a blade with a spur and a red tassel on its back
def('sabre', '22:青龍偃月刀', (g, K, o, M, G) => {
  const A = K.axis(3, 98, 97, 18, -13), gold = K.ramp('gold');
  K.bar(A, 0, 48, 3.5, 3.4, '#1e5a48', { grain: 'lacquer' }); collars(K, A, [2, 22], 4.4, 6, gold);
  const t = A.p(83, -15); dao(K, o, A, { sp: [[[52, -5], [66, -7.6], [77, -8]], [[77, -8], [79, -15], [88, -20]], [[88, -20], [87, -13], [92, -8.6], [104, -6], [118, -9]]], ed: [[52, 6], [64, 14], [82, 21], [102, 17], [113, 5], [118, -9]], bw: 4.8, fu: [[[62, -3], [78, -3.4], [98, -2.4], 1.7]], glint: [.36, .74], in() { [[66, 6, 11], [77, 8, 12], [89, 8, 10]].forEach(e => A.at(e[0], e[1], 30, 1, () => K.scroll(0, 0, e[2], 0, gold, 1.3))); } });
  K.ring(t[0], t[1], 2.6, 2.6, 0, 1.4, gold[2]); K.tuft(t[0] - 1, t[1] + 1, 232, 17, 5, RED, { spread: 26, n: 34, grav: .5 });
  const q = A.p(49, 0); dragon(K, q[0], q[1], -49, .86, '#2f9a68', '#ffd868', '#1e6a58', { mouth: 0 });
}, { fit: .93, dx: 1.5, dy: -1.5, fx: [[74, 30, 20], [24, 66, 13]] });

// 三尖兩刃刀: three points, two edges, an open eye at the heart of the blade
def('sabre', '23:三尖兩刃刀', (g, K, o, M, G) => {
  const A = K.axis(4, 97, 94, 7), sil = K.ramp('silver'), gold = K.ramp('gold');
  K.bar(A, 0, 50, 3.4, 3.4, '#26305c', { grain: 'lacquer' }); collars(K, A, [2, 24], 4.3, 5, sil, 2); const s = A.p(50, 0); sash(K, s[0], s[1], '#e8e4f4', [[[-6, -10], [-5, -20], [-15, -27]], [[10, 6], [20, 5], [27, 14]]]);
  head(K, o, A, [[[56, 5], [64, 9], [74, 14], [84, 12]], [[84, 12], [91, 15], [102, 26]], [[102, 26], [100, 13], [94, 5]], [[94, 5], [106, 8.4], [128, 0]]], { bw: 2.8, ridge: 1, glint: [.44], in() { for (const f of [-1, 1]) { K.relief(A.line([[60, f * 5], [72, f * 9], [84, f * 7], [96, f * 16]]), gold, 1.2); A.at(66, f * 4, f * 16, 1, () => K.scroll(0, 0, 9, 0, gold, 1, f)); } } });
  mpoly(K, A, [[[48, -4.4], [50, -9], [57, -10]], [[57, -10], [61, -4], [66, 0], [61, 4], [57, 10]], [[57, 10], [50, 9], [48, 4.4]]], gold, { bevel: 2.2 }); stud(K, o, A, 54.6, 0, 2.6, '#6a4ae0'); const e = A.p(82, 0); K.metal(A.sym([[72, 0], [79, 5], [85, 5], [92, 0]], 1), gold, { bevel: 1.5 }); K.eye(e[0], e[1], 4.6, '#7a5cff', { rot: -45, slit: 1 }); K.glow(e[0], e[1], 20, '#b99cf2', .6);
}, { fit: .95, dx: 1, dy: -1, fx: [[56, 62, 19], [28, 68, 13]] });

// 精鋼快意刀: the smith's honest first good blade: bright steel with a wave of hard edge, brass cup, indigo wrap
defFixed('eq_wp_01', (g, K, o, M) => {
  M.worn = false; M.blade = K.ramp('steel'); const br = K.ramp('brass'), A = K.axis(11, 90, 89, 12, -12), P = A.p(4, 0), ind = '#35567c'; sash(K, P[0], P[1], ind, [[[12, 2], [22, -5], [34, -1]], [[7, 6], [17, 4], [24, 7]]]);
  dao(K, o, A, { r: 'steel', sp: [[[32, -4.6], [64, -5.4], [92, -4.6]], [[92, -4.6], [97, -6], [114, -7]]], ed: [[32, 5.4], [62, 8], [88, 10.4], [104, 5], [114, -7]], bw: 3.4, fu: [[[36, -1.8], [88, -1.8], 1.7]], glint: [.3, .56, .82], in() { const L = []; for (let u = 34; u < 104; u += 4) L.push([u, 2.6 + (u - 34) * .035 + (u / 4 % 2 ? 1.2 : -.6)]); K.line(A.line(L), '#ffffff', 1.1); } });
  K.grip(A, 7, 27, 3.8, { c: ind, kind: 'coil' }); K.guard(A, 28.6, [[-3.4, 0], [-2.6, 6], [1.4, 11], [3.4, 10.4], [2.4, 5], [3, 0]], br, { matte: 0 }); K.collar(A, 32, 5.6, 4, br); pommel(K, A, 4, br); K.stud(P[0], P[1], 1.9, RED, br);
}, { fit: .93, dy: 2, fx: [[74, 28, 17], [32, 66, 13]] });

// ===== 長兵 =====
/** Face of a cut or shod end turned toward the viewer. */
const face = (K, A, u, w, r, f) => A.at(u, 0, 0, 1, () => { const p = K.ell(0, 0, w, w * .42); Array.isArray(r) ? (K.fill(p, K.lin(-w, -w * .4, w, w * .4, 0, r[4], .5, r[3], 1, r[2])), K.line(p, r[0], 1)) : K.solid(p, r, { bevel: 1 }); if (f) K.clip(p, () => f(w)); });
const rings = (K, c) => w => { for (const k of [.72, .46, .2]) K.line(K.ell(0, 0, w * k, w * .42 * k), K.al(K.shade(c, .5), .7), .8); };
/** Coloured band wound in cloth between two points of a shaft. */
const wound = (K, A, u0, u1, w, c, st) => K.bar(A, u0, u1, w, w, c, { cap: .1, in() { for (let u = u0 - 3; u < u1 + 3; u += st || 4) { K.line(A.line([[u - 1.6, -w - 1], [u + 1.6, w + 1]]), K.al(K.shade(c, .75), .8), 1.1); K.line(A.line([[u - .6, -w - 1], [u + 2.6, w + 1]]), K.al(K.lit(c, .6), .45), .7); } } });
/** Socket under a spear head: ferrule, bulb and lip. */
const socket = (K, A, u, w, r) => { K.bar(A, u - 11, u - 3, w * .84, w * .74, r); K.collar(A, u - 12, w, 3, r); K.bar(A, u - 4, u + 3, w * 1.12, w * .8, r); };

// 紅纓槍: leaf head, a great burst of red horsehair, waxed ash
def('pole', '0:紅纓槍', (g, K, o, M, G) => {
  const A = K.axis(4, 96, 95, 6), q = A.p(78, 0); pole(K, o, A, 0, 74, 3.4, 3.4, ['#b08a58', '#b98c50'][G]); if (G) collars(K, A, [1, 32], 4.2, 5, M.trim);
  K.tuft(q[0], q[1], 214, 33, 11, M.dye('#cc2a20'), { spread: 44, n: 92, grav: .12 }); socket(K, A, 86, 5.4, M.trim); head(K, o, A, [[84, 3.4], [91, 9], [97, 11], [112, 7], [129, 0]], { bw: 2.8, fu: G > 1 ? [88, 112, 1] : 0 }); if (G > 1) stud(K, o, A, 82, 0, 2);
}, { fx: [[72, 28, 18], [28, 72, 14]] });

// 白蠟桿: a single springy sapling, thick at the root, knots along it, caught in the middle of a whip
def('pole', '1:白蠟桿', (g, K, o, M, G) => {
  const A = K.axis(7, 80, 104, 46, -36), c = ['#c8b488', '#dcc68e', '#e8d6a4', '#f0e2b8', '#f6ecca'][G];
  K.bar(A, 2, 103, 7, 3, c, { grain: 'wood', w: t => 1 - .56 * t + .05 * Math.sin(t * 40), in() { for (const [u, v] of [[14, 2], [24, -3], [47, 1.4], [61, -2], [76, .6], [90, -.6]]) { const e = A.p(u, v); K.fill(K.ell(e[0], e[1], 2.2, 1.5, -40), '#7a5a34'); K.line(K.ell(e[0], e[1], 3.2, 2.3, -40), K.al('#7a5a34', .6), .7); } } });
  face(K, A, 2, 7, K.lit(c, .2), rings(K, c)); wound(K, A, 28, 43, 6.2, M.dye('#8a3a30')); const e = A.p(43, 5); sash(K, e[0], e[1], M.dye('#8a3a30'), [[[6, 6], [5, 14], [12, 21]]]); if (G) { K.collar(A, 26, 6.8, 3, M.trim); K.collar(A, 43, 6, 3, M.trim); K.collar(A, 95, 4, 6, M.trim, { n: 2 }); }
}, { fx: [[78, 28, 17], [30, 82, 13]] });

// 齊眉棍: brow-high staff shod and studded with iron at both ends, seen from its near end
def('pole', '2:齊眉棍', (g, K, o, M, G) => {
  const A = K.axis(8, 93, 86, 15), W = u => 4.6 + u * .045, stu = (a, b) => { for (let u = a; u < b; u += 6) for (const v of [-.5, .35]) { const q = A.p(u + (v > 0 ? 3 : 0), v * W(u)); K.ball(q[0], q[1], 1.3, M.trim[3], { gloss: .8, line: .6 }); } };
  K.bar(A, 0, 108, 4.6, 9.4, ['#a67c4c', '#b07a40', '#8a4a2a', '#7a2c24', '#6a2430'][G], { grain: 'wood', cap: 0 }); wound(K, A, 40, 62, 7.4, M.dye('#34608a'), 4.6); K.collar(A, 38, 7.6, 3, M.trim); K.collar(A, 62, 8.4, 3, M.trim);
  K.bar(A, 82, 108, 9.6, 10.6, M.blade, { cap: 0 }); K.bar(A, 0, 18, 5.6, 6, M.blade, { cap: .4 }); stu(4, 16); stu(86, 104); K.collar(A, 80, 10.4, 4, M.trim); K.collar(A, 17, 6.8, 3, M.trim); face(K, A, 108, 10.6, M.blade, w => K.ball(0, -.6, w * .3, M.trim[2], { gloss: 1 })); if (G > 1) stud(K, o, A, 51, 0, 2.6);
}, { fx: [[74, 34, 17], [26, 70, 14]] });

// 混鐵棍: three irons forge-welded and twisted into one brute bar with slag-heavy ends
def('pole', '3:混鐵棍', (g, K, o, M, G) => {
  const A = K.axis(10, 91, 86, 14), r = K.ramp(['#4e4a4c', '#54565e', '#4c5468', '#4a4a62', '#4c4664'][G]), T = A.len;
  K.bar(A, 8, T - 10, 6.6, 7.2, r, { in() { for (let u = -8, i = 0; u < T; u += 5.2, i++) { const L = [[u - 2, -9], [u + 3, -3], [u + 9, 3], [u + 14, 9]]; K.line(A.line(L), i % 3 ? K.al(r[0], .85) : K.al('#8a4a2c', .9), 2.4); K.line(A.line(L.map(e => [e[0] - 1.7, e[1]])), K.al(r[4], .55), .9); } } });
  for (const [u, w] of [[T - 14, 12.6], [2, 11]]) { const L = [[-7, -.55], [-5, -.9], [2, -1], [9, -.86], [12, -.3], [11.4, .4], [8, .9], [0, 1.04], [-6, .8]].map(e => [u + e[0], e[1] * w]), p = K.blob(A.map(L)); K.metal(p, r, { bevel: 4, matte: G < 2, in() { for (let i = 0; i < 12; i++) { const q = A.p(u + K.rr(-6, 11), K.rr(-w, w)); K.soft(q[0], q[1], K.rr(1.5, 3.6), i % 3 ? r[0] : G < 2 ? '#9a5a34' : r[4], .6); } } }); }
  for (const u of [16, T - 26]) K.collar(A, u, 8.8, 4, M.trim, { n: 2 }); if (G > 2) for (const v of [-3, 0, 3]) K.beam(A.line([[34, v], [44, v * -.6], [56, v], [68, v * -.6], [76, v]]), o.el.glow, .6); if (G > 1) stud(K, o, A, T - 11, -1, 3.2);
}, { fit: .93, dx: .5, dy: -.5, fx: [[78, 34, 18], [24, 70, 14]] });

// 盤龍棍: a dragon carved round the staff, its body passing behind and before the wood
def('pole', '4:盤龍棍', (g, K, o, M, G) => {
  const A = K.axis(7, 94, 84, 15), hide = ['#c0a676', '#c8942e', '#4aa88a', '#e0a02c', '#f0b83c'][G], horn = G ? '#f4e0a0' : '#c8b490', body = (L, w) => { K.tube(A.map(L), w, w, hide); for (const e of K.curve(A.map(L), 7).slice(1, 7)) { K.line(K.ell(e[0] + .4, e[1] + .4, w * .26), K.al(K.shade(hide, .7), .75), .7); } };
  const N = [8, 26, 44, 62]; K.tube(A.map([[-2, 9], [2, 11], [8, 9], [10, 6]]), 1, 5, hide); for (const u of N) body([[u + 9, 8.4], [u + 15, 9.4], [u + 19, 4], [u + 20, -5], [u + 19, -9]], 6.6);
  pole(K, o, A, -4, 98, 5.2, 5.4, ['#4e3628', '#7a3c24', '#4a2620', '#3a1a20', '#34182a'][G]); collars(K, A, [-3, 93], 6.4, 5, M.trim); for (const u of N) body([[u + 1, -9], [u - 1, -7], [u + 2, -2], [u + 7, 4], [u + 10, 8.6]], 7.4);
  body([[80, -8], [77, -9], [74, -5], [76, 3], [82, 9]], 7.6); const q = A.p(88, 11); dragon(K, q[0], q[1], -52, .84, hide, horn, G ? M.dye('#c0442a') : '#8a7250', { whisker: G > 1, tongue: G > 1, eye: G > 1 ? '#ff5a30' : '#e8c050' });
}, { dx: 1, dy: -1, fit: .95, fx: [[70, 26, 17], [30, 82, 13]] });

// 鐵槍: iron from end to end, a long square bodkin over two parrying lugs
def('pole', '5:鐵槍', (g, K, o, M, G) => {
  const A = K.axis(4, 96, 95, 6), r = K.ramp(['iron', 'steel', 'steel', 'bright', 'bright'][G]), dk = K.tint('dark', '#6a7080', .3); K.bar(A, 0, 62, 4, 4, dk); collars(K, A, [0, 24, 50], 5, 5, G ? M.trim : r);
  for (let u = 9; u < 22; u += 3) K.line(A.line([[u, -4], [u + 1.4, 4]]), K.al('#05060a', .7), 1);
  mpoly(K, A, [[[60, -5], [58, -13], [53, -19]], [[53, -19], [64, -20], [70, -13], [71, -5]], [[71, 5], [70, 13], [64, 20], [53, 19]], [[53, 19], [58, 13], [60, 5]]], M.trim, { bevel: 2.2 }); K.bar(A, 57, 73, 6, 6.6, dk); head(K, o, A, [[[72, 4], [76, 8.4]], [[76, 8.4], [129, 0]]], { r, bw: 1.5, glint: [.26, .6] }); K.collar(A, 70, 7.4, 5, M.trim, { n: 2 }); if (G > 1) stud(K, o, A, 65, 0, 2.6);
}, { fit: .94, fx: [[72, 28, 17], [30, 70, 14]] });

// 梨花槍: a fire tube lashed under the head throws sparks that open as pear blossom
def('pole', '6:梨花槍', (g, K, o, M, G) => {
  const A = K.axis(4, 96, 91, 9), paper = M.dye('#b83a28'); pole(K, o, A, 0, 84, 3.3, 3.2); if (G) collars(K, A, [1, 24], 4.2, 5, M.trim); head(K, o, A, [[88, 3], [94, 7.4], [100, 8], [111, 4.4], [123, 0]], { bw: 2.2 }); socket(K, A, 90, 4.4, M.trim);
  const B = K.axis(...A.p(38, 8.6), ...A.p(84, 9.6)), b = B.len, q = B.p(b, 0); K.bar(B, 0, b, 7, 7.6, paper, { grain: 'lacquer', cap: 0, in() { for (const u of [12, 24, 36]) { const e = B.p(u, -1.4); K.fill(K.ell(e[0], e[1], 2), '#f6e6c0'); K.bloom(e[0], e[1], 3.4, 5, '#fff2dc', { vein: 0, eye: '#d89a30' }); } } }); face(K, B, b, 7.6, '#2a1812', w => K.soft(0, 0, w, '#ffb040', .9, .5)); collars(K, B, [0, b - 7], 8.2, 4, M.trim, 1);
  for (const u of [44, 74]) { K.rope([A.p(u, -5), A.p(u + 1, 4), A.p(u + 2, 17)], 2.6, '#cbb07a'); } K.line(K.P(`M${B.p(0, 0).join(' ')} q-8 3 -7 9`), '#cbb07a', 1.4);
  K.front(() => { K.soft(q[0] + 6, q[1] - 3, 15, '#ffb84a', .75); for (let i = 0; i < 15; i++) { const a = K.rr(-.9, .75), l = K.rr(9, 25), x = q[0] + Math.cos(a) * l, y = q[1] + Math.sin(a) * l; K.line(K.poly([[x - Math.cos(a) * 5, y - Math.sin(a) * 5], [x, y]], true), i % 2 ? '#ffd880' : '#fff6e0', .8); } });
  for (const e of [[9, -8, 5], [17, 2, 6], [9, 12, 4.6], [22, 14, 3.4]]) K.bloom(q[0] + e[0], q[1] + e[1], e[2], 5, '#fffaf0', { vein: 0, eye: '#e0b040', turn: e[0] * 9, w: 1 });
}, { fx: [[78, 24, 14], [28, 70, 14]] });

// 霸王槍: beam-thick black shaft, crown of spikes, a head as broad as a shovel
def('pole', '7:霸王槍', (g, K, o, M, G) => {
  const A = K.axis(4, 96, 94, 7), gold = K.ramp(G > 1 ? 'gold' : 'brass'), q = A.p(56, 0); K.bar(A, 0, 58, 5.6, 5.6, '#2a2024', { grain: 'lacquer' }); collars(K, A, [0, 26], 7, 7, gold, 3);
  K.tuft(q[0], q[1], 216, 24, 13, '#2c2430', { spread: 48, n: 60, grav: .1 });
  head(K, o, A, [[[62, 6], [68, 14], [74, 21]], [[74, 21], [80, 17.4], [88, 18.4]], [[88, 18.4], [108, 13], [128, 0]]], { bw: 3.8, fu: [84, 112, 1.6], glint: [.5], light: '#ff9a40', in(P, r) { K.line(A.line([[70, 14], [82, 11], [106, 8], [118, 0]]), K.al(r[4], .4), 1.4); K.line(A.line([[70, -14], [82, -11], [106, -8], [118, 0]]), K.al(r[0], .5), 1.4); }, orn: [70, 2, 11, 3] });
  mpoly(K, A, [[54, -8], [58, -9], [70, -15], [67, -7], [78, 0], [67, 7], [70, 15], [58, 9], [54, 8]].reduce((a, e, i, L) => (i ? a.push([L[i - 1], e]) : 0, a), []), gold, { bevel: 2.6 }); K.collar(A, 52, 10, 6, gold, { n: 2 }); stud(K, o, A, 65, 0, 3.4, G > 1 ? M.gem : '#a03024', gold);
}, { fit: .93, dx: .5, dy: -.5, fx: [[74, 34, 20], [28, 68, 14]] });

// 虎頭湛金槍: a golden tiger's jaws hold the blade
def('pole', '8:虎頭湛金槍', (g, K, o, M, G) => {
  const A = K.axis(3, 97, 95, 7), c = '#e0a030', ink = '#3c1e10', gold = K.ramp('gold'); K.bar(A, 0, 46, 3.6, 3.6, '#7a2820', { grain: 'lacquer' }); collars(K, A, [0, 24], 4.8, 5, gold);
  head(K, o, A, [[[66, 6], [80, 9]], [[80, 9], [92, 11], [106, 7], [128, 0]]], { r: K.tint(M.blade, '#ffdf90', .28), bw: 2.8, fu: [80, 112, 1.2] }); const q = A.p(54, 0);
  K.at(q[0], q[1], -46, .98, () => {
    K.furTrim([[-15, -12], [-20, 0], [-14, 12]], 13, '#f0dcb4', { n: 20 }); K.fill(K.P('M4 -4 L20 -5 L20 6 L4 8Z'), '#4a1210');
    K.solid(K.P('M-14 4 C-8 6 0 5 5 5 C10 7 15 7 20 4.6 C23 9 18 14 10 13.6 C0 15.6 -10 15 -16 9Z'), '#f4e4c0', { bevel: 3 }); for (const e of [18, 13.6]) K.fill(K.P(`M${e - 1.6} 7 L${e + .4} -.6 L${e + 1.8} 6Z`), '#fffaf0');
    K.solid(K.P('M-12 -10 C-17 -15 -16 -22 -10 -22 C-5 -21 -3 -16 -4 -11Z'), c, { bevel: 2 }); K.solid(K.P('M-11 -12 C-13 -16 -12 -19 -9.6 -19 C-7 -18 -6 -15 -6.6 -12Z'), '#7a3a20', { bevel: .6, line: .4 });
    K.coat(K.P('M-19 9 C-22 -2 -18 -11 -9 -14 C-2 -16 4 -13 8 -9.6 C12 -10 18 -10 21 -8 C25 -5 24 1 20 2 C14 2.6 8 1 4 5 C-3 9 -11 5 -19 9Z'), c, [[-8, -6, 7, .6], [10, -6, 5, .4]], { bevel: 3.4, dir: 270, hair: 34, in() { K.soft(17, -1, 7, '#fff2d4', .95); for (const L of [[[-15, -12], [-11, -7], [-12, -2]], [[-9, -14], [-5, -9], [-6, -4]], [[-19, -4], [-14, -1], [-13, 4]], [[-3, -14], [0, -11], [0, -8]], [[-10, 1], [-6, 2], [-3, 6]]]) K.fill(K.strip(L, t => -1.7 * Math.sin(Math.PI * Math.min(1, t + .25)), t => 1.7 * Math.sin(Math.PI * Math.min(1, t + .25)), 8), K.al(ink, .92)); } });
    for (const e of [[19.6, 6.4], [15, 4]]) K.fill(K.P(`M${e[0] - 1.8} 1.4 L${e[0] + .4} ${1.4 + e[1]} L${e[0] + 1.7} 1.4Z`), '#fffaf0'); K.solid(K.ell(22, -5.6, 2.6, 2.2), '#7a2a24', { bevel: .8, gloss: .7 }); K.eye(4, -5.6, 2.7, G > 2 ? '#5ae0c0' : '#ffe05a', { rot: 10 }); K.solid(K.P('M-3 -9 C1 -13 7 -12 10 -8.4 C5 -9 1 -8 -1 -6Z'), ink, { bevel: 0 });
  });
}, { fit: .94, dx: .5, dy: -.5, fx: [[72, 28, 18], [28, 68, 13]] });

// 鳳翅鎏金鏜: two gilded phoenix wings sweep up beside the middle spike
def('pole', '9:鳳翅鎏金鏜', (g, K, o, M, G) => {
  const A = K.axis(6, 95, 90, 11), gold = K.ramp(G > 1 ? 'gold' : 'brass'); K.bar(A, 0, 56, 3.7, 3.7, '#6a2030', { grain: 'lacquer' }); collars(K, A, [0, 24], 5, 5, gold); const t = A.p(50, 0); K.tuft(t[0], t[1], 215, 16, 7, M.dye(RED), { spread: 34, n: 36, grav: .15 });
  for (const s of [1, -1]) { const S = L => L.map(e => [e[0], e[1] * s]);
    [[59, 74, 35, 42], [62, 80, 30, 33], [66, 85, 24, 25], [70, 88, 18, 17.6]].forEach(([u0, um, vm, v1], i) => { const e = [104 - i * 1.6, v1 * .96], F = [S([[u0 - 2, 4], [um - 9, vm * .82], [um + 8, v1 * 1.03], e]), S([e, [um + 6, v1 * .84], [um - 3, vm * .55], [u0 + 7, 4]])]; mpoly(K, A, F, i % 2 ? M.trim2 : gold, { bevel: 2 }); const L = K.curve(A.map(S([[u0 + 2, 5], [um - 3, vm * .74], [um + 7, v1 * .94], e])), 12); K.line(K.poly(L, true), K.al(gold[0], .55), .9); });
  }
  head(K, o, A, [[[66, 5], [74, 6]], [[74, 6], [84, 9], [100, 5.6], [118, 0]]], { bw: 2.6, fu: [76, 102, 1] }); mpoly(K, A, [[[53, -5], [60, -11], [70, -9], [78, 0], [70, 9], [60, 11], [53, 5]]], gold, { bevel: 3 }); stud(K, o, A, 65, 0, 4, G > 1 ? M.gem : '#b83a2a', gold); K.collar(A, 52, 6.4, 5, gold, { n: 2 });
}, { fit: .88, dx: -2, dy: 2, fx: [[76, 24, 17], [26, 74, 14]] });

// 降魔杵: five-pronged vajra, guardian faces, a three-sided blade out of a makara's mouth
def('pole', '10:降魔杵', (g, K, o, M, G) => {
  const A = K.axis(12, 90, 90, 10), gold = K.ramp(G < 1 ? 'iron' : G < 2 ? 'brass' : 'gold'), prong = s => K.tube(A.map([[25, s * 3], [20, s * 12], [9, s * 13], [1, s * 5], [-3, 0]]), 5.4, 2.6, gold[2]);
  K.bar(A, -4, 26, 2, 3, gold); prong(-1); prong(1); K.tube(A.map([[25, 0], [18, -3.4], [8, -3.4], [-3, 0]]), 4, 2.2, gold[3]); K.ball(...A.p(-2, 0), 3, gold[2], { gloss: 1 }); K.collar(A, 24, 8, 7, gold, { n: 3 });
  head(K, o, A, [[[62, 6], [72, 11.6], [82, 11]], [[82, 11], [112, 0]]], { r: G > 2 ? K.tint(M.blade, '#ffe0a0', .3) : null, bw: 3, orn: [72, 2, 9, 3], fu: [72, 98, 1.5], light: '#ffd070' });
  K.bar(A, 31, 48, 5.4, 5.4, G > 2 ? M.gem : '#7a2c24', { grain: 'lacquer', w: t => 1 + .25 * Math.sin(Math.PI * t) }); for (const u of [33, 39, 45]) K.collar(A, u, 6.6, 2, gold); A.at(54, 0, 0, 1, () => { K.solid(K.P('M-10 6 C-14 -4 -9 -10 0 -10 C9 -10 14 -4 10 6 L5 9 L-5 9Z'), gold[2], { bevel: 3, mat: 'metal' }); });
  const F = A.p(54, 0); K.at(F[0], F[1], 20, 1, () => { for (const s of [-1, 1]) { K.solid(K.P(`M${s * 1.4} -1 L${s * 8.6} -6.4 L${s * 9} -3 L${s * 2} 1.4Z`), gold[1], { bevel: .8 }); K.fill(K.ell(s * 4.8, .6, 2.1, 1.7), '#fff6e0'); K.fill(K.ell(s * 4.6, .7, 1), '#1c0e12'); } K.solid(K.P('M-2.2 4.6 L0 0 L2.2 4.6Z'), gold[2], { bevel: .8 }); K.fill(K.P('M-6 5.6 Q0 8 6 5.6 L4.6 9 L-4.6 9Z'), '#3a0e12'); for (const x of [-4.4, 4.4]) K.fill(K.P(`M${x - 1.2} 5.8 L${x} 9.6 L${x + 1.2} 5.8Z`), '#fffaf0'); K.stud(0, -6.6, 2.1, M.gem, gold); });
  mpoly(K, A, [[[61, -10], [66, -13], [74, -12]], [[74, -12], [70, -6], [74, 0], [70, 6], [74, 12]], [[74, 12], [66, 13], [61, 10]]], gold, { bevel: 2.4 });
}, { fx: [[74, 30, 20], [30, 60, 14]] });

// 龍頭拐杖: gnarled elder's stick whose crook is a dragon biting a pearl
def('pole', '11:龍頭拐杖', (g, K, o, M, G) => {
  const w = ['#8a6844', '#7a4a2a', '#6a3a26', '#6a2c22', '#5a2430'][G], L = [[26, 95], [31, 78], [28, 66], [33, 54], [30, 44], [34, 33], [46, 27]]; K.shadow(34, 95, 18, 4, .4); const T = K.tube(L, 8, 10, w, { n: 34, w: t => 10.4 + 1.8 * Math.sin(t * 21) + t * 3 });
  g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const q = T[2 + i * 2 | 0]; K.line(K.P(`M${q[0] - 2} ${q[1] + 3} Q${q[0] + K.rr(-2, 3)} ${q[1]} ${q[0] + 1} ${q[1] - 5}`), K.al(i % 2 ? K.shade(w, .7) : K.lit(w, .5), .6), .9); } for (const e of [[30, 74], [32, 52]]) { K.line(K.ell(e[0], e[1], 2.6, 3.4), K.shade(w, .7), 1); K.fill(K.ell(e[0], e[1], 1.2, 1.8), K.shade(w, .7)); }
  K.metal(K.P('M20 88 L33 90 L31 97 L23 97Z'), M.trim, { bevel: 1.6 }); const A = K.axis(29, 70, 32, 55); K.collar(A, 0, 6.6, 8, M.trim, { n: 3 }); K.line(K.P('M34 58 Q52 52 58 64'), K.shade(M.cord, .4), 2); K.pendant(57, 60, 28, { s: 1.15, sway: 3 });
  dragon(K, 55, 27, -4, 1.2, G < 2 ? K.lit(w, .16) : M.trim[2], G ? '#f6e8b8' : '#d8c49a', G < 2 ? K.shade(w, .1) : M.dye('#a8322a'), { eye: G > 1 ? '#ff5030' : '#f0c040' }); K.ball(80, 32.6, 6, G > 1 ? M.gem : '#d8dccc', { gloss: 1, sss: '#ffffff' }); if (G > 1) K.glow(80, 33, 20, o.el.glow, .7);
}, { fit: .94, dy: 3, fx: [[78, 50, 17], [20, 44, 12]] });

// 紫金棍: purple gold between two lotus buds
def('pole', '12:紫金棍', (g, K, o, M, G) => {
  const A = K.axis(9, 92, 91, 10), pur = K.ramp(['#5a4a58', '#7a4a86', '#8a4aa0', '#9a4aac', '#a850c0'][G]), gold = K.ramp(G ? 'gold' : 'brass'), T = A.len;
  K.bar(A, 14, T - 20, 5, 5.6, pur, { in() { for (let u = 20; u < T - 20; u += 15) K.line(A.line([[u, -7], [u + 5, 0], [u + 10, 7]]), K.al(gold[3], .85), 1.4); } }); for (const [u, n] of [[24, 2], [T * .47, 3], [T - 34, 2]]) K.collar(A, u, 7.4, 3 + n * 2, gold, { n });
  for (const [u, d, s] of [[T - 22, 0, 1.12], [16, 180, .86]]) A.at(u, 0, d, s, () => { K.ball(0, -14, 6.6, K.lit(pur[2], .1), { gloss: 1, sss: '#f0c0ff' }); K.leaf(0, -22, 0, 7, 5, gold[3], { prof: 'lotus', vein: 0 }); for (const e of [[-52, 19, 10], [52, 19, 10], [-26, 22, 11], [26, 22, 11], [0, 21, 12]]) K.leaf(e[0] * .09, 0, e[0] * .62, e[1], e[2], e[0] ? pur[2] : K.lit(pur[2], .14), { prof: 'lotus', bend: -e[0] * .5, edge: gold[3], vein: 3, fold: .8 }); for (const x of [-7, 7]) K.leaf(x * .5, 1, x * 13, 10, 7, gold[2], { prof: 'lotus', vein: 0 }); K.metal(K.rrect(-7.4, -2, 14.8, 5.4, 2), gold, { bevel: 1.6 }); });
  if (G > 1) stud(K, o, A, T * .47 + 4.4, 0, 2.7, null, gold);
}, { fx: [[76, 32, 19], [28, 66, 14]] });

// 方天畫戟: two moon blades on struts beside the spike, painted shaft, leopard tail
def('pole', '13:方天畫戟', (g, K, o, M, G) => {
  const A = K.axis(5, 96, 92, 9), gold = K.ramp('gold');
  K.bar(A, 0, 64, 3.8, 3.7, '#a8241e', { grain: 'lacquer', in() { for (let u = 6; u < 60; u += 13) A.at(u, 0, 0, 1, () => { K.line(K.P('M-4 0 C-2 -4 2 -4 1 -1 C3 -5 6 -2 4 1'), gold[3], 1.2); K.line(K.P('M-4 3 L4 5'), '#3a8a7a', 1.6); }); } }); collars(K, A, [0, 30], 4.8, 5, gold); const q = A.p(52, 3); K.tube([[q[0], q[1]], [q[0] + 8, q[1] + 9], [q[0] + 6, q[1] + 19], [q[0] + 14, q[1] + 27]], 7, 4, '#d8a24c', { n: 26, w: t => 5 + 4 * Math.sin(Math.PI * Math.min(1, t + .2)) }); for (const e of [[4, 4], [8, 9], [5.6, 15], [8, 20], [11, 25]]) K.fill(K.ell(q[0] + e[0], q[1] + e[1], 2.8, 1.3, -20), '#3a2014');
  for (const s of [1, -1]) { for (const u of [73, 87]) { K.bar({ ...K.axis(...A.p(u, 0), ...A.p(u, s * 20)) }, 2, 20, 2.4, 2, gold); } const S = L => L.map(e => [e[0], e[1] * s]); dao(K, o, A, { sp: [S([[58, 15], [70, 17.4], [80, 18.4], [90, 17.4], [102, 15]])], ed: [S([[58, 15], [68, 25], [80, 29], [92, 25], [102, 15]])], bw: 3.2, damask: 0, glint: [.5] }); }
  head(K, o, A, [[[78, 4.6], [90, 5.4]], [[90, 5.4], [98, 9.6], [108, 6.6], [126, 0]]], { bw: 2.4, fu: [90, 112, 1.1] }); K.bar(A, 62, 92, 5, 5, gold, { in() { for (let u = 78; u < 84; u += 2.6) K.line(A.line([[u, -5], [u + 1, 5]]), K.al(gold[0], .8), 1); } }); collars(K, A, [60, 90], 6.6, 5, gold); stud(K, o, A, 73, 0, 2.6); stud(K, o, A, 86.6, 0, 2.6);
}, { fit: .95, dy: -1, fx: [[74, 28, 17], [24, 70, 13]] });

// 丈八蛇矛: the blade swims like a snake and splits into its tongue
def('pole', '14:丈八蛇矛', (g, K, o, M, G) => {
  const A = K.axis(3, 97, 94, 7), p0 = A.p, wav = u => 5.2 * Math.sin((u - 54) * .25) * Math.max(0, Math.min(1, (u - 54) / 6)), gold = K.ramp('gold'), sc = '#2f8a5c'; A.p = (u, v) => p0(u, v + wav(u));
  K.bar(A, 0, 40, 3.6, 3.6, '#3a2028', { grain: 'lacquer' }); collars(K, A, [0, 22], 4.8, 5, gold); const uu = [...Array(25)].map((_, i) => 50 + i * 2.5);
  head(K, o, A, [uu.map((u, i) => [u, 5.4 + 1.8 * Math.sin(i / 24 * Math.PI)]), [[110, 5.4], [118, 7], [127, 11]], [[127, 11], [121, 4.4], [115, 0]]], { bw: 1.9, wavy: 1, glint: [.3, .58], damask: 0 }); 
  const q = A.p(46, 0); K.at(q[0], q[1], -47, 1, () => { K.fill(K.P('M2 -6 L16 -8 L16 8 L2 6Z'), '#4a0e14'); for (const s of [-1, 1]) { K.solid(K.P(`M-14 ${s * 1} C-14 ${s * 9} -4 ${s * 13} 4 ${s * 12} C10 ${s * 11.4} 15 ${s * 10} 18 ${s * 6.6} C11 ${s * 7} 6 ${s * 5} 4 ${s * .4}Z`), sc, { bevel: 3, in() { K.scales([-15, -14, 10, 14], 4.6, sc); K.soft(-2, -7, 7, '#c0ffd8', .4); } }); K.fill(K.P(`M13 ${s * 7.4} L18 ${s * 1.4} L15.6 ${s * 8}Z`), '#fffaf0'); K.eye(1, s * 7.6, 2.3, '#ffd040', { slit: 1 }); } K.line(K.P('M-14 0 L3 0'), K.shade(sc, .5), 1); }); K.collar(A, 30, 6, 6, gold, { n: 2 });
}, { fit: .9, fx: [[72, 32, 18], [26, 66, 13]] });

// 龍膽亮銀槍: silver from butt to point; blue gentian bells open round the socket over white horsehair
def('pole', '15:龍膽亮銀槍', (g, K, o, M, G) => {
  const A = K.axis(3, 97, 95, 5), sil = K.ramp('silver'), blue = '#3c5ad8', q = A.p(66, 0); K.bar(A, 0, 70, 3.4, 3.4, sil, { in() { for (let u = 8; u < 52; u += 6) K.line(A.line([[u, -4], [u + 4, 4]]), K.al('#4a62b0', .7), 1.3); } }); collars(K, A, [0, 27], 4.6, 5, sil);
  K.tuft(q[0], q[1], 214, 30, 9, '#e8ecf4', { spread: 30, n: 60, grav: .12 }); head(K, o, A, [[[80, 3.4], [85, 7], [92, 8.6], [106, 6], [131, 0]]], { bw: 2.4, fu: [84, 116, .9], light: '#a8c8ff', glint: [.34, .66] }); socket(K, A, 82, 4.8, sil);
  for (const [v, a, s] of [[-7, -46, 1], [7, 50, 1], [1, 6, 1.12]]) { const e = A.p(68, v * .4); K.at(e[0], e[1], a + 45, s, () => { K.leaf(-2, 2, -58, 13, 6, '#4a9a68', { vein: 2 }); K.leaf(2, 2, 58, 13, 6, '#3f8a5c', { vein: 2 }); K.solid(K.P('M-2.4 1 C-4.4 -5 -5.4 -9 -7 -13 L7 -13 C5.4 -9 4.4 -5 2.4 1Z'), blue, { bevel: 2.4, gloss: .6 }); for (const p of [-72, 72, -36, 36, 0]) K.leaf(p * .05, -11, p, 9.4, 6.4, K.lit(blue, .12), { prof: 'petal', vein: 2, tip: '#8aa8ff', line: .8 }); K.ball(0, -13, 1.9, '#ffe89a', { gloss: .6 }); }); }
}, { fit: .93, fx: [[74, 26, 17], [24, 72, 13]] });

// 瀝泉槍: a drop-shaped head with a well through it; the spring hangs inside and winds down the shaft
def('pole', '16:瀝泉槍', (g, K, o, M, G) => {
  const A = K.axis(4, 96, 95, 6), r = K.tint('bright', '#58b0e0', .35), sil = K.ramp('silver'), aq = '#2f9ae0', coil = (L, w) => { K.line(A.line(L), K.al('#0e3a6a', .75), w + 1.6); K.line(A.line(L), aq, w); K.line(A.line(L.map(e => [e[0] - .9, e[1] - .4])), '#d8f4ff', w * .34); };
  for (const u of [8, 26, 44]) coil([[u + 7, 6], [u + 11, 7.6], [u + 14, 3], [u + 15, -4], [u + 14, -7]], 3); K.bar(A, 0, 64, 3.6, 3.6, '#1e4a70', { grain: 'lacquer' }); collars(K, A, [0, 58], 5, 5, sil); for (const u of [4, 22, 40]) coil([[u, -7], [u - 1, -5.6], [u + 3, 0], [u + 7, 5], [u + 8, 7]], 3.6);
  head(K, o, A, [[[66, 4], [72, 14], [84, 18], [97, 13], [110, 6], [130, 0]]], { r, bw: 3, glint: [.7], ridge: 1, light: 0 }); const hole = A.sym([[72, 0], [75, 7], [82, 9.4], [90, 7], [102, 0]], 1), c = A.p(83, 0); g.save(); g.globalCompositeOperation = 'destination-out'; g.fill(hole); g.restore();
  K.fill(hole, K.al('#123c66', .55)); K.line(hole, sil[1], 2); K.line(hole, sil[4], .8); K.ball(c[0], c[1], 6.4, aq, { gloss: 1, sss: '#e0fbff' }); const t = A.p(97, 0); K.fill(K.P(`M${t[0]} ${t[1]} Q${c[0] + 6} ${c[1] - 2} ${c[0] + 3} ${c[1] + 3} L${c[0] - 3} ${c[1] - 3} Q${c[0] + 2} ${c[1] - 6} ${t[0]} ${t[1]}Z`), K.lit(aq, .3)); K.soft(c[0] - 2, c[1] - 2, 4, '#ffffff', .8);
  mpoly(K, A, [[[60, -4], [66, -9], [76, -15]], [[76, -15], [71, -7], [74, 0], [71, 7], [76, 15]], [[76, 15], [66, 9], [60, 4]]], sil, { bevel: 2 }); stud(K, o, A, 66.6, 0, 2.6, null, sil);
  K.back(() => { K.wisp([A.p(68, 6), A.p(56, 16), A.p(44, 14), A.p(34, 22)], 7, aq, .8, '#dff6ff', .4); K.wisp([A.p(68, -8), A.p(58, -15), A.p(46, -12)], 5, aq, .7, '#dff6ff', .4); });
}, { fit: .93, dx: .5, dy: -.5, fx: [[76, 28, 17], [34, 84, 12]] });

// 火尖槍: the head is a fire: tongues of red gold licking back from the point
def('pole', '17:火尖槍', (g, K, o, M, G) => {
  const A = K.axis(4, 96, 95, 6), r = ['#30060a', '#8a1a10', '#cc3a18', '#f0762c', '#ffd488'], gold = K.ramp('gold'), q = A.p(54, 0); K.bar(A, 0, 58, 3.6, 3.6, '#b8281c', { grain: 'lacquer' }); collars(K, A, [0, 26], 4.8, 5, gold); sash(K, q[0], q[1], '#d8301c', [[[-8, -8], [-7, -19], [-18, -27]], [[9, 8], [19, 7], [27, 17]]]);
  const F = (f, k) => f.map(s => s.map(e => [e[0], e[1] * k])), H = [[[60, 5], [62, 13], [70, 20], [81, 21]], [[81, 21], [75, 15], [79, 9.6]], [[79, 9.6], [84, 14], [97, 16]], [[97, 16], [91, 10], [94, 5.4]], [[94, 5.4], [102, 9], [112, 9]], [[112, 9], [110, 4], [131, 0]]];
  head(K, o, A, H, { r, bw: 2.4, damask: 0, light: 0, glint: [], in() { for (const f of [-1, 1]) for (const e of [[66, 6, 82, 14], [80, 4, 96, 11], [94, 2, 110, 6]]) K.line(A.line([[e[0], f * e[1] * .5], [(e[0] + e[2]) / 2 - 1, f * e[1] * 1.6], [e[2], f * e[3]]]), '#ffe08a', 1.2); K.soft(...A.p(72, 0), 13, '#ffb040', .5); K.beam(A.line([[66, 0], [86, 1], [106, -.6], [124, 0]]), '#ffd860', 1.1); } });
  mpoly(K, A, [[[54, -5], [58, -11], [67, -13]], [[67, -13], [64, -5], [72, 0], [64, 5], [67, 13]], [[67, 13], [58, 11], [54, 5]]], gold, { bevel: 2.4 }); stud(K, o, A, 60.6, 0, 3, '#ff4a20', gold);
  K.back(() => { for (const e of [[60, 14, 74, 27, 84, 25], [60, -14, 72, -28, 88, -24], [84, 14, 96, 22, 106, 17]]) K.wisp([A.p(e[0], e[1]), A.p(e[2], e[3]), A.p(e[4], e[5])], 9, '#f0602c', .85, '#ffd884', .35); });
}, { fit: .94, fx: [[70, 32, 18], [26, 62, 12]] });

// 打狗棒: green bamboo worn smooth by beggars, crooked root knob, gourd and patched pouch
def('pole', '18:打狗棒', (g, K, o, M, G) => {
  const A = K.axis(9, 91, 100, 24, -20), c = ['#8a9468', '#7aa050', '#5aa64c', '#4cb458', '#48c46a'][G], ws = [0, 16, 31, 46, 60, 73, 85, 97]; const h = A.p(63, 4);
  for (let i = 0; i < 7; i++) { K.bar(A, ws[i], ws[i + 1], 5.6 - i * .16, 5.4 - i * .16, K.mix(c, i % 2 ? '#d8d870' : '#1e7a50', .1), { grain: 'lacquer', cap: .1, w: t => .94 + .1 * Math.pow(Math.abs(t * 2 - 1), 5) }); if (i) { K.bar(A, ws[i] - 1.4, ws[i] + 1, 6.6 - i * .14, 6.4 - i * .14, K.lit(c, .22), { cap: .1 }); K.line(A.line([[ws[i] - .2, -5.6], [ws[i] + 1, 0], [ws[i] - .2, 5.6]]), K.al(K.shade(c, .75), .8), .8); } }
  const e = A.p(98, 0); K.solid(K.blob([[-8, 4], [-7, -5], [0, -9], [8, -7], [10, 1], [5, 8], [-2, 8]].map(v => [e[0] + v[0], e[1] + v[1]])), K.shade(c, .1), { bevel: 3, in() { for (const v of [[-3, -3], [4, -4], [5, 3], [-1, 4]]) { K.fill(K.ell(e[0] + v[0], e[1] + v[1], 1.8), K.shade(c, .6)); K.line(K.ell(e[0] + v[0], e[1] + v[1], 2.6), K.lit(c, .5), .7); } } });
  K.leaf(...A.p(46, -5), -64, 17, 6, '#6ab84a', { bend: 20 }); K.leaf(...A.p(46, -5), -20, 15, 5, '#58a848', { bend: 26 }); K.line(K.P(`M${h[0] - 6} ${h[1] - 6} C${h[0] - 2} ${h[1] + 6} ${h[0] + 4} ${h[1] + 6} ${h[0] + 5} ${h[1] + 14} M${h[0] - 4} ${h[1] - 6} C${h[0]} ${h[1] + 8} ${h[0] - 8} ${h[1] + 8} ${h[0] - 9} ${h[1] + 19}`), '#7a2a20', 1.8);
  const px = h[0] - 10, py = h[1] + 18; K.cloth(K.P(`M${px - 5} ${py} L${px + 5} ${py} C${px + 13} ${py + 8} ${px + 11} ${py + 20} ${px} ${py + 20} C${px - 11} ${py + 20} ${px - 13} ${py + 8} ${px - 5} ${py}Z`), '#8a6a4a', { silk: 0, in() { K.fill(K.poly([[px - 11, py + 9], [px - 1, py + 7], [px + 1, py + 18], [px - 9, py + 19]]), '#5a7a8a'); K.stitch(K.poly([[px - 10, py + 10], [px - 2, py + 8], [px, py + 17], [px - 8, py + 18]]), '#e8dcc0'); } });
  const x = h[0] + 7, y = h[1] + 13; K.lathe(x, [[y, 1.8], [y + 3, 2.4], [y + 7, 5.4], [y + 11, 3.4], [y + 17, 8.4], [y + 23, 6.4], [y + 25, 3]], '#d8963c', { gloss: 1 }); K.line(K.P(`M${x - 4} ${y + 11.4} Q${x} ${y + 14} ${x + 4} ${y + 11.4}`), RED, 2.4); K.ball(x, y - 1.4, 2.2, '#7a3a20');
}, { dx: -3, fit: .97, fx: [[74, 26, 16], [24, 60, 13]] });

// 如意金箍棒: the iron that once pinned the sea: a black-red pillar with gold ends, standing in the waves it measured
def('pole', '19:如意金箍棒', (g, K, o, M, G) => {
  const A = K.axis(26, 100, 74, 5), au = K.ramp('gold'), T = A.len, W = 11.4, ir = ['#120c10', '#3a1c22', '#742c2c', '#c8644e', '#ffe4cc'], sea = o.els[0] === 'fire' ? '#b0482a' : '#2f7ab0';
  K.bar(A, 0, T - 5, W, W, ir, { cap: 0 }); [40, 47, 53, 61, 67, 73, 80].forEach((u, i, L) => { const v = [-2, -5, 0, 2, -3, 3, 0][i], p = A.p(u, v); if (i) K.line(K.poly([A.p(L[i - 1], [-2, -5, 0, 2, -3, 3, 0][i - 1]), p], true), K.al('#ffd870', .75), .9); K.soft(p[0], p[1], 4.6, '#ffc040', .8); K.fill(K.ell(p[0], p[1], 1.3), '#fff6d0'); });
  K.bar(A, T - 27, T - 2, W * 1.12, W * 1.12, au, { cap: .5 }); for (const u of [T - 29, T - 7]) K.collar(A, u, W * 1.3, 4, au); K.collar(A, T - 35, W * 1.1, 3, au);
  A.at(T - 15, 0, 0, 1, () => { K.relief(K.P('M0 7 L0 1 C-9 3 -9 -6 -3 -6 C-2 -10 3 -10 4 -6 C10 -6 9 3 0 1'), M.trim2, 1.8); }); K.bar(A, 14, 30, W * 1.1, W * 1.1, au, { cap: 0 }); K.collar(A, 30, W * 1.24, 4, au);
  const pool = K.blob([[4, 82], [10, 66], [50, 62], [90, 66], [96, 82], [82, 95], [50, 99], [18, 95]]); K.clip(pool, () => { for (const [y, dx, k] of [[80, 0, .28], [88, 7, 0]]) { const L = [], n = 6, w = 104 / n; let d = `M-10 ${y + 5}`; for (let i = 0; i <= n; i++) { const x = -10 + i * w + dx - w; d += ` C${x + w * .3} ${y + 5} ${x + w * .2} ${y - 7} ${x + w * .75} ${y - 6} C${x + w * .55} ${y - 3} ${x + w * .7} ${y + 4} ${x + w} ${y + 5}`; L.push(x); } const p = K.P(d + ' L104 104 L-10 104Z'), b = K.shade(sea, k); K.fill(p, K.lin(0, y - 6, 0, 100, 0, K.lit(b, .4), .5, b, 1, K.shade(b, .4))); K.line(p, '#0e2438', 1.1); for (const x of L) { K.line(K.P(`M${x + w * .2} ${y + 3} C${x + w * .3} ${y - 3} ${x + w * .5} ${y - 5.4} ${x + w * .75} ${y - 5.4}`), '#f0faff', 1.8); K.line(K.P(`M${x + w * .36} ${y + 5} C${x + w * .44} ${y} ${x + w * .52} ${y - 1.6} ${x + w * .6} ${y - 2}`), K.al('#d8f0ff', .7), 1); } } }); K.line(K.P('M8 90 C18 96 34 99.4 50 99.4 C66 99.4 82 96 92 90'), '#0e2438', 1.2);
  for (const e of [[14, 70, 2.2], [48, 72, 1.8], [54, 78, 1.4], [84, 74, 2]]) K.ball(e[0], e[1], e[2], '#d8f0ff', { gloss: 1, line: .7 });
}, { fit: .93, dy: 1, fx: [[84, 44, 13], [16, 48, 12]] });

// 九齒釘耙: nine long teeth in a dragon-boned crossbar
def('pole', '20:九齒釘耙', (g, K, o, M, G) => {
  const A = K.axis(4, 97, 92, 9), gold = K.ramp('gold'), r = K.tint('bright', '#ffd890', .22); K.bar(A, 0, 62, 4, 4, '#4a2c1c', { grain: 'lacquer' }); collars(K, A, [0, 26], 5.4, 6, gold); wound(K, A, 34, 48, 5, '#8a2c22');
  for (let i = -4; i <= 4; i++) { const v = i * 8.7, b = 70 - Math.abs(i) * .9, l = 32 - Math.abs(i) * 1.5; mpoly(K, A, [[[b, v - 3], [b + l * .5, v - 2.8 + i * .1], [b + l, v - i * .5]], [[b + l, v - i * .5], [b + l * .5, v + 2.8 + i * .1], [b, v + 3]]], r, { bevel: 1.6, line: 1 }); K.collar(A, b, 3.4, 3, gold); }
  const X = K.axis(...A.p(66, -41), ...A.p(66, 41)); K.bar(X, 0, 82, 5.4, 5.4, gold, { w: t => .8 + .24 * Math.sin(Math.PI * t), in() { for (let u = 6; u < 80; u += 8.6) K.line(X.line([[u, -6], [u + 2, 0], [u, 6]]), K.al(gold[0], .6), 1.1); } }); for (const u of [0, 82]) K.ball(...X.p(u, 0), 5, gold[2], { gloss: 1 });
  mpoly(K, A, [[[54, -5], [60, -12], [68, -13], [74, -6], [76, 0], [74, 6], [68, 13], [60, 12], [54, 5]]], gold, { bevel: 3 }); for (const f of [-1, 1]) A.at(65, f * 5, f * 20, 1, () => K.scroll(0, 3, 9, 0, M.trim2, 1.3, f)); stud(K, o, A, 65, 0, 3.6, null, gold);
}, { fit: .92, dx: 1, dy: -1, fx: [[52, 26, 17], [30, 82, 12]] });

// 盤古斧: the first axe: star-iron edge grown out of raw rock, light in the cracks
def('pole', '21:盤古斧', (g, K, o, M, G) => {
  const A = K.axis(15, 96, 60, 5), gold = K.ramp('gold'), rock = '#7a6a5c', glow = '#ffb040'; K.shadow(36, 96, 22, 4, .4); K.tube(A.map([[0, 0], [24, 1.6], [48, -1], [74, 1], [97, 0]]), 9, 10, '#5a3a28', { w: t => 9.4 + Math.sin(t * 19) * 1.1 }); wound(K, A, 8, 34, 5.6, '#8a6a44', 4.4); K.collar(A, 0, 7, 6, gold, { n: 2 });
  const edge = [[42, 30], [50, 44], [66, 51], [84, 48], [97, 35]], body = K.poly(trace(K, A, [[[60, -5], [58, 10], [42, 30]], edge, [[97, 35], [88, 14], [88, -5]], [[88, -5], [92, -13], [86, -22]], [[86, -22], [76, -18]], [[76, -18], [66, -21], [58, -14]], [[58, -14], [60, -5]]]));
  K.solid(body, rock, { mat: 'stone', bevel: 6, in() { const E = K.poly(trace(K, A, edge), true); K.line(E, '#1c1418', 27); K.line(E, A.along(40, 98, 0, '#8a7050', .25, '#fff0c0', .45, '#d8a850', .62, '#7a5428', .82, '#ffe6a8', 1, '#c89848'), 24); K.line(E, '#fff8e0', 11); K.line(E, K.mix('#c8b088', '#ffffff', .3), 8.4); K.line(E, '#ffffff', 2);
    for (const L of [[[62, 2], [68, 12], [64, 20], [70, 30]], [[86, 4], [80, 12], [84, 22], [80, 31]], [[74, -3], [73, 10], [77, 18]], [[64, -8], [70, -14]], [[84, -7], [80, -15]], [[68, 12], [76, 15]]]) { K.line(K.poly(A.map(L), true), '#2a1610', 3); K.beam(K.poly(A.map(L), true), glow, 1); } } });
  for (const u of [57, 85]) K.collar(A, u, 8, 6, gold, { n: 2 }); const e = A.p(73, 1); K.stud(e[0], e[1], 5, '#e08a30', gold); K.glow(66, 48, 40, glow, .5);
}, { fit: .94, dy: -2, fx: [[84, 74, 14], [20, 34, 13]] });

// 水火棍: the yamen pair, crossed; each half fire-red and half water-black, one end round and one flat
def('pole', '22:水火棍', (g, K, o, M, G) => {
  const red = M.dye('#c23a24'), blk = M.dye('#2c3038');
  for (const [x0, y0, x1, y1] of [[88, 91, 13, 11], [12, 91, 87, 11]]) { const A = K.axis(x0, y0, x1, y1), T = A.len, gr = { grain: G ? 'lacquer' : 'wood', cap: 0 }; K.bar(A, 0, T * .5, 5.2, 5.6, blk, gr); K.bar(A, T * .5, T - 4, 5.6, 6, red, gr);
    mpoly(K, A, [[-3, -6.4], [9, -5.8], [9, 5.8], [-3, 6.4]], M.trim, { bevel: 1.6 }); K.bar(A, T - 13, T, 6.6, 6.6, M.trim, { cap: .8 }); K.collar(A, T * .5 - 2.6, 6.6, 6, M.trim, { n: 2 }); for (const [u, c] of [[T * .26, red], [T * .74, blk]]) K.bar(A, u, u + 3, 5.9, 5.9, c, { cap: 0 }); if (!G) for (let i = 0; i < 5; i++) { const q = A.p(K.rr(14, T - 16), K.rr(-4, 4)); K.soft(q[0], q[1], K.rr(1.5, 3), '#c8a478', .7); } }
  K.rope([[42, 44], [50, 49], [58, 56]], 3.4, M.cord); K.rope([[58, 44], [50, 50], [42, 57]], 3.4, M.cord); K.stud(50, 50, 3.6, G > 1 ? M.gem : '#b08a4a', M.trim);
}, { fx: [[74, 24, 15], [24, 76, 14]] });

// 烏木棍: black ebony with the root left on: the burl is the striking end, polished by hands, ringed with silver
def('pole', '23:烏木棍', (g, K, o, M, G) => {
  const A = K.axis(9, 93, 78, 22), c = ['#38302e', '#322827', '#2c2226', '#281c22', '#261a26'][G], T = A.len; const W = t => .74 + .26 * t;
  K.bar(A, 0, 76, 7.6, 7.6, c, { w: W, grain: 'lacquer', cap: .5, in() { for (let i = 0; i < 7; i++) { const v = K.rr(-6, 6); K.line(A.line([[0, v * .7], [36, v + K.rr(-1, 1)], [78, v * 1.1]]), K.al(i % 2 ? '#0a0609' : '#a8949c', i % 2 ? .6 : .35), .8); } } });
  wound(K, A, 12, 32, 7.2, M.leather, 3.8); K.collar(A, 9, 7.6, 3, M.trim2); K.collar(A, 33, 8, 3, M.trim2);
  const B = A.blob([[70, 0], [72, -7.6], [79, -15], [88, -14], [98, -16], [106, -8], [105, 2], [108, 9], [99, 14], [90, 12], [81, 15], [73, 7.6]]); K.solid(B, c, { bevel: 7, gloss: .9, hi: '#a898a6', lo: '#0c080e', in() {
    for (let i = -3; i <= 3; i++) K.line(A.line([[66, i * 2.2], [80, i * 4], [94, i * 4.6 + (i % 2 ? 2 : -1)], [108, i * 2]]), K.al(i % 2 ? '#0a0609' : '#b4a0ac', i % 2 ? .7 : .42), 1); } });
  { const q = A.p(93, 1), L = [...Array(26)].map((_, i) => { const a = i * .55, r = 8.6 * (1 - i / 28); return [q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r * .8]; }); K.line(K.poly(L, true), '#0a0608', 2.2); K.line(K.poly(L.map(e => [e[0] - .5, e[1] - .7]), true), K.al('#d8c0b8', .7), .8); }
  K.collar(A, 68, 9.2, 5, M.trim, { n: 2 }); if (G > 1) stud(K, o, A, 71, 0, 2.6); if (G > 2) for (const s of [-1, 1]) A.at(78, s * 5, s * 18, 1, () => K.scroll(0, 0, 13, 0, M.trim, 1.5, s));
}, { fx: [[84, 50, 13], [26, 66, 14]] });

// 熟銅棍: warm copper, melon-lobed heads and ribs like bamboo
def('pole', '24:熟銅棍', (g, K, o, M, G) => {
  const A = K.axis(11, 90, 90, 11), r = K.ramp(['#8a5a40', '#b5633b', '#c8683a', '#d8743c', '#e8823e'][G]), T = A.len; K.bar(A, 12, T - 18, 5, 5.4, r, { in() { if (!G) for (let i = 0; i < 6; i++) { const q = A.p(K.rr(14, T - 20), K.rr(-5, 5)); K.soft(q[0], q[1], K.rr(3, 6), '#4a9a80', .6); } } }); for (let u = 24; u < T - 30; u += 13) { K.collar(A, u, 6.8, 2.6, r); }
  for (const [u, w, h] of [[T - 12, 15.4, 15], [6, 10.4, 10]]) { const C = A.p(u, 0); A.at(u, 0, 0, 1, () => { K.metal(K.ell(0, 0, w, h), r, { bevel: 3, matte: !G }); for (const [x, a] of [[-.62, .5], [-.2, .34], [.24, .3], [.64, .55]]) { K.line(K.P(`M0 ${-h} C${x * w * 1.5} ${-h * .7} ${x * w * 1.5} ${h * .7} 0 ${h}`), K.al(r[0], .8), 1.5); K.line(K.P(`M-.8 ${-h} C${x * w * 1.5 - 1.5} ${-h * .7} ${x * w * 1.5 - 1.5} ${h * .7} -.8 ${h}`), K.al(r[4], .65), .9); } K.metal(K.ell(0, -h, w * .36, w * .2), G ? M.trim : r, { bevel: 1 }); }); K.soft(C[0] - w * .35, C[1] - w * .4, w * .42, '#fff2dc', G ? .8 : .3); if (!G) K.soft(C[0] + w * .4, C[1] + 3, w * .5, '#4a9a80', .6); }
  for (const u of [16, T - 32]) K.collar(A, u, 8, 6, G ? M.trim : r, { n: 2 }); if (G > 1) stud(K, o, A, T * .47, 0, 2.6);
}, { fx: [[76, 40, 17], [30, 62, 14]] });

// 鑌鐵棍: watered wootz steel, a pattern like snow and flowing silk, spike and ring at the ends
def('pole', '25:鑌鐵棍', (g, K, o, M, G) => {
  const A = K.axis(10, 91, 93, 8), r = K.ramp(G ? 'steel' : 'iron'), T = A.len, P = A.p(4, 0);
  for (const e of [[-1, 9], [6, 3]]) K.ring(P[0] + e[0], P[1] + e[1] - 4, 6.4, 5, e[0] * 8, 2, M.trim[2]);
  K.bar(A, 6, T - 28, 6, 7, r, { in() { for (let i = 0; i < 15; i++) { const v = -7 + i, L = []; for (let u = 4; u < T - 22; u += 5) L.push([u, v + 1.7 * Math.sin(u * .24 + i * .55) + 1.1 * Math.sin(u * .53 - i)]); K.line(A.line(L), i % 2 ? K.al(r[0], .75) : K.al(r[4], .8), .9); } } });
  head(K, o, A, [[[T - 28, 7.4], [T - 24, 10]], [[T - 24, 10], [T, 0]]], { r, bw: 1.6, damask: 0, glint: [.4], in() { for (let k = 0; k < 5; k++) K.line(A.line([[T - 28 + k * 4, -11], [T - 22 + k * 4, 0], [T - 28 + k * 4, 11]]), K.al(k % 2 ? r[4] : r[0], .6), 1); } });
  for (const u of [T - 36, T * .5 - 3, 14]) K.collar(A, u, 9, 8, G ? M.trim : 'dark', { n: 3 }); K.ball(P[0], P[1], 6, r[2], { gloss: .8 }); if (G > 1) { stud(K, o, A, T * .5 + 1, 0, 2.8); stud(K, o, A, T - 32, 0, 2.4); }
}, { fit: .93, dx: 1, dy: -1, fx: [[72, 38, 17], [32, 60, 14]] });

// 神農骨火丹藥杖: ox horns of the Divine Farmer cradle a burning pill on a staff of vertebrae; gourd and herbs hang below
defFixed('eq_wp_12', (g, K, o, M, G) => {
  const bone = '#e8dcbc', gold = K.ramp('gold'), A = K.axis(28, 97, 47, 42), cx = 52, cy = 27; K.shadow(34, 95, 20, 4, .4); K.bar(A, 0, 57, 3, 3, K.shade(bone, .5));
  for (let i = 0; i < 6; i++) A.at(5 + i * 9, 0, 0, 1, () => { for (const s of [-1, 1]) K.solid(K.P(`M${s * 2} -2 L${s * (8 + i * .4)} -5 L${s * (6.6 + i * .3)} 1 L${s * 2} 2.6Z`), K.shade(bone, .16), { bevel: 1 }); K.solid(K.P('M-4 -4.6 Q0 -3 4 -4.6 L3 0 L4.6 4.2 Q0 5.8 -4.6 4.2 L-3 0Z'), bone, { bevel: 1.8 }); });
  K.back(() => K.soft(cx, cy, 30, '#ff7a2a', .5)); K.flame(cx, cy + 12, 25, 38, '#f0602c'); for (const s of [-1, 1]) { const H = K.tube([[cx + s * 3, 47], [cx + s * 17, 45], [cx + s * 25, 33], [cx + s * 21, 18], [cx + s * 13, 9]], 11, 1.4, bone, { n: 26, w: t => 11.4 * Math.pow(1 - t, .62) + 1 }); for (const i of [4, 7, 10, 13]) { const q = H[i], p = H[i + 1], dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy), w = 5.4 * Math.pow(1 - i / 26, .62); K.line(K.poly([[q[0] - dy / l * w, q[1] + dx / l * w], [q[0] + dy / l * w, q[1] - dx / l * w]], true), K.al('#8a6a42', .75), 1.1); } K.metal(K.ell(cx + s * 12, 46, 3.4, 6.6, s * -74), gold, { bevel: 1.2 }); }
  K.ball(cx, cy + 3, 9.4, '#d8431c', { gloss: 1, sss: '#ffd070', in() { K.line(K.P(`M${cx - 9} ${cy + 6} C${cx - 3} ${cy - 2} ${cx + 2} ${cy + 11} ${cx + 9} ${cy + 1}`), '#ffe08a', 1.6); K.line(K.P(`M${cx - 6} ${cy - 3} C${cx} ${cy - 8} ${cx + 3} ${cy + 2} ${cx + 8} ${cy - 5}`), '#ffc860', 1.1); } });
  K.metal(K.P(`M${cx - 9} 41 L${cx + 9} 41 C${cx + 8} 49 ${cx + 3} 53 ${cx - 2} 54 C${cx - 7} 52 ${cx - 10} 48 ${cx - 9} 41Z`), gold, { bevel: 2.4 }); K.stud(cx - .6, 46.6, 2.8, '#3fb06a', gold);
  K.line(K.P('M50 53 C58 54 62 56 64 62 M46 54 C40 58 30 54 24 60'), '#7a2a20', 1.6); K.lathe(65, [[62, 1.8], [65, 2.6], [69, 6], [73, 3.8], [80, 9.6], [87, 7.4], [89.6, 3.4]], '#c87a34', { gloss: 1 }); K.line(K.P('M60.6 73.4 Q65 76 69.4 73.4'), RED, 2.6); K.ball(65, 60.6, 2.4, '#6a3420');
  for (const e of [[232, 17, 5, '#4f9a50'], [206, 22, 6, '#6ab04a'], [178, 23, 6, '#5aa64c'], [152, 18, 5, '#3f9058']]) K.leaf(23, 59, e[0], e[1], e[2], e[3], { vein: 1, bend: 14 }); K.bloom(22, 62, 6.4, 6, '#c8a8f0', { eye: '#f0c850', vein: 0 }); K.bloom(28, 57, 4.4, 6, '#e0ccfa', { eye: '#f0c850', vein: 0 });
}, { fx: [[80, 24, 11], [30, 34, 11]] });
