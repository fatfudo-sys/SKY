// 12-solid.js — 實體碰撞：直接用畫面上的建築三角面擋住主角、讓主角站得住（屋頂、台基、河堤、橋、船）
//   · 40-arch.js 建完建築網格、99-qingming.js 建完青州場景後，各自把三角面交給 XX.solid.addMesh / addSoup。
//     布幔、垂柳、火焰等軟的東西不收。之後新增或改動建築，碰撞會自動跟著模型走，不必另外擺碰撞盒。
//   · 只作用於主角（引擎 update() 呼叫 begin / step / end）；NPC、妖怪仍用原本的 XX.colliders 與 XX.groundFns，
//     所以人物不會因為頭上有屋簷就被擺到屋頂上。
//   · 移動以 0.25 m 分段掃過，高速御劍、衝刺也不會穿牆；朝上的面可站，斜面高過膝蓋才擋。
//   · 人的中軸線永遠不穿過任何一面：每一小段都先推開、再驗證，驗證不過就貼牆滑或停住（sweep）。別的模組直接改位置（衝刺技）也照樣掃過。
//   · 真的被關住（讀檔落在牆內、船靠上來……）就送回最近站過的安全地方（safe / rescue）；選單的「脫困」用同一條路（unstuck）。
//   · 船：addBody(三角面, 每幀回報位置的函式)。站在行進的船上會跟著船走。
//   API: XX.solid = { addMesh, addSoup, addBody, ground(x,z,lim), blocked(x,z,y,r), heroGround(x,z,y), on, stats }
(() => {
'use strict';
const XX = window.XX; if (!XX) return;
const CELL = 2, STEP = .5, KNEE = .55, HEAD = 1.55, TALL = 1.75, RAD = .28, FLT = 9, THIN = .06, EDGE2 = .035 * .035;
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
SOL.addSoupG = function* (data, stride, soft, label, two) { const [T, n] = yield* soupG(data, stride, soft), s = yield* makeSetG(T, n, label); if (s) { s.two = !!two; SETS.push(s); } SOL.stats.tris += n; return s; };
// [modi] 拿掉一份碰撞：給 addSoupG 的回傳值，或給名字（同名的全拿掉）。回傳拿掉幾份；stats.tris 跟著減
SOL.removeSet = q => { let k = 0; for (let i = SETS.length - 1; i >= 0; i--) { const s = SETS[i]; if (s !== q && !(typeof q === 'string' && s.label === q)) continue; SETS.splice(i, 1); SOL.stats.tris -= s.n; k++; } return k; };
SOL.removeBody = b => { const i = BODIES.indexOf(b); if (i < 0) return false; BODIES.splice(i, 1); for (let k = NEAR.length - 1; k >= 0; k--) if (NEAR[k] === b) NEAR.splice(k, 1); SOL.stats.bodies = BODIES.length; return true; };
// 線段 a→b 有沒有被這幾份碰撞擋住（遠程出手前看一眼牆；會動的門由叫的人自己加）
SOL.segClear = (sets, ax, ay, az, bx, by, bz) => { for (const s of sets) if (setSeg(s, ax, ay, az, bx, by, bz, false) <= 1) return false; return true; };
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
    // 離邊 3.5 公分以內也算踩到：太細的三角面（屋脊尖端）沒有收進來，相鄰兩面之間會有一道縫，剛好走在縫上就掉進屋裡
    if (u < -1e-4 && u * u * d * d > EDGE2 * (vx * vx + vz * vz) || v < -1e-4 && v * v * d * d > EDGE2 * (ux * ux + uz * uz)) continue;
    if (u + v > 1.0001) { const w = u + v - 1, ex = vx - ux, ez = vz - uz; if (w * w * d * d > EDGE2 * (ex * ex + ez * ez)) continue; }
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
// REF：移動時指向上一個確定沒卡住的胸口位置（區域座標）。兩面都擋的面要靠它知道人本來在哪一側；沒有就用查詢點自己
let REF = false, rfx = 0, rfy = 0, rfz = 0;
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
      if ((REF ? gx * (rfx - ax) + gy * (rfy - ay) + gz * (rfz - az) : gx * (x - ax) + gy * ((gy > 0 ? lo : hi) - ay) + gz * (z - az)) < -1e-4 * gh) { if (!s.two) continue; gx = -gx; gy = -gy; gz = -gz; }   // 人在背面
      CLP[0] = ax; CLP[1] = ay; CLP[2] = az; CLP[3] = bx; CLP[4] = by; CLP[5] = bz; CLP[6] = cx; CLP[7] = cy; CLP[8] = cz;
      const m1 = clip(CLP, 3, CLQ, lo, true); if (!m1) continue; const m = clip(CLQ, m1, CLP, hi, false); if (!m) continue;
      let bd = 1e9, qx = 0, qz = 0;
      for (let a = 0; a < m; a++) {
        const b = (a + 1) % m, px = CLP[a * 3], pz = CLP[a * 3 + 2], dx = CLP[b * 3] - px, dz = CLP[b * 3 + 2] - pz, l2 = dx * dx + dz * dz; let t = l2 > 1e-12 ? ((x - px) * dx + (z - pz) * dz) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const ex = x - px - dx * t, ez = z - pz - dz * t, d = ex * ex + ez * ez; if (d < bd) { bd = d; qx = ex; qz = ez; }
      }
      bd = Math.sqrt(bd); if (bd >= r) continue;
      let nx = gx / gh, nz = gz / gh, dp = r - bd; const nq = nx * qx + nz * qz;
      if (nq < -.9 * bd && bd > 1e-3) { if (REF) dp = r + bd; else if (Math.abs(gy) < gh * .2) continue; }   // 中心越過了這一面：推回原來那一側
      else if (bd > .02) { nx = qx / bd; nz = qz / bd; }                                                 // 正面或邊角：沿徑向推開
      if (dp > HITN[2]) { HITN[0] = nx; HITN[1] = nz; HITN[2] = dp; hit = true; }
    }
  }
  return hit;
}

// 線段 a→b 穿過任何一面嗎（steep：只看站不住的陡面）；回傳最近的 t，沒有就是 2
function setSeg(s, ax, ay, az, bx, by, bz, steep) {
  const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz), lo = Math.min(ay, by), hi = Math.max(ay, by); if (x1 < s.x0 || x0 > s.x1 || z1 < s.z0 || z0 > s.z1) return 2;
  const i0 = Math.max(0, Math.floor((x0 - s.x0) / CELL)), i1 = Math.min(s.nx - 1, Math.floor((x1 - s.x0) / CELL)), j0 = Math.max(0, Math.floor((z0 - s.z0) / CELL)), j1 = Math.min(s.nz - 1, Math.floor((z1 - s.z0) / CELL)), T = s.T, L = s.li, dx = bx - ax, dy = by - ay, dz = bz - az; let bt = 2;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (let q = s.st[j * s.nx + i], e = s.st[j * s.nx + i + 1]; q < e; q++) {
    const o = L[q] * FLT, py = T[o + 1], qy = T[o + 4], ry = T[o + 7]; if ((py < lo && qy < lo && ry < lo) || (py > hi && qy > hi && ry > hi)) continue;
    const px = T[o], pz = T[o + 2], ux = T[o + 3] - px, uy = qy - py, uz = T[o + 5] - pz, vx = T[o + 6] - px, vy = ry - py, vz = T[o + 8] - pz, gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
    const det = -(dx * gx + dy * gy + dz * gz); if (det > -1e-9 && det < 1e-9) continue; if (steep && gy * gy >= .33 * (gx * gx + gz * gz)) continue;
    const wx = ax - px, wy = ay - py, wz = az - pz, t = (wx * gx + wy * gy + wz * gz) / det; if (t < 0 || t > 1 || t >= bt) continue;
    const cx = dy * wz - dz * wy, cy = dz * wx - dx * wz, cz = dx * wy - dy * wx, u = (vx * cx + vy * cy + vz * cz) / -det, v = (ux * cx + uy * cy + uz * cz) / det; if (Math.min(u, v) < -1e-5 || u + v > 1.00001) continue; bt = t;
  }
  return bt;
}

// ---- 主角查詢（世界座標；含會動的物體與樹幹）-------------------------------------------------------------------------
const NEAR = [], ATO = { x: 0, y: 0, z: 0, yaw: 0 }; let onBody = null;
function bodiesNear(x, z) {
  NEAR.length = 0; const o = ATO;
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
  const wx = rfx, wy = rfy, wz = rfz;
  for (const b of NEAR) { const dx = x - b.x, dz = z - b.z; if (REF) { const ex = wx - b.x, ez = wz - b.z; rfx = ex * b.c - ez * b.s; rfz = ex * b.s + ez * b.c; rfy = wy - b.y; } if (setHit(b.shape, dx * b.c - dz * b.s, dx * b.s + dz * b.c, lo - b.y, hi - b.y, r)) { const nx = HITN[0], nz = HITN[1]; HITN[0] = nx * b.c + nz * b.s; HITN[1] = -nx * b.s + nz * b.c; h = true; } }
  rfx = wx; rfy = wy; rfz = wz;
  if (TREES) for (const t of TREES) { const dx = x - t.x, dz = z - t.z, R = t.R + r; if (dx > R || dx < -R || dz > R || dz < -R || hi < t.y || lo > t.y + t.h) continue; const d = Math.hypot(dx, dz); if (d < R && d > .01 && R - d > HITN[2]) { HITN[0] = dx / d; HITN[1] = dz / d; HITN[2] = R - d; h = true; } }
  return h;
}
let TREES = null, trX = 1e9, trZ = 1e9, trN = -1, trF = 0;
function treesNear(x, z) {   // 樹幹（引擎的 trees[]）：闊葉粗、細枝與針葉細；小樹苗、竹子不擋
  if (typeof trees === 'undefined') return; if (Math.abs(x - trX) < 1.5 && Math.abs(z - trZ) < 1.5 && trN === trees.length && ++trF < 60) return; trX = x; trZ = z; trN = trees.length; trF = 0; TREES = null;   // 走了 1.5 m 才重找
  for (const t of trees) { const dx = t.x - x, dz = t.z - z; if (dx > 8 || dx < -8 || dz > 8 || dz < -8 || t.s < .55 || (t.type === 1 && Math.floor(t.seed || 0) === 4)) continue; const R = (t.type === 0 ? .36 : t.type === 1 ? .17 : .26) * t.s; if (R < .13) continue; (TREES || (TREES = [])).push({ x: t.x, z: t.z, y: t.y, h: 3 * t.s, R: Math.min(R, 1.6) }); }
}

const anySeg = (ax, ay, az, bx, by, bz, steep) => {
  let t = 2; for (const s of SETS) t = Math.min(t, setSeg(s, ax, ay, az, bx, by, bz, steep));
  for (const b of NEAR) { const px = ax - b.x, pz = az - b.z, qx = bx - b.x, qz = bz - b.z; t = Math.min(t, setSeg(b.shape, px * b.c - pz * b.s, ay - b.y, px * b.s + pz * b.c, qx * b.c - qz * b.s, by - b.y, qx * b.s + qz * b.c, steep)); }
  return t;
};
function ceil(x, z, y0, y1) { let c = 1e9; for (const s of SETS) c = Math.min(c, setCeil(s, x, z, y0, y1)); for (const b of NEAR) { const dx = x - b.x, dz = z - b.z; c = Math.min(c, setCeil(b.shape, dx * b.c - dz * b.s, dx * b.s + dz * b.c, y0 - b.y, y1 - b.y) + b.y); } return c; }
const head = (x, z, y) => ceil(x, z, y + STEP, y + 1.5) > 1e8;   // 站直的空間
const gap = (x, z, y) => ceil(x, z, y + STEP, y + 1.5) - y;           // 頭上還剩多少；已經彎著腰的人只能往比較高的地方去（否則會被斜坡一路頂進上面的樓板）

// ---- 移動：一小段 -----------------------------------------------------------------------------------------------------
// 從確定沒卡住的 (x,z,y) 走 (sx,sz)：推開 → 驗證中軸沒有穿過任何一面、頭上有空間 → 才算數。結果寫進 mX mY mZ
let mX = 0, mY = 0, mZ = 0, nH = 0; const NRM = new Float64Array(12);
function tryStep(x, z, y, sx, sz, keep) {
  let X = x + sx, Z = z + sz, hit = false; REF = true; rfx = x; rfy = y + 1.02; rfz = z; if (!keep) nH = 0;
  for (let it = 0; it < 5 && hitAt(X, Z, y, RAD); it++) { hit = true; const nx = HITN[0], nz = HITN[1], k = HITN[2] + 1e-3; X += nx * k; Z += nz * k; if (!keep && nH < 6) { NRM[nH * 2] = nx; NRM[nH * 2 + 1] = nz; nH++; } }
  REF = false; const g = ground(X, Z, y + STEP), h0 = hAt(X, Z), G = g > y ? g : y, Y = h0 > G ? h0 : G;   // 地形也算：洞壁的坡會把人抬進洞頂
  const low = !head(X, Z, Y); if (low && gap(X, Z, Y) < gap(x, z, y) - 1e-3) return false;
  if (hit || low) for (let h = .56; h < 1.6; h += .23) if (anySeg(x, y + h, z, X, Y + h, Z) <= 1) return false;
  mX = X; mY = G; mZ = Z; return true;
}
// 擠在窄處、推不開的時候：不推，只要離牆不比原來近、中軸不穿面就讓她挪
function tryRaw(x, z, y, sx, sz) {
  const d0 = hitAt(x, z, y, RAD) ? HITN[2] : 0, X = x + sx, Z = z + sz; REF = true; rfx = x; rfy = y + 1.02; rfz = z; const d1 = hitAt(X, Z, y, RAD) ? HITN[2] : 0; REF = false; if (d1 > d0 + 1e-5) return false;
  const g = ground(X, Z, y + STEP), h0 = hAt(X, Z), G = g > y ? g : y, Y = h0 > G ? h0 : G; if (!head(X, Z, Y) && gap(X, Z, Y) < gap(x, z, y) - 1e-3) return false;
  for (let h = .56; h < 1.6; h += .23) if (anySeg(x, y + h, z, X, Y + h, Z) <= 1) return false;
  mX = X; mY = G; mZ = Z; return true;
}
let hitF = false;
function sweep(P, px, pz, y) {
  const dx = P.x - px, dz = P.z - pz, d = Math.hypot(dx, dz), n = Math.max(1, Math.min(60, Math.ceil(d / .2))); let x = px, z = pz, sx = dx / n, sz = dz / n;
  for (let i = 0; i < n; i++) {
    let ok = tryStep(x, z, y, sx, sz); const m = nH;
    for (let k = 0; k < m; k++) { hitF = true; const nx = NRM[k * 2], nz = NRM[k * 2 + 1]; let v = P.vx * nx + P.vz * nz; if (v < 0) { P.vx -= v * nx; P.vz -= v * nz; } if (ok) { v = sx * nx + sz * nz; if (v < 0) { sx -= v * nx; sz -= v * nz; } } }
    if (!ok) {   // 推開之後會穿牆或擠進矮處：改成貼著碰到的面滑，不行就停在原地
      hitF = true; for (let k = 0; k < m && !ok; k++) { const nx = NRM[k * 2], nz = NRM[k * 2 + 1], v = sx * nx + sz * nz, tx = sx - v * nx, tz = sz - v * nz; if (v < 0 && tx * tx + tz * tz > 1e-8 && tryStep(x, z, y, tx, tz, true)) { ok = true; sx = tx; sz = tz; } }
      if (!ok && Math.abs(sx) > 1e-4 && Math.abs(sz) > 1e-4) { if (tryStep(x, z, y, sx, 0, true)) { ok = true; sz = 0; } else if (tryStep(x, z, y, 0, sz, true)) { ok = true; sx = 0; } }
      if (!ok && (sx || sz)) { if (tryRaw(x, z, y, sx, sz)) ok = true; else if (sx && tryRaw(x, z, y, sx, 0)) { ok = true; sz = 0; } else if (sz && tryRaw(x, z, y, 0, sz)) { ok = true; sx = 0; } }
      if (!ok) { P.vx *= .2; P.vz *= .2; break; }
    }
    x = mX; y = mY; z = mZ; if (sx * sx + sz * sz < 1e-10) break;
  }
  P.x = x; P.z = z; if (y > P.y) P.y = y;
}

// ---- 走得出去嗎 --------------------------------------------------------------------------------------------------------
// 從 (x,z,y) 以 0.5 m 一格往外走（可跳上 1.2 m）。1 = 走得到露天處或 25 m 外（屋頂裡的夾層可以有十幾公尺長），或地方有 700 格大（那是洞窟，不是卡住）；2 = 關住了；0 = 還沒算完（分幀）
const BIG = 700, FN = 101, FM = FN >> 1, FL_ = 13, FQ = 800, SEEN = new Uint8Array(FN * FN * FL_), FQX = new Float32Array(FQ * 3), FLO = { h: 0, n: 0, x: 0, z: 0, y: 0, sky: false };
function floodStart(x, z, y) { SEEN.fill(0); FLO.h = 0; FLO.n = 1; FLO.x = x; FLO.z = z; FLO.y = y; FLO.sky = false; FQX[0] = x; FQX[1] = z; FQX[2] = y; SEEN[FM * FN + FM + FN * FN * 6] = 1; }
function floodRun(ms) {
  const F = FLO, t0 = performance.now(); let k0 = 0;
  while (F.h < F.n) {
    if (!(++k0 & 7) && performance.now() - t0 > ms) return 0;
    const o = F.h++ * 3, a = FQX[o], b = FQX[o + 1], c = FQX[o + 2]; if (!F.sky && ceil(a, b, c + 1.02, c + 90) > 1e8) F.sky = true; if (F.sky && F.n > 40 || F.n > BIG) return 1;
    for (let k = 0; k < 4; k++) {
      const X = a + (k === 0 ? .5 : k === 1 ? -.5 : 0), Z = b + (k === 2 ? .5 : k === 3 ? -.5 : 0), i = Math.round((X - F.x) * 2) + FM, j = Math.round((Z - F.z) * 2) + FM; if (i < 0 || j < 0 || i >= FN || j >= FN || F.n >= FQ) return 1;
      const g = Math.max(ground(X, Z, c + 1.2), hAt(X, Z)); if (g > c + 1.2) continue; const l = Math.max(0, Math.min(FL_ - 1, Math.round((g - F.y) / 1.5) + 6)), key = (l * FN + j) * FN + i; if (SEEN[key]) continue;
      const t = Math.max(c, g); if (anySeg(a, t + 1.02, b, X, t + 1.02, Z) <= 1 || hitAt(X, Z, g, .2) || hitAt((a + X) / 2, (b + Z) / 2, t, .2) || !head(X, Z, g)) continue;
      SEEN[key] = 1; const w = F.n++ * 3; FQX[w] = X; FQX[w + 1] = Z; FQX[w + 2] = g;
    }
  }
  return 2;
}
// 格子說「關住了」不一定對（0.5 m 的格子常落在櫃台邊、欄杆旁）：再放一個影子，用真正的走法（sweep：貼牆滑、上台階、跳 1.15 m、往下跳）往八方走。答案同上
const WN = 800, WQ_ = new Float32Array(WN * 3), WSEEN = new Uint8Array(1 << 18), GH = { x: 0, y: 0, z: 0, vx: 0, vz: 0 }, WK = { h: 0, n: 0, d: 0 };
const wkey = (x, z, y) => ((Math.round((x - WQ_[0]) * 1.8) + 64 & 127) << 11) | ((Math.round((z - WQ_[1]) * 1.8) + 64 & 127) << 4) | (Math.round((y - WQ_[2]) / .9) + 8 & 15);
function walkStart(x, z, y) { WSEEN.fill(0); WK.h = WK.d = 0; WK.n = 1; WQ_[0] = x; WQ_[1] = z; WQ_[2] = y; WSEEN[wkey(x, z, y)] = 1; }
function walkRun(ms) {
  const t0 = performance.now(), h0 = hitF;
  try {
    while (WK.h < WK.n) {
      const o = WK.h * 3, x = WQ_[o], z = WQ_[o + 1], y = WQ_[o + 2], far = Math.hypot(x - WQ_[0], z - WQ_[1]);
      if (!WK.d) { if (far > 25 || WK.n > BIG) return 1; if ((far > 2.5 || WK.n > 60) && ceil(x, z, y + 1.02, y + 90) > 1e8) return 1; }
      for (; WK.d < 16; WK.d++) {
        if (performance.now() - t0 > ms) return 0;
        const k = WK.d >> 1, up = WK.d & 1 ? 1.15 : 0, a = k * Math.PI / 4; if (up && ceil(x, z, y + STEP, y + up + 1.5) < 1e8) continue;
        GH.vx = GH.vz = 0; GH.y = y + up; GH.x = x + Math.sin(a) * .6; GH.z = z + Math.cos(a) * .6; sweep(GH, x, z, y + up); if (Math.hypot(GH.x - x, GH.z - z) < .1) continue;
        const h = hAt(GH.x, GH.z), g = Math.max(h, ground(GH.x, GH.z, GH.y + .05)); if (h > y + up + .1 || g < y - 30) continue;
        if (g < y - .6 && anySeg(GH.x, y + up + KNEE, GH.z, GH.x, g + KNEE, GH.z, true) <= 1) continue;
        const key = wkey(GH.x, GH.z, g); if (WSEEN[key] || WK.n >= WN) continue; WSEEN[key] = 1; const w = WK.n++ * 3; WQ_[w] = GH.x; WQ_[w + 1] = GH.z; WQ_[w + 2] = g;
      }
      WK.d = 0; WK.h++;
    }
    return 2;
  } finally { hitF = h0; }
}
function trapped(x, z, y) { bodiesNear(x, z); treesNear(x, z); floodStart(x, z, y); if (floodRun(1e9) !== 2) return false; walkStart(x, z, y); return walkRun(1e9) === 2; }

// ---- 安全的地方與救援 ------------------------------------------------------------------------------------------------
const SAFE = []; let safeT = 0, chk = 0, chkWait = 0, stuckT = 0, sx0 = 0, sy0 = 0, sz0 = 0, airT = 0, warpT = 0, deepT = 0, manualT = -99;
const BIN = new Float32Array(8); let bx0 = 0, by0 = 0, bz0 = 0, tdir = -1;   // 推過的方向
const free = (x, z, y) => !hitAt(x, z, y, .3) && head(x, z, y);
const dry = (x, z, y) => !(waterH(x, z) > y + .3);
// 附近最近的、走得出去的空地（沒有記錄可用時）
function findFree(x, z, y) {
  bodiesNear(x, z); treesNear(x, z);
  for (let r = 1; r <= 40; r += r < 12 ? 1 : 2) for (let k = 0; k < 16; k++) {
    const a = k * PI2 / 16 + r, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, h = hAt(X, Z), g = Math.max(h, ground(X, Z, h + STEP)); if (Math.abs(g - y) > 4 + r * .5 || !dry(X, Z, g) || !free(X, Z, g) || Math.abs(hAt(X + 1, Z) - h) > 1 || Math.abs(hAt(X, Z + 1) - h) > 1) continue;
    if (!trapped(X, Z, g)) return { x: X, z: Z, y: g };
  }
  return null;
}
const PI2 = Math.PI * 2;
function rescue(P, why) {
  if (SOL.noRescue && why !== 'menu') return false;   // 測試用
  let to = null; const x0 = P.x, z0 = P.z, y0 = P.y;
  while (SAFE.length && !to) { const q = SAFE.pop(); if (Math.hypot(q.x - x0, q.z - z0) < 1.2 && Math.abs(q.y - y0) < 1) continue; if (Math.hypot(q.x - x0, q.z - z0) > 160) continue; bodiesNear(q.x, q.z); treesNear(q.x, q.z); if (free(q.x, q.z, q.y)) to = q; }
  if (!to) to = findFree(x0, z0, y0);
  const fx = (x, y, z) => { try { if (XX.xvfx && XX.xvfx.teleportFx) XX.xvfx.teleportFx({ x, y, z }); } catch (e) { /* fx */ } };
  fx(x0, y0, z0);
  if (to) XX.teleport(to.x, to.z, S.cam.yaw, to.y + .05); else XX.respawn();
  P.vx = P.vz = 0; fx(P.x, P.y, P.z); SOL.stats.rescues = (SOL.stats.rescues | 0) + 1; SOL.stats.why = why;
  if (XX.ui && XX.ui.toast) XX.ui.toast(why === 'menu' ? '靈光一閃，你回到了方才的開闊之處' : '進退無路……一縷靈光將你送回方才的開闊之處');
  XX.emit('rescue', why, { x: x0, y: y0, z: z0 }); stuckT = airT = deepT = 0; chk = 0; warpT = 0; return true;
}
// 選單的「脫困」。回傳 { ok, msg }
SOL.unstuck = function (ask) {   // ask：只問可不可以
  const P = S.player, now = performance.now() / 1000, left = Math.ceil(manualT + 20 - now); if (!SOL.on || !P || (XX.player && XX.player.dead)) return { ok: false, msg: '此刻無法脫困' };
  if (P.onRaft) return { ok: false, msg: '船上無須脫困' };
  if (indoors()) { if (!ask) { manualT = now; if (XX.interior.leave) XX.interior.leave(); } return { ok: true, msg: '' }; }   // 屋裡：回到門外
  if (left > 0) return { ok: false, msg: '靈光未復，再等 ' + left + ' 息' };
  const near = b => b && b.alive !== false && Math.hypot(b.x - P.x, b.z - P.z) < 60, E = XX.enemySys; let boss = false;
  try { boss = !!(E && E.inCombat && near(E.boss)) || !!(XX.worldBoss && (XX.worldBoss.engaged === true || typeof XX.worldBoss.engaged === 'function' && XX.worldBoss.engaged())); } catch (e) { boss = false; }
  if (boss && !(P.y < hAt(P.x, P.z) - .5) && !trapped(P.x, P.z, P.y)) return { ok: false, msg: '強敵當前，不可借脫困遁走' };
  if (ask) return { ok: true, msg: '' }; manualT = now; rescue(P, 'menu'); return { ok: true, msg: '' };
};
const indoors = () => !!(XX.interior && XX.interior.active);   // 自成一處的房間（洞府等）有自己的格網碰撞，不歸這裡管
const sumBin = () => { let s = 0; for (let i = 0; i < 8; i++) s += BIN[i]; return s; };
function canStep(P) {   // 牆與地讓不讓走半步？讓：擋她的多半是人或妖，推滿 4 秒才算卡住
  const h0 = hitF; let m = 0; for (let k = 0; k < 8; k++) { GH.vx = GH.vz = 0; GH.y = P.y; GH.x = P.x + Math.sin(k * Math.PI / 4) * .6; GH.z = P.z + Math.cos(k * Math.PI / 4) * .6; sweep(GH, P.x, P.z, P.y); if (Math.hypot(GH.x - P.x, GH.z - P.z) > .35) m++; } hitF = h0; return m >= 2;
}
function watch(P, dt, tried) {   // 每幀：記安全處、看有沒有卡住
  if (indoors()) { chk = 0; stuckT = airT = deepT = 0; return; }
  const ground0 = !P.air && !P.fly && !P.swim;
  // 記錄：腳踏實地、四周不擠、離上一處 3 m 以上；頭頂露天才直接算數（室內與洞裡等走出來再記）
  if (ground0 && (safeT -= dt) < 0) {
    safeT = .5; const q = SAFE[SAFE.length - 1];
    if ((!q || Math.hypot(P.x - q.x, P.z - q.z) > 3) && dry(P.x, P.z, P.y) && P.y > hAt(P.x, P.z) - .3 && ceil(P.x, P.z, P.y + 1.02, P.y + 90) > 1e8 && free(P.x, P.z, P.y)) { if (SAFE.length > 7) SAFE.shift(); SAFE.push({ x: P.x, z: P.z, y: P.y }); }
  }
  // 地底下、而且腳下沒有任何一面
  if (P.y < hAt(P.x, P.z) - .8 && !P.swim && ground(P.x, P.z, P.y + STEP) < P.y - 1.5) { if ((deepT += dt) > .5) return rescue(P, 'below'); } else deepT = 0;
  // 懸在半空下不去也動不了
  if (P.air && Math.abs(P.y - sy0) < .3 && Math.hypot(P.x - sx0, P.z - sz0) < .6) { if ((airT += dt) > 1.6) return rescue(P, 'hang'); } else airT = 0;
  // 朝三個以上不相鄰的方向各推過都一動也不動：不管哪裡算出來走得通，就是卡住了
  if (Math.hypot(P.x - bx0, P.z - bz0) > .25 || Math.abs(P.y - by0) > .5) { bx0 = P.x; by0 = P.y; bz0 = P.z; BIN.fill(0); }
  else if (tried && tdir >= 0) { BIN[tdir] += dt; let n = 0, last = -9; for (let i = 0; i < 8; i++) if (BIN[i] > .25 && i - last > 1 && !(i === 7 && BIN[0] > .25)) { n++; last = i; } if (n >= 3 && (sumBin() > 4 || !canStep(P))) { BIN.fill(0); return rescue(P, 'stuck'); } }
  if (Math.hypot(P.x - sx0, P.z - sz0) > .6 || Math.abs(P.y - sy0) > 2) { sx0 = P.x; sy0 = P.y; sz0 = P.z; stuckT = 0; if (chk & 1) chk = 0; } else if (tried) stuckT += dt;
  if (chkWait > 0) chkWait -= dt;
  if (warpT > 0 && (warpT -= dt) <= 0 && !chk) { chk = 2; floodStart(P.x, P.z, P.y); }                 // 剛被放到這裡（讀檔、傳送、重生）：看一次是不是落在牆裡
  if (!chk && stuckT > 1.5 && chkWait <= 0) { chk = 1; floodStart(P.x, P.z, P.y); }                    // 推了 1.5 秒沒有移動
  if (chk) { let r = chk < 3 ? floodRun(.4) : walkRun(.6); if (r === 2 && chk < 3) { chk += 2; walkStart(P.x, P.z, P.y); r = 0; } if (r) { chk = 0; if (r === 2) return rescue(P, 'closed'); stuckT = 0; chkWait = 3; } }
}

// ---- 引擎掛點 --------------------------------------------------------------------------------------------------------
let y0 = 0, warned = 0, warp = true, lfx = 0, lfy = 0, lfz = 0, lff = -9, tried = false;
const fail = e => { if (warned++ < 3) XX.logErr && XX.logErr('solid', e); };
// 傳送：給了高度就連畫出來的屋面、平台也算數（以前只認地形與手放的面，存檔在屋頂上，讀回來人就在屋裡）
{ const tp = XX.teleport; XX.teleport = function (x, z, yaw, y) { const P = S.player; if (P && Math.hypot(x - P.x, z - P.z) > 60) SAFE.length = 0; warp = true; const r = tp.apply(this, arguments);
  if (y != null && isFinite(y) && SOL.on) try { bodiesNear(P.x, P.z); const g = ground(P.x, P.z, +y + STEP); if (g > P.y) P.y = g; } catch (e) { fail(e); } return r; }; }
SOL.begin = function (P) {   // update() 開頭：主角位置還沒動
  SOL.active = false; if (!SOL.on || !XX.game) return;
  try {
    bodiesNear(P.x, P.z); treesNear(P.x, P.z);
    if (onBody && onBody.b.on && NEAR.indexOf(onBody.b) >= 0 && !P.air && !P.fly && Math.hypot(P.x - onBody.wx, P.z - onBody.wz) < .6) {   // 隨船而行
      const b = onBody.b, lx = onBody.lx + 0, lz = onBody.lz + 0; P.x += b.x + lx * b.c + lz * b.s - onBody.wx; P.z += b.z - lx * b.s + lz * b.c - onBody.wz; const dy = b.yaw - onBody.yaw; if (Math.abs(dy) < .5) P.yaw += dy;
      warp = warp && warpT > 0; lfx = P.x; lfz = P.z;
    }
    onBody = null; SOL.active = true;
    // 上一幀結束後，別的模組（衝刺技、岩壁推擠）直接改了位置：從上一幀的位置掃過來
    const mv = Math.hypot(P.x - lfx, P.z - lfz);
    if (warp || lff < XX.frame - 2 || mv > 8 || Math.abs(P.y - lfy) > 6) { warp = false; warpT = .4; sx0 = P.x; sy0 = P.y; sz0 = P.z; stuckT = 0; chk = 0; }
    else if (mv > 1e-3) { const tx = P.x, tz = P.z, ty = P.y; sweep(P, lfx, lfz, lfy); if (Math.hypot(P.x - tx, P.z - tz) > .1 && !P.air && !P.fly) P.y = Math.max(lfy, ground(P.x, P.z, lfy + STEP)); else if (P.y < ty) P.y = ty; }
    y0 = P.y;
  } catch (e) { fail(e); }
};
SOL.step = function (P, px, pz) {   // 水平移動與原有碰撞之後：從 (px,pz) 分段掃到現在的位置
  if (!SOL.active) return;
  try { hitF = false; { const dx = P.x - px, dz = P.z - pz; tried = dx * dx + dz * dz > 1.6e-5; tdir = tried ? Math.round(Math.atan2(dx, dz) / (Math.PI / 4)) & 7 : -1; } sweep(P, px, pz, P.y); if (!tried && !P.lock) { const k = S.keys; tried = k.has('KeyW') || k.has('KeyA') || k.has('KeyS') || k.has('KeyD') || (typeof VPAD !== 'undefined' && VPAD.act && VPAD.m > .3); } } catch (e) { fail(e); }
};
SOL.end = function (P) {   // verticalMove() 之後
  if (!SOL.active) return;
  try {
    if ((P.air || P.fly) && P.y > y0) {   // 往上：頭撞屋簷、橋底
      const c = ceil(P.x, P.z, y0 + 1.02, P.y + TALL); if (c < 1e8) { P.y = Math.max(y0, c - TALL); if (P.vy > 0) P.vy = 0; }
    } else if (P.y < y0 - 1e-3) {         // 往下：站不住的陡面（陡屋頂、斜柱）也不能穿過去，貼著滑下來
      const t = anySeg(P.x, y0 + KNEE, P.z, P.x, P.y + KNEE - .02, P.z, true); if (t <= 1) { P.y = Math.min(y0, y0 + (P.y - y0) * t + .03); if (!P.fly) P.air = true; P.vy = Math.max(P.vy, -3); }
    }
    if (!P.air && !P.fly && NEAR.length) { const g = ground(P.x, P.z, P.y + .3); if (gBody && Math.abs(g - P.y) < .3) { const b = gBody, dx = P.x - b.x, dz = P.z - b.z; onBody = { b, lx: dx * b.c - dz * b.s, lz: dx * b.s + dz * b.c, wx: P.x, wz: P.z, yaw: b.yaw }; } }
    SOL.active = false; lfx = P.x; lfy = P.y; lfz = P.z; lff = XX.frame;
    if (XX.state === 'play' && !(XX.player && XX.player.dead)) { watch(P, Math.min(.1, XX.dt || .016), tried); if (warp) { lff = -9; } }
  } catch (e) { SOL.active = false; fail(e); }
};
SOL.resetHero = () => { warp = true; SAFE.length = 0; };
// 主角專用的地面：只在引擎移動主角的期間回答
XX.groundFns.push(Object.assign(function solidGround(x, z, curY) { if (!SOL.active || !(curY < 1e8)) return null; const y = ground(x, z, curY + STEP); return y > -1e8 ? y : null; }, { label: 'solid:ground' }));
SOL.ground = (x, z, lim) => { const y = ground(x, z, lim); return y > -1e8 ? y : null; };
SOL.blocked = (x, z, y, r) => hitAt(x, z, y, r || RAD);
// 技能位移（衝刺、瞬身）用：與主角行走一致的地面
SOL.heroGround = function (x, z, y) { const a = SOL.active; SOL.active = SOL.on; try { return XX.groundY(x, z, y); } finally { SOL.active = a; } };
SOL._ = { SETS, BODIES, SAFE, rescue, findFree, trapped, setCeil, setGround, setSeg };

// ======================================================================================================================
// 鏡頭用的查詢（50-player.js 每幀呼叫幾次；迴圈裡不配置記憶體）
//   SOL.camNear(x,y,z,R)                 每幀一次：收好附近會動的物體、大石、粗樹幹
//   SOL.sweep(ax,ay,az, bx,by,bz, r)     半徑 r 的球由 a 走到 b，回傳走得到的比例 0..1。起點半徑由小長大（主角貼牆時不會一開始就卡住）。
//                                        擋：建築與船的三角面（兩面都擋）、地形、水面、長出來的岩壁、大石、粗樹幹。
//                                        不擋：細柱、欄杆、燈籠這類小東西（small()），除非它們密密排成一片牆。
//   SOL.camPush(p, r)                    p 太靠近細柱時往旁邊推開（原地改 p）
// ======================================================================================================================
const SLIM = .5;                        // 小於這個粗細（公尺）的獨立物件不拉鏡頭
const Q = { ax: 0, ay: 0, az: 0, dx: 0, dy: 0, dz: 0, l: 0, r: 0, t: 0, slim: 0, far: -1, fb: -1, first: 1e9 };   // 目前這一次掃描：起點、單位方向、長度、半徑、目前最近的撞點
let cpx = 0, cpy = 0, cpz = 0;          // near2() 找到的最近點
// 點到三角面最近距離的平方（Ericson）
function near2(T, o, px, py, pz) {
  const ax = T[o], ay = T[o + 1], az = T[o + 2], ux = T[o + 3] - ax, uy = T[o + 4] - ay, uz = T[o + 5] - az, vx = T[o + 6] - ax, vy = T[o + 7] - ay, vz = T[o + 8] - az, wx = px - ax, wy = py - ay, wz = pz - az;
  const d1 = ux * wx + uy * wy + uz * wz, d2 = vx * wx + vy * wy + vz * wz, uu = ux * ux + uy * uy + uz * uz, vv = vx * vx + vy * vy + vz * vz, uv = ux * vx + uy * vy + uz * vz; let b = 0, c = 0;
  if (d1 <= 0 && d2 <= 0) { b = 0; c = 0; } else {
    const d3 = d1 - uu, d4 = d2 - uv; if (d3 >= 0 && d4 <= d3) { b = 1; c = 0; } else {
      const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { b = d1 / (d1 - d3); c = 0; } else {
        const d5 = d1 - uv, d6 = d2 - vv; if (d6 >= 0 && d5 <= d6) { b = 0; c = 1; } else {
          const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { b = 0; c = d2 / (d2 - d6); } else {
            const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { c = (d4 - d3) / ((d4 - d3) + (d5 - d6)); b = 1 - c; } else { const k = 1 / (va + vb + vc); b = vb * k; c = vc * k; }
          }
        }
      }
    }
  }
  cpx = ax + ux * b + vx * c; cpy = ay + uy * b + vy * c; cpz = az + uz * b + vz * c; const ex = px - cpx, ey = py - cpy, ez = pz - cpz; return ex * ex + ey * ey + ez * ez;
}
// 這一面屬於小東西嗎？第一次撞到時才沿著共用的頂點把整個物件找出來，量「表面積 ÷ (π × 長度)」＝大約的直徑；答案記在每面一格的表裡
const ST = new Int32Array(512), RD = new Float64Array(5);
function small(s, t0) {
  const M = s.cam || (s.cam = new Uint8Array(s.n)); if (M[t0]) return M[t0] === 1;
  const T = s.T; let n = 1, h = 0, area = 0, nx = 0, ny = 0, nz = 0, x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, big = false; ST[0] = t0; M[t0] = 2;
  while (h < n && !big) {
    const o = ST[h++] * FLT, ux = T[o + 3] - T[o], uy = T[o + 4] - T[o + 1], uz = T[o + 5] - T[o + 2], vx = T[o + 6] - T[o], vy = T[o + 7] - T[o + 1], vz = T[o + 8] - T[o + 2];
    const ax = uy * vz - uz * vy, ay = uz * vx - ux * vz, az = ux * vy - uy * vx; nx += ax; ny += ay; nz += az; area += .5 * Math.sqrt(ax * ax + ay * ay + az * az); if (area > 14) { big = true; break; }
    for (let k = 0; k < 9 && !big; k += 3) {
      const x = T[o + k], y = T[o + k + 1], z = T[o + k + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
      const c = Math.floor((z - s.z0) / CELL) * s.nx + Math.floor((x - s.x0) / CELL);
      for (let q = s.st[c], e = s.st[c + 1]; q < e; q++) { const t = s.li[q]; if (M[t]) continue; const p = t * FLT;
        if ((Math.abs(T[p] - x) < .002 && Math.abs(T[p + 1] - y) < .002 && Math.abs(T[p + 2] - z) < .002) || (Math.abs(T[p + 3] - x) < .002 && Math.abs(T[p + 4] - y) < .002 && Math.abs(T[p + 5] - z) < .002) || (Math.abs(T[p + 6] - x) < .002 && Math.abs(T[p + 7] - y) < .002 && Math.abs(T[p + 8] - z) < .002)) { if (n >= 512) { big = true; break; } M[t] = 2; ST[n++] = t; } }
    }
  }
  area += .5 * Math.sqrt(nx * nx + ny * ny + nz * nz);                                             // 單面的板：法線加起來不是零，另一面也要算
  const slim = !big && area < Math.PI * SLIM * Math.max(.25, Math.hypot(x1 - x0, y1 - y0, z1 - z0));
  if (slim) for (let i = 0; i < n; i++) M[ST[i]] = 1; else if (big) for (let i = 1; i < n; i++) if (i >= h) M[ST[i]] = 0;       // 沒走完的留給下一次自己判斷
  return slim;
}
// 掃過的格子：一列一列走，每列只看線段（加半徑）經過的那幾格。mode 0 = 球掃描（略過小東西），1 = 細射線（全部都算）
const SEENT = new Int32Array(256), SEENQ = new Int32Array(256); let seenId = 0;
function sweepSet(s, ax, ay, az, dx, dy, dz, l, r, mode) {
  const bx = ax + dx * l, bz = az + dz * l; if ((ax < bx ? bx : ax) < s.x0 - r || (ax < bx ? ax : bx) > s.x1 + r || (az < bz ? bz : az) < s.z0 - r || (az < bz ? az : bz) > s.z1 + r) return;
  const T = s.T, L = s.li, id = ++seenId; let e0 = (az < bz ? az : bz) - r, e1 = (az < bz ? bz : az) + r; const j0 = Math.max(0, Math.floor((e0 - s.z0) / CELL)), j1 = Math.min(s.nz - 1, Math.floor((e1 - s.z0) / CELL));
  const y0 = Math.min(ay, ay + dy * l) - r, y1 = Math.max(ay, ay + dy * l) + r, xa = (ax < bx ? ax : bx) - r, xb = (ax < bx ? bx : ax) + r, up = dz >= 0;
  for (let jj = j0; jj <= j1; jj++) {
    const j = up ? jj : j0 + j1 - jj; let u0 = 0, u1 = Q.t;                                     // 這一列裡線段的範圍
    if (dz > 1e-5 || dz < -1e-5) { const za = s.z0 + j * CELL - r, k0 = (za - az) / dz, k1 = (za + CELL + 2 * r - az) / dz; u0 = Math.max(0, k0 < k1 ? k0 : k1); u1 = Math.min(Q.t, k0 < k1 ? k1 : k0); if (u0 > u1) continue; }
    const p0 = ax + dx * u0, p1 = ax + dx * u1, i0 = Math.max(0, Math.floor(((p0 < p1 ? p0 : p1) - r - s.x0) / CELL)), i1 = Math.min(s.nx - 1, Math.floor(((p0 < p1 ? p1 : p0) + r - s.x0) / CELL));
    for (let i = i0; i <= i1; i++) { const c = j * s.nx + i;
      for (let q = s.st[c], e = s.st[c + 1]; q < e; q++) {
        const t = L[q], o = t * FLT, h = t & 255; if (SEENT[h] === t && SEENQ[h] === id) continue; SEENT[h] = t; SEENQ[h] = id;
        const ty = T[o + 1], by = T[o + 4], cy = T[o + 7]; if ((ty < y0 && by < y0 && cy < y0) || (ty > y1 && by > y1 && cy > y1)) continue;
        const tx = T[o], tz = T[o + 2], qx = T[o + 3], qz = T[o + 5], cx = T[o + 6], cz = T[o + 8]; if ((tx < xa && qx < xa && cx < xa) || (tx > xb && qx > xb && cx > xb) || (tz < e0 && qz < e0 && cz < e0) || (tz > e1 && qz > e1 && cz > e1)) continue;
        const ux = qx - tx, uy = by - ty, uz = qz - tz, vx = cx - tx, vy = cy - ty, vz = cz - tz, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.sqrt(nx * nx + ny * ny + nz * nz), h0 = (nx * (ax - tx) + ny * (ay - ty) + nz * (az - tz)) / nl, hv = (nx * dx + ny * dy + nz * dz) / nl, h1 = h0 + hv * Q.t;
        if ((h0 > r && h1 > r) || (h0 < -r && h1 < -r)) continue;                                // 整段都離這個平面夠遠
        if (mode) {                                                                              // 細射線
          if (hv < 1e-7 && hv > -1e-7) continue; const k = -h0 / hv; if (k < 0 || k >= Q.t) continue; if (near2(T, o, ax + dx * k, ay + dy * k, az + dz * k) < 1e-6) Q.t = k; continue;
        }
        // 球：每步只前進「離三角面還有多遠」那麼多，不會跨過去
        let k = 0, d = Math.sqrt(near2(T, o, ax, ay, az)); const r0 = Math.min(.06, d * .9), ah = h0 < 0 ? -h0 : h0; let hit = d < 1e-4;
        if (ah > r + .3 && (k = Math.min((ah - r) / Math.max(1e-6, hv < 0 ? -hv : hv), Q.t)) > 0) d = Math.sqrt(near2(T, o, ax + dx * k, ay + dy * k, az + dz * k));
        for (let it = 0; it < 40 && k < Q.t; it++) { const rr = Math.min(r, r0 + k * .5), g = d - rr; if (g < .004) { hit = true; break; } k += rr < r ? g * .667 : g; if (k >= Q.t) break; d = Math.sqrt(near2(T, o, ax + dx * k, ay + dy * k, az + dz * k)); }
        if (hit && k < Q.t) { if (small(s, t)) { Q.slim = 1; if (k < Q.first) Q.first = k; if (Q.far < 0 || k > Q.fb + .6 || k > Q.far + 1) Q.far = Q.fb = k; else if (k > Q.far - .6) { if (k < Q.far) Q.far = k; if (k > Q.fb) Q.fb = k; } } else Q.t = k; }
      }
    }
  }
}
function sweepAll(ax, ay, az, dx, dy, dz, l, r, mode) {
  for (let i = 0; i < SETS.length; i++) if (!SETS[i].nocam) sweepSet(SETS[i], ax, ay, az, dx, dy, dz, l, r, mode);
  for (let i = 0; i < CNB; i++) { const b = CB[i], x = ax - b.cx, z = az - b.cz; sweepSet(b.shape, x * b.cc - z * b.cs, ay - b.cy, x * b.cs + z * b.cc, dx * b.cc - dz * b.cs, dy, dx * b.cs + dz * b.cc, l, r, mode); }
}
// ---- 附近的物體、大石、粗樹幹 ----
const CB = []; let CNB = 0; const AT = { x: 0, y: 0, z: 0, yaw: 0 }, RK = new Float32Array(48 * 8), TK = new Float32Array(64 * 5); let nRK = 0, nTK = 0, gx = 1e9, gz = 1e9, gf = 0;
const TR = t => (t.type === 0 ? .36 : t.type === 1 ? .17 : .26) * t.s;
SOL.camNear = function (x, y, z, R) {
  CNB = 0; for (let i = 0; i < BODIES.length; i++) { const b = BODIES[i]; if (!b.on) continue; let ok = false; try { ok = b.at(AT) !== false; } catch (e) { ok = false; } if (!ok || Math.abs(AT.x - x) > b.r + R || Math.abs(AT.z - z) > b.r + R) continue; b.cx = AT.x; b.cy = AT.y; b.cz = AT.z; b.cc = Math.cos(AT.yaw); b.cs = Math.sin(AT.yaw); CB[CNB++] = b; }
  if (Math.abs(x - gx) < 2 && Math.abs(z - gz) < 2 && ++gf < 40) return; gx = x; gz = z; gf = 0; nRK = nTK = 0; const W = 24;
  if (typeof rockList === 'function') { const L = rockList(); for (let i = 0; i < L.length && nRK < 48; i++) { const k = L[i]; if (k.r < .8 || Math.abs(k.x - x) > W + k.r * 2 || Math.abs(k.z - z) > W + k.r * 2) continue; const g = rockGeom(k), o = nRK++ * 8; RK[o] = k.x; RK[o + 1] = k.y; RK[o + 2] = k.z; RK[o + 3] = Math.cos(k.rot); RK[o + 4] = Math.sin(k.rot); RK[o + 5] = g.sx * .84; RK[o + 6] = g.sy * .68; RK[o + 7] = g.sz * .84; } }
  if (typeof trees !== 'undefined') for (let i = 0; i < trees.length && nTK < 64; i++) { const t = trees[i]; if (Math.abs(t.x - x) > W || Math.abs(t.z - z) > W || (t.type === 1 && Math.floor(t.seed || 0) === 4)) continue; const r = Math.min(TR(t), 1.6); if (r < .16) continue; const o = nTK++ * 5; TK[o] = t.x; TK[o + 1] = t.y - .5; TK[o + 2] = t.z; TK[o + 3] = t.y + 3 * t.s; TK[o + 4] = r; }
};
function sweepRound(ax, ay, az, dx, dy, dz, r) {   // 大石＝橢球，粗樹幹＝直立圓柱
  for (let i = 0; i < nRK; i++) {
    const o = i * 8, x = ax - RK[o], y = ay - RK[o + 1], z = az - RK[o + 2], c = RK[o + 3], s = RK[o + 4], sx = 1 / (RK[o + 5] + r), sy = 1 / (RK[o + 6] + r), sz = 1 / (RK[o + 7] + r);
    const px = (c * x - s * z) * sx, py = y * sy, pz = (s * x + c * z) * sz, vx = (c * dx - s * dz) * sx, vy = dy * sy, vz = (s * dx + c * dz) * sz, C = px * px + py * py + pz * pz - 1, B = px * vx + py * vy + pz * vz; if (C <= 0 || B >= 0) continue;
    const A = vx * vx + vy * vy + vz * vz, D = B * B - A * C; if (D <= 0) continue; const t = (-B - Math.sqrt(D)) / A; if (t < Q.t) Q.t = t;
  }
  for (let i = 0; i < nTK; i++) {
    const o = i * 5, R = TK[o + 4]; if (R * 2 < SLIM + .2) continue; const x = ax - TK[o], z = az - TK[o + 2], q = R + r, C = x * x + z * z - q * q, B = x * dx + z * dz, A = dx * dx + dz * dz; if (C <= 0 || B >= 0 || A < 1e-6) continue;
    const D = B * B - A * C; if (D <= 0) continue; const t = (-B - Math.sqrt(D)) / A, y = ay + dy * t; if (t < Q.t && y > TK[o + 1] && y < TK[o + 3]) Q.t = t;
  }
}
// 地形、水面、岩壁
const hNear = (x, z, e) => { return Math.max(hAt(x + e, z), hAt(x - e, z), hAt(x, z + e), hAt(x, z - e)); };
function sweepLand(ax, ay, az, dx, dy, dz, l) {
  const h0 = ay - hAt(ax, az), wet = typeof waterH === 'function' && ay > waterH(ax, az), rock = XX.cliff && XX.cliff.live() && XX.cliff.skin && XX.cliff.air; if (h0 < 0) return;
  const e0 = ay > hNear(ax, az, .22) ? .22 : ay > hNear(ax, az, .1) ? .1 : ay > hNear(ax, az, .02) + .06 ? .02 : 0;
  const f = (k) => { const x = ax + dx * k, y = ay + dy * k, z = az + dz * k; let g = y - hAt(x, z); if (g < 3) g = y - hNear(x, z, Math.min(.22, e0 + k * .1)); if (wet && g < 9) { const w = waterH(x, z); if (w > -900 && y - w < g) g = y - w; } return g - Math.min(.3, h0 * .8, .05 + k * .4); };
  let k = 0, p = 0; while (k < Q.t) { const g = f(k); if (g < 0) { let a = p, b = k; for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if (f(m) < 0) b = m; else a = m; } Q.t = Math.min(Q.t, a); break; } p = k; k += Math.max(.14, Math.min(1.2, g * .55)); if (k > Q.t && p < Q.t - .02) k = Q.t - 1e-3; else if (k >= Q.t) break; }
  if (rock) { const e = Math.min(.24, XX.cliff.air(ax, ay, az) * .8); if (e > 0) for (k = p = 0; k < Q.t;) { const a = XX.cliff.air(ax + dx * k, ay + dy * k, az + dz * k); if (a < e) { let u = p, v = k; for (let i = 0; i < 4; i++) { const m = (u + v) / 2; if (XX.cliff.air(ax + dx * m, ay + dy * m, az + dz * m) < e) v = m; else u = m; } Q.t = Math.min(Q.t, u); break; } p = k; k += Math.max(.2, Math.min(1.6, a * .7)); if (k > Q.t && p < Q.t - .02) k = Q.t - 1e-3; else if (k >= Q.t) break; } }
}
SOL.sweep = function (ax, ay, az, bx, by, bz, r) {
  const x = bx - ax, y = by - ay, z = bz - az, l = Math.sqrt(x * x + y * y + z * z); if (!(l > 1e-4)) return 1; const dx = x / l, dy = y / l, dz = z / l; Q.t = l; Q.slim = 0; Q.far = Q.fb = -1; Q.first = 1e9; SOL.slimAt = -1; SOL.slimFirst = 1e9;
  try {
    if (SOL.on) sweepAll(ax, ay, az, dx, dy, dz, l, r, 0); sweepRound(ax, ay, az, dx, dy, dz, r); sweepLand(ax, ay, az, dx, dy, dz, l);
    if (Q.slim) {                                                                                // 只有小東西擋著：上下左右 0.36 m 也都被擋，才是一片牆（木柵、板壁）
      const t0 = Q.t, hl = Math.sqrt(dx * dx + dz * dz) || 1, sx = -dz / hl * .36, sz = dx / hl * .36; let n = 0, far = 0, first = 1e9, mid = 0;
      for (let g = 0; g < 2 && n < 4; g++) {                                                       // 先由頭看；不是牆再只看鏡頭前最後那一件（薄板、矮石台）
        const m = g ? Q.far - .6 : 0; if (g && m < .4) break; n = 0; far = 0; first = 1e9; const X = ax + dx * m, Y = ay + dy * m, Z = az + dz * m, tl = t0 - m;
        for (let k = 0; k < 5; k++) { const s = k === 1 ? 1 : k === 2 ? -1 : 0, v = k === 3 ? .36 : k === 4 ? -.36 : 0, qf = Q.far, qb = Q.fb, q1 = Q.first; Q.t = tl; sweepAll(X + sx * s, Y + v, Z + sz * s, dx, dy, dz, tl, .001, 1); Q.far = qf; Q.fb = qb; Q.first = q1; if (Q.t < tl - .01) { n++; RD[k] = Q.t; far = Math.max(far, m + Q.t); first = Math.min(first, m + Q.t); } else if (k < 3 || k - n > 0) break; else RD[k] = -1; }
        if (n >= 4 && (far - first > 2.5 || Math.abs(RD[1] + RD[2] - 2 * RD[0]) > .5 || (n > 4 && Math.abs(RD[3] + RD[4] - 2 * RD[0]) > .5))) n = 0;                 // 深淺不成一個平面＝前後幾根柱子，不是牆
        if (n >= 4) mid = m + RD[0];
      }
      Q.t = n >= 4 ? Math.max(.1, Math.min(t0, mid - r - .2 - (far - first) * .25)) : t0;
    }
    if (Q.far >= Q.t) { const t = Q.t; Q.far = Q.fb = -1; Q.first = 1e9; sweepAll(ax, ay, az, dx, dy, dz, t, r, 0); Q.t = t; }   // 最後那件其實在牆的後面：只算到牆為止的
  } catch (e) { fail(e); }
  SOL.slimAt = Q.far; SOL.slimFirst = Q.first;                                                    // 最靠近鏡頭的細柱（正面）在多遠的地方（沒有就 −1）；第一件在多遠
  return Math.max(0, Math.min(1, Q.t / l));
};
function pushSet(s, p, r, x, y, z, b) {
  if (x < s.x0 - r || x > s.x1 + r || z < s.z0 - r || z > s.z1 + r) return; const i0 = Math.max(0, Math.floor((x - r - s.x0) / CELL)), i1 = Math.min(s.nx - 1, Math.floor((x + r - s.x0) / CELL)), j0 = Math.max(0, Math.floor((z - r - s.z0) / CELL)), j1 = Math.min(s.nz - 1, Math.floor((z + r - s.z0) / CELL)), T = s.T;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = j * s.nx + i; for (let q = s.st[c], e = s.st[c + 1]; q < e; q++) {
    const t = s.li[q], o = t * FLT; if ((T[o + 1] < y - r && T[o + 4] < y - r && T[o + 7] < y - r) || (T[o + 1] > y + r && T[o + 4] > y + r && T[o + 7] > y + r) || (T[o] < x - r && T[o + 3] < x - r && T[o + 6] < x - r) || (T[o] > x + r && T[o + 3] > x + r && T[o + 6] > x + r)) continue;
    const d2 = near2(T, o, x, y, z); if (d2 >= r * r || d2 >= PD) continue; PD = d2; const ex = x - cpx, ey = y - cpy, ez = z - cpz; PX = b ? ex * b.cc + ez * b.cs : ex; PY = ey; PZ = b ? -ex * b.cs + ez * b.cc : ez; } }
}
let PD = 0, PX = 0, PY = 0, PZ = 0;
SOL.camPush = function (p, r) {
  if (!SOL.on) return false; let any = false;
  try {
    for (let k = 0; k < 4; k++) {                                                                // 陡壁（地形）：四個方向各看一眼
      const sx = k === 0 ? 1 : k === 1 ? -1 : 0, sz = k === 2 ? 1 : k === 3 ? -1 : 0; if (hAt(p[0] + sx * r, p[2] + sz * r) < p[1] || hAt(p[0], p[2]) > p[1]) continue;
      let a = 0, b = r; for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if (hAt(p[0] + sx * m, p[2] + sz * m) > p[1]) b = m; else a = m; } p[0] -= sx * (r - a); p[2] -= sz * (r - a); any = true;
    }
    for (let it = 0; it < 3; it++) {
      PD = 1e9; for (let i = 0; i < SETS.length; i++) if (!SETS[i].nocam) pushSet(SETS[i], p, r, p[0], p[1], p[2], null); for (let i = 0; i < CNB; i++) { const b = CB[i], x = p[0] - b.cx, z = p[2] - b.cz; pushSet(b.shape, p, r, x * b.cc - z * b.cs, p[1] - b.cy, x * b.cs + z * b.cc, b); }
      for (let i = 0; i < nTK; i++) { const o = i * 5, R = TK[o + 4], x = p[0] - TK[o], z = p[2] - TK[o + 2], q = R + r; if (p[1] > TK[o + 3] || x * x + z * z >= q * q) continue; const d = Math.sqrt(x * x + z * z), g = Math.max(.02, d - R); if (g * g < PD) { PD = g * g; PX = x / (d || 1) * g; PY = 0; PZ = z / (d || 1) * g; } }
      if (PD > 1e8) return any; const d = Math.sqrt(PD) || 1e-3, k = (r - d + .002) / d; if (r - d < .002) return any; p[0] += PX * k; p[1] += PY * k; p[2] += PZ * k; any = true;
    }
  } catch (e) { fail(e); }
  return any;
};
})();
