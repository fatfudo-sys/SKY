// 98-mz-ground.js — 幽冥血魔殿・青州分壇城寨的地形：壇心、牆基、上殿臺、灶院谷、校場、弟子寮、獸欄坪、鎖橋臺、第二條路，四周山坡削成黑崖。
//   · 只有資料與純函數；99-qingming.js 在場景與道路都建好之後呼叫 XX.qmLate 裡的 shape()，平原其餘部分的亂數次序不變。不可改用 addPad（會移動全平原的物件）。
//   · 座標有兩套：平原 (u, v, h)（世界 x = 1200 − u、z = 300 + v、y = h − 175），與城寨軸 (d, s)：d = 由壇心往大殿，s = 往右手邊（東）。
//   · 版面在 XX.mz.L，99-rz-mz-*.js 全部由這裡取數字，不要另抄。說明見 docs/modules/demon.md
(() => {
  'use strict';
  const XX = window.XX; if (!XX) return;
  const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const h2 = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + 4409; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
  const fb = (x, z) => vn(x, z) * .6 + vn(x * 2.3 + 5, z * 2.3 + 9) * .4, mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const OX = 1200, OZ = 300, OY = -175, A = [430, -440], NX = .658, NZ = -.753;
  const D = (u, v) => (u - A[0]) * NX + (v - A[1]) * NZ, SS = (u, v) => -(u - A[0]) * NZ + (v - A[1]) * NX, uv = (d, s) => [A[0] + d * NX - s * NZ, A[1] + d * NZ + s * NX];

  const L = {
    rect: { u0: 296, u1: 512, v0: -512, v1: -341 },
    altar: { d: 0, s: 0, r: 27, h: 80 },                                   // 圓場 r 24 是對決圈；柱立在 r 25.2
    pillar: { r: 25.2, h: 12 },
    // 黑城牆：三階，每階一段登天階。f = [牆腳 d, 牆頂 d]；run = 石階所在的 d 帶；h0→h1
    wall: { s0: -26, s1: 30, h0: 80, h1: 104, tiers: [{ f: [30, 31], run: [26, 30], h0: 80, h1: 88 }, { f: [35.2, 36.2], run: [31.2, 35.2], h0: 88, h1: 96 }, { f: [40.4, 41.4], run: [36.4, 40.4], h0: 96, h1: 104 }] },
    stair: { s0: -8.5, s1: 8.5, land: 5, w: 4 },                           // 石階兩端的 s；轉角平台 5 公尺
    top: { d0: 41.4, d1: 84, s0: -23, s1: 30, h: 104 },                    // 上殿臺（西北角到地圖邊 v = −510 為止）
    keep: { d: 64, s: 2, h: 104, w: 34, dp: 22 },                          // 幽冥殿中心；w 沿 s、dp 沿 d
    kitchen: { d: 50, s: -31, r: 6.6, h: 84 }, door: { d: 50, s: -23.4, h: 84 },   // 灶院與通往地底的鐵門（開在上殿臺西側的牆腳）
    pen: { u: 482, v: -418, r: 11.5, h: 90 }, link: { d: 48, s: 41, r: 6.6, h: 97 },
    yard: { u: 372, v: -452, r: 20, h: 80 }, dorm: { u0: 330, u1: 358, v0: -478, v1: -430, h: 80.6 },
    // 塔：[名, u, v, 腳 h, 頂 h, 寬]
    towers: { west: { d: 35, s: -30, h: 80, top: 122, w: 8 }, east: { d: 38, s: 33.5, h: 80, top: 126, w: 8.5 }, blood: { u: 391, v: -366, h: 99, top: 130, w: 7 }, bell: { u: 375, v: -503, h: 103, top: 131, w: 7.5 }, ridge: { u: 497, v: -434, h: 119, top: 143, w: 6.5 }, gate: { u: 472, v: -330, h: 106, top: 132, w: 7 }, beacon: { u: 500, v: -314, h: 136, top: 156, w: 7 },
      spur: { d: 1, s: 72, h: 119.5, top: 136, w: 6.4 }, crow: { d: 31.5, s: 70, h: 131.5, top: 151, w: 6.4 } },   // 東崖兩座：左手邊的大岩壁原本是空的
    paths: {                                                               // 第二條路：[d, s, h]，w 半寬
      way2: { w: 2.3, p: [[3, 23, 80], [10, 34, 84], [15, 44, 89.6], [18, 48, 90]] },
      way3: { w: 2.2, p: [[25, 50, 90], [32, 48.5, 92.4], [40, 45, 95.6], [45, 42.5, 97]] },
      way4: { w: 2.2, p: [[50.5, 41.5, 97], [56.5, 37.5, 99], [61.5, 34, 101.4], [58.5, 30.8, 102.8], [55.5, 27.5, 104]] },   // 人走得到的界線是 u 500，步道不可超過 u 497
      cook: { w: 2.2, p: [[16, -23, 80], [27, -36.6, 82], [38, -36.6, 84], [48, -33, 84]] },
      yardw: { w: 3, p: [[-14, -21, 80], [-24, -36, 80]] }
    },
    falls: [{ d: 30, s: -49, r: 4.4, h: 84, top: 116, back: 6 }, { d: 27.5, s: 38, r: 3.6, h: 81, top: 114, back: 5 }],   // 暗紅瀑：潭心、潭半徑、潭面，瀑頂高，岩壁在潭後 back 公尺
    mask: { u: 448, v: -446, r0: 88, r1: 150 }                             // 黑礫、灰草（著色器 xwMoz 用同一組數字）
  };
  { const q = L.kitchen, p = uv(q.d, q.s); q.u = p[0]; q.v = p[1]; } for (const k of ['pen', 'yard']) { const q = L[k]; q.d = D(q.u, q.v); q.s = SS(q.u, q.v); } { const q = L.link, p = uv(q.d, q.s); q.u = p[0]; q.v = p[1]; }
  for (const k in L.towers) { const q = L.towers[k]; if (q.u == null) { const p = uv(q.d, q.s); q.u = p[0]; q.v = p[1]; } else { q.d = D(q.u, q.v); q.s = SS(q.u, q.v); } }

  const PO = [0, 0]; function along(p, d, s) { let bd = 1e9, bh = 0; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((d - a[0]) * dx + (s - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), e = hyp(d - a[0] - dx * t, s - a[1] - dz * t); if (e < bd) { bd = e; bh = lerp(a[2], b[2], t); } } PO[0] = bd; PO[1] = bh; return PO; }
  const boxD = (x, y, x0, x1, y0, y1) => Math.max(x0 - x, x - x1, y0 - y, y - y1), inTop = (d, s, m) => boxD(d, s, L.top.d0 + 1.6, L.top.d1, L.top.s0 + 1.2, L.top.s1) < m, wallBox = (d, s, m) => d > 25 - m && d < (s < -22 ? 41 : 45) &&   /* 西端 d 41 以後是灶院的地 */ s > L.wall.s0 - 1 - m && s < L.wall.s1 + m;
  const pads = [Object.assign({ f: 5 }, L.pen), Object.assign({ f: 4 }, L.link), Object.assign({ f: 8, soft: 1 }, L.yard), Object.assign({ f: 5, soft: 1 }, L.kitchen)];
  for (const q of L.falls) { const p = uv(q.d, q.s); q.u = p[0]; q.v = p[1]; pads.push({ u: q.u, v: q.v, r: q.r + 2.2, h: q.h - .35, f: 4, bowl: q.r }); }   // bowl：潭底由中間緩緩升到岸上，水邊才是一條順的線
  { const q = L.towers.west; pads.push({ u: q.u, v: q.v, r: 5.6, h: 80, f: 4 }); }
  for (const k of ['blood', 'bell', 'ridge', 'spur', 'crow']) { const q = L.towers[k]; pads.push({ u: q.u, v: q.v, r: q.w * .72, h: q.h, f: 4 }); }

  function height(u, v, h0) {
    const m = sst(0, 12, L.rect.v1 - v) * sst(0, 12, u - L.rect.u0); if (m <= 0) return h0;
    const d = D(u, v), s = SS(u, v), n1 = fb(u * .06 + 3, v * .06) - .5, n2 = fb(u * .23, v * .23 + 7) - .5; let h = h0;
    // 山：東肩與殿後抬高、把谷口的地圖邊擋起來；西面留低谷，紅月由那裡升起
    h += 13 * (1 - sst(6, 26, hyp(d - 34, (s - 58) * .9))) + 9 * (1 - sst(4, 20, hyp(d - 92, s - 12))) + 10 * (1 - sst(4, 17, hyp(d + 6, s - 62)));
    h = Math.max(h, 91 + 7 * n1 - 20 * sst(-498, -484, v) );
    // 黑崖：每階 11 公尺，階面窄、階緣參差
    if (h > 84) { const S = 11, q = (h + n1 * 9 + n2 * 2.6) / S, qi = Math.floor(q), f = q - qi, st = S * (qi + f * .22 + .78 * sst(.60, .86, f)) - n1 * 3.2; h = lerp(h, st, .88 * sst(84, 88, h)); }
    const w = n2 * 3.4, cut = (e, f, hh, soft) => { e += e > 0 ? w * sst(0, 2.5, e) : 0; if (e < f) h = e <= 0 ? hh : lerp(hh, h, soft ? sst(0, f, e) : Math.pow(clamp(e / f, 0, 1), .7)); };
    cut(boxD(u, v, L.dorm.u0, L.dorm.u1, L.dorm.v0, L.dorm.v1), 6, L.dorm.h, 1);
    for (const p of pads) { const e = hyp(u - p.u, v - p.v); cut(e - p.r, p.f, p.bowl ? p.h + .55 * sst(p.bowl - 1.2, p.bowl + 1.4, e) : p.h, p.soft); }
    // 壇心與牆基（牆身自己蓋住後面的土坎）
    cut(hyp(d, s) - L.altar.r, 7, 80, 1); if (wallBox(d, s, 0)) h = 80;
    if (inTop(d, s, 0)) h = L.top.h; else { const e = boxD(d, s, L.top.d0 + 1.6, L.top.d1, L.top.s0 + 1.2, L.top.s1); if (e < 3.5 && (s > L.top.s1 - 1 || d > L.top.d1 - 1) && h > L.top.h - 40) h = lerp(L.top.h, h, sst(0, 3.5, e)); }
    for (const k in L.paths) { const P = L.paths[k], o = along(P.p, d, s), e = o[0] - P.w - .7; if (e < 3) { if (inTop(d, s, -1.5) || hyp(d, s) < L.altar.r - 1) continue; h = lerp(o[1], h, sst(0, 3, e)); } }
    return lerp(h0, h, m);
  }
  const pathD = (d, s) => { let e = 1e9; for (const k in L.paths) e = Math.min(e, along(L.paths[k].p, d, s)[0] - L.paths[k].w); return e; };
  // 離平台、步道、建築多遠才算空地（擺岩石、枯樹用）
  const clear = (u, v, m) => { const d = D(u, v), s = SS(u, v); if (hyp(d, s) < L.altar.r + m || wallBox(d, s, m + 3) || inTop(d, s, m) || pathD(d, s) < m) return false; if (boxD(u, v, L.dorm.u0, L.dorm.u1, L.dorm.v0, L.dorm.v1) < m) return false; for (const p of pads) if (hyp(u - p.u, v - p.v) < p.r + m) return false; return true; };
  const mask = (u, v) => 1 - sst(L.mask.r0, L.mask.r1, hyp(u - L.mask.u, v - L.mask.v)), inR = (u, v) => u > L.rect.u0 && u < L.rect.u1 && v > L.rect.v0 && v < L.rect.v1;
  // 岩壁上的草：城寨裡一律拿掉（每株 7 個數，前三個是位置）
  const thin = c => { if (c.mzT || !c.pl) return; c.mzT = 1; const a = c.pl, o = []; for (let i = 0; i < a.length; i += 7) if (mask(OX - a[i], a[i + 2] - OZ) < .5) for (let k = 0; k < 7; k++) o.push(a[i + k]); if (o.length < a.length) c.pl = new Float32Array(o); };
  const dead = [];                                                         // 枯樹 { u, v, h, s, seed }，由 99-rz-mz-0-kit.js 種下
  function shape(G) {
    const { Hq, GN, LH, QTREES, QROCKS, hq } = G, R = L.rect, old = new Map(); for (const a of [QTREES, QROCKS]) for (const t of a) if (inR(t.x, t.z)) old.set(t, hq(t.x, t.z));
    const i0 = Math.ceil((R.u0 + LH) / 2), i1 = Math.min(GN - 1, Math.floor((R.u1 + LH) / 2)), j0 = Math.max(0, Math.ceil((R.v0 + LH) / 2)), j1 = Math.floor((R.v1 + LH) / 2);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const u = -LH + i * 2, v = -LH + j * 2, k = j * GN + i; Hq[k] = height(u, v, Hq[k]); }
    // 兩座潭的外圍：挖出來的邊會留下尖角，尖角的陡面貼圖會拉花。把凸的、凹的抹順（潭、步道、牆、塔腳不動）
    const near = []; for (let j = j0 + 1; j < j1; j++) for (let i = i0 + 1; i < i1; i++) { const u = -LH + i * 2, v = -LH + j * 2, d = D(u, v), s = SS(u, v); let w = 0; for (const q of L.falls) { const e = hyp(d - q.d, s - q.s); if (e > q.r + 2.6) w = Math.max(w, 1 - sst(15, 24, e)); else { w = 0; break; } } if (w > 0 && pathD(d, s) > 2 && !wallBox(d, s, 2.5) && !inTop(d, s, 2.5) && hyp(d, s) > L.altar.r + 2 && pads.every(p => p.bowl || hyp(u - p.u, v - p.v) > p.r + 5)) near.push([j * GN + i, w]); }
    for (let n = 0; n < 6; n++) { const H = near.map(([k]) => (Hq[k - 1] + Hq[k + 1] + Hq[k - GN] + Hq[k + GN]) / 4 - Hq[k]); near.forEach(([k, w], i) => { const e = H[i]; Hq[k] += w * .8 * Math.sign(e) * Math.max(0, Math.abs(e) - .16); }); }
    const slope = (x, z) => hyp(hq(x + 1.4, z) - hq(x - 1.4, z), hq(x, z + 1.4) - hq(x, z - 1.4)) / 2.8;
    for (let i = QTREES.length - 1; i >= 0; i--) { const t = QTREES[i], h = old.get(t); if (h === undefined) { continue; } const g = hq(t.x, t.z), ok = clear(t.x, t.z, 5) && slope(t.x, t.z) < .9 && t.type === 2 && h2(t.x * 3, t.z * 3) < .22 && hyp(t.x - 440, t.z + 450) > 50; if (!ok) { if (dead.length < 34 && h2(t.x * 5, t.z * 7) < .5 && clear(t.x, t.z, 3.4) && slope(t.x, t.z) < .8 && !dead.some(q => hyp(q.u - t.x, q.v - t.z) < 6)) dead.push({ u: t.x, v: t.z, h: g, s: .8 + .5 * h2(t.x, 9), seed: h2(t.z, t.x) }); QTREES.splice(i, 1); } else t.y += g - h; }
    for (let i = QROCKS.length - 1; i >= 0; i--) { const t = QROCKS[i], h = old.get(t); if (h === undefined) continue; if (!clear(t.x, t.z, t.r + 1.5) || slope(t.x, t.z) > 1) QROCKS.splice(i, 1); else t.y += hq(t.x, t.z) - h; }
    if (XX.debugDemon) XX.debugDemon.G = G;
  }
  // 地色：黑礫、濕黑岩、灰草；走慣的地方（校場、步道、灶院）略淺
  function tone(u, v, sl) {
    const d = D(u, v), s = SS(u, v), n = fb(u * .17, v * .17), n3 = fb(u * .6 + 4, v * .6), t = Math.max(1 - sst(-1, 1.5, pathD(d, s)), 1 - sst(-3, 3, hyp(u - L.yard.u, v - L.yard.v) - L.yard.r), 1 - sst(-1, 2, hyp(u - L.kitchen.u, v - L.kitchen.v) - L.kitchen.r), 1 - sst(-2, 2, boxD(u, v, L.dorm.u0, L.dorm.u1, L.dorm.v0, L.dorm.v1)));
    let c = mix3([.235, .225, .235], [.31, .295, .30], n); c = mix3(c, [.265, .26, .285], sst(.4, .9, sl)); return [mix3(c, [.37, .345, .335], t * (.55 + .4 * n3)), t, n, n3];
  }
  const col = (u, v, h, ny, c) => { const m = mask(u, v); if (m <= 0) return c; return mix3(c, tone(u, v, Math.sqrt(1 / (ny * ny) - 1))[0], m * .95); };
  const GO = { g: 0, w: 0, r: 0, gr: 0, b: 0 };
  function grid(u, v, sl, g, w, r, gr, b) {
    const m = mask(u, v); GO.g = g; GO.w = w; GO.r = r; GO.gr = gr; GO.b = b; if (m <= 0) return GO; const q = tone(u, v, sl), c = q[0], d = D(u, v), s = SS(u, v);
    const bare = Math.max(q[1], 1 - sst(-1, 3, hyp(d, s) - L.altar.r), wallBox(d, s, 2) || inTop(d, s, 2) ? 1 : 0);
    GO.g = lerp(g, (1 - sst(.4, .75, sl)) * sst(.50, .72, q[2]) * .42 * (1 - bare), m); GO.w = lerp(w, .72 + .25 * q[3], m); GO.r = lerp(r, c[0], m); GO.gr = lerp(gr, c[1], m); GO.b = lerp(b, c[2], m); return GO;
  }
  // 不可生怪的地方：牆身、塔、上殿臺的牆外側
  const spot = { avoid: (x, z) => { const u = OX - x, v = z - OZ, d = D(u, v), s = SS(u, v); if (wallBox(d, s, 1.5)) return true; for (const k in L.towers) { const q = L.towers[k]; if (hyp(u - q.u, v - q.v) < q.w * .8) return true; } return !!(XX.mz.foeWall && XX.mz.foeWall(x, z, hAt(x, z), .5)); } };
  const late = { id: 'qz_blood_altar', spot, x0: L.rect.u0, x1: L.rect.u1, z0: L.rect.v0, z1: L.rect.v1, shape, col, grid };
  XX.mz = { L, D, S: SS, uv, W: (d, s) => { const p = uv(d, s); return [OX - p[0], OZ + p[1]]; }, OX, OY, OZ, yaw: Math.atan2(NX, -NZ), height, mask, clear, thin, pathD, noise: fb, vn, h2, dead, late, sst, lerp, clamp };
  (XX.qmLate = XX.qmLate || []).push(late);
})();
