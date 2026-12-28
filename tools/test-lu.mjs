#!/usr/bin/env node
// Automatic test of 〈修橋鋪路〉, the pond on the 官道 and the wells (src/xx/99-zt-lu-*.js; docs/modules/lu.md).
//   node tools/test-lu.mjs [--file built.html] [--only road,walk,quest,save,well,places] [--v]      exit 1 when a check fails; about one minute per part
// The quest is played with the prompts that are really offered. The clock is virtual. LOOK_PATIENCE=6 for a busy machine.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), PT = +(process.env.LOOK_PATIENCE || 1);
const A = {}; { const v = process.argv.slice(2); for (let i = 0; i < v.length; i++) { const k = v[i].replace(/^--/, ''); if (k === 'v') A[k] = true; else A[k] = v[++i]; } }
const only = A.only ? A.only.split(',') : null, want = p => !only || only.includes(p), sleep = ms => new Promise(r => setTimeout(r, ms));
let file = A.file ? path.resolve(A.file) : null, tmp = null;
if (!file) { tmp = file = path.join(os.tmpdir(), `sky-lu-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
let bad = 0, good = 0; const t0 = Date.now(), errs = [], report = (part, L) => { console.log(`[lu ${((Date.now() - t0) / 1000).toFixed(0)}s] ${part}`); for (const [n, ok, x] of L) { if (ok) good++; else bad++; console.log((ok ? '  ok   ' : '  FAIL ') + n + (ok && !A.v || x === undefined ? '' : '  → ' + JSON.stringify(x))); } };

function tools() {
  const G = XX.saga, P = S.player, T = window.WT = {}, B = XX.luBridge; T.J = o => JSON.parse(JSON.stringify(o));
  T.pin = () => { if (XX.state !== 'play') { try { if (XX.ui.talkOpen()) XX.ui.talkClose(); } catch (e) { /* */ } XX.setState('play'); } };
  T.step = (sec, f) => { for (let i = 0; i < Math.round(sec * 30); i++) { T.pin(); XX.player.hp = XX.player.hpMax; XX.debug.step(1, 1 / 30); if (f && f(i / 30) === false) return; } };
  T.at = (u, l) => { const p = B.at(u, l); XX.teleport(p.x, p.z, 0, p.y + .1); T.step(.3); };
  T.go = p => { XX.teleport(p.x, p.z, 0, p.y + .2); T.step(.8); };
  T.load = z => { XX.ch2World.state.flags.saga = T.J(z || G.state); T.step(1.2); return G.state; };
  T.saga = (m, o) => { const z = { v: 1, m, n: 0, done: {}, on: {}, fl: {}, bond: {} }; for (let i = 0; i < m && i < G.main.length; i++) z.done[G.main[i].id] = 1; return Object.assign(z, o); };
  T.cap = f => { const L = [], t = XX.ui.talk; XX.ui.talk = d => { L.push(d); return true; }; let r; try { r = f(); } finally { XX.ui.talk = t; } return L[L.length - 1] || (r && r.choices ? r : null); };
  T.node = k => G.nodes.find(n => n.key.indexOf(k) >= 0);
  // press the prompt k; walk there first; then take the first choice again and again (pick: which one, when there are several)
  T.press = (k, pick) => { let n = T.node(k); if (!n) { T.step(1); n = T.node(k); } if (!n) throw new Error('no node ' + k + ' among ' + G.nodes.map(x => x.key)); T.go({ x: n.x, y: n.y, z: n.z }); n = T.node(k) || n; let d = T.cap(() => n.act()), i = 0; while (d && i++ < 20) { const c = d.choices.filter(c => !c.disabled && !c.leave), q = pick ? c.find(x => pick.test(x.label)) || c[0] : c[0]; if (!q) break; d = q.act(); } T.step(.7); };
  T.q = () => G.state.on.lu1; T.res = n => T.press('r:' + n); T.seen = []; { const t = XX.ui.toast; XX.ui.toast = function (m) { T.seen.push(String(m)); return t.apply(this, arguments); }; }
  T.frames = n => { for (let i = 0; i < n; i++) { T.step(.1); __PERF.frame(100); } };
  T.wet = () => { const o = []; for (const a of XX.qzLife.agents) { if (a.boat || a.fk === 0 || a.X == null) continue; const [u, l] = B.local(a.X, a.Z); if (u < 280 || u > 337 || l < -12 || l > 16) continue; if (!a.P && !a.fn) continue; if (a.Y < -175 + .12) o.push([a.k || '?', +u.toFixed(1), +l.toFixed(1), +(a.Y + 175).toFixed(2)]); } return o; };
}
const { chromium } = require('playwright');
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
try {
  const page = await br.newPage({ viewport: { width: 640, height: 360 } });
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|fonts\.g|net::ERR_/.test(m.text())) errs.push('console: ' + m.text().slice(0, 700)); }); page.on('pageerror', e => errs.push('pageerror: ' + String(e.stack || e).slice(0, 600)));
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') });
  const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f)) return; if (Date.now() - t > ms) throw new Error(m); await sleep(300); } };
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 });
  await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 150000 * PT, 'boot: loading screen stuck');
  await page.evaluate(() => { const b = document.querySelector('[data-a=new]'); if (b) b.click(); const k = document.querySelector('#xhNewG [data-a=skip]'); if (k) k.click(); });
  await until(() => { try { if (XX.creator && XX.creator.isOpen && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 100000 * PT, 'did not reach play');
  await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000 * PT, 'no frame callback');
  await page.evaluate(() => { __PERF.armClock(); __PERF.seed(7); window.autoQuality = function () { }; XX.setQuality('low'); XX.setState('play'); if (XX.intrude) XX.intrude.on = false; XX.enemySys.tune.spawner = false; XX.debug.step(20, 1 / 30); }); await page.evaluate(tools);
  await page.evaluate(() => { XX.debug.setLevel(20); WT.load(WT.saga(1)); WT.at(338, 2); WT.step(3); });
  await until(() => { XX.debug.step(5, 1 / 30); return XX.luBridge.sync() && XX.luBridge.ready(); }, 60000 * PT, 'bridge module never became ready');
  const part = async (n, f) => { if (!want(n)) return; try { report(n, await page.evaluate(`(async()=>{const T=WT,G=XX.saga,P=S.player,B=XX.luBridge,O=[],ok=(n,c,x)=>O.push([n,!!c,x]);await (${f})(T,G,P,ok,B);return O;})()`)); } catch (e) { report(n, [['part ran', false, String(e.message || e).slice(0, 700)]]); } };

  await part('road', async (T, G, P, ok, B) => {
    const road = XX.qingming.QM.ROADS[0][0], low = () => { let m = 9, at = null; for (const p of road.pts) if (p[0] > 279 && p[0] < 338) { const h = hAt(1200 - p[0], 300 + p[1]) + 175; if (h < m) { m = h; at = p[0]; } } return [+m.toFixed(2), at]; };
    const across = l => { let wet = 0, off = 0; const k = []; T.at(337, l(337)); for (let u = 337; u > 282; u -= 5 / 30) { const p = B.at(u, l(u)); P.x = p.x; P.z = p.z; T.pin(); XX.debug.step(1, 1 / 30); if (P.y < -175 + .1 || waterH(P.x, P.z) > P.y) wet++; const d = Math.hypot(P.x - p.x, P.z - p.z); if (d > .45) { off++; k.push(+u.toFixed(1)); } } return [wet, off, k.slice(0, 8)]; };
    const nav = async (u0, u1) => { const g = B.at(u1, 0); T.at(u0, B.stage() < 3 ? B.off(u0) : 0); let r = null; XX.nav.find({ x: g.x, y: g.y, z: g.z }, { r: 2, cb: j => { r = j; } }); for (let i = 0; i < 400 && !r; i++) XX.debug.step(1, 1 / 30); if (!r) return ['no answer']; const L = []; for (let i = 0; i < r.pts.length; i += 3) L.push({ x: r.pts[i], z: r.pts[i + 2] }); let len = 0, w = 0; for (let i = 0; i < L.length; i++) { const p = L[i]; if (i) len += Math.hypot(p.x - L[i - 1].x, p.z - L[i - 1].z); if (i) for (let t = 0; t <= 1; t += .1) { const x = L[i - 1].x + (p.x - L[i - 1].x) * t, z = L[i - 1].z + (p.z - L[i - 1].z) * t; if (waterH(x, z) > hAt(x, z) + .05) w++; } } return [r.state, Math.round(len), w]; };
    for (const st of [0, 1, 2, 3]) {
      B.set(st); T.step(1.5); ok('stage ' + st + ' is on', B.stage() === st, B.stage()); const c = low(); ok('stage ' + st + ': the road line is above water everywhere', c[0] > .3, c); const l = u => st < 3 ? B.off(u) : 0, r = across(l); ok('stage ' + st + ': dry and free from bank to bank', r[0] === 0 && r[1] === 0, r);
      { const n = await nav(340, 276); ok('stage ' + st + ': auto-walk crosses dry', n[0] === 'ok' && n[1] > 45 && n[1] < 100 && n[2] === 0, n); } T.at(st < 3 ? 330 : 329, B.off(330)); for (let i = 0; i < 40; i++) { T.step(.2); __PERF.frame(200); } const w = T.wet(); ok('stage ' + st + ': nobody of the crowd in the water', w.length === 0, w.slice(0, 6));
    }
    B.set(0); T.step(1); const C = B.carts(), z0 = C.map(a => a.s); ok('ox carts know the plank way is not for them', C.length >= 2 && C.every(a => a.P.wet.length === 1)); for (const a of C) if (!a.lead) a.s = a.P.wet[0][a.dir > 0 ? 0 : 1] - a.dir * 3; for (let i = 0; i < 40; i++) { T.step(.2); __PERF.frame(200); } { const c = C.filter(a => { const u = B.local(a.X, a.Z)[0]; return u > 283 && u < 333; }); ok('and turn back at the bank', c.length === 0, C.map(a => [a.key, Math.round(B.local(a.X, a.Z)[0]), a.dir])); } C.forEach((a, i) => { a.s = z0[i]; }); B.set(3); T.step(1); ok('after the repair they may cross', C.every(a => !a.P.wet.length));
    T.at(309, 0); ok('the deck carries: on it, above the arch', P.y > -175 + 3.6, +(P.y + 175).toFixed(2)); { let hit = 0; for (let i = 0; i < 60; i++) { const q = B.at(309, 0), e = B.at(309, 6); P.vx = (e.x - q.x) * .7; P.vz = (e.z - q.z) * .7; P.x += (e.x - q.x) / 60; P.z += (e.z - q.z) / 60; XX.debug.step(1, 1 / 30); T.pin(); } const l = B.local(P.x, P.z)[1]; hit = l; ok('the railing holds', l < 4.0 && P.y > -175 + 3, [+hit.toFixed(2), +(P.y + 175).toFixed(2)]); }
    const f = XX.mapInk.facts('plain', XX.mapInk.env()); ok('the ink map draws a stone bridge at the pond', f.build.some(b => b.k === 'bridge' && Math.abs(b.a[0] - 890) < 40), f.build.filter(b => b.k === 'bridge').length); ok('lamps burn at stage 3 only', B.lamps.length > 4 && B.lamps.every(o => o.k > 0), B.lamps.length); B.set(0); T.step(.6); ok('and are out before', B.lamps.every(o => o.k === 0));
  });

  // the real auto-walk, from both banks, at every stage: it arrives and the feet stay dry
  await part('walk', async (T, G, P, ok, B) => {
    const go = (a, b, max) => { XX.auto.stopWalk && XX.auto.stopWalk('x'); T.at(a[0], a[1]); const g = B.at(b[0], b[1]); XX.auto.walkTo({ x: g.x, y: g.y, z: g.z }, { r: 2 }); let wet = 0, t = 0; T.step(max || 40, s => { t = s; if (waterH(P.x, P.z) > P.y + .05) wet++; return Math.hypot(P.x - g.x, P.z - g.z) > 2.4; }); return [Math.hypot(P.x - g.x, P.z - g.z) < 3 && wet < 3, a, b, +t.toFixed(1), wet, B.local(P.x, P.z).map(v => +v.toFixed(1))]; };
    for (const st of [0, 1, 2, 3]) { B.set(st); T.step(1); const W = [[250, -4], [260, 0], [272, 3], [280, 0], [285, 2]].map(a => go(a, [345, 0])), E = [[331, 0], [334, 3], [338, -1]].map(a => go(a, [276, 0])); ok('stage ' + st + ': auto-walk from the city side arrives dry', W.every(r => r[0]), W.filter(r => !r[0])); ok('stage ' + st + ': auto-walk from the market side arrives dry', E.every(r => r[0]), E.filter(r => !r[0])); if (st === 2) { const Q = [[322.6, 1.5], [321.6, -1.2], [322.6, -2.9], [315, 2.9]].map(b => go([338.6, 0], b)); ok('stage 2: from 魯大娘 to the paving, the lion and the lamp', Q.every(r => r[0]), Q.filter(r => !r[0])); } }
    B.set(0); T.step(1); const up = (u, l) => { T.at(u, l); const y0 = P.y; for (let i = 0; i < 60; i++) { const e = B.at(u, 7.2), d = Math.hypot(e.x - P.x, e.z - P.z) || 1; P.vx = (e.x - P.x) / d * 3; P.vz = (e.z - P.z) / d * 3; T.pin(); XX.debug.step(1, 1 / 30); } return +(hAt(...(p => [p.x, p.z])(B.at(u, 7.2))) + 175).toFixed(2) > .4; }; ok('the plank way has a walkable edge', [[301.6, -1], [309, 1]].every(([u, s]) => { let y = -9, m = 0; for (let l = 7.2 + s * 3.2; Math.abs(l - 7.2) > .05; l -= s * .1) { const p = B.at(u, l), h = hAt(p.x, p.z); if (y > -9) m = Math.max(m, h - y); y = h; } return m < .16; }) && up(309, 10));
  });

  await part('quest', async (T, G, P, ok, B) => {
    T.load(T.saga(1)); const L = XX.luTale, q = G.quests.lu1; T.at(338, 3); T.step(1); ok('open early, offered by 魯大娘', T.node('r:魯大娘') && !T.q()); T.press('r:魯大娘', /接下/); ok('taken', !!T.q(), G.state.on); if (!T.q()) return; const s = () => T.q() ? T.q().s : -1;
    for (let i = 0; i < 3; i++) T.press('l:lu1' + i); ok('looked at three places', s() === 1, s());
    const w0 = XX.townLife.has('wood') | 0; T.press('x:lu1:m0'); T.press('x:lu1:m1'); ok('two pieces gathered, nothing taken from the bag', T.q().v.length === 2 && (XX.townLife.has('wood') | 0) === w0, T.q().v); XX.townLife.give('wood', 5); { const b = XX.townLife.has('wood'); T.press('r:魯大娘', /說說木石|交出/); ok('common wood from the bag is taken, only what is needed', b - XX.townLife.has('wood') === 2, [b, XX.townLife.has('wood')]); } T.press('x:lu1:m3'); T.press('x:lu1:m5'); ok('materials done', s() === 2, [s(), T.q() && T.q().v]);
    let n = 0; while (s() === 2 && n++ < 60) T.press('x:lu1:j'); T.step(3); ok('piles: stage 1', s() === 3 && B.stage() === 1, [s(), B.stage(), n]); T.frames(3); ok('masons at work', B.masons.filter(a => a.fk > 0).length > 5, B.masons.length);
    ok('the old turtle waits', L.TUR.mode === 1); T.press('x:lu1:t'); ok('it makes room, no fight', s() === 4 && G.state.fl.luTurtle === 1, s());
    { T.press('x:lu1:y'); ok('a stone in the arms', !L.CARRY.hide && T.q().k === 1); const z = T.J(G.state); T.load(z); ok('still there after a reload', T.q().k === 1 && B.stage() === 1); T.press('x:lu1:p'); T.press('x:lu1:y'); T.press('x:lu1:p'); T.press('x:lu1:y'); T.press('x:lu1:p'); T.step(3); ok('arms free again', L.CARRY.hide); ok('arches: stage 2', s() === 5 && B.stage() === 2, [s(), B.stage()]); }
    n = 0; while (s() === 5 && n++ < 60) T.press('x:lu1:j'); ok('paving', s() === 6, [s(), n]); T.press('x:lu1:lion'); T.press('x:lu1:lamp'); T.step(3); ok('finished: stage 3', s() === 7 && B.stage() === 3, [s(), B.stage()]); ok('the player stands dry on the road', P.y > -175 + 2.6, +(P.y + 175).toFixed(2));
    ok('a red ribbon closes the bridge, the crowd keeps to the planks', B.shut() && !L.RB.m.hide && XX.qingming.QM.ROADS[0][0].nar != null); T.frames(2); ok('cart and villagers wait at the bridge head', L.CE.A.filter(a => a.fk > 0).length > 10 && B.local(L.CE.A[0].X, L.CE.A[0].Z)[0] > 334);
    T.press('x:lu1:o'); T.step(.6); ok('untied: the road goes over the bridge', !B.shut() && B.stage() === 3 && XX.qingming.QM.ROADS[0][0].nar == null); T.step(11.4); T.frames(2); ok('the ribbon is gone', L.RB.m.hide); const cart = L.CE.A[0]; ok('the first cart is on the bridge', cart && cart.fk > 0 && cart.Y > -175 + 3.2 && B.local(cart.X, cart.Z)[0] < 325, cart && [cart.fk, B.local(cart.X, cart.Z)]); T.step(11); ok('a child crosses with dry shoes', s() === 8 && T.seen.some(m => /鞋子是乾的/.test(m)), s());
    const st0 = XX.player.stones | 0; T.press('r:魯大娘', /平安橋|刻|繼續|……/); ok('done, bridge named, fair reward', !!G.state.done.lu1 && !!G.state.fl.luName && (XX.player.stones | 0) >= st0 + 180, [G.state.fl.luName, (XX.player.stones | 0) - st0]); T.step(2); ok('the turtle basks', L.TUR.mode === 3); ok('the carter thanks', !!T.node('r:趕車的老何')); ok('the festive people are few', L.CE.A.length < 20, L.CE.A.length); ok('no text says 師兄 literally', !T.seen.some(m => /\{/.test(m)), T.seen.filter(m => /\{/.test(m)));
  });

  await part('save', async (T, G, P, ok, B) => {
    T.load(T.saga(3)); ok('an old save has the plank way', B.stage() === 0, B.stage()); T.load(T.saga(3, { done: { lu1: 1 } })); ok('done but no other flag: the bridge stands', B.stage() === 3); T.load(T.saga(3, { fl: { luSt: 2 }, on: { lu1: { s: 5, v: [], n: 0 } } })); ok('half built comes back half built', B.stage() === 2); { // closed in the dark moment between the last blow and the next step: the list is full, the step is not done
      const S0 = [[2, [0, 1, 2], 0, 3, 1], [4, [0, 1, 2], 1, 5, 2], [5, [0, 1], 2, 6, 2], [6, [0, 1], 2, 7, 3], [1, [0, 1, 2, 3, 4, 5], 0, 2, 0]]; for (const [s, v, st, s1, st1] of S0) { T.load(T.saga(3, { fl: { luSt: st }, on: { lu1: { s, v: v.slice(), n: 0 } } })); T.step(3); ok('step ' + s + ' saved with a full list goes on by itself', T.q() && T.q().s === s1 && B.stage() === st1, [T.q() && T.q().s, B.stage()]); }
      T.load(T.saga(3, { fl: { luSt: 3, luOp: 1 }, on: { lu1: { s: 7, v: [], n: 0 } } })); T.step(1.5); ok('closed during the opening: the ribbon is back, it can be untied again', B.shut() && !!T.node('x:lu1:o')); T.load(T.saga(3, { fl: { luSt: 2 }, on: { lu1: { s: 6, v: [0, 1], n: 0 } } })); T.step(.2); T.load(T.saga(1)); T.step(3); ok('a fade never reaches into another save', B.stage() === 0 && !T.q()); }
    T.load(T.saga(1)); ok('another save: back to planks, road line too', B.stage() === 0 && XX.qingming.QM.ROADS[0][0].nar != null);
    const nm = XX.player.name; XX.player.name = '<img src=x onerror=alert(1)>'; T.load(T.saga(3, { done: { lu1: 1 }, fl: { luName: '<b>橋</b>' } })); ok('a hostile name is only cut text', B.names().length <= 8 && !document.querySelector('img[src=x]') && B.setText() === true, B.names()); if (nm) XX.player.name = nm; else delete XX.player.name; T.load(T.saga(1));
    ok('nothing about the bridge leaves the machine', !/luBridge|luSt/.test(String(XX.mp && XX.mp.snapshot || ''))); ok('abandon and take again', (() => { G.accept('lu1'); const a = !!T.q(); G.abandon('lu1'); return a && !T.q() && G.accept('lu1') && !!T.q(); })());
  });

  await part('well', async (T, G, P, ok, B) => {
    const w = G.place('fieldwell'), c = XX.luProps.find(o => o.id === 'fieldwell'), wx = 1200 - c.u, wz = 300 + c.v; ok('the well place is dry', !XX.qingming.waterAt(w.x, w.z) && w.y > -175 + 2.5, +(w.y + 175).toFixed(2)); ok('and beside a well', Math.hypot(w.x - wx, w.z - wz) < 4.5); T.go(w); ok('the well is solid', XX.solid.blocked(wx, wz + .6, -175 + 3.4, .3)); ok('nobody is put on it', G.blockers.some(f => f(wx, wz)));
    const i = G.main.findIndex(q => q.name === '田家的雨'), id = G.main[i].id; for (const s of [3, 4, 5]) { T.load(T.saga(i, { on: { [id]: { s, v: [], n: 0 } } })); T.go(w); T.step(1.2); const n = G.nodes.filter(n => n.key.indexOf(id) >= 0 || n.key.indexOf('田小麥') >= 0)[0]; ok('old save in step ' + s + ': marker at the well, dry', n && Math.hypot(n.x - wx, n.z - wz) < 9 && !XX.qingming.waterAt(n.x, n.z), n && [n.key, +Math.hypot(n.x - wx, n.z - wz).toFixed(1)]); }
    { T.load(T.saga(i, { on: { [id]: { s: 4, v: [], n: 0 } } })); T.go(w); T.step(1); T.press('w:' + id); let wet = 0, n = 0; for (let k = 0; k < 8; k++) { T.step(1); for (const e of XX.enemySys.list || S.enemies || []) if (e.alive && Math.hypot(e.x - wx, e.z - wz) < 40) { n++; } if (P.y < -175 + 1) wet++; } ok('the fight at the well runs on dry ground', wet === 0, [n, wet]); for (let k = 0; k < 12 && T.q() === undefined && G.state.on[id] && G.state.on[id].s === 4; k++) { G.debugWin(); T.step(1.5); } G.debugStep && G.state.on[id] && G.state.on[id].s === 4 && G.debugStep(id); T.step(1); T.press('l:' + id); ok('and the nail comes out', G.state.on[id] && G.state.on[id].s === 6, G.state.on[id] && G.state.on[id].s); }
    const say = JSON.stringify(G.places.fieldwell) + G.places.sweetwell[0]; ok('names say well', /井/.test(say)); T.load(T.saga(1));
  });

  await part('places', async (T, G, P, ok) => {
    for (const k of ['field1', 'dock', 'willow', 'qiaoxia', 'sweetwell', 'fieldwell', 'lubank', 'lubridge', 'farm1', 'farm3', 'southgate', 'northbank', 'alley_n', 'forest_mid']) { const p = G.place(k), d = G.places[k], off = Math.hypot(1200 - p.x - d[1], p.z - 300 - d[2]); ok(d[0] + ' stands where it is written, dry', off < 3.2 && !XX.qingming.waterAt(p.x, p.z), [+off.toFixed(1), +(p.y + 175).toFixed(1)]); }
    for (const o of XX.luProps) { const x = 1200 - o.u, z = 300 + o.v; ok(o.id + ' is on dry ground, has a body', !XX.qingming.waterAt(x, z), +(hAt(x, z) + 175).toFixed(1)); ok(o.id + ' clear of houses', !XX.qingming.blocked(x, z, hAt(x, z) + .1, .5)); }
  });
  const e = await page.evaluate(() => (window.XX_loadErrors || []).map(e => e.file + ': ' + e.error).concat(XX.errors.map(e => e.label + ': ' + String(e.error && e.error.stack || e.error).slice(0, 300)))); report('errors', [['no errors', !e.length && !errs.length, e.concat(errs).slice(0, 6)]]);
} catch (e) { report('tool', [['ran', false, String(e.stack || e).slice(0, 900)]]); }
await br.close(); if (tmp) fs.unlinkSync(tmp); console.log(`${good} ok, ${bad} failed, ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(bad ? 1 : 0);
