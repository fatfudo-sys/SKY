// 99-rp-sect-9-tian-4-move.js — 搬進「攬月雲庭」：新添的家當、舊東西各歸各屋、擠不下就近挪、田排進新的田畦、三套現成擺法、擴地要等宗門升等。
//   換位子只改座標，物件編號不動（田裡的作物、品級跟著編號走，一棵都不會少）。搬家的流程（scene、due）在 99-rp-sect-4-move.js。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, SK = H && H.sect; if (!SK || !SK.tian) return;
const near = (a, b) => Math.abs(a - b) < .13, hyp = Math.hypot, R4 = v => Math.round(v * 4), tryq = f => { try { return f(); } catch (e) { return undefined; } };
// 田的位子：雲臺右手邊十二塊、左手邊六塊、湖臺十六塊（前三十二塊先開）；擴地以後南邊兩排
const FIELDS = SK.tianFields = []; { const g = (X, Z) => { for (const z of Z) for (const x of X) FIELDS.push([x, z]); }; g([12.25, 14.75, 17.25, 19.75], [16, 18.5, 21]); g([28.25, 30.75], [16, 18.5, 21]); g([13.75, 16.25, 18.75, 21.25], [37.5, 40, 42.5, 45]); g([13.75, 16.25, 18.75, 21.25], [49, 51.5]); g([13.75, 16.25, 18.75, 21.25], [54, 56.5]); }
XX.onReady(() => { const S = XX.farm && XX.farm.soilTest && XX.farm.soilTest.SPOT; if (S) S.tian = FIELDS; }, 'sect:tianFields');      // 田契的檔案排在後面，等都載入了再填

// ---- 新添的（雲宮款）------------------------------------------------------------------------------------------------------------------------------------
SK.start4 = [
  // 正廳：月屏、雲榻、長案，兩排客座
  ['y_screen', 24, 1.5], ['y_couch', 24, 2.75], ['y_rug', 24, 5], ['y_table', 24, 4.25], ['y_tree', 21.25, 1.5], ['y_tree', 26.75, 1.5], ['y_chair', 22, 4.25, 1], ['y_chair', 22, 5.75, 1], ['y_chair', 26, 4.25, 3], ['y_chair', 26, 5.75, 3], ['y_stand', 21.75, 5, 1], ['y_stand', 26.25, 5, 3], ['y_censer', 24, 6.75], ['y_scroll', 28, 1.25], ['y_wlamp', 30.75, 7.25, 3],
  // 攬月樓：鏡臺、燈、屏
  ['y_wardrobe', 41.25, 1.5], ['y_mirror', 44.5, 4.25, 3], ['y_lamp', 42, 1.25], ['y_rug2', 42.75, 4], ['y_moonwin', 39.75, 7.75, 2],
  // 書閣、丹房
  ['y_shelf', 47.25, 18.75, 3], ['y_lamp', 47.25, 15.25],
  // 院子
  ['y_bench', 43.75, 11.25, 2], ['y_crystal', 20.25, 26.5], ['y_crystal', 27.75, 26.5], ['y_basin', 45.75, 22]
];

// ---- 舊家當：從地階的原位搬到這裡 [物品, 舊x, 舊z, 新x, 新z, 朝向?] ----------------------------------------------------------------------------------------
const K = 'stove_farm', m = SK.moved4 = [
  // 灶房
  [K, 8.5, 1.5, 12, 2, 0], ['w_hang', 7.75, 1.25, 11.25, 1.75, 0], ['vat', 7.25, 2.25, 10.75, 2.75], ['firewood', 7.25, 3.25, 10.75, 3.75, 1], ['cupboard', 10, 1.25, 13.5, 1.75, 0], ['w_herbs', 9.75, 1.25, 13.25, 1.75, 0], ['jar_brown', 7.25, 4.25, 10.75, 4.75], ['store_farm', 11.5, 1.25, 14.75, 1.75, 0], ['sacks', 7.75, 6.5, 11.25, 7.25, 2], ['broom', 9.25, 6.75, 15.75, 7.25, 2], ['crate', 14.75, 7.75, 15.75, 5.75], ['jar_green', 8.25, 7.25, 15.75, 2.75], ['jar_red', 7.75, 7.25, 15.75, 3.25],
  // 正廳東頭：吃飯的地方
  ['rug_big', 10.25, 4.25, 28.5, 5.25], ['table_farm', 10.25, 4.25, 28.5, 5.25], ['meal', 10, 4.25, 28.25, 5.25], ['oil', 10.75, 4, 29, 5], ['stool', 10.25, 5.25, 28.5, 6.25], ['stool', 9.25, 4.25, 27.5, 5.25], ['stool', 10.75, 3.25, 29, 4.25], ['shelf_ware', 15.75, 1.25, 30, 1.25, 0], ['chest_red', 15.25, 4.5, 30.75, 3, 3], ['vase', 15.25, 4.5, 30.75, 3], ['j_wlamp', 19.75, 2.5, 30.75, 4.5, 3], ['j_qin', 19.25, 5, 30.25, 8, 2],
  // 正廳西頭：針線、喝茶
  ['mat_2', 17.5, 3, 19.25, 3.5], ['lowtable', 17.5, 2.5, 19.25, 3], ['h_censer', 17.5, 1.75, 19.25, 2.25], ['cushion_sage', 17.5, 3.25, 19.25, 3.75], ['scrolls', 17.25, 2.5, 19, 3], ['candle', 17.75, 2.25, 19.5, 2.75], ['w_scroll', 18.75, 1.25, 17.75, 1.25, 0], ['lampstand', 19.75, 1.25, 17.25, 1.25], ['shelf_book', 19.75, 3.75, 17.25, 2.75, 1], ['h_swords', 19, 6.75, 17.75, 8.75, 2], ['h_pinepot', 15.25, 6.75, 20.25, 8.75], ['wheel', 7.75, 5.25, 18, 6.75, 1], ['yarn', 8.25, 5.75, 18.75, 7.25], ['stool', 8.75, 5.25, 19, 6.75],
  // 攬月樓：臥房
  ['bed_farm', 13.75, 1.75, 43.75, 1.75, 3], ['w_shelf', 12.5, 1.25, 43.25, 1.25, 0], ['w_kite', 14.75, 2, 44.75, 2, 3], ['dresser', 14.75, 3, 44.75, 3, 3], ['w_fu', 14.75, 2.75, 44.75, 2.75, 3], ['w_notch', 14.75, 3.75, 44.75, 3.75, 3], ['washstand', 14.75, 5.75, 44.75, 5.75, 3], ['rug_small', 13, 3, 41, 5], ['rack_cloth', 11.75, 6.75, 43.5, 7.75, 2], ['mat_2', 12.75, 6.25, 38.75, 5.75], ['lowtable', 13, 6.25, 39, 5.75], ['scrolls', 13.25, 6.25, 39.25, 5.75], ['candle', 12.75, 6.25, 38.75, 5.75], ['cushion_indigo', 12.25, 6.25, 38.25, 5.75], ['kettle', 12.5, 4.75, 37.25, 7.25], ['chair_farm', 13.25, 4.75, 37.75, 7.25, 3], ['cushion_ochre', 11.75, 5, 38.25, 6.75],
  // 工房
  ['bench_farm', 34.25, 25, 46.75, 34, 3], ['w_tools', 14.75, 6.5, 42.25, 35.75, 1], ['h_swords', 33.75, 22.75, 46.5, 31.75, 0],
  // 書閣
  ['j_shelf', 32, 1.25, 44.5, 14.25, 0], ['j_rug', 31.25, 4, 43.75, 17],
  // 丹房
  ['h_furnace', 23.75, 3.25, 38.75, 17.25], ['h_drugs', 23.25, 1.25, 38.75, 14.75, 0], ['w_herbs', 24.75, 1.25, 40.25, 14.75, 0], ['jar_green', 25.25, 4.75, 40.75, 18.25], ['jar_brown', 25.25, 5.25, 40.75, 18.75], ['jar_red', 24.75, 5.75, 40.25, 19.25], ['cushion_red', 23.25, 4.75, 37.25, 18.75], ['h_desk', 21.75, 3, 37, 16.5], ['h_jarset', 21.75, 2.75, 36.75, 16.25],
  // 靜室：門改開在前面
  ['mat_2', 23.5, 19, 4, 42.5], ['h_qin', 23.75, 20.75, 2.25, 43.25, 1], ['cushion_indigo', 23.75, 20.25, 2.75, 43.25], ['h_censer', 25.25, 17.25, 5.75, 40.75], ['lampstand', 21.75, 20.75, 5.75, 44.25], ['lowtable', 25, 19, 5.5, 42.5], ['teaset', 24.75, 18.75, 5.25, 42.25], ['cushion_sage', 24.25, 19.25, 4.75, 42.75], ['w_scroll', 23.5, 17.25, 4, 40.75, 0], ['h_pinepot', 21.75, 17.25, 2.25, 40.75],
  // 獸舍、湖臺後園
  ['haystack', 35.25, 32.5, 36.75, 46.5], ['haystack', 8.25, 14.25, 13.25, 28.25], ['coop', 1.5, 7, 39.25, 46.5, 0], ['laundry', 4.5, 7.25, 39.25, 45], ['big_table', 32, 9.5, 45, 29.25, 0],
  // 廊下、門前
  ['j_crane', 8, 8.75, 22.25, 9.5], ['j_crane', 13, 8.75, 25.75, 9.5], ['planter', 12.5, 7.25, 20.5, 9.25], ['herb_pot', 9.25, 8.75, 27.75, 9.25], ['h_pinepot2', 15.25, 7.75, 30.75, 9.25], ['lantern_out', 9.25, 7.25, 16.25, 7.75], ['woodpile', 6.75, 4.5, 11.25, 7.75, 0], ['woodpile', 6.75, 3.5, 11.25, 8.25, 0], ['block', 5.5, 5.75, 15.25, 8.25, 0],
  ['well_farm', 2.75, 9.75, 13.5, 9.75], ['mill', 8.5, 11.5, 16, 10], ['trays', 9.5, 17.75, 15, 11.25, 0], ['trellis', 1.75, 12.75, 13.25, 26.25, 1], ['plum', 2.5, 2.5, 28, 28.5],
  ['j_rockery', 19.25, 30.25, 28.25, 36.5], ['j_bench', 30.5, 10.5, 38.25, 11.25, 2], ['j_bench', 33.5, 10.5, 39.25, 30.75, 0],
  // 兩組石桌與一張矮几
  ['h_table', 30.25, 16.5, 18, 27.5], ['teaset', 30, 16.5, 17.75, 27.5], ['h_stool', 29.5, 16.25, 17.25, 27.25], ['h_stool', 31, 16.75, 18.75, 27.75], ['h_stool', 30.5, 15.75, 18.25, 26.75], ['h_table', 2.25, 27.25, 2.5, 9.5], ['teaset', 2, 27.25, 2.25, 9.5], ['h_stool', 1.25, 27.5, 1.5, 9.75], ['h_stool', 3.25, 27, 3.5, 9.25], ['h_stool', 2.25, 28.25, 2.5, 10.5], ['lowtable', 4.5, 4, 43, 26.5], ['teaset', 4.75, 3.75, 43.25, 26.25], ['stool', 4.75, 5, 43.25, 27.5], ['stool', 3.25, 4.25, 41.75, 26.75],
  // 石、樹、燈
  ['rock_a', 1.5, 1.5, 46.5, 4], ['rock_a', 30.25, 33.25, 37, 26], ['rock_b', 1.25, 20.5, 46.75, 26.75], ['rock_b', 1.25, 28.75, 36, 45], ['bamboo', 6, 1.5, 46.5, 1.5], ['bamboo', 5, 1.5, 46.5, 2.75], ['bamboo_tall', 35, 20.25, 46.75, 21.75], ['maple_yard', 25.25, 29.5, 30, 38.75], ['maple_yard', 1.75, 22.5, 6, 10], ['pine_yard', 14, 29, 1.75, 2.75], ['h_lotusjar', 14.25, 20, 20.75, 25.75], ['h_lotusjar', 14.25, 23.5, 27.25, 25.75], ['h_basin', 4, 13.25, 36.25, 30],
  ['lamp_sect', 6.75, 14.25, 10.75, 22.75], ['lamp_sect', 8.25, 25.25, 12.75, 36], ['lamp_sect', 28.75, 10.75, 32, 25.75], ['lamp_sect', 3.25, 19.75, 12.75, 40.75], ['lamp_sect', 35, 17.5, 35.5, 15.25], ['lamp_sect', 2.75, 25.25, 12.75, 45], ['lamp_sect', 20.5, 8.25, 16.75, 11.25], ['lamp_sect', 35.5, 10, 46.75, 10.5]
];
// 散在各處的小花：排進新院子的花邊
const FL = [[31.75, 14.5], [31.75, 22], [26.75, 14.75], [21.25, 15.25], [21.25, 22], [12.5, 33.25], [14.5, 33.5], [19.5, 27.75], [28.5, 25.75], [35.25, 28.25], [41.5, 38.5], [41.5, 40.5], [36.5, 40.75], [30.25, 40.5], [26.25, 37.75], [6.75, 34], [6.75, 28], [1.5, 34.5], [6.5, 5.25], [6.75, 41], [46.25, 25.75], [35.25, 11.25], [16.75, 3], [35.5, 22]];
// 舊屋 → 新屋（自己挪過、換過的東西照這個平移）
const OLD = [[7, 1, 13, 6, 10.5, .5], [21, 1, 4.5, 5, 15.25, 13.5], [29, 1, 6, 6, 12.5, 13], [21.5, 17, 4, 4, -19.5, 23.5], [29.5, 22.5, 5.5, 5, 12.5, 9], [29.5, 28.5, 5.5, 3, 12.5, 9.5]], houseOf = (x, z) => OLD.findIndex(h => x > h[0] && x < h[0] + h[2] && z > h[1] && z < h[1] + h[3]);
const FAC = { fc_puppet: [16, 34.25, 0], fc_guest: [34.5, 34, 3], fc_nursery: [19.5, 35, 0], fc_pen: [44.5, 44.5, 0], fc_dock: [3.5, 5, 0], fc_array: [24, 18.5, 0], fc_dummy: [29.5, 45.5, 0] };
// 住過的家，東西都貼齊過格子（差半格以內）：認最近的那一筆，不能要求分毫不差
const hit = (d, used) => { let B = -1, bd = .4; m.forEach((e, j) => { if (used.has(j) || e[0] !== d.q[0]) return; const c = Math.max(Math.abs(e[1] - d.x), Math.abs(e[2] - d.z)); if (c < bd - 1e-6) { bd = c; B = j; } }); return B; };
// 一份擺法 [[物品, x4, z4, r], …] 整份換到新家。桌上的東西跟著桌子走
const remap = SK.toTian = function (L) {
  let fl = 0, fd = 0; const used = new Set(), D = L.map(q => { const x = q[1] / 4, z = q[2] / 4; return { q, x, z, k: (H.items[q[0]] || {}).k, r: q[3] | 0 }; }), top = d => { const k = IN.kinds[d.k]; return k && k.layer === 'top'; };
  for (const d of D) {
    if (d.q[0] === 'field') { const p = FIELDS[fd++]; if (p) { d.nx = p[0]; d.nz = p[1]; } else { d.nx = d.x; d.nz = d.z; } continue; }
    const f = FAC[d.k]; if (f) { d.nx = f[0]; d.nz = f[1]; d.nr = f[2]; continue; }
    const i = hit(d, used); if (i >= 0) { used.add(i); d.nx = m[i][3]; d.nz = m[i][4]; if (m[i][5] != null) d.nr = m[i][5]; d.hit = 1; continue; }
    if (/^flower_/.test(d.q[0]) && houseOf(d.x, d.z) < 0 && fl < FL.length) { const p = FL[fl++]; d.nx = p[0]; d.nz = p[1]; continue; }
    const h = houseOf(d.x, d.z); if (h >= 0) { if (h === 0 && d.q[0] === 'bed_farm') { d.nx = 43.75; d.nz = 1.75; d.nr = 3; } else if (h === 0 && d.q[0] === 'stove_farm') { d.nx = 12; d.nz = 2; d.nr = 0; } else { d.nx = d.x + OLD[h][4]; d.nz = d.z + OLD[h][5]; if (h === 0 && d.r === 0 && d.z < 1.6) d.nz = d.z; } continue; }
    d.nx = 12.5 + d.x / 44 * 34; d.nz = 13 + d.z / 44 * 33;
  }
  for (const d of D) if (!d.hit && top(d)) { const T = D.find(t => t !== d && t.nx != null && !top(t) && IN.kinds[t.k] && IN.kinds[t.k].top && Math.abs(t.x - d.x) < IN.kinds[t.k].size[t.r & 1] / 2 && Math.abs(t.z - d.z) < IN.kinds[t.k].size[1 - (t.r & 1)] / 2); if (T) { d.nx = T.nx + d.x - T.x; d.nz = T.nz + d.z - T.z; } }
  for (const d of D) { d.q[1] = R4(d.nx); d.q[2] = R4(d.nz); if (d.nr != null) d.q[3] = d.nr; } return L;
};
// 換過的地板與牆面：整間鋪滿的在新屋也鋪滿，只鋪一塊的平移
const NEW = [[17, 1, 14, 8], [36, 14.5, 5, 5], [41.5, 14, 6, 6], [2, 40.5, 4, 4], [42, 31.5, 5.5, 5], [42, 38, 5.5, 3.5]];
function floors(L) {
  const R = [], C = OLD.map(() => ({})), n = OLD.map(() => 0); for (const q of L) { const h = houseOf(q[0] + .5, q[1] + .5); if (h < 0) continue; C[h][q[3]] = (C[h][q[3]] | 0) + q[2]; n[h] += q[2]; }
  const full = OLD.map((o, h) => { const k = Object.keys(C[h]).sort((a, b) => C[h][b] - C[h][a])[0]; return k && C[h][k] > .75 * o[2] * o[3] ? k : null; }); full.forEach((k, h) => { if (!k) return; const N = NEW[h]; for (let z = Math.ceil(N[1]); z < N[1] + N[3] - .01; z++) R.push([Math.ceil(N[0]), z, Math.floor(N[2]), k]); });
  const back = {}; for (const q of L) { const h = houseOf(q[0] + .5, q[1] + .5); if (h >= 0 && full[h]) continue; if (h >= 0) R.push([Math.round(q[0] + OLD[h][4]), Math.round(q[1] + OLD[h][5]), q[2], q[3]]); else { const c = (H.FLOORS[q[3]] || {}).cost; for (const k in c || {}) back[k] = (back[k] || 0) + c[k] * q[2]; } } return [R, back];
}
XX.on('homePromoted', (to, from) => {
  if (to !== 'tian') return; const s = H.state(), S4 = SK.start4, now = s.objs, tail = []; let j = S4.length - 1, i = now.length - 1; for (; i >= 0 && j >= 0; j--) if (now[i][1] === S4[j][0] && now[i][2] === R4(S4[j][1]) && now[i][3] === R4(S4[j][2])) tail.unshift(now[i--]);
  const old = now.slice(0, i + 1); if (from !== 'di' && SK.at3) for (const q of old) { const p = SK.at3({ item: q[1], at: [q[2] / 4, q[3] / 4] }); q[2] = R4(p[0]); q[3] = R4(p[1]); if (p[2] != null) q[4] = p[2]; }
  old.sort((a, b) => a[1] === 'field' && b[1] === 'field' ? a[3] - b[3] || a[2] - b[2] : 0); const L = old.map(q => [q[1], q[2], q[3], q[4]]); remap(L); L.forEach((q, k) => { old[k][2] = q[1]; old[k][3] = q[2]; old[k][4] = q[3]; });
  let n = old.filter(q => q[1] === 'field').length; const stock = (s.store.furn.field || []).length; for (let k = n + stock; k < H.TIERS[4].field[0]; k++, n++) old.push([s.nid++, 'field', R4(FIELDS[n][0]), R4(FIELDS[n][1]), 0]); s.objs = old.concat(tail);
  if (s.floors.length) { const [F, back] = floors(s.floors); s.floors = F; if (Object.keys(back).length) tryq(() => H.refund(back)); }
  for (const p of s.presets) if (p && Array.isArray(p.o)) { if (from !== 'di' && SK.at3) for (const q of p.o) { const a = SK.at3({ item: q[0], at: [q[1] / 4, q[2] / 4] }); q[1] = R4(a[0]); q[2] = R4(a[1]); if (a[2] != null) q[3] = a[2]; } remap(p.o); if (Array.isArray(p.f)) p.f = floors(p.f)[0]; }
  const m0 = H.data('move'); m0.settle = 1; if (H.canal && (s.mod.canal || {}).s && s.mod.canal.s.length) m0.canal = 1; H.save(true);
});

// ---- 第一次走進來：撞在一起的就近挪開，真的沒地方才收進庫房 -----------------------------------------------------------------------------------------------
SK.settle = function () {
  const top = o => IN.objs.filter(t => t !== o && t.layer === 2 && !t.gone && Math.abs(t.x - o.x) < o.w / 2 && Math.abs(t.z - o.z) < o.d / 2), good = (o, x, z, r) => { const c = IN.canPlace(o.k, x, z, r, o.opt, o.id); return c.ok ? c : null; }, bad = []; let n = 0;
  for (const Lr of [1, 0, 3]) for (const o of IN.objs.slice()) if (!o.gone && o.opt.it && !o.opt.fixed && o.layer === Lr) { const c = good(o, o.x, o.z, o.r); if (!c || !near(c.x, o.x) || !near(c.z, o.z)) bad.push(o); }
  for (const o of bad) { o.held = 1; const h = IN.houseAt(o.x, o.z), T = top(o), C = []; for (let a = -24; a <= 24; a++) for (let c = -24; c <= 24; c++) { const x = o.x + a / 2, z = o.z + c / 2, d = hyp(a, c) / 2; if (d < 12) C.push([d + (IN.houseAt(x, z) === h ? 0 : 30), x, z]); } C.sort((a, b) => a[0] - b[0]); let at = null; for (const [, x, z] of C) { for (const r of o.layer === 3 || o.kind.back ? [o.r, 0, 3, 1, 2] : [o.r]) { const c = good(o, x, z, r); if (c && (o.layer !== 1 || o.kind.walk || o.kind.solid === false || IN.allReach({ k: o.k, x: c.x, z: c.z, r }))) { at = [c.x, c.z, r]; break; } } if (at) break; }
    o.held = 0; if (!at) continue; const e = H.state().objs.find(q => q[0] === o.opt.uid); if (!e) continue; const mv = (t, x, z, r) => { const q = H.state().objs.find(k => k[0] === t.opt.uid); if (!q) return; IN.move(t, x, z, r); q[2] = R4(x); q[3] = R4(z); q[4] = r; }; mv(o, at[0], at[1], at[2]); for (const t of T) { const q = H.state().objs.find(k => k[0] === t.opt.uid); if (q) { q[2] = R4(t.x); q[3] = R4(t.z); q[4] = t.r; } } n++; /* 桌上的東西 IN.move 已經一起帶走了，只補記位置 */ }
  return n;
};
{ const f = H.laid; H.laid = function () { const v = H.isHome() || IN.room && IN.room.id === H.roomId() ? H.data('move') : null; if (v && v.settle && H.state().tier === 'tian') { delete v.settle; try { SK.settle(); } catch (e) { XX.logErr('home:settle', e); } } return f.apply(this, arguments); }; }
XX.on('interiorEnter', () => { if (!H.isHome() || H.state().tier !== 'tian') return; const v = H.data('move'); if (v.canal) { delete v.canal; tryq(() => H.canal.set(H.canal.auto(), true)); } });

// ---- 擴地等宗門：二等上宗開東峰，一等大宗到頂 -----------------------------------------------------------------------------------------------------------
const rank = () => { const c = XX.ch2 && XX.ch2.state; return c && c.sectTier ? c.sectTier | 0 : 9; };
SK.growLock = function () { const s = H.state(); if (s.tier !== 'tian') return ''; const g = s.grown | 0; return g === 0 && rank() > 2 ? '等雲夢宗升為二等上宗，宗門才開東邊那座峰' : g === 1 && rank() > 1 ? '等雲夢宗升為一等大宗，才能把東峰整座接過來' : ''; };
{ const f = H.expand; H.expand = function () { const w = SK.growLock(); return w ? { ok: false, why: w } : f.apply(this, arguments); }; }

// ---- 現成的擺法 -----------------------------------------------------------------------------------------------------------------------------------------
XX.onReady(() => {
  if (!H.sample) return; const T = H.TIERS;
  const get = alt => { const o = []; for (let k = 0; k < 4; k++) for (const q of H.rooms[T[k].id].start) { if (q.item === 'field') continue; const p = SK.at3 ? SK.at3(q) : q.at; o.push([q.item, R4(p[0]), R4(p[1]), p[2] != null ? p[2] : q.r | 0]); } remap(o); for (const q of SK.start4) o.push([q[0], R4(q[1]), R4(q[2]), q[3] | 0]); for (let i = 0; i < T[4].field[0]; i++) o.push(['field', R4(FIELDS[i][0]), R4(FIELDS[i][1]), 0]); if (alt) for (const [id, x, z, X, Z, r] of alt) { const q = o.find(e => e[0] === id && e[1] === R4(x) && e[2] === R4(z)); if (q) { q[1] = R4(X); q[2] = R4(Z); if (r != null) q[3] = r; } } return { o, f: [], w: [], k: {}, t: [] }; };
  // 琴月滿堂：正廳撤成琴堂，客座圍著琴；飯桌收到西頭
  const ALT = [['j_qin', 30.25, 8, 24, 3.25, 0], ['y_table', 24, 4.25, 28.5, 3, 0], ['y_censer', 24, 6.75, 22.25, 2.75], ['cushion_sage', 19.25, 3.75, 22.75, 7.25], ['y_couch', 24, 2.75, 29.5, 7.75, 2], ['y_stand', 21.75, 5, 25.75, 2.75, 0]];
  H.sample('tian', { n: '剛搬來的樣子', text: '師尊交到你手上時的模樣。', get: () => get(0) }); H.sample('tian', { n: '琴月滿堂', text: '正廳中央換成琴台，客座圍著琴；長案與雲榻挪到東頭。', get: () => get(ALT) });
}, 'sect:tian-samples');
SK.tianTest = { FL, m, OLD, NEW, floors };
})();
