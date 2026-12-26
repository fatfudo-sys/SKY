#!/usr/bin/env node
// 師父系統的自動測試（src/xx/99-zs-shifu-*.js）：站位、存檔矩陣、改選一次、傳音、絕學登記、試招、大典與中斷、真的重新載入。
//   node tools/test-shifu.mjs [--file built.html] [--out DIR] [--only post,save,…] [--eval part.js] [--shots] [--v]      exit 1 when a check fails
// The clock is virtual and the simulation is stepped by hand. Parts: post · save · change · call · arts · trial · new · break · words · marks · reload
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
const A = {}; { const v = process.argv.slice(2); for (let i = 0; i < v.length; i++) { const k = v[i].replace(/^--/, ''); if (k === 'shots' || k === 'v') A[k] = true; else A[k] = v[++i]; } }
const out = path.resolve(A.out || path.join(os.tmpdir(), 'sky-shifu')); fs.mkdirSync(out, { recursive: true });
const only = A.only ? A.only.split(',') : null, want = p => !only || only.includes(p), sleep = ms => new Promise(r => setTimeout(r, ms));
let file = A.file ? path.resolve(A.file) : null, tmp = null;
if (!file) { tmp = file = path.join(os.tmpdir(), `sky-shifu-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
const SL = path.join(os.tmpdir(), 'sky-look-slots'); fs.mkdirSync(SL, { recursive: true }); let slot = null;
const alive = p => { try { process.kill(p, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
while (!slot) { for (let i = 0; i < 2 && !slot; i++) { const f = path.join(SL, 's' + i); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; } catch (e) { try { const p = +fs.readFileSync(f, 'utf8'); if (p && !alive(p)) fs.unlinkSync(f); } catch (e2) { /* */ } } } if (!slot) await sleep(900); }
const free = () => { try { if (slot) fs.unlinkSync(slot); } catch (e) { /* */ } slot = null; }; process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); });
let bad = 0, good = 0; const t0 = Date.now(), errs = [], log = s => console.log(`[shifu ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
const report = (part, L) => { log(part); for (const [n, ok, x] of L) { if (ok) good++; else bad++; console.log((ok ? '  ok   ' : '  FAIL ') + n + (ok && !A.v || x === undefined ? '' : '  → ' + JSON.stringify(x))); } };

function tools() {
  const P = S.player, T = window.RT = {}, SF = XX.shifu, TL = XX.townLife;
  T.breath = ms => new Promise(r => setTimeout(r, ms || 5)); T.hyp = Math.hypot;
  T.draw = n => { for (let i = 0; i < (n || 1); i++) { S.cam.pitch += i & 1 ? 1e-6 : -1e-6; __PERF.frame(16); } };
  T.step = async (sec, f) => { const n = Math.round(sec * 10); for (let i = 0; i < n; i++) { XX.debug.step(3, 1 / 30); await T.breath(1); if (f && f() === false) return false; } return true; };
  // 等到條件成立（遊戲時間與真實時間一起走，淡出用的是真實時間）
  T.until = async (f, sec) => { for (let i = 0; i < (sec || 20) * 10; i++) { if (f()) return true; XX.debug.step(3, 1 / 30); await T.breath(20); } return !!f(); };
  // 字是一個一個打出來的：先點一下讓它全部出來
  T.txt = () => { const x = document.querySelector('#xhTalk .tk-tx'); if (x && XX.ui.talkOpen()) x.click(); return T.txt0(); };
  T.txt0 = () => document.querySelector('#xhTalk .tk-tx') && XX.ui.talkOpen() ? document.querySelector('#xhTalk .tk-nm').textContent + '：' + document.querySelector('#xhTalk .tk-tx').textContent : '';
  T.btn = () => XX.ui.talkOpen() ? [...document.querySelectorAll('#xhTalk .tk-ch button')].map(b => b.querySelector('.l').textContent) : [];
  T.pick = re => { const b = [...document.querySelectorAll('#xhTalk .tk-ch button')].find(b => re.test(b.querySelector('.l').textContent)); if (b) b.click(); return !!b; };
  T.close = () => { if (XX.ui.talkOpen()) XX.ui.talkClose(); };
  T.meet = k => { const n = XX.ch1._int.NPCS.find(n => n.sf === k), it = XX.playerFx.interactables.find(o => o.id === 'ch1_' + n.id); T.close(); it.onInteract(); return n; };
  /** 一直按第一個按鈕，把整段話看完；回傳看到的話 */
  T.read = async (stop, sec) => { const L = []; for (let i = 0; i < (sec || 40) * 20; i++) { if (stop()) break; const s = T.txt(); if (s) { const b = document.querySelector('#xhTalk .tk-ch button.pri') || document.querySelector('#xhTalk .tk-ch button'); L.push(s); b.click(); } XX.debug.step(2, 1 / 30); await T.breath(15); if (document.querySelector('#xhCards.on')) XX.emit('escape'); } return L; };
  T.bag = () => ({ t: TL.has('q_core_token'), s: TL.has('q_master_scroll'), st: XX.player.stones | 0 }); T.clone = o => JSON.parse(JSON.stringify(o));
  XX.enemySys.tune.spawner = false; XX.debug.clearEnemies();
}
const { chromium } = require('playwright');
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
try {
  const page = await br.newPage({ viewport: { width: +(A.w || 1024), height: +(A.h || 576) } });
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|fonts\.g|net::ERR_/.test(m.text())) errs.push('console: ' + m.text().slice(0, 700)); });
  page.on('pageerror', e => errs.push('pageerror: ' + String(e.stack || e).slice(0, 600)));
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') });
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 });
  const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f)) return; if (Date.now() - t > ms) throw new Error(m); await sleep(300); } };
  await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 420000, 'boot: loading screen stuck');
  await page.evaluate(() => { const b = document.querySelector('[data-a=new]'); if (b) b.click(); const k = document.querySelector('#xhNewG [data-a=skip]'); if (k) k.click(); });
  await until(() => { try { if (XX.creator && XX.creator.isOpen && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 420000, 'did not reach play');
  await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, 'no frame callback');
  await page.evaluate(q => { __PERF.armClock(); __PERF.seed(7); window.autoQuality = function () { }; if (AQ.lvl) aqApply(0); XX.setQuality(q); XX.setState('play'); XX.debug.step(60, 1 / 30); XX.setTod && XX.setTod.hold && XX.setTod.hold(true); }, A.q || 'low');
  await page.evaluate(tools); log('in play');
  const part = async (n, f) => { if (n !== 'eval' && !want(n)) return; try { report(n, await page.evaluate(`(async()=>{const T=RT,SF=XX.shifu,P=S.player,O=[],ok=(n,c,x)=>O.push([n,!!c,x]);await (${f})(T,SF,P,ok);return O;})()`)); } catch (e) { report(n, [['part ran', false, String(e.message).slice(0, 900)]]); } if (A.shots) { try { await page.evaluate(() => __PERF.syncCanvas && __PERF.syncCanvas()); await page.screenshot({ path: path.join(out, n + '.png'), timeout: 0 }); } catch (e) { /* */ } } };


  await part('post', async (T, SF, P, ok) => {
    const IN = XX.playerFx.interactables, solid = (x, z, y, m) => { for (let r = .4; r <= m; r += .4) for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (XX.solid.blocked(X, Z, y, .25) || Math.abs(XX.groundY(X, Z, y + 1) - y) > .4) return +r.toFixed(1); } return m; };
    const S2 = { ...SF.spots.POST, 敬茶: SF.spots.TEA, 主角: SF.spots.TEA.hero, 試招: SF.spots.YARD };
    for (const k in S2) { const q = S2[k], y = XX.groundY(q.x, q.z); let lo = 1e9, hi = -1e9; for (let i = 0; i < 16; i++) for (const r of [.5, 1]) { const h = XX.groundY(q.x + Math.cos(i * .3927) * r, q.z + Math.sin(i * .3927) * r); lo = Math.min(lo, h); hi = Math.max(hi, h); } const near = IN.filter(o => !/^ch1_master|^shifu/.test(o.id || '') && !(o.x === 0 && o.z === 0) && Math.abs((o.y == null ? y : o.y) - y) < 6).map(o => [T.hyp(o.x - q.x, o.z - q.z), o.id]).sort((a, b) => a[0] - b[0])[0], c = solid(q.x, q.z, y, k === '試招' ? 8 : 3); ok(k + '：平（15 公分內）、四周空、離別的互動點 3 公尺以上', hi - lo < .15 && c >= (k === '試招' ? 7 : 2) && near[0] >= 3, [+y.toFixed(1), +(hi - lo).toFixed(2), c, +near[0].toFixed(1), near[1]]); }
    SF.debug('ch30'); ok('第三十回三位都在摘星樓', SF.ids.every(k => SF.where(k) === 'tower')); ok('優先度 1.4', SF.ids.every(k => SF.prio(k) === 1.4));
    SF.debug('call', 'xuanshuang'); ok('該補茶的師父在廣場等', SF.where('xuanshuang') === 'tea' && SF.where('yunlan') === 'post' && SF.where('chiyang') === 'post'); ok('自己的師父優先', SF.prio('xuanshuang') === 1.6 && SF.prio('yunlan') === .6);
    SF.debug('done', 'xuanshuang'); await T.step(1); const n = XX.ch1._int.NPCS.find(n => n.sf === 'xuanshuang'), w = XX.saga.who('玄霜仙子').pos; ok('喝過茶回到萬劍碑旁，人、互動點、任務箭頭同一處', n.x === 118 && n.it.x === 118 && w.x === 118 && n.fig && n.fig.x === 118, [n.x, n.it.x, w.x, n.fig && n.fig.x]);
  });
  await part('save', async (T, SF, P, ok) => {
    const C1 = XX.ch1, SV = XX.save, set = (ch1, sf) => { SF.debug('null'); const c = C1.state; c.chapter = ch1.chapter; c.master = ch1.master; SV.set('ch1', c); SV.set('shifu', sf); C1.load(); return SF.state; };
    for (const b of ['branch_yunlan', 'branch_xuanshuang', 'branch_chiyang']) { const z = set({ chapter: 31, master: b }, undefined), k = SF.id(); ok('舊檔沒有這把鑰匙・' + b + '：認得師父，還沒喝茶，沒有絕學', z.m === k && z.tea === 0 && z.on === k && !SF.arts.active() && SF.need() === k, z); }
    XX.debug.setLevel(270); const r0 = T.bag(), z = set({ chapter: 31, master: 'branch_yunlan' }, undefined); ok('270 級的舊檔照樣可以補茶，讀檔不發東西', SF.need() === 'yunlan' && JSON.stringify(T.bag()) === JSON.stringify(r0));
    ok('全部欄位都在', Object.keys(SF.blank()).every(k => k in z)); ok('小於 2 KB', JSON.stringify({ ...z, say: Array(20).fill('x'.repeat(20)) }).length < 2048);
    for (const [n, bad] of [['字串', 'x'], ['陣列', [1]], ['數字', 5], ['壞欄位', { tea: 'a', redo: 9, arts: { yunlan: 99, chiyang: -3 }, on: 'nobody', off: 7, task: 'q', kept: [1], hear: { a: {} }, gifts: 999, say: 'no', saveT: 1e9, guard: { id: 'T5', grade: 44, plus: 7 } }], ['空', null]]) { const q = set({ chapter: 31, master: 'branch_chiyang' }, bad); ok('壞資料・' + n + '：修好、不丟例外', q.m === 'chiyang' && q.tea === 0 && q.redo <= 1 && q.arts.yunlan <= 3 && q.arts.chiyang >= 0 && SF.ids.includes(q.on) && Array.isArray(q.say) && q.saveT <= 720, q); }
    let q = set({ chapter: 31, master: 'nobody' }, undefined); ok('認不得的師父當作沒有，回摘星樓重選', SF.id() === null && SF.need() === 'none' && SF.where('yunlan') === 'tower');
    q = set({ chapter: 24, master: null }, undefined); ok('第二十四回：一切照舊', !SF.need() && SF.prio('yunlan') === .2 && SF.dialog('yunlan') === null && !SF.mark());
    q = set({ chapter: 31, master: 'branch_chiyang' }, { ...SF.blank(), m: 'yunlan', tea: 2, arts: { yunlan: 1, xuanshuang: 0, chiyang: 0 }, on: 'yunlan' }); const own = XX.home.owned('sf_shan'); ok('師父被工具換掉：以 ch1 為準，有第一式，茶禮不重發', q.m === 'chiyang' && q.on === 'chiyang' && q.arts.chiyang === 1 && q.tea === 2 && XX.home.owned('sf_shan') === own);
    SF.debug('done', 'yunlan'); XX.emit('saveModeChanged', 'x', 'y'); ok('切換存檔後重讀', SF.state.tea === 2 && SF.id() === 'yunlan');
  });
  await part('change', async (T, SF, P, ok) => {
    const TL = XX.townLife; SF.debug('call', 'yunlan'); const b0 = T.bag(), c = XX.combat.mods().critDmg || 0; ok('改選', SF.change('xuanshuang') === true && SF.id() === 'xuanshuang'); await T.step(.5); ok('改選不重發拜師的東西', JSON.stringify(T.bag()) === JSON.stringify(b0), T.bag()); XX.combat.recalc(); ok('加成跟著換成新師父', (XX.combat.mods().critDmg || 0) === c + 18, XX.combat.mods().critDmg); ok('新師父到廣場等，舊的回原處', SF.where('xuanshuang') === 'tea' && SF.where('yunlan') === 'post'); ok('只有一次', SF.change('chiyang') === false && SF.id() === 'xuanshuang');
    T.meet('xuanshuang'); ok('對話裡不再有改拜', !T.btn().some(s => /改拜/.test(s)) && T.btn().some(s => /敬茶/.test(s)), T.btn()); T.close();
    SF.debug('tea', 'yunlan'); T.meet('yunlan'); ok('補茶的選項', ['敬茶', '試試', '改拜', '先說別的'].every(w => T.btn().some(s => s.includes(w))) && !T.btn().some(s => /申請比試/.test(s)), T.btn()); T.pick(/改拜別位/); T.pick(/改拜赤陽/); const card = T.txt(); T.pick(/改拜（只有/); await T.until(() => /赤陽/.test(T.txt()), 8); ok('用對話改拜赤陽：確認卡寫明打法，新師父開口', /不滅爐/.test(card) && SF.id() === 'chiyang' && /赤陽/.test(T.txt()), [card, T.txt()]); T.close();
    SF.debug('done', 'yunlan'); ok('喝過茶就不能改', SF.change('chiyang') === false && SF.id() === 'yunlan'); const e = XX.home.owned('sf_yan'); SF.debug('done', 'yunlan'); ok('信物只有一件', XX.home.owned('sf_yan') === 1 && e === 1); void TL;
  });
  await part('call', async (T, SF, P, ok) => {
    const el = () => { const e = document.getElementById('sfCall'); return e && e.classList.contains('on') ? e.textContent : ''; }; SF.debug('call', 'xuanshuang'); XX.debug.setLevel(30); await T.step(10); ok('剛進遊戲先不吵', !el()); 
    const en = XX.enemySys.spawn('huilang', P.x + 6, P.z, { p: 5 }); en.hp = en.hpMax = 1e9; en.atk = .001; const hit = () => { P.x = 0; P.z = -28; XX.player.hp = XX.player.hpMax; if (en.alive) { en.x = 4; en.z = -28; XX.combat.damageEnemy(en, 1, { silent: true }); } }; XX.world.unsafe && XX.world.unsafe.push({ x: 0, z: -28, r: 60, on: () => en.alive }); let said = 0; await T.step(15, () => { hit(); if (el()) said++; }); ok('戰鬥中不叫人', !said && XX.fight.on, [said, XX.fight.on, SF.busy()]);
    XX.enemySys.remove(en); en.alive = false; XX.debug.clearEnemies(); const got = await T.until(() => el(), 25); ok('打完、靜下來才說', got && /廣場/.test(el()) && /玄霜/.test(el()), el()); await T.step(4); ok('說完記下來，師父頭上有記號', SF.state.hear.call === 1 && SF.mark() === '玄霜仙子'); await T.step(6); ok('自己收起來', !el()); await T.step(30); ok('同一次遊戲不再重複', !el());
    await T.step(1); ok('地圖與頭上的記號在他身上', (() => { const m = XX.saga._int.marks()['玄霜仙子']; return m && m.pos.x === SF.spots.TEA.x; })(), Object.keys(XX.saga._int.marks()));
    SF.debug('null'); SF.call.first = 0; await T.until(() => el(), 12); ok('沒有師父的人：請去摘星樓', /摘星樓/.test(el()), el()); SF.debug('done', 'yunlan'); SF.call.first = 0; await T.step(8); ok('喝過茶就不叫', !el() && !SF.mark());
  });
  await part('arts', async (T, SF, P, ok) => {
    const A = SF.arts, keep = A.all.yunlan; let hit = 0, tick = 0; A.reg('yunlan', { def: { hit: () => { hit++; }, tick: () => { tick++; } } }); SF.debug('done', 'yunlan'); XX.debug.setLevel(30); XX.combat.recalc(); await T.step(.4); ok('喝過茶：第一式接上戰鬥', A.active() && A.active().form === 1 && tick > 0, [A.active(), tick]); for (let i = 0; i < 5; i++) XX.combat.recalc(); tick = 0; XX.debug.step(1, 1 / 30); ok('重算五次之後仍在，而且只接一次', tick === 1, tick);
    const S0 = document.getElementById('sfSeal'); ok('血條旁有印', S0 && S0.classList.contains('yunlan') && S0.querySelector('b').textContent === '嵐'); SF.state.off = 1; XX.combat.recalc(); tick = 0; XX.debug.step(1, 1 / 30); ok('可以關掉', tick === 0 && !A.active()); SF.state.off = 0;
    const d = XX.combat.dummies(1, { immortal: true })[0]; ok('平常木人不算敵人', !A.foe(d)); A.trialId = 'yunlan'; const n0 = hit, dmg = A.strike(d, 1, { crit: false }); ok('附加傷害打得到，不再觸發自己', dmg > 0 && hit === n0, dmg); A.trialId = null; XX.combat.clearDummies(); SF.debug('call', 'yunlan'); ok('還沒喝茶：沒有絕學', !A.active()); if (keep) A.reg('yunlan', keep); else delete A.all.yunlan; XX.combat.recalc();
  });
  await part('trial', async (T, SF, P, ok) => {
    SF.debug('ch30'); SF.debug('null'); const x0 = P.x; ok('從摘星樓開始試招', SF.trial.start('xuanshuang')); await T.until(() => SF.arts.trialId, 10); ok('到了廣場，三個木人，暫時用這一門', T.hyp(P.x + 2, P.z + 25) < 3 && XX.combat.dummyList().length === 3 && SF.arts.trialId === 'xuanshuang', [P.x, P.z, XX.combat.dummyList().length]); ok('存檔沒有學會', SF.state.arts.xuanshuang === 0); await T.step(1); const it = XX.playerFx.interactables.find(o => o.id === 'shifu_trial'); ok('一個互動鍵就能停', it && !it.off && XX.fight.allows(it)); it.onInteract(); await T.until(() => Math.abs(P.x - x0) < 4, 8); ok('停了送回原處，木人收走', !SF.arts.trialId && Math.abs(P.x - x0) < 4 && !XX.combat.dummyList().length && !XX.playerFx.interactables.some(o => o.id === 'shifu_trial'), [P.x, x0]);
    SF.trial.sec = 2; SF.trial.start('chiyang'); await T.until(() => SF.arts.trialId, 10); await T.step(3); ok('時間到自己結束', !SF.trial.on); SF.trial.sec = 60; await T.until(() => !document.querySelector('#xhFade.on'), 5); await T.breath(900); SF.trial.start('yunlan'); await T.until(() => SF.arts.trialId, 10); for (let i = 0; i < 20 && !XX.player.dead; i++) { XX.player.invuln = 0; XX.combat.damagePlayer(1e12, { raw: true }); await T.step(.3); } ok('試招中倒下也收得乾淨', XX.player.dead && !SF.trial.on && !SF.arts.trialId, [XX.player.dead, !!SF.trial.on]); XX.combat.respawn(); await T.step(.5);
  });
  await part('new', async (T, SF, P, ok) => {
    const ev = [], G = XX.ch2World.state, off = ['ch1Done', 'ch1Rank', 'shifuTea', 'sagaChapter'].map(e => XX.on(e, () => ev.push(e))); G.flags.saga = undefined; G.chapter = 0; XX.saga.state.m = -1; const tk = XX.home.owned('sf_sui'); SF.debug('ch30'); G.flags.saga = undefined; await T.step(.5); const b0 = T.bag();
    ok('第三十回：第二章還沒開始', XX.saga.state.m === -1); T.meet('xuanshuang'); ok('先呈上劍印', /劍印/.test(T.txt()), T.txt()); let L = await T.read(() => /拜.*為師/.test(T.btn().join()), 30); ok('三位爭徒，再輪到你選；正在對話的那一位排第一', L.length >= 4 && /玄霜/.test(T.btn()[0]), [L.length, T.btn()]); T.pick(/拜玄霜/); const card = T.txt(); T.pick(/跪下/); await T.until(() => SF.staging, 3); ok('資料立刻記下，第二章先等著', XX.ch1.state.master === 'branch_xuanshuang' && XX.ch1.state.chapter === 31 && SF.staging && XX.saga.state.m === -1, [card, XX.saga.state.m]);
    XX.ch2.start(); XX.ch2.quest(); ok('別人來叫也不開', XX.saga.state.m === -1); L = await T.read(() => !SF.staging, 150); await T.step(.5); const b1 = T.bag(); ok('喝完茶：第一式、信物、玉令、玉簡、三百靈石', SF.state.tea === 1 && SF.state.arts.xuanshuang === 1 && XX.home.owned('sf_sui') === Math.max(1, tk) && b1.t === 1 && b1.s === 1 && b1.st === b0.st + 300, [SF.state, b0, b1]); ok('沒選的兩位的禮記下來（沒有清心符）', SF.state.gifts === 7, SF.state.gifts); ok('第二章照常開始', XX.saga.state.m === 0 && ev.includes('ch1Done') && ev.includes('ch1Rank'), ev); ok('人在廣場，可以走動', T.hyp(P.x - SF.spots.TEA.c.x, P.z - SF.spots.TEA.c.z) < 8 && !XX.move.locks.shifu, [P.x, P.z]); ok('話都有出現', ['磕|起來', '護道玉簡', '赤玉簡', '不是不要你', '像……?她|像她', '奉——茶', '繭長對了地方', '劍穗', '聽劍'].every(w => new RegExp(w).test(L.join('|'))), L); off.forEach(f => f());
    SF.debug('null'); await T.step(.3); const c0 = T.bag(); T.meet('chiyang'); T.pick(/拜赤陽/); T.pick(/跪下/); await T.until(() => SF.staging, 3); await T.read(() => !SF.staging, 150); ok('第三十一回沒有師父的舊檔：完整選一次，領過的不再給', SF.id() === 'chiyang' && SF.state.tea === 1 && JSON.stringify(T.bag()) === JSON.stringify(c0), [c0, T.bag()]);
  });
  await part('break', async (T, SF, P, ok) => {
    const start = async () => { SF.debug('ch30'); XX.ch2World.state.flags.saga = undefined; T.meet('yunlan'); await T.read(() => /拜.*為師/.test(T.btn().join()), 30); T.pick(/拜雲嵐/); T.pick(/跪下/); await T.until(() => SF.staging && SF.running, 5); };
    for (const [n, f] of [['倒下', () => XX.combat.damagePlayer(1e12, { raw: true })], ['御劍走遠', () => XX.teleport(60, -230, 0)], ['演出出錯', null]]) { if (!f) { SF.scene('bow', async () => { throw new Error('test'); }); } await start(); if (f) f(); if (f) { await T.until(() => !SF.staging, 12); if (XX.player.dead) XX.combat.respawn(); await T.step(.5); ok(n + '：放開、第二章開始、改走補茶', !SF.staging && !SF.running && !XX.move.locks.shifu && XX.saga.state.m === 0 && SF.id() === 'yunlan' && SF.state.tea === 0 && SF.need() === 'yunlan', [SF.staging, XX.saga.state.m, SF.state.tea]); T.close(); } else { await T.read(() => !SF.staging, 150); ok(n + '：改用樸素版，照樣走完', SF.state.tea === 1 && XX.saga.state.m === 0); } }
    delete SF.plain.x; SF.debug('tea', 'chiyang'); const b = T.bag(); T.meet('chiyang'); T.pick(/敬茶/); await T.until(() => SF.staging, 3); const L = await T.read(() => !SF.staging, 120); ok('補茶走得完，不重發', SF.state.tea === 2 && SF.state.arts.chiyang === 1 && JSON.stringify(b) === JSON.stringify(T.bag()), L.slice(0, 3)); T.meet('chiyang'); ok('之後就是平常的話', !T.btn().some(s => /敬茶|改拜/.test(s)) && T.btn().length > 0, T.btn()); T.close();
  });
  await part('words', async (T, SF, P, ok) => {
    const N = SF.news; for (const k of SF.ids) { SF.debug('done', k); XX.emit('playerDead'); T.meet(k); const a = T.txt(); T.close(); T.meet(k); const b = T.txt(); T.close(); XX.emit('towerClear', 33, true); XX.emit('craftDone', { success: false }); T.meet(k); const c = T.txt(); T.close(); T.meet(k); const d = T.txt(); T.close(); const l = XX.shifuLines.news[k]; const has = (s, t) => s.includes(XX.hero.fmt(t).split('\n')[0].slice(0, 8)); ok(k + '：說你剛做過的事，一件只提一次', has(a, l.fell) && !has(b, l.fell) && c.includes('第 33 層') && has(d, l.boom), [a, b, c, d]); }
    void N; const all = JSON.stringify(XX.shifuLines), forms = [['mYouth', 'm'], ['fYouth', 'f'], ['mChild', 'm'], ['fChild', 'f']]; ok('沒有年數、境界、靈根、髮色、別的禁句', !/[一二三四五六七八九十百]年|金丹|元嬰|築基|雜靈根|白毛|銀髮|中州|百年前|雲守拙/.test(all), (/.{0,8}([一二三四五六七八九十百]年|金丹|元嬰|築基|雜靈根|白毛|銀髮|中州|百年前).{0,8}/.exec(all) || [])[0]); const bad = []; const walk = o => { if (typeof o === 'string') { const s = XX.hero.fmt(o); if (/\{(?!n\})[^}]*\}/.test(s)) bad.push(s); } else for (const k in o) walk(o[k]); }; walk(XX.shifuLines); ok('沒有漏換的標記', !bad.length, bad.slice(0, 3)); void forms;
    ok('統一的頭銜', XX.saga.dsl.look['玄霜仙子'][0] === '劍峰峰主' && XX.spar.sectExt['赤陽長老'].title === '丹器峰峰主' && XX.saga.dsl.look['雲嵐真人'][0] === '雲夢宗主'); ok('招呼認得自己的師父', XX.greet.levelOf('赤陽長老') === 2 && XX.greet.levelOf('雲嵐真人') === 0);
  });
  if (want('reload')) {      // 真的重新載入：大典演到一半關掉網頁
    await page.evaluate(async () => { const T = RT, SF = XX.shifu; SF.debug('ch30'); XX.ch2World.state.flags.saga = undefined; XX.ch2World.save(); T.meet('chiyang'); await T.read(() => /拜.*為師/.test(T.btn().join()), 30); T.pick(/拜赤陽/); T.pick(/跪下/); await T.until(() => SF.staging && SF.running, 5); XX.save.flush(); });
    await page.goto('about:blank'); await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 }); await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 420000, 'reload: loading screen stuck');
    await page.evaluate(() => { const b = document.querySelector('[data-a=cont]'); if (b) b.click(); else XX.hud.start(false); }); await until(() => XX.state === 'play', 420000, 'reload: did not reach play'); await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, 'no frame'); await page.evaluate(() => { __PERF.armClock(); window.autoQuality = () => { }; XX.setQuality('low'); XX.setState('play'); }); await page.evaluate(tools);
    await part('reload', async (T, SF, P, ok) => { await T.step(1); XX.ch2.quest(); ok('師父在、茶還沒喝、第二章開始、沒有鎖住', SF.id() === 'chiyang' && SF.state.tea === 0 && !SF.staging && XX.saga.state.m === 0 && !XX.move.locks.shifu, [XX.ch1.state, SF.state, XX.saga.state.m]); SF.call.first = 0; const e = () => (document.getElementById('sfCall') || {}).className === 'on'; ok('師父傳音', await T.until(e, 25), SF.busy()); });
  }
  await part('clean', async (T, SF, P, ok) => { const E = (XX.errors || []).map(e => (e.label + ': ' + e.error).slice(0, 300)).filter(s => !/Error: test/.test(s)); ok('沒有錯誤紀錄', !E.length, E.slice(0, 4)); });
  if (A.eval) await part('eval', fs.readFileSync(A.eval, 'utf8'));
} catch (e) { bad++; console.log('FAIL ' + (e.stack || e)); }
await br.close().catch(() => { }); free(); if (tmp) try { fs.unlinkSync(tmp); } catch (e) { /* */ }
const E2 = [...new Set(errs)].filter(s => !/Error: test/.test(s)); for (const e of E2.slice(0, 12)) { bad++; console.log('  ERROR ' + e); }
log(`${good} ok, ${bad} failed`); process.exit(bad ? 1 : 0);
