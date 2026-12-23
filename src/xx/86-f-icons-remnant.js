// 86-f-icons-remnant.js — 物品圖像（五）：青州築基敵手的材料（99-qz-remnant.js）：噬靈鱗粉、雷紋鹿角、紫霄麟甲、古劍殘片、血河令
// Kit and rules: 86-a-item-icons.js, docs/modules/icons.md. Coordinates are in the 100×100 design box.
const XX = window.XX; if (!XX || !XX.itemIcons) return;
const def = XX.itemIcons.def;

// 噬靈鱗粉: a torn wing with an eye on it, over a heap of the dust it sheds
def('mothDust', (g, K) => {
  K.shadow(50, 89, 38, 7); K.glow(50, 44, 44, '#b894e8', .5);
  const wing = K.P('M46 70 C30 60 12 44 10 22 C24 12 42 14 56 24 C72 14 88 22 90 38 C86 54 68 64 54 72Z');
  K.solid(wing, '#8a7f9e', { bevel: 4, gloss: .25, lo: '#3a3150', hi: '#d8cbe8', in() {
    for (const q of [[14, 24], [24, 18], [38, 18], [54, 25], [70, 24], [86, 34], [84, 46], [18, 40]]) K.line(K.P(`M50 72 Q${(50 + q[0]) / 2 + 3} ${(72 + q[1]) / 2 - 4} ${q[0]} ${q[1]}`), K.al('#3c3250', .6), 1.2);
    for (const q of [[32, 34, 10], [70, 40, 8]]) { K.soft(q[0], q[1], q[2] * 1.5, '#4a3a6c', .8); K.solid(K.P(`M${q[0] - q[2]} ${q[1]} a${q[2]} ${q[2]} 0 1 0 ${q[2] * 2} 0 a${q[2]} ${q[2]} 0 1 0 ${-q[2] * 2} 0Z`), '#c79be8', { bevel: 2 }); K.solid(K.P(`M${q[0] - q[2] * .45} ${q[1]} a${q[2] * .45} ${q[2] * .45} 0 1 0 ${q[2] * .9} 0 a${q[2] * .45} ${q[2] * .45} 0 1 0 ${-q[2] * .9} 0Z`), '#2a1c40', { bevel: 1 }); }
  } });
  K.solid(K.P('M14 88 C22 78 34 74 44 68 C50 64 56 66 62 71 C72 76 82 80 88 88 C70 93 30 93 14 88Z'), '#a79bc0', { mat: 'stone', bevel: 6, hi: '#efe4ff', lo: '#4d4264' });
  K.motes(16, '#e6d4ff', 14, 50, 88, 84); K.spark(50, 72, 7, '#f6ecff'); K.spark(76, 80, 4, '#d8b8ff');
}, { fit: .96 });

// 雷紋鹿角: one shed antler; the grain is a branching flash
def('thunderAntler', (g, K) => {
  K.shadow(50, 90, 30, 6); K.glow(56, 40, 42, '#a98cff', .55);
  const horn = '#8d7a68';
  K.tube([[40, 88], [36, 72], [42, 54], [54, 38], [62, 22], [58, 7]], 12, 2.4, horn);
  K.tube([[38, 66], [26, 56], [16, 42], [15, 27]], 8, 1.8, horn);
  K.tube([[51, 42], [68, 40], [82, 30], [88, 16]], 7.5, 1.6, horn);
  K.tube([[45, 52], [40, 38], [38, 22]], 6.5, 1.6, horn);
  K.solid(K.P('M28 88 C30 82 50 82 53 88 C51 95 31 95 28 88Z'), '#5b4a3e', { mat: 'stone', bevel: 4 });
  for (const d of ['M40 84 L37 74 L42 68 L40 58 L48 50 L52 40 L59 32 L60 14', 'M38 67 L29 60 L24 50 L17 42 L16 31', 'M53 41 L64 41 L72 35 L81 31 L86 20', 'M45 52 L42 43 L40 28']) K.beam(K.P(d), '#c9b2ff', 1.5);
  K.spark(58, 9, 8, '#f3ebff'); K.spark(16, 28, 5, '#d8c8ff'); K.spark(87, 17, 5, '#d8c8ff'); K.motes(6, '#cdb8ff', 12, 10, 90, 70);
}, { fit: .96 });

// 紫霄麟甲: one great shed scale, violet to bronze, thunder still running under the ridge
def('qilinScale', (g, K) => {
  K.shadow(50, 91, 32, 7); K.glow(50, 48, 48, '#9a6cff', .7);
  K.solid(K.P('M50 95 C28 84 12 62 16 34 C20 18 34 9 50 7 C68 9 82 20 85 36 C88 64 72 84 50 95Z'), '#6a5030', { bevel: 5, gloss: .4, hi: '#e4b868' });
  const face = K.P('M50 88 C32 78 20 60 23 36 C27 23 38 16 50 14 C64 16 74 24 77 37 C80 60 68 78 50 88Z');
  K.solid(face, '#5b3f9c', { bevel: 9, gloss: .7, lo: '#1d1440', hi: '#cdb4ff', in() {
    for (const k of [.84, .68, .52, .36]) K.line(K.P(`M${50 - 27 * k} ${20 + 22 * (1 - k)} C${50 - 32 * k} ${66 - 6 * (1 - k)} ${50 - 14 * k} ${78 - 10 * (1 - k)} 50 ${88 - 22 * (1 - k)} C${50 + 14 * k} ${78 - 10 * (1 - k)} ${50 + 32 * k} ${66 - 6 * (1 - k)} ${50 + 27 * k} ${20 + 22 * (1 - k)}`), K.al('#1a1038', .55), 1.5);
    K.soft(38, 32, 14, '#b79cff', .55); K.soft(62, 66, 14, '#2c8c9c', .35);
  } });
  K.beam(K.P('M52 18 L45 34 L55 42 L46 58 L54 66 L50 84'), '#efe2ff', 2.2); K.beam(K.P('M45 34 L34 42 L33 52'), '#c9a8ff', 1.2); K.beam(K.P('M55 42 L66 48 L65 60'), '#c9a8ff', 1.2);
  K.spark(52, 18, 9, '#ffffff'); K.motes(7, '#d6c0ff', 10, 10, 90, 88);
}, { fit: .97 });

// 古劍殘片: the broken forward half of an old blade with a chip beside it, green with age, the edge still bright
def('swordRelic', (g, K) => {
  K.shadow(50, 90, 36, 6);
  const bl = K.P('M88 8 L82 30 L44 74 L38 68 L33 72 L24 61 L64 18Z');
  K.solid(bl, '#8fa09c', { bevel: 6, gloss: .7, lo: '#33443f', hi: '#f2fffb', in() {
    K.fill(K.P('M88 8 L64 18 L24 61 L31 68Z'), K.al('#dff0ec', .28)); K.line(K.P('M86 10 L33 68'), K.al('#26332f', .8), 1.7);
    K.soft(38, 58, 11, '#4f9a7c', .75); K.soft(60, 40, 7, '#5fae8c', .6); K.soft(72, 20, 5, '#4f9a7c', .5);
    for (const d of ['M47 48 L52 53 M44 53 L50 57 M46 58 L41 52', 'M57 37 L62 42 M55 41 L61 46']) K.line(K.P(d), '#d8b860', 1.5);
  } });
  K.solid(K.P('M20 74 L34 80 L30 92 L15 88Z'), '#7d8f8a', { bevel: 3, gloss: .5, lo: '#2e3d39', in() { K.soft(22, 84, 6, '#4f9a7c', .7); } });
  K.solid(K.P('M52 82 L64 77 L67 86 L57 91Z'), '#8fa09c', { bevel: 3, gloss: .5, lo: '#2e3d39' });
  K.beam(K.P('M88 8 L83 29 L46 72'), '#d8fff2', 1); K.spark(87, 10, 9, '#ffffff'); K.spark(30, 66, 4, '#c8ffec');
}, { fit: .96 });

// 血河令: black iron tally with a red river cut down its face, on a frayed cord
def('bloodSigil', (g, K) => {
  K.shadow(50, 91, 28, 6); K.glow(50, 54, 40, '#c8283c', .4);
  K.tube([[50, 18], [38, 10], [34, 3]], 2.6, 1.6, '#7a2430'); K.tube([[50, 18], [62, 11], [68, 4]], 2.6, 1.6, '#7a2430');
  const pl = K.P('M50 12 L64 20 L78 24 L76 70 L64 86 L50 94 L36 86 L24 70 L22 24 L36 20Z');
  K.solid(pl, '#33292e', { bevel: 6, gloss: .55, hi: '#a08890', lo: '#0f0a0d' });
  K.line(K.P('M50 20 L62 27 L71 30 L69 67 L60 80 L50 86 L40 80 L31 67 L29 30 L38 27Z'), '#8a6a4a', 1.6);
  K.solid(K.P('M50 17 a4.4 4.4 0 1 0 .01 0Z'), '#0e090b', { bevel: 1 });
  const riv = [[53, 32], [40, 40], [59, 50], [42, 61], [54, 71], [49, 82]]; K.tube(riv, 8, 3, '#a81c2c', { gloss: .9 });
  K.beam(K.P('M52 34 C42 38 40 42 48 46 C62 52 56 54 48 58 C38 64 50 68 52 72'), '#ff6a5c', 1.2);
  K.line(K.P('M34 44 L34 62 M66 38 L66 56'), K.al('#8a6a4a', .8), 1.3);
  K.solid(K.P('M49 82 C46 89 45 92 49 96 C53 92 52 89 49 82Z'), '#c0202e', { bevel: 2, gloss: .8 }); K.spark(44, 40, 5, '#ffc0b0');
}, { fit: .97 });
