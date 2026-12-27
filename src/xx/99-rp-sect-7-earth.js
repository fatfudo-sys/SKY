// 99-rp-sect-7-earth.js — 搬進「杏雲山院」：住進來就有的東西、舊家當在新院子裡挪到哪、林岫扛桌子來賀的那一幕、兩套現成擺法。
//   房間在 99-rp-sect-6-di.js；門外的樣子在 99-rp-sect-8-earthgate.js；搬家的流程（scene、due）在 99-rp-sect-4-move.js。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, SK = H && H.sect; if (!SK || !SK.di) return;
const near = (a, b) => Math.abs(a - b) < .13;

// ---- 新添的 -------------------------------------------------------------------------------------------------------------------------------------------
SK.start3 = [
  // 靈田：中臺右邊、下院左右
  ['field', 23.75, 11], ['field', 23.75, 13.5], ['field', 4.5, 21], ['field', 7, 21], ['field', 4.5, 23.5], ['field', 7, 23.5], ['field', 20.25, 24.5], ['field', 22.75, 24.5], ['field', 20.25, 27], ['field', 22.75, 27],
  // 藏雲樓
  ['shelf_book', 30, 1.25], ['j_shelf', 32, 1.25], ['shelf_book', 34, 1.25], ['j_desk', 33, 3.75, 1], ['j_chair', 34, 3.75, 3], ['j_vase', 33, 4.25], ['j_lampst', 34.75, 2.25], ['j_rug', 31.25, 4], ['shelf_ware', 29.25, 4.75, 1], ['j_scroll', 34.75, 6, 3], ['j_incense', 34.75, 6.75], ['j_lampst', 29.25, 6.75], ['cushion_sage', 31, 4.25], ['cushion_indigo', 31, 3.25],
  // 正堂東間、靜室
  ['j_wlamp', 19.75, 2.5, 3], ['j_qin', 19.25, 5, 3],
  // 工房
  ['shelf_ware', 31, 22.75], ['h_swords', 33.75, 22.75], ['lampstand', 34.75, 24], ['crate', 30, 27.25], ['crate', 30.5, 27.25], ['woodpile', 32.75, 27.25], ['jar_brown', 34.25, 27.25], ['w_shelf', 34.75, 23.75, 3],
  // 獸舍
  ['sacks', 30.25, 28.75], ['sacks', 34.5, 28.75], ['haystack', 35.25, 32.5], ['broom', 29.75, 30.75, 1],
  // 院子：銅鶴守正堂、石座、銀杏下的石凳
  ['j_crane', 8, 8.75], ['j_crane', 13, 8.75], ['j_rockery', 19.25, 30.25], ['j_bench', 30.5, 10.5], ['j_bench', 33.5, 10.5], ['flower_1', 28.75, 9.25], ['flower_0', 35.25, 9.25]
];
// 舊家當：原來的位子在這裡是石階、路或新田，搬到這幾處（只認還擺在原位的；自己挪過的照自己的）
SK.moved3 = [
  ['w_scroll', 25.25, 20.5, 23.5, 17.25, 0],
  ['bench_farm', 14.5, 4.75, 34.25, 25, 3], ['bench_farm', 14.5, 4.25, 34.25, 25, 3],      // 工作台搬進工房
  ['trays', 13, 8.5, 9.5, 17.75], ['flower_0', 14.75, 9.25, 7.25, 9.75], ['flower_1', 14.75, 9.75, 7.75, 9.75],
  ['lamp_sect', 3.25, 18.75, 8.25, 25.25], ['lamp_sect', 15.25, 9.25, 28.75, 10.75], ['h_lotusjar', 15.25, 10.75, 14.25, 20], ['h_basin', 16.5, 12.25, 4, 13.25], ['flower_1', 16.25, 14.75, 14.25, 21.25], ['flower_2', 16.25, 10.25, 14.25, 21.75], ['rock_b', 1.5, 15.25, 1.25, 20.5],
  ['h_table', 9.5, 19, 30.25, 16.5], ['teaset', 9.25, 19, 30, 16.5], ['h_stool', 8.75, 18.75, 29.5, 16.25], ['h_stool', 10.25, 19.25, 31, 16.75], ['h_stool', 9.75, 18.25, 30.5, 15.75], ['flower_0', 7.25, 18.75, 14.25, 26.25], ['flower_2', 11.25, 18.75, 14.25, 26.75], ['bamboo_tall', 12.75, 19, 35, 20.25], ['maple_yard', 19.5, 9, 25.25, 29.5],
  ['lamp_sect', 14.75, 15.25, 35, 17.5], ['lamp_sect', 7, 23.75, 2.75, 25.25], ['maple_yard', 2.5, 22.25, 1.75, 22.5], ['pine_yard', 14.75, 23.75, 14, 29], ['h_lotusjar', 7, 19.25, 14.25, 23.5], ['rock_a', 14.5, 19, 30.25, 33.25], ['rock_b', 20.5, 24.25, 1.25, 28.75],
  ['h_table', 17.25, 24, 2.25, 27.25], ['teaset', 17, 24, 2, 27.25], ['h_stool', 16.25, 24.25, 1.25, 27.5], ['h_stool', 18.25, 23.75, 3.25, 27], ['h_stool', 17.25, 24.95, 2.25, 28.25], ['flower_1', 21.25, 24.75, 18.75, 23.75], ['flower_2', 15.75, 22.75, 14.25, 24.75], ['flower_2', 13.75, 18.75, 14.25, 27.25]
];
const go = (id, x, z) => { let B, bd = .4; for (const m of SK.moved3) if (m[0] === id) { const c = Math.max(Math.abs(m[1] - x), Math.abs(m[2] - z)); if (c < bd - 1e-6) { bd = c; B = m; } } return B; };      // 住過的家貼齊過格子，差半格以內都認得，取最近的一筆
XX.on('homePromoted', to => { if (to !== 'di') return; const s = H.state(); let n = 0; for (const q of s.objs) { const m = go(q[1], q[2] / 4, q[3] / 4); if (m) { q[2] = Math.round(m[3] * 4); q[3] = Math.round(m[4] * 4); if (m[5] != null) q[4] = m[5]; n++; } } if (n) H.save(true); });
// 給現成擺法用：某一階起始的位置，到了這裡該在哪
SK.at3 = q => { const m = go(q.item, q.at[0], q.at[1]); return m ? [m[3], m[4], m[5]] : q.at; };

// ---- 林岫的賀禮：八尺長的紫檀大案，門太窄，進不去 -------------------------------------------------------------------------------------------------------------
const { M, C, parts: Q } = IN.kit, PI = Math.PI;
IN.kind('j_bigtable', { size: [2.5, 1], h: .84, top: .842, contact: .35, lod: 1, build(b, o, lod) {
  const w = 2.42, d = .92, R = [.60, .32, .26]; b.mat(M.WOOD, R); b.box(0, .76, 0, w, .08, d, { ch: .022, skip: 0 }); b.mat(M.PLANK, [1.0, .60, .42]); b.face([-w / 2 + .10, .8415, d / 2 - .10], [w / 2 - .10, .8415, d / 2 - .10], [w / 2 - .10, .8415, -d / 2 + .10], [-w / 2 + .10, .8415, -d / 2 + .10]); b.mat(M.CERAMIC, [.92, .97, .90]).aux(0); for (const s of [-1, 1]) { b.box(0, .838, s * (d / 2 - .09), w - .18, .006, .010, { skip: 4 }); b.box(s * (w / 2 - .09), .838, 0, .010, .006, d - .18, { skip: 4 }); }
  for (const s of [-1, 1]) for (const q of [-1, 1]) { b.mat(M.WOOD, R); b.box(s * (w / 2 - .16), .06, q * (d / 2 - .13), .125, .70, .125, { ch: .024 }); b.box(s * (w / 2 - .16), 0, q * (d / 2 - .13), .17, .075, .17, { ch: .02 }); b.beam([s * (w / 2 - .22), .60, q * (d / 2 - .13)], [s * (w / 2 - .46), .755, q * (d / 2 - .13)], .05, .06, { ch: .012 }); b.mat(M.BRONZE, [1.02, .84, .54]); b.box(s * (w / 2 - .028), .755, q * (d / 2 - .028), .064, .09, .064, { ch: .008, skip: 0 }); }
  b.mat(M.WOOD, R, .92); for (const q of [-1, 1]) { b.box(0, .645, q * (d / 2 - .13), w - .42, .11, .034, { ch: .010, skip: 0 }); if (!lod) { b.mat(M.WOOD, R, 1.5); b.push(0, 0, 0, q > 0 ? 0 : PI); IN.kit.sty.fret(b, -w / 2 + .40, w / 2 - .40, .665, .070, d / 2 - .112); b.pop(); b.mat(M.WOOD, R, .92); } } for (const s of [-1, 1]) b.box(s * (w / 2 - .16), .20, 0, .05, .06, d - .34, { ch: .012, skip: 0 }); b.box(0, .205, 0, w - .40, .05, .06, { ch: .012, skip: 0 });
  if (lod) return; b.mat(M.CLOTH, [.72, .16, .12]).aux(0); b.box(0, .7555, 0, .15, .092, d + .010, { ch: .02, skip: 0 }); for (const m of [-1, 1]) b.sheet((u, v) => [m * (.02 + v * .17), .855 + .055 * Math.sin(v * PI) - v * .008, (u - .5) * .13 * (1 - .4 * Math.sin(v * PI))], 3, 5, .1, .2); b.lump(0, .865, 0, .045, .030, .045, 8, 5, .05, Q.rng(.3));
} });
XX.onReady(() => {
  H.item('big_table', { name: '林岫的大案', k: 'j_bigtable', cat: 'furn', sz: 'l', el: '木', cost: {}, style: 'jade', one: 1, gift: 1, text: '林岫從山下扛上來的賀禮。門太窄，先擺在銀杏樹下，擺著擺著就不想搬了' }); const R = H.rooms.di; if (R) R.start.push({ item: 'big_table', at: [32, 9.5], r: 0 });
  if (!H.sample) return; const T = H.TIERS, no = T.findIndex(t => t.id === 'di');
  // 書樓臥雲：床與妝台搬進藏雲樓，正堂東間成了琴室
  const ALT = { bed_farm: [13.75, 1.75, 34.25, 5.25, 0], dresser: [14.75, 3, 29.25, 3, 1], rug_small: [13, 3, 32.5, 5.5], j_desk: [33, 3.75, 17.5, 4, 0], j_chair: [34, 3.75, 17.5, 3.25, 0], j_vase: [33, 4.25, 17.75, 4], j_rug: [31.25, 4, 13, 3.25], j_scroll: [34.75, 6, 14.75, 4.5, 3], cushion_indigo: [31, 3.25, 31, 5.25] };
  const get = alt => { const o = []; for (let k = 0; k <= no; k++) for (const q of H.rooms[T[k].id].start) { let p = SK.at3(q), r = p[2] != null ? p[2] : q.r | 0; const m = alt && ALT[q.item]; if (m && near(m[0], q.at[0]) && near(m[1], q.at[1])) { p = [m[2], m[3]]; if (m[4] != null) r = m[4]; } o.push([q.item, Math.round(p[0] * 4), Math.round(p[1] * 4), r]); } return { o, f: [], w: [], k: {}, t: [] }; };
  H.sample('di', { n: '剛搬來的樣子', text: '宗門交到你手上時的模樣。', get: () => get(0) }); H.sample('di', { n: '書樓臥雲', text: '床與妝台搬進藏雲樓，枕著書睡；書案挪到正堂東間，正屋鋪上雲毯待客。', get: () => get(1) });
}, 'sect:earth');
})();
