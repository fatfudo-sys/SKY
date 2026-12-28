#!/usr/bin/env node
// 第八層〈血池〉的規矩：潮的時刻、站在哪裡會濕、傷得多重、鐘之前有沒有四秒、三場血祭的人數與同時人數、倒下與離開之後的水位。說明見 docs/modules/modi-pool.md
//   node tools/test-modi-pool.mjs [--file built.html] [--out r.json] [--patience 6]
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { pageSide } from './test-modi.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = {}; for (let v = process.argv.slice(2), i = 0; i < v.length; i += 2) A[v[i].replace(/^--/, '')] = v[i + 1];

// ---- 在頁面裡跑；要先有 MODIT（test-modi 的 pageSide）並且人在第八層 ----
export function poolSide() {
  const MD = XX.modi, P = S.player, PL = XX.player, ES = XX.enemySys, Q = window.POOLT = {}, DT = 1 / 60, G = MD.pool, step = n => { for (let i = 0; i < n; i++) XX.debug.step(1, DT); }, sleep = ms => new Promise(r => setTimeout(r, ms));
  const go = (x, z) => { const s = MD.live; XX.teleport(s.x + x, s.z + z, 0); P.y = s.y + G.top(x, z); P.vy = 0; }, clean = () => { for (const g of MD.run.G) g.st = 'done'; for (const e of ES.list.slice()) ES.remove(e); };
  // 每個站位過一整次潮：量最高水位、掉了多少氣血、鐘響到水淹上來隔多久
  Q.tide = async () => {
    const T = G.tide, r = { bad: [], spot: {} }; clean(); const spots = { 下臺: [0, -31, 1], 島面: [0, -5, 1], 堤上: [0, -20, 1], 上臺: [0, -44, 0], 高石: [7.8, 7.8, 0], 斜階中段: [24.6, 24.6, 0] };
    for (const [n, [x, z, wet]] of Object.entries(spots)) { T.hold = false; T.call(0); T.level = -1.6; let bell = -1, high = -1, first = -1, top = -9, i = 0, low = 1; go(x, z); PL.hp = PL.hpMax; for (; i < 60 * 14; i++) { XX.debug.step(1, DT); if (i % 60 === 0) await sleep(0); if (bell < 0 && T.phase === 'bell') bell = i; if (high < 0 && T.phase === 'high') high = i; if (high >= 0 && T.phase === 'calm') break; top = Math.max(top, T.level); const k = PL.hp / PL.hpMax; if (first < 0 && k < .995) first = i; low = Math.min(low, k); }
      const v = r.spot[n] = { 水位: +top.toFixed(2), 鐘: +((high - bell) / 60).toFixed(1), 漲: +((i - high) / 60).toFixed(1), 剩: +low.toFixed(3), 沾濕: first < 0 ? null : +((first - bell) / 60).toFixed(1), safe: T.safe(x, z) };
      if (!!wet !== (low < .995) || !!wet === v.safe) r.bad.push(n + ' 乾濕不對'); if (Math.abs(v.鐘 - 4) > .15 || Math.abs(v.漲 - 8) > .15) r.bad.push(n + ' 時刻不對'); if (wet && (v.沾濕 < 3.9 || low < .5)) r.bad.push(n + ' 太快或太痛'); }
    // 只剩一點氣血也淹不死
    T.call(0); T.level = -1.6; go(0, -31); let m = 1; PL.hp = PL.hpMax * .12; for (let i = 0; i < 60 * 12; i++) { XX.debug.step(1, DT); m = Math.min(m, PL.hp / PL.hpMax); } r.last = +m.toFixed(3); if (PL.dead || m < .05) r.bad.push('潮水淹死人'); PL.hp = PL.hpMax;
    // 隔多久一次
    T.t = 0; T.phase = 'calm'; const n0 = T.n; let a = -1, b = -1; go(0, -44); for (let i = 0; i < 60 * 100 && b < 0; i++) { XX.debug.step(1, DT); PL.hp = PL.hpMax; if (i % 90 === 0) await sleep(0); if (T.n === n0 + 1 && a < 0) a = i; if (T.n === n0 + 2) b = i; } r.every = +((b - a) / 60).toFixed(1); if (Math.abs(r.every - 45) > .3) r.bad.push('不是 45 秒');
    T.hold = true; T.t = 0; T.phase = 'calm'; const n1 = T.n; step(60 * 50); if (T.n !== n1) r.bad.push('hold 沒有停住'); T.hold = false; return r;
  };
  // 三場血祭：走到鼎邊才開始、依次開、總人數、同時人數
  Q.rites = async () => {
    const r = { bad: [], n: {}, live: {}, text: [] }; let all = 0; const D = MD.run.F, st = D.status(MD.run); { const N = MD.path, S0 = MD.live, st0 = [S0.x + D.start.x, S0.z + D.start.z]; let far = 0; for (const g of MD.run.G) for (let i = 0; i < 300; i++) { const p = N.spot(S0.x + g.def.x, S0.z + g.def.z, i % 2 ? 2.5 : g.def.r || 6); if (!(N.dist(st0[0], st0[1], p[0], p[1]) < 1e8)) far++; } r.far = far; if (far) r.bad.push('站位走不到 ' + far); } r.text.push(st); step(120); if (ES.list.some(e => e.md)) r.bad.push('還沒走過去就有人');
    for (const id of ['rite1', 'rite2', 'rite3']) { const g = MD.group(id), a = Math.hypot(g.def.x, g.def.z), seen = new Set(); let live = 0; go(g.def.x * (a - 1) / a, g.def.z * (a - 1) / a); G.tide.hold = true; for (let i = 0; i < 60 * 150 && g.st !== 'done'; i++) { XX.debug.step(1, DT); PL.hp = PL.hpMax; if (i % 30 === 0) await sleep(0); let n = 0; for (const e of ES.list) if (e.md && e.alive) { n++; seen.add(e); } live = Math.max(live, n); if (i === 400) r.text.push(D.status(MD.run)); if (i > 420 && i % 9 === 0) { const e = ES.list.find(e => e.md && e.alive && (e.t9 = (e.t9 | 0) + 1)); if (e) XX.combat.damageEnemy(e, e.hpMax, { raw: true }); } }
      r.n[id] = seen.size; r.live[id] = live; all += seen.size; if (g.st !== 'done') r.bad.push(id + ' 清不掉'); if (live > 24) r.bad.push(id + ' 同時太多'); }
    G.tide.hold = false; step(40); r.all = all; r.text.push(D.status(MD.run)); if (all < 84 || all > 96) r.bad.push('總人數 ' + all); const b = MD.group('boss'); if (b.st === 'done') r.bad.push('首領不見了'); r.boss = b.st; return r;
  };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { chromium } = createRequire(import.meta.url)('playwright'), sleep = ms => new Promise(r => setTimeout(r, ms)), PT = +(A.patience || process.env.LOOK_PATIENCE || 1), errs = [], out = {}; let bad = 0, tmp = null, file = A.file ? path.resolve(A.file) : null; if (!file) { tmp = file = path.join(os.tmpdir(), `sky-pool-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  try {
    const page = await br.newPage({ viewport: { width: 640, height: 360 } }); page.setDefaultTimeout(0); page.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 500))); const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f).catch(() => false)) return; if (Date.now() - t > ms * PT) throw new Error('等不到 ' + m); await sleep(300); } };
    await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') }); await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 }); await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 180000, '開機'); await page.evaluate(() => { const b = document.querySelector('[data-a=new]'); b && b.click(); }); await sleep(600); await page.evaluate(() => { const b = document.querySelector('[data-a=skip]'); b && b.click(); });
    await until(() => { try { if (XX.creator && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 120000, '開始'); await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, '迴圈'); await page.evaluate(() => { __PERF.armClock(); window.autoQuality = function () { }; XX.setQuality('low'); XX.debug.setLevel(40); XX.enemySys.tune.spawner = false; XX.enemySys.clear(); }); await page.evaluate(pageSide); await page.evaluate(() => MODIT.ready()); await page.evaluate(poolSide);
    for (const n of ['tide', 'rites']) { const e = await page.evaluate(() => MODIT.enter(8)); if (e) throw new Error(e); const r = out[n] = await page.evaluate(n => POOLT[n](), n); if (r.bad.length) bad++; console.log((r.bad.length ? '不過 ' : '過   ') + n + ' ' + JSON.stringify(r)); await page.evaluate(() => MODIT.leave()); }
    errs.push(...await page.evaluate(() => (window.XX_loadErrors || []).map(e => e.file + ': ' + e.error).concat(XX.errors.slice(0, 12).map(e => e.label + ': ' + String(e.error && e.error.stack || e.error).slice(0, 300)))));
  } catch (e) { bad++; console.error(String(e.stack || e).slice(0, 1200)); }
  if (A.out) fs.writeFileSync(A.out, JSON.stringify(out, null, 1)); if (errs.length) { bad++; console.log('頁面錯誤：\n ' + [...new Set(errs)].slice(0, 12).join('\n ')); } console.log(bad ? '有 ' + bad + ' 項不過' : '全部過'); await Promise.race([br.close().catch(() => { }), sleep(4000)]); if (tmp) try { fs.unlinkSync(tmp); } catch (e) { /* */ } process.exit(bad ? 1 : 0);
}
