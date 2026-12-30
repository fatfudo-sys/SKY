// Which layout a device gets (touch / keyboard and mouse), and that a real mouse never drives the touch stick.
//   node tools/test-input.mjs --file OUT.html [--shot DIR]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import path from 'node:path'; import { pathToFileURL } from 'node:url';
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : ''; }, file = pathToFileURL(path.resolve(arg('file'))).href, shot = arg('shot');
let ok = 0, bad = 0; const T = (n, c, d) => { if (c) ok++; else { bad++; console.log('FAIL ' + n, JSON.stringify(d)); } }, sleep = ms => new Promise(r => setTimeout(r, ms));
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const PHONE = { viewport: { width: 860, height: 400 }, isMobile: true, hasTouch: true }, PC = { viewport: { width: 1280, height: 720 } }, PCT = { ...PC, screenTouch: true };
async function open(o, pref, q = '') {
  const { screenTouch, ...c } = o, cx = await br.newContext(c), pg = await cx.newPage(); pg.setDefaultTimeout(0); pg.errs = []; pg.on('pageerror', e => pg.errs.push(String(e).slice(0, 300)));
  if (screenTouch) await pg.addInitScript(() => { window.ontouchstart = null; });      // what Chrome shows on a PC with a touch screen
  if (pref) await pg.addInitScript(p => { if (!sessionStorage.seed) { sessionStorage.seed = 1; localStorage.xxInput = p; } }, pref);
  await pg.goto(file + q, { waitUntil: 'commit', timeout: 0 }); await pg.waitForFunction(() => document.getElementById('loading')); return pg;
}
const until = async (pg, f) => { for (let i = 0; i < 2000; i++) { if (await pg.evaluate(f).catch(() => false)) return; await sleep(300); } throw new Error('timeout ' + f); };
async function play(pg) {
  await until(pg, () => { const l = document.getElementById('loading'); return (!l || getComputedStyle(l).display === 'none') && !!document.querySelector('[data-a=new]') && window.XX && XX.state === 'title'; });
  await pg.evaluate(() => document.querySelector('[data-a=new]').click()); await sleep(800); await pg.evaluate(() => { const b = document.querySelector('[data-a=skip]'); b && b.click(); });
  await until(pg, () => { try { if (XX.creator && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { /* not open yet */ } return XX.state === 'play'; });
  await pg.evaluate(() => { XX.setQuality('low'); XX.enemySys.tune.spawner = false; XX.enemySys.clear(); }); await sleep(3000);
}
const st = pg => pg.evaluate(() => { const z = document.getElementById('vjZone'), b = document.getElementById('vjBase'); return { touch: document.body.classList.contains('touch'), zone: !!z && getComputedStyle(z).display !== 'none', ring: !!b && getComputedStyle(b).display !== 'none' && !!b.offsetParent, act: VPAD.act, on: VPAD.on, IS: IS_TOUCH, yaw: S.cam.yaw }; });
// ---- who gets what (decided before anything is drawn)
for (const [n, o, pref, q, want] of [['PC', PC, '', '', false], ['有觸控螢幕的電腦', PCT, '', '', false], ['手機', PHONE, '', '', true], ['電腦選觸控', PCT, 'touch', '', true], ['手機選鍵鼠', PHONE, 'mouse', '', false], ['亂寫的設定', PCT, 'x', '', false], ['pad=1', PC, '', '?pad=1', true]]) {
  const pg = await open(o, pref, q), r = await pg.evaluate(() => typeof XX_INPUT === 'undefined' ? null : XX_INPUT.touch); T(n, r === want, r); await pg.context().close();
}
const drag = async (pg, x, y) => { await pg.mouse.move(x - 30, y); await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + 60, y - 5, { steps: 6 }); await sleep(400); const r = await st(pg); await pg.mouse.up(); await sleep(200); return r; };
await Promise.all([(async () => {      // a PC with a touch screen, played with the mouse
  const pg = await open(PCT); await play(pg); const a = await st(pg); T('電腦介面', !a.touch && !a.on && !a.IS && !a.zone, a);
  const b = await drag(pg, 200, 560); T('左下角拖滑鼠：沒有轉盤', !b.ring && !b.act, b); T('左下角拖滑鼠：轉視角', Math.abs(b.yaw - a.yaw) > .05, [a.yaw, b.yaw]); if (shot) await pg.screenshot({ path: shot + '/pc.jpg', type: 'jpeg', quality: 85 });
  await pg.evaluate(() => canvas.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', pointerId: 77 }))); await sleep(500); T('手指碰到：告訴他哪裡換', await pg.evaluate(() => /操作介面/.test([...document.querySelectorAll('.xh-toast')].map(e => e.textContent).join())), 0);
  await pg.evaluate(() => { canvas.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', pointerId: 77 })); XX.ui.openPause ? XX.ui.openPause() : dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); }); await sleep(800);
  T('設定顯示自動', await pg.evaluate(() => { const r = document.querySelector('#xhPause [data-r=inp]'); r.scrollIntoView({ block: 'center' }); return r.querySelector('button.on').textContent === '自動' && r.offsetHeight > 0; }), 0); if (shot) await pg.screenshot({ path: shot + '/row.jpg', type: 'jpeg', quality: 85 });
  const at = await pg.evaluate(() => { const r = document.querySelectorAll('#xhPause [data-r=inp] button')[1].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await pg.mouse.click(...at); await sleep(800);
  const y = await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(e => e.textContent === '重新載入' && e.offsetParent); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); T('問要不要重新載入', !!y, y);
  if (y) { await Promise.all([pg.waitForNavigation({ waitUntil: 'commit' }), pg.mouse.click(...y)]); await pg.waitForFunction(() => typeof XX_INPUT !== 'undefined'); T('重新載入後是觸控', await pg.evaluate(() => XX_INPUT.touch && XX_INPUT.pref === 'touch'), 0); }
  T('電腦：沒有錯誤', !pg.errs.length, pg.errs); await pg.context().close();
})(), (async () => {                   // a tablet with a mouse plugged in
  const pg = await open(PHONE); await play(pg); const a = await st(pg); T('手機介面', a.touch && a.on && a.IS && a.zone, a);
  const c = await pg.context().newCDPSession(pg), tch = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const finger = async n => { await tch('touchStart', [{ x: 150, y: 300 }]); await tch('touchMove', [{ x: 190, y: 290 }]); await sleep(300); const r = await st(pg); T(n + '：手指推得動轉盤', r.ring && r.act, r); if (shot) await pg.screenshot({ path: shot + '/finger.jpg', type: 'jpeg', quality: 85 }); await tch('touchEnd', []); await sleep(200); const e = await st(pg); T(n + '：放開就停', !e.act && !e.ring, e); };
  await finger('一開始'); await pg.evaluate(() => { S.cam.yaw = 0; }); const b = await drag(pg, 150, 300); T('滑鼠：沒有轉盤', !b.ring && !b.act && !b.zone, b); T('滑鼠：轉視角', Math.abs(b.yaw) > .03, b.yaw); if (shot) await pg.screenshot({ path: shot + '/mouse.jpg', type: 'jpeg', quality: 85 });
  await tch('touchStart', [{ x: 560, y: 120 }]); await tch('touchEnd', []); await sleep(200); T('手指一碰，轉盤區回來', (await st(pg)).zone, 0); await finger('回來以後'); T('手機：沒有錯誤', !pg.errs.length, pg.errs); await pg.context().close();
})()].map(p => p.catch(e => T('跑完', false, String(e).slice(0, 300)))));
await br.close(); console.log(ok + ' ok, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
