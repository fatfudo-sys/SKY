#!/usr/bin/env node
// 鎮上限時活動（田鼠鬧秋、比獵兔）的規矩：真的瀏覽器、真的模組，時間由測試自己推。
//
//   node tools/test-hd.mjs --file built.html [--only mole,hares,save,abort,town]
//
// mole   熟的日子、老農、洞都站得到、七種打法的分數、刺蝟、連中、機器人打一整場、結算、謝禮、場地復原、輕點
// hares  對話裡的選項、木牌、對方真的在跑在獵、比數、差事照算、讓法、情誼、收場乾淨
// save   空的、壞的、舊的存檔都讀得進來；每天三份，隔天重來；自己的東西一樣不少
// abort  走遠、倒下、進屋、別的對話、收手、回標題：都停得乾淨、不給東西
// town   與山君尋子同在一個鎮上：不同時發生、記號一致、告示上的紙條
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
let good = 0, bad = 0; const report = (part, R) => { for (const [n, c, x] of R) { if (/^(分數|比數) /.test(n)) console.log('  ' + n); if (c) good++; else { bad++; console.log('  FAIL ' + part + '：' + n + (x === undefined ? '' : '  ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 700))); } } console.log(part + '  ' + R.filter(r => r[1]).length + ' / ' + R.length); };
const run = async (part, fn, arg) => { try { report(part, await page.evaluate(fn, arg)); } catch (e) { bad++; console.log('  FAIL ' + part + '：' + String(e).slice(0, 700)); } };
await page.goto(pathToFileURL(path.resolve(A.file)).href, { waitUntil: 'domcontentloaded' }); await boot();
await page.evaluate(() => {
  const H = window.HD = XX.hd, M = H.mole, P = S.player; Object.assign(FT, {
    clean() { const F = [M._.G, H.hare.G, H.cur]; return !F.some(Boolean) && !XX.enemies.some(e => e.kind === 'hdrat' || e.hd) && !XX.enemySys.figures.some(f => /^hd/.test(f.T.model) || f.hdhare || f.hdhid) && !document.getElementById('xxBondStop'); },
    rice() { const D = M._.tiles().D; let s = 0; for (let i = 7; i < D.length; i += 8) s += D[i]; return +s.toFixed(2); },
    begin() { let n = 0; XX.mobKit.flush && XX.mobKit.flush(XX.hdRats.names.concat('hare')); while (H.cur && H.cur.ph !== 'play' && n++ < 900) XX.debug.step(1, 1 / 30); return H.cur && H.cur.ph; },
    fin() { let n = 0; while (H.cur && n++ < 400) XX.debug.step(1, 1 / 30); return !H.cur; },
    // 像人一樣：反應 rt 秒、每秒跑 v 公尺、兩公尺內才打得到、一下 .55 秒
    bot(rt, v) { let k = 0, t = null, see = 0; while (H.cur && H.cur.ph === 'play') { const G = M._.G, d = r => Math.hypot(r.e.x - P.x, r.e.z - P.z); k -= 1 / 30; if (!t || t.st !== 'up') { t = G.L.filter(r => r.st === 'up' && r.k !== 'h' && r.pop > .5).sort((a, b) => d(a) - d(b))[0] || null; see = rt; } else if ((see -= 1 / 30) <= 0) { const l = d(t); if (l > 1.9) { P.x += (t.e.x - P.x) / l * v / 30; P.z += (t.e.z - P.z) / l * v / 30; } else if (k <= 0) { M._.whack(t, t.e.x - P.x, t.e.z - P.z); k = .55; } } XX.debug.step(1, 1 / 30); } }
  });
});

if (want('mole')) await run('田鼠鬧秋', s => {
  const T = FT, H = HD, M = H.mole, m = M._, P = S.player; localStorage.removeItem('x'); T.load(s); XX.save.set('hd_v1', null); H.load(); M.force = null;
  const d = [...Array(28)].map((_, i) => M.ripe(i)); T.ok('一季裡大半天都熟', d.filter(Boolean).length >= 21, d.filter(Boolean).length); M.force = 1; XX.teleport(m.FARM.x + 1, m.FARM.z, 0); T.step(60);
  T.ok('老農在、交談得到', !!m.N.fig && !m.N.it.off && Math.hypot(P.x - m.N.fig.x, P.z - m.N.fig.z) < 2.8); T.ok('地圖有記號', XX.townLife.markers().some(q => q.name === '田鼠鬧秋')); T.ok('田轉黃了', m.gold && XX.fields.seasonTest === 2);
  const h = M.home(); T.ok('對話齊全', h.choices.length === 3 && h.choices[2].leave && !/—/.test(h.text), h); const r0 = T.rice(), b0 = T.bag(); h.choices[0].act(); T.ok('開場', !!H.cur && m.G.H.length >= 12, m.G && m.G.H.length); T.ok('洞口讓開了稻子', T.rice() < r0);
  const F = XX.fields; let near = 9; for (const a of m.G.H) for (const b of m.G.H) if (a !== b) near = Math.min(near, Math.hypot(a.x - b.x, a.z - b.z)); T.ok('洞不擠在一起', near > 2.2, near); T.ok('洞都在田裡或路上', m.G.H.every(q => /paddy|path/.test(F.kindAt(q.x, q.z)) && Math.abs(F.ground(q.x, q.z) - q.y) < .19)); T.ok('洞邊站得到人', m.G.H.every(q => [0, 1, 2, 3, 4, 5].some(i => !(XX.solid && XX.solid.blocked(q.x + 1.2 * Math.cos(i), q.z + 1.2 * Math.sin(i), q.y + .5, .35)))));
  T.ok('倒數以後開始', T.begin() === 'play'); const G = m.G; G.wait = 1e9; for (const r of G.L.slice()) XX.debug.step(1); T.step(100); G.sc = 0; G.cb = 0;
  const up = (k, q) => { const r = m.spawn(k, G.H.find(x => !x.busy), .5); T.step(28); return r; }, stand = r => { P.x = r.e.x; P.z = r.e.z - 1.5; P.yaw = 0; P.y = r.h.y + .1; };
  let r = up('n'); stand(r); const lk = XX.enemies.includes(r.e); XX.debug.step(1); P.yaw = 0; XX.onSwing(); XX.onPlayerHit({ kind: 'melee' }); XX.debug.step(1); T.ok('真的一劍打得到', lk && r.st === 'fly' && G.sc === 10, [r.st, G.sc]); T.ok('打飛的不再是敵人', !XX.enemies.includes(r.e)); T.step(140); T.ok('暈完跑掉、收乾淨', r.st === 'gone' && !XX.enemySys.figures.includes(r.e), r.st);
  G.cb = 0; G.sc = 0; r = up('b'); m.whack(r, 0, 1); T.step(8); m.whack(r, 0, 1); T.step(8); T.ok('老鼠王要三下', r.st === 'up' && G.sc > 0); m.whack(r, 0, 1); T.ok('第三下飛出去，稻束落地', r.st === 'fly' && r.e.lost && G.hit.b === 1); G.cb = 0; G.sc = 100; r = up('h'); stand(r); XX.onPlayerHit({ kind: 'melee' }); XX.debug.step(1); T.ok('刺蝟扣分、斷連中', G.sc === 80 && G.cb === 0, G.sc);
  G.cb = 0; G.sc = 0; const a = up('n'), hh = m.spawn('h', G.H.find(x => !x.busy), .5); T.step(28); hh.e.x = a.e.x + .3; hh.e.z = a.e.z; stand(a); XX.onPlayerHit({ kind: 'melee' }); XX.debug.step(1); T.ok('掃到旁邊的刺蝟不算', G.sc === 10 && G.bad === 1, [G.sc, G.bad]); hh.st = 'down'; T.step(20);
  G.sc = 0; r = up('n'); XX.combat.damageEnemy(r.e, { skill: Object.values(XX.DB.skills || {})[0] || 'fire_1', rank: 1 }, { slot: 's1' }); XX.debug.step(1); T.ok('招式只會嚇跑', G.sc === 0, [r.st, G.sc]); T.step(30);
  G.cb = 0; G.sc = 0; r = up('n'); P.x = r.e.x; P.z = r.e.z - 5; S.cam.yaw = 0; T.step(3); const pj = {}; __one(); XX.project(r.e.x, r.e.y + .5, r.e.z, pj); G.tap = 0; if (pj.on) { const k = M.tap(pj.x, pj.y); T.step(12); T.ok('輕點丟土塊', k && G.sc > 0, [k, G.sc]); }
  G.cb = 0; G.sc = 0; G.hit = {}; G.out = 0; G.bad = 0; G.wait = .1; H.cur.t = 0; P.x = m.CX; P.z = m.CZ; T.bot(.3, 5); const good2 = G.sc; T.ok('機器人打出像樣的分', good2 > 200 && good2 < 1600, [good2, G.out, G.best]); T.fin(); const card = document.getElementById('hdCard'); T.ok('結算卡', card.classList.contains('on') && card.textContent.includes(String(good2)), card.textContent); const df = T.diff(b0, T.bag()); T.ok('謝禮進了背包', df.文 > 0 && df.crop_rice > 0 && Object.values(df).every(v => v > 0), df);
  T.step(130); T.ok('老農道謝', XX.state !== 'title' && !card.classList.contains('on')); try { XX.ui.talk(null); } catch (e) { /* */ } XX.setState('play'); T.ok('收拾乾淨、稻子回來', T.clean() && T.rice() === r0, [T.rice(), r0]);
  // 手慢的人與手快的人
  const sc = []; for (const [hz, v] of [[.9, 3.6], [.15, 6]]) { H.start(M.def); T.begin(); m.G.wait = .1; P.x = m.CX; P.z = m.CZ; const g = m.G; T.bot(hz, v); sc.push([hz, g.sc, g.out, g.best]); T.fin(); T.step(5); XX.ui.talk(null); XX.setState('play'); } T.ok('手快的分數高', sc[1][1] > sc[0][1], sc); T.note = [good2, sc]; M.force = 0; T.step(30); T.ok('不熟的日子不開場', M.home().choices.length === 1 && !m.gold); M.force = null; return T.out().concat([['分數 ' + JSON.stringify(T.note), true]]);
}, SAVES.huang);

if (want('hares')) await run('比獵兔', s => {
  const T = FT, H = HD, R = H.hare, P = S.player; T.load(s); XX.townLife.state.main = Math.max(1, XX.townLife.state.main | 0); XX.save.set('hd_v1', null); H.load(); XX.teleport(R.CX - 6, R.CZ - 4, .8); T.step(40); const nm = XX.bond.name(); let D = null; const t0 = XX.ui.talk;
  const d = { id: 'bond', name: nm, text: 'x', choices: [{ label: '鎖血練習（不限時）', act() {} }, { label: '告辭', leave: true, act() {} }] }; XX.ui.talk(d); T.ok('青梅的對話多一項、告辭還在最後', d.choices.length === 3 && /比獵兔/.test(d.choices[1].label) && d.choices[2].leave, d.choices.map(c => c.label)); XX.ui.talk(null); XX.setState('play');
  D = R.ask(); T.ok('答應得有模有樣', /開始/.test(D.choices[0].label) && D.text.length > 20 && !/—|\{/.test(D.text), D); D = R.sign(); T.ok('木牌兩種玩法', D.choices.length === 3 && D.text.includes(nm), D.text); T.ok('地圖有記號', XX.townLife.markers().some(q => /比獵兔/.test(q.name)));
  const out = []; let q0 = JSON.stringify(XX.townLife.state.tasks || {}); for (const n of [9, 9]) { H.rec('hare')[2] = n; const b0 = T.bag(), a0 = (XX.bond.state.kid && !XX.romance.heroOk() ? XX.bond.state.kid.aff : XX.bond.state.aff) || 0; T.ok('開場', R.go(true)); T.ok('倒數', T.begin() === 'play'); const G = R.G, f = G.f; T.ok('對方站在旁邊', Math.hypot(f.x - P.x, f.z - P.z) < 5 && f.look.length > 5); let far = 0, k = 0, lx = f.x, lz = f.z, mx = 0, seen = new Set(), sw = 0;
    while (H.cur && H.cur.ph === 'play') { XX.debug.step(1, 1 / 30); const v = Math.hypot(f.x - lx, f.z - lz) * 30; mx = Math.max(mx, v); far = Math.max(far, Math.hypot(f.x - R.CX, f.z - R.CZ)); lx = f.x; lz = f.z; seen.add(f.state); if ((k -= 1 / 30) < 0) { k = 90 / n; const e = G.H.filter(e => e.alive)[0]; if (e) { XX.combat.damageEnemy(e, { skill: Object.assign({ id: 'basic' }, { name: '普攻', slot: 'melee', element: 'physical', scaling: 'str', mult: 50, hits: 1, kb: 0, chance: 0, stacks: 0, rank: { dmg: 0, chance: 0, cd: 0, cost: 0 }, tags: [], params: {} }), rank: 1, mult: 90 }, { slot: 'melee' }); if (e.alive) { e.hitSk = 'basic'; e.hitDot = false; XX.combat.killEnemy(e, {}); } } } }
    out.push([G.me, G.you, +G.want.toFixed(1)]); T.ok('對方跑得起來、不亂飛、有出手', mx > 4 && mx < 9 && far < 24 && seen.has('strike'), [mx, far, [...seen]]); T.ok('兩邊都有收穫', G.me >= n - 3 && G.you >= 2, out); T.fin(); const df = T.diff(b0, T.bag()); T.ok('彩頭', df.文 > 0, df); T.step(4); const a1 = (XX.bond.state.kid && !XX.romance.heroOk() ? XX.bond.state.kid.aff : XX.bond.state.aff) || 0; T.ok('情誼加一兩分', XX.romance.heroOk() && !XX.romance.ok('bond') ? a1 === a0 : a1 - a0 >= 1 && a1 - a0 <= 2, [a0, a1]); XX.ui.talk(null); XX.setState('play'); T.step(12); T.ok('收乾淨', T.clean()); }
  T.ok('相差不遠', out.every(o => Math.abs(o[0] - o[1]) <= 6), out); R.go(true); T.begin(); const G = R.G, e = G.H[0], m0 = G.me; e.hitSk = 'fire'; e.hitDot = false; XX.emit('enemyKilled', e); T.ok('招式打的不算', G.me === m0); H.abort('quit');
  R.go(false); T.begin(); T.ok('自己一個人也行', !R.G.f && R.G.you === 0 && !document.getElementById('hdBar').classList.contains('duel')); H.abort('quit'); XX.ui.talk(null); XX.setState('play'); T.ok('讓法一級一級來', R.LEAD.join() === '0,0,2,4' && R.hcap(0) === '' && /鈴/.test(R.hcap(3))); return T.out().concat([['比數 ' + JSON.stringify(out) + ' 級 ' + R.tier(), true]]);
}, SAVES.cabin);

if (want('save')) await run('存檔', s => {
  const T = FT, H = HD, TL = XX.townLife; T.load(s); const b0 = T.bag(); for (const v of [null, undefined, 5, 'x', [], {}, { day: 'NaN', n: 3, r: null }, { v: 9, day: -4, n: { mole: 'a', hare: -9 }, r: { mole: [1e99, null, {}], hare: 7 } }]) { XX.save.set('hd_v1', v); H.load(); const q = H.state; T.ok('讀得進 ' + JSON.stringify(v), H.left('mole') === 3 && H.left('hare') === 3 && H.rec('mole').length === 3 && H.rec('mole').every(Number.isFinite), q); }
  T.ok('讀壞檔不動背包', T.same(b0, T.bag())); XX.save.set('hd_v1', null); H.load(); for (let i = 0; i < 5; i++) { const b = T.bag(), g = H.reward('mole', [['coins', 10], ['crop_rice', 1]]), d = T.diff(b, T.bag()); T.ok('第 ' + (i + 1) + ' 次', i < 3 ? d.文 === 10 && d.crop_rice === 1 : !Object.keys(d).length && /領滿/.test(g), [d, g]); }
  T.ok('另一項各算各的', H.left('hare') === 3 && H.left('mole') === 0); const sv = XX.save.get('hd_v1'); T.ok('存得小', JSON.stringify(sv).length < 200, sv); H.load(); T.ok('重讀還是領滿', H.left('mole') === 0); sv.day -= 1; XX.save.set('hd_v1', sv); H.load(); T.ok('隔天又有', H.left('mole') === 3); H.rec('mole')[0] = 777; H.save(); H.load(); T.ok('最高分留著', H.rec('mole')[0] === 777); return T.out();
}, SAVES.huang);

if (want('abort')) await run('中止', ([s, k]) => {
  const T = FT, H = HD, M = H.mole, R = H.hare, P = S.player; T.load(s); XX.save.set('hd_v1', null); H.load(); M.force = 1; const home = () => { XX.player.dead = false; XX.setState('play'); XX.teleport(M._.CX, M._.CZ, 0); T.step(30); }, r0 = (home(), T.rice());
  const W = { 走遠: () => { XX.teleport(M._.CX - 90, M._.CZ, 0); T.step(3); }, 慢慢走出去: () => { P.x = M._.CX - 21; T.step(60); const on = !!H.cur; P.x = M._.CX; T.step(5); P.x = M._.CX - 21; T.step(200); return on; }, 收手: () => { document.getElementById('xxBondStop').click(); }, 別的對話: () => { XX.ui.talk({ name: '某人', text: '有事。', choices: [] }); }, 進屋: () => { XX.emit('interiorEnter', {}); }, 倒下: () => { XX.emit('playerDead'); }, 換檔: () => { XX.emit('saveModeChanged', 'single', XX.save.key); }, 回標題: () => { XX.setState('title'); T.step(3); } };
  for (const n in W) for (const ph of ['count', 'play']) { home(); const b0 = T.bag(), l = H.left('mole'); T.ok(n + '：開得了', H.start(M.def)); if (ph === 'play') { T.begin(); T.step(80); } else T.step(4); const e = W[n](); T.ok(n + '・' + ph + ' 停了、乾淨', T.clean() && e !== false, [!!H.cur, e]); try { XX.ui.talk(null); } catch (x) { /* */ } XX.setState('play'); T.ok(n + ' 稻子回來、不給東西', T.rice() === r0 && T.same(b0, T.bag()) && H.left('mole') === l); }
  home(); H.start(M.def); T.begin(); const t = H.cur.t; XX.setState('menu'); T.step(60); T.ok('翻選單時停錶', H.cur && Math.abs(H.cur.t - t) < .05, H.cur && H.cur.t); XX.setState('play'); T.ok('進行中不能再開一場', !H.start(M.def)); H.abort('quit'); XX.teleport(R.CX, R.CZ, 0); T.step(20); const nb = XX.enemies.length; R.go(true); T.begin(); T.step(60); XX.teleport(R.CX - 120, R.CZ, 0); T.step(12); T.ok('獵兔走遠也收乾淨', T.clean()); XX.teleport(R.CX, R.CZ, 0); T.step(20);
  let n = 0; const on = XX.enemySys.spawn; for (let i = 0; i < 60; i++) XX.debug.step(1); T.ok('沒開場時什麼都不留', !H.cur && T.clean()); M.force = null; return T.out();
}, [SAVES.huang]);

if (want('town')) await run('同在鎮上', s => {
  const T = FT, H = HD, M = H.mole, R = H.hare, HT = XX.hdTiger, TL = XX.townLife, P = S.player, mk = re => TL.markers().filter(q => re.test(q.name)), home = () => { XX.player.dead = false; XX.player.hp = XX.player.hpMax; XX.debug.clearEnemies(); XX.setState('play'); XX.teleport(M._.CX, M._.CZ, 0); T.step(40); };
  T.load(s); TL.state.main = 9; XX.save.set('hd_v1', null); H.load(); XX.debug.setLevel(20); XX.enemySys.tune.spawner = false; M.force = 1; XX.save.set('hdtiger_v1', null); HT.D().left = 900; home();
  T.ok('兩個記號都是傳聞', mk(/田鼠鬧秋|比獵兔/).length === 2 && mk(/田鼠鬧秋|比獵兔/).every(q => q.kind === 'rumor'), mk(/./).map(q => q.name + q.kind)); T.ok('平時山君來得了', HT.why() === '' && HT.able(), [HT.why(), HT.able()]);
  // 比試中：山君與小妖物都不來，時候到了也等著；比完隔一陣子
  T.ok('開場', H.start(M.def)); T.begin(); HT.D().ph = 'hunt'; HT.D().left = 0; T.step(120); T.ok('比試中山君不來', H.cur && !HT.ev && HT.why() === '鎮上比試' && HT.start({ force: true }) === '鎮上比試' && !HT.ev); T.ok('比試中小妖物也不來', XX.intrude.why() === '鎮上比試' && XX.intrude.why(true) === '鎮上比試'); H.abort('quit'); T.ok('比完隔一陣子才來', HT.D().left >= 40 && HT.why() !== '鎮上比試', HT.D().left); T.step(60); T.ok('還沒到時候', !HT.ev);
  home(); HT.D().ph = 'hunt'; HT.D().left = 0; T.step(60); T.ok('時候到了照樣來', !!HT.ev, HT.why());
  // 山君在：兩個活動都不開，記號與「！」收起，對話有交代
  if (HT.ev) { T.ok('記號換成山君', mk(/田鼠鬧秋|比獵兔/).length === 0 && mk(/霜脊山君/).length === 1 && mk(/霜脊山君/)[0].kind === 'yao', mk(/./).map(q => q.name)); T.ok('山君在就不開場', !H.start(M.def) && !R.go(true) && !H.cur && /山君/.test(H.no())); const d = M.home().choices[0].act(); T.ok('老農說得出緣由', /山君/.test(d && d.text || ''), d); const a = R.ask(); T.ok('青梅也說得出緣由', a.choices.length === 1 && /山君/.test(a.text), a.text); HT.stop(300); }
  T.step(30); T.ok('走了以後記號回來', mk(/田鼠鬧秋|比獵兔/).length === 2 && !H.no(), H.no()); HT.D().ph = 'bring'; T.step(30); T.ok('帶著小虎時不開場', /小虎/.test(H.no()) && mk(/比獵兔/).length === 0); HT.D().ph = 'seek'; T.step(30); T.ok('找線索時可以比試', !H.no(), H.no()); const h0 = HT.D().ht; H.start(M.def); T.begin(); T.step(60); T.ok('比試中不催線索', HT.D().ht - h0 < 1, HT.D().ht - h0); H.abort('quit');
  // 告示：剛翻開時唸，選了差事不重複；各階段都有話
  const board = () => { const d = { id: 'noticeboard', seal: '鏢', name: '順水鏢局・告示', text: '差事。', choices: [{ label: '告辭', leave: true }] }; XX.ui.talk(d); return d.text; }; XX.ui.talk(null); XX.setState('play'); const t1 = board(), t2 = board(); XX.ui.talk(null); XX.setState('play'); T.ok('告示貼著三張紙條', /田鼠/.test(t1) && /比獵兔/.test(t1) && /林口/.test(t1) && !/—/.test(t1), t1); T.ok('不重複唸', t2 === '差事。', t2);
  HT.D().ph = 'rest'; M.force = 0; T.ok('沒事時只剩一張', H.notes().length === 1, H.notes()); TL.state.main = 0; T.ok('還沒開放時不提', H.notes().length === 0); TL.state.main = 9; M.force = null; HT.D().ph = 'wait'; HT.D().left = 900; HT.q.clear(); T.step(10); return T.out();
}, SAVES.huang);

if (errs.length) { bad++; console.log('  FAIL 頁面錯誤：' + errs.slice(0, 4).join('\n')); }
await br.close(); console.log(bad ? '\n' + bad + ' 項不對' : '\n全部通過 ' + good); process.exit(bad ? 1 : 0);
