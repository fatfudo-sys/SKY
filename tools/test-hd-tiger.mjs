#!/usr/bin/env node
// Automatic test of 山君尋子 (src/xx/99-hd-3-tiger-*.js; docs/modules/hd-tiger.md).
//   node tools/test-hd-tiger.mjs [--file built.html] [--out DIR] [--only rules,fight,…] [--eval part.js] [--dpr 2 --w 1280 --h 720 --q high] [--shots] [--v]      exit 1 when a check fails
// The clock is virtual and the simulation is stepped by hand; whole events are played from the first note to the last.
// Parts: rules (when it may come, places) · fight (six meetings, helpers) · burst (cannot be killed) · lose · people (fright, lines) · clues · cub · reunion (film, keepsake, sightings, short round) · save · cost
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
const A = {}; { const v = process.argv.slice(2); for (let i = 0; i < v.length; i++) { const k = v[i].replace(/^--/, ''); if (k === 'shots' || k === 'v') A[k] = true; else A[k] = v[++i]; } }
const out = path.resolve(A.out || path.join(os.tmpdir(), 'sky-hd-tiger')); fs.mkdirSync(out, { recursive: true });
const only = A.only ? A.only.split(',') : null, want = p => !only || only.includes(p), sleep = ms => new Promise(r => setTimeout(r, ms));
let file = A.file ? path.resolve(A.file) : null, tmp = null;
if (!file) { tmp = file = path.join(os.tmpdir(), `sky-hd-tiger-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
const SL = path.join(os.tmpdir(), 'sky-look-slots'); fs.mkdirSync(SL, { recursive: true }); let slot = null;
const alive = p => { try { process.kill(p, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
while (!slot) { for (let i = 0; i < 2 && !slot; i++) { const f = path.join(SL, 's' + i); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; } catch (e) { try { const p = +fs.readFileSync(f, 'utf8'); if (p && !alive(p)) fs.unlinkSync(f); } catch (e2) { /* */ } } } if (!slot) await sleep(900); }
const free = () => { try { if (slot) fs.unlinkSync(slot); } catch (e) { /* */ } slot = null; }; process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); });
let bad = 0, good = 0; const t0 = Date.now(), errs = [], log = s => console.log(`[tiger ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
const report = (part, L) => { log(part); for (const [n, ok, x] of L) { if (ok) good++; else bad++; console.log((ok ? '  ok   ' : '  FAIL ') + n + (ok && !A.v || x === undefined ? '' : '  → ' + JSON.stringify(x))); } };

function tools() {
  const P = S.player, PL = XX.player, T = window.HTT = {};
  T.draw = n => { for (let i = 0; i < (n || 1); i++) { S.cam.pitch += i & 1 ? 1e-6 : -1e-6; __PERF.frame(16); } };
  T.pin = () => { if (XX.state !== 'play' && !T.raw) { if (XX.ui.talkOpen()) XX.ui.talkClose(); XX.setState('play'); } };
  T.step = (sec, f) => { const n = Math.round(sec * 30); for (let i = 0; i < n; i++) { T.pin(); XX.debug.step(1, 1 / 30); if (f && f(i / 30) === false) return i / 30; } return sec; };
  T.rest = () => new Promise(r => setTimeout(r, 5));
  T.go = async (x, z, n) => { XX.debug.clearEnemies(); XX.enemySys.tune.spawner = false; XX.debug.tp(x, z, 0); XX.debug.setTod(10); PL.hp = PL.hpMax; for (let i = 0; i < (n || 6); i++) { T.step(.5); T.draw(1); await T.rest(); } };
  T.cam = (yaw, pitch, dist) => { S.cam.yaw = yaw; S.cam.pitch = pitch; S.cam.dist = dist; };
  T.fake = (o, k, v, f) => { const d = Object.getOwnPropertyDescriptor(o, k); Object.defineProperty(o, k, { value: v, configurable: true, writable: true }); try { return f(); } finally { if (d) Object.defineProperty(o, k, d); else delete o[k]; } };
  T.left = () => XX.enemies.filter(e => e.alive && e.hd).length;
  T.reset = () => { const H = XX.hdTiger; if (H.film) H.q.endFilm(true); H.stop(); H.q.clear(); H._key = ''; XX.debug.clearEnemies(); XX.save.set('hdtiger_v1', null); H.D(); PL.hp = PL.hpMax; T.step(.6); H.D().left = 900; };
  // one whole meeting: walk up, fight at `rate` (1 = two per cent of its life a second), let it go
  T.fight = async (place, rate) => { const H = XX.hdTiger, err = H.start({ force: true, place }); if (err) return { err }; const V = H.ev, e = V.e, mv = new Set(), walk = t => { const a = t * .5, r = 5.5 + 4 * Math.sin(t * .8), x = V.pl.x + Math.sin(a) * r, z = V.pl.z + Math.cos(a) * r, l = Math.hypot(x - P.x, z - P.z), k = l > 25 ? 1 : Math.min(1, .2 / (l || 1)), y = H.clear(P.x + (x - P.x) * k, P.z + (z - P.z) * k, V.pl.y, .3); if (y === y) { P.x += (x - P.x) * k; P.z += (z - P.z) * k; P.y = y; } }, r = { k: V.k, hp: e.hpMax, atk: e.atk, maxHelp: 0, bad: 0, badW: [], hits: 0 }, h0 = PL.hpMax; walk(0); T.step(2.5); XX.enemySys.aggro(e); T.step(.1); let last = PL.hp, i = 0;
    for (; i < 500 && V.st === 'fight'; i++) { T.step(.4, u => { walk(V.ft); if (e.cur && e.state === 'windup') mv.add(e.cur.id); if (PL.hp < last - 1) r.hits += (last - PL.hp) / h0; PL.hp = PL.hpMax; last = PL.hp; r.maxHelp = Math.max(r.maxHelp, V.mobs.filter(m => m.alive).length); if (V.st === 'fight' && (XX.world.town.lotAt(e.x, e.z, -.2) || XX.world.isWater && XX.world.isWater(e.x, e.z) && e.y < .1)) { r.bad++; if (r.badW.length < 4) r.badW.push([+e.x.toFixed(1), +e.y.toFixed(1), +e.z.toFixed(1), e.cur && e.cur.id]); } }); XX.combat.damageEnemy(e, e.hpMax * .008 * rate, { kind: 'debug' }); if (V.mobs.length && i % 12 === 0) { const m = V.mobs.find(m => m.alive); if (m) XX.combat.damageEnemy(m, 1e9, { kind: 'debug' }); } if (i % 10 === 0) { T.draw(1); await T.rest(); } }
    r.t = +V.ft.toFixed(1); r.won = !!V.won; r.moves = [...mv]; r.dead = PL.dead; r.hits = +r.hits.toFixed(2); T.step(18, () => !!H.ev || XX.enemies.some(m => m.alive && m.hd)); r.gone = !H.ev; r.got = V.got ? V.got.length : 0; return r; };
  // one creature alone on a plain ground: pose, seconds, view
  T.body = async (id, act, sec, o) => { const B = XX.beasts, b = B.create(id, 'grown', { x: 0, y: 0, z: 0 }); XX.mobKit.want(id); for (let i = 0; i < 400 && !b.ready; i++) { T.step(.034); T.draw(1); await T.rest(); } b.hide = true; b.set(act); for (let t = 0; t < sec; t += 1 / 30) { if (o.v) b.z += o.v / 30; b.tick(1 / 30); } const d = B.defs[id], r = B.render([b], Object.assign({ w: 1100, h: 800, size: d.frame.size, at: [b.x, d.frame.y, b.z], yaw: .7, pitch: .12, bg: [.62, .66, .62, 1] }, o)); b.dispose(); if (!r) return false; const c = document.createElement('canvas'); c.width = r.w; c.height = r.h; const x = c.getContext('2d'), m = x.createImageData(r.w, r.h); for (let y = 0; y < r.h; y++) m.data.set(r.data.subarray((r.h - 1 - y) * r.w * 4, (r.h - y) * r.w * 4), y * r.w * 4); x.putImageData(m, 0, 0); await __save(o.name || id + '_' + act, c.toDataURL()); return true; };
}
const { chromium } = require('playwright');
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
try {
  const page = await br.newPage({ viewport: { width: +(A.w || 640), height: +(A.h || 360) }, deviceScaleFactor: +(A.dpr || 1) });
  page.on('console', m => { if (m.type() === "log" && process.env.CL) console.log(m.text().slice(0, 6000)); if (m.type() === 'error' && !/Failed to load resource|fonts\.g|net::ERR_/.test(m.text())) errs.push('console: ' + m.text().slice(0, 700)); });
  page.on('pageerror', e => errs.push('pageerror: ' + String(e.stack || e).slice(0, 600)));
  await page.exposeFunction('__pic', async n => { await page.evaluate(() => __PERF.syncCanvas && __PERF.syncCanvas()); await page.screenshot({ path: path.join(out, n + '.png'), timeout: 0 }); });
  await page.exposeFunction('__save', (n, u) => fs.writeFileSync(path.join(out, n + '.png'), Buffer.from(u.split(',')[1], 'base64')));
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') });
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 });
  const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f)) return; if (Date.now() - t > ms) throw new Error(m); await sleep(300); } };
  await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 900000, 'boot: loading screen stuck');
  await page.evaluate(() => { const b = document.querySelector('[data-a=new]'); if (b) b.click(); const k = document.querySelector('#xhNewG [data-a=skip]'); if (k) k.click(); });
  await until(() => { try { if (XX.creator && XX.creator.isOpen && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 120000, 'did not reach play');
  await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, 'no frame callback');
  await page.evaluate(q => { __PERF.armClock(); __PERF.seed(7); window.autoQuality = function () { }; if (AQ.lvl) aqApply(0); XX.setQuality(q); XX.setState('play'); XX.debug.setLevel(20); XX.debug.step(60, 1 / 30); XX.setTod && XX.setTod.hold && XX.setTod.hold(true); }, A.q || 'low');
  await page.evaluate(tools); log('in play');
  const part = async (n, f) => { if (n !== 'eval' && (A.eval || !want(n))) return; try { report(n, await page.evaluate(`(async()=>{const T=HTT,H=XX.hdTiger,P=S.player,O=[],ok=(n,c,x)=>O.push([n,!!c,x]);await (${f})(T,H,P,ok);return O;})()`)); } catch (e) { report(n, [['part ran', false, String(e.message).slice(0, 900)]]); } if (A.shots) { try { await page.evaluate(() => __PERF.syncCanvas && __PERF.syncCanvas()); await page.screenshot({ path: path.join(out, n + '.png'), timeout: 0 }); } catch (e) { /* */ } } };

  const fresh = () => page.evaluate(() => { const s = XX.townLife.state; s.main = 9; s.sect = 1; if (XX.intrude) { XX.intrude.stop(); XX.intrude.on = false; } });
  await fresh();
  await part('rules', async (T, H, P, ok) => {
    await T.go(-6, -286, 8); T.reset(); const d = H.D(), PL = XX.player; ok('一開始什麼都沒有', d.ph === 'wait' && !d.run && !H.ev, d); ok('修為夠、教學做完就可以', H.able() && !H.why(), [H.power(), H.why()]);
    const L = H.places.map(q => [q.id, !!H.spot(q), q.x, q.y, q.z]); ok('鎮上四周至少七處，處處站得住', L.length >= 7 && L.every(q => q[1]), L); ok('不在屋裡、不在水裡', H.places.every(q => !XX.world.town.lotAt(q.x, q.z, .5) && !(XX.world.isWater && XX.world.isWater(q.x, q.z) && q.y < .4)));
    const main = ['elder', 'qin', 'awu', 'xu', 'zhou', 'ye', 'wu', 'lian', 'qian', 'xubo', 'zhao', 'boatman', 'shenShen']; let nm = 99, who = ''; for (const q of H.places) for (const n of XX.world.town.npcs) if (main.includes(n.id)) { const l = Math.hypot(n.x - q.x, n.z - q.z); if (l < nm) { nm = l; who = n.id + '@' + q.id; } } ok('離辦事的人十公尺以上', nm > 10, [nm, who]);
    { let s = 99; for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) s = Math.min(s, Math.hypot(L[i][2] - L[j][2], L[i][4] - L[j][4])); ok('彼此隔得開', s > 18, s); }
    const why = []; const t = (n, o, k, v) => { const r = T.fake(o, k, v, () => H.why(true)); why.push([n, r]); }; t('劇情', XX.saga || {}, 'fight', {}); if (XX.boat) t('飛舟', XX.boat, 'film', {}); if (XX.route && XX.route.life) t('比試', XX.route.life, 'duel', () => ({})); if (XX.tower) t('塔', XX.tower, 'busy', () => true); if (XX.worldBoss) t('世界首領', XX.worldBoss, 'boss', () => ({ x: P.x, z: P.z + 60 })); if (XX.interior) t('室內', XX.interior, 'busy', true); ok('大事進行中都不發生', why.length >= 5 && why.every(q => q[1]), why);
    ok('凡人與初學者不會遇上', !T.fake(XX.realm, 'P', () => 1.4, () => H.able()) && !T.fake(XX.realm, 'isMortal', () => true, () => H.able()));
    d.left = 2; H.stop(); T.step(4); ok('在鎮上待滿時間就來', !!H.ev, H.state()); const p1 = H.ev && H.ev.pl.id; ok('地圖上有記號', XX.townLife.markers().some(m => m.kind === 'yao' && /霜脊山君/.test(m.name))); ok('不在玩家臉上出現', H.ev && Math.hypot(H.ev.pl.x - P.x, H.ev.pl.z - P.z) > 19); ok('小妖物不會同時來', !!(XX.intrude && XX.intrude.why())); ok('不分享給其他玩家', H.ev.e.solo && H.ev.e.noKill);
    const seen = new Set([p1]); H.stop(); for (let i = 0; i < 14; i++) { H.D().ph = 'hunt'; if (!H.start({ force: true })) { seen.add(H.ev.pl.id); const w = H.D().last; if (w.length > 1 && w[w.length - 1] === w[w.length - 2]) ok('接連兩次同一處', false, w); H.stop(); } } ok('每次換地方', seen.size >= 5, [...seen]);
    H.start({ force: true, place: 'garden' }); T.fake(XX.saga || {}, 'fight', {}, () => T.step(1.2)); ok('劇情一開打，牠就讓開', !H.ev && !T.left(), H.state()); ok('讓開不算輸贏', H.D().n === 0 && H.D().lose === 0); T.reset();
    P.x = 160; P.z = 160; H.D().left = 1; T.step(4); ok('離鎮太遠，時間不走', !H.ev && H.D().left === 1); void PL;
  });
  await part('fight', async (T, H, P, ok) => {
    const PL = XX.player; await T.go(-44, -270, 6); T.reset(); const R = []; let lastHp = 0;
    for (let n = 1; n <= 6; n++) { P.x = -44; P.z = -270; P.y = XX.groundY(P.x, P.z, 4); PL.hp = PL.hpMax; const r = await T.fight(n === 1 ? 'garden' : ['west', 'garden', 'road'][n % 3], n > 3 ? .7 : 1.2); if (r.err) { ok('第' + n + '場開始', false, r.err); return; } R.push(r); ok('第 ' + n + ' 場：打退、自己離開、沒有死', r.won && r.gone && !r.dead, r); ok('第 ' + n + ' 場：氣血比上一場高', r.hp > lastHp, [r.hp, lastHp]); lastHp = r.hp; ok('第 ' + n + ' 場：助陣的不超過上限', r.maxHelp <= 3 && r.maxHelp >= 1, r.maxHelp); ok('第 ' + n + ' 場：收乾淨', !T.left()); }
    const mv = R.map(r => r.moves); ok('每一場多一招', ['tail', 'twin', 'rend', 'vault', 'wail'].every((m, i) => !mv.slice(0, i + 1).some(L => L.includes(m)) && mv.slice(i + 1).some(L => L.includes(m))), mv); ok('一場比一場久一點，但不拖', R[0].t > 12 && R.every(r => r.t < 170), R.map(r => r.t)); ok('沒有出界、進屋、落水', R.every(r => r.bad < 5), R.map(r => r.badW)); ok('每場都有所得', R.every(r => r.got >= 2)); ok('第六場之後開始找小虎', H.D().ph === 'seek', H.D());
  });
  await part('burst', async (T, H, P, ok) => {
    await T.go(-44, -270, 5); T.reset(); H.start({ force: true, place: 'garden' }); T.step(3); const V = H.ev, e = V.e; XX.enemySys.aggro(e); T.step(.2); const h0 = e.hp; XX.combat.damageEnemy(e, 1e9, { kind: 'debug' }); ok('一擊打不死', e.alive && e.hp > e.hpMax * .8, e.hp / e.hpMax); let t = 0; for (; t < 60 && V.st === 'fight'; t++) T.step(.5, () => { XX.player.hp = XX.player.hpMax; XX.combat.damageEnemy(e, 1e9, { kind: 'debug' }); }); ok('再強也要十幾秒', t * .5 > 12 && V.won, [t * .5, h0]); T.step(16, () => !!H.ev); ok('仍然活著離開', !H.ev && H.D().n === 1, H.state());
    H.D().n = 0; H.D().ph = 'hunt'; H.start({ force: true, place: 'west' }); T.step(3); { const V = H.ev, e = V.e; XX.enemySys.aggro(e); T.step(.3); for (let i = 0; i < 400 && V.st === 'fight'; i++) T.step(.2, () => { XX.player.hp = XX.player.hpMax; XX.combat.damageEnemy(e, 5, { dot: true, element: 'poison_yin' }); }); ok('中毒流血也打不死', e.alive && e.hp >= 1); } H.stop();
  });
  await part('lose', async (T, H, P, ok) => {
    const PL = XX.player; await T.go(-44, -270, 5); T.reset(); H.start({ force: true, place: 'garden' }); T.step(3); const V = H.ev; XX.enemySys.aggro(V.e); T.step(.3); const st0 = PL.stones, bag0 = JSON.stringify(XX.townLife.state.bag), ex0 = PL.exp; PL.hp = 3; XX.combat.damagePlayer(1e6, { from: V.e }); ok('最後一爪停住：玩家沒有倒下', !PL.dead && PL.hp > PL.hpMax * .3, PL.hp); ok('什麼都沒有少', PL.stones === st0 && JSON.stringify(XX.townLife.state.bag) === bag0 && PL.exp === ex0); ok('牠轉身離開', V.st === 'leave'); T.step(16, () => !!H.ev); ok('之後再來，還是同一場', H.D().n === 0 && H.D().ph === 'hunt' && H.D().left > 30 && H.D().left < 130 && !T.left(), H.state());
    H.start({ force: true, place: 'garden' }); T.step(3); XX.enemySys.aggro(H.ev.e); T.step(.5); const hp0 = PL.hp; P.x += 42; T.step(6, () => { P.x = V.pl.x + 45; P.z = V.pl.z + 8; P.y = XX.groundY(P.x, P.z, 4); }); ok('跑遠了牠不追', H.ev && H.ev.st === 'on' && !H.ev.e.aggro && H.ev.e.dist > 20, [H.ev && H.ev.st, H.ev && H.ev.e.dist]); void hp0; H.stop();
  });
  await part('people', async (T, H, P, ok) => {
    const R = XX.react; await T.go(-30, -238, 14); T.reset(); H.start({ force: true, place: 'west' }); T.step(3); const V = H.ev, st = new Set(); let near = 0; for (let i = 0; i < 12; i++) { T.step(1, () => { XX.player.hp = XX.player.hpMax; for (const p of R.act) st.add(p.st); }); T.draw(1); await T.rest(); } ok('附近的人受驚走避', st.has('flee') || st.has('hide') || st.has('notice'), [...st]); ok('山君不追人', V.st === 'on' && !V.e.aggro, V.st); void near; H.stop();
    const S1 = ['h0', 'h1', 'h2', 'h3', 'h4', 'h5', 'seek', 'bring', 'thanks', 'again', 'peace'], seen = []; const d = H.D(); for (let i = 0; i < 6; i++) { d.ph = 'hunt'; d.n = i; seen.push(H.lineOf('陳老獵')); ok('鎮民第 ' + i + ' 段有話說', H.lineOf('沈嬸').length > 6); } d.ph = 'seek'; seen.push(H.lineOf('陳老獵')); d.ph = 'bring'; seen.push(H.lineOf('陳老獵')); ok('陳老獵每一步說的都不同', new Set(seen).size === 8 && seen.every(t => t.length > 12), seen.length); void S1;
    T.reset(); d.ph = 'hunt'; const D2 = H.D(); D2.ph = 'hunt'; D2.n = 2; XX.ui.talk({ seal: '陳', name: '陳老獵', title: '', text: '試', choices: [{ label: '保重', act: () => null, pri: true }] }); const L = [...document.querySelectorAll('#xh button, #xh .c, #xh [data-i], body *')].filter(e => !e.children.length && e.textContent.includes('山君的事')); ok('對話裡多一條「山君的事」', L.length > 0); XX.ui.talkClose(); T.pin();
  });
  await part('clues', async (T, H, P, ok) => {
    await T.go(-6, -286, 5); T.reset(); const d = H.D(); d.ph = 'seek'; d.n = 6; d.last = ['garden']; T.step(1.5); const Q = H.q; ok('四處線索、小虎與山君都在', Q.live && Q.live.length === 4 && Q.cub && Q.dad, [Q.live && Q.live.length]); if (!Q.live) return;
    const pos = Q.live.map(o => [o.id, +o.x.toFixed(1), +o.y.toFixed(1), +o.z.toFixed(1), +(XX.groundY(o.x, o.z, o.y + 1) - o.y).toFixed(2), !!XX.world.town.lotAt(o.x, o.z, .1)]); ok('線索放在地上，不在屋裡', pos.every(p => Math.abs(p[4]) < .12 && !p[5]), pos); ok('地圖先標出第一處', XX.townLife.markers().filter(m => m.kind === 'quest' && /山君/.test(m.name)).length === 1);
    for (const o of Q.live.slice().reverse()) { P.x = o.x + 1.2; P.z = o.z; P.y = o.y; T.step(.5); const c = XX.playerFx.currentInteractable(); ok(o.id + '：走近可以察看', c && /^hdClue/.test(c.id), c && c.id); if (c) { c.onInteract(); ok(o.id + '：有一段話', XX.ui.talkOpen()); XX.ui.talkClose(); T.pin(); } } ok('倒著找也算數', d.clue === 15, d.clue);
    const t = H.think(); ok('三個去處可選', t.choices.length === 3, t.choices.map(c => c.label)); const no = t.choices[0].act(); ok('猜錯可以重來', no.choices.length >= 1 && no.choices[0].act().choices.length === 3); ok('猜對後地圖標出小虎', (t.choices[1].act(), XX.townLife.markers().some(m => /小虎/.test(m.name))));
    d.clue = 0; d.told = 0; d.ht = 200; T.step(.6); d.clue = 1; ok('找太久，下一處會標出來', XX.townLife.markers().some(m => /線索/.test(m.name || ''))); ok('問人有提示', H.hint().length > 6);
  });
  await part('cub', async (T, H, P, ok) => {
    await T.go(-120, -262, 5); const PL = XX.player; T.reset(); const d = H.D(); d.ph = 'seek'; d.n = 6; d.last = ['garden']; T.step(1); const Q = H.q; for (let i = 0; i < 3; i++) { d.cub = i; T.step(.6); const c = Q.cub; P.x = c.x + 1.6; P.z = c.z + .6; P.y = c.y; XX.debug.clearEnemies(); T.step(.6); const k = XX.playerFx.currentInteractable(); ok('小虎待的地方 ' + i + ' 走得到', k && k.id === 'hdCub' && !XX.solid.blocked(P.x, P.z, P.y, .3), [k && k.id, c.x, c.y, c.z]); }
    d.cub = 0; T.step(.6); { const c = Q.cub; P.x = c.x + 1.6; P.z = c.z + .6; P.y = c.y; T.step(.6); } Q.cub.shy = 0; Q.coax(); ok('哄小虎有得選', XX.ui.talkOpen()); XX.ui.talkClose(); T.pin(); Q.freed(); ok('解開後跟著走', H.D().ph === 'bring' && Q.cub.st === 'follow', H.state());
    let far = 0, bad = 0; const y = XX.solid; for (let i = 0; i < 40; i++) { P.x += .16 * 6; T.step(.18, () => { P.y = XX.groundY(P.x, P.z, P.y + 1); PL.hp = PL.hpMax; }); const b = Q.cub.b; far = Math.max(far, Math.hypot(b.x - P.x, b.z - P.z)); if (y.blocked(b.x, b.z, b.y, .1)) bad++; if (H.film) break; } ok('跟得上、不穿牆', far < 20 && bad < 4, [far, bad]); XX.debug.tp(-6, -286, 0); T.step(2); ok('傳送之後牠自己跟上來', Math.hypot(Q.cub.b.x - P.x, Q.cub.b.z - P.z) < 12, [Q.cub.b.x, Q.cub.b.z]);
    Q.cub.carry = true; T.step(1); ok('抱得起來', Math.hypot(Q.cub.b.x - P.x, Q.cub.b.z - P.z) < 1 && Q.cub.b.y > P.y + .6);
  });
  await part('reunion', async (T, H, P, ok) => {
    const PL = XX.player; await T.go(-84, -258, 6); T.reset(); const d = H.D(); d.ph = 'bring'; d.n = 6; const it = H.q.ITEM; T.step(1); T.step(6, () => !H.film); ok('走近就演', !!H.film, [H.q.dad && [H.q.dad.x, H.q.dad.z], P.x, P.z]); if (!H.film) return; ok('一開演就已經記帳', H.D().ph === 'rest' && H.D().run === 1); const F = H.film; let bad = 0; const dead0 = PL.dead; for (let i = 0; i < 30 && H.film; i++) { T.step(1, () => { if (!H.film) return false; if (Math.abs(XX.groundY(F.b.x, F.b.z, F.b.y + 1) - F.b.y) > .4) bad++; }); await T.rest(); T.draw(1); } await new Promise(r => setTimeout(r, 1200)); T.step(.3); ok('演完、鏡頭還給玩家', !H.film && !XX.cam.staged && !XX.move.locks.hdTiger, [!!H.film, XX.cam.staged]); ok('兩隻都踩在地上', bad < 5, bad); ok('霜毫結收進行囊', XX.townLife.has(it) === 1 && H.D().keep === 1); XX.combat.recalc(); ok('不留身體', !XX.beasts.list.length, XX.beasts.list.map(b => b.kind)); void dead0;
    ok('遠遠看得到牠們', H.pair(true) && !!H.pairNow()); const q = H.pairNow(); P.x = q.a.x + 40; P.z = q.a.z; P.y = XX.groundY(P.x, P.z, 9); T.step(5); P.x = q.a.x + 12; P.z = q.a.z; P.y = XX.groundY(P.x, P.z, 9); T.step(40, () => !!H.pairNow()); ok('走近了牠們便回林子', !H.pairNow());
    d.days = 1; XX.emit('newDay', 5); T.step(1); ok('隔幾天小虎又跑出去', H.D().ph === 'wait' && H.goal() === 3, H.D()); H.D().left = 0; await T.go(-44, -270, 3); H.stop(); const w = []; for (let n = 1; n <= 3; n++) { P.x = -44; P.z = -270; PL.hp = PL.hpMax; const r = await T.fight('garden', 1.5); w.push([r.won, r.k]); } ok('短的一輪：三場', w.every(x => x[0]) && H.D().ph === 'seek', [w, H.D()]); T.step(1); ok('兩處線索', H.q.live && H.q.live.length === 2); H.D().wn = 2; H.D().wk = Math.floor((Date.now() / 864e5 + 3) / 7); ok('每七天的整份謝禮有上限', !H.fullPay());
  });
  await part('save', async (T, H, P, ok) => {
    const bad = [null, 0, 'x', [], {}, { ph: 9, n: -4, run: 'a', left: 'b', last: 5, clue: 1e9 }, { ph: 'seek', n: 99, last: [1, 2] }, { v: 1, ph: 'hunt', n: 3, left: NaN, keep: 'yes' }]; const r = bad.map(b => H._.clean(b)); ok('壞掉的存檔都救得回來', r.every(d => ['wait', 'hunt', 'seek', 'bring', 'rest'].includes(d.ph) && d.n >= 0 && d.n <= 6 && d.left >= 0 && Array.isArray(d.last)), r); ok('存檔很小', JSON.stringify(H.D()).length < 400, JSON.stringify(H.D()).length);
    T.reset(); const d = H.D(); d.ph = 'hunt'; d.n = 4; d.left = 77; H.keep(); const v = JSON.parse(JSON.stringify(XX.save.get('hdtiger_v1'))); XX.save.set('hdtiger_v1', null); ok('換成沒有進度的存檔', H.D().ph === 'wait' && H.D().n === 0); XX.save.set('hdtiger_v1', v); ok('讀回來接著第五場', H.D().n === 4 && H.D().ph === 'hunt' && H.D().left === 77, H.D());
    for (const ph of ['seek', 'bring']) { H.D().ph = ph; H.D().clue = 3; H.keep(); const v = JSON.parse(JSON.stringify(XX.save.get('hdtiger_v1'))); H.q.clear(); H._key = ''; XX.save.set('hdtiger_v1', v); await T.go(-60, -262, 2); T.step(1); ok(ph + '：重讀後東西都在', ph === 'seek' ? H.q.live && H.q.live.length && H.q.cub : H.q.cub && H.q.cub.st === 'follow', H.state()); }
  });
  await part('cost', async (T, H, P, ok) => {
    await T.go(-44, -270, 5); T.reset(); H.D().ph = 'rest'; H.D().days = 9; H.D().run = 1; const F = XX.tick.filter(f => /^hdTiger/.test(f.label || f.name || '')), now = () => __PERF.realNow ? __PERF.realNow() : performance.now(); T.step(1); let a = now(); for (let i = 0; i < 3000; i++) for (const f of F) f(1 / 60, 1 / 60); const idle = (now() - a) / 3000; ok('平時幾乎不花時間', idle < .03, idle); T.report = { idle, ticks: F.length }; T.reset();
  });
  if (A.eval) await part('eval', fs.readFileSync(A.eval, 'utf8'));
  const xe = await page.evaluate(() => XX.errors.map(e => e.label + ': ' + e.error.slice(0, 400))); for (const e of xe) errs.push(e); if (want('cost')) console.log('  cost ' + JSON.stringify(await page.evaluate(() => HTT.report || null)));
} catch (e) { bad++; console.log('FAIL ' + (e.stack || e)); }
await br.close().catch(() => { }); free(); if (tmp) try { fs.unlinkSync(tmp); } catch (e) { /* */ }
for (const e of [...new Set(errs)].slice(0, 12)) { bad++; console.log('  ERROR ' + e); }
log(`${good} ok, ${bad} failed`); process.exit(bad ? 1 : 0);
