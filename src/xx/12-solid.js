// 12-solid.js — 實體碰撞：直接用畫面上的建築三角面擋住主角、讓主角站得住（屋頂、台基、河堤、橋、船）
//   · 40-arch.js 建完建築網格、99-qingming.js 建完青州場景後，各自把三角面交給 XX.solid.addMesh / addSoup。
//     布幔、垂柳、火焰等軟的東西不收。之後新增或改動建築，碰撞會自動跟著模型走，不必另外擺碰撞盒。
//   · 只作用於主角（引擎 update() 呼叫 begin / step / end）；NPC、妖怪仍用原本的 XX.colliders 與 XX.groundFns，
//     所以人物不會因為頭上有屋簷就被擺到屋頂上。
//   · 移動以 0.25 m 分段掃過，高速御劍、衝刺也不會穿牆；朝上的面可站，斜面高過膝蓋才擋；真的被關住時（見 enclosed）會暫時放行。
//   · 船：addBody(三角面, 每幀回報位置的函式)。站在行進的船上會跟著船走。
//   API: XX.solid = { addMesh, addSoup, addBody, ground(x,z,lim), blocked(x,z,y,r), heroGround(x,z,y), on, stats }
(() => {
'use strict';
const XX = window.XX; if (!XX) return;
const CELL = 2, STEP = .5, KNEE = .55, HEAD = 1.55, TALL = 1.75, RAD = .28, FLT = 9, THIN = .06;
const SETS = [], BODIES = [];
const SOL = XX.solid = { on: true, active: false, stats: { tris: 0, buildMs: 0, bodies: 0 } };

// ---- 靜態三角面集合：每面 9 個浮點（a,b,c；繞序調成與法線同向），加 2 m 格索引 ------------------------------------
// 帶星號的版本分步執行（99-qingming.js 進場後分幀建立）；同步版本一次跑完，結果相同
const run = g => { let r; while (!(r = g.next()).done); return r.value; };
const makeSet = (T, n, label) => run(makeSetG(T, n, label));
function* makeSetG(T, n, label) {
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  for (let i = 0; i < n * FLT; i += 3) { const x = T[i], z = T[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  if (!n) return null;
  const nx = Math.floor((x1 - x0) / CELL) + 1, nz = Math.floor((z1 - z0) / CELL) + 1, st = new Uint32Array(nx * nz + 1);
  const each = function* (fn) {
    for (let t = 0; t < n; t++) { if (!(t & 8191)) yield;
      const o = t * FLT, ax = T[o], az = T[o + 2], bx = T[o + 3], bz = T[o + 5], cx = T[o + 6], cz = T[o + 8];
      const i0 = Math.floor((Math.min(ax, bx, cx) - x0) / CELL), i1 = Math.floor((Math.max(ax, bx, cx) - x0) / CELL), j0 = Math.floor((Math.min(az, bz, cz) - z0) / CELL), j1 = Math.floor((Math.max(az, bz, cz) - z0) / CELL);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * nx + i, t);
    }
  };
  yield* each(k => { st[k + 1]++; }); for (let k = 0; k < nx * nz; k++) st[k + 1] += st[k];
  const at = st.slice(), li = new Uint32Array(st[nx * nz]); yield* each((k, t) => { li[at[k]++] = t; });
  return { T, n, x0, z0, x1, z1, nx, nz, st, li, label };
}
// 把一面寫進 T；法線 (nx,ny,nz) 與繞序不合就對調
function put(T, k, a, b, c, nx, ny, nz) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
  const g2 = gx * gx + gy * gy + gz * gz, wx = c[0] - b[0], wy = c[1] - b[1], wz = c[2] - b[2];
  if (g2 < 1e-9 || g2 < THIN * THIN * Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, wx * wx + wy * wy + wz * wz)) return false;   // 太細：繩索、窗櫺、流蘇
  if (gx * nx + gy * ny + gz * nz < 0) { const q = b; b = c; c = q; }
  const o = k * FLT; T[o] = a[0]; T[o + 1] = a[1]; T[o + 2] = a[2]; T[o + 3] = b[0]; T[o + 4] = b[1]; T[o + 5] = b[2]; T[o + 6] = c[0]; T[o + 7] = c[1]; T[o + 8] = c[2];
  return true;
}
// 有索引的網格（40-arch 的頂點緩衝）：F 位置（每頂點 fs 個浮點）、nrm(v) → [x,y,z]、soft(v) → 不收
SOL.addMesh = function (o) {
  const t0 = performance.now(), { F, fs, IX, ni, nrm, soft, label } = o, T = new Float32Array(ni / 3 * FLT); let n = 0;
  const p = v => [F[v * fs], F[v * fs + 1], F[v * fs + 2]];
  for (let i = 0; i < ni; i += 3) {
    const a = IX[i], b = IX[i + 1], c = IX[i + 2]; if (soft && soft(a)) continue;
    const A = nrm(a), nx0 = A[0], ny0 = A[1], nz0 = A[2], B = nrm(b), nx1 = B[0], ny1 = B[1], nz1 = B[2], C = nrm(c);
    if (put(T, n, p(a), p(b), p(c), nx0 + nx1 + C[0], ny0 + ny1 + C[1], nz0 + nz1 + C[2])) n++;
  }
  const s = makeSet(T.slice(0, n * FLT), n, label); if (s) { s.two = !!o.two; SETS.push(s); }
  SOL.stats.tris += n; SOL.stats.buildMs += Math.round(performance.now() - t0);
};
// 無索引的三角面（每頂點 stride 個浮點：位置 0–2、法線 3–5；soft(offset) → 不收）
const soup = (data, stride, soft) => run(soupG(data, stride, soft));
function* soupG(data, stride, soft) {
  const nt = data.length / stride / 3 | 0, T = new Float32Array(nt * FLT); let n = 0;
  for (let t = 0; t < nt; t++) { if (!(t & 4095)) yield;
    const o = t * stride * 3; if (soft && soft(o)) continue; const a = o, b = o + stride, c = b + stride;
    if (put(T, n, [data[a], data[a + 1], data[a + 2]], [data[b], data[b + 1], data[b + 2]], [data[c], data[c + 1], data[c + 2]], data[a + 3], data[a + 4], data[a + 5])) n++;
  }
  return [T.slice(0, n * FLT), n];
}
// two：法線朝向不可靠的網格，兩面都擋、兩面都能站
SOL.addSoup = function (data, stride, soft, label, two) { const t0 = performance.now(), [T, n] = soup(data, stride, soft), s = makeSet(T, n, label); if (s) { s.two = !!two; SETS.push(s); } SOL.stats.tris += n; SOL.stats.buildMs += Math.round(performance.now() - t0); };
SOL.addSoupG = function* (data, stride, soft, label, two) { const [T, n] = yield* soupG(data, stride, soft), s = yield* makeSetG(T, n, label); if (s) { s.two = !!two; SETS.push(s); } SOL.stats.tris += n; };
SOL.sets = () => SETS;   // 31-cliff.js 讀取：建築貼著的岩壁不長凸岩
SOL.shape = (data, stride, soft, label, two) => { const [T, n] = soup(data, stride, soft), s = makeSet(T, n, label); if (s) s.two = !!two; return s; };
// 會動的物體：shape 為區域座標（+Z 向前），at(out) 填 out.x/y/z/yaw，回傳 false = 這一幀不存在
SOL.addBody = function (shape, at) { if (!shape) return null; const b = { shape, at, x: 0, y: 0, z: 0, yaw: 0, c: 1, s: 0, on: false, r: Math.max(Math.hypot(shape.x0, shape.z0), Math.hypot(shape.x1, shape.z1)) + 1 }; BODIES.push(b); SOL.stats.bodies = BODIES.length; return b; };

// ---- 查詢（單一集合、區域座標）---------------------------------------------------------------------------------------
// 最高的可站面（不高於 lim）；看法線朝上的面
function setGround(s, x, z, lim, best) {
  if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) return best;
  const k = Math.floor((z - s.z0) / CELL) * s.nx + Math.floor((x - s.x0) / CELL), T = s.T, L = s.li;
  for (let q = s.st[k], e = s.st[k + 1]; q < e; q++) {
    const o = L[q] * FLT, ax = T[o], az = T[o + 2], ux = T[o + 3] - ax, uz = T[o + 5] - az, vx = T[o + 6] - ax, vz = T[o + 8] - az, d = uz * vx - ux * vz;   // d = 法線 y
    if (s.two ? Math.abs(d) < 1e-5 : d < 1e-5) continue;
    const px = x - ax, pz = z - az, u = (pz * vx - px * vz) / d, v = (uz * px - ux * pz) / d;
    if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
    const y = T[o + 1] + u * (T[o + 4] - T[o + 1]) + v * (T[o + 7] - T[o + 1]);
    if (y > lim || y <= best) continue;
    // 太陡（> 60°）不能站
    const uy = T[o + 4] - T[o + 1], vy = T[o + 7] - T[o + 1], gx = uy * vz - uz * vy, gz = ux * vy - uy * vx; if (d * d < .33 * (gx * gx + gz * gz)) continue;
    best = y;
  }
  return best;
}
// 頭頂在 y0→y1 之間撞到的面
function setCeil(s, x, z, y0, y1) {
  if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) return 1e9;
  const k = Math.floor((z - s.z0) / CELL) * s.nx + Math.floor((x - s.x0) / CELL), T = s.T, L = s.li; let best = 1e9;
  for (let q = s.st[k], e = s.st[k + 1]; q < e; q++) {
    const o = L[q] * FLT, ax = T[o], az = T[o + 2], ux = T[o + 3] - ax, uz = T[o + 5] - az, vx = T[o + 6] - ax, vz = T[o + 8] - az, d = uz * vx - ux * vz;
    if (Math.abs(d) < 1e-5) continue;
    const px = x - ax, pz = z - az, u = (pz * vx - px * vz) / d, v = (uz * px - ux * pz) / d; if (u < 0 || v < 0 || u + v > 1) continue;
    const y = T[o + 1] + u * (T[o + 4] - T[o + 1]) + v * (T[o + 7] - T[o + 1]); if (y > y0 && y < y1 && y < best) best = y;
  }
  return best;
}
// 半徑 r 的人在 (x,z)、身體高度帶 [lo,hi]：找最深的正面接觸，寫進 HITN = [nx,nz,深度]
const HITN = [0, 0, 0], CLP = new Float64Array(24), CLQ = new Float64Array(24);
function clip(src, n, dst, lim, up) {   // 依 y ≥ lim（up）或 y ≤ lim 裁切多邊形
  let m = 0;
  for (let i = 0; i < n; i++) {
    const a = i * 3, b = ((i + 1) % n) * 3, ya = up ? src[a + 1] - lim : lim - src[a + 1], yb = up ? src[b + 1] - lim : lim - src[b + 1];
    if (ya >= 0) { dst[m * 3] = src[a]; dst[m * 3 + 1] = src[a + 1]; dst[m * 3 + 2] = src[a + 2]; m++; }
    if ((ya > 0 && yb < 0) || (ya < 0 && yb > 0)) { const t = ya / (ya - yb); for (let k = 0; k < 3; k++) dst[m * 3 + k] = src[a + k] + (src[b + k] - src[a + k]) * t; m++; }
  }
  return m;
}
function setHit(s, x, z, lo, hi, r) {
  if (x < s.x0 - r || x > s.x1 + r || z < s.z0 - r || z > s.z1 + r) return false;
  const i0 = Math.max(0, Math.floor((x - r - s.x0) / CELL)), i1 = Math.min(s.nx - 1, Math.floor((x + r - s.x0) / CELL)), j0 = Math.max(0, Math.floor((z - r - s.z0) / CELL)), j1 = Math.min(s.nz - 1, Math.floor((z + r - s.z0) / CELL));
  const T = s.T, L = s.li; let hit = false;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const k = j * s.nx + i;
    for (let q = s.st[k], e = s.st[k + 1]; q < e; q++) {
      const o = L[q] * FLT, ay = T[o + 1], by = T[o + 4], cy = T[o + 7];
      if ((ay < lo && by < lo && cy < lo) || (ay > hi && by > hi && cy > hi)) continue;
      const ax = T[o], az = T[o + 2], bx = T[o + 3], bz = T[o + 5], cx = T[o + 6], cz = T[o + 8];
      if ((ax < x - r && bx < x - r && cx < x - r) || (ax > x + r && bx > x + r && cx > x + r) || (az < z - r && bz < z - r && cz < z - r) || (az > z + r && bz > z + r && cz > z + r)) continue;
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az; let gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx, gh = Math.hypot(gx, gz);
      if (gh < 1e-6 || Math.abs(gy) > gh * 3.7) continue;                                  // 近乎水平：交給地面／天花板
      if (gx * (x - ax) + gy * ((gy > 0 ? lo : hi) - ay) + gz * (z - az) < -1e-4 * gh) { if (!s.two) continue; gx = -gx; gy = -gy; gz = -gz; }   // 人在背面
      CLP[0] = ax; CLP[1] = ay; CLP[2] = az; CLP[3] = bx; CLP[4] = by; CLP[5] = bz; CLP[6] = cx; CLP[7] = cy; CLP[8] = cz;
      const m1 = clip(CLP, 3, CLQ, lo, true); if (!m1) continue; const m = clip(CLQ, m1, CLP, hi, false); if (!m) continue;
      let bd = 1e9, qx = 0, qz = 0;
      for (let a = 0; a < m; a++) {
        const b = (a + 1) % m, px = CLP[a * 3], pz = CLP[a * 3 + 2], dx = CLP[b * 3] - px, dz = CLP[b * 3 + 2] - pz, l2 = dx * dx + dz * dz; let t = l2 > 1e-12 ? ((x - px) * dx + (z - pz) * dz) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = x - px - dx * t, ez = z - pz - dz * t, d = ex * ex + ez * ez; if (d < bd) { bd = d; qx = ex; qz = ez; }
      }
      bd = Math.sqrt(bd); if (bd >= r) continue;
      let nx = gx / gh, nz = gz / gh; if (bd > .02 && nx * qx + nz * qz > 0) { nx = qx / bd; nz = qz / bd; } else if (nx * qx + nz * qz < -1e-3 && Math.abs(gy) < gh * .2) continue;
      if (r - bd > HITN[2]) { HITN[0] = nx; HITN[1] = nz; HITN[2] = r - bd; hit = true; }
    }
  }
  return hit;
}

// ---- 主角查詢（世界座標；含會動的物體與樹幹）-------------------------------------------------------------------------
let NEAR = [], onBody = null;
function bodiesNear(x, z) {
  NEAR = []; const o = { x: 0, y: 0, z: 0, yaw: 0 };
  for (const b of BODIES) { let ok = false; try { ok = b.at(o) !== false; } catch (e) { ok = false; } b.on = ok; if (!ok) continue; if (Math.abs(o.x - x) > b.r + 4 || Math.abs(o.z - z) > b.r + 4) continue; b.x = o.x; b.y = o.y; b.z = o.z; b.yaw = o.yaw; b.c = Math.cos(o.yaw); b.s = Math.sin(o.yaw); NEAR.push(b); }
}
let gBody = null;
function ground(x, z, lim) {
  let y = -1e9; gBody = null; for (const s of SETS) y = setGround(s, x, z, lim, y);
  for (const b of NEAR) { const dx = x - b.x, dz = z - b.z, v = setGround(b.shape, dx * b.c - dz * b.s, dx * b.s + dz * b.c, lim - b.y, y - b.y) + b.y; if (v > y + 1e-6) { y = v; gBody = b; } }
  return y;
}
function hitAt(x, z, y, r) {
  HITN[2] = 0; const lo = y + KNEE, hi = y + HEAD; let h = false; for (const s of SETS) if (setHit(s, x, z, lo, hi, r)) h = true;
  for (const b of NEAR) { const dx = x - b.x, dz = z - b.z; if (setHit(b.shape, dx * b.c - dz * b.s, dx * b.s + dz * b.c, lo - b.y, hi - b.y, r)) { const nx = HITN[0], nz = HITN[1]; HITN[0] = nx * b.c + nz * b.s; HITN[1] = -nx * b.s + nz * b.c; h = true; } }
  if (TREES) for (const t of TREES) { const dx = x - t.x, dz = z - t.z, R = t.R + r; if (dx > R || dx < -R || dz > R || dz < -R || hi < t.y || lo > t.y + t.h) continue; const d = Math.hypot(dx, dz); if (d < R && d > .01 && R - d > HITN[2]) { HITN[0] = dx / d; HITN[1] = dz / d; HITN[2] = R - d; h = true; } }
  return h;
}
let TREES = null;
function treesNear(x, z) {   // 樹幹（引擎的 trees[]）：闊葉粗、細枝與針葉細；小樹苗、竹子不擋
  TREES = null; if (typeof trees === 'undefined') return;
  for (const t of trees) { const dx = t.x - x, dz = t.z - z; if (dx > 6 || dx < -6 || dz > 6 || dz < -6 || t.s < .55 || (t.type === 1 && Math.floor(t.seed || 0) === 4)) continue; const R = (t.type === 0 ? .36 : t.type === 1 ? .17 : .26) * t.s; if (R < .13) continue; (TREES || (TREES = [])).push({ x: t.x, z: t.z, y: t.y, h: 3 * t.s, R: Math.min(R, 1.6) }); }
}

// 被關在封閉空間裡（讀檔落在牆內、船靠上來……）：推著牆走 2 秒仍出不去、而且附近真的沒有路，就暫時放行，走出來再恢復
let pushT = 0, ghost = 0, hitF = false, ax0 = 0, az0 = 0;
function enclosed(x, z, y) {
  const seen = new Set(), q = [[x, z, y]]; seen.add('0|0|' + Math.round(y / 1.5)); let h = 0;
  while (h < q.length) {
    const [a, b, c] = q[h++]; if (q.length > 1400 || Math.abs(a - x) > 9 || Math.abs(b - z) > 9) return false;
    for (let k = 0; k < 4; k++) { const X = a + (k === 0 ? .5 : k === 1 ? -.5 : 0), Z = b + (k === 2 ? .5 : k === 3 ? -.5 : 0); const g = Math.max(ground(X, Z, c + STEP), hAt(X, Z)); if (g > c + 1.2) continue; const key = Math.round((X - x) * 2) + '|' + Math.round((Z - z) * 2) + '|' + Math.round(g / 1.5); if (seen.has(key)) continue; seen.add(key); if (hitAt((a + X) / 2, (b + Z) / 2, Math.max(c, g), .2) || hitAt(X, Z, g, .2)) continue; q.push([X, Z, g]); }
  }
  return true;
}
// ---- 引擎掛點 --------------------------------------------------------------------------------------------------------
let y0 = 0, warned = 0;
const fail = e => { if (warned++ < 3) XX.logErr && XX.logErr('solid', e); };
SOL.begin = function (P) {   // update() 開頭：主角位置還沒動
  SOL.active = false; if (!SOL.on || !XX.game) return;
  try {
    bodiesNear(P.x, P.z); treesNear(P.x, P.z);
    if (onBody && onBody.b.on && NEAR.indexOf(onBody.b) >= 0 && !P.air && !P.fly && Math.hypot(P.x - onBody.wx, P.z - onBody.wz) < .6) {   // 隨船而行
      const b = onBody.b, lx = onBody.lx + 0, lz = onBody.lz + 0; P.x += b.x + lx * b.c + lz * b.s - onBody.wx; P.z += b.z - lx * b.s + lz * b.c - onBody.wz; const dy = b.yaw - onBody.yaw; if (Math.abs(dy) < .5) P.yaw += dy;
    }
    onBody = null; y0 = P.y; SOL.active = true;
  } catch (e) { fail(e); }
};
SOL.step = function (P, px, pz) {   // 水平移動與原有碰撞之後：從 (px,pz) 分段掃到現在的位置
  if (!SOL.active) return;
  try {
    const dx = P.x - px, dz = P.z - pz, d = Math.hypot(dx, dz); if (d > 8) return; hitF = false;
    if (ghost > 0) { ghost--; if (!hitAt(P.x, P.z, P.y, RAD) && !enclosed(P.x, P.z, P.y)) ghost = 0; return; }
    const n = Math.max(1, Math.ceil(d / .25)); let x = px, z = pz, y = P.y, sx = dx / n, sz = dz / n;
    for (let i = 0; i < n; i++) {
      x += sx; z += sz;
      for (let it = 0; it < 4 && hitAt(x, z, y, RAD); it++) {
        hitF = true; const nx = HITN[0], nz = HITN[1], k = HITN[2] + 1e-3; x += nx * k; z += nz * k;
        let v = P.vx * nx + P.vz * nz; if (v < 0) { P.vx -= v * nx; P.vz -= v * nz; } v = sx * nx + sz * nz; if (v < 0) { sx -= v * nx; sz -= v * nz; }
      }
      const g = ground(x, z, y + STEP); if (g > y) y = g;
    }
    P.x = x; P.z = z; if (y > P.y) P.y = y;
    if (Math.hypot(x - ax0, z - az0) > 4) { ax0 = x; az0 = z; pushT = 0; } else if (hitF && d > .004) { if (++pushT > 150) { pushT = 0; if (enclosed(x, z, y)) ghost = 240; } }
  } catch (e) { fail(e); }
};
SOL.end = function (P) {   // verticalMove() 之後
  if (!SOL.active) return; SOL.active = false;
  try {
    if ((P.air || P.fly) && P.y > y0) {   // 往上：頭撞屋簷、橋底
      let c = 1e9; const h0 = y0 + TALL - .08, h1 = P.y + TALL; for (const s of SETS) c = Math.min(c, setCeil(s, P.x, P.z, h0, h1)); for (const b of NEAR) { const dx = P.x - b.x, dz = P.z - b.z; c = Math.min(c, setCeil(b.shape, dx * b.c - dz * b.s, dx * b.s + dz * b.c, h0 - b.y, h1 - b.y) + b.y); }
      if (c < 1e8) { P.y = Math.max(y0, c - TALL); if (P.vy > 0) P.vy = 0; }
    }
    if (!P.air && !P.fly && NEAR.length) { const g = ground(P.x, P.z, P.y + .3); if (gBody && Math.abs(g - P.y) < .3) { const b = gBody, dx = P.x - b.x, dz = P.z - b.z; onBody = { b, lx: dx * b.c - dz * b.s, lz: dx * b.s + dz * b.c, wx: P.x, wz: P.z, yaw: b.yaw }; } }
  } catch (e) { fail(e); }
};
// 主角專用的地面：只在引擎移動主角的期間回答
XX.groundFns.push(Object.assign(function solidGround(x, z, curY) { if (!SOL.active || !(curY < 1e8)) return null; const y = ground(x, z, curY + STEP); return y > -1e8 ? y : null; }, { label: 'solid:ground' }));
SOL.ground = (x, z, lim) => { const y = ground(x, z, lim); return y > -1e8 ? y : null; };
SOL.blocked = (x, z, y, r) => hitAt(x, z, y, r || RAD);
// 技能位移（衝刺、瞬身）用：與主角行走一致的地面
SOL.heroGround = function (x, z, y) { const a = SOL.active; SOL.active = SOL.on; try { return XX.groundY(x, z, y); } finally { SOL.active = a; } };
SOL._ = { SETS, BODIES };
})();
