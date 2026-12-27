// test-walls.mjs 注入遊戲頁面的測試程式（window.WALLS）。判定與 12-solid.js 的碰撞碼分開寫：
//   穿牆 cross：兩幀之間，主角胸口（腳上 1 m）的路線穿過任何一片實體三角面（直線、先平後直、先直後平三種走法都穿過才算）。
//   困住 trap ：從結束的位置出發，0.4 m 一格往外走（可跳上 1.3 m），走不到看得見天空的地方，也走不出 14 m。
//   地下 below：腳低於地形 0.4 m 以上，而且腳下沒有任何可站的面。
(() => {
'use strict';
const SOL = XX.solid, SETS = SOL._.SETS, F = 9, CELL = 2, P = S.player, PI = Math.PI;
let sd = 1; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, U = (a, b) => a + (b - a) * R();
// 線段 (a→b) 穿過的第一片：回傳 {t, ny, set, x, y, z}
function cross(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz); if (L < 1e-5) return null; let best = null, bt = 1;
  for (const s of SETS) {
    const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz); if (x1 < s.x0 || x0 > s.x1 || z1 < s.z0 || z0 > s.z1) continue;
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 1)); let lk = -1;   // 粗略走格：每 1 m 取樣並看鄰格
    const seen = new Set();
    for (let i = 0; i <= n; i++) { const X = ax + dx * i / n, Z = az + dz * i / n, ci = Math.floor((X - s.x0) / CELL), cj = Math.floor((Z - s.z0) / CELL);
      for (let j = cj - 1; j <= cj + 1; j++) for (let q = ci - 1; q <= ci + 1; q++) { if (q < 0 || j < 0 || q >= s.nx || j >= s.nz) continue; const cx0 = s.x0 + q * CELL, cz0 = s.z0 + j * CELL; if (cx0 > x1 || cx0 + CELL < x0 || cz0 > z1 || cz0 + CELL < z0) continue; seen.add(j * s.nx + q); } }
    for (const k of seen) for (let q = s.st[k], e = s.st[k + 1]; q < e; q++) {
      const o = s.li[q] * F, T = s.T, vx = T[o], vy = T[o + 1], vz = T[o + 2], ux = T[o + 3] - vx, uy = T[o + 4] - vy, uz = T[o + 5] - vz, wx = T[o + 6] - vx, wy = T[o + 7] - vy, wz = T[o + 8] - vz;
      const px = dy * wz - dz * wy, py = dz * wx - dx * wz, pz = dx * wy - dy * wx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-12) continue;
      const tx = ax - vx, ty = ay - vy, tz = az - vz, u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue;
      const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue;
      const t = (wx * qx + wy * qy + wz * qz) / det; if (t < 0 || t > bt) continue;
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; bt = t; best = { t, ny: Math.abs(ny) / Math.hypot(nx, ny, nz), set: s.label, x: ax + dx * t, y: ay + dy * t, z: az + dz * t };
    }
  }
  return best;
}
const pass = (ax, ay, az, bx, by, bz) => { const c = cross(ax, ay, az, bx, by, bz); if (!c) return null; if (!(cross(ax, ay, az, bx, ay, bz) || cross(bx, ay, bz, bx, by, bz)) || !(cross(ax, ay, az, ax, by, az) || cross(ax, by, az, bx, by, bz))) return null; return c; };
const sky = (x, y, z) => { const c = cross(x, y, z, x + .013, y + 60, z + .017); return !c; };
const stand = (x, z, y) => SOL.heroGround(x, z, y);
// 走得出去嗎：回傳 {out, n, d}
function escape(x, z, y, far) {
  far = far || 14; const G = .4, seen = new Set(['0|0|' + Math.round(y / 1.2)]), q = [[x, z, y, 0, 0]]; let h = 0, d = 0;
  if (sky(x, y + 1, z)) return { out: true, n: 1, d: 0 };
  while (h < q.length && q.length < 9000) { const [a, b, c, i, j] = q[h++];
    for (let k = 0; k < 4; k++) { const I = i + (k === 0) - (k === 1), J = j + (k === 2) - (k === 3), X = x + I * G, Z = z + J * G, g = stand(X, Z, c + .9); if (g > c + 1.3) continue; const key = I + '|' + J + '|' + Math.round(g / 1.2); if (seen.has(key)) continue;
      const t = Math.max(c, g); if (cross(a, t + 1, b, X, t + 1, Z) || SOL.blocked(X, Z, g, .26) || SOL.blocked((a + X) / 2, (b + Z) / 2, t, .26)) continue; seen.add(key);
      const r = Math.hypot(X - x, Z - z); if (r > d) d = r; if (r > far || sky(X, g + 1, Z)) return { out: true, n: q.length, d: r }; q.push([X, Z, g, I, J]); } }
  return { out: false, n: q.length, d };
}
// ---- 起點：從建築的直立面旁邊挑可站、看得見天空、走得出去的地方 ----
const Q = XX.qingming && XX.qingming.spots, O = XX.qingming ? XX.qingming.O : { x: 1200, y: -175, z: 300 };
const AREAS = { sect: [-230, -190, 215, 260], town: [-120, -400, 130, -190], qzCity: [O.x + 118, O.z - 122, O.x + 428, O.z + 168] };
if (Q) for (const id in Q) { const s = Q[id]; if (id === 'qz_city') continue; const w = XX.qingming.world ? { x: s.wx != null ? s.wx : O.x - s.x, z: O.z + s.z } : null, r = Math.max(s.r, 34) + 8; AREAS[id] = [w.x - r, w.z - r, w.x + r, w.z + r]; }
AREAS.tower = [400, -20, 440, 20]; for (const [n, x, z] of [['mjMu', 430, 430], ['mjShi', 430, -430], ['mjShui', -430, 430], ['mjHuo', -430, -430]]) AREAS[n] = [x - 26, z - 26, x + 26, z + 26];
AREAS.rest = [688, -212, 1712, 812];   // 平原其餘（村落、道路、橋）
AREAS.route = [-300, -300, 230, 260];
AREAS.homeDi = [-138, 74, -100, 104];   // 藏經塔西邊的杏雲山院
AREAS.homeTian = [42, 30, 98, 78];      // 攬月雲庭：三座小峰、石橋與月門
function roofs(area, n) {   // 屋頂上的起點（御劍落得到的地方）
  const [x0, z0, x1, z1] = AREAS[area], out = [];
  for (let t = 0; t < n * 80 && out.length < n; t++) { const x = U(x0, x1), z = U(z0, z1), h = hAt(x, z), g = SOL.ground(x, z, h + 60); if (g == null || g < h + 2.2 || SOL.blocked(x, z, g, .3) || !sky(x, g + .6, z)) continue; out.push({ x, z, y: g, yaw: U(0, PI * 2) }); }
  return out;
}
function starts(area, n) {
  const [x0, z0, x1, z1] = AREAS[area], out = [], cand = [];
  SETS.forEach((s, si) => { for (let j = Math.max(0, Math.floor((z0 - s.z0) / CELL)); j <= Math.min(s.nz - 1, Math.floor((z1 - s.z0) / CELL)); j++) for (let i = Math.max(0, Math.floor((x0 - s.x0) / CELL)); i <= Math.min(s.nx - 1, Math.floor((x1 - s.x0) / CELL)); i++) { const k = j * s.nx + i; if (s.st[k + 1] > s.st[k]) cand.push(si, k); } });
  if (!cand.length) return out;
  for (let tr = 0; tr < n * 60 && out.length < n; tr++) {
    const c = Math.floor(R() * cand.length / 2) * 2, s = SETS[cand[c]], k = cand[c + 1], o = s.li[s.st[k] + Math.floor(R() * (s.st[k + 1] - s.st[k]))] * F, T = s.T;
    const ux = T[o + 3] - T[o], uy = T[o + 4] - T[o + 1], uz = T[o + 5] - T[o + 2], vx = T[o + 6] - T[o], vy = T[o + 7] - T[o + 1], vz = T[o + 8] - T[o + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); if (Math.abs(ny) > .5 * l || l < .3) continue;
    const a = U(0, 1), b = U(0, 1 - a), X = T[o] + ux * a + vx * b, Y = T[o + 1] + uy * a + vy * b, Z = T[o + 2] + uz * a + vz * b, sg = R() < .5 ? 1 : -1, dd = U(.6, 5), h = Math.hypot(nx, nz), x = X + nx / h * sg * dd + U(-1, 1), z = Z + nz / h * sg * dd + U(-1, 1);
    if (x < x0 || x > x1 || z < z0 || z > z1) continue; const y = stand(x, z, Y + .3); if (y < hAt(x, z) - .2 || Math.abs(y - Y) > 5 || waterH(x, z) > y - .1 || SOL.blocked(x, z, y, .32) || cross(x, y + .1, z, x, y + 1.7, z)) continue;
    if (!sky(x, y + 1, z) || !sky(x + .3, y + 1, z) || cloud(y)) continue; out.push({ x, z, y, yaw: Math.atan2(X - x, Z - z) });
  }
  return out;
}
const cloud = y => false;
// ---- 動作 ----
const K = S.keys, act = S.act;
const KEYS = ['KeyW', 'Space', 'ShiftLeft', 'KeyX'];
const MOVES = {
  walk: { t: 4, run: 0 }, run: { t: 4, run: 1 }, dodge: { t: 3, run: 1, tick(i, dt, m) { m.c = (m.c || 0) - dt; if (m.c <= 0) { act.dodge = true; m.c = .62; } } },
  jump: { t: 4, run: 1, tick(i, dt, m) { m.c = (m.c || .2) - dt; if (m.c <= 0) { act.jump = true; K.add('Space'); m.c = m.n ? .9 : .42; m.n = !m.n; } if (P.vy < 1) K.delete('Space'); } },
  jdash: { t: 3, run: 1, tick(i, dt, m) { m.c = (m.c || .1) - dt; if (m.c <= 0) { if (m.n) act.dodge = true; else act.jump = true; m.c = m.n ? .8 : .3; m.n = !m.n; } } },
  fly: { t: 5, run: 1, init() { P.fly = true; P.air = false; P.y += 1; P.flyT = 1; P.vy = 0; }, tick(i, dt, m) { const T = i * dt; if (T < m.up) K.add('Space'); else { K.delete('Space'); if (T > m.up + .8) K.add('KeyX'); } if (m.drop && T > m.up + 1.2 && P.fly) { P.fly = false; P.air = true; } } },
  lunge: { t: 3, run: 1, tick(i, dt, m) { m.c = (m.c || .2) - dt; if (m.c <= 0) { m.c = .5; m.l = .15; } if (m.l > 0) { m.l -= dt; P.vx = Math.sin(S.cam.yaw) * 14; P.vz = Math.cos(S.cam.yaw) * 14; } } },
  knock: { t: 3, run: 0, tick(i, dt, m) { m.c = (m.c || .2) - dt; if (m.c <= 0) { m.c = .7; P.vx = Math.sin(S.cam.yaw) * 22; P.vz = Math.cos(S.cam.yaw) * 22; P.vy = 3; P.air = true; } } },
  slow: { t: 4, run: 1, dt: .1 }, slowfly: { t: 4, run: 1, dt: .1, init() { MOVES.fly.init(); }, tick(i, dt, m) { MOVES.fly.tick(i, dt, m); } }, slowjump: { t: 4, run: 1, dt: .1, tick(i, dt, m) { MOVES.jump.tick(i, dt, m); } },
  push: { t: 9, run: 1, hold: 1 }
};
const clearKeys = () => { for (const k of KEYS) K.delete(k); act.jump = act.dodge = false; };
function put(s) { XX.teleport(s.x, s.z, s.yaw, s.y); P.x = s.x; P.z = s.z; P.y = s.y; P.vx = P.vz = P.vy = 0; P.air = P.fly = P.swim = false; P.dodge = 0; P.dcd = 0; P.airDash = false; P.onRaft = false; P.lock = false; if (SOL.resetHero) SOL.resetHero(); }
function drive(s, mv, yaw, step) {
  const M = MOVES[mv], dt = M.dt || 1 / 60, n = Math.round(M.t / dt), m = { up: U(.2, 1.6), drop: R() < .5 }; clearKeys(); put(s); S.cam.yaw = yaw; if (M.init) M.init();
  let px = P.x, py = P.y, pz = P.z, turn = M.hold ? 99 : U(.5, 1.4), res = null, rescues = 0; const r0 = SOL.stats.rescues | 0;
  for (let i = 0; i < n; i++) {
    K.add('KeyW'); if (M.run) K.add('ShiftLeft'); if ((turn -= dt) < 0) { turn = U(.4, 1.2); S.cam.yaw += U(-1.2, 1.2); }
    if (M.tick) M.tick(i, dt, m); const pb = P.x, pc = P.z; step(dt);
    const jumped = Math.hypot(P.x - px, P.z - pz) > 6 || (SOL.stats.rescues | 0) !== r0 + rescues; if (jumped) rescues = (SOL.stats.rescues | 0) - r0;
    else if (!res) { const c = pass(px, py + 1, pz, P.x, P.y + 1, P.z); if (c) res = { cls: c.ny > .7 ? 'floor' : 'wall', at: [c.x, c.y, c.z], set: c.set, ny: +c.ny.toFixed(2), T: +(i * dt).toFixed(2) }; }
    px = P.x; py = P.y; pz = P.z;
  }
  clearKeys(); for (let i = 0; i < 80 && (i < 20 || P.fly || P.air); i++) { if (P.fly) { P.fly = false; P.air = true; } step(1 / 30); if (!res && (SOL.stats.rescues | 0) === r0 + rescues && Math.hypot(P.x - px, P.z - pz) < 6) { const c = pass(px, py + 1, pz, P.x, P.y + 1, P.z); if (c) res = { cls: c.ny > .7 ? 'floor' : 'wall', at: [c.x, c.y, c.z], set: c.set, ny: +c.ny.toFixed(2), T: 'end' }; } px = P.x; py = P.y; pz = P.z; }
  const end = [P.x, P.y, P.z], e = escape(P.x, P.z, P.y); let stay = false;
  if (!e.out) { stay = true; const r1 = SOL.stats.rescues | 0; for (let k = 0; k < 6 && stay; k++) { S.cam.yaw = k * 1.05; for (let i = 0; i < 90 && stay; i++) { K.add('KeyW'); if (i === 40) act.jump = true; step(1 / 30); if ((SOL.stats.rescues | 0) !== r1) stay = false; } K.delete('KeyW'); if (stay && !(k & 1) && escape(P.x, P.z, P.y).out) stay = false; } }   // 困住的人再推六個方向各 3 秒：還是出不來才算「死」
  const o = { stay, cross: res, trap: !e.out, n: e.n, below: P.y < hAt(P.x, P.z) - .4 && stand(P.x, P.z, P.y) < P.y - .5 && !P.swim, end, rescues };
  return o;
}
// 只跑引擎的移動（不跑其餘模組的 tick），每秒約 8000 步
function lite(fn) { const tk = XX.tick.splice(0), lt = XX.lateTick.splice(0), eu = window.envUpdate, sfx0 = window.sfx, lk = window.XX_canMove, add = window.addRipple, pf = window.puff, sp = window.splash; window.envUpdate = window.sfx = window.addRipple = window.puff = window.splash = () => { }; window.XX_canMove = () => true; const keep = SOL.tick; if (keep) XX.tick.push(keep);
  try { return fn(dt => { update(dt); HIT.stop = 0; HIT.shake = 0; }); } finally { XX.tick.length = 0; XX.tick.push(...tk); XX.lateTick.push(...lt); window.envUpdate = eu; window.sfx = sfx0; window.XX_canMove = lk; window.addRipple = add; window.puff = pf; window.splash = sp; clearKeys(); } }
function run(area, o) {
  o = o || {}; sd = o.seed || 12345; { const A = AREAS[area]; XX.teleport((A[0] + A[2]) / 2, (A[1] + A[3]) / 2); XX.debug.step(2, 1 / 60); }   // 先到那裡：下界的建築進場才載入
  const st = (o.roof ? roofs : starts)(area, o.n || 200), mv = o.moves || Object.keys(MOVES), per = o.per || 1, fails = [], sum = {}; const t0 = performance.now(); let runs = 0;
  { const s = st[0]; if (s) { put(s); XX.debug.step(3, 1 / 60); } }
  lite(step => { for (const s of st) for (const m of mv) for (let k = 0; k < per; k++) {
    const yaw = s.yaw + U(-.9, .9), sd0 = sd; let r; try { r = drive(s, m, yaw, step); } catch (e) { r = { err: String(e.stack || e).slice(0, 300) }; } runs++; const b = sum[m] || (sum[m] = { n: 0, wall: 0, floor: 0, trap: 0, stay: 0, below: 0, resc: 0 }); b.n++;
    if (r.cross) b[r.cross.cls]++; if (r.trap) b.trap++; if (r.stay) b.stay++; if (r.below) b.below++; if (r.rescues) b.resc++; if (r.err || r.cross || r.trap || r.below) fails.push({ area, m, yaw, sd: sd0, s, ...r });
  } });
  return { area, starts: st.length, runs, ms: Math.round(performance.now() - t0), sum, fails };
}
window.WALLS = { run, pass, starts, drive, lite, escape, cross, sky, stand, AREAS, MOVES, put, seed: v => { sd = v; }, R, U };
})();
// 走得進去的室內：從露天處一路走（0.5 m 一格），找頭上有頂、四面有牆的格子，聚成一間一間。WALLS.rooms(區名) → [{x,y,z,n,box}]
WALLS.rooms = function (area, G, top) {   // top：起點改成每一格最高的可站面（御劍能落在任何屋頂上）
  G = G || .5; const SOL = XX.solid, [x0, z0, x1, z1] = WALLS.AREAS[area], st = WALLS.starts(area, 60), seen = new Map(), q = [], key = (i, j, y) => i + ',' + j + ',' + Math.round(y / 1.5);
  { const s = st[0]; if (s) { WALLS.put(s); XX.debug.step(3, 1 / 60); } }
  for (const s of st) { const i = Math.round((s.x - x0) / G), j = Math.round((s.z - z0) / G); const k = key(i, j, s.y); if (!seen.has(k)) { seen.set(k, q.length); q.push([i, j, s.y, -1]); } }
  if (top) for (let i = 0; x0 + i * G <= x1; i++) for (let j = 0; z0 + j * G <= z1; j++) { const X = x0 + i * G, Z = z0 + j * G, h = hAt(X, Z), g = Math.max(h, SOL.ground(X, Z, h + 60) || -1e9), k = key(i, j, g); if (seen.has(k) || SOL.blocked(X, Z, g, .27) || waterH(X, Z) > g + .5 || !WALLS.sky(X, g + .5, Z)) continue; seen.set(k, q.length); q.push([i, j, g, -1]); }
  for (let h = 0; h < q.length && h < 9e5; h++) { const [i, j, c] = q[h], a = x0 + i * G, b = z0 + j * G; for (let k = 0; k < 4; k++) {
    const I = i + (k === 0) - (k === 1), J = j + (k === 2) - (k === 3), X = x0 + I * G, Z = z0 + J * G; if (X < x0 || X > x1 || Z < z0 || Z > z1) continue; const g = WALLS.stand(X, Z, c + .6); if (g > c + 1.1 || waterH(X, Z) > g + .5) continue; const K = key(I, J, g); if (seen.has(K)) continue;
    const t = Math.max(c, g); if (SOL.blocked(X, Z, g, .27) || SOL.blocked((a + X) / 2, (b + Z) / 2, t, .27)) continue; if (WALLS.cross(a, t + .6, b, X, t + .6, Z) || WALLS.cross(a, t + 1.02, b, X, t + 1.02, Z) || WALLS.cross(X, g + .5, Z, X, Math.max(t, g) + 1.5, Z)) continue; seen.set(K, q.length); q.push([I, J, g, h]); } }
  const inn = new Map(); q.forEach((c, n) => { c.n = n; const X = x0 + c[0] * G, Z = z0 + c[1] * G, y = c[2] + 1; if (WALLS.sky(X, y, Z)) return; let w = 0; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + .1; if (WALLS.cross(X, y, Z, X + Math.sin(a) * 11, y, Z + Math.cos(a) * 11)) w++; } if (w >= 9) inn.set(c[0] + ',' + c[1] + ',' + Math.round(c[2] / 1.5), c); });
  const out = []; while (inn.size) { const [k0, c0] = inn.entries().next().value; inn.delete(k0); const s = [c0], m = []; while (s.length) { const c = s.pop(); m.push(c); for (let di = -1; di < 2; di++) for (let dj = -1; dj < 2; dj++) for (let l = -1; l < 2; l++) { const k = (c[0] + di) + ',' + (c[1] + dj) + ',' + (Math.round(c[2] / 1.5) + l), v = inn.get(k); if (v) { inn.delete(k); s.push(v); } } }
    if (m.length < 6) continue; const xs = m.map(c => x0 + c[0] * G), zs = m.map(c => z0 + c[1] * G), mx = xs.reduce((a, b) => a + b) / m.length, mz = zs.reduce((a, b) => a + b) / m.length; let bi = 0, bd = 1e9; m.forEach((c, i) => { const d = Math.hypot(xs[i] - mx, zs[i] - mz); if (d < bd) { bd = d; bi = i; } });
    const shut = !WALLS.escape(xs[bi], zs[bi], m[bi][2]).out; let way = m[bi], p = way; while (p[3] >= 0) { const v = q[p[3]]; if (WALLS.sky(x0 + v[0] * G, v[2] + 1, z0 + v[1] * G)) { way = v; break; } p = v; }
    out.push({ from: [+(x0 + way[0] * G).toFixed(1), +way[2].toFixed(1), +(z0 + way[1] * G).toFixed(1)], x: +xs[bi].toFixed(1), y: +m[bi][2].toFixed(2), z: +zs[bi].toFixed(1), n: m.length, shut, w: +(Math.max(...xs) - Math.min(...xs)).toFixed(1), d: +(Math.max(...zs) - Math.min(...zs)).toFixed(1), box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }); }
  WALLS.path = (x, z, y) => { let b = null, bd = 9; for (const c of q) { if (y != null && Math.abs(c[2] - y) > .8) continue; const d = Math.hypot(x0 + c[0] * G - x, z0 + c[1] * G - z); if (d < bd) { bd = d; b = c; } } const l = []; while (b) { l.push([x0 + b[0] * G, +b[2].toFixed(2), z0 + b[1] * G]); b = b[3] >= 0 ? q[b[3]] : null; } return l; };
  return { cells: q.length, rooms: out.sort((a, b) => b.n - a.n) };
};
// 走得通的路不能變差：沿道路、城門、橋、天梯、進出室內的路線自動走，記走到哪一點。WALLS.follow(路線) / WALLS.routes()
WALLS.follow = function (pts, run) {   // pts: [[x,z,y?],…]
  const P = S.player, K = S.keys; let k = 1, best = 1e9, still = 0, t = 0; const r0 = XX.solid.stats.rescues | 0, p0 = pts[0];
  XX.teleport(p0[0], p0[1], 0, p0[2]); XX.debug.step(2, 1 / 60); let last = null;
  WALLS.lite(step => {
    while (k < pts.length && still < 2.5 && t < 400) { const q = pts[k], dx = q[0] - P.x, dz = q[1] - P.z, d = Math.hypot(dx, dz); if (d < .9) { k++; best = 1e9; still = 0; continue; }
      S.cam.yaw = Math.atan2(dx, dz); K.add('KeyW'); if (run) K.add('ShiftLeft'); step(1 / 60); t += 1 / 60; if (d < best - .05) { best = d; still = 0; } else still += 1 / 60; }
    K.delete('KeyW'); K.delete('ShiftLeft'); last = [P.x, P.y, P.z].map(v => +v.toFixed(2)); });
  return { ok: k >= pts.length, at: k, of: pts.length, last, resc: (XX.solid.stats.rescues | 0) - r0 };
};
WALLS.routes = function () {
  const L = {}, O = XX.qingming.O, w = (u, v) => [O.x - u, O.z + v], R = XX.qingming.rec;
  XX.world.paths.forEach(p => { L['路 ' + p.id] = p.pts.map(q => [q[0], q[2]]); L['路 ' + p.id + ' 反'] = p.pts.map(q => [q[0], q[2]]).reverse(); });
  XX.qingming.QM.ROADS.forEach(([P], i) => { const q = P.pts.map(p => w(p[0], p[1])); L['青州路' + i] = q; L['青州路' + i + ' 反'] = q.slice().reverse(); });
  R.filter(r => r.k === 'gate').forEach((r, i) => { const [x, z, a] = r.a; for (const o of [0, 1.6, -1.6]) { const p = []; for (let d = -14; d <= 34; d += 4) p.push(w(x + Math.sin(a) * d + Math.cos(a) * o, z + Math.cos(a) * d - Math.sin(a) * o)); L['城門' + i + ' ' + o] = p; } });
  const T = XX.world.route && XX.world.route.stair; if (T) { const p = []; for (let i = 0; i <= T.STEPS; i += 12) { const q = T.posAt(i); p.push([q.x, q.z, q.y]); } L['天梯 上'] = p; L['天梯 下'] = p.slice().reverse(); }
  return L;
};
// 特別情形：真的整套遊戲在跑（不剝掉模組）。WALLS.extra() → [[名稱, 過了嗎, 說明], …]
WALLS.extra = function () {
  const P = S.player, K = S.keys, SOL = XX.solid, C = XX.player || {}, L = [], n = () => SOL.stats.rescues | 0, ok = (t, v, s) => L.push([t, !!v, s || '']), at = () => [P.x, P.y, P.z].map(v => +v.toFixed(2)).join(','), run = (s, dt) => { dt = dt || 1 / 60; for (let i = 0; i < s / dt; i++) XX.debug.step(1, dt); };
  const O = XX.qingming.O, go = (x, z, y) => { XX.teleport(x, z, 0, y); run(.2); }, out = () => WALLS.escape(P.x, P.z, P.y).out, inv = v => { C.invuln = v; }; let hpMin = 1e9, casts = 0; XX.on('skillCast', () => { casts++; });
  const push = (yaw, s) => { S.cam.yaw = yaw; K.add('KeyW'); inv(99); for (let i = 0; i < s * 60; i++) { S.cam.yaw = yaw; XX.debug.step(1, 1 / 60); hpMin = Math.min(hpMin, C.hp / C.hpMax); } K.delete('KeyW'); };
  const put = (x, y, z) => { P.x = x; P.y = y; P.z = z; P.vx = P.vy = P.vz = 0; P.air = P.fly = P.swim = false; if (SOL.resetHero) SOL.resetHero(); };
  C.hp = C.hpMax;
  // 1 傳進密封的空屋、地底：幾秒內要送出來
  for (const [t, x, y, z] of [['密封的民居', O.x + 175.5, -171.65, O.z + 80], ['密封的廳', O.x + 300, -170.45, O.z - 56.5]]) { go(O.x + 200, O.z + 26); run(1); put(x, y, z); const shut = !out(), r = n(); for (let k = 0; k < 5 && n() === r; k++) push(k * 1.3, 2); ok(t, !shut || out(), (shut ? '' : '那裡本來就通；') + at()); }
  { go(O.x + 200, O.z + 26); run(2); const h = hAt(P.x, P.z); put(P.x, h - 4, P.z); run(3); ok('掉到地底', P.y > hAt(P.x, P.z) - .5 && out(), at()); }
  // 2 正常的地方推牆：不可以被誤救
  { let bad = 0, m = 0; for (const a of ['town', 'qzCity', 'sect']) { WALLS.seed(77); for (const s of WALLS.starts(a, 8)) { go(s.x, s.z, s.y); const r = n(); push(s.yaw, 4); m++; if (n() !== r) bad++; } } ok('推牆 4 秒不誤救', !bad, bad + '/' + m); }
  // 3 真的技能衝刺：對著牆
  { let bad = 0, m = 0, done = 0; const sk = XX.DB.skills.find(s => s.shape === 'dash_strike' && s.slot === 'melee'), eq0 = C.equipped.melee; if (sk) { C.learned[sk.id] = C.learned[sk.id] || 1; C.equipped.melee = sk.id; } WALLS.seed(5); for (const s of WALLS.starts('town', 14)) { go(s.x, s.z, s.y); P.yaw = S.cam.yaw = s.yaw; XX.combat.cancelCast(); const c0 = casts; C.mp = C.mpMax; C.sp = C.spMax || 0; C.cc = 0; run(sk ? sk.cd || 0 : 0, .2); go(s.x, s.z, s.y); P.yaw = S.cam.yaw = s.yaw; XX.combat.cast('melee', { yaw: s.yaw }); if (casts > c0) done++; let px = P.x, py = P.y, pz = P.z; for (let i = 0; i < 40; i++) { XX.debug.step(1, 1 / 60); if (WALLS.pass(px, py + 1, pz, P.x, P.y + 1, P.z)) { bad++; break; } px = P.x; py = P.y; pz = P.z; } m++; } C.equipped.melee = eq0; ok('技能衝刺撞牆不穿', !bad && done, bad + '/' + m + ' 次穿牆（出招 ' + done + '，' + (sk && sk.name) + '）'); }
  // 4 開選單、離開選單後第一幀很長
  { let bad = 0; WALLS.seed(9); for (const s of WALLS.starts('town', 10)) { go(s.x, s.z, s.y); K.add('KeyW'); S.cam.yaw = s.yaw; run(.5); XX.setState('paused'); run(.5); XX.setState('play'); const p = [P.x, P.y, P.z]; XX.debug.step(1, .1); XX.debug.step(1, .1); K.delete('KeyW'); if (WALLS.pass(p[0], p[1] + 1, p[2], P.x, P.y + 1, P.z)) bad++; } ok('離開選單的長幀不穿', !bad, bad + '/10'); }
  // 5 各地點傳送、重生：到的地方要走得出去，而且不必救
  { const r = n(), bad = []; for (const id in XX.qingming.spots) { try { XX.qingming.go(id); run(1.5); if (!out() && !P.swim && !P.fly) bad.push(id); } catch (e) { bad.push(id + ' ' + e.message); } } ok('傳到每個地點', !bad.length && n() === r, bad.join(' ') + ' 救援 ' + (n() - r)); XX.respawn(); run(1.5); ok('重生', out(), at()); }
  // 6 脫困：可用、有冷卻、死後不可用、真的會移動到空地
  if (SOL.unstuck) { go(0, -226); run(1); push(1, 3); const p = at(), a = SOL.unstuck(), b = SOL.unstuck(); run(.5); ok('脫困', a.ok && !b.ok && out(), p + ' → ' + at() + '；再按：' + b.msg); }
  else ok('脫困', false, '沒有這個功能');
  // 7 人沒有因為牆而受傷
  ok('生命沒有因此減少', hpMin > .99, '最低 ' + (hpMin * 100).toFixed(0) + '%'); inv(0); return L;
};
