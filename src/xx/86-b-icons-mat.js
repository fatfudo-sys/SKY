// 86-b-icons-mat.js — 物品圖像（二）：其餘材料（礦石、靈石、精魄、獸材、皮毛、絲、靈液、符陣、古錢、鑽具、洗煉砂 …）
// Kit and rules: 86-a-item-icons.js, docs/modules/icons.md. Coordinates are in the 100×100 design box.
const XX = window.XX; if (!XX || !XX.itemIcons) return;
const def = XX.itemIcons.def, TAU = Math.PI * 2, RAD = Math.PI / 180;
const GOLD = '#d9a441', BRASS = '#b88a3c', RED = '#b8332c', INK = '#1c1620';

// ===== shared pieces =====
const seg = pts => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); return p; };
/** Standing crystal prism: root (x, y), a = degrees from up, half width w. Two long faces, two tip faces. o: m (ridge −1…1), sh (shoulder), tip, base (colour), glow. */
const shard = (K, x, y, a, len, w, c, o) => {
  o = o || {}; const s = Math.sin(a * RAD), k = Math.cos(a * RAD), P = (u, v) => [x + u * k + v * s, y + u * s - v * k], m = o.m == null ? -.18 : o.m, sh = o.sh || .74;
  const A = P(-w, 0), B = P(w * m, -len * .05), C = P(w, len * .02), D = P(-w * .94, len * sh), E = P(w * m, len * (sh - .1)), F = P(w * .9, len * (sh - .04)), T = P(w * (o.tip || .1), len), e = .6 * k + .8 * s;
  const L = .18 + .42 * e, R = -.12 - .4 * e, tone = (q, v) => v > 0 ? K.lit(q, v) : K.shade(q, -v), bs = o.base || K.shade(c, .3), all = K.poly([A, B, C, F, T, D]);
  for (const f of [[[A, B, E, D], L, A, D], [[B, C, F, E], R, C, F]]) K.fill(K.poly(f[0]), K.lin(f[2][0], f[2][1], f[3][0], f[3][1], 0, tone(bs, f[1] * .6), .55, tone(c, f[1]), 1, tone(c, f[1] + .16)));
  K.fill(K.poly([D, E, T]), tone(c, Math.min(.85, L + .3))); K.fill(K.poly([E, F, T]), tone(c, R + .22));
  if (o.glow) K.clip(all, () => K.soft(x + s * len * .3, y - k * len * .3, len * .42, o.glow, .7));
  K.line(seg([B, E, D]), K.al(K.lit(c, .85), .75), .8); K.line(seg([T, E, F]), K.al(K.lit(c, .85), .55), .7);
  const q0 = P(-w * .62, len * .16), q1 = P(-w * .6, len * .52); K.line(seg([q0, q1]), K.al('#ffffff', .5), Math.max(.7, w * .13)); K.line(all, K.al(K.shade(c, .82), .75), 1.1);
};
/** Rough rock with broken planes. o: tx, ty (peak shift), s (peak size), bevel, moss. */
const crag = (K, pts, c, o) => {
  o = o || {}; const n = pts.length; let X = 0, Y = 0; for (const q of pts) { X += q[0] / n; Y += q[1] / n; } X += o.tx || 0; Y += o.ty || 0; const s = o.s || .42, inn = pts.map(q => [X + (q[0] - X) * s * K.rr(.8, 1.2), Y + (q[1] - Y) * s * K.rr(.8, 1.2)]);
  K.solid(K.poly(pts), c, { mat: 'stone', bevel: o.bevel == null ? 3 : o.bevel, in() {
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], nx = (a[0] + b[0]) / 2 - X, ny = (a[1] + b[1]) / 2 - Y, v = (-.6 * nx - .8 * ny) / (Math.hypot(nx, ny) || 1) + K.rr(-.15, .15), f = K.poly([a, b, inn[(i + 1) % n], inn[i]]); K.fill(f, v > 0 ? K.al(K.lit(c, .6), v * .5) : K.al(K.shade(c, .7), -v * .6)); K.line(f, K.al(K.shade(c, .75), .32), .8); }
    K.fill(K.poly(inn), K.al(K.lit(c, .5), .28)); if (o.in) o.in();
  } });
};
/** Isometric block: (x, y) = front bottom corner, half widths a (left) b (right), height h. */
const block = (K, x, y, a, b, h, c, o) => {
  o = o || {}; const q = .5, L = K.poly([[x, y], [x - a, y - a * q], [x - a, y - a * q - h], [x, y - h]]), R = K.poly([[x, y], [x + b, y - b * q], [x + b, y - b * q - h], [x, y - h]]), T = K.poly([[x, y - h], [x - a, y - a * q - h], [x + b - a, y - (a + b) * q - h], [x + b, y - b * q - h]]);
  K.solid(L, c, { mat: o.mat, bevel: 2, line: .6 }); K.solid(R, K.shade(c, .38), { mat: o.mat, bevel: 2, line: .6 }); K.solid(T, K.lit(c, .42), { mat: o.mat, bevel: 2, line: .6 });
  K.line(seg([[x - a, y - a * q - h], [x, y - h], [x + b, y - b * q - h]]), K.al(K.lit(c, .9), .85), 1.1); K.line(seg([[x, y - h], [x, y]]), K.al(K.lit(c, .8), .55), .9);
};
const spiral = (K, x, y, r, turns, c, w, sq, a0) => { const g = K.g; g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, a = (a0 || 0) + t * turns * TAU, q = r * (1 - t * .92); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * (sq || 1)); } g.stroke(); };
/** Growth rings on a cut end. */
const rings = (K, x, y, rx, ry, c, n) => { for (let i = 1; i <= n; i++) { const k = i / (n + .6); K.line(K.ell(x + K.rr(-.6, .6), y + K.rr(-.4, .4), rx * k, ry * k), K.al(K.shade(c, .55), .55), .9); } for (let i = 0; i < 4; i++) { const a = K.rr(0, TAU); K.line(seg([[x + Math.cos(a) * rx * .3, y + Math.sin(a) * ry * .3], [x + Math.cos(a) * rx * .92, y + Math.sin(a) * ry * .92]]), K.al(K.shade(c, .6), .5), .7); } };
const drop = (K, x, y, r, c) => { K.solid(K.P(`M${x} ${y - r * 2} C${x + r * .4} ${y - r * 1.1} ${x + r} ${y - r * .6} ${x + r} ${y} C${x + r} ${y + r * 1.3} ${x - r} ${y + r * 1.3} ${x - r} ${y} C${x - r} ${y - r * .6} ${x - r * .4} ${y - r * 1.1} ${x} ${y - r * 2}Z`), c, { bevel: r * .5, gloss: .9 }); };
const paw = (K, x, y, s, c) => { K.fill(K.blob([[x, y - s * .5], [x + s * .8, y + s * .3], [x + s * .5, y + s * .9], [x, y + s * .65], [x - s * .5, y + s * .9], [x - s * .8, y + s * .3]]), c); for (const q of [[-1, -.5, -25], [-.38, -1.15, -8], [.38, -1.15, 8], [1, -.5, 25]]) K.fill(K.ell(x + q[0] * s, y + q[1] * s, s * .27, s * .4, q[2]), c); };
/** Rime spikes growing out of an edge: [x, y, direction, length]. */
const frost = (K, L) => { for (const q of L) for (const d of [[-34, -3, .6], [30, 3, .7], [0, 0, 1]]) { const a = (q[2] + d[0] * .5) * RAD, u = q[2] * RAD, l = q[3] * d[2], x = q[0] + Math.cos(u) * d[1], y = q[1] + Math.sin(u) * d[1], w = 1.9; K.solid(K.poly([[x - Math.cos(a) * w, y - Math.sin(a) * w], [x + Math.sin(a) * l, y - Math.cos(a) * l], [x + Math.cos(a) * w, y + Math.sin(a) * w]]), '#dff6ff', { bevel: 0, line: .7 }); } };

// ===== 1. 礦石、鐵料 =====
// 精鐵淬火石: iron block, one end still red hot, steam rising
def('it_25', (g, K) => {
  K.shadow(50, 87, 40, 7); K.glow(28, 48, 34, '#ff8a3c', .55);
  crag(K, [[10, 60], [20, 40], [40, 32], [66, 36], [88, 52], [90, 72], [74, 86], [40, 88], [16, 78]], '#5c6a78', { ty: -6, bevel: 5, in() { K.fill(K.ell(12, 58, 60, 50), K.rad(14, 56, 46, 0, '#fff0b0', .22, '#ffb03c', .5, K.al('#e0481c', .92), .78, K.al('#8a2418', .5), 1, K.al('#4a2a30', 0))); } });
  for (const d of ['M30 40 L36 52 L32 64 L38 78', 'M36 52 L50 56']) K.beam(K.P(d), '#ffa040', .9);
  K.line(K.P('M56 44 L74 50 L78 62'), K.al('#cfe0ea', .6), 1.2); K.smoke([[60, 36], [54, 24], [64, 16], [58, 5]], 7, '#e8eef0', .5); K.smoke([[74, 40], [80, 28], [74, 18], [80, 9]], 5, '#e8eef0', .45); K.motes(5, '#ffb050', 10, 14, 36, 40);
});
// 舊鐵料: broken sickle, square nail, chain link, all rusted
def('oldIron', (g, K) => {
  K.shadow(50, 85, 42, 7); const c = '#86604c', rust = p => K.clip(p, () => { for (let i = 0; i < 12; i++) K.soft(K.rr(p.b[0], p.b[2]), K.rr(p.b[1], p.b[3]), K.rr(4, 9), i % 3 ? '#b4562a' : '#3a3438', .6); });
  K.ring(70, 64, 17, 12, -18, 8, '#6f5a52'); K.ring(84, 47, 11, 8, 30, 6, '#7a5a4a');
  const b = K.P('M12 44 C20 14 58 6 86 26 C62 22 40 30 36 48 L38 56 L22 60Z'); K.solid(b, '#75716f', { mat: 'metal', bevel: 5 }); rust(b);
  K.line(K.P('M15 42 C24 18 58 10 82 24'), K.al('#e8e0d8', .7), 1.2);
  const n = K.P('M12 74 L20 66 L30 72 L70 84 L78 90 L66 91 L26 82 L18 86Z'); K.solid(n, c, { mat: 'metal', bevel: 3 }); rust(n); K.solid(K.P('M8 72 L20 62 L27 72 L16 86Z'), '#94664a', { bevel: 3 });
  const t = K.poly([[22, 58], [38, 55], [40, 66], [34, 64], [30, 70], [26, 65]]); K.solid(t, '#6f4a30', { mat: 'wood', bevel: 2 });
});
// 木材: three stacked logs
def('wood', (g, K) => {
  K.shadow(50, 87, 44, 7); const log = (x, y, r, c) => { const L = 34, dy = -17; K.solid(K.P(`M${x - r * .5} ${y - r * .86} L${x - r * .5 + L} ${y - r * .86 + dy} Q${x + L + r * .95} ${y + dy - r * .4} ${x + L + r * .55} ${y + dy + r * .8} L${x + r * .5} ${y + r * .88}Z`), c, { bevel: 7, in() { for (let i = 0; i < 9; i++) { const q = -r + i * r * .27; K.line(seg([[x + 4, y + q], [x + 18, y + q - 8 + K.rr(-2, 2)], [x + L + r, y + q + dy + K.rr(-2, 2)]]), K.al(i % 3 ? K.shade(c, .7) : K.lit(c, .5), .55), 1.1); } } }); const e = K.ell(x, y, r * .92, r, 12); K.solid(e, '#dcb27a', { bevel: 3 }); K.line(e, K.shade(c, .35), 2.4); rings(K, x, y, r * .82, r * .88, '#c08a4c', 4); K.ball(x, y, 1.6, '#8a5a30', { gloss: 0 }); };
  log(39, 46, 15, '#7a5030'); log(24, 71, 16, '#6b4528'); log(56, 72, 16.5, '#845834'); K.leaf(74, 34, 40, 20, 10, '#6f9a4a', { prof: 'ovate' });
}, { fit: .93 });
// 烏金玄鐵錠: two black ingots veined with gold
def('tr_18', (g, K) => {
  K.shadow(50, 86, 44, 7); const c = '#3c424e';
  const bar = (x, y, s) => K.at(x, y, 0, s, () => { K.solid(K.P('M-40 -8 L8 8 L10 30 L-44 10Z'), c, { mat: 'metal', bevel: 3 }); K.solid(K.P('M8 8 L36 -12 L42 6 L10 30Z'), K.shade(c, .35), { bevel: 3 }); K.solid(K.P('M-40 -8 L-12 -24 L36 -12 L8 8Z'), '#5a6270', { bevel: 3, hi: '#b8c0cc', in() { K.line(K.P('M-28 -8 L-12 -18 L24 -10 L8 1Z'), K.al(INK, .55), 1.6); } }); for (const d of ['M-36 -2 L-24 6 L-20 14', 'M-24 6 L-8 8 L0 20', 'M12 14 L22 8 L30 -2', 'M22 8 L26 14']) { K.line(K.P(d), '#5a3a10', 2.4); K.line(K.P(d), '#f0c050', 1.5); } K.line(seg([[-40, -8], [8, 8], [36, -12]]), K.al('#eef2f6', .85), 1.2); });
  bar(50, 60, 1); bar(52, 36, .82); K.spark(38, 26, 7, '#ffe6a0');
});
// 萬載寒鐵母晶: grown cubes of cold iron
def('tr_19', (g, K) => {
  K.shadow(50, 88, 38, 7); K.glow(50, 50, 46, '#9fdcff', .45); const c = '#6f9cc0';
  block(K, 62, 52, 20, 18, 26, '#7fb0d2', { mat: 'metal' }); block(K, 30, 74, 18, 18, 22, '#5f8cb2', { mat: 'metal' }); block(K, 74, 80, 17, 15, 19, '#5a86ac', { mat: 'metal' }); block(K, 50, 90, 23, 21, 30, c, { mat: 'metal' }); block(K, 40, 47, 9, 9, 10, '#a8d8f0');
  frost(K, [[28, 62, -20, 9], [64, 76, 25, 9], [44, 74, -10, 7], [60, 24, 10, 10]]); K.spark(50, 14, 8, '#e0f6ff'); K.spark(18, 50, 5, '#e0f6ff');
});
// 青竹靈玉礦: jade grown in the shape of jointed bamboo
def('tr_20', (g, K) => {
  K.shadow(50, 88, 40, 7); K.glow(50, 42, 40, '#7fe0a0', .45);
  const cane = (x, y, a, n, w, c) => K.at(x, y, a, 1, () => { for (let i = 0; i < n; i++) { const Y = -i * 17, p = K.P(`M${-w} ${Y} L${-w * .86} ${Y - 8} L${-w} ${Y - 16} L${-w * .2} ${Y - 18} L${w} ${Y - 16} L${w * .86} ${Y - 8} L${w} ${Y} L${w * .1} ${Y + 2}Z`); K.solid(p, c, { mat: 'jade', bevel: 3 }); K.fill(K.P(`M${-w * .8} ${Y - 1} L${-w * .7} ${Y - 15} L${-w * .3} ${Y - 16} L${-w * .3} ${Y}Z`), K.al('#f0fff0', .5)); K.line(seg([[-w, Y - 16.5], [w, Y - 16.5]]), K.lit(c, .75), 1.5); } K.solid(K.ell(0, -n * 17, w * .95, w * .4), K.lit(c, .4), { bevel: 1 }); K.solid(K.ell(0, -n * 17, w * .5, w * .2), K.shade(c, .4), { bevel: 0 }); });
  cane(32, 72, -14, 3, 8, '#4a9c78'); cane(68, 74, 15, 3, 7.5, '#3f8c6c'); cane(50, 76, 1, 4, 9.5, '#5cb488');
  crag(K, [[8, 76], [18, 62], [36, 66], [50, 60], [66, 66], [84, 62], [93, 78], [76, 90], [26, 90]], '#746c62', { bevel: 4 }); K.gem([[24, 80], [30, 72], [38, 76], [34, 84]], '#66c090', { table: .4 }); K.gem([[66, 82], [72, 74], [80, 80], [74, 86]], '#66c090', { table: .4 });
  K.leaf(60, 28, 70, 20, 7, '#7cc49a', { bend: 20 }); K.spark(44, 24, 7, '#e0ffe8');
});
// 雷擊千年桃木心: split charred heartwood, light still running in it, one twig in flower
def('tr_21', (g, K) => {
  K.shadow(48, 91, 28, 6); K.glow(48, 48, 44, '#b090ff', .4);
  K.solid(K.P('M24 90 L20 58 L26 34 L20 14 L32 22 L36 6 L44 24 L54 10 L56 28 L68 18 L66 44 L74 62 L68 91 L46 94Z'), '#4a322c', { mat: 'wood', vert: 1, bevel: 7 });
  K.solid(K.P('M36 88 L33 60 L40 34 L44 26 L50 36 L56 32 L56 58 L61 74 L57 89 L46 91Z'), '#c8644c', { mat: 'wood', vert: 1, bevel: 4, hi: '#f4b890' });
  K.beam(K.P('M46 22 L42 38 L52 48 L43 62 L52 72 L47 88'), '#b08cff', 1.6); K.beam(K.P('M52 48 L62 54 L64 64'), '#b08cff', .8); K.beam(K.P('M43 62 L32 66 L30 76'), '#b08cff', .8);
  K.tube([[68, 40], [78, 34], [88, 22]], 4, 2, '#5a3a30'); K.bloom(80, 32, 9, 5, '#f4a0b4', { eye: '#f0d060', vein: 0 }); K.bloom(90, 19, 7.5, 5, '#f8b8c4', { eye: '#f0d060', vein: 0 }); K.leaf(74, 36, 130, 14, 6, '#7a9a50'); K.motes(5, '#c8a8ff', 14, 10, 88, 60);
});
// 赤銅炎晶石: fire crystals bursting from native copper
def('tr_22', (g, K) => {
  K.shadow(50, 88, 40, 7); K.glow(50, 46, 46, '#ff7a3a', .55); const c = '#e0481c', o = { base: '#ffb040', glow: '#ffd070' };
  shard(K, 28, 72, -44, 40, 7, '#c43418', o); shard(K, 72, 72, 42, 42, 7.5, '#b82c16', o); shard(K, 38, 74, -20, 58, 9, c, o); shard(K, 62, 74, 20, 56, 9, '#d03c1a', o); shard(K, 50, 78, 1, 70, 11, '#ec5a24', o);
  K.solid(K.blob([[10, 78], [18, 66], [30, 70], [40, 64], [52, 72], [64, 64], [76, 70], [88, 68], [92, 80], [78, 90], [50, 92], [22, 90]]), '#c06c40', { mat: 'metal', bevel: 6 }); K.clip(K.P('M8 64 L94 64 L94 92 L8 92Z'), () => { for (const q of [[22, 82, 8], [58, 86, 9], [84, 78, 7]]) K.soft(q[0], q[1], q[2], '#4a9a84', .7); });
  for (const d of ['M24 78 L36 80 L44 76', 'M60 76 L70 82 L82 80']) K.beam(K.P(d), '#ff8a30', .9); K.spark(46, 20, 8, '#ffe0a0');
}, { fit: .93 });
// 空冥空間玄石: shell of dark stone broken open on a star-filled void
def('tr_23', (g, K) => {
  K.shadow(50, 92, 30, 5, .35); K.glow(50, 48, 50, '#8a6cff', .6);
  const v = K.ell(50, 48, 27, 31, 12); K.fill(v, K.rad(46, 44, 32, 0, '#e8dcff', .16, '#8a6cf0', .5, '#2c1c6c', 1, '#0c0824')); K.clip(v, () => { spiral(K, 48, 46, 30, 2.4, K.al('#cfc0ff', .55), 2.6, .8, 1); spiral(K, 48, 46, 28, 2.4, K.al('#7cd0ff', .5), 1.4, .8, 3.6); for (let i = 0; i < 16; i++) { g.fillStyle = '#ffffff'; const s = K.rr(.6, 1.5); g.fillRect(K.rr(26, 74), K.rr(18, 78), s, s); } });
  const c = '#4a4660'; for (const p of [[[14, 40], [24, 16], [38, 12], [36, 24], [27, 34], [24, 48]], [[46, 6], [70, 10], [80, 22], [68, 27], [58, 18], [47, 17]], [[84, 28], [92, 50], [86, 68], [76, 62], [78, 48], [74, 36]], [[80, 74], [64, 90], [46, 92], [50, 80], [62, 77], [70, 67]], [[38, 90], [18, 78], [10, 56], [22, 56], [30, 70], [41, 78]]]) crag(K, p, c, { bevel: 3, s: .3 });
  K.line(K.P('M37 23 L27 34 L24 48'), '#b8a4ff', 1.2); K.line(K.P('M47 17 L58 18 L68 27'), '#b8a4ff', 1.2); K.line(K.P('M74 36 L78 48 L76 62'), '#b8a4ff', 1.2); K.line(K.P('M50 80 L62 77 L70 67'), '#b8a4ff', 1.2); K.spark(46, 44, 10, '#f0e8ff');
});
// 庚金太白神鐵: native metal grown into sword blades
def('tr_24', (g, K) => {
  K.shadow(50, 89, 38, 7); K.glow(50, 40, 50, '#fff0c0', .6);
  const blade = (x, y, a, len, w, c) => { const s = Math.sin(a * RAD), k = Math.cos(a * RAD), P = (u, v) => [x + u * k + v * s, y + u * s - v * k], T = P(0, len), M = P(0, 0); K.solid(K.poly([P(-w, 0), P(-w * .8, len * .5), P(-w, len * .82), T, M]), c, { bevel: 1.5, hi: '#ffffff', lo: K.lit(c, .1) }); K.solid(K.poly([M, T, P(w, len * .78), P(w * .8, len * .5), P(w, 0)]), K.shade(c, .3), { bevel: 1.5 }); K.line(seg([M, T]), '#fffdf0', 1); };
  blade(30, 74, -38, 42, 5.5, '#c8c4b8'); blade(72, 74, 36, 44, 5.5, '#c0bcb0'); blade(39, 76, -17, 58, 7, '#dcd4bc'); blade(63, 76, 18, 56, 7, '#d0c8b0'); blade(51, 80, 1, 74, 9, '#ece2c4');
  crag(K, [[12, 78], [24, 66], [40, 72], [52, 64], [66, 72], [80, 66], [90, 80], [72, 91], [28, 91]], '#c49a48', { bevel: 5 }); K.line(K.P('M24 80 L40 84 L54 78 L72 84'), K.al('#fff4c0', .8), 1.2); K.spark(50, 12, 10, '#fffbe0'); K.spark(18, 44, 5, '#fff4c8');
}, { fit: .93 });
// 天外星辰隕鐵: pitted meteorite still falling
def('tr_25', (g, K) => {
  K.shadow(42, 91, 28, 5, .35); K.glow(42, 58, 44, '#7aa8ff', .55);
  K.back(() => { for (const q of [[56, 40, 92, 8, 3, '#ffffff', .9], [34, 28, 90, 4, 9, '#ffb060', .8], [70, 54, 97, 22, 8, '#b8a0ff', .75], [50, 38, 97, 4, 17, '#78a8ff', .8]]) { const x = q[2] - q[0], y = q[3] - q[1], l = Math.hypot(x, y), nx = -y / l * q[4], ny = x / l * q[4]; g.fillStyle = K.lin(q[0], q[1], q[2], q[3], 0, K.al(q[5], q[6]), .5, K.al(q[5], q[6] * .55), 1, K.al(q[5], 0)); g.beginPath(); g.moveTo(q[0] - nx, q[1] - ny); g.quadraticCurveTo(q[0] + x * .5 - nx * .8, q[1] + y * .5 - ny * .8, q[2], q[3]); g.quadraticCurveTo(q[0] + x * .5 + nx * .8, q[1] + y * .5 + ny * .8, q[0] + nx, q[1] + ny); g.fill(); } });
  crag(K, [[10, 60], [16, 40], [32, 26], [52, 22], [68, 32], [76, 50], [70, 72], [52, 86], [30, 86], [14, 76]], '#4c5068', { ty: -4, tx: -4, bevel: 8, in() { K.soft(66, 34, 26, '#ff8a3c', .55); } });
  for (const q of [[30, 46, 7.5], [50, 38, 5], [54, 62, 9], [32, 68, 5.5], [62, 48, 3.6], [20, 58, 3.4]]) { K.fill(K.ell(q[0], q[1], q[2], q[2] * .85), K.lin(q[0] - q[2], q[1] - q[2], q[0] + q[2], q[1] + q[2], 0, '#14121e', .6, '#343850', 1, '#7a84a8')); K.line(K.ell(q[0] + .7, q[1] + .8, q[2], q[2] * .85), K.al('#b8c8f0', .5), .9); }
  for (const q of [[42, 52, 6, '#dce8ff'], [24, 36, 4.5, '#ffe8b8'], [44, 76, 5, '#dce8ff'], [66, 66, 4, '#ffe8b8']]) K.spark(...q);
});
// 血海幽冥魔晶: thorned crystal standing in blood
def('tr_27', (g, K) => {
  K.shadow(50, 89, 44, 7); K.glow(50, 42, 46, '#d01c3c', .5); const o = { base: '#1c0818', m: .1 };
  K.solid(K.blob([[8, 82], [24, 75], [50, 73], [78, 75], [92, 82], [80, 90], [50, 92], [20, 90]]), '#8c0f22', { bevel: 5, gloss: .7, hi: '#e8505c' });
  for (const q of [[28, 78, -52, 32, 5], [74, 78, 50, 34, 5]]) shard(K, ...q, '#4a1430', { sh: .4, base: '#1c0818' }); shard(K, 36, 80, -20, 50, 8, '#6a1238', Object.assign({ sh: .5 }, o)); shard(K, 66, 80, 17, 54, 8, '#5a1034', Object.assign({ sh: .5 }, o)); shard(K, 50, 83, -2, 76, 12, '#a0142c', { base: '#2c0a20', glow: '#ff4a50', sh: .6 });
  K.beam(K.P('M49 72 L46 56 L52 44 L48 30'), '#ff3048', 1); for (const q of [[33, 46, 2.6], [70, 42, 2.8]]) drop(K, q[0], q[1], q[2], '#c81c30');
  K.solid(K.blob([[34, 84], [42, 78], [50, 82], [58, 78], [68, 84], [50, 88]]), '#b01428', { bevel: 3, gloss: .6 }); K.smoke([[20, 74], [12, 58], [20, 46], [14, 34]], 5, '#7a3a8c', .5); K.smoke([[82, 72], [90, 56], [82, 44], [88, 32]], 5, '#7a3a8c', .5);
}, { fit: .93 });
// 武道真意石碑晶屑: chip of an amber stele, a stroke of a fist-manual still in it
def('tr_62', (g, K) => {
  K.shadow(50, 87, 40, 7); K.glow(48, 46, 46, '#ffc860', .5);
  K.gem([[26, 80], [18, 40], [30, 12], [56, 8], [66, 30], [60, 44], [70, 62], [58, 82], [40, 86]], '#c88a34', { table: .74, tx: -2 });
  g.lineCap = 'round'; for (const q of [[7, '#5a2c08'], [4.4, '#fff0b0']]) { for (const d of ['M34 28 Q44 26 52 22', 'M44 18 Q46 40 32 62', 'M38 40 Q50 46 56 64']) K.line(K.P(d), q[1], q[0]); }
  for (const q of [[[72, 74], [76, 56], [86, 60], [88, 76], [80, 84]], [[14, 88], [10, 76], [18, 70], [26, 78], [24, 88]], [[70, 42], [76, 30], [84, 36], [80, 48]], [[60, 92], [64, 84], [72, 88], [70, 94]], [[78, 20], [82, 12], [88, 18], [84, 26]]]) K.gem(q, '#e0a448', { table: .4 });
  K.spark(30, 20, 8, '#fff4c8'); K.motes(6, '#ffd880', 66, 10, 94, 70);
});

// ===== 2. 靈石 =====
// 下品: one cloudy lump; 中品: three clear prisms; 上品: a flawless cut stone, floating
def('it_50', (g, K) => {
  K.shadow(50, 84, 34, 7); K.glow(50, 54, 36, '#b8dce0', .3);
  K.gem([[18, 62], [26, 40], [44, 28], [64, 32], [80, 48], [78, 68], [62, 80], [34, 80]], '#8fb0b4', { table: .52, tx: -4, ty: -5 }); K.clip(K.P('M18 62 L26 40 L44 28 L64 32 L80 48 L78 68 L62 80 L34 80Z'), () => { for (const q of [[66, 70, 16], [30, 72, 12]]) K.soft(q[0], q[1], q[2], '#6b6458', .9); K.soft(44, 46, 14, '#e4fbf4', .6); }); K.line(K.P('M50 42 L58 54 L54 66'), K.al('#eefcf8', .7), 1);
  K.solid(K.P('M58 78 L66 66 L80 62 L86 74 L76 84Z'), '#7a7064', { mat: 'stone', bevel: 3 }); K.gem([[12, 82], [18, 74], [27, 78], [24, 86]], '#8fb0b4', { table: .4 });
});
def('it_51', (g, K) => {
  K.shadow(50, 88, 32, 7); K.glow(50, 48, 44, '#5cc8f0', .5); const o = { base: '#2c7cb8', glow: '#c0f4ff' };
  shard(K, 33, 80, -24, 52, 9, '#48a8dc', o); shard(K, 68, 80, 24, 46, 9, '#3c98d0', o); shard(K, 50, 88, 2, 78, 13.5, '#5cc0ec', o); K.gem([[24, 90], [18, 80], [27, 73], [36, 80], [34, 90]], '#4cb0e0', { table: .4 }); K.gem([[64, 90], [64, 82], [72, 77], [80, 84], [76, 91]], '#4cb0e0', { table: .4 }); K.spark(44, 30, 8, '#e0f8ff');
});
def('it_52', (g, K) => {
  K.shadow(50, 93, 24, 4, .4); K.glow(50, 46, 52, '#e8b0ff', .75); K.back(() => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .13; g.fillStyle = K.al('#ffeac0', .22); g.beginPath(); g.moveTo(50, 47); g.arc(50, 47, 48, a, a + .22); g.fill(); } });
  K.ring(50, 52, 38, 11, -10, 2.6, GOLD, 'back'); const c = '#b478ec', T = [50, 6], B = [50, 90], L = [[22, 38], [36, 46], [62, 47], [79, 37], [62, 30], [37, 30]];
  const f = (a, k) => K.fill(K.poly(a), k), V = v => v > 0 ? K.lit(c, v) : K.shade(c, -v); f([T, L[0], L[1]], V(.62)); f([T, L[1], L[2]], K.lin(36, 10, 62, 46, 0, V(.9), .5, V(.35), 1, V(.1))); f([T, L[2], L[3]], V(-.12)); f([L[0], L[1], B], V(.12)); f([L[1], L[2], B], K.lin(40, 46, 56, 90, 0, V(.3), .4, V(-.22), 1, V(.25))); f([L[2], L[3], B], V(-.5));
  K.clip(K.poly([T, L[3], B, L[0]]), () => { K.soft(50, 48, 26, '#fff0ff', .75); K.soft(58, 74, 12, '#ffc8f0', .7); }); for (const s of [[T, L[1], B], [T, L[2], B], [L[0], L[1], L[2], L[3]]]) K.line(seg(s), K.al('#fff4ff', .85), 1); K.line(K.poly([T, L[3], B, L[0]]), K.al(K.shade(c, .8), .8), 1.3);
  K.ring(50, 52, 38, 11, -10, 2.6, GOLD, 'front'); for (const q of [[14, 60, 4], [84, 47, 4], [38, 65, 3.4]]) K.gem([[q[0], q[1] - q[2] * 1.5], [q[0] + q[2], q[1]], [q[0], q[1] + q[2] * 1.5], [q[0] - q[2], q[1]]], '#ffd878', { table: .3 }); K.spark(42, 24, 10, '#ffffff'); K.spark(76, 72, 5, '#ffe8ff');
});

// ===== 3. 煉器材料 =====
// 洗煉砂: star sand running from a tipped jar
def('mt_sand', (g, K) => {
  K.shadow(50, 87, 44, 7); const c = '#6c94b4';
  K.solid(K.blob([[8, 84], [22, 72], [38, 58], [50, 54], [64, 64], [80, 76], [92, 85], [70, 91], [30, 91]]), c, { bevel: 8, hi: '#dff0f4' }); K.clip(K.P('M6 92 L20 72 L40 56 L52 54 L70 66 L94 86 L94 92Z'), () => { for (let i = 0; i < 130; i++) { const t = K.R(), s = K.rr(.8, 2); g.fillStyle = t > .8 ? '#ffe49a' : t > .5 ? '#f4fcff' : t > .25 ? '#3a5674' : '#9a7cc0'; g.fillRect(K.rr(8, 92), 92 - Math.abs(K.R() - K.R()) * 38, s, s); } });
  K.solid(K.P('M42 22 L48 28 Q46 44 48 64 L42 64 Q40 44 42 22Z'), '#c4e0ec', { bevel: 1, line: 0 });
  K.at(69, 28, -66, 1, () => { K.lathe(0, [[-28, 12], [-24, 13], [-20, 8], [-12, 17], [4, 20], [16, 16], [22, 11]], '#a05430', { gloss: .6, in() { K.fill(K.P('M-24 -8 L24 -8 L24 -2 L-24 -2Z'), '#d8b070'); K.fill(K.P('M-24 0 L24 0 L24 2 L-24 2Z'), '#d8b070'); } }); K.solid(K.ell(0, -28, 12, 4), '#4a2418', { bevel: 1 }); K.fill(K.ell(-2, -28, 7, 2.4), '#cfe4ec'); });
  K.spark(36, 72, 6, '#fff4c8'); K.spark(66, 80, 5, '#e8f4ff'); K.spark(48, 48, 4, '#ffffff');
});
// 器靈石: stone lantern-egg with a waking spirit inside
def('mt_spirit', (g, K) => {
  K.shadow(50, 91, 26, 6); K.glow(50, 50, 46, '#7ff0e0', .55); const c = '#8a8fa8';
  const e = K.blob([[50, 6], [70, 20], [81, 48], [74, 76], [50, 90], [26, 76], [19, 48], [30, 20]]); K.solid(e, c, { mat: 'stone', bevel: 11, gloss: .5 });
  const w = K.P('M50 24 C68 34 70 58 50 76 C30 58 32 34 50 24Z'); K.fill(w, K.rad(50, 54, 32, 0, '#f4fff8', .3, '#7cecd8', .7, '#1c7c84', 1, '#0c3444')); K.clip(w, () => { K.flame(50, 72, 26, 40, '#9ffce8', { cool: 1, lean: 5 }); for (const x of [45, 54]) { K.fill(K.ell(x, 56, 1.9, 2.8), '#124a54'); } }); K.line(w, '#5a3c14', 4.4); K.line(w, '#e8bc58', 2.6);
  for (const s of [-1, 1]) { K.line(K.P(`M${50 + s * 24} 30 Q${50 + s * 32} 48 ${50 + s * 23} 70`), '#4a4a60', 2); K.line(K.P(`M${50 + s * 25} 38 L${50 + s * 20} 44 M${50 + s * 28} 52 L${50 + s * 21} 54`), '#e8bc58', 1.4); } K.ball(50, 18, 3.4, GOLD, { gloss: .9 }); K.ball(50, 82, 3, GOLD, { gloss: .9 }); K.motes(6, '#a8fff0', 12, 10, 88, 40);
});
// 器魂: ghost of a broken sword, dissolving into light
def('mt_soul', (g, K) => {
  K.shadow(); K.glow(46, 52, 50, '#6cc0ff', .55); const c = '#8cc8f0';
  K.smoke([[28, 82], [12, 78], [8, 60], [20, 46], [38, 42]], 12, '#8cd0ff', .3, true); K.smoke([[34, 78], [54, 92], [76, 84], [80, 66], [66, 54]], 12, '#a8b0ff', .3, true);
  K.at(48, 54, 34, 1, () => { K.solid(K.P('M-7 12 L-7 -26 L-2 -31 L1 -24 L7 -32 L7 12Z'), c, { bevel: 2, hi: '#f4fcff', lo: '#4a88c8' }); K.line(K.P('M0 -24 L0 12'), '#ffffff', 1.4); K.solid(K.P('M-6 -34 L-1 -40 L4 -35 L6 -48 L0 -58 L-6 -48Z'), K.lit(c, .3), { bevel: 2 }); K.solid(K.P('M-17 10 C-10 14 -6 12 0 12 C6 12 10 14 17 10 L15 20 L0 18 L-15 20Z'), '#5f9cd8', { bevel: 3 }); K.tube([[0, 18], [0, 36]], 7, 6, '#4a80c0', { n: 4 }); for (const y of [22, 27, 32]) K.line(seg([[-3.4, y], [3.4, y + 2]]), '#d8f0ff', 1.2); K.ball(0, 40, 5, '#8cc8f0', { gloss: 1 }); });
  K.motes(12, '#c0ecff', 50, 6, 92, 44); K.spark(74, 20, 7, '#e8f8ff'); K.spark(45, 48, 9, '#f0fcff');
});
// 靈土花肥: clay pot of dark earth, petals mixed in, a shoot already up
def('fert_spirit', (g, K) => {
  K.shadow(50, 91, 32, 6); K.glow(50, 28, 28, '#b0f080', .4);
  K.lathe(50, [[48, 35], [54, 35], [56, 30], [72, 27], [88, 20]], '#b8683c', { hard: 1, sq: .2, in() { K.line(K.P('M14 64 Q50 76 86 64'), '#e8c088', 2); K.line(K.P('M16 70 Q50 82 84 70'), '#7a3c20', 1.6); } });
  K.solid(K.blob([[17, 48], [28, 38], [42, 32], [58, 31], [73, 38], [83, 48], [68, 55], [50, 57], [32, 55]]), '#4c3428', { bevel: 7 }); for (let i = 0; i < 26; i++) K.fill(K.ell(K.rr(24, 76), K.rr(38, 53), K.rr(1, 2.6), K.rr(.8, 1.8)), i % 3 ? '#2c1c18' : '#8a6448');
  for (const q of [[30, 46, -50, '#f08ca4'], [66, 48, 60, '#f4b04c'], [44, 52, 100, '#f8d0dc'], [74, 44, 20, '#f08ca4'], [36, 40, 30, '#f4d878']]) K.leaf(q[0], q[1], q[2], 11, 7, q[3], { prof: 'petal', vein: 0 });
  K.tube([[50, 42], [49, 30], [52, 18]], 4, 3, '#7ab04a'); K.leaf(51, 22, -62, 25, 13, '#74b848', { prof: 'ovate', bend: -26 }); K.leaf(51, 20, 50, 27, 14, '#84c850', { prof: 'ovate', bend: 30 }); K.motes(6, '#d8ff9c', 22, 6, 80, 30);
});
// 穿靈鑽: bone awl with a spiral iron bit;  天工鑽: jade and gold gear drill
const bit = (K, y0, y1, w, c) => { const g = K.g, p = K.P(`M${-w} ${y0} L${-w * .75} ${y0 + (y1 - y0) * .6} L0 ${y1} L${w * .75} ${y0 + (y1 - y0) * .6} L${w} ${y0}Z`); K.solid(p, c, { mat: 'metal', bevel: 2 }); K.clip(p, () => { for (let y = y0 - 4; y < y1; y += w * 1.05) { K.line(K.P(`M${-w - 1} ${y} Q0 ${y + w * 1.3} ${w + 1} ${y - w * .3}`), K.al(K.shade(c, .75), .8), w * .3); K.line(K.P(`M${-w - 1} ${y - w * .32} Q0 ${y + w} ${w + 1} ${y - w * .62}`), K.al('#ffffff', .75), w * .14); } }); };
def('yh_drill', (g, K) => {
  K.shadow(48, 90, 32, 6, .4); K.glow(24, 80, 22, '#ffb878', .4);
  K.at(52, 46, 40, 1, () => { bit(K, 0, 52, 6.5, '#9aa4b0'); K.solid(K.P('M-9 -4 L9 -4 L8 6 L-8 6Z'), BRASS, { mat: 'metal', bevel: 2 }); K.solid(K.P('M-7 -4 C-12 -14 -6 -20 -8 -30 C-18 -30 -20 -44 -10 -46 C-4 -47 -2 -42 0 -41 C2 -42 4 -47 10 -46 C20 -44 18 -30 8 -30 C6 -20 12 -14 7 -4Z'), '#e4d6b4', { bevel: 6, gloss: .3 }); K.line(K.P('M-2 -36 L1 -28 L-1 -20'), K.al('#7a5c38', .7), 1); K.rope([[-8, -12], [0, -9], [8, -12]], 3, RED); K.rope([[-7, -17], [0, -14], [7, -17]], 3, RED); });
  K.spark(18, 86, 7, '#ffe0b0');
});
def('yh_drill2', (g, K) => {
  K.shadow(50, 95, 20, 4, .4); K.glow(50, 60, 46, '#ffd870', .5);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .39; K.at(50 + Math.cos(a) * 21, 26 + Math.sin(a) * 21, a / RAD + 90, 1, () => K.solid(K.P('M-4 3 L-3 -5 L3 -5 L4 3Z'), GOLD, { mat: 'metal', bevel: 1 })); } K.ring(50, 26, 17, 17, 0, 7, GOLD); K.ball(50, 26, 12, '#3cb898', { gloss: 1, sss: '#d8fff0', in() { spiral(K, 50, 26, 11, 1.8, K.al('#e8fff4', .6), 1.4, 1, 1); } });
  K.at(50, 58, 0, 1, () => { bit(K, -4, 38, 13, '#7c8ca4'); }); K.solid(K.P('M12 46 C24 38 38 46 50 46 C62 46 76 38 88 46 C84 58 68 55 62 58 L38 58 C32 55 16 58 12 46Z'), '#d89c30', { mat: 'metal', bevel: 4 }); K.ball(50, 52, 4.4, '#3cb898', { gloss: 1 }); for (const x of [13, 87]) K.ball(x, 46, 4.8, '#d84a30', { gloss: 1 });
  K.front(() => { K.beam(K.P('M50 90 L50 98'), '#fff0b0', 1.2); }); K.spark(50, 95, 9, '#fff8d8'); K.spark(45, 20, 6);
});

// ===== 4. 五行與異屬精魄：one spirit held in a turning ring, ten bodies =====
const essence = (g, K, o) => { const c = o.c; K.shadow(50, 93, 22, 4, .35); K.glow(50, 48, 48, o.gl || c, .6); K.ring(50, 66, 39, 12, o.tilt || -8, 2.6, o.rc || GOLD, 'back'); o.body(g, K, c); K.ring(50, 66, 39, 12, o.tilt || -8, 2.6, o.rc || GOLD, 'front'); K.motes(7, K.lit(c, .4), 12, 10, 88, 88); };
const jp = (id, c, body, x) => def('mt_jp_' + id, essence, Object.assign({ c, body }, x));
jp('metal', '#e0c88c', (g, K, c) => { // three blades round a core
  for (const a of [-120, 120, 0]) K.at(50, 50, a, 1, () => { K.solid(K.P('M0 -44 C10 -32 13 -18 7 -4 L0 -8Z'), '#b88434', { bevel: 2 }); K.solid(K.P('M0 -44 C-6 -30 -10 -18 -7 -4 L0 -8Z'), '#f4ecd0', { mat: 'metal', bevel: 2 }); }); K.ball(50, 50, 11, '#f4e4b0', { gloss: 1, sss: '#ffffff' }); K.spark(50, 14, 8, '#fff8e0');
}, { gl: '#fff0b8' });
jp('wood', '#58b45c', (g, K, c) => { // curled shoot
  K.tube([[50, 86], [38, 70], [40, 50], [56, 42], [66, 30], [56, 18], [44, 22], [46, 32], [54, 31]], 12, 4, c, { n: 34 }); K.leaf(42, 62, -58, 32, 17, '#74cc64', { prof: 'ovate', bend: -20 }); K.leaf(60, 38, 82, 34, 17, '#66c060', { prof: 'ovate', bend: 28 }); K.leaf(42, 74, 70, 30, 15, '#4ca454', { prof: 'ovate', bend: -20 }); K.ball(51, 28, 5, '#e8ffb0', { gloss: 1 });
}, { rc: '#b0dc88' });
jp('water', '#3a9ce0', (g, K, c) => { // big drop with a wave inside
  const p = K.P('M50 6 C56 24 78 40 78 60 C78 78 66 88 50 88 C34 88 22 78 22 60 C22 40 44 24 50 6Z'); K.solid(p, c, { bevel: 9, gloss: .9, hi: '#c8f0ff', in() { K.fill(K.P('M20 62 C30 50 40 52 46 60 C52 68 60 68 66 60 C60 60 56 56 60 50 C68 44 80 50 82 62 L82 92 L20 92Z'), '#1c64b4'); K.line(K.P('M20 62 C30 50 40 52 46 60 C52 68 60 68 66 60 C60 60 56 56 60 50 C68 44 80 50 82 62'), '#e8fbff', 2.2); K.line(K.P('M24 74 C34 66 44 72 52 76 C60 78 68 76 76 70'), K.al('#a8e0ff', .8), 1.6); } }); K.spark(40, 40, 7);
}, { rc: '#a8dcf4' });
jp('fire', '#f0601e', (g, K, c) => { K.flame(33, 74, 22, 36, '#d8401c', { lean: -7 }); K.flame(68, 74, 22, 40, '#d8401c', { lean: 8 }); K.flame(50, 86, 46, 80, c, { lean: 3 }); K.ball(50, 68, 8, '#fff0a8', { gloss: .8, line: 0 }); }, { gl: '#ff8a3c' });
jp('earth', '#b88448', (g, K, c) => { // stacked boulders with a gold seam
  crag(K, [[20, 76], [28, 60], [50, 56], [74, 60], [82, 76], [66, 89], [34, 89]], '#8a6238', { bevel: 4 }); crag(K, [[28, 56], [34, 40], [54, 36], [70, 42], [73, 56], [58, 64], [38, 64]], c, { bevel: 4 }); crag(K, [[37, 34], [42, 18], [54, 13], [64, 22], [63, 34], [50, 41]], '#d0a060', { bevel: 3 }); for (const d of ['M38 18 L46 24 L44 32', 'M40 50 L52 48 L58 56', 'M36 74 L50 70 L56 78 L68 76']) K.beam(K.P(d), '#ffd860', 1);
}, { gl: '#e8b860' });
jp('ice', '#8fdcf4', (g, K, c) => { // six-armed crystal
  for (let i = 0; i < 6; i++) { const a = [180, 120, -120, 60, -60, 0][i]; const s = Math.sin(a * RAD), k = Math.cos(a * RAD), x = 50 + s * 6, y = 48 - k * 6; shard(K, x, y, a, 36, 5.5, c, { sh: .68, base: '#c8f4ff' }); for (const e of [-52, 52]) { const X = 50 + s * 24, Y = 48 - k * 24, b = (a + e) * RAD; K.line(seg([[X, Y], [X + Math.sin(b) * 12, Y - Math.cos(b) * 12]]), '#3c7ca8', 4); K.line(seg([[X, Y], [X + Math.sin(b) * 12, Y - Math.cos(b) * 12]]), '#d8f8ff', 2.2); } } K.gem([[50, 37], [60, 42], [60, 54], [50, 59], [40, 54], [40, 42]], '#c4f0ff', { table: .5 }); K.spark(46, 42, 9);
}, { rc: '#d8f0fc' });
jp('lightning', '#a070f0', (g, K, c) => { // solid zigzag of storm crystal
  K.solid(K.P('M60 4 L26 50 L44 52 L32 92 L76 40 L56 39 L72 8Z'), c, { bevel: 5, hi: '#fff0ff', lo: '#4a28a8', gloss: .5 }); K.line(K.P('M62 10 L36 46 L52 47 L42 76'), '#ffffff', 1.8); K.front(() => { K.bolt(26, 22, 12, 44, '#c8a8ff', 1, 3); K.bolt(74, 54, 88, 78, '#c8a8ff', 1, 3); K.bolt(78, 20, 92, 34, '#c8a8ff', .8, 2); });
}, { gl: '#b088ff', rc: '#e0c0ff' });
jp('wind', '#88d8c4', (g, K, c) => { // whirl
  [[50, 20, 33, 9, 9], [47, 38, 27, 8, 8], [52, 54, 20, 6.4, 7], [48, 68, 13.5, 5, 6], [50, 81, 7.5, 3.6, 5]].reverse().forEach((q, i) => { K.solid(K.P(`M${q[0] - q[2]} ${q[1] - 2} C${q[0] - q[2]} ${q[1] + q[3] * 1.9} ${q[0] + q[2] * .8} ${q[1] + q[3] * 2} ${q[0] + q[2] + 6} ${q[1] - q[3] * .8} C${q[0] + q[2] * .7} ${q[1] + q[3] * .5} ${q[0] - q[2] * .6} ${q[1] + q[3] * .7} ${q[0] - q[2]} ${q[1] - 2}Z`), i % 2 ? c : K.lit(c, .25), { bevel: 3, hi: '#ffffff' }); K.line(K.P(`M${q[0] - q[2]} ${q[1] - 2} C${q[0] - q[2] * .8} ${q[1] - q[3] * 1.1} ${q[0] + q[2] * .5} ${q[1] - q[3] * 1.1} ${q[0] + q[2] * .7} ${q[1] - q[3] * .2}`), K.lit(c, .6), 2.6); });
  K.leaf(18, 50, -40, 13, 7, '#a8d86c'); K.leaf(82, 52, 50, 13, 7, '#a8d86c');
}, { rc: '#c8ece0' });
jp('poison_yin', '#7c9a34', (g, K, c) => { // hooked tail of a venom scorpion, dripping
  const L = [[37, 84, 13], [28, 70, 12.4], [25, 54, 11.6], [30, 38, 10.6], [42, 25, 9.6], [57, 21, 8.6], [69, 28, 7.8]]; L.forEach((q, i) => { K.ball(q[0], q[1], q[2], i % 2 ? c : K.shade(c, .18), { gloss: .75, sss: '#c8f060' }); });
  K.ball(75, 39, 10, '#6a3c8c', { gloss: 1, sss: '#e080ff' }); K.solid(K.P('M66 43 C72 50 74 58 68 70 C78 64 86 54 84 42Z'), '#3a2050', { bevel: 3, hi: '#c890f0', gloss: .6 }); K.solid(K.P('M67 73 C69 77 72 79 72 82 C72 88 63 88 63 82 C63 79 66 77 67 73Z'), '#b8f040', { bevel: 2, gloss: .9 });
  for (const q of [[55, 50, 4.5], [47, 60, 3], [57, 64, 2.4]]) K.ball(q[0], q[1], q[2], '#b0dc48', { gloss: 1 });
}, { gl: '#a0d040', rc: '#a884c8' });
jp('holy_zen', '#fff0c0', (g, K, c) => { // seated light on a white lotus
  K.back(() => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.fillStyle = K.al('#ffe8a0', .35); g.beginPath(); g.moveTo(50, 34); g.arc(50, 34, i % 2 ? 40 : 32, a, a + .17); g.fill(); } }); K.ring(50, 34, 23, 23, 0, 3, '#f0c050'); K.lotus(50, 74, 34, '#fff4e4', { tip: '#ffc8b0', heart: () => { K.ball(50, 36, 15, '#ffe9a0', { gloss: 1, sss: '#ffffff' }); } }); K.spark(46, 30, 10, '#fffbe8');
}, { gl: '#ffe8a0' });
// 紫霄神雷精魄: ball of thunder over a storm cloud
def('tr_47', (g, K) => {
  K.shadow(50, 95, 26, 4, .35); K.glow(50, 36, 52, '#a060ff', .8); const c = '#6c30d8';
  K.ball(50, 36, 27, c, { gloss: .5, sss: '#e8c8ff', in() { K.soft(50, 36, 20, '#f0d8ff', .8); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .4; K.bolt(50, 36, 50 + Math.cos(a) * 28, 36 + Math.sin(a) * 28, '#d8b8ff', 1.2, 5); } } });
  K.cloud(50, 78, 84, '#5c4c88'); K.cloud(24, 88, 34, '#6c5c9c'); K.cloud(78, 89, 30, '#54447c');
  K.front(() => { for (const b of [[30, 18, 12, 6], [70, 17, 90, 5], [77, 34, 97, 30], [23, 36, 3, 32]]) K.bolt(...b, '#c49cff', 1.1, 3); K.bolt(46, 70, 40, 98, '#c49cff', 1.6, 5); K.bolt(62, 72, 66, 94, '#c49cff', 1, 4); }); K.spark(47, 33, 14, '#f8f0ff');
});

// ===== 5. 火種、冰、靈液 =====
// 地肺地火火種: ember seed kept in an iron fire-pot
def('tr_45', (g, K) => {
  K.shadow(50, 91, 32, 6); K.glow(50, 40, 44, '#ff5a20', .6); K.flame(38, 52, 22, 34, '#c8301a', { lean: -6 }); K.flame(63, 52, 22, 30, '#c8301a', { lean: 6 }); K.flame(50, 54, 30, 50, '#f0581c');
  K.lathe(50, [[48, 32], [53, 34], [58, 31], [74, 28], [84, 17]], '#4a4248', { mat: 'metal', in() { for (const x of [28, 42, 58, 72]) K.fill(K.ell(x, 68 + Math.abs(x - 50) * -.1, 5, 8), K.rad(x, 68, 9, 0, '#fff0a0', .5, '#ff8a20', 1, '#a02c10')); } }); for (const x of [30, 70]) K.solid(K.P(`M${x - 5} 80 L${x + 5} 80 L${x + (x < 50 ? 0 : 4)} 92 L${x - (x < 50 ? 4 : 0)} 92Z`), '#3c363c', { mat: 'metal', bevel: 2 });
  for (const s of [-1, 1]) K.ring(50 + s * 35, 60, 5, 7, 0, 3, '#6a5c58'); K.solid(K.P('M50 26 C58 34 62 40 58 47 C54 53 46 53 42 47 C38 40 42 34 50 26Z'), '#ffd048', { hi: '#fffbe0', lo: '#f08020', bevel: 4 }); K.motes(8, '#ffb050', 18, 4, 82, 30);
});
// 地心金焰: golden flame on split basalt columns
def('mj_corefire', (g, K) => {
  K.shadow(50, 90, 40, 7); K.glow(50, 40, 50, '#ffd040', .75);
  K.flame(31, 72, 24, 44, '#e89018', { lean: -8 }); K.flame(70, 72, 24, 48, '#e89018', { lean: 8 }); K.flame(50, 78, 42, 74, '#f8b01c', { lean: -2 }); K.lotus(50, 66, 16, '#fff0a0', { tip: '#ffb020' });
  crag(K, [[8, 84], [14, 58], [26, 56], [34, 72], [38, 90], [18, 91]], '#4a3a38', { bevel: 3 }); crag(K, [[92, 84], [87, 56], [75, 54], [66, 72], [62, 90], [82, 91]], '#443434', { bevel: 3 }); crag(K, [[32, 91], [34, 76], [50, 71], [66, 77], [68, 91], [50, 95]], '#564440', { bevel: 3 }); for (const d of ['M14 66 L24 74 L22 86', 'M86 62 L76 72 L80 84', 'M40 80 L50 86 L60 80', 'M50 86 L49 93']) K.beam(K.P(d), '#ffb428', 1.2); K.spark(50, 24, 8, '#fff8c8');
});
// 太陰月魄冰: a crescent moon of ice
def('mj_moonice', (g, K) => {
  K.shadow(50, 92, 28, 5, .4); K.glow(56, 46, 48, '#b8d4ff', .6); const c = '#9cc4ec';
  const O = [[62, 6], [38, 10], [19, 26], [12, 49], [19, 71], [37, 87], [62, 90], [84, 78]], N = [[84, 78], [66, 74], [50, 65], [43, 49], [46, 30], [62, 6]], p = K.poly(O.concat(N.slice(1, 5))); K.fill(p, c);
  const M = [[62, 6], [41, 18], [30, 34], [27, 49], [32, 64], [46, 76], [64, 82], [84, 78]]; for (let i = 0; i < 7; i++) { const a = O[i], b = O[i + 1], d = M[i + 1], e = M[i], v = .75 - i * .17 + (i % 2 ? .12 : -.06), f = K.poly([a, b, d, e]); K.fill(f, v > 0 ? K.lit(c, Math.min(.85, v)) : K.shade(c, -v)); K.line(f, K.al('#ffffff', .6), .8); }
  const I2 = [[62, 6], [46, 30], [44.5, 40], [43, 49], [50, 65], [58, 70], [66, 74], [84, 78]]; for (let i = 0; i < 7; i++) { const v = -.35 + (i % 2 ? .14 : 0) + i * .07, f = K.poly([M[i], M[i + 1], I2[i + 1], I2[i]]); K.fill(f, v > 0 ? K.lit(c, v) : K.shade(c, -v)); K.line(f, K.al('#ffffff', .5), .7); } K.line(p, K.al('#1c2c50', .7), 1.2);
  K.ball(66, 44, 10, '#eef4ff', { gloss: 1, sss: '#ffffff', in() { K.soft(70, 48, 6, '#9ab0d8', .7); K.soft(62, 40, 3, '#9ab0d8', .5); } }); shard(K, 30, 88, -18, 20, 4, '#b8dcf8'); shard(K, 58, 92, 14, 18, 4, '#a8d0f0'); shard(K, 44, 92, 0, 14, 3.4, '#c8e8ff'); K.spark(30, 28, 9); K.spark(84, 20, 5, '#e8f0ff');
});
// 寒淵冰髓: hollow icicle, its marrow glowing blue
def('mj_coldmarrow', (g, K) => {
  K.shadow(50, 91, 28, 6); K.glow(50, 50, 48, '#40a0ff', .55); shard(K, 28, 84, -24, 46, 7, '#9cd4f0', { base: '#d8f4ff' }); shard(K, 74, 84, 26, 42, 7, '#88c4e8', { base: '#d8f4ff' });
  const p = K.poly([[34, 26], [50, 3], [56, 4], [69, 27], [66, 54], [72, 80], [56, 92], [38, 90], [29, 78], [36, 52]]); K.solid(p, '#b8e0f4', { bevel: 5, hi: '#ffffff', lo: '#5a94c4', in() { for (const q of [['M34 26 L45 32 L44 58 L29 78 M45 32 L50 3', .55], ['M60 32 L69 27 M60 32 L55 4', .5], ['M60 60 L72 80', .5]]) K.line(K.P(q[0]), K.al('#ffffff', q[1]), 1); } });
  const m = K.blob([[48, 30], [57, 29], [59, 44], [57, 56], [62, 74], [52, 83], [40, 76], [45, 56], [44, 42]]); K.fill(m, K.lin(44, 24, 58, 84, 0, '#7ce4ff', .4, '#1c78e0', 1, '#142c90')); K.clip(m, () => { K.soft(48, 40, 11, '#e8ffff', .9); K.soft(54, 72, 11, '#58d8ff', .8); K.line(K.P('M50 26 C44 44 60 54 50 80'), K.al('#d8fcff', .8), 1.6); }); K.line(m, K.al('#f0ffff', .9), 1.3);
  shard(K, 40, 92, -14, 26, 6, '#c4ecff', { base: '#e8faff' }); shard(K, 62, 93, 12, 22, 5.5, '#a8dcf4', { base: '#e8faff' }); K.motes(6, '#d8f8ff', 14, 10, 86, 60); K.spark(40, 34, 8);
});
// 玄玉石乳: black jade hollow brimming with white milk
def('mj_jademilk', (g, K) => {
  K.shadow(50, 89, 44, 7); K.glow(50, 38, 42, '#e8fff0', .6);
  shard(K, 24, 42, -24, 34, 7, '#4cae90', { glow: '#c8ffe8' }); shard(K, 40, 34, -6, 30, 6.5, '#5cc0a0', { glow: '#c8ffe8' }); shard(K, 78, 42, 22, 32, 7, '#3c9a80', { glow: '#c8ffe8' });
  crag(K, [[6, 62], [14, 44], [30, 36], [54, 33], [78, 38], [94, 54], [90, 74], [70, 88], [34, 90], [13, 80]], '#28504c', { bevel: 7, ty: -10 }); K.clip(K.P('M6 62 L14 44 L30 36 L54 33 L78 38 L94 54 L90 74 L70 88 L34 90 L13 80Z'), () => { K.soft(26, 76, 18, '#5cc0a0', .6); K.soft(76, 76, 16, '#5cc0a0', .45); for (const d of ['M10 74 Q30 68 42 86', 'M66 88 Q72 74 90 70']) K.line(K.P(d), K.al('#a8f0d0', .65), 1.4); });
  K.solid(K.ell(50, 54, 33, 12.5), '#12302c', { bevel: 2 }); K.solid(K.ell(50, 56, 29, 9.6), '#eef4e8', { bevel: 3, hi: '#ffffff', lo: '#9cc4b4' }); for (const k of [19, 11, 4]) K.line(K.ell(50, 56, k, k * .33), K.al('#6ca08c', .75), 1.1); drop(K, 50, 38, 5, '#ffffff'); K.spark(36, 53, 7); K.motes(6, '#d8fff0', 20, 6, 84, 40);
});
// 玄陰真水靈液: dark flask, moon on the water
def('tr_46', (g, K) => {
  K.shadow(50, 91, 28, 6); K.glow(50, 56, 44, '#5078e0', .5);
  const p = K.P('M43 26 L43 36 C28 44 16 58 22 76 C26 88 38 91 50 91 C62 91 74 88 78 76 C84 58 72 44 57 36 L57 26Z'); K.glass(p, '#1c3a8c', 52, { in() { K.soft(48, 70, 16, '#a8c8ff', .8); K.fill(K.P('M54 60 C44 60 38 68 42 76 C46 83 56 83 60 77 C52 78 47 73 49 67 C50 64 52 61 54 60Z'), '#f4f8ff'); for (const y of [82, 86]) K.line(K.P(`M34 ${y} Q50 ${y + 3} 66 ${y}`), K.al('#a8c8ff', .6), 1); } });
  K.solid(K.P('M39 22 L61 22 L60 32 L40 32Z'), '#a8b4c8', { mat: 'metal', bevel: 2 }); K.gem([[42, 22], [40, 14], [50, 5], [60, 14], [58, 22]], '#5c78d0', { table: .4 }); K.rope([[40, 34], [50, 37], [60, 34]], 2.6, '#c8d0e0'); K.tube([[60, 34], [70, 38], [74, 46]], 2, 1.4, '#c8d0e0'); K.gem([[74, 46], [78, 53], [74, 60], [70, 53]], '#a8c0f0', { table: .3 }); K.motes(5, '#b8ccff', 14, 16, 88, 40);
});
// 萬年鐘乳靈乳液: jade jar beneath, cream welling over its lip
def('tr_50', (g, K) => {                                               // 鐘乳倒懸，石筍承之，乳液匯成小池
  K.shadow(50, 92, 42, 6); K.glow(50, 52, 44, '#fff4d8', .6); const r = '#c4a47c', st = (x, y, w) => { K.solid(K.P(`M${x - w} 4 L${x + w} 4 C${x + w * .9} ${y * .4} ${x + 3} ${y * .62} ${x + 1} ${y} L${x - 1} ${y} C${x - 3} ${y * .62} ${x - w * .9} ${y * .4} ${x - w} 4Z`), r, { bevel: w * .4, hi: '#fff4dc' }); for (const k of [.3, .5]) K.line(K.P(`M${x - w * (1 - k)} ${y * k + 4} Q${x} ${y * k + 8} ${x + w * (1 - k)} ${y * k + 4}`), K.al('#7a5a3c', .5), 1); };
  st(20, 34, 10); st(80, 38, 11); st(36, 26, 8); st(66, 24, 8); st(51, 50, 14); K.solid(K.P('M4 2 L96 2 L93 11 L78 14 L62 11 L44 15 L26 11 L9 14Z'), '#8c7458', { mat: 'stone', bevel: 4 });
  K.solid(K.P('M6 80 L20 70 L50 66 L80 70 L94 80 L84 91 L56 95 L22 92Z'), '#7c6a58', { mat: 'stone', bevel: 6 }); K.solid(K.ell(50, 79, 35, 9), '#f2ead0', { bevel: 2, hi: '#ffffff', lo: '#d8c8a0', gloss: .5 });
  K.solid(K.P('M36 80 C42 74 45 70 48 63 C50 61 52 61 54 63 C57 71 60 75 65 80 Q50 86 36 80Z'), '#f8f0dc', { bevel: 4, gloss: .7, line: .6 }); for (const k of [22, 29]) K.line(K.ell(50, 80, k, k * .25), K.al('#b89868', .6), 1); drop(K, 51, 58, 3, '#ffffff'); K.spark(51, 56, 8, '#fff8e0'); K.motes(5, '#fff4d0', 16, 44, 84, 74);
});
// 九幽冥河鬼水: black urn, ghost faces in the vapour
def('tr_53', (g, K) => {                                               // 幽瓶傾出沉黑冥水，水上三點磷火
  K.shadow(48, 93, 40, 5); K.glow(66, 40, 42, '#48e0a0', .45);
  K.solid(K.P('M54 46 C64 46 68 56 66 68 C74 74 92 76 94 84 C90 94 26 96 14 88 C12 80 34 78 46 76 C52 68 52 58 48 52Z'), '#16302e', { bevel: 6, gloss: .3, hi: '#4c9a84', lo: '#0a1014' }); K.line(K.P('M58 51 C62 58 60 68 62 76'), '#8cf0c8', 1.7); for (const d of ['M24 87 Q42 81 60 85 T88 84', 'M36 91 Q54 87 72 90']) K.line(K.P(d), K.al('#7cecc0', .75), 1.3);
  K.at(32, 42, 52, 1, () => { K.lathe(0, [[-26, 11], [-22, 14], [-18, 10], [-10, 20], [4, 25], [18, 18], [24, 13]], '#3c3848', { gloss: .8, in() { K.line(K.P('M-26 -4 Q0 6 26 -4 M-26 2 Q0 12 26 2'), '#a89858', 1.6); } }); K.solid(K.ell(0, -26, 11, 3.4), '#0c1c1c', { hi: '#2c6c5c', bevel: 1 }); });
  K.rope([[27, 57], [40, 47], [50, 30]], 2.2, '#8c2c28');
  for (const q of [[74, 58, 15, 30, 3], [88, 40, 10, 21, -3], [66, 27, 9, 20, 2]]) { K.back(() => K.soft(q[0], q[1] - 10, 18, '#50e8a8', .5)); K.flame(q[0], q[1], q[2], q[3], '#3cc48c', { cool: 1, lean: q[4] }); }
  K.motes(6, '#9cffd0', 54, 8, 94, 70);
});
// 竹靈髓: broken bamboo cup with glowing green marrow
def('zlMarrow', (g, K) => {                                            // 剖開的老竹節，內藏碧膏
  K.shadow(50, 86, 40, 6); K.glow(48, 48, 44, '#90f070', .5); const c = '#6f9a40';
  K.at(50, 52, -24, 1, () => {
    K.solid(K.P('M-42 -14 L42 -14 C47 -6 47 12 40 20 C20 27 -22 27 -40 20 C-47 12 -47 -6 -42 -14Z'), c, { bevel: 8 }); for (const x of [-26, 24]) { K.solid(K.P(`M${x - 3} -14 L${x + 3} -14 C${x + 6} 0 ${x + 5} 14 ${x + 1} 25 L${x - 4} 25 C${x} 14 ${x} 0 ${x - 3} -14Z`), K.lit(c, .25), { bevel: 1.5 }); }
    K.solid(K.ell(0, -14, 43, 11), '#e4dca0', { bevel: 2, hi: '#fff8d0' }); K.solid(K.ell(0, -13, 37, 8), '#3c6428', { bevel: 1 });
    K.solid(K.blob([[-35, -13], [-26, -20], [-14, -17], [-4, -23], [8, -18], [20, -21], [34, -13], [20, -6], [0, -5], [-20, -6]]), '#8ce850', { bevel: 5, gloss: .9, hi: '#f8ffd8', lo: '#3c9a2c' }); K.soft(-6, -12, 16, '#f0ffb0', .6, .5);
    K.solid(K.P('M14 -7 C18 -5 26 -6 29 -9 C30 0 27 4 27 12 C27 17 21 17 21 12 C21 4 19 -1 14 -7Z'), '#90e84c', { bevel: 2, gloss: .8 });
  });
  K.tube([[80, 30], [84, 20], [82, 10]], 3, 2, '#5c8438'); K.leaf(82, 14, 128, 20, 8, '#5c9a40', { bend: 24 }); K.leaf(82, 14, -62, 26, 8, '#6cac48', { bend: -24 }); drop(K, 78, 73, 3.6, '#90e84c'); K.motes(7, '#d0ff90', 16, 12, 78, 40); K.spark(38, 38, 8, '#f0ffd0');
});

// ===== 6. 皮、毛、骨、肉、絲 =====
// 青狐皮: whole pelt with mask, ears and white-tipped brush
def('foxPelt', (g, K) => {                                             // 掛起的整張狐皮：平攤的首、窄身、四足，大尾繞到一旁
  K.shadow(50, 94, 30, 4.5); const c = '#54788c'; K.ring(40, 5, 4, 4, 0, 2, '#b08a4c');
  const body = K.blob([[40, 8], [47, 24], [51, 34], [66, 32], [72, 38], [62, 46], [56, 52], [58, 68], [70, 78], [68, 87], [56, 82], [40, 78], [24, 82], [12, 87], [10, 78], [22, 68], [24, 52], [18, 46], [8, 38], [14, 32], [29, 34], [33, 24]]); K.fur(body, c, { n: 120, len: 4.5, dir: 180, bevel: 8 }); K.clip(body, () => { K.soft(40, 56, 8, '#1c3044', .7, 3); for (const q of [[13, 84], [67, 84], [12, 36], [68, 36]]) K.soft(q[0], q[1], 9, '#141e2a', .95); });
  for (const s of [-1, 1]) { K.solid(K.P(`M${40 + s * 3} 14 L${40 + s * 17} 3 L${40 + s * 15} 24Z`), '#3c5a6c', { bevel: 2 }); K.fill(K.P(`M${40 + s * 8} 13 L${40 + s * 15} 6.5 L${40 + s * 13.6} 20Z`), '#c0a298'); }
  K.fur(K.blob([[40, 11], [52, 16], [56, 25], [48, 34], [40, 48], [32, 34], [24, 25], [28, 16]]), K.lit(c, .16), { n: 70, len: 4, dir: 180, bevel: 5 }); for (const s of [-1, 1]) { K.fill(K.P(`M${40 + s * 15} 25 L${40 + s * 11} 33 L${40 + s * 3} 45 L${40 + s * 5} 34Z`), '#e4eae4'); K.line(K.P(`M${40 + s * 4.5} 28 L${40 + s * 9.5} 25.4`), '#1c2a38', 1.5); } K.ball(40, 47, 2.4, '#1c2030', { gloss: .5, line: 0 });
  const t = K.blob([[44, 74], [56, 82], [70, 78], [76, 64], [74, 48], [80, 30], [91, 40], [96, 58], [92, 78], [78, 92], [58, 95], [44, 88]]); K.fur(t, K.lit(c, .08), { n: 90, len: 7, dir: 15, bevel: 9 }); K.fur(K.blob([[73, 46], [76, 30], [85, 12], [93, 28], [95, 50], [85, 43]]), '#eef0ea', { n: 70, len: 7, dir: 5, bevel: 5 });
}, { fit: .95 });
// 山豬皮: rolled bristly hide tied with cord
def('boarHide', (g, K) => {
  K.shadow(50, 91, 42, 6); const c = '#5c4234', wd = '#9a6c40'; for (const x of [14, 86]) K.tube([[x, 6], [x + 1, 50], [x, 94]], 7, 7, wd, { n: 8 }); for (const y of [13, 86]) K.tube([[5, y], [50, y + 1], [95, y]], 7, 7, wd, { n: 8 });
  const p = K.blob([[28, 22], [38, 26], [50, 24], [62, 26], [73, 22], [77, 32], [72, 42], [74, 54], [71, 66], [77, 76], [70, 80], [58, 75], [50, 78], [42, 75], [30, 80], [23, 76], [29, 66], [26, 54], [28, 42], [23, 32]]);
  for (const q of [[28, 24, 14, 14], [73, 24, 86, 14], [76, 76, 86, 85], [25, 76, 14, 85], [27, 42, 15, 36], [27, 58, 15, 64], [73, 42, 86, 36], [73, 58, 86, 64], [42, 26, 38, 14], [58, 26, 63, 14], [42, 75, 38, 86], [58, 75, 63, 86]]) { K.line(seg([[q[0], q[1]], [q[2], q[3]]]), '#4a3020', 3); K.line(seg([[q[0], q[1]], [q[2], q[3]]]), '#e4cc9c', 1.7); K.ball(q[2], q[3], 2.6, '#dcc08c', { gloss: .2 }); }
  K.solid(p, '#cc9c74', { bevel: 2 }); K.at(50, 51, 0, .9, () => K.at(-50, -51, 0, 1, () => { K.fur(p, c, { n: 200, len: 7, dir: 180, bevel: 8 }); })); for (let i = 0; i < 34; i++) { const y = 28 + i * 1.35, s = i % 2 ? 1 : -1; K.line(K.P(`M50 ${y} Q${50 + s * 5} ${y - 1} ${50 + s * K.rr(7, 11)} ${y + K.rr(4, 9)}`), i % 3 ? '#1c1418' : '#a88468', 1.5); }
});
// 兔皮: small soft pelt, long ears
def('harePelt', (g, K) => {                                            // 捲起的兔皮，麻繩紮緊
  K.shadow(50, 86, 42, 6); const c = '#ac8860';
  K.at(50, 54, -14, 1, () => {
    K.fur(K.blob([[-30, 20], [-10, 24], [10, 22], [34, 26], [40, 34], [20, 33], [4, 38], [-14, 32], [-34, 33], [-40, 27]]), '#f0e4d0', { n: 80, len: 5, dir: 180, bevel: 4 });
    const b = K.blob([[-34, -24], [0, -26], [32, -24], [40, -14], [42, 4], [36, 20], [28, 26], [0, 27], [-34, 25], [-42, 12], [-43, -10]]); K.fur(b, c, { n: 230, len: 5.5, dir: 172, bevel: 12 }); K.clip(b, () => { K.soft(0, -18, 40, '#f0dcb8', .45, .24); K.soft(4, 20, 40, '#3c2820', .5, .3); });
    K.solid(K.ell(34, 0, 13, 25), '#ecdcc4', { bevel: 4 }); g.lineCap = 'round'; for (const w of [[3.6, '#b08c6c'], [1.6, '#7a5640']]) { g.strokeStyle = w[1]; g.lineWidth = w[0]; g.beginPath(); for (let i = 0; i <= 44; i++) { const a = i * .33, r = 1 - i / 48; const X = 34 + Math.cos(a) * 11.5 * r, Y = Math.sin(a) * 23 * r; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); }
    for (const x of [-20, 8]) { K.rope([[x, -26], [x + 5, 0], [x, 27]], 4, '#c89a50'); } K.ball(-16, -4, 4, '#c89a50', { gloss: .2 }); K.rope([[-16, -4], [-26, -12], [-30, -3], [-16, -4]], 2.6, '#c89a50'); K.rope([[-16, -4], [-6, -14], [-3, -5], [-16, -4]], 2.6, '#c89a50');
  });
  K.leaf(22, 42, -34, 30, 11, K.shade(c, .1), { prof: 'oval', vein: 0, bend: 24 }); K.leaf(22, 40, -33, 23, 5, '#dcaa98', { prof: 'oval', vein: 0, line: 0, bend: 24 }); K.leaf(30, 38, -4, 30, 11, c, { prof: 'oval', vein: 0, bend: 26 }); K.leaf(30.4, 36, -3, 23, 5, '#dcaa98', { prof: 'oval', vein: 0, line: 0, bend: 26 });
});
// 狼牙: pair of fangs on a cord
def('wolfFang', (g, K) => {
  K.shadow(48, 90, 30, 6); K.rope([[14, 10], [26, 24], [40, 27], [56, 27], [72, 22], [88, 8]], 3.4, '#8a4a34');
  const fang = (pts, w, d) => { K.tube(pts, w, 1.2, '#eadcba', { w: t => w * (t < .22 ? .84 + t * .8 : 1.02 - Math.pow((t - .22) / .78, 1.5) * .96), n: 26 }); const a = pts[0], b = pts[1]; K.line(seg(K.curve(pts, 14).slice(2, 11).map(q => [q[0] + w * .16, q[1] + 1])), K.al('#a07c50', .5), 1); K.solid(K.blob([[a[0] - w * .55, a[1] - 3], [a[0], a[1] - 7], [a[0] + w * .55, a[1] - 3], [a[0] + w * .52, a[1] + 7], [a[0], a[1] + 9], [a[0] - w * .52, a[1] + 7]]), BRASS, { mat: 'metal', bevel: 2 }); };
  fang([[60, 32], [68, 50], [66, 68], [52, 82]], 17); fang([[36, 34], [40, 54], [34, 74], [18, 90]], 21); K.ball(48, 27, 5, '#c8402c', { gloss: .9 }); K.ball(24, 22, 4, '#4a8c84', { gloss: .9 }); K.ball(73, 21, 4, '#4a8c84', { gloss: .9 });
});
// 虎骨: skull over crossed bones
def('tigerBone', (g, K) => {
  K.shadow(50, 91, 42, 6); K.bone(10, 86, 90, 56, 9, '#d8c69a'); K.bone(90, 86, 10, 56, 9, '#d8c69a'); const c = '#ecdfc0';
  K.solid(K.P('M34 64 L66 64 L60 88 C56 94 44 94 40 88Z'), K.shade(c, .3), { bevel: 4 }); K.fill(K.P('M38 66 L62 66 L58 82 L42 82Z'), '#2a1a1c'); for (const s of [-1, 1]) K.tube([[50 + s * 7, 90], [50 + s * 9, 82], [50 + s * 8, 73]], 0, 0, '#f0e4c8', { w: t => 5 * (1 - t) + .8 });
  K.solid(K.blob([[50, 8], [60, 10], [68, 20], [80, 24], [93, 34], [94, 46], [84, 56], [72, 58], [68, 70], [58, 76], [50, 74], [42, 76], [32, 70], [28, 58], [16, 56], [6, 46], [7, 34], [20, 24], [32, 20], [40, 10]]), c, { bevel: 8 });
  for (const s of [-1, 1]) { K.fill(K.blob([[50 + s * 12, 44], [50 + s * 14, 33], [50 + s * 24, 27], [50 + s * 31, 32], [50 + s * 28, 42], [50 + s * 19, 48]]), K.rad(50 + s * 20, 38, 12, 0, '#4a2c28', 1, '#181014')); K.fill(K.ell(50 + s * 35, 43, 4.4, 5.4, s * -20), '#3a2420'); K.line(K.P(`M${50 + s * 11} 30 Q${50 + s * 20} 20 ${50 + s * 32} 26`), K.al('#fffaf0', .9), 1.8); K.solid(K.blob([[50 + s * 2, 58], [50 + s * 12, 56], [50 + s * 18, 64], [50 + s * 14, 73], [50 + s * 4, 73]]), K.lit(c, .15), { bevel: 5, line: .5 }); for (const q of [[7, 65], [11, 63], [10, 68]]) K.fill(K.ell(50 + s * q[0], q[1], .9), '#8a6a40'); K.tube([[50 + s * 12, 68], [50 + s * 14.5, 80], [50 + s * 11, 93]], 0, 0, '#fffaec', { w: t => 9.5 * Math.pow(1 - t, .7) + .6 }); }
  K.fill(K.P('M42 47 Q50 43 58 47 L54 57 L50 60 L46 57Z'), '#24161a'); K.line(K.P('M50 10 L50 28 M46 34 L47 43 M54 34 L53 43'), K.al('#8a6a40', .6), 1.1); for (const x of [45, 48.4, 51.6, 55]) K.fill(K.P(`M${x - 1.6} 72 L${x + 1.6} 72 L${x} 77Z`), '#fffaec');
});
// 兔肉: dressed leg on a leaf
def('hareMeat', (g, K) => {
  K.shadow(50, 86, 42, 6); K.leaf(8, 84, 84, 86, 38, '#5f8c48', { prof: 'ovate', bend: -8, vein: 7 }); K.bone(68, 38, 88, 16, 7.5, '#f0e4cc');
  K.solid(K.blob([[14, 62], [20, 44], [38, 34], [56, 34], [70, 32], [76, 40], [70, 52], [62, 68], [46, 80], [26, 78]]), '#d0685c', { bevel: 10, gloss: .5, hi: '#f4b0a0', in() { for (const d of ['M26 72 Q34 54 62 42', 'M36 76 Q50 64 66 48', 'M20 60 Q28 46 48 40']) { K.line(K.P(d), K.al('#fce0d0', .75), 1.6); K.line(K.P(d), K.al('#8a2c2c', .3), .6); } K.soft(62, 40, 9, '#fbe4d4', .8); } });
  K.solid(K.ell(27, 61, 9, 11, 24), '#f4dccc', { bevel: 2 }); K.solid(K.ell(27, 61, 6.6, 8.6, 24), '#c04c48', { bevel: 2 }); K.solid(K.ell(27, 61, 3, 3.6), '#f8f0e0', { bevel: 1 }); K.leaf(62, 76, 60, 18, 8, '#7ab054', { serr: 6 }); K.leaf(62, 77, 20, 16, 7, '#6ca04c', { serr: 6 });
});
// 石蟾酥: warty stone toad, milk at the gland, cake of dried venom
def('toadVenom', (g, K) => {
  K.shadow(50, 87, 42, 7); const c = '#7c8068';
  K.solid(K.blob([[56, 80], [50, 62], [62, 48], [80, 52], [90, 68], [92, 82], [76, 87]]), K.shade(c, .15), { bevel: 8 });
  K.solid(K.blob([[10, 50], [18, 40], [26, 30], [36, 32], [42, 30], [60, 34], [76, 48], [84, 68], [78, 82], [54, 86], [36, 84], [26, 72], [14, 64]]), c, { mat: 'stone', bevel: 12 }); K.solid(K.blob([[14, 62], [28, 68], [40, 82], [30, 85], [22, 78]]), '#c8c0a0', { bevel: 4, line: 0 });
  K.solid(K.blob([[60, 60], [74, 56], [86, 68], [84, 80], [94, 85], [70, 89], [58, 78]]), K.lit(c, .08), { mat: 'stone', bevel: 7 }); K.solid(K.blob([[36, 66], [44, 70], [42, 82], [48, 88], [28, 89], [32, 80]]), K.lit(c, .1), { bevel: 4 }); K.line(K.P('M12 55 Q22 60 34 54'), K.al('#2c2a24', .8), 1.8);
  for (const q of [[48, 42, 3.4], [58, 46, 4], [54, 56, 3], [68, 54, 3.2], [44, 54, 2.6], [72, 66, 3], [64, 70, 2.4]]) K.ball(q[0], q[1], q[2], K.lit(c, .1), { gloss: .3 }); K.ball(29, 36, 7.4, '#e0a03c', { gloss: .9 }); K.fill(K.ell(28, 37, 4.6, 2), '#1c1418');
  K.solid(K.blob([[38, 40], [47, 37], [51, 42], [47, 47], [48, 56], [44, 58], [43, 49], [38, 46]]), '#fbf6e4', { bevel: 3, gloss: .9 }); K.solid(K.ell(17, 86, 14, 6), '#a86c3c', { bevel: 3 }); K.solid(K.ell(17, 83.6, 11.4, 4.2), '#f0e2bc', { bevel: 2 });
}, { fit: .97 });
// 蛛絲: web strung in a forked twig, silk wound below
def('spiderSilk', (g, K) => {
  K.shadow(50, 92, 20, 5); const c = '#6a4a34'; K.tube([[50, 94], [50, 72], [34, 46], [14, 12]], 8, 3, c, { n: 26 }); K.tube([[50, 76], [66, 48], [87, 14]], 7, 3, c); K.tube([[24, 30], [16, 32], [8, 28]], 3, 1.6, c);
  const L = [[17, 16], [32, 14], [50, 12], [68, 14], [84, 18], [70, 42], [50, 66], [31, 42]], C = [50, 32]; const web = (col, w) => { for (const q of L) K.line(seg([C, q]), col, w); for (const k of [.24, .46, .68, .9]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); L.forEach((q, i) => { const a = [C[0] + (q[0] - C[0]) * k, C[1] + (q[1] - C[1]) * k], n = L[(i + 1) % 8], b = [C[0] + (n[0] - C[0]) * k, C[1] + (n[1] - C[1]) * k]; g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2 * .9 + C[0] * .1, (a[1] + b[1]) / 2 * .9 + C[1] * .1, b[0], b[1]); }); g.stroke(); } };
  web(K.al('#5a6070', .6), 2.4); web('#f4f6f8', 1.2);
  const s = K.blob([[42, 66], [50, 62], [58, 66], [62, 76], [56, 87], [50, 89], [44, 87], [38, 76]]); K.solid(s, '#dfe2e8', { bevel: 6, hi: '#ffffff', in() { for (let i = 0; i < 12; i++) K.line(K.P(`M34 ${64 + i * 2.3} Q50 ${70 + i * 2.3 + (i % 2 ? 5 : -4)} 66 ${62 + i * 2.5}`), K.al(i % 2 ? '#8a90a4' : '#ffffff', .75), 1); } }); for (const q of [[32, 23, 1.8], [64, 38, 2], [44, 48, 1.6]]) K.ball(q[0], q[1], q[2], '#c8e4f8', { gloss: 1 });
});
// 古木心: slice of ancient trunk, the heart still alive
def('treeHeart', (g, K) => {
  K.shadow(50, 89, 38, 7); K.glow(50, 48, 46, '#a0e070', .45); const c = '#6a4830';
  const out = [[14, 44], [20, 26], [34, 20], [44, 12], [60, 16], [74, 20], [86, 38], [84, 56], [72, 70], [54, 76], [34, 72], [18, 60]]; K.solid(K.blob(out.map(q => [q[0], q[1] + 12])), K.shade(c, .3), { bevel: 5 }); K.solid(K.P('M14 46 L15 62 L30 82 L52 89 L74 82 L86 66 L85 46Z'), c, { bevel: 6, in() { for (let i = 0; i < 12; i++) K.line(seg([[16 + i * 6, 50 + K.rr(0, 14)], [17 + i * 6 + K.rr(-2, 2), 90]]), K.al(i % 2 ? '#2c1a14' : '#a87c54', .6), 1.6); } });
  K.solid(K.blob(out), c, { bevel: 2 }); const f = K.blob(out.map(q => [50 + (q[0] - 50) * .88, 44 + (q[1] - 44) * .87])); K.solid(f, '#c89c64', { bevel: 3, in() { for (const k of [.84, .68, .54]) K.line(K.blob(out.map(q => [50 + (q[0] - 50) * .88 * k + K.rr(-1, 1), 44 + (q[1] - 44) * .87 * k + K.rr(-1, 1)])), K.al('#7a5030', .7), 1.2); K.line(K.P('M50 44 L84 32'), '#4a2c1c', 1.8); K.line(K.P('M50 44 L30 72'), '#4a2c1c', 1.4); } });
  const h = K.blob([[50, 62], [36, 48], [35, 36], [43, 31], [50, 37], [58, 31], [65, 37], [63, 49]]); K.solid(h, '#6cb848', { mat: 'jade', bevel: 5, gloss: .8, hi: '#f0ffc0' }); K.beam(K.P('M50 58 L50 44 L43 38 M50 48 L57 40'), '#d0ff80', 1); K.tube([[72, 20], [76, 12], [80, 8]], 3, 2, '#7a9a48'); K.leaf(79, 9, 60, 16, 9, '#7cc054', { prof: 'ovate' }); K.leaf(77, 11, -30, 13, 8, '#6cb04c', { prof: 'ovate' }); K.motes(6, '#d8ff98', 20, 6, 80, 40);
}, { fit: .93, dy: 2 });
// 寒蛟冰鱗: one great scale rimmed with ice
def('q_jiao_scale', (g, K) => {
  K.shadow(52, 92, 30, 6); K.glow(50, 50, 46, '#80d8f8', .5); const S = 'M50 6 C58 14 76 14 84 26 C88 52 74 78 50 94 C26 78 12 52 16 26 C24 14 42 14 50 6Z';
  const sc = (x, y, a, k, c, n, ice) => K.at(x, y, a, k, () => K.at(-50, -50, 0, 1, () => K.solid(K.P(S), c, { bevel: 9, gloss: .6, hi: '#c8f0fc', lo: '#16406c', in() { for (let i = 1; i < n; i++) K.at(50, 14, 0, 1 - i / (n + .4), () => K.at(-50, -14, 0, 1, () => { K.line(K.P(S), K.al('#123c60', .55), 2.8); K.line(K.P(S), K.al('#c8f4ff', .75), 1.2); })); K.line(K.P('M50 8 L50 92'), K.al('#e8fcff', .6), 1.8); if (ice) K.solid(K.P('M8 0 L92 0 L88 32 L82 44 L78 30 L72 40 L67 25 L60 34 L56 24 L49 46 L43 25 L36 36 L31 26 L25 48 L20 30 L14 40 L8 20Z'), '#d4f2fc', { bevel: 3, hi: '#ffffff', lo: '#88c8e8' }); } })));
  sc(77, 66, 36, .46, '#2f7098', 3); sc(43, 48, -10, .9, '#3f8cb8', 5, 1); sc(72, 85, 70, .24, '#5cacd0', 3); K.spark(30, 24, 9); K.spark(84, 58, 5);
});
// 玄龜萬載背甲片: broken piece of shell, three hexagon plates
def('tr_37', (g, K) => {
  K.shadow(50, 88, 42, 7); const c = '#4a6a58', p = K.P('M8 62 L14 40 L30 22 L54 12 L76 20 L90 38 L94 58 L84 66 L86 78 L70 76 L60 88 L48 78 L32 84 L26 72 L12 74Z'); K.solid(p, '#8a7c50', { bevel: 6, mat: 'stone' });
  const hex = (x, y, r, t) => { const P = k => K.poly([0, 1, 2, 3, 4, 5].map(i => { const a = i / 6 * TAU + t; return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k * .92]; })); K.solid(P(1), c, { bevel: 5, gloss: .4, lo: '#182c30', in() { for (const k of [.76, .55]) { K.line(P(k), K.al('#14241f', .7), 2); K.line(P(k), K.al('#a8d0a0', .45), .8); } } }); K.solid(P(.34), '#7ca470', { bevel: 2 }); };
  K.clip(p, () => { hex(50, 42, 21, 0); hex(18, 58, 17, 0); hex(82, 58, 17, 0); hex(50, 80, 18, 0); hex(19, 26, 14, 0); hex(82, 24, 15, 0); }); K.line(p, K.al('#d8c890', .55), 1.4); K.beam(K.P('M31 60 L40 62 L46 60'), '#6cf0c0', .9); K.beam(K.P('M62 62 L68 54 L70 44'), '#6cf0c0', .9); K.spark(40, 28, 7, '#e0ffe8');
});
// 劇毒蜈蚣千足囊: venom sac in the grip of a centipede
def('tr_34', (g, K) => {
  K.shadow(50, 90, 30, 6); K.glow(48, 58, 42, '#a0e040', .4);
  K.solid(K.blob([[44, 24], [56, 24], [62, 38], [78, 54], [78, 76], [62, 89], [38, 89], [22, 76], [22, 54], [38, 38]]), '#7a4a94', { bevel: 13, gloss: .8, hi: '#d8a8e0', in() { K.soft(56, 72, 24, '#b8f050', .85); for (const d of ['M50 30 Q36 50 34 76', 'M50 30 Q64 50 68 74', 'M50 34 Q50 58 52 84']) K.line(K.P(d), K.al('#4a1c60', .55), 1.6); } }); K.rope([[40, 30], [50, 33], [60, 30]], 3.6, '#c8a060'); K.solid(K.blob([[42, 28], [36, 14], [46, 18], [52, 10], [56, 18], [66, 14], [58, 28]]), '#8c5ca4', { bevel: 3 });
  const q = K.curve([[14, 88], [10, 66], [30, 56], [54, 64], [78, 60], [90, 42], [78, 26]], 20); for (let i = 1; i < 20; i++) { const a = q[i - 1], b = q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; for (const s of [-1, 1]) { const e = [q[i][0] + nx * s * 11 + 1, q[i][1] + ny * s * 11 + 2]; K.line(seg([q[i], [q[i][0] + nx * s * 8, q[i][1] + ny * s * 8 - 1], e]), '#5a1c10', 2.4); K.line(seg([q[i], [q[i][0] + nx * s * 8, q[i][1] + ny * s * 8 - 1], e]), '#f0a040', 1.1); } }
  for (let i = 0; i < 20; i++) K.ball(q[i][0], q[i][1], 4.4 + i * .06, i % 2 ? '#a83420' : '#8c2418', { gloss: .7 }); K.ball(78, 25, 7, '#c8482c', { gloss: .8 }); K.tube([[75, 20], [66, 14], [60, 6]], 2, 1, '#e08c3c'); K.tube([[81, 19], [86, 10], [94, 6]], 2, 1, '#e08c3c'); for (const x of [75.5, 81]) K.ball(x, 23, 1.7, '#e8ff60', { gloss: 1 }); drop(K, 84, 80, 3.6, '#b8f050');
}, { fit: .92 });
// 三階墨蛟龍筋: coil of dark sinew, scaled root end
def('tr_35', (g, K) => {
  K.shadow(50, 89, 42, 7); K.glow(50, 54, 46, '#3c80e0', .45); const c = '#26344e'; const strand = (rx, ry, x, y, w, cc) => { K.ring(x, y, rx, ry, -8, w, cc); K.line(K.ell(x - 1, y - 1.6, rx, ry, -8), K.al('#6cb4ff', .55), w * .13); };
  strand(37, 20, 50, 68, 10, K.shade(c, .2)); strand(35, 18, 50, 58, 10, c); strand(32, 16, 51, 48, 9.5, '#2c3e5c');
  K.tube([[80, 46], [94, 34], [88, 16], [70, 12]], 9, 3, '#2c3e5c'); for (const a of [-130, -96, -62, -30]) K.bit(71, 12, a, 19, 5.5, '#5ca4dc');
  K.tube([[18, 62], [10, 76], [24, 92]], 10, 13, c); K.solid(K.ell(26, 91, 8, 6, 24), '#d8dce4', { bevel: 1 }); K.solid(K.ell(26, 91, 5.4, 3.8, 24), '#b83c40', { bevel: 1 });
  for (const x of [38, 58]) for (const i of [0, 1, 2]) K.rope([[x + i * 4.2 - 2, 60 - i], [x + i * 4.4, 74 - i], [x + i * 4.2, 91 - i]], 3.6, '#c89c54'); for (const q of [[78, 62], [84, 68], [70, 67]]) K.gem([[q[0], q[1] - 5], [q[0] + 4, q[1]], [q[0], q[1] + 5], [q[0] - 4, q[1]]], '#5ca4dc', { table: .3 }); K.spark(24, 46, 8, '#d0ecff');
}, { fit: .95, dy: 1 });
// 天蠶冰絲靈繭: cocoon slung from a frosted twig
def('tr_38', (g, K) => {
  K.shadow(50, 92, 22, 5); K.glow(50, 54, 46, '#b0e4ff', .55); K.tube([[6, 20], [34, 14], [62, 17], [94, 8]], 7, 3.4, '#6c6874'); K.tube([[66, 16], [76, 24], [88, 26]], 3.4, 2, '#6c6874'); for (const x of [14, 28, 72]) K.solid(K.blob([[x - 6, 18 - x * .06], [x, 13 - x * .05], [x + 7, 17 - x * .06], [x, 19 - x * .06]]), '#f4fbff', { bevel: 1, line: 0 });
  const p = K.blob([[50, 24], [66, 32], [74, 54], [67, 77], [50, 88], [33, 77], [26, 54], [34, 32]]); K.solid(p, '#cfe6f4', { bevel: 12, hi: '#ffffff', lo: '#7ca4cc', gloss: .5, in() { K.soft(56, 60, 20, '#8cdcff', .8); K.fill(K.ell(54, 58, 9, 17, 14), K.al('#4c84b8', .45)); for (let i = 0; i < 22; i++) { const y = 22 + i * 3.2, s = i % 2 ? 9 : -9; K.line(K.P(`M20 ${y + s} Q50 ${y + 8} 80 ${y - s}`), K.al(i % 3 ? '#ffffff' : '#7ca0c8', .65), 1); } } });
  for (const q of [[40, 28, 34, 14], [46, 25, 48, 14], [55, 25, 60, 16], [62, 29, 70, 16]]) K.line(K.P(`M${q[0]} ${q[1]} Q${(q[0] + q[2]) / 2 + 2} 20 ${q[2]} ${q[3]}`), '#eef8ff', 1.6); K.tube([[62, 80], [74, 84], [82, 78], [90, 86]], 1.6, 1, '#e8f6ff'); K.spark(40, 42, 9); K.spark(66, 72, 5);
});
// 幽冥血蠶神絲: twisted hank of crimson silk with its worm
def('tr_39', (g, K) => {
  K.shadow(46, 92, 32, 6); K.glow(46, 48, 44, '#e02040', .45); const c = '#b81c30', w = '#4c2e30';
  K.lathe(42, [[72, 9], [77, 27], [82, 29], [88, 27]], w, { gloss: .5, sq: .22, in() { K.line(K.P('M14 81 Q42 92 70 81'), '#d8a850', 1.4); } });
  const p = K.lathe(42, [[24, 18], [30, 21], [50, 24], [70, 21], [77, 18]], c, { in() { for (let i = 0; i < 17; i++) { const y = 18 + i * 3.8; K.line(K.P(`M14 ${y + (i % 2 ? 7 : -2)} Q42 ${y + 13} 70 ${y + (i % 2 ? -3 : 7)}`), K.al(i % 3 === 0 ? '#ffb0a0' : i % 3 === 1 ? '#5a0c20' : '#ee4450', .85), 1.5); } K.soft(32, 44, 12, '#ffd8c8', .6, 1.8); } });
  K.lathe(42, [[14, 24], [19, 29], [24, 27]], w, { gloss: .5, sq: .24 }); K.solid(K.ell(42, 14, 24, 7), K.lit(w, .2), { bevel: 2 }); K.line(K.ell(42, 14, 18, 5), '#d8a850', 1.4); K.fill(K.ell(42, 14, 6, 2), '#1a1014');
  K.tube([[63, 40], [74, 30], [84, 34], [88, 44]], 1.6, 1.2, '#ff6060'); const q = [[92, 80, 4.6], [88, 74, 5.8], [82, 69, 6.6], [79, 61, 7], [83, 53, 7.4]]; for (const s of q) K.ball(s[0], s[1], s[2], '#5c2440', { gloss: .8, sss: '#e83058' }); K.ball(80.4, 50, 1.6, '#ffe060', { gloss: 1, line: 0 }); K.ball(86.6, 50.5, 1.6, '#ffe060', { gloss: 1, line: 0 }); K.motes(6, '#ff7080', 12, 8, 92, 88);
});

// ===== 7. 妖丹、靈核 =====
// 熾楓妖核: ember core clasped by maple leaves
const maple = (K, x, y, a, s, c) => K.at(x, y, a, s, () => { K.solid(K.P('M0 4 L-5 -4 L-22 -2 L-17 -11 L-31 -22 L-19 -24 L-20 -34 L-9 -28 L0 -48 L9 -28 L20 -34 L19 -24 L31 -22 L17 -11 L22 -2 L5 -4Z'), c, { bevel: 3 }); for (const d of ['M0 2 L0 -42', 'M0 0 L-24 -21', 'M0 0 L24 -21', 'M0 0 L-17 -4', 'M0 0 L17 -4']) K.line(K.P(d), K.al('#ffd890', .75), 1.1); });
def('q_maple_core', (g, K) => {
  K.shadow(50, 91, 30, 6); K.glow(50, 50, 46, '#ff6a28', .55); maple(K, 46, 54, -58, .92, '#a82c18'); maple(K, 54, 54, 58, .92, '#b83418'); maple(K, 50, 50, 0, .92, '#d04a1c');
  K.gem([[50, 26], [66, 36], [72, 56], [62, 78], [44, 82], [30, 68], [30, 46]], '#e0501c', { table: .5, glow: '#ffe070' }); K.beam(K.P('M44 42 L52 52 L46 62 L54 72'), '#ffc040', 1.2); K.beam(K.P('M52 52 L62 50'), '#ffc040', .8); maple(K, 34, 88, -22, .56, '#e87024'); maple(K, 67, 89, 20, .52, '#d85c20'); K.spark(42, 40, 8, '#fff0c0'); K.motes(7, '#ffb050', 12, 8, 88, 40);
});
// 赤炎火狐妖丹: pill inside a fan of fire tails
def('tr_33', (g, K) => {
  K.shadow(50, 92, 36, 6); K.glow(52, 50, 50, '#ff8030', .5); K.flame(58, 78, 50, 66, '#d8481c', { lean: 8 });
  const L = [[66, 91], [40, 93], [17, 82], [7, 60], [9, 36], [22, 17], [42, 6], [62, 5], [54, 14], [44, 24], [37, 38], [36, 54], [46, 68], [62, 74], [80, 74], [88, 82]], p = K.blob(L); K.fur(p, '#d8601c', { n: 150, len: 7, dir: -20, bevel: 9 });
  K.clip(p, () => { K.soft(12, 64, 22, '#8c2410', .55); K.line(K.P('M76 84 C44 90 20 74 20 48 C20 32 28 22 40 14'), K.al('#ffd890', .5), 3); }); const t = K.blob([[27, 24], [32, 13], [44, 5], [63, 4], [55, 13], [47, 21], [42, 30], [36, 25]]); K.fur(t, '#fff0d8', { n: 60, len: 7, dir: 40, bevel: 4 });
  K.ball(60, 52, 22, '#f07820', { gloss: 1, sss: '#ffe890', in() { K.flame(60, 70, 25, 36, '#ffd070', { cool: 1, lean: 4 }); } }); K.solid(K.blob([[44, 72], [60, 79], [80, 73], [92, 78], [90, 88], [72, 94], [50, 91]]), '#d8601c', { bevel: 5, hi: '#ffb060' }); for (const d of ['M54 82 Q66 88 82 80', 'M62 88 Q74 90 86 84']) K.line(K.P(d), K.al('#ffd890', .6), 1.4);
  K.spark(52, 42, 8); K.motes(7, '#ffc060', 60, 6, 94, 40);
}, { fit: .94 });
// 三階妖虎嗜血丹: striped blood pill in three claws
def('tr_36', (g, K) => {
  K.shadow(50, 92, 32, 6); K.glow(50, 44, 46, '#e02828', .5);
  K.lathe(50, [[74, 8], [80, 11], [84, 20], [90, 24], [93, 24]], '#5c4040', { mat: 'metal', in() { K.line(K.P('M26 87 Q50 94 74 87'), '#e0a050', 1.6); } }); K.tube([[50, 84], [50, 60], [50, 30]], 0, 0, '#d8c8a0', { w: t => 11 * (1 - t) });
  K.ball(50, 42, 28, '#c81c20', { gloss: 1, sss: '#ff9050', in() { const st = '#24101a'; for (const d of ['M20 30 Q36 32 42 42 Q34 40 20 38Z', 'M20 48 Q34 46 40 54 Q32 54 24 60Z', 'M80 30 Q64 32 58 42 Q66 40 80 38Z', 'M80 48 Q66 46 60 54 Q68 54 76 60Z', 'M46 12 Q48 24 50 30 Q52 24 54 12Z', 'M37 15 Q42 26 45 30 Q44 22 44 14Z', 'M63 15 Q58 26 55 30 Q56 22 56 14Z', 'M36 68 Q44 60 50 62 Q56 60 64 68 Q50 66 36 68Z']) K.fill(K.P(d), st); K.ball(50, 45, 5.4, '#ffd040', { gloss: 1 }); K.fill(K.ell(50, 45, 1.3, 4.6), st); } });
  for (const s of [-1, 1]) K.tube([[50 + s * 12, 84], [50 + s * 37, 72], [50 + s * 40, 46], [50 + s * 22, 26]], 0, 0, '#ecdcb8', { w: t => 13 * Math.pow(1 - t, .8) + .6, n: 26 }); K.tube([[50, 90], [48, 76], [50, 60]], 0, 0, '#f4e8c8', { w: t => 13 * Math.pow(1 - t, .8) + .6 }); drop(K, 90, 78, 3.6, '#c81c20'); drop(K, 11, 70, 3, '#c81c20');
});
// 飛舟靈核: pearl turning in a brass gimbal with little sails
def('q2_boat_core', (g, K) => {
  K.shadow(50, 93, 24, 5); K.glow(50, 48, 48, '#60d0ff', .5); for (const s of [-1, 1]) for (const i of [0, 1, 2]) K.leaf(50 + s * 27, 52 + i * 7, s * (48 + i * 24), 28 - i * 4, 12, '#e8d8b0', { prof: 'blade', vein: 4, vc: '#a8742c', va: .7, bend: s * -18 });
  K.ring(50, 46, 36, 12, -24, 4, BRASS, 'back'); K.ring(50, 46, 13, 36, 14, 4, GOLD, 'back'); K.ball(50, 46, 21, '#3c9cdc', { gloss: 1, sss: '#d0fcff', in() { K.fill(K.P('M26 54 Q38 46 50 54 T76 52 L76 72 L26 72Z'), K.al('#e8fcff', .55)); K.fill(K.P('M37 47 L63 47 Q60 55 50 55 Q40 55 37 47Z'), '#6a3c18'); K.fill(K.P('M50 30 L50 45 L62 45 Q60 36 50 30Z'), '#fff4d8'); K.fill(K.P('M48 34 L48 45 L39 45Z'), '#f0dcb0'); } });
  K.ring(50, 46, 36, 12, -24, 4, BRASS, 'front'); K.ring(50, 46, 13, 36, 14, 4, GOLD, 'front'); K.lathe(50, [[80, 5], [84, 9], [88, 14], [92, 15]], BRASS, { mat: 'metal', hard: 1 }); for (const q of [[42, 11], [59, 81], [17, 60], [83, 31]]) K.ball(q[0], q[1], 3.4, '#e86040', { gloss: 1 }); K.spark(40, 34, 8);
});
// 定風波避塵珠: dark pearl on a parting wave
def('it_42', (g, K) => {
  K.shadow(50, 91, 40, 6); K.glow(56, 52, 44, '#60e0d8', .5); const w = '#1f7c98';
  K.solid(K.P('M8 90 C-2 58 12 18 48 9 C70 4 88 12 92 28 C82 20 74 22 72 28 C64 22 58 26 58 33 C48 30 42 38 44 44 C32 52 34 74 54 82 L62 92Z'), w, { bevel: 8, hi: '#8ce4e4', lo: '#123c5c', in() { for (const d of ['M12 86 C6 58 18 28 50 17', 'M20 88 C12 62 22 38 46 27', 'M30 90 C20 72 24 52 38 42']) { K.line(K.P(d), K.al('#d8fcf8', .75), 2); K.line(K.P(d), K.al('#123c5c', .15), 4); } } });
  for (const q of [[92, 29, 4.4], [84, 23, 4], [73, 29, 4.6], [66, 26, 4], [59, 34, 4.4], [51, 34, 3.6], [45, 43, 4], [78, 15, 3.4], [90, 38, 2.4], [70, 38, 2.4]]) K.ball(q[0], q[1], q[2], '#f0fffc', { gloss: .4, line: .4 });
  K.ball(66, 62, 20, '#26304a', { gloss: 1, sss: '#58d8d0', in() { spiral(K, 66, 63, 19, 2.2, K.al('#90fff0', .85), 2, .75, 2); } });
  K.solid(K.blob([[10, 90], [22, 80], [36, 87], [48, 79], [62, 87], [76, 79], [94, 89], [80, 95], [50, 96], [22, 95]]), '#3cacc0', { bevel: 4, hi: '#e0fffc' }); K.line(K.P('M20 90 Q34 95 48 88 Q62 95 80 88'), K.al('#e8fffc', .8), 1.3); K.spark(59, 53, 9);
});
// 斷劍殘印: snapped sword struck through half a bronze seal
def('q_sword_seal_frag', (g, K) => {
  K.shadow(50, 91, 40, 7); K.glow(52, 46, 42, '#80b8e8', .45); const c = '#7a8a5c';
  block(K, 48, 92, 36, 30, 22, c, { mat: 'metal' }); K.at(48, 92, 0, 1, () => { g.save(); g.transform(1, .5, 0, 1, 0, 0); K.marks(-34, -19, 32, 16, '#242c1c', { cols: 3, rows: 1, lw: 2.2 }); K.marks(-34.6, -19.8, 32, 16, K.lit(c, .55), { cols: 3, rows: 1, lw: .8 }); g.restore(); });
  K.solid(K.P('M80 77 L80 52 L70 48 L64 56 L70 62 L62 68 L68 76 L60 80 L62 86Z'), '#4c4a48', { mat: 'stone', bevel: 3 }); K.beam(K.P('M71 48 L64 56 L70 62 L62 68 L68 76 L60 80 L62 86'), '#80d0ff', 1.1); K.line(K.P('M13 73 L48 91'), '#c0301c', 2.6);
  K.solid(K.P('M36 54 L38 44 L56 44 L58 54 L48 59Z'), '#b88a3c', { mat: 'metal', bevel: 2 }); K.solid(K.P('M39 46 L39 12 L45 17 L49 5 L52 13 L55 10 L55 46Z'), '#a8b4c0', { mat: 'metal', bevel: 2 }); K.line(K.P('M47 16 L47 44'), K.al('#38465c', .8), 1.8); K.line(K.P('M43 24 L51 32 M51 24 L43 32'), '#e0b850', 1.4);
  for (const q of [[[82, 40], [88, 34], [93, 42], [86, 48]], [[86, 90], [91, 83], [96, 88], [92, 94]], [[66, 26], [70, 20], [74, 27], [69, 32]]]) K.gem(q, q[0][0] < 70 ? '#a8b4c0' : c, { table: .4 }); K.spark(49, 10, 8, '#e0f0ff');
});

// ===== 8. 陣、符、圖 =====
// 簡易聚靈打坐陣盤: eight-sided tray, trigrams, spirit stones, light rising
const tri = (K, x, y, a, s, m, c) => K.at(x, y, a, s, () => { for (let i = 0; i < 3; i++) { const Y = -3.6 + i * 3.6; if (m >> i & 1) K.line(seg([[-6, Y], [6, Y]]), c, 1.9, 'butt'); else { K.line(seg([[-6, Y], [-1.2, Y]]), c, 1.9, 'butt'); K.line(seg([[1.2, Y], [6, Y]]), c, 1.9, 'butt'); } } });
def('it_15', (g, K) => {
  K.shadow(50, 86, 46, 8); K.glow(50, 42, 40, '#80e8c0', .5); const O = k => [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = (i + .5) / 8 * TAU; return [50 + Math.cos(a) * 45 * k, 60 + Math.sin(a) * 24 * k]; });
  K.solid(K.poly(O(1).map((q, i) => [q[0], q[1] + 8])), '#5a3420', { bevel: 3 }); K.solid(K.poly(O(1)), '#94603c', { mat: 'wood', bevel: 3 }); K.solid(K.poly(O(.93)), '#b88450', { mat: 'wood', bevel: 1 }); K.line(K.poly(O(.62)), '#4a2c18', 1.4);
  g.save(); g.translate(50, 60); g.scale(1, .54); const M = [7, 6, 5, 4, 0, 1, 2, 3]; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; tri(K, Math.sin(a) * 34, -Math.cos(a) * 34, i * 45, .95, M[i], '#3a1c10'); } g.restore();
  K.fill(K.ell(50, 60, 24, 12.6), K.rad(50, 60, 26, 0, '#f0fff4', .5, '#74d8b0', 1, '#1c6c5c')); K.line(K.ell(50, 60, 24, 12.6), GOLD, 2.4); K.line(K.ell(50, 60, 15, 7.6), K.al('#f0fff4', .9), 1);
  for (const q of [[50, 48], [73, 60], [27, 60], [50, 73]]) K.gem([[q[0], q[1] - 7], [q[0] + 4.4, q[1] - 1], [q[0], q[1] + 4], [q[0] - 4.4, q[1] - 1]], '#5cc8dc', { table: .3 });
  K.front(() => { g.fillStyle = K.lin(50, 62, 50, 4, 0, K.al('#c8ffe4', .75), 1, K.al('#c8ffe4', 0)); g.beginPath(); g.moveTo(30, 61); g.lineTo(38, 4); g.lineTo(62, 4); g.lineTo(70, 61); g.quadraticCurveTo(50, 72, 30, 61); g.fill(); }); K.motes(8, '#d0ffe8', 34, 8, 66, 50); K.front(() => { spiral(K, 50, 42, 13, 1.6, K.al('#f4fff8', .85), 1.8, .5, 0); });
});
// 青雲小劍陣旗組: five sword-topped pennants
def('it_18', (g, K) => {
  K.shadow(50, 92, 34, 6); const flag = (x, a, h, c) => K.at(x, 88, a, 1, () => { K.tube([[0, 0], [0, -h]], 3, 2.6, '#8a5a34', { n: 3 }); K.solid(K.P(`M-3.4 ${-h} L0 ${-h - 15} L3.4 ${-h} L0 ${-h + 3}Z`), '#d8e0e8', { mat: 'metal', bevel: 1 }); K.solid(K.P(`M1 ${-h + 3} C10 ${-h} 16 ${-h + 9} 27 ${-h + 7} L20 ${-h + 17} L25 ${-h + 27} C15 ${-h + 29} 9 ${-h + 23} 1 ${-h + 27}Z`), c, { bevel: 3, in() { K.line(K.P(`M3 ${-h + 6} C11 ${-h + 3} 15 ${-h + 11} 24 ${-h + 9}`), '#f4dca0', 1.2); K.line(K.P(`M3 ${-h + 24} C10 ${-h + 21} 15 ${-h + 26} 22 ${-h + 25}`), '#f4dca0', 1.2); K.line(K.P(`M11 ${-h + 9} L11 ${-h + 21} M8 ${-h + 17} L14 ${-h + 17}`), '#fff8e0', 1.6); } }); });
  flag(40, -34, 52, '#3c74b8'); flag(56, 30, 48, '#7a5cb0'); flag(43, -16, 62, '#3c9aa0'); flag(54, 14, 58, '#b84c40'); flag(48, -1, 68, '#4a8c6c'); K.rope([[36, 78], [48, 82], [62, 78]], 5, RED); K.tassel(62, 78, 14, 8, RED);
}, { fit: .92, dx: 1 });
// 定點空間傳送符盤: upright bronze disc with a gate in it
def('it_20', (g, K) => {
  K.shadow(50, 92, 32, 6); K.glow(50, 46, 50, '#9060ff', .6); K.solid(K.P('M24 80 L76 80 L84 92 L16 92Z'), '#5a4a6c', { mat: 'metal', bevel: 3 }); K.ball(50, 45, 41, '#a07840', { gloss: .4 }); K.ring(50, 45, 38, 38, 0, 5, '#d8a850');
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; K.at(50 + Math.sin(a) * 31, 45 - Math.cos(a) * 31, i * 30, 1, () => { K.line(K.P(i % 3 ? 'M-3 -2 L3 -2 M0 -2 L0 3' : 'M-4 3 L0 -4 L4 3Z'), i % 3 ? '#4a2c14' : '#b8f0ff', 1.7); }); }
  const v = K.ell(50, 45, 25); K.fill(v, K.rad(50, 45, 25, 0, '#ffffff', .2, '#c0a0ff', .55, '#5a2cc0', 1, '#180c44')); K.clip(v, () => { for (const a of [0, 2.1, 4.2]) spiral(K, 50, 45, 26, .9, K.al('#e0d0ff', .85), 2.2, 1, a); for (const a of [1, 3.1, 5.2]) spiral(K, 50, 45, 26, .9, K.al('#60c8ff', .8), 1.4, 1, a); }); K.line(v, '#4a2c10', 3.4); K.line(v, '#f0cc70', 1.8);
  for (const q of [[50, 4], [9, 45], [91, 45]]) K.gem([[q[0], q[1] - 6], [q[0] + 5, q[1]], [q[0], q[1] + 6], [q[0] - 5, q[1]]], '#70d0f8', { table: .3 }); K.spark(50, 45, 12, '#f4ecff'); K.motes(6, '#c8b0ff', 12, 6, 88, 80);
}, { fit: .94 });
// 陣眼定位靈石: rune pillar on a lit ground circle
def('q2_array_stone', (g, K) => {
  K.shadow(50, 88, 46, 9); K.glow(50, 60, 50, '#40d0f0', .5); K.solid(K.ell(50, 80, 44, 14), '#4a5664', { mat: 'stone', bevel: 4 }); for (const q of [[38, 11.6, 1.6], [29, 8.6, .9]]) K.beam(K.ell(50, 79, q[0], q[1]), '#58e0ff', q[2]); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; K.beam(seg([[50 + Math.cos(a) * 29, 79 + Math.sin(a) * 8.6], [50 + Math.cos(a) * 38, 79 + Math.sin(a) * 11.6]]), '#58e0ff', .9); }
  K.solid(K.P('M50 84 L54 22 L50 5 L68 16 L72 74Z'), '#4e5c70', { mat: 'stone', bevel: 3 }); K.solid(K.P('M50 84 L31 76 L34 18 L50 5 L54 22Z'), '#8494a4', { mat: 'stone', bevel: 3 }); K.line(K.P('M50 5 L54 22 L50 84'), K.al('#dce8f0', .7), 1.1);
  for (const d of ['M42 24 L42 38 M37 30 L47 28 M37 38 L47 37', 'M38 46 L46 46 L38 58 L46 58', 'M42 64 L42 72 M37 66 L46 68', 'M58 30 L64 28 M61 30 L61 42', 'M58 50 L65 48 M59 58 L66 56 M62 49 L62 62']) K.beam(K.P(d), '#70ecff', 1.2); K.beam(K.P('M50 3 L50 -4'), '#a0f4ff', 1.4); K.spark(50, 8, 10, '#d8fbff'); K.motes(8, '#90f0ff', 10, 30, 90, 76);
}, { fit: .95, dy: 1 });
// 御獸靈符: indigo slip with a golden paw, tied with fang and feathers
def('q2_beast_talisman', (g, K) => {
  K.shadow(50, 91, 28, 6, .4); K.glow(50, 50, 44, '#90e070', .4); K.leaf(38, 22, -156, 44, 13, '#d88c3c', { prof: 'oval', vein: 9, tip: '#3c2418' }); K.leaf(66, 22, 158, 44, 13, '#c87830', { prof: 'oval', vein: 9, tip: '#3c2418' });
  K.at(51, 52, -5, 1, () => { K.solid(K.P('M-22 -38 L22 -38 L22 32 L15 28 L8 37 L0 30 L-8 37 L-15 28 L-22 33Z'), '#2c5a58', { mat: 'paper', bevel: 4 }); K.line(K.P('M-18 -34 L18 -34 L18 22 L-18 22Z'), '#e0b858', 1.8); paw(K, 0, 0, 11, '#7a4c10'); paw(K, -.7, -.9, 10.6, '#f4d478'); K.marks(-14, -33, 28, 13, '#f0d080', { cols: 3, rows: 1, lw: 1.5 }); K.line(K.P('M-14 18 Q-7 13 0 18 T14 18'), '#f0d080', 1.6); });
  K.rope([[24, 14], [40, 20], [60, 19], [76, 11]], 3.4, '#8a4a30'); K.tube([[48, 18], [46, 28], [51, 36]], 0, 0, '#f4e8c8', { w: t => 7 * (1 - t) + .8 }); K.ball(39, 19, 3.6, RED, { gloss: .9 }); K.ball(59, 18, 3.6, RED, { gloss: .9 }); K.motes(5, '#d0ff90', 14, 30, 86, 88);
});
// 護爐穩火符: vermilion slip, cauldron drawn in gold, edge of fire
def('it_27', (g, K) => {
  K.shadow(50, 93, 28, 5, .4); K.glow(50, 50, 50, '#ff9040', .55); K.flame(50, 94, 66, 90, '#e0601c', { lean: 6 });
  K.at(50, 54, 4, 1, () => { K.solid(K.P('M-18 -34 L18 -34 L18 36 L-18 36Z'), '#b8301c', { mat: 'paper', bevel: 5 }); K.line(K.P('M-14.5 -30.5 L14.5 -30.5 L14.5 32.5 L-14.5 32.5Z'), '#f4cc68', 1.6); for (const q of [['#6a180c', 3.6, .8], ['#ffe08c', 2.2, 0]]) K.at(q[2], q[2], 0, 1, () => { K.line(K.P('M-10 0 L10 0 M-9 0 C-12 14 -6 17 0 17 C6 17 12 14 9 0 M-6 16 L-8 25 M6 16 L8 25 M-9 0 L-11 -6 M9 0 L11 -6'), q[0], q[1]); K.line(K.P('M0 -5 C-7 -10 -3 -16 0 -25 C2 -17 7 -12 0 -5Z'), q[0], q[1]); }); K.fill(K.P('M0 -7 C-4 -11 -2 -15 0 -20 C2 -15 5 -11 0 -7Z'), '#fff4c0'); K.line(K.P('M-6 8 Q-3 4 0 8 T6 8'), '#ffe08c', 1.6); });
  K.flame(30, 97, 20, 20, '#f0801c'); K.flame(70, 97, 20, 22, '#f0801c'); K.flame(50, 98, 24, 13, '#f8901c'); K.motes(6, '#ffc860', 14, 6, 86, 40);
});
// 古修士洞府尋寶圖: worn map with hills, a trail and a red mark
def('it_41', (g, K) => {
  K.shadow(50, 87, 42, 7); const c = '#dcbc80';
  K.at(50, 50, -5, 1, () => { K.solid(K.P('M-38 -30 L-20 -28 L-14 -31 L18 -28 L38 -31 L36 -8 L39 6 L37 30 L18 28 L10 32 L-6 28 L-37 31 L-35 10 L-39 -4Z'), c, { mat: 'paper', bevel: 5, in() { K.soft(-34, -26, 14, '#8a5a28', .6); K.soft(34, 28, 16, '#8a5a28', .65); K.fill(K.P('M-37 24 C-24 14 -16 26 -4 20 C6 14 14 24 22 34 L-38 34Z'), K.al('#4c8c98', .55)); K.folds([[-12, -30, -14, 0, -12, 30], [14, -30, 13, 0, 14, 30]], c, 1.6);
    for (const m of [[-24, -4, 13], [-12, -8, 17], [2, -5, 12]]) { K.fill(K.P(`M${m[0] - m[2]} ${m[1] + 9} L${m[0] - 2} ${m[1] - m[2]} L${m[0] + 3} ${m[1] - m[2] + 5} L${m[0] + m[2]} ${m[1] + 9}Z`), '#8a9468'); K.fill(K.P(`M${m[0] - 2} ${m[1] - m[2]} L${m[0] + 3} ${m[1] - m[2] + 5} L${m[0] + m[2]} ${m[1] + 9} L${m[0] + 1} ${m[1] + 9}Z`), '#5c6848'); K.line(K.P(`M${m[0] - m[2]} ${m[1] + 9} L${m[0] - 2} ${m[1] - m[2]} L${m[0] + 3} ${m[1] - m[2] + 5} L${m[0] + m[2]} ${m[1] + 9}`), '#3a2c20', 1.4); } g.setLineDash([3.2, 3.4]); K.line(K.P('M-28 18 C-18 6 -4 20 6 10 C12 4 14 0 20 -8'), '#6a2818', 2.2, 'butt'); g.setLineDash([]); } });
    K.line(K.P('M18 -18 L30 -6 M30 -18 L18 -6'), '#5a1008', 6); K.line(K.P('M18 -18 L30 -6 M30 -18 L18 -6'), '#d82c1c', 3.8); K.solid(K.ell(24, 18, 6.6), '#ecd8a8', { bevel: 1 }); K.fill(K.P('M24 12 L26 18 L24 24 L22 18Z'), '#a02818');
    K.at(-39, 0, 0, 1, () => K.lathe(0, [[-36, 3], [-33, 4], [-31, 6], [31, 6], [33, 4], [37, 3]], '#c8a060', { hard: 1 })); });
});
// 青蓮劍意殘碑拓片: black rubbing, white lotus and sword, torn edge
def('tr_55', (g, K) => {
  K.shadow(50, 91, 36, 6); K.glow(50, 46, 46, '#70e0c0', .4); K.solid(K.P('M18 10 L82 8 L84 84 L74 88 L66 84 L54 91 L42 85 L30 90 L16 84Z'), '#eadcb8', { mat: 'paper', bevel: 4 });
  const p = K.P('M26 18 L38 14 L74 15 L76 34 L71 44 L77 58 L75 78 L58 80 L48 76 L36 80 L25 76 L24 50 L29 40Z'); K.solid(p, '#2a2c34', { bevel: 2, in() { for (let i = 0; i < 60; i++) { g.fillStyle = K.al(i % 3 ? '#e8e0d0' : '#0c0c14', K.rr(.1, .4)); const s = K.rr(.6, 2.6); g.fillRect(K.rr(24, 78), K.rr(14, 80), s, s * .6); } K.marks(27, 18, 11, 56, '#dcd6c4', { rows: 5, lw: 1.7 }); K.marks(64, 18, 10, 24, '#dcd6c4', { rows: 2, lw: 1.7 }); K.marks(64, 58, 10, 18, '#dcd6c4', { rows: 2, lw: 1.7 }); } });
  K.solid(K.P('M48 58 L49 24 L51.5 17 L54 24 L55 58Z'), '#c8fff0', { bevel: 1, line: .4 }); for (const a of [-80, 80, -48, 48, -20, 20]) K.leaf(51.5, 70, a, 21, 9.5, '#8ce4cc', { prof: 'lotus', vein: 2, line: .5 }); K.solid(K.rrect(66, 71, 14, 14, 1.5), '#c02c20', { bevel: 1 }); K.marks(67, 72, 12, 12, '#f8e0c8', { cols: 2, rows: 2, lw: 1 }); K.spark(51.5, 20, 9, '#d8fff4');
});
// 四階靈獸口糧靈丸: carved bowl of meat pellets, paw on the front
def('it_40', (g, K) => {
  K.shadow(50, 90, 38, 6); for (const q of [[32, 40, 11, '#a8623c'], [68, 40, 11, '#94683c'], [50, 34, 13, '#b87040'], [40, 48, 11, '#8a5434'], [61, 48, 11.5, '#ac6838']]) { K.ball(q[0], q[1], q[2], q[3], { gloss: .4, in() { for (let i = 0; i < 9; i++) K.fill(K.ell(q[0] + K.rr(-q[2], q[2]), q[1] + K.rr(-q[2], q[2]), K.rr(.8, 1.9), K.rr(.7, 1.3), K.rr(0, 90)), i % 3 ? '#5a3020' : i % 2 ? '#7cc058' : '#f0c870'); } }); }
  K.lathe(50, [[50, 40], [56, 41], [60, 38], [76, 32], [88, 22]], '#4c7c74', { sq: .16, gloss: .7, in() { K.fill(K.P('M6 52 L94 52 L94 57 Q50 66 6 57Z'), '#d8b468'); } }); paw(K, 50, 75, 7.6, '#1c3c3c'); paw(K, 49.4, 74.3, 7.4, '#f4dc98'); K.bone(74, 30, 90, 12, 5, '#f0e4cc'); K.leaf(26, 36, -40, 22, 9, '#74b050', { serr: 6 }); K.spark(46, 26, 7, '#ffe8b8'); K.motes(4, '#a8f0a0', 20, 8, 80, 28);
});

// ===== 9. 錢 =====
/** Round coin with a square hole, standing slightly turned. */
const coin = (K, x, y, r, c, o) => { const g = K.g, h = r * .3; K.solid(K.ell(x + 2.4, y + 1.6, r), K.shade(c, .5), { bevel: 0 }); const p = K.ell(x, y, r); p.rect(x - h, y - h, 2 * h, 2 * h); g.save(); const q = new Path2D(); q.rect(x - r - 2, y - r - 2, 2 * r + 4, 2 * r + 4); q.rect(x + h, y - h, -2 * h, 2 * h); g.clip(q, 'evenodd'); K.solid(K.ell(x, y, r), c, { mat: 'metal', bevel: 2 }); K.fill(K.ell(x, y, r * .84), K.lin(x - r, y - r, x + r, y + r, 0, K.shade(c, .3), .5, K.shade(c, .12), 1, K.lit(c, .12))); K.line(K.ell(x, y, r * .84), K.al(K.shade(c, .7), .8), 1.3); K.line(K.ell(x + .6, y + .7, r * .87), K.al(K.lit(c, .8), .6), .9); if (o && o.in) K.clip(K.ell(x, y, r), o.in); g.restore(); const s = K.poly([[x - h, y - h], [x + h, y - h], [x + h, y + h], [x - h, y + h]]); K.fill(s, '#1a1218'); K.line(s, K.shade(c, .4), 3); K.line(s, K.lit(c, .5), 1.4); const m = r * .56, z = r * .4; for (const e of [[0, -m], [0, m], [-m, 0], [m, 0]]) { K.marks(x + e[0] - z / 2, y + e[1] - z / 2, z, z, K.shade(c, .72), { rows: 1, lw: r * .075 }); K.marks(x + e[0] - z / 2 - .7, y + e[1] - z / 2 - .8, z, z, K.lit(c, .65), { rows: 1, lw: r * .05 }); } };
// 舊錢: one worn copper cash with verdigris
def('oldCoin', (g, K) => {
  K.shadow(50, 90, 32, 6); coin(K, 49, 49, 38, '#a06c40', { in() { for (const q of [[24, 30, 15], [74, 62, 18], [40, 80, 13], [66, 22, 9]]) { K.soft(q[0], q[1], q[2], '#4c9c80', .95); K.soft(q[0] + 2, q[1] + 1, q[2] * .5, '#88d0b0', .7); } for (let i = 0; i < 22; i++) K.fill(K.ell(K.rr(14, 84), K.rr(14, 84), K.rr(.5, 1.6)), i % 2 ? '#2c4c44' : '#7cc0a4'); K.line(K.P('M70 82 L62 72 L66 66'), '#3c2418', 1.6); } });
});
// 前朝古錢: gilt spade-money on a red cord, a small cash behind
def('antiqueCoin', (g, K) => {
  K.shadow(50, 91, 34, 6); K.glow(48, 50, 42, '#ffd870', .4); const c = '#c89838'; coin(K, 74, 66, 20, '#b0843c');
  K.rope([[42, 16], [34, 6], [20, 8], [12, 20]], 3, RED); const p = K.P('M34 10 L52 10 L53 32 L70 38 L72 86 L58 86 C58 72 32 72 30 86 L15 86 L17 38 L33 32Z'); K.solid(p, c, { mat: 'metal', bevel: 5 }); K.line(K.P('M37 14 L49 14 L50 35 L66 41 L68 82 L62 82 C60 66 28 66 26 82 L19 82 L21 41 L36 35Z'), K.shade(c, .55), 1.5); K.line(K.P('M37.8 14.8 L49.8 14.8 L50.8 35.8 L66.8 41.8 L68.8 82'), K.al('#fff0b0', .7), 1);
  K.line(K.P('M43.5 28 L43.5 64'), K.shade(c, .55), 1.8); K.marks(24, 41, 18, 24, K.shade(c, .7), { rows: 1, lw: 2.8 }); K.marks(46, 41, 18, 24, K.shade(c, .7), { rows: 1, lw: 2.8 }); K.fill(K.ell(43.5, 20, 4), '#1a1218'); K.line(K.ell(43.5, 20, 4), '#f0cc70', 1.4); K.clip(p, () => { K.soft(20, 80, 13, '#4c9c80', .85); K.soft(66, 44, 9, '#4c9c80', .7); }); K.rope([[43, 20], [40, 12], [42, 6]], 3, RED); K.tassel(12, 20, 20, 9, RED); K.spark(30, 42, 8, '#fff0b8');
}, { fit: .95 });

// ===== 10. 妖核 (99-yaohe.js keeps its cores outside the bag; ids for its panel: yh_core_0 領主 … yh_core_3 世界) =====
const YC = ['#8fb35a', '#a468e0', '#e8924a', '#e0403c'];
YC.forEach((c, t) => def('yh_core_' + t, (g, K) => {
  K.shadow(50, 91, 28, 6); K.glow(50, 52, 34 + t * 5, c, .4 + t * .1); const horn = '#4a3c44';
  if (t > 2) for (const a of [-60, -30, 0, 30, 60]) K.tube([[50 + a * .3, 40], [50 + a * .55, 22], [50 + a * .72, 6 + Math.abs(a) * .24]], 0, 0, '#e4d4b0', { w: q => 9 * (1 - q) + .8 });
  if (t > 0) for (const s of [-1, 1]) K.tube([[50 + s * 20, 36], [50 + s * 39, 28], [50 + s * 36, 8]], 0, 0, horn, { w: q => (9 + t) * (1 - q) + .8 });
  if (t > 1) for (const s of [-1, 1]) K.tube([[50 + s * 24, 66], [50 + s * 44, 68], [50 + s * 46, 48]], 0, 0, horn, { w: q => 9 * (1 - q) + .8 });
  K.solid(K.blob([[50, 22], [70, 26], [82, 46], [80, 70], [64, 87], [50, 90], [36, 87], [20, 70], [18, 46], [30, 26]]), '#5c4c50', { mat: 'stone', bevel: 9, in() { for (const d of ['M20 60 Q30 66 30 82', 'M80 60 Q70 66 70 82', 'M34 24 Q34 32 24 40', 'M66 24 Q66 32 76 40']) K.line(K.P(d), K.al(c, .8), 1.6); } });
  K.gem([[50, 32], [66, 40], [71, 57], [62, 74], [50, 79], [38, 74], [29, 57], [34, 40]], c, { table: .58, glow: K.lit(c, .7) }); K.fill(K.ell(50, 56, 3 + t * .5, 13), INK); K.line(K.P('M48.6 48 L48.6 58'), K.al('#ffffff', .8), 1.1); K.spark(40, 44, 6 + t); if (t) K.motes(3 + t * 3, K.lit(c, .4), 12, 8, 88, 88);
}, { fit: t > 1 ? .93 : 1, grade: t + 2, name: ['領主妖核', '妖王妖核', '首領妖核', '世界妖核'][t] }));
