// 道韻（98-u-dao-*.js）、打掃（99-zy-sweep.js）、破限的檢查。說明：docs/modules/daoyun.md
//   node tools/test-dao.mjs [蓋好的.html] [--only moves,hands,talk,streak,idle,input,away,day,firsts,tasks,brk,great,saves,sweep,panel] [--base 舊版.html] [--shots 資料夾]
//   一個瀏覽器；不給檔案就先蓋一份到暫存。時刻用頁面裡的 __off 撥動。great 要 --base：同樣的骰子，大境界突破與舊版一項不差。有一項不對就以 1 結束。
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { pathToFileURL, fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const A = process.argv.slice(2), opt = k => { const i = A.indexOf('--' + k); return i < 0 ? '' : A[i + 1] || ''; }, only = opt('only').split(',').filter(Boolean), want = k => !only.length || only.includes(k), SHOTS = opt('shots');
let file = A.find((a, i) => /\.html$/.test(a) && !/^--/.test(A[i - 1] || '')); if (!file) { file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dao-')), 'g.html'); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { cwd: ROOT, stdio: 'inherit' }); }
const sleep = ms => new Promise(r => setTimeout(r, ms)), T0 = Date.now(), errs = []; let good = 0, bad = 0; const ok = (c, m) => { if (c) good++; else { bad++; console.log('✗ ' + m); } }, eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + '：' + JSON.stringify(a) + '，應為 ' + JSON.stringify(b)), near = (a, b, p, m) => ok(Math.abs(a - b) <= Math.abs(b) * p + .02, m + '：' + (+a).toFixed(2) + '，應約 ' + (+b).toFixed(2));
const SAVES = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/home-saves.json'), 'utf8'));
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });

async function boot(f) {
  const page = await (await br.newContext({ viewport: { width: 640, height: 360 } })).newPage(), until = async (q, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(q)) return; if (Date.now() - t > ms) throw new Error(m); await sleep(250); } };
  page.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 500)));
  await page.addInitScript(() => { const n = Date.now.bind(Date); window.__off = 0; Date.now = () => n() + window.__off; });
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') }); await page.goto(pathToFileURL(path.resolve(f)).href, { waitUntil: 'load', timeout: 0 });
  await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 900000, '開不起來');
  await page.evaluate(() => { const b = document.querySelector('[data-a=new]'); if (b) b.click(); const k = document.querySelector('#xhNewG [data-a=skip]'); if (k) k.click(); });
  await until(() => { try { if (XX.creator && XX.creator.isOpen && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { /* 捏臉 */ } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 240000, '進不了遊戲');
  await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, '沒有畫面');
  await page.evaluate(() => {
    __PERF.armClock(); window.autoQuality = function () {}; XX.setQuality('low'); XX.setState('play'); XX.enemySys.tune.spawner = false; if (XX.intrude) XX.intrude.on = false;
    const P = S.player, held = new Set(), code = c => (Array.isArray(c) ? c[0] : c), KM = a => (a === 'run' ? 'ShiftLeft' : code(XX.keyMap[a]) || a);
    { const m = new Date(); m.setDate(m.getDate() + 1); m.setHours(6, 0, 0, 0); window.__off = m - Date.now(); }      // 從早上六點開始，量到一半不跨日
    window.__hints = []; XX.on('daoHint', s => __hints.push(s));
    window.TT = {
      step(s) { const t = Date.now(); XX.debug.step(Math.round(s * 30), 1 / 30); window.__off += Math.max(0, s * 1000 - (Date.now() - t)); },      // 時鐘跟著遊戲走（石頭、樹的再生看的是它）
      down(c) { held.add(c); dispatchEvent(new KeyboardEvent('keydown', { code: c, key: c, bubbles: true })); }, up(c) { held.delete(c); dispatchEvent(new KeyboardEvent('keyup', { code: c, key: c, bubbles: true })); },
      tap(a) { const c = KM(a); this.down(c); TT.step(.1); this.up(c); }, free() { for (const c of [...held]) this.up(c); },
      clean() { this.free(); XX.ui.talkClose && XX.ui.talkOpen() && XX.ui.talkClose(); if (XX.state !== 'play') XX.setState('play'); if (XX.player.meditating) XX.playerFx.meditate(false); if (P.fly) { P.fly = false; P.air = true; } if (P.onRaft) window.toggleRaft ? toggleRaft() : (P.onRaft = false); XX.dao._.rest(); const V = XX.dao._.V; V.a = 99; V.s = 0; V.w = 0; for (const k of XX.dao.SMALL.concat(XX.dao.BIG)) V.f[k] = 1; XX.player.hp = XX.player.hpMax; },
      sum: () => XX.dao._.V.q,
      /** 朝 (x, z) 走：鏡頭轉過去，按著前進，每四秒重按一次（有人在操作） */
      go(pts, run, sec) { let t = 0, i = 0, k = 0, d = 0; while (t < sec && i < pts.length) { const q = pts[i], dx = q[0] - P.x, dz = q[1] - P.z; if (Math.hypot(dx, dz) < 3) { i++; continue; } S.cam.yaw = Math.atan2(dx, dz); if (k-- <= 0) { TT.free(); TT.down('KeyW'); if (run) TT.down(KM('run')); k = 20; } const x = P.x, z = P.z; TT.step(.2); d += Math.hypot(P.x - x, P.z - z); t += .2; } TT.free(); return { t, d, i }; },
      load(d) { localStorage.setItem('yunmeng.save.v1', JSON.stringify(d)); XX.save.setMode('single', { skipFlush: true }); XX.realm.load(); TT.step(2.2); },
      dump() { XX.combat.save(); XX.realm.save(true); return JSON.parse(JSON.stringify(XX.save.data)); },
      ready(L) { XX.debug.setLevel(L || 30); XX.townLife.state.main = 9; XX.townLife.state.sect = 1; XX.ch2World.state.chapter = 1; XX.player.hp = XX.player.hpMax; },
      night() { const m = new Date(XX.today.now()); m.setHours(24, 0, 5, 0); window.__off += m - Date.now(); TT.step(1.2); }
    };
  });
  return page;
}
const page = await boot(file), E = (f, a) => page.evaluate(f, a);
if (opt('serve')) { http.createServer((q, r) => { let b = ''; q.on('data', c => (b += c)); q.on('end', async () => { try { if (q.url === '/shot') { await page.screenshot({ path: b }); r.end('ok'); } else if (q.url === '/size') { const [w, h] = b.split('x').map(Number); await page.setViewportSize({ width: w, height: h }); r.end('ok'); } else r.end(JSON.stringify(await page.evaluate('(async()=>{' + b + '})()'), null, 1) || 'undefined'); } catch (e) { r.end(String(e.stack || e)); } }); }).listen(+opt('serve')); console.log('ready'); await new Promise(() => {}); }
await E(() => {
  TT.step(3); const P = S.player, D = XX.dao, Q = D._.Q, at = (x, z, a, L) => [x + Math.sin(a) * L, z + Math.cos(a) * L];
  const spot = (fl, n, k) => { const o = []; for (let i = 0; i < 400000 && o.length < n; i++) { const x = (Math.random() - .5) * 700, z = (Math.random() - .5) * 700, a = Math.random() * 6.28; if (fl(x, z, a) && o.every(q => Math.hypot(q[0] - x, q[1] - z) > (k || 40))) o.push([x, z, a]); } return o; };
  const grade = (x, z, a, L, lo, hi) => { let h0 = hAt(x, z); if (h0 < -5) return false; for (let d = 3; d <= L; d += 3) { const q = at(x, z, a, d), h = hAt(q[0], q[1]), s = (h - h0) / 3; if (s < lo || s > hi || waterH(q[0], q[1]) > h - .05) return false; h0 = h; } return true; };
  Object.assign(TT, {
    spot, grade, at,
    /** 做 f，量出每分鐘多少；want＝照表應有（一個人一直做同一件事，從頭算起） */
    M(f) { const s = TT.sum(), c = D._.clock, L0 = Q.L; f(); const T = (D._.clock - c) / 60; return { per: (TT.sum() - s) / T, T, k: Q.nk || Q.k, away: Q.away, L: Q.L, mul: 1 + .1 * (L0 + Math.min(10, L0 + T)) }; },
    trip(x, z, a, run, sec, pre) { TT.clean(); P.fly = false; XX.teleport(x, z, 0); TT.step(1); if (pre) pre(); TT.go([at(x, z, a, 9999)], run, 3); XX.dao._.Q.L = 0; return TT.M(() => TT.go([at(x, z, a, 9999)], run, sec)); },
    near(L, fl) { let b = null, bd = 1e9; for (const q of L) { const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < bd && fl(q)) { bd = d; b = q; } } return b; },
    hit(q, g) { const d = Math.hypot(q.x - P.x, q.z - P.z); if (Math.abs(d - g) > .5) { P.x = q.x - g; P.z = q.z; } const a = Math.atan2(q.x - P.x, q.z - P.z); P.yaw = a; S.cam.yaw = a; TT.tap('attack'); TT.step(.5); },
    home() { const IN = XX.interior, H = XX.home; if (!H.isHome()) { XX.townLife.addCoins(3000, 'test'); IN.enter(H.roomId(), { instant: true }); TT.step(10); XX.farm.sync(); } },
    out() { if (XX.interior.active) { XX.interior.leave({ instant: true }); TT.step(4); } }
  });
});
try {
  // palette full：到處傳送、畫面又走得比畫得快，路人的配色格不夠用（tools/test-spawn.mjs 有說明），與這裡無關
  // ---- 走動的：真的按著鍵走 ----
  if (want('moves')) {
    const r = await E(() => { TT.ready(30); const o = {}, f = (x, z, a) => TT.grade(x, z, a, 75, -.14, .14), u = (x, z, a) => TT.grade(x, z, a, 33, .27, .9); const F = TT.spot(f, 4), U = TT.spot(u, 4, 25);
      o.walk = F.map(q => TT.trip(...q, false, 10)); o.run = TT.spot(f, 4).map(q => TT.trip(...q, true, 6)); o.climb = U.map(q => TT.trip(...q, false, 3)); o.swim = [TT.trip(-107, 24, 4.2, true, 6)];
      o.fly = [TT.trip(0, 0, 2.4, true, 12, () => { for (let i = 0; i < 6 && !S.player.fly; i++) TT.tap('jump'); })]; return o; });
    const T = { walk: 2, run: 4, climb: 6, swim: 5, fly: 3 }; for (const k in T) { const L = r[k].filter(q => q.k === k); console.log('  ' + k + '：' + r[k].map(q => q.k + ' ' + q.per.toFixed(2)).join('、')); ok(L.length >= Math.ceil(r[k].length / 2), k + ' 認得出來 ' + JSON.stringify(r[k].map(q => q.k))); if (L.length) near(Math.max(...L.map(q => q.per / q.mul)), T[k], .08, k + ' 每分鐘'); }
    const f = await E(() => { TT.clean(); const o = {}; delete XX.dao._.V.f.fall; delete XX.dao._.V.f.jump; const P = S.player, QQ = TT.spot((x, z, a) => TT.grade(x, z, a, 12, -.05, .05), 2, 60); let q = QQ[0]; const drop = h => { XX.teleport(q[0], q[1], 0); TT.step(.6); const g = P.y; P.y = g + h; P.air = true; P.vy = 0; XX.dao._.op(); const s = TT.sum(); for (let i = 0; i < 40 && (P.air || i < 2); i++) TT.step(.1); return +(TT.sum() - s).toFixed(1); }; o.low = drop(3); o.one = drop(7); o.again = drop(7); TT.step(16); XX.dao._.rest(); o.same = drop(7); q = QQ[1]; TT.step(16); XX.dao._.rest(); o.third = drop(7); XX.teleport(q[0], q[1], 0); TT.step(1); const s = TT.sum(); TT.tap('jump'); TT.step(.2); TT.tap('jump'); o.jump = TT.sum() - s >= 20; TT.step(3); return o; });
    ok(f.low < 1, '三公尺不算 ' + f.low); near(f.one, 22, .05, '七公尺：第一次二十，另得二'); ok(f.again < 1, '十五秒內只算一次 ' + f.again); ok(f.same < 1, '同一處不再算 ' + f.same); near(f.third, 2, .15, '換個地方再算'); ok(f.jump, '凌空是第一次');
  }
  // ---- 手上的：真的按攻擊、互動，在真的地方做 ----
  if (want('hands')) {
    const r = await E(() => {
      TT.ready(30); const P = S.player, o = {}, Q = XX.dao._.Q; XX.teleport(-30, -250, 0); TT.step(1); const go = (q, g) => { XX.teleport(q.x - g, q.z, 0); TT.step(.6); TT.clean(); for (let i = 0; i < 3; i++) TT.hit(q, g); Q.L = 0; return TT.M(() => { for (let i = 0; i < 60; i++) TT.hit(q, g); }); };
      const flat = q => Math.abs(hAt(q.x - 1.5, q.z) - q.y) < .7 && waterH(q.x, q.z) < q.y; o.chop = go(TT.near(trees, flat), 1.5); { let n = 0; const f = () => n++; XX.on('rockProspect', f); for (const q of rocks.filter(a => (a.r || 1) < 1.2 && flat(a)).slice(0, 60)) { XX.teleport(q.x - 1.5, q.z, 0); TT.step(.4); n = 0; TT.hit(q, 1.5); if (n) { o.mine = go(q, 1.5); break; } } }
      XX.teleport(-185, -276, 0); TT.step(1); TT.clean(); const e = XX.enemySys.spawn(Object.keys(XX.enemySys.types)[0], P.x, P.z + 1.8, { p: 1, rank: 1, prefix: 'none' }); e.hpMax = e.hp = 1e9; const one = () => { XX.player.hp = XX.player.hpMax; e.x = P.x; e.z = P.z + 1.6; TT.hit(e, 1.6); }; one(); one(); one(); Q.L = 0; o.fight = TT.M(() => { for (let i = 0; i < 60; i++) one(); }); XX.debug.clearEnemies(); TT.step(9);
      { const G = XX.worldGather.ecoNodes().filter(n => n.kind !== 'ore' && (n.at || n).y > -5); let n = 0; const s = () => n++; XX.on('gatherXp', s); TT.clean(); Q.L = 0; o.pick = TT.M(() => { for (const g of G.slice(0, 7)) { const q = g.at || g; XX.teleport(q.x, q.z + 1.1, Math.PI); TT.step(.5); TT.tap('interact'); TT.step(4); } }); o.picked = n; }
      const h = XX.sweep.heaps; TT.clean(); o.sweep = TT.M(() => { for (let i = 0; i < 5; i++) { XX.teleport(h[i].x + .9, h[i].z, 0); TT.step(.4); TT.tap('interact'); o.busy = (o.busy | 0) + XX.sweep.busy; TT.step(4); } }); o.swept = h.slice(0, 5).every(q => q.m.hide);
      TT.home(); const IN = XX.interior, F = XX.farm, L = F.plots.filter(p => p.home), nx = p => { const w = IN.toWorld(p.x + .9, p.z); P.x = w[0]; P.z = w[1]; TT.step(.2); }; F.buySeed('crop_rice', 20); TT.clean(); o.ok = 0; o.farm = TT.M(() => { for (let k = 0; k < 3; k++) for (const p of L.slice(0, 4)) { nx(p); XX.dao._.op(); const r = !F.cropOf(p) ? F.plant(p.id, 'crop_rice') : k === 1 ? F.water(p.id) : (F.advanceTimeForTest(6000), F.harvest(p.id)); if (r && r.ok !== false) o.ok++; TT.step(3); } });
      const CR = XX.craft; XX.player.stones = 1e5; for (const [id] of CR.recipes[0].mats) XX.townLife.give(id, 90); TT.clean(); o.craft = TT.M(() => { for (let i = 0; i < 5; i++) { XX.dao._.op(); CR.make(CR.recipes[0].id, { auto: 'low', assist: 'none', els: [] }, 1); TT.step(8); } });
      const B = XX.home.beast; if (!B.of('beast_cloud_hare')) B.add('beast_cloud_hare', { quiet: 1 }); const b = B.of('beast_cloud_hare'); TT.clean(); o.beast = TT.M(() => { for (let i = 0; i < 6; i++) { XX.dao._.op(); B.pet(b.u); TT.step(5); } }); TT.out(); return o;
    });
    const T = { chop: 6, mine: 6, fight: 6, pick: 5, sweep: 5, farm: 6, craft: 5, beast: 4 }; for (const k in T) { const q = r[k]; ok(!!q, k + ' 做得到'); if (!q) continue; console.log('  ' + k + '：' + (q.per / q.mul).toFixed(2)); near(q.per / q.mul, T[k], .12, k + ' 每分鐘'); } ok(r.picked > 2, '採到 ' + r.picked); eq([r.busy, r.swept], [5, true], '五堆都掃了'); ok(r.ok > 8, '田裡的活 ' + r.ok);
  }
  if (want('talk')) {
    const r = await E(() => { TT.ready(30); const o = {}, n = XX.people.list[0]; TT.clean(); XX.people.open(n.name); TT.step(3); XX.dao._.Q.L = 0; o.chat = TT.M(() => { for (let i = 0; i < 15; i++) { XX.dao._.op(); TT.step(2); if (!XX.ui.talkOpen()) XX.people.open(n.name); } }); TT.clean(); XX.people.open(n.name); TT.step(.5); o.leave = TT.M(() => TT.step(180)); o.end = XX.dao._.Q.rate; TT.clean();
      XX.ui.open && XX.ui.open('bag'); TT.step(1); o.menu = [XX.state]; XX.dao._.Q.k = 'run'; XX.dao._.Q.L = 5; const s = TT.sum(); TT.step(60); o.menu.push(TT.sum() - s, XX.dao._.Q.L); TT.clean(); return o; });
    near(r.chat.per / r.chat.mul, 4, .08, '聊天每分鐘'); ok(r.leave.per * r.leave.T < 5.5 && r.end === 0, '對話開著人走開：一分鐘後就停 ' + (r.leave.per * r.leave.T).toFixed(1));
    if (r.menu[0] === 'paused') eq(r.menu.slice(1), [0, 5], '看選單：不得，也不退');
  }
  // ---- 連續：越久越濃；停一下不退、停久慢慢退；換事只退一點 ----
  if (want('streak')) {
    const r = await E(() => {
      TT.ready(30); const o = { at: [] }, D = XX.dao, Q = D._.Q; TT.clean(); __hints.length = 0; const S0 = TT.sum(), work = (k, s) => { for (let t = 0; t < s; t += 5) { D._.op(); D.mark(k, 6); TT.step(5); } }; for (let m = 0; m < 12; m++) { work('chop', 60); o.at.push(+Q.mul.toFixed(2)); } o.sum12 = TT.sum() - S0; o.hints = __hints.slice(); for (let m = 12; m < 30; m++) work('chop', 60); o.half = TT.sum() - S0;
      TT.step(18); o.p18 = +Q.L.toFixed(1); work('chop', 5); TT.step(26 + 150); o.p170 = +Q.L.toFixed(1); work('chop', 5); TT.step(26 + 300); o.p = +Q.L.toFixed(1);
      TT.clean(); work('chop', 300); const a = Q.L; work('mine', 15); work('chop', 30); o.blink = +(Q.L - a).toFixed(2); const b = Q.L; work('farm', 60); o.swap = +(Q.L - b).toFixed(2);
      TT.clean(); const s1 = TT.sum(); for (let m = 0; m < 30; m++) work(['chop', 'mine', 'farm', 'fight'][m % 4], 60); o.mix = TT.sum() - s1; return o;
    });
    eq(r.at, [1.2, 1.4, 1.6, 1.8, 2, 2.2, 2.4, 2.6, 2.8, 3, 3, 3], '一分鐘加兩成，十分鐘到三倍'); near(r.sum12, 6 * (20 + 6), .03, '砍樹十二分鐘'); near(r.half, 480, .03, '砍樹半小時'); near(r.mix, 420, .06, '每分鐘換一樣，半小時（一分鐘六的事）'); eq(r.hints, ['砍樹・道韻漸生', '砍樹・道韻漸濃', '砍樹・道韻正濃'], '只說三次'); eq(r.p18, 10, '停十八秒不退'); ok(r.p170 < 6 && r.p170 > 4, '停久慢慢退 ' + r.p170); ok(r.p < 1, '五分多鐘退光 ' + r.p); near(r.blink, .75, .2, '中間做一下別的不算換'); near(r.swap, .5, .2, '換一件事只退一點');
  }
  // ---- 沒有操作、繞圈、壓著一個鍵、頂著牆 ----
  if (want('idle')) {
    const r = await E(() => {
      TT.ready(30); const o = {}, P = S.player, q = TT.spot((x, z, a) => TT.grade(x, z, a, 30, -.05, .05) && TT.grade(x, z, a + 1.57, 30, -.05, .05) && TT.grade(x, z, a + .8, 40, -.06, .06), 1)[0]; TT.clean(); XX.teleport(q[0], q[1], 0); TT.step(2); XX.dao._.rest(); o.still = TT.M(() => TT.step(120)).per; o.press = TT.M(() => { for (let i = 0; i < 20; i++) { XX.dao._.op(); TT.step(2); } }).per;
      const c = TT.at(q[0], q[1], q[2], 9), C = []; for (let i = 0; i < 60; i++) C.push(TT.at(c[0], c[1], i * .8, 7)); TT.go(C, true, 40); TT.step(1); o.circle = TT.M(() => TT.go(C.concat(C), true, 60)).per;
      const L = TT.spot((x, z, a) => TT.grade(x, z, a, 75, -.14, .14), 3, 90); TT.clean(); let t = 0; XX.teleport(0, 0, 0); TT.step(1); for (let i = 0; i < 6 && !P.fly; i++) TT.tap('jump'); S.cam.yaw = 2.4; TT.down('KeyW'); const a = TT.M(() => { for (let i = 0; i < 14; i++) { P.y = 160; S.cam.yaw += .02; TT.step(4); } }); t = TT.M(() => { for (let i = 0; i < 15; i++) { P.y = 160; TT.step(4); } }); TT.free(); o.held = [a.per, t.per, P.fly]; P.fly = false; P.air = true;
      TT.clean(); const w = XX.sweep.heaps[0]; XX.teleport(-12.4, -220.4, 0); TT.step(1); let d = 0; for (let i = 0; i < 8; i++) { const x = P.x, z = P.z; TT.go([[-60, -214]], true, 1); d = Math.hypot(P.x - x, P.z - z); } o.wallMove = d; XX.dao._.rest(); o.wall = TT.M(() => TT.go([[-60, -214]], true, 20)).per; void w;
      TT.clean(); const A = [L[0][0], L[0][1]], B = TT.at(...L[0], 70), lap = () => { TT.go([B], true, 12); TT.go([A], true, 12); }; XX.teleport(A[0], A[1], 0); TT.step(1); lap(); lap(); XX.dao._.Q.L = 0; XX.dao._.rest(); TT.go([B], true, 5); o.old = TT.M(() => { TT.go([B], true, 12); TT.go([A], true, 12); }).per; TT.go([B], true, 5); o.label = XX.dao.view().old; XX.dao._.Q.L = 0;
      o.round = TT.M(() => { for (const q of [B, A, B, A]) { TT.go([q], true, 12); XX.people.open(XX.people.list[0].name); TT.step(.6); TT.tap('jump'); XX.ui.talkClose(); TT.step(.3); } }).per; o.round2 = XX.dao.view().act;
      TT.clean(); XX.teleport(61, 9, 0); TT.step(2); S.cam.yaw = 0; o.edge = TT.M(() => { for (let i = 0; i < 300; i++) { const c = i % 2 ? 'KeyA' : 'KeyD'; TT.down(c); TT.step(1); TT.up(c); } }); o.edge = o.edge.per * o.edge.T; XX.teleport(0, 0, 0); TT.step(1); return o; return o;
    });
    eq(r.still, 0, '站著不動'); eq(r.press, 0, '只是按著沒用的鍵'); ok(r.circle < .6, '原地繞圈 ' + r.circle.toFixed(2)); near(r.held[0], 3.2, .2, '一直飛：頭一分鐘照算'); ok(r.held[1] < .8, '一分鐘沒有新的操作就淡下來 ' + r.held[1].toFixed(2)); ok(r.old < .6 && r.label === '老路', '同一段路來回跑 ' + [r.old, r.label]); ok(r.round > 3, '跟人說話之間跑老路照算 ' + r.round); ok(r.edge < 12, '崖邊反覆落下五分鐘 ' + r.edge); console.log('  老路 ' + r.old.toFixed(2) + '、說話之間 ' + r.round.toFixed(2) + '、崖邊五分鐘 ' + r.edge.toFixed(1)); if (r.wallMove < .3) ok(r.wall < .1, '頂著牆 ' + r.wall.toFixed(2));
  }
  // ---- 鍵盤、滑鼠、觸控、手把都算「有人在操作」；一直壓著的不算 ----
  if (want('input')) {
    const r = await E(() => {
      const o = {}, D = XX.dao, Q = D._.Q, g = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), id: 'x', index: 0, mapping: 'standard', timestamp: 1 }; TT.clean(); const alive = f => { D._.rest(); TT.step(70); D.mark('chop', 20); TT.step(1); const before = Q.rate; f(); TT.step(.6); D.mark('chop', 20); TT.step(.6); return [before, Q.rate > 5]; };
      o.none = alive(() => { }); o.repeat = alive(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', repeat: true }))); o.key = alive(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'F24' }))); o.mouse = alive(() => dispatchEvent(new PointerEvent('pointermove', { clientX: 300, clientY: 90 }))); o.tap = alive(() => dispatchEvent(new PointerEvent('pointerdown', { clientX: 5, clientY: 5 }))); o.touch = alive(() => dispatchEvent(new Event('touchstart')));
      for (const c of ['KeyW', 'F24']) dispatchEvent(new KeyboardEvent('keyup', { code: c })); dispatchEvent(new PointerEvent('pointerup', { clientX: 5, clientY: 5 })); const real = navigator.getGamepads, pad = Object.getOwnPropertyDescriptor(XX.pad, 'on'); navigator.getGamepads = () => [g]; Object.defineProperty(XX.pad, 'on', { configurable: true, value: true }); TT.step(1); o.padStill = alive(() => { }); o.stick = alive(() => { g.axes[0] = .9; }); o.stickHeld = alive(() => { }); o.button = alive(() => { g.buttons[2].pressed = true; }); navigator.getGamepads = real; if (pad) Object.defineProperty(XX.pad, 'on', pad); return o;
    });
    for (const k of ['key', 'mouse', 'tap', 'touch', 'stick', 'button']) ok(r[k][1], k + ' 算操作 ' + r[k]); for (const k of ['none', 'repeat', 'padStill', 'stickHeld']) ok(!r[k][1], k + ' 不算 ' + r[k]);
  }
  // ---- 自動、打坐：共用每天一小時 ----
  if (want('away')) {
    const r = await E(() => {
      TT.ready(30); const o = {}, V = XX.dao._.V; TT.clean(); XX.teleport(-185, -276, 0); TT.step(1); XX.auto.start(); TT.step(2); o.auto = TT.M(() => TT.step(30)).per; o.used = +V.w.toFixed(1); V.w = 59.75; o.cross = TT.M(() => TT.step(30)); o.cross = o.cross.per * o.cross.T; o.late = TT.M(() => TT.step(30)).per; XX.auto.stop('');
      TT.clean(); TT.home(); TT.clean(); V.w = 30; TT.tap('meditate'); TT.step(3); o.can = XX.realm.canTrain(); o.med = TT.M(() => TT.step(30)).per; V.w = 60; o.med2 = TT.M(() => TT.step(30)).per; XX.playerFx.meditate(false); TT.out(); XX.teleport(0, 0, 0); TT.step(1); TT.clean(); TT.tap('meditate'); TT.step(3); o.sit = [XX.realm.canTrain(), TT.M(() => TT.step(60)).per]; XX.playerFx.meditate(false);
      const day = (h, rate) => { let s = 0; for (let i = 0; i < h * 60; i++) s += i < 60 ? rate : .1; return s; }; o.eight = [day(8, .1), day(8, 1), day(8, 1.5)]; return o;
    });
    near(r.auto, 1.5, .03, '自動'); near(r.used, .5, .15, '用掉的時間'); near(r.cross, .4, .1, '用到滿的那一刻'); near(r.late, .1, .05, '自動滿一小時以後'); ok(r.can, '家裡打坐有修煉'); near(r.med, 1, .03, '洞府打坐'); near(r.med2, .1, .05, '打坐滿了以後'); if (!r.sit[0]) near(r.sit[1], .1, .05, '別處坐著'); console.log('  放著八小時：坐 ' + r.eight.map(Math.round).join('、打坐／自動 '));
  }
  // ---- 一天的量、午夜、頭二十分鐘 ----
  if (want('day')) {
    const r = await E(() => {
      const o = {}, D = XX.dao, V = D._.V; TT.clean(); let s = TT.sum(); D.add(1490); o.a = TT.sum() - s; s = TT.sum(); D.add(110); o.b = +(TT.sum() - s).toFixed(2); s = TT.sum(); D.add(100); o.c = +(TT.sum() - s).toFixed(2); delete V.f.swim; s = TT.sum(); D.first('swim'); o.first = TT.sum() - s; s = TT.sum(); D.first('swim'); o.twice = TT.sum() - s;
      V.w = 44; TT.night(); o.night = [V.s, V.a < .1, V.w]; V.a = 0; const work = n => { for (let i = 0; i < n * 12; i++) { D._.op(); D.mark('chop', 6); TT.step(5); } }; D._.rest(); const m = TT.M(() => work(1)); o.dbl = m.per / m.mul; V.a = 19.5; D._.rest(); const q = TT.M(() => work(1)); o.edge = q.per / q.mul; V.s = 500; window.__off -= 864e5; TT.step(2); o.back = Math.round(V.s); window.__off += 864e5; TT.step(2); o.again = Math.round(V.s); return o;
    });
    near(r.a, 1490, 0, '一天之內全給'); eq(r.b, 15, '滿了以後只給一點'); eq(r.c, 5, '再多也只給一點'); eq([r.first, r.twice], [20, 0], '第一次不算在一天裡，只有一次'); eq(r.night, [0, true, 0], '午夜重新算'); near(r.dbl, 12, .03, '頭二十分鐘加倍'); near(r.edge, 9, .05, '加倍用到一半'); ok(r.back >= 500 && r.again >= 500 && r.again < 560, '時鐘撥回再撥來，次數照算 ' + [r.back, r.again]);
  }
  if (want('firsts')) {
    const r = await E(() => { const D = XX.dao, V = D._.V; TT.clean(); V.f = {}; const s = TT.sum(); for (const k of D.SMALL.concat(D.BIG)) { D.first(k); D.first(k); } return { n: [D.SMALL.length, D.BIG.length, new Set(D.SMALL.concat(D.BIG)).size], all: TT.sum() - s, day: V.s, no: D.first('nothing'), words: __hints.filter(h => /undefined|第一次・/.test(h)) }; });
    near(r.all, 1500, 0, '第一次做的事共 1,500 ' + r.n); eq([r.n[0] + r.n[1], r.day, r.no, r.words], [r.n[2], 0, false, []], '沒有重複、不佔一天的量');
  }
  // ---- 做完的事：遊戲自己發的事件 ----
  if (want('tasks')) {
    const r = await E(() => {
      const o = {}, D = XX.dao, T = XX.townLife, one = (n, f) => { TT.clean(); const s = TT.sum(); f(); o[n] = +(TT.sum() - s).toFixed(1); }; TT.ready(30); TT.clean(); XX.setState('play');
      one('side', () => XX.emit('sagaDone', 'sq_test')); one('hunt', () => XX.emit('sagaDone', 'bh_huo')); one('dun', () => XX.emit('modiClear', XX.fuben.list()[0].id, 1, {})); one('job', () => { T.state.jobsDone++; XX.emit('townJob', null); }); one('drop', () => XX.emit('townJob', null)); one('floor', () => XX.emit('towerClear', 3, false)); one('floor1', () => XX.emit('towerClear', 3, true)); one('fled', () => XX.emit('pestEnd', 'x', false)); one('pest', () => XX.emit('pestEnd', 'x', true)); one('puppet', () => { XX.emit('farmHarvest', { puppet: 'a' }); D._.op(); TT.step(2); });
      one('errand', () => { const id = 'er_' + XX.people.list[0].id; XX.emit('sagaDone', id); }); { const Z = XX.qzCity, q = Z.quests, z = Z.state(), end = id => { z.on[id] = { s: q[id].steps.length - 1, k: 0, v: [] }; Z.advance(id); }; one('qzSide', () => end('s1')); one('qzMain', () => end('m1')); one('qzHunt', () => end(Object.keys(q).find(i => q[i].bounty))); }
      one('main', () => XX.emit('questStage', 3, 2)); one('mainBack', () => XX.emit('questStage', 2, 3)); one('title', () => { XX.setState('title'); XX.emit('sagaDone', 'sq_test'); XX.setState('play'); }); return o;
    });
    eq(r, { side: 40, hunt: 20, dun: 100, job: 20, drop: 0, floor: 0, floor1: 20, fled: 0, pest: 20, puppet: 0, errand: 20, qzSide: 40, qzMain: 40, qzHunt: 20, main: 40, mainBack: 0, title: 0 }, '做完一件事');
  }
  // ---- 破限：花費、機會、多投、失敗 ----
  if (want('brk')) {
    const r = await E(() => {
      const o = {}, R = XX.realm, D = XX.dao, save = TT.dump(), B = [0, 1, 2, 3].map(x => D.cost(x, 0)); o.cost = [0, 1, 2, 3, 4, 5, 6, 7].map(x => [0, 1, 5].map(n => D.cost(x, n))); void B;
      const put = (r, n) => { const d = JSON.parse(JSON.stringify(save)), m = d.realm.m; m.r = r; m.lv = [10, 10, 9, 30, 30, 30, 30, 30][r] || 30; d.realm.flags = Object.assign({}, d.realm.flags, { ['xr' + r]: n, ['xt' + r]: 0 }); d.realm.cd = Object.assign({}, d.realm.cd, { brk: 0 }); TT.load(d); { const q = R.state().m; q.lv = R.xCap(q.r); q.xp = R.need('m'); } TT.load(TT.dump()); const s = R.state().m; s.xp = R.need('m'); R.state().cd.brk = 0; XX.player.mp = XX.player.mpMax; XX.player.hp = XX.player.hpMax; return s; };
      const m = put(1, 0); o.at = [m.r, m.lv, R.xCap(1)]; const look = ex => { const c = R.canX('m', ex); return { ok: c.ok, why: c.why, ch: c.chance, cost: c.cost, lose: c.lose, reqs: c.reqs.map(q => q[0].replace(/（.*/, '') + (q[1] ? '' : '✗')), parts: c.parts.map(p => p[0]) }; };
      D._.set(1000); o.c0 = look(0); o.c5 = look(.25); o.c1 = look(1); o.cx = look(7); D._.set(30); o.poor = look(0); o.not = R.attemptX('m'); o.poor2 = D.have();
      const snap = () => JSON.stringify([R.state().m, XX.player.stones, XX.player.lv]); D._.set(1000); let b = snap(); const f = R.attemptX('m', { force: false, r: 1 }); o.fail = [f, D.have(), snap() === b, R.state().cd.brk]; if (snap() !== b) o.diff = [b, snap()]; o.why = R.canX('m').why; R.state().cd.brk = 0; XX.player.mp = XX.player.mpMax; D._.set(1000); b = snap(); R.attemptX('m', { force: false, ex: 1 }); o.fail2 = [D.have(), snap() === b]; R.state().cd.brk = 0; XX.player.mp = XX.player.mpMax; o.pity = look(0); D._.set(1000); const mx = R.xCap(1); R.attemptX('m', { force: true, ex: .5 }); o.win = [D.have(), R.xCap(1) - mx, R.xN(1), D.have() === 1000 - Math.round(o.pity.cost * 1.5)];
      R.state().cd.brk = 0; o.low = look(0); let w = 0; const N = 4000, rnd = Math.random; { put(1, 0); D._.set(1e6); const em = XX.emit; for (let i = 0; i < N; i++) { R.state().cd.brk = 0; R.state().flags.xt1 = 0; R.state().flags.xr1 = 0; const s = R.state().m; s.r = 1; s.lv = R.xCap(1); s.xp = R.need('m'); XX.player.mp = XX.player.mpMax; if (i < 400) { if (R.attemptX('m', { ex: 1 })) w++; } } void em; void rnd; } o.rate = [w / 400, o.c1.ch]; { put(3, 0); XX.player.stats.comprehension = 85; D._.set(9999); const f = ex => { const c = R.canX('m', ex); return [c.chance, c.cost, +c.exMax.toFixed(2)]; }; o.cap = [f(0), f(.25), f(1)]; } TT.load(save); return o;
    });
    eq(r.cost[1], [40, 50, 70], '後天'); eq(r.cost[5], [600, 690, 1050], '築基'); eq(r.cost[7], [2500, 2880, 4380], '元嬰'); ok(r.c0.ok, '夠了就能破 ' + JSON.stringify([r.at, r.c0])); eq([r.c0.cost, r.c0.lose], [40, 20], '花費與失敗散去的'); eq([r.c5.ch - r.c0.ch, r.c1.ch - r.c0.ch, r.c1.cost, r.cx.cost], [5, 20, 80, 80], '多投最多一倍、多兩成'); ok(r.c1.parts.includes('多投道韻'), '明細有寫'); ok(!r.poor.ok && r.poor.reqs.includes('道韻 40✗') && r.not === false && r.poor2 === 30, '不夠就不能破、也不扣 ' + JSON.stringify([r.poor, r.not])); eq(r.fail, [false, 980, true, 120], '失敗：只散一半，修為一點不動 ' + JSON.stringify(r.diff || '')); eq(r.fail2, [960, true], '多投的失敗也只散一半'); eq(r.pity.ch - r.c0.ch, 10, '失敗兩次，機會多一成'); eq(r.win.slice(1), [10, 1, true], '破開：上限加十，花費全用掉'); ok(r.cap[0][0] >= 88 && r.cap[2][0] === 95 && Math.abs(r.cap[2][1] - r.cap[0][1] * (1 + r.cap[0][2])) < 2, '機會到頂，多的不收 ' + JSON.stringify(r.cap)); ok(!r.low.ok, '還沒練滿不能破'); near(r.rate[0] * 100, r.rate[1], .12, '四百次的成功率');
  }
  // ---- 大境界突破：與舊版一樣，也不用道韻 ----
  const great = s => { const o = [], A = { T1: [0, 12], T2: [1, 25], T3: [2, 45], T4: [3, 80], T5: [3, 90, 4, 95], T6: [3, 90, 5, 190], T7: [3, 90, 6, 290] }; for (const id in A) for (const win of [true, false]) { const q = A[id], d = JSON.parse(JSON.stringify(s)); d.realm = Object.assign({}, d.realm, { cd: { brk: 0 } }); Object.assign(d.realm.m, { r: q[0], lv: q[1], xp: 40 }); d.realm.i = q[2] ? { r: q[2], lv: q[3], xp: 60, hist: [] } : null; TT.load(d); const R = XX.realm; Object.assign(R.state().m, { r: q[0], lv: q[1], xp: 40 }); if (q[2]) Object.assign(R.state().i, { lv: q[3], xp: 60 }); const c = R.can(id), h = XX.dao ? XX.dao.have() : 0; if (win) o.push([id, c.chance, c.parts, c.reqs.map(x => x[0]), c.why]);
    let e = ''; try { XX.debug.breakthrough(id, win, .6); } catch (x) { e = String(x).slice(0, 60); } const t = R.state(); o.push([id, win, e, t.m.r, t.m.lv, Math.round(t.m.xp), t.i && [t.i.r, t.i.lv, Math.round(t.i.xp)], t.tries[id], XX.dao ? XX.dao.have() - h : 0]); } return o; };
  if (want('great')) {
    const a = await E(great, SAVES.a5_di); ok(a.length === 21 && a.every(q => q.length !== 9 || q[8] === 0 && !q[2]), '大境界突破不動道韻 ' + JSON.stringify(a.filter(q => q[2] && q.length === 9))); ok(a.filter(q => q[1] === false && (q[0] < 'T4' ? q[5] !== 40 || q[4] < 12 : q[0] > 'T4' && q[6][2] !== 60)).length >= 5, '失敗照樣跌修為 ' + JSON.stringify(a.filter(q => q[1] === false)));
    const base = opt('base'); if (base) { const p2 = await boot(base), b = await p2.evaluate(great, SAVES.a5_di); let n = 0; a.forEach((q, i) => { if (JSON.stringify(q) !== JSON.stringify(b[i])) { if (n++ < 3) console.log('  ' + JSON.stringify(q) + ' ≠ ' + JSON.stringify(b[i])); } }); eq([n, a.length], [0, b.length], '與舊版逐項相同'); await p2.close(); }
  }
  // ---- 舊存檔、新的一局、存了再讀 ----
  if (want('saves')) {
    for (const k in SAVES) { const s = SAVES[k], r = await E(s => { const o = {}; TT.load(s); const R = XX.realm, D = XX.dao, st = R.state(); o.isOld = XX.save.isSave(s); o.have = D.have(); o.next = Math.max(D.cost(st.m.r, R.xN(st.m.r)), st.i ? D.cost(st.i.r, R.xN(st.i.r)) : 0); o.m = [st.m.r, st.m.lv]; o.i = st.i && [st.i.r, st.i.lv]; const d = TT.dump(); o.saved = d.dao && d.dao.q; TT.load(d); TT.load(TT.dump()); o.twice = D.have(); D.spend(500); TT.load(TT.dump()); o.spent = D.have(); return o; }, s); eq(r.have, r.isOld ? 1000 + 3 * r.next : 1000, k + ' 補發'); ok(r.twice - r.have >= 0 && r.twice - r.have < 3 && Math.abs(r.have - 500 - r.spent) < 3, k + ' 只補一次 ' + JSON.stringify(r)); eq([r.m, r.i], [[s.realm.m.r, s.realm.m.lv], s.realm.i ? [s.realm.i.r, s.realm.i.lv] : null], k + ' 境界不變'); }
    const g = await E(s => [[1, 20, 0, null], [3, 20, 0, [5, 1, 0]], [3, 40, 1, [7, 30, 5]]].map(([r, lv, n, i]) => { const d = JSON.parse(JSON.stringify(s)); d.realm.m.r = r; d.realm.m.lv = lv; d.realm.flags = Object.assign({}, d.realm.flags, { ['xr' + r]: n }); if (i) { d.realm.i = { r: i[0], lv: i[1], xp: 0, hist: [] }; d.realm.flags['xr' + i[0]] = i[2]; } TT.load(d); const q = XX.realm.state(); return [XX.dao.have(), q.m.r, q.i && q.i.r]; }), SAVES.a5_di); eq(g, [[1120, 1, null], [2800, 3, 5], [14140, 3, 7]], '舊存檔：後天、剛到築基、元嬰破過五次');
    const r = await E(() => { const o = {}, D = XX.dao, d = TT.dump(); d.dao = { q: NaN, s: -4, f: [], a: 'x' }; TT.load(d); o.bad = [D.have() >= 1000, D.view().today]; d.dao = { v: 1, q: 777.4, k: 0, s: 1400, a: 3, w: 60, f: { run: 1 } }; TT.load(d); const v = D.view(); o.old = [v.have, v.today, v.pool, v.firsts]; XX.debug.newChar(); TT.step(1); o.nw = [D.have(), D.view().firsts]; return o; });
    eq(r.bad, [true, 0], '壞掉的欄位當作舊存檔'); eq(r.old, [777, 0, 60, 1], '隔天的存檔'); eq(r.nw, [1000, 0], '新的一局從一千開始');
  }
  // ---- 打掃：互動、走開就停、掃完再落 ----
  if (want('sweep')) {
    const r = await E(() => { TT.clean(); TT.ready(30); const o = {}, W = XX.sweep, P = S.player, h = W.heaps[6]; for (const q of W.heaps) { q.m.hide = false; q.it.off = false; } o.y = W.heaps.map(q => +(q.y - XX.groundY(q.x, q.z, q.y + .5)).toFixed(2)); XX.teleport(h.x, h.z + 1.1, Math.PI); TT.step(.5); const c = XX.playerFx.currentInteractable(); o.label = c && c.label; TT.tap('interact'); TT.step(.6); o.on = W.busy; TT.go([[h.x + 9, h.z + 9]], true, 1.2); o.off = [W.busy, h.m.hide]; XX.teleport(h.x, h.z + 1.1, Math.PI); TT.step(.5); TT.tap('interact'); TT.step(4); o.done = [W.busy, h.m.hide]; XX.teleport(h.x + 20, h.z + 12, 0); TT.step(470); o.wait = h.m.hide; TT.step(20); o.back = h.m.hide; return o; });
    ok(r.y.every(v => Math.abs(v) < .1), '落葉都在地上 ' + r.y); eq(r.label, '掃落葉', '提示'); eq([r.on, r.off, r.done], [true, [false, false], [false, true]], '走開就停、做完才算'); eq([r.wait, r.back], [true, false], '八分鐘後又落');
  }
  if (want('panel')) for (const [w, h] of [[1280, 720], [390, 844], [844, 390]]) {
    await page.setViewportSize({ width: w, height: h }); const shot = async n => { await E(() => { __PERF.frame(33); __PERF.frame(33); }); if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, n + '-' + w + 'x' + h + '.png') }); } };
    const r = await E(() => { TT.clean(); TT.ready(30); document.body.classList.toggle('touch', innerWidth < 900 || innerHeight < 480); const R = XX.realm, s = R.state(); s.m.lv = R.xCap(s.m.r); s.m.xp = R.need('m'); s.cd.brk = 0; XX.dao._.set(4200); XX.player.mp = XX.player.mpMax; XX.ui.open('sheet'); TT.step(.3); const e = document.querySelector('.sh-dao'), x = document.querySelector('.sh-bk.xb'), B = [...document.querySelectorAll('.xm button')]; const o = { box: e && e.innerText, card: x && x.innerText, n: B.length, small: B.filter(b => b.getBoundingClientRect().height < (document.body.classList.contains('touch') ? 34 : 22)).length }; const q = e && e.getBoundingClientRect(); o.in = q && q.left >= 0 && q.right <= innerWidth + 1; if (B[2]) { B[2].click(); o.on = document.querySelector('.xm button.on').textContent; o.card2 = document.querySelector('.sh-bk.xb').innerText; document.querySelector('.sh-bk.xb').scrollIntoView({ block: 'center' }); } return o; });
    ok(/道韻/.test(r.box || '') && /破限/.test(r.box) && /機會 \d+%/.test(r.box) && r.in, w + ' 境界頁有道韻 ' + r.box); ok(r.n === 10 && !r.small && r.on === '+10%' && /只散去道韻/.test(r.card2 || ''), w + ' 可以多投 ' + JSON.stringify(r)); await shot('sheet'); await E(() => { const e = document.querySelector('.sh-dao'); if (e) e.scrollIntoView({ block: 'center' }); }); await shot('dao');
    const t = await E(() => { XX.setState('play'); TT.clean(); document.querySelectorAll('.xh-x').forEach(b => b.offsetParent && b.click()); TT.step(.5); XX.saga.open('today'); return document.querySelector('#xxSaga main').innerText; }); ok(/道韻　今日得 \d/.test(t), w + ' 今日有道韻'); await shot('today');
    const g = await E(() => { const b = document.querySelector('#xxSaga [data-a=close]'); if (b) b.click(); TT.clean(); XX.hud.over.open('help'); const p = [...document.querySelectorAll('#xhHelp .gr h4')].find(q => q.textContent === '道韻'); if (p) p.nextElementSibling.scrollIntoView({ block: 'center' }); return p && p.nextElementSibling.textContent; }); ok(/煙雨鎮/.test(g || ''), w + ' 說明裡有道韻'); await shot('help');
    const n = await E(() => { XX.hud.over.close(); XX.setState('play'); TT.clean(); TT.step(12); XX.teleport(-12.5, -222, 1.2); TT.step(1); XX.emit('daoHint', '跑步・道韻漸濃'); TT.step(1.2); const e = document.getElementById('xxDao'), q = e.getBoundingClientRect(); return [e.className, e.textContent, q.left >= 0 && q.right <= innerWidth]; }); eq(n, ['on', '跑步・道韻漸濃', true], w + ' 一行小字'); await sleep(900); await shot('hint');
  }
  eq(await E(() => XX.debug.errors().filter(e => !/palette full/.test(JSON.stringify(e)))), [], '遊戲自己記下的錯誤');
} catch (e) { bad++; console.log('✗ ' + (e.stack || e)); }
await br.close(); if (errs.length) { bad++; console.log('✗ 頁面錯誤 ' + [...new Set(errs)].slice(0, 5).join('\n')); }
console.log((bad ? '不合格 ' + bad + ' 項，' : '全部合格，') + good + ' 項通過・' + Math.round((Date.now() - T0) / 1000) + ' 秒'); process.exit(bad ? 1 : 0);
