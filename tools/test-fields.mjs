#!/usr/bin/env node
// 田地改場景以後的規矩：真的瀏覽器、真的模組，時間由測試自己推。
//
//   node tools/test-fields.mjs --file built.html [--only rules,migrate,reload,quests,home,herbs]
//
// rules    外頭每一塊都不能種、不能開墾、不收錢；面板只剩院子；外頭沒有田的互動點
// migrate  各種舊存檔（第 1、2 版：種著稻、六塊藥、花過開墾錢、搬走過、剩著沒給的、空的）各讀兩次：
//          作物當熟的給一次、30 文退一次、田契資格不變、原檔有備份；第二次什麼都不再給
// reload   真的重開網頁兩次，同樣不多不少（走遊戲自己的存檔）
// quests   要作物的差事：在開局就有的木屋四塊田、一品就種得出來；新開的一局、還沒入宗，買得到種子、種得下、收得到
// home     院子裡照舊：種、澆、肥、熟、收、田契落地
// herbs    五處都有野草，提示、互動鍵、進背包、採集經驗、在別處再長；自動修煉採得到
// Exit 1 when anything fails.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url), { chromium } = require('playwright');
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1]; if (!A.file) { console.error('--file built.html'); process.exit(2); }
const only = A.only ? A.only.split(',') : null, want = n => !only || only.includes(n), SAVES = JSON.parse(fs.readFileSync(path.join(HERE, 'home-saves.json'), 'utf8')), KEY = 'yunmeng.save.v1';
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] }), page = await br.newPage({ viewport: { width: 640, height: 360 } }); page.setDefaultTimeout(600000);
const errs = []; page.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 500))); page.on('dialog', d => d.accept());
await page.addInitScript(() => { const R = window.requestAnimationFrame.bind(window), Q = []; window.__pause = false; window.__one = () => { for (const f of Q.splice(0)) f(performance.now()); }; window.requestAnimationFrame = f => R(t => window.__pause ? Q.push(f) : f(t)); });
const lib = () => {
  window.__pause = true; window.autoQuality = () => {}; const F = XX.farm, TL = XX.townLife;
  const T = window.FT = { R: [], ok(n, c, x) { T.R.push([n, !!c, c || x === undefined ? undefined : x]); }, out() { const r = T.R; T.R = []; for (const e of XX.errors.splice(0)) r.push(['沒有錯誤：' + e.label, false, String(e.error && e.error.stack || e.error).slice(0, 400)]); return r; },
    step(n, dt) { for (let i = 0; i < n; i++) XX.debug.step(1, dt || 1 / 30); },
    bag() { return Object.assign({ 文: TL.coins() }, TL.state.bag); }, diff(a, b) { const d = {}; for (const k of new Set(Object.keys(a).concat(Object.keys(b)))) { const n = (b[k] || 0) - (a[k] || 0); if (n) d[k] = n; } return d; },
    // 換一份存檔：與開機同一條路（各模組在 saveModeChanged 時重讀）
    load(s) { const H = XX.home; if (H.place.on) H.place.close(true); H.panel.close(); if (XX.interior.active) XX.interior.leave({ instant: true }); XX.save.frozen = true; XX.save.data = JSON.parse(JSON.stringify(s)); Object.assign(XX.ch1.state, { chapter: 0 }, s.ch1); if (XX.ch2 && XX.ch2.state) XX.ch2.state.sectTier = (s.ch2 || {}).sectTier || 3; Object.assign(TL.state, JSON.parse(JSON.stringify(s.town))); TL.state.sect = !!(s.town || {}).sect; if (TL.state.sect) TL.state.main = 9; XX.emit('saveModeChanged', 'single', XX.save.key); XX.setState('play'); },
    same: (a, b) => { const k = o => JSON.stringify(Object.keys(o).sort().map(q => [q, o[q]])); return k(a) === k(b); } };
};
const boot = async () => { await page.evaluate(() => { window.__pause = false; }).catch(() => {}); await page.waitForFunction(() => { const l = document.getElementById('loading'); return !!(window.XX && XX.farm && XX.home && XX.debug && XX.wildHerbs) && (!l || getComputedStyle(l).display === 'none'); }, null, { polling: 500, timeout: 580000 }); await page.waitForTimeout(400); await page.evaluate(lib); };
let good = 0, bad = 0; const report = (part, R) => { for (const [n, c, x] of R) { if (c) good++; else { bad++; console.log('  FAIL ' + part + '：' + n + (x === undefined ? '' : '  ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 700))); } } console.log(part + '  ' + R.filter(r => r[1]).length + ' / ' + R.length); };
const run = async (part, fn, arg) => { try { report(part, await page.evaluate(fn, arg)); } catch (e) { bad++; console.log('  FAIL ' + part + '：' + String(e).slice(0, 700)); } };

// ---- 舊存檔的樣子 ----
const F2 = (plots, unlocked, o) => Object.assign({ v: 2, plots, unlocked: unlocked || {}, stats: { planted: 9, harvested: 7 }, seed: 'crop_rice', day: { n: -1, h: 0, sold: {} }, pend: [], srv: 0, gift: 1, moved: {} }, o), T0 = 1798266268667, c = (crop, p, f) => ({ crop, p, t: T0, watered: true, fertilized: !!f });
const CASES = [      // [名稱, 底檔, farm, 該得到的]
  ['種著稻、施過肥、花錢開墾過', 'cabin', F2({ town_5: c('crop_rice', 200, 1) }, { town_5: 1 }), { crop_rice: 4, 文: 30 }, { town: 1 }],
  ['內門六塊七葉金創草', 'qinchuan', null, { tr_01: 12 }, { inner: 6 }],
  ['第一版的檔', 'huang', { v: 1, plots: { town_1: { crop: 'crop_veg', plantedAt: T0 - 9e5, watered: true }, outer_2: { crop: 'herb', plantedAt: T0 - 9e5, fertilized: true } }, unlocked: { town_6: 1 }, stats: { planted: 5, harvested: 3 } }, { crop_veg: 4, herb: 4, 文: 30 }, {}],
  ['田契搬走過、沒有東西', 'xuan', F2({}, {}, { moved: { outer_3: 1, town_4: 1 } }), {}, { moved: 2 }],
  ['空的檔', 'cabin', F2({}), {}, {}],
  ['剩著沒給的也一起給', 'huang', F2({ outer_0: c('mint', 60) }, { town_4: 1, town_7: 1 }, { pend: [{ crop: 'crop_yam', f: 0, t: 2 }] }), { crop_yam: 3, mint: 3, 文: 60 }, {}],
  ['聽濤四塊、外門六塊都滿', 'a5_di', F2(Object.fromEntries([0, 1, 2, 3].map(i => ['heaven_' + i, c('tr_12', 9)]).concat([0, 1, 2, 3, 4, 5].map(i => ['outer_' + i, c('herb', 380, 1)])))), { tr_12: 8, herb: 24 }, {}]
];
await page.goto(pathToFileURL(path.resolve(A.file)).href, { waitUntil: 'domcontentloaded' }); await boot();

if (want('rules')) await run('外頭的田', s => {
  const T = FT, F = XX.farm, TL = XX.townLife; T.load(s); T.step(40); const OUT = F.plots.filter(p => !p.home); T.ok('田契的編號還在：二十塊', OUT.length === 20, OUT.length); TL.give('seed_rice', 5); TL.addCoins(500, 'test');
  const b0 = T.bag(); for (const p of OUT) { XX.teleport(p.x, p.z, 0); T.step(1); const q = F.canUsePlot(p); T.ok(p.id + ' 不能用', !q.ok && (q.closed || q.moved)); T.ok(p.id + ' 種不下', !F.plant(p.id, 'crop_rice').ok && !F.cropOf(p)); T.ok(p.id + ' 不能開墾', !F.unlockPlot(p.id).ok); F.act(p.id); F.hint(p.id); F.water(p.id); F.fertilize(p.id); F.harvest(p.id); T.ok(p.id + ' 站在旁邊也不算在田邊', !F.gardenSite(p.zone)); }
  for (const z of ['town', 'outer', 'inner', 'heaven']) { F.harvestAll(z); F.waterAll(z); T.ok(z + ' 一片種也不行', !F.plantMany(OUT.filter(p => p.zone === z), 'crop_rice').ok); } T.ok('種子銅錢都沒少', T.same(b0, T.bag()), T.diff(b0, T.bag()));
  T.ok('沒有田的互動點', !XX.playerFx.interactables.some(o => /^farm_/.test(o.id)), XX.playerFx.interactables.filter(o => /^farm_/.test(o.id)).map(o => o.id)); T.ok('面板只剩院子', F.shown().join() === 'home'); for (const o of [{}, { plot: 'town_5' }, { zone: 'inner' }, { shop: 1 }]) { F.open(o); const d = document.getElementById('xxFarmPanel'); T.ok('面板開得了 ' + JSON.stringify(o), d.classList.contains('on') && !/西園|外門藥圃|五行靈園|聽濤|未開墾/.test(d.textContent), d.textContent.slice(0, 200)); F.close(); }
  const D = []; const talk = d => { if (d && d.text) D.push(d.text); return d; }; const q = XX.people.of('田七'); q.more((l, f) => { const a = talk(f()); if (a && a.choices[0]) talk(a.choices[0].act()); }, q); T.ok('田七說得明白', D.length === 2 && /靈藥園/.test(D[0]) && /院子/.test(D[1]), D); return T.out();
}, SAVES.xuan);

if (want('migrate')) for (const [name, base, farm, get, o] of CASES) {
  const s = JSON.parse(JSON.stringify(SAVES[base])); if (farm) s.farm = farm;
  await run('搬家・' + name, ([s, get, o, KEY]) => {
    const T = FT, F = XX.farm, K = KEY + '_farm_v3'; for (const k of [K, KEY + '_farm_v1']) localStorage.removeItem(k); const homeCrops = JSON.stringify(s.home.field); T.load(s); XX.save.key === KEY || T.ok('存檔名', false, XX.save.key);
    const b0 = Object.assign({ 文: 0 }, s.town.bag); b0.文 = XX.townLife.coins(); T.ok('讀進來就是第三版、外頭清空', F.state.v === 3 && !Object.keys(F.state.plots).length && !Object.keys(F.state.unlocked).length, [F.state.v, F.state.plots]);
    T.ok('同一筆存檔裡記著要給的', XX.save.data.farm === F.state && (Object.keys(get).length > 0) === (F.state.pend.length > 0), F.state.pend); const B = JSON.parse(localStorage.getItem(K) || 'null'); T.ok('原檔有備份', B && JSON.stringify(B.farm) === JSON.stringify(s.farm), B);
    // 還沒給就關掉：再讀一次，一樣多
    const p1 = JSON.stringify(F.state.pend); F.load(); T.ok('沒給完就重讀，不多不少', JSON.stringify(F.state.pend) === p1, F.state.pend); F.deliver(); const g = T.diff(b0, T.bag()); T.ok('給的對', T.same(g, get), [g, get]);
    const b1 = T.bag(); for (let i = 0; i < 2; i++) { const snap = JSON.parse(JSON.stringify(XX.save.data)); snap.town = JSON.parse(JSON.stringify(XX.townLife.state)); T.load(snap); F.deliver(); T.step(35); T.ok('再讀第 ' + (i + 2) + ' 次：什麼都不再給', T.same(b1, T.bag()) && !F.state.pend.length, T.diff(b1, T.bag())); }
    T.ok('備份還是最早那一份', localStorage.getItem(K) === JSON.stringify(B)); if (o.town) T.ok('花錢開過的，田契還認', F.deedOk('town_5')); if (o.inner) T.ok('內門六張田契都在', F.plots.filter(p => p.zone === 'inner' && F.deedOk(p)).length === 6); if (o.moved) T.ok('搬走的記著', Object.keys(F.state.moved).length === o.moved && !F.deedOk('town_4')); T.ok('自家的田沒動', JSON.stringify(s.home.field) === homeCrops); return T.out();
  }, [s, get, o, KEY]);
}

if (want('reload')) {      // 真的關掉網頁
  const s = JSON.parse(JSON.stringify(SAVES.huang)); s.farm = F2({ town_4: c('crop_rice', 100), outer_1: c('honeysuckle', 470, 1) }, { town_4: 1 }); const seen = [];
  await page.evaluate(([s, K]) => { XX.save.frozen = true; localStorage.clear(); localStorage[K] = JSON.stringify(s); }, [s, KEY]); let first = null;
  for (let i = 0; i < 2; i++) { await page.reload({ waitUntil: 'domcontentloaded' }); await boot(); seen.push(await page.evaluate(() => { XX.townLife.begin(false); XX.setState('play'); FT.step(80); XX.save.flush(); const e = XX.errors.map(q => q.label); return { bag: FT.bag(), v: XX.farm.state.v, pend: XX.farm.state.pend.length, plots: Object.keys(XX.farm.state.plots).length, bak: !!localStorage.getItem(XX.save.key + '_farm_v3'), e }; })); }
  first = seen[0]; const b = s.town.bag, d = k => (first.bag[k] || 0) - (b[k] || 0); report('真的重開網頁', [['給了一次：稻三、金銀花四', d('crop_rice') === 3 && d('honeysuckle') === 4, [d('crop_rice'), d('honeysuckle'), first]], ['第二次一模一樣', JSON.stringify(first.bag) === JSON.stringify(seen[1].bag), seen], ['第三版、清空、有備份', seen.every(q => q.v === 3 && !q.pend && !q.plots && q.bak), seen], ['沒有錯誤', !seen.some(q => q.e.length), seen.map(q => q.e)]]);
}

if (want('quests')) await run('要作物的差事', () => {
  const T = FT, F = XX.farm, H = XX.home, IN = XX.interior, TL = XX.townLife, BAD = []; const chk = (who, id) => { const c = F.CROPS[id]; if (c && c.tier > 1 && !XX.wildHerbs.where(id) && !XX.itemPage.sources(id).some(q => /購買|採集|掉落|秘境|交換/.test(q[0]))) BAD.push(who + ' ' + id); };
  for (const n of XX.people.list) for (const m of n.erMat || []) chk(n.name, m[0]); for (const t of Object.values(TL.tasks || {})) for (const id in t.need || {}) chk(t.id, id); T.ok('差事要的作物，一品田或買、採、換得到', !BAD.length, BAD);
  // 新的一局：還沒入宗、主線第零步
  if (IN.active) IN.leave({ instant: true }); XX.setState('play'); H.reset(); F.resetForTest(); F.sync(); TL.state.sect = false; TL.state.main = 0; TL.addCoins(200, 'test'); IN.enter(H.roomId(), { instant: true }); T.step(10); F.sync(); const L = F.plots.filter(p => p.home); T.ok('木屋院子裡四塊田', L.length === 4 && H.state().tier === 'cabin', [L.length, H.state().tier]);
  const G = []; for (const n of ['crop_rice', 'crop_veg', 'crop_yam', 'crop_wheat', 'herb', 'mint', 'honeysuckle', 'tr_01']) { const p = L[0], c0 = TL.has(n); if (!TL.has(F.CROPS[n].seed)) F.buySeed(n, 1); const r = F.plant(p.id, n); if (!r.ok) { G.push([n, r]); continue; } F.water(p.id); F.advanceTimeForTest(6000); const h = F.harvest(p.id); if (!h.ok || !(TL.has(n) > c0)) G.push([n, h]); } T.ok('一品八種都種得出、收得到', !G.length, G);
  IN.leave({ instant: true }); T.step(4); let d = null; const t0 = XX.ui.talk; XX.ui.talk = q => { d = q; return t0(q); }; TL.talk('xuDaniang'); XX.ui.talk = t0; const c1 = d && d.choices.find(c => /鎮西的田/.test(c.label)), d1 = c1 && c1.act(); T.ok('許大娘賣種子', !!d && d.choices.some(c => /買種子/.test(c.label)), d && d.choices.map(c => c.label)); T.ok('…也說得明白鎮西的田', !!d1 && /東畈/.test(d1.text) && /自己院子/.test(d1.text), d1 && d1.text); try { XX.ui.talkClose(); } catch (e) { /* hud */ } return T.out();
});

if (want('home')) await run('院子裡照舊', s => {
  const T = FT, F = XX.farm, H = XX.home, IN = XX.interior, TL = XX.townLife; T.load(s); IN.enter(H.roomId(), { instant: true }); T.step(12); F.sync(); const L = F.plots.filter(p => p.home); T.ok('六塊田', L.length >= 6, L.length); TL.addCoins(800, 'test'); TL.give('fert_spirit', 3); F.state.gift = 1; F.state.stats.planted = 9; F.state.deedOk.town_4 = F.state.deedOk.town_5 = 1; for (const p of L) if (F.cropOf(p)) F.advanceTimeForTest(9e4), F.harvest(p.id);
  const r = F.plantMany(L, 'crop_rice'); T.ok('一次種滿', r.ok && r.n === L.length, r); const p = L[0], q0 = F.progress(p).rate; F.water(p.id); F.fertilize(p.id); const q1 = F.progress(p).rate; T.ok('澆水施肥照樣加快', Math.abs(q1 / q0 - 1.62) < .02 || q1 === 4, [q0, q1]); F.advanceTimeForTest(6000); const n0 = TL.has('crop_rice'); T.ok('全部收成', F.harvestAll('home') === L.length && TL.has('crop_rice') > n0);
  const d0 = F.deeds().length, room = F.deedRoom(), k = F.claim(); T.step(4); T.ok('田契照樣落地', d0 >= 1 && k && k.d === Math.min(k.d, room) && Object.keys(F.state.moved).length === k.d && F.deeds().length === d0 - k.d, [d0, room, k]); T.ok('一塊田契一塊田', F.plots.filter(p => p.home).length === L.length + k.d + k.n, [L.length, k, H.placed('field')]); IN.leave({ instant: true }); return T.out();
}, SAVES.huang);

if (want('herbs')) for (const id of ['town', 'sect', 'qzP', 'qzT', 'qzN']) await run('野草・' + id, async ([id, s]) => {
  const T = FT, W = XX.wildHerbs, F = XX.fields, P = S.player, TL = XX.townLife, G = XX.worldGather, hyp = Math.hypot, wait = ms => new Promise(r => setTimeout(r, ms)); if (id === 'town') T.load(s); if (XX.interior.active) XX.interior.leave({ instant: true }); XX.setState('play'); XX.debug.setTod(10); XX.qingming.prepare(); XX.player.hp = XX.player.hpMax;
  const c = F.areas[id].c; XX.teleport(c[0], c[1], 0); for (let i = 0; i < 200; i++) { T.step(1); if (i % 12 === 0) await wait(4); } const L = W.seats.filter(q => q.a === id && q.st === 'on'); T.ok('長著 ' + W.want(id) + ' 株', L.length === W.want(id), L.length);
  T.ok('都在田裡、彼此隔開', L.every(q => F.areaAt(q.n.x, q.n.z, 1).id === id && !L.some(e => e !== q && hyp(e.n.x - q.n.x, e.n.z - q.n.z) < 3.49))); T.ok('站在地面上', L.every(q => Math.abs((F.ground(q.n.x, q.n.z) ?? hAt(q.n.x, q.n.z)) - q.n.y) < .35), L.map(q => [q.n.y, F.ground(q.n.x, q.n.z)])); T.ok('種類是這一區的', L.every(q => W.AREAS[id].w[q.n.drop]));
  const q = L[0], n = q.n, x0 = n.x, z0 = n.z, b0 = TL.has(n.drop), g0 = G.state().total != null ? G.state().total : JSON.stringify(G.state()); XX.player.invuln = 99; XX.teleport(n.x + .6, n.z, -Math.PI / 2); P.y = n.y + .05; T.step(10); const cur = XX.playerFx.currentInteractable();
  T.ok('走近就有提示', cur === n.it && /^採集・/.test(cur.label()), cur && [cur.id, typeof cur.label === 'function' ? cur.label() : cur.label]); const drop = n.drop; if (cur === n.it) XX.press('interact'); else G.gatherEcoNode(n); T.step(10); T.ok('按一下就進背包', TL.has(drop) > b0 && n.it.off, [drop, b0, TL.has(drop)]); const g1 = G.state().total != null ? G.state().total : JSON.stringify(G.state()); T.ok('有採集經驗', g1 !== g0); T.ok('要等一陣子才再長', q.st === 'wait' && q.due - Date.now() > 3e4 && q.due - Date.now() < 16e4, [q.st, q.due - Date.now()]);
  T.step(30); T.ok('採掉的不會馬上補上', W.alive(id) === W.want(id) - 1, [W.alive(id), W.want(id)]); q.due = 0; const w0 = W.want(id); T.step(90); T.ok('在別處再長一株', W.alive(id) === w0 && q.st === 'on' && !n.it.off && hyp(n.x - x0, n.z - z0) > 5, [W.alive(id), w0, q.st, n.x - x0, n.z - z0]); T.ok('不在眼前冒出來', hyp(n.x - P.x, n.z - P.z) >= 13.5, hyp(n.x - P.x, n.z - P.z));
  if (id === 'qzP' || id === 'sect') {      // 自動修煉：只採不打
    // 青州的田如今有 12～16 階的蟲獸：弱的人一碰上就退走停下，所以給一個當地相稱的等級
    const Au = XX.auto, cf = Object.assign({}, Au.cfg); Object.assign(Au.cfg, { k: 1, r: 1 }); if (id === 'qzP') XX.debug.setLevel(16); const n1 = W.alive(id), ok = Au.start(); let t = 0; while (t < 60 && Au.on && W.alive(id) >= n1) { XX.player.hp = XX.player.hpMax; XX.debug.step(1, 1 / 30); t += 1 / 30; if ((t * 30 | 0) % 20 === 0) await wait(2); } T.ok('自動修煉會去採', ok !== false && W.alive(id) < n1, [ok, Au.on, t, W.alive(id), n1]); try { Au.stop(''); } catch (e) { T.ok('停得下來', false, String(e)); } Object.assign(Au.cfg, cf); T.step(3); }
  return T.out();
}, [id, SAVES.xuan]);

if (want('input')) await run('手把與觸控採草', async s => {
  const T = FT, W = XX.wildHerbs, F = XX.fields, P = S.player, TL = XX.townLife; T.load(s); XX.setState('play'); XX.debug.setTod(10); XX.player.invuln = 99; const c = F.areas.town.c; XX.teleport(c[0], c[1], 0); T.step(200);
  const go = q => { XX.teleport(q.n.x + .6, q.n.z, -Math.PI / 2); P.y = q.n.y + .05; T.step(10); return XX.playerFx.currentInteractable() === q.n.it; }, next = () => W.seats.find(q => q.a === 'town' && q.st === 'on');
  let q = next(), d = q.n.drop, b = TL.has(d); T.ok('觸控：站到草邊', go(q)); for (let i = 0; i < 3; i++) window.__one(); const e = document.getElementById('xpPrompt'); T.ok('提示畫出來了', e.classList.contains('on') && /採集・/.test(e.textContent), e.textContent); for (const t of ['pointerdown', 'pointerup']) e.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerType: 'touch', pointerId: 7, isPrimary: true })); e.click(); T.step(10); T.ok('點提示就採到', TL.has(d) > b && q.n.it.off, [d, b, TL.has(d)]);
  const g = { index: 0, id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', mapping: 'standard', connected: true, timestamp: 0, buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), axes: [0, 0, 0, 0] }; navigator.getGamepads = () => [g, null, null, null]; const ev = new Event('gamepadconnected'); ev.gamepad = g; dispatchEvent(ev); let ck = performance.now(); const tick = n => { for (let i = 0; i < n; i++) { XX.pad.step(ck += 16); T.step(1, .016); } }, btn = (i, v) => { g.buttons[i] = { pressed: !!v, touched: !!v, value: v }; };
  tick(20); btn(0, 1); tick(2); btn(0, 0); tick(40); q = next(); d = q.n.drop; b = TL.has(d); T.ok('手把：站到草邊', go(q)); btn(3, 1); tick(3); btn(3, 0); tick(20); T.ok('按 Y 就採到', TL.has(d) > b && q.n.it.off, [d, b, TL.has(d)]);
  return T.out();
}, SAVES.xuan);

for (const e of errs) { bad++; console.log('  FAIL 頁面錯誤：' + e); } console.log('\n' + good + ' ok, ' + bad + ' failed'); await br.close(); process.exit(bad ? 1 : 0);
