// 99-rz-n6-modi-f1.js — 燈井第一層〈迎客廊〉的版面：五個廳、通道、站位、門、燈。造景、敵人的規矩、首領各寫在別的檔案（99-rz-n7-f1-*.js），用同一個 MD.floor('well', 1, {…}) 補上。
const XX = window.XX, MD = XX && XX.modi; if (!MD || !MD.floor) return;
const K = XX.qzKit, M = K.M;
MD.floor('well', 1, {
  name: '迎客廊', sub: '燈井・第一層', seal: '鞋', line: '進來的人，先把鞋脫在這裡。', base: 28, off: -.5, gear: true, live: 24,
  lore: '鐵門後面是一道往下的石階。\n底下有燈，燈旁邊整整齊齊擺滿了鞋。',
  // 廳：x, z, r 半徑, h 地高, H 廳高（地到頂）, w 牆高；通道：p 折線 [x, z, 地高], w 半寬, H, w1 牆高
  halls: [{ x: 0, z: -46, r: 9, h: 0, H: 7.5, w: 5 }, { x: -24, z: -30, r: 11, h: -1.5, H: 9.5, w: 5.8 }, { x: 0, z: -6, r: 17, h: -3, H: 17, w: 9 }, { x: 30, z: -14, r: 10, h: -2, H: 10, w: 6 }, { x: 0, z: 34, r: 18, h: -5, H: 21, w: 11 }],
  ways: [{ p: [[-5, -43, 0], [-18, -35, -1.5]], w: 3.6, H: 7, w1: 4.8 }, { p: [[-19, -23, -1.5], [-9, -14, -3]], w: 3.8, H: 7.4, w1: 4.8 }, { p: [[13, -8, -3], [24, -12, -2]], w: 3.6, H: 7.2, w1: 4.8 }, { p: [[0, 8, -3], [0, 20, -5]], w: 4.4, H: 8.4, w1: 5.6 }],
  shell: { kind: 'stone', pier: 5.4 },
  mood: { amb: [.36, .35, .46], hor: [.075, .045, .055], fog: .4, dark: 1 },
  start: { x: 0, z: -49, yaw: 0 }, exit: { x: 0, z: -52.6 }, down: { x: 0, z: 49 },
  lamps: [{ id: 'r1', rest: true, x: -4.2, z: -48.4, yaw: .7 }],
  doors: [{ id: 'g2', x: 0, z: 13.4, w: 8.6, h: 7, open: ['h2', 'h3'] }],
  groups: [
    { id: 'h1', hall: 1, list: [['mz_novice', 4], ['qz_blood_cultist', 1]] },
    { id: 'h2', hall: 2, list: [['mz_novice', 4], ['mz_blade', 2], ['mz_lantern', 1], ['qz_blood_cultist', 1]] },
    { id: 'h3', hall: 3, list: [['mz_blade', 3], ['mz_banner', 1]] },
    { id: 'boss', hall: 4, boss: true, name: '鎮獄力士', title: '迎客廊的守門人', near: 34, at: [[0, 38, Math.PI]], list: [['shikui', 1, { scale: 1.25 }]] },
    { id: 'h4', hall: 4, when: 'call', list: [['mz_novice', 6]] }
  ]
});
// 白牆：柱、燈、階緣，讓廳有尺度。造景的人可以把 part: 'plain' 這一段關掉（F.plain = false）
MD.floor('well', 1, { build(o) {
  const F = o.F; for (const l of F.lamps) if (l.rest) MD.shell.restLamp(o, l); MD.shell.doorFrames(o); if (F.plain === false) return;
  const col = (x, z, h) => o.at(x, z, 0, (b, lod) => MD.shell.column(b, lod, h, .95), { r: 4 });
  for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * 6.2832; col(Math.sin(a) * 10.5, -6 + Math.cos(a) * 10.5, 12.5); } for (let k = 0; k < 6; k++) { const a = (k + .5) / 6 * 6.2832; col(Math.sin(a) * 12.5, 34 + Math.cos(a) * 12.5, 15.5); }
  const L = (x, z, y, R, k) => MD.shell.hang(o, x, z, y, { R, k }); L(0, -46, 4.6, 9, 1); L(-24, -30, 5.2, 11, 1); L(30, -14, 5.4, 10, 1); for (const a of [0, 2.09, 4.19]) L(Math.sin(a) * 6.5, -6 + Math.cos(a) * 6.5, 6.4, 11, 1); for (const a of [.52, 2.62, 4.71]) L(Math.sin(a) * 8, 34 + Math.cos(a) * 8, 7.4, 13, 1.1); L(-12, -39, 4.4, 7, .8); L(-14, -18.5, 4.6, 7, .8); L(19, -10, 4.4, 7, .8); L(0, 15, 5.4, 7, .8);
} });
