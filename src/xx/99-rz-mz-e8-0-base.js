// 99-rz-mz-e8-0-base.js — 燈井第八層〈血池〉：尺寸、共用小工具、登記。
//   檔案：e8-0 尺寸與登記、e8-1 石作（池、臺、階、島）、e8-2 牆與穹頂、e8-3 陳設（倒懸大燈、祭鼎、空房）、e8-4 水、e8-5 人影與霧、e8-6 規矩（潮、三場血祭）
//   本檔排在 XX.modi 之前載入，所以登記都等到 onReady。說明見 docs/modules/modi-pool.md
const XX = window.XX, Z = XX && XX.mz, K = XX && XX.qzKit; if (!Z || !K) return;
const hyp = Math.hypot, TAU = Math.PI * 2;
const E8 = Z.e8 = Z.e8 || { tags: {} };
// 半徑與高度（以石島中心為原點，下臺 y = 0；地形、危險區在 99-rz-n6-modi-f8.js，這裡的數字必須和它一致）
Object.assign(E8, {
  isle: 14, isleH: .3, pool: 26, water: -1.6, bed: -3.4, wall: 38, up: 4, R: 52.5, way: 2, stair: 3.5, s0: 30, s1: 39.2,
  N: 32, spring: 22.4, dome: 54.2, rise: 11.6, eye: 7.6,                                     // 牆分 32 間；穹頂起點、半徑、矢高、頂上鐵圈的半徑
  altars: [Math.PI, Math.PI / 3, -Math.PI / 3], altR: 33.4,                                       // 三座祭鼎的方位（由 +z 起算）
  falls: [2, 10, 18, 26], doors: [0, 8, 16, 24],                                             // 有瀑的間、有門的間（16 = 進來的門，8 = 空房）
  lamp: { y: 14.4 }                                                                          // 倒懸大燈的火離地
});
E8.p = (a, r) => [Math.sin(a) * r, Math.cos(a) * r]; E8.a = i => i * TAU / E8.N;
E8.h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
E8.domeAt = t => { const w = t * Math.acos(E8.eye / E8.dome); return [E8.dome * Math.cos(w), E8.spring + E8.rise * Math.sin(w)]; };
// 登記：同一個 tag 再叫一次就換掉上次的掛鉤（調整時整檔重貼用）
E8.reg = (tag, part) => XX.onReady(() => {
  const MD = XX.modi; if (!MD || !MD.has('well', 8)) return; const F = MD.floor('well', 8), old = E8.tags[tag];
  if (old) for (const h of MD.HOOKS) F.H[h] = F.H[h].filter(f => !old.includes(f)); E8.tags[tag] = MD.HOOKS.map(h => part[h]).filter(Boolean);
  MD.floor('well', 8, part);
}, 'e8:' + tag);
// 白牆版的地、牆、燈全部收掉，由 e8-1…3 重做；光線：冷灰的底光，紅只從燈與池來
XX.onReady(() => {
  const MD = XX.modi; if (!MD || !MD.has('well', 8)) return; const F = MD.floor('well', 8); F.H.build = []; F.shell = null; F.plain = false; E8.F = F;
  Object.assign(F, { lampLight: [1.16, .43, .21] });
  MD.floor('well', 8, { mood: { amb: [.35, .365, .47], hor: [.115, .040, .046], fog: .34, dark: 1, sun: [.62, .33, .25], dir: [.35, .86, .36] } });
}, 'e8:base');
E8.toRoom = (x, z) => hyp(x - 47, z);
