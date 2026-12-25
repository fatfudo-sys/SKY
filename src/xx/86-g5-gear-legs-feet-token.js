// 86-g5-gear-legs-feet-token.js — 裝備圖像：下裳 20、鞋履 20、令牌 21，與固定裝備 eq_lg_*、eq_ft_*、token、letter（docs/modules/gearicons.md）
const XX = window.XX; if (!XX || !XX.gearIcons) return;
const { def, defFixed, FIX } = XX.gearIcons, TAU = Math.PI * 2, RAD = Math.PI / 180;
/** Painters here take (g, K, o, M = materials, G = grade 0–4). */
const wrap = f => (g, K, o) => f(g, K, o, o.mat, o.g), legs = (n, f, q) => def('legs', n, wrap(f), q), feet = (n, f, q) => def('feet', n, wrap(f), q), token = (n, f, q) => def('token', n, wrap(f), q);

// =====================================================================================================
// shared parts
// =====================================================================================================
/** Left and right: f(path mapper, side, x mapper). */
const both = (K, f) => { f(K.mir, -1, x => 100 - x); f(d => d, 1, x => x); };
/** Brocade argument for K.cloth: nothing below 玄, gold thread from 地 up. */
const bro = (K, o, kind, s, c) => o.g < 2 ? null : [kind, o.g > 2 ? o.mat.trim[3] : c, s, .32 + .07 * o.g];
const seat = (K, o, x, y, r) => o.g ? K.stud(x, y, r, o.mat.gem) : K.metal(K.ell(x, y, r), 'iron', { matte: 1, bevel: 1 });
/** Dark inside of a garment or boot at its opening. */
const inside = (K, x0, x1, y, h, c) => { const m = (x0 + x1) / 2, p = K.P(`M${x0} ${y} Q${m} ${y - h} ${x1} ${y} Q${m} ${y + h} ${x0} ${y}Z`); K.fill(p, K.lin(x0, y, x1, y, 0, K.shade(c, .75), 1, K.shade(c, .45))); K.line(p, K.al(K.shade(c, .85), .7), .8); };
/** Cloth with tapered folds: each [x0, y0, cx, cy, x1, y1, width] is a wedge, wide at the first point, with its lit neighbour. */
const cloth = (K, p, c, q) => {
  const F = q.folds || []; K.cloth(p, c, Object.assign({}, q, { folds: null, in() {
    if (q.in) q.in(); for (const e of F) { const w = (e[6] || 3), v = d => K.lock(e[0] + d, e[1], e[2] + d, e[3], e[4] + d * .5, e[5], w * .8); K.fill(v(-w * .9), K.al(K.lit(c, .7), .2)); K.fill(v(0), K.al(K.shade(c, .7), .24)); K.fill(K.lock(e[0] + w * .3, e[1], e[2] + w * .3, e[3], e[4], e[5], w * .4), K.al(K.shade(c, .8), .3)); }
    const b = p.b; K.fill(p, K.lin(b[0], 0, b[2], 0, 0, K.al('#fff6e0', .1), .4, K.al('#fff6e0', 0), .6, K.al(K.shade(c, .8), 0), 1, K.al(K.shade(c, .8), .3)));
  } }));
};
/** Bow: two loops, two tails of length len. */
const bow = (K, x, y, s, c, len, sway) => {
  const w = sway || 0; K.ribbon([[x, y], [x - 3 * s, y + len * .35], [x - s + w, y + len * .68], [x - 4 * s + w, y + len]], 3 * s, c, { turns: 2 }); K.ribbon([[x, y], [x + 3 * s, y + len * .3], [x + 1.4 * s + w, y + len * .6], [x + 4 * s + w, y + len * .88]], 3 * s, K.shade(c, .1), { turns: 2, ph: 1.4 });
  for (const e of [1, -1]) { const X = v => x + v * s * e, Y = v => y + v * s; K.solid(K.P(`M${x} ${y} C${X(4)} ${Y(-6)} ${X(10)} ${Y(-5)} ${X(10)} ${Y(-.6)} C${X(10)} ${Y(3.4)} ${X(4)} ${Y(2.8)} ${x} ${y}Z`), e < 0 ? c : K.shade(c, .12), { bevel: 1.6 * s, in() { K.crease([[x, y, X(4), Y(-1.4), X(8), Y(-1.6), 1.4 * s]], c); } }); }
  K.solid(K.ell(x, y, 2 * s, 2.3 * s), c, { bevel: s });
};
/** Pleated skirt between a waist curve and a hem curve (left to right). q: k (.5 straight, less = bell), z (depth of the pleats at the hem), dk, alt (colour of every other pleat), col(t), foot (colour at the hem), in(base decoration under the pleat shading). */
const skirt = (K, o, T, B, n, c, q) => {
  q = q || {}; const g = K.g, N = n * 2, A = K.curve(T, N), H = K.curve(B, N), k = q.k == null ? .38 : q.k, z = q.z == null ? 1.6 : q.z, pt = i => [A[i][0] + (H[i][0] - A[i][0]) * k, (A[i][1] + H[i][1]) / 2]; for (let i = 0; i <= N; i++) if (i % 2) H[i][1] -= z; else H[i][1] += z * .4;
  const col = (a, b) => { const p = new Path2D(), u = pt(a), v = pt(b); p.moveTo(...A[a]); p.quadraticCurveTo(...u, ...H[a]); for (let i = a + 1; i <= b; i++) p.lineTo(...H[i]); p.quadraticCurveTo(...v, ...A[b]); for (let i = b - 1; i > a; i--) p.lineTo(...A[i]); p.closePath(); const L = [A[a], A[b], H[a], H[b]]; p.b = [Math.min(...L.map(e => e[0])), A[a][1], Math.max(...L.map(e => e[0])), Math.max(...H.map(e => e[1]))]; return p; }, P = col(0, N);
  const lo = P.b[3], hi = P.b[1], tone = e => q.foot ? K.lin(0, hi, 0, lo, 0, K.shade(e, .1), .35, e, 1, q.foot) : K.lin(0, hi, 0, lo, 0, K.shade(e, .16), .4, e, 1, K.lit(e, .1));
  for (let i = 0; i < n; i++) { const e = q.col ? q.col((i + .5) / n) : q.alt && i % 2 ? q.alt : c; K.fill(col(i * 2, i * 2 + 2), tone(e)); } g.save(); g.clip(P); if (q.in) q.in(H, A, P);
  const d = q.dk == null ? .42 : q.dk, D = K.shade(c, .82), S = o.mat.sheen;
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, a = col(i * 2 + 1, i * 2 + 2), l = col(i * 2, i * 2 + 1); K.fill(a, K.lin(0, hi, 0, lo, 0, K.al(D, d * 1.15), .75, K.al(D, d * .8), 1, K.al(D, d))); K.fill(l, K.al('#fff6e4', Math.max(0, .26 - t * .22) + S * .06)); if (t > .4) K.fill(l, K.al(D, (t - .4) * .55)); const u = pt(i * 2), e = new Path2D(); e.moveTo(...A[i * 2]); e.quadraticCurveTo(...u, ...H[i * 2]); K.line(e, K.al(D, .5), .7); if (S) { g.translate(1.1, 0); K.line(e, K.al('#ffffff', S * (.75 - t * .5)), .7); g.translate(-1.1, 0); } }
  g.restore(); K.line(P, K.al(K.shade(c, .85), .75), 1); return { H, A, P };
};
/** Straps around a limb: from (x0, y) to (x1, y) with a sag and a buckle at bx. */
const strap = (K, o, x0, x1, y, w, c, bx, sag) => { K.hem([[x0, y], [(x0 + x1) / 2, y + (sag == null ? 3 : sag)], [x1, y]], w, c, { pat: 'none' }); if (bx != null) { const by = y + (sag == null ? 3 : sag) * .9 + w / 2, h = w * .5 + 1.2; K.metal(K.rrect(bx - h, by - h, h * 2, h * 2, 1.4), o.mat.trim, { bevel: 1.2, matte: !o.g }); K.solid(K.rrect(bx - h * .45, by - h * .5, h * .9, h, .4), K.shade(c, .5), { bevel: 0 }); } };

// =====================================================================================================
// 下裳 legs
// =====================================================================================================
// 綁腿褲: slim trousers, calves bound with overlapping strips up to the knee, tied with cord
legs('0:綁腿褲', (g, K, o, M, G) => {
  const c = M.dye(o.c || '#566a7e'), b = ['#b8a684', '#d8c8a0', '#e6dcc4', '#ead8b0', '#f4ead0'][G]; K.shadow(50, 94, 34, 4, .4); inside(K, 31, 69, 12, 3, c);
  both(K, (m, s, X) => {
    cloth(K, K.P(m('M50 12 L69 12 C78 26 82 44 79 62 L60 64 C58 54 54 46 50 42Z')), c, { brocade: bro(K, o, 'coin', 9, K.lit(c, .5)), folds: [[X(62), 18, X(68), 38, X(66), 60, 3.4], [X(54), 34, X(60), 44, X(63), 60, 3], [X(72), 24, X(76), 42, X(75), 60, 2.4]] });
    if (o.patch && s > 0) { K.at(70, 38, 10, 1, () => { cloth(K, K.P('M-7 -7 L7 -8 L8 7 L-7 8Z'), K.mix(c, '#a07a4a', .6), { bevel: 1 }); K.stitch(K.P('M-6 -6 L6 -7 L7 6 L-6 7Z'), '#e8d8b0'); }); }
    K.solid(K.P(m('M60 60 L80 60 C80 72 76 82 75 92 L62 92 C62 80 59 70 60 60Z')), K.shade(b, .5), { bevel: 3 });
    for (let i = 0; i < 6; i++) { const y = 88 - i * 5.4, w = 6.8 + i * .62, x = 68.6 + i * .25; K.solid(K.P(m(`M${x - w} ${y - 1.6} Q${x} ${y - 1} ${x + w} ${y - 5.6} L${x + w + .2} ${y + .6} Q${x} ${y + 5.6} ${x - w} ${y + 4.6}Z`)), i % 2 ? b : K.shade(b, .1), { bevel: 1.5 }); }
    K.rope([[X(58.6), 59], [X(69), 62.6], [X(81), 58]], 2.6, M.cord); K.ribbon([[X(78), 60], [X(84), 66], [X(82), 74]], 2.4, M.cord, { turns: 1 }); if (G > 1) seat(K, o, X(70), 61.6, 2.2);
  });
  K.hem([[29.6, 10], [50, 14], [70.4, 10]], 7.6, K.shade(c, .35)); K.ribbon([[49, 19], [46, 28], [48, 36]], 3, b, { turns: 1 }); K.ribbon([[51, 19], [54, 26], [52.6, 33]], 3, K.shade(b, .15), { turns: 1 }); K.solid(K.ell(50, 17.6, 3, 2.6), b, { bevel: 1 });
}, { fx: [[84, 30, 13], [16, 40, 12]] });

// 燈籠褲: ballooning silk legs gathered into tight ankle cuffs
legs('1:燈籠褲', (g, K, o, M, G) => {
  const c = M.dye('#b04a3a'), k = M.dye('#2c3a56'); K.shadow(50, 94, 40, 4, .4); inside(K, 33, 67, 13, 3, c);
  both(K, (m, s, X) => {
    cloth(K, K.P(m('M49 13 L67 13 C82 22 97 42 97 60 C97 74 88 82 82 85 L68 86 C56 82 52 68 50 50Z')), c, { bevel: 8, brocade: bro(K, o, 'cloud', 15, K.lit(c, .5)), folds: [[X(60), 16, X(68), 46, X(72), 84, 4], [X(64), 16, X(84), 44, X(78), 84, 4.6], [X(66), 17, X(96), 46, X(81), 83, 3.6], [X(54), 24, X(56), 56, X(70), 84, 3.4], [X(51), 50, X(57), 70, X(68), 85, 2.6]] });
    K.soft(X(80) - 3, 50, 11, '#ffffff', .12 + .3 * M.sheen, 1.5);
    K.hem(s > 0 ? [[67, 83], [75, 86], [83, 82.4]] : [[17, 82.4], [25, 86], [33, 83]], 8.4, k); if (G > 1) seat(K, o, X(75), 90, 2);
  });
  K.hem([[31, 10], [50, 14], [69, 10]], 8, k); bow(K, 50, 19, .8, G > 1 ? M.cord : '#d8c8a0', 26);
}, { fx: [[90, 26, 12], [10, 30, 12]] });

// 馬褲: riding breeches: wings at the thigh, tight below the knee, leather seat patches, buttoned calves
legs('2:馬褲', (g, K, o, M, G) => {
  const c = M.dye('#8a7a56'), l = M.leather; K.shadow(50, 94, 30, 4, .4); inside(K, 33, 67, 13, 3, c);
  both(K, (m, s, X) => {
    cloth(K, K.P(m('M50 13 L67 13 C82 17 95 32 88 48 C84 57 76 60 75 67 C75 78 72 86 72 93 L59 93 C58 80 57 66 53 52 L50 44Z')), c, { bevel: 6, brocade: bro(K, o, 'coin', 10, K.lit(c, .5)), folds: [[X(68), 18, X(84), 32, X(78), 54, 4], [X(62), 18, X(70), 36, X(72), 56, 3.4], [X(84), 50, X(74), 54, X(66), 56, 2.6]] });
    K.leather(K.P(m('M50 38 C58 42 68 50 70 60 C70 72 66 82 65.6 93 L59 93 C58 80 57 66 53 52 L50 44Z')), l, { bevel: 2, stitch: [K.P(m('M52 40.6 C59 44 66.6 51.6 68.4 60 C68.4 72 65 82 64.2 92'))] });
    for (let i = 0; i < 5; i++) K.metal(K.ell(X(73.6 - i * .5), 67 + i * 5.2, 1.5), M.trim, { bevel: .8, line: .8, matte: !G });
    K.line(K.P(m('M66 14 C70 26 74 34 73 44')), K.al(K.shade(c, .7), .6), .9);
  });
  K.line(K.P('M50 20 L50 42'), K.al(K.shade(c, .75), .7), 1); K.hem([[31, 10], [50, 14], [69, 10]], 8, K.shade(l, .3), { pat: 'none' });
  K.metal(K.P('M42 12 L58 12 L60 17 L58 23 L42 23 L40 17Z'), M.trim, { bevel: 1.8, matte: !G }); if (G) seat(K, o, 50, 17.6, 2.8); else K.solid(K.rrect(45, 15, 10, 5, 1), K.shade(l, .5), { bevel: 0 });
  for (const s of [-1, 1]) { K.line(K.P(`M${50 + s * 14} 20 L${50 + s * 15} 27`), K.shade(l, .3), 2.4); K.ring(50 + s * 15.4, 30, 3, 3.2, 0, 1.2, M.trim[2]); }
}, { fx: [[90, 62, 12], [12, 62, 11]] });

// 羅漢褲: monk's trousers in a horse stance: baggy to the knee, white stockings laced crosswise, sash hanging in the middle
legs('3:羅漢褲', (g, K, o, M, G) => {
  const c = M.dye('#c08a34'), w = ['#c8bea4', '#e8e0cc', '#f0ece0', '#f6f0e0', '#fbf6ea'][G], sa = M.dye('#8a3a2a'); K.shadow(50, 94, 42, 4, .4); inside(K, 35, 65, 16, 3, c);
  both(K, (m, s, X) => {
    cloth(K, K.P(m('M72 56 L90 55 C91 68 86 80 86 90 L72 91 C72 80 69 68 72 56Z')), w, { bevel: 4 });
    for (let i = 0; i < 4; i++) for (const e of [0, 1]) { const y = 60 + i * 8, a = 71.4 + i * .3, b = 90 - i * 1.3, p = K.P(m(e ? `M${a} ${y} L${b} ${y + 8}` : `M${b} ${y} L${a} ${y + 8}`)); K.line(p, K.shade(sa, .55), 2.6); K.line(p, K.lit(sa, .12), 1.6); }
    K.hem(s > 0 ? [[71, 87.6], [79, 89], [87.4, 86.6]] : [[12.6, 86.6], [21, 89], [29, 87.6]], 5, sa, { pat: 'none' });
    cloth(K, K.P(m('M49 15 L64 15 C80 18 97 32 98 46 C98 56 92 61 84 61 L70 60 C64 56 58 55 49 56Z')), c, { bevel: 8, brocade: bro(K, o, 'coin', 12, K.lit(c, .5)), folds: [[X(62), 20, X(80), 28, X(88), 56, 4.4], [X(56), 24, X(68), 40, X(78), 58, 4], [X(50), 42, X(60), 46, X(70), 58, 3.4], [X(68), 19, X(90), 28, X(95), 46, 3.4]] });
  });
  K.hem([[32, 9], [50, 12.4], [68, 9]], 6, w, { pat: 'none' }); K.hem([[32, 14.6], [50, 18], [68, 14.6]], 7, sa);
  cloth(K, K.P('M44 23 L56 23 C57 44 58 62 60 78 L50 82 L41 78 C43 60 44 44 44 23Z'), sa, { bevel: 3, folds: [[48, 24, 47, 50, 46, 76, 2.4], [53, 24, 54, 50, 55, 76, 2.4]] }); K.hem([[41, 78], [50, 82], [60, 78]], -5, G > 2 ? M.trim[2] : K.lit(sa, .2)); K.solid(K.P('M43 17 C48 15 53 15 57 17 L56 26 C52 28 48 28 44 26Z'), sa, { bevel: 2 }); if (G) seat(K, o, 50, 21.6, 2.6);
}, { fx: [[88, 22, 12], [12, 22, 12]] });

// 百褶裙: knife pleats of two colours opened like a fan
legs('4:百褶裙', (g, K, o, M, G) => {
  const c = M.dye('#a8323a'), w = M.dye('#e6d2a8'); K.shadow(50, 95, 38, 4, .4);
  skirt(K, o, [[34, 20], [50, 23], [66, 20]], [[4, 72], [24, 87], [50, 93], [76, 87], [96, 72]], 14, c, { alt: w, k: .42, z: 2.6, in(H) { K.hem(H.filter((e, i) => i % 4 === 0), -8, K.shade(c, .3)); if (G > 1) K.line(K.poly(K.offset(H.filter((e, i) => i % 4 === 0), -12), true), M.trim[3], 1); } });
  K.hem([[32.6, 11], [50, 14], [67.4, 11]], 11, G ? w : K.shade(w, .1), { edge: G ? c : 'iron' });
  for (const s of [-1, 1]) K.ribbon([[50 + s * 17, 17], [50 + s * 27, 20], [50 + s * 31, 32], [50 + s * 39, 38]], 3.4, w, { turns: 2 }); if (G) { seat(K, o, 50, 19.6, 3); if (G > 2) for (const s of [-1, 1]) K.scroll(50 + s * 5, 23, 9, s * 90, M.trim, 1.2, s); }
}, { fx: [[84, 44, 12], [16, 46, 12]] });

// 襦裙: chest-high skirt, slender and long, with a bow and a scarf looping round both sides
legs('5:襦裙', (g, K, o, M, G) => {
  const c = M.dye('#5f9a7c'), sh = M.dye('#e0a070'), b = M.dye('#c8503c'); K.shadow(50, 95, 30, 4, .4);
  K.ribbon([[37, 9], [18, 20], [8, 42], [20, 60], [10, 78], [16, 93]], t => 6 + 2 * Math.sin(t * 6), K.shade(sh, .16), { turns: 4, edge: G > 1 ? M.trim[3] : null });
  skirt(K, o, [[38, 22], [50, 24], [62, 22]], [[22, 91], [50, 95], [78, 91]], 9, c, { k: .3, dk: .34, foot: K.lit(c, .45), in(H, A, P) { if (G > 1) K.brocade([20, 52, 80, 84], 'lotus', G > 2 ? M.trim[3] : '#ffffff', 13, .5); K.hem([[20, 91.6], [50, 95.6], [80, 91.6]], -5, K.shade(c, .4)); } });
  K.hem([[36.6, 9], [50, 12], [63.4, 9]], 14, b); if (G > 1) K.brocade([38, 12, 62, 24], 'lotus', M.trim[3], 9, .8);
  K.ribbon([[63, 9], [84, 16], [93, 36], [80, 56], [92, 72], [86, 92]], t => 6.4 + 2 * Math.sin(t * 6 + 1), sh, { turns: 4, edge: G > 1 ? M.trim[3] : null });
  bow(K, 50, 25, .86, G ? '#f0e2c0' : '#c8b890', 48, 1); if (G) seat(K, o, 50, 25, 1.9);
}, { fx: [[88, 24, 11], [12, 64, 11]] });

// 戰裙: two skirts of lamellar over a cloth lining, war belt with a boss, pointed tongue in front
legs('6:戰裙', (g, K, o, M, G) => {
  const c = M.dye('#9a2e26'), r = ['iron', 'steel', 'steel', 'gold', 'bright'][G], l = M.leather; K.shadow(50, 94, 40, 5, .4);
  cloth(K, K.P('M34 20 L66 20 L74 86 C60 92 40 92 26 86Z'), K.shade(c, .4), { folds: [[44, 30, 40, 60, 40, 90, 3], [58, 30, 62, 60, 62, 90, 3]] });
  cloth(K, K.P('M42 20 L58 20 L62 80 L50 94 L38 80Z'), c, { brocade: bro(K, o, 'cloud', 12, K.lit(c, .5)), folds: [[47, 26, 45, 56, 46, 82, 2.6], [54, 26, 55, 56, 54, 84, 2.4]] }); K.hem([[38, 78], [50, 92.6], [62, 78]], -4.4, K.shade(c, .5), { pat: 'none' });
  both(K, (m, s, X) => {
    const p = K.P(m('M52 19 L70 19 C82 34 92 56 94 78 C84 86 72 89 61 88 C58 64 55 40 52 19Z')); K.solid(p, K.shade(l, .4), { bevel: 0 }); K.clip(p, () => K.armor([s > 0 ? 50 : 3, 20, s > 0 ? 97 : 50, 90], 'lamellar', 8.6, r)); K.bevel(p, K.ramp(r)[2], 7);
    const H = [[94, 78], [79, 86], [61, 88]].map(e => [X(e[0]), e[1]]), W = [[52, 20], [56, 52], [61.6, 88]].map(e => [X(e[0]), e[1]]); K.hem(s > 0 ? H : H.reverse(), s > 0 ? 5 : 5, c); K.hem(W, s * -3.6, l, { pat: 'none' });
    K.line(p, '#1a1014', .9);
  });
  K.hem([[28, 11], [50, 15], [72, 11]], 11, K.shade(l, .2), { pat: 'none' }); for (const s of [-1, 1]) for (const x of [9.6, 17]) K.metal(K.rrect(50 + s * x - 2.6, 14.4 - x * .1, 5.2, 8, 1), M.trim, { bevel: 1, matte: !G });
  K.metal(K.ell(50, 20, 8.4, 8), M.trim, { bevel: 2.6, matte: !G }); if (G) { K.stud(50, 20, 3.6, M.gem); } else K.metal(K.ell(50, 20, 4), 'iron', { matte: 1, bevel: 2 }); if (G > 1) for (let i = 0; i < 8; i++) K.metal(K.ell(50 + Math.sin(i * .785) * 6.2, 20 - Math.cos(i * .785) * 6, .9), M.trim2, { bevel: .4, line: .5 });
}, { fx: [[86, 34, 12], [14, 34, 12]] });

// 獸皮裙: one spotted hide wound round the hips, the fur side out, the tail left on, pinned with a bone
legs('7:獸皮裙', (g, K, o, M, G) => {
  const c = M.dye('#c08a48'), d = K.shade(c, .32), sp = '#3e2418'; K.shadow(50, 93, 38, 5, .4);
  const T = [[66, 24], [84, 36], [92, 56], [86, 74], [90, 88]]; K.tube(T, 8, 6, c, { n: 24 }); K.curve(T, 9).slice(3).forEach((q, i) => K.fill(K.ell(q[0], q[1], 4.2, i > 4 ? 3.4 : 1.7, i > 4 ? 0 : 20), K.al(sp, .9)));
  K.fur(K.P('M34 18 L69 18 C76 36 82 54 85 70 L77 77 L71 72 L63 84 L54 76 L44 84 L36 74 L26 78Z'), d, { n: 110, dir: 182, len: 7, bevel: 6 });
  const p = K.P('M29 18 L70 18 C74 32 72 48 62 62 C57 70 52 78 49 91 L41 80 L33 90 L27 78 L19 84 L10 70 C15 50 22 32 29 18Z'); K.fur(p, c, { n: 150, dir: 188, len: 6.5, bevel: 7 });
  const ros = (x, y, r, a) => { for (let i = 0; i < 4; i++) { const t = a + i * 1.75; K.fill(K.ell(x + Math.cos(t) * r, y + Math.sin(t) * r * .84, r * .62, r * .36, t / RAD + 90), sp); } K.soft(x, y, r * .8, '#8a5020', .7); };
  K.clip(p, () => { [[33, 32, 3.6, 0], [47, 34, 3.8, 1], [60, 33, 3.4, 2], [25, 47, 3.8, 2.4], [40, 49, 4.2, .6], [56, 48, 3.8, 1.7], [19, 62, 3.8, .3], [33, 65, 4.2, 1.9], [48, 63, 3.8, 2.8], [27, 78, 3.2, 1], [42, 78, 3.4, .2]].forEach(e => ros(...e)); K.soft(66, 60, 12, '#2a140c', .5); });
  K.furTrim([[71, 20], [73, 38], [64, 58], [54, 72], [49, 90]], 6.4, '#ecdcb8', { n: 26 });
  K.leather(K.P('M27 11 C42 16 58 16 73 11 L75 23 C58 28.6 42 28.6 25 23Z'), M.leather, { bevel: 2.6, stitch: [K.P('M28 13.6 C42 18 58 18 72 13.6'), K.P('M27 21 C42 26 58 26 73 21')] });
  K.bone(54, 40, 78, 30, 4.6, '#f2e8cc'); K.rope([[63, 24], [70, 32], [62, 41]], 2.2, '#d8bc80'); for (const x of G ? [35, 50] : []) seat(K, o, x, 20, 2.7); if (G > 2) K.relief(K.P('M27 17.4 C42 22 58 22 73 17.4'), M.trim, 1.3);
}, { fx: [[84, 24, 12], [14, 38, 12]] });

/** One long sheer panel hanging from (x, y): point down, both edges visible, light through the middle. */
const sheer = (K, x, y, a, len, w, c, al, bend) => { const r = a * RAD, q = K.curve([[x, y], [x + Math.sin(r) * len * .5 + (bend || 0), y + Math.cos(r) * len * .5], [x + Math.sin(r) * len, y + Math.cos(r) * len]], 16), f = t => w * .5 * (t < .55 ? .3 + t * 1.27 : Math.pow(Math.max(0, 1 - (t - .55) / .45), .75)), p = K.strip(q, t => -f(t), f, 16); K.fill(p, K.lin(x, y, q[16][0], q[16][1], 0, K.al(K.shade(c, .3), al), .5, K.al(c, al * .8), 1, K.al(K.lit(c, .5), al))); K.fill(K.strip(q, 0, f, 16), K.al(K.shade(c, .5), al * .34)); K.line(K.strip(q, t => -f(t) * .5, t => -f(t) * .22, 16), K.al('#ffffff', .4), .6); K.line(p, K.al(K.shade(c, .55), .85), .9); K.line(K.strip(q, t => -f(t) * .92, t => f(t) * .92, 16), K.al('#ffffff', .5), .5); };
// 冰綃裙: layers of transparent ice gauze ending in points like icicles, crystal girdle
legs('8:冰綃裙', (g, K, o, M, G) => {
  const c = M.dye('#8fd0ec'), w = '#dff4fc'; K.shadow(50, 95, 30, 4, .3);
  for (const e of [[-31, 80, 24], [31, 80, 24], [-20, 80, 24], [20, 80, 24], [0, 76, 26]]) sheer(K, 50 + e[0] * .22, 22, e[0], e[1] * .92, e[2], K.shade(c, .3), .82, e[0] * .2);
  for (const e of [[-26, 66, 20], [26, 66, 20], [-10, 70, 21], [11, 68, 21]]) sheer(K, 50 + e[0] * .3, 22, e[0], e[1] * .95, e[2], c, .72, e[0] * .24);
  for (const e of [[-34, 44, 16], [34, 44, 16], [-17, 48, 17], [17, 46, 17], [0, 52, 18]]) sheer(K, 50 + e[0] * .26, 20, e[0], e[1], e[2], w, .8, e[0] * .2);
  K.hem([[35, 12], [50, 15], [65, 12]], 10, K.shade(c, .35), { pat: 'none', edge: M.trim });
  for (let i = -2; i <= 2; i++) { const x = 50 + i * 6.6, y = 21 - Math.abs(i) * .7, s = 1 - Math.abs(i) * .14, L = [[-3.4, -5], [0, -8], [3.4, -5], [3, 5], [0, 12], [-3, 5]].map(e => [x + e[0] * s, y + e[1] * s]); if (G || !i) K.gem(L, i ? '#a8def4' : M.gem, { table: .4 }); }
  if (G > 1) for (const e of [[27, 78], [73, 78], [50, 90], [38, 84], [62, 84]]) K.spark(e[0], e[1], 4, '#ffffff');
}, { fx: [[84, 30, 11], [14, 30, 11]] });

// 紫綃裙: violet silk swept to one side, sheer overlay gathered to a brooch on the hip
legs('9:紫綃裙', (g, K, o, M, G) => {
  const c = M.dye('#6a3a92'), p = M.dye('#b48ad8'); K.shadow(56, 95, 38, 4, .4);
  skirt(K, o, [[36, 20], [50, 22], [62, 20]], [[20, 84], [34, 93], [56, 91], [76, 94], [97, 82]], 10, c, { k: .22, z: 2, foot: K.lit(c, .28), in(H) { K.hem(H.filter((e, i) => i % 4 === 0), -5, K.shade(c, .4)); if (G > 1) K.brocade([20, 40, 97, 84], 'lotus', G > 2 ? M.trim[3] : p, 13, .42); } });
  const q = K.P('M36 18 C30 34 22 50 8 62 C16 66 20 74 18 82 C30 78 38 80 44 74 C50 66 58 50 63 30 C60 24 48 22 36 18Z'); g.save(); g.globalAlpha = .82; cloth(K, q, p, { bevel: 3, silk: .7, folds: [[62, 30, 40, 44, 14, 63, 3.4], [62, 32, 44, 54, 20, 76, 3.4], [62, 34, 52, 58, 36, 76, 3], [58, 27, 42, 32, 28, 42, 2.4]] }); g.restore(); K.line(K.P('M8 62 C16 66 20 74 18 82 C30 78 38 80 44 74'), G > 1 ? M.trim[3] : K.lit(p, .5), 1.4);
  K.ribbon([[63, 30], [74, 38], [70, 52], [82, 62], [78, 74]], 4.4, p, { turns: 3, edge: G > 2 ? M.trim[3] : null });
  K.hem([[34.6, 11], [50, 14], [63.6, 11]], 9, K.shade(c, .35)); K.metal(K.blob([[63, 19], [69, 23], [70, 30], [63, 35], [56, 30], [57, 23]]), M.trim, { bevel: 2, matte: !G }); if (G) K.stud(63, 27, 3.4, M.gem, null, { rim: 0 }); if (G > 1) K.beads([[63, 34], [66, 44], [60, 54]], 7, 1.2, '#f4e8ff');
}, { fx: [[88, 40, 12], [14, 34, 11]] });

// 霓裳裙: a dancer's turn: the hem rises in waves, bands of dawn colours, an upper tier and strings of beads
legs('10:霓裳裙', (g, K, o, M, G) => {
  const R = ['#c84e5e', '#e0906a', '#ecd2a0', '#8cc0a4', '#5a9cba', '#6472b4', '#a05c9c'].map(M.dye), at = t => { const v = t * 6, i = Math.min(5, v | 0); return K.mix(R[i], R[i + 1], v - i); }, c = R[5]; K.shadow(50, 94, 40, 4, .35);
  K.fill(K.blob([[4, 60], [20, 52], [50, 50], [80, 52], [96, 60], [84, 74], [50, 80], [16, 74]]), K.lin(4, 0, 96, 0, 0, K.shade(R[0], .55), .5, K.shade(R[3], .6), 1, K.shade(R[6], .6)));
  skirt(K, o, [[40, 20], [50, 22], [60, 20]], [[3, 58], [13, 76], [27, 72], [39, 88], [54, 80], [68, 91], [80, 75], [90, 78], [97, 56]], 16, c, { k: .3, z: 1.4, col: at, dk: .36, in(H) { const L = H.filter((e, i) => i % 2 === 0); K.line(K.poly(L, true), K.al('#fff6e0', .85), 3.4); K.line(K.poly(K.offset(L, -5), true), G > 1 ? M.trim[3] : K.al('#ffffff', .7), 1); if (G > 1) K.brocade([4, 40, 96, 88], 'crane', '#ffffff', 14, .34); } });
  skirt(K, o, [[40, 19], [50, 21], [60, 19]], [[18, 46], [28, 56], [40, 52], [50, 62], [61, 53], [72, 57], [82, 44]], 11, R[6], { k: .34, z: 1, col: t => K.lit(at(1 - t), .32), dk: .3, in(H) { K.line(K.poly(H.filter((e, i) => i % 2 === 0), true), G > 1 ? M.trim[3] : '#fff6e0', 2.2); } });
  K.hem([[38.6, 10], [50, 13], [61.4, 10]], 9, K.shade(R[0], .3)); for (const s of [-1, 1]) K.ribbon([[50 + s * 11, 16], [50 + s * 24, 9], [50 + s * 35, 20], [50 + s * 45, 13]], t => 4.6 - t, s < 0 ? K.lit(R[1], .3) : K.lit(R[4], .3), { turns: 3 });
  if (G) { K.stud(50, 18.6, 3.4, M.gem); for (const s of [-1, 1]) K.beads([[50 + s * 2, 24], [50 + s * 9, 34], [50 + s * 13, 46]], 7, 1.2, '#fff4e4'); }
}, { fx: [[88, 34, 11], [12, 32, 11]] });

// 雲錦仙裙: formal skirt with a flat brocaded front panel, pleated sides, broad gold bands and cloud-shaped lappets
legs('11:雲錦仙裙', (g, K, o, M, G) => {
  const c = M.dye('#2a5a96'), d = M.dye('#1e2c50'), au = G > 2 ? M.trim : K.ramp('gold'); K.shadow(50, 95, 38, 4, .4); const bands = q => { for (const [y, w] of [[91.6, 10], [70, 6.4]]) K.hem(q ? [[30, y + .6], [50, y + 1.4], [70, y + .6]] : [[8, y - 3], [50, y + 1.4], [92, y - 3]], -w, d, { pat: q && G > 1 ? 'meander' : 'none', edge: au }); };
  skirt(K, o, [[32, 18], [50, 20], [68, 18]], [[12, 87], [50, 93.4], [88, 87]], 13, c, { k: .5, z: 1.6, in: () => bands(0) });
  const f = K.P('M38 18 L62 18 C64 42 66 68 67 91.6 C56 94 44 94 33 91.6 C34 68 36 42 38 18Z'); cloth(K, f, K.lit(c, .08), { bevel: 2, in() { K.brocade(f.b, 'cloud', G ? au[3] : K.lit(c, .4), 15, .3 + G * .12); bands(1); if (G > 1) { K.fill(K.ell(50, 57, 10.4), d); K.relief(K.ell(50, 57, 10), au, 1.5); K.lotus(50, 60.6, 9, '#f0c4b8', { tip: '#d85a68' }); K.cloud(50, 83, 24, '#f0f4f8'); } K.fill(K.P('M58 18 L63 18 L68 93 L62 93Z'), K.al('#0c1024', .22)); } });
  for (const x of [28, 72, 50]) { const y = x === 50 ? 21 : 19; K.solid(K.P(`M${x - 8} ${y} L${x + 8} ${y} C${x + 8} ${y + 9} ${x + 13} ${y + 10} ${x + 11} ${y + 16} C${x + 9} ${y + 20} ${x + 4} ${y + 18} ${x} ${y + 25} C${x - 4} ${y + 18} ${x - 9} ${y + 20} ${x - 11} ${y + 16} C${x - 13} ${y + 10} ${x - 8} ${y + 9} ${x - 8} ${y}Z`), x === 50 ? M.dye('#b8382e') : M.dye('#e4dcc4'), { bevel: 2.6, in() { if (G) { K.relief(K.P(`M${x - 5.6} ${y} L${x - 5.6} ${y + 8} C${x - 5.6} ${y + 13} ${x - 9} ${y + 13} ${x - 7} ${y + 15.6} C${x - 5} ${y + 17} ${x - 2} ${y + 15} ${x} ${y + 20} C${x + 2} ${y + 15} ${x + 5} ${y + 17} ${x + 7} ${y + 15.6} C${x + 9} ${y + 13} ${x + 5.6} ${y + 13} ${x + 5.6} ${y + 8} L${x + 5.6} ${y}`), au, 1.1); K.metal(K.ell(x, y + 10, 2.6), au, { bevel: 1 }); } } }); if (G > 1) K.tassel(x, y + 24, 9, 4, M.cord); }
  K.hem([[24, 10.6], [50, 14], [76, 10.6]], 10, d, { edge: au }); if (G) seat(K, o, 50, 19, 3);
}, { fx: [[88, 46, 11], [12, 46, 11]] });

// 蟒紋袴: wide straight legs with sea waves at the hem and a python winding across both
legs('12:蟒紋袴', (g, K, o, M, G) => {
  const c = M.dye('#2b3346'), au = K.ramp(G > 2 ? 'gold' : 'brass'); K.shadow(50, 95, 40, 4, .4); inside(K, 30, 70, 13, 3, c);
  both(K, (m, s, X) => { const p = K.P(m('M50 13 L70 13 C78 36 88 62 92 88 C80 94 66 95 55 92 L50.6 44Z')); cloth(K, p, c, { bevel: 5, folds: [[X(56), 22, X(60), 56, X(64), 90, 3.4], [X(64), 20, X(72), 54, X(79), 90, 4], [X(69), 20, X(80), 50, X(87), 84, 3]], in() {
    K.clip(K.P(m('M50 78 C60 82 80 80 95 72 L95 97 L50 97Z')), () => { [['#e8dcc0', 0], ['#3f8a8a', 2.6], ['#e8dcc0', 6], ['#b84a34', 8.4], ['#e0b850', 12]].forEach((e, i) => K.fill(K.P(m(`M48 ${77 + e[1]} C60 ${84 + e[1]} 80 ${82 + e[1]} 96 ${72 + e[1]} L96 100 L48 100Z`)), M.dye(e[0]))); K.brocade([Math.min(X(50), X(95)), 84, Math.max(X(50), X(95)), 98], 'wave', '#fff6dc', 9, .75); }); } }); });
  const q = K.tube([[20, 74], [12, 60], [28, 52], [42, 62], [58, 66], [66, 52], [52, 44], [54, 32], [68, 34]], 5, 8, au[2], { n: 40, w: t => 2.5 + 8 * Math.min(1, t * 2.4) * (t > .86 ? .8 : 1) }); for (let i = 3; i < 38; i++) { const a = q[i - 1], b = q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = Math.min(4.6, i * .28); K.fill(K.ell(q[i][0], q[i][1], w * .42, w * .62, Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD), K.al(i % 2 ? '#7a2a1c' : au[1], .8)); }
  K.solid(K.P('M62 30 C66 24 76 25 82 31 C84 34 83 37 80 38 L68 41 C62 41 59 36 62 30Z'), au[2], { bevel: 2.6, hi: au[3] }); K.eye(73, 30.6, 2, '#e8402a', { slit: 1 }); K.line(K.P('M82 36 L88 38 M88 38 L92 36 M88 38 L91 41'), '#e0392c', 1.3); K.line(K.P('M83 35 C78 37 74 37.6 70 37'), '#5a1a10', 1);
  K.hem([[28, 10], [50, 14], [72, 10]], 9, M.dye('#8a2a26'), { edge: au }); K.ribbon([[42, 20], [37, 30], [40, 40]], 3.4, M.cord, { turns: 1 }); if (G) seat(K, o, 50, 18.6, 3);
}, { fx: [[88, 58, 11], [14, 32, 11]] });

// 護膝: a pair of quilted knee pads with domed cops and buckled straps
legs('13:護膝', (g, K, o, M, G) => {
  const c = M.leather, k = M.dye('#6a3a34'); K.shadow(52, 92, 40, 5); const pad = () => {
    for (const y of [-19, 16]) { K.solid(K.P(`M-33 ${y} Q0 ${y + 9} 33 ${y} L33 ${y + 8} Q0 ${y + 17} -33 ${y + 8}Z`), K.shade(c, .45), { bevel: 2 }); }
    K.leather(K.P('M-24 -28 C-12 -35 12 -35 24 -28 C30 -10 28 14 21 29 C8 36 -8 36 -21 29 C-28 14 -30 -10 -24 -28Z'), k, { bevel: 7, in() { for (let i = -5; i < 6; i++) for (const s of [1, -1]) { const p = K.P(`M${i * 9 - 34} ${s * -34} L${i * 9 + 34} ${s * 34}`); K.line(p, K.al(K.shade(k, .7), .55), 1.2); g.translate(-.8, -.8); K.line(p, K.al(K.lit(k, .6), .3), .6); g.translate(.8, .8); } } }); K.line(K.P('M-24 -28 C-12 -35 12 -35 24 -28 C30 -10 28 14 21 29 C8 36 -8 36 -21 29 C-28 14 -30 -10 -24 -28Z'), G ? M.trim[1] : K.shade(k, .4), 2.4); K.stitch(K.P('M-21 -26 C-11 -32 11 -32 21 -26 C26 -10 24 13 18.6 27 C8 32 -8 32 -18.6 27 C-24 13 -26 -10 -21 -26Z'), K.lit(k, .6));
    K.metal(K.blob([[0, -21], [14, -14], [17, 2], [11, 16], [0, 21], [-11, 16], [-17, 2], [-14, -14]]), ['iron', 'brass', 'steel', 'steel', 'bright'][G], { bevel: 6, matte: 0 }); K.metal(K.blob([[0, -12], [9, -6], [10, 3], [0, 13], [-10, 3], [-9, -6]]), M.trim, { bevel: 3 }); seat(K, o, 0, 0, 4.4); for (let i = 0; i < 6; i++) { const a = (i + .5) * 1.047; K.metal(K.ell(Math.sin(a) * 13.4, -Math.cos(a) * 16.6, 1.3), M.trim, { bevel: .6, line: .7 }); }
    if (G > 2) for (const s of [-1, 1]) K.scroll(s * 14, 27, 11, s * -40, M.trim, 1.4, s);
    for (const y of [-19, 16]) for (const s of [-1, 1]) K.metal(K.rrect(s * 25 - 3.4, y + 1.2, 6.8, 9, 1.6), M.trim, { bevel: 1.4, matte: !G });
  }; K.at(35, 37, -9, .82, pad); K.at(62, 60, 7, .96, pad);
}, { fit: .98, fx: [[84, 26, 14], [16, 78, 12]] });

// 鐵護腿: a pair of full greaves, long riveted splints on leather, small knee cop on top
legs('14:鐵護腿', (g, K, o, M, G) => {
  const r = ['iron', 'steel', 'steel', 'bright', 'bright'][G], l = M.leather; K.shadow(50, 94, 34, 4, .45); const gr = () => {
    K.leather(K.P('M-18 -30 L18 -30 C21 -8 13 20 10 41 L-10 41 C-13 20 -21 -8 -18 -30Z'), K.shade(l, .35), { bevel: 3 });
    for (let i = -2; i <= 2; i++) { const a = i * 7.2, b = i * 4, t = 3.4, u = 1.9; K.metal(K.P(`M${a - t} -29 L${a + t} -29 C${a + t + i * .5} -8 ${b + u + .6} 18 ${b + u} 40 L${b} 43 L${b - u} 40 C${b - u - .6} 18 ${a - t + i * .5} -8 ${a - t} -29Z`), r, { bevel: 1.5, a: 0, rot: i * .1, line: .8 }); }
    for (const y of [-18, 6, 27]) { const w = 19 - (y + 18) * .17; K.solid(K.P(`M${-w} ${y} Q0 ${y + 5} ${w} ${y} L${w} ${y + 5} Q0 ${y + 10} ${-w} ${y + 5}Z`), K.shade(l, .1), { bevel: 1.4 }); for (let i = -2; i <= 2; i++) K.metal(K.ell(i * w * .4, y + 4.8 - i * i * .45, 1.3), M.trim, { bevel: .6, line: .8 }); }
    K.metal(K.P('M-18 -27 C-21 -34 -24 -38 -23 -45 C-15 -45 -7 -50 0 -50 C7 -50 15 -45 23 -45 C24 -38 21 -34 18 -27 C10 -21 -10 -21 -18 -27Z'), r, { bevel: 4 }); K.relief(K.P('M-18 -28.6 C-9 -23 9 -23 18 -28.6'), M.trim, 1.5); K.metal(K.P('M0 -42 L6 -34 L0 -26 L-6 -34Z'), M.trim, { bevel: 1.6 }); if (G) seat(K, o, 0, -34, 2.4); if (G > 2) for (const s of [-1, 1]) K.scroll(s * 5, -27, 9, s * 62, M.trim, 1.2, s);
    K.metal(K.P('M-11.4 36 C-5 39 5 39 11.4 36 L10.6 44 C5 47 -5 47 -10.6 44Z'), r, { bevel: 1.8 });
  }; K.at(31, 47, -5, .92, gr); K.at(69, 50, 5, .94, gr);
}, { fx: [[90, 28, 11], [50, 86, 11]] });

// 金絲腿甲: gold mail from hip to ankle hung on a belt, plates on thigh, knee and shin
legs('15:金絲腿甲', (g, K, o, M, G) => {
  const r = 'gold', p2 = G > 3 ? 'silver' : 'redgold'; K.shadow(50, 95, 34, 4, .45); inside(K, 32, 68, 12, 3, '#5a3a20');
  both(K, (m, s, X) => {
    const p = K.P(m('M50 13 L69 13 C80 26 82 40 78 54 C79 68 75 80 74 91 L60 92 C60 78 58 66 57 54 C54 48 51 44 50 40Z')); K.solid(p, '#4a2c12', { bevel: 0 }); K.clip(p, () => K.armor([s > 0 ? 50 : 18, 12, s > 0 ? 83 : 50, 93], 'ring', 5.6, r)); K.bevel(p, '#c88a28', 8); K.line(p, '#2a1408', 1);
    const mt = (d, q) => K.metal(K.P(m(d)), r, Object.assign({ bevel: 2 }, q));
    mt('M66 17 C78 22 82 34 79 45 C72 48 66 44 64 38 C62 30 62 22 66 17Z'); K.relief(K.P(m('M68 21 C75 26 77.6 34 76 41.6')), p2, 1.1);
    mt('M61 63 C67 67 73 67 78 62 C79 74 75 82 73.6 89 L68 93 L61.6 89 C62 80 59.6 72 61 63Z'); K.relief(K.P(m('M69 68 L68 88')), p2, 1.6);
    for (const a of [-52, 52, -26, 26, 0]) K.leaf(X(68) + a * .04, 66, a, 17 - Math.abs(a) * .06, 8, '#eab23c', { prof: 'lotus', vein: 0, base: '#8a4f10', tip: '#ffe8a0', bend: a * .3 }); K.stud(X(68), 62, 3.6, M.gem);
  });
  K.hem([[28.6, 9], [50, 13], [71.4, 9]], 10, M.leather, { edge: r }); K.metal(K.P('M50 9 C56 11 62 13 60 19 C58 25 53 25 50 31 C47 25 42 25 40 19 C38 13 44 11 50 9Z'), r, { bevel: 2.4 }); K.stud(50, 18.6, 3.4, M.gem);
}, { fx: [[88, 24, 11], [12, 70, 11]] });

// 星紋護脛: a single shin guard buckled round a bound calf: silver knee cup with a star, night-blue lacquer down the bone, the Dipper set in it
legs('16:星紋護脛', (g, K, o, M, G) => {
  const c = M.dye('#1c2c62'), r = K.ramp(G > 2 ? 'gold' : 'silver'), l = K.shade(M.leather, .2), S = [[41, 47], [47, 49], [51, 55], [50, 61], [59, 65], [57, 73], [48, 70]]; K.shadow(50, 95, 28, 4, .5);
  K.at(50, 50, 9, 1, () => { g.translate(-50, -50);
    cloth(K, K.P('M27 24 C17 40 20 56 28 72 L33 92 L67 92 L72 72 C80 56 83 40 73 24Z'), M.dye('#5a6478'), { bevel: 6, folds: [[24, 40, 40, 48, 60, 40, 4], [26, 62, 44, 70, 62, 62, 4]] });
    for (const [y, w] of [[40, 32], [57, 29], [74, 23]]) { K.solid(K.P(`M${50 - w} ${y} Q50 ${y + 9} ${50 + w} ${y} L${50 + w - 1} ${y + 8} Q50 ${y + 17} ${51 - w} ${y + 8}Z`), l, { bevel: 1.8 }); K.metal(K.rrect(50 + w - 8, y + 1, 7, 8, 1.6), r, { bevel: 1.4 }); }
    const p = K.P('M31 30 C42 36 58 36 69 30 C73 48 68 64 63 78 C68 84 70 90 69 96 C58 100 42 100 31 96 C30 90 32 84 37 78 C32 64 27 48 31 30Z'); K.metal(p, r, { bevel: 3 });
    const q = K.P('M34.6 36 C44 40 56 40 65.4 36 C68 49 64 63 59.6 76 C55 79 45 79 40.4 76 C36 63 32 49 34.6 36Z'); K.solid(q, c, { bevel: 6, gloss: .6, hi: K.lit(c, .4), in() { K.soft(56, 66, 17, '#5a6ad8', .6); K.soft(40, 46, 10, '#4a90d8', .5); for (let i = 0; i < 22; i++) { g.fillStyle = K.al('#dfe8ff', K.rr(.3, .9)); const s = K.rr(.5, 1.1); g.fillRect(K.rr(34, 66), K.rr(36, 78), s, s); } } }); K.line(q, r[0], 1);
    K.line(K.poly(S, true), '#cfe0ff', 1.2); const star = (x, y, k) => { const L = []; for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, u = j % 2 ? k * .34 : k; L.push([x + Math.sin(a) * u, y - Math.cos(a) * u]); } K.fill(K.poly(L), '#f6faff'); K.line(K.poly(L), K.al('#1a2450', .85), .6); }; S.forEach((e, i) => star(e[0], e[1], i === 3 ? 5.4 : 4.2));
    for (const y of [84, 90]) K.relief(K.P(`M34 ${y} C44 ${y + 4} 56 ${y + 4} 66 ${y}`), r, 1.5);
    K.metal(K.P('M50 2 C59 8 70 10 75 17 C76 26 73 33 67 37 C56 42 44 42 33 37 C27 33 24 26 25 17 C30 10 41 8 50 2Z'), r, { bevel: 5 }); K.solid(K.ell(50, 23, 13.6, 11.6), c, { bevel: 4, gloss: .9 }); K.line(K.ell(50, 23, 13.6, 11.6), r[1], 1.4); star(50, 23, 10); K.stud(50, 23, 2.6, M.gem, r); for (const s of [-1, 1]) K.ball(50 + s * 19.6, 25, 2, r[3], { gloss: 1 });
  }); if (G > 2) for (const q of [[60, 36], [44, 64]]) K.spark(q[0], q[1], 5, o.el.light);
}, { fit: .96, fx: [[88, 40, 11], [14, 74, 11]] });

// 赤焰護膝: quilted knee pad with two straps; the plate over the cap is one flame licking upward
legs('17:赤焰護膝', (g, K, o, M, G) => {
  const l = K.shade(M.leather, .2), k = M.dye('#5a2420'), F = K.ramp('#d8401c'), au = K.ramp(G > 1 ? 'gold' : 'brass'); K.shadow(50, 95, 30, 4, .45); if (G > 1) K.glow(50, 50, 36, '#ff6a20', .2 + .08 * G);
  for (const y of [29, 75]) { K.solid(K.P(`M7 ${y - 4} Q50 ${y + 7} 93 ${y - 4} L93 ${y + 7} Q50 ${y + 18} 7 ${y + 7}Z`), l, { bevel: 2.2 }); for (const x of [13, 87]) K.metal(K.rrect(x - 4, y - 4, 8, 12, 1.8), au, { bevel: 1.6 }); }
  const p = K.P('M24 14 C40 8 60 8 76 14 C83 36 82 66 74 89 C60 97 40 97 26 89 C18 66 17 36 24 14Z'); K.leather(p, k, { bevel: 7, in() { for (let i = -4; i < 14; i++) for (const s of [1, -1]) K.line(K.P(`M${i * 10 - 20} ${50 - s * 50} L${i * 10 + 40} ${50 + s * 50}`), K.al('#1a0806', .5), 1.2); } }); K.line(p, au[1], 3); K.line(p, au[3], 1.2);
  const fl = 'M50 88 C34 88 25 76 27 62 C28 52 35 47 32 34 C40 37 43 43 44 48 C46 36 41 23 53 9 C53 22 65 28 62 43 C66 39 67 34 66 28 C75 38 78 50 75 63 C73 78 66 88 50 88Z', f = K.P(fl); K.metal(f, F, { bevel: 5 }); K.relief(f, au, 2);
  K.at(50.6, 66, 0, .66, () => { g.translate(-50.6, -66); const q = K.P(fl); K.metal(q, au, { bevel: 4 }); }); K.beam(K.P('M53 20 C54 30 59 36 57 46'), '#ffd060', .8 + .15 * G);
  K.metal(K.ell(51, 68, 13.6, 13), F, { bevel: 3 }); K.relief(K.ell(51, 68, 13.6, 13), au, 1.8); K.ball(51, 68, 8.6, o.els[0] ? M.gem : '#e8380e', { gloss: 1, sss: '#ffd050', in() { K.flame(51, 76, 10, 15, '#ffb040'); } });
  if (G > 2) for (const s of [-1, 1]) K.scroll(50 + s * 21, 86, 11, s * -30, au, 1.5, s);
}, { fx: [[84, 18, 11], [15, 52, 11]] });

// 蓮台裳: ivory skirt under two rows of lotus petals turned downward like a lotus throne
legs('18:蓮台裳', (g, K, o, M, G) => {
  const c = '#efe4cc', pk = '#eeb0b4', au = 'gold'; K.shadow(50, 95, 36, 4, .4);
  skirt(K, o, [[36, 22], [50, 24], [64, 22]], [[14, 87], [32, 93], [50, 95], [68, 93], [86, 87]], 12, c, { k: .3, dk: .3, in() { K.hem([[8, 87], [50, 96], [92, 87]], -7, '#a03a2c', { edge: au, pat: 'meander' }); K.brocade([14, 60, 86, 84], 'lotus', '#d0a050', 12, .6); } });
  for (const s of [-1, 1]) K.beads([[50 + s * 9, 30], [50 + s * 16, 60], [50 + s * 18, 86]], 11, 1.3, '#f0c860');
  const row = (L, len, w, y, dk) => { for (const a of L) K.leaf(50 + a * .34, y - Math.abs(a) * .05, 180 - a, len, w, K.shade(pk, dk), { prof: 'lotus', base: '#fbf2e2', tip: '#d85a78', vein: 4, vc: '#c85070', va: .35, bend: -a * .18, edge: K.ramp(au)[3], fold: .6 }); };
  row([-54, 54, -28, 28, 0], 41, 21, 24, .14); row([-46, 46, -15, 15], 31, 18, 24, 0); row([-60, 60, -32, 32, 0], 20, 13, 23, -.0);
  K.metal(K.P('M33 10 C42 14 58 14 67 10 L69 22 C58 27 42 27 31 22Z'), au, { bevel: 2.4 }); K.scroll(46, 23, 10, -84, 'redgold', 1.3, -1); K.scroll(54, 23, 10, 84, 'redgold', 1.3); K.stud(50, 18, 4, M.gem); for (const s of [-1, 1]) K.stud(50 + s * 14.6, 17, 1.8, M.jade);
}, { fit: .89, fx: [[86, 38, 11], [14, 38, 11]] });

// 虎皮裙: a tiger pelt knotted at the hip: bold stripes, two paws in front, the tail swinging free
legs('19:虎皮裙', (g, K, o, M, G) => {
  const c = '#dc8a2c', w = '#f6ead0', k = '#2a1812', st = L => { for (const d of L) K.fill(K.P(d), k); }; K.shadow(48, 94, 38, 4, .45);
  const T = K.tube([[70, 24], [90, 34], [92, 56], [82, 70], [88, 84]], 7, 7.6, c, { n: 30 }); for (let i = 5; i < 30; i += 5) { const a = T[i - 1], b = T[Math.min(30, i + 1)]; K.line(K.poly([[T[i][0] - (b[1] - a[1]) * .9, T[i][1] + (b[0] - a[0]) * .9], [T[i][0] + (b[1] - a[1]) * .9, T[i][1] - (b[0] - a[0]) * .9]], true), k, 2.6, 'butt'); } K.ball(88, 85, 4.6, k, { gloss: .2 });
  K.fur(K.P('M31 18 L70 18 C78 36 82 54 80 70 C74 78 68 76 64 82 C58 78 50 84 44 82 C36 84 28 80 20 74 C14 62 20 38 31 18Z'), c, { n: 170, dir: 184, len: 5, bevel: 8 });
  K.clip(K.P('M31 18 L70 18 C78 36 82 54 80 70 C74 78 68 76 64 82 C58 78 50 84 44 82 C36 84 28 80 20 74 C14 62 20 38 31 18Z'), () => { K.soft(48, 82, 26, w, .95, .5); st(['M20 36 C30 34 38 38 44 46 C36 42 28 41 18 43Z', 'M15 52 C26 49 36 52 42 60 C33 57 24 56 14 59Z', 'M15 66 C24 63 33 66 38 73 C30 71 22 71 16 74Z', 'M80 34 C70 32 62 36 56 44 C64 40 72 39 82 42Z', 'M84 50 C73 47 64 51 58 59 C67 55 75 55 84 58Z', 'M82 65 C74 62 66 66 61 73 C69 70 76 70 82 72Z', 'M36 25 C40 30 42 34 43 38 C38 35 34 31 32 28Z', 'M64 25 C60 30 58 34 57 38 C62 35 66 31 69 28Z']); });
  for (const [x, y, a] of [[33, 40, 10], [62, 41, -9]]) K.at(x, y, a, 1, () => { K.fur(K.P('M-6 -6 L6 -6 C7 12 7 24 8.6 36 C9.4 45 -9.4 45 -8.6 36 C-7 24 -7 12 -6 -6Z'), K.lit(c, .08), { n: 60, dir: 180, len: 4, bevel: 4 }); st(['M-7 4 C-2 3 2 4 4 7 C0 6 -4 6 -7 8Z', 'M7 15 C2 14 -2 15 -4 18 C0 17 4 17 7 19Z', 'M-7 24 C-2 23 2 24 4 27 C0 26 -4 26 -7 28Z']); K.soft(0, 40, 8, w, .9, .7); for (const s of [-1, 0, 1]) { K.line(K.P(`M${s * 5 - 1.6} 37 Q${s * 5} 41 ${s * 5} 43`), K.al(k, .5), .8); K.leaf(s * 5, 40.6, 180 + s * -6, 7, 3, '#f4ecdc', { prof: 'lance', vein: 0, bend: 24 }); } });
  K.rope([[28, 19], [48, 24], [72, 18]], 5, '#e0a83c'); K.rope([[29, 14.6], [48, 19], [71, 13.6]], 4, '#c8882c'); K.knot(66, 21, 7, '#c8322a'); K.tassel(66, 30, 18, 8, '#c8322a'); if (G) K.stud(48, 21.6, 4.2, M.gem);
}, { fx: [[86, 18, 10], [12, 30, 11]] });

// =====================================================================================================
// 鞋履 feet
// =====================================================================================================
/** Side view of a boot, toe to the right: t = top, xl, xr = shaft, toe = tip of the foot, up = lift of the toe. Returns path strings (use K.mir to turn it round). */
const last = (t, xl, xr, toe, up) => ({
  up: `M${xl} ${t} L${xr} ${t} C${xr - 3} ${t + (54 - t) * .5} ${xr - 4} 47 ${xr} 54 C${xr + 6} 62 ${toe - 18} 62 ${toe - 8} ${66 - up * .5} C${toe - 1} ${69 - up} ${toe + 1} ${73 - up} ${toe} ${77 - up} C${toe - 5} 84 ${toe - 14} 85.4 ${toe - 26} 85.4 L36 85.4 C30 85.4 28 82 28.6 76 C28 68 33 60 32 50Z`,
  sole: (h, c) => `M28.6 82 C44 85 60 85 ${toe - 24} 85 C${toe - 12} 85 ${toe - 3} 82 ${toe + 1} ${76 - up} L${toe + 2} ${76 + h * .6 - up} C${toe - 1} ${84 + h * .8} ${toe - 12} ${85 + h} ${toe - 26} ${85 + h} L${31 - (c || 0)} ${85 + h} C28 ${85 + h} 28 86 28.6 82Z`
});
const sole = (K, d, c, n, dk) => K.solid(K.P(d), c, { bevel: 2, in() { const b = K.P(d).b; for (let i = 1; i < (n || 3); i++) { const y = b[3] - (b[3] - 84) * i / (n || 3); K.line(K.P(`M20 ${y} L${b[2] - 26} ${y} C${b[2] - 12} ${y} ${b[2] - 4} ${y - 5} ${b[2] + 4} ${y - 12}`), K.al(dk || K.shade(c, .6), .7), .7); } } });
const WHITE = ['#cdc3ac', '#e8e0ce', '#f2eee2', '#f8f4ea', '#fdfaf2'];

// 草鞋: straw sandals seen from above: plaited soles, side loops, cord drawn through to the toe
const sandal = (K, o, c, cd, rope) => {
  const g = K.g, d = 'M0 -40 C12 -40 16 -28 14 -12 C12 0 13 8 13 20 C13 34 7 40 0 40 C-7 40 -13 34 -13 20 C-13 8 -12 0 -14 -12 C-16 -28 -12 -40 0 -40Z', p = K.P(d);
  K.at(2.4, 3.4, 0, 1, () => K.solid(p, K.shade(c, .45), { bevel: 2 })); K.solid(p, c, { bevel: 3, in() {
    if (rope) { for (const s of [1, .74, .48, .22]) K.at(0, 0, 0, 1, () => { g.scale(s, .12 + s * .88); K.line(p, K.shade(c, .62), 7.4 / s); g.setLineDash([2.6, 1.8]); K.line(p, K.lit(c, .28), 4 / s, 'butt'); g.setLineDash([]); }); return; }
    const W = [new Path2D(), new Path2D(), new Path2D()]; for (let y = -40, j = 0; y < 42; y += 3.6, j++) for (let i = -3; i < 3; i++) { const x = i * 5.4 + (j % 2 ? 2.7 : 0); for (const q of [W[0], W[(i + j) % 3 ? 1 : 2]]) { q.moveTo(x, y + 1.4); q.quadraticCurveTo(x + 2.7, y - 1.4, x + 5.4, y + 1.4); } } K.line(W[0], K.shade(c, .5), 3.3); K.line(W[1], K.lit(c, .22), 2); K.line(W[2], K.lit(c, .55), 2);
  } }); for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; K.bit(s * 13, -30 + i * 5.4, s * K.rr(70, 120), K.rr(4, 7), 1.3, K.lit(c, .2), { line: 0 }); }
  for (const s of [-1, 1]) { K.rope([[s * 12.6, -4], [s * 17, -9], [s * 12, -13]], 2.8, cd); K.rope([[s * 12.6, 14], [s * 17, 9], [s * 12.4, 5]], 2.8, cd); K.rope([[0, -29], [s * 5, -18], [s * 14.6, -8.6]], 3, cd); K.rope([[s * 14.6, -8.6], [s * 7, 0], [s * -14.6, 9]], 3, cd); K.rope([[s * 14.6, 9], [s * 14, 22], [s * 9, 33], [0, 36]], 2.8, cd); }
  K.rope([[0, -29], [0, -33]], 3.6, cd); K.solid(K.ell(0, -8.6, 3, 2.6), cd, { bevel: 1 }); if (o.g > 1) { seat(K, o, 0, -8.6, 2.2); } if (o.g > 2) K.relief(p, o.mat.trim, 1);
};
feet('0:草鞋', (g, K, o, M, G) => { const c = M.dye('#d0a850'), cd = G ? M.cord : '#6a3e2c'; K.shadow(54, 92, 34, 5, .4); K.at(31, 46, -13, .98, () => sandal(K, o, K.shade(c, .1), cd)); K.at(66, 51, 9, 1.04, () => sandal(K, o, c, cd)); if (G) for (const s of [0, 1]) K.ribbon(s ? [[80, 62], [90, 66], [88, 78]] : [[16, 56], [8, 62], [12, 74]], 2.6, cd, { turns: 1 }); }, { fit: .97, fx: [[86, 34, 11], [50, 14, 10]] });

// 布鞋: a plain pair set down side by side: black cloth uppers, many-layered white soles
feet('1:布鞋', (g, K, o, M, G) => {
  const c = M.dye('#2c3448'), w = WHITE[G]; K.shadow(52, 88, 44, 6, .5);
  const shoe = () => {
    K.solid(K.P('M8 64 C18 70 60 74 84 70 C94 68 97 62 96 58 L97 67 C97 78 88 83 76 83.6 L22 83 C10 82 6 76 8 64Z'), w, { bevel: 2, in() { for (const y of [74, 77.6, 81]) K.line(K.P(`M6 ${y - 3} C24 ${y + 2} 70 ${y + 3} 98 ${y - 7}`), K.al('#8a7a5c', .8), .8); } });
    cloth(K, K.P('M8 65 C5 54 8 44 18 41 C30 39 42 42 52 45 C66 47 88 48 95 57 C98 64 92 70 82 72 C58 75 22 73 8 65Z'), c, { bevel: 7, brocade: bro(K, o, 'coin', 9, K.lit(c, .5)), in() { K.soft(76, 55, 15, K.lit(c, .8), .6, .55); K.soft(12, 54, 8, K.lit(c, .8), .4, 1.2); } });
    const op = K.P('M12 50 C16 43 34 42 50 46.6 C58 50 60 55 54 57.6 C40 61 18 60 12 50Z'); K.fill(op, K.lin(12, 46, 50, 62, 0, '#1c1a22', 1, K.shade(w, .25))); K.clip(op, () => { K.fill(K.ell(36, 62, 24, 8.6), w); K.soft(28, 58, 16, '#2a2430', .5, .4); }); K.line(op, G ? M.trim[G > 1 ? 3 : 2] : K.lit(c, .55), 2.4); K.line(op, K.al('#120c18', .6), .5);
    for (const e of [[-1, 0], [1, .6]]) K.line(K.P(`M${58 + e[0]} ${56 + e[1]} C68 ${54 + e[1] * 3} 82 55 ${91 - e[1] * 3} ${61 + e[1]}`), K.al(K.lit(c, .6), .5), .7); if (G > 1) { K.bloom(76, 58, 7, 5, G > 2 ? M.trim[3] : M.gem, { tilt: .7, eye: M.trim[3], vein: 0 }); K.leaf(68, 61, -110, 8, 3.6, M.jade, { vein: 0 }); }
  }; K.at(10, -8, -7, .84, shoe); K.at(-2, 13, 3, .94, shoe);
}, { fit: .97, dy: -1, fx: [[86, 24, 12], [14, 24, 10]] });

// 快靴: runner's boots caught in stride: black felt, white piping, thick white soles
feet('3:快靴', (g, K, o, M, G) => {
  const c = M.dye('#2a2c38'), w = WHITE[G], b = last(10, 31, 57, 92, 9), boot = c => {
    sole(K, b.sole(7), w, 3, '#8a7a5c'); cloth(K, K.P(b.up), c, { bevel: 6, folds: [[33, 52, 44, 60, 58, 52, 3], [32, 60, 46, 66, 62, 58, 2.6]], in() { K.soft(76, 68, 11, K.lit(c, .85), .55, .6); K.soft(39, 30, 9, K.lit(c, .7), .45, 2.2); } });
    const ln = K.P('M53 12 C51 30 48 44 52 55 C58 65 76 64 90 68'); K.line(ln, '#14121c', 3); K.line(ln, w, 1.8); const l2 = K.P('M36 12 C37 30 38 48 34 62 C33 70 33 76 34 84'); K.line(l2, w, 1.3);
    K.hem([[30.4, 9], [44, 11], [58, 9]], 6.6, G ? M.dye('#a83a2c') : K.shade(w, .1)); inside(K, 31, 57.4, 9.4, 2.4, c); K.hem([[32, 45], [42, 48.6], [53, 46]], 4.6, G ? M.dye('#a83a2c') : K.shade(w, .2), { pat: 'none' }); if (G > 1) K.metal(K.rrect(40, 47, 7, 6, 1.4), M.trim, { bevel: 1.2 });
  }; K.shadow(52, 93, 38, 4, .4); K.at(32, -14, 34, .72, () => boot(K.lit(c, .06))); K.at(16, 14, -6, .79, () => boot(c)); for (const y of [40, 50, 60]) K.back(() => K.wisp([[2, y + 8], [14, y + 4], [30, y + 2]], 3, '#d8d0c0', .5));
}, { fit: 1.02, fx: [[86, 40, 12], [12, 60, 11]] });

// 雪地靴: fat felted boots, deep fur cuffs, crossed thongs, crampon teeth under the sole
feet('4:雪地靴', (g, K, o, M, G) => {
  const c = M.dye(['#7d92a8', '#7d92a8', '#4f78a4', '#3f5a98', '#dce6f2'][G]), f = ['#b8a88c', '#ece0cc', '#f0ece6', '#c8d4e4', '#ffffff'][G], l = M.leather; K.shadow(50, 94, 40, 5, .45);
  const boot = () => {
    for (let i = 0; i < 6; i++) K.metal(K.P(`M${32 + i * 10} 88 L${39 + i * 10} 88 L${35.6 + i * 10} 97Z`), M.blade, { bevel: 1, line: .9 }); K.solid(K.P('M24 80 L94 78 C97 86 92 91 84 91 L30 91 C24 91 23 86 24 80Z'), K.shade(l, .3), { bevel: 2 });
    cloth(K, K.P('M27 26 L66 26 C66 36 65 44 69 50 C80 52 95 56 96 70 C97 80 92 84 82 84.6 L34 84.6 C24 84 23 76 25 66 C28 54 26 40 27 26Z'), c, { bevel: 9, folds: [[30, 54, 46, 62, 68, 52, 3.4]], in() { K.soft(82, 66, 13, '#ffffff', .4, .7); } });
    K.solid(K.P('M24 74 C40 78 74 78 96 71 C97 80 92 84.6 82 84.6 L34 84.6 C24 84.6 23 80 24 74Z'), l, { bevel: 2.4 }); if (G) K.metal(K.P('M80 60 C92 60 97 68 96 74 C94 82 88 84.6 80 84.6 C85 77 85 68 80 60Z'), M.trim, { bevel: 2.2 }); K.stitch(K.P('M26 77 C42 81 74 81 94 75'), K.lit(l, .6));
    for (let i = 0; i < 4; i++) for (const s of [0, 1]) { const y = 40 + i * 8; K.rope(s ? [[29 - i * .6, y], [48, y + 7], [66 + i * 3.4, y + 8]] : [[66 + i * 2, y], [48, y + 4], [28 - i * .6, y + 8]], 2, K.shade(l, .1)); }
    K.furTrim([[26, 28], [46, 33], [67, 28]], 19, f, { n: 26 }); K.furTrim([[28, 17], [46, 13], [65, 17]], 13, K.shade(f, .06), { n: 22 }); K.fill(K.ell(46.4, 18.4, 15, 3.4), '#4a3e3a'); if (G > 1) seat(K, o, 47, 58, 3.6);
  }; K.at(-9, -4, -3, .8, boot); K.at(14, 7.6, 2, .86, boot);
}, { fit: .92, fx: [[88, 38, 12], [12, 80, 11]] });

// 鐵頭靴: squat work boots with a massive riveted iron cap, heel plate and hobnails
feet('5:鐵頭靴', (g, K, o, M, G) => {
  const c = K.shade(M.leather, .12), r = ['iron', 'steel', 'steel', 'gold', 'gold'][G]; K.shadow(52, 92, 44, 6, .5);
  const boot = () => {
    for (let i = 0; i < 9; i++) K.metal(K.ell(14 + i * 9.4, 91.4, 2.8, 2.4), 'dark', { bevel: 1, line: .8 }); K.solid(K.P('M8 80 L97 80 L97 89 C80 92 60 90 50 90 L44 88 L40 91 L10 91Z'), '#3a2a24', { bevel: 2 });
    K.leather(K.P('M12 30 C24 26 42 26 54 31 C54 40 56 46 64 50 L74 54 L74 84 L10 84 C8 74 14 64 13 52Z'), c, { bevel: 6, folds: [[16, 56, 30, 64, 54, 50, 4]], stitch: [K.P('M50 34 C50 46 56 54 66 58'), K.P('M20 32 C22 50 22 60 18 82')] });
    for (let i = 0; i < 4; i++) { K.line(K.P(`M${44 + i * 3} ${38 + i * 5.6} L${57 + i * 4.4} ${36 + i * 5}`), '#1c1410', 3); K.line(K.P(`M${44 + i * 3} ${37.6 + i * 5.6} L${57 + i * 4.4} ${35.6 + i * 5}`), '#d8bc80', 1.6); }
    K.metal(K.P('M60 52 C74 47 92 54 97 68 C99 76 98 82 96 84.6 L58 84.6 C64 74 65 62 60 52Z'), r, { bevel: 5 }); K.relief(K.P('M62.6 53 C67.6 63 66.6 75 61 84'), r, 3); for (const e of [[66.6, 58], [68.6, 66], [67.8, 74], [64.6, 81]]) K.metal(K.ell(e[0], e[1], 1.7), G ? M.trim : 'iron', { bevel: .8, line: 1 });
    K.metal(K.P('M9 84.6 C8 74 12 68 14 62 C22 66 26 76 25 84.6Z'), r, { bevel: 2.6 }); K.solid(K.P('M10 24 C24 19 44 19 57 25 L56 36 C42 31 26 31 12 36Z'), K.lit(c, .16), { bevel: 3 }); K.fill(K.P('M11 25 C24 20 44 20 56 26 C44 28 24 28 11 25Z'), K.shade(c, .8)); if (G > 1) { K.stud(82, 63, 3.4, M.gem); if (G > 2) K.scroll(86, 80, 14, 20, M.trim2, 1.5); }
  }; K.at(-4, -12, 0, .74, boot); K.at(11, 6, 0, .88, boot);
}, { fit: .95, dx: 3, dy: 2, fx: [[86, 24, 13], [12, 22, 10]] });

// 虎頭靴: tiger faces on the toes, seen from the front: ears, round eyes, whiskers, red shafts
feet('6:虎頭靴', (g, K, o, M, G) => {
  const c = M.dye('#e08a28'), rd = M.dye('#b0342a'), k = '#2a1812', w = WHITE[G]; K.shadow(50, 93, 42, 5, .45);
  const f = s => {
    cloth(K, K.P('M-14 -44 L14 -44 C15 -24 15 -10 19 2 L-19 2 C-15 -10 -15 -24 -14 -44Z'), rd, { bevel: 5, brocade: bro(K, o, 'coin', 9, K.lit(rd, .5)), folds: [[-7, -40, -6, -20, -9, 0, 3], [5, -40, 5, -20, 6, 0, 2.6]] }); K.furTrim([[-15, -41], [0, -38], [15, -41]], 10, '#f0e4cc', { n: 20 }); K.fill(K.ell(0, -44.6, 10.4, 2.2), '#4a2a22');
    sole(K, 'M-23 24 L23 24 L22 34 C10 38 -10 38 -22 34Z', w, 1); for (const e of [-1, 1]) { K.solid(K.ell(e * 15.6, -10, 7.4), c, { bevel: 3 }); K.solid(K.ell(e * 15.6, -9.4, 4), '#d86a6a', { bevel: 1.4 }); }
    K.solid(K.blob([[0, -16], [15, -12], [23, 4], [23, 20], [12, 30], [0, 32], [-12, 30], [-23, 20], [-23, 4], [-15, -12]]), c, { bevel: 7 });
    for (const y of [-12, -7.4]) K.fill(K.P(`M${-7 + (y + 12) * .5} ${y} Q0 ${y + 2.6} ${7 - (y + 12) * .5} ${y} Q0 ${y + 5.4} ${-7 + (y + 12) * .5} ${y}Z`), k); K.fill(K.P('M-1.4 -14 L1.4 -14 L.8 -1 L-.8 -1Z'), k); for (const e of [-1, 1]) for (const y of [6, 13]) K.fill(K.P(`M${e * 23} ${y - 2} C${e * 18} ${y - 1} ${e * 16} ${y + 1} ${e * 13.6} ${y + 3} C${e * 18} ${y + 3} ${e * 21} ${y + 3} ${e * 23} ${y + 3}Z`), k);
    for (const e of [-1, 1]) { K.solid(K.ell(e * 8.6, 1.4, 5.8), '#fff4dc', { bevel: 1 }); K.ball(e * 8.2, 1.8, 3.7, '#1c1410', { gloss: 1 }); K.line(K.P(`M${e * 3.4} -5.4 Q${e * 9} -8.6 ${e * 15} -4`), k, 2); K.solid(K.ell(e * 5.4, 15.4, 7.2, 6), '#fbeed8', { bevel: 2 }); }
    K.solid(K.P('M-4.4 8 Q0 6 4.4 8 Q3 13 0 13.6 Q-3 13 -4.4 8Z'), '#c03a34', { bevel: 1.2 }); K.line(K.P('M-9 20 Q-4 23.6 0 19.6 Q4 23.6 9 20'), k, 1.3); for (const e of [-1, 1]) { K.fill(K.P(`M${e * 4} 21.4 L${e * 7.4} 21 L${e * 5.4} 26Z`), '#ffffff'); if (G > 1) for (const y of [14, 18]) K.line(K.P(`M${e * 11} ${y} Q${e * 18} ${y - 2} ${e * 24} ${y}`), M.trim[3], .9); } if (G) seat(K, o, 0, -15, 3);
  }; K.at(29, 51, -5, 1.02, f); K.at(70, 54, 5, 1.06, f);
}, { fit: .97, fx: [[88, 22, 11], [12, 24, 11]] });

// 無影靴: soft black boot whose heel and shaft dissolve into shadow, pale rim light, after-images behind
feet('7:無影靴', (g, K, o, M, G) => {
  const c = '#2c2840', b = last(12, 33, 60, 95, 5), p = K.P(b.up), rim = o.els[0] ? o.el.light : ['#8a84a0', '#a49ac8', '#b8a8ec', '#c8b8ff', '#e4d8ff'][G]; K.shadow(56, 91, 36, 5, .5);
  K.back(() => { for (const [x, a] of [[-22, .3], [-14, .4], [-7, .5]]) { g.save(); g.translate(x, 0); K.fill(p, K.lin(26, 20, 80, 90, 0, K.al(rim, 0), .4, K.al(rim, a * .5), 1, K.al(rim, a))); g.restore(); } });
  cloth(K, p, c, { bevel: 7, silk: .5, folds: [[35, 50, 46, 60, 60, 52, 3], [33, 58, 48, 67, 64, 58, 3]], in() { K.soft(80, 70, 11, '#8a80c0', .5, .6); K.fill(K.P('M70 66 C74 74 72 80 68 86'), K.al('#000', .3)); } }); K.solid(K.P(b.sole(3.4)), '#17141f', { bevel: 1.2 });
  for (let i = 0; i < 6; i++) { const y = 26 + i * 5.6; K.hem([[31, y + 4], [44, y + 4.6], [58, y - 1]], 4.4, K.lit(c, i % 2 ? .1 : .2), { pat: 'none', edge: '#4a4468' }); }
  K.line(K.P('M60 13 C57 34 56 46 60 54 C66 62 78 62 88 64 C94 66.4 96 69 95 72'), rim, 1.5); K.line(K.P('M74 63.6 C78 70 77 78 72 85'), K.al(rim, .7), 1); if (G) K.metal(K.P('M50 42 L58 46 L52 54 L45 49Z'), M.trim, { bevel: 1.4 }); if (G > 1) K.ball(51.4, 48, 2.4, M.gem, { gloss: 1 });
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = K.lin(24, 6, 44, 28, 0, '#000', .3, 'rgba(0,0,0,.85)', 1, 'rgba(0,0,0,0)'); g.fillRect(0, 0, 100, 34); g.fillStyle = K.lin(22, 80, 46, 72, 0, '#000', .3, 'rgba(0,0,0,.7)', 1, 'rgba(0,0,0,0)'); g.fillRect(0, 56, 50, 44); g.restore();
  K.front(() => { for (const L of [[[44, 32], [34, 24], [42, 14], [30, 4]], [[54, 24], [50, 14], [58, 8], [52, 1]], [[40, 84], [26, 82], [16, 88], [4, 80]], [[36, 76], [22, 72], [14, 76], [3, 66]]]) K.wisp(L, 8, '#4a4070', .85, rim, .3); });
}, { ink: .5, fx: [[82, 34, 12], [14, 46, 10]] });

/** Plume of long feathers streaming back from (x, y). */
const plume = (K, x, y, L, c, tip) => { for (const e of L) K.feather(x, y, e[0], e[1], e[2], e[3] || c, { tip, bend: e[4] || 14 }); };
// 追風靴: boot in mid leap, toe up, long feathers and a scarf streaming from the ankle
feet('8:追風靴', (g, K, o, M, G) => {
  const c = M.dye('#2f8478'), b = last(16, 32, 58, 93, 12), w = '#f2f4ea'; K.shadow(54, 95, 26, 3, .3);
  K.at(3, 21, -13, .84, () => {
    K.ribbon([[36, 44], [20, 52], [10, 46], [-3, 58]], 6, M.dye('#e0b060'), { turns: 3 }); plume(K, 36, 50, [[-62, 46, 11, K.shade(w, .16), -12], [-88, 44, 11, K.shade(w, .08), -14], [-74, 50, 12, w, -10]], w, c);
    sole(K, b.sole(5), '#efe6cc', 2); cloth(K, K.P(b.up), c, { bevel: 7, brocade: bro(K, o, 'wave', 12, K.lit(c, .5)), folds: [[34, 54, 46, 62, 60, 53, 3], [40, 44, 48, 49, 57, 45, 2.4]], in() { K.soft(78, 66, 12, '#ffffff', .4, .6); } });
    K.solid(K.P('M74 63.4 C86 60 94 62 93 66 C90 80 82 85.4 72 85.4 C78 78 79 70 74 63.4Z'), K.shade(c, .4), { bevel: 2 }); K.scroll(84, 79, 13, 20, M.trim, 1.6); K.hem([[30, 14], [44, 18], [60, 13]], 8, K.shade(c, .45)); inside(K, 31, 59, 14, 2.8, c);
    K.hem([[31.6, 44], [44, 49], [57, 45]], 5, M.dye('#e0b060'), { pat: 'none' }); plume(K, 45, 50, [[-46, 26, 7, w, -10], [-108, 24, 7, w, 6]], w, c); K.metal(K.blob([[45, 42], [52, 47], [50, 54], [42, 55], [38, 48]]), M.trim, { bevel: 1.8 }); K.stud(45, 49, 3, M.gem, null, { rim: 0 });
  });
}, { fx: [[84, 28, 14], [22, 80, 13]] });

// 千里靴: one tall travelling boot, dust on the sole, a rolled road map strapped behind the calf and a bell at the ankle
feet('9:千里靴', (g, K, o, M, G) => {
  const c = K.lit(M.leather, .22), b = last(16, 30, 60, 94, 13), u = K.P(K.mir(b.up)), n = K.mir(b.sole(8, 1)); K.shadow(46, 95, 40, 4, .45);
  K.at(79, 49, 13, 1.12, () => { K.bar(K.axis(0, 32, 0, -34), 0, 66, 7, 7, '#e6d4a4', { cap: .1, in() { K.line(K.P('M-5 -26 Q3 -18 -3 -8 T3 8 T-2 24'), '#a83a2c', 1.4); for (const e of [[1, -22], [2, 14]]) K.fill(K.P(`M${e[0] - 3} ${e[1] + 3} L${e[0]} ${e[1] - 2} L${e[0] + 3} ${e[1] + 3}Z`), '#4a6a5a'); } }); for (const y of [-34, 30]) K.metal(K.rrect(-8.4, y - 2, 16.8, 6, 1.6), M.trim, { bevel: 1.6, matte: !G }); for (const y of [-38, 36]) K.ball(0, y, 3, M.trim[2], { gloss: 1 }); });
  K.at(-3, 5, 0, .98, () => {
    sole(K, n, '#cbb488', 3); K.leather(u, c, { bevel: 7, folds: [[66, 54, 54, 62, 42, 54, 3.4], [68, 62, 54, 69, 38, 60, 3]], stitch: [K.P(K.mir('M50 26 C48 40 48 48 52 56 C60 66 74 64 86 66'))], in() { K.soft(24, 64, 11, '#fff0d0', .5, .6); K.soft(40, 86, 30, '#d8c08c', .5, .22); } });
    K.solid(K.P(K.mir('M28.6 83 C29 72 32 67 35 64 C42 68 45 76 44 85.4 L36 85.4 C32 85.4 29 85 28.6 83Z')), K.shade(c, .4), { bevel: 2 }); strap(K, o, 69, 41, 38, -5.6, K.shade(c, .5), 50); strap(K, o, 68, 42, 52, -5, K.shade(c, .5), 52); K.hem([[66, 40], [84, 36], [92, 40]], 5, K.shade(c, .5), { pat: 'none' });
    K.leather(K.P('M34 10 C48 6 62 6 75 10 L78 31 C62 25 48 25 31 32Z'), K.lit(c, .22), { bevel: 3, stitch: [K.P('M33 28.6 C48 22.4 62 22.4 76 27.6')] }); K.fill(K.P('M35 10.8 C48 7 62 7 74 10.8 C62 14.6 48 14.6 35 10.8Z'), K.shade(c, .75)); if (G > 1) K.scroll(55, 23, 12, 0, M.trim, 1.5);
    K.rope([[42, 58], [37, 66]], 2, M.cord); K.ball(35.6, 70, 5, K.ramp('brass')[2], { gloss: 1 }); K.line(K.P('M31.6 71.6 L39.6 71.6'), '#3a1c08', 1.2);
  });
}, { fx: [[14, 40, 12], [88, 88, 9]] });

// 草上飛: plaited green slipper skimming the tips of the grass, leaf wings at the heel
feet('10:草上飛', (g, K, o, M, G) => {
  const c = M.dye('#7aa648'), d = M.dye('#4a7a3a'); K.shadow(0, 0, 1, 1, 0); for (const e of [[14, 14, 34], [24, -8, 30], [36, 12, 26], [48, -10, 30], [60, 14, 26], [72, -6, 30], [82, 14, 34], [90, 26, 32]]) K.leaf(e[0], 98, e[1], e[2], 5.4, e[1] > 0 ? '#5f9a44' : '#3f7a3c', { prof: 'blade', bend: 38, vein: 0 });
  for (const [x, y, k] of [[13, -4, .72], [-1, 21, .82]]) K.at(x, y, -12, k, () => {
    for (const e of [[-6, 34, 12], [-32, 34, 12], [-58, 30, 11]]) K.leaf(24, 58, e[0], e[1], e[2], '#8cc85a', { prof: 'ovate', bend: -14, vein: 5 }); K.solid(K.P('M14 70 C34 77 70 78 92 66 L94 71 C86 82 70 84 50 84 C32 84 16 80 14 70Z'), '#d8c07a', { bevel: 1.8, in() { K.rope([[10, 76], [50, 82], [96, 68]], 2.4, '#b89a50'); } });
    const p = K.P('M14 71 C9 58 11 46 22 43 C34 41 46 45 56 48 C72 50 88 53 95 61 C98 67 95 71 89 73 C70 79 34 79 14 71Z'); K.solid(p, c, { bevel: 5, in() { const W = [new Path2D(), new Path2D()]; for (let j = 0; j < 12; j++) for (let i = 0; i < 24; i++) { const x = 8 + i * 3.8, y = 44 + j * 3.2; W[j % 2].moveTo(x, y + (j % 2 ? 2.4 : 0)); W[j % 2].lineTo(x + 3.4, y + (j % 2 ? 0 : 2.4)); } K.line(W[0], K.lit(c, .42), 1.3); K.line(W[1], K.al(d, .75), 1.3); } });
    const q = K.P('M15 53 C19 43 36 43 52 49 C61 52 64 56 57 59.6 C42 64 22 64 15 53Z'); K.fill(q, '#2a3420'); K.clip(q, () => K.fill(K.ell(40, 65, 26, 8.6), '#e0cc88')); K.rope([[15, 53], [19, 46], [30, 44.6], [42, 46], [54, 50], [61, 55], [56, 59.6], [42, 62.4], [26, 60.6], [15, 53]], 3, G ? M.cord : '#c8b06a'); if (G > 2) K.relief(K.P('M16 72 C34 79 70 79 90 73'), M.trim, 1.6); if (G) K.stud(56, 59.6, 2.2, M.gem);
  });
}, { fx: [[82, 26, 13], [16, 24, 11]] });

// 飛龍靴: the toe is a dragon's head, the shaft its scaled neck, mane and horns sweeping back
feet('11:飛龍靴', (g, K, o, M, G) => {
  const c = M.dye('#b03a24'), au = K.ramp('gold'), jd = '#2f8a78'; K.shadow(54, 93, 40, 5, .5);
  sole(K, 'M27 80 L74 82 L84 88 L80 93 L31 93 C26 93 26 86 27 80Z', '#4a2a22', 2);
  for (const e of [[-66, 34], [-84, 30], [-48, 34], [-100, 24]]) K.leaf(38, 62, e[0], e[1], 10, G > 3 ? '#f0d070' : jd, { prof: 'lance', bend: 34, vein: 2, tip: '#bfe8c0' });
  const p = K.P('M29 12 L59 9 C57 28 55 40 62 48 C70 54 78 60 80 72 L78 85.4 L36 85.4 C28 85 27 80 28 74 C29 64 33 58 32 46Z'); K.solid(p, c, { bevel: 7, in() { K.scales([24, 12, 84, 86], 8, c); K.fill(K.P('M50 8 L62 8 C58 28 56 40 64 50 L56 56 C48 40 50 24 50 8Z'), au[2]); for (let i = 0; i < 8; i++) K.line(K.P(`M48 ${12 + i * 5.4} Q54 ${15 + i * 5.4} 62 ${11 + i * 5.4}`), au[0], 1); K.soft(38, 30, 10, '#ffffff', .35, 1.8); } });
  // head
  K.tube([[62, 52], [54, 40], [58, 26], [68, 18]], 7, 1.8, au[2], { n: 16 }); K.tube([[59, 34], [66, 32], [70, 27]], 3.6, 1.2, au[2], { n: 8 });
  K.solid(K.P('M58 74 C66 80 78 80 88 78 L92 82 C88 90 74 92 62 88Z'), c, { bevel: 3 }); K.fill(K.P('M66 72 L92 72 L88 80 L68 80Z'), '#5a1010'); K.leaf(74, 80, 74, 20, 5, '#e85a5a', { bend: -20, vein: 1 });
  K.solid(K.P('M54 56 C60 48 72 50 78 56 C84 57 90 55 95 60 C98 65 96 71 91 73 C82 75 74 74 66 76 C58 76 52 66 54 56Z'), K.lit(c, .1), { bevel: 4, hi: '#ffb070' }); for (const e of [[70, 74.6], [77, 74], [84, 73.6], [90, 72]]) K.fill(K.P(`M${e[0]} ${e[1] - 1} L${e[0] + 3.4} ${e[1] - 1.4} L${e[0] + 1.6} ${e[1] + 4.6}Z`), '#fff8e8'); for (const e of [[72, 80], [80, 79.6], [86, 78.6]]) K.fill(K.P(`M${e[0]} ${e[1]} L${e[0] + 3} ${e[1]} L${e[0] + 1.6} ${e[1] - 4}Z`), '#fff8e8');
  K.metal(K.P('M84 58 C90 53 98 56 97 63 C93 66 87 64 84 58Z'), au, { bevel: 1.6 }); K.ball(92.6, 60.6, 1.4, '#3a1010', { gloss: 0 }); K.eye(72, 59.6, 3.5, '#ffd040', { slit: 1, rot: 14 }); K.metal(K.P('M64 55.4 C70 51 77 53 80 57 C74 55.4 70 56 65 59Z'), au, { bevel: 1 }); for (const e of [[-30, 24], [-52, 20], [-72, 18]]) K.leaf(59, 64, e[0] - 40, e[1], 7, au[2], { prof: 'lance', bend: 30, vein: 0, tip: au[3] });
  K.tube([[92, 66], [99, 72], [96, 84], [99, 92]], 1.8, .6, au[3], { n: 12 }); K.hem([[27, 9], [42, 13], [61, 6]], 8, jd, { edge: au }); inside(K, 28, 60, 9.6, 3, c); if (G > 2) K.stud(44, 16, 3, M.gem);
}, { fit: .96, dx: -1, fx: [[84, 34, 12], [14, 40, 12]] });

// 踏雲靴: white boots with cloud-lobed cuffs standing on a bank of cloud
feet('12:踏雲靴', (g, K, o, M, G) => {
  const c = M.dye('#e8ecf2'), d = M.dye(o.c || '#3f74b8'), b = last(20, 33, 60, 90, 6); K.shadow(50, 96, 40, 3, .3); K.cloud(24, 90, 44, '#c8d8ec'); K.cloud(76, 86, 44, '#c8d8ec');
  const boot = c => {
    sole(K, b.sole(5), d, 1); cloth(K, K.P(b.up), c, { bevel: 7, brocade: bro(K, o, 'cloud', 12, d), folds: [[34, 53, 46, 61, 60, 53, 3], [33, 61, 48, 68, 64, 60, 2.6]] });
    K.solid(K.P('M68 62.6 C80 60 92 64 90 72 C88 82 78 85.4 66 85.4 C70 80 64 77 68 73 C72 70 66 67 68 62.6Z'), d, { bevel: 2.4 }); K.scroll(79, 80, 15, 14, M.trim, 1.7);
    K.solid(K.P('M27 11 C35 14 56 14 65 11 C70 17 68 26 62 27 C60 34 52 34 49 29 C45 35 37 34 35 28 C28 28 24 18 27 11Z'), d, { bevel: 3 }); K.line(K.P('M30 15 C28 22 32 26 37 24 C38 31 45 31 48 25 C51 31 58 30 59 24 C64 24 65 18 64 14.6'), G ? M.trim[3] : '#ffffff', 1.4); inside(K, 28, 64, 11.4, 3, d); K.scroll(45.6, 24, 10, 0, M.trim, 1.4); if (G) seat(K, o, 48, 41, 2.8); if (o.crane) plume(K, 40, 44, [[-30, 34, 9], [-50, 32, 9], [-12, 32, 8]], '#ffffff', '#2a2a3a');
  }; K.at(-4, 0, -3, .84, () => boot(K.shade(c, .12))); K.at(18, 7, 3, .86, () => boot(c)); K.cloud(46, 97, 52, '#f2f6fb');
}, { fit: .92, dy: -1, fx: [[88, 40, 11], [12, 36, 11]] });

// 登雲履: court shoes whose toe rises into a tall three-lobed cloud plate
feet('13:登雲履', (g, K, o, M, G) => {
  const c = M.dye('#7a3a6a'), w = WHITE[G], d = M.dye('#28405c'); K.shadow(50, 90, 42, 5, .45);
  const shoe = c => {
    sole(K, 'M8 72 L80 74 L86 68 L89 82 C88 87 82 88 74 88 L16 88 C8 88 6 80 8 72Z', w, 4, '#9a4a3a');
    cloth(K, K.P('M8 75 C4 62 8 52 20 50 C32 49 40 54 50 58 C62 62 70 56 74 48 L88 50 C90 62 90 72 82 78 C60 81 24 80 8 75Z'), c, { bevel: 6, brocade: bro(K, o, 'lotus', 12, K.lit(c, .5)), folds: [[62, 60, 68, 68, 60, 78, 3], [72, 56, 80, 66, 74, 78, 3]] });
    K.fill(K.P('M12 58 C16 50 32 50 48 58.6 C56 62 60 61.6 62 61 C54 68 18 70 12 58Z'), K.shade(d, .55)); K.line(K.P('M62 61 C56 62 52 60 48 58.6 C32 50 16 50 12 58'), M.trim[3], 2); K.hem([[7, 68], [44, 75], [82, 71]], 4.6, d, { pat: 'none' });
    const pl = 'M66 66 C66 56 69 50 66 43 C54 45 50 30 60 26 C58 12 76 6 82 14 C94 8 104 21 97 30 C103 40 92 47 88 42 C89 50 91 60 89 68 C83 73 72 72 66 66Z'; K.solid(K.P(pl), K.lit(c, .1), { bevel: 4 }); K.line(K.P(pl), M.trim[G ? 3 : 2], 1.5); K.at(77.6, 29.6, 0, 1, () => { K.solid(K.P('M-1 34 C-3 24 -2 18 -4 10 C-13 11 -13 1 -8 0 C-10 -9 0 -12 3 -6 C10 -10 16 -1 11 2 C14 9 7 12 5 9 C5 18 6 26 5 34Z'), d, { bevel: 2 }); for (const e of [-1, 1]) K.scroll(1 + e, 9, 12, e * 10, M.trim, 1.6, e); if (G) seat(K, o, 1, 1, 3.4); if (G > 2) K.beads([[1, 14], [1.6, 20], [2, 27]], 4, 1.3, '#fff4e0'); });
  }; K.at(-4, -10, -3, .8, () => shoe(K.shade(c, .14))); K.at(8, 8.6, 0, .92, () => shoe(c));
}, { fit: .92, dy: 2.5, fx: [[92, 60, 10], [16, 24, 12]] });

// 蓮花履: slippers whose toes open as lotus blossoms, resting on a floating leaf
feet('14:蓮花履', (g, K, o, M, G) => {
  const pk = M.dye(G > 3 ? '#fbdfe4' : '#f0a0b8'), gr = M.dye('#4f9470'); K.shadow(50, 94, 42, 4, .4);
  const lf = K.P('M4 82 C6 70 26 64 50 64 C76 64 96 72 96 82 C96 92 74 97 50 97 C24 97 4 93 4 82Z'); K.solid(lf, gr, { bevel: 4, in() { for (let i = 0; i < 14; i++) { const a = i * .449; K.line(K.poly([[50, 80], [50 + Math.cos(a) * 50, 80 + Math.sin(a) * 18]], true), K.al(K.lit(gr, .6), .6), 1.1); } } }); K.line(K.P('M8 84 C16 93 34 95 50 95 C68 95 86 92 93 84'), K.al('#d8f4d0', .7), 1.2);
  const shoe = (c, fr) => {
    K.solid(K.P('M7 62 C20 71 58 74 84 68 L86 74 C72 82 40 83 18 79 C9 76 6 70 7 62Z'), '#fff4e8', { bevel: 1.8 }); K.line(K.P('M8 70 C24 78 60 79 85 72'), M.trim[2], 1.6);
    cloth(K, K.P('M7 64 C2 52 4 40 13 36 C18 42 28 46 44 48 C58 50 76 48 88 56 C90 66 84 70 74 71.6 C52 75 20 73 7 64Z'), c, { bevel: 6, brocade: bro(K, o, 'lotus', 11, '#fff0f4'), in() { K.soft(16, 58, 12, '#ffffff', .5); K.soft(50, 70, 20, '#c04878', .45, .5); } });
    const op = K.P('M11 46 C20 46 36 46 48 51 C54 55 52 60 46 61 C32 64 15 59 11 46Z'); K.fill(op, K.lin(12, 44, 50, 62, 0, '#4a1c30', 1, '#c8dcb0')); K.line(op, M.trim[3], 2.2);
    for (const [a, l, w, k] of [[-62, 21, 13, .12], [74, 23, 13, .12], [-34, 27, 14, .06], [48, 28, 14, .06], [-10, 31, 15, 0], [22, 31, 15, 0], [6, 25, 14, -1]]) K.leaf(74, 61, a, l * (fr ? 1.08 : 1), w, k < 0 ? K.lit(c, .3) : K.shade(c, k), { prof: 'lotus', base: '#fff4ee', tip: '#d23c70', vein: 4, vc: '#c04070', va: .35, bend: -a * .25, edge: G > 2 ? M.trim[3] : null });
    K.solid(K.P('M57 60 C62 57 86 56 91 60 C88 69 80 72 73 72 C66 72 59 68 57 60Z'), gr, { bevel: 2 }); K.metal(K.ell(74, 64, 5.4, 4.6), M.trim, { bevel: 1.4 }); K.ball(74, 63.4, 3.3, '#fff6ee', { gloss: 1, sss: '#ffc0d0' });
  }; K.at(17, -14, -5, .8, () => shoe(K.shade(pk, .16))); K.at(0, 12, 2, .92, () => shoe(pk, 1));
}, { fx: [[12, 26, 10], [90, 90, 9]] });

// 凌波仙履: one light slipper on tiptoe over rings of water, ribbon wound about an unseen ankle
feet('15:凌波仙履', (g, K, o, M, G) => {
  const c = M.dye(o.c || '#4aa0b8'), w = '#eef6f4'; K.shadow(0, 0, 1, 1, 0); K.back(() => { for (const [r, a] of [[42, .5], [31, .7], [19, .9]]) { K.line(K.ell(58, 89, r, r * .2), K.al('#5ab4d8', a), 1.6); K.line(K.ell(57.4, 88.4, r, r * .2), K.al('#e4faff', a), .8); } K.soft(58, 89, 40, '#4aa8d8', .45, .24); });
  // ribbon: back turns, slipper, front turns
  for (const e of [[36, 9], [32, 25]]) K.ribbon([[e[0] - 11, e[1] + 9], [e[0], e[1] + 3], [e[0] + 13, e[1] + 6]], 4, K.shade(w, .34), { tail: 0, turns: 1 });
  K.ribbon([[25, 42], [14, 46], [10, 58], [2, 62]], 4.6, w, { turns: 3 }); K.ribbon([[24, 43], [17, 54], [20, 66], [12, 76]], 4, K.shade(w, .12), { turns: 3, ph: 1 });
  K.solid(K.P('M20 44 C24 58 40 66 50 78 C54 84 58 88 62 87 L60 91 C52 92 46 86 40 78 C30 68 18 60 16 48Z'), '#f4ead0', { bevel: 1.6 });
  cloth(K, K.P('M17 47 C16 37 24 33 31 38 C38 46 46 50 56 53 C64 58 68 72 63 87 C56 88 52 80 46 74 C36 64 20 60 17 47Z'), c, { bevel: 5, silk: .8, brocade: bro(K, o, 'wave', 10, '#ffffff'), folds: [[40, 52, 50, 62, 54, 78, 2.6], [30, 44, 34, 54, 44, 66, 2.6]] });
  K.fill(K.P('M21 42 C24 36 30 38 34 43 C40 49 48 52 55 53.4 C48 58 28 56 21 42Z'), K.shade(c, .65)); K.line(K.P('M55 53.4 C48 52 40 49 34 43 C30 38 24 36 21 42'), M.trim[3], 1.8); K.at(59, 62, 24, 1, () => { K.relief(K.P('M-7 6 C-9 -2 -2 -8 4 -4 C8 0 3 5 0 2 M4 -4 C10 -8 14 -2 11 4'), M.trim, 1.6); }); K.ball(58, 59, 4, '#ffffff', { gloss: 1, sss: '#a8e8ff' });
  for (const e of [[40, 6], [36, 22], [31, 36]]) K.ribbon([[e[0] - 15, e[1] + 11], [e[0] - 3, e[1] + 12], [e[0] + 9, e[1] + 1]], 4.6, w, { tail: 0, turns: 1.4 }); bow(K, 47, 10, 1.25, w, 26, 16); if (G) seat(K, o, 47, 10, 2.4);
  K.front(() => { for (const e of [[76, 76, 2.4], [84, 66, 1.7], [44, 88, 1.6], [70, 70, 1.4]]) K.ball(e[0], e[1], e[2], '#8ad4f0', { gloss: 1 }); });
  if (o.ice) { for (const e of [[-24, 13], [20, 11], [-2, 17]]) K.at(22, 38, e[0] - 30, 1, () => K.gem([[-2.4, 0], [-2.6, -e[1] * .7], [0, -e[1]], [2.6, -e[1] * .7], [2.4, 0]], '#bfeaff', { table: .35 })); K.at(58, 59, 15, 1, () => { for (let i = 0; i < 6; i++) K.at(0, 0, i * 60, 1, () => K.line(K.P('M0 0 L0 -7 M0 -4 L-2 -6 M0 -4 L2 -6'), '#f4fcff', 1.1)); }); }
}, { fx: [[82, 46, 12], [14, 24, 11]] });

// 步雲履: black satin seen from the front, broad cloud heads laid over the toes, very thick white soles
feet('16:步雲履', (g, K, o, M, G) => {
  const c = '#26283a', w = '#fbf6ea', au = 'gold', s = 1; K.shadow(50, 88, 42, 6, .5); K.cloud(24, 88, 44, '#dce6f2'); K.cloud(76, 88, 44, '#dce6f2');
  const f = () => {
    K.solid(K.P('M-22 14 L22 14 L23 28 C12 34 -12 34 -23 28Z'), w, { bevel: 2, in() { for (const y of [20, 24.6]) K.line(K.P(`M-24 ${y} Q0 ${y + 5} 24 ${y}`), '#c03a2c', 1.1); } });
    cloth(K, K.P('M-13 -34 C-6 -40 6 -40 13 -34 C16 -20 24 -6 23 16 C12 22 -12 22 -23 16 C-24 -6 -16 -20 -13 -34Z'), c, { bevel: 7, silk: .9 }); K.fill(K.ell(0, -28, 11.4, 9), K.lin(0, -37, 0, -18, 0, '#14121c', 1, '#c8b88c')); K.line(K.ell(0, -28, 11.8, 9.4), K.ramp(au)[2], 2); K.line(K.P('M0 -19 L0 -8'), K.ramp(au)[3], 1.6);
    const d = 'M0 18 C-10 18 -8 10 -12 11 C-21 12 -22 0 -14 -1 C-14 -9 -4 -11 0 -4 C4 -11 14 -9 14 -1 C22 0 21 12 12 11 C8 10 10 18 0 18Z'; K.solid(K.P(d), w, { bevel: 3 }); K.line(K.P(d), K.ramp(au)[2], 1.5); for (const e of [-1, 1]) K.relief(K.P(`M${e * 2} 12 C${e * 3} 6 ${e * 16} 9 ${e * 15} 4 C${e * 14} 0 ${e * 9} 1 ${e * 10} 5 M${e * 1} 3 C${e * 2} -4 ${e * 9} -5 ${e * 9} -1`), '#3f74b8', 1.6); K.stud(0, 6, 3.4, M.gem, au);
  }; K.at(29, 48, -4, 1.08, f); K.at(71, 50, 4, 1.1, f); K.cloud(50, 95, 50, '#ffffff');
}, { fit: .98, fx: [[88, 20, 11], [12, 20, 11]] });

// 藕絲步雲履: woven from lotus thread: strands drawn from the cut root sag down into the shoe they are weaving
feet('17:藕絲步雲履', (g, K, o, M, G) => {
  const c = '#f0dfd0', th = '#fffaf0', rt = '#e8cdb8'; K.shadow(54, 95, 40, 4, .4); K.cloud(70, 94, 44, '#e4dcec'); K.cloud(32, 95, 42, '#efe8f2');
  K.at(20, 18, 28, .86, () => { K.solid(K.P('M-20 -14 C-34 -18 -34 18 -20 14 C-18 6 -18 -6 -20 -14Z'), K.shade(rt, .12), { bevel: 4 }); K.solid(K.P('M-20 -11 C-12 -20 6 -20 14 -15 L14 15 C6 20 -12 20 -20 11 C-17 4 -17 -4 -20 -11Z'), rt, { bevel: 7 }); K.line(K.P('M-20 -11 C-17 -4 -17 4 -20 11'), '#8a5a44', 2.2); });
  const S = L => { K.line(K.blob(L, true), K.al('#7a5048', .75), 1.8); K.line(K.blob(L, true), th, 1); }; for (const L of [[[36, 14], [50, 34], [66, 36], [76, 50]], [[38, 20], [48, 40], [58, 42], [66, 54]], [[38, 26], [44, 44], [52, 48], [56, 58]], [[36, 32], [38, 46], [44, 50], [46, 60]], [[32, 37], [31, 48], [35, 54], [36, 62]]]) S(L);
  K.at(32, 25, 28, .86, () => { K.solid(K.ell(0, 0, 9, 15.4), '#fbeee2', { bevel: 2.4 }); for (let i = 0; i < 7; i++) { const a = i * .9; K.fill(K.ell(Math.sin(a) * 5.3, -Math.cos(a) * 9.6, 1.9, 3.2, i * 51), '#7a4438'); } K.fill(K.ell(0, 0, 1.7, 2.6), '#7a4438'); });
  K.at(7, 21, -3, .84, () => {
    K.solid(K.P('M8 64 C20 70 60 74 82 70 C90 68 96 60 97 52 L99 62 C99 76 88 83 76 83.6 L24 83 C11 82 6 76 8 64Z'), '#fff6e8', { bevel: 2.2, in() { K.line(K.P('M6 74 C24 79 70 80 99 68'), '#d88a9a', 2); } });
    const u = K.P('M8 65 C3 52 6 38 17 34 C24 40 36 44 50 46 C64 48 74 50 82 44 C86 36 97 36 98 46 C100 60 94 70 82 72 C58 75 22 73 8 65Z'); K.solid(u, c, { bevel: 7 }); K.clip(u, () => { const p = new Path2D(); for (let i = -8; i < 22; i++) for (const s of [1, -1]) { p.moveTo(i * 6, s > 0 ? 30 : 78); p.lineTo(i * 6 + 30, s > 0 ? 78 : 30); } K.line(p, K.al('#9a6a5a', .6), 2.1); K.line(p, th, 1.1); K.soft(24, 60, 16, '#ffffff', .4); K.soft(70, 70, 20, '#d88a9a', .5, .6); });
    const op = K.P('M12 46 C20 44 38 46 50 51 C58 55 55 60 48 61 C34 64 16 60 12 46Z'); K.fill(op, K.lin(12, 44, 50, 62, 0, '#6a3a3c', 1, '#f0d8c8')); K.line(op, '#a85a6c', 3.4); K.line(op, G > 1 ? M.trim[3] : '#f4b8c4', 1.8);
    K.scroll(88, 57, 17, -20, G > 1 ? M.trim : K.ramp('#d88a9a'), 2.4); K.lotus(66, 66, 14, '#f4a8bc'); if (G > 1) K.stud(92, 46, 2.6, M.gem, M.trim);
  });
}, { fit: .9, dx: 3, fx: [[84, 24, 11], [14, 64, 10]] });

// 風火輪: a pair of golden wheels, flame rims blown back, gale hubs
feet('18:風火輪', (g, K, o, M, G) => {
  K.shadow(50, 95, 34, 3, .3); const wheel = r => {
    for (let i = 0; i < 13; i++) { const a = i / 13 * 360, q = a * RAD, x = Math.sin(q) * r * .96, y = -Math.cos(q) * r * .96, l = r * (.5 + .22 * (i % 2) + .24 * Math.max(0, -Math.sin(q))); for (const [k, c, w] of [[1, '#d8381a', .36], [.72, '#f68a24', .24], [.44, '#ffe48a', .13]]) K.fill(K.lock(x, y, x + Math.sin(q - .3) * l * .6 * k, y - Math.cos(q - .3) * l * .6 * k, x + Math.sin(q - .95) * l * k * 1.15, y - Math.cos(q - .95) * l * k * 1.15, r * w * .6), c); }
    for (let i = 0; i < 8; i++) K.at(0, 0, i * 45 + 10, 1, () => K.metal(K.P(`M${-r * .06} ${-r * .2} C${-r * .16} ${-r * .5} ${r * .1} ${-r * .6} ${-r * .03} ${-r * .84} L${r * .11} ${-r * .84} C${r * .24} ${-r * .56} ${-r * .02} ${-r * .46} ${r * .1} ${-r * .2}Z`), 'gold', { bevel: 1.2, line: .9 }));
    K.ring(0, 0, r * .87, r * .87, 0, r * .19, '#e0a02c'); K.line(K.ell(0, 0, r * .87), K.al('#fff4c0', .7), .8); K.ring(0, 0, r * .72, r * .72, 0, r * .05, '#c84a1c'); for (let i = 0; i < 8; i++) { const a = (i * 45 + 32) * RAD; K.ball(Math.sin(a) * r * .87, -Math.cos(a) * r * .87, r * .075, i % 2 ? '#e8381c' : '#38b8a8', { gloss: 1 }); }
    K.metal(K.ell(0, 0, r * .27), 'gold', { bevel: 2 }); K.ball(0, 0, r * .17, '#ff6a24', { gloss: 1, sss: '#ffe070' });
  }; K.glow(50, 50, 48, '#ff6a20', .6); K.at(33, 34, 0, 1, () => wheel(21)); K.at(62, 62, 0, 1, () => wheel(27));
}, { fit: .92, dx: 1, fx: [[88, 26, 10], [14, 74, 13]] });

/** Woodblock print of a galloping horse, about 40 wide, centred on (0, 0). */
const horse = (K, c, hi) => { const L = (p, w) => K.line(K.P(p), c, w); K.fill(K.P('M-12 -6 C-6 -10 4 -9 9 -11 C12 -15 13 -19 17 -21 L18 -24 L20 -21 C23 -19 25 -16 27 -13 C27 -10 24 -10 22 -12 C20 -12 19 -12 18 -10 C17 -5 14 0 10 2 C4 4 -4 3 -9 4 C-15 4 -17 -2 -12 -6Z'), c); L('M9 0 C14 3 19 1 23 4 L27 2', 2.6); L('M7 1 C9 7 14 7 17 11 L21 11', 2.4); L('M-10 1 C-14 6 -18 5 -21 10 L-25 9', 3); L('M-8 2 C-9 7 -14 9 -15 14 L-19 15', 2.6); K.fill(K.P('M-13 -5 C-19 -9 -23 -5 -29 -8 C-26 -2 -20 -1 -14 0Z'), c); K.fill(K.P('M17 -22 C11 -21 9 -16 4 -16 C6 -14 5 -12 1 -11 C6 -9 11 -10 13 -14Z'), c); if (hi) { K.line(K.P('M-3 -8 C-2 -4 -2 0 -4 3 M3 -9 C4 -4 4 0 3 3'), hi, 1.3); K.line(K.P('M10 -9 C13 -8 15 -6 16 -4'), hi, 1.1); K.fill(K.ell(21, -16.6, .8), hi); } };
// 神行甲馬: two printed paper horses to be tied on the calves, red cord, wind under them
feet('19:神行甲馬', (g, K, o, M, G) => {
  K.shadow(50, 93, 34, 4, .35); K.glow(50, 50, 42, '#ffe08a', .4); const slip = (f, s) => {
    const p = K.P('M-20 -36 C-6 -33 8 -39 20 -36 C18 -20 23 -4 20 12 C19 22 22 30 19 38 C8 35 -8 41 -20 37 C-18 24 -23 10 -20 -4 C-19 -16 -22 -26 -20 -36Z'); K.solid(p, s ? '#e2ba58' : '#f0cf74', { mat: 'paper', bevel: 4, in() { K.fill(K.P('M4 -40 C12 -10 6 14 14 42 L26 42 L26 -40Z'), K.al('#8a5a1c', .18)); } });
    K.line(K.rrect(-16.4, -31, 32.8, 64, 2), '#b0301e', 1.5); K.line(K.rrect(-14.2, -28.8, 28.4, 59.6, 1), '#b0301e', .7); K.at(-.4, 3, -8, .56, () => horse(K, '#a02818', '#f0cf74')); K.cloud(0, 24, 20, '#d8684c'); for (const e of [-1, 1]) K.relief(K.P(`M${e * 2} -20 C${e * 3} -26 ${e * 11} -26 ${e * 11} -21 C${e * 10} -17 ${e * 6} -18 ${e * 7} -21`), '#b0301e', 1.3); K.ball(0, -18, 3.4, '#d83a20', { gloss: .6 });
  }; K.at(32, 45, -13, .98, () => slip(0, 1)); K.at(64, 52, 8, 1.06, () => slip(1));
  K.rope([[10, 68], [30, 72], [54, 70], [88, 74]], 3.4, '#c8302a'); K.rope([[9, 72], [30, 76], [54, 74], [88, 78]], 3.4, '#a82420'); K.knot(47, 73, 6.6, '#d8382c'); K.ribbon([[45, 78], [38, 84], [42, 92]], 3, '#c8302a', { turns: 1 }); K.ribbon([[50, 78], [56, 84], [53, 94]], 3, '#c8302a', { turns: 1 });
}, { fx: [[84, 20, 13], [14, 82, 12]] });

// =====================================================================================================
// 令牌 token
// =====================================================================================================
/** Cord from a hole at (x, y) up to a loop, or down to a tassel (len). */
const loop = (K, x, y, h, w, c) => K.rope([[x, y], [x - w, y - h * .5], [x, y - h], [x + w, y - h * .5], [x, y]], 2.8, c);
const drop = (K, o, x, y, len, c, bead) => { K.rope([[x, y], [x, y + 6]], 2.2, c); K.ball(x, y + 8, 3.4, bead || (o.g > 1 ? o.mat.jade : '#c8a050'), { gloss: .9 }); K.tassel(x, y + 11.5, len, 8, c); if (o.g) K.metal(K.rrect(x - 3, y + 12, 6, 3, 1), o.mat.trim, { bevel: .8, line: .6 }); };
/** Seal impression: a square frame round a square spiral. */
const chop = (K, x, y, s, c) => { K.line(K.rrect(x, y, s, s, s * .1), c || '#b8281e', s * .17); const X = v => x + s * v, Y = v => y + s * v; K.line(K.P(`M${X(.26)} ${Y(.74)} L${X(.26)} ${Y(.28)} L${X(.74)} ${Y(.28)} L${X(.74)} ${Y(.72)} L${X(.48)} ${Y(.72)} L${X(.48)} ${Y(.5)}`), c || '#b8281e', s * .11, 'butt'); };
/** Slab with thickness toward the lower right: side colour, then the face through paint(p). */
const slab = (K, d, side, dx, dy, face) => { const p = K.P(d), g = K.g; g.save(); for (let i = 3; i > 0; i--) { g.save(); g.translate(dx * i / 3, dy * i / 3); K.fill(p, i === 3 ? K.shade(side, .25) : side); if (i === 3) K.line(p, K.al(K.shade(side, .8), .8), 1); g.restore(); } g.restore(); face(p); return p; };
/** Running hand seen from afar: one unbroken line down each column, never a readable character. */
const scrawl = (K, x, y, w, h, c, cols, lw) => { const a = w / cols; for (let i = 0; i < cols; i++) { const X = x + a * (i + .5), L = []; let t = 0, s = 1; while (t < 1) { const k = K.R(); L.push([X + s * a * (k < .3 ? .05 : K.rr(.12, .4)), y + h * t]); if (k > .72) L.push([X - s * a * .1, y + h * t - a * .22]); t += a / h * K.rr(.22, .7); s = -s; } const m = lw || a * .18, q = K.curve(L, 40); K.fill(K.strip(q, u => -m * (.34 + .3 * Math.sin(u * 23 + i)), u => m * (.34 + .3 * Math.sin(u * 23 + i)), 60), c); } };
const TAO = (K, x, y, r) => { const g = K.g; K.fill(K.ell(x, y, r), '#f4ecd8'); g.fillStyle = '#1c1a24'; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, Math.PI / 2); g.arc(x, y + r / 2, r / 2, Math.PI / 2, -Math.PI / 2, true); g.arc(x, y - r / 2, r / 2, Math.PI / 2, -Math.PI / 2); g.fill(); K.fill(K.ell(x, y + r / 2, r * .16), '#1c1a24'); K.fill(K.ell(x, y - r / 2, r * .16), '#f4ecd8'); };
/** Peaks as a stepped relief: list of [x, top, half width]. */
const peaks = (K, L, base, r) => { r = K.ramp(r); for (const e of L) { K.fill(K.P(`M${e[0] - e[2]} ${base} C${e[0] - e[2] * .5} ${base - 3} ${e[0] - e[2] * .3} ${e[1] + 5} ${e[0]} ${e[1]} L${e[0] + e[2] * .1} ${base}Z`), r[3]); K.fill(K.P(`M${e[0]} ${e[1]} C${e[0] + e[2] * .3} ${e[1] + 5} ${e[0] + e[2] * .5} ${base - 3} ${e[0] + e[2]} ${base} L${e[0] + e[2] * .05} ${base} L${e[0] + e[2] * .14} ${e[1] + 9}Z`), r[1]); K.line(K.P(`M${e[0] - e[2]} ${base} C${e[0] - e[2] * .5} ${base - 3} ${e[0] - e[2] * .3} ${e[1] + 5} ${e[0]} ${e[1]} C${e[0] + e[2] * .3} ${e[1] + 5} ${e[0] + e[2] * .5} ${base - 3} ${e[0] + e[2]} ${base}`), r[0], .8); } };

// 問道牌: contestant's wooden tag with cut corners: a gate at the head of a stair, light coming through
token('0:問道牌', (g, K, o, M, G) => {
  const c = K.lit(M.wood, .2), t = K.ramp(G ? M.trim : 'copper'); K.shadow(50, 94, 26, 4, .4); loop(K, 50, 20, 16, 9, M.cord); K.at(50, 53, -5, 1, () => {
    slab(K, 'M-16 -36 L16 -36 L26 -26 L26 32 L18 40 L-18 40 L-26 32 L-26 -26Z', K.shade(c, .5), 3, 3, p => { K.solid(p, c, { mat: 'wood', vert: 1, bevel: 5 }); if (G > 1) K.relief(p, t, 2); });
    const w = K.P('M-13 -30 L13 -30 L20 -23 L20 29 L15 34 L-15 34 L-20 29 L-20 -23Z'); K.fill(w, K.shade(c, .5)); K.clip(w, () => { K.fill(w, K.lin(0, -30, 0, 34, 0, K.shade(c, .62), 1, K.shade(c, .3))); K.soft(0, 2, 20, '#ffe8a8', .9, 1.2); }); K.engrave(w, c, 1.3); K.metal(K.ell(0, -31, 3.6), t, { bevel: 1 }); K.fill(K.ell(0, -31, 1.6), '#1a100c');
    for (const s of [-1, 1]) K.solid(K.P(`M${s * 9} -6 L${s * 13.4} -6 L${s * 13.4} 16 L${s * 9} 16Z`), M.dye('#a03a28'), { bevel: 1.4 }); K.solid(K.P('M-15 -6 L15 -6 L15 -1 L-15 -1Z'), t[2], { bevel: 1 }); K.solid(K.P('M-20 -7 C-13 -10 -9 -14 -7 -20 L7 -20 C9 -14 13 -10 20 -7 L18 -3 Q0 -9 -18 -3Z'), M.dye('#3f746e'), { bevel: 2.4 });
    [[17, 27], [14, 21.4], [11, 16]].forEach((q, i) => K.solid(K.P(`M${-q[0]} ${q[1]} L${q[0]} ${q[1]} L${q[0] + 1} ${q[1] + 6} L${-q[0] - 1} ${q[1] + 6}Z`), i % 2 ? '#dcc49c' : '#f0dcb4', { bevel: 1.2 })); if (G > 1) seat(K, o, 0, -14, 2.4);
  }); drop(K, o, 78, 62, 14, M.cord); K.rope([[56, 19], [70, 26], [79, 42], [78, 62]], 2, M.cord);
}, { fx: [[84, 30, 11], [16, 72, 11]] });

// 薦書: long envelope with a strip down the front, letter drawn half out, vermilion wax over the fold
token('1:薦書', (g, K, o, M, G) => {
  const c = M.dye(G > 1 ? '#5a7890' : '#d0a860'), pp = WHITE[Math.max(1, G)]; K.shadow(52, 93, 32, 5, .4); K.at(51, 52, 9, 1, () => {
    K.at(4, -7, 7, 1, () => { K.solid(K.P('M-21 -40 L21 -40 L21 20 L-21 20Z'), pp, { mat: 'paper', bevel: 2.4 }); scrawl(K, -18, -37, 36, 40, '#2a2024', 5); });
    const e = K.P('M-27 -22 L27 -22 L28 40 L-27 41Z'); K.solid(e, c, { mat: 'paper', bevel: 5, in() { if (G > 1) K.brocade(e.b, 'cloud', G > 2 ? M.trim[3] : '#e8f0f4', 13, .5); } }); K.fill(K.P('M-27 -22 L-13 9 L-13 41 L-27 41Z'), K.al('#fff6e0', .16)); K.line(K.P('M-27 -22 L-13 9 M27 -22 L13 9'), K.al(K.shade(c, .6), .7), .9);
    K.solid(K.P('M-9.4 -10 L9.4 -10 L9.4 34 L-9.4 34Z'), '#b8322a', { bevel: 1.4 }); K.solid(K.P('M-6.8 -7.4 L6.8 -7.4 L6.8 31.4 L-6.8 31.4Z'), '#f6ead0', { mat: 'paper', bevel: 1 }); scrawl(K, -5, 4, 10, 25, '#1f181c', 1, 1.9); K.solid(K.P('M-28 -23 L28 -23 L17 -8 L-17 -8Z'), K.shade(c, .12), { bevel: 2 });
    K.solid(K.blob([[-7, -19], [0, -22], [8, -19], [11, -10], [7, -2], [0, 1], [-8, -2], [-10, -10]]), '#c2281e', { bevel: 3.4, gloss: .6 }); K.line(K.ell(0, -10.4, 6.2), '#ff9a80', 1); for (const a of [0, 72, 144, 216, 288]) K.leaf(0, -10.4, a, 5.6, 3.4, '#e8604c', { prof: 'petal', vein: 0, line: .5 });
    chop(K, 14, 27, 9.6);
  });
}, { fx: [[84, 26, 11], [14, 74, 11]] });

// 外門令: rough round-headed board, three outer hills and a winding path burnt into the grain, an iron ring
token('2:外門令', (g, K, o, M, G) => {
  const c = K.lit(M.wood, .1), r = ['iron', 'brass', 'silver', 'gold', 'gold'][G]; K.shadow(50, 94, 26, 4, .4); K.ring(50, 14, 7, 8, 0, 2.6, K.ramp(r)[2], 'back');
  slab(K, 'M28 38 C28 22 38 15 50 15 C62 15 72 22 72 38 L73 82 L62 90 L38 90 L27 82Z', K.shade(c, .5), 4, 3, p => { K.solid(p, c, { mat: 'wood', vert: 1, bevel: 5 }); });
  const w = K.P('M33 40 C33 28 40 22 50 22 C60 22 67 28 67 40 L68 78 L60 84 L40 84 L32 78Z'); K.engrave(w, c, 1.6); K.clip(w, () => { K.fill(w, K.al(K.shade(c, .6), .4)); K.fill(K.ell(57, 38, 5.4), K.lit(c, .7)); peaks(K, [[42, 42, 14], [62, 48, 13], [50, 34, 13]], 64, G > 1 ? M.trim : K.lit(c, .25)); K.fill(K.P('M32 64 L68 64 L68 84 L32 84Z'), K.shade(c, .35)); for (const e of [[K.shade(c, .6), 6.4], [K.lit(c, .55), 4]]) K.line(K.P('M46 86 C40 78 62 76 58 70 C55 67 48 68 50 63'), e[0], e[1]); });
  K.ring(50, 14, 7, 8, 0, 2.6, K.ramp(r)[2], 'front'); K.metal(K.P('M42 18 C46 14 54 14 58 18 L57 25 C53 28 47 28 43 25Z'), r, { bevel: 1.6, matte: !G }); if (G) K.stud(50, 21.6, 2, M.gem, null, { rim: 0 }); for (const s of [-1, 1]) K.metal(K.ell(50 + s * 18.6, 79, 1.8), r, { bevel: .8, matte: !G });
  if (M.worn) { K.line(K.P('M62 89 L60 78 L63 70'), K.shade(c, .75), 1.2); K.line(K.P('M31 30 L36 36'), K.shade(c, .7), 1); } K.ribbon([[45, 8], [36, 12], [30, 6], [22, 12]], 3, M.cord, { turns: 2 });
}, { fx: [[84, 34, 12], [14, 60, 11]] });

// 內門令: a jade moon gate on a stepped base, its two doors ajar and light behind them
token('3:內門令', (g, K, o, M, G) => {
  const j = K.mix(M.jade, '#5fae8c', G ? .3 : .1), t = M.trim; K.shadow(50, 94, 32, 4, .4); loop(K, 50, 15, 13, 7, M.cord);
  K.jade(K.P('M22 74 L78 74 L82 80 L82 90 L18 90 L18 80Z'), K.shade(j, .12), { bevel: 3 }); K.line(K.P('M19 81 L81 81'), K.al(K.shade(j, .7), .7), 1); K.jade(K.ell(50, 47, 34), j, { bevel: 5 }); K.relief(K.ell(50, 47, 32), t, 1.5);
  for (let i = 0; i < 12; i++) if (i !== 6) K.at(50, 47, i * 30, 1, () => K.engrave(K.P('M-4 -28.6 C-3 -31 0 -31 0 -28.6 C0 -31 3 -31 4 -28.6'), j, 1));
  const h = K.ell(50, 47, 24); K.fill(h, '#1a2a2c'); K.clip(h, () => { K.soft(50, 50, 24, G > 1 ? o.el.light : '#ffe8b0', .95); peaks(K, [[44, 38, 9], [54, 32, 10]], 62, '#8fb8b0'); K.fill(K.P('M26 62 L74 62 L74 74 L26 74Z'), '#e8d8b0'); for (const s of [-1, 1]) { const X = v => 50 + s * v; K.solid(K.P(`M${X(26)} 20 L${X(11)} 28 L${X(11)} 68 L${X(26)} 76Z`), M.dye('#a03a2c'), { bevel: 2 }); for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) K.ball(X(20.6 - k * 5), 38 + i * 9, 1.4, K.ramp(t)[2], { gloss: .8 }); K.ring(X(13.6), 49, 2.4, 2.8, 0, 1, K.ramp(t)[2]); } }); K.relief(K.ell(50, 47, 24), t, 2.4);
  K.metal(K.P('M42 12 C46 8 54 8 58 12 L56 19 L44 19Z'), t, { bevel: 1.4, matte: !G }); if (G) K.stud(50, 14.6, 2, M.gem, null, { rim: 0 }); K.metal(K.P('M40 76 L60 76 L57 87 L43 87Z'), t, { bevel: 1.6, matte: !G }); K.engrave(K.P('M46 80 L54 80 M45.4 83.4 L54.6 83.4'), K.ramp(t)[2], 1);
}, { fx: [[84, 24, 12], [16, 26, 11]] });

// 長老令: ruyi-headed tablet of old jade with a pine leaning over it
token('4:長老令', (g, K, o, M, G) => {
  const j = K.mix(M.jade, '#d8c890', .3), t = M.trim; K.shadow(50, 95, 24, 4, .4); drop(K, o, 50, 83, 9, M.cord);
  slab(K, 'M50 6 C60 4 66 10 65 16 C76 13 86 20 84 30 C82 39 72 40 67 37 L66 78 C62 85 38 85 34 78 L33 37 C28 40 18 39 16 30 C14 20 24 13 35 16 C34 10 40 4 50 6Z', K.shade(j, .5), 2.4, 2.4, p => { K.jade(p, j, { bevel: 5 }); K.line(p, K.ramp(t)[2], 1.7); });
  for (const s of [-1, 1]) K.relief(K.P(`M${50 + s * 4} 30 C${50 + s * 12} 34 ${50 + s * 30} 36 ${50 + s * 29} 27 C${50 + s * 27} 19 ${50 + s * 18} 22 ${50 + s * 21} 28 M${50 + s * 2} 22 C${50 + s * 4} 10 ${50 + s * 13} 13 ${50 + s * 9} 18`), t, 1.9);
  const w = K.P('M39 40 L61 40 L61 74 C56 78 44 78 39 74Z'); K.fill(w, K.al(K.shade(j, .55), .5)); K.engrave(w, j, 1.2); K.clip(w, () => { K.soft(54, 50, 10, '#fff4c8', .8); }); K.tube([[41, 76], [44, 66], [50, 60], [47, 51], [54, 46]], 4.6, 1.6, '#6a4226', { n: 16 }); K.tube([[49, 60], [56, 58], [59, 60]], 2, 1, '#6a4226', { n: 6 }); for (const e of [[54, 45, 9], [44, 52, 7.4], [58, 58, 7], [47, 43, 6.4]]) { K.solid(K.blob([[e[0] - e[2], e[1] + 1.4], [e[0] - e[2] * .5, e[1] - 2.6], [e[0] + e[2] * .2, e[1] - 3.6], [e[0] + e[2], e[1] + 1], [e[0], e[1] + 2.6]]), '#2f7a50', { bevel: 1.6 }); for (let i = -2; i < 3; i++) K.line(K.P(`M${e[0]} ${e[1] + 2} L${e[0] + i * e[2] * .4} ${e[1] - 2.4}`), K.al('#a8e0a8', .7), .6); }
  K.stud(50, 26, 4.6, M.gem, t); if (G > 2) { for (const s of [-1, 1]) { K.stud(50 + s * 25.4, 27, 2, M.trim2[2], t); } }
}, { fit: .9, dy: -4, fx: [[86, 56, 12], [14, 60, 12]] });

// 掌門令: gold tablet with a cloud crest and scrolled ears, peaks and an upright sword on a jade field, set on a lotus foot
token('5:掌門令', (g, K, o, M, G) => {
  const r = G > 2 ? 'gold' : K.ramp('bronze'), j = K.mix(M.jade, '#2f8a7a', .45), y = '#e0a83a'; K.shadow(50, 95, 30, 4, .45);
  for (const s of [-1, 1]) { const X = v => 50 + s * v; K.metal(K.P(`M${X(20)} 26 C${X(34)} 16 ${X(44)} 26 ${X(38)} 35 C${X(35)} 39 ${X(29)} 37 ${X(30)} 32 C${X(24)} 38 ${X(30)} 46 ${X(38)} 45 C${X(44)} 54 ${X(38)} 66 ${X(22)} 66 L${X(20)} 58 C${X(29)} 58 ${X(33)} 54 ${X(29)} 51 C${X(22)} 48 ${X(20)} 40 ${X(20)} 34Z`), r, { bevel: 2.4 }); K.ring(X(35), 70, 4.6, 6, 0, 1.8, K.ramp(M.trim2)[2]); K.ribbon([[X(35), 75], [X(38), 82], [X(34), 88]], 3.4, y, { turns: 1 }); }
  slab(K, 'M36 16 C36 11 41 9 44 11 C46 4 54 4 56 11 C59 9 64 11 64 16 C70 16 73 19 73 25 L71 32 L71 66 L73 72 L70 80 L30 80 L27 72 L29 66 L29 32 L27 25 C27 19 30 16 36 16Z', K.ramp(r)[1], 2, 2.4, p => K.metal(p, r, { bevel: 4 })); K.metal(K.P('M26 79 L74 79 L78 84 L74 87 L80 94 L20 94 L26 87 L22 84Z'), r, { bevel: 2 }); for (let i = -2; i < 3; i++) K.leaf(50 + i * 9, 80, 180, 9, 9, K.ramp(r)[3], { prof: 'lotus', vein: 0, line: .8 });
  const w = K.P('M38 22 L62 22 C62 26 64 28 66 28 L66 68 C64 68 62 70 62 74 L38 74 C38 70 36 68 34 68 L34 28 C36 28 38 26 38 22Z'); K.jade(w, j, { bevel: 3 }); K.line(w, K.ramp(r)[0], 1); K.clip(w, () => { K.soft(50, 40, 17, '#f4fff0', .7); peaks(K, [[41, 47, 11], [60, 50, 11]], 66, M.trim2); K.cloud(39, 73, 20, '#dff0ea'); K.cloud(61, 73, 20, '#dff0ea'); });
  K.blade(K.axis(50, 72, 50, 22), { u0: 15, u1: 48, w: 3.8, tip: 9, inlay: 0, fuller: false, damask: 0, glint: [.5] }); K.metal(K.P('M41 55 C45 58 55 58 59 55 L58 60 C54 62 46 62 42 60Z'), r, { bevel: 1.2 }); K.bar(K.axis(50, 72, 50, 60), 0, 11, 2, 2, '#7a2a28'); K.metal(K.ell(50, 71.6, 2.4), r, { bevel: 1 }); K.stud(50, 14, 3.4, M.gem, r); if (G > 2) for (const e of [[32, 23], [68, 23]]) K.ball(e[0], e[1], 1.9, '#fff6e4', { gloss: 1 });
}, { fx: [[88, 16, 10], [12, 16, 10]] });

// 鏢局令旗: escort house's triangular pennant with flame teeth on a spear-tipped staff
token('6:鏢局令旗', (g, K, o, M, G) => {
  const c = M.dye('#b8322a'), y = M.dye('#e0b04a'), A = K.axis(20, 95, 33, 4); K.shadow(28, 95, 18, 3, .35);
  const e = []; for (let i = 0; i <= 7; i++) { const t = i / 7; e.push([32 + 60 * t, 18 + 24 * t], [36 + 60 * t + 2, 15 + 24 * t]); } const b = []; for (let i = 0; i <= 7; i++) { const t = i / 7; b.push([95 - 67 * t, 44 + 20 * t + 3 * Math.sin(t * 6)], [92 - 67 * t, 50 + 20 * t + 3 * Math.sin(t * 6)]); }
  K.solid(K.poly(e.concat(b.slice(0, -1), [[25.6, 66]])), y, { bevel: 1.6 }); const f = K.P('M31.4 20 C48 28 66 30 88 44 C68 48 50 54 26 63Z'); cloth(K, f, c, { bevel: 4, brocade: bro(K, o, 'cloud', 12, y), folds: [[36, 22, 46, 40, 38, 60, 5], [54, 28, 60, 40, 54, 54, 4.4], [70, 34, 74, 42, 70, 48, 3]] });
  K.fill(K.ell(45, 42, 10), K.shade(c, .35)); K.metal(K.ell(45, 42, 9.6), M.trim, { bevel: 1.6, matte: !G }); K.solid(K.ell(45, 42, 7), K.shade(c, .2), { bevel: 1.4 }); K.at(45, 42, 0, .92, () => { K.solid(K.P('M-6 1 C-7 -5 -2 -6 -1 -3 C1 -7 7 -5 6 1 C5 6 2 7 0 7 C-2 7 -5 6 -6 1Z'), '#f0dca8', { bevel: 1.2 }); for (const s of [-1, 1]) { K.fill(K.ell(s * 2.6, 0, 1.1), '#3a1a10'); K.fill(K.P(`M${s * 1.2} 4 L${s * 3} 4 L${s * 2} 7Z`), '#fff'); } });
  K.bar(A, 0, 80, 2.3, 2.1, M.wood, { grain: 'lacquer' }); K.ribbon([[31, 18], [20, 26], [15, 40], [8, 46]], 3.4, y, { turns: 2 }); K.tuft(31.6, 13, 188, 15, 6, c, { n: 24, spread: 26, grav: .2 }); K.collar(A, 78, 3.4, 4, M.trim, { n: 2 }); K.metal(A.sym([[81, 1.6], [86, 5], [90, 3.4], [100, 0]]), M.blade, { bevel: 1.4 }); if (G > 1) seat(K, o, 73, 42, 2.4);
}, { fit: .95, dy: 2, fx: [[84, 24, 11], [70, 78, 12]] });

// 通關文牒: concertina passport of brocade boards, the leaf open: columns of brush marks and the seals of many gates
token('7:通關文牒', (g, K, o, M, G) => {
  const c = M.dye('#2f5a86'), pp = WHITE[G]; K.shadow(50, 90, 42, 5, .4);
  const pg = (x0, y0, x1, y1, h, k) => { K.solid(K.P(`M${x0} ${y0} L${x1} ${y1} L${x1} ${y1 + h} L${x0} ${y0 + h}Z`), K.shade(pp, k), { mat: 'paper', bevel: 1.6 }); };
  K.solid(K.P('M70 14 L93 22 L93 78 L70 72Z'), c, { bevel: 2 }); pg(56, 24, 71, 15, 57, .22); pg(41, 16, 56, 24, 57, .02); pg(27, 26, 41, 16, 57, .2); g.save(); g.transform(1, .53, 0, 1, 0, -21.6); scrawl(K, 42, 19, 13, 34, '#2a2228', 2, 1.4); g.restore();
  g.save(); g.transform(1, -.6, 0, 1, 0, 0); chop(K, 58, 64, 10); chop(K, 59, 82, 9); g.restore();
  for (const k of [1, .55]) K.line(K.ell(48.4, 63, 6 * k, 7 * k), '#c02c20', 1.7);
  K.at(24, 50, -4, 1, () => { K.solid(K.P('M-15 -26 L15 -30 L17 32 L-14 36Z'), K.shade(c, .5), { bevel: 1 }); K.solid(K.P('M-17 -28 L13 -32 L15 30 L-16 34Z'), c, { bevel: 3, in() { K.brocade([-18, -32, 16, 36], 'coin', G > 1 ? M.trim[3] : K.lit(c, .5), 8, .4 + G * .1); } }); K.solid(K.P('M-8 -22 L5 -23.6 L6 13 L-7 15Z'), pp, { mat: 'paper', bevel: 1.2 }); scrawl(K, -6, -19, 10, 30, '#1f181c', 1, 1.9); if (G) for (const e of [[-16.6, -27.6, 1, 1], [12.6, -31.4, -1, 1], [14.4, 29.4, -1, -1], [-15.6, 33.4, 1, -1]]) K.metal(K.P(`M${e[0]} ${e[1]} L${e[0] + e[2] * 8} ${e[1]} L${e[0]} ${e[1] + e[3] * 8}Z`), M.trim, { bevel: 1 }); });
  K.rope([[7, 62], [24, 65], [42, 60]], 2.4, M.cord); K.ribbon([[40, 60], [48, 74], [42, 84], [50, 94]], 3.4, M.cord, { turns: 2 }); K.bone(36, 58, 43, 64, 3.4, '#e8dcc0');
}, { fx: [[84, 18, 11], [66, 84, 11]] });

// 虎符: crouching bronze tiger cast in two halves, parted along the spine, inlaid with gold lines
token('8:虎符', (g, K, o, M, G) => {
  const r = K.ramp(['#7d7250', 'bronze', '#8a5a3a', 'gold', 'gold'][G]), au = K.ramp(['#3f3a28', 'brass', 'silver', '#a82a20', 'silver'][G]); K.shadow(50, 86, 42, 5, .5);
  const d = 'M6 58 C2 48 4 38 10 34 C8 28 12 23 17 26 C22 22 30 22 34 26 C40 27 44 33 50 34 C60 32 70 30 78 36 C84 40 85 48 84 54 C90 52 92 44 87 40 C84 36 90 32 94 36 C100 44 96 60 86 64 L88 76 L70 78 L70 72 C62 66 50 66 42 68 L44 78 L22 79 L24 66 C16 68 8 66 6 58Z';
  K.at(5, -9, 0, .94, () => { K.solid(K.P(d), K.shade(r[2], .45), { bevel: 3 }); K.line(K.P(d), au[2], 1); }); for (const e of [[40, 32], [66, 30]]) K.metal(K.P(`M${e[0]} ${e[1]} L${e[0] + 4} ${e[1] - 3} L${e[0] + 4} ${e[1] + 2} L${e[0]} ${e[1] + 5}Z`), au, { bevel: .8 });
  K.at(-1, 9, 0, 1, () => { const p = K.P(d); K.metal(p, r, { bevel: 6, matte: !G }); K.clip(p, () => { for (const e of [[60, 72, 10], [30, 66, 10], [76, 48, 8]]) K.soft(...e, '#3f8a78', G > 2 ? 0 : G ? .3 : .6); });
    for (const q of ['M44 38 C46 44 44 50 40 54', 'M54 37 C57 44 55 52 50 58', 'M64 36 C67 44 65 50 60 56', 'M73 38 C76 44 75 50 71 54', 'M24 68 C30 60 40 58 42 64', 'M70 74 C68 64 74 58 82 60', 'M87 62 L91 62 M92 54 L96 55 M92 46 L96 44']) K.relief(K.P(q), au, 1.8); K.relief(K.P('M30 70 L31 77 M36 70 L37 77 M76 70 L77 76 M82 69 L83 75'), au, 1.2);
    K.solid(K.ell(12, 31, 4), r[1], { bevel: 1 }); K.eye(17, 40, 3.4, '#ffd050', { rot: 8 }); K.line(K.P('M10 36 C14 33 20 34 23 38'), au[3], 1.7); K.line(K.P('M5 50 C10 54 18 55 24 52'), r[0], 2); K.fill(K.P('M9 52 L12 53.4 L10 58Z M17 54.4 L20 54 L19 59Z'), '#fff4dc'); K.solid(K.ell(5.6, 45.6, 2.6, 2), r[0], { bevel: .6 }); K.relief(K.P('M28 32 C33 36 34 46 30 54 M22 29 L27 30'), au, 1.5); if (G) K.stud(34.6, 44, 3, M.gem, au); });
}, { fx: [[84, 20, 12], [30, 88, 11]] });

// 閻王帖: black folded card pinned by a black dagger, white judge's mask with horns, ghost light in the eyes
token('9:閻王帖', (g, K, o, M, G) => {
  const c = '#241e2a', rd = M.dye('#c02a24'), gl = o.els[0] ? o.el.glow : '#7ae0b0'; K.shadow(50, 93, 30, 5, .5); K.at(49, 53, -7, 1, () => {
    K.solid(K.P('M-24 -34 L30 -38 L32 34 L-20 40Z'), rd, { bevel: 2 }); const p = K.P('M-29 -37 L24 -37 L25 28 L18 32 L15 40 L7 34 L-1 41 L-8 35 L-17 41 L-21 34 L-29 36Z'); K.solid(p, c, { mat: 'paper', bevel: 4, hi: '#4e4458' }); K.line(K.P('M-25 32 L-25 -33 L20 -33 L21 26'), rd, 1.8); if (G > 1) for (const s of [-1, 1]) K.scroll(-2 + s * 17, -26, 9, s * -90, M.trim, 1.2, s);
    for (const s of [-1, 1]) { const X = v => -2 + s * v; K.solid(K.P(`M${X(9)} -11 C${X(19)} -12 ${X(22)} -20 ${X(17)} -28 C${X(17)} -20 ${X(12)} -18 ${X(5)} -17Z`), '#d8c8a0', { bevel: 1.6 }); }
    K.solid(K.P('M-18 -8 C-18 -20 14 -20 14 -8 C15 4 12 14 5 20 L-2 25 L-9 20 C-16 14 -19 4 -18 -8Z'), '#ece4d6', { bevel: 4 }); for (const s of [-1, 1]) { const X = v => -2 + s * v; K.fill(K.P(`M${X(2)} -1 C${X(4)} -6 ${X(10)} -8 ${X(14)} -6 C${X(13)} 2 ${X(6)} 4 ${X(2)} -1Z`), '#140c14'); K.soft(X(7.6), -2, 4.4, gl, .95); K.fill(K.ell(X(7.4), -2, 1.5), '#f0fff8'); K.line(K.P(`M${X(1.6)} -6 C${X(5)} -13 ${X(11)} -13 ${X(15)} -9`), rd, 2.4); K.line(K.P(`M${X(12)} 4 C${X(10)} 9 ${X(9)} 11 ${X(8)} 15`), K.al('#8a7a70', .7), .9); }
    K.fill(K.P('M-2 2 L1 8 L-5 8Z'), '#3a2a2e'); K.fill(K.P('M-10 12 C-5 10 1 10 6 12 C3 18 -7 18 -10 12Z'), '#4a1418'); for (let i = 0; i < 4; i++) K.fill(K.P(`M${-7.6 + i * 3} 11.4 L${-5 + i * 3} 11.2 L${-6.3 + i * 3} 14.6Z`), '#fff8ea'); K.fill(K.ell(-2, -12.6, 2.2, 2.8), rd);
  });
  K.at(0, 0, 0, 1, () => { const A = K.axis(48, 26, 82, 2); K.fill(A.poly([[-3, 0], [2, -3.4], [2, 3.4]]), '#0c080e'); K.metal(A.sym([[-2, 1], [6, 2.8], [9, 2.8]]), M.blade, { bevel: 1 }); K.guard(A, 10, [[-1.4, 0], [-3, 6], [0, 7], [2, 0]], M.trim); K.bar(A, 12, 29, 2.4, 2.2, '#5a1a20'); K.metal(K.ell(...A.p(31, 0), 3.4), M.trim, { bevel: 1.2 }); K.ribbon([A.p(29, 0), [84, 14], [78, 24], [86, 34]], 3.4, rd, { turns: 2 }); });
}, { fx: [[88, 60, 11], [10, 40, 11]] });

// 英雄帖: vermilion and gold invitation standing half open, crossed sword and sabre in a gold roundel, silk band
token('10:英雄帖', (g, K, o, M, G) => {
  const c = M.dye('#c0281e'), au = K.ramp(G ? 'gold' : 'brass'); K.shadow(52, 91, 40, 5, .45);
  K.solid(K.P('M14 12 L42 20 L42 88 L14 78Z'), K.shade(c, .28), { bevel: 2 }); K.solid(K.P('M18 17 L40 23.4 L40 83 L18 75Z'), '#f4e2b0', { mat: 'paper', bevel: 2 }); g.save(); g.transform(1, .28, 0, 1, 0, -4); scrawl(K, 19, 20, 20, 50, '#2a1a18', 3, 1.4); g.restore();
  const p = K.P('M42 20 L88 9 L89 77 L42 88Z'); K.solid(p, c, { bevel: 4, in() { K.brocade(p.b, 'cloud', au[3], 13, .28 + G * .07); K.fill(K.P('M42 18 L50 16 L50 90 L42 90Z'), K.al('#2a0808', .3)); } }); K.relief(K.P('M47 24.6 L83.6 15.8 L84.4 73 L47 82Z'), au, 1.6); for (const e of [[47, 24.6, 90], [83.6, 15.8, 180], [84.4, 73, 270], [47, 82, 0]]) K.scroll(e[0], e[1], 9, e[2], au, 1.3);
  K.at(65.6, 48.6, -13, 1, () => { K.metal(K.ell(0, 0, 17), au, { bevel: 2.4 }); K.solid(K.ell(0, 0, 13.6), K.shade(c, .4), { bevel: 2 }); for (const s of [-1, 1]) K.at(0, 0, s * 42, 1, () => { K.metal(K.P(s > 0 ? 'M0 -17 L2.4 -12 L2.2 6 L-2.2 6 L-2.4 -12Z' : 'M3 -17 C4.6 -8 3.4 0 2.4 6 L-2.2 6 C-2 -4 -2.6 -10 3 -17Z'), 'bright', { bevel: .8, line: .9 }); K.metal(K.P('M-4.6 5.4 L4.6 5.4 L3.6 8.4 L-3.6 8.4Z'), au, { bevel: .8 }); K.bar(K.axis(0, 15, 0, 8), 0, 7, 1.4, 1.4, '#2c1a1a'); }); if (G) K.stud(0, 0, 2.6, M.gem, au); });
  K.hem([[12, 58], [42, 68], [90, 56]], 6, au[2], { edge: au, pat: 'none' }); K.knot(43, 71, 6, c); K.tassel(43, 78, 13, 8, c);
}, { fx: [[90, 36, 11], [12, 34, 10]] });

// 天機令: star dial: toothed brass ring, turning inner discs, a sighting arm across the constellations
token('11:天機令', (g, K, o, M, G) => {
  const r = G > 2 ? 'gold' : 'brass', bl = ['#3a4450', '#28405c', '#1c2a58', '#33205e', '#4a1c50'][G]; K.shadow(50, 95, 28, 4, .4); loop(K, 50, 12, 10, 6, M.cord);
  const L = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, q = i % 4 < 2 ? 40 : 36; L.push([50 + Math.sin(a) * q, 52 - Math.cos(a) * q]); } K.metal(K.poly(L), r, { bevel: 2.4 }); K.solid(K.ell(50, 52, 32), bl, { bevel: 5, hi: '#3c5aa8', in() { K.soft(58, 60, 20, '#5a4ac8', .6); for (let i = 0; i < 30; i++) K.fill(K.ell(50 + K.rr(-30, 30), 52 + K.rr(-30, 30), K.rr(.3, .8)), '#e0eaff'); } }); K.relief(K.ell(50, 52, 32), M.trim2, 1.4);
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, s = Math.sin(a), k = Math.cos(a), q = i % 2 ? 29.4 : 27.4; K.line(K.P(`M${50 + s * 31} ${52 - k * 31} L${50 + s * q} ${52 - k * q}`), K.ramp(r)[3], .9); } K.ring(57, 56, 18, 18, 0, 2.6, K.ramp(r)[2]); K.ring(44, 46, 14, 14, 0, 2, K.ramp(M.trim2)[2]);
  const S = [[30, 38], [37, 34], [42, 40], [50, 42], [54, 50], [65, 48], [66, 38]]; K.line(K.poly(S, true), '#cfe0ff', 1.1); for (const e of S) { K.soft(e[0], e[1], 4, '#a8c8ff', .8); K.fill(K.ell(e[0], e[1], 1.7), '#ffffff'); }
  const A = K.axis(20, 74, 82, 28); K.metal(A.sym([[-2, 0], [4, 3.4], [12, 1.4], [32, 1.8], [38.6, 5], [45, 1.8], [64, 1.6], [70, 4.6], [80, 0]]), r, { bevel: 1.2 }); K.metal(K.ell(50, 52, 8), r, { bevel: 2 }); K.eye(50, 52, 4.6, G > 1 ? M.gem : '#5a9ad8', { white: '#f8f4e4' }); K.metal(K.P('M43 10 C46 6 54 6 57 10 L56 17 L44 17Z'), r, { bevel: 1.4 }); if (G > 2) for (let i = 0; i < 4; i++) { const a = (i * 90 + 45) * RAD; K.stud(50 + Math.sin(a) * 36.6, 52 - Math.cos(a) * 36.6, 2.2, M.gem, r); }
}, { fx: [[86, 24, 11], [14, 26, 11]] });

// 敕令符: a live paper charm, curling, cinnabar cloud-script burning along its length
token('12:敕令符', (g, K, o, M, G) => {
  const y = '#f0c850', rd = '#c82a18', gl = o.els[0] ? o.el.glow : '#ff8a3a', d = 'M34 8 C46 12 58 5 71 9 C68 22 73 34 70 48 C67 62 72 74 66 90 C62 95 54 92 47 90 C40 88 35 92 30 87 C36 74 30 62 33 48 C36 34 30 22 34 8Z', p = K.P(d); K.shadow(50, 95, 24, 4, .35); K.glow(50, 50, 42, gl, .5); K.at(0, 0, 0, 1, () => {
    K.solid(p, y, { mat: 'paper', bevel: 4, hi: '#fff0a8', in() { K.fill(K.P('M34 40 C46 46 58 42 74 46 L74 56 C58 52 46 56 32 52Z'), K.al('#8a5210', .22)); K.fill(K.P('M58 4 C56 30 62 60 56 98 L80 98 L80 4Z'), K.al('#8a5210', .16)); } }); K.fill(K.P('M66 90 C62 95 54 92 47 90 C54 88 60 84 67 78Z'), '#c89a34'); K.line(K.P('M47 90 C54 88 60 84 67 78'), '#7a5210', .8);
    const L = ['M52 14 L52 24', 'M41 20 C47 16 57 24 63 18', 'M42 30 C40 24 50 24 50 30 C50 36 42 36 42 42 C42 47 52 47 52 41 M62 28 C56 26 55 34 60 36 C66 38 62 46 56 44', 'M52 46 L52 56 M40 54 C46 50 58 58 64 52', 'M52 56 C42 58 40 66 48 67 C58 68 62 60 57 58 M48 67 C42 72 46 78 52 76 C60 74 62 80 56 84']; for (const q of L) K.line(K.P(q), K.al('#6a1008', .55), 4.4); for (const q of L) { K.line(K.P(q), rd, 3.2); if (G > 2) K.beam(K.P(q), gl, .9); } for (const x of [44, 52, 60]) K.ball(x, 12.6 + (x === 52 ? -.6 : 1), 2, rd, { gloss: .4 });
  }); if (G > 1) K.front(() => { for (const e of [[70, 20], [32, 62], [68, 70]]) K.flame(e[0], e[1], 5, 11, gl); });
  chop(K, 37, 73, 8, rd);
}, { fx: [[84, 34, 13], [16, 70, 12]] });

// 天師令: the thunder block a celestial master slaps on the altar: round-headed cinnabar slab held aslant, taiji, thunder scrolls, bolts leaving it
token('13:天師令', (g, K, o, M, G) => {
  const c = M.dye('#a03020'), au = K.ramp(G > 2 ? 'gold' : 'brass'), lg = o.els[0] ? o.el.glow : '#a890ff'; K.shadow(54, 95, 30, 4, .5);
  K.tassel(82, 60, 26, 9, M.cord); K.rope([[64, 14], [80, 24], [84, 44], [82, 62]], 2.4, M.cord);
  K.at(47, 50, -13, 1, () => { g.translate(-47, -50);
    slab(K, 'M23 90 L23 34 C23 15 33 6 47 6 C61 6 71 15 71 34 L71 90Z', '#3a120e', 7, 4, p => { K.solid(p, c, { bevel: 6, gloss: .6, in() { K.brocade(p.b, 'cloud', '#4a100c', 13, .5); } }); });
    K.relief(K.P('M28 85 L28 36 C28 19 36 11 47 11 C58 11 66 19 66 36 L66 85Z'), au, 2.2); TAO(K, 47, 32, 11.4); K.relief(K.ell(47, 32, 12.6), au, 2.6);
    const sp = (x, y, s) => { const L = []; for (let i = 0; i <= 22; i++) { const a = i * .5, r = 8 * (1 - i / 25); L.push([x + s * Math.cos(a) * r, y + Math.sin(a) * r * .94]); } K.relief(K.poly(L, true), au, 2.3); }; sp(38, 58, 1); sp(56, 58, -1); K.metal(K.P('M49 48 L41 65 L46.4 64 L43 82 L54 61 L48.6 62 L53 48Z'), au, { bevel: 1.4 });
    K.meander([[29, 78], [65, 78]], 7, au[3], 1.3); for (const x of [31, 63]) for (const y of [38, 73]) if (G > 1) K.stud(x + (x < 47 ? 2.6 : -2.6), y, 2.2, M.gem, au);
  });
  if (G > 1) for (const L of [[20, 40, 6, 14], [16, 62, 4, 86], [58, 8, 90, 6]]) K.bolt(...L, lg, 1.5, 6);
}, { fx: [[88, 26, 10], [12, 42, 10]] });

// 青州令: blue-green stone cut as a city: battlements, gate tower, river under the arch
token('14:青州令', (g, K, o, M, G) => {
  const c = ['#84887c', '#5a8c86', '#3f8a90', '#4fa49a', '#a4dccc'][G], t = M.trim; K.shadow(50, 94, 34, 4, .4); drop(K, o, 50, 80, 9, M.cord); for (const s of [-1, 1]) K.rope([[50 + s * 26, 28], [50 + s * 20, 8], [50, 4]], 2.2, M.cord);
  let d = 'M16 34'; for (let i = 0; i < 6; i++) { const x = 16 + i * 12.4; d += ` L${x} 30 L${x + 6.2} 30 L${x + 6.2} 36 L${x + 12.4 - (i === 5 ? 6.2 : 0)} 36`; } d = d.replace('M16 34', 'M16 36') + ' L84.2 36 L84.2 30 L84.4 74 L74 84 L26 84 L16 74Z'; slab(K, d, K.shade(c, .5), 3, 3, p => { K.jade(p, c, { bevel: 4 }); K.clip(p, () => { for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) K.line(K.rrect(10 + i * 14 + (j % 2) * 7, 40 + j * 7.6, 14, 7.6, .4), K.al(K.shade(c, .75), .5), .9); }); K.relief(K.P('M17 41 L83.6 41'), t, 1.6); });
  const w = K.P('M36 84 L36 64 C36 50 64 50 64 64 L64 84Z'); K.fill(w, K.lin(0, 54, 0, 84, 0, '#fff0c0', .5, '#e8b860', 1, '#2f6a8a')); K.clip(w, () => { peaks(K, [[45, 62, 9], [56, 58, 9]], 74, '#5a8a80'); for (const y of [76, 79, 82]) K.line(K.P(`M34 ${y} C42 ${y - 2} 48 ${y + 2} 56 ${y} C60 ${y - 1} 62 ${y} 66 ${y}`), '#d8f4f8', .9); }); K.relief(K.P('M36 84 L36 64 C36 50 64 50 64 64 L64 84'), t, 2.4);
  K.solid(K.P('M34 24 L66 24 L66 38 L34 38Z'), M.dye('#a83a2c'), { bevel: 1.6 }); for (let i = 0; i < 4; i++) K.solid(K.P(`M${37 + i * 7} 27 L${42 + i * 7} 27 L${42 + i * 7} 36 L${37 + i * 7} 36Z`), i % 3 ? '#f8dc98' : '#6a2018', { bevel: .6 }); for (const [y, w, h] of [[25, 24, 9], [15.6, 16, 9]]) K.solid(K.P(`M${50 - w} ${y} C${50 - w * .8} ${y - 1} ${50 - w * .6} ${y - 4} ${50 - w * .5} ${y - h} L${50 + w * .5} ${y - h} C${50 + w * .6} ${y - 4} ${50 + w * .8} ${y - 1} ${50 + w} ${y} L${50 + w - 2} ${y + 3} Q50 ${y - 1} ${50 - w + 2} ${y + 3}Z`), M.dye('#2f6a70'), { bevel: 2 }); K.relief(K.P('M42 7 L58 7'), t, 2); seat(K, o, 50, 47, 3);
}, { fit: .9, dy: -4, fx: [[90, 22, 11], [10, 22, 11]] });

// 雲夢令: cloud-edged plaque of pale jade: moon, still lake, reeds and a small boat
token('15:雲夢令', (g, K, o, M, G) => {
  const j = K.mix(M.jade, '#d4e8ee', .5), t = M.trim, bl = '#2a5a80'; K.shadow(50, 95, 28, 4, .35); loop(K, 50, 13, 10, 6, M.cord); drop(K, o, 50, 80, 9, M.cord);
  slab(K, 'M50 12 C58 6 70 10 71 19 C82 18 88 28 83 36 C93 41 93 55 83 59 C84 70 73 76 66 72 C62 82 52 84 50 79 C48 84 38 82 34 72 C27 76 16 70 17 59 C7 55 7 41 17 36 C12 28 18 18 29 19 C30 10 42 6 50 12Z', K.shade(j, .45), 2.4, 3, p => { K.jade(p, j, { bevel: 5 }); K.line(p, K.ramp(t)[2], 1.4); }); for (const e of [[24, 28, 12, 0, 1], [76, 28, 12, 0, -1], [22, 60, 12, -30, 1], [78, 60, 12, 30, -1]]) K.scroll(e[0], e[1] + 3, e[2], e[3], t, 1.4, e[4]);
  const w = K.ell(50, 46, 26.6, 24); K.fill(w, K.lin(0, 22, 0, 70, 0, '#1c3464', .5, '#6a9ac0', .56, '#3f78a4', 1, '#1c4468')); K.clip(w, () => { K.soft(59, 35, 16, '#fff4d0', .8); K.ball(59, 35, 7.4, '#fff2cc', { gloss: .3, line: 0 }); peaks(K, [[34, 38, 14], [46, 42, 11], [72, 42, 10]], 49, '#5a84a8'); K.fill(K.P('M22 49 L78 49 L78 51 L22 51Z'), '#d8ecf4'); for (let i = 0; i < 6; i++) K.line(K.P(`M${54 - i} ${53 + i * 2.6} L${64 + i * .6} ${53 + i * 2.6}`), K.al('#fff4d0', .8 - i * .1), 1.2); K.soft(38, 50, 16, '#ffffff', .6, .3); K.solid(K.P('M30 58 C36 62 46 62 52 57 C50 64 34 65 30 58Z'), '#3a2420', { bevel: 1 }); K.solid(K.P('M36 58.6 C36 53 45 53 46 58.4Z'), '#c89a50', { bevel: 1 }); });
  K.relief(w, t, 2.2); for (const e of [[71, 72, -8, 26], [75, 70, 6, 22], [67, 73, -16, 20], [27, 71, 10, 20]]) K.leaf(e[0], e[1], e[2], e[3], 3.4, '#4f8a5a', { prof: 'blade', bend: 14, vein: 0 }); K.solid(K.ell(70.6, 43, 1.7, 4), '#8a5230', { bevel: .8 }); if (G > 1) seat(K, o, 50, 17.6, 3); if (G > 2) for (const s of [-1, 1]) K.ball(50 + s * 40, 47, 2.6, '#ffffff', { gloss: 1, sss: '#bfe0f8' });
}, { fit: .9, dy: -4, fx: [[88, 78, 11], [12, 78, 11]] });

// 黑木令: tablet split from lightning-struck black wood, one corner broken off, a bare tree of embers still glowing in it
token('16:黑木令', (g, K, o, M, G) => {
  const c = '#30282a', gl = o.els[0] ? o.el.glow : '#ff5a24', t = K.ramp(G > 1 ? 'gold' : 'brass'); K.shadow(52, 95, 28, 4, .5);
  K.at(50, 50, 6, 1, () => { g.translate(-50, -50);
    K.rope([[50, 14], [42, 4], [50, -3], [58, 4], [50, 14]], 2.6, M.dye('#a82820'));
    slab(K, 'M36 8 L64 8 L69 16 L78 20 L78 74 L73 70 L69 80 L63 74 L57 88 L51 79 L45 92 L22 92 L22 20 L31 16Z', '#140d10', 5, 4, p => { K.solid(p, c, { bevel: 5, hi: '#8a787a', lo: '#0e0a0e', in() { for (let i = 0; i < 15; i++) { const x = 22 + i * 4; K.line(K.P(`M${x} 4 C${x - 3} 28 ${x + 4} 44 ${x - 1} 60 C${x - 4} 74 ${x + 3} 86 ${x} 98`), K.al(i % 2 ? '#a89092' : '#070405', i % 2 ? .4 : .8), i % 2 ? .8 : 1.3); } K.soft(62, 82, 16, gl, .55); } }); });
    const T = ['M43 84 C46 72 45 62 50 52 C52 44 49 38 51 28', 'M48 58 C42 52 38 50 33 42', 'M38 48 C34 48 32 50 29 52', 'M50 50 C56 46 62 44 66 34', 'M61 43 C66 44 68 46 71 50', 'M50 40 C46 34 43 32 41 26', 'M44 78 C40 82 36 84 30 86']; for (const [i, q] of T.entries()) { K.line(K.P(q), '#080304', i ? 4 : 5.4); K.line(K.P(q), K.shade(gl, .2), i ? 2.4 : 3.6); K.line(K.P(q), K.lit(gl, .55), i ? 1 : 1.5); }
    for (const L of [[[78, 74], [73, 70], [69, 80]], [[69, 80], [63, 74], [57, 88]], [[57, 88], [51, 79], [45, 92]]]) K.line(K.poly(L, true), gl, 1.6);
    for (const s of [-1, 1]) { K.metal(K.P(s < 0 ? 'M22 32 L22 20 L31 16 L36 8 L45 8 C40 14 36 24 22 32Z' : 'M78 32 L78 20 L69 16 L64 8 L55 8 C60 14 64 24 78 32Z'), t, { bevel: 1.8 }); K.ball(50 + s * 21, 21, 2, G > 1 ? M.gem : t[1], { gloss: 1 }); } K.metal(K.ell(50, 15, 4.6), t, { bevel: 1.4 }); K.fill(K.ell(50, 15, 2.2), '#0c0608');
  }); if (G > 1) K.glow(50, 52, 34, gl, .12 * G);
}, { fit: .93, dy: 1, fx: [[86, 26, 11], [14, 48, 11]] });

// 賞善罰惡令: two tablets hung from one balance beam: white jade with a lotus, black iron with a chained blade
token('17:賞善罰惡令', (g, K, o, M, G) => {
  const au = K.ramp('gold'); K.shadow(50, 95, 34, 4, .4); K.ring(50, 8, 4.4, 4.8, 0, 2, au[2]); K.metal(K.P('M50 11 L55 20 L52 32 L50 38 L48 32 L45 20Z'), au, { bevel: 1.4 });
  K.at(50, 22, -5, 1, () => { K.metal(K.P('M-38 -5 C-34 -8 -30 -4 -26 -3 C-16 0 -8 -4 0 -4 C8 -4 16 0 26 -3 C30 -4 34 -8 38 -5 C41 -1 36 3 33 1 C26 4 12 3 0 4 C-12 3 -26 4 -33 1 C-36 3 -41 -1 -38 -5Z'), au, { bevel: 1.6 }); K.stud(0, 0, 4, M.gem, au); });
  for (const e of [[26, 26, -4, 1], [74, 21, 4, 0]]) { K.rope([[e[0], e[1] - 2], [e[0] - 7, e[1] + 11]], 1.7, e[3] ? '#e0b050' : '#a8323a'); K.rope([[e[0], e[1] - 2], [e[0] + 7, e[1] + 11]], 1.7, e[3] ? '#e0b050' : '#a8323a'); }
  if (G > 3) for (const s of [-1, 1]) K.beads([[50 + s * 4, 27], [50 + s * 10, 34], [50 + s * 18, 24]], 6, 1.4, '#fff6e4'); K.at(26, 63, 0, 1, () => { slab(K, 'M-12 -28 L12 -28 L19 -20 L19 14 C18 24 8 27 0 31 C-8 27 -18 24 -19 14 L-19 -20Z', '#a8b8a0', 1.8, 2, p => { K.jade(p, '#eef4e4', { bevel: 3.4 }); K.line(p, au[2], 1.7); }); K.soft(0, 2, 15, '#ffe8b0', .8); K.lotus(0, 12, 17, '#f4b4bc', { tip: '#d85a78', heart: () => K.ball(0, 2, 3, '#ffe08a') }); for (const s of [-1, 1]) K.scroll(s * 2, -14, 10, s * 40, au, 1.3, s); });
  K.at(74, 59, 0, 1, () => { slab(K, 'M-16 -28 L-6 -24 L0 -29 L6 -24 L16 -28 L19 -10 L16 16 L7 20 L0 33 L-7 20 L-16 16 L-19 -10Z', '#0a080c', 1.8, 2, p => { K.metal(p, 'dark', { bevel: 3.4 }); K.line(p, '#a82a26', 1.6); }); K.at(0, 1, 0, 1, () => { K.metal(K.P('M0 24 L-4.4 14 L-4 -8 L4 -8 L4.4 14Z'), 'bright', { bevel: 1.4 }); K.line(K.P('M0 20 L0 -6'), '#8a1c1c', 1.2); K.metal(K.P('M-9 -9 L9 -9 L7 -5 L-7 -5Z'), au, { bevel: 1 }); K.bar(K.axis(0, -9, 0, -19), 0, 9, 1.8, 1.8, '#8a1c1c'); }); for (let i = -3; i < 4; i++) K.ring(i * 5, 2 + i * 1.6, i % 2 ? 3 : 1.2, 2, 18, 1.1, '#9aa0b0'); });
}, { fit: .97, fx: [[50, 78, 11], [50, 52, 10]] });

// 武林盟主令: round war shield with a lion's mask and a ring in its jaws, sabre and spear crossed behind, red streamers
token('18:武林盟主令', (g, K, o, M, G) => {
  const au = 'gold'; K.shadow(50, 95, 30, 4, .5); for (const s of [-1, 1]) { const A = K.axis(50 - s * 38, 93, 50 + s * 40, 7), P = A.p(8, 0); K.ribbon([P, [P[0] + s * 2, 82], [P[0] - s * 6, 88], [P[0] - s * 1, 97]], 4, '#c82a22', { turns: 2 }); if (s > 0) { K.blade(A, { kind: 'sabre', u0: 78, u1: A.len, w: 6.6, tip: 16, inlay: 0, fuller: false, damask: 0 }); K.grip(A, 5, 20, 2.8, { c: '#7a2420' }); K.metal(K.ell(...A.p(3, 0), 4), au, { bevel: 1.4 }); } else { K.bar(A, 4, 96, 2, 2, '#7a2420', { grain: 'lacquer' }); K.tuft(...A.p(97, 0), A.ang + 180, 13, 7, '#c82a22', { n: 22, spread: 34, grav: .1 }); K.metal(A.sym([[96, 1.6], [101, 5], [107, 3.4], [116, 0]]), 'bright', { bevel: 1.4 }); } }
  slab(K, 'M50 14 C70 14 85 30 85 50 C85 70 70 86 50 86 C30 86 15 70 15 50 C15 30 30 14 50 14Z', '#7a4410', 2, 2.6, p => K.metal(p, au, { bevel: 4 })); K.solid(K.ell(50, 50, 28), '#a02420', { bevel: 5 }); K.relief(K.ell(50, 50, 28), 'redgold', 1.8); for (let i = 0; i < 12; i++) K.ball(50 + Math.sin(i * TAU / 12) * 32, 50 - Math.cos(i * TAU / 12) * 32, 2, i % 3 ? '#f8d878' : M.gem, { gloss: .9 });
  K.at(50, 52, 0, 1.62, () => { for (let i = 0; i < 11; i++) { const a = -150 + i * 30, q = a * RAD; K.scroll(Math.sin(q) * 10.4, -2 - Math.cos(q) * 9, 7.6, a, au, 1.8, a < 0 ? -1 : 1); } K.metal(K.blob([[0, -14], [9, -11], [12, -2], [8, 8], [0, 12], [-8, 8], [-12, -2], [-9, -11]]), au, { bevel: 3 }); for (const s of [-1, 1]) { K.eye(s * 5.4, -3.4, 2.5, '#e8381c', { rot: s * -12 }); K.relief(K.P(`M${s * 2} -6.4 C${s * 5} -10 ${s * 9} -9 ${s * 11} -6`), au, 2.2); } K.metal(K.P('M-3.6 0 C-3 -2.4 3 -2.4 3.6 0 L0 3.4Z'), 'redgold', { bevel: 1 }); K.fill(K.P('M-7 5 Q0 2 7 5 Q6 12 0 13 Q-6 12 -7 5Z'), '#3a0c08'); K.fill(K.P('M-5 5 L-2 4.4 L-3.2 9Z M5 5 L2 4.4 L3.2 9Z'), '#fff8e8'); K.ring(0, 12, 6, 5, 0, 1.8, '#e8b040', 'front'); K.stud(0, -11.6, 2.4, M.gem, au); });
}, { fx: [[90, 46, 10], [10, 46, 10]] });

// 聖火令: a flame carved from one ruby crystal, held in a gold cup with a short grip
token('19:聖火令', (g, K, o, M, G) => {
  const c = '#e0301a', au = 'gold'; K.shadow(50, 95, 22, 4, .45); K.glow(50, 40, 44, '#ff7a20', .7);
  const F = [[[50, 3], [58, 16], [56, 27], [66, 20], [69, 10], [78, 28], [75, 48], [62, 62], [38, 62], [25, 48], [23, 34], [32, 22], [36, 34], [43, 24], [42, 12]]]; K.gem(F[0], c, { table: .55, ty: 6, glow: '#ffb030' });
  K.solid(K.P('M50 18 C56 30 66 34 63 48 C61 56 56 60 50 60 C43 60 37 56 37 48 C37 40 47 34 50 18Z'), '#ff8a2a', { bevel: 5, hi: '#fff0a0', lo: '#e83a14' }); K.solid(K.P('M50 34 C53 42 58 45 56 51 C55 56 53 58 50 58 C46 58 44 55 44 51 C44 46 49 43 50 34Z'), '#fff0b0', { bevel: 2, line: 0 }); K.soft(40, 36, 6, '#ffffff', .6, 1.6);
  for (const s of [-1, 1]) K.metal(K.P(`M${50 + s * 8} 66 C${50 + s * 20} 66 ${50 + s * 31} 58 ${50 + s * 30} 42 C${50 + s * 34} 40 ${50 + s * 37} 45 ${50 + s * 35} 50 C${50 + s * 34} 64 ${50 + s * 24} 74 ${50 + s * 9} 73Z`), au, { bevel: 2.4 }); K.metal(K.P('M28 57 C36 63 64 63 72 57 L67 68 C60 74 40 74 33 68Z'), au, { bevel: 2.4 }); for (const x of [38, 50, 62]) K.stud(x, x === 50 ? 67 : 65.6, x === 50 ? 3.4 : 2.2, x === 50 ? M.gem : '#fff0d8', 'redgold');
  K.bar(K.axis(50, 92, 50, 70), 0, 20, 5, 4, '#4a1a1c', { in() { for (let i = 0; i < 5; i++) K.line(K.P(`M44 ${88 - i * 4} L56 ${84 - i * 4}`), K.ramp(au)[2], 1.4); } }); K.metal(K.P('M41 71 L59 71 L56 76 L44 76Z'), au, { bevel: 1.4 }); K.metal(K.P('M43 88 L57 88 L59 93 L50 98 L41 93Z'), au, { bevel: 1.6 });
}, { fit: .98, fx: [[84, 74, 11], [14, 72, 11]] });

// 玄鐵令: a thick ingot of black star-iron on a heavy ring and chain; where the hammer split the skin the cold core shows
token('20:玄鐵令', (g, K, o, M, G) => {
  const r = K.ramp(['#06070b', '#1f232e', '#444d5e', '#8b98ae', '#e8f2ff']), gl = o.els[0] ? o.el.glow : '#6aa8ff'; K.shadow(50, 95, 34, 5, .6);
  K.at(50, 50, -8, 1, () => { g.translate(-50, -50);
    K.ring(50, 10, 9, 8, 0, 4, '#8a94a8'); const d = 'M31 20 L41 20 L44 11 L56 11 L59 20 L69 20 L78 30 L78 86 L70 94 L30 94 L22 86 L22 30Z';
    slab(K, d, '#0c0e14', 5, 4, p => { K.metal(p, r, { bevel: 6 }); K.clip(p, () => { for (let i = 0; i < 24; i++) { const a = [28, -34, 88][i % 3] * RAD, x = K.rr(24, 76), y = K.rr(20, 90), l = K.rr(6, 18), q = K.P(`M${x - Math.cos(a) * l} ${y - Math.sin(a) * l} L${x + Math.cos(a) * l} ${y + Math.sin(a) * l}`); K.line(q, K.al(i % 2 ? '#c8d8f0' : '#05070c', .4), i % 2 ? .8 : 1.6); } K.soft(38, 34, 14, '#e0ecff', .4); }); });
    const cr = [[52, 28], [46, 40], [53, 50], [45, 62], [54, 72], [48, 85]], br = [[[46, 40], [36, 38], [30, 32]], [[53, 50], [62, 46]], [[45, 62], [36, 70], [30, 82]], [[54, 72], [64, 76], [70, 86]]]; for (const L of br) { K.line(K.poly(L, true), '#04060b', 3.6); K.line(K.poly(L, true), gl, 1.5); }
    K.fill(K.poly([[52, 28], [42, 40], [48, 50], [40, 62], [49, 72], [48, 85], [59, 72], [50, 62], [58, 50], [51, 40]]), '#04060b'); K.line(K.poly(cr, true), gl, 4.4); K.line(K.poly(cr, true), '#f0f8ff', 1.8); K.soft(50, 56, 18, gl, .4, 1.6);
    if (G > 1) for (const q of [[31, 31], [69, 31], [31, 85], [69, 85]]) K.stud(q[0], q[1], 2.8, M.gem, 'silver');
  });
  const ch = L => { const q = K.curve(L, 7); for (let i = 0; i < q.length - 1; i++) { const a = q[i], b = q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); K.ring((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, l * .74, l * (i % 2 ? .2 : .48), Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD, 2.8, i % 2 ? '#6a7488' : '#98a2b6'); } }; ch([[46, 4], [66, 7], [84, 16], [91, 36], [88, 58]]);
}, { fit: .95, fx: [[88, 74, 10], [12, 60, 11]] });

// =====================================================================================================
// fixed pieces and the two display items of the 令 slot
// =====================================================================================================
defFixed('eq_lg_01', { cat: 'legs', base: '0:綁腿褲', c: '#96784e', patch: 1 });
// 獸皮護膝裳: short hide kilt over two fur-lined knee cops with boar tusks
defFixed('eq_lg_02', wrap((g, K, o, M, G) => {
  const c = M.dye('#8f6236'); K.shadow(50, 94, 36, 4, .4); for (const s of [-1, 1]) K.at(50 + s * 22, 79, s * -3, .86, () => { for (const y of [-6, 9]) K.solid(K.P(`M-21 ${y} Q0 ${y + 5} 21 ${y} L21 ${y + 5} Q0 ${y + 10} -21 ${y + 5}Z`), K.shade(M.leather, .3), { bevel: 1.4 }); K.furTrim([[-13, -13], [0, -17], [13, -13]], 9, '#d8c4a0', { n: 18 }); K.leather(K.P('M-14 -14 C-6 -18 6 -18 14 -14 C18 -4 18 8 13 15 C5 20 -5 20 -13 15 C-18 8 -18 -4 -14 -14Z'), M.leather, { bevel: 4, stitch: [K.P('M-11 -12 C-5 -15 5 -15 11 -12 C14.6 -3 14.6 6 11 12 C4 16.4 -4 16.4 -11 12 C-14.6 6 -14.6 -3 -11 -12Z')] }); for (const e of [-1, 1]) K.leaf(e * 1.6, 8, e * 62, 13, 5, '#f0e6cf', { prof: 'lance', vein: 0, bend: e * -66 }); seat(K, o, 0, 3, 3.6); });
  K.fur(K.P('M30 18 L70 18 C78 32 84 44 87 54 L79 60 L73 55 L66 64 L58 57 L50 66 L42 57 L34 64 L27 55 L21 60 L13 54 C16 44 22 32 30 18Z'), c, { n: 170, dir: 182, len: 7, bevel: 7 }); K.furTrim([[47, 22], [51, 40], [47, 60]], 8, '#cbb48c', { n: 20 }); K.leather(K.P('M28 11 C42 16 58 16 72 11 L73 21 C58 26 42 26 27 21Z'), K.shade(M.leather, .2), { bevel: 2.4, stitch: [K.P('M29 19 C42 24 58 24 71 19')] }); K.metal(K.ell(50, 19, 6.4, 5.6), M.trim, { bevel: 2 }); if (G) K.stud(50, 19, 2.8, M.gem, null, { rim: 0 }); K.rope([[62, 22], [66, 32], [64, 40]], 2, '#d8bc80'); K.leaf(64, 39, 180, 11, 4.4, '#efe6cf', { prof: 'lance', vein: 0, bend: 24 });
}), { fx: [[86, 30, 11], [14, 30, 11]] });
// 雲錦百褶仙裙: pearl-white pleats under a sky-blue overskirt whose edge is cut into cloud heads, jade pendants at the sides
defFixed('eq_lg_03', wrap((g, K, o, M, G) => {
  const c = M.dye('#e6e0ee'), b = M.dye('#6a9cc8'), au = G > 1 ? 'gold' : M.trim; K.shadow(50, 95, 38, 4, .4); skirt(K, o, [[36, 20], [50, 22], [64, 20]], [[6, 82], [26, 91], [50, 95], [74, 91], [94, 82]], 15, c, { k: .34, z: 2, dk: .3, in(H) { K.hem(H.filter((e, i) => i % 5 === 0), -6, b, { edge: au }); } });
  const p = K.P('M36 19 C44 22 56 22 64 19 C70 36 78 48 86 58 C90 66 80 71 74 66 C74 75 61 78 58 70 C57 79 43 79 42 70 C39 78 26 75 26 66 C20 71 10 66 14 58 C22 48 30 36 36 19Z'); cloth(K, p, b, { bevel: 4, brocade: ['cloud', K.ramp('gold')[3], 13, .6], folds: [[41, 24, 34, 46, 28, 64, 3], [47, 24, 45, 48, 43, 70, 3], [54, 24, 57, 48, 58, 70, 3], [60, 24, 68, 46, 74, 64, 3]] }); K.relief(K.P('M86 58 C90 66 80 71 74 66 C74 75 61 78 58 70 C57 79 43 79 42 70 C39 78 26 75 26 66 C20 71 10 66 14 58'), au, 1.7);
  K.hem([[34.6, 11], [50, 14], [65.4, 11]], 9, c, { edge: au }); for (const s of [-1, 1]) { K.beads([[50 + s * 13, 21], [50 + s * 15, 32], [50 + s * 16, 42]], 6, 1.2, '#fff6e4'); K.jade(K.ell(50 + s * 16, 47, 4.4), M.jade, { bevel: 1.4 }); K.tassel(50 + s * 16, 51, 11, 5, M.cord); } bow(K, 50, 19, .8, '#f4e8cc', 30); if (G) seat(K, o, 50, 19, 2.2);
}), { fx: [[88, 34, 11], [12, 34, 11]] });
// 麻繩草鞋: soles coiled from hemp rope
defFixed('eq_ft_01', wrap((g, K, o) => { K.shadow(54, 92, 34, 5, .4); K.at(30, 43, 12, .9, () => sandal(K, o, '#a88c5c', '#4f5a3a', 1)); K.at(68, 55, 12, .94, () => sandal(K, o, '#b89a66', '#4f5a3a', 1)); }), { fit: .97, fx: [[86, 24, 11], [14, 76, 10]] });
defFixed('eq_ft_02', { cat: 'feet', base: '12:踏雲靴', c: '#3a8a94', crane: 1 });
defFixed('eq_ft_03', { cat: 'feet', base: '15:凌波仙履', c: '#8c9cdc', ice: 1 });
FIX.token = ['token', '問道牌', 1]; FIX.letter = ['token', '薦書', 1]; defFixed('token', { cat: 'token', base: '0:問道牌' }); defFixed('letter', { cat: 'token', base: '1:薦書' });
