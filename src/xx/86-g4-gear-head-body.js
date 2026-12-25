// 86-g4-gear-head-body.js — 裝備圖像：頭 22、身 22 與固定的頭冠、衣袍（docs/modules/gearicons.md）
// 玉冠與道袍沿用 86-g0s- 的範例，其餘在此。冠帽取正面或微俯，衣裳是攤開或掛起的空衣。
const XX = window.XX; if (!XX || !XX.gearIcons) return;
const { def, defFixed } = XX.gearIcons, TAU = Math.PI * 2, RAD = Math.PI / 180;

// ===== shared helpers =====
const X = (x, s) => s > 0 ? x : 100 - x, mx = (L, s) => s > 0 ? L : L.map(e => e.map((v, i) => i < 6 && i % 2 === 0 ? 100 - v : v));
/** Both sides: f(s) for s = 1 (as written) and −1 (mirrored about x = 50). */
const both = f => { f(-1); f(1); };
const pt = (K, d, s) => K.P(s < 0 ? K.mir(d) : d);
const cl = (K, d, c, s, q) => K.cloth(pt(K, d, s), c, Object.assign({}, q, q && q.folds ? { folds: mx(q.folds, s) } : 0));
const hm = (K, L, w, c, s, q) => K.hem(mx(L, s), s < 0 ? -w : w, c, q);
/** Pointed petal or plate: root (x, y), a degrees from up. */
const pet = (K, x, y, a, l, w) => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD), T = (u, v) => (x + u * w * c + v * l * s) + ' ' + (y + u * w * s - v * l * c); return K.P(`M${T(-.2, 0)} C${T(-.7, .36)} ${T(-.46, .72)} ${T(0, 1)} C${T(.46, .72)} ${T(.7, .36)} ${T(.2, 0)}Z`.replace(/e-\d+/g, '')); };
/** Metal band along a curve, with a pearl or fret row by grade. */
const band = (K, o, L, h, r, q) => { const M = o.mat, G = o.g; q = q || {}; K.metal(K.strip(L, 0, h), r || M.trim, { matte: !G, bevel: Math.min(2.4, h * .3) }); const m = K.offset(L, h / 2); if (q.plain) return; if (G >= 3) K.beads(m, q.n || 9, h * .22, q.c || '#fff2dc'); else if (G) K.meander(m, h * .42, K.ramp(r || M.trim)[0], .7); };
const taiji = (K, g, x, y, r, rim) => { K.metal(K.ell(x, y, r * 1.22), rim, { bevel: r * .25 }); K.fill(K.ell(x, y, r), '#f6f0e0'); g.fillStyle = '#1a1a26'; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, Math.PI / 2); g.arc(x, y + r / 2, r / 2, Math.PI / 2, -Math.PI / 2, true); g.arc(x, y - r / 2, r / 2, Math.PI / 2, -Math.PI / 2); g.fill(); K.fill(K.ell(x, y + r / 2, r * .17), '#1a1a26'); K.fill(K.ell(x, y - r / 2, r * .17), '#f6f0e0'); };
/** Strand of pearls hanging from (x, y). */
const drop = (K, o, x, y, len, r, sw, end) => { const L = [[x, y], [x + (sw || 0) * .6, y + len * .5], [x + (sw || 0), y + len]]; K.line(K.poly(K.curve(L, 8), true), K.al('#3a2a20', .7), .7); K.beads(L, Math.max(2, Math.round(len / (r * 2.5))), r, '#f6efe4'); K.ball(x + (sw || 0), y + len + r * 1.9, r * 1.6, end || o.mat.gem, { gloss: 1, sss: K.lit(end || o.mat.gem, .6) }); };
/** Dark inside of a cap or helmet. */
const hollow = (K, d, c) => { const p = K.P(d), b = p.b; K.fill(p, K.lin(0, b[1], 0, b[3], 0, '#0c0a12', 1, c || '#33283a')); K.line(p, '#0c0a12', 1); };
/** Plume of short curls: pompon. */
const pompon = (K, x, y, r, c) => { K.ball(x, y, r, K.shade(c, .3), { gloss: 0 }); for (let i = 0; i < 46; i++) { const a = K.rr(0, TAU), q = r * Math.sqrt(K.R()) * .95, u = x + Math.cos(a) * q, v = y + Math.sin(a) * q, k = (-.6 * (u - x) - .8 * (v - y)) / r; K.bit(u, v, a / RAD + 90, r * .36, r * .2, k > 0 ? K.lit(c, k * .6) : K.shade(c, -k * .5), { line: 0 }); } };
/** Gold work: bronze on a 凡 piece, brass on 黃, gold from 玄 up. */
const gd = o => ['bronze', 'brass', 'gold', 'gold', 'gold'][o.g];

/** Woven or gauze cone seen from slightly above. e = [apex x, apex y, rim x, rim y, rx, ry]. */
const cone = (K, g, e, c, q) => {
  const [ax, ay, cx, cy, rx, ry] = e, R = (a, t) => [ax + (cx + Math.cos(a) * rx - ax) * t, ay + (cy + Math.sin(a) * ry - ay) * t], L = []; for (let i = 0; i <= 26; i++) L.push(R(-.16 + i / 26 * (Math.PI + .32), 1));
  const sag = q.sag || 0, a = L[0], b = L[26], p = K.P(`M${ax} ${ay} Q${(ax + a[0]) / 2} ${(ay + a[1]) / 2 + sag} ${a.join(' ')} L${L.map(v => v.map(z => z.toFixed(2)).join(' ')).join(' L')} Q${(ax + b[0]) / 2} ${(ay + b[1]) / 2 + sag} ${ax} ${ay}Z`);
  K.solid(p, c, { bevel: 4, in() { q.in(R); g.fillStyle = K.lin(cx - rx, 0, cx + rx, 0, 0, K.al('#fff4d8', .12), .3, K.al('#fff4d8', .34), .5, K.al('#1b1430', 0), .78, K.al('#1b1430', .42), 1, K.al('#1b1430', .3)); g.fillRect(0, 0, 100, 100); } }); return { R, L };
};

// =====================================================================================================
// 頭
// =====================================================================================================
// 竹編斗笠: open bamboo weave over split ribs, bound rim, chin cord with a wooden toggle
def('head', '0:竹編斗笠', (g, K, o) => {
  const M = o.mat, G = o.g, c = ['#b0935c', '#cda85e', '#d8b060', '#dcb468', '#e6c47c'][G]; K.shadow(52, 90, 30, 4, .35);
  g.translate(50, 50); g.rotate(-.17); g.translate(-50, -50);
  for (const s of [-1, 1]) K.tube([[50 + s * 34, 66], [50 + s * 25, 82], [51, 90]], 1.9, 1.7, o.els[0] ? M.cord : '#8a5a3a'); K.ball(51, 90, 3, M.wood, { gloss: .4 }); K.tassel(51, 91, 8, 5, o.els[0] ? M.cord : '#8a5a3a');
  const q = cone(K, g, [50, 15, 50, 62, 46, 17], c, { sag: 3, in(R) {
    const dk = K.shade(c, .62), li = K.lit(c, .6), N = 17, arc = (t, a, b) => K.poly(Array.from({ length: 15 }, (_, i) => R(a + (b - a) * i / 14, t)), true);
    for (let j = 1; j <= 8; j++) { const t = j / 8.4; K.line(arc(t, -.2, Math.PI + .2), K.al(dk, .55), 1.5); K.line(arc(t - .022, -.2, Math.PI + .2), K.al(li, .75), .8); }
    for (const f of [1, -1]) for (let i = -6; i < N + 6; i++) { const L = []; for (let j = 0; j <= 7; j++) L.push(R(Math.PI * i / N + f * j / 7 * 1.15, .1 + .9 * j / 7)); K.line(K.poly(L, true), K.al(dk, .7), 1.5); K.line(K.poly(L.map(e => [e[0] - .4, e[1] - .4]), true), f > 0 ? li : c, .9); }
    for (let i = 0; i <= 6; i++) { const a = Math.PI * i / 6, L = [R(a, .05), R(a, 1)]; K.line(K.poly(L, true), K.shade(c, .7), 2.6); K.line(K.poly(L, true), K.lit(c, .28), 1.4); }
    if (G >= 3) K.relief(arc(.56, .1, Math.PI - .1), M.trim, 1.4);
  } });
  K.hem(q.L.slice(1, -1).reverse(), -5, G >= 2 ? M.trim[2] : '#8a6236', { pat: 'none', edge: G ? M.trim : '#d8b878' }); for (let i = 3; i < 25; i += 3) K.line(K.poly([q.L[i], [q.L[i][0], q.L[i][1] - 5.4]], true), K.al('#3a2412', .8), 1.1);
  K.solid(K.P('M42 25 C43 18 47 13 50 9 C53 13 57 18 58 25 C53 28.6 47 28.6 42 25Z'), G ? M.trim[2] : '#8a6236', { bevel: 2.4, mat: G ? 'metal' : '' }); if (G >= 2) K.stud(50, 20, 3, M.gem);
  if (o.leaf) for (const e of [[70, 50, 58, 22], [68, 52, 96, 19], [66, 49, 26, 17]]) K.leaf(e[0], e[1], e[2], e[3], 6.4, '#6f9a4e', { vein: 1, prof: 'lance', bend: 14 });
}, { fx: [[82, 26, 14], [16, 30, 12]] });

// 布巾: a kerchief wrapped tight over the crown, all folds running to the knot at the side
def('head', '1:布巾', (g, K, o) => {
  const M = o.mat, G = o.g, c = M.dye(o.els[0] ? K.mix('#8a5040', M.cord, .5) : '#94523c'); K.shadow(48, 90, 30, 4, .3);
  hollow(K, 'M15 60 C22 78 66 80 82 58 C62 50 34 50 15 60Z');
  K.ribbon([[80, 57], [90, 64], [86, 76], [95, 90]], t => 7 + 5 * t, c, { turns: 2 }); K.ribbon([[78, 59], [80, 72], [72, 82], [76, 96]], t => 7 + 6 * t, K.shade(c, .12), { turns: 2.4, ph: 1 });
  K.cloth(K.P('M13 58 C8 30 26 10 50 9 C74 8 88 28 86 54 C66 44 34 46 13 58Z'), c, { bevel: 7, brocade: G >= 2 ? ['cloud', M.trim[3], 14, .4] : null, folds: [[24, 24, 54, 26, 82, 50, 4.6], [44, 11, 70, 22, 84, 47, 4], [15, 42, 46, 32, 82, 52, 4.4], [66, 13, 80, 26, 85, 44, 3]], in() { K.soft(34, 24, 20, K.lit(c, .7), .45, .7); if (!G) { K.solid(K.P('M36 18 L52 15 L55 28 L38 32Z'), K.shade(c, .25), { bevel: 1, line: .8 }); K.stitch(K.P('M35 17 L53 14 L56.5 29 L37 33.4Z'), '#d8c49c'); } } });
  K.cloth(K.P('M11 56 C34 40 66 40 87 51 L85 63 C64 53 36 54 13 69Z'), K.lit(c, .1), { bevel: 4, folds: [[16, 62, 44, 48, 84, 58, 2.6], [30, 50, 56, 44, 84, 54, 2]] });
  if (G) K.stitch(K.P('M13 60 C36 45 64 45 86 55'), G > 1 ? M.trim[3] : '#ecd8a8'); if (G >= 2) K.stud(42, 53, 4.4, M.jade, M.trim);
  K.cloth(K.P('M76 48 C82 44 92 48 92 56 C92 64 82 68 77 64 C73 60 72 52 76 48Z'), K.lit(c, .06), { bevel: 4, folds: [[80, 48, 86, 55, 84, 65, 2.8]] });
}, { fit: .95, fx: [[18, 22, 13], [62, 84, 12]] });

// 青絲束髮帶: long blue-green silk tied in a bow, jade ring at the knot, embroidered tails
def('head', '2:青絲束髮帶', (g, K, o) => {
  const M = o.mat, G = o.g, c = M.dye(o.els[0] ? K.mix('#2f8a8c', M.cord, .45) : '#2f8a8c'), ed = G >= 2 ? M.trim[3] : K.lit(c, .5); K.shadow(50, 93, 28, 4, .3);
  K.ribbon([[47, 42], [36, 54], [38, 68], [24, 78], [20, 94]], t => 9 + 3 * t, K.shade(c, .1), { turns: 3, edge: ed }); K.ribbon([[53, 42], [66, 52], [62, 66], [76, 76], [78, 95]], t => 9 + 3 * t, c, { turns: 3, ph: 1.6, edge: ed });
  both(s => {
    K.fill(pt(K, 'M54 36 C64 20 84 14 92 24 C96 34 84 50 56 41Z', s), K.shade(c, .62));      // far inside of the loop
    cl(K, 'M52 33 C62 14 84 4 94 18 C96 24 94 30 90 33 C88 23 74 24 58 38Z', s < 0 ? K.lit(c, .08) : c, s, { silk: .5, folds: [[88, 16, 72, 16, 57, 35, 3.6], [80, 11, 66, 18, 55, 33, 2.4]] });
    cl(K, 'M53 39 C66 34 80 33 90 27 C95 31 92 44 80 47 C70 49 60 46 53 42Z', s < 0 ? c : K.shade(c, .08), s, { silk: .5, folds: [[84, 40, 70, 40, 57, 41, 2.8]] });
    const e = K.offset(mx([[56, 33], [70, 18], [86, 13], [93, 22]], s), 1.6 * s); K.line(K.poly(e, true), K.al(ed, .9), 1);
    if (G >= 2) K.line(pt(K, 'M58 41 C68 43 80 42 88 36', s), K.al(ed, .8), .9);
  });
  K.cloth(K.P('M43 31 C47 28 54 28 57 31 C60 36 60 41 57 46 C53 49 47 49 43 46 C40 41 40 36 43 31Z'), K.lit(c, .1), { bevel: 4, folds: [[47, 30, 46, 38, 47, 47, 2]] });
  if (G) { K.jade(K.ell(50, 38.6, 6.4), M.jade); K.metal(K.ell(50, 38.6, 3), M.trim, { bevel: 1 }); }
}, { fx: [[84, 62, 13], [15, 56, 12]] });

// 銀簪: silver pin, a five-petal plum blossom at the head with a spray of buds and three drop chains
def('head', '3:銀簪', (g, K, o) => {
  const M = o.mat, G = o.g, r = K.ramp(G ? 'silver' : ['#24242a', '#55555c', '#8d8c8e', '#bab8b4', '#dcd8d0']), A = K.axis(9, 91, 60, 40); K.shadow(54, 92, 28, 4, .3);
  const ch = (x, y, n, sw) => { for (let i = 0; i < n; i++) K.ring(x + sw * i / n, y + i * 4.6, 1.5, 2.4, 0, .9, r[3]); const X0 = x + sw, Y = y + n * 4.6; K.solid(K.P(`M${X0} ${Y - 2} C${X0 + 1} ${Y + 2} ${X0 + 4} ${Y + 4} ${X0 + 4} ${Y + 7} C${X0 + 4} ${Y + 12} ${X0 - 4} ${Y + 12} ${X0 - 4} ${Y + 7} C${X0 - 4} ${Y + 4} ${X0 - 1} ${Y + 2} ${X0} ${Y - 2}Z`), G ? (o.els[0] ? M.gem : '#7fb4c8') : '#8a8478', { gloss: G ? 1 : .3, bevel: 2 }); };
  ch(60, 58, 3, -1); ch(70, 60, 5, 0); ch(80, 56, 3, 1);
  K.bar(A, 0, A.len, .7, 2.5, r); K.line(A.line([[4, -.5], [A.len, -1]]), K.al('#ffffff', G ? .8 : .35), .8);
  K.tube([[56, 44], [44, 38], [36, 26]], 2.6, 1.4, r[2]); K.tube([[60, 40], [56, 24], [64, 9]], 2.4, 1.3, r[2]);
  for (const e of [[35, 24, 5], [44, 33, 3.6], [64, 9, 4.4], [55, 21, 3.4]]) { K.metal(K.ell(e[0], e[1], e[2]), r, { bevel: 1.4 }); K.ball(e[0], e[1], e[2] * .5, G ? '#f6efe8' : '#a8a49c', { gloss: .8 }); }
  for (let i = 0; i < 5; i++) { const a = i * 72 + 10, u = Math.sin(a * RAD), v = -Math.cos(a * RAD), x = 70 + u * 12.6, y = 40 + v * 12.6, p = K.blob([[x - v * 4.5 - u * 9, y + u * 4.5 - v * 9], [x - v * 10 + u, y + u * 10 + v], [x - v * 5 + u * 9, y + u * 5 + v * 9], [x + u * 7.4, y + v * 7.4], [x + v * 5 + u * 9, y - u * 5 + v * 9], [x + v * 10 + u, y - u * 10 + v], [x + v * 4.5 - u * 9, y - u * 4.5 - v * 9]]); K.metal(p, r, { bevel: 2.2, rot: i * .05 - .1, matte: !G }); K.engrave(K.P(`M${70 + u * 6} ${40 + v * 6} L${70 + u * 17} ${40 + v * 17}`), r[2], .8); }
  if (G >= 2) for (let i = 0; i < 5; i++) { const a = (i * 72 + 46) * RAD; K.ball(70 + Math.sin(a) * 17, 40 - Math.cos(a) * 17, 2, '#fbf4ec', { gloss: 1 }); }
  K.stud(70, 40, 5.4, G ? (o.els[0] ? M.gem : '#d85a6a') : '#8a8478', G >= 3 ? 'gold' : r);
}, { fx: [[86, 18, 13], [28, 60, 12]] });

// 狐尾髮簪: a full brush of fox tail hanging from a curved pin with a little silver fox mask
def('head', '5:狐尾髮簪', (g, K, o) => {
  const M = o.mat, G = o.g, c = G ? '#d8763a' : '#a87048', r = G ? (G >= 3 ? M.trim : K.ramp('silver')) : M.trim, w = '#fbf2e4'; K.shadow(56, 95, 26, 3, .3);
  const S = [[42, 30], [60, 36], [70, 52], [64, 72], [44, 84], [32, 94]], C = K.curve(S, 26), W = t => 5 + 26 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(t, .8) * .94)), .8) ;
  for (const pass of [0, 1]) for (let i = 0; i < 25; i++) { const t = i / 26, a = C[i], b = C[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, h = W(t) * .5, col = t > .7 ? w : t > .62 ? K.mix(c, w, .5) : c;
    for (let j = 0; j < 7; j++) { const f = (j - 3) / 3 + K.rr(-.1, .1), nx = -uy, ny = ux, x = a[0] + nx * h * f * .55, y = a[1] + ny * h * f * .55, L = 13 * K.rr(.85, 1.15), X0 = x + ux * L + nx * f * h * .62, Y = y + uy * L + ny * f * h * .62, p = K.lock(x, y, x + ux * L * .5 + nx * f * h * .5, y + uy * L * .5 + ny * f * h * .5, X0, Y, 2.3); if (!pass) { K.line(p, K.shade(c, .8), 1.8); continue; }
      const k = (nx * f) * -.6 + (ny * f) * -.8 + K.rr(-.22, .16); K.fill(p, K.lin(x, y, X0, Y, 0, K.shade(col, .3 - k * .25), 1, k > 0 ? K.lit(col, k * .7) : K.shade(col, -k * .5))); } }
  const A = K.axis(6, 66, 88, 10, -7); K.bar(A, 0, A.len - 4, .9, 2.4, r); K.collar(A, 44, 4.6, 5, r, { n: 2 });
  K.at(77, 19, 24, 1, () => { K.metal(K.P('M-11 -13 L-3 -7 L3 -7 L11 -13 C13 -4 10 3 5 7 L0 13 L-5 7 C-10 3 -13 -4 -11 -13Z'), r, { bevel: 2.4, matte: !G }); for (const s of [-1, 1]) { K.fill(K.P(`M${s * 9} -9 L${s * 4} -5 L${s * 8.6} -3Z`), K.al(r[0], .7)); K.fill(K.P(`M${s * 2} 1 L${s * 7} -2 L${s * 5.4} 2Z`), G ? M.gem : '#2a2024'); } K.fill(K.ell(0, 10, 1.6, 1.2), r[0]); if (G >= 2) K.stud(0, -3, 1.8, M.gem); });
  if (G) { K.line(K.P('M42 28 C38 34 34 36 30 44'), r[2], .9); K.ball(29.6, 46, 2.8, G >= 2 ? M.jade : '#f4ece0', { gloss: 1 }); }
}, { fit: .9, dy: -2, fx: [[84, 72, 13], [22, 24, 12]] });

// 雪蠶面紗: gauze worn by an unseen face: the bridge of the nose shows faintly through it, gathered at the ears, falling to a soft point; a snow moth at one side
def('head', '6:雪蠶面紗', (g, K, o) => {
  const M = o.mat, G = o.g, c = K.mix('#e8f0f6', o.els[0] ? o.el.a : '#cfe4f4', .22), r = K.ramp(G >= 3 ? 'gold' : 'silver'); K.shadow(50, 96, 20, 3, .2);
  both(s => { const L = [[X(86, s), 30], [X(94, s), 22], [X(95, s), 10], [X(88, s), 6], [X(84, s), 14], [X(85, s), 28]]; K.line(K.blob(L, true), r[0], 3); K.line(K.blob(L, true), r[3], 1.5); });
  const top = 'M13 30 C26 34 38 26 45 17 C48 14 52 14 55 17 C62 26 74 34 87 30', p = K.P(top + ' C86 46 84 58 77 67 C76 74 69 74 66 80 C62 89 57 87 50 97 C43 87 38 89 34 80 C31 74 24 74 23 67 C16 58 14 46 13 30Z');
  g.save(); g.globalAlpha = .8; K.cloth(p, c, { silk: .9, bevel: 5 }); g.restore();
  K.clip(p, () => {
    K.soft(50, 40, 22, '#e8b8a4', .34, 1.1); for (const s of [-1, 1]) { K.soft(50 + s * 17, 40, 12, '#48688c', .5, 1.5); K.soft(50 + s * 9, 47, 5, '#48688c', .55, .7); K.soft(50 + s * 22, 66, 14, '#48688c', .42, 1.2); } K.soft(50, 52, 6, '#48688c', .4, .5); K.soft(50, 73, 10, '#48688c', .55, .45);
    K.line(K.P('M48.6 18 C47 30 46.6 38 47 45'), K.al('#ffffff', .85), 2.4); K.soft(48, 47, 4, '#ffffff', .8);
    for (const s of [-1, 1]) for (const [a, b, d] of [[34, 40, 82], [31, 34, 70], [27, 27, 60]]) { const L = `M${50 + s * 36} 31 C${50 + s * a} 46 ${50 + s * b} ${d - 10} ${50 + s * (b - 12)} ${d + 4}`; K.line(K.P(L), K.al('#4a6a94', .6), 2.4); g.translate(1.2, -1); K.line(K.P(L), K.al('#ffffff', .95), 1.4); g.translate(-1, .8); }
  });
  const hem = K.P('M23 67 C24 74 31 74 34 80 C38 89 43 87 50 97 C57 87 62 89 66 80 C69 74 76 74 77 67'); K.line(hem, K.shade(c, .4), 3); K.line(hem, '#ffffff', 1.7); for (const e of G > 1 ? [[23, 69], [34, 82], [50, 97], [66, 82], [77, 69]] : [[50, 97]]) K.ball(e[0], e[1], 2.4, M.gem, { gloss: 1, sss: '#ffffff', line: .7 });
  K.line(K.P(top), r[0], 3.6); K.line(K.P(top), r[3], 1.9); K.stud(13.6, 30, 3.2, M.gem, r);
  K.at(85, 31, 24, 1.05, () => { for (const s of [-1, 1]) { K.leaf(s * 1.4, 1, s * 128, 13, 9, '#d6e4f2', { prof: 'oval', vein: 0, line: 1 }); K.leaf(s * 1.4, -1, s * 58, 17, 11, '#fdfcff', { prof: 'petal', vein: 3, vc: '#8aa4c4', line: 1.1 }); K.ball(s * 8.4, -6, 1.8, M.gem, { gloss: 1, line: .6 }); K.line(K.P(`M0 -6 Q${s * 3} -12 ${s * 7} -13`), r[1], 1.1); } K.solid(K.ell(0, 0, 2.5, 7), '#f4f0e4', { bevel: 1.6 }); });
}, { fit: .93, fx: [[14, 72, 12], [88, 74, 11]] });

// 紗帷斗笠: broad travelling hat worn aslant, long sheer gauze under the brim lifted by the wind
def('head', '7:紗帷斗笠', (g, K, o) => {
  const M = o.mat, G = o.g, c = K.mix('#eaf0ee', o.els[0] ? o.el.a : '#b4d8d4', .26), k = G >= 3 ? '#5a2030' : '#5a3c34', dk = '#2c3a48'; K.shadow(46, 96, 28, 3, .25);
  const gz = (d, a, q) => { const p = K.P(d); g.save(); g.globalAlpha = a; K.cloth(p, c, q); g.restore(); K.clip(p, () => { g.fillStyle = K.lin(20, 34, 40, 96, 0, K.al(dk, .6), .28, K.al(dk, .15), .7, K.al(dk, 0), 1, K.al('#fff', .25)); g.fillRect(0, 0, 100, 100); if (G >= 2) K.brocade([10, 56, 98, 98], 'cloud', '#fff', 14, .5); }); K.line(p, K.al('#24303a', .75), 1); };
  gz('M20 46 C40 48 62 42 80 34 C80 50 86 60 97 62 C88 72 78 68 70 78 C62 88 50 84 42 92 C34 88 26 90 18 86 C22 72 24 58 20 46Z', .5, { bevel: 2 });
  K.ribbon([[45, 46], [50, 60], [44, 72], [52, 84]], 3.6, M.cord, { turns: 2 });
  gz('M54 43 C66 41 78 36 87 28 C86 44 90 54 99 54 C94 68 84 64 80 74 C76 82 68 78 64 90 C60 86 58 88 55 87 C62 72 62 56 54 43Z', .84, { silk: .7, folds: [[64, 42, 72, 60, 62, 84, 4], [74, 38, 78, 58, 76, 74, 4], [82, 33, 84, 52, 94, 60, 3.6]] });
  gz('M9 48 C22 50 34 49 45 46 C46 62 42 74 45 90 C38 96 34 88 28 92 C22 97 18 90 12 93 C8 95 6 90 3 88 C9 76 12 62 9 48Z', .86, { silk: .7, folds: [[18, 50, 20, 70, 12, 91, 4.2], [28, 50, 30, 70, 25, 91, 4.4], [38, 48, 38, 68, 37, 90, 4]] });
  g.translate(50, 34); g.rotate(-.24); g.translate(-50, -32);
  const q = cone(K, g, [50, 6, 50, 31, 49, 14], k, { sag: 5, in(R) { for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; K.line(K.poly([R(a, .1), R(a, 1)], true), K.al(K.lit(k, .5), .7), .9); } for (const t of [.45, .72]) K.line(K.poly(Array.from({ length: 15 }, (_, i) => R(-.1 + i / 14 * (Math.PI + .2), t)), true), G >= 2 ? M.trim[2] : K.lit(k, .4), G >= 2 ? 1.5 : 1); } });
  band(K, o, q.L.slice(1, -1).reverse(), -3.4, M.trim, { plain: 1 });
  K.metal(K.P('M42 14 C44 9 56 9 58 14 C56 18 44 18 42 14Z'), M.trim, { bevel: 2 }); K.stud(50, 7.6, 3.8, M.gem);
}, { fit: .94, dy: 1, fx: [[88, 78, 12], [10, 26, 10]] });

// 道冠: crescent crown (偃月冠) of black lacquer, horns turned up, jade pin through it, cap and lappets
def('head', '8:道冠', (g, K, o) => {
  const M = o.mat, G = o.g, cl2 = o.cloud, k = cl2 ? '#5a2a72' : ['#5a4634', '#40282a', '#2c2430', '#2a1c3a', '#241a40'][G], tr = cl2 ? K.ramp(gd(o)) : M.trim; K.shadow(50, 93, 28, 4, .35);
  both(s => K.ribbon(mx([[66, 72], [76, 80], [74, 88], [82, 96]], s), 5, M.cord, { turns: 2, edge: G >= 2 ? tr[3] : null }));
  K.cloth(K.P('M24 74 C24 60 34 54 50 54 C66 54 76 60 76 74 L74 82 C60 88 40 88 26 82Z'), M.dye('#2f3a52'), { folds: [[36, 58, 32, 68, 33, 82, 3], [64, 58, 68, 68, 67, 82, 3]] });
  const A = K.axis(2, 58, 98, 48), pin = (a, b) => K.bar(A, a, b, 2.3, 2.5, M.jade, { grain: 'lacquer' }); pin(5, 40);
  const p = K.P('M7 19 C10 44 24 66 50 67 C76 66 90 44 93 19 C84 30 76 34 68 30 C64 18 58 11 50 9 C42 11 36 18 32 30 C24 34 16 30 7 19Z');
  K.solid(p, k, { bevel: 6, hi: K.lit(k, .5), lo: K.shade(k, .4), gloss: 0, in() {
    K.fill(K.P('M4 16 C14 44 30 50 50 48 C40 40 38 26 46 10 L30 10Z'), K.al('#fff4e0', .16)); K.fill(K.P('M8 26 C18 48 32 58 48 59 C34 54 22 44 14 28Z'), K.al('#ffffff', G ? .3 : .12));
    both(s => { K.relief(pt(K, 'M56 65 C60 50 60 32 52 14', s), tr, 1.4); K.relief(pt(K, 'M66 62 C73 52 74 42 68 34', s), tr, 1.4); if (G >= 2 || cl2) { K.scroll(X(74, s), 55, 14, s * 34, tr, 1.4, s); if (cl2 || G >= 3) K.scroll(X(84, s), 42, 11, s * 30, tr, 1.2, s); } });
  } });
  K.relief(K.P('M8 21 C16 33 25 36 33 31 C37 19 43 12.6 50 10.6 C57 12.6 63 19 67 31 C75 36 84 33 92 21'), tr, 2);
  band(K, o, [[24, 62], [36, 67.5], [50, 69], [64, 67.5], [76, 62]], 7, tr, { n: 8 });
  pin(72, 90); { const q = A.p(92, 0); K.at(q[0], q[1], 84, 1, () => K.jade(K.P('M0 6 C-3 3 -9 2 -8 -3 C-7 -7 -3 -6 0 -9 C3 -6 7 -7 8 -3 C9 2 3 3 0 6Z'), M.jade)); }
  if (cl2) { K.stud(50, 38, 7, M.gem, tr); } else taiji(K, g, 50, 39, 6.6, tr);
  if (G >= 2) K.stud(50, 15.4, 2.6, M.gem, tr);
}, { fit: .92, fx: [[86, 72, 12], [14, 74, 12]] });
// 蓮花冠: three tiers of gilded petals with rose enamel tips around a pearl, on a beaded ring, pin ending in a bud
def('head', '9:蓮花冠', (g, K, o) => {
  const M = o.mat, G = o.g, e = o.els[0] ? o.el.a : '#e87a94', r = K.ramp(G >= 3 ? 'gold' : 'silver'); K.shadow(50, 92, 28, 4, .35);
  const A = K.axis(3, 73, 97, 66); K.bar(A, 2, 94, 1.7, 1.9, r); K.metal(pet(K, 90, 66.6, 84, 11, 9), r, { bevel: 2 }); K.stud(6, 72.6, 3, M.gem, r);
  const P = (x, y, a, l, w, k) => { const p = pet(K, x, y, a, l, w); K.metal(p, r, { bevel: 2.6, in() { const t = [x + Math.sin(a * RAD) * l, y - Math.cos(a * RAD) * l]; K.fill(p, K.lin(x, y, t[0], t[1], 0, K.al(e, 0), .3, K.al(e, .3), 1, K.al(K.shade(e, k), .92))); K.fill(pet(K, x - l * .05, y - l * .06, a - 3, l * .78, w * .3), K.al('#ffffff', .3)); } }); K.line(p, r[3], 1); K.engrave(K.P(`M${x} ${y} L${x + Math.sin(a * RAD) * l * .82} ${y - Math.cos(a * RAD) * l * .82}`), e, .6); };
  for (const f of [[-26, -34], [26, 34], [-9, -13], [9, 13]]) P(50 + f[0] * .55, 66, f[1], 54, 26, .28); P(50, 64, 0, 58, 25, .2);
  K.ball(50, 34, 6, G >= 3 ? '#fff4dc' : M.gem, { gloss: 1, sss: '#ffffff' });
  for (const f of [[-1, -58, 45], [1, 58, 45], [-.7, -32, 45], [.7, 32, 45]]) P(50 + f[0] * 20, 70, f[1], f[2], 25, .1); P(50, 72, 0, 40, 27, 0);
  for (const f of [-1, 1]) P(50 + f * 22, 74, f * 74, 28, 17, 0); for (const f of [-1, 1]) P(50 + f * 12, 75, f * 24, 26, 19, 0);
  band(K, o, [[21, 71], [35, 77], [50, 79], [65, 77], [79, 71]], 9, r, { n: 9 });
}, { fit: .82, fx: [[84, 20, 13], [15, 24, 12]] });

// 星冠: midnight silk crown cut like a cloud head, the Dipper inlaid in lit pearls, star-tipped gold rays standing behind it
def('head', '10:星冠', (g, K, o) => {
  const M = o.mat, G = o.g, c = G >= 3 ? '#1c2a6e' : '#26386a', r = M.trim, l = o.els[0] ? o.el.light : '#fff2b8'; K.shadow(50, 95, 28, 4, .35);
  both(s => K.ribbon(mx([[72, 78], [84, 82], [80, 90], [88, 97]], s), 5, M.cord, { turns: 2, edge: r[3] }));
  const sp = (x, y, q) => { const L = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = i % 2 ? q * .34 : i % 4 ? q * .72 : q; L.push([x + Math.sin(a) * k, y - Math.cos(a) * k]); } K.gem(L, l, { table: .02 }); };
  for (const a of [-60, 60, -40, 40, -20, 20, 0]) { const n = Math.abs(a) % 40 ? 47 : 53 - Math.abs(a) * .06, u = Math.sin(a * RAD), v = -Math.cos(a * RAD); K.metal(pet(K, 50 + u * 14, 64 + v * 14, a, n - 14, 6.4), r, { bevel: 1.6 }); K.back(() => K.soft(50 + u * n, 64 + v * n, 9, l, .45)); sp(50 + u * n, 64 + v * n, Math.abs(a) % 40 ? 6.4 : 9); }
  const d = 'M25 84 C24 76 20 72 14 66 C6 56 14 42 27 46 C26 36 38 34 50 22 C62 34 74 36 73 46 C86 42 94 56 86 66 C80 72 76 76 75 84 C62 90 38 90 25 84Z';
  K.solid(K.P(d), c, { bevel: 6, hi: K.lit(c, .45), in() {
    K.soft(34, 52, 20, '#6a8af0', .6); for (let i = 0; i < 26; i++) K.fill(K.ell(K.rr(16, 84), K.rr(34, 80), K.rr(.3, .9)), K.al('#ffffff', .85));
    const D = [[22, 57], [32, 52], [41, 55], [50, 61], [53, 72], [70, 71], [72, 58]]; K.line(K.poly(D.concat([D[3]]), true), K.al(l, .8), 1.4); for (const e of D) { K.soft(e[0], e[1], 7, l, .7); K.ball(e[0], e[1], 3.2, l, { gloss: 1, line: .6 }); }
  } });
  K.relief(K.P(d), r, 2.2); band(K, o, [[22, 77], [36, 82.6], [50, 84], [64, 82.6], [78, 77]], 9.4, r, { n: 9, c: l }); K.stud(50, 40, 5, M.gem, r);
}, { fit: .97, fx: [[92, 78, 10], [8, 80, 10]] });

// 九梁冠: court crown, black gauze swept up and back under nine gold beams, cicada plaque, cords and ear guards
def('head', '11:九梁冠', (g, K, o) => {
  const M = o.mat, G = o.g, k = '#2a2028', r = K.ramp(gd(o)); K.shadow(50, 94, 28, 4, .35);
  both(s => { cord(K, pt(K, 'M76 70 C84 78 82 88 80 92', s), M.cord, 1.5); K.tassel(X(80, s), 88, 8, 6, M.cord); });
  const A = K.axis(4, 63, 96, 57); K.bar(A, 2, 90, 2, 2.2, r); K.stud(...A.p(3, 0), 3.4, M.gem, r); K.stud(...A.p(89, 0), 3.4, M.gem, r);
  const top = x => 20 - 12 * (1 - Math.pow((x - 50) / 36, 2));
  K.solid(K.P('M25 66 C18 50 13 36 13 23 C24 6 76 6 87 23 C87 36 82 50 75 66Z'), k, { bevel: 6, hi: '#5a4a58', in() { g.lineWidth = .4; g.strokeStyle = K.al('#c8b8d0', .25); g.beginPath(); for (let i = 0; i < 100; i += 2.2) { g.moveTo(i, 0); g.lineTo(i - 14, 70); g.moveTo(i, 0); g.lineTo(i + 14, 70); } g.stroke(); K.fill(K.P('M13 23 C24 6 76 6 87 23 C76 15 24 15 13 23Z'), K.al('#fff0e0', .2)); } });
  for (let i = -4; i <= 4; i++) { const t = i / 4; K.relief(K.P(`M${50 + t * 22} 66 C${50 + t * 27} 50 ${50 + t * 34} 36 ${50 + t * 34} ${top(50 + t * 34) + 2}`), r, 2.5); K.ball(50 + t * 34, top(50 + t * 34) + 1, 2.3, r[3], { gloss: 1 }); }
  both(s => { K.metal(pt(K, 'M73 62 C84 60 92 66 91 76 C88 84 78 84 76 76Z', s), r, { bevel: 2.4 }); K.scroll(X(80, s), 79, 10, s * 10, 'redgold', 1.2, s); });
  band(K, o, [[23, 62], [36, 67], [50, 68.6], [64, 67], [77, 62]], 12, r, { n: 11 });
  K.metal(K.P('M50 40 C54 44 58 44 62 50 C64 58 60 70 50 78 C40 70 36 58 38 50 C42 44 46 44 50 40Z'), r, { bevel: 3 }); both(s => K.engrave(pt(K, 'M51 54 C56 56 58 62 54 70', s), r[2], 1)); K.stud(50, 53, 4.4, M.gem, null, { rim: 0 }); both(s => K.ball(X(56, s), 49, 1.8, M.gem));
}, { fx: [[90, 34, 11], [10, 40, 11]] });

// 天師冠: the Five Peaks in stepped black lacquer edged with gold flames, sun mirror, yin-yang, two long talisman lappets
def('head', '12:天師冠', (g, K, o) => {
  const M = o.mat, G = o.g, r = K.ramp(G >= 3 ? 'gold' : 'brass'), k = '#3a1a20', red = K.mix('#b02a22', M.cord, o.els[0] ? .4 : 0); K.shadow(50, 95, 30, 4, .35);
  both(s => K.ribbon(mx([[72, 64], [86, 70], [82, 82], [94, 95]], s), t => 10 + 3 * t, red, { turns: 2, ph: s < 0 ? .5 : 0, edge: r[3] })); K.ribbon([[50, 70], [52, 80], [48, 88], [50, 97]], 9, K.shade(red, .1), { turns: 2, edge: r[3] });
  const pk = (x, y, w, h, c) => { const p = K.P(`M${x - w} ${y} C${x - w} ${y - h * .3} ${x - w * .5} ${y - h * .34} ${x - w * .62} ${y - h * .55} C${x - w * .3} ${y - h * .6} ${x - w * .3} ${y - h * .85} ${x} ${y - h} C${x + w * .3} ${y - h * .85} ${x + w * .3} ${y - h * .6} ${x + w * .62} ${y - h * .55} C${x + w * .5} ${y - h * .34} ${x + w} ${y - h * .3} ${x + w} ${y}Z`); K.solid(p, c, { bevel: 4, hi: K.lit(c, .4), in() { K.fill(K.P(`M${x - w} ${y} L${x - w * .5} ${y - h} L${x - w * .1} ${y - h} L${x - w * .3} ${y}Z`), K.al('#ffe8d0', .2)); } }); K.relief(p, r, 1.9); };
  pk(17, 62, 11, 34, K.lit(k, .05)); pk(83, 62, 11, 34, K.shade(k, .1)); pk(31, 64, 13, 47, K.lit(k, .05)); pk(69, 64, 13, 47, k); pk(50, 66, 17, 58, K.lit(k, .08));
  both(s => { K.ball(X(31, s), 47, 4, s < 0 ? '#f0f0f4' : '#f0a030', { gloss: 1 }); });
  K.back(() => K.soft(50, 7, 12, '#ffb050', .5 + .1 * G)); K.flame(50, 14, 11, 15, '#f08030'); K.ball(50, 11, 3.4, '#fff0c8', { gloss: 1 });
  band(K, o, [[7, 58], [28, 64], [50, 66], [72, 64], [93, 58]], 11, r, { n: 13 }); taiji(K, g, 50, 47, 9, r);
}, { fit: .96, fx: [[88, 24, 11], [12, 24, 11]] });

// 毗盧帽: red silk cap of five upright leaves, a lotus jewel on each, gold piping and broad side bands
def('head', '13:毗盧帽', (g, K, o) => {
  const M = o.mat, G = o.g, c = M.dye(o.els[0] ? K.mix('#b8322a', M.cord, .3) : '#b8322a'), y = '#e8b23c', r = K.ramp(gd(o)); K.shadow(50, 95, 28, 4, .35);
  both(s => { K.ribbon(mx([[74, 64], [83, 74], [80, 84], [86, 97]], s), 9, y, { turns: 2, edge: c }); });
  const lf = (x, y0, w, h, a, k) => { K.at(x, y0, a, 1, () => { const d = `M${-w} 0 L${-w * 1.06} ${-h * .5} C${-w * 1.05} ${-h * .74} ${-w * .34} ${-h * .8} 0 ${-h} C${w * .34} ${-h * .8} ${w * 1.05} ${-h * .74} ${w * 1.06} ${-h * .5} L${w} 0Z`, p = K.P(d); K.cloth(p, k, { bevel: 3.4, brocade: ['lotus', y, 9, .28] }); K.relief(p, r, 1.8);
    const q = w / 13; for (const e of [-62, 62, -32, 32, 0]) K.leaf(e * .05 * q, -h * .34, e, 11 * q, 6.4 * q, '#fbe0b0', { prof: 'lotus', vein: 0, tip: '#f0a0a0', line: .8 }); K.ball(0, -h * .62, 3.2 * q, M.gem, { gloss: 1 }); if (G >= 3) K.line(K.ell(0, -h * .62, 5.4 * q), r[3], 1); }); };
  lf(19, 66, 9, 40, -17, K.shade(c, .2)); lf(81, 66, 9, 40, 17, K.shade(c, .3)); lf(32, 68, 11.5, 52, -7, K.shade(c, .06)); lf(68, 68, 11.5, 52, 7, K.shade(c, .14)); lf(50, 70, 14, 62, 0, c);
  K.cloth(K.P('M12 62 C30 71 70 71 88 62 L85 80 C68 88 32 88 15 80Z'), y, { bevel: 4, brocade: G >= 2 ? ['diamond', K.shade(y, .5), 9, .5] : null }); K.relief(K.P('M12 63 C30 72 70 72 88 63'), r, 1.8); K.relief(K.P('M15 79 C32 87 68 87 85 79'), r, 1.8); K.stud(50, 77, 4.4, M.gem, r); both(s => K.stud(X(69, s), 74.6, 2.8, G >= 3 ? '#fff4e0' : M.jade, r));
}, { fit: .96, fx: [[90, 22, 11], [10, 24, 11]] });

// 獬豸冠: judge's crown. The one-horned beast in dark bronze over a black cap, curled mane, straight gaze
def('head', '14:獬豸冠', (g, K, o) => {
  const M = o.mat, G = o.g, b = K.ramp(['iron', 'bronze', 'bronze', '#3f7a72', '#357a84'][G]), r = M.trim, hn = '#f2e4c4'; K.shadow(50, 95, 28, 4, .35);
  both(s => K.ribbon(mx([[74, 78], [82, 84], [78, 90], [86, 98]], s), 5, M.cord, { turns: 2 }));
  both(s => { K.metal(pt(K, 'M70 42 C82 38 90 26 96 28 C96 42 88 54 74 56Z', s), b, { bevel: 2.6 }); K.fill(pt(K, 'M76 44 C84 40 89 34 93 32 C92 42 86 50 77 52Z', s), K.shade('#a85a4a', .2)); });
  both(s => { for (const e of [[80, 62, 9], [76, 74, 8.4], [66, 82, 7.4], [72, 28, 7.6], [80, 50, 7]]) { const x = X(e[0], s); K.metal(K.ell(x, e[1], e[2]), r, { bevel: 2.4 }); const p = new Path2D(); for (let i = 0; i <= 16; i++) { const t = i / 16, a = s * (t * 9) + 1, q = e[2] * .74 * (1 - t * .9); p.lineTo(x + Math.cos(a) * q, e[1] + Math.sin(a) * q); } K.engrave(p, r[2], 1.1); } });
  K.metal(K.P('M50 24 C64 24 76 32 76 44 C76 54 68 60 66 68 C64 78 58 84 50 84 C42 84 36 78 34 68 C32 60 24 54 24 44 C24 32 36 24 50 24Z'), b, { bevel: 5, in() { both(s => { K.soft(X(62, s), 40, 10, b[4], .3); K.soft(X(56, s), 58, 8, b[0], .5, 1.6); }); K.soft(46, 54, 8, b[4], .45, 1.8); } });
  both(s => { K.metal(pt(K, 'M54 45 C60 34 72 34 78 38 C74 43 66 44 60 50Z', s), r, { bevel: 2 }); g.save(); g.translate(X(63, s), 50); g.scale(s, 1); K.eye(0, 0, 5, G >= 3 ? o.el.glow : '#f0b030', { rot: -14, slit: 1 }); g.restore(); });
  K.metal(K.P('M50 62 C58 60 63 66 60 71 C56 74 53 73 50 75 C47 73 44 74 40 71 C37 66 42 60 50 62Z'), b, { bevel: 2 }); both(s => K.fill(K.ell(X(55.4, s), 69, 2, 1.4), '#0e0c10')); K.line(K.P('M50 75 L50 78 M39 79 C44 76 47 80 50 78 C53 80 56 76 61 79'), b[0], 1.4);
  const h = K.axis(50, 38, 55, 2, -7); K.solid(h.poly([[0, -7.4], [12, -6], [24, -3.6], [h.len, 0], [24, 3.6], [12, 6], [0, 7.4]]), hn, { bevel: 3, hi: '#fffaf0', in() { for (let u = 3; u < 32; u += 4) K.engrave(h.line([[u, -8], [u + 2.4, 0], [u, 8]]), hn, 1); if (G >= 3) K.soft(54, 6, 14, o.el.light, .8); } });
  K.metal(K.P('M38 38 C44 33 56 33 62 38 C58 44 54 42 50 47 C46 42 42 44 38 38Z'), r, { bevel: 1.8 }); K.stud(50, 38.6, 2.6, M.gem, null, { rim: 0 });
}, { fit: .92, fx: [[86, 14, 12], [13, 16, 11]] });

// 虎頭盔: war helm made as a tiger's head, the upper jaw is the brim, steel cheek guards and lamellar neck guard
def('head', '15:虎頭盔', (g, K, o) => {
  const M = o.mat, G = o.g, c = G ? '#e09a3c' : '#a88050', st = '#3a1c18', r = M.trim, w = '#fbf0dc'; K.shadow(50, 96, 32, 4, .4);
  both(s => { const p = pt(K, 'M66 48 L90 52 L95 88 C86 95 76 95 68 90Z', s); K.fill(p, '#3a1418'); K.clip(p, () => K.armor([64 - (s < 0 ? 60 : 0), 50, 98 - (s < 0 ? 60 : 0), 96], 'lamellar', 8.6, 'steel')); K.line(p, '#120a10', 1.2); hm(K, [[95.4, 86], [82, 92.4], [68, 89]], -4.4, M.cord, -s * -1, { pat: 'none' }); });
  hollow(K, 'M28 52 L72 52 L72 84 C62 92 38 92 28 84Z');
  both(s => { K.metal(pt(K, 'M70 50 L80 56 C80 72 76 84 66 93 C62 88 61 82 64 74 C68 66 68 58 66 52Z', s), 'steel', { bevel: 2.4 }); K.relief(pt(K, 'M74 58 C74 70 71 80 66 88', s), r, 1.4); });
  pompon(K, 50, 9, 7, M.cord);
  both(s => { K.solid(pt(K, 'M62 20 C62 6 80 0 88 10 C94 20 88 32 78 34Z', s), c, { bevel: 4 }); K.solid(pt(K, 'M70 20 C71 11 80 8 84 14 C87 20 84 26 78 28Z', s), '#8a4038', { bevel: 2, line: .5 }); });
  K.solid(K.P('M50 12 C70 11 84 22 86 40 C88 50 84 58 78 60 C68 56 60 58 50 58 C40 58 32 56 22 60 C16 58 12 50 14 40 C16 22 30 11 50 12Z'), c, { bevel: 7, in() {
    both(s => { for (const d of ['M87 32 C78 32 73 35 68 38 C75 39 80 40 88 42Z', 'M88 46 C80 45 74 47 70 50 C77 51 82 52 88 56Z', 'M70 12 C67 18 64 22 60 25 C68 24 73 21 78 17Z', 'M52 12 L58 12 C57 18 55 22 51 26Z']) K.fill(pt(K, d, s), st); K.soft(X(64, s), 32, 9, w, .7); });
    K.soft(50, 48, 14, w, .75, .6); K.line(K.P('M42 22 C47 24 53 24 58 22 M44 28 C48 30 52 30 56 28'), st, 2.6); for (let i = 0; i < 44; i++) { const x = K.rr(15, 85), y = K.rr(14, 58); K.line(K.P(`M${x} ${y} L${x + (x - 50) * .07} ${y + 2.6}`), K.al(i % 2 ? '#fff0d0' : st, .3), .5); }
  } });
  both(s => { K.line(pt(K, 'M56 38 C62 29 72 28 77 32', s), st, 3); g.save(); g.translate(X(66, s), 38); g.scale(s, 1); K.eye(0, 0, 5.4, G >= 2 ? '#ffd040' : '#d0a040', { rot: -10 }); g.restore(); });
  K.solid(K.P('M50 40 C56 40 59 42 57 46 C55 49 52 50 50 52 C48 50 45 49 43 46 C41 42 44 40 50 40Z'), '#6a2a2c', { bevel: 2, gloss: .8 });
  both(s => { K.solid(pt(K, 'M50 52 C56 48 68 50 70 56 C68 62 56 62 50 57Z', s), w, { bevel: 2.4 }); for (const e of [[58, 55], [63, 54], [61, 57]]) K.fill(K.ell(X(e[0], s), e[1], .7), st); K.solid(pt(K, 'M60 59 C63 60 66 60 68 58.4 C68 66 66 71 63 74 C61 69 60 64 60 59Z', s), '#fffaf0', { bevel: 1.6 }); });
  K.metal(K.P('M50 15 C55 18 56 22 54 28 L50 33 L46 28 C44 22 45 18 50 15Z'), r, { bevel: 1.8 }); K.stud(50, 22.6, 3.2, M.gem, null, { rim: 0 });
}, { fit: .92, fx: [[92, 40, 10], [8, 44, 10]] });

// 鳳翅盔: bright ridged bowl, two wings of gilt feathers sweeping up from the temples, red plume, scale aventail
def('head', '16:鳳翅盔', (g, K, o) => {
  const M = o.mat, G = o.g, r = K.ramp(G >= 3 ? 'gold' : 'brass'), s0 = M.blade, red = M.cord; K.shadow(50, 96, 30, 4, .4);
  K.tuft(50, 18, 8, 25, 8, red, { spread: 26, n: 40, grav: .2 });
  hollow(K, 'M30 58 L70 58 L70 86 L30 86Z', '#4a1a20');
  both(s => { const p = pt(K, 'M66 58 L78 56 C84 68 88 80 88 92 C80 96 72 94 64 88 C66 78 68 68 66 58Z', s); K.fill(p, '#4a1a20'); K.clip(p, () => K.armor([p.b[0], 56, p.b[2], 96], 'scale', 8, s0)); K.line(p, '#120a10', 1.2); hm(K, [[88.6, 89], [78, 92.6], [64, 86]], 4.4, red, s, { pat: 'none' }); });
  K.metal(K.P('M22 60 C20 40 32 20 50 16 C68 20 80 40 78 60 C62 52 38 52 22 60Z'), s0, { bevel: 4, in() { both(s => { K.engrave(pt(K, 'M56 18 C66 32 70 44 69 56', s), s0[2], 1.2); }); } });
  K.metal(K.P('M46 18 L54 18 C57 32 58 44 57 54 L43 54 C42 44 43 32 46 18Z'), r, { bevel: 2 });
  both(s => { const L = [[76, 60, 52, 32, 12], [76, 57, 40, 42, 12], [75, 54, 29, 49, 12], [74, 51, 18, 52, 11], [73, 48, 8, 46, 10]]; for (const e of L.reverse()) { const p = pet(K, X(e[0], s), e[1], s * e[2], e[3], e[4]); K.metal(p, r, { bevel: 2 }); K.engrave(K.P(`M${X(e[0], s)} ${e[1]} L${X(e[0], s) + s * Math.sin(e[2] * RAD) * e[3] * .86} ${e[1] - Math.cos(e[2] * RAD) * e[3] * .86}`), r[2], .9); } for (const e of [[74, 60, 48, 20, 9], [72, 57, 26, 23, 9]]) K.metal(pet(K, X(e[0], s), e[1], s * e[2], e[3], e[4]), G >= 3 ? 'redgold' : 'silver', { bevel: 1.6 }); K.stud(X(74, s), 58, 5, M.gem, r); });
  K.metal(K.P('M18 60 C36 48 64 48 82 60 L79 68 C62 57 38 57 21 68Z'), r, { bevel: 2.6 }); K.metal(K.P('M50 40 C54 46 60 47 60 54 C58 60 54 61 50 67 C46 61 42 60 40 54 C40 47 46 46 50 40Z'), r, { bevel: 2.2 }); K.stud(50, 54, 4.2, M.gem, null, { rim: 0 }); K.collar(K.axis(50, 24, 50, 10), 0, 4, 9, r, { n: 3 });
}, { fit: .87, dy: 2, fx: [[88, 80, 11], [12, 80, 11]] });

// 龍角盔: blackened steel, dragon brow and snout over the face, branching horns, ridge of fins, blue whiskers
def('head', '17:龍角盔', (g, K, o) => {
  const M = o.mat, G = o.g, s0 = K.tint('dark', o.els[0] ? o.el.a : '#3a6a9a', .28), r = M.trim, hn = G >= 3 ? '#f0d89a' : '#d8c8a8', gl = o.els[0] ? o.el.glow : '#7fe0ff'; K.shadow(50, 96, 30, 4, .4);
  both(s => { K.tube(mx([[79, 24], [90, 26], [98, 17]], s), 6.4, 1.2, hn, { n: 10 }); K.tube(mx([[80, 19], [88, 14], [91, 4]], s), 5, 1, hn, { n: 10 }); K.tube(mx([[72, 30], [66, 14], [69, 3]], s), 6, 1, hn, { n: 10 }); K.tube(mx([[60, 40], [77, 32], [80, 18], [76, 1]], s), 12, 1.6, hn, { n: 20 }); for (const e of [[70, 33.4], [75.6, 28]]) K.line(K.P(`M${X(e[0] - 4, s)} ${e[1] - 5} L${X(e[0] + 3, s)} ${e[1] + 4}`), K.shade(hn, .5), 1); });
  g.translate(50, 94); g.scale(.86, .86); g.translate(-50, -94);
  both(s => { for (const e of [[78, 54, 66, 20], [80, 62, 84, 19], [79, 70, 104, 18], [76, 78, 124, 17]]) K.metal(pet(K, X(e[0], s), e[1], s * e[2], e[3], 11), s0, { bevel: 2 }); });
  hollow(K, 'M28 48 L72 48 L70 84 C60 92 40 92 30 84Z');
  both(s => { K.metal(pt(K, 'M70 46 L84 50 C86 68 78 84 66 95 C62 88 62 80 66 72 C70 64 70 56 68 50Z', s), s0, { bevel: 3 }); K.relief(pt(K, 'M77 56 C77 70 72 80 66 88', s), r, 1.3); });
  const p = K.P('M16 52 C14 30 30 14 50 13 C70 14 86 30 84 52 C74 48 68 54 62 60 L58 74 C54 80 46 80 42 74 L38 60 C32 54 26 48 16 52Z'); K.metal(p, s0, { bevel: 5, in() { K.armor([14, 12, 86, 44], 'scale', 10, s0[2]); g.fillStyle = K.lin(16, 12, 84, 60, 0, K.al('#fff', .3), .45, K.al('#fff', 0), 1, K.al('#000', .5)); g.fillRect(0, 0, 100, 100); } });
  for (const e of [[50, 16, 16], [50, 26, 13], [50, 35, 10]]) K.metal(pet(K, e[0], e[1] + 4, 0, e[2], e[2] * .8), r, { bevel: 1.8 });
  both(s => { K.metal(pt(K, 'M53 46 C62 36 78 34 90 40 C84 46 76 47 70 50 C64 53 58 55 53 52Z', s), r, { bevel: 2.4 }); const e = pt(K, 'M57 57 C62 53 69 52 74 53 C70 58 63 60 57 57Z', s); K.fill(e, K.lin(0, 52, 0, 60, 0, '#ffffff', 1, gl)); K.line(e, '#0a0c14', 1.2); if (G >= 2) K.front(() => K.soft(X(66, s), 56, 8, gl, .4)); });
  K.metal(K.P('M50 44 C54 50 56 58 56 64 C62 66 62 74 56 76 C53 78 47 78 44 76 C38 74 38 66 44 64 C44 58 46 50 50 44Z'), s0, { bevel: 2.6 }); both(s => { K.fill(K.ell(X(54.4, s), 71.6, 2.2, 1.6), '#05060a'); K.solid(pt(K, 'M56 76 L61 73 L60 84Z', s), '#fbf4e4', { bevel: 1 }); K.front(() => K.wisp(mx([[58, 70], [72, 72], [84, 66], [94, 74]], s), 3.4, gl, .9, '#fff', .3)); }); K.stud(50, 45, 3, M.gem, r);
}, { fit: .93, dy: 3, fx: [[90, 84, 10], [10, 84, 10]] });

/** Small phoenix from the front, wings half open: chest at (x, y), size s. */
const phoenix = (K, x, y, s, r, e) => K.at(x, y, 0, s, () => { for (const f of [-1, 1]) for (const q of [[78, 20, 7], [58, 24, 7], [38, 25, 7]]) K.metal(pet(K, f * 2, 0, f * q[0], q[1], q[2]), r, { bevel: 1.4, line: .9 }); K.metal(K.P('M0 12 C-7 8 -8 -2 -4 -8 C-6 -14 -3 -19 1 -19 C5 -19 6 -15 5 -12 L10 -11 L5 -8 C8 -2 7 8 0 12Z'), r, { bevel: 2 }); for (const a of [-26, 0, 26]) { K.metal(pet(K, 0, -18, a, 9, 3.4), r, { bevel: .8, line: .8 }); } K.fill(K.ell(1.6, -14.4, 1.1), '#1a0a0a'); K.ball(0, 2, 3, e, { gloss: 1 }); });
// 鳳冠: kingfisher-blue dome crowded with pearls, a gold phoenix rising at the front, pearl strings at both sides
def('head', '18:鳳冠', (g, K, o) => {
  const M = o.mat, G = o.g, r = K.ramp(gd(o)), bl = o.els[0] ? K.mix('#1f7ab8', M.gem, .35) : '#1f7ab8', red = '#d8303a'; K.shadow(50, 96, 28, 3, .35);
  both(s => { for (const e of [[79, 66, 22, 4], [85, 63, 26, 6], [73, 69, 17, 2]]) drop(K, o, X(e[0], s), e[1], e[2], 1.7, s * e[3], e[0] === 79 ? red : M.gem); });
  both(s => { for (const e of [[82, 60, 74, 20], [82, 54, 56, 22], [79, 46, 40, 22]]) { const p = pet(K, X(e[0] - 6, s), e[1], s * e[2], e[3], 12); K.solid(p, bl, { bevel: 2 }); K.relief(p, r, 1.4); } });
  const d = K.P('M20 66 C16 38 30 18 50 16 C70 18 84 38 80 66 C64 74 36 74 20 66Z'); K.solid(d, bl, { bevel: 8, hi: '#6cc4f0', in() { for (let j = 0; j < 4; j++) for (let i = -3; i <= 3; i++) { const x = 50 + (i + (j % 2) * .5) * 12, y = 64 - j * 12.5; for (let k = 0; k < 5; k++) K.fill(K.ell(x + Math.sin(k * 1.257) * 3.4, y - Math.cos(k * 1.257) * 3.4, 2.4), K.lit(bl, .4)); K.ball(x, y, 1.7, '#fff', { gloss: 1, line: .5 }); } } }); K.relief(d, r, 1.8);
  K.beads([[20, 58], [21, 40], [32, 23], [50, 17], [68, 23], [79, 40], [80, 58]], 19, 2.3, '#fbf4ea');
  both(s => { phoenix(K, X(27, s), 47, .5, r, red); });
  for (const a of [-34, 34, -17, 17, 0]) { K.metal(pet(K, 50 + a * .1, 36, a, 32 - Math.abs(a) * .12, 8), r, { bevel: 1.6 }); const x = 50 + a * .1 + Math.sin(a * RAD) * 23, y = 36 - Math.cos(a * RAD) * 23; K.ball(x, y, 2.4, a % 34 ? bl : red, { gloss: 1 }); }
  phoenix(K, 50, 46, 1.02, r, red); drop(K, o, 50, 59, 6, 1.5, 0, red);
  band(K, o, [[18, 62], [34, 69.6], [50, 72], [66, 69.6], [82, 62]], 8, r, { n: 13 }); for (const x of [32, 41, 59, 68]) K.stud(x, 82 - Math.abs(x - 50) * .12, 2.2, x % 2 ? red : bl, r); K.stud(50, 80, 4, red, r);
}, { fit: .95, fx: [[92, 18, 10], [8, 20, 10]] });

const PG = ['#1e0a2c', '#54246c', '#9a58b0', '#eab0d8', '#fff2e4'];      // 紫金: gold alloy with a purple bloom
// 紫金冠: tall warlord's crown of purple gold, a flame plate between two wings, a pair of long pheasant plumes
def('head', '19:紫金冠', (g, K, o) => {
  const M = o.mat, G = o.g, r = G ? PG : M.trim, au = K.ramp(G ? 'gold' : 'iron'); K.shadow(50, 95, 26, 4, .4);
  both(s => { const c = '#cf8a48', W = 11, pf = t => Math.min(1, .3 + t * 5) * Math.pow(1 - t, .62), M2 = K.leaf(X(60, s), 46, s * 4, 62, W, c, { prof: pf, bend: s * 74, vein: 0, tip: '#e8b878', line: 1.2 }), n = M2.length - 1;
    for (let i = 1; i < n * 5; i++) { const t = i / 5, k = t | 0, a = M2[k], b = M2[k + 1], f = t - k, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, h = pf(t / n) * W * .5; for (const v of [-1, 1]) K.line(K.P(`M${x} ${y} L${x + ux * h * .9 - v * uy * h * .92} ${y + uy * h * .9 + v * ux * h * .92}`), i % 5 < 2 ? '#3c1a16' : K.al(v * s < 0 ? '#fbe0b0' : '#7a4020', .5), i % 5 < 2 ? .9 : .5); }
    K.line(K.poly(M2, true), '#fff0d0', 1); });
  both(s => { for (const e of [[74, 72, 62, 30, 13], [73, 68, 46, 34, 13], [71, 64, 30, 34, 12]]) { const p = pet(K, X(e[0], s), e[1], s * e[2], e[3], e[4]); K.metal(p, au, { bevel: 2 }); } });
  both(s => K.metal(pt(K, 'M50 70 C56 50 60 40 70 32 C72 42 80 46 82 40 C86 54 82 66 74 76Z', s), r, { bevel: 3 }));
  both(s => K.scroll(X(68, s), 66, 20, s * 14, au, 1.8, s));
  K.metal(K.P('M50 12 C54 22 64 28 64 42 C64 56 58 66 50 74 C42 66 36 56 36 42 C36 28 46 22 50 12Z'), r, { bevel: 4 }); K.relief(K.P('M50 21 C54 29 59 33 59 43 C59 53 55 60 50 66 C45 60 41 53 41 43 C41 33 46 29 50 21Z'), au, 1.8);
  K.stud(50, 45, 7, M.gem, au); K.ball(50, 29, 2.6, '#fff4e0'); K.ball(50, 59, 2.2, '#fff4e0');
  band(K, o, [[22, 70], [36, 76.6], [50, 78.6], [64, 76.6], [78, 70]], 11, au, { n: 9, c: G ? '#e8a8f0' : null }); both(s => { K.ball(X(80, s), 76, 4.4, au[2], { gloss: 1 }); });
}, { fit: .86, dy: 2, fx: [[90, 82, 11], [10, 82, 11]] });

// 緊箍: plain gold hoop seen from above, its two ends rolled into facing crescents at the brow
def('head', '20:緊箍', (g, K, o) => {
  const M = o.mat, G = o.g, r = K.ramp(G ? 'gold' : 'brass'), gl = o.els[0] ? o.el.glow : '#ffd870'; K.shadow(50, 88, 38, 5, .45);
  const E = (a0, a1, rx, ry, cy) => { const L = []; for (let i = 0; i <= 26; i++) { const a = (a0 + (a1 - a0) * i / 26) * RAD; L.push([50 + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return L; };
  { const p = K.strip(E(176, 364, 42, 21, 48), -.5, 9.5, 40); K.fill(p, K.lin(8, 0, 92, 0, 0, r[1], .3, r[0], .55, r[2], .75, r[3], 1, r[1])); K.line(p, r[0], 1.2); K.line(K.poly(E(178, 362, 41.4, 20.4, 57.4), true), K.al(r[3], .8), 1); }
  const f = (a0, a1) => { const p = K.strip(E(a0, a1, 43, 22, 50), -6.4, 6.4, 40); K.fill(p, K.lin(6, 0, 94, 0, 0, r[1], .1, r[3], .2, r[4], .3, r[3], .46, r[2], .6, r[1], .74, r[2], .84, r[3], .92, r[2], 1, r[1])); K.clip(p, () => { K.line(K.poly(E(a0, a1, 43, 22, 45.4), true), K.al(r[4], .9), 1.6); K.line(K.poly(E(a0, a1, 43, 22, 55.4), true), K.al(r[0], .65), 2.4); if (G >= 3) K.line(K.poly(E(a0, a1, 43, 22, 50.4), true), K.al(r[1], .7), 1); }); K.line(p, r[0], 1.3); };
  f(-4, 74); f(106, 184);
  both(s => { K.metal(pt(K, 'M58 66 C54 68 52 72 52 77 C54 84 64 84 70 78 C78 70 78 54 70 44 C64 37 55 38 53 44 C52 50 57 53 60 50 C63 50 65 54 65 60 C65 64 62 66 58 66Z', s), r, { bevel: 3.6 }); K.engrave(pt(K, 'M58 45 C67 43 72 56 70 66 C68 73 63 77 58 77', s), r[2], 1); });
  both(s => { if (G >= 2) for (const a of [24, 40]) { const x = 50 + s * Math.cos(a * RAD) * 43, y = 50 + Math.sin(a * RAD) * 22; K.scroll(x, y + 4, 9, 0, r[0], 1, s); } });
  if (G >= 3) { K.front(() => { K.soft(50, 60, 16, gl, .55); K.spark(24, 46, 9, '#ffffff'); }); }
}, { fit: .92, fx: [[84, 22, 13], [16, 22, 12]] });

// 束髮紫金冠: three-pronged crown bound around a black topknot, jewelled band, long pin and pompon tassels
def('head', '21:束髮紫金冠', (g, K, o) => {
  const M = o.mat, G = o.g, r = G ? PG : M.trim, au = K.ramp(G ? 'gold' : 'iron'), hr = '#241c2a', red = o.els[0] ? M.cord : '#d0342c'; K.shadow(50, 96, 26, 3, .35);
  both(s => { cord(K, pt(K, 'M78 66 C88 70 88 80 86 86', s), red, 1.4); K.tassel(X(86, s), 84, 12, 8, red); pompon(K, X(86, s), 83, 5.4, red); });
  // topknot and the drawn-up hair under the crown
  const hair = (d, L) => { const p = K.P(d); K.solid(p, hr, { bevel: 5, hi: '#5a4a68', in() { for (const e of L) { K.line(K.P(e), K.al('#a890c0', .55), .9); } } }); };
  hair('M20 92 C20 76 30 68 50 68 C70 68 80 76 80 92 C62 98 38 98 20 92Z', ['M28 92 C28 80 38 74 46 70', 'M38 94 C38 82 44 76 49 70', 'M50 95 L50 70', 'M62 94 C62 82 56 76 52 70', 'M72 92 C72 80 62 74 55 70']);
  hair('M50 9 C64 9 71 20 68 32 C66 42 60 48 50 48 C40 48 34 42 32 32 C29 20 36 9 50 9Z', ['M36 34 C34 22 42 13 52 13', 'M40 40 C38 26 46 18 58 16', 'M46 44 C46 32 54 24 65 24', 'M54 45 C56 38 60 34 67 33']);
  const A = K.axis(4, 54, 96, 44); K.bar(A, 3, 88, 2, 2.2, au); K.stud(...A.p(3, 0), 3, M.gem, au); { const q = A.p(88, 0); K.metal(pet(K, q[0] - 1, q[1], 84, 11, 10), au, { bevel: 2 }); }
  both(s => { K.metal(pt(K, 'M54 66 C58 54 62 46 66 40 C68 30 76 22 86 18 C84 26 86 30 82 38 C80 50 78 60 74 70Z', s), r, { bevel: 3 }); K.relief(pt(K, 'M60 64 C64 54 70 44 72 38 C74 32 78 27 82 24', s), au, 1.5); });
  K.metal(K.P('M50 18 C52 28 60 32 59 42 C58 52 60 60 62 70 L38 70 C40 60 42 52 41 42 C40 32 48 28 50 18Z'), r, { bevel: 3 }); K.relief(K.P('M50 26 C51 34 55 38 54 46 C53 56 55 62 56 68 M50 26 C49 34 45 38 46 46 C47 56 45 62 44 68'), au, 1.4);
  K.stud(50, 45, 4.6, M.gem, au); K.ball(50, 34, 2, '#fff4e0');
  band(K, o, [[24, 64], [36, 69], [50, 70.6], [64, 69], [76, 64]], 11, au, { n: 9 }); K.stud(50, 76, 5, '#e04050', au); both(s => K.stud(X(64, s), 74.4, 3.2, '#48c0a8', au));
}, { fit: .93, fx: [[90, 12, 11], [11, 18, 11]] });

// fixed head pieces
defFixed('eq_hd_01', { cat: 'head', base: '0:竹編斗笠', leaf: 1 });
// 青絲束髮玉冠: a plain drum of jade over a tied topknot, blue silk tails
defFixed('eq_hd_02', (g, K, o) => {
  const M = o.mat, hr = '#262032', b = M.dye('#2f7a9c'), j = '#9ed0b8'; K.shadow(50, 92, 28, 4, .3);
  g.translate(50, 50); g.scale(1.16, 1.16); g.translate(-50, -43.5);
  both(s => K.ribbon(mx([[64, 60], [77, 64], [74, 74], [84, 84]], s), t => 6 + 3 * t, s < 0 ? K.lit(b, .1) : b, { turns: 3, ph: s, edge: K.lit(b, .5) }));
  K.solid(K.P('M50 6 C62 6 70 16 67 28 L33 28 C30 16 38 6 50 6Z'), hr, { bevel: 5, hi: '#5a5070', in() { for (const e of ['M37 28 C35 18 42 10 52 9', 'M44 28 C43 20 50 13 60 12', 'M53 28 C54 22 59 18 66 19']) K.line(K.P(e), K.al('#a0a0c8', .6), .9); } });
  const A = K.axis(5, 52, 95, 42); K.bar(A, 0, 84, 1.8, 2, 'silver');
  K.jade(K.P('M29 25 C40 30 60 30 71 25 C69 40 70 54 74 68 C60 76 40 76 26 68 C30 54 31 40 29 25Z'), j, { bevel: 5, in() { both(s => { for (const x of [7, 16]) K.engrave(pt(K, `M${50 + x * 1.1} 74 C${50 + x} 56 ${50 + x} 42 ${50 + x * 1.05} 26`, s), j, 1.2); }); K.fill(K.P('M34 24 C36 40 34 56 31 72 L38 74 C40 56 40 40 39 24Z'), K.al('#ffffff', .4)); } });
  K.ribbon([[25, 62], [38, 68], [50, 69.6], [62, 68], [75, 62]], 6, b, { turns: 1, tail: 0, edge: K.lit(b, .5) }); K.metal(K.P('M50 40 C57 44 59 50 56 56 C53 61 47 61 44 56 C41 50 43 44 50 40Z'), 'silver', { bevel: 1.8 }); K.stud(50, 51, 4.2, M.gem, null, { rim: 0 }); { const q = A.p(87, 0); K.jade(K.ell(q[0], q[1], 5), j); }
}, { cat: 'head', base: '4:玉冠', fit: .88, fx: [[84, 20, 10], [16, 22, 11]] });
defFixed('eq_hd_03', { cat: 'head', base: '8:道冠', cloud: 1 });

// =====================================================================================================
// 身
// =====================================================================================================
const WT = ['#cfc4aa', '#e6dfcc', '#f0ece0', '#f6f0e0', '#fdf8ea'];
/** Crossed collar, left over right. w = width of the band, e = [x, y] where it ends, k = colour of the under-collar. */
const cross = (K, o, c, w, e, k) => { const wt = k || WT[o.g], [x, y] = e; if (wt !== 'none') { K.hem([[61, 11], [55, 24], [47, 35]], w * .5, wt, { pat: 'none', edge: wt }); } K.hem([[64.5, 12], [58, 27], [50, 39]], w, c, { pat: 'none' }); if (wt !== 'none') K.hem([[39, 11], [46, 25], [58, 39]], -w * .5, wt, { pat: 'none', edge: wt }); K.hem([[35.6, 12.6], [42, 28], [x, y]], -w, c, { pat: 'none' }); };
const neck = (K, c, d) => K.solid(K.P(d || 'M38 13 C44 8 56 8 62 13 L58 25 L42 25Z'), K.shade(c, .45), { bevel: 2 });
/** Armour panel: dark ground, plates, broad light from the upper left. */
const plate = (K, g, p, kind, z, r) => { const b = p.b; K.fill(p, kind === 'shanwen' ? K.ramp(r)[1] : '#1a1218'); K.clip(p, () => { K.armor(b, kind, z, r); g.fillStyle = K.lin(b[0], b[1], b[2], b[3], 0, K.al('#fff4d8', .28), .4, K.al('#fff4d8', 0), .55, K.al('#1b1430', 0), 1, K.al('#1b1430', .5)); g.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); }); K.line(p, '#120c14', 1.2); };
/** Round mirror plate. */
const mirror = (K, g, x, y, r, rim, face) => { K.metal(K.ell(x, y, r), rim, { bevel: r * .24 }); const p = K.ell(x, y, r * .74); K.fill(p, K.lin(x - r, y - r, x + r, y + r, 0, face[2], .25, face[4], .4, face[3], .55, face[2], .68, face[1], .85, face[3], 1, face[2])); K.clip(p, () => K.fill(K.P(`M${x - r} ${y + r * .2} L${x + r * .2} ${y - r} L${x + r * .55} ${y - r} L${x - r * .6} ${y + r * .6}Z`), K.al('#fff', .45))); K.line(p, rim[0], .8); };
/** Beast mask, front view, for shoulders and belts. */
const mask = (K, x, y, s, r, e, rot) => K.at(x, y, rot || 0, s, () => { const k = '#1a0c10'; for (const f of [-1, 1]) for (const a of [[-1, 34, 9], [0, 62, 9], [2, 94, 9], [5, 124, 8]]) K.metal(pet(K, f * 7, a[0], f * a[1], a[2], 7), r, { bevel: 1.2, line: .8 }); K.metal(K.P('M0 -9 C5 -12 9 -11 11 -7 C13 -1 11 3 9 7 C7 12 -7 12 -9 7 C-11 3 -13 -1 -11 -7 C-9 -11 -5 -12 0 -9Z'), r, { bevel: 2.4 });
  K.fill(K.P('M-7 4 C-3 2 3 2 7 4 C7 9 4 11 0 11 C-4 11 -7 9 -7 4Z'), k); for (const f of [-1, 1]) { K.fill(K.P(`M${f * 1.6} -1 L${f * 9} -4 C${f * 8} 1 ${f * 4} 2 ${f * 1.6} -1Z`), k); K.fill(K.ell(f * 5.2, -1.4, 1.4), e); K.relief(K.P(`M${f} -2 C${f * 3} -6 ${f * 7} -7 ${f * 11} -7`), r, 2.2); K.fill(K.P(`M${f * 3} 3.4 L${f * 6} 3.6 L${f * 4.6} 8Z M${f * 2} 10.6 L${f * 4} 10 L${f * 3} 7Z`), '#fff6e4'); } K.metal(K.ell(0, 1.4, 3.6, 2.5), r, { bevel: 1, line: .8 }); });
/** Silk cord along a path: dark edge, lit core. */
const cord = (K, p, c, w) => { K.line(p, K.shade(c, .6), w * 1.6); K.line(p, c, w); K.line(p, K.al(K.lit(c, .6), .7), w * .3); };
/** Belt with n plaques along a curve. */
const belt = (K, o, L, h, c, n, f) => { K.hem(L, h, c, { pat: 'none' }); const C = K.curve(K.offset(L, h / 2), n + 1); for (let i = 1; i <= n; i++) f(C[i][0], C[i][1], i); };

// 粗布短打: hemp work jacket, sleeves rolled above the elbow, patches, a rope for a belt, short frayed skirt
def('body', '0:粗布短打', (g, K, o) => {
  const M = o.mat, G = o.g, c = M.dye(o.els[0] ? K.mix('#9a7448', M.cord, .25) : '#a07c50'), dk = K.shade(c, .4), wt = WT[G]; K.shadow(50, 94, 32, 4, .4); neck(K, c);
  both(s => { cl(K, 'M63 14 C75 16 84 22 88 32 L96 52 C92 60 83 64 76 62 L66 46Z', c, s, { folds: [[74, 22, 82, 36, 88, 50, 4], [70, 28, 74, 42, 80, 56, 3.6]] }); cl(K, 'M74 55 C82 57 90 53 94 46 L98.5 53 C95 62 86 67.5 77 65.5Z', K.lit(c, .22), s, { folds: [[78, 60, 88, 60, 95, 52, 2]], bevel: 3 }); });
  K.cloth(K.P('M40 13 L62 13 C68 14 71 17 71 24 L69 52 L80 87 L74 85 L70 90 L64 87 L58 91 L48 88 L46 50Z'), c, { folds: [[62, 60, 66, 72, 71, 88, 4.4], [56, 60, 57, 74, 59, 88, 3]] });
  K.cloth(K.P('M38 13 C32 14 29 17 29 24 L31 52 L20 88 L27 86 L32 91 L38 88 L45 92 L51 88 L57 90 L56 52 L60 38 L50 26Z'), c, { folds: [[38, 60, 34, 74, 29, 87, 4.4], [47, 60, 46, 74, 46, 90, 3.6], [36, 24, 38, 36, 40, 48, 3]] });
  cross(K, o, dk, 6, [60, 50], wt); if (G < 2) { K.solid(K.P('M24.6 72 L36 70 L39 83 L26 85Z'), K.mix(c, '#5a6a72', .5), { bevel: 1, line: .8 }); K.stitch(K.P('M24 71 L37 69 L40 84 L25 86Z'), '#e8dcc0'); K.solid(K.P('M61 28 L69 27 L69 37 L62 38Z'), K.mix(c, '#7a4a38', .5), { bevel: 1, line: .8 }); K.stitch(K.P('M60 27 L70 26 L70 38 L61 39Z'), '#e8dcc0'); } else both(s => { hm(K, [[95, 47], [88, 54], [75, 56.4]], 4, dk, s); K.scroll(X(66, s), 84, 13, s * 8, M.trim, 1.3, s); });
  for (const y of [50, 54.6]) K.rope([[29.5, y], [42, y + 3], [58, y + 3], [70.6, y]], 4.4, G ? '#c8a060' : '#b89868'); K.rope([[43, 57], [38, 66], [41, 78]], 3.4, '#b89868'); K.rope([[44, 57], [49, 67], [46, 75]], 3.4, '#a88858'); K.ball(43.6, 56, 4, '#c0a070', { gloss: 0 });
  if (G) K.stud(56, 55.6, 3, G > 1 ? M.jade : M.trim[2], M.trim); if (o.guard) both(s => { K.leather(pt(K, 'M62 15 C74 13 85 20 88 32 C80 36 70 34 63 28Z', s), M.leather, { stitch: [pt(K, 'M64 17 C74 16 82 22 85 31', s)] }); });
}, { fit: .97, fx: [[88, 78, 12], [12, 78, 11]] });

// 俠客勁裝: close-fitting wanderer's jacket, laced leather bracers, one shoulder guard, slung strap, red scarf
def('body', '1:俠客勁裝', (g, K, o) => {
  const M = o.mat, G = o.g, c = M.dye(o.els[0] ? K.mix('#33465c', M.cord, .2) : '#33465c'), lt = G ? M.leather : '#7a5c40', red = M.dye(o.els[0] ? M.cord : '#a83028'); K.shadow(50, 95, 28, 4, .4);
  cl(K, 'M50 50 L66 50 C72 66 78 80 82 92 C72 96 60 95 52 92Z', K.shade(c, .3), 1, { folds: [[62, 58, 68, 76, 74, 93, 4]] }); cl(K, 'M50 50 L66 50 C72 66 78 80 82 92 C72 96 60 95 52 92Z', K.shade(c, .2), -1, { folds: [[62, 58, 68, 76, 74, 93, 4]] });
  both(s => { cl(K, 'M64 17 C76 18 83 26 85 38 L93 70 L81 74 L68 46Z', c, s, { folds: [[74, 26, 79, 40, 84, 56, 3.6], [71, 34, 74, 46, 80, 58, 3]] }); K.leather(pt(K, 'M77 53 C82 54 87 52 90 49 L96 74 C93 79 86 80 82 78Z', s), lt, { bevel: 3 }); for (const e of [[79, 58, 90.6, 54], [80.6, 65, 92.6, 61], [82, 72, 94.4, 68]]) { K.line(pt(K, `M${e[0]} ${e[1]} L${e[2]} ${e[3]}`, s), K.shade(lt, .7), 2.6); K.line(pt(K, `M${e[0]} ${e[1]} L${e[2]} ${e[3]}`, s), G ? M.trim[3] : K.lit(lt, .4), 1.1); } });
  K.cloth(K.P('M36 15 C44 11 56 11 64 15 C70 18 71 24 70 30 C69 38 65 44 65 53 L35 53 C35 44 31 38 30 30 C29 24 30 18 36 15Z'), c, { brocade: G >= 2 ? ['diamond', K.lit(c, .5), 9, .4] : null, folds: [[38, 26, 38, 38, 42, 50, 3], [60, 28, 60, 40, 58, 51, 3]] });
  K.hem([[62, 14], [58, 28], [43, 52]], 5, K.shade(c, .5), { pat: 'none' }); K.cloth(K.P('M40 56 L60 56 L64 90 L55 94 L38 90Z'), K.lit(c, .06), { folds: [[46, 60, 45, 76, 45, 91, 3], [55, 60, 56, 76, 57, 92, 2.6]] });
  K.leather(K.P('M29 21 L36 16 L70 47 L68 55Z'), lt, { bevel: 2 }); K.metal(K.rrect(44, 28, 8, 8, 2), M.trim, { bevel: 1.6, matte: !G });
  K.leather(K.P('M32 48 C44 52 56 52 68 48 L70 59 C58 63 42 63 30 59Z'), K.shade(lt, .2), { bevel: 3, stitch: [K.P('M32 50.4 C44 54 56 54 68 50.4'), K.P('M31 57 C43 60.6 57 60.6 69 57')] }); K.metal(K.P('M50 46 C56 46 57 49 62 50 C64 54 62 58 58 59 C55 63 45 63 42 59 C38 58 36 54 38 50 C43 49 44 46 50 46Z'), M.trim, { matte: !G, bevel: 2 }); K.stud(50, 54.4, 3.6, G ? M.gem : '#6a5a4a', null, { rim: 0 });
  K.leather(K.P('M17 24 C21 14 32 11 41 15 L38 28 C31 26 24 30 18 38 C15 33 15 28 17 24Z'), lt, { bevel: 4, stitch: [K.P('M19 32 C23 25 31 22 37 24')] }); for (const e of [[22, 24], [28, 19.6], [35, 18]]) K.ball(e[0], e[1], 1.6, M.trim[3]);
  K.cloth(K.P('M37 18 C36 10 44 6 51 7 C60 6 66 12 64 19 C58 25 44 26 37 18Z'), red, { bevel: 4, folds: [[40, 14, 50, 22, 62, 16, 3], [42, 9, 52, 16, 62, 11, 2.4]] }); K.ribbon([[60, 20], [70, 26], [66, 36], [75, 45]], 6, red, { turns: 2 });
}, { fit: .97, fx: [[88, 26, 11], [12, 84, 11]] });

// 青衫: a scholar-wanderer's long plain gown aired on a bamboo pole, sleeves out along it, hem moving
def('body', '2:青衫', (g, K, o) => {
  const M = o.mat, G = o.g, c = M.dye(o.els[0] ? K.mix('#4a8f8a', M.cord, .3) : '#4a8f8a'), dk = K.shade(c, .45); K.shadow(50, 96, 24, 3, .3);
  const A = K.axis(0, 16.6, 100, 13.6); K.rope([[50, 1], [50, 9]], 2.4, '#b89868'); K.bar(A, 1, 99, 2.6, 2.6, '#a8b060', { grain: 'bamboo', step: 16 });
  both(s => { cl(K, 'M60 10 L88 10.6 C91 11 92 13 92 16 L94 45 C88 50 80 47 74 50 C70 48 67 44 66 38Z', c, s, { brocade: G >= 2 ? ['wave', K.lit(c, .5), 9, .3] : null, folds: [[74, 13, 76, 30, 75, 47, 4], [84, 13, 86, 30, 86, 46, 4]] }); hm(K, [[95, 39], [86, 43], [73, 44.4]], 5.4, dk, s, { pat: 'none' }); });
  K.cloth(K.P('M44 10 L62 10 C67 11 69 14 69 20 L69 60 C70 72 76 82 82 90 C74 94 66 88 58 92 L46 91Z'), K.shade(c, .06), { folds: [[62, 40, 62, 66, 70, 90, 4.4], [55, 46, 54, 70, 56, 90, 3]] });
  K.cloth(K.P('M56 10 L38 10 C33 11 31 14 31 20 L31 62 C30 74 26 84 24 92 C34 97 44 89 56 94 L57 60 L60 40 L50 24Z'), c, { brocade: G >= 2 ? ['wave', K.lit(c, .5), 9, .3] : null, folds: [[38, 34, 38, 62, 32, 92, 4.6], [47, 40, 46, 66, 45, 91, 4], [37, 14, 39, 24, 41, 32, 2.4]] });
  if (o.bamboo) for (const e of [[36, 88, 38, 46], [70, 86, 63, 60], [80, 44, 84, 17]]) { const a = [e[0], e[1]], b = [e[2], e[3]]; K.line(K.poly([a, b], true), '#dcecc0', 1.5); for (const t of [.38, .72, 1]) for (const f of [128, 152, 186, 216, 238]) K.bit(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, f, 8.6, 2.6, '#dcecc0', { line: 0 }); }
  hollow(K, 'M39 10 C44 14 55 14 61 10 L52 26 L48 26Z', K.shade(c, .6)); cross(K, o, dk, 5, [59, 50], WT[G]); K.line(K.P('M58 48 C59 64 58 78 57 93'), K.shade(c, .6), 1.2);
  K.ribbon([[56, 50], [63, 58], [60, 68], [65, 78]], 3.4, G ? M.cord : dk, { turns: 2 }); K.ribbon([[56, 50], [54, 60], [57, 68], [53, 76]], 3.4, G ? M.cord : dk, { turns: 2, ph: 1 }); K.knot(57, 50, 4, G ? M.cord : dk);
  hm(K, [[25, 88], [34, 91], [44, 86.6], [57, 89.6]], 5, dk, 1, { pat: 'none' });
}, { fx: [[90, 72, 13], [12, 72, 12]] });

// 儒衫: cream scholar's gown (襴衫), round black collar, sleeves as deep as the gown, a seam band at the knee, silk cord
def('body', '3:儒衫', (g, K, o) => {
  const M = o.mat, G = o.g, c = o.els[0] ? K.mix(WT[G], o.el.a, .16) : WT[G], dk = G >= 3 ? '#1c2440' : '#262430', bro = G >= 2 ? ['cloud', K.shade(c, .3), 12, .3] : null; K.shadow(50, 97, 36, 3, .4); neck(K, c, 'M39 10 C44 5 56 5 61 10 L59 18 L41 18Z');
  both(s => { cl(K, 'M62 12 C74 14 82 19 86 30 L99 74 C94 84 82 90 70 85 C71 70 69 56 64 44Z', c, s, { brocade: bro, folds: [[76, 22, 85, 46, 88, 84, 4.6], [70, 28, 76, 52, 78, 86, 4.4], [81, 24, 90, 48, 95, 76, 3]] }); hm(K, [[99, 71], [92, 81], [82, 85], [70, 82.4]], 7, dk, s); });
  K.cloth(K.P('M39 9 C44 16 56 16 61 9 C70 11 73 16 72 26 L69 50 L76 93 C62 97.6 38 97.6 24 93 L31 50 L28 26 C27 16 30 11 39 9Z'), c, { brocade: bro, folds: [[36, 48, 34, 70, 31, 94, 4.6], [45, 50, 44, 72, 43, 96, 4], [56, 50, 57, 72, 58, 96, 4], [65, 48, 67, 70, 70, 94, 4.4]] });
  K.hem([[27.4, 72], [40, 75.4], [60, 75.4], [72.6, 72]], 3, K.shade(c, .22), { pat: 'none', edge: K.shade(c, .5) }); K.hem([[24.6, 88], [38, 91.4], [62, 91.4], [75.4, 88]], 7, dk);
  K.hem([[36, 9.6], [41, 18], [50, 21], [59, 18], [64, 9.6]], -5.4, dk, { pat: 'none' }); K.line(K.P('M63 17 C69 26 70 36 69 46'), K.shade(c, .55), 1.2); K.ball(65, 18, 2.2, G ? M.trim[3] : dk);
  K.rope([[30.6, 46], [42, 50], [58, 50], [69.4, 46]], 4, M.cord); K.knot(44, 51, 5.4, M.cord); for (const e of [[41, 78], [48, 72]]) { cord(K, K.P(`M44 55 Q${e[0] + 1} 62 ${e[0]} ${e[1]}`), M.cord, 1.5); K.tassel(e[0], e[1] - 2, 11, 7, M.cord); } if (G) K.jade(K.ell(60, 57, 4.4), M.jade); if (G) K.fill(K.ell(60, 57, 1.5), K.shade(M.jade, .6));
}, { fit: .96, fx: [[88, 14, 12], [12, 14, 12]] });

/** Patchwork strips of a kasaya inside the current clip: columns fanning from (x, y), rows as arcs. */
const fields = (K, g, x, y, as, rs, c, w, r) => { for (const a of as) { const p = K.P(`M${x} ${y} L${x + Math.cos(a * RAD) * 130} ${y + Math.sin(a * RAD) * 130}`); K.line(p, K.shade(c, .55), w * 1.4); K.line(p, c, w); if (r) K.line(p, r, w * .22); } as.forEach((a, i) => { const b = as[i + 1]; if (b == null) return; for (const q of rs) { const R = q + (i % 2 ? 9 : 0), p = new Path2D(); p.arc(x, y, R, a * RAD, b * RAD); K.line(p, K.shade(c, .55), w * 1.4, 'butt'); K.line(p, c, w, 'butt'); if (r) K.line(p, r, w * .22, 'butt'); } }); };
// 袈裟: ochre patchwork wrapped under one arm and thrown over the other shoulder, ring and hook, grey robe beneath
def('body', '5:袈裟', (g, K, o) => {
  const M = o.mat, G = o.g, c = M.dye(o.els[0] ? K.mix('#d08a34', M.cord, .2) : '#d08a34'), st = M.dye('#8a3324'), gr = M.dye('#7a7468'); K.shadow(50, 96, 30, 4, .4); neck(K, gr);
  cl(K, 'M64 14 C76 17 84 26 86 40 L93 70 C88 78 78 80 72 76 L64 46Z', gr, -1, { folds: [[76, 26, 82, 46, 84, 72, 4], [70, 32, 74, 52, 78, 74, 4]] }); hm(K, [[93.6, 68], [84, 74], [72, 73]], 4.6, K.shade(gr, .45), -1, { pat: 'none' });
  K.cloth(K.P('M36 14 L64 14 L72 50 L78 92 C62 97 38 97 24 92 L30 50Z'), gr, { folds: [[36, 60, 32, 78, 30, 92, 4]] }); cross(K, o, K.shade(gr, .5), 5, [58, 46]);
  const p = K.P('M58 12 C70 9 84 16 88 30 C93 46 95 66 92 84 C82 92 68 88 58 90 C44 93 34 90 26 86 C22 74 22 62 24 54 C38 54 50 44 56 30 C58 24 58 18 58 12Z');
  K.cloth(p, c, { bevel: 6, in() { fields(K, g, 74, -14, [62, 76, 88, 101, 114, 126, 138], [44, 66, 88, 108], st, 2.9, G >= 2 ? M.trim[3] : null); if (G >= 2) K.brocade([24, 10, 96, 94], 'lotus', M.trim[3], 11, .35); }, folds: [[82, 26, 88, 50, 84, 84, 5], [72, 24, 72, 52, 64, 86, 5], [64, 28, 56, 54, 40, 86, 5]] });
  K.hem([[58, 12], [57.4, 26], [48, 44], [24, 54]], -6, st, { pat: 'none' }); K.hem([[25.6, 80], [40, 85], [58, 84], [76, 84], [92.6, 78]], 6.4, st);
  K.line(K.P('M66 26 C62 34 60 38 58 42'), M.cord, 2.6); K.metal(K.ell(56, 47, 7.4), M.trim, { bevel: 2 }); K.fill(K.ell(56, 47, 4.2), K.shade(c, .5)); K.line(K.ell(56, 47, 4.2), M.trim[0], .8); K.tassel(56, 53, 13, 7, M.cord);
}, { fit: .97, fx: [[88, 14, 12], [11, 86, 11]] });

// 鶴氅: cloak of white crane feathers in three falls, black flight feathers at the hem, crimson crown clasp
def('body', '6:鶴氅', (g, K, o) => {
  const M = o.mat, G = o.g, w = o.els[0] ? K.mix('#f2f0ea', o.el.a, .12) : '#f2f0ea', bk = '#2a2a36', ln = M.dye(o.els[0] ? M.cord : '#3a5a78'); K.shadow(50, 96, 36, 4, .4);
  K.cloth(K.P('M40 18 L60 18 L66 90 L34 90Z'), K.shade(ln, .25), { brocade: G >= 2 ? ['cloud', M.trim[3], 11, .4] : null, folds: [[46, 30, 45, 60, 42, 90, 4], [54, 30, 55, 60, 58, 90, 4]] }); K.line(K.P('M50 20 L50 90'), K.shade(ln, .7), 1);
  both(s => {
    for (let i = 0; i < 7; i++) { const t = i / 6, x = 57 + t * 27, y = 62 - t * 8; K.feather(X(x, s), y, s * (180 - 4 - t * 24), 34 - t * 2, 10.5, bk, { line: 1 }); }
    cl(K, 'M57 16 C70 18 80 30 85 46 C90 58 92 64 92 70 C80 74 68 76 58 74 C57 54 56 34 57 16Z', K.shade(w, .16), s, { line: .6 });
    for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) { const n = 4, t = i / n, y = 53 - k * 15, wd = 27 - k * 6; K.feather(X(58 + t * wd, s), y - t * 4 + (k ? 0 : 0), s * (180 - 3 - t * (30 + k * 6)), 25 - k * 1.5, 10.4 - k * .8, i % 2 ? w : K.shade(w, .07), { line: .8 }); }
  });
  K.furTrim([[36, 22], [38, 11], [50, 8], [62, 11], [64, 22]], 10, '#fbf8f2', { n: 26 });
  both(s => K.ribbon(mx([[52, 27], [58, 38], [54, 50], [60, 62]], s), 4.4, M.cord, { turns: 2 })); K.metal(pet(K, 50, 34, 0, 20, 14), M.trim, { bevel: 2 }); K.stud(50, 25, 4.6, o.els[0] && !o.els.includes('wood') ? M.gem : '#d8262e', null, { rim: 0 });
  if (G >= 2) both(s => { K.scroll(X(56, s), 34, 10, s * 40, M.trim, 1.3, s); });
}, { fit: .91, fx: [[90, 24, 12], [10, 26, 12]] });

// 雲錦長衫: round-collared court gown of cloud brocade, medallions, jade-plaque belt, striped sea-and-cliff hem
def('body', '7:雲錦長衫', (g, K, o) => {
  const M = o.mat, G = o.g, c = M.dye(o.els[0] ? K.mix('#a8283e', M.cord, .4) : '#a8283e'), au = K.ramp(gd(o)), dk = '#22264a'; K.shadow(50, 97, 28, 3, .4); neck(K, c, 'M39 11 C44 6 56 6 61 11 L58 18 L42 18Z');
  const sea = f => { ['#e86a5a', '#f0b84a', '#4ab088', '#3a88d0', '#6a50b0'].forEach((q, i) => f(i, q)); };
  both(s => { cl(K, 'M62 13 C73 14 81 20 83 30 L93 74 C90 79 82 80 78 77 L67 46Z', c, s, { brocade: ['cloud', au[3], 11, .34], folds: [[75, 24, 80, 48, 85, 76, 4], [71, 34, 75, 54, 81, 75, 3]] }); hm(K, [[93.4, 71], [86, 75.4], [77.4, 73.6]], 6, dk, s); });
  const p = K.P('M38 12 C44 17 56 17 62 12 C69 13 72 18 72 25 L70 50 L79 92 C62 97 38 97 21 92 L30 50 L28 25 C28 18 31 13 38 12Z');
  K.cloth(p, c, { brocade: ['cloud', au[3], 13, .36], folds: [[36, 60, 32, 72, 29, 82, 4], [64, 60, 68, 72, 71, 82, 4], [58, 60, 59, 72, 60, 82, 3]], in() {
    sea((i, q) => { const L = []; for (let x = 16; x <= 86; x += 5) L.push([x, 74 + i * 3.6 + Math.sin(x * .9) * 1.6]); const b = K.blob(L, true); K.line(b, K.shade(q, .5), 4.2); K.line(b, q, 3.2); K.line(b, K.lit(q, .5), .7); }); K.fill(K.P('M18 91 L82 91 L82 99 L18 99Z'), dk);
    for (const x of [30, 50, 70]) { K.solid(K.P(`M${x - 8} 94 L${x - 5} 82 L${x - 2} 86 L${x} 76 L${x + 3} 85 L${x + 6} 80 L${x + 9} 94Z`), '#2f7a9a', { bevel: 1.4 }); } for (const x of [40, 60, 24, 77]) K.line(K.P(`M${x - 5} 91 a5 5 0 0 1 10 0 M${x - 2.6} 91 a2.6 2.6 0 0 1 5.2 0`), '#e8f4ff', 1.2);
  } });
  const md = (x, y, r) => { K.fill(K.ell(x, y, r), K.shade(c, .35)); K.relief(K.ell(x, y, r), au, 1.5); K.scroll(x - r * .1, y + r * .75, r * 1.5, 0, au, 1.3); K.scroll(x + r * .1, y - r * .75, r * 1.5, 180, au, 1.3); K.ball(x, y, r * .2, M.gem, { gloss: 1 }); }; md(50, 33, 9.4); both(s => md(X(35, s), 65, 6.4));
  K.hem([[37, 11.6], [41, 18], [50, 20.6], [59, 18], [63, 11.6]], -4.4, dk, { pat: 'none', edge: 'gold' }); K.line(K.P('M63 17 C68 26 69 38 69 48'), au[3], 1.1); for (const e of [[64, 19], [68, 30]]) K.ball(e[0], e[1], 1.7, au[3], { gloss: 1 });
  belt(K, o, [[29.4, 47], [42, 50.6], [58, 50.6], [70.6, 47]], 7.4, dk, 5, (x, y, i) => { K.metal(K.rrect(x - 3.6, y - 3.4, 7.2, 6.8, 1.2), au, { bevel: 1 }); K.jade(K.rrect(x - 2.5, y - 2.3, 5, 4.6, .8), M.jade, { bevel: 1 }); });
}, { fit: .98, fx: [[90, 20, 12], [10, 22, 12]] });

// 羽衣霓裳: dancer's dress, feather cape over a closed bodice, rainbow gauze skirt opening like a bell, floating stole
def('body', '8:羽衣霓裳', (g, K, o) => {
  const M = o.mat, G = o.g, a = o.els[0] ? o.el.a : '#f29ab8', w = '#fdf4f0', au = K.ramp(G >= 3 ? 'gold' : 'silver'); K.shadow(50, 97, 36, 3, .3);
  both(s => K.ribbon(mx([[54, 22], [70, 8], [88, 6], [94, 20], [84, 34], [92, 50], [90, 66], [98, 80]], s), t => 7 - 2.6 * t, K.mix(a, '#fff', s < 0 ? .3 : .15), { turns: 5, n: 34, ph: s, edge: au[3] }));
  const P = [[-3, '#7a8ae0'], [3, '#6a70c8'], [-2, '#5ac0c8'], [2, '#4aa8c0'], [-1, '#f2c070'], [1, '#e8b060'], [0, a]];
  for (const [i, q] of P) { const x = 50 + i * 3.2, X0 = 50 + i * 11.4, z = 8.6; g.save(); K.cloth(K.P(`M${x - 5} 42 L${x + 5} 42 C${X0 + z * .4} 58 ${X0 + z} 80 ${X0 + z * 1.2 + i * 1.2} ${94 - i * i * .7} C${X0 + z * .4} ${98 - i * i * .7} ${X0 - z * .4} ${93 - i * i * .7} ${X0 - z * 1.2 + i * 1.2} ${95 - i * i * .7} C${X0 - z} 80 ${X0 - z * .4} 58 ${x - 5} 42Z`), K.mix(q, w, .22), { silk: .8, bevel: 3, folds: [[x, 48, X0 - 2, 70, X0 + i, 92 - i * i * .7, 3]], in() { g.fillStyle = K.lin(0, 48, 0, 96, 0, K.al(w, .6), .5, K.al(w, 0), 1, K.al(K.shade(q, .2), .5)); g.fillRect(0, 40, 100, 60); } }); g.restore(); }
  g.save(); g.translate(50, 14); g.scale(.9, .86); g.translate(-50, -14);
  K.cloth(K.P('M36 22 C44 16 56 16 64 22 C66 34 60 42 59 50 L41 50 C40 42 34 34 36 22Z'), a, { bevel: 4, brocade: ['lotus', '#fff', 9, .5], folds: [[42, 34, 43, 42, 45, 49, 2.4], [58, 34, 57, 42, 55, 49, 2.4]] });
  both(s => { for (let k = 0; k < 2; k++) for (let i = 0; i < 6 - k; i++) { const t = i / (5 - k), an = 172 - t * 74 - k * 6; K.feather(X(54 + t * 9 - k * 2, s), 21 - t * 5 - k * 3, s * an, (k ? 17 : 25) - (1 - t) * 4, 8.4, k ? w : K.mix(w, i % 2 ? a : '#8ad0e0', .34), { line: .8 }); } });
  K.solid(K.P('M42 7 C46 10 54 10 58 7 L61 16 C56 21 44 21 39 16Z'), w, { bevel: 2 }); K.beads([[38, 17], [44, 21.6], [50, 23], [56, 21.6], [62, 17]], 9, 2, '#fff6ea'); drop(K, o, 50, 25, 6, 1.4, 0, M.gem);
  K.solid(K.P('M39.6 45 C46 48 54 48 60.4 45 L61 52 C54 55 46 55 39 52Z'), K.shade(a, .35), { bevel: 2 }); K.relief(K.P('M40 46 C46 49 54 49 60 46'), au, 1); K.relief(K.P('M39 51.6 C46 54.6 54 54.6 61 51.6'), au, 1); both(s => K.ribbon(mx([[51, 53], [55, 66], [51, 76], [56, 88]], s), 3.4, au[3], { turns: 2 })); K.knot(50, 53, 4.6, K.shade(a, .3)); g.restore();
}, { fit: .95, fx: [[88, 88, 10], [10, 88, 10]] });

const WX = ['#3f9a5a', '#d2402e', '#d8a438', '#e8ecf0', '#2a4a86'];      // 木火土金水
// 五行靈袍: five coloured silks, each side and the pointed tabs of the skirt its own phase, a wheel of five gems on the chest
def('body', '9:五行靈袍', (g, K, o) => {
  const M = o.mat, G = o.g, au = M.trim, W = WX.map(c => M.dye(c)), ed = G >= 3 ? 'gold' : 'silver'; K.shadow(50, 97, 32, 3, .4); neck(K, W[4]);
  const tab = (x, a, l, w, c) => K.at(x, 50, a, 1, () => { K.cloth(K.P(`M${-w * .62} 0 L${w * .62} 0 L${w} ${l * .74} L0 ${l} L${-w} ${l * .74}Z`), c, { bevel: 3, folds: [[-w * .3, 4, -w * .3, l * .5, -w * .4, l * .74, 3], [w * .3, 4, w * .3, l * .5, w * .4, l * .74, 3]], brocade: ['wave', K.lit(c, .6), 9, .4] }); K.relief(K.P(`M${-w + .6} ${l * .74 - 1} L0 ${l - 1.6} L${w - .6} ${l * .74 - 1}`), ed, 2); K.ball(0, l * .84, 2.4, K.lit(c, .3), { gloss: 1 }); });
  tab(36, 25, 45, 9.4, W[0]); tab(64, -25, 45, 9.4, W[3]); tab(42, 11, 47, 9.4, W[1]); tab(58, -11, 47, 9.4, W[4]); tab(50, 0, 48, 9.6, W[2]);
  const sl = (s, c, d) => { cl(K, 'M62 13 C78 12 90 22 97 40 C99 52 96 62 91 70 C88 62 84 60 80 62 C78 54 74 50 70 52 L64 38Z', c, s, { brocade: ['wave', K.lit(c, .6), 10, .4], folds: [[74, 22, 86, 40, 90, 64, 4], [69, 28, 78, 42, 80, 58, 3.6]] }); hm(K, [[97.6, 46], [95, 60], [91, 70]], 4.6, d, s, { pat: 'none', edge: ed }); hm(K, [[91, 70], [87.4, 62], [80, 62], [76.6, 53.4], [70, 52]], 3.4, d, s, { pat: 'none', edge: ed }); }; sl(-1, W[0], W[4]); sl(1, W[3], W[1]);
  cl(K, 'M50 14 L63 13 C70 15 72 20 71 26 L66 54 L50 54Z', W[4], 1, { folds: [[62, 24, 62, 38, 60, 52, 3]] }); cl(K, 'M50 14 L63 13 C70 15 72 20 71 26 L66 54 L50 54Z', W[1], -1, { folds: [[62, 24, 62, 38, 60, 52, 3]] });
  both(s => hm(K, [[62.4, 11.4], [57, 20], [53, 30], [52, 54]], 5, W[2], s, { pat: 'none', edge: ed })); K.metal(K.ell(50, 36, 13), au, { bevel: 2.6 }); K.fill(K.ell(50, 36, 10.4), '#1c1a34'); const V = []; for (let i = 0; i < 5; i++) { const a = i * 72 * RAD; V.push([50 + Math.sin(a) * 8, 36 - Math.cos(a) * 8]); } K.line(K.ell(50, 36, 8), au[3], 1.2); V.forEach((e, i) => K.ball(e[0], e[1], 3, K.sat(K.lit(WX[[2, 3, 4, 0, 1][i]], .15), 1.2), { gloss: 1 }));
  belt(K, o, [[33, 51], [43, 54], [57, 54], [67, 51]], 5.4, '#2a2238', 3, (x, y) => K.stud(x, y, 1.9, M.gem, ed));
}, { fit: .98, fx: [[92, 84, 11], [8, 84, 11]] });

// 星辰法袍: Taoist ceremonial vestment laid flat, a great square of night with sun, moon and constellations, fringed
def('body', '10:星辰法袍', (g, K, o) => {
  const M = o.mat, G = o.g, c = G >= 3 ? '#1a2468' : '#28366e', l = o.els[0] ? o.el.light : '#fff2b8', au = K.ramp(G >= 3 ? 'gold' : 'silver'), dk = '#120e30'; K.shadow(50, 97, 40, 3, .4);
  for (let i = 0; i < 17; i++) { const x = 18 + i * 4, y = 86.6 + Math.sin(i / 16 * Math.PI) * 2.6; K.line(K.P(`M${x} ${y} L${x} ${y + 7}`), i % 2 ? M.cord : au[2], 2.6); }
  const p = K.P('M40 11 L60 11 C72 13 86 13 98 17 L96 64 C92 66 86 66 82 64 L86 87 C66 92 34 92 14 87 L18 64 C14 66 8 66 4 64 L2 17 C14 13 28 13 40 11Z');
  K.cloth(p, c, { bevel: 5, folds: [[17, 24, 19, 54, 18, 84, 4.4], [83, 24, 81, 54, 82, 84, 4.4], [34, 30, 32, 60, 31, 86, 3.4], [66, 30, 68, 60, 69, 86, 3.4]], in() { K.soft(28, 40, 30, '#5a70e0', .6); K.soft(74, 62, 26, '#7a4ac8', .5); for (let i = 0; i < 60; i++) K.fill(K.ell(K.rr(5, 95), K.rr(16, 88), K.rr(.3, 1)), K.al('#fff', K.rr(.5, 1))); } });
  const cs = L => { K.line(K.poly(L, true), K.al(l, .75), 1); for (const e of L) { K.soft(e[0], e[1], 5, l, .7); K.ball(e[0], e[1], 1.9, l, { gloss: 1, line: .4 }); } }; cs([[24, 78], [22, 66], [29, 60], [37, 67], [34, 78]]); cs([[77, 78], [79, 66], [70, 70], [64, 61], [74, 55]]); cs([[31, 48], [38, 54], [36, 62]]); cs([[68, 46], [63, 52], [65, 58]]);
  K.ball(22, 37, 8, '#f0a83c', { gloss: 1 }); for (let i = 0; i < 12; i++) { const a = i * 30 * RAD; K.line(K.P(`M${22 + Math.cos(a) * 9.6} ${37 + Math.sin(a) * 9.6} L${22 + Math.cos(a) * 12.6} ${37 + Math.sin(a) * 12.6}`), '#ffd070', 1.4); }
  K.solid(K.P('M80 28 C71 29 67 37 70 43 C73 49 81 49 85 45 C78 45 74 36 80 28Z'), '#e8f0fc', { bevel: 2, gloss: .8 });
  both(s => { hm(K, [[98, 17], [97, 40], [96, 65]], 6.4, dk, s, { edge: au }); }); K.hem([[14.6, 82], [32, 86.4], [50, 87.4], [68, 86.4], [85.4, 82]], 6, dk, { edge: au });
  hollow(K, 'M41 11 C46 14 54 14 59 11 L53 26 L47 26Z', '#2a2050'); both(s => hm(K, [[60, 10], [55.6, 20], [52, 32], [51, 87]], 6.6, dk, s, { edge: au }));
  if (o.mail) { both(s => { const q = pt(K, 'M58 13 C74 10 90 14 98 26 C92 36 82 38 72 34 C64 30 60 22 58 13Z', s); plate(K, g, q, 'lamellar', 8, 'gold'); K.relief(q, au, 1.8); mask(K, X(80, s), 24, .62, au, l); }); mirror(K, g, 50, 44, 11, au, K.ramp('bright')); }
  else { K.metal(K.ell(50, 44, 8.4), au, { bevel: 2 }); K.fill(K.ell(50, 44, 6), dk); for (let i = 0; i < 7; i++) K.ball(50 + Math.sin(i * TAU / 7) * 4.4, 44 - Math.cos(i * TAU / 7) * 4.4, 1.1, l, { gloss: 1, line: .4 }); K.stud(50, 44, 2.6, M.gem, null, { rim: 0 }); }
}, { fit: .97, fx: [[88, 10, 11], [12, 10, 11]] });

// 血煞魔袍: black robe with a tall thorned collar, ragged hem and sleeves, red light in its seams, a horned skull clasp
def('body', '11:血煞魔袍', (g, K, o) => {
  const M = o.mat, G = o.g, c = '#2a2030', rd = '#b01a26', gl = o.els[0] === 'poison_yin' || !o.els[0] ? '#ff3a3a' : o.el.glow, au = K.ramp(G >= 3 ? 'redgold' : 'dark'); K.shadow(50, 96, 34, 4, .45);
  K.cloth(K.P('M36 30 L64 30 L78 84 L70 80 L64 94 L57 82 L50 97 L43 82 L36 94 L30 80 L22 84Z'), rd, { bevel: 3, folds: [[44, 44, 42, 62, 38, 86, 4], [56, 44, 58, 62, 62, 86, 4], [50, 44, 50, 66, 50, 90, 3]] });
  both(s => {
    K.solid(pt(K, 'M56 26 C62 20 68 12 78 2 C78 10 84 10 90 8 C86 16 88 20 94 22 C84 28 76 34 66 38Z', s), c, { bevel: 3, hi: '#6a4a68' }); K.fill(pt(K, 'M58 26 C64 22 70 14 76 8 C77 15 82 15 85 13 C82 19 83 22 87 24 C78 28 72 32 65 35Z', s), K.lin(0, 6, 0, 36, 0, '#d8303a', 1, '#5a0c1a'));
    cl(K, 'M62 28 C76 27 87 34 92 48 L99 76 L92 73 L90 84 L83 76 L78 86 L73 72 L66 52Z', c, s, { silk: .5, folds: [[76, 36, 84, 52, 88, 76, 4.4], [70, 42, 74, 56, 78, 76, 4]] }); K.line(pt(K, 'M98 74 L92 71 L90 82 L83 74 L78 84 L73.6 71', s), rd, 1.8);
    cl(K, 'M53 36 L66 27 C72 32 72 42 69 52 C74 66 82 78 90 92 L80 88 L76 97 L67 88 L61 97 C58 80 55 60 53 36Z', c, s, { silk: .5, folds: [[66, 58, 71, 74, 78, 90, 4.6], [60, 56, 62, 74, 65, 90, 3.6]] }); K.line(pt(K, 'M53.6 38 C55 60 58 80 61.4 95', s), rd, 2); K.line(pt(K, 'M61 94 L67 86 L76 95 L80 86 L88 91', s), rd, 1.6);
    const v = pt(K, 'M66 32 L62 42 L67 50 L62 60 L69 70 L66 82 M62 42 L57 46 M69 70 L75 76 M80 38 L82 50 L87 56 L86 68', s); K.line(v, K.al(gl, .35), 4); K.line(v, gl, 1.3); K.line(v, K.al('#ffe0c0', .9), .5);
    for (const e of [[70, 28, 30], [77, 29, 44], [84, 34, 58]]) K.metal(pet(K, X(e[0], s), e[1] + 3, s * e[2], 14, 7), 'dark', { bevel: 1.6 });
  });
  K.at(50, 37, 0, .62, () => { g.translate(-50, -36);
  K.solid(K.P('M50 24 C58 24 62 30 61 37 C60 42 57 43 57 48 L43 48 C43 43 40 42 39 37 C38 30 42 24 50 24Z'), '#e6dcc8', { bevel: 3 }); both(s => { K.tube(mx([[57, 27], [66, 26], [68, 17]], s), 4.4, .8, '#5a4a48', { n: 10 }); K.fill(pt(K, 'M52.4 36 C54 32.6 58.6 33 59 36.4 C57 39.6 53 39.4 52.4 36Z', s), '#160810'); K.fill(K.ell(X(55.8, s), 36.4, 1.3), gl); }); K.fill(K.P('M50 38.6 L51.6 42 L48.4 42Z'), '#160810'); for (const x of [45.6, 48.4, 51.2, 54]) K.line(K.P(`M${x} 44.4 L${x} 48`), '#4a3a38', .8); });
  K.hem([[35, 54], [44, 57.6], [56, 57.6], [65, 54]], 6.4, '#1a1220', { pat: 'none', edge: au }); mask(K, 50, 60.6, .62, au, gl);
}, { fit: .95, fx: [[86, 50, 9], [14, 52, 9]] });

// 金絲甲: sleeveless vest woven of gold thread, open V neck, bound edges, side lacing, scalloped foot
def('body', '12:金絲甲', (g, K, o) => {
  const M = o.mat, G = o.g, au = K.ramp(gd(o)), bd = M.dye(o.els[0] && !o.els.includes('metal') ? M.cord : '#7a2430'); K.shadow(50, 95, 28, 4, .4);
  hollow(K, 'M30 12 C40 22 60 22 70 12 L72 34 L28 34Z', '#5a3a20');
  const d = 'M22 12 L37 8 C40 24 46 36 50 44 C54 36 60 24 63 8 L78 12 C78 26 80 34 86 42 C82 58 82 72 85 88 C80 95 74 95 69 89 C64 96 56 96 50 90 C44 96 36 96 31 89 C26 95 20 95 15 88 C18 72 18 58 14 42 C20 34 22 26 22 12Z', p = K.P(d);
  K.fill(p, K.lin(10, 8, 90, 94, 0, '#e8b84a', .5, '#b07a24', 1, '#6a3c10')); K.clip(p, () => {
    for (const f of [1, -1]) for (let i = -10; i < 24; i++) { const x = i * 7.4 + (f < 0 ? 0 : -14), q = K.P(`M${x} 4 C${x + f * 14} 34 ${x + f * 26} 64 ${x + f * 40} 98`); K.line(q, au[0], 3.4); K.line(q, f > 0 ? au[2] : au[3], 2.3); K.line(q, K.al(au[4], .7), .6); }
    g.fillStyle = K.lin(14, 10, 86, 92, 0, K.al('#fffbe0', .5), .3, K.al('#fffbe0', .1), .5, K.al('#3a1a08', 0), 1, K.al('#3a1408', .62)); g.fillRect(0, 0, 100, 100); K.soft(34, 40, 14, '#fffbe0', .5, 1.4); });
  both(s => { hm(K, [[62.6, 8], [59, 25], [50, 44.6]], 4.6, bd, s, { pat: 'none', edge: au }); hm(K, [[78.6, 12], [79, 27], [87, 42]], 4.4, bd, s, { pat: 'none', edge: au }); hm(K, [[85.6, 87], [77, 93], [69, 88.4], [60, 93.6], [50, 89.6]], 4.6, bd, s, { pat: 'none', edge: au });
    for (let y = 48; y < 80; y += 7) { cord(K, pt(K, `M82 ${y} L75 ${y + 5} M75 ${y} L82 ${y + 5}`, s), bd, 1.3); } });
  if (G >= 3) both(s => { K.scroll(X(58, s), 47, 19, s * 34, 'redgold', 2, s); K.scroll(X(66, s), 84, 14, s * 10, 'redgold', 1.8, s); });
  for (const y of [53, 64, 75]) { both(s => K.metal(pt(K, `M50 ${y} C54 ${y - 5} 60 ${y - 4} 62 ${y} C60 ${y + 4} 54 ${y + 5} 50 ${y}Z`, s), au, { bevel: 1.4 })); K.stud(50, y, 2.6, G >= 3 || o.els[0] ? M.gem : '#d8404a', au); }
  K.line(p, au[0], 1);
}, { fit: .98, fx: [[90, 24, 12], [10, 26, 12]] });

// 烏蠶衣: black silkworm silk wound close to the body, tall collar, floss bands at waist and forearms, split tails, wet violet sheen
def('body', '13:烏蠶衣', (g, K, o) => {
  const M = o.mat, G = o.g, c = '#2c2a3c', sh = o.els[0] ? o.el.a : '#9a8af0', S = { silk: .95 }; K.shadow(50, 97, 28, 3, .45);
  const wind = (x0, y0, x1, y1, n, dx, dy, k) => { for (let i = 0; i < n; i++) { const a = x0 + dx * i, b = y0 + dy * i, e = x1 + dx * i, h = y1 + dy * i, p = K.P(`M${a} ${b} Q${(a + e) / 2} ${(b + h) / 2 + k} ${e} ${h}`); K.line(p, '#120e1c', 3.6, 'butt'); K.line(p, i % 2 ? '#5e557a' : '#7a7098', 2.3, 'butt'); K.line(K.P(`M${a} ${b - .6} Q${(a + e) / 2} ${(b + h) / 2 + k - .6} ${e} ${h - .6}`), K.al('#e8e0ff', .75), .6); } };
  both(s => { cl(K, 'M50 58 L66 56 C70 70 78 82 88 94 C78 92 72 96 64 90 C58 84 54 72 50 58Z', c, s, Object.assign({ folds: [[62, 60, 68, 76, 78, 92, 4], [57, 62, 61, 76, 67, 88, 3]] }, S)); K.line(pt(K, 'M50 60 C54 74 58 84 64 90 C72 96 78 92 88 94', s), K.al(sh, .8), 1.2); });
  both(s => { cl(K, 'M62 18 C76 18 84 26 86 38 L96 70 L85 75 L68 48Z', c, s, Object.assign({ folds: [[76, 26, 82, 44, 89, 70, 3.6], [71, 34, 76, 48, 84, 68, 2.8]] }, S)); K.clip(pt(K, 'M62 18 C76 18 84 26 86 38 L96 70 L85 75 L68 48Z', s), () => K.soft(X(77, s), 29, 9, sh, .5, 1.3)); for (let i = 0; i < 6; i++) { const x = 77.6 + i * 1.7, y = 57 + i * 3.4; K.line(pt(K, `M${x} ${y + 2} L${x + 13.4 - i * .4} ${y - 3}`, s), '#120e1c', 3.2, 'butt'); K.line(pt(K, `M${x} ${y + 1.8} L${x + 13.4 - i * .4} ${y - 3.2}`, s), i % 2 ? '#5e557a' : '#7a7098', 2, 'butt'); } });
  K.cloth(K.P('M36 16 C44 12 56 12 64 16 C72 20 72 28 70 36 C67 46 65 52 66 62 L34 62 C35 52 33 46 30 36 C28 28 28 20 36 16Z'), c, Object.assign({ bevel: 6, folds: [[37, 26, 38, 40, 41, 58, 3.4], [62, 26, 62, 40, 58, 58, 3.4]] }, S)); K.soft(39, 30, 13, sh, .55, 1.2);
  both(s => { K.line(pt(K, 'M66 18 C60 30 48 42 35 52', s), '#0e0a18', 7.4); K.line(pt(K, 'M66 18 C60 30 48 42 35 52', s), s < 0 ? '#423c58' : '#373248', 5.6); K.line(pt(K, 'M64.4 17.4 C58.6 29 46.6 41 34 51', s), K.al(sh, .8), 1); });
  K.cloth(K.P('M37 20 C34 12 37 6 41 3 C46 8 54 8 59 3 C63 6 66 12 63 20 C56 27 44 27 37 20Z'), c, Object.assign({ bevel: 4, folds: [[42, 8, 43, 16, 47, 23, 2.6], [58, 8, 58, 16, 54, 23, 2.6]] }, S)); hollow(K, 'M41 4 C46 9 54 9 59 4 C57 13 43 13 41 4Z', '#241c38'); K.line(K.P('M41 3.4 C46 8.4 54 8.4 59 3.4'), K.al(sh, .9), 1.2);
  wind(34.6, 49, 65.4, 49, 5, 0, 3.6, 5); K.ribbon([[60, 66], [66, 74], [62, 82], [70, 92]], 4, '#7a7098', { turns: 2 }); K.solid(K.ell(50, 35, 6.4, 4.4, -24), '#e0d8ee', { bevel: 2, gloss: .8, in() { for (let i = -2; i < 3; i++) K.line(K.P(`M${46 + i * 3} 29 Q${50 + i * 3} 35 ${46 + i * 3} 41`), K.al('#8a80a8', .7), .7); } }); if (G >= 3) K.stud(60, 63, 3.4, M.gem, M.trim);
}, { fit: .97, fx: [[88, 24, 12], [12, 26, 12]] });

// 明光鎧: two mirror plates on the breast, crossed red cords, belly boss, layered shoulder lames, green sleeves, hanging tassets
def('body', '14:明光鎧', (g, K, o) => {
  const M = o.mat, G = o.g, st = M.blade, au = K.ramp(G >= 3 ? 'gold' : 'brass'), cl0 = M.dye(o.els[0] ? M.cord : '#3a7a5c'), br = K.ramp('bright'); K.shadow(50, 97, 30, 4, .45);
  both(s => { cl(K, 'M70 30 L88 34 L95 62 C90 68 82 68 77 64Z', cl0, s, { folds: [[80, 36, 84, 50, 88, 64, 3.6]] }); K.leather(pt(K, 'M78 56 L93 52 L97 72 C92 77 86 77 82 74Z', s), M.leather, { bevel: 3 }); K.relief(pt(K, 'M79.6 60 L94 56 M82 71 L96.6 67.6', s), au, 1.3); });
  K.cloth(K.P('M30 58 L70 58 L78 88 C62 94 38 94 22 88Z'), cl0, { folds: [[50, 60, 50, 76, 50, 92, 5]] });
  both(s => { const p = pt(K, 'M53 60 L70 58 C74 70 80 82 82 92 C74 97 62 97 55 93Z', s); plate(K, g, p, 'lamellar', 8.6, st); K.relief(p, au, 1.8); });
  { const p = K.P('M42 62 L58 62 L58 80 L50 88 L42 80Z'); plate(K, g, p, 'scale', 7, au); K.relief(p, au, 1.6); }
  plate(K, g, K.P('M33 14 L67 14 C72 26 72 44 68 60 L32 60 C28 44 28 26 33 14Z'), 'lamellar', 7, st); K.metal(K.P('M50 13 L70 13 L72 46 L28 46 L30 13Z'), 'dark', { bevel: 3 }); K.relief(K.P('M28.4 45 L71.6 45'), au, 2);
  both(s => { const q = pt(K, 'M54 18 L69 18 L72 25 L70 39 L60 42 L53 36Z', s); K.metal(q, au, { bevel: 2 }); K.metal(pt(K, 'M56.6 21 L67.4 21 L69 26 L67.4 36.6 L60.6 38.6 L56 34.6Z', s), br, { bevel: 1.4 }); K.relief(pt(K, 'M58 29.6 L67.6 28.6 M62.4 22 L63.4 37.4', s), au, 1.2); });
  for (const d of ['M50 12 L50 52', 'M30 49 C42 51 58 51 70 49']) cord(K, K.P(d), M.cord, 3);
  both(s => { for (let k = 2; k >= 0; k--) { const p = pt(K, `M66 ${13 + k * 9} C78 ${10 + k * 9} 88 ${15 + k * 9} ${92 + k * 1.6} ${26 + k * 9} L${90 + k * 1.6} ${35 + k * 9} C84 ${29 + k * 9} 76 ${27 + k * 9} 69 ${29 + k * 9}Z`, s); K.metal(p, k % 2 ? 'dark' : st, { bevel: 2.4 }); K.relief(pt(K, `M69 ${29 + k * 9} C76 ${27 + k * 9} 84 ${29 + k * 9} ${90 + k * 1.6} ${35 + k * 9}`, s), au, 1.6); } mask(K, X(79, s), 18, .62, au, M.gem, s * 14); });
  K.knot(50, 47, 5, M.cord); K.hem([[31, 58], [42, 62], [58, 62], [69, 58]], 6, M.leather, { pat: 'none', edge: au }); mask(K, 50, 66, .72, au, M.gem);
  K.solid(K.P('M37 14 C38 8 62 8 63 14 C58 20 42 20 37 14Z'), M.cord, { bevel: 2 });
}, { fit: .97, fx: [[90, 84, 11], [10, 84, 11]] });

// 山文甲: suit of interlocking mountain plates, one heart mirror, beast shoulders and belt, red scarf and cape
def('body', '15:山文甲', (g, K, o) => {
  const M = o.mat, G = o.g, au = K.ramp(gd(o)), st = K.tint(G >= 4 ? 'bright' : 'steel', o.els[0] ? o.el.a : '#8a9ab8', .12), red = M.dye(o.els[0] ? M.cord : '#b02a24'); K.shadow(50, 97, 36, 4, .45);
  both(s => cl(K, 'M52 16 L78 18 C88 36 94 62 97 88 C90 95 82 90 74 95 C68 92 60 96 52 92Z', K.shade(red, .14), s, { folds: [[84, 40, 88, 62, 90, 90, 4.6], [79, 50, 82, 70, 81, 92, 4]] }));
  both(s => { const p = pt(K, 'M50 58 L68 56 C73 68 80 78 83 86 C76 93 62 94 52 88Z', s); plate(K, g, p, 'shanwen', 11, st); hm(K, [[83.4, 84], [72, 90], [60, 91], [52, 87]], 4, red, s, { pat: 'none', edge: au }); K.relief(pt(K, 'M52 88 L51 60', s), au, 1.8); });
  const t = K.P('M33 14 L67 14 C74 24 74 44 69 60 L31 60 C26 44 26 24 33 14Z'); plate(K, g, t, 'shanwen', 11, st);
  both(s => { const p = pt(K, 'M66 14 C80 12 92 22 94 38 C94 46 92 52 88 56 C82 50 74 46 68 44Z', s); plate(K, g, p, 'shanwen', 11, st); hm(K, [[88.6, 56], [80, 48.6], [68, 44]], 4, red, s, { pat: 'none', edge: au }); mask(K, X(80, s), 24, 1.02, au, G >= 3 ? o.el.glow : M.gem, s * 16); });
  both(s => K.relief(pt(K, 'M64 20 C62 32 60 38 58 40', s), M.leather, 3)); mirror(K, g, 50, 40, 11.6, au, K.ramp('bright')); for (let i = 0; i < 8; i++) K.ball(50 + Math.sin(i * TAU / 8) * 10.2, 40 - Math.cos(i * TAU / 8) * 10.2, 1.1, au[4], { gloss: 1, line: .4 });
  K.hem([[30, 55], [42, 59.4], [58, 59.4], [70, 55]], 8, '#3a1c1a', { pat: 'none', edge: au }); mask(K, 50, 63, 1, au, M.gem); K.metal(K.P('M44 72 L56 72 L57 84 L50 93 L43 84Z'), au, { bevel: 2.4 }); K.scroll(50.6, 88, 12, 0, 'redgold', 1.2);
  K.cloth(K.P('M31 16 C34 8 44 5 51 6 C60 5 67 9 69 16 C66 24 58 25 50 30 C42 25 34 24 31 16Z'), red, { bevel: 4, folds: [[36, 12, 46, 20, 62, 13, 3], [38, 18, 49, 26, 62, 19, 3]] }); K.ball(50, 26, 4, red, { gloss: .3 }); K.ribbon([[49, 27], [45, 33], [47, 39]], 4, red, { turns: 1 }); 
}, { fit: .96, fx: [[88, 10, 11], [12, 10, 11]] });

// 天蠶寶衣: robe of heavenly silk, half clear, its sleeves cut like the wings of a moon moth with veins and eyespots
def('body', '16:天蠶寶衣', (g, K, o) => {
  const M = o.mat, G = o.g, e = o.els[0] ? o.el.a : '#9fe4d4', w = K.mix('#f4faf6', e, .16), au = K.ramp(G >= 3 ? 'gold' : 'silver'); K.shadow(50, 97, 26, 3, .25);
  both(s => {
    cl(K, 'M58 46 C70 52 80 60 82 70 C84 78 78 82 80 90 C82 96 86 97 84 99 C74 98 68 88 64 78 C60 68 58 56 58 46Z', K.mix(w, e, .4), s, { silk: .9, folds: [[62, 54, 72, 72, 78, 92, 3]] });
    const d = 'M60 13 C70 6 86 3 98 8 C97 16 95 20 96 28 C97 36 93 40 93 48 C92 56 86 60 80 62 C74 58 66 54 62 46Z', p = pt(K, d, s); cl(K, d, w, s, { silk: .9, bevel: 4, in() { g.fillStyle = K.lin(X(60, s), 30, X(96, s), 30, 0, K.al(e, 0), .5, K.al(e, .2), 1, K.al(K.shade(e, .15), .75)); g.fillRect(0, 0, 100, 100); } });
    K.clip(p, () => { for (const q of ['M61 20 C74 12 86 10 98 10', 'M61 24 C76 20 88 20 97 24', 'M61 30 C76 30 86 32 96 38', 'M62 36 C74 40 84 46 92 54', 'M63 42 C70 48 76 54 81 62']) { K.line(pt(K, q, s), K.al(K.shade(e, .45), .55), 1.8); K.line(pt(K, q, s), K.al('#ffffff', .9), .8); } }); K.line(pt(K, 'M98 8 C97 16 95 20 96 28 C97 36 93 40 93 48 C92 56 86 60 80 62', s), K.shade(e, .45), 2.6); K.line(pt(K, 'M97 9 C96 16 94 20 95 28 C96 36 92 40 92 48 C91 55 86 59 80 61', s), au[3], 1.2);
    for (const q of [[7, '#5a4a8a'], [5.4, o.els[0] ? M.gem : '#f0a848'], [3.2, '#2a2048']]) K.fill(K.ell(X(82, s), 29, q[0], q[0] * .86), q[1]); K.line(K.ell(X(82, s), 29, 7, 6), au[3], 1); K.fill(K.ell(X(82, s) - 1.4, 27.4, 1.3), '#fff');
  });
  K.cloth(K.P('M39 12 L61 12 C66 14 67 18 66 26 L63 48 L72 94 C60 99 40 99 28 94 L37 48 L34 26 C33 18 34 14 39 12Z'), w, { silk: 1, folds: [[42, 50, 39, 72, 36, 95, 4], [50, 52, 50, 74, 50, 97, 3], [58, 50, 61, 72, 64, 95, 4]], in() { K.soft(50, 80, 26, e, .5); if (G >= 2) K.brocade([28, 54, 74, 98], 'wave', '#fff', 9, .7); } });
  K.furTrim([[35, 20], [39, 11], [50, 8], [61, 11], [65, 20]], 8, '#ffffff', { n: 22 }); both(s => { K.line(pt(K, 'M61 16 C57 26 53 34 51 42 L52 96', s), au[1], 2.6); K.line(pt(K, 'M61 16 C57 26 53 34 51 42 L52 96', s), au[3], 1.3); });
  K.solid(K.P('M37 45 C45 48 55 48 63 45 L63.6 51 C55 54 45 54 36.4 51Z'), K.shade(e, .3), { bevel: 2 }); K.stud(50, 49.6, 4.2, M.gem, au); both(s => K.ribbon(mx([[51, 53], [56, 64], [52, 74], [58, 86]], s), 3.2, K.shade(e, .15), { turns: 2 }));
}, { fit: .96, fx: [[90, 74, 11], [10, 74, 11]] });

// 軟蝟甲: supple dark vest bristling with quills, every row pointing outward, ivory bases and steel tips
def('body', '17:軟蝟甲', (g, K, o) => {
  const M = o.mat, G = o.g, c = '#4a3226', au = M.trim, tip = o.els[0] ? o.el.light : '#ffffff'; K.shadow(50, 96, 30, 4, .45); hollow(K, 'M32 14 C42 24 58 24 68 14 L70 34 L30 34Z', '#3a2420');
  const d = 'M26 14 L39 10 C42 22 46 30 50 36 C54 30 58 22 61 10 L74 14 C74 26 76 34 81 41 C78 56 78 70 80 84 C70 92 60 88 50 93 C40 88 30 92 20 84 C22 70 22 56 19 41 C24 34 26 26 26 14Z', p = K.P(d), Q = [];
  for (let j = 0; j < 8; j++) for (let i = -4; i <= 4; i++) { const x = 50 + (i + (j % 2 ? .5 : 0)) * 8.6, y = 19 + j * 9.4; if (x > 82 || Math.abs(x - 50) < (36 - y) * .5 + 3) continue; if (y < 40 && Math.abs(x - 50) > 26) continue; if (Math.abs(x - 50) > 31) continue; Q.push([x, y]); }
  const quill = (x, y, k) => { const a = Math.atan2(x - 50, 62 - (y - 50) * .9) * 1.9 / RAD, l = 8.6 + Math.abs(x - 50) * .12, u = Math.sin(a * RAD), v = -Math.cos(a * RAD), P = (f, w) => [x + u * l * f - v * w, y + v * l * f + u * w], A0 = K.poly([P(0, 2), P(.5, 1.5), P(1, 0), P(.5, -1.5), P(0, -2)]); K.line(A0, '#160c0c', 1.6); K.fill(A0, K.lin(x, y, x + u * l, y + v * l, 0, '#5a3a28', .3, '#e8d8b0', .62, '#c8ccd8', 1, tip)); K.fill(K.poly([P(.05, 1.4), P(1, 0), P(.05, -.1)]), K.al('#ffffff', .4)); };
  for (const e of Q) if (Math.abs(e[0] - 50) > 25 || e[1] < 24) quill(e[0] + Math.sign(e[0] - 50) * 3, e[1] - 1);
  K.leather(p, c, { bevel: 5, in() { K.soft(36, 40, 20, K.lit(c, .6), .5, 1.4); for (const e of Q) K.fill(K.ell(e[0] + 1.2, e[1] + 2, 3.2, 2.4), 'rgba(14,6,8,.45)'); } });
  both(s => { hm(K, [[60.6, 10], [57, 23], [50, 37]], 4, K.shade(c, .35), s, { pat: 'none', edge: au }); }); K.hem([[20.6, 80], [32, 86], [50, 87.6], [68, 86], [79.4, 80]], 5.4, K.shade(c, .35), { pat: 'none', edge: au });
  Q.sort((a, b) => a[1] - b[1]); for (const e of Q) quill(e[0], e[1]); for (const y of [50, 62, 74]) K.stud(50, y, 2.5, M.gem, au);
}, { fit: .96, fx: [[90, 14, 11], [10, 16, 11]] });

// 錦襴袈裟: the great brocade cope, crimson fields framed in gold with a jewel at every crossing, fastened by a jade ring
def('body', '18:錦襴袈裟', (g, K, o) => {
  const M = o.mat, G = o.g, c = o.els[0] && !o.els.includes('holy_zen') ? K.mix('#b41e2c', M.cord, .35) : '#b41e2c', au = K.ramp(gd(o)); K.shadow(50, 97, 38, 4, .4); hollow(K, 'M36 14 C42 8 58 8 64 14 L60 40 L40 40Z', '#5a1018');
  K.cloth(K.P('M40 30 L60 30 L66 92 L34 92Z'), '#e8c878', { folds: [[46, 34, 45, 62, 42, 92, 4], [54, 34, 55, 62, 58, 92, 4]] });
  both(s => { const p = pt(K, 'M61 9 C76 10 86 20 90 36 C94 54 97 74 97 88 C86 97 70 92 58 96 C54 74 50 58 48 46 C54 34 58 22 61 9Z', s); cl(K, 'M61 9 C76 10 86 20 90 36 C94 54 97 74 97 88 C86 97 70 92 58 96 C54 74 50 58 48 46 C54 34 58 22 61 9Z', c, s, { silk: .8, brocade: ['lotus', au[3], 10, .4], bevel: 5, folds: [[80, 22, 88, 50, 90, 88, 5], [72, 20, 75, 54, 74, 90, 5], [64, 26, 64, 56, 65, 90, 4]] });
    K.clip(p, () => { const V = [[66, 8, 62, 50, 64, 98], [74, 8, 76, 50, 78, 98], [82, 14, 88, 52, 92, 98]], H = [[27, 30], [45, 50], [63, 69], [80, 86]], at = (v, y) => { const t = (y - v[1]) / (98 - v[1]); return X((1 - t) * (1 - t) * v[0] + 2 * t * (1 - t) * v[2] + t * t * v[4], s); }; for (const e of H) K.relief(pt(K, `M44 ${e[0]} Q70 ${e[1] + 4} 100 ${e[0] - 4}`, s), au, 2.6); for (const v of V) K.relief(pt(K, `M${v[0]} ${v[1]} Q${v[2]} ${v[3]} ${v[4]} ${v[5]}`, s), au, 2.6);
      H.forEach((e, j) => V.forEach((v, i) => { const y = e[0] + 1.6 + (i === 1 ? .4 : -.6); K.ball(at(v, y), y, 2.5, ['#f8f4ec', '#48c8a0', '#4a90e8', '#f0b838'][(i + j) % 4], { gloss: 1, line: .7 }); })); });
    hm(K, [[97, 84], [86, 91], [70, 88], [57.6, 91.4]], 6, '#7a1420', s, { edge: au }); hm(K, [[62, 8.6], [58.6, 22], [48, 45], [57.6, 95]], 5, '#7a1420', s, { edge: au }); });
  K.metal(K.ell(50, 44, 10), au, { bevel: 2.6 }); K.jade(K.ell(50, 44, 7.6), '#d8f4e4'); K.fill(K.ell(50, 44, 3), '#5a1018'); K.line(K.ell(50, 44, 3), K.al('#2a6a50', .8), 1); K.tassel(50, 53, 16, 9, '#e8b840'); both(s => K.stud(X(60, s), 40, 2.8, M.gem, au));
}, { fit: .96, fx: [[88, 12, 11], [12, 12, 11]] });

const GUA = [7, 6, 2, 1, 0, 4, 5, 3].map(n => [n >> 2 & 1, n >> 1 & 1, n & 1]);
/** Ring of the eight trigrams around (x, y). */
const bagua = (K, x, y, r, c, lw) => { GUA.forEach((q, i) => K.at(x, y, i * 45, 1, () => q.forEach((b, j) => { const Y = -r + j * r * .17, w = r * .27; for (const e of b ? [[-w, w]] : [[-w, -w * .24], [w * .24, w]]) K.line(K.P(`M${e[0]} ${Y} L${e[1]} ${Y}`), c, lw || r * .1, 'butt'); }))); };
// 八卦紫綬仙衣: immortal's purple robe, the eight trigrams burning in a great roundel, woven sash cords crossing and trailing in the air
def('body', '19:八卦紫綬仙衣', (g, K, o) => {
  const M = o.mat, G = o.g, c = o.els[0] ? K.mix('#6a2c9a', o.el.a, .18) : '#6a2c9a', au = K.ramp(gd(o)), sh = '#c890f0', wt = '#f8ecff'; K.shadow(50, 97, 26, 3, .35);
  both(s => K.ribbon(mx([[64, 16], [84, 8], [95, 18], [88, 34], [97, 52], [89, 72], [96, 92]], s), 6.4, s < 0 ? sh : K.shade(sh, .12), { turns: 6, n: 34, ph: s, edge: au[3] }));
  both(s => { cl(K, 'M62 14 C74 16 82 22 85 32 L93 62 C88 78 80 86 72 88 C74 78 70 68 66 56Z', c, s, { silk: .8, brocade: ['cloud', au[3], 11, .35], folds: [[75, 26, 84, 48, 82, 80, 4.4], [70, 34, 77, 54, 76, 80, 3.6]] }); hm(K, [[93.6, 61], [87, 78], [72, 89]], 5.6, '#2a1448', s, { edge: au }); });
  K.cloth(K.P('M38 13 L62 13 C70 15 72 20 71 28 L67 52 L78 94 C68 90 60 98 50 93 C40 98 32 90 22 94 L33 52 L29 28 C28 20 30 15 38 13Z'), c, { silk: .8, brocade: ['cloud', au[3], 12, .35], folds: [[38, 62, 34, 78, 30, 93, 4.4], [62, 62, 66, 78, 70, 93, 4.4]] }); K.hem([[22.6, 90], [32, 86.6], [41, 92], [50, 89], [59, 92], [68, 86.6], [77.4, 90]], 5, '#2a1448', { edge: au });
  cross(K, o, '#2a1448', 5, [52, 42], wt);
  { const x = 50, y = 53; K.metal(K.ell(x, y, 21), au, { bevel: 2.6 }); K.fill(K.ell(x, y, 18.4), K.rad(x, y, 18.4, 0, '#7a3ab0', 1, '#22104a')); K.soft(x, y, 17, sh, .55); bagua(K, x, y, 16.4, au[3], 1.9); K.line(K.ell(x, y, 9.2), au[2], 1); taiji(K, g, x, y, 6.4, au); }
  both(s => { K.ribbon(mx([[60, 73], [66, 80], [61, 87], [68, 97]], s), 4.4, s < 0 ? sh : K.shade(sh, .12), { turns: 2, edge: au[3] }); K.knot(X(60, s), 73, 4.4, sh); });
}, { fit: .92, fx: [[84, 86, 10], [16, 86, 10]] });

// 鎖子黃金甲: short-sleeved shirt of gold mail, cloud collar plate, lion belt, red silk under the scalloped edge
def('body', '20:鎖子黃金甲', (g, K, o) => {
  const M = o.mat, G = o.g, au = K.ramp(gd(o)), red = o.els[0] && !o.els.includes('metal') ? M.cord : '#c22a26', hi = K.ramp('redgold'); K.shadow(50, 97, 32, 4, .45); neck(K, red, 'M38 12 C44 7 56 7 62 12 L58 24 L42 24Z');
  const ring = (d, s) => { const p = pt(K, d, s); K.fill(p, '#4a2408'); K.clip(p, () => { K.armor(p.b, 'ring', 7.4, au); const b = p.b; g.fillStyle = K.lin(b[0], b[1], b[2], b[3], 0, K.al('#fff8d0', .5), .4, K.al('#fff8d0', 0), .55, K.al('#3a1408', 0), 1, K.al('#3a1408', .6)); g.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); }); K.line(p, '#2a1206', 1.3); };
  K.cloth(K.P('M30 60 L70 60 L80 90 C72 97 62 90 50 97 C38 90 28 97 20 90Z'), red, { folds: [[36, 70, 32, 82, 28, 94, 4], [50, 70, 50, 84, 50, 96, 4], [64, 70, 68, 82, 72, 94, 4]] });
  both(s => { cl(K, 'M74 36 L90 34 L97 58 C92 63 86 64 81 62Z', red, s, { folds: [[82, 40, 86, 50, 89, 62, 3]] }); K.metal(pt(K, 'M79 52 L95 47 L99 66 C94 71 88 71 84 69Z', s), au, { bevel: 2.4 }); K.relief(pt(K, 'M81 57 L96.6 52', s), hi, 1.2); ring('M62 14 C78 13 90 22 94 40 L90 45 L86 42 L82 47 L78 44 L74 48 L68 44Z', s); });
  ring('M36 13 C44 17 56 17 64 13 C72 18 72 34 69 56 L77 82 L71 88 L65 83 L57 90 L50 84 L43 90 L35 83 L29 88 L23 82 L31 56 C28 34 28 18 36 13Z', 1);
  both(s => { K.metal(pt(K, 'M61 11 C74 8 88 14 92 26 C86 25 84 31 79 28 C75 33 70 29 67 32 C62 28 60 20 61 11Z', s), au, { bevel: 2.6 }); K.scroll(X(72, s), 29, 13, s * 40, hi, 1.5, s); });
  K.metal(K.P('M34 13 C42 22 58 22 66 13 C70 20 66 27 60 27 C62 34 56 38 50 44 C44 38 38 34 40 27 C34 27 30 20 34 13Z'), au, { bevel: 3 }); K.stud(50, 30, 4.6, M.gem, hi); both(s => K.scroll(X(57, s), 26, 9, s * -20, hi, 1.2, s));
  K.solid(K.P('M30.4 52 C42 56 58 56 69.6 52 L71 60 C58 64.4 42 64.4 29 60Z'), red, { bevel: 2.6 }); K.relief(K.P('M30.6 52.4 C42 56.4 58 56.4 69.4 52.4'), au, 1.4); K.relief(K.P('M29.4 60 C42 64.4 58 64.4 70.6 60'), au, 1.4); K.ribbon([[42, 62], [36, 72], [40, 82], [34, 93]], 5, red, { turns: 2, edge: au[3] }); mask(K, 50, 59, 1.02, au, M.gem);
}, { fit: .97, fx: [[88, 84, 11], [12, 84, 11]] });

// 天衣無縫: heaven's robe has no seam: one sweep of light from shoulder to hem, dancing by itself, a long scarf round it
def('body', '21:天衣無縫', (g, K, o) => {
  const M = o.mat, G = o.g, a = o.els[0] ? o.el.a : '#a8c8ff', b = o.els[1] ? o.el.b : '#ffb4d6', w = '#fdfaff', dk = K.mix(a, '#6a70b8', .5); K.shadow(48, 97, 30, 2, .2);
  const sc = L => K.ribbon(L, t => 3.4 + 4.6 * Math.sin(Math.PI * t), K.mix(b, '#ffffff', .15), { turns: 4, edge: G > 2 ? '#ffe9a8' : '#ffffff' }); sc([[6, 60], [1, 34], [14, 10], [44, 3], [72, 6], [90, 22], [97, 48]]);
  const sh = (d, F, S) => { const p = K.P(d); K.solid(p, w, { bevel: 5, hi: '#ffffff', lo: K.mix(a, '#8a90c8', .4), line: .8, in() { for (const e of S) K.soft(...e); K.crease(F, K.mix(a, '#8088c8', .35), 1); for (const f of F) K.line(K.P(`M${f[0] - 2} ${f[1]} Q${f[2] - 2.4} ${f[3]} ${f[4] - 2} ${f[5]}`), K.al('#ffffff', .9), 1.5); } }); };
  sh('M37 17 C27 21 19 33 11 47 C5 58 2 70 6 82 C14 80 20 72 26 68 C32 60 37 48 42 36Z', [[33, 24, 24, 42, 10, 74, 5], [37, 30, 32, 48, 20, 70, 4]], [[8, 78, 16, b, .85], [22, 40, 12, a, .5]]);
  sh('M63 17 C72 21 82 19 93 10 C99 22 100 42 95 60 C90 62 86 54 81 54 C74 50 66 44 58 36Z', [[67, 24, 82, 28, 94, 18, 4], [64, 30, 80, 40, 93, 52, 5], [62, 34, 74, 44, 82, 52, 3.6]], [[95, 54, 16, b, .85], [80, 30, 12, a, .5]]);
  sh('M42 41 L58 41 C60 55 68 70 86 80 C92 84 90 90 82 89 C74 87 70 94 61 94 C52 93 48 99 38 96 C29 93 24 98 14 95 C8 93 9 88 15 86 C30 78 39 62 42 41Z', [[45, 44, 40, 72, 20, 92, 6], [49, 44, 49, 72, 42, 94, 6], [53, 44, 57, 72, 64, 92, 6], [56, 44, 64, 66, 82, 86, 5]], [[22, 92, 20, b, .8], [78, 88, 18, a, .9], [50, 92, 18, '#fff0c0', .8], [48, 62, 12, a, .5]]);
  sh('M37.4 16 C41 13 45 13 46.4 13 C47 19 48.6 25 50.4 30 C52 24 53 18 53.6 13 C56 13 60 14 62.6 16 C65 26 62 36 58.6 45 C54 47.6 46 47.6 41.4 45 C38 36 35 26 37.4 16Z', [[42, 18, 45, 32, 45, 44, 4], [58, 18, 55, 32, 55, 44, 4]], [[50, 24, 14, '#fff4cc', .7], [42, 42, 10, a, .5]]);
  K.fill(K.P('M46.4 13 C47 19 48.6 25 50.4 30 C52 24 53 18 53.6 13 Q50 15.4 46.4 13Z'), K.lin(46, 12, 54, 28, 0, '#6a74b8', 1, '#c8d0f4'));
  sc([[97, 48], [90, 58], [72, 48], [50, 47], [34, 52], [24, 66], [30, 80], [20, 92]]); if (G > 1) K.stud(50, 47, 3, M.gem, M.trim);
  K.motes(5, '#ffffff', 12, 14, 88, 70); K.spark(74, 27, 8, '#ffffff'); K.spark(30, 74, 6, '#ffffff');
}, { fit: .93, dy: 2, fx: [[88, 78, 10], [10, 24, 10]] });

// fixed robes
defFixed('eq_rb_01', { cat: 'body', base: '0:粗布短打', guard: 1 });
defFixed('eq_rb_02', { cat: 'body', base: '2:青衫', bamboo: 1 });
defFixed('eq_rb_14', { cat: 'body', base: '10:星辰法袍', mail: 1, fit: .93 });
// 青雲素白鶴氅法衣: white robe beneath a short feather mantle, blue cloud hem
defFixed('eq_rb_06', (g, K, o) => {
  const M = o.mat, w = '#f4f2ec', bl = '#4a86a8', ln = K.shade(bl, .35); K.shadow(50, 97, 32, 3, .35);
  both(s => { cl(K, 'M64 26 C78 28 86 38 90 50 L97 74 C90 82 80 84 73 81 L66 56Z', w, s, { folds: [[78, 38, 86, 56, 88, 80, 4.4], [71, 42, 76, 60, 80, 80, 3.6]] }); hm(K, [[97.4, 72], [88, 79], [73, 78]], 6.4, bl, s, { pat: 'none', edge: 'silver' }); });
  K.cloth(K.P('M34 26 L66 26 L69 52 L78 93 C62 98 38 98 22 93 L31 52Z'), w, { folds: [[38, 52, 34, 72, 31, 92, 4.4], [62, 52, 66, 72, 69, 92, 4.4], [50, 60, 50, 78, 50, 95, 3]], in() { for (const e of [[30, 84, 14], [46, 88, 12], [62, 84, 14], [74, 89, 11]]) { K.cloud ? K.cloud(e[0], e[1], e[2], '#9cc4d8') : 0; } } });
  K.hem([[22.6, 89], [38, 93], [50, 93.8], [62, 93], [77.4, 89]], 5.4, bl); K.line(K.P('M50 40 L50 93'), ln, 1.4); K.solid(K.P('M31 53 C42 57 58 57 69 53 L70 60 C58 64 42 64 30 60Z'), bl, { bevel: 2 }); K.jade(K.ell(50, 59, 5), M.jade); K.fill(K.ell(50, 59, 1.7), ln); both(s => K.ribbon(mx([[51, 63], [56, 72], [52, 80], [57, 90]], s), 3.4, bl, { turns: 2 }));
  both(s => { for (let k = 0; k < 3; k++) for (let i = 0; i < 6 - (k > 1); i++) { const n = 5 - (k > 1), t = i / n; K.feather(X(54 + t * (22 - k * 5), s), 34 - k * 7 - t * 4, s * (178 - t * (62 + k * 8)), k ? 19 - k : 24, 8.6, k ? (i % 2 ? w : K.shade(w, .08)) : '#2e3040', { line: .8 }); } });
  K.furTrim([[36, 20], [39, 10], [50, 7], [61, 10], [64, 20]], 9, '#fbf8f2', { n: 24 }); K.metal(pet(K, 50, 34, 0, 18, 12), M.trim, { bevel: 2 }); K.stud(50, 26, 4, '#d8262e', null, { rim: 0 });
}, { cat: 'body', base: '6:鶴氅', fit: .96, fx: [[88, 14, 11], [12, 16, 11]] });
// 玄清紫陽八卦天師袍: purple Heavenly Master robe, square sleeves, small trigram roundel, gold sun rays, talisman stole
defFixed('eq_rb_07', (g, K, o) => {
  const M = o.mat, c = '#5a3a86', au = K.ramp(gd(o)), dk = '#241a3c'; K.shadow(50, 97, 34, 3, .4); neck(K, dk);
  both(s => { cl(K, 'M62 13 C78 14 90 16 98 20 L96 66 C88 70 78 68 70 62 L66 40Z', c, s, { brocade: ['cloud', '#c8a0f0', 11, .4], folds: [[78, 20, 84, 42, 84, 66, 4.4], [71, 26, 75, 44, 76, 64, 3.6]] }); hm(K, [[98, 20], [97.4, 44], [96, 66]], 7, dk, s, { edge: au }); });
  K.cloth(K.P('M38 13 L62 13 C70 15 72 20 71 28 L69 52 L77 93 C62 97 38 97 23 93 L31 52 L29 28 C28 20 30 15 38 13Z'), c, { brocade: ['cloud', '#c8a0f0', 12, .4], folds: [[36, 60, 32, 78, 30, 92, 4], [64, 60, 68, 78, 70, 92, 4]] }); K.hem([[23.4, 87], [38, 91], [62, 91], [76.6, 87]], 6.6, dk, { edge: au });
  both(s => { hm(K, [[63, 11], [58, 24], [55, 40], [56.6, 86]], 6.4, '#d8a840', s, { pat: 'none', edge: 'redgold' }); K.stud(X(60, s), 78, 2.4, '#c83a30', au); });
  for (let i = 0; i < 16; i++) K.metal(pet(K, 50, 46, i * 22.5, 23, 6), au, { bevel: 1, line: .7 }); K.metal(K.ell(50, 46, 17), au, { bevel: 2 }); K.fill(K.ell(50, 46, 14.8), K.rad(50, 46, 15, 0, '#6a3a9a', 1, dk)); bagua(K, 50, 46, 13.2, au[3], 1.6); taiji(K, g, 50, 46, 5.4, au);
}, { cat: 'body', base: '4:道袍', fit: .97, fx: [[88, 82, 11], [12, 82, 11]] });
// 朱雀玄冰雙紋靈袍: one robe of two natures, vermilion-bird feathers on the left, black ice on the right, joined by a two-coloured gem
defFixed('eq_rb_09', (g, K, o) => {
  const M = o.mat, au = K.ramp(gd(o)), sv = K.ramp('silver'), F = ['#c8321e', '#f0843a', '#ffd070'], I = ['#24447e', '#5aa8e0', '#dff6ff']; K.shadow(50, 97, 34, 3, .4); neck(K, '#3a1a2a');
  const side = (s, C, r, br) => { cl(K, 'M62 13 C76 14 85 20 88 30 L98 66 C94 76 84 82 74 80 L66 48Z', C[0], s, { brocade: br, folds: [[76, 24, 86, 46, 90, 74, 4.4], [70, 32, 77, 52, 80, 78, 3.6]] }); hm(K, [[98.4, 65], [90, 76.6], [73.6, 77]], 6.4, K.shade(C[0], .45), s, { edge: r }); cl(K, 'M50 14 L62 13 C69 15 71 20 70 28 L68 50 L79 92 C70 96 60 97 50 95Z', C[0], s, { brocade: br, folds: [[60, 56, 64, 74, 70, 93, 4.4], [55, 60, 56, 78, 57, 95, 3]] }); };
  side(-1, F, au, ['lotus', F[2], 11, .3]); side(1, I, sv, ['diamond', I[2], 10, .3]);
  for (const e of [[25, 88, -14, 30], [33, 90, -6, 34], [42, 92, 0, 32]]) K.feather(e[0], e[1], e[2], e[3], 10, F[1], { tip: F[2], eye: F[0], line: .8 }); for (const e of [[8, 68, 16, 22], [17, 76, 14, 24], [24, 74, 14, 20]]) K.feather(e[0], e[1], e[2], e[3], 7, F[1], { tip: F[2], line: .8 });
  for (const e of [[60, 92, 34, 6], [70, 91, 26, 5.4], [78, 72, 22, 5], [88, 69, 26, 5]]) { const [x, y, h, w] = e; K.gem([[x - w * .7, y], [x - w, y - h * .6], [x - w * .1, y - h], [x + w, y - h * .66], [x + w * .7, y]], I[1], { table: .3, glow: I[2] }); }
  K.hem([[21, 88], [36, 91.6], [50, 92.4]], 5, K.shade(F[0], .45), { edge: au }); K.hem([[50, 92.4], [64, 91.6], [79, 88]], 5, K.shade(I[0], .45), { edge: sv });
  K.hem([[63.6, 12], [57, 27], [50, 38]], 6, K.shade(I[0], .5), { pat: 'none', edge: sv }); K.hem([[36.4, 12], [43, 27], [52, 41]], -6, K.shade(F[0], .5), { pat: 'none', edge: au }); K.solid(K.P('M31 48 C42 52 58 52 69 48 L70 55.6 C58 60 42 60 30 55.6Z'), '#2a1c34', { bevel: 2 }); K.relief(K.P('M31 49 C42 53 58 53 69 49'), au, 1.2);
  K.metal(K.ell(50, 52, 9), au, { bevel: 2 }); K.ball(50, 52, 6.6, F[1], { gloss: 0, in() { K.fill(K.P('M50 45 C56 48 44 55 50 59 L58 59 L58 45Z'), I[1]); } }); K.fill(K.ell(48, 49, 1.6, 1), '#fff');
}, { cat: 'body', base: '9:五行靈袍', fit: .97, fx: [[12, 28, 11], [88, 28, 11]] });
