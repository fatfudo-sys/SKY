// 99-rz-n3-modi-path.js — 地底樓層的路：1 公尺格（最多 124×124）、朝主角流的方向場（每秒最多兩次）、視線、敵人站不站得住、飛的東西撞不撞牆。
//   70-enemies.js 只在 XX.modi.live 而敵人有 e.md 時來問：stand 站得下嗎、steer 往哪走、sight 看得見嗎、stops 飛行物撞牆。
const XX = window.XX, MD = XX && XX.modi; if (!MD) return;
const P = S.player, SOL = XX.solid, hyp = Math.hypot, N = MD.path = { n: 124, every: .5, stat: { fields: 0, ms: 0, max: 0 } };
const SQ = Math.SQRT2, DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1];

// 格：W 0 走不得 / 1 可走，H 地高，C 離牆幾格（1–4，貼牆貴一點）。門關著的格另記在 shut（門開就放行）
N.build = function* (s) {
  const n = N.n, g = { n, x0: s.x - n / 2, z0: s.z - n / 2, W: new Uint8Array(n * n), H: new Float32Array(n * n), C: new Uint8Array(n * n), shut: new Uint8Array(n * n), F: new Map(), ver: 0 }, { W, H, C } = g, cv = s.cv, hz = s.fl.hazard;
  for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) { const x = g.x0 + i + .5, z = g.z0 + j + .5, q = cv.at(x, z), k = j * n + i; H[k] = q.h; if (q.d > -.6 || hz && hz(x - s.x, z - s.z)) continue; let ok = 1; for (const b of s.blocks) if (hit(b, x, z, .45)) { ok = 0; break; } if (ok && s.set && SOL.blocked(x, z, q.h + .12, .4)) ok = 0; W[k] = ok; } if (!(j & 3)) yield; }
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; if (!W[k]) continue; let c = 4; for (let r = 1; r < 4 && c === 4; r++) for (let q = 0; q < 8; q++) { const a = i + DI[q] * r, b = j + DJ[q] * r; if (a < 0 || b < 0 || a >= n || b >= n || !W[b * n + a]) { c = r; break; } } C[k] = c; }
  yield;
  // 石頭縫裡不相通的小角落（不到十二格）不算可走：不然敵人會生在裡面、或走進去出不來
  const seen = new Uint8Array(n * n), Q = []; g.pocket = 0; for (let k0 = 0; k0 < n * n; k0++) { if (!W[k0] || seen[k0]) continue; Q.length = 0; Q.push(k0); seen[k0] = 1; for (let h = 0; h < Q.length; h++) { const k = Q[h], i = k % n, j = k / n | 0; for (let v = 0; v < 8; v++) { const a = i + DI[v], b = j + DJ[v]; if (a < 0 || b < 0 || a >= n || b >= n) continue; const m = b * n + a, dg = v > 3; if (!W[m] || seen[m] || Math.abs(H[k] - H[m]) > STEP * (dg ? SQ : 1) || dg && (!W[j * n + a] || !W[b * n + i])) continue; seen[m] = 1; Q.push(m); } } if (Q.length < 12) { g.pocket += Q.length; for (const k of Q) W[k] = 0; } }
  yield; return g;
};
function hit(b, x, z, m) { const r = b[2]; if (typeof r === 'number') return hyp(x - b[0], z - b[1]) < r + m; const c = Math.cos(r[2] || 0), s = Math.sin(r[2] || 0), dx = x - b[0], dz = z - b[1]; return Math.abs(dx * c - dz * s) < r[0] / 2 + m && Math.abs(dx * s + dz * c) < r[1] / 2 + m; }
const G = () => MD.live && MD.live.grid, idx = (g, x, z) => { const i = Math.floor(x - g.x0), j = Math.floor(z - g.z0); return i < 0 || j < 0 || i >= g.n || j >= g.n ? -1 : j * g.n + i; };
const STEP = 1.2;      // 相鄰兩格最多差多高（斜坡 50°）；敵人走不上直的坎，主角可以跳
const free = (g, k) => k >= 0 && g.W[k] === 1 && !g.shut[k], open = (g, a, b, l) => free(g, b) && Math.abs(g.H[a] - g.H[b]) <= STEP * l;
// 門：在格上關掉一條（x, z 世界座標；w 寬，沿 yaw 的橫向）
N.shut = (s, x, z, yaw, w, on) => { const g = s.grid; if (!g) return; const c = Math.cos(yaw), q = Math.sin(yaw), m = Math.ceil(w / 2) + 1; for (let a = -m; a <= m; a += .5) for (let d = -.6; d <= .6; d += .6) { const k = idx(g, x + c * a + q * d, z - q * a + c * d); if (k >= 0) g.shut[k] = on ? 1 : 0; } g.ver++; g.F.clear(); };

// 流場：從目標往外量路程（桶式，直 10 斜 14，貼牆加價）。同一格的目標共用一張；最多留四張
const B = []; for (let i = 0; i < 64; i++) B.push([]);
function flood(g, k0) {
  const t0 = performance.now(), n = g.n, D = new Uint16Array(n * n).fill(65535), { C } = g; if (!free(g, k0)) { k0 = nearest(g, k0); if (k0 < 0) return null; } D[k0] = 0; for (const b of B) b.length = 0; B[0].push(k0); let left = 1;
  for (let d = 0; left > 0 && d < 60000; d++) { const b = B[d & 63]; for (let q = 0; q < b.length; q++) { const k = b[q]; left--; if (D[k] !== d) continue; const i = k % n, j = k / n | 0;
    for (let v = 0; v < 8; v++) { const a = i + DI[v], c = j + DJ[v]; if (a < 0 || c < 0 || a >= n || c >= n) continue; const m = c * n + a, dg = v > 3; if (!open(g, k, m, dg ? SQ : 1) || dg && (!free(g, j * n + a) || !free(g, c * n + i))) continue; const e = d + (dg ? 14 : 10) + (C[m] === 1 ? 14 : C[m] === 2 ? 4 : 0); if (e < D[m]) { D[m] = e; B[e & 63].push(m); left++; } } } b.length = 0; }
  const ms = performance.now() - t0; N.stat.fields++; N.stat.ms += ms; N.stat.max = Math.max(N.stat.max, ms); return D;
}
function nearest(g, k) { if (k < 0) return -1; const n = g.n, i = k % n, j = k / n | 0; for (let r = 1; r < 7; r++) { let b = -1, bd = 1e9; for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) { if (Math.max(Math.abs(a), Math.abs(c)) !== r) continue; const x = i + a, z = j + c; if (x < 0 || z < 0 || x >= n || z >= n || !free(g, z * n + x)) continue; const d = a * a + c * c; if (d < bd) { bd = d; b = z * n + x; } } if (b >= 0) return b; } return -1; }
// 目標在 (x, z) 的方向場；who 讓同一個目標（主角、隊友）沿用舊的一張，隔 every 秒才重算
N.field = function (x, z, who) { const g = G(); if (!g) return null; const k = idx(g, x, z), key = who || k, t = XX.time || 0;      // 用遊戲的時間：快轉測試時也跟得上
  let f = g.F.get(key); if (f && (f.k === k || Math.abs(t - f.t) < N.every)) return f.D; if (k < 0) return null; const D = flood(g, k); if (!D) return f ? f.D : null; f = { k, t, D }; g.F.set(key, f); if (g.F.size > 4) for (const q of g.F.keys()) { if (q !== key && q !== P) { g.F.delete(q); break; } } return D; };
// 格上的直線走得過去嗎
N.line = function (x0, z0, x1, z1) { const g = G(); if (!g) return true; const l = hyp(x1 - x0, z1 - z0), m = Math.ceil(l / .6); let a = idx(g, x0, z0); for (let i = 1; i <= m; i++) { const k = idx(g, x0 + (x1 - x0) * i / m, z0 + (z1 - z0) * i / m); if (k === a) continue; if (k < 0 || !free(g, k)) return false; if (a >= 0 && Math.abs(g.H[k] - g.H[a]) > STEP * SQ) return false; a = k; } return true; };
N.dist = function (x, z, x1, z1) { const g = G(); if (!g) return 1e9; const D = N.field(x1, z1), k = idx(g, x, z); return !D || k < 0 || D[k] === 65535 ? 1e9 : D[k] / 10; };      // 走路要多遠（公尺，略估）
N.free = (x, z) => { const g = G(); return !!g && free(g, idx(g, x, z)); };
N.reach = (x, z, x1, z1) => N.dist(x, z, x1, z1) < 1e8;
// 廳裡找一個站得下的點
N.spot = function (x, z, r, rnd) { for (let i = 0; i < 40; i++) { const a = (rnd || Math.random)() * 6.283, d = Math.sqrt((rnd || Math.random)()) * r, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (N.free(X, Z)) return [X, Z]; } const g = G(), k = g ? nearest(g, idx(g, x, z)) : -1; return k < 0 ? [x, z] : [g.x0 + k % g.n + .5, g.z0 + (k / g.n | 0) + .5]; };

// ---- 給 70-enemies.js ----
MD.stand = function (t, x, z, fromH, st) { const g = G(); if (!g) return false; const k = idx(g, x, z); if (k < 0 || g.shut[k]) return false; const q = MD.live.cv.at(x, z); if (q.d > -.35) return false; if (!g.W[k]) { const kk = nearestSoft(g, x, z); if (!kk) return false; } if (fromH != null) { const dh = q.h - fromH, lim = (t && t.hover ? 2.2 : 1.35) * (st || .3) + .12; if (dh > lim || dh < -lim * 1.4) return false; } return true; };
// 格子太粗：這格算走不得、但人只踏進邊上一點，隔壁是可走的就放過（離那一格中心 .85 以內）
function nearestSoft(g, x, z) { for (let v = 0; v < 8; v++) { const X = Math.floor(x - g.x0) + DI[v], Z = Math.floor(z - g.z0) + DJ[v]; if (X < 0 || Z < 0 || X >= g.n || Z >= g.n) continue; if (g.W[Z * g.n + X] && Math.abs(x - g.x0 - X - .5) < .85 && Math.abs(z - g.z0 - Z - .5) < .85) return true; } return false; }
// 站在算走不得的格上、或那一小塊和目標不相通：找旁邊走得到目標的那一格（十二格以內最近的）
const barred = (g, x0, z0, x1, z1) => { const m = Math.ceil(hyp(x1 - x0, z1 - z0) * 2); for (let i = 1; i <= m; i++) { const k = idx(g, x0 + (x1 - x0) * i / m, z0 + (z1 - z0) * i / m); if (k >= 0 && g.shut[k]) return true; } return false; };      // 中間隔著關上的門
function toward(g, D, x, z) { const n = g.n, i = Math.floor(x - g.x0), j = Math.floor(z - g.z0); let b = -1, bd = 1e9; for (let a = -12; a <= 12; a++) for (let c = -12; c <= 12; c++) { const p = i + a, q = j + c; if (p < 0 || q < 0 || p >= n || q >= n) continue; const m = q * n + p; if (D[m] === 65535 || g.shut[m]) continue; const d = (g.x0 + p + .5 - x) ** 2 + (g.z0 + q + .5 - z) ** 2; if (d < bd && !(g.ver && barred(g, x, z, g.x0 + p + .5, g.z0 + q + .5))) { bd = d; b = m; } } return b; }
// 追人的敵人兩秒走不到半公尺（卡在石頭邊、門角）：滑到路上的下一格。不然他會站死，或是走回去把血補滿，那一廳就清不完
function shake(e, x, z) { const d = hyp(x - e.x, z - e.z), k = d > 9 ? 9 / d : 1, X = e.x + (x - e.x) * k, Z = e.z + (z - e.z) * k; e.x = X; e.z = Z; e.stuck = 0; N.stat.shook = (N.stat.shook | 0) + 1; }
MD.steer = function (e, gx, gz) {
  const g = G(); if (!g) return null; const t = XX.time; if (e.mdT > t && e.mdG) { if (hyp(e.mdG[0] - e.x, e.mdG[1] - e.z) > .3) return e.mdG; } else if (e.mdT > t && e.mdG === null) return null;
  e.mdT = t + .12 + Math.random() * .08; e.mdG = null; if (hyp(gx - e.x, gz - e.z) < 1.2) return null;
  const w = e.mdW || (e.mdW = { x: e.x, z: e.z, t }); if (t - w.t > 5 || t < w.t || hyp(e.x - w.x, e.z - w.z) > (e.dist > 8 ? 1.3 : .5)) { w.x = e.x; w.z = e.z; w.t = t; } const still = e.state === 'chase' && !e.cc && !e.rooted && t - w.t > 2;
  if (!still && N.line(e.x, e.z, gx, gz)) return null;
  const foe = e.tg || P, D = hyp(gx - foe.x, gz - foe.z) < 7 ? N.field(foe.x, foe.z, foe) : N.field(gx, gz); if (!D) return null; let k = idx(g, e.x, e.z); if (k < 0) return null; 
  if (D[k] === 65535) { k = toward(g, D, e.x, e.z); if (k < 0) return null; const x = g.x0 + k % g.n + .5, z = g.z0 + (k / g.n | 0) + .5; if (still) { shake(e, x, z); w.t = t; } return e.mdG = [x, z]; }
  const n = g.n; let bx = 0, bz = 0, got = false; for (let s = 0; s < 7; s++) { const i = k % n, j = k / n | 0; let b = -1, bd = D[k]; for (let v = 0; v < 8; v++) { const a = i + DI[v], c = j + DJ[v]; if (a < 0 || c < 0 || a >= n || c >= n) continue; const m = c * n + a; if (D[m] < bd && open(g, m, k, v > 3 ? SQ : 1) && !(v > 3 && (!free(g, j * n + a) || !free(g, c * n + i)))) { bd = D[m]; b = m; } } if (b < 0) break; const x = g.x0 + b % n + .5, z = g.z0 + (b / n | 0) + .5; if (s > 0 && !N.line(e.x, e.z, x, z)) break; bx = x; bz = z; got = true; k = b; }
  if (still && got) { shake(e, bx, bz); w.t = t; }
  return got ? e.mdG = [bx, bz] : null;
};
// 視線：眼高到胸口的一條線，過不過得了這一層的牆與關著的門。每隻每 .2 秒看一次
// 主角看得到他嗎：頭頂的血條用，每隻三分之一秒看一次
MD.sees = e => { const t = XX.time || 0; if (!(e.mdS > t) || e.mdS > t + 1) { e.mdS = t + .3 + (e.seed || 0) % 1 * .08; e.mdV = MD.clear(S.player.x, S.player.y + 1.6, S.player.z, e.x, e.y + (e.h || 1.6) * .85, e.z); } return e.mdV; };
MD.clear = function (ax, ay, az, bx, by, bz) { const s = MD.live; if (!s) return true; if (s.set && !SOL.segClear([s.set], ax, ay, az, bx, by, bz)) return false; const g = s.grid; if (g && g.ver) { const l = hyp(bx - ax, bz - az), m = Math.ceil(l * 2); for (let i = 1; i < m; i++) { const k = idx(g, ax + (bx - ax) * i / m, az + (bz - az) * i / m); if (k >= 0 && g.shut[k]) return false; } } return true; };
MD.sight = function (e, foe) { const f = foe || e.tg || P, t = XX.time; if (e.seeT > t && !foe) return e.see; const v = MD.clear(e.x, e.y + Math.min(e.h * .8, 3.2), e.z, f.x, f.y + 1.1, f.z); if (!foe) { e.seeT = t + .2; e.see = v; } return v; };
// 樓層可用 seeK(e) 改變看得多遠（暗的地方 .55）
MD.notice = e => { if (e.wake === false) return false; if (e.dist < 3) return true; const F = MD.live && MD.live.fl, k = F && F.seeK ? F.seeK(e) : 1; return !(k < 1 && e.dist > e.T.aggro * (e.elite ? 1.1 : 1) * k) && MD.sight(e); };
// 飛的東西（雙方都算）撞上牆或關著的門
MD.stops = function (p, st) { if (!MD.owns(p.x, p.z)) return false; return !MD.clear(p.x - p.dx * st * 1.05, p.y - p.dy * st * 1.05, p.z - p.dz * st * 1.05, p.x, p.y, p.z) || MD.live.cv.at(p.x, p.z).h > p.y + .05 && p.hostile; };
