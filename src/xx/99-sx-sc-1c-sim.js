// 99-sx-sc-1c-sim.js — 獸群的模擬與接口 SC.herd（H）。座標全部是樓層座標：+z 是關外，牠們往 −z 跑。
//   · 每隻獸就是幾條長陣列裡的一格，不是敵人；格子表找鄰居；沒有開始（H.start）就什麼都不做。
//   · 沒有誰會死：打中了翻滾、爬起來、甩一甩、往谷外跑、淡掉。
const XX = window.XX, KIT = XX && XX.mobKit, SC = XX && XX.shouchao, BO = SC && SC.herdBody; if (!BO || !BO.gait) return;
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, sqrt = Math.sqrt, hyp = Math.hypot, floor = Math.floor;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => x < a ? a : x > b ? b : x, fr = x => x - floor(x), sst = KIT.math.sst, wrap = a => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
const KN = BO.kinds, KK = KN.map(k => BO.K[k]), MAX = 500, { WALL, RISE, YAW, HIT } = BO.gait;
// 狀態
const RUN = 1, MILL = 2, RAM = 3, CLIMB = 4, TUMBLE = 5, FLEE = 6;
const T = {
  gateZ: -10.3, gateW: 2.7, tunX: 3.45,              // 閘在哪裡（門洞裡面）、站得下撞門的半寬、門洞半寬
  towZ: -6.2, towX: 12.6, wallZ: -8.5, wallX: 41,    // 城樓段的牆面與半寬、兩邊的牆面與牆的半長
  ram: 5, ramGap: [.5, 2.2],                         // 同時幾隻在撞、撞一下歇幾秒
  boost: 1, red: 0,                                  // 跑快幾倍（鼓）、眼睛紅多少（0…1）
  far: 122, dust: 1, fade: 1.1, climb: 2.7, noise: 1,
  big: 1.18,                                         // 整體放大一點：從十二公尺高的牆上看下去，太小就只剩一點一點
  max: { low: 124, med: 300, high: 440, phone: 116 }
};
// ---- 沒有地圖那一份的時候自己用的谷 ----
const n2 = (x, z) => sin(x * .21 + z * .13) * .5 + sin(x * .09 - z * .17 + 2.1) * .5;
const vHalf = z => 29 - 9 * sst(0, 140, z), valley0 = (x, z) => { const h = vHalf(z), o = max(0, abs(x) - h), k = sst(-4, 10, z); return n2(x, z) * .38 * k + max(0, z) * .012 + (o > 0 ? min(34, o * o * .16 + o * .9) + n2(x * 2.3, z * 2.1) * min(1.6, o * .3) : 0); };

const F = n => new Float32Array(n || MAX), I = () => new Int16Array(MAX);
const A = { x: F(), y: F(), z: F(), vx: F(), vz: F(), yaw: F(), nx: F(), nz: F(), lean: F(), size: F(), seed: F(), sp: F(), v: F(), ph: F(), t: F(), cd: F(), lane: F(), gx: F(), gz: F(), fade: F(), life: F(), fA: F(), fB: F(), bl: F(), xb: F(), wild: F(), stun: F(), dust: F(), powder: F(), look: F(), lift: F(), x1: F(), z1: F(), kind: I(), vr: I(), st: I(), clip: I(), to: I(), side: I(), grp: I(), nxt: I(), hitN: I() }, AK = Object.values(A).filter(a => a !== A.nxt);      // nxt 是格子表的鏈，跟著位置不跟著獸：搬了會接成一圈，整個卡死
const H = SC.herd = { tune: T, on: { gate: null, wall: null }, A, n: 0, live: false, valley: valley0, obs: [], pend: [], zones: [], K: BO.K, prof: { sim: 0, draw: 0 } };
let rnd = Math.random, frz = 0, frzT = 0, grp = 0, time = 0, cx0 = 0, cz0 = 0;
const seedR = s => { s = (s | 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

// ---- 地：開始時把地高抄成一公尺一格，之後只查表 ----
const GX = -56, GW = 113, GH = 190; let G = null, GZ = -14, open = false;
const ground = () => { const f = H.gf || SC.valley || valley0; G = G || new Float32Array(GW * GH); let o = 0; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const y = +f(GX + i, GZ + j); G[o++] = y === y ? y : 0; } };
const gy = (x, z) => { x = clamp(x - GX, 0, GW - 1.001); z = clamp(z - GZ, 0, GH - 1.001); const i = x | 0, j = z | 0, u = x - i, v = z - j, o = j * GW + i; return (G[o] * (1 - u) + G[o + 1] * u) * (1 - v) + (G[o + GW] * (1 - u) + G[o + GW + 1] * u) * v; };
H.ground = (x, z) => G ? gy(x, z) : 0; const half = z => { const h = (H.hf || SC.half || vHalf)(z); return h > 4 ? h : 20; };
const mid = z => H.mf ? H.mf(z) || 0 : 0;      // 谷底中線（SC.mid）：谷會彎
// 牆在哪裡：門洞裡是閘，城樓段凸出來一點，兩邊是牆
const wallAt = x => { x = abs(x); return open ? -1e4 : x < T.tunX ? T.gateZ : x < T.towX ? T.towZ : T.wallZ; }, onWall = z => !open && z < 2;
let RX = 0, RZ = 0; const keepOut = (x, z, nx, nz, m) => { RX = nx; RZ = nz; if (open || nz > T.towZ + m + .1) return; const w = T.tunX - .30; if (abs(x) < T.tunX && z < T.towZ + m * .5) { RX = clamp(nx, -w, w); RZ = max(nz, T.gateZ + m); } else RZ = max(nz, abs(nx) < w ? T.gateZ + m : wallAt(nx) + m); };

const cap = () => typeof IS_TOUCH !== 'undefined' && IS_TOUCH ? T.max.phone : T.max[typeof qName === 'string' ? qName : 'high'] || T.max.high; H.cap = cap;
const kill = i => { const e = --H.n; if (i !== e) for (const a of AK) a[i] = a[e]; };
const clipOf = i => H.gl && H.gl.clips(A.kind[i]);
// 換動作：把現在這一格留著，用 .22 秒混過去
const CL = ['run', 'trot', 'look', 'mill', 'ram', 'rollL', 'rollR', 'flip', 'climb'], C_RUN = 0, C_LOOK = 2, C_MILL = 3, C_RAM = 4, C_CLIMB = 8;
const setClip = (i, c, x) => { if (A.clip[i] === c) return; A.fB[i] = A.fA[i]; A.xb[i] = 1; A.clip[i] = c; A.look[i] = x || .22; };
const setSt = (i, s) => { A.st[i] = s; A.t[i] = 0; };

function add(o, K, k) {
  if (H.n >= cap()) return false; const i = H.n++; for (const a of AK) a[i] = 0; const s = K.size[0] + (K.size[1] - K.size[0]) * Math.pow(rnd(), 1.4) * (open || k === 3 ? 1 : T.big), z0 = o.z0 == null ? 130 : o.z0, hf = half(z0) - 1.5, wd = o.w == null ? 10 : o.w, xa = clamp((o.x || 0) - wd, -hf, hf - 1), xb = clamp((o.x || 0) + wd, xa + 1, hf), x = xa + (xb - xa) * (rnd() * .7 + rnd() * .3), mz = mid(z0);
  A.kind[i] = k; A.size[i] = s; A.seed[i] = rnd(); A.vr[i] = rnd() < .5 ? 0 : rnd() < .6 ? 1 : 2; if (k === 0) { const doe = rnd() < .5; A.wild[i] = doe ? 1 : 0; if (doe) A.size[i] = s * .90; }
  A.x[i] = x + mz; A.z[i] = z0 + o._dz; A.lane[i] = x / hf; A.y[i] = gy(A.x[i], A.z[i]); A.sp[i] = (o.sp || K.top * .88) * (.92 + .16 * rnd()); A.yaw[i] = PI + (rnd() - .5) * .3; A.v[i] = A.sp[i] * .8; A.vz[i] = -A.v[i]; A.ph[i] = rnd(); A.grp[i] = o._g;
  A.to[i] = o.to === 'wall' ? 1 : o.to === 'pass' ? 2 : 0; const gw = T.gateW; A.gx[i] = A.to[i] === 1 ? clamp(k === 3 && o.x != null ? o.x + (rnd() - .5) * min(4.4, o.w || 3) : x * 1.1, -T.wallX, T.wallX) : (rnd() * 2 - 1) * gw; A.gz[i] = A.to[i] === 1 ? wallAt(A.gx[i]) : T.gateZ; if (A.to[i] === 1 && abs(A.gx[i]) < T.tunX) A.gz[i] = T.towZ;
  if (A.to[i] === 2) { const sd = (o.x || 0) + rnd() - .5 > 0 ? 1 : -1; A.gx[i] = o.x1 == null ? mid(14) + sd * (half(14) + 2) : o.x1 + (rnd() - .5) * 4; A.gz[i] = o.z1 == null ? 12 : o.z1; }
  A.clip[i] = -1; return true;
}
// 成群：前頭窄、後頭寬，一叢一叢；同一群不會排成一線
H.send = function (o) {
  if (!H.live || !o) return 0; const k = KN.indexOf(o.kind); if (k < 0) return 0; const q = Object.assign({}, o, { _g: ++grp, _k: k, _left: max(0, Math.round(o.n || 1)), _t: 0 }); q._gap = 1 / max(2, (3 + (o.w == null ? 10 : o.w) * .95) * (o.dense || 1)); H.pend.push(q); feed(q); return q._left0 = Math.round(o.n || 1);
};
const feed = q => { if (!H.gl || !H.gl.ready(q._k)) return; const K = KK[q._k]; if (!q._on) { q._on = 1; const n = min(q._left, max(3, Math.round(q._left * .4))); for (let j = 0; j < n; j++) { q._dz = Math.pow(rnd(), .7) * n * q._gap * 9 * .8; if (q._left && add(q, K, q._k)) q._left--; } } };
const pend = dt => { for (let j = H.pend.length - 1; j >= 0; j--) { const q = H.pend[j]; if (!q._on) { feed(q); if (!q._on) continue; } q._t += dt; while (q._t > q._gap && q._left > 0) { q._t -= q._gap; q._dz = rnd() * 3; if (!add(q, KK[q._k], q._k)) { q._t = 0; break; } q._left--; } if (q._left <= 0) H.pend.splice(j, 1); } };

H.start = function (o) {
  o = o || {}; clear(); open = H.flat = !!o.open; GZ = o.gz == null ? -14 : o.gz; H.mf = o.mid || (o.ground || o.half ? null : SC.mid) || null; H.floor = null; rnd = seedR(o.seed == null ? 7919 : o.seed * 7919 + 13); H.gf = o.ground || null; H.hf = o.half || null; ground(); time = 0; frz = frzT = 0; H.live = true; if (H.gl) H.gl.start(); return H;
};
const clear = () => { H.live = false; H.n = 0; H.pend.length = 0; H.zones.length = 0; frz = frzT = 0; if (H.gl) H.gl.stop(); };
H.stop = function () { clear(); H.obs.length = 0; T.boost = 1; T.red = 0; };      // 收乾淨：鼓的加速、紅眼都不留到下一趟
H.prep = () => H.gl && H.gl.prep(); H.isReady = () => !!H.gl && H.gl.all();
H.freeze = on => { frz = on ? 1 : 0; for (let i = 0; i < H.n; i++) A.cd[i] = on ? rnd() * .8 : rnd() * .5; };
Object.defineProperty(H, 'frozen', { get: () => !!frz });
H.count = () => { let run = 0, gate = 0, all = 0; for (let i = 0; i < H.n; i++) { const s = A.st[i]; if (A.life[i] > 0) continue; all++; if ((s === MILL || s === RAM) && A.to[i] === 0) gate++; else if (s === RUN || s === CLIMB || s === MILL) run++; } let w = 0; for (const q of H.pend) w += q._left; return { run, gate, all, wait: w }; };
const NAMES = ['', 'run', 'mill', 'ram', 'climb', 'tumble', 'flee'];
H.near = (x, z, r) => { const o = []; for (let i = 0; i < H.n; i++) { const dx = A.x[i] - x, dz = A.z[i] - z, s = A.st[i]; if (dx * dx + dz * dz < r * r && s !== TUMBLE && s !== FLEE && !(A.life[i] > 0)) o.push({ i, kind: KN[A.kind[i]], x: A.x[i], y: A.y[i], z: A.z[i], vx: A.vx[i], vz: A.vz[i], h: KK[A.kind[i]].h * A.size[i], r: KK[A.kind[i]].r * A.size[i], st: NAMES[s] }); } return o; };

// ---- 打退 ----
const able = i => A.st[i] !== TUMBLE && !(A.life[i] > 0) && A.fade[i] > .25;
function knock(i, dx, dz, p, stun) {
  const K = KK[A.kind[i]], c = cos(A.yaw[i]), s = sin(A.yaw[i]), l = hyp(dx, dz) || 1; dx /= l; dz /= l; const side = dx * c - dz * s, ahead = dx * s + dz * c, w = clamp(p / K.mass, .35, 2.2);      // side > 0：往牠的左邊
  const climb = A.st[i] === CLIMB, run = A.v[i] * (climb ? 0 : .42); A.vx[i] = A.vx[i] * (climb ? 0 : .42) + dx * 4.2 * w; A.vz[i] = A.vz[i] * (climb ? 0 : .42) + dz * 4.2 * w; if (climb) { A.vz[i] = 4.5; A.lift[i] = 1; } A.dust[i] = 0;
  const flip = !climb && run > 2 && abs(side) < .45 && rnd() < .55 && A.kind[i] !== 3; A.side[i] = side + (rnd() - .5) * .5 > 0 ? 1 : -1; setClip(i, flip ? 7 : A.side[i] > 0 ? 5 : 6, .09); if (flip) A.side[i] = A.kind[i] & 1 ? 1 : -1; setSt(i, TUMBLE); A.stun[i] = stun || 0; A.powder[i] = 1; A.hitN[i]++;
  if (H.gl) { const y = A.y[i] + K.h * .6 * A.size[i]; for (let k = 0; k < 3; k++) H.gl.puff(A.x[i] + (rnd() - .5) * .7, y + (rnd() - .5) * .5, A.z[i] + (rnd() - .5) * .7, dx * 1.5 + (rnd() - .5) * 1.6, .7 + rnd(), dz * 1.5 + (rnd() - .5) * 1.6, .35, 1.7, .9 + rnd() * .5, .75, 1); }
}
const near1 = [];
H.hitLine = function (ax, ay, az, bx, by, bz, r, mx, power) {
  const dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz || 1; near1.length = 0; r = r == null ? 1.6 : r;
  for (let i = 0; i < H.n; i++) { if (!able(i)) continue; const K = KK[A.kind[i]], px = A.x[i] - ax, py = A.y[i] + K.h * .55 * A.size[i] - ay, pz = A.z[i] - az, t = clamp((px * dx + py * dy + pz * dz) / L, 0, 1), qx = px - dx * t, qy = py - dy * t, qz = pz - dz * t, R = r + K.r * A.size[i] * .5; if (qx * qx + qy * qy + qz * qz < R * R) near1.push([t, i, qx, qz]); }
  near1.sort((a, b) => a[0] - b[0]); const n = min(near1.length, mx == null ? 6 : mx), l = hyp(dx, dz) || 1; for (let k = 0; k < n; k++) { const e = near1[k]; knock(e[1], dx / l + clamp(e[2], -1, 1) * .7, dz / l + clamp(e[3], -1, 1) * .7, (power == null ? 1 : power) * (1 - .06 * k)); } return n;
};
H.hitDisc = function (x, z, r, o) {
  o = o || {}; let n = 0; const mx = o.max == null ? 1e9 : o.max; for (let i = 0; i < H.n && n < mx; i++) { if (!able(i) || o.kind && KN[A.kind[i]] !== o.kind) continue; const dx = A.x[i] - x, dz = A.z[i] - z, d = hyp(dx, dz); if (d > r + KK[A.kind[i]].r * A.size[i]) continue; if (A.st[i] === CLIMB && A.y[i] - gy(A.x[i], A.z[i]) > (o.h == null ? 3 : o.h)) continue; const k = 1 - .5 * d / r; knock(i, (d > .1 ? dx / d : 0) + (o.dx || 0), (d > .1 ? dz / d : 1) + (o.dz || 0) + .25, (o.power == null ? 1.2 : o.power) * k, typeof o.stun === 'object' && o.stun ? o.stun[KN[A.kind[i]]] || 0 : o.stun || 0); n++; } return n;
};
const flee = (i, d) => { if (A.st[i] === TUMBLE || A.st[i] === FLEE || A.life[i] > 0) return false; setSt(i, FLEE); A.cd[i] = d || 0; A.stun[i] = 0; A.x1[i] = A.x[i]; A.z1[i] = A.z[i] + 60; return true; };
// 藥煙：sec 秒之內在圈裡（與跑進來）的，都轉身回去
H.scare = function (x, z, r, sec) { let n = 0; H.zones.push({ x, z, r, t: sec == null ? 4 : sec }); for (let i = 0; i < H.n; i++) { const d = hyp(A.x[i] - x, A.z[i] - z); if (d < r && A.st[i] !== CLIMB && flee(i, rnd() * .5)) n++; } return n; };
H.leave = sec => { for (let i = 0; i < H.n; i++) if (A.st[i] !== CLIMB) flee(i, rnd() * (sec || 1.5)); H.pend.length = 0; };      // 全部退走（猿王倒下、鼓破）

// ================= 每一幀 =================
const CELL = 2.2, NX = 46, NZ = 86, head = new Int16Array(NX * NZ), cellOf = (x, z) => clamp((x + 50) / CELL | 0, 0, NX - 1) + NX * clamp((z - GZ) / CELL | 0, 0, NZ - 1);
H.step = function (dt) {
  if (!H.live) return; dt = min(dt, .05); time += dt; H.time = time; pend(dt); const n0 = H.n; if (!n0) { if (H.gl) H.gl.tick(dt); return; }
  head.fill(-1); for (let i = 0; i < n0; i++) { const c = cellOf(A.x[i], A.z[i]); A.nxt[i] = head[c]; head[c] = i; }
  for (let j = H.zones.length - 1; j >= 0; j--) if ((H.zones[j].t -= dt) <= 0) H.zones.splice(j, 1);
  let ramming = 0; for (let i = 0; i < n0; i++) if (A.st[i] === RAM) ramming++;
  for (let i = n0 - 1; i >= 0; i--) {
    const k = A.kind[i], K = KK[k], s = A.size[i], st = A.st[i] || (A.st[i] = RUN), x = A.x[i], z = A.z[i], sd = A.seed[i]; A.t[i] += dt; const t = A.t[i]; A.powder[i] = max(0, A.powder[i] - dt * .3);
    if (A.life[i] > 0) { A.life[i] -= dt; A.fade[i] = min(A.fade[i], max(0, A.life[i] / T.fade)); if (A.life[i] <= 0) { kill(i); continue; } } else A.fade[i] = min(1, A.fade[i] + dt * 1.4);
    let tx = 0, tz = 0, want = 0, face = null, C = clipOf(i); if (!C) continue; const hold = frz && st !== TUMBLE && st !== CLIMB && st !== FLEE;
    if (A.cd[i] > 0) A.cd[i] -= dt;
    // ---- 想去哪裡 ----
    if (hold && A.cd[i] <= 0) { want = 0; face = Math.atan2(-x * .8, -16 - z) + (sd - .5) * .35; }
    else if (st === RUN || st === MILL || st === RAM) {
      let gx = A.gx[i], gz = A.gz[i], far = 0; const off = K.nose * s + (A.to[i] === 1 ? k === 3 ? WALL * s : .9 + sd * 2.6 : .2);
      if (A.to[i] === 2) { far = 1; } else gz += off;
      const kz = A.to[i] === 1 ? sst(4 + abs(gx - x) * .9, 46 + abs(gx - x), z) : A.to[i] === 2 ? sst(gz + 2, gz + 45, z) : sst(9, 62, z), hf = half(z - 6) - 1.2, wander = (sin(z * .045 + A.grp[i] * 1.7) * 1.8 + sin(z * .11 + sd * 40) * .7) * T.noise * kz, lx = lerp(A.to[i] === 0 ? gx * (1 + 3.4 * sst(-5, 13, z)) : gx, clamp(A.lane[i] * hf + wander, -hf, hf) + mid(z - 6), kz);
      const la = max(2.5, A.v[i] * .85); let dx = lx - x, dz = gz - z; const d = hyp(gx - x, dz); if (kz > .02) { dz = -la; dx = clamp(dx, -la * .8, la * .8); } const l = hyp(dx, dz) || 1; tx = dx / l; tz = dz / l; want = A.sp[i] * T.boost * (.94 + .10 * sin(time * .9 + sd * 60)); if (!far) want = min(want, .15 + max(0, d - .15) * 2.1); if (d < .25 && !far) want = 0;
      if (far && z < gz + 6 && abs(x - gx) < 6 || far && z < gz) { if (!(A.life[i] > 0)) A.life[i] = T.fade; tx = sin(A.yaw[i]); tz = cos(A.yaw[i]); }
      if (!far && d < 14 && A.v[i] < 1.2) face = A.to[i] === 1 ? PI + (sd - .5) * 1.1 : Math.atan2(gx - x, min(-2, gz - off - 1.5 - z));
      // ---- 到了 ----
      if (!far && k === 3 && A.to[i] === 1 && z - gz < 1.1 && abs(x - gx) < 2.4 && A.v[i] < 5) { let free = 1; for (let j = 0; j < H.n; j++) if (A.st[j] === CLIMB && abs(A.x[j] - x) < 1.25 && A.y[j] - gy(A.x[j], A.z[j]) < 2.1) { free = 0; break; } if (free) { setSt(i, CLIMB); setClip(i, C_CLIMB, .30); A.v[i] = 0; continue; } }
      if (st !== RAM) { const slow = !far && A.v[i] < .55 && z < gz + 16; if (st === RUN && slow && t > .4) setSt(i, MILL); else if (st === MILL && A.v[i] > 1.1) setSt(i, RUN);
        if (A.to[i] === 0 && ramming < T.ram && A.cd[i] <= 0 && z - gz < .30 && abs(x) < T.gateW + .6 && abs(wrap(A.yaw[i] - PI)) < .5 && A.v[i] < 1) { setSt(i, RAM); setClip(i, C_RAM, .12); A.stun[i] = 0; ramming++; } }
      else { want = 0; face = PI; const D = C.ram.dur; if (t >= D * HIT && !A.stun[i]) { A.stun[i] = 1; if (H.gl) for (let q = 0; q < 4; q++) H.gl.puff(x + (rnd() - .5) * 1.4, A.y[i] + .3 + rnd() * 1.1, T.gateZ + .25, (rnd() - .5) * 1.4, .2 + rnd() * .5, .8 + rnd(), .4, 1.6, 1.1 + rnd() * .5, .5, 0); if (H.on.gate && A.to[i] === 0) try { H.on.gate(KN[k], 1); } catch (e) { XX.logErr && XX.logErr('herd.on.gate', e); } } if (t >= D) { setSt(i, MILL); A.cd[i] = lerp(T.ramGap[0], T.ramGap[1], rnd()); A.stun[i] = 0; } }
    }
    if (st === FLEE) { if (A.cd[i] <= 0) { const hf = half(z + 6) - 1.5, mz = mid(z + 6); tx = clamp((clamp(A.x1[i], mz - hf, mz + hf) - x) * .12, -.5, .5) + (onWall(z) ? -sin(x) * .1 : 0); tz = 1; const l = hyp(tx, tz); tx /= l; tz /= l; want = max(A.sp[i], K.top * .85) * (.9 + .25 * sd); } if (!(A.life[i] > 0) && (t > 6.5 + sd * 2 || z > T.far - 14)) A.life[i] = T.fade; }
    if (st === RUN || st === MILL) for (const q of H.zones) if (hyp(x - q.x, z - q.z) < q.r) flee(i, rnd() * .4);
    // ---- 爬牆 ----
    if (st === CLIMB) { const sp = T.climb * (.85 + .3 * sd), top = (SC.TOP || 12), g = gy(x, z), s0 = sst(.1, .45, t); A.z[i] += (A.gz[i] + WALL * s - z) * min(1, dt * 7); A.y[i] += sp * dt * s0; A.ph[i] = fr(A.ph[i] + sp * dt * s0 / (RISE * s)); const f = C.climb; A.fA[i] = f.f0 + A.ph[i] * f.n; A.yaw[i] += wrap(PI - A.yaw[i]) * min(1, dt * 9); A.nx[i] *= 1 - min(1, dt * 8); A.nz[i] *= 1 - min(1, dt * 8); A.lean[i] = 0; if (A.xb[i] > 0) A.xb[i] = max(0, A.xb[i] - dt / A.look[i]);
      if (H.gl && rnd() < dt * 5) H.gl.puff(x + (rnd() - .5) * .9 * s, A.y[i] + .4 + rnd(), A.gz[i] + .2, (rnd() - .5) * .5, -.6, .35, .18, .75, .9, .5, 0); if (A.y[i] - max(0, g) > top - .8 * s && !(A.life[i] > 0)) { A.life[i] = .35; if (H.on.wall) try { H.on.wall(KN[k], x); } catch (e) { XX.logErr && XX.logErr('herd.on.wall', e); } } continue; }
    // ---- 翻滾 ----
    if (st === TUMBLE) {
      const c = C[CL[A.clip[i]]]; let u = t / c.dur; if (A.stun[i] > 0 && u > .47) { A.stun[i] -= dt; A.t[i] = c.dur * .47; u = .47; } const dr = u < .36 ? 1.3 : 4.2, q = Math.exp(-dr * dt); A.vx[i] *= q; A.vz[i] *= q; const v = hyp(A.vx[i], A.vz[i]); if (u > .52) A.vx[i] = A.vz[i] = 0;
      let nx = x + A.vx[i] * dt, nz = z + A.vz[i] * dt; const hf = max(half(nz) - .8, onWall(nz) ? T.wallX : 0), mz = mid(nz); nx = clamp(nx, mz - hf, mz + hf); keepOut(x, z, nx, nz, .8); if (RZ > nz) A.vz[i] = abs(A.vz[i]) * .3; if (RX !== nx) A.vx[i] *= -.3; nx = RX; nz = RZ; A.x[i] = nx; A.z[i] = nz; const g = gy(nx, nz); if (A.lift[i] > 0) { A.dust[i] -= 16 * dt; A.y[i] += A.dust[i] * dt; if (A.y[i] <= g) { A.y[i] = g; A.lift[i] = 0; A.dust[i] = 0; if (H.gl) for (let e = 0; e < 6; e++) H.gl.puff(nx, g + .2, nz, (rnd() - .5) * 4, .5, (rnd() - .5) * 4, .5, 2.4, 1.3, .6, 0); } else A.t[i] = min(A.t[i], c.dur * .22); } else A.y[i] = g;
      A.fA[i] = c.f0 + clamp(u, 0, .9999) * c.n; if (A.xb[i] > 0) A.xb[i] = max(0, A.xb[i] - dt / A.look[i]); tiltTo(i, dt, 0); A.v[i] = 0;
      if (H.gl && v > .8 && u < .5 && rnd() < dt * 26) H.gl.puff(nx + (rnd() - .5) * .8, A.y[i] + .12, nz + (rnd() - .5) * .8, A.vx[i] * .3 + (rnd() - .5), .35, A.vz[i] * .3 + (rnd() - .5), .5, 2.3, 1.2 + rnd() * .6, .55, 0); if (H.gl && u > .75 && u < .92 && rnd() < dt * 9) H.gl.puff(nx + (rnd() - .5) * .6, A.y[i] + K.h * s * .8, nz + (rnd() - .5) * .6, (rnd() - .5) * 1.4, .1, (rnd() - .5) * 1.4, .2, .9, .8, .35, 0);
      if (u >= 1) { const cy = c === C.flip ? A.side[i] * YAW : A.side[i] * YAW; A.yaw[i] = wrap(A.yaw[i] + cy); A.xb[i] = 0; A.clip[i] = C_RUN; A.ph[i] = .72; A.st[i] = MILL; setSt(i, MILL); flee(i, .12); A.clip[i] = C_LOOK; A.fA[i] = C.look.f0; setClip(i, C_RUN, .25); A.v[i] = .4; } continue;
    }
    // ---- 推開鄰居、石頭 ----
    const yaw = A.yaw[i], sy = sin(yaw), cy = cos(yaw), ri = K.r * s, li = K.len * s; let px = 0, pz = 0, brake = 0; const cx = clamp((x + 50) / CELL | 0, 0, NX - 1), cz = clamp((z - GZ) / CELL | 0, 0, NZ - 1);
    for (let b = max(0, cz - 1); b <= min(NZ - 1, cz + 1); b++) for (let a = max(0, cx - 1); a <= min(NX - 1, cx + 1); a++) for (let j = head[b * NX + a]; j >= 0; j = A.nxt[j]) {
      if (j === i || j >= H.n || A.st[j] === CLIMB && A.t[j] > .8) continue; const dx = x - A.x[j], dz = z - A.z[j]; if (dx * dx + dz * dz > 10) continue; const f = dx * sy + dz * cy, q = dx * cy - dz * sy, Kj = KK[A.kind[j]], sj = A.size[j], W = ri + Kj.r * sj + .16, L = (li + Kj.len * sj) * .92 + .10, e = sqrt(f * f / (L * L) + q * q / (W * W)); if (e >= 1.25) continue;
      if (e < 1) { const m = Kj.mass * sj / (K.mass * s + Kj.mass * sj) * (A.st[j] === RAM || A.st[j] === TUMBLE ? 1.6 : 1), p = (1 - e) * m * 2.2; let ux = q / W * 1.5, uz = f / L * .75; if (abs(ux) + abs(uz) < .05) ux = i > j ? .6 : -.6; px += (ux * cy + uz * sy) * p; pz += (-ux * sy + uz * cy) * p; }
      if (f < 0 && abs(q) < W * .9) brake = max(brake, (1.25 - e) * 1.6 * (A.v[i] > hyp(A.vx[j], A.vz[j]) - .2 ? 1 : 0));
    }
    for (const o of H.obs) { const dx = x - o.x, dz = z - o.z, d = hyp(dx, dz) || .01, R = o.r + ri; if (d < R + 5) { const ah = -(dx * sy + dz * cy); if (d < R) { px += dx / d * (R - d) * 6; pz += dz / d * (R - d) * 6; } if (ah > 0) { const q = dx * cy - dz * sy, k2 = (1 - (d - R) / 5) * max(0, 1 - abs(q) / (R + .6)); tx += (q >= 0 ? 1 : -1) * cy * k2 * 1.6; tz -= (q >= 0 ? 1 : -1) * sy * k2 * 1.6; } } }
    if (st === RAM) { px *= .1; pz *= .1; } const hf = half(z) - .7, wx = onWall(z) ? T.wallX : hf, xm = x - mid(z); if (abs(xm) > wx) px -= (xm > 0 ? 1 : -1) * (abs(xm) - wx) * 3; if (!open && z < T.towZ + 2 && st !== FLEE) { const f = wallAt(x) + K.nose * s; if (z < f) pz += (f - z) * 6; }
    want *= 1 - min(.75, brake);
    // ---- 轉向與速度：身體先轉，才往那邊跑，所以腳不會橫著滑 ----
    let v = A.v[i]; if (want > .05 && face == null || v > 1.5) { const l = hyp(tx, tz) || 1, ty = Math.atan2(tx / l + px * .25, tz / l + pz * .25), e = wrap(ty - yaw), rt = clamp(e * 5, -1, 1) * (st === FLEE && v < 5 ? 4.6 : 2.6) * dt; if (want > .05) { A.yaw[i] = wrap(yaw + clamp(rt, -abs(e), abs(e))); A.lean[i] += (clamp(-e * v * .06, -.30, .30) - A.lean[i]) * min(1, dt * 5); want *= max(.25, cos(clamp(e, -1.4, 1.4))); } }
    else { A.lean[i] *= 1 - min(1, dt * 5); if (face != null && st !== RAM || face != null && abs(wrap(face - yaw)) > .05) { const e = wrap(face - yaw); A.yaw[i] = wrap(yaw + clamp(e * 3, -1.6, 1.6) * dt); } }
    const ac = want > v ? 7.5 : hold ? 6.5 + 3 * sd : 11; v += clamp(want - v, -ac * dt, ac * dt); A.v[i] = v; const ny = A.yaw[i], ps = min(1, 3.2 / (hyp(px, pz) + 1e-6)); let mx = sin(ny) * v + px * ps * 1.6, mz = cos(ny) * v + pz * ps * 1.6; { const fw = mx * sin(ny) + mz * cos(ny); if (fw < v) A.v[i] = v = max(0, v + (fw - v) * min(1, dt * 12)); } A.vx[i] = mx; A.vz[i] = mz; keepOut(x, z, x + mx * dt, z + mz * dt, li * .42); A.x[i] = RX; A.z[i] = RZ; A.y[i] = gy(A.x[i], A.z[i]); tiltTo(i, dt, A.lean[i]);
    // ---- 哪一段動作 ----
    if (st === RAM) { A.fA[i] = C.ram.f0 + clamp(t / C.ram.dur, 0, .9999) * C.ram.n; }
    else {
      const rc = K.trot * s, rr = K.step * s, sw = A.clip[i] === C_RUN ? 3.9 : 4.7; let c;
      if (v > .55) { c = v > sw * sqrt(s) ? 0 : 1; const L = c ? rc : rr; setClip(i, c, .22); A.ph[i] = fr(A.ph[i] + v * dt / (L * lerp(.55, 1, sst(.3, c ? 1.6 : 3.2, v)))); const q = c ? C.trot : C.run; A.fA[i] = q.f0 + A.ph[i] * q.n; if (A.xb[i] > 0 && A.fB[i] >= 0) { const o = c ? C.run : C.trot; if (A.fB[i] >= o.f0 && A.fB[i] <= o.f0 + o.n) A.fB[i] = o.f0 + A.ph[i] * o.n; } }
      else { c = st === MILL && !hold ? C_MILL : C_LOOK; setClip(i, c, .35); const q = c === C_MILL ? C.mill : C.look; A.ph[i] = fr(A.ph[i] + dt / q.dur * (.8 + .4 * sd)); A.fA[i] = q.f0 + A.ph[i] * q.n; }
    }
    if (A.xb[i] > 0) A.xb[i] = max(0, A.xb[i] - dt / A.look[i]);
    // ---- 蹄下的塵 ----
    if (H.gl && v > 2.5) { A.dust[i] += v * dt; const st2 = (K.step * s) * H.gl.dustGap; if (A.dust[i] > st2) { A.dust[i] = 0; if (H.gl.seen(i)) { const b = -K.len * s * .55; H.gl.puff(A.x[i] + sin(ny) * b + (rnd() - .5) * .4, A.y[i] + .08, A.z[i] + cos(ny) * b + (rnd() - .5) * .4, mx * .16 + (rnd() - .5) * .7, .30 + rnd() * .35, mz * .16 + (rnd() - .5) * .7, .28 + .1 * K.mass, 1.3 + rnd() * .9 + .4 * K.mass, 1.0 + rnd() * .8, .33, 0); } } }
  }
  if (H.gl) H.gl.tick(dt);
};
function tiltTo(i, dt, lean) { const x = A.x[i], z = A.z[i], e = .55, a = (gy(x - e, z) - gy(x + e, z)) / (2 * e), b = (gy(x, z - e) - gy(x, z + e)) / (2 * e), k = min(1, dt * 9), y = A.yaw[i]; A.nx[i] += (clamp(a, -.8, .8) + cos(y) * -lean - A.nx[i]) * k; A.nz[i] += (clamp(b, -.8, .8) + sin(y) * lean - A.nz[i]) * k; }
H.dispose = function () { H.stop(); H.on = {}; H.live = false; if (H.gl) H.gl.free(); H.gl = null; H.dead = true; };
XX.reg('tick', function shouchaoHerd(dt) { if (H.dead || !H.live) return; const L = XX.modi && XX.modi.live, f = L ? L.fl : null; if (!H.floor) H.floor = f; else if (f !== H.floor) { H.stop(); return; }      // 人離開這一層了，沒有人叫停也自己收掉
  const t = performance.now(); H.step(dt); H.prof.sim += (performance.now() - t - H.prof.sim) * .06; }, 'shouchaoHerd');
KK.forEach((K, k) => { K.k = KN[k]; K.nose = [.98, .98, 1.08, .80][k]; });
