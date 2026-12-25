// 86-g3-gear-fist-exotic.js — 裝備圖像：拳掌 22、奇門 22、eq_wp_09、eq_wp_10（docs/modules/gearicons.md）
// 虎頭拳套（拳 5）與玉骨摺扇（奇 1）的畫法在 86-g0s-gear-samples.js。
const XX = window.XX; if (!XX || !XX.gearIcons) return;
const { def, defFixed } = XX.gearIcons, TAU = Math.PI * 2, RAD = Math.PI / 180;

// =====================================================================================================
// shared parts
// =====================================================================================================
/** Draw in the 100-box turned about (x, y): for hands and guards built upright and then laid on a diagonal. */
const turn = (g, K, deg, s, f, x, y) => K.at(x == null ? 50 : x, y == null ? 50 : y, deg, s, () => { g.translate(-50, -50); f(); });
/** Points with their unit direction along a smooth curve. */
const track = (K, pts, n) => { const C = K.curve(pts, n), m = C.length - 1; return C.map((c, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(m, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [c[0], c[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l]; }); };
/** Finger: rounded tip, root w0 → tip w1, joints slightly thicker. */
const finger = (K, pts, w0, w1) => { const T = track(K, pts, 16), m = T.length - 1, L = [], Q = []; T.forEach((c, i) => { const t = i / m, h = (w0 + (w1 - w0) * t) / 2 * (1 + .05 * Math.cos(t * 12.6)); L.push([c[0] + c[3] * h, c[1] - c[2] * h]); Q.push([c[0] - c[3] * h, c[1] + c[2] * h]); }); const e = T[m], h = w1 / 2; for (let k = 1; k < 8; k++) { const a = Math.PI * k / 8, C = Math.cos(a) * h, S = Math.sin(a) * h; L.push([e[0] + e[3] * C + e[2] * S, e[1] - e[2] * C + e[3] * S]); } const z = T[0], y = w0 / 2, Z = []; for (let k = 1; k < 6; k++) { const a = Math.PI * k / 6, C = Math.cos(a) * y, S = Math.sin(a) * y; Z.push([z[0] - z[3] * C - z[2] * S, z[1] + z[2] * C - z[3] * S]); } return K.poly(L.concat(Q.reverse(), Z)); };
/** Point on a finger at t. */
const on = (K, pts, t) => { const T = track(K, pts, 20); return T[Math.round(t * (T.length - 1))]; };
/** Bent creases or bands over a finger at the given places. */
const joints = (K, pts, w, ts, c, lw) => { for (const t of ts) { const q = on(K, pts, t), h = w * .42, k = w * .16; K.line(K.blob([[q[0] + q[3] * h, q[1] - q[2] * h], [q[0] - q[2] * k, q[1] - q[3] * k], [q[0] - q[3] * h, q[1] + q[2] * h]], true), c, lw || 1); } };
/** Overlapping plates along a finger, root over tip. */
const plates = (K, pts, w0, w1, n, r, q) => { const T = track(K, pts, 24), m = T.length - 1; for (let i = n - 1; i >= 0; i--) { const a = Math.round(m * i / n), b = Math.min(m, Math.round(m * (i + 1.12) / n)), h = t => (w0 + (w1 - w0) * t / m) / 2, L = [], Q = []; for (let j = a; j <= b; j++) { const e = T[j]; L.push([e[0] + e[3] * h(j), e[1] - e[2] * h(j)]); Q.push([e[0] - e[3] * h(j), e[1] + e[2] * h(j)]); } const e = T[b], k = h(b); L.push([e[0] + e[3] * k * .6 + e[2] * k * .55, e[1] - e[2] * k * .6 + e[3] * k * .55], [e[0] - e[3] * k * .6 + e[2] * k * .55, e[1] + e[2] * k * .6 + e[3] * k * .55]); K.metal(K.poly(L.concat(Q.reverse())), r, Object.assign({ bevel: 1.7, line: .9 }, q)); } };
/** Curved claw or talon. r = ramp (metal) or colour (horn). */
const claw = (K, pts, w, r, q) => { q = q || {}; const f = t => w / 2 * Math.pow(1 - t, q.k || .75) * (1 + .12 * Math.sin(t * 3)), p = K.strip(pts, t => -f(t), f, 16); if (typeof r === 'string' && r[0] === '#') K.solid(p, r, { bevel: w * .3, gloss: .5 }); else K.metal(p, r, { bevel: w * .26, a: q.a }); K.line(K.poly(K.offset(pts, t => -f(t) * .45, 16).slice(1, 14), true), K.al('#ffffff', q.hi == null ? .7 : q.hi), w * .11); if (q.vein) K.line(K.poly(K.offset(pts, t => f(t) * .15, 16).slice(1, 12), true), q.vein, w * .16); return p; };
/** Open hand, fingers up, thumb on the left. paint(path, part 0–5 (0–3 fingers, 4 palm, 5 thumb), points, width). q: f fingers, palm, thumb. */
const HAND = { f: [[35.5, 50, -10, 27, 10], [45.5, 47, -3, 31.5, 10.4], [56, 48, 4, 28.5, 10], [65.4, 53, 13, 21, 8.8]], palm: 'M30.6 54 C30 47 36 44 45 43.4 C56 42.6 66 45.6 69.4 52 C71 60 68.6 70 64.6 82 L36.4 82 C35 73 31.4 66 30.6 54Z', thumb: [[38, 74], [26, 64], [18, 50]] };
const line = e => { const a = e[2] * RAD, b = (e[2] + (e[5] || 0)) * RAD, l = e[3]; return [[e[0], e[1] + 4], [e[0] + Math.sin(a) * l * .5, e[1] - Math.cos(a) * l * .5], [e[0] + Math.sin(a) * l * .5 + Math.sin(b) * l * .5, e[1] - Math.cos(a) * l * .5 - Math.cos(b) * l * .5]]; };
const hand = (K, paint, q) => { q = Object.assign({}, HAND, q); for (const i of q.order || [3, 0, 2, 1]) { const e = q.f[i], L = line(e); paint(finger(K, L, e[4], e[4] * (q.tip || .84)), i, L, e[4]); } const pal = () => paint(K.P(q.palm), 4); if (!q.under) pal(); if (q.thumb) paint(finger(K, q.thumb, q.tw || 12.4, (q.tw || 12.4) * .74), 5, q.thumb, 10); if (q.under) pal(); };
/** Raised fist seen from the finger side: palm(path), mid() between palm and fingers, fing(path, i, x, top), thumb(path, points). */
const fist = (K, q) => {
  q.palm(K.P('M20 42 C19 30 26 25 38 25 L66 27 C78 29 81 37 80 47 C79 60 74 70 70 80 L32 80 C25 71 21 58 20 42Z')); if (q.mid) q.mid();
  [[20.4, 27, 14.6, 29], [35.2, 22.4, 15, 33], [50.4, 23.2, 14.6, 32], [65.2, 28.4, 13.6, 26]].forEach((e, i) => { const [x, y, w, h] = e, X = x + w, Y = y + h, m = x + w / 2; q.fing(K.P(`M${x} ${y + 9} C${x} ${y} ${x + 3} ${y - 3} ${m} ${y - 3} C${X - 3} ${y - 3} ${X} ${y} ${X} ${y + 9} L${X - .6} ${Y - 6} C${X - .8} ${Y} ${X - 3} ${Y + 1.6} ${m} ${Y + 1.6} C${x + 3} ${Y + 1.6} ${x + .8} ${Y} ${x + .6} ${Y - 6}Z`), i, e); });
  const T = [[29, 72], [31, 63], [42, 57.6], [59, 58]]; q.thumb(finger(K, T, 17, 13), T);
};
/** A path with round holes cut through it (outline must run clockwise). */
const holed = (p, L) => { for (const h of L) { p.moveTo(h[0] + h[2], h[1]); p.ellipse(h[0], h[1], h[2], h[3] || h[2], 0, 0, TAU, true); } return p; };
const arcPts = (x, y, rx, ry, a0, a1, rot, n) => { const R = (rot || 0) * RAD, L = []; n = n || 16; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * RAD, u = Math.sin(a) * rx, v = -Math.cos(a) * ry; L.push([x + u * Math.cos(R) - v * Math.sin(R), y + u * Math.sin(R) + v * Math.cos(R)]); } return L; };
/** Heavy round metal hoop along points: light runs around it, horizon inside. */
const hoop = (g, K, pts, w, r, closed) => { r = K.ramp(r); const p = K.poly(pts, !closed), b = p.b, G = (...s) => K.lin(b[0], b[1], b[2], b[3], ...s), cap = closed ? 'round' : 'butt'; const s = (c, lw, d) => { g.translate(-d * .6, -d * .8); K.line(p, c, lw, cap); g.translate(d * .6, d * .8); };
  s(r[0], w + 1.4, 0); s(G(0, r[2], .3, r[1], .55, r[2], .8, r[1], 1, r[2]), w, 0); s(G(0, r[3], .2, r[2], .45, r[3], .7, r[2], 1, r[3]), w * .62, w * .13); s(G(0, r[4], .16, r[3], .34, r[4], .56, r[3], .74, r[4], 1, r[3]), w * .26, w * .22); s(K.al(r[4], .9), w * .08, w * .26); s(K.al(r[3], .55), w * .09, -w * .4); return p; };
/** Chain between points; links alternate flat and edge-on. */
const chain = (K, pts, n, s, c) => { const T = track(K, pts, n); T.forEach((e, i) => { const a = Math.atan2(e[3], e[2]) / RAD; if (i % 2) K.ring(e[0], e[1], s * 1.05, s * .62, a, s * .46, c); }); T.forEach((e, i) => { if (i % 2) return; const u = e[2] * s, v = e[3] * s; K.line(K.poly([[e[0] - u, e[1] - v], [e[0] + u, e[1] + v]], true), K.shade(c, .75), s * .95); K.line(K.poly([[e[0] - u, e[1] - v], [e[0] + u, e[1] + v]], true), c, s * .6); K.line(K.poly([[e[0] - u * .8 - .2, e[1] - v * .8 - .3], [e[0] + u * .6 - .2, e[1] + v * .6 - .3]], true), K.lit(c, .75), s * .22); }); };
/** Cast dragon head in profile looking left; neck at (0, 0), about 34 units long. */
const dragon = (g, K, x, y, rot, s, flip, c, eye, hair) => { g.save(); g.translate(x, y); g.scale(flip * s, s); g.rotate(rot * RAD); const dk = K.shade(c, .3);
  for (const e of [[8, -9, 74, 22, 7], [11, -3, 92, 22, 8], [11, 4, 112, 20, 8], [6, 10, 138, 15, 6]]) K.leaf(e[0], e[1], e[2], e[3], e[4], hair, { prof: 'lance', vein: 0, bend: -26 });
  K.tube([[2, -13], [12, -22], [25, -23]], 5, 1.2, K.lit(c, .25), { n: 12 }); K.tube([[13, -21.6], [18, -29]], 3, .8, K.lit(c, .25), { n: 6 }); K.fill(K.P('M8 -2 L-24 -2 L-20 7 L8 9Z'), '#5a1218');
  K.solid(K.P('M12 4 L-6 5 C-12 8 -18 8 -24 5.4 C-28 6 -27 10 -23 12 C-14 16 -2 15 7 15 L14 9Z'), dk, { bevel: 3 }); for (const e of [-22, -16, -10]) K.solid(K.P(`M${e} 6.6 L${e + 1.4} 1.8 L${e + 3} 7Z`), '#fff4dc', { bevel: 0, line: .7 });
  K.solid(K.P('M13 -8 C8 -15 1 -17 -5 -15 C-8 -14 -9 -11 -13 -11 C-18 -11 -20 -15 -26 -14.6 C-32 -14 -34 -8 -32 -4 C-30 -1 -26 -.4 -22 -1.4 C-16 -2.6 -12 .6 -7 2 L6 9 L15 4Z'), c, { bevel: 4, gloss: .5 }); for (const e of [[-27, 6], [-14, 3.4]]) K.solid(K.P(`M${e[0]} -1.4 L${e[0] + 2} ${e[1]} L${e[0] + 4} -1.6Z`), '#fff4dc', { bevel: 0, line: .7 });
  K.fill(K.ell(-28, -9, 2, 1.4, -20), dk); K.solid(K.P('M-13 -11 C-9 -17 -2 -19 5 -17 C1 -14 -5 -12 -8 -9Z'), K.lit(c, .3), { bevel: 1.4 }); K.eye(-4.6, -8.6, 3.2, eye, { slit: 1, rot: 14 }); K.tube([[-29, -4], [-37, 2], [-34, 10]], 1.8, .6, K.lit(c, .2), { n: 8 }); g.restore(); };
/** Half a vajra beyond u on an axis (dir ±1): lotus seat, four curved prongs closing on a middle spike. */
const vajra = (K, A, u, d, s, r) => { const P = L => L.map(e => [u + d * e[0] * s, e[1] * s]); for (const f of [-1, 1]) K.metal(K.poly(A.map(P([[3, 2 * f], [6, 7.5 * f], [12, 10 * f], [19, 8.4 * f], [25, 2.4 * f], [23, 1 * f], [18, 4.4 * f], [12, 5.6 * f], [8, 3.4 * f], [6, .6 * f]])).map(q => q)), r, { bevel: 1.6 }); K.metal(A.poly(P([[3, -2.4], [12, -2.8], [27, 0], [12, 2.8], [3, 2.4]])), r, { bevel: 1.4 }); K.bar(A, Math.min(u, u + d * 5 * s), Math.max(u, u + d * 5 * s), 4.8 * s, 4.8 * s, r); };
/** Snowflake or wheel: n spokes from a point. */
const spokes = (K, x, y, r, n, c, w, barb) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, C = Math.sin(a), S = -Math.cos(a); K.line(K.poly([[x, y], [x + C * r, y + S * r]], true), c, w); if (barb) for (const f of [-1, 1]) { const b = a + f * .8; K.line(K.poly([[x + C * r * .58, y + S * r * .58], [x + C * r * .58 + Math.sin(b) * r * .32, y + S * r * .58 - Math.cos(b) * r * .32]], true), c, w * .8); } } };
const taiji = (g, K, x, y, r, a, dk, lt) => { g.save(); g.translate(x, y); g.rotate(a * RAD); K.fill(K.ell(0, 0, r), lt); g.fillStyle = dk; g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); g.arc(0, r / 2, r / 2, Math.PI / 2, -Math.PI / 2, true); g.arc(0, -r / 2, r / 2, Math.PI / 2, -Math.PI / 2); g.fill(); K.fill(K.ell(0, r / 2, r * .16), dk); K.fill(K.ell(0, -r / 2, r * .16), lt); g.restore(); };
/** Small buckle on a strap. */
const buckle = (K, o, x, y, s) => { K.metal(K.rrect(x - 4 * s, y - 3.8 * s, 8 * s, 7.6 * s, 1.6), o.mat.trim, { bevel: 1.4, matte: !o.g }); K.solid(K.rrect(x - 2 * s, y - 1.9 * s, 4 * s, 3.8 * s, .6), K.shade(o.mat.leather, .65), { bevel: 0 }); K.line(K.poly([[x - 3 * s, y], [x + 2.4 * s, y]], true), o.mat.trim[3], 1.1 * s); };

// =====================================================================================================
// 拳掌
// =====================================================================================================
// 鐵指虎: four finger rings under a row of iron points, palm bar bound with cord
def('fist', '0:鐵指虎', (g, K, o) => {
  const M = o.mat, G = o.g, r = G ? K.tint(M.blade, '#5a6070', .25) : M.blade; K.shadow(52, 88, 34, 5, .4);
  turn(g, K, -20, 1.02, () => {
    [16, 38.6, 61.4, 84].forEach(x => { K.metal(K.poly([[x - 9, 34], [x, 8], [x + 9, 34]]), r, { bevel: 2.4, a: 75, matte: !G }); K.fill(K.poly([[x, 9], [x + 8, 33], [x + 1, 33]]), K.al(r[0], .4)); });
    const p = holed(K.P('M4 42 C4 30 10 27 16 27 C22 27 24 31 27.3 31 C30 31 32 27 38.6 27 C45 27 46 31 50 31 C54 31 55 27 61.4 27 C68 27 70 31 72.7 31 C76 31 78 27 84 27 C90 27 96 30 96 42 C96 54 92 58 89 64 C86 76 74 85 50 85 C26 85 14 76 11 64 C8 58 4 54 4 42Z'), [[16, 42, 7.2], [38.6, 42, 7.6], [61.4, 42, 7.6], [84, 42, 7.2]]); p.moveTo(24, 67); p.quadraticCurveTo(50, 73, 76, 67); p.quadraticCurveTo(78, 57, 66, 56); p.lineTo(34, 56); p.quadraticCurveTo(22, 57, 24, 67); p.closePath();
    K.metal(p, r, { bevel: 3, matte: !G });
    // hide bound flat over the palm bar, one crossed lashing in the middle
    const w = M.wrap, q = K.P('M24 66.4 Q50 72.4 76 66.4 L79 79 Q50 93 21 79Z'); K.leather(q, w, { bevel: 4 }); K.clip(q, () => { for (let x = 16; x < 84; x += 9.4) { K.line(K.P(`M${x} 64 L${x + 9} 92`), K.al(K.shade(w, .85), .85), 1.8); K.line(K.P(`M${x + 1.6} 64 L${x + 10.6} 92`), K.al(K.lit(w, .6), .5), .9); } }); for (const f of [1, -1]) K.line(K.P(`M${50 - 6 * f} 69 L${50 + 6 * f} 87`), K.shade(w, .55), 4.6); for (const f of [1, -1]) K.line(K.P(`M${50 - 6 * f} 69 L${50 + 6 * f} 87`), K.lit(w, .3), 2.6);
    for (const x of [27.3, 50, 72.7]) G ? K.stud(x, 38, 2.6, G > 1 ? M.gem : M.trim[2], M.trim) : K.ball(x, 38, 2.2, r[1], { gloss: .3 });
  });
}, { fit: .93, fx: [[80, 22, 14], [22, 78, 12]] });

// 牛皮拳套: raised fist, padded ox-hide with thick stitching, wrist strap and buckle
def('fist', '1:牛皮拳套', (g, K, o) => {
  const M = o.mat, G = o.g, c = ['#9a6c3e', '#b06a34', '#8a4a2a'][G] || M.leather, th = '#ecd8ac'; K.shadow(50, 95, 26, 4, .4);
  turn(g, K, 9, 1.02, () => {
    fist(K, { palm: p => K.leather(p, K.shade(c, .4), {}),
      fing(p, i, e) { K.leather(p, i % 2 ? K.lit(c, .06) : c, { bevel: 4.6, in() { K.line(K.P(`M${e[0]} ${e[1] + 17} Q${e[0] + e[2] / 2} ${e[1] + 20.6} ${e[0] + e[2]} ${e[1] + 17}`), K.al(K.shade(c, .75), .8), 1.7); K.line(K.P(`M${e[0]} ${e[1] + 19} Q${e[0] + e[2] / 2} ${e[1] + 22.6} ${e[0] + e[2]} ${e[1] + 19}`), K.al(K.lit(c, .7), .5), .9); } });
        const [x, y, w] = e, m = x + w / 2, q = K.P(`M${x + .3} ${y + 1} Q${m} ${y - 1.6} ${x + w - .3} ${y + 1} L${x + w - .2} ${y + 11.6} Q${m} ${y + 14.6} ${x + .2} ${y + 11.6}Z`); K.leather(q, K.shade(c, .42), { bevel: 3, stitch: [K.P(`M${x + 1.4} ${y + 2.8} Q${m} ${y + .4} ${x + w - 1.4} ${y + 2.8}`), K.P(`M${x + 1.4} ${y + 10} Q${m} ${y + 12.8} ${x + w - 1.4} ${y + 10}`)], thread: th }); G >= 2 ? K.stud(m, y + 6.4, 2.4, M.trim[3], M.trim) : 0; },
      thumb(p, T) { K.leather(p, K.lit(c, .14), { bevel: 5, stitch: [K.P('M35 66.6 C42 62.4 50 61.6 60 62.4')], thread: th }); joints(K, T, 15, [.56], K.al(K.shade(c, .7), .8), 1.4); } });
    K.leather(K.P('M30 75 L72 75 L77 97 L25 97Z'), c, { folds: [[62, 78, 64, 86, 66, 96, 3.4], [37, 78, 35, 86, 32, 96, 3]] }); K.hem([[27.6, 76.6], [51, 81], [74.4, 76.6]], 8.6, K.shade(c, .55), { pat: 'none' }); buckle(K, o, 56, 84.4, 1.1); K.hem([[25.4, 93], [51, 96], [76.6, 93]], 5, G ? '#d8c49a' : '#b09870', { pat: 'none' });
  });
}, { fit: .88, dy: 0, fx: [[82, 26, 12], [18, 72, 11]] });

// 鐵砂掌套: palm thrust up out of a heap of iron sand, riveted plate on the palm, sand clinging to coarse hide
def('fist', '2:鐵砂掌套', (g, K, o) => {
  const M = o.mat, G = o.g, c = G ? '#7a4632' : '#86684a', ir = K.ramp(G ? 'dark' : 'iron'); K.shadow(50, 94, 42, 5, .5);
  turn(g, K, 3, .98, () => hand(K, (p, i, L, w) => { K.leather(p, c, { bevel: i === 4 ? 6 : 3.6 }); if (i < 4) { plates(K, [L[1], L[2]], w * .84, w * .74, 1, ir, { matte: !G }); joints(K, L, w, [.3], K.al(K.shade(c, .7), .8), 1.3); } if (i === 5) joints(K, L, w, [.62], K.al(K.shade(c, .7), .8), 1.3); }), 50, 46);
  const p = K.P('M50 44 L63 48 L66 60 L60 71 L40 71 L34 60 L37 48Z'); K.metal(p, ir, { bevel: 3, matte: !G }); for (const e of [[39, 50], [61, 50], [36.6, 60], [63.4, 60], [42, 68.6], [58, 68.6]]) K.ball(e[0], e[1], 1.7, G ? M.trim[2] : '#8a8680', { gloss: .7, line: .7 }); K.metal(K.ell(50, 58.6, 7.4), G ? M.trim : 'iron', { bevel: 2, matte: !G }); K.fill(K.ell(50, 58.6, 4.4), ir[1]); if (G >= 2) K.stud(50, 58.6, 3, M.gem);
  // iron sand
  K.solid(K.P('M5 92 C14 86 20 85 28 79 C38 73 62 72 72 78 C80 84 88 86 95 92 C80 97 20 97 5 92Z'), '#25242c', { mat: 'stone', bevel: 3 }); for (let i = 0; i < 90; i++) { const t = K.rr(-1, 1), h = K.R(), x = 50 + t * 42, y = 94 - (1 - t * t) * 18 * h, s = K.rr(.7, 1.7); g.fillStyle = ['#0e0e14', '#55545e', '#8c8a94', '#3a3942'][i % 4]; g.fillRect(x, y, s, s); if (i % 6 === 0) { g.fillStyle = '#e8e4ea'; g.fillRect(x, y, s * .5, s * .5); } } for (let i = 0; i < 26; i++) { g.fillStyle = i % 3 ? '#1c1b22' : '#c8c4cc'; g.fillRect(K.rr(33, 67), K.rr(18, 72), K.rr(.5, 1.1), K.rr(.5, 1.1)); }
}, { fit: .95, fx: [[82, 40, 12], [16, 74, 11]] });

// 金絲手套: one glove of fine gold mesh, laid aslant; its thread still runs from the fingertip to the spool
def('fist', '3:金絲手套', (g, K, o) => {
  const M = o.mat, G = o.g, w = K.ramp(G ? 'gold' : 'brass'), un = G ? '#6a3a14' : '#5e4a2c'; K.shadow(50, 94, 34, 4, .4);
  const net = (b, a) => { g.lineWidth = 1; for (const s of [1, -1]) { g.strokeStyle = K.al(s > 0 ? w[3] : w[2], a); g.beginPath(); for (let u = b[0] - 60; u < b[2] + 60; u += 3.8) { g.moveTo(u, b[1] - 2); g.lineTo(u + s * (b[3] - b[1] + 4) * .7, b[3] + 2); } g.stroke(); } };
  turn(g, K, 34, .98, () => {
    hand(K, (p, i, L) => { K.solid(p, K.lit(un, .1), { bevel: 3.8, hi: w[4], in() { net(p.b, .95); } }); K.line(p, w[1], 1.1); if (i < 4) { K.line(finger(K, [L[2], [L[2][0], L[2][1]]].map((e, j) => [e[0], e[1] + 3 - j * 3]), 8, 7), w[3], 1.2); } }, { under: 1, f: [[36, 50, -13, 27, 9.6], [46, 47, -3, 32, 10], [56, 48, 6, 29, 9.6], [65, 53, 16, 22, 8.6]] });
    K.metal(K.P('M33 79 C44 83.6 56 83.6 67.6 79 L72 97 C58 102 42 102 28.6 97Z'), w, { bevel: 2.4, matte: !G }); if (G) K.meander([[31, 88], [50, 92.6], [69.6, 88]], 6, w[0], 1); K.relief(K.P('M33 79 C44 83.6 56 83.6 67.6 79'), w, 1.8);
    spokes(K, 50, 62, 8, 6, w[3], 1.3, 1); K.stud(50, 62, 3, G ? M.gem : '#a89060', w);
  }, 50, 47);
  const S = [80, 78], th = K.blob([[75, 21], [88, 26], [82, 40], [92, 50], [88, 62], [83, 70]], true); K.line(th, w[0], 2.4); K.line(th, w[3], 1.2);
  K.lathe(S[0], [[62, 9], [65, 10.4], [67.6, 8], [86, 8], [88.6, 10.4], [92, 9]], M.wood, { mat: 'wood' }); const b = K.P('M71 68 Q80 72 89 68 L89 86 Q80 90 71 86Z'); K.fill(b, K.lin(70, 0, 90, 0, 0, w[2], .3, w[4], .6, w[2], 1, w[0])); K.clip(b, () => { for (let y = 66; y < 92; y += 2.2) K.line(K.P(`M70 ${y} Q80 ${y + 4.4} 90 ${y}`), K.al(w[0], .6), .8); }); K.line(b, w[0], .9);
}, { fit: .96, fx: [[24, 24, 12], [22, 84, 12]] });

// 玄鐵護腕: one vambrace standing: pointed elbow, four sliding lames down the forearm, a guard for the back of the hand, straps at the side
def('fist', '4:玄鐵護腕', (g, K, o) => {
  const M = o.mat, G = o.g, r = G ? K.ramp(['#07080c', '#262934', '#525a6c', '#a4b0c4', '#f2f7ff']) : K.ramp('iron'), rim = G ? M.trim : K.ramp('iron'); K.shadow(50, 94, 26, 4.4, .5);
  turn(g, K, 13, .97, () => {
    K.leather(K.P('M22 26 L78 26 C78 46 72 62 68 74 L32 74 C28 62 22 46 22 26Z'), K.shade(M.leather, .3), { bevel: 3 });
    for (const y of [38, 57]) { const w = 34 - (y - 38) * .24; K.solid(K.P(`M${50 - w} ${y} Q50 ${y + 8} ${50 + w} ${y} L${50 + w} ${y + 8} Q50 ${y + 16} ${50 - w} ${y + 8}Z`), M.leather, { bevel: 1.8 }); buckle(K, o, 50 + w - 3, y + 4.4, .9); }
    const lame = (y, h, w0, w1) => K.P(`M${50 - w0} ${y} Q50 ${y - 7} ${50 + w0} ${y} L${50 + w1} ${y + h - 4} C${50 + w1 * .5} ${y + h} ${50 + 5} ${y + h + 1} 50 ${y + h + 6} C45 ${y + h + 1} ${50 - w1 * .5} ${y + h} ${50 - w1} ${y + h - 4}Z`);
    K.metal(K.P('M31 68 C40 64 60 64 69 68 C77 76 77 88 66 95 C58 100 42 100 34 95 C23 88 23 76 31 68Z'), r, { bevel: 4.4 }); for (const [x, y] of [[34, 90], [44, 94], [56, 94], [66, 90]]) K.ball(x, y, 3.4, r[2], { gloss: 1 }); K.relief(K.P('M30 82 C40 88 60 88 70 82'), rim, 1.8);
    for (const [y, h, w0, w1] of [[57, 15, 22, 19.6], [44, 16, 25.4, 22.4], [31, 16, 29, 25.8]]) { const p = lame(y, h, w0, w1); K.metal(p, r, { bevel: 3 }); if (G) K.relief(K.P(`M${50 - w1} ${y + h - 4.6} C${50 - w1 * .5} ${y + h - .6} 45 ${y + h + .4} 50 ${y + h + 5.4} C55 ${y + h + .4} ${50 + w1 * .5} ${y + h - .6} ${50 + w1} ${y + h - 4.6}`), rim, 1.5); for (const s of [-1, 1]) K.ball(50 + s * (w1 - 3.4), y + h * .45, 1.7, rim[2], { gloss: 1, line: .7 }); }
    K.metal(K.P('M16 15 C28 19 40 10 50 1 C60 10 72 19 84 15 C86 24 83 32 78 38 C68 36 58 38 50 45 C42 38 32 36 22 38 C17 32 14 24 16 15Z'), r, { bevel: 5 }); K.relief(K.P('M22 37 C32 35 42 37 50 44 C58 37 68 35 78 37'), rim, 1.9); K.line(K.P('M50 3 L50 42'), r[4], 1.3); K.line(K.P('M51.4 4 L51.4 41'), K.al(r[0], .7), 1.4);
    if (G) for (const s of [-1, 1]) K.scroll(50 + s * 9, 31, 14, s * 58, rim, 1.6, s); K.stud(50, 24, 4.8, G ? M.gem : '#6a6a72', rim);
  });
}, { fx: [[88, 52, 11], [14, 62, 11]] });

// 赤焰拳套: a punch driven to the upper right, red-lacquered gauntlet whose plates sweep back like flames
def('fist', '6:赤焰拳套', (g, K, o) => {
  const M = o.mat, G = o.g, red = G ? '#c8301c' : '#9a4430', rr = K.ramp(['#2a0608', '#7a1a14', red, '#f48a50', '#fff0c8']), ed = G ? M.trim : K.ramp('copper'), dk = K.ramp(['#0c0a10', '#2a262e', '#504a54', '#a89ca4', '#fff4ea']); K.shadow(44, 92, 28, 4, .3);
  turn(g, K, 42, 1.02, () => {
    const fl = (d, k) => { const p = K.P(d); K.metal(p, K.tint(rr, '#ffb040', k), { a: 15, bevel: 2.4 }); K.line(p, ed[2], 1.4); };
    for (const m of [d => d, K.mir]) { fl(m('M40 58 C28 58 23 66 24 76 C25 84 20 88 13 90 C18 98 30 98 35 90 C39 84 40 78 43 74Z'), .3); fl(m('M39 48 C25 46 16 53 16 63 C16 70 12 73 6 74 C10 82 22 81 27 74 C30 69 34 66 42 66Z'), .08); }
    K.metal(K.P('M35 46 L65 46 L67 80 C61 86 57 88 50 100 C43 88 39 86 33 80Z'), rr, { a: 10, bevel: 3.4 }); for (const y of [64, 78]) K.relief(K.P(`M35 ${y - 4} C40 ${y - 2} 45 ${y + 1} 50 ${y + 9} C55 ${y + 1} 60 ${y - 2} 65 ${y - 4}`), ed, 2.2);
    // hand from the back: thumb, plated fist, four spiked knuckles, first finger joints going over
    plates(K, [[30, 44], [18, 34], [17, 20], [25, 11]], 14, 11, 3, dk, { a: 10 }); K.metal(K.P('M25 16 L77 16 C80 28 76 42 68 50 L32 50 C25 42 22 30 25 16Z'), dk, { a: 10, bevel: 3 });
    [[24.4, 13.6], [38, 13.8], [51.8, 13.4], [65.2, 12]].forEach((e, i) => { const y = [4, 0, 1, 6][i]; K.metal(K.rrect(e[0], y, e[1], 20, 5.4), dk, { a: 10, bevel: 3.4 }); K.metal(K.P(`M${e[0] + 1} ${y + 15} Q${e[0] + e[1] / 2} ${y + 3} ${e[0] + e[1] - 1} ${y + 15} Q${e[0] + e[1] / 2} ${y + 25} ${e[0] + 1} ${y + 15}Z`), ed, { a: 10, bevel: 2 }); });
    const fp = K.P('M50 51 C36 48 30 40 34 31 C37 34 39 34 40 31 C41 27 45 27 50 22 C55 27 59 27 60 31 C61 34 63 34 66 31 C70 40 64 48 50 51Z'); K.metal(fp, rr, { a: 10, bevel: 2.4 }); K.line(fp, ed[2], 1.3); K.stud(50, 40, 4.8, G ? M.gem : '#d8642c', ed);
  }, 50, 50);
  if (G) K.glow(40, 60, 34, '#ff7a30', .35);
}, { fit: .88, dx: 2, dy: -1, fx: [[20, 40, 13], [66, 82, 12]] });

// 寒冰綿掌套: plump quilted mitten of white cotton, deep fur cuff, rime and crystals growing at the edge
def('fist', '7:寒冰綿掌套', (g, K, o) => {
  const M = o.mat, G = o.g, c = ['#c8d0d4', '#cfe0ea', '#d4eaf6', '#dcf2fc', '#eefaff'][G], ic = '#7cc8ee'; K.shadow(48, 94, 26, 4, .4);
  const cr = (x, y, a, l, w) => { const s = Math.sin(a * RAD), d = Math.cos(a * RAD), P = (u, v) => [x + u * d + v * s, y + u * s - v * d]; K.gem([P(-w, 0), P(-w * 1.1, l * .66), P(0, l), P(w * 1.1, l * .66), P(w, 0)], ic, { table: .3, glow: '#ffffff' }); };
  cr(68, 62, 48, 27, 4.4); cr(70, 68, 78, 24, 4); cr(66, 72, 108, 18, 3.4);
  turn(g, K, -10, 1, () => {
    hand(K, (p, i, L, w) => { K.cloth(p, c, { bevel: 5, silk: .2, in() { const b = p.b; g.lineWidth = .9; for (const s of [1, -1]) { g.strokeStyle = K.al('#5a88a8', .5); g.beginPath(); for (let u = b[0] - 50; u < b[2] + 50; u += 8.4) { g.moveTo(u, b[1]); g.lineTo(u + s * (b[3] - b[1]), b[3]); } g.stroke(); } if (i === 4) K.soft(50, 60, 17, '#ffffff', .7); else K.soft(L[2][0], L[2][1], 9, '#ffffff', .95); } }); }, { f: [[36, 50, -9, 23, 13], [47, 47, -2, 27, 13.4], [58, 48, 5, 24, 13], [67.6, 54, 14, 17, 11.4]], palm: 'M29.6 54 C29 46 36 42.6 46 42 C58 41.4 69 45 73 53 C75 62 71 72 67 82 L34 82 C33 73 30 66 29.6 54Z', tw: 16, tip: .9 });
    K.fill(K.ell(51, 61, 12.6), K.al('#4a90c0', .3)); spokes(K, 51, 61, 11.4, 6, '#3a7cac', 2.4, 1); spokes(K, 51, 61, 11, 6, '#ffffff', 1.1, 1); if (G >= 2) K.stud(51, 61, 2.8, M.gem);
    K.furTrim([[28, 84], [50, 89], [73, 84]], 20, '#eaf2f6', { n: 30 });
    for (const e of [[43, 25, -14, 12], [57, 24, 10, 10]]) cr(e[0], e[1] - 2, e[2], e[3], 2.5);
  }, 47, 51);
}, { fit: .92, dy: -1, fx: [[82, 26, 13], [16, 34, 11]] });

// 烏蠶手套: elbow-length glove of black silk, relaxed fingers, violet sheen, thread wound from a dark cocoon
def('fist', '8:烏蠶手套', (g, K, o) => {
  const M = o.mat, G = o.g, c = '#352c44', sh = o.els[0] ? o.el.glow : '#a884d8', th = K.lit(sh, .45); K.shadow(48, 93, 32, 4, .35);
  turn(g, K, 38, 1, () => {
    const silk = (p, q) => K.cloth(p, c, Object.assign({ silk: .7, bevel: 3 }, q));
    K.at(1, -21, 0, .86, () => { g.translate(8, 0); hand(K, (p, i, L) => { silk(p, { folds: i === 4 ? [[60, 52, 58, 64, 56, 80, 4], [40, 52, 43, 66, 45, 80, 3]] : [] }); if (i !== 4) K.line(K.poly(K.offset(L, -2.4, 10).slice(1, 9), true), K.al(K.lit(sh, .3), .85), 1.4); }, { f: [[36, 50, -4, 28, 8.8, 20], [45.5, 47, 6, 32, 9.2, 26], [55, 48, 14, 29, 9, 30], [63.6, 53, 24, 22, 8, 32]], thumb: [[38, 74], [27, 62], [24, 46]], tw: 10.6 }); });
    silk(K.P('M36 47 C44 50 56 50 63 47 C62 60 66 78 72 98 C58 103 42 103 28 98 C34 80 37 62 36 47Z'), { folds: [[42, 52, 40, 72, 36, 99, 4.4], [50, 52, 50, 74, 48, 100, 4], [57, 52, 60, 74, 63, 98, 4.4]], brocade: G >= 2 ? ['cloud', sh, 11, .45] : null });
    for (let i = 0; i < 5; i++) { const y = 50 + i * 7.4, w = 14 + i * 1.7; K.line(K.P(`M${50 - w} ${y + 5} Q50 ${y + 7} ${50 + w} ${y - 2}`), K.al(K.shade(c, .7), .9), 2.4); K.line(K.P(`M${50 - w} ${y + 4.4} Q50 ${y + 6.4} ${50 + w} ${y - 2.6}`), th, 1.1); }
    K.hem([[29, 92], [50, 96], [71.4, 92]], 6.6, K.shade(sh, .45)); 
  }, 53, 50);
  // cocoon and loose thread
  K.line(K.P('M60 60 C70 66 78 64 80 72 M84 84 C74 96 60 88 52 95'), K.shade(sh, .5), 2.2); K.line(K.P('M60 60 C70 66 78 64 80 72 M84 84 C74 96 60 88 52 95'), th, 1.1);
  K.at(81, 78, 24, 1, () => { const p = K.ell(0, 0, 9, 13); K.solid(p, '#463a5c', { bevel: 5, gloss: .6, in() { for (let i = -6; i < 7; i++) K.line(K.P(`M-10 ${i * 2.4 + 3} Q0 ${i * 2.4 - 2} 10 ${i * 2.4 + 1}`), K.al(i % 2 ? th : '#1c1628', .6), .8); } }); });
}, { fit: .9, dx: -1, fx: [[26, 36, 14], [84, 40, 12]] });

// 天蠶手套: pearl-white hand with threads strung between the spread fingers; the cuff is a silk moth's four wings
def('fist', '9:天蠶手套', (g, K, o) => {
  const M = o.mat, G = o.g, c = ['#d8d4c8', '#e8e6dc', '#eef2ee', '#fbf4e2', '#ffffff'][G], w2 = ['#b0a890', '#c8c8a0', '#a8dcc4', '#f0d490', '#c8e8f4'][G], th = o.els[0] ? o.el.light : '#e8fff6', gl = o.els[0] ? o.el.glow : '#8fe0c8'; K.shadow(50, 94, 30, 4, .3);
  const wing = (m, s) => { for (const [d, ex, ey, r, k] of [['M48 74 C34 76 20 82 14 95 C24 100 40 96 48 86Z', 30, 88, 3.4, .16], ['M48 78 C36 62 18 56 4 60 C2 70 10 82 24 85 C34 87 42 85 48 82Z', 22, 71, 5, 0]]) { const p = K.P(m(d)), X = s > 0 ? ex : 100 - ex; K.solid(p, K.shade(w2, k), { bevel: 4, hi: '#ffffff', in() { for (let i = 0; i < 6; i++) K.line(K.poly([[48 + (s > 0 ? 0 : 4), 80], [X + s * (i * 3 - 22), ey + i * 7 - 22]], true), K.al(K.shade(w2, .5), .4), .8); } }); K.line(p, K.shade(w2, .35), 1.2); K.ball(X, ey, r * 1.35, G >= 2 ? M.trim[2] : '#a08a58', { gloss: .4 }); K.ball(X, ey, r * .8, G >= 2 ? M.gem : '#5a5040', { gloss: 1, line: .6 }); } };
  wing(d => d, 1); wing(K.mir, -1);
  const F = [[36.4, 50, -24, 34, 10.6], [45.6, 48, -8, 38, 11], [55.6, 49, 8, 36, 10.6], [64, 54, 24, 29, 9.8]], tips = F.map(line).map(L => L[2]), TH = [[39, 70], [25, 62], [12, 50]], all = [TH[2]].concat(tips);
  // web between fingers, behind the glove
  K.front(() => { g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const a = all[i], b = all[i + 1]; for (const t of [0, .28, .52]) { const m = [50, 60], q = e => [e[0] + (m[0] - e[0]) * t, e[1] + (m[1] - e[1]) * t], u = q(a), v = q(b), k = .16 + t * .1, p = K.P(`M${u[0]} ${u[1]} Q${(u[0] + v[0]) / 2 + (50 - (u[0] + v[0]) / 2) * k} ${(u[1] + v[1]) / 2 + (60 - (u[1] + v[1]) / 2) * k} ${v[0]} ${v[1]}`); K.line(p, K.al(gl, .5), 2); K.line(p, th, .9); } } });
  hand(K, (p, i, L, w) => { K.cloth(p, c, { silk: .8, bevel: 4, brocade: i === 4 && G >= 3 ? ['cloud', M.trim[2], 11, .45] : null, in() { K.soft(i === 4 ? 60 : L[2][0] + 3, i === 4 ? 74 : L[2][1] + 8, i === 4 ? 16 : 9, gl, .4); } }); if (i !== 4) { const e = on(K, L, .8), z = L[2]; K.metal(finger(K, [[e[0], e[1]], [(e[0] + z[0]) / 2, (e[1] + z[1]) / 2], z], w * .9, w * .84), G >= 3 ? M.trim : 'silver', { bevel: 1.8 }); } }, { f: F, thumb: TH, tw: 13, under: 1, palm: 'M31.4 52 C31 45 37 42.4 45 42 C55 41.4 64 44 68 50 C70 57 66 66 60 80 L41 80 C38 72 32 62 31.4 52Z' });
  K.line(K.P('M34 56 C44 50 58 50 67 55'), K.al(K.shade(c, .5), .5), 1.2); K.solid(K.ell(50, 80, 5.4, 12), K.shade(w2, .1), { bevel: 3, in() { for (const y of [74, 79, 84, 89]) K.line(K.P(`M43 ${y} Q50 ${y + 3} 57 ${y}`), K.al(K.shade(w2, .6), .7), 1.2); } }); K.stud(50, 66, 3.6, M.gem);
}, { fit: .96, fx: [[84, 34, 11], [14, 36, 10]] });

// 金剛拳套: plated fist closed on a five-pronged vajra
def('fist', '10:金剛拳套', (g, K, o) => {
  const M = o.mat, G = o.g, br = K.ramp(G >= 2 ? 'gold' : G ? 'brass' : 'bronze'), pl = K.ramp(G >= 2 ? 'bright' : G ? 'steel' : 'iron'); K.shadow(50, 94, 26, 4, .45);
  turn(g, K, -8, 1.04, () => {
    const A = K.axis(4, 48, 96, 32);
    fist(K, { palm: p => K.leather(p, '#4a2a22', {}), mid() { K.bar(A, 16, 78, 5, 5, br); vajra(K, A, 24, -1, 1.02, br); vajra(K, A, 70, 1, 1.02, br); },
      fing(p, i, e) { K.metal(p, pl, { bevel: 3, matte: !G }); K.line(K.P(`M${e[0] + .6} ${e[1] + 15} Q${e[0] + e[2] / 2} ${e[1] + 18} ${e[0] + e[2] - .6} ${e[1] + 15}`), pl[0], 1.8); const x = e[0] + e[2] / 2, y = e[1] + 5; K.metal(K.poly([[x - 5, y + 2], [x, y - 7], [x + 5, y + 2], [x, y + 7]]), br, { bevel: 1.8 }); },
      thumb(p, T) { K.metal(p, pl, { bevel: 3.4, matte: !G }); joints(K, T, 14, [.42, .7], pl[0], 1.7); } });
    K.metal(K.P('M29 77 L73 77 L80 97 L22 97Z'), br, { bevel: 3 }); for (const x of [30, 40, 51, 62, 72]) K.leaf(x, 95, (x - 51) * .5, 17, 10, G >= 2 ? '#c84030' : br[2], { prof: 'lotus', vein: 0, edge: br[3] }); K.metal(K.P('M25 92 L77 92 L79 98 L23 98Z'), br, { bevel: 1.6 }); K.metal(K.P('M29 75 L73 75 L74 80 L28 80Z'), br, { bevel: 1.6 });
  }, 50, 50);
}, { fit: .92, dy: -1, fx: [[82, 68, 12], [17, 70, 11]] });

// 大力金剛鐲: a broad cuff of cast metal, lotus petals round the band, a vajra clasped across the front
def('fist', '11:大力金剛鐲', (g, K, o) => {
  const M = o.mat, G = o.g, r = K.ramp(G >= 2 ? 'gold' : ['bronze', 'brass'][G]), d = K.ramp(G >= 3 ? 'redgold' : G ? 'copper' : 'bronze'), red = M.dye('#a8322a'), blu = M.dye('#2f6a86'); K.shadow(50, 92, 36, 5, .5);
  turn(g, K, -7, 1, () => {
    K.fill(K.ell(50, 29, 40, 14), K.lin(12, 20, 88, 38, 0, '#1c0f0c', .5, K.shade(d[1], .2), 1, d[3])); K.clip(K.ell(50, 29, 40, 14), () => { for (const y of [24, 30, 36]) K.line(K.ell(50, y + 9, 39, 14), K.al(d[4], .35), 1); });
    const B = K.P('M10 29 C12 47 88 47 90 29 L91 66 C88 86 12 86 9 66Z'); K.metal(B, d, { bevel: 4, a: 20 });
    K.clip(B, () => { for (const a of [-78, 78, -58, 58, -38, 38, -19, 19, 0]) { const s = Math.sin(a * RAD), c = Math.cos(a * RAD); K.leaf(50 + s * 38, 55 + c * 13, 0, 17, 5 + 9 * c, Math.round(a / 19) % 2 ? red : blu, { prof: 'lotus', vein: 0, edge: r[3], line: .9 }); } });
    const rg = (y, w) => { const L = arcPts(50, y, 41, 14, 95, 265, 0, 22); hoop(g, K, L, w, r); }; hoop(g, K, arcPts(50, 29, 40.5, 14, -90, 90, 0, 20), 5, r); rg(29, 8.4); rg(66, 9);
    for (const a of [-62, -31, 31, 62]) { const q = [50 + Math.sin(a * RAD) * 41, 66 + Math.cos(a * RAD) * 14]; K.ball(q[0], q[1], 2.6, G ? M.gem : '#8a4a34', { gloss: 1 }); }
    const A = K.axis(22, 58, 78, 58); vajra(K, A, 28, 1, 1.16, r); vajra(K, A, 28, -1, 1.16, r); K.metal(K.ell(50, 58, 9), r, { bevel: 2.6 }); K.stud(50, 58, 5.4, G ? M.gem : '#8a4a34', d);
  });
}, { fx: [[86, 18, 12], [14, 88, 11]] });

// 龍爪手: a scaled gauntlet in profile striking left: two hooked talons above, one below, a pearl caught between
def('fist', '12:龍爪手', (g, K, o) => {
  const M = o.mat, G = o.g, c = o.els[0] ? K.mix('#2f8a6a', o.el.glow, .2) : ['#6a7a5a', '#4a8060', '#2f8a72', '#3a9a7a', '#dcae4a'][G], bone = K.ramp(G >= 3 ? 'gold' : 'steel'), pr = o.els[0] ? o.el.light : '#fdf0cc', bl = '#e8d29a', hr = G >= 3 ? '#c83c28' : '#c08a30'; K.shadow(54, 93, 32, 4, .4);
  const toe = (L, C, w, k) => { const p = finger(K, L, w, w * .74), cc = K.shade(c, k); claw(K, C, w, bone, { hi: .95 }); K.solid(p, cc, { bevel: 4.6, line: 1.3, in() { for (const t of [.2, .38, .56, .74, .9]) { const q = on(K, L, t), h = w * .55; K.fill(K.ell(q[0], q[1], w * .16, h, Math.atan2(q[3], q[2]) / RAD), K.al(K.shade(cc, .6), .55)); } K.fill(K.strip(L, w * .24, w * .6, 16), K.al(K.shade(bl, k), .95)); } }); };
  for (const e of [[66, 26, 22, 24], [76, 24, 40, 24], [58, 28, 4, 18]]) K.leaf(e[0], e[1], e[2], e[3], 11, hr, { vein: 0, bend: 26 });
  toe([[70, 38], [56, 14], [34, 10], [20, 22]], [[23, 18], [9, 29], [10, 47]], 15, .24);
  toe([[72, 66], [60, 84], [40, 88], [26, 79]], [[30, 82], [15, 77], [13, 60]], 15, .26);
  K.ball(34, 55, 16, pr, { gloss: 1, sss: '#ffffff', in() { K.soft(40, 64, 14, o.els[0] ? o.el.glow : '#e0a860', .8); } });
  toe([[72, 48], [56, 32], [40, 32], [30, 44]], [[32, 39], [22, 52], [27, 69]], 16, 0);
  const B = K.P('M58 34 C64 24 76 22 88 26 L88 78 C76 82 64 80 58 70 C54 60 54 44 58 34Z'); K.solid(B, c, { bevel: 8, in() { K.scales(B.b, 12, c); } });
  K.metal(K.P('M80 19 C88 22 94 21 98 18 C95 38 95 66 98 86 C94 83 88 82 80 85 C76 64 76 40 80 19Z'), M.trim, { bevel: 3 }); K.relief(K.P('M84 25 C81 42 81 62 84 79'), M.trim2, 1.7); for (const y of [32, 72]) K.ball(88.6, y, 2, M.trim[3], { gloss: 1 }); K.stud(88, 52, 5, M.gem, M.trim2);
  if (G >= 2) K.glow(34, 55, 30, o.els[0] ? o.el.glow : '#ffe0a0', .45);
}, { fit: .96, fx: [[62, 92, 9], [48, 58, 9]] });

// 鷹爪鉤: steel talons on a feather-bound shank, dropped on a rope
def('fist', '13:鷹爪鉤', (g, K, o) => {
  const M = o.mat, G = o.g, st = M.blade, rp = '#b08a58'; K.shadow(50, 95, 24, 3, .3);
  const R0 = [[52, 14], [66, 4], [86, 12], [88, 32], [74, 40], [68, 28], [80, 18], [94, 26]]; K.rope(R0, 4.6, G ? rp : '#8f7a58'); K.tuft(94, 27, 170, 12, 3, rp, { n: 16, spread: 22 });
  const toe = (L, T, w, k) => { plates(K, L, w, w * .8, 3, K.tint(st, '#2a2436', k || 0), { matte: !G }); claw(K, T, w * 1.06, K.ramp(G >= 3 ? 'gold' : 'dark'), { hi: .9 }); };
  toe([[50, 52], [58, 58], [60, 66]], [[59, 63], [64, 76], [54, 86]], 9.4, .5);
  toe([[44, 50], [24, 46], [14, 58]], [[16, 54], [6, 74], [23, 90]], 11.4); toe([[56, 50], [77, 48], [86, 60]], [[84, 56], [95, 76], [77, 91]], 11.4, .16); toe([[48, 52], [40, 62], [38, 72]], [[38, 68], [33, 84], [46, 97]], 12);
  // feathered shank
  for (const e of [[40, 34, 218], [60, 34, 142], [45, 36, 200], [55, 36, 160], [50, 37, 180]]) K.feather(e[0], e[1] - 8, e[2], 27, 11, ['#6e5a44', '#5e4630', '#4a3a34', '#3c3040', '#e8e2d4'][G], { bend: 0 });
  K.metal(K.P('M36 32 C40 26 44 24 44 16 L56 16 C56 24 60 26 64 32 C56 37 44 37 36 32Z'), M.trim, { bevel: 2.4 }); K.stud(50, 28, 3.4, M.gem); K.ring(50, 11, 6, 6, 0, 3, M.trim[2]);
}, { fit: .95, fx: [[80, 72, 10], [18, 28, 12]] });

// 白虎爪: four long curved blades set in a knuckle bar, cuff of striped white fur
def('fist', '14:白虎爪', (g, K, o) => {
  const M = o.mat, G = o.g, fur = G >= 2 ? '#f0ece4' : '#d8cfbe'; K.shadow(46, 93, 30, 4, .35);
  turn(g, K, 24, 1.02, () => {
    const B = [[22, 50, -7], [40, 45, -4], [58, 45, -1], [76, 50, 2]]; B.forEach((e, i) => { const L = [[e[0] + 2, e[1] + 4], [e[0] - 7 + e[2], e[1] - 24], [e[0] + 9 + e[2], e[1] - 48]]; claw(K, L, 12.4, M.blade, { k: .62, a: 25 }); if (G >= 2) K.line(K.poly(K.offset(L, 1.6, 14).slice(2, 9), true), K.al(o.el.glow, .9), 1.2); });
    K.leather(K.P('M28 52 L72 52 L70 92 L30 92Z'), '#4a3436', {});
    K.furTrim([[25, 75], [50, 79], [75, 75]], 21, fur, { n: 28 }); for (const e of [[28, 67, 34, 80], [39, 69, 42, 83], [50, 70, 50, 84], [61, 69, 58, 83], [72, 67, 66, 80]]) K.fill(K.strip([[e[0], e[1]], [(e[0] + e[2]) / 2 + 1, (e[1] + e[3]) / 2], [e[2], e[3]]], t => -2.2 * Math.sin(Math.PI * (t * .8 + .2)), t => 2.2 * Math.sin(Math.PI * (t * .8 + .2)), 8), '#2a2430');
    K.metal(K.P('M12 47 C30 39 70 39 88 47 L85 62 C68 54 32 54 15 62Z'), M.trim, { bevel: 3, a: 30 }); for (const e of B) K.stud(e[0] + 1.6, e[1] + 4 - (Math.abs(e[0] - 49) < 14 ? .4 : 0), 3.4, G ? M.gem : '#777', M.trim2);
    K.metal(K.P('M29 87 C42 90 58 90 71 87 L72 95 C58 98 42 98 28 95Z'), M.trim, { bevel: 1.8, a: 30 });
  }, 47, 52);
}, { fit: .86, fx: [[80, 72, 12], [18, 32, 12]] });

// 玄武鐵掌: broad iron hand, tortoise shell over the back, a snake looking round the wrist
def('fist', '15:玄武鐵掌', (g, K, o) => {
  const M = o.mat, G = o.g, ir = K.ramp(['iron', 'dark', 'dark', 'dark', 'bright'][G]), sh = o.els[0] ? K.mix('#3f5a48', o.el.glow, .18) : '#3f5e50', gd = M.trim, sn = G >= 3 ? '#3a8a70' : '#4a6a5a'; K.shadow(50, 94, 28, 4, .5);
  turn(g, K, -4, 1.02, () => {
    [[33, 48, -8, 22, 13], [45, 44, -3, 26, 13.4], [57.4, 45, 3, 23, 13], [68.6, 51, 11, 16, 11.6]].forEach(e => plates(K, line(e), e[4], e[4] * .84, 3, ir, { bevel: 2.4 })); plates(K, [[32, 74], [19, 64], [13, 50]], 14.6, 11, 3, ir, { bevel: 2.4 });
    K.metal(K.P('M36 74 L66 74 L72 97 L30 97Z'), ir, { bevel: 3 });
    // shell: rim plates, hexagon field
    const S = K.P('M50 37 C66 37 77 46 77 59 C77 73 66 82 50 82 C34 82 24 73 24 59 C24 46 34 37 50 37Z'); K.metal(S, gd, { bevel: 2.6 }); const I = K.ell(50.4, 59.4, 22.4, 18.8); K.solid(I, sh, { bevel: 7, gloss: .7, in() {
      const hex = (x, y, r) => { const p = K.poly([...Array(6)].map((_, i) => [x + Math.sin(i * Math.PI / 3) * r, y - Math.cos(i * Math.PI / 3) * r])); K.solid(p, K.lit(sh, .1), { bevel: 3, hi: K.lit(sh, .5) }); K.line(p, K.shade(sh, .8), 1.8); K.line(K.poly([...Array(6)].map((_, i) => [x + Math.sin(i * Math.PI / 3) * r * .5, y - Math.cos(i * Math.PI / 3) * r * .5])), K.al(G >= 3 ? gd[3] : K.lit(sh, .5), .8), 1); };
      for (const e of [[33, 59], [67, 59], [41.5, 44.3], [58.5, 44.3], [41.5, 73.7], [58.5, 73.7], [50, 59]]) hex(e[0], e[1], 9.8); } }); K.line(I, gd[0], 1);
    K.stud(50, 59, 3.8, M.gem, gd);
    // snake
    const T = [[27, 95], [48, 93], [72, 88], [86, 76], [84, 62], [90, 52]]; K.tube(T, 6, 6.6, sn, { n: 30, w: t => 3 + 4.6 * Math.min(1, t * 2.4) }); K.clip(K.strip(T, t => -(1.4 + 2.2 * Math.min(1, t * 2.4)), t => 1.4 + 2.2 * Math.min(1, t * 2.4), 26), () => { for (const q of K.curve(T, 26)) K.line(K.ell(q[0], q[1], 2.4, 2.4), K.al(K.shade(sn, .7), .45), .8); });
    K.solid(K.P('M84 54 C82 46 86 40 92 38 C97 38 99 42 98 47 C97 53 93 58 88 58Z'), sn, { bevel: 2.4, gloss: .5 }); K.eye(92, 45, 1.9, '#e8c040', { slit: 1, rot: -60 }); K.line(K.P('M95 39 L97 33 M97 33 L95 30 M97 33 L99.4 31'), '#c8322a', 1.1);
  }, 48, 51);
}, { fit: .92, dy: -1, fx: [[84, 24, 11], [14, 80, 11]] });

// 降龍護臂: long vambrace with a flared elbow, a gold dragon wound twice around it and looking out over the wrist
def('fist', '16:降龍護臂', (g, K, o) => {
  const M = o.mat, G = o.g, st = K.ramp(G >= 3 ? ['#0a1428', '#1c3458', '#336090', '#8cc0e4', '#ffffff'] : G ? 'steel' : 'iron'), gd = G > 1 ? K.ramp('gold') : G ? K.ramp('brass') : K.tint('bronze', '#5a5850', .45), red = M.dye('#c8402a'), A = K.axis(20, 90, 72, 22), T = A.len; K.shadow(44, 94, 30, 4, .4);
  const W = 19, w = t => .98 - .3 * t;
  K.metal(A.poly([[12, -17], [4, -27], [-2, -22], [-5, 0], [-2, 22], [4, 27], [12, 17], [18, 0]]), gd, { bevel: 3 }); K.metal(A.poly([[14, -14], [7, -21], [2, 0], [7, 21], [14, 14]]), st, { bevel: 2 });
  K.bar(A, 10, T - 5, W, W, st, { w, cap: .08, in() { for (let u = 16; u < T; u += 11) { K.line(A.line([[u, -W], [u + 3, 0], [u, W]]), K.al(st[0], .8), 1.6); K.line(A.line([[u + 1.4, -W], [u + 4.4, 0], [u + 1.4, W]]), K.al(st[4], .45), .7); } } });
  // body: climbs across the front, passes behind, comes round again
  const coil = (L0, w0, w1) => { const L = A.map(L0), f = t => (w0 + (w1 - w0) * t) / 2; for (let i = 1; i < 10; i++) { const q = on(K, L, i / 10); K.leaf(q[0] + q[3] * f(.5) * .7, q[1] - q[2] * f(.5) * .7, Math.atan2(q[2], -q[3]) / RAD - 62, w0 * .85, 5, red, { vein: 0, bend: 24, line: .8 }); } const p = K.strip(L, t => -f(t), f, 24); K.fill(p, gd[1]); K.solid(p, gd[2], { bevel: 4.4, hi: gd[3], lo: gd[1], in() { K.scales(p.b, 7, gd[2]); K.fill(K.strip(L, t => f(t) * .45, t => f(t), 20), K.al('#fff0c0', .6)); } }); K.line(K.poly(K.offset(L, t => -f(t) * .45, 20), true), K.al(gd[4], .85), 1.5); };
  const tube = A.poly([[6, -21.4], [T - 8, -15.6], [T + 8, -30], [T + 8, 30], [T - 8, 15.6], [6, 21.4]]); K.clip(tube, () => { coil([[0, 26], [12, 14], [26, -6], [36, -26]], 9, 11); coil([[22, 26], [35, 13], [50, -5], [60, -24]], 12, 13); }); coil([[50, 18], [59, 12], [69, 2], [78, -2]], 12, 14);
  const q = A.p(T - 12, 1); dragon(g, K, q[0] + 3, q[1] - 3, 20, .98, -1, gd[2], G ? M.gem : '#d85030', red);
}, { fit: .84, dx: 0, dy: 0, fx: [[80, 66, 12], [20, 36, 12]] });

// 如來佛手套: gilded hand, thumb and forefinger joined, wheel in the palm, lotus cuff, plain halo behind
def('fist', '17:如來佛手套', (g, K, o) => {
  const M = o.mat, G = o.g, c = ['#a08858', '#b88e3c', '#d0a040', '#e8b040', '#f6cc5c'][G], gd = K.ramp(G >= 2 ? 'gold' : 'brass'); K.shadow(50, 95, 28, 4, .35);
  hoop(g, K, arcPts(52, 38, 33, 33, 0, 360, 0, 40), 3.4, gd, 1); for (let i = 0; i < 16; i++) { const a = -110 + i * 220 / 15, s = Math.sin(a * RAD), d = -Math.cos(a * RAD); K.bit(52 + s * 35, 38 + d * 35, a, 7, 4.6, gd[2]); }
  const sk = (p, i) => K.solid(p, c, { bevel: i === 4 ? 7 : 4, hi: K.lit(c, .7), lo: K.shade(c, .5), gloss: .45 });
  const F = [[46.6, 48, -2, 34, 9.6, 6], [57, 48, 5, 32, 9.4, 8], [66.6, 53, 13, 25, 8.6, 12]]; [2, 1, 0].forEach(i => { const L = line(F[i]); sk(finger(K, L, F[i][4], F[i][4] * .74), i); joints(K, L, F[i][4], [.36, .64], K.al(K.shade(c, .65), .7), 1.1); });
  sk(K.P('M33 54 C33 47 39 44 46 43.4 C58 42.6 68 46 71.4 53 C73 62 70 71 65 80 L40 80 C36 72 33 64 33 54Z'), 4);
  // forefinger curls forward to meet the thumb
  const I = [[37.6, 53], [30, 38], [20, 36], [16, 44]], H = [[40, 73], [28, 68], [18, 58], [15.6, 48]]; sk(finger(K, H, 12.4, 8), 5); joints(K, H, 10, [.6], K.al(K.shade(c, .65), .7), 1.1); sk(finger(K, I, 10, 7.4), 5); joints(K, I, 9, [.42, .72], K.al(K.shade(c, .65), .7), 1.1);
  K.line(K.P('M36 57 C44 53 60 53 69 57 M42 74 C40 66 44 61 52 60'), K.al(K.shade(c, .6), .5), 1.2);
  K.line(K.ell(54, 64, 8.6), K.shade(c, .7), 3.6); spokes(K, 54, 64, 8, 8, K.shade(c, .7), 2.6); K.line(K.ell(54, 64, 8.6), '#fff0b8', 1.7); spokes(K, 54, 64, 8, 8, '#fff0b8', 1.1); K.ball(54, 64, 2.6, G ? M.gem : '#a04a30', { gloss: 1 });
  for (const L of [[-2, 1, .3], [-1, 0, .12], [0, 0, 0]]) for (const s of L[0] ? [-1, 1] : [1]) K.leaf(52.4 + s * L[0] * -9.6, 97, s * -L[0] * 17, 20 - L[1], 14, G >= 2 ? '#d8486a' : '#b87a5a', { prof: 'lotus', vein: 3, edge: gd[3], tip: '#ffd8d8' }); K.beads([[38, 80], [52, 83.6], [67, 80]], 8, 2.1, G >= 2 ? '#fff0dc' : gd[2]);
}, { fit: .93, dy: 2, fx: [[84, 74, 11], [16, 78, 11]] });

// 混元護手: two crescent hand guards, dark and bright, lying head to tail so that together they make one circle
def('fist', '18:混元護手', (g, K, o) => {
  const M = o.mat, G = o.g, R = 41, gd = M.trim; K.shadow(50, 93, 34, 5, .4);
  const guard = (rot, r, wrap, gm) => turn(g, K, rot, 1, () => { g.translate(1.6, .8);
    // comma blade: full outer arc, S inside; the head (lower) is pierced for the hand
    const p = new Path2D(); p.b = [29.5, 9, 91, 91]; p.moveTo(50, 9); p.arc(50, 50, R, -Math.PI / 2, Math.PI / 2); p.arc(50, 70.5, R / 2, Math.PI / 2, -Math.PI / 2, false); p.arc(50, 29.5, R / 2, Math.PI / 2, -Math.PI / 2, true); p.closePath(); holed(p, [[53, 70, 12.4]]);
    K.metal(p, r, { bevel: 3.6, a: 55 - rot }); const e = K.poly(arcPts(50, 50, R - 5.6, R - 5.6, 14, 150, 0, 26), true); K.relief(e, gd, 1.5); if (G >= 1) K.meander(arcPts(50, 50, 30, 30, 40, 128, 0, 20), 6, K.al(gd[3], .9), 1.1);
    K.ring(53, 70, 12.8, 12.8, 0, 2.6, gd[2]); const A = K.axis(42, 78, 64, 62); K.bar(A, -1, A.len + 1, 4, 4, wrap); K.grip(A, 2, A.len - 2, 4.2, { c: wrap, kind: 'coil' });
    for (const a of [6, 170]) { const q = arcPts(50, 50, R - 2.6, R - 2.6, a, a, 0, 1)[0]; K.stud(q[0], q[1], 2.6, gm, gd); } });
  guard(180, K.ramp(['iron', 'steel', 'silver', 'silver', ['#5a5a78', '#a8b0c8', '#e4ecf4', '#ffffff', '#ffffff']][G]), '#e8dcc0', '#2f82c8'); guard(0, K.ramp(['#05060c', '#181a2a', '#383c58', '#8088b8', '#e8ecff']), '#7a2430', G >= 2 ? M.gem : '#c84030');
  if (G >= 3) { K.glow(50, 50, 40, o.el.glow, .4); }
}, { fit: .98, fx: [[85, 24, 12], [15, 78, 12]] });

// 九陰爪套: a dark hand reaching down, bone-ridged fingers, nails drawn out into long pale needles
def('fist', '19:九陰爪套', (g, K, o) => {
  const M = o.mat, G = o.g, c = K.ramp(['#08060e', '#241c36', '#4a3e66', '#a498cc', '#f0eaff']), nail = K.ramp(['#1c2a20', '#4a6e50', '#9cc890', '#e0f8c8', '#ffffff']), bone = '#e4dccc', gl = o.els[0] ? o.el.glow : '#9a70e0'; K.shadow(48, 96, 24, 3, .25);
  // sleeve edge
  const slv = K.P('M44 3 L96 14 C92 24 88 34 80 42 L40 28 C38 18 40 10 44 3Z'); K.cloth(slv, M.dye('#3a2a56'), { folds: [[56, 6, 56, 18, 50, 32, 4], [72, 10, 72, 24, 64, 38, 4], [84, 14, 84, 26, 76, 40, 3]] }); K.hem([[39, 27], [60, 38], [81, 42]], -7, K.shade('#5a3a86', .3), {});
  const F = [[[42, 48], [24, 50], [14, 62], [12, 72]], [[47, 53], [36, 60], [28, 72], [30, 82]], [[56, 56], [50, 66], [48, 76], [52, 84]], [[65, 54], [68, 64], [70, 72], [74, 78]]], N = [[[12, 70], [8, 84], [17, 97]], [[30, 80], [31, 92], [42, 99]], [[52, 82], [55, 93], [66, 97]], [[74, 76], [80, 86], [90, 87]]];
  const f = (L, n, w) => { claw(K, n, w * .8, nail, { k: .55, hi: .9 }); plates(K, L, w, w * .74, 4, c, {}); for (const t of [.24, .5, .76]) { const q = on(K, L, t); K.ball(q[0] - 1, q[1] - 1.4, 1.9, bone, { gloss: .7, line: .8 }); } };
  f([[70, 46], [80, 50], [84, 60]], [[84, 58], [90, 68], [86, 80]], 10); [3, 2, 1, 0].forEach(i => f(F[i], N[i], 10.6 - (i === 3 ? 1.6 : 0)));
  K.metal(K.P('M46 28 C60 32 72 36 78 40 C78 52 72 62 62 64 C50 64 40 58 36 50 C36 42 40 34 46 28Z'), c, { bevel: 4 });
  // nine moons on the back of the hand
  K.metal(K.ell(57, 48, 8.4), 'silver', { bevel: 2 }); K.ball(57, 48, 5.4, G ? M.gem : '#8a70b0', { gloss: 1, sss: '#ffffff' }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.ball(57 + Math.sin(a) * 12, 48 - Math.cos(a) * 11, 1.7, bone, { gloss: .8, line: .8 }); }
  if (G >= 2) K.glow(44, 70, 34, gl, .4);
}, { fit: .95, fx: [[80, 72, 9], [18, 30, 14]] });

// 乾坤圈: a single great gold hoop leaning in space, cloud scrolls on the band, sky and earth gems opposite each other
def('fist', '20:乾坤圈', (g, K, o) => {
  const M = o.mat, G = o.g, r = K.ramp(['bronze', 'brass', 'gold', 'gold', 'gold'][G]), rot = -28, L = (rx, ry, a0, a1, n) => arcPts(50, 50, rx, ry, a0, a1, rot, n || 44); K.shadow(50, 94, 32, 4, .35);
  // inner wall of the band seen on the far side, then the flat face
  const face = holed(K.poly(L(43, 35, 0, 360, 60)), []); const h = L(29, 21.6, 360, 0, 60); h.forEach((q, i) => i ? face.lineTo(q[0], q[1]) : face.moveTo(q[0], q[1])); face.closePath();
  g.save(); g.translate(2.4, 5); K.fill(face, r[0]); K.line(face, r[1], 1.6); g.translate(-.8, -1.8); K.line(face, r[2], 1.2); g.restore();
  K.metal(face, r, { bevel: 3.4 }); 
  K.relief(K.poly(L(40.4, 32.4, 0, 360), 0), r, 1.2); K.relief(K.poly(L(31.6, 24.2, 0, 360), 0), r, 1.2);
  const V = [...Array(97)].map((_, i) => { const a = i * 3.75, k = Math.sin(i / 96 * TAU * 8) * 3; return L(36 + k, 28.4 + k, a, a, 1)[0]; }), ink = G >= 2 ? '#8a2a1c' : r[0]; K.line(K.poly(V), ink, 3); K.line(K.poly(V), r[3], 1.5);
  for (let i = 0; i < 16; i++) { const a = i * 22.5 + 11.25, k = i % 2 ? 2.4 : -2.4, q = L(36 + k, 28.4 + k, a, a, 1)[0]; K.fill(K.ell(q[0], q[1], 2.2), ink); K.fill(K.ell(q[0] - .3, q[1] - .4, 1.3), r[4]); }
  for (const [a, c] of [[90, '#d8342a'], [270, '#2f7ad0'], [0, null], [180, null]]) { const q = L(36, 28.4, a, a, 1)[0]; if (c) { K.metal(K.ell(q[0], q[1], 9, 7.6, rot), r, { bevel: 2.4 }); K.stud(q[0], q[1], 4.6, c === '#d8342a' && o.els[0] ? M.gem : c, r); } else K.ball(q[0], q[1], 3, G >= 3 ? '#fff0dc' : r[3], { gloss: 1 }); }
  // red silk knotted at the foot
  const k = L(36, 28.4, 214, 214, 1)[0]; K.ribbon([[k[0], k[1]], [k[0] - 12, k[1] + 1], [k[0] - 17, k[1] + 10], [k[0] - 25, k[1] + 8]], t => 5 + 4 * t, '#c42a22', { turns: 3, edge: M.trim[2] }); K.ribbon([[k[0], k[1]], [k[0] + 3, k[1] + 9], [k[0] + 14, k[1] + 11], [k[0] + 20, k[1] + 17]], t => 5 + 4 * t, '#b4241e', { turns: 3, ph: 1.5, edge: M.trim[2] }); K.solid(K.ell(k[0], k[1], 5.4, 7.4, rot), '#d23428', { bevel: 3 });
}, { fit: .97, dy: -2, fx: [[82, 78, 13], [16, 18, 13]] });

// 混天綾: seven feet of red silk in the air, turning over itself like surf
def('fist', '21:混天綾', (g, K, o) => {
  const M = o.mat, G = o.g, c = ['#a8443a', '#c03328', '#c82a22', '#d62820', '#e2301e'][G], gd = M.trim; K.shadow(48, 95, 28, 3, .25);
  // silk in flight: the width closes and opens as the band turns, showing the darker back every other turn
  const silk = (L, w, n, ph, k, wf, N) => { const C = track(K, L, N), h = i => { const t = i / N; return w / 2 * (wf ? wf(t) : 1) * (.2 + .8 * Math.abs(Math.cos(t * Math.PI * n + ph))); }, e = (i, f) => [C[i][0] - C[i][3] * h(i) * f, C[i][1] + C[i][2] * h(i) * f], idx = [...Array(N + 1).keys()], all = K.poly(idx.map(i => e(i, 1)).concat(idx.map(i => e(i, -1)).reverse())); K.line(all, '#4a0a10', 2.2);
    for (let i = 0; i < N; i++) { const t = (i + .5) / N, a = t * Math.PI * n + ph, front = Math.cos(a) > 0, v = Math.sin(a * 2) * (front ? .5 : -.4) + (front ? .08 : -.42) - (k || 0), q = K.poly([e(i, 1), e(i + 1, 1), e(i + 1, -1), e(i, -1)]), cc = v > 0 ? K.lit(c, v) : K.shade(c, -v); K.line(q, cc, .5); K.fill(q, cc); }
    for (const f of [.2, -.35]) { g.lineWidth = 1.3; g.strokeStyle = K.al(K.lit(c, .8), .3); g.stroke(K.poly(idx.map(i => e(i, f)), true)); } for (const f of [.84, -.84]) { K.line(K.poly(idx.map(i => e(i, f)), true), gd[1], 2.1); K.line(K.poly(idx.map(i => e(i, f)), true), gd[3], 1.1); }
};
  silk([[97, 36], [82, 26], [66, 34], [52, 56], [30, 66], [12, 50], [20, 24], [46, 10], [70, 18], [78, 40], [64, 60], [40, 68], [16, 78], [22, 93], [48, 90], [70, 78], [93, 86]], 20, 4, .5, 0, t => Math.min(1, .55 + 3 * t, .4 + 4 * (1 - t)), 84);
  if (G >= 2) K.glow(50, 50, 42, '#ff5a30', .3);
}, { fit: .91, fx: [[80, 20, 11], [22, 78, 11]] });

// 白虎噬血妖爪套: the tiger's own forepaw, striped and heavy, coming down with four blood-red talons
defFixed('eq_wp_10', (g, K, o) => {
  const c = '#f2eee6', ink = '#2a2230', red = K.ramp(['#1c0206', '#6a0a14', '#c01c22', '#ff7a5c', '#fff0dc']), gd = o.mat.trim; K.shadow(48, 96, 28, 3, .3);
  const stripe = (w, ...L) => K.fill(K.strip(L, t => -w / 2 * Math.sin(Math.PI * (t * .75 + .25)), t => w / 2 * Math.sin(Math.PI * (t * .75 + .25)), 10), ink), coat = (p, k, L, n) => K.coat(p, K.shade(c, k), L, { dir: 180, hair: n, bevel: 6 });
  turn(g, K, 12, 1, () => {
    // foreleg, broad paw
    coat(K.P('M34 14 L68 14 C70 26 72 32 78 42 L24 42 C30 32 32 26 34 14Z'), .06, [[44, 30, 14, .5], [66, 32, 12, -.4]], 40); coat(K.P('M50 30 C68 28 84 36 88 50 C90 60 84 68 74 68 L26 68 C16 68 11 60 13 50 C16 36 32 28 50 30Z'), 0, [[40, 44, 20, .6], [74, 58, 18, -.4], [28, 62, 14, -.25]], 90);
    for (const e of [[5, [50, 31], [51, 41], [49, 52]], [4.6, [36, 33], [38, 41], [35, 49]], [4.6, [64, 33], [62, 41], [66, 49]], [4.2, [16, 44], [23, 47], [26, 54]], [4.2, [85, 44], [78, 47], [75, 54]]]) stripe(...e);
    // toes run up into the paw; blood-red talons in gold sockets
    [[21, 58, -8], [40, 63, -2], [60, 63, 4], [79, 58, 10]].forEach((e, i) => { const [x, y, d] = e, a = d * -.9, P = (r, h, t0, t1) => K.poly([...Array(17)].map((_, k) => { const t = (t0 + (t1 - t0) * k / 16) * RAD, u = Math.cos(t) * r, v = Math.sin(t) * h, C = Math.cos(a * RAD), S = Math.sin(a * RAD); return [x + u * C - v * S, y + u * S + v * C]; }), true); claw(K, [[x - 1, y + 9], [x + 6 + d * .3, y + 23], [x - 7 + d * .5, y + 41]], 16, red, { k: .58, hi: .9, vein: '#5a0610' }); K.metal(K.P(`M${x - 9} ${y + 9} Q${x} ${y + 20} ${x + 8.6} ${y + 9} L${x + 7.6} ${y + 15.6} Q${x} ${y + 24} ${x - 8} ${y + 15.6}Z`), gd, { bevel: 1.4 });
      K.fill(K.ell(x, y, 11, 15.4, a), K.rad(x - 3, y - 3, 19, 0, '#ffffff', .45, c, .8, K.mix(c, '#8a84a0', .45), 1, '#8a84a0')); K.line(P(11, 15.4, -18, 198), '#4a4258', 1.5); for (let k = 0; k < 12; k++) { const X = x + K.rr(-8, 8), Y = y + K.rr(-12, 9); K.line(K.poly([[X, Y], [X + K.rr(-.8, .8), Y + K.rr(3, 6)]], true), K.al(k % 2 ? '#ffffff' : '#8a84a0', .6), .7); } stripe(3.8, [x - d * .2, y - 13], [x + 1, y - 7], [x, y + 1]); });
    K.furTrim([[29, 24], [51, 30], [73, 24]], 17, c, { n: 22 });
    // shackle with fangs and a blood jewel
    for (const x of [37, 45, 57, 65]) K.solid(K.P(`M${x - 3.4} 18 L${x + 3.4} 18 L${x} 31Z`), '#fff4dc', { bevel: 1.6, gloss: .7 }); K.metal(K.P('M29 8 C42 13 60 13 73 8 L74 20 C60 25 42 25 28 20Z'), gd, { bevel: 2.8 }); K.relief(K.P('M31 14.4 C43 18.6 59 18.6 71 14.4'), red, 2.2); K.stud(51, 16.6, 6, '#d01c28', gd);
  });
  K.glow(48, 78, 32, '#e02030', .4);
}, { fit: .9, dy: 1, fx: [[88, 26, 10], [13, 30, 11]] });

// =====================================================================================================
// 奇門
// =====================================================================================================
// 鐵骨扇: war fan half open, nine iron ribs ground to spear points beyond a dark oiled leaf
def('exotic', '0:鐵骨扇', (g, K, o) => {
  const M = o.mat, G = o.g, X = 24, Y = 80, at = (a, r) => [X + Math.sin(a * RAD) * r, Y - Math.cos(a * RAD) * r], a0 = -4, a1 = 80, n = 8, st = M.blade, c = M.dye(G ? '#5a1f24' : '#4a3a34'); K.shadow(50, 93, 32, 5, .4);
  K.pendant(X - 1, Y + 1, 17, { s: .9, sway: -4 });
  const arc = (r, m) => [...Array(m + 1)].map((_, i) => at(a0 + (a1 - a0) * i / m, r)), leaf = K.poly(arc(55, 24).concat(arc(27, 24).reverse()));
  const rib = (i, k) => { const A = K.axis(...at(a0 + (a1 - a0) * i / n, -6), ...at(a0 + (a1 - a0) * i / n, 73)), w = k ? 3.6 : 2.6, p = A.poly([[0, -w], [58, -w * .9], [61, -w * 1.7], [A.len, 0], [61, w * 1.7], [58, w * .9], [0, w]]); K.metal(p, K.tint(st, '#2a2436', k ? 0 : .12), { bevel: 1.6, matte: !G }); K.line(A.line([[62, 0], [77, 0]]), st[4], .8); };
  for (let i = 0; i <= n; i++) rib(i);
  K.fill(leaf, c); K.clip(leaf, () => { for (let i = 0; i < n * 2; i++) { const b = a0 + (a1 - a0) * i / n / 2, e = b + (a1 - a0) / n / 2; K.fill(K.poly([at(b, 56), at(e, 56), at(e, 26), at(b, 26)]), i % 2 ? 'rgba(12,6,20,.42)' : 'rgba(255,226,190,.2)'); K.line(K.poly([at(b, 27), at(b, 55)], true), i % 2 ? 'rgba(255,230,200,.4)' : 'rgba(10,4,14,.6)', .9); }
    for (let i = 0; i < 4; i++) { const q = at(a0 + 11 + i * 20.6, 31); for (const r of [18, 13, 8]) K.line(K.poly(arcPts(q[0], q[1], r, r, a0 + 11 + i * 20.6 - 74, a0 + 11 + i * 20.6 + 74, 0, 14), true), K.al(G ? M.trim[3] : '#a08a6a', .85), 1.5); } });
  for (const r of [54, 28]) K.relief(K.poly(arc(r, 24), true), G ? M.trim : '#6a5a48', r > 40 ? 2.2 : 1.4); K.line(leaf, 'rgba(16,8,14,.8)', .8);
  rib(n, 1); rib(0, 1); K.stud(X, Y, 4.4, G >= 2 ? M.gem : M.trim[2], M.trim);
}, { fit: .95, dy: -2, fx: [[82, 74, 13], [20, 24, 11]] });

// 判官筆: a crossed pair of all-steel brushes; the hair is a fluted steel point
def('exotic', '2:判官筆', (g, K, o) => {
  const M = o.mat, G = o.g, st = M.blade; K.shadow(50, 93, 32, 5, .4);
  const pen = A => { const T = A.len, u = T - 38, hw = t => { t = (t - u) / 38; return t < .4 ? 4.6 + 5.4 * Math.sin(t / .4 * Math.PI / 2) : 10 * Math.pow(Math.cos((t - .4) / .6 * Math.PI / 2), 1.15); };
    K.bar(A, 6, u - 4, 4, 5, G ? 'dark' : 'iron', { in(r) { for (let v = 10; v < u - 10; v += 5) K.line(A.line([[v, -6], [v + 4, 6]]), v > 24 && v < 48 ? K.al(r[4], .4) : 'rgba(0,0,0,0)', 1.2); } }); K.grip(A, 20, 46, 4.8, {}); K.collar(A, 18, 5.8, 3.4, M.trim); K.collar(A, 46, 5.8, 3.4, M.trim);
    K.blade(A, { u0: u, u1: T, w: 9, l: t => -hw(t), r: hw, fuller: [[u + 3, u + 30, .8, 0], [u + 4, u + 23, .7, -3.3], [u + 4, u + 23, .7, 3.3], [u + 5, u + 17, .6, -6.4], [u + 5, u + 17, .6, 6.4]], inlay: 0, glint: [.4], damask: 0 }); K.collar(A, u - 8, 6.8, 9, M.trim, { n: 3 }); K.guard(A, 4, [[-4, 0], [-3, 4], [0, 6], [4, 5], [4, 0]], M.trim, { bevel: 2 }); if (G) { const q = A.p(u - 3.4, 0); K.stud(q[0], q[1], 2.4, M.gem); } };
  pen(K.axis(86, 86, 15, 9)); pen(K.axis(14, 88, 87, 7));
}, { fx: [[50, 18, 13], [50, 84, 12]] });

// 春秋筆: great writing brush, its hair dark with ink, over an unrolled book of bamboo slips
def('exotic', '3:春秋筆', (g, K, o) => {
  const M = o.mat, G = o.g, bm = ['#a89060', '#c0a060', '#c8a45a', '#d8b464', '#e4c884'][G]; K.shadow(48, 92, 38, 5, .45);
  turn(g, K, -9, 1, () => { for (const e of [[89, 7.6, .3], [93.4, 5, .5]]) K.metal(K.rrect(e[0] - e[1] / 2, 28, e[1], 54, 2), K.shade(bm, e[2]), { matte: 1, bevel: 1.6 });
    for (let i = 0; i < 9; i++) { const x = 8 + i * 8.9, y = 29 + (i % 2) * 1.2, c = i % 3 === 1 ? K.shade(bm, .1) : bm, p = K.rrect(x, y, 8.4, 53, 1.2); K.solid(p, c, { bevel: 2, mat: 'wood', vert: 1 }); K.marks(x + 1.2, y + 8, 6, 36, K.al('#2a1a16', .85), { cols: 1, rows: 6, lw: 1 }); }
    for (const y of [35, 76]) { K.line(K.P(`M6 ${y} L92 ${y}`), '#3a1a16', 3.2); K.line(K.P(`M6 ${y - .4} L92 ${y - .4}`), G ? '#b83a2a' : '#8a5a44', 1.8); for (let i = 0; i < 9; i++) K.ball(16.8 + i * 8.9, y, 1.3, G ? '#c84a36' : '#8a5a44', { gloss: 0, line: 0 }); } });
  const A = K.axis(17, 89, 88, 6), T = A.len, hw = u => u < 22 ? 9 * Math.pow(Math.max(0, u) / 22, .62) : 9 - 2.4 * (u - 22) / 10; const H = [...Array(25)].map((_, i) => i / 24 * 32), hair = A.poly(H.map(u => [u, -hw(u)]).concat(H.map(u => [u, hw(u)]).reverse()));
  K.solid(hair, '#f0e6d2', { bevel: 5, in() { K.fill(hair, A.along(0, 32, 0, '#14101c', .5, '#241c2c', .72, 'rgba(60,48,64,.75)', .95, 'rgba(120,100,100,0)')); for (let i = 0; i < 16; i++) { const v = -8 + i; K.line(A.line([[32, v * .8], [18, v], [1, v * .05]]), K.al(i % 2 ? '#ffffff' : '#5a4a50', i % 2 ? .28 : .4), .6); } K.line(A.line([[27, -4.4], [18, -5.6], [7, -2.6]]), 'rgba(255,255,255,.75)', 1.6); } });
  K.bar(A, 40, T - 12, 5.2, 4.4, ['#9a7a48', '#b08a4a', '#6a2a30', '#5a1c2c', '#f0e8d4'][G], { grain: G < 2 ? 'bamboo' : 'lacquer', step: 18 }); K.collar(A, 31, 7.6, 11, M.trim, { n: 3 }); if (G >= 2) for (const u of [58, 78]) K.collar(A, u, 5.6, 3, M.trim); K.collar(A, T - 13, 5.6, 6, M.trim, { n: 2 }); const q = A.p(T - 4, 0); K.stud(q[0], q[1], 4, G ? M.jade : '#8a7a5a', M.trim);
  if (G) K.stud(...A.p(36, 0), 2.6, M.gem);
}, { fit: .96, fx: [[80, 34, 13], [20, 28, 11]] });

/** Plaited leather along a curve, w0 → w1. */
const braid = (K, L, w0, w1, c) => { const n = Math.round(K.curve(L, 60).reduce((a, e, i, C) => i ? a + Math.hypot(e[0] - C[i - 1][0], e[1] - C[i - 1][1]) : 0, 0) / (w0 * .62)), T = track(K, L, n); K.tube(L, w0, w1, c, { n: 48 }); T.forEach((e, i) => { const h = (w0 + (w1 - w0) * i / n) * .5, v = i % 2 ? 1 : -1; if (i < 1 || i >= n) return; const a = [e[0] + e[3] * h * .9 * v, e[1] - e[2] * h * .9 * v], b = [e[0] - e[3] * h * .5 * v + e[2] * h * 1.1, e[1] + e[2] * h * .5 * v + e[3] * h * 1.1]; K.line(K.poly([a, b], true), K.al(K.shade(c, .85), .9), h * .36); K.line(K.poly([[a[0] - .5, a[1] - .6], [b[0] - .5, b[1] - .6]], true), K.al(K.lit(c, .6), .6), h * .2); }); };

// 軟鞭: plaited hide whip, coiled, stiff butt out to the lower left, cracker flying loose
def('exotic', '4:軟鞭', (g, K, o) => {
  const M = o.mat, G = o.g, c = ['#8a6644', '#96582c', '#7a3a26', '#6a2a28', '#5a2438'][G]; K.shadow(52, 92, 34, 5, .45);
  const coil = (a0, a1, r0, r1, x, y) => [...Array(13)].map((_, i) => { const t = i / 12, a = (a0 + (a1 - a0) * t) * RAD, r = r0 + (r1 - r0) * t; return [x + Math.sin(a) * r, y - Math.cos(a) * r * .84]; });
  const end = [[70, 24], [80, 12], [92, 14], [95, 26]]; braid(K, end, 4, 2.4, c); K.tuft(95, 26, 172, 14, 3, G ? M.cord : '#b8a074', { n: 18, spread: 26 });
  braid(K, coil(-150, 200, 18, 23, 56, 48), 5.6, 5, K.shade(c, .22)); braid(K, coil(200, 385, 27, 30, 56, 49), 6.4, 5.6, K.shade(c, .1)); braid(K, coil(-135, 210, 34, 36, 55, 50), 8.4, 6.6, c);
  // cord binding the coil, then the handle
  for (const x of [0, 4]) K.line(K.P(`M${74 + x} ${66 + x * .5} L${84 + x} ${82 - x * .3}`), M.cord, 2.6); const A = K.axis(6, 95, 40, 60); K.grip(A, 5, 42, 5.8, { kind: 'cross', c: G ? M.wrap : '#6a5238' }); K.collar(A, 40, 7.4, 8, M.trim, { n: 2 }); K.guard(A, 4, [[-5, 0], [-4, 6], [0, 8.4], [4, 7], [5, 0]], M.trim, { bevel: 2.4 }); if (G) K.stud(...A.p(3, 0), 3, M.gem);
}, { fit: .9, dx: -1, fx: [[84, 74, 12], [20, 24, 12]] });

// 九節鞭: handle, nine jointed steel rods and a dart, whirling once round with red flags at the dart
def('exotic', '5:九節鞭', (g, K, o) => {
  const M = o.mat, G = o.g, st = M.blade, red = G ? '#c8302a' : '#a0503e'; K.shadow(50, 94, 34, 4, .35);
  const J = [[33, 80], [48, 86], [66, 82], [78, 69], [80, 52], [71, 38], [55, 32], [40, 37], [33, 51], [46, 62]].map(e => [e[0], e[1]]);
  const D = K.axis(46, 62, 74, 6); // dart flies out of the spiral
  for (let i = 0; i < 8; i++) { const a = J[i], b = J[i + 1], A = K.axis(a[0], a[1], b[0], b[1]); K.bar(A, 3, A.len - 3, 3.4, 3.4, st, { w: t => .72 + .28 * Math.sin(Math.PI * t) }); K.collar(A, 2.4, 3.8, 2.6, M.trim); K.collar(A, A.len - 5, 3.8, 2.6, M.trim); }
  for (let i = 1; i < 9; i++) K.ring(J[i][0], J[i][1], 2.7, 2.7, 0, 1.9, M.trim[2]);
  { const A = K.axis(33, 51, 49, 56); K.bar(A, 3, A.len - 2, 3.4, 3.4, st); K.collar(A, 2.4, 3.8, 2.6, M.trim); }
  const q = D.p(6, 0); K.ribbon([q, [q[0] - 12, q[1] - 6], [q[0] - 22, q[1] - 24], [q[0] - 34, q[1] - 26]], t => 6 + 4 * t, red, { turns: 3 }); K.ribbon([q, [q[0] + 12, q[1] - 4], [q[0] + 20, q[1] - 16], [q[0] + 40, q[1] - 14]], t => 6 + 4 * t, K.shade(red, .14), { turns: 3, ph: 2 });
  const T = D.len, hw = u => { const t = (u - 14) / (T - 14); return t < .22 ? 3 + 6 * t / .22 : 9 * Math.pow(1 - (t - .22) / .78, .85); }; K.blade(D, { u0: 14, u1: T, w: 9, l: u => -hw(u), r: hw, fuller: [18, 38, 1], inlay: 0, glint: [.45] }); K.collar(D, 7, 4.8, 8, M.trim, { n: 2 }); K.ring(q[0] - 2, q[1] + 5, 3.4, 3.4, 0, 2.2, M.trim[2]);
  const A = K.axis(5, 95, 32, 81); K.grip(A, 3, A.len - 4, 4.6, { w: t => .9 + .3 * Math.sin(Math.PI * t) }); K.collar(A, A.len - 5, 5.4, 4.6, M.trim, { n: 2 }); K.ball(...A.p(2, 0), 4.6, M.trim[2], { gloss: 1 });
}, { fit: .95, dy: 1, fx: [[88, 30, 11], [16, 60, 12]] });

// 流星錘: two spiked melon heads on one chain, the near one large and falling
def('exotic', '6:流星錘', (g, K, o) => {
  const M = o.mat, G = o.g, st = K.ramp(['iron', 'dark', 'dark', 'steel', 'bright'][G]), gd = M.trim; K.shadow(56, 95, 30, 4, .5);
  const ball = (x, y, r, n) => { for (let i = 0; i < 12; i++) { const a = i * 30 + 14, s = Math.sin(a * RAD), d = -Math.cos(a * RAD); K.metal(K.poly([[x + s * r * .9 + d * r * .17, y + d * r * .9 - s * r * .17], [x + s * r * 1.32, y + d * r * 1.32], [x + s * r * .9 - d * r * .17, y + d * r * .9 + s * r * .17]]), st, { bevel: 1.2, matte: !G }); }
    K.ball(x, y, r, st[2], { gloss: G ? .95 : .4, in() { K.soft(x + r * .3, y + r * .5, r * .8, st[0], .6); g.lineWidth = r * .07; for (const t of [-.62, -.22, .22, .62]) { K.line(K.ell(x, y, Math.abs(t) * r * 1.08, r * 1.02), K.al(st[0], .55), r * .09); } K.line(K.P(`M${x - r} ${y - r * .1} Q${x} ${y + r * .36} ${x + r} ${y - r * .1}`), gd[0], r * .34); K.line(K.P(`M${x - r} ${y - r * .1} Q${x} ${y + r * .36} ${x + r} ${y - r * .1}`), gd[2], r * .26); K.line(K.P(`M${x - r} ${y - r * .17} Q${x} ${y + r * .29} ${x + r} ${y - r * .17}`), gd[4], r * .05); } });
    for (const e of [[-.46, -.5], [.02, -.62], [.5, -.46], [-.5, .56], [0, .7], [.48, .54]]) { const X = x + e[0] * r, Y = y + e[1] * r, s = r * .2; K.gem([[X - s, Y], [X, Y - s], [X + s, Y], [X, Y + s]], st[2], { table: 0, tx: e[0] * s, ty: e[1] * s }); } for (const t of [-.5, 0, .5]) K.stud(x + t * r, y + r * (.13 - t * t * .5) + .5, r * .11, G ? M.gem : '#5a4a44', gd); };
  chain(K, [[26, 32], [14, 46], [16, 66], [28, 74], [40, 62], [44, 44], [54, 34], [60, 38]], 21, 3.3, G ? st[3] : '#8a867e'); ball(30, 20, 12.4); K.ring(27, 35, 3.6, 3.6, 0, 2.4, gd[2]);
  ball(63, 64, 23.6); K.metal(K.P('M55 41 C56 36 64 35 67 39 L70 44 L56 46Z'), gd, { bevel: 2 }); K.ring(60, 35, 4, 4, 0, 2.6, gd[2]);
}, { fit: .95, fx: [[80, 24, 13], [18, 84, 11]] });

// 玉簫: white jade flute drawn out of its indigo brocade bag, silver bands, blowing notch toward the light
def('exotic', '7:玉簫', (g, K, o) => {
  const M = o.mat, G = o.g, A = K.axis(12, 90, 87, 11), T = A.len, j = ['#c4c8bc', '#d4ddd0', '#dfeae2', '#eaf2ea', '#f6fbf6'][G], bag = M.dye(o.els[0] ? K.mix('#28486e', M.cord, .35) : '#2c4a72'); K.shadow(50, 94, 32, 4, .4);
  K.jade(A.poly([[30, -6], [T - 2, -6.6], [T, -4], [T, 4], [T - 2, 6.6], [30, 6]]), j, { bevel: 3.4, in() { K.fill(A.poly([[20, 2], [T + 4, 2], [T + 4, 8], [20, 8]]), K.al(K.shade(j, .55), .4)); K.fill(A.poly([[20, -4.4], [T + 4, -4.6], [T + 4, -2.6], [20, -2.6]]), 'rgba(255,255,255,.8)'); } });
  for (const u of [58, 67, 76, 85, 96]) { const q = A.p(u, 0); K.fill(K.ell(q[0] + .5, q[1] + .6, 2.6, 2, A.ang), K.al('#ffffff', .9)); K.fill(K.ell(q[0], q[1], 2.5, 1.9, A.ang), '#26323a'); } const r = G >= 3 ? M.trim : 'silver'; for (const u of [50, 90, T - 8]) K.collar(A, u, 7.7, 4.4, r, { n: 2 }); const e = A.p(T, 0); K.solid(K.ell(e[0], e[1], 6.4, 3, A.ang), K.lit(j, .4), { bevel: 1 }); K.fill(K.ell(e[0], e[1], 4.2, 1.8, A.ang), '#1c2830'); K.fill(A.poly([[T - 5, -2], [T + 1.6, -3], [T + 1.6, 3], [T - 5, 2]]), '#1c2830');
  // bag with gathered mouth
  K.cloth(A.blob([[-2, 0], [2, -10], [20, -11.6], [34, -8.6], [42, -13], [46, -8], [44, 0], [46, 8], [42, 13], [34, 8.6], [20, 11.6], [2, 10]]), bag, { brocade: ['wave', G >= 3 ? M.trim[3] : K.lit(bag, .6), 9, .6], silk: .6, folds: [A.p(43, -7).concat(A.p(34, -4), A.p(20, -7), 3), A.p(43, 5).concat(A.p(34, 2), A.p(18, 5), 3)] });
  const c0 = A.p(34, -9), c1 = A.p(34, 9), cm = A.p(32, 0), cd = o.els[0] ? '#e8d8a8' : '#d8b050'; K.line(K.blob([c0, cm, c1], true), K.shade(cd, .7), 4.6); K.rope([c0, cm, c1], 3, cd); const k = A.p(33, 10); K.knot(k[0] + 2, k[1] + 5, 5, cd); K.tassel(k[0] + 4, k[1] + 13, 16, 8, cd); K.tassel(k[0] - 4, k[1] + 11, 17, 8, K.shade(cd, .15)); if (G >= 2) K.stud(k[0] + 2, k[1] + 5, 2, M.gem, null, { rim: 0 });
}, { fit: .93, dy: -3, fx: [[80, 44, 13], [22, 52, 12]] });

// 碧玉簫: green jade grown like bamboo, root end thick and knotted, a leafy twig still on it
def('exotic', '8:碧玉簫', (g, K, o) => {
  const M = o.mat, G = o.g, A = K.axis(20, 92, 74, 5, -5), T = A.len, j = ['#5a8a68', '#4a9a6c', '#34a070', '#3cb884', '#56d8a4'][G]; K.shadow(46, 94, 28, 4, .4);
  const lf = (x, y, L) => { for (const e of L) K.leaf(x + (e[3] || 0), y + (e[4] || 0), e[0], e[1], e[2], K.shade(j, .12), { prof: 'lance', vein: 3, bend: 14, tip: K.lit(j, .35), fold: .8 }); }; const n = A.p(76, 5), b = [[n[0], n[1]], [n[0] + 10, n[1] - 1], [n[0] + 17, n[1] + 6]]; K.tube(b, 2.4, 1.2, K.shade(j, .3)); lf(b[2][0], b[2][1], [[170, 27, 9.6], [128, 25, 9.4], [88, 20, 8], [205, 20, 8, -6, -3]]); const m = A.p(98, -4); lf(m[0], m[1], [[-62, 22, 8.6], [-104, 22, 8.6]]);
  const N = [0, 9, 17, 26, 46, 72, 99, T], w0 = [12, 10.8, 9.4, 8, 7.2, 6.8, 6.6]; for (let i = 0; i < 7; i++) { const u = N[i], v = N[i + 1], w = w0[i]; K.jade(A.sym([[u, w * 1.08], [u + 1.6, w * .96], [(u + v) / 2, w * .9], [v - 1.4, w * .94], [v, w * 1.06]]), i % 2 ? j : K.lit(j, .1), { bevel: 3.4, in() { K.fill(A.poly([[u, w * .25], [v, w * .25], [v, w * 1.2], [u, w * 1.2]]), K.al(K.shade(j, .7), .42)); K.line(A.line([[u + 2, -w * .58], [v - 2, -w * .56]]), 'rgba(255,255,255,.75)', w * .2); } }); if (i) K.line(A.line([[u, -w * 1.1], [u + 1.6, 0], [u, w * 1.1]]), K.shade(j, .75), 1.3); }
  for (const e of [[3, -12, 200], [5, 11.4, 140], [12, -10.6, 215], [13, 9.6, 118], [1, 4, 170], [1, -5, 190]]) { const q = A.p(e[0], e[1]); K.ball(q[0], q[1], 2.3, K.shade(j, .2), { gloss: .8 }); }
  for (const u of [35, 53, 60, 66, 80, 87]) { const q = A.p(u, -.6); K.fill(K.ell(q[0] + .5, q[1] + .6, 2.5, 1.9, A.ang), K.lit(j, .85)); K.fill(K.ell(q[0], q[1], 2.4, 1.8, A.ang), '#0e2a20'); }
  const gd = M.trim; for (const u of [40, 92]) K.collar(A, u, 7.9, 4, gd, { n: 2 }); const e = A.p(T, 0); K.metal(K.ell(e[0], e[1], 7, 3.6, A.ang), gd, { bevel: 1.6 }); K.fill(K.ell(e[0], e[1], 4.6, 2, A.ang), '#0e2a20'); const q = A.p(42, 7); K.pendant(q[0], q[1], 26, { s: 1.1, sway: 3 });
}, { fit: .88, dx: 0, dy: 1, fx: [[26, 30, 14], [78, 78, 11]] });

// 拂塵: white horsehair thrown over to the left from a carved head, lacquered handle to the lower right
def('exotic', '9:拂塵', (g, K, o) => {
  const M = o.mat, G = o.g, c = ['#d8ccb4', '#e4dccb', '#ece8e0', '#f6f0e4', '#ffffff'][G], sh = '#8088a4', X = 57, Y = 27; K.shadow(50, 95, 34, 4, .4);
  const hair = (t, l, w, col) => { const x0 = X - 2 + t * 6, y0 = Y - 4 + t * 7, x1 = 12 + t * 24, y1 = -2 + t * 40, x2 = 6 + t * 40 + l * 3, y2 = 95 - Math.abs(t - .45) * 14 - l * 14, p = new Path2D(), dx = w * .5; p.moveTo(x0 - 1, y0 - 1); p.bezierCurveTo(x1 + 12 - dx, y1 - dx, x1 - 8 - dx, y1 + 26, x2, y2); p.bezierCurveTo(x1 - 8 + dx, y1 + 30, x1 + 12 + dx, y1 + 5 + dx, x0 + 1, y0 + 2); p.closePath(); K.fill(p, col); return p; };
  for (let i = 0; i < 12; i++) { const p = hair(i / 11, 0, 10, K.mix(sh, c, .25)); K.line(p, K.mix(sh, '#4a4a68', .5), 1.2); } for (let i = 0; i < 74; i++) { const t = K.R(), k = K.R(); hair(t, K.R() * .8, K.rr(1.2, 3.4), k > .45 ? K.lit(c, .5) : K.mix(c, sh, K.rr(.1, .6 + t * .3))); } for (let i = 0; i < 12; i++) hair(.05 + i * .045, K.R() * .5, 1.5, '#ffffff');
  const A = K.axis(93, 93, X, Y), T = A.len; K.bar(A, 6, T - 12, 3.8, 4.2, ['#8a6844', '#7a3a24', '#5a2430', '#6c1f22', '#ece4d0'][G], { grain: G ? 'lacquer' : 'wood' }); K.guard(A, 5, [[-7, 0], [-5, 4], [-1, 5.6], [3, 4], [4, 0]], M.trim, { bevel: 2 }); for (const u of [22, 42]) K.collar(A, u, 5, 3.4, M.trim);
  // head: lotus cup turning into a cloud volute that holds the root of the hair
  K.collar(A, T - 22, 5.6, 7, M.trim, { n: 2 }); for (const s of [-1, 1]) K.leaf(...A.p(T - 14, s * 3), A.ang + s * 46, 13, 8.6, M.jade, { prof: 'lotus', vein: 0, edge: M.trim[3] }); K.metal(A.sym([[T - 16, 3], [T - 10, 7.6], [T - 2, 9], [T + 4, 6], [T + 7, 0]], 1), M.trim, { bevel: 2.6 }); K.stud(...A.p(T - 4, 0), 3.8, G ? M.gem : '#8a6a50', M.trim);
}, { fit: .95, dx: -1, fx: [[82, 30, 13], [58, 78, 12]] });

// 峨嵋刺: a pair of double-pointed spikes, each turning on the ring worn on the middle finger
def('exotic', '10:峨嵋刺', (g, K, o) => {
  const M = o.mat, G = o.g; K.shadow(50, 93, 32, 5, .35);
  const spike = (A, k) => { const T = A.len, m = T / 2, hw = u => { const d = Math.min(u, T - u); return d < 14 ? 6.6 * Math.pow(d / 14, .8) : d < 19 ? 6.6 - 3 * (d - 14) / 5 : 3.6 + 1.6 * (d - 19) / (m - 19); }, q = A.p(m, 0); K.ring(q[0] + 7.4, q[1] + 6.6, 9, 9.4, 0, 3.4, M.trim[2], 'back');
    K.blade(A, { u0: 0, u1: T, w: 6.6, l: u => -hw(u), r: hw, fuller: [[19, m - 12, .8, 0], [m + 12, T - 19, .8, 0]], inlay: 0, damask: 0, glint: [.12, .3, .9], ramp: k ? K.tint(M.blade, '#2a3048', .18) : M.blade });
    for (const s of [-1, 1]) K.collar(A, m + s * 11.6 - 2, 6, 4, M.trim, { n: 1 }); K.bar(A, m - 9, m + 9, 5.8, 5.8, M.cord, { in() { for (let u = m - 10; u < m + 10; u += 2.6) K.line(A.line([[u, -7], [u + 1.4, 7]]), K.al(K.shade(M.cord, .75), .8), .9); } }); K.ring(q[0] + 7.4, q[1] + 6.6, 9, 9.4, 0, 3.4, M.trim[2], 'front'); K.stud(q[0] - .6, q[1] - .6, 3.6, G ? M.gem : '#7a6a5a', M.trim); };
  spike(K.axis(5, 68, 73, 3), 1); spike(K.axis(24, 97, 96, 27), 0);
}, { fit: .96, fx: [[80, 80, 12], [18, 24, 12]] });

// 多情環: two rings that cannot be parted, gold through silver, wave teeth outside, a love knot where they meet
def('exotic', '11:多情環', (g, K, o) => {
  const M = o.mat, G = o.g, R = 25, a = K.ramp(['bronze', 'brass', 'gold', 'gold', 'gold'][G]), b = K.ramp(['iron', 'steel', 'silver', 'silver', 'silver'][G]), P = [36, 39], Q = [64, 61]; K.shadow(50, 94, 32, 4, .4);
  const teeth = (c, r, f) => { for (let i = 0; i < 9; i++) { const A0 = i * 40 + f, s = at => [c[0] + Math.sin(at[0] * RAD) * at[1], c[1] - Math.cos(at[0] * RAD) * at[1]]; K.metal(K.blob([s([A0 - 13, R]), s([A0 - 3, R + 7]), s([A0 + 12, R + 11.6]), s([A0 + 9, R + 5]), s([A0 + 13, R])]), r, { bevel: 1.6 }); } };
  teeth(Q, b, 10); teeth(P, a, 0);
  const ring = (c, r, a0, a1) => { hoop(g, K, arcPts(c[0], c[1], R, R, a0, a1, 0, a1 - a0 > 300 ? 44 : 18), 9.4, r, a1 - a0 === 360); }, orn = (c, r, col, L) => { for (const t of L) { const q = arcPts(c[0], c[1], R, R, t, t, 0, 1)[0]; K.metal(K.ell(q[0], q[1], 5.4, 5.4), r, { bevel: 1.6 }); K.ball(q[0], q[1], 3.1, col, { gloss: 1 }); } };
  ring(Q, b, 0, 360); ring(P, a, 0, 360); ring(Q, b, 226, 306); // gold over silver at one crossing, silver over gold at the other
  orn(P, a, G ? M.gem : '#8a4a34', [306, 350, 262]); orn(Q, b, G >= 2 ? '#3a8ad0' : '#6a7480', [82, 126, 170]);
  const cd = o.els[0] ? M.cord : '#c4302a'; K.knot(50, 50, 9, cd); for (const s of [-1, 1]) K.line(K.P(`M${50 + s * 2} 59 Q${50 + s * 5} 66 ${50 + s * 5} 72`), K.shade(cd, .4), 1.8); K.tassel(45, 71, 19, 7, cd); K.tassel(55, 71, 19, 7, K.shade(cd, .12));
}, { fit: .97, fx: [[82, 24, 13], [18, 80, 12]] });

// 離別鉤: a heavy blade that turns back on itself, back spur, crescent over the hand
def('exotic', '12:離別鉤', (g, K, o) => {
  const M = o.mat, G = o.g, r = K.ramp(M.blade); K.shadow(48, 94, 30, 4, .4);
  const A = K.axis(10, 94, 40, 52), C = [[34, 62], [46, 44], [52, 28], [62, 13], [79, 9], [90, 22], [86, 38], [73, 43]], w = t => t < .55 ? 13 : 13 * Math.pow(1 - (t - .55) / .45, .62), hk = K.strip(C, t => -w(t) * .5, t => w(t) * .5, 40);
  // spur off the back of the blade
  K.metal(K.P('M46 34 C36 34 26 28 22 16 C30 23 40 24 52 22Z'), r, { bevel: 2.4, matte: !G }); K.metal(hk, r, { bevel: 0, matte: !G }); K.clip(hk, () => { K.fill(K.strip(C, t => w(t) * .06, t => w(t) * .5, 40), K.lin(40, 60, 90, 20, 0, r[2], .3, r[4], .5, r[3], .7, r[2], .85, r[4], 1, r[3])); K.line(K.poly(K.offset(C, t => w(t) * .06, 40), true), K.al(r[0], .75), 1.2); K.line(K.poly(K.offset(C, t => -w(t) * .16, 40).slice(3, 30), true), K.al(r[0], .8), 1.8); K.line(K.poly(K.offset(C, t => -w(t) * .09, 40).slice(3, 30), true), K.al(r[4], .8), .7); if (G >= 3) K.beam(K.poly(K.offset(C, t => -w(t) * .16, 40).slice(3, 30), true), o.el.glow, 1); });
  K.line(K.poly(K.offset(C, t => w(t) * .44, 40), true), r[4], 1); K.line(hk, K.al(r[0], .85), 1); if (G >= 2) for (let i = 0; i < 3; i++) { const q = on(K, C, .12 + i * .13); K.scroll(q[0] - 2, q[1] + 3, 9 - i, 20 + i * 8, M.trim, 1.3, 1); }
  K.grip(A, 7, 37, 4.8); K.collar(A, 36, 6.6, 7, M.trim, { n: 2 }); K.collar(A, 5, 5.8, 3, M.trim);
  // crescent guard facing out from the fingers
  K.metal(K.P('M30 90 C46 92 58 78 56 56 C70 72 66 98 40 99Z'), r, { bevel: 2.6, matte: !G }); K.line(K.P('M58 60 C67 74 62 95 41 98'), r[4], 1); for (const u of [10, 33]) { const p = A.p(u, 4), q = u < 20 ? [36, 92] : [56, 64]; K.bar(K.axis(p[0], p[1], q[0], q[1]), 0, Math.hypot(q[0] - p[0], q[1] - p[1]), 2.2, 2.2, M.trim); } if (G) K.stud(...A.p(39.4, 0), 3, M.gem); K.metal(A.poly([[5, -4.6], [-7, 0], [5, 4.6]]), r, { bevel: 1.6 });
}, { fit: .93, dy: -1, fx: [[74, 28, 11], [20, 52, 12]] });

// 冰魄銀針: five needles standing in a lotus of ice, their tips smoking with cold
def('exotic', '13:冰魄銀針', (g, K, o) => {
  const M = o.mat, G = o.g, ic = '#8fdcf6', st = K.ramp(['#24406a', '#5a86b0', '#b4d4ea', '#eefaff', '#ffffff']); K.shadow(50, 93, 32, 5, .4); K.glow(50, 42, 42, '#7ccff4', .5);
  for (const e of [[50, 0, 72, 1.05], [43, -17, 68, 1], [57, 17, 68, 1], [38, -35, 57, .95], [62, 35, 57, .95]].reverse()) { const a = e[1] * RAD, A = K.axis(e[0] - Math.sin(a) * 4, 80, e[0] + Math.sin(a) * e[2], 80 - Math.cos(a) * e[2] * 1.02), T = A.len, w = 3.4 * e[3]; K.metal(A.poly([[0, -w * .7], [T * .5, -w], [T * .72, -w * .8], [T, 0], [T * .72, w * .8], [T * .5, w], [0, w * .7]]), st, { bevel: 1.4, a: 20 }); K.fill(A.poly([[4, .1], [T, 0], [T * .7, w * .7], [4, w * .6]]), K.al(st[1], .6)); K.line(A.line([[8, -w * .4], [T * .9, -.4]]), '#ffffff', 1.1); if (G >= 2) K.collar(A, T * .46, w * 1.3, 4, M.trim); const q = A.p(T, 0); K.front(() => K.soft(q[0], q[1], 7, '#e8fbff', .9)); }
  // ice lotus
  const pet = (x, y, a, l, w, k) => { const s = Math.sin(a * RAD), d = Math.cos(a * RAD), P = (u, v) => [x + u * d + v * s, y + u * s - v * d]; K.gem([P(-w * .4, 0), P(-w, l * .5), P(-w * .55, l * .8), P(0, l), P(w * .55, l * .8), P(w, l * .5), P(w * .4, 0)], K.mix(ic, '#3f8ed0', k), { table: .36, glow: '#ffffff' }); };
  for (const e of [[40, 88, -30, 34, 8, .35], [60, 88, 30, 34, 8, .35], [50, 86, 0, 34, 8.6, .3], [36, 90, -62, 32, 8, .15], [64, 90, 62, 32, 8, .15], [43, 91, -20, 26, 8, 0], [57, 91, 20, 26, 8, 0], [34, 92, -86, 26, 6.4, .2], [66, 92, 86, 26, 6.4, .2], [50, 93, 0, 21, 8, -.0]]) pet(...e.slice(0, 5), Math.max(0, e[5])); K.metal(K.P('M34 89 C44 93 56 93 66 89 L62 97 L38 97Z'), G >= 3 ? M.trim : 'silver', { bevel: 2 }); K.stud(50, 94, 2.6, M.gem);
}, { fit: .96, dy: 1, fx: [[82, 24, 12], [16, 28, 11]] });

// 透骨釘: three square-shanked nails with great faceted heads, driven down to the left
def('exotic', '14:透骨釘', (g, K, o) => {
  const M = o.mat, G = o.g, r = G ? K.tint('dark', '#6a4a4a', .12) : K.ramp('iron'), hot = G ? '#a82a22' : '#7a4430'; K.shadow(46, 93, 34, 5, .45);
  const nail = (x0, y0, x1, y1, s, k) => { const A = K.axis(x1, y1, x0, y0), T = A.len, w = 5.4 * s, q = K.tint(r, '#1a1420', k), H = T - 11 * s; // point → head
    const sh = A.poly([[0, 0], [16 * s, -w * .72], [H, -w], [H, w], [16 * s, w * .72]]); K.fill(sh, q[2]); K.fill(A.poly([[0, 0], [16 * s, -w * .72], [H, -w], [H, w * .15], [16 * s, 0]]), A.along(0, H, 0, q[4], .2, q[3], .45, q[2], .6, q[4], .75, q[3], 1, q[1])); K.fill(A.poly([[0, 0], [16 * s, 0], [H, w * .15], [H, w], [16 * s, w * .72]]), A.along(0, H, 0, q[2], .3, q[0], .7, q[1], 1, q[0])); K.line(A.line([[1, 0], [16 * s, 0], [H, w * .15]]), q[4], .9); K.fill(A.poly([[0, 0], [16 * s, -w * .72], [20 * s, 0], [16 * s, w * .72]]), K.al(hot, .5)); K.line(sh, K.al(q[0], .9), 1.1);
    if (G) K.collar(A, H - 9 * s, w * 1.16, 5 * s, M.trim); if (G >= 2) K.beam(A.line([[22 * s, -w * .4], [H - 12 * s, -w * .5]]), o.el.glow, .8);
    const hp = [[H, -w * 2.2], [H - 4 * s, 0], [H, w * 2.2], [H + 6 * s, w * 1.9], [H + 12 * s, 0], [H + 6 * s, -w * 1.9]].map(e => A.p(e[0], e[1])); K.gem(hp, q[2], { table: .34 }); };
  nail(92, 48, 34, 94, .98, .35); nail(46, 8, 6, 72, .98, .2); nail(82, 14, 17, 90, 1.3, 0);
}, { fit: .94, dy: 0, fx: [[72, 66, 12], [16, 28, 11]] });

// 袖箭: spring tube strapped along the forearm, plum-blossom muzzle, one short arrow just leaving
def('exotic', '15:袖箭', (g, K, o) => {
  const M = o.mat, G = o.g, A = K.axis(12, 86, 72, 34), T = A.len, tb = G ? ['dark', 'bronze', 'dark', 'dark', 'silver'][G] : 'iron'; K.shadow(46, 93, 34, 5, .4);
  // straps hang below the tube
  for (const u of [16, 46]) { const L = [A.p(u, -12), A.p(u + 1, 13), A.p(u + 4, 27), A.p(u + 14, 28), A.p(u + 15, 12)]; K.hem(L.slice(1), 7, M.leather, { pat: 'none' }); const q = A.p(u + 8, 28); buckle(K, o, q[0], q[1], 1); }
  const arrow = (v, u0, u1, s) => { K.bar({ p: (a, b) => A.p(a, b + v), poly: L => A.poly(L.map(e => [e[0], e[1] + v])), line: L => A.line(L.map(e => [e[0], e[1] + v])), across: (u, h, ...c) => A.across(u, h, ...c) }, u0, u1 - 12 * s, 1.7 * s, 1.7 * s, '#b08a58', {}); K.metal(A.poly([[u1, 0], [u1 - 13 * s, -5.4 * s], [u1 - 10 * s, -1.4 * s], [u1 - 15 * s, 0], [u1 - 10 * s, 1.4 * s], [u1 - 13 * s, 5.4 * s]].map(e => [e[0], e[1] + v])), M.blade, { bevel: 1.4, matte: !G }); K.line(A.line([[u1 - 1, v], [u1 - 12 * s, v]]), K.ramp(M.blade)[4], .9); };
  K.bar(A, 2, T, 10.6, 11.6, tb, { cap: .05, in(r) { for (const u of [30, 38]) K.line(A.line([[u, -12], [u - 1.6, 0], [u, 12]]), K.al(r[0], .8), 1.6); } }); for (const u of [4, 21, 53]) K.collar(A, u, 12.4, 8, M.trim, { n: 2 }); K.collar(A, T - 8, 13.6, 7, M.trim, { n: 1 });
  // sight and trigger along the lit edge
  K.metal(A.poly([[24, -10], [27, -17], [42, -17], [50, -12], [46, -9]]), M.trim, { bevel: 2 }); K.ball(...A.p(33, -14.6), 2.6, G ? M.gem : '#5a4a40', { gloss: 1 }); if (G >= 2) K.scroll(...A.p(36, 4), 13, 48, M.trim, 1.4);
  // muzzle: six bores
  const e = A.p(T, 0); K.metal(K.ell(e[0], e[1], 13.4, 7.6, A.ang), M.trim, { bevel: 2 }); K.fill(K.ell(e[0], e[1], 11, 5.8, A.ang), '#1a141c'); for (let i = 0; i < 5; i++) { const a = i * TAU / 5, q = A.p(T + Math.cos(a) * 3.2, Math.sin(a) * 7); K.line(K.ell(q[0], q[1], 2.6, 1.6, A.ang), M.trim[2], 1.1); }
  arrow(-6.4, T - 2, T + 15, .8); arrow(7, T - 2, T + 14, .8); arrow(0, T - 2, T + 36, 1.15);
}, { fit: .97, fx: [[84, 56, 11], [24, 40, 12]] });

// 紫金鈴: one great bell of purple bronze and two small ones hung from a cloud yoke
def('exotic', '16:紫金鈴', (g, K, o) => {
  const M = o.mat, G = o.g, gd = M.trim, pu = ['#6a5a6c', '#74507c', '#7a4a94', '#8a4aae', '#9c58cc'][G]; K.shadow(50, 94, 28, 5, .45);
  K.metal(K.ell(50, 85, 6, 6.6), gd, { bevel: 2 });
  const bell = (x, y, s, big) => { const p = [[y, 7 * s], [y + 5 * s, 13 * s], [y + 18 * s, 17 * s], [y + 34 * s, 20 * s], [y + 44 * s, 26 * s], [y + 48 * s, 28 * s]]; K.lathe(x, p, pu, { mat: 'metal', sq: .14, in() { for (const [f, w, h] of [[8, 14.4, 3], [36, 21.6, 3.6]]) { K.line(K.P(`M${x - w * s} ${y + f * s} Q${x} ${y + (f + 5) * s} ${x + w * s} ${y + f * s}`), gd[1], h * s * 1.4); K.line(K.P(`M${x - w * s} ${y + (f - .5) * s} Q${x} ${y + (f + 4.4) * s} ${x + w * s} ${y + (f - .5) * s}`), gd[3], h * s * .7); }
      if (big) { for (const f of [-1, 1]) { K.scroll(x + f * 3, y + 31, 15, f * 12, gd, 1.8, f); } for (const v of [-12, 12]) K.ball(x + v, y + 16, 2.1, gd[2], { gloss: 1 }); } } }); K.line(K.P(`M${x - 28 * s} ${y + 48 * s} Q${x} ${y + 56 * s} ${x + 28 * s} ${y + 48 * s}`), gd[1], 4.4 * s); K.line(K.P(`M${x - 28 * s} ${y + 47.4 * s} Q${x} ${y + 55 * s} ${x + 28 * s} ${y + 47.4 * s}`), gd[3], 2.2 * s); K.metal(K.ell(x, y, 7.6 * s, 3.8 * s), gd, { bevel: 1.4 }); };
  for (const s of [-1, 1]) { const X = 50 + s * 35; K.line(K.P(`M${X} 26 L${X} 42`), K.shade(M.cord, .4), 2.4); K.ball(X, 65, 2.8, gd[2], {}); bell(X, 42, .42); K.tassel(X, 66, 20, 7, M.cord); }
  K.metal(K.P('M50 9 C58 9 62 15 68 16 C76 17 82 12 88 15 C95 19 92 29 85 28 C81 27 81 23 84 21 C78 21 74 25 66 25 C58 25 54 23 50 23 C46 23 42 25 34 25 C26 25 22 21 16 21 C19 23 19 27 15 28 C8 29 5 19 12 15 C18 12 24 17 32 16 C38 15 42 9 50 9Z'), gd, { bevel: 2.6 }); K.ring(50, 7, 4.6, 4.6, 0, 2.6, gd[2]); K.stud(50, 16.6, 4, M.gem, gd); K.ring(50, 28, 4, 5, 0, 2.6, gd[2]); bell(50, 32, 1, 1);
  K.stud(50, 56, 4.6, M.gem, gd); if (G >= 3) K.glow(50, 60, 34, o.el.glow, .5);
}, { fit: .97, fx: [[80, 80, 10], [20, 82, 10]] });

// 神農藥鋤: iron hoe on a living branch, sprouts at the bend, a gourd and a ginseng root tied on
def('exotic', '17:神農藥鋤', (g, K, o) => {
  const M = o.mat, G = o.g, w = ['#8a6844', '#80542e', '#6e4628', '#5e3a26', '#7a5230'][G], lf = '#4aa050'; K.shadow(52, 95, 30, 4, .4);
  const H = [[88, 96], [76, 74], [70, 56], [60, 38], [54, 16]]; K.tube([[70, 56], [78, 48], [82, 38]], 5, 2.4, w, { n: 10 }); K.tube(H, 8.6, 7.6, w, { n: 30, w: t => 8.4 + 1.6 * Math.sin(t * 15) }); for (const f of [-2, .6, 2.6]) K.line(K.poly(K.offset(H, f, 26).slice(2, 22), true), K.al(f < 0 ? K.lit(w, .7) : K.shade(w, .7), .5), .8); K.ball(68.4, 55, 2.6, K.shade(w, .3), { gloss: .2 }); K.ball(79, 80, 2.2, K.shade(w, .35), { gloss: .2 });
  for (const e of [[82, 38, -14, 20, 10], [82, 40, 44, 18, 9], [81, 42, 92, 15, 8], [57, 24, 40, 15, 8]]) K.leaf(e[0], e[1], e[2], e[3], e[4], lf, { prof: 'ovate', vein: 4, bend: 16, tip: '#a8dc70' });
  for (const u of [.12, .2]) { const q = on(K, H, u); K.at(q[0], q[1], Math.atan2(q[2], -q[3]) / RAD, 1, () => K.metal(K.rrect(-5.4, -2, 10.8, 4, 1), M.trim, { bevel: 1.2 })); }
  // blade: socket on the head of the haft, broad bit curving down and back
  const bl = K.P('M60 12 C46 6 28 10 16 26 C10 36 6 50 6 62 L30 66 C31 52 34 42 42 34 C48 28 54 27 62 28Z'), r = K.ramp(M.blade); K.metal(bl, r, { bevel: 3, matte: !G }); K.clip(bl, () => { K.fill(K.P('M4 52 C14 50 24 52 34 58 L34 72 L2 70Z'), K.lin(6, 50, 30, 66, 0, r[3], .4, r[4], .7, r[3], 1, r[4])); K.line(K.P('M5 53 C14 51 24 53 33 58'), K.al(r[0], .6), 1); }); if (G) { K.relief(K.P('M52 17 C36 14 22 26 16 46'), M.trim, 1.6); K.leaf(38, 25, -112, 15, 7, M.trim[2], { vein: 3, bend: -20 }); K.leaf(30, 28, -170, 13, 6, M.trim[2], { vein: 3, bend: 20 }); }
  K.metal(K.P('M46 8 L66 8 L68 30 L48 32Z'), G ? M.trim : r, { bevel: 2.6, matte: !G }); K.stud(57, 19.6, 4.4, M.gem, M.trim); 
  // gourd and root
  K.line(K.P('M64 46 C54 48 50 52 47 57 M65 47 C62 54 63 60 62 63'), K.shade(M.cord, .3), 2); K.rope([[60, 42], [65, 46], [72, 47]], 3.4, M.cord);
  K.lathe(46, [[56, 2], [59, 3], [64, 7], [69, 6], [71, 5.4], [77, 11], [86, 11.6], [92, 6]], '#d89a3a', { gloss: 1 }); K.solid(K.rrect(43.4, 53, 5.2, 4.6, 1), w, { bevel: 1 }); K.line(K.P('M40.6 70.6 Q46 73 51.4 70.6'), '#b8342a', 2.6);
  K.tube([[63, 62], [64, 72], [62, 82]], 8, 4, '#d8b078', { n: 12 }); K.tube([[64, 72], [69, 80], [68, 90]], 4, 1, '#d8b078', { n: 8 }); K.tube([[62, 80], [58, 88], [60, 95]], 3.4, .8, '#d8b078', { n: 8 }); K.tube([[66, 67], [72, 70], [74, 76]], 2.6, .7, '#d8b078', { n: 8 });
}, { fit: .96, fx: [[28, 84, 11], [88, 60, 10]] });

/** Peacock train feather from (x, y): loose bronze-green barbs and the round eye. */
const plume = (g, K, x, y, a, len, s, G) => K.at(x, y, a, 1, () => { K.line(K.P(`M0 0 L0 ${-len}`), '#e8dca0', 1.4); g.lineCap = 'round'; for (const pass of [0, 1]) for (let i = 0; i < 15; i++) { const t = i / 14, Y = -len * (.3 + t * .62), l = (4 + 9.4 * Math.sin(Math.PI * Math.min(1, .16 + t * .74))) * s; for (const f of [-1, 1]) { g.strokeStyle = pass ? ['#5fc07a', '#b0c850', '#2f9a86'][i % 3] : '#123428'; g.lineWidth = pass ? 1.2 : 3; g.beginPath(); g.moveTo(0, Y); g.quadraticCurveTo(f * l * .7, Y - 1, f * l, Y - 8 * s); g.stroke(); } }
  const e = -len, q = (rx, ry, c, dy) => K.fill(K.ell(0, e + (dy || 0) * s, rx * s, ry * s), c); q(10.4, 12.6, '#143c2c'); q(9.4, 11.4, K.lin(-8, e - 10, 8, e + 10, 0, '#c8e070', .5, '#4fae5e', 1, '#1f6a4a')); q(7.2, 8.8, K.lin(-6, e - 7, 6, e + 7, 0, '#ffe08a', .5, '#d8903a', 1, '#8a4a1e'), .8); q(5.4, 6.4, K.lin(-4, e - 4, 4, e + 6, 0, '#8af0f0', .5, '#22a8c4', 1, '#126a94'), 1.6); K.fill(K.P(`M0 ${e - 1.4 * s} C${5 * s} ${e - 3.4 * s} ${4.4 * s} ${e + 6 * s} 0 ${e + 6.4 * s} C${-4.4 * s} ${e + 6 * s} ${-5 * s} ${e - 3.4 * s} 0 ${e - 1.4 * s}Z`), '#1c1a66'); K.fill(K.ell(-1.8 * s, e + .4 * s, 1.1 * s, .8 * s), '#dff4ff'); if (G >= 3) K.line(K.ell(0, e, 9.8 * s, 11.8 * s), '#ffe9a0', .9); });

// 孔雀翎: gold launcher tube bursting open into a train of peacock feathers
def('exotic', '18:孔雀翎', (g, K, o) => {
  const M = o.mat, G = o.g, gd = K.ramp(G >= 2 ? 'gold' : 'brass'); K.shadow(50, 95, 20, 4, .4);
  for (const e of [[-66, 47, .78], [66, 47, .78], [-44, 54, .9], [44, 54, .9], [-22, 58, .98], [22, 58, .98], [0, 60, 1.06]]) plume(g, K, 50 + e[0] * .06, 74, e[0], e[1], e[2], G);
  for (const a of [-58, 58, -36, 36, -14, 14]) K.leaf(50 + a * .1, 72, a, 21, 6.6, a % 4 ? '#1f7a8a' : '#2a9a74', { vein: 0, tip: '#a8e8a0' });
  K.lathe(50, [[68, 13.6], [71, 12], [74, 9.4], [88, 8.4], [92, 9.4], [96, 7]], gd[2], { mat: 'metal', in() { for (let i = 0; i < 4; i++) K.line(K.P(`M38 ${74 + i * 5} Q50 ${79 + i * 5} 62 ${74 + i * 5}`), gd[0], 1.1); } }); for (let i = -2; i <= 2; i++) K.leaf(50 + i * 4.6, 76, i * 22, 13, 6.4, gd[2], { prof: 'lotus', vein: 0, edge: gd[4] }); K.stud(50, 82, 4.4, M.gem, gd);
}, { fit: .87, dy: 2, fx: [[84, 80, 11], [16, 80, 11]] });

// 芭蕉扇: one whole plantain leaf, edges torn along the veins, on a bound stalk
def('exotic', '19:芭蕉扇', (g, K, o) => {
  const M = o.mat, G = o.g, c = ['#7a9a4a', '#5fa048', '#3f9c4c', '#34a254', '#38b468'][G], gd = M.trim; K.shadow(48, 95, 26, 4, .35);
  turn(g, K, 34, 1, () => {
    const p = K.P('M50 74 C42 75 33 70 27 60 L39 52 L23 53 C18 45 17 37 19 29 L37 26 L20 24 C24 10 37 -2 51 -5 C62 -4 72 4 77 14 L62 19 L79 19 C83 28 83 36 81 44 L63 43 L79 49 C74 64 62 74 50 74Z'); K.solid(p, c, { bevel: 6, hi: K.lit(c, .5), in() {
      K.fill(K.P('M50 80 L51 -8 L96 -8 L96 80Z'), K.al(K.shade(c, .7), .36)); for (let i = 0; i < 13; i++) { const y = 74 - i * 6; for (const f of [-1, 1]) { const e = K.P(`M50 ${y} Q${50 + f * 14} ${y - 4} ${50 + f * 36} ${y - 15 + i * .5}`); K.line(e, K.al(K.shade(c, .7), .5), i % 3 ? 1 : 2); g.translate(0, -1.4); K.line(e, K.al(K.lit(c, .7), f < 0 ? .6 : .35), .9); g.translate(0, 1.4); } } K.soft(35, 22, 20, '#f4ffb4', .4); } });
    K.line(p, G >= 3 ? gd[1] : K.shade(c, .4), 2.2); K.line(p, G >= 3 ? gd[3] : K.lit(c, .6), 1); K.solid(K.P('M46.4 80 L49.6 -3 L51.4 -3 L53.6 80Z'), G >= 3 ? '#f0dc90' : '#d8e8a0', { bevel: 1.6 });
    if (G >= 2) for (const f of [-1, 1]) for (const y of [56, 34]) { K.relief(K.P(`M${50 + f * 4} ${y} C${50 + f * 10} ${y - 9} ${50 + f * 20} ${y - 7} ${50 + f * 19} ${y - 1} C${50 + f * 18} ${y + 3} ${50 + f * 13} ${y + 1} ${50 + f * 15} ${y - 3}`), gd, 1.6); }
    const A = K.axis(50, 104, 50, 70); K.bar(A, 2, 28, 3.8, 4.6, M.wood, { grain: 'wood' }); K.grip(A, 5, 19, 4.8, { c: M.cord, kind: 'coil' }); K.metal(K.P('M41 72 C44 76 47 72 50 66 C53 72 56 76 59 72 C59 80 55 84 50 84 C45 84 41 80 41 72Z'), gd, { bevel: 2.4 }); K.stud(50, 77, 3.6, G ? M.gem : '#8a6a40', gd); K.stud(50, 102, 3, gd[2], gd);
  }, 47, 50);
  K.pendant(35, 84, 16, { s: .9, sway: 6 });
}, { fit: .88, dx: 0, dy: 0, fx: [[84, 72, 12], [17, 34, 12]] });

// 打神鞭: square rod of dark jujube wood in jointed sections, a golden seal alight on every face
def('exotic', '20:打神鞭', (g, K, o) => {
  const M = o.mat, G = o.g, wd = ['#6a4a34', '#5a3426', '#4a2422', '#3c1c22', '#341a2c'][G], gd = K.ramp(['bronze', 'brass', 'gold', 'gold', 'gold'][G]), gl = o.els[0] ? o.el.glow : '#ff5a2c', li = o.els[0] ? o.el.light : '#fff0b0', A = K.axis(9, 93, 90, 8), T = A.len, N = 7, u0 = 32, st = (T - 5 - u0) / N; K.shadow(48, 94, 32, 4, .4);
  for (let i = 0; i < N; i++) { const u = u0 + i * st, v = u + st - 1, w = 8.8 - i * .52, m = w * .18; // two faces of the square, the edge between them toward us
    K.fill(A.poly([[u, -w], [v, -w * .95], [v, m], [u, m]]), A.along(u, v, 0, K.lit(wd, .22), .3, K.lit(wd, .5), 1, wd)); K.fill(A.poly([[u, m], [v, m], [v, w * .95], [u, w]]), A.along(u, v, 0, K.shade(wd, .3), 1, K.shade(wd, .6))); K.line(A.line([[u, m], [v, m]]), K.lit(wd, .75), 1); K.line(A.poly([[u, -w], [v, -w * .95], [v, w * .95], [u, w]]), '#140a10', 1.1);
    const q = (a, b) => A.p(u + 3 + a * (st - 7), -w + 1.6 + b * (w - 1)), d = [K.poly([[.45, .55], [.45, .3], [.68, .3], [.68, .78], [.22, .78], [.22, .04], [.95, .04], [.95, 1], [0, 1]].map(e => q(...e)), true)]; for (const p of d) G > 1 ? K.beam(p, gl, .8) : K.line(p, G ? '#f0785a' : '#b8684a', .75); }
  for (let i = 0; i <= N; i++) { const w = 10 - i * .52, u = u0 + i * st - 2; K.metal(A.poly([[u, -w], [u + 3.6, -w], [u + 3.6, w], [u, w]]), gd, { bevel: 1.4 }); }
  K.metal(A.poly([[T - 7, -5.6], [T - 1, -6.4], [T + 4, 0], [T - 1, 6.4], [T - 7, 5.6]]), gd, { bevel: 2 }); K.grip(A, 7, 27, 4.6); K.guard(A, 28, [[-3, 0], [-3, 8], [-5, 13], [0, 15], [4, 12], [3, 7], [4, 0]], gd, { bevel: 2.6 }); K.guard(A, 4, [[-6, 0], [-4, 6], [1, 7], [4, 4], [4, 0]], gd, { bevel: 2.4 }); K.stud(...A.p(28.4, 0), 3.6, M.gem, gd); K.stud(...A.p(3, 0), 2.6, M.gem, gd); if (G >= 3) K.glow(58, 42, 34, gl, .5); if (G > 1) K.spark(...A.p(T + 1, 0), 9, li);
}, { fit: .95, fx: [[74, 52, 14], [30, 36, 13]] });

// 伏羲琴: seven-stringed qin seen along its length, waisted black lacquer, gold studs, jade pegs and tassels
def('exotic', '21:伏羲琴', (g, K, o) => {
  const M = o.mat, G = o.g, wd = ['#5a4030', '#54301e', '#4a2418', '#3c1a1c', '#33161f'][G], gd = K.ramp(G >= 2 ? 'gold' : 'brass'); K.shadow(50, 92, 36, 5, .45);
  turn(g, K, 43, 1.08, () => {
    const d = 'M36 -5 C40 -8 60 -8 64 -5 L65.6 14 C65.6 18 62 19 62 23 C62 27 66.4 27 66.4 32 L65 64 C65 68 61.6 68 61.6 72 C61.6 76 64.4 76 64.2 80 L62 102 C58 105 42 105 38 102 L35.8 80 C35.6 76 38.4 76 38.4 72 C38.4 68 35 68 35 64 L33.6 32 C33.6 27 38 27 38 23 C38 19 34.4 18 34.4 14Z', p = K.P(d);
    g.save(); g.translate(4.6, -.6); K.solid(p, K.shade(wd, .5), { bevel: 2 }); g.restore(); K.solid(p, wd, { bevel: 5, hi: K.lit(wd, .5), mat: 'wood', vert: 1, in() { K.fill(K.P('M36 -10 L45 -10 L42 110 L34 110Z'), 'rgba(255,214,170,.28)'); for (let i = 0; i < 12; i++) { const x = K.rr(36, 62), y = K.rr(0, 96); K.line(K.P(`M${x} ${y} L${x + K.rr(1, 5)} ${y + K.rr(-1, 1)}`), 'rgba(230,180,130,.3)', .5); } } }); K.line(p, K.al(gd[2], G >= 3 ? .95 : G ? .55 : .15), 1.2);
    // bridge at the head, dragon gum at the tail, inlay
    K.metal(K.P('M36.4 10 L63.6 10 L64 14 L36 14Z'), gd, { bevel: 1.2 }); K.metal(K.P('M39 96 L61 96 L60.6 100 L39.4 100Z'), gd, { bevel: 1.2 }); K.jade(K.P('M43 -4 C46 -6 54 -6 57 -4 L55 5 L45 5Z'), M.jade, { bevel: 2 });
    for (let i = 0; i < 13; i++) { const y = 20 + 74 * [0, .06, .12, .18, .27, .37, .5, .63, .73, .82, .88, .94, 1][i], r = i === 6 ? 1.7 : 1.15; K.fill(K.ell(60.4 - (y > 60 ? 1 : 0) - (y > 69 && y < 75 ? 1.2 : 0), y, r), G ? '#fff0c0' : '#c8b890'); }
    for (let i = 0; i < 7; i++) { const x = 39.6 + i * 2.95; K.line(K.poly([[x + .5, 12], [48 + (x - 48) * .84 + .5, 98]], true), 'rgba(10,4,8,.7)', 1); K.line(K.poly([[x, 12], [48 + (x - 48) * .84, 98]], true), G >= 3 ? K.lit(o.el.glow, .55) : '#efe6d0', .75); }
    K.stud(50, -9, 3, M.gem, gd);
  });
  // tuning pegs and tassels fall from the head
  for (let i = 0; i < 4; i++) { const x = 79 + i * 4.4, y = 27.5 + i * 3.6 - 1; K.ball(x, y, 2.4, M.jade, { gloss: 1 }); K.line(K.P(`M${x} ${y + 1} L${x} ${y + 7}`), K.shade(M.cord, .4), 1.4); K.tassel(x, y + 5, 21 - i * 3, 4.6, i % 2 ? K.shade(M.cord, .16) : M.cord); }
  if (G >= 2) K.front(() => { for (const e of [[30, 38, 1], [22, 30, .7]]) K.wisp([[e[0], e[1] + 14], [e[0] - 6, e[1]], [e[0] + 3, e[1] - 10], [e[0] - 3, e[1] - 22]], 4 * e[2], o.el.glow, .6, o.el.light, .4); });
}, { fit: .89, dx: -2, dy: 1, fx: [[26, 34, 13], [70, 76, 12]] });

// 玄陰離火雙儀扇: round feather fan, night feathers on the left, living flame on the right, one disc of both at the heart
defFixed('eq_wp_09', (g, K, o) => {
  const M = o.mat, gd = M.trim; K.shadow(50, 96, 18, 3, .35); K.glow(74, 34, 30, '#ff7a2a', .55); K.glow(26, 34, 30, '#7a4ad8', .55);
  const N = 13, L = [...Array(N)].map((_, i) => i).sort((a, b) => Math.abs(b - 6) - Math.abs(a - 6)); for (const i of L) { const a = (i - 6) * 15.4, yin = i < 6, s = Math.sin(a * RAD), d = Math.cos(a * RAD); K.leaf(50 + s * 12, 58 - d * 10, a, 46 - Math.abs(i - 6) * 1.1, 16, yin ? (i % 2 ? '#2c2450' : '#3c3070') : i === 6 ? '#8a2a4a' : i % 2 ? '#c8301c' : '#e8581e', { prof: t => Math.pow(Math.sin(Math.PI * Math.min(1, .1 + t * .86)), .55), vein: 7, va: .35, fold: .6, bend: (i - 6) * .8, tip: yin ? '#9a80f0' : '#ffd060', base: yin ? '#120e24' : '#6a1210', edge: yin ? '#6a58c0' : '#ff9a3a' }); K.line(K.poly([[50 + s * 16, 58 - d * 14], [50 + s * 48, 58 - d * 46]], true), yin ? '#c0b0ff' : '#ffeaa0', 1); }
  for (const i of [1, 3, 5, 7, 9, 11]) { const a = (i - 6) * 15.4, s = Math.sin(a * RAD), d = Math.cos(a * RAD), x = 50 + s * 42, y = 58 - d * 40; i < 6 ? (K.ball(x, y, 3.2, '#1a1438', { gloss: .6 }), K.ball(x, y, 1.6, '#a8e070', { gloss: 1, line: 0 })) : (K.ball(x, y, 3.2, '#a81c14', { gloss: .6 }), K.ball(x, y, 1.6, '#ffe070', { gloss: 1, line: 0 })); }
  for (let i = 0; i < 9; i++) { const a = (i - 4) * 23; K.leaf(50, 59, a, 21, 9.4, i < 4 ? '#4a3c86' : '#e07a2a', { prof: 'lotus', vein: 0, edge: gd[3] }); }
  const A = K.axis(50, 98, 50, 60); K.bar(A, 2, 30, 3.8, 4.6, '#3a1624', { grain: 'lacquer' }); for (const u of [6, 17]) K.collar(A, u, 5.6, 3.4, gd); K.metal(K.P('M38 72 C40 78 46 78 50 84 C54 78 60 78 62 72Z'), gd, { bevel: 2 }); K.metal(K.ell(50, 60, 14.6), gd, { bevel: 2.4 }); taiji(g, K, 50, 60, 11, 180, '#241a48', '#ff8a3a'); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(46, 54.6, 5, 2.4, -.5, 0, TAU); g.fill(); K.line(K.ell(50, 60, 11.2), gd[0], 1);
}, { fit: .9, dy: 1, fx: [[82, 80, 11], [18, 80, 11]] });
