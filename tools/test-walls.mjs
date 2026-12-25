#!/usr/bin/env node
// 牆的測試：主角從建築旁幾百個起點往各方向走、跑、閃避、跳、衝、擊退、御劍、低幀率，數穿牆、穿樓板、關在裡面、落到地底。
//
//   node tools/test-walls.mjs [--file built.html] [--areas town,qzCity] [--n 25] [--seed 12345] [--quality low|high]
//                             [--roof 1] [--routes 1] [--out result.json]
//
// 判定用 tools/test-walls-page.js 自己的線段對三角面，不問遊戲碰撞的答案，修改前後都能量。每個起點 × 12 種動作。
//   wall / floor  胸口走過的路穿過牆 / 樓板      trap  結束時站的地方算不出路出去      stay  其中再往六方各推 3 秒仍出不去、也沒被救
//   below  在地面以下      resc  被送回開闊處的次數
// --routes 1：另外沿所有道路、城門、天梯自動走，看走得通的有沒有變少。最後一定跑「特別情形」（傳送、重生、密封屋、技能衝刺、脫困…）。
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), A = {};
for (let v = process.argv.slice(2), i = 0; i < v.length; i += 2) A[v[i].replace(/^--/, '')] = v[i + 1];
const sleep = ms => new Promise(r => setTimeout(r, ms));
let file = A.file ? path.resolve(A.file) : null, tmp = null;
if (!file) { tmp = file = path.join(os.tmpdir(), `sky-walls-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
// 與 look.mjs 共用的名額：這台機器同時最多 2 個瀏覽器
const SL = path.join(os.tmpdir(), 'sky-look-slots'); fs.mkdirSync(SL, { recursive: true }); let slot = null; const alive = p => { try { process.kill(p, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
while (!slot) { for (let i = 0; i < +(process.env.LOOK_SLOTS || 2) && !slot; i++) { const f = path.join(SL, 's' + i); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; } catch (e) { try { const p = +fs.readFileSync(f, 'utf8'); if (p && !alive(p)) fs.unlinkSync(f); } catch (e2) { /* */ } } } if (!slot) await sleep(900); }
const free = () => { try { if (slot) fs.unlinkSync(slot); if (tmp) fs.unlinkSync(tmp); } catch (e) { /* */ } slot = tmp = null; }; process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); });

const { chromium } = require('playwright'), t0 = Date.now(), log = s => console.log(`[walls ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] }); const errs = []; let code = 0;
try {
  const page = await br.newPage({ viewport: { width: 960, height: 540 } }); page.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 500))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::ERR|fonts/.test(m.text())) errs.push(m.text().slice(0, 500)); });
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') }); await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 });
  const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f)) return; if (Date.now() - t > ms) throw new Error(m); await sleep(300); } };
  await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 180000, 'boot');
  await page.evaluate(() => { const b = document.querySelector('[data-a=new]'); if (b) b.click(); const k = document.querySelector('#xhNewG [data-a=skip]'); if (k) k.click(); });
  await until(() => { try { if (XX.creator && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 120000, 'play');
  await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, 'loop');
  await page.evaluate(q => { __PERF.armClock(); window.autoQuality = function () { }; XX.setQuality(q); XX.setState('play'); XX.debug.setLevel(20); const st = document.createElement('style'); st.textContent = 'body>*:not(canvas):not(script){opacity:0!important}'; document.head.appendChild(st); if (XX.drawUI) XX.drawUI.length = 0; }, A.quality || 'high');
  await page.evaluate(() => { XX.qingming.go('qz_city'); XX.debug.step(5, 1 / 30); __PERF.frame(); }); await sleep(2500);
  await page.evaluate(async () => { for (let i = 0; i < 900 && !(XX.qzKit && XX.qzKit.on); i++) { XX.debug.step(1, 1 / 30); if (i % 10 === 0) await new Promise(r => setTimeout(r, 5)); } });
  // 紫雲外麓走近才建：先去站一會
  await page.evaluate(async () => { XX.qingming.go('qz_ziyun_foot'); for (let i = 0; i < 200; i++) { XX.debug.step(1, 1 / 30); if (i % 10 === 0) await new Promise(r => setTimeout(r, 1)); } });
  await page.addScriptTag({ path: path.join(ROOT, 'tools/test-walls-page.js') });
  const ids = A.areas ? A.areas.split(',') : await page.evaluate(() => Object.keys(WALLS.AREAS)), cols = ['n', 'wall', 'floor', 'trap', 'stay', 'below', 'resc'], tot = {}, by = {}, fails = [], res = {}; log('ready');
  for (const id of ids) {
    const t = {}; let st = 0; const N = +(A.n || 25), part = 10;   // 分段跑，一次 evaluate 不太久
    for (let k = 0; k * part < N; k++) { const r = await page.evaluate(([a, o]) => WALLS.run(a, o), [id, { n: Math.min(part, N - k * part), seed: +(A.seed || 12345) + k * 7919, roof: !!A.roof }]); st += r.starts; fails.push(...r.fails); for (const m in r.sum) for (const c of cols) { t[c] = (t[c] || 0) + r.sum[m][c]; (by[m] = by[m] || {})[c] = (by[m][c] || 0) + r.sum[m][c]; } if (!r.starts) break; }
    res[id] = t; for (const c of cols) tot[c] = (tot[c] || 0) + (t[c] || 0); log(`${id} 起點 ${st}｜` + cols.map(c => c + ' ' + (t[c] || 0)).join('  '));
  }
  for (const m in by) log('  ' + m.padEnd(9) + cols.map(c => c + ' ' + by[m][c]).join('  ')); log('合計 ' + cols.map(c => c + ' ' + tot[c]).join('  '));
  for (const f of fails.filter(f => f.cross || f.stay || f.below || f.err).slice(0, 30)) log('  ' + f.area + ' ' + f.m + ' ' + (f.err || (f.cross ? f.cross.cls + ' ' + f.cross.at.map(v => v.toFixed(1)) : f.stay ? '出不去' : '地底') + ' → ' + f.end.map(v => v.toFixed(1))));
  if (tot.wall || tot.floor || tot.stay || tot.below || fails.some(f => f.err)) code = 1;
  if (A.routes) { const r = await page.evaluate(() => { const L = WALLS.routes(), o = {}; for (const k in L) o[k] = WALLS.follow(L[k], 0); return o; }); res.routes = r; const v = Object.values(r); log(`路線 ${v.length} 條，走到底 ${v.filter(q => q.ok).length}，途中被救 ${v.filter(q => q.resc).length}`); }
  const ex = await page.evaluate(() => WALLS.extra()); res.extra = ex; for (const [t, ok, s] of ex) { log((ok ? '過 ' : '不過 ') + t + '：' + s); if (!ok) code = 1; }
  if (A.out) fs.writeFileSync(A.out, JSON.stringify({ tot, res, fails }, null, 1));
} catch (e) { code = 1; console.error(String(e.stack || e).slice(0, 1500)); }
{ const k = errs.filter(e => /palette full/.test(e)).length; if (k) { console.log('注意：' + k + ' 則「palette full」（46-figures：一次走遍所有地點，人物配色格不夠；與牆無關）'); for (let i = errs.length - 1; i >= 0; i--) if (/palette full/.test(errs[i])) errs.splice(i, 1); } }
if (errs.length) { code = 1; console.log('頁面錯誤：\n ' + [...new Set(errs)].slice(0, 12).join('\n ')); }
await Promise.race([br.close().catch(() => { }), sleep(8000)]); free(); process.exit(code);
