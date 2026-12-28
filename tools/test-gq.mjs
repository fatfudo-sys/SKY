#!/usr/bin/env node
// 畫質細項 (src/xx/04-gq.js, docs/modules/graphics-rows.md): grass, leaf, water, mat each on its own level or following 畫質.
//   node tools/test-gq.mjs [--file built.html] [--part default,rows,mix,switch,save,panel] [--shots DIR]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { chromium } = createRequire(import.meta.url)('playwright');
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1];
let file = A.file && path.resolve(A.file); if (!file) { file = path.join(os.tmpdir(), `sky-gq-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
const has = p => !A.part || A.part.split(',').includes(p), PT = +(process.env.LOOK_PATIENCE || 3), sleep = ms => new Promise(r => setTimeout(r, ms));
let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t + (c ? '' : '  ' + JSON.stringify(x))); };
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] }), errs = [];
const HW = () => { const P = WebGL2RenderingContext.prototype, g = P.getParameter; P.getParameter = function (k) { return k === 0x9246 || k === 0x1F01 ? 'AMD Radeon(TM) 8060S Graphics (test)' : g.call(this, k); }; };   // a stored level is not used on a software renderer: name a real card
const COUNT = () => { const P = WebGL2RenderingContext.prototype, c = P.createTexture, d = P.deleteTexture; window.__tex = 0; P.createTexture = function () { window.__tex++; return c.call(this); }; P.deleteTexture = function (t) { if (t) window.__tex--; return d.call(this, t); }; };
async function open(o = {}) {
  const ctx = await br.newContext({ viewport: { width: o.w || 640, height: o.h || 360 }, deviceScaleFactor: o.dpr || 1, hasTouch: !!o.touch, isMobile: !!o.touch }), page = await ctx.newPage();
  page.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|fonts\.g|net::ERR_/.test(m.text())) errs.push(m.text().slice(0, 400)); });
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') }); await page.addInitScript(COUNT); if (o.hw) await page.addInitScript(HW);
  if (o.settings) await page.addInitScript(s => { if (!sessionStorage.gqSeed) { sessionStorage.gqSeed = 1; localStorage['yunmeng.save.v1'] = JSON.stringify({ settings: s }); } }, o.settings);
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 }); await loaded(page); return page;
}
const until = async (page, f, s, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f)) return; if (Date.now() - t > s * 1000 * PT) throw new Error(m); await sleep(300); } };
const loaded = page => until(page, () => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 120, 'loading screen stuck');
async function play(page) {
  await page.evaluate(() => { document.querySelector('[data-a=new]').click(); const k = document.querySelector('#xhNewG [data-a=skip]'); if (k) k.click(); });
  await until(page, () => { try { if (XX.creator && XX.creator.isOpen && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 90, 'did not reach play');
  await page.evaluate(() => __PERF.startManual()); await until(page, () => !!__PERF.pending, 60, 'no frame callback');
  await page.evaluate(() => {   // helpers: a fixed place, one row or all, and what a frame costs
    __PERF.water = true; window.autoQuality = function () { }; if (AQ.lvl) aqApply(0); XX.debug.step(60, 1 / 30); XX.setTod && XX.setTod.hold && XX.setTod.hold(true); XX.enemySys.cfg && (XX.enemySys.cfg && (XX.enemySys.cfg.spawner = false));
    window.T = {
      go(x, z, yaw) { XX.debug.clearEnemies(); XX.debug.setTod(10); XX.debug.tp(x, z, yaw); XX.debug.step(20, 1 / 30); XX.debug.tp(x, z, yaw); XX.debug.cam(yaw, -.08, 8); T.run(8); },
      run(n) { for (let i = 0; i < n; i++) __PERF.countFrames(1, null, true); },
      set(o) { for (const g of GQ.KEYS) GQ.set(g, o && o[g] || null); },
      cost(n) {   // four frames: one shadow map is drawn every other frame
        T.run(n || 14); let d = 0, k = 0; for (const f of __PERF.countFrames(4, null, true).perFrame) { d += f[0] / 4; k += f[1] / 4000; } return { d: Math.round(d), k: Math.round(k) }; },
      errs: () => XX.errors.map(e => e.label + ' ' + String(e.error).slice(0, 160)) }; });
}
const wait = (page, f, m) => until(page, f, 60, m);
try {
  if (['default', 'rows', 'mix', 'switch'].some(has)) {
    const page = await open(); await play(page);
    if (has('default')) {
      const R = await page.evaluate(() => { const o = { rows: GQ.get(), bad: [], set: XX.save.get('settings', {}) }; T.set();
        const lv = { low: 0, med: 1, high: 2, ultra: 3 };
        for (const q of ['low', 'med', 'high', 'ultra', 'auto']) { if (q === 'auto') { XX.qualityAuto = true; XX.setQuality('ultra'); } else { XX.qualityAuto = false; XX.setQuality(q); }
          for (let r = 0; r <= 8; r++) { aqRung(r, 'test'); for (const g of GQ.KEYS) { const a = [GQ.q(g), GQ.u(g), GQ.tex(g), GQ.texU(g), GQ.l(g), GQ.r(g), GQ.k(g, .37), GQ.own(g), GQ.big(g), GQ.bootLow(g, true), GQ.bootLow(g, false)] + '', b = [qName, ultra(), qName, ultra(), AQ.lvl, AQ.rung, .37, false, XX.ultraBig(), true, false] + ''; if (a !== b) o.bad.push([q, r, g, a, b]); } if (reflDiv() !== AQ.reflDiv || waterP() !== progs.water) o.bad.push([q, r, 'water']); } aqRung(0, 'test'); }
        XX.qualityAuto = false; o.same = {}; T.go(-82, 24, -1.75);
        for (const q of ['med', 'high']) { XX.setQuality(q); T.set(); T.cost(q === 'med' ? 400 : 60); const a = T.cost(60); T.set({ grass: q, leaf: q, water: q, mat: q }); const b = T.cost(60); T.set(); o.same[q] = [a, b, T.cost(60)]; } T.set(); o.err = T.errs(); return o; });
      ok(!Object.keys(R.rows).length && !('gq' in R.set), '沒動過：四項都跟隨畫質，存檔裡沒有這一項', [R.rows, R.set.gq]);
      ok(!R.bad.length, '跟隨時每個答案都等於畫質、極與自動調節本來的值（五種畫質 × 九級）', R.bad.slice(0, 6));
      for (const q in R.same) { const [a, b, c] = R.same[q], in3 = (f, m) => b[f] >= Math.min(a[f], c[f]) - m && b[f] <= Math.max(a[f], c[f]) + m;   /* people walk in and out: between the pictures before and after */ ok(in3('d', 4) && in3('k', a.k * .02), '四項都選「' + q + '」＝畫質「' + q + '」', R.same[q]); }
      ok(!R.err.length, '預設：沒有錯誤', R.err);
    }
    if (has('rows')) {
      const R = await page.evaluate(async () => { const o = {}, zz = ms => new Promise(r => setTimeout(r, ms)); XX.qualityAuto = false; XX.setQuality('med'); T.go(-82, 24, -1.75); const LV = ['low', 'med', 'high', 'ultra'];
        o.grass = []; for (const l of LV) { T.set({ grass: l }); let n = 0; do { T.run(4); await zz(100); } while (l !== 'low' && !XX.grass.ready() && ++n < 80); o.grass.push(T.cost(60)); }
        o.water = []; for (const l of LV) { T.set({ water: l }); T.run(3); let n = 0; while (l === 'low' && waterP() === progs.water && ++n < 100) { T.run(1); await zz(100); } const c = T.cost(12); o.water.push([c.d, c.k, reflDiv(), RFL.fb ? RFL.w : 0, waterP() === progs.water, waterDetail() ? 1 : 0]); }
        T.go(-185, -276, -1.9); o.leaf = []; for (const l of LV) { T.set({ leaf: l }); const c = T.cost(12); o.leaf.push([c.d, c.k, XX.trees.stats().res || 0]); }
        o.mat = []; for (const l of LV) { T.set({ mat: l }); let n = 0; do { T.run(2); await zz(50); } while (l !== 'low' && !XX.cliff.live() && ++n < 200); T.run(6); const s = XX.mat.stats; o.mat.push([XL.on('mat'), XX.cliff.live(), s.ready, s.res, GQ.t('mat')]); }
        T.set(); T.run(6); o.err = T.errs(); return o; });
      console.log('     ' + JSON.stringify(R));
      const up = a => a.every((v, i) => !i || v > a[i - 1]);
      ok(up(R.grass.map(c => c.k)), '草地：每級的三角形都比前一級多', R.grass);
      ok(R.water[0][2] === 0 && R.water[0][3] === 0 && !R.water[0][4], '水面 低：沒有倒影、倒影貼圖已釋放、短著色器', R.water[0]);
      ok(R.water[1][2] === 3 && R.water[2][2] === 2 && R.water[3][2] === 1 && R.water[3][3] > R.water[2][3] && R.water[2][3] > R.water[1][3] && R.water[0][0] < R.water[1][0] && !R.water[1][5] && R.water[2][5], '水面：倒影中 1/3、高 1/2、極 1:1，高起有細節', R.water);
      ok(up(R.leaf.map(c => c[1])) && R.leaf[0][1] < R.leaf[2][1] * .95, '樹葉：每級的三角形都比前一級多，低明顯比高少', R.leaf);
      ok(R.mat[0][0] && !R.mat[0][1] && !R.mat[0][2] && R.mat[0][3] === 0, '物件材質 低：短著色器、沒有岩石細節、材質貼圖已釋放', R.mat[0]);
      ok(R.mat[1][1] && R.mat[1][3] === 256 && R.mat[2][3] === 512 && R.mat[3][3] >= 512 && !R.mat[1][0], '物件材質：256、512、極（桌機 8 GB 為 1024）', R.mat);
      ok(!R.err.length, '各級：沒有錯誤', R.err);
    }
    if (has('mix')) {
      const R = await page.evaluate(async () => { const o = {}, zz = ms => new Promise(r => setTimeout(r, ms)), ready = async () => { let n = 0; while (GQ.q('mat') !== 'low' && !XX.cliff.live() && ++n < 200) { T.run(1); await zz(50); } }; T.go(-82, 24, -1.75); XX.qualityAuto = false;
        XX.setQuality('low'); T.set(); T.run(60); const a = T.cost(20); a.w = RFL.w; a.det = waterDetail(); T.set({ water: 'high' }); const b = T.cost(20); o.lowWater = [a, b, reflDiv(), RFL.w, rndW(), QUALITY[GQ.q('grass')] === Q, waterDetail()]; T.set(); o.lowWater.push(T.cost(20));
        XX.setQuality('high'); T.set(); const c = T.cost(60); T.set({ grass: 'low' }); const d = T.cost(30); o.highGrass = [c, d];
        for (const m of [['low', { grass: 'ultra', leaf: 'ultra', water: 'ultra', mat: 'ultra' }], ['ultra', { grass: 'low', leaf: 'low', water: 'low', mat: 'low' }], ['med', { mat: 'low', leaf: 'high' }], ['low', { mat: 'high' }]]) { XX.setQuality(m[0]); T.set(m[1]); T.run(6); await ready(); T.run(6); }
        // the governor: a row of one's own stays where it is through the ordinary rungs and gives way only at the emergency floor
        XX.setQuality('med'); XX.setAuto('auto'); T.set({ grass: 'high', water: 'high' }); o.gov = []; for (const r of [0, 3, 6, 7, 8]) { aqRung(r, 'test'); o.gov.push([r, GQ.q('grass'), GQ.k('grass', AQ.grass), GQ.l('water'), reflDiv(), GQ.l('leaf') === AQ.lvl]); } T.run(2); aqRung(0, 'test');
        T.set({ mat: 'low' }); aqRung(8, 'test'); o.lowStays = GQ.q('mat'); aqRung(0, 'test'); XX.setQuality('low'); T.set({ mat: 'high' }); aqRung(8, 'test'); o.sos = [GQ.q('mat'), GQ.tex('mat')]; aqRung(0, 'test'); T.set(); XX.setQuality('high'); T.run(4); o.err = T.errs(); return o; });
      console.log('     ' + JSON.stringify(R));
      ok(R.lowWater[2] === 2 && R.lowWater[3] > 0 && !R.lowWater[0].det && R.lowWater[6] && R.lowWater[1].d >= R.lowWater[7].d - 6 && R.lowWater[5], '畫質低＋水面高：有倒影與細節，草仍是低', R.lowWater);
      ok(R.highGrass[1].k < R.highGrass[0].k * .9, '畫質高＋草地低：三角形明顯變少', R.highGrass);
      ok(R.gov.slice(0, 3).every(g => g[1] === 'high' && g[2] === 1 && g[3] === 0 && g[4] === 2 && g[5]), '自動調節 R0–R6 不動自選的項目，其他照舊', R.gov);
      ok(R.gov.slice(3).every(g => g[1] === 'med' && g[2] < 1 && g[3] > 0 && g[4] === 0), 'R7 起（很弱的顯示卡）自選的項目最多到畫質本身', R.gov);
      ok(R.lowStays === 'low' && R.sos[0] === 'low' && R.sos[1] === 'high', '救急時不往上調，貼圖不跟著重做', [R.lowStays, R.sos]);
      ok(!R.err.length, '混搭：沒有錯誤', R.err);
    }
    if (has('switch')) {
      const R = await page.evaluate(async () => { const o = { tex: [] }, zz = ms => new Promise(r => setTimeout(r, ms)), LV = [null, 'low', 'med', 'high']; XX.setQuality('med'); T.go(-82, 24, -1.75);
        const full = async () => { for (const l of ['high', 'low', null]) { T.set(l ? { grass: l, leaf: l, water: l, mat: l } : null); for (let i = 0; i < 40; i++) { T.run(1); await zz(30); } } };
        await full(); T.run(300); await full(); /* the walkers' own pictures arrive in the first few hundred frames, on every build */ o.a = [__tex, T.cost(20)]; for (let i = 0; i < 10; i++) { const t = {}; GQ.KEYS.forEach((g, j) => { const l = LV[(i * 3 + j) % 4]; if (l) t[g] = l; }); T.set(t); T.run(3); await zz(20); } await full(); o.b = [__tex, T.cost(20)];
        GQ.set('leaf', 'high'); GQ.set('leaf', 'low'); GQ.set('leaf', null); o.v = [GQ.set('leaf', 'nonsense'), GQ.set('sky', 'low') || GQ.set('constructor', 'low') || GQ.set('leaf', 'constructor') || GQ.set('leaf', ['low']), GQ.any()]; o.soft = GQ.soft('leaf'); o.err = T.errs(); return o; });
      ok(Math.abs(R.b[0] - R.a[0]) <= 1, '來回切換十次，貼圖數不增加', [R.a, R.b]); ok(Math.abs(R.b[1].k - R.a[1].k) <= R.a[1].k * .1, '切回跟隨，畫面的量回到原來', [R.a, R.b]);
      ok(R.soft, '動過的項目改回跟隨，缺的程式仍在背景準備'); ok(!R.v[0] && !R.v[1] && !R.v[2], '不認得的項目或級別不生效', R.v); ok(!R.err.length, '切換：沒有錯誤', R.err);
    }
    await page.context().close();
  }
  if (has('save')) {
    const page = await open({ hw: true, settings: { quality: 'med', dynRes: true, sfx: false, hints: true, tut: {}, gq: { water: 'high', grass: 'low', leaf: 'constructor', mat: ['low'], sky: 'low' } } });
    let r = await page.evaluate(() => ({ g: GQ.get(), q: qName, s: XX.save.get('settings', {}).quality })); ok(JSON.stringify(r.g) === '{"grass":"low","water":"high"}' && r.q === 'med', '存檔讀回來：有效的用上，不認得的略過', r);
    r = await page.evaluate(() => { const f = document.querySelector('#xhGq'), row = g => f.querySelector('[data-gq=' + g + '] .xh-seg').children; row('leaf')[1].click(); row('water')[0].click(); XX.save.flush(); return [GQ.get(), JSON.parse(localStorage['yunmeng.save.v1']).settings]; }); ok(JSON.stringify(r[0]) === '{"grass":"low","leaf":"low"}' && JSON.stringify(r[1].gq) === JSON.stringify(r[0]) && r[1].quality === 'med', '按一下就存，畫質不變', r);
    await page.reload({ waitUntil: 'load', timeout: 0 }); await loaded(page); r = await page.evaluate(() => GQ.get()); ok(JSON.stringify(r) === '{"grass":"low","leaf":"low"}', '重新載入仍在', r);
    r = await page.evaluate(() => { document.querySelector('#xhGq .xh-gqall').click(); XX.save.flush(); return [GQ.get(), 'gq' in JSON.parse(localStorage['yunmeng.save.v1']).settings, document.querySelector('#xhGq .xh-gqall').disabled, XX.errors.length]; }); ok(!Object.keys(r[0]).length && !r[1] && r[2] && !r[3], '全部跟隨畫質：清掉這一項', r);
    await page.context().close();
    const p2 = await open({ settings: { quality: 'ultra', gq: { mat: 'ultra', grass: 'ultra' } } }); r = await p2.evaluate(() => [GQ.get(), qName]); ok(!Object.keys(r[0]).length && r[1] !== 'ultra', '軟體繪圖：不套用存檔裡的級別', r); await p2.context().close();
  }
  if (has('panel')) {
    const fit = (page, sel) => page.evaluate(sel => { const p = document.querySelector(sel), pr = p.getBoundingClientRect(), o = { p: [pr.left, pr.top, pr.right, pr.bottom].map(Math.round), v: [innerWidth, innerHeight], bad: [], n: 0, on: [] }; for (const r of p.querySelectorAll('.xh-gq')) { r.scrollIntoView({ block: 'center' }); const sp = r.firstElementChild.getBoundingClientRect(), sg = r.querySelector('.xh-seg').getBoundingClientRect(); if (sg.left < sp.right - 1 || sg.right > pr.right || r.scrollWidth > r.clientWidth + 1) o.bad.push([r.dataset.gq, 'overflow']); for (const b of r.querySelectorAll('button')) { const q = b.getBoundingClientRect(), t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); o.n++; if (t !== b || q.width < 24 || q.height < 28 || b.scrollWidth > b.clientWidth + 1) o.bad.push([r.dataset.gq, b.textContent, Math.round(q.width), Math.round(q.height), t && t.className]); } o.on.push(r.querySelector('.on').textContent); } if (!/^草的/.test(p.querySelector('.xh-gqd').textContent)) o.bad.push('hint'); if (pr.left < -1 || pr.right > innerWidth + 1 || pr.top < -1 || pr.bottom > innerHeight + 1) o.bad.push('panel outside'); return o; }, sel);
    for (const [name, o] of [['電腦', { w: 1280, h: 800, dpr: A.shots ? 2 : 1 }], ['手機直', { w: 390, h: 844, touch: true, dpr: 2 }], ['手機橫', { w: 844, h: 390, touch: true, dpr: 2 }]]) {
      const page = await open(o), tap = async s => { const l = page.locator(s).first(); await l.scrollIntoViewIfNeeded(); o.touch ? await l.tap({ timeout: 60000 * PT }) : await l.click({ timeout: 60000 * PT }); };
      if (A.shots) await page.screenshot({ path: path.join(A.shots, 'title-' + (o.touch ? o.w : 'pc') + '.png'), timeout: 0 });
      await tap('#xhTitle .xh-gqb'); let r = await fit(page, '#xhGq'); ok(!r.bad.length && r.n === 20 && r.on.every(t => t === '跟隨'), name + ' 標題的細項面板：四項五格都按得到，預設跟隨', r); if (A.shots) await page.screenshot({ path: path.join(A.shots, 'panel-title-' + (o.touch ? o.w : 'pc') + '.png'), timeout: 0 });
      await tap('#xhGq .xh-x'); await play(page); await page.evaluate(() => { XX.ui.open('pause'); __PERF.frame(); }); r = await page.evaluate(() => getComputedStyle(document.querySelector('.xh-gqf')).display); ok(r === 'none', name + ' 暫停選單：沒動過就收著', r);
      await tap('#xhPause .xh-gqt'); r = await fit(page, '#xhPause'); ok(!r.bad.length && r.n === 20, name + ' 暫停選單：四項五格都按得到', r);
      await tap('#xhPause [data-gq=water] button:nth-child(2)'); await tap('#xhPause [data-gq=grass] button:nth-child(4)'); r = await page.evaluate(() => [GQ.get(), XX.save.get('settings', {}).gq, document.querySelector('#xhPause .xh-gqt i').textContent, [...document.querySelectorAll('#xhPause .xh-qinfo')].some(e => /＋自訂/.test(e.textContent)), document.querySelector('#xhGq [data-gq=water] .on').textContent]); ok(r[0].water === 'low' && r[0].grass === 'high' && r[1].water === 'low' && r[2] === '已自訂' && r[3] && r[4] === '低', name + ' 按了就生效、就存，兩處面板一致', r);
      if (A.shots) { await page.evaluate(() => { for (let i = 0; i < 20; i++) __PERF.frame(); document.querySelector('#xhPause [data-r=q]').scrollIntoView({ block: 'start' }); }); await page.screenshot({ path: path.join(A.shots, 'panel-pause-' + (o.touch ? o.w : 'pc') + '.png'), timeout: 0 }); }
      await tap('#xhPause .xh-gqall'); r = await page.evaluate(() => [GQ.get(), 'gq' in XX.save.get('settings', {}), XX.errors.map(e => e.label)]); ok(!Object.keys(r[0]).length && !r[1] && !r[2].length, name + ' 全部跟隨畫質', r); await page.context().close();
    }
  }
  ok(!errs.length, '沒有頁面錯誤', errs.slice(0, 5));
} catch (e) { bad++; console.log('FAIL ' + (e.stack || e)); } finally { await Promise.race([br.close().catch(() => { }), sleep(5000)]); if (!A.file) try { fs.unlinkSync(file); } catch (e) { /* */ } }
console.log(bad ? bad + ' failed' : 'all ok'); process.exit(bad ? 1 : 0);
