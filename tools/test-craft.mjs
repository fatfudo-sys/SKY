// 煉丹煉器的規則測試，不開瀏覽器：真模組＋假核心（craft-lab.mjs）。 node tools/test-craft.mjs [隨機操作次數=5000]
import fs from 'node:fs';
import { lab, rng } from './craft-lab.mjs';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('✗ ' + m); } }, near = (a, b, e, m) => ok(Math.abs(a - b) <= e, m + '（' + a.toFixed(3) + ' 應近 ' + b.toFixed(3) + '）');
const N = +process.argv[2] || 5000, js = JSON.stringify, RICH = L => { L.XX.player.stones = 5e6; L.XX.player.tier = 6; };
const MAXED = { alchemy: { lv: 20, furnaceLv: 5, fire: { lv: 10, xp: 0 } }, forging: { lv: 20, furnaceLv: 5, fire: { lv: 10, xp: 0 } } };

// 1. 成色表的純函式
{ const { XX, errs } = lab({ seed: 1 }), V = XX.vr; ok(!errs.length, '載入無誤：' + errs[0]);
  ok(js(V.pull(10, { 1: 2, 3: 1 }, 8)) === js({ 0: 7, 1: 1 }), '低星先出'); ok(js(V.pull(10, { 1: 2, 3: 1 }, 2, 'high')) === js({ 1: 1, 3: 1 }), '高星先出'); ok(V.pull(10, { 1: 2 }, 3, '1') === null, '指定的星不夠');
  ok(V.pull(5, { 1: 2 }, 2, { 1: 1 }) === null && V.pull(5, { 1: 2 }, 2, { 1: 3, 0: -1 }) === null && V.pull(5, { 1: 2 }, 2, { x: 2 }) === null, '亂寫的組合不收');
  ok(js(V.clean({ 1: 5, 2: 5, 9: 4, 'p:feng': 2, __proto__: 1, a: NaN }, 6)) === js({ 2: 4, 'p:feng': 2 }), '總和不超過實有'); ok(V.clean({ 1: -3, 2: 'x' }, 5) === null && V.clean([1], 5) === null, '壞資料歸零'); }

// 2. 五千次隨機操作：每一步都對帳
{ const L = lab({ seed: 77 }), { XX } = L, TL = XX.townLife, CR = XX.craft, R = rng(5); RICH(L); CR._set(MAXED);
  const mats = [...new Set(CR.allRecipes.flatMap(r => r.mats.map(m => m[0])).concat(Object.keys(XX.craftData.EL_MAT), Object.keys(XX.craftData.FIRE_FUEL)))].filter(i => TL.items[i]), book = {}, pick = a => a[Math.floor(R() * a.length)], sumB = (id, n) => { book[id] = (book[id] | 0) + n; };
  const audit = w => { for (const id in book) if (TL.has(id) !== book[id]) return w + ' ' + id + ' 帳 ' + book[id] + ' 實 ' + TL.has(id); for (const id in TL.state.vr) { const s = XX.vr.sum(TL.state.vr[id]); if (s > TL.has(id) || !s) return w + ' 成色多於數量 ' + id; for (const k in TL.state.vr[id]) if (!XX.vr.allow(id, k) || !(TL.state.vr[id][k] > 0)) return w + ' 壞成色 ' + id + k; } return ''; };
  let bad = '', st = XX.player.stones, stat = {}; const gear0 = () => Object.keys(TL.state.gx).length; let gears = 0;
  const apply = r => { if (r.used) for (const id in r.used) sumB(id, -XX.vr.sum(r.used[id])); if (!r.success) { for (const b of (r.saved || []).concat(r.autoRecycled || [])) sumB(b[0], b[1]); } else if (r.gear) gears++; else sumB(r.outId, r.qty); st -= r.stones; st += r.refundStones || 0; };
  for (let i = 0; i < N && !bad; i++) { const op = pick(['give', 'give', 'give', 'take', 'comb', 'make', 'make', 'make', 'gear', 'gear', 'refine', 'recycle', 'feed', 'save', 'use']); stat[op] = (stat[op] | 0) + 1; let r;
    if (op === 'give') { const id = pick(mats), n = 1 + Math.floor(R() * 9); TL.give(id, n, pick([0, 1, 2, 3, 'p:x', null, { 1: 2, 3: 1 }])); sumB(id, n); }
    else if (op === 'take') { const id = pick(mats), n = 1 + Math.floor(R() * 4); if (TL.take(id, n, pick([null, 'high', '1', '2', { 0: 1, 1: n - 1 }]))) sumB(id, -n); }
    else if (op === 'comb') { const id = pick(mats), c = XX.stars.combine(id, Math.floor(R() * 4), 1 + Math.floor(R() * 3)); if (c.ok) { sumB(id, -2 * c.n); st -= c.stones; } }
    else if (op === 'make' || op === 'gear') { const id = op === 'make' ? pick(CR.recipes).id : CR.gear.rec(pick(CR.gear.cats).id, Math.floor(R() * 5)).id; const ch = { auto: pick(['low', 'high']), assist: pick(['none', 'stones', 'charm']), els: [pick(mats), pick(mats)].slice(0, Math.floor(R() * 3)) }, c0 = TL.has('it_27'), m = CR.make(id, ch, 1 + Math.floor(R() * 8)); for (const x of m.results) { if (ch.assist === 'charm') sumB('it_27', -1); apply(x); } stat.ok = (stat.ok | 0) + m.results.length; }
    else if (op === 'refine') { const w = CR.waste(); if (w.length) { const q = pick(w); r = CR.refine(q.i); if (r.ok) { st -= r.stones; if (r.success) { if (r.gear) gears++; else sumB(r.outId, r.qty); } } } }
    else if (op === 'recycle') { const w = CR.waste(); if (w.length) for (const g of CR.recycle(pick(w).i).got) sumB(g[0], g[1]); }
    else if (op === 'feed') { const id = pick(Object.keys(XX.craftData.FIRE_FUEL)); if (R() < .3) CR._set({ alchemy: Object.assign({}, MAXED.alchemy, { fire: { lv: 1, xp: 0 } }) }); const k = pick(['0', '1', '2']), f = CR.feedFire('alchemy', id, 1 + Math.floor(R() * 5), k); if (f.ok) { sumB(id, -f.n); st -= f.stones; } CR._set(MAXED); }
    else if (op === 'save') { CR.load(); TL.load(); }
    else { const id = pick(['pill_45', 'pill_b2', 'pill_16']); const b = TL.has(id); TL.useItem(id, pick([null, null, '0', '2'])); const d = b - TL.has(id); if (d) sumB(id, -d); if (d < 0 || d > 1) bad = '一次吃了 ' + d; }
    if (CR.waste().length > 60) bad = '廢料架過滿'; bad = bad || audit(op); if (st !== XX.player.stones) bad = bad || op + ' 靈石帳 ' + st + ' 實 ' + XX.player.stones;
}
  ok(!bad, '隨機操作對帳：' + bad); ok(gear0() === gears, '裝備件數 ' + gear0() + '／' + gears); ok(!L.errs.length, '無錯誤 ' + L.errs[0]); console.log('  隨機操作', js(stat), '出爐', gears, '件裝備');
  // 名字：存檔重讀後不變，沒有重複
  const nm = () => Object.keys(TL.state.gx).map(k => TL.items[k].name).join(), a = nm(); TL.load(); ok(a === nm(), '重讀後名字不變'); const L2 = lab({ save: L.store }); ok(Object.keys(L2.XX.townLife.state.gx).map(k => L2.XX.townLife.items[k].name).join() === a, '換一台機器名字不變'); const so = o => js(Object.keys(o).sort().map(k => [k, typeof o[k] === 'object' ? Object.entries(o[k]).sort() : o[k]])); ok(so(L2.XX.townLife.state.bag) === so(TL.state.bag) && so(L2.XX.townLife.state.vr) === so(TL.state.vr), '重讀後數量與成色不變');
  const P = Object.values(TL.state.gx).map(s => s.nm); ok(new Set(P).size === P.length, '行囊裡沒有同名的（' + P.length + ' 件）'); ok(P.every(n => XX.gearName.ok(n) && n.length <= 11), '名字長度與用字'); }

// 3. 舊存檔
{ const old = { alchemy: { lv: 13, xp: 40, totalXp: 9000, furnaceLv: 4, crafted: 88, failed: 12 }, forging: { lv: 5, xp: 3, totalXp: 700, furnaceLv: 2, crafted: 9, failed: 1 }, gearMeta: { eq_wp_01: { qualTier: 2, up: 7 } }, ins: { alc_13: 3 } };
  const L = lab({ save: { craft: old, town: { v: 1, main: 9, bag: { tr_05: 9, pill_45: 4 }, gear: {}, buffs: {} } } }), CR = L.XX.craft, s = CR.state(), TL = L.XX.townLife; ok(s.alchemy.lv === 13 && s.alchemy.xp === 40 && s.alchemy.furnaceLv === 4 && s.alchemy.crafted === 88 && s.forging.lv === 5, '等級、爐、次數不變'); ok(s.gearMeta.eq_wp_01.up === 7 && s.gearMeta.eq_wp_01.qualTier === 2 && s.ins.alc_13 === 3, '淬鍊與火候心得不變');
  ok(s.alchemy.fire.lv === 5 && s.forging.fire.lv === 2, '老師傅的火 ' + s.alchemy.fire.lv + '/' + s.forging.fire.lv); ok(TL.has('tr_05') === 9 && js(TL.mix('tr_05')) === js({ 0: 9 }) && TL.has('pill_45') === 4, '舊材料都是零星'); ok(CR.recState('alc_01').s === 0, '會的丹方零星');
  const lvReq = CR.recipes.filter(r => r.type === 'alchemy' && r.reqLv <= 13).every(r => s.alchemy.fire.lv >= L.XX.craftData.FIRE_GATE[CR.gradeOf(r.id)]); ok(lvReq, '原本煉得動的，火都夠'); for (let lv = 1; lv <= 20; lv++) { const q = CR.sanitize({ alchemy: { lv, furnaceLv: 2 } }); ok(CR.recipes.filter(r => r.type === 'alchemy' && r.reqLv <= lv).every(r => q.alchemy.fire.lv >= L.XX.craftData.FIRE_GATE[CR.gradeOf(r.id)]), lv + ' 級舊存檔的火夠用'); }
  ok(js(CR.sanitize(CR.sanitize(old))) === js(CR.sanitize(old)), '轉換兩次結果一樣'); L.XX.emit('state', 'title'); ok(CR.state().alchemy.lv === 13, '回標題再進不變'); }

// 4. 壞存檔（匯入、雲端）
{ const CR = lab().XX.craft, junk = [null, 5, 'x', [], {}, { v: 2, alchemy: 'a', forging: null }, { v: 2, alchemy: { lv: 1e9, xp: 'NaN', furnaceLv: -4, fire: { lv: 99, xp: Infinity }, pity: -5 }, rec: { alc_01: { s: 77, p: -1 }, '<img>': { s: 1 }, __proto__: { s: 3 } }, waste: [{ r: 'alc_01', t: 9, m: { herb: { 0: 1e9, 1: '2', q: 4 }, '<b>': { 0: 1 } } }, { r: 'nope' }, 7, null], gearMeta: { eq_wp_01: { up: 999, qualTier: 'x' }, bad: 1 }, use: 'zzz', ins: { alc_13: 1e5, x: 2 } }];
  for (const j of junk) { let s = null; try { s = CR.sanitize(j); } catch (e) { ok(false, '壞存檔丟例外 ' + e); continue; } ok(s.alchemy.lv >= 1 && s.alchemy.lv <= 20 && s.alchemy.fire.lv <= 10 && isFinite(s.alchemy.xp) && s.alchemy.pity.length === 6 && s.alchemy.pity.every((v, g) => v >= 0 && v <= (g === 1 || g === 2 ? 20 : 40)) && Array.isArray(s.waste) && (s.use === 'low' || s.use === 'high'), '壞存檔可用'); }
  const s = CR.sanitize(junk[6]); ok(s.rec.alc_01.s === 3 && !s.rec['<img>'] && s.waste.length === 1 && s.waste[0].m.herb[0] === 99 && !s.waste[0].m['<b>'] && s.gearMeta.eq_wp_01.up === 15 && !s.gearMeta.bad && s.ins.alc_13 === 9, '壞欄位各自收住');
  const L = lab({ save: { craft: { v: 2, waste: [{ r: 'alc_01', t: 0, m: { nosuch: { 0: 3 } } }] }, town: { main: 9, bag: { tr_05: 3 }, vr: { tr_05: { 3: 99 }, wood: { 2: 1 }, herb: 'x', gxabc: { 1: 1 } }, bk: { dan_b1: 50 } } } }), TL = L.XX.townLife; ok(js(TL.mix('tr_05')) === js({ 3: 3 }) && !TL.state.vr.wood && !TL.state.vr.herb && !TL.state.vr.gxabc && !TL.state.bk.dan_b1, '壞的成色表'); ok(L.XX.craft.recycle(1).ok && !L.errs.length, '不認得的材料不出錯');
  const G = lab({ save: { town: { main: 9, bag: { gxz1: 1 }, gx: { gxz1: { cat: 'sword', b: 0, g: 1, q: 1, els: [], af: [2], seed: 5, up: 0, src: 'forge', f: 1, ln: 99, px: 999, nm: '<img src=x>' } } } } }), it = G.XX.townLife.items.gxz1; ok(it && !/[<>]/.test(it.name) && it.ln === 3 && !it.perfect, '名字欄被塞壞東西：' + (it && it.name)); }

// 5. 機率：做出來的和說好的一樣
{ const L = lab({ seed: 9 }), { XX } = L, TL = XX.townLife, CR = XX.craft; RICH(L); const mid = { alchemy: { lv: 14, furnaceLv: 4, fire: { lv: 5, xp: 0 }, pity: 0 }, forging: { lv: 16, furnaceLv: 4, fire: { lv: 6, xp: 0 }, pity: 0 } };
  for (const star of [0, 3]) { const c = [0, 0, 0, 0, 0]; let s = 0, pv = null, q = 0; const M = 6000; for (let i = 0; i < M; i++) { CR._set(mid); CR.state(); TL.give('tr_10', 1, star); TL.give('tr_05', 2, star); XX.player.stones = 1e6; pv = pv || CR.preview('alc_14'); const r = CR.make('alc_14').results[0]; if (r.success) { s++; c[r.perfect ? 4 : r.lines]++; q += r.qty; } CR._set({ waste: [] }); }
    near(s / M, pv.success.rate / 100, .02, star + ' 星成功率'); pv.lines.forEach((p, i) => near(c[i] / s, p, .02, star + ' 星 ' + CR.lineNames[i])); near(q / s, 2 + pv.out.extra + pv.lines[4], .03, '每爐份數'); }
  // 五行
  for (const els of [[], ['mt_jp_fire'], ['mt_jp_fire', 'mt_jp_fire', 'mt_jp_fire'], ['mt_jp_fire', 'mt_jp_ice']]) for (const g of [0, 2]) { const has = {}, M = 4000; let two = 0, none = 0, pv = null, bases = new Set(), qual = [0, 0, 0, 0, 0, 0], ok_ = 0; for (let i = 0; i < M; i++) { CR._set(mid); XX.player.stones = 1e6; const r = CR.gear.rec('sword', g); for (const [m, n] of r.mats) TL.give(m, n); for (const e of els) TL.give(e, 1); pv = pv || CR.preview(r.id, { els }); const x = CR.make(r.id, { els, forceRoll: 0 }).results[0]; ok_++; for (const e of x.els) has[e] = (has[e] | 0) + 1; if (x.els.length === 2) two++; if (!x.els.length) none++; bases.add(TL.state.gx[x.outId].b); qual[x.gearQual]++; TL.take(x.outId, 1); }
    near((has.fire | 0) / M, pv.gear.has.fire, .03, 'g' + g + ' ' + els + ' 帶火'); near((has.ice | 0) / M, pv.gear.has.ice, .03, 'g' + g + ' ' + els + ' 帶冰'); near(two / M, pv.gear.dual, .03, '雙屬性'); near(none / M, pv.gear.none, .03, '無屬性'); pv.gear.quals.forEach((q, i) => near(qual[i] / M, q.p, .025, '品質 ' + q.name)); ok(bases.size >= 4, '造型 ' + bases.size + ' 種'); }
  // 火候
  const G14 = CR.gradeOf('alc_14'), full = [0, 7, 7, 7, 7, 7]; full[G14] = 40; CR._set({ alchemy: Object.assign({}, mid.alchemy, { pity: full }) }); TL.give('tr_10', 1); TL.give('tr_05', 2); XX.player.stones = 1e6; const pv = CR.preview('alc_14'); ok(pv.pity.sure && pv.success.rate === 100 && pv.lines[4] === 1, '火候滿時標明必成'); const r = CR.make('alc_14', { forceRoll: 99.9 }).results[0]; ok(r.success && r.perfect && js(CR.state().alchemy.pity) === js(full.map((v, g) => (g === G14 ? 0 : v))) && /^p:/.test(r.key), '火候滿：必成完美，用掉火候'); ok(TL.mix('pill_45')[r.key] >= 3, '完美丹入行囊');
  // 各品各積：煉凡品只動凡品那一格；凡品滿了，別的品階不會跟著必成；器材不積
  { RICH(L); CR._set({ alchemy: mid.alchemy, forging: mid.forging, waste: [] }); const lo = CR.recipes.find(x => x.type === 'alchemy' && !x.tool && CR.gradeOf(x.id) === 1); for (const [m, n] of lo.mats) TL.give(m, n * 60); XX.player.stones = 1e7; for (let i = 0; i < 20; i++) { const x = CR.make(lo.id, { forceRoll: i % 2 ? 0 : 99.9, forceLines: 0 }).results[0]; if (!x || !x.ok) ok(false, '開不了爐 ' + (x && x.reason)); }
    ok(js(CR.state().alchemy.pity) === js([0, 20, 0, 0, 0, 0]), '20 爐凡品只積凡品 ' + js(CR.state().alchemy.pity)); ok(CR.pity(lo.id).sure && !CR.pity('alc_14').sure && CR.pity('alc_14').left === 40, '凡品積滿不能換高階完美'); ok(js(CR.state().forging.pity) === js([0, 0, 0, 0, 0, 0]), '丹與器分開');
    const g2 = CR.gear.rec('sword', 2); for (const [m, n] of g2.mats) TL.give(m, n); XX.player.stones = 1e7; CR.make(g2.id, { forceRoll: 0, forceLines: 1 }); ok(js(CR.state().forging.pity) === js([0, 0, 0, 1, 0, 0]), '煉器按成品的品階積 ' + js(CR.state().forging.pity)); ok(CR.pity(CR.gear.rec('head', 2).id).v === 1 && CR.pity(CR.gear.rec('sword', 1).id).v === 0, '同品不同類共用，不同品不共用'); }
  // 舊存檔的共用點數
  ok(js(CR.sanitize({ v: 2, alchemy: { pity: 50 } }).alchemy.pity) === js([0, 20, 20, 16, 12, 8]) && js(CR.sanitize({ v: 2, alchemy: { pity: [9, 41, -3, 'x', 12] } }).alchemy.pity) === js([0, 20, 0, 0, 12, 0]), '舊火候照舊規則換算，壞值收住'); }

// 6. 丹紋與完美真的有用；成色跟著走
{ const L = lab({ seed: 3 }), { XX } = L, TL = XX.townLife, got = []; XX.combat.usePill = (id, f, k) => { got.push(k); return true; }; XX.DB.pill.pill_14 = XX.DB.pill.pill_14 || { fx: { heal_hp: 1 } };
  TL.give('pill_14', 3, 'p:shuang'); TL.give('pill_14', 1); TL.give('pill_14', 1, 2); TL.useItem('pill_14'); TL.useItem('pill_14'); TL.useItem('pill_14'); ok(js(got) === js([1, 1.25, 1.4 * 1.3]), '先吃低紋，藥效遞增 ' + js(got)); XX.craft.setUseMode('high'); TL.give('pill_14', 1); XX.combat.carriedUse('pill_14'); ok(TL.mix('pill_14')[0] === 1, '改成先吃好的');
  XX.combat.usePill = () => false; const b = js(TL.mix('pill_14')); XX.combat.carriedUse('pill_14'); ok(js(TL.mix('pill_14')) === b, '沒吃成就原樣放回'); TL.give('pill_12', 1, 'p:feng'); XX.combat.usePill = () => true; TL.useItem('pill_12'); ok(TL.state.buffs.pf_feng > 0 && TL.gearMods().physAtk >= 5, '完美丹加乘生效');
  XX.townLife.buffs.t1 = { name: 't', dur: 100, mods: { move: 10 }, desc: '' }; TL.items.pill_b1 = TL.items.pill_b1 || { name: '疾', kind: 'use', buff: 't1' }; TL.items.pill_b1.buff = 't1'; TL.give('pill_b1', 1, 3); TL.useItem('pill_b1'); ok(Math.abs(TL.gearMods().move - 12.5) < .01 && TL.state.buffs.t1 === 130, '增益丹三紋：藥力與時間 ' + TL.gearMods().move + '/' + TL.state.buffs.t1);
  TL.give('pill_01', 1); TL.give('pill_01', 1, 3); const q = XX.pills.brk('pill_01'); ok(q.key === '3' && q.add === 3, '衝關先用三紋'); TL.give('it_25', 3, 2); ok(!TL.state.vr.it_25, '器材沒有星'); TL.give('herb', 1, 'p:feng'); ok(!TL.state.vr.herb, '藥材沒有紋');
  // 裝備器紋
  const GG = XX.gearGen, sp = { cat: 'sword', b: 3, g: 2, q: 2, els: ['fire'], af: [0, 5], seed: 9, up: 0, src: 'forge', f: 1, ln: 0 }, a = GG.make(sp), c = GG.make(Object.assign({}, sp, { ln: 3 })), p = GG.make(Object.assign({}, sp, { ln: 3, px: 10 })); ok(c.atk > a.atk && c.atk <= a.atk * 1.16 && p.lines.length > c.lines.length, '器紋與完美加能力 ' + a.atk + '→' + c.atk); }

// 7. 升星、合成、回收
{ const L = lab({ seed: 4 }), { XX } = L, TL = XX.townLife, CR = XX.craft; RICH(L); const p0 = CR.preview('alc_01'); ok(!CR.raise('alc_01').ok, '沒頁沒熟練升不了'); CR._set({ rec: { alc_01: { s: 0, p: 60 } } }); TL.give('dan_page', 14); ok(CR.raise('alc_01').ok && CR.raise('alc_01').ok && CR.raise('alc_01').ok && !CR.raise('alc_01').ok && TL.has('dan_page') === 0, '三星要 14 頁'); const p1 = CR.preview('alc_01'); ok(p1.success.rate >= p0.success.rate && p1.quality.score === p0.quality.score + 18, '丹方星有用');
  TL.give('tr_05', 9); ok(XX.stars.combine('tr_05', 0, 3).n === 3 && js(TL.mix('tr_05')) === js({ 1: 3 }) && XX.stars.combine('tr_05', 1).ok && !XX.stars.combine('tr_05', 3).ok, '三合一'); ok(!XX.stars.combine('it_25', 0).ok, '器材不能合');
  let g = 0; const M = 3000; for (let i = 0; i < M; i++) { CR._set({ waste: [{ r: 'alc_14', t: 0, m: { tr_10: { 2: 1 }, tr_05: { 0: 2 } } }] }); for (const x of CR.recycle(1).got) g += x[1]; } near(g / M / 3, .4, .02, '回收四成'); }

// 8. 洞府庫房也記得星等
{ const src = fs.readFileSync(new URL('../src/xx/99-rn-home-1-core.js', import.meta.url), 'utf8'); ok(/takeV\(id, n, how\)/.test(src) && /XX\.vr\.clean\(V\[id\]/.test(src), '庫房接上成色表'); }
console.log((fail ? '失敗 ' + fail + '，' : '') + '通過 ' + pass); process.exit(fail ? 1 : 0);
