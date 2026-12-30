#!/usr/bin/env node
// 鎮西關・獸潮：從鼓臺走到撿走箱子、再走回關裡，一口氣，只用「手」——鍵盤事件（WASD、F、J、Q、E、R、1、Z）與點按鈕。不改血、不瞬移進度、不直接叫規則。
//   node tools/play-shouchao.mjs [--file built.html] [--p 30] [--dif 0] [--q low] [--floor 1|2] [--from 2] [--shots 目錄] [--patience 8] [--v 1]
// 守關時看得到的東西：任務列指哪裡、谷裡的獸、落點的圈、關門那一條、牆頭的爪聲與預警圈。反應慢 .35 秒，瞄準有手抖。倒下就按「再站起來」。
//   --from 2 直接從第 2 層開始（只練首領；記帳那一項不算）。
//   --floor 1（預設）只打到開閘出關；--floor 2 一路到底。 exit 1 = 走不完。
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { pageSide } from './test-modi.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = {}; for (let v = process.argv.slice(2), i = 0; i < v.length; i += 2) A[v[i].replace(/^--/, '')] = v[i + 1];

export function bot() {
  const T = window.MODIT, P = S.player, PL = XX.player, MD = XX.modi, N = MD.path, W = XX.wangu, SC = XX.shouchao, V = SC.waves, G = SC.gate, BW = SC.bow, H = SC.herd, C = XX.combat, ES = XX.enemySys, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, atan2 = Math.atan2, DT = 1 / 60, r1 = v => +(+v).toFixed(1); T.dun = 'shouchao'; T.door = 'xiguan';
  const B = window.BOT = { t: 0, log: [], deaths: 0, low: 1, pills: 0, stat: { up: 0, bows: 0, rocks: 0, horn: 0 }, maxFoes: 0, stuck: 0, stuckAt: [], gate: [] }; const seen = []; let held = new Set();
  const key = XX.debug.key, down = (c, on) => { if (on === held.has(c)) return; if (on) { held.add(c); key(c, true); } else { held.delete(c); dispatchEvent(new KeyboardEvent('keyup', { code: c, bubbles: true })); } }, off = () => { for (const c of [...held]) down(c, false); };
  const tap = c => { down(c, true); XX.debug.step(1, DT); down(c, false); };
  const say = (k, o) => B.log.push([Math.round(B.t), k, o === undefined ? '' : o]);
  const es0 = C.enemyStrike; C.enemyStrike = function (s) { if (s && !s.quiet && s.delay > .3) seen.push({ s, t0: B.t, t1: B.t + s.delay }); return es0.apply(this, arguments); };
  const inside = (s, x, z, m) => { const dx = x - s.x, dz = z - s.z, d = hyp(dx, dz); if (s.shape === 'line' || s.shape === 'dash') { const a = s.yaw || 0, f = dx * sin(a) + dz * cos(a), r = Math.abs(dx * cos(a) - dz * sin(a)); return f > -m && f < (s.len || 6) + m && r < (s.w || 1) / (s.w > 3 ? 2 : 1) + m; } if (s.shape === 'cone') { if (d > (s.r || 3) + m) return false; const a = atan2(dx, dz) - (s.yaw || 0); return d < m + .6 || Math.abs(atan2(sin(a), cos(a))) < (s.angle || 90) * Math.PI / 360 + .2; } if (s.shape === 'shot') return false; return d < (s.r || 1.5) + m; };
  const marks = () => { for (let i = seen.length - 1; i >= 0; i--) if (seen[i].t1 < B.t - .05) seen.splice(i, 1); return seen.filter(q => B.t - q.t0 > .35).map(q => q.s); };
  const steer = (x, z) => { S.cam.yaw = atan2(x - P.x, z - P.z); down('KeyW', true); };
  const way = (x, z, r) => { if (!MD.live) { steer(x, z); return; } if (hyp(x - P.x, z - P.z) < (r || 1.2)) { down('KeyW', false); return; } const g = [x, z], q = N.line(P.x, P.z, x, z) ? g : T.next(g) || g; steer(q[0], q[1]); };
  const label = () => { const c = XX.playerFx.currentInteractable(); return c ? [c.id, typeof c.label === 'function' ? c.label() : c.label] : ['', '']; };
  const L = (x, z) => [x + MD.live.x, z + MD.live.z];
  let useT = 0, castT = 0, pillT = -9, jt = 0;
  const press = pre => { const l = label(); if (!l[0].startsWith(pre)) return false; down('KeyW', false); if (B.t - useT < .6 || (W && W.busy()) || hyp(P.vx, P.vz) > .6) return true; useT = B.t; tap('KeyF'); return true; };
  // 第 2 層看得到、又不走 enemyStrike 的：笛音的環、獸影的路、獸王直衝的路、猿王挨箭前的紅線。環只看下一圈（一圈一圈響，響過的可以走進去）
  const X = SC.foe, extra = () => { const L = [], t = XX.time; if (!X) return L; for (const q of X.bands || []) if (!q.hit && !q.dead && t > q.t0 + .3) L.push((x, z, m) => { const d = hyp(x - q.x, z - q.z), k = m * .5; return d > q.r0 - k && d < q.r1 + k ? (q.t1 - t < .9 ? 2 : .6) : 0; }); for (const g of X.ghosts || []) if (!g.dead && t > g.t0 + .35) L.push((x, z, m) => X.inLane(g.x, g.z, g.yaw, 21, 2.5, x, z, m) ? 1.5 : 0); const K = X.king && X.king(), R = K && K.scB && K.scB.run; if (R && t > R.t0 + .35) L.push((x, z, m) => X.inLane(R.x, R.z, R.yaw, R.len + R.nose, R.w, x, z, m) ? 2 : 0); const A = X.apeKing && X.apeKing(), h = A && A.scK && A.scK.shot; if (h && t > h.t0 + .3) L.push((x, z, m) => X.inLane(h.x, h.z, h.yaw, h.len, 1.5, x, z, m) ? 1.5 : 0); return L; };
  let danger = () => 0;
  const evade = () => { const M = marks(), E = extra(); danger = () => 0; if (!M.length && !E.length) return false; const bad = danger = (x, z, m) => M.reduce((n, s) => n + (inside(s, x, z, m) ? 1 : 0), 0) + E.reduce((n, f) => n + f(x, z, m), 0); if (!bad(P.x, P.z, .45)) return false; let b = null, bv = 1e9; for (let i = 0; i < 16; i++) for (const r of [1.6, 3.2, 5, 7]) { const a = i / 16 * 6.283, x = P.x + sin(a) * r, z = P.z + cos(a) * r; if (!N.line(P.x, P.z, x, z)) continue; const v = bad(x, z, .6) * 100 + r; if (v < bv) { bv = v; b = [x, z]; } } if (!b) return false; steer(b[0], b[1]); return true; };
  const attack = e => { const d = hyp(e.x - P.x, e.z - P.z), R = (e.r || .5) + 1.3, ux = (e.x - P.x) / (d || 1), uz = (e.z - P.z) / (d || 1); if (d > R && !danger(P.x + ux * 1.1, P.z + uz * 1.1, .4)) way(e.x, e.z, R - .2); else down('KeyW', false); if (d < R + 1.3) { P.yaw = atan2(e.x - P.x, e.z - P.z); S.cam.yaw = P.yaw; jt++; if (B.t - castT > 2.2) { castT = B.t; tap(['KeyQ', 'KeyE', 'KeyR'][(jt >> 2) % 3]); } else tap('KeyJ'); } };
  // ---- 床弩：看哪裡獸多，用 WASD 把落點推過去（算一點提前量，手會抖），按住 J；擠成一團就 Q ----
  let tg = null, tgT = 0, jit = [0, 0], backT = 0, qT = -9;
  const bow = () => {
    const F = V.foes(), q = SC.bows[BW.cur]; if (F.length) { if (!backT) backT = B.t + .5; if (B.t > backT) { backT = 0; for (const c of ['KeyA', 'KeyD', 'KeyS', 'KeyJ', 'KeyW']) down(c, false); tap('KeyF'); } return; } backT = 0;
    if (G.hp < 88 && H.count().gate >= 8 && SC.rock.left()) { for (const c of ['KeyA', 'KeyD', 'KeyS', 'KeyJ', 'KeyW']) down(c, false); tap('KeyF'); return; }
    if (B.t > tgT) { tgT = B.t + .4; jit = [(Math.random() - .5) * .05, (Math.random() - .5) * 5]; let b = null, bs = 0; for (let i = 0; i < H.n; i += 2) { const s = H.A.st[i], x = H.A.x[i] - q.x, z = H.A.z[i] - q.z, d = hyp(x, z); if (s > 1 && s !== 4 || d < 26 || d > 112 || Math.abs(atan2(x, z) - q.yaw) > .66) continue; const v = H.near(H.A.x[i], H.A.z[i], 5).length * (1.3 - Math.abs(d - 52) / 90) - Math.abs(atan2(x, z) - BW.yaw) * 3; if (v > bs) { bs = v; b = i; } } tg = b == null ? null : { x: H.A.x[b] + H.A.vx[b] * .8 - q.x, z: H.A.z[b] + H.A.vz[b] * .8 - q.z, n: H.near(H.A.x[b], H.A.z[b], 6).length }; }
    if (!tg) { for (const c of ['KeyA', 'KeyD', 'KeyS', 'KeyW', 'KeyJ']) down(c, false); return; } const y = atan2(tg.x, tg.z) + jit[0] - BW.yaw, d = Math.log(Math.max(26, hyp(tg.x, tg.z) + jit[1]) / BW.dist); down('KeyA', y > .025); down('KeyD', y < -.025); down('KeyW', d > .05); down('KeyS', d < -.05); const on = Math.abs(y) < .06 && Math.abs(d) < .14; down('KeyJ', on); if (on && tg.n >= 6 && BW.big <= 0 && B.t - qT > 1) { qT = B.t; tap('KeyQ'); }
  };
  const goalNow = () => (SC.goal && SC.goal()) || null; let was = new Set(), kT = 0;
  const think = () => {
    const run = MD.run; if (!run) return; if (PL.dead) { off(); return; } B.low = Math.min(B.low, PL.hp / PL.hpMax); const F = XX.enemies.filter(e => e.alive && e.md); B.maxFoes = Math.max(B.maxFoes, F.length); for (const e of F) if (!was.has(e)) { was.add(e); B.stat.up++; }
    if (PL.hp < PL.hpMax * .5 && B.t - pillT > 3) { const q = C.quickPillInfo(); pillT = B.t; if (q && q.cdLeft <= 0) { tap('Digit1'); B.pills++; } }
    const stage = run.won ? 'won' : run.bossOn ? run.bossOn.type : run.F.f === 1 ? V.ph + V.w : 'f2 ' + [...run.done].join(','); if (stage !== B.stage) { B.stage = stage; say(stage, { hp: Math.round(PL.hp / PL.hpMax * 100), 關門: r1(G.hp), 弩: BW.shots, 打退: BW.hits, 守軍: BW.sold, 倒下: B.deaths, 重來: V.stat.redo }); }
    if (BW.cur >= 0) return bow(); for (const c of ['KeyJ', 'KeyS', 'KeyD']) down(c, false);
    if (U_.veiled() || W.busy() || XX.move.locks.sc_end) { down('KeyW', false); return; }
    const near = F.filter(e => e.aggro || e.mdBoss).sort((a, b) => hyp(a.x - P.x, a.z - P.z) - hyp(b.x - P.x, b.z - P.z)), g = goalNow();
    if (g && g.hand === 'nail') { if (press('sc_nail')) return; const w = L(g.x, g.z); return void way(w[0], w[1], 1); }
    if (near.length && hyp(near[0].x - P.x, near[0].z - P.z) < 40) { if (evade()) return; return void attack(near[0]); }
    if (run.won && !run.keep.said) { down('KeyW', false); return; }
    const calm = run.F.f === 2 || V.ph === 'ready' && V.w > 0 && V.t > 6 || V.ph === 'done'; if (calm && PL.hp < PL.hpMax * .6 || B.sit && calm && PL.hp < PL.hpMax * .92) { if (!B.sit) { down('KeyW', false); B.sit = B.t; say('打坐', Math.round(PL.hp / PL.hpMax * 100)); tap('KeyZ'); } if (B.t - B.sit < 40) return; } B.sit = 0;
    if (run.won && XX.fuben.pending()) { if (!XX.fuben.chestOn(run)) { down('KeyW', false); return; } const c = run.F.chest, w = L(c.x, c.z); if (press('fb_chest')) return; return void way(w[0], w[1], 1.4); }
    if (run.won) { const w = L(run.F.exit.x, run.F.exit.z); if (press('md_up')) return; return void way(w[0], w[1], 1.4); }
    if (V.ph === 'done' && run.F.f === 1) { const d = run.F.down, w = L(d.x, d.z); if (press('md_down')) return; return void way(w[0], w[1], .8); }
    if (!g || g.x == null) { down('KeyW', false); return; } const w = L(g.x, g.z);
    if (g.hand === 'horn') { if (PL.hp < PL.hpMax * .8) { down('KeyW', false); return; } if (label()[0].startsWith('sc_horn')) { B.stat.horn++; press('sc_horn'); return; } }
    if (g.hand === 'rock' && label()[0].startsWith('sc_rock')) { if (press('sc_rock')) B.stat.rocks++; return; }
    if (g.hand === 'bow' && label()[0].startsWith('sc_bow')) { if (press('sc_bow')) B.stat.bows++; return; }
    way(w[0], w[1], g.hand ? 1.1 : 1.2);
  };
  const U_ = SC.guard;
  let sx = 0, sz = 0, st = 0, side = 0;
  B.click = re => { const e = [...document.querySelectorAll('.xh-btn,button')].find(b => b.getBoundingClientRect().width > 0 && !b.disabled && !b.classList.contains('dis') && new RegExp(re).test(b.textContent)); if (e) { e.click(); return e.textContent.trim().slice(0, 40); } return ''; }; B.label = label; B.off = off; B.tap = tap; B.steer = steer; B.down = down;
  B.go = async sec => { const n = Math.round(sec / DT); for (let i = 0; i < n; i++) { if (i % 6 === 0) { think(); if (MD.run && !PL.dead) { if (BW.cur < 0 && held.has('KeyW') && hyp(P.x - sx, P.z - sz) < .2) { st += .1; if (st > 1.6) { st = 0; B.stuck++; B.stuckAt = B.stuckAt.concat([[r1(P.x - MD.live.x), r1(P.z - MD.live.z), B.stage]]).slice(-6); side = 30; } } else st = 0; sx = P.x; sz = P.z; } } if (side > 0 && BW.cur < 0) { side--; down('KeyA', true); } else if (BW.cur < 0) down('KeyA', false); XX.debug.step(1, DT); B.t += DT; if (i % 45 === 0) await new Promise(r => setTimeout(r, 1)); if (document.querySelector('#xhTalk.on')) break; if (PL.dead) break; } return B.now(); };
  B.now = () => ({ t: r1(B.t), dead: PL.dead, f: MD.run && MD.run.F.f, won: !!(MD.run && MD.run.won), st: B.stage, hp: r1(PL.hp / PL.hpMax * 100), talk: !!document.querySelector('#xhTalk.on'), at: MD.run ? [r1(P.x - MD.live.x), r1(P.z - MD.live.z)] : [r1(P.x), r1(P.z)], g: MD.run && ((SC.goal && SC.goal()) || {}).text, l: label()[0], gate: r1(G.hp), cur: BW.cur, herd: H.n, n: XX.enemies.filter(e => e.alive && e.md).length });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { chromium } = createRequire(import.meta.url)('playwright'), sleep = ms => new Promise(r => setTimeout(r, ms)), PT = +(A.patience || process.env.LOOK_PATIENCE || 1), t0 = Date.now(), log = s => console.log(`[play ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`), errs = []; let file = A.file ? path.resolve(A.file) : null, tmp = null, bad = 0;
  if (!file) { tmp = file = path.join(os.tmpdir(), `sky-playsc-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); } if (A.shots) fs.mkdirSync(A.shots, { recursive: true });
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  try {
    for (const p of (A.p || '30').split(',').map(Number)) for (const q of (A.q || 'low').split(',')) {
      const tag = 'P' + p + '-' + q, ctx = await br.newContext({ viewport: A.shots ? { width: 1280, height: 720 } : { width: 960, height: 540 } }), page = await ctx.newPage(); page.setDefaultTimeout(0); page.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 500)));
      const ev = (f, a) => page.evaluate(f, a), until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await ev(f).catch(() => false)) return; if (Date.now() - t > ms * PT) throw new Error('等不到 ' + m); await sleep(300); } };
      await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') }); await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 }); await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 180000, '開機');
      await ev(() => { const b = document.querySelector('[data-a=new]'); b && b.click(); }); await sleep(600); await ev(() => { const b = document.querySelector('[data-a=skip]'); b && b.click(); }); await until(() => { try { if (XX.creator && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 120000, '開始');
      await ev(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, '迴圈'); await ev(q => { __PERF.armClock(); window.autoQuality = function () { }; XX.setAuto('off'); XX.setQuality(q); XX.enemySys.tune.spawner = false; XX.enemySys.clear(); if (XX.intrude) XX.intrude.on = false; }, q); await ev(pageSide); if (!await ev(() => MODIT.ready())) throw new Error('建築沒有好'); await ev(bot);
      const got = await ev(p => { let b = null, d = 1e9; const go = q => q[0] ? XX.debug.setRealm('i', q[1], q[2]) : XX.debug.setLevel(q[1]); for (const q of [...Array.from({ length: 50 }, (_, i) => [0, i + 1]), ...[6, 7, 8, 9, 10].flatMap(r => Array.from({ length: 10 }, (_, i) => [1, r, 1 + i * 6]))]) { let ok = false; try { ok = go(q); } catch (e) { ok = false; } if (ok === false) continue; const v = Math.abs(XX.realm.P() - p); if (v < d) { d = v; b = q; } } go(b); XX.player.hp = XX.player.hpMax; const G = XX.gearGen, TL = XX.townLife, worth = () => { const D = XX.combat.derived(); return (XX.player.hpMax * (1 + ((+D.pdef || 0) + (+D.mdef || 0)) / 200)) * Math.max(1, (+D.patk || 0) + (+D.matk || 0) + (+D.atk || 0)); }; let n = 0; for (let i = 0; i < 30; i++) try { const g = G.dropFor('elite', { lv: XX.player.lv | 0, zone: null, realm: XX.player.tier | 0, force: true }), it = g && TL.giveGear(g), sl = it && TL.gearSlotOf(TL.items[it]); if (!sl) continue; const o = TL.state && TL.state.gear && TL.state.gear[sl], w0 = worth(); TL.equip(sl, it); XX.combat.recalc(); if (worth() < w0 && o) { TL.equip(sl, o.id); XX.combat.recalc(); } else n++; } catch (e) { } XX.combat.addStones(30000); XX.combat.recalc(); XX.player.hp = XX.player.hpMax; return { P: XX.realm.P(), gear: n, hp: XX.player.hpMax }; }, p);
      let worst = [0, 0], top = '', n = null;
      const measure = async () => { const c = await ev(() => { __PERF.countFrames(2); return __PERF.countFrames(3, null, true).perFrame.sort((a, b) => a[1] - b[1])[1]; }); if (c[0] > worst[0]) top = n && n.st + ' ' + n.at + ' ' + n.n; worst = [Math.max(worst[0], c[0]), Math.max(worst[1], c[1])]; };
      const shot = async n => { if (!A.shots) return; await ev(() => { for (let i = 0; i < 60; i++) { XX.qzKit.stream(S.cam.pos, 60); if (!XX.qzKit.pending) break; } for (let i = 0; i < 3; i++) __PERF.frame(33); }); await sleep(200); await page.screenshot({ path: path.join(A.shots, tag + '-' + n + '.jpg'), type: 'jpeg', quality: 84 }); };
      // 關城裡：自己走到鼓臺邊
      const ok = await ev(async () => { const D = XX.modi.duns.shouchao.doors.xiguan, s = XX.xiguan.W(2, -30); XX.teleport(s.x, s.z, XX.xiguan.yaw); XX.debug.step(60, 1 / 60); for (const e of XX.enemySys.list.slice()) XX.enemySys.remove(e); for (let i = 0; i < 2400; i++) { if (BOT.label()[0] === 'fb_shouchao') break; BOT.steer(D.x, D.z); XX.debug.step(1, 1 / 60); if (i % 60 === 0) await new Promise(r => setTimeout(r, 1)); } BOT.off(); XX.debug.step(20, 1 / 60); const l = BOT.label(); BOT.tap('KeyF'); XX.debug.step(5, 1 / 60); return l; });
      log(tag + ' ' + JSON.stringify(got) + ' 鼓邊 ' + JSON.stringify(ok)); await sleep(200); const c = await ev(d => BOT.click(['尋常', '凶險', '絕境'][d]), +(A.dif || 0)); log('按了 ' + c);
      const wait = f => ev(async f => { for (let i = 0; i < 9000; i++) { XX.debug.step(1, 1 / 60); const T = XX.modi.run; if ((f ? T && T.F.f === f : !T) && !XX.move.locks.modi && !XX.modi.busy() === !f) return true; if (i % 20 === 0) await new Promise(r => setTimeout(r, 1)); } return false; }, f);
      if (!await ev(async () => { for (let i = 0; i < 9000; i++) { XX.debug.step(1, 1 / 60); if (XX.modi.run && !XX.move.locks.modi) return true; if (i % 20 === 0) await new Promise(r => setTimeout(r, 1)); } return false; })) throw new Error('進不去');
      if (A.from === '2') { await ev(() => MODIT.leave()); const r = await ev(() => MODIT.enter(2, { force: true })); if (r) throw new Error('進不去第 2 層 ' + r); }
      await shot('01進去');
      // 進去不動 30 秒
      const idle = await ev(async () => { const h = XX.player.hp; let a = 0; for (let i = 0; i < 1800; i++) { XX.debug.step(1, 1 / 60); for (const e of XX.enemies) if (e.alive && e.md && e.aggro) a = 1; if (i % 60 === 0) await new Promise(r => setTimeout(r, 1)); } return { 掉血: Math.round(h - XX.player.hp), 驚動: a }; }); log(tag + ' 進去站三十秒 ' + JSON.stringify(idle));
      n = null; let stS = '', stT = 0, f = 1, won = 0, chest = 0, out = 0, shots = 1, i = 0; const LIM = 60 * 45;
      for (; i < 2000; i++) {
        n = await ev(() => BOT.go(5)); if (A.v) log(JSON.stringify(n));
        if (n.st !== stS) { stS = n.st; stT = n.t; await measure(); await shot(String(++shots).padStart(2, '0') + String(n.st).replace(/[ ,]/g, '_')); } else if (i % 4 === 1) await measure();
        if (n.t - stT > +(A.stall || 420)) { bad++; log('同一段停太久 ' + JSON.stringify(n) + ' ' + JSON.stringify(await ev(() => { const M = XX.modi, o = M.live || { x: 0, z: 0 }; return { foes: XX.enemies.filter(e => e.alive).map(e => [e.type, +(e.x - o.x).toFixed(1), +(e.z - o.z).toFixed(1), Math.round(e.hp / e.hpMax * 100), e.state, !!e.aggro, e.szg && e.szg.mode]), doors: M.run.F.doors.map(d => d.id + (M.doorOpen(d.id) ? 1 : 0)), bag: XX.shouchao.bag(), w: [XX.shouchao.waves.ph, XX.shouchao.waves.w, XX.shouchao.waves.t], groups: M.run.G.map(g => g.def.id + ':' + g.st), stuck: BOT.stuckAt }; }))); await shot('99停'); break; }
        if (n.dead) { await ev(() => { BOT.deaths++; BOT.off(); XX.debug.step(120, 1 / 60); __PERF.frame(33); }); await sleep(600); const b = await ev(() => { const b = BOT.click('回到|再站起來'); if (!b) XX.combat.respawn(); XX.debug.step(60, 1 / 60); return b; }); log('倒下 ' + JSON.stringify(n) + ' 按了「' + b + '」'); if (await ev(() => BOT.deaths) > 8) { bad++; log('倒下八次，走不完'); break; } continue; }
        if (n.won && !won) { won = n.t; await shot('90打完'); }
        if (n.talk) { const c = await ev(() => { const L = [...document.querySelectorAll('#xhTalk .tk-ch .xh-btn')].map(b => b.textContent.trim()); BOT.off(); return { c: L, t: (document.querySelector('#xhTalk .tk-tx') || {}).textContent }; }); if (/箱|挑|只能帶走/.test(c.t || '')) { chest++; await shot('91箱'); } const k = await ev(() => { const L = [...document.querySelectorAll('#xhTalk .tk-ch .xh-btn')]; const b = L.find(b => /回關|回去|回到/.test(b.textContent)) || L[0]; if (b) b.click(); else XX.ui.talkClose(); XX.debug.step(10, 1 / 60); return b ? b.textContent.trim().slice(0, 30) : ''; }); log('對話 ' + (c.t || '').slice(0, 40) + ' → ' + k); }
        if (!n.f) { if (await wait(0) && won) out = 1; break; }
        if (n.f !== f) f = n.f; if (A.floor !== '2' && n.f === 2) { won = chest = out = n.t; break; }
        if (n.t > LIM) { bad++; log('四十五分鐘還走不完 ' + JSON.stringify(n)); break; }
      }
      const R = await ev(() => ({ log: BOT.log, deaths: BOT.deaths, low: Math.round(BOT.low * 100), pills: BOT.pills, stat: BOT.stat, redo: XX.shouchao.waves.stat.redo, maxFoes: BOT.maxFoes, stuck: BOT.stuck, t: Math.round(BOT.t), pend: XX.fuben.pending(), n: XX.fuben.count('shouchao'), run: !!XX.modi.run }));
      const good = won && chest && out && (A.floor !== '2' || A.from === '2' || R.n === 1 && !R.pend); if (!good) bad++;
      log((good ? '過   ' : '不過 ') + tag + ' 打完 ' + Math.round(won) + 's 箱 ' + chest + ' 出來 ' + out + ' 倒下 ' + R.deaths + ' 牆上 ' + JSON.stringify(R.stat) + ' 最多同時 ' + R.maxFoes + ' 最低血 ' + R.low + '% 藥 ' + R.pills + ' 卡住 ' + R.stuck + ' draws ' + worst[0] + ' tris ' + Math.round(worst[1] / 1000) + 'k 在 ' + top);
      for (const l of R.log) log('  ' + JSON.stringify(l));
      errs.push(...await ev(() => (window.XX_loadErrors || []).map(e => e.file + ': ' + e.error).concat(XX.errors.slice(0, 20).map(e => e.label + ': ' + String(e.error && e.error.stack || e.error).slice(0, 400))))); await ctx.close();
    }
  } catch (e) { bad++; console.error(String(e.stack || e).slice(0, 1500)); }
  if (errs.length) { bad++; console.log('頁面錯誤：\n ' + [...new Set(errs)].slice(0, 14).join('\n ')); } log(bad ? '有 ' + bad + ' 項不過' : '全部過'); await Promise.race([br.close().catch(() => { }), sleep(4000)]); if (tmp) try { fs.unlinkSync(tmp); } catch (e) { /* */ } process.exit(bad ? 1 : 0);
}
