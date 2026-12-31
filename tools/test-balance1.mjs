// 每日次數、親自採收與掠奪、靈脈、吸納、招式階數的存檔檢查。說明：docs/modules/today.md
//   node tools/test-balance1.mjs [蓋好的.html] [--only saves,ranks,absorb,raid,harvest,veins,bets,panel] [--shots 資料夾]
//   一個瀏覽器；不給檔案就先蓋一份到暫存。時刻用頁面裡的 __off 撥動，不等真的時間。有一項不對就以 1 結束。
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { pathToFileURL, fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const A = process.argv.slice(2), opt = k => { const i = A.indexOf('--' + k); return i < 0 ? '' : A[i + 1] || ''; }, only = opt('only').split(',').filter(Boolean), want = k => !only.length || only.includes(k), SHOTS = opt('shots');
let file = A.find((a, i) => /\.html$/.test(a) && !/^--/.test(A[i - 1] || '')); if (!file) { file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bal1-')), 'g.html'); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { cwd: ROOT, stdio: 'inherit' }); }
const sleep = ms => new Promise(r => setTimeout(r, ms)), T0 = Date.now(), errs = []; let good = 0, bad = 0; const ok = (c, m) => { if (c) good++; else { bad++; console.log('✗ ' + m); } }, eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + '：' + JSON.stringify(a) + '，應為 ' + JSON.stringify(b));
const SAVES = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/home-saves.json'), 'utf8'));

const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
try {
  const page = await (await br.newContext({ viewport: { width: 640, height: 360 } })).newPage(), until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f)) return; if (Date.now() - t > ms) throw new Error(m); await sleep(250); } };
  page.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 500)));
  await page.addInitScript(() => { const n = Date.now.bind(Date); window.__off = 0; Date.now = () => n() + window.__off; });
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') }); await page.goto(pathToFileURL(path.resolve(file)).href, { waitUntil: 'load', timeout: 0 });
  await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 900000, '開不起來');
  await page.evaluate(() => { const b = document.querySelector('[data-a=new]'); if (b) b.click(); const k = document.querySelector('#xhNewG [data-a=skip]'); if (k) k.click(); });
  await until(() => { try { if (XX.creator && XX.creator.isOpen && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { /* 捏臉 */ } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 240000, '進不了遊戲');
  await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, '沒有畫面');
  await page.evaluate(() => {
    __PERF.armClock(); window.autoQuality = function () {}; XX.setQuality('low'); XX.setState('play'); XX.enemySys.tune.spawner = false; if (XX.intrude) XX.intrude.on = false;
    window.TT = {
      step(s) { XX.debug.step(Math.round(s * 30), 1 / 30); },
      load(d) { localStorage.setItem('yunmeng.save.v1', JSON.stringify(d)); XX.save.setMode('single', { skipFlush: true }); XX.realm.load(); TT.step(2.2); },
      dump() { XX.combat.save(); XX.realm.save(true); return JSON.parse(JSON.stringify(XX.save.data)); },
      stones: () => XX.player.stones, day() { XX.today.now(); return XX.today.day(); },
      to(id, kind) { const s = XX.qzForage.list.find(q => q.id === id && q.kind === kind); XX.ch2World.state.curNode = id; if (XX.ch2World.state.discovered.indexOf(id) < 0) XX.ch2World.state.discovered.push(id); XX.teleport(s.x, s.z + 1.6, 0); TT.step(1.2); return { d: Math.hypot(S.player.x - s.x, S.player.z - s.z), dy: S.player.y - s.y, y: s.y }; },
      ready(P) { XX.debug.setLevel(P || 30); XX.townLife.state.main = 9; XX.townLife.state.sect = 1; XX.ch2World.state.chapter = 1; XX.player.hp = XX.player.hpMax; },
      kill() { for (const e of (XX.qzForage.run || { mobs: [] }).mobs) XX.combat.damageEnemy ? (e.hp = Math.min(e.hp, 1), XX.combat.damageEnemy(e, 1e7, {})) : 0; },
      night() { const m = new Date(XX.today.now()); m.setHours(24, 0, 5, 0); window.__off += m - XX.today.now(); TT.step(1.2); }
    };
  });
  { const src = fs.readFileSync(path.join(ROOT, 'src/xx/99-zp-1-people.js'), 'utf8'), R = [...src.slice(src.indexOf('const RID'), src.indexOf('function game')).matchAll(/\['([^']+)', \['([^']+)'/g)].map(m => [m[1], m[2]]); await page.evaluate(R => { window.RIDDLE = t => (R.find(q => t.includes(q[0])) || [])[1]; }, R); }
  const E = (f, a) => page.evaluate(f, a), SPENT = "(()=>{let n=0;for(const k in XX.player.learned)n+=XX.combat.skillSpent(k);return n})()";

  // ---- 舊存檔一樣不少 ----
  if (want('saves')) for (const name in SAVES) {
    const s = SAVES[name], r = await E(({ s, SPENT }) => { TT.load(s); const a = { lv: XX.player.lv, stones: XX.player.stones, coins: XX.townLife.coins(), bag: XX.townLife.state.bag, gear: XX.townLife.state.gear, learned: XX.player.learned, m: XX.realm.state().m, i: XX.realm.state().i, pts: XX.player.skillPts + eval(SPENT) }; const b = TT.dump(); TT.load(b); const c = TT.dump(); return JSON.parse(JSON.stringify({ a, again: ['stones', 'learned', 'skillPts', 'statPts', 'alloc', 'lv'].filter(k => JSON.stringify(b.player[k]) !== JSON.stringify(c.player[k])) })); }, { s, SPENT }), p = s.player;
    eq(r.a.stones, p.stones, name + ' 靈石'); eq(r.a.coins, s.town.coins, name + ' 銅錢'); eq(r.a.learned, p.learned, name + ' 招式'); for (const k in s.town.bag) ok((r.a.bag[k] | 0) >= s.town.bag[k], name + ' 行囊 ' + k); for (const k in s.town.gear) eq(r.a.gear[k], s.town.gear[k], name + ' 裝備 ' + k); eq([r.a.m.r, r.a.m.lv, r.a.i && r.a.i.lv], [s.realm.m.r, s.realm.m.lv, s.realm.i && s.realm.i.lv], name + ' 境界'); ok(r.a.pts >= p.skillPts, name + ' 招式點'); eq(r.again, [], name + ' 再讀一次不變');
  }
  if (want('ranks')) {
    const r = await E(SPENT => {      // 後期：高境界、滿階招式、併下的靈脈、大筆靈石
      TT.load(JSON.parse(JSON.stringify(XX.save.data))); TT.ready(56); const D = XX.DB, ids = Object.keys(XX.player.learned), tot = () => XX.player.skillPts + eval(SPENT); XX.player.skillPts = Math.max(XX.player.skillPts, 0); const earned = tot();
      for (const id of ids) while ((XX.player.learned[id] | 0) < D.skill(id).maxRank && XX.combat.canRankUp(id).ok) { const b = XX.player.learned[id]; XX.combat.rankUp(id); if (XX.player.learned[id] === b) break; }
      XX.player.stones = 5e5; const a = TT.dump(); TT.load(a); const b = TT.dump(), t2 = tot(); const old = JSON.parse(JSON.stringify(a)); for (const id in old.player.learned) if (old.player.learned[id] > 5) { const n = XX.combat.skillSpent(id), k = XX.player.learned[id]; XX.player.learned[id] = old.player.learned[id] = 5; old.player.skillPts += n - XX.combat.skillSpent(id); XX.player.learned[id] = k; } TT.load(old); const t3 = tot(), c = TT.dump(); TT.load(c); const t4 = tot();
      return { earned, a: a.player.learned, b: b.player.learned, stones: b.player.stones, lv: [a.player.lv, b.player.lv], pts: [a.player.skillPts, b.player.skillPts], t2, t3, t4, five: old.player.learned, c: c.player.learned };
    }, SPENT);
    ok(Object.values(r.a).includes(10), '試驗的存檔有十階招式 ' + JSON.stringify(r.a)); eq(r.b, r.a, '十階存檔再讀'); eq(r.pts[1], r.pts[0], '招式點不變'); eq(r.stones, 5e5, '五十萬靈石'); eq(r.lv[1], r.lv[0], '等級'); eq([r.t2, r.t3, r.t4], [r.earned, r.earned, r.earned], '總點數等於掙得的'); eq(r.c, r.five, '已退點的舊存檔維持原樣');
  }
  if (want('absorb')) {
    const r = await E(() => { TT.ready(30); XX.realm.state().i.lv = 1; XX.realm.state().i.xp = 0; XX.player.stones = 1e5; const p = XX.realm.absorbPrice(), P = XX.realm.P(), x = []; for (let i = 0; i < 14; i++) { XX.time += 3; const s = TT.stones(), i = XX.realm.state().i; i.lv = 1; i.xp = 0; TT.step(.1); const c = XX.realm.absorbPrice(), q = XX.realm.absorbStones(); x.push([q.ok, s - TT.stones(), c]); } const msg = XX.realm.absorbStones().msg, k0 = TT.day(); __off -= 3 * 864e5; TT.step(1.2); const back = XX.today.left('absorb'), k1 = TT.day(); __off += 3 * 864e5; TT.step(1.2); const fwd = XX.today.left('absorb'); TT.night(); return { p, P, x, msg, back, same: k0 === k1, fwd, next: XX.today.left('absorb') }; });
    eq(r.p, Math.round(2 * (2 + .7 * r.P)), '吸納價錢'); eq(r.x.filter(q => q[0]).length, 10, '一天十次'); ok(r.x.every(q => q[1] === (q[0] ? q[2] : 0)), '滿了不再扣靈石'); ok(/已滿/.test(r.msg) && /午夜/.test(r.msg), '說清楚：' + r.msg); eq([r.back, r.same, r.fwd], [0, true, 0], '時鐘往回再往前，次數不變'); eq(r.next, 10, '隔天重計');
  }
  if (want('raid')) {
    const r = await E(async () => {
      TT.ready(50); XX.player.stones = 0; const o = {}, W = XX.ch2World, Q = XX.qzForage; o.raids = Q.raids(); XX.teleport(0, 0, 0); TT.step(.6); for (let i = 0; i < 100; i++) W.raidNode('qz_mine'); o.far = [TT.stones(), !!Q.run];
      o.pos = TT.to('qz_mine', 'raid'); const s = Q.list.find(q => q.id === 'qz_mine' && q.kind === 'raid'); o.label = s.it.label(); o.off = s.it.off; for (let i = 0; i < 100; i++) W.raidNode('qz_mine'); o.guards = Q.run && Q.run.mobs.map(e => [e.type, e.elite, e.p, e.solo, e.noDrop]); o.mid = TT.stones(); TT.kill(); TT.step(1.5); o.paid = TT.stones(); o.open = s.fig.open; for (let i = 0; i < 100; i++) { W.raidNode('qz_mine'); } TT.step(1.5); o.after = [TT.stones(), !!Q.run]; o.why = Q.raidWhy('qz_mine');
      TT.night(); W.raidNode('qz_mine'); o.day2 = !!Q.run; XX.teleport(0, 0, 0); TT.step(1.2); o.left = [!!Q.run, XX.today.left('raid', 'qz_mine'), TT.stones()];      // 中途離開：不給、也不算次數
      for (const id of ['qz_mine', 'qz_bone_cave', 'qz_blood_altar']) { (o.at = o.at || []).push(TT.to(id, 'raid')); const b = TT.stones(); W.raidNode(id); TT.kill(); TT.step(1.5); (o.sum = o.sum || []).push(TT.stones() - b); } o.total = XX.today.left('raid'); XX.save.flush(); TT.load(TT.dump()); o.reload = XX.today.left('raid'); __off -= 864e5; TT.step(1.2); o.back = XX.today.left('raid'); __off += 864e5; return o;
    });
    eq(r.raids, ['qz_mine', 'qz_bone_cave', 'qz_blood_altar'], '三處可掠奪'); eq(r.far, [0, false], '人不在：按一百下是零'); ok(r.pos.d < 3 && Math.abs(r.pos.dy) < 1.5, '站得到庫房前 ' + JSON.stringify(r.pos)); ok(!r.off && /掠奪/.test(r.label), '有提示 ' + r.label); ok(r.guards && r.guards.length === 3 && r.guards[0][1] && r.guards.every(g => g[3] && g[4]), '三名守衛 ' + JSON.stringify(r.guards)); eq(r.mid, 0, '打退之前不給'); eq(r.paid, 90, '打退之後給一次'); eq(r.open, 1, '箱子打開'); eq(r.after, [90, false], '再按一百下還是一次'); ok(/午夜/.test(r.why), '說清楚 ' + r.why); eq(r.day2, true, '隔天可再來'); eq(r.left, [false, 1, 90], '中途離開不給也不算'); eq(r.sum, [90, 160, 280], '三處的份量'); for (const q of r.at) ok(q.d < 3 && Math.abs(q.dy) < 1.5, '站得到 ' + JSON.stringify(q)); eq([r.total, r.reload, r.back], [0, 0, 0], '一天三次，重讀、撥回時鐘都不變');
  }
  if (want('harvest')) {
    const r = await E(() => { TT.ready(30); const W = XX.ch2World, o = { at: {} }; W.state.harvestCd = {}; XX.teleport(0, 0, 0); TT.step(.6); o.far = W.harvestNode('qz_mine'); for (const q of XX.qzForage.list) if (q.kind === 'harv') { const a = TT.to(q.id, 'harv'), n = W.state.counts['harvest_' + q.id] | 0; let c = 0; for (let i = 0; i < 20; i++) if (W.harvestNode(q.id)) c++; o.at[q.id] = [a.d < 3 && Math.abs(a.dy) < 1.5, c, (W.state.counts['harvest_' + q.id] | 0) - n, Math.round(W.harvestLeft(q.id) / 6e4), q.y - a.y]; } TT.step(.6); o.hide = XX.qzForage.list.filter(q => q.kind === 'harv').every(q => q.fig.hide); __off += 29 * 6e4; o.t29 = W.harvestLeft('qz_mine') > 0; __off += 2 * 6e4; o.t31 = W.harvestLeft('qz_talisman_peak'); return o; });
    eq(r.far, false, '人不在採不到'); eq(Object.keys(r.at).length, 13, '十三處採收'); for (const k in r.at) eq(r.at[k].slice(0, 4), [true, 1, 1, 30], k + ' 採一次、三十分鐘'); eq([r.hide, r.t29, r.t31], [true, true, 0], '再生');
  }
  if (want('veins')) {
    const r = await E(() => {
      TT.ready(30); const o = {}, W = XX.ch2World, d = TT.dump(); delete d.ch2.veins; d.ch2.annexed = ['qz_mine', 'qz_bone_cave', 'qz_blood_altar']; d.ch2.lastYieldT = Date.now() - 36e5; d.player.stones = 1000; TT.load(d); o.old = TT.stones(); TT.load(TT.dump()); TT.step(2); o.once = TT.stones(); o.own = W.state.annexed.slice(); __off += 36e5; o.h1 = W.veins().map(q => q.st); o.got = W.collectVeins(); o.twice = [W.collectVeins(), W.collectVeins()]; o.after = TT.stones(); __off += 30 * 36e5; o.cap = W.veins().map(q => q.st); o.cap2 = W.collectVeins(); __off -= 40 * 36e5; TT.step(1); o.back = W.collectVeins();
      const e = TT.dump(); delete e.ch2.veins; e.ch2.annexed = []; e.ch2.lastYieldT = 0; const s0 = e.player.stones; TT.load(e); W.state.annexed.push('qz_mine'); TT.step(2.2); o.fresh = [TT.stones() - s0, W.veins()[0].st]; return o;
    });
    eq([r.old, r.once], [1120, 1120], '舊算法欠的付一次'); eq(r.own.length, 3, '靈脈都還在'); eq(r.h1, [40, 40, 40], '一小時四十'); eq([r.got, r.twice, r.after], [120, [0, 0], 1240], '收一次'); eq([r.cap, r.cap2], [[320, 320, 320], 960], '最多八小時'); eq(r.back, 0, '撥回時鐘沒有多'); eq(r.fresh, [0, 0], '新併的從零算起');
  }
  if (want('bets')) {
    const r = await E(() => {
      TT.ready(30); XX.player.stones = 1e4; const PE = XX.people, o = { rows: [] }; const L = PE.list.filter(n => n.dan || n.forge); for (const n of L) for (const k of ['dan', 'forge']) if (n[k]) o.rows.push(PE.contest(n, k).choices.filter(c => /勝得/.test(c.note || '')).map(c => +/勝得 (\d+)/.exec(c.note)[1]));
      const play = (n, k, bet) => { let d = PE.contest(n, k), c = d.choices.find(q => (bet ? /^賭 / : /純切磋/).test(q.label)); if (!c || c.disabled) return 'no:' + (c && c.reason); d = c.act(); for (let i = 0; i < 3; i++) d = d.choices[0].act(); return d.text; }; const n = PE.of('連翹'); o.a = play(n, 'dan', 1); PE.state.cd = {}; o.b = play(n, 'dan', 1); o.c = play(n, 'dan', 0).slice(0, 4);
      const q = PE.list.find(x => x.game === 'riddle' && !x.cash); if (!q) return o; o.who = q.name; const g = []; const b0 = PE.bond(q.name); let tries = 0; while (tries++ < 40) { const s = TT.stones(), d = PE.round && XX.people.menu(q), c = d.choices.find(x => /猜謎/.test(x.label)); if (!c) { o.menu = d.choices.map(x => x.label); break; } const e = c.act(), ch = e.choices.filter(x => !x.disabled && x.act).slice(0, 3), hit = ch.find(x => /謎面/.test(e.text) && window.RIDDLE && RIDDLE(e.text) === x.label) || ch[0]; if (!hit || ch.length < 3) { o.end = 1; break; } const z = hit.act(); g.push([/「對了！」/.test(z.text), TT.stones() - s]); } o.g = g; o.db = PE.bond(q.name) - b0; return o;
    });
    ok(r.rows.length === 8 && r.rows.every(w => w.length && w.every(v => v <= 150)), '彩頭最多 150 ' + JSON.stringify(r.rows)); ok(/獲得/.test(r.a), '賭一次'); ok(/^no:今日/.test(r.b), '第二次不給賭 ' + r.b); ok(!/^no/.test(r.c), '切磋照舊');
    const hit = (r.g || []).filter(q => q[0]), got = hit.filter(q => q[1] > 0); ok(r.g && r.g.length === 5, '燈謎一天猜五次 ' + JSON.stringify([r.who, r.menu, r.g])); if (hit.length) { eq(got.length, 1, '彩金一天一次'); eq(got[0][1], 15, '彩金十五'); } ok((r.g || []).every(q => q[1] >= 0), '猜錯不扣'); if (hit.length) ok(r.db >= hit.length, '交情照長 ' + r.db);
  }
  if (want('panel')) {
    for (const [w, h] of [[1280, 720], [390, 844], [844, 390]]) {
      await page.setViewportSize({ width: w, height: h }); const r = await E(() => { TT.ready(40); const W = XX.ch2World; for (const id of ['qz_mine', 'qz_lake', 'qz_ziyun_foot']) if (W.state.discovered.indexOf(id) < 0) W.state.discovered.push(id); W.state.annexed = ['qz_mine']; XX.saga.open('today'); const e = document.getElementById('xxSaga'), b = e.getBoundingClientRect(), m = e.querySelector('main'), t = m.innerText; const bt = [...e.querySelectorAll('button')].map(q => q.getBoundingClientRect()).filter(q => q.width); return { on: e.classList.contains('on'), in: b.left >= -1 && b.top >= -1 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1, wide: m.scrollWidth <= m.clientWidth + 1, t, tab: (e.querySelector('nav .on') || {}).textContent, small: bt.filter(q => q.height < 26).length }; });
      ok(r.on && r.in && r.wide && r.tab === '今日' && !r.small, w + '×' + h + ' 放得下 ' + JSON.stringify({ ...r, t: 0 })); for (const k of ['修行', '首領與副本', '市集', '吸納靈石', '掠奪', '下注', '燈謎', '靈脈', '採收', '午夜']) ok(r.t.includes(k), w + '×' + h + ' 有「' + k + '」'); if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, 'panel-' + w + 'x' + h + '.png') }); }
      await E(() => document.querySelector('#xxSaga [data-a=close]').click());
    }
  }
  eq(await E(() => XX.debug.errors()), [], '遊戲自己記下的錯誤');
} catch (e) { bad++; console.log('✗ ' + (e.stack || e)); }
await br.close(); if (errs.length) { bad++; console.log('✗ 頁面錯誤 ' + [...new Set(errs)].slice(0, 5).join('\n')); }
console.log((bad ? '不合格 ' + bad + ' 項，' : '全部合格，') + good + ' 項通過・' + Math.round((Date.now() - T0) / 1000) + ' 秒'); process.exit(bad ? 1 : 0);
