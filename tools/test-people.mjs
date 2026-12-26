// 二十五位精緻人物的自動測試（不開瀏覽器）：道侶八人與重要人物十七人（18 個身體，冒牌周執事另有一個）人人在三種畫質建得出來、遠近同色、年紀與情緣總閘、一個人只有一個身體、
// 披著別人的皮與揭穿、青梅竹馬兩個版本與玩伴線的每一句話、舊存檔。
//   node tools/test-people.mjs            全部（約六分鐘）；--quick 不建身體（數秒）；--who zhao,mu 只建這幾位。通過時結束碼 0
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url'; import { bundle } from './bundle-esm.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), quick = process.argv.includes('--quick'), J = x => JSON.stringify(x);
let bad = 0, n = 0; const ok = (c, m, x) => { n++; if (!c) { bad++; if (bad < 40) console.log('  失敗：' + m + (x === undefined ? '' : '  ' + String(J(x)).slice(0, 300))); } return c; }, eq = (a, b, m) => ok(J(a) === J(b), m, [a, b]), sec = s => console.log(s);
const LY = (0, eval)('(' + bundle(path.join(ROOT, 'src/lianyue/index.js'), { strip: s => s }).code + ')')(), tables = { ...LY, DEFAULT: LY.DEFAULT_LOOK, clean: LY.cleanLook }, IDS = ['lin', 'su', 'bai', 'fang', 'lian', 'awu', 'bond', 'bondf'];
// 重要人物：不是道侶人選（代號、姓名、有沒有自己的兵器、另外的樣子）
const CAST = { yun: ['雲裳', 0, [{ hair: 'yun_open' }, { hair: 'yun_bare' }]], mu: ['慕容凌霄', 'xingque', [{ outfit: 'mu_plain', hair: 'mu_tied' }]], zhao: ['趙小安', 'mujian', [{ outfit: 'zhao_fixed' }]], zhou: ['周執事'], zhoux: ['周執事'], mo: ['墨長老', 'zhenbi'], yunlan: ['雲嵐真人'], xuansong: ['玄松長老'], chiyang: ['赤陽長老', 'chiyangjian'], xuanshuang: ['玄霜仙子', 'xuanshuangjian'], baiyi: ['白衣女子', 'jiubaijian'], lu: ['陸星河', 'zhuixing', [{ outfit: 'lu_bare' }]], luo: ['洛清漪'], ye: ['葉驚鴻', 'saoye'], liu: ['柳青霜', 'qingdaijian'], hanli: ['韓厲'], xuesha: ['血煞真人'], huapi: ['畫皮使'] }, NPC = Object.keys(CAST);
const wi = process.argv.indexOf('--who'), only = wi > 0 ? process.argv[wi + 1].split(',') : null, ALL = [...IDS, ...NPC].filter(i => !only || only.includes(i));

// ---- 環境：98-bond、99-daolv、99-dl-lovers 用得到的一點點遊戲 ----
const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : any(), apply: () => any(), set: () => true });
function box(data, w = {}) {
  const on = {}, talks = [], toasts = [], ticks = [], events = [], save = { data: JSON.parse(J(data || {})), get: (k, d) => save.data[k] === undefined ? d : JSON.parse(J(save.data[k])), set: (k, v) => { save.data[k] = JSON.parse(J(v)); }, flush() {} };
  const st = { items: { herb: 99 }, coins: 1e6, gear: {}, get main() { return w.main || 0; } }, figs = [], TL = { items: new Proxy({}, { get: (t, k) => ({ name: String(k) }) }), state: st, joined: () => !!w.joined, has: id => st.items[id] | 0, give() {}, take() {}, addCoins() {}, giveGear() {} };
  const mkFig = o => { const f = { ...o }; figs.push(f); return f; }, rmFig = f => { const i = figs.indexOf(f); if (i >= 0) figs.splice(i, 1); }, HERO = { lookTables: () => tables, guests: {}, play() {}, stop() {} };
  const XX = { clamp: (v, a, b) => Math.min(b, Math.max(a, v)), save, on: (k, f) => (on[k] = on[k] || []).push(f), emit: (k, ...a) => { events.push([k, ...a]); (on[k] || []).forEach(f => f(...a)); }, reg: (k, f) => { if (k === 'tick') ticks.push(f); }, onReady() {}, safe: f => f, logErr: (l, e) => { throw new Error(l + ': ' + (e && e.stack || e)); }, rng: () => Math.random, pick: a => a[0], state: 'play', game: {}, groundY: () => 0, EVENTS: [], enemies: [], enemySys: { figures: figs },
    player: { name: '沈清瑤', hp: 100, hpMax: 100, hpFrac: 1, lv: 50, tier: 3, stones: 1e6 }, ch1: { state: { get chapter() { return w.joined ? 40 : 0; } } }, townLife: TL, route: { life: { startCustomDuel: () => null, _int: { mkFig, rmFig }, duel: () => null, clearedCount: () => 9, state: { cleared: 9 } } }, combat: { modSources: [], recalc() {}, addStones() {}, gainExp: () => 0 }, DB: { slots: [], items: {} }, debug: { newChar() {} },
    ui: { toast: t => toasts.push(t), banner() {}, talk: d => { talks.push(d); return d; }, fade: (ms, f) => f(), floatText() {}, quest: { add() {} }, menu: any() }, heroBody: { setLook() {} } };
  XX.heroIsChild = () => { const q = XX.hero && XX.hero.get(); return /Child$/.test((q && q.look && q.look.form) || ''); };
  const c = vm.createContext({ window: { XX, HERO }, HERO, S: { player: { x: 0, y: 0, z: 0, yaw: 0 } }, console, setTimeout: () => 0, setInterval: () => 0, document: any(), localStorage: any(), performance, Math, Date, JSON, Object, Map, innerWidth: 1280, innerHeight: 800, addEventListener() {} }), run = f => vm.runInContext('(()=>{' + read('src/xx/' + f + '.js') + '\n})()', c, { filename: f });
  for (const f of ['51-hero-gear', '52-hero', '53-romance', '81-creator-data', '98-bond', '99-daolv', '99-dl-lovers']) run(f); return { XX, save, talks, toasts, events, figs, ticks, tick: () => ticks.forEach(f => f(1)) };
}
const hero = (form, addr) => ({ v: 1, made: 'creator', t: 1, dna: null, look: form ? { form } : null, rpg: { sur: '沈', given: '清瑤', addr }, granted: 1 }), BD = (sex, o) => ({ v: 1, ...(sex === 'f' ? { sex } : null), sur: '顧', giv: sex === 'f' ? '晚晴' : '雲起', aff: 0, beat: 0, act: null, done: {}, choice: null, cd: 0, wins: 0, met: 0, prac: 0, note: 0, ...o });

sec('一、名單、年紀、總閘');
{
  const g = box({ hero: hero('mYouth', 'm') }), Q = g.XX.romance; ok(IDS.every(i => LY.PEOPLE[i] && LY.FORMS['p_' + i]), '八個人都有自己的身體');
  for (const id of IDS) { const p = LY.PEOPLE[id], w = Q.who[id === 'bondf' ? 'bond' : id]; ok(p.age >= 20 && w.age === p.age, id + ' 成年，兩處年紀一致', [p.age, w.age]); ok(/Youth|Adult/.test(p.base), id + ' 用成人的骨架', p.base); }
  for (const x of ['xiaoan', '雲裳', '慕容凌霄', 'yunshang', 'pal', 'palf']) ok(!Q.ok(x), x + ' 不是道侶人選'); ok(IDS.filter(i => i !== 'bondf').every(Q.ok), '成年主角：七條線都可以');
  const cards = () => { g.talks.length = 0; g.XX.daolv.open(); return g.talks[0]; }; const d = cards(); eq(d.faces.length, 7, '情緣譜七張小像'); ok(d.faces.every(f => f.label && f.act() && f.act().choices.length), '每張都點得開');
  for (const f of ['mChild', 'fChild']) { const b = box({ hero: hero(f, 'f') }), R = b.XX.romance; ok(IDS.every(i => !R.ok(i)), f + ' 對誰都不行'); b.XX.daolv.open(); ok(!b.talks.length, f + ' 打不開情緣譜'); for (const k of ['daolvDual', 'daolvWed', 'daolvGuard']) b.XX.emit(k, 'lin'); ok(!b.XX.lovers.scene && !b.XX.lovers.ghost && !b.figs.length, f + ' 沒有任何情緣演出'); }
  // 十七位重要人物：代號、姓名、體格代號，總閘一律不放行；趙小安永遠是孩子
  for (const id of NPC) { const p = LY.PEOPLE[id]; ok(p && LY.FORMS['p_' + id] && p.name === CAST[id][0], id + ' 有自己的身體', p && p.name); for (const x of [id, CAST[id][0], 'p_' + id]) ok(!Q.ok(x) && !Q.who[x], x + ' 不是道侶人選'); ok(id === 'zhao' ? p.age === 14 && p.base === 'mChild' && LY.FORMS.p_zhao.stage === 'child' : p.age >= 20 && LY.FORMS['p_' + id].stage !== 'child', id + ' 年紀與身體相符', [p.age, p.base]); }
  ok(Q.who.xiaoan && Q.who.xiaoan.love === false && Q.who.xiaoan.age === 14, '趙小安在總閘上明寫著不是對象'); ok(!/雲裳|慕容凌霄|趙小安/.test(read('src/xx/99-daolv.js')), '情緣譜裡沒有他們');
}
sec('二、一個人只有一個身體');
{
  const g = box({}), T = g.XX.lovers.taken, base = { name: '林岫' }, node = { name: '林岫', sagaFig: 1 }, mate = { name: '林岫', mate: 1 }, riv = { name: '林岫', rival: 1 }; g.figs.push(base); ok(!T('林岫'), '只有平常的那一位：照常站著'); g.figs.push(node); ok(T('林岫') === node && !T('林岫', 2), '劇情的那一位出場，平常的讓開'); g.figs.push(mate); ok(T('林岫', 2) === mate && !T('林岫', 3), '同行時劇情的位置不再放一個'); g.XX.enemies.push(riv); ok(T('林岫', 3) === riv, '切磋時同行的那一位也讓開'); riv.dead = true; mate.gone = true; node.dead = true; ok(!T('林岫'), '都走了就回到平常'); ok(!T('方遠'), '別人不受影響');
  for (const [f, re] of [['88-ch1-story', /n\.want\(\) && !\(XX\.lovers && XX\.lovers\.taken/], ['97-spar', /XX\.lovers\.taken\(n\.name\)\) return false/], ['99-saga-1-engine', /XX\.lovers\.taken\(n\.npc, 2\)/], ['99-saga-1-engine', /XX\.lovers\.taken\(n, 3\)/]]) ok(re.test(read('src/xx/' + f + '.js')), f + ' 有先問過');
  const all = fs.readdirSync(path.join(ROOT, 'src/xx')).filter(f => f.endsWith('.js')); for (const f of all) { const s = read('src/xx/' + f); ok(!/(mk_tea|水生！|船娘|茶博士)[^\n]{0,60}阿蓮/.test(s) && !/最好的兄弟/.test(s), f + ' 阿蓮只有聽雨茶樓那一位；方遠說的是最好的朋友'); }
}
sec('二之二、登記簿：誰是誰、遠近同色、披著別人的皮、同名只畫一位');
const FB = (() => { // 48＋49 在一個空的世界裡：只看它們怎麼認人、怎麼排
  const figs = [], town = [], F = new Map(); let k = 0; const fig = { add: o => { F.set(++k, { ...o, fk: { key: String(o.who) } }); return k; }, remove: i => F.delete(i), get: i => F.get(i), set: (i, o) => Object.assign(F.get(i), o), max: () => 48 };
  const LK = {}, late = [], z = { m: 0, on: {}, done: {} }, main = ['引子', '雲上有人', '鏡湖水祭', '夜宴青州城', '決戰陸星河'].map((name, i) => ({ id: 'q' + i, name, steps: [{ k: 'talk', npc: '甲' }, { k: 'duel' }, { k: 'talk', t: '告訴他', npc: '雲裳@lake_pav' }, { k: 'talk', npc: '乙' }] })), P = { x: 0, y: 0, z: 0, yaw: 0 };
  const XX = { game: {}, state: 'play', time: 5, frame: 1, enemies: [], enemySys: { figures: figs, tune: {} }, town: { ready: true, npcs: town, npc: i => town.find(r => r.id === i), folkPose: r => ({ an: 0, yaw: 0, head: 0, vis: !r.hidden }) }, saga: { state: z, main }, figKit: { LOOKS: LK, ok: true, ready: true, isBaked: () => true, bake() {} }, route: { build: { ready: true, fig, cfg: { figs: true, enabled: true, figRig: 'v2', figMax: 48 } } }, romance: { ok: () => false }, onReady: f => f(), lateTick: late, on() {}, reg() {}, logErr: (l, e) => { throw new Error(l + ': ' + (e && e.stack || e)); }, bond: { name: () => '顧雲起' }, ui: {} };
  const HERO = { guests: { lib: LY } }, S = { player: P, cam: { pos: [0, 2, 0] } }, c = vm.createContext({ window: { XX, HERO }, XX, HERO, S, qName: 'high', console, setTimeout: () => 0, document: any(), localStorage: any(), location: { hash: '' }, performance, Math, Date, JSON, Object, Map, Set, WeakMap, WeakSet, innerWidth: 1280, innerHeight: 800, canvas: any(), hAt: () => 0, addEventListener() {} });
  for (const f of ['48-figbridge', '49-fine-people', '99-dl-lovers']) vm.runInContext('(()=>{' + read('src/xx/' + f + '.js') + '\n})()', c, { filename: f });
  return { XX, LK, figs, town, z, main, P, man: (name, o) => { const f = { T: { model: 'human' }, name, x: 1, y: 0, z: 3, yaw: 0, look: 'man', bornT: -9, ...o }; figs.push(f); return f; }, run() { XX.figBridge.select(); XX.figBridge.sync(); XX.figBridge.select(); XX.figBridge.sync(); return [...XX.figBridge.recs].filter(([, R]) => F.get(R.id).vis).map(([o]) => o); } };
})();
{
  const X = FB.XX, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), dist = (a, b) => Math.hypot(...hex(a).map((v, i) => v - hex(b)[i]));
  FB.z.m = 4; for (const id of NPC) { const r = X.fine.reg[id], p = LY.PEOPLE[id]; ok(!!r, id + ' 有登記'); if (!r) continue; const o = { name: CAST[id][0], T: { model: 'human' }, x: 0, z: 0 }, want = id === 'zhou' ? 'zhou' : id === 'zhoux' ? 'zhou' : id; eq(X.fine.idOf(o, 0), want, CAST[id][0] + ' 認得出來'); eq((r.weapon || p.weapon || {}).id || 0, CAST[id][1] || 0, id + ' 的兵器');
    const L = FB.LK[X.fine.farKey(id)]; ok(!!L && Math.abs(L.H - p.H) < .001, id + ' 遠看一樣高', L && L.H); ok(L && Object.values(L.col).every(c => /^#[0-9A-Fa-f]{6}$/.test(c)), id + ' 遠看的顏色齊全', L && L.col); if (!L) continue;
    eq([L.col.skin, L.col.hair, L.iris].map(c => String(c).toLowerCase()), [p.colors.skin, p.colors.hair, p.colors.iris].map(c => String(c).toLowerCase()), id + ' 膚、髮、眼遠近同色');
    // 遠看的衣服：每一塊大面積的顏色，近看的配色裡都要有很接近的一個
    const near = Object.entries(p.colors).filter(([k]) => /^(a_|gold|hairband|silver)/.test(k)).map(([, v]) => v).filter(v => /^#[0-9A-Fa-f]{6}$/.test(v)); for (const k of ['outer', 'inner', 'sash']) if (L.col[k]) ok(near.some(c => dist(c, L.col[k]) < 90), `${id} 遠看的 ${k} 與近看的衣色相符`, [L.col[k], near]); }
  // 冒牌周執事：第二章開頭到庶務堂那一戰；寒潭裡的是真的
  const zh = { name: '周執事', T: { model: 'human' }, x: 0, z: 0 }, cold = { ...zh, x: -76, z: 156 }; FB.z.m = 1; FB.z.on.q1 = { s: 0 }; eq([X.fine.idOf(zh, 0), X.fine.idOf(cold, 0)], ['zhoux', 'zhou'], '疑雲：庶務堂的是冒牌，寒潭的是本尊'); FB.z.on.q1.s = 2; eq(X.fine.idOf(zh, 0), 'zhou', '揭穿以後就是本尊');
  // 樣子跟著故事
  const lk = id => X.fine.reg[id].look(); FB.z.m = 0; eq(lk('yun').hair, 'yun_hair', '雲裳平日戴著面紗'); FB.z.m = 2; FB.z.on.q2 = { s: 3 }; eq(lk('yun').hair, 'yun_open', '望月亭那一夜解下'); FB.z.done.yun3 = 1; eq(lk('yun').hair, 'yun_bare', '虹橋放走面紗以後不再戴');
  eq(lk('mu').outfit, undefined, '慕容凌霄平日的金線袍'); FB.z.done.mu4 = 1; eq(lk('mu').outfit, 'mu_plain', '換米之後穿粗布'); FB.z.m = 3; FB.z.on.q3 = { s: 1 }; eq(lk('mu').outfit, undefined, '夜宴那晚一定是金光閃閃'); FB.z.on.q3.s = 3; eq(lk('mu').outfit, 'mu_plain', '說到「我爹從來不說為你好」時脫下'); FB.z.m = 0; FB.z.done = {};
  eq(lk('zhao').outfit, 'zhao_outfit', '旗上的夢字少一橫'); FB.z.m = 4; FB.z.on.q4 = { s: 0 }; eq(lk('zhao').outfit, 'zhao_fixed', '決賽前補好了'); FB.z.m = 0; eq(lk('lu').outfit, 'lu_bare', '還沒借到那文錢'); FB.z.done.s16 = 1; eq(lk('lu').outfit, 'lu_outfit', '胸前有那枚銅錢'); FB.z.done = {};
  // 同名的只畫一位：切磋對手＞劇情＞平常；輸的那位連舊人偶也不畫；鎮民名單裡的雲裳也一樣
  const a = FB.man('柳青霜'), b = FB.man('柳青霜', { x: 9, rival: true }); let v = FB.run(); ok(v.includes(b) && !v.includes(a) && a._v2 === true, '切磋時只剩對手那一位', v.length); FB.figs.length = 0; v = FB.run();
  const camp = { id: 'yunshang', name: '雲裳', x: -8, y: 0, z: 0, yaw: 0, look: 'woman' }, up = FB.man('雲裳', { x: 3 }); FB.town.push(camp); v = FB.run(); eq(X.figBridge.recs.get(camp).fine, 'yun', '問道坪的雲裳也是精緻人物'); ok(v.includes(up) && !v.includes(camp), '兩處的雲裳只畫近的'); FB.town.length = 0; FB.figs.length = 0; FB.run();
  for (const id of NPC) { const n = CAST[id][0], p = FB.man(n), q = FB.man(n, { z: 6, sagaFig: 1 }), w = FB.run().filter(o => o.name === n); eq([w.length, w[0] === q], [1, true], n + ' 同時只有一位'); FB.figs.length = 0; FB.run(); void p; }
  // 披著別人的皮
  const h = FB.man('畫皮使', { rival: true, guise: 'zhoux', under: 'huapi' }), z0 = FB.man('周執事'); v = FB.run(); eq(X.figBridge.recs.get(h).fine, 'zhoux', '畫皮使披著周執事的皮'); ok(X.lovers.taken('周執事') === h && !v.includes(z0), '這時庶務堂不會另有一位周執事'); h.guise = null; h.under = null; FB.run(); v = FB.run(); eq(X.figBridge.recs.get(h).fine, 'huapi', '揭下來就是他自己'); h.guise = '慕容老爺'; FB.run(); FB.run(); ok(!X.figBridge.recs.get(h).fine && !X.fine.owns(h), '披著沒有精緻版的人：用那個人的遠看人偶'); FB.figs.length = 0; FB.run();
  const s1 = read('src/xx/99-saga-1-engine.js'), c2 = read('src/xx/99-saga-3-ch2.js'), c3 = read('src/xx/99-saga-4-ch3.js'); ok(/mask: \{ as: 'zhoux' \}/.test(c2) && (c3.match(/mask: \{ as: '慕容老爺' \}/g) || []).length === 2 && /mask: \{ as: '陸景行'/.test(c3) && /function shed\(/.test(s1), '三場揭皮都寫在情節裡'); ok(/ysCamp/.test(read('src/xx/47-route-build.js')) && /L\.taken\(pe\.name\)/.test(read('src/xx/99-qingzhou.js')), '問道坪與青州各島的人會讓開');
}
sec('三、青梅竹馬：兩個版本、三種主角，每一句話都走一遍');
for (const sex of ['m', 'f']) for (const [form, addr] of [['mYouth', 'm'], [null, 'f'], ['fAdult', 'f'], ['mChild', 'm'], ['fChild', 'f']]) {
  const kid = /Child/.test(form || ''), id = `${sex === 'f' ? '女' : '男'}版・${form || '漣月'}`, w = { main: 1, joined: false }, g = box({ hero: hero(form, addr), bond: BD(sex) }, w), B = g.XX.bond, lines = [];
  const see = d => { if (!d) return; const s = [d.name, d.title, d.text, ...(d.choices || []).map(c => c.label)].join('\n'); lines.push(s); return d; }, walk = (d, dep) => { see(d); if (!d || dep > 3) return; for (const c of d.choices || []) if (!/比|練|告辭|兩招/.test(c.label) && !c.disabled) { const r = c.act(); see(g.XX.hero.fmtDialog ? g.XX.hero.fmtDialog(r) : r); } };
  for (let i = 0; i < 12; i++) { w.main = i < 6 ? 9 : 99; w.joined = i > 6; B.debugBeat(i); g.tick(); g.talks.length = 0; for (let r = 0; r < 8; r++) B.talk(); const d = g.talks[0]; ok(!!d, id + ' 第 ' + (i + 1) + ' 段說得了話'); for (const t of g.talks) walk(t, 0); for (const f of g.figs) ok(kid ? /(boy|kid)/.test(f.look) : !/(boy|kid)/.test(f.look) && /young/.test(f.look), id + ' 身體的年紀對', f.look); ok(g.figs.length <= 1, id + ' 只有一個身體', g.figs.length); }
  if (B.pals) for (const k in B.pals) lines.push(...(kid ? B.pals[k].map(t => t.replace(/\{T\}/g, sex === 'f' ? '她' : '他').replace(/\{(哥|you|大俠)\}/g, '')) : [])); const all = lines.join('\n'); ok(lines.length > 40, id + ' 走到的話夠多', lines.length);
  ok(!/\{[^\s}]*\}/.test(all), id + ' 沒有漏換的標記', (/.{0,12}\{[^\s}]*\}.{0,8}/.exec(all) || [])[0]); ok(!(sex === 'f' ? /他(?!們)/ : /她/).test(all.replace(/她/g, sex === 'f' ? '' : '她')), id + ' 代稱對', (/.{0,14}[他她].{0,10}/.exec(all) || [])[0]);
  if (kid) ok(!/喜歡你|情緣|情誼|心意|道侶|❤|♡|擁|青梅竹馬|知己|傾心/.test(all), id + ' 只有友情', (/.{0,12}(喜歡你|情緣|情誼|心意|道侶|❤|♡|擁|青梅竹馬|知己|傾心).{0,8}/.exec(all) || [])[0]); else ok(/情誼/.test(all) && /喜歡你/.test(all), id + ' 告白在摘星樓');
  if (kid) { ok(B.state.aff === 0 && !B.state.choice && B.state.beat === 0, id + ' 不動情緣的進度', B.state); ok(B.state.kid && B.state.kid.beat > 0, id + ' 玩伴線自己記'); }
}
{ // 台詞本身
  const s = read('src/xx/98-bond.js'); ok(!/他/.test(s.slice(s.indexOf('const BEATS'), s.indexOf('const BEAT =')).replace(/\/\/[^\n]*/g, '').replace(/其他|他們/g, '')), '情節裡沒有寫死的「他」'); const g = box({}), B = g.XX.bond; for (let i = 0; i < 60; i++) { const d = B.draw(i % 2 === 0); ok(d.sur && d.giv && d.sex === (i % 2 ? 'm' : 'f'), '抽名字', d); }
}
sec('四、開新局的選擇、舊存檔、長大');
{
  const g = box({}), B = g.XX.bond; ok(!B.female(), '沒選就是男版'); const p = B.draw(true); B.choose(p); g.XX.debug.newChar(); ok(B.female() && B.name() === p.sur + p.giv, '選了女版，名字就是創角時看到的'); eq(g.save.data.bond.sex, 'f', '存檔記著'); g.XX.debug.newChar(); ok(!B.female(), '下一局又回到預設'); B.choose({ sex: 'f', sur: '<b>', giv: 'x' }); g.XX.debug.newChar(); ok(B.female() && !/[<x]/.test(B.name()), '名單外的名字不收'); B.choose(null); g.XX.debug.newChar(); ok(!B.female(), '沒有就是男版');
  const old = BD('m', { aff: 62, beat: 9, done: { b1: 1 }, choice: null }), o = box({ hero: hero(null, 'f'), bond: old }); eq(o.save.data.bond, old, '舊存檔讀進來一個字都不變'); ok(!o.XX.bond.female() && o.XX.bond.name() === '顧雲起', '舊存檔是男版');
  for (const sex of ['m', 'f']) { const k = box({ hero: hero('fChild', 'f'), bond: BD(sex, { aff: 40, beat: 5 }) }); const n0 = k.XX.bond.name(); ok(k.save.data.bond.aff === 0 && k.save.data.bond.kept.aff === 40, '孩子的存檔若帶著情緣：收起來不用'); k.XX.bond.debugBeat(3); k.XX.hero.commit({ ...k.XX.hero.get(), look: { form: 'fYouth' } }); ok(k.XX.bond.name() === n0 && k.XX.bond.female() === (sex === 'f'), '長大以後還是同一個人'); ok(k.XX.bond.state.aff === 0 && k.XX.bond.state.beat === 0 && k.XX.bond.state.kid.beat === 3 && k.XX.romance.ok('bond'), '情緣從頭開始，友情留著', k.XX.bond.state); }
}
if (!quick) {
  sec('五、每一個身體（連同換過的樣子）在三種畫質真的建出來'); const cap = { low: 62e3, med: 100e3, high: 260e3 }, JOB = ALL.flatMap(id => [[id, null], ...((CAST[id] || [])[2] || []).map(x => [id, x])]);
  for (const lv of ['low', 'med', 'high']) for (const [id, ex] of JOB) try {
    LY.setDetail(lv); const a = await LY.createAvatar({ look: { form: 'p_' + id, ...ex }, weapon: null, onPause: () => new Promise(r => setImmediate(r)) }); for (let t = 0; t < 3; t++) a.update(1 / 20, { velocity: [0, 0, 0], wind: [0, 0, 0] }); a.object.updateMatrixWorld(true); let tris = 0, draws = 0; const r = a.fairy.rig, F = r.form, v = new LY.GX.Vector3(); let nan = 0; r.root.traverse(o => { if (!o.geometry || !o.visible || o.userData.isProxy) return; draws++; tris += (o.geometry.userData.lod?.[0] ?? o.geometry.index?.count ?? 0) / 3; }); for (const b of r.bones) { b.getWorldPosition(v); if (![v.x, v.y, v.z].every(Number.isFinite)) nan++; }
    ok(!nan, `${id} ${lv} 骨架正常`); ok(tris > 9000 && tris <= cap[lv] && draws <= (NPC.includes(id) ? 19 : 18) && r.bones.length <= 243, `${id} ${lv} 用量`, [Math.round(tris), draws, r.bones.length]); ok(Math.abs(F.H - LY.PEOPLE[id].H) < .02, id + ' 身高', F.H); ok(id === 'zhao' ? F.stage === 'child' : F.stage !== 'child', id + (id === 'zhao' ? ' 是孩子的身體' : ' 是大人')); for (const c of new Set([LY.PEOPLE[id].gesture, 'dual', 'bow', 'cast', 'meditate', 'talk'])) if (c) ok(!!a.play(c, {}) !== undefined, id + ' ' + c); a.dispose(); await new Promise(r2 => setImmediate(r2));
  } catch (e) { ok(false, id + ' ' + lv + ' 建得起來', String(e && e.stack || e).slice(0, 280)); }
}
if (!quick) {
  sec('六、遇妖的姿勢：人人有自己的真動作，握著自己的兵器，腳不滑'); LY.setDetail('low'); const V = () => new LY.GX.Vector3(), W0 = { ...Object.fromEntries(NPC.filter(i => CAST[i][1]).map(i => [i, CAST[i][1]])), awu: 'yanling', fang: 'shitou', lin: 'shuangzhi', bond: 'tongxing', bondF: 'tongxing' };
  const src = read('src/xx/49-fine-people.js'), rx = read('src/xx/99-zq-react-2-pose.js'); for (const [k, c] of [[33, 'startle'], [34, 'panic'], [35, 'huddle'], [36, 'peek'], [37, 'blade'], [38, 'palm'], [39, 'calm'], [40, 'half'], [42, 'relax']]) ok(src.includes(`${k}: '${c}'`), `動作 ${k} 接到 ${c}`); ok(/RX\.poseDisc=/.test(rx), '掌前清光可以由精緻模型呼叫');
  for (const id of IDS) try {
    const a = await LY.createAvatar({ look: { form: 'p_' + id }, weapon: W0[id] ? { id: W0[id] } : null, stance: 'sheathed' }), r = a.fairy.rig, m = r.map, H = r.form.H, p = V(), q = V(), at = (b, o = p) => m[b].getWorldPosition(o), run = (s, vz = 0) => { for (let i = 0; i < s * 30; i++) a.update(1 / 30, { velocity: [0, 0, vz], wind: [0, 0, 0] }); a.object.updateMatrixWorld(true); }, fine = k => ok(r.bones.every(b => { b.getWorldPosition(q); return [q.x, q.y, q.z].every(v => Number.isFinite(v) && Math.abs(v) < 6); }), `${id} ${k} 數值正常`);
    a.play('idle', { fade: 0 }); run(.6); const stand = at('head').y; for (const k of ['startle', 'panic', 'huddle', 'peek', 'relax', 'palm', 'calm']) ok(!!LY.CLIPS[k], '有片段 ' + k);
    a.play('startle', { fade: .13 }); run(.45); fine('startle'); ok(at('head').y > stand - .16, id + ' 受驚時還站著', at('head').y - stand);
    a.play('huddle', { fade: .34 }); run(1.6); fine('huddle'); const low = at('head').y; ok(low < stand - .4, id + ' 縮下去', low - stand); ok(Math.min(at('L_hand').distanceTo(at('head', q)), at('R_hand').distanceTo(q)) < .34, id + ' 手護著頭'); a.play('peek', { fade: .34 }); run(1.2); fine('peek'); ok(at('head').y > low && at('head').y < stand - .25, id + ' 抬頭偷看，但還蹲著', [low, p.y]); ok(at('L_foot').y > -.03 && at('R_foot').y > -.03, id + ' 腳沒有陷進地裡');
    // 逃：著地的那隻腳在世界裡不動。每格取離地最低的腳，看它相對地面走了多遠
    a.play('idle', { fade: 0 }); run(.3); a.play('panic', { fade: 0 }); const v = id === 'lian' ? 2.6 : 3.2; run(1, v); let up = 0, sl = [], pr = null; for (let i = 0; i < 60; i++) { run(1 / 30, v); up = Math.max(up, at('L_hand').y, at('R_hand').y); const l = at('L_foot').clone(), g = at('R_foot').clone(), s = l.y < g.y ? 'L' : 'R', f = s === 'L' ? l : g; if (pr && pr.s === s && f.y < .115 * H / 1.7) sl.push(Math.abs((f.z - pr.z) * 30 + v)); pr = { s, z: f.z }; }
    fine('panic'); ok(up > at('head').y - .12, id + ' 逃的時候手舉高', up); sl.sort((x, y) => x - y); ok(sl.length > 6 && sl[sl.length >> 1] < v * .3, id + ' 逃的時候踩地的腳不滑', [sl.length, sl[sl.length >> 1]]);
    a.play('relax', { fade: .3 }); run(1); fine('relax'); a.play('idle', { fade: 0 }); run(.5);
    if (W0[id]) { a.play('half', { fade: .34 }); run(1.4); fine('half'); ok(a.holding === 'body', id + ' 半露：兵器仍在鞘上', a.holding); a.play('idle', { fade: .2 }); run(.6); a.setStance?.('drawn'); run(2.4); a.play('guard', { fade: .3 }); run(1); fine('guard'); ok(a.holding === 'hand', id + ' 戒備時兵器在手', a.holding); ok(/_guard$/.test(a.fairy.anim.clip.name), id + ' 用自己兵器的守勢', a.fairy.anim.clip.name); }
    else { a.play('palm', { fade: .3 }); run(1); fine('palm'); ok(Math.max(at('L_hand').z, at('R_hand').z) > .24, id + ' 掌勢擋在身前', p.z); }
    if (id === 'lian') ok(LY.CLIPS.p_lian_huddle.carry === 2 && LY.CLIPS.p_lian_panic.carry === 2, '阿蓮的茶壺一直捧在手裡'); a.dispose(); await new Promise(r2 => setImmediate(r2));
  } catch (e) { ok(false, id + ' 遇妖姿勢', String(e && e.stack || e).slice(0, 280)); }
}
console.log(bad ? `\n${bad} 項失敗（共 ${n} 項）` : `\n全部通過（${n} 項檢查）`); process.exit(bad ? 1 : 0);
