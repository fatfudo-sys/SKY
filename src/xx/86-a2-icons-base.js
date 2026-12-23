// 86-a2-icons-base.js — 物品圖像（一）：丹藥、破境丹、天材地寶、用品、靈草靈果、作物與種子，以及未定義物品的通用畫法
// Kit and rules: 86-a-item-icons.js, docs/modules/icons.md. Coordinates are in the 100×100 design box.
const XX = window.XX; if (!XX || !XX.itemIcons) return;
const I = XX.itemIcons, def = I.def, TAU = Math.PI * 2, RAD = Math.PI / 180;
const GOLD = '#d9a441', RED = '#b8332c', GREEN = '#4f8f4a', WAX = '#f3e6c8';

// ===== shared pieces =====
const stem = (K, pts, w, c) => K.tube(pts, w, w * .6, c || '#5d7f3c');
/** Fruit stalk with one or two leaves. */
const twig = (K, x, y, c) => { K.tube([[x, y], [x + 1, y - 8], [x + 5, y - 14]], 3.4, 2.2, '#6b4a2c'); K.leaf(x + 2, y - 8, 62, 26, 12, c || GREEN, { bend: 24, prof: 'ovate' }); };
/** Cork or cloth stopper tied with a cord on a bottle mouth. */
const clothCap = (K, x, y, w, c, cord) => { K.solid(K.blob([[x - w * .5, y], [x - w * .56, y - w * .42], [x - w * .2, y - w * .72], [x + w * .25, y - w * .7], [x + w * .56, y - w * .4], [x + w * .5, y], [x, y + w * .14]]), c, { bevel: 4 }); K.folds([[x - w * .2, y - w * .6, x - w * .3, y - w * .3, x - w * .26, y], [x + w * .16, y - w * .6, x + w * .1, y - w * .3, x + w * .2, y]], c, 1.3); K.rope([[x - w * .5, y + 1], [x, y + 3.6], [x + w * .5, y + 1]], 2.6, cord); };
/** Pasted paper label with brush marks. */
const label = (K, x, y, w, h, c, ink) => { K.solid(K.rrect(x - w / 2, y - h / 2, w, h, 1), c || WAX, { bevel: 2, mat: 'paper' }); K.marks(x - w / 2, y - h / 2 + 1, w, h - 2, K.al(ink || '#7a1f1a', .9), { rows: Math.max(1, Math.round(h / w)) }); };
const crackle = (K, x, y, r, c, n) => { const g = K.g; g.strokeStyle = c; for (let i = 0; i < n; i++) { let a = K.rr(0, TAU), q = 0, X = x, Y = y; g.lineWidth = K.rr(.5, 1.2); g.beginPath(); g.moveTo(X, Y); while (q < 4) { a += K.rr(-.7, .7); X += Math.cos(a) * r * .28; Y += Math.sin(a) * r * .28; g.lineTo(X, Y); q++; } g.stroke(); } };
/** Swirling cloud lines on a pill. */
const swirl = (K, x, y, r, c, w) => { const g = K.g; g.strokeStyle = c; g.lineCap = 'round'; g.lineWidth = w || 1.6; for (const s of [[0, 0, .62, 0], [-.45, .5, .34, 2], [.55, -.38, .3, 4]]) { g.beginPath(); for (let i = 0; i <= 26; i++) { const t = i / 26, a = s[3] + t * 8.6, q = r * s[2] * (1 - t * .86); const X = x + s[0] * r + Math.cos(a) * q, Y = y + s[1] * r + Math.sin(a) * q * .9; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); } };
const taiji = (K, x, y, r, a, b, rot) => { const g = K.g; K.at(x, y, rot || 0, 1, () => { g.fillStyle = a; g.fillRect(-r, -r, 2 * r, 2 * r); g.fillStyle = b; g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); g.arc(0, r / 2, r / 2, Math.PI / 2, -Math.PI / 2, true); g.arc(0, -r / 2, r / 2, Math.PI / 2, -Math.PI / 2); g.fill(); g.fillStyle = a; g.beginPath(); g.arc(0, r / 2, r * .15, 0, TAU); g.fill(); g.fillStyle = b; g.beginPath(); g.arc(0, -r / 2, r * .15, 0, TAU); g.fill(); }); };
const dish = (K, x, y, r, c, o) => { K.lathe(x, [[y, r], [y + r * .16, r * .88], [y + r * .34, r * .5], [y + r * .44, r * .46]], c, Object.assign({ sq: .16 }, o)); K.solid(K.ell(x, y, r, r * .24), K.shade(c, .22), { hi: K.shade(c, .5), lo: K.lit(c, .25), bevel: 0 }); };

// ===== 1. 丹藥 =====
// 金創散: folded powder paper, spilled ochre powder
def('pill_11', (g, K) => {                                             // 攤開的藥紙，一堆赭紅藥粉，木匙一柄
  K.shadow(50, 88, 44, 7); const c = '#b8482a', pp = '#ecdcb4';
  K.solid(K.P('M6 66 L30 42 L52 34 L78 44 L95 64 L72 84 L48 92 L26 82Z'), pp, { mat: 'paper', bevel: 6 }); K.solid(K.P('M30 42 L52 34 L48 16 L38 22Z'), K.lit(pp, .4), { mat: 'paper', bevel: 3 }); K.solid(K.P('M52 34 L78 44 L76 26 L62 18Z'), K.shade(pp, .14), { mat: 'paper', bevel: 3 }); K.folds([[30, 42, 38, 62, 48, 91], [78, 44, 66, 66, 48, 91], [7, 66, 24, 68, 40, 72]], pp, 1.4);
  K.solid(K.blob([[22, 71], [30, 60], [38, 48], [46, 39], [54, 42], [62, 54], [74, 66], [77, 72], [62, 79], [40, 80]]), c, { mat: 'stone', bevel: 9, hi: '#f4a468', lo: '#5c1c18' }); K.soft(42, 50, 10, '#ffd0a0', .5); for (let i = 0; i < 30; i++) { const a = K.rr(0, TAU); g.fillStyle = K.al(i % 2 ? '#7a2414' : '#e47c4c', .95); g.beginPath(); g.arc(50 + Math.cos(a) * K.rr(26, 36), 71 + Math.sin(a) * K.rr(8, 14), K.rr(.6, 1.5), 0, TAU); g.fill(); }
  K.tube([[60, 58], [76, 38], [94, 14]], 5, 6.4, '#8a5a34'); K.solid(K.ell(56, 61, 10, 6.4, -42), '#9c683c', { bevel: 3 }); K.solid(K.ell(56.4, 59.6, 7, 4, -42), c, { bevel: 2, hi: '#f4a468' });
  K.rope([[14, 90], [28, 94], [40, 88], [30, 85], [20, 93]], 2.4, RED);
}, { fit: .97 });
// 小還丹: turned wooden box, three wax pills
def('pill_12', (g, K) => {
  K.shadow(50, 86, 38, 7);
  K.at(70, 40, 24, 1, () => { K.solid(K.ell(0, 0, 25, 25), '#7a4526', { mat: 'wood', bevel: 6 }); K.solid(K.ell(-1, -1, 19, 19), '#5d3019', { hi: '#3f1f12', lo: '#8a5531', bevel: 3 }); });
  K.solid(K.ell(42, 58, 30, 12), '#4a2514', { hi: '#2c140c', lo: '#7a4526', bevel: 4 });
  K.ball(31, 52, 12, '#c98235'); K.ball(53, 51, 12, '#bd7430'); K.ball(42, 58, 12.5, '#d8943f');
  g.save(); g.beginPath(); g.rect(0, 58, 100, 42); g.clip();
  K.lathe(42, [[58, 30], [72, 31], [82, 28]], '#93552d', { sq: .4, in() { for (let i = 0; i < 6; i++) { g.strokeStyle = K.al('#3a1a0c', .35); g.lineWidth = .8; g.beginPath(); g.ellipse(42, 60 + i * 5, 31, 12, 0, 0, Math.PI); g.stroke(); } } }); g.restore();
  g.save(); g.beginPath(); g.ellipse(42, 58, 27.5, 10.4, 0, 0, TAU); g.rect(0, 0, 100, 58); g.clip(); K.ball(42, 58, 12.5, '#d8943f'); g.restore();
  g.lineWidth = 2.2; g.strokeStyle = '#c08047'; g.beginPath(); g.ellipse(42, 58, 29, 11.4, 0, 0, Math.PI); g.stroke();
});
// 回元散: blue and white porcelain jar
def('pill_13', (g, K) => {
  const p = [[33, 11], [38, 14], [48, 27], [62, 30], [76, 23], [86, 17]];
  K.lathe(50, p, '#e9eef0', { gloss: .9, in() {
    g.strokeStyle = '#2b5fa8'; g.lineCap = 'round'; for (const y of [40, 43, 77, 80]) { g.lineWidth = y === 43 || y === 77 ? 2 : .9; g.beginPath(); g.ellipse(50, y, 34, 6, 0, 0, Math.PI); g.stroke(); }
    K.at(50, 64, 0, 1, () => { swirl(K, 0, 0, 15, '#2b5fa8', 2); swirl(K, -23, 2, 9, '#4a7cc0', 1.4); swirl(K, 23, 2, 9, '#234f90', 1.4); });
  } });
  clothCap(K, 50, 33, 27, '#3d6fa6', '#e0b65a');
});
// 大還丹: wax shell cracked open, scarlet pill inside
def('pill_14', (g, K) => {
  K.glow(46, 54, 46, '#ffb04a', .55);
  K.ball(68, 36, 25, '#f0dcae', { gloss: .3 }); K.solid(K.ell(63, 41, 19.5, 21, 40), '#b98a48', { hi: '#8a5c28', lo: '#e8c684', bevel: 4 });
  K.ball(38, 60, 27, '#f0dcae', { gloss: .4 }); K.solid(K.ell(42, 53, 23, 20, -38), '#b98a48', { hi: '#8a5c28', lo: '#e8c684', bevel: 4 });
  K.ball(45, 47, 19, '#c8281e', { gloss: .95, sss: '#ff7a3a', in() { swirl(K, 45, 47, 18, K.al('#ffcf6a', .85), 1.8); } });
  g.save(); g.beginPath(); g.moveTo(8, 50); g.lineTo(22, 44); g.lineTo(28, 53); g.lineTo(36, 55); g.lineTo(41, 64); g.lineTo(52, 63); g.lineTo(58, 71); g.lineTo(70, 68); g.lineTo(70, 96); g.lineTo(8, 96); g.clip(); K.ball(38, 60, 27, '#f0dcae', { gloss: 0 }); g.restore();
  K.line(K.poly([[13, 50], [22, 44], [28, 53], [36, 55], [41, 64], [52, 63], [58, 71], [62, 69]], true), '#fff6dc', 1.6);
  K.solid(K.P('M25 75 L35 69 L43 77 L32 82Z'), '#c2342a', { bevel: 2 }); K.spark(38, 39, 7, '#fff0c0');
});
// 煉氣聚靈丹: green pills gathered in a lotus leaf
def('pill_16', (g, K) => {
  K.shadow(50, 84, 38, 7); K.glow(50, 46, 40, '#8ff0b0', .45);
  K.solid(K.blob([[8, 52], [18, 40], [34, 44], [50, 36], [66, 44], [84, 40], [92, 54], [80, 72], [60, 84], [38, 84], [18, 72]]), '#3f7d4a', { bevel: 10, in() { g.strokeStyle = K.al('#a8dc98', .6); g.lineWidth = 1.2; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; g.beginPath(); g.moveTo(50, 64); g.quadraticCurveTo(50 + Math.cos(a) * 24, 60 + Math.sin(a) * 12, 50 + Math.cos(a) * 46, 60 + Math.sin(a) * 27); g.stroke(); } } });
  for (const q of [[34, 52, 12], [64, 52, 12.5], [49, 42, 13], [50, 61, 14]]) K.ball(q[0], q[1], q[2], '#5fc48a', { gloss: .9, sss: '#d8ffcf', in() { swirl(K, q[0], q[1], q[2], K.al('#eafff0', .7), 1.2); } });
  K.solid(K.blob([[14, 68], [30, 74], [50, 77], [72, 74], [87, 65], [78, 78], [58, 87], [36, 86]]), '#58995a', { bevel: 5 }); K.spark(60, 32, 6, '#d8ffe0');
}, { fit: 1.08 });
// 黃龍築基修為丹: a small dragon coiled round a yellow pill
def('pill_45', (g, K) => {
  K.shadow(50, 90, 34, 6); K.glow(50, 52, 46, '#ffd860', .5); const y = '#c87f18', fin = '#7d3a14';
  const spine = q => { for (let i = 1; i < q.length - 2; i += 2) { const a = q[i], b = q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; K.bit((a[0] + b[0]) / 2 - (b[1] - a[1]) / l * -3, (a[1] + b[1]) / 2 - (b[0] - a[0]) / l * -3, Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD + 200, 9, 5, fin); } };
  spine(K.curve([[74, 20], [90, 38], [86, 62], [66, 66]], 14)); K.tube([[74, 20], [90, 38], [86, 62], [66, 66], [42, 58]], 3, 9, y);
  for (const a of [10, 40, 66]) K.bit(76, 22, a - 70, 15, 5, fin);
  K.ball(50, 50, 25, '#f2b91e', { gloss: .95, sss: '#fff0a0', in() { swirl(K, 50, 50, 24, K.al('#a8641a', .45), 2); } });
  const q = K.curve([[86, 52], [76, 74], [50, 82], [26, 74], [14, 54], [18, 38]], 26); spine(q); K.tube(q, 9, 11, y, { n: 30 }); q.forEach((p, i) => { if (i % 2 && i < 24) { const b = q[i + 1], l = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1; K.line(K.poly([[p[0], p[1]], [p[0] - (b[1] - p[1]) / l * -4.6, p[1] + (b[0] - p[0]) / l * -4.6]], true), '#ffe69a', 1.4); } });
  for (const m of [[-150, 20], [-118, 23], [-92, 22], [-66, 18], [174, 17]]) K.bit(22, 32, m[0], m[1], 8, '#a8301c', { tip: '#f0a03c' });
  K.tube([[26, 22], [18, 12], [20, 3]], 4, 1.4, '#f3dfa8'); K.tube([[32, 20], [28, 9], [33, 2]], 4, 1.4, '#f3dfa8');
  K.solid(K.P('M18 36 C14 22 28 14 38 20 C44 18 47 22 50 22 C56 20 60 23 59 28 C58 32 54 32 50 32 L38 34 C34 42 22 44 18 36Z'), '#dc9420', { bevel: 6 }); K.solid(K.P('M32 36 L42 35 C48 36 53 35 55 38 C54 43 46 44 40 43 C34 43 30 41 32 36Z'), '#c07a18', { bevel: 3 }); K.fill(K.P('M36 34 L54 32 L53 37 L36 37Z'), '#6b1418'); for (const x of [41, 46, 51]) K.fill(K.P('M' + (x - 1.4) + ' 32.4 L' + (x + 1.4) + ' 32.2 L' + x + ' 36Z'), '#fff6e0');
  K.ball(34, 25, 3.4, '#fff4c0', { gloss: .5 }); K.ball(35, 25, 1.6, '#3a1208', { gloss: 0 }); K.line(K.P('M28 21 Q34 18 40 23'), fin, 2); K.ball(56, 25, 1.6, '#8a4a10', { gloss: 0 }); K.line(K.P('M57 28 C66 24 70 32 80 26'), '#ffe08a', 1.5); K.line(K.P('M54 33 C62 38 66 32 74 37'), '#ffe08a', 1.3);
});
// 洗脈靈丹: a clear pill in a crown of water
def('pill_47', (g, K) => {
  K.shadow(50, 87, 42, 7); K.glow(50, 50, 46, '#7fd4ff', .5); const w = '#2f8fd0';
  K.solid(K.ell(50, 79, 40, 11), w, { bevel: 6, hi: '#a8e4ff' }); K.line(K.ell(50, 79, 33, 8), K.al('#e6fbff', .7), 1.2);
  const jet = (x, y, tx, ty, k) => { K.tube([[x, y], [x + (tx - x) * .25, y - (y - ty) * .5], [tx, ty]], 13 * k, 4 * k, w); K.ball(tx, ty, 4 * k, '#8fdcff', { gloss: 1 }); };
  jet(30, 74, 24, 30, 1); jet(70, 74, 78, 28, 1); jet(20, 78, 10, 46, .85); jet(80, 78, 91, 46, .85);
  K.ball(50, 45, 23, '#7cc8f0', { gloss: 1, sss: '#f0ffff', in() { for (const d of ['M50 68 L50 48 L40 38 L37 28', 'M50 48 L61 39 L64 29', 'M50 56 L60 53 L68 56', 'M40 38 L31 41']) K.beam(K.P(d), '#c8f8ff', 1); } });
  K.solid(K.blob([[14, 78], [22, 66], [30, 73], [38, 66], [44, 73], [51, 65], [58, 73], [65, 66], [72, 73], [79, 66], [86, 78], [70, 87], [50, 90], [30, 87]]), '#4aa8e4', { hi: '#e0f8ff', bevel: 7, gloss: .4 }); K.line(K.P('M26 80 Q50 88 74 80'), K.al('#e6fbff', .8), 1.5);
  for (const q of [[38, 14, 2.6], [62, 12, 3], [88, 32, 2], [14, 32, 2.2]]) K.ball(q[0], q[1], q[2], '#8fdcff', { gloss: 1 }); K.spark(42, 34, 7);
});
// 培元丹: celadon double gourd with red cord
def('pill_41', (g, K) => {
  K.shadow(48, 88, 32, 7);
  K.tube([[46, 14], [47, 8], [53, 6]], 4, 3, '#7a5a30');
  K.lathe(46, [[14, 4], [18, 5], [24, 12], [32, 15], [40, 11], [45, 8], [51, 13], [62, 25], [74, 25], [84, 14]], '#8fc0a0', { gloss: .9, in() { swirl(K, 46, 66, 18, K.al('#e8f6e0', .5), 1.8); } });
  K.rope([[37, 45], [46, 48], [55, 45]], 3.6, RED); K.rope([[55, 46], [66, 44], [72, 52], [70, 58]], 2.2, RED); K.tassel(70, 58, 17, 9, RED); K.ball(56, 46, 3, RED);
  K.ball(80, 83, 8, '#e0b24c', { gloss: .9 }); K.ball(68, 88, 6.6, '#d3a03e', { gloss: .9 });
});
// 九轉還魂仙丹: golden pill, nine lights circling, resting on cloud
def('pill_18', (g, K) => {
  K.shadow(50, 90, 36, 6, .35); K.glow(50, 44, 50, '#ffe08a', .75);
  K.back(() => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2; g.fillStyle = K.al('#ffe9a8', .28); g.beginPath(); g.moveTo(50, 44); g.arc(50, 44, 47, a, a + .3); g.fill(); } });
  K.ring(50, 46, 40, 13, -16, 2.4, GOLD, 'back'); K.cloud(50, 82, 80, '#f0e6d8');
  K.ball(50, 45, 25, '#f0b32c', { gloss: 1, sss: '#fff2a8', in() { g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.strokeStyle = K.al(i % 2 ? '#fff2b0' : '#a4560f', .6); g.lineWidth = 2; g.beginPath(); g.ellipse(50, 45, 25 - i * 5.5, 12 - i * 2.2, -.5, i, i + 4.6); g.stroke(); } } });
  K.ring(50, 46, 40, 13, -16, 2.4, GOLD, 'front');
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .35, X = 40 * Math.cos(a), Y = 13 * Math.sin(a), r = -16 * RAD; if (Y < -4 && Math.abs(X) < 26) continue; K.ball(50 + X * Math.cos(r) - Y * Math.sin(r), 46 + X * Math.sin(r) + Y * Math.cos(r), 4.2, i % 3 ? '#ffe28a' : '#e2553a', { gloss: .9 }); }
  K.spark(40, 30, 9, '#fff4c8');
});

// ===== 2. 破境丹 =====
// 易筋鍛骨丹: ivory pill wound in red sinew, on two bones
def('pill_01', (g, K) => {
  K.shadow(50, 89, 40, 6); K.bone(16, 26, 84, 84, 11); K.tube([[74, 62], [86, 54], [92, 40], [84, 30]], 4.4, 2, '#b83a2c');
  K.ball(47, 53, 29, '#ead8b4', { gloss: .7, sss: '#fff6e0', in() { for (const f of [[.3, 1], [1.2, .7], [2.2, .85]]) for (const w of [[5, '#7c1f1a'], [3.4, '#c8402f'], [1.2, '#f08a70']]) { g.strokeStyle = w[1]; g.lineWidth = w[0]; g.beginPath(); g.ellipse(47 - w[0] * .06, 53 - w[0] * .08, 31, 11 * f[1], f[0], 0, TAU); g.stroke(); } } });
  K.tube([[30, 74], [18, 80], [10, 72], [14, 62]], 4.4, 2, '#b83a2c');
});
// 引氣破關丹: ribbons of qi spiral into a pale blue pill
def('pill_02', (g, K) => {
  K.shadow(50, 88, 26, 6, .4); K.glow(50, 50, 48, '#9fe0ff', .5); const c = '#a9dff0';
  const band = (pts, w) => K.tube(pts, 0, 0, c, { n: 30, w: t => w * Math.sin(Math.PI * Math.min(1, t * 1.02 + .02)) + .6 });
  band([[86, 12], [66, 10], [34, 18], [20, 34], [30, 44]], 9); band([[78, 46], [88, 34], [80, 24], [60, 22]], 6);
  K.ball(50, 50, 24, '#4c8fd0', { gloss: 1, sss: '#b8f0ff', in() { swirl(K, 50, 50, 24, K.al('#e8fbff', .8), 2); } });
  band([[14, 44], [20, 62], [48, 70], [78, 60], [86, 44]], 9); band([[80, 70], [66, 84], [40, 86], [22, 76], [26, 66]], 7); K.motes(7, '#c8f4ff', 12, 12, 90, 88);
});
// 宗師意境破障丹: dark shell bursting, gold light within
def('pill_03', (g, K) => {
  K.shadow(50, 90, 28, 6, .35); K.glow(50, 50, 48, '#ffb23c', .7);
  K.ball(50, 50, 24, '#ffc648', { gloss: .6, sss: '#ffffff' });
  const S = '#4a3a56', P = [[[26, 38], [40, 24], [47, 40], [36, 50]], [[50, 22], [68, 26], [64, 40], [52, 38]], [[72, 32], [80, 50], [66, 54], [66, 42]], [[22, 46], [36, 54], [40, 70], [26, 62]], [[44, 56], [58, 58], [56, 78], [42, 74]], [[64, 58], [78, 56], [70, 72], [60, 74]]];
  P.forEach((p, i) => { const mx = p.reduce((a, q) => a + q[0], 0) / 4, my = p.reduce((a, q) => a + q[1], 0) / 4, k = 1.13; K.solid(K.poly(p.map(q => [q[0] + (mx - 50) * (k - 1) * 2, q[1] + (my - 50) * (k - 1) * 2])), i % 2 ? S : K.lit(S, .1), { bevel: 5, hi: '#8a769a' }); });
  for (const q of [[14, 24, 6, 20], [84, 20, 7, 50], [90, 66, 5, 10], [12, 74, 5, 70], [50, 9, 5, 30], [76, 86, 5, 0]]) K.at(q[0], q[1], q[3], 1, () => K.solid(K.poly([[-q[2], -q[2] * .5], [q[2] * .6, -q[2] * .8], [q[2], q[2] * .5], [-q[2] * .3, q[2] * .8]]), S, { bevel: 2, hi: '#a08cb0' }));
  K.spark(50, 49, 11, '#ffe9a8');
});
// 開脈通玄靈丹: violet pill, glowing meridian branches
def('pill_04', (g, K) => {                                             // 玉脈如枝，托起一枚開竅的紫丹
  K.shadow(50, 92, 28, 5); K.glow(50, 42, 46, '#7fe8e0', .5); const j = '#46b8a4', T = (p, a, b) => K.tube(p, a, b, j);
  T([[52, 60], [58, 34], [54, 6]], 5, 1.6); T([[44, 62], [38, 36], [30, 10]], 5, 1.6);
  K.ball(50, 43, 25, '#5a3f8c', { gloss: .9, sss: '#b080f0', in() { for (const d of ['M50 70 C46 58 56 52 50 40 C46 32 52 26 50 18', 'M50 52 C40 50 36 44 34 36', 'M52 46 C60 44 64 38 66 30']) K.beam(K.P(d), '#58e0d0', 1.3); } });
  K.solid(K.blob([[36, 91], [44, 80], [50, 74], [57, 80], [66, 91], [50, 94]]), j, { mat: 'jade', bevel: 5 });
  T([[50, 82], [34, 76], [20, 58], [18, 38], [11, 26]], 9, 1.8); T([[21, 56], [10, 52], [5, 44]], 4, 1.4); T([[50, 82], [67, 76], [81, 58], [83, 36], [91, 22]], 9, 1.8); T([[81, 56], [91, 52], [96, 45]], 4, 1.4); T([[50, 84], [46, 72], [38, 66], [32, 56]], 6, 1.6); T([[50, 84], [57, 72], [66, 64]], 6, 1.6);
  for (const q of [[11, 26], [5, 44], [30, 10], [54, 6], [91, 22], [96, 45]]) K.spark(q[0], q[1], 5, '#b8fff0');
}, { fit: .94 });
// 天地築基丹: heaven above, earth below, on a square stone base
def('pill_05', (g, K) => {                                             // 方壇三層為地，圓丹懸空為天
  K.shadow(50, 92, 44, 6); K.glow(50, 28, 34, '#ffe2a0', .75); K.back(() => { g.fillStyle = K.lin(0, 4, 0, 62, 0, K.al('#fff0c0', 0), .4, K.al('#fff0c0', .5), 1, K.al('#fff0c0', .15)); g.beginPath(); g.moveTo(34, 0); g.lineTo(66, 0); g.lineTo(70, 62); g.lineTo(30, 62); g.fill(); });
  const tier = (y, w, h, c) => { const d = w * .3; K.solid(K.P(`M${50 - w} ${y} L50 ${y + d} L50 ${y + d + h} L${50 - w} ${y + h}Z`), c, { mat: 'stone', bevel: 2 }); K.solid(K.P(`M${50 + w} ${y} L50 ${y + d} L50 ${y + d + h} L${50 + w} ${y + h}Z`), K.shade(c, .4), { mat: 'stone', bevel: 2 }); K.solid(K.P(`M${50 - w} ${y} L50 ${y - d} L${50 + w} ${y} L50 ${y + d}Z`), K.lit(c, .3), { mat: 'stone', bevel: 2 }); };
  tier(74, 44, 8, '#8c7c68'); tier(65, 33, 8, '#9c8a70'); tier(57, 21, 7, '#b49c70'); K.line(K.P('M34 57 L50 52.2 L66 57 L50 61.8Z'), '#f0c860', 1.4);
  K.ball(50, 27, 21, '#d89a34', { gloss: .9, sss: '#ffe890', in() { K.fill(K.P('M26 4 L74 4 L74 24 C62 34 56 14 44 24 C38 30 32 32 26 28Z'), '#3f74b8'); K.line(K.P('M26 28 C32 32 38 30 44 24 C56 14 62 34 74 24'), '#fff0c0', 1.8); swirl(K, 58, 38, 9, '#8a4c18', 1.2); } });
  K.spark(43, 16, 8, '#fff4d0'); K.motes(7, '#ffe8a0', 18, 34, 82, 60);
});
// 定心降塵丹: still grey-blue pill in a celadon bowl, dust settling
def('pill_06', (g, K) => {
  K.shadow(50, 88, 34, 7); K.glow(50, 36, 34, '#dce8ff', .45);
  K.solid(K.ell(50, 54, 37, 12), '#3f7468', { hi: '#23443e', lo: '#8fd0b4', bevel: 5 }); K.ball(50, 41, 23, '#8fa4cc', { gloss: .95, sss: '#eef2ff', in() { K.soft(50, 60, 20, '#5f8c90', .7); K.soft(42, 40, 13, '#f4f0ff', .5); g.strokeStyle = K.al('#f0f4ff', .7); g.lineWidth = 1.5; for (const y of [40, 47, 53]) { g.beginPath(); g.moveTo(26, y); g.bezierCurveTo(36, y - 7, 44, y + 6, 54, y - 2); g.bezierCurveTo(62, y - 7, 68, y + 2, 76, y - 3); g.stroke(); } } });
  g.save(); g.beginPath(); g.moveTo(0, 54); g.lineTo(13, 54); g.ellipse(50, 54, 37, 12, 0, Math.PI, 0, true); g.lineTo(100, 54); g.lineTo(100, 100); g.lineTo(0, 100); g.clip();
  K.lathe(50, [[54, 37], [66, 33], [78, 19], [84, 15], [89, 16]], '#6fb898', { sq: .32, gloss: .8, in() { for (let i = -4; i < 5; i++) K.line(K.P(`M${50 + i * 9} 60 Q${50 + i * 8} 72 ${50 + i * 3.4} 84`), K.al('#38705c', .5), 1.3); } }); g.restore();
  g.strokeStyle = '#d8f0e0'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(50, 54, 36.4, 11.6, 0, .1, Math.PI - .1); g.stroke(); K.motes(12, '#e8dcb8', 18, 6, 82, 40);
});
// 九轉凝元結金丹: faceted gold core inside turning rings
def('pill_07', (g, K) => {
  K.shadow(50, 92, 34, 5); K.glow(50, 32, 46, '#ffd050', .75); const b = '#8a6a3c';
  K.back(() => { for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .42; g.fillStyle = K.al('#ffe9a0', .3); g.beginPath(); g.moveTo(50, 56); g.arc(50, 40, 48, a - .08, a + .08); g.fill(); } });
  for (const s of [-1, 1]) K.solid(K.P(`M${50 + s * 26} 58 L${50 + s * 28} 40 L${50 + s * 40} 40 L${50 + s * 38} 60 L${50 + s * 33} 60 L${50 + s * 34} 46 L${50 + s * 32} 46 L${50 + s * 31} 60Z`), b, { mat: 'metal', bevel: 2 });
  K.solid(K.ell(50, 57, 32, 8.5), '#ffb02c', { hi: '#6b3414', lo: '#fff0a0', bevel: 4 });
  const P = []; for (let i = 0; i < 9; i++) P.push([50 + Math.sin(i / 9 * TAU) * 23, 32 - Math.cos(i / 9 * TAU) * 23]); K.tube([[30, 58], [36, 50], [62, 54], [76, 42], [70, 30]], 5, 1.4, '#ffc93c'); K.gem(P, '#f5b01c', { table: .52, tx: -2, ty: -3, glow: '#fff3a0' }); K.tube([[70, 58], [60, 50], [36, 50], [24, 38], [29, 26]], 5, 1.4, '#ffc93c');
  for (const x of [28, 72]) K.tube([[x, 78], [x + (x - 50) * .12, 93]], 9, 6, b, { n: 4 });
  g.save(); g.beginPath(); g.moveTo(0, 57); g.lineTo(17, 57); g.ellipse(50, 57, 33, 9, 0, Math.PI, 0, true); g.lineTo(100, 57); g.lineTo(100, 100); g.lineTo(0, 100); g.clip();
  K.lathe(50, [[57, 33], [61, 34], [64, 30], [74, 31], [82, 25], [85, 16]], b, { mat: 'metal', sq: .28, in() { K.line(K.P('M16 67 Q50 78 84 67 M18 77 Q50 88 82 77'), K.al('#2c1c10', .7), 1.4); for (const x of [36, 50, 64]) swirl(K, x, 78 - Math.abs(x - 50) * .12, 6, K.al('#2c1c10', .75), 1.3); } }); g.restore(); K.tube([[50, 84], [50, 95]], 9, 6, b, { n: 4 });
  g.strokeStyle = '#ffe0a0'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(50, 57, 32, 8.6, 0, .15, Math.PI - .15); g.stroke(); K.spark(42, 21, 10, '#fff4c0');
});
// 紫府護魂凝神丹: violet pill with a soul flame inside a crescent stand
def('pill_08', (g, K) => {
  K.shadow(50, 91, 30, 6); K.glow(50, 44, 44, '#b98aff', .6);
  K.flame(50, 34, 26, 32, '#8f6ae8', { cool: 1 });
  K.ball(50, 48, 23, '#7d4fc0', { gloss: 1, sss: '#e6b8ff', in() { K.soft(50, 52, 14, '#f8e8ff', .9); swirl(K, 50, 48, 22, K.al('#e8d0ff', .5), 1.6); } });
  K.solid(K.P('M14 34 C10 62 26 80 50 80 C74 80 90 62 86 34 C80 56 68 68 50 68 C32 68 20 56 14 34Z'), '#c79a3c', { mat: 'metal', bevel: 5 });
  K.lathe(50, [[78, 6], [84, 9], [90, 19]], '#c79a3c', { mat: 'metal' }); K.ball(14, 33, 3.6, '#d8604c'); K.ball(86, 33, 3.6, '#d8604c'); K.gem([[50, 68], [55, 74], [50, 80], [45, 74]], '#8f5ae0');
});
// 混元九轉金丹: black and gold taiji sphere, nine studs
def('pill_09', (g, K) => {
  K.shadow(50, 90, 30, 7); K.glow(50, 50, 50, '#ffcf60', .6);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU - 1.3; K.leaf(50 + Math.cos(a) * 28, 50 + Math.sin(a) * 28, a / RAD + 90, 17, 12, '#e8a62c', { prof: 'lotus', vein: 0, tip: '#fff0a8' }); }
  K.ball(50, 50, 31, '#e6ac34', { gloss: 1, in() { taiji(K, 50, 50, 31, '#f4c650', '#2a1f33', 28); g.strokeStyle = K.al('#fff0b0', .7); g.lineWidth = 1.2; g.beginPath(); g.arc(50, 50, 28.5, 0, TAU); g.stroke(); } });
  K.spark(36, 32, 8, '#fff4c8');
});
// 孕嬰天劫化神丹: a sleeping spirit child in the pill, lightning round it
def('pill_10', (g, K) => {
  K.shadow(50, 91, 26, 5, .35); K.glow(50, 50, 50, '#a8b8ff', .65);
  K.bolt(14, 14, 30, 40, '#8f9cff', 1.8, 5); K.bolt(88, 16, 70, 38, '#8f9cff', 1.8, 5); K.bolt(90, 82, 70, 64, '#8f9cff', 1.6, 4); K.bolt(12, 80, 30, 66, '#8f9cff', 1.6, 4);
  K.ball(50, 51, 31, '#5468c0', { gloss: .9, sss: '#c8b0ff', line: 1, in() {
    K.soft(50, 52, 28, '#ffe6b0', .95); const b = '#f0b878';
    K.ball(43, 42, 9.5, b, { gloss: .3, line: .5 }); K.solid(K.blob([[46, 50], [58, 47], [67, 56], [64, 68], [50, 72], [40, 66], [42, 57]]), b, { bevel: 6, line: .5 }); K.tube([[60, 66], [50, 62], [40, 65]], 8, 6, b, { line: .5 }); K.tube([[52, 53], [44, 58], [40, 54]], 5.4, 4, b, { line: .5 }); K.line(K.P('M38 43 Q40 45 42 43.5'), '#6b3a22', 1);
  } });
  K.spark(36, 32, 7);
});

// ===== 3. 行功丹（一時增益） =====
// 疾風輕身丹: feathers and wind
def('pill_b1', (g, K) => {
  K.shadow(52, 86, 26, 6, .35); K.glow(52, 52, 40, '#a8f0dc', .4); const f = (x, y, a, l, w) => K.leaf(x, y, a, l, w, '#d8efe6', { prof: 'blade', bend: -26, vein: 9, vc: '#6fa89c', va: .6, base: '#8fcabb' });
  f(40, 62, -98, 36, 11); f(40, 56, -78, 40, 12); f(42, 50, -58, 40, 12); f(46, 44, -38, 35, 11);
  K.ball(56, 56, 24, '#4fb49c', { gloss: 1, sss: '#d0ffe8', in() { swirl(K, 56, 56, 23, K.al('#eafff6', .75), 1.9); } });
  K.tube([[8, 84], [34, 90], [66, 88], [90, 72], [92, 58], [84, 54]], 1, 4.6, '#c8f0e4', { line: .6 }); K.tube([[56, 24], [72, 18], [84, 24], [80, 32], [73, 29]], 1, 3.6, '#c8f0e4');
}, { fit: .93, dx: 2 });
// 赤焰破軍丹: a spear of fire
def('pill_b2', (g, K) => {
  K.shadow(50, 92, 28, 5); K.glow(50, 46, 50, '#ff7a30', .65);
  K.flame(26, 76, 28, 52, '#e84a14', { lean: -7 }); K.flame(74, 76, 28, 54, '#e84a14', { lean: 7 }); K.flame(50, 70, 44, 68, '#f0601e');
  K.ball(50, 63, 26, '#b81c10', { gloss: .9, sss: '#ff8a30', in() { for (const d of ['M40 90 L44 74 L36 66 L40 54 L34 46', 'M44 74 L56 70 L60 56 L54 46', 'M56 70 L66 76 L74 70', 'M60 56 L70 52', 'M36 66 L26 68']) K.beam(K.P(d), '#ff8a1c', 1.3); } });
  K.flame(33, 88, 13, 22, '#f0601e', { lean: -3 }); K.flame(66, 89, 14, 20, '#f0601e', { lean: 3 }); K.motes(8, '#ffb050', 14, 6, 86, 46);
});
// 玄龜鎮岳丹: tortoise-shell pill over rock
def('pill_b3', (g, K) => {
  K.shadow(50, 89, 40, 7);
  K.solid(K.P('M8 84 L18 64 L28 70 L38 56 L62 58 L72 68 L82 60 L92 84 L70 91 L28 91Z'), '#6d6a66', { mat: 'stone', bevel: 7 }); K.line(K.P('M18 64 L22 80 L16 88 M38 56 L36 72 L42 84 M72 68 L68 80 L74 89 M82 60 L82 76'), K.al('#2a2430', .6), 1.1);
  K.ball(50, 44, 31, '#3e6a50', { gloss: .8, sss: '#8cc890', in() {
    const h = (x, y, r) => { const p = []; for (let i = 0; i < 6; i++) p.push([x + Math.sin(i * TAU / 6) * r, y - Math.cos(i * TAU / 6) * r]); const q = K.poly(p); K.solid(q, '#5b8a58', { bevel: 4, line: 0 }); K.line(q, '#1e3a30', 2); K.line(K.poly(p.map(v => [x + (v[0] - x) * .5, y + (v[1] - y) * .5])), K.al('#c8d890', .7), 1); };
    for (const q of [[50, 44], [50 - 21, 44], [50 + 21, 44], [39.5, 26], [60.5, 26], [39.5, 62], [60.5, 62]]) h(q[0], q[1], 11.6);
  } });
});
// 太清悟道丹: pearl pill, halo, clear cloud
def('pill_b4', (g, K) => {
  K.shadow(50, 91, 34, 6, .35); K.glow(50, 42, 48, '#cfe8ff', .7); K.ring(50, 42, 36, 36, 0, 2.2, '#d8b45a');
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.gem([[50 + Math.cos(a) * 41, 42 + Math.sin(a) * 41], [50 + Math.cos(a + .09) * 36, 42 + Math.sin(a + .09) * 36], [50 + Math.cos(a) * 31, 42 + Math.sin(a) * 31], [50 + Math.cos(a - .09) * 36, 42 + Math.sin(a - .09) * 36]], '#e8c468', { table: 0 }); }
  K.ball(50, 42, 24, '#dfe6f4', { gloss: 1, sss: '#ffe6f4', in() { K.soft(60, 36, 12, '#a8d8f0', .6); K.soft(42, 54, 12, '#f4c8e0', .6); swirl(K, 50, 42, 23, K.al('#8aa4cc', .6), 1.6); } });
  K.cloud(50, 82, 78, '#8fbce0'); K.spark(41, 29, 8);
});
// 拓脈丹: bamboo tube pouring out orange pills
def('dt_01', (g, K) => {
  K.shadow(50, 86, 42, 7); const b = '#8aa04c';
  K.at(62, 40, 58, 1, () => { K.lathe(0, [[-34, 15], [-20, 14], [-19, 15.4], [-17, 14], [18, 14], [19, 15.4], [21, 14], [30, 15]], b, { hard: 1, gloss: .6 }); K.solid(K.ell(0, 30, 15, 6), '#3c3a1c', { hi: '#1e1c10', lo: '#c0b878', bevel: 2 }); K.line(K.ell(0, 30, 14.4, 5.4), '#dcd8a0', 1.6); K.solid(K.P('M-15 -4 Q0 2 15 -4 L15 4 Q0 10 -15 4Z'), RED, { bevel: 2 }); });
  for (const q of [[34, 60, 9.5], [20, 72, 10], [44, 74, 11], [64, 79, 9], [30, 84, 9]]) K.ball(q[0], q[1], q[2], '#d9702c', { gloss: .85, in() { g.strokeStyle = K.al('#ffe0a0', .7); g.lineWidth = 1.2; g.beginPath(); g.arc(q[0], q[1], q[2] * .55, .4, 4.6); g.stroke(); } });
});
// 玄元靈乳: jade cup, one white drop falling
def('dt_02', (g, K) => {
  K.shadow(50, 92, 28, 5); K.glow(50, 50, 44, '#d8fff0', .55); const j = '#4fbc90';
  K.solid(K.P('M22 4 C34 7 64 7 80 3 C70 10 62 12 58 16 C55 22 53 28 50 34 C47 28 45 21 41 16 C36 11 28 10 22 4Z'), '#c8bca4', { bevel: 5, hi: '#f4ecd8' }); K.line(K.P('M46 9 Q49 18 50 30 M56 9 Q53 16 52 24'), K.al('#fffaf0', .8), 1.2);
  K.solid(K.ell(50, 58, 33, 10), '#2f7a62', { bevel: 3 }); K.solid(K.ell(50, 59, 30, 8.2), '#f8f6e6', { lo: '#c4e0d0', bevel: 3 }); K.line(K.ell(50, 59, 15, 3.8), K.al('#9cc4b0', .9), 1.1); K.solid(K.P('M50 36 C53 43 55 46 55 49.5 C55 53 53 55 50 55 C47 55 45 53 45 49.5 C45 46 47 43 50 36Z'), '#fbfaf0', { lo: '#a8d8c4', bevel: 3, gloss: .9 });
  g.save(); g.beginPath(); g.moveTo(0, 58); g.lineTo(17, 58); g.ellipse(50, 58, 33, 10, 0, Math.PI, 0, true); g.lineTo(100, 58); g.lineTo(100, 100); g.lineTo(0, 100); g.clip();
  K.lathe(50, [[58, 33], [66, 32], [76, 24], [83, 12], [87, 11], [92, 17]], j, { sq: .31, gloss: .9, in() { K.soft(62, 70, 16, '#d8ffe0', .8); K.soft(34, 74, 10, '#1f6e50', .5); for (let i = -4; i < 5; i++) K.leaf(50 + i * 5, 90, i * 13, 28, 12, j, { prof: 'lotus', vein: 0, line: .5, sheen: .6 }); } });
  K.solid(K.P('M58 66 C62 66 66 65 69 64 C70 72 68 78 65.5 78 C63 78 64 72 62 72 C60 72 59 71 58 66Z'), '#fbfaf0', { bevel: 2 }); g.restore();
  g.strokeStyle = '#dcfaea'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(50, 58, 32.4, 9.6, 0, .1, Math.PI - .1); g.stroke();
});
// 紫府蓮心: violet lotus with a burning seed
def('dt_03', (g, K) => {
  K.shadow(50, 88, 34, 7); K.glow(50, 38, 48, '#d89aff', .7);
  K.lotus(50, 78, 50, '#8a3cc8', { tip: '#f4a8f0', base: '#4a1f98', heart() { K.soft(50, 42, 30, '#ffb0e8', .95); K.solid(K.P('M50 4 C54 16 70 26 68 42 C66 56 58 60 50 60 C42 60 34 56 32 42 C30 26 46 16 50 4Z'), '#f0489c', { hi: '#fff0d0', lo: '#8a1f8c', bevel: 10, gloss: 1, in() { K.soft(52, 46, 17, '#ffe28a', 1); K.soft(52, 48, 9, '#ffffff', .9); g.strokeStyle = K.al('#ffd0f0', .7); g.lineWidth = 1.1; for (const d of [-14, -5, 5, 14]) { g.beginPath(); g.moveTo(50, 6); g.quadraticCurveTo(50 + d * 1.6, 34, 50 + d * .4, 60); g.stroke(); } } }); } });
  K.spark(51, 42, 12, '#fff0b8'); K.motes(7, '#f0c0ff', 12, 6, 88, 36);
}, { fit: .84 });
// 靈泉水: glass flask of spring water
def('lingquan', (g, K) => {
  K.shadow(50, 89, 32, 7); K.glow(50, 58, 42, '#80e0ff', .45); const p = K.lathe(50, [[22, 9], [26, 8], [36, 8], [46, 20], [60, 29], [74, 27], [86, 16]], '#ffffff', { path: 1 });
  K.glass(p, '#2f9fd0', 50, { in() { for (const q of [[42, 72], [56, 66], [50, 78]]) K.soft(q[0], q[1], 10, '#c8ffff', .5); K.leaf(38, 80, 20, 26, 7, '#4fa878', { vein: 3 }); K.leaf(42, 82, -24, 20, 6, '#3f9068', { vein: 3 }); } });
  K.lathe(50, [[10, 9], [16, 8], [24, 7]], '#a8774a', { mat: 0, sq: .3 }); K.rope([[41, 35], [50, 38], [59, 35]], 3, '#d8c08c'); K.rope([[59, 35], [70, 38], [73, 48]], 2, '#d8c08c'); K.gem([[73, 47], [78, 54], [73, 62], [68, 54]], '#6fd0c0'); K.spark(38, 56, 7);
});

// ===== 4. 天材地寶、靈草 =====
// 七葉金創草: seven leaflets in a fan, gold veins
def('tr_01', (g, K) => {
  K.shadow(50, 90, 22, 5); stem(K, [[50, 90], [48, 74], [50, 54]], 5);
  [[-108, 34], [108, 34], [-72, 41], [72, 41], [-36, 45], [36, 45], [0, 48]].forEach(q => K.leaf(50, 56, q[0], q[1], 16, '#4c9a4c', { prof: 'spoon', bend: q[0] * .12, vc: '#f2d05c', va: .95, vein: 5, tip: '#86c256' })); K.ball(50, 56, 4, '#e8c04a'); K.leaf(49, 80, -60, 18, 8, '#4c8a40'); K.spark(50, 22, 5, '#fff0a8');
});
// 百年老山野參
const ginseng = (K, g, c, o) => {
  o = o || {}; const T = (p, a, b) => K.tube(p, a, b, c);
  for (const p of [[[40, 78], [30, 86], [18, 87]], [[36, 82], [32, 91], [24, 95]], [[62, 80], [70, 88], [82, 89]], [[62, 84], [64, 92], [72, 96]], [[34, 56], [20, 62], [12, 74]], [[66, 56], [80, 60], [89, 71]]]) T(p, 3, .8);
  T([[44, 66], [40, 78], [38, 92]], 13, 2); T([[56, 66], [60, 78], [64, 93]], 13, 2); T([[42, 50], [30, 54], [22, 66]], 9, 1.6); T([[58, 50], [70, 53], [79, 64]], 9, 1.6);
  K.solid(K.blob([[45, 40], [55, 40], [62, 48], [62, 60], [57, 72], [50, 70], [43, 72], [38, 60], [38, 48]]), c, { bevel: 8, gloss: .3 }); g.strokeStyle = K.al(K.shade(c, .6), .6); g.lineWidth = .9; for (let i = 0; i < 9; i++) { const y = 44 + i * 3, x = K.rr(40, 52); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 4, y + 1.6, x + K.rr(6, 9), y); g.stroke(); }
};
def('tr_02', (g, K) => {
  K.shadow(50, 94, 34, 4, .4); const c = '#d2a05c', T = (p, a, b) => K.tube(p, a, b, c);
  for (const p of [[[50, 78], [66, 86], [84, 84], [94, 90]], [[44, 80], [40, 90], [46, 97]], [[36, 70], [20, 70], [10, 80]], [[60, 62], [76, 62], [88, 70]], [[38, 54], [26, 54], [14, 48]], [[56, 86], [62, 94], [74, 96]], [[30, 84], [20, 88], [12, 94]]]) T(p, 3.2, .7);
  T([[56, 66], [62, 80], [56, 92]], 14, 2); T([[44, 62], [32, 78], [26, 94]], 17, 2.4);
  K.solid(K.blob([[45, 34], [54, 34], [60, 42], [66, 54], [62, 68], [52, 72], [40, 74], [32, 66], [34, 52], [40, 42]]), c, { bevel: 9, gloss: .4 }); T([[47, 38], [51, 32], [48, 26], [51, 20]], 7, 5); g.strokeStyle = K.al('#5a3414', .6); g.lineWidth = 1; for (let i = 0; i < 11; i++) { const y = 28 + i * 4.4, x = 49 + K.rr(-9, 0) * Math.min(1, i / 3), l = K.rr(4, 11); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * .5, y + 2, x + l, y); g.stroke(); }
  stem(K, [[51, 22], [54, 16], [62, 10]], 3.4, '#7f9c3c'); for (const q of [[-104, 30], [-66, 32], [-30, 24]]) K.leaf(52, 20, q[0], q[1], 13, '#3f9440', { prof: 'ovate', bend: -14, serr: 7 }); for (const q of [[100, 30], [64, 26]]) K.leaf(54, 18, q[0], q[1], 13, '#4aa048', { prof: 'ovate', bend: 14, serr: 7 }); for (const q of [[62, 7], [70, 9], [66, 3], [66, 13], [73, 4]]) K.ball(q[0], q[1], 4.4, '#d8241a', { gloss: .9 });
}, { fit: .95 });
// 先天無漏花：raw = closed pale bud with roots; refined = open golden flower in crystal dew
def('tr_03r', (g, K) => {
  K.shadow(50, 92, 24, 5); for (const p of [[[50, 78], [42, 86], [32, 92]], [[50, 78], [52, 88], [48, 96]], [[50, 78], [60, 86], [68, 91]]]) K.tube(p, 3, .8, '#b89a6c');
  stem(K, [[50, 82], [53, 66], [49, 52]], 4.6, '#6f9a58'); K.leaf(52, 74, -70, 32, 14, '#5c945c', { bend: -30, prof: 'ovate' }); K.leaf(52, 70, 66, 34, 14, '#6aa262', { bend: 34, prof: 'ovate' });
  const q = { prof: 'lotus', tip: '#c8dca0', base: '#eaf0d0', vein: 4, va: .35 }; for (const a of [-30, 30, -14, 14]) K.leaf(50 + a * .1, 54, a, 40, 19, '#e4ecc8', Object.assign({ bend: -a * 1.5 }, q)); K.leaf(50, 55, 0, 42, 18, '#f0f4dc', q); for (const a of [-52, 52, 0]) K.leaf(50, 56, a, 17, 11, '#6fa05c', { bend: -a * .8 });
});
def('tr_03', (g, K) => {
  K.shadow(50, 90, 34, 6); K.glow(50, 42, 48, '#ffe08a', .7); dish(K, 50, 72, 30, '#5d9a8c', { gloss: .7 });
  for (const a of [-70, 70]) K.leaf(50, 70, a, 34, 13, '#4c8f6a', { bend: a * .4, prof: 'ovate' });
  K.bloom(50, 44, 36, 7, '#f0a81c', { tilt: .86, rows: 2, tip: '#ffe88a', base: '#c85a14', prof: 'lotus', w: .62, vc: '#fff4c0' }); K.ball(50, 44, 8, '#fff2b8', { sss: '#ffffff', gloss: 1 }); K.spark(50, 42, 14, '#fff6d0'); K.motes(8, '#ffe9a0', 12, 8, 88, 70);
});
// 天山千年雪蓮: white lotus on ice
def('tr_04', (g, K) => {
  K.shadow(50, 90, 38, 6); K.glow(50, 44, 44, '#c8ecff', .55);
  K.gem([[14, 78], [24, 64], [34, 72], [32, 90], [20, 90]], '#8cc8e8', { table: .2 }); K.gem([[86, 76], [78, 60], [66, 70], [68, 90], [82, 90]], '#7cbce0', { table: .2 }); K.gem([[30, 82], [44, 74], [60, 76], [70, 84], [58, 93], [40, 93]], '#a8dcf2', { table: .5 });
  for (const a of [-94, 94]) K.leaf(50, 76, a, 40, 15, '#7fae98', { bend: a * .2, prof: 'ovate', tip: '#dcecec' });
  K.lotus(50, 72, 48, '#e4eef6', { tip: '#ffffff', base: '#b8dcec', vc: '#8cb8d4', heart() { K.lathe(50, [[36, 11], [44, 11], [58, 6]], '#d8c060', { sq: .4 }); for (let i = 0; i < 7; i++) K.ball(41 + i * 3, 35 - (i % 2) * 3, 1.9, '#f4e08a', { gloss: .2, line: 0 }); } }); K.spark(34, 30, 7); K.spark(72, 42, 5);
}, { fit: .84, dy: 2 });
// 玉髓天靈果: pair of translucent jade fruit
def('tr_07', (g, K) => {
  K.shadow(50, 91, 36, 6); K.glow(50, 60, 46, '#a8ffd0', .6); K.tube([[70, 6], [56, 13], [40, 18], [34, 32]], 4.6, 3, '#6b5230'); K.tube([[54, 14], [62, 24], [68, 38]], 3.6, 2.6, '#6b5230'); K.leaf(50, 15, -84, 36, 16, '#2f8f58', { bend: -30, prof: 'ovate' }); K.leaf(60, 11, 86, 32, 15, '#3fa060', { bend: 36, prof: 'ovate' });
  const f = (x, y, s) => { const p = K.blob([[x, y - 25 * s], [x + 10 * s, y - 20 * s], [x + 15 * s, y - 8 * s], [x + 25 * s, y + 6 * s], [x + 18 * s, y + 23 * s], [x, y + 28 * s], [x - 18 * s, y + 23 * s], [x - 25 * s, y + 6 * s], [x - 15 * s, y - 8 * s], [x - 10 * s, y - 20 * s]]); K.solid(p, '#35c088', { mat: 'jade', bevel: 11 * s, gloss: 1, in() { K.soft(x + 5 * s, y + 9 * s, 22 * s, '#d8ffd0', .95); K.soft(x + 3 * s, y + 8 * s, 10 * s, '#fffde0', 1); g.strokeStyle = K.al('#f0fff0', .55); g.lineWidth = 1; for (const d of [-16, -7, 7, 16]) { g.beginPath(); g.moveTo(x, y - 24 * s); g.quadraticCurveTo(x + d * 2 * s, y + 6 * s, x, y + 28 * s); g.stroke(); } K.line(K.P(`M${x - 22 * s} ${y - 4 * s} C${x - 8 * s} ${y + 4 * s} ${x + 2 * s} ${y - 10 * s} ${x + 20 * s} ${y - 2 * s}`), K.al('#ffffff', .5), 2 * s); } }); K.bit(x, y + 30 * s, -34, 7 * s, 4, '#7a5a30'); K.bit(x, y + 30 * s, 34, 7 * s, 4, '#7a5a30'); };
  f(69, 57, .8); f(35, 60, 1); K.spark(27, 52, 8);
});
// 龍血朱果: scaled crimson fruit clasped by claw sepals
def('tr_09', (g, K) => {
  K.shadow(50, 91, 34, 6); K.glow(50, 56, 48, '#ff4a2a', .6); K.tube([[50, 26], [47, 14], [54, 4]], 5.4, 4, '#4a2a22'); K.leaf(49, 14, -74, 30, 14, '#5c9438', { bend: -26, prof: 'ovate' }); K.leaf(50, 11, 80, 32, 14, '#4c8a34', { bend: 30, prof: 'ovate' });
  const sc = { prof: 'lotus', vein: 0, tip: '#ffc040', base: '#8a1014', fold: .7 }; for (const q of [[-66, 50, 30], [66, 50, 30], [-96, 64, 28], [96, 64, 28], [-36, 38, 28], [36, 38, 28]]) K.leaf(50 + Math.sin(q[0] * RAD) * 14, q[1] + 10, q[0], q[2], 17, '#c8201a', Object.assign({ bend: -q[0] * .7 }, sc));
  K.ball(50, 58, 30, '#c0140f', { gloss: 1, sss: '#ff7a28', in() { K.soft(50, 62, 18, '#ffb040', .5); } });
  for (const r of [[74, 34, 21, 5], [60, 28, 20, 4]]) for (let i = 0; i < r[3]; i++) { const t = r[3] > 1 ? i / (r[3] - 1) - .5 : 0; K.leaf(50 + t * r[1] * 1.35, r[0] - Math.abs(t) * 8, t * 46, r[2], 14, '#d8281c', Object.assign({ bend: t * 22 }, sc)); } K.leaf(50, 84, 0, 20, 15, '#c8201a', sc); K.leaf(38, 83, -16, 20, 14, '#c8201a', sc); K.leaf(62, 83, 16, 20, 14, '#c8201a', sc);
  for (const a of [-80, 80, -140, 140]) K.bit(50, 29, a, 15, 7, '#6b3a22', { tip: '#e8a040' }); K.spark(38, 42, 9, '#fff0d0');
});
// 青蓮道心草: cyan lotus bud rising among sword leaves
def('tr_11', (g, K) => {
  K.shadow(50, 91, 26, 5); K.glow(50, 34, 36, '#8cf0f0', .6); for (const q of [[-38, 62, 9], [38, 62, 9], [-20, 74, 8], [22, 72, 8], [-62, 44, 9], [62, 46, 9]]) K.leaf(50 + q[0] * .06, 90, q[0], q[1], q[2], '#3f9478', { bend: q[0] * .55, prof: 'blade', vein: 2, tip: '#8ce0b8' });
  stem(K, [[50, 90], [48, 70], [50, 48]], 4.6, '#4f9a78'); K.lotus(50, 50, 38, '#4fb8c4', { open: .55, tip: '#e0ffff', base: '#2f8898', heart() { K.soft(50, 28, 16, '#ffffff', .9); } }); K.spark(50, 16, 8, '#d8ffff'); K.motes(6, '#b8ffff', 22, 8, 78, 60);
}, { fit: .88, dy: 2 });
// 艾草: silvery lobed leaves tied in a bunch
def('herb', (g, K) => {
  K.shadow(50, 91, 26, 5); for (const q of [[44, 92, -8], [50, 94, 0], [56, 92, 8]]) stem(K, [[q[0], q[1]], [50, 74], [50 + q[2] * 2, 44]], 4, '#8a9a6c');
  for (const q of [[-66, 38, 62], [66, 38, 62], [-42, 48, 60], [44, 48, 60], [-18, 54, 60], [20, 54, 58], [-58, 28, 74], [58, 28, 74], [0, 58, 62]]) K.leaf(50 + q[0] * .08, q[2] + 2, q[0], q[1], 26, '#7f9c72', { serr: 5, lobe: .62, prof: 'ovate', bend: q[0] * .3, tip: '#b0c4a0', vein: 4, vc: '#e0ead0', base: '#5c7a54' });
  K.rope([[42, 72], [50, 75], [58, 72]], 4, '#c89a50'); K.rope([[57, 73], [66, 78], [68, 86]], 2.4, '#c89a50');
});
// 金銀花: white and yellow trumpets on a vine
def('honeysuckle', (g, K) => {
  K.shadow(50, 91, 30, 5, .35); K.tube([[10, 90], [34, 82], [54, 70], [76, 62], [94, 66]], 4.4, 2.6, '#8a6a3c');
  for (const q of [[24, 85, 140, 17], [34, 82, -64, 30], [66, 66, 120, 32], [80, 63, 40, 26]]) K.leaf(q[0], q[1], q[2], q[3], 19, '#3f8f48', { prof: 'oval', bend: 16 });
  const F = (x, y, a, c, L) => { const r = a * RAD, X = x + Math.sin(r) * L, Y = y - Math.cos(r) * L, q = { vein: 1, prof: 'oval', fold: .5, tip: K.lit(c, .3) }; K.tube([[x, y], [x + Math.sin(r - .12) * L * .5, y - Math.cos(r - .12) * L * .5], [X, Y]], 3.4, 9, c); for (const b of [-70, -36, -6]) K.leaf(X, Y, a + b, 21, 10, c, Object.assign({ bend: b * 1.7 - 26 }, q)); K.leaf(X, Y, a + 64, 23, 9, c, Object.assign({ bend: 96 }, q)); for (const b of [-6, 12, 28]) { const e = [X + Math.sin((a + b) * RAD) * 24, Y - Math.cos((a + b) * RAD) * 24]; K.line(K.poly([[X, Y], e], true), K.shade(c, .45), 2); K.line(K.poly([[X, Y], e], true), '#fff4c0', 1.1); K.ball(e[0], e[1], 2.2, '#c87a1c', { gloss: 0 }); } };
  F(54, 70, 50, '#f2b81c', 27); F(52, 71, -46, '#f6efdc', 30); K.tube([[53, 71], [54, 52], [60, 34]], 3, 8, '#f8f2e0'); K.tube([[50, 72], [36, 58], [30, 36]], 0, 0, '#f2b81c', { w: t => 2.4 + 5.6 * Math.pow(t, 1.6) * (t > .92 ? .7 : 1) });
}, { dy: -5, dx: -1 });
// 薄荷: square stem, opposite toothed leaves
def('mint', (g, K) => {
  K.shadow(50, 91, 20, 5); K.glow(50, 44, 34, '#b8ffe0', .3); stem(K, [[52, 93], [49, 60], [50, 22]], 5, '#6f9a5c'); const L = (y, l, w) => { K.leaf(50, y, -68, l, w, '#3f9a68', { prof: 'ovate', serr: 8, bend: -34, vein: 5, tip: '#6fc084' }); K.leaf(50, y, 66, l, w, '#4aa672', { prof: 'ovate', serr: 8, bend: 34, vein: 5, tip: '#6fc084' }); };
  L(80, 34, 22); L(60, 38, 26); L(41, 30, 22); for (const a of [-34, 34]) K.leaf(50, 28, a, 22, 14, '#66bc82', { prof: 'ovate', serr: 6 }); K.leaf(50, 27, 0, 20, 12, '#8ad89a', { prof: 'ovate', serr: 6 });
});
// 焦紋靈葉: maple leaf, burnt edge, ember veins
def('q_ember_leaf', (g, K) => {
  K.shadow(52, 88, 30, 5, .4); K.glow(50, 48, 40, '#ff7a2c', .5); const p = K.P('M50 74 L38 78 L40 70 L18 72 L24 64 L8 52 L20 48 L16 32 L30 38 L34 28 L42 40 L40 18 L47 24 L52 6 L58 23 L65 17 L62 40 L70 28 L74 38 L88 32 L82 47 L94 51 L78 63 L84 71 L62 69 L64 77Z');
  K.solid(p, '#b8431f', { bevel: 6, hi: '#e8842c', lo: '#6b1f16', in() { g.strokeStyle = K.al('#1a0f12', .8); g.lineWidth = 9; g.stroke(p); g.strokeStyle = K.al('#3a1512', .5); g.lineWidth = 15; g.stroke(p); for (const q of [[28, 60, 5], [73, 45, 5.5], [56, 30, 4]]) { K.soft(q[0], q[1], q[2] * 2, '#ff9a30', .8); K.fill(K.ell(q[0], q[1], q[2], q[2] * .7, 20), '#1a1014'); } } });
  K.beam(K.P('M50 74 L51 40 L52 14 M50 70 L32 52 L14 51 M50 70 L70 52 L88 51 M50 66 L34 44 L22 37 M51 64 L66 44 L80 37'), '#ff7a24', 1); K.tube([[50, 73], [48, 84], [42, 94]], 3.4, 2.4, '#5a2418'); K.motes(8, '#ffa040', 12, 8, 90, 50);
});
/** 靈芝帽: lacquered fungus cap. */
const cap = (K, x, y, w, h, c, rim, rot) => K.at(x, y, rot || 0, 1, () => { const g = K.g, p = K.blob([[0, h * .42], [-w * .3, h * .5], [-w * .52, h * .12], [-w * .4, -h * .38], [0, -h * .56], [w * .4, -h * .38], [w * .52, h * .12], [w * .3, h * .5]]); K.solid(K.blob([[0, h * .5], [-w * .3, h * .62], [-w * .53, h * .2], [0, h * .1], [w * .53, h * .2], [w * .3, h * .62]]), '#e8d8ac', { bevel: 2 }); K.solid(p, c, { bevel: Math.min(w, h) * .28, in() { for (let i = 4; i > 0; i--) { g.strokeStyle = i === 4 ? K.al(rim, .95) : K.al(i % 2 ? K.shade(c, .5) : K.lit(c, .4), .6); g.lineWidth = i === 4 ? h * .12 : h * .05; g.beginPath(); g.ellipse(0, h * .34, w * .13 * i, h * .225 * i, 0, 0, TAU); g.stroke(); } }, gloss: .95 }); });
// 九葉還魂靈芝: nine caps in tiers
def('tr_05', (g, K) => {
  K.shadow(50, 92, 28, 5); K.glow(50, 44, 44, '#e88aff', .4); const s = '#6b3020'; K.tube([[50, 93], [47, 70], [51, 44], [50, 22]], 9, 5, s); for (const p of [[[48, 82], [32, 78], [24, 72]], [[49, 78], [66, 76], [78, 68]], [[49, 60], [34, 56], [24, 48]], [[50, 58], [66, 54], [76, 46]], [[50, 40], [40, 36], [34, 28]], [[50, 38], [60, 34], [68, 26]]]) K.tube(p, 5, 3.6, s);
  const c = '#a83248', r = '#f2d8a0'; cap(K, 50, 12, 24, 15, c, r); cap(K, 30, 26, 24, 15, c, r, -8); cap(K, 71, 25, 24, 15, c, r, 8); cap(K, 50, 37, 25, 15, '#bc3e50', r); cap(K, 20, 46, 25, 16, c, r, -8); cap(K, 80, 45, 25, 16, c, r, 8); cap(K, 50, 61, 28, 17, '#bc3e50', r); cap(K, 22, 71, 28, 17, c, r, -6); cap(K, 79, 68, 28, 17, c, r, 6); K.motes(9, '#ffc8f0', 12, 4, 90, 80);
});
// 紫猴花: monkey-face blossom, spotted lip
def('tr_06', (g, K) => {                                               // 紫毛絨瓣，中央兩點深斑，形似小猴而非猴
  K.shadow(50, 93, 20, 4.5); K.glow(50, 40, 42, '#c890ff', .45); stem(K, [[50, 94], [55, 78], [50, 56]], 5); K.leaf(53, 82, -64, 34, 14, '#4c8a48', { prof: 'ovate', serr: 7, bend: -28 }); K.tube([[54, 76], [70, 74], [80, 62], [90, 66], [88, 76], [81, 74]], 3.4, 1.4, '#7a4aa0');
  const c = '#8a4cb8', q = { prof: 'petal', tip: '#d0a0ec', base: '#4a2278', vein: 4, vc: '#dcb8f0', va: .45 }; for (const s of [-1, 1]) { K.leaf(50 + s * 5, 44, s * 118, 34, 20, c, Object.assign({ bend: s * 26 }, q)); K.leaf(50 + s * 5, 34, s * 46, 38, 27, '#9a5cc8', Object.assign({ bend: s * 14 }, q)); } K.leaf(50, 32, 0, 28, 20, c, q);
  K.fur(K.blob([[50, 22], [64, 28], [68, 42], [61, 56], [50, 64], [39, 56], [32, 42], [36, 28]]), '#6e3a9c', { n: 110, len: 5, dir: 180, bevel: 7 });
  K.solid(K.blob([[50, 40], [57, 34], [62, 41], [57, 53], [50, 59], [43, 53], [38, 41], [43, 34]]), '#e6cf9c', { bevel: 5, hi: '#fff4d0', lo: '#a4704c', line: .6 }); for (const s of [-1, 1]) K.fill(K.ell(50 + s * 5, 43, 2.1, 3.2, s * 16), '#4a1c50'); for (const d of [[50, 51], [47.6, 54], [52.4, 54]]) K.fill(K.ell(d[0], d[1], .9), '#7a3a68'); K.motes(6, '#e8c0ff', 14, 10, 86, 60);
});
// 腐骨千蛛毒花: black-green flower with spider legs and a skull heart
def('tr_08', (g, K) => {
  K.shadow(50, 91, 28, 5); K.glow(50, 44, 46, '#8cf03c', .4); K.tube([[50, 93], [45, 78], [50, 58]], 5, 4, '#3c4a2c'); for (const s of [-1, 1]) for (const q of [[20, 10, 46, 4], [28, 24, 48, 30], [28, 50, 46, 66], [20, 64, 34, 88]]) K.tube([[50 + s * 8, 46], [50 + s * q[0], q[1] + 8 * (q[1] > 40 ? -1 : 0)], [50 + s * q[2], q[3]]], 4.4, .8, '#2c2838');
  K.bloom(50, 46, 31, 8, '#3f5a34', { tilt: .92, prof: 'heart', w: .72, tip: '#a8d83c', base: '#1e2622', vc: '#c4f060', vein: 4 }); K.bloom(50, 46, 20, 6, '#5a2f5c', { tilt: .92, prof: 'heart', w: .8, turn: 30, tip: '#b060b0', base: '#241424' });
  K.solid(K.blob([[50, 34], [60, 38], [60, 48], [56, 53], [55, 58], [45, 58], [44, 53], [40, 48], [40, 38]]), '#e4dcc0', { bevel: 5 }); K.fill(K.ell(45.4, 46, 3, 3.6), '#1c1420'); K.fill(K.ell(54.6, 46, 3, 3.6), '#1c1420'); K.fill(K.ell(45.8, 46.4, 1.1), '#a8f040'); K.fill(K.ell(55, 46.4, 1.1), '#a8f040'); K.line(K.P('M47.5 54.5 L47.5 58 M50 54.5 L50 58 M52.5 54.5 L52.5 58'), '#4a3c38', .8); K.motes(8, '#b8ff50', 12, 14, 88, 84);
}, { fit: .96 });
// 黃龍萬年精芝: one great golden cap, dragon-scaled stem
def('tr_10', (g, K) => {
  K.shadow(50, 92, 28, 5); K.glow(50, 38, 48, '#ffd860', .55); K.tube([[42, 92], [38, 76], [54, 62], [50, 40]], 14, 9, '#a8701c'); g.strokeStyle = K.al('#5a3208', .6); g.lineWidth = 1; for (const q of [[41, 87], [39, 80], [42, 73], [49, 67], [53, 60], [52, 53]]) { g.beginPath(); g.arc(q[0], q[1] - 4, 5, .3, 2.8); g.stroke(); }
  cap(K, 73, 66, 32, 20, '#d88a14', '#fff0b8', 10); K.tube([[54, 74], [64, 74], [72, 70]], 5, 4, '#a8701c'); cap(K, 24, 64, 26, 17, '#d88a14', '#fff0b8', -10); cap(K, 49, 33, 78, 46, '#e89a14', '#fff4c0'); swirl(K, 49, 30, 17, K.al('#8a4a0c', .5), 1.6); K.spark(30, 18, 9, '#fff4c0'); K.motes(6, '#ffe480', 10, 50, 90, 88);
}, { fit: .96 });
// 九轉還陽鳳尾草: phoenix-tail fronds with eye spots
def('tr_12', (g, K) => {
  K.shadow(50, 92, 22, 5); K.glow(50, 46, 48, '#ff9a3c', .5);
  const fr = (a, l, b, c) => { let x = 50, y = 91, n = 15; const P = []; for (let i = 0; i <= n; i++) { const t = i / n, r = (a + b * t * t) * RAD; P.push([x, y, r / RAD, t]); x += Math.sin(r) * l / n; y -= Math.cos(r) * l / n; } for (const p of P) if (p[3] > .2 && p[3] < .98) for (const s of [-1, 1]) K.bit(p[0], p[1], p[2] + s * 48, 15 * Math.sin(Math.PI * Math.pow(p[3], .7)) + 4, 6, c, { tip: '#ffc83c' }); K.line(K.blob(P.map(p => [p[0], p[1]]), true), '#ffe08a', 1.5); const e = P[n]; K.leaf(e[0] - Math.sin(e[2] * RAD) * 8, e[1] + Math.cos(e[2] * RAD) * 8, e[2], 19, 15, '#d8401c', { prof: 'oval', vein: 0, tip: '#ffb040' }); K.ball(e[0], e[1], 4.4, '#2f9a8c', { gloss: .9 }); K.ball(e[0], e[1], 1.9, '#1e2458', { gloss: .6 }); };
  fr(-44, 60, -34, '#c03a1e'); fr(44, 60, 34, '#c03a1e'); fr(-21, 70, -20, '#d84c20'); fr(21, 70, 20, '#d84c20'); fr(0, 74, 0, '#e85c24'); K.ball(50, 90, 5, '#a8321c');
}, { fit: .84 });
// 玉髓果: small fruit still set in its geode
def('mj_jade', (g, K) => {
  K.shadow(50, 90, 42, 7); K.glow(50, 44, 44, '#a0ffd0', .55);
  K.solid(K.P('M6 66 L10 44 L20 26 L34 14 L46 20 L44 34 L80 40 L90 34 L95 56 L88 78 L66 91 L30 90 L12 82Z'), '#80705f', { mat: 'stone', bevel: 9 }); K.line(K.P('M20 26 L26 40 L18 58 M95 56 L84 60 L80 76'), K.al('#2a2024', .6), 1.2);
  const p = K.P('M18 62 L22 42 L34 26 L42 32 L42 42 L78 48 L84 58 L76 76 L58 84 L32 80Z'); K.solid(p, '#1f7a5c', { hi: '#0f3a34', lo: '#8ce8bc', bevel: 4 });
  for (const q of [[24, 66, 30, 17], [28, 50, 60, 16], [34, 36, 110, 14], [34, 80, 14, 19], [48, 84, -4, 18], [64, 82, -20, 19], [76, 74, -48, 18], [80, 60, -80, 15], [42, 79, 20, 14], [57, 83, -12, 15]]) K.at(q[0], q[1], q[2], 1, () => K.gem([[-4, 3], [-4, -q[3] * .6], [0, -q[3]], [4, -q[3] * .6], [4, 3]], '#8ce8c8', { table: 0 }));
  K.leaf(54, 26, -56, 22, 10, '#3f9a5c', { prof: 'ovate' }); K.leaf(55, 26, 52, 24, 11, '#4aa866', { prof: 'ovate' }); K.tube([[55, 38], [55, 26], [60, 14]], 3.4, 2.4, '#6b5230');
  for (const q of [[40, 58, 14], [67, 60, 13], [54, 46, 16]]) K.ball(q[0], q[1], q[2], '#3fcf90', { gloss: 1, sss: '#f0ffd8', in() { K.soft(q[0] + 2, q[1] + 3, q[2] * .7, '#f4ffe0', .8); } }); K.spark(48, 38, 9);
});
// 千歲人形參: the root has grown a face and red sash
def('mj_ginseng', (g, K) => {                                          // 人形在參體輪廓，頭部只有年輪皺紋
  K.shadow(50, 95, 32, 4, .4); K.glow(50, 56, 48, '#ffd070', .6); for (const a of [-80, 80, -44, 44, 4]) K.leaf(50, 24, a, 27, 11, '#3f8a44', { prof: 'ovate', bend: a * .3, vc: '#f0dc80', serr: 7 }); for (const q of [[44, 9], [55, 8], [50, 4], [50, 12]]) K.ball(q[0], q[1], 3.8, '#d8281c', { gloss: .9 });
  ginseng(K, g, '#d8a856'); K.solid(K.blob([[50, 21], [60, 25], [63, 34], [58, 43], [50, 46], [42, 43], [37, 34], [40, 25]]), '#dcae5e', { bevel: 6, gloss: .4 });
  g.lineCap = 'round'; for (const l of ['M41 28 Q50 32 59 27', 'M39 34 Q48 38 61 33', 'M42 40 Q51 43 58 39', 'M40 64 Q50 68 60 63', 'M41 70 Q48 73 54 71']) { K.line(K.P(l), '#7a4a20', 1.2); K.line(K.P(l), K.al('#fff0c0', .35), .5); }
  K.rope([[38, 53], [50, 57], [62, 53]], 3.4, RED); K.ball(50, 57, 2.8, GOLD); K.motes(9, '#ffe08a', 8, 20, 92, 90); K.spark(41, 28, 6, '#fff0b8');
}, { fit: .92, dy: 2.5 });
// 雷炎火蓮: fire lotus with violet lightning
def('mj_thunderfire', (g, K) => {
  K.shadow(50, 90, 34, 6); K.glow(50, 44, 50, '#ff6a2c', .6); K.flame(24, 66, 20, 44, '#e8501e', { lean: -8 }); K.flame(76, 66, 20, 44, '#e8501e', { lean: 8 });
  K.lotus(50, 80, 52, '#d83a1c', { tip: '#ffc83c', base: '#7a1620', vc: '#ffe08a', heart() { K.flame(50, 58, 30, 50, '#f06a1c'); } }); K.bolt(12, 30, 40, 60, '#9a7cff', 1.6, 6); K.bolt(88, 26, 62, 58, '#9a7cff', 1.6, 6); K.bolt(50, 88, 66, 68, '#9a7cff', 1.2, 4); K.spark(50, 38, 9, '#fff0b0');
}, { fit: .85, dy: 1 });
// 青竹: two cut lengths with leaves
def('bamboo', (g, K) => {
  K.shadow(50, 88, 36, 6); const s = (x, y, r, l, c) => K.at(x, y, r, 1, () => { K.lathe(0, [[-l, 8], [-l * .36, 7.4], [-l * .34, 9], [-l * .3, 7.6], [l * .34, 7.6], [l * .36, 9], [l * .4, 7.8], [l, 8.2]], c, { hard: 1, gloss: .7 }); K.solid(K.ell(0, -l, 8, 3), '#e0dca0', { bevel: 1 }); K.solid(K.ell(0, -l, 4.6, 1.7), '#7a7a3c', { bevel: 0 }); });
  s(40, 50, -22, 38, '#5f9a48'); s(62, 52, 18, 37, '#77ac50'); for (const q of [[52, 62, -100, 32], [52, 62, -66, 28], [66, 34, 70, 30], [66, 34, 104, 28]]) K.leaf(q[0], q[1], q[2], q[3], 7.5, '#4f9044', { vein: 2, bend: 14 }); K.rope([[34, 70], [50, 74], [67, 71]], 3.4, '#c89a50');
});

// ===== 5. 作物、食物、用品 =====
const ear = (K, x, y, a, len, bend, c, o) => { o = o || {}; const n = o.n || 9; let r, X = x, Y = y; const P = [[x, y, a]]; for (let i = 1; i <= n; i++) { r = (a + bend * i / n) * RAD; X += Math.sin(r) * len / n; Y -= Math.cos(r) * len / n; P.push([X, Y, r / RAD]); } K.line(K.poly(P, true), K.shade(c, .3), 1.4); const awn = o.awn; if (awn) for (const p of P) for (const s of [-1, 1]) K.line(K.poly([[p[0], p[1]], [p[0] + Math.sin((p[2] + s * 24) * RAD) * awn, p[1] - Math.cos((p[2] + s * 24) * RAD) * awn]], true), K.al(K.lit(c, .35), .85), .8); P.forEach((p, i) => { for (const s of i === n ? [0] : [-1, 1]) K.bit(p[0], p[1], p[2] + s * (o.sp || 32), (o.g || 10) * 1.05, (o.w || 5.4) * 1.15, c); }); return P; };
def('crop_rice', (g, K) => {
  K.shadow(50, 92, 28, 5); K.back(() => K.soft(50, 40, 46, '#bfe6f4', .55)); for (const q of [[-34, 54, -44], [34, 54, 44], [-12, 60, -26]]) K.leaf(50, 90, q[0], q[1], 7.5, '#6f9c3c', { prof: 'blade', bend: q[2], vein: 2 });
  for (const q of [[[50, 90], [42, 58], [34, 30]], [[50, 90], [52, 54], [52, 18]], [[50, 90], [59, 62], [66, 38]]]) stem(K, q, 3.4, '#a4a43c'); const E = { g: 10, w: 6.6, n: 8, sp: 26 };
  ear(K, 34, 31, -28, 44, -150, '#e8c858', E); ear(K, 66, 39, 32, 40, 146, '#e8c858', E); ear(K, 52, 20, 24, 54, 158, '#f6dc7c', { g: 10.5, w: 7, n: 9, sp: 26 }); K.rope([[43, 78], [50, 80], [57, 78]], 4, '#5f9ab4');
}, { fit: .9, dy: 3 });
def('crop_wheat', (g, K) => {
  K.shadow(50, 93, 26, 5); K.glow(50, 36, 40, '#ffd860', .35); const L = [[-34, 50], [34, 50], [-17, 58], [18, 58], [0, 62]]; for (const q of L) stem(K, [[50 - q[0] * .3, 94], [50, 72], [50 + Math.sin(q[0] * RAD) * 26, 72 - Math.cos(q[0] * RAD) * 26]], 3.4, '#c89a3c');
  for (const q of L) ear(K, 50 + Math.sin(q[0] * RAD) * 24, 72 - Math.cos(q[0] * RAD) * 24, q[0], q[1] * .56, q[0] * .3, '#e8a92c', { g: 11, w: 6.2, n: 6, awn: 19, sp: 26 }); K.rope([[41, 74], [50, 77], [59, 74]], 4.4, RED); K.rope([[56, 76], [66, 80], [66, 88]], 2.4, RED);
});
def('crop_veg', (g, K) => {
  K.shadow(50, 91, 28, 6); const l = (a, len, w, c) => { const r = a * RAD, x = 50 + Math.sin(r) * 10, y = 80; K.tube([[50 + a * .08, 88], [x + Math.sin(r) * 10, 68], [x + Math.sin(r) * 24, 80 - Math.cos(r) * 32]], 15, 7, '#dcecc8'); K.leaf(x + Math.sin(r) * 18, 80 - Math.cos(r) * 24, a, len, w, c, { prof: 'oval', bend: a * .5, vein: 5, vc: '#e4f4cc', va: .85, tip: K.lit(c, .15) }); };
  l(-46, 38, 28, '#3a8a50'); l(46, 38, 28, '#3a8a50'); l(-24, 48, 30, '#459a58'); l(26, 48, 30, '#459a58'); l(0, 50, 32, '#54ac64'); K.solid(K.blob([[38, 80], [44, 72], [50, 78], [57, 72], [62, 80], [58, 90], [42, 90]]), '#eef4dc', { bevel: 6 }); K.ball(68, 46, 2.4, '#c8f0ff', { gloss: 1 }); K.ball(34, 36, 2, '#c8f0ff', { gloss: 1 });
}, { fit: .86 });
def('crop_yam', (g, K) => {
  K.shadow(50, 88, 38, 7); K.tube([[62, 26], [72, 18], [84, 20]], 2.6, 1.4, '#6f8a48'); K.leaf(72, 18, 20, 20, 17, '#4f9050', { prof: 'heart' }); K.leaf(66, 22, -46, 22, 18, '#5a9c56', { prof: 'heart' });
  const p = K.blob([[60, 24], [72, 32], [70, 52], [58, 70], [42, 84], [26, 84], [18, 72], [26, 54], [42, 34]]); K.solid(p, '#a87a6a', { bevel: 12, in() { for (let i = 0; i < 16; i++) { const x = K.rr(20, 70), y = K.rr(28, 82); K.line(K.P(`M${x} ${y} Q${x + 3} ${y + 2} ${x + 6} ${y + 1}`), K.al('#4a2c30', .5), 1); } }, gloss: .3 }); for (const q of [[[28, 84], [20, 90], [14, 90]], [[66, 58], [76, 62], [80, 70]], [[22, 64], [14, 62], [9, 66]]]) K.tube(q, 1.8, .6, '#8a5a50');
  K.at(64, 74, -14, 1, () => { K.solid(K.ell(0, 2, 22, 14), '#a87a6a', { bevel: 4 }); K.solid(K.ell(0, 0, 20, 12), '#f0e6f4', { mat: 'jade', bevel: 4, gloss: .5 }); K.line(K.ell(0, 0, 14, 8), K.al('#b890c8', .7), 1.2); K.line(K.ell(0, 0, 7, 3.6), K.al('#b890c8', .6), 1); }); K.spark(58, 70, 5);
}, { fit: .93, dy: 2 });
def('crop_peach', (g, K) => {
  K.shadow(50, 91, 32, 6); K.glow(50, 54, 46, '#ffc0c8', .45); K.tube([[52, 30], [50, 18], [56, 8]], 4.4, 3.4, '#6b4a2c'); K.leaf(51, 24, -78, 42, 14, '#4f944c', { bend: -40 }); K.leaf(52, 22, 74, 40, 14, '#5aa054', { bend: 44 });
  const p = K.P('M52 28 C64 22 88 32 86 56 C84 76 66 84 50 92 C34 84 16 76 14 56 C12 32 40 20 52 28Z'); K.solid(p, '#f2a08a', { hi: '#ffe8c0', lo: '#c84a5c', bevel: 14, in() { K.soft(64, 66, 32, '#e8485c', .75); K.soft(48, 88, 22, '#f05868', .7); K.soft(30, 42, 18, '#fff4d0', .7); K.line(K.P('M52 29 C40 46 40 70 50 91'), K.al('#a83048', .7), 2); K.line(K.P('M53 30 C42 46 42 70 51 90'), K.al('#ffe0d0', .5), 1.2); for (let i = 0; i < 40; i++) { g.fillStyle = K.al('#fff6e8', .35); g.fillRect(K.rr(16, 84), K.rr(30, 86), .7, .7); } } }); K.leaf(54, 30, 140, 24, 9, '#6fb060', { bend: 30 });
});
def('crop_firefruit', (g, K) => {
  K.shadow(50, 89, 36, 6); K.glow(48, 58, 44, '#ff7a30', .6); K.tube([[82, 10], [62, 20], [46, 24], [32, 36]], 4, 2.6, '#6b4528'); K.tube([[60, 21], [64, 30], [66, 40]], 2.6, 2, '#6b4528'); K.tube([[46, 24], [48, 34], [48, 46]], 2.4, 2, '#6b4528'); for (const q of [[72, 14, 118, 24], [54, 22, -30, 24], [40, 28, -86, 24]]) K.leaf(q[0], q[1], q[2], q[3], 11, '#5a9440', { prof: 'ovate', bend: 18 });
  const d = (x, y, r, s) => K.at(x, y, r, s, () => { const p = K.ell(0, 0, 13, 18); K.solid(p, '#c8301a', { hi: '#ff9a50', lo: '#6b1218', bevel: 8, gloss: 1, in() { K.soft(4, 8, 13, '#ffa830', .75); g.strokeStyle = K.al('#5a0f12', .45); g.lineWidth = .8; for (const k of [-7, 0, 7]) { g.beginPath(); g.moveTo(k * .3, -17); g.quadraticCurveTo(k * 1.6, 0, k * .3, 17); g.stroke(); } } }); K.ball(0, -17, 2.4, '#5a3820', { gloss: 0 }); });
  d(68, 58, -12, .95); d(28, 54, 10, 1); d(49, 68, 0, 1.12); K.motes(7, '#ffb050', 14, 20, 88, 60);
}, { fit: .95 });
// 乾糧: flat cakes in a cloth
def('ration', (g, K) => {
  K.shadow(50, 87, 42, 7); K.solid(K.blob([[8, 58], [24, 46], [50, 42], [78, 46], [92, 60], [82, 76], [50, 86], [18, 76]]), '#5f7d94', { bevel: 9 });
  const c = (x, y, r) => { K.solid(K.ell(x, y + 5, r, r * .5), '#b87a3c', { bevel: 4 }); K.solid(K.ell(x, y, r, r * .5), '#e2b468', { bevel: 6, in() { for (let i = 0; i < 9; i++) K.soft(K.rr(x - r, x + r), K.rr(y - r * .4, y + r * .4), 5, '#8a4a1c', .5, .6); for (let i = 0; i < 14; i++) { g.fillStyle = K.al('#fff4d0', .9); g.beginPath(); g.ellipse(x + K.rr(-r * .8, r * .8), y + K.rr(-r * .35, r * .35), 1.3, .7, K.rr(0, 3), 0, TAU); g.fill(); } } }); };
  c(50, 58, 28); c(46, 47, 28); c(54, 36, 27); c(49, 26, 26);
  K.solid(K.P('M8 58 C22 70 36 74 50 73 C66 74 80 70 92 60 C90 76 78 88 50 90 C24 89 11 76 8 58Z'), '#6f8fa8', { bevel: 7, in() { K.folds([[24, 68, 28, 78, 38, 88], [50, 74, 50, 82, 52, 90], [76, 69, 70, 78, 62, 88]], '#6f8fa8', 2.2); for (let i = 0; i < 12; i++) K.line(K.P(`M${12 + i * 7} 66 L${16 + i * 6} 90`), K.al('#dce8f0', .22), 1); } }); K.solid(K.P('M8 58 L2 48 L18 52 L24 66Z'), '#7f9fb8', { bevel: 3 }); K.solid(K.P('M92 60 L98 50 L82 52 L76 67Z'), '#567890', { bevel: 3 });
});
// 清茶: lidless celadon cup, steam
def('qingcha', (g, K) => {
  K.shadow(50, 90, 38, 6); K.solid(K.ell(48, 83, 36, 8), '#7a4a2c', { mat: 'wood', bevel: 4 }); const c = '#a4c8b4';
  K.solid(K.ell(48, 46, 30, 10), '#6c9a86', { bevel: 3 }); K.solid(K.ell(48, 48, 27, 8), '#b8b048', { hi: '#8a8a2c', lo: '#e4dc80', bevel: 2 }); K.leaf(38, 49, 80, 15, 5, '#5f8a30', { vein: 1 }); K.leaf(58, 50, -100, 11, 4, '#4f7a2c', { vein: 1 });
  g.save(); g.beginPath(); g.moveTo(0, 46); g.lineTo(18, 46); g.ellipse(48, 46, 30, 10, 0, Math.PI, 0, true); g.lineTo(100, 46); g.lineTo(100, 100); g.lineTo(0, 100); g.clip(); K.lathe(48, [[46, 30], [58, 28], [70, 20], [76, 13], [82, 14]], c, { sq: .33, gloss: 1, in() { K.leaf(38, 74, 16, 22, 6, '#5c8c74', { vein: 0, line: 0 }); K.leaf(40, 74, 52, 18, 6, '#5c8c74', { vein: 0, line: 0 }); } }); g.restore();
  K.line(K.P('M19 47 Q48 66 77 47'), K.al('#f0fff4', .8), 1.4); K.smoke([[40, 40], [34, 30], [44, 20], [38, 8]], 7, '#ffffff', .22); K.smoke([[58, 40], [64, 28], [55, 18], [62, 6]], 7, '#ffffff', .2);
});
// 紫檀線香: bronze burner, three sticks
def('it_44', (g, K) => {
  K.shadow(50, 90, 36, 6); const b = '#9a7238'; K.solid(K.ell(50, 56, 25, 7), '#c8b898', { hi: '#6b5a48', bevel: 3 }); for (const q of [[42, -5], [50, 0], [58, 5]]) { K.tube([[q[0], 58], [q[0] + q[1], 20]], 2.8, 2.4, '#7a2c2c', { n: 4 }); K.ball(q[0] + q[1], 20, 1.9, '#ff7a30', { gloss: .5, line: 0 }); } K.back(() => K.soft(50, 20, 18, '#ff9a50', .4));
  g.save(); g.beginPath(); g.moveTo(0, 56); g.lineTo(24, 56); g.ellipse(50, 56, 26, 7.4, 0, Math.PI, 0, true); g.lineTo(100, 56); g.lineTo(100, 100); g.lineTo(0, 100); g.clip(); K.lathe(50, [[56, 26], [59, 28], [62, 24], [70, 30], [80, 24], [83, 18]], b, { mat: 'metal', sq: .28, in() { swirl(K, 50, 71, 9, K.al('#4a2c10', .7), 1.4); } }); g.restore();
  for (const x of [32, 50, 68]) K.tube([[x, 80], [x + (x - 50) * .12, 91]], 7, 4, b, { n: 4 }); for (const s of [-1, 1]) K.tube([[50 + s * 25, 62], [50 + s * 36, 58], [50 + s * 34, 48]], 4, 4, b); K.smoke([[45, 16], [38, 10], [47, 4], [42, -4]], 5, '#e8e4f4', .3); K.smoke([[56, 16], [64, 9], [56, 2]], 5, '#e8e4f4', .28);
}, { fit: .93, dy: 3 });
// 磨刀石: two-grit whetstone, wet, on a wood rest
def('it_43', (g, K) => {
  K.shadow(50, 86, 44, 7); const B = (y, h, top, sd, m) => { K.solid(K.P(`M8 ${y} L62 ${y - 24} L94 ${y - 12} L42 ${y + 14}Z`), top, { mat: m, bevel: 4 }); K.solid(K.P(`M8 ${y} L42 ${y + 14} L42 ${y + 14 + h} L8 ${y + h}Z`), K.shade(sd, .08), { mat: m, bevel: 3 }); K.solid(K.P(`M42 ${y + 14} L94 ${y - 12} L94 ${y - 12 + h} L42 ${y + 14 + h}Z`), K.shade(sd, .4), { mat: m, bevel: 3 }); };
  B(66, 9, '#8a5a34', '#7a4a2a', 'wood'); K.at(5, 4.6, 0, .9, () => { B(58, 9, '#a85c40', '#96503a', 'stone'); B(47, 11, '#8fa0a8', '#7c8c96', 'stone'); });
  K.clip(K.P('M12 47 L61 25 L90 36 L43 59Z'), () => { K.soft(48, 40, 24, '#e8f8ff', .6, .5); for (let i = 0; i < 7; i++) K.line(K.P(`M${24 + i * 8} ${50 - i * 3} L${38 + i * 7} ${48 - i * 3.2}`), K.al(i % 2 ? '#f4fcff' : '#3c4850', .6), 1); }); K.ball(74, 42, 2.4, '#c8e8f8', { gloss: 1 }); K.ball(30, 60, 2, '#c8e8f8', { gloss: 1 }); K.spark(60, 32, 7);
});
// 尋脈靈氣盤: bronze geomancer's disc
def('it_compass', (g, K) => {
  K.shadow(50, 88, 40, 7); K.solid(K.P('M50 8 L90 42 L54 90 L12 54Z'), '#6b2c22', { mat: 'wood', bevel: 6 }); K.solid(K.ell(51, 48, 31, 30), GOLD, { mat: 'metal', bevel: 4 }); K.solid(K.ell(51, 48, 27, 26), '#a8772c', { bevel: 3 });
  for (const q of [[25, 1.2], [19, 1.2], [13, 1.4]]) K.line(K.ell(51, 48, q[0], q[0] * .97), '#3a2210', q[1]); g.strokeStyle = '#3a2210'; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.lineWidth = i % 3 ? .8 : 1.8; g.beginPath(); g.moveTo(51 + Math.cos(a) * 19, 48 + Math.sin(a) * 18.4); g.lineTo(51 + Math.cos(a) * 25, 48 + Math.sin(a) * 24.2); g.stroke(); } for (let i = 0; i < 8; i++) { const a = i / 8 * 360; K.at(51 + Math.sin(a * RAD) * 16, 48 - Math.cos(a * RAD) * 15.5, a, 1, () => { for (let k = 0; k < 3; k++) { g.lineWidth = 1; g.beginPath(); g.moveTo(-3, k * 1.8 - 1.8); g.lineTo((i >> k & 1) ? -.6 : 3, k * 1.8 - 1.8); g.moveTo(.8, k * 1.8 - 1.8); g.lineTo(3, k * 1.8 - 1.8); g.stroke(); } }); }
  K.solid(K.ell(51, 48, 12, 11.6), '#2a6a78', { hi: '#8ce0e0', bevel: 4 }); K.at(51, 48, 32, 1, () => { K.solid(K.P('M0 -24 L4 0 L-4 0Z'), '#d83a28', { bevel: 1 }); K.solid(K.P('M0 24 L4 0 L-4 0Z'), '#e8ecf0', { bevel: 1 }); }); K.ball(51, 48, 3.4, GOLD); K.glow(50, 48, 46, '#7fe8e0', .35); K.spark(63, 28, 6, '#d0fff8');
});
// 測靈符: talisman with a spirit eye
def('it_aura_talisman', (g, K) => {
  K.shadow(50, 91, 22, 5, .4); K.glow(50, 50, 46, '#70d8ff', .55); K.at(50, 50, 7, 1, () => {
    const p = K.P('M-20 -42 L20 -42 L21 30 C16 36 12 34 8 40 C2 44 -4 38 -10 42 C-14 44 -18 40 -21 36Z'); K.solid(p, '#ecc75c', { mat: 'paper', bevel: 6 }); K.line(K.P('M-16 -37 L16 -37 L16.6 28 M-16 -37 L-16.6 32'), '#a8281c', 1.2);
    K.line(K.P('M-10 -31 L10 -31 M0 -34 L0 -22 M-8 -26 L8 -26'), '#b8261c', 2); K.line(K.P('M-14 -10 Q0 -23 14 -10 Q0 3 -14 -10Z'), '#b8261c', 2.4); K.ball(0, -10, 4.6, '#3fa8d8', { gloss: .9, sss: '#d0ffff' }); K.line(K.P('M0 2 L0 28 M-11 7 L11 7 M-11 7 C-13 16 -4 14 -3 21 M11 7 C13 16 4 14 3 21 M-10 26 Q0 34 10 25'), '#b8261c', 2.2);
  }); K.spark(49, 40, 9, '#c8f8ff'); K.motes(8, '#90e4ff', 14, 10, 86, 86);
});
// 錦紋靈鯉
def('spiritFish', (g, K) => {
  K.shadow(50, 88, 36, 6); K.glow(50, 50, 44, '#90e0ff', .35); const R = '#e03c14', fan = t => Math.pow(t, .75) * (t > .99 ? .35 : t > .9 ? .85 : 1), fin = { vein: 6, vc: '#fff0d8', va: .7, tip: '#ffe0b8', base: '#d8380c', prof: fan, fold: .5 };
  K.leaf(74, 34, 10, 34, 20, '#f0905c', Object.assign({ bend: 46 }, fin)); K.leaf(75, 35, 104, 34, 20, '#f0905c', Object.assign({ bend: 26 }, fin)); K.leaf(40, 36, 24, 24, 34, '#f0a070', Object.assign({ bend: 60 }, fin)); K.leaf(52, 66, 140, 20, 14, '#f0a070', fin);
  const p = K.P('M10 62 C14 44 32 30 54 30 C66 30 74 32 82 28 C82 38 76 46 68 54 C58 68 40 80 22 76 C14 74 8 70 10 62Z'); K.solid(p, '#f6ecd6', { bevel: 9, lo: '#c89a84', in() { K.at(0, 0, 0, 1, () => K.scales([28, 28, 84, 80], 7.6, '#f2e6d2', { la: .35 })); g.globalAlpha = .9; for (const q of [[[34, 28], [48, 26], [56, 40], [46, 52], [34, 46]], [[62, 26], [78, 26], [74, 44], [62, 46]], [[50, 58], [60, 58], [50, 72], [40, 70]]]) K.fill(K.blob(q), R); g.globalAlpha = 1; K.fill(K.blob([[56, 34], [62, 36], [58, 42]]), '#2a2030'); K.solid(K.blob([[8, 64], [16, 46], [30, 40], [35, 54], [30, 70], [18, 78]]), '#f0a468', { bevel: 6, line: .7 }); K.soft(20, 48, 10, R, .8); }, gloss: .5 });
  K.leaf(34, 66, 158, 22, 13, '#f0a070', fin); K.ball(20, 58, 4, '#f8e080', { gloss: .3 }); K.ball(20, 58, 2.2, '#1c1420', { gloss: .9 }); K.line(K.P('M9 65 Q13 69 17 67'), '#8a3a24', 1.4); K.line(K.P('M11 69 Q8 76 12 80'), '#e0a070', 1.3); K.motes(4, '#c0f0ff', 10, 20, 40, 34);
}, { fit: .88, dx: -4, dy: 1 });

// ===== 6. 種子: one construction, three wrappings by grade, each seed with its own shape and the plant on the label =====
const SEED = {
  grain: (K, c) => (x, y, r) => K.leaf(x, y, r, 10, 4.6, c, { prof: 'oval', vein: 1, tip: K.lit(c, .4) }), wheat: (K, c) => (x, y, r) => { K.at(x, y, r, 1, () => { K.solid(K.ell(0, 0, 3.8, 5.6), c, { bevel: 2 }); K.line(K.P('M0 -5 L0 5'), K.al('#6b3c0c', .8), 1); }); },
  dot: (K, c) => (x, y, r) => K.ball(x, y, 3.3, c, { gloss: .5 }), eye: (K, c) => (x, y, r) => { K.solid(K.blob([[x - 6, y], [x - 2, y - 5], [x + 5, y - 3], [x + 5, y + 4], [x - 3, y + 5]]), c, { bevel: 3 }); K.ball(x + 1, y - 1, 1.6, '#e0b0c8', { gloss: 0 }); },
  stone: (K, c) => (x, y, r) => K.at(x, y, r, 1, () => K.solid(K.P('M0 -8 C6 -4 7 4 0 8 C-7 4 -6 -4 0 -8Z'), c, { bevel: 3, in() { K.line(K.P('M-3 -4 Q-1 0 -3 5 M1 -5 Q3 0 1 5 M4 -2 L4 3'), K.al('#3a1c10', .75), 1); } })), date: (K, c) => (x, y, r) => K.at(x, y, r, 1, () => K.solid(K.P('M0 -8 C4 -4 3.6 4 0 8 C-3.6 4 -4 -4 0 -8Z'), c, { bevel: 2, gloss: .6 })),
  wing: (K, c) => (x, y, r) => { K.leaf(x, y, r, 13, 7, '#e8dcb4', { prof: 'ovate', vein: 4 }); K.ball(x, y, 2.8, c, { gloss: .5 }); }, chip: (K, c) => (x, y, r) => K.bit(x, y + 4, r, 8.4, 4.6, c), bean: (K, c) => (x, y, r) => K.at(x, y, r, 1, () => K.solid(K.P('M-6 1 C-6 -5 6 -6 6 1 C6 5 2 5 1 2 C0 1 -1 1 -2 3 C-3 5 -6 5 -6 1Z'), c, { bevel: 3, gloss: .8 })),
  red: (K, c) => (x, y, r) => { K.ball(x, y, 4.4, c, { gloss: .9 }); }, spore: (K, c) => (x, y, r) => { K.ball(x, y, 3.6, c, { gloss: .3, sss: '#fff0d0' }); K.glow(x, y, 7, c, .4); }, lotus: (K, c) => (x, y, r) => K.at(x, y, r, 1, () => { K.solid(K.ell(0, 0, 4.4, 6), c, { bevel: 3, gloss: .9 }); K.ball(0, -5.4, 1.3, '#e8d8a0', { gloss: 0 }); }), flame: (K, c) => (x, y, r) => { K.leaf(x, y + 4, r, 14, 7, c, { prof: 'lotus', vein: 0, tip: '#ffe08a' }); K.glow(x, y, 9, '#ff9a40', .5); }
};
const SACK = { burlap(g, K, c) { // open sack
  K.solid(K.blob([[24, 40], [50, 36], [76, 40], [82, 62], [76, 82], [50, 87], [24, 82], [18, 62]]), c, { bevel: 12, in() { for (let i = 0; i < 26; i++) { K.line(K.P(`M${i * 4} 30 L${i * 4 + 2} 92`), K.al(K.shade(c, .6), .22), .8); K.line(K.P(`M10 ${30 + i * 2.6} L90 ${31 + i * 2.6}`), K.al(K.lit(c, .6), .22), .8); } K.folds([[26, 46, 32, 58, 28, 72], [74, 46, 68, 58, 73, 72]], c, 2.4); } });
  K.solid(K.blob([[20, 34], [34, 26], [66, 26], [80, 34], [74, 44], [50, 48], [26, 44]]), K.lit(c, .15), { bevel: 5 }); K.solid(K.ell(50, 35, 24, 6.5), K.shade(c, .6), { bevel: 0 }); return [50, 35]; },
  packet(g, K, c, t) { // folded paper packet, torn open at the top
    K.solid(K.P('M22 26 L30 14 L38 22 L48 12 L58 22 L68 14 L78 26 L80 40 L20 40Z'), K.shade(c, .28), { mat: 'paper', bevel: 4 }); K.solid(K.P('M20 32 L80 32 L84 84 L78 88 L22 88 L16 84Z'), c, { mat: 'paper', bevel: 9, in() { K.folds([[27, 34, 25, 60, 23, 86], [73, 34, 75, 60, 77, 86]], c, 1.8); } }); K.solid(K.P('M20 32 L28 28 L37 34 L48 28 L60 34 L71 28 L80 32 L81 40 L19 40Z'), K.lit(c, .3), { mat: 'paper', bevel: 3 }); K.solid(K.P('M18 78 L82 78 L83 84 L17 84Z'), t, { bevel: 2 }); },
  bowl(g, K, c, t, s) { // wooden bowl heaped with seed
    K.solid(K.ell(50, 44, 38, 13), K.shade(c, .5), { bevel: 4 }); K.solid(K.blob([[16, 44], [30, 34], [50, 27], [70, 34], [84, 44], [50, 54]]), K.shade(c, .45), { bevel: 6 }); for (let i = 0; i < 34; i++) { const t2 = i / 34, q = (1 - Math.abs(K.R() - K.R())) * 30, X = 50 + (K.R() * 2 - 1) * (10 + t2 * 24), Y = 30 + t2 * 18 + Math.abs(X - 50) * .2; s(X, Y, K.rr(-80, 80)); }
    g.save(); g.beginPath(); g.moveTo(0, 46); g.lineTo(11, 46); g.ellipse(50, 46, 39, 13, 0, Math.PI, 0, true); g.lineTo(100, 46); g.lineTo(100, 100); g.lineTo(0, 100); g.clip(); K.lathe(50, [[46, 39], [60, 37], [76, 27], [84, 18], [88, 18]], c, { sq: .32, gloss: .3, in() { for (let i = 0; i < 6; i++) { g.strokeStyle = K.al(K.shade(c, .7), .35); g.lineWidth = 1; g.beginPath(); g.ellipse(50, 48 + i * 6, 40, 13, 0, 0, Math.PI); g.stroke(); } } }); g.restore(); g.strokeStyle = K.lit(c, .5); g.lineWidth = 2; g.beginPath(); g.ellipse(50, 46, 38, 12.6, 0, .08, Math.PI - .08); g.stroke(); },
  silk(g, K, c, t) { // drawstring purse
    K.solid(K.blob([[30, 14], [40, 20], [50, 12], [60, 20], [70, 14], [66, 34], [50, 38], [34, 34]]), K.lit(c, .1), { bevel: 5, in() { K.folds([[40, 18, 42, 26, 44, 36], [50, 14, 50, 26, 50, 36], [60, 18, 58, 26, 56, 36]], c, 1.6); } });
    K.solid(K.blob([[36, 32], [50, 34], [64, 32], [82, 54], [80, 76], [50, 87], [20, 76], [18, 54]]), c, { bevel: 13, gloss: .35, in() { K.folds([[38, 36, 30, 48, 26, 66], [62, 36, 70, 48, 74, 66]], c, 2.4); swirl(K, 27, 76, 8, K.al('#f0d890', .5), 1.2); swirl(K, 74, 76, 8, K.al('#f0d890', .5), 1.2); } });
    K.rope([[34, 33], [50, 38], [66, 33]], 4, t); K.rope([[62, 35], [74, 30], [82, 38]], 2.4, t); K.tassel(82, 38, 16, 8, t); },
  box(g, K, c, t) { // lacquer casket, lid up
    K.solid(K.P('M16 40 L22 12 L78 12 L84 40Z'), c, { bevel: 5, in() { K.line(K.P('M21 36 L26 16 L74 16 L79 36Z'), t, 1.4); } }); K.solid(K.P('M12 42 L88 42 L82 54 L18 54Z'), K.shade(c, .5), { bevel: 0 }); K.solid(K.P('M20 44 L80 44 L76 53 L24 53Z'), '#e0c890', { bevel: 3 });
    K.solid(K.P('M10 50 L90 50 L86 86 L14 86Z'), c, { bevel: 7, gloss: .3, in() { K.line(K.P('M15 54 L85 54 L82 82 L18 82Z'), t, 1.6); } }); for (const q of [[14, 54], [86, 54], [17, 83], [83, 83]]) K.ball(q[0], q[1], 2.8, t, { gloss: .8 }); } };
const seeds = (id, plant, wrap, cloth, trim, shape, col) => def(id, (g, K) => {
  K.shadow(50, 90, 42, 7); const s = SEED[shape](K, col); SACK[wrap](g, K, cloth, trim, s); if (wrap === 'burlap') { K.clip(K.ell(50, 34, 24, 8), () => { for (let i = 0; i < 12; i++) s(K.rr(30, 70), K.rr(32, 39), K.rr(-80, 80)); }); }
  const y = wrap === 'box' ? 68 : wrap === 'bowl' ? 68 : wrap === 'packet' ? 60 : 64, r = wrap === 'box' ? 17 : 20.5; K.solid(K.ell(50, y, r), trim, { bevel: 2 }); K.solid(K.ell(50, y, r - 2), '#f6ead0', { bevel: 2 }); K.sub(plant, 50, y, r * 1.78);
  for (const q of [[14, 88, -30], [25, 84, 24], [31, 91, 70], [66, 91, -60], [76, 85, 12], [87, 89, 48], [20, 93, 10]]) s(q[0], q[1], q[2]);
});
const SK = '#b8955c';
seeds('seed_rice', 'crop_rice', 'burlap', '#b8b48c', '#5f9ab4', 'grain', '#f0e4b0'); seeds('seed_wheat', 'crop_wheat', 'burlap', '#cc9440', '#b8641c', 'wheat', '#e8a42c'); seeds('seed_yam', 'crop_yam', 'burlap', '#a07c84', '#7a4468', 'eye', '#a87a6a');
seeds('seed_veg', 'crop_veg', 'packet', '#8cc07c', '#2f7f4a', 'dot', '#4a3830'); seeds('seed_honeysuckle', 'honeysuckle', 'packet', '#ecc85c', '#a8641c', 'dot', '#2c2430'); seeds('seed_mint', 'mint', 'packet', '#74c4b0', '#1f7a68', 'dot', '#8a5c34');
seeds('seed_herb', 'herb', 'bowl', '#94683c', '#6f8a4c', 'chip', '#a89c5c'); seeds('seed_tr01', 'tr_01', 'bowl', '#7a4a2c', GOLD, 'wing', '#7a9a2c');
seeds('seed_peach', 'crop_peach', 'silk', '#d8607c', '#e8c468', 'stone', '#a8623c'); seeds('seed_firefruit', 'crop_firefruit', 'silk', '#c0301c', '#e8b04a', 'date', '#8a3a20'); seeds('seed_tr02', 'tr_02', 'silk', '#8a7a3c', RED, 'red', '#d8241a'); seeds('seed_tr06', 'tr_06', 'silk', '#6a3cac', '#e0c060', 'bean', '#6a4a3c'); seeds('seed_tr05', 'tr_05', 'silk', '#8c2448', '#e8d0a0', 'spore', '#d85c78');
seeds('seed_tr11', 'tr_11', 'box', '#125c6c', '#a8d8c8', 'lotus', '#2f7a70'); seeds('seed_tr10', 'tr_10', 'box', '#8a500c', '#f0c850', 'spore', '#f0a818'); seeds('seed_tr12', 'tr_12', 'box', '#78140f', '#f0b850', 'flame', '#e8481c');

// ===== 7. 未定義物品: a sensible picture from kind and name =====
const HUE = [[/火|炎|赤|焰|血|丹霞/, '#c8402a'], [/冰|寒|雪|月/, '#8cc8e4'], [/水|海|蛟|藍/, '#3f88c0'], [/雷|紫|電/, '#8a5cc8'], [/毒|幽|魔|冥/, '#6a8a3c'], [/金|黃|聖|陽/, '#d8a43c'], [/木|青|竹|草|風|碧/, '#4f9a62'], [/玉|翠/, '#6cbc98'], [/鐵|銀|石|玄/, '#7c8894'], [/土|地|岩/, '#a8794a']];
const hueOf = (n, id) => { for (const h of HUE) if (h[0].test(n)) return h[1]; let s = 0; for (const c of id) s = s * 31 + c.charCodeAt(0) | 0; return ['#a8794a', '#4f8f9a', '#8a5c94', '#b8644a', '#6f9454'][Math.abs(s) % 5]; };
const G = {
  pill(g, K, o) { const c = o.c; dish(K, 50, 66, 34, '#8a9a94', { gloss: .6 }); K.ball(50, 46, 24, c, { gloss: .95, sss: K.lit(c, .6), in() { swirl(K, 50, 46, 23, K.al(K.lit(c, .7), .7), 1.8); } }); },
  herb(g, K, o) { K.shadow(50, 91, 22, 5); stem(K, [[50, 92], [48, 66], [50, 40]], 5); for (const q of [[80, -70, 32], [76, 68, 32], [62, -58, 30], [58, 56, 30]]) K.leaf(50, q[0], q[1], q[2], 15, GREEN, { prof: 'ovate', bend: q[1] * .4 }); K.bloom(50, 34, 25, 6, o.c, { eye: '#e8c45c', stamen: 6, tip: K.lit(o.c, .5) }); },
  ore(g, K, o) { K.shadow(50, 87, 38, 7); K.solid(K.P('M12 76 L22 58 L46 52 L74 56 L90 74 L76 88 L30 90Z'), '#6d655f', { mat: 'stone', bevel: 7 }); K.gem([[30, 72], [22, 46], [32, 28], [44, 48], [44, 74]], o.c, { table: .15 }); K.gem([[42, 76], [40, 30], [52, 10], [64, 32], [62, 76]], o.c, { table: .3 }); K.gem([[60, 76], [66, 50], [80, 38], [84, 60], [74, 78]], o.c, { table: .15 }); K.spark(48, 28, 7); },
  bone(g, K) { K.bone(22, 78, 78, 24, 12); }, hide(g, K, o) { K.shadow(50, 88, 36, 6); K.fur(K.blob([[24, 14], [40, 22], [60, 22], [76, 14], [82, 28], [74, 44], [84, 74], [70, 88], [58, 78], [42, 78], [30, 88], [16, 74], [26, 44], [18, 28]]), '#94826c', { n: 220 }); },
  liquid(g, K, o) { K.shadow(50, 90, 28, 6); K.glass(K.lathe(50, [[24, 9], [30, 8], [40, 10], [54, 24], [72, 26], [86, 16]], '#fff', { path: 1 }), o.c, 52); K.lathe(50, [[12, 8], [18, 8], [26, 7]], '#a8774a'); },
  talisman(g, K, o) { K.at(50, 50, 6, 1, () => { K.solid(K.P('M-20 -42 L20 -42 L20 40 L-20 40Z'), '#ecc75c', { mat: 'paper', bevel: 5 }); K.marks(-15, -36, 30, 70, '#b8261c', { rows: 3, lw: 2.4 }); }); },
  tablet(g, K, o) { K.shadow(50, 90, 26, 6); K.solid(K.P('M30 22 L42 12 L58 12 L70 22 L70 80 L62 88 L38 88 L30 80Z'), o.c, { mat: 'jade', bevel: 7, gloss: .6, in() { K.line(K.P('M34 26 L43 17 L57 17 L66 26 L66 77 L60 83 L40 83 L34 77Z'), GOLD, 1.6); } }); K.marks(38, 30, 24, 46, '#f0dca0', { rows: 2, lw: 2.4 }); K.tassel(50, 88, 9, 8, RED); },
  scroll(g, K) { K.shadow(50, 88, 38, 6); K.solid(K.P('M22 24 L78 24 L78 76 L22 76Z'), '#ecdcb4', { mat: 'paper', bevel: 5 }); K.marks(28, 28, 44, 44, K.al('#2a2024', .8), { cols: 4, rows: 4 }); for (const x of [20, 80]) { K.lathe(x, [[14, 3], [18, 4], [20, 7], [80, 7], [82, 4], [87, 3]], '#8a4a2c', { hard: 1 }); } },
  flag(g, K, o) { K.tube([[24, 94], [28, 8]], 5, 4, '#7a4a2a', { n: 4 }); K.solid(K.P('M29 14 C48 8 60 24 88 16 L74 38 L86 60 C62 66 46 52 27 60Z'), o.c, { bevel: 6, in() { K.folds([[46, 14, 42, 34, 46, 58], [64, 18, 60, 38, 64, 62]], o.c, 3); } }); K.marks(38, 24, 26, 26, '#f0dca0', { rows: 1, lw: 2.6 }); K.ball(28, 8, 4, GOLD); },
  seed(g, K, o) { SACK.burlap(g, K, SK); const s = SEED.dot(K, '#4a3424'); K.clip(K.ell(50, 34, 24, 8), () => { for (let i = 0; i < 14; i++) s(K.rr(30, 70), K.rr(32, 39)); }); for (const x of [16, 28, 72, 84]) s(x, 88); },
  pearl(g, K, o) { K.glow(50, 50, 46, o.c, .5); K.ball(50, 50, 30, o.c, { gloss: 1, sss: K.lit(o.c, .8), in() { swirl(K, 50, 50, 28, K.al(K.lit(o.c, .7), .5), 1.8); } }); },
  food(g, K) { I_ration(g, K); }, parcel(g, K, o) { K.shadow(50, 88, 38, 7); K.solid(K.blob([[14, 46], [50, 38], [86, 46], [88, 74], [70, 87], [30, 87], [12, 74]]), o.c, { bevel: 12, in() { K.folds([[50, 44, 30, 56, 20, 72], [50, 44, 70, 56, 80, 72], [50, 44, 48, 64, 52, 84]], o.c, 2.6); } }); for (const a of [-60, 60]) K.leaf(50, 44, a, 34, 20, o.c, { prof: 'spoon', vein: 2, bend: a * .6 }); K.ball(50, 44, 8, o.c, { gloss: .2 }); }
};
const I_ration = (g, K) => { K.shadow(50, 84, 36, 6); for (const y of [66, 54, 42]) { K.solid(K.ell(50, y + 5, 30, 14), '#b87a3c', { bevel: 4 }); K.solid(K.ell(50, y, 30, 14), '#e2b468', { bevel: 6 }); } };
const RULE = [[/[^火]種$|種子/, 'seed'], [/石$|鐵|礦|晶|錠/, 'ore'], [/絲|筋|囊|繭/, 'parcel'], [/旗/, 'flag'], [/令|牌|印|玉牒|鑰/, 'tablet'], [/符/, 'talisman'], [/圖|卷|札|簡|帖|書|頁|拓/, 'scroll'], [/骨|牙|角|爪/, 'bone'], [/皮|毛|革/, 'hide'], [/丹$|丸$|散$/, 'pill'], [/花|草|芝|參|蓮|葉|藤|果/, 'herb'], [/液|水|乳|酒|露|髓|血/, 'liquid'], [/珠|核|魂|魄|焰|火/, 'pearl'], [/石|鐵|礦|晶|玉|金|銅|砂|鑽|冰/, 'ore'], [/糧|餅|飯|肉|湯|膳/, 'food']];
const KIND = { pill: 'pill', brk: 'pill', treasure: 'herb', mat: 'ore', use: 'parcel', quest: 'parcel' };
I.setGuess((id, it) => { const n = it.name || ''; let k = null; for (const r of RULE) if (r[0].test(n)) { k = r[1]; break; } return { paint: G[k || KIND[it.kind] || 'parcel'], opts: { c: hueOf(n, id) } }; });
