// 86-g6-gear-jewel-artifact.js — 裝備圖像：飾 21、法器 30 與固定裝備 eq_jw_01…03、eq_oh_06（docs/modules/gearicons.md）
// 玉珮與八卦羅盤沿用 86-g0s- 的範例。拂塵、避水珠、定風珠在兩類各有一件，這裡的構造刻意與另一件不同。
const XX = window.XX; if (!XX || !XX.gearIcons) return;
const { def, defFixed } = XX.gearIcons, TAU = Math.PI * 2, RAD = Math.PI / 180;
// Current picture: context g, kit K, options o, materials M, grade G, first element E0. Painting is synchronous, so plain module variables will do.
let g, K, o, M, G, E0;
const wrap = f => (ctx, kit, opt) => { g = ctx; K = kit; o = opt; M = o.mat; G = o.g; E0 = o.els[0]; f(); };
// Short names of the kit. Those that take a path also take its SVG string; a plain number for the options means bevel (ball: gloss).
const P = d => K.P(d), sh = (n, i) => (...a) => { if (typeof a[0] === 'string') a[0] = K.P(a[0]); if (i && typeof a[i] === 'number') a[i] = { bevel: a[i] }; return K[n](...a); };
const [metal, jade, solid, cloth] = ['metal', 'jade', 'solid', 'cloth'].map(n => sh(n, 2)), [line, fill, relief, engrave, clip] = ['line', 'fill', 'relief', 'engrave', 'clip'].map(n => sh(n));
const ball = (x, y, r, c, q) => K.ball(x, y, r, c, typeof q === 'number' ? { gloss: q } : q);
const [soft, tube, leaf, back, front, shadow, ramp, scroll, stud, al, poly, blob, wisp, lin, rad, ell, mix, lit, shade, rrect, lathe, ring, at, beam, gem, bar, collar, curve, rr, spark, glow, cloud, tassel, knot, lotus, bloom, rope, ribbon, meander] =
  'soft tube leaf back front shadow ramp scroll stud al poly blob wisp lin rad ell mix lit shade rrect lathe ring at beam gem bar collar curve rr spark glow cloud tassel knot lotus bloom rope ribbon meander'.split(' ').map(n => (...a) => K[n](...a));
const jw = (ref, f, q) => def('jewel', ref, wrap(f), q), af = (ref, f, q) => def('artifact', ref, wrap(f), q);

/** Heirlooms sit a little lower and smaller: the plate puts a crest on the middle of its upper edge. */
const HE = { fit: .9, dy: 5 };

// ===== shared parts =====
/** Point at angle a (degrees from up, clockwise) and radius r; sq = vertical squash. */
const pol = (x, y, r, a, sq) => [x + Math.sin(a * RAD) * r, y - Math.cos(a * RAD) * r * (sq || 1)];
const path = (d) => typeof d === 'string' ? P(d) : Array.isArray(d) ? blob(d, true) : d;
/** Silk cord. */
const cord = (d, c, w) => { const p = path(d); line(p, shade(c, .72), w * 1.45); line(p, c, w); line(p, al(lit(c, .6), .8), w * .32); };
/** Remove a hole and give it a dark lip. */
const cut = (p, c) => { g.save(); g.globalCompositeOperation = 'destination-out'; g.fill(p); g.restore(); if (c) line(p, c, .9); };
/** Ring-shaped path: outer ellipse, inner one shifted by dx, dy. */
const donut = (x, y, rx, ry, ix, iy, rot, dx, dy) => { const p = new Path2D(), a = (rot || 0) * RAD, m = Math.max(rx, ry); p.ellipse(x, y, rx, ry, a, 0, TAU); p.moveTo(x + (dx || 0) + Math.cos(a) * ix, y + (dy || 0) + Math.sin(a) * ix); p.ellipse(x + (dx || 0), y + (dy || 0), ix, iy, a, 0, TAU, true); p.b = rot ? [x - m, y - m, x + m, y + m] : [x - rx, y - ry, x + rx, y + ry]; return p; };
/** Bead, metal cap and tassel, straight down. */
const drop = (x, y, l, s, c) => { tassel(x, y + 4 * s, l, 8 * s, c || o.mat.cord); metal(rrect(x - 3 * s, y + 3 * s, 6 * s, 3.6 * s, 1), o.mat.trim, { bevel: 1, line: .7 }); ball(x, y, 3 * s, G >= 2 ? o.mat.gem : G ? '#c8a050' : '#8a7454', { gloss: .9, line: .8 }); };
/** Luminous sphere: deep rim, light inside toward the lower right, clear window highlight. fn paints inside. */
const orb = (x, y, r, c, l, fn) => {
  const p = ell(x, y, r); fill(p, rad(x + r * .2, y + r * .25, r * 1.35, 0, lit(l, .55), .28, mix(c, l, .6), .62, c, 1, shade(c, .66)));
  clip(p, () => { if (fn) { g.save(); fn(); g.restore(); } line(ell(x, y, r * .94), al(shade(c, .7), .5), r * .14); g.lineCap = 'round'; g.strokeStyle = al(lit(l, .7), .8); g.lineWidth = r * .09; g.beginPath(); g.arc(x, y, r * .84, .25, 1.4); g.stroke(); soft(x - r * .4, y - r * .45, r * .62, '#fff', .6, .8); });
  fill(ell(x - r * .42, y - r * .5, r * .22, r * .12, -38), '#fff'); fill(ell(x - r * .66, y - r * .14, r * .07, r * .1, 10), al('#fff', .8)); line(p, al(shade(c, .85), .8), 1.1);
};
/** Yin-yang disc. */
const taiji = (x, y, r, a, b, rot) => at(x, y, rot || 0, 1, () => { fill(ell(0, 0, r), a); fill(`M0 ${-r} C${r * 1.33} ${-r} ${r * 1.33} ${r} 0 ${r} C${-r * .66} ${r} ${-r * .66} 0 0 0 C${r * .66} 0 ${r * .66} ${-r} 0 ${-r}Z`, b); fill(ell(0, -r / 2, r * .16), b); fill(ell(0, r / 2, r * .16), a); });
/** Cash coin, face on or squashed, with a square hole. */
const coin = (x, y, r, rot, sq, m, plain) => at(x, y, rot, 1, () => { const R = ramp(m); g.scale(1, sq); fill(ell(r * .07, r * .13, r), R[0]); metal(ell(0, 0, r), R, { bevel: r * .16 }); line(ell(0, 0, r * .8), al(R[0], .65), r * .07); line(ell(-.2, -.3, r * .74), al(R[3], .7), r * .05); const h = r * .27; if (!plain) for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); for (const e of [[-.13, -.62, .26], [-.1, -.5, .2]]) { g.fillStyle = al(R[0], .7); g.fillRect(r * e[0], r * e[1], r * e[2], r * .06); } g.fillRect(-r * .03, -r * .64, r * .06, r * .24); g.restore(); } metal(rrect(-h * 1.3, -h * 1.3, h * 2.6, h * 2.6, .5), R, { bevel: r * .08, line: .6 }); fill(rrect(-h, -h, 2 * h, 2 * h, .2), '#1a1014'); });
/** Dragon head looking along +x, about 22 units long. skin(p) fills the skull, horn = colour of horns and mane. */
const dragon = (x, y, rot, s, skin, horn, eye, flip) => at(x, y, rot, 1, () => {
  g.scale(s * (flip || 1), s); for (const e of [[-6, 1, -98, 11], [-7, 4, -122, 9], [-4, 6, -150, 7]]) leaf(e[0], e[1], e[2], e[3], 4.4, shade(horn, .15), { vein: 0, bend: 24, line: .8 });
  leaf(-3, -5, -64, 13, 3.6, horn, { vein: 0, bend: 40, line: .9 }); skin(P('M-9 5 C-11 -3 -5 -8.4 1 -7 L5 -5 C8 -7.6 12.6 -6.6 12.4 -3 L11.4 -.8 L4.6 0 L5 1.6 L11 1.6 L10 4.8 C5 8 -3 9 -9 5Z'));
  leaf(.4, -5.6, -52, 15, 3.8, lit(horn, .1), { vein: 0, bend: 42, line: .9 }); ball(1.2, -3.2, 1.7, eye, { gloss: 1, line: .9 }); fill(ell(9.8, -4.4, .8), '#1a1014');
});
/** Beast mask in relief (獸面): brows, eyes, nose. */
const mask = (x, y, s, r, eye) => at(x, y, 0, s, () => { for (const f of [-1, 1]) { relief(blob([[f * 1.6, -3], [f * 5, -6.6], [f * 11, -6], [f * 14, -1], [f * 11, 2.4], [f * 9, .4]], true), r, 2); relief(blob([[f * 2, 7], [f * 7, 8.6], [f * 11.6, 5.4], [f * 10, 3.8]], true), r, 1.6); ball(f * 5.6, 0, 2.7, eye, { gloss: 1, line: 1 }); } relief('M0 -8 L0 5 M-2.8 5.4 L2.8 5.4', r, 2); });
/** One roof storey with upturned eaves. */
const roof = (x, y, w, h, r) => metal(`M${x - w * .56} ${y} L${x + w * .56} ${y} Q${x + w * .7} ${y + h * .75} ${x + w * 1.16} ${y + h * .42} L${x + w * .96} ${y + h * 1.1} Q${x} ${y + h * 1.5} ${x - w * .96} ${y + h * 1.1} L${x - w * 1.16} ${y + h * .42} Q${x - w * .7} ${y + h * .75} ${x - w * .56} ${y}Z`, r, { bevel: h * .22, line: .8 });
/** Boat-shaped ingot. */
const ingot = (x, y, s, rot, r) => at(x, y, rot, s, () => { metal('M-11 -5 C-8 -2 8 -2 11 -5 C11 2 7 6.4 0 6.4 C-7 6.4 -11 2 -11 -5Z', r, { bevel: 1.8, a: 70 }); metal(ell(0, -3, 5.6, 3.9), r, { bevel: 1.2, line: .7 }); });
/** Cinnabar sigil on a paper slip, 11 wide: three stars, two running strokes, a solid seal. Drawn at the slip's own origin. */
const sigil = (y, h) => { const c = '#b8281e'; for (const x of [-3.4, 0, 3.4]) fill(ell(x, y + (x ? 1.4 : 0), 1.3), c); for (const x of [-2.6, 2.6]) line(blob([[x, y + 5], [x + 1.8, y + 5 + h * .22], [x - 1.8, y + 5 + h * .45], [x, y + 4 + h * .66]], true), c, 1.5); fill(rrect(-3.6, y + 5 + h * .74, 7.2, h * .26, .8), c); };
/** Light rising out of a vessel, behind the picture. */
const rise = (x, y, w, h, c, a) => back(() => { for (const k of [1, .55]) fill(poly([[x - w * .5 * k, y], [x - w * .85 * k, y - h], [x + w * .85 * k, y - h], [x + w * .5 * k, y]]), lin(x, y, x, y - h, 0, al(c, a), 1, al(c, 0))); });
const pick = L => L[Math.min(G, L.length - 1)];

// =====================================================================================================
// 飾
// =====================================================================================================
// 平安符: yellow paper folded into a triangle, cinnabar sigil, red cord
jw('0:平安符', () => {
  const c = pick(['#c6ab70', '#e6bf52', '#f0c84c', '#f4cc48', '#fbe08a']), red = '#b8281e', T = [50, 25], L = [12, 79], R = [88, 79]; shadow(50, 92, 30, 4, .35);
  cord('M50 32 C24 22 34 3 50 5 C66 3 76 22 50 32', E0 ? M.cord : red, 2.6); solid(poly([[50, 26], [88, 81.6], [50, 84.6], [12, 81.6]]), shade(c, .45), 1);
  const f = (pts, k, q) => { solid(poly(pts), k > 0 ? lit(c, k) : shade(c, -k), Object.assign({ mat: 'paper', bevel: 2.2 }, q)); if (G) line(poly(pts.slice(0, 2), true), M.trim[3], G > 2 ? 2 : 1.3); };
  f([T, L, [50, 74], [61, 45]], .16); f([R, T, [44, 50], [38, 66]], -.12);
  f([L, R, [61, 45.6], [50, 40], [39, 45.6]], .05, { in() { line(blob([[50, 62], [53, 60], [51, 56], [45, 59], [47, 67], [56, 66], [58, 57], [50, 51], [41, 57], [41, 68], [50, 74], [60, 70]], true), red, 2.5); for (const s of [-1, 1]) line(`M${50 + s * 15} 58 L${50 + s * 20} 66 M${50 + s * 16} 71 L${50 + s * 27} 75`, red, 2.2); } });
  if (G >= 2) { metal(ell(50, 27, 5.4), M.trim, 1.4); ball(50, 27, 3.2, M.gem, 1); } else ball(50, 28, 3.6, red, .4); drop(50, 82, 9, .62, E0 ? M.cord : red);
}, { fx: [[80, 34, 14], [18, 50, 12]] });

// 銅錢串: a loop of cash threaded on a red cord
jw('1:銅錢串', () => {
  const c = E0 ? M.cord : '#c0342a', m = ramp(['bronze', 'brass', 'silver', 'gold', 'gold'][G]), C = curve([[31, 27], [19, 45], [27, 66], [50, 77], [73, 66], [81, 45], [69, 27]], 6); shadow(50, 95, 26, 4, .4);
  for (const s of [-1, 1]) { cord([[50, 13], [50 + s * 14, 14], [50 + s * 19, 27]], c, 3); line(`M${50 + s * 3} 18 C${50 + s * 5} 28 ${50 + s * 3} 32 ${50 + s * 8} 40`, shade(c, .3), 2.2); }
  for (const i of [0, 6, 1, 5, 2, 4, 3]) coin(C[i][0], C[i][1], i === 3 ? 16 : 14, (i - 3) * -30, .95, m); cord(C.map(q => [q[0], q[1]]), c, 2.8);
  for (const i of [1, 3, 5]) coin(C[i][0], C[i][1], i === 3 ? 16 : 14, (i - 3) * -30, .95, m); for (const i of [1, 3, 5]) { const q = C[i], d = i === 3 ? 0 : i === 1 ? -1 : 1; cord([[q[0] - 4 * (d ? .3 : 1), q[1] - (d ? 4 : 0)], [q[0] + 4 * (d ? .3 : 1), q[1] + (d ? 4 : 0)]], c, 2.8); }
  knot(50, 13, 8.6, c); if (G >= 2) stud(50, 13, 3, M.gem); if (!G) for (const e of [[24, 62], [74, 46], [50, 82]]) soft(e[0], e[1], 7, '#3f8a6a', .5);
}, { fx: [[50, 48, 14], [16, 84, 10]] });

// 香囊: embroidered sachet in the shape of a four-lobed crab-apple flower, three tassels
jw('2:香囊', () => {
  const c = M.dye(pick(['#a8506a', '#b8405e', '#a83a72', '#a02a4a', '#e8dcd4'])), th = M.dye(pick(['#d8ccac', '#f0c878', '#f0d0dc', '#ffd868', '#d8586a'])), cd = M.cord, gr = M.dye('#5f9a6a'); shadow(50, 95, 22, 3, .35);
  const b = P('M50 26 C56 20 70 20 74 28 C88 28 95 40 89 49 C95 58 87 70 74 69 C69 77 56 77 50 72 C44 77 31 77 26 69 C13 70 5 58 11 49 C5 40 12 28 26 28 C30 20 44 20 50 26Z');
  cord('M50 24 C42 14 44 5 50 4 C56 5 58 14 50 24', cd, 2.4); for (const e of [[27, 71, .8], [73, 71, .8], [50, 75, .95]]) drop(e[0], e[1], 12 * e[2], e[2] * .92, cd);
  cloth(b, c, { bevel: 7, brocade: G ? ['cloud', lit(c, .5), 11, .3] : 0, folds: [[44, 26, 41, 34, 34, 38, 3], [56, 26, 60, 34, 67, 38, 3]] }); line(b, shade(M.trim[1], .3), 3.8); line(b, M.trim[2], 2.5); line(b, M.trim[3], .9);
  for (const s of [-1, 1]) { leaf(50 + s * 14, 60, s * 62, 17, 10, gr, { prof: 'ovate', vein: 3, bend: s * 20 }); relief(blob([[50 + s * 6, 64], [50 + s * 16, 67], [50 + s * 27, 62]], true), gr, 1.6); if (G >= 2) ball(50 + s * 27, 38, 2.6, '#f4efe4', 1); } lotus(50, 60, 21, th, { tip: mix(th, c, .45), base: lit(th, .4) });
  metal('M43 24 C45 19 55 19 57 24 L53 31 L47 31Z', M.trim, 1.4); if (G >= 2) stud(50, 25, 2, M.gem, 0, { rim: 0 });
}, { fx: [[86, 20, 12], [13, 80, 10]] });

// 長命鎖: cloud-shaped silver lock on a neck chain, three small bells
jw('3:長命鎖', () => {
  const m = ramp(['#8f8c88', 'silver', 'silver', 'gold', 'gold'][G]), m2 = G > 2 ? M.trim2 : ramp(G ? 'gold' : 'iron'); shadow(50, 95, 26, 4, .4);
  for (const s of [-1, 1]) { const L = curve([[50 + s * 30, 38], [50 + s * 39, 24], [50 + s * 30, 10], [50 + s * 6, 5]], 9); L.forEach((e, i) => i % 2 ? ring(e[0], e[1], 3.6, 2.4, s * (i * 16 + 60), 1.5, m[2]) : ball(e[0], e[1], 3.3, i % 4 ? M.gem : m[2], { gloss: 1, line: .8 })); }
  for (const x of [28, 50, 72]) { const y = x === 50 ? 80 : 75; line(`M${x} 64 L${x} ${y}`, m[1], 1.8); metal(ell(x, y + 6, 5.6), m, 1.6); line(`M${x - 4} ${y + 7} L${x + 4} ${y + 7}`, '#1a1418', 1.5); fill(ell(x, y + 9, 1.3), '#1a1418'); }
  const b = P('M50 37 C56 28 68 29 71 36 C85 32 94 45 87 56 C82 67 68 72 50 74 C32 72 18 67 13 56 C6 45 15 32 29 36 C32 29 44 28 50 37Z'); metal(b, m, 4);
  const i = P('M50 43 C56 36 64 38 67 43 C78 40 84 48 79 55 C74 62 64 66 50 67 C36 66 26 62 21 55 C16 48 22 40 33 43 C36 38 44 36 50 43Z'); fill(i, al(m[0], .55)); relief(i, m, 1.5);
  for (const s of [-1, 1]) { scroll(50 + s * 10, 62, 15, s * 52, m2, 1.9, s); scroll(50 + s * 12, 50, 9, s * 70, m2, 1.5, -s); }
  bloom(50, 53, 9.4, 6, ramp(m2)[2], { tilt: .95, vein: 0, eye: G >= 2 ? M.gem : '#a83a2c', er: .36 });
  const A = K.axis(20, 34, 80, 34); bar(A, 0, 60, 3.3, 3.3, m); for (const u of [-1, 57]) collar(A, u, 5, 4, m2); if (G >= 3) for (const x of [36, 64]) stud(x, 34, 2.2, M.gem);
}, { fx: [[84, 26, 12], [14, 70, 11]] });

// 手鐲: thick jade bangle in perspective with a hinged metal clasp
jw('4:手鐲', () => {
  const j = E0 ? mix(M.jade, M.gem, .25) : M.jade, X = 50, Y = 49, R = -20; shadow(52, 86, 34, 5, .45);
  jade(donut(X, Y, 41, 33, 28, 19, R, 0, -1), shade(j, .5)); jade(donut(X, Y + 3, 41, 33, 29, 21, R, .6, 1.8), j, { bevel: 6, in() { g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const a = rr(0, 6); g.strokeStyle = al(i % 2 ? '#2f7a5a' : '#fff', .3); g.lineWidth = rr(2, 4); g.beginPath(); g.ellipse(X, Y + 3, rr(32, 38), rr(24, 30), R * RAD, a, a + rr(.5, 1.1)); g.stroke(); } } });
  front(() => { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineCap = 'round'; g.lineWidth = 2.2; g.beginPath(); g.ellipse(X - .8, Y + 1, 37.4, 29, R * RAD, 3.5, 4.35); g.stroke(); });
  const E = (a, r, dy) => { const c = Math.cos(a), s = Math.sin(a), t = R * RAD; return [X + c * r[0] * Math.cos(t) - s * r[1] * Math.sin(t), Y + 3 + (dy || 0) + c * r[0] * Math.sin(t) + s * r[1] * Math.cos(t)]; };
  const sleeve = (a, w) => { const L = [], Q = []; for (let i = 0; i <= 6; i++) { const t = a - w + i / 6 * 2 * w; L.push(E(t, [42.2, 34.2])); Q.push(E(t, [28.2, 20], 1.4)); } metal(poly(L.concat(Q.reverse())), M.trim, 2.4); for (const s of [-1, 1]) relief(poly([E(a + s * w * .72, [41, 33]), E(a + s * w * .72, [29, 21], 1.4)], true), M.trim, 1.3); const q = E(a, [35.4, 27.4], .6); return q; };
  const q = sleeve(1.5, .3), t = sleeve(4.55, .17); stud(q[0], q[1], G >= 1 ? 4.4 : 3, G ? M.gem : '#8a5a3a'); if (G >= 3) { for (const a of [2.35, .62, 3.5, 5.6]) sleeve(a, .07); ball(t[0], t[1], 2.2, M.gem, 1); }
}, { fx: [[84, 24, 13], [16, 76, 12]] });

// 戒指: carved band, a large stone in a petal setting
jw('5:戒指', () => {
  const m = ramp(['copper', 'brass', 'silver', 'gold', 'gold'][G]); shadow(50, 93, 26, 4, .45);
  metal(donut(50, 62, 29, 30, 21, 22, 0, 2.6, -1), ramp(m).map(c => shade(c, .35))); metal(donut(48.6, 62, 28.6, 29.6, 21, 23, 0, 0, 0), m, 3);
  for (const s of [-1, 1]) { metal(s < 0 ? 'M22 52 C20 40 28 32 40 31 L44 41 C36 42 31 46 28 54Z' : 'M75 52 C78 40 70 32 60 31 L56 41 C62 42 67 46 70 54Z', m, 2); scroll(49 + s * 21, 49, 10, s * 24, G > 2 ? M.trim2 : m, 1.6, -s); }
  for (const a of [-78, 78, -52, 52, -26, 26, 0]) leaf(...pol(50, 36, 5, a, .6), 180 + a * 1.15, 14, 11, m[2], { prof: 'lotus', vein: 0, line: .8 });
  metal(ell(50, 26, 22, 16.6), m, 2); fill(ell(50, 26, 18.6, 13.4), '#1c1014'); const pts = [...Array(10)].map((_, i) => pol(50, 25.6, 18, i * 36 + 18, .74));
  G ? gem(pts, M.gem, { table: .52, tx: -1.4, ty: -1.6, glow: lit(M.gem, .5) }) : solid(ell(50, 25.6, 18, 13), '#8a4a34', { bevel: 6, gloss: .6, in() { for (let i = 0; i < 4; i++) line(ell(52, 28, 5 + i * 4, 3 + i * 3), al('#e0b890', .35), 1); } });
  for (const a of [-55, 55, -125, 125]) { const q = pol(50, 26, 19.6, a, .75); ball(q[0], q[1], 2.7, m[2], .9); } if (G >= 3) for (let i = 0; i < 9; i++) { const q = pol(48.6, 62, 25, 100 + i * 20, 1.04); ball(q[0], q[1], 1.6, i % 2 ? '#fff6e4' : M.gem, { gloss: 1, line: .6 }); }
  if (G) spark(43, 19, 6, '#fff');
}, { fx: [[84, 40, 13], [15, 44, 11]] });

// 耳璫: a pair of ear drops, hook, blossom, jade ring and long bead
jw('6:耳璫', () => {
  const m = ramp(['copper', 'silver', 'silver', 'gold', 'gold'][G]), j = M.jade; shadow(50, 95, 26, 3, .35);
  for (const [x, y] of [[30, 0], [71, 6]]) {
    line(`M${x} ${y + 21} C${x - 1} ${y + 13} ${x + 1} ${y + 5} ${x + 7} ${y + 4} C${x + 14} ${y + 4} ${x + 14} ${y + 13} ${x + 11} ${y + 18}`, m[0], 3.4); line(`M${x} ${y + 21} C${x - 1} ${y + 13} ${x + 1} ${y + 5} ${x + 7} ${y + 4} C${x + 14} ${y + 4} ${x + 14} ${y + 13} ${x + 11} ${y + 18}`, m[3], 1.7);
    bloom(x, y + 24, 8.6, 5, m[2], { vein: 0, tilt: 1, eye: M.gem, er: .4 }); jade(ell(x, y + 42, 11.6), j, 3); cut(ell(x, y + 42, 4.4), shade(j, .7)); if (G >= 1) { relief(ell(x, y + 42, 5.6), m, 1.2); } if (G >= 3) relief(ell(x, y + 42, 11), m, 1.4); metal(rrect(x - 2, y + 30, 4, 6, 1), m, { bevel: 1, line: .7 });
    for (const s of [-1, 1]) { line(`M${x + s * 8} ${y + 50} L${x + s * 9} ${y + 64}`, m[1], 1.3); ball(x + s * 9, y + 65, 2.8, G >= 2 ? M.gem : m[2], 1); }
    metal(`M${x - 4} ${y + 53} L${x + 4} ${y + 53} L${x + 5.4} ${y + 60} L${x - 5.4} ${y + 60}Z`, m, 1.2); jade(`M${x} ${y + 57} C${x + 5} ${y + 63} ${x + 8} ${y + 71} ${x + 7} ${y + 78} C${x + 6} ${y + 86} ${x - 6} ${y + 86} ${x - 7} ${y + 78} C${x - 8} ${y + 71} ${x - 5} ${y + 63} ${x} ${y + 57}Z`, mix(j, M.gem, .5), 3); metal(`M${x - 4.6} ${y + 58} L${x + 4.6} ${y + 58} L${x + 2} ${y + 64} L${x} ${y + 61} L${x - 2} ${y + 64}Z`, m, { bevel: .8, line: .7 });
  }
}, { fx: [[86, 26, 11], [14, 60, 10]] });

// 念珠: long wooden rosary, two rounds gathered in a counting bead, tassel
jw('7:念珠', () => {
  const c = pick(['#80603e', '#7a3c22', '#5a2a26', '#4a1c20', '#c89a58']), cd = E0 ? M.cord : '#8a4a2a'; shadow(50, 95, 22, 3, .4);
  const loop = (r, n, w, h, y) => { for (let i = 0; i < n; i++) { const t = (i + .5) / n * TAU, k = 1 - .62 * Math.pow((1 + Math.cos(t)) / 2, 2.4), x = 50 + Math.sin(t) * w * k, Y = y + Math.cos(t) * h; ball(x, Y, r, i % 7 === 3 ? (G >= 2 ? M.gem : lit(c, .3)) : c, { gloss: .5 + .1 * G, line: 1 }); } };
  loop(3.9, 21, 23, 22, 38); loop(5.2, 23, 40, 31, 35); lathe(50, [[60, 3], [64, 7], [70, 7.6], [75, 4], [78, 5]], G >= 3 ? M.trim[2] : shade(c, .1), { mat: G >= 3 ? 'metal' : '', gloss: .8 }); metal(rrect(44.4, 62.6, 11.2, 2.8, 1), M.trim, 1);
  drop(50, 79.6, 12, .9, cd);
}, { fx: [[84, 70, 13], [16, 74, 12]] });

// 佛珠: a wrist ring of large bodhi seeds, the front one carved as a lotus
jw('8:佛珠', () => {
  const c = pick(['#a88c60', '#d8c49a', '#e6d8b8', '#e0a848', '#f0c860']), L = []; for (let i = 0; i < 13; i++) { const q = pol(50, 44, 35, i * 360 / 13 + 180, .72); L.push([q[0], q[1], 7.2 + (q[1] - 18) * .068, i]); } L.sort((a, b) => a[1] - b[1]); shadow(50, 84, 38, 7, .45);
  for (const [x, y, r, i] of L.slice(0, -1)) ball(x, y, r, c, { gloss: .55 + .1 * G, sss: lit(c, .6), in() { for (let k = 0; k < 7; k++) fill(ell(x + rr(-r, r) * .85, y + rr(-r, r) * .85, .7), al(shade(c, .7), .75)); if (i % 3 === 1) { fill(ell(x + r * .15, y + r * .1, r * .34), al(shade(c, .6), .7)); } } });
  for (const i of [3, 10]) { const e = L.find(q => q[3] === i); metal(ell(e[0], e[1], e[2] * 1.02), M.trim, 2.4); ball(e[0], e[1], e[2] * .55, M.gem, 1); }
  lotus(50, 77, 17, lit(G >= 1 ? M.trim[2] : c, .08), { tip: G ? M.trim[3] : 0, heart: () => ball(50, 64, 10.4, G >= 2 ? M.gem : c, { gloss: 1, sss: '#fff4d0' }) }); if (G >= 3) glow(50, 44, 24, o.el.light, .8);
  drop(50, 84, 7, .6);
}, { fx: [[50, 40, 21], [20, 78, 12]], dy: 2 });

// 玉墜: one full drop of jade under a leaf cap, a dragon curl carved in the stone
jw('10:玉墜', () => {
  const j = E0 ? mix(M.jade, M.gem, .3) : M.jade, cd = E0 ? M.cord : '#b8322a'; shadow(50, 95, 20, 3, .4);
  cord('M50 22 C36 16 38 3 50 3 C62 3 64 16 50 22', cd, 2.4); knot(50, 19, 6, cd); glow(54, 66, 34, lit(j, .5), .1 + .1 * G);
  jade('M50 26 C57 40 78 50 78 68 C78 84 65 93 50 93 C35 93 22 84 22 68 C22 50 43 40 50 26Z', j, { bevel: 8, in() { const S = [[36, 82], [30, 68], [38, 54], [54, 52], [66, 62], [63, 76], [50, 80], [44, 71], [50, 65], [55, 69]]; line(blob(S, true), al(shade(j, .65), .5), 7); g.translate(-1, -1.2); line(blob(S, true), lit(j, .3), 4.6); line(blob(S, true), al('#fff', .5), 1.3); for (const e of [[33, 60, -60], [46, 51, -10], [62, 56, 40], [67, 70, 100], [36, 79, 200]]) leaf(e[0], e[1], e[2], 9, 4.4, lit(j, .25), { vein: 0, bend: 40, line: .7 }); } });
  fill(ell(35, 58, 3, 8, 28), al('#fff', .6));
  for (const a of [-46, 46, 0]) leaf(50, 26, 180 + a, a ? 19 : 22, 11, M.trim[2], { prof: 'ovate', vein: 3, bend: -a * .4, tip: M.trim[3] }); metal('M44 25 C44 20 56 20 56 25 L54 31 L46 31Z', M.trim, 1.4); if (G >= 2) stud(50, 32, 3, M.gem);
}, { fx: [[82, 38, 13], [17, 46, 12]] });

// 瓔珞: collar with swags of pearls, lotus medallion and drops
jw('11:瓔珞', () => {
  const m = ramp(['copper', 'brass', 'silver', 'gold', 'gold'][G]), pe = G ? '#f6efe2' : '#c8bca4', arc = [[14, 9], [15, 28], [30, 44], [50, 49], [70, 44], [85, 28], [86, 9]]; shadow(50, 95, 26, 3, .35);
  const hang = (x, y, s, c) => { line(`M${x} ${y} L${x} ${y + 7 * s}`, m[1], 1.4); jade(`M${x} ${y + 4 * s} C${x + 3 * s} ${y + 9 * s} ${x + 5.6 * s} ${y + 12 * s} ${x + 5 * s} ${y + 16 * s} C${x + 4 * s} ${y + 21 * s} ${x - 4 * s} ${y + 21 * s} ${x - 5 * s} ${y + 16 * s} C${x - 5.6 * s} ${y + 12 * s} ${x - 3 * s} ${y + 9 * s} ${x} ${y + 4 * s}Z`, c, 2); metal(ell(x, y + 5 * s, 2.7 * s), m, { bevel: .8, line: .7 }); };
  hang(16, 41, .82, M.gem); hang(84, 41, .82, M.gem); hang(31, 60, .95, M.jade); hang(69, 60, .95, M.jade);
  for (const s of [-1, 1]) { const X = v => 50 + s * v; K.beads([[X(38), 21], [X(38), 36], [X(27), 54], [X(19), 55], [X(12), 58]], 11, 2.5, pe); K.beads([[X(30), 40], [X(22), 62], [X(8), 70]], 9, 2.1, G ? M.gem : pe); }
  metal(K.strip(arc, -4.4, 4.4, 30), m, 2.4); relief(blob(arc, true), G > 2 ? M.trim2 : m, 1.6); for (const t of [[17, 27], [32, 43], [68, 43], [83, 27]]) stud(t[0], t[1], 3.5, G ? M.gem : '#8a5a3a', m); for (const x of [14, 86]) metal(ell(x, 9, 5), m, 1.6);
  hang(50, 70, 1.12, G ? M.gem : M.jade); bloom(50, 57, 17, 8, m[2], { rows: 2, tilt: .96, vein: 0, tip: m[3], eye: M.gem, er: .34 });
}, { fx: [[86, 74, 12], [14, 76, 11]] });

// 夜明珠: glowing pearl in an open clam
jw('12:夜明珠', () => {
  const l = E0 ? o.el.glow : '#aef4d8', sh = pick(['#a89a88', '#c4a890', '#b8a0b8', '#d8b098', '#ecdcd8']), H = [50, 72], N = 9, top = []; shadow(50, 93, 36, 5, .45);
  for (let i = 0; i <= N * 4; i++) { const a = -86 + 172 * i / (N * 4), r = 55 + 4 * Math.abs(Math.sin(i / 4 * Math.PI)) - Math.abs(a) * .13; top.push(pol(50, 72, r, a, 1.08)); } const S = poly([[43, 76], ...top, [57, 76]]);
  solid(S, sh, { bevel: 4, in() { fill(S, rad(50, 60, 60, 0, '#fffdf4', .3, '#f0e4ec', .55, '#c0dce4', .75, '#ecc8cc', .92, sh, 1, shade(sh, .4))); for (let i = 0; i <= N; i++) { const a = -86 + 172 * i / N; line(poly([H, pol(50, 72, 60, a, 1.08)], true), al(shade(sh, .6), .5), 1.5); line(poly([[50, 72], pol(50, 72, 60, a + 3, 1.08)], true), al('#fff', .5), 1); } } });
  solid('M8 62 C20 72 80 72 92 62 C90 82 70 93 50 93 C30 93 10 82 8 62Z', shade(sh, .16), { bevel: 5, in() { for (let i = -4; i <= 4; i++) line(`M${50 + i * 11} 62 Q${50 + i * 9} 82 ${50 + i * 3} 95`, al(shade(sh, .7), .5), 1.6); for (const y of [76, 84]) line(`M8 ${y - 8} Q50 ${y + 9} 92 ${y - 8}`, al(lit(sh, .6), .35), 1.2); } });
  fill(ell(50, 66, 36, 6.6), lin(14, 0, 86, 0, 0, '#d88a94', .5, '#f8dcd4', 1, '#a8606c')); soft(50, 64, 30, l, .8, .4);
  orb(50, 48, 19, mix('#e8f4ec', l, .35), '#fff'); front(() => { soft(50, 48, 36, l, .28 + .07 * G); }); glow(50, 44, 50, l, .22 + .12 * G); if (G) spark(43, 39, 9, '#fff'); if (G >= 3) line('M8.6 62.6 C20 72 80 72 91.4 62.6', M.trim[3], 1.6);
  if (G >= 2) stud(50, 87, 3, M.gem);
}, { fx: [[82, 22, 13], [18, 24, 12]] });

// 玲瓏塔墜: little openwork pagoda of jade hung on a cord, tassel below
jw('13:玲瓏塔墜', () => {
  const m = ramp(['bronze', 'brass', 'silver', 'gold', 'gold'][G]), j = E0 ? mix(M.jade, M.gem, .2) : M.jade, cd = M.cord, lt = G ? '#ffc850' : '#3a2a24'; shadow(50, 96, 16, 3, .35); cord('M50 16 C40 12 42 2 50 2 C58 2 60 12 50 16', cd, 2.2);
  drop(50, 85, 7, .8, cd); metal('M46.6 13 L53.4 13 L52 20 L48 20Z', m, 1); ball(50, 14, 3, M.gem, 1);
  for (let i = 0; i < 4; i++) { const y = 18.6 + i * 14.4, w = 11 + i * 4.2, b = y + 15.4; jade(`M${50 - w * .7} ${y + 3} L${50 + w * .7} ${y + 3} L${50 + w * .76} ${b} L${50 - w * .76} ${b}Z`, j, 1.6);
    for (const s of i ? i > 1 ? [-1, 0, 1] : [-.6, .6] : [0]) { const X = 50 + s * w * .47, r = w * .15 + .6; fill(`M${X - r} ${b - .6} L${X - r} ${b - 5} Q${X} ${b - 10} ${X + r} ${b - 5} L${X + r} ${b - .6}Z`, lin(0, b - 8, 0, b, 0, G ? '#fff2c0' : lt, 1, lt)); line(`M${X - r} ${b - .6} L${X - r} ${b - 5} Q${X} ${b - 10} ${X + r} ${b - 5} L${X + r} ${b - .6}`, shade(j, .75), .9); }
    roof(50, y, w, 5.4, m); if (i) for (const s of [-1, 1]) { line(`M${50 + s * w * 1.12} ${y + 3} L${50 + s * w * 1.12} ${y + 6}`, m[1], 1); ball(50 + s * w * 1.12, y + 7, 1.8, G >= 2 ? M.gem : m[2], { gloss: 1, line: .8 }); } }
  metal('M28 76 L72 76 L75 80.6 L25 80.6Z', m, 1.6); metal('M34 80.4 L66 80.4 L56 86 L44 86Z', m, 1.4); if (G >= 2) front(() => soft(50, 56, 26, lt, .08 + .06 * G));
}, { fx: [[82, 26, 12], [18, 38, 11]] });

// 辟火珠: the flames bend away from it; crimson pearl with a cool heart on a lotus seat
jw('14:辟火珠', () => {
  const a = E0 && !o.el.has('fire') ? o.el.a : '#e8481c', b = '#ffd060'; shadow(50, 94, 24, 4, .4);
  for (const [t, l, w] of [[0, 27, 13], [-32, 24, 13], [32, 24, 13], [-66, 24, 13], [66, 24, 13], [-100, 22, 12], [100, 22, 12]]) { const q = pol(50, 47, 25, t), s = t < 0 ? -1 : 1, f = (k, c, tip) => leaf(q[0], q[1], t * .72, l * k, w * k, c, { prof: 'ovate', vein: 0, bend: t ? -s * 46 : 14, base: lit(c, .25), tip, line: k === 1 ? .8 : 0, sheen: 0 }); f(1, a, shade(a, .28)); f(.62, mix(a, b, .75), a); }
  back(() => soft(50, 44, 48, a, .16 + .07 * G)); lotus(50, 85, 20, G ? M.trim[2] : '#8a6a50', { tip: M.trim[3] }); metal('M36 86 L64 86 L68 92 L32 92Z', M.trim, 1.6);
  fill(ell(50, 48, 23.6), '#fff6e0'); orb(50, 48, 22, '#a8141c', '#ff9a70', () => { soft(54, 54, 14, '#d8f6ff', .9); line(blob([[36, 58], [44, 50], [56, 60], [64, 48]], true), al('#ffe0b0', .5), 2); line(blob([[38, 44], [48, 38], [58, 44]], true), al('#ff8a60', .6), 1.6); }); if (G >= 2) spark(41, 36, 8, '#fff');
}, { fx: [[78, 22, 11], [22, 24, 10]] });

// 九龍玉佩: eight jade dragons wheel around the ninth, whose face looks out of the middle
jw('15:九龍玉佩', () => {
  const j = E0 ? mix(M.jade, M.gem, .16) : M.jade, X = 50, Y = 52, m = G ? M.trim : ramp('copper'); shadow(50, 96, 28, 3, .4); const skin = c => p => jade(p, c, 1.6);
  cord('M50 16 C44 10 45 2 50 2 C55 2 56 10 50 16', M.cord, 2.4); jade(ell(X, Y, 30), shade(j, .66), 3); for (let i = 0; i < 8; i++) cut(ell(...pol(X, Y, 25.6, i * 45 + 14), 3.4), shade(j, .8));
  for (let i = 0; i < 8; i++) { const a = i * 45, c = shade(lit(j, i % 2 ? 0 : .3), [0, .08, .18, .26, .28, .2, .08, 0][i]), q = pol(X, Y, 35, a + 14); tube([pol(X, Y, 18, a - 40), pol(X, Y, 23, a - 26), pol(X, Y, 31, a - 15), pol(X, Y, 35, a + 2), pol(X, Y, 33, a + 14)], 0, 0, c, { n: 16, w: t => 2.4 + 5.4 * Math.sin(Math.PI * Math.min(.62, t * .7)) }); dragon(q[0], q[1], a + 28, .74, skin(lit(c, .12)), G >= 2 ? m[2] : shade(j, .3), G ? M.gem : '#3a2a24'); }
  metal(donut(X, Y, 21, 21, 17, 17), m, 1.6); fill(ell(X, Y, 17), shade(j, .72)); jade('M50 38 C58 38 63 44 62 51 C61 58 57 60 56 65 C54 68 46 68 44 65 C43 60 39 58 38 51 C37 44 42 38 50 38Z', lit(j, .2), 3);
  for (const s of [-1, 1]) { leaf(50 + s * 5, 41, s * 34, 12, 3.6, G >= 2 ? m[3] : lit(j, .4), { vein: 0, bend: s * -40, line: .9 }); leaf(50 + s * 11, 52, s * 96, 9, 5, shade(j, .1), { vein: 0, bend: s * 40, line: .9 }); } mask(50, 50, .78, G >= 2 ? m : ramp(j), G ? M.gem : '#3a2a24'); line('M45 63 Q50 60 55 63', shade(j, .8), 1.5); if (G >= 3) for (let i = 0; i < 12; i++) ball(...pol(X, Y, 19, i * 30 + 15), 1.3, '#fff6e4', { gloss: 1, line: .6 });
}, { fx: [[88, 14, 10], [13, 88, 10]] });

// 五行靈珠串: five element orbs strung in a ring; their light crosses as a star
jw('16:五行靈珠串', () => {
  const X = 50, Y = 47, R = 31, E = [['#c8d0d8', '#fff'], ['#2f9a58', '#c8ffb0'], ['#2268c0', '#9ae0ff'], ['#d0341c', '#ffd070'], ['#b07a30', '#ffe6a0']], P = [...Array(5)].map((_, i) => pol(X, Y, R, i * 72)); shadow(50, 95, 26, 4, .4);
  back(() => { for (let i = 0; i < 5; i++) { const a = P[i], b = P[(i + 2) % 5], p = poly([a, b], true); g.globalAlpha = .35 + .16 * G; beam(p, mix(E[i][1], E[(i + 2) % 5][1], .5), .7 + .15 * G); } g.globalAlpha = 1; soft(X, Y, 26, o.el.light, .1 + .1 * G); });
  line(ell(X, Y, R), shade(M.cord, .4), 2); for (let i = 0; i < 5; i++) for (const t of [24, 36, 48]) { const q = pol(X, Y, R, i * 72 + t); ball(q[0], q[1], t === 36 ? 3.8 : 2.7, t === 36 ? M.trim[2] : G ? '#f2eadc' : '#a89878', 1); }
  E.forEach((e, i) => { const [x, y] = P[i], c = G ? e[0] : mix(K.sat(e[0], .6), '#6a6058', .3); for (const s of [-1, 1]) { const q = pol(X, Y, R, i * 72 + s * 20.5); metal(ell(q[0], q[1], 5, 2.6, i * 72 + 90), M.trim, { bevel: 1, line: .7 }); }
    orb(x, y, 11.6, c, G ? e[1] : lit(c, .3), () => { const w = al(e[1], .85); if (!i) { for (const a of [40, 160, 280]) leaf(x, y, a, 9, 4, e[1], { vein: 0, bend: 60, line: 0 }); } else if (i === 1) leaf(x - 4, y + 6, 30, 13, 7, '#9af07a', { prof: 'ovate', vein: 2, line: 0 }); else if (i === 2) for (const d of [-3, 1.4, 5.8]) line(blob([[x - 9, y + d], [x - 4, y + d - 2.6], [x, y + d], [x + 4, y + d + 2.4], [x + 9, y + d]], true), w, 1.6); else if (i === 3) K.flame(x, y + 8, 9, 15, '#ffb040'); else fill(poly([[x - 9, y + 7], [x - 3, y - 2], [x, y + 2], [x + 4, y - 5], [x + 10, y + 7]]), w); }); });
  drop(50, 82, 9, .8);
}, { fx: [[50, 47, 13], [16, 84, 9]] });

// 定風珠（飾）: heirloom pendant, golden talons closed on a pearl with the wind asleep inside
jw('17:定風珠', () => {
  const m = ramp(['iron', 'brass', 'silver', 'gold', 'gold'][G]), X = 50, Y = 61, l = o.el.glow; shadow(50, 96, 24, 3, .4); for (let i = 0; i < 2; i++) ring(50, 3 + i * 7, i ? 2.4 : 5, 5, 0, 2.2, m[2]);
  const claw = (q, w, k, b) => { const c = shade(m[2], k), a = q[3], e = q[4]; tube(q.slice(0, 4), w, w * .74, c, { n: 18 }); leaf(a[0], a[1], Math.atan2(e[0] - a[0], a[1] - e[1]) / RAD, Math.hypot(e[0] - a[0], e[1] - a[1]) * 1.1, w * 1.1, G >= 3 ? '#fff0c8' : lit(c, .4), { vein: 0, bend: b, line: 1.1 }); for (const n of [1, 2]) ball(q[n][0], q[n][1], w * .62, lit(c, .06), .8); };
  for (const s of [1, -1]) claw([[50 + s * 6, 24], [50 + s * 19, 33], [50 + s * 28, 48], [50 + s * 28, 64], [50 + s * 16, 85]], 8.4, s > 0 ? .4 : .16, s * 26);
  orb(X, Y, 25, mix('#17685e', l, .16), '#d8fff0', () => { for (let k = 0; k < 3; k++) { const L = []; for (let i = 0; i <= 22; i++) { const t = i / 22, a = k * 2.1 + t * 5.6, r = 24 * (1 - t * .9); L.push([X + 2 + Math.cos(a) * r, Y + 3 + Math.sin(a) * r * .8]); } const p = blob(L, true); line(p, al('#fff', .2), 6); line(p, al('#fff', .9), 1.9); } soft(X + 2, Y + 3, 8, '#fff', 1); });
  claw([[50, 26], [53, 34], [55, 40], [54, 46], [50, 62]], 8, 0, -8); metal('M35 32 C33 18 41 13 50 13 C59 13 67 18 65 32 C57 38 43 38 35 32Z', m, 3.4); clip('M37 31 C36 20 43 15.6 50 15.6 C57 15.6 64 20 63 31 C56 35 44 35 37 31Z', () => K.scales([36, 14, 64, 36], 6.4, m[2])); if (G >= 2) stud(50, 25, 4.2, M.gem, m);
}, { ...HE, fx: [[85, 32, 11], [14, 84, 10]] });

// 避水珠（飾）: heirloom brooch, two enamelled breakers stand back from the pearl
jw('18:避水珠', () => {
  const c = mix('#2c78b8', o.el.a || '#2f8fd0', .3), m = ramp(['iron', 'brass', 'silver', 'silver', 'gold'][G]); shadow(50, 94, 32, 5, .45);
  for (const s of [-1, 1]) { const X = v => 50 + s * v, w = (d, k, tr) => { const p = P(d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (q, x, y) => X(+x) + ' ' + y)); solid(p, shade(c, k), { bevel: 4, mat: 'jade' }); relief(p, m, 1.7); };
    w('M4 92 C28 92 46 76 44 52 C43 34 30 24 18 26 C8 28 6 38 14 42 C20 44 24 40 22 36 C30 38 34 46 32 56 C29 70 16 78 2 80Z', s > 0 ? .3 : .06); w('M2 93 C18 92 32 84 33 70 C33 62 27 58 22 61 C19 64 21 68 25 68 C23 76 14 81 0 82Z', s > 0 ? .1 : -.0);
    for (const e of [[17, 25, 3.2], [27, 26.6, 2.6], [36, 33, 2.4], [42, 42, 2], [22, 60, 2.2]]) ball(X(e[0]), e[1], e[2], '#f4fbff', 1); line(blob([[X(38), 50], [X(36), 66], [X(24), 80]], true), al('#c8f0ff', .75), 1.5); }
  orb(50, 53, 18.5, '#1f6ab8', '#b8f4ff', () => { fill('M30 62 C40 56 46 66 54 61 C60 57 66 62 70 60 L70 76 L30 76Z', al('#0c3a78', .55)); for (const y of [56, 62]) line(`M32 ${y} C40 ${y - 5} 46 ${y + 4} 54 ${y} C60 ${y - 4} 66 ${y} 70 ${y - 2}`, al('#d8fbff', .8), 1.4); }); metal('M36 84 C44 78 56 78 64 84 L58 94 L42 94Z', m, 2); stud(50, 87, 3.4, M.gem, m); if (G >= 2) spark(42, 43, 8, '#fff'); glow(50, 50, 30, o.el.glow, .3 + .1 * G);
}, { ...HE, fx: [[50, 17, 11], [14, 24, 8]] });

// 女媧石: broken-open sky-mending stone; dark rind, five colours banded round a molten heart
jw('19:女媧石', () => {
  const F = ['#ece4d4', '#e8b838', '#d84a30', '#8a48b8', '#2a78c8', '#2f9a6a'], l = E0 ? o.el.light : '#fff0b0', sc = (L, k, x, y) => L.map(q => [x + (q[0] - x) * k, y + (q[1] - y) * k]); shadow(50, 92, 34, 6, .5);
  const O = [[27, 20], [38, 7], [51, 13], [62, 5], [78, 17], [80, 32], [92, 45], [88, 66], [74, 74], [70, 88], [48, 94], [30, 86], [24, 74], [9, 66], [8, 46], [20, 38]], I = [[34, 24], [44, 17], [58, 20], [70, 26], [74, 40], [82, 50], [76, 63], [62, 68], [56, 80], [40, 78], [32, 66], [20, 58], [24, 42]], P0 = poly(O);
  solid(P0, G ? '#5c4c54' : '#6e655c', { mat: 'stone', bevel: 9 }); clip(P0, () => { for (const L of [[[27, 20], [34, 24], [44, 17], [51, 13]], [[80, 32], [74, 40], [92, 45]], [[74, 74], [62, 68], [70, 88]], [[9, 66], [20, 58], [24, 74]], [[30, 86], [40, 78], [48, 94]]]) line(poly(L, true), al('#140c18', .5), 1.3); });
  F.slice().reverse().forEach((c0, i) => { const k = 1 - i * .155, c = G ? c0 : mix(K.sat(c0, .5), '#7a7068', .35), q = sc(I, k, 50, 47).map((e, n) => [e[0] + Math.sin(n * 2.3 + i) * 1.4, e[1] + Math.cos(n * 1.7 + i * 2) * 1.4]), p = blob(q); fill(p, lin(24, 18, 76, 80, 0, lit(c, .5), .45, c, 1, shade(c, .42))); line(p, al(i ? lit(c, .7) : '#140c18', i ? .6 : .9), i ? .9 : 1.6); });
  const h = blob(sc(I, .14, 50, 47)); fill(h, G ? '#fff' : '#d8c8a0'); clip(blob(I), () => { soft(50, 47, 12 + G * 3, l, .3 + .14 * G); fill('M20 40 L46 12 L54 14 L22 56Z', al('#fff', .16)); });
  if (G) for (const L of [[[50, 47], [60, 34], [66, 30], [76, 18]], [[50, 47], [40, 58], [36, 72], [30, 84]], [[50, 47], [64, 54], [76, 56], [88, 62]]]) beam(poly(L, true), l, .45 + .2 * G);
  if (G >= 2) for (const [x, y, r, n] of [[91, 20, 4.6, 2], [9, 22, 4, 4], [90, 86, 4, 1], [14, 84, 3.4, 5]]) gem([[x - r, y], [x - r * .2, y - r], [x + r, y - r * .3], [x + r * .5, y + r]], F[n], { table: .3 });
}, { ...HE, fx: [[84, 78, 10], [15, 82, 9]] });

// 通靈寶玉: egg-sized jade like a rosy cloud, held by gold clouds on five-coloured cords
jw('20:通靈寶玉', () => {
  const m = ramp(['copper', 'brass', 'silver', 'gold', 'gold'][G]), S5 = ['#d8b038', '#3f9a58', '#e8e4dc', '#c8302a', '#3a5ab0'], c = pick(['#b8a090', '#e0b8a0', '#f0c0b0', '#f8c4b0', '#fdd8c4']); shadow(50, 95, 24, 3, .35);
  for (let i = 0; i < 5; i++) { const d = i - 2; cord(`M${50 + d * 1.4} 34 C${50 + d * 9} 24 ${50 + d * 15} 14 ${50 + d * 3} 5`, M.dye(S5[i]), 1.8); } knot(50, 13, 7.6, M.dye('#c8302a'));
  [18, 34, 50, 66, 82].forEach((x, i) => { const y = [62, 73, 77, 73, 62][i]; line(`M50 52 Q${(x + 50) / 2} ${y - 4} ${x} ${y}`, shade(M.dye(S5[i]), .3), 2); drop(x, y, 11, .68, M.dye(S5[i])); });
  const b = P('M14 50 C14 34 32 27 53 28 C74 29 87 38 86 50 C85 63 70 70 50 70 C30 70 14 64 14 50Z'), f = P('M8 50 C6 46 8 40 14 40 C16 28 32 24 38 25 C42 19 58 19 62 25 C74 25 86 32 87 41 C93 41 95 47 91 51 C92 61 80 70 66 72 C58 78 42 78 36 72 C22 70 10 62 8 50Z'); metal(f, m, 3);
  jade(b, c, { bevel: 7, in() { const T = ['#ffb48a', '#ff8a9a', '#ffe0a0', '#a8d8c0', '#c0a8e8']; T.forEach((t, i) => { const y = 34 + i * 7.4, p = blob([[12, y + 6], [30, y - 3], [48, y + 5], [66, y - 4], [90, y + 3]], true); line(p, al(t, .2 + .1 * G), 5.4); line(p, al('#fff', .4), 1); }); soft(58, 54, 22, '#fff6e6', .5 + .1 * G); } });
  fill(ell(33, 38, 11, 3.6, -14), al('#fff', .8)); for (const e of [[9, 50, -90], [91, 48, 90], [50, 22, 0], [50, 75, 180]]) stud(e[0], e[1], 3.4, G ? M.gem : '#7a5a48', m);
  if (G >= 2) glow(50, 50, 48, '#ffb0a0', .3 + .1 * G);
}, { ...HE, fx: [[88, 24, 12], [12, 26, 11]] });

// 平安玉珮: plain jade tablet carved with a vase (瓶 = 平), a branch in it
defFixed('eq_jw_01', wrap(() => {
  const j = mix(M.jade, '#d8e0c0', .4), cd = '#b04030'; shadow(50, 95, 18, 3, .4); cord('M50 22 C38 18 40 3 50 3 C60 3 62 18 50 22', cd, 2.4); knot(50, 15, 6, cd);
  jade('M30 26 Q40 26 43 21 L57 21 Q60 26 70 26 Q74 27 74 31 L74 76 Q74 80 70 81 Q60 81 57 85 L43 85 Q40 81 30 81 Q26 80 26 76 L26 31 Q26 27 30 26Z', j, 5); engrave(rrect(31, 32, 38, 43, 3), j, 1.5); cut(ell(50, 26, 2.2), shade(j, .7));
  lathe(50, [[48, 4.4], [51, 3], [55, 4], [61, 8.4], [67, 7.4], [72, 4.6]], lit(j, .22), .5); line('M50 48 C49 42 52 39 56 35 M50 46 C47 42 44 41 41 37', shade(j, .55), 1.7); for (const e of [[56, 35, 2.8], [41, 37, 2.6], [51, 38, 2.4], [60, 41, 2.2], [45, 43, 2]]) ball(e[0], e[1], e[2], '#d8a08a', .5);
  drop(50, 86, 6, .62, cd);
}), { fx: [[80, 28, 12]] });

// 清心玉墜: jade cicada, the creature that lives on dew
defFixed('eq_jw_02', wrap(() => {
  const j = mix(M.jade, '#a8dcec', .5), cd = '#3a6aa0'; shadow(50, 95, 20, 3, .4); cord('M50 22 C38 16 40 3 50 3 C60 3 62 16 50 22', cd, 2.4); ball(50, 14, 4, '#f2ead8', 1);
  jade('M50 40 C60 44 62 60 58 74 L50 90 L42 74 C38 60 40 44 50 40Z', shade(j, .2)); for (const y of [62, 68, 74, 80]) engrave(`M42 ${y} Q50 ${y + 4} 58 ${y}`, j, 1.2);
  for (const s of [-1, 1]) { const X = v => 50 + s * v, p = P(`M${X(3)} 42 C${X(20)} 40 ${X(33)} 58 ${X(27)} 91 C${X(16)} 86 ${X(6)} 66 ${X(3)} 42Z`); jade(p, shade(j, s > 0 ? .1 : 0), { bevel: 3, in() { for (const e of [[8, 24, 86], [14, 26, 80], [6, 17, 74]]) engrave(`M${X(4)} 44 Q${X(e[0] + 6)} 58 ${X(e[1])} ${e[2]}`, j, 1.1); } }); }
  jade('M31 34 C32 26 40 21 50 21 C60 21 68 26 69 34 C66 42 58 46 50 46 C42 46 34 42 31 34Z', j, 4); engrave('M38 40 Q50 32 62 40', j, 1.4); for (const x of [30.6, 69.4]) ball(x, 32, 5.2, M.gem, { gloss: 1, sss: '#d8f8ff' }); metal('M45 24 L55 24 L53 18 L47 18Z', M.trim, 1.2); glow(50, 60, 34, '#a8e4f8', .4);
}), { fx: [[82, 40, 13]] });
defFixed('eq_jw_03', { cat: 'jewel', base: '16:五行靈珠串', seed: 'eq_jw_03' });

// =====================================================================================================
// 法器
// =====================================================================================================
// 銅鏡: back of a bronze mirror, square around the knob, four beasts' scrolls, saw-tooth band, red cord through the knob
af('1:銅鏡', () => {
  const m = ramp(['bronze', 'bronze', 'silver', 'gold', 'gold'][G]), X = 47, Y = 45, cd = E0 ? M.cord : '#b8322a'; shadow(52, 91, 34, 5, .45);
  metal(ell(X + 3, Y + 4, 38), m.map(c => shade(c, .4)), 2); metal(ell(X, Y, 38), m, { bevel: 3, rot: -.05 }); fill(ell(X, Y, 31.5), lin(20, 18, 74, 74, 0, m[1], .5, mix(m[1], m[2], .5), 1, m[2])); line(ell(X, Y, 31.5), m[0], 1.4); line(ell(X + .7, Y + .9, 32.2), al(m[4], .8), .9);
  for (let i = 0; i < 28; i++) fill(poly([pol(X, Y, 31, i * 360 / 28 - 5), pol(X, Y, 26.4, i * 360 / 28), pol(X, Y, 31, i * 360 / 28 + 5)]), m[3]); relief(ell(X, Y, 25.4), m, 1.5);
  for (let i = 0; i < 4; i++) { const a = i * 90 + 45, b = pol(X, Y, 19.6, a - 45); for (const f of [-1, 1]) { const q = pol(X, Y, 14.6, a + f * 4); scroll(q[0], q[1], 11, a + f * 22, m, 1.7, f); } ball(b[0], b[1], 2.7, G >= 2 ? M.gem : m[2], 1); }
  at(X, Y, 45, 1, () => metal(rrect(-9.6, -9.6, 19.2, 19.2, 1), m, 2)); cord([[X + 5, Y + 1], [X + 20, Y + 9], [X + 28, Y + 24], [X + 31, Y + 34]], cd, 2.8); ball(X, Y, 7, m[2], .8); knot(X + 31, Y + 34, 4.6, cd); tassel(X + 31, Y + 38, 11, 8, cd);
  if (G < 2) { const n = G ? 5 : 12; for (let i = 0; i < n; i++) { const q = pol(X, Y, rr(8, 36), rr(0, 360)); soft(q[0], q[1], rr(3, 7), '#3f8f78', .55); } } if (G >= 3) relief(ell(X, Y, 35), M.trim2, 1.6);
}, { fx: [[84, 24, 12], [14, 82, 11]] });

// 陰陽鏡: hand mirror with a face split into a white and a red half; one side gives life, the other takes it
af('2:陰陽鏡', () => {
  const X = 50, Y = 36, R = 25, t = M.trim, dk = G >= 3 ? '#8a1420' : '#6a1c24'; shadow(50, 96, 18, 3, .4);
  const A = K.axis(50, 96, 50, 60); bar(A, 2, 34, 4.2, 5.4, M.wood, { grain: 'lacquer', w: v => .82 + .3 * Math.sin(v * 9) }); collar(A, 0, 6, 5, t, { n: 2 }); collar(A, 16, 5.8, 4, t); metal('M36 62 C42 58 58 58 64 62 C62 70 56 74 50 76 C44 74 38 70 36 62Z', t, 2); if (G) stud(50, 67, 3.2, M.gem, t);
  for (const s of [-1, 1]) { const c = s < 0 ? ramp(G ? 'silver' : 'iron') : ramp(G >= 1 ? 'gold' : 'copper'); for (let i = 0; i < 7; i++) { const a = s * (22 + i * 23), q = pol(X, Y, R + 3, a); leaf(q[0], q[1], a + (s < 0 ? -26 : 0), s < 0 ? 11 : 9.6, s < 0 ? 7 : 5.4, c[2], { prof: s < 0 ? 'lotus' : 'lance', vein: 0, bend: s < 0 ? 50 : 0, line: .9, tip: c[3] }); } clip(poly(s < 0 ? [[0, 0], [50, 0], [50, 80], [0, 80]] : [[50, 0], [100, 0], [100, 80], [50, 80]]), () => metal(ell(X, Y, R + 5), c, 2.4)); }
  taiji(X, Y, R, '#eef4f8', dk, 0); clip(ell(X, Y, R), () => { g.fillStyle = lin(28, 14, 72, 58, 0, 'rgba(255,255,255,.7)', .2, 'rgba(255,255,255,.1)', .34, 'rgba(200,220,240,.55)', .4, 'rgba(255,255,255,.12)', 1, 'rgba(20,10,30,.45)'); g.fillRect(20, 5, 60, 60); soft(50, 23.5, 9, '#ff5a3a', .5 + .1 * G); soft(50, 48.5, 10, '#bfe8ff', .3 + .1 * G); }); ball(50, 23.5, 4, '#ff6a48', 1); ball(50, 48.5, 4, '#fff', { gloss: 1, sss: '#9ad8ff' });
  line(ell(X, Y, R), al('#1a1014', .8), 1.4); line(ell(X + .5, Y + .6, R + 1), al('#fff', .5), .7);
}, { fx: [[84, 72, 12], [16, 74, 12]] });

// 乾坤袋: a full sack with a drawn neck, sky and stars coming out
af('3:乾坤袋', () => {
  const c = M.dye(pick(['#6a5a78', '#4a5a9a', '#34508a', '#3a3480', '#2c2a70'])), cd = G ? '#e0a83a' : '#a08050'; shadow(50, 90, 36, 6, .5);
  if (G) { back(() => { soft(50, 16, 30, '#8a7af0', .3 + .12 * G); wisp([[50, 30], [36, 18], [52, 8], [66, 14], [60, 24]], 9, '#9a8af8', .7, '#fff', .4); }); K.motes(2 + G * 2, '#d8d0ff', 30, 4, 70, 22); }
  cloth('M35 38 C28 30 20 24 24 15 C30 17 33 11 40 15 C45 9 54 9 58 14 C66 10 70 16 77 15 C80 24 72 30 65 38Z', c, { folds: [[34, 18, 38, 28, 44, 38, 4], [48, 14, 49, 26, 49, 38, 4], [66, 18, 60, 28, 55, 38, 4]] }); fill('M27 17 C36 12 62 11 74 17 C64 23 38 23 27 17Z', G ? '#1a1440' : '#241a20'); if (G) for (let i = 0; i < 8; i++) fill(ell(rr(34, 68), rr(15, 19.6), rr(.5, 1)), '#fff');
  const b = P('M36 36 C20 46 7 64 12 80 C16 92 34 91 50 91 C66 91 84 92 88 80 C93 64 80 46 64 36 C56 40 44 40 36 36Z');
  cloth(b, c, { bevel: 8, brocade: G ? ['cloud', G >= 2 ? M.trim[3] : lit(c, .5), 15, .4] : 0, folds: [[40, 40, 26, 54, 20, 74, 5], [46, 40, 38, 48, 33, 56, 4], [55, 40, 64, 50, 68, 58, 4], [61, 40, 76, 54, 80, 76, 5], [24, 88, 40, 82, 52, 90, 4]] });
  cord('M64 38 C76 40 82 48 80 58', cd, 2.6); cord('M62 39 C70 46 72 52 70 62', cd, 2.6); tassel(80, 57, 13, 7, cd); tassel(70, 61, 12, 7, cd); rope([[34, 37], [50, 41.6], [66, 37]], 5.6, cd); rope([[35, 33.6], [50, 38], [65, 33.6]], 4.4, cd);
  metal(ell(46, 66, 15.4), M.trim, 2); taiji(46, 66, 12.6, '#f0ead8', G ? '#1c1a30' : '#3a3030', 20); clip(ell(46, 66, 12.6), () => soft(41, 60, 9, '#fff', .4));
}, { fx: [[86, 32, 12], [13, 44, 11]] });

// 木魚: hollow wooden fish on a cushion, its mallet leaning behind
af('4:木魚', () => {
  const c = pick(['#8a6040', '#9a4a28', '#a8322a', '#a82426', '#7a2438']), t = G ? M.trim : ramp('#6a4a30'); shadow(50, 93, 38, 5, .5);
  const A = K.axis(58, 50, 86, 8); bar(A, 0, 44, 2, 2.4, M.wood, { grain: 'wood' }); ball(86, 11, 8, G >= 3 ? '#e8d0a0' : '#b88a58', .5); collar(A, 38, 3.4, 3, t);
  const cu = M.dye('#b87a2a'); cloth('M8 82 C10 72 90 72 92 82 C94 93 78 94 50 94 C22 94 6 93 8 82Z', cu, { bevel: 4, brocade: G ? ['lotus', '#ffe8a8', 9, .5] : 0 }); line('M9 83 C28 90 72 90 91 83', shade(cu, .55), 1.2);
  for (const e of [[78, 44, 62, 17], [80, 50, 96, 15], [76, 40, 26, 14]]) leaf(e[0], e[1], e[2], e[3], 10, shade(c, .12), { prof: 'ovate', vein: 4, bend: 20 });
  const b = P('M10 58 C10 38 28 24 50 25 C72 26 87 40 86 58 C85 74 70 82 48 82 C24 82 10 74 10 58Z'); solid(b, c, { mat: G ? '' : 'wood', bevel: 9, gloss: .3 + .16 * G, in() { clip('M46 20 C44 40 52 54 92 58 L92 20Z', () => K.scales([44, 22, 90, 60], 9.6, c, { la: .7 })); relief(blob([[45, 25], [46, 42], [60, 54], [86, 58]], true), t, 1.9); } });
  line('M13 64 C28 71 46 71 64 66', '#120a0c', 5.4); ball(66, 65.4, 4.4, '#120a0c', { gloss: 0, line: 0 }); line('M14 67.4 C28 74 46 74 63 69.6', al(lit(c, .7), .7), 1.2);
  metal(ell(29, 45, 8), t, 1.6); ball(29, 45, 5.6, G >= 2 ? M.gem : '#f0e4c8', 1); fill(ell(28, 45, 2.4), '#140c10'); relief(blob([[17, 40], [24, 33], [36, 34], [41, 39]], true), t, 1.8); scroll(20, 80, 9, 40, t, 1.4); g.globalAlpha = .7; fill(ell(40, 31.6, 9, 2.4, -8), '#fff'); g.globalAlpha = 1;
}, { fx: [[88, 30, 10], [12, 28, 12]] });

// 法鈴: Taoist hand bell, three-pronged handle, swung so that the clapper shows
af('5:法鈴', () => {
  const m = ramp(['bronze', 'brass', 'brass', 'gold', 'gold'][G]), cd = M.cord; shadow(44, 93, 30, 4, .4);
  at(50, 50, 24, 1, () => {
    metal('M-3 -20 L-3 -29 C-14 -29 -16 -38 -13 -50 L-9 -44 C-10 -37 -8 -34 -3 -34 L-3.4 -46 L0 -54 L3.4 -46 L3 -34 C8 -34 10 -37 9 -44 L13 -50 C16 -38 14 -29 3 -29 L3 -20Z', m, 1.6); stud(0, -31.6, 2.6, M.gem, m); lathe(0, [[-24, 3], [-18, 5], [-12, 3.4], [-7, 4.6]], G >= 2 ? M.jade : m[2], { mat: G >= 2 ? '' : 'metal', gloss: .6 });
    fill(ell(0, 36, 28, 8.6), '#170f12'); ball(6, 41, 5.6, m[1], .6);
    lathe(0, [[-9, 5], [-6, 13], [2, 17], [14, 19.4], [26, 23], [36, 29]], m[2], { mat: 'metal', sq: -.27, in() { for (const y of [-1, 25]) relief(`M-30 ${y} Q0 ${y + 8} 30 ${y}`, m, 1.7); for (const x of [-11, 9]) { scroll(x, 21, 13, 0, G > 2 ? M.trim2 : m, 1.9, x < 0 ? 1 : -1); } } }); line('M-29 36 Q0 20.6 29 36', m[0], 3.6); line('M-29 35.6 Q0 20.2 29 35.6', m[3], 2);
    stud(0, 10, 3.6, M.gem, m);
  }); cord('M62 26 C72 30 78 36 80 46', cd, 2.2); drop(80, 48, 13, .85, cd);
}, { fx: [[84, 24, 12], [16, 34, 13]] });

// 玉如意: S-curved sceptre, broad cloud head with two side curls, middle and end plaques
af('6:玉如意', () => {
  const j = E0 ? mix(M.jade, M.gem, .14) : M.jade, t = M.trim, cd = E0 ? M.cord : '#b8322a', S = [[10, 74], [18, 86], [33, 80], [42, 62], [54, 52], [66, 40]]; shadow(46, 94, 34, 4, .4);
  cord('M12 78 C5 82 6 88 11 90', cd, 1.8); tassel(28, 85, 8, 7, cd); tube(S, 0, 0, j, { n: 34, w: v => 11.4 - 3.4 * Math.sin(Math.PI * v) }); line(blob(S.map(q => [q[0] - 1.8, q[1] - 2.2]), true), al('#fff', .8), 1.4);
  const plq = (x, y, r, s) => at(x, y, r, s, () => { const p = P('M0 -8 C5 -9 9 -6 8 0 C9 6 5 9 0 8 C-5 9 -9 6 -8 0 C-9 -6 -5 -9 0 -8Z'); jade(p, lit(j, .1), 2); relief(p, t, 1.4); G ? stud(0, 0, 3, M.gem, t) : ball(0, 0, 2.4, shade(j, .2)); }); plq(42, 64, 35, 1.16); plq(15, 82, 20, .95);
  at(69, 31, 42, 1, () => { const h = P('M0 17 C-5 17 -8 13 -7 9 C-12 16 -28 13 -28 0 C-28 -8 -22 -11 -17 -9 C-18 -19 -9 -26 0 -26 C9 -26 18 -19 17 -9 C22 -11 28 -8 28 0 C28 13 12 16 7 9 C8 13 5 17 0 17Z'), c = G > 1 ? t : ramp(shade(j, .2)); g.save(); g.translate(1.6, 3); fill(h, shade(j, .6)); g.restore(); jade(h, j, 6); relief(h, t, G ? 1.9 : 1); for (const f of [-1, 1]) { relief(blob([[f * 6, 5], [f * 14, 7], [f * 22, 4], [f * 22, -3], [f * 16, -3], [f * 16, 1]], true), c, 2); relief(blob([[f * 12, -8], [f * 12, -16], [f * 5, -21], [0, -20]], true), c, 1.8); } bloom(0, -6, 9.4, 6, G >= 2 ? t[2] : lit(j, .2), { vein: 0, eye: M.gem, er: .4 }); });
}, { fx: [[86, 70, 12], [30, 30, 13]] });

// 聚寶盆: wide gold basin heaped with ingots, cash, pearls and coral
af('7:聚寶盆', () => {
  const m = ramp(['copper', 'brass', 'gold', 'gold', 'gold'][G]), gd = ramp(G ? 'gold' : 'brass'), sv = ramp('silver'); shadow(50, 94, 36, 5, .5); if (G >= 2) rise(50, 54, 62, 48, '#ffd870', .14 * G);
  metal(ell(50, 55, 43, 10), m.map(c => shade(c, .4)), 1); fill(ell(50, 56, 38, 8), '#2a140c');
  tube([[62, 50], [66, 34], [62, 22], [66, 12]], 5, 2.4, '#d8402e'); tube([[65, 36], [73, 29], [76, 20]], 3.8, 1.8, '#d8402e'); tube([[64, 26], [56, 20], [55, 13]], 3.4, 1.8, '#d8402e');
  coin(34, 34, 9, -20, .95, gd); ingot(49, 34, 1.05, 6, sv); coin(78, 45, 8, 24, .9, gd); ingot(22, 48, 1.1, -10, gd); ingot(66, 46, 1.2, 8, gd); ball(36, 45, 6, '#f6efe2', { gloss: 1, sss: '#ffd8e0' }); ingot(46, 51, 1.35, -4, gd); gem([[80, 50], [85, 45], [90, 50], [85, 57]], M.gem, { table: .5 }); ball(29, 55, 4.4, M.jade, 1); ball(63, 56, 4.6, '#f6efe2', 1); gem([[31, 26], [36, 20], [41, 25], [36, 31]], G ? '#3f8ae0' : '#6a8aa0', { table: .5 }); coin(75, 56, 6.6, 0, .6, gd);
  const b = P('M5 54 C12 64 30 66 50 66 C70 66 88 64 95 54 C97 58 95 62 91 64 C89 78 78 86 68 88 L66 94 L34 94 L32 88 C22 86 11 78 9 64 C5 62 3 58 5 54Z'); metal(b, m, { bevel: 3, a: 25, in() { relief('M4 62 C16 73 84 73 96 62', m, 1.8); for (const s of [-1, 1]) for (const q of [[13, 78, 13], [28, 74, 11]]) scroll(50 + s * q[0], q[1] + 8, q[2], s * 26, G > 2 ? M.trim2 : m, 1.8, s); } }); stud(50, 79, 5, M.gem, m); line('M32 88 L68 88', m[0], 1.4);
  if (G) { spark(43, 45, 6, '#fff0b0'); spark(70, 40, 5, '#fff0b0'); }
}, { fx: [[88, 24, 11], [13, 26, 11]] });

// 拂塵（法器）: held level, lotus socket at the end, a long flowing fall of hair (the exotic weapon is the one that whips)
af('8:拂塵', () => {
  const hc = pick(['#b8b0a0', '#dcd4c4', '#e8e8ea', '#f4ece0', '#f8f8f4']), A = K.axis(97, 11, 40, 25), N = 40; shadow(34, 96, 24, 3, .4);
  const hair = (t, e) => blob([[41 - t * 1.5, 20 + t * 9], [27 + t * 11, 23 + t * 11], [14 + t * 25, 40 + t * 6], [13 + t * 26, 58 + t * 3], [20 + t * 24, 74], [17 + t * 34 + e * .4, 86 + e * .4 - t * 6], [6 + t * 52 + e, 93 + e * .6 - t * 11]], true);
  for (let i = 0; i <= 12; i++) line(hair(i / 12, 0), shade(hc, .62), 4.6); for (let i = 0; i < N; i++) { const t = ((i * 17) % N) / (N - 1), v = .62 - t * 1.15 + rr(-.26, .26); line(hair(t, rr(-4, 4)), v > 0 ? lit(hc, Math.min(.9, v)) : shade(hc, Math.min(.5, -v * .8)), rr(.7, 2.1)); } line(hair(.2, 0), al('#fff', .8), 1.6);
  if (E0) { g.save(); g.globalCompositeOperation = 'source-atop'; fill(rrect(0, 60, 70, 40, 1), lin(0, 62, 0, 95, 0, al(o.el.a, 0), 1, al(o.el.a, .55))); g.restore(); }
  bar(A, 0, 50, 2.9, 3.4, G >= 3 ? M.jade : M.wood, { grain: 'lacquer' }); for (const u of [16, 34]) collar(A, u, 4, 3.4, M.trim); K.guard(A, -1, [[-4, 0], [-3, 4], [1, 5], [4, 3], [5, 0]], M.trim); cord('M94 14 C97 24 92 30 88 36', M.cord, 2); drop(88, 38, 13, .85);
  for (const [v, a, w] of [[-4, -44, 10], [4, 44, 10], [0, 0, 12], [-2, -22, 10], [2, 22, 10]]) { const q = A.p(45, v); leaf(q[0], q[1], A.ang + a, 18, w, M.trim[2], { prof: 'lotus', vein: 3, tip: M.trim[3], bend: -a * .5 }); } const q = A.p(48, 0); stud(q[0], q[1], 3.8, M.gem, M.trim);
}, { fx: [[72, 66, 14], [14, 18, 10]] });

// 照妖鏡: eight-lobed mirror under a horned guardian; something looks back out of the glass
af('9:照妖鏡', () => {
  const X = 50, Y = 58, m = M.trim, l = E0 ? o.el.glow : '#a8e8ff', lob = r => blob([...Array(32)].map((_, i) => pol(X, Y, r * (1 + .07 * Math.cos(i * Math.PI / 2)), i * 11.25))); shadow(50, 95, 28, 4, .45);
  for (const s of [-1, 1]) metal(s < 0 ? 'M34 82 L20 95 L32 95 L42 88Z' : 'M66 82 L80 95 L68 95 L58 88Z', m, 1.6); metal(lob(35.6), m, 3); for (let i = 0; i < 8; i++) ball(...pol(X, Y, 33, i * 45), 2.7, i % 2 ? '#f4ecdc' : G ? M.gem : '#8a5a3a', 1);
  const Q = ell(X, Y, 27); fill(Q, rad(X, Y + 2, 29, 0, '#fff', .42, mix('#d8f4ff', l, .5), .8, mix('#3a78a0', l, .3), 1, '#142c48')); clip(Q, () => { const d = '#180a26';
    for (const s of [-1, 1]) for (const [w, a] of [[7, .3], [3.6, 1]]) wisp([[X + s * 6, 48], [X + s * 17, 44], [X + s * 18, 34], [X + s * 9, 29]], w * 1.4, d, a, d, .2);
    for (const [k, a] of [[1.22, .25], [1.1, .4], [1, .96]]) at(X, 58, 0, k, () => fill('M0 -14 C9 -14 14 -8 13 0 C12 6 8 8 7 14 C5 19 -5 19 -7 14 C-8 8 -12 6 -13 0 C-14 -8 -9 -14 0 -14Z', al(d, a))); for (const x of [36, 43, 57, 64]) wisp([[x, 90], [x + 3, 80], [x - 2, 72], [50 + (x - 50) * .5, 64]], 9, d, .7, d, .3);
    for (const s of [-1, 1]) { soft(X + s * 6, 57, 7, '#ff3a1c', 1); fill(`M${X + s * 1.6} 59.6 Q${X + s * 6} 58 ${X + s * 12} 51.4 Q${X + s * 11} 60 ${X + s * 5} 61Z`, '#ffb040'); fill(ell(X + s * 6.4, 57.6, 1, 2.2), '#fff6d0'); }
    g.fillStyle = lin(28, 36, 60, 74, 0, 'rgba(255,255,255,.6)', .24, 'rgba(255,255,255,0)'); g.fillRect(20, 30, 60, 60); }); line(Q, m[0], 1.6); line(ell(X, Y, 28.2), m[3], .9);
  for (const s of [-1, 1]) { tube([[50 + s * 8, 17], [50 + s * 18, 14], [50 + s * 22, 5]], 5, 1.2, G >= 3 ? '#f4e4c0' : shade(m[2], .1), { n: 14 }); leaf(50 + s * 12, 22, s * 92, 11, 6, m[2], { vein: 2, bend: s * 20 }); } metal('M36 17 C38 9 62 9 64 17 C66 25 60 32 50 34 C40 32 34 25 36 17Z', m, 2.6); mask(50, 20.6, .84, m, G ? M.gem : '#2a1a18'); fill('M43 28 L45 31.4 L47 28.8 L50 32 L53 28.8 L55 31.4 L57 28Z', '#fff4e0'); if (G >= 2) back(() => soft(X, Y, 48, l, .3 + .08 * G));
}, { ...HE, fx: [[88, 26, 10], [13, 32, 10]] });

// 崑崙鏡: round mirror in a wreath of carved jade cloud, standing in a jade mountain base
af('10:崑崙鏡', () => {
  const m = M.trim, l = E0 ? o.el.glow : '#9ad8f0', j = mix(M.jade, '#78c0cc', .45), X = 50, Y = 41; shadow(50, 95, 36, 5, .45); glow(X, Y, 50, l, .16 + .1 * G);
  for (let i = 0; i < 9; i++) { const a = -140 + i * 35, q = pol(X, Y, 31, a); if (Math.abs(a) < 150) jade(blob([...Array(8)].map((_, k) => pol(q[0], q[1], 9.6 + 1.6 * Math.cos(k * Math.PI / 2 + i), k * 45))), shade(j, Math.max(0, a / 420)), 3); } metal(donut(X, Y, 32, 32, 24, 24), m, 1); jade(donut(X, Y, 34, 34, 25, 25), j, 3); for (let i = 0; i < 9; i++) { const a = -140 + i * 35, q = pol(X, Y, 31, a); scroll(...pol(X, Y, 27.6, a), 10, a, G > 1 ? m : ramp(shade(j, .3)), 1.7, i % 2 ? 1 : -1); }
  metal(donut(X, Y, 27, 27, 23.6, 23.6), m, 1.2); const Q = ell(X, Y, 23.6); fill(Q, lin(32, 18, 68, 64, 0, '#fbffff', .2, '#bfe0f0', .34, '#fff', .42, '#9ccae0', .7, mix('#3f7eaa', l, .3), 1, '#1f3c68')); clip(Q, () => { ball(58, 33, 6, '#fffbe8', { gloss: 0, line: 0 }); soft(58, 33, 15, '#fff', .7); for (const e of [[30, 38, 17], [52, 45, 19]]) line(`M${e[0]} ${e[1]} q8 -4 ${e[2]} 0`, al('#fff', .85), 2); line('M28 58 L40 50 L47 56 L56 48 L72 60', al('#eafcff', .7), 1.4); }); line(Q, al('#142030', .7), 1.2);
  const pk = (d, x, y, k) => { const p = P(d), c = shade(mix('#4a94a4', j, .45), k); jade(p, c, 2.4); clip(p, () => { fill(`M${x} ${y - 3} L${x + 30} ${y + 46} L${x + 4} 99 L${x + 3} ${y + 26} L${x - 3} ${y + 15}Z`, al('#16304a', .36)); fill(`M${x} ${y - 3} L${x + 10} ${y + 13} L${x + 5} ${y + 10} L${x + 2} ${y + 16} L${x - 3} ${y + 10} L${x - 6} ${y + 13} L${x - 10} ${y + 12}Z`, '#fbffff'); }); };
  pk('M6 92 L22 72 L30 78 L40 92Z', 22, 72, .1); pk('M58 92 L70 78 L79 70 L95 92Z', 79, 70, .24); pk('M24 94 L38 76 L50 63 L61 75 L77 94Z', 50, 63, 0); metal('M8 91 L92 91 L96 97 L4 97Z', m, 1.4);
}, { ...HE, fx: [[88, 14, 11], [12, 16, 11]] });

// 紫金紅葫蘆: lacquer-red gourd with gold vines, stopper off, drawing air into its mouth
af('11:紫金紅葫蘆', () => {
  const c = ['#8a4a34', '#a83424', '#a82438', '#b01c34', '#a8143c'][G], m = ramp(['copper', 'brass', 'gold', 'gold', 'gold'][G]), l = E0 ? o.el.glow : '#c88af8', cd = '#7a3aa8'; shadow(48, 94, 28, 5, .5);
  if (G >= 2) back(() => { for (const L of [[[88, 8], [76, 2], [62, 6], [58, 14], [57, 20]], [[92, 24], [84, 12], [70, 10], [62, 16], [57, 21]], [[34, 4], [44, 2], [54, 6], [57, 20]]]) wisp(L, 7, l, .8, '#fff', .3); });
  at(49, 54, 9, 1, () => {
    lathe(0, [[-32, 6], [-29, 5], [-25, 5.6], [-19, 12], [-10, 16], [-1, 12.6], [3, 9.6], [8, 14], [17, 24], [27, 25], [36, 16], [38, 12]], c, { gloss: .9, in() { g.fillStyle = lin(-26, 0, 26, 0, 0, al('#5a1c6a', .2), .5, al('#5a1c6a', 0), 1, al('#4a1070', .75)); g.fillRect(-30, -40, 60, 84); for (const s of [-1, 1]) { scroll(s * 3, 34, 19, s * 24, m, 1.8, s); scroll(s * 13, 18, 13, s * -10, m, 1.5, -s); scroll(s * 11, -4, 9, s * -30, m, 1.4, -s); } } });
    fill(ell(-9, -14, 2.4, 5, 24), al('#fff', .8)); fill(ell(-15, 17, 3, 7, 26), al('#fff', .75)); metal('M-11 -1 C-4 3 4 3 11 -1 L11 6 C4 10 -4 10 -11 6Z', m, 1.8); metal('M-7.6 -33 L7.6 -33 L6.4 -26 L-6.4 -26Z', m, 1.4); fill(ell(0, -33, 7.4, 2.4), m[3]); fill(ell(0, -33, 5.4, 1.6), '#1a0c14'); metal('M-13 36 C-4 41 4 41 13 36 L15 42 L-15 42Z', m, 1.4); stud(0, 4.4, 3.4, M.gem, m); if (G) bloom(0, 24, 8, 6, m[2], { vein: 0, eye: M.gem, er: .42 });
  });
  ribbon([[56, 57], [70, 54], [78, 62], [74, 74], [82, 84]], 6.4, cd, { edge: m[3] }); ribbon([[45, 56], [30, 50], [20, 57], [24, 68], [14, 78]], 6, cd, { edge: m[3], ph: 1.4 }); lathe(82, [[34, 3], [37, 5], [40, 4.4], [46, 3.4]], m[2], { mat: 'metal' });
}, { ...HE, fx: [[84, 24, 10], [17, 30, 11]] });

// 玉淨瓶: slender white vase on a lotus, one willow spray bowed with dew
af('12:玉淨瓶', () => {
  const c = mix(pick(['#b8b8a8', '#d4dccc', '#dceee4', '#e8f4ec', '#f4faf6']), E0 ? o.el.a : '#fff', .06), t = M.trim, gr = G ? '#5fae4a' : '#7a8a52'; shadow(46, 95, 24, 4, .45); glow(44, 60, 38, E0 ? o.el.light : '#d8fff0', .1 + .1 * G);
  const wil = (L, k) => { tube(L, 2.4, .8, shade('#7a6a3a', k), { n: 20 }); const C = curve(L, 13); for (let i = 3; i <= 13; i++) for (const s of [-1, 1]) { const a = C[i - 1], b = C[i], d = Math.atan2(b[0] - a[0], a[1] - b[1]) / RAD; leaf(b[0], b[1], d + s * 20, 15 - i * .3, 3.7, shade(i % 2 ? gr : lit(gr, .2), k), { vein: 1, bend: s * 14, line: .8 }); } }; wil([[44, 36], [38, 18], [27, 10], [16, 18], [11, 34]], .24); wil([[46, 36], [48, 16], [62, 5], [78, 12], [86, 30], [87, 48]], 0);
  lathe(45, [[32, 8.6], [35, 7], [40, 4.8], [49, 5], [56, 10], [64, 16.4], [72, 17], [80, 12], [86, 8]], c, { gloss: .9, in() { soft(54, 72, 14, lit(c, .9), .9); for (const s of [-1, 1]) scroll(45 + s * 1.6, 77, 13, s * 24, G >= 3 ? t : ramp(shade(c, .22)), 1.5, s); } }); fill(ell(45, 32, 8.4, 2.5), lit(c, .6)); fill(ell(45, 32.2, 6, 1.6), '#24342c'); for (const e of [[44, 6], [53, 7.4]]) metal(rrect(45 - e[1] * .9, e[0], e[1] * 1.8, 3, 1.2), t, 1); if (G >= 2) stud(45, 61, 2.8, M.gem, t);
  lotus(45, 94, 16, G >= 1 ? '#f0b8c4' : '#c8a8a0', { tip: '#e0607c', base: '#fff4ec', open: 1 });
  front(() => { for (const e of [[87, 57, 2.8], [80, 40, 2], [12, 43, 2.4], [67, 22, 1.7]]) ball(e[0], e[1], e[2], E0 ? lit(o.el.a, .3) : '#8ad0e8', { gloss: 1, line: .7, sss: '#fff' }); });
}, { ...HE, fx: [[72, 78, 13], [16, 66, 11]] });

// 捆仙繩: coiled golden rope, one end risen like a snake with a weighted knot
af('13:捆仙繩', () => {
  const c = pick(['#a08048', '#c89438', '#d8a83c', '#e8b03a', '#f4c04a']), e2 = E0 ? o.el.a : '#c8302a', w = 8, X = 46; shadow(48, 92, 38, 6, .5); if (G >= 2) back(() => { line(ell(X, 62, 42, 20), al(o.el.glow, .5), 2.4); soft(X, 62, 46, o.el.glow, .4); });
  const half = (y, rx, ry, a) => { const L = []; for (let i = 0; i <= 12; i++) { const t = (a + i * 15) * RAD; L.push([X + Math.cos(t) * rx, y + Math.sin(t) * ry]); } rope(L, w, c); };
  half(64, 32, 13, 180); half(56, 30, 12, 180); tube([[74, 58], [84, 46], [74, 34], [60, 30], [52, 20], [60, 9]], w * 1.1, w * .8, shade(c, .5), { n: 20 }); half(76, 34, 14, 0); half(68, 33, 13.4, 0); half(60, 32, 12.6, 0);
  rope([[62, 66], [78, 60], [86, 47], [77, 35], [62, 31], [52, 22], [58, 11]], w * .92, c); rope([[24, 66], [13, 74], [18, 86], [30, 90]], w * .8, c);
  for (const [x, y, r] of [[60, 9, 40], [32, 90, 108]]) at(x, y, r, 1, () => { tassel(0, -9, -9, 6, e2); metal('M-4.6 4 L-5.6 -4 C-5 -9 5 -9 5.6 -4 L4.6 4Z', M.trim, 1.4); ball(0, -9.4, 3.8, G ? M.gem : '#8a5a3a', 1); });
  for (const y of [68, 76]) { metal(`M39 ${y + 5} C41 ${y + 8} 51 ${y + 8} 53 ${y + 5} L53 ${y + 16} C50 ${y + 19} 42 ${y + 19} 39 ${y + 16}Z`, M.trim, 1.4); if (y > 70) break; } if (G >= 2) stud(46, 86, 3.4, M.gem, M.trim);
}, { ...HE, fx: [[20, 30, 13], [84, 78, 11]], auraAt: [48, 54] });

// 番天印: a falling mountain of a seal seen from below, its face alight
af('14:番天印', () => {
  const c = pick(['#6a6460', '#6a5a52', '#5a5668', '#5e4a48', '#54485e']), m = M.trim, l = '#ff5a24'; shadow(50, 97, 24, 3, .3);
  const pk = (pts, k) => { const p = poly(pts); solid(p, shade(c, k), { mat: 'stone', bevel: 2 }); return p; };
  pk([[14, 48], [22, 28], [30, 32], [40, 48]], .1); pk([[60, 48], [70, 26], [78, 32], [87, 48]], .35); pk([[24, 48], [37, 16], [42, 20], [50, 3], [58, 19], [64, 17], [77, 48]], .1); fill(poly([[50, 3], [58, 19], [64, 17], [77, 48], [53, 48], [48, 26]]), al('#140e1e', .42)); for (const L of [[[50, 5], [47, 26], [51, 46]], [[37, 18], [35, 34], [28, 46]], [[63, 20], [62, 34], [68, 46]]]) line(poly(L, true), G >= 2 ? al(lit(l, .3), .9) : al(lit(c, .5), .6), 1.3);
  const L0 = [8, 71], N = [50, 61], R = [92, 71], F = [50, 95], side = (pts, k) => solid(poly(pts), k > 0 ? lit(c, k) : shade(c, -k), { mat: 'stone', bevel: 3 }); side([[11, 47], [50, 37], N, L0], .16); side([[50, 37], [89, 47], R, N], -.34);
  const band = (a, b, d, e, k) => { metal(poly([a, b, [b[0], b[1] + 5], [a[0], a[1] + 5]]), m.map(x => shade(x, k)), 1.2); }; band([10.6, 48], [50, 38], 0, 0, 0); band([50, 38], [89.4, 48], 0, 0, .25); for (const s of [-1, 1]) { g.save(); g.transform(1, s * .25, 0, 1, 50 + s * 20, 55); scroll(s * -7, 10, 14, s * 24, m, 1.8, s); scroll(s * 8, 9, 10, 0, m, 1.5, -s); g.restore(); }
  const P = poly([L0, N, R, F]); fill(P, shade(c, .6)); fill(poly([[17, 71.6], [50, 64], [83, 71.6], [50, 90.6]]), G ? rad(50, 76, 34, 0, '#ffe8a0', .4, l, 1, '#8a1408') : '#8a3a2a'); g.save(); g.transform(.33, .19, -.33, .19, 50, 77.4); g.strokeStyle = '#4a0c08'; g.lineWidth = 5.6; g.lineCap = 'square'; g.beginPath(); for (const q of [[-34, -34, -34, 34], [-34, -34, 0, -34], [-16, -16, -16, 34], [-16, -16, 6, -16], [16, -34, 34, -34], [34, -34, 34, 34], [14, 0, 34, 0], [2, 4, 2, 34], [2, 34, 18, 34], [18, 18, 18, 34]]) { g.moveTo(q[0], q[1]); g.lineTo(q[2], q[3]); } g.stroke(); g.restore(); line(P, '#1a0e12', 1.2);
  if (G) back(() => { soft(50, 84, 44, l, .2 + .13 * G); for (const x of [26, 42, 58, 74]) fill(poly([[x - 1.4, 78], [x + 1.4, 78], [50 + (x - 50) * 1.5 + 2, 104], [50 + (x - 50) * 1.5 - 2, 104]]), al('#ffb050', .2 + .1 * G)); }); for (const e of [[6, 34, 3.4], [94, 30, 3], [90, 86, 2.8], [10, 88, 3]]) solid(poly([[e[0] - e[2], e[1]], [e[0], e[1] - e[2]], [e[0] + e[2], e[1] - 1], [e[0] + 1, e[1] + e[2]]]), c, 1.4);
}, { ...HE, fx: [[84, 16, 10], [14, 16, 10]] });

// 崆峒印: broad white-jade seal at rest, coiled dragon knob, ribbon
af('15:崆峒印', () => {
  const j = mix(pick(['#b0a890', '#ccc8a8', '#d8e0c8', '#ece4c4', '#f4eed4']), M.jade, .2), m = M.trim, cd = M.cord; shadow(50, 94, 42, 6, .5);
  const T = poly([[9, 58], [50, 46], [91, 58], [50, 71]]), face = (p, k) => jade(poly(p), k > 0 ? lit(j, k) : shade(j, -k), 3); face([[9, 58], [50, 71], [50, 93], [11, 79]], .1); face([[50, 71], [91, 58], [89, 79], [50, 93]], -.26); jade(T, lit(j, .3), 2);
  for (const [p, k] of [[[[9, 74], [50, 87], [50, 93], [11, 79.6]], 0], [[[50, 87], [91, 74], [89, 79.6], [50, 93]], .3]]) metal(poly(p), m.map(c => shade(c, k)), 1.2); relief(T, m, 1.4); for (const s of [-1, 1]) { meander([[50 + s * 38, 66], [50 + s * 4, 77]], 5.2, G ? m[s < 0 ? 2 : 1] : shade(j, .5), 1); }
  // five loops of the dragon, the head lifted
  const c = G >= 3 ? ramp('gold')[2] : mix(shade(j, .12), M.jade, .5), tb = (L, a, b, k) => tube(L, a, b, shade(c, k), { n: 24 }); tb([[24, 57], [22, 44], [34, 40], [38, 54]], 6, 9, .2); tb([[62, 56], [64, 40], [76, 42], [77, 57]], 9, 5.4, .3); tb([[77, 57], [84, 54], [86, 47]], 5, 1.6, .3); tb([[30, 60], [44, 66], [62, 64], [70, 54], [58, 47], [42, 50]], 11, 10, .05); tb([[42, 52], [35, 40], [44, 28], [56, 24]], 11, 8, 0); for (let i = 0; i < 6; i++) leaf(39 - [0, 1.6, 1.4, -.6, -4, -9][i], 47 - i * 4.6, -66 + i * 16, 8, 5, G >= 2 ? m[2] : shade(c, .2), { vein: 0, line: .8, bend: 20 });
  dragon(60, 22, 14, 1.2, p => G >= 3 ? metal(p, m, 2) : jade(p, c, 2), G >= 2 ? m[3] : shade(c, .3), G ? M.gem : '#3a2a24'); ball(50, 59, 5, G ? M.gem : '#c8b890', 1);
  ribbon([[80, 58], [92, 62], [88, 72], [95, 84]], 5, cd, { edge: m[3] });
}, { ...HE, fx: [[84, 28, 12], [14, 30, 11]] });

// 東皇鐘: great bronze bell with bosses, sun wheel and an arched mouth, twin dragons for a loop
af('16:東皇鐘', () => {
  const m = ramp(['bronze', 'bronze', 'brass', 'gold', 'gold'][G]), d = ramp(m).map(c => shade(c, .5)); shadow(50, 95, 36, 5, .5); const skin = p => metal(p, m, 1.4);
  tube([[34, 24], [34, 10], [50, 13], [66, 10], [66, 24]], 6, 6, m[1], { n: 24 }); for (const s of [-1, 1]) dragon(50 + s * 17, 12, s > 0 ? 40 : -40, .82, skin, m[2], G ? M.gem : '#2a1a14', s); ball(50, 9, 4, M.gem, 1);
  fill('M10 88 Q50 62 90 88 Q50 98 10 88Z', '#140c10'); ball(50, 86, 6, m[1], .5);
  const b = P('M28 27 C36 20 64 20 72 27 C76 44 82 66 92 89 Q50 66 8 89 C18 66 24 44 28 27Z'); metal(b, m, { bevel: 4, a: 12, in() {
    for (const [y, q] of [[31, 5], [58, 5.6], [65, 6]]) relief(`M0 ${y} Q50 ${y - q} 100 ${y}`, m, 1.9); fill('M39 29.4 Q50 28.6 61 29.4 L64 53.4 Q50 52 36 53.4Z', al(d[1], .75)); relief('M39 29.4 L36 55 M61 29.4 L64 55', m, 1.6);
    for (const s of [-1, 1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 2; i++) { const x = 50 + s * (17.6 + r * 1.8 + i * (7 + r * .7)), y = 35 + r * 7.6; ball(x, y, 2.9, m[2], { gloss: 1, line: 1 }); } meander([[10, 78], [28, 71], [50, 68.6], [72, 71], [90, 78]], 5, al(d[0], .8), 1.3); } });
  for (let i = 0; i < 8; i++) leaf(...pol(50, 42, 4.4, i * 45), i * 45, 6.4, 4, G >= 2 ? '#ffe8a0' : m[3], { vein: 0, line: .7 }); stud(50, 42, 4, G ? M.gem : m[1], m); relief('M9.6 87.6 Q50 65.6 90.4 87.6', m, 2.2);
  if (G >= 2) back(() => { for (const r of [44, 49]) line(ell(50, 54, r, r * .92), al(o.el.light, .2 + .07 * G), 1.4); });
}, { ...HE, fx: [[88, 34, 11], [12, 40, 11]] });

// 混元金斗: square golden measure, light turning inside
af('17:混元金斗', () => {
  const m = ramp(['copper', 'brass', 'gold', 'gold', 'gold'][G]), l = E0 ? o.el.glow : '#ffd060', L = [6, 40], B = [50, 23], R = [94, 40], F = [50, 60]; shadow(50, 94, 32, 6, .5); if (G) rise(50, 40, 56, 40, l, .12 * G + .08);
  const face = (p, k, s) => { metal(poly(p), m.map(c => shade(c, k)), { bevel: 2.4, a: s < 0 ? 30 : 60 }); g.save(); g.transform(1, s * -.42, 0, 1, 50 + s * 21, 64); const c = G > 2 && s < 0 ? M.trim2 : m; relief('M-15 -9 L15 -9 L10.6 15 L-10.6 15Z', c, 1.6); mask(0, 1, .86, c, G ? M.gem : '#2a1610'); metal(donut(0, 12.6, 6, 6, 3.8, 3.8), m, { bevel: 1, line: .8 }); g.restore(); };
  face([L, F, [50, 93], [21, 77]], 0, -1); face([F, R, [79, 77], [50, 93]], .34, 1); line(poly([[50, 61], [50, 92]], true), m[4], 1.6);
  metal(poly([L, B, R, F]), m, 1.6); const I = poly([[14, 40], [50, 27], [86, 40], [50, 55]]); fill(I, shade(m[1], .55)); clip(I, () => { fill(poly([[14, 40], [50, 27], [50, 60]]), al('#000000', .25)); if (G) { fill(I, rad(50, 45, 32, 0, '#fff', .25, lit(l, .4), .6, l, 1, shade(l, .6))); for (let k = 0; k < 3; k++) { const q = []; for (let i = 0; i <= 20; i++) { const a = k * 2.1 + i / 20 * 5, r = 33 * (1 - i / 21); q.push([50 + Math.cos(a) * r, 43 + Math.sin(a) * r * .42]); } line(blob(q, true), al(shade(l, .5), .6), 2.6); line(blob(q, true), '#fffbe0', 1.1); } } }); line(I, m[0], 1.4);
  relief(poly([L, F, R], true), m, 1.6); for (const p of [L, B, R, F]) stud(p[0] + (50 - p[0]) * .05, p[1], 3.2, M.gem, m);
}, { ...HE, fx: [[86, 18, 10], [14, 18, 10]] });

// 落寶金錢: a gold cash borne on two raised wings
af('18:落寶金錢', () => {
  const m = ramp(['bronze', 'brass', 'gold', 'gold', 'gold'][G]), w = pick(['#a89c88', '#d8ccb4', '#ece8e0', '#f6f0e4', '#fdfaf4']); shadow(50, 94, 24, 4, .35);
  for (const s of [-1, 1]) { const c = shade(w, s > 0 ? .1 : 0), f = (x, y, a, n, d, k) => leaf(50 + s * x, y, s * a, n, d, shade(c, k), { prof: 'oval', vein: 6, va: .3, vc: shade(c, .6), bend: s * -16, fold: .6, tip: G >= 2 ? mix(c, m[2], .75) : shade(c, .35), line: 1.1 });
    for (let i = 0; i < 6; i++) f(35 - i * 1.4, 34 + i * 2.6, 22 + i * 17, 32 - i * 1.4, 9, .2 - i * .02); for (let i = 0; i < 5; i++) f(27 - i * 2.4, 42 + i * 3.4, 104 + i * 11, 24 - i * 1.6, 8.4, .12); for (let i = 0; i < 5; i++) f(32 - i * 3, 31 + i * 4, 48 + i * 17, 17, 7.6, 0); tube([[50 + s * 14, 58], [50 + s * 22, 48], [50 + s * 27, 36], [50 + s * 36, 28]], 9, 6, m[2], { n: 16 }); for (let i = 0; i < 3; i++) ball(50 + s * (22 + i * 5), 48 - i * 8, 2.2, M.gem, 1); }
  coin(50, 58, 23, 0, 1, m); if (G >= 2) for (const a of [45, 135, 225, 315]) ball(...pol(50, 58, 15, a), 2.3, M.gem, 1); cord('M50 64 L50 83', M.cord, 2.6); drop(50, 84, 7, .8); spark(39, 44, 8, '#fff4c0'); glow(50, 54, 38, '#ffd060', .16 + .1 * G);
}, { ...HE, fx: [[84, 82, 10], [16, 82, 10]] });

// 煉妖壺: bronze ewer, beast face on the belly, dragon spout leaking a captive shade
af('19:煉妖壺', () => {
  const m = ramp(['iron', 'bronze', 'bronze', 'brass', 'gold'][G]), c = G >= 2 ? mix('#2c5a58', m[2], .14) : m[2], l = E0 ? o.el.glow : '#8af0b0', X = 56; shadow(54, 94, 32, 5, .5);
  if (G) back(() => { wisp([[13, 34], [4, 24], [16, 14], [8, 2]], 14, l, .8, '#fff', .55); wisp([[14, 34], [20, 22], [26, 12], [20, 3]], 9, '#8a5ad0', .7, '#f0d8ff', .5); }); if (G >= 2) front(() => { for (const x of [11, 17]) fill(ell(x, 17, 1.4, 2, x < 14 ? 20 : -20), '#ff4a2a'); });
  tube([[74, 36], [82, 16], [56, 6], [34, 16], [39, 36]], 6, 6, shade(m[2], .1), { n: 30 }); for (const q of [[79, 22], [56, 8], [36, 20]]) metal(ell(q[0], q[1], 4.4), m, 1.2);
  tube([[42, 68], [28, 66], [24, 54], [19, 44]], 15, 7, shade(c, .08), { n: 20 }); dragon(17, 40, -34, 1.02, p => metal(p, m, 1.6), m[2], G ? M.gem : '#d8c8a0', -1);
  for (const x of [38, 74]) metal(`M${x - 5} 84 L${x + 5} 84 L${x + 3} 95 L${x - 3} 95Z`, m, 1.4); lathe(X, [[36, 13], [41, 15], [47, 23], [58, 32], [70, 33], [80, 27], [87, 18]], c, { mat: 'metal', in() { for (const y of [47, 78]) relief(`M20 ${y} Q56 ${y + 9} 92 ${y}`, m, 2.4); meander([[24, 51], [56, 57], [90, 50]], 5, al(m[3], .9), 1.1); } }); mask(X, 68, 1.5, m, G ? lit(l, .1) : '#2a1a18'); if (G >= 2) for (const s of [-1, 1]) front(() => soft(X + s * 8.4, 68, 7, l, .6));
  lathe(X, [[25, 3], [28, 5], [31, 11], [36, 15.6], [39, 15]], m[2], { mat: 'metal' }); ball(X, 23, 4.6, M.gem, 1);
}, { ...HE, fx: [[90, 40, 9], [14, 82, 10]] });

// 神農鼎: round tripod with upright ears; herbs grow from the brew
af('20:神農鼎', () => {
  const m = ramp(['iron', 'bronze', 'bronze', 'gold', 'gold'][G]), R = K.tint(m, '#2f7a5c', G > 2 ? .4 : .55); shadow(50, 94, 36, 5, .5);
  for (const s of [-1, 1]) { metal(donut(50 + s * 31, 33, 7.4, 12, 3.6, 7.6), m, 1.8); } metal('M46 78 L54 78 L53 90 L47 90Z', ramp(shade(m[1], .2)), 1);
  metal(ell(50, 43, 40, 8.6), m, 1.4); fill(ell(50, 43.4, 34, 6), G ? rad(50, 44, 32, 0, '#f0ffc0', .5, '#5fc85a', 1, '#1f5a34') : '#2a2018'); const gr = E0 === 'wood' || !E0 ? '#58b04a' : mix('#58b04a', o.el.a, .3);
  for (const e of [[40, -38, 24, 9], [60, 40, 24, 9], [45, -14, 31, 10], [56, 16, 30, 10]]) leaf(e[0], 45, e[1], e[2], e[3], shade(gr, .06), { prof: 'ovate', vein: 5, bend: e[1] * .5, serr: 7 }); tube([[50, 45], [48, 32], [51, 20]], 4, 3, '#b8743a'); for (const [x, y, r] of [[51, 15, 11], [38, 28, 7], [63, 27, 7.4]]) { solid(`M${x - r} ${y + 2} C${x - r} ${y - r * .9} ${x + r} ${y - r * .9} ${x + r} ${y + 2} C${x + r * .5} ${y + 5} ${x - r * .5} ${y + 5} ${x - r} ${y + 2}Z`, '#c04428', { bevel: 3, gloss: .7, in() { line(`M${x - r} ${y - 1} Q${x} ${y - r * .6} ${x + r} ${y - 1}`, '#f0b060', 1.6); } }); }
  for (const s of [-1, 1]) metal(`M${50 + s * 34} 64 C${50 + s * 30} 72 ${50 + s * 26} 80 ${50 + s * 31} 94 L${50 + s * 20} 94 C${50 + s * 16} 84 ${50 + s * 14} 78 ${50 + s * 13} 72Z`, m, 2.4); metal('M10 44 C22 53 78 53 90 44 C92 48 90 51 87 52 C88 68 76 82 50 82 C24 82 12 68 13 52 C10 51 8 48 10 44Z', R, { bevel: 3, a: 20, in() { relief('M8 51 C28 60 72 60 92 51', m, 2.6); relief('M12 72 C32 82 68 82 88 72', m, 1.6); } });
  mask(50, 68, 1.36, m, G ? M.gem : '#2a1a18'); for (const s of [-1, 1]) scroll(50 + s * 24, 72, 11, s * 14, m, 1.7, s); back(() => { soft(50, 30, 34, '#9aff8a', .08 + .1 * G); if (G >= 2) for (const s of [-1, 1]) wisp([[50 + s * 20, 40], [50 + s * 28, 26], [50 + s * 18, 14], [50 + s * 26, 2]], 6, '#8af08a', .6, '#f4ffd8', .5); });
}, { ...HE, fx: [[86, 16, 11], [14, 16, 11]] });

// 昊天塔: a real tower seen from its foot, glazed roofs, lamps lit, standing in cloud
af('21:昊天塔', () => {
  const m = M.trim, wl = pick(['#a89880', '#c8a888', '#d8c8b8', '#ecdcc0', '#f8f0e0']), rf = ramp(E0 ? mix('#2a5a90', o.el.a, .25) : ['#5a6068', '#3a6a7a', '#2f6090', '#2458a0', '#2a50b0'][G]), lt = G ? '#ffc040' : '#4a3a30'; shadow(50, 96, 42, 4, .45); lathe(50, [[0, .8], [4, 2.6], [7, 1.6], [10, 3.8], [15, 2]], m[2], { mat: 'metal' });
  for (let i = 0; i < 4; i++) { const y = [13, 31, 50, 71][i], w = [14, 20, 26.6, 34][i], h = [6, 6.4, 7, 7.6][i], b = [31, 50, 71, 95][i], q = w * .42;
    for (const [x0, x1, k] of [[-w * .84, -q, .12], [q, w * .84, .4], [-q, q, 0]]) { solid(poly([[50 + x0, y + h * .7], [50 + x1, y + h * .7], [50 + x1 * 1.05, b + 2], [50 + x0 * 1.05, b + 2]]), k ? shade(wl, k) : lit(wl, .16), 1.4); const X = 50 + (x0 + x1) / 2, r = k ? w * .11 : w * .2, t = y + h * 1.5, u = b - (i === 3 ? 0 : 2); fill(`M${X - r - 1} ${u} L${X - r - 1} ${t + r} Q${X} ${t - r * 1.6} ${X + r + 1} ${t + r} L${X + r + 1} ${u}Z`, m[1]); fill(`M${X - r} ${u} L${X - r} ${t + r} Q${X} ${t - r} ${X + r} ${t + r} L${X + r} ${u}Z`, lin(0, t, 0, u, 0, lt, 1, G ? '#fff6d0' : '#2a1c18')); if (!k && i) line(`M${X} ${t} L${X} ${u} M${X - r} ${(t + u) / 2 + 1} L${X + r} ${(t + u) / 2 + 1}`, al('#5a2a10', .8), .9); }
    metal(poly([[50 - w * .92, b - 1.6], [50 + w * .92, b - 1.6], [50 + w * .92, b + 1.4], [50 - w * .92, b + 1.4]]), m, { bevel: .8, line: .7 });
    metal(`M${50 - w * .5} ${y} L${50 + w * .5} ${y} C${50 + w * .7} ${y + h * .7} ${50 + w} ${y + h * .8} ${50 + w * 1.28} ${y + h * .2} L${50 + w * 1.06} ${y + h * 1.12} Q${50 + w * .7} ${y + h * 1.3} ${50 + q} ${y + h * 1.34} L${50 - q} ${y + h * 1.34} Q${50 - w * .7} ${y + h * 1.3} ${50 - w * 1.06} ${y + h * 1.12} L${50 - w * 1.28} ${y + h * .2} C${50 - w} ${y + h * .8} ${50 - w * .7} ${y + h * .7} ${50 - w * .5} ${y}Z`, rf, 1.8); for (const s of [-1, 1]) relief(`M${50 + s * w * .2} ${y} Q${50 + s * w * .28} ${y + h * .9} ${50 + s * q} ${y + h * 1.3}`, m, 1.2); relief(`M${50 - w * 1.26} ${y + h * .3} L${50 - w * 1.04} ${y + h * 1.12} Q${50 - w * .7} ${y + h * 1.3} ${50 - q} ${y + h * 1.34} L${50 + q} ${y + h * 1.34} Q${50 + w * .7} ${y + h * 1.3} ${50 + w * 1.04} ${y + h * 1.12} L${50 + w * 1.26} ${y + h * .3}`, m, 1.4); }
  cloud(17, 97, 32, '#ece8ec'); cloud(83, 97, 32, '#d8d4e4'); if (G >= 2) { front(() => soft(50, 88, 14, lt, .5)); glow(50, 50, 50, lt, .1 * G); }
}, { ...HE, fx: [[86, 18, 10], [14, 22, 10]] });

// 山河社稷圖: open handscroll whose mountains and river stand up out of the silk
af('22:山河社稷圖', () => {
  const pa = pick(['#c0b090', '#dcc8a0', '#e8dcc0', '#f0e0b8', '#f8ecc8']), m = M.trim; shadow(50, 93, 40, 5, .45);
  const sc = P('M14 40 C34 32 62 46 86 36 L86 84 C62 94 36 80 14 88Z'), rd = shade(M.dye('#8a3a34'), .05); solid(sc, M.dye('#3a5a72'), 2); const Q = P('M19 43 C37 37 62 50 81 42 L81 80 C62 88 37 77 19 83Z'); fill(Q, lin(18, 40, 82, 86, 0, lit(pa, .4), .5, pa, 1, shade(pa, .2))); line(Q, m[2], 1.2);
  clip(Q, () => { fill('M60 46 C48 54 74 58 60 66 C44 72 34 74 40 90 L76 90 C66 78 78 74 84 66 C90 56 66 56 68 46Z', G ? '#58b0d0' : '#8aa0a0'); for (const L of [[[62, 54], [68, 57], [72, 60]], [[54, 70], [62, 68], [72, 70]], [[46, 78], [56, 76], [66, 80]]]) line(blob(L, true), al('#fff', .85), 1.3); });
  const mt = (pts, k, tip) => { const c = G ? shade('#2f8a74', k) : shade('#6a7a68', k), p = poly(pts), a = pts[tip]; solid(p, c, { bevel: 2, hi: '#a8e0b0', lo: shade('#2a5a90', .2) }); clip(p, () => { fill(poly([a, ...pts.slice(tip + 1), [a[0] + 2, 90], [a[0] - 3, a[1] + 16]]), al('#14304a', .42)); fill(poly([[a[0], a[1] - 2], [a[0] + 7, a[1] + 11], [a[0] + 1, a[1] + 9], [a[0] - 3, a[1] + 14], [a[0] - 8, a[1] + 10]]), G >= 3 ? m[3] : '#e8f4dc'); line(poly([a, [a[0] - 3, a[1] + 16], [a[0] + 1, a[1] + 34]], true), al('#0c2030', .5), 1); }); };
  mt([[52, 58], [60, 34], [66, 24], [74, 38], [80, 56]], .22, 2); mt([[20, 66], [26, 40], [32, 28], [40, 44], [46, 64]], .16, 2); mt([[29, 70], [36, 46], [41, 30], [48, 8], [56, 30], [60, 48], [68, 66], [50, 73]], 0, 3); cloud(28, 70, 26, '#f4f6f0'); cloud(72, 60, 24, '#f0f2f0'); cloud(58, 33, 17, '#fff'); for (const e of [[33, 78], [38, 80], [28, 79]]) { line(`M${e[0]} ${e[1] + 4} L${e[0]} ${e[1]}`, '#5a3a24', 1.2); K.bit(e[0], e[1] + 2, 0, 7, 5, '#2f7a4a'); }
  for (const [x, y, k] of [[12, 64, 0], [88, 60, .15]]) { const A = K.axis(x, y + 33, x, y - 33); bar(A, 0, 66, 2.6, 2.6, M.wood, { grain: 'lacquer' }); bar(A, 7, 59, 5.8, 5.8, shade(rd, k), { in() { for (const u of [13, 53]) line(A.line([[u, -7], [u, 7]]), m[2], 2); } }); for (const u of [-1, 61]) collar(A, u, 4.6, 5.6, m); if (G >= 2) for (const u of [-2, 68]) { const q = A.p(u, 0); ball(q[0], q[1], 3.2, M.jade, 1); } }
  if (G >= 2) back(() => soft(50, 34, 42, '#a8f0d8', .1 * G));
}, { ...HE, fx: [[80, 14, 11], [18, 16, 10]] });

// 桃木符匣: peach-wood box thrown open, talismans fanned out
af('23:桃木符匣', () => {
  const c = pick(['#a87452', '#b8683e', '#a8502e', '#9a3c28', '#8a2c28']), m = G ? M.trim : ramp('copper'); shadow(50, 94, 40, 5, .5);
  solid(poly([[17, 52], [23, 22], [87, 22], [83, 52]]), shade(c, .3), { mat: 'wood', bevel: 3 }); fill(poly([[23, 50], [28, 27], [82, 27], [78, 50]]), shade(c, .62));
  const red = '#b8281e', yl = pick(['#d0b868', '#e8c450', '#f4cc48', '#f8d450', '#ffe684']); for (const [x, a, k] of [[30, -27, .2], [68, 27, .24], [40, -13, .08], [59, 13, .1], [50, 0, 0]]) at(x, 62, a, 1, () => { const p = rrect(-8, -54 + Math.abs(a) * .3, 16, 56, 1); solid(p, shade(yl, k), { mat: 'paper', bevel: 1.4 }); const T = -54 + Math.abs(a) * .3; line(rrect(-6, T + 2.4, 12, 50, .6), al(red, .7), .8); sigil(T + 7, 30); if (G >= 2 && !k) ball(0, T + 8, 2.6, M.gem, 1); });
  const b = poly([[8, 56], [92, 56], [87, 92], [13, 92]]); solid(b, c, { mat: 'wood', bevel: 4, gloss: .1 * G }); solid(poly([[6, 52], [94, 52], [92, 59], [8, 59]]), lit(c, .14), { mat: 'wood', bevel: 2 });
  for (const s of [-1, 1]) { const X = v => 50 + s * v; metal(`M${X(38.6)} 80 L${X(37)} 92 L${X(24)} 92 C${X(25)} 85 ${X(30)} 80 ${X(38.6)} 80Z`, m, 1.4); metal(`M${X(43)} 52 L${X(41)} 66 C${X(34)} 66 ${X(31)} 60 ${X(31)} 52Z`, m, 1.4); for (let i = 0; i < 3; i++) K.bit(X(24), 76, s * (i * 40 - 60) + 0, 7, 5, G ? '#f0a0a8' : '#b89080', { tip: '#ffe0e0' }); }
  metal(ell(50, 73, 13), m, 2); fill(ell(50, 73, 10), shade(c, .5)); taiji(50, 73, 9, '#f0e8d4', '#2a1a20', 90); if (G >= 2) front(() => soft(50, 28, 34, '#ffe08a', .06 * G + .05));
}, { fx: [[88, 34, 10], [11, 32, 10]] });

// 青銅香爐: hill censer — peaked, pierced lid on a stem in a tray, smoke among the peaks
af('24:青銅香爐', () => {
  const m = ramp(['bronze', 'bronze', 'bronze', 'gold', 'gold'][G]), c = G < 3 ? mix(m[2], '#4a8a78', .3) : m[2], sm = E0 ? mix('#e8e4ec', o.el.a, .4) : '#e8e4ec'; shadow(50, 94, 38, 5, .5);
  metal(ell(50, 88, 36, 6.6), m, 1.6); fill(ell(50, 87.4, 29, 4), shade(m[1], .4)); lathe(50, [[66, 7], [70, 4], [76, 6.4], [81, 4.6], [87, 13]], m[2], { mat: 'metal' });
  back(() => { wisp([[44, 30], [30, 22], [40, 12], [28, 3]], 9, sm, .8, '#fff', .5); wisp([[58, 28], [72, 21], [62, 10], [74, 2]], 11, sm, .8, '#fff', .5); wisp([[26, 44], [10, 40], [16, 26], [6, 18]], 6, sm, .6, '#fff', .5); wisp([[74, 44], [90, 38], [84, 26], [94, 18]], 6, sm, .6, '#fff', .5); });
  const R = ramp(c); for (const [x, y, w, h, k] of [[50, 48, 26, 36, .22], [36, 50, 20, 25, .06], [66, 50, 20, 26, .3], [25, 51, 16, 15, 0], [76, 51, 16, 16, .36], [44, 52, 18, 22, 0], [58, 52, 18, 20, .16], [50, 53, 15, 13, .04], [34, 53, 13, 11, 0], [67, 53, 13, 11, .24]]) { metal(`M${x - w / 2} ${y} C${x - w * .36} ${y - h * .4} ${x - w * .2} ${y - h * .9} ${x} ${y - h} C${x + w * .2} ${y - h * .9} ${x + w * .36} ${y - h * .4} ${x + w / 2} ${y}Z`, R.map(q => shade(q, k)), { bevel: 1.6, line: 1 }); if (h > 18) { fill(ell(x, y - h * .5, 1.9, 2.8), G ? '#ff9a3a' : '#140c10'); if (G) fill(ell(x, y - h * .46, 1, 1.5), '#ffe8a0'); } if (G >= 3 && h > 18) ball(x, y - h, 1.9, M.gem, 1); }
  metal('M20 50 C32 56 68 56 80 50 L82 55 C80 64 66 70 50 70 C34 70 20 64 18 55Z', m, { bevel: 2.4, a: 20, in() { relief('M17 56 C32 63 68 63 83 56', m, 1.8); } }); for (const s of [-1, 1]) metal(donut(50 + s * 33, 60, 5, 6.4, 2.8, 4), m, 1); stud(50, 63, 3, G ? M.gem : m[1], m); if (G < 2) for (const e of [[34, 40, 7], [64, 62, 7], [58, 88, 7]]) soft(e[0], e[1], e[2], '#3f9a80', .5);
}, { fx: [[86, 70, 9], [14, 72, 9]] });

// 鎮魂鈴: round crotal bell with a slit like a mouth, chain and paper charms, pale fire inside
af('25:鎮魂鈴', () => {
  const m = ramp(['iron', 'dark', 'dark', 'dark', 'dark'][G]), t = M.trim, l = E0 ? o.el.glow : '#7ae8e0', X = 50, Y = 57, red = '#b8281e', yl = pick(['#c0a860', '#e0bc50', '#f0c848', '#f4cc50', '#ffe07a']); shadow(50, 94, 24, 4, .45);
  for (let i = 0; i < 4; i++) ring(50, 4 + i * 6.4, i % 2 ? 2 : 4.4, 5, 0, 2, t[1]);
  for (const [x, a, h] of [[25, 15, 44], [75, -15, 44]]) at(x, 36, a, 1, () => { solid(`M-7 -4 L7 -4 L6.4 ${h} L3 ${h - 4} L-1 ${h + 1} L-6.6 ${h - 3}Z`, yl, { mat: 'paper', bevel: 1.4 }); sigil(3, 27); });
  cord('M22 37 Q50 24 78 37', M.cord, 2.6); metal(donut(X, 32, 8, 8, 4, 4), t, 1.6);
  metal(ell(X, Y, 25.6), m, { bevel: 5, in() { for (const s of [-1, 1]) for (const e of [[7, 50, 12], [17, 49, 9]]) scroll(X + s * e[0], e[1], e[2], s * 18, t, 1.6, s); } });
  const f = (p, w) => { line(p, t[1], w + 3); line(p, '#0a0a12', w); if (G) { line(p, al(l, .8), w * .5); line(p, '#f4ffff', w * .2); } }; f(P('M50 78 L50 72 M34 72 C42 76 58 76 66 72'), 3.4); for (const s of [-1, 1]) { fill(ell(X + s * 11, 66, 4.6), t[1]); fill(ell(X + s * 11, 66, 3.4), '#0a0a12'); if (G) { soft(X + s * 11, 66, 4.6, l, .9); fill(ell(X + s * 11, 66, 1.5), '#f4ffff'); } }
  metal('M24.6 55 C36 62 64 62 75.4 55 L75.4 60 C64 67 36 67 24.6 60Z', t, { bevel: 1.6, a: 20 }); if (G >= 2) stud(50, 62.6, 3.2, M.gem, t);
  if (G) { back(() => soft(50, 74, 34, l, .14 + .1 * G)); front(() => { wisp([[36, 82], [30, 90], [38, 94], [32, 101]], 5, l, .7, '#fff', .3); wisp([[62, 82], [68, 90], [61, 95], [66, 101]], 5, l, .7, '#fff', .3); }); }
}, { fx: [[86, 22, 11], [14, 20, 10]] });

// 避水珠（法器）: held by a branch of red coral on a wooden stand, a ring of water standing off it
af('26:避水珠', () => {
  const c = pick(['#a85a48', '#c84030', '#d8362c', '#e0342e', '#e83a3a']), l = E0 ? o.el.a : '#4ab0f0', X = 50, Y = 36; shadow(50, 95, 28, 4, .45);
  back(() => { for (const [r, w, a] of [[31, 5, .7], [37, 3, .5]]) { wisp([...Array(9)].map((_, i) => pol(X, Y, r, 200 + i * 33)), w, l, a, '#fff', .6); } soft(X, Y, 40, l, .2 + .08 * G); });
  const br = (L, a, b, k) => { tube(L, a, b, shade(c, k), { n: 18 }); const e = L[L.length - 1]; ball(e[0], e[1], b * .62, lit(c, .15), { gloss: .6, line: .8 }); };
  br([[50, 84], [62, 70], [74, 58], [78, 40], [74, 30]], 9, 3.4, .22); br([[74, 56], [84, 50], [89, 40]], 5, 2.4, .26); br([[70, 63], [82, 66], [90, 62]], 4.4, 2.4, .3); br([[50, 84], [38, 70], [24, 60], [21, 42], [26, 30]], 9.4, 3.4, .06); br([[24, 58], [14, 54], [9, 42]], 5, 2.4, .1); br([[32, 66], [20, 72], [12, 68]], 4.6, 2.4, .1); br([[48, 80], [50, 68], [50, 58]], 10, 8, .1);
  orb(X, Y, 20, G ? mix('#1c5ca8', l, .2) : '#5a7888', '#c8f4ff', () => { g.lineCap = 'round'; for (const [r, w] of [[14, 2], [8.4, 1.6]]) { g.strokeStyle = al('#e4fbff', .7); g.lineWidth = w; g.beginPath(); g.ellipse(X + 2, Y + 3, r, r * .62, -.3, .3, 4.6); g.stroke(); } for (const e of [[58, 28, 1.6], [62, 34, 1], [44, 44, 1.3]]) fill(ell(e[0], e[1], e[2]), al('#fff', .8)); });
  br([[42, 76], [34, 62], [37, 50]], 7, 3.6, 0); br([[58, 76], [66, 62], [63, 50]], 7, 3.6, .14);
  solid('M28 84 C36 78 64 78 72 84 L76 90 L70 90 L68 96 L60 92 L40 92 L32 96 L30 90 L24 90Z', M.wood, { mat: 'wood', bevel: 3, gloss: .3 }); relief('M28 86 Q50 80.6 72 86', M.trim, 1.4); front(() => { for (const e of [[84, 24, 2.6], [16, 22, 2.2], [78, 14, 1.6]].slice(0, 1 + G)) ball(e[0], e[1], e[2], lit(l, .25), { gloss: 1, line: .7 }); });
}, { fx: [[84, 80, 11], [15, 84, 10]] });

// 定風珠（法器）: pearl at rest in turning gimbal rings on a tripod foot
af('27:定風珠', () => {
  const m = M.trim, m2 = ramp(G ? G > 2 ? 'silver' : 'brass' : 'copper'), l = E0 ? o.el.a : '#6ad8b8', X = 50, Y = 43; shadow(50, 95, 28, 4, .45); const rg = (rx, ry, r, w, c, h) => ring(X, Y, rx, ry, r, w, c, h);
  for (const s of [-1, 1]) tube([[50, 78], [50 + s * 12, 80], [50 + s * 18, 88], [50 + s * 27, 93]], 6, 3, shade(m[2], s > 0 ? .3 : .1), { n: 14 }); tube([[50, 80], [50, 94]], 6, 4, m[2]); lathe(50, [[70, 9], [73, 6], [77, 4], [80, 7]], m[2], { mat: 'metal' }); metal('M18 42 C18 62 32 74 50 74 C68 74 82 62 82 42 L87 42 C87 66 70 80 50 80 C30 80 13 66 13 42Z', m, 1.8);
  rg(31, 11, -28, 4, m[2], 'back'); rg(10, 34, 14, 4, m2[2], 'back'); back(() => { soft(X, Y, 42, l, .16 + .09 * G); for (const k of [0, 180]) wisp([...Array(8)].map((_, i) => pol(X, Y, 40 - i * 1.4, k + i * 20 + 20)), 5, l, .75, '#fff', .6); });
  orb(X, Y, 17.6, G ? mix('#2f8a78', l, .3) : '#7a8a80', '#f0fff4', () => { fill(ell(X, Y + 1, 9, 4.6), al('#fff', .35)); line(ell(X, Y + 1, 12.4, 6.4), al('#fff', .6), 1.3); fill(ell(X, Y + 1, 3, 2), '#fff'); }); rg(31, 11, -28, 4, m[2], 'front'); rg(10, 34, 14, 4, m2[2], 'front');
  for (const s of [-1, 1]) { stud(50 + s * 34.4, 42, 3.8, M.gem, m); const q = [X + s * 27.4, Y - s * 14.6]; ball(q[0], q[1], 3.2, m[2], 1); } ball(X + 8.4, Y - 33, 3.4, G ? M.gem : m2[2], 1); ball(X - 8.4, Y + 33, 3, m2[2], 1);
}, { fx: [[86, 18, 11], [14, 20, 10]] });

// 紫金缽盂: monk's bowl in purple gold, lotus relief, light welling up
af('28:紫金缽盂', () => {
  const c = pick(['#6a5048', '#7a4448', '#6e3a70', '#742c78', '#7a2c8a']), R = K.tint(c, '#d89040', .16), m = ramp(['copper', 'brass', 'gold', 'gold', 'gold'][G]), l = E0 ? o.el.light : '#ffe08a'; shadow(50, 93, 36, 6, .5); if (G) { rise(50, 38, 62, 42, l, .16 + .09 * G); K.motes(G * 2, l, 26, 4, 74, 30); }
  metal(ell(50, 38, 41, 11.4), m, 1.4); fill(ell(50, 38.6, 36.4, 8.8), shade(c, .72)); clip(ell(50, 38.6, 36.4, 8.8), () => { fill(ell(50, 46, 34, 8), G ? rad(50, 46, 34, 0, '#fff', .4, l, 1, al(l, .1)) : al('#a08070', .4)); });
  metal('M9 38 C18 53 82 53 91 38 C97 58 88 82 66 88 L34 88 C12 82 3 58 9 38Z', R, { bevel: 5, a: 32, in() { for (const a of [-52, 52, -30, 30, -10, 10]) { const x = 50 + a * .62; leaf(x, 94, a * .8, 30, 15, mix(c, m[2], .5), { prof: 'lotus', vein: 3, vc: m[3], va: .8, bend: a * .3, tip: m[2], edge: m[3] }); } } });
  metal('M9 38 C18 53 82 53 91 38 C92.6 42 92.8 45 92.6 48 C82 62 18 62 7.4 48 C7.2 45 7.4 42 9 38Z', m, { bevel: 1.6, a: 16 }); if (G >= 1) for (const x of [-32, -17, 0, 17, 32]) stud(50 + x, 53.6 - x * x * .0072, 2.7, x % 2 ? '#f6efe2' : M.gem, 0, { rim: 0 }); metal('M34 86 L66 86 L70 93 L30 93Z', m, 1.4); g.globalAlpha = .6; fill(ell(20, 66, 2.6, 9, -20), '#fff'); g.globalAlpha = 1;
}, { fx: [[86, 16, 11], [14, 16, 11]] });

// 七星燈: seven oil lamps on one twisting bronze branch, set out as the Northern Dipper
af('29:七星燈', () => {
  const m = ramp(['iron', 'bronze', 'brass', 'gold', 'gold'][G]), f = E0 ? o.el.a : '#ff9a30', cool = E0 && !['fire', 'metal', 'earth', 'holy_zen'].includes(E0), S = [[11, 30], [27, 24], [40, 33], [52, 45], [50, 68], [79, 70], [87, 44]]; shadow(50, 96, 30, 4, .5);
  back(() => { soft(52, 44, 50, f, .1 + .08 * G); if (G) beam(poly(S.concat([S[3]]).map(q => [q[0], q[1] - 12]), true), E0 ? o.el.light : '#ffe8a0', .3 + .15 * G); });
  const br = (L, a, b, k) => tube(L, a, b, shade(m[2], k), { n: 20 }); br([[62, 92], [66, 82], [74, 80], [79, 74]], 5, 3, .3); br([[66, 84], [80, 80], [92, 66], [87, 48]], 5, 2.8, .24); br([[58, 92], [64, 78], [62, 62], [52, 50]], 6, 3, .1); br([[62, 64], [60, 54], [46, 50], [40, 37]], 4.4, 2.6, .16); br([[56, 90], [40, 82], [30, 62], [26, 44], [27, 28]], 6, 2.8, 0); br([[27, 50], [18, 46], [12, 34]], 4, 2.4, .06); br([[56, 88], [50, 80], [50, 72]], 5, 3, .05);
  for (const [x, y, r, s] of [[33, 70, -50, 1], [70, 60, 40, -1], [90, 72, 70, 1], [22, 52, 200, 1]]) scroll(x, y, 9, r, m, 1.5, s); lathe(57, [[84, 7], [87, 13], [91, 25], [95, 28]], m[2], { mat: 'metal' }); if (G >= 2) stud(57, 90, 3.4, M.gem, m);
  S.forEach(([x, y], i) => { const r = i === 3 ? 5 : 6; metal(`M${x - r * 1.35} ${y - 1} C${x - r} ${y + r * 1.15} ${x + r} ${y + r * 1.15} ${x + r * 1.35} ${y - 1}Z`, m, 1.2); metal(ell(x, y - 1, r * 1.35, r * .42), m, { bevel: .7, line: .7 }); front(() => { soft(x, y - r, r * 2.1, f, .35 + .08 * G); K.flame(x, y - .6, r * 1.2, r * (G ? 2.8 : 2), f, { cool, lean: i < 4 ? -1 : 1 }); }); });
}, { fx: [[72, 22, 9], [16, 82, 9]], auraAt: [50, 46] });

// 八陣靈樞羅盤: eight standing blades of the array around a floating core, on a round star-dark dial
defFixed('eq_oh_06', wrap(() => {
  const m = M.trim, l = E0 ? o.el.glow : '#6ad0ff', X = 50, Y = 62, sq = .46, E = (r, d) => ell(X, Y + (d || 0), r, r * sq); shadow(50, 93, 42, 6, .5);
  metal(E(45, 9), ramp('dark'), 2); metal(E(45, 5), m, 1.4); metal(E(45), m, 2); solid(E(41.4), '#1c2e50', { bevel: 2, line: .8 }); for (const r of [33, 21]) line(E(r), m[2], 1.4);
  for (let i = 0; i < 8; i++) { const a = i * 45 + 22.5, p = pol(X, Y, 40, a, sq), q = pol(X, Y, 14, a, sq); line(poly([p, q], true), al(m[2], .8), 1); for (let k = 0; k < 3; k++) { const u = pol(X, Y, 23.6 + k * 3.2, a - 27, sq), v = pol(X, Y, 23.6 + k * 3.2, a - 18, sq); line(poly([u, v], true), (i >> k) % 2 ? m[3] : m[2], 1.3); } }
  const bl = i => { const [x, y] = pol(X, Y, 37, i * 45, sq), k = i % 2, h = 27 + (y - Y) * .25, w = 5.4; gem([[x - w, y - 5], [x - w * .7, y - h * .72], [x, y - h], [x + w * .7, y - h * .72], [x + w, y - 5], [x, y + 1]], k ? mix('#4aa8d8', l, .3) : '#dcecf4', { table: .36, ty: 2, glow: l }); metal(`M${x - w - 1.6} ${y - 6} L${x + w + 1.6} ${y - 6} L${x + w * .5} ${y + 3} L${x - w * .5} ${y + 3}Z`, m, 1.2); };
  for (const i of [0, 1, 7]) bl(i); metal(E(12), m, 1.4); fill(E(9.4), '#e8fbff'); for (const i of [2, 6]) bl(i); ring(X, 36, 19, 6.4, -18, 2.6, m[2], 'back'); orb(X, 36, 12.4, '#2a78c8', '#e0fbff', () => line(blob([[38, 40], [46, 34], [54, 40], [62, 34]], true), al('#fff', .8), 1.8)); ring(X, 36, 19, 6.4, -18, 2.6, m[2], 'front'); for (const i of [3, 5, 4]) bl(i);
  back(() => { soft(X, 40, 44, l, .5); fill(poly([[46, 60], [30, 4], [70, 4], [54, 60]]), lin(0, 60, 0, 4, 0, al(l, .5), 1, al(l, 0))); });
}), { fx: [[86, 14, 9]] });

