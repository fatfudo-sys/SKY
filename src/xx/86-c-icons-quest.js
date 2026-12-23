// 86-c-icons-quest.js — 物品圖像（三）：任務物品（包裹、書信、令牌、印、佩、旗、圖、鑰、殘卷），貨幣（銅錢、靈石）與道具頁分類圖示（ui_*）
// Kit and rules: 86-a-item-icons.js, docs/modules/icons.md. Coordinates are in the 100×100 design box; tokens are drawn around (0, 0) inside K.at.
const XX = window.XX; if (!XX || !XX.itemIcons) return;
const def = XX.itemIcons.def, TAU = Math.PI * 2;
const GOLD = '#d9a441', RED = '#b8332c', PAPER = '#ecdcb4', WOOD = '#8f5a30', JADE = '#5fb08a', IRON = '#4a4650', BLOOD = '#8e1418';

// ===== shared pieces =====
/** Engraved line: dark groove with a lit lower lip. */
const cut = (K, d, c, w, p) => { p = p || K.P(d); K.at(.7, .8, 0, 1, () => K.line(p, K.al(K.lit(c, .7), .65), w)); K.line(p, K.shade(c, .68), w); };
/** Raised line: shadow below, body, lit crest. */
const raise = (K, d, c, w, p) => { p = p || K.P(d); K.at(.8, 1, 0, 1, () => K.line(p, K.al(K.shade(c, .85), .7), w + .6)); K.line(p, c, w); K.at(-.3, -.4, 0, 1, () => K.line(p, K.lit(c, .6), w * .4)); };
/** Real hole through everything painted so far. */
const hole = (K, p) => { const g = K.g; g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(p); g.restore(); };
/** Plate with a rim: outline d around (0, 0), rim colour, face colour, face scale. */
const plate = (K, d, rim, face, s, o) => { o = o || {}; const p = K.P(d); K.solid(p, rim, { mat: o.rm || 'metal', bevel: o.rb || 4 }); K.at(o.x || 0, o.y || 0, 0, s, () => K.solid(p, face, Object.assign({ bevel: 4 }, o))); };
/** Cord loop above a token, hole at (x, y). */
const loop = (K, x, y, h, w, c) => K.rope([[x, y], [x - w, y - h * .55], [x, y - h], [x + w, y - h * .55], [x, y]], 2.8, c);
/** Bead and tassel. */
const drop = (K, x, y, len, c, bead) => { K.rope([[x, y - 5], [x, y + 3]], 2.2, c); K.ball(x, y + 4, 3.8, bead || GOLD, { gloss: .8 }); K.tassel(x, y + 7, len, 10, c); };
/** Straight sword, point up, centred on (x, y). */
const sword = (K, x, y, rot, L, w, c, hilt) => K.at(x, y, rot, 1, () => {
  const t = -L * .62, b = L * .16;
  K.solid(K.P(`M0 ${t} L${w} ${t + w * 2} L${w * .8} ${b} L${-w * .8} ${b} L${-w} ${t + w * 2}Z`), c, { mat: 'metal', bevel: 1 }); K.fill(K.P(`M0 ${t + 1} L${w * .9} ${t + w * 2} L${w * .7} ${b} L0 ${b}Z`), K.al(K.shade(c, .5), .55)); K.line(K.P(`M0 ${t + 3} L0 ${b}`), K.lit(c, .75), .8);
  K.tube([[0, b], [0, L * .34]], w * 1.1, w, '#4c2c26', { n: 4 }); K.solid(K.P(`M${-w * 2.6} ${b - 3} Q0 ${b + 1} ${w * 2.6} ${b - 3} L${w * 2} ${b + 3} Q0 ${b + 5} ${-w * 2} ${b + 3}Z`), hilt || GOLD, { mat: 'metal', bevel: 1.5 }); K.ball(0, L * .36, w * 1.1, hilt || GOLD);
});
/** Cloud scroll motif, w wide, engraved. */
const curl = (K, x, y, s, c, w) => K.at(x, y, 0, s, () => raise(K, 'M-12 4 L12 4 M-12 4 C-18 -2 -10 -9 -6 -3 C-5 0 -9 1 -9 -1 M-6 -3 C-4 -13 8 -12 7 -3 C6 1 1 0 3 -3 M7 -3 C12 -9 18 0 12 4', c, w || 1.8));
/** Torn sheet: list of outline points roughened on chosen sides is written by hand; this paints aged paper with a scorched edge. */
const sheet = (K, p, c, burn, inn) => K.solid(p, c || PAPER, { mat: 'paper', bevel: 5, in() { K.line(p, K.al(burn || '#6a4420', .35), 9); K.line(p, K.al(burn || '#4a2a14', .5), 4); if (inn) inn(); } });
const splat = (K, x, y, r, c) => { const g = K.g; g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, q = r * K.rr(.7, 1.15); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); for (let i = 0; i < 7; i++) { const a = K.rr(0, TAU), q = r * K.rr(1.3, 2.1); g.beginPath(); g.arc(x + Math.cos(a) * q, y + Math.sin(a) * q, r * K.rr(.08, .22), 0, TAU); g.fill(); } };

// ===== 1. 第零章：鎮上雜務 =====
// 鏢局包裹: indigo cloth bundle, knotted, with the escort house's pennant
def('parcel', (g, K) => {
  const c = '#3f6688'; K.shadow(50, 88, 42, 7);
  K.tube([[34, 56], [27, 8]], 3.4, 3, WOOD, { n: 4 }); K.solid(K.P('M27 8 L56 13 L30 30Z'), RED, { bevel: 4 }); K.line(K.P('M27 8 L56 13 L30 30'), '#f0c050', 2); K.ball(27, 6.8, 3, GOLD);
  K.solid(K.blob([[10, 62], [24, 47], [50, 42], [76, 47], [90, 62], [91, 78], [74, 89], [26, 89], [9, 78]]), c, { bevel: 14, in() {
    for (let i = 0; i < 26; i++) { const x = K.rr(12, 90), y = K.rr(52, 88); g.fillStyle = K.al('#c8dce8', .5); g.fillRect(x, y, 2.2, 1); g.fillRect(x + .6, y - .6, 1, 2.2); }
    K.folds([[46, 46, 30, 56, 16, 76], [48, 47, 40, 64, 36, 86], [54, 46, 72, 56, 84, 74], [52, 47, 62, 64, 68, 86]], c, 3); } });
  K.solid(K.P('M8 70 Q50 84 92 70 L92 75 Q50 90 8 75Z'), K.shade(c, .25), { bevel: 2 });
  K.solid(K.P('M46 48 C36 34 30 28 16 30 C22 34 20 38 14 42 C24 42 32 48 44 52Z'), K.lit(c, .1), { bevel: 4, in() { K.folds([[44, 48, 34, 38, 20, 33], [44, 50, 34, 44, 20, 40]], c, 2); } });
  K.solid(K.P('M54 48 C52 34 56 24 68 14 C68 22 72 24 80 25 C72 30 66 40 60 52Z'), K.lit(c, .06), { bevel: 4, in() { K.folds([[55, 48, 58, 32, 68, 20], [58, 50, 64, 36, 76, 27]], c, 2); } });
  K.solid(K.blob([[40, 41], [48, 36], [57, 40], [59, 48], [50, 53], [40, 49]]), c, { bevel: 5, in() { K.folds([[44, 40, 47, 45, 44, 51], [53, 39, 52, 45, 55, 50]], c, 1.6); } });
  K.at(33, 67, -8, 1, () => { K.solid(K.P('M-9 -8 L9 -8 L9 11 L-9 11Z'), PAPER, { mat: 'paper', bevel: 2 }); K.marks(-7, -7, 14, 17, '#7a1f1a', { rows: 2 }); });
});
// 貨箱: plank crate bound with rope, straw under the lid
def('crate', (g, K) => {
  const c = '#a9743e'; K.shadow(52, 90, 44, 7);
  const F = K.P('M8 42 L56 53 L56 94 L8 80Z'), S = K.P('M56 53 L93 38 L93 74 L56 94Z');
  K.solid(F, c, { mat: 'wood', bevel: 4 }); K.solid(S, K.shade(c, .3), { mat: 'wood', bevel: 4 });
  for (const q of ['M8 55 L56 67', 'M8 67.5 L56 80.5', 'M56 67 L93 50', 'M56 80.5 L93 62']) cut(K, q, c, 1.4);
  for (const d of ['M8 42 L17 44 L17 82.6 L8 80Z', 'M47 51 L56 53 L56 94 L47 91.4Z']) K.solid(K.P(d), K.lit(c, .14), { mat: 'wood', vert: 1, bevel: 2.5 }); K.solid(K.P('M56 53 L63 50 L63 90 L56 94Z'), K.shade(c, .2), { bevel: 2 }); K.solid(K.P('M86 41 L93 38 L93 74 L86 78Z'), K.shade(c, .3), { bevel: 2 });
  for (const q of [[12, 47], [12, 77], [51.5, 57], [51.5, 87]]) K.ball(q[0], q[1], 1.6, '#4a4650');
  for (let i = 0; i < 26; i++) { const t = i / 26; K.bit(12 + t * 78, 40 + (t < .55 ? t * 18 : (1 - t) * 20) + K.rr(-1, 3), K.rr(40, 150), K.rr(8, 14), 1.8, i % 2 ? '#e0c060' : '#b89038'); }
  K.solid(K.P('M5 38 L44 24 L96 34 L57 49Z'), K.lit(c, .2), { mat: 'wood', bevel: 4 }); K.solid(K.P('M5 38 L57 49 L57 54 L5 43Z'), c, { bevel: 1.5 }); K.solid(K.P('M57 49 L96 34 L96 39 L57 54Z'), K.shade(c, .3), { bevel: 1.5 }); cut(K, 'M22 32 L76 42', c, 1.2);
  K.rope([[31, 86], [31, 46], [31, 43], [70, 29], [74, 32], [74, 82]], 4, '#d8bc80'); K.rope([[31, 44], [24, 37], [36, 36], [31, 44]], 3, '#d8bc80'); K.rope([[31, 44], [40, 40], [42, 48], [31, 44]], 3, '#d8bc80');
  K.at(33, 66, 13, 1, () => { K.solid(K.P('M-9 -9 L9 -9 L9 9 L-9 9Z'), RED, { mat: 'paper', bevel: 2 }); K.marks(-7, -8, 14, 16, '#f4d890', { rows: 1, lw: 2 }); });
}, { fit: .95 });
// 薦書: letter in a long envelope, name strip, vermilion seal
def('letter', (g, K) => {
  K.shadow(52, 91, 32, 6); K.at(52, 50, 9, 1, () => {
    K.at(3, -5, 7, 1, () => { K.solid(K.P('M-22 -40 L22 -40 L22 20 L-22 20Z'), '#f8efd6', { mat: 'paper', bevel: 3 }); K.marks(-18, -39, 36, 14, K.al('#2a2024', .75), { cols: 5, rows: 1 }); });
    K.solid(K.P('M-27 -27 L27 -27 L27 40 L-27 40Z'), '#d9b878', { mat: 'paper', bevel: 7 });
    K.solid(K.P('M-27 -27 L27 -27 L17 -13 L-17 -13Z'), '#c6a262', { mat: 'paper', bevel: 3 });
    K.solid(K.P('M-9 -17 L9 -17 L9 33 L-9 33Z'), '#c23a2c', { mat: 'paper', bevel: 2 }); K.solid(K.P('M-6.4 -14 L6.4 -14 L6.4 30 L-6.4 30Z'), '#f6ead0', { mat: 'paper', bevel: 1 }); K.marks(-6, -13, 12, 40, '#1f181c', { rows: 3, lw: 2 });
    K.solid(K.blob([[-6, -28], [6, -28], [9, -20], [5, -11], [-5, -11], [-9, -20]]), '#c2281e', { bevel: 4, gloss: .5 }); K.line(K.P('M-3 -23 L3 -23 M0 -25 L0 -15 M-4 -18 L4 -18'), '#ffb48a', 1.2);
    K.line(K.rrect(12, 27, 10, 9, 1), '#b8281e', 1.6); K.line(K.P('M15 30 L19 30 M17 29 L17 34 M15 33 L19 33'), '#b8281e', 1.1);
  });
});
// 問道牌: narrow competitor's tag — carved stair climbing to a gate
def('token', (g, K) => {                                               // 山門一座、石階三級，其餘留白
  const c = '#b27a42'; K.shadow(50, 92, 24, 5); loop(K, 50, 19, 17, 9, '#6a7f8c'); K.at(50, 52, -5, 1, () => {
    K.solid(K.P('M-14 -37 L14 -37 L25 -26 L25 38 L19 43 L-19 43 L-25 38 L-25 -26Z'), c, { mat: 'wood', vert: 1, bevel: 8 }); cut(K, 'M-11 -32 L11 -32 L20 -23 L20 36 L17 38 L-17 38 L-20 36 L-20 -23Z', c, 1.4); K.fill(K.ell(0, -30, 3, 2.8), '#2a1812');
    K.soft(0, 6, 18, '#fff0c0', .85, 1.2); for (const s of [-1, 1]) K.solid(K.P(`M${s * 9} -4 L${s * 13.4} -4 L${s * 13.4} 26 L${s * 9} 26Z`), '#7c2c20', { bevel: 1.6 }); K.solid(K.P('M-15 -3 L15 -3 L15 2 L-15 2Z'), '#c89a48', { bevel: 1 });
    K.solid(K.P('M-20 -4 C-13 -7 -9 -12 -7 -18 L7 -18 C9 -12 13 -7 20 -4 L18 0 Q0 -6 -18 0Z'), '#3f746e', { bevel: 2.4 }); [[16, 29], [12, 24], [8, 19]].forEach((q, i) => K.solid(K.P(`M${-q[0]} ${q[1]} L${q[0]} ${q[1]} L${q[0] + 1} ${q[1] + 6} L${-q[0] - 1} ${q[1] + 6}Z`), i % 2 ? '#dcc49c' : '#ecd8b0', { bevel: 1.2 }));
  });
  K.rope([[50, 19], [58, 24], [72, 28], [81, 40]], 2.2, '#6a7f8c'); K.ball(81, 42, 4.4, '#d8e0d8', { gloss: .9 }); K.tassel(81, 46, 18, 7, '#4f7f7a');
});
// 驅妖艾香: three moxa rolls tied together, one lit, leaf in front
def('moxa', (g, K) => {
  K.shadow(50, 90, 36, 6); K.glow(28, 20, 24, '#ff8a3a', .7);
  const roll = (x0, y0, x1, y1, lit) => { const c = '#d8c79a'; K.tube([[x0, y0], [x1, y1]], 15, 15, c, { n: 4 }); const dx = (x1 - x0) / 70, dy = (y1 - y0) / 70; for (let i = 0; i < 6; i++) { const x = x0 + (x1 - x0) * (i + .7) / 6.4, y = y0 + (y1 - y0) * (i + .7) / 6.4; K.line(K.P(`M${x - 7.4 * dy - 1} ${y + 7.4 * dx} L${x + 7.4 * dy + 1} ${y - 7.4 * dx - 4}`), K.al('#8a6c3c', .55), 1); }
    K.solid(K.ell(x1, y1, 7.6, 5.4), '#6f8248', { bevel: 1 }); if (lit) { K.solid(K.ell(x1, y1 - 1, 7.4, 5.4), '#f0601c', { hi: '#ffe08a', lo: '#a82410', bevel: 1 }); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffd870' : '#5a4a44'; g.beginPath(); g.arc(x1 + K.rr(-5, 5), y1 + K.rr(-4, 2), 1, 0, TAU); g.fill(); } } else for (let i = 0; i < 9; i++) K.bit(x1 + K.rr(-4, 4), y1 + K.rr(-2, 3), K.rr(0, 360), 4, 1.6, i % 2 ? '#a8bc70' : '#4c5c30'); };
  roll(34, 86, 72, 20); roll(66, 86, 28, 20, 1); roll(50, 90, 50, 16);
  K.rope([[34, 58], [50, 64], [67, 57]], 4, RED); K.rope([[34, 63], [50, 69], [66, 62]], 4, RED);
  for (const q of [[20, 36], [62, 34], [100, 24], [-14, 26]]) K.leaf(56, 84, q[0], q[1], 13, '#6f9058', { serr: 4, lobe: .5, vein: 4, tip: '#b8cfa0' });
  K.smoke([[28, 14], [20, 6], [30, 0], [22, -8]], 6, '#e8e4dc', .4); K.motes(4, '#ffb060', 18, 4, 40, 22);
}, { fit: .92, dy: 4 });

// ===== 2. 紙與卷 =====
const figure = (K, x, y, s, c) => K.at(x, y, 0, s, () => { // seated figure with meridian points
  K.solid(K.P('M-4 -11 C-13 -8 -15 2 -17 12 L17 12 C15 2 13 -8 4 -11Z'), '#8fa09a', { bevel: 3 }); K.solid(K.P('M-21 16 C-14 7 14 7 21 16 C12 23 -12 23 -21 16Z'), '#6f8580', { bevel: 3 }); K.solid(K.ell(0, -17, 5.4, 6), '#e8c8a0', { bevel: 2 }); K.fill(K.P('M-5.4 -18 C-6 -26 6 -26 5.4 -18 C2 -21 -2 -21 -5.4 -18Z M-2 -23 L2 -23 L1.6 -28 L-1.6 -28Z'), c); K.line(K.P('M-4 -11 C-13 -8 -15 2 -17 12 M4 -11 C13 -8 15 2 17 12 M-8 -2 C-8 4 -8 8 -4 11 L4 11 C8 8 8 4 8 -2 M-4 -11 L2 -3 M4 -11 L-2 0'), c, 1.5);
  K.line(K.P('M0 -8 L0 11 M0 -4 L-11 0 M0 -4 L11 0'), '#c8281e', 1.2); for (const q of [[0, -8], [0, -1], [0, 9], [-11, 0], [11, 0]]) K.ball(q[0], q[1], 2.1, '#d8301e', { gloss: .3 });
});
// 秘籍殘頁: one page torn from a manual, breathing chart
def('it_38', (g, K) => {
  K.shadow(50, 91, 34, 6); K.at(50, 50, -7, 1, () => {
    sheet(K, K.P('M-30 -40 L-10 -42 L22 -39 L33 -40 L33 14 L28 18 L31 25 L20 30 L15 40 L4 34 L-6 42 L-16 36 L-22 41 L-31 38 L-28 28 L-32 20 L-27 8 L-32 -2 L-28 -14 L-32 -24Z'), '#e2c88c', '#3a1c0c', () => {
      g.fillStyle = K.al('#fff2c8', .5); g.fillRect(-20, -32, 34, 50); figure(K, -3, -1, 1.12, '#33241c'); K.marks(18, -34, 12, 44, K.al('#2a1c18', .85), { rows: 5, lw: 1.4 }); });
    K.solid(K.P('M33 -40 L33 -25 L20 -39Z'), '#c8a864', { bevel: 1.5 });
  });
});
// 散修手札: stitched pocket notebook, claw-ripped cover
def('q_rogue_note', (g, K) => {
  const c = '#56707a'; K.shadow(50, 90, 36, 7); K.at(51, 50, 10, 1, () => {
    K.solid(K.P('M-27 -34 L31 -34 L33 42 L-25 42Z'), '#c9b284', { mat: 'paper', bevel: 2 }); for (let i = 0; i < 4; i++) K.line(K.P(`M${32 - i * .6} ${-30 + i} L${33 - i * .8} ${40 - i}`), K.al('#6a4c28', .6), .7);
    K.solid(K.P('M-29 -38 L27 -38 L29 -16 L20 -10 L27 -2 L16 6 L24 14 L22 24 L29 30 L29 38 L-27 38Z'), c, { bevel: 6, in() { for (let i = 0; i < 40; i++) { g.fillStyle = K.al(i % 2 ? '#20303a' : '#a8c0c4', .22); g.fillRect(K.rr(-29, 29), K.rr(-38, 38), 5, .7); } K.soft(14, 28, 16, '#2a1c14', .5); } });
    K.marks(16, -8, 13, 28, K.al('#2a1c18', .8), { rows: 4 });
    K.solid(K.P('M-12 -30 L3 -30 L3 4 L-12 4Z'), '#ecdcb4', { mat: 'paper', bevel: 2 }); K.marks(-11, -29, 13, 31, '#241a1c', { rows: 3, lw: 2 });
    for (const y of [-30, -14, 2, 18, 32]) K.line(K.P(`M-28 ${y} L-20 ${y}`), '#efe2c0', 1.8); K.line(K.P('M-20 -37 L-20 37'), '#efe2c0', 1.8);
    for (const x of [0, 9, 18]) { K.solid(K.P(`M${x - 6} 8 Q${x - 1} 22 ${x - 9} 39 Q${x + 5} 24 ${x - 6} 8Z`), '#e2cf9c', { hi: '#8a6a40', lo: '#f0e0b4', bevel: 1.5 }); }
    splat(K, -10, 26, 4.4, K.al(BLOOD, .85));
  });
});
// 血書殘卷: hand scroll half unrolled, blood writing, a palm print, burnt tail
def('q2_parents_diary', (g, K) => {
  K.shadow(50, 91, 38, 6); K.glow(50, 56, 44, '#c83a2a', .3); K.at(50, 50, 5, 1, () => {
    sheet(K, K.P('M-31 -30 L31 -30 L30 6 L33 18 L24 24 L28 33 L15 31 L9 42 L0 34 L-9 40 L-15 30 L-24 36 L-28 24 L-33 16 L-30 4Z'), '#dcc490', '#24100a', () => {
      K.marks(-27, -22, 54, 32, K.al('#a01418', .95), { cols: 5, rows: 3, lw: 2 });
      K.at(10, 16, 14, 1, () => { g.fillStyle = K.al('#8a1014', .85); g.beginPath(); g.ellipse(0, 4, 7.4, 7, 0, 0, TAU); g.fill(); for (const q of [[-6, -2, -24, 10], [-2.4, -4, -8, 13], [1.6, -4, 4, 13], [5.4, -2, 16, 11], [-7, 5, -66, 9]]) K.at(q[0], q[1], q[2], 1, () => { g.beginPath(); g.ellipse(0, -q[3] * .5, 1.9, q[3] * .55, 0, 0, TAU); g.fill(); }); });
      splat(K, -20, 16, 4, K.al('#7a0c10', .8)); });
    K.solid(K.P('M-33 -40 Q0 -36 33 -40 L33 -28 Q0 -23 -33 -28Z'), '#cbb07a', { mat: 'paper', bevel: 5 });
    for (const s of [-1, 1]) { K.tube([[s * 33, -34], [s * 41, -34]], 8, 8, '#6a2a22', { n: 3 }); K.ball(s * 42, -34, 4.6, '#7a3228'); }
    K.rope([[14, -38], [16, -28], [12, -20], [18, -10]], 2.4, '#6f7f9c'); K.rope([[14, -38], [22, -28], [25, -16]], 2.4, '#6f7f9c');
  }); K.motes(6, '#ff7a3a', 16, 74, 86, 96);
});
// 靈脈輿圖: open map, ink ranges, glowing veins and pins
def('q2_vein_map', (g, K) => {
  K.shadow(50, 87, 44, 6); K.glow(50, 50, 46, '#58d0e0', .3); K.at(50, 50, -4, 1, () => {
    K.solid(K.P('M-36 -30 Q-18 -34 0 -30 Q18 -26 36 -30 L36 28 Q18 32 0 28 Q-18 24 -36 28Z'), '#e8d6a6', { mat: 'paper', bevel: 5, in() {
      for (const q of [[-22, -8, 13], [-9, -14, 17], [8, -9, 12], [24, -14, 15], [20, 16, 9], [-26, 20, 9]]) { const [x, y, s] = q; K.fill(K.P(`M${x - s} ${y + s * .5} L${x - s * .3} ${y - s * .5} L${x} ${y - s * .9} L${x + s * .35} ${y - s * .3} L${x + s} ${y + s * .5}Z`), K.lin(x - s, y - s, x + s * .6, y + s * .5, 0, '#8fa48a', .5, '#4c6a60', 1, K.al('#e8d6a6', .1))); K.line(K.P(`M${x - s} ${y + s * .5} L${x - s * .3} ${y - s * .5} L${x} ${y - s * .9} L${x + s * .35} ${y - s * .3} L${x + s} ${y + s * .5} M${x} ${y - s * .9} L${x - 2} ${y}`), '#2a3430', 1.2); } } });
    const v = K.P('M-34 6 C-22 10 -16 2 -4 8 C8 14 14 2 34 8 M-4 8 C-6 18 -16 16 -20 26 M10 8 C12 18 6 20 4 28'); K.line(v, '#1c5a78', 4.4); K.beam(v, '#28b0d8', 1.7);
    for (const q of [[-4, 8, '#e8402a'], [22, 6, '#e8402a'], [-19, 23, '#f0b030']]) { K.ball(q[0], q[1], 4, q[2], { gloss: .8 }); }
    for (const s of [-1, 1]) { K.tube([[s * 38, -36], [s * 38, 34]], 10, 10, '#d4bc84', { n: 4 }); for (const y of [-38, 35]) K.solid(K.rrect(s * 38 - 5, y - 4, 10, 9, 2), '#7a3a26', { mat: 'metal', bevel: 2 }); }
  });
});
// 血魔密令: black folded dispatch, blood seal, red writing burning through
def('q_secret_order', (g, K) => {
  const c = '#332c38'; K.shadow(50, 90, 36, 6); K.glow(50, 50, 48, '#d01c24', .45); K.at(50, 50, -10, 1, () => {
    K.solid(K.P('M-34 -24 L34 -24 L34 30 L-34 30Z'), c, { mat: 'paper', bevel: 6, hi: '#5c5064' });
    K.solid(K.P('M-34 30 L-34 -24 L-6 4Z'), '#413848', { bevel: 3 }); K.solid(K.P('M34 30 L34 -24 L6 4Z'), '#2a2430', { bevel: 3 }); K.solid(K.P('M-34 30 L0 0 L34 30Z'), '#383040', { bevel: 4 });
    K.solid(K.P('M-35 -25 L35 -25 L3 12 L-3 12Z'), '#4a4052', { bevel: 5, hi: '#766684' }); K.line(K.P('M-30 -22 L0 9 L30 -22'), '#a81c22', 1.6);
    for (const s of [-1, 1]) K.line(K.P(`M${s * 28} 6 L${s * 28} 24 M${s * 24} 12 L${s * 31} 12 M${s * 24} 19 L${s * 31} 19`), '#c82828', 1.6);
    K.solid(K.blob([[-13, 2], [-7, -7], [4, -9], [13, -2], [13, 9], [7, 16], [8, 25], [4, 26], [2, 18], [-7, 16], [-14, 11]]), '#b01820', { bevel: 5, gloss: .8 });
    K.at(0, 4, 0, 1, () => { K.fill(K.P('M-8 -7 L-3 -3 L3 -3 L8 -7 L6 3 L0 8 L-6 3Z'), '#5a0a10'); K.fill(K.P('M-4.6 -.6 L-1 1.4 L-4 2.4Z M4.6 -.6 L1 1.4 L4 2.4Z'), '#ffb060'); });
  }); K.motes(6, '#ff4a3a', 12, 14, 88, 86);
});
// 附屬大比請帖: red folding card with gold corners and a knot
def('q2_t2_invite', (g, K) => {
  K.shadow(50, 89, 38, 7); K.at(48, 48, -6, 1, () => {
    K.solid(K.P('M-6 -34 L36 -28 L36 36 L-6 34Z'), '#f2e2bc', { mat: 'paper', bevel: 3 }); K.marks(12, -25, 22, 54, K.al('#2a2024', .8), { cols: 2, rows: 5 });
    K.solid(K.P('M-34 -32 L12 -38 L12 36 L-34 40Z'), '#c02a24', { mat: 'paper', bevel: 6 }); cut(K, 'M-30 -28 L8 -33 L8 32 L-30 36Z', GOLD, 1.6);
    for (const q of [[-30, -28, 1, 1], [8, -33, -1, 1], [-30, 36, 1, -1], [8, 32, -1, -1]]) K.solid(K.P(`M${q[0]} ${q[1]} L${q[0] + 10 * q[2]} ${q[1] - q[2]} L${q[0]} ${q[1] + 10 * q[3]}Z`), GOLD, { mat: 'metal', bevel: 1 });
    K.solid(K.ell(-11, 1, 14, 15), GOLD, { mat: 'metal', bevel: 3 }); K.solid(K.ell(-11, 1, 11, 12), '#8e1c1c', { bevel: 2 }); sword(K, -11, 4, 38, 25, 1.9, '#f2dca0'); sword(K, -11, 4, -38, 25, 1.9, '#f2dca0');
  }); K.rope([[59, 47], [67, 43], [71, 50], [62, 54], [59, 47]], 2.8, GOLD); K.rope([[60, 51], [67, 58], [69, 64]], 2.8, GOLD); K.tassel(69, 63, 22, 10, GOLD);
});
// 師尊玉簡: rolled jade slips, gold cord, writing alight on the open leaf
def('q_master_scroll', (g, K) => {
  const c = '#8fd0b0'; K.shadow(50, 89, 42, 7); K.glow(56, 44, 46, '#8affd0', .5); K.at(50, 50, -8, 1, () => {
    for (let i = 5; i >= 0; i--) { const x = -8 + i * 8.6, y = -i * 1.4; K.solid(K.P(`M${x} ${-28 + y} L${x + 7.8} ${-29.4 + y} L${x + 7.8} ${33 + y} L${x} ${34.4 + y}Z`), i % 2 ? c : K.lit(c, .15), { mat: 'jade', bevel: 2 }); K.marks(x + .4, -18 + y, 7, 40, '#fff4b0', { rows: 4, lw: 1.5 }); }
    for (const y of [-22, 25]) K.rope([[-8, y], [18, y - 4], [45, y - 8]], 2.4, GOLD);
    K.lathe(-20, [[-34, 15], [37, 15]], c, { sq: .36, hard: 1, in() { for (const q of [-30, -24.5, -17, -9.5, -5]) { K.line(K.P(`M${q} -36 L${q} 44`), K.shade(c, .6), 1.4); K.line(K.P(`M${q + 1.2} -36 L${q + 1.2} 44`), K.lit(c, .7), .9); } } });
    K.solid(K.ell(-20, -34, 15, 5.6), K.lit(c, .3), { bevel: 1 }); { const a = []; for (let i = 0; i < 26; i++) { const t = i / 25, r = 13 * (1 - t * .85); a.push([-20 + Math.cos(t * 15) * r, -34 + Math.sin(t * 15) * r * .36]); } K.line(K.poly(a, true), K.shade(c, .65), 1.3); }
    for (const y of [-22, 25]) K.rope([[-35, y], [-20, y + 6], [-5, y]], 3, GOLD);
    K.solid(K.ell(-20, 6, 8, 9), GOLD, { mat: 'metal', bevel: 2 }); K.ball(-20, 6, 5, '#e85030', { gloss: .9 });
  }); K.spark(72, 30, 8, '#e0fff0'); K.motes(6, '#b0ffd8', 44, 10, 94, 70);
}, { fit: .95 });
// 仙門論劍玉牒: concertina of white jade leaves, gold frame, crossed swords on the first
def('q2_t1_invite', (g, K) => {
  K.shadow(50, 88, 44, 7); K.glow(50, 46, 48, '#ffe28a', .6); const c = '#e4ead8';
  const L = [[8, 34, 28, 24], [36, 24, 27, 34], [63, 34, 28, 24]];
  L.forEach((q, i) => { const [x, y0, w, y1] = q, h = 50, p = K.P(`M${x} ${y0} L${x + w} ${y1} L${x + w} ${y1 + h} L${x} ${y0 + h}Z`), f = K.P(`M${x + 3.4} ${y0 + 4 + (y1 - y0) * .1} L${x + w - 3.4} ${y1 + 4 - (y1 - y0) * .1} L${x + w - 3.4} ${y1 + h - 4 - (y1 - y0) * .1} L${x + 3.4} ${y0 + h - 4 + (y1 - y0) * .1}Z`); K.solid(p, i === 1 ? '#b8842c' : GOLD, { mat: 'metal', bevel: 3 }); K.solid(f, i === 1 ? K.shade(c, .14) : c, { mat: 'jade', bevel: 3 }); });
  sword(K, 22, 58, 28, 38, 2.4, '#7fb8e0'); sword(K, 22, 58, -28, 38, 2.4, '#7fb8e0'); K.marks(40, 33, 19, 40, '#8a5a18', { cols: 2, rows: 4, lw: 1.7 });
  K.solid(K.ell(77, 54, 9.6, 10.6), RED, { bevel: 2 }); K.line(K.P('M72 50 L82 50 M77 46 L77 62 M72 56 L82 56 M72 61 L82 61'), '#ffdca0', 1.6);
  for (const x of [36, 63]) for (const y of [38, 66]) K.ball(x, y - (x > 50 ? 1 : 1), 2.6, GOLD); K.cloud(23, 93, 40, '#e8dcc4'); K.cloud(80, 94, 34, '#dccdb4'); K.spark(34, 24, 8, '#fff2c0');
}, { fit: .95 });

// ===== 3. 旗 =====
// 蝕靈陣旗: torn black pennant on a bone staff, driven into cracked ground
def('q_corrupt_flag', (g, K) => {
  K.shadow(42, 91, 30, 6); K.glow(56, 40, 44, '#8a3ac8', .55); const c = '#3c2438';
  K.solid(K.P('M14 88 L22 78 L38 74 L56 80 L64 89 L42 94Z'), '#4a4048', { mat: 'stone', bevel: 5 }); K.beam(K.P('M28 86 L36 82 L34 78 M36 82 L48 86 L54 84'), '#a838e0', 1);
  K.tube([[38, 84], [30, 10]], 5, 4.4, '#d8cbaa', { n: 6 }); for (const y of [30, 52, 70]) K.solid(K.ell(30 + (y - 10) * .108, y, 4.2, 2.4), '#c0b08a', { bevel: 1 });
  K.solid(K.P('M31 13 C46 8 58 20 74 15 C82 13 88 16 94 13 L84 26 L90 30 L76 35 L80 43 L68 42 L66 54 L58 48 L52 60 L46 52 L36 58 L34.6 40Z'), c, { bevel: 6, hi: '#6a4060', in() { K.folds([[44, 10, 50, 30, 42, 56], [60, 16, 64, 30, 56, 48], [76, 14, 74, 24, 76, 36]], c, 3); K.line(K.P('M31 16 C46 11 58 23 74 18 C82 16 88 19 94 16'), '#a01c28', 2.6); } });
  K.at(52, 33, 6, 1, () => { K.line(K.P('M-9 -6 L0 11 L9 -6 M-12 2 Q0 -14 12 2 Q0 12 -12 2Z'), '#e02c34', 2.2); K.ball(0, 1, 3.4, '#ffb040', { gloss: .6 }); });
  hole(K, K.blob([[68, 27], [72, 25], [74, 29], [70, 31]]));
  K.at(30, 9, -4, 1, () => { K.solid(K.blob([[-8, -2], [-5, -9], [5, -9], [8, -2], [4, 3], [4, 7], [-4, 7], [-4, 3]]), '#e4d8b8', { bevel: 3 }); K.fill(K.P('M-6 -3 L-1.4 -1.6 L-4 1.6Z M6 -3 L1.4 -1.6 L4 1.6Z'), '#7a1018'); });
  K.smoke([[60, 58], [70, 66], [62, 76], [74, 84]], 7, '#9a50d8', .35); K.motes(7, '#d070ff', 40, 50, 92, 86);
}, { dy: 2, fit: .95 });
// 奪脈陣旗: tall sect banner on a spear, planted in a glowing array disc
def('q2_annex_flag', (g, K) => {
  K.shadow(46, 91, 34, 6); K.glow(38, 84, 34, '#50d8ff', .7); const c = '#2c5f9e';
  K.solid(K.ell(38, 84, 30, 9), '#b0bcc4', { mat: 'metal', bevel: 3 }); K.solid(K.ell(38, 83, 23, 6.4), '#1f4a6a', { bevel: 2 }); K.beam(K.ell(38, 83, 16, 4.4), '#50d8ff', 1);
  K.tube([[38, 83], [38, 18]], 4.6, 4.6, '#8a3a2a', { n: 4 }); K.solid(K.P('M38 0 L43 11 L40 18 L36 18 L33 11Z'), '#e0e6ea', { mat: 'metal', bevel: 1.5 }); K.tassel(38, 16, 12, 10, RED);
  K.tube([[30, 22], [90, 20]], 3.6, 3.6, GOLD, { n: 4 }); K.ball(91, 20, 3.4, GOLD); K.ball(29, 22, 3.4, GOLD);
  K.solid(K.P('M42 22 L87 20 C90 34 84 46 88 66 L76 60 L65 72 L54 62 L42 68Z'), c, { bevel: 7, in() { K.folds([[54, 22, 58, 44, 54, 62], [74, 20, 72, 44, 76, 60]], c, 3); } });
  K.line(K.P('M46 26 L83 24.4 C86 36 80 46 84 60 L76 55.6 L65 66 L54 57 L46 61.4Z'), '#f0cc68', 1.7);
  K.at(65, 41, 0, 1, () => { const p = K.P('M0 -13 L4 -5 L13 -4 L7 3 L9 12 L0 8 L-9 12 L-7 3 L-13 -4 L-4 -5Z'); K.solid(K.ell(0, 0, 14, 14), '#f0cc68', { mat: 'metal', bevel: 2 }); K.solid(K.ell(0, 0, 11, 11), '#1c3f70', { bevel: 1 }); K.beam(K.P('M-9 4 C-4 -6 -1 6 3 -2 C5 -6 7 -4 9 -6'), '#7ce8ff', 1.5); });
}, { fit: .95, dy: 1 });

// ===== 4. 佩、印、鑰 =====
// 無名殘佩: snapped half of a green jade disc, broken sword line, worn cord
def('q_jade_pendant', (g, K) => {
  const c = '#6fae88'; K.shadow(48, 88, 34, 6); K.rope([[36, 26], [28, 10], [46, 4], [58, 10], [40, 25]], 3, '#8a5a3c');
  const p = K.P('M66 17 C50 12 28 18 17 34 C6 52 12 74 30 84 C38 88 47 90 54 88 L50 78 L58 70 L50 64 L55 58 C49 60 42 56 41 50 C40 42 46 37 53 38 L62 33 L57 26Z');
  K.solid(p, c, { mat: 'jade', bevel: 8, gloss: .6, in() { K.soft(22, 70, 14, '#b88a50', .45); } });
  cut(K, 'M58 24 C44 20 30 26 23 38 C15 52 20 70 34 78 C40 81 45 82 49 81', c, 1.6);
  K.at(31, 60, -30, 1, () => { cut(K, 'M-3.6 -27 L3.6 -23 L3.6 5 L-3.6 5Z M0 -22 L0 2', c, 1.5); cut(K, 'M-9 6 L9 6 M0 7 L0 15', c, 3); });
  K.solid(K.P('M66 17 L57 26 L62 33 L53 38 L56 41 L67 34 L61 26 L69 19Z'), '#d4ecd4', { bevel: 1 }); K.solid(K.P('M54 88 L50 78 L58 70 L50 64 L55 58 L59 60 L55 64 L63 70 L55 78 L59 86Z'), '#d4ecd4', { bevel: 1 });
  K.fill(K.ell(38, 25, 3.2, 3), '#22302a'); K.rope([[38, 25], [42, 21]], 3, '#8a5a3c');
  K.solid(K.P('M76 66 L86 62 L90 70 L83 78 L74 75Z'), c, { mat: 'jade', bevel: 3 }); K.solid(K.P('M78 40 L84 38 L86 44 L80 46Z'), c, { mat: 'jade', bevel: 2 });
});
// 青冥劍心佩: whole ring, bright sword through a heart of light, twin tassels
def('q_sword_heart_jade', (g, K) => {
  const c = '#3f9cc0'; K.shadow(50, 92, 28, 5); K.glow(50, 44, 50, '#58d8ff', .7);
  for (const s of [-1, 1]) { K.rope([[50 + s * 22, 62], [50 + s * 27, 70]], 2.2, '#2c6aa0'); K.ball(50 + s * 27, 72, 3.6, GOLD); K.tassel(50 + s * 27, 75, 20, 9, '#3a78b8'); }
  loop(K, 50, 14, 13, 8, '#2c6aa0'); K.solid(K.ell(50, 44, 34, 33), c, { mat: 'jade', bevel: 7, gloss: .5 }); hole(K, K.ell(50, 44, 19, 18.4)); K.line(K.ell(50, 44, 19.6, 19), K.shade(c, .7), 1.6);
  for (const a of [45, 135, 225, 315]) { const x = 50 + Math.cos(a / 57.3) * 26.6, y = 44 + Math.sin(a / 57.3) * 25.8; curl(K, x, y + 1, .42, '#c4f0ff', 2.6); }
  K.solid(K.P('M50 58 C36 48 36 34 44 33 C48 33 50 37 50 39 C50 37 52 33 56 33 C64 34 64 48 50 58Z'), '#bdf4ff', { mat: 'jade', bevel: 4, hi: '#ffffff', lo: '#3aa0d8' });
  sword(K, 50, 50, 0, 84, 4.2, '#d8f2fc', GOLD); K.spark(50, 4, 9, '#e0fbff'); K.spark(62, 34, 6, '#c8f6ff'); K.motes(6, '#9cecff', 14, 10, 88, 70);
}, { fit: .93, dy: 1 });
// 鎮魂古劍印: weathered bronze block, sword-hilt knob, chain
def('q_sword_seal', (g, K) => {
  const c = '#7d8a68'; K.shadow(50, 91, 38, 7); K.glow(50, 62, 42, '#7fe0b0', .35);
  K.solid(K.P('M14 58 L50 70 L50 94 L14 80Z'), c, { mat: 'stone', bevel: 5 }); K.solid(K.P('M50 70 L86 58 L86 80 L50 94Z'), K.shade(c, .32), { mat: 'stone', bevel: 5 }); K.solid(K.P('M14 58 L50 46 L86 58 L50 70Z'), K.lit(c, .2), { mat: 'stone', bevel: 4 });
  K.beam(K.P('M30 80 L20 76.5 L20 66 L34 71 L34 78 L26 75 M42 73 L42 85'), '#6fe8b0', 1.2); cut(K, 'M71 79 L80 75.5 L80 65.5 L66 70.5 L66 77.5 L74 74.5 M58 74 L58 85', c, 1.6);
  K.solid(K.P('M32 58 L50 52 L68 58 L50 64Z'), K.shade(c, .2), { bevel: 2 });
  K.solid(K.P('M44 57 L45 40 L55 40 L56 57 L50 60Z'), '#b0a878', { mat: 'metal', bevel: 2 }); K.line(K.P('M50 41 L50 58'), '#5c5a3c', 1);
  K.solid(K.P('M27 33 Q34 38 50 36 Q66 38 73 33 L70 43 Q50 46 30 43Z'), '#b08a48', { mat: 'metal', bevel: 3 }); K.ball(50, 40, 4, '#5fd8a0', { gloss: .9 });
  K.tube([[50, 36], [50, 16]], 9, 7.6, '#4c3a34', { n: 5 }); for (const y of [32, 27, 22]) K.line(K.P(`M46 ${y} L54 ${y - 2.6}`), '#a8926a', 1.8); K.solid(K.blob([[40, 13], [50, 6], [60, 13], [55, 19], [45, 19]]), '#b08a48', { mat: 'metal', bevel: 3 }); 
  cut(K, 'M74 60 L66 57 L70 53 M66 57 L58 60', c, 1.3); K.solid(K.P('M14 58 L22 55.4 L20 63 L14 65Z'), '#3f4838', { bevel: 1 });
});
// 一等大宗道印: white jade seal, gold coiled dragon knob, vermilion face, on cloud
def('q2_t1_seal', (g, K) => {
  const c = '#ecebdc'; K.shadow(50, 91, 40, 7); K.glow(50, 44, 50, '#ffd86a', .75); K.back(() => { for (let i = 0; i < 12; i++) K.at(50, 46, i * 30, 1, () => { g.fillStyle = K.al('#ffe08a', .2); g.beginPath(); g.moveTo(-3, -20); g.lineTo(3, -20); g.lineTo(6, -52); g.lineTo(-6, -52); g.fill(); }); });
  K.solid(K.P('M16 52 L50 62 L50 90 L16 78Z'), c, { mat: 'jade', bevel: 5 }); K.solid(K.P('M50 62 L84 52 L84 78 L50 90Z'), K.shade(c, .22), { mat: 'jade', bevel: 5 }); K.solid(K.P('M16 52 L50 42 L84 52 L50 62Z'), K.lit(c, .3), { mat: 'jade', bevel: 3 });
  K.solid(K.P('M16 72 L50 84 L50 91 L16 79Z'), '#c02c22', { bevel: 1.5 }); K.solid(K.P('M50 84 L84 72 L84 79 L50 91Z'), '#8e1c1a', { bevel: 1.5 });
  raise(K, 'M16 71 L50 83 L84 71 M16 54 L50 64 L84 54', GOLD, 2.2); curl(K, 33, 68, .66, GOLD, 2.4); curl(K, 67, 68, .66, GOLD, 2.4);
  const b = '#e0a838', L = [[34, 53], [28, 44], [40, 38], [54, 43], [68, 46], [74, 34], [66, 20], [52, 17], [44, 22]], w = t => 5 + 9 * Math.sin(Math.min(1, t * 1.5) * Math.PI / 2), q = K.curve(L, 40);
  for (let i = 8; i < 37; i += 3) { const a = q[i - 1], d = q[i + 1], l = Math.hypot(d[0] - a[0], d[1] - a[1]), nx = (d[1] - a[1]) / l, ny = -(d[0] - a[0]) / l; K.leaf(q[i][0] + nx * 3, q[i][1] + ny * 3, Math.atan2(nx, -ny) * 57.3 - 20, 9.5, 6, '#d8482a', { vein: 0 }); }
  K.tube(L, 6, 12, b, { n: 40, w }); for (let i = 5; i < 38; i += 2) { const a = q[i - 1], d = q[i + 1], l = Math.hypot(d[0] - a[0], d[1] - a[1]), nx = -(d[1] - a[1]) / l, ny = (d[0] - a[0]) / l, h = w(i / 40) * .4; K.line(K.P(`M${q[i][0] - nx * h} ${q[i][1] - ny * h} Q${q[i][0] + (d[0] - a[0]) / l * 3} ${q[i][1] + (d[1] - a[1]) / l * 3} ${q[i][0] + nx * h} ${q[i][1] + ny * h}`), '#8a5010', 1); }
  for (const f of [[62, 20, 14], [84, 19, 10], [40, 18, 18], [112, 15, 0]]) K.leaf(43, 21, f[0], f[1], 8, '#d8482a', { prof: 'blade', bend: f[2], vein: 1 });
  K.solid(K.P('M42 30 C34 36 26 36 19 33 L22 30 L34 28Z'), K.shade(b, .15), { bevel: 2 }); K.fill(K.P('M20 27 L38 26 L34 32 L22 32Z'), '#6a1410'); K.fill(K.P('M21 26 L23 31 L25 26Z M28 26 L29.5 30 L31 26Z'), '#fff6dc');
  K.solid(K.blob([[49, 14], [41, 9], [33, 12], [27, 17], [20, 16], [14, 20], [15, 26], [24, 28], [36, 28], [46, 30], [52, 22]]), b, { mat: 'metal', bevel: 3.5 }); K.solid(K.P('M30 14 L40 12 L38 17 L31 18Z'), '#d8482a', { bevel: 1 }); K.ball(34, 19, 2.6, '#fff2c0', { gloss: .3 }); K.ball(33.6, 19.4, 1.3, '#2a0c08', { gloss: .9 }); K.fill(K.ell(17.6, 20, 1.3, 1), '#6a3a10');
  K.tube([[43, 12], [50, 5], [58, 3]], 3.6, 1.2, '#fbeccb'); K.tube([[48, 7], [48, 2], [51, 0]], 2.4, 1, '#fbeccb'); K.tube([[18, 24], [8, 28], [10, 37]], 1.8, .8, '#f4dca0'); K.spark(82, 50, 8, '#fff6d0');
}, { fit: .94, dy: 2 });
// 碧霞玉鑰: long jade key, cloud bow, stepped bit
def('q2_bixia_key', (g, K) => {
  const c = '#45b0a0'; K.shadow(50, 90, 34, 5); K.glow(44, 42, 46, '#7affe0', .5); K.at(50, 50, 38, 1, () => {
    K.solid(K.P('M-5 -14 L5 -14 L5 46 L-5 46Z'), c, { mat: 'jade', bevel: 3 }); K.solid(K.P('M4 24 L19 24 L19 30 L12 30 L12 34 L21 34 L21 46 L15 46 L15 41 L4 41Z'), c, { mat: 'jade', bevel: 2.5 });
    for (const y of [-8, 17]) K.solid(K.rrect(-7.4, y, 14.8, 5.4, 1.6), GOLD, { mat: 'metal', bevel: 1.5 });
    K.solid(K.blob([[0, -48], [11, -45], [15, -36], [24, -32], [25, -20], [15, -13], [0, -12], [-15, -13], [-25, -20], [-24, -32], [-15, -36], [-11, -45]]), c, { mat: 'jade', bevel: 6, gloss: .5 }); hole(K, K.ell(0, -37, 4.2, 4)); curl(K, 0, -21, 1.12, '#d8fff0', 1.7);
  }); K.rope([[73, 21], [86, 24], [88, 38]], 2.6, '#e08a9c'); K.ball(88, 41, 3.8, '#f8b8c0'); K.tassel(88, 44, 24, 10, '#e08a9c'); K.spark(62, 24, 8, '#e0fff6'); K.motes(5, '#a0ffe8', 10, 40, 60, 90);
});
// 護山大陣核心鑰: bronze array wheel with a turning core and three key teeth
def('it_24', (g, K) => {
  K.shadow(50, 91, 34, 6); K.glow(50, 44, 50, '#50c8ff', .6); const b = '#c08c38';
  K.solid(K.P('M43 66 L57 66 L57 96 L43 96Z'), b, { mat: 'metal', bevel: 3 }); K.solid(K.P('M56 74 L70 74 L70 80 L63 80 L63 85 L73 85 L73 93 L56 93Z'), b, { mat: 'metal', bevel: 2 });
  for (let i = 0; i < 8; i++) K.at(50, 40, i * 45 + 22.5, 1, () => K.solid(K.P('M-6 -29 L6 -29 L4 -38 L-4 -38Z'), b, { mat: 'metal', bevel: 1.5 }));
  K.solid(K.ell(50, 40, 33, 32), b, { mat: 'metal', bevel: 4 }); K.solid(K.ell(50, 40, 26, 25), '#24405c', { bevel: 4, hi: '#12263c', lo: '#4a7898' });
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, C = Math.cos(a), S = Math.sin(a); K.at(50 + C * 29.6, 40 + S * 28.6, a * 57.3 + 90, 1, () => { for (const y of [-1.6, 1.4]) K.line(K.P((i + (y > 0)) % 2 ? `M-4 ${y} L4 ${y}` : `M-4 ${y} L-1.2 ${y} M1.2 ${y} L4 ${y}`), '#4a2a0c', 1.3); }); }
  K.beam(K.P('M50 18 L72 40 L50 62 L28 40Z M34.5 24.5 L65.5 24.5 L65.5 55.5 L34.5 55.5Z'), '#4cc8f8', 1.1); K.gem([[50, 27], [61, 33], [61, 47], [50, 53], [39, 47], [39, 33]], '#5fd0f0', { table: .5, glow: '#e0fbff' }); K.spark(46, 34, 8, '#e8fcff');
}, { fit: .96 });

// ===== 5. 令與牌 =====
// 外門腰牌: broad plain wood badge, mountain and cloud, green tassel
def('q_outer_badge', (g, K) => {
  const c = '#9c6636'; K.shadow(50, 92, 28, 5); loop(K, 50, 20, 15, 8, '#5f7a4a'); drop(K, 50, 74, 18, '#5f8a52', '#c8a468');
  K.at(50, 46, 0, 1, () => {
    K.solid(K.P('M-10 -31 Q0 -36 10 -31 L14 -24 L31 -24 L37 -14 L37 16 L28 27 L-28 27 L-37 16 L-37 -14 L-31 -24 L-14 -24Z'), c, { mat: 'wood', bevel: 6 }); cut(K, 'M-29 -19 L29 -19 L32.4 -12 L32.4 14 L26 22 L-26 22 L-32.4 14 L-32.4 -12Z', c, 1.6); K.fill(K.ell(0, -27, 3.4, 3), '#2a1812');
    K.solid(K.P('M-27 14 L-15 -5 L-9 2 L1 -14 L12 3 L17 -3 L27 14Z'), '#c48c50', { mat: 'wood', bevel: 3 }); cut(K, 'M1 -14 L-3 -2 L2 3 M-15 -5 L-17 4 M17 -3 L16 5', c, 1.2); curl(K, -8, 14, .8, '#e0b478', 2); curl(K, 14, 15, .62, '#e0b478', 2.2);
  });
});
// 親傳玉令: white jade tablet in gold, lotus crown, phoenix-tail silk
def('q_core_token', (g, K) => {
  const c = '#dfe8d4'; K.shadow(50, 93, 26, 5); K.glow(50, 44, 48, '#ffe69a', .55); drop(K, 50, 78, 13, '#c83a34', '#e85040');
  K.at(50, 47, 0, 1, () => {
    K.lotus(0, -23, 21, '#f0c0b0', { tip: '#e87868' });
    plate(K, 'M-22 -20 Q0 -30 22 -20 L25 -6 L20 2 L25 10 L22 28 Q12 28 0 35 Q-12 28 -22 28 L-25 10 L-20 2 L-25 -6Z', GOLD, c, .82, { mat: 'jade', y: .6 });
    sword(K, 0, 9, 0, 42, 2.6, '#8fb8a8'); for (const s of [-1, 1]) K.at(0, 0, 0, 1, () => raise(K, `M${s * 5} 21 C${s * 15} 18 ${s * 17} 8 ${s * 11} 5 C${s * 7} 4 ${s * 7} 10 ${s * 11} 10 M${s * 11} 2 C${s * 16} -4 ${s * 12} -12 ${s * 7} -9`, GOLD, 1.7));
  }); K.spark(35, 34, 7, '#fff8e0');
}, { fit: .97 });
// 出山令: blue jade archway, the gate ajar with light behind
def('q2_exit_pass', (g, K) => {
  const c = '#5a94b8'; K.shadow(50, 91, 34, 6); K.glow(50, 50, 46, '#a8e8ff', .55); loop(K, 50, 15, 13, 8, '#d8b050'); for (const s of [-1, 1]) { K.rope([[50 + s * 30, 78], [50 + s * 36, 82]], 2.2, '#d8b050'); K.ball(50 + s * 37, 83, 3, '#e8f4f8'); K.tassel(50 + s * 37, 85, 12, 8, '#d8b050'); } K.at(50, 52, 0, .92, () => {
    K.solid(K.P('M-30 -14 C-30 -36 -14 -40 0 -46 C14 -40 30 -36 30 -14 L30 30 L36 40 L-36 40 L-30 30Z'), c, { mat: 'jade', bevel: 7, gloss: .5 });
    const d = K.P('M-17 34 L-17 -8 C-17 -20 -8 -24 0 -26 C8 -24 17 -20 17 -8 L17 34Z'); K.solid(d, '#fff0b8', { hi: '#ffffff', lo: '#ffc860', bevel: 0 }); K.clip(d, () => { K.fill(K.P('M-12 16 L-3 -10 L1 -2 L5 -7 L13 16Z'), '#a8c8c0'); K.fill(K.P('M-17 34 L-17 18 L-6 9 L4 16 L17 8 L17 34Z'), '#5f9080'); K.fill(K.P('M-6 34 C-7 27 3 24 -1 16 L1 16 C8 24 1 28 6 34Z'), '#fff2c4'); K.soft(0, -14, 13, '#fffbe8', .8); });
    K.solid(K.P('M-17 34 L-17 -8 C-17 -14 -15 -18 -12 -20 L-9 -12 L-9 38Z'), '#a83a2c', { mat: 'wood', vert: 1, bevel: 2 }); K.solid(K.P('M17 34 L17 -8 C17 -14 15 -18 12 -20 L9 -12 L9 38Z'), '#8a2c24', { mat: 'wood', vert: 1, bevel: 2 }); K.ball(-11.4, 12, 1.8, GOLD); K.ball(11.4, 12, 1.8, GOLD);
    K.line(d, GOLD, 2.4); for (const s of [-1, 1]) curl(K, s * 24, 28, .4, '#e0f6ff', 3); curl(K, 0, -33, .6, '#e0f6ff', 2.6); raise(K, 'M-31 34 L31 34', GOLD, 2.4);
  }); K.spark(50, 30, 9, '#fff8d8');
}, { fit: .96 });
// 二等上宗令牌: violet jade tablet with a silver ruyi-cloud head, two bars
def('q2_t2_badge', (g, K) => {
  const s0 = '#b8c0cc'; K.shadow(50, 93, 28, 5); K.glow(50, 46, 46, '#b890ff', .45);
  for (const s of [-1, 1]) { K.rope([[50 + s * 27, 34], [50 + s * 33, 44], [50 + s * 31, 54]], 2.2, '#6a50a8'); K.ball(50 + s * 31, 56, 3.4, '#e4e8f0', { gloss: .9 }); K.tassel(50 + s * 31, 59, 20, 9, '#7a5cc0'); }
  K.at(50, 49, 0, 1.08, () => {
    plate(K, 'M0 -40 C8 -40 12 -35 11 -30 C20 -35 33 -29 31 -17 C30 -10 24 -7 19 -8 L22 30 L14 37 L-14 37 L-22 30 L-19 -8 C-24 -7 -30 -10 -31 -17 C-33 -29 -20 -35 -11 -30 C-12 -35 -8 -40 0 -40Z', s0, '#7a58b0', .83, { mat: 'jade', y: -.6 });
    for (const s of [-1, 1]) raise(K, `M${s * 12} -14 C${s * 14} -24 ${s * 26} -24 ${s * 25} -16 C${s * 24} -12 ${s * 18} -13 ${s * 19} -17`, '#e4e8f4', 1.9);
    K.gem([[0, -29], [10, -19], [10, -4], [0, 6], [-10, -4], [-10, -19]], '#b890f0', { table: .5, glow: '#ffffff' }); raise(K, 'M-11 15 L11 15 M-11 23 L11 23', '#eef0f8', 3.4);
  }); K.spark(44, 30, 7, '#f4ecff');
}, { fit: .97 });
// 青雲劍令: the token itself is a sword head — steel-blue kite with a gold spine
def('it_56', (g, K) => {
  const c = '#4f86b8'; K.shadow(50, 94, 20, 4); K.glow(50, 50, 44, '#8ad0ff', .5);
  for (const s of [-1, 1]) { K.rope([[50 + s * 6, 14], [50 + s * 14, 6], [50, 4]], 2.4, '#dfe6ea'); } K.at(50, 50, 0, 1, () => {
    K.solid(K.P('M-10 -40 L10 -40 L13 -27 L33 -22 L24 -10 L16 -10 L17 16 L0 46 L-17 16 L-16 -10 L-24 -10 L-33 -22 L-13 -27Z'), '#ccd6dc', { mat: 'metal', bevel: 4 });
    K.solid(K.P('M-7 -36 L7 -36 L10 -24 L25 -19 L21 -14 L12 -14 L13 14 L0 38 L-13 14 L-12 -14 L-21 -14 L-25 -19 L-10 -24Z'), c, { bevel: 4 }); K.fill(K.P('M0 -14 L12 -14 L13 14 L0 38Z'), K.al('#12304c', .4));
    raise(K, 'M0 8 L0 32', '#f0cc68', 3); curl(K, 0, 0, .74, '#f0cc68', 2.6); raise(K, 'M0 -32 L0 -26', '#f0cc68', 3); K.ball(0, -19, 5, '#7fe0f8', { gloss: .9, sss: '#ffffff' });
  }); K.smoke([[14, 74], [34, 82], [58, 74], [86, 82]], 9, '#e8f2f8', .4); K.spark(62, 28, 7, '#f0fbff');
});
// 天師道籙牌: eight-sided altar plaque, taiji above a talisman script
def('it_57', (g, K) => {
  K.shadow(50, 92, 28, 5); K.glow(50, 46, 46, '#ffd070', .45); loop(K, 50, 13, 11, 8, '#8a4ab0'); K.at(50, 48, 0, 1, () => {
    plate(K, 'M-14 -38 L14 -38 L30 -22 L30 22 L14 38 L-14 38 L-30 22 L-30 -22Z', GOLD, '#5a3a86', .85, { bevel: 5 });
    [[0, -31], [21, -22], [25, 0], [21, 22], [0, 31], [-21, 22], [-25, 0], [-21, -22]].forEach((q, i) => K.at(q[0], q[1], i * 45, 1, () => { for (let k = 0; k < 3; k++) K.line(K.P((i * 3 + k * 5) % 7 % 2 ? `M-4 ${k * 2.4 - 1.6} L4 ${k * 2.4 - 1.6}` : `M-4 ${k * 2.4 - 1.6} L-1 ${k * 2.4 - 1.6} M1 ${k * 2.4 - 1.6} L4 ${k * 2.4 - 1.6}`), '#ffd878', 1.3); }));
    K.solid(K.P('M-11 -5 L11 -5 L11 25 L-11 25Z'), '#f0cc58', { mat: 'paper', bevel: 2 }); K.line(K.P('M-6 0 L6 0 M0 -3 L0 7 M-6 5 Q0 1 6 5 M-5 9 C7 8 7 13 0 14 C-7 15 -6 21 5 20 M0 14 L0 24'), '#b8241c', 1.7);
    K.ball(0, -14, 11, '#f0ece0', { gloss: .4, in() { g.fillStyle = '#241c2c'; g.beginPath(); g.arc(0, -14, 11.4, -Math.PI / 2, Math.PI / 2); g.arc(0, -8.4, 5.6, Math.PI / 2, -Math.PI / 2, true); g.arc(0, -19.6, 5.6, Math.PI / 2, -Math.PI / 2); g.fill(); g.fillStyle = '#f0ece0'; g.beginPath(); g.arc(1, -19.6, 1.8, 0, TAU); g.fill(); g.fillStyle = '#241c2c'; g.beginPath(); g.arc(-1, -8.4, 1.8, 0, TAU); g.fill(); } });
  });
});
// 妖王血牙令: hide plaque with a horned beast mask between two great fangs
def('it_58', (g, K) => {
  const c = '#7a3a24'; K.shadow(50, 91, 38, 6); K.glow(50, 50, 44, '#e8502a', .35);
  K.solid(K.P('M30 14 L50 20 L70 14 L74 46 L66 74 L50 90 L34 74 L26 46Z'), c, { bevel: 7, in() { for (let i = 0; i < 60; i++) K.bit(K.rr(26, 74), K.rr(14, 90), K.rr(150, 210), 5, 1, i % 2 ? '#a8603a' : '#4a1e14'); } });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) K.line(K.P(`M${50 + s * (19 - i * 1.2)} ${26 + i * 11} L${50 + s * (23 - i * 1.2)} ${28 + i * 11}`), '#e8d0a0', 1.6);
  for (const s of [-1, 1]) { const q = K.tube([[50 + s * 22, 16], [50 + s * 37, 34], [50 + s * 36, 60], [50 + s * 17, 88]], 17, 1.6, '#eee0c0', { w: t => 17 * Math.pow(1 - t, .7) + 1 }); K.line(K.poly(q.slice(13).map(p => [p[0], p[1]]), true), K.al('#b01c1c', .85), 3.4); K.solid(K.blob([[50 + s * 12, 12], [50 + s * 22, 7], [50 + s * 33, 15], [50 + s * 31, 23], [50 + s * 20, 25]]), '#b07a34', { mat: 'metal', bevel: 3 }); }
  K.at(50, 47, 0, 1.12, () => { K.solid(K.P('M-10 -13 L-17 -21 L-17 -5 L-14 6 L-8 12 L-8 20 L0 25 L8 20 L8 12 L14 6 L17 -5 L17 -21 L10 -13 L0 -16Z'), '#d8a040', { mat: 'metal', bevel: 3 }); K.fill(K.P('M-12 -3 L-3 3 L-10 5Z M12 -3 L3 3 L10 5Z'), '#ff4020'); K.line(K.P('M-13 -6 L-3 0 M13 -6 L3 0 M0 -13 L0 -7 M-5 -12 L-3 -7 M5 -12 L3 -7 M-13 8 L-7 7 M13 8 L7 7'), '#5a2a10', 1.8); K.solid(K.P('M-5 6 L5 6 L2 11 L-2 11Z'), '#3a1810', { bevel: 1 }); K.fill(K.P('M-7 13 L7 13 L5 21 L-5 21Z'), '#3a1010'); K.fill(K.P('M-6.4 13 L-4.4 20 L-2.6 13Z M6.4 13 L4.4 20 L2.6 13Z'), '#fff4d8'); });
  K.motes(4, '#ff6a4a', 14, 70, 86, 94);
});
// 幽冥血魔令: black iron, horned skull crown, one red eye, dripping
def('it_59', (g, K) => {
  const c = IRON; K.shadow(50, 93, 28, 5); K.glow(50, 48, 50, '#c81020', .65);
  for (const s of [-1, 1]) K.tube([[50 + s * 12, 34], [50 + s * 27, 27], [50 + s * 33, 4]], 13, 1.4, c, { w: t => 13 * (1 - t) + 1.4 });
  K.at(50, 50, 0, 1, () => {
    K.solid(K.P('M-20 -32 L0 -24 L20 -32 L26 -20 L21 -8 L29 4 L21 12 L22 26 L12 28 L9 40 L4 30 L0 46 L-5 30 L-11 36 L-13 27 L-22 26 L-21 12 L-29 4 L-21 -8 L-26 -20Z'), c, { mat: 'metal', bevel: 6 });
    K.solid(K.P('M-14 -20 L0 -14 L14 -20 L17 -4 L14 20 L0 25 L-14 20 L-17 -4Z'), '#241c28', { bevel: 3 }); K.beam(K.P('M-9 13 L-9 19 M-4 11 L-4 21 M4 11 L4 21 M9 13 L9 19 M-11 16 L11 16'), '#e02430', .9);
    K.solid(K.P('M-15 -3 Q0 -18 15 -3 Q0 11 -15 -3Z'), '#b8101c', { hi: '#ff6a4a', lo: '#5a0810', bevel: 3 }); K.ball(0, -3, 6, '#ff3a20', { gloss: .9, sss: '#ffd060' }); K.fill(K.ell(0, -3, 1.6, 5), '#1a060a');
  });
  for (const q of [[27, 77, 8], [59, 90, 5], [73, 78, 10]]) { K.tube([[q[0], q[1] - 6], [q[0], q[1] + q[2]]], 2.6, 3.4, '#c01420', { n: 3 }); K.ball(q[0], q[1] + q[2], 2.6, '#d01824', { gloss: .9 }); }
}, { fit: .95, dy: 1 });
// 藥王青玉牌: gourd-shaped green jade with a herb in relief
def('it_61', (g, K) => {
  const c = '#3f9058'; K.shadow(50, 93, 28, 5); K.glow(50, 54, 44, '#90f0a0', .4); loop(K, 50, 17, 14, 8, '#c89a48');
  const p = K.P('M50 11 C64 11 70 20 69 30 C68 37 64 40 66 44 C76 48 83 58 83 69 C83 84 68 93 50 93 C32 93 17 84 17 69 C17 58 24 48 34 44 C36 40 32 37 31 30 C30 20 36 11 50 11Z');
  K.solid(p, GOLD, { mat: 'metal', bevel: 4 }); K.at(50 - 50 * .87, 53 - 53 * .87, 0, .87, () => K.solid(p, c, { mat: 'jade', bevel: 7, gloss: .5 }));
  K.solid(K.ell(50, 24, 7.4, 7), GOLD, { mat: 'metal', bevel: 2 }); hole(K, K.ell(50, 24, 4, 3.8)); K.rope([[50, 24], [47, 16], [50, 10]], 2.6, '#c89a48');
  const h = '#c8f0a8', v = { prof: 'ovate', vein: 3, vc: '#2f6a3c' }; raise(K, 'M50 87 L50 52', h, 2.8); for (const q of [[80, 62], [70, 50]]) for (const s of [-1, 1]) K.leaf(50, q[0], s * q[1], 23, 12, h, Object.assign({ bend: s * -30 }, v)); K.leaf(50, 60, 0, 21, 12, h, v);
  for (const q of [[50, 37], [45, 42], [55, 42]]) K.ball(q[0], q[1], 3.6, '#e04a34', { gloss: .9 });
});
// 昇仙大比推薦令: gilt command arrow, seven stars joined on a dark field
def('it_63', (g, K) => {
  K.shadow(50, 93, 24, 5); K.glow(50, 40, 50, '#ffd860', .6); K.at(50, 50, 6, 1, () => {
    K.solid(K.P('M-6 26 L6 26 L5 46 L-5 46Z'), '#8a2c24', { bevel: 2 }); K.solid(K.P('M-9 42 L9 42 L6 49 L-6 49Z'), GOLD, { mat: 'metal', bevel: 2 });
    plate(K, 'M0 -47 L27 -16 L20 -12 L20 18 L11 28 L-11 28 L-20 18 L-20 -12 L-27 -16Z', '#e8b440', '#26345e', .8, { bevel: 4, y: -1.4 });
    const S = [[-9, 17], [-10, 6], [0, 3], [6, -6], [12, -14], [2, -23], [-7, -15]]; K.beam(K.poly(S, true), '#ffd870', .8); S.forEach((q, i) => { K.gem([[q[0], q[1] - 5], [q[0] + 4, q[1]], [q[0], q[1] + 5], [q[0] - 4, q[1]]], ['#f05a40', '#f0a040', '#f8e060', '#70d080', '#60d0e8', '#7090f0', '#c080f0'][i], { table: .3 }); });
    raise(K, 'M-13 23 L13 23', '#f8d878', 2);
  }); for (const s of [-1, 1]) { K.rope([[48, 80], [48 + s * 14, 74], [48 + s * 21, 80]], 2.4, '#c83a30'); K.ball(48 + s * 21, 81, 3.2, GOLD); K.tassel(48 + s * 21, 83, 14, 8, '#c83a30'); } K.spark(53, 6, 9, '#fff6d0');
});

// ===== 6. 貨幣 =====
const coin = (K, x, y, r, rot, c) => K.at(x, y, rot, 1, () => {
  K.solid(K.ell(0, 0, r, r), c, { mat: 'metal', bevel: r * .14 }); K.solid(K.ell(0, 0, r * .82, r * .82), K.shade(c, .22), { bevel: r * .08, hi: K.shade(c, .35), lo: K.lit(c, .2) });
  const q = r * .27; K.solid(K.P(`M${-q * 1.4} ${-q * 1.4} L${q * 1.4} ${-q * 1.4} L${q * 1.4} ${q * 1.4} L${-q * 1.4} ${q * 1.4}Z`), c, { mat: 'metal', bevel: 1.5 });
  for (const a of [0, 90, 180, 270]) K.at(0, 0, a, 1, () => raise(K, a % 180 ? `M${-r * .14} ${-r * .68} L${r * .14} ${-r * .68} M0 ${-r * .72} L0 ${-r * .48} M${-r * .12} ${-r * .5} L${r * .12} ${-r * .5}` : `M${-r * .14} ${-r * .64} L${r * .14} ${-r * .64} M${-r * .1} ${-r * .5} L${r * .1} ${-r * .5}`, K.lit(c, .3), r * .055));
  return q;
});
const punch = (K, x, y, r, rot) => K.at(x, y, rot, 1, () => { const q = r * .27, p = K.P(`M${-q} ${-q} L${q} ${-q} L${q} ${q} L${-q} ${q}Z`); hole(K, p); });
def('ui_coin', (g, K) => {
  K.shadow(52, 92, 36, 5); coin(K, 66, 34, 26, 14, '#b87838'); punch(K, 66, 34, 26, 14);
  coin(K, 42, 56, 35, -9, '#d09a48'); punch(K, 42, 56, 35, -9); K.spark(24, 32, 8, '#fff0c0');
}, { name: '銅錢' });
def('ui_stone', (g, K) => {
  const c = '#3fb8c8'; K.shadow(50, 90, 32, 6); K.glow(50, 48, 48, '#70f0ff', .6);
  K.gem([[22, 88], [12, 66], [22, 46], [36, 60], [38, 88]], K.shade(c, .12), { table: .25 }); K.gem([[66, 88], [66, 64], [80, 52], [90, 70], [80, 88]], K.shade(c, .2), { table: .25 });
  K.gem([[50, 6], [70, 26], [72, 72], [58, 92], [40, 92], [30, 70], [31, 25]], c, { table: .5, ty: -2, glow: '#e8ffff' }); K.spark(40, 24, 10, '#ffffff');
}, { name: '靈石', grade: 3 });

// ===== 7. 道具頁分類圖示: bold shapes in pale gold with one or two muted accents, readable at 28 px =====
const E = '#e3c683', ink = '#3a2618';
const cat = (id, name, f) => def(id, (g, K) => { K.shadow(); f(g, K); }, { name, grade: 1 });
// 全部: a pill, a gem, a leaf and a scroll in a square
cat('ui_all', '全部', (g, K) => {
  K.ball(28, 28, 18, '#c8553c', { gloss: .6 }); K.gem([[72, 8], [90, 24], [84, 46], [60, 46], [54, 24]], '#5fb4b8', { table: .45 }); K.leaf(14, 90, 42, 46, 27, '#7fa858', { prof: 'ovate', vein: 4 });
  K.solid(K.P('M58 56 L86 56 L86 88 L58 88Z'), '#f2e4c0', { mat: 'paper', bevel: 2 }); for (const y of [67, 75]) K.line(K.P(`M63 ${y} L81 ${y}`), ink, 3.4); for (const y of [56, 89]) K.tube([[53, y], [91, y]], 9, 9, y < 60 ? E : '#c89a50', { n: 3 });
});
cat('ui_pill', '丹藥', (g, K) => {
  K.solid(K.blob([[44, 22], [54, 24], [59, 36], [52, 46], [66, 56], [70, 74], [58, 90], [38, 92], [20, 84], [16, 68], [24, 54], [36, 46], [31, 36], [35, 25]]), E, { bevel: 10, gloss: .5 }); K.tube([[45, 22], [47, 12], [56, 8]], 8, 6, '#8a5a34'); K.rope([[34, 45], [44, 49], [54, 45]], 5, '#b8432f');
  K.ball(79, 77, 14, '#c8553c', { gloss: .8 });
});
cat('ui_herb', '靈草', (g, K) => {
  K.tube([[50, 94], [50, 60], [51, 34]], 7, 4, '#b89650'); const q = { prof: 'ovate', vein: 4, vc: '#5a7038', va: .6 }; K.leaf(50, 74, -58, 44, 25, '#94b468', Object.assign({ bend: 26 }, q)); K.leaf(50, 74, 58, 44, 25, '#94b468', Object.assign({ bend: -26 }, q)); K.leaf(51, 50, -44, 34, 20, E, Object.assign({ bend: 24 }, q)); K.leaf(51, 50, 44, 34, 20, E, Object.assign({ bend: -24 }, q)); K.leaf(51, 38, 0, 32, 20, '#e8a088', { prof: 'lotus', vein: 2 });
});
cat('ui_ore', '礦材', (g, K) => {
  K.tube([[84, 88], [44, 26]], 8, 7, '#8a5a34', { n: 4 });
  K.solid(K.P('M10 52 C16 30 34 12 62 6 C66 5 69 9 66 12 C60 14 56 18 54 24 L44 33 C32 36 20 44 12 54Z'), '#a8b4b8', { mat: 'metal', bevel: 4 }); K.solid(K.P('M36 22 L48 14 L58 28 L46 37Z'), E, { bevel: 3 });
  K.solid(K.P('M8 80 L18 60 L36 54 L56 62 L70 76 L66 92 L18 94Z'), '#8f8068', { mat: 'stone', bevel: 8 }); K.gem([[24, 82], [22, 68], [32, 60], [40, 70], [36, 84]], '#6fc0c8', { table: .4 }); K.gem([[46, 86], [46, 74], [55, 70], [60, 80], [56, 88]], '#f0c860', { table: .4 });
});
cat('ui_beast', '妖材', (g, K) => {
  const L = [[20, 48, -26], [38, 28, -9], [62, 28, 9], [80, 48, 26]]; for (const q of L) K.at(q[0], q[1], q[2], 1, () => { K.solid(K.P('M-6 -6 Q-4 -20 2 -25 Q6 -16 6 -6Z'), '#f4ead0', { bevel: 3 }); K.solid(K.ell(0, 3, 10, 13), '#c08448', { bevel: 6 }); });
  K.solid(K.blob([[50, 48], [68, 55], [80, 72], [74, 88], [60, 86], [50, 83], [40, 86], [26, 88], [20, 72], [32, 55]]), '#c08448', { bevel: 10, gloss: .3 });
});
cat('ui_spirit', '靈物法材', (g, K) => {
  const f = K.P('M46 92 C24 90 14 74 20 58 C22 50 28 48 27 38 C34 42 37 47 37 53 C42 40 38 22 54 6 C53 22 66 28 68 42 C72 38 73 34 72 29 C84 44 88 60 80 74 C74 86 62 93 46 92Z');
  K.ring(50, 64, 45, 14, -14, 7, E, 'back'); K.solid(f, '#7a68b8', { bevel: 9, hi: '#c0a8f0', lo: '#4a4a98' }); K.solid(K.P('M49 88 C34 87 30 74 38 64 C42 58 46 54 48 42 C54 52 66 60 66 72 C66 82 60 88 49 88Z'), '#d8d0ff', { bevel: 4, lo: '#a898e8' }); K.ball(50, 74, 7, '#fff4d0', { gloss: .6 });
  K.ring(50, 64, 45, 14, -14, 7, E, 'front'); K.ball(89, 48, 6.5, '#c8553c', { gloss: .8 });
});
cat('ui_food', '食糧雜用', (g, K) => {
  K.tube([[60, 50], [92, 10]], 5, 3.4, '#a8603a', { n: 4 }); K.tube([[52, 50], [80, 6]], 5, 3.4, '#a8603a', { n: 4 }); K.solid(K.blob([[16, 50], [22, 36], [36, 28], [52, 28], [66, 34], [78, 50], [50, 60]]), '#f6efdc', { bevel: 7 }); for (let i = 0; i < 14; i++) K.bit(K.rr(26, 70), K.rr(38, 50), K.rr(0, 180), 6, 3, '#d8c8a0');
  K.lathe(47, [[50, 41], [62, 38], [78, 24], [84, 17], [91, 18]], E, { sq: .16, in() { K.line(K.P('M8 60 Q47 70 88 60'), '#b8432f', 4); } });
});
cat('ui_seed', '種子', (g, K) => {
  K.solid(K.blob([[50, 52], [68, 57], [76, 72], [68, 88], [50, 94], [32, 88], [24, 72], [32, 57]]), '#b8824a', { bevel: 9, gloss: .4 }); K.solid(K.P('M50 53 L56 64 L51 72 L57 82 L50 93 L44 82 L48 72 L43 64Z'), '#f0dca8', { bevel: 2 });
  K.tube([[50, 62], [51, 48], [49, 34]], 6.5, 5, '#a8b868'); K.leaf(49, 38, -58, 42, 24, '#94b468', { prof: 'ovate', bend: 22, vein: 3 }); K.leaf(49, 38, 52, 46, 26, E, { prof: 'ovate', bend: -8, vein: 3 });
});
cat('ui_quest', '任務', (g, K) => {
  K.solid(K.P('M22 20 L78 20 L78 80 L22 80Z'), '#f2e4c0', { mat: 'paper', bevel: 4 }); for (const y of [34, 45, 56]) K.line(K.P(`M31 ${y} L${y > 50 ? 48 : 68} ${y}`), ink, 4.4); for (const y of [15, 85]) { K.tube([[15, y], [85, y]], 15, 15, E, { n: 4 }); for (const x of [10, 90]) K.solid(K.rrect(x - 5, y - 5, 10, 10, 3), '#a8522e', { bevel: 3 }); }
  K.solid(K.rrect(54, 54, 19, 19, 2), '#b8332c', { bevel: 3 });
});
