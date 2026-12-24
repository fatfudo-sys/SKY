// 主角資料的自動測試（不開瀏覽器）：存檔的造型、舊人物轉換、兵器與法衣對照、與漣月目錄的一致性。
//   node tools/test-hero.mjs        全部通過時結束碼 0
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url'; import { bundle } from './bundle-esm.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
let bad = 0, n = 0; const ok = (c, m, x) => { n++; if (!c) { bad++; console.log('  失敗：' + m + (x === undefined ? '' : '  ' + JSON.stringify(x).slice(0, 300))); } }, J = x => JSON.stringify(x), eq = (a, b, m) => ok(J(a) === J(b), m, [a, b]);
const sec = s => console.log(s);
// ---- 環境：只有 52-hero.js 與 51-hero-gear.js 用得到的那一點點 XX ----
const box = data => {
  const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : any(), apply: () => any(), set: () => true });
  const save = { data: data ? { hero: data } : {}, get: (k, d) => save.data[k] === undefined ? d : JSON.parse(J(save.data[k])), set: (k, v) => { save.data[k] = JSON.parse(J(v)); }, flush() {} }, applied = [];
  const XX = { clamp: (v, a, b) => Math.min(b, Math.max(a, v)), save, on() {}, emit() {}, reg() {}, onReady() {}, safe: f => f, logErr: (l, e) => { throw new Error(l + ': ' + (e && e.stack || e)); }, player: {}, rng: () => Math.random, state: 'play', townLife: null, combat: { recalc() {}, modSources: [], save() {} }, ui: any(), route: null, heroBody: { setLook: l => { applied.push(l); } } };
  const w = { XX, HERO: undefined }, c = vm.createContext({ window: w, console, setTimeout: () => 0, document: any(), localStorage: any(), Math, Date, JSON, Object });
  for (const f of ['src/xx/51-hero-gear.js', 'src/xx/52-hero.js']) vm.runInContext('(()=>{' + read(f) + '\n})()', c, { filename: f });
  return { XX, H: XX.hero, save, applied };
};
const { H, XX } = box(null), LY = (0, eval)('(' + bundle(path.join(ROOT, 'src/lianyue/index.js'), { strip: s => s }).code + ')')(), G = XX.heroGear;

sec('一、造型欄位與漣月的目錄一致');
const K = H.LOOK_KEYS, keys = o => Object.keys(o).sort();
eq([...K.outfit].sort(), keys(LY.OUTFITS), '服裝'); eq([...K.hair].sort(), keys(LY.HAIRS), '髮型'); eq([...K.colors].sort(), keys(LY.DYES), '色槽'); eq([...K.body].sort(), keys(LY.BODY), '身形');
eq([...K.eye].sort(), keys(LY.EYES), '眼型'); eq([...K.shape].sort(), keys(LY.FACES), '臉型'); eq([...K.mouth].sort(), keys(LY.MOUTHS), '嘴型'); eq(K.range, LY.RANGE, '臉部滑桿'); eq(Object.fromEntries(keys(K.pts).map(k => [k, K.pts[k]])), Object.fromEntries(keys(LY.HANDLES).map(k => [k, LY.HANDLES[k].max])), '拉點');

sec('二、存檔來回');
const trip = (hero, name) => { const a = H.fix(JSON.parse(J(hero))), b = H.fix(JSON.parse(J(a))); eq(b, a, name + '：存回再讀要一樣'); ok(a.v === 1, name + '：v 要是 1'); const c = LY.cleanLook(a.look || {}); if (a.look) for (const g of ['colors', 'body']) eq(c[g] || {}, a.look[g] || {}, name + '：漣月端不應再改 ' + g); return a; };
const base = { v: 1, made: 'creator', t: 1, rpg: { sur: '沈', given: '月', addr: 'f' }, granted: 1 };
eq(trip({ ...base, dna: null, look: null }, '預設').look, null, '預設造型是她原本的樣子');
for (const [nm, l] of LY.LOOKS) { const a = trip({ ...base, look: l }, '造型' + nm); eq([a.look.outfit, a.look.hair], [l.outfit, l.hair], nm + ' 服裝髮型'); eq(a.look.face.eye, l.face.eye, nm + ' 眼型'); for (const k in l.colors) eq(a.look.colors[k], l.colors[k], nm + ' ' + k); }
for (const o in LY.SCHEMES) for (const [nm, c] of LY.SCHEMES[o]) trip({ ...base, look: { outfit: o, hair: 'moon', colors: c } }, '配色' + nm);
let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, pk = a => a[Math.floor(R() * a.length)], hex = () => '#' + Math.floor(R() * 0xffffff).toString(16).padStart(6, '0'), rv = m => (R() * 2 - 1) * m;
for (let i = 0; i < 300; i++) {
  const l = { outfit: pk(K.outfit), hair: pk(K.hair), colors: {}, body: {}, face: { eye: pk(K.eye), shape: pk(K.shape), mouth: pk(K.mouth), pts: {} } };
  for (const k of K.colors) if (R() < .5) l.colors[k] = hex(); for (const k of K.body) l.body[k] = rv(1); for (const k in K.range) l.face[k] = rv(K.range[k]); for (const k in K.pts) if (R() < .6) l.face.pts[k] = [rv(K.pts[k]), rv(K.pts[k]), rv(K.pts[k])];
  const a = trip({ ...base, look: l }, '隨機' + i); ok(J(a).length < 4096, '隨機存檔不超過 4 KB', J(a).length); if (Object.keys(l.colors).length) eq(Object.keys(a.look.colors).length, Object.keys(l.colors).length, '顏色一個都不少');
}
sec('三、壞掉的存檔不會出事');
for (const l of [0, 'x', [], true, { outfit: 'claris', hair: '__proto__' }, { colors: 'red' }, { colors: { hair: 'red', skin: '#12', iris: '#zzzzzz', nope: '#ffffff', __proto__: { a: 1 } } }, { body: { height: 'tall', leg: Infinity, waist: null } }, { face: { eye: 'constructor', pts: { eye: 'x', jaw: [NaN, null, {}], toString: [1, 2, 3] }, iris: '9' } }, { face: [] }, { a: { b: { c: 1 } } }]) eq(H.fixLook(JSON.parse(J(l))), null, '壞造型要當作原貌 ' + J(l));
eq(H.fixLook({ body: { height: 99, leg: -99 }, face: { iris: 5, pts: { chin: [50, -50, 0] } } }), { body: { height: 1, leg: -1 }, face: { iris: .2, pts: { chin: [9, -9, 0] } } }, '超出範圍要夾住');
for (const h of [null, 3, [], { v: 2 }, { v: 1, dna: 'x', look: 5, rpg: [] }, { v: 1, x: 'y'.repeat(40000) }]) { const a = H.fix(h); ok(a.v === 1 && a.look === null, '壞主角資料', h && h.v); }

sec('四、舊人物（真實格式）轉成漣月');
const D = H.GAME_DNA, old = d => ({ ...base, dna: { ...D, ...d } });      // 舊版每個欄位都寫進存檔
const red = trip(old({ hairOrig: false, hairCol: '#b3202c', hairTip: '#e0563c', hairGrad: .5, hairStyle: 'pony', eyeShape: 'phoenix', irisStyle: 'crystal', eyeL: '#3fa873', eyeR: '#3fa873', eyeMix: 1, height: 1.7, bust: 1.2, legs: 1.1, skinTint: '#f0d2ba', skinBright: .95, faceShape: 'melon', mouthStyle: 'smile', lipCol: '#c22a4a', lipStr: .8, blushStr: .4, mark: 'lotus', sect: 'fentian', cMain: '#fbf0eb', cHem: '#e6be62', cGauze: '#d95c48', cBelt: '#331b18' }), '紅髮');
eq(red.look.colors.hair, '#b3202c', '紅髮要還是紅的'); eq(red.look.colors.hairTip, '#ca3b34', '髮尾依漸層'); eq(red.look.hair, 'tail', '馬尾'); eq(red.look.face.eye, 'phoenix', '丹鳳眼'); eq(red.look.colors.iris, '#3fa873', '瞳色'); ok(red.look.body.height > .5 && red.look.body.bust > .4 && red.look.body.leg > .4, '身形', red.look.body); eq(red.look.colors.a_teal, '#d95c48', '門派衣色'); ok(red.look.colors.skin !== undefined, '膚色');
eq([red.dna.mark, red.dna.blushStr, red.dna.hairStyle], ['lotus', .4, 'pony'], '她沒有的欄位留在存檔裡');
eq(trip(old({}), '舊預設').look, null, '沒動過的舊人物用她自己的銀髮');
eq(trip(old({ eyeHetero: true, blushStr: .3 }), '只改了沒有對應的').look, null, '只改了沒有對應的項目');
eq(H.fix({ ...old({ hairOrig: false, hairCol: '#b3202c' }), look: null }).look, null, '已經改回原貌的不會又被轉回來'); eq(H.fix({ ...old({ hairOrig: false, hairCol: '#b3202c' }), look: { hair: 'moon' } }).look, { hair: 'moon' }, '有新造型就不看舊的');
for (let i = 0; i < 300; i++) { const d = {}; for (const k in H.tables.DNA_KEYS) { const s = H.tables.DNA_KEYS[k]; d[k] = s.t === 'n' ? s.lo + R() * (s.hi - s.lo) : s.t === 'c' ? hex() : s.t === 'e' ? pk(s.l) : R() < .5; } const s0 = J(d), a = trip({ ...base, dna: d }, '舊隨機' + i); eq(J(d), s0, '轉換不改動來源'); if (d.hairOrig === false) eq(a.look.colors.hair, d.hairCol, '髮色照舊'); }
{ const q = old({ hairOrig: false, hairCol: '#b3202c' }), b = box(q); eq(b.H.get().look.colors.hair, '#b3202c', '載入時就轉好'); b.H.onStart(false, {}); eq(b.applied[0].colors.hair, '#b3202c', '進場套上'); b.H.commit(b.H.get()); eq(b.save.data.hero.dna.hairCol, '#b3202c', '舊欄位還在'); eq(b.save.data.hero.v, 1, 'v=1'); }
{ const b = box(null); b.H.onStart(true, { hero: { rpg: { sur: '沈', given: '月', addr: 'm' }, look: null } }); eq(b.save.data.hero.look, null, '新角色是她的銀髮'); eq(b.save.data.hero.rpg.addr, 'm', '男性稱謂保留'); }

sec('五、兵器與法衣');
const gb = JSON.parse(read('data/json/gear_bases.json')), list = Object.entries(gb.bases).flatMap(([c, a]) => a.map(o => [o.name, c]));
const cats = new Set(['sword', 'sabre', 'fist', 'pole', 'exotic']), named = G.names(), WANT = { sword: ['jian', 'gun'], sabre: ['dao', 'gun'], fist: ['quan'], pole: ['gun', 'dao'], exotic: null };
let cnt = 0; const used = new Set(); for (const [nm, cat] of list) { if (!cats.has(cat)) continue; cnt++; const id = G.lookup(nm, cat); used.add(id); ok(Object.hasOwn(LY.SWORDS, id), nm + ' 沒有對應', id); ok(Object.hasOwn(named, nm), nm + ' 沒有列在對照表'); if (WANT[cat]) ok(WANT[cat].includes(LY.SWORDS[id].cat), nm + ' 種類不符', [cat, id]); }
ok(cnt === 122, '兵器應有 122 件', cnt); console.log(`  ${cnt} 件兵器 → ${used.size} 種模型`); eq(keys(LY.SWORDS).filter(k => !Object.values(named).includes(k)), [], '21 把都用得到');
for (const [nm, cat] of [['', 'sword'], [null, null], ['無名怪刀', 'x'], ['__proto__', 'constructor'], ['神秘物', 'pole']]) ok(Object.hasOwn(LY.SWORDS, G.lookup(nm, cat)), '沒見過的名稱也要有兵器', nm);
const src = read('src/xx/85-town-life.js'), items = {}; for (const m of src.matchAll(/^\s*((?:eq_(?:wp|rb)_\d+)|woodSword): \{ name: '([^']+)'(?:.*?element: '(\w+)')?/gm)) items[m[1]] = { name: m[2], element: m[3] };
ok(Object.keys(items).length >= 14, '固定裝備', Object.keys(items)); XX.townLife = { items, state: { gear: {} } };
for (const id in items) { ok(!!G.fixed[id], id + ' 沒有品階'); if (/^eq_rb/.test(id)) { const t = G.robeTint(id); ok(t && Object.entries(t).every(([k, v]) => K.colors.includes(k) && /^#[0-9a-f]{6}$/.test(v)), id + ' 法衣色', t); } else { const w = G.weaponOf(id); ok(w && Object.hasOwn(LY.SWORDS, w.id) && Object.hasOwn(named, items[id].name) === true || id === 'woodSword', id + ' 兵器', w); ok(w.tier >= 0 && w.tier <= 4 && w.elements.every(e => LY.ELEMENTS[e]), id + ' 品階屬性', w); } }
for (const a of Object.keys(LY.ELEMENTS)) for (const b of Object.keys(LY.ELEMENTS)) { const f = LY.affinity([a, b]); ok(f.name && f.kind, a + '+' + b); } for (let g = 0; g < 5; g++) { items.x = { name: '甲', base: '龍泉劍', cat: 'sword', grade: g, els: ['ice', 'wind', 'x'] }; eq(G.weaponOf('x'), { id: 'taisu', tier: g, elements: ['ice', 'wind'] }, '生成裝備'); }
eq(G.now(), { weapon: null, tint: null }, '空身'); eq(G.weaponOf('沒這件'), null, '不存在的裝備');

console.log(bad ? `\n${bad}／${n} 項失敗` : `\n全部通過（${n} 項檢查）`); process.exit(bad ? 1 : 0);
