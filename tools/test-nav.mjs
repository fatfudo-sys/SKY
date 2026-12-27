#!/usr/bin/env node
// 找路與自動前往的測試：主角由幾個常見的起點，請 XX.auto 走去真正的人、攤位、門、傳送陣，用 XX.debug.step 跑整個遊戲直到停下。
//
//   node tools/test-nav.mjs [--file built.html] [--areas sect,town,plain,qzCity,demon] [--n 14] [--only 字] [--near 1] [--walls 1]
//                           [--rules 0] [--from 起點] [--quality low] [--out result.json] [--ways src/xx/78-navways.js]
//
// 每區 n 個目標（均勻挑），起點輪流換。印出：到了沒有、走了幾秒、重算、卡住、穿牆、落水、每幀找路最多幾毫秒。
// --rules 0 不跑停下的規矩（只重跑某幾個目標、只重算 --ways 時省時間；--areas none 就不走任何目標）。
// 說走路到不了的目標，最後把整張地圖走遍一次來核對（--ways 另外寫出補充路線的檔案）。
// 結束碼 1 = 到達率低於 95%、穿牆、落水、找路單幀超過 --maxms（預設 12，軟體繪圖的機器上含其他程式的干擾）或頁面錯誤。
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), A = {};
for (let v = process.argv.slice(2), i = 0; i < v.length; i += 2) A[v[i].replace(/^--/, '')] = v[i + 1];
const sleep = ms => new Promise(r => setTimeout(r, ms));
let file = A.file ? path.resolve(A.file) : null, tmp = null;
if (!file) { tmp = file = path.join(os.tmpdir(), `sky-nav-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
// 與 look.mjs 共用的名額
const SL = path.join(os.tmpdir(), 'sky-look-slots'); fs.mkdirSync(SL, { recursive: true }); let slot = null; const alive = p => { try { process.kill(p, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
while (!slot) { for (let i = 0; i < +(process.env.LOOK_SLOTS || 2) && !slot; i++) { const f = path.join(SL, 's' + i); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; } catch (e) { try { const p = +fs.readFileSync(f, 'utf8'); if (p && !alive(p)) fs.unlinkSync(f); } catch (e2) { /* */ } } } if (!slot) await sleep(900); }
const free = () => { try { if (slot) fs.unlinkSync(slot); if (tmp) fs.unlinkSync(tmp); } catch (e) { /* */ } slot = tmp = null; }; process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); });
const waysFile = o => { let s = `// 78-navways.js — 找路用的補充路線：道路折線沒有畫到、但走得過去的那幾段（往各處傳送陣、採集點、天梯起點的山徑）。
//   由 tools/test-nav.mjs --ways 走遍整張地圖算出來的，改了地形再跑一次就好。舊了也不要緊：走的時候每一段都會再證實，不通就換路。
//   每條是 x, y, z, x, y, z…（公尺，取整數）
(() => {
'use strict';
const N = window.XX && window.XX.nav; if (!N) return;
const add = (map, L) => L.forEach((a, i) => { const pts = []; for (let k = 0; k < a.length; k += 3) pts.push([a[k], a[k + 1], a[k + 2]]); N.anchors.push({ map, id: 'way_' + map + i, pts }); });
`; for (const k in o) s += `add('${k}', [\n` + o[k].lines.map(l => '  [' + l.flat().join(', ') + ']').join(',\n') + '\n]);\n'; return s + '})();\n'; };
const { chromium } = require('playwright'), t0 = Date.now(), log = s => console.log(`[nav ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] }); const errs = []; let code = 0;
try {
  const page = await br.newPage({ viewport: { width: 640, height: 360 } }); page.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 500))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::ERR|fonts/.test(m.text())) errs.push(m.text().slice(0, 500)); });
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') }); await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 });
  const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f)) return; if (Date.now() - t > ms) throw new Error(m); await sleep(300); } };
  await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 900000, 'boot: loading screen stuck');
  await page.evaluate(() => { const b = document.querySelector('[data-a=new]'); if (b) b.click(); const k = document.querySelector('#xhNewG [data-a=skip]'); if (k) k.click(); });
  await until(() => { try { if (XX.creator && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 600000, 'play');
  await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 300000, 'loop');
  await page.evaluate(q => { __PERF.armClock(); window.autoQuality = function () { }; XX.setQuality(q); XX.setState('play'); XX.debug.setLevel(20); }, A.quality || 'low');
  if (A.walls !== '0') await page.addScriptTag({ path: path.join(ROOT, 'tools/test-walls-page.js') }); await page.addScriptTag({ path: path.join(ROOT, 'tools/test-nav-page.js') });
  if (A.rules !== '0') for (const [n, ok, m] of await page.evaluate(() => NAVT.stops())) { if (!ok) code = 1; log((ok ? '過 ' : '不過 ') + n + (ok ? '' : '：' + m.join('；'))); }
  if (A.rules !== '0') for (const [n, ok, m] of await page.evaluate(() => NAVT.outs())) { if (!ok) code = 1; log((ok ? '過 ' : '不過 ') + n + (ok ? '' : '：' + JSON.stringify(m))); }
  await page.evaluate(() => NAVT.load('city')); const all = await page.evaluate(() => NAVT.list()), areas = (A.areas || 'sect,town,plain,qzCity,demon').split(','), res = []; log(`目標 ${all.length} 個`);
  if (A.near !== '0') for (const s of ['hall', 'town', 'den', 'city', 'market', 'mine']) { await page.evaluate(q => NAVT.load(q), s); log('近處 ' + s + ' ' + JSON.stringify(await page.evaluate(q => NAVT.near(q, 60), s))); }
  for (const a of areas) {
    const trips = a === 'demon' ? await page.evaluate(() => NAVT.demon()) : null;      // 城寨：起點與目標是一對一對的，全部都走
    let L = trips ? trips.map((t, i) => Object.assign({ trip: i }, t[1])) : all.filter(t => t.area === a); if (A.only) L = L.filter(t => new RegExp(A.only).test(t.id)); const n = trips ? L.length : Math.min(L.length, +(A.n || 14)), st = await page.evaluate(q => NAVT.start('', q), a);
    for (let k = 0; k < n; k++) { const t = L[Math.floor((k + .5) * L.length / n)]; let r; try { r = await page.evaluate(([t, s]) => NAVT.go(t, s), [t, A.from || (trips ? trips[t.trip][0] : st[k % st.length])]); } catch (e) { r = { id: t.id, area: a, state: 'error', say: String(e).slice(0, 200) }; } res.push(r);
      log(`${r.state === 'stop' && /御劍/.test(r.say) ? '說走不到' : r.state === 'ok' || r.state === 'near' ? '到 ' : '不到'} ${a} ${r.from}→${r.id} 直線 ${r.straight} 走 ${r.dist} m ${r.sec}s 起步 ${r.first}s 距 ${r.d}${r.prompt ? '' : ' 無提示'} 面向 ${r.face} 重算 ${r.replans} 卡 ${r.stucks} 遇襲 ${r.hits}${r.walls && r.walls.length ? ' 穿牆 ' + r.walls.slice(0, 3).join(' ') : ''}${r.wet ? ' 落水 ' + r.wet + 's' : ''}${r.resc ? ' 被救 ' + r.resc : ''}${r.jump ? ' 跳移 ' + r.jump : ''} 找路 最多 ${r.max} 共 ${r.ms} ms/${r.frames} 幀${r.state === 'ok' ? '' : ' 停在 ' + r.at + '｜' + r.say}`); }
  }
  // 說「走路到不了」的，把整張地圖走遍一次來對：真的走不到就不算失敗
  const big = async () => { await page.evaluate(() => { for (const L of [XX.tick, XX.lateTick]) for (let i = L.length - 1; i >= 0; i--) if (/^(nav|auto)/.test(L[i].label || '')) L.splice(i, 1); window.XX_navCap = 7e6; window.XX_navAnch = XX.nav.anchors.filter(a => !/^way_/.test(a.id)); }); await page.addScriptTag({ path: path.join(ROOT, 'src/xx/78-nav.js') }); await page.evaluate(() => { XX.nav.anchors.push(...window.XX_navAnch); }); return page.evaluate(() => NAVT.ways()); };
  if (A.ways || res.some(r => r.state === 'stop' && /御劍|路斷/.test(r.say))) { const w = await big(), un = new Set(Object.values(w).flatMap(m => m.none.map(s => s.replace(/@.*/, '')))); for (const r of res) if (r.state === 'stop' && /御劍|路斷/.test(r.say) && un.has(r.id)) r.state = 'fly'; log('走遍地圖：走不到的 ' + [...un].join('、')); if (A.ways) fs.writeFileSync(path.resolve(A.ways), waysFile(w)); }
  const v = res.filter(r => r.state !== 'near' && r.state !== 'fly'), ok = v.filter(r => r.state === 'ok'), sum = k => v.reduce((a, r) => a + (r[k] || 0), 0), mx = Math.max(...v.map(r => r.max || 0));
  log(`走得到的 ${v.length} 趟（另 ${res.filter(r => r.state === 'fly').length} 趟目標只能飛到，已說明）`); log(`合計 ${v.length} 趟，到達 ${ok.length}（${(ok.length / v.length * 100).toFixed(1)}%），有互動提示 ${ok.filter(r => r.prompt).length}，重算 ${sum('replans')}，卡住 ${sum('stucks')}，穿牆 ${v.reduce((a, r) => a + (r.walls ? r.walls.length : 0), 0)}，落水 ${sum('wet').toFixed(1)}s，被救 ${sum('resc')}，單幀找路最多 ${mx} ms，超過 3 ms 的幀 ${sum('slow')}/${sum('frames')}`);
  for (const a of areas) { const q = v.filter(r => r.area === a); log(`  ${a} ${q.filter(r => r.state === 'ok').length}/${q.length}`); } for (const r of v.filter(r => r.state !== 'ok')) log(`  不到：${r.area} ${r.from}→${r.id}（${r.say || r.state}）`);
  if (ok.length < v.length * .95 || v.some(r => r.walls && r.walls.length || r.wet > 0) || mx > +(A.maxms || 12)) code = 1; if (A.out) fs.writeFileSync(A.out, JSON.stringify(res, null, 1));
} catch (e) { code = 1; console.error(String(e.stack || e).slice(0, 1500)); }
if (errs.length) { const k = errs.filter(e => !/palette full/.test(e)); if (k.length) { code = 1; console.log('頁面錯誤：\n ' + [...new Set(k)].slice(0, 12).join('\n ')); } }
await Promise.race([br.close().catch(() => { }), sleep(8000)]); free(); process.exit(code);
