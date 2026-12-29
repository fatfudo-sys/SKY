#!/usr/bin/env node
// 汴河水寨・冬衣：從渡口的小舢板走到貨船邊的箱子、再走回渡口，一口氣，只用「手」——鍵盤事件（WASD、F、J、Q、E、R、1）與點按鈕。不改血、不瞬移進度、不直接叫規則。
//   node tools/play-shuizhai.mjs [--file built.html] [--p 20,30,44.5] [--path sneak,fight] [--q low,high] [--dif 0] [--shots 目錄] [--patience 8] [--v 1]
// 每一步看得到的東西：任務列指哪裡、地上的預警圈與扇形、冒泡的缺口、亮起來的鐵鍊。反應慢 .35 秒。倒下就按「再站起來」。
//   sneak 繞開扇形、走蘆葦、背後打暈；被發現了才打。 fight 一組一組打過去。 exit 1 = 走不完。
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { pageSide } from './test-modi.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = {}; for (let v = process.argv.slice(2), i = 0; i < v.length; i += 2) A[v[i].replace(/^--/, '')] = v[i + 1];

export function bot() {
  const T = window.MODIT, P = S.player, PL = XX.player, MD = XX.modi, N = MD.path, FI = MD.fires, W = XX.wangu, B0 = XX.szBoss, SZ = XX.shuizhai, C = XX.combat, ES = XX.enemySys, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, atan2 = Math.atan2, DT = 1 / 60, r1 = v => +(+v).toFixed(1); T.dun = 'shuizhai'; T.door = 'dock';
  const B = window.BOT = { t: 0, log: [], deaths: 0, low: 1, pills: 0, path: 'fight', stat: { aggro: 0, lines: [] }, maxFoes: 0, first30: null, stuck: 0, stuckAt: [] }; const seen = []; let held = new Set();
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
  const evade = () => { const M = marks(); if (!M.length) return false; const bad = (x, z, m) => M.reduce((n, s) => n + (inside(s, x, z, m) ? 1 : 0), 0); if (!bad(P.x, P.z, .45)) return false; let b = null, bv = 1e9; for (let i = 0; i < 16; i++) for (const r of [1.6, 3.2, 5, 7]) { const a = i / 16 * 6.283, x = P.x + sin(a) * r, z = P.z + cos(a) * r; if (!N.line(P.x, P.z, x, z)) continue; const v = bad(x, z, .6) * 100 + r; if (v < bv) { bv = v; b = [x, z]; } } if (!b) return false; steer(b[0], b[1]); return true; };
  const attack = e => { const d = hyp(e.x - P.x, e.z - P.z), R = (e.r || .5) + 1.3; if (d > R) way(e.x, e.z, R - .2); else down('KeyW', false); if (d < R + 1.3) { P.yaw = atan2(e.x - P.x, e.z - P.z); S.cam.yaw = P.yaw; jt++; if (B.t - castT > 2.2) { castT = B.t; tap(['KeyQ', 'KeyE', 'KeyR'][(jt >> 2) % 3]); } else tap('KeyJ'); } };
  const fight = list => {
    const run = MD.run; let e = run.bossOn && run.bossOn.alive ? run.bossOn : list[0];
    if (e && e.type === 'sz_er') { if (e.dive) { if (e.dive.st !== 'down') way(e.dive.x, e.dive.z, 1.6); else down('KeyW', false); return; } }
    if (e && e.type === 'sz_jiao') return jiao(e);
    if (evade()) return;
    if (e && e.type === 'sz_tou' && !(e.stuckT > 0)) { const adds = list.find(q => q !== e && hyp(q.x - P.x, q.z - P.z) < 3.4); if (adds) e = adds; }
    if (e) attack(e);
  };
  const jiao = e => {
    const J = e.J; if (!J) { down('KeyW', false); return; } const posts = SZ.posts[2], tail = B0.tailFoe(), Wv = J.wave, fl = B0.floating();
    if (J.post != null && J.lie > .5 && !(J.bound > 0)) { const p = L(posts[J.post].x, posts[J.post].z); if (press('sz_post')) return; if (!W.busy()) way(p[0], p[1], 2); else down('KeyW', false); return; }
    if (W.busy()) { down('KeyW', false); return; }
    if (Wv) { let b = null, bd = 1e9; for (const q of posts) { const w = L(q.x, q.z - 1.7), d = hyp(w[0] - P.x, w[1] - P.z); if (d < bd) { bd = d; b = w; } } way(b[0], b[1], .5); return; }
    if (evade()) return; if (tail) return attack(tail);
    if (fl) { if (press('sz_bale')) return; const w = L(fl.x, 51.4); way(w[0], w[1], 1.2); return; }
    if (J.lie > .5 || J.bound > 0) { const hx = e.x + sin(e.yaw) * .9, hz = e.z + cos(e.yaw) * .9, d = hyp(hx - P.x, hz - P.z); if (d > 1.7) way(hx, hz, 1.6); else down('KeyW', false); if (d < 3.2) { P.yaw = S.cam.yaw = atan2(hx - P.x, hz - P.z); if (B.t - castT > 2.2) { castT = B.t; tap('KeyE'); } else tap('KeyJ'); } return; }
    const w = L(3, 42); way(w[0], w[1], 1); if (hyp(e.x - P.x, e.z - P.z) < 4.5) { P.yaw = atan2(e.x - P.x, e.z - P.z); tap('KeyJ'); }
  };
  // ---- 悄悄走：一公尺一格的代價圖，扇形裡很貴，蘆葦裡不算 ----
  const RAD = 60, SIZE = RAD * 2 + 1; let free = null, freeKey = '';
  const freeGrid = () => { const k = MD.run.F.f + ':' + MD.run.F.doors.map(d => MD.doorOpen(d.id) ? 1 : 0).join(''); if (k === freeKey) return free; freeKey = k; free = new Uint8Array(SIZE * SIZE); const s = MD.live; for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) free[j * SIZE + i] = N.free(s.x + i - RAD, s.z + j - RAD) ? 1 : 0; return free; };
  const guards = () => XX.enemies.filter(e => e.alive && e.md && e.szg && !e.aggro);
  const costAt = (x, z, G) => { let c = 0; const reed = SZ.rule.inReeds(x, z); let k = -1; for (const e of G) { const dx = x - e.x, dz = z - e.z, d = hyp(dx, dz); if (d < 1.6) c += 60; if (reed || d > 12.5) continue; if (e.szg.mode === 'doze') { if (d < 3.8 && Math.abs(atan2(sin(atan2(dx, dz) - e.yaw), cos(atan2(dx, dz) - e.yaw))) < 1.0) c += 60; continue; } if (k < 0) k = FI.at(x, z) > .22 ? 1 : .55; const r = (e.type === 'sz_watch' ? 11 : 9) * k + .8; if (d < r && Math.abs(atan2(sin(atan2(dx, dz) - e.yaw), cos(atan2(dx, dz) - e.yaw))) < .95) c += 40; } return c; };
  // 回傳 { next: 下一個要走的點, cost: 路上最貴的那一段 }
  const plan = (tx, tz) => {
    const s = MD.live, F = freeGrid(), G = guards(), idx = (i, j) => j * SIZE + i, cl = v => Math.max(0, Math.min(SIZE - 1, Math.round(v)));
    const near = (i, j) => { if (F[idx(i, j)]) return [i, j]; for (let r = 1; r < 5; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const x = cl(i + a), y = cl(j + b); if (F[idx(x, y)]) return [x, y]; } return [i, j]; };
    const a = near(cl(P.x - s.x + RAD), cl(P.z - s.z + RAD)), b = near(cl(tx - s.x + RAD), cl(tz - s.z + RAD)), dist = new Float64Array(SIZE * SIZE).fill(1e12), from = new Int32Array(SIZE * SIZE).fill(-1), cost = new Float32Array(SIZE * SIZE).fill(-1);
    const heap = [], push = (d, n) => { heap.push([d, n]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= d) break; heap[i] = heap[p]; i = p; } heap[i] = [d, n]; }, pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[i] = heap[c]; i = c; } heap[i] = last; } return top; };
    const start = idx(b[0], b[1]), goal = idx(a[0], a[1]); dist[start] = 0; push(0, start);      // 從終點往回找
    while (heap.length) { const [d, n] = pop(); if (d > dist[n]) continue; if (n === goal) break; const i = n % SIZE, j = n / SIZE | 0; for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { if (!di && !dj) continue; const x = i + di, y = j + dj; if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue; const m = idx(x, y); if (!F[m] || di && dj && (!F[idx(i, y)] || !F[idx(x, j)])) continue; if (cost[m] < 0) cost[m] = costAt(s.x + x - RAD, s.z + y - RAD, G); const nd = d + (di && dj ? 1.414 : 1) * (1 + cost[m]); if (nd < dist[m]) { dist[m] = nd; from[m] = n; push(nd, m); } } }
    if (from[goal] < 0 && goal !== start) return { next: [tx, tz], cost: 999 };
    let n = goal, worst = 0, steps = 0, next = null; while (n !== start && from[n] >= 0 && steps < 200) { n = from[n]; steps++; if (cost[n] > worst && steps < 16) worst = cost[n]; if (steps === 2) next = [s.x + n % SIZE - RAD, s.z + (n / SIZE | 0) - RAD]; }
    return { next: next || [tx, tz], cost: worst, here: costAt(P.x, P.z, G) };
  };
  let waitT = null;
  const sneakTo = (tx, tz, r) => {
    if (hyp(tx - P.x, tz - P.z) < (r || 1.2)) { down('KeyW', false); return; }
    const p = plan(tx, tz);
    // 前面有人盯著：先等他轉開（幾秒），再繞到背後讓他睡一覺；還是不行就硬走過去（打起來就打）
    if (p.cost < 30) { waitT = null; return void steer(p.next[0], p.next[1]); }
    if (waitT == null) waitT = B.t; const w = B.t - waitT;
    if (w < 6 && p.here < 30) { down('KeyW', false); return; }
    if (w < 40) for (const e of guards().filter(e => hyp(e.x - P.x, e.z - P.z) < 24).sort((a, b) => hyp(a.x - P.x, a.z - P.z) - hyp(b.x - P.x, b.z - P.z))) { for (const d of [1.7, 1.2]) { const bx = e.x - sin(e.yaw) * d, bz = e.z - cos(e.yaw) * d; if (N.free(bx, bz)) { const q = plan(bx, bz); if (hyp(bx - P.x, bz - P.z) < .8) down('KeyW', false); else steer(q.next[0], q.next[1]); return; } } }
    steer(p.next[0], p.next[1]);
  };
  // ---- 這一刻做什麼 ----
  const goalNow = () => (SZ.goal && SZ.goal()) || null;
  let was = new Set();
  const think = () => {
    const run = MD.run; if (!run) return; if (PL.dead) { off(); return; }
    B.low = Math.min(B.low, PL.hp / PL.hpMax);
    let n = 0; const aggro = []; for (const e of XX.enemies) if (e.alive && e.md) { n++; if (e.aggro) { aggro.push(e); if (!was.has(e)) { was.add(e); B.stat.aggro++; } } } B.maxFoes = Math.max(B.maxFoes, n);
    if (PL.hp < PL.hpMax * .5 && B.t - pillT > 3) { const q = C.quickPillInfo(); pillT = B.t; if (q && q.cdLeft <= 0) { tap('Digit1'); B.pills++; } }
    const stage = run.won ? 'won' : run.bossOn ? run.bossOn.type : 'f' + run.F.f + ' ' + [...run.done].join(','); if (stage !== B.stage) { B.stage = stage; say(stage, { hp: Math.round(PL.hp / PL.hpMax * 100), 驚動: B.stat.aggro, 倒下: B.deaths, 鑼: (SZ.bag() || { gong: [] }).gong.length }); }
    const near = aggro.filter(e => hyp(e.x - P.x, e.z - P.z) < 24).sort((a, b) => hyp(a.x - P.x, a.z - P.z) - hyp(b.x - P.x, b.z - P.z));
    if (run.bossOn && run.bossOn.alive && run.bossOn.type === 'sz_jiao') return fight([run.bossOn]);
    if (run.bossOn && run.bossOn.alive && run.bossOn.type === 'sz_er' && run.bossOn.dive) return fight(near);
    if (near.length && !(W && W.busy())) return fight(near);
    if (W && W.busy()) { down('KeyW', false); return; }
    if (run.won && !run.keep.said) { down('KeyW', false); return; }
    if (PL.hp < PL.hpMax * .5 && !run.bossOn) { if (!B.sit) { down('KeyW', false); B.sit = B.t; say('打坐', Math.round(PL.hp / PL.hpMax * 100)); tap('KeyZ'); return; } if (PL.hp < PL.hpMax * .9 && B.t - B.sit < 40) return; B.sit = 0; } else B.sit = 0;
    if (run.won && XX.fuben.pending()) { if (!XX.fuben.chestOn(run)) { down('KeyW', false); return; } const c = run.F.chest, w = L(c.x, c.z); if (press('fb_chest')) return; return void way(w[0], w[1], 1.4); }
    if (run.won) { const w = L(run.F.exit.x, run.F.exit.z); if (press('md_up')) return; return void way(w[0], w[1], 1.4); }
    if (B.path === 'sneak') {
      const l = label(); if (l[0] === 'sz_ko') { press('sz_ko'); return; }
    } else {      // 打過去：這一層還沒清的那一組，走到牠那一廳
      const G = run.G.find(g => g.st !== 'done' && g.def.id !== 'jiao' && (!g.def.after || run.done.has(g.def.after)));
      if (G) { const h = run.F.halls[G.def.hall], e = G.foes.find(q => q.alive), w = L(h.x, h.z - Math.min(5, h.r - 2)); if (e) { if (hyp(e.x - P.x, e.z - P.z) < 30) return void attack(e); } const g = goalNow(); const blocked = !(N.dist(P.x, P.z, w[0], w[1]) < 1e8); if (!blocked) return void way(e ? e.x : w[0], e ? e.z : w[1], 1.2); void g; }
    }
    const q = goalNow();
    if (run.F.f === 1 && MD.doorOpen('gate1')) { const d = run.F.down, w = L(d.x, d.z); if (press('md_down')) return; return void (B.path === 'sneak' ? sneakTo(w[0], w[1], .8) : way(w[0], w[1], .8)); }
    if (!q || q.x == null) { down('KeyW', false); return; }
    const w = L(q.x, q.z), pre = q.hand === 'winch' ? 'sz_winch' : q.hand === 'bow' ? 'sz_bow' : q.hand === 'crew' ? 'sz_crew' : '';
    if (pre && press(pre)) return;
    if (run.F.f === 2 && press('sz_crew')) return;
    const reach = pre ? 1.3 : 1;
    if (B.path === 'sneak') sneakTo(w[0], w[1], reach); else way(w[0], w[1], reach);
    if (pre === 'sz_bow' && hyp(w[0] - P.x, w[1] - P.z) < 3) press(pre);
  };
  let sx = 0, sz = 0, st = 0, side = 0;
  B.click = re => { const e = [...document.querySelectorAll('.xh-btn,button')].find(b => b.getBoundingClientRect().width > 0 && !b.disabled && !b.classList.contains('dis') && new RegExp(re).test(b.textContent)); if (e) { e.click(); return e.textContent.trim().slice(0, 40); } return ''; }; B.label = label; B.off = off; B.tap = tap; B.steer = steer; B.down = down;
  B.go = async sec => { const n = Math.round(sec / DT); for (let i = 0; i < n; i++) { if (i % 6 === 0) { think(); if (MD.run && !PL.dead) { if (held.has('KeyW') && hyp(P.x - sx, P.z - sz) < .2) { st += .1; if (st > 1.6) { st = 0; B.stuck++; B.stuckAt = B.stuckAt.concat([[r1(P.x - MD.live.x), r1(P.z - MD.live.z), B.stage]]).slice(-6); side = 30; } } else st = 0; sx = P.x; sz = P.z; } } if (side > 0) { side--; down('KeyA', true); } else down('KeyA', false); XX.debug.step(1, DT); B.t += DT; if (i % 45 === 0) await new Promise(r => setTimeout(r, 1)); if (document.querySelector('#xhTalk.on')) break; if (PL.dead) break; } return B.now(); };
  B.now = () => ({ t: r1(B.t), dead: PL.dead, f: MD.run && MD.run.F.f, won: !!(MD.run && MD.run.won), st: B.stage, hp: r1(PL.hp / PL.hpMax * 100), talk: !!document.querySelector('#xhTalk.on'), at: MD.run ? [r1(P.x - MD.live.x), r1(P.z - MD.live.z)] : [r1(P.x), r1(P.z)], g: MD.run && ((SZ.goal && SZ.goal()) || {}).text, l: label()[0], n: XX.enemies.filter(e => e.alive && e.md).length });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { chromium } = createRequire(import.meta.url)('playwright'), sleep = ms => new Promise(r => setTimeout(r, ms)), PT = +(A.patience || process.env.LOOK_PATIENCE || 1), t0 = Date.now(), log = s => console.log(`[play ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`), errs = []; let file = A.file ? path.resolve(A.file) : null, tmp = null, bad = 0;
  if (!file) { tmp = file = path.join(os.tmpdir(), `sky-playsz-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); } if (A.shots) fs.mkdirSync(A.shots, { recursive: true });
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  try {
    for (const way of (A.path || 'sneak,fight').split(',')) for (const p of (A.p || '20,30,44.5').split(',').map(Number)) for (const q of (A.q || 'low').split(',')) {
      const tag = way + '-P' + p + '-' + q, ctx = await br.newContext({ viewport: A.shots ? { width: 1280, height: 720 } : { width: 960, height: 540 } }), page = await ctx.newPage(); page.setDefaultTimeout(0); page.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 500)));
      const ev = (f, a) => page.evaluate(f, a), until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await ev(f).catch(() => false)) return; if (Date.now() - t > ms * PT) throw new Error('等不到 ' + m); await sleep(300); } };
      await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') }); await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 }); await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 180000, '開機');
      await ev(() => { const b = document.querySelector('[data-a=new]'); b && b.click(); }); await sleep(600); await ev(() => { const b = document.querySelector('[data-a=skip]'); b && b.click(); }); await until(() => { try { if (XX.creator && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 120000, '開始');
      await ev(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, '迴圈'); await ev(q => { __PERF.armClock(); window.autoQuality = function () { }; XX.setAuto('off'); XX.setQuality(q); XX.enemySys.tune.spawner = false; XX.enemySys.clear(); if (XX.intrude) XX.intrude.on = false; }, q); await ev(pageSide); if (!await ev(() => MODIT.ready())) throw new Error('建築沒有好'); await ev(bot); await ev(w => { BOT.path = w; }, way);
      const got = await ev(p => { let b = null, d = 1e9; const go = q => q[0] ? XX.debug.setRealm('i', q[1], q[2]) : XX.debug.setLevel(q[1]); for (const q of [...Array.from({ length: 50 }, (_, i) => [0, i + 1]), ...[6, 7, 8, 9, 10].flatMap(r => Array.from({ length: 10 }, (_, i) => [1, r, 1 + i * 6]))]) { let ok = false; try { ok = go(q); } catch (e) { ok = false; } if (ok === false) continue; const v = Math.abs(XX.realm.P() - p); if (v < d) { d = v; b = q; } } go(b); XX.player.hp = XX.player.hpMax; const G = XX.gearGen, TL = XX.townLife, worth = () => { const D = XX.combat.derived(); return (XX.player.hpMax * (1 + ((+D.pdef || 0) + (+D.mdef || 0)) / 200)) * Math.max(1, (+D.patk || 0) + (+D.matk || 0) + (+D.atk || 0)); }; let n = 0; for (let i = 0; i < 30; i++) try { const g = G.dropFor('elite', { lv: XX.player.lv | 0, zone: null, realm: XX.player.tier | 0, force: true }), it = g && TL.giveGear(g), sl = it && TL.gearSlotOf(TL.items[it]); if (!sl) continue; const o = TL.state && TL.state.gear && TL.state.gear[sl], w0 = worth(); TL.equip(sl, it); XX.combat.recalc(); if (worth() < w0 && o) { TL.equip(sl, o.id); XX.combat.recalc(); } else n++; } catch (e) { } XX.combat.addStones(30000); XX.combat.recalc(); XX.player.hp = XX.player.hpMax; return { P: XX.realm.P(), gear: n, hp: XX.player.hpMax }; }, p);
      let worst = [0, 0];
      const measure = async () => { const c = await ev(() => { __PERF.countFrames(2); return __PERF.countFrames(3, null, true).perFrame.sort((a, b) => a[1] - b[1])[1]; }); worst = [Math.max(worst[0], c[0]), Math.max(worst[1], c[1])]; };
      const shot = async n => { if (!A.shots) return; await ev(() => { for (let i = 0; i < 60; i++) { XX.qzKit.stream(S.cam.pos, 60); if (!XX.qzKit.pending) break; } for (let i = 0; i < 3; i++) __PERF.frame(33); }); await sleep(200); await page.screenshot({ path: path.join(A.shots, tag + '-' + n + '.jpg'), type: 'jpeg', quality: 84 }); };
      // 渡口：傳送陣旁自己走到船邊
      const ok = await ev(async () => { const D = XX.modi.duns.shuizhai.doors.dock, s = XX.qingming.spot('qz_east_sea'); XX.teleport(s.x, s.z, Math.PI); XX.debug.step(60, 1 / 60); for (const e of XX.enemySys.list.slice()) XX.enemySys.remove(e); for (let i = 0; i < 2400; i++) { if (BOT.label()[0] === 'fb_shuizhai') break; BOT.steer(D.x, D.z); XX.debug.step(1, 1 / 60); if (i % 60 === 0) await new Promise(r => setTimeout(r, 1)); } BOT.off(); XX.debug.step(20, 1 / 60); const l = BOT.label(); BOT.tap('KeyF'); XX.debug.step(5, 1 / 60); return l; });
      log(tag + ' ' + JSON.stringify(got) + ' 船邊 ' + JSON.stringify(ok)); await sleep(200); const c = await ev(d => BOT.click(['尋常', '凶險', '絕境'][d]), +(A.dif || 0)); log('按了 ' + c);
      const wait = f => ev(async f => { for (let i = 0; i < 9000; i++) { XX.debug.step(1, 1 / 60); const T = XX.modi.run; if ((f ? T && T.F.f === f : !T) && !XX.move.locks.modi && !XX.modi.busy() === !f) return true; if (i % 20 === 0) await new Promise(r => setTimeout(r, 1)); } return false; }, f);
      if (!await ev(async () => { for (let i = 0; i < 9000; i++) { XX.debug.step(1, 1 / 60); if (XX.modi.run && !XX.move.locks.modi) return true; if (i % 20 === 0) await new Promise(r => setTimeout(r, 1)); } return false; })) throw new Error('進不去'); await shot('01進去');
      // 進去不動 30 秒
      const idle = await ev(async () => { const h = XX.player.hp; let a = 0; for (let i = 0; i < 1800; i++) { XX.debug.step(1, 1 / 60); for (const e of XX.enemies) if (e.alive && e.md && e.aggro) a = 1; if (i % 60 === 0) await new Promise(r => setTimeout(r, 1)); } return { 掉血: Math.round(h - XX.player.hp), 驚動: a }; }); log(tag + ' 進去站三十秒 ' + JSON.stringify(idle));
      let n = null, stS = '', stT = 0, f = 1, won = 0, chest = 0, out = 0, shots = 1, i = 0; const LIM = 60 * 45;
      for (; i < 2000; i++) {
        n = await ev(() => BOT.go(5)); if (A.v) log(JSON.stringify(n));
        if (n.st !== stS) { stS = n.st; stT = n.t; await measure(); await shot(String(++shots).padStart(2, '0') + String(n.st).replace(/[ ,]/g, '_')); } else if (i % 4 === 1) await measure();
        if (n.t - stT > +(A.stall || 420)) { bad++; log('同一段停太久 ' + JSON.stringify(n) + ' ' + JSON.stringify(await ev(() => { const M = XX.modi, o = M.live || { x: 0, z: 0 }; return { foes: XX.enemies.filter(e => e.alive).map(e => [e.type, +(e.x - o.x).toFixed(1), +(e.z - o.z).toFixed(1), Math.round(e.hp / e.hpMax * 100), e.state, !!e.aggro, e.szg && e.szg.mode]), doors: M.run.F.doors.map(d => d.id + (M.doorOpen(d.id) ? 1 : 0)), bag: XX.shuizhai.bag(), groups: M.run.G.map(g => g.def.id + ':' + g.st), stuck: BOT.stuckAt }; }))); await shot('99停'); break; }
        if (n.dead) { await ev(() => { BOT.deaths++; BOT.off(); XX.debug.step(120, 1 / 60); __PERF.frame(33); }); await sleep(600); const b = await ev(() => { const b = BOT.click('回到|再站起來'); if (!b) XX.combat.respawn(); XX.debug.step(60, 1 / 60); return b; }); log('倒下 ' + JSON.stringify(n) + ' 按了「' + b + '」'); if (await ev(() => BOT.deaths) > 8) { bad++; log('倒下八次，走不完'); break; } continue; }
        if (n.won && !won) { won = n.t; await shot('90打完'); }
        if (n.talk) { const c = await ev(() => { const L = [...document.querySelectorAll('#xhTalk .tk-ch .xh-btn')].map(b => b.textContent.trim()); BOT.off(); return { c: L, t: (document.querySelector('#xhTalk .tk-tx') || {}).textContent }; }); if (/箱|挑|只能帶走/.test(c.t || '')) { chest++; await shot('91箱'); } const k = await ev(() => { const L = [...document.querySelectorAll('#xhTalk .tk-ch .xh-btn')]; const b = L.find(b => /上岸|回去|渡口/.test(b.textContent)) || L[0]; if (b) b.click(); else XX.ui.talkClose(); XX.debug.step(10, 1 / 60); return b ? b.textContent.trim().slice(0, 30) : ''; }); log('對話 ' + (c.t || '').slice(0, 40) + ' → ' + k); }
        if (!n.f) { if (await wait(0) && won) out = 1; break; }
        if (n.f !== f) f = n.f;
        if (n.t > LIM) { bad++; log('四十五分鐘還走不完 ' + JSON.stringify(n)); break; }
      }
      const R = await ev(() => ({ log: BOT.log, deaths: BOT.deaths, low: Math.round(BOT.low * 100), pills: BOT.pills, aggro: BOT.stat.aggro, maxFoes: BOT.maxFoes, stuck: BOT.stuck, t: Math.round(BOT.t), pend: XX.fuben.pending(), n: XX.fuben.count('shuizhai'), run: !!XX.modi.run }));
      const good = won && chest && out && R.n === 1 && !R.pend; if (!good) bad++;
      log((good ? '過   ' : '不過 ') + tag + ' 打完 ' + Math.round(won) + 's 箱 ' + chest + ' 出來 ' + out + ' 倒下 ' + R.deaths + ' 驚動 ' + R.aggro + ' 最多同時 ' + R.maxFoes + ' 最低血 ' + R.low + '% 藥 ' + R.pills + ' 卡住 ' + R.stuck + ' draws ' + worst[0] + ' tris ' + Math.round(worst[1] / 1000) + 'k');
      for (const l of R.log) log('  ' + JSON.stringify(l));
      errs.push(...await ev(() => (window.XX_loadErrors || []).map(e => e.file + ': ' + e.error).concat(XX.errors.slice(0, 20).map(e => e.label + ': ' + String(e.error && e.error.stack || e.error).slice(0, 400))))); await ctx.close();
    }
  } catch (e) { bad++; console.error(String(e.stack || e).slice(0, 1500)); }
  if (errs.length) { bad++; console.log('頁面錯誤：\n ' + [...new Set(errs)].slice(0, 14).join('\n ')); } log(bad ? '有 ' + bad + ' 項不過' : '全部過'); await Promise.race([br.close().catch(() => { }), sleep(4000)]); if (tmp) try { fs.unlinkSync(tmp); } catch (e) { /* */ } process.exit(bad ? 1 : 0);
}
