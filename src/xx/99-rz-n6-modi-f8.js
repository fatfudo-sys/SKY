// 99-rz-n6-modi-f8.js — 燈井第八層〈血池〉的版面：中央石島、四道堤、池、下臺、四道斜階、上臺、穹頂。先以試煉開放（trial：由灶院的石門直接進來，不點亮吊籠、不算 best）。
//   造景、潮水、三場血祭、首領寫在別的檔案（99-rz-n7-f8-*.js），用 MD.floor('well', 8, {…}) 補上。池水只寫顏色、溫度與聲音。
const XX = window.XX, MD = XX && XX.modi; if (!MD || !MD.floor) return;
const K = XX.qzKit, M = K.M, hyp = Math.hypot, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// 半徑：島 14、池 26、下臺 38（擋土牆）、上臺 52.5；斜階在四個對角，寬 7，由 r 30（高 0）到 r 39（高 4）
const G = MD.pool = { isle: 14, isleH: .3, pool: 26, water: -1.6, bed: -3.4, wall: 38, up: 4, R: 52.5, way: 2, stair: 3.5, s0: 30, s1: 39.2 };
const ramp = (x, z) => { const a = (Math.abs(x) + Math.abs(z)) * Math.SQRT1_2, c = Math.abs(Math.abs(x) - Math.abs(z)) * Math.SQRT1_2; return c < G.stair && a > G.s0 && a < G.s1 ? (a - G.s0) / (G.s1 - G.s0) * G.up : -1; };
G.ramp = ramp; G.onWay = (x, z) => Math.min(Math.abs(x), Math.abs(z)) < G.way;
G.h = (x, z) => { const r = hyp(x, z); if (r < G.isle) return G.isleH; if (r < G.pool) return G.onWay(x, z) ? G.isleH * (1 - (r - G.isle) / (G.pool - G.isle)) : G.bed; const q = ramp(x, z); if (q >= 0) return q; return r < G.wall ? 0 : G.up; };
MD.floor('well', 8, {
  name: '血池', sub: '燈井・第八層', seal: '池', line: '池水是溫的，水滴往上飄。', trial: true, base: 45, off: 1.2, gear: true, live: 24, pay: 8,
  lore: '灶院角落有一道矮石門，摸起來是溫的。\n門後的樓梯比別處深得多，盡頭是一座很大的池子。',
  halls: [{ x: 0, z: 0, r: G.R, h: 0, H: 30, w: 14 }], blend: .4, floor: G.h,
  shell: { kind: 'iron', floorOf: () => null, dome: 40, pier: 6.6, pierW: 1.1, rib: false },
  mood: { amb: [.52, .42, .52], hor: [.12, .038, .046], fog: .3, dark: 1 },
  hazard: (x, z) => { const r = hyp(x, z); return r > G.isle && r < G.pool && !G.onWay(x, z); }, hazardH: 1.5,
  start: { x: 0, z: -48.5, yaw: 0 }, exit: { x: 0, z: -51 }, lamps: [{ id: 'r8', rest: true, lift: false, x: -5.5, z: -48.8, yaw: .5 }],
  route: [[0, -44], [-44, 0], [-31, -31], [-22, -22], [-31, 0], [-7, 0], [0, 0], [0, 31], [22, 22], [33, 33], [44, 0], [33, -33], [22, -22], [31, 0], [9, 0], [0, -31], [22, -22], [31, -31], [0, -46]],      // 走一圈的測試路線
  groups: [
    { id: 'up1', x: 33, z: -33, r: 4, list: [['mz_blade', 3], ['mz_seal', 1]], near: 50 }, { id: 'up2', x: -33, z: -33, r: 4, list: [['mz_blade', 3], ['mz_banner', 1]], near: 50 },
    { id: 'low1', x: 31, z: 6, r: 3, list: [['mz_novice', 5], ['qz_blood_cultist', 1]] }, { id: 'low2', x: -31, z: 6, r: 3, list: [['mz_novice', 4], ['mz_lantern', 1]] }, { id: 'low3', x: 0, z: 31, r: 3, list: [['mz_guard', 1, { rank: 3 }], ['mz_novice', 3]] },
    { id: 'boss', x: 0, z: 0, r: 4, boss: true, name: '血相', title: '池水裡站起來的影子', near: 60, at: [[0, 2, PI]], list: [['shikui', 1, { scale: 1.2 }]] }
  ]
});
// 臺、池、堤、斜階的石頭（這是結構，不是造景；要換材質改 G.look）
const LK = G.look = { deck: [.29, .265, .30], edge: [.50, .43, .42], wall: [.25, .22, .245], isle: [.34, .30, .33], water: [.21, .014, .016] };
MD.floor('well', 8, { build(o) {
  const F = o.F; for (const l of F.lamps) if (l.rest) MD.shell.restLamp(o, l);
  const P = (b, r, a, h, n) => b.V(sin(a) * r, h, cos(a) * r, 0, n || 1, 0, 1, 0, 0, sin(a) * r, -cos(a) * r, 1);
  const flat = (b, r0, r1, a0, a1, h, n, m) => { for (let i = 0; i < n; i++) for (let j = 0; j < (m || 1); j++) { const A = a0 + (a1 - a0) * i / n, B = a0 + (a1 - a0) * (i + 1) / n, p = r0 + (r1 - r0) * j / (m || 1), q = r0 + (r1 - r0) * (j + 1) / (m || 1); b.Q(P(b, p, A, h), P(b, q, A, h), P(b, q, B, h), P(b, p, B, h)); } };
  // 弧面牆：inn = 面朝圓心
  const arc = (b, r, a0, a1, y0, y1, n, inn) => { for (let i = 0; i < n; i++) { const A = a0 + (a1 - a0) * i / n, B = a0 + (a1 - a0) * (i + 1) / n, p = [sin(A) * r, y0, cos(A) * r], q = [sin(B) * r, y0, cos(B) * r], t = [q[0], y1, q[2]], u = [p[0], y1, p[2]]; if (inn) b.face(q, p, u, t, -B * r, y0, 0, .55, 1); else b.face(p, q, t, u, A * r, y0, 0, .55, 1); } };
  // 圓弧 a0…a1 扣掉 holes（[中心角, 半寬角]）之後剩下的幾段
  const cut = (a0, a1, holes) => { let L = [[a0, a1]]; for (const [c, w] of holes) for (const k of [-TAU, 0, TAU]) L = L.flatMap(([p, q]) => { const l = c + k - w, r = c + k + w; return r <= p || l >= q ? [[p, q]] : [...(l > p ? [[p, l]] : []), ...(r < q ? [[r, q]] : [])]; }); return L; };
  const ways = [0, 1, 2, 3].map(k => k * PI / 2), diag = [0, 1, 2, 3].map(k => PI / 4 + k * PI / 2), wa = r => Math.asin(G.way / r), sa = r => Math.asin(G.stair / r);
  for (let s = 0; s < 8; s++) { const a0 = s * PI / 4, a1 = a0 + PI / 4, am = (a0 + a1) / 2;
    o.add({ x: sin(am) * 32, z: cos(am) * 32, y0: -4, r: 13, fn(b, lod) { const n = lod === 2 ? 4 : lod === 3 ? 6 : 12; b.mat(M.FLAG, LK.deck, .95).aux(0);      // 下臺：讓開斜階底下
      flat(b, G.pool, G.s0, a0, a1, 0, n, 1); for (const [p, q] of cut(a0, a1, diag.map(d => [d, sa(34)]))) flat(b, G.s0, G.wall, p, q, 0, Math.max(2, Math.round(n * (q - p) / (a1 - a0))), 2); b.mat(M.ASHLAR, LK.wall); for (const [p, q] of cut(a0, a1, diag.map(d => [d, sa(G.wall)]))) arc(b, G.wall, p, q, -.1, G.up, Math.max(2, Math.round(n * (q - p) / (a1 - a0))), true);
      b.mat(M.ASHLAR, LK.wall, .9); for (const [p, q] of cut(a0, a1, ways.map(d => [d, wa(G.pool)]))) arc(b, G.pool, p, q, G.bed, 0, n, true);
      if (lod < 3) { b.mat(M.STONE, LK.edge); for (const [p, q] of cut(a0, a1, diag.map(d => [d, sa(G.wall)]))) { flat(b, G.wall - .22, G.wall + .5, p, q, G.up + .06, n); arc(b, G.wall - .22, p, q, G.up - .42, G.up + .06, n, true); } for (const [p, q] of cut(a0, a1, ways.map(d => [d, wa(G.pool)]))) { flat(b, G.pool - .25, G.pool + .55, p, q, .05, n); arc(b, G.pool - .25, p, q, -.4, .05, n, true); } } } });
    o.add({ x: sin(am) * 46, z: cos(am) * 46, y0: 3, r: 14, fn(b, lod) { const n = lod === 2 ? 4 : lod === 3 ? 6 : 12; b.mat(M.FLAG, LK.deck).aux(0); for (const [p, q] of cut(a0, a1, diag.map(d => [d, sa(G.wall)]))) flat(b, G.wall, G.s1 + .2, p, q, G.up, Math.max(2, n >> 1)); flat(b, G.s1, G.R + .6, a0, a1, G.up, n, 3); } });
    // 池面（池底只給碰撞）
    o.add({ x: sin(am) * 20, z: cos(am) * 20, y0: -4, r: 9, noSh: true, fn(b, lod) { if (lod === 3) { b.mat(M.STONE, LK.wall); flat(b, G.isle - .5, G.pool + .5, a0, a1, G.bed, 4); return; } b.mat(M.POND, LK.water).aux(2); flat(b, G.isle - .2, G.pool + .1, a0, a1, G.water, lod === 2 ? 4 : 8, lod === 2 ? 1 : 3); b.mat(M.ASHLAR, LK.wall, .9).aux(0); arc(b, G.isle, a0, a1, G.bed, G.isleH, lod === 2 ? 3 : 8, false); } });
  }
  o.add({ x: 0, z: 0, r: 15, fn(b, lod) { const n = lod > 1 ? 16 : 40; b.mat(M.FLAG, LK.isle).aux(0); flat(b, 0, G.isle - .7, 0, TAU, G.isleH, n, 3); b.mat(M.STONE, LK.edge); flat(b, G.isle - .7, G.isle + (lod === 3 ? 0 : .25), 0, TAU, G.isleH, n); if (lod < 3) arc(b, G.isle + .25, 0, TAU, G.isleH - .45, G.isleH, n, false); else arc(b, G.isle, 0, TAU, G.bed, G.isleH, 24, false); } });
  for (const a of ways) o.add({ x: sin(a) * 20, z: cos(a) * 20, y0: -4, r: 8, fn(b, lod) { b.push(0, 0, 0, a); const z0 = G.isle - .4, z1 = G.pool + .4, W = G.way, y = z => G.isleH * (1 - clamp((z - G.isle) / (G.pool - G.isle), 0, 1)) + (lod < 3 ? .012 : 0), n = lod > 1 ? 1 : 6;
    for (let i = 0; i < n; i++) { const p = z0 + (z1 - z0) * i / n, q = z0 + (z1 - z0) * (i + 1) / n; b.mat(M.FLAG, LK.isle).aux(0); b.face([-W, y(p), p], [-W, y(q), q], [W, y(q), q], [W, y(p), p], p, 0, 1); b.mat(M.ASHLAR, LK.wall, .9); b.face([W, G.bed, p], [W, G.bed, q], [W, y(q), q], [W, y(p), p], p, G.bed, 0, .5, 1); b.face([-W, G.bed, q], [-W, G.bed, p], [-W, y(p), p], [-W, y(q), q], -q, G.bed, 0, .5, 1); }
    if (lod < 2) { b.mat(M.STONE, LK.edge); for (const s of [-1, 1]) b.beam([s * (W - .12), G.isleH + .04, G.isle], [s * (W - .12), .04, G.pool], .34, .22); } b.pop(); } });
  // 斜階：碰撞是斜面，看起來是一級一級
  for (const a of diag) o.add({ x: sin(a) * 35, z: cos(a) * 35, y0: 0, r: 8, fn(b, lod) { b.push(0, 0, 0, a); const W = G.stair, z0 = G.s0, z1 = G.s1, n = lod === 2 ? 5 : lod === 3 ? 0 : 20, U = G.up; b.mat(M.STONE, LK.edge, .86).aux(0);
    if (lod === 3) b.face([-W, 0, z0], [W, 0, z0], [W, U, z1], [-W, U, z1], 0, 0); else for (let i = 0; i < n; i++) { const p = z0 + (z1 - z0) * i / n, q = z0 + (z1 - z0) * (i + 1) / n, y = U * i / n, t = U * (i + 1) / n; b.face([-W, y, p], [W, y, p], [W, t, p], [-W, t, p], 0, y, 0, .6, .95); b.face([-W, t, p], [W, t, p], [W, t, q], [-W, t, q], 0, p); }
    b.mat(M.ASHLAR, LK.wall); for (const s of [-1, 1]) { const v = [[s * W, -.1, z0], [s * W, -.1, z1], [s * W, U, z1], [s * W, .02, z0]]; if (s < 0) b.face(v[0], v[1], v[2], v[3], 0, 0); else b.face(v[1], v[0], v[3], v[2], 0, 0); if (lod < 3) { b.mat(M.STONE, LK.edge); b.beam([s * (W + .05), .12, z0 - .1], [s * (W + .05), U + .16, z1 + .1], .5, .42); b.mat(M.ASHLAR, LK.wall); } } b.pop(); } });
  if (F.plain === false) return;
  const L = (x, z, y, R, k) => MD.shell.hang(o, x, z, y, { R, k }); for (let i = 0; i < 8; i++) { const a = (i + .5) * PI / 4; L(sin(a) * 45.5, cos(a) * 45.5, 5.4, 16, 1.25); } for (const a of ways) L(sin(a) * 31, cos(a) * 31, 6.5, 15, 1.25); for (const a of diag) L(sin(a) * 9, cos(a) * 9, 7, 14, 1.3);
} });
