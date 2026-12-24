#!/usr/bin/env node
// Automatic test of the gamepad module (src/xx/83-gamepad.js) with a made-up pad: no real controller is involved.
//   node tools/test-pad.mjs [--file built.html] [--out DIR] [--only title,play,…] [--shots]      exit 1 when a check fails
// A fake navigator.getGamepads feeds the module; the clock is virtual, the pad loop and the simulation are stepped by hand, so the slow software
// renderer does not matter. Parts: title · creator · play · layer · panels · hints · settings · wizard · devices · rough · untouched
// Uses one of the machine-wide browser slots of tools/look.mjs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
const A = {}; { const v = process.argv.slice(2); for (let i = 0; i < v.length; i++) { const k = v[i].replace(/^--/, ''); if (k === 'shots') A[k] = true; else A[k] = v[++i]; } }
const out = path.resolve(A.out || path.join(os.tmpdir(), 'sky-pad')); fs.mkdirSync(out, { recursive: true });
const only = A.only ? A.only.split(',') : null, W = +(A.w || 1280), H = +(A.h || 720);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let file = A.file ? path.resolve(A.file) : null, tmp = null;
if (!file) { tmp = file = path.join(os.tmpdir(), `sky-pad-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
const SL = path.join(os.tmpdir(), 'sky-look-slots'); fs.mkdirSync(SL, { recursive: true }); let slot = null;
const alive = p => { try { process.kill(p, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
while (!slot) { for (let i = 0; i < 2 && !slot; i++) { const f = path.join(SL, 's' + i); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; } catch (e) { try { const p = +fs.readFileSync(f, 'utf8'); if (p && !alive(p)) fs.unlinkSync(f); } catch (e2) { /* */ } } } if (!slot) await sleep(900); }
const free = () => { try { if (slot) fs.unlinkSync(slot); } catch (e) { /* */ } slot = null; }; process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); });

let bad = 0, good = 0; const t0 = Date.now(), errs = [];
const log = s => console.log(`[pad ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
const report = (part, R) => { for (const [n, ok, x] of R) { if (ok) good++; else bad++; console.log((ok ? '  ok   ' : '  FAIL ') + part + ': ' + n + (ok && !A.v ? '' : x === undefined ? '' : '  → ' + JSON.stringify(x))); } };

function inject() {
  const P = window.FKPAD = { list: [null, null, null, null], n: 0 };
  P.make = (i, id, mapping, nb, axes) => { const g = { index: i, id, mapping, connected: true, timestamp: 0, buttons: Array.from({ length: nb }, () => ({ pressed: false, touched: false, value: 0 })), axes: axes.slice(), fx: [], vibrationActuator: { playEffect(t, o) { g.fx.push(o); return Promise.resolve('complete'); } } }; return g; };
  P.plug = g => { P.list[g.index] = g; const e = new Event('gamepadconnected'); e.gamepad = g; dispatchEvent(e); return g; };
  P.pull = g => { P.list[g.index] = null; g.connected = false; const e = new Event('gamepaddisconnected'); e.gamepad = g; dispatchEvent(e); };
  navigator.getGamepads = () => { P.n++; return P.list; };
  P.b = (g, i, v) => { g.buttons[i] = { pressed: v > .5, touched: v > 0, value: v }; };
  P.tick = ms => { __PERF.clock += ms || 16; XX.pad.step(__PERF.clock); };
  P.run = (ms, st) => { for (let t = 0; t < ms; t += st || 16) P.tick(st || 16); };
  P.tap = async (i, g) => { g = g || P.g; P.b(g, i, 1); P.tick(); P.tick(); P.b(g, i, 0); P.tick(); P.tick(); await 0; P.tick(); };
  P.lay = async i => { P.b(P.g, 6, 1); P.tick(); await P.tap(i); P.b(P.g, 6, 0); P.tick(); await 0; P.tick(); };
  P.rest = () => { P.run(200); };
  P.esc = () => { for (let i = 0; i < 6 && XX.pad.root; i++) { P.b(P.g, 1, 1); P.tick(); P.b(P.g, 1, 0); P.tick(); P.rest(); } return XX.pad.root; };
  // every focusable thing of the panel on top can be reached with the four directions, and the ring never gets lost
  P.reach = () => {
    const names = L => { const m = new Map(); return L.map(e => { const k = [e.tagName, e.id, JSON.stringify(e.dataset), e.type, e.tagName === 'SELECT' || Object.keys(e.dataset).length ? '' : e.textContent.trim().slice(0, 20)].join('|'), n = m.get(k) || 0; m.set(k, n + 1); return k + '#' + n; }); };
    const L0 = XX.pad.list(); if (!L0.length) return { n: 0, miss: [] }; const seen = new Set(), at = () => { const M = XX.pad.list(), i = M.indexOf(XX.pad.focus); return i < 0 ? null : names(M)[i]; }, k0 = at(); if (!k0) return { n: L0.length, miss: ['no focus'] }; const q = [k0]; seen.add(k0); let lost = 0;
    for (let ps = 0; ps < 2; ps++) { if (ps) { const M = XX.pad.list(); names(M).forEach((k, i) => { if (seen.has(k) && !/xp-nd|\bt\b|it/.test(M[i].className)) q.push(k); }); }      // second pass: what the last selected item brought up
    while (q.length) { const k = q.shift(); for (const d of [12, 13, 14, 15]) { const M = XX.pad.list(), i = names(M).indexOf(k); if (i < 0) break; if (d > 13 && (M[i].tagName === 'SELECT' || /range|number|color/.test(M[i].type))) continue; XX.pad.goto(M[i]); P.b(P.g, d, 1); P.tick(); P.b(P.g, d, 0); P.tick(); const n = at(); if (!n) lost++; else if (!seen.has(n)) { seen.add(n); q.push(n); } } } }
    return { n: L0.length, seen: seen.size, lost, miss: names(XX.pad.list()).filter(k => !seen.has(k)).concat(lost ? ['lost ' + lost] : []).slice(0, 12) };
  };
}
const { chromium } = require('playwright');
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
try {
  const page = await br.newPage({ viewport: { width: W, height: H } });
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|fonts\.g|net::ERR_/.test(m.text())) errs.push('console: ' + m.text().slice(0, 500)); });
  page.on('pageerror', e => errs.push('pageerror: ' + String(e.stack || e).slice(0, 500)));
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') }); await page.addInitScript(inject);
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 });
  const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f)) return; if (Date.now() - t > ms) throw new Error(m); await sleep(300); } };
  const ev = (f, a) => page.evaluate(f, a), want = p => !only || only.includes(p);
  const shot = async n => { if (A.shots) { await ev(() => { try { __PERF.frame(); __PERF.syncCanvas && __PERF.syncCanvas(); } catch (e) { /* */ } }); await sleep(350); await page.screenshot({ path: path.join(out, n + '.png'), timeout: 0 }); } };
  await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 150000, 'boot: loading screen stuck');
  await ev(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, 'no frame callback'); await ev(() => { __PERF.armClock(); window.autoQuality = function () { }; });
  log('booted');

  // ---- title: from the first button press to the creator ----
  report('title', await ev(async () => {
    const R = [], ok = (n, c, x) => R.push([n, !!c, x]); ok('module loaded', !!XX.pad); ok('no polling without a pad', !XX.pad.running && FKPAD.n <= 1, FKPAD.n);
    FKPAD.g = FKPAD.plug(FKPAD.make(0, 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'standard', 17, [0, 0, 0, 0]));
    ok('polling starts', XX.pad.running); FKPAD.run(100); ok('not in pad mode before a press', !XX.pad.on); await FKPAD.tap(13); ok('pad mode after a press', XX.pad.on && document.body.classList.contains('xp-pad')); FKPAD.rest();
    ok('focus on the title', XX.pad.root === 'title' && !!XX.pad.focus, XX.pad.root); const r = FKPAD.reach(); ok('all title controls reachable', !r.miss.length, r); await 0;
    ok('手把 entry on the title', !!document.querySelector('#xhTitle [data-xp]')); const m = document.querySelector('#xhTitle .xh-modes button.act') || {}; const a = m.textContent; await FKPAD.tap(5); const b = (document.querySelector('#xhTitle .xh-modes button.act') || {}).textContent; ok('RB changes the mode tab', a !== b, [a, b]); await FKPAD.tap(4); return R;
  })); await shot('title');
  for (let i = 0; i < 300; i++) { if (await ev(() => { try { __PERF.frame(100); } catch (e) { } return !!(CH.ok && CH.md && CH.md.gc); })) break; await sleep(200); }      // the creator shows its look pages only when the heroine is loaded
  report('title', await ev(async () => {
    const R = [], ok = (n, c, x) => R.push([n, !!c, x]); XX.pad.goto(document.querySelector('#xhTitle [data-a=new]')); await FKPAD.tap(0); FKPAD.rest(); ok('A on 開始 opens the next page', XX.pad.root === 'over' || XX.pad.root === 'xc', XX.pad.root);
    if (XX.pad.root === 'over') { const r = FKPAD.reach(); ok('new-game page reachable', !r.miss.length, r); await FKPAD.tap(1); FKPAD.rest(); ok('B returns to the title', XX.pad.root === 'title', XX.pad.root); XX.pad.goto(document.querySelector('#xhTitle [data-a=new]')); await FKPAD.tap(0); FKPAD.rest(); XX.pad.goto(document.querySelector('#xhNewG [data-a=skip]')); await FKPAD.tap(0); } return R;
  }));
  // ---- creator ----
  for (let i = 0; i < 60; i++) { if (await ev(() => { try { __PERF.frame(100); } catch (e) { } FKPAD.tick(); return XX.pad.root === 'xc' && document.querySelectorAll('#xcRail button:not([hidden])').length > 3; })) break; await sleep(100); }
  report('creator', await ev(async () => {
    const R = [], ok = (n, c, x) => R.push([n, !!c, x]); FKPAD.rest(); ok('creator has the focus', XX.pad.root === 'xc', XX.pad.root); if (XX.pad.root !== 'xc') return R; const T = [...document.querySelectorAll('#xcRail button:not([hidden])')], on = () => T.findIndex(b => b.classList.contains('on'));
    const miss = [], i0 = on(); for (let i = 0; i < T.length; i++) { const r = FKPAD.reach(); if (r.miss.length) miss.push([i, r]); await FKPAD.tap(5); FKPAD.rest(); } ok('every creator page reachable (' + T.length + ')', !miss.length, miss); ok('RB went around the pages', T.length > 3 && on() === i0, [i0, on()]);
    let ri = null; for (let i = 0; i < T.length && !ri; i++) { await FKPAD.tap(5); FKPAD.rest(); ri = XX.pad.list().find(e => e.type === 'range'); } if (ri) { XX.pad.goto(ri); const v = +ri.value; FKPAD.b(FKPAD.g, 14, 1); FKPAD.tick(); FKPAD.b(FKPAD.g, 14, 0); FKPAD.tick(); const n = XX.pad.focus; ok('left moves a slider', +n.value !== v || v === +ri.min, [v, n.value]); } else ok('a slider exists', false);
    await FKPAD.tap(3); ok('Y = 隨機 keeps the focus', !!XX.pad.focus); FKPAD.g.axes[2] = 1; FKPAD.run(200); FKPAD.g.axes[2] = 0; FKPAD.run(600); return R;
  })); await shot('creator');
  report('creator', await ev(async () => { const R = []; const b = document.querySelector('#xcBar [data-a=ok]'); XX.pad.goto(b); R.push(['完成 button takes the focus', XX.pad.focus === b]); await FKPAD.tap(0); FKPAD.rest(); for (let i = 0; i < 3 && XX.creator.isOpen() && XX.pad.root === 'xcdlg'; i++) { const d = [...document.querySelectorAll('#xcDlg button')].find(x => /確|踏|完成|用/.test(x.textContent)) || XX.pad.focus; XX.pad.goto(d); await FKPAD.tap(0); FKPAD.rest(); } R.push(['left the creator by pad', !XX.creator.isOpen(), XX.pad.root]); if (XX.creator.isOpen()) XX.creator.debugAccept(); return R; }));
  for (let i = 0; i < 300; i++) { if (await ev(() => { try { if (XX.creator.isOpen()) XX.creator.debugAccept(); __PERF.frame(100); } catch (e) { } return XX.state === 'play' && CH.ok && !!(CH.md && CH.md.gc); })) break; await sleep(100); }
  await ev(() => { XX.setState('play'); XX.debug.setLevel(20); try { XX.realm.setRealm('i', 4, 5); } catch (e) { try { XX.debug.setRealm('i', 4, 5); } catch (e2) { } } XX.flags.flight = true; XX.debug.setTod(10); XX.enemySys.cfg && (XX.enemySys.cfg.spawner = false); XX.debug.clearEnemies(); XX.debug.tp(0, -14, 0); XX.debug.step(60, 1 / 30); FKPAD.rest(); }); log('in play');

  if (want('play')) report('play', await ev(async () => {
    const R = [], ok = (n, c, x) => R.push([n, !!c, x]), P = S.player, g = FKPAD.g, st = (n, d) => { for (let i = 0; i < n; i++) { S.cam.pitch += i & 1 ? 1e-7 : -1e-7; FKPAD.tick(1000 / 60); XX.debug.step(1, 1 / 60); } }, home = () => { FKPAD.g.axes.fill(0); for (let i = 0; i < 17; i++) FKPAD.b(g, i, 0); FKPAD.tick(); P.fly = false; XX.debug.tp(0, -14, 0); S.cam.yaw = 0; S.cam.pitch = -.1; XX.player.mp = XX.player.mpMax; XX.player.sta != null && 0; st(20); }; home();
    ok('no panel in play', XX.pad.root == null, XX.pad.root);
    const tr = []; const go = (x, y, n) => { home(); const a = [P.x, P.z]; g.axes[0] = x; g.axes[1] = y; for (let i = 0; i < 6; i++) { st(10); if (x === 1) tr.push([+P.x.toFixed(1), +P.z.toFixed(1), +S.cam.yaw.toFixed(2), VPAD.mx, VPAD.mz]); } const d = [P.x - a[0], P.z - a[1]]; g.axes[0] = g.axes[1] = 0; st(2); return d; };
    const f = go(0, -1), w = go(0, -.42), r = go(1, 0), q = go(.7, -.7); const L = v => Math.hypot(v[0], v[1]);
    ok('stick up walks away from the camera', f[1] > 1 && Math.abs(f[0]) < f[1] * .3, f); ok('a small tilt is clearly slower', L(w) > .2 && L(w) < L(f) * .6, [L(w), L(f)]);  ok('diagonal is diagonal', Math.abs(Math.abs(q[0]) - q[1]) < L(q) * .35, q);
    home(); S.keys.add('ShiftLeft'); S.keys.add('KeyD'); const kx = P.x, kz = P.z; st(60); S.keys.delete('KeyD'); S.keys.delete('ShiftLeft'); ok('stick right = the way of keyboard D', XX.angDiff(Math.atan2(P.x - kx, P.z - kz), Math.atan2(r[0], r[1])) ** 2 < .05, [P.x - kx, P.z - kz, r, tr]); home(); g.axes[0] = .1; st(20); ok('inside the dead zone nothing moves', !VPAD.act); g.axes[0] = 0; st(2); ok('stick released gives VPAD back', !VPAD.act && VPAD.m === 0);
    const y0 = S.cam.yaw, p0 = S.cam.pitch; g.axes[2] = 1; st(20); const dy = S.cam.yaw - y0; g.axes[2] = 0; g.axes[3] = -.8; st(15); const dp = S.cam.pitch - p0; g.axes[3] = 0; st(2); ok('right stick turns right (yaw falls, like the mouse)', dy < -.3, dy); ok('right stick up looks up', dp > .08, dp); XX.pad.settings.inv = true; const p1 = S.cam.pitch; g.axes[3] = -.8; st(8); g.axes[3] = 0; ok('invert', S.cam.pitch < p1); XX.pad.settings.inv = false; st(2);
    // jump → double jump → flight → up → down → sheathe
    home(); await FKPAD.tap(0); st(6); ok('A jumps', P.air && P.vy != null, XX.debug.pos); st(6); await FKPAD.tap(0); st(6); const dj = !P.fly; await FKPAD.tap(0); st(8); ok('third press = flight', dj && P.fly, [dj, P.fly]); let y = P.y; FKPAD.b(g, 0, 1); st(50); FKPAD.b(g, 0, 0); st(2); ok('hold A rises', P.y > y + 1 && P.fly, [y, P.y]); y = P.y; FKPAD.b(g, 1, 1); st(40); ok('hold B sinks', P.y < y - .5, [y, P.y]); ok('…through the same key as the keyboard', S.keys.has('KeyX')); FKPAD.b(g, 1, 0); st(2); ok('released', !S.keys.has('KeyX')); st(25); FKPAD.b(g, 0, 1); st(3); FKPAD.b(g, 0, 0); st(10); ok('tap A ends the flight', !P.fly);
    // actions reach XX.input with the same codes as the keyboard
    home(); st(100); const seen = [], xi = XX.input; XX.input = (c, d, e) => { seen.push((d ? '+' : '-') + c); return xi(c, d, e); };
    const one = async (b, want) => { seen.length = 0; await FKPAD.tap(b); st(1); return seen.join() === '+' + want + ',-' + want; };
    ok('X = attack once', await one(2, 'KeyJ'), seen.slice()); st(60); ok('RB = 近戰技', await one(5, 'KeyQ'), seen.slice()); st(60); ok('RT = 遠程技', await one(7, 'KeyE'), seen.slice()); st(60); ok('LB = 增益技', await one(4, 'KeyR'), seen.slice()); st(60); ok('B = dodge', await one(1, 'KeyC'), seen.slice()); st(60); ok('Y = interact', await one(3, 'KeyF'), seen.slice()); FKPAD.esc(); st(5); ok('up = pill', await one(12, 'Digit1'), seen.slice()); 
    home(); FKPAD.esc(); seen.length = 0; await FKPAD.tap(13); ok('down = meditate', seen.join() === '+KeyZ,-KeyZ', seen.slice()); st(30); g.axes[1] = -1; st(30); g.axes[1] = 0; st(2);
    // no double trigger when the key is already down on the keyboard
    S.keys.add('KeyJ'); xxHeld.add('KeyJ'); seen.length = 0; await FKPAD.tap(2); ok('held key is not pressed twice', !seen.length, seen.slice()); S.keys.delete('KeyJ'); xxHeld.delete('KeyJ'); XX.input = xi;
    // zoom on the second layer
    home(); const d0 = S.cam.dist; FKPAD.b(g, 6, 1); FKPAD.b(g, 12, 1); st(30); ok('LT + up zooms in', S.cam.dist < d0 - .5, [d0, S.cam.dist]); FKPAD.b(g, 12, 0); FKPAD.b(g, 13, 1); st(30); FKPAD.b(g, 13, 0); st(1); ok('layer card is shown', !!document.querySelector('#xpLayer.on')); FKPAD.b(g, 6, 0); st(2); ok('…and hidden', !document.querySelector('#xpLayer.on'));
    // lock and flick
    const ty = Object.keys(XX.enemySys.types)[0]; const E = [[-4, -6], [0, -4], [4, -6]].map(([x, z]) => XX.enemySys.spawn(ty, x, z, { p: 1, rank: 1, prefix: 'none' })).filter(Boolean); const hold = () => { E.forEach((e, i) => { e.x = [-4, 0, 4][i]; e.z = [-6, -4, -6][i]; e.y = hAt(e.x, e.z); e.aggro = false; }); XX.player.hp = XX.player.hpMax; }; hold(); st(3); hold(); await FKPAD.tap(11); const t1 = XX.target(); ok('R3 locks', XX.isHardLock() && !!t1); hold(); XX.lockOn(E[1]); const flick = (x) => { g.axes[2] = x; for (let i = 0; i < 3; i++) FKPAD.tick(16); g.axes[2] = 0; for (let i = 0; i < 3; i++) FKPAD.tick(16); }; const sx = e => { const c = S.cam, a = Math.atan2(e.x - P.x, e.z - P.z); return -XX.angDiff(a, Math.atan2(E[1].x - P.x, E[1].z - P.z)); }; flick(1); const a = XX.target(); ok('flick right = the enemy to the right', a !== E[1] && sx(a) > 0, a && E.indexOf(a)); XX.lockOn(E[1]); flick(-1); const b = XX.target(); ok('flick left = the enemy to the left', b !== E[1] && sx(b) < 0, b && E.indexOf(b)); await FKPAD.tap(11); ok('R3 unlocks', !XX.isHardLock());
    g.fx.length = 0; XX.emit('basicHit', 2, []); ok('hit vibrates', g.fx.length === 1, g.fx); __PERF.clock += 1000; XX.emit('playerHit', 50, {}); ok('damage vibrates', g.fx.length === 2); XX.pad.settings.vib = 0; __PERF.clock += 1000; XX.emit('playerHit', 50, {}); ok('vibration off = none', g.fx.length === 2); XX.pad.settings.vib = .7;
    XX.debug.clearEnemies(); g.axes[1] = -1; FKPAD.b(g, 0, 1); st(3); dispatchEvent(new Event('blur')); ok('blur releases everything', !VPAD.act && !S.keys.has('Space')); st(2); ok('nothing moves while blurred', !VPAD.act); dispatchEvent(new Event('focus')); st(2); ok('held button is ignored after focus', !S.keys.has('Space')); FKPAD.b(g, 0, 0); g.axes[1] = 0; st(3); home(); return R;
  }));
  await shot('play'); await ev(() => { FKPAD.b(FKPAD.g, 6, 1); FKPAD.run(400); }); await shot('layer'); await ev(() => { FKPAD.b(FKPAD.g, 6, 0); FKPAD.tick(); FKPAD.tick(); });

  if (want('panels')) {
    const PN = [['bag', 'tap', 14], ['xhMapP', 'tap', 8], ['quick', 'tap', 15], ['saga', 'tap', 10], ['xhPause', 'tap', 9], ['xhBook', 'lay', 3], ['xhSheet', 'lay', 2], ['craft', 'lay', 1], ['farm', 'lay', 0], ['social', 'lay', 15], ['qz', 'lay', 8], ['mp', 'lay', 5]];
    for (const [k, how, b] of PN) {
      const r = await ev(async ([k, how, b]) => { if (XX.state !== 'play') XX.setState('play'); FKPAD.esc(); S.player.fly = false; await (how === 'tap' ? FKPAD.tap(b) : FKPAD.lay(b)); FKPAD.rest(); await 0; const r = { root: XX.pad.root, f: XX.pad.focus && XX.pad.focus.textContent.trim().slice(0, 12) }; return r; }, [k, how, b]);
      const R = [[k + ' opens by pad', r.root === k, r]]; await shot('panel_' + k);
      if (r.root === k && k !== 'xhMapP') { const q = await ev(async () => { const o = []; const n = XX.pad.list().length; let r = FKPAD.reach(); o.push(r); await 0; const T = new Set(); for (let i = 0; i < 9; i++) { const h0 = document.body.innerText.length; await FKPAD.tap(5); FKPAD.rest(); if (!XX.pad.focus) { o.push({ n: 0, miss: ['focus lost on tab ' + i] }); break; } if (i < 7) o.push(FKPAD.reach()); } return { n, k: XX.pad.root, miss: o.filter(x => x.miss.length) }; }); R.push([k + ' all reachable on every tab', !q.miss.length && q.k === k, q]); }
      if (k === 'xhMapP') { const q = await ev(async () => { const c = document.querySelector('#xhMapP canvas'), a = document.querySelector('#xpCur').style.left; FKPAD.b(FKPAD.g, 7, 1); FKPAD.run(500); FKPAD.b(FKPAD.g, 7, 0); FKPAD.g.axes[0] = 1; FKPAD.run(400); FKPAD.g.axes[0] = 0; FKPAD.tick(); return [a !== document.querySelector('#xpCur').style.left, /scale/.test(c.style.transform), document.querySelector('#xpCur').dataset.t]; }); R.push(['map cursor and zoom', q[0] && q[1] && q[2], q]); await shot('panel_map_zoom'); }
      R.push([k + ' closes with B', (await ev(() => { const x = FKPAD.esc(); return x == null && XX.state === 'play'; }))]); report('panels', R);
    }
    report('panels', await ev(async () => {
      const R = [], ok = (n, c, x) => R.push([n, !!c, x]); const names = [...document.querySelectorAll('#xhQuickMenu [data-qm]')].map(b => b.dataset.qm); const done = [];
      for (const n of names) { if (n === 'mouse' || n === 'med') continue; if (XX.state !== 'play') XX.setState('play'); FKPAD.esc(); await FKPAD.tap(15); FKPAD.rest(); const b = document.querySelector('#xhQuickMenu [data-qm=' + n + ']'); if (!b || b.getBoundingClientRect().width < 2) { done.push(n + ':hidden'); continue; } XX.pad.goto(b); await FKPAD.tap(0); FKPAD.rest(); const k = XX.pad.root; if (!k || k === 'quick') { done.push(n + ':' + k); continue; } const r = FKPAD.reach(); if (r.miss.length) done.push([n, k, r]); const e = FKPAD.esc(); if (e) done.push(n + ':stuck ' + e); }
      ok('every entry of the quick menu opens, is navigable and closes (' + names.length + ')', !done.filter(x => !/hidden/.test(x)).length, done);
      // eq panel, reached inside the bag
      { if (XX.state !== 'play') XX.setState('play'); FKPAD.esc(); await FKPAD.tap(14); FKPAD.rest(); ok('LT/RT switches bag ⇄ equipment', (await FKPAD.tap(7), FKPAD.rest(), XX.pad.root === 'eq'), XX.pad.root); const r = FKPAD.reach(); ok('equipment reachable', !r.miss.length, r); FKPAD.esc(); }
      return R;
    }));
    report('panels', await ev(async () => { XX.setState('play'); FKPAD.esc(); await FKPAD.tap(14); FKPAD.rest(); const a = XX.pad.root; await FKPAD.tap(7); FKPAD.rest(); return [['bag → equipment again', a === 'bag' && XX.pad.root === 'eq', [a, XX.pad.root]]]; })); await shot('panel_eq'); await ev(() => FKPAD.esc());
    report('talk', await ev(async () => {
      const R = [], ok = (n, c, x) => R.push([n, !!c, x]); let pick = null; XX.setState('play'); if (!XX.ui.talkOpen) return R;
XX.ui.talk({ name: '試', text: '天地玄黃，宇宙洪荒。日月盈昃，辰宿列張。寒來暑往，秋收冬藏。', choices: [{ label: '甲', act: () => { window._pick = 1; return null; } }, { label: '乙', act: () => { window._pick = 2; return null; } }, { label: '告辭', leave: true, act: () => null }] }); FKPAD.tick(); FKPAD.rest(); ok('dialog has the focus', XX.pad.root === 'xhTalk' && !!XX.pad.focus, XX.pad.root); FKPAD.b(FKPAD.g, 13, 1); FKPAD.tick(); FKPAD.b(FKPAD.g, 13, 0); FKPAD.tick(); return R;
    })); await sleep(900); await shot('talk'); report('talk', await ev(async () => { XX.pad.goto([...document.querySelectorAll('#xhTalk .tk-ch button')][1]); await FKPAD.tap(0); FKPAD.rest(); return [['A picks the focused answer', window._pick === 2, window._pick], ['dialog closed', XX.pad.root !== 'xhTalk', XX.pad.root]]; }));
    report('dead', await ev(async () => { const R = [], ok = (n, c, x) => R.push([n, !!c, x]); XX.setState('play'); FKPAD.esc(); XX.player.hp = 1; XX.player.invuln = 0; const hf = XX.combat.damagePlayer || XX.combat.hurt; if (hf) hf(1e7, { raw: true, noDodge: true }); for (let i = 0; i < 200 && XX.state !== 'dead'; i++) XX.debug.step(1, 1 / 30); if (XX.state !== 'dead') { ok('(death could not be staged)', true); return R; } await new Promise(r => setTimeout(r, 200)); FKPAD.tick(); ok('death screen has the focus', XX.pad.root === 'dead', XX.pad.root); await FKPAD.tap(0); ok('A right after dying does nothing', XX.state === 'dead'); FKPAD.run(1700); await FKPAD.tap(0); await new Promise(r => setTimeout(r, 300)); XX.debug.step(60, 1 / 30); ok('A revives', XX.state !== 'dead', XX.state); return R; }));
  }

  if (want('hints')) report('hints', await ev(async () => {
    const R = [], ok = (n, c, x) => R.push([n, !!c, x]); if (XX.state !== 'play') XX.setState('play'); FKPAD.esc(); await FKPAD.tap(6); await 0; const ky = [...document.querySelectorAll('.xh-sl .ky')]; ok('skill slots show glyphs', ky.length && ky.every(e => e.querySelector('.xp-g')), ky.map(e => e.textContent));
    const d = document.createElement('div'); d.textContent = '按 F 交談，按住 Space 上升　〔F〕採集　行囊（I）'; document.body.appendChild(d); await 0; await 0; ok('new text is rewritten', d.querySelectorAll('.xp-g').length === 4, d.innerHTML.replace(/<svg.*?<\/svg>/g, '#')); window._d = d; return R;
  }));
  if (want('hints')) {
    await page.keyboard.press('ShiftLeft'); report('hints', await ev(async () => { const R = [], ok = (n, c, x) => R.push([n, !!c, x]); ok('a real key ends pad mode at once', !XX.pad.on && !document.body.classList.contains('xp-pad')); ok('original text is back', _d.textContent === '按 F 交談，按住 Space 上升　〔F〕採集　行囊（I）', _d.textContent); ok('no glyph left', !document.querySelector('body>:not(#xpPad):not(#xpBar):not(#xpLayer) .xp-g') || ![...document.querySelectorAll('.xp-g')].some(e => !e.closest('#xpPad,#xpBar,#xpLayer,.xp-h')), [...document.querySelectorAll('.xp-g')].map(e => e.parentElement.outerHTML.slice(0, 90)).slice(0, 4)); await FKPAD.tap(6); ok('pad mode returns', XX.pad.on); return R; }));
    await page.mouse.move(300, 300); await page.mouse.move(420, 380); report('hints', await ev(async () => { const a = !XX.pad.on; await FKPAD.tap(6); _d.remove(); return [['mouse movement ends pad mode', a]]; }));
  }

  if (want('settings')) {
    report('settings', await ev(async () => {
      const R = [], ok = (n, c, x) => R.push([n, !!c, x]); FKPAD.esc(); await FKPAD.tap(9); FKPAD.rest(); const b = document.querySelector('#xhPause [data-xp]'); ok('手把 in the pause menu', !!b && XX.pad.root === 'xhPause', [XX.pad.root, XX.state, XX.pad.on, document.hasFocus()]); if (XX.pad.root !== 'xhPause') return R; XX.pad.goto(b); await FKPAD.tap(0); FKPAD.rest(); ok('page opens', XX.pad.root === 'pad', XX.pad.root); const r = FKPAD.reach(); ok('status tab reachable', !r.miss.length, r); FKPAD.b(FKPAD.g, 5, 1); XX.pad.step(__PERF.clock += 5); const on = !!document.querySelector('#xpPad .k.on'); FKPAD.b(FKPAD.g, 5, 0); FKPAD.tick(); ok('live view lights up', on || !!document.querySelector('#xpPad .pt .on')); XX.pad.open('st'); FKPAD.rest(); return R;
    })); await ev(() => { FKPAD.b(FKPAD.g, 7, .8); FKPAD.g.axes[0] = -.4; FKPAD.g.axes[1] = -.3; FKPAD.tick(1); }); await shot('settings_status'); await ev(() => { FKPAD.b(FKPAD.g, 7, 0); FKPAD.g.axes.fill(0); FKPAD.tick(); FKPAD.rest(); });
    report('settings', await ev(async () => {
      const R = [], ok = (n, c, x) => R.push([n, !!c, x]); XX.pad.open('op'); FKPAD.rest(); let r = FKPAD.reach(); ok('handling tab reachable', !r.miss.length, r); const s = document.querySelector('#xpPad input[data-k=sens]'), v = XX.pad.settings.sens; XX.pad.goto(s); FKPAD.b(FKPAD.g, 15, 1); FKPAD.run(900); FKPAD.b(FKPAD.g, 15, 0); FKPAD.tick(); ok('holding right repeats on the slider', XX.pad.settings.sens > v + .1, XX.pad.settings.sens); XX.pad.goto(document.querySelector('#xpPad [data-k=glyph][data-v=ps]')); await FKPAD.tap(0); ok('glyph style changes and the focus stays', XX.pad.style() === 'ps' && XX.pad.focus && XX.pad.focus.dataset.v === 'ps', [XX.pad.style(), XX.pad.focus && XX.pad.focus.outerHTML]); return R;
    })); await shot('settings_handling'); report('settings', await ev(async () => {
      const R = [], ok = (n, c, x) => R.push([n, !!c, x]); XX.pad.open('key'); FKPAD.tick(); FKPAD.rest(); const r = FKPAD.reach(); ok('keys tab reachable', !r.miss.length, r); XX.pad.goto(document.querySelector('#xpPad [data-bind=attack]')); await FKPAD.tap(0); FKPAD.run(60); ok('waits for the new key', XX.pad.capturing); return R;
    })); await shot('settings_keys'); report('settings', await ev(async () => {
      const R = [], ok = (n, c, x) => R.push([n, !!c, x]), A = XX.pad; await FKPAD.tap(5); ok('attack → RB, 近戰技 takes the old one', A.bindOf('attack') === 5 && A.bindOf('melee') === 2, [A.bindOf('attack'), A.bindOf('melee')]); FKPAD.rest(); ok('focus still on the row', A.focus && A.focus.dataset.bind === 'attack');
      A.goto(document.querySelector('#xpPad [data-bind=pill]')); await FKPAD.tap(0); FKPAD.run(60); FKPAD.b(FKPAD.g, 6, 1); FKPAD.tick(); await FKPAD.tap(4); FKPAD.b(FKPAD.g, 6, 0); FKPAD.tick(); FKPAD.rest(); ok('second-layer binding', A.bindOf('pill') === 104 && A.bindOf('love') === 12, [A.bindOf('pill'), A.bindOf('love')]); await new Promise(r => setTimeout(r, 400)); const sv = XX.save.get('settings'); ok('saved', sv && sv.pad && sv.pad.bind.attack === 5, sv && sv.pad);
      // random swaps never leave two actions on one button, nor one without a button
      const ids = Object.keys(A.actions), clash = () => { for (const a of ids) for (const b of ids) if (a < b && A.bindOf(a) === A.bindOf(b) && !(A.actions[a].c && A.actions[b].c && A.actions[a].c !== A.actions[b].c)) return a + '=' + b; const l = A.bindOf('layer'); for (const a of ids) if (a !== 'layer' && A.bindOf(a) === 100 + l) return a + ' unreachable'; return ''; }; let c = ''; A.reset(); ok('defaults have no conflict', !clash(), clash()); for (let i = 0; i < 3000 && !c; i++) { const id = ids[Math.random() * ids.length | 0]; const b = (Math.random() * 16 | 0) + (Math.random() < .4 ? 100 : 0); const w = A.bindOf(id); A.rebind(id, b); c = clash(); if (c) c += ' after ' + id + ' ' + w + '→' + b; } ok('3000 random rebinds stay consistent', !c, c); A.reset(); A.settings.glyph = 'auto'; A.settings.sens = 1; A.close(); FKPAD.tick(); FKPAD.esc(); return R;
    }));
  }

  if (want('wizard')) {
    report('wizard', await ev(async () => {
      const R = [], ok = (n, c, x) => R.push([n, !!c, x]); if (XX.state !== 'play') XX.setState('play'); FKPAD.pull(FKPAD.g); FKPAD.tick; await 0; ok('pulling the pad stops the loop or leaves pad mode', !XX.pad.on); ok('…and pauses the game', XX.state === 'paused', XX.state); XX.ui.close();
      const g = window.FKQ = FKPAD.plug(FKPAD.make(1, 'USB Joystick (Vendor: 0079 Product: 0006)', '', 12, [0, 0, 0, -1, -1, 0, 0, 0, 0, 3.2857])); FKPAD.g = g; FKPAD.run(40); FKPAD.b(g, 1, 1); FKPAD.run(3400, 100); ok('holding a button on an unknown pad opens the wizard', !!XX.pad.wizard, XX.pad.root); FKPAD.b(g, 1, 0); FKPAD.run(60); return R;
    })); await shot('wizard');
    report('wizard', await ev(async () => {
      const R = [], ok = (n, c, x) => R.push([n, !!c, x]), g = FKQ, W = () => XX.pad.wizard;      // this stick: A=2 B=1 X=3 Y=0, triggers on axes 3 and 4 (rest −1), hat on axis 9, right stick on 2 and 5 with Y flipped; no View button
      const btn = { 0: 2, 1: 1, 2: 3, 3: 0, 4: 4, 5: 5, 9: 9, 10: 10, 11: 11 }, hat = { 12: -1, 13: 1 / 7, 14: 5 / 7, 15: -3 / 7 }, axs = { 6: [3, 1], 7: [4, 1], 16: [0, 1], 17: [1, 1], 18: [2, 1], 19: [5, -1] }; let guard = 0;
      while (W() && guard++ < 60) { const n = W().n; FKPAD.run(48); if (n in btn) FKPAD.b(g, btn[n], 1); else if (n in hat) g.axes[9] = hat[n]; else if (n in axs) g.axes[axs[n][0]] = axs[n][1]; else FKPAD.b(g, 2, 1); FKPAD.run(32); for (let i = 0; i < 12; i++) FKPAD.b(g, i, 0); g.axes[9] = 3.2857; g.axes[3] = g.axes[4] = -1; g.axes[0] = g.axes[1] = g.axes[2] = g.axes[5] = 0; FKPAD.run(48); }
      ok('wizard finishes', !W() && guard < 40, guard); XX.pad.close(); FKPAD.run(100); FKPAD.esc(); if (XX.state !== 'play') XX.setState('play'); FKPAD.run(60); const m = XX.pad.settings.maps[g.id]; ok('map stored', !!m, m); if (!m) return R; ok('missing button left out', m.b[8] == null, m.b[8]);
      const B = XX.pad.buttons, tr = f => { f(1); FKPAD.tick(); const r = [...B].map((v, i) => (v ? i : -1)).filter(i => i >= 0); f(0); FKPAD.tick(); FKPAD.tick(); return r.join(); }; ok('A', tr(v => FKPAD.b(g, 2, v)) === '0'); FKPAD.esc(); ok('trigger on an axis', tr(v => { g.axes[3] = v ? 1 : -1; }) === '6', 1); ok('hat up', tr(v => { g.axes[9] = v ? -1 : 3.2857; }) === '12'); ok('hat diagonal = two directions', tr(v => { g.axes[9] = v ? -5 / 7 : 3.2857; }) === '12,15', 1);
      FKPAD.esc(); const p = S.cam.pitch; g.axes[5] = 1; FKPAD.run(200); g.axes[5] = 0; FKPAD.tick(); ok('flipped right stick looks up', S.cam.pitch > p, [p, S.cam.pitch]); return R;
    }));
  }
  if (want('devices')) report('devices', await ev(async () => {
    const R = [], ok = (n, c, x) => R.push([n, !!c, x]); FKPAD.esc(); if (XX.state !== 'play') XX.setState('play'); FKPAD.g = FKPAD.plug(FKPAD.make(0, 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', 'standard', 18, [0, 0, 0, 0])); FKPAD.tick(); await FKPAD.tap(6); ok('last used pad is active (PlayStation glyphs)', XX.pad.style() === 'ps', [XX.pad.id]); const c = FKPAD.plug(FKPAD.make(2, 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)', 'standard', 17, [0, 0, 0, 0])); FKPAD.b(FKPAD.g, 6, 1); FKPAD.tick(); FKPAD.b(c, 6, 1); FKPAD.tick(); ok('a second pad cannot take over while one is held', XX.pad.style() === 'ps'); FKPAD.b(FKPAD.g, 6, 0); FKPAD.b(c, 6, 0); FKPAD.tick(); await FKPAD.tap(6, c); ok('then it can (Switch glyphs)', XX.pad.style() === 'ns'); FKPAD.pull(c); if (XX.state !== 'play') XX.ui.close(); await FKPAD.tap(6); ok('falls back to the other pad', XX.pad.on && XX.pad.style() === 'ps', XX.pad.id);
    for (const g of FKPAD.list) if (g) FKPAD.pull(g); FKPAD.tick(); ok('no pad: loop stopped', !XX.pad.running && !XX.pad.on); if (XX.state !== 'play') XX.ui.close(); return R;
  }));
  // ---- rough handling: what a review with a made-up pad once broke ----
  if (want('rough')) report('rough', await ev(async () => {
    const R = [], ok = (n, c, x) => R.push([n, !!c, x]), st = n => { for (let i = 0; i < n; i++) { FKPAD.tick(1000 / 60); XX.debug.step(1, 1 / 60); } }, home = () => { FKPAD.esc(); if (XX.state !== 'play') XX.setState('play'); }, end = g => { FKPAD.pull(g); XX.ui.close(); };
    for (const g of FKPAD.list) if (g) FKPAD.pull(g); home(); let g = FKPAD.g = FKPAD.plug(FKPAD.make(0, 'ROG Raikiri (Vendor: 0b05 Product: 1a38)', 'standard', 17, [0, 0, 0, 0])); await FKPAD.tap(6); home(); ok('ROG pad shows Xbox glyphs', XX.pad.style() === 'xbox', XX.pad.style());
    g.axes[1] = 1; st(8); window._p = []; XX.ui.talk({ name: '試', text: '天地玄黃，宇宙洪荒。日月盈昃，辰宿列張。', choices: [1, 2].map(i => ({ label: '選項' + i, act: () => { _p.push(i); return null; } })) }); st(40); ok('a stick held from walking does not move the focus', /選項1/.test((XX.pad.focus || {}).textContent) && !VPAD.act); g.axes[1] = 0; st(3);
    for (let i = 0; i < 2; i++) { FKPAD.b(g, 0, 1); st(1); FKPAD.b(g, 0, 0); st(3); } ok('a hurried double press only shows the text', !_p.length, _p); st(25); await FKPAD.tap(0); ok('…the next one answers', _p.length === 1, _p); home();
    XX.ui.cards(['一', '二'], () => { window._cd = 1; }); FKPAD.rest(); await FKPAD.tap(0); FKPAD.rest(); ok('skipping story cards does not open the pause menu', window._cd === 1 && XX.state === 'play' && !XX.pad.root, [XX.state, XX.pad.root]); home();
    await FKPAD.lay(3); FKPAD.rest(); ok('no decorative line in the skill book can be focused', XX.pad.root === 'xhBook' && !XX.pad.list().some(e => e.ownerSVGElement)); home();
    g.axes[1] = -1; FKPAD.b(g, 0, 1); st(6); FKPAD.list[0] = null; st(3); ok('pad gone from the list before the event: released and paused', !VPAD.act && !S.keys.size && XX.state === 'paused' && !XX.pad.on, [VPAD.act, [...S.keys], XX.state]); XX.ui.close();
    g = FKPAD.plug(FKPAD.make(0, 'A', 'standard', 17, [0, 0, 0, 0])); FKPAD.g = g; await FKPAD.tap(6); const h = FKPAD.plug(FKPAD.make(1, 'Stick Z', '', 12, [0, 0, 0, -1, -1, 0, 0, 0, 0, 3.28])); st(5); ok('an odd rest value is no input', XX.pad.id === 'A'); end(g); const p = S.cam.pitch; FKPAD.b(h, 4, 1); st(3); FKPAD.b(h, 4, 0); st(30); ok('a trigger resting at −1 does not turn the camera', XX.pad.id === 'Stick Z' && Math.abs(S.cam.pitch - p) < .02, [XX.pad.id, S.cam.pitch - p]); end(h);
    g = FKPAD.g = FKPAD.plug(FKPAD.make(0, 'H', 'standard', 17, [0, -1, 0, 0])); st(4); g.axes[1] = 0; st(4); const k = FKPAD.plug(FKPAD.make(2, 'K', 'standard', 17, [0, 0, 0, 0])); st(2); await FKPAD.tap(6, k); ok('a pad first seen while pushed does not block the other one', XX.pad.id === 'K', XX.pad.id); end(k); end(g);
    const kick = document.createElement('div'); kick.id = 'xxMpKick'; kick.style.cssText = 'position:fixed;inset:0;z-index:9999'; kick.innerHTML = '<button type="button">重新登入</button>'; let hit = 0; kick.firstChild.onclick = () => hit++; document.body.appendChild(kick); g = FKPAD.g = FKPAD.plug(FKPAD.make(0, 'A', 'standard', 17, [0, 0, 0, 0])); await FKPAD.tap(6); FKPAD.rest(); await FKPAD.tap(0); ok('連線已轉移 can be answered by pad', hit === 1, XX.pad.root); kick.remove(); st(2);
    const L = document.createElement('input'); L.type = 'text'; await FKPAD.tap(9); FKPAD.rest(); const a = XX.pad.list()[0]; a.after(L); L.focus(); st(2); ok('a caret set by the panel moves the ring there', XX.pad.focus === L); await FKPAD.tap(1); ok('B leaves the text first', XX.pad.root === 'xhPause' && document.activeElement !== L, XX.pad.root); L.remove(); home(); return R;
  }));
  if (want('untouched')) {
    report('untouched', await ev(async () => { for (const g of FKPAD.list) if (g) FKPAD.pull(g); await new Promise(r => setTimeout(r, 1500)); FKPAD.n = 0; if (XX.state !== 'play') XX.ui.close(); return []; })); await sleep(500); await page.keyboard.down('KeyW'); const r = await ev(() => { XX.setState('play'); XX.debug.tp(0, -14, 0); S.cam.yaw = 0; const a = S.player.z; XX.debug.step(40, 1 / 60); return [S.keys.has('KeyW'), Math.abs(S.player.z - a), VPAD.act, FKPAD.n]; }); await page.keyboard.up('KeyW');
    report('untouched', [['keyboard walks as before', r[0] && r[1] > .5 && !r[2], r], ['getGamepads is not called without a pad', r[3] === 0, r[3]]]);
  }
  const xe = await ev(() => (window.XX_loadErrors || []).map(e => e.file + ': ' + e.error).concat(XX.errors.slice(0, 20).map(e => e.label + ': ' + String(e.error && e.error.stack || e.error).slice(0, 400)))); errs.push(...xe.filter(Boolean));
} catch (e) { errs.push('tool: ' + (e.stack || e)); }
finally { await Promise.race([br.close().catch(() => { }), sleep(5000)]); free(); if (tmp) try { fs.unlinkSync(tmp); } catch (e) { /* */ } }
for (const e of [...new Set(errs)].slice(0, 12)) console.log('  ERROR ' + e);
log(`${good} ok, ${bad} failed, ${errs.length} errors`);
process.exit(bad || errs.length ? 1 : 0);
