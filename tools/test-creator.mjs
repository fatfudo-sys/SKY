// 創角與易容的自動測試（不開瀏覽器）：存檔、換人、隨機造型、幼年規則、情緣總閘。
//   node tools/test-creator.mjs              全部（隨機造型分給兩個子程序，約三四分鐘），通過時結束碼 0
//   node tools/test-creator.mjs --quick      不建身體，只查資料（數秒）
//   node tools/test-creator.mjs --bodies 60 --seed 5      只建 60 副隨機造型
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { bundle } from './bundle-esm.mjs';
const SELF = fileURLToPath(import.meta.url), ROOT = path.join(path.dirname(SELF), '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), arg = process.argv.slice(2), opt = (k, d) => { const i = arg.indexOf('--' + k); return i < 0 ? d : +arg[i + 1]; };
let bad = 0, n = 0; const ok = (c, m, x) => { n++; if (!c) { bad++; if (bad < 40) console.log('  失敗：' + m + (x === undefined ? '' : '  ' + JSON.stringify(x).slice(0, 400))); } return c; }, J = x => JSON.stringify(x), eq = (a, b, m) => ok(J(a) === J(b), m, [a, b]), sec = s => console.log(s);
const LY = (0, eval)('(' + bundle(path.join(ROOT, 'src/lianyue/index.js'), { strip: s => s }).code + ')')();
const tables = { ...LY, DEFAULT: LY.DEFAULT_LOOK, clean: LY.cleanLook };
let seed = opt('seed', 1) * 7919 + 11; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, pk = a => a[Math.floor(R() * a.length)];
// ---- 環境：存檔、事件與這幾支模組用得到的一點點 XX ----
const box = data => {
  const any = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : any(), apply: () => any(), set: () => true }), on = {}, applied = [], toasts = [], M = Object.create(Math); M.random = R;
  const save = { data: JSON.parse(J(data || {})), get: (k, d) => save.data[k] === undefined ? d : JSON.parse(J(save.data[k])), set: (k, v) => { save.data[k] = JSON.parse(J(v)); }, flush() {} };
  const HERO = { lookTables: () => tables }, XX = { clamp: (v, a, b) => Math.min(b, Math.max(a, v)), save, on: (k, f) => (on[k] = on[k] || []).push(f), emit: (k, ...a) => (on[k] || []).forEach(f => f(...a)), reg() {}, onReady() {}, safe: f => f, logErr: (l, e) => { throw new Error(l + ': ' + (e && e.stack || e)); }, rng: () => R, pick: a => pk(a), state: 'play', game: {}, player: { hp: 100, hpMax: 100, hpFrac: 1 },
    townLife: { items: { herb: { name: '靈草', kind: 'herb' } }, joined: () => true, state: { gear: {}, items: { herb: 9 }, coins: 1e6 } }, combat: { modSources: [], recalc() {} }, ui: { toast: t => toasts.push(t), banner() {}, talk() {}, floatText() {}, quest: { add() {} }, menu: any() }, heroBody: { setLook: l => { applied.push(JSON.parse(J(l))); } } };
  XX.heroIsChild = () => { const q = XX.hero && XX.hero.get(); return /Child$/.test((q && q.look && q.look.form) || ''); };
  const w = { XX, HERO }, c = vm.createContext({ window: w, HERO, S: { player: { x: 0, y: 0, z: 0 } }, console, setTimeout: () => 0, setInterval: () => 0, document: any(), localStorage: any(), performance, Math: M, Date, JSON, Object, addEventListener() {} }), run = f => vm.runInContext('(()=>{' + read(f) + '\n})()', c, { filename: f });
  for (const f of ['51-hero-gear', '52-hero', '53-romance', '81-creator-data']) run('src/xx/' + f + '.js'); return { XX, HERO, H: XX.hero, K: XX.looks, save, applied, toasts, run };
};
const V3 = LY.GX.Vector3, finite = a => { for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) return false; return true; }, hex = /^#[0-9a-f]{6}$/;
/** 隨機造型一批：真的把身體建出來，看缺件、破面、用量 */
async function bodies(count) {
  const { K, H } = box(null), forms = ['mYouth', 'fYouth', 'mAdult', 'fAdult', 'mChild', 'fChild', null], pause = () => new Promise(r => setImmediate(r)), BASE = {}; LY.setDetail('low'); let a = null, most = 0;
  for (let i = 0; i < count; i++) {
    const form = forms[Math.floor(i / 3) % forms.length]; let l = K.random(form ? { form } : null, 'all'); if (i % 3) { l = K.random(a._l, i % 3 === 1 ? 'outfit' : 'hair'); }      // 每副身體穿三套：第二、三套只換衣或髮，走遊戲裡換裝的那條路
    const id = `${i} ${form || '漣月'} ${l.outfit} ${l.hair}`, c = LY.cleanLook(l); eq(H.fixLook(l), l, id + ' 檢查過的造型不再變'); ok(J(l).length < 4096, id + ' 大小', J(l).length);
    try {
      if (i % 3 === 0) { if (a) a.dispose(); a = await LY.createAvatar({ look: c, weapon: null, onPause: pause }); } else await a.setLook({ ...c, colors: { ...Object.fromEntries(Object.keys(a.look.colors).map(k => [k, null])), ...c.colors } });
      a._l = l; const rig = a.fairy.rig, B = rig.bones, F = rig.form, HT = F ? F.H : 1.69, parts = new Set(), lo = [9, 9, 9], hi = [-9, -9, -9]; let tris = 0, draws = 0, nan = '', wt = '';
      for (let t = 0; t < 4; t++) a.update(1 / 20, { velocity: [0, 0, 0], wind: [0, 0, 0] }); a.object.updateMatrixWorld(true);
      rig.root.traverse(o => { if (!o.geometry || !o.visible || o.userData.isProxy) return; const g = o.geometry, P = g.attributes.position, W = g.attributes.skinWeight; draws++; tris += (g.userData.lod?.[0] ?? g.index?.count ?? 0) / 3; for (const r of g.userData.ranges || []) if (r.end > r.start) parts.add(r.part); if (o.userData.part) parts.add(o.userData.part); for (const k in g.attributes) if (!finite(g.attributes[k].array)) nan = o.name + '.' + k; if (W && !W.normalized) for (let j = 0; j < W.count; j += 7) { const s = W.array[j * 4] + W.array[j * 4 + 1] + W.array[j * 4 + 2] + W.array[j * 4 + 3]; if (Math.abs(s - 1) > .02) wt = o.name + ' ' + s; } });
      for (const b of B) { b.getWorldPosition(v); [v.x, v.y, v.z].forEach((x, k) => { lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); }); if (!finite([v.x, v.y, v.z])) nan = b.name; }
      ok(a.look.outfit === (c.outfit || (F ? F.look.outfit : 'shuangyue')) && a.look.hair === (c.hair || (F ? F.look.hair : 'yunfeng')), id + ' 穿上的就是選的', [a.look.outfit, a.look.hair]); ok(!nan, id + ' 沒有壞掉的數字', nan); ok(!wt, id + ' 權重', wt);
      ok(tris > 9000 && (F ? tris <= (c.outfit === 'wuxiu' ? 63.5e3 : 62e3) /* 目標 6.2 萬；獅麟戰鎧配長辮又留鬍是已知的 63319 */ && draws <= 18 && B.length <= 243 : tris <= 72e3 && draws <= 26 && B.length <= 320), id + ' 用量', [tris, draws, B.length]); ok(hi[1] > HT * .82 && hi[1] < HT * 1.45 && lo[1] > -.12 && hi[0] - lo[0] < 2.2, id + ' 骨架的範圍', [lo, hi]); most = Math.max(most, tris);
      const head = [...parts].some(p => /head|face/.test(p)), hair = [...parts].some(p => /hair/.test(p)), robe = [...parts].filter(p => !/head|face|hair|hand|body|eye|beard/.test(p)).length, key = (form || '-') + c.outfit; ok(head && hair && robe >= 1, id + ' 頭、髮、衣都在', [...parts]);
      const cloth = [...parts].filter(p => !/hair|beard|head|face|eye|accessories/.test(p)).sort().join(); if (BASE[key] === undefined) BASE[key] = cloth; else eq(cloth, BASE[key], id + ' 同一套衣裳每次件數都一樣');      // accessories 是漣月髮型附的簪，跟髮不跟衣
    } catch (e) { ok(false, id + ' 建得起來', String(e && e.stack || e).slice(0, 380)); a = null; break; }
  }
  if (a) a.dispose(); return most;
}
const v = new V3();
if (arg.includes('--bodies')) { const m = await bodies(opt('bodies', 60)); console.log(J({ n, bad, most: Math.round(m) })); process.exit(bad ? 1 : 0); }

sec('一、舊存檔讀進來再存回去，一個位元組都不變');
{
  const g = box(null), D = g.H.GAME_DNA, base = { v: 1, made: 'creator', t: 1700000000000, granted: 1 }, r = (addr) => ({ sur: '沈', given: '清瑤', addr, origin: 'genglu', roots: { metal: 12, wood: 71, water: 40, fire: 8, earth: 33 }, rootMode: 'fate', mut: null, fates: ['tianling', 'jianqi'], rolls: 1, aspire: 'qinglian', blade: 'ling', alloc0: { vitality: 2, spirit: 3 } });
  const looks = [null, { outfit: 'susha', hair: 'tail' }, { colors: { hair: '#222222', iris: '#4fa39a' }, body: { height: .5, bust: -.4 }, face: { eye: 'phoenix', pts: { chin: [0, 3, 0] } } }, ...LY.LOOKS.map(([, l]) => l)];
  for (const addr of ['f', 'm']) for (const [i, l] of looks.entries()) {
    const a = g.H.fix({ ...base, dna: i % 2 ? D : null, look: l, rpg: r(addr) }), t0 = J(a), daolv = { c: { lin: { aff: 66, ev: 3, gift: 1, chat: 2 } }, partner: 'lin', bxp: 7, dual: 5, guard: 0, note: { lin: 2 } }, b = box({ hero: a, daolv }), s0 = J(b.save.data);
    b.run('src/xx/53-ren.js'); b.run('src/xx/99-daolv.js'); b.H.onStart(false, {}); { const c = { ...b.save.data }; delete c.ren; eq(J(c), s0, `讀檔不改存檔，只多一本人情 ${addr}${i}`); }; eq(b.applied.at(-1), a.look, `畫面上還是原來的造型 ${addr}${i}`); ok(!/"(form|build)"/.test(J(b.save.data)), `不會多出體格欄位 ${addr}${i}`); eq(J(g.H.fix(JSON.parse(t0))), t0, `存回再讀 ${addr}${i}`);
    b.H.commit(b.H.get()); const c = b.save.data.hero; eq({ ...c, t: 0 }, { ...JSON.parse(t0), t: 0 }, `重存一次也一樣 ${addr}${i}`); ok(c.rpg.addr === addr, '稱謂不動');
  }
  eq(g.H.formInfo(null), { id: null, sex: 'f', stage: 'youth', keys: null }, '沒有體格欄位就是漣月');
}
sec('二、六位主角、成品造型、挑選清單');
{
  const { K, H } = box(null), F = LY.FORMS; ok(new Set([...K.HEROES, ...K.PRESETS].map(p => p.id)).size === K.HEROES.length + K.PRESETS.length, '代號不重複');
  const cnt = (s, k) => K.PRESETS.filter(p => p.sex === s && !!p.kid === k).length; eq([cnt('m', false), cnt('f', false), cnt('m', true), cnt('f', true)], [6, 6, 3, 3], '成品造型的數目');
  for (const p of [...K.HEROES, ...K.PRESETS]) { if (!p.look) continue; const d = K.dress(p.look), I = H.formInfo(d), src = { ...p.look }; delete src.scheme; for (const k in src) if (typeof src[k] === 'object') for (const j in src[k]) ok(d[k] && d[k][j] === src[k][j], `${p.id} 的 ${k}.${j} 認得`, src[k][j]); else ok(d[k] === src[k], `${p.id} 的 ${k} 認得`, src[k]); ok(I.sex === p.sex && (I.stage === 'child') === !!(p.kid || p.stage === 'child'), p.id + ' 性別與年紀'); eq(LY.cleanLook(d), LY.cleanLook(LY.cleanLook(d)), p.id + ' 漣月的程式也認得'); const c = LY.cleanLook(d); ok(c.outfit === d.outfit && c.hair === d.hair, p.id + ' 衣髮', [c.outfit, c.hair]); }
  for (const id in F) { const I = H.formInfo({ form: id }); if (F[id].stage === 'elder') { ok(I.id === null, id + ' 長者不給主角'); continue; } const T = H.FORM_KEYS, G = I.keys, C = LY.faceChoices(F[id]), ids = a => a.map(x => x.id).sort(), same = (a, b, m) => eq([...a].sort(), b, id + ' ' + m); same(G.outfit, ids(LY.outfitChoices(F[id])), '衣裳清單一致'); same(G.type, ids(C.types), '臉型清單一致'); same(G.build, ids(C.builds), '身型清單一致'); for (const k of ['lids', 'brow', 'nose', 'lips', 'mark']) same(G[k], ids(C[k]), k + ' 清單一致'); same(G.body, [...F[id].sliders].sort(), '滑桿一致'); for (const b of LY.hairChoices(F[id])) for (const f of b.fronts) ok(H.fixLook({ form: id, hair: f.hair }).hair === f.hair, id + ' 髮型 ' + f.hair); for (const h of G.hair) ok(Object.hasOwn(F[id].hairs, h), id + ' 成套髮型 ' + h); if (T && I.stage === 'adult') { if (I.sex === 'm') same(T.beard, ids(C.beard), '鬍鬚'); same(T.age, ids(C.age), '歲月'); } }
}
sec('三、換性別、換年紀');
{
  const { K, H } = box(null), forms = [null, 'mYouth', 'mAdult', 'mChild', 'fYouth', 'fAdult', 'fChild'];
  for (let i = 0; i < 400; i++) {
    const a = pk(forms), b = pk(forms), l = K.random(a ? { form: a } : null, 'all'); if (R() < .5) l.face = { ...l.face, eyeSize: .05, pts: { chin: [0, 2, 0] } }; const src = H.fixLook(l), r = K.toForm(src, b, null), I = H.formInfo(r.look), id = `${a || '漣月'}→${b || '漣月'}`; ok(I.id === b, id + ' 換到指定的體格', I.id); eq(H.fixLook(r.look), r.look, id + ' 結果合法');
    for (const s of K.KEEP) ok(K.colorOf(r.look, s) === K.colorOf(src, s), `${id} ${s} 留著`, [K.colorOf(src, s), K.colorOf(r.look, s)]); const J1 = H.formInfo(src);
    const o0 = K.outfitOf(src), o1 = K.outfitOf(r.look), can = I.keys ? I.keys.outfit.includes(o0) : ['shuangyue', 'susha'].includes(o0); ok(can ? o1 === o0 : r.notes.includes('衣裳') && o1 !== o0, id + ' 能穿的留著，不能穿的要說', [o0, o1, r.notes]); ok((K.hairOf(src) !== K.hairOf(r.look)) === r.notes.includes('髮型'), id + ' 髮型換了要說', [K.hairOf(src), K.hairOf(r.look), r.notes]); void J1;
  }
  eq(K.toForm(null, 'mYouth', null), { look: { form: 'mYouth' }, notes: [] }, '沒動過的漣月換成澹曦：就是澹曦原本的樣子'); eq(K.toForm({ form: 'mYouth' }, null, { form: 'mYouth' }).look, {}, '換回漣月：完全是她本人');
}
sec('四、幼年');
{
  const { K, H } = box(null), O = ['c_duanhe', 'c_jiaao', 'c_daopao'], SC = new Set(['height']);
  for (const form of ['mChild', 'fChild']) for (const outfit of ['shuangyue', 'susha', 'w_liyi', 'm_xuanjin', 'wuxiu', 'w_fengkai', 'nope', 7]) { const l = H.fixLook({ form, outfit, hair: 'yunfeng', build: 'f_tall', colors: { lip: '#ff0000', shadow: '#112233' }, body: { height: .5, bust: 1, waist: -1, leg: 1, shoulder: 1, hip: 1, slim: 1, head: 1 }, face: { eyeSize: .1, pts: { chin: [1, 2, 3] }, beard: 'h_long', age: 'a_mid', type: 'f_cool' } }); eq(l, { form, body: { height: .5 } }, form + ' 大人的衣服、身形、臉一律丟掉'); ok(!Object.keys(LY.cleanLook({ form, colors: { lip: '#ff0000', shadow: '#112233' } }).colors).length, form + ' 孩子不上妝'); const c = LY.mergeLook(LY.DEFAULT_LOOK, l); ok(O.includes(c.outfit), form + ' 穿童裝', c.outfit); }
  for (let i = 0; i < 200; i++) { const l = K.random({ form: pk(['mChild', 'fChild']) }, pk(['all', 'body', 'outfit', 'face', 'hair', 'colors'])); ok(O.includes(K.outfitOf(l)) && !l.build && Object.keys(l.body || {}).every(k => SC.has(k)), '隨機的孩子只穿童裝、只有身高', l); }
  const mk = look => ({ hero: H.fix({ v: 1, made: 'creator', look, rpg: { sur: '沈', given: '月', addr: 'f' }, granted: 1 }) }); let b = box(mk({ form: 'fChild' })); b.H.commit({ ...b.H.get(), look: { form: 'fYouth' } }); ok(b.H.get().look.form === 'fYouth', '孩子可以長大'); b.H.commit({ ...b.H.get(), look: { form: 'mAdult' } }); eq([b.H.get().look.form, b.H.get().rpg.addr], ['mAdult', 'm'], '青年成年可以換，稱謂跟著');
  for (const form of ['fChild', 'mChild']) { b.H.commit({ ...b.H.get(), look: { form } }); ok(b.H.get().look.form === 'mAdult', '長大了不能變回孩子', b.H.get().look); } b = box(mk(null)); b.H.commit({ ...b.H.get(), look: { form: 'fChild' } }); eq(b.H.get().look, null, '漣月也不能變回孩子'); ok(H.formInfo({ form: 'fElder' }).id === null && H.fixLook({ form: 'mElder' }) === null, '長者只給遊戲裡的人物');
}
sec('五、情緣總閘');
{
  const rpg = { sur: '沈', given: '月', addr: 'f' }, full = { c: { lin: { aff: 90, ev: 3, gift: 1, chat: 2 }, bai: { aff: 30, ev: 1, gift: 0, chat: 0 } }, partner: 'lin', bxp: 9, dual: 5, guard: 0, note: {} };
  const mk = form => box({ hero: { v: 1, made: 'creator', t: 1, dna: null, look: form ? { form } : null, rpg, granted: 1 }, daolv: full }); const g = mk('mYouth'), Q = g.XX.romance; eq(Q.MIN_AGE, 20, '對象至少 20 歲');
  for (const id in Q.who) { const w = Q.who[id]; ok(Q.ok(id) === (w.love === true && w.age >= 20), id + ' 的關卡', w); } ok(!Q.ok('xiaoan') && Q.who.xiaoan.age < 19, '趙小安永遠不行'); for (const x of ['', null, undefined, '__proto__', 'constructor', 'nobody', 3]) ok(!Q.ok(x), '不在名單上的不行', x); Q.who.lin.age = 18; ok(!Q.ok('lin'), '年紀不到就關'); Q.who.lin.age = 24; Q.who.lin.child = true; ok(!Q.ok('lin'), '幼年對象就關'); delete Q.who.lin.child;
  g.run('src/xx/53-ren.js'); g.run('src/xx/99-daolv.js'); const API = b => b.XX.daolv || b.XX.lovers; const A = API(g); ok(!!A, '情緣譜的介面', Object.keys(g.XX)); if (A) {
    ok(A.partner && A.partner() && (A.partner().id || A.partner()) === 'lin', '成人的道侶還在', A.partner()); const mods = b => Object.assign({}, ...b.XX.combat.modSources.map(f => f())); ok(mods(g).crit > 0, '成人有道侶加成', mods(g)); eq(g.save.data.daolv, full, '成人讀檔不改情緣');
    for (const form of ['mChild', 'fChild']) { const b = mk(form); b.run('src/xx/53-ren.js'); b.run('src/xx/99-daolv.js'); const B = API(b); ok(!B.partner(), form + ' 沒有道侶', B.partner()); eq(mods(b), {}, form + ' 沒有道侶加成'); eq(b.save.data.daolv.kept, full, form + ' 舊資料整份留著'); ok(!b.save.data.daolv.partner && !Object.keys(b.save.data.daolv.c).length, form + ' 現用資料清空');
      for (const id of Object.keys(b.XX.romance.who)) { ok(!b.XX.romance.ok(id), form + ' 對誰都不行', id); if (B.addAff) B.addAff(id, 50); if (B.talk) B.talk(id); } ok(!Object.values(b.save.data.daolv.c).some(c => c.aff > 0), form + ' 加不了情緣', b.save.data.daolv.c);
      const T = JSON.stringify(b.save.data.daolv); b.H.commit({ ...b.H.get(), look: { form: form === 'mChild' ? 'mAdult' : 'fAdult' } }); ok(b.XX.romance.ok('lin') && !B.partner(), '長大後可以重新開始，舊情緣不會自己回來'); eq(b.save.data.daolv.kept, JSON.parse(T).kept, '長大後舊資料仍在'); }
    for (const [who, form] of [['mYouth', 'mChild'], [null, 'fChild']]) { const b = mk(who); b.run('src/xx/53-ren.js'); b.run('src/xx/99-daolv.js'); b.H.commit({ ...b.H.get(), look: { form } }); ok(API(b).partner(), '成人改不成孩子，道侶也不受影響'); }
  }
}
sec('六、隨機造型（資料）');
{ const { K, H } = box(null); for (let i = 0; i < 1500; i++) { const f = pk([null, 'mYouth', 'mAdult', 'mChild', 'fYouth', 'fAdult', 'fChild']), l = K.random(f ? { form: f } : null, 'all'), T = f ? LY.FORMS[f] : LY; const c = LY.cleanLook(l); ok(c.outfit === l.outfit && c.hair === l.hair, '隨機的衣髮這個體格都有', [f, l.outfit, l.hair]); ok(Object.values(l.colors).every(x => hex.test(x)), '顏色格式'); eq(H.fixLook(l), l, '隨機結果合法'); void T; const p = K.random(l, 'outfit'); eq([p.hair, p.face, p.body, p.build], [l.hair, l.face, l.body, l.build], '只換衣裳時別的不動'); const q = K.random({ ...l, face: { ...l.face } }, 'all', true); eq(q.face, l.face, '留著臉'); } }

if (!arg.includes('--quick')) {
  sec('七、300 副隨機造型真的建出來（缺件、破面、用量）'); const t = Date.now(), tot = opt('total', 300), jobs = 6, q = Array.from({ length: jobs }, (_, i) => i + 1); let done = 0, most = 0;
  const one = async () => { while (q.length) { const s = q.shift(); await new Promise(res => { const p = spawn(process.execPath, [SELF, '--bodies', String(Math.ceil(tot / jobs)), '--seed', String(s * 31)], { stdio: ['ignore', 'pipe', 'inherit'] }); let o = ''; p.stdout.on('data', d => { o += d; }); p.on('close', c => { const L = o.trim().split('\n'), last = L.pop(); let r = null; try { r = JSON.parse(last); } catch (e) { /* */ } if (!r) { ok(false, '第 ' + s + ' 批中斷', [c, last]); res(); return; } n += r.n; bad += r.bad; most = Math.max(most, r.most); L.forEach(x => console.log(x)); done += Math.ceil(tot / jobs); console.log(`  ${done} 副，${Math.round((Date.now() - t) / 1000)} 秒`); res(); }); }); } };
  await Promise.all([one(), one()]); console.log(`  低級別最多 ${most} 面`);
}
console.log(bad ? `\n${bad} 項失敗（共 ${n} 項）` : `\n全部通過（${n} 項檢查）`); process.exit(bad ? 1 : 0);
