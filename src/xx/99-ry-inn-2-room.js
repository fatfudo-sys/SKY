// 99-ry-inn-2-room.js — 孫羊正店（二）：兩間房。inn-hall 一樓大堂（酒罈牆、曲尺櫃、說書臺、看得見火的廚下、題詩壁、告示板、樓梯），inn-up 二樓雅間（四間閣子、臨窗茶座、兩間客房）；門在青州主街南側。
//   桌子的位置與誰坐哪裡都從這裡的 INN.TABLES 來（99-ry-inn-3-folk.js 排人、99-ry-inn-4-play.js 上菜共用）。說明：docs/modules/city-shops.md 第二節。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior; if (!IN || !IN.kinds.ry_stage) return;
const PI = Math.PI, INN = XX.inn = { HALL: 'inn-hall', UP: 'inn-up' }, call = (n, ...a) => () => INN[n] && INN[n](...a);

// ---- 桌子：id、房間、位置、桌上擺什麼（ry_ 開頭是整桌的擺設）；set 省略 = 空桌，主角可以坐 --------------------------------------------------------
// 座位 0 北 1 東 2 南 3 西，都在桌心外 .75 公尺
const TABLES = INN.TABLES = [
  { id: 'a', room: 'inn-hall', x: 4, z: 7.5, set: 'set0' }, { id: 'b', room: 'inn-hall', x: 4, z: 11, set: 'chess' }, { id: 'c', room: 'inn-hall', x: 4, z: 14.5, set: '' },
  { id: 'd', room: 'inn-hall', x: 8, z: 7.5, set: 'goods' }, { id: 'e', room: 'inn-hall', x: 8, z: 11, set: 'set1' }, { id: 'f', room: 'inn-hall', x: 8, z: 14.5, set: 'set3' },
  { id: 'g', room: 'inn-hall', x: 14, z: 12, set: '' }, { id: 'h', room: 'inn-hall', x: 14, z: 15.5, set: 'set2' },
  { id: 'i', room: 'inn-hall', x: 17.5, z: 10, set: 'papers' }, { id: 'j', room: 'inn-hall', x: 17.5, z: 13, set: 'set3' }, { id: 'k', room: 'inn-hall', x: 21.5, z: 10, set: 'set4' }, { id: 'l', room: 'inn-hall', x: 21.5, z: 13, set: 'set1' }, { id: 'm', room: 'inn-hall', x: 17.5, z: 16, set: 'set0' }, { id: 'n', room: 'inn-hall', x: 21.5, z: 16, set: '' },
  { id: 'u1', room: 'inn-up', x: 2.5, z: 3, set: 'set4', dark: 1 }, { id: 'u2', room: 'inn-up', x: 6.5, z: 3, set: 'papers', dark: 1 }, { id: 'u3', room: 'inn-up', x: 10, z: 3, set: 'set1', dark: 1 }, { id: 'u4', room: 'inn-up', x: 13.5, z: 3, set: '', dark: 1 }, { id: 'u5', room: 'inn-up', x: 7.5, z: 9, set: '', dark: 1 }, { id: 'u6', room: 'inn-up', x: 11.5, z: 9, set: 'set4', dark: 1 }
];
INN.table = id => TABLES.find(t => t.id === id) || null; INN.seat = (t, i) => [t.x + [0, .75, 0, -.75][i], t.z + [-.75, 0, .75, 0][i], [0, -PI / 2, PI, PI / 2][i]];
INN.free = t => !t.set; const sits = o => () => { const t = TABLES.find(q => q.id === o.opt.tb); return INN.sit && INN.sit(t); };
const tables = room => { const R = []; for (const t of TABLES) { if (t.room !== room) continue; R.push({ k: 'ry_table', at: [t.x, t.z], v: t.dark ? 1 : 0, tb: t.id, fixed: true, use: { label: '坐下點菜', r: 1.75, prio: .06, when: () => !!INN.can && INN.can(t) && !(INN.dine && INN.dine.on), fn: o => sits(o)() } }); for (let i = 0; i < 4; i++) { const s = INN.seat(t, i); R.push({ k: 'ry_form', at: [s[0], s[1]], r: i & 1, fixed: true }); } R.push({ k: t.set ? 'ry_' + t.set.replace(/\d/, '') : 'ry_set', at: [t.x, t.z], v: t.set ? +(t.set.match(/\d/) || [0])[0] : 5, tb: t.id, topset: 1 }); } return R; };
const F = (k, x, z, o) => Object.assign({ k, at: [x, z], free: true }, o);

// ---- 一樓 --------------------------------------------------------------------------------------------------------------------------------------
IN.define({
  id: 'inn-hall', name: '孫羊正店', sub: '青州城 · 一樓大堂', size: [25, 22], ground: { mat: 'soil', tufts: 0 }, surround: { kind: 'town' }, spawn: { x: 11.5, z: 17, yaw: PI }, cam: { h: 11, max: 20 }, pace: .95, inn: 1,
  houses: [{ x: 1, z: 1, w: 23, d: 17, y: .15, h: 3.7, roof: 'xie', floor: 'plank', style: 'plaster', wood: [1.5, .66, .50], walls: {
    n: { win: [] }, e: { win: [{ at: 15.6, w: 1.5, pat: 2 }] }, w: { win: [{ at: 4.4, w: 1.8, pat: 1 }, { at: 8.4, w: 1.8, pat: 1 }, { at: 12.4, w: 1.8, pat: 1 }] },
    s: { door: [{ at: 10.5, w: 2.8, h: 2.7, style: 'open' }], win: [{ at: 3, w: 2.2, pat: 2 }, { at: 7, w: 1.8, pat: 2 }, { at: 14.5, w: 1.8, pat: 2 }, { at: 19, w: 2.2, pat: 2 }] } } }],
  floors: [{ x: 18, z: 1.1, w: 5.9, d: 6.1, y: .16, mat: 'flag', plinth: false }, { x: 11, z: 6.5, w: 4.5, d: 3, y: .45, mat: 'plank', plinth: false, walk: false }, { x: 1.4, z: 1.6, w: 8, d: 2, y: .165, mat: 'mat', plinth: false },
    { x: 10, z: 18.15, w: 3, d: .55, y: .08, mat: 'stone', plinth: false }, { x: -3.9, z: 18.68, w: 32.8, d: 6.4, y: .02, mat: 'flag' }, { x: .6, z: 18.12, w: 23.8, d: .57, y: .024, mat: 'brick' }],
  doors: [{ id: 'out', x: 11.5, z: 18.9, yaw: PI, to: 'exit', label: '離開孫羊正店' }, { id: 'up', x: 11.6, z: 1.9, yaw: -.71, r: 1.1, to: 'inn-up', toDoor: 'down', label: '上二樓雅間', step: .95 }],
  objects: [
    // 櫃上：酒罈牆、曲尺櫃、水牌
    { k: 'ry_jarwall', at: [2.5, 1.25], v: 0 }, { k: 'ry_jarwall', at: [5.5, 1.25], v: 1 }, { k: 'ry_jarwall', at: [8.5, 1.25], v: 2 },
    { k: 'ry_counter', at: [4, 4], use: { label: '找孫三娘', r: 1.6, prio: .2, fn: call('desk') } }, { k: 'ry_counter', at: [6, 4], v: 1, use: { label: '找孫三娘', r: 1.6, prio: .2, fn: call('desk') } }, { k: 'ry_counter', at: [8, 4], end: 1, use: { label: '找孫三娘', r: 1.6, prio: .2, fn: call('desk') } }, { k: 'ry_counter', at: [9.5, 3.5], r: 1, end: 1 },
    F('ry_menu', 5, 4.1, { v: 0 }), F('ry_menu', 8, 4.1, { v: 1 }), { k: 'ry_warm', at: [3.5, 4] }, { k: 'hc_abacus', at: [5.25, 4.0] }, { k: 'hc_ledger', at: [6, 4] }, { k: 'ry_coins', at: [6.75, 4] }, { k: 'candle', at: [4.5, 4] }, { k: 'ry_beckon', at: [8.5, 4] }, { k: 'ry_warm', at: [9.5, 3], r: 1 }, { k: 'candle', at: [9.5, 4], r: 1 },
    F('hc_plaque', 5.5, 1.62, { t: '孫羊正店', w: 2.9, up: 2.98 }), F('jar', 1.35, 4.6, { v: 0 }), F('jar', 1.4, 5.1, { v: 1 }), F('jar', 1.9, 4.75, { v: 2 }),
    // 樓梯
    { k: 'ry_stairs', at: [14.5, 1.75] }, F('hc_couplet', 11.5, 1.25, { t: '開壜十里香' }), { k: 'ry_bonsai', at: [16.75, 3.25], v: 1 },
    // 廚下
    { k: 'ry_pass', at: [18.25, 2], r: 3, t: '灶君在' }, { k: 'ry_pass', at: [18.25, 4], r: 3, t: '火候到' }, { k: 'ry_pass', at: [19, 7.25], t: '鮮酒羊' }, { k: 'ry_pass', at: [21, 7.25], t: '孫家味' }, { k: 'ry_pass', at: [23, 7.25], t: '趁熱吃' },
    { k: 'ry_range', at: [21.25, 1.5] }, { k: 'ry_chop', at: [23.5, 4], r: 3 }, { k: 'ry_chop', at: [20.5, 4.75], v: 1 }, F('ry_larder', 23.75, 4.2, { r: 3, w: 3.4, v: 1, up: 2.7 }), F('ry_larder', 20.6, 1.25, { w: 3.2, v: 0, up: 2.85 }), { k: 'jar', at: [23.75, 1.75] }, { k: 'jar', at: [23.25, 1.25], v: 1 }, { k: 'woodpile', at: [18.75, 1.25], r: 0 }, { k: 'ry_veg', at: [23.75, 5.75], v: 0 }, { k: 'ry_veg', at: [23.75, 6.25], v: 1 }, { k: 'ry_veg', at: [23.25, 6.5], v: 2 }, { k: 'ry_tray', at: [18.25, 3.2], free: true, y: .9, v: 1 }, { k: 'ry_dish', at: [18.25, 2.3], v: 6 }, { k: 'ry_dish', at: [18.25, 4.3], v: 0 }, { k: 'ry_dish', at: [21, 7.25], v: 3 },
    // 說書臺
    F('ry_stage', 13.25, 8.0, { y: -.30 }), F('ry_bigscreen', 13.25, 7.0), F('ry_tell', 12.35, 8.55), F('ry_qin', 14.45, 8.50, { r: 0 }), F('stool', 14.45, 7.95), F('ry_silk', 13.25, 6.42, { w: 4.7, up: 3.0, c: 'red' }), F('lampstand', 11.35, 9.15), F('lampstand', 15.15, 9.15),
    ...tables('inn-hall'),
    // 柱、枋、燈、綵帛、酒旗
    ...[[6.25, 9.25], [6.25, 12.75], [10.75, 6.25], [15.75, 6.25], [15.75, 10.75], [15.75, 14.25], [19.75, 10.75], [19.75, 14.25]].map(p => ({ k: 'ry_col', at: p })),
    F('ry_beam', 3, 1.12, { w: 3.9, up: 3.22 }), F('ry_beam', 7, 1.12, { w: 3.9, up: 3.22 }), F('ry_beam', 11, 1.12, { w: 3.9, up: 3.22 }), F('ry_beam', 15, 1.12, { w: 3.9, up: 3.22 }), F('ry_beam', 20.5, 1.12, { w: 6.9, up: 3.22 }), F('ry_beam', 23.88, 3.5, { r: 3, w: 4.9, up: 3.22 }), F('ry_beam', 23.88, 8.5, { r: 3, w: 4.9, up: 3.22 }), F('ry_beam', 23.88, 14.3, { r: 3, w: 6.6, up: 3.22 }),
    F('ry_beam', 13.25, 6.25, { w: 4.9, up: 2.96 }), F('ry_beam', 17.75, 10.75, { w: 3.9, up: 2.96 }), F('ry_beam', 17.75, 14.25, { w: 3.9, up: 2.96 }), F('ry_beam', 6.25, 11, { r: 1, w: 3.4, up: 2.96 }),
    F('ry_lamps', 6.55, 11, { r: 1, w: 3.4, up: 3.2 }), F('ry_lamps', 3.65, 9.25, { w: 4.9, up: 3.25 }), F('ry_lamps', 3.65, 12.75, { w: 4.9, up: 3.25 }), F('ry_lamps', 17.75, 11.05, { w: 3.7, up: 3.2 }), F('ry_lamps', 17.75, 14.55, { w: 3.7, up: 3.2 }), F('ry_lamps', 21.85, 14.25, { w: 3.9, up: 3.25 }), F('ry_gourd', 10.33, 6.25, { up: 2.62 }), F('ry_gourd', 16.17, 6.25, { up: 2.62 }), F('ry_gourd', 21.0, 7.62, { up: 2.72 }),
    { k: 'rug', at: [11.5, 14], size: [2, 7], r: 0 },
    F('ry_flag', 10.75, 5.92, { t: '香醪', up: 2.9, c: 'white' }), F('ry_flag', 23.72, 7.05, { r: 3, t: '羊羔酒', up: 3.0 }), F('ry_silk', 20.6, 7.5, { w: 5.2, up: 3.32, c: 'blue' }), F('ry_silk', 11.5, 17.75, { r: 2, w: 3.0, up: 3.3, c: 'gold' }),
    // 東牆：題詩壁、告示板、書畫
    { k: 'ry_poem', at: [23.75, 10], r: 3, free: true }, { k: 'ry_board', at: [23.75, 13.5], r: 3, free: true, use: { label: '看告示板', r: 1.6, prio: .4, fn: call('board') } }, { k: 'ry_bonsai', at: [23.5, 17.5] }, { k: 'ry_bonsai', at: [1.5, 17.5], v: 1 }, { k: 'ry_arms', at: [9, 17.75], r: 2 }, { k: 'ry_arms', at: [1.25, 15.75], r: 1 },
    { k: 'shelf', at: [1.25, 11], r: 1, v: 2 }, { k: 'chest', at: [1.25, 7.5], r: 1, red: 1 }, { k: 'vase', at: [1.25, 7.5] }, { k: 'jar', at: [15.75, 17.75], v: 0 }, { k: 'jar', at: [16.25, 17.75], v: 1 },
    // 門外
    F('lantern', 9.3, 18.9), F('lantern', 13.8, 18.9), F('ry_flag', 14.9, 18.7, { t: '孫羊店', up: 3.3, c: 'blue' }), F('crate', 3.2, 18.6), F('jar', 4.0, 18.6), F('jar', 4.5, 18.65, { v: 1 }), F('planter', 18.5, 18.6, { v: 1 }), F('planter', 20.4, 18.6), F('willow', -1.8, 20.6, { s: .8 }), F('willow', 27, 20.2, { s: .75 }), F('bamboo', -.6, 5.2, { s: .9 }), F('bamboo', -.9, 9.0, { s: .8 }), F('bamboo', 25.4, 4.4, { s: .85 })
  ],
  lights: [{ x: 3.6, z: 2.5, y: 2.5, r: 5.5, k: 1.35, col: [1, .7, .4], halo: 0 }, { x: 7.8, z: 2.5, y: 2.5, r: 5.5, k: 1.35, col: [1, .7, .4], halo: 0 }],
  outside: [], people: [], onEnter: d => INN.onRoom && INN.onRoom(d), allow: { jump: true }
});

// ---- 二樓 --------------------------------------------------------------------------------------------------------------------------------------
const booth = (x, i) => [F('ry_drape', x, 5.0, { w: 3.1, h: 2.55, c: ['sage', 'rose', 'blue', 'gold'][i] }), F('scroll', x - .85, 1.25, { v: i }), F('hc_plaque', x + .55, 1.25, { t: ['聽雨', '醉月', '觀濤', '臥雲'][i], w: 1.2, up: 2.32 }), F('ry_gourd', x, 3, { up: 2.35 })];
IN.define({
  id: 'inn-up', name: '孫羊正店', sub: '青州城 · 二樓雅間', size: [22, 12], ground: null, surround: { kind: 'town' }, spawn: { x: 3, z: 7, yaw: 1 }, cam: { h: 10, max: 16 }, pace: .9, inn: 1,
  houses: [{ x: 1, z: 1, w: 20, d: 10, y: 0, h: 3.0, roof: null, dim: 1, style: 'plaster', wood: [1.5, .66, .50], walls: { n: { win: [{ at: 2.3, w: 1.7, pat: 2, y: .9, h: 1.3 }, { at: 5.4, w: 1.5, pat: 2, y: .9, h: 1.3 }, { at: 8.9, w: 1.5, pat: 2, y: .9, h: 1.3 }, { at: 12.3, w: 1.5, pat: 2, y: .9, h: 1.3 }, { at: 16.4, w: 1.6, pat: 1 }] }, e: { win: [{ at: 3.6, w: 1.6, pat: 1 }, { at: 8.4, w: 1.4, pat: 1 }] }, s: { win: [{ at: 4.6, w: 2.4, pat: 0 }, { at: 8.6, w: 2.4, pat: 0 }, { at: 12.4, w: 2.4, pat: 0 }] }, w: { win: [{ at: 6, w: 1.6, pat: 1 }] } } }],
  walls: [{ house: 0, x0: 15.5, z0: 1, x1: 15.5, z1: 11, door: [{ at: 4.1, w: 1.3, style: 'curtain' }, { at: 9.0, w: 1.3, style: 'curtain' }] }, { house: 0, x0: 15.5, z0: 6, x1: 21, z1: 6 }],
  floors: [], doors: [{ id: 'down', x: 2.6, z: 10.2, yaw: 2.78, r: 1.15, to: 'inn-hall', toDoor: 'up', label: '下樓到大堂', step: 1.7 }],
  objects: [
    ...[4.75, 8.25, 11.75].flatMap(x => [2, 4].map((z, j) => ({ k: 'ry_part', at: [x, z], r: 1, v: j }))), ...[2.75, 6.5, 10, 13.6].flatMap(booth), ...tables('inn-up'),
    F('ry_well', 2.6, 10.1), { k: 'ry_rail', at: [2.0, 9.25], free: true }, { k: 'ry_rail', at: [4.25, 10.0], r: 1, free: true },
    F('ry_lamps', 5.2, 6.6, { w: 4.4, up: 2.85 }), F('ry_lamps', 11.2, 6.6, { w: 4.4, up: 2.85 }), F('ry_beam', 5.7, 1.10, { w: 9.0, up: 2.62 }), F('ry_beam', 12.8, 1.10, { w: 5.0, up: 2.62 }), { k: 'mat', at: [7.5, 9], size: [3, 3], c: 'red' }, { k: 'mat', at: [11.5, 9], size: [3, 3] }, { k: 'ry_bonsai', at: [5.5, 10.5] }, { k: 'ry_bonsai', at: [14.5, 10.5], v: 1 }, { k: 'ry_warm', at: [14.75, 7.25], free: true, y: .56 }, { k: 'chest', at: [14.75, 7.25], r: 3, red: 1 }, { k: 'lampstand', at: [15.25, 6.25] }, { k: 'lampstand', at: [1.25, 6.25] }, { k: 'shelf', at: [1.25, 7.75], r: 1, v: 1 }, { k: 'jar', at: [9.5, 10.75], v: 1 },
    // 上房「枕流」
    { k: 'bed', at: [20.25, 2.25], c: 'indigo', use: { label: '在上房歇息', r: 1.7, prio: .5, fn: call('rest') } }, { k: 'rug', at: [18.25, 3.25], size: [2, 1.5], c: 'indigo' }, { k: 'table', at: [17.25, 1.5], red: 1 }, { k: 'candle', at: [17.75, 1.5] }, { k: 'scrolls', at: [17, 1.5] }, { k: 'chair', at: [17.25, 2.5], r: 2 }, { k: 'ry_wash', at: [20.75, 4.25], r: 3 }, { k: 'ry_bathtub', at: [20.0, 5.25] }, { k: 'chest', at: [16.5, 5.75], r: 2 }, { k: 'vase', at: [16.5, 5.75] }, { k: 'screen', at: [18, 5.0], r: 0 }, F('scroll', 18.9, 1.25, { v: 2 }), { k: 'lampstand', at: [19.0, 1.25] },
    // 客房「漱石」
    { k: 'bed', at: [20.25, 7.5], c: 'plum', use: { label: '在客房歇息', r: 1.7, prio: .5, fn: call('rest') } }, { k: 'rug', at: [18.25, 8.25], size: [2, 1.5], c: 'plum' }, { k: 'table', at: [17.25, 6.75], red: 1 }, { k: 'candle', at: [17.75, 6.75] }, { k: 'teaset', at: [17, 6.75] }, { k: 'stool', at: [17.25, 7.75] }, { k: 'ry_wash', at: [20.75, 9.75], r: 3 }, { k: 'chest', at: [18.5, 10.75], r: 2, red: 1 }, { k: 'ry_beckon', at: [18.5, 10.75] }, F('scroll', 18.9, 6.25, { v: 1 }), { k: 'lampstand', at: [16.25, 10.5] }
  ],
  outside: [], people: [], onEnter: d => INN.onRoom && INN.onRoom(d), allow: { jump: true }
});
{ const K = IN.kit, M = K.M, C = K.C; IN.kind('ry_well', { size: [3, 1.5], h: .02, layer: 'rug', walk: 1, solid: false, contact: 0, shadow: false, lod: 1, build(b) { b.mat(M.DARK, [.10, .07, .06]); b.face([-1.45, .010, .65], [1.45, .010, .65], [1.45, .010, -.65], [-1.45, .010, -.65]); for (let i = 0; i < 6; i++) { b.mat(M.PLANK, C.mid, .95 - i * .14); const x = 1.40 - i * .30; b.face([x - .27, .014, .62], [x, .014, .62], [x, .014, -.62], [x - .27, .014, -.62]); b.mat(M.PLANK, C.dark, .8 - i * .1); b.face([x - .30, .018, .62], [x - .27, .018, .62], [x - .27, .018, -.62], [x - .30, .018, -.62]); } } }); }

// ---- 街上的門：綵樓歡門底下 ---------------------------------------------------------------------------------------------------------------------
let door = null, dT = 0; INN.door = () => door;
XX.reg('tick', Object.assign(function innDoor(dt) { if (door || (dT -= dt) > 0) return; dT = 1; const s = XX.cityShop && XX.cityShop.list.find(q => q.k === 'zheng'); if (!s) return; const y = s.y == null ? XX.qzLife.hL(1200 - s.x, s.z - 300) + XX.qingming.O.y : s.y; door = { x: s.x, y, z: s.z, r: s.r }; IN.door({ id: 'inn-hall', x: s.x, z: s.z, y, yaw: 0, r: Math.max(2.2, s.r), prio: .5, room: 'inn-hall', at: 'out', label: '進孫羊正店', outX: s.x, outZ: s.z - .2, cy: 0 }); }, { label: 'innDoor' }));
/** 進店：在街上從門進去；別處（測試、傳送）直接進大堂，出來時站在門口 */
INN.enter = (o = {}) => { if (IN.active && IN.room.inn && !o.room) return true; const d = door, y = d ? d.y : S.player.y; return IN.enter(o.room || 'inn-hall', Object.assign({ at: 'out' }, d ? { from: { x: d.x, z: d.z - .2, y, yaw: PI, cy: 0 } } : null, o)); };
INN.inside = () => !!(IN.active && IN.room && IN.room.inn);
})();
