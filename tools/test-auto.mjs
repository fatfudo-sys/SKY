#!/usr/bin/env node
// 自動模式的測試：把主角放到幾個地方、打開自動，用 XX.debug.step 跑真正的遊戲，看她打了誰、採了什麼、掉多少血、卡住多久。
//
//   node tools/test-auto.mjs [--file built.html] [--sec 180] [--only 字] [--times 1] [--rules 1] [--places 1] [--quality low] [--lv 等級] [--out result.json]
//
// --only 只跑名字合的地方（maple、mine…；有它就不跑規矩，要跑加 --rules 1；altar 魔宗城寨的妖物比同級強得多，打不打得過不算，只在點名時跑、只看有沒有卡住與出錯），--times 每處重跑幾次：怪是亂數出的，一次的結果不算數。
// 先跑規矩（暫停、接著做、每一種停下、走不到、採光了、帶路遇襲、服丹），再跑各處。各處的主角穿同等級平常怪會掉的裝備。
// busy：一直不停手的人做完同樣的事要花的時間（出手的時間＋走的路＋採集各一秒），佔實際時間的幾成；1 上下就是和專心自己玩差不多。
// 結束碼 1 = 有規矩不過、打錯或採錯了東西、卡住超過 5%、該有收穫的地方沒有收穫，或頁面錯誤。
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), A = {};
for (let v = process.argv.slice(2), i = 0; i < v.length; i += 2) A[v[i].replace(/^--/, '')] = v[i + 1];
const sleep = ms => new Promise(r => setTimeout(r, ms));
let file = A.file ? path.resolve(A.file) : null, tmp = null;
if (!file) { tmp = file = path.join(os.tmpdir(), `sky-auto-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
// 與 look.mjs 共用的名額
const SL = path.join(os.tmpdir(), 'sky-look-slots'); fs.mkdirSync(SL, { recursive: true }); let slot = null; const alive = p => { try { process.kill(p, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
while (!slot) { for (let i = 0; i < +(process.env.LOOK_SLOTS || 2) && !slot; i++) { const f = path.join(SL, 's' + i); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; } catch (e) { try { const p = +fs.readFileSync(f, 'utf8'); if (p && !alive(p)) fs.unlinkSync(f); } catch (e2) { /* */ } } } if (!slot) await sleep(900); }
const free = () => { try { if (slot) fs.unlinkSync(slot); if (tmp) fs.unlinkSync(tmp); } catch (e) { /* */ } slot = tmp = null; }; process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); });
const { chromium } = require('playwright'), t0 = Date.now(), log = s => console.log(`[auto ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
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
  await page.addScriptTag({ path: path.join(ROOT, 'tools/test-auto-page.js') });
  if (A.rules !== '0' && (!A.only || A.rules)) for (const [n, ok, m] of await page.evaluate(() => AUTOT.rules())) { if (!ok) code = 1; log((ok ? '過 ' : '不過 ') + n + (ok ? '' : '：' + m)); }
  const S = +(A.sec || 180), PLACES = [
    ['herbs', '靈竹林外的靈草與礦', { lv: 6, kit: 1, k: 2, pills: 3 }, 'both'], ['town', '煙雨鎮外（只採）', { lv: 9, k: 1, pills: 0 }, 'pick'], ['street', '煙雨鎮街上', { lv: 9, k: 2, sec: 60 }, 'none'],
    ['forest', '青冥林口', { lv: 4, k: 0, pills: 3 }, 'kill'], ['forestW', '青冥林（遠）', { lv: 5, k: 2, r: 2, pills: 3 }, 'both'], ['maple', '落霞楓谷（遠）', { lv: 12, kit: 1, k: 2, r: 2, pills: 5 }, 'both'],
    ['qzforest', '萬年古木靈森', { lv: 16, kit: 1, k: 0, pills: 3 }, 'kill'], ['paddy', '青州平疇（田間除害）', { lv: 16, kit: 1, k: 2, pills: 3 }, 'both'], ['terrace', '雲階梯田（田間除害）', { lv: 18, kit: 1, k: 2, pills: 3 }, 'both'], ['mine', '黑風礦洞', { lv: 18, kit: 1, k: 2, pills: 3 }, 'both'], ['danxia', '丹霞赤焰山', { lv: 24, kit: 1, k: 2, pills: 3 }, 'kill'], ['altar', '血魔殿（城寨）', { lv: 40, kit: 1, k: 2, r: 2, pills: 5 }, 'any'], ['valley', '百獸幽林谷', { lv: 22, kit: 1, k: 2, pills: 3 }, 'kill'], ['city', '青州城', { lv: 20, k: 2, sec: 60 }, 'none']];
  const res = []; if (A.places !== '0') for (const [id, name, o, want] of PLACES) {
    if (A.only ? !new RegExp(A.only).test(id) : want === 'any') continue; for (let k = 0; k < +(A.times || 1); k++) { const r = await page.evaluate(([p, q]) => AUTOT.run(p, q), [id, { r: 1, p: 0, sec: S, ...o, ...(A.lv ? { lv: +A.lv } : {}) }]); r.name = name; res.push(r); const bad = r.wrong.length || r.stuck > r.sec * .05 || want === 'none' && r.kills || /kill|both/.test(want) && !r.kills || /pick|both/.test(want) && !r.picks || r.stopAt && !/none|any/.test(want); if (bad) code = 1;
    log(`${bad ? '不過' : '過 '} ${name} ${r.lv} 級 ${r.sec}s　打 ${r.killMin}/分　採 ${r.pickMin}/分　修為 ${r.expMin}/分　掉血 ${r.dmgMin} 條/分（最低 ${r.minHp}）　丹 ${r.stats ? r.stats.pills : 0}　卡 ${r.stuck}s　busy ${r.busy}${r.wrong.length ? '　錯：' + [...new Set(r.wrong)].join('、') : ''}${r.stopAt ? '　停在 ' + r.stopAt.join('s ') : ''}`); }
  }
  if (A.out) fs.writeFileSync(A.out, JSON.stringify(res, null, 1));
} catch (e) { code = 1; console.error(String(e.stack || e).slice(0, 1500)); }
if (errs.length) { const k = errs.filter(e => !/palette full/.test(e)); if (k.length) { code = 1; console.log('頁面錯誤：\n ' + [...new Set(k)].slice(0, 12).join('\n ')); } }
await Promise.race([br.close().catch(() => { }), sleep(8000)]); free(); process.exit(code);
