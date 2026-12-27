// 99-in-2-grid.js — 室內空間引擎（二）：半格網、佔位、牆與物件的碰撞、尋路、走得到嗎；執行中增減、移動、轉動物件。
//   一格一公尺，網以半公尺為單位。物件的 x、z 是佔地的中心（房間座標，左上角為原點），r 為 0–3 四個方向（正面朝 z+、x+、z−、x−）。
//   層：0 鋪地（蓆、毯，可踩）1 落地 2 桌面 3 掛牆。各層互不相撞。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior; if (!IN) return;
const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, P = S.player, PI = Math.PI;
const G = IN.grid = { nx: 0, nz: 0, occ: null, edge: null, lay: null, ver: 0 }, LAY = { rug: 0, floor: 1, top: 2, wall: 3 };
const HT = .1, HERO = .3;
let floors = [], walls = [], objs = IN.objs = [], cols = [], nextId = 1, flood = null, floodV = -1;
IN.walls = () => walls; IN.floors = () => floors;

// ---- 房間 → 牆與地 -------------------------------------------------------------------------------------------------------
function opening(o, L, h, kind) { const w = o.w || (kind === 'door' ? 1.4 : 1.5), a = clamp(o.at - w / 2, .05, L - .1), b = clamp(o.at + w / 2, .1, L - .05); return Object.assign({ kind, a, b, y0: kind === 'door' ? 0 : o.y == null ? .85 : o.y, y1: kind === 'door' ? Math.min(o.h || 2.25, h - .12) : Math.min((o.y == null ? .85 : o.y) + (o.h || 1.25), h - .22) }, { pat: o.pat, style: o.style, src: o }); }
function addWall(q) {      // q: x0,z0 → x1,z1，外側在左手邊（沿牆走，外面在 +z' 方向：法線 nx,nz）
  const L = hyp(q.x1 - q.x0, q.z1 - q.z0), ux = (q.x1 - q.x0) / L, uz = (q.z1 - q.z0) / L, h = q.h || 2.9; const w = Object.assign({ y: 0, t: .2, style: 'plaster' }, q, { L, ux, uz, h, nx: -uz, nz: ux, yaw: Math.atan2(-uz, ux), open: [] });
  for (const o of q.door || []) w.open.push(opening(o, L, h, 'door')); for (const o of q.win || []) w.open.push(opening(o, L, h, 'win')); w.open.sort((a, b) => a.a - b.a); w.id = walls.length; walls.push(w); return w;
}
function layout(d) {
  floors = []; walls = []; const ex = d.extra ? d.extra() || {} : {};      // 先問：換牆色是寫進 d.houses 的，要在砌牆之前
  for (const f of d.floors) floors.push(Object.assign({ y: 0, mat: 'plank' }, f));
  d.houses.forEach((H, i) => {
    H.i = i; const y = H.y == null ? .15 : H.y, h = H.h || 2.9, x0 = H.x, z0 = H.z, x1 = x0 + H.w, z1 = z0 + H.d; if (H.floor !== null) floors.push({ x: x0, z: z0, w: H.w, d: H.d, y, mat: H.floor || 'plank', house: i, plinth: y > .05 });
    const s = H.walls || {}, c = { h, y, house: i, style: H.style || 'plaster', c: H.wall, wood: H.wood };
    // 沿牆走時外側在左：n 自東向西、w 自北向南、s 自西向東、e 自南向北。開口的 at 一律從座標小的一端量
    const mk = (k, a, b, L, flip, cut) => { if (s[k] === null) return; const q = s[k] || {}, f = o => flip ? Object.assign({}, o, { at: L - o.at }) : o; if (q.open) return; addWall(Object.assign({}, c, { x0: a[0], z0: a[1], x1: b[0], z1: b[1], side: k, cut, style: q.style || c.style, door: (q.door || []).map(f), win: (q.win || []).map(f) })); };
    mk('n', [x1, z0], [x0, z0], H.w, true, false); mk('s', [x0, z1], [x1, z1], H.w, false, true); mk('w', [x0, z0], [x0, z1], H.d, false, true); mk('e', [x1, z1], [x1, z0], H.d, true, false);
  });
  for (const f of ex.floors || []) floors.push(Object.assign({ y: 0, mat: 'plank', own: 1 }, f));      // 玩家自己鋪的地、砌的牆（佈置）
  for (const w of ex.walls ? d.walls.concat(ex.walls) : d.walls) { const H = w.house != null ? d.houses[w.house] : null; addWall(Object.assign(H ? { y: H.y == null ? .15 : H.y, h: H.h || 2.9, inner: true, style: H.style || 'plaster', wood: H.wood, c: H.wall } : { style: 'garden', h: 1.9, t: .36 }, w)); }
}
// 地面高：同一處取最高的一片；ramp: [低, 高, 'x'|'z'] 是斜坡或臺階
const fy = (f, x, z) => f.ramp ? f.ramp[0] + (f.ramp[1] - f.ramp[0]) * clamp(f.ramp[2] === 'z' ? (z - f.z) / f.d : (x - f.x) / f.w, 0, 1) : f.y;
IN.heightAt = function (x, z) { let y = 0; for (const f of floors) if (x >= f.x && x <= f.x + f.w && z >= f.z && z <= f.z + f.d) { const h = fy(f, x, z); if (h > y) y = h; } return y; };
IN.floorAt = (wx, wz) => IN.O[1] + IN.heightAt(wx - IN.O[0], wz - IN.O[2]);
IN.floorMat = (x, z) => { let m = (IN.room.ground && IN.room.ground.mat) || (IN.room.ground === null ? null : 'grass'), y = -1; for (const f of floors) if (x >= f.x && x <= f.x + f.w && z >= f.z && z <= f.z + f.d && fy(f, x, z) >= y) { y = fy(f, x, z); m = f.mat; } return m; };
const gfn = Object.assign(function (x, z) { return IN.active && Math.abs(x - IN.O[0] - IN.room.size[0] / 2) < 60 && Math.abs(z - IN.O[2] - IN.room.size[1] / 2) < 60 ? IN.floorAt(x, z) : -1e9; }, { label: 'interior:ground' });
(XX.groundFns = XX.groundFns || []).push(gfn);

// ---- 網 ----------------------------------------------------------------------------------------------------------------
const cell = v => Math.floor(v * 2), ok = (i, j) => i >= 0 && j >= 0 && i < G.nx && j < G.nz, at = (i, j) => j * G.nx + i;
// edge 位元：1 往 x+ 不通、2 往 z+ 不通、4 這格本身不能站（沒有地、斜牆）
function build(d) {
  G.nx = Math.round(d.size[0] * 2); G.nz = Math.round(d.size[1] * 2); const n = G.nx * G.nz; G.occ = [0, 1, 2, 3].map(() => new Int32Array(n)); G.edge = new Uint8Array(n);
  const base = d.ground !== null;
  for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) { const x = i / 2 + .25, z = j / 2 + .25; let o = base; for (const f of floors) if (x >= f.x && x <= f.x + f.w && z >= f.z && z <= f.z + f.d) o = f.walk !== false; if (!o) G.edge[at(i, j)] |= 4; }
  for (const w of walls) {
    const solid = t => { for (const o of w.open) if (o.kind === 'door' && o.style !== 'closed' && t > o.a + .05 && t < o.b - .05) return false; return true; };
    if (Math.abs(w.ux) > .99 || Math.abs(w.uz) > .99) { const m = Math.round(w.L * 2); for (let k = 0; k < m; k++) { const t = k / 2 + .25; if (!solid(t)) continue; const x = w.x0 + w.ux * t, z = w.z0 + w.uz * t; if (Math.abs(w.ux) > .5) { const j = Math.round(z * 2) - 1, i = cell(x); if (ok(i, j)) G.edge[at(i, j)] |= 2; } else { const i = Math.round(x * 2) - 1, j = cell(z); if (ok(i, j)) G.edge[at(i, j)] |= 1; } } }
    else for (let t = 0; t <= w.L; t += .2) if (solid(t)) { const i = cell(w.x0 + w.ux * t), j = cell(w.z0 + w.uz * t); if (ok(i, j)) G.edge[at(i, j)] |= 4; }
  }
  for (const d2 of [1, 2]) for (let j = 0; j < G.nz; j++) for (let i = 0; i < G.nx; i++) { const a = i + (d2 === 1 ? 1 : 0), b = j + (d2 === 2 ? 1 : 0); if (!ok(a, b)) { G.edge[at(i, j)] |= d2; continue; } if (Math.abs(IN.heightAt(i / 2 + .25, j / 2 + .25) - IN.heightAt(a / 2 + .25, b / 2 + .25)) > .48) G.edge[at(i, j)] |= d2; }
  G.ver++;
}
const rim = w => { const [W, Z] = IN.room.size, e = .8; return Math.max(w.x0, w.x1) < e || Math.max(w.z0, w.z1) < e || Math.min(w.x0, w.x1) > W - e || Math.min(w.z0, w.z1) > Z - e; };      // 最外圈的矮欄跳不過去：欄外只剩半公尺，站上去會一直抖
const wallCol = (w, a, b, y0, y1) => { const m = (a + b) / 2, x = w.x0 + w.ux * m, z = w.z0 + w.uz * m, c = IN.toWorld(x, z); cols.push({ x: c[0], z: c[1], hw: (b - a) / 2, hd: w.t / 2 + .02, yaw: w.yaw, bot: IN.O[1] + y0, top: IN.O[1] + y1 + (w.tall || rim(w) ? 6 : 0), noCam: 1, interior: 1 }); };
function colliders() {
  for (const w of walls) { let a = 0; for (const o of w.open) { if (o.kind !== 'door' || o.style === 'closed') continue; wallCol(w, a, o.a, w.y - .3, w.y + w.h); a = o.b; } wallCol(w, a, w.L, w.y - .3, w.y + w.h); }
  for (const c of cols) XX.colliders.push(c);
}
function uncollide(c) { const i = XX.colliders.indexOf(c); if (i >= 0) XX.colliders.splice(i, 1); }

// ---- 物件 ----------------------------------------------------------------------------------------------------------------
const foot = (k, r, o) => { const s = o && o.size || k.size; return r & 1 ? [s[1], s[0]] : [s[0], s[1]]; };
// 佔地對齊半格
function snap(k, x, z, r, o) { const [w, d] = foot(k, r, o), s = k.snap || .5; return [Math.round((x - w / 2) / s) * s + w / 2, Math.round((z - d / 2) / s) * s + d / 2, w, d]; }
const cells = (x, z, w, d) => [Math.round((x - w / 2) * 2), Math.round((z - d / 2) * 2), Math.max(1, Math.round(w * 2)), Math.max(1, Math.round(d * 2))];
const layerOf = IN.layerOf = k => LAY[k.layer || 'floor'];
// 背後（r 的反面）整排都有牆嗎；win = 不可以有窗
const BX = [0, -1, 0, 1], BZ = [-1, 0, 1, 0];
function backed(i0, j0, n, m, r, win) {
  const len = r & 1 ? m : n, bit = r & 1 ? 1 : 2, ii = r === 1 ? i0 - 1 : i0 + n - 1, jj = r === 0 ? j0 - 1 : j0 + m - 1; for (let q = 0; q < len; q++) { const i = r & 1 ? ii : i0 + q, j = r & 1 ? j0 + q : jj; if (!ok(i, j) || !(G.edge[at(i, j)] & bit)) return 1; }
  const px = r & 1 ? (r === 1 ? i0 : i0 + n) / 2 : i0 / 2, pz = r & 1 ? j0 / 2 : (r === 0 ? j0 : j0 + m) / 2, a0 = r & 1 ? pz : px; let hit = 0;
  for (const w of walls) { if ((Math.abs(w.ux) > .5) !== !(r & 1)) continue; const e = r & 1 ? w.x0 - px : w.z0 - pz; if (Math.abs(e) > .2) continue; const u = r & 1 ? w.uz : w.ux, s0 = r & 1 ? w.z0 : w.x0, c = (a0 + len / 4 - s0) * u; if (c < 0 || c > w.L) continue; hit = 1; if (w.house == null || w.cut) return 2; if (win) for (const o of w.open) { const x = s0 + u * o.a, y = s0 + u * o.b; if (Math.min(x, y) < a0 + len / 2 - .12 && Math.max(x, y) > a0 + .12) return 3; } }
  return hit ? 0 : 1;
}
// 放得下嗎：{ ok, why, x, z, y, host, bad: 不行的半格 [i, j, …] }。ignore：正在搬的那件
IN.canPlace = function (id, x, z, r, o, ignore) {
  const k = IN.kinds[id]; if (!k || !G.occ) return { ok: false, why: '沒有這樣東西' }; r = (r | 0) & 3; const [sx, sz, w, d] = snap(k, x, z, r, o), [i0, j0, n, m] = cells(sx, sz, w, d), L = layerOf(k), R = { ok: false, why: '', x: sx, z: sz, y: 0, r, w, d, bad: null }, no = (i, j, t) => { if (!R.why) R.why = t; (R.bad || (R.bad = [])).push(i, j); };
  let y = null, host = null, hs = null; const e = (i, j) => G.edge[at(i, j)];
  for (let j = j0; j < j0 + m; j++) for (let i = i0; i < i0 + n; i++) {
    if (!ok(i, j)) { no(i, j, '超出院子了'); continue; } if (e(i, j) & 4) { no(i, j, '這裡沒有地'); continue; } const c = at(i, j);
    if (i < i0 + n - 1 && e(i, j) & 1 || j < j0 + m - 1 && e(i, j) & 2) { no(i, j, '隔著牆'); continue; }
    const q = G.occ[L][c]; if (q && q !== ignore) { const g = IN.byId(q); if (!g || !g.held) { no(i, j, '這裡已經有' + (g && IN.nameOf ? IN.nameOf(g) : '東西') + '了'); continue; } }
    if (L === 0 && G.occ[1][c]) { const g = IN.byId(G.occ[1][c]); if (g && g.kind.walk) { no(i, j, '不能鋪在田上'); continue; } }
    if (L === 1 && k.walk && G.occ[0][c]) { const g = IN.byId(G.occ[0][c]); if (g && g !== ignore && !g.held) { no(i, j, '底下鋪著' + (IN.nameOf && IN.nameOf(g) || '東西')); continue; } }
    if (L === 1 && KEEP.has(c) && !k.walk && k.solid !== false) { no(i, j, '擋住門口'); continue; }
    const h = IN.heightAt(i / 2 + .25, j / 2 + .25); if (y === null) y = h; else if (Math.abs(h - y) > (L === 0 || k.walk ? .05 : .09) && L !== 3) { no(i, j, '地不平'); continue; } else if (h > y) y = h;
    if (L === 2) { const f = G.occ[1][c], g = f && IN.byId(f); if (!g || !g.kind.top || g.held || hs && hs !== g) { no(i, j, '要放在桌面上'); continue; } hs = g; }
    const on = k.on; if (on && L < 2) { const mt = IN.floorMat(i / 2 + .25, j / 2 + .25); if (!(Array.isArray(on) ? on : [on]).some(a => a === mt || a === 'indoor' && houseAt(i / 2 + .25, j / 2 + .25) >= 0 || a === 'outdoor' && houseAt(i / 2 + .25, j / 2 + .25) < 0)) { no(i, j, k.onWhy || (on === 'indoor' ? '要放在屋裡' : on === 'outdoor' ? '要放在院子裡' : '不能放在這裡')); continue; } }
  }
  if (R.why) return R;
  if (L === 3 || k.back) { const t = backed(i0, j0, n, m, r, L === 3 && !k.overWin); if (t) { R.why = t === 1 ? (L === 3 ? '要掛在牆上' : '背後要靠牆') : t === 2 ? (L === 3 ? '這面牆朝外，掛不住' : '要靠後面兩面牆') : '擋住窗子'; R.bad = []; for (let j = j0; j < j0 + m; j++) for (let i = i0; i < i0 + n; i++) R.bad.push(i, j); return R; } }
  if (hs) { host = hs; y = hs.y + hs.kind.top; } if (L === 1 && k.solid !== false && !k.walk && IN.active && !IN.viewAt) { const a = IN.toRoom(P.x, P.z); if (Math.abs(a[0] - sx) < w / 2 + .1 && Math.abs(a[1] - sz) < d / 2 + .1) return R.why = '妳站在這裡', R; }
  R.y = y || 0; R.host = host; R.ok = true; return R;
};
const KEEP = new Set();
function keepDoors(d) { KEEP.clear(); const put = (x, z) => { const i = cell(x), j = cell(z); if (ok(i, j)) KEEP.add(at(i, j)); }; for (const q of d.doors) { const y = q.yaw == null ? IN.YAW : q.yaw; for (const s of [0, .5, 1]) for (const t of [-.25, .25]) put(q.x + Math.sin(y) * s + Math.cos(y) * t, q.z + Math.cos(y) * s - Math.sin(y) * t); }
  for (const w of walls) for (const o of w.open) if (o.kind === 'door' && o.style !== 'closed') for (let t = o.a + .25; t < o.b; t += .5) for (const s of [-.25, .25]) put(w.x0 + w.ux * t + w.nx * s, w.z0 + w.uz * t + w.nz * s); }
const houseAt = IN.houseAt = (x, z) => { const H = IN.room.houses; for (let i = 0; i < H.length; i++) { const h = H[i]; if (x >= h.x && x <= h.x + h.w && z >= h.z && z <= h.z + h.d) return i; } return -1; };
function mark(o, id) { if (o.kin || o.layer === 0 && o.opt.free && o.opt.fixed) return; const [i0, j0, n, m] = cells(o.x, o.z, o.w, o.d), A = G.occ[o.layer]; for (let j = j0; j < j0 + m; j++) for (let i = i0; i < i0 + n; i++) if (ok(i, j) && (id || A[at(i, j)] === o.id)) A[at(i, j)] = id; }
function solidOf(o) {
  if (o.layer !== 1 || o.kind.solid === false || o.kind.walk) return; const c = IN.toWorld(o.x, o.z), k = o.kind, i = k.inset == null ? .06 : k.inset, b = { x: c[0], z: c[1], bot: IN.O[1] + o.y - .2, top: IN.O[1] + o.y + Math.max(.4, k.h), noCam: 1, interior: 1 };
  if (k.round) b.r = Math.max(.1, Math.min(o.w, o.d) / 2 - i); else { b.hw = Math.max(.08, o.w / 2 - i); b.hd = Math.max(.08, o.d / 2 - i); b.yaw = 0; } o.col = b; XX.colliders.push(b);
}
function useOf(o) {      // 可用的物件：kind.use = { label, fn(o), when(o), r } 或物件自己的 use；站的地方在正面
  const u = o.use || o.kind.use; if (!u) return; const f = [[0, 1], [1, 0], [0, -1], [-1, 0]][o.r], q = o.layer === 1 ? (o.r & 1 ? o.w : o.d) / 2 : 0; o.off = IN.interact({ id: 'in_use', x: o.x + f[0] * q * .7, z: o.z + f[1] * q * .7, y: IN.heightAt(o.x, o.z), r: u.r || Math.max(1.3, q + .95), prio: u.prio || .1, label: () => typeof u.label === 'function' ? u.label(o) : u.label, off: () => o.gone || u.when && !u.when(o), fn: () => u.fn(o) });
}
IN.byId = id => { for (const o of objs) if (o.id === id) return o; return null; };
const touch = o => { G.ver++; if (IN.dirty) IN.dirty(o); };
// add(kind, x, z, r, { 其他選項 }, force)：force 不檢查（房間資料）；回傳物件或 null
IN.add = function (id, x, z, r, opt, force) {
  const k = IN.kinds[id]; if (!k) { XX.logErr('interior', new Error('no kind ' + id)); return null; } const c = IN.canPlace(id, x, z, r, opt); if (!c.ok && !force) return null; const L = layerOf(k), free = force && opt && opt.free, [w, d] = foot(k, r & 3, opt);
  const o = { id: nextId++, k: id, kind: k, x: free ? x : c.x, z: free ? z : c.z, r: (r | 0) & 3, w, d, layer: L, opt: opt || {}, use: opt && opt.use, y: 0, t0: 0, kin: opt && opt.kin || 0 }; let y = c.ok ? c.y : IN.heightAt(o.x, o.z); if (L === 2 && !c.ok) { const i = cell(o.x), j = cell(o.z), g = ok(i, j) && IN.byId(G.occ[1][at(i, j)]); if (g && g.kind.top) { y = g.y + g.kind.top; c.host = g; } }
  o.y = opt && opt.y != null ? y + opt.y : y; o.host = c.host ? c.host.id : 0; o.house = houseAt(o.x, o.z); objs.push(o); mark(o, o.id); solidOf(o); useOf(o); if (k.placed) k.placed(o); touch(o); return o;
};
IN.remove = function (o) { const i = objs.indexOf(o); if (i < 0) return false; for (const q of objs.slice()) if (q.host === o.id || q.kin === o.id) IN.remove(q); objs.splice(objs.indexOf(o), 1); o.gone = true; if (o.kind.taken) o.kind.taken(o); mark(o, 0); if (o.col) uncollide(o.col); o.col = null; if (o.off) o.off(); o.off = null; touch(o); return true; };
const riders = o => { const R = []; for (const q of objs) if (q.host === o.id || q.kin === o.id) R.push(q); return R; };
function lift(o) { mark(o, 0); if (o.col) uncollide(o.col); o.col = null; if (o.off) o.off(); o.off = null; }
function drop(o) { mark(o, o.id); solidOf(o); useOf(o); o.house = houseAt(o.x, o.z); touch(o); }
// 移動、轉向：檢查過才動；桌上的東西跟著走
IN.move = function (o, x, z, r) {
  if (r == null) r = o.r; const c = IN.canPlace(o.k, x, z, r, o.opt, o.id); if (!c.ok) return c; const on = riders(o), a = ((r - o.r) & 3) * PI / 2, cs = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a)); lift(o); for (const q of on) lift(q); const ox = o.x, oz = o.z, dy = c.y - o.y;
  if (o.kind.taken) o.kind.taken(o); o.x = c.x; o.z = c.z; o.r = r & 3; o.w = c.w; o.d = c.d; o.y = c.y; if (o.layer === 2) o.host = c.host ? c.host.id : 0; drop(o); if (o.kind.placed) o.kind.placed(o);
  for (const q of on) { const dx = q.x - ox, dz = q.z - oz; q.x = o.x + cs * dx + sn * dz; q.z = o.z - sn * dx + cs * dz; q.r = (q.r + (a / (PI / 2))) & 3; [q.w, q.d] = foot(q.kind, q.r, q.opt); q.y += dy; drop(q); }
  return c;
};
// ---- 拿在手上：離開格網、不擋路，桌上的東西與附屬的部分（kin）跟著；settle 才重新佔位 --------------------------------------------------
IN.hold = function (o) {
  if (o.held) return o; const on = riders(o), a = -o.r * PI / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)); o.from = { x: o.x, z: o.z, r: o.r, y: o.y, host: o.host }; lift(o); o.held = 1; o.host = 0; o.on = on;
  for (const q of on) { const dx = q.x - o.x, dz = q.z - o.z; lift(q); q.held = 2; q.rel = [c * dx + s * dz, -s * dx + c * dz, q.y - o.y - (q.lift || 0), (q.r - o.r) & 3]; } touch(o); return o;
};
// 還沒擺出來的東西：只在手上，放下才佔位
IN.ghost = function (id, r, opt) { const k = IN.kinds[id]; if (!k) return null; const [w, d] = foot(k, r & 3, opt); const o = { id: nextId++, k: id, kind: k, x: 0, z: 0, r: (r | 0) & 3, w, d, layer: layerOf(k), opt: opt || {}, use: null, y: 0, host: 0, house: -1, held: 1, on: [], from: null }; objs.push(o); if (k.taken && k.placed) k.placed(o); return o; };
const treeTo = (q, x, z, y) => { if (q.trees) { for (const t of q.trees) { t.x += x - q.x; t.z += z - q.z; t.y += y - q.y; } if (typeof SM !== 'undefined') SM.dirty = true; } };      // 樹畫在遊戲的樹裡：跟著挪
IN.carry = function (o, x, z, y, r) {      // 手上的東西移到這裡（不對齊、不檢查）
  treeTo(o, x, z, y);
  if (r != null && r !== o.r) { o.r = r & 3; [o.w, o.d] = foot(o.kind, o.r, o.opt); } o.x = x; o.z = z; o.y = y; const a = o.r * PI / 2 + (o.spin || 0), c = Math.cos(a), s = Math.sin(a);
  if (o.on) for (const q of o.on) { const e = q.rel; q.x = x + c * e[0] + s * e[1]; q.z = z - s * e[0] + c * e[1]; q.y = y + e[2]; const n = (o.r + e[3]) & 3; if (n !== q.r) { q.r = n; [q.w, q.d] = foot(q.kind, n, q.opt); } q.spin = o.spin || 0; q.lift = 0; if (q.kin && q.kind.placed) q.kind.placed(q); }
};
IN.settle = function (o, x, z, r, force) {      // 放下：{ ok, why }；force 不檢查（放回原處）
  if (!o.held) return IN.move(o, x, z, r); r &= 3; const c = IN.canPlace(o.k, x, z, r, o.opt, o.id); if (!c.ok && !force) return c; if (!c.ok) { c.x = x; c.z = z; c.y = o.from ? o.from.y : IN.heightAt(x, z); c.host = o.from && o.from.host ? IN.byId(o.from.host) : null; [c.w, c.d] = foot(o.kind, r, o.opt); }
  o.spin = 0; IN.carry(o, c.x, c.z, c.y, r); o.w = c.w; o.d = c.d; o.held = 0; o.host = o.layer === 2 && c.host ? c.host.id : 0; o.from = null; if (o.kind.taken) o.kind.taken(o); drop(o); if (o.kind.placed) o.kind.placed(o);
  for (const q of o.on || []) { q.held = 0; q.spin = 0; q.rel = null; drop(q); if (q.kind.placed && !q.kin) q.kind.placed(q); } o.on = null; c.ok = true; return c;
};
IN.unhold = function (o) { if (!o.held) return; if (!o.from) { objs.splice(objs.indexOf(o), 1); o.gone = true; if (o.kind.taken) o.kind.taken(o); return; } const f = o.from; IN.settle(o, f.x, f.z, f.r, true); };
// 附屬：跟著 o 走、不佔格、不存檔（灶的煙囪、田裡的菜）
IN.addKin = function (o, id, dx, dz, dr, opt) { const a = o.r * PI / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), q = IN.add(id, o.x + c * dx + s * dz, o.z - s * dx + c * dz, (o.r + (dr || 0)) & 3, Object.assign({ free: true, fixed: true, kin: o.id }, opt), true); return q; };
// 牆或地改了（自己砌的牆、鋪的地）：重算平面與碰撞，東西都留在原處
IN.relayout = function () {
  const d = IN.room; if (!d) return; layout(d); build(d); keepDoors(d); for (const c of cols) uncollide(c); cols = []; colliders(); for (const o of objs) if (!o.held) { mark(o, o.id); if (o.layer !== 2 && !o.kin && !o.opt.free) { const y = groundOf(o); if (y !== o.y) { for (const q of objs) if (q.host === o.id) q.y += y - o.y; o.y = y; } } o.wl = null; o.wx = NaN; } if (IN.reshell) IN.reshell(); touch(null);
};
const groundOf = o => { let y = 0; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) y = Math.max(y, IN.heightAt(o.x + (i - .5) * (o.w - .2), o.z + (j - .5) * (o.d - .2))); return y; };
IN.rotate = (o, n) => IN.move(o, o.x, o.z, (o.r + (n == null ? 1 : n)) & 3);
IN.objectAt = function (x, z, layers) { const i = cell(x), j = cell(z); if (!ok(i, j)) return null; for (const L of layers || [2, 1, 3, 0]) { const q = G.occ[L][at(i, j)]; if (q) return IN.byId(q); } return null; };
// 目前的佈置 → 可存檔的清單
IN.snapshot = () => objs.filter(o => !o.opt.fixed && !o.held).map(o => { const q = { k: o.k, at: [o.x, o.z], r: o.r }, t = Object.assign({}, o.opt); delete t.use; for (const k in t) if (typeof t[k] !== 'function') q[k] = t[k]; return q; });

// ---- 尋路 ----------------------------------------------------------------------------------------------------------------
const free = (i, j) => { if (!ok(i, j)) return false; const c = at(i, j); if (G.edge[c] & 4) return false; const q = G.occ[1][c]; if (!q) return true; const o = IN.byId(q); return !!o && (o.kind.walk || o.kind.solid === false); };
let FR = null, frV = -1; const freeMap = () => { if (frV === G.ver) return FR; const n = G.nx * G.nz; if (!FR || FR.length !== n) FR = new Uint8Array(n); const w = new Set(objs.filter(o => o.kind.walk || o.kind.solid === false).map(o => o.id)); for (let c = 0; c < n; c++) { const q = G.occ[1][c]; FR[c] = !(G.edge[c] & 4) && (!q || w.has(q)) ? 1 : 0; } frV = G.ver; return FR; };
const pass = (i, j, di, dj) => { const a = i + di, b = j + dj; if (!ok(a, b) || !FR[at(a, b)]) return false; if (di && dj) return pass(i, j, di, 0) && pass(i, j, 0, dj) && pass(i + di, j, 0, dj) && pass(i, j + dj, di, 0); return !(di ? G.edge[at(di > 0 ? i : a, j)] & 1 : G.edge[at(i, dj > 0 ? j : b)] & 2); };
const near = (i, j) => { if (ok(i, j) && FR[at(i, j)]) return [i, j]; for (let r = 1; r < 6; r++) { let best = null, bd = 1e9; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r || !ok(i + a, j + b) || !FR[at(i + a, j + b)]) continue; const d = a * a + b * b; if (d < bd) { bd = d; best = [i + a, j + b]; } } if (best) return best; } return null; };
const sight = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], n = Math.ceil(hyp(dx, dz) / .12); let i = cell(a[0]), j = cell(a[1]); const l = hyp(dx, dz) || 1, ox = -dz / l * .2, oz = dx / l * .2; for (const s of [-1, 0, 1]) { i = cell(a[0] + ox * s); j = cell(a[1] + oz * s); for (let k = 1; k <= n; k++) { const x = cell(a[0] + dx * k / n + ox * s), z = cell(a[1] + dz * k / n + oz * s); if (x === i && z === j) continue; if (!pass(i, j, x - i, z - j)) return false; i = x; j = z; } } return true; };
// clear([x,z],[x,z])：兩點之間直直走得過去嗎（左右各留 20 公分）
IN.clear = (a, b) => { if (!G.occ) return false; freeMap(); return sight(a, b); };
// path(x0,z0,x1,z1) → [[x,z],…]（含起點與終點附近走得到的地方）或 null
IN.path = function (x0, z0, x1, z1) {
  if (!G.occ) return null; freeMap(); const s = near(cell(x0), cell(z0)), e = near(cell(x1), cell(z1)); if (!s || !e) return null; const n = G.nx * G.nz, g = new Float32Array(n).fill(1e9), from = new Int32Array(n).fill(-1), done = new Uint8Array(n), H = [], push = (c, f) => { let k = H.length; H.push([f, c]); while (k) { const p = k - 1 >> 1; if (H[p][0] <= H[k][0]) break; [H[p], H[k]] = [H[k], H[p]]; k = p; } }, pop = () => { const t = H[0], l = H.pop(); if (H.length) { H[0] = l; let k = 0; for (;;) { let a = k * 2 + 1; if (a >= H.length) break; if (a + 1 < H.length && H[a + 1][0] < H[a][0]) a++; if (H[k][0] <= H[a][0]) break; [H[a], H[k]] = [H[k], H[a]]; k = a; } } return t[1]; };
  const h = (i, j) => { const a = Math.abs(i - e[0]), b = Math.abs(j - e[1]); return Math.max(a, b) + .414 * Math.min(a, b); }, S0 = at(s[0], s[1]), E = at(e[0], e[1]); g[S0] = 0; push(S0, 0);
  while (H.length) { const c = pop(); if (done[c]) continue; done[c] = 1; if (c === E) break; const i = c % G.nx, j = c / G.nx | 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if ((a || b) && pass(i, j, a, b)) { const q = at(i + a, j + b), v = g[c] + (a && b ? 1.414 : 1); if (v < g[q] - 1e-4) { g[q] = v; from[q] = c; push(q, v + h(i + a, j + b)); } } }
  if (!done[E]) return null; const R = []; for (let c = E; c >= 0; c = from[c]) R.push([(c % G.nx) / 2 + .25, (c / G.nx | 0) / 2 + .25]); R.reverse(); if (free(cell(x1), cell(z1))) R[R.length - 1] = [x1, z1];
  const O = [[x0, z0]]; let k = 0; while (k < R.length - 1) { let m = R.length - 1; while (m > k + 1 && !sight(O[O.length - 1], R[m])) m--; O.push(R[m]); k = m; } if (R.length === 1) O.push(R[0]); return O;
};
// reachable(x, z)：從門走得到嗎（佈置時用：封死了就不讓放）
function fill() { if (floodV === G.ver) return flood; freeMap(); flood = new Uint8Array(G.nx * G.nz); const d = IN.room, q0 = d.doors[0] || d.spawn, s = q0 && near(cell(q0.x), cell(q0.z)); floodV = G.ver; if (!s) return flood; const Q = [s]; flood[at(s[0], s[1])] = 1; while (Q.length) { const [i, j] = Q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (pass(i, j, a, b)) { const c = at(i + a, j + b); if (!flood[c]) { flood[c] = 1; Q.push([i + a, j + b]); } } } return flood; }
IN.reachable = function (x, z) { if (!G.occ) return false; const f = fill(), i = cell(x), j = cell(z); return ok(i, j) && !!f[at(i, j)]; };
IN.reachObj = function (o) {      // 站得到它旁邊、中間沒有隔著牆
  const f = fill(), [i0, j0, n, m] = cells(o.x, o.z, o.w, o.d), t = (i, j, a, b, bit) => ok(i, j) && f[at(i, j)] && ok(a, b) && !(G.edge[at(a, b)] & bit);
  for (let j = j0; j < j0 + m; j++) if (t(i0 - 1, j, i0 - 1, j, 1) || t(i0 + n, j, i0 + n - 1, j, 1)) return true; for (let i = i0; i < i0 + n; i++) if (t(i, j0 - 1, i, j0 - 1, 2) || t(i, j0 + m, i, j0 + m - 1, 2)) return true; if (o.kind.walk || o.kind.solid === false) for (let j = j0; j < j0 + m; j++) for (let i = i0; i < i0 + n; i++) if (ok(i, j) && f[at(i, j)]) return true; return false;
};
// 所有的門、要用的東西都走得到嗎；ghost = { k, x, z, r } 假設放下這件
IN.allReach = function (ghost) { let id = 0, c = null; if (ghost) { const k = IN.kinds[ghost.k]; if (layerOf(k) !== 1 || k.walk || k.solid === false) return true; const [w, d] = foot(k, ghost.r & 3, ghost.opt); c = { x: ghost.x, z: ghost.z, w, d, layer: 1, id: -7 }; const [i0, j0, n, m] = cells(c.x, c.z, w, d); for (let j = j0; j < j0 + m; j++) for (let i = i0; i < i0 + n; i++) if (ok(i, j) && !G.occ[1][at(i, j)]) G.occ[1][at(i, j)] = -7; G.ver++; id = 1; } let r = true; for (const q of IN.room.doors) { const y = q.yaw == null ? IN.YAW : q.yaw; if (!IN.reachable(q.x + Math.sin(y) * .4, q.z + Math.cos(y) * .4)) r = false; } for (const o of objs) if (r && (o.use || o.kind.use) && o.layer === 1 && !IN.reachObj(o)) r = false; if (id) { mark(c, 0); G.ver++; } return r; };

IN._on.push({
  open(d) { nextId = 1; layout(d); build(d); keepDoors(d); cols = []; colliders(); IN.trees = 0; const sv = d.edit && IN.save.get(d.id), L = d.layout ? d.objects.concat(d.layout()) : sv && sv.objects || d.objects; for (const q of L) { const a = q.at || [q.x, q.z]; const o = Object.assign({}, q); delete o.k; delete o.at; delete o.r; IN.add(q.k, a[0], a[1], q.r || 0, o, true); } if (d.laid) d.laid(IN); if (sv && sv.objects) for (const q of d.objects) if (q.fixed) IN.add(q.k, q.at[0], q.at[1], q.r || 0, Object.assign({}, q, { k: undefined, at: undefined }), true); },
  tick(dt) { for (let i = objs.length - 1; i >= 0; i--) { const o = objs[i]; if (o && o.kind.tick) { try { o.kind.tick(o, dt); } catch (e) { XX.logErr('interior:' + o.k, e); } } } },      // 會動的物件：kind.tick(o, dt) 改 o.x、o.z、o.y、o.opt.yaw，或換 o.opt.v 再清 o.m
  close() { for (const o of objs.slice()) { o.gone = true; if (o.kind.taken) o.kind.taken(o); if (o.off) o.off(); } objs.length = 0; for (let i = XX.colliders.length - 1; i >= 0; i--) if (XX.colliders[i].interior) XX.colliders.splice(i, 1); cols = []; floors = []; walls = []; G.occ = null; }
});

// ---- 小地圖：房間平面 ------------------------------------------------------------------------------------------------------
// 地、牆、家具這一層擺設沒變就不重畫，貼上去就好
function planBase(g, d, W, Z, X, Y, dpr) {
  const rect = (x, z, w, h) => { g.beginPath(); g.moveTo(X(x, z), Y(x, z)); g.lineTo(X(x + w, z), Y(x + w, z)); g.lineTo(X(x + w, z + h), Y(x + w, z + h)); g.lineTo(X(x, z + h), Y(x, z + h)); g.closePath(); };
  if (d.ground !== null) { g.fillStyle = '#d3a95c'; rect(0, 0, W, Z); g.fill(); } for (const f of floors) { g.fillStyle = f.walk === false ? '#6fa797' : f.house != null ? '#c48f55' : f.mat === 'soil' ? '#a98250' : '#dcc89c'; rect(f.x, f.z, f.w, f.d); g.fill(); }
  g.fillStyle = 'rgba(70,52,38,.42)'; for (const o of objs) if (o.layer === 1) { rect(o.x - o.w / 2 + .05, o.z - o.d / 2 + .05, o.w - .1, o.d - .1); g.fill(); }
  g.strokeStyle = '#2a1f17'; g.lineCap = 'butt'; for (const w of walls) { let a = 0; const seg = (a, b, k) => { if (b - a < .02) return; g.lineWidth = k * dpr; g.beginPath(); g.moveTo(X(w.x0 + w.ux * a, w.z0 + w.uz * a), Y(w.x0 + w.ux * a, w.z0 + w.uz * a)); g.lineTo(X(w.x0 + w.ux * b, w.z0 + w.uz * b), Y(w.x0 + w.ux * b, w.z0 + w.uz * b)); g.stroke(); }; for (const o of w.open) { seg(a, o.a, 2.4); if (o.kind === 'win') seg(o.a, o.b, .9); a = o.b; } seg(a, w.L, 2.4); }
}
let PC = null; const PK = { v: -1, px: 0, f: null, w: null, n: 0 };
IN.drawPlan = function (g, px, dpr) {
  const d = IN.room; if (!d) return; const [W, Z] = d.size, s = px * .92 / hyp(W, Z) * 1.12, c = Math.SQRT1_2, wx = IN.toRoom(P.x, P.z), X = (x, z) => px / 2 + ((x - W / 2) + (z - Z / 2)) * c * s, Y = (x, z) => px / 2 + (-(x - W / 2) + (z - Z / 2)) * c * s;      // 與畫面同向：x+ 右上、z+ 右下
  if (!PC) PC = document.createElement('canvas'); if (PK.v !== G.ver || PK.px !== px || PK.f !== floors || PK.w !== walls || PK.n !== objs.length) { PK.v = G.ver; PK.px = px; PK.f = floors; PK.w = walls; PK.n = objs.length; PC.width = PC.height = px; planBase(PC.getContext('2d'), d, W, Z, X, Y, dpr); } g.drawImage(PC, 0, 0);
  const dot = (x, z, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(X(x, z), Y(x, z), r * dpr, 0, 7); g.fill(); }; for (const q of d.doors) { dot(q.x, q.z, 4, '#f3ead6'); dot(q.x, q.z, 2.6, '#8c2f22'); } for (const n of IN.people) if (n.fig) dot(n.x, n.z, 2.6, '#3f6a58');
  const a = P.yaw, x = X(wx[0], wx[1]), y = Y(wx[0], wx[1]), fx = (Math.sin(a) + Math.cos(a)) * c, fy_ = (-Math.sin(a) + Math.cos(a)) * c, r = 7 * dpr; g.fillStyle = '#b0402c'; g.strokeStyle = '#fbf4e4'; g.lineWidth = 1.4 * dpr; g.beginPath(); g.moveTo(x + fx * r, y + fy_ * r); g.lineTo(x - fx * r * .7 - fy_ * r * .65, y - fy_ * r * .7 + fx * r * .65); g.lineTo(x - fx * r * .35, y - fy_ * r * .35); g.lineTo(x - fx * r * .7 + fy_ * r * .65, y - fy_ * r * .7 - fx * r * .65); g.closePath(); g.fill(); g.stroke();
};
})();
