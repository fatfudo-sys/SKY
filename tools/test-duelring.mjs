#!/usr/bin/env node
// Automatic test of the round scroll curtain of a duel (src/xx/97-a-duelring-*.js, docs/modules/duelring.md).
//   node tools/test-duelring.mjs [--file built.html] [--only kinds,hold,out,end,fade] [--v]        exit 1 when a check fails
// The clock is virtual and the simulation is stepped by hand; only the part "fade" draws frames.
//   kinds  every kind of duel opens and closes its curtain (or has none, by rule)        hold  the fighters stay inside: running, dodging, dash skills, a shove, flying
//   out    monsters, townsfolk, projectiles, prompts and names of the outside do not interfere      end   win, loss, death, teleport, title: removed      fade  the hero is never hidden, all yaw angles
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
const A = {}; { const v = process.argv.slice(2); for (let i = 0; i < v.length; i++) { const k = v[i].replace(/^--/, ''); if (k === 'v') A.v = true; else A[k] = v[++i]; } }
const only = A.only ? A.only.split(',') : null, want = p => !only || only.includes(p), sleep = ms => new Promise(r => setTimeout(r, ms));
let file = A.file ? path.resolve(A.file) : null, tmp = null;
if (!file) { tmp = file = path.join(os.tmpdir(), `sky-duelring-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
const SL = path.join(os.tmpdir(), 'sky-look-slots'); fs.mkdirSync(SL, { recursive: true }); let slot = null; const NS = +(process.env.LOOK_SLOTS || 2);
const alive = p => { try { process.kill(p, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
while (!slot) { for (let i = 0; i < NS && !slot; i++) { const f = path.join(SL, 's' + i); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; } catch (e) { try { const p = +fs.readFileSync(f, 'utf8'); if (p && !alive(p)) fs.unlinkSync(f); } catch (er) { /* */ } } } if (!slot) await sleep(1500); }
const free = () => { try { if (slot) fs.unlinkSync(slot); } catch (e) { /* */ } slot = null; }; process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); });
let bad = 0, good = 0; const t0 = Date.now(), errs = [], log = s => console.log(`[duelring ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
const report = (part, R) => { for (const [n, ok, x] of R) { if (ok) good++; else bad++; console.log((ok ? '  ok   ' : '  FAIL ') + part + ': ' + n + (ok && !A.v || x === undefined ? '' : '  → ' + JSON.stringify(x))); } };

const { chromium } = require('playwright');
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
try {
  const page = await br.newPage({ viewport: { width: 640, height: 360 } }), ev = (f, a) => page.evaluate(f, a);
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|fonts\.g|net::ERR_/.test(m.text())) errs.push('console: ' + m.text().slice(0, 500)); }); page.on('pageerror', e => errs.push('pageerror: ' + String(e.stack || e).slice(0, 500)));
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') }); await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 });
  const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await ev(f)) return; if (Date.now() - t > ms) throw new Error(m); await sleep(300); } };
  await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 600000, 'boot: loading screen stuck');
  await ev(() => { const b = document.querySelector('[data-a=new]'); if (b) b.click(); const k = document.querySelector('#xhNewG [data-a=skip]'); if (k) k.click(); });
  await until(() => { try { if (XX.creator && XX.creator.isOpen && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { /* */ } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 300000, 'did not reach play');
  await ev(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, 'no frame callback');
  await ev(() => {
    __PERF.armClock(); window.autoQuality = function () { }; XX.setQuality('low'); XX.debug.setLevel(20); XX.debug.step(60, 1 / 30); XX.enemySys.cfg && (XX.enemySys.cfg.spawner = false);
    const DR = XX.duelRing, P = S.player, L = XX.route.life; window.T = { DR, P, L, step: (n, dt) => XX.debug.step(n || 1, dt || 1 / 60), d: () => Math.hypot(P.x - DR.center.x, P.z - DR.center.z), full() { XX.player.hp = XX.player.hpMax; },
      def: { name: '試劍人', title: '比試', p: 8, kit: 'jw', look: 'man,young,blue,topknot,sword', hpK: 2 }, stop() { L.endCustomDuel(); L._int.ringReset(true); for (let i = 0; i < 5; i++) XX.debug.step(60, 1 / 30); DR.close('now'); XX.setState('play'); T.full(); },
      field(x, z, o) { if (x != null) XX.teleport(x, z, 0); T.step(20); T.full(); const e = L.startCustomDuel([T.def], Object.assign({ arena: { x: P.x, y: P.y, z: P.z, r: 22 }, noExp: true }, o || {})); T.step(1); return e; } };
  });
  log('booted');

  if (want('kinds')) report('kinds', await ev(async () => {
    const R = [], ok = (n, c, x) => R.push([n, !!c, x]), { DR, P, L, step } = T; ok('module loaded', DR && DR.open && DR.close); ok('nothing without a duel', !DR.on && !DR._vis);
    L.startCustomRing(T.def, {}); step(1); ok('比武台: opens', DR.on && DR.state().st === 'open', DR.state()); ok('比武台: outside the 出界 line', DR.r > 9.3 && Math.hypot(DR.center.x - 17, DR.center.z + 18) < .01, DR.r); step(80); ok('fully open in 1.3 s', DR.state().st === 'on' && DR.state().prog === 1, DR.state()); ok('比武台: 雲山', DR.mood === 'yun'); T.stop(); ok('closed after the duel', !DR.on && !DR._vis);
    T.full(); XX.spar.start('cui'); let n = 0; while (!DR.on && n++ < 200) step(1); ok('武館: opens', DR.on, DR.state()); ok('武館: 竹溪, inside the yard', DR.mood === 'zhu' && DR.r < 7.5 && DR.r > 6, DR.state()); step(90); T.stop();
    T.field(-20, -30); ok('open ground: opens', DR.on, DR.state()); ok('radius 7 to 12.5 m', DR.r >= 6.99 && DR.r <= 12.5, DR.r); const e = L.duelNow().rivals[0]; ok('both fighters inside', T.d() < DR.r - .5 && DR.inside(e.x, e.z, -.5)); step(90); T.stop();
    T.field(-20, -30, { curtain: false }); ok('curtain:false has none (tower)', !DR.on); T.stop();
    T.field(-20, -30, { curtain: { mood: 'ye', r: 9 } }); ok('mood by data', DR.mood === 'ye', DR.mood); T.stop();
    { const l = XX.world.route.stair.landings.find(q => q.id === 'L3'), I = L._int; L._int; XX.teleport(l.x, l.z, 0, l.y + .3); step(5); const e2 = I.mkRival(L.roster.L3[0], l.x, l.z + 3, l.y, 0, l); I.startDuel(l); step(1); ok('stairway landing: opens', DR.on && Math.abs(DR.center.x - l.x) < .01, DR.state()); step(90); I.lose && 0; e2.hp = 0; const D = L.duelNow(); L.debugClear('L3'); step(200); ok('stairway landing: closes', !DR._vis, [DR.state(), !!D]); L._int.rmRival(e2); T.stop(); }
    if (XX.qzCity) { try { XX.qingming.go('qz_city'); step(60, 1 / 30); } catch (er) { /* */ } T.field(null, null); ok('青州: opens, 丹霞', DR.on && DR.mood === 'xia', DR.state()); step(90); T.stop(); }
    if (XX.zhuji && XX.zhuji.startDemon) { XX.teleport(-20, -30, 0); step(20); try { XX.zhuji.startDemon(); } catch (er) { /* */ } step(2); if (L.duelNow()) ok('心魔: 墨夜', DR.on && DR.mood === 'ye', DR.state()); T.stop(); }
    return R;
  }));

  if (want('hold')) report('hold', await ev(async () => {
    const L_ = () => XX.route.life, PL = k => { const p = XX.saga && XX.saga.place ? XX.saga.place(k) : null; return p ? [p.x, p.z] : [null, null]; }, R = [], ok = (n, c, x) => R.push([n, !!c, x]), { DR, P, step } = T; const e = T.field(-20, -30)[0]; step(90); let m = 0; const lim = () => DR.r - .5;
    const run = (n, f) => { m = 0; for (let i = 0; i < n; i++) { if (f) f(i); T.full(); step(1); m = Math.max(m, T.d()); } return m; };
    for (const a of [0, 1.57, 3.14, 4.71]) { P.x = DR.center.x; P.z = DR.center.z; S.cam.yaw = a; S.keys.add('KeyW'); S.keys.add('ShiftLeft'); run(150); S.keys.clear(); ok('running out at ' + a + ' stops at the scroll', m < lim() + .06 && m > DR.r - 1.6, [m, DR.r]); }
    for (let i = 0; i < 6; i++) { P.yaw = S.cam.yaw = i * 1.05; const q = DR.r - .8; P.x = DR.center.x + Math.sin(P.yaw) * q; P.z = DR.center.z + Math.cos(P.yaw) * q; S.keys.add('KeyW'); XX.press && XX.press('dodge'); run(40); S.keys.clear(); if (m >= lim() + .06) break; } ok('dodging out stays in', m < lim() + .06, m);
    m = run(30, i => { P.x += Math.sin(1) * .9; P.z += Math.cos(1) * .9; }); ok('a dash of 54 m/s stays in', m < lim() + .06, m); ok('and leaves a ripple', DR._g.tc.some((v, i) => i % 4 === 3 && v > 0));
    P.vx = 40; P.vz = 0; m = run(20); ok('knocked back stays in', m < lim() + .06, m);
    P.fly = true; P.air = true; run(60, () => { P.fly = P.air = true; P.y += .5; }); step(1); ok('cannot fly over it', P.y <= DR.center.y + DR.cfg.h - 1.8, P.y - DR.center.y); P.fly = false; run(60);
    e.x = DR.center.x + 40; step(2); ok('the rival is held too', DR.inside(e.x, e.z, -.5), [e.x, e.z]); ok('still open', DR.on, DR.state()); T.stop();
    // 斜坡上：站在圈裡高的一邊，跳得起來；絹在每一處都至少露出 2.5 m
    for (const [n, x, z] of [['ridge_n', ...PL('ridge_n')], ['ridge_e', ...PL('ridge_e')]]) { if (x == null) continue; T.field(x, z); step(90); let b = null, bh = -1e9; for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283, r = DR.r - 1.2, X = DR.center.x + Math.sin(a) * r, Z = DR.center.z + Math.cos(a) * r, h = hAt(X, Z); if (h > bh) { bh = h; b = [X, Z]; } }
      const e2 = L_().duelNow().rivals[0]; P.x = b[0]; P.z = b[1]; P.y = XX.groundY(b[0], b[1], 1e4) || bh; P.air = false; step(12); const y0 = P.y; let top = 0; S.act.jump = true; for (let i = 0; i < 40; i++) { T.full(); step(1); top = Math.max(top, P.y - y0); } ok(n + ': a jump on the high side rises', top > 1, [top.toFixed(2), (y0 - DR.center.y).toFixed(1)]); step(40);
      let mn = 9; for (let i = 0; i < 96; i++) { const a = DR._g.ang + i / 96 * 6.283, X = DR.center.x + Math.sin(a) * DR.r, Z = DR.center.z + Math.cos(a) * DR.r; mn = Math.min(mn, DR._g.gy[i * 2 + 1] - hAt(X, Z)); } ok(n + ': the scroll shows above the slope', mn > 2.5, mn.toFixed(2)); void e2; T.stop(); }
    // 認輸：選單裡的那一格，按兩下才算；練習一下就結束
    { T.field(-20, -30); step(90); XX.hud.setQuickMenu(true); const b = document.querySelector('#xhQuickMenu [data-qm=yield]'), seen = b && b.style.display !== 'none'; b && b.click(); const live = !!L_().duelNow(); b && b.click(); await new Promise(r => setTimeout(r, 1500)); step(3); ok('giving up: on the menu, two presses', seen && live && !L_().duelNow() && DR.why === 'lose', [seen, live, !!L_().duelNow(), DR.why]); T.stop(); XX.hud.setQuickMenu(true); ok('no such entry without a duel', b.style.display === 'none'); XX.hud.setQuickMenu(false); }
    if (XX.bond && XX.bond.start) { XX.teleport(-20, -30, 0); step(20); XX.bond.start(true); step(90); const on = DR.on && XX.bond.practicing(); XX.hud.setQuickMenu(true); const b = document.querySelector('#xhQuickMenu [data-qm=yield]'), tx = b.textContent; b.click(); step(3); ok('practice: one press ends it', on && /結束練習/.test(tx) && !XX.bond.practicing() && !DR.on, [on, tx, XX.bond.practicing()]); T.stop(); }
    XX.teleport(-20, -30, 0); step(20); { const x = P.x, z = P.z; step(10); S.cam.yaw = 0; S.keys.add('KeyW'); step(120); S.keys.clear(); ok('free to go afterwards', Math.hypot(P.x - x, P.z - z) > 2); } return R;
  }));

  if (want('out')) report('out', await ev(async () => {
    const R = [], ok = (n, c, x) => R.push([n, !!c, x]), { DR, P, L, step } = T, C = XX.combat; XX.teleport(-20, -30, 0); step(20); const ty = Object.keys(XX.enemySys.types).filter(k => { const t = XX.enemySys.types[k]; return t && !t.boss && !t.mundane && t.attacks && t.attacks.length && t.speed > 0; })[0], M = [], fig = L._int.mkFig({ name: '看客', who: '看客', look: 'man,blue', x: P.x + 3, y: P.y, z: P.z + 1 });
    for (let i = 0; i < 6; i++) { const a = i * 1.05, r = i < 3 ? 4 : 14, e = XX.enemySys.spawn(ty, P.x + Math.sin(a) * r, P.z + Math.cos(a) * r, { p: 8 }); if (e) { e.aggro = true; M.push(e); } } ok('monsters placed', M.length === 6, ty);
    const f0 = [fig.x, fig.z]; T.field(null, null); let near = 9, mh = [], hp = []; for (const e of M) hp.push(e.hp); step(60);
    for (let i = 0; i < 400; i++) { T.full(); step(1); for (const e of M) if (e.alive) near = Math.min(near, Math.hypot(e.x - DR.center.x, e.z - DR.center.z) - DR.r); } ok('monsters stay outside for 7 s', near > 0, near); ok('a bystander is moved out', !DR.inside(fig.x, fig.z, .3), Math.hypot(fig.x - DR.center.x, fig.z - DR.center.z) - DR.r);
    XX.player.invuln = 0; const h0 = XX.player.hp; let dm = 0; for (let i = 0; i < 20; i++) dm += C.damagePlayer(50, { from: M[0], noDodge: true }) || 0; ok('they cannot hurt her', dm === 0, dm); ok('nor she them', M.every(e => !C.damageEnemy(e, 50, {})) && M.every((e, i) => e.hp === hp[i])); const riv = L.duelNow().rivals[0]; ok('the rival can be hit', C.damageEnemy(riv, 5, {}) > 0 || riv.invuln > 0 || riv.blockT > 0, riv.hp);
    let LK = []; for (const f of XX.targets) LK.push(...(f() || [])); ok('only the rival can be locked', LK.filter(e => M.includes(e)).length === 0 && LK.includes(riv), LK.length);
    const pr = { x: DR.center.x + DR.r + .1, y: P.y + 1, z: DR.center.z, dx: 1, dy: 0, dz: 0 }; ok('a bolt stops at the scroll', DR.stops(pr, .5)); ok('inside it flies on', !DR.stops({ x: DR.center.x + 1, y: P.y + 1, z: DR.center.z, dx: 1, dy: 0, dz: 0 }, .5));
    const un = XX.playerFx.addInteractable({ id: 'drTest', x: P.x, y: P.y, z: P.z, r: 3, label: '採集' }); let cur = null; const off = XX.on('interactFocus', o => { cur = o; }); step(30); ok('no gathering or talk prompts', !cur || cur.id !== 'drTest'); { __PERF.frame(16); __PERF.frame(16); const tg = [...document.querySelectorAll('#sagaTags div:not(.m)')].filter(e => e.style.display !== 'none').map(e => e.textContent); ok('no names of the outside', tg.length === 0, tg); } T.stop(); step(30); ok('prompts are back afterwards', cur && cur.id === 'drTest', cur && cur.id); if (typeof un === 'function') un();
    ok('the bystander walks back', Math.hypot(fig.x - f0[0], fig.z - f0[1]) < .2, [fig.x - f0[0], fig.z - f0[1]]); L._int.rmFig(fig); XX.debug.clearEnemies(); return R;
  }));

  if (want('end')) report('end', await ev(async () => {
    const R = [], ok = (n, c, x) => R.push([n, !!c, x]), { DR, P, L, step } = T; const go = () => { XX.setState('play'); T.full(); T.field(-20, -30); step(90); return DR.on; };
    ok('ready', go()); const e = L.duelNow().rivals[0]; for (let i = 0; i < 400 && L.duelNow(); i++) { T.full(); e.invuln = 0; XX.combat.damageEnemy(e, e.hpMax, {}); step(1); } ok('win: the duel is over', !L.duelNow()); ok('win: flourish, then rolls up', ['bloom', 'close'].includes(DR.state().st) && DR.why === 'win', DR.state()); ok('free at once', !DR.on); step(150); ok('win: gone in 2.5 s', !DR._vis && DR.state().st === 'off', DR.state()); T.stop();
    go(); L._int.lose && L._int.lose('試'); await new Promise(r => setTimeout(r, 1700)); step(2); ok('loss: the duel is over', !L.duelNow()); ok('loss: rolls up, no flourish', DR.why === 'lose' && DR.state().st === 'close', DR.state()); step(120); ok('loss: gone in 2 s', !DR._vis, DR.state()); T.stop();
    go(); XX.teleport(60, -60, 0); ok('teleport: removed at once', !DR._vis && !DR.on, DR.state()); T.stop(); go(); XX.emit('playerDead'); ok('death: removed at once', !DR._vis); T.stop();
    go(); XX.setState('title'); step(2); ok('title: removed', !DR._vis); XX.setState('play'); T.stop(); ok('opens again after all this', go()); DR.close('end'); ok('close() by hand', !DR.on); step(120); ok('… and it is gone', !DR._vis); T.stop();
    const g = DR.open({ x: P.x, z: P.z, r: 8, mood: 'jian' }); step(90); ok('open() by hand', g && DR.on && DR.mood === 'jian', DR.state()); DR.close('now'); step(3); ok('a duel can start afterwards', go()); T.stop(); return R;
  }));

  // How much of her is seen: she is drawn in flat magenta (the flash colour of her own shaders), so neither pale cloth before pale silk nor grass that sways between two frames counts. The curtain without its opening is measured too: the check must be able to fail.
  if (want('fade')) report('fade', await ev(async () => {
    const R = [], ok = (n, c, x) => R.push([n, !!c, x]), { DR, P, L, step } = T; T.field(-20, -30); step(120); const W = 320, H = 180, c2 = document.createElement('canvas'), g = c2.getContext('2d', { willReadFrequently: true }), cv = document.querySelector('canvas'); c2.width = W; c2.height = H; const e = L.duelNow().rivals[0]; e.gone = true; e.hide = true;
    const dc = window.heroDraw, loc = new Map(), own = Object.prototype.hasOwnProperty; let hide = false, flat = 0; if (XX.drawUI) XX.drawUI.length = 0; if (AQ.lvl) aqApply(0);      // full picture size: the slow test machine may have lowered it
    window.heroDraw = function () {
      if (hide) return; const old = {};
      for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const f = gl[n]; old[n] = own.call(gl, n) ? f : null; gl[n] = function () { const p = gl.getParameter(gl.CURRENT_PROGRAM); if (!loc.has(p)) loc.set(p, gl.getUniformLocation(p, 'uFlash')); const l = loc.get(p), v = l && gl.getUniform(p, l); if (l) { gl.uniform4f(l, 30, 0, 30, 1); flat++; } f.apply(gl, arguments); if (l) gl.uniform4f(l, v[0], v[1], v[2], v[3]); }; }
      try { return dc.apply(this, arguments); } finally { for (const n in old) if (old[n]) gl[n] = old[n]; else delete gl[n]; }
    };
    const grab = () => { __PERF.frame(16); __PERF.syncCanvas(); g.drawImage(cv, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; }, mg = (a, i) => Math.min(a[i], a[i + 2]) - a[i + 1];
    const seen = v => { DR._vis = v; hide = true; grab(); const b = grab(); hide = false; grab(); const a = grab(); let n = 0; for (let i = 0; i < a.length; i += 4) if (mg(a, i) > 90 && mg(b, i) < 45) n++; return n; };
    // three times in turn: she breathes, and the grass before her sways
    const at = a => { P.x = DR.center.x - Math.sin(a) * (DR.r - 1); P.z = DR.center.z - Math.cos(a) * (DR.r - 1); step(2); XX.debug.cam(a, -.16, 7); let n = 0, m = 0; for (let i = 0; i < 3; i++) { n += seen(false); m += seen(true); } return [m / Math.max(1, n), n / 3 | 0]; }; let worst = 9, w = 0, least = 1e9; const all = [];
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, [q, n] = at(a); all.push(q.toFixed(2)); least = Math.min(least, n); if (q < worst) { worst = q; w = a; } }
    const f0 = DR.cfg.fade; DR.cfg.fade = 0; const [shut] = at(0); DR.cfg.fade = f0;
    window.heroDraw = dc; DR._vis = true; ok('the measure works: she is there, and a curtain that does not open hides her', flat > 0 && least > 60 && shut < .4, [least, shut.toFixed(2)]);
    ok('camera outside, eight yaw angles: at least 75 % of her is seen', worst > .75, [worst.toFixed(2), w.toFixed(2), all.join(' ')]); T.stop(); return R;
  }));

  errs.push(...await ev(() => (window.XX_loadErrors || []).map(e => e.file + ': ' + e.error).concat(XX.errors.slice(0, 20).map(e => e.label + ': ' + String(e.error && e.error.stack || e.error).slice(0, 400)))));
} catch (e) { errs.push('tool: ' + (e.stack || e)); }
finally { await Promise.race([br.close().catch(() => { }), sleep(5000)]); free(); if (tmp) try { fs.unlinkSync(tmp); } catch (e) { /* */ } }
for (const e of [...new Set(errs)].slice(0, 12)) { bad++; console.log('  ERROR ' + e); }
log(`${good} ok, ${bad} failed`); process.exit(bad ? 1 : 0);
