// 95-farming.js — 靈田：規則、存檔、戶外的田（畫面與面板在 99-ro-field-*.js，說明見 docs/modules/farming.md）
//   · 田有兩種：洞府院子裡的（zone 'home'，編號 home_<家具編號>，作物存在 XX.home 的 field）與戶外藥圃（存在 farm）。
//   · 生長是累積的：每一秒把「經過的時間 × 當時的倍率」加進 st.p，澆水、施肥、日夜、時令都只管之後，倍率合起來最多 4 倍。
//   · 鎮西另外四塊與外門藥圃的六塊會隨著升階搬進院子（田契，99-rq-field-4-soil.js）：搬走的記在 farm.moved，原地只剩景物，由許大娘與田七照看。
//   · 離線照長，熟了就等人來收；連線用伺服器時間，單機把時鐘往回撥只算 0。
const XX = window.XX; if (!XX) return;
const TL = XX.townLife;
const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
const floatAt = (x, y, z, t, c, s) => { try { XX.ui.floatText(x, y, z, t, c || '#c8f8d8', s || .9); } catch (e) { /* hud */ } };
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
if (Array.isArray(XX.EVENTS)) for (const ev of ['farmPlant', 'farmHarvest', 'farmUnlock', 'farmWater', 'farmFert', 'farmRipe', 'farmChange']) if (XX.EVENTS.indexOf(ev) < 0) XX.EVENTS.push(ev);

const SAVE_KEY = 'farm', VER = 2, CAP = 4;
const cfg = { near: 14, full: 40, over: .3, first: 60 };      // near：離田多近才能動手；full：每個遊戲日前幾塊給足修為
const WX = () => XX.wuxing || null, WG = () => XX.worldGather || null, RLM = () => XX.realm || null, HM = () => XX.home || null;
const iname = id => (TL && TL.iname ? TL.iname(id) : id);
const safeY = (x, z) => { try { return typeof hAt === 'function' ? Math.max(0, hAt(x, z)) : 0; } catch (e) { return 0; } };
const isO = x => !!x && typeof x === 'object' && !Array.isArray(x);
const GRADE = ['', '一品', '二品', '三品', '四品'];

// =====================================================================================================
// 1. 作物表（16 種）與田
// =====================================================================================================
// growSec：一品素土、什麼都不做的秒數
const CROPS = {
  // 食物（6）
  crop_rice:      { id: 'crop_rice',      name: '煙雨靈稻',     cat: 'food', el: 'earth', tier: 1, seed: 'seed_rice',        seedCost: 6,  growSec: 540,  qty: [2, 4], xp: 12, gxp: 10 },
  crop_wheat:     { id: 'crop_wheat',     name: '金穗靈麥',     cat: 'food', el: 'metal', tier: 1, seed: 'seed_wheat',       seedCost: 6,  growSec: 570,  qty: [2, 4], xp: 12, gxp: 10 },
  crop_veg:       { id: 'crop_veg',       name: '翠玉時蔬',     cat: 'food', el: 'water', tier: 1, seed: 'seed_veg',         seedCost: 5,  growSec: 420,  qty: [2, 5], xp: 10, gxp: 9  },
  crop_yam:       { id: 'crop_yam',       name: '玉髓靈薯',     cat: 'food', el: 'earth', tier: 1, seed: 'seed_yam',         seedCost: 9,  growSec: 720, qty: [2, 3], xp: 16, gxp: 13 },
  crop_peach:     { id: 'crop_peach',     name: '雲夢仙桃',     cat: 'food', el: 'wood',  tier: 2, seed: 'seed_peach',       seedCost: 26, growSec: 1260, qty: [1, 3], xp: 34, gxp: 24 },
  crop_firefruit: { id: 'crop_firefruit', name: '赤霞火棗',     cat: 'food', el: 'fire',  tier: 2, seed: 'seed_firefruit',   seedCost: 30, growSec: 1380, qty: [1, 3], xp: 38, gxp: 26 },
  // 靈草（10）
  herb:           { id: 'herb',           name: '艾草',         cat: 'herb', el: 'wood',  tier: 1, seed: 'seed_herb',        seedCost: 5,  growSec: 390,  qty: [2, 4], xp: 10, gxp: 10 },
  honeysuckle:    { id: 'honeysuckle',    name: '金銀花',       cat: 'herb', el: 'water', tier: 1, seed: 'seed_honeysuckle', seedCost: 7,  growSec: 480,  qty: [2, 4], xp: 12, gxp: 11 },
  mint:           { id: 'mint',           name: '薄荷',         cat: 'herb', el: 'water', tier: 1, seed: 'seed_mint',        seedCost: 7,  growSec: 450,  qty: [2, 4], xp: 12, gxp: 11 },
  tr_01:          { id: 'tr_01',          name: '七葉金創草',   cat: 'herb', el: 'wood',  tier: 1, seed: 'seed_tr01',        seedCost: 12, growSec: 690, qty: [1, 3], xp: 18, gxp: 14 },
  tr_02:          { id: 'tr_02',          name: '百年老山野參', cat: 'herb', el: 'earth', tier: 2, seed: 'seed_tr02',        seedCost: 34, growSec: 1320, qty: [1, 2], xp: 40, gxp: 28 },
  tr_06:          { id: 'tr_06',          name: '紫猴花',       cat: 'herb', el: 'wood',  tier: 3, seed: 'seed_tr06',        seedCost: 45, growSec: 1740, qty: [1, 2], xp: 56, gxp: 38 },
  tr_05:          { id: 'tr_05',          name: '九葉還魂靈芝', cat: 'herb', el: 'wood',  tier: 3, seed: 'seed_tr05',        seedCost: 52, growSec: 1920, qty: [1, 2], xp: 64, gxp: 44 },
  tr_11:          { id: 'tr_11',          name: '青蓮道心草',   cat: 'herb', el: 'water', tier: 3, seed: 'seed_tr11',        seedCost: 65, growSec: 2160, qty: [1, 2], xp: 76, gxp: 52 },
  tr_10:          { id: 'tr_10',          name: '黃龍萬年精芝', cat: 'herb', el: 'earth', tier: 4, seed: 'seed_tr10',        seedCost: 80, growSec: 2520, qty: [1, 2], xp: 92, gxp: 62 },
  tr_12:          { id: 'tr_12',          name: '九轉還陽鳳尾草', cat: 'herb', el: 'fire', tier: 4, seed: 'seed_tr12',       seedCost: 115, growSec: 3000, qty: [1, 2], xp: 120, gxp: 80 }
};
const CROP_LIST = Object.values(CROPS);

const ZONES = {
  home:   { id: 'home',   name: '院中靈田',     tierName: '一品', tier: 1, tp: null,        place: 1,    reqText: '自家院子裡的田，佈置時可以搬動' },
  town:   { id: 'town',   name: '煙雨鎮西園',   tierName: '一品', tier: 1, tp: [-58, -327], place: 1,    reqText: '凡人 5 級或每塊 30 文開墾' },
  outer:  { id: 'outer',  name: '雲夢外門藥圃', tierName: '二品', tier: 2, tp: [34, -24],   place: 1.05, reqText: '需拜入雲夢宗且武道達後天境' },
  inner:  { id: 'inner',  name: '內門五行靈園', tierName: '三品', tier: 3, tp: [-28, 48],   place: 1.10, reqText: '需引氣入體（煉氣期）或完成第一章' },
  heaven: { id: 'heaven', name: '聽濤仙田',     tierName: '四品', tier: 4, tp: [106, 14],   place: 1.15, reqText: '需築基期或第二章晉升二等上宗' }
};
const ZONE_ORDER = ['home', 'town', 'outer', 'inner', 'heaven'];
const SOIL = [1, 1, 1.25, 1.5, 1.8];            // 田的品級 → 生長
const POW = [1, 1.15, 2.1, 3.2, 5.2];           // 田的品級 → 修為
const HOME_ELS = ['earth', 'earth', 'water', 'water', 'wood', 'fire', 'metal'];
const HX = -63, HZ = -323;                       // 屋裡的座標不在大地圖上：採集與靈氣用煙雨鎮西邊的

const PLOTS = [], OLD = [];                      // OLD：搬進木屋院子的頭四塊，戶外只剩景物
{
  const add = (zone, i, n, x, z, dx, el, L) => { const col = i % n, row = (i / n) | 0, Z = ZONES[zone]; (L || PLOTS).push({ id: zone + '_' + i, idx: i, zone, name: '', x: x + col * dx, z: z + row * dx, tier: Z.tier, el, spiritPower: SOIL[Z.tier], free: false, unlockCoins: zone === 'town' ? 30 : 0 }); };
  ['earth', 'earth', 'water', 'water', 'earth', 'water', 'earth', 'water'].forEach((e, i) => add('town', i, 4, -63, -323, 3.2, e, i < 4 ? OLD : null));
  ['wood', 'earth', 'water', 'wood', 'earth', 'water'].forEach((e, i) => add('outer', i, 3, 31, -20, 3.2, e));
  ['metal', 'wood', 'water', 'fire', 'earth', 'balanced'].forEach((e, i) => add('inner', i, 3, -31, 52, 3.2, e));
  ['balanced', 'wood', 'fire', 'metal'].forEach((e, i) => add('heaven', i, 2, 104, 18, 3.4, e));
  const NM = { town: '鎮西田', outer: '外門藥圃', inner: '內門靈園', heaven: '聽濤仙田' }, NUM = '一二三四五六七八';
  for (const p of PLOTS) p.name = NM[p.zone] + '・' + NUM[p.zone === 'town' ? p.idx - 4 : p.idx];
}
const OUT_N = PLOTS.length, NUMS = '一二三四五六七八九十', HP = new Map();      // HP：家具編號 → 田
const numCN = n => n <= 10 ? NUMS[n - 1] : n < 20 ? '十' + NUMS[n - 11] : NUMS[(n / 10 | 0) - 1] + '十' + (n % 10 ? NUMS[n % 10 - 1] : '');

// 院子裡的田：跟著洞府的家具走（搬到哪裡都是同一塊）
let hSeen = null, hN = -1;
function syncHome(force) {
  const H = HM(); if (!H || !H.state || !H.rooms || !H.rooms.cabin) return; const s = H.state(); if (!s || !s.objs) return;
  if (!force && hSeen === s.objs && hN === s.objs.length) return; hSeen = s.objs; hN = s.objs.length;
  const L = s.objs.filter(q => H.items[q[1]] && H.items[q[1]].cat === 'field').sort((a, b) => a[0] - b[0]), old = PLOTS.length; let ch = 0; PLOTS.length = OUT_N;
  L.forEach((q, i) => { let r = s.field[q[0]]; if (!isO(r) || !r.g && !r.el) { r = s.field[q[0]] = orphan(s, L) || { el: HOME_ELS[i % HOME_ELS.length], g: 1 }; ch = 1; } if (!r.el) { r.el = HOME_ELS[i % HOME_ELS.length]; ch = 1; } });
  L.sort((a, b) => Math.round(a[3] / 6) - Math.round(b[3] / 6) || a[2] - b[2]).forEach((q, i) => {      // 編號照院子裡的位置：由北而南、由西而東
    const r = s.field[q[0]];
    const g = clamp(r.g | 0 || 1, 1, 4); let p = HP.get(q[0]); if (!p) HP.set(q[0], p = { id: 'home_' + q[0], uid: q[0], zone: 'home', home: 1, free: true, unlockCoins: 0 });
    p.idx = i; p.name = '院中' + GRADE[g] + '田・' + numCN(i + 1); p.x = q[2] / 4; p.z = q[3] / 4; p.tier = g; p.el = r.el; p.spiritPower = SOIL[g]; PLOTS.push(p);
  });
  rescue(s); if (ch) H.save(); if (ch || old !== PLOTS.length) XX.emit('farmChange');
}
// 新擺出來的田：先接手「擺設換掉了、記錄還在」的那一塊，升過的品級與換過的土不會不見
function orphan(s, L) { let b = null, k = null; for (const uid in s.field) { const r = s.field[uid]; if (!isO(r) || r.crop || L.some(q => String(q[0]) === uid) || (s.store.furn.field || []).some(u => String(u) === uid)) continue; if (!b || (r.g | 0) > (b.g | 0)) { b = r; k = uid; } } if (!b) return null; delete s.field[k]; return b; }
// 田不見了、菜還在（換洞府、還原舊擺法）：移到空著的田；都滿了就收進行囊，不讓菜憑空消失
function rescue(s) {
  for (const uid in s.field) { const r = s.field[uid]; if (!isO(r) || !r.crop || PLOTS.some(p => String(p.uid) === uid) || HM().place && HM().place.on) continue;
    const to = CROPS[r.crop] && PLOTS.find(p => p.home && !s.field[p.uid].crop && p.tier >= CROPS[r.crop].tier), c = clearCrop(r);
    if (to) Object.assign(s.field[to.uid], c); else if (CROPS[c.crop]) { SF.pend.push({ crop: c.crop, f: 0 }); saveState(); } HM().save(); }
}
const CK = ['crop', 'p', 't', 'watered', 'fertilized', 'first', 'told'];
function clearCrop(r) { const o = {}; for (const k of CK) if (r[k] !== undefined) { o[k] = r[k]; delete r[k]; } return o; }
const plotById = id => { for (let i = 0; i < PLOTS.length; i++) if (PLOTS[i].id === id) return PLOTS[i]; return null; };
const cropOf = p => { if (p.home) { const s = HM().state(), r = s.field[p.uid]; return r && r.crop && CROPS[r.crop] ? r : null; } const r = SF.plots[p.id]; return r && CROPS[r.crop] ? r : null; };
const savePlot = p => { if (p.home) HM().save(); else saveState(); };
const putCrop = (p, o) => { if (p.home) { const f = HM().state().field; f[p.uid] = Object.assign({ el: p.el, g: p.tier }, o); } else SF.plots[p.id] = o; };
const dropCrop = p => { if (p.home) clearCrop(HM().state().field[p.uid]); else delete SF.plots[p.id]; };

// =====================================================================================================
// 2. 時間、存檔、舊檔搬家
// =====================================================================================================
let SF = null, sync = null, perf0 = 0;
const pnow = () => performance.now(), online = () => !!(XX.day && XX.day.online && XX.day.online());
XX.on('mpMessage', m => { if (m && m.t === 'welcome' && isFinite(m.serverTs)) sync = { ts: +m.serverTs, p: pnow() }; });
// 現在（毫秒）。連線：伺服器報的時間加上經過的時間；還沒連上之前從上次知道的時間接著走，不看電腦的鐘
function now() { if (!online()) return Date.now(); if (sync) return sync.ts + pnow() - sync.p; return SF && SF.srv ? SF.srv + pnow() - perf0 : Date.now(); }

const DEF_STATE = () => ({ v: VER, plots: {}, unlocked: {}, stats: { planted: 0, harvested: 0 }, seed: '', day: { n: -1, h: 0, sold: {} }, pend: [], srv: 0, gift: 0, moved: {} });
const FIGS = {}, INTS = {}; let inited = false;

function migrate(raw) {       // 第 1 版：一個 plantedAt 乘上現在的倍率
  try { localStorage.setItem((XX.save.key || 'sky') + '_farm_v1', JSON.stringify(raw)); } catch (e) { /* storage */ }
  const s = Object.assign(DEF_STATE(), { unlocked: Object.assign({}, raw.unlocked), stats: Object.assign({ planted: 0, harvested: 0 }, raw.stats) }), oPow = { town: [1, 1.1, 1.05, 1.15, 1.25, 1.3, 1.35, 1.4], outer: [1.8, 1.9, 2, 2.15, 2.25, 2.4], inner: [2.8, 3, 3.1, 3.3, 3.5, 3.8], heaven: [4.5, 4.9, 5.4, 6] };
  s.gift = s.stats.planted > 0 ? 1 : 0;
  for (const id in raw.plots || {}) {
    const q = raw.plots[id], c = q && CROPS[q.crop]; if (!c) continue;
    if (OLD.some(p => p.id === id)) { s.pend.push({ crop: q.crop, f: q.fertilized ? 1 : 0, t: 1 }); continue; }
    const p = PLOTS.find(e => e.id === id); if (!p) { s.pend.push({ crop: q.crop, f: 0 }); continue; }
    const m = WX() && WX().cropMod ? WX().cropMod(c.el, p.el) : { speed: 1 }, r = oPow[p.zone][p.idx] * m.speed * (q.watered ? 1.2 : 1) * (q.fertilized ? 1.35 : 1), k = clamp(Math.max(0, Date.now() - (+q.plantedAt || Date.now())) / 1000 * r / (c.growSec / 6), 0, 1);
    s.plots[id] = { crop: q.crop, p: k * c.growSec, t: Date.now(), watered: !!q.watered, fertilized: !!q.fertilized };
  }
  return s;
}
function loadState() {
  let raw = null; try { raw = XX.save && XX.save.get ? XX.save.get(SAVE_KEY, null) : null; } catch (e) { raw = null; } perf0 = pnow(); hSeen = null;
  if (!isO(raw)) { SF = DEF_STATE(); return; }
  if ((raw.v | 0) < VER) { SF = migrate(raw); saveState(); return; }
  SF = Object.assign(DEF_STATE(), raw); for (const k of ['plots', 'unlocked', 'stats', 'day', 'moved']) if (!isO(SF[k])) SF[k] = DEF_STATE()[k]; if (!isO(SF.day.sold)) SF.day.sold = {}; if (!Array.isArray(SF.pend)) SF.pend = [];
  for (const id in SF.plots) { const q = SF.plots[id]; if (!isO(q) || !CROPS[q.crop] || !PLOTS.some(p => p.id === id)) delete SF.plots[id]; else if (SF.moved[id]) { SF.pend.push({ crop: q.crop, f: q.fertilized ? 1 : 0 }); delete SF.plots[id]; } else { q.p = Math.max(0, +q.p || 0); q.t = +q.t || now(); } }
}
function saveState() { try { if (XX.save && XX.save.set) XX.save.set(SAVE_KEY, SF); } catch (e) { /* save */ } }
loadState();
// 搬家時長在地裡的：當作熟了，收進行囊
function deliver() {
  if (!SF.pend.length || !TL || !TL.give) return; const G = {}; let t = 0; for (const q of SF.pend) { const c = CROPS[q.crop]; if (!c) continue; t |= q.t; G[c.id] = (G[c.id] | 0) + Math.ceil((c.qty[0] + c.qty[1]) / 2) + (q.f ? 1 : 0); }
  SF.pend = []; saveState(); const T = []; for (const id in G) { TL.give(id, G[id]); T.push(CROPS[id].name + ' ×' + G[id]); }
  if (T.length) toast((t === 2 ? '搬田時地裡長著的，都替你收好了：' : t ? '鎮西的頭四塊田搬進木屋院子了，地裡的先替你收好：' : '田裡的收成先替你收好：') + T.join('、'));
}
const dayN = () => (XX.day ? XX.day.n | 0 : 0), day = () => { const n = dayN(); if (SF.day.n !== n) SF.day = { n, h: 0, sold: {} }; return SF.day; };

function realmInfo() { const r = RLM(), s = r && r.state ? r.state() : null; return { mR: (s && s.m && s.m.r) | 0, mLv: (s && s.m && s.m.lv) | 0, hasI: !!(s && s.i), iR: (s && s.i && s.i.r) | 0 }; }
const OK = { ok: true };
function canUsePlot(p) {
  if (typeof p === 'string') p = plotById(p);
  if (!p) return { ok: false, reason: '找不到靈田' };
  if (p.home) return OK; if (SF.moved[p.id]) return { ok: false, moved: 1, reason: '這塊田的田契已經落在你院子裡' }; const ri = realmInfo();
  if (p.zone === 'town') return p.free || SF.unlocked[p.id] || ri.mR > 0 || ri.mLv >= 5 || ri.hasI ? OK : { ok: false, reason: '需凡人 5 級，或花 ' + p.unlockCoins + ' 文開墾', canBuy: true, cost: p.unlockCoins };
  if (p.zone === 'outer') return TL && TL.joined && TL.joined() && (ri.mR >= 1 || ri.hasI) ? OK : { ok: false, reason: '需拜入雲夢宗且達後天境' };
  if (p.zone === 'inner') return ri.hasI || XX.ch1 && XX.ch1.state && XX.ch1.state.chapter >= 31 ? OK : { ok: false, reason: '需引氣入體或完成第一章' };
  if (p.zone === 'heaven') return ri.hasI && ri.iR >= 5 || XX.ch2 && XX.ch2.state && XX.ch2.state.sectTier <= 2 ? OK : { ok: false, reason: '需築基期或晉升二等上宗' };
  return { ok: false, reason: '尚未開放' };
}
function unlockPlot(id) {
  const p = plotById(id); if (!p) return { ok: false, reason: 'not_found' }; const chk = canUsePlot(p); if (chk.ok) return { ok: true, already: true }; if (!chk.canBuy) return { ok: false, reason: chk.reason };
  if (!onSite(p)) return away(); const cost = chk.cost || 30; if (!TL || TL.coins() < cost) { toast('銅錢不足（需 ' + cost + ' 文）'); return { ok: false, reason: 'coins' }; }
  TL.addCoins(-cost, 'farm_unlock'); SF.unlocked[p.id] = 1; saveState(); changed(); toast('已開墾「' + p.name + '」'); XX.emit('farmUnlock', { plotId: p.id, cost }); return { ok: true, plotId: p.id, cost };
}

// =====================================================================================================
// 3. 生長
// =====================================================================================================
const elColRgb = el => { const w = WX(); return w && w.rgb ? w.rgb(el) : [.84, .64, .35]; }, elLabel = el => { const w = WX(); return w && w.label ? w.label(el) : el || '無'; }, elColor = el => { const w = WX(); return w && w.color ? w.color(el) : '#e6f5e8'; };
function fmtSec(s) { s = Math.max(0, Math.ceil(s)); if (s >= 3600) { const h = s / 3600 | 0, m = Math.round(s % 3600 / 60); return h + ' 小時' + (m ? ' ' + m + ' 分' : ''); } if (s >= 600) return Math.round(s / 60) + ' 分'; const m = s / 60 | 0, r = s % 60; return m ? m + ' 分' + (r ? ' ' + r + ' 秒' : '') : r + ' 秒'; }
const NEUTRAL = { speed: 1, qualBonus: 0, qtyBonus: 0, relation: 'neutral' }, relOf = (a, b) => { const w = WX(); return w && w.cropMod ? w.cropMod(a, b) : NEUTRAL; };
const SEAS = ['wood', 'fire', 'metal', 'water'], SEASN = ['春', '夏', '秋', '冬'];
// 時令：28 個遊戲日一輪，春木夏火秋金冬水各七日；每季最後一日兼旺土
const season = n => { const d = (((n == null ? dayN() : n) % 28) + 28) % 28, i = d / 7 | 0; return { i, name: SEASN[i], day: d % 7 + 1, el: SEAS[i], earth: d % 7 === 6 }; };
const inSeason = (el, n) => { const d = ((n % 28) + 28) % 28; return el === SEAS[d / 7 | 0] || el === 'earth' && d % 7 === 6; };
const DAYEL = { fire: 1, wood: 1, earth: 1 };
const night = h => XX.day && XX.day.isNight ? XX.day.isNight(h) : h < 5 || h > 19;
// 聚靈陣 6 公尺內的田；整個院子再乘上靈韻風水（99-rq-fac-2-rules.js）
const arrayMul = p => { const H = HM(); return H && H.arrayK ? H.arrayK(p) : 1; }, homeMul = p => { const H = HM(); return H && H.cropMul ? H.cropMul(p) : 1; };
// 固定的那部分（田、水、肥、五行、地點）
function fixedRate(p, c, st) { return SOIL[p.tier] * relOf(c.el, p.el).speed * (st.watered ? 1.2 : 1) * (st.fertilized ? 1.35 : 1) * (p.home ? homeMul(p) : ZONES[p.zone].place); }
const env = (el, h, n) => (inSeason(el, n) ? 1.1 : 1) * (!!DAYEL[el] !== night(h) ? 1.1 : 1);
const worldH = ms => { const d = ms / 3600000; return [(d - Math.floor(d)) * 24, Math.floor(d)]; };
function rateNow(p, st) { if (st.first) return 1; const c = CROPS[st.crop]; return Math.min(CAP, fixedRate(p, c, st) * env(c.el, S.tod, dayN())); }
const needOf = st => st.first ? cfg.first : CROPS[st.crop].growSec;
// 傳回用不完的秒數（熟了以後剩下的，傀儡接著種要用）。從 st.t 走到 t：短的用現在的日夜；離線一大段時，連線照世界時辰一分一分走，單機的鐘離線不走，用一天的平均
function advance(p, st, t) {
  const need = needOf(st); let dt = (t - st.t) / 1000; st.t = t; if (!(dt > 0) || st.p >= need) return Math.max(0, dt) || 0;
  if (st.first || dt < 90) { const r = rateNow(p, st), v = st.p + dt * r; st.p = Math.min(need, v); return v > need ? (v - need) / r : 0; }
  const c = CROPS[st.crop], f = fixedRate(p, c, st); let left = 0;
  if (online()) { let a = t - dt * 1000; while (dt > 0 && st.p < need) { const q = Math.min(60, dt), w = worldH(a), r = Math.min(CAP, f * env(c.el, w[0], w[1])); st.p += q * r; a += q * 1000; dt -= q; if (st.p > need) left = dt + (st.p - need) / r; } }
  else { const D = XX.day, d = D ? (D.nightFrom - D.dayFrom) / 24 : .6, r = Math.min(CAP, f * (inSeason(c.el, dayN()) ? 1.1 : 1) * (1 + .1 * (DAYEL[c.el] ? d : 1 - d))); st.p += dt * r; if (st.p > need) left = (st.p - need) / r; }
  st.p = Math.min(need, st.p); return left;
}
// 還要多久：往前走著算，日夜會換
function remain(p, st) {
  const need = needOf(st); let left = need - st.p, t = 0; if (left <= 0) return 0; if (st.first) return Math.ceil(left); const c = CROPS[st.crop], f = fixedRate(p, c, st); let h = S.tod, n = dayN();
  for (let i = 0; i < 80; i++) { const r = Math.min(CAP, f * env(c.el, h, n)); if (r * 60 >= left) return Math.ceil(t + left / r); left -= r * 60; t += 60; h += .4; if (h >= 24) { h -= 24; n++; } } return Math.ceil(t + left);
}
const stageOf = k => k >= 1 ? 3 : k >= .6 ? 2 : k >= .22 ? 1 : 0;      // 畫面的四個階段：發芽、長葉、成株、成熟
function progress(id) {
  const p = typeof id === 'string' ? plotById(id) : id, st = p && cropOf(p); if (!st) return null; advance(p, st, now());
  const c = CROPS[st.crop], w = relOf(c.el, p.el), ratio = clamp(st.p / needOf(st), 0, 1), rate = +rateNow(p, st).toFixed(3);
  return { plotId: p.id, crop: c.id, ratio, stage: ratio >= 1 ? 3 : ratio >= .5 ? 2 : 1, look: stageOf(ratio), ready: ratio >= 1, remainSec: remain(p, st), rate, spiritPower: p.spiritPower, wxSpeed: w.speed, wxRel: w.relation, wxMod: w, watered: !!st.watered, fertilized: !!st.fertilized, first: !!st.first,
    season: inSeason(c.el, dayN()), time: !!DAYEL[c.el] !== night(S.tod), array: p.home ? arrayMul(p) : 1, spirit: p.home ? homeMul(p) / arrayMul(p) : 1, place: p.home ? 1 : ZONES[p.zone].place };
}
// 種下去要多久（面板用）：什麼都不加／現在就澆水
function estimate(p, cropId, watered) { const c = CROPS[cropId]; if (!p || !c) return 0; return remain(p, { crop: c.id, p: 0, watered: !!watered }); }

// =====================================================================================================
// 4. 農事：都要人在田邊
// =====================================================================================================
// 天階：人在外頭也能收、種、澆自家的田（遠端）。收成直接進庫房，放不下的才進行囊
const atHome = () => { const H = HM(); return !!(H && H.isHome && H.isHome()); }, farOk = () => { const H = HM(); return !!(H && H.tier && H.tier().no >= 4) && !(XX.player && XX.player.dead); }, remote = z => z === 'home' && !atHome() && farOk();
function toStore(id, n, v) { const S_ = HM().store, k = v ? XX.vr.keyOf(v) : '0', a = S_.add(id, n, 1, k !== '0' && (!XX.vr.allow || XX.vr.allow(id, k)) ? { [k]: n } : undefined); if (a < n) TL.give(id, n - a, v); }
function onSite(p) {
  const IN = XX.interior; if (p.home) return atHome() || farOk(); if (IN && IN.active) return false; const P = S.player; return Math.hypot(p.x - P.x, p.z - P.z) < cfg.near;
}
const away = () => { toast('人不在田邊，只能看看'); return { ok: false, reason: 'away' }; };
const gardenSite = z => PLOTS.some(p => p.zone === z && onSite(p));
// 田在世界裡的位置
function posOf(p) { if (!p.home) return { x: p.x, y: safeY(p.x, p.z), z: p.z }; const IN = XX.interior, o = HM().byUid(p.uid); if (!o) return null; const w = IN.toWorld(o.x, o.z); return { x: w[0], y: IN.O[1] + o.y, z: w[1] }; }
const changed = () => { syncFigures(); XX.emit('farmChange'); };
const fx = (p, act, el) => { if (p.home) return; try { if (XX.xvfx && XX.xvfx.farmFx) XX.xvfx.farmFx(p, act, el); } catch (e) { /* fx */ } };
const say = (p, t, col, s) => { if (p.home && !atHome()) return; const q = posOf(p); if (q) floatAt(q.x, q.y + 1.1, q.z, t, col, s || .9); };

function buySeed(cropId, qty) {
  qty = Math.max(1, qty | 0 || 1); const c = CROPS[cropId]; if (!c) return { ok: false, reason: 'not_found' }; const cost = c.seedCost * qty;
  if (!TL || TL.coins() < cost) { toast('銅錢不足（需 ' + cost + ' 文）'); return { ok: false, reason: 'coins' }; }
  TL.addCoins(-cost, 'seed_buy'); TL.give(c.seed, qty); XX.emit('farmChange'); toast('購入 ' + iname(c.seed) + ' ×' + qty + '（-' + cost + ' 文）'); return { ok: true, seed: c.seed, qty, cost };
}
function buyFert(mode) {
  if (!TL) return { ok: false, reason: 'no_tl' };
  if (mode === 'fish') { if (!TL.take('spiritFish', 1)) { toast('行囊中沒有錦紋靈鯉'); return { ok: false, reason: 'no_fish' }; } TL.give('fert_spirit', 2); toast('以錦紋靈鯉 ×1 煉成「靈土花肥」×2'); XX.emit('farmChange'); return { ok: true, qty: 2, mode: 'fish' }; }
  if (TL.coins() < 15) { toast('銅錢不足（需 15 文）'); return { ok: false, reason: 'coins' }; }
  TL.addCoins(-15, 'fert_buy'); TL.give('fert_spirit', 1); toast('購入「靈土花肥」×1（-15 文）'); XX.emit('farmChange'); return { ok: true, qty: 1, mode: 'coin' };
}
const RELT = { same: '五行同源 ×1.35', gen: '五行相生 ×1.18', balanced: '調和靈土 ×1.18' };
function plant(plotId, cropId, quiet) {
  const p = plotById(plotId), c = CROPS[cropId]; if (!p || !c) return { ok: false, reason: 'not_found' }; const chk = canUsePlot(p);
  if (!chk.ok) { toast(chk.reason); return { ok: false, reason: 'locked', detail: chk.reason }; } if (!onSite(p)) return away();
  if (cropOf(p)) { toast('這塊田已經種著東西'); return { ok: false, reason: 'occupied' }; } if (c.tier > p.tier) { toast(c.name + '要種在' + GRADE[c.tier] + '以上的田'); return { ok: false, reason: 'tier_low' }; }
  if (!TL || !TL.take(c.seed, 1)) { toast('缺少種子：' + iname(c.seed)); return { ok: false, reason: 'no_seed' }; }
  sow(p, c); saveState(); if (p.home) HM().save(); const pr = progress(p); if (!quiet) toast('在「' + p.name + '」種下' + c.name + (RELT[pr.wxRel] ? '（' + RELT[pr.wxRel] + '）' : '') + '，約 ' + fmtSec(pr.remainSec) + '後成熟');
  changed(); XX.emit('farmPlant', { plotId: p.id, cropId: c.id, rate: pr.rate }); return { ok: true, plotId: p.id, cropId: c.id, progress: pr };
}
function sow(p, c) { const st = { crop: c.id, p: 0, t: now(), watered: false, fertilized: false }; if (!(SF.stats.planted | 0)) st.first = 1; putCrop(p, st); SF.stats.planted = (SF.stats.planted | 0) + 1; SF.seed = c.id; if (p.home) autoWater(p); say(p, '播種・' + c.name, elColor(c.el)); fx(p, 'plant', c.el); }
// 一次種好幾塊：種子先用手邊的，不夠的用銅錢補，錢不夠就種到哪裡算哪裡
const emptyIn = (z, c) => PLOTS.filter(p => p.zone === z && canUsePlot(p).ok && !cropOf(p) && (!c || c.tier <= p.tier));
const canSow = (c, n) => { const h = TL ? TL.has(c.seed) | 0 : 0, k = Math.min(n, h + (TL ? Math.floor(TL.coins() / c.seedCost) : 0)); return { n: k, buy: Math.max(0, k - h), cost: Math.max(0, k - h) * c.seedCost }; };
function plantMany(ids, cropId) {
  const c = CROPS[cropId], L = c ? ids.map(i => typeof i === 'string' ? plotById(i) : i).filter(p => p && canUsePlot(p).ok && !cropOf(p) && c.tier <= p.tier) : []; if (!L.length) { toast('沒有空著的田'); return { ok: false, reason: 'none', n: 0 }; } if (!L.some(onSite)) return away();
  const N = L.filter(onSite), q = canSow(c, N.length); if (!q.n) { toast('種子不夠，銅錢也不夠（一粒 ' + c.seedCost + ' 文）'); return { ok: false, reason: 'coins', n: 0 }; } if (q.buy) { TL.addCoins(-q.cost, 'seed_buy'); TL.give(c.seed, q.buy); }
  const T = N.slice(0, q.n); let hm = 0; for (const p of T) { TL.take(c.seed, 1); sow(p, c); hm |= p.home | 0; } saveState(); if (hm) HM().save(); changed(); for (const p of T) XX.emit('farmPlant', { plotId: p.id, cropId: c.id, rate: rateNow(p, cropOf(p)), n: T.length });
  toast('種下' + c.name + ' ×' + T.length + (q.buy ? '，補種子花 ' + q.cost + ' 文' : '') + (T.length < N.length ? '；還有 ' + (N.length - T.length) + ' 塊空著' : '')); return { ok: true, n: T.length, cost: q.cost };
}
// 玄階起一鍵種一整片：從腳邊這塊連到旁邊空著的
function patch(p, c) { if (!p.home || c && c.tier > p.tier || HM().tier().no < 2) return [p]; const E = c ? emptyIn('home', c) : dryIn('home'), R = [p]; for (let i = 0; i < R.length; i++) for (const q of E) if (!R.includes(q) && Math.hypot(q.x - R[i].x, q.z - R[i].z) < 2.75) R.push(q); return R; }
// 水井：一級一次一塊；二級「行雨訣」半徑 4 公尺、耗 20 內力；三級起自動（6、10 公尺、全場，從水井量起）
const wellLv = () => { const H = HM(); return H && H.level ? H.level('well') : 1; };
function autoR() { const l = wellLv(); return l >= 5 ? 1e9 : l === 4 ? 10 : l === 3 ? 6 : 0; }
function autoWater(p) { const R = autoR(); if (!R) return false; const w = HM().find('well_farm')[0], st = cropOf(p); if (!st || st.watered || R < 1e8 && (!w || Math.hypot(w.x - p.x, w.z - p.z) > R)) return false; advance(p, st, now()); st.watered = true; savePlot(p); XX.emit('farmWater', { plotId: p.id, auto: 1 }); return true; }
function wet(p, st) { advance(p, st, now()); st.watered = true; fx(p, 'water', 'water'); XX.emit('farmWater', { plotId: p.id }); }
function water(plotId) {
  const p = plotById(plotId), st = p && cropOf(p); if (!st) return { ok: false, reason: 'empty' }; if (!onSite(p)) return away(); if (st.watered) { toast('土還是濕的，這一季不用再澆'); return { ok: false, reason: 'already' }; }
  let n = 1; wet(p, st); const PL = XX.player; if (p.home && wellLv() >= 2 && PL && PL.mp >= 20) { for (const q of PLOTS) { const s = q !== p && q.home && Math.hypot(q.x - p.x, q.z - p.z) <= 4 ? cropOf(q) : null; if (s && !s.watered && s.p < needOf(s)) { wet(q, s); n++; } } if (n > 1) PL.mp -= 20; }
  savePlot(p); say(p, n > 1 ? '行雨訣・' + n + ' 塊' : '澆水 +20%', '#7ad6ff'); changed(); return { ok: true, plotId, n };
}
const dryIn = z => PLOTS.filter(p => { const s = p.zone === z && cropOf(p); return s && !s.watered && s.p < needOf(s); });
function waterAll(list) {      // 一次澆一片
  const L = (Array.isArray(list) ? list : dryIn(list)).filter(onSite); if (!L.length) { toast('沒有要澆的田'); return 0; } for (const p of L) { wet(p, cropOf(p)); say(p, '澆水 +20%', '#7ad6ff'); } saveState(); if (L.some(p => p.home)) HM().save(); changed(); return L.length;
}
function fertilize(plotId) {
  const p = plotById(plotId), st = p && cropOf(p); if (!st) return { ok: false, reason: 'empty' }; if (!onSite(p)) return away(); if (st.fertilized) { toast('這塊田已經施過肥'); return { ok: false, reason: 'already' }; }
  if (!TL || !TL.take('fert_spirit', 1)) { toast('沒有「靈土花肥」'); return { ok: false, reason: 'no_fert' }; }
  advance(p, st, now()); st.fertilized = true; savePlot(p); fx(p, 'fertilize', 'gold'); say(p, '施肥 +35%', '#ffd86b'); changed(); XX.emit('farmFert', { plotId }); return { ok: true, plotId };
}
// 靈獸澆水、施肥：花肥由牠們自己算，這裡只改田
function tend(p, k) { const st = cropOf(p); if (!st) return false; advance(p, st, now()); if (k === 'fert') { st.fertilized = true; fx(p, 'fertilize', 'gold'); } else { st.watered = true; fx(p, 'water', 'water'); } savePlot(p); HM().save(); changed(); XX.emit(k === 'fert' ? 'farmFert' : 'farmWater', { plotId: p.id, auto: 1, beast: 1 }); return true; }
const QT = [{ id: 'common', label: '凡品', prefix: '', tier: 0, color: '#e6f5e8', mult: 1 }, { id: 'fine', label: '中品', prefix: '良・', tier: 1, color: '#7ee8c4', mult: 1.25 }, { id: 'superior', label: '上品', prefix: '優・', tier: 2, color: '#7ec8ff', mult: 1.6 }, { id: 'perfect', label: '極品', prefix: '極・', tier: 3, color: '#ffd86b', mult: 2.1 }];
const beastV = (p, job) => { const H = p.home && HM(); return H && H.beast ? H.beast.val(job) : 0; };      // 院裡靈獸的工作（99-rt-beast-1-core.js）
const seedBack = (p, st) => { const l = p.home && HM().level ? HM().level('nursery') : 0; return Math.min(.5, .25 + .05 * p.tier + (st.fertilized ? .05 : 0) + (l >= 4 ? .1 : l >= 3 ? .05 : 0) + beastV(p, 'weed')); };
function reap(p, o) {      // 收一塊（不說話）。o：{ puppet 傀儡代收（修為一半）, give(編號, 幾份, 星) 收到哪裡, quiet 不冒字 }
  const st = cropOf(p), c = CROPS[st.crop], wg = WG(), rlm = RLM(), rel = relOf(c.el, p.el), X = p.home ? HX : p.x, Z = p.home ? HZ : p.z, D = day();
  const qB = .05 * (p.tier - 1) + (rel.qualBonus || 0) + (st.fertilized ? .12 : 0) + (st.watered ? .04 : 0); let q = QT[0];
  if (wg && wg.rollQuality) { q = wg.rollQuality(undefined, X, Z) || q; if (qB >= .12 && q.tier < 3 && Math.random() < Math.min(.5, qB)) q = QT[Math.min(3, q.tier + 1)]; }
  const qty = Math.max(1, c.qty[0] + Math.floor(Math.random() * (c.qty[1] - c.qty[0] + 1)) + (rel.qtyBonus || 0) + (p.tier >= 3 || p.tier === 2 && Math.random() < .45 ? 1 : 0) + (q.tier === 3 ? 1 : 0) + (Math.random() < beastV(p, 'peck') ? 1 : 0)), give = o && o.give || (p.home && !atHome() ? toStore : TL.give); give(c.id, qty, q.tier);
  const seedRet = Math.random() < seedBack(p, st); if (seedRet) give(c.seed, 1, 0);
  const dk = o && o.puppet ? 'ph' : 'h', k = ((D[dk] | 0) < cfg.full ? 1 : cfg.over) * (o && o.puppet ? .5 : 1), xp = Math.max(1, Math.round(Math.max(6, c.xp * (.8 + POW[p.tier] * .25) * q.mult) * k)); D[dk] = (D[dk] | 0) + 1;      // 傀儡收的另外數，不吃掉主人今天的份
  if (rlm && rlm.gain) { const tr = rlm.hasImmortal && rlm.hasImmortal() && rlm.state && rlm.state().focus === 'i' ? 'i' : 'm'; try { rlm.gain(xp, tr); } catch (e) { /* realm */ } }
  let g = 0; if (wg && wg.addXp) { const gr = wg.addXp(Math.max(1, Math.round(c.gxp * k)), 'node', { quality: q, x: X, z: Z }); g = gr ? gr.gain : 0; }
  dropCrop(p); SF.stats.harvested = (SF.stats.harvested | 0) + 1; fx(p, 'harvest', c.el); if (!(o && o.quiet)) say(p, q.prefix + c.name + ' ×' + qty, q.color, 1);
  const r = { ok: true, plotId: p.id, cropId: c.id, qty, quality: q.id, label: q.label, seedRet, xp, gatherXp: g, over: k < 1 }; if (o && o.puppet) r.puppet = o.puppet; XX.emit('farmHarvest', r); return r;
}
// 傀儡收一塊、種一塊（種子由牠們自己扣）；at：從哪一刻開始長（補算離線的日子用，水也算澆了）
const mostOf = c => c.qty[1] + 4;      // 一塊最多可能收幾份：庫房放不下這麼多就先不收
function puppetReap(p, o) { const r = reap(p, o); saveState(); HM().save(); if (!o.quiet) changed(); return r; }
function puppetSow(p, id, o) { const c = CROPS[id]; if (!c || cropOf(p) || c.tier > p.tier) return false; const t = o && o.at || now(); putCrop(p, { crop: c.id, p: 0, t, watered: !!(o && o.at), fertilized: false }); SF.stats.planted = (SF.stats.planted | 0) + 1; if (!(o && o.at)) autoWater(p); const st = cropOf(p); HM().save(); if (!(o && o.quiet)) { changed(); XX.emit('farmPlant', { plotId: p.id, cropId: c.id, rate: rateNow(p, st), puppet: o && o.puppet || 1 }); } return true; }
function reapAll(L, o) {
  const R = L.map(p => reap(p, o)); if (!R.length) return R; const G = {}; let xp = 0, sd = 0, ov = 0, hm = 0; for (const r of R) { G[r.cropId] = (G[r.cropId] | 0) + r.qty; xp += r.xp; sd += r.seedRet ? 1 : 0; ov |= r.over ? 1 : 0; }
  for (const p of L) hm |= p.home | 0; saveState(); if (hm) HM().save(); changed();
  toast((R.length > 1 ? '收成 ' + R.length + ' 塊：' : '收成：') + Object.keys(G).map(id => CROPS[id].name + ' ×' + G[id]).join('、') + (R.length === 1 && R[0].quality !== 'common' ? '（' + R[0].label + '）' : '') + (sd ? '・留種 ×' + sd : '') + '・修為 +' + xp + (ov ? '（今日採收已多，修為三成）' : '') + (hm && !atHome() ? '・送進庫房' : '')); return R;
}
function harvest(plotId) {
  const p = plotById(plotId), pr = p && progress(p); if (!pr) return { ok: false, reason: 'empty' }; if (!onSite(p)) return away();
  if (!pr.ready) { toast('還沒熟（約剩 ' + fmtSec(pr.remainSec) + '）'); return { ok: false, reason: 'not_ready', remainSec: pr.remainSec }; } return reapAll([p])[0];
}
const isRipe = p => { const st = cropOf(p); return !!st && st.p >= needOf(st); };
const ripeIn = z => PLOTS.filter(p => p.zone === z && isRipe(p));
// 全部收成：人在哪個園子就收哪個園子
function harvestAll(zone) {
  step(true); const L = PLOTS.filter(p => (!zone || p.zone === zone) && isRipe(p)); if (!L.length) { toast('還沒有熟的'); return 0; } const N = L.filter(p => onSite(p)); if (!N.length) { away(); return 0; } return reapAll(N).length;
}
const ripe = () => { const R = []; for (const p of PLOTS) if (!p.home && isRipe(p)) R.push({ x: p.x, z: p.z, id: p.id, element: CROPS[cropOf(p).crop].el }); return R; };

// ---- 一顆鍵：看田的樣子決定做什麼 ----
function pickSeed(p) {      // 上次種的優先；沒有就挑行囊裡五行最合的；再沒有就買得起的
  const has = c => TL.has(c.seed) > 0, ok = c => c && c.tier <= p.tier, cur = CROPS[SF.seed]; if (ok(cur) && (has(cur) || TL.coins() >= cur.seedCost)) return cur;
  let B = null, b = -1; for (const c of CROP_LIST) if (ok(c) && has(c)) { const k = relOf(c.el, p.el).speed + c.tier * .2; if (k > b) { b = k; B = c; } } if (B) return B;
  for (const c of CROP_LIST) if (ok(c) && TL.coins() >= c.seedCost) { const k = relOf(c.el, p.el).speed; if (k > b) { b = k; B = c; } } return B;
}
const giftDue = p => p.home && !SF.gift;
function hint(id) {
  const p = typeof id === 'string' ? plotById(id) : id, chk = canUsePlot(p); if (!chk.ok) return { k: 'lock', label: p.name + '（未開墾）' }; const st = cropOf(p);
  if (!st) { if (giftDue(p)) return { k: 'plant', c: CROPS.crop_rice, label: '播種・煙雨靈稻（沈嬸給的）' }; const c = pickSeed(p), n = c ? canSow(c, patch(p, c).length) : null; return c ? { k: 'plant', c, n: n.n, label: (n.n > 1 ? '整片播種・' + c.name + ' ×' + n.n : '播種・' + c.name) + (n.cost ? '（' + n.cost + ' 文）' : TL.has(c.seed) ? '' : '（' + c.seedCost + ' 文）') } : { k: 'open', label: '看看種子' }; }
  const c = CROPS[st.crop]; if (st.p >= needOf(st)) { let n = 0; for (const q of PLOTS) if (q.zone === p.zone && isRipe(q)) n++; return { k: 'reap', c, n, label: n > 1 ? '全部收成 ×' + n : '收成・' + c.name }; }
  if (!st.watered) { const n = patch(p).length; return { k: 'water', c, n, label: n > 1 ? '整片澆水 ×' + n : '澆水・' + c.name }; } if (!st.fertilized && !st.first && TL.has('fert_spirit') > 0) return { k: 'fert', c, label: '施肥・' + c.name }; return { k: 'grow', c, label: '看看' + c.name };
}
function act(id) {
  const p = plotById(id); if (!p) return null; const h = hint(p); XX.farm.sel = p.id;
  if (h.k === 'lock') { const q = canUsePlot(p); if (q.canBuy) return open({ plot: p.id }); toast(p.name + '：' + q.reason); return null; }
  if (h.k === 'reap') return harvestAll(p.zone); if (h.k === 'water') return h.n > 1 ? waterAll(patch(p)) : water(p.id); if (h.k === 'fert') return fertilize(p.id); if (h.k !== 'plant') return open({ plot: p.id });
  if (giftDue(p)) { SF.gift = 1; TL.give(h.c.seed, 4); saveState(); toast('沈嬸：「院裡的田空著可惜，這幾粒稻種拿去試試。」'); }
  if (h.n > 1) return plantMany(patch(p, h.c), h.c.id);
  if (!TL.has(h.c.seed)) { const r = buySeed(h.c.id, 1); if (!r.ok) return r; } return plant(p.id, h.c.id);
}

// ---- 賣作物：每種每個遊戲日前 buyLimit 個原價，之後六成，超過兩倍三成（第 11 節）----
const buyLimit = () => { const H = HM(); try { return H && H.store ? H.store.buyLimit() : 30; } catch (e) { return 30; } };
function price(id, base) { if (!CROPS[id]) return { price: base, k: 1, left: Infinity }; const n = day().sold[id] | 0, L = buyLimit(), k = n < L ? 1 : n < L * 2 ? .6 : .3; const bs = beastV({ home: 1 }, 'send'); return { price: Math.max(1, Math.round(base * k * (1 + bs))), k, left: n < L ? L - n : n < L * 2 ? L * 2 - n : Infinity }; }
function sold(id, n) { if (!CROPS[id]) return; const d = day(); d.sold[id] = (d.sold[id] | 0) + (n || 1); saveState(); }

// ---- 每秒一次 ----
function step(quiet) {
  syncHome(); const t = now(), A = XX.farm.auto; if (online() && sync) SF.srv = t; let n = 0, w = '', hm = 0; if (A) try { A.before(t); } catch (e) { XX.logErr('farm:auto', e); }      // 傀儡先補算離開的日子
  for (let i = 0; i < PLOTS.length; i++) { const p = PLOTS[i], st = cropOf(p); if (!st) continue; if (p.home && !st.watered && HM().isHome() && !(HM().place && HM().place.on)) autoWater(p); advance(p, st, t); if (st.p >= needOf(st) && !st.told) { st.told = 1; n++; w = p.home ? '院子裡' : ZONES[p.zone].name; hm |= p.home ? 1 : 2; XX.emit('farmRipe', { plotId: p.id, cropId: st.crop }); } }
  if (n) { if (hm & 1) HM().save(); if (hm & 2) saveState(); if (!quiet) toast(n > 1 ? '有 ' + n + ' 塊田熟了' : w + '的作物熟了'); XX.emit('farmChange'); } return n;
}
function advanceTimeForTest(sec) { const ms = Math.max(0, +sec || 0) * 1000; for (const p of PLOTS) { const st = cropOf(p); if (st) st.t -= ms; } step(true); saveState(); changed(); return true; }

// =====================================================================================================
// 5. 戶外的田：立體模型（77-nodes.js 畫）與互動點
// =====================================================================================================
const TEND = ['crop_rice', 'crop_veg', 'crop_wheat', 'mint', 'honeysuckle', 'tr_01', 'herb', 'tr_02', 'tr_06'];      // 田契搬走以後，許大娘與田七接手種的
function syncFigures() {
  if (INTS.old2) INTS.old2.off = !PLOTS.some(p => p.zone === 'outer' && SF.moved[p.id]);
  for (let i = 0; i < OUT_N; i++) { const p = PLOTS[i], f = FIGS[p.id]; if (!f) continue; if (SF.moved[p.id]) { const c = CROPS[TEND[(p.idx + (p.zone === 'outer' ? 3 : 0)) % TEND.length]]; f.unlocked = true; f.watered = !!(p.idx & 1); f.stage = (p.idx + dayN()) % 3 ? 3 : 2; f.crop = c.id; f.cropCol = elColRgb(c.el); if (INTS[p.id]) INTS[p.id].off = true; continue; } const st = cropOf(p), k = st ? st.p / needOf(st) : 0; f.unlocked = canUsePlot(p).ok; f.watered = !!(st && st.watered); f.stage = !st ? 0 : k >= 1 ? 3 : k >= .5 ? 2 : 1; f.crop = st ? st.crop : ''; f.cropCol = elColRgb(st ? CROPS[st.crop].el : 'wood'); }
}
function initPlots() {
  if (inited) return; const ES = XX.enemySys, pfx = XX.playerFx; if (!ES || !ES.figure || !Array.isArray(ES.figures)) return; inited = true;
  const fig = (p, o) => { const f = ES.figure(Object.assign({ T: { model: 'cropPlot', hover: 0, far: 72 }, x: p.x, y: safeY(p.x, p.z), z: p.z, yaw: 0, sc: 1, r: 1.1, h: 1, unlocked: false, elCol: elColRgb(p.el), watered: false, stage: 0, cropCol: [.45, .88, .48] }, o)); ES.figures.push(f); return f; };
  if (XX.fields) return;      // 鎮上、宗門的零散田地都撤了（05-fields-early.js），只剩洞府的田
  for (let i = 0; i < OUT_N; i++) { const p = PLOTS[i]; FIGS[p.id] = fig(p); if (pfx && pfx.addInteractable) pfx.addInteractable(INTS[p.id] = { id: 'farm_' + p.id, x: p.x, y: safeY(p.x, p.z), z: p.z, r: 2.3, off: false, label: () => hint(p).label, onInteract: () => act(p.id) }); }
  // 搬走的四塊：許大娘家自己種著，只是景物
  OLD.forEach((p, i) => { const c = ['crop_veg', 'crop_wheat', 'crop_rice', 'mint'][i]; fig(p, { unlocked: true, stage: 2 + (i & 1), crop: c, watered: i > 1, cropCol: elColRgb(CROPS[c].el) }); });
  if (pfx && pfx.addInteractable) pfx.addInteractable({ id: 'farm_old', x: -58.2, y: safeY(-58.2, -323), z: -323, r: 3.4, prio: -2, label: '看看園圃', onInteract: () => toast(PLOTS.some(p => p.zone === 'town' && SF.moved[p.id]) ? '鎮西園圃如今都歸許大娘照看，長得比誰家都好。你的田契落在自家院子裡。' : '裡頭四塊是許大娘家的菜地。你的田在自家院子裡。') });
  if (pfx && pfx.addInteractable) pfx.addInteractable(INTS.old2 = { id: 'farm_old2', x: 34.2, y: safeY(34.2, -18.4), z: -18.4, r: 4.2, prio: -2, off: true, label: '看看藥圃', onInteract: () => toast('外門藥圃由田七帶著師弟們照看，收成歸庶務堂。' + (PLOTS.some(p => p.zone === 'outer' && !SF.moved[p.id]) ? '插著你名字的那幾塊還是你的，院子騰得出地方就搬過去。' : '你那幾塊的田契，已經落在院子裡了。')) });
  syncFigures();
}

const open = o => XX.farm.ui ? XX.farm.ui.open(o) : false, close = () => XX.farm.ui ? XX.farm.ui.close() : true, toggle = () => XX.farm.ui && XX.farm.ui.isOpen() ? close() : open();
if (typeof XX.onReady === 'function') XX.onReady(() => { initPlots(); syncHome(true); syncFigures(); }, 'farmInit');
{ let t = 0; XX.reg('tick', function farmTick(dt, raw) { if ((t += raw || dt || 0) < 1) return; t = 0; if (XX.state !== 'play' && XX.state !== 'paused') return; if (SF.pend.length) deliver(); step(); syncFigures(); }); }
if (typeof XX.on === 'function') XX.on('saveModeChanged', () => { loadState(); syncHome(true); changed(); });

XX.farm = {
  plots: PLOTS, POW, CROPS, OUT_N, crops: CROPS, list: CROP_LIST, zones: ZONES, order: ZONE_ORDER, GRADE, cfg, sel: '',
  get state() { return SF; },
  canUsePlot, unlockPlot, buySeed, buyFert, plant, plantMany, emptyIn, canSow, dryIn, waterAll, saveState, changed, deliver, water,
  shown: () => ZONE_ORDER.filter(z => z === 'home' || PLOTS.some(p => p.zone === z && !SF.moved[p.id])), fertilize, progress, estimate, harvest, harvestAll, ripe, ripeIn, hint, act, tend, pickSeed, onSite, gardenSite, remote, atHome, posOf, plotById, cropOf, season, price, sold, buyLimit, dayHarvests: () => day().h, seedBack: p => seedBack(p, {}),
  fmt: fmtSec, elLabel, elColor, elRgb: elColRgb, rel: relOf, isRipe, stageOf, needOf, now, step, sync: () => syncHome(true), rateOf: rateNow,
  auto: null, advance, reap: puppetReap, sowFor: puppetSow, mostOf, seedN: c => TL.has(c.seed) | 0,
  advanceTimeForTest, open, close, toggle, load: () => { loadState(); syncHome(true); },
  reloadForTest: () => { loadState(); changed(); return SF; },
  resetForTest: () => { SF = DEF_STATE(); const H = HM(); if (H && H.state) { const f = H.state().field; for (const k in f) clearCrop(f[k]); H.save(); } saveState(); changed(); return SF; }
};
