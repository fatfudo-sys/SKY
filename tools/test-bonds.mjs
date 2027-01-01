// tools/test-bonds.mjs — 人情（親密度、喜好、送禮、人緣冊）。在 Node 裡開整個遊戲，不用瀏覽器。
//   node tools/test-bonds.mjs [page.html] [--only data,rules,gift,heart,talk,child,convert,prices] [--saves none,full]
//   convert 用 tools/bond-saves.json：改成一個親密度之前的版本存的 15 份存檔與當時的數字。轉換後任何一項都不准變差。一份約半分鐘，可用 --saves 分開跑
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { execFileSync } from 'node:child_process'; import { boot } from './headless.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url)), A = process.argv.slice(2), opt = k => { const i = A.indexOf('--' + k); return i < 0 ? null : (A[i + 1] || '').split(','); }; let page = A[0] && !A[0].startsWith('--') ? path.resolve(A[0]) : '';
if (!page) { page = path.join(process.env.TMPDIR || '/tmp', 'bonds-' + process.pid + '.html'); execFileSync('node', [path.join(dir, '..', 'build.mjs'), page, '--quiet']); process.on('exit', () => fs.rmSync(page, { force: true })); }
const only = opt('only'), on = k => !only || only.includes(k); let ok = 0, bad = 0; const C = (c, t, d) => { if (c) ok++; else { bad++; console.log('  不合格 ' + t + (d === undefined ? '' : '：' + JSON.stringify(d).slice(0, 400))); } }, H = t => console.log('◆ ' + t);
const KEY = 'yunmeng.save.v1', SAVES = JSON.parse(fs.readFileSync(path.join(dir, 'bond-saves.json'), 'utf8')), one = n => SAVES.find(s => s.name === n), get = async n => boot(page, { store: { [KEY]: JSON.stringify(one(n).data) } });
const sg = d => JSON.stringify((((d.ch2 || {}).flags || {}).saga || {}).bond || null);
const errsOf = W => W.errs.filter(e => !/^error \[frame\][^]*setCommon/.test(e));      // 假畫布上偶爾畫不出來的一格，不是遊戲的錯
const J = (W, f, ...a) => JSON.parse(W.run('JSON.stringify((' + f + ')(' + a.map(x => JSON.stringify(x)).join(',') + ') ?? null)'));
// 對話攔下來看，不畫出來
const TRAP = `XX.__t = XX.__t || (() => { const o = { d: null }; const u = XX.ui; o.base = u.talk; u.talk = function (d) { o.d = d; return true; }; return o; })()`;

const PROBE = () => {
  const o = {}, R = XX.ren, D = XX.daolv; o.kid = XX.heroIsChild(); o.p = {}; for (const k in R.state.p) o.p[R.name(k)] = { a: R.get(k), ty: R.ty(k) }; o.partner = D.partner(); o.lv = D.bondLv(); const M = {};
  for (const f of XX.combat.modSources) { const m = f() || {}; for (const k in m) if (typeof m[k] === 'number') M[k] = Math.round(((M[k] || 0) + m[k]) * 100) / 100; } o.all = M; o.wed = {}; for (const c of D.cands) o.wed[c.id] = D.canWed(c.id);
  o.aff = {}; for (const c of D.cands) o.aff[c.id] = D.aff(c.id); o.master = XX.ch1.state.master; o.shifu = XX.shifu.state; o.reps = XX.ch2World.state.reps; o.annexed = XX.ch2World.state.annexed; o.learned = XX.player.learned; o.once = Object.keys(XX.people.state.once).length; o.hp = Math.round(XX.player.hpMax); o.stones = XX.player.stones; o.bond = R.get('bond'); o.choice = XX.bond.state.choice; o.kept = R.state.kept || null; return o;
};

if (on('convert')) {
  const pick = opt('saves') || SAVES.map(s => s.name);
  for (const n of pick) {
    const s = one(n), w = s.was; H('舊檔 ' + n); const W = await get(n); W.run('XX.combat.recalc()'); const a = J(W, PROBE);
    C(a.kid === w.kid, '還是同一個主角'); for (const k in w.bond) C((a.p[k] || { a: 0 }).a >= w.bond[k], k + ' 的交情不少', [w.bond[k], a.p[k]]);
    if (!w.kid) { for (const i in w.dl) { C(a.aff[i] >= w.dl[i].aff, i + ' 的情誼不少', [w.dl[i].aff, a.aff[i]]); if (w.dl[i].wed) C(a.wed[i].ok, i + ' 本來能結為道侶，現在也能', a.wed[i]); } C(a.bond >= w.bd.aff, '青梅竹馬的好感不少', [w.bd.aff, a.bond]); } else C(a.bond >= w.bd.aff, '玩伴的情誼不少');
    C(a.partner === w.partner && a.lv >= w.lv, '道侶與羈絆照舊', [w.partner, w.lv, a.partner, a.lv]); C(a.choice === w.bd.choice, '告白的答覆照舊'); C(a.master === w.master && a.shifu.tea === w.shifu.tea && a.shifu.m === w.shifu.m, '師父與敬茶照舊');
    for (const k in w.reps) C(a.reps[k] === w.reps[k], '聲望照舊 ' + k); C(w.annexed.every(x => a.annexed.includes(x)), '據點照舊'); for (const k in w.learned) C(a.learned[k] === w.learned[k], '學過的武功照舊 ' + k); C(a.once >= w.once, '學過的本事照舊'); C(a.stones === w.stones, '靈石照舊');
    for (const k in w.all) C((a.all[k] || 0) >= w.all[k] - .011, '加成不少 ' + k, [w.all[k], a.all[k]]); C(a.hp >= w.hp, '氣血不少', [w.hp, a.hp]);
    if (w.master && w.shifu.tea) C(Object.values(a.p).some(x => x.ty === '師' && x.a >= 101), '敬過茶的師父是 101'); if (w.partner) C(Object.values(a.p).some(x => x.ty === '侶' && x.a >= 101), '道侶從 101 起');
    C(!!W.store.get(KEY + '.pre-ren') || n === 'none', '轉換前留了一份'); const raw = JSON.parse(W.store.get(KEY + '.pre-ren') || '{}'); if (raw.daolv) C(!raw.ren, '留的那一份是轉換之前的');
    // 再讀一次不變；舊帳還在原處
    const twice = J(W, () => { XX.save.flush(); const a = JSON.stringify(XX.ren.state.p); XX.ren.reload(); return [a, JSON.stringify(XX.ren.state.p)]; }); C(twice[0] === twice[1], '讀第二次一模一樣'); const d = JSON.parse(W.store.get(KEY)); C(sg(d) === sg(s.data), '舊帳留在原處');
    if (n === 'middle') { const r = J(W, () => { const f = XX.save.get('ch2').flags.saga.bond, k = Object.keys(f)[0], v = f[k]; XX.ren.rec(k, 1).a = 90; f[k] = 97; XX.save.set('ch2', XX.save.get('ch2')); XX.ren.reload(); const a = XX.ren.get(k); f[k] = 20; XX.ren.reload(); return [a, XX.ren.get(k), v]; }); C(r[0] === 97 && r[1] === 97, '用舊版玩過再回來：取較高的，不會降', r); }
    if (n === 'partner-bond') {      // 扣掉的要留得住：送錯禮、和離，再讀檔、開人緣冊都不會被舊帳補回來；舊版真的玩過才取較大值
      const r = J(W, () => { const R = XX.ren, o = {}, b = XX.save.get('daolv'), re = () => { XX.save.flush(); R.reload(); R.sync(); return R.get('bond'); }; b.bxp = 14; XX.save.set('daolv', b); R.rec('bond').a = 105; R.reload(); o.a = R.get('bond'); o.b = o.a + R.bad('bond', 3); o.c = re(); o.lv = XX.daolv.bondLv(); R.state.d = {}; XX.daolv.state.dual = 0; XX.daolv.dual('bond'); o.x = XX.save.get('daolv').bxp; o.d = re(); const e = XX.save.get('daolv'); e.bxp = 18; XX.save.set('daolv', e); o.e = re();
        e.partner = null; e.bxp = 0; XX.save.set('daolv', e); R.tie('bond', null, 70).dv = 1; o.f = re(); const c = XX.save.get('ch2'); c.flags = c.flags || {}; c.flags.saga = c.flags.saga || {}; (c.flags.saga.bond = c.flags.saga.bond || {}).葉小舟 = 88; XX.save.set('ch2', c); o.g = re(); o.h = R.get('葉小舟'); return o; });
      C(r.a === 105 && r.b === 102 && r.c === 102 && r.lv === 2, '道侶送錯禮扣的分留得住', r); C(r.x === 15 && r.d === 102, '新版雙修不會被當成舊版玩過', r); C(r.e === 107, '舊版把羈絆練高了，取較高的', r); C(r.f === 70 && r.g === 70 && r.h === 88, '和離之後，別人的舊帳變了也不會把他補回來', r);
    }
    C(!errsOf(W).length, '沒有錯誤', errsOf(W).slice(0, 2));
  }
}

let W = null; const base = async () => W || (W = await get('middle').then(w => { w.run(TRAP); w.start && w.start(); return w; }));
if (on('data')) {
  H('喜好表'); await base();
  const r = J(W, () => {
    const L = XX.renLikes, bad = [], who = L.people(), names = XX.people.list.map(n => n.name), town = XX.world.town.npcs.map(n => n.name);
    for (const n of who) { const q = L.of(n); if (!q.love.length && !q.like.length) bad.push(n + ' 沒有喜歡的'); if (!q.bad.length) bad.push(n + ' 沒有不喜歡的'); for (const i of q.bad) if (q.love.includes(i) || q.like.includes(i)) bad.push(n + ' 又喜歡又不喜歡 ' + i); for (const i of q.love.concat(q.like, q.bad)) if (!L.sendable(i)) bad.push(n + ' ' + i + ' 送不了'); if (!q.adult) for (const i of q.love.concat(q.like)) if (L.taste(n, i) === 'no') bad.push(n + ' 孩子收不了 ' + i); if (!L.voice[q.v]) bad.push(n + ' 口吻'); if (q.q && !/^(侶|師|同|友|長|童)(、(同|友|師|童))?$/.test(q.q)) bad.push(n + ' 可成 ' + q.q); }
    const lv = Object.values(XX.romance.who).filter(w => w.love).map(w => w.name || 'bond'); for (const n of who) if (/侶/.test(L.of(n).q) && n !== '青梅竹馬' && !lv.includes(n)) bad.push(n + ' 不是道侶人選');
    const main = L.main.map(n => [n, L.of(n)]); for (const [n, q] of main) { for (const k of ['love', 'like', 'ok', 'oops', 'bad', 'with']) if (!q.say || !q.say[k] || !q.say[k].length) bad.push(n + ' 少了 ' + k); if (!XX.ren.idOf(n) && n !== '青梅竹馬' && q.say.with.length < 3) bad.push(n + ' 的事不到三段'); }
    return { bad, miss: L.miss, lack: names.filter(n => !L.of(n)), town: town.filter(n => !L.of(n)), n: who.length, main: main.length, alco: ['趙小安', '虎子', '阿豆'].map(n => L.taste(n, 'cs_huang')) };
  });
  const w = J(W, () => {      // 每個人自己的話：都有、不重複、他她沒用錯、長度手機放得下、孩子不提酒
    const L = XX.renLikes, B = XX.renPeople, I = XX.townLife.items, o = { lack: [], dup: [], she: [], long: [], left: [], wine: [], thin: [], extra: [], item: [], n: 0, max: 0 }, seen = {}, K = ['love', 'like', 'ok', 'oops', 'bad', 'worst', 'hun'], main = new Set(L.main);
    const narr = t => t.replace(/「[^」]*」/g, '').replace(/『[^』]*』/g, ''), out = (n, t) => B.fill(n, t.split('{物}').join('某物'));
    const check = (n, k, raw, own) => { const t = out(n, raw), len = t.replace(/\n/g, '').length; o.n++; if (len > o.max) { o.max = len; o.at = n + ' ' + k; } if (len > 110 || t.split('\n').length > 5) o.long.push([n, k, len]); if (/[{}|／]|undefined/.test(t)) o.left.push([n, k, t.slice(0, 30)]); if ((t.match(/「/g) || []).length !== (t.match(/」/g) || []).length) o.left.push([n, k, '引號']); if (own) { if (seen[raw] && seen[raw] !== n) o.dup.push([n, seen[raw], raw.slice(0, 20)]); seen[raw] = n; } return t; };
    for (const n of L.people()) { const q = L.of(n), m = q.say, w = m || L.OWN[n] || {}; for (const k of ['love', 'like', 'oops']) if (!w[k]) o.lack.push(n + ' ' + k);
      for (const k of K) for (const raw of [].concat(w[k] || [])) { const t = check(n, k, raw, 1); if (raw.replace(/\n/g, '').length < 8 && k !== 'ok') o.thin.push([n, k]); if (!main.has(n) && narr(t).includes(B.she(n) ? '他' : '她') && !/他們|她們/.test(narr(t))) o.she.push([n, k, t.slice(0, 40)]); if (!q.adult && /酒|醉/.test(t)) o.wine.push([n, k]); }
      const A = B.acts(n); if (A.length < 3 && !main.has(n)) o.lack.push(n + ' 三道門'); if (new Set(A.map(a => a[1])).size !== A.length) o.dup.push([n, '自己']); for (const a of A) { check(n, a[0], a[1], (w.with || []).some(x => x[1] === a[1])); if (a[0].length > 12) o.long.push([n, a[0]]); } for (const i of q.love.concat(q.like, q.bad)) if (!I[i] || !I[i].name) o.item.push([n, i]); }
    for (const v in L.voice) for (const k in L.voice[v]) for (const raw of [].concat(...L.voice[v][k])) check('秦岳', v + k, raw, 0); for (const n in L.OWN) if (!L.of(n)) o.extra.push(n);
    o.quiet = /「[^「」]{7,}」/.test(JSON.stringify(L.OWN.寧不語)); o.g = ['秦芷', '柳青霜', '陸紅纓', '靜音', '阿菱'].every(B.she) && !['阿苓', '秦岳', '阿順', '覺明'].some(B.she); return o; });
  C(!w.lack.length, '每個人都有自己的話', w.lack); C(!w.extra.length, '沒有寫給不存在的人', w.extra); C(!w.dup.length, '沒有兩個人說同一句話', w.dup); C(!w.she.length && w.g, '他她沒有用錯', w.she); C(!w.long.length, '手機放得下', w.long); C(!w.left.length, '沒有漏換的字', w.left); C(!w.thin.length, '沒有敷衍的一句', w.thin); C(!w.wine.length, '孩子的話裡沒有酒', w.wine); C(!w.item.length, '每一樣都是遊戲裡的東西', w.item); C(!w.quiet, '寧不語不開口'); console.log('  台詞 ' + w.n + ' 段，最長 ' + w.max + ' 字（' + w.at + '）');
  C(!r.miss.length, '表上的東西都找得到', r.miss); C(!r.bad.length, '每一列都說得通', r.bad); C(!r.lack.length, '名冊上每個人都有喜好', r.lack); C(r.town.length < 1, '煙雨鎮每個人都有喜好', r.town); C(r.main === 24, '主要人物二十四位', r.main); C(r.alco.every(x => x === 'no'), '孩子不收酒', r.alco); console.log('  ' + r.n + ' 人');
}
if (on('rules')) {
  H('加減分的規矩'); await base();
  const r = J(W, () => {
    const R = XX.ren, o = {}; R.reset(); const P = n => R.rec(n, 1); o.first = R.act('葉小舟', 'errand'); let s = o.first; for (let i = 0; i < 40; i++) s += R.act('葉小舟', i % 2 ? 'errand' : 'help'); o.day = s;
    o.chat = 0; for (let i = 0; i < 9; i++) o.chat += R.act('韓石', 'chat'); o.soft = o.chat; for (let i = 0; i < 5; i++) o.soft += R.act('韓石', 'gift', 4); const bd = []; for (let i = 0; i < 4; i++) bd.push(R.bad('韓石', 3)); o.bad = bd;
    P('秦岳').a = 99; P('秦岳').g = 3; R.act('秦岳', 'errand', 20); o.cap = R.get('秦岳'); P('田七').a = 39; R.act('田七', 'errand', 10); o.gate = R.get('田七'); o.g = R.gate('田七'); R.story('田七', 6); o.sp = P('田七').sp; P('田七').h = 1; R.pass('田七'); o.after = R.get('田七');
    R.tie('林岫', '侶'); o.tie = R.get('林岫'); for (let i = 0; i < 9; i++) R.act('林岫', 'errand', 9); o.hold = R.get('林岫'); const b = []; for (let i = 0; i < 3; i++) b.push(R.bump('林岫')); o.bump = b; R.bad('林岫', 5); o.floor = R.get('林岫');
    const gs = ['賀三斤', '丁巧兒', '莫聞', '白露'].map(n => R.act(n, 'gift', 4)); o.four = gs; o.neg = (P('唐小棠').a = 1, R.bad('唐小棠', 5), R.get('唐小棠')); R.reset(); return o;
  });
  C(r.first === 5, '第一次差事 +5', r.first); C(r.day > 15 && r.day < 24, '做四十件事，一天也只有十幾分', r.day); C(r.chat <= 2 && r.soft <= 5.01, '聊天送禮一天最多 5', [r.chat, r.soft]); C(r.bad.reduce((a, b) => a + b, 0) >= -5, '一天最多扣 5', r.bad);
  C(r.cap === 100, '沒有定下關係，停在 100', r.cap); C(r.gate === 40 && r.g && r.g.i === 0, '40 有一道心事門', [r.gate, r.g]); C(r.sp > 0 && r.after > 40, '劇情給的分先存著，門開了再給', [r.sp, r.after]); C(r.tie === 101 && r.hold === 101, '101 以後平常的事不加分', [r.tie, r.hold]); C(r.bump[1] && !r.bump[2], '同心事一天兩件', r.bump); C(r.floor === 101, '定下關係後最低 101', r.floor); C(r.four[3] < r.four[0], '一天第四個人起，禮輕了', r.four); C(r.neg === 0, '不會變成負數');
}
if (on('gift')) {
  H('送禮'); await base();
  const r = J(W, () => {
    const R = XX.ren, B = XX.renPeople, T = XX.townLife, L = XX.renLikes, o = {}; R.reset(); const back = () => null, give = (n, i) => { T.give(i, 1); const a = R.get(n), d = B.ask(n, i, back); return [d.text, R.get(n) - a, d.choices.map(c => c.label)]; }, next = () => { R.state.d = {}; };
    o.q = B.mark('阿蓮', 'dish_mintcake'); o.love = give('阿蓮', 'dish_mintcake'); o.same = give('阿蓮', 'dish_mintcake'); o.none = T.give('dish_mintcake', 1) && 0; o.left = R.spare('阿蓮', 'gift'); o.know = B.mark('阿蓮', 'dish_mintcake');
    R.rec('阿蓮', 1).a = 30; next(); o.oops = give('阿蓮', 'tigerBone'); o.warn = give('阿蓮', 'tigerBone'); const d = B.ask('阿蓮', 'tigerBone', back), a = R.get('阿蓮'); d.choices.find(c => c.label === '還是送').act(); o.knew = R.get('阿蓮') - a;
    R.rec('白芷', 1).a = 30; o.hun = give('白芷', 'tr_34'); const e = B.ask('白芷', 'tr_34', back), b = R.get('白芷'); if (!T.has('tr_34')) T.give('tr_34', 1); e.choices[1].act(); o.hun2 = R.get('白芷') - b;
    o.wine = give('趙小安', 'cs_shao')[1]; o.wineKept = T.has('cs_shao'); o.sword = L.taste('趙小安', 'tr_24'); o.quest = ['it_50', 'q_core_token', 'it_52'].map(L.sendable); const g = B.gift('柳如眉', back); o.page = g.choices.length; o.notes = g.choices.slice(0, 7).map(c => c.note); o.noLong = g.choices.every(c => c.label.length < 18);
    next(); R.rec('葉小舟', 1).a = 20; o.all = Object.keys(B.known('葉小舟').like).length === L.of('葉小舟').love.concat(L.of('葉小舟').like).length; o.bad0 = Object.keys(B.known('葉小舟').bad).length; R.rec('葉小舟').a = 40; o.bad1 = Object.keys(B.known('葉小舟').bad).length; o.rare = B.ask('葉小舟', 'pill_14', back).choices.map(c => c.label); R.reset(); return o;
  });
  C(r.q === 'q' && r.know === 'love', '送過就知道他喜歡', [r.q, r.know]); C(r.love[1] === 4 && /親密度 \+4/.test(r.love[0]), '最愛 +4', r.love); C(r.same[1] <= 1 && /連著送/.test(r.same[0]), '同一樣連著送，五分裡只剩一分', r.same); C(r.left === 0, '一天兩次'); C(r.oops[1] === -1, '第一次送錯只扣 1', r.oops); C(r.warn[2].includes('還是送'), '記得他不喜歡，會先問', r.warn); C(r.knew === -3, '明知還送扣 3', r.knew);
  C(r.hun[1] === 0 && /別讓小百看見/.test(r.hun[0]), '白芷的千足囊第一次不扣', r.hun); C(r.hun2 <= -3, '第二次就重了', r.hun2); C(r.wine === 0 && r.wineKept > 0 && r.sword === 'no', '孩子不收酒與兵器', [r.wine, r.wineKept, r.sword]); C(r.quest.every(x => !x), '任務物與靈石送不了', r.quest); C(r.page <= 13 && r.noLong, '送禮頁一頁放得下', r.page); C(r.all && !r.bad0 && r.bad1 > 0, '20 知道喜歡、40 知道不喜歡', [r.all, r.bad0, r.bad1]); C(r.rare.includes('再想想'), '貴重的先問', r.rare);
}
if (on('heart')) {
  H('心事門：每一個人都走得到 100'); await base();
  const r = J(W, () => {
    const R = XX.ren, B = XX.renPeople, L = XX.renLikes, D = XX.daolv, stuck = [], days = []; for (const n of L.people()) {
      R.reset(); const k = n === '青梅竹馬' ? 'bond' : n, id = R.idOf(R.key(k)), ways = Math.max(0, B.ways(R.key(k))); let d = 0; const kinds = ['errand', 'duel', 'pal', 'teach', 'contest'].slice(0, ways);
      if (id && id !== 'bond') { const q = D.state.c[id]; if (q) q.ev = 0; }
      for (; d < 400 && R.get(k) < 100; d++) { R.state.d = {}; R.act(k, 'chat'); R.act(k, 'chat'); R.act(k, 'gift', 4); R.act(k, 'gift', 3); for (const x of kinds) R.act(k, x); const g = R.gate(k); if (g && g.heart && id && id !== 'bond') D.state.c[id] ? D.state.c[id].ev = g.i + 1 : 0; if (B.due(k)) { const t = B.together(k, () => null); if (!t) stuck.push(k + ' 沒有話'); } R.pass(k); }
      if (R.get(k) < 100) stuck.push([n, R.get(k), R.gate(k), ways]); days.push([d, n]); } days.sort((a, b) => a[0] - b[0]); R.reset(); return { stuck, min: days[0], mid: days[days.length >> 1], max: days[days.length - 1] };
  });
  C(!r.stuck.length, '沒有人卡住', r.stuck); C(r.min[0] >= 5, '不會幾天就滿', r.min); console.log('  每天聊天送禮各兩次、能做的事各一次：最快 ' + r.min + ' 天，中間 ' + r.mid + '，最慢 ' + r.max);
  const t = J(W, () => { const R = XX.ren, o = {}; R.reset(); R.rec('范小滿', 1).a = 40; const B = XX.renPeople, a = B.rows('范小滿', () => null); o.row = a.map(c => c.label); const d = a[0].act(); o.t = d.text; o.a = R.get('范小滿'); o.g = R.gate('范小滿'); R.rec('林岫', 1).a = 40; o.lin = B.rows('林岫', () => null).map(c => c.label); XX.__t.d = null; XX.ui.talk = XX.__w || XX.ui.talk; R.reset(); return o; });
  C(/一起/.test(t.row[0]) && t.row.includes('送禮') && !t.g, '范小滿：一起做他喜歡的事，門就開了', t); C(!/一起/.test(t.lin[0]), '林岫的心事另有故事', t.lin);
}
if (on('talk')) {
  H('對話裡的送禮'); await base(); W.run("XX.state === 'title' && XX.setState('play')");
  const r = J(W, () => {
    const o = {}, R = XX.ren, mk = (id, name, c) => ({ id, seal: name[0], name, title: '', text: '', choices: c.map(l => ({ label: l, act: () => null })) }), see = d => XX.renPeople.dress(d).choices.map(c => c.label); R.reset();
    for (const n of ['沈嬸', '雲裳', '墨長老', '方老', '慕容凌霄', '趙小安', '周執事', '玄松長老']) o[n] = see(mk('ch1', n, ['問問近況', '告辭'])); o.chat = R.get('沈嬸'); see(mk('ch1', '沈嬸', ['問問近況', '告辭'])); o.chat2 = R.get('沈嬸');
    o.story = see(mk('ch1', '雲裳', ['……'])); o.saga = see(mk('saga', '雲裳', ['答應', '告辭'])); o.nobody = see(mk('ch1', '路人甲', ['告辭'])); o.master = ['yunlan', 'xuanshuang', 'chiyang'].map(k => { const d = XX.shifu.dialog(k); return d ? see(d) : null; });
    R.reset(); o.res = ['老乞婆', '孟獵戶', '狐女', '老兵', '田老漢'].map(n => { XX.__t.d = null; XX.saga.talkTo(n); const d = XX.__t.d; return [n, d && d.id, d ? see(Object.assign({}, d, { choices: d.choices.filter(c => !c.rn) })) : null]; });
    o.gui = see(mk('inn', '迎客阿貴', ['告辭'])); o.guiOne = R.key('迎客阿貴') === '阿貴' && R.get('阿貴') > 0; o.say = [.2, 2.4, 4, -1, 0].map(R.say);
    o.pos = o['沈嬸'].indexOf('送禮') < o['沈嬸'].indexOf('告辭'); R.reset(); return o;
  });
  for (const n of ['沈嬸', '雲裳', '墨長老', '方老', '慕容凌霄', '趙小安', '周執事', '玄松長老']) C(r[n].filter(x => x === '送禮').length === 1, n + ' 的對話裡有送禮', r[n]); C(r.res.every(x => x[2] && x[2].filter(l => l === '送禮').length === 1), '常駐的人平日閒話也能送禮', r.res); C(r.pos, '送禮排在告辭前面'); C(r.gui.includes('送禮') && r.guiOne, '迎客阿貴就是阿貴', r.gui); C(r.say.join('|') === '親密度略增|親密度 +2|親密度 +4|親密度 −1|', '給人看的分數不寫小數', r.say); C(r.chat === 1 && r.chat2 === 1, '打招呼一天算一次', [r.chat, r.chat2]);
  C(!r.story.includes('送禮') && !r.saga.includes('送禮') && !r.nobody.includes('送禮'), '劇情裡、路人不插話', r); C(r.master.every(x => !x || !x.some(l => /告辭|告退/.test(l)) || x.includes('送禮')), '師父與峰主也收禮', r.master);
}
if (on('child')) {
  H('主角是孩子'); const K = await get('child'); const r = J(K, () => { const R = XX.ren, B = XX.renPeople, o = {}; o.kid = R.kid(); o.key = R.key('bond'); o.wine = XX.renLikes.taste('周鐵匠', 'cs_huang'); o.food = XX.renLikes.taste('周鐵匠', 'cs_hubing'); o.lin = (R.rec('林岫', 1).a = 100, XX.daolv.canWed('lin')); R.act('林岫', 'errand'); R.sync(); o.ty = Object.values(R.state.p).filter(x => x.ty === '侶').length; o.menu = XX.daolv.menu('lin'); o.rows = B.rows('林岫', () => null).map(c => c.label); o.stuck = ['林岫', '蘇清荷', '趙小安', '阿蓮', '范小滿'].filter(n => { const q = R.rec(n, 1); for (const k in q) delete q[k]; q.a = 39; q.g = 0; for (let i = 0; i < 300 && R.get(n) < 100; i++) { R.state.d = {}; for (const k of ['chat', 'gift', 'errand', 'duel']) R.act(n, k); if (B.due(n)) B.together(n, () => null); } return R.get(n) < 100; }); o.lines = ['bond', '林岫', '蘇清荷'].map(n => B.gift(n, () => null).title); return o; });
  C(r.kid && r.key === 'bond.k', '玩伴另外記', r); C(r.wine === 'no' && r.food !== 'no', '孩子不送酒', r); C(!r.lin.ok && !r.ty && !r.menu, '沒有情緣', r); C(!r.stuck.length, '孩子和誰都能好到 100', r.stuck); C(r.lines.every(t => !/道侶|情緣|初定|同心/.test(t)), '稱呼裡沒有情緣的字', r.lines); C(!errsOf(K).length, '沒有錯誤', errsOf(K).slice(0, 2));
}
if (on('prices')) {
  H('送禮與回禮不成生意'); await base(); const r = J(W, () => { const I = XX.townLife.items, o = []; for (const i of Object.keys(I).filter(i => /^(rn_|cs_(song|hulu|fuling|yunwu|kucha|sumian|guoniang))/.test(i))) { const b = (() => { try { return XX.prices.low(i); } catch (e) { return null; } })(); o.push([i, I[i].sell | 0, b && b.v]); } return o; });
  C(r.length === 19, '十九樣新東西都在', r.length); C(r.every(x => !x[2] || x[1] <= x[2]), '賣出不高過買進', r.filter(x => x[2] && x[1] > x[2]));
}
if (W) C(!errsOf(W).length, '沒有錯誤', errsOf(W).slice(0, 3));
console.log((bad ? '不合格 ' + bad : '全部合格') + '（檢查 ' + (ok + bad) + ' 項）'); process.exit(bad ? 1 : 0);
