#!/usr/bin/env node
// 四大祕境場地的測試：用真的走路程式沿 XX.rsite.routes 走一遍（來回），量淨高與寬度，再把四個祕境的入口、三重試煉、出場各跑一次。
//
//   node tools/test-realmsites.mjs [--file built.html] [--only mine,shi] [--pics DIR] [--perf 1] [--patience 5] [--out result.json]
//
// 路線不過 = 某一段 14 秒內走不到下一點（卡住、被擋、掉下去）。--perf 1：每處量一幀的 draws / tris（low、med）。--pics：每處留一張圖。
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), A = {}; for (let v = process.argv.slice(2), i = 0; i < v.length; i += 2) A[v[i].replace(/^--/, '')] = v[i + 1];
const sleep = ms => new Promise(r => setTimeout(r, ms)), PT = +(A.patience || process.env.LOOK_PATIENCE || 1); let file = A.file ? path.resolve(A.file) : null, tmp = null, slot = null;
if (!file) { tmp = file = path.join(os.tmpdir(), `sky-rsite-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
const SL = path.join(os.tmpdir(), 'sky-look-slots'); fs.mkdirSync(SL, { recursive: true }); const alive = p => { try { process.kill(p, 0); return true; } catch (e) { return e.code === 'EPERM'; } };   // 與 look.mjs 共用名額
while (!slot) { for (let i = 0; i < +(process.env.LOOK_SLOTS || 2) && !slot; i++) { const f = path.join(SL, 's' + i); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; } catch (e) { try { const p = +fs.readFileSync(f, 'utf8'); if (p && !alive(p)) fs.unlinkSync(f); } catch (e2) { /* */ } } } if (!slot) await sleep(1500); }
const free = () => { try { if (slot) fs.unlinkSync(slot); if (tmp) fs.unlinkSync(tmp); } catch (e) { /* */ } slot = tmp = null; }; process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); });
const { chromium } = require('playwright'), t0 = Date.now(), log = s => console.log(`[rsite ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`), errs = [], out = { routes: {}, realms: {}, perf: {} }; let bad = 0;
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
try {
  const page = await br.newPage({ viewport: { width: 960, height: 540 } }); page.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 500))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::ERR|fonts/.test(m.text())) errs.push(m.text().slice(0, 500)); });
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') }); await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 });
  const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f)) return; if (Date.now() - t > ms * PT) throw new Error(m); await sleep(300); } };
  await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 180000, 'boot');
  await page.evaluate(() => { const b = document.querySelector('[data-a=new]'); if (b) b.click(); const k = document.querySelector('#xhNewG [data-a=skip]'); if (k) k.click(); });
  await until(() => { try { if (XX.creator && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 120000, 'play');
  await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, 'loop');
  await page.evaluate(() => { __PERF.armClock(); window.autoQuality = function () { }; XX.setQuality('low'); XX.setState('play'); XX.debug.setLevel(30); const st = document.createElement('style'); st.textContent = 'body>*:not(canvas):not(script){opacity:0!important}'; document.head.appendChild(st); XX.enemySys.cfg && (XX.enemySys.cfg.spawner = false); });
  await page.evaluate(() => { XX.qingming.go('qz_mine'); XX.debug.step(5, 1 / 30); __PERF.frame(); }); await sleep(1500);
  await page.evaluate(async () => { for (let i = 0; i < 1500 && !(XX.qzKit && XX.qzKit.on); i++) { XX.debug.step(1, 1 / 30); if (i % 10 === 0) await new Promise(r => setTimeout(r, 5)); } XX.debug.step(5, 1 / 30); });
  log('青州已建好 ' + JSON.stringify(await page.evaluate(() => ({ kit: !!XX.qzKit.on, skin: { tris: XX.rsite.skinStat.tris, ms: Math.round(XX.rsite.skinStat.ms) }, hill: XX.rsite.hillTris }))));
  await page.evaluate(() => {
    const P = S.player, K = S.keys, R = XX.rsite, hyp = Math.hypot; window.RT = {};
    RT.stream = async n => { for (let i = 0; i < (n || 60); i++) { XX.debug.step(1, 1 / 30); if (i % 6 === 0) { __PERF.frame(); await new Promise(r => setTimeout(r, 1)); } } };
    RT.walk = (pts, rev) => {   // 純移動程式（不跑其餘模組），60 分之 1 秒一步
      if (rev) pts = pts.slice().reverse(); const s = pts[0], y = hAt(s[0], s[1]); XX.teleport(s[0], s[1], 0, y + .2); P.air = P.fly = P.swim = false; P.vx = P.vy = P.vz = 0; if (XX.solid.resetHero) XX.solid.resetHero(); XX.debug.step(2, 1 / 60);
      const tk = XX.tick.splice(0), lt = XX.lateTick.splice(0); const log = { ok: true, at: 0, n: 0 };
      try { for (let i = 1; i < pts.length; i++) { let t = 0, best = 1e9, bt = 0; for (; ;) { const dx = pts[i][0] - P.x, dz = pts[i][1] - P.z, d = hyp(dx, dz); if (d < .9) break; if (d < best - .05) { best = d; bt = t; } if (t - bt > 4 || t > 30) { log.ok = false; log.at = i; log.pos = [P.x, P.y, P.z].map(v => +v.toFixed(1)); log.uv = [1200 - P.x, P.z - 300].map(v => +v.toFixed(1)); log.left = +d.toFixed(1); return log; }
        S.cam.yaw = Math.atan2(dx, dz); K.add('KeyW'); update(1 / 60); HIT.stop = 0; HIT.shake = 0; t += 1 / 60; log.n++; if (P.swim) log.swim = true; if (P.fly) P.fly = false; } log.at = i; } }
      finally { K.delete('KeyW'); XX.tick.push(...tk); XX.lateTick.push(...lt); }
      log.sec = +(log.n / 60).toFixed(1); return log; };
    RT.cross = (ax, ay, az, bx, by, bz) => { const dx = bx - ax, dy = by - ay, dz = bz - az; for (const s of XX.solid.sets()) { const F = 9, T = s.T; if (Math.min(ax, bx) > s.x1 || Math.max(ax, bx) < s.x0 || Math.min(az, bz) > s.z1 || Math.max(az, bz) < s.z0) continue;   // 線段穿過的第一片碰撞面
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - s.x0) / 2)), i1 = Math.min(s.nx - 1, Math.floor((Math.max(ax, bx) - s.x0) / 2)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - s.z0) / 2)), j1 = Math.min(s.nz - 1, Math.floor((Math.max(az, bz) - s.z0) / 2));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * s.nx + i; for (let q = s.st[k]; q < s.st[k + 1]; q++) { const o = s.li[q] * F, vx = T[o], vy = T[o + 1], vz = T[o + 2], ux = T[o + 3] - vx, uy = T[o + 4] - vy, uz = T[o + 5] - vz, wx = T[o + 6] - vx, wy = T[o + 7] - vy, wz = T[o + 8] - vz, px = dy * wz - dz * wy, py = dz * wx - dx * wz, pz = dx * wy - dy * wx, D = ux * px + uy * py + uz * pz; if (Math.abs(D) < 1e-9) continue; const tx = ax - vx, ty = ay - vy, tz = az - vz, a = (tx * px + ty * py + tz * pz) / D; if (a < 0 || a > 1) continue; const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, b = (dx * qx + dy * qy + dz * qz) / D; if (b < 0 || a + b > 1) continue; const t = (wx * qx + wy * qy + wz * qz) / D; if (t > 0 && t < .97) return s.label || 'solid'; } } } return null; };
    RT.cam = async pts => {   // 沿路放鏡頭，看有沒有鑽進岩石：鏡頭到人之間不可被碰撞面擋住，且低於洞頂
      const bad = []; let near = 0, n = 0; for (const p of pts) for (const da of [0, 2.1, 4.2]) { XX.teleport(p[0], p[1], da, hAt(p[0], p[1]) + .1); S.cam.yaw = da; S.cam.pitch = -.1; S.cam.dist = 7; XX.debug.step(12, 1 / 30); const c = S.cam.pos, d = hyp(c[0] - P.x, c[1] - P.y - 1.4, c[2] - P.z); n++; if (d < 2.2) near++; const h = RT.cross(P.x, P.y + 1.4, P.z, c[0], c[1], c[2]); if (h) bad.push([p[0], p[1], da, h]); } return { n, near, inRock: bad.length, bad: bad.slice(0, 3) }; };
    RT.realm = async (id, tier) => {   // 從入口按下去，到打完、出來
      const M = XX.mijing, G = R.gate(id), o = { gate: [G.x, G.y, G.z].map(v => +v.toFixed(1)) }; XX.teleport(G.x, G.z, 0, G.y + .2); await RT.stream(20); o.start = R.enter(id, () => M.stage(id, tier)); o.why = M.why(id, tier) || ''; if (!R.entering()) { o.err = '入口沒有開始'; M.stage(id, tier); }
      for (let i = 0; i < 200 && !M.run; i++) XX.debug.step(1, 1 / 30); if (!M.run) { o.err = '沒有進場'; return o; }
      await RT.stream(20); const s = M.list[id], D = R.realms[id], q = M.run; o.in = [P.x - s.x, P.y - s.y, P.z - s.z].map(v => +v.toFixed(1)); const stg = []; let guard = 0, last = -1, off = 0, foes = 0;
      while (M.run && guard++ < 5000) { XX.player.hp = XX.player.hpMax; const r = M.run; if (r.stage !== last) { last = r.stage; stg.push(last); } if (P.z - s.z < -9) XX.teleport(s.x, s.z - 6, 0, s.y + .1);
        for (const e of XX.enemySys.list.slice()) if (!e.dead && hyp(e.x - s.x, e.z - s.z) < 60) { foes++; if (D && (D.cv.at(e.x, e.z).d > -.4 || Math.abs(e.y - D.h(e.x, e.z)) > 3)) off++; }
        if (guard % 10 === 0) M.debugWin();
        if (r.stage === 1 && r.hint && guard % 60 === 0) M.debugSkip(); XX.debug.step(1, 1 / 30); if (guard % 40 === 0) await new Promise(z => setTimeout(z, 0)); if (r.stage >= 3) { stg.push(r.stage); break; } }
      o.stages = stg; o.badFoes = off; o.foeTicks = foes; o.steps = guard; if (M.run) M.leave(); XX.debug.step(5, 1 / 30); o.out = +hyp(P.x - G.x, P.z - G.z).toFixed(1); for (let i = 0; i < 90; i++) XX.debug.step(1, 1 / 30); return o; };
  });
  const only = A.only ? A.only.split(',') : null, R = await page.evaluate(() => Object.fromEntries(Object.entries(XX.rsite.routes).map(([k, v]) => [k, { realm: v.realm, p: v.realm ? v.p.map(q => [XX.rsite.realms[v.realm].x + q[0], XX.rsite.realms[v.realm].z + q[1]]) : v.map(q => [1200 - q[0], 300 + q[1]]) }])));
  const pic = async n => { if (A.pics) { fs.mkdirSync(A.pics, { recursive: true }); await page.evaluate(async () => { XX.setQuality('high'); for (let i = 0; i < 4; i++) __PERF.frame(); __PERF.syncCanvas(); }); await page.screenshot({ path: path.join(A.pics, n + '.png'), timeout: 0 }); } };
  for (const id in R) { if (only && !only.includes(id)) continue; const r = R[id]; if (r.realm) await page.evaluate(id => { if (XX.mijing.run) XX.mijing.leave(); XX.mijing.stage(id, 1); }, r.realm);
    await page.evaluate(async p => { XX.teleport(p[0], p[1], 0, hAt(p[0], p[1]) + .2); await RT.stream(70); }, r.p[0]); const f = await page.evaluate(p => RT.walk(p), r.p), b = await page.evaluate(p => RT.walk(p, true), r.p), c = await page.evaluate(p => RT.cam(p), r.p); out.routes[id] = { f, b, c };
    const ok = f.ok && b.ok && !c.inRock; if (!ok) bad++; log(`${ok ? '過  ' : '不過'} ${id.padEnd(10)} 去 ${JSON.stringify(f)} 回 ${JSON.stringify(b)} 鏡頭 ${JSON.stringify(c)}`); if (r.realm) await page.evaluate(() => XX.mijing.leave()); }
  if (A.perf) for (const n of ['dangate', 'dan', 'mine', 'minegate', 'lake', 'forest', 'huo1', 'shi1', 'shui1', 'mu1']) { if (only && !only.some(q => n.startsWith(q))) continue; const o = out.perf[n] = {}; for (const q of ['low', 'med']) { o[q] = await page.evaluate(async ([n, q]) => { if (XX.mijing.run) XX.mijing.leave(); XX.setQuality(q); XX.debug.setTod(10); XX.rsite.stage(n); await RT.stream(80); __PERF.countFrames(2); const f = __PERF.countFrames(3, null, true).perFrame.sort((a, b) => a[1] - b[1])[1]; return { draws: f[0], tris: Math.round(f[1] / 1000) + 'k' }; }, [n, q]); } await pic(n); log(n + ' ' + JSON.stringify(o)); }
  await page.evaluate(() => { if (XX.mijing.run) XX.mijing.leave(); XX.setQuality('low'); });
  for (const id of ['mu', 'shi', 'shui', 'huo']) { if (only && !only.includes(id)) continue; const o = out.realms[id] = await page.evaluate(id => RT.realm(id, 1), id), ok = !o.err && o.badFoes < 5 && o.out < 8 && o.stages.includes(3); if (!ok) bad++; log(`${ok ? '過  ' : '不過'} 祕境 ${id} ${JSON.stringify(o)}`); }
  errs.push(...await page.evaluate(() => (window.XX_loadErrors || []).map(e => e.file + ': ' + e.error).concat(XX.errors.slice(0, 20).map(e => e.label + ': ' + String(e.error && e.error.stack || e.error).slice(0, 400)))));
} catch (e) { bad++; console.error(String(e.stack || e).slice(0, 1500)); }
if (A.out) fs.writeFileSync(A.out, JSON.stringify(out, null, 1)); if (errs.length) { bad++; console.log('頁面錯誤：\n ' + [...new Set(errs)].slice(0, 14).join('\n ')); }
await Promise.race([br.close().catch(() => { }), sleep(8000)]); free(); log(bad ? '有 ' + bad + ' 項不過' : '全部通過'); process.exit(bad ? 1 : 0);
