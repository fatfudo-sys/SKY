#!/usr/bin/env node
// Automatic test of chapter 4 《千梯問道》 and of the step kinds registered from outside (src/xx/99-saga-1-engine.js, 99-saga-1b-ext.js, 99-saga-4b-ch4.js).
//   node tools/test-wei.mjs [--file built.html] [--out DIR] [--only number,old,chain,ext,fight,ember,words,reload] [--shots] [--v]      exit 1 when a check fails
// The clock is virtual and the simulation is stepped by hand. LOOK_PATIENCE=6 for a busy machine.
// Parts: number (chapters 1-3 keep their numbers) · old (saves of the versions before) · chain (every step: interrupted by a load, the title, a fall; then done)
//        ext (nail, clue, tail played through their nodes; a kind that is missing or throws) · fight (pts, pad, keep) · ember (the gate of 餘燼) · words · reload (the page itself, three times)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), PT = +(process.env.LOOK_PATIENCE || 1);
const A = {}; { const v = process.argv.slice(2); for (let i = 0; i < v.length; i++) { const k = v[i].replace(/^--/, ''); if (k === 'shots' || k === 'v') A[k] = true; else A[k] = v[++i]; } }
const out = path.resolve(A.out || path.join(os.tmpdir(), 'sky-wei')); fs.mkdirSync(out, { recursive: true });
const only = A.only ? A.only.split(',') : null, want = p => !only || only.includes(p), sleep = ms => new Promise(r => setTimeout(r, ms));
let file = A.file ? path.resolve(A.file) : null, tmp = null;
if (!file) { tmp = file = path.join(os.tmpdir(), `sky-wei-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
const SL = path.join(os.tmpdir(), 'sky-look-slots'); fs.mkdirSync(SL, { recursive: true }); let slot = null;
const alive = p => { try { process.kill(p, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
while (!slot) { for (let i = 0; i < 2 && !slot; i++) { const f = path.join(SL, 's' + i); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; } catch (e) { try { const p = +fs.readFileSync(f, 'utf8'); if (p && !alive(p)) fs.unlinkSync(f); } catch (er) { /* */ } } } if (!slot) await sleep(1500); }
const free = () => { try { if (slot) fs.unlinkSync(slot); } catch (e) { /* */ } slot = null; }; process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); });
let bad = 0, good = 0; const t0 = Date.now(), errs = [], log = s => console.log(`[wei ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
const report = (part, L) => { log(part); for (const [n, ok, x] of L) { if (ok) good++; else bad++; console.log((ok ? '  ok   ' : '  FAIL ') + n + (ok && !A.v || x === undefined ? '' : '  → ' + JSON.stringify(x))); } };

function tools() {
  const G = XX.saga, P = S.player, T = window.WT = {}, W2 = XX.ch2World; T.J = o => JSON.parse(JSON.stringify(o));
  T.pin = () => { if (XX.state !== 'play') { try { if (XX.ui.talkOpen()) XX.ui.talkClose(); } catch (e) { /* */ } XX.setState('play'); } };
  T.step = (sec, f) => { for (let i = 0; i < Math.round(sec * 30); i++) { T.pin(); XX.player.hp = XX.player.hpMax; XX.debug.step(1, 1 / 30); if (f && f(i / 30) === false) return; } };
  T.go = p => { const q = typeof p === 'string' ? G.place(p) : p; XX.teleport(q.x, q.z, 0, q.y + .2); };
  // what a load does to the engine: another record with the same contents
  T.load = z => { W2.state.flags.saga = T.J(z || G.state); T.step(.7); return G.state; };
  T.saga = (m, o) => { const z = { v: 1, m, n: 0, done: {}, on: {}, fl: {}, bond: {} }; for (let i = 0; i < m && i < G.main.length; i++) z.done[G.main[i].id] = 1; return Object.assign(z, o); };
  T.main = () => { const q = G.main[G.state.m]; return q && G.state.on[q.id] ? q.id : null; };
  T.figs = () => XX.enemySys.figures.filter(f => f.sagaFig).length;
  T.node = k => G.nodes.find(n => n.key.endsWith(k)); T.talk = () => { const a = document.querySelector('#xh .talk, #xhTalk'); return a; };
  T.cap = f => { const L = [], t = XX.ui.talk; XX.ui.talk = d => { L.push(d); return true; }; try { f(); } finally { XX.ui.talk = t; } return L[L.length - 1]; };      // the dialog an action opens
  T.press = (d, re) => { const c = d && d.choices.find(c => re.test(c.label) && !c.disabled); if (!c) throw new Error('no choice ' + re + ' in ' + (d && d.choices.map(c => c.label))); return c.act(); };
  T.toasts = []; { const t = XX.ui.toast; XX.ui.toast = function (m) { T.toasts.push(String(m)); return t.apply(this, arguments); }; const b = XX.ui.banner; T.banners = []; XX.ui.banner = function (a, c) { T.banners.push(a + '|' + c); return b.apply(this, arguments); }; }
}
const { chromium } = require('playwright');
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
try {
  const page = await br.newPage({ viewport: { width: +(A.w || 640), height: +(A.h || 360) } });
  page.on('console', m => { if (m.type() === 'error' && !/unknown step kind nobody|saga\.ext\.broken/.test(m.text()) && !/Failed to load resource|fonts\.g|net::ERR_/.test(m.text())) errs.push('console: ' + m.text().slice(0, 700)); });
  page.on('pageerror', e => errs.push('pageerror: ' + String(e.stack || e).slice(0, 600)));
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') });
  const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f)) return; if (Date.now() - t > ms) throw new Error(m); await sleep(300); } };
  const enter = async (how) => {
    await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 150000 * PT, 'boot: loading screen stuck');
    await page.evaluate(h => { const b = document.querySelector('[data-a=' + h + ']'); if (b) b.click(); const k = document.querySelector('#xhNewG [data-a=skip]'); if (k) k.click(); }, how);
    await until(() => { try { if (XX.creator && XX.creator.isOpen && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 100000 * PT, 'did not reach play');
    await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000 * PT, 'no frame callback');
    await page.evaluate(() => { __PERF.armClock(); __PERF.seed(7); window.autoQuality = function () { }; if (AQ.lvl) aqApply(0); XX.setQuality('low'); XX.setState('play'); if (XX.intrude) XX.intrude.on = false; XX.enemySys.tune.spawner = false; XX.debug.step(20, 1 / 30); });
    await page.evaluate(tools);
  };
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 }); await enter('new'); await page.evaluate(() => { XX.debug.setLevel(90); WT.step(.5); }); log('in play');
  const part = async (n, f) => { if (!want(n)) return; try { report(n, await page.evaluate(`(async()=>{const T=WT,G=XX.saga,P=S.player,I=G._int,O=[],ok=(n,c,x)=>O.push([n,!!c,x]);await (${f})(T,G,P,ok,I);return O;})()`)); } catch (e) { report(n, [['part ran', false, String(e.message || e).slice(0, 500)]]); } };

  await part('number', (T, G, P, ok, I) => {
    ok('第二章 16 回、第三章 20 回', G.chapters[2].length === 16 && G.chapters[3].length === 20, [G.chapters[2].length, G.chapters[3].length]);
    ok('主線的順序與代號沒有變', G.main.every((q, i) => q.id === (i < 16 ? 'c2_' + (i + 1) : i < 36 ? 'c3_' + (i - 15) : 'c4_' + (i - 35))), G.main.map(q => q.id).join());
    ok("idxOf：'2.5' 4、'3.1' 16、'3.12' 27、'4.1' 36、'4.3' 38", ['2.5', '3.1', '3.12', '4.1', '4.3', ''].map(G.idxOf).join() === '4,16,27,36,38,0', ['2.5', '3.1', '3.12', '4.1', '4.3', ''].map(G.idxOf));
    const p = I.lvOf({ early: 1, lv: 0 }), cl = (v, a, b) => Math.min(b, Math.max(a, v)), b = []; for (let i = 0; i < 36; i++) { const w = cl(p + .2, 12 + i * .36, 21 + i * .75); if (Math.abs(I.lvOf(G.main[i]) - w) > 1e-6) b.push([i, I.lvOf(G.main[i]), w]); } ok('前三章的敵人強度照舊', !b.length, b);
    ok('第四章的強度在 25–60 之間、跟著玩家', I.lvOf(G.main[36]) === cl(p + .2, 25, 60), [p, I.lvOf(G.main[36])]);
    ok('跳回：第二章 1、第三章 1、第四章 1', G.debugJump(2, 1) === G.chapters[2][0].name && G.state.m === 0 && G.debugJump(3, 1) === G.chapters[3][0].name && G.state.m === 16 && G.debugJump(4, 1) === '明年花下' && G.state.m === 36);
    const t = []; for (const [c, n] of [[2, 3], [3, 7], [4, 2]]) { G.debugJump(c, n); t.push(G.quest().title); } ok('任務列的章名', /^第二章 第3回・/.test(t[0]) && /^第三章 第7回・/.test(t[1]) && /^第四章 第2回・/.test(t[2]), t);
    let done = 0; const f = () => done++; XX.on('ch2Done', f); G.debugJump(2, 16); const c = 'c2_16'; while (G.state.on[c]) G.advance(c); const a = done; G.debugJump(3, 20); while (G.state.on.c3_20) G.advance('c3_20'); ok('第二章做完發一次 ch2Done，第三章做完不再發', a === 1 && done === 1, [a, done]); ok('第三章做完自然接 4.1', T.main() === 'c4_1');
  });

  await part('old', (T, G, P, ok, I) => {
    const go = z => { T.banners.length = 0; T.load(z); const r = T.J(G.state); T.step(6); return { r, m: T.main(), b: T.banners.slice() }; };
    let o = go(T.saga(20, { on: { c3_5: { s: 1, k: 0, v: [], rev: 1 } } })); ok('第三章沒做完：不動', o.r.m === 20 && o.r.on.c3_5.s === 1 && !o.r.on.c4_1 && !o.r.fl.ember0 && o.r.cv === 1, o.r);
    o = go(T.saga(36)); ok('第三章做完、〈餘燼〉沒接：自動給 4.1，記下 ember0，報一次橫幅', o.m === 'c4_1' && o.r.fl.ember0 === 1 && !o.r.fl.weiL && o.b.some(b => /第四章 第1回/.test(b)), [o.m, o.r.fl, o.b]);
    { const L = Object.keys(o.r.done).length; ok('做過的一回都沒有少', L === 36, L); } const cv = T.J(G.state); cv.fl.ember0 = 0; T.load(cv); ok('補過一次就不再補', !G.state.fl.ember0 && T.main() === 'c4_1');
    { T.banners.length = 0; T.load(); T.step(6); ok('再載入不會又報一次', !T.banners.length, T.banners); }
    o = go(T.saga(36, { on: { p_e2: { s: 1, k: 0, v: [], rev: 1 } }, track: 'p_e2' })); o.r.done.p_e1 = 1; ok('〈餘燼〉一半：兩條並行，追蹤的還是原來那條', o.m === 'c4_1' && G.state.on.p_e2 && G.state.track === 'p_e2', G.state);
    { const z = T.saga(36, { fl: { yin: 2 } }); for (let i = 1; i < 6; i++) z.done['p_e' + i] = 1; o = go(z); ok('〈餘燼〉做完：weiL，4.1 照樣給', o.m === 'c4_1' && o.r.fl.weiL === 1 && o.r.fl.yin === 2, o.r.fl); }
    o = go(T.saga(40, { cv: 1 })); ok('4.4 做完：自動接上 4.5', o.m === 'c4_5' && o.b.some(b => /第5回/.test(b)), [o.m, o.b]); const N = G.main.length; o = go(T.saga(N, { cv: 1 })); ok('全部做完：停在章末，不多給', o.m === null && G.state.m === N && !Object.keys(G.state.on).length, G.state);
    o = go(T.saga(-1)); ok('還沒下山：不動', o.r.m === -1 && o.m === null);
    // the next batch adds a round at the end
    const q = G.dsl.chapter(4, '卷二', '下一批', { steps: [G.dsl.P('plaza', '走')] }); o = go(T.saga(N, { cv: 1 })); ok('下一批多了一回：上次做到最後的人自動接上', o.m === 'c4_' + (N - 35) && o.b.some(b => b.includes('第' + (N - 35) + '回')), [o.m, o.b]); G.main.pop(); G.chapters[4].pop(); delete G.quests[q.id];
    ok('新造的記錄一出生就有 cv', (() => { XX.ch2World.state.flags.saga = undefined; return G.state.cv === 1; })());
  });

  await part('chain', async (T, G, P, ok, I) => {
    const bad = [], line = [], mark = []; let n = 0, f0 = -1; T.load(T.saga(36)); T.go('plaza'); T.step(.6);
    for (let g = 0; g < 80 && /^c4_[1-4]$/.test(T.main() || ''); g++) {      // 4.5 以後在 test-siege.mjs
      const id = T.main(), s = G.state.on[id].s, st = G.step(id), at = id + ':' + s + ':' + (st.ext || st.k), chk = why => { if (T.main() !== id || G.state.on[id].s !== s) bad.push([at, why, T.main(), G.state.on[id] && G.state.on[id].s]); }; n++;
      const L = G.line(id); if (!L || /undefined|NaN|\{T/.test(L)) line.push([at, L]); const t = G.target(id); if (!t.t && st.ext !== 'nail' && !t.hint || t.t && !isFinite(t.t.x + t.t.z)) mark.push([at, t]);
      T.go({ x: -60, z: -10, y: XX.groundY(-60, -10, 400) }); T.step(.6); chk('站一會兒'); T.load(); chk('重新載入');
      XX.setState('title'); XX.debug.step(3, 1 / 30); XX.setState('play'); T.step(.6); chk('回標題再進來'); XX.emit('playerDead'); T.step(.3); XX.emit('respawn'); T.step(.6); chk('倒下');
      if (st.k === 'ext' && !I.ext[id]) bad.push([at, '步驟沒有再開始']); if (!G.nodes.some(k => k.key.includes(id) || st.npc && k.key === 'p:' + st.npc) && st.k !== 'go' && !G.folk[st.npc]) bad.push([at, '沒有東西可以按']);
      const r = G.debugStep(id); if (!r) bad.push([at, 'debugStep']); T.step(.6); if (T.main() === id && G.state.on[id].s === s) { bad.push([at, '走不過去']); break; }
    }
    ok('4.1–4.4 每一步：載入、回標題、倒下都留在原地，做完往下走（' + n + ' 步）', n > 14 && !bad.length, bad); ok('每一步任務列都有字', !line.length, line); ok('每一步都有地方可去', !mark.length, mark);
    ok('四回都記成做完，旗標有了', ['c4_1', 'c4_2', 'c4_3', 'c4_4'].every(k => G.state.done[k]) && G.state.fl.spy === 1 && G.state.fl.sit, G.state.fl); T.load(T.saga(G.main.length, { cv: 1 })); T.step(1);
    const q = Object.assign({}, G.quest()); ok('章末：說後面還有，沒有箭頭', /第四章《千梯問道》・未完待續/.test(q.title) && /之後/.test(q.text) && !q.target && q.stage === 'saga_end', q); ok('地圖上沒有留下主線的記號', !G.nodes.some(k => /c4_/.test(k.key)) && !Object.keys(I.marks()).some(k => /@/.test(k) && I.marks()[k].g === '？'), Object.keys(I.marks()));
    G.open('main'); const h = document.querySelector('#xxSaga main').innerText; G.close(); ok('任務錄：第四章已歷十三回、未完待續、前兩章照舊', /第四章・已歷 13 回/.test(h) && /未完待續/.test(h) && /第三章・已歷 20\/20 回/.test(h) && /第二章・已歷 16\/16 回/.test(h), h.slice(0, 300));
  });

  await part('ext', async (T, G, P, ok, I) => {
    const st = () => G.step(T.main()), id = () => T.main();
    // nail: search by sound, then the three holds (99-sw-wei-3-nail.js); real presses are in tools/play-wei.mjs
    const N = XX.weiNail, hold = (s, on) => { N.state.key = on !== false; for (let i = 0; i < s * 30; i++) N.run(1 / 30); N.state.key = false; }, wait = ms => new Promise(r => setTimeout(r, ms));
    G.debugJump(4, 3); while (st().k !== 'ext') G.debugStep(); T.go('coldpool'); T.step(.7); ok('釘：遠的時候指路', !!G.target(id()).t); T.go('spiritpool'); T.step(.7); ok('釘：到了就不指，改說聽得見', !G.target(id()).t && /聲音|石板/.test(G.line(id())), G.line(id()));
    let k = T.node(':n'); T.go(k); T.step(.7); k = T.node(':n'); { const c = XX.playerFx.currentInteractable(); ok('釘：站在旁邊，提示就是它', c && c === k.o, c && c.id); } k.act(); await wait(120); ok('釘：手伸進去，算忙', N.state.on && !!G.run && G.run.k === 'ext' && XX.state === 'menu'); hold(.3); hold(1); ok('釘：按著會動', N.state.v[0] > .4); hold(3, false); ok('釘：放手就沉回去', N.state.v[0] === 0 && !(G.state.on[id()].k | 0)); N.back(); T.step(.4); ok('釘：可以先鬆手離開', !N.state.on && XX.state === 'play' && st().k === 'ext');
    T.go(k); T.step(.7); T.node(':n').act(); await wait(120); hold(2); ok('釘：第一下過了', G.state.on[id()].k === 1); T.load(); T.step(.7); ok('釘：載入時收起來', !N.state.on); T.node(':n').act(); await wait(120); ok('釘：載入後從第二下接著', N.state.i === 1 && /往左轉/.test(document.querySelector('#weiNail .tt').textContent), N.state.i); hold(3); hold(.6, false); hold(2.4); ok('釘：第三下拔出來', N.state.out > 0, [N.state.i, N.state.v]); hold(1, false); N.back(); T.step(.7); ok('釘：收好就往下走', st().k === 'talk' && !N.state.on);
    // clue
    const B = XX.weiBook, bk = document.querySelector.bind(document), read = async f => { T.pin(); f(); await wait(110); const on = B.on; B.close(); T.step(.5); return on; }, W = XX.weiSite;
    G.debugJump(4, 4); G.wei().clue.id = ''; G.state.fl.spy = 0; T.go('plaza'); T.step(.7); const o = st().o, C = () => G.wei().clue; ok('案卷：九處，一處都還沒看', C().seen.length === 0 && /還有 9 處/.test(G.line(id())), G.line(id()));
    ok('案卷：原來就站在山上的人，問話加在他自己的對話裡', !T.node(':cG') && I.marks()['鐵無鋒'] && !!G.folk['鐵無鋒'], Object.keys(I.marks())); { let d = null; await read(() => { d = T.cap(() => G.talkTo('鐵無鋒')); const c = d && d.choices.find(c => /？/.test(c.label)); if (c) c.act(); }); ok('案卷：問了鐵無鋒就記下來', C().seen.includes('G'), [d && d.text, C()]); }
    for (const c of ['B', 'D', 'E']) { T.step(.6); const on = await read(() => T.node(':c' + c).act()); ok('山上看得到 ' + c + '，紙攤在眼前', on && C().seen.includes(c)); }
    const inside = async f => { for (let i = 0; i < 14; i++) { T.step(.3); await wait(60); if (XX.interior.active && !XX.interior.busy) break; } T.step(.6); await f(); XX.interior.drop(true); T.go('plaza'); T.step(.7); };
    ok('在外面，屋裡的證物指到門', !!T.node('door:wei-office') && !!T.node('door:wei-library') && !T.node(':cA')); T.node('door:wei-office').act(); await inside(async () => { for (const c of ['A', 'C']) { await read(() => T.node(':c' + c).act()); ok('庶務院裡看得到 ' + c, C().seen.includes(c)); } const p = XX.interior.room.people.find(p => p.name === '孫執事'), d = p && p.talk(); ok('孫執事站在自己屋裡，問得到話', d && d.choices.some(c => /鑰匙/.test(c.label))); });
    T.node('door:wei-library').act(); await inside(async () => { await read(() => T.node(':cF').act()); ok('外樓看得到 F', C().seen.includes('F')); });
    { let d = B.talk('丁松'); await read(() => T.press(d, /新劍/)); ok('問得到丁松的新劍', C().seen.includes('H')); d = T.press(B.talk('丁松'), /問西渠/); while (d && !C().heard.includes('丁松')) d = d.choices[0].act(); ok('口供記在案卷裡', C().heard.includes('丁松')); } T.load(); ok('案卷：看過的載入後還在', C().seen.length === 8 && C().heard.length === 1, C());
    // tail: too close, too far, right
    const go = async () => { T.go('w:33,4'); T.step(.6); const h0 = S.tod; T.press(B.talk('何嬸'), /跟在/); for (let i = 0; i < 60 && !G.tail.on; i++) { T.step(.2); await wait(15); } return h0; }; const held0 = XX.day.held, h0 = await go(); ok('跟蹤：天黑了，有人在前面走', !!G.run && !!G.run.fig && XX.day.isNight() && G.tail.on.L.length > 4, [!!G.run, S.tod]); T.step(9, () => { const f = G.tail.on && G.tail.on.fig; if (!f) return false; P.x = f.x + 1.5; P.z = f.z; }); ok('跟蹤：太近會被發現，可以重來', !G.tail.on && T.toasts.some(t => /停下來/.test(t))); await wait(1300); T.step(.6); ok('跟蹤：沒跟成，天色還回去', Math.abs(S.tod - h0) < 1 && !B.night.snap, [S.tod, h0]); await go(); T.go('coldpool'); T.step(8); ok('跟蹤：跟丟了可以重來', !G.tail.on && T.toasts.some(t => /不見了/.test(t))); await wait(1300); await go(); T.load(); ok('跟蹤：中途載入，人收走、從頭來', !G.tail.on && !G.run && !B.night.snap);
    await go(); const N0 = T.figs(); T.step(120, () => { const f = G.tail.on && G.tail.on.fig; if (!f) return false; P.x = f.x; P.z = f.z - 8; P.y = XX.groundY(P.x, P.z, f.y + 3); }); await wait(120); ok('跟蹤：跟到底就看見了，走的是走得到的路', C().seen.includes('I') && C().seen.length === 9 && Math.hypot(P.x - 24, P.z - 30) < 6, [C().seen, P.x, P.z]); B.close(); await wait(120); T.step(7); ok('看完天色還回去，人收走', !B.night.snap && !B.night.scene && XX.day.held === held0 && T.figs() <= N0, [XX.day.held, held0, B.night.snap, B.night.scene && B.night.scene.t, T.figs(), N0, B.on, G.nodes.map(n => n.key)]);
    // accuse: wrong with an innocent, apology, wrong again, hint, lying papers, right
    T.go(W.doors['wei-secret']); T.step(.7); ok('放好以前，密室的門不當目標', T.node('door:wei-secret') && !(G.target(id()) || {}).t && /翻開案卷/.test(G.line(id())), [G.line(id()), G.target(id()), G.nodes.map(n => n.key)]); const judge = () => B.judge(id(), st()); let d = judge(); ok('交案卷：沒放好就不判', /再拿來/.test(d.text) && C().bad === 0, d.text);
    const put = p => { C().put = p; G.save(); }, R = { 孫執事: ['B', 'C'], 錢副執事: ['D', 'E'], 吳執事: ['F', 'G'] };
    { T.pin(); B.open(); const cv = k => bk(`#weiBook .cv[data-k="${k}"]`).click(), pw = w => bk(`#weiBook .pw[data-k="${w}"]`).click(); cv('B'); pw('孫執事'); cv('C'); pw('孫執事'); cv('D'); pw('錢副執事'); ok('案卷：選證據再選人', JSON.stringify(C().put) === JSON.stringify({ 孫執事: ['B', 'C'], 錢副執事: ['D'] }), C().put); cv('A'); pw('孫執事'); ok('案卷：一個人只放兩件，說得出原因', C().put.孫執事.length === 2 && /已經有兩件/.test(bk('#weiBook .dt p').textContent)); bk('#weiBook [data-a=cmp]').click(); cv('B'); ok('案卷：兩件放在一起', /墨點/.test(bk('#weiBook .vb').textContent) && bk('#weiBook .vb').querySelectorAll('svg').length === 2 && C().cmp.length === 1); bk('#weiBook [data-a=unview]').click(); B.back(); cv('D'); bk('#weiBook [data-a=off]').click(); ok('案卷：可以拿下來', !C().put.錢副執事); B.close(); ok('案卷：關上就回到山上', XX.state === 'play' && !B.on); }
    put({ 周執事: ['A', 'B'], 錢副執事: ['D', 'E'], 吳執事: ['F', 'G'] }); T.step(.6); ok('放好以後，指到密室的門', !!G.target(id()).t); d = T.press(judge(), /是/); ok('指錯人：只問一件', /看清楚了嗎/.test(d.text) && /墨點/.test(d.text) && C().bad === 1 && C().sorry === '周執事', d.text); T.step(.7); ok('指錯人：那個人在庶務院外等', !!T.node(':sorry') && /周執事/.test(G.line(id())), [G.line(id()), XX.state, G.nodes.map(n => n.key)]); d = judge(); ok('還沒道歉不能再交', /說一聲/.test(d.text)); T.load(); ok('載入後還是要道歉', C().sorry === '周執事');
    d = T.cap(() => T.node(':sorry').act()); while (!d.choices.some(c => /對不起/.test(c.label))) d = d.choices[0].act(); T.press(d, /對不起/); T.step(.7); ok('道過歉就好了', !C().sorry && !T.node(':sorry') && G.state.fl['wrong_周執事'] === 1);
    put({ 孫執事: ['B', 'E'], 錢副執事: ['D', 'C'], 吳執事: ['F', 'G'] }); d = T.press(judge(), /是/); ok('人對了、證據放錯也不算；第二次有一句提示', /看清楚了嗎/.test(d.text) && C().bad === 2 && !C().sorry && /哪一張紙/.test(d.choices[0].act().text)); d = T.press(judge(), /是/); T.pin(); B.open(); ok('第三次：說謊的紙標出來', C().bad === 3 && document.querySelectorAll('#weiBook .lie').length === 3); B.close();
    put(R); d = T.press(judge(), /是/); while (d && d.choices) d = d.choices[0].act(); T.step(.6); ok('放對：往下走，旗標記成看過提示（3）', st().ext === 'room' && G.state.fl.spy === 3, G.state.fl);
    // a kind nobody registered, a kind that throws
    const D_ = G.dsl, q = D_.side('t_wei', '試', '試', null, '周執事', '試', [D_.Z('nobody', 'plaza', '沒有人登記'), D_.Z('broken', 'plaza', '一直出錯')], {}, { early: 1 }); const e0 = XX.errors ? XX.errors.length : 0; G.kind('broken', { nodes() { throw new Error('test'); }, tick() { throw new Error('test'); } }); G.state.on.t_wei = G.fresh(q); T.step(.7); ok('沒有登記的步驟：看過就能往下走', !!T.node('t_wei:lost')); T.node('t_wei:lost').act(); T.step(1.5); ok('一直出錯的步驟：也走得過去', !!T.node('t_wei:lost') && G.state.on.t_wei.s === 1); T.node('t_wei:lost').act(); T.step(.6); ok('做完了', G.state.done.t_wei === 1); delete G.state.done.t_wei; G.sides.pop(); delete G.quests.t_wei; if (XX.errors) XX.errors.length = e0;
    // stop() is told why
    const why = []; G.kind('why', { start: () => why.push('start'), stop: w => why.push(w), nodes: () => [] }); const q2 = D_.side('t_why', '試', '試', null, '周執事', '試', [D_.Z('why', 'plaza', '一'), D_.Z('why', 'plaza', '二')], {}, { early: 1 }); G.state.on.t_why = G.fresh(q2); T.step(.6); G.advance('t_why'); T.step(.6); XX.emit('playerDead'); T.step(.6); G.abandon('t_why'); ok('stop 的原因：done、dead、leave', why.join() === 'start,done,start,dead,start,leave', why); G.sides.pop(); delete G.quests.t_why;
  });

  await part('fight', (T, G, P, ok, I) => {
    const D_ = G.dsl, L = I.padOf('L5'), L10 = I.padOf('L10'); ok('讀得到天梯的台', L && L.hw > 4 && Math.abs(L.y - 79) < 1.5 && L10 && Math.abs(L10.y - 150) < 2, [L, L10]); { const e = { x: L.x + 40, z: L.z }; I.padClamp(L, e); const u = e.x - L.x, v = e.z - L.z; ok('夾回台裡', Math.abs(u * L.ux + v * L.uz) <= L.hl && Math.abs(u * L.uz - v * L.ux) <= L.hw, e); }
    G.places.t_pad = { n: '台', w: [L.x, L.z] }; const pts = [[L.x - 2, L.z - 1], [L.x + 2, L.z + 1], [L.x, L.z + 2]], q = D_.side('t_f', '台', '台', null, '周執事', '試', [Object.assign(D_.W('t_pad', 1, 7, '守住'), { pts, pad: 'L5', keep: 3 })], {}, { early: 1 }); G.state.on.t_f = G.fresh(q); XX.teleport(L.x - 3, L.z, 0, L.y + .3); T.step(.6); I.startFight('t_f'); const F = G.fight; ok('一次只來三個，其餘等著', F && F.foes.length === 3 && F.left === 4, F && [F.foes.length, F.left]);
    let far = 0, most = 0, off = 0; T.step(4, () => { if (!G.fight) return false; const A = F.foes.filter(e => e.alive); most = Math.max(most, A.length); for (const e of A) { const c = { x: e.x, z: e.z }; far = Math.max(far, I.padClamp(L, c)); if (Math.abs(e.y - L.y) > 1.5) off++; } }); ok('都站在台上', far < .6 && !off, [far, off]);
    const e = F.foes.find(e => e.alive), pad = F.pad; F.pad = { x: e.x + 7, z: e.z, y: L.y, r: 2 }; T.step(.05); F.pad = pad; ok('在台外（這裡把台挪開來試）算滾下去', F.rolled >= 1 && !e.alive, F.rolled); for (let i = 0; i < 12 && G.fight; i++) { G.debugWin(); T.step(1, () => { most = Math.max(most, F.foes.filter(e => e.alive).length); }); } ok('補滿七個、場上不超過三個，打完過關', !G.fight && G.state.done.t_f === 1 && F.foes.length === 7 && most <= 3, [F.foes.length, most]);
    delete G.state.done.t_f; G.sides.pop(); delete G.quests.t_f; let b = 0; for (let i = 0; i < 200; i++) { const p = I.spawnAt(G.place('plaza'), 9, 15); if (XX.solid.blocked(p.x, p.z, XX.groundY(p.x, p.z, 153) + .05, .4)) b++; } ok('生怪不生在牆裡', b < 4, b);
  });

  await part('ember', (T, G, P, ok, I) => {
    const q = G.quests.p_e1, f = z => q.when(z.fl, z), base = (o, d) => { const z = T.saga(36, o); Object.assign(z.done, d); return z; };
    ok('這一批：做完第三章就看得到〈餘燼〉', G.CH4_FULL === false && f(base()) && !f(T.saga(20)), [G.CH4_FULL, f(base())]); T.load(T.saga(36)); ok('可接的清單裡真的有', G.available().some(k => k.id === 'p_e1'), G.available().map(k => k.id).filter(k => /^p_e/.test(k)));
    G.CH4_FULL = true; ok('第五批之後：新檔要等 4.22', !f(base()) && f(base({}, { c4_22: 1 })) && !f(base({ m: 41 }))); ok('第五批之後：舊檔、接過的人照樣', f(base({ fl: { ember0: 1 } })) && f(base({}, { p_e1: 1 }))); G.CH4_FULL = false;
  });

  await part('words', (T, G, P, ok) => {
    const L = [], add = v => { if (typeof v === 'string') L.push(v); else if (typeof v === 'function') { try { add(v({}, G.state)); } catch (e) { /* needs the game */ } } else if (Array.isArray(v)) v.forEach(add); else if (v && typeof v === 'object') Object.values(v).forEach(add); };
    for (const q of G.chapters[4]) add([q.name, q.vol, q.sum, q.intro, q.steps]); const hit = re => L.filter(s => re.test(s)); ok('第四章讀得到字', L.length > 100, L.length);
    ok('沒有不能說的名字', !hit(/雲墟|太上|天魔神教|逆天而行/).length, hit(/雲墟|太上|天魔神教|逆天而行/)); ok('沒有遊戲話、沒有表情符號', !hit(/觸發|副本|玩家|BOSS|任務|天花板|[\u{1F300}-\u{1FAFF}]/iu).length, hit(/觸發|副本|玩家|BOSS|任務|天花板/i)); ok('沒有叫主角的本名、沒有寫死的童伴', !hit(/漣月|陸景川|景川/).length, hit(/漣月|陸景川|景川/));
    const R = L.map(s => XX.hero.fmt(G.t(s))).filter(s => /[{}]/.test(s)); ok('記號都換得掉', !R.length, R); ok('趙小安的那幾句沒有情愛的字', !hit(/牽手|吻|道侶|喜歡你/).length);
    // every kind of hero: the words change, nothing is left over, a child gets the friend's evening
    const H = XX.hero, st = G.chapters[4][0].steps.find(s => s.ext === 'sit').o, bs = XX.bond.state, c0 = bs.choice, keep = H.get() ? T.J(H.get()) : null, bad = [], love = {}, Rm = /肩膀|挨著|外衣分|心意|牽手|擁|吻|道侶/; for (const [form, addr] of [[null, 'f'], ['mYouth', 'm'], ['fYouth', 'f'], ['mAdult', 'm'], ['fAdult', 'f'], ['mChild', 'm'], ['fChild', 'f']]) {
      H.reset(); H.commit({ v: 1, made: 'creator', look: form ? { form } : null, rpg: { sur: '沈', given: '月', addr }, granted: 1 }); const all = L.map(s => XX.hero.fmt(G.t(s))); if (all.some(s => /[{}]|undefined/.test(s))) bad.push([form, all.filter(s => /[{}]|undefined/.test(s))]);
      for (const ch of ['yes', null]) { bs.choice = ch; const t = st.say(G.t('{T}'), { sit: 'T' }).map(G.t).join(''); love[(form || '漣月') + (ch || '')] = Rm.test(t); if (/[{}]/.test(t)) bad.push([form, t]); } for (const w of ['林岫', '方遠']) if (st.say(w, { sit: w }).length < 5 || Rm.test(st.say(w, { sit: w }).join(''))) bad.push([form, w]); }
    bs.choice = c0; H.reset(); if (keep) H.commit(keep); ok('漣月、男、女、男孩、女孩：字都換得掉', !bad.length, bad); ok('兩個人在一起的那一版：只有大人、而且答應過的才有；孩子永遠是朋友', love['漣月yes'] && love.mYouthyes && love.fAdultyes && !love['漣月'] && !love.mYouth && !love.mChildyes && !love.fChildyes, love);
  });

  if (A.shots) {
    await page.setViewportSize({ width: 960, height: 540 }); await page.evaluate(async () => { const T = WT, G = XX.saga; G.debugJump(4, 4); G.wei().clue.id = ''; T.go('plaza'); T.step(1); const c = G.wei().clue; c.seen = 'ABCDEFGHI'.split(''); c.put = { 孫執事: ['B', 'C'], 錢副執事: ['D'] }; T.step(.7); for (let i = 0; i < 3; i++) __PERF.frame(16); });
    await page.screenshot({ path: path.join(out, 'hud.png') }); await page.evaluate(() => { XX.weiBook.open(); for (let i = 0; i < 3; i++) __PERF.frame(16); }); await sleep(2500); await page.screenshot({ path: path.join(out, 'book.png') });
    await page.setViewportSize({ width: 390, height: 780 }); await sleep(600); await page.screenshot({ path: path.join(out, 'book-phone.png') }); await page.setViewportSize({ width: 960, height: 540 });
    await page.evaluate(() => { WT.pin(); const G = XX.saga; WT.load(WT.saga(40, { cv: 1 })); G.open('main'); }); await sleep(400); await page.screenshot({ path: path.join(out, 'log-end.png') }); await page.evaluate(() => XX.saga.close()); log('pictures in ' + out);
  }

  if (want('reload')) {      // the page itself: a save of the old version, then the middle of the nail and of the case book
    const re = async (f) => { await page.evaluate(`(()=>{const T=WT,G=XX.saga;(${f})(T,G);XX.ch2World.save();XX.save.set('pos',{x:0,z:-16,yaw:0,cy:0});XX.save.flush();XX.save.frozen=true;})()`); await page.reload({ waitUntil: 'load', timeout: 0 }); await enter('cont'); };
    const get = f => page.evaluate(`(()=>{const T=WT,G=XX.saga;return (${f})(T,G);})()`), L = [];
    await re((T, G) => { XX.ch2World.state.flags.saga = T.saga(36); delete XX.ch2World.state.flags.wei; }); { const r = await get((T, G) => { T.step(1); return { m: T.main(), fl: G.state.fl, cv: G.state.cv, e: G.available().some(q => q.id === 'p_e1'), n: Object.keys(G.state.done).length }; }); L.push(['舊檔真的重開一次：4.1 有了，〈餘燼〉還在', r.m === 'c4_1' && r.fl.ember0 === 1 && r.cv === 1 && r.e && r.n === 36, r]); } log('reloaded once');
    await re((T, G) => { G.debugJump(4, 3); while (G.step('c4_3').k !== 'ext') G.debugStep(); G.state.on.c4_3.k = 2; }); { const r = await get((T, G) => { T.go('spiritpool'); T.step(1); return [G.state.on.c4_3, T.node(':n') && T.node(':n').o.label()]; }); L.push(['釘拔到一半重開：接著拔', r[0] && r[0].k === 2 && /再伸手/.test(r[1]), r]); } log('reloaded twice');
    await re((T, G) => { G.debugJump(4, 4); const c = G.wei().clue; c.id = 'spy'; c.seen = ['A', 'B']; c.put = { 孫執事: ['B'] }; c.bad = 1; c.sorry = '丁松'; }); { const r = await get((T, G) => { T.step(1); const c = G.wei().clue; return { s: c.seen.length, p: c.put, b: c.bad, y: c.sorry, n: !!T.node(':sorry'), l: G.line('c4_4') }; }); L.push(['案卷查到一半重開：看過的、放好的、欠的道歉都在', r.s === 2 && r.p.孫執事[0] === 'B' && r.b === 1 && r.y === '丁松' && r.n, r]); }
    report('reload', L);
  }
  const e2 = await page.evaluate(() => (XX.errors || []).slice(-12).map(e => String(e.where || e.w || '') + ' ' + String(e.msg || e.message || (e.err && e.err.message) || JSON.stringify(e)).slice(0, 200))); report('errors', [['沒有錯誤記錄', !e2.length, e2]]);
} catch (e) { bad++; console.log('  FAIL ' + (e.stack || e)); } finally { await br.close().catch(() => {}); free(); if (tmp) try { fs.unlinkSync(tmp); } catch (e) { /* */ } }
if (errs.length) { bad++; console.log('page errors:\n' + [...new Set(errs)].slice(0, 12).join('\n')); }
log(`${good} ok, ${bad} failed`); process.exit(bad ? 1 : 0);
