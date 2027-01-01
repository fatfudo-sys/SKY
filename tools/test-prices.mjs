// 價格檢查：買、賣、換、合成、拆解的每一條路都走一遍，確定沒有一圈能賺錢。不開瀏覽器：真的模組與資料表＋假核心（craft-lab.mjs）。
//   node tools/test-prices.mjs [--src 另一份 src/xx 的路徑] [--all 列出每一條]      有任何一圈賺錢就以 1 結束
//   · 錢一律換成文（1 靈石 = 20 文）。每樣東西的本錢取「任何一天、任何折扣」裡最低的，賣價取最高的：東西放得住，今天買、改天賣也算。
//   · 人物的買賣真的打開對話、按下去、數錢包，交情 0–100 每一點都試；丹道四處抽幾千輪行情、六種銘牌；青州的店照 99-rk-shop-1-list.js 的價。
//   · 換物、合成（照規矩先升三星）、拆解接在一起反覆推，所以好幾步的圈也找得到。
//   · 不算在內：任務、差事、丹單以外的託付（會客亭），以及煉丹煉器（要等級、要成功率，另外列給人看）。
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { lab } from './craft-lab.mjs';
const arg = k => { const i = process.argv.indexOf('--' + k); return i < 0 ? null : process.argv[i + 1] || true; }, ALL = process.argv.includes('--all'), T0 = Date.now(), ST = 20;
const DIR = arg('src') ? pathToFileURL(path.resolve(arg('src')) + '/') : new URL('../src/xx/', import.meta.url), read = f => fs.readFileSync(new URL(f, DIR), 'utf8'), files = fs.readdirSync(DIR).filter(f => f.endsWith('.js')).sort();
let good = 0, bad = 0; const said = new Set(), ok = (c, m) => { if (c) good++; else { bad++; const k = String(m).replace(/\d+/g, '#'); if (!said.has(k)) { said.add(k); console.log('✗ ' + m); } } };

// ---- 1. 把真的模組放進假核心 ----------------------------------------------------------------------------------------------------------------
const L = lab({ src: DIR, seed: 5 }), { XX, hole } = L, TL = XX.townLife, IT = TL.items;
// 別的模組登記的道具：名字、種類、賣價從原始碼讀
for (const f of files) for (const m of read(f).matchAll(/\b(\w+): \{ name: '([^']+)', kind: '(\w+)'([^\n{}]*)/g)) { if (m[2].includes('+')) continue; const s = /\bsell: (\d+)/.exec(m[4]), o = IT[m[1]]; if (!o || o.name === m[1] || !/^(20|21|84|85)/.test(f)) IT[m[1]] = Object.assign({}, o, { name: m[2], kind: m[3] }, s ? { sell: +s[1] } : { sell: o && o.desc ? o.sell : 0 }); }
let bond = 0; const place = () => ({ x: 0, y: 0, z: 0 });
XX.saga = { bond: () => bond, addBond() {}, folk: {}, places: {}, quests: {}, sides: [], main: [], comp: {}, blockers: [], state: { fl: {}, done: {}, on: {} }, joined: () => true, live: () => true, mortal: () => false, apply: () => [], place, companion() {}, save() {}, kind() {}, finish() {}, dsl: new Proxy({ look: {} }, { get: (t, k) => (k in t ? t[k] : () => ({})) }) };
XX.enemySys = { types: new Proxy({}, { get: () => ({}), has: () => true }), figures: [], figure: () => ({}) }; XX.groundY = () => 0; XX.day = { n: 1, isNight: () => false }; XX.route = XX.world.route; XX.qingzhou = undefined;
for (const f of ['53-ren.js', '95-farming.js', '99-zdan.js', '99-zp-1-people.js', '99-zp-2-cast.js', '99-zp-4-realms.js']) L.add(f);
XX.qingzhou = { region: () => ({ x: 0, z: 0 }), people: {} }; L.add('99-zp-6-foundation.js');
const mk = n => Object.assign(Object.create(null), n), B = XX.boat = mk({ fly: { mode: 'dock' }, T: {}, s: { seen: {}, own: { eq: {} } }, have: false }); void B;
{ const s = read('99-zp-7-boat.js'), m = /shen = PE\.add\([\s\S]*?\n  \} \}\);/.exec(s); L.run('(function(){const XX=window.XX,PE=XX.people,B=XX.boat,F=B.fly,K={x:0,y:0,z:0,yaw:0};let shen;' + m[0] + '})()'); }      // 沈千帆：只取他這個人
if (files.includes('98-prices.js')) L.add('98-prices.js'); L.add('99-rk-shop-1-list.js');
const fatal = L.errs.filter(e => !/hole/.test(e)); if (fatal.length) { console.log(fatal.map(e => e.slice(0, 400)).join('\n')); process.exit(2); }
const PE = XX.people, D = XX.dan, CS = XX.cityShop, GG = XX.gearGen, N = id => (IT[id] ? IT[id].name : id);

// ---- 2. 本錢與賣價（文） ----------------------------------------------------------------------------------------------------------------------
const cost = {}, sale = {}, all = {}, paidIn = {}; let nB = 0, nS = 0;
const buy = (id, v, w, cur) => { if (!(v > 0) || !IT[id]) return; nB++; if (!cost[id] || v < cost[id].v) cost[id] = { v, w }; (paidIn[id] = paidIn[id] || {})[cur || '文'] = 1; };
const sell = (id, v, w) => { if (!(v > 0) || !IT[id]) return; nS++; if (!sale[id] || v > sale[id].v) sale[id] = { v, w }; const k = id + '|' + w; if (!(all[k] >= v)) all[k] = v; };
// 鎮上、靈田、葉郎中的拓脈丹、吳貨郎的穿靈鑽、青溪坊市、青州醫館
for (const id in TL.prices) if (IT[id]) buy(id, TL.prices[id], '鎮上'); for (const c of Object.values(XX.farm.crops)) if (c.seed) buy(c.seed, c.seedCost, '靈田');
const num = (f, re) => { const m = re.exec(read(f)); ok(m, f + ' 讀得到價錢 ' + re); return m ? +m[1] : 0; };
buy('fert_spirit', num('95-farming.js', /addCoins\(-(\d+), 'fert_buy'\)/), '靈田'); buy('dt_01', num('99-dantian.js', /const PRICE = (\d+)/), '葉郎中'); buy('yh_drill', num('99-yaohe.js', /DRILL_PRICE = (\d+)/), '吳貨郎');
const market = {}, W = XX.prices ? XX.prices.wares : null, lists = [];      // 新版三處共用 XX.prices.wares；舊版從原始碼讀
if (W) { for (const [f, k] of [['99-qz-market.js', 'clinic'], ['99-qz-market.js', 'goods'], ['99-qz-city.js', 'city']]) { ok(read(f).includes('XX.prices.wares.' + k), f + ' 用共同的價目 ' + k); lists.push(W[k]); } for (const id in XX.prices.single) ok(cost[id] && XX.prices.single[id][0] === cost[id].v, '單件價錢 ' + N(id) + ' 和賣它的模組一樣'); }
else { for (const m of read('99-qz-market.js').matchAll(/shopDlg\('mk_\w+', '.', '[^']+'.*?(\[\[.*?\]\])\)/g)) lists.push(JSON.parse(m[1].replace(/'/g, '"'))); const m = /clinic: \(id, ch\) => \{ for \(const \[it, p\] of (\[\[.*?\]\])\)/.exec(read('99-qz-city.js')); if (m) lists.push(JSON.parse(m[1].replace(/'/g, '"'))); }
ok(lists.length === 3, '坊市兩攤與青州醫館的價目'); for (const L_ of lists) for (const [id, p] of L_) { market[id] = Math.min(market[id] || 1e9, p); buy(id, p * ST, '坊市・醫館', '靈石'); }
// 鎮上什麼都收；田裡的收成有靈獸送貨，至多加三成
for (const id in IT) { const q = IT[id]; if (!q.gen && q.sell && q.kind !== 'quest') sell(id, XX.farm.crops[id] ? Math.round(q.sell * 1.3) : q.sell, '鎮上收購'); }

// 有名有姓的人：交情 0–100，談價打八折與沒談；真的按下去數錢
const purse = () => TL.coins() + ST * XX.player.stones, wallet = () => [TL.coins(), XX.player.stones], coinRow = {}; let nP = 0; TL.addCoins(1e6, 't'); XX.player.stones = 1e6;
for (const n of PE.list) { if (!n.shop && !n.buy) continue; nP++;
  for (const hg of n.name === '石滿倉' ? [0, 80] : [0]) for (bond = 0; bond <= 100; bond++) {
    const fresh = () => { PE.state.d = hg ? { hg } : {}; return PE.shop(n).choices; }; for (const q of n.buy || []) if (!TL.has(q[0])) TL.give(q[0], 1);
    const row = fresh(), nb = (n.shop || []).length; for (let i = 0; i < row.length; i++) { const c = row[i], s = i < nb ? 'b' : /^賣/.test(c.label) ? 's' : ''; if (!s) continue; const id = i < nb ? n.shop[i][0] : (n.buy.find(q => '賣' + N(q[0]) === c.label.replace(/ ×\d+$/, '')) || [])[0]; if (!id || c.disabled) continue; if (s === 's') { const h = TL.has(id); if (!h) TL.give(id, 1); else if (h > 1) TL.take(id, h - 1); }
      const p0 = purse(), w0 = wallet(), h0 = TL.has(id); fresh()[i].act(); const p = purse() - p0, w1 = wallet(), cur = w1[0] !== w0[0] ? '文' : '靈石'; ok(w1[0] === w0[0] || w1[1] === w0[1], n.name + ' 一筆只動一種錢'); ok(TL.has(id) === h0 + (s === 'b' ? 1 : -1), n.name + ' ' + c.label + ' 貨數'); ok(String(c.note).includes(Math.abs(cur === '文' ? w1[0] - w0[0] : w1[1] - w0[1]) + ' ' + cur), n.name + ' ' + c.label + ' 寫的價錢與收付的一樣：' + c.note);
      if (s === 'b') buy(id, -p, n.name, cur); else { sell(id, p, n.name); (coinRow[id] = coinRow[id] || {})[cur] = n.name; } } } }
bond = 0;
// 丹道四處：行情、銘牌、星等；丹單
const star1 = {}, star2 = {}, OD = {}, V = D.venues, stk = v => [].concat(V[v].mats, V[v].pills).map(w => w[0]), sl = {}; for (const v in V) sl[v] = Object.keys(IT).filter(id => !IT[id].gen && D.sellable(v, id)); D.state.sold = {};
for (let b = 0; b <= 5; b++) for (let k = 0, K = b === 5 ? 3000 : 300; k < K; k++) { D.state.b = b; D.state.seed = 1 + k * 7919; for (const v in V) { const u = V[v].cur === '文' ? 1 : ST; for (const id of stk(v)) buy(id, D.buyPrice(v, id) * u, V[v].n, V[v].cur); for (const id of sl[v]) sell(id, D.sellPrice(v, id) * u, V[v].n); } }
for (const v in V) for (const id of stk(v)) if (XX.stars.able(id)) { const u = V[v].cur === '文' ? 1 : ST, lo = cost[id].v; star1[id] = Math.min(star1[id] || 1e9, lo * 1.45); if (V[v].max >= 4) star2[id] = lo * 2.1; void u; }
for (const lv of [1, 8, 20]) { const s = XX.craft._set, p = { lv, furnaceLv: 1, fire: { lv: 1, xp: 0 }, pity: 0 }; if (s) s.call(XX.craft, { alchemy: p }); for (let k = 0; k < 400; k++) { D.state.seed = 3 + k * 104729; D.state.cyc = -1; for (const v in V) for (const o of D.orders(v)) { const q = o.pay * (V[v].cur === '文' ? 1 : ST) / o.n; if (!(OD[o.p] >= q)) OD[o.p] = q; sell(o.p, q, V[v].n + '丹單'); } } }
// 青州的店：每一種行當、每一樣貨；裝備看賣掉與拆開
const shopOf = k => ({ k, id: 'zz' + k, t: CS.KINDS[k], kv: .97, i: 0 }), KIND = Object.keys(CS.KINDS).filter(k => CS.KINDS[k].always || CS.KINDS[k].old), gear = []; let nC = 0;
CS.debugFlush && CS.debugFlush(); for (const k of KIND) { const t = CS.KINDS[k], s = shopOf(k); for (const q of [].concat(t.always || [], t.pool ? t.pool[1] : [], t.old ? [['swordRelic'], ['it_41'], ['tr_20'], ['it_27'], ['fert_spirit'], ['tr_21']] : [])) if (IT[q[0]]) { const p = CS.price(s, q[0], 'buy'); nC++; if (q[0] !== 'cs_zhi') buy(q[0], p.p * (p.cur === '文' ? 1 : ST), '青州' + t.n, p.cur); } if (t.buys) for (const id in IT) if (!IT[id].gen) sell(id, CS.price(s, id, 'sell').p, '青州' + t.n); if (t.gear || t.old) for (let r = 1; r <= 8; r++) for (let d = 1; d <= 8; d++) { XX.player.tier = r; XX.day.n = d; for (const e of CS.stock(s)) if (e.gear) gear.push({ e, c: e.p * (e.cur === '文' ? 1 : ST), n: t.n }); } } XX.player.tier = 1; XX.day.n = 1;
ok(!files.filter(f => /^99-ry-inn/.test(f)).some(f => /TL\.give\(/.test(read(f))), '孫羊正店的酒菜當場吃掉，不進行囊');

// ---- 3. 換物、合成、拆解：一直推到不再變便宜 ----------------------------------------------------------------------------------------------------
const EX = []; for (const n of PE.list) for (const s of n.swap || []) EX.push({ w: n.name, a: s[0], n: s[1], b: s[2], m: s[3] });
{ const s = read('85-town-life.js'); for (const m of s.matchAll(/!take\('(\w+)', (\d+)\)\) return D\.ye[^;]*; give\('(\w+)'\)/g)) EX.push({ w: '葉郎中', a: m[1], n: +m[2], b: m[3], m: 1 }); const f = /TL\.take\('spiritFish', 1\).*?TL\.give\('fert_spirit', (\d+)\)/.exec(read('95-farming.js')); if (f) EX.push({ w: '漚肥', a: 'spiritFish', n: 1, b: 'fert_spirit', m: +f[1] }); ok(EX.filter(e => e.w === '葉郎中').length === 2 && f, '鎮上的兌換'); }
const F = XX.fuseData, U = XX.fuse, INF = { v: Infinity, w: '' }, via = {}; const top3 = id => { const c = (cost[id] || INF).v; if (!(c < 1e9)) return Infinity; const q = s => U.qCost(id, s) * ST, one = Math.min(3 * c + q(1), star1[id] || Infinity), two = Math.min(3 * one + q(2), star2[id] || Infinity); return 3 * two + q(3); };
const lower = (id, v, w) => { if (v < (cost[id] || INF).v - 1e-9) { cost[id] = { v, w }; via[id] = w; return 1; } return 0; }; let rounds = 0, nR = 0;
for (let go = 1; go && rounds < 40; rounds++) { go = 0; for (const e of EX) { const c = cost[e.a]; if (c) go |= lower(e.b, c.v * e.n / e.m, e.w + '：' + N(e.a) + '×' + e.n + ' 換 ' + N(e.b) + '×' + e.m); }
  const T = {}; for (const id in F.GRADE) if (!U.barred(id, 'g')) T[id] = top3(id); for (const r of F.RECIPES) { nR++; go |= lower(r.out, r.in.reduce((a, i) => a + (T[i] == null ? Infinity : T[i]), 0) + U.gCost(r.kind, r.from) * ST, '合成「' + r.name + '」'); }
  for (const kind of ['mat', 'pill']) for (let g = 1; g < 5; g++) { const P = Object.keys(T).filter(id => F.GRADE[id] === g && U.kindOf(id) === kind && T[id] < 1e12).sort((a, b) => T[a] - T[b]); if (!P.length) continue; const any = T[P[0]]; for (const f of kind === 'pill' ? ['pill'] : ['plant', 'ore', 'beast', 'spirit']) { const Q = P.filter(id => kind === 'pill' || F.FAM[id] === f)[0]; const c = f === 'plant' || f === 'pill' ? 3 * any : Q ? 2 * T[Q] + any : Infinity; if (F.PLAIN[f][g + 1]) go |= lower(F.PLAIN[f][g + 1], c + U.gCost(kind, g) * ST, '合成（尋常）'); } } }

// ---- 4. 有沒有哪一圈賺 --------------------------------------------------------------------------------------------------------------------------
const loops = { 買賣: [], 換物與合成: [], 裝備: [] }, seen = new Set(); const f1 = v => +v.toFixed(1);
for (const id in cost) { const s = sale[id], c = cost[id]; if (s && s.v > c.v + 1e-6) loops[via[id] ? '換物與合成' : '買賣'].push(N(id) + '：' + c.w + ' ' + f1(c.v) + ' 文 → ' + s.w + ' ' + f1(s.v) + ' 文'); }
for (const q of gear) { const it = GG.make(q.e.gear), v = XX.gearRefine.salvageGain(q.e.gear).reduce((a, [i, n]) => a + (sale[i] || { v: 0 }).v * n, 0), m = Math.max(it.sell || 0, v); if (m > q.c && !seen.has(q.n)) { seen.add(q.n); loops.裝備.push(q.n + '的' + it.name + '：' + q.c + ' 文 → ' + f1(m) + ' 文'); } }
// 規則本身：店裡用銅錢賣的，人物付銅錢，而且至少低一文
if (XX.prices) { for (const id in coinRow) { const L_ = XX.prices.low(id); ok(!L_ || !(paidIn[id] || {}).文 || !coinRow[id].靈石 || !L_.coin, N(id) + ' 鎮上用銅錢買得到，' + (coinRow[id].靈石 || '') + '卻付靈石'); if (L_ && L_.coin) for (const n of PE.list) if ((n.buy || []).some(q => q[0] === id)) { const v = all[id + '|' + n.name] || 0; ok(v <= L_.v - 1 && v >= Math.floor(.8 * L_.v), N(id) + ' ' + n.name + ' 收 ' + v + '，最低買價 ' + L_.v); } }
  for (const id in cost) if (!via[id]) { const l = XX.prices.low(id); if (l) ok(l.v <= cost[id].v + 1e-6 || /^青州/.test(cost[id].w) && sale[id] == null || cost[id].v >= l.v * .97 - 1, N(id) + ' 規則算的最低買價 ' + l.v + ' 比實際買得到的 ' + f1(cost[id].v) + ' 高（' + cost[id].w + '）'); } }
// 給人看的：煉丹煉器十成成功時賺不賺
const cr = []; for (const r of XX.craft.recipes) { const c = r.stones * ST + r.mats.reduce((a, [i, n]) => a + (cost[i] ? cost[i].v : Infinity) * n, 0), s = sale[r.out]; if (c < 1e9 && s && !IT[r.out].gen && s.v * r.qty > c) cr.push(r.name + ' ' + (s.v * r.qty / c).toFixed(1) + ' 倍'); }

console.log('人物 ' + nP + ' 位（交情 0–100）、買價 ' + nB + ' 筆、賣價 ' + nS + ' 筆、換物 ' + EX.length + ' 條、配方 ' + F.RECIPES.length + ' 方、青州貨品 ' + nC + ' 項與裝備 ' + gear.length + ' 件，推了 ' + rounds + ' 輪');
if (XX.prices) { console.log('人物的收價（文）：' + ['boarHide', 'spiderSilk', 'harePelt', 'mt_sand', 'herb', 'tr_01', 'honeysuckle', 'bamboo', 'wood', 'toadVenom'].map(id => { const v = Object.keys(all).filter(k => k.startsWith(id + '|') && PE.of(k.split('|')[1])).map(k => all[k]); return N(id) + ' 最低買價 ' + XX.prices.low(id).v + '、收 ' + Math.floor(.8 * XX.prices.low(id).v) + '–' + Math.max(...v); }).join('；')); }
let n = 0; for (const k in loops) { n += loops[k].length; console.log(k + '　能賺的 ' + loops[k].length + ' 條'); for (const s of loops[k].slice(0, ALL ? 1e9 : 40)) console.log('  ' + s); }
if (ALL) { console.log('換物'); for (const e of EX) console.log('  ' + e.w + '：' + N(e.a) + '×' + e.n + '（' + (cost[e.a] ? f1(cost[e.a].v * e.n) : '買不到') + '） → ' + N(e.b) + '×' + e.m + '（賣 ' + f1((sale[e.b] || { v: 0 }).v * e.m) + (sale[e.b] ? ' ' + sale[e.b].w : '') + '）'); console.log('合成的本錢'); for (const r of F.RECIPES) { const c = r.in.reduce((a, i) => a + top3(i), 0) + U.gCost(r.kind, r.from) * ST; if (c < 1e9) console.log('  ' + r.name + ' ' + f1(c) + ' → ' + f1((sale[r.out] || { v: 0 }).v)); } }
if (cr.length) console.log('煉丹煉器（十成成功、不計等級；這是手藝錢，不算）：' + cr.join('、'));
console.log((n || bad ? '不合格' : '合格') + '：能賺的 ' + n + ' 條，其他檢查 ' + good + ' 過、' + bad + ' 不過，' + ((Date.now() - T0) / 1000).toFixed(1) + ' 秒'); process.exit(n || bad ? 1 : 0);
