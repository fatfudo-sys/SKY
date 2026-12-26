// 道侶八人的自動測試（不開瀏覽器）：人人在三種畫質建得出來、年紀與情緣總閘、一個人只有一個身體、青梅竹馬兩個版本與玩伴線的每一句話、舊存檔。
//   node tools/test-people.mjs            全部（約兩分鐘）；--quick 不建身體（數秒）。通過時結束碼 0
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url'; import { bundle } from './bundle-esm.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), quick = process.argv.includes('--quick'), J = x => JSON.stringify(x);
let bad = 0, n = 0; const ok = (c, m, x) => { n++; if (!c) { bad++; if (bad < 40) console.log('  失敗：' + m + (x === undefined ? '' : '  ' + String(J(x)).slice(0, 300))); } return c; }, eq = (a, b, m) => ok(J(a) === J(b), m, [a, b]), sec = s => console.log(s);
const LY = (0, eval)('(' + bundle(path.join(ROOT, 'src/lianyue/index.js'), { strip: s => s }).code + ')')(), tables = { ...LY, DEFAULT: LY.DEFAULT_LOOK, clean: LY.cleanLook }, IDS = ['lin', 'su', 'bai', 'fang', 'lian', 'awu', 'bond', 'bondf'];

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
}
sec('二、一個人只有一個身體');
{
  const g = box({}), T = g.XX.lovers.taken, base = { name: '林岫' }, node = { name: '林岫', sagaFig: 1 }, mate = { name: '林岫', mate: 1 }, riv = { name: '林岫', rival: 1 }; g.figs.push(base); ok(!T('林岫'), '只有平常的那一位：照常站著'); g.figs.push(node); ok(T('林岫') === node && !T('林岫', 2), '劇情的那一位出場，平常的讓開'); g.figs.push(mate); ok(T('林岫', 2) === mate && !T('林岫', 3), '同行時劇情的位置不再放一個'); g.XX.enemies.push(riv); ok(T('林岫', 3) === riv, '切磋時同行的那一位也讓開'); riv.dead = true; mate.gone = true; node.dead = true; ok(!T('林岫'), '都走了就回到平常'); ok(!T('方遠'), '別人不受影響');
  for (const [f, re] of [['88-ch1-story', /n\.want\(\) && !\(XX\.lovers && XX\.lovers\.taken/], ['97-spar', /XX\.lovers\.taken\(n\.name\)\) return false/], ['99-saga-1-engine', /XX\.lovers\.taken\(n\.npc, 2\)/], ['99-saga-1-engine', /XX\.lovers\.taken\(n, 3\)/]]) ok(re.test(read('src/xx/' + f + '.js')), f + ' 有先問過');
  const all = fs.readdirSync(path.join(ROOT, 'src/xx')).filter(f => f.endsWith('.js')); for (const f of all) { const s = read('src/xx/' + f); ok(!/(mk_tea|水生！|船娘|茶博士)[^\n]{0,60}阿蓮/.test(s) && !/最好的兄弟/.test(s), f + ' 阿蓮只有聽雨茶樓那一位；方遠說的是最好的朋友'); }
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
  sec('五、八個人在三種畫質真的建出來'); const cap = { low: 62e3, med: 100e3, high: 260e3 };
  for (const lv of ['low', 'med', 'high']) for (const id of IDS) try {
    LY.setDetail(lv); const a = await LY.createAvatar({ look: { form: 'p_' + id }, weapon: null, onPause: () => new Promise(r => setImmediate(r)) }); for (let t = 0; t < 3; t++) a.update(1 / 20, { velocity: [0, 0, 0], wind: [0, 0, 0] }); a.object.updateMatrixWorld(true); let tris = 0, draws = 0; const r = a.fairy.rig, F = r.form, v = new LY.GX.Vector3(); let nan = 0; r.root.traverse(o => { if (!o.geometry || !o.visible || o.userData.isProxy) return; draws++; tris += (o.geometry.userData.lod?.[0] ?? o.geometry.index?.count ?? 0) / 3; }); for (const b of r.bones) { b.getWorldPosition(v); if (![v.x, v.y, v.z].every(Number.isFinite)) nan++; }
    ok(!nan, `${id} ${lv} 骨架正常`); ok(tris > 9000 && tris <= cap[lv] && draws <= 18 && r.bones.length <= 243, `${id} ${lv} 用量`, [Math.round(tris), draws, r.bones.length]); ok(Math.abs(F.H - LY.PEOPLE[id].H) < .02, id + ' 身高', F.H); ok(F.stage !== 'child', id + ' 是大人'); for (const c of new Set([LY.PEOPLE[id].gesture, 'dual', 'bow', 'cast', 'meditate', 'talk'])) if (c) ok(!!a.play(c, {}) !== undefined, id + ' ' + c); a.dispose(); await new Promise(r2 => setImmediate(r2));
  } catch (e) { ok(false, id + ' ' + lv + ' 建得起來', String(e && e.stack || e).slice(0, 280)); }
}
console.log(bad ? `\n${bad} 項失敗（共 ${n} 項）` : `\n全部通過（${n} 項檢查）`); process.exit(bad ? 1 : 0);
