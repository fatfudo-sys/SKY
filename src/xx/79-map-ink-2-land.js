// 79-map-ink-2-land.js — 輿圖的底本：從真的世界（hAt、waterH、道路、平台、鎮上地塊、平原的建築記錄）量出「哪裡走得到、哪裡是水、哪裡是山」，
//   再排出要畫的東西（峰、樹、屋、橋…），由北到南排好。這裡不動筆；同一個世界每次量出來都一樣。說明見 docs/modules/inkmap.md
const XX = window.XX, I = XX.mapInk; if (!I || !I.B) return;
const { clamp, lerp, step, rng, h2, noise, fbm } = I.B, hyp = Math.hypot, C2 = 2;      // 格距 2 公尺

// ---- 量地的來源：遊戲裡讀真的；tools/map-lab.mjs 換成存下來的數字 ------------------------------------------------------------------
I.env = () => {
  const q = XX.qingming, QM = q && q.QM, T = typeof trees !== 'undefined' ? trees : [];
  return { h: (x, z) => hAt(x, z), wh: (x, z) => typeof waterH === 'function' ? waterH(x, z) : -1e3, world: XX.world || {}, trees: T.map(t => [t.x, t.z, t.type, t.s]),
    qm: q && { O: q.O, rect: q.rect, spots: Object.keys(q.spots).map(id => q.spot(id)), pads: q.pads, roads: QM.ROADS.map(r => [r[0].pts, r[1]]), wall: QM.WALL, trees: (q.trees || []).map(t => [q.O.x - t.x, q.O.z + t.z, t.type, t.s]), rec: QM.REC.map(r => ({ k: r.k, T: r.T, a: r.a })), mz: I.demon ? I.demon.env(XX.mz) : null } };
};

// ---- 格網：cell (i,j) 中心 = (x1 − (i+.5)·2, z1 − (j+.5)·2)，i 向東減、j 向南，與畫布同向 ------------------------------------------------
class Field {
  constructor(a, v) { this.x1 = a.x1; this.z1 = a.z1; this.w = Math.round((a.x1 - a.x0) / C2); this.h = Math.round((a.z1 - a.z0) / C2); this.d = new Float32Array(this.w * this.h); if (v) this.d.fill(v); }
  at(x, z) { const u = clamp((this.x1 - x) / C2 - .5, 0, this.w - 1.001), v = clamp((this.z1 - z) / C2 - .5, 0, this.h - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * this.w + i, d = this.d; return (d[k] * (1 - f) + d[k + 1] * f) * (1 - g) + (d[k + this.w] * (1 - f) + d[k + this.w + 1] * f) * g; }
  // 膠囊與圓：值＝離邊界幾格（.5 為界），取大（add）或取小（cut）
  seg(ax, az, bx, bz, r, cut) {
    const x0 = Math.min(ax, bx) - r - 4, x1 = Math.max(ax, bx) + r + 4, z0 = Math.min(az, bz) - r - 4, z1 = Math.max(az, bz) + r + 4, i0 = Math.max(0, Math.floor((this.x1 - x1) / C2)), i1 = Math.min(this.w - 1, Math.ceil((this.x1 - x0) / C2)), j0 = Math.max(0, Math.floor((this.z1 - z1) / C2)), j1 = Math.min(this.h - 1, Math.ceil((this.z1 - z0) / C2)), dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = this.x1 - (i + .5) * C2, z = this.z1 - (j + .5) * C2, t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), v = clamp(.5 + (r - hyp(x - ax - dx * t, z - az - dz * t)) / (C2 * 2), 0, 1), k = j * this.w + i; if (cut) { if (1 - v < this.d[k]) this.d[k] = 1 - v; } else if (v > this.d[k]) this.d[k] = v; }
  }
  *blur(r, n) { const { w, h, d } = this, t = new Float32Array(d.length), q = 1 / (2 * r + 1); for (let p = 0; p < n; p++) {
    for (let j = 0; j < h; j++) { let s = 0; const o = j * w; for (let i = -r; i <= r; i++) s += d[o + clamp(i, 0, w - 1)]; for (let i = 0; i < w; i++) { t[o + i] = s * q; s += d[o + Math.min(w - 1, i + r + 1)] - d[o + Math.max(0, i - r)]; } if (!(j & 31)) yield; }
    for (let i = 0; i < w; i++) { let s = 0; for (let j = -r; j <= r; j++) s += t[clamp(j, 0, h - 1) * w + i]; for (let j = 0; j < h; j++) { d[j * w + i] = s * q; s += t[Math.min(h - 1, j + r + 1) * w + i] - t[Math.max(0, j - r) * w + i]; } if (!(i & 15)) yield; } } }
  // 有號距離（公尺，正＝裡面），兩趟倒角
  *dist() { const { w, h, d } = this, o = new Field(this.copy(), 0), D = o.d, A = 1.36, B = 1.94, pass = s => { }; const E = new Float32Array(D.length); for (let k = 0; k < D.length; k++) { if (!(k & 65535)) yield; const e = Math.abs(d[k] - .5) * 4; const inn = d[k] >= .5; D[k] = inn ? 1e4 : 0; E[k] = inn ? 0 : 1e4; } yield;
    for (const Q of [D, E]) { for (let j = 0; j < h; j++) { for (let i = 0; i < w; i++) { const k = j * w + i; let v = Q[k]; if (!v) continue; if (i) v = Math.min(v, Q[k - 1] + 2); if (j) { v = Math.min(v, Q[k - w] + 2); if (i) v = Math.min(v, Q[k - w - 1] + 2.83); if (i < w - 1) v = Math.min(v, Q[k - w + 1] + 2.83); } Q[k] = v; } if (!(j & 31)) yield; }
      for (let j = h - 1; j >= 0; j--) { for (let i = w - 1; i >= 0; i--) { const k = j * w + i; let v = Q[k]; if (!v) continue; if (i < w - 1) v = Math.min(v, Q[k + 1] + 2); if (j < h - 1) { v = Math.min(v, Q[k + w] + 2); if (i < w - 1) v = Math.min(v, Q[k + w + 1] + 2.83); if (i) v = Math.min(v, Q[k + w - 1] + 2.83); } Q[k] = v; } if (!(j & 31)) yield; } }
    for (let k = 0; k < D.length; k++) D[k] = D[k] - E[k] + (D[k] ? -1 : 1); return o; }
  copy() { return { x1: this.x1, x0: this.x1 - this.w * C2, z1: this.z1, z0: this.z1 - this.h * C2 }; }
  // 等值線（世界座標，連成環或開口線；四邊補一圈「外面」）
  *lines(lv, pert) {
    const { w, h, d } = this, V = (i, j) => i < 0 || j < 0 || i >= w || j >= h ? -1e3 : d[j * w + i] + (pert ? pert(i, j) : 0) - lv, next = new Map(), W2 = w + 2, key = (i, j, e) => ((j + 1) * W2 + i + 1) * 2 + e, pt = new Map();
    const cross = (i, j, e, a, b) => { const k = key(i, j, e); if (!pt.has(k)) { const t = clamp(a / (a - b), .02, .98), u = i + (e ? 0 : t), v = j + (e ? t : 0); pt.set(k, [this.x1 - (u + .5) * C2, this.z1 - (v + .5) * C2]); } return k; };
    for (let j = -1; j < h; j++) { let a = V(-1, j), c = V(-1, j + 1); for (let i = -1; i < w; i++) {
      const b = V(i + 1, j), e = V(i + 1, j + 1), m = (a > 0 ? 1 : 0) | (b > 0 ? 2 : 0) | (e > 0 ? 4 : 0) | (c > 0 ? 8 : 0);
      if (m && m !== 15) { const T = () => cross(i, j, 0, a, b), R = () => cross(i + 1, j, 1, b, e), B = () => cross(i, j + 1, 0, c, e), L = () => cross(i, j, 1, a, c), go = (p, q) => next.set(p, q);      // 裡面永遠在行進方向的右邊
        switch (m) { case 1: go(T(), L()); break; case 2: go(R(), T()); break; case 3: go(R(), L()); break; case 4: go(B(), R()); break; case 5: go(T(), L()); go(B(), R()); break; case 6: go(B(), T()); break; case 7: go(B(), L()); break; case 8: go(L(), B()); break; case 9: go(T(), B()); break; case 10: go(R(), T()); go(L(), B()); break; case 11: go(R(), B()); break; case 12: go(L(), R()); break; case 13: go(T(), R()); break; case 14: go(L(), T()); break; } }
      a = b; c = e; } if (!(j & 7)) yield; }
    const out = []; while (next.size) { const s = next.keys().next().value; let k = s; const L = []; for (;;) { const p = pt.get(k), n = next.get(k); if (n === undefined) break; L.push(p[0], p[1]); next.delete(k); k = n; } if (L.length >= 12) { out.push(L); yield; } }
    return out;
  }
}
I.Field = Field;

const flat = p => p.map(q => q.length > 2 ? [q[0], q[2]] : [q[0], q[1]]);
// ---- 兩塊地的事實 -----------------------------------------------------------------------------------------------------------
function sectFacts(E) {
  const W = E.world, a = { id: 'sect', x0: -512, x1: 512, z0: -512, z1: 512, sea: (W.cloudSea ? W.cloudSea.y : -12) + 1.5, g: 1, E, roads: [], courts: [], water: [], build: [], signs: [], clear: [], spires: W.spires || [], falls: (W.waterfalls || []).filter(f => f.ok !== false), trees: E.trees };
  for (const p of W.paths || []) if (p.pts && p.pts.length > 1) a.roads.push({ p: flat(p.pts), w: p.w || 4, st: !!p.stairs, tian: p.id === 'tianti', m: p.town ? 1 : 2.4, id: p.id });
  for (const p of W.pads || []) a.courts.push({ id: p.id, x: p.x, z: p.z, r: p.r || 6 });
  for (const z of W.zones || []) if (z.arena) a.courts.push({ id: z.id, x: z.arena.x, z: z.arena.z, r: z.arena.r });
  for (const z of W.zones || []) if (z.r && z.kind !== 'boss' && Math.abs(z.x) < 512 && Math.abs(z.z) < 512) a.signs.push({ x: z.x, z: z.z, r: z.r });
  if (W.peak) a.top = { x: W.peak.x, z: W.peak.z };
  const tz = (W.zones || []).find(z => z.id === 'tianti'); if (tz) a.face = { x0: tz.x0, x1: tz.x1 + 24, z0: tz.z0 - 6, z1: tz.z1 };      // 天梯那面崖：只有梯道與平台是路
  const T = W.town;
  if (T) {
    a.town = T; for (const c of T.canals || []) for (let i = 1, p = flat(c.pts); i < p.length; i++) a.water.push([p[i - 1][0], p[i - 1][1], p[i][0], p[i][1], c.hw]); for (const b of T.basins || []) a.water.push([b.x, b.z, b.x, b.z, b.r]);
    for (const L of T.lots || []) { const k = L.style; a.build.push({ k: k === 'paifang' ? 'gate' : 'house', x: L.x, z: L.z, w: L.w, d: L.d, yaw: L.yaw, h: k === 'paifang' ? 0 : (L.floors > 1 ? 10 : 7), s: 13, tiers: L.floors > 1 ? 2 : 1, roof: k === 'farm' ? 'thatch' : /hall|dojo|temple|inn/.test(k) ? 'jade' : 'grey', hip: /hall|temple|waterPav/.test(k), town: 1 }); }
    for (const b of T.bridges || []) a.build.push({ k: 'bridge', a: b.a, b: b.b, w: Math.max(3.4, b.w), arch: (b.rise || 1) * 1.1 });
    for (const w of T.willows || []) a.trees = a.trees.concat([[w[0], w[1], 9, .8]]); for (const t of T.trees || []) a.trees = a.trees.concat([[t.x, t.z, t.tint === 3 ? 5 : 0, .8]]);
  }
  a.plots = []; for (const z of W.zones || []) if (z.kind === 'meadow') a.plots.push([z.x, z.z, z.r * .95, z.r * .62, .2]); if (I.fieldPlots) I.fieldPlots(a, 'up');
  for (const s of W.sites || []) {
    if (s.kind === 'bridge') { a.build.push({ k: 'bridge', a: [s.a[0], s.a[2]], b: [s.b[0], s.b[2]], w: Math.max(4, s.w), arch: 2.4 }); a.roads.push({ p: [[s.a[0], s.a[2]], [s.b[0], s.b[2]]], w: s.w, br: 1, m: 0 }); }
    else if (s.kind === 'hall') a.build.push({ k: 'house', x: s.x, z: s.z, w: 30, d: 17, yaw: s.yaw, h: 19, tiers: 2, hip: 2, base: 2.6, roof: 'jade', wall: 'red' });
    else if (s.kind === 'gate') a.build.push({ k: 'gate', x: s.x, z: s.z, s: 30 }); else if (s.kind === 'pagoda') a.build.push({ k: 'pagoda', x: s.x, z: s.z, s: 13 * s.scale, n: Math.min(7, s.floors || 5) });
    else if (s.kind === 'pavilion') a.build.push({ k: 'pavilion', x: s.x, z: s.z, s: 13 }); else if (s.kind === 'tower') a.build.push({ k: 'tower', x: s.x, z: s.z, s: 15 }); else if (s.kind === 'altar') a.build.push({ k: 'altar', x: s.x, z: s.z, s: s.minor ? 7 : 26, sword: !s.minor });
  }
  return a;
}
const HOLY = { qz_qinglan: [['house', 0, 10, 26, 14, 18, 3], ['house', -17, -4, 11, 8, 8, 1], ['house', 17, -4, 11, 8, 8, 1]], qz_ziyun: [['house', 0, 8, 26, 14, 16, 2], ['pagoda', 19, 2, 10, 7]], qz_talisman_peak: [['house', 0, 10, 26, 14, 16, 2], ['pavilion', 14, -6, 11]], qz_grotto_sword: [['cave', 0, 14, 16], ['sword', -11, 3, 15], ['sword', 11, 2, 13]],
  qz_blood_altar: [['altar', 0, 0, 24]], qz_beast_valley: [['house', 0, 14, 26, 14, 16, 2]], qz_arena_island: [['altar', 0, 0, 30]], qz_grotto_bixia: [['cave', 0, 3, 17]], qz_bone_cave: [['cave', 0, 3, 17]], qz_mine: [['cave', -12, -12, 19], ['derrick', 8, 0, 14]], qz_lake: [['pavilion', 12, 3, 14]], qz_danxia: [['house', 0, 10, 22, 12, 14, 2], ['furnace', -18, -2, 13]], qz_east_sea: [['boat', 6, -6, 15], ['house', -8, 6, 10, 7, 7, 1]], qz_market: [] };
const MK = .66;      // 與 99-qingzhou.js 的 mapXY 同一個比例
function plainFacts(E, region) {
  const q = E.qm, O = q.O, X = u => O.x - u, Z = v => O.z + v, R = q.rect, a = { id: 'plain', x0: R.x0, x1: R.x1, z0: R.z0, z1: R.z1, sea: region ? -900 : -1e9, g: 1.5, E, roads: [], courts: [], water: [], build: [], signs: [], clear: [], spires: [], falls: [], trees: q.trees && q.trees.length ? q.trees : E.trees.filter(t => t[0] > R.x0), y0: O.y };
  if (region) Object.assign(a, { id: 'region', g: 2.7, x1: R.x1 + 40 / MK, x0: R.x1 + 40 / MK - 1000 / MK, z1: R.z1 + 70 / MK, z0: R.z1 + 70 / MK - 920 / MK, R, trees: a.trees.filter((t, i) => i % 3 === 0) });
  for (const z of (E.world.zones || [])) if (!region && z.kind === 'wild' && z.r && z.x > R.x0 && z.x < R.x1 && z.z > R.z0 && z.z < R.z1) a.signs.push({ x: z.x, z: z.z, r: z.r * .8 });      // 山裡的野地：緩坡都走得到
  a.noField = (x, z) => x > 1330 && x < 1590 && z > 215 && z < 430;
  for (const [p, w] of q.roads) a.roads.push({ p: p.map(v => [X(v[0]), Z(v[1])]), w: w * 2, m: 2, st: false });
  for (const s of q.spots) if (s.pad) { const p = s.pad; if (p.rect) a.courts.push({ x: X((p.rect[0] + p.rect[2]) / 2), z: Z((p.rect[1] + p.rect[3]) / 2), hx: (p.rect[2] - p.rect[0]) / 2, hz: (p.rect[3] - p.rect[1]) / 2, id: s.id }); else a.courts.push({ x: s.x, z: s.z, r: p.r, id: s.id }); } else a.courts.push({ x: s.x, z: s.z, r: 13, id: s.id, soft: 1 });
  for (const s of q.spots) for (const h of q.mz && I.demon && s.id === 'qz_blood_altar' ? [] : HOLY[s.id] || []) { const [k, dx, dz, w, d, hh, t] = h, x = s.x - dx, z = s.z + dz; a.build.push(k === 'house' ? { k, x, z, w, d, yaw: Math.PI, h: hh, tiers: t, hip: 2, base: 1.6, roof: s.id === 'qz_danxia' ? 'red' : 'jade', wall: 'red', big: 1 } : { k, x, z, s: w, n: d, big: 1, sword: false }); }
  for (const r of q.rec) {
    const A = r.a || [];
    if (r.k === 'house' && A.length > 4) { const yw = -A[2]; if (A[3] * A[4] > 26) a.build.push({ k: 'house', x: X(A[0]), z: Z(A[1]), w: A[3], d: A[4], yaw: yw, h: A[5] && A[5].story2 ? 9.5 : 6.5, tiers: A[5] && A[5].story2 ? 2 : 1, roof: A[5] && A[5].thatch ? 'thatch' : 'grey', city: 1 }); }
    else if (r.k === 'farm') a.build.push({ k: 'house', x: X(A[0]), z: Z(A[1]), w: 9, d: 7, yaw: -A[2], h: 7, tiers: 1, roof: 'thatch', city: 1, keep: 1 });
    else if (r.k === 'wall') a.build.push({ k: 'wall', a: [X(A[0]), Z(A[1])], b: [X(A[2]), Z(A[3])], w: 9, h: 10 });
    else if (r.k === 'corner') a.build.push({ k: 'house', x: X(A[0]), z: Z(A[1]), w: 16, d: 16, yaw: 0, h: 17, tiers: 1, hip: 1, roof: 'jade', wall: 'brick', big: 1 });
    else if (r.k === 'gate') a.build.push({ k: 'house', x: X(A[0]), z: Z(A[1]), w: 30, d: 15, yaw: -A[2], h: 24, tiers: 2, hip: 2, roof: 'jade', wall: 'brick', big: 1 });
    else if (r.k === 'moatbr') a.build.push({ k: 'bridge', a: A[2] ? [X(A[0] - 9), Z(A[1])] : [X(A[0]), Z(A[1] - 9)], b: A[2] ? [X(A[0] + 9), Z(A[1])] : [X(A[0]), Z(A[1] + 9)], w: 8, arch: 1 });
    else if (r.k === 'bridge') { a.build.push({ k: 'bridge', a: [X(0), Z(-19)], b: [X(0), Z(19)], w: 11, arch: 5, big: 1 }); a.roads.push({ p: [[X(0), Z(-20)], [X(0), Z(20)]], w: 8, m: 0, br: 1 }); }
    else if (r.k === 'pagoda') a.build.push({ k: 'pagoda', x: X(A[0]), z: Z(A[1]), s: 15, n: 7, big: 1 }); else if (r.k === 'temple') a.build.push({ k: 'house', x: X(A[0]), z: Z(A[1] - 3), w: 18, d: 11, yaw: 0, h: 13, tiers: 2, hip: 2, roof: 'jade', wall: 'red', big: 1 });
    else if (r.k === 'tavern') a.build.push({ k: 'house', x: X(-232), z: Z(36.5), w: 17, d: 13, yaw: Math.PI, h: 17, tiers: 2, hip: 2, roof: 'jade', wall: 'red', big: 1 });
  }
  // 青溪坊市：運河（上游接山腳水源、下游入汴河）、兩岸臨水房、西街與對面一排、三座橋、往北與往水源的路
  const ML = XX.qzMarketL, MKT = XX.qzMarket; if (ML && MKT) { const C = ML.canal; for (let i = 0; i < C.length - 1; i++) a.water.push([X(C[i][0]), Z(C[i][1]), X(C[i + 1][0]), Z(C[i + 1][1]), 4.9]); for (const [w, ...p] of ML.roads) a.roads.push({ p: p.map(t => [X(t[0]), Z(t[1])]), w: w * 2, m: 0 });
    for (const o of MKT.houses) a.build.push({ k: 'house', x: X(ML.c.u - o.x + o.s * o.d / 2), z: Z(ML.c.v + o.z), w: o.w, d: o.d, yaw: o.s * Math.PI / 2, h: o.n > 1 ? 10 : 7, tiers: o.n > 1 ? 2 : 1, roof: 'grey', city: region ? 1 : 0, q1: region ? 0 : 1, keep: 1 }); for (const z of [-21.8, -44, 13.2]) a.build.push({ k: 'house', x: X(ML.c.u - 25.2), z: Z(ML.c.v + z), w: 10, d: 7.6, yaw: -Math.PI / 2, h: 10, tiers: 1, hip: 1, roof: 'jade', wall: 'red', city: region ? 1 : 0, q1: region ? 0 : 1, keep: 1 });
    for (const b of MKT.bridges) a.build.push({ k: 'bridge', a: [X(ML.c.u - 7), Z(ML.c.v + b.z)], b: [X(ML.c.u + 7), Z(ML.c.v + b.z)], w: b.w + 1.4, arch: 2.6 }); }
  if (!region && I.fieldPlots) I.fieldPlots(a, 'qz');      // 青州的稻田與梯田（79-map-ink-2c-fields.js）
  if (q.mz && I.demon) I.demon.facts(a, q.mz, region);      // 魔宗城寨（79-map-ink-2b-demon.js）
  if (region) {      // 青州大地圖：只留大件，圖上的雲夢仙山（宗門、天梯、鎮）是示意，位置照 mapXY
    a.build = a.build.filter(b => b.big || b.k === 'wall' || (b.keep || b.city) && h2(b.x | 0, b.z | 0) < .55).map(b => b.k === 'house' && b.big && b.w < 22 && b.d === b.w ? b : b.s || b.k === 'house' && b.wall !== 'brick' ? Object.assign({}, b, { z: b.z + 14 }) : b);
    const mx = a.x1 - 922 / MK, mz = a.z1 - 606 / MK; a.isle = { x: mx, z: mz, r: 96 }; a.build.push({ k: 'house', x: mx + 4, z: mz + 26, w: 40, d: 22, yaw: Math.PI, h: 28, tiers: 2, hip: 2, base: 2.6, roof: 'jade', wall: 'red', big: 1, isle: 1 }, { k: 'gate', x: mx + 4, z: mz - 16, s: 34, big: 1 }, { k: 'pagoda', x: mx - 40, z: mz + 34, s: 17, n: 7, big: 1 }); a.courts.push({ x: mx + 4, z: mz, r: 30, id: 'isle', soft: 1 }, { x: mx, z: mz - 118, r: 24, id: 'isletown', soft: 1 });
    a.roads.push({ p: [[mx + 4, mz - 24], [mx - 22, mz - 40], [mx + 26, mz - 58], [mx - 16, mz - 76], [mx + 4, mz - 104]], w: 9, st: true, m: 4 }); for (let i = 0; i < 6; i++) a.build.push({ k: 'house', x: mx + (i % 3 - 1) * 16, z: mz - 112 - (i > 2 ? 14 : 0), w: 11, d: 8, yaw: Math.PI, h: 9, tiers: 1, roof: 'grey', keep: 1, city: 1 });
  }
  return a;
}
I.MK = MK; I.facts = (id, E) => id === 'sect' ? sectFacts(E) : plainFacts(E, id === 'region');

// 地圖外頭離邊多遠（格）：格網以外照樣畫得出空紙與遠山
const over = I.over_ = (a, x, z) => hyp(Math.max(a.x0 - x, x - a.x1, 0), Math.max(a.z0 - z, z - a.z1, 0)) / C2;
// 大地圖的外圈：平原四邊化進雲霧（不留方框），仙山是雲上的一座島
const regionH = (a, x, z) => { const R = a.R, e = Math.min(x - R.x0, R.x1 - x, z - R.z0, R.z1 - z), n = (fbm(x * .012, z * .012) - .4) * 90; if (e > 4 && e + n > 26) return a.E.h(x, z); const S = a.isle, d = hyp((x - S.x) / 1, (z - S.z + 16) / 1.35); return d + n * .5 < S.r ? a.y0 + 60 + (S.r - d) * .7 : -1e3; };
// 平原的四邊：再過去沒有地了，圖上化進空紙與雲氣，不留方框
const shore = (a, x, z) => { const e = Math.min(x - a.x0, a.x1 - x, z - a.z0, a.z1 - z); return e > 7 + Math.max(0, fbm(x * .013, z * .013) - .3) * 165 + noise(x * .06, z * .06) * 9; };
// ---- 量地 → 三張有號距離圖與輪廓線 ---------------------------------------------------------------------------------------------
function* survey(a) {
  const E = a.E, H = new Field(a), gold = new Field(a), wet = new Field(a), land = new Field(a), near = new Field(a), { w, h } = H, n = w * h; yield;
  for (let j = 0; j < h; j++) { for (let i = 0; i < w; i++) { const x = a.x1 - (i + .5) * C2, z = a.z1 - (j + .5) * C2, k = j * w + i, y = a.id !== 'region' ? E.h(x, z) : regionH(a, x, z); H.d[k] = y; const on = a.id !== 'plain' || shore(a, x, z); if (y > a.sea && on) land.d[k] = 1; const q = on && y > -900 && y < (a.y0 || 0) + .3 ? E.wh(x, z) : -1e3; if (q > -900 && q > y + .02) wet.d[k] = 1; } yield; }
  for (const s of a.spires) { let d = 1e9; for (const r of a.roads) for (const q of r.p) d = Math.min(d, hyp(q[0] - s.x, q[1] - s.z)); s.far = !!s.outer && d > s.r * 2 + 34; } yield;
  for (const s of a.spires) if (s.far) land.seg(s.x, s.z, s.x, s.z, s.r * 1.9 + 3, true);      // 雲海裡的孤峰另外畫成遠山
  // 離路多遠：平地在路邊、或在有名字的野地／荒地／勝境裡（a.signs）就塗金；其餘離路遠的平坡留給林木與淺丘；整片平原與四角的獨立小島例外
  near.d.fill(a.id !== 'sect' ? 0 : 1e3); if (a.id === 'sect') { yield; for (const r of a.roads) for (let i = 1; i < r.p.length; i++) { const A = r.p[i - 1], B = r.p[i], m = Math.max(1, Math.ceil(hyp(B[0] - A[0], B[1] - A[1]) / 2)); for (let s = 0; s <= m; s++) { const u = Math.floor((a.x1 - lerp(A[0], B[0], s / m)) / C2), v = Math.floor((a.z1 - lerp(A[1], B[1], s / m)) / C2); if (u >= 0 && v >= 0 && u < w && v < h) near.d[v * w + u] = 0; } } for (const c of a.courts) { const u = Math.floor((a.x1 - c.x) / C2), v = Math.floor((a.z1 - c.z) / C2); if (u >= 0 && v >= 0 && u < w && v < h) near.d[v * w + u] = 0; } yield;
    const Q = near.d; for (let j = 1; j < h - 1; j++) { for (let i = 1; i < w - 1; i++) { const k = j * w + i; Q[k] = Math.min(Q[k], Q[k - 1] + 2, Q[k - w] + 2, Q[k - w - 1] + 2.83, Q[k - w + 1] + 2.83); } if (!(j & 31)) yield; } for (let j = h - 2; j; j--) { for (let i = w - 2; i; i--) { const k = j * w + i; Q[k] = Math.min(Q[k], Q[k + 1] + 2, Q[k + w] + 2, Q[k + w + 1] + 2.83, Q[k + w - 1] + 2.83); } if (!(j & 31)) yield; } }
  const D = H.d, slope = new Field(a), field = (x, z, f) => { for (const q of a.signs) { const e = hyp(x - q.x, z - q.z); if (e < q.r * (.8 + f * .7) + 5) return true; } return false; }, inland = (i, j) => { for (const [u, v] of [[6, 0], [-6, 0], [0, 6], [0, -6]]) { const p = i + u, q = j + v; if (p < 0 || q < 0 || p >= w || q >= h || !land.d[q * w + p]) return false; } return true; }, FB = a.face, RR = a.R || a, dg0 = (x, z) => Math.min(x - RR.x0, RR.x1 - x) > 30 + 90 * fbm(z * .017 + (x < (RR.x0 + RR.x1) / 2 ? 9 : 0), 5) || Math.abs(z - RR.z0) < 420 && noise(x * .05, z * .05) > .6;
  for (let j = 1; j < h - 1; j++) { for (let i = 1; i < w - 1; i++) { const k = j * w + i, x = a.x1 - (i + .5) * C2, z = a.z1 - (j + .5) * C2, s = Math.min(3, hyp(D[k + 1] - D[k - 1], D[k + w] - D[k - w]) / (4 * C2) * 2); slope.d[k] = s; if (!land.d[k] || wet.d[k]) continue;
    const nr = near.d[k]; let v; if (a.id !== 'sect') { const y = D[k] - a.y0; v = y < 3.4 + 5 * noise(x * .03, z * .03) && s < .4 && dg0(x, z) ? 1 : s < .8 && a.signs.length && field(x, z, fbm(x * .03 + 40, z * .03 + 7) - .25) ? 1 : 0; } else { const f0 = fbm(x * .022 + 40, z * .022 + 7), lim = 14 + 30 * f0; v = s < .62 && (nr < lim || field(x, z, f0) && inland(i, j) || nr > 100 && nr < 1e3 && Math.max(Math.abs(x), Math.abs(z)) > 340) && !(FB && x > FB.x0 && x < FB.x1 && z > FB.z0 && z < FB.z1) ? 1 : 0; } gold.d[k] = v; } if (j & 1) yield; }
  yield* slope.blur(3, 2); yield* gold.blur(2, 2); yield* land.blur(2, 1); yield* wet.blur(1, 1);
  // 太陡的地方不算；路、台、街一定算（留住邊緣的手繪起伏）
  const wob = (x, z) => (noise(x * .09, z * .09) - .5) * 1.8 + (noise(x * .31, z * .31) - .5) * .8;
  for (const r of a.roads) if (!r.br) for (let i = 1; i < r.p.length; i++) { const A = r.p[i - 1], B = r.p[i], L = hyp(B[0] - A[0], B[1] - A[1]), m = Math.max(1, Math.round(L / 9)); for (let s = 0; s < m; s++) { const x = lerp(A[0], B[0], s / m), z = lerp(A[1], B[1], s / m); gold.seg(x, z, lerp(A[0], B[0], (s + 1) / m), lerp(A[1], B[1], (s + 1) / m), r.w / 2 + r.m + wob(x, z) * (r.m > 1 ? 1 : .3)); } if (!(i & 7)) yield; }
  yield; for (const c of a.courts) { if (c.hx) gold.seg(c.x, c.z - c.hz + c.hx, c.x, c.z + c.hz - c.hx, c.hx + 1.5); else for (let i = 0; i < 7; i++) { const q = i * .9, e = c.r * .3; gold.seg(c.x + Math.cos(q) * e, c.z + Math.sin(q) * e, c.x + Math.cos(q) * e, c.z + Math.sin(q) * e, c.r * .7 + 1.8 + wob(c.x + i * 9, c.z) * .8); } }
  for (const s of a.strips || []) gold.seg(s[0], s[1], s[2], s[3], s[4] + 1.5);      // 方的大平台
  if (a.town) for (const L of a.town.lots || []) gold.seg(L.x, L.z, L.x, L.z, Math.max(L.w, L.d) * .62 + 2);
  yield;
  for (const q of a.water) { wet.seg(q[0], q[1], q[2], q[3], q[4]); }
  yield; for (let k = 0; k < n; k++) { if (land.d[k] < .5 && gold.d[k] > .5 && a.id === 'sect') land.d[k] = Math.max(land.d[k], gold.d[k]); if (wet.d[k] > .3) gold.d[k] = Math.min(gold.d[k], 1.02 - wet.d[k]); } yield;
  const S = { a, H, slope, gold, wet, land, near, dG: yield* gold.dist(), dW: yield* wet.dist(), dL: yield* land.dist() };
  S.goldL = (yield* gold.lines(.5)).filter(L => big(L, 60)); S.wetL = (yield* wet.lines(.5)).filter(L => big(L, 30)); S.landL = (yield* land.lines(.5)).filter(L => big(L, 40));
  const pw = (i, j) => (noise(i * .16, j * .16) - .5) * 5; S.flow = []; for (const lv of [2.4, 4.6, 7.4, 11, 15.5, 21]) S.flow.push(yield* S.dW.lines(lv, lv > 3 ? pw : null));
  return S;
}
const big = (L, m) => { let s = 0; for (let i = 0, n = L.length; i < n; i += 2) { const j = (i + 2) % n; s += L[i] * L[j + 1] - L[j] * L[i + 1]; } return Math.abs(s) / 2 > m; };

// ---- 佈置：峰、樹、石、屋 --------------------------------------------------------------------------------------------------------
function* compose(S) {
  const a = S.a, { dG, dW, dL, H, slope } = S, g = a.g, O = [], y0 = a.y0 || 0, R = rng(a.id !== 'sect' ? 77 : 41), keep = new Field(a);      // keep：屋、橋、招牌佔的地
  for (const b of a.build) { if (b.k === 'wall') { keep.seg(b.a[0], b.a[1], b.b[0], b.b[1], b.w / 2 + 1); const v = Math.abs(b.a[1] - b.b[1]) > 5, m = v ? Math.ceil(Math.abs(b.a[1] - b.b[1]) / 18) : 1; for (let i = 0; i < m; i++) { const A = [lerp(b.a[0], b.b[0], i / m), lerp(b.a[1], b.b[1], i / m)], B = [lerp(b.a[0], b.b[0], (i + 1) / m), lerp(b.a[1], b.b[1], (i + 1) / m)]; O.push(Object.assign({}, b, { a: A, b: B, z: Math.min(A[1], B[1]) - 3 })); } continue; }
    if (b.k === 'mzwall') { keep.seg(b.a[0], b.a[1], b.b[0], b.b[1], b.w / 2 + 1); O.push(Object.assign({}, b, { z: Math.min(b.a[1], b.b[1]) - 1 })); continue; }
    if (b.k === 'bridge') { keep.seg(b.a[0], b.a[1], b.b[0], b.b[1], b.w / 2 + 1); O.push(Object.assign({ z: Math.min(b.a[1], b.b[1]) - (b.k === 'bridge' ? 0 : 3) }, b)); continue; } }
  S.road = new Field(a); for (const r of a.roads) for (let i = 1; i < r.p.length; i++) S.road.seg(r.p[i - 1][0], r.p[i - 1][1], r.p[i][0], r.p[i][1], r.w / 2 + 1.2);
  // 屋子斜看會往北蓋住街：量一量，擋到街心就畫小、畫矮；怎麼縮都擋的城裡民宅不畫
  const FITS = [[1, 1], [.84, .86], [.72, .74], [.64, .62]], fits = (b, q) => { for (const [u, v] of FITS) { const e = Math.abs(Math.cos(b.yaw || 0)) > .7, W = (e ? b.w : b.d) * q * u * .5, P = (e ? b.d : b.w) * q * u * .3, T = P + b.h * v * 1.25; let ok = true; for (let z = -P; z <= T && ok; z += 2) for (const m of [-1, -.5, 0, .5, 1]) if (S.road.at(b.x + m * W, b.z + z) > .92) { ok = false; break; } if (ok) return [u, v]; } return null; };
  const dark = a.mz ? (x, z) => I.demon.dark(a, x, z) : () => 0; for (const f of a.mz && a.mz.falls || []) { keep.seg(f.x, Math.min(f.z, f.z2), f.x2, Math.min(f.z, f.z2) + f.h, f.w); O.push(Object.assign({}, f, { z0: f.z, z: Math.min(f.z, f.z2) - 1 })); }
  yield; let cnt = 0; const used = [], hs = a.build.filter(b => b.x != null).sort((p, q) => (q.big ? 1e4 : q.keep ? 1e3 : 0) + (q.w || q.s) * (q.d || 9) - ((p.big ? 1e4 : p.keep ? 1e3 : 0) + (p.w || p.s) * (p.d || 9))), gr = b => b.q1 ? 1 : b.city ? (a.id === 'region' ? 2.6 : 1.5) : b.town ? 1.12 : a.id !== 'sect' && b.big ? 1.45 : a.id === 'region' && b.big ? b.wall === 'brick' ? 1.7 : 2.3 : 1;
  for (const b of hs) {      // 城裡數百戶：大的先佔位，擠不下的不畫（街坊的樣子還在）
    if (!(++cnt & 15)) yield; let q = gr(b); if (b.k === 'house' && (b.city || b.town)) { const f = fits(b, q); if (!f && b.city && !b.keep) continue; const [u, v] = f || FITS[3]; if (u < 1) { q *= u; Object.assign(b, { h: b.h * v, tiers: v < .7 ? 1 : b.tiers }); } } const rr = b.k === 'house' ? Math.max(b.w, b.d) / 2 * q : b.s * .5 * q; if (b.city && used.some(u => Math.abs(u[0] - b.x) < (u[2] + rr) * .82 && Math.abs(u[1] - b.z) < (u[2] + rr) * .82)) continue; if (b.city && dW.at(b.x, b.z) > -4) continue;
    used.push([b.x, b.z, rr]); const r2 = b.k === 'house' ? (b.d || 8) / 2 : b.s * .2; keep.seg(b.x, b.z, b.x, b.z + (b.h || b.s) * .4, rr * .95);
    const c = Math.abs(Math.cos(b.yaw || 0)), s = Math.abs(Math.sin(b.yaw || 0)); O.push(Object.assign({}, b, { q, v: h2(b.x | 0, b.z | 0), z: b.z - (b.k === 'house' ? (c * b.d + s * b.w) * .3 * q : 0), bz: b.z }));
  } yield;
  // 山不得壓到金地、水面與房屋：從山腳往北逐格看，最多能長多高
  const free = (x, z, h, tol) => { for (let t = 0; t <= h; t += 3) { const zz = z + t; if (dG.at(x, zz) > tol || dW.at(x, zz) > tol || keep.at(x, zz) > .5) return t; } return h; };
  const fit = (x, z, w, h) => { if (dG.at(x, z) > -1 || dW.at(x, z) > -.5 || keep.at(x, z) > .4) return 0; let m = h; for (const u of [0, -.22, .22, -.42, .42]) { const s = 1 - Math.pow(Math.abs(u) * 2, 2.4) * .55, t = free(x + u * w, z, h * s, Math.abs(u) > .3 ? 1.6 : 1.1); m = Math.min(m, t / s); if (m < 3) return 0; } return m; };
  const put = (x, z, w, h, sh, o) => { const m = fit(x, z, w, h); if (m < h * .3 && m < 5 * g) return false; if (m < h) { w *= Math.max(.62, Math.pow(m / h, .55)); h = m; if (h < w * .7) { w = Math.max(w * .6, h * 1.3); sh = 4; } } O.push(Object.assign({ k: 'peak', x, z, w, h, sh, s: (Math.imul(x * 8 | 0, 73856093) ^ Math.imul(z * 8 | 0, 19349663)) >>> 0, dark: dark(x, z) }, o)); return true; };
  for (const s of a.spires) { yield; const far = s.far; if (dG.at(s.x, s.z) > 0) continue; const w = s.r * 2.1, h = s.r * (1.5 + (s.top || 40) / 150); if (far) O.push({ k: 'peak', x: s.x, z: s.z - s.r * .6, w: w * 1.1, h: h * 1.05, sh: s.r > 11 ? 2 : 0, s: Math.abs(s.x * 7 + s.z | 0), tone: .5, az: .55, pale: .9, fade: true }), O.push({ k: 'flats', x: s.x, z: s.z - s.r * .75, w: w * 1.5, s: s.x | 0 }); else put(s.x, s.z - s.r * .7, w * 1.15, h * 1.2, 2, { tone: .1, az: .3, fade: true }); }
  if (a.top) for (const [dx, dz, w, h] of [[-4, 4, 34, 52], [16, 2, 24, 36], [-24, 6, 26, 38]]) put(a.top.x + dx, a.top.z + dz, w, h, 2, { tone: 0, az: .1 });      // 主峰
  for (const c of a.mz && a.mz.crags || []) { yield; const w = c.r * 2.5, h = clamp((c.top - 84) * .52, 9, 30); put(c.x, c.z - c.r * .5, w, h, 2, { tone: .5, az: 0, dark: 1 }); }      // 黑峰：真的那幾座
  // 峰：抖動格子。成簇成脈（大峰帶小峰），簇與簇之間留雲氣（mist），越高越陡越大；崖邊往外越畫越淡
  const Hb = new Field(a); Hb.d.set(H.d); for (let k = 0; k < Hb.d.length; k++) if (S.land.d[k] < .5) Hb.d[k] = Math.max(Hb.d[k], y0); yield; yield* Hb.blur(11, 2);
  const mistAt = (x, z, L, dg) => { const m = fbm(x * .0105 / g + 60, z * .021 / g + 13), p = clamp((Hb.at(x, z) - H.at(x, z)) / 9, -1, 1); return m + p * .09 + (L < 26 ? .1 * (1 - L / 26) : 0) - (dg < 15 * g ? .16 * (1 - dg / (15 * g)) : 0); }; S.mist = mistAt;
  const st = 11 * g, N = Math.ceil((a.x1 - a.x0) / st), Mz = Math.ceil((a.z1 - a.z0) / (st * .62));
  for (let j = 0; j < Mz; j++) { for (let i = 0; i < N; i++) {
    const x = a.x1 - (i + (j & 1) * .5 + (R() - .5) * .8 + .5) * st, z = a.z1 - (j + (R() - .5) * .8 + .5) * st * .62, q1 = R(), q2 = R(), q3 = R(), L = dL.at(x, z); if (L < 1.5 || x < a.x0 + 4 || x > a.x1 - 4) continue;
    const hh = H.at(x, z) - y0, e = clamp(hh / (a.id !== 'sect' ? 120 : 200), 0, 1.3), sl = slope.at(x, z), dg = -dG.at(x, z); if (dg < 1 || dW.at(x, z) > -1) continue;
    const flatland = a.id !== 'sect' ? hh < 7 && sl < .4 : sl < .42 && hh < 40, big = fbm(x * .015 / g + 3, z * .02 / g + 9), n2 = noise(x * .05 / g, z * .05 / g), isl = a.isle && hyp(x - a.isle.x, z - a.isle.z) < 150;
    if (flatland) { if (q1 < .34) dark(x, z) > .4 || O.push({ k: 'tree', x, z, s: (6.5 + q2 * 3) * g, t: n2 < .45 ? 2 : 0, s0: x * 3 + z * 7 | 0, r: q3 }); else if (q1 < .5) put(x, z, (9 + q2 * 6) * g, (4.5 + q3 * 4) * g, 4, { tone: .5, az: .2 }); continue; }
    const m = mistAt(x, z, L, dg), ms = isl ? 0 : step(.5, .56, m); if (ms > .55 && q1 > (1 - ms) * .5) { if (q2 < .1 && [-1, 0, 1].every(u => dG.at(x + u * 13 * g, z) < -3 && dW.at(x + u * 13 * g, z) < -3)) O.push({ k: 'flats', x, z, w: (14 + q3 * 12) * g, s: i * 13 + j * 57 }); continue; }
    const gentle = 1 - step(.25, .9, sl), rim = step(1, 26, L), core = step(.42, .62, big), hero = big > .5 && q2 > .8 && ms < .1, hR = (9 + 11 * core + 13 * e * (.3 + core) + 6 * step(.6, 1.7, sl)) * (.5 + .5 * rim) * (1 - gentle * .22) * (1 - ms * .4), h = hR * g * (.62 + q1 * .62) * (hero ? 1.55 : 1) * (isl ? 1.35 : 1), w = Math.max(10 * g, h * (hero ? .5 + q3 * .2 : .66 + q2 * .4));
    const sh = hero && q3 < .5 ? 2 : q3 < .1 ? 3 : q3 < .27 ? 1 : gentle > .75 && q3 > .9 ? 4 : 0;
    if (gentle > .4 && q3 > .84) { dark(x, z) > .4 || O.push({ k: 'tree', x, z, s: (7 + q2 * 3) * g, t: 2, s0: x * 3 + z * 7 | 0 }); continue; }
    put(x, z, w, h, sh, { tone: clamp(.16 + (1 - rim) * .4 + (n2 - .5) * 1.1 + (.5 - core) * .3 + (dg < 9 ? .1 : 0), 0, 1), az: clamp((fbm(x * .012 + 20, z * .012) - .42) * 2.4, 0, 1), fade: L < 20 * g || ms > .02, pale: clamp((1 - step(0, 20, L)) * .55 + ms * .6, 0, .8) });
  } yield; }
  // 樹：真的樹，隔開一點；壓到路心的不畫
  const cell = new Map(), sp = a.id !== 'sect' ? 13 : 8.5, clr = (x, z, s) => { for (const q of [0, .4, .8]) if (S.road.at(x, z + s * q) > .5 || keep.at(x, z + s * q) > .5) return false; return dW.at(x, z) < -.5; };
  for (const c of a.courts) if (c.r && !c.soft) S.road.seg(c.x, c.z, c.x, c.z, c.r * .82); for (const s of a.strips || []) S.road.seg(s[0], s[1], s[2], s[3], s[4]); yield;
  for (const t of a.trees) { if (!(++cnt & 63)) yield; if (dG.at(t[0], t[1]) < -2) continue; const kx = Math.floor(t[0] / sp) + ',' + Math.floor(t[1] / sp); if (cell.has(kx)) continue; const bb = a.id === 'sect' && t[2] === 1 && hyp(t[0] + 118, t[1] + 122) < 50, s = (bb ? 10 : t[2] === 2 ? 8 : 7) * clamp(t[3], .8, 1.35) * (a.id !== 'sect' ? 1.35 : 1); if (!clr(t[0], t[1], s)) continue; cell.set(kx, 1); const mp = a.id === 'sect' && hyp(t[0] - 146, t[1] + 112) < 74 && t[2] !== 2; O.push({ k: 'tree', x: t[0], z: t[1], s, t: t[2] === 9 ? 1 : t[2] === 5 ? 5 : mp ? 4 : bb ? 3 : t[2] === 2 ? 2 : 0, s0: t[0] * 5 + t[1] * 3 | 0 }); }
  // 金地上的碎景：草、矮石，讓大片空地不空；離路心有一段距離
  const s2 = 15 * g; for (let j = 0; j < (a.z1 - a.z0) / s2; j++, yield) for (let i = 0; i < (a.x1 - a.x0) / s2; i++) { const x = a.x1 - (i + R()) * s2, z = a.z1 - (j + R()) * s2, q = R(), q2 = R(); if (dG.at(x, z) < 6 || !clr(x, z, 6 * g)) continue; if (q < .26) O.push({ k: 'tuft', x, z, s: 4 * g, s0: i * 91 + j }); else if (q < .36 && dG.at(x, z) > 9) O.push({ k: 'peak', x, z, w: (6 + q2 * 5) * g, h: (3.4 + q2 * 3) * g, sh: 0, s: i * 97 + j * 13, tone: .35, az: .5 }); }
  yield; for (const f of a.falls) if (f.base > -40 || f.id === 'tianS' || f.id === 'chasm') O.push({ k: 'fall', x: f.x, z: f.z, x2: f.ix, z2: f.iz, w: Math.max(3.5, f.width), h: clamp((f.top - Math.max(0, f.base)) * .16, 4, 26), z0: f.z, s: f.sd * 100 | 0, zz: 1 });
  for (const o of O) if (o.k === 'fall') o.z = Math.min(o.z, o.z2) - 5;
  // 田：城外與農家的畦
  S.plots = (a.plots || []).slice(); if (a.id !== 'sect') { const m = 31 * g; for (let j = 0; j < (a.z1 - a.z0) / m; j++, yield) for (let i = 0; i < (a.x1 - a.x0) / m; i++) { const q = R(), x = a.x1 - (i + .5) * m + (R() - .5) * m * .4, z = a.z1 - (j + .5) * m + (R() - .5) * m * .5, w = (9 + R() * 9) * g, h = (5.5 + R() * 5) * g; if (q > .8 || a.noField && a.noField(x, z) || dark(x, z) > .15) continue; if ([[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0], [0, 1], [0, -1]].every(([u, v]) => dG.at(x + u * w, z + v * h) > 5 && S.road.at(x + u * w, z + v * h) < .2 && keep.at(x + u * w, z + v * h) < .2)) S.plots.push([x, z, w, h, q / .8]); } }
  for (let i = O.length - 1; i >= 0; i--) { const o = O[i]; if ((o.k === 'peak' || o.k === 'tuft' || o.k === 'tree') && S.plots.some(p => Math.abs(p[1] - o.z) < p[3] + 3 && Math.abs(p[0] + (o.z - p[1]) * .5 - o.x) < p[2] + 3)) O.splice(i, 1); } yield;
  O.sort((p, q) => (q.first ? 1e6 : q.z) - (p.first ? 1e6 : p.z));      // first：貼在地上的，先畫
  // 雲與遠山：只在空紙與山間，不蓋金地、水、屋
  const Cl = [], cs = 34 * g; for (let j = 0; j < (a.z1 - a.z0) / (cs * .55); j++, yield) for (let i = 0; i < (a.x1 - a.x0) / cs; i++) { const x = a.x1 - (i + R()) * cs, z = a.z1 - (j + R()) * cs * .55, w = (9 + R() * R() * 46) * g, q = R(), l = dL.at(x, z), o = w * .42; if (l < -34 || q > (l < 12 ? .4 : .22)) continue; let ok = true; for (const u of [-1, -.5, 0, .5, 1]) if (dG.at(x + u * o, z) > -2.5 || dG.at(x + u * o, z + 3) > -2 || dW.at(x + u * o, z) > -2 || keep.at(x + u * o, z) > .3) ok = false; if (ok) Cl.push({ x, z, w, h: w * (.07 + R() * .06), s: i * 31 + j * 7 }); }
  if (a.id === 'plain') for (const e of [1, -1]) for (let z = a.z0 + 10, x; z < a.z1; z += 6) { x = e > 0 ? a.x0 : a.x1; for (let i = 0; i < 56 && dW.at(x, z) < 1; i++) x += e; if (dW.at(x, z) < 1) continue; for (let i = 0; i < 5; i++) Cl.push({ x: x + (i - 2) * 9 * e + (R() - .5) * 12, z: z - 6 + i * 5.5, w: (26 + R() * 24) * g, h: (5 + R() * 3) * g, s: i * 31 + z | 0, end: 1 }); z += 30; }      // 河出圖的地方讓雲遮住
  yield; const F = [], ext = a.id === 'region' ? 0 : a.id === 'plain' ? 640 : 420; { const fs = a.id === 'region' ? 118 : a.id === 'plain' ? 108 : 74, nn = Math.ceil((a.x1 - a.x0 + ext * 2) / fs); for (let j = 0; j < nn; j++, yield) for (let i = 0; i < nn; i++) { const x = a.x1 + ext - (i + R()) * fs, z = a.z1 + ext - (j + R()) * fs, q = R(), l = dL.at(x, z) - over(a, x, z); if (l > -30 || q > .5 || dark(x, z) > 0 || a.isle && hyp(x - a.isle.x, z - a.isle.z - 30) < 190 || a.spires.some(s => hyp(s.x - x, s.z - z) < 24)) continue; const w = (13 + R() * 22) * (a.id === 'region' ? 2.2 : a.id === 'plain' ? 1.7 : 1); F.push({ k: 'far', x, z, w, h: w * (.4 + R() * .4), s: i * 57 + j * 13, a: .42 + R() * .3 }); } F.sort((p, q) => q.z - p.z); }
  S.obj = O; S.cloud = Cl; S.far = F; S.keep = keep; return S;
}
I.scene = function* (id, E) { E = E || I.env(); yield; const F = I.facts(id, E); yield; const S = yield* compose(yield* survey(F)); S.near = S.slope = S.land = null; return S; };
