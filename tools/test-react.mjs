#!/usr/bin/env node
// Automatic test of how people react to monsters (src/xx/99-zq-react-*.js).
//   node tools/test-react.mjs [--file built.html] [--out DIR] [--only names,town,road,…] [--eval part.js] [--shots] [--v]      exit 1 when a check fails
// The clock is virtual and the simulation is stepped by hand; every monster is put next to a chosen person and held in place.
// Parts: names (who is mortal, who is not) · sect · hunter · town · road (青州) · city · calm (hares, dummies, rivals, dead) · talk · leave · cost
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
const A = {}; { const v = process.argv.slice(2); for (let i = 0; i < v.length; i++) { const k = v[i].replace(/^--/, ''); if (k === 'shots' || k === 'v') A[k] = true; else A[k] = v[++i]; } }
const out = path.resolve(A.out || path.join(os.tmpdir(), 'sky-react')); fs.mkdirSync(out, { recursive: true });
const only = A.only ? A.only.split(',') : null, want = p => !only || only.includes(p), sleep = ms => new Promise(r => setTimeout(r, ms));
let file = A.file ? path.resolve(A.file) : null, tmp = null;
if (!file) { tmp = file = path.join(os.tmpdir(), `sky-react-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
const SL = path.join(os.tmpdir(), 'sky-look-slots'); fs.mkdirSync(SL, { recursive: true }); let slot = null;
const alive = p => { try { process.kill(p, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
while (!slot) { for (let i = 0; i < 2 && !slot; i++) { const f = path.join(SL, 's' + i); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; } catch (e) { try { const p = +fs.readFileSync(f, 'utf8'); if (p && !alive(p)) fs.unlinkSync(f); } catch (e2) { /* */ } } } if (!slot) await sleep(900); }
const free = () => { try { if (slot) fs.unlinkSync(slot); } catch (e) { /* */ } slot = null; }; process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); });
let bad = 0, good = 0; const t0 = Date.now(), errs = [], log = s => console.log(`[react ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
const report = (part, L) => { log(part); for (const [n, ok, x] of L) { if (ok) good++; else bad++; console.log((ok ? '  ok   ' : '  FAIL ') + n + (ok && !A.v || x === undefined ? '' : '  → ' + JSON.stringify(x))); } };

function tools() {
  const R = XX.react, P = S.player, T = window.RT = {}; T.L = []; const hyp = Math.hypot;
  T.draw = n => { for (let i = 0; i < (n || 1); i++) { S.cam.pitch += i & 1 ? 1e-6 : -1e-6; __PERF.frame(16); } };
  // cards and story windows that open by themselves put the game on hold: close them
  T.held = []; T.pins = []; T.pin = () => { if (XX.state !== 'play' && !T.raw) { T.held.push(XX.state); if (XX.ui.talkOpen()) XX.ui.talkClose(); XX.setState('play'); } for (const q of T.pins) { const e = q.e; if (!e.alive) continue; e.x = q.x; e.z = q.z; e.y = q.y; if (q.hot) e.aggro = true; e.stT = 0; e.state = 'idle'; } XX.player.hp = XX.player.hpMax; };
  T.step = (sec, f) => { const n = Math.round(sec * 30); for (let i = 0; i < n; i++) { T.pin(); XX.debug.step(1, 1 / 30); if (f && f(i / 30) === false) return i / 30; } return sec; };
  T.clear = () => { T.pins.length = 0; XX.debug.clearEnemies(); R.clearAll(); T.step(.4); T.draw(1); T.step(.6); };
  T.list = () => { R.gather(T.L); return T.L; };
  T.find = f => T.list().find(p => p.A.alive(p) && p.A.ready(p) && p.st === 'idle' && f(p));
  T.by = async id => { const r = XX.town.npcs.find(r => r.id === id); if (r) { XX.debug.tp(r.x + 5, r.z + 9, 0); for (let i = 0; i < 6; i++) { T.step(.4); T.draw(1); await new Promise(r => setTimeout(r, 5)); } } };
  T.go = async (x, z, y, n) => { T.pins.length = 0; XX.debug.clearEnemies(); XX.enemySys.tune.spawner = false; if (y != null) XX.teleport(x, z, 0, y); else XX.debug.tp(x, z, 0); XX.debug.setTod(10); if (XX.qzLife && XX.qzLife.flush) XX.qzLife.flush(); for (let i = 0; i < (n || 14); i++) { T.step(.5); T.draw(1); await new Promise(r => setTimeout(r, 5)); } };
  T.wait = async (f, n) => { for (let i = 0; i < (n || 40); i++) { const p = T.find(f); if (p) return p; T.step(.4); T.draw(1); await new Promise(r => setTimeout(r, 5)); } return null; };
  // a monster d metres from the person, on ground, in sight
  T.meet = (p, d, o) => { o = o || {}; const q = { x: 0, y: 0, z: 0, yaw: 0 }; p.A.pos(p, q); R.treeCache(); let b = null, bs = -1; const a0 = o.a == null ? 0 : o.a; for (let k = 0; k < 12; k++) { const a = a0 + k * Math.PI / 6; R._.march(q.x, q.y, q.z, a, d); if (R._.END.l > bs) { bs = R._.END.l; b = { x: R._.END.x, y: R._.END.y, z: R._.END.z }; } if (bs > d - .9) break; }
    if (bs < 3) { const l = Math.min(d, 5); b = { x: q.x + Math.sin(a0) * l, y: q.y, z: q.z + Math.cos(a0) * l }; }      // hemmed in: close enough to be heard through a wall (under 7 m)
    T.why = { bs, q, b, blind: R._.blind(q.x, q.y, q.z, { x: b.x, y: b.y, z: b.z }) };
    const e = XX.enemySys.spawn(o.type || 'huilang', b.x, b.z, { p: 3, rank: 1, prefix: false }); if (!e) return null; T.pins.push({ e, x: b.x, y: b.y, z: b.z, hot: o.hot !== false }); T.pin(); return e; };
  // is the place all right: on ground, not in a solid, not in water
  T.bad = p => { const q = p.rx; if (!q || p.st === 'idle' || p.t0 > 0 || p.boat || p.fixed || p.sit) return null; if (hyp(q.x - p.hx, q.z - p.hz) < (T.emb || .9)) return null; const g = XX.groundY(q.x, q.z, q.y + .7); if (Math.abs(g - q.y) > .55) return ['air', +(g - q.y).toFixed(2)]; if (XX.solid.blocked(q.x, q.z, q.y, .12)) return ['solid']; const low = XX.qingming.inPlain(q.x, q.z) && q.y < XX.qingming.cloudY; if (low ? XX.qingming.waterAt(q.x, q.z) : g < -.2 && XX.world.isWater(q.x, q.z)) return ['water']; return null; };
  T.dist = (p, e) => { const q = p.rx || p; return hyp(q.x - e.x, q.z - e.z); };
  T.at = p => { const q = { x: 0, y: 0, z: 0, yaw: 0 }; p.A.pos(p, q); return q; };
  T.watch = (p, e, sec, stop) => { const seen = [], bads = []; let far = 0, dmin = 99, hero = 99; const t = T.step(sec, () => { if (!seen.includes(p.st)) seen.push(p.st); const b = T.bad(p); if (b && bads.length < 4) bads.push([p.st, ...b, +p.rx.x.toFixed(1), +p.rx.z.toFixed(1)]); if (p.rx && e) { const d = T.dist(p, e); far = Math.max(far, d); dmin = Math.min(dmin, d); } if (p.rx) hero = Math.min(hero, Math.abs(p.rx.y - P.y) < 2 ? hyp(p.rx.x - P.x, p.rx.z - P.z) : 99); if (stop && stop()) return false; }); return { seen, bads, far: +far.toFixed(1), dmin: +dmin.toFixed(1), hero: +hero.toFixed(2), t }; };
  T.sum = (p, w) => ({ name: p.name || p.a && p.a.key, cls: p.cls, st: p.st, ...w });
  T.kill = () => { T.pins.length = 0; XX.debug.clearEnemies(); };
  // the whole story of a mortal: startled, away or in refuge, never in a wall, home again
  T.mortal = (ok, p, n, o) => { o = o || {}; T.emb = o.emb || 0; if (!p) { ok(n + '：找得到這個人', false); return; } const h = T.at(p), e = T.meet(p, o.d || 7, o); if (!e) { ok(n + '：放得下妖物', false); return; }
    const w = T.watch(p, e, o.road ? 26 : 14, () => p.st === 'hide' && p.t > .6), d = p.rx ? T.dist(p, e) : 0, ref = p.rx && R.refuge(p), g = [p.rx && +p.rx.x.toFixed(1), p.rx && +p.rx.z.toFixed(1)], s = T.sum(p, { ...w, d: +d.toFixed(1), ref, g, ...(p.st === 'idle' ? { why: T.why, now: T.at(p), ready: p.A.ready(p), e: [e.alive, e.x, e.y, e.z, e.hp], foe: R.foe(e), n: XX.enemies.length, inL: R.list.includes(p), list: R.list.length, th: R.stats.threats, act: R.act.length, held: T.held.length } : null) }); ok(n + '：先受驚', w.seen.includes('notice'), s);
    if (p.fixed) ok(n + '：原地抱頭', p.st === 'hide' && w.seen.indexOf('flee') < 0, s); else if (p.stay) ok(n + '：只退幾步，仍在原處附近', p.st === 'hide' && hyp(p.rx.x - h.x, p.rx.z - h.z) < 2.4, s); else ok(n + '：跑到十二公尺外或躲好', p.st === 'hide' && (d >= 12 || ref) && w.seen.includes('flee'), s);
    ok(n + '：路上沒有穿牆落水、沒有撞上主角', !w.bads.length && w.hero > .5, s); T.last = p; if (o.keep) return; T.kill(); const w2 = T.watch(p, null, 75, () => p.st === 'idle'); T.draw(1); T.step(.1); const h2 = T.at(p), back = hyp(h2.x - h.x, h2.z - h.z);
    ok(n + '：靜下來後走回去', p.st === 'idle' && w2.t > 5 && w2.seen.includes('return') && !w2.bads.length && (o.road || p.o.walker || back < .8), { ...w2, back }); ok(n + '：放手乾淨', !p.rx && !(p.o && p.o.rx) && !(p.a && p.a.rx) && !(p.it && p.it.rxAway)); };
  T.guard = (ok, p, n, o) => { o = o || {}; if (!p) { ok(n + '：找得到這個人', false); return; } const h = T.at(p), e = T.meet(p, o.d || 8, o); if (!e) { ok(n + '：放得下妖物', false); return; } const w = T.watch(p, e, 4), q = p.rx, face = q ? Math.abs(R._.angd(Math.atan2(e.x - q.x, e.z - q.z), q.yaw)) : 9, s = T.sum(p, { ...w, face, pose: q && q.pose, senior: p.senior });
    ok(n + '：面向妖物擺出守勢', p.st === 'guard' && (face < .25 || p.boat) && q.pose === 'guard', s); ok(n + '：沒有逃，也沒有走遠', q && hyp(q.x - h.x, q.z - h.z) < 2 && !w.seen.includes('flee'), s); T.watch(p, e, 6); ok(n + '：妖物還在就一直守著', p.st === 'guard'); T.kill(); T.step(2.5); ok(n + '：妖物剛走仍戒備', p.st === 'guard', p.st); const w2 = T.watch(p, null, 14, () => p.st === 'idle'); ok(n + '：約四秒後收勢', p.st === 'idle' && w2.t < 12 && hyp(T.at(p).x - h.x, T.at(p).z - h.z) < .3, w2); };
}
const { chromium } = require('playwright');
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
try {
  const page = await br.newPage({ viewport: { width: +(A.w || 640), height: +(A.h || 360) } });
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|fonts\.g|net::ERR_/.test(m.text())) errs.push('console: ' + m.text().slice(0, 700)); });
  page.on('pageerror', e => errs.push('pageerror: ' + String(e.stack || e).slice(0, 600)));
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') });
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 });
  const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f)) return; if (Date.now() - t > ms) throw new Error(m); await sleep(300); } };
  await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 900000, 'boot: loading screen stuck');
  await page.evaluate(() => { const b = document.querySelector('[data-a=new]'); if (b) b.click(); const k = document.querySelector('#xhNewG [data-a=skip]'); if (k) k.click(); });
  await until(() => { try { if (XX.creator && XX.creator.isOpen && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 600000, 'did not reach play');
  await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 300000, 'no frame callback');
  await page.evaluate(q => { __PERF.armClock(); __PERF.seed(7); window.autoQuality = function () { }; if (AQ.lvl) aqApply(0); XX.setQuality(q); XX.setState('play'); XX.debug.setLevel(20); XX.debug.step(60, 1 / 30); XX.setTod && XX.setTod.hold && XX.setTod.hold(true); }, A.q || 'low');
  await page.evaluate(tools); log('in play');
  const part = async (n, f) => { if (n !== 'eval' && !want(n)) return; try { report(n, await page.evaluate(`(async()=>{const T=RT,R=XX.react,P=S.player,O=[],ok=(n,c,x)=>O.push([n,!!c,x]);await (${f})(T,R,P,ok);return O;})()`)); } catch (e) { report(n, [['part ran', false, String(e.message).slice(0, 900)]]); } if (A.shots) { try { await page.evaluate(() => __PERF.syncCanvas && __PERF.syncCanvas()); await page.screenshot({ path: path.join(out, n + '.png'), timeout: 0 }); } catch (e) { /* */ } } };

  await part('names', (T, R, P, ok) => {
    ok('module loaded with all kinds', R && ['fig', 'crowd', 'town', 'townUp', 'life'].every(k => R.adapters[k])); const c = (name, title, look, role) => R.classify({ name, title: title || '', look0: look || '', role: role || '' });
    const M = [['吳貨郎', '貨郎', 'man,ochre'], ['宋知白', '青州知州', 'man,fan'], ['小饅頭', '膳堂幫工', 'boy'], ['蘇木', '丹房藥童', 'boy'], ['陳老獵', '', 'man'], ['甄有財', '趕考的富家子', 'ochre'], ['清玄', '城隍廟廟祝', 'man,staff'], ['無名氏', '', 'man'], ['阿豆', '巷口小乞兒', 'man']]; for (const m of M) ok(m[0] + '是凡人', c(...m) === 'mortal', c(...m));
    for (const m of [['葉紅箋', '內門弟子', 'woman,sect,sword'], ['方老', '掃塔的老人', 'oldman'], ['玄松長老', '', 'man,old'], ['秦芷', '翠微門・藥圃弟子', 'woman,sword'], ['滄溟散人', '東海散修', 'man,sword'], ['', '', 'man,young,sect,sword'], ['青藜長老', '雲夢宗・丹峰長老', 'man,old']]) ok((m[0] || '無名弟子') + '是修仙者', c(...m) === 'cultivator', c(...m));
    for (const m of [['老趙', '守鎮民兵', 'man,spear', 'guard'], ['秦師父', '退隱鏢頭', 'man,staff', 'master'], ['韓鎮', '東門守將', 'man,spear'], ['木犀', '趕考的頭陀', 'staff']]) ok(m[0] + '是練武的人', c(...m) === 'martial', c(...m));
  });
  await part('sect', async (T, R, P, ok) => {
    await T.go(136, -104); for (const n of ['葉紅箋', '柳拂衣']) { const p = await T.wait(p => p.name === n); T.guard(ok, p, n); }
    await T.go(0, -30, 200); XX.world.unsafe.push(T.hole = { x: 0, z: -30, r: 60, on: () => T.open }); T.open = true; { const p = await T.wait(p => p.kind === 'crowd'); T.guard(ok, p, '神道弟子 ' + (p && p.name)); const f = XX.route.build.fig.get(XX.route.build.crowd[p.o]); ok('神道弟子回到原來的站姿', f.anim === 18, f.anim); } T.open = false;
  });
  await part('hunter', async (T, R, P, ok) => { await T.go(-219, -252); const p = await T.wait(p => p.name === '陳老獵', 12); if (!p) { ok('陳老獵此刻不在場（劇情未到）', true); return; } T.mortal(ok, p, '陳老獵', { d: 5 }); });
  await part('town', async (T, R, P, ok) => {
    await T.go(1, -262); XX.world.unsafe.push({ x: 0, z: -280, r: 110, on: () => T.town }); T.town = true; const names = { 挑夫: p => p.o.id === 'porter', 過橋漢: p => p.o.id === 'stroll3', 孩童: p => p.child && p.o.walker, 洗衣婦: p => p.fixed && /洗/.test(p.title), 果販: p => p.o.id === 'fruitSeller', 貨郎: p => p.o.id === 'wu', 書生: p => p.o.id === 'scholar', 女子: p => p.fem && p.o.ambient && !p.stay && !p.fixed && !p.child };
    const ID = { 果販: 'fruitSeller', 貨郎: 'wu', 書生: 'scholar' }; for (const n in names) { if (ID[n]) await T.by(ID[n]); const q = await T.wait(names[n], 10); T.mortal(ok, q, n); T.clear(); } await T.by('zhao'); const z = await T.wait(p => p.name === '老趙', 10); T.guard(ok, z, '守鎮民兵老趙'); T.town = false;
  });
  await part('road', async (T, R, P, ok) => {
    const Q = XX.qingming, w = (u, v) => [Q.O.x - u, v + Q.O.z]; { const [x, z] = w(290, -140); await T.go(x, z); } const near = [];
    for (const [n, f] of [['行路人', p => p.kind === 'life' && p.a.P && !p.load && !p.child && !p.ldr && !p.fol], ['挑擔人', p => p.kind === 'life' && p.a.P && p.load], ['站著的人', p => p.kind === 'life' && !p.a.P && !p.boat && !p.fixed && p.cls === 'mortal']]) { const p = await T.wait(f, 6); if (!p) { ok(n + '（此處沒有）', true); continue; } T.mortal(ok, p, n, { road: 1 }); T.clear(); }
    // a couple or a mother with her child: both run, both come back, side by side again
    let c = null, p = null; const L2 = XX.qzLife.A.filter(a => a.lead && a.P && a.lt > 0 && XX.qzLife.fig.ARCH[a.lead.key]); L2.sort((a, b) => (XX.qzLife.fig.ARCH[b.key].R.id === 'K') - (XX.qzLife.fig.ARCH[a.key].R.id === 'K'));
    for (const a of L2.slice(0, 6)) { XX.debug.tp(a.X + 9, a.Z + 4, 0); for (let i = 0; i < 6; i++) { T.step(.3); T.draw(1); } p = await T.wait(p => p.a === a && p.ldr && p.ldr.A.ready(p.ldr), 6); c = a; if (p) break; }
    if (L2.length) { const l = p && p.ldr; if (!p) ok('結伴的人就緒', false, L2.length); else { const e = T.meet(p, 7), v = T.watch(p, e, 14, () => p.st === 'hide' && l.st === 'hide' && p.t > .5 && l.t > .5); ok('結伴：兩人都躲開', v.seen.includes('flee') && l.st === 'hide', T.sum(p, { ...v, l: l.st })); ok('結伴：路上沒有穿牆落水', !v.bads.length, v.bads); T.kill(); T.step(80, () => p.st !== 'idle' || l.st !== 'idle'); T.draw(2); const d = Math.hypot(c.X - c.lead.X, c.Z - c.lead.Z); ok('結伴：又走在一起', p.st === 'idle' && l.st === 'idle' && d < 2, [p.st, l.st, d]); } } T.clear();
  });
  await part('city', async (T, R, P, ok) => {
    const Q = XX.qingming, w = (u, v) => [Q.O.x - u, v + Q.O.z]; { const [x, z] = w(-222, 26); await T.go(x, z); XX.world.unsafe.push({ x, z, r: 160, on: () => T.city }); } T.city = true;
    { const p = await T.wait(p => p.name === '柳半聞', 20); T.mortal(ok, p, '說書人柳半聞'); if (p) { const it = XX.playerFx.interactables.find(i => i.id === 'qzc_liu'); ok('柳半聞的交談仍在原處', it && !it.rxAway && !it.off); } } T.clear();
    { R.treeCache(); const p = T.find(p => { if (p.kind !== 'life' || p.fixed || p.a.P || p.boat) return false; const q = T.at(p); return Number.isNaN(R.walk(q.x, q.z, q.y, .3)); }); if (p) T.mortal(ok, p, '貼著攤子站的人', { emb: 1.7 }); T.clear(); }
    { const p = await T.wait(p => p.name === '鐵寒山', 20); T.guard(ok, p, '總捕頭鐵寒山'); } T.clear(); { const p = await T.wait(p => p.kind === 'life' && !p.fixed && !p.boat && p.cls === 'mortal' && !p.ldr && !p.fol, 6); T.mortal(ok, p, '城裡的行人', { road: 1 }); T.clear(); }
    { const a = XX.qzLife.A.find(a => a.key === 'guard' && !a.P), x = Q.O.x - a.x, z = a.z + Q.O.z, y = a.y + Q.O.y; await T.go(x + 1, z + 5, y); XX.world.unsafe.push({ x, z, r: 60, on: () => T.city }); const p = await T.wait(p => p.a === a, 12); if (!p) ok('城頭守卒就緒', false); else { T.meet(p, 5); T.step(3); ok('城頭守卒：高出八公尺，不理城下的妖物', p.cls === 'martial' && p.st === 'idle' && !p.a.rx, p.st); } }
  });
  await part('calm', async (T, R, P, ok) => {
    await T.go(136, -104); const p = await T.wait(p => p.name === '葉紅箋'), q = T.at(p); const none = (n, f) => { const e = f(); T.step(4); ok(n + '：沒有人理會', !R.act.length && p.st === 'idle', [R.act.length, p.st]); T.clear(); return e; };
    const put = (t, o, set) => () => { const e = T.meet(p, 6, { type: t, hot: false }); if (e) Object.assign(e, set || {}); return e; }; const hare = Object.keys(XX.enemySys.types).find(k => XX.enemySys.types[k].mundane); ok('有野兔可試', !!hare, hare);
    none('野兔', () => { const e = XX.enemySys.spawn(hare, q.x + 5, q.z, { p: 1 }); if (e) { e.mundane = true; T.pins.push({ e, x: q.x + 5, z: q.z, y: q.y }); } return e; }); none('木人樁', put('huilang', 0, { dummy: true })); none('不還手的東西', put('huilang', 0, { passive: true })); none('對練的人', put('huilang', 0, { rival: true })); none('認輸的敵人', put('huilang', 0, { yielded: true }));
    { const e = T.meet(p, 6); T.step(2); const g = p.st; e.alive = false; T.pins.length = 0; XX.debug.clearEnemies(); T.step(9); ok('倒下的敵人不再算數', g === 'guard' && p.st === 'idle', [g, p.st]); }
    { const e = T.meet(p, 40); if (e) { e.x = q.x + 30; T.pins[0].x = q.x + 30; T.pins[0].z = q.z; T.step(2); ok('三十公尺外的妖物太遠', p.st === 'idle', p.st); } T.clear(); }
  });
  await part('talk', async (T, R, P, ok) => {
    await T.go(1, -262); if (!T.townHole) XX.world.unsafe.push(T.townHole = { x: 0, z: -280, r: 110, on: () => T.town2 }); T.town2 = true; await T.by('wu'); const p = await T.wait(p => p.o.id === 'wu'); if (!p) { ok('貨郎在', false); return; }
    XX.debug.tp(p.x - 1.8, p.z, 0); T.step(.5); XX.town.face('wu', P.x, P.z, 30); T.meet(p, 7, { hot: false }); T.step(3); ok('正在說話的人不受驚', p.st === 'idle', p.st); XX.town.face('wu', P.x, P.z, 0); T.step(2.5); ok('說完話才反應', p.st !== 'idle', p.st); ok('貨郎仍構得著', Math.hypot(p.rx.x - p.o.x, p.rx.z - p.o.z) < 2.4 && !p.o.rxAway);
    XX.ui.talk({ id: 'rt', seal: '試', name: p.name, title: '', text: '……', choices: [{ label: '離開', leave: true, act: () => null }] }); T.step(.1); if (XX.ui.talkOpen()) ok('對話一開，那個人立刻恢復原狀', p.st === 'idle' && !p.o.rx, p.st); else ok('戰鬥中對話被擋下（原有規則）', true); T.clear(); for (let i = 0; i < 6; i++) { T.step(1); if (XX.ui.talkOpen()) XX.ui.talkClose(); XX.setState('play'); }
    { await T.by('stroll3'); const w = await T.wait(p => p.o.id === 'stroll3', 10); if (w) { T.meet(w, 6); T.step(5); const it = w.o; ok('跑開的人暫時不能攀談', w.rx && Math.hypot(w.rx.x - it.x, w.rx.z - it.z) > 1.6 && it.rxAway === true, [w.st, it.rxAway]); const w0 = it.x; T.step(2); ok('他原來的路線停著等他', it.x === w0); } } T.clear();
    { await T.by('stroll3'); const w = await T.wait(p => p.o.id === 'stroll3', 10); const s = XX.saga, g = { fight: { fig: { name: w.name } } }; const d = Object.getOwnPropertyDescriptor(s, 'fight'); Object.defineProperty(s, 'fight', { configurable: true, get: () => g.fight }); T.meet(w, 6); T.step(3); ok('護送中的人不受影響', w.st === 'idle', w.st); Object.defineProperty(s, 'fight', d); } T.clear(); T.town2 = false;
  });
  await part('leave', async (T, R, P, ok) => {
    await T.go(1, -262); if (!T.townHole) XX.world.unsafe.push(T.townHole = { x: 0, z: -280, r: 110, on: () => T.town2 }); T.town2 = true; await T.wait(p => p.o.id === 'stroll3', 10); const L = T.list().filter(p => p.kind.startsWith('town')).slice(0, 30); let k = 0; for (const p of L) if (k < 3 && p.A.ready(p) && p.st === 'idle' && !p.fixed) { T.meet(p, 6); k++; T.step(.2); } T.step(3); const n = R.act.length, who = R.act.slice(); ok('好幾個人在逃', n >= 3, n);
    XX.debug.tp(0, -14, 0); T.step(1); ok('離開之後沒有人還在反應', !R.act.length && who.every(p => !p.rx && !(p.o && p.o.rx) && p.st === 'idle' && !(p.it && p.it.rxAway)), R.act.length); T.kill(); T.town2 = false; T.step(1); await T.go(1, -262); const l = T.list(); ok('回來時人人都在原位', l.length > 5 && l.every(p => p.st === 'idle')); ok('名單沒有無限增長', R.list.length <= 420);
    T.town2 = true; { const p = await T.wait(p => p.o.id === 'stroll3', 10); T.meet(p, 6); T.step(2); T.raw = true; XX.setState('title'); T.step(.2); T.raw = false; ok('回到標題畫面時全部放手', !R.act.length); XX.setState('play'); } T.clear(); T.town2 = false;
  });
  await part('cost', async (T, R, P, ok) => {
    const Q = XX.qingming, x = Q.O.x + 222, z = 26 + Q.O.z; await T.go(x, z); XX.world.unsafe.push({ x, z, r: 160, on: () => T.city2 }); T.city2 = true; const real = __PERF.realNow, M = (n, set) => { T.pin(); const t = []; for (let i = 0; i < n; i++) { T.pin(); const a = real(); R.tick(1 / 40); t.push(real() - a); } t.sort((a, b) => a - b); return { mean: +(t.reduce((a, b) => a + b) / n).toFixed(3), p95: +t[(n * .95) | 0].toFixed(3), max: +t[n - 1].toFixed(2) }; };
    const idle = M(400); const l = T.list(), n = l.length; for (let i = 0; i < 6; i++) { const p = l[(i * 13) % n]; if (p) T.meet(p, 7); } const busy = M(600), act = R.act.length; ok('沒有敵人時幾乎不花時間', idle.mean < .05, idle); ok('城裡六隻妖物，' + n + ' 人在附近，' + act + ' 人在反應：平均不到 1.5 毫秒', busy.mean < 1.5, busy); console.log('cost', JSON.stringify({ n, act, idle, busy })); T.report = { n, act, idle, busy }; ok('同時反應的人數有上限', act <= R.cfg.all, act); T.clear(); T.city2 = false;
  });
  if (A.eval) await part('eval', fs.readFileSync(A.eval, 'utf8'));
  const xe = await page.evaluate(() => XX.errors.map(e => e.label + ': ' + e.error.slice(0, 400))); for (const e of xe) errs.push(e); if (want('cost')) console.log('  cost ' + JSON.stringify(await page.evaluate(() => RT.report || null)));
} catch (e) { bad++; console.log('FAIL ' + (e.stack || e)); }
await br.close().catch(() => { }); free(); if (tmp) try { fs.unlinkSync(tmp); } catch (e) { /* */ }
for (const e of [...new Set(errs)].slice(0, 12)) { bad++; console.log('  ERROR ' + e); }
log(`${good} ok, ${bad} failed`); process.exit(bad ? 1 : 0);
