#!/usr/bin/env node
// 鏡頭測試：在每個地方取幾百個「真的走得到」的位置 × 方向 × 俯仰 × 遠近，數鏡頭出錯的次數（不畫圖，只跑邏輯）。
//
//   node tools/test-cam.mjs [--file built.html] [--out result.json] [--areas qz_city,town] [--n 60] [--quality high|low]
//                           [--shots DIR --worst 12] [--at worst.json] [--walk 20]
//   node tools/test-cam.mjs --roam 120 [--seed 5] [--fly 1]      像手把玩家亂跑（tools/test-roam-page.js 記帳），穿牆、誤救、死亡時結束碼 1
//
// 判定用這裡自己寫的射線（逐面 Möller–Trumbore），不靠遊戲裡 SOL.sweep 的答案，所以修改前後都能用同一把尺量：
//   wall    鏡頭與主角頭部之間隔著牆（頭部四周 5 條視線至少 4 條被擋；柱子、燈籠不算）
//   inside  wall 而且鏡頭四面八方大多是近處的面（在屋裡、岩體裡）
//   blind   畫面 25 條視線有 20 條在 1.2 m 內就撞到東西（甚麼都看不到）
//   under   鏡頭在地面以下
//   rock    鏡頭在大石、粗樹幹或長出來的岩壁裡
//   nearcut 近裁切面的四角切進面裡
//   close   離頭部不到 1 m
//   jump    360 度轉一圈（2 秒）時，相鄰兩幀的跳動超過「轉動應有的位移 + 0.8 m」
// --walk 秒：主角照真的按鍵邏輯亂走亂轉（含閃避、跳躍），每一幀都量。--shots：把最糟的幾處畫出來；--at 用同一批位置再畫（前後對照）。
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), A = {};
for (let v = process.argv.slice(2), i = 0; i < v.length; i += 2) A[v[i].replace(/^--/, '')] = v[i + 1];
const sleep = ms => new Promise(r => setTimeout(r, ms)), PI = Math.PI;
// 種子：x, z（世界）或 spot（青州地點）；y 給浮空場地。從種子沿著走得到的格子擴散。
const AREAS = {
  hall: { n: '雲夢宗大殿', seeds: [[0, -14], [0, 26], [30, -20], [-30, 0]], r: 60 }, sect: { n: '雲夢宗各處', seeds: [[106, 10], [-37, -3], [31, -31], [-82, 24], [60, 60]], r: 40 },
  homeTian: { n: '攬月雲庭門外', seeds: [[88, 53], [87, 60], [90, 46]], r: 24 }, homeDi: { n: '杏雲山院門外', seeds: [[-117.5, 80], [-104, 75.2], [-90, 78]], r: 24 }, tianti: { n: '登仙階', seeds: [[-66, -158], [-19, -113], [0, -58]], r: 45 }, town: { n: '青溪鎮', seeds: [[0, -226], [13, -256], [22, -262], [-20, -250]], r: 60 },
  qz_city: { n: '青州城', spot: 'qz_city', off: [[0, 0], [40, 0], [-40, 20], [90, 20], [0, 60], [0, -60]], r: 75 }, qz_market: { n: '青溪坊市', spot: 'qz_market', off: [[0, 0], [0, 30], [0, -30]], r: 45 },
  qz_ziyun: { n: '紫雲主脈', spot: 'qz_ziyun', r: 40 }, qz_ziyun_foot: { n: '紫雲外麓', spot: 'qz_ziyun_foot', r: 45 },
  qz_grotto_bixia: { n: '碧霞洞', spot: 'qz_grotto_bixia', cave: 1 }, qz_bone_cave: { n: '白骨洞', spot: 'qz_bone_cave', cave: 1 }, qz_mine: { n: '黑風礦場', spot: 'qz_mine', r: 50, mine: 1 }, qz_grotto_sword: { n: '劍廬洞府', spot: 'qz_grotto_sword', r: 32 },
  qz_forest: { n: '巨木森林', spot: 'qz_forest', r: 45 }, qz_danxia: { n: '丹霞谷', spot: 'qz_danxia', r: 34 }, qz_qinglan: { n: '青嵐宗', spot: 'qz_qinglan', r: 36 }, qz_lake: { n: '鏡湖', spot: 'qz_lake', r: 40 }, qz_east_sea: { n: '汴河渡口', spot: 'qz_east_sea', r: 36 }, qz_blood_altar: { n: '血祭壇', spot: 'qz_blood_altar', r: 32 }, qz_arena_island: { n: '試劍台', spot: 'qz_arena_island', r: 30 },
  tower: { n: '修練塔內', seeds: [[420, -9, 150]], r: 19 }, realm_wood: { n: '秘境・藥圃', realm: 'mu' }, realm_earth: { n: '秘境・玉髓窟', realm: 'shi' }
};
let file = A.file ? path.resolve(A.file) : null, tmp = null;
if (!file) { tmp = file = path.join(os.tmpdir(), `sky-cam-${process.pid}.html`); execFileSync(process.execPath, [path.join(ROOT, 'build.mjs'), file, '--quiet'], { stdio: 'inherit' }); }
// 與 look.mjs 共用的名額：這台機器同時最多 2 個瀏覽器
const SL = path.join(os.tmpdir(), 'sky-look-slots'); fs.mkdirSync(SL, { recursive: true }); let slot = null; const alive = p => { try { process.kill(p, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
while (!slot) { for (let i = 0; i < +(process.env.LOOK_SLOTS || 2) && !slot; i++) { const f = path.join(SL, 's' + i); try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); slot = f; } catch (e) { try { const p = +fs.readFileSync(f, 'utf8'); if (p && !alive(p)) fs.unlinkSync(f); } catch (e2) { /* */ } } } if (!slot) await sleep(900); }
const free = () => { try { if (slot) fs.unlinkSync(slot); if (tmp) fs.unlinkSync(tmp); } catch (e) { /* */ } slot = tmp = null; }; process.on('exit', free); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { free(); process.exit(1); });

function inPage() {
  const T = window.CT = {}, P = S.player, cam = S.cam, SETS = XX.solid._.SETS, TICKS = XX.lateTick.filter(f => /playerCam|cliffCam/.test(f.name)), PI = Math.PI;
  T.run = dt => { XX.time += dt; for (const f of TICKS) f(dt, dt); };
  // ---- 射線：回傳最近的 t（單位向量 × 距離），沒有就是 max；順便數穿過幾面 ----
  T.cross = 0;
  T.ray = (x, y, z, dx, dy, dz, max) => {
    let best = max; T.cross = 0;
    for (const s of SETS) {
      if (Math.max(x, x + dx * max) < s.x0 || Math.min(x, x + dx * max) > s.x1 || Math.max(z, z + dz * max) < s.z0 || Math.min(z, z + dz * max) > s.z1) continue;
      let i = Math.floor((x - s.x0) / 2), j = Math.floor((z - s.z0) / 2); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, F = s.T; let ti = dx ? ((i + (dx > 0)) * 2 + s.x0 - x) / dx : 1e9, tj = dz ? ((j + (dz > 0)) * 2 + s.z0 - z) / dz : 1e9; const di = dx ? 2 / Math.abs(dx) : 1e9, dj = dz ? 2 / Math.abs(dz) : 1e9;
      for (let t0 = 0; t0 <= max;) {
        const t1 = Math.min(ti, tj, max);
        if (i >= 0 && j >= 0 && i < s.nx && j < s.nz) { const k = j * s.nx + i;
          for (let q = s.st[k]; q < s.st[k + 1]; q++) { const o = s.li[q] * 9, ax = F[o], ay = F[o + 1], az = F[o + 2], ux = F[o + 3] - ax, uy = F[o + 4] - ay, uz = F[o + 5] - az, vx = F[o + 6] - ax, vy = F[o + 7] - ay, vz = F[o + 8] - az;
            const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, d = ux * px + uy * py + uz * pz; if (Math.abs(d) < 1e-9) continue; const f = 1 / d, tx = x - ax, ty = y - ay, tz = z - az, u = (tx * px + ty * py + tz * pz) * f; if (u < 0 || u > 1) continue;
            const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, v = (dx * qx + dy * qy + dz * qz) * f; if (v < 0 || u + v > 1) continue; const t = (vx * qx + vy * qy + vz * qz) * f; if (t < t0 - 1e-6 || t > t1 + 1e-6 || t < 1e-4 || t > max) continue; T.cross++; if (t < best) best = t; } }
        if (t1 >= max) break; if (ti < tj) { t0 = ti; ti += di; i += si; } else { t0 = tj; tj += dj; j += sj; }
      }
    }
    return best;
  };
  T.terr = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], n = Math.ceil(Math.hypot(dx, dy, dz) / .15); for (let i = 1; i < n; i++) { const t = i / n; if (a[1] + dy * t < hAt(a[0] + dx * t, a[2] + dz * t) - .03) return true; } return false; };
  const seg = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz); if (l < 1e-3) return false; return T.ray(a[0], a[1], a[2], dx / l, dy / l, dz / l, l - .02) < l - .021; };
  const S26 = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if (i || j || k) { const l = Math.hypot(i, j, k); S26.push([i / l, j / l, k / l]); }
  T.C = { wall: 0, inside: 0, blind: 0, under: 0, rock: 0, nearcut: 0, close: 0 };
  // 一個鏡頭位置的體檢
  T.check = () => {
    const c = cam.pos, L = XX.cam.state.look, h = [P.x, P.y + (P.fly ? 1.12 : 1.42), P.z], o = {}; let dx = L[0] - c[0], dy = L[1] - c[1], dz = L[2] - c[2], l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    let rx = -dz, rz = dx; l = Math.hypot(rx, rz) || 1; rx /= l; rz /= l; const ux = -rz * dy, uy = rz * dx - rx * dz, uz = rx * dy, d = Math.hypot(c[0] - h[0], c[1] - h[1], c[2] - h[2]); o.d = d;
    const hr = T.R || (T.R = [0, 0]); hr[0] = -(h[2] - c[2]) / (d || 1); hr[1] = (h[0] - c[0]) / (d || 1); const hl = Math.hypot(hr[0], hr[1]) || 1, sx = hr[0] / hl * .45, sz = hr[1] / hl * .45;
    if (seg(c, h) || T.terr(c, h)) { let n = 1; for (const p of [[h[0] + sx, h[1], h[2] + sz], [h[0] - sx, h[1], h[2] - sz], [h[0], h[1] + .35, h[2]], [h[0], h[1] - .5, h[2]]]) if (seg(c, p) || T.terr(c, p)) n++; if (n >= 4) o.wall = 1; }
    if (o.wall) { let n = 0; for (const q of S26) if (T.ray(c[0], c[1], c[2], q[0], q[1], q[2], 6) < 6 || (q[1] < 0 && c[1] + q[1] * 6 < hAt(c[0] + q[0] * 6, c[2] + q[2] * 6))) n++; if (n >= 20) o.inside = 1; }
    const f = Math.tan(XX.cam.state.fov * PI / 360), asp = 16 / 9; let n = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const a = f * asp * i / 2.4, b = f * j / 2.4, x = dx + rx * a + ux * b, y = dy + uy * b, z = dz + rz * a + uz * b, k = Math.hypot(x, y, z); if (T.ray(c[0], c[1], c[2], x / k, y / k, z / k, 1.2) < 1.2) n++; } if (n >= 20) o.blind = 1;
    if (c[1] < hAt(c[0], c[2]) + .02) o.under = 1;
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const q = [c[0] + (dx + rx * a * f * asp + ux * b * f) * .08, c[1] + (dy + uy * b * f) * .08, c[2] + (dz + rz * a * f * asp + uz * b * f) * .08]; if (q[1] < hAt(q[0], q[2]) || seg(c, q)) { o.nearcut = 1; break; } }
    for (const r of rockList()) { const x = c[0] - r.x, z = c[2] - r.z; if (r.r < .7 || Math.abs(x) > r.r * 2 || Math.abs(z) > r.r * 2) continue; const g = rockGeom(r), cs = Math.cos(r.rot), sn = Math.sin(r.rot), a = (cs * x - sn * z) / (g.sx * .8), b = (sn * x + cs * z) / (g.sz * .8), e = (c[1] - r.y) / (g.sy * .62); if (a * a + b * b + e * e < 1) { o.rock = 1; break; } }
    if (!o.rock) for (const t of trees) { const x = c[0] - t.x, z = c[2] - t.z; if (Math.abs(x) > 2 || Math.abs(z) > 2 || t.type === 1 && Math.floor(t.seed || 0) === 4) continue; const R = (t.type === 0 ? .3 : t.type === 1 ? .15 : .24) * t.s; if (R > .3 && x * x + z * z < R * R && c[1] < t.y + 2.5 * t.s) { o.rock = 1; break; } }
    if (!o.rock && qName !== 'low' && XX.cliff && XX.cliff.air && XX.cliff.air(c[0], c[1], c[2]) < .02) o.rock = 1;
    if (d < 1) o.close = 1; return o;
  };
  // ---- 走得到的格子 ----
  T.flood = (seeds, R, cap) => {
    const out = [], seen = new Set(), q = []; for (const s of seeds) { XX.teleport(s[0], s[1], 0, s[2]); q.push([s[0], P.y, s[1], s[0], s[1]]); }
    while (q.length && out.length < cap) { const i = q.length > 400 && T.rnd() < .5 ? Math.floor(T.rnd() * q.length) : 0, e = q.splice(i, 1)[0], k = Math.round(e[0]) + '|' + Math.round(e[2]) + '|' + Math.round(e[1] / 2); if (seen.has(k)) continue; seen.add(k); out.push(e);
      for (let a = 0; a < 4; a++) { const X = e[0] + (a === 0 ? 1 : a === 1 ? -1 : 0), Z = e[2] + (a === 2 ? 1 : a === 3 ? -1 : 0); if (Math.hypot(X - e[3], Z - e[4]) > R) continue; let y = e[1], ok = true; for (let m = 1; m <= 4 && ok; m++) { const x = e[0] + (X - e[0]) * m / 4, z = e[2] + (Z - e[2]) * m / 4, g = XX.solid.heroGround(x, z, y); if (g > y + .5 || g < y - 1 || (hAt(x, z) > g - .02 && (g - y) * 4 > MOVE.slope * .9) || XX.solid.blocked(x, z, g, .28) || waterH(x, z) > g + 1) ok = false; y = g; } if (ok) q.push([X, y, Z, e[3], e[4]]); } }
    return out;
  };
  T.seed = s => { let a = s >>> 0; T.rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  T.put = (e, yaw, pit, dist) => { P.x = e[0]; P.y = e[1]; P.z = e[2]; P.vx = P.vz = P.vy = 0; P.air = P.fly = P.swim = false; P.dodge = 0; cam.yaw = yaw; cam.pitch = pit; cam.dist = dist; HIT.shake = 0; };
  T.settle = n => { for (let i = 0; i < n; i++) T.run(1 / 30); };
  T.area = async (id, a, N) => {
    let seeds = a.seeds; if (a.spot) { XX.qingming.go(a.spot); XX.debug.step(2, 1 / 30); const s = XX.qingming.spot(a.spot); seeds = (a.off || [[0, 0]]).map(o => [s.x + o[0], s.z + o[1], s.y + .3]); if (a.cave || a.mine) { const q = XX.qingming.spots[a.spot].caveRef; for (const c of XX.qingming.QM && XX.qingming.QM.QCAVES || []) { /* */ } if (q) { const w = XX.qingming.world(q.mx + q.dx * 4, q.mz + q.dz * 4); seeds.push([w[0] != null ? w[0] : w.x, w[1] != null ? w[1] : w.z]); } } }
    if (a.realm) { const s = CTREALM[a.realm]; seeds = [[s[0], s[2] - 8, s[1]]]; a.r = 26; }
    T.seed(7); XX.teleport(seeds[0][0], seeds[0][1], 0, seeds[0][2]); XX.debug.step(3, 1 / 30);
    let pts = T.flood(seeds, a.r || 40, 6000); const tot = pts.length; if (a.cave) { const deep = pts.filter(e => T.ray(e[0], e[1] + 1.4, e[2], 0, 1, 0, 9) < 9); if (deep.length > 40) pts = deep; } const cov = pts.filter(e => T.ray(e[0], e[1] + 1.5, e[2], 0, 1, 0, 8) < 8), pick = []; for (let i = 0; i < N; i++) { const L = i % 3 === 0 && cov.length ? cov : pts; pick.push(L[Math.floor(T.rnd() * L.length)]); }   // 三分之一在屋簷、門洞、屋內
    const C = { n: 0, wall: 0, inside: 0, blind: 0, under: 0, rock: 0, nearcut: 0, close: 0, dsum: 0, frames: 0, jump: 0, jmax: 0, us: 0 }, bad = [], jl = []; let ms = 0, mt = 0;
    for (const e of pick) { for (let y = 0; y < 8; y++) { const yaw = y * PI / 4 + T.rnd() * .7, pit = [-.75, -.16, .12][Math.floor(T.rnd() * 3)], dist = [3.2, 6.2, 11][Math.floor(T.rnd() * 3)]; T.put(e, yaw, pit, dist); XX.cam.snap(); const t0 = __PERF.realNow(); T.settle(36); ms += __PERF.realNow() - t0; mt += 36; const o = T.check(); C.n++; C.dsum += o.d; let w = 0; for (const k in T.C) if (o[k]) { C[k]++; w += { wall: 3, inside: 6, blind: 4, under: 5, rock: 3, nearcut: 2, close: 1 }[k]; } if (w) bad.push({ w, a: id, e: e.slice(0, 3).map(v => +v.toFixed(2)), yaw: +yaw.toFixed(3), pit, dist, o }); } }
    for (let i = 0; i < pick.length; i += 2) { const e = pick[i]; T.put(e, 0, -.16, 6.2); XX.cam.snap(); T.settle(30); let l = cam.pos.slice(), ld = XX.cam.state.dist; for (let f = 1; f <= 120; f++) { cam.yaw = f * PI / 60; T.run(1 / 60); const c = cam.pos, j = Math.hypot(c[0] - l[0], c[1] - l[1], c[2] - l[2]), ex = XX.cam.state.dist * PI / 60; C.frames++; if (j > ex + .8) { C.jump++; if (jl.length < 40) jl.push([e.slice(0, 3).map(v => +v.toFixed(2)), f, +j.toFixed(2), +ld.toFixed(2), +XX.cam.state.dist.toFixed(2)]); } ld = XX.cam.state.dist; C.jmax = Math.max(C.jmax, j); l = c.slice(); } }
    C.us = +(ms / mt * 1000).toFixed(1); C.cells = tot; C.covered = cov.length; C.dsum = +(C.dsum / C.n).toFixed(2); C.jmax = +C.jmax.toFixed(2); bad.sort((p, q) => q.w - p.w); return { C, bad: bad.slice(0, 40), seeds, jl };
  };
  // 真的跑：按鍵、轉向、閃避、跳躍，由引擎的 update 移動
  T.walk = (a, seeds, sec) => {
    T.seed(11); const C = { frames: 0, wall: 0, inside: 0, blind: 0, under: 0, rock: 0, nearcut: 0, close: 0, jump: 0, jmax: 0 }; XX.enemySys.cfg && (XX.enemySys.cfg.spawner = false); XX.debug.clearEnemies && XX.debug.clearEnemies();
    for (const s of seeds) { XX.teleport(s[0], s[1], 0, s[2]); cam.dist = 6.2; cam.pitch = -.16; XX.cam.snap(); let vy = 0, l = null; const n = sec * 30; for (let f = 0; f < n; f++) { if (f % 45 === 0) { vy = (T.rnd() - .5) * 4; S.keys.clear(); S.keys.add(T.rnd() < .8 ? 'KeyW' : 'KeyD'); if (T.rnd() < .7) S.keys.add('ShiftLeft'); if (T.rnd() < .25) S.act.dodge = true; if (T.rnd() < .2) S.act.jump = true; } cam.yaw += vy / 30; cam.pitch = Math.max(-.8, Math.min(.2, cam.pitch + (T.rnd() - .5) * .04)); XX.debug.step(1, 1 / 30); XX.player.hp = XX.player.hpMax; const o = T.check(); C.frames++; for (const k in T.C) if (o[k]) C[k]++; const c = cam.pos; if (l) { const j = Math.hypot(c[0] - l[0], c[1] - l[1], c[2] - l[2]), ex = Math.abs(vy) / 30 * o.d + Math.hypot(P.vx, P.vz) / 30; if (j > ex + 1) { C.jump++; if (T.wj && T.wj.length < 60) T.wj.push([[P.x, P.y, P.z].map(v => +v.toFixed(2)), f, +j.toFixed(2), +o.d.toFixed(2), +XX.cam.state.dist.toFixed(2), P.dodge > 0 ? 'D' : P.air ? 'A' : '', XX.cam.aim ? Object.values(XX.cam.aim).filter(v => typeof v === 'number').map(v => +v.toFixed(2)).join() : '']); } C.jmax = Math.max(C.jmax, j); } l = c.slice(); } }
    S.keys.clear(); C.jmax = +C.jmax.toFixed(2); return C;
  };
}
const { chromium } = require('playwright'), t0 = Date.now(), log = s => console.log(`[cam ${((Date.now() - t0) / 1000).toFixed(0)}s] ${s}`);
const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] }); const errs = []; let code = 0;
try {
  const page = await br.newPage({ viewport: { width: 960, height: 540 } }); page.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 500))); page.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::ERR|fonts/.test(m.text())) errs.push(m.text().slice(0, 500)); });
  await page.addInitScript({ path: path.join(ROOT, 'tools/perf-inject.js') }); await page.goto(pathToFileURL(file).href, { waitUntil: 'load', timeout: 0 });
  const until = async (f, ms, m) => { const t = Date.now(); for (;;) { if (await page.evaluate(f)) return; if (Date.now() - t > ms) throw new Error(m); await sleep(300); } };
  await until(() => { const l = document.getElementById('loading'); return !l || getComputedStyle(l).display === 'none'; }, 180000, 'boot');
  await page.evaluate(() => { const b = document.querySelector('[data-a=new]'); if (b) b.click(); const k = document.querySelector('#xhNewG [data-a=skip]'); if (k) k.click(); });
  await until(() => { try { if (XX.creator && XX.creator.isOpen()) XX.creator.debugAccept(); } catch (e) { } return XX.state === 'play' && (HERO.ready || HERO.kind === 'fallback'); }, 120000, 'play');
  await page.evaluate(() => __PERF.startManual()); await until(() => !!__PERF.pending, 60000, 'loop');
  await page.evaluate(q => { __PERF.armClock(); window.autoQuality = function () { }; XX.setQuality(q); XX.setState('play'); XX.debug.setLevel(20); const st = document.createElement('style'); st.textContent = 'body>*:not(canvas):not(script){opacity:0!important}'; document.head.appendChild(st); if (XX.drawUI) XX.drawUI.length = 0; }, A.quality || 'high');
  await page.evaluate(inPage); await page.evaluate(() => { XX.qingming.go('qz_city'); XX.debug.step(5, 1 / 30); __PERF.frame(); }); await sleep(2500);
  await page.evaluate(async () => { for (let i = 0; i < 900 && !(XX.qzKit && XX.qzKit.on); i++) { XX.debug.step(1, 1 / 30); if (i % 10 === 0) await new Promise(r => setTimeout(r, 5)); } });
  // 紫雲外麓走近才建：先去站一會
  await page.evaluate(async () => { XX.qingming.go('qz_ziyun_foot'); for (let i = 0; i < 200; i++) { XX.debug.step(1, 1 / 30); if (i % 10 === 0) await new Promise(r => setTimeout(r, 1)); } });
  const src = fs.readFileSync(path.join(ROOT, 'src/xx/99-secret-realm.js'), 'utf8'), sy = +(/\by:\s*(\d{2,3})\b/.exec(src) || [0, 150])[1];
  await page.evaluate(y => { window.CTREALM = { mu: [430, y, 430], shi: [430, y, -430] }; }, sy);
  log('ready ' + JSON.stringify(await page.evaluate(() => ({ tris: XX.solid.stats.tris, sets: XX.solid._.SETS.map(s => s.label + ':' + s.n), build: XX.solid.stats.buildMs, trees: trees.length }))));
  if (A.serve) {   // 開著頁面等指令：curl --data-binary @code.js localhost:PORT（回傳 JSON；程式碼裡可用 CT、SOL、cam）；/shot 存圖、/size 844x390 改畫面大小
    const http = await import('node:http'); await new Promise(done => http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', async () => { try { if (q.url === '/quit') { r.end('bye'); return done(); } if (q.url === '/size') { const [w, h] = b.trim().split('x').map(Number); await page.setViewportSize({ width: w, height: h }); return r.end('ok'); } if (q.url.startsWith('/shot')) { await page.screenshot({ path: b.trim(), type: 'jpeg', quality: 85, timeout: 0 }); return r.end('ok'); } r.end(JSON.stringify(await page.evaluate(s => (0, eval)('(async()=>{' + s + '\n})()'), b)) + '\n'); } catch (e) { r.end('ERR ' + String(e).slice(0, 1500)); } }); }).listen(+A.serve, '127.0.0.1')); throw new Error('serve 結束');
  }
  if (A.roam) {   // 像玩家那樣亂跑，每一幀記帳
    for (const f of ['test-walls-page.js', 'test-roam-page.js']) await page.addScriptTag({ path: path.join(ROOT, 'tools', f) }); await page.evaluate(() => ROAM.hold()); const tot = {}, out = {};
    for (const id of A.areas ? A.areas.split(',') : Object.keys(AREAS)) {
      const r = await page.evaluate(([id, a, o]) => { const L = ROAM.seeds(id, a); if (!L.length) return { D: {}, ev: [] }; XX.teleport(L[0][0], L[0][1], 0, L[0][2]); XX.debug.step(5, 1 / 30); return ROAM.run(id, L, { ...o, jit: 1, r: a.cave ? 12 : 28, R: a.cave ? 70 : 130, y0: a.realm || id === 'tower' ? L[0][2] - 6 : null }); }, [id, AREAS[id], { sec: +A.roam, seed: +(A.seed || 5), fly: +(A.fly || 0) }]);
      out[id] = r; for (const k in r.D) tot[k] = (tot[k] || 0) + r.D[k]; log(id + ' ' + Object.entries(r.D).filter(e => e[1]).map(e => e.join(' ')).join('  '));
    }
    delete tot.dist; log('合計 ' + Object.entries(tot).map(e => e.join(' ')).join('  ')); if (A.out) fs.writeFileSync(A.out, JSON.stringify(out)); if (tot.pass || tot.floor || tot.falseResc || tot.dead) code = 1; throw new Error('roam 結束');
  }
  const ids = A.areas ? A.areas.split(',') : Object.keys(AREAS), res = {}, all = [], sum = {}; const cols = ['wall', 'inside', 'blind', 'under', 'rock', 'nearcut', 'close', 'jump'];
  if (!A.at) for (const id of ids) { let r; try { r = await page.evaluate(([i, a, n]) => CT.area(i, a, n), [id, AREAS[id], +(A.n || 60)]); } catch (e) { log(id + ' 失敗 ' + String(e).slice(0, 300)); code = 1; continue; } res[id] = r.C; r.C.jumps = r.jl.slice(0, 12); all.push(...r.bad); if (A.walk) res[id].walk = await page.evaluate(([a, s, n]) => CT.walk(a, s, n), [AREAS[id], r.seeds, +A.walk]);
    for (const k in r.C) if (typeof r.C[k] === 'number') sum[k] = (sum[k] || 0) + r.C[k]; log(`${AREAS[id].n}（${id}）格 ${r.C.cells} 有頂 ${r.C.covered}｜${r.C.n} 個：${cols.slice(0, 7).map(k => k + ' ' + r.C[k]).join('  ')}｜平均 ${r.C.dsum} m｜轉 ${r.C.frames} 幀 jump ${r.C.jump} 最大 ${r.C.jmax}｜${r.C.us} µs` + (r.C.walk ? '\n        走 ' + JSON.stringify(r.C.walk) : '')); }
  if (!A.at) log('合計 ' + sum.n + '：' + cols.map(k => k + ' ' + sum[k]).join('  ') + '（轉 ' + sum.frames + ' 幀）');
  all.sort((p, q) => q.w - p.w); if (A.out) fs.writeFileSync(A.out, JSON.stringify({ res, sum, bad: all }, null, 1));
  if (A.shots) {
    fs.mkdirSync(A.shots, { recursive: true }); let L = A.at ? JSON.parse(fs.readFileSync(A.at, 'utf8')) : []; if (Array.isArray(L.bad)) L = L.bad; const W = +(A.worst || 12);
    if (!A.at) { const cnt = {}; for (const b of all) { const k = b.a, near = L.some(q => Math.hypot(q.e[0] - b.e[0], q.e[2] - b.e[2]) < 4); if ((cnt[k] || 0) < 2 && !near && L.length < W) { cnt[k] = (cnt[k] || 0) + 1; L.push(b); } } fs.writeFileSync(path.join(A.shots, 'places.json'), JSON.stringify(L)); }
    for (let i = 0; i < L.length; i++) { const b = L[i], o = await page.evaluate(b => { XX.teleport(b.e[0], b.e[2], b.yaw, b.e[1]); XX.debug.step(4, 1 / 30); CT.put(b.e, b.yaw, b.pit, b.dist); const P0 = S.player; P0.yaw = b.yaw; XX.cam.snap(); CT.settle(40); heroUpdate(1 / 60); const o = CT.check(); for (let i = 0; i < 4; i++) { P0.x = b.e[0]; P0.y = b.e[1]; P0.z = b.e[2]; __PERF.frame(); } __PERF.syncCanvas(); return o; }, b); const f = path.join(A.shots, `${String(i + 1).padStart(2, '0')}-${b.a}.jpg`); await page.screenshot({ path: f, type: 'jpeg', quality: 82, timeout: 0 }); log(f + ' ' + JSON.stringify(o)); }
  }
} catch (e) { if (!/^(roam|serve) 結束/.test(e.message || '')) code = 1; console.error(String(e.stack || e).slice(0, 1500)); }
if (errs.length) { if (!A.roam || errs.some(e => !/palette full/.test(e))) code = 1; console.log('頁面錯誤：\n ' + [...new Set(errs)].slice(0, 12).join('\n ')); }
await Promise.race([br.close().catch(() => { }), sleep(8000)]); free(); process.exit(code);
