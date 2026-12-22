#!/usr/bin/env node
// Beauty-shot tool: boots the game once, renders many named or ad-hoc camera views, HUD hidden. For judging the look by eye.
//
//   node tools/look.mjs --out DIR [--views hall,forest,…] [--shots spec.json] [--file built.html] [--w 960 --h 540] [--quality high]
//                       [--tod 10] [--hud] [--hero] [--eval-file setup.js] [--list]
//   node tools/look.mjs --out DIR --mobs huilang,shanjun [--dist 5] [--yaw .6]        one close-up per creature (+ a line-up of all)
//
// spec.json: [{ "id":"roof", "eye":[x,y,z], "at":[x,y,z], "tod":17, "pre":"JS (runs once)" }, …]   y may be null = ground + 1.6
//   or     : [{ "id":"walk", "x":0, "z":-14, "yaw":0, "cam":[yaw,pitch,dist], "tod":10 }]           (third-person camera)
// The hero is hidden in eye/at views unless "hero":true (or --hero).
// At most LOOK_SLOTS (default 2) browsers run at once on this machine: further calls wait for a free slot (software GL is CPU-bound).
// Prints page errors / shader errors and exits 1 when there are any.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
const A = {}; { const v = process.argv.slice(2); for (let i = 0; i < v.length; i++) { const k = v[i].replace(/^--/, ''); if (['hud', 'hero', 'list', 'keep'].includes(k)) A[k] = true; else A[k] = v[++i]; } }
const PI = Math.PI;
export const VIEWS = {
  spawn: { x: -37, z: -3, yaw: -1.42, cam: [-1.42, -.12, 7] }, hall: { x: 0, z: -14, yaw: 0, cam: [0, -.06, 9] },
  hallClose: { eye: [7, null, 8], at: [0, 47, 22] }, hallDusk: { x: 0, z: -14, yaw: 0, cam: [0, -.06, 9], tod: 18.6 }, night: { x: 0, z: -14, yaw: 0, cam: [0, -.06, 9], tod: 21.5 },
  dawn: { x: 31, z: -31, yaw: 1.4, cam: [1.4, -.08, 8], tod: 5.1 }, rim: { x: 31, z: -31, yaw: 2.2, cam: [2.2, -.16, 8] },
  tianti: { x: -66, z: -158, yaw: .9, cam: [.9, .12, 9] }, lake: { x: -82, z: 24, yaw: -1.75, cam: [-1.75, -.04, 8] },
  bamboo: { x: -100, z: -140, yaw: -1.07, cam: [-1.07, -.08, 8] }, maple: { x: 140, z: -112, yaw: .77, cam: [.77, -.1, 8.5] },
  tomb: { x: 150, z: 160, yaw: 0, cam: [.35, -.1, 10] }, aerial: { x: 70, z: -130, yaw: -.6, cam: [-.6, -.42, 11], fly: 95 },
  town: { x: 0, z: -226, yaw: PI, cam: [PI, -.1, 9] }, gateVista: { x: 8, z: -207, yaw: PI, cam: [PI, -.2, 9] }, townBridge: { x: 22, z: -262, yaw: -PI / 2, cam: [-PI / 2, -.08, 8], tod: 18.6 },
  townNight: { x: 13, z: -256, yaw: PI, cam: [PI, -.06, 8], tod: 21.5 }, forest: { x: -185, z: -276, yaw: -1.9, cam: [-1.9, -.04, 7] }, den: { x: -268, z: -246, yaw: -PI / 2, cam: [-PI / 2, -.04, 8] },
  stairsMid: { x: -19, z: -113, yaw: 1.5, cam: [1.5, .05, 8] }, gateTop: { x: 0, z: -58, yaw: PI, cam: [PI, -.28, 9] },
  qzCity: { spot: 'qz_city' }, qzMarket: { spot: 'qz_market' }, qzForest: { spot: 'qz_forest' }, qzMine: { spot: 'qz_mine' }, qzLake: { spot: 'qz_lake' }, qzDanxia: { spot: 'qz_danxia' }
};
if (A.list) { console.log(Object.keys(VIEWS).join('\n')); process.exit(0); }
const W = +(A.w || 960), H = +(A.h || 540), Q = A.quality || 'high', out = path.resolve(A.out || path.join(ROOT, '.shots/look')); fs.mkdirSync(out, { recursive: true });
let list = [];
if (A.views) for (const id of A.views.split(',')) { if (!VIEWS[id]) { console.error('unknown view ' + id); process.exit(1); } list.push({ id, ...VIEWS[id] }); }
if (A.shots) list.push(...JSON.parse(fs.readFileSync(A.shots, 'utf8')));
const mobs = A.mobs ? A.mobs.split(',') : [];
if (!list.length && !mobs.length) list = [{ id: 'hall', ...VIEWS.hall }];
const sleep = ms => new Promise(r => setTimeout(r, ms));

let file = A.file ? path.resolve(A.file) : null, tmp = null;
if (!file) { tmp = file = path.join(os.tmpdir(), `sky-look-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
// ---- machine-wide slots ----
const SL = path.join(os.tmpdir(), 'sky-look-slots'); fs.mkdirSync(SL, { recursive: true }); const NS = +(process.env.LOOK_SLOTS || 2); let slot = null;
const alive = p => { try { process.kill(p, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const tw = Date.now();
while (!slot) { for (let i = 0; i < NS && !slot; i++) { const f = path.join(SL, 's' + i); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; } catch (e) { try { const p = +fs.readFileSync(f, 'utf8'); if (p && !alive(p)) fs.unlinkSync(f); } catch (e2) { /* */ } } } if (!slot) await sleep(700 + Math.random() * 500); }
const free = () => { try { if (slot) fs.unlinkSync(slot); } catch (e) { /* */ } slot = null; }; process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); });
const t0 = Date.now(), log = s => console.log(`[look ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`); if (t0 - tw > 3000) log(`waited ${((t0 - tw) / 1000).toFixed(0)}s for a slot`);

const { chromium } = require('playwright');
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--js-flags=--expose-gc'] });
const errs = []; let code = 0;
try {
  const page = await br.newPage({ viewport: { width: W, height: H } });
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|fonts\.g|net::ERR_/.test(m.text())) errs.push('console: ' + m.text().slice(0, 900)); });
  page.on('pageerror', e => errs.push('pageerror: ' + String(e.stack || e).slice(0, 600)));
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') });
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 });
  const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f)) return; if (Date.now() - t > ms) throw new Error(m); await sleep(300); } };
  await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 120000, 'boot: loading screen stuck');
  await page.evaluate(() => { const b = document.querySelector('[data-a=new]'); if (b) b.click(); const k = document.querySelector('#xhNewG [data-a=skip]'); if (k) k.click(); });
  await until(() => { try { if (XX.creator && XX.creator.isOpen && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && CH.ok && !!(CH.md && CH.md.gc); }, 90000, 'did not reach play');
  await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, 'no frame callback');
  if (A['eval-file']) log('eval → ' + JSON.stringify(await page.evaluate(s => (0, eval)('(async()=>{' + s + '\n})()'), fs.readFileSync(A['eval-file'], 'utf8'))));
  await page.evaluate(({ hud, q }) => {
    __PERF.armClock(); window.autoQuality = function () { }; if (AQ.lvl) aqApply(0); XX.setQuality(q); XX.setState('play'); XX.debug.setLevel(20); XX.debug.step(120, 1 / 30);
    try { XX.setTod && XX.setTod.hold && XX.setTod.hold(true); } catch (e) { }
    if (!hud) { const st = document.createElement('style'); st.textContent = 'body>*:not(canvas):not(script){opacity:0!important}canvas.xhud,#xxHud{opacity:0!important}'; document.head.appendChild(st); if (XX.drawUI) XX.drawUI.length = 0; }
    window.LOOK = null; const la = M4.lookAt; M4.lookAt = function (e, a, u) { if (LOOK && e === S.cam.pos) return la(LOOK.eye, LOOK.at, u); return la(e, a, u); };
    XX.lateTick.push(function look() { if (LOOK) { S.cam.pos[0] = LOOK.eye[0]; S.cam.pos[1] = LOOK.eye[1]; S.cam.pos[2] = LOOK.eye[2]; } });
    const dc = window.drawChar; window.drawChar = function () { if (!window.LOOK_NOHERO) return dc.apply(this, arguments); };
    window.LOOKGO = async (v) => {
      LOOK = null; XX.setState('play'); try { XX.debug.clearEnemies(); } catch (e) { } XX.enemySys.cfg && (XX.enemySys.cfg.spawner = false); XX.player.hp = XX.player.hpMax; XX.debug.setTod(v.tod == null ? 10 : v.tod);
      const gy = (x, z) => { const g = XX.groundY ? XX.groundY(x, z, hAt(x, z) + 4) : hAt(x, z); return isFinite(g) ? g : hAt(x, z); };
      if (v.spot) { try { XX.qingming.go(v.spot); } catch (e) { } XX.debug.step(30, 1 / 30); }
      else if (v.eye) { const px = v.px != null ? v.px : v.eye[0], pz = v.pz != null ? v.pz : v.eye[2]; if (v.py != null) XX.teleport(px, pz, 0, v.py); else XX.debug.tp(px, pz, 0); XX.debug.step(8, 1 / 30);
        const e = v.eye.slice(), a = v.at.slice(); if (e[1] == null) e[1] = gy(e[0], e[2]) + 1.6; if (a[1] == null) a[1] = gy(a[0], a[2]) + 1.2; S.cam.yaw = Math.atan2(a[0] - e[0], a[2] - e[2]); LOOK = { eye: e, at: a }; }
      else { XX.debug.tp(v.x, v.z, v.yaw); XX.debug.step(30, 1 / 30); XX.debug.tp(v.x, v.z, v.yaw); if (v.fly) { S.player.fly = true; S.player.air = true; S.player.y = hAt(v.x, v.z) + v.fly; S.player.vy = 0; } XX.debug.cam(v.cam[0], v.cam[1], v.cam[2]); }
      window.LOOK_NOHERO = !!v.eye && !v.hero; if (v.pre) await (0, eval)('(async()=>{' + v.pre + '\n})()');
      XX.debug.step(v.steps || 6, 1 / 60); if (v.cam) XX.debug.cam(v.cam[0], v.cam[1], v.cam[2]);
      __PERF.frame(); __PERF.frame(); __PERF.frame(); __PERF.syncCanvas(); return [S.tod, S.cam.pos.map(n => +n.toFixed(1)).join()];
    };
    // creatures: on a flat meadow by the plaza, frozen in idle, three-quarter view
    window.LOOKMOB = async (types, dist, yaw, tod, solo) => {
      const X = 0, Z = -22; await LOOKGO({ x: X - 14, z: Z - 14, yaw: 0, cam: [0, -.1, 5], tod }); XX.debug.clearEnemies(); const es = [];
      types.forEach((t, i) => { const x = X + (i - (types.length - 1) / 2) * 3.2; const e = XX.enemySys.spawn(t, x, Z, { p: 5, yaw: Math.PI + (yaw || 0) }); if (e) { es.push(e); } });
      const hold = es.map(e => [e.x, e.z]); for (let k = 0; k < 40; k++) { XX.debug.step(1, 1 / 60); es.forEach((e, i) => { e.x = hold[i][0]; e.z = hold[i][1]; e.yaw = Math.PI + (yaw || 0); e.aggro = false; e.state = 'idle'; }); }
      const h = Math.max(...es.map(e => e.h || 1.4), .4), y = Math.max(...es.map(e => e.y)), d = dist || (solo ? 1.3 + h * 1.5 : 4 + types.length * 1.7); LOOK = { eye: [X, y + h * .75 + .25, Z - d], at: [X, y + h * .48, Z] }; S.cam.yaw = 0; window.LOOK_NOHERO = true;
      __PERF.frame(); __PERF.frame(); __PERF.syncCanvas(); return es.map(e => e.type + ':' + (e.h || 0).toFixed(2));
    };
  }, { hud: !!A.hud, q: Q });
  const snap = async id => { await page.screenshot({ path: path.join(out, id + '.png'), timeout: 0 }); };
  for (const v of list) { if (A.tod && v.tod == null) v.tod = +A.tod; if (A.hero) v.hero = true; const r = await page.evaluate(v => LOOKGO(v), v); await snap(v.id); log(`${v.id} tod ${r[0].toFixed(2)} cam ${r[1]}`); }
  if (mobs.length) { for (const m of mobs) { const r = await page.evaluate(a => LOOKMOB([a[0]], a[1], a[2], a[3], true), [m, +A.dist || 0, A.yaw == null ? .7 : +A.yaw, +A.tod || 10]); await snap('mob_' + m); log('mob ' + r); }
    if (mobs.length > 1) { for (let i = 0; i < mobs.length; i += 6) { await page.evaluate(a => LOOKMOB(a[0], 0, a[1], a[2], false), [mobs.slice(i, i + 6), A.yaw == null ? .7 : +A.yaw, +A.tod || 10]); await snap('mobs_line' + (i / 6)); } } }
  const xe = await page.evaluate(() => (window.XX_loadErrors || []).map(e => e.file + ': ' + e.error).concat(XX.errors.slice(0, 20).map(e => e.label + ': ' + String(e.error && e.error.stack || e.error).slice(0, 500)), [(document.getElementById('err') || {}).textContent || '']).filter(s => s && s.trim()));
  errs.push(...xe);
} catch (e) { errs.push('tool: ' + (e.stack || e)); }
finally { await Promise.race([br.close().catch(() => { }), sleep(5000)]); free(); if (tmp && !A.keep) try { fs.unlinkSync(tmp); } catch (e) { } }
if (errs.length) { code = 1; console.log('[look] ERRORS'); for (const e of [...new Set(errs)].slice(0, 12)) console.log('  ' + e); } else log('OK — no errors → ' + out);
process.exit(code);
