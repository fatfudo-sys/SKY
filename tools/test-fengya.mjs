#!/usr/bin/env node
// Automatic test of the three side stories on the mountain and of the great fish (src/xx/99-saga-5b-1-place.js, -2-fish.js, -3-tales.js; docs/modules/fengya.md).
//   node tools/test-fengya.mjs [--file built.html] [--out DIR] [--only open,walk,door,fish,win,bodies,words,after,cost] [--v]      exit 1 when a check fails
// Every step is done the way a player does it: walk there, press the prompt that is really offered, wait. The clock is virtual. LOOK_PATIENCE=6 for a busy machine.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), PT = +(process.env.LOOK_PATIENCE || 1);
const A = {}; { const v = process.argv.slice(2); for (let i = 0; i < v.length; i++) { const k = v[i].replace(/^--/, ''); if (k === 'shots' || k === 'v') A[k] = true; else A[k] = v[++i]; } }
const out = path.resolve(A.out || path.join(os.tmpdir(), 'sky-fengya')); fs.mkdirSync(out, { recursive: true });
const only = A.only ? A.only.split(',') : null, want = p => !only || only.includes(p), sleep = ms => new Promise(r => setTimeout(r, ms));
let file = A.file ? path.resolve(A.file) : null, tmp = null;
if (!file) { tmp = file = path.join(os.tmpdir(), `sky-fengya-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
const SL = path.join(os.tmpdir(), 'sky-look-slots'); fs.mkdirSync(SL, { recursive: true }); let slot = null;
const alive = p => { try { process.kill(p, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
while (!slot) { for (let i = 0; i < 2 && !slot; i++) { const f = path.join(SL, 's' + i); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; } catch (e) { try { const p = +fs.readFileSync(f, 'utf8'); if (p && !alive(p)) fs.unlinkSync(f); } catch (er) { /* */ } } } if (!slot) await sleep(1500); }
const free = () => { try { if (slot) fs.unlinkSync(slot); } catch (e) { /* */ } slot = null; }; process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); });
let bad = 0, good = 0; const t0 = Date.now(), errs = [], log = s => console.log(`[fengya ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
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

  await page.evaluate(() => {
    const T = WT, G = XX.saga, P = S.player;
    // a world boss that wakes in the back hills puts every prompt on hold (79-fight.js): keep it asleep, it is not what is tested here
    XX.worldBoss.despawn(); XX.worldBoss.tune.first = XX.worldBoss.tune.gapMin = XX.worldBoss.tune.gapMax = 1e7; XX.worldBoss.spawn = () => null; const wb = () => { if (XX.worldBoss.boss()) XX.worldBoss.despawn(); }; XX.reg('tick', wb, 'test:noBoss');
    T.at = (id, s, k) => { const z = T.saga(k || 30); z.on[id] = { s, k: 0, v: [], rev: 1 }; z.track = id; T.load(z); T.step(.7); };
    T.prompt = () => XX.playerFx.currentInteractable();
    T.sit = (x, z, y) => { P.vx = P.vz = P.vy = 0; XX.teleport(x, z, 0, y == null ? XX.groundY(x, z, 400) + .1 : y); T.step(.7); };
    // read a dialog to the end, always the choice `pick` (or the last page's first); every text that is shown is kept
    T.seen = []; T.talkAll = (d, pick) => { for (let i = 0; d && d.choices && i < 30; i++) { T.seen.push(d.text, ...d.choices.map(c => c.label)); const L = d.choices.filter(c => !c.disabled), c = pick && L.find(c => pick.test(c.label)) || L[0]; d = c.act ? c.act() : null; if (d === true) break; } };
    T.press1 = pick => { let got = null; const t = XX.ui.talk; XX.ui.talk = d => { got = d; return true; }; try { XX.press('interact'); T.step(.2); } finally { XX.ui.talk = t; } if (got) T.talkAll(got, pick); return got; };
    T.quiet = f => { const t = XX.ui.talk; let got = null; XX.ui.talk = d => { got = d; return true; }; try { f(); } finally { XX.ui.talk = t; } return got; };
    T.cur = id => (G.state.on[id] ? G.state.on[id].s : G.state.done[id] ? 'done' : null);
    // one step of a story, by its own prompt. Returns '' or what went wrong
    T.play = (id, o) => {
      o = o || {}; const s0 = T.cur(id), st = G.step(id), moved = () => T.cur(id) !== s0, F = XX.fengya; const go = n => T.sit(n.x + (n.npc ? 1.4 : .3), n.z + .2, n.y + .3), mine = () => G.nodes.filter(n => n.key.includes(id) && n.glow !== 2 || st.npc && (n.key === 'p:' + st.npc || n.npc === st.npc.split('@')[0]));
      T.step(.7); if (st.k === 'talk') { const w = G.who(st.npc), p = w.pos; if (!p) return 'nobody: ' + st.npc; const n = mine().find(n => n.npc); T.sit(p.x + 1.3, p.z + .4, p.y + .3); const c = T.prompt(); if (n && (!c || !/交談|\S/.test(typeof c.label === 'function' ? c.label() : c.label))) return ['no prompt at ' + st.npc, n && [n.x, n.y, n.z, n.o.r, !!n.fig], [P.x, P.y, P.z], P.vy, XX.state, XX.player.dead]; const d = T.quiet(() => { if (n) XX.press('interact'); else G.talkTo(st.npc.split('@')[0]); T.step(.2); }) || T.quiet(() => G.talkTo(st.npc.split('@')[0])); if (!d) return 'no talk: ' + st.npc; let e = d; const q = e.choices.find(c => /^？/.test(c.label)); if (q) e = q.act(); T.talkAll(e, o.pick); return moved() ? '' : 'talk did not end: ' + st.npc; }
      for (let g = 0; g < 14 && !moved(); g++) {
        if (st.ext === 'b5_door' && (G.state.on[id].k | 0) >= 1) { const p = F.at(0, 0, 3.6); T.sit(p.x, p.z, p.y + .2); const d = T.quiet(() => T.step(11, () => !moved() && (G.state.on[id].k | 0) < 2)); if (!d) return 'no voice'; T.talkAll(d, o.pick); continue; }
        if (st.ext === 'b5_fish' && (G.state.on[id].k | 0) >= 1) { T.step(75, () => !moved()); return moved() ? '' : 'the fish did not finish'; }
        if (st.ext === 'b5_scent' && (G.state.on[id].k | 0) < st.o.path.length) { const p = G.place(st.o.path[G.state.on[id].k | 0]); T.sit(p.x, p.z, p.y + .3); T.step(.3); continue; }
        if (st.k === 'go') { const p = G.place(st.at); T.sit(p.x, p.z, p.y + .3); continue; }
        if (st.ext === 'b5_book') { const w = G.who(st.o.npc).pos; T.sit(w.x + 1.2, w.z + .4, w.y + .3); let d = T.quiet(() => G.talkTo('周執事')); const q = d.choices.find(c => /名冊/.test(c.label)); if (!q) return 'no book: ' + d.choices.map(c => c.label); d = q.act(); for (let i = 0; i < 3; i++) { T.seen.push(d.text); d = d.choices.find(c => /下一頁/.test(c.label)).act(); } T.talkAll(d, /就是這一頁|不是您/); return moved() ? '' : 'book'; }
        if (st.ext === 'b5_gap') { const n = T.node(id + ':g'); T.sit(n.x, n.z, n.y + .2); T.step(6, () => !/^伸手/.test(T.node(id + ':g').o.label())); const k = G.state.on[id].k | 0; XX.press('interact'); T.step(.2); if (!moved() && (G.state.on[id].k | 0) !== k + 1) return 'gap ' + k; continue; }
        if (st.ext === 'b5_tea') { const n = T.node(id + ':t'); T.sit(n.x, n.z, n.y + .2); XX.press('interact'); T.step(.2); for (let r = 0; r < 2 && !moved(); r++) for (const w of [/^斷了/, /^又通了/]) { T.step(16, () => !moved() && !w.test(T.node(id + ':t').o.label())); if (!moved()) { XX.press('interact'); T.step(.2); } } return moved() ? '' : 'tea'; }
        const L = mine(); if (!L.length) return 'nothing to press'; let n = L[0]; if (st.k === 'seq') { n = L.find(q => (typeof q.o.label === 'function' ? q.o.label() : q.o.label).endsWith(st.order[G.state.on[id].k | 0])) || n; } go(n); const c = T.prompt(); if (!c) return ['no prompt at ' + n.key, [n.x, n.y, n.z], [P.x, P.y, P.z], P.vy, XX.state, XX.player.dead, XX.inCombat && XX.inCombat(), XX.enemies.filter(e => Math.hypot(e.x - P.x, e.z - P.z) < 25).map(e => [e.name || e.kind, Math.round(e.x), Math.round(e.z)]), G.state.on[id].k]; T.press1(); T.step(.5);
      }
      return moved() ? '' : 'still there: ' + G.line(id);
    };
    T.run = (id, o) => { const bad = [], n = G.quests[id].steps.length; for (let g = 0; g < n + 2 && G.state.on[id]; g++) { const s = T.cur(id); const L = G.line(id); if (!L || /undefined|NaN|[{}]/.test(L)) bad.push([s, 'line', L]); const e = T.play(id, o); if (e) { bad.push([s, e]); break; } } if (!G.state.done[id]) bad.push('not done'); return bad; };
  });
  await page.evaluate(async () => { for (let i = 0; i < 2500 && !(XX.qzKit && XX.qzKit.on); i++) { XX.debug.step(1, 1 / 30); if (i % 10 === 0) await new Promise(r => setTimeout(r)); } XX.debug.step(60, 1 / 30); if (!XX.qzKit.on) throw new Error('the kit was not built'); const d = XX.fengya.at(0, 0, 4); for (let i = 0; i < 900 && Math.abs((XX.solid.ground(d.x, d.z, d.y + .4) || 0) - d.y) > .2; i++) { XX.debug.step(1, 1 / 30); await new Promise(r => setTimeout(r)); } });

  await part('open', (T, G, P, ok) => {
    const has = (m, id) => { T.load(T.saga(m)); return G.available().some(q => q.id === id); };
    ok('雲封崖下：第二章第 2 回起', !has(0, 'yun_door') && has(1, 'yun_door') && has(30, 'yun_door')); ok('雲上有大魚：雲上有人做完以後', !has(11, 'yun_fish') && has(12, 'yun_fish')); ok('山上開窗：升宗大典做完以後', G.main[27].name === '升宗大典' && !has(27, 'yun_window') && has(28, 'yun_window'));
    for (const id of ['yun_door', 'yun_fish', 'yun_window']) { T.load(T.saga(30)); const q = G.quests[id], w = G.who(q.giver).pos; T.sit(w.x + 1.3, w.z + .5, w.y + .3); const d = T.quiet(() => G.talkTo(q.giver)), c = d && d.choices.find(c => c.label === '！' + q.name) || d && { act: () => d }; ok(q.name + '：找得到人、接得下來', !!c && (T.talkAll(c.act(), /接下/), !!G.state.on[id]), d && d.choices.map(c => c.label)); }
    const f = XX.fengya, st = [0, 9, 18, 27, 35].map(i => { const p = f.stair(i); return [+(XX.solid.heroGround(p.x, p.z, p.y + .4) - p.y).toFixed(2), +(XX.groundY(p.x, p.z, p.y + .4) - p.y).toFixed(2), XX.solid.blocked(p.x, p.z, p.y + .05, .3)]; }); ok('石階踩得到、走得通', st.every(s => Math.abs(s[0]) < .12 && Math.abs(s[1]) < .12 && !s[2]), st); const d = f.at(0, 0, 4); ok('石坪是平的', Math.abs(XX.groundY(d.x, d.z, d.y + 1) - d.y) < .08, XX.groundY(d.x, d.z, d.y + 1) - d.y); const w = f.at(0, 1, -.5); ok('門是實的', XX.solid.blocked(w.x, w.z, w.y, .3)); const v = f.view; ok('看雲石踩得到', Math.abs(XX.groundY(v.x, v.z, v.y + 2) - v.y) < .1, XX.groundY(v.x, v.z, v.y + 2) - v.y);
    // on foot from the grass to the door: the real movement, no jumping
    T.load(T.saga(1)); T.sit(f.path[0][0], f.path[0][1]); const R = f.path.filter((p, i) => i % 3 === 0).concat([34, 24, 16, 8, 0].map(i => { const p = f.stair(i); return [p.x, p.z]; }), [[f.at(3, 0, 4).x, f.at(3, 0, 4).z]]); let stuck = null; for (const p of R) { let n = 0; while (Math.hypot(P.x - p[0], P.z - p[1]) > .9 && n++ < 240) { S.cam.yaw = Math.atan2(p[0] - P.x, p[1] - P.z); S.keys.add('KeyW'); T.pin(); XX.debug.step(1, 1 / 30); } if (n >= 240) { stuck = [p, P.x, P.y, P.z]; break; } } S.keys.delete('KeyW'); ok('從草坡一路走到門前，不用跳', !stuck, stuck);
  });

  await part('walk', (T, G, P, ok) => {      // a save, the title and a fall at every step, then the step itself
    for (const id of ['yun_door', 'yun_fish', 'yun_window']) { T.at(id, 0); const bad = []; for (let g = 0; g < 12 && G.state.on[id]; g++) { const s = T.cur(id), chk = w => { if (T.cur(id) !== s) bad.push([s, w, T.cur(id)]); }; T.sit(-60, -10); T.step(1); chk('站一會兒'); T.load(); T.step(.4); chk('重新載入'); XX.setState('title'); XX.debug.step(3, 1 / 30); XX.setState('play'); T.step(.6); chk('回標題'); XX.emit('playerDead'); T.step(.3); XX.emit('respawn'); T.step(.6); chk('倒下'); const t = G.target(id); if (!t.t) bad.push([s, '沒有箭頭']); const e = T.play(id); if (e) { bad.push([s, e]); break; } } ok(G.quests[id].name + '：每一步中斷後都接得回來，也走得完', !bad.length && G.state.done[id], bad); }
    for (const id of ['yun_door', 'yun_fish', 'yun_window']) { T.at(id, 0); let n = 0; while (G.state.on[id] && n++ < 14) { G.debugStep(id); T.step(.3); } ok(G.quests[id].name + '：debugStep 走得完', !!G.state.done[id], n); }
  });

  await part('door', (T, G, P, ok) => {
    const F = XX.fengya; T.at('yun_door', 1); ok('五堆葉子都在', F.heaps.filter(h => !h.hide).length === 5); const h = F.heaps[2], x0 = h.x; T.sit(h.x, h.z, h.y + .3); XX.press('interact'); T.step(.3); ok('掃的時候往旁邊推', Math.abs(h.x - x0) > .3, h.x - x0); T.step(1); ok('掃過就沒有了，位置還原', h.hide && h.x === x0 && G.state.on.yun_door.v.join() === '2'); T.load(); T.step(1.6); ok('載入後，掃過的還是掃過', F.heaps[2].hide && !F.heaps[1].hide);
    T.at('yun_door', 3); T.step(1.6); ok('還沒放碗', F.bowl.hide); let q = F.at(1.75, 0, 3.0); T.sit(q.x, q.z, q.y + .2); T.toasts.length = 0; const n = T.node('yun_door:b'); XX.press('interact'); T.step(.3); ok('碗放下了', !F.bowl.hide && G.state.on.yun_door.k === 1); q = F.at(0, 0, 3.6); T.sit(q.x, q.z, q.y + .2); let d = T.quiet(() => { for (let i = 0; i < 12; i++) { P.vx = 3; T.step(.3); } }); ok('走來走去：門不說話', !d && G.state.on.yun_door.k === 1); d = T.quiet(() => { P.vx = P.vz = 0; T.step(10); }); ok('站定：門後說了一句', d && /聲音/.test(d.text), d && d.text); let all = ''; for (let e = d; e && e.choices && !/行一禮/.test(e.choices[0].label);) { all += e.text; e = e.choices[0].act(); if (e) all += e.text; } ok('只有那一句', (all.match(/「[^」]*」/g) || []).filter((v, i, a) => a.indexOf(v) === i).join() === '「青州，太淺了。」', all); T.step(.4); ok('對話關掉了：可以再聽一次', /再聽/.test(T.node('yun_door:v').o.label())); T.load(); T.step(.8); ok('載入後也可以再聽', !!T.node('yun_door:v'));
  });

  await part('fish', (T, G, P, ok) => {
    const F = XX.cloudFish; T.at('yun_fish', 5); const c = G.place('cloudrim'); T.sit(c.x + 1, c.z); ok('坐下以前沒有魚', !F.on); ok('坐定', /坐定/.test(T.node('yun_fish:s').o.label())); XX.press('interact'); T.step(.5); ok('沒有箭頭，叫人自己看', !G.target('yun_fish').t && /雲海/.test(G.line('yun_fish')), G.line('yun_fish')); P.vx = 0; let top = -99, cam = 0, up = 0, jump = 0, last = null, d0 = 1e9; T.step(75, () => { const h = F.head(); if (last && F.on) jump = Math.max(jump, Math.hypot(h.x - last.x, h.y - last.y, h.z - last.z)); last = F.on ? h : null; if (F.on) { top = Math.max(top, h.y); d0 = Math.min(d0, Math.hypot(h.x - P.x, h.y - P.y, h.z - P.z)); if (h.y > 40) { up++; const e = Math.atan2(h.x - S.cam.pos[0], h.z - S.cam.pos[2]) - S.cam.yaw; if (Math.abs(Math.atan2(Math.sin(e), Math.cos(e))) < .7) cam++; } } return T.cur('yun_fish') === 5; });
    ok('魚躍到眼前那麼高', top > 130, top); ok('靠得很近，但碰不到崖', d0 > 30 && d0 < 75, d0); ok('游得順，沒有跳格', jump < 2.2, jump); ok('鏡頭跟得上', cam > up * .75, [cam, up]); ok('看完往下走', T.cur('yun_fish') === 6 && G.state.fl.fish === 1); T.step(60); ok('看完就沉下去了', !F.on, [F.on, S.tod]);
    { const h = S.tod; XX.debug.setTod(17.5); T.sit(c.x, c.z); T.step(30); ok('傍晚，看過的人又看得見', F.on); G.state.fl.fish = 0; T.step(80); ok('沒看過的人平常看不見', !F.on); XX.debug.setTod(h); }
    T.at('yun_fish', 5); T.sit(c.x + 1, c.z); XX.press('interact'); T.step(1); XX.cloudFish.bad = true; T.step(9); ok('畫不出魚的機器也走得完', T.cur('yun_fish') === 6); XX.cloudFish.bad = false; T.at('yun_fish', 0); { const n = T.node('yun_fish:g'); T.sit(n.x, n.z, n.y + .2); T.step(6, () => !/^等光/.test(T.node('yun_fish:g').o.label())); XX.press('interact'); T.step(.2); ok('光正掃過：量不到，也不罰', !(G.state.on.yun_fish.k | 0) && T.toasts.some(t => /手背一麻/.test(t))); }
  });

  await part('win', (T, G, P, ok) => {
    T.at('yun_window', 0); const w = G.who('周執事').pos; T.sit(w.x + 1.2, w.z + .4, w.y + .3); let d = T.quiet(() => G.talkTo('周執事')); d = d.choices.find(c => /名冊/.test(c.label)).act(); const e = d.choices.find(c => /就是這一頁/.test(c.label)).act(); ok('指錯頁：周執事不高興，可以再翻', /結/.test(e.text) && T.cur('yun_window') === 0 && !!e.choices[0].act());
    T.at('yun_window', 1); const n = T.node('yun_window:t'); T.sit(n.x, n.z, n.y + .2); XX.press('interact'); T.step(.3); ok('聽的時候算忙', !!G.run); XX.press('interact'); T.step(.2); ok('還響著就按：不算', !(G.state.on.yun_window.k | 0)); T.step(40); ok('沒按到也會一直再來', !(G.state.on.yun_window.k | 0) && /下來|聽/.test(T.node('yun_window:t').o.label())); T.sit(-60, -10); ok('走開就停', !G.run);
    T.at('yun_window', 2); const st = G.step('yun_window'), L = st.o.path.map(p => G.place(p)); const g = L.map(p => [XX.solid.blocked(p.x, p.z, p.y + .05, .3), +(p.y).toFixed(1)]); ok('香味的每一站都站得到', g.every(q => !q[0]), g); const far = L.slice(1).map((p, i) => Math.hypot(p.x - L[i].x, p.z - L[i].z)); ok('一站到一站，聞得到', far.every(q => q < 44), far); T.sit(L[0].x, L[0].z, L[0].y + .3); T.step(.4); ok('第一站以後沒有箭頭', !G.target('yun_window').t && G.state.on.yun_window.k === 1); ok('沒有說出任何名字', G.quests.yun_window.steps.every(s => !/孫執事|錢副執事|吳執事/.test(JSON.stringify(s))));
  });

  if (want('bodies')) for (const [name, form, addr] of [['漣月', null, 'f'], ['男', 'mYouth', 'm'], ['女', 'fYouth', 'f'], ['男童', 'mChild', 'm'], ['女童', 'fChild', 'f']]) {
    await page.evaluate(([form, addr]) => { XX.debug.setTod(10); const H = XX.hero; H.reset(); H.commit({ v: 1, made: 'creator', look: form ? { form } : null, rpg: { sur: '沈', given: '硯', addr }, granted: 1 }); }, [form, addr]); await until(() => HERO.ready || HERO.kind === 'fallback', 60000 * PT, 'hero ' + name); await sleep(600);
    report('bodies ' + name, await page.evaluate(([name, kid, fem]) => { const T = WT, G = XX.saga, O = [], ok = (n, c, x) => O.push([name + '：' + n, !!c, x]); ok('換好身體', !!(XX.heroIsChild && XX.heroIsChild()) === kid && (XX.hero.fmt('{他}') === '她') === fem, [XX.heroIsChild(), XX.hero.fmt('{他}')]); T.seen.length = 0;
      for (const id of ['yun_door', 'yun_fish', 'yun_window']) { T.at(id, 0); T.toasts.length = 0; const b = T.run(id, { pick: /^(「不是您|就是這一頁|「為什麼？」|「我不覺得淺)/ }); ok(G.quests[id].name, !b.length, b); T.seen.push(...T.toasts.filter(t => !/^〔情緣〕/.test(t)));      /* that notice belongs to another system */ }
      const L = T.seen.map(s => XX.hero.fmt(G.t(String(s)))); ok('讀到的話夠多', L.length > 90, L.length); ok('記號都換掉了', !L.some(s => /[{}]/.test(s)), L.filter(s => /[{}]/.test(s))); ok('沒有情愛的字', !L.some(s => /喜歡你|道侶|情緣|心意|牽手|吻/.test(s)), L.filter(s => /喜歡你|道侶|情緣|心意|牽手|吻/.test(s))); return O; }, [name, /Child/.test(form || ''), addr === 'f']));
  }

  await part('words', (T, G, P, ok) => {
    const L = [], add = v => { if (typeof v === 'string') L.push(v); else if (Array.isArray(v)) v.forEach(add); else if (v && typeof v === 'object') Object.values(v).forEach(add); }; for (const id of ['yun_door', 'yun_fish', 'yun_window']) { const q = G.quests[id]; add([q.name, q.offer, q.steps]); } for (const n in XX.greetLines.of) for (const m of XX.greetLines.of[n].more || []) if (/yun(door|fish|win)/.test(m.if)) add(m.t); L.push(...T.toasts, ...T.seen); const hit = re => L.filter(s => re.test(s)); ok('讀得到字', L.length > 120, L.length);
    ok('不能說的名字都沒有', !hit(/雲墟|太上|老祖|天魔神教|逆天而行|陸懷|幽冥血海/).length, hit(/雲墟|太上|老祖|天魔神教|逆天而行/)); ok('沒有遊戲話', !hit(/觸發|副本|玩家|BOSS|任務|天花板|按[下 ]?[A-Z]|[\u{1F300}-\u{1FAFF}]/iu).length, hit(/觸發|副本|玩家|BOSS|任務/i)); ok('沒有血腥', !hit(/鮮血|屍|斷肢|砍/).length); ok('趙小安的話沒有情愛', !hit(/牽手|吻|道侶|喜歡你/).length); ok('崖下那個人是誰，一個字也沒說', !hit(/崖.{0,8}(師祖|長老|祖師|老祖)/).length); ok('說話的人都認得', ['yun_door', 'yun_fish', 'yun_window'].every(id => G.quests[id].steps.every(s => !s.npc || G.folk[s.npc.split('@')[0]])));
  });

  await part('after', (T, G, P, ok) => {
    const z = T.saga(36); for (const id of ['yun_door', 'yun_fish', 'yun_window']) z.done[id] = 1; Object.assign(z.fl, { fish: 1, rice: 2, door: 1 }); T.load(z); T.step(1); const GR = XX.greet, L = XX.greetLines.of; for (const n of ['林岫', '趙小安', '周執事', '墨長老', '方遠']) ok(n + ' 會提起', (L[n].more || []).some(m => /yun(door|fish|win)/.test(m.if) && GR.holds(m.if.split('&')[0]))); ok('條件都認得', !Object.keys(GR.stats.unknown || {}).some(k => /yun/.test(k)), GR.stats.unknown);
    let d = T.quiet(() => G.talkTo('林岫')); const c = d.choices.find(c => /初九/.test(c.label)); ok('林岫：初九還送飯', c && /雲裡/.test(c.act().text), d.choices.map(c => c.label)); d = T.quiet(() => G.talkTo('周執事')); ok('周執事：那兩針', d.choices.some(c => /兩針/.test(c.label)), d.choices.map(c => c.label)); const F = XX.fengya; T.sit(-60, -10); T.step(2); ok('後來：葉子又落滿了，門前是洗好的碗', F.heaps.every(h => !h.hide) && !F.bowl1.hide && F.bowl.hide && F.bowl2.hide); T.load(T.saga(5)); T.step(2); ok('沒做過：門前沒有碗', F.bowl1.hide && F.bowl.hide && F.bowl2.hide); d = T.quiet(() => G.talkTo('林岫')); ok('沒做過：不會提起', !d.choices.some(c => /初九/.test(c.label)));
  });

  await part('cost', (T, G, P, ok) => {
    const F = XX.cloudFish; T.load(T.saga(5)); T.sit(243.2, 98.4); S.cam.yaw = 1.57; S.cam.pitch = -.5; const f = () => { __PERF.frame(16); return stats.draws; }; f(); f(); F.show(); F.u = Math.PI - .3; F.amp = 120; for (let i = 0; i < 30; i++) F.tick(1 / 30); S.cam.yaw = 1.57; f(); const lo = on => { let m = 1e9; for (let i = 0; i < 4; i++) { F.on = on; m = Math.min(m, f()); } return m; }, b = lo(true), a = lo(false); F.on = true; ok('魚與雲沫最多多兩次繪製', b - a <= 2 && b > a && F.stats.tris > 1000 && F.stats.tris < 16000, [a, b, F.stats]); F.hide(); T.step(1); ok('低畫質的雲沫比較少', F.stats.puffs <= 34, F.stats.puffs); T.sit(0, -16); T.step(2); ok('不在崖邊就不算、不畫', !F.want);
  });
  if (A.shots) {      // the story as it is seen from behind the hero: pictures while the fish passes, the sweeping, the door
    await page.setViewportSize({ width: 960, height: 540 }); const snap = async n => { await page.evaluate(() => { for (let i = 0; i < 4; i++) __PERF.frame(16); __PERF.syncCanvas(); }); await page.screenshot({ path: path.join(out, n + '.png') }); }; await page.evaluate(q => { XX.setQuality(q); XX.debug.setTod(10); const c = XX.saga.place('cloudrim'); WT.at('yun_fish', 5); WT.sit(c.x + 1.6, c.z); S.cam.yaw = 1.5; S.cam.pitch = -.3; S.cam.dist = 5; XX.press('interact'); WT.step(.5); }, A.quality || 'med');
    for (let i = 0; i < 10; i++) { await page.evaluate(i => WT.step(i ? 2 : 3), i); await snap('film' + i); console.log('   film' + i, JSON.stringify(await page.evaluate(() => [XX.cloudFish.head(), S.cam.yaw, S.cam.pitch, S.cam.pos, XX.saga.line('yun_fish')]))); }
    await page.evaluate(() => { WT.at('yun_door', 1); const h = XX.fengya.heaps[4]; WT.sit(h.x + .4, h.z - 2.2, h.y - .4); S.cam.yaw = 0; S.cam.pitch = -.12; WT.step(1.5); }); await snap('sweep'); await page.evaluate(() => { WT.at('yun_door', 3); const q = XX.fengya.at(1.75, 0, 3); WT.sit(q.x, q.z, q.y + .2); S.cam.yaw = -1.57; S.cam.pitch = -.15; XX.press('interact'); WT.step(1); }); await snap('bowl');
    await page.evaluate(() => { WT.at('yun_window', 2); const L = XX.saga.step('yun_window').o.path, a = XX.saga.place(L[1]), b = XX.saga.place(L[2]); XX.saga.state.on.yun_window.k = 2; WT.sit((a.x + b.x) / 2, (a.z + b.z) / 2); S.cam.yaw = Math.atan2(b.x - a.x, b.z - a.z); S.cam.pitch = -.1; WT.step(3); }); await snap('scent'); log('pictures in ' + out);
  }
  const e2 = await page.evaluate(() => (XX.errors || []).slice(-12).map(e => String(e.where || e.w || '') + ' ' + String(e.msg || e.message || (e.err && e.err.message) || JSON.stringify(e)).slice(0, 200))); report('errors', [['沒有錯誤記錄', !e2.length, e2]]);
} catch (e) { bad++; console.log('  FAIL ' + (e.stack || e)); } finally { await br.close().catch(() => {}); free(); if (tmp) try { fs.unlinkSync(tmp); } catch (e) { /* */ } }
if (errs.length) { bad++; console.log('page errors:\n' + [...new Set(errs)].slice(0, 12).join('\n')); }
log(`${good} ok, ${bad} failed`); process.exit(bad ? 1 : 0);
