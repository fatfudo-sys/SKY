// 99-saga-1-engine.js — 青州長篇任務引擎（第二章《下山任務》、第三章《青州風雲》、第四章《千梯問道》的主線與支線共用）
//   資料在 99-saga-3-ch2.js（第二章主線）、99-saga-4-ch3.js（第三章主線）、99-saga-5-side.js（支線）；宗門建築在 99-saga-2-build.js。
//   一條任務 = { id, name, main|side, ch, need, pre, giver, offer, steps:[…], rw, mate, lv }；一步 = 下列其一：
//     talk 交談（可多頁、可抉擇）・look 勘查・kill 據點討伐・gather 採集・wave 守禦（可有守護對象）・boss 首領・duel 對決・escort 護送・
//     chase 追逐・fly 御劍穿環・seq 依序點陣・hold 守心引氣・quiz 論道／火候・hand 交付物品・realm 境界・go 抵達・ext 由別的檔登記的步驟（XX.saga.kind，見 docs/modules/wei.md）
//   {T} = 童伴的名字（可寫在人名、同行與任何文字裡），{T他} = 他／她。
//   人物：'名字' = 既有人物（宗門、青州城、坊市、各派駐地）；'名字@地點' = 只在這一步出現；'名字@mate' = 同行的同門。
//   進度存在 ch2World.state.flags.saga（隨 ch2 存檔，雲端存檔一併同步）。
//   API XX.saga { dsl, chapters, sides, state, accept, abandon, track, open(journal), talkTo, act, skipFight, target, line … }
const XX = window.XX; if (!XX || !XX.game) return;
const W2 = XX.ch2World, QM = XX.qingming, QZ = XX.qingzhou, ES = XX.enemySys, TL = XX.townLife, C = XX.combat, PL = XX.player, P = S.player;
if (!W2 || !QM || !QZ || !ES || !TL) { XX.logErr('saga', new Error('qingzhou / qingming / enemySys / townLife missing — saga disabled')); return; }
const RL = XX.route && XX.route.life, W = XX.world;
const TAU = Math.PI * 2, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = Math.random, now = () => performance.now() / 1000;
const toast = m => { try { XX.ui.toast(tn(m)); } catch (e) { /* hud */ } };
const banner = (a, b) => { try { XX.ui.banner(a, b, 'gold'); } catch (e) { /* hud */ } };
const flt = (x, y, z, t, c) => { try { XX.ui.floatText(x, y, z, t, c || '#ffe7a6', .9); } catch (e) { /* hud */ } };
const RLM = () => (XX.realm && XX.realm.ready ? XX.realm : null);
const pP = () => { const r = RLM(); return r ? r.P() : Math.max(1, (PL.lv | 0) / 3); };
const gY = (x, z) => { let y = 0; try { y = hAt(x, z); } catch (e) { y = 0; } return isFinite(y) ? y : 0; };
const has = id => TL.has(id), iname = id => (TL.items[id] ? TL.items[id].name : id), stones = () => PL.stones | 0;
const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0; return h; };
const inLower = () => QM.inPlain(P.x, P.z) && P.y < QM.cloudY;
for (const ev of ['sagaStep', 'sagaDone', 'sagaChapter', 'sagaBond']) if (XX.EVENTS.indexOf(ev) < 0) XX.EVENTS.push(ev);

// =====================================================================================================
// 1. 地點：平原本地座標 [u, v]（北為 −v、西為 −u）；w = 仙山世界座標；r/o = 據點與偏移（右、前）
// =====================================================================================================
const PL_ = {
  // 青州城
  hongqiao: ['虹橋之頂', 0, 0], qiaoxia: ['虹橋下河灘', 9, 14.5], qiaotou_w: ['橋西茶攤', -16, 26], qiaotou_e: ['橋東貨棧', 26, 28], eastmarket: ['城外草市', -72, 28],
  eastgate: ['東門外', -112, 29], southgate: ['南門水竇', -206, 138], southroad: ['南門外官道', -200, 178], northgate: ['北門外', -268, -126], northwell: ['北門古井', -270, -64], westgate: ['西門外官道', -430, 30],
  mainst: ['大街', -210, 27], tavern: ['望虹樓前', -232, 26], yamen: ['州府門前', -284, 28], pagoda: ['相國寺塔院', -308, -42], temple: ['城隍廟前', -293, -28], alley_n: ['北巷', -330, -56], alley_s: ['甜水巷', -330, 96], sweetwell: ['甜水井', -332.4, 92.4],
  alley_e: ['東城牆根', -164, -46], nanshi: ['南市', -262, 74], drill: ['校場', -170, 98], biaoju: ['鏢局門前', -330, 18], smithy: ['鐵鋪後院', -240, 82], clinic: ['杏林堂前', -266, 58],
  // 河岸與東郊
  dock: ['汴河碼頭', 55, 15], willow: ['柳堤', 92, 15], northbank: ['北岸小徑', 10, -92], upstream: ['汴河上游', 432, -20],
  farm1: ['田家莊', 292, 42], farm2: ['南坡農舍', 246, 48], farm3: ['東頭磨坊', 352, 36], farm4: ['北岸桑園', 270, -46], farm5: ['馬家屯', 216, -50], farm6: ['李渡', 190, 52], farm7: ['山腳獵戶', 394, -68], farm8: ['竹籬人家', 230, 80],
  field1: ['旱裂的麥田', 330, 40], field2: ['北岸稻田', 236, -30], fieldwell: ['田中古井', 305.4, 40.6],
  // 鏡湖、灌木林
  lake_pier: ['湖心棧橋', 94, 158], lake_pav: ['望月亭', 118, 150], lake_south: ['鏡湖南岸', 104, 272], lake_west: ['蘆葦蕩', 22, 212], lake_east: ['鏡湖東岸', 178, 214], moon_gate: ['鏡湖・月洞門', 146, 214],
  shrub: ['野棠坡', -40, 196], shrub_deep: ['野棠深處', -8, 260], shrub_south: ['荒塚', -64, 312],
  // 巨木森林
  redshrine: ['林中紅廟', 372, 227], forest_edge: ['林口', 256, 108], forest_deep: ['古木深處', 432, 295], root_gate: ['萬年靈森・根門', 432, 303.5], forest_mid: ['倒木坪', 326, 190], forest_s: ['獵徑盡頭', 300, 330],
  // 礦場
  furnace: ['礦場熔爐', 332, -166], sheds: ['工寮', 306, -178], pit: ['採掘坑底', 338, -222], mine_hall: ['黑風礦洞・大採場', 338, -262], mine_crystal: ['黑風礦洞・晶洞', 371, -282], mine_rift: ['黑風礦洞・地裂', 303, -282], mine_deep: ['黑風礦洞・玉門殿', 340, -311], mine_gate: ['玉髓石門', 340, -322.4], dan_furnace: ['碧竹丹宗・地火大爐', 170, -386.4], dan_gate: ['碧竹丹宗・樓門', 170, -353], minegate: ['礦場木柵', 296, -152], mineroad: ['運礦路', 220, -92],
  // 山間小徑（四方山區）
  ridge_n: ['北嶺山道', 60, -330], ridge_w: ['西嶺古道', -462, 188], ridge_s: ['南嶺松徑', -20, 392], ridge_e: ['東嶺雲徑', 470, -250],
  // 仙山
  plaza: { n: '宗門廣場', w: [0, -16] }, steward: { n: '庶務堂', w: [30, -2] }, library: { n: '藏經塔', w: [-64.5, 75.9] }, coldpool: { n: '寒潭', w: [-76, 156] }, swordfield: { n: '萬劍碑', w: [114, 34] }, maple: { n: '落霞楓谷', w: [146, -112] },
  gate: { n: '山門', w: [0, -40] }, backhill: { n: '後山', w: [-2.3, 144.3] }, summit: { n: '摘星樓前', w: [-204.5, -25] }, spiritpool: { n: '洗靈池', w: [30.4, 18.2] },
  ring: { n: '比武台', w: [17, -31] }, lake_yu: { n: '碧玉湖畔', w: [-80.4, 16.5] }, bamboo_: { n: '靈竹林', w: [-118, -122] }, qingming_: { n: '青冥林', w: [-190, -278] }, tomb: { n: '劍冢', w: [151.5, 181] }, tombroad: { n: '劍冢古道', w: [122, 96] }, tingtao: { n: '聽濤峰', w: [105.1, 27.7] },
  forestlip: { n: '林口', w: [-112, -262] }, creek: { n: '溪西林', w: [-212.9, -120.3] }, camp_: { n: '問道坪', w: [-68, -160] }, towngate: { n: '鎮北口', w: [0, -221] }, townbridge: { n: '鎮中石橋', w: [-6, -280] }, townpier: { n: '南渡口', w: [6.8, -341.5] }, townfarm: { n: '西園荒地', w: [-76, -332] }, eastslope: { n: '東郊草坡', w: [72, -292] }
};
const BLOCK = [];                         // extra footprints (99-saga-2-build.js): f(x, z) → true = built over
function freeAt(u, v, rMax, clear) {
  const x0 = QM.O.x - u, z0 = QM.O.z + v;
  for (let k = 0; k < 160; k++) {
    const a = k * 2.39996, d = k ? .6 * Math.sqrt(k) * ((rMax || 6) / 6) : 0, x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d, y = gY(x, z);
    if (QM.waterAt(x, z) || QM.blocked(x, z, y, .7) || QM.treeNear(x, z, clear || 1.8) || BLOCK.some(f => f(x, z)) || XX.solid && XX.solid.blocked(x, z, y + .05, .25)) continue;
    if (Math.abs(gY(x + .8, z) - gY(x - .8, z)) > 1 || Math.abs(gY(x, z + .8) - gY(x, z - .8)) > 1) continue;
    return { x, z, y };
  }
  return { x: x0, z: z0, y: gY(x0, z0) };
}
const PC = {};
function place(id) {                      // → { x, y, z, n }
  if (Array.isArray(id)) { const k = id.join(','); if (!PC[k]) PC[k] = Object.assign(freeAt(id[0], id[1], id[2] || 6), { n: '' }); return PC[k]; }
  if (PC[id]) return PC[id];
  let p = null; const d = PL_[id], of = !d && /^(\w+):(-?[\d.]+),(-?[\d.]+)(?:,(-?[\d.]+))?$/.exec(id), b = of && PL_[of[1]];
  if (of && of[1] === 'w') { const x = +of[2], z = +of[3], y = of[4] === undefined ? 400 : +of[4] + 1.2; return (PC[id] = { x, z, y: XX.groundY(x, z, y), n: '', up: !QM.inPlain(x, z) }); }      // 'w:x,z[,y]' 世界座標；給 y 就找那個高度附近的地面（樓上、屋裡）
  if (b) { const q = place(of[1]), x = q.up ? q.x + +of[2] : q.x - of[2], z = q.z + +of[3]; return (PC[id] = Object.assign({}, q, { x, z, y: XX.groundY(x, z, q.y + 3) })); }                      // '地點:東,南' 離那個地點幾公尺；仙山是世界座標的 x、z，平原是 u、v
  if (Array.isArray(d)) p = Object.assign(freeAt(d[1], d[2], 9), { n: d[0] });
  else if (d && d.w) p = { x: d.w[0], z: d.w[1], y: XX.groundY(d.w[0], d.w[1], 400), n: d.n, up: true };
  else {
    const m = /^(qz_\w+?)(?::(-?\d+),(-?\d+))?$/.exec(id), r = m && QZ.region(m[1]);
    if (r) {
      let x = r.arrive.x, z = r.arrive.z; const s = r.spot || r, c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0);
      if (m[2]) { x = r.x + (+m[3]) * n - (+m[2]) * c; z = r.z + (+m[3]) * c + (+m[2]) * n; }
      p = r.id === 'qz_market' ? { x, z, y: XX.groundY(x, z, 0) } : freeAt(QM.O.x - x, z - QM.O.z, 10);
      p.n = W2.NODES[r.id] ? W2.NODES[r.id].name : r.id; p.reg = r.id;
    }
  }
  if (!p) { XX.logErr('saga.place', new Error('unknown place ' + id)); p = { x: P.x, z: P.z, y: P.y, n: '', bad: true }; }
  return (PC[id] = p);
}
const near = (p, i, n, r) => {             // i-th of n points on a ring round p, on open ground
  const a = i / n * TAU + .4;
  if (p.up) { const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; return { x, z, y: XX.groundY(x, z, p.y + 3) }; }
  return freeAt(QM.O.x - (p.x + Math.cos(a) * r), p.z + Math.sin(a) * r - QM.O.z, 6);
};

// =====================================================================================================
// 2. 人物：既有人物用名字找到位置；RES = 引擎自己安置的常駐人物；LOOK = 只在情節中出現的外觀
// =====================================================================================================
const LOOK = {                            // name: [title, look, duel kit]
  林岫: ['雲夢執劍師姐', 'woman,young,white,topknot,sword', 'sw'], 蘇清荷: ['丹房師姐', 'woman,young,teal,topknot', 'mo'], 方遠: ['外門師兄', 'man,young,blue,topknot,sword', 'jw'], 白芷: ['內門師姐', 'woman,young,lilac,topknot,fan', 'mu'],
  趙小安: ['外門師弟', 'boy,young,white,headband', 'jw'], 雲裳: ['接引師姐', 'woman,young,teal,veil,fan', 'jn'], 慕容凌霄: ['慕容世家少主・內門弟子', 'man,young,indigo,gold,topknot,sword', 'sw'],
  玄松長老: ['雲夢宗長老', 'man,old,grey,topknot', 'jn'], 墨長老: ['藏經塔守閣長老', 'man,old,indigo,topknot', 'jn'], 雲嵐真人: ['雲夢宗主', 'man,old,white,gold,topknot', 'sw'], 赤陽長老: ['丹器峰峰主', 'man,big,red,sword', 'jn'], 玄霜仙子: ['劍峰峰主', 'woman,white,silver,sword', 'sw'], 周執事: ['外門庶務執事', 'man,grey,topknot,robe', 'jn']
};
const RES = {};                           // name → { title, look, at, idle:[…], when(S) }
const FOLK = {};                          // name → pos() of people who already stand somewhere
{
  const add = (n, f) => { if (n && !FOLK[n]) FOLK[n] = f; };
  const c1 = XX.ch1 && XX.ch1._int && XX.ch1._int.NPCS;
  if (c1) for (const n of c1) if (n.id !== 'ringXuanshuang') add(n.name, () => ({ x: n.x, z: n.z, y: XX.groundY(n.x, n.z, 400), up: true, hid: hyp(n.x - P.x, n.z - P.z) < 85 && !!n.want && !n.want() }));      // 走近了卻不該出場（劇情還沒到、暫時離開）
  add('方遠', () => ({ x: 27, z: -10, y: XX.groundY(27, -10, 400), up: true })); add('白芷', () => ({ x: 27, z: -26, y: XX.groundY(27, -26, 400), up: true }));
  const zc = XX.qzCity; if (zc) for (const id in zc.npcs) add(zc.npcs[id].name, () => zc.pos(id));
  for (const id in QZ.people) { const p = QZ.people[id]; add(p.name, () => (QZ.spotOf ? QZ.spotOf(id) : p.spot)); }
}
function lookOf(n) { if (RES[n]) return RES[n]; if (!LOOK[n] && XX.bond && XX.bond.name && n === XX.bond.name()) { const f = XX.bond.female(), k = !!XX.romance && !XX.romance.heroOk(); return { title: k ? '玩伴' : '青梅竹馬', look: (k ? f ? 'woman,kid,' : 'boy,' : f ? 'woman,' : 'man,') + 'young,white,topknot,sword', kit: 'jw' }; } const l = LOOK[n]; if (l) return { title: l[0], look: l[1], kit: l[2] };
  const zc = XX.qzCity; if (zc) for (const id in zc.npcs) if (zc.npcs[id].name === n) return zc.npcs[id];
  for (const id in QZ.people) if (QZ.people[id].name === n) return QZ.people[id];
  return { title: '', look: 'man,grey,topknot' }; }
function who(npc) {                       // 'name' | 'name@place' → { name, pos, temp, mate }
  npc = tn(npc);
  const i = npc.indexOf('@'), name = i < 0 ? npc : npc.slice(0, i), at = i < 0 ? null : npc.slice(i + 1);
  if (at === 'mate') { const m = MATES.find(f => f.name === name); return { name, mate: true, pos: m ? { x: m.x, z: m.z, y: m.y } : { x: P.x, z: P.z, y: P.y } }; }
  if (at && at[0] === '=') return { name, temp: true, pos: place(at.slice(1)) };      // '名字@=地點'：就站在那一點上（隊伍、圍成一圈的人）
  if (at) { const p = place(at), h = hash(name), q = near(p, h % 8, 8, 2.2); return { name, temp: true, pos: q, face: p }; }
  if (RES[name]) { const r = RES[name]; return { name, res: true, pos: place(r.at) }; }
  return { name, pos: FOLK[name] ? FOLK[name]() : null };
}

// =====================================================================================================
// 3. 資料語法
// =====================================================================================================
const CH = { 2: [], 3: [], 4: [] }, MAIN = [], SIDE = [], QI = {};
const CN = { 2: ['第二章', '《下山任務》', '二'], 3: ['第三章', '《青州風雲》', '三'], 4: ['第四章', '《千梯問道》', '四'] };
// 第四章分批寫完。false：4.22 還沒上線，章末寫「未完待續」，〈餘燼〉不等第四章（99-zp-6-foundation.js）。改成 true 時 CV 跟著變 5，舊檔由 migrate() 補一次 fl.ember0
const CH4_FULL = false, CV = CH4_FULL ? 5 : 1;
// 童伴的名字與稱呼
const tn = s => (typeof s === 'string' && s.indexOf('{T') >= 0 ? s.replace(/\{T他\}/g, () => { try { return XX.bond.female() ? '她' : '他'; } catch (e) { return '他'; } }).replace(/\{T\}/g, () => { try { return XX.bond.name(); } catch (e) { return '童伴'; } }) : s);
const dsl = {
  T: (npc, t, say, go, ch) => ({ k: 'talk', npc, t, say, go, ch }),                       // say: string | [pages] | S => …; ch: [[label, reply, effect], …]
  L: (t, spots, o) => Object.assign({ k: 'look', t, spots }, o),                          // spots: [[place, name, text], …]
  K: (region, n, t) => ({ k: 'kill', at: region, n, t }),
  G: (at, n, name, t, o) => Object.assign({ k: 'gather', at, n, name, t, model: 'spiritherb' }, o),
  W: (at, waves, n, t, o) => Object.assign({ k: 'wave', at, waves, n, t }, o),
  B: (at, type, name, t, o) => Object.assign({ k: 'boss', at, type, name, t }, o),
  D: (at, foes, t, o) => { foes = Array.isArray(foes) ? foes : [foes]; for (const f of foes) if (f.look && !LOOK[f.name]) LOOK[f.name] = [f.title, f.look, f.kit]; return Object.assign({ k: 'duel', at, foes, t }, o); },
  E: (npc, path, t, o) => Object.assign({ k: 'escort', npc, path, t, amb: 2 }, o),
  X: (npc, path, t, o) => Object.assign({ k: 'chase', npc, path, t }, o),
  F: (path, t, o) => Object.assign({ k: 'fly', path, t }, o),                             // path: [[place, height], …]
  Q: (at, order, t, o) => Object.assign({ k: 'seq', at, order, t }, o),
  H: (at, sec, t, o) => Object.assign({ k: 'hold', at, sec, t }, o),
  R: (npc, t, rounds, o) => Object.assign({ k: 'quiz', npc, t, rounds }, o),              // rounds: [[question, [options], right index, reply], …]
  I: (npc, items, t, say, go) => ({ k: 'hand', npc, items, t, say, go }),
  M: (r, t) => ({ k: 'realm', r, t }),
  P: (at, t, o) => Object.assign({ k: 'go', at, t }, o),
  Z: (ext, at, t, o) => ({ k: 'ext', ext, at, t, o: o || {}, ...(o && o.mate ? { mate: o.mate } : {}) }),            // 由 XX.saga.kind(ext, …) 登記的步驟
  Y: (id, tier, t, o) => Object.assign({ k: 'mj', id, tier, t }, o),                       // 秘境：通過 id 的第 tier 重（99-secret-realm.js）
  C: (n, t, o) => Object.assign({ k: 'craft', n, t }, o),                                 // 開爐煉丹 n 次（成敗皆算）；skip：已有此丹則略過
  O: (npc, pill, r, t, o) => Object.assign({ k: 'dan', npc, pill, r, t }, o),                                // 得到突破丹：託人代煉或自己煉；已破 r 境則略過；once：試過一爐（成敗皆算）即可
  foe: (name, title, look, kit, o) => Object.assign({ name, title, look, kit }, o),
  look: LOOK, res: RES, places: PL_,
  chapter(ch, vol, name, q) { const no = CH[ch].length + 1; Object.assign(q, { id: 'c' + ch + '_' + no, main: true, ch, no, vol, name }); CH[ch].push(q); MAIN.push(q); QI[q.id] = q; return q; },
  side(id, name, line, need, giver, offer, steps, rw, o) { const q = Object.assign({ id, name, line, need, giver, offer, steps, rw, side: true }, o); SIDE.push(q); QI[id] = q; return q; }
};

// =====================================================================================================
// 4. 進度
// =====================================================================================================
function Z() {
  const f = W2.state.flags || (W2.state.flags = {});
  let z = f.saga; if (!z || typeof z !== 'object') z = f.saga = { v: 1, cv: CV };           // cv：這份記錄出生或補過檔時的版本；沒有 = 第四章之前的舊檔
  z.done = z.done || {}; z.on = z.on || {}; z.fl = z.fl || {}; z.bond = z.bond || {}; if (typeof z.m !== 'number') z.m = -1; z.n = z.n | 0;
  return z;
}
const fresh = q => ({ s: 0, k: 0, v: [], rev: q.rev || 1 });
const save = () => { W2.save(); DIRTY = true; };
let DIRTY = true;
const chNow = () => MAIN[Z().m] || null;
const started = () => Z().m >= 0;
const joined = () => { try { return !!(TL.joined && TL.joined()); } catch (e) { return false; } };
const live = () => started() || joined() || ((TL.state && TL.state.main) | 0) >= 2;              // 支線（宗門、鎮上）在下山之前就能接
const mortal = () => { const r = RLM(); return !!(r && r.isMortal && r.isMortal()); };       // 凡人傷不得妖物：有妖物的早期支線要先練出內力
const fights = q => (q._f != null ? q._f : (q._f = q.steps.some(s => /^(kill|wave|boss|hold|escort)$/.test(s.k) || s.amb)));
const early = q => q.early && !(fights(q) && mortal()) && (started() || joined() || q.early === 't' && live());
const offOf = ch => { let n = 0; for (const k in CH) if (+k < ch) n += CH[k].length; return n; };      // 這一章之前一共有幾回
const idxOf = need => { const m = /^(\d)\.(\d+)$/.exec(String(need || '')); if (!m) return 0; const a = +m[1], b = +m[2]; return offOf(a) + b - 1; };   // '2.5' = 第二章第 5 回起
const immR = () => { const r = RLM(), s = r && r.state && r.state(); return s && s.i ? s.i.r : 0; };
const open = q => { const z = Z(); return !!(q.side && (q.early ? early(q) : started()) && !z.on[q.id] && !z.done[q.id] && (q.early || z.m >= idxOf(q.need)) && (!q.pre || z.done[q.pre]) && (!q.bond || XX.ren.get(q.bond[0]) >= q.bond[1]) && (!q.flag || z.fl[q.flag]) && (!q.realm || immR() >= q.realm) && (!q.when || q.when(z.fl, z))); };
const available = () => SIDE.filter(open);
const actives = () => { const z = Z(); return Object.keys(z.on).filter(id => QI[id]); };
const rawStep = id => { const a = Z().on[id], q = QI[id]; return a && q ? q.steps[a.s] || null : null; };      // 存檔裡真正的這一步
const stepOf = id => { const s = rawStep(id), g = s && s.wei && XX.saga && XX.saga.gate; return g ? g(id, s) || s : s; };      // wei:1 的步驟只在圍山裡做得了：人在外面時換成「入局」（99-sw-wei-0-core.js）
const cur = () => { const z = Z(); if (z.track && stepOf(z.track)) return z.track; const c = chNow(); return c && z.on[c.id] ? c.id : null; };
function lvOf(q) {
  if (q.early) return clamp(pP() + (q.lv || 0), 1, 60);                        // the power (P) this quest fights at: near the player's, inside the chapter's band
  const i = q.main ? MAIN.indexOf(q) : idxOf(q.need); if (CH[4].length && i >= offOf(4)) return clamp(pP() + .2, 25, 60);      // 第四章：很強的人也遇得到旗鼓相當的對手
  const lo = 12 + i * .36, hi = 21 + i * .75;
  return clamp(pP() + .2, lo, hi);
}
function begin() {                        // first entry into 第二章 (also for saves that were inside the old chapter 2)
  const z = Z(); if (z.m >= 0 || !MAIN.length) return;
  z.m = 0; const c = MAIN[0]; z.on[c.id] = fresh(c); save(); intro(c);
}
function intro(c) {
  banner(CN[c.ch][0] + ' 第' + c.no + '回', c.name);
  XX.emit('sagaChapter', c.id);
  if (c.intro) toast(c.intro); if (c.ch === 4 && c.no === 1 && pP() < 25) toast('山上的事不小，準備好再去。');
}
function accept(id) {
  const q = QI[id], z = Z(); if (!q || !open(q)) return false;
  z.on[id] = fresh(q); setTrack(id); save(); toast('接下支線：' + q.name); return true;
}
function abandon(id) { const z = Z(); if (!QI[id] || QI[id].main) return; if (FIGHT && FIGHT.q === id) endFight(); if (RUN && RUN.q === id) endRun(false); xstop(id, 'leave'); delete z.on[id]; if (z.track === id) z.track = null; save(); }
function setTrack(id) { const z = Z(); z.track = id && QI[id] && !QI[id].main ? id : null; if (XX.qzCity && z.track) XX.qzCity.state().track = null; z.goto = null; save(); }

const EXPK = .3;
// effects: { st 靈石, exp ×擊殺修為, items, rep:{宗門:n}, bond:{名字:n}, flag:{k:v}, annex:據點, tier, title }
function apply(w) {
  if (!w) return [];
  const o = [], z = Z();
  if (w.st) { C.addStones(w.st); o.push('靈石 +' + w.st); } if (w.coin) { TL.addCoins(w.coin, 'saga'); o.push(w.coin + ' 文'); }
  for (const i in w.items || {}) if (TL.give(i, w.items[i])) o.push(iname(i) + ' ×' + w.items[i]);
  if (w.exp) {                                // exp × EXPK = same-level kills' worth of 修為, shared by both tracks (a level needs ≈ 2)
    const r = RLM(), n = Math.round((r && r.E ? r.E(pP()) : 600) * w.exp * EXPK); let g = 0, lost = 0;      // lost: share that falls on a track already 圓滿; a quest pays it in 靈石
    try { if (r && r.state().i) for (const t of ['i', 'm']) { if (r.full && r.full(t)) lost += .5; else g += r.gain(Math.ceil(n / 2), 'quest', t) | 0; } else g = r ? r.gain(n, 'quest') : C.gainExp(n); } catch (e) { XX.logErr('saga.exp', e); }
    if (g) o.push('修為 +' + (g | 0)); if (lost && w.st) { const s = Math.round(w.exp * 3 * lost); C.addStones(s); o.push('修為圓滿，折靈石 +' + s); }
  }
  for (const s in w.rep || {}) { W2.addRep('sect_' + s, w.rep[s]); }
  for (const n in w.bond || {}) addBond(n, w.bond[n], w.er);
  for (const k in w.flag || {}) z.fl[k] = w.flag[k];
  if (w.annex) annex(w.annex);
  if (w.tier) raise(w.tier);
  if (w.fn) { try { w.fn(); } catch (e) { XX.logErr('saga.fx', e); } }
  if (w.forge && XX.craft) { XX.craft.addXp('forging', w.forge); o.push('煉器熟練度 +' + w.forge); }
  if (w.dan && XX.craft) { XX.craft.addXp('alchemy', w.dan); o.push('煉丹熟練度 +' + w.dan); }
  if (w.title) { z.title = w.title; o.push('「' + w.title + '」名號'); }
  return o;
}
function annex(node) { const s = W2.state; if (s.annexed.indexOf(node) < 0) { s.annexed.push(node); const n = W2.NODES[node]; try { W2.applyAuraToRealm(); XX.emit('ch2Annex', node, n && n.owner, s.annexed.length); } catch (e) { XX.logErr('saga.annex', e); } toast('靈脈歸宗：' + (n ? n.name : node)); } }
function raise(t) {                       // 雲夢宗升等
  const s = W2.state; if ((s.sectTier | 0) > t) s.sectTier = t;
  if (t === 2 && !has('q2_t2_badge')) TL.give('q2_t2_badge', 1); if (t === 1 && !has('q2_t1_seal')) TL.give('q2_t1_seal', 1);
  tierName(); XX.emit('ch2Rank', t, s.sectId); banner('雲夢宗', t === 2 ? '晉升二等上宗' : '晉升一等大宗');
}
function tierName() { const y = W2.SECTS.sect_yunmeng; if (y) y.tier = Math.min(y.tier, W2.state.sectTier || 3); }
const rwText = q => { const w = q.rw || {}, o = []; if (w.st) o.push('靈石 ×' + w.st); if (w.coin) o.push(w.coin + ' 文'); if (w.forge) o.push('煉器熟練度 +' + w.forge); if (w.exp) o.push('修為'); if (w.dan) o.push('煉丹熟練度 +' + w.dan); for (const i in w.items || {}) o.push(iname(i) + ' ×' + w.items[i]); for (const n in w.bond || {}) o.push(n + '親密度 +' + (w.er ? w.bond[n] : XX.ren.scale(n, w.bond[n]))); for (const s in w.rep || {}) if (w.rep[s] > 0) o.push((W2.SECTS['sect_' + s] || {}).name + '聲望'); if (w.annex) o.push('靈脈歸宗'); return o.join('、'); };

// 親密度都在 53-ren.js。劇情給的分每人合計最多 35（照比例縮）；kind 有給的是平日一起做的事（比試、差事、閒聊……），照每日的規則算
const PERK = { 林岫: { crit: 2, critDmg: 6 }, 蘇清荷: { hpRegen: 10, heal: 6 }, 方遠: { def: 6, dr: 1.5 }, 白芷: { statusChance: 5, dmg: 1.5 }, 趙小安: { exp: 3 }, 雲裳: { mpRegen: 10, cdr: 1.5 }, 慕容凌霄: { atk: 2.5 } };
function addBond(n, v, kind) { return kind ? XX.ren.act(n, kind, v) : XX.ren.story(n, v); }
/** 共鳴：45、75 各一層。同一人又是道侶時，同一種加成取高的；舊存檔原本就兩種相加的那位照舊（ren 的 st） */
function bondMods() {
  const o = {}, p = XX.daolv && XX.daolv.partner && XX.daolv.partner(), DM = p ? XX.daolv.mods() : null;
  for (const n in PERK) { const r = XX.ren.rec(n), v = r ? r.a : 0, k = v >= 75 ? 2 : v >= 45 ? 1 : 0, mine = DM && XX.ren.idOf(n) === p && !r.st; if (k) for (const m in PERK[n]) { const x = PERK[n][m] * k; o[m] = (o[m] || 0) + (mine && DM[m] ? Math.max(0, x - DM[m]) : x); } } return o;
}
/** 每個人在所有劇情裡一共能拿多少：同一步的選項取最大的。隨機差事不算 */
XX.ren.walk(() => {
  const t = {}, ids = Object.keys(QI), isB = b => !!b && typeof b === 'object' && !Array.isArray(b), sum = (a, b) => { for (const n in b) a[n] = (a[n] || 0) + b[n]; return a; };
  const walk = (o, d) => { const r = {}; if (!o || typeof o !== 'object' || d > 9) return r; if (Array.isArray(o)) { const L = o.map(x => walk(x, d + 1)), alt = o.length > 1 && o.every(x => Array.isArray(x) && typeof x[0] === 'string') && o.some(x => x.some(y => isB(y) && isB(y.bond))); if (!alt) { for (const x of L) sum(r, x); return r; } for (const x of L) for (const n in x) r[n] = Math.max(r[n] || 0, x[n]); return r; }
    if (isB(o.bond)) for (const n in o.bond) if (typeof o.bond[n] === 'number' && o.bond[n] > 0) r[n] = o.bond[n]; for (const k in o) if (k !== 'bond' && typeof o[k] === 'object') sum(r, walk(o[k], d + 1)); return r; };
  let n = 0; for (const id of ids) if (!QI[id].gen) { n++; const q = walk(QI[id], 0); for (const k in q) { const u = XX.ren.key(k); t[u] = (t[u] || 0) + q[k]; } } return { n, t };
});
if (Array.isArray(C.modSources)) C.modSources.push(bondMods);

// 主線走到目前寫好的最後一回：[章名, 橫幅的字, 任務列與任務錄的字]
function theEnd() {
  const n = MAIN.length ? MAIN[MAIN.length - 1].ch : 3, t = CN[n][0] + CN[n][1];
  return n === 4 && !CH4_FULL ? [t, '未完待續', '寫好的到這裡為止，接下來的故事之後會再加上。支線、懸賞與日常照舊（按 Y 開任務錄）'] : [t, '全篇完・中州未完待續', '青州支線、懸賞與修練塔仍待你去（按 Y 開任務錄）'];
}
// next step; at the end of the quest: rewards, next chapter
function advance(id) {
  const z = Z(), a = z.on[id], q = QI[id]; if (!a || !q) return null;
  const st = q.steps[a.s]; if (st && st.rw) { const g = apply(st.rw); if (g.length) toast('獲得：' + g.join('、')); }
  xstop(id, 'done'); if (st && st.wei) XX.emit('weiStep', id, a.s); a.s++; a.k = 0; a.v = []; delete a.x; XX.emit('sagaStep', id, a.s);
  if (a.s < q.steps.length) { save(); const nx = q.steps[a.s]; if (nx.k !== 'talk' || !st || st.k !== 'talk') toast(q.name + '：' + nx.t); return null; }
  delete z.on[id]; z.done[id] = 1; if (z.track === id) z.track = null; if (q.side) z.n++;
  const got = apply(q.rw);
  XX.emit('sagaDone', id);
  if (q.main) {
    banner(q.name, '第' + q.no + '回・完'); if (got.length) toast('獲得：' + got.join('、'));
    z.m++; const c = MAIN[z.m]; if (c) { z.on[c.id] = fresh(c); setTimeout(() => intro(c), 3200); if (c.ch !== q.ch && q.ch === 2) XX.emit('ch2Done', W2.state.sectId); }
    else { z.m = MAIN.length; const e = theEnd(); setTimeout(() => banner(e[0], e[1]), 3200); }
  } else toast('支線完成：' + q.name + (got.length ? '　' + got.join('、') : ''));
  save(); return got.join('、') || '完成';
}

// =====================================================================================================
// 5. 對白
// =====================================================================================================
const talk = d => { try { return XX.ui.talk(d); } catch (e) { XX.logErr('saga.talk', e); return false; } };
const leave = { label: '離開', leave: true, act: () => null };
const dlg = (name, text, choices, why) => ({ id: 'saga', seal: name[0], name, title: (XX.people && XX.people.titleOf(name)) || lookOf(name).title || '', text: tn(text), choices: choices && choices.map(c => (c && typeof c.label === 'string' && c.label.indexOf('{T') >= 0 ? Object.assign({}, c, { label: tn(c.label) }) : c)), why: tn(why) });
const say = s => { const t = typeof s === 'function' ? s(Z().fl, Z()) : s; return Array.isArray(t) ? t : [t]; };
function pages(name, list, last, why) {          // show pages one after the other, then `last` = choices of the final page
  const at = i => dlg(name, list[i], i < list.length - 1 ? [{ label: '……', pri: true, act: () => at(i + 1) }] : last, why);
  return at(0);
}
function stepDlg(id, back) {
  const q = QI[id], a = Z().on[id], st = stepOf(id); if (!st) return null;
  const w = who(st.npc), si = a.s, done = () => {   // guards against a second click after the step moved on
    const b = Z().on[id]; if (!b || b.s !== si || stepOf(id) !== st) return null;
    const last = b.s >= q.steps.length - 1, r = advance(id), nx = stepOf(id);
    if (nx && talks(nx.k) && nx.npc === st.npc) return stepDlg(id);
    if (last && r && q.side) { const f = SIDE.find(k => open(k) && k.pre === id && k.giver === st.npc); if (f) return offerDlg(f); }
    return null;
  };
  const tail = back ? [{ label: '先談別的', act: () => back }] : [Object.assign({}, leave, { label: '稍後再談' })], ttl = (q.main ? '第' + q.no + '回・' : '支線・') + q.name;
  if (st.k === 'talk') {
    const CS = typeof st.ch === 'function' ? st.ch(Z().fl, Z()) : st.ch;      // ch 可以是函式（例如只列在山上的人）；同一份存檔每次要給同樣的次序
    const answer = c => pages(w.name, say(c[1]), [{ label: st.go || '繼續', pri: true, act: done }], ttl);
    if (CS && a.c && a.c[0] === si && CS[a.c[1]] && CS[a.c[1]][1]) return answer(CS[a.c[1]]);      // already answered, then left: the reply again, not the choice (its effect counts once)
    if (CS) return pages(w.name, say(st.say), CS.map((c, ci) => ({ label: c[0], pri: true, act: () => {
      const b = Z().on[id]; if (!b || b.s !== si) return null; if (b.c && b.c[0] === si) return stepDlg(id); b.c = [si, ci]; const g = apply(c[2]); if (g.length) toast('獲得：' + g.join('、')); if (!c[1]) return done();
      save(); return answer(c); } })).concat(tail), ttl);
    return pages(w.name, say(st.say), [{ label: st.go || '繼續', pri: true, act: done }].concat(tail), ttl);
  }
  if (st.k === 'hand') {
    const miss = Object.keys(st.items).filter(i => has(i) < st.items[i]), cost = miss.reduce((s, i) => s + (st.items[i] - has(i)) * (st.cost || 80), 0), town = !joined() && !started(), cash = town ? TL.coins() : stones();
    const need = Object.keys(st.items).map(i => iname(i) + ' ' + Math.min(has(i), st.items[i]) + '/' + st.items[i]).join('、');
    const pay = () => { for (const i in st.items) if (has(i)) TL.take(i, Math.min(has(i), st.items[i])); return done(); };
    return pages(w.name, say(st.say), [miss.length ? { label: '補購所缺（' + cost + (town ? ' 文' : ' 靈石') + '）', disabled: cash < cost, reason: (town ? '銅錢' : '靈石') + '不足', act: () => { if (town) TL.addCoins(-cost, 'saga'); else C.addStones(-cost); return pay(); } } : { label: st.go || '交付', pri: true, act: pay }].concat(tail), need);
  }
  if (st.k === 'dan') return XX.mijing ? XX.mijing.alchemist(st.pill, tail) : null;
  if (st.k === 'quiz') return quizDlg(id, st, w.name, ttl, 0, 0, done, tail);
  return null;
}
function quizDlg(id, st, name, ttl, i, ok, done, tail) {
  const R = st.rounds, need = st.need || Math.ceil(R.length * .6);
  if (i === 0 && !ok && st.intro && !quizDlg.in) { return pages(name, say(st.intro), [{ label: st.go || '開始', pri: true, act: () => { quizDlg.in = 1; const d = quizDlg(id, st, name, ttl, 0, 0, done, tail); quizDlg.in = 0; return d; } }].concat(tail), ttl); }
  if (i >= R.length) {
    if (ok >= need) return dlg(name, st.win || '「成了。」', [{ label: '繼續', pri: true, act: done }], '得 ' + ok + '/' + R.length);
    return dlg(name, st.lose || '「還差一點。再試一回？」', [{ label: '重來', pri: true, act: () => quizDlg(id, st, name, ttl, 0, 1e-9, done, tail) }].concat(tail), '得 ' + (ok | 0) + '/' + R.length + '，需 ' + need);
  }
  const r = R[i], ord = r[1].map((_, k) => k).sort((a, b) => hash(r[1][a] + i) - hash(r[1][b] + i));
  return dlg(name, '（' + (i + 1) + '/' + R.length + '）' + r[0], ord.map(k => ({ label: r[1][k], act: () => {
    const good = k === r[2], n = good ? Math.floor(ok) + 1 : ok;
    return dlg(name, (good ? '✓ ' : '✗ ') + (good ? r[3] || '「不錯。」' : r[4] || '「不對。應是『' + r[1][r[2]] + '』。」'), [{ label: i + 1 < R.length ? '下一題' : '看結果', pri: true, act: () => quizDlg(id, st, name, ttl, i + 1, n, done, tail) }], ttl);
  } })), ttl);
}
const offerDlg = (q, back) => pages(who(q.giver).name, say(q.offer), [{ label: '接下「' + q.name + '」', pri: true, act: () => { accept(q.id); const s = stepOf(q.id); return s && s.k === 'talk' && s.npc === q.giver ? stepDlg(q.id) : null; } }, back ? { label: '先談別的', act: () => back } : Object.assign({}, leave, { label: '容我想想' })], '酬謝：' + rwText(q));
const talks = k => k === 'talk' || k === 'hand' || k === 'quiz' || k === 'dan';
const wantTalk = n => actives().sort((a, b) => (b === cur()) - (a === cur())).find(id => { const s = stepOf(id); return s && talks(s.k) && s.npc === n; });
const EXTRA = {};                                // name → () => [choices]: services other modules add to a person
function menuFor(n) {                            // quest entries for a person, as choices
  const out = [];
  for (const id of actives()) { const s = stepOf(id); if (s && talks(s.k) && s.npc === n) out.push({ label: '？' + QI[id].name, pri: true, act: () => stepDlg(id) }); }
  for (const id of actives()) for (const x of extNodes(id)) if (x.npc === n && isHere(n)) out.push({ label: '？' + lab(x), pri: true, act: () => x.act() || null });
  for (const q of available()) if (q.giver === n) out.push({ label: '！' + q.name, pri: true, act: () => offerDlg(q) });
  if (EXTRA[n]) { try { out.push(...(EXTRA[n]() || [])); } catch (e) { XX.logErr('saga.extra', e); } }
  return out;
}
function talkTo(n) {                             // residents and people of the current step
  const id = wantTalk(n); if (id) return talk(stepDlg(id));
  const nm = who(n).name, m = menuFor(n), r = RES[nm];
  if (m.length === 1 && !r) return talk(m[0].act());
  const z = Z(), L0 = (r && say(r.idle)) || ['……'], i = (z['i_' + nm] | 0) % L0.length; z['i_' + nm] = i + 1;
  return talk(Object.assign(dlg(nm, L0[i], m.concat([leave])), { res: r ? 1 : 0 }));      // res：平日閒話，不是劇情，可以送禮（99-zr-ren-3-gift.js）
}
// people of other modules: their own dialog gets the quest first (「先談別的」 leads back to it)
if (XX.ui && typeof XX.ui.talk === 'function') {
  const orig = XX.ui.talk;
  XX.ui.talk = function (d) {
    try {
      if (d && d.id !== 'saga' && d.id !== 'shifu' && FOLK[d.name] && live() && !/・勝|・敗/.test(String(d.text || '')) && !(XX.ui.talkOpen && XX.ui.talkOpen())) {
        const id = wantTalk(d.name);
        const m = menuFor(d.name).filter(c => !id || c.label !== '？' + QI[id].name), own = d.choices || [];
        let at = 0; while (at < own.length && /^[！？]/.test(own[at].label || '')) at++;                 // the person's own main line stays on top
        const all = m.length ? Object.assign({}, d, { choices: own.slice(0, at).concat(m, own.slice(at)) }) : d;
        if (id) { const s = stepDlg(id, all); if (s) return orig.call(this, s); }
        d = all;
      }
    } catch (e) { XX.logErr('saga.wrap', e); }
    return orig.call(this, d);                   // 嚴格模式下 arguments 不跟著 d 變：用 arguments 會漏掉上面加的支線選項
  };
}

// =====================================================================================================
// 6. 戰鬥：守禦、首領、引氣、護送、對決
// =====================================================================================================
const TUNE = { bossHp: .78, bossAtk: .5, mobAtk: .8, duelHp: .65 };   // measured with an ordinary geared character (tools/saga_time.mjs)
let FIGHT = null;                                // { q, st, kind, x, y, z, wave, foes:[], t, hp, name }
const ZONE = { x: 0, z: 0, r: 70, on: () => !!FIGHT };       // a fight inside the city wall is not on safe ground
if (W && Array.isArray(W.unsafe)) W.unsafe.push(ZONE);
const MIX = { beast: ['qz_qingya_wolf', 'qz_iron_boar', 'huilang'], wood: ['qz_moss_treant', 'fengyao', 'qz_qingya_wolf'], ghost: ['qz_bone_puppet', 'qz_corpse_spider', 'bingpo'], bandit: ['qz_heisha_thug'], pirate: ['qz_sea_pirate'], blood: ['qz_blood_cultist', 'qz_corpse_spider'], water: ['qz_frost_spirit', 'qz_lake_serpent'], fire: ['qz_ember_fox', 'qz_lava_toad'], sword: ['qz_ancient_sword', 'jiankui'], golem: ['qz_bixia_guard', 'shikui'], mine: ['qz_ore_spider', 'qz_iron_boar'], tiger: ['qz_valley_tiger', 'qz_qingya_wolf'], fox: ['qinghu', 'qz_ember_fox'], wei: ['qz_blood_soldier', 'qz_bone_puppet', 'qz_blood_cultist'] };
const typesOf = m => (MIX[m] || (Array.isArray(m) ? m : [m || 'qz_qingya_wolf'])).filter(t => ES.types[t]);
function spawnAt(c, r0, r1) {
  for (let k = 0; k < 26; k++) {
    const a = rnd() * TAU, d = r0 + rnd() * (r1 - r0), x = c.x + Math.sin(a) * d, z = c.z + Math.cos(a) * d, low = QM.inPlain(x, z), y = low ? gY(x, z) : XX.groundY(x, z, c.y + 3);
    if (XX.solid && XX.solid.blocked(x, z, y + .05, .4)) continue;                       // 牆裡、柱子裡不生怪
    if (low && (QM.waterAt(x, z) || QM.blocked(x, z, y, .7) || BLOCK.some(f => f(x, z)))) continue;
    if (Math.abs(y - c.y) > (k < 16 ? 5 : 9)) continue;
    return { x, z };
  }
  const a = rnd() * TAU; return { x: c.x + Math.sin(a) * 4, z: c.z + Math.cos(a) * 4 };
}
function mob(type, c, p, o) {
  o = o || {}; const s = o.at || spawnAt(c, o.r0 || 9, o.r1 || 15), e = ES.spawn(type, s.x, s.z, { p, rank: o.rank != null ? o.rank : rnd() < .12 ? 2 : rnd() < .4 ? 1 : 0, prefix: o.prefix, scale: o.scale });
  if (!e) return null; e.saga = 1; e.leash = 95; e.giveUp = 110; e.hx = c.x; e.hz = c.z;
  if (!(o.rank >= 5)) e.atk = +(e.atk * TUNE.mobAtk).toFixed(1);
  if (o.name) { e.name = o.name; e.title = o.title || ''; }
  try { XX.fx.burst(s.x, gY(s.x, s.z) + .6, s.z, 1.5, 'poison_yin', .7); } catch (er) { /* fx */ }
  try { ES.aggro(e); } catch (er) { /* ai */ }
  return e;
}
function startFight(id) {
  if (FIGHT || PL.dead) return false; const q = QI[id], st = stepOf(id); if (!st) return false;
  if (st.k === 'duel') return startDuel(id);
  const c = st.k === 'escort' ? who(st.npc + '@' + st.path[0]).pos : place(st.at);
  FIGHT = { q: id, st, kind: st.k, x: c.x, y: c.y, z: c.z, wave: 0, foes: [], t: 0, wt: 0, p: lvOf(q) + (st.dp || 0), hp: 100, hold: 0, far: 0, seg: 0, left: 0, rolled: 0, pad: padOf(st.pad), keep: tiered(st.keep), stand: typeof st.stand === 'function' ? st.stand(Z().on[id]) : st.stand || 0 };
  ZONE.x = c.x; ZONE.z = c.z;
  if (st.say) toast(XX.hero ? XX.hero.fmt(st.say) : st.say);
  if (st.k === 'boss') {
    const e = mob(st.type, c, FIGHT.p + 1, { rank: st.rank != null ? st.rank : 5, prefix: false, scale: st.scale || 1.5, name: st.name, title: st.title || '', r0: 9, r1: 12 });
    if (!e) { FIGHT = null; return false; }
    let std = 0; try { std = ES.stats({ hp: 1, atk: 1, def: 1, mdef: 1 }, FIGHT.p, false).hp; } catch (er) { std = 0; }
    if (std > 0) e.hpMax = e.hp = Math.round(std * (st.hpK || 26) * TUNE.bossHp); e.atk = +(e.atk * TUNE.bossAtk).toFixed(1); e.ccImmune = true; e.noKb = true;
    if (st.spare) e.beforeDeath = () => { e.hp = 1; e.yielded = true; e.invuln = 999; return true; };      // beaten, not killed: st.spare(e) shows what becomes of it
    FIGHT.boss = e; FIGHT.foes.push(e); banner(st.name, st.title || q.name); XX.emit('bossStart', e);
  } else if (st.k === 'escort') { FIGHT.fig = mkFig(st.npc, c); FIGHT.pi = 1; FIGHT.dist = 0; FIGHT.len = 0; let a = c; for (const s of st.path.slice(1)) { const b = place(s); FIGHT.len += hyp(b.x - a.x, b.z - a.z); a = b; } toast(st.npc + '：「有勞道友，我們走。」'); }
  else if (st.k === 'wave') { hook(FIGHT, 'start'); nextWave(); }
  else if (st.k === 'hold') toast('守住陣位，不可離開光圈。');
  if (st.k !== 'wave') hook(FIGHT, 'start'); DIRTY = true; return true;
}
// 依畫質給不同的數目：[低, 手機, 中, 高, 極高]；只寫一個數字就是一律
const COARSE = (() => { try { return matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900; } catch (e) { return false; } })();
const tierNo = () => (typeof qName !== 'string' || qName === 'low' ? 0 : COARSE && qName === 'med' ? 1 : qName === 'med' ? 2 : qName === 'high' ? 3 : 4), tiered = v => (Array.isArray(v) ? v[Math.min(tierNo(), v.length - 1)] : v);
// 掛勾：st.hook 是名字，XX.saga.hooks[名字] = { start(F, st), tick(F, dt, st), wave(F, n, st), end(F, st, ok) }，全部可省略；出錯只記錄，不影響戰鬥
function hook(F, m, x) { const h = F && F.st.hook && XX.saga.hooks[F.st.hook], f = h && h[m]; if (typeof f !== 'function') return; try { if (m === 'start') f.call(h, F, F.st); else if (m === 'end') f.call(h, F, F.st, x); else f.call(h, F, x, F.st); } catch (e) { if (!F.hookErr) XX.logErr('saga.hook.' + F.st.hook + '.' + m, e); F.hookErr = 1; } }
// 一步戰鬥的選項：stand 秒：撐過這麼久就算完，敵人倒一個補一個；fail：打輸時的話（取代「力戰不敵」那幾句）；pts [[x,z],…] 固定的生怪點（世界座標）；pad 'L5'｜{x,z,y,r}｜{x,z,y,hw,hl,ux,uz} 只在這塊平台上打；keep n（或依畫質的陣列）場上最多 n 個，倒一個補一個
function padOf(p) {
  if (!p) return null; if (typeof p === 'object') return p;
  const w = (W.pads || []).find(q => q.id === 'pad' + p) || (W.pads || []).find(q => q.id === p); if (w) return w.rect ? { x: w.x, z: w.z, y: w.y, hw: w.rect.hw, hl: w.rect.hl, ux: w.rect.ux, uz: w.rect.uz } : { x: w.x, z: w.z, y: w.y, r: w.r };
  const S_ = XX.route && XX.route.world && XX.route.world.stair, l = S_ && (S_.landings || []).find(q => q.id === p); if (l) return { x: l.x, z: l.z, y: l.y, r: l.r || Math.min(l.w, l.l) / 2 };
  XX.logErr('saga.pad', new Error('unknown pad ' + p)); return null;
}
function padClamp(p, e, m) {                     // 把 e 夾回平台裡；回傳它原本在外面多遠
  const dx = e.x - p.x, dz = e.z - p.z; m = m || .5;
  if (p.r) { const d = hyp(dx, dz), o = d - (p.r - m); if (o > 0) { e.x = p.x + dx / d * (p.r - m); e.z = p.z + dz / d * (p.r - m); } return Math.max(0, o); }
  const a = dx * p.ux + dz * p.uz, b = dx * p.uz - dz * p.ux, A = clamp(a, -p.hl + m, p.hl - m), B = clamp(b, -p.hw + m, p.hw - m), o = hyp(a - A, b - B);
  if (o > 0) { e.x = p.x + A * p.ux + B * p.uz; e.z = p.z + A * p.uz - B * p.ux; } return o;
}
function waveMob(p, o) {
  const F = FIGHT, st = F.st; o = o || {}; if (st.pts && st.pts.length) { const L = st.pts; let b = L[(F.pi2 = (F.pi2 | 0) + 1) % L.length]; for (let k = 0; k < L.length && hyp(b[0] - P.x, b[1] - P.z) < 3; k++) b = L[(F.pi2 = F.pi2 + 1) % L.length]; o.at = { x: b[0] + (rnd() - .5) * .8, z: b[1] + (rnd() - .5) * .8 }; }
  const T_ = o.type ? [o.type] : typesOf(st.mix), e = mob(T_[(rnd() * T_.length) | 0], F, p, o); if (e) F.foes.push(e); return e;
}
function nextWave() {
  const F = FIGHT, st = F.st; F.wave++; const n = st.n + (F.wave > 2 ? 1 : 0), m = F.keep ? Math.min(F.keep, F.stand ? F.keep : n) : n; F.left = F.stand ? 1 : n - m;
  for (let i = 0; i < m; i++) waveMob(F.p - .4 + rnd() * .5);
  if (st.boss && F.wave === st.waves) waveMob(F.p + .6, { type: st.boss[0], rank: 4, prefix: false, name: st.boss[1], scale: 1.3 });
  toast(F.stand ? st.wn || '撐住' : (st.wn || '敵襲') + '・第 ' + F.wave + '/' + st.waves + ' 波'); hook(F, 'wave', F.wave);
}
function endFight() {
  const F = FIGHT; FIGHT = null; if (!F) return;
  if (F.duel) { DU = null; DIRTY = true; try { RL.endCustomDuel(); } catch (er) { /* rivals */ } return; }
  hook(F, 'end', false); for (const e of F.foes) if (e.alive) { try { ES.remove(e); } catch (er) { e.alive = false; } }
  if (F.boss) XX.emit('bossEnd', F.boss, false);
  if (F.fig) rmFig(F.fig); DIRTY = true;
}
function winFight() { const F = FIGHT; FIGHT = null; if (!F) return; hook(F, 'end', true); if (F.fig) rmFig(F.fig); if (F.boss && F.st.spare) { try { F.st.spare(F.boss); } catch (er) { XX.logErr('saga.spare', er); } } for (const e of F.foes) if (e.alive) { try { ES.remove(e); } catch (er) { e.alive = false; } } if (F.boss) XX.emit('bossEnd', F.boss, true); advance(F.q); DIRTY = true; }
function failFight(why) { const F = FIGHT; endFight(); if (F) toast((F.st.fail ? tn(typeof F.st.fail === 'function' ? F.st.fail(F) : F.st.fail) : why) + '　（回到原地可再試一次）'); }
function fightTick(dt) {
  const F = FIGHT, st = F.st; F.t += dt; if (F.duel) return;
  if (!Z().on[F.q] || stepOf(F.q) !== st) { endFight(); return; }
  if (PL.dead) { failFight('力戰不敵。'); return; }
  if (st.hook) { hook(F, 'tick', dt); if (FIGHT !== F) return; }
  const c = F.fig || F, d = hyp(P.x - c.x, P.z - c.z);
  F.far = d > 80 ? F.far + dt : 0; if (F.far > 8) { failFight('離得太遠，敵蹤已失。'); return; }
  if (F.pad) {                                   // 打在平台上：被打出去的算滾下去了，走到邊上的夾回來；主角自己掉下去太久就算離開
    for (const e of F.foes) if (e.alive) { const o = padClamp(F.pad, { x: e.x, z: e.z }), fell = (e.y || 0) < F.pad.y - 4; if (fell || o > 2.5) { F.rolled++; try { ES.remove(e); } catch (er) { e.alive = false; } if (e !== F.boss) flt(e.x, F.pad.y + 1.4, e.z, '滾下去了', '#e8d8b0'); else e.alive = false; } else if (o > 0) padClamp(F.pad, e); }
    F.off = P.y < F.pad.y - 6 ? (F.off || 0) + dt : 0; if (F.off > 8) { failFight('你離開了石台。'); return; }
  }
  let alive = 0; for (const e of F.foes) if (e.alive) { alive++; const q = hyp(e.x - c.x, e.z - c.z); if (q > 55) { const s = spawnAt(c, 8, 12); e.x = s.x; e.z = s.z; } if (!e.aggro) { try { ES.aggro(e); } catch (er) { /* ai */ } } }
  if (st.guard || F.fig) {                       // every foe close to it wears the guarded thing down
    let near = 0; for (const e of F.foes) if (e.alive && hyp(e.x - c.x, e.z - c.z) < 13) near++;
    const h0 = F.hp; F.hp -= Math.min(.5, near * .2) * (st.drain || 1) * dt; if (!near && !alive) F.hp = Math.min(100, F.hp + dt * 1.5);
    for (const m of [60, 30]) if (h0 > m && F.hp <= m) toast((st.guard || st.npc) + '只剩 ' + m + '%！');
    if (F.hp <= 0) { failFight((st.guard || st.npc) + '沒能守住。'); return; }
  }
  if (st.k === 'boss') { if (!F.boss.alive || F.boss.yielded) { winFight(); return; }
    if (st.adds && (F.wt += dt) > 14) { F.wt = 0; if (alive < 4) { const A = typesOf(st.adds); for (let i = 0; i < 2; i++) { const e = mob(A[(rnd() * A.length) | 0], F, F.p - 1.5, { rank: 0 }); if (e) F.foes.push(e); } } } }
  else if (st.k === 'wave') { if (F.stand && F.t >= F.stand) { winFight(); return; } if (F.left > 0 && alive < (F.keep || st.n) && (F.kt = (F.kt || 0) - dt) <= 0) { F.kt = F.stand ? 1.4 : .6; if (!F.stand) F.left--; if (waveMob(F.p - .4 + rnd() * .5)) alive++; }
    if (!alive && !F.left) { F.wt += dt; if (F.wave >= st.waves) { if (F.wt > .8) winFight(); } else if (F.wt > 2.5) { F.wt = 0; nextWave(); } } else F.wt = 0; }
  else if (st.k === 'hold') {
    if (d < 7.5) F.hold += dt; else if (F.t % 3 < dt) toast('你離開了陣位，靈息停滯。');
    if (F.hold >= st.sec) { winFight(); return; }
    F.wt -= dt; if (F.wt <= 0 && alive < 5) { F.wt = st.gap || 13; const T_ = typesOf(st.mix); for (let i = 0; i < (st.n || 2); i++) { const e = mob(T_[(rnd() * T_.length) | 0], F, F.p - .8); if (e) F.foes.push(e); } }
    if ((F.fx = (F.fx || 0) - dt) <= 0) { F.fx = 1.4; try { XX.fx.ring({ x: F.x, y: F.y + .1, z: F.z, r: 7.5, element: 'holy_zen', dur: 1.4, a: .7 }); } catch (er) { /* fx */ } }
  } else if (st.k === 'escort') {
    const f = F.fig, b = place(st.path[F.pi]);
    const part = F.dist / Math.max(1, F.len), want = (F.seg + 1) / (st.amb + 1);
    if (F.seg < st.amb && part >= want) { F.seg++; const T_ = typesOf(st.mix); for (let i = 0; i < (st.n || 3); i++) { const e = mob(T_[(rnd() * T_.length) | 0], f, F.p - .4, { r0: 8, r1: 12 }); if (e) F.foes.push(e); } toast('有埋伏！護住' + st.npc + '！'); f.mv = 0; }
    else if (!alive && d < 17) { const dx = b.x - f.x, dz = b.z - f.z, q = hyp(dx, dz), s = Math.min(q, 3.9 * dt); if (q < 1.2) { F.pi++; if (F.pi >= st.path.length) { winFight(); return; } } else { f.x += dx / q * s; f.z += dz / q * s; f.y = XX.groundY(f.x, f.z, f.y + 1.5); f.yaw = Math.atan2(dx, dz); f.mv = .7; F.dist += s; } }
    else f.mv = 0;
    ZONE.x = f.x; ZONE.z = f.z;
  }
}
XX.on('playerDead', () => { if (FIGHT && !FIGHT.duel) setTimeout(() => FIGHT && failFight('力戰不敵。'), 50); });
let DU = null;
XX.on('respawn', () => { try { if (FIGHT && !FIGHT.duel) failFight('力戰不敵。'); if (RUN) endRun(false); } catch (e) { XX.logErr('saga.respawn', e); } });   // ticks pause while dead: clear the fight on revival
function startDuel(id) {
  const q = QI[id], st = stepOf(id), c = place(st.at); if (!RL || !RL.startCustomDuel || DU) return false;
  const defs = st.foes.map((f, i) => { const n = typeof f === 'string' ? f : f.name, l = typeof f === 'string' ? lookOf(f) : f; return Object.assign({ ch: '請賜教。', yl: '……我輸了。', win: '再練練吧。' }, l, typeof f === 'object' ? f : {}, { name: n, title: l.title || '', kit: l.kit || 'sw', p: lvOf(q) + (f.dp != null ? f.dp : .6), named: st.foes.length === 1 || !!f.named, hpK: (f.hpK || (st.foes.length === 1 ? 2.8 : 2.2)) * TUNE.duelHp, atkK: f.atkK || (st.foes.length === 1 ? .7 : .6), offA: (i - (st.foes.length - 1) / 2) * .8, dist: 7 }); });
  FIGHT = { q: id, st, kind: 'duel', duel: true, x: c.x, y: c.y, z: c.z, foes: [], t: 0, hp: 100 }; ZONE.x = c.x; ZONE.z = c.z; showNodes(true);
  const end = () => { DU = null; if (FIGHT && FIGHT.duel) FIGHT = null; DIRTY = true; };
  const rs = RL.startCustomDuel(defs, { arena: { x: c.x, y: XX.groundY(c.x, c.z, c.y + 2), z: c.z, r: 24 }, curtain: { team: !!st.team, mood: st.curtain }, tokens: st.foes.length > 1 ? 2 : 1, banner: [q.name, defs.map(d => d.name).join('・')],
    onWin: () => { end(); if (stepOf(id) === st) advance(id); }, onLose: () => { end(); if (st.any && stepOf(id) === st) { toast(st.any); advance(id); } else toast('敗下陣來，調息後再試。'); } });      // any：輸了也算
  if (!rs) { FIGHT = null; toast('此刻無法對決。'); return false; }
  for (const e of rs) wear(e, e.rd.mask);
  DU = rs; FIGHT.foes = rs; return true;
}

// =====================================================================================================
// 7. 同行的同門：跟隨、助戰（不會倒下；對決時退到一旁）
// =====================================================================================================
const MATES = [], COMP = {};                    // COMP: name → until (s) — 邀來同行的人
function mkFig(name, p, o) {
  const l = lookOf(name), f = ES.figure(Object.assign({ T: { model: 'human', hover: 0, far: 130 }, x: p.x, y: p.y, z: p.z, yaw: p.yaw || 0, r: .42, h: 1.75, look: l.look, glow: 0, pose: 'idle', sc: l.sc || 1 }, o));
  f.name = name; f.title = l.title || ''; f.sagaFig = 1; const wr = XX.wei && XX.wei.wears && XX.wei.wears(name); if (wr) f.who = wr; ES.figures.push(f); return f;
}
/** 披著別人的皮：as＝看起來是誰（49 的代號，或只有遠看模型的名字），底下是 under。揭下來時碎紙四散，露出本來的樣子 */
function wear(f, m) { if (!f || !m || !m.as) return f; f.guise = m.as; f.under = m.under || 'huapi'; f.look0 = f.look; if (LOOK[m.as]) f.look = LOOK[m.as][1]; return f; }
function shed(f, to) {
  if (!f || !f.guise) return; f.guise = to || null; f.under = null; f.look = f.look0 || f.look;
  for (let i = 0; i < 34; i++) { const a = rnd() * 6.28, s = .5 + rnd() * 1.6; spawnPart(f.x + Math.sin(a) * .2, f.y + .5 + rnd() * 1.2, f.z + Math.cos(a) * .2, Math.sin(a) * s, .8 + rnd() * 1.4, Math.cos(a) * s, i % 3 ? [.93, .89, .80] : [.82, .72, .62], .05, .8 + rnd() * .5, 1.4 + rnd(), 1); }
  try { XX.fx.burst(f.x, f.y + 1.2, f.z, 1.8, 'poison_yin', .8); } catch (e) { /* fx */ }
}
function rmFig(f) { f.dead = true; f.hide = true; const i = ES.figures.indexOf(f); if (i >= 0) ES.figures.splice(i, 1); }
function wantMates() {
  const id = cur(), q = id && QI[id], st = id && stepOf(id); let m = !q || !(q.early || inLower() || q.ch >= 4 || st && st.mate !== undefined || XX.wei && XX.wei.on) ? [] : st && st.mate !== undefined ? st.mate : q.mate; m = (typeof m === 'function' ? m(Z().fl) || [] : m || []).map(tn);
  for (const n in COMP) { if (COMP[n] < now()) { delete COMP[n]; toast(n + '：「就送到這裡，改日再同行。」'); } else if (m.indexOf(n) < 0) m = m.concat(n); }
  const F = st && st.foes; if (F) m = m.filter(n => !F.some(f => (typeof f === 'string' ? f : f.name) === n)); m = m.filter(n => !(FIGHT && FIGHT.fig && FIGHT.fig.name === n || RUN && RUN.fig && RUN.fig.name === n || XX.lovers && XX.lovers.taken(n, 3)));      // the one you are to fight does not walk at your side as well
  return m;
}
function syncMates() {
  const w = wantMates();
  for (let i = MATES.length - 1; i >= 0; i--) if (w.indexOf(MATES[i].name) < 0) { rmFig(MATES[i]); MATES.splice(i, 1); }
  w.forEach((n, i) => { if (!MATES.some(f => f.name === n)) { const a = P.yaw + 2.4 + i, f = mkFig(n, { x: P.x + Math.sin(a) * 2.5, z: P.z + Math.cos(a) * 2.5, y: P.y }, { pose: 'guard', glow: .15 }); Object.assign(f, { mate: 1, idx: i, rng: i % 2 === 1 || n === '白芷' || n === '雲裳' || n === '蘇清荷', cd: 1, retarget: 0, tgt: null }); MATES.push(f); } });
}
const mobHp = () => { try { return ES.stats({ hp: 1, atk: 1, def: 1, mdef: 1 }, pP(), false).hp; } catch (e) { return 100; } };
function mateTick(f, dt) {
  f.stT += dt; const calm = FIGHT && FIGHT.duel && !FIGHT.st.team;
  if ((f.retarget -= dt) <= 0 || !f.tgt || !f.tgt.alive) { f.retarget = 1.2; f.tgt = null; if (!calm) { let bd = 24; for (const e of XX.enemies) { if (!e.alive || e.yielded || !(e.aggro || e.rival) || e.kind === 'dummy') continue; const q = hyp(e.x - f.x, e.z - f.z), h = Math.abs((e.y || 0) - f.y); if (h > 5 && h > q) continue; /* 隔著一道崖或城牆：不去 */ const d = hyp(e.x - P.x, e.z - P.z) * .6 + q * .4; if (d < bd) { bd = d; f.tgt = e; } } } }
  const t = f.tgt, fly = P.y - XX.groundY(P.x, P.z, P.y + 1) > 5;      // 站在城牆、石階上不算在飛
  if (hyp(P.x - f.x, P.z - f.z) > 45 || Math.abs(P.y - f.y) > 40) { const a = P.yaw + 2.4 + f.idx; f.x = P.x + Math.sin(a) * 2.5; f.z = P.z + Math.cos(a) * 2.5; f.y = fly ? P.y : XX.groundY(f.x, f.z, P.y + 2); }
  const step = (x, z, sp) => { const dx = x - f.x, dz = z - f.z, d = hyp(dx, dz) || 1, s = Math.min(d, sp * dt); f.x += dx / d * s; f.z += dz / d * s; f.yaw = Math.atan2(dx, dz); f.mv = 1; };
  const ground = () => { const g = XX.groundY(f.x, f.z, f.y + 1.5); f.y = fly && !t ? f.y + (P.y - f.y) * Math.min(1, dt * 3) : f.y + (g - f.y) * Math.min(1, dt * 10); };
  if (f.state === 'windup') { if (f.stT >= f.windDur) { f.state = 'strike'; f.stT = 0; if (t && t.alive) mateHit(f, t); } ground(); return; }
  if (f.state === 'strike') { if (f.stT >= f.actDur) { f.state = 'recover'; f.stT = 0; } return; }
  if (f.state === 'recover') { if (f.stT >= f.recDur) { f.state = 'guard'; f.stT = 0; f.cd = .7 + rnd() * .7; f.cur = null; } return; }
  const post = !t && !FIGHT && NODES_.find(k => k.npc === f.name && !k.mate && hyp(k.x - P.x, k.z - P.z) < 30);      // 這一步要在某處跟他說話：走近時他自己站過去
  if (post && hyp(post.x - f.x, post.z - f.z) < .5) { f.mv = 0; f.state = 'guard'; f.yaw = Math.atan2(P.x - f.x, P.z - f.z); ground(); return; }
  const tr = !t && !post && XX.mz && XX.mz.trail && XX.mz.trail(f, 2.4 + f.idx * 1.3);      // 魔宗登天階：沿著主角走過的路跟（99-rz-mz-8-join.js）
  if (tr) { const d = hyp(tr.x - f.x, tr.z - f.z); if (tr.warp) { f.x = tr.x; f.z = tr.z; f.y = tr.y; } else if (d > .35) step(tr.x, tr.z, clamp(d * 2.4 + 2, 3.2, 12)); else f.mv = Math.max(0, f.mv - dt * 5); f.state = 'guard'; ground(); return; }
  if (!t) { const a = P.yaw + 2.5 + f.idx * .9, x = post ? post.x : P.x + Math.sin(a) * 2.8, z = post ? post.z : P.z + Math.cos(a) * 2.8, d = hyp(x - f.x, z - f.z); if (d > (post ? .1 : f.mv || hyp(P.x - f.x, P.z - f.z) < 1.3 ? .6 : 2.6)) step(x, z, clamp(d * 1.6, 3.2, 26)); else f.mv = Math.max(0, f.mv - dt * 5); f.state = 'guard'; ground(); return; }
  const d = hyp(t.x - f.x, t.z - f.z), reach = (t.r || .6) + (f.rng ? 8 : 1.9);
  if (d > reach) step(t.x, t.z, 7.5);
  else { f.mv = Math.max(0, f.mv - dt * 4); f.yaw = Math.atan2(t.x - f.x, t.z - f.z); if ((f.cd -= dt) <= 0) { f.state = 'windup'; f.stT = 0; f.windDur = .35; f.actDur = .2; f.recDur = .4; f.cur = { anim: f.rng ? 'cast' : 'slash' }; } }
  ground();
}
function mateHit(f, t) {
  const b = XX.ren.cap(f.name), n = Math.max(1, Math.round(mobHp() * .085 * (1 + b / 100) * (.85 + rnd() * .3))), X = XX.fx;
  try { if (f.rng) X.beam({ x0: f.x, y0: f.y + 1.4, z0: f.z, x1: t.x, y1: (t.y || 0) + 1, z1: t.z, w: .4, element: f.name === '白芷' ? 'poison_yin' : f.name === '蘇清荷' ? 'wood' : 'metal', dur: .3, a: 1 }); else X.arc({ x: f.x, y: f.y + 1, z: f.z, yaw: f.yaw, r: 2.3, angle: 110, element: 'metal', dur: .3, a: .9 }); } catch (e) { /* fx */ }
  try { C.damageEnemy(t, n, { element: f.rng ? 'metal' : 'physical', x: f.x, z: f.z, kb: 0, slot: 'ally' }); } catch (e) { XX.logErr('saga.mate', e); }
  if (f.name === '蘇清荷' && PL.hp < PL.hpMax * .7) { PL.hp = Math.min(PL.hpMax, PL.hp + PL.hpMax * .02); }
}

// =====================================================================================================
// 8. 情節節點：這一步要按 F 的東西與臨時人物
// =====================================================================================================
const lone = () => !!(XX.wei && XX.wei.on);      // 圍山裡：平常站著的人都不在，也不給別的差事
const NODES_ = [];                               // { q, key, x, y, z, fig, int, r, label, act }
let RUN = null;                                  // 御劍穿環 / 追逐 in progress
function nodeList() {                            // what the active steps need right now
  const out = [], seen = {};
  const person = (npc, label, act, pose) => { if (seen[npc]) return; const w = who(npc); if (!w.temp && !w.mate) return; seen[npc] = 1; out.push({ key: 'p:' + npc, npc: w.name, mate: w.mate, p: w.pos, face: w.face, pose, r: 3, label, act }); };
  for (const id of actives()) {
    const a = Z().on[id], st = stepOf(id), T0 = QI[id].name; if (!st || lone() && XX.wei.id && id !== XX.wei.id) continue;
    if (talks(st.k)) person(st.npc, () => '交談・' + who(st.npc).name, () => talkTo(st.npc), st.pose);
    else if (st.k === 'look') st.spots.forEach((s, i) => { if (a.v.indexOf(i) >= 0 || (st.seq && i !== a.v.length)) return; out.push({ key: 'l:' + id + i, p: place(s[0]), r: 3.6, glow: 1, model: /箱|匣/.test(s[1]) ? 'chest' : null, label: () => '查看・' + s[1], act: () => lookAt(id, i) }); });
    else if (st.k === 'gather') { const c = place(st.at); for (let i = 0; i < st.n; i++) if (a.v.indexOf(i) < 0) out.push({ key: 'g:' + id + i, p: near(c, i * 3 + 1, st.n * 3 + 1, 7 + (i * 5) % 13), r: 2.6, model: st.model, label: () => (st.verb || '採集') + '・' + st.name, act: () => pick(id, i) }); }
    else if (st.k === 'seq') { const c = place(st.at); st.order.forEach((n, i) => { const j = hash(id + n) % 97 + i * 100, pos = near(c, (i * 3 + (hash(id) % 5)) % st.order.length, st.order.length, 6.5); out.push({ key: 's:' + id + i, p: pos, r: 2.4, glow: a.v.indexOf(i) >= 0 ? 2 : 1, j, label: () => (st.verb || '點亮') + '・' + n, act: () => light(id, i) }); }); }
    else if (st.k === 'fly') { const f = st.path[0]; if (!RUN) out.push({ key: 'f:' + id, p: place(f[0]), r: 4, glow: 1, label: () => '御劍・' + T0, act: () => startRun(id) }); }
    else if (st.k === 'chase') { if (!RUN) out.push({ key: 'c:' + id, npc: st.npc, mask: st.mask, p: place(st.path[0]), r: 7, label: () => '追上・' + st.npc, act: () => startRun(id) }); }
    else if (st.k === 'duel') { const c = place(st.at); st.foes.forEach((f, i) => { const n = typeof f === 'string' ? f : f.name; if (!FIGHT) out.push({ key: 'd:' + id + i, npc: n, mask: f.mask, p: near(c, i, Math.max(3, st.foes.length), st.foes.length > 1 ? 2.4 : .1), r: 4, label: () => '對決・' + n, act: () => startFight(id) }); }); }
    else if (st.k === 'wave' || st.k === 'boss' || st.k === 'hold') { if (!FIGHT || FIGHT.q !== id) out.push({ key: 'w:' + id, p: place(st.at), r: 5, glow: 1, label: () => (st.go || (st.k === 'hold' ? '入陣引氣' : st.k === 'boss' ? '迎戰・' + st.name : '備戰')) + '・' + T0, act: () => startFight(id) }); }
    else if (st.k === 'ext') for (const x of extNodes(id)) { if (x.npc && !/@/.test(x.npc) && isHere(x.npc)) continue; const w = x.npc ? who(x.npc) : null, p = typeof x.p === 'string' ? place(x.p) : x.p || w && w.pos || place(st.at); if (!p) continue; out.push({ key: 'x:' + id + ':' + x.key, mk: x.npc, npc: w ? w.name : null, mate: w && w.mate, p, face: x.face || w && w.face, pose: x.pose, mask: x.mask, model: x.model, r: x.r || (w ? 3 : 3.2), glow: x.glow === undefined ? (w ? 0 : 1) : x.glow, label: () => (w ? '交談・' : '') + lab(x), act: () => { const d = x.act(); if (d && typeof d === 'object' && d.choices) talk(d); } }); }
    else if (st.k === 'escort') { if (!FIGHT || FIGHT.q !== id) out.push({ key: 'e:' + id, npc: st.npc, p: who(st.npc + '@' + st.path[0]).pos, r: 3.4, label: () => '護送・' + st.npc, act: () => startFight(id) }); }
  }
  if (lone()) return out;
  for (const q of available()) if (q.giver.indexOf('@') > 0) person(q.giver, () => '交談・' + who(q.giver).name, () => talkTo(q.giver));
  const away = {}; for (const id of actives()) { const s = stepOf(id); if (s && s.npc) { const i = s.npc.indexOf('@'); if (i > 0 || s.k === 'escort' || s.k === 'chase') away[i > 0 ? s.npc.slice(0, i) : s.npc] = 1; } }   // busy elsewhere
  for (const n in RES) if (!away[n] && (!RES[n].when || RES[n].when(Z().fl, Z()))) out.push({ key: 'r:' + n, npc: n, p: place(RES[n].at), r: 3, res: 1, label: () => '交談・' + n, act: () => talkTo(n) });
  return out;
}
// ---- 由別的檔登記的步驟：XX.saga.kind(名字, 定義)。定義的欄位全部可以省略，介面見 docs/modules/wei.md ----
const KIND = {}, XRT = {}, LOST = { nodes: (id, st) => [{ key: 'lost', p: st.at, label: '看過了，往下走', act: () => { finish(id, st); } }] };      // LOST：沒有人登記、或那份定義一直出錯：讓人走得過去
const isHere = n => !!(FOLK[n] || RES[n]), lab = x => tn(typeof x.label === 'function' ? x.label() : x.label || '查看');
function kind(name, def) { const old = KIND[name]; if (old && old !== def) for (const id in XRT) if (XRT[id].d === old) xstop(id, 'leave'); KIND[name] = def; def.kind = name; DIRTY = true; return def; }
const xdef = id => { const st = stepOf(id), x = XRT[id]; return st && st.k === 'ext' ? x && x.bad ? LOST : KIND[st.ext] || LOST : null; };
function xcall(id, d, m, no, args) { if (!d || typeof d[m] !== 'function') return no; try { return d[m].apply(d, args); } catch (e) { XX.logErr('saga.ext.' + d.kind + '.' + m, e); const x = XRT[id]; if (x && ++x.err > 6) { x.bad = true; DIRTY = true; } return no; } }
const xarg = id => [id, stepOf(id), Z().on[id]];
const extNodes = id => { const d = xdef(id), st = stepOf(id); if (!d) return []; if (st.ext && !KIND[st.ext] && !extNodes['w' + st.ext]) { extNodes['w' + st.ext] = 1; XX.logErr('saga.ext', new Error('unknown step kind ' + st.ext)); } return xcall(id, d, 'nodes', null, xarg(id)) || []; };
const extBusy = id => !!(XRT[id] && xcall(id, xdef(id), 'busy', false, xarg(id)));
function xstop(id, why) { const x = XRT[id]; if (!x) return; delete XRT[id]; if (typeof x.d.stop === 'function') { try { x.d.stop(why, id, x.st, x.a); } catch (e) { XX.logErr('saga.ext.stop', e); } } DIRTY = true; }
function xstopAll(why) { for (const id of Object.keys(XRT)) xstop(id, why); }
function xsync() {                               // 這一步開始了嗎、換了嗎、不在了嗎
  for (const id of Object.keys(XRT)) { const x = XRT[id], a = Z().on[id]; if (a !== x.a || stepOf(id) !== x.st) xstop(id, a && a === x.a ? 'done' : 'leave'); }
  if (PL.dead) return; for (const id of actives()) { const st = stepOf(id); if (!st || st.k !== 'ext' || XRT[id]) continue; const d = KIND[st.ext] || LOST; XRT[id] = { a: Z().on[id], st, d, err: 0 }; xcall(id, d, 'start', 0, xarg(id)); }
}
/** 做完這一步；st 給的話，步驟已經換了就什麼也不做（給晚到的回呼用） */
function finish(id, st) { return !stepOf(id) || st && stepOf(id) !== st ? null : advance(id); }
const xrun = () => { for (const id in XRT) if (extBusy(id)) { const st = stepOf(id); return { k: 'ext', q: id, st, fig: xcall(id, xdef(id), 'fig', null, xarg(id)) }; } return null; };      // XX.saga.run：有一步正忙的時候別人看得到（襲擊、世界首領、秘境都先問它）
XX.on('playerDead', () => xstopAll('dead')); XX.on('state', s => { if (s === 'title') xstopAll('leave'); }); addEventListener('pagehide', () => xstopAll('reload'));

function rebuild() {
  const F = XX.playerFx; if (!F || !F.addInteractable) return;
  const want = nodeList(), keep = {};
  for (const n of want) keep[n.key] = n;
  for (let i = NODES_.length - 1; i >= 0; i--) { const n = NODES_[i], w = keep[n.key]; if (!w || hyp(w.p.x - n.x, w.p.z - n.z) > .5 && !w.mate) { n.off(); if (n.fig && !(XX.nodes && XX.nodes.keep(n.fig))) rmFig(n.fig); NODES_.splice(i, 1); } else { n.glow = w.glow; if (n.mk !== undefined || n.key[0] === 'x') { n.act = w.act; n.o.label = w.label; } n.o.off = w.glow === 2; delete keep[n.key]; } }
  for (const k in keep) {
    const w = keep[k], o = { id: 'saga_' + k, x: w.p.x, y: null, z: w.p.z, r: w.r, prio: w.npc ? 1.3 : 1.5, label: w.label, onInteract: () => { try { nd.act(); } catch (e) { XX.logErr('saga.act', e); } } };
    const nd = { key: k, mk: w.mk, x: w.p.x, y: w.p.y, z: w.p.z, npc: w.npc, mate: w.mate, mask: w.mask, pose: w.pose, model: w.model, face: w.face, glow: w.glow, o, off: null, act: w.act }; nd.off = F.addInteractable(o); NODES_.push(nd);
  }
  showNodes();
}
function showNodes(hide) {                       // figures only while the player is close
  for (const n of NODES_) {
    if (n.mate) { const m = MATES.find(f => f.name === n.npc); if (m) { n.o.x = n.x = m.x; n.o.z = n.z = m.z; n.y = m.y; } continue; }
    if (!n.npc && !n.model) continue;
    const d0 = hyp(n.x - P.x, n.z - P.z), two = n.npc && (MATES.some(f => f.name === n.npc) || XX.lovers && XX.lovers.taken(n.npc, 2) || NODES_.some(k => k !== n && k.npc === n.npc && k.fig && hyp(k.x - P.x, k.z - P.z) < d0));      // 同一個人已經同行、在切磋、或站在更近的一處：這裡不再站一個
    const on = !two && !(hide && n.key[0] === 'd') && hyp(n.x - P.x, n.z - P.z) < 105 && Math.abs(n.y - P.y) < 120;
    if (on && !n.fig) {
      if (n.model) { n.fig = ES.figure({ T: { model: n.model, hover: 0, far: 110 }, x: n.x, y: n.y, z: n.z, yaw: hash(n.key) % 6, r: .4, h: .9, sc: 1.25, glow: .5, nm: String(n.o.label()) }); n.fig.sagaFig = 1; ES.figures.push(n.fig); }
      else n.fig = wear(mkFig(n.npc, { x: n.x, y: n.y, z: n.z, yaw: n.face ? Math.atan2(n.face.x - n.x, n.face.z - n.z) : Math.atan2(P.x - n.x, P.z - n.z) }, { pose: n.pose || (/sword|spear|sabre|daggers/.test(lookOf(n.npc).look) ? 'guard' : 'idle') }), n.mask);
    } else if (!on && n.fig) { rmFig(n.fig); n.fig = null; }
  }
}
function lookAt(id, i) {
  const a = Z().on[id], st = stepOf(id); if (!a || !st || st.k !== 'look' || a.v.indexOf(i) >= 0) return false;
  const s = st.spots[i]; a.v.push(i); const end = a.v.length >= st.spots.length;
  talk({ id: 'saga', seal: '察', name: tn(s[1]), title: QI[id].name, text: tn(s[2]), choices: [{ label: '記下', leave: true, act: () => null }] });
  if (end) advance(id); else save(); return true;
}
function pick(id, i) {
  const a = Z().on[id], st = stepOf(id); if (!a || !st || st.k !== 'gather' || a.v.indexOf(i) >= 0) return false;
  a.v.push(i); const n = NODES_.find(k => k.key === 'g:' + id + i);
  if (n) { try { XX.fx.burst(n.x, n.y + .6, n.z, 1.4, 'wood', .7); } catch (e) { /* fx */ } flt(n.x, n.y + 1.6, n.z, st.name + ' ' + a.v.length + '/' + st.n);
    if (st.amb && a.v.length % st.amb === 0) { const T_ = typesOf(st.mix), q = QI[id]; for (let k = 0; k < 2; k++) mob(T_[(rnd() * T_.length) | 0], n, lvOf(q) - .5, { r0: 5, r1: 8 }); toast('驚動了附近的妖物！'); } }
  if (a.v.length >= st.n) advance(id); else save(); return true;
}
function light(id, i) {
  const a = Z().on[id], st = stepOf(id); if (!a || !st || st.k !== 'seq') return false;
  if (a.v.indexOf(i) >= 0) return false;
  const n = NODES_.find(k => k.key === 's:' + id + i);
  if (i !== a.v.length) { a.v = []; save(); toast('次序錯了，陣光盡滅。' + (st.hint ? '（' + st.hint + '）' : '')); return false; }
  a.v.push(i); if (n) { try { XX.fx.pillar({ x: n.x, y: n.y, z: n.z, r: .8, taper: .5, h: 10, style: 0, element: 'holy_zen', dur: 1.2, a: 1 }); } catch (e) { /* fx */ } }
  if (a.v.length >= st.order.length) advance(id); else save(); return true;
}
// 御劍穿環與追逐
function startRun(id) {
  const st = stepOf(id); if (RUN || !st) return false;
  if (st.k === 'fly') { const pts = st.path.map(p => { const q = place(p[0]); return { x: q.x, z: q.z, y: q.y + p[1], n: q.n }; }); RUN = { q: id, st, k: 'fly', pts, i: 1, t: st.sec || 40 + pts.length * 16 }; toast('穿過光環，' + Math.round(RUN.t) + ' 息之內抵達終點！（空中連按 Space 御劍）'); }
  else { const c = place(st.path[0]); RUN = { q: id, st, k: 'chase', i: 1, t: 0, fig: wear(mkFig(st.npc, c), st.mask) }; toast(st.npc + ' 轉身就跑——追！'); }
  DIRTY = true; return true;
}
function endRun(ok, msg) { const r = RUN; RUN = null; if (!r) return; if (r.fig) rmFig(r.fig); if (msg) toast(msg); DIRTY = true; if (ok && stepOf(r.q) === r.st) advance(r.q); }
function runTick(dt) {
  const r = RUN; if (stepOf(r.q) !== r.st || PL.dead) { endRun(false); return; }
  if (r.k === 'fly') {
    r.t -= dt; const p = r.pts[r.i];
    if (hyp(P.x - p.x, P.z - p.z) < 9 && Math.abs(P.y - p.y) < 13) { r.i++; try { XX.fx.burst(p.x, P.y + 1, p.z, 3, 'holy_zen', 1); } catch (e) { /* fx */ } if (r.i >= r.pts.length) { endRun(true, '御劍而歸，一氣呵成！'); return; } toast('光環 ' + (r.i - 1) + '/' + (r.pts.length - 1)); return; }
    if (r.t <= 0) { endRun(false, '時辰已過，回起點再試一次。'); return; }
    if ((r.fx = (r.fx || 0) - dt) <= 0) { r.fx = .9; try { XX.fx.ring({ x: p.x, y: p.y, z: p.z, r: 8, element: 'holy_zen', dur: 1, a: 1, hdr: 2 }); XX.fx.pillar({ x: p.x, y: p.y - 12, z: p.z, r: 1.4, taper: 1, h: 60, style: 0, element: 'holy_zen', dur: 1.1, a: .8 }); } catch (e) { /* fx */ } }
  } else {
    const f = r.fig, d = hyp(P.x - f.x, P.z - f.z), b = r.i < r.st.path.length ? place(r.st.path[r.i]) : null; r.t += dt;
    if (r.t > 2.5 && d < 2.8) { endRun(true, '追上了！'); return; }
    if (!b) { f.mv = 0; if (d < 6) endRun(true, r.st.npc + ' 力竭停下。'); return; }
    if (d > 70) { f.mv = 0; return; }
    const dx = b.x - f.x, dz = b.z - f.z, q = hyp(dx, dz), s = Math.min(q, (d < 14 ? 7.6 : 5) * dt); if (q < 1.5) { r.i++; return; }
    f.x += dx / q * s; f.z += dz / q * s; f.y = XX.groundY(f.x, f.z, f.y + 2); f.yaw = Math.atan2(dx, dz); f.mv = 1;
  }
}
// the creatures a kill step asks for by name: the spawner keeps two of them in a zone where they live, over and above its normal crowd
ES.wanted = () => { let o = null; for (const id of actives()) { const st = stepOf(id); if (st && st.k === 'kill' && st.at === '*' && st.types) o = (o || []).concat(st.types); } return o; };
XX.on('enemyKilled', e => {
  try {
    if (!e || e.dummy || e.rd || e.saga) return; let r = null, ch = false;
    for (const id of actives()) { const st = stepOf(id); if (!st || st.k !== 'kill') continue; if (st.at === '*') { if (st.types && st.types.indexOf(e.type) < 0) continue; } else { r = r || QZ.at(e.x, e.z, 10); if (!r || r.id !== st.at) continue; } const a = Z().on[id]; a.k++; ch = true; if (a.k >= st.n) advance(id); }
    if (ch) save();
  } catch (er) { XX.logErr('saga.kill', er); }
});

// =====================================================================================================
// 9. 追蹤：任務列、地圖標記、頭頂的！？
// =====================================================================================================
const QO = { stage: 0, title: '', text: '', target: null, progress: null, hidden: false, kind: 'job', chapter: 0, markerName: '' };
function rawTarget(id) {
  const st = stepOf(id), a = Z().on[id]; if (!st) return null; const T_ = (p, h) => (p ? { id: 'saga_' + id + a.s, x: p.x, z: p.z, y: p.y, h: h || 3.2, up: p.up } : null);
  if (RUN && RUN.q === id) return T_(RUN.k === 'fly' ? RUN.pts[RUN.i] : RUN.fig, 2.6);
  if (FIGHT && FIGHT.q === id) return FIGHT.fig ? T_(FIGHT.fig) : null;
  if (st.k === 'ext') {
    const d = xdef(id); if (d.target) { const p = xcall(id, d, 'target', undefined, xarg(id)); if (p !== undefined) return T_(typeof p === 'string' ? place(p) : p, 2.2); }
    let b = null, bd = 1e9; for (const x of extNodes(id)) { if (x.glow === 2 || x.quiet) continue; const p = x.npc ? whoNow(x.npc).pos : typeof x.p === 'string' ? place(x.p) : x.p || place(st.at); if (!p || p.hid) continue; const e = hyp(p.x - P.x, p.z - P.z); if (e < bd) { bd = e; b = p; } } return T_(b || (st.at ? place(st.at) : null), 2.2);
  }
  if (talks(st.k)) return T_(who(st.npc).pos);
  if (st.k === 'look' || st.k === 'gather' || st.k === 'seq') { let b = null, bd = 1e9; const pre = { look: 'l:', gather: 'g:', seq: 's:' }[st.k] + id; for (const n of NODES_) if (n.key.indexOf(pre) === 0 && n.glow !== 2) { const d = hyp(n.x - P.x, n.z - P.z); if (d < bd) { bd = d; b = n; } } if (st.k === 'seq') b = null; return T_(b || place(st.k === 'look' ? st.spots[a.v.length < st.spots.length ? a.v.length : 0][0] : st.at), 1.8); }
  if (st.k === 'realm' || st.k === 'craft') return null;
  if (st.k === 'mj') return XX.mijing ? T_(XX.mijing.gate(st.id)) : null;
  if (st.k === 'kill' && st.at === '*') return st.near && hyp(P.x - place(st.near).x, P.z - place(st.near).z) > 45 ? T_(place(st.near)) : null;
  if (st.k === 'kill') { const r = QZ.region(st.at); if (r && hyp(P.x - r.x, P.z - r.z) <= r.rb) return null; return T_(place(st.at)); }
  return T_(place(st.at || (st.k === 'fly' ? st.path[0][0] : st.path[0])));
}
const nodeNear = p => { let b = null, bd = 1e9; for (const r of QZ.regions) { const d = hyp(r.x - p.x, r.z - p.z); if (d < bd) { bd = d; b = r; } } return b; };
function target(id) {                            // the tracker's arrow; across the cloud layer it points at the way there
  const t = rawTarget(id); if (!t) return { t: null, hint: '' };
  const dst = QM.inPlain(t.x, t.z), low = QM.inPlain(P.x, P.z);
  if (dst && !low) { const n = nodeNear(t); return { t: { id: 'saga_boat', x: W2.POS_BOAT.x, z: W2.POS_BOAT.z, y: W2.POS_BOAT.y, h: 2.8 }, hint: '（按 N 開青州大地圖，' + (XX.boat && XX.boat.have ? '乘「' + XX.boat.name + '」' : '') + '前往「' + (W2.NODES[n.id] || {}).name + '」）' }; }
  if (!dst && low) return { t: null, hint: '（按 N 開青州大地圖，返回「雲夢仙山」）' };
  if (dst && hyp(t.x - P.x, t.z - P.z) > 260) { const n = nodeNear(t); return { t, hint: '（路遠可按 N 傳送至「' + (W2.NODES[n.id] || {}).name + '」）' }; }
  return { t, hint: '' };
}
function line(id) {
  const st = stepOf(id), a = Z().on[id]; if (!st) return ''; let x = '';
  if (st.k === 'kill') x = '（' + Math.min(a.k, st.n) + '/' + st.n + '）';
  else if ((st.k === 'look' && st.spots.length > 1) || st.k === 'gather' || st.k === 'seq') x = '（' + a.v.length + '/' + (st.n || (st.spots || st.order).length) + '）' + (st.k === 'seq' && st.hint ? '　' + st.hint : '');
  if (st.k === 'craft') x = '（' + Math.min(a.k, st.n) + '/' + st.n + '，' + (st.cr === 'forge' ? 'U 煉器' : 'L 煉丹') + '）';
  if (st.k === 'dan' && XX.mijing) x = '　' + XX.mijing.rateText(st.pill);
  if (FIGHT && FIGHT.q === id) { const F = FIGHT; x = F.stand ? '（還要 ' + Math.max(0, Math.ceil(F.stand - F.t)) + ' 息）' : st.k === 'wave' ? '（第 ' + F.wave + '/' + st.waves + ' 波・餘 ' + (F.foes.filter(e => e.alive).length + F.left) + '）' : st.k === 'hold' ? '（' + Math.floor(F.hold) + '/' + st.sec + ' 息）' : st.k === 'escort' ? '（' + Math.round(F.dist / Math.max(1, F.len) * 100) + '%）' : ''; if (st.guard || F.fig) x += '　' + (st.guard || st.npc) + ' ' + Math.ceil(F.hp) + '%'; }
  if (RUN && RUN.q === id && RUN.k === 'fly') x = '（光環 ' + (RUN.i - 1) + '/' + (RUN.pts.length - 1) + '・' + Math.ceil(RUN.t) + ' 息）';
  if (st.k === 'ext') x = xcall(id, xdef(id), 'line', '', xarg(id)) || '';
  return tn(st.t + x);
}
function fill(id) {
  const q = QI[id], t = target(id), a = Z().on[id]; QO.stage = 'saga_' + id + a.s; QO.chapter = QO.stage; QO.target = t.t; QO.markerName = q.name;
  QO.title = q.main ? CN[q.ch][0] + ' 第' + q.no + '回・' + q.name : '支線・' + q.name; QO.text = line(id) + t.hint; return QO;
}
function mainQuest() {                           // XX.ch2.quest(): the chapter's line for the HUD
  if (!started()) return null; const c = chNow(); if (c && Z().on[c.id]) return fill(c.id);
  QO.stage = QO.chapter = 'saga_end'; const e = theEnd(); QO.title = e[0] + (e[1] === '未完待續' ? '・未完待續' : '・終'); QO.text = e[2]; QO.target = null; QO.markerName = ''; return QO;
}
const q0 = TL.quest, m0 = TL.markers, MK = [];
TL.quest = function () {
  try {
    const z = live() ? Z() : null;
    if (z) {
      if (z.track && XX.qzCity && XX.qzCity.state().track) z.track = null;          // a city job was chosen last
      if (z.track && stepOf(z.track)) return fill(z.track);
      if (z.goto && QI[z.goto] && open(QI[z.goto])) { const g = QI[z.goto], w = who(g.giver); if (w.pos) { QO.stage = 'saga_go' + g.id; QO.title = '尋訪・' + g.name; const up = w.pos.up, low = QM.inPlain(P.x, P.z), n = !up && nodeNear(w.pos); QO.text = '去找' + w.name + '談談' + (up ? (low ? '（按 N 返回雲夢仙山）' : '') : low ? '' : '（按 N 前往「' + (W2.NODES[n.id] || {}).name + '」）'); QO.target = !!up === !low ? { id: 'saga_go', x: w.pos.x, z: w.pos.z, y: w.pos.y, h: 3.2 } : null; QO.markerName = g.name; return QO; } }
    }
  } catch (e) { XX.logErr('saga.quest', e); }
  return q0.apply(this, arguments);
};
TL.markers = function () {
  const base = m0.apply(this, arguments); if (!live()) return base;
  try {
    MK.length = 0; const q = TL.quest(), mine = q === QO; if (mine && q.target) MK.push({ kind: 'quest', x: q.target.x, z: q.target.z, name: q.markerName || q.title });
    for (const m of base) if (!(mine && m.kind === 'quest')) MK.push(m);
    const low = QM.inPlain(P.x, P.z); let n = 0;
    for (const k in MARK) { const m = MARK[k]; if (n >= 14 || !m.pos || !!m.pos.up === low || hyp(m.pos.x - P.x, m.pos.z - P.z) > 420) continue; if (mine && q.target && hyp(q.target.x - m.pos.x, q.target.z - m.pos.z) < 2) continue; MK.push({ kind: 'rumor', x: m.pos.x, z: m.pos.z, name: m.g + m.name }); n++; }
    return MK;
  } catch (e) { XX.logErr('saga.markers', e); return base; }
};
// 青州大地圖上的任務標記
if (QZ.paintMap) {
  const p0 = QZ.paintMap;
  QZ.paintMap = function (g, sx, sy) {
    const r = p0.apply(this, arguments);
    try { if (live()) { const dot = (p, t, c) => { if (!p || !QM.inPlain(p.x, p.z)) return; const m = QZ.mapXY(p.x, p.z), K = XX.mapInk; if (K && K.note) K.note('', m.x * sx, m.y * sy, c, { k: t === '◆' ? 'quest' : 'rumor' }); };
      for (const k in MARK) dot(MARK[k].pos, MARK[k].g, '#2d6a5a'); const c = cur(); if (c) dot(rawTarget(c), '◆', '#b23a2c'); } } catch (e) { XX.logErr('saga.paint', e); }
    return r;
  };
}
const MARK = {};                                 // npc string → { g:'！'|'？', name, pos }
// 記號底下一定要有人：正等著你的人不分日夜都留在原處；還沒接的，等他出門才標
const STAY = new Set();
// 這個人此刻的身體：正同行、切磋或在劇情別處時是那一個（moved）；被別的任務請走時，原位沒有人（hid）
function whoNow(npc) {
  const w = who(npc); if (!w.pos || w.temp || w.mate) return w;
  const f = XX.lovers && XX.lovers.taken(w.name); if (f) { if (hyp(f.x - w.pos.x, f.z - w.pos.z) > 3) { w.pos = { x: f.x, y: f.y, z: f.z, up: w.pos.up }; w.moved = true; } else if (w.pos.hid) w.pos.hid = false; return w; }
  if (w.res) { const r = RES[w.name]; let hid = !!(r.when && !r.when(Z().fl, Z())); for (const id of actives()) { const s = stepOf(id); if (s && s.npc && (s.npc.startsWith(w.name + '@') || s.npc === w.name && (s.k === 'escort' || s.k === 'chase'))) hid = true; } if (hid) w.pos = Object.assign({}, w.pos, { hid }); }
  return w;
}
function marks() {
  for (const k in MARK) delete MARK[k]; for (const r of STAY) r.stay = false; STAY.clear(); if (!live()) return;
  if (!lone()) for (const q of available()) { const w = whoNow(q.giver); if (w.pos && !w.pos.hid && !w.moved) MARK[q.giver] = { g: '！', name: w.name, pos: w.pos }; }
  { const n = !lone() && XX.shifu && XX.shifu.mark && XX.shifu.mark(); if (n) { const w = whoNow(n); if (w.pos && !w.pos.hid) MARK[n] = { g: '！', name: n, pos: w.pos }; } }      // 師父有事找你（99-zs-shifu）
  for (const id of actives()) for (const x of extNodes(id)) if (x.npc && !x.quiet) { const w = whoNow(x.npc); if (w.pos && !w.pos.hid) { if (w.pos.rec) { w.pos.rec.stay = true; STAY.add(w.pos.rec); } MARK[x.npc] = { g: '？', name: w.name, pos: w.pos }; } }
  for (const id of actives()) { const s = stepOf(id); if (s && talks(s.k)) { const w = whoNow(s.npc); if (w.pos && w.pos.rec) { w.pos.rec.stay = true; STAY.add(w.pos.rec); } if (w.pos) MARK[s.npc] = { g: '？', name: w.name, pos: w.pos }; } }
}
const css = document.createElement('style');
css.textContent = '#sagaTags{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:-1}#sagaTags div{position:absolute;left:0;top:0;text-align:center;white-space:nowrap;color:#fff6e2;font:600 13px/1.25 "Noto Serif TC","Songti TC",serif;text-shadow:0 0 3px #000,0 1px 3px #000}#sagaTags small{display:block;font-size:10.5px;font-weight:500;color:#e2d3ac}#sagaTags b{display:block;font-size:26px;line-height:1;color:#ffd86b}#sagaTags .q b{color:#8ff0c8}#sagaTags .m{color:#bfe8d8}' +
  '#xxSaga{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(760px,94vw);max-height:86vh;display:none;flex-direction:column;z-index:60;background:rgba(24,20,16,.96);color:#f1e6cc;border:1px solid rgba(226,184,76,.5);border-radius:10px;font:14px/1.6 "Noto Serif TC","Songti TC",serif;box-shadow:0 12px 40px rgba(0,0,0,.6)}#xxSaga.on{display:flex}' +
  '#xxSaga header{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid rgba(226,184,76,.3)}#xxSaga header b{flex:1;font-size:17px;color:#ffe7a6}#xxSaga nav{display:flex;gap:4px;padding:8px 14px 0;flex-wrap:wrap}#xxSaga button{font:inherit;color:#f1e6cc;background:rgba(255,216,107,.1);border:1px solid rgba(226,184,76,.4);border-radius:6px;padding:4px 12px;min-height:32px;cursor:pointer}#xxSaga button:hover,#xxSaga button.on{background:rgba(255,216,107,.3)}#xxSaga button:focus-visible{outline:2px solid #ffd86b}' +
  '#xxSaga main{overflow:auto;padding:10px 14px 14px;flex:1}#xxSaga section{padding:9px 0;border-bottom:1px solid rgba(255,240,210,.1)}#xxSaga h4{margin:0;font-size:15px;color:#ffe7a6;display:flex;gap:8px;align-items:center;flex-wrap:wrap}#xxSaga h4 span{flex:1;min-width:140px}#xxSaga h4 button{font-size:12.5px;padding:2px 10px;min-height:28px}#xxSaga p{margin:3px 0 0;color:#d9cba8;white-space:pre-line}#xxSaga em{font-style:normal;color:#a99a76;font-size:12.5px}#xxSaga h3{margin:12px 0 2px;color:#cfa94a;font-size:14px}#xxSaga .bar{height:6px;border-radius:3px;background:rgba(255,255,255,.12);margin-top:5px}#xxSaga .bar i{display:block;height:100%;border-radius:3px;background:linear-gradient(90deg,#9fc8b0,#ecd391)}';
document.head.appendChild(css);
const box = document.createElement('div'); box.id = 'sagaTags'; const TAG = {};
function tags() {
  if (!box.parentNode) { const hud = document.getElementById('xh'); if (!hud) return; hud.insertBefore(box, hud.firstChild); }
  const M = typeof VP !== 'undefined' ? VP : null, r = M ? XX.canvasRect() : null, L_ = {};
  if (r && XX.state === 'play') {
    for (const k in MARK) { const p = whoNow(k); L_[k] = { p: p.pos, g: p.pos && p.pos.hid || p.moved && MARK[k].g === '！' ? '' : MARK[k].g, nm: p.temp || p.res ? p.name : '' }; }
    for (const n of NODES_) if (n.npc && !n.mate && n.fig) { const k = n.mk || n.key.slice(2); if (!L_[k]) L_[k] = { p: n, g: '', nm: n.npc }; }
    for (const m of MATES) if (!L_[m.name + '@mate']) L_['m' + m.name] = { p: m, g: '', nm: m.name, m: 1 }; else L_[m.name + '@mate'].p = m;
    if (!lone()) for (const f of TAGSRC) for (const t of f()) if (!L_[t.nm]) L_['t' + t.nm] = { p: t.p, g: '', nm: t.nm }; else if (!L_[t.nm].nm) { L_[t.nm].nm = t.nm; }
    if (FIGHT && FIGHT.fig) L_.esc = { p: FIGHT.fig, g: '', nm: FIGHT.fig.name }; if (RUN && RUN.fig) L_.run = { p: RUN.fig, g: '◆', nm: RUN.fig.name };
  }
  for (const k in TAG) if (!L_[k]) { TAG[k].el.remove(); delete TAG[k]; }
  for (const k in L_) {
    const l = L_[k], p = l.p && l.p.rx || l.p; let t = TAG[k], vis = false;
    if (p && !(XX.duelRing && XX.duelRing.on && (!l.m || XX.duelRing.bars(p)))) {      // [97-a-duelring] 卷幕外的人不掛名字
      const d = hyp(p.x - P.x, p.z - P.z), far = l.g ? 75 : 26;
      if (d < far && Math.abs(P.y - p.y) < 40) {
        const x = p.x, z = p.z, y = p.y + (l.nm ? 2.05 : 2.75), w = M[3] * x + M[7] * y + M[11] * z + M[15];
        if (w > .3) { const nx = (M[0] * x + M[4] * y + M[8] * z + M[12]) / w, ny = (M[1] * x + M[5] * y + M[9] * z + M[13]) / w;
          if (Math.abs(nx) < 1 && Math.abs(ny) < 1) { vis = true; if (!t) { t = TAG[k] = { el: document.createElement('div'), key: '' }; box.appendChild(t.el); }
            const key = l.g + (d < 26 ? l.nm + ((XX.people && XX.people.titleOf(l.nm)) || '') : ''); if (t.key !== key) { t.key = key; t.el.className = l.g === '？' ? 'q' : l.m ? 'm' : ''; t.el.innerHTML = (l.g ? '<b>' + l.g + '</b>' : '') + (d < 26 && l.nm ? l.nm + '<small>' + ((XX.people && XX.people.titleOf(l.nm)) || lookOf(l.nm).title || '') + '</small>' : ''); }
            t.el.style.transform = 'translate(' + (r.left + (nx * .5 + .5) * r.width).toFixed(1) + 'px,' + (r.top + (.5 - ny * .5) * r.height).toFixed(1) + 'px) translate(-50%,-100%)'; t.el.style.opacity = clamp((far - d) / (far * .25), 0, 1).toFixed(2); } }
      }
    }
    if (t && t.vis !== vis) { t.vis = vis; t.el.style.display = vis ? '' : 'none'; }
  }
}

// =====================================================================================================
// 10. 任務錄（Y）
// =====================================================================================================
let JE = null, tab = 'main';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TABS = [['main', '主線'], ['today', '今日'], ['on', '進行中'], ['open', '可接'], ['folk', '人緣冊'], ['done', '已成']], TAGSRC = [];
function sect(q, extra, btn) { return '<section><h4><span>' + esc(q.name) + '</span>' + (btn || '') + '</h4><p>' + extra + '</p></section>'; }
const VIEW = {
  main() {
    const z = Z(), c = chNow(); let h = '';
    if (c && z.on[c.id]) h += '<h3>' + esc(CN[c.ch][0] + CN[c.ch][1] + '　' + c.vol) + '</h3>' + sect({ name: '第' + c.no + '回　' + c.name }, esc(line(c.id)) + '\n<em>' + esc(c.sum || '') + '　（' + (z.on[c.id].s + 1) + '/' + c.steps.length + '）</em>', z.track ? '<button data-a="track" data-i="">追蹤主線</button>' : '<em>追蹤中</em>');
    if (z.m >= MAIN.length && MAIN.length) { const e = theEnd(); h += '<h3>' + esc(e[0]) + '</h3>' + sect({ name: e[1] }, esc(e[2].replace(/（按 Y.*?）/, '。'))); }
    for (const n in CH) { const L_ = CH[n].filter(q => z.done[q.id]); if (L_.length) h += '<h3>' + CN[n][0] + '・已歷 ' + L_.length + (+n === 4 && !CH4_FULL ? '' : '/' + CH[n].length) + ' 回</h3>' + L_.map(q => sect({ name: '第' + q.no + '回　' + q.name }, esc(q.sum || ''))).join(''); }
    if (!h && XX.touchUI) { const q = XX.townLife && XX.townLife.quest && XX.townLife.quest(); if (q && !q.hidden && q.text) h = sect({ name: q.title || '主線' }, esc(XX.hud.noKeys(q.text))) + '<p>完成第一章《天梯問道》後，宗門會派你下山。</p>'; }      // the phone's quest line opens this page
    return h || '<p>完成第一章《天梯問道》後，宗門會派你下山。</p>';
  },
  on() {
    const z = Z(); let h = actives().filter(id => QI[id].side).map(id => sect(QI[id], esc(line(id)) + '\n<em>' + esc(QI[id].line + '・酬謝：' + rwText(QI[id])) + '</em>', (z.track === id ? '<em>追蹤中</em>' : '<button data-a="track" data-i="' + id + '">追蹤</button>') + '<button data-a="drop" data-i="' + id + '">放棄</button>')).join('');
    const c = XX.qzCity; if (c) h += c.active().map(id => sect(c.quests[id], esc(c.line(id)) + '\n<em>青州城差事</em>', c.state().track === id ? '<em>追蹤中</em>' : '<button data-a="city" data-i="' + id + '">追蹤</button>')).join('');
    return h || '<p>身上沒有支線差事。看看「可接」有誰需要幫忙。</p>';
  },
  open() {
    const by = {}; for (const q of available()) (by[q.line] || (by[q.line] = [])).push(q); let h = '';
    for (const l in by) h += '<h3>' + esc(l) + '</h3>' + by[l].map(q => { const w = who(q.giver), p = w.pos, n = p && !p.up && nodeNear(p), tn = p && p.up && XX.world.town && XX.world.town.isTown && XX.world.town.isTown(p.x, p.z); return sect(q, esc(w.name + '・' + (tn ? '煙雨鎮' : p && p.up ? '雲夢仙山' : n ? '近「' + (W2.NODES[n.id] || {}).name + '」' : '')) + '\n<em>酬謝：' + esc(rwText(q)) + '</em>', '<button data-a="goto" data-i="' + q.id + '">指引</button>'); }).join('');
    const c = XX.qzCity; if (c && started()) { const L_ = c.available(); if (L_.length) h += '<h3>青州城差事</h3>' + L_.map(id => sect(c.quests[id], esc((c.npcs[c.quests[id].giver] || {}).name || '懸賞榜'))).join(''); }
    return h || '<p>眼下沒有人需要幫忙。推進主線後會有新的委託。</p>';
  },
  today() { return XX.today ? XX.today.view(sect, esc) : ''; },
  folk() { return XX.people ? XX.people.journal(sect, esc) : ''; },
  done() { const z = Z(), L_ = SIDE.filter(q => z.done[q.id]); return '<p>支線 ' + L_.length + '/' + SIDE.length + '</p>' + L_.map(q => sect(q, '<em>' + esc(q.line) + '</em>')).join('') + (XX.fuben ? XX.fuben.journal(sect, esc) : ''); }
};
function renderJ() { JE.querySelector('nav').innerHTML = TABS.map(t => '<button data-t="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + t[1] + (t[0] === 'on' ? ' ' + actives().filter(i => QI[i].side).length : t[0] === 'open' ? ' ' + available().length : '') + '</button>').join(''); JE.querySelector('main').innerHTML = VIEW[tab](); }
function openJ(t) {
  if (!JE) {
    JE = document.createElement('div'); JE.id = 'xxSaga'; JE.setAttribute('role', 'dialog'); JE.setAttribute('aria-label', '任務錄'); JE.innerHTML = '<header><b>任務錄</b><button data-a="walk">前往任務</button><button data-a="close">關閉</button></header><nav></nav><main></main>'; document.body.appendChild(JE);
    for (const ev of ['pointerdown', 'mousedown', 'wheel', 'touchstart']) JE.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    JE.addEventListener('click', e => {
      e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a, i = b.dataset.i;
      if (b.dataset.t) { tab = b.dataset.t; renderJ(); return; }
      if (b.dataset.a === 'ren') { closeJ(); if (XX.renBook) XX.renBook.open(b.dataset.i || ''); return; }
      if (a === 'close') { closeJ(); return; }
      if (a === 'walk') { closeJ(); XX.hud.go('go'); return; }
      if (a && a.indexOf('td-') === 0 && XX.today) { if (XX.today.click(a, i)) closeJ(); else renderJ(); return; }
      if (a && a.indexOf('ppl') === 0 && XX.people) { if (XX.people.click(a, i)) closeJ(); else renderJ(); return; }
      if (a === 'track') { setTrack(i || null); if (XX.qzCity) XX.qzCity.state().track = null; save(); }
      else if (a === 'drop') { if (b.dataset.sure) abandon(i); else { b.dataset.sure = 1; b.textContent = '確定放棄？'; return; } }
      else if (a === 'goto') { const z = Z(); z.track = null; if (XX.qzCity) XX.qzCity.state().track = null; z.goto = i; save(); toast('已標示去處。'); closeJ(); return; }
      else if (a === 'city') { XX.qzCity.state().track = i; Z().track = null; save(); }
      renderJ();
    });
  }
  if (t) tab = t; renderJ(); JE.classList.add('on'); try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* */ }
}
function closeJ() { if (JE) JE.classList.remove('on'); }
const isOpen = () => !!(JE && JE.classList.contains('on'));
addEventListener('keydown', e => {
  if (e.repeat || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
  if (e.code === 'KeyY' && !e.ctrlKey && !e.metaKey && XX.state === 'play') { isOpen() ? closeJ() : openJ(); }
  else if (e.code === 'Escape' && isOpen()) { e.stopImmediatePropagation(); e.preventDefault(); closeJ(); }
}, true);

// =====================================================================================================
// 11. tick
// =====================================================================================================
let tT = 0, fxT = 0;
XX.reg('tick', function sagaTick(dt) {
  if (XX.state !== 'play' || !live()) { if (box.parentNode && box.childElementCount) tags(); return; }
  try {
    if (Z() !== MIG) { xstopAll('leave'); migrate(); } if (LATE && (LATE.t -= dt) <= 0) { const c = LATE.c; LATE = null; if (Z().on[c.id]) intro(c); }
    for (const id in XRT) xcall(id, xdef(id), 'tick', 0, [dt, ...xarg(id)]);
    if (FIGHT) fightTick(dt); if (DU) for (const e of DU) if (e.guise && e.rd.mask && e.guise === e.rd.mask.as && (e.rd.mask.at ? e.hp < e.hpMax * e.rd.mask.at : e.state === 'duel')) shed(e, e.rd.mask.to); if (RUN) runTick(dt); for (const f of MATES) mateTick(f, dt);
    if ((tT -= dt) <= 0 || DIRTY) {
      tT = .5; const d = DIRTY; DIRTY = false; xsync(); syncMates(); marks(); rebuild(); if (d && isOpen()) renderJ();
      for (const id of actives()) {
        const st = stepOf(id); if (!st) { advance(id); continue; }                                 // data shrank since the save
        if (st.k === 'go') { const p = place(st.at); if ((hyp(P.x - p.x, P.z - p.z) < (st.r || 16) || XX.qzWays && XX.qzWays.near(st.at, P.x, P.z)) && Math.abs(P.y - p.y) < 60) advance(id); }      // 到了那地方的泊台或傳送陣也算到了
        else if (st.k === 'realm') { const r = RLM(), s = r && r.state && r.state(); if (s && s.i && s.i.r >= st.r) advance(id); }
        else if (st.k === 'dan') { if (has(st.pill) || immR() >= st.r) advance(id); }
        else if (st.k === 'craft' && st.skip && has(st.skip)) advance(id);
      }
    } else if (MATES.length) showNodes();
    if ((fxT -= dt) <= 0) { fxT = 1.3; let n = 0; for (const k of NODES_) if (k.glow && n < 6 && hyp(k.x - P.x, k.z - P.z) < 60) { n++; try { XX.fx.pillar({ x: k.x, y: k.y, z: k.z, r: k.glow === 2 ? .7 : .4, taper: .7, h: k.glow === 2 ? 9 : 5, style: 0, element: k.glow === 2 ? 'fire' : 'holy_zen', dur: 1.5, a: .75 }); } catch (e) { /* fx */ } } }
    tags();
  } catch (e) { XX.logErr('saga.tick', e); }
}, 'sagaTick');
// a quest whose steps were rewritten (q.rev) moves a half-finished save to the matching step (q.mig: old step → new step)
let MIG = null, LATE = null;                     // MIG：補過檔的那份記錄；LATE：進到遊戲後才報的新章回
function migrate() {
  const z = MIG = Z(); let ch = 0;
  if ((z.cv | 0) < CV) { if (z.done.c3_20) { z.fl.ember0 = 1; if (z.done.p_e5) z.fl.weiL = 1; } z.cv = CV; ch = 1; }      // 只補一次：〈餘燼〉原本看得到的人，第四章寫完之後照樣看得到
  // 主線每一批只在尾端加新的一回。上次走到最後一回的人停在 MAIN 的末端、手上沒有主線：替他把新的一回打開
  if (z.m >= 0 && z.m < MAIN.length && !z.on[MAIN[z.m].id]) { while (z.m < MAIN.length && z.done[MAIN[z.m].id]) z.m++; const c = MAIN[z.m]; if (c && !z.on[c.id]) { z.on[c.id] = fresh(c); LATE = { c, t: 4 }; } ch = 1; }
  if (ch) save(); reshape();
}
function reshape() { const z = Z(); for (const id in z.on) { const q = QI[id], a = z.on[id]; if (q && q.rev && (a.rev || 1) !== q.rev) { a.s = q.mig ? q.mig(a.s | 0) : 0; a.k = 0; a.v = []; a.rev = q.rev; save(); } } }
XX.on('mijingClear', (mid, tier) => { for (const id of actives()) { const st = stepOf(id); if (st && st.k === 'mj' && st.id === mid && tier >= st.tier) advance(id); } });
const triedDan = p => { for (const id of actives()) { const st = stepOf(id); if (st && st.k === 'dan' && st.once && st.pill === p) advance(id); } };
XX.on('danRefine', triedDan);
XX.on('craftDone', d => { if (d) { const R = XX.craft.recipes.find(r => r.id === d.recipeId); if (R) triedDan(R.out); } if (!d) return; const kind = /^alc_/.test(d.recipeId || '') ? 'alc' : /^frg_/.test(d.recipeId || '') ? 'forge' : ''; if (!kind) return; for (const id of actives()) { const st = stepOf(id); if (!st || st.k !== 'craft' || (st.cr || 'alc') !== kind) continue; const a = Z().on[id]; a.k++; if (a.k >= st.n) advance(id); else save(); } });
XX.onReady(function sagaInit() { try { tierName(); migrate(); for (const id in Z().on) if (QI[id] && !stepOf(id)) advance(id); } catch (e) { XX.logErr('saga.init', e); } }, 'sagaInit');

/** 圍山的存檔（第四章共用；見 docs/modules/wei.md）。clue：查奸細的案卷 */
function weiSave() { const f = W2.state.flags, w = f.wei && typeof f.wei === 'object' ? f.wei : f.wei = { v: 1 }; w.aid = w.aid || {}; w.clue = w.clue || {}; w.clue.seen = w.clue.seen || []; w.clue.put = w.clue.put || {}; w.clue.bad = w.clue.bad | 0; if (w.r4) { const r = w.r4; r.lamp = clamp(r.lamp | 0, 0, 4); r.lit = clamp(r.lit | 0, 0, 2); if (!Array.isArray(r.spy)) r.spy = []; } for (const k of ['land', 'nail', 'res']) w[k] = w[k] | 0; return w; }
XX.saga = {
  kind, kinds: KIND, finish, gate: null, hooks: {}, tiered, raw: rawStep, wei: weiSave, CH4_FULL, names: CN, t: tn, dlg, pages, sayAt: talk,
  dsl, kindOf: n => KIND[n], extra: EXTRA, idxOf, blockers: BLOCK, chapters: CH, main: MAIN, sides: SIDE, quests: QI, places: PL_, res: RES, place, who, perks: PERK,
  get state() { return Z(); }, get fight() { return FIGHT; }, get run() { return RUN || xrun(); }, get nodes() { return NODES_; }, get mates() { return MATES; },
  begin, accept, abandon, track: setTrack, advance, available, actives, step: stepOf, cur, line, target, quest: mainQuest, bond: n => XX.ren.cap(n), addBond,
  folk: FOLK, mortal, tagSrc: TAGSRC, comp: COMP, live, joined, fresh, save, setTrack, typesOf,
  companion(n, min) { if (min > 0) COMP[n] = now() + min * 60; else delete COMP[n]; DIRTY = true; },
  open: openJ, close: closeJ, talkTo, dialog: id => stepDlg(id), offer: id => offerDlg(QI[id]), apply,
  // tests / GM: jump to a chapter; finish the current fight; finish the current step the way playing it would
  debugJump(ch, no) { const z = Z(), i = offOf(ch) + (no || 1) - 1; endFight(); xstopAll('leave'); LATE = null; if (RUN) endRun(false); for (const q of MAIN) delete z.on[q.id]; for (let k = 0; k < i; k++) z.done[MAIN[k].id] = 1; z.m = i; const c = MAIN[i]; if (c) { delete z.done[c.id]; z.on[c.id] = fresh(c); } z.track = null; save(); return c && c.name; },
  debugWin() { if (DU) { for (const e of DU.slice()) C.damageEnemy(e, 1e9, {}); return 'duel'; } if (FIGHT) { for (const e of FIGHT.foes) if (e.alive) C.damageEnemy(e, 1e12, { raw: true }); return FIGHT ? FIGHT.kind : 'won'; } return false; },
  // 做完目前這一步（主線，或指定的一條）；c = 有選擇時選第幾個。戰鬥先開打、再把對手打倒，要自己讓時間走一會兒
  debugStep(id, c) {
    id = id || cur(); if (id && stepOf(id) !== rawStep(id) && XX.wei) XX.wei.debug.enter(); const st = id && stepOf(id); if (!st) return false; const a = Z().on[id];
    if (/^(wave|boss|hold|escort|duel)$/.test(st.k)) { if (!FIGHT) startFight(id); if (FIGHT && !FIGHT.duel && FIGHT.left) FIGHT.left = 0; if (FIGHT && FIGHT.stand) { FIGHT.t = FIGHT.stand; return 'fight'; } this.debugWin(); return 'fight'; }
    if (st.k === 'ext') { const d = xdef(id); if (d.win) { xcall(id, d, 'win', 0, xarg(id)); if (stepOf(id) === st) finish(id, st); } else finish(id, st); return 'ext'; }
    if (st.k === 'talk' && st.ch) { const CS = typeof st.ch === 'function' ? st.ch(Z().fl, Z()) : st.ch; if (!(a.c && a.c[0] === a.s)) { a.c = [a.s, c | 0]; apply(CS[c | 0][2]); } }
    if (RUN && RUN.q === id) endRun(false); advance(id); return st.k;
  },
  _int: { extNodes, extBusy, ext: XRT, xstopAll, migrate, padOf, padClamp, spawnAt, mob, mkFig, rmFig, near, lookOf, marks: () => MARK, startFight, startRun, endRun, lookAt, pick, light, rebuild, freeAt, lvOf, winFight, endFight }
};
