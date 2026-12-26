// 98-rsite-ground.js — 四大祕境場地（碧竹丹宗圓樓、黑風礦場大礦洞、鏡月湖水榭、萬年靈森老樹）的版面與地形。
//   · 只有資料與純函數；99-qingming.js 在場景與道路都建好之後呼叫 XX.qmLate 裡的 shape()，平原其餘部分的亂數次序不變。
//   · 版面 XX.rsite.L 用平原區域座標 (u, v)：世界 x = 1200 − u，z = 300 + v，y = h − 175。洞穴定義（XX.rsite.cave）用世界座標。
//   · 礦洞是開放世界裡的真洞：高度表 Hq 降到洞底（人、妖、鏡頭都踩同一個高度），G.deck 另存洞頂上的山形，只給畫面與草木。
//   說明見 docs/design/REALM_SITES.md、docs/modules/realmsites.md
(() => {
  'use strict';
  const XX = window.XX; if (!XX) return;
  const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const h2 = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + 1977; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
  const fb = (x, z) => vn(x, z) * .6 + vn(x * 2.3 + 5, z * 2.3 + 9) * .4;
  const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const OX = 1200, OZ = 300, OY = -175, W = (u, v) => [OX - u, OZ + v];

  // ================= 洞穴定義 =================
  // spec = { halls: [{ x, z, r, h 洞底, H 洞高, w 側壁高（預設 .5 H）, sx, sz 橢圓係數 }], ways: [{ p: [[x, z, h], …], w 半寬, H, w1 側壁高 }],
  //          rough 平面起伏（公尺）, round 頂弧半徑, floor(x, z, h) 洞底細修 }
  // at(x, z) → O = { d 離壁距離（洞內為負）, h 洞底, H 洞高, w 側壁高 }（共用物件，用完即丟）
  function cave(spec) {
    const A = spec.halls || [], B = spec.ways || [], O = { d: 0, h: 0, H: 0, w: 0 }, K = spec.blend || 2.2, rough = spec.rough == null ? 1.1 : spec.rough;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const grow = (x, z, r) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); z0 = Math.min(z0, z - r); z1 = Math.max(z1, z + r); };
    for (const a of A) grow(a.x, a.z, a.r / Math.min(a.sx || 1, a.sz || 1) + 1.5); for (const b of B) for (const p of b.p) grow(p[0], p[1], b.w + 1.5);
    function at(x, z) {
      let e = 0, sw = 0, sh = 0, sH = 0, sW = 0;
      const put = (d, h, H, w) => { e += Math.exp(-d / K * 1.6); const k = Math.exp(-Math.max(d + .8, 0) * 1.1) + 1e-9; sw += k; sh += k * h; sH += k * H; sW += k * (w || H * .5); };
      for (const a of A) { const dx = (x - a.x) * (a.sx || 1), dz = (z - a.z) * (a.sz || 1); put(hyp(dx, dz) - a.r, a.h, a.H, a.w); }
      for (const b of B) { let bd = 1e9, bh = 0; const p = b.p; for (let i = 0; i < p.length - 1; i++) { const q = p[i], r = p[i + 1], dx = r[0] - q[0], dz = r[1] - q[1]; const t = clamp(((x - q[0]) * dx + (z - q[1]) * dz) / (dx * dx + dz * dz), 0, 1), d = hyp(x - q[0] - dx * t, z - q[1] - dz * t); if (d < bd) { bd = d; bh = lerp(q[2], r[2], t); } } put(bd - b.w, bh, b.H, b.w1); }
      O.d = -Math.log(e + 1e-30) * K / 1.6 + (fb(x * .21 + 7, z * .21) - .5) * 2 * rough; O.h = sh / sw; O.H = sH / sw; O.w = sW / sw; if (spec.floor) O.h = spec.floor(x, z, O.h); return O;
    }
    return { spec, at, x0, x1, z0, z1, inside: (x, z, m) => x > x0 && x < x1 && z > z0 && z < z1 && at(x, z).d < -(m || 0) };
  }

  // ================= 版面 =================
  const L = {
    // 碧竹丹宗圓樓：土樓中心、外牆半徑、房間內緣、廊內緣、中庭；門朝 +v（南）
    dan: { u: 170, v: -395, h: 83, R: 36, room: 26, gallery: 23.5, court: 23, flat: 47, fall: 21, fore: { u: 170, v: -340, r: 11 }, array: { u: 170, v: -379 }, furnace: 6.5 },
    // 黑風礦場：洞前場地、洞口、礦洞
    mine: { fore: [314, 362, -233, -205], h: 43, mouth: { u: 338, v: -238, w: 10, H: 8.5, deckV: -237 }, hole: [332, 344, -240, -236] },
    // 鏡月湖：東岸 → 堤 → 水榭小島 → 鐘乳洞口
    lake: { shore: [177, 214], isle: { u: 143, v: 214, r: 12.5, h: .45 }, way: { w: 2.3, h: .42, p: [[178, 214], [166, 216.5], [154, 214]] }, cave: { u: 137, v: 214 } },
    // 萬年靈森：獵徑 → 樹前石坪 → 老樹
    forest: { yard: { u: 432, v: 297, r: 13, h: 31 }, tree: { u: 432, v: 316, r: 6.5, h: 31 }, way: { w: 1.9, p: [[424, 262, 9], [410, 268, 11.5], [402, 277, 16.5], [408, 286, 21.5], [420, 288.5, 26.5], [427, 291, 31]] } }
  };
  // 礦洞：A 大採場、B 晶洞、C 玉門殿、D 地裂，環狀相通；三處支洞
  const hall = (u, v, r, h, H, w, sx, sz) => ({ x: OX - u, z: OZ + v, r, h: h + OY, H, w, sx, sz }), way = (w, H, p, w1) => ({ w, H, w1, p: p.map(q => [OX - q[0], OZ + q[1], q[2] + OY]) });
  L.mine.halls = { A: [338, -264, 14, 43], B: [370, -281, 11, 40], C: [340, -313, 15, 36], D: [305, -288, 12, 41], E: [394, -291, 6.5, 40], F: [283, -270, 6, 42], G: [377, -306, 5.5, 38.4] };
  L.mine.gate = { u: 340, v: -326.6, h: 36 };                                                       // 玉髓窟石門
  L.mine.crack = { u0: 295, u1: 319, v: -289, w: 2.8, d: 5.6, ramp: 14, bridge: 309.5 };               // 地裂：西端（u 小）是走得上來的斜坡
  const CK = L.mine.crack, crack = (x, z, h) => { const u = OX - x, v = z - OZ, k = 1 - sst(CK.w - .9, CK.w + .9, Math.abs(v - CK.v + Math.sin(u * .7) * .5)); if (k <= 0 || u < CK.u0 || u > CK.u1) return h; return h - k * CK.d * sst(CK.u0, CK.u0 + CK.ramp, u) * (1 - sst(CK.u1 - 3, CK.u1 - 1, u)); };
  const mine = L.mine.cave = cave({
    rough: 1.15, floor: crack,
    halls: [hall(338, -264, 14, 43, 13.5, 6), hall(370, -281, 11, 40, 10, 4.5), hall(340, -313, 15, 36, 16, 8.5), hall(305, -288, 12, 41, 11, 5), hall(394, -291, 6.5, 40, 6.5, 3), hall(283, -270, 6, 42, 6.2, 3), hall(377, -306, 5.5, 38.4, 6, 3)],
    ways: [way(5.4, 8.6, [[338, -230, 43], [338, -254, 43]], 5), way(3.9, 6.8, [[346, -268, 43], [357, -274, 41.4], [366, -279, 40]], 3.8), way(3.9, 6.8, [[371, -288, 40], [365, -300, 38], [352, -309, 36]], 3.8),
      way(3.9, 6.8, [[330, -269, 43], [318, -278, 42], [309, -284, 41]], 3.8), way(3.9, 6.8, [[306, -296, 41], [314, -307, 38.4], [330, -312, 36]], 3.8), way(2.9, 5.2, [[378, -283, 40], [394, -291, 40]], 3), way(2.8, 5, [[298, -281, 41], [283, -270, 42]], 3), way(2.7, 5, [[370, -297, 38.8], [377, -306, 38.4]], 2.8)]
  });
  L.mine.box = { u0: OX - mine.x1 - 4, u1: OX - mine.x0 + 4, v0: mine.z0 - OZ - 4, v1: -237 };    // 洞頂山體的範圍

  // ================= 高度 =================
  const D = L.dan, F = L.forest, K_ = L.lake;
  const danD = (u, v) => { const a = hyp(u - D.u, v - D.v) - D.flat, b = hyp(u - D.fore.u, v - D.fore.v) - D.fore.r, h = Math.max(6 - Math.abs(a - b), 0) / 6; return Math.min(a, b) - h * h * 1.5; };
  const danH = (u, v, h0) => { const d = danD(u, v); if (d <= 0) return hyp(u - D.u, v - D.v) < 4.2 ? D.h - 5 : D.h;           /* 大爐底下的火井，爐臺蓋住 */ const f = D.fall * (.6 + .8 * fb(u * .07, v * .07)); return d >= f ? h0 : lerp(D.h, h0, sst(0, f, d + (fb(u * .2, v * .2) - .5) * 3 * sst(0, 3, d))); };
  const M = L.mine, FR = M.fore;
  const foreD = (u, v) => { const dx = Math.max(FR[0] - u, u - FR[1]), dz = Math.max(FR[2] - v, v - FR[3]); return Math.max(dx, dz) + (fb(u * .17, v * .17) - .5) * 3 * (dx > dz ? 1 : 0); };
  // 洞前：平場地；兩側與後方是採過的岩壁，南面接回礦坑原來的地面
  function mineSurf(u, v, h0) {
    let h = h0; const d = foreD(u, v);
    if (v > FR[3]) { const k = 1 - sst(0, 16, v - FR[3]), s = 1 - sst(0, 6, Math.max(FR[0] - u, u - FR[1], 0)); h = lerp(h, Math.min(h0, M.h), k * s); if (h0 > M.h) h = lerp(h0, h, s); }
    else if (d <= 0) h = M.h; else if (v > FR[2] - 1) h = lerp(M.h, h0, sst(0, 6, d));
    if (v < FR[2] && v > -238.5 && Math.abs(u - 338) < 7.5) return M.h;
    // 洞口上方的崖面：抬到洞頂之上
    const e = FR[2] - v; if (e > 1) { const s = 1 - sst(4, 16, Math.max(FR[0] - u, u - FR[1], 0) + 4), q = M.h + 17 * sst(3.2, 6.8, e) + 9 * sst(6, 22, e) + (fb(u * .15, v * .15) - .5) * 3; if (e < 60) h = Math.max(h, lerp(h, q, s * (1 - sst(24, 60, e)))); }
    return h;
  }
  const segD = (p, u, v) => { let bd = 1e9, bh = 0; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((u - a[0]) * dx + (v - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), d = hyp(u - a[0] - dx * t, v - a[1] - dz * t); if (d < bd) { bd = d; bh = a[2] == null ? 0 : lerp(a[2], b[2], t); } } return [bd, bh]; };
  const lakeH = (u, v, h0) => { const I = K_.isle, d = hyp(u - I.u, v - I.v) - I.r + (fb(u * .3, v * .3) - .5) * 1.6, w = segD(K_.way.p, u, v)[0] - K_.way.w; let h = h0; if (d < 4) h = Math.max(h, lerp(I.h, h0, sst(0, 4, d))); if (w < 3) h = Math.max(h, lerp(K_.way.h, h0, sst(0, 3, w))); if (u > 176 && w < 2) h = lerp(h, h0, sst(176, 180, u)); return h; };
  const forH = (u, v, h0) => {
    const Y = F.yard, T = F.tree, a = hyp(u - Y.u, v - Y.v) - Y.r, b = hyp(u - T.u, v - T.v) - T.r - 5, d = Math.min(a, b) + (fb(u * .2, v * .2) - .5) * 2.4, up = h0 > Y.h, f = up ? 9 : 13; let h = d <= 0 ? Y.h : d < f ? lerp(Y.h, h0, sst(0, f, d)) : h0;
    const s = segD(F.way.p, u, v), e = s[0] - F.way.w; if (e < 5) h = lerp(s[1], h, sst(0, 5, e)); return h; };
  const SITES = [
    { id: 'qz_danxia', key: 'dan', r: [88, 252, -478, -306], h: danH, clear: (u, v) => danD(u, v) < 9, mask: (u, v) => 1 - sst(D.fall * .7, D.fall * 1.25, danD(u, v)),
      col: (u, v, h, sl, n) => mix3(mix3([.47, .31, .24], [.56, .40, .30], n), [.52 + .06 * Math.sin(h * 2.3), .27, .20], sst(.35, .7, sl)), g: (u, v) => danD(u, v) < -5 ? .05 : .45, w: (u, v, n) => danD(u, v) < 2 ? .92 : .45 + .4 * n },
    { id: 'qz_mine', key: 'mine', r: [M.box.u0 - 6, M.box.u1 + 6, M.box.v0 - 6, -184], h: mineSurf, clear: (u, v) => foreD(u, v) < 3 || v > -262 && v < FR[2] && Math.abs(u - 338) < 26, mask: (u, v) => Math.max(1 - sst(0, 9, foreD(u, v)), (1 - sst(20, 34, Math.abs(u - 338))) * sst(-268, -256, v) * (1 - sst(-232, -226, v))),
      col: (u, v, h, sl, n) => mix3(mix3([.40, .36, .32], [.50, .45, .39], n), [.42, .395, .37], sst(.35, .8, sl)), g: () => .04, w: (u, v, n) => .72 + .25 * n },
    { id: 'qz_lake', key: 'lake', r: [122, 186, 196, 233], h: lakeH, clear: (u, v) => hyp(u - K_.isle.u, v - K_.isle.v) < 15 || segD(K_.way.p, u, v)[0] < 4 || u > 176 && u < 206 && Math.abs(v - 214) < 8, mask: (u, v) => Math.max(1 - sst(9, 14, hyp(u - K_.isle.u, v - K_.isle.v)), 1 - sst(1.6, 3.2, segD(K_.way.p, u, v)[0])),
      col: (u, v, h, sl, n) => mix3([.36, .37, .34], [.45, .45, .41], n), g: () => .12, w: (u, v, n) => .6 + .3 * n },
    { id: 'qz_forest', key: 'forest', r: [384, 462, 252, 340], h: forH, clear: (u, v, hq) => hyp(u - F.tree.u, v - F.tree.v) < 46 && hyp(hq(u + 1, v) - hq(u - 1, v), hq(u, v + 1) - hq(u, v - 1)) > 1.5 || hyp(u - F.yard.u, v - F.yard.v) < F.yard.r + 2 || hyp(u - F.tree.u, v - F.tree.v) < F.tree.r + 9 || segD(F.way.p, u, v)[0] < 4, mask: (u, v) => Math.max(1 - sst(F.yard.r - 1, F.yard.r + 6, hyp(u - F.yard.u, v - F.yard.v)), 1 - sst(9, 17, hyp(u - F.tree.u, v - F.tree.v)), 1 - sst(1.6, 4, segD(F.way.p, u, v)[0])),
      col: (u, v, h, sl, n) => mix3([.29, .27, .18], [.33, .36, .19], n), g: (u, v) => segD(F.way.p, u, v)[0] < 2 || hyp(u - F.yard.u, v - F.yard.v) < 8 ? .12 : .6, w: (u, v, n) => .5 + .4 * n }
  ];
  const HOLE = new Set();                                                                          // 畫面上挖空的 2 m 方格（洞口），鍵 = j * GN + i
  function shape(G, s) {
    const { Hq, GN, LH, QTREES, QROCKS, OCC, occKey, hq } = G, [u0, u1, v0, v1] = s.r, old = new Map(), inR = t => t.x > u0 && t.x < u1 && t.z > v0 && t.z < v1;
    for (const a of [QTREES, QROCKS]) for (const t of a) if (inR(t)) old.set(t, hq(t.x, t.z));
    const i0 = Math.ceil((u0 + LH) / 2), i1 = Math.floor((u1 + LH) / 2), j0 = Math.ceil((v0 + LH) / 2), j1 = Math.floor((v1 + LH) / 2);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const u = -LH + i * 2, v = -LH + j * 2, k = j * GN + i; Hq[k] = s.h(u, v, Hq[k]); if (s.mask(u, v) > .25 && s.key !== 'mine') OCC.delete(occKey(u, v)); }
    for (const a of [QTREES, QROCKS]) for (let i = a.length - 1; i >= 0; i--) { const t = a[i], h = old.get(t); if (h === undefined) continue; if (s.clear(t.x, t.z, hq)) { a.splice(i, 1); continue; } t.y += hq(t.x, t.z) - h; }
    if (s.key !== 'mine') return;
    if (G.drop) G.drop((u, v) => v < -200 && v > -262 && u > 311 && u < 365);                      // 舊的窄礦坑、洞前的石堆與絞車
    // 洞：先把山形另存，再把高度表降到洞底。洞壁外兩格也壓低，雙線性內插才不會在牆腳翹起來
    G.hole = HOLE; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const u = -LH + i * 2, v = -LH + j * 2; if (v > M.mouth.deckV) continue; const o = mine.at(OX - u, OZ + v), k = j * GN + i; if (o.d < 3.2) { G.deck.set(k, Hq[k]); Hq[k] = o.h - OY; } }
    for (let i = QTREES.length - 1; i >= 0; i--) { const t = QTREES[i]; if (t.z < M.mouth.deckV && t.z > v0 && t.x > u0 && t.x < u1 && mine.at(OX - t.x, OZ + t.z).d < 1.5) QTREES.splice(i, 1); }   // 樹根照高度表往下長，會垂進洞裡
    const H = M.hole; for (let j = (H[2] + LH) / 2; j < (H[3] + LH) / 2; j++) for (let i = (H[0] + LH) / 2; i < (H[1] + LH) / 2; i++) HOLE.add(j * GN + i);
    for (let u = 312; u <= 364; u += 1.5) for (let v = -262; v <= -228; v += 1.5) OCC.add(occKey(u, v));   // 崖皮（31-cliff）不長在洞口上
    for (let u = M.box.u0; u <= M.box.u1; u += 1.5) for (let v = M.box.v0; v <= -237; v += 1.5) if (mine.at(OX - u, OZ + v).d < 2) OCC.add(occKey(u, v));
  }
  const GO = { g: 0, w: 0, r: 0, gr: 0, b: 0 };
  for (const s of SITES) {
    const col = (u, v, h, ny, c) => { const m = s.mask(u, v); return m <= 0 ? c : mix3(c, s.col(u, v, h, Math.sqrt(1 / (ny * ny) - 1), fb(u * .23, v * .23)), m * .9); };
    const grid = (u, v, sl, g, w, r, gr, b) => { const m = s.mask(u, v); GO.g = g; GO.w = w; GO.r = r; GO.gr = gr; GO.b = b; if (m <= 0) return GO; const n = fb(u * .23, v * .23), c = s.col(u, v, 0, sl, n), t = s.w(u, v, n); GO.g = lerp(g, g * s.g(u, v), m); GO.w = lerp(w, t, m); GO.r = lerp(r, c[0], m); GO.gr = lerp(gr, c[1], m); GO.b = lerp(b, c[2], m); return GO; };
    s.late = { id: s.id, x0: s.r[0], x1: s.r[1], z0: s.r[2], z1: s.r[3], shape: G => shape(G, s), col, grid };
    (XX.qmLate = XX.qmLate || []).push(s.late);
  }
  // 抵達點：圓樓中庭的傳送陣；礦場、湖、森林沿用原處
  { const [x, z] = W(D.array.u, D.array.v); SITES[0].late.spot = { r: 80, arrive: { x, z }, avoid: (px, pz) => danD(OX - px, pz - OZ) < 6 }; }
  SITES[1].late.spot = { avoid: (x, z) => { const u = OX - x, v = z - OZ; return v < -240 && u > M.box.u0 && u < M.box.u1; } };
  SITES[3].late.spot = { avoid: (x, z) => hyp(OX - x - F.tree.u, z - OZ - F.tree.v) < F.tree.r + 6 };
  XX.rsite = { L, cave, hole: HOLE, W, noise: fb, vn, danD, foreD, lakeWay: (u, v) => segD(K_.way.p, u, v)[0], forestWay: (u, v) => segD(F.way.p, u, v), O: { x: OX, y: OY, z: OZ } };
})();
