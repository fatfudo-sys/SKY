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
