#!/usr/bin/env node
// 鎮河水寨的人與妖潮攻防（src/xx/99-qz-fort-5-folk.js、99-qz-fort-6-raid.js）的自動測試。
//   node tools/test-fort-raid.mjs [--file built.html] [--out DIR] [--only gates,town,…] [--eval part.js] [--shots] [--v]      exit 1 when a check fails
// 時鐘是假的，一格一格手動推；整場妖潮從號角打到收場。沒有 98-qz-fort-ground.js 時用備用版面，也要能過。
// 段落：folk（人、站位、說話） · raid（三種大妖各一場、玩家出手、收場的各種情形） · mobs（寨外野怪、任務照算） · save（每日上限、寨功、計時） · join（和寨子的接合：鼓敲得到、弩有人守、會轉、閘擋得住、不穿牆） · perf（每格花費、人數）
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
const A = {}; { const v = process.argv.slice(2); for (let i = 0; i < v.length; i++) { const k = v[i].replace(/^--/, ''); if (k === 'shots' || k === 'v') A[k] = true; else A[k] = v[++i]; } }
const out = path.resolve(A.out || path.join(os.tmpdir(), 'sky-fort')); fs.mkdirSync(out, { recursive: true });
const only = A.only ? A.only.split(',') : null, want = p => !only || only.includes(p), sleep = ms => new Promise(r => setTimeout(r, ms));
let file = A.file ? path.resolve(A.file) : null, tmp = null;
if (!file) { tmp = file = path.join(os.tmpdir(), `sky-fort-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
const SL = path.join(os.tmpdir(), 'sky-look-slots'); fs.mkdirSync(SL, { recursive: true }); let slot = null;
const alive = p => { try { process.kill(p, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
while (!slot) { for (let i = 0; i < 2 && !slot; i++) { const f = path.join(SL, 's' + i); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; } catch (e) { try { const p = +fs.readFileSync(f, 'utf8'); if (p && !alive(p)) fs.unlinkSync(f); } catch (e2) { /* */ } } } if (!slot) await sleep(900); }
const free = () => { try { if (slot) fs.unlinkSync(slot); } catch (e) { /* */ } slot = null; }; process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); });
let bad = 0, good = 0; const t0 = Date.now(), errs = [], log = s => console.log(`[fort ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
const report = (part, L) => { log(part); for (const [n, ok, x] of L) { if (ok) good++; else bad++; console.log((ok ? '  ok   ' : '  FAIL ') + n + (ok && !A.v || x === undefined ? '' : '  → ' + JSON.stringify(x))); } };

function tools() {
  const P = S.player, PL = XX.player, T = window.IT = {}, hyp = Math.hypot; T.F = XX.fortFolk; T.G = XX.fort; T.r = XX.fort._r;
  T.pin = () => { if (XX.state !== 'play' && !T.raw) { if (XX.ui.talkOpen()) XX.ui.talkClose(); XX.setState('play'); } };
  T.step = (sec, f) => { const n = Math.round(sec * 30); for (let i = 0; i < n; i++) { T.pin(); XX.debug.step(1, 1 / 30); if (f && f(i / 30) === false) return i / 30; } return sec; };
  T.draw = n => { for (let i = 0; i < (n || 1); i++) { S.cam.pitch += i & 1 ? 1e-6 : -1e-6; __PERF.frame(16); } };
  T.home = async (x, z) => { T.G.raid.stop(); XX.debug.clearEnemies(); XX.enemySys.tune.spawner = false; T.raw = false; PL.dead = false; if (XX.state !== 'play') XX.setState('play'); XX.teleport(x == null ? 1634 : x, z == null ? 176 : z, 0); XX.debug.setTod(10); PL.hp = PL.hpMax; T.step(8); T.draw(2); await new Promise(r => setTimeout(r, 5)); };
  T.fake = (o, k, v, f) => { const d = Object.getOwnPropertyDescriptor(o, k); Object.defineProperty(o, k, { configurable: true, writable: true, enumerable: true, value: v }); let r; try { r = f(); } finally { if (d) Object.defineProperty(o, k, d); else delete o[k]; } return r; };
  // 一場打完：看到什麼
  T.play = async (o, each) => { const w = T.G.raid.start(Object.assign({ force: 1 }, o)); if (w) return { w }; const R = T.r.R, q = { st: [], max: 0, down: 0, hp: 1, seen: new Set(), in: 0, wall: 0, water: 0, bad: [], sig: {}, tel: 0 }; let k = 0;
    while (T.r.R === R && R.st !== 'end' && k++ < 420) { T.step(1, () => { if (T.r.R !== R) return false; const s = R.st + (R.wave || ''); if (!q.st.includes(s)) q.st.push(s); let n = 0; for (const e of R.mobs) { if (!e.alive) continue; n++; q.seen.add(e.type); const g = e.T.guest; if (g.mode === 'fight') q.in++; if (g.v) q.wall++; if (g.inW) q.water++; if (!isFinite(e.x + e.y + e.z)) q.bad.push(['NaN', e.name]); else if (!g.v && g.fy == null && !g.inW && e.y < hAt(e.x, e.z) - .8 && q.bad.length < 6) q.bad.push(['低於地面', e.name, +e.x.toFixed(1), +e.z.toFixed(1), +(e.y - hAt(e.x, e.z)).toFixed(1)]); } q.max = Math.max(q.max, n); q.down = Math.max(q.down, T.F.list.filter(f => f.down > 0).length); q.hp = Math.min(q.hp, PL.hp / PL.hpMax); for (const f of T.F.list) if (f.m && f.act && f.sg > 4) q.sig[f.fk] = 1; if (each && each(R, q) === false) return false; }); await new Promise(r => setTimeout(r, 0)); }
    q.T = +R.T.toFixed(0); q.end = R.st; q.share = +R.share.toFixed(2); q.saves = R.saves; q.seen = [...q.seen]; q.last = T.G.raid.state.last; return q; };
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
  await until(() => { try { if (XX.creator && XX.creator.isOpen && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 120000, 'did not reach play');
  await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, 'no frame callback');
  await page.evaluate(q => { __PERF.armClock(); __PERF.seed(7); window.autoQuality = function () { }; if (AQ.lvl) aqApply(0); XX.setQuality(q); XX.setState('play'); XX.debug.setLevel(20); XX.debug.step(60, 1 / 30); XX.setTod && XX.setTod.hold && XX.setTod.hold(true); }, A.q || 'low');
  await page.evaluate(tools); log('in play');
  const part = async (n, f) => { if (n !== 'eval' && !want(n)) return; try { report(n, await page.evaluate(`(async()=>{const T=IT,F=T.F,G=T.G,P=S.player,O=[],ok=(n,c,x)=>O.push([n,!!c,x]);await (${f})(T,F,G,P,ok);return O;})()`)); } catch (e) { report(n, [['part ran', false, String(e.message).slice(0, 900)]]); } if (A.shots) { try { await page.evaluate(() => __PERF.syncCanvas && __PERF.syncCanvas()); await page.screenshot({ path: path.join(out, n + '.png'), timeout: 0 }); } catch (e) { /* */ } } };

  await part('folk', async (T, F, G, P, ok) => {
    await T.home(); const want = Object.keys(F.M); ok('九位高手都在', want.length === 9 && want.every(k => F.get(k)), F.list.map(f => f.fk)); const n = { low: 14, med: 22, high: 34 };
    for (const q in n) { XX.setQuality(q); T.step(2); ok('人數不超過表定（' + q + '）', F.list.filter(f => !f.beast).length <= n[q], F.list.length); } XX.setQuality('low'); T.step(2);
    const bad = []; for (const f of F.list) { const g = F.GY(f.x, f.z, f.y + .4); if (Math.abs(g - f.y) > .5) bad.push([f.name, +f.x.toFixed(1), +f.z.toFixed(1), +(f.y - g).toFixed(2)]); if (typeof waterH === 'function' && f.y < waterH(f.x, f.z) - .1) bad.push([f.name, '在水裡']); } ok('每個人都站在實地上', !bad.length, bad);
    const names = F.list.filter(f => f.m).map(f => f.name); ok('名字不和主線人物撞（顧長風）', !names.includes('顧長風'), names); const L0 = F.list.filter(f => !f.m).map(f => [f, f.x, f.z]); T.step(14); ok('有人在走動', L0.filter(([f, x, z]) => Math.hypot(f.x - x, f.z - z) > 1).length >= 1);
    const empty = []; for (const k of want) { const d = F.dlg(k), m = F.M[k]; if (!d || !d.text || !d.choices.length) empty.push(k); for (const j of ['calm', 'alarm', 'after', 'thank', 'shout']) if (!m[j] || !m[j].length) empty.push(k + '.' + j); } ok('每位都有各種場合的話', !empty.length, empty); XX.ui.talk(F.dlg('du')); T.raw = true; T.draw(2); ok('對話打得開', XX.ui.talkOpen()); XX.ui.talkClose(); T.raw = false;
    const f = F.get('wen'); XX.player.hp = XX.player.hpMax * .3; const c = F.dlg('wen').choices[0]; c.act(); ok('溫若拙會療傷', XX.player.hp > XX.player.hpMax * .6, XX.player.hp / XX.player.hpMax); ok('不能連著請他療傷', F.dlg('wen').choices[0].disabled); void f; XX.teleport(1300, 176, 0); T.step(4); ok('走遠就收起來', !F.list.length, F.list.length);
  });
  await part('raid', async (T, F, G, P, ok) => {
    for (const b of Object.keys(T.r.BIG)) { await T.home(1634, 178); const q = await T.play({ boss: b }), nm = T.r.BIG[b].name; ok(nm + '：打得完、守得住', q.end === 'end', q); ok(nm + '：不出手約兩分到三分半', q.T > 110 && q.T < 215, q.T); ok(nm + '：號角、三波都有', ['alarm', 'wave1', 'wave2', 'wave3'].every(s => q.st.includes(s)), q.st); ok(nm + '：同時的妖不超過上限', q.max <= 9, q.max); ok(nm + '：水路、陸路、翻牆、混戰都看得到', q.water > 60 && q.wall > 30 && q.in > 200 && q.seen.length >= 5, [q.water, q.wall, q.in, q.seen]); ok(nm + '：沒有掉進地裡或壞座標', !q.bad.length, q.bad); ok(nm + '：多數高手都用過絕招', Object.keys(q.sig).length >= 6, Object.keys(q.sig)); ok(nm + '：站著看的人不會被打死', q.hp > .3, q.hp); T.step(12); ok(nm + '：收場後回到平常', !T.r.R && !F.war && F.list.every(f => !(f.down > 0)) && !XX.enemies.some(e => e.alive && e.fort)); }
    await T.home(1634, 172); let hits = 0; const q = await T.play({ boss: 'fort_zhuyan' }, R => { XX.player.hp = Math.max(XX.player.hp, XX.player.hpMax * .6); if (++hits % 12 === 0) { const e = R.mobs.find(e => e.alive && (e.T.guest.mode === 'fight' || e.T.guest.pi > 3)); if (e) XX.combat.damageEnemy(e, e.ref * .5, { element: 'fire', x: P.x, z: P.z }); } }); ok('玩家出手：快得多', q.end === 'end' && q.T < 125, q.T); ok('玩家出手：算得出功勞', q.share > .3 && q.last.g >= 2, [q.share, q.last]);
    await T.home(1634, 172); { const A = XX.auto, had = A && A.on; if (A && !A.on) A.toggle(); const x0 = P.x, z0 = P.z; let mv = 0, hits = 0, busy = 0, all = 0; XX.on('enemyHit', e => { if (e && e.fort) hits++; }); const q = await T.play({ boss: 'fort_wugong' }, () => { XX.player.hp = Math.max(XX.player.hp, XX.player.hpMax * .6); mv = Math.max(mv, Math.hypot(P.x - x0, P.z - z0)); all++; const m = A.mode(); if (m.e && m.e.fort) busy++; }); ok('自動模式：會自己去打妖潮', q.end === 'end' && hits > 60 && busy > all * .3 && mv < 60, [q.end, q.T, q.share, mv, hits, busy / all]); ok('自動模式：去幫忙不會打得更久', q.T < 190, q.T); if (A && A.on !== had) A.toggle(); }
    await T.home(1634, 172); { G.raid.start({ force: 1, fast: 1 }); T.step(12); const R = T.r.R; XX.player.hp = XX.player.hpMax * .2; T.step(2); ok('快倒下時有高手來擋', R.saves === 1, R.saves); ok('寨裡打起來時不算安全區', !XX.world.isSafe(1634, 172)); const n = R.mobs.filter(e => e.alive).length; ok('妖物場上有', n > 0, n); }
    const end = async (n, f) => { await T.home(1634, 172); const w = G.raid.start({ force: 1, fast: 1 }); T.step(9); await f(); T.step(2.5); ok(n + '：收得乾淨', !w && !T.r.R && !XX.enemies.some(e => e.alive && e.fort), [w, !!T.r.R, XX.enemies.filter(e => e.alive && e.fort).length]); T.raw = false; };
    await end('走遠', async () => { XX.teleport(1300, 176, 0); T.step(1); }); await end('倒下', async () => { T.raw = true; XX.player.hp = 1; XX.combat.damagePlayer(1e9, { force: true }); if (!XX.player.dead) XX.emit('playerDead'); T.step(1); XX.combat.respawn(); XX.setState('play'); }); await end('回標題', async () => { T.raw = true; XX.setState('title'); XX.setState('play'); }); await end('劇情開打', async () => { const d = Object.getOwnPropertyDescriptor(XX.saga, 'fight'); Object.defineProperty(XX.saga, 'fight', { configurable: true, get: () => ({ st: 1 }) }); T.step(1); Object.defineProperty(XX.saga, 'fight', d); });
    await T.home(1634, 172); { const st = XX.state; G.raid.start({ force: 1, fast: 1 }); T.step(6); const R = T.r.R, t = R.T; T.raw = true; XX.setState('menu'); T.step(3); ok('開選單時停住', Math.abs(R.T - t) < .1, [t, R.T]); XX.setState(st); T.raw = false; G.raid.stop(); }
  });
  await part('mobs', async (T, F, G, P, ok) => {
    await T.home(1634, 176); const z = XX.world.zones.find(z => z.id === 'qz_east_sea'), Q = [], bad = [], E = XX.enemySys; for (let i = 0; i < 300; i++) { const p = z.pick(Math.random, 40); if (!p) continue; Q.push(p); if (G.inside(p.x, p.z, 0)) bad.push(['在寨裡', p]); if (XX.world.isSafe(p.x, p.z)) bad.push(['安全區', p]); const g = XX.qingzhou.at(p.x, p.z, 8); if (!g || g.id !== 'qz_east_sea') bad.push(['不算渡口', +p.x.toFixed(0), +p.z.toFixed(0), g && g.id]); } ok('野怪都挑在寨牆外、算渡口的地方', Q.length > 250 && !bad.length, [Q.length, bad.slice(0, 5)]);
    const at = Q.filter(p => E.net.canStand(E.types.huilang, p.x, p.z, null)); ok('落點都站得住', at.length > Q.length * .95, [at.length, Q.length]);
    ok('寨裡平常是安全區', XX.world.isSafe(1630, 168) && XX.world.isSafe(1625, 104)); E.tune.spawner = true; XX.teleport(1604, 200, 0); T.step(40, () => { XX.player.hp = XX.player.hpMax; }); const L = XX.enemies.filter(e => e.alive && !e.fort && Math.hypot(e.x - 1630, e.z - 150) < 90); ok('走到寨外真的有野怪', L.length >= 1, L.length); ok('沒有一隻生在寨裡', !L.some(e => G.inside(e.x, e.z, -1)), L.map(e => [e.name, e.x | 0, e.z | 0])); E.tune.spawner = false;
    T.fake(XX.saga, 'actives', () => ['zz'], () => T.fake(XX.saga, 'step', () => ({ k: 'wave', at: 'qz_east_sea' }), () => ok('劇情要在寨裡開打時不來妖潮', T.r.storyHere()))); T.fake(XX.saga, 'actives', () => ['zz'], () => T.fake(XX.saga, 'step', () => ({ k: 'kill', at: 'qz_east_sea' }), () => ok('討伐步驟不擋妖潮', !T.r.storyHere())));
  });
  await part('save', async (T, F, G, P, ok) => {
    await T.home(1634, 176); const v = T.r.SV(); v.n = 0; v.m = 0; const go = async () => { G.raid.start({ force: 1, fast: 1 }); T.step(3); const R = T.r.R; R.pp = 5; R.dd = 5; R.share = .5; R.q = []; R.wave = 3; for (const e of R.mobs) XX.enemySys.remove(e); R.mobs.length = 0; T.step(1, () => T.r.R.st !== 'end'); const l = G.raid.state.last || T.r.R && null; G.raid.stop('win'); return G.raid.state.last || l; };
    const A = []; for (let i = 0; i < 5; i++) A.push(await go()); ok('前三次整份、之後少很多', A.slice(0, 3).every(a => a && a.full) && A[3] && !A[3].full && A[3].stones < A[0].stones * .4, A.map(a => a && [a.full, a.stones, a.merit])); ok('寨功累積並存檔', G.merit() > 30 && XX.save.get('fort').m === G.merit(), [G.merit(), XX.save.get('fort')]); ok('稱號跟著寨功走', G.tier() >= 1 && G.tierName() === '寨上客', [G.tier(), G.tierName()]);
    v.day = 0; ok('隔天重算', T.r.SV().n === 0); const real = G.raid.start; let n = 0; T.step(27); G.raid.start = () => { n++; return ''; }; try { v.left = -1; let k = 0; while (!n && k < 2000) { T.r.second(1); k++; } ok('待三到五分鐘後第一次來', k > 185 && k < 305, k); n = 0; let j = 0; while (!n && j < 3000) { T.r.second(1); j++; } ok('之後十四到二十二分鐘一次', j > 830 && j < 1330, j); n = 0; v.left = 0; XX.hud.settings.intrude = false; for (let i = 0; i < 60; i++) T.r.second(1); ok('設定關掉妖物闖入就不自動來', !n); XX.hud.settings.intrude = true; T.fake(XX.ui, 'isOpen', () => 'bag', () => { for (let i = 0; i < 60; i++) T.r.second(1); }); ok('開著介面不來', !n); T.fake(P, 'fly', true, () => { for (let i = 0; i < 60; i++) T.r.second(1); }); ok('飛行中不來', !n); } finally { G.raid.start = real; }
    v.left = 9999; T.step(8); const w = G.why(); ok('平常可以擂鼓請戰', !w, w); ok('擂鼓之後妖潮就來', !G.drum() && (T.step(4), !!T.r.R)); G.raid.stop();
  });
  await part('join', async (T, F, G, P, ok) => {
    const L = XX.qzFortL, SO = XX.solid; if (!L) { ok('沒有版面檔，略過', true); return; } T.r.SV().left = 9999;
    for (const [n, x, z] of [['西', 1654, 172.6], ['北', 1660.5, 167], ['南', 1660.5, 178]]) { await T.home(x, z); S.cam.yaw = Math.atan2(L.drum.x - P.x, L.drum.z - P.z); S.keys.add('KeyW'); T.step(2); S.keys.delete('KeyW'); T.step(.3); const it = XX.playerFx.currentInteractable(); ok('從' + n + '邊走到鼓前有提示', it && it.id === 'fort_drum', [P.x, P.z, it && it.id]); }
    XX.setQuality('high'); await T.home(1650, 178); T.step(2); const bad = {}, add = (k, x) => { (bad[k] = bad[k] || []).push(x); }, first = L.bows.map(b => b.shot), turn = L.bows.map(() => 0); let lift = 0, shut = 0, hop = 0, crew = 0, n = 0;
    const q = await T.play({ boss: 'fort_yuan' }, R => { XX.player.hp = XX.player.hpMax; if (n++ % 6) return; const g = XX.fort.gate; if (g.k > .98) shut++; if (R.boss && R.boss.alive && g.want < .9) lift++; if (R.st === 'wave' && R.wave === 1 && R.wt > 6 && !crew) crew = L.bows.filter(b => b.crew && Math.hypot(b.crew.x - b.x, b.crew.z - b.z) < 4.2 && Math.abs(b.crew.y - b.y) < 2).length;
      L.bows.forEach((b, i) => { turn[i] = Math.max(turn[i], Math.abs(b.cy - b.yaw)); });
      for (const e of R.mobs) { if (!e.alive) continue; const v = e.T.guest.v; if (v && Math.abs(e.x - L.sluice.x) < 1 && Math.abs(e.z - 131) < 9) { hop++; if (e.y + 175 < 4.6) add('翻閘不夠高', [e.name, e.y + 175]); } if (!v && e.T.guest.fy == null && e.y > waterH(e.x, e.z) && SO.blocked(e.x, e.z, e.y + .5, .15)) add('妖卡在東西裡', [e.name, +e.x.toFixed(1), +e.z.toFixed(1)]); }
      for (const f of F.list) { if (f.jp) continue; if (Math.abs(SO.heroGround(f.x, f.z, f.y + .5) - f.y) > .6) add('守軍腳沒著地', [f.name, +f.x.toFixed(1), +f.z.toFixed(1)]); if (SO.blocked(f.x, f.z, f.y + .4, .15)) add('守軍卡在東西裡', [f.name, +f.x.toFixed(1), +f.z.toFixed(1)]); } });
    ok('整場打得完', q.end === 'end', q.end); ok('高畫質時九架弩都有人守', crew === 9, crew); ok('每架弩都射過、多數轉過身', L.bows.every((b, i) => b.shot > (first[i] || -99)) && turn.filter(v => v > .15).length >= 6, turn.map(v => +v.toFixed(2))); ok('閘落到底、小妖翻閘頂、大妖頂得起來', shut > 60 && hop > 5 && lift > 0, [shut, hop, lift]); for (const k of ['翻閘不夠高', '妖卡在東西裡', '守軍腳沒著地', '守軍卡在東西裡']) ok('沒有「' + k + '」', (bad[k] || []).length < 12, [(bad[k] || []).length, (bad[k] || []).slice(0, 5)]); T.step(20); ok('打完閘升回去、弩轉回原位附近', XX.fort.gate.k < .02 && !L.bows.some(b => b.crew), XX.fort.gate.k); XX.setQuality('low');
  });
  await part('perf', async (T, F, G, P, ok) => {
    await T.home(1634, 176); const real = __PERF.realNow, tk = (f, n) => { const a = real(); for (let i = 0; i < n; i++) f(1 / 60); return (real() - a) / n; }; const day = tk(F._.tick, 900); G.raid.start({ force: 1, fast: 1, boss: 'fort_yuan' }); T.step(60, () => { XX.player.hp = XX.player.hpMax; }); const war = tk(F._.tick, 200), raid = tk(T.r.tick, 200); T.report = { 平常每格ms: +day.toFixed(3), 開打時的人: +war.toFixed(3), 開打時的妖潮: +raid.toFixed(3) }; ok('平常每格不到 .6 毫秒', day < .6, day); ok('開打每格不到 2.5 毫秒', war + raid < 2.5, [war, raid]); G.raid.stop(); XX.teleport(1300, 176, 0); T.step(3); const idle = tk(F._.tick, 5000) + tk(T.r.tick, 5000); ok('不在附近幾乎不花時間', idle < .01, idle);
  });
  if (A.eval) await part('eval', fs.readFileSync(A.eval, 'utf8'));
  const xe = await page.evaluate(() => XX.errors.map(e => e.label + ': ' + e.error.slice(0, 400))); for (const e of xe) errs.push(e); if (want('perf')) console.log('  perf ' + JSON.stringify(await page.evaluate(() => IT.report || null)));
} catch (e) { bad++; console.log('FAIL ' + (e.stack || e)); }
await br.close().catch(() => { }); free(); if (tmp) try { fs.unlinkSync(tmp); } catch (e) { /* */ }
for (const e of [...new Set(errs)].slice(0, 12)) { bad++; console.log('  ERROR ' + e); }
log(`${good} ok, ${bad} failed`); process.exit(bad ? 1 : 0);
