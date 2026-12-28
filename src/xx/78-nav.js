// 78-nav.js — 找路：從主角到目的地，走得過去的路（分幀計算，每幀約 1 毫秒）。
//   · 近路：0.5 m 一格的分層格子（橋上、橋下、樓上、樓下各是一格），格子用到才算，算過就記著。能不能站、撞不撞牆，
//     問的是主角真正撞到的東西：XX.solid（畫出來的三角面）、XX.colliders、大石、樹幹、地形坡度、水深、台階高度。
//   · 遠路：道路、長階、橋、城門的折線連成一張圖，先在圖上排出大略的走法，再一段一段用格子走出來；某一段走不通就換一條。
//   · XX.nav.Walker：沿著算好的路走（看得到就走直線、繞開人、卡住就重算），給自動行走與自動戰鬥用。
//   API 與數字見 docs/modules/nav.md。
//   XX.nav = { find(goal, {r, from, cb, max}), cancel(job), reachable(goal, opts, cb), mapOf(x, z), same(a, b), Walker, stats, tune, clear() }
(() => {
'use strict';
const XX = window.XX; if (!XX || !XX.reg || !XX.solid) return;
const P = S.player, SOL = XX.solid, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const T = {
  ms: 1,             // 每幀最多算幾毫秒
  msFirst: 2.5,      // 還沒有路可走、人站著等的時候
  near: 26000,       // 一段路最多展開幾格（離開道路、最後一段）
  road: 7000,        // 沿著道路的一段
  last: 90000,       // 樂觀的走法不通，由一頭往外找路時的上限
  up: .7, down: 1,   // 相鄰兩格（0.5 m）最多升、降多少
  wade: .95,         // 水深過此就要游泳，不走
  entry: 95          // 道路離人多遠以內才考慮上路
};
const NAV = XX.nav = { tune: T, now: () => performance.now(), stats: { finds: 0, ok: 0, fail: 0, cells: 0, nodes: 0, msTotal: 0, msMax: 0, lastMs: 0, lastFrames: 0, clears: 0, by: {} } };
const ST = NAV.stats, mark = (k, t) => { const d = NAV.now() - t; if (d > (ST.by[k] || 0)) ST.by[k] = d; };      // 各步驟單次最久幾毫秒

// ---- 在哪一張地圖 --------------------------------------------------------------------------------------------------------
const QM = () => XX.qingming, IR = () => XX.interior;
const low = NAV.low = (x, z) => { const q = QM(); return !!(q && q.inPlain && q.inPlain(x, z)); };
NAV.mapOf = (x, z) => low(x, z) ? 'qz' : hyp(x, z) < 388 ? 'up' : 'far' + Math.round(x / 160) + ',' + Math.round(z / 160);      // 秘境、修練塔的場地各在遠處一角
NAV.same = (a, b) => NAV.mapOf(a.x, a.z) === NAV.mapOf(b.x, b.z);

// ---- 附近的障礙：分格索引（XX.colliders 有上千個，逐個問太慢） -----------------------------------------------------------------
const BC = 4, bkey = (i, j) => (i + 4096) * 8192 + (j + 4096); let COL = new Map(), RCK = new Map(), TRE = new Map(), sig = '', binT = -99, RB = null, wipe = false;
const put = (M, o, x, z, R) => { for (let i = Math.floor((x - R) / BC), i1 = Math.floor((x + R) / BC); i <= i1; i++) for (let j = Math.floor((z - R) / BC), j1 = Math.floor((z + R) / BC); j <= j1; j++) { const k = bkey(i, j), a = M.get(k); if (a) a.push(o); else M.set(k, [o]); } };
const rocks_ = () => typeof rockList === 'function' ? rockList() : [], signature = () => XX.colliders.length + '|' + rocks_().length + '|' + (typeof trees === 'undefined' ? 0 : trees.length) + '|' + (SOL._ ? SOL._.SETS.length : 0) + '|' + (IR() && IR().active ? IR().room.id : '') + '|' + low(P.x, P.z);
const BIN = [
  (M, c) => { if (c && isFinite(c.x) && isFinite(c.z)) put(M, c, c.x, c.z, (c.hw == null ? c.r || 0 : hyp(c.hw, c.hd)) + .6); },
  (M, k) => { const g = rockGeom(k); put(M, { x: k.x, z: k.z, y: k.y, c: Math.cos(k.rot), s: Math.sin(k.rot), sx: g.sx, sy: g.sy, sz: g.sz, top: g.top }, k.x, k.z, Math.max(g.sx, g.sz) + .6); },
  (M, t) => { if (t.s < .55 || (t.type === 1 && Math.floor(t.seed || 0) === 4)) return; const R = Math.min(1.6, (t.type === 0 ? .36 : t.type === 1 ? .17 : .26) * t.s); if (R >= .13) put(M, { x: t.x, z: t.z, y: t.y, h: 3 * t.s, R }, t.x, t.z, R + .6); }
];
function bins(until) {      // 重建索引也分幀：建好之前沿用舊的。回傳建好了嗎
  if (!RB) RB = { s: signature(), k: 0, i: 0, M: [new Map(), new Map(), new Map()], L: [XX.colliders, rocks_(), typeof trees === 'undefined' ? [] : trees] };
  for (; RB.k < 3; RB.k++, RB.i = 0) { const L = RB.L[RB.k], M = RB.M[RB.k], f = BIN[RB.k]; while (RB.i < L.length) { f(M, L[RB.i++]); if (!(RB.i & 15) && NAV.now() > until) return false; } }
  [COL, RCK, TRE] = RB.M; sig = RB.s; binT = XX.time; RB = null; return true;
}
function things(x, z, y, r) {
  const k = bkey(Math.floor(x / BC), Math.floor(z / BC)); let L = TRE.get(k);
  if (L) for (let i = 0; i < L.length; i++) { const t = L[i], dx = x - t.x, dz = z - t.z, R = t.R + r; if (dx * dx + dz * dz < R * R && y + 1.55 > t.y && y + .55 < t.y + t.h) return true; }
  L = COL.get(k);
  if (L) for (let i = 0; i < L.length; i++) {
    const c = L[i]; if (c.off) continue; const dx = x - c.x, dz = z - c.z;
    if (c.hw == null) { const R = (c.r || 0) + r; if (dx * dx + dz * dz >= R * R) continue; if (c.top == null && c.h != null) c.top = hAt(c.x, c.z) + c.h; if (c.top != null && y > c.top - .25 || c.bot != null && y + 1.7 < c.bot) continue; return true; }
    if (c.top != null && y > c.top - .25 || c.bot != null && y + 1.7 < c.bot) continue;
    const w = c.yaw || 0, cs = Math.cos(w), sn = Math.sin(w), lx = Math.abs(cs * dx - sn * dz) - c.hw, lz = Math.abs(sn * dx + cs * dz) - c.hd; if (lx >= r || lz >= r) continue; if (lx <= 0 || lz <= 0 || lx * lx + lz * lz < r * r) return true;
  }
  L = RCK.get(k);
  if (L) for (let i = 0; i < L.length; i++) { const g = L[i]; if (g.top < y + .25) continue; const dx = x - g.x, dz = z - g.z, yl = clamp((y + .35 - g.y) / Math.max(g.sy, .05), -1, 1), f = Math.sqrt(Math.max(.2, 1 - yl * yl)) * .82, a = (g.c * dx - g.s * dz) / (g.sx * f + r), b = (g.s * dx + g.c * dz) / (g.sz * f + r); if (a * a + b * b < 1) return true; }
  return false;
}

// ---- 格子 ----------------------------------------------------------------------------------------------------------------
// 一筆 = 某一格的一個可站的面。FL：0 不能站、1 窄（半徑 0.3 才過得去）、2 寬（0.5）；+4 淺水、+8 深水
const G = .5, CAP = window.XX_navCap || 200000, HN = CAP > 1e6 ? 1 << 22 : 1 << 18, HEAD = new Int32Array(HN), KEY = new Int32Array(CAP), NEXT = new Int32Array(CAP), RY = new Float32Array(CAP), RL = new Float32Array(CAP), FL = new Uint8Array(CAP), TER = new Uint8Array(CAP);
const GC = new Float32Array(CAP), PAR = new Int32Array(CAP), STP = new Uint32Array(CAP), DONE = new Uint8Array(CAP), HF = new Float32Array(CAP), HI = new Int32Array(CAP * 2), HV = new Float32Array(CAP * 2); let nr = 1, stamp = 0, hn = 0;
const BAD = [];      // 走著走著真的卡住的地方：一陣子不走
NAV.clear = function () { HEAD.fill(0); nr = 1; ST.clears++; };
const KX = 8192, keyOf = (i, j) => (i + KX) * 16384 + (j + KX) | 0, hash = k => (Math.imul(k, 0x9E3779B1) >>> 10) & HN - 1;
const cx = v => (v + .5) * G, ci = v => Math.floor(v / G);
const SWIM = 1.15, LEAP = 1.7;      // 水深過 1.15 就浮起來；由水裡一躍能上多高的岸（水面上約半公尺）
let FNS = null, fnN = -1, RT = null, CY = -1e9;
function fns() { const L = XX.groundFns; if (FNS && fnN === L.length) return; fnN = L.length; FNS = L.filter(f => typeof f === 'function' && f.label !== 'solid:ground' && f.label !== 'qingming:ground'); const W = XX.world; RT = W && W.route && W.route.face && W.route.stair ? W.route : null; CY = W && W.cloudSea ? W.cloudSea.y : -1e9; }
function evalCell(i, j, y) {      // 從高度 y 走到這一格：站在哪個面、站不站得住。寫進新的一筆，回傳編號
  const x = cx(i), z = cx(j), lim = y + .5, h = hAt(x, z); let g = h; ST.cells++;
  const s = SOL.on ? SOL.ground(x, z, lim) : null; if (s !== null && s > g) g = s;
  for (let n = 0; n < FNS.length; n++) { const f = FNS[n]; if (f.off) continue; const v = f(x, z, y); if (v != null && v > g && v <= lim) g = v; }
  const I = XX.interior, L = QM(), dn = L && L.inPlain && L.inPlain(x, z), dep = (dn ? (h < L.O.y ? waterH(x, z) : -1e3) : h < .5 ? waterH(x, z) : -1e3) - g; if (dep > SWIM) g += dep - SWIM;      // 深水：人浮著，不在水底
  const k = keyOf(i, j), q = hash(k);
  for (let r = HEAD[q]; r; r = NEXT[r]) if (KEY[r] === k && Math.abs(RY[r] - g) < .02) { if (lim > RL[r]) RL[r] = lim; return r; }
  if (nr >= CAP) return -1; const r = nr++; KEY[r] = k; NEXT[r] = HEAD[q]; HEAD[q] = r; RY[r] = g; RL[r] = lim; TER[r] = g === h || dep > SWIM ? 1 : 0; STP[r] = 0;
  let f = 2;
  if (x < XB.x0 + MOVE.edge || x > XB.x1 - MOVE.edge || z < XB.z0 + MOVE.edge || z > XB.z1 - MOVE.edge) f = 0;
  if (f && I && I.active) { const o = I.O, R = I.room.size, a = x - o[0], b = z - o[2]; if (a < .35 || b < .35 || a > R[0] - .35 || b > R[1] - .35) f = 0; else { const E = I.grid; if (E && E.edge && E.edge[Math.floor(b * 2) * E.nx + Math.floor(a * 2)] & 4) f = 0; } }
  else if (f && !dn) {
    if (g < CY + 2) f = 0;                                                         // 雲海
    else if (RT && x > RT.face.x0 && x < RT.face.x1 && z > RT.face.z0 && z < RT.face.z1 && !XX.world.padAt(x, z, .2)) { const q2 = RT.stair.stepAt(x, z), d = q2.d; if (d > 3.5 || g > RT.stair.posAt(q2.step).y + .95) f = 0; }      // 天梯兩旁的山壁攀不上去
  }
  if (f) { if (dep > T.wade || dep > .1 && NAV.shun && NAV.shun(x, z)) f |= 8; else if (dep > .1) f |= 4; }      // NAV.shun(x, z)：這一片淺水也不走進去（旁邊有橋；已經站在裡面的人走得出來）
  if (f && SOL.on) { const S_ = SOL._.SETS, sc = SOL._.setCeil; for (let n = 0; n < S_.length; n++) if (sc(S_[n], x, z, g + .5, g + 1.5) < 1e8) { f = 0; break; } }
  if (f) { if (things(x, z, g, .3) || SOL.on && SOL.blocked(x, z, g, .3)) f = 0; else if (things(x, z, g, .5) || SOL.on && SOL.blocked(x, z, g, .5)) f = f & 12 | 1; }
  if (f && BAD.length) for (const b of BAD) if (b.t > XX.time && Math.abs(b.y - g) < 1.5 && hyp(b.x - x, b.z - z) < b.r) { f = 0; break; }
  FL[r] = f; return r;
}
function cellAt(i, j, y) {
  const k = keyOf(i, j), lim = y + .5; for (let r = HEAD[hash(k)]; r; r = NEXT[r]) if (KEY[r] === k && lim <= RL[r] + 1e-3 && (TER[r] || lim >= RY[r])) return r;
  return evalCell(i, j, y);
}
// 窄窄的一道牆頭嗎（石階的矮邊牆、門檻、矮欄）：兩邊都低下去。格子算起來跨得上去，人斜著走近時低幾公分就撞在牆上。看過就記在 FL（16 看過、32 是）
function ridge(r) {
  if (FL[r] & 16) return (FL[r] & 32) !== 0; const x = cx(iOf(r)), z = cx(jOf(r)), g = RY[r], low = (dx, dz) => Math.max(hAt(x + dx, z + dz), SOL.on ? SOL.ground(x + dx, z + dz, g + .5) : -1e9) < g - .17;
  const v = low(.45, 0) && low(-.45, 0) || low(0, .45) && low(0, -.45); FL[r] |= v ? 48 : 16; return v;
}
const iOf = r => (KEY[r] >>> 14) - KX, jOf = r => (KEY[r] & 16383) - KX;
const wet = r => (FL[r] & 8) !== 0;
function link(a, b) {      // a 走到隔壁的 b 行不行
  if (b < 0 || !(FL[b] & 3) || wet(b) && !wet(a)) return false; const d = RY[b] - RY[a]; return d <= (wet(a) && !wet(b) ? LEAP : TER[b] ? T.up : .55) && d >= -T.down;
}

// ---- 一段路的搜尋（A*，可中斷） ------------------------------------------------------------------------------------------------
function push(r, f) { let i = hn++; while (i > 0) { const p = (i - 1) >> 1; if (HV[p] <= f) break; HV[i] = HV[p]; HI[i] = HI[p]; i = p; } HV[i] = f; HI[i] = r; }
function pop() { const r = HI[0], n = --hn; if (n > 0) { const v = HV[n], x = HI[n]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && HV[c + 1] < HV[c]) c++; if (HV[c] >= v) break; HV[i] = HV[c]; HI[i] = HI[c]; i = c; } HV[i] = v; HI[i] = x; } return r; }
const DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1], NB = new Int32Array(8);
const L_ = { goals: null, r: 1, w: 1.15, max: 0, n: 0, end: 0, hit: 0, back: false };
const hOf = (x, z) => { let m = 1e9; const A = L_.goals; for (let k = 0; k < A.length; k++) { const d = hyp(A[k].x - x, A[k].z - z) - (A[k].r || L_.r); if (d < m) m = d; } return m > 0 ? m * L_.w : 0; };
// 起點：腳下那一格；站在牆邊時那一格可能算不能站，往旁邊找最近的
function seat(x, z, y, R) {
  let b = 0, bd = 1e9, w = 0, wd = 1e9; const i0 = ci(x), j0 = ci(z), n = Math.ceil(R / G);
  for (let a = -n; a <= n; a++) for (let c = -n; c <= n; c++) { const X = cx(i0 + a), Z = cx(j0 + c), d = hyp(X - x, Z - z); if (d >= bd || d > R) continue; const r = cellAt(i0 + a, j0 + c, y + .1); if (!(r > 0 && FL[r] & 3 && Math.abs(RY[r] - y) < 1.3)) continue; if ((a || c) && (!TER[r] && RY[r] - y > .12 && ridge(r) || behind(x, y, z, X, RY[r], Z))) { if (d < wd) { w = r; wd = d; } continue; } b = r; bd = d; }
  return b || w;
}
// 兩點之間隔著一面牆嗎。人貼著牆的時候腳下那格不能站，最近能站的常常是牆的另一邊：由那裡起步，路就一直往牆上撞
function behind(ax, ay, az, bx, by, bz) { if (!SOL.on) return false; const S_ = SOL._.SETS; for (const h of [.6, 1.2]) for (let n = 0; n < S_.length; n++) if (SOL._.setSeg(S_[n], ax, ay + h, az, bx, by + h, bz, true) <= 1) return true; return false; }
function legStart(from, goals, r, max, w, back) {
  const s = seat(from.x, from.z, from.y, 1.6); L_.goals = goals; L_.r = r; L_.max = max; L_.w = w; L_.n = 0; L_.end = 0; L_.hit = -1; L_.back = !!back; hn = 0; stamp++; if (!s) return false;
  STP[s] = stamp; GC[s] = 0; PAR[s] = 0; DONE[s] = 0; push(s, 0); return true;
}
function legStep(until) {      // 0 = 還沒完，1 = 到了，2 = 走遍了到不了，3 = 超過上限
  const back = L_.back;
  while (hn > 0) {
    if (!(L_.n & 1) && NAV.now() > until) return 0;
    const a = pop(); if (DONE[a]) continue; DONE[a] = 1; const i = iOf(a), j = jOf(a), x = cx(i), z = cx(j), y = RY[a]; L_.n++; ST.nodes++;
    for (let k = 0; k < L_.goals.length; k++) { const q = L_.goals[k]; if (hyp(q.x - x, q.z - z) <= (q.r || L_.r) && (q.y == null || Math.abs(q.y - y) < (q.dy || 2))) { L_.end = a; L_.hit = k; return 1; } }
    if (L_.n > L_.max || nr > CAP - 64) return 3;
    for (let k = 0; k < 8; k++) {
      if (k > 3) { const p = k < 6 ? 0 : 1, q = k & 1 ? 3 : 2; if (!NB[p] || !NB[q]) continue; }      // 斜走：兩旁都要通
      const b = cellAt(i + DI[k], j + DJ[k], back ? y + .5 : wet(a) ? y + LEAP - .5 : y), ok = back ? b > 0 && FL[b] & 3 && !wet(b) && link(b, a) : link(a, b); if (k < 4) NB[k] = ok ? 1 : 0; if (!ok || STP[b] === stamp && DONE[b]) continue;
      const f = FL[b], dy = RY[b] - y; let c = k > 3 ? .7071 : .5; if ((f & 3) === 1) c *= 1.7; if (f & 4) c *= 1.8; if (f & 8) c *= 6; const up = back ? -dy : dy, ter = TER[back ? a : b]; if (ter ? up > .32 : up > .12 && ridge(back ? a : b)) c = ter ? c * 1.7 : c + 25; else if (up < -.6) c *= 2;      // 翻矮牆：沒有別的路才走
      const g = GC[a] + c; if (STP[b] === stamp && g >= GC[b]) continue; if (STP[b] !== stamp) { STP[b] = stamp; DONE[b] = 0; HF[b] = hOf(cx(i + DI[k]), cx(j + DJ[k])); } GC[b] = g; PAR[b] = a; if (hn < HI.length - 1) push(b, g + HF[b]);
    }
  }
  return 2;
}
// 走出來的格子接到 job 的點列後面
const RV = [];
function legTake(job) {
  RV.length = 0; for (let r = L_.end; r; r = PAR[r]) RV.push(r);
  for (let k = RV.length - 1; k >= 0; k--) { const r = RV[k], x = cx(iOf(r)), z = cx(jOf(r)), A = job.pts, n = A.length; if (n && hyp(A[n - 3] - x, A[n - 1] - z) < .1) continue; if (n) job.len += hyp(A[n - 3] - x, A[n - 1] - z); A.push(x, RY[r], z); }
}

// ---- 道路圖 --------------------------------------------------------------------------------------------------------------
const GR = Object.create(null), BAN = new Map(), LONG = new Set();
function graph(map) {
  const g0 = GR[map]; if (g0) return g0; const N = [], E = [], t0 = NAV.now();
  const node = (x, y, z, l) => { N.push({ x, y, z, l }); E.push([]); return N.length - 1; }, edge = (a, b, d) => { E[a].push(b, d); E[b].push(a, d); };
  const line = (pts, l) => { let p = -1; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[i + 1], q = node(a[0], a[1], a[2], l); if (p >= 0) edge(p, q, hyp(N[p].x - a[0], N[p].z - a[2])); p = q; if (!b) break; const d = hyp(b[0] - a[0], b[2] - a[2]), n = Math.floor(d / 11); for (let k = 1; k <= n; k++) { const t = k / (n + 1), m = node(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, l); edge(p, m, d / (n + 1)); p = m; } } };
  try {
    const W = XX.world, q = QM();
    if (map === 'up') { for (const p of W.paths || []) if (!p.tianti) line(p.pts, p.id); const s = W.route && W.route.stair; if (s) { const a = []; for (const n of s.nodes) a.push(n.x != null ? [n.x, n.y, n.z] : n); line(a, 'tianti'); }
      for (const s2 of W.sites || []) if (s2.kind === 'bridge' && s2.a && s2.b) line([s2.a, s2.b].map(v => { const x = v.x != null ? v.x : v[0], z = v.z != null ? v.z : v[v.length - 1]; return [x, XX.groundY(x, z), z]; }), 'br_' + s2.id); }
    else if (map === 'qz' && q && q.QM && q.QM.ROADS) { let k = 0; for (const [p] of q.QM.ROADS) { const a = []; let lx = 1e9, lz = 1e9; p.pts.forEach((v, i) => { if (hyp(v[0] - lx, v[1] - lz) < 9 && i < p.pts.length - 1) return; lx = v[0]; lz = v[1]; const x = q.O.x - v[0], z = q.O.z + v[1]; a.push([x, hAt(x, z), z]); }); line(a, 'r' + k++); } }
    for (const o of NAV.anchors) if (o.map === map) { const a = N.length; line(o.pts, o.id); N[a].e = N[N.length - 1].e = true; }
    for (const n of N) if (n.l.startsWith('way_')) { const h = hAt(n.x, n.z), v = SOL.on ? SOL.ground(n.x, n.z, n.y + 5) : null; n.y = v !== null && Math.abs(v - n.y) < Math.abs(h - n.y) ? v : h; }      // 補充路線的高度是兩點內插的：落到真正的地面
    if (map === 'qz' && SOL.on) for (const n of N) { const h = hAt(n.x, n.z); if (n.l[0] !== 'r') continue; n.y = h; if (waterH(n.x, n.z) < h + .5) continue; const y = SOL.ground(n.x, n.z, h + 9); if (y !== null && y > h) n.y = y; }      // 過河的地方是橋面
    const H = new Map(), hk = (i, j) => (i + 999) * 2048 + j + 999;      // 不同的路靠在一起：接起來（17 m 一格，只比鄰格）
    for (let b = 0; b < N.length; b++) {
      const B = N[b], i = Math.floor(B.x / 17), j = Math.floor(B.z / 17); for (let p = i - 1; p <= i + 1; p++) for (let q = j - 1; q <= j + 1; q++) { const L = H.get(hk(p, q)); if (L) for (const a of L) { const A = N[a]; if (A.l === B.l) continue; const d = hyp(A.x - B.x, A.z - B.z), w = A.e || B.e; if (d < (w ? 17 : 10) && Math.abs(A.y - B.y) < (w ? 5 : 2.5)) edge(a, b, d * 1.2 + .5); } }
      const L = H.get(hk(i, j)); if (L) L.push(b); else H.set(hk(i, j), [b]);
    }
  } catch (e) { XX.logErr('nav.graph', e); }
  mark('graph', t0); return N.length || map !== 'up' && map !== 'qz' ? GR[map] = { N, E } : { N, E };
}
NAV.anchors = [];      // 別的模組要補的路線：{ map: 'up'|'qz', id, pts: [[x,y,z],…] }
NAV.graph = graph; NAV.regraph = () => { OUT.length = 0; BAN.clear(); LONG.clear(); for (const k in GR) delete GR[k]; };
const eb = (a, b) => a < b ? a * 65536 + b : b * 65536 + a;
const off = (a, b) => { const d = hyp(a.x - b.x, a.z - b.z), h = a.y == null || b.y == null ? 0 : Math.abs(a.y - b.y); return d * 1.35 + h * 2.5 + Math.max(0, h - 2 - d * .2) * 40 + 4; };      // 離開道路的一段：比走路貴；高低差大過坡度 0.2 的多半是崖
// 大略的走法：回傳要依序經過的點 [{x,y,z,n}]，最後一個是目的地；null = 沒有別的走法了
// job.inN / outN：已經證實走得到的上路處與下路處（connect 找到的）
function plan(job) {
  const F = job.at, D = job.goals[0], g = graph(job.map), N = g.N, n = N.length, B = job.ban, d0 = hyp(F.x - D.x, F.z - D.z), dir = B.has('direct') || job.outN != null && !job.final ? 1e9 : off(F, D);
  if (job.goals.length > 1 || d0 < 14 || !n) return B.has('direct') ? null : [D];
  const c = new Float64Array(n).fill(1e9), from = new Int32Array(n).fill(-1), done = new Uint8Array(n); let end = -1, best = dir;
  if (job.inN != null) c[job.inN] = 0; else for (let i = 0; i < n; i++) if (hyp(N[i].x - F.x, N[i].z - F.z) < T.entry) c[i] = off(F, N[i]);
  hn = 0; for (let i = 0; i < n; i++) if (c[i] < best) push(i, c[i]);
  while (hn > 0) {
    const m = HV[0], a = pop(); if (done[a]) continue; if (m >= best) break; done[a] = 1;
    if (job.outN != null ? a === job.outN : true) { const e = c[a] + (job.outN != null ? 0 : off(N[a], D)); if (e < best) { best = e; end = a; } }
    const E = g.E[a]; for (let k = 0; k < E.length; k += 2) { const b = E[k]; if (done[b]) continue; const q = eb(a, b), t = BAN.size ? BAN.get(q + job.map) : 0, v = m + E[k + 1] + (t && t > XX.time ? 250 : 0) + (job.bad.size ? (job.bad.get(q) || 0) * 400 : 0);      // 走不通過的一段：不是禁止，是很貴（別處都不通時還是要再試）
      if (v < c[b]) { c[b] = v; from[b] = a; push(b, v); } }
  }
  if (end < 0) return dir < 1e9 ? [D] : null;
  const L = []; for (let a = end; a >= 0; a = from[a]) L.push(a); L.reverse();
  const out = []; let p = F; for (let k = 0; k < L.length; k++) { const q = N[L[k]]; if (k === 0 || k === L.length - 1 || hyp(q.x - p.x, q.z - p.z) > 24 || hyp(N[L[k + 1]].x - p.x, N[L[k + 1]].z - p.z) > 34) { out.push({ x: q.x, y: q.y, z: q.z, n: L[k] }); p = q; } }
  out.ids = L; out.push(D); return out;
}

// ---- 工作 ----------------------------------------------------------------------------------------------------------------
const JOBS = []; let cur = null;
const groundOf = g => { try { return XX.groundY(g.x, g.z, hyp(g.x - P.x, g.z - P.z) < 25 ? P.y + 2 : undefined); } catch (e) { return undefined; } };
// goal：{x,z,y?,r?} 或一串（近處的幾個，找走得到的最近那個）。回傳 job：state 'run'|'ok'|'fail'、pts（x,y,z 連著放）、len、hit、why
NAV.find = function (goal, o) {
  o = o || {}; const A = Array.isArray(goal) ? goal : [goal], f = o.from || P;
  const job = { state: 'run', goals: A.map(g => ({ x: g.x, z: g.z, y: isFinite(g.y) && g.y != null ? g.y : groundOf(g), r: g.r, dy: g.dy })), goal: A[0], r: o.r || 1.2, rMax: o.rMax || 0, max: o.max || 0, cb: o.cb, from: { x: f.x, y: f.y, z: f.z }, at: { x: f.x, y: f.y, z: f.z }, map: NAV.mapOf(f.x, f.z), pts: [], len: 0, hit: 0, why: '', ban: new Set(), bad: new Map(), gen: 0, wipes: 0, live: !!o.live, via: null, vi: 0, leg: false, tries: 0, ms: 0, frames: 0, t0: XX.time, first: false, done0: false };
  ST.finds++; if (!A.length || !isFinite(A[0].x)) { end(job, 'fail', 'none'); return job; }
  if (A.length === 1 && job.map !== NAV.mapOf(A[0].x, A[0].z)) { end(job, 'fail', 'map'); return job; }
  if (o.front) JOBS.unshift(job); else JOBS.push(job); return job;
};
NAV.cancel = function (job) { if (!job) { while (JOBS.length) NAV.cancel(JOBS[0]); return; } const i = JOBS.indexOf(job); if (i >= 0) JOBS.splice(i, 1); if (cur === job) cur = null; if (job.state === 'run') { job.state = 'fail'; job.why = 'cancel'; } };
// 走得到嗎：cb(true|false, job)。只找附近（max 預設 9000 格）
NAV.reachable = (goal, o, cb) => NAV.find(goal, Object.assign({ max: 9000 }, o, { cb: j => cb && cb(j.state === 'ok', j) }));
NAV.busy = () => JOBS.length;
function end(job, st, why) {
  if (job.state !== 'run') return; job.state = st; job.why = why || ''; const i = JOBS.indexOf(job); if (i >= 0) JOBS.splice(i, 1); if (cur === job) cur = null;
  ST[st === 'ok' ? 'ok' : 'fail']++; ST.lastMs = job.ms; ST.lastFrames = job.frames; if (job.cb) { try { job.cb(job); } catch (e) { XX.logErr('nav.cb', e); } }
}
function fresh(until) {      // 場景變了、過了一陣子：重建索引、丟掉舊格子。回傳可以開始算了嗎
  if (RB || signature() !== sig || XX.time - binT > 45) { const t = NAV.now(), ok = bins(until); mark('bins', t); if (!ok) return false; wipe = true; }
  while (BAD.length && BAD[0].t < XX.time) { BAD.shift(); wipe = true; } if (wipe || nr > CAP * .6) { wipe = false; NAV.clear(); } return true;
}
// 目的地旁邊下一個能站、而且還沒走遍過的地方。礦石頂上、樹根間常有幾格自成一塊的死角，由那裡倒著找會以為整個目的地走不到
function nextSeat(job) {
  const D = job.goals[0]; while (job.si < 25) { const i = job.si++, R = i ? 1 + (i - 1 >> 3) : 0, a = i ? (i - 1 & 7) * .785 : 0; if (R && (R < job.r * .4 || R > job.r + .01)) continue; const x = D.x + Math.sin(a) * R, z = D.z + Math.cos(a) * R, c = seat(x, z, D.y, 1.6); if (!c || DONE[c] && job.sts.includes(STP[c])) continue; if (legStart({ x, y: D.y, z }, job.L, 1.8, T.last, 1.1, true)) { job.sts.push(stamp); return true; } }
  return false;
}
// 樂觀的走法不通時：由那一頭往外找，真正走得到的是哪一段路（也可能直接碰到另一頭）。back = 由目的地倒著找
function connect(job, back) {
  const g = graph(job.map), D = job.goals[0], A = back ? D : job.from, L = [], C = g.N.map((n, i) => [i, off(A, n)]).sort((a, b) => a[1] - b[1]);
  for (const [i] of C) { const n = g.N[i]; if (L.length >= 14) break; if (L.every(q => hyp(q.x - n.x, q.z - n.z) > 22)) L.push({ x: n.x, y: n.y, z: n.z, r: 1.8, dy: 2.6, n: i }); }
  L.push(back ? { x: job.from.x, y: job.from.y, z: job.from.z, r: 1.2, n: -1 } : { x: D.x, y: D.y, z: D.z, r: job.r, n: -1 });
  job.con = back ? 2 : 1; let s = false; if (back) { job.L = L; job.si = 0; job.sts = []; s = nextSeat(job); } else s = legStart(A, L, 1.8, T.last, 1.1, false);
  if (!s) return false; job.leg = true; return true;
}
function beginLeg(job) {      // 下一段；false = 沒有別的走法
  if (!job.via && !job.asked) { job.asked = true; const D = job.goals[0]; if (job.goals.length === 1 && !job.max && hyp(D.x - job.at.x, D.z - job.at.z) > 60) for (const o of OUT) if (o.map === job.map && o.t > XX.time && Math.abs(o.r - job.r) < .01 && hyp(o.x - D.x, o.z - D.z) < .3) { job.outN = o.n; job.tail = o.A; break; } }
  if (!job.via) { job.via = plan(job); job.vi = 0; if (!job.via && !job.final && (job.inN != null || job.outN != null)) { job.final = true; job.ban.clear(); job.bad.clear(); job.inN = job.outN = job.head = job.tail = null; restart(job); job.via = [job.goals[0]]; }      // 圖上接不起來：最後直接找一次
    if (!job.via) { job.why = 'none'; return false; } if (job.inN != null) { if (job.via[0].n === job.inN) job.vi = 1; } }
  const g = job.via[job.vi], last = job.vi === job.via.length - 1, near = hyp(g.x - job.at.x, g.z - job.at.z);
  if (last && job.tail) { const A = job.tail, n = job.pts.length; for (let k = 0; k < A.length; k += 3) { const m = job.pts.length; if (m) job.len += hyp(A[k] - job.pts[m - 3], A[k + 2] - job.pts[m - 1]); job.pts.push(A[k], A[k + 1], A[k + 2]); } void n; job.vi++; return true; }
  const goals = last ? job.goals : [{ x: g.x, y: g.y, z: g.z, r: 1.8, dy: 3.2 }];
  if (!legStart(job.at, goals, job.r, job.max || (job.final || LONG.size && LONG.has(legKey(job)) ? T.last : last || job.vi === 0 ? T.near : T.road), near > 70 ? 1.6 : near > 30 ? 1.3 : 1.12, false)) { job.why = 'shut'; return false; }
  job.leg = true; return true;
}
// 從頭來過（格子都還記著，重走一遍很快）；已經在走的人從腳下算起
const OUT = [];      // 目的地那一頭怎麼接上路（倒著找很貴）：記幾個，重算時直接用
function restart(job) { const f = job.live && !P.air ? P : job.from; if (hyp(f.x - job.from.x, f.z - job.from.z) > 1.5) job.inN = job.head = null; job.from = { x: f.x, y: f.y, z: f.z }; job.pts.length = 0; job.len = 0; job.gen++; job.via = null; job.at = job.from; if (job.head) for (let k = 0; k < job.head.length; k++) job.pts.push(job.head[k]); if (job.head) job.at = { x: job.head[job.head.length - 3], y: job.head[job.head.length - 2], z: job.head[job.head.length - 1] }; }
const legKey = job => job.vi > 0 && job.vi < job.via.length - 1 ? eb(job.via[job.vi - 1].n, job.via[job.vi].n) + job.map : '';      // 圖上哪兩點之間
function failLeg(job, res) {      // 這一段不通：記下來，換一條。回傳 '' 繼續，否則是原因
  const V = job.via, last = job.vi === V.length - 1, g = V[job.vi]; job.leg = false;
  if (job.max || job.goals.length > 1) return 'none';
  { const k = legKey(job); if (res === 3 && k && !LONG.has(k) && (job.deep | 0) < 6) { job.deep = (job.deep | 0) + 1; LONG.add(k); return ''; } }      // 圖上相鄰、實際要繞一大圈（楓谷上神道那一段）：放大範圍再找一次，不要馬上當作不通；記住這一段，下次直接用大的
  if (res === 2 && job.vi === 0 && L_.n < 300) return 'shut';                    // 起點這一小塊四面不通
  if (V.length === 1 && res === 2) return 'none';                                // 由起點走遍了
  if (++job.tries > 20) return 'none';
  if (last) { job.ban.add('direct'); if (job.outN != null) return 'none'; restart(job); return connect(job, true) ? '' : 'goal'; }
  if (job.vi === 0) { if (job.inN != null) return 'none'; restart(job); return connect(job, false) ? '' : 'shut'; }
  const I = V.ids, a = I.indexOf(V[job.vi - 1].n), b = I.indexOf(g.n); for (let k = a; k < b; k++) { job.bad.set(eb(I[k], I[k + 1]), (job.bad.get(eb(I[k], I[k + 1])) || 0) + 1); BAN.set(eb(I[k], I[k + 1]) + job.map, XX.time + 900); } job.head = job.head && job.live ? null : job.head; if (job.live) job.inN = null; restart(job); return '';
}
function legPts(rev) { RV.length = 0; for (let r = L_.end; r; r = PAR[r]) RV.push(r); if (!rev) RV.reverse(); const A = []; for (const r of RV) A.push(cx(iOf(r)), RY[r], cx(jOf(r))); return A; }
function connected(job) {      // connect 的結果
  const back = job.con === 2, g = L_.goals[L_.hit], A = legPts(back); job.con = 0; job.leg = false;
  if (g.n < 0) { job.pts.length = 0; job.gen++; for (const v of A) job.pts.push(v); job.len = 0; for (let k = 3; k < A.length; k += 3) job.len += hyp(A[k] - A[k - 3], A[k + 2] - A[k - 1]); end(job, 'ok'); return; }
  if (back) { job.outN = g.n; job.tail = A; const D = job.goals[0]; OUT.unshift({ map: job.map, x: D.x, z: D.z, r: job.r, n: g.n, A, t: XX.time + 240 }); OUT.length = Math.min(OUT.length, 6); } else { job.inN = g.n; job.head = A; restart(job); }
  job.via = null;
}
function work(job, until) {
  if (!job.done0) { fns(); if (!fresh(until)) return; job.done0 = true; if (NAV.now() > until) return; }
  for (;;) {
    if (job.con < 0) { job.con = -job.con; if (!connect(job, job.con === 2)) { end(job, 'fail', 'none'); return; } }      // 被別的工作插隊，重找
    if (!job.leg) { const t = NAV.now(), ok = beginLeg(job); mark('plan', t); if (!ok) { end(job, 'fail', job.why || 'none'); return; } if (job.leg && NAV.now() > until) return; }
    if (!job.leg) { end(job, 'ok'); return; }                                    // 最後一段早就算好了（tail）
    const r = legStep(until); if (!r) return;
    if (r === 3 && nr > CAP - 65) { NAV.clear(); if (++job.wipes > 2) { end(job, 'fail', 'far'); return; } job.leg = job.con ? connect(job, job.con === 2) : false; if (NAV.now() > until) return; continue; }
    if (job.con) { if (r === 1) { connected(job); if (job.state !== 'run') return; } else if (r === 2 && job.con === 2 && L_.n < 1500 && nextSeat(job)) { if (NAV.now() > until) return; } else { end(job, 'fail', r === 3 ? 'far' : job.con === 2 ? 'goal' : 'shut'); return; } }
    else if (r === 1) { legTake(job); job.leg = false; const a = job.pts, n = a.length; job.at = { x: a[n - 3], y: a[n - 2], z: a[n - 1] }; if (job.vi++ >= job.via.length - 1) { job.hit = L_.hit; end(job, 'ok'); return; } }
    else { const t = NAV.now(), w = failLeg(job, r); mark('connect', t); if (w) { end(job, 'fail', w); return; } }
    if (NAV.now() > until) return;
  }
}
NAV.tick = function () {
  if (!JOBS.length) return; const t0 = NAV.now(), job = cur = JOBS[0], b = !job.pts.length && (job.live || XX.time - job.t0 < .5) ? T.msFirst : T.ms; job.frames++;
  // 格子共用，一次只算一段；同一幀做完一件還有時間就做下一件
  for (let k = 0; k < 6 && JOBS.length; k++) { const j = JOBS[0], a = NAV.now(); if (j !== last_ && last_ && last_.state === 'run' && last_.leg) { last_.leg = false; if (last_.con) last_.con = -last_.con; } last_ = j; try { work(j, t0 + b); } catch (e) { XX.logErr('nav', e); end(j, 'fail', 'error'); } j.ms += NAV.now() - a; if (NAV.now() - t0 > b) break; }
  const d = NAV.now() - t0; ST.msTotal += d; if (d > ST.msMax) ST.msMax = d;
};
let last_ = null;
XX.reg('tick', function navTick() { NAV.tick(); }, 'navTick');

// ---- 沿路走 --------------------------------------------------------------------------------------------------------------
// 直線走得過去嗎（一路都是能站的格子，高低接得上）
function clear2(ax, az, ay, bx, bz, by, tight) {
  const d = hyp(bx - ax, bz - az), n = Math.ceil(d / .22), sx = (bx - ax) / n, sz = (bz - az) / n; let y = ay, pi = ci(ax), pj = ci(az), pr = 0;
  for (let k = 1; k <= n; k++) { const i = ci(ax + sx * k), j = ci(az + sz * k); if (i === pi && j === pj) continue; const r = cellAt(i, j, y); if (r < 0) return false; const f = FL[r]; if (!(f & 3) || f & 8 && !P.swim || !tight && (f & 7) !== 2 || RY[r] - y > (TER[r] ? T.up : tight ? .55 : .43) || !tight && !TER[r] && RY[r] - y > .12 && ridge(r) || y - RY[r] > T.down) return false; if (i !== pi && j !== pj) { const a = cellAt(i, pj, y), b = cellAt(pi, j, y); if (a < 0 || b < 0 || !(FL[a] & 3) || !(FL[b] & 3)) return false; } y = RY[r]; pi = i; pj = j; pr = r; }
  return !pr || Math.abs(y - by) < 1.2;
}
NAV.clearLine = (a, b, tight) => { fns(); return clear2(a.x, a.z, a.y, b.x, b.z, b.y, tight); };
// new XX.nav.Walker()：go(goal, {r, rMax}) 開始；每幀 tick(dt) → state：'plan' 等路、'walk'、'arrived'、'fail'（why）、'idle'。
// dx、dz 是世界方向（單位長），m 是快慢 0..1（1 = 跑）。goal 可以是會動的物件（每半秒看一次位置）
NAV.Walker = class {
  constructor() { this.state = 'idle'; this.why = ''; this.dx = 0; this.dz = 0; this.m = 0; this.left = 0; this.replans = 0; this.stucks = 0; this.job = null; this.goal = null; this.cnt = { replans: 0, stucks: 0 }; }
  go(goal, o) { this.stop(); o = o || {}; this.goal = goal; this.r = o.r || 1.2; this.rMax = o.rMax || 0; this.r0 = this.r; this.tries = 0; this.state = 'plan'; this.why = ''; this.replans = 0; this.stucks = 0; this.loops = 0; this.best = 1e9; this.bT = 0; this.ask(); return this; }
  stop() { if (this.job) NAV.cancel(this.job); this.job = null; this.state = 'idle'; this.m = 0; this.pts = null; this.k = 0; this.li = -1; this.st = 0; this.chk = 0; this.sx = P.x; this.sz = P.z; this.sT = 0; this.left = 0; this.side = 0; this.avT = 0; }
  ask() { const g = this.goal; this.gx = g.x; this.gz = g.z; if (this.job) NAV.cancel(this.job); this.job = NAV.find({ x: g.x, z: g.z, y: isFinite(g.y) ? g.y : undefined, r: this.r, dy: g.dy }, { r: this.r, front: true, live: true }); this.pts = this.job.pts; this.gen = 0; this.k = 0; this.li = -1; this.sT = 0; this.sx = P.x; this.sz = P.z; }
  end(s, w) { this.state = s; this.why = w || ''; this.m = 0; if (this.job) NAV.cancel(this.job); this.job = null; return s; }
  again(why) {      // 重算一次；太多次就認了
    if (++this.tries > 5) return this.end('fail', why || 'stuck'); this.replans++; this.cnt.replans++; this.state = 'plan'; this.ask(); return 'plan';
  }
  tick(dt) {
    if (this.state !== 'plan' && this.state !== 'walk') return this.state; const g = this.goal, J = this.job;
    // 會動的目標：近了多看幾次；離得遠時挪一點不必重算
    if ((this.chk -= dt) <= 0) { this.chk = .4; const mv = hyp(g.x - this.gx, g.z - this.gz), d = hyp(g.x - P.x, g.z - P.z); if (mv > Math.max(1.3, Math.min(12, d * .15))) { this.state = 'plan'; this.ask(); return this.state; } }
    if (hyp(g.x - P.x, g.z - P.z) <= this.r + .12 && (g.y == null || !isFinite(g.y) || Math.abs(g.y - P.y) < (g.dy || 2))) return this.end('arrived');
    if (J.state === 'fail') { if (BAD.length && J.why !== 'map' && this.tries < 5) { BAD.length = 0; wipe = true; return this.again('stuck'); } if (this.rMax > this.r + .2 && (J.why === 'none' || J.why === 'goal')) { this.r = this.rMax; this.state = 'plan'; this.ask(); return this.state; } if (this.tries < 3 && (J.why === 'none' || J.why === 'goal') && hyp(g.x - this.gx, g.z - this.gz) > .2) return this.again(J.why); return this.end('fail', J.why); }      // 對方正在走動：站的地方剛好不通，換個時候再問
    if (J.gen !== this.gen) { this.gen = J.gen; this.k = 0; this.li = -1; } const A = J.pts, n = A.length / 3; if (!n) { this.m = 0; return this.state = 'plan'; }
    this.state = 'walk';
    // 走到第幾點了。已經走到正要去的那一點：路繞個彎回來時，最近的點會認錯，直接算到那裡
    if (this.li > this.k && hyp(A[this.li * 3] - P.x, A[this.li * 3 + 2] - P.z) < .5) this.k = this.li;
    let b = this.k, bd = 1e9; for (let i = Math.max(0, this.k - 2), e = Math.min(n - 1, this.k + 14); i <= e; i++) { const d = hyp(A[i * 3] - P.x, A[i * 3 + 2] - P.z) + Math.abs(A[i * 3 + 1] - P.y) * .4; if (d < bd) { bd = d; b = i; } }
    if (b > this.k) this.k = b; if (bd > 3.2 && !P.air && (this.offT = (this.offT || 0) - dt) <= 0) {      // 離開了算好的路：抄近路是正常的；真的偏了，先看看能不能直接接回去，不行才重算
      this.offT = .15; const q = this.li * 3; if (!(this.li > this.k && hyp(A[q] - P.x, A[q + 2] - P.z) < 14 && clear2(P.x, P.z, P.y, A[q], A[q + 2], A[q + 1], true))) {
        let j = Math.min(n - 1, this.k + 50); for (; j >= this.k; j -= 3) if (hyp(A[j * 3] - P.x, A[j * 3 + 2] - P.z) < 12 && clear2(P.x, P.z, P.y, A[j * 3], A[j * 3 + 2], A[j * 3 + 1], true)) break;
        if (j < this.k) { if (this.tries < 5) this.tries += .34; return this.again('off'); } this.k = this.li = j;
      }
    }
    if (this.k >= n - 1 && J.state === 'run') { this.m = 0; this.sT = 0; return this.state; }      // 後面的路還在算
    if (this.k >= n - 1 && bd < .35) {      // 路走完了。終點是格子的中心，離目標比 r 多幾公分是常有的：在構得著的範圍裡就是到了
      if (hyp(g.x - P.x, g.z - P.z) <= Math.max(this.rMax, this.r + .5) && (g.y == null || !isFinite(g.y) || Math.abs(g.y - P.y) < (g.dy || 2))) return this.end('arrived'); return this.again('off');
    }
    // 看得到的最遠一點：每 0.1 秒試著往前推，試過的不重來
    if (this.li < this.k + 1) { this.li = Math.min(n - 1, this.k + 1); }
    if ((this.st -= dt) <= 0) { this.st = .08; let j = Math.min(n - 1, this.k + 26); for (; j > this.li; j = j - this.li > 4 ? (j + this.li) >> 1 : j - 1) if (hyp(A[j * 3] - P.x, A[j * 3 + 2] - P.z) < 13 && clear2(P.x, P.z, P.y, A[j * 3], A[j * 3 + 2], A[j * 3 + 1])) break; if (j > this.li) this.li = j; else if (this.li > this.k + 3 && !clear2(P.x, P.z, P.y, A[this.li * 3], A[this.li * 3 + 2], A[this.li * 3 + 1], true)) this.li = Math.min(n - 1, this.k + 2); }
    // 上了大路的入口才折回來：前面的路要是又繞回身邊，直接切過去，省得走一段回頭路
    if ((this.cutT = (this.cutT || 0) - dt) <= 0) {
      this.cutT = .3; for (let j = Math.min(n - 1, this.k + 170), c = 3; j > this.k + 20 && c; j -= 2) { const d = hyp(A[j * 3] - P.x, A[j * 3 + 2] - P.z); if (d > 9 || (j - this.k) * .5 < d * 1.8 + 4 || Math.abs(A[j * 3 + 1] - P.y) > 1.2) continue; if (clear2(P.x, P.z, P.y, A[j * 3], A[j * 3 + 2], A[j * 3 + 1])) { this.k = this.li = j; break; } c--; j -= 4; }
    }
    const q = this.li * 3; let dx = A[q] - P.x, dz = A[q + 2] - P.z; const l = hyp(dx, dz) || 1; dx /= l; dz /= l;
    let left = l; for (let i = this.li; i < n - 1; i += 3) { const e = Math.min(n - 1, i + 3); left += hyp(A[e * 3] - A[i * 3], A[e * 3 + 2] - A[i * 3 + 2]); } this.left = left + (J.state === 'run' ? hyp(g.x - J.at.x, g.z - J.at.z) * 1.2 : 0);
    // 走了十幾秒卻沒有更近：在兜圈子
    if (J.state === 'ok') { if (this.left < this.best - 2) { this.best = this.left; this.bT = 0; } else if ((this.bT += dt) > 12) { this.best = 1e9; this.bT = 0; if (++this.loops > 2) return this.end('fail', 'stuck'); return this.again('stuck'); } }
    // 有人擋在正前方：從旁邊讓過去
    if ((this.avT -= dt) <= 0) { this.avT = .15; this.side = 0; const E = XX.enemySys, F = E && E.figures, gl = hyp(g.x - P.x, g.z - P.z); if (F && l > 1) for (let i = 0; i < F.length; i++) { const f = F[i], ex = f.x - P.x, ez = f.z - P.z; if (ex > 2.4 || ex < -2.4 || ez > 2.4 || ez < -2.4 || f.hide || f.dead || Math.abs(f.y - P.y) > 1.5 || gl < 3 && hyp(f.x - g.x, f.z - g.z) < 1) continue; const a = ex * dx + ez * dz, c = ex * dz - ez * dx; if (a < .1 || Math.abs(c) > .75) continue; const s = c > 0 ? -1 : 1; for (const v of [s, -s]) { const X = P.x + (dx + dz * v * .8) * 1.3, Z = P.z + (dz - dx * v * .8) * 1.3; if (clear2(P.x, P.z, P.y, X, Z, P.y)) { this.side = v; break; } } break; } }
    if (this.side) { const s = this.side * .7, ux = dx + dz * s, uz = dz - dx * s, ul = hyp(ux, uz); dx = ux / ul; dz = uz / ul; }
    if (P.swim && l < 1.4 && A[q + 1] - P.y > .5) S.act.jump = true;      // 岸比水面高：一躍上去
    this.dx = dx; this.dz = dz; const sp = MOVE.run * (typeof window.XX_speedMul === 'function' ? window.XX_speedMul() : 1), end = this.li === n - 1 && J.state !== 'run';
    this.m = clamp((l + (end ? .2 : .5)) / (sp * (end ? .3 : .22)), .34, 1);
    // 卡住了嗎
    this.sT += dt; if (hyp(P.x - this.sx, P.z - this.sz) > .7) { this.sx = P.x; this.sz = P.z; this.sT = 0; if (this.tries > 0) this.tries = Math.max(0, this.tries - .04); }
    else if (this.sT > 1 && XX.canMove()) { this.stucks++; this.cnt.stucks++; this.sT = 0; if (hyp(g.x - P.x, g.z - P.z) <= this.rMax) return this.end('arrived'); BAD.push({ x: P.x + dx * .9, z: P.z + dz * .9, y: P.y, r: .5, t: XX.time + 40 }); wipe = true; return this.again('stuck'); }
    return this.state;
  }
};
NAV._ = { bins, reached: (i, j) => { let c = 0; const k = keyOf(i, j); for (let r = HEAD[hash(k)]; r; r = NEXT[r]) if (KEY[r] === k && STP[r] === stamp && DONE[r]) c++; return c; }, cellAt, FL, RY, legStart, legStep, plan, BAD, JOBS, things, fresh, fns, seat, cx, ci, iOf, jOf, PAR, STP, DONE, stamp: () => stamp, recs: (i, j) => { const a = [], k = keyOf(i, j); for (let r = HEAD[hash(k)]; r; r = NEXT[r]) if (KEY[r] === k) a.push(r); return a; } };
})();
