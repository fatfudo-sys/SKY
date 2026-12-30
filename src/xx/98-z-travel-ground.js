// 98-z-travel-ground.js — 青州各地的泊舟台與傳送陣：位置表 XX.qzTravel，以及把兩處地面整平、清掉樹石、鋪出小路。
//   · dock 飛舟泊位（12 × 34 公尺，yaw = 船頭方向，也是滑進來的方向）；array 傳送陣（台座半徑 6.4，yaw = 朝向來路）。原本的 r.arrive 是劇情的基準點，不動。
//   · 檔名要排在其他 98-*-ground.js 之後：qmLate 依登記的先後改高度，後寫的為準；自己的範圍壓到別人的，把對方的 col／grid 包起來。
//   · solid：地面是別的模組鋪的硬地，只給高度 y，不動地形。h 泊位整平後的高度（世界 y）。way 小路折線（世界 x, z）。
(() => {
  'use strict';
  const XX = window.XX; if (!XX) return;
  const hyp = Math.hypot, sin = Math.sin, cos = Math.cos, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const OX = 1200, OY = -175, OZ = 300, PAD = 2.9, T = XX.qzTravel = {
    qz_city:         { way: [[1392, 502], [1413, 502], [1400, 502], [1400, 484]], dock: { x: 1374, z: 502, yaw: PI / 2 }, array: { x: 1420, z: 502, yaw: -PI / 2 } },
    qz_forest:       { way: [[955, 419], [924, 441], [913, 437]], dock: { x: 960, z: 415, yaw: 3.491 }, array: { x: 924, z: 441, yaw: 3.6 } },
    qz_mine:         { way: [[912, 178], [928, 173]], dock: { x: 898, z: 184, yaw: -PI / 2 }, array: { x: 870, z: 86, yaw: 0 } },
    qz_lake:         { way: [[1046, 421], [1061, 442], [1072, 440]], dock: { x: 1041, z: 416, yaw: 2.75 }, array: { x: 1061, z: 442, yaw: PI } },
    qz_grotto_bixia: { way: [[1034, 202], [1054, 216], [1050, 235], [1047, 241]], dock: { x: 1059, z: 219, yaw: 5.76 }, array: { x: 1030, z: 199, yaw: 0 } },
    qz_bone_cave:    { way: [[758, 200], [755, 192]], dock: { x: 758, z: 217, yaw: PI }, array: { x: 755, z: 186, yaw: 0 } },
    qz_danxia:       { way: [[1014, -40], [1030, -46], [1030, -52]], dock: { x: 1010, z: -36, yaw: 3.927, h: -89.5 }, array: { x: 1030, z: -79, yaw: 0, y: -92, solid: 1, k: .86 } },
    qz_ziyun:        { way: [[1274, -127], [1262, -127], [1247, -112]], dock: { x: 1280, z: -130, yaw: 3.403, h: -99.33 }, array: { x: 1240, z: -109, yaw: 0 } },
    qz_grotto_sword: { dock: { x: 1513, z: -58, yaw: 4.189, h: -97.8 }, array: { x: 1530, z: -70, yaw: 0 } },
    qz_blood_altar:  { dock: { x: 803, z: -158, yaw: 3.927, h: -95, safe: 13 }, array: { x: 774, z: -125, yaw: PI, y: -95, solid: 1 } },
    qz_beast_valley: { way: [[1632, 635], [1620, 634], [1607, 625]], dock: { x: 1638, z: 638, yaw: 2.88, h: -130.18 }, array: { x: 1600, z: 622, yaw: PI } },
    qz_talisman_peak: { way: [[1392, 680], [1370, 697], [1370, 707]], dock: { x: 1397, z: 674, yaw: .45, h: -96 }, array: { x: 1370, z: 713, yaw: PI } },
    qz_qinglan:      { way: [[1092, 682], [1070, 699], [1070, 709]], dock: { x: 1097, z: 674, yaw: 0, h: -107.2 }, array: { x: 1070, z: 715, yaw: PI } },
    qz_east_sea:     { way: [[1638, 198], [1642, 177]], dock: { x: 1638, z: 216, yaw: 0 }, array: { x: 1643, z: 170, yaw: PI } },
    qz_arena_island: { way: [[1453, 489], [1475, 482]], dock: { x: 1447, z: 492, yaw: 2.75 }, array: { x: 1482, z: 480, yaw: 1.989, y: -171.8, solid: 1 } },
    qz_ziyun_foot:   { dock: { x: 1424, z: -83, yaw: PI / 2, h: -100 }, array: { x: 1396, z: -80.5, yaw: PI } },
    qz_market:       { way: [[760, 327], [772, 334], [784, 336]], dock: { x: 760, z: 309, yaw: 0 }, array: { x: 814, z: 440.5, yaw: PI, y: -173, solid: 1, k: .86 } }
  };
  const HW = 6.4, HL = 17.4, AR = 6.7;
  // 到泊位矩形、到陣的圓的距離（負 = 在裡面）
  const rectD = (p, u, v) => { const s = sin(p.yaw), c = cos(p.yaw), a = u - p.u, b = v - p.v, x = Math.abs(a * c + b * s) - HW, z = Math.abs(-a * s + b * c) - HL; return hyp(Math.max(x, 0), Math.max(z, 0)) + Math.min(Math.max(x, z), 0); };
  const discD = (p, u, v) => hyp(u - p.u, v - p.v) - AR;
  const seg = (P, u, v) => { let d = 1e9; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], x = b[0] - a[0], z = b[1] - a[1], t = clamp(((u - a[0]) * x + (v - a[1]) * z) / (x * x + z * z || 1), 0, 1); d = Math.min(d, hyp(u - a[0] - x * t, v - a[1] - z * t)); } return d; };
  const Q = XX.qmLate = XX.qmLate || [], TONE = [.50, .47, .40];
  for (const id in T) for (const k of ['dock', 'array']) {
    const p = T[id][k]; p.id = id; p.kind = k; p.u = OX - p.x; p.v = p.z - OZ; if (p.solid) continue;
    const dock = k === 'dock', D = dock ? rectD : discD, way = (dock && T[id].way || []).map(q => [OX - q[0], q[1] - OZ]), fall = p.fall || (p.h ? 9 : 3.2), M = PAD + fall, ex = dock ? Math.abs(sin(p.yaw)) * HL + Math.abs(cos(p.yaw)) * HW : AR, ez = dock ? Math.abs(cos(p.yaw)) * HL + Math.abs(sin(p.yaw)) * HW : AR;
    const box = { x0: p.u - ex - M, x1: p.u + ex + M, z0: p.v - ez - M, z1: p.v + ez + M }; for (const q of way) { box.x0 = Math.min(box.x0, q[0] - 4); box.x1 = Math.max(box.x1, q[0] + 4); box.z0 = Math.min(box.z0, q[1] - 4); box.z1 = Math.max(box.z1, q[1] + 4); }
    const near = (u, v) => D(p, u, v), mask = (u, v) => 1 - sst(.3, 2.4, near(u, v)), GO = { g: 0, w: 0, r: 0, gr: 0, b: 0 };
    const col = (u, v, h, ny, c) => { const m = mask(u, v) * .85; return m <= 0 ? c : [lerp(c[0], TONE[0], m), lerp(c[1], TONE[1], m), lerp(c[2], TONE[2], m)]; };
    const grid = (u, v, sl, g, w, r, gr, b) => { const m = mask(u, v); GO.g = g * (1 - m); GO.w = lerp(w, .85, m); GO.r = lerp(r, TONE[0], m); GO.gr = lerp(gr, TONE[1], m); GO.b = lerp(b, TONE[2], m); return GO; };
    for (const L of Q) if (L.x0 < box.x1 && L.x1 > box.x0 && L.z0 < box.z1 && L.z1 > box.z0) { const c0 = L.col, g0 = L.grid; L.col = (u, v, h, ny, c) => col(u, v, h, ny, c0(u, v, h, ny, c)); L.grid = (u, v, sl, g, w, r, gr, b) => { const o = g0(u, v, sl, g, w, r, gr, b); return grid(u, v, sl, o.g, o.w, o.r, o.gr, o.b); }; }
    Q.push(Object.assign({ id: 'travel_' + k + '_' + id, col, grid, shape(G) {
      const { Hq, GN, LH, QTREES, QROCKS, OCC, occKey, hq, RD, deck } = G, i0 = Math.max(0, Math.ceil((box.x0 + LH) / 2)), i1 = Math.min(GN - 1, Math.floor((box.x1 + LH) / 2)), j0 = Math.max(0, Math.ceil((box.z0 + LH) / 2)), j1 = Math.min(GN - 1, Math.floor((box.z1 + LH) / 2));
      const each = f => { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(-LH + i * 2, -LH + j * 2, j * GN + i); }; let n = 0, a = 0, lo = 1e9, hi = -1e9;
      each((u, v, q) => { if (near(u, v) > 0) return; const h = Hq[q]; n++; a += h; lo = Math.min(lo, h); hi = Math.max(hi, h); }); const H = p.h != null ? p.h - OY : Math.max(a / Math.max(1, n), .6); p.y = H + OY; p.was = [+(lo + OY).toFixed(1), +(hi + OY).toFixed(1)];
      const old = new Map(); for (const A of [QTREES, QROCKS]) for (const t of A) if (t.x > box.x0 && t.x < box.x1 && t.z > box.z0 && t.z < box.z1) old.set(t, hq(t.x, t.z));
      each((u, v, q) => { if (!(deck && deck.has(q))) { const d = near(u, v) - PAD; if (d < fall) Hq[q] = lerp(H, Hq[q], sst(0, fall, d)); } if (way.length) { const d = seg(way, u, v) - 1.7; if (d < RD[q]) RD[q] = d; } });
      // 樹：泊位上不留，船滑進來的那條線上也不留高樹
      const lane = t => { if (!dock) return false; const s = sin(p.yaw), c = cos(p.yaw), A = t.x - p.u, B = t.z - p.v, f = A * s - B * c, r = Math.abs(A * c + B * s); return f > 0 && f < 46 && r < 7.5; };
      for (const A of [QTREES, QROCKS]) for (let i = A.length - 1; i >= 0; i--) { const t = A[i]; if (A === QTREES && lane(t)) { A.splice(i, 1); continue; } const h = old.get(t); if (h === undefined) continue; const m = A === QTREES ? (t.type === 0 ? 4.2 : 2.6) * t.s : t.r + .8; if (near(t.x, t.z) < Math.max(1.5, m) || way.length && seg(way, t.x, t.z) < 2.4) A.splice(i, 1); else t.y += hq(t.x, t.z) - h; }
      if (G.drop) G.drop((u, v, kind) => near(u, v) < ({ house: 7, farm: 7, yard: 7, log: 4 }[kind] || 2));
      for (let u = box.x0; u <= box.x1; u++) for (let v = box.z0; v <= box.z1; v++) if (near(u, v) < .5) OCC.add(occKey(u, v));
    } }, box));
  }
  /** 船停在泊位上的位置：船頭齊牌坊前三公尺，小船靠前。L 船長。回傳 { x, z, yaw, g 台面高 } */
  XX.qzTravelBerth = (id, L) => { const d = T[id] && T[id].dock; if (!d) return null; const f = 13.6 - (L || 10) / 2; return { x: d.x + sin(d.yaw) * f, z: d.z + cos(d.yaw) * f, yaw: d.yaw, g: d.y + .3 }; };
  /** 下船站的地方：左舷外的台面上 */
  XX.qzTravelStep = (id, L) => { const d = T[id] && T[id].dock; if (!d) return null; let f = 13.6 - (L || 10) / 2; if (Math.abs(f - 3.4) < 1.2) f = 1.6;      // 讓開繫舟樁
    const s = sin(d.yaw), c = cos(d.yaw), r = 5.1; return { x: d.x + s * f - c * r, z: d.z + c * f + s * r, y: d.y + .3, yaw: d.yaw }; };
})();
