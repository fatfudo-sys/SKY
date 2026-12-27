// 99-ru-style-4-sets.js — 成套擺好：每一處住所、每一款，一按就換成整套。設施、靈田、院子裡原有的草木都不動，換的是屋裡的家具、牆飾、地面與牆色，院子裡添幾件同款的。
//   缺的可以當場一起做（花多少先寫清楚），也可以只用現有的；擺不下就挪到旁邊，多出來的收進庫房。復原一次就回到原樣。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home; if (!IN || !H || !H.place) return;
const PM = H.place, items = H.items;

// [物品, x, z, 方向]；正屋與東間在黃、玄兩階是同一個位置，亭子只有玄階有
const FARM0 = [['rug_big', 10.25, 4.25], ['table_farm', 10.25, 4.25], ['meal', 10, 4.25], ['oil', 10.75, 4], ['stool', 10.25, 5.25], ['stool', 9.25, 4.25], ['stool', 10.75, 3.25], ['w_hang', 7.75, 1.25], ['vat', 7.25, 2.25], ['firewood', 7.25, 3.25, 1], ['cupboard', 10, 1.25], ['w_herbs', 9.75, 1.25], ['w_shelf', 12.5, 1.25], ['w_kite', 14.75, 2, 3], ['dresser', 14.75, 3, 3], ['w_fu', 14.75, 2.75, 3], ['washstand', 14.75, 5.75, 3], ['w_tools', 14.75, 6.5, 3], ['lowtable', 13, 6.25], ['scrolls', 13.25, 6.25], ['candle', 12.75, 6.25], ['cushion_indigo', 12.25, 6.25], ['rug_small', 13, 3], ['kettle', 12.5, 4.75], ['chair_farm', 13.25, 4.75, 1], ['yarn', 8.25, 5.75], ['wheel', 7.75, 5.25, 1], ['stool', 8.75, 5.25], ['jar_brown', 7.25, 4.25], ['sacks', 7.75, 6.5, 2]],
  FARM1 = [['rug_big', 17.25, 4], ['lowtable', 17.5, 4], ['teaset', 17.25, 3.75], ['cushion_ochre', 16.75, 4.25], ['cushion_sage', 18.25, 4.25], ['cupboard', 16, 1.25], ['chest_red', 19.75, 4.5, 3], ['rack_cloth', 19.75, 6, 3], ['oil', 17.75, 4.25], ['crate', 15.25, 6.25], ['jar_green', 15.25, 5.75], ['jar_red', 15.25, 5.25]],
  FARM4 = [['mat_2', 23.5, 19], ['lowtable', 23.5, 19], ['teaset', 23.25, 18.75], ['cushion_indigo', 22.75, 19.25], ['cushion_ochre', 24.25, 19.25], ['jar_green', 21.75, 17.25], ['candle', 23.75, 19.25]],
  TILE0 = [['t_rug', 10.5, 4.25], ['t_table', 10.5, 4.5], ['teaset', 10.25, 4.25], ['chair_tile', 9.75, 4.25, 1], ['chair_tile', 11.25, 4.25, 3], ['t_stool', 10.25, 5.25], ['t_stool', 10.75, 3.75], ['t_cabinet', 10, 1.25], ['t_rubbing', 12.5, 1.25], ['t_stove', 7.25, 2.25], ['t_chest', 7.25, 3.5, 1], ['t_console', 7.25, 5.5, 1], ['vase', 7.25, 5.25], ['lampstand', 7.25, 6.75], ['screen_tile', 12.5, 3.75], ['t_wlamp', 14.75, 2.75, 3], ['t_tilewin', 14.75, 3.5, 3], ['t_rubbing', 14.75, 6, 3], ['t_teapoy', 12.25, 5.25], ['t_bonsai', 14.75, 6.75]],
  TILE1 = [['bed_tile', 19.25, 2.25], ['shelf_ware', 17.25, 1.25], ['shelf_book', 15.75, 1.25], ['t_rug', 17, 4.25], ['t_teapoy', 17.25, 4.25], ['chair_tile', 16.25, 4.25, 1], ['chair_tile', 18.25, 4.25, 3], ['t_chest', 19.75, 4.5, 3], ['t_wlamp', 19.75, 4.75, 3], ['w_scroll', 19.75, 5.5, 3], ['lampstand', 15.25, 2.25], ['t_bonsai', 19.75, 6.75], ['t_stool', 15.25, 5.75]],
  TILE4 = [['t_rug', 23.5, 19.25], ['t_table', 23.5, 19], ['teaset', 23.25, 18.75], ['chair_tile', 22.75, 19.25, 1], ['chair_tile', 24.25, 19.25, 3], ['t_bonsai', 21.75, 17.25], ['lampstand', 25.25, 17.25], ['t_stove', 21.75, 20.75]],
  BAM0 = [['m_mat', 10.5, 4.25], ['m_tea', 10.25, 4.5], ['m_drum', 11.75, 3.75], ['m_drum', 11.75, 4.75], ['m_moonshelf', 10, 1.25], ['m_fan', 12.5, 1.25], ['m_lamp', 7.25, 2.25], ['m_desk', 7.25, 4.75, 1], ['m_flower', 7.25, 5.25], ['m_chair', 7.75, 4.75, 3], ['m_incense', 7.25, 6.25], ['m_screen', 12.5, 3.75], ['m_walllamp', 14.75, 2.75, 3], ['m_inkscroll', 14.75, 3.5, 3], ['m_go', 13, 5.5], ['m_chime', 14.75, 6.25, 3], ['m_pot', 14.75, 6.75], ['m_paperlamp', 11.75, 6.25]],
  BAM1 = [['m_moonbed', 18.25, 1.75], ['m_mat', 18.5, 3.75], ['m_daybed', 15.5, 4, 1], ['m_fan', 16, 1.25], ['m_lamp', 15.25, 1.75], ['m_paperlamp', 19.75, 3.25], ['m_walllamp', 19.75, 3.25, 3], ['m_incense', 19.75, 4.75], ['m_inkscroll', 19.75, 5.5, 3], ['m_stool', 17.25, 5.25], ['m_pot', 19.75, 6.75]],
  BAM4 = [['m_mat', 23.5, 19.25], ['m_go', 23.5, 19], ['m_pot', 21.75, 17.25], ['m_paperlamp', 25.25, 17.25], ['m_incense', 21.75, 20.75], ['m_drum', 24.75, 20.25]];
// 院子裡添的：g = 以院門那一邊為準（z 由下往上數）
const TILEOUT = [['t_vat', 8.5, 8.5], ['t_vat', 12.5, 8.5], ['t_stonelamp', 7.25, 8.75], ['t_stonelamp', 13.75, 8.75], ['t_terrace', 3.75, 6.25], ['t_dyerack', 3.5, 4.75]], BAMOUT = [['m_arch', 10.5, 9.25], ['m_shishi', 8, 8.5], ['m_gatelamp', 7, 12.25], ['m_gatelamp', 3, 14.25], ['m_bench', 3.75, 6.25]];
const SETS = {
  farm: { name: '農家', text: '方桌長凳、紡車米缸，灶上掛著蒜串乾椒。', look: 'mud', rooms: { 0: FARM0, 1: FARM1, 4: FARM4 }, out: () => [], floor: null },
  tile: { name: '青瓦', text: '深木鐵活、藍印花布，席紋青磚鋪一屋。', look: 't_skirt', floor: 't_weave', rooms: { 0: TILE0, 1: TILE1, 4: TILE4 }, out: W => TILEOUT.concat(W < 26 ? [['t_yingbi', 9.5, W - 1.75]] : [['t_yingbi', 5.5, W - 4.75]]) },
  bamboo: { name: '竹雅', text: '青竹白紙、一席青瓷，月洞裡墨竹疏疏。', look: 'm_skirt', floor: 'm_strip', rooms: { 0: BAM0, 1: BAM1, 4: BAM4 }, out: W => BAMOUT.concat([['m_gatelamp', 7, W - 3.25]]) }
};
const HAS = { cabin: ['farm'], huang: ['tile', 'farm'], xuan: ['bamboo', 'tile', 'farm'] }, NO = Object.keys(H.STYLES), lvOf = id => NO.indexOf(items[id].style) + 1;
const houseAt = (x, z) => H.inHouse(x, z);

// 地階的正廳是黃、玄兩階正屋加東間；天階的正廳更大，臥房另在攬月樓：把地階的擺法各自平移過去（天階自己的款直接寫 S.tian）
const earth = S => S.di || { 0: S.rooms[0].concat(S.rooms[1]), 3: S.rooms[4] }, heaven = S => { const E = earth(S), R = {}, put = (i, e) => (R[i] = R[i] || []).push(e), B = [, [15.25, 13.5], [12.5, 13], [-19.5, 23.5]]; for (const i in E) for (const e of E[i]) { if (+i) { put(+i, [e[0], e[1] + B[i][0], e[2] + B[i][1], e[3] | 0]); continue; } const t = e[1] >= 15; put(t ? 7 : 0, [e[0], e[1] + (t ? 24.75 : 13.5), e[2] + (e[2] > 6 ? 1 : 0), e[3] | 0]); } return R; };

// 這一套在現在的院子裡要擺哪些；承載不夠時從最後面的減起
function plan(k) {
  const S = SETS[k], s = H.state(), W = IN.room.size[0], n = IN.room.houses.length, di = s.tier === 'di' || s.tier === 'tian', RM = !di ? S.rooms : s.tier === 'tian' ? S.tian || heaven(S) : earth(S), rooms = di ? Object.keys(RM).map(Number) : Object.keys(S.rooms).map(Number).filter(i => i < n && (i < 4 || s.tier === 'xuan')).filter(i => s.tier !== 'huang' || i < 2), keep = [], want = []; H.sync();
  const old = []; for (const j in SETS) if (j !== k) old.push(...SETS[j].out(W));      // 換款時，上一套添在院子裡的一起換下來
  for (const q of s.objs) { const it = items[q[1]]; if (!it) continue; if (it.cat === 'out' && !it.gift && old.some(e => e[0] === q[1] && Math.hypot(e[1] - q[2] / 4, e[2] - q[3] / 4) < 1.6)) continue; const h = houseAt(q[2] / 4, q[3] / 4), swap = rooms.includes(h) && ['furn', 'wall', 'floor'].includes(it.cat) && !it.fac && !it.gift && !it.one; if (!swap) keep.push(q); }
  const G = H.gifts(), C = {}; for (const q of keep) C[q[1]] = (C[q[1]] | 0) + 1; let load = 0; for (const id in C) load += Math.max(0, C[id] - (G[id] | 0)) * items[id].load; const max = H.tier().load, add = (e, out) => { const it = items[e[0]]; if (!it) return; const c = (C[e[0]] | 0) + 1, l = c > (G[e[0]] | 0) ? it.load : 0; if (load + l > max) return; if (out && keep.filter(q => q[1] === e[0]).length >= S.out(W).filter(q => q[0] === e[0]).length) return; C[e[0]] = c; load += l; want.push(e); };
  for (const i of rooms) for (const e of RM[i]) add(e); if (s.tier !== 'tian' || S.tian) for (const e of S.out(W)) add(e, 1);
  // 缺幾件、要多少材料、工房夠不夠
  const own = {}, miss = [], cost = {}; let lock = 0; for (const id in H.items) own[id] = H.owned(id) - keep.filter(q => q[1] === id).length; for (const e of want) { if (own[e[0]] > 0) { own[e[0]]--; continue; } miss.push(e[0]); const it = items[e[0]]; for (const c in it.cost) if (it.cost[c]) cost[c] = (cost[c] || 0) + it.cost[c]; lock = Math.max(lock, H.level('bench') < lvOf(e[0]) ? lvOf(e[0]) : 0); }
  return { S, k, rooms, keep, want, miss, cost, lock, short: H.short(cost) };
}
function apply(p, make) {
  const s = H.state(); if (make && p.miss.length) { const m = H.short(p.cost); if (m.length) { PM.snd('no'); PM.say('還差' + m.map(e => e[0] + '×' + e[1]).join('、')); return false; } }
  const f = [], HS = IN.room.houses, inR = q => p.rooms.includes(houseAt(q[0] + .5, q[1] + .5)); for (const q of s.floors) for (let i = 0; i < q[2]; i++) { const c = [q[0] + i, q[1], 1, q[3]]; if (!inR(c)) { const l = f[f.length - 1]; if (l && l[1] === c[1] && l[3] === c[3] && l[0] + l[2] === c[0]) l[2]++; else f.push(c); } }
  const lk = (t, id) => id && !(H.finishLock && H.finishLock(t, id)); if (lk('floor', p.S.floor)) for (const i of p.rooms) { if (s.tier !== 'tian' && i > (s.tier === 'di' ? 2 : 1)) continue; const h = HS[i]; for (let z = Math.ceil(h.z); z < h.z + h.d - .01; z++) f.push([Math.ceil(h.x), z, Math.floor(h.w), p.S.floor]); }
  const q4 = v => Math.round(v * 4), r = PM.applyPreset({ near: 1, buy: make ? p.miss : [], o: p.keep.map(q => q.slice(1, 5)).concat(p.want.map(e => [e[0], q4(e[1]), q4(e[2]), e[3] | 0])), f, w: s.walls, k: lk('look', p.S.look) && p.S.look !== 'mud' ? { wall: p.S.look } : {}, t: s.stones }); if (r) PM.say(p.miss.length && !make ? p.S.name + '款擺好了，還缺 ' + p.miss.length + ' 件' : p.S.name + '款擺好了', true); return r;
}
const costs = c => Object.keys(c).map(k => k + ' ' + c[k]).join('、');
H.sets = { SETS, HAS, plan, apply, rows(b, h, close) {
  const L = HAS[H.state().tier] || ['farm']; h('div', 'sec', '成套擺好', b); for (const k of L) { const p = plan(k), S = p.S, n = p.miss.length, e = h('div', 'pr', '<div><b>' + S.name + '一式</b><small>' + S.text + '<br>' + (n ? '現有 ' + (p.want.length - n) + ' / ' + p.want.length + ' 件' + (p.lock ? '；其餘要工房 ' + p.lock + ' 級' : '；其餘要 ' + costs(p.cost)) : '共 ' + p.want.length + ' 件，都齊了') + '</small></div>', b), bt = (t, fn, off, pri) => { const q = h('button', 'xh-btn' + (pri ? ' pri' : ''), t, e); q.type = 'button'; if (off) q.disabled = true; q.addEventListener('click', () => { close(); fn(); }); }; if (n && !p.lock) bt('補齊擺好', () => apply(p, true), p.short.length); if (!n || p.want.length - n > 5) bt(n ? '擺現有的' : '套用', () => apply(p, false)); }
} };
})();
