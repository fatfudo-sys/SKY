#!/usr/bin/env node
// 極（XX.ultra，docs/modules/perf.md「極：解鎖」）的規則：手選的極不會自動變差；自動與其他畫質照舊；手動設定仍然有效。
//   node tools/test-ultra.mjs [--file built.html] [--shot DIR]      --shot：暫停選單與選「極」時那一行字的截圖
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { chromium } = createRequire(import.meta.url)('playwright');
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
let file = A.file && path.resolve(A.file); if (!file) { file = path.join(os.tmpdir(), `sky-ultra-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
const sleep = ms => new Promise(r => setTimeout(r, ms)), PT = +(process.env.LOOK_PATIENCE || 3); let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t + (c ? '' : '  ' + JSON.stringify(x))); };
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] }), errs = [];
try {
  const page = await br.newPage({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|fonts\.g|net::ERR_/.test(m.text())) errs.push(m.text().slice(0, 400)); });
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') });
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 });
  const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f)) return; if (Date.now() - t > ms) throw new Error(m); await sleep(300); } };
  await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 120000 * PT, 'loading screen stuck');
  await page.evaluate(() => { document.querySelector('[data-a=new]').click(); const k = document.querySelector('#xhNewG [data-a=skip]'); if (k) k.click(); });
  await until(() => { try { if (XX.creator && XX.creator.isOpen && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 90000 * PT, 'did not reach play');
  await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000 * PT, 'no frame callback');
  const R = await page.evaluate(() => {
    const o = {}, q = n => document.querySelector('#xhPause [data-r=q] .xh-seg').children[['auto', 'low', 'med', 'high', 'ultra'].indexOf(n)].click(), sz = () => [canvas.width, canvas.height], note = () => document.querySelectorAll('.xh-un').length;
    const st = () => ({ u: XX.ultra(), on: AQ.on, rung: AQ.rung, lvl: AQ.lvl, lod: AQ.lod, grass: AQ.grass, refl: AQ.reflDiv, sz: sz(), xl: XL.on(), xk: XL.k(), scale: AQ.scale });
    const slow = (ms, n) => { gq.last = null; AQ.js = 1; AQ.jsF = 1; AQ.hold = 0; for (let i = 0; i < n; i++) autoQuality(ms / 1000); };
    o.levels = {}; aqRung(0, 'test'); for (const n of ['low', 'med', 'high']) { q(n); o.levels[n] = st(); }
    slow(60, 120); o.highSlow = st(); XX.setAuto('auto'); aqRung(0, 'test');
    o.note0 = note(); q('ultra'); o.ultra = st(); o.note1 = note(); q('high'); q('ultra'); o.note2 = note(); o.kept = XX.save.get('settings', {});
    slow(60, 200); slow(900, 40); o.slow = st(); o.heavy = ULT.heavy; AQ.t += 1e4; slow(60, 400); aqApply(4); XX.setAuto('fixed', 8); o.pushed = st(); XX.setAuto('auto');
    const draw = () => { ensureSceneFB(rndW(), rndH()); return [SF.w, SF.h, SF.samples, SF.want]; }; o.fb = draw(); o.msaa = [ultMsaa(2880, 1620, true), ultMsaa(3840, 2160, true), gl.getParameter(gl.MAX_SAMPLES)];
    XX.setRenderScale(.5); o.half = st(); XX.setRenderScale(1.5); o.over = st(); q('high'); o.overHigh = st(); q('ultra'); XX.setRenderScale(null);
    XX.fsr.set('quality'); o.fsr = XX.fsr.state(); o.fsrU = st(); XX.fsr.set('off');
    XX.setAuto('off'); q('high'); o.wishOff = st(); XX.setAuto('auto'); q('ultra'); q('high'); o.wishOn = st();
    q('ultra'); const age = []; for (let i = 0; i < 4; i++) { __PERF.countFrames(1, null, true); age.push(SM.c[1].age); } o.mid = age; q('high'); const a2 = []; for (let i = 0; i < 6; i++) { __PERF.countFrames(1, null, true); a2.push(SM.c[1].age); } o.midHigh = a2;
    q('auto'); o.auto = Object.assign(st(), { q: qName, qa: XX.qualityAuto }); XX.setQuality('ultra'); o.autoUltra = XX.ultra(); XX.setQuality('med'); q('ultra'); o.end = st(); o.err = XX.errors.map(e => e.label); return o; });
  const full = s => s.u && !s.on && s.rung === 0 && s.lvl === 0 && s.lod === 1 && s.grass === 1 && s.refl === 1 && !s.xl && s.xk === 1, L = R.levels;
  ok(!L.low.u && !L.med.u && !L.high.u && L.high.on, '低中高不是解鎖的，動態解析度照常', L);
  ok(L.low.sz + '' === '480,270' && L.med.sz + '' === '640,360' && L.high.sz + '' === '800,450' && L.high.refl === 2, '低中高的算繪尺寸與倒影不變', L);
  ok(R.highSlow.rung > 0, '高：畫面慢仍會自動降低', R.highSlow);
  ok(full(R.ultra) && R.ultra.sz + '' === '960,540', '手選極：全開、1.5 倍', R.ultra);
  ok(R.note0 === 0 && R.note1 === 1 && R.note2 === 1 && R.kept.ultraNote === 1, '提示只說一次', [R.note0, R.note1, R.note2]);
  ok(full(R.slow) && R.slow.sz + '' === '960,540' && R.heavy, '極：再慢也不降，慢的畫面分段送出', R.slow);
  ok(full(R.pushed), '極：外部要求降級也不動', R.pushed);
  ok(R.fb[0] === 960 && R.fb[2] === Math.min(8, R.msaa[2]) && R.fb[3] === 8 && R.msaa[0] === 8 && R.msaa[1] === 4, '極：反鋸齒 8（裝置有的話），太大時 4', [R.fb, R.msaa]);
  ok(R.half.sz + '' === '480,270' && R.half.u, '極：手調 50% 仍有效', R.half);
  ok(R.over.sz + '' === '1440,810' && R.overHigh.sz + '' === '800,450', '150% 只在極有效', [R.over, R.overHigh]);
  ok(R.fsr.on && R.fsr.ow === 640 && Math.abs(R.fsr.w - 640 * .77) < 6 && full(R.fsrU), '極：升頻照設定', R.fsr);
  ok(!R.wishOff.on && R.wishOn.on && R.wishOn.scale === 1, '離開極，動態解析度回到玩家的設定', [R.wishOff, R.wishOn]);
  ok(R.mid.every(a => a === 0) && R.midHigh.some(a => a > 0), '極：中層影子每幀重畫；高：照舊隔幀', [R.mid, R.midHigh]);
  ok(R.auto.q !== 'ultra' && R.auto.qa === true && !R.autoUltra && R.auto.on, '自動不會進到解鎖的極', R.auto);
  ok(!R.err.length && !errs.length, '沒有錯誤', [R.err, errs]);
  if (A.shot) { await page.setViewportSize({ width: 1280, height: 900 }); await page.evaluate(() => { XX.fsr.set('perf'); XX.setRenderScale(.5); __PERF.frame(); XX.ui && XX.ui.open ? XX.ui.open('pause') : 0; __PERF.frame(); }); await page.screenshot({ path: path.join(A.shot, 'pause-ultra.png'), timeout: 0 });
    await page.evaluate(() => { XX.fsr.set('off'); XX.ui.open('pause'); XX.hud.settings.ultraNote = 0; const b = document.querySelector('#xhPause [data-r=q] .xh-seg').children; XX.setState('play'); b[3].click(); b[4].click(); __PERF.frame(); XX.ui.open('pause'); __PERF.frame(); }); await sleep(500); await page.screenshot({ path: path.join(A.shot, 'note-ultra.png'), timeout: 0 }); }
} catch (e) { bad++; console.log('FAIL ' + (e.stack || e)); } finally { await br.close().catch(() => { }); }
console.log(bad ? bad + ' failed' : 'all ok'); process.exit(bad ? 1 : 0);
