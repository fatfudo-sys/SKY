// 99-rt-beast-1-core.js — 靈獸的日子（一）：名冊、存檔、等級與心情、餵食、洞府工作、隨行加成、靈契傳承，青州六獸也歸這裡管。
//   靈獸的身體在 99-rs-beast-*.js（XX.beasts）；獸欄 2-pen、家裡的走動 3-home、野外足跡與隨行 4-wild、靈獸冊 5-book。說明：docs/modules/beast-life.md
//   一種靈獸只會有一隻。存檔在 XX.home.state().beasts：{ u 編號, k 種類, n 小名, lv, x 飽食點, m 心情, mt 心情記到幾時, h 住在家裡, w 在工作, as 麒麟學的工作, old 舊約, look 靈變樣子, t 天賦, p [哪天, 摸了幾次] }
//   XX.home.beast：KIND JOB list get(u) of(種類) add(種類) cap() cat() comp setComp(u) setWork(u, 開) setHome(u, 開) val(工作) feed(u, 物品, 幾份) pet(u) mood(b) stage(b) teach(師, 徒, 妖核) mods() gatherK()
(() => {
'use strict';
const XX = window.XX, H = XX && XX.home, C = XX && XX.combat; if (!H || !H.panel || !C) return;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TL = () => XX.townLife, say = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } }, rnd = Math.random, r1 = v => Math.round(v * 10) / 10, isO = v => !!v && typeof v === 'object' && !Array.isArray(v);
for (const e of ['beastGain', 'beastLevel', 'beastChange', 'beastFed', 'beastPet', 'beastFound', 'beastTrail', 'beastComp']) if (Array.isArray(XX.EVENTS) && XX.EVENTS.indexOf(e) < 0) XX.EVENTS.push(e);

// ---- 工作：v 是一隻的份量；麒麟學別人的只有八成；心情 80 以上多一成 ------------------------------------------------------------------------------------------------
const pc = v => '+' + r1(v * 100) + '%';
const JOB = {
  weed: { name: '拔草', v: .03, text: v => '種子回收 ' + pc(v), act: '田埂上的雜草一根不留' },
  water: { name: '澆水', v: 6, n: 1, text: v => '照看 ' + v + ' 塊田的水', act: '哪塊田乾了就去哪塊' },
  fert: { name: '拱土施肥', v: 4, n: 1, text: v => '照看 ' + v + ' 塊田的肥，花肥只用一半', act: '鼻子一拱，土就鬆了' },
  cook: { name: '看灶火', v: 2, n: 1, text: v => '灶房一次多做 ' + v + ' 份', act: '火候交給牠，鍋鏟交給你' },
  peck: { name: '啄蟲', v: .10, text: v => pc(v).slice(1) + '機率多收 1 份', act: '田裡的蟲一隻都跑不掉' },
  herb: { name: '尋草', v: 3, text: () => '每個遊戲日銜回 2–4 株野草藥', act: '天亮前牠已經從後山回來' },
  send: { name: '送貨', v: .10, text: v => '作物賣價與訂單報酬 ' + pc(v), act: '翅膀一振，就到鎮上了' },
  lamp: { name: '點燈', v: .05, text: v => '入夜後作物生長 ' + pc(v), act: '一盞一盞，照著夜裡長大的苗' },
  calm: { name: '伴靜', v: .05, text: v => '靜室打坐修為 ' + pc(v), act: '牠一叫，心裡就靜了' },
  ore: { name: '敲礦', v: 1.5, text: () => '每個遊戲日敲出 1–2 塊烏金玄鐵錠', act: '後頭那塊山壁都快被牠敲平了' },
  dan: { name: '守爐', v: 1, text: v => '丹房成丹率 +' + r1(v) + '%', act: '爐火一偏，牠先皺眉' },
  rain: { name: '布水', v: 12, n: 1, job: 'water', text: v => '照看 ' + v + ' 塊田的水', act: '慢慢走，慢慢下雨' },
  canal: { name: '引靈渠', v: .01, text: v => '院裡作物生長 ' + pc(v * seg()), act: '水脈跟著牠的尾巴走' }
};
const seg = () => H.canalN ? H.canalN() : 2;      // 靈渠接了幾段；還沒挖渠之前，潤土算兩段

// ---- 十四種靈獸（HOME_PLAN 第 7 節）------------------------------------------------------------------------------------------------------------------------
const KIND = Object.create(null), K = (id, name, el, job, mods, fav, nick, from, where, lore, o) => { KIND[id] = Object.assign({ id, name, el, job, mods, fav, nick, from, where, lore }, o); };
K('beast_cloud_hare', '雲絨兔', '木', 'weed', { gather: 5 }, ['crop_veg', 'mint'], ['團絮', '棉棉', '小滿', '豆花'], '沈嬸的菜園', '自己收過三次成以後，到鎮上沈嬸的屋前走走', '一團會跳的雲。膽子小，鼻子靈，沈嬸菜園裡少掉的那幾棵青菜，都是牠替你「試吃」的。');
K('beast_dew_frog', '露背蛙', '水', 'water', { mpRegen: 5 }, ['spiritFish', 'mint'], ['滴答', '小露', '荷包', '咕咚'], '碧玉湖', '天剛亮的時候，在碧玉湖邊走走或採集', '背上永遠頂著一汪露水，蹲在荷葉上一動不動。你以為牠在想事情，其實牠在等你先開口。');
K('beast_loam_pig', '夯土豚', '土', 'fert', { pdef: 3 }, ['crop_yam', 'crop_rice'], ['墩墩', '阿夯', '泥丸', '大福'], '青冥林', '在青冥林一帶採集或打退妖物', '青冥林的土，有一半是牠翻過的。走路咚咚響，吃飯也咚咚響。');
K('beast_coal_tanuki', '炭尾貍', '火', 'cook', { spellAtk: 4 }, ['crop_firefruit', 'crop_yam'], ['炭炭', '煨芋', '小灶', '阿煙'], '落霞楓谷', '在落霞楓谷採集或打退妖物', '尾巴尖像一塊沒燒完的炭。哪裡有灶哪裡就有牠，牠說牠是路過。');
K('beast_bronze_duck', '銅喙鴨', '金', 'peck', { critDmg: 4 }, ['crop_wheat', 'crop_rice'], ['銅板', '呱呱', '扁扁', '噹噹'], '鎮上水渠', '在煙雨鎮的水邊多走走', '嘴像兩片銅鈸，啄什麼都噹噹響。牠認為整條水渠都是牠的，鎮上的人都沒有異議。');
K('beast_bell_deer', '鈴角鹿', '木', 'herb', { move: 4 }, ['herb', 'tr_01'], ['鈴鈴', '見月', '小枝', '空山'], '後山', '陪孟採薇走過〈採藥路〉以後，在後山採集', '角上結著兩顆不會響的鈴，只有牠高興的時候才會響。孟採薇說，後山的藥草牠比她熟。');
K('beast_cloud_crane', '寄雲鶴', '金', 'send', { dodge: 2 }, ['spiritFish', 'crop_wheat'], ['雲箋', '小雁', '寄寄', '長風'], '寒潭', '在寒潭邊採集或打退妖物', '腿長，路也記得長。託牠帶的信，從來沒有寄錯過人。');
K('beast_wick_moth', '燈心蛾', '火', 'lamp', { spellAtk: 3 }, ['honeysuckle', 'crop_peach'], ['燈花', '小蕊', '螢窗', '不睡'], '劍冢古道', '入夜以後，在劍冢古道採集或打退妖物', '翅膀上有一點燭火，風吹不滅。劍冢的夜路上，牠替很多人照過最後一段。', { night: 1 });
K('beast_qingluan', '青鸞幼雛', '木', 'calm', { mpRegen: 15 }, ['crop_peach', 'tr_05'], ['青青', '栖梧', '小翎', '初啼'], '萬年古木靈森', '帶著御獸靈符，在萬年古木靈森採集或打退妖物', '還不會飛，先學會了昂頭。', { q: 'qz_forest' });
K('beast_rock_ape', '玄鐵礦猿', '土', 'ore', { pdef: 5 }, ['crop_yam', 'tr_18'], ['阿鐵', '石頭', '敲敲', '山錘'], '黑風礦洞', '帶著御獸靈符，在黑風礦洞採集或打退妖物', '拳頭比腦袋大，心比拳頭軟。', { q: 'qz_mine', extra: '青州靈石礦產出 +25%' });
K('beast_flame_fox', '赤炎火狐', '火', 'dan', { spellAtk: 12 }, ['crop_firefruit', 'tr_12'], ['赤練', '小焰', '緋緋', '晚霞'], '丹霞赤焰山', '帶著御獸靈符，在丹霞赤焰山採集或打退妖物', '脾氣像火，尾巴也像火。只有丹爐前面，牠能安安靜靜坐上一整天。', { q: 'qz_danxia' });
K('beast_jade_turtle', '玄水靈龜', '水', 'rain', { hp: 10 }, ['crop_veg', 'tr_11'], ['慢慢', '玄玄', '老實', '壽山'], '鏡月靈湖', '帶著御獸靈符，在鏡月靈湖採集或打退妖物', '走得慢，是因為背上馱著一小片湖。', { q: 'qz_lake' });
K('beast_tide_jiao', '歸墟潮蛟', '水雷', 'canal', { critDmg: 15 }, ['spiritFish', 'tr_11'], ['小潮', '歸歸', '浪頭', '阿滄'], '東海潮汐靈眼', '帶著御獸靈符，在東海潮汐靈眼採集或打退妖物', '離了海，牠就把院子裡的水當成海。', { q: 'qz_east_sea' });
K('beast_thunder_qilin', '紫霄幼麟', '雷金', 'any', { physAtk: 5, spellAtk: 5, hp: 5 }, ['tr_10', 'crop_peach'], ['小雷', '轟轟', '紫紫', '噼啪'], '百獸幽林谷、紫雲主脈', '帶著御獸靈符，在百獸幽林谷或紫雲主脈採集或打退妖物', '打噴嚏會打雷。什麼都想學，什麼都學得八成像。', { q: ['qz_beast_valley', 'qz_ziyun'] });
const IDS = Object.keys(KIND), OLD6 = IDS.filter(k => KIND[k].q);
const MN = { gather: '採集經驗', mpRegen: '內力回復', hpRegen: '氣血回復', pdef: '外功防禦', def: '雙防', spellAtk: '術法攻擊', physAtk: '外功攻擊', hp: '氣血上限', mp: '內力上限', critDmg: '暴擊傷害', crit: '暴擊', dodge: '閃避', move: '移動速度', atkSpd: '攻速', lifesteal: '吸血', pen: '破防', dmg: '增傷', dmgMelee: '近戰增傷', dmgSpell: '術法增傷', dmgSword: '劍招增傷', dmgMartial: '武道增傷', dmgDot: '持續傷害', statusRes: '異常抗性', statusChance: '異常機率', dr: '減傷', cdr: '冷卻縮減', exp: '修為' }, FLAT = { critDmg: 1, dodge: 1 };
const modText = o => Object.keys(o).map(k => (MN[k] || k) + ' +' + r1(o[k]) + (FLAT[k] ? '' : '%')).join('、');

// ---- 食物 -----------------------------------------------------------------------------------------------------------------------------------------------------
const CROP_PT = [0, 5, 15, 35, 60], EXTRA = { ration: 3, it_40: 120, spiritFish: 5 }, CORE_PT = [100, 250, 600, 1500], NEED = lv => 20 * lv;
const foodPt = id => EXTRA[id] || (XX.farm && XX.farm.CROPS[id] ? CROP_PT[XX.farm.CROPS[id].tier] || 5 : 0);

// ---- 存檔 -----------------------------------------------------------------------------------------------------------------------------------------------------
const B = H.beast = { KIND, IDS, OLD6, JOB, MN, modText, foodPt, NEED, CORE_PT, MAX: 20 };
const data = B.data = () => { const d = H.data('beast'); if (!isO(d.pity)) d.pity = {}; if (!Array.isArray(d.met)) d.met = []; if (d.auto == null) d.auto = 1; return d; }, dayN = () => XX.day ? XX.day.n | 0 : 0, W2 = () => XX.ch2World;
let seen = null, busy = 0;
// 讀到新的存檔先修一遍：認不得的留著不刪（bad），重複的留第一隻，超出住處的寄養
function sync() {
  const s = H.state(); if (s.beasts === seen && !busy) return s.beasts; if (busy) return s.beasts; busy = 1; seen = s.beasts; const d = data(), used = new Set(), us = new Set(); let top = 1, fix = 0; if (!Array.isArray(d.bad)) d.bad = [];
  const L = s.beasts.concat(d.bad.splice(0)).filter(b => { if (!isO(b) || typeof b.k !== 'string') { fix++; return false; } if (!KIND[b.k]) { d.bad.push(b); return false; } if (used.has(b.k)) { fix++; return false; } used.add(b.k); return true; });
  for (const b of L) { const q = KIND[b.k]; b.u = b.u | 0; if (b.u < 1 || us.has(b.u)) b.u = 0; else { us.add(b.u); top = Math.max(top, b.u + 1); } b.lv = clamp(Math.round(+b.lv) || 1, 1, 20); b.x = clamp(+b.x || 0, 0, 1e5); b.m = clamp(b.m == null || !isFinite(b.m) ? 60 : +b.m, 0, 100); b.mt = +b.mt || Date.now(); b.n = typeof b.n === 'string' && b.n ? b.n.slice(0, 8) : q.nick[0]; b.t = Array.isArray(b.t) ? b.t.filter(t => Array.isArray(t) && MN[t[0]] && isFinite(t[1])).slice(0, 2) : []; b.look = b.look === 'b' ? 'b' : 'a'; if (!Array.isArray(b.p)) b.p = [0, 0]; b.h = b.h ? 1 : 0; b.w = b.w ? 1 : 0; if (b.as && !JOB[b.as]) b.as = ''; }
  for (const b of L) if (!b.u) b.u = top++; d.nu = Math.max(d.nu | 0, top); if (!L.some(b => b.u === d.c)) d.c = 0;
  s.beasts = seen = L; busy = 0;
  // 青州舊約：第一次開這個版本的時候已經有的，一次搬過來，加成直接算滿
  const w = W2() && W2().state; if (w && Array.isArray(w.beasts)) { const first = !d.imp; for (const k of w.beasts) if (KIND[k] && !L.some(b => b.k === k)) add(k, { old: first ? 1 : 0, lv: first ? 10 : 1, quiet: 1 }); if (first) { d.imp = 1; const a = L.find(b => b.k === w.activeBeast); if (a) { d.c = a.u; a.w = 0; } fix++; } }
  fit(); if (fix) H.save(); twin(); return seen;
}
// ch2 那邊的舊欄位跟著這裡走（礦洞 +25%、任務會讀）
function twin() { const w = W2() && W2().state; if (!w || !Array.isArray(w.beasts)) return; let ch = 0; const c = comp(), a = c && KIND[c.k].q ? c.k : null; for (const b of seen || []) if (KIND[b.k].q && w.beasts.indexOf(b.k) < 0) { w.beasts.push(b.k); ch = 1; } if (w.activeBeast !== a) { w.activeBeast = a; ch = 1; } if (ch) try { W2().save(); } catch (e) { /* ch2 */ } }
const list = () => sync(), get = u => list().find(b => b.u === u) || null, of = k => list().find(b => b.k === k) || null, comp = () => { const d = data(), L = seen || sync(); return d.c && L.find(b => b.u === d.c) || null; };
Object.defineProperty(B, 'list', { get: list }); Object.defineProperty(B, 'comp', { get: () => { list(); return comp(); } }); B.get = get; B.of = of;
const save = () => { H.save(); XX.emit('beastChange'); }, calc = () => { try { C.recalc(); } catch (e) { /* boot */ } };
B.cap = () => [1, 2, 4, 7, 10][clamp(H.level('pen'), 0, 4)]; B.homeN = () => list().filter(b => b.h).length; B.workN = () => list().filter(b => b.w).length; B.workMax = () => [1, 2, 3, 5, 6][H.tier().no];
function fit() { const c = B.capRaw(); let n = 0, w = 0, m = [1, 2, 3, 5, 6][H.tier().no]; const d = data(); for (const b of seen) { if (b.h && ++n > c) b.h = 0; if (b.w && (!b.h || b.u === d.c || ++w > m)) b.w = 0; } }
B.capRaw = () => [1, 2, 4, 7, 10][clamp(H.state().fac.pen | 0, 0, 4)];
function add(k, o) {
  o = o || {}; const q = KIND[k]; if (!q) return null; const L = seen || sync(); let b = L.find(e => e.k === k); if (b) return b; const d = data(), n = L.filter(e => e.h).length;
  b = { u: d.nu = Math.max(1, d.nu | 0), k, n: q.nick[0], lv: o.lv || 1, x: 0, m: 60, mt: Date.now(), h: n < B.capRaw() ? 1 : 0, w: 0, look: 'a', t: [], p: [0, 0], got: dayN() }; d.nu++; if (o.old) b.old = 1; L.push(b); H.state().beasts = seen = L; if (d.met.indexOf(k) < 0) d.met.push(k); H.save(); if (!o.quiet) { twin(); XX.emit('beastGain', b); XX.emit('beastChange'); } return b;
}
B.add = add; B.save = save;
XX.on('saveModeChanged', () => { seen = null; });

// ---- 模樣、心情 ---------------------------------------------------------------------------------------------------------------------------------------------------
B.stage = b => b.lv >= 20 ? 'spirit' : b.lv >= 10 ? 'grown' : 'young'; B.stageName = b => ({ young: '幼獸', grown: '成獸', spirit: '靈變' })[B.stage(b)];
// 心情慢慢走向 50 上下：住得寬敞、家裡靈韻足，那個「平常」就高一點；不會因為沒人理就掉下去
B.calmMood = () => { const h = B.homeN(), c = B.cap(); let a = 0; try { const q = H.stat(); a = clamp((q.aura || 0) / Math.max(1, H.tier().full), 0, 1); } catch (e) { /* 佈置還沒載入 */ } return Math.round(50 + (h <= c * .75 ? 6 : 0) + 14 * a); };
B.mood = b => { const t = Date.now(), dt = (t - b.mt) / 6e4; if (dt < 1) return b.m; const g = B.calmMood(), k = dt / 3; b.m = b.m > g ? Math.max(g, b.m - k) : Math.min(g, b.m + k); b.mt = t; return b.m; };
B.moodName = m => m >= 80 ? '開心' : m >= 60 ? '自在' : m >= 40 ? '安穩' : '想你了';
const cheer = (b, n) => { B.mood(b); const a = b.m; b.m = clamp(b.m + n, 0, 100); if (a < 80 !== b.m < 80 && b.w) calc(); };
B.pet = function (u) { const b = get(u); if (!b) return null; if (b.p[0] !== dayN()) b.p = [dayN(), 0]; const up = b.p[1] < 3; b.p[1]++; if (up) { cheer(b, 8); H.save(); } XX.emit('beastPet', b, up); return { up, m: b.m }; };

// ---- 餵食與長大 -----------------------------------------------------------------------------------------------------------------------------------------------------
B.like = (b, id) => KIND[b.k].fav.indexOf(id) >= 0; B.pt = (b, id) => Math.round(foodPt(id) * (B.like(b, id) ? 1.5 : 1));
B.foods = () => { const R = [], put = id => { const n = H.have(id); if (n > 0) R.push({ id, n, pt: foodPt(id) }); }; for (const c of XX.farm ? XX.farm.list : []) put(c.id || c); for (const id in EXTRA) put(id); return R; };
B.left = b => { let n = -b.x; for (let l = b.lv; l < 20; l++) n += NEED(l); return Math.max(0, n); };      // 到二十級還差幾點
function grow(b, pts) { const l0 = b.lv, s0 = B.stage(b); if (b.lv < 20) { b.x += pts; while (b.lv < 20 && b.x >= NEED(b.lv)) { b.x -= NEED(b.lv); b.lv++; } if (b.lv >= 20) b.x = 0; } if (b.lv > l0) { calc(); const s = B.stage(b); XX.emit('beastLevel', b, l0, s !== s0 ? s : ''); } return b.lv - l0; }
B.feed = function (u, id, n) { const b = get(u), pt = b ? B.pt(b, id) : 0; n = Math.min(n | 0 || 1, H.have(id)); if (!b || !pt || n < 1) return { ok: false, why: '手邊沒有這樣吃的' }; if (b.lv < 20) n = Math.min(n, Math.max(1, Math.ceil(B.left(b) / pt))); const p = H.pay({ [id]: n }); if (!p.ok) return p; cheer(b, B.like(b, id) ? 12 : 6); const up = grow(b, pt * n); save(); XX.emit('beastFed', b, id, n); return { ok: true, n, pt: pt * n, up }; };
B.feedCore = function (u, cid) { const b = get(u), Y = XX.yaohe, L = Y ? Y.state.list : [], i = L.findIndex(c => c.id === cid); if (!b || i < 0) return { ok: false, why: '沒有這顆妖核' }; const c = L.splice(i, 1)[0]; XX.save.set('yaohe', Y.state); cheer(b, 12); const pt = CORE_PT[c.tier] || 100, up = grow(b, pt); save(); XX.emit('beastFed', b, 'core', 1); return { ok: true, pt, up }; };
// 食槽：每個遊戲日，每隻從庫房裡挑一份最便宜的吃（每樣留五份）；沒有也沒關係
function trough() { const d = data(); if (!d.auto) return 0; let n = 0; for (const b of list()) { if (!b.h) continue; const g = H.state().store.goods, L = Object.keys(g).filter(id => g[id] > 5 && foodPt(id) > 0 && foodPt(id) <= 15).sort((a, c) => (B.like(b, c) - B.like(b, a)) || foodPt(a) - foodPt(c)); if (!L.length) continue; if (!H.store.take(L[0], 1, 1)) continue; cheer(b, 4); grow(b, B.pt(b, L[0])); n++; } return n; }

// ---- 工作 ------------------------------------------------------------------------------------------------------------------------------------------------------------
B.jobOf = b => { const j = KIND[b.k].job; return j === 'any' ? b.as || 'weed' : j; };
B.share = b => (KIND[b.k].job === 'any' ? .8 : 1) * (B.mood(b) >= 80 ? 1.1 : 1);
const amount = (j, k) => { const v = JOB[j].v * k; return JOB[j].n ? Math.max(1, Math.round(v)) : v; };
B.jobText = b => { const j = B.jobOf(b); return JOB[j].text(amount(j, B.share(b))); };
B.val = j => { let v = 0; for (const b of list()) if (b.w) { const q = B.jobOf(b); if ((JOB[q].job || q) === j) v += amount(q, B.share(b)); } return v; };
B.setWork = function (u, on) { const b = get(u); if (!b) return { ok: false }; if (on) { if (!b.h) return { ok: false, why: '先把牠接回家裡' }; if (!b.w && B.workN() >= B.workMax()) return { ok: false, why: '這座洞府最多請 ' + B.workMax() + ' 隻幫忙' }; if (data().c === b.u) data().c = 0; b.w = 1; } else b.w = 0; twin(); save(); calc(); return { ok: true }; };
B.setJob = (u, j) => { const b = get(u); if (!b || KIND[b.k].job !== 'any' || !JOB[j]) return false; b.as = j; save(); calc(); return true; };
B.setComp = function (u) { const d = data(), b = u ? get(u) : null; if (b) b.w = 0; d.c = b ? b.u : 0; twin(); save(); calc(); XX.emit('beastComp', b); return true; };
B.setHome = function (u, on) { const b = get(u); if (!b) return { ok: false }; if (on && !b.h && B.homeN() >= B.cap()) return { ok: false, why: '家裡住滿了：最多 ' + B.cap() + ' 隻' }; b.h = on ? 1 : 0; if (!on) b.w = 0; save(); calc(); return { ok: true }; };
XX.on('homeFacility', id => { if (id !== 'pen') return; list(); let n = B.homeN(); for (const b of seen) if (!b.h && n < B.cap()) { b.h = 1; n++; } save(); });      // 獸欄大了，寄養的自己回來

// 工作怎麼進到各處：灶房、丹房、靜室、田、賣價（種子與多收一份在 95-farming.js 裡問 val）
{ const K_ = H.cook, f = K_ && K_.batch; if (f) K_.batch = () => f() + B.val('cook'); const m = H.medPlus; if (m) H.medPlus = () => m() * (1 + (H.onCalm() ? B.val('calm') : 0)); const g = H.cropMul; if (g) H.cropMul = p => g(p) * (1 + (XX.day && XX.day.isNight() ? B.val('lamp') : 0) + B.val('canal') * seg()); const v = H.danVenue; if (v) H.danVenue = () => { const q = v(); if (q) q.fire = r1(q.fire + B.val('dan')); return q; }; }
// 田：離獸欄最近的幾塊。plots('water') → 這幾塊歸牠們照看
B.plots = function (job) { const n = B.val(job), F = XX.farm; if (!n || !F) return []; const w = H.find && H.isHome() && (H.find('pen_home')[0] || H.find('well_farm')[0]), x = w ? w.x : 0, z = w ? w.z : 0; const e = p => F.cropOf(p) ? 0 : 1e3;      // 種著東西的田先照看
  return F.plots.filter(p => p.home).sort((a, b) => e(a) - e(b) + Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, n); };
const needs = { water: p => { const s = XX.farm.cropOf(p); return !!s && !s.watered && !XX.farm.isRipe(p); }, fert: p => { const s = XX.farm.cropOf(p); return !!s && !s.fertilized && !s.first && !XX.farm.isRipe(p) && (data().half > 0 || H.have('fert_spirit') > 0); } };
B.todo = job => B.plots(job).filter(needs[job]);
B.tend = function (job, p) { if (!needs[job](p)) return false; const d = data(); if (job === 'fert') { if (d.half > 0) d.half = 0; else { if (!H.pay({ fert_spirit: 1 }).ok) return false; d.half = 1; } } return XX.farm.tend(p, job); };
B.finish = () => { for (const j of ['water', 'fert']) for (const p of B.todo(j)) B.tend(j, p); };      // 主人出門，剩下的牠們自己做完

// ---- 每個遊戲日：食槽、帶回來的東西；久沒回來最多算三天 --------------------------------------------------------------------------------------------------------------------
const nm = id => (TL().items[id] || {}).name || id, stash = (id, n, R, s) => { const k = H.store.add(id, n, 1, s ? { [s]: n } : null); if (k < n) TL().give(id, n - k, s); R[id] = (R[id] | 0) + n; };
const pickStar = b => (XX.stars ? XX.stars.drop({ elite: b.lv >= 12 }) : 0);      // 十二級以上的靈獸，帶回來的常有星
B.dayTick = function () {
  const d = data(), t = dayN(); list(); if (d.day == null) { d.day = t; return; } const n = clamp(t - d.day, 0, 3); if (t !== d.day) d.day = t; if (!n) return; const R = {}; let ate = 0;
  for (let i = 0; i < n; i++) { ate += trough(); for (const b of seen) if (b.w) { const j = B.jobOf(b), k = B.share(b); if (j === 'herb') { let c = 2 + (rnd() * 3 | 0); if (rnd() > k) c--; else if (rnd() < k - 1) c++; for (let q = 0; q < c; q++) stash(rnd() < .06 ? 'tr_02' : ['herb', 'mint', 'honeysuckle', 'tr_01'][rnd() * 4 | 0], 1, R, pickStar(b)); } if (j === 'ore') { let c = 1 + (rnd() < .5 ? 1 : 0); if (rnd() > k) c = Math.max(0, c - 1); if (c) stash('tr_18', c, R, pickStar(b)); } } }
  if (Object.keys(R).length) { d.found = Object.assign(d.found || {}, {}); for (const k in R) d.found[k] = (d.found[k] | 0) + R[k]; } H.save(); XX.emit('beastFound', R, ate); if (H.isHome()) B.tell();
};
B.tell = () => { const d = data(), R = d.found; if (!R || !Object.keys(R).length) return; say('靈獸帶回來的，收進庫房了：' + Object.keys(R).map(k => nm(k) + ' ×' + R[k]).join('、')); d.found = {}; H.save(); };
XX.on('newDay', () => { if (XX.state !== 'title') B.dayTick(); });

// ---- 靈契傳承（地階起，獸欄三級）：二十級的教別人一條，花一顆妖核；兩隻都留下 -------------------------------------------------------------------------------------------------------
B.innates = c => XX.yaohe && XX.yaohe.innates ? XX.yaohe.innates(c).map(l => [l[0], r1(l[1] / 2), l[2]]) : [];
B.canTeach = function (u) { if (H.level('pen') < 3) return { ok: false, lock: 1, why: '地階洞府、獸欄三級才能結傳承靈契' }; const b = get(u); if (!b) return { ok: false }; if (!list().some(q => q !== b && q.lv >= 20)) return { ok: false, why: '要有另一隻二十級的靈獸來教' }; if (b.t.length >= 2) return { ok: false, why: '牠已經學滿兩條天賦' }; return { ok: true }; };
B.teach = function (from, to, cid, i) { const a = get(from), b = get(to), q = B.canTeach(to), Y = XX.yaohe; if (!q.ok) return q; if (!a || a === b || a.lv < 20) return { ok: false, why: '教的那隻要滿二十級' }; const L = Y.state.list, k = L.findIndex(c => c.id === cid); if (k < 0) return { ok: false, why: '沒有這顆妖核' }; const t = B.innates(L[k])[i | 0]; if (!t) return { ok: false, why: '這顆妖核裡沒有本命天賦' }; if (b.t.some(e => e[2] === t[2])) return { ok: false, why: '這一條牠已經會了' }; L.splice(k, 1); XX.save.set('yaohe', Y.state); b.t.push(t); cheer(a, 10); cheer(b, 15); save(); calc(); return { ok: true, t }; };

// ---- 隨行加成：一級六成，二十級全滿；舊約直接全滿 ----------------------------------------------------------------------------------------------------------------------------------------
B.k = b => b.old ? 1 : .6 + .4 * (b.lv - 1) / 19;
B.modsOf = (b, full) => { const q = KIND[b.k], k = full ? 1 : B.k(b), o = {}; for (const m in q.mods) o[m] = r1(q.mods[m] * k); return o; };
B.compText = (b, full) => modText(B.modsOf(b, full)) + (KIND[b.k].night ? '（入夜加倍）' : '') + (KIND[b.k].extra ? '、' + KIND[b.k].extra : '');
B.mods = function () { const b = comp(); if (!b) return null; const o = B.modsOf(b); if (KIND[b.k].night && XX.day && XX.day.isNight()) for (const m in o) o[m] *= 2; delete o.gather; for (const t of b.t) o[t[0]] = (o[t[0]] || 0) + t[1]; return o; };
B.gatherK = () => { const b = comp(); return b && KIND[b.k].mods.gather ? 1 + B.modsOf(b).gather / 100 : 1; };
let up = 0; C.modSources.push(function homeBeastMods() { return up ? B.mods() : null; }); XX.on('nightChange', () => { const b = up && comp(); if (b && KIND[b.k].night) calc(); });
(XX.statSources = XX.statSources || []).push(() => { const b = up && comp(); return b ? { src: '隨行靈獸', name: b.n + '・' + KIND[b.k].name + ' ' + b.lv + ' 級', text: B.compText(b) + (b.t.length ? '；' + b.t.map(t => t[2] + ' ' + modText({ [t[0]]: t[1] })).join('、') : '') } : null; });
XX.statSources.push(() => { const L = up ? list().filter(b => b.w) : []; return L.length ? { src: '洞府靈獸', name: L.map(b => b.n).join('、'), text: L.map(b => JOB[B.jobOf(b)].name + '：' + B.jobText(b)).join('；') } : null; });
XX.onReady(() => { up = 1; list(); calc(); }, 'home:beast');
})();
