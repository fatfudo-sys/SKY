#!/usr/bin/env node
// 妖怪刷新的測試（src/xx/70-z-dense.js、99-s-pest-*.js）：把主角放到一處一處有妖怪的地方，跑真正的刷怪，量身邊有幾隻、一分鐘打得到幾隻。
//   node tools/test-spawn.mjs [--file built.html] [--areas forestW,bamboo,…] [--sec 90] [--quality high] [--measure 1] [--parts areas,rules,pest] [--out r.json]
// --measure 1：只量、不判（拿舊版的檔案來比）。打怪的是一個照規矩走路的假人：走 6.5 公尺／秒到最近的一隻，每隻花 2.4 秒。
// 判定：開始 10 秒後身邊 40 公尺內夠多；打倒的很快補回來；不在身邊 18 公尺內、不在看得見的近處冒出來；總數不超過上限；同時出手不超過三隻；任務計數、首領、安全處、凡人照舊。結束碼 1 = 有一項不過。
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), A = {};
for (let v = process.argv.slice(2), i = 0; i < v.length; i += 2) A[v[i].replace(/^--/, '')] = v[i + 1];
const sleep = ms => new Promise(r => setTimeout(r, ms)), t0 = Date.now(), log = s => console.log(`[spawn ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`), want = p => !A.parts || A.parts.split(',').includes(p);
let file = A.file ? path.resolve(A.file) : null, tmp = null; if (!file) { tmp = file = path.join(os.tmpdir(), `sky-spawn-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
process.on('exit', () => { if (tmp) try { fs.unlinkSync(tmp); } catch (e) { /* */ } });
let bad = 0; const res = {}, ok = (n, c, x) => { if (!c) bad++; console.log((c ? '  過   ' : '  不過 ') + n + (x === undefined ? '' : '  ' + JSON.stringify(x))); };
function page() {
  const T = window.SPT = {}, P = S.player, PL = XX.player, ES = XX.enemySys, hyp = Math.hypot, wait = ms => new Promise(r => setTimeout(r, ms)), DT = 1 / 30;
  T.step = n => { for (let i = 0; i < n; i++) XX.debug.step(1, DT); }; T.draw = () => { S.cam.pitch += 1e-6; __PERF.frame(16); };
  const zone = T.zone = id => XX.world.zones.find(z => z.id === id), cen = z => z.r == null ? [(z.x0 + z.x1) / 2, (z.z0 + z.z1) / 2] : [z.x, z.z];
  T.near = r => ES.list.filter(e => e.alive && !e.boss && !e.mundane && hyp(e.x - P.x, e.z - P.z) < r).length;
  T.go = async (id, o) => {      // 站到區域裡離中心最近、站得住的地方
    o = o || {}; const z = zone(id), c = o.at || cen(z); PL.hp = PL.hpMax; if (PL.dead) XX.combat.respawn(); XX.setState('play'); ES.clear(); if (XX.worldBoss && XX.worldBoss.boss()) XX.worldBoss.despawn();
    let b = c; if (!o.at) { for (let i = 0; i < 40; i++) { const p = XX.world.randomPoint(z, Math.random, 20); if (p && hyp(p.x - c[0], p.z - c[1]) < hyp(b[0] - c[0], b[1] - c[1]) || p && b === c) b = [p.x, p.z]; } }
    const lv = o.lv || Math.max(1, Math.round((z.lv[0] + z.lv[1]) / 2)); XX.debug.setLevel(lv); XX.debug.tp(b[0], b[1], 0); for (let i = 0; i < 300; i++) { XX.debug.step(1, DT); if (i % 10 === 0) await wait(5); if (i > 20 && !(XX.qingzhou.loading && XX.qingzhou.loading())) break; } ES.clear(); T.draw(); T.pos = b; return { at: b.map(Math.round), P: +XX.realm.P().toFixed(1) };
  };
  T.watch = () => { const w = { tooNear: 0, popped: 0, spawns: 0, live: 0, strikers: 0, hurt: 0, worst: 1e9 }, f = e => { if (e.rep || e.summon || !e.zone || e.mundane) return; w.spawns++; const d = hyp(e.x - P.x, e.z - P.z); if (!w.fill) { w.worst = Math.min(w.worst, d); if (d < 17.9) w.tooNear++; if (d < 29 && e.nk == null && XX.sphereVisible(e.x, e.y + 1, e.z, .2)) w.popped++; } }; XX.on('enemySpawn', f); w.end = () => { XX.off && XX.off('enemySpawn', f); }; return w; };
  T.run = async (id, sec, o) => {
    const at = await T.go(id, o), w = T.watch(), r = { id, ...at, kills: 0, near: [], elites: 0, exp: 0, stones: 0 }, k = e => { if (e.boss || e.mundane) return; r.kills++; if (e.rank >= 3) r.elites++; r.exp += e.expGiven || 0; r.stones += e.stonesGiven || 0; }; w.fill = true; T.step(30 * 2); w.fill = false; T.draw(); r.at2 = T.near(40); T.step(240); T.draw(); r.at10 = T.near(40); XX.on('enemyKilled', k); let tg = null, hitT = 0, walk = 0, sum = 0, n = 0, dry = 0; const js0 = __PERF.realNow();
    for (let i = 0; i < sec * 30; i++) {
      PL.hp = PL.hpMax; if (!tg || !tg.alive || tg.state === 'return') { tg = null; let b = 70; for (const e of ES.list) { if (!e.alive || e.boss || e.mundane || e.state === 'return' || e.invuln > 0) continue; const d = hyp(e.x - P.x, e.z - P.z) - (e.aggro ? 6 : 0); if (d < b && Math.abs(e.y - P.y) < 16) { b = d; tg = e; } } hitT = 0; }
      if (tg) { const dx = tg.x - P.x, dz = tg.z - P.z, d = hyp(dx, dz); if (d > 2.6) { const s = Math.min(d - 2.4, 6.5 * DT); P.x += dx / d * s; P.z += dz / d * s; P.y = XX.groundY(P.x, P.z, P.y + 1); P.yaw = S.cam.yaw = Math.atan2(dx, dz); walk++; } else if ((hitT += DT) >= .8) { hitT = 0; XX.combat.damageEnemy(tg, tg.hpMax * .34 / Math.max(.05, 1), { kind: 'debug', raw: true }); if (tg.alive && tg.hp < tg.hpMax * .04) XX.combat.killEnemy(tg, {}); tg._k = (tg._k || 0) + 1; if (tg._k >= 3 && tg.alive) XX.combat.killEnemy(tg, {}); } } else dry += DT;
      XX.debug.step(1, DT); if (XX.state !== 'play') XX.setState('play'); if (i % 30 === 0) { const v = T.near(40); sum += v; n++; r.near.push(v); w.live = Math.max(w.live, ES.list.length); await wait(0); } if (i % 60 === 0) T.draw(); let s = 0; for (const e of ES.list) if ((e.state === 'windup' || e.state === 'strike') && e.zone && !e.boss) s++; w.strikers = Math.max(w.strikers, s); if (hyp(P.x - T.pos[0], P.z - T.pos[1]) > 90) { P.x = T.pos[0]; P.z = T.pos[1]; P.y = XX.groundY(P.x, P.z); tg = null; }
    }
    r.ms = +((__PERF.realNow() - js0) / (sec * 30)).toFixed(2); r.avg = +(sum / n).toFixed(1); r.min = Math.min(...r.near); delete r.near; r.killMin = +(r.kills / sec * 60).toFixed(1); r.dry = +dry.toFixed(1); r.walk = Math.round(walk / sec / .3); XX.off && XX.off('enemyKilled', k); w.end(); delete w.end; delete w.fill; w.worst = +w.worst.toFixed(1); r.exp = Math.round(r.exp / sec * 60); r.stones = Math.round(r.stones / sec * 60); r.w = w; r.lim = XX.dense ? XX.dense.limit : ES.tune.maxActive; r.zoneN = ES.net.zst[id] ? ES.net.zst[id].n : 0; return r;
  };
  // 打倒身邊的十隻，看多久補回來
  T.refill = async id => { await T.go(id); T.step(300); T.draw(); const n0 = T.near(40), L = ES.list.filter(e => e.alive && !e.boss).sort((a, b) => hyp(a.x - P.x, a.z - P.z) - hyp(b.x - P.x, b.z - P.z)).slice(0, 10); for (const e of L) XX.combat.killEnemy(e, {}); const n1 = T.near(40); let t = 0; while (t < 40 && T.near(40) < Math.min(n0, 5)) { T.step(15); t += .5; PL.hp = PL.hpMax; } return { n0, n1, back: t }; };
}
const AREAS = (A.areas || 'forestEdge,forestW,forestDeep,bamboo,lake,maple,coldPool,swordRoad,qz_forest,qz_mine,qz_danxia,qz_beast_valley').split(',');
const { chromium } = require('playwright'), br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] }), errs = [];
try {
  const pg = await br.newPage({ viewport: { width: 480, height: 270 } }); pg.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 500))); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::ERR|fonts/.test(m.text())) errs.push(m.text().slice(0, 500)); });
  await pg.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') }); await pg.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 });
  const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await pg.evaluate(f)) return; if (Date.now() - t > ms) throw new Error(m); await sleep(300); } };
  await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 900000, 'boot: loading screen stuck');
  await pg.evaluate(() => { const b = document.querySelector('[data-a=new]'); if (b) b.click(); const k = document.querySelector('#xhNewG [data-a=skip]'); if (k) k.click(); });
  await until(() => { try { if (XX.creator && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 600000, 'did not reach play');
  await pg.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 300000, 'loop');
  await pg.evaluate(q => { __PERF.armClock(); __PERF.seed(11); window.autoQuality = function () { }; XX.setQuality('low'); if (q !== 'low') { window.qName = q; try { qName = q; } catch (e) { } } XX.setState('play'); XX.debug.setLevel(20); XX.debug.setTod(10); const s = XX.townLife.state; s.main = Math.max(s.main | 0, 9); s.sect = 1; }, A.quality || 'high');      // 畫得省，刷怪照要量的畫質
  await pg.evaluate(page); log('進入遊戲');
  if (want('areas')) for (const id of AREAS) { const r = await pg.evaluate(([i, s]) => SPT.run(i, s), [id, +(A.sec || 90)]); res[id] = r; log(`${id} P${r.P}　2 秒 ${r.at2}　10 秒 ${r.at10}　平均 ${r.avg}（最少 ${r.min}）　打 ${r.killMin}/分（精英 ${r.elites}）　修為 ${r.exp}/分　靈石 ${r.stones}/分　空等 ${r.dry}s　全部 ${r.w.live}/${r.lim}　出手 ${r.w.strikers}　最近冒出 ${r.w.worst}m　${r.ms}ms/步`);
    if (!A.measure) { ok(id + '：十秒後身邊至少五隻', r.at10 >= 5, r.at10); ok(id + '：打的時候身邊不空', r.avg >= 4 && r.dry < 5, [r.avg, r.dry]); ok(id + '：不在身邊冒出來', !r.w.tooNear && r.w.popped <= 1, r.w); ok(id + '：總數不超過上限', r.w.live <= r.lim, r.w.live); ok(id + '：同時出手最多三隻', r.w.strikers <= 3, r.w.strikers); } }
  if (want('refill')) for (const id of ['forestW', 'bamboo', 'qz_forest']) { const r = await pg.evaluate(i => SPT.refill(i), id); res['refill_' + id] = r; log(id + ' 清掉十隻：' + JSON.stringify(r)); if (!A.measure) ok(id + '：二十秒內補回來', r.back <= 20, r.back); }
  if (want('rules') && !A.measure) for (const [n, c, x] of await pg.evaluate(async () => {
    const O = [], ok = (n, c, x) => O.push([n, !!c, x]), T = SPT, D = XX.dense, ES = XX.enemySys, P = S.player, PL = XX.player, hyp = Math.hypot, wild = () => ES.list.filter(e => e.alive && !e.boss && !e.mundane).length;
    { await T.go('forestW'); XX.debug.tp(-4, -262, 0); T.step(300); ok('鎮上（安全處）：身邊沒有妖怪', T.near(40) === 0, T.near(40)); XX.debug.tp(0, -14, 0); T.step(300); ok('宗門前庭：身邊沒有妖怪', T.near(30) === 0, T.near(30)); }
    { await T.go('den'); T.step(90); const b = ES.list.filter(e => e.boss).length; for (const e of ES.list.slice()) if (e.boss) XX.combat.killEnemy(e, {}); T.step(30 * 60); ok('首領：照自己的時間重生', b === 1 && !ES.list.some(e => e.boss), b); }
    { await T.go('meadowE', { at: [72, -292] }); T.step(150); const n = ES.list.filter(e => e.mundane && e.zone === 'meadowE').length; ok('野兔草坡：數量不變', n <= ES.zonePop.meadowE.cap, n); }
    { const m = XX.realm.isMortal; await T.go('forestEdge', { lv: 2 }); XX.realm.isMortal = () => true; try { ES.clear(); T.step(600); const n = ES.net.zst.forestEdge.n; ok('凡人：照原來的數量', n <= ES.zonePop.forestEdge.cap, n); } finally { XX.realm.isMortal = m; } T.step(60); }
    { await T.go('maple', { lv: 3 }); T.step(400); const n = ES.net.zst.maple.n; ok('弱太多的人：照原來的數量', n <= ES.zonePop.maple.cap, n); }
    { await T.go('forestW'); ES.zonePop.forestW.suppress = () => true; T.step(300); const n = ES.list.filter(e => e.alive && e.zone === 'forestW').length; ok('任務壓住的區域不刷', n === 0, n); delete ES.zonePop.forestW.suppress; }
    { await T.go('forestW'); T.step(300); const a = ES.net.zst.forestW.n; XX.debug.tp(-4, -262, 0); T.step(60); XX.debug.tp(-190 + 62 + 60, -278, 0); T.step(200); ok('走遠了：上限回到原來', D.cap(T.zone('forestW'), ES.zonePop.forestW) === ES.zonePop.forestW.cap, a); }
    { const q = qName, r = {}, aq = AQ.on, al = AQ.lvl; AQ.on = false; AQ.lvl = 0; for (const k of ['low', 'med', 'high']) { try { qName = k; } catch (e) { } await T.go('forestW'); T.step(450); r[k] = [ES.net.zst.forestW.n, D.limit, T.near(36)]; } try { qName = q; } catch (e) { } AQ.on = aq; AQ.lvl = al; ok('畫質低的少一點', r.low[1] === 32 && r.high[1] === 54 && r.low[0] < r.high[0], r); }
    { const z = { id: 'zz_new', name: '新地方', kind: 'wild', x: 36, z: -214, r: 40, lv: [4, 5], element: 'wood', prio: 0 }; XX.world.zones.push(z); ES.zonePop.zz_new = { cap: 8, mix: [['qinghu', 1]] }; await T.go('zz_new', { lv: 5 }); T.step(500); const at = [P.x, P.z].map(Math.round), inf = D.info(); const n = ES.net.zst.zz_new && ES.net.zst.zz_new.n; ok('後來加的區域：自動適用', D.cap(z, ES.zonePop.zz_new) > 8 && n > 8, [n, D.cap(z, ES.zonePop.zz_new), at, inf]); XX.world.zones.pop(); delete ES.zonePop.zz_new; ES.clear(); }
    { // 等級相當的人站著挨打：沒有這條規則、四隻一群（從前常見的一群），和有這條規則、八隻圍上來。同一種、同一階，只差隻數
      const live = async (on, k) => { D.on = on; await T.go('forestW', { lv: 4 }); ES.zonePop.forestW.suppress = () => true; ES.clear(); const L = []; for (let i = 0; i < k; i++) { const a = i / k * 6.283, e = ES.spawn(i % 3 === 2 ? 'yezhu' : 'huilang', P.x + Math.cos(a) * 8, P.z + Math.sin(a) * 8, { lv: 4, rank: 1, prefix: 'none', zone: 'forestW' }); if (e) { e.zone = 'forestW'; L.push(e); } }
        let lost = 0, i = 0, eng = 0; const hp0 = PL.hpMax; PL.hp = PL.hpMax; for (; i < 1200; i++) { if (i % 60 === 0) for (const e of L) if (e.alive && !e.aggro && e.state !== 'return') ES.aggro(e); XX.debug.step(1, 1 / 30); lost += Math.max(0, PL.hpMax - PL.hp); PL.hp = PL.hpMax; eng += L.filter(e => e.alive && e.aggro).length; } delete ES.zonePop.forestW.suppress; return [+(lost / hp0 / 40 * 60).toFixed(2), +(eng / i).toFixed(1)]; };
      const r = [[], []]; for (let i = 0; i < 4; i++) { r[0].push(await live(false, 4)); r[1].push(await live(true, 8)); } D.on = true; const m = L => L.reduce((a, b) => a + b[0], 0) / L.length; ok('八隻圍上來：每分鐘掉的血不比從前四隻一群多太多（1.6 倍以內）', m(r[0]) > 0 && m(r[1]) <= m(r[0]) * 1.6, { four: m(r[0]), eight: m(r[1]), r }); }
    return O; })) ok(n, c, x);
  if (want('pest') && !A.measure) for (const [n, c, x] of await pg.evaluate(async () => {
    const O = [], ok = (n, c, x) => O.push([n, !!c, x]), T = SPT, PT = XX.pest, ES = XX.enemySys, P = S.player, PL = XX.player, hyp = Math.hypot, TS = XX.townLife.state, mine = id => ES.list.filter(e => e.alive && e.zone === id), kinds = {};
    const bag = () => JSON.stringify(XX.townLife.state.bag || {}), pick0 = Math.random;
    for (const id of ['f_qzp', 'f_qzt', 'f_sect']) {
      const sect = id === 'f_sect', a = PT.areas[id], s = PT.state(id), g = await T.go(id, { lv: sect ? 4 : 15 }); s.phase = 'idle'; s.next = 0; s.nearT = 0; PT.tune.first = 20; T.step(300); const n0 = mine(id).length; ok(a.name + '：平時就有蟲獸', n0 >= (sect ? 3 : 5) && mine(id).every(e => e.T.pest), [n0, g.at]);
      T.step(30 * 12); ok(a.name + '：到了二十秒鬧蟲害', s.phase === 'on', s.phase); const st0 = PL.stones, w = { live: 0, far: 0, lvMax: 0, chase: 0, strike: 0, fast: 0, under: 0, alt: 0 }; let t = 0, hit = 0; const F = XX.fields, poly = F && F.areas ? F.areas[a.field].poly : null;
      while (s.phase === 'on' && t < 200) { t += 1 / 30; XX.debug.step(1, 1 / 30); PL.hp = PL.hpMax; const L = mine(id); w.live = Math.max(w.live, L.length); w.chase = Math.max(w.chase, L.filter(e => e.aggro).length); w.strike = Math.max(w.strike, L.filter(e => e.state === 'windup' || e.state === 'strike').length);
        for (const e of L) { kinds[e.type] = (kinds[e.type] || 0) + 1; w.lvMax = Math.max(w.lvMax, e.lv); w.alt = Math.max(w.alt, e.lift || 0); if (e.underT > w.under) w.under = e.underT; const d = hyp(e.x - a.x, e.z - a.z) - a.r; if (d > w.far) w.far = d; }
        if ((hit += 1 / 30) > .9) { hit = 0; let b = null, bd = 60; for (const e of L) { if (e.fleeT || e.invuln > 0 || e.arrive > 0) continue; const d = hyp(e.x - P.x, e.z - P.z); if (d < bd) { bd = d; b = e; } } if (b) { if (bd > 3) { P.x += (b.x - P.x) * .6; P.z += (b.z - P.z) * .6; P.y = XX.groundY(P.x, P.z, P.y + 4); } XX.combat.damageEnemy(b, b.hpMax * .7, { element: 'metal' }); } } if (Math.round(t * 30) % 60 === 0) { T.draw(); await new Promise(r => setTimeout(r, 0)); } }
      ok(a.name + '：除滿就結束', s.phase === 'idle' && s.n >= s.total, [s.n, s.total, +t.toFixed(0) + ' 秒']); ok(a.name + '：領到謝禮', PL.stones > st0 && XX.save.get('fieldPest').n[id] >= 1, PL.stones - st0); ok(a.name + '：同時出手有限', w.strike <= (sect ? 2 : 3), w); T.step(120); ok(a.name + '：剩下的散了', PT.list.every(e => !e.fleeT), mine(id).length); ok(a.name + '：地下待不久、不會飛走', w.under < 2.1 && w.alt < 7, [w.under, w.alt]);
      if (sect) { ok('靈藥園：不比主角強', w.lvMax <= 4, w.lvMax); ok('靈藥園：同時追人最多四隻', w.chase <= 4, w.chase); ok('靈藥園：不出園子多遠', w.far < 14, w.far); }
    }
    ok('五種都出現過', Object.keys(kinds).length === 5, kinds);
    { // 園子的怪不會追到庭院；入門以前園裡沒有
      await T.go('f_sect', { lv: 4 }); T.step(300); for (const e of mine('f_sect')) ES.aggro(e); T.step(30); XX.debug.tp(0, 40, 0); T.step(300); let m = 1e9; for (const e of mine('f_sect')) m = Math.min(m, hyp(e.x, e.z)); ok('追不到庭院裡', m > 54, m); const j = XX.townLife.joined; XX.townLife.joined = () => false; try { await T.go('f_sect', { lv: 4 }); T.step(900); ok('入門以前：園裡沒有蟲獸', mine('f_sect').length === 0 && PT.state('f_sect').phase === 'idle', mine('f_sect').length); } finally { XX.townLife.joined = j; } }
    { // 新弟子站著不動：一分鐘掉多少
      await T.go('f_sect', { lv: 3 }); T.step(200); let lost = 0; PL.hp = PL.hpMax; for (let i = 0; i < 900; i++) { XX.debug.step(1, 1 / 30); lost += Math.max(0, PL.hpMax - PL.hp); PL.hp = PL.hpMax; } ok('新弟子站著不動三十秒：死不了', lost < PL.hpMax * .9, +(lost / PL.hpMax).toFixed(2)); }
    { // 別人主持的時候：照廣播走，出過力才領
      const s = PT.state('f_qzp'), nm = XX.netmob, o = { on: nm.on, h: Object.getOwnPropertyDescriptor(nm, 'hosts') }; await T.go('f_qzp', { lv: 15 }); ES.clear(); s.phase = 'idle'; nm.on = () => true; Object.defineProperty(nm, 'hosts', { configurable: true, get: () => ({ f_qzp: 'other' }) });
      try { const say = (p, n) => XX.emit('mpMessage', { t: 'en', from: 'other', v: [['fp', 'f_qzp', p, n, 18], ['fp', 'nope', 'on', 1, 2], ['a', 'x']] }); say('on', 3); const a = [s.phase, s.n]; const st0 = PL.stones; say('done', 18); const b = PL.stones - st0; say('on', 0); s.mine = 2; say('done', 18); ok('聯機的客人：看得到進度，出過力才有謝禮', a[0] === 'on' && a[1] === 3 && b === 0 && PL.stones > st0, [a, b, PL.stones - st0]); } finally { nm.on = o.on; Object.defineProperty(nm, 'hosts', o.h); } }
    return O; })) ok(n, c, x);
  const xe = await pg.evaluate(() => XX.errors.map(e => e.label + ': ' + e.error.slice(0, 300))); errs.push(...xe);
} catch (e) { bad++; console.log('不過 ' + (e.stack || e)); }
if (A.out) fs.writeFileSync(A.out, JSON.stringify(res, null, 1)); for (const e of [...new Set(errs)].slice(0, 10)) { bad++; console.log('  頁面錯誤 ' + e); }
await Promise.race([br.close().catch(() => { }), sleep(8000)]); log(bad ? bad + ' 項不過' : '全部通過'); process.exit(bad ? 1 : 0);
