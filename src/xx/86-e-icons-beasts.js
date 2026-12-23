// 86-e-icons-beasts.js — 物品圖像（四）：青州新獸的材料（99-qz-beasts.js）：霧隱鶴羽、負碑龜甲
// Kit and rules: 86-a-item-icons.js, docs/modules/icons.md. Coordinates are in the 100×100 design box.
const XX = window.XX; if (!XX || !XX.itemIcons) return;
const def = XX.itemIcons.def;

// 霧隱鶴羽: one long flight feather, black at the tip, over a short white one; mist curling round the quill
def('craneFeather', (g, K) => {
  K.shadow(46, 88, 30, 6, .5); K.glow(52, 46, 44, '#bfe4ee', .5);
  const small = K.P('M30 86 C20 70 16 52 24 34 C28 28 34 26 38 28 C44 46 42 66 33 86Z');
  K.solid(small, '#c9d8dc', { bevel: 3, gloss: .2, in() { for (let i = 0; i < 9; i++) { const y = 40 + i * 5; K.line(K.P(`M32 ${y + 4} L20 ${y - 4}`), K.al('#7d98a2', .5), .9); K.line(K.P(`M32 ${y + 4} L43 ${y - 5}`), K.al('#7d98a2', .5), .9); } } });
  K.line(K.P('M31 90 C31 70 32 48 33 32'), '#8a9aa0', 1.6);
  const vane = K.P('M36 84 C34 66 38 44 52 26 C60 16 72 8 88 7 C90 22 86 38 76 50 L70 50 L72 56 C64 68 52 78 40 86Z');
  K.solid(vane, '#eef4f4', { bevel: 5, gloss: .35, lo: '#6f8f9c', in() {
    K.fill(K.P('M58 20 C66 12 76 7 90 5 L92 30 L78 50 C80 38 74 26 58 20Z'), K.lin(62, 40, 86, 10, 0, K.al('#26323c', .0), .45, K.al('#26323c', .85), 1, '#141a22'));
    for (let i = 0; i < 15; i++) { const u = i / 14, x = 38 + u * 44, y = 80 - u * 64 - Math.sin(u * 3.1) * 4, c = K.al(u > .62 ? '#8fb0bc' : '#7f9fab', .5); K.line(K.P(`M${x} ${y} L${x - 11} ${y - 11}`), c, .9); K.line(K.P(`M${x} ${y} L${x + 14} ${y - 2}`), c, .9); }
  } });
  K.tube([[27, 95], [35, 84], [46, 62], [62, 38], [84, 11]], 3.4, .9, '#d9c79a', { line: .5 });
  K.tube([[12, 74], [24, 80], [44, 76], [60, 80], [74, 74], [72, 67], [66, 69]], .8, 4.2, '#d8eef4', { line: .4 });
  K.spark(82, 14, 6, '#eafcff'); K.motes(6, '#d8f4ff', 14, 12, 88, 80);
}, { fit: .95 });

// 負碑龜甲: thick slab of shell, growth rings, with a corner of carved stone still grown into it
def('turtlePlate', (g, K) => {
  K.shadow(50, 89, 40, 7);
  K.solid(K.P('M14 74 L10 46 L24 24 L48 16 L74 22 L90 42 L88 68 L70 86 L34 88Z'), '#5a4c34', { mat: 'stone', bevel: 6 });
  const top = K.P('M16 66 L15 44 L28 26 L49 19 L72 25 L85 43 L83 62 L67 78 L35 80Z');
  K.solid(top, '#6f6a48', { bevel: 9, gloss: .35, lo: '#25281c', hi: '#c9c08a', in() {
    for (const k of [.82, .64, .46]) K.line(K.poly([[16, 66], [15, 44], [28, 26], [49, 19], [72, 25], [85, 43], [83, 62], [67, 78], [35, 80]].map(q => [50 + (q[0] - 50) * k, 50 + (q[1] - 50) * k])), K.al(k > .7 ? '#2c2c1c' : '#33301e', .75), 2);
    for (const q of [[16, 66], [28, 26], [72, 25], [83, 62], [35, 80], [67, 78]]) K.line(K.P(`M50 50 L${q[0]} ${q[1]}`), K.al('#2a2818', .35), 1.4);
    K.soft(26, 72, 14, '#5e8a3c', .7); K.soft(74, 34, 9, '#6f9a48', .5);
  } });
  // the stub of the stele
  K.solid(K.P('M37 62 L35 22 L41 14 L47 18 L52 10 L63 13 L64 60 L50 66Z'), '#8f918a', { mat: 'stone', bevel: 4 });
  K.solid(K.P('M64 60 L63 13 L69 17 L70 57Z'), '#5c5e5a', { mat: 'stone', bevel: 2 });
  for (const d of ['M40 25 L47 24 M40 29.5 L47 28.5 M39 34.5 L48 33.5 M43.5 25 L43.5 34', 'M53 22 L60 22 L60 33 L53 33Z M53 27.5 L60 27.5', 'M39 43 L48 42 M43.5 39 L43.5 51 M43 43 L39 49 M44 43 L48 48', 'M53 41 L61 40 M57 38 L57 50 M53 45.5 L61 44.5 M52 50.5 L62 49.5']) K.line(K.P(d), '#3a3a36', 1.7);
  K.line(K.P('M47 18 L49 34 L46 46 L49 62'), K.al('#2c2c2a', .7), 1.2);
  K.beam(K.P('M42 54 L48 56 L56 54'), '#d8b860', 1); K.spark(60, 18, 6, '#fff0c0');
}, { fit: .96 });
