// 99-rn-home-1-core.js — 洞府（一）：五階洞府的資料、自己的存檔、家具目錄、設施等級、庫房、靈韻，其他模組接上來的 API（XX.home）。
//   說明：docs/modules/home.md，規劃：docs/design/HOME_PLAN.md。佈置模式在 99-rn-home-2-place.js，畫面在 99-rn-home-3-ui.js。
//   物件的位置用「房間座標 × 4」的整數存，升階、擴地都往 x+、z+ 長，所以原來的座標不必改。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior; if (!IN || !IN.kinds.c_stove) return;
const HOME = XX.home = { V: 1, KEY: 'home', items: Object.create(null), fac: Object.create(null), rooms: Object.create(null), notes: [] };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, isO = v => !!v && typeof v === 'object' && !Array.isArray(v), int = (v, a, b, d) => Number.isFinite(+v) ? clamp(Math.round(+v), a, b) : d, clone = v => JSON.parse(JSON.stringify(v)), TL = () => XX.townLife;

// ---- 五階洞府（HOME_PLAN 第 2 節）。size：每一次擴地後的邊長；目前只有木屋有房間 -------------------------------------------------------
const TIERS = HOME.TIERS = [
  { id: 'cabin', name: '小鎮木屋', size: [16], grow: [], field: [4, 4], extra: 0, fac: 5, load: 60, beasts: 1, aura: 1.0, full: 30, cap: .01, presets: 3 },
  { id: 'huang', name: '黃階洞府', size: [20, 24], grow: [{ 靈石: 60, 木材: 40 }], field: [6, 8], extra: 10, fac: 9, load: 120, beasts: 2, aura: 1.3, full: 60, cap: .02, presets: 3 },
  { id: 'xuan', name: '玄階洞府', size: [26, 32], grow: [{ 靈石: 200, 木材: 60, 青竹: 40 }], field: [12, 20], extra: 20, fac: 12, load: 220, beasts: 4, aura: 1.7, full: 120, cap: .03, presets: 3 },
  { id: 'di', name: '地階洞府', size: [36, 44], grow: [{ 靈石: 700, 烏金玄鐵錠: 6, 青竹靈玉礦: 4 }], field: [22, 28], extra: 60, fac: 14, load: 350, beasts: 7, aura: 2.1, full: 200, cap: .04, presets: 3 },
  { id: 'tian', name: '天階洞府', size: [48, 54, 60], grow: [{ 靈石: 2000, 青竹靈玉礦: 8, 雷擊千年桃木心: 2 }, { 靈石: 3500, 庚金太白神鐵: 3, 天外星辰隕鐵: 1 }], field: [32, 40], extra: 150, fac: 14, load: 500, beasts: 10, aura: 2.5, full: 300, cap: .05, presets: 5 }
];
const tierNo = id => Math.max(0, TIERS.findIndex(t => t.id === id));
HOME.STYLES = { farm: '農家', tile: '青瓦', bamboo: '竹雅', jade: '玉檀', cloud: '雲宮' };
const STYNO = ['farm', 'tile', 'bamboo', 'jade', 'cloud'];

// ---- 狀態 -------------------------------------------------------------------------------------------------------------------------
// objs [[uid, 物品, x*4, z*4, r]]、floors [[x, z, 長, 款]]（沿 x 一排）、walls [[x, z, 向, 款, 門]]（一公尺一段）、
// store.furn { 物品: [uid…] }、store.goods { 物品: 數量 }、stones：還留著的踏腳石編號
let st = null, seen;
function blank() { return { v: HOME.V, tier: 'cabin', grown: 0, extra: 0, nid: 1, objs: null, floors: [], walls: [], stones: null, look: {}, store: { furn: {}, goods: {}, vr: {} }, fac: { bed: 1, stove: 1, bench: 1, store: 1, well: 1 }, field: {}, beasts: [], presets: [], mod: {}, lost: [], made: {} }; }
const MIG = HOME.MIG = {};      // { 1: s => 改成第 2 版 }：之後改格式時加在這裡
const bakKey = () => XX.save.key + '.home.bak';
HOME.backup = function (s, why) { try { localStorage.setItem(bakKey(), JSON.stringify({ why, t: Date.now(), home: s })); return true; } catch (e) { return false; } };
HOME.restoreBackup = function () { try { const b = JSON.parse(localStorage.getItem(bakKey())); if (!b || !isO(b.home)) return false; XX.save.set(HOME.KEY, b.home); st = null; HOME.state(); return true; } catch (e) { return false; } };
// 讀進來的任何東西都先修：型別不對的丟掉、編號重複的換新、認不得的物品收進 lost 不刪
function repair(s) {
  const b = blank(); let fix = 0; if (!isO(s)) return [b, 0]; for (const k in b) if (s[k] === undefined) s[k] = b[k]; for (const k of ['look', 'store', 'fac', 'field', 'mod', 'made']) if (!isO(s[k])) { s[k] = b[k]; fix++; }
  for (const k of ['floors', 'walls', 'beasts', 'presets', 'lost']) if (!Array.isArray(s[k])) { s[k] = []; fix++; } if (!isO(s.store.furn)) s.store.furn = {}; if (!isO(s.store.goods)) s.store.goods = {};
  if (!TIERS.some(t => t.id === s.tier)) { s.tier = 'cabin'; fix++; } const T = TIERS[tierNo(s.tier)], W = T.size[T.size.length - 1] * 4; s.grown = int(s.grown, 0, T.size.length - 1, 0); s.extra = int(s.extra, 0, T.field[1] - T.field[0], 0);
  const used = new Set(); let top = int(s.nid, 1, 1e9, 1); const uid = u => { u = int(u, 0, 1e9, 0); if (!u || used.has(u)) { u = 0; fix++; } else { used.add(u); if (u >= top) top = u + 1; } return u; }, late = [];
  if (s.objs !== null) { if (!Array.isArray(s.objs)) { s.objs = null; fix++; } else s.objs = s.objs.filter(q => { if (!Array.isArray(q) || typeof q[1] !== 'string' || !Number.isFinite(q[2]) || !Number.isFinite(q[3])) { fix++; return false; } if (!HOME.items[q[1]]) { if (s.lost.length < 400) s.lost.push(q); fix++; return false; } q[0] = uid(q[0]); if (!q[0]) late.push(q); q[2] = int(q[2], 0, W, 0); q[3] = int(q[3], 0, W, 0); q[4] = int(q[4], 0, 3, 0); return true; }); }
  for (const id in s.store.furn) { let a = s.store.furn[id]; if (!HOME.items[id] || !Array.isArray(a)) { if (Array.isArray(a) && s.lost.length < 400) for (const u of a) s.lost.push([u, id]); delete s.store.furn[id]; fix++; continue; } a = s.store.furn[id] = a.slice(0, 999).map(uid); a.forEach((u, i) => { if (!u) late.push([a, i]); }); if (!a.length) delete s.store.furn[id]; }
  for (const q of late) { if (Array.isArray(q[0])) q[0][q[1]] = top++; else q[0] = top++; } s.nid = top;
  s.lost = s.lost.filter(q => { if (!Array.isArray(q) || !HOME.items[q[1]]) return true; (s.store.furn[q[1]] = s.store.furn[q[1]] || []).push(s.nid++); return false; });      // 模組回來了，認得的還給玩家
  for (const id in s.store.goods) { const n = int(s.store.goods[id], 0, 1e6, 0); if (n) s.store.goods[id] = n; else delete s.store.goods[id]; }
  { const V = isO(s.store.vr) ? s.store.vr : {}; s.store.vr = {}; for (const id in V) { const m = XX.vr.clean(V[id], s.store.goods[id] | 0); if (m) s.store.vr[id] = m; } }      // 材料的星等（84-a-variants.js）
  for (const id in s.fac) { const n = int(s.fac[id], 0, 5, 0); if (n) s.fac[id] = n; else delete s.fac[id]; } for (const id in b.fac) if (!s.fac[id]) s.fac[id] = b.fac[id];
  s.floors = s.floors.filter(q => Array.isArray(q) && q.length > 3 && q.slice(0, 3).every(Number.isFinite) && typeof q[3] === 'string').slice(0, 3600); s.walls = s.walls.filter(q => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]) && typeof q[3] === 'string').slice(0, 600);
  s.presets = s.presets.slice(0, 5).map(p => isO(p) && Array.isArray(p.o) ? p : null); if (s.stones !== null && !Array.isArray(s.stones)) s.stones = null; return [s, fix];
}
function load() {
  let s = XX.save.get(HOME.KEY, null); seen = s;
  if (s && isO(s) && (s.v | 0) !== HOME.V) { HOME.backup(s, 'v' + s.v + '→' + HOME.V); s = clone(s); for (let v = s.v | 0; v < HOME.V; v++) { if (MIG[v]) { try { s = MIG[v](s) || s; } catch (e) { XX.logErr('home:migrate', e); } } } if ((s.v | 0) < HOME.V) s.v = HOME.V; }
  else if (s) { const t = JSON.stringify(s); s = JSON.parse(t); const r = repair(s); if (r[1]) { try { HOME.backup(JSON.parse(t), 'repair'); } catch (e) { /* storage */ } HOME.notes.push('洞府的存檔有 ' + r[1] + ' 處對不上，已經修好'); } st = r[0]; return; }
  st = repair(s)[0];
}
// 現在的狀態。換角色、讀雲端存檔、清檔都會換掉存檔物件：對不上就重讀
HOME.state = function () { const s = XX.save.get(HOME.KEY, null); if (!st || s !== seen) load(); if (st.objs === null) firstHome(); return st; };
HOME.load = () => { st = null; HOME.state(); };
HOME.save = function (now) { if (!st) return; if (now) HOME.sizeCheck(); XX.save.set(HOME.KEY, st); seen = st; if (now) XX.save.flush(); XX.emit('homeSaved'); };
// 整份存檔上限 1,000,000 字元（雲端）；洞府自己抓 200 KB，超過先丟認不得的舊物、再丟第四、五組範本
HOME.sizeCheck = function () { let n = JSON.stringify(st).length; if (n > 2e5) { st.lost = []; n = JSON.stringify(st).length; } if (n > 2e5) { HOME.backup(st, 'size'); st.presets.length = Math.min(st.presets.length, 3); n = JSON.stringify(st).length; } return { home: n, ok: n <= 2e5 }; };
HOME.saveSize = () => { HOME.state(); let all = 0; try { all = JSON.stringify(XX.save.data).length; } catch (e) { /* cyclic */ } return { home: JSON.stringify(st).length, all, max: 1e6 }; };
XX.on('saveModeChanged', () => { st = null; });
// 其他模組在洞府存檔裡的一塊：XX.home.data('fish') → 可直接改的物件，改完呼叫 XX.home.save()
HOME.data = name => { const s = HOME.state(); return isO(s.mod[name]) ? s.mod[name] : (s.mod[name] = {}); };

// ---- 階 ---------------------------------------------------------------------------------------------------------------------------
HOME.tier = () => { const s = HOME.state(), i = tierNo(s.tier), T = TIERS[i]; return Object.assign({ no: i, side: T.size[s.grown] || T.size[0], fields: T.field[0] + (s.extra | 0) }, T); };
// 哪個房間是哪一階：d 是 IN.define 的資料；start：第一次住進來就有的東西 [{ item, at, r }]
HOME.room = function (tier, id, start, stones) { HOME.rooms[tier] = { id, start: start || [], stones: stones || [] }; };
HOME.roomId = () => (HOME.rooms[HOME.state().tier] || {}).id;
HOME.isHome = () => !!(IN.active && IN.room && IN.room.id === HOME.roomId());
function firstHome() { const R = HOME.rooms.cabin; st.objs = []; if (!R) { st.objs = null; return; } for (const q of R.start) st.objs.push([st.nid++, q.item, Math.round(q.at[0] * 4), Math.round(q.at[1] * 4), q.r | 0]); st.stones = R.stones.map((_, i) => i); }
// 東西都帶走、座標不變；新房子壓到的收進庫房。要先有那一階的房間
HOME.promote = function (to) {      // 一次可以跳好幾階：中間每一階的家當都補上（同一間屋子一路擴出來的）
  const s = HOME.state(), i = tierNo(s.tier), T = TIERS[to ? tierNo(to) : i + 1], from = s.tier; if (!T || TIERS.indexOf(T) <= i) return { ok: false, why: '已經是最高的洞府了' }; if (!HOME.rooms[T.id]) return { ok: false, why: T.name + '還沒有蓋好' };
  HOME.backup(s, 'promote'); const had = {}, own = () => s.objs.reduce((n, q) => n + (q[1] === 'field' ? 1 : 0), 0) + ((s.store.furn.field || []).length); for (const q of s.objs) had[q[1]] = 1; for (const k in s.store.furn) had[k] = 1; s.tier = T.id; s.grown = 0; s.extra = Math.min(s.extra | 0, T.field[1] - T.field[0]); s.stones = HOME.rooms[T.id].stones.map((_, k) => k); for (const p of s.presets) if (p) p.t = null; let left = T.field[0] - own();
  for (let k = i + 1; k <= tierNo(T.id); k++) { const R = HOME.rooms[TIERS[k].id]; if (R) for (const q of R.start) { const it = HOME.items[q.item]; if (!it || it.one && had[q.item]) continue; if (q.item === 'field' && (s.objs.some(e => e[1] === 'field' && Math.abs(e[2] / 4 - q.at[0]) < 2 && Math.abs(e[3] / 4 - q.at[1]) < 2) || left-- <= 0)) continue; s.objs.push([s.nid++, q.item, Math.round(q.at[0] * 4), Math.round(q.at[1] * 4), q.r | 0]); } }
  s.check = 1; HOME.save(true); XX.emit('homePromoted', T.id, from); return { ok: true, tier: T.id, from };
};
// 住過的每一階附的家當：{ 物品: 件數 }。這些不佔承載，靈韻另算（見下）
HOME.gifts = function () { const G = {}, n = tierNo(HOME.state().tier); for (let k = 0; k <= n; k++) { const R = HOME.rooms[TIERS[k].id]; if (R) for (const q of R.start) G[q.item] = (G[q.item] | 0) + 1; } return G; };
HOME.expand = function () { const s = HOME.state(), T = TIERS[tierNo(s.tier)], c = T.grow[s.grown]; if (!c) return { ok: false, why: '這座洞府已經開闊到底了' }; const p = HOME.pay(c); if (!p.ok) return p; s.grown++; HOME.save(true); XX.emit('homeExpanded', HOME.tier().side); return { ok: true, side: HOME.tier().side }; };
HOME.addField = function () { const s = HOME.state(), T = TIERS[tierNo(s.tier)]; if (T.field[0] + s.extra >= T.field[1]) return { ok: false, why: '這一階洞府的田已經開滿了' }; const p = HOME.pay({ 靈石: T.extra }); if (!p.ok) return p; s.extra++; HOME.save(); return { ok: true, fields: T.field[0] + s.extra }; };

// ---- 花費：{ 靈石, 木材, …, 或物品編號 } ------------------------------------------------------------------------------------------------
const NAME = new Map(); let nameN = -1;
HOME.idOf = function (n) { const I = TL() && TL().items || {}; if (I[n]) return n; const k = Object.keys(I); if (k.length !== nameN) { NAME.clear(); nameN = k.length; for (const id of k) { const m = I[id] && I[id].name; if (m && !NAME.has(m)) NAME.set(m, id); } } if (NAME.has(n)) return NAME.get(n); const G = XX.DB && XX.DB.items; return G && G[n] ? n : null; };
HOME.have = n => { if (n === '靈石') return XX.player.stones | 0; const id = HOME.idOf(n); return (id && TL() ? TL().has(id) | 0 : 0) + (id ? HOME.state().store.goods[id] | 0 : 0); };
HOME.short = c => { const R = []; for (const k in c || {}) { const h = HOME.have(k); if (h < c[k]) R.push([k, c[k] - h, c[k], h]); } return R; };
HOME.costText = c => { const R = []; for (const k in c || {}) { const I = TL() && TL().items, n = I && I[k] ? I[k].name : k; R.push(n + '×' + c[k]); } return R.join('、') || '免費'; };
const purse = () => { try { XX.combat.save(); } catch (e) { XX.logErr('home:purse', e); } };      // 靈石記在人物那一份，平常十五秒才存一次：花掉的要跟買到的一起落地，重新整理才不會錢貨兩得
HOME.pay = function (c) {      // 先用身上的，再用庫房的
  const m = HOME.short(c); if (m.length) return { ok: false, why: '還差' + m.map(q => ((TL() && TL().items[q[0]] || {}).name || q[0]) + '×' + q[1]).join('、'), short: m };
  let sn = 0, ss = 0; const add = m => { for (const k in m || {}) { sn += m[k]; ss += m[k] * XX.vr.star(k); } };      // 用掉的料平均幾星（灶房用）
  for (const k in c || {}) { let n = c[k]; if (k === '靈石') { XX.player.stones -= n; continue; } const id = HOME.idOf(k), a = Math.min(n, TL().has(id) | 0); if (a > 0) { add(TL().takeV(id, a)); n -= a; } if (n > 0) add(HOME.store.takeV(id, n)); } if (c && c.靈石) purse(); return { ok: true, star: sn ? ss / sn : 0 };
};
HOME.refund = function (c) { for (const k in c || {}) { if (k === '靈石') { XX.player.stones += c[k]; purse(); } else { const id = HOME.idOf(k); if (id && TL()) TL().give(id, c[k]); } } };

// ---- 設施（HOME_PLAN 第 5 節）：max 每一階能升到幾級，text、cost 每一級的效果與花費 -------------------------------------------------------
// facility(id, { name, item, use, max:[木屋…天], text:[每級效果], cost:[每級花費], onLevel })；其他模組可再補 data、tick
HOME.facility = (id, d) => HOME.fac[id] = Object.assign(HOME.fac[id] || { id, name: id, max: [0, 0, 0, 0, 0], text: [], cost: [] }, d);
HOME.level = id => HOME.state().fac[id] | 0;
HOME.maxLevel = id => HOME.fac[id] ? HOME.fac[id].max[tierNo(HOME.state().tier)] | 0 : 0;
HOME.canUpgrade = function (id) { const f = HOME.fac[id]; if (!f) return { ok: false, why: '沒有這項設施' }; const lv = HOME.level(id), nx = lv + 1; if (nx > f.text.length) return { ok: false, why: '已經是最高級', lv }; if (nx > HOME.maxLevel(id)) { const i = f.max.findIndex(m => m >= nx); return { ok: false, why: '要' + (TIERS[i] || TIERS[4]).name + '才能再升', lv }; } const c = f.cost[nx - 1] || {}, m = HOME.short(c); return { ok: !m.length, why: m.length ? '還差' + m.map(q => q[0] + '×' + q[1]).join('、') : '', lv, next: nx, cost: c, text: f.text[nx - 1], short: m }; };
HOME.upgrade = function (id) { const q = HOME.canUpgrade(id); if (!q.ok) return q; const p = HOME.pay(q.cost); if (!p.ok) return p; HOME.state().fac[id] = q.next; HOME.save(true); if (HOME.fac[id].onLevel) HOME.fac[id].onLevel(q.next); XX.emit('homeFacility', id, q.next); return { ok: true, lv: q.next }; };
const F = (id, name, item, max, rows) => HOME.facility(id, { name, item, max, text: rows.map(r => r[0]), cost: rows.map(r => r[1] || {}) });
F('bed', '臥榻', 'bed_farm', [1, 2, 3, 4, 5], [['休息回滿氣血內力'], ['另得「安眠」：氣血內力回復 +10%，10 分鐘', { 靈石: 30, 木材: 12 }], ['安眠 +15%', { 靈石: 80, 木材: 20, 蛛絲: 6 }], ['安眠 +20%', { 靈石: 300, 兔皮: 12, 青竹靈玉礦: 2 }], ['安眠 +25%，15 分鐘', { 靈石: 700, 天蠶冰絲靈繭: 3 }]]);
F('stove', '灶房', 'stove_farm', [1, 2, 3, 4, 5], [['菜譜一級，一次 1 份'], ['菜譜二級，一次 3 份', { 靈石: 40, 木材: 20, 舊鐵料: 6 }], ['菜譜三級，一次 5 份', { 靈石: 120, 木材: 30, 烏金玄鐵錠: 2 }], ['菜譜四級，一次 10 份', { 靈石: 360, 赤銅炎晶石: 2 }], ['菜譜五級，一次 20 份', { 靈石: 900, 赤銅炎晶石: 3, 地肺地火火種: 1 }]]);
F('bench', '工房', 'bench_farm', [1, 2, 3, 4, 5], [['農家款家具'], ['青瓦款家具', { 靈石: 40, 木材: 24, 舊鐵料: 4 }], ['竹雅款家具；可在家開爐煉器', { 靈石: 150, 青竹: 20, 烏金玄鐵錠: 2 }], ['玉檀款家具；一次做好幾件', { 靈石: 400, 青竹靈玉礦: 3, 萬載寒鐵母晶: 1 }], ['雲宮款家具', { 靈石: 1000, 庚金太白神鐵: 2 }]]);
F('store', '庫房', 'store_farm', [1, 2, 3, 4, 5], [['收成存 40 份；每日原價收購 30 個'], ['收成存 80 份；每日收購 35 個', { 靈石: 30, 木材: 20 }], ['收成存 150 份；每日收購 40 個', { 靈石: 100, 木材: 40, 舊鐵料: 8 }], ['收成存 300 份；每日收購 50 個', { 靈石: 280, 烏金玄鐵錠: 4 }], ['收成存 600 份；每日收購 60 個', { 靈石: 700, 萬載寒鐵母晶: 3 }]]);
F('well', '水井・靈泉', 'well_farm', [1, 2, 3, 4, 5], [['取水，一次澆 1 塊'], ['「行雨訣」一次澆半徑 4 公尺', { 靈石: 30, 木材: 10, 青竹: 10 }], ['靈泉自己澆半徑 6 公尺的田', { 靈石: 120, 青竹: 20, 青竹靈玉礦: 1 }], ['半徑 10 公尺；可接靈渠', { 靈石: 350, 青竹靈玉礦: 3, 萬載寒鐵母晶: 2 }], ['全場自動澆', { 靈石: 900, 玄陰真水靈液: 2, 萬年鐘乳靈乳液: 1 }]]);
F('nursery', '育苗棚', '', [0, 1, 2, 3, 4], [['可升二品田', { 靈石: 50, 木材: 20, 青竹: 10 }], ['可升三品；換五行土', { 靈石: 150, 木材: 30, 竹靈髓: 4 }], ['可升四品；種子回收 +5%', { 靈石: 400, 古木心: 3, 青竹靈玉礦: 2 }], ['種子回收 +10%', { 靈石: 900, 雷擊千年桃木心: 2 }]]);
F('pen', '獸欄', '', [0, 1, 2, 3, 4], [['住 2 隻', { 靈石: 60, 木材: 30, 兔皮: 6 }], ['住 4 隻', { 靈石: 180, 木材: 40, 烏金玄鐵錠: 2 }], ['住 7 隻；可靈契傳承', { 靈石: 500, 古木心: 3, 青竹靈玉礦: 3 }], ['住 10 隻', { 靈石: 1200, 雷擊千年桃木心: 3 }]]);
F('guest', '會客亭', '', [0, 1, 2, 3, 4], [['訪客 1 位', { 靈石: 40, 木材: 20, 青竹: 10 }], ['訪客 2 位；訂單 1 張', { 靈石: 150, 青竹: 30, 蛛絲: 6 }], ['訪客 3 位；訂單 2 張', { 靈石: 450, 青竹靈玉礦: 3 }], ['訪客 4 位；訂單 3 張', { 靈石: 1000, 庚金太白神鐵: 1 }]]);
F('dummy', '練功場', '', [0, 1, 2, 2, 2], [['試招、看傷害數字', { 靈石: 30, 木材: 15 }], ['可換五行符、皮甲、避法符，看各種對手', { 靈石: 100, 烏金玄鐵錠: 2 }]]);
F('array', '聚靈陣', '', [0, 0, 1, 2, 3], [['靈氣 +0.1；6 公尺內的田 +5%', { 靈石: 120, 青竹靈玉礦: 2, 蛛絲: 4 }], ['靈氣 +0.2；6 公尺內的田 +10%', { 靈石: 450, 青竹靈玉礦: 4, 萬載寒鐵母晶: 1 }], ['靈氣 +0.3；6 公尺內的田 +15%', { 靈石: 1200, 簡易聚靈打坐陣盤: 1, 紫霄神雷精魄: 1 }]]);
F('calm', '靜室', '', [0, 0, 1, 2, 3], [['打坐修為 +5%', { 靈石: 150, 木材: 30, 安神靜氣紫檀線香: 5 }], ['打坐修為 +8%', { 靈石: 400, 古木心: 2 }], ['打坐修為 +10%', { 靈石: 1000, 青蓮劍意殘碑拓片: 1 }]]);
F('pill', '丹房', '', [0, 0, 1, 2, 3], [['可煉至黃品，成功率 +1%', { 靈石: 150, 烏金玄鐵錠: 3, 木材: 20 }], ['可煉至玄品，+2%', { 靈石: 450, 赤銅炎晶石: 3 }], ['可煉至玄品，+3%，一次連煉 5 爐', { 靈石: 1200, 赤銅炎晶石: 3, 地肺地火火種: 2 }]]);
F('puppet', '傀儡台', '', [0, 0, 0, 1, 2], [['田傀儡 2 具，每具管 8 塊', { 靈石: 600, 烏金玄鐵錠: 6, 古木心: 2, 器靈石: 2 }], ['4 具，每具管 10 塊', { 靈石: 1500, 萬載寒鐵母晶: 3, 器靈石: 4, 天外星辰隕鐵: 1 }]]);
F('dock', '飛舟泊台', '', [0, 0, 0, 1, 1], [['在家開飛舟面板', { 靈石: 300, 木材: 60, 烏金玄鐵錠: 3 }]]);

// ---- 家具目錄 -----------------------------------------------------------------------------------------------------------------------
// item(id, { k 種類, opt, name, cat, sz 's|m|l|lamp|0', style, cost, el 五行, fac, need 至少留一件, one 只有一件, use, kin:[{ k, x, z, r, opt }], text })
const LOAD = { s: 1, m: 2, l: 4, lamp: 2, 0: 0 }, AURA = { s: 1, m: 3, l: 6, lamp: 3, 0: 0 };
HOME.CATS = [['build', '建築'], ['fac', '設施'], ['furn', '家具'], ['wall', '牆飾'], ['floor', '地板與牆面'], ['out', '戶外'], ['field', '靈田'], ['store', '收納']];
HOME.item = function (id, d) { const q = HOME.items[id] = Object.assign({ id, k: id, opt: {}, name: id, cat: 'furn', sz: 's', style: 'farm', cost: {}, el: '' }, d); q.load = d.load != null ? d.load : LOAD[q.sz] | 0; q.aura = d.aura != null ? d.aura : q.fac || q.cat === 'field' ? 0 : AURA[q.sz] | 0; return q; };
const I = (id, name, k, cat, sz, el, cost, o) => HOME.item(id, Object.assign({ name, k, cat, sz, el, cost: typeof cost === 'number' ? { 木材: cost } : cost }, o));
// 設施
I('bed_farm', '木床', 'c_bed', 'fac', 0, '木', 20, { fac: 'bed', need: 1, text: '歇息的地方。家裡至少要留一張床' });
I('stove_farm', '土灶', 'c_stove', 'fac', 0, '火', 30, { fac: 'stove', need: 1, one: 1, kin: [{ k: 'c_chimney', x: .62, z: -.25 }], text: '做菜用；背後要靠牆，煙囪會跟著走' });
I('bench_farm', '工作台', 'c_bench', 'fac', 0, '金', 24, { fac: 'bench', need: 1, one: 1, text: '做家具、修農具' });
I('store_farm', '儲物箱', 'chest', 'fac', 0, '木', 20, { fac: 'store', need: 1, one: 1, text: '收成與家具都收在這裡，在哪都能取用' });
I('well_farm', '水井', 'c_well', 'fac', 0, '水', 30, { fac: 'well', need: 1, one: 1, text: '打水澆田' });
// 家具
I('stool', '木凳', 'stool', 'furn', 's', '木', 4); I('chair_farm', '竹椅', 'c_chair', 'furn', 's', '木', 6); I('table_farm', '方桌', 'table', 'furn', 'm', '木', 12); I('lowtable', '矮几', 'lowtable', 'furn', 's', '木', 6); I('longbench', '長凳', 'bench', 'furn', 's', '木', 6);
I('cushion_ochre', '赭色蒲團', 'cushion', 'furn', 's', '土', 4, { opt: { c: 'ochre' } }); I('cushion_indigo', '靛藍蒲團', 'cushion', 'furn', 's', '水', 4, { opt: { c: 'indigo' } }); I('cushion_sage', '艾綠蒲團', 'cushion', 'furn', 's', '木', 4, { opt: { c: 'sage' } }); I('cushion_red', '朱紅蒲團', 'cushion', 'furn', 's', '火', 4, { opt: { c: 'red' } });
I('chest_red', '紅漆箱', 'chest', 'furn', 's', '火', 10, { opt: { red: 1 } }); I('cupboard', '碗櫥', 'c_cupboard', 'furn', 'm', '木', 14); I('dresser', '妝台', 'c_dresser', 'furn', 'm', '金', 16, { text: '對鏡梳妝' }); I('washstand', '盆架', 'c_wash', 'furn', 's', '水', 8);
I('rack_cloth', '衣架', 'c_rack', 'furn', 's', '木', 6); I('wheel', '紡車', 'c_wheel', 'furn', 'm', '木', 12); I('yarn', '線籃', 'c_yarn', 'furn', 's', '木', 4); I('vat', '米缸', 'c_vat', 'furn', 's', '土', 8); I('firewood', '柴堆', 'c_firewood', 'furn', 's', '木', 4); I('sacks', '米袋', 'c_sacks', 'furn', 's', '土', 5); I('broom', '掃帚', 'c_broom', 'furn', 's', '木', 4); I('crate', '木箱', 'crate', 'furn', 's', '木', 4);
I('jar_green', '青釉罈', 'jar', 'furn', 's', '水', 5, { opt: { v: 0 } }); I('jar_brown', '醬釉罈', 'jar', 'furn', 's', '土', 5, { opt: { v: 1 } }); I('jar_red', '赤陶罈', 'jar', 'furn', 's', '火', 5, { opt: { v: 2 } });
I('kettle', '爐上茶壺', 'c_kettle', 'furn', 'lamp', '火', 10); I('oil', '油燈', 'c_oil', 'furn', 'lamp', '火', 5); I('candle', '燭台', 'candle', 'furn', 'lamp', '火', 5); I('meal', '家常飯菜', 'c_meal', 'furn', 's', '土', 5); I('teaset', '茶具', 'teaset', 'furn', 's', '水', 6); I('scrolls', '書卷', 'scrolls', 'furn', 's', '木', 5);
I('chair_tile', '圈椅', 'chair', 'furn', 's', '木', 10, { style: 'tile' }); I('bed_tile', '架子床', 'bed', 'furn', 'l', '木', 36, { style: 'tile', text: '帶帳子的床。也能歇息' }); I('shelf_book', '書架', 'shelf', 'furn', 'm', '木', 18, { style: 'tile', opt: { v: 1 } }); I('shelf_ware', '博古架', 'shelf', 'furn', 'm', '金', 18, { style: 'tile', opt: { v: 2 } }); I('screen_tile', '屏風', 'screen', 'furn', 'm', '金', 18, { style: 'tile' }); I('lampstand', '立燈', 'lampstand', 'furn', 'lamp', '火', 10, { style: 'tile' }); I('vase', '插瓶', 'vase', 'furn', 's', '水', 8, { style: 'tile' });
// 牆飾
I('w_hang', '蒜串與乾椒', 'c_hang', 'wall', 's', '火', 4, { opt: { v: 1 } }); I('w_herbs', '草藥束', 'c_hang', 'wall', 's', '木', 4, { opt: { v: 0 } }); I('w_shelf', '牆架', 'c_shelf', 'wall', 's', '木', 6); I('w_kite', '紙鳶', 'c_kite', 'wall', 's', '木', 5); I('w_fu', '福字', 'c_fu', 'wall', 's', '火', 4); I('w_tools', '農具掛架', 'c_tools', 'wall', 's', '金', 6); I('w_notch', '身高刻痕', 'c_notch', 'wall', 0, '', 0, { gift: 1, text: '沈嬸每年替你刻一道' }); I('w_scroll', '山水掛軸', 'scroll', 'wall', 's', '水', 10, { style: 'tile' });
// 地板與牆面（刷）：floor 款；look 整間換
I('rug_big', '粗織地毯', 'c_rug', 'floor', 's', '土', 8, { opt: { size: [2.5, 2] } }); I('rug_small', '小地毯', 'c_rug', 'floor', 's', '土', 5, { opt: { size: [1.5, 1] } }); I('mat_2', '草蓆', 'mat', 'floor', 's', '木', 5, { opt: { size: [2, 1] } });
// 戶外
I('lantern_out', '庭燈', 'lantern', 'out', 'lamp', '火', 8); I('plum', '老花樹', 'c_plum', 'out', 'l', '木', 24); I('bamboo', '叢竹', 'bamboo', 'out', 'm', '木', { 青竹: 8 }, { opt: { s: .8 } }); I('rock_a', '山石', 'rock', 'out', 's', '土', 6, { opt: { v: 1 } }); I('rock_b', '瘦石', 'rock', 'out', 's', '土', 6, { opt: { v: 0 } });
I('coop', '雞舍', 'c_coop', 'out', 'm', '木', 16, { text: '雞天黑了會回來睡' }); I('laundry', '曬衣竿', 'c_laundry', 'out', 'm', '木', 8); I('trellis', '瓜棚', 'c_trellis', 'out', 'l', '木', 20); I('block', '劈柴墩', 'c_block', 'out', 's', '木', 5); I('woodpile', '柴垛', 'woodpile', 'out', 's', '木', 6); I('haystack', '草垛', 'c_stack', 'out', 'm', '土', 8); I('mill', '石磨', 'c_mill', 'out', 'm', '土', 16); I('trays', '曬匾', 'c_trays', 'out', 'm', '木', 10);
I('planter', '木槽花', 'planter', 'out', 's', '木', 6, { opt: { v: 1 } }); for (const [v, n] of [[0, '野菊'], [1, '雛菊'], [2, '鳳仙']]) I('flower_' + v, n, 'c_flowers', 'out', 0, '木', 0, { opt: { v }, aura: 0, max: 16 });
// 靈田：作物由種田模組接手（HOME.attach('field', …)）
I('field', '一品靈田', 'field', 'field', 0, '土', 0, { grant: () => HOME.tier().fields, text: '四格見方。塊數看洞府幾階；種著東西時只能搬，不能收' });

// 刷子與牆 ---------------------------------------------------------------------------------------------------------------------------
HOME.FLOORS = { plank: { name: '木板地', mat: 'plank', on: 'in' }, mat: { name: '蓆紋地', mat: 'mat', on: 'in' }, tile: { name: '細磚地', mat: 'tile', on: 'in' }, brick: { name: '青磚', mat: 'brick', on: 'any' }, flag: { name: '石板', mat: 'flag', on: 'any' }, pave: { name: '踏腳石', mat: 'pave', on: 'out' }, cobble: { name: '卵石', mat: 'cobble', on: 'out' }, sand: { name: '白沙', mat: 'sand', on: 'out' } };
HOME.WALLS = { plaster: { name: '泥牆', style: 'plaster', on: 'in', cost: { 木材: 2 } }, lattice: { name: '格扇', style: 'lattice', on: 'in', cost: { 木材: 2 } }, fence: { name: '竹籬', style: 'fence', on: 'out', cost: { 木材: 1 } } };
HOME.LOOKS = { mud: { name: '細泥', wall: null }, snow: { name: '月白', wall: [1.17, 1.15, 1.10] }, sage: { name: '竹青', wall: [.86, .94, .80] }, mist: { name: '黛青', wall: [.78, .86, .93] }, rose: { name: '胭脂', wall: [1.14, .84, .74] } };

// ---- 庫房 ----------------------------------------------------------------------------------------------------------------------------
const CAPS = [40, 80, 150, 300, 600], BUY = [30, 35, 40, 50, 60], fl = [];
const goodsN = () => { const g = HOME.state().store.goods; let n = 0; for (const k in g) n += g[k]; return n; };
HOME.store = {
  cap: () => CAPS[clamp(HOME.level('store'), 1, 5) - 1], buyLimit: () => BUY[clamp(HOME.level('store'), 1, 5) - 1], used: goodsN,
  // 青竹（貨物 bamboo）與院裡的竹叢（家具 bamboo）同一個編號：指貨物時最後一個參數給 1
  count(id, g) { const s = HOME.state().store; return HOME.items[id] && !g ? (s.furn[id] || fl).length : s.goods[HOME.idOf(id) || id] | 0; },
  list: () => { const g = HOME.state().store.goods; return Object.keys(g).map(id => ({ id, n: g[id], name: (TL() && TL().items[id] || {}).name || id })); },
  furniture: () => { const g = HOME.state().store.furn; return Object.keys(g).map(id => ({ id, n: g[id].length, name: HOME.items[id].name })); },
  // 放貨物：回傳真的放進去的數量（滿了就少）；家具不限量
  // v＝{ 成色: 數量 }：連同材料的星等一起收。mix(id) 看庫房裡各星幾份；takeV 拿出來並回傳拿了哪些（低星先出）
  mix: id => { const s = HOME.state().store; id = HOME.idOf(id) || id; return XX.vr.mix(s.goods[id] | 0, s.vr[id]); },
  takeV(id, n, how) { const s = HOME.state().store; id = HOME.idOf(id) || id; const m = XX.vr.pull(s.goods[id] | 0, s.vr[id], n, how); if (!m) return null; XX.vr.cut(s.vr, id, m); if (!(s.goods[id] -= n)) { delete s.goods[id]; delete s.vr[id]; } HOME.save(); XX.emit('homeStore', id, -n); return m; },
  add(id, n, g, v) { n = n == null ? 1 : Math.max(0, n | 0); const s = HOME.state(); if (HOME.items[id] && !g) { const a = s.store.furn[id] || (s.store.furn[id] = []); for (let i = 0; i < n; i++) a.push(s.nid++); HOME.save(); XX.emit('homeStore', id, n); return n; } id = HOME.idOf(id) || id; n = Math.min(n, HOME.store.cap() - goodsN()); if (n <= 0) return 0; s.store.goods[id] = (s.store.goods[id] | 0) + n; if (v) XX.vr.put(s.store.vr, id, XX.vr.clean(v, n)); HOME.save(); XX.emit('homeStore', id, n); return n; },
  take(id, n, g) { n = n == null ? 1 : n | 0; const s = HOME.state(); if (n <= 0 || HOME.store.count(id, g) < n) return false; if (HOME.items[id] && !g) { const a = s.store.furn[id]; a.length -= n; if (!a.length) delete s.store.furn[id]; } else return !!HOME.store.takeV(id, n); HOME.save(); XX.emit('homeStore', id, -n); return true; }
};

// ---- 一件物品的規則 --------------------------------------------------------------------------------------------------------------------
HOME.placed = id => { let n = 0; for (const q of HOME.state().objs) if (q[1] === id) n++; return n; };
HOME.owned = id => HOME.placed(id) + HOME.store.count(id);
const facN = f => { let n = 0; for (const q of HOME.state().objs) if (HOME.items[q[1]] && HOME.items[q[1]].fac === f) n++; return n; };
// 能不能再拿一件新的出來：{ ok, why, free 庫房裡有／不用錢, cost }
HOME.canGet = function (id) {
  const q = HOME.items[id]; if (!q) return { ok: false, why: '沒有這樣東西' }; if (HOME.store.count(id) > 0) return { ok: true, free: true }; if (q.one && HOME.placed(id)) return { ok: false, why: '家裡只要一座；可以搬，也可以升級' };
  if (q.grant) { const g = q.grant(); return HOME.owned(id) < g ? { ok: true, free: true } : { ok: false, why: '這一階洞府最多 ' + g + ' 塊田' }; } if (q.gift) return { ok: false, why: '只有這一件' };
  if (q.max && HOME.owned(id) >= q.max) return { ok: false, why: q.name + '最多種 ' + q.max + ' 叢' }; const lv = STYNO.indexOf(q.style) + 1; if (HOME.level('bench') < lv) return { ok: false, why: HOME.STYLES[q.style] + '款要工房 ' + lv + ' 級', lock: lv }; const m = HOME.short(q.cost); if (m.length) return { ok: false, why: '還差' + m.map(e => e[0] + '×' + e[1]).join('、'), cost: q.cost, short: m }; return { ok: true, cost: q.cost };
};
// 使用中不能收：各模組登記 busy(o) → 理由（字串）或空
const BUSY = []; HOME.busy = fn => BUSY.push(fn);
HOME.canStow = function (o) {
  const q = HOME.items[o.opt.it]; if (!q) return { ok: false, why: '這是屋子的一部分' }; if (q.need && facN(q.fac) <= 1) return { ok: false, why: '家裡少不了' + q.name + '：可以搬，不能收' };
  for (const f of BUSY) { let w = null; try { w = f(o); } catch (e) { XX.logErr('home:busy', e); } if (w) return { ok: false, why: w }; } for (const p of IN.objs) if (p.host === o.id) { const r = HOME.items[p.opt.it]; if (r) for (const f of BUSY) { const w = f(p); if (w) return { ok: false, why: w }; } } return { ok: true };
};
// 物件的用處：預設寫在 item.use；其他模組用 use(物品, { label, fn, when, r }) 換掉
HOME.use = (id, u) => { const q = HOME.items[id]; if (q) q.use = u; for (const o of IN.objs) if (o.opt.it === id && o.off) o.use = u; };
// 附屬：attach(種類, o => [{ k, x, z, r, opt }])；放下、進房間時加上，跟著走、不存檔
const ATT = Object.create(null); HOME.attach = (k, fn) => { ATT[k] = fn; };
HOME.kin = function (o) { for (const q of IN.objs.slice()) if (q.kin === o.id) IN.remove(q); const it = HOME.items[o.opt.it], L = ATT[o.k] ? ATT[o.k](o) : it && it.kin; if (L) for (const q of L) IN.addKin(o, q.k, q.x || 0, q.z || 0, q.r || 0, Object.assign({}, q.opt)); };

// ---- 房間 ← 狀態 -----------------------------------------------------------------------------------------------------------------------
const LINEN = { t_skirt: 1, m_skirt: 2 }, linen = () => LINEN[HOME.state().look.wall] | 0;      // 木床的被褥跟著牆面的款式換：農家拼布、青瓦藍印花、竹雅素麻
HOME.optOf = (id, uid) => { const q = HOME.items[id]; return Object.assign({ it: id, uid }, q.opt, q.use ? { use: q.use } : null, id === 'bed_farm' && uid ? { v: linen() } : null); };
HOME.layout = function (roomId) {      // 給房間的 layout()：現在住的那一間用自己的擺法，舊家照原樣
  const s = HOME.state(); if (roomId === HOME.roomId()) return s.objs.map(q => Object.assign({ k: HOME.items[q[1]].k, at: [q[2] / 4, q[3] / 4], r: q[4] }, HOME.optOf(q[1], q[0])));
  for (const t in HOME.rooms) if (HOME.rooms[t].id === roomId) return HOME.rooms[t].start.map(q => Object.assign({ k: HOME.items[q.item].k, at: q.at, r: q.r | 0, fixed: true }, HOME.optOf(q.item, 0), HOME.items[q.item].fac && HOME.items[q.item].fac !== 'bed' ? { use: { label: '', when: () => false, fn() { /* 設施都搬到新家了 */ } } } : null)); return [];
};
HOME.extra = function (roomId) {
  const s = HOME.state(), R = {}, H = IN.room.houses, own = roomId === HOME.roomId(); let S = []; for (const t in HOME.rooms) if (HOME.rooms[t].id === roomId) S = HOME.rooms[t].stones; if (!own) return { floors: S.filter(f => !f.grown && f.z + f.d <= IN.room.size[1]) };
  for (const o of IN.objs) if (o.opt.it === 'bed_farm' && (o.opt.v | 0) !== linen()) { o.opt.v = linen(); o.m = null; }
  const L = HOME.LOOKS[s.look.wall], d = IN.room; for (const h of d.houses.slice(0, 2)) { if (h !== d.houses[0] && (h.style || '') !== (d.houses[0].style || '')) continue; if (h.wall0 === undefined) h.wall0 = h.wall || null; h.wall = L && L.wall || h.wall0 || undefined; }
  R.floors = (s.stones || []).map(i => S[i]).filter(f => f && (!f.grown || s.grown) && f.z + f.d <= d.size[1]); for (const q of s.floors) { const f = HOME.FLOORS[q[3]]; if (!f) continue; const h = inHouse(q[0] + .5, q[1] + .5), y = h >= 0 ? (H[h].y == null ? .15 : H[h].y) + (f.lift || .012) : .02; if (h < 0 && d.ground && d.ground.tiers) { for (let i = 0, p = null; i < q[2]; i++) { const b = baseAt(q[0] + i + .5, q[1] + .5, d.floors); if (b > 5) { p = null; continue; } if (p && p.y === b + .024) p.w++; else R.floors.push(p = { x: q[0] + i, z: q[1], w: 1, d: 1, y: b + .024, mat: f.mat, plinth: false }); } continue; }      // 有臺地的院子：鋪面跟著那一層的高度
    R.floors.push({ x: q[0], z: q[1], w: q[2], d: 1, y, mat: f.mat, plinth: false }); }
  R.walls = wallRuns(s.walls, H); return R;
};
const inHouse = (x, z) => { const H = IN.room.houses; for (let i = 0; i < H.length; i++) if (x > H[i].x && x < H[i].x + H[i].w && z > H[i].z && z < H[i].z + H[i].d) return i; return -1; }; HOME.inHouse = inHouse;
function wallRuns(W, H) {      // 一公尺一段的牆併成整面；門是牆上的開口
  const R = [], G = new Map(); for (const q of W) { const D = q[2] ? 1 : 0, k = D + '|' + q[3] + '|' + (D ? q[0] : q[1]); if (!G.has(k)) G.set(k, []); G.get(k).push(q); }
  for (const [, L] of G) { const D = L[0][2] ? 1 : 0; L.sort((a, b) => a[D] - b[D]); for (let i = 0; i < L.length;) { let j = i + 1; while (j < L.length && L[j][D] === L[j - 1][D] + 1) j++; const a = L[i], n = j - i, st_ = HOME.WALLS[a[3]] || HOME.WALLS.plaster, hs = inHouse(a[0] + (D ? .02 : .5), a[1] + (D ? .5 : .02)), door = []; for (let e = i; e < j; e++) if (L[e][4]) door.push({ at: e - i + .5, w: .98, style: st_.on === 'out' ? 'none' : 'curtain', h: 2.1 });
    const w = { x0: a[0], z0: a[1], x1: a[0] + (D ? 0 : n), z1: a[1] + (D ? n : 0), style: st_.style, door, own: 1 }; if (st_.on === 'out') { w.h = st_.h || .95; w.t = st_.t || .1; if (IN.room.ground && IN.room.ground.tiers) { const y = baseAt(a[0] + (D ? .1 : .5), a[1] + (D ? .5 : .1), IN.room.floors); if (y && y < 5) w.y = y; } } else { w.t = .14; if (hs >= 0) { w.house = hs; w.c = (HOME.LOOKS[HOME.state().look.wall] || {}).wall || undefined; if (!w.c) delete w.c; w.h = (H[hs].h || 2.9) - .02; } } R.push(w); i = j; } }
  return R;
}
// 放好之後逐件再驗一次：放不下的（撞到新房子、格式錯位）收進庫房
HOME.laid = function () {
  const s = HOME.state(); if (IN.room.id !== HOME.roomId()) { for (const o of IN.objs.slice()) if (o.opt.it) HOME.kin(o); return; } let n = 0; const nm = [];
  for (const L of [1, 0, 3, 2]) for (const o of IN.objs.slice()) { if (o.gone || !o.opt.it || o.layer !== L) continue; const c = IN.canPlace(o.k, o.x, o.z, o.r, o.opt, o.id), hs = L === 2 && c.host; if (c.ok && Math.abs(c.x - o.x) < .01 && Math.abs(c.z - o.z) < .01 && (L !== 2 || hs)) continue; n++; const q = HOME.items[o.opt.it]; if (o.opt.it === 'field' || q.fac && !q.need) { const m = HOME.data('move'); (m.back = m.back || []).push([o.opt.it, o.opt.uid]); } else if (!nm.includes(q.name)) nm.push(q.name); HOME.stowRaw(o); }      // 田與設施：進了門再替它找新位子（99-rv-keep.js）
  if (s.check) n += clash(s);
  for (const id in HOME.items) { const q = HOME.items[id]; if (q.need && q.fac && !facN(q.fac)) n += HOME.regain(id); }      // 少不了的東西：不見了就補一件、找得到地方就擺回去
  if (s.check) delete s.check; if (n) { HOME.sync(); HOME.save(); if (nm.length) HOME.notes.push(nm.slice(0, 4).join('、') + (nm.length > 4 ? '等 ' + nm.length + ' 樣' : '') + '在這裡擺不下，先替你收進庫房了'); } for (const o of IN.objs.slice()) if (o.opt.it && !o.gone) HOME.kin(o); HOME.tell();
};
// 有話要說：交接的那一幕演著時先留著
HOME.tell = function () { if (HOME.hush) return; while (HOME.notes.length) { const t = HOME.notes.shift(); setTimeout(() => { try { XX.ui.toast(t); } catch (e) { /* no hud */ } }, 1200); } };
// 搬家以後：自己鋪的地、砌的牆壓到新房子、溪水或坡田的，拆下來退還
const baseAt = (x, z, F) => { let y = 0, ok = true; for (const f of F || IN.room.floors) if (x >= f.x && x < f.x + f.w && z >= f.z && z < f.z + f.d) { ok = f.walk !== false; y = f.ramp ? 1 : f.y || 0; } return ok ? y : 9; };
// 院子裡這一格離「能鋪地的平面」多高：平地與臺地是 0，石階、水、屋裡都算高
HOME.outAt = (x, z) => { const T = IN.room.ground && IN.room.ground.tiers, y = baseAt(x, z); if (!T) return y; for (const f of IN.room.floors) if (f.ramp && x >= f.x && x < f.x + f.w && z >= f.z && z < f.z + f.d) return 9; return y > 5 ? 9 : 0; };
function clash(s) {
  const F = [], back = {}, lim = .07, base = HOME.outAt; let n = 0; const give = c => { n++; for (const k in c || {}) back[k] = (back[k] || 0) + c[k]; };
  for (const q of s.floors) { const f = HOME.FLOORS[q[3]] || {}; for (let i = 0; i < q[2]; i++) { const x = q[0] + i + .5, z = q[1] + .5, h = inHouse(x, z) >= 0; if (f.on === 'in' ? h : (f.on !== 'out' || !h) && (h || base(x, z) < lim)) { const p = F[F.length - 1]; if (p && p[1] === q[1] && p[3] === q[3] && p[0] + p[2] === q[0] + i) p[2]++; else F.push([q[0] + i, q[1], 1, q[3]]); } else give(f.cost); } }
  s.walls = s.walls.filter(q => { const w = HOME.WALLS[q[3]] || {}, D = q[2], m = D ? [q[0], q[1] + .5] : [q[0] + .5, q[1]], a = inHouse(m[0] - .1, m[1] - .1) >= 0, b = inHouse(m[0] + .1, m[1] + .1) >= 0, ok = w.on === 'in' ? a && b : !a && !b && base(m[0] - .1, m[1] - .1) < lim && base(m[0] + .1, m[1] + .1) < lim; if (!ok) give(w.cost); return ok; });
  s.floors = F; if (n) { HOME.refund(back); HOME.notes.push('壓到新房子的 ' + n + ' 塊地磚與籬笆拆下來了，材料都還給你'); setTimeout(() => { if (HOME.isHome()) IN.relayout(); }, 0); } return n;
}
HOME.stowRaw = function (o) { const s = HOME.state(), put = q => { if (!q.opt.it) return; const a = s.store.furn[q.opt.it] || (s.store.furn[q.opt.it] = []); a.push(q.opt.uid); const i = s.objs.findIndex(e => e[0] === q.opt.uid); if (i >= 0) s.objs.splice(i, 1); }; for (const q of IN.objs.slice()) if (q.host === o.id) put(q); put(o); IN.remove(o); };
// 找一個放得下的地方（近的優先）
HOME.findSpot = function (id, x, z, r) { const q = HOME.items[id]; let B = null, bd = 1e9; for (let t = 0; t < 4; t++) { const e = ((r || 0) + t) & 3; for (let j = 0; j < IN.grid.nz; j++) for (let i = 0; i < IN.grid.nx; i++) { const d = (i / 2 - x) ** 2 + (j / 2 - z) ** 2 + t * 3; if (d >= bd) continue; const c = IN.canPlace(q.k, i / 2, j / 2, e, q.opt); if (c.ok) { bd = d; B = { x: c.x, z: c.z, r: e }; } } } return B; };
HOME.regain = function (id) { const s = HOME.state(), q = HOME.items[id], a = s.store.furn[id], uid = a && a.length ? a.pop() : s.nid++; if (a && !a.length) delete s.store.furn[id]; const R = HOME.rooms[s.tier], b = R && R.start.find(e => e.item === id), p = HOME.findSpot(id, b ? b.at[0] : IN.room.size[0] / 2, b ? b.at[1] : IN.room.size[1] / 2, b ? b.r : 0); if (!p) { (s.store.furn[id] = s.store.furn[id] || []).push(uid); return 0; } IN.add(q.k, p.x, p.z, p.r, HOME.optOf(id, uid), true); s.objs.push([uid, id, Math.round(p.x * 4), Math.round(p.z * 4), p.r]); return 1; };
HOME.sync = function () {      // 拿在手上的（連同桌上跟著的）記原來的位置：這時候存檔也不會少一件
  if (!HOME.isHome()) return; const row = (o, x, z, r) => [o.opt.uid, o.opt.it, Math.round(x * 4), Math.round(z * 4), r], R = [];
  for (const o of IN.objs) { if (!o.opt.it || o.gone) continue; if (!o.held) { R.push(row(o, o.x, o.z, o.r)); continue; } const f = o.from; if (!f || o.held !== 1) continue; R.push(row(o, f.x, f.z, f.r)); const c = Math.round(Math.cos(f.r * Math.PI / 2)), s = Math.round(Math.sin(f.r * Math.PI / 2)); for (const q of o.on || []) if (q.opt.it && !q.gone) R.push(row(q, f.x + c * q.rel[0] + s * q.rel[1], f.z - s * q.rel[0] + c * q.rel[1], (f.r + q.rel[3]) & 3)); }
  HOME.state().objs = R;
};
HOME.find = id => IN.objs.filter(o => o.opt.it === id && !o.gone);
HOME.byUid = uid => IN.objs.find(o => o.opt.uid === uid && o.opt.it) || null;

// ---- 承載與靈韻（第 9 節）-------------------------------------------------------------------------------------------------------------------
// 屋裡原來就有的家當不佔承載，之後添的才算。靈韻：附的家當全部擺著也只算到滿分的三分之一，其餘要靠自己添的
HOME.burden = function () { const s = HOME.state(), G = HOME.gifts(), T = HOME.tier(); let n = 0; const C = {}; for (const q of s.objs) C[q[1]] = (C[q[1]] | 0) + 1; for (const id in C) if (HOME.items[id]) n += Math.max(0, C[id] - (G[id] | 0)) * HOME.items[id].load; return { n, max: T.load }; };
HOME.stat = function () {
  const s = HOME.state(), T = HOME.tier(), C = {}, E = new Set(), G = HOME.gifts(); let a = 0, g = 0; for (const q of s.objs) { const it = HOME.items[q[1]]; if (!it) continue; const n = C[q[1]] = (C[q[1]] | 0) + 1; const v = it.aura * (n === 1 ? 1 : n === 2 ? .5 : 0); if (n <= (G[q[1]] | 0)) g += v; else a += v; if (it.el) E.add(it.el); } a += Math.min(g, T.full / 3); const p = clamp(a / T.full, 0, 1), fs = [];
  if (HOME.isHome()) { const beds = IN.objs.filter(o => o.opt.it && (HOME.items[o.opt.it].fac === 'bed' || o.opt.it === 'bed_tile' || o.opt.it === 'm_moonbed' || o.opt.it === 'j_bed' || o.opt.it === 'y_bed')), D = IN.walls().find(w => w.house === 0 && w.open.some(o => o.kind === 'door') && !w.own); if (beds.some(o => IN.canPlace(o.k, o.x, o.z, o.r, Object.assign({}, o.opt), o.id).ok && againstBack(o))) fs.push('床靠後牆'); if (D) { const o = D.open.find(q => q.kind === 'door'), m = (o.a + o.b) / 2, x = D.x0 + D.ux * m, z = D.z0 + D.uz * m; let free = true; for (let i = -1; i <= 1; i += .5) for (let j = .25; j < 1.5; j += .5) { const g = IN.objectAt(x + D.ux * i + D.nx * (j + .6), z + D.uz * i + D.nz * (j + .6), [1]); if (g && !g.kind.walk && g.kind.solid !== false) free = false; } if (free) fs.push('門前開闊'); } }
  if (E.size >= 5) fs.push('五行俱全'); return { aura: Math.round(a * 10) / 10, full: T.full, part: p, els: [...E], feng: fs, bonus: Math.min(.08, T.cap * p + fs.length * .01) };
};
const againstBack = o => { const H = IN.room.houses[0]; return !!H && (Math.abs(o.z - o.d / 2 - H.z) < .3 || Math.abs(o.x + o.w / 2 - H.x - H.w) < .3); };
HOME.bonus = () => { try { return HOME.stat().bonus; } catch (e) { return 0; } };

// ---- 測試與除錯：重新開始 -------------------------------------------------------------------------------------------------------------------
HOME.reset = function () { HOME.backup(HOME.state(), 'reset'); st = blank(); firstHome(); HOME.save(true); };
})();
