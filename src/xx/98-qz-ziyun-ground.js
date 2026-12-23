// 98-qz-ziyun-ground.js — 紫雲外麓的地形：把青州南緣兩座宗門之間的一塊山坡，改成層層石台、谷底、朝聖石階、避雷亭台與焦石盆地。
//   · 只有資料與純函數；99-qingming.js 在場景與道路都建好之後呼叫 XX.qmLate 裡的 shape()，所以平原其餘部分的亂數次序完全不變。
//   · 座標全是平原的區域座標 (u, v)：世界 x = 1200 − u，z = 300 + v，y = h − 175。
//   · 版面（XX.ziyunFoot.L）同時給 99-qz-ziyunfoot.js 擺設物件，兩邊不會對不上。
//   shape(G)   改高度表、重放界內的樹與岩石、清掉界內的佔用格、把步道寫進道路柵格
//   col(...)   低畫質與遠景的地色；grid(...)  草量與塗色（medium 以上）
(() => {
  'use strict';
  const XX = window.XX; if (!XX) return;
  const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const h2 = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + 77; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
  const fb = (x, z) => vn(x, z) * .6 + vn(x * 2.3 + 5, z * 2.3 + 9) * .4;

  const L = {
    c: [-186, -425], r: 56, r0: 50, r1: 70,                                                    // 界內全改；r0..r1 漸漸接回原來的山勢
    gate: { u: -196, v: -384, r: 9, h: 74 },                                                   // 抵達的石台
    dell: [{ u: -189, v: -419, r: 12, h: 64 }, { u: -178, v: -426, r: 9, h: 64 }],              // 谷底
    tarn: { u: -177, v: -427.5, r: 6.4, y: 63.62, d: .6 },                                    // 谷底一潭淺水
    pav: { u: -214, v: -448, r: 8.5, h: 75 },                                                  // 避雷亭
    arena: { u: -166, v: -458, r: 20, pr: 23.6, h: 75 },                                       // 焦石盆地
    cry: { u: -147, v: -411, r: 7.5, h: 70 },                                                  // 紫晶台
    // 步道：[u, v, h] …，w = 半寬
    paths: [
      { id: 'down', w: 1.9, p: [[-197, -388, 74], [-206, -391, 73.4], [-213, -397, 71.6], [-215, -405, 69.2], [-210, -412, 66.6], [-201, -416, 64.4], [-196, -418, 64]] },
      { id: 'stair', w: 2.1, stair: 1, p: [[-196, -424, 64], [-198, -426.6, 64.4], [-207.5, -439, 74.2], [-209.5, -441.6, 75]] },
      { id: 'lip', w: 2.0, p: [[-208, -449, 75], [-200, -452, 75], [-190, -453, 75], [-184, -455, 75]] },
      { id: 'ore', w: 1.7, p: [[-181, -416, 64], [-174, -412.5, 65.2], [-164, -410, 67.6], [-154, -410.5, 70]] },
      { id: 'back', w: 1.7, p: [[-147, -417, 70], [-145, -424, 71.4], [-146.5, -432, 73.4], [-151, -439, 75], [-154, -443, 75]] }
    ]
  };
  // 距離與沿路高度
  const PO = [0, 0];                                                                            // [離中線距離, 高度]
  function onPath(P, u, v) {
    let bd = 1e9, bh = 0; const p = P.p;
    for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1]; let t = ((u - a[0]) * dx + (v - a[1]) * dz) / (dx * dx + dz * dz); t = clamp(t, 0, 1); const d = hyp(u - a[0] - dx * t, v - a[1] - dz * t); if (d < bd) { bd = d; bh = lerp(a[2], b[2], t); } }
    PO[0] = bd; PO[1] = bh; return PO;
  }
  const mask = (u, v) => { const n = (fb(u * .06, v * .06) - .5) * 9; return Math.max(1 - sst(L.r0, L.r1, hyp(u - L.c[0], v - L.c[1]) + n), 1 - sst(29, 42, hyp(u - L.arena.u, v - L.arena.v) + n * .5)); };
  const pads = [L.gate, L.pav, L.cry, L.dell[0], L.dell[1]].map((p, i) => ({ u: p.u, v: p.v, r: p.r, h: p.h, f: [7, 5, 5.5, 9, 7][i], k: i }));
  pads.push({ u: L.arena.u, v: L.arena.v, r: L.arena.pr, h: L.arena.h, f: 6, k: 9 });
  function height(u, v, h0) {
    const m = mask(u, v); if (m <= 0) return h0;
    // 山坡削成石台：每階約 5.4 m，階面微斜，階緣用雜訊推得參差
    const n = (fb(u * .055 + 3, v * .055) - .5) * 7 + (fb(u * .21, v * .21 + 4) - .5) * 2.2, S = 5.4, q = (h0 + n) / S, qi = Math.floor(q), f = q - qi;
    let h = lerp(h0, S * (qi + f * .16 + .84 * sst(.52, .86, f)) - n * .25, .9);
    for (const p of pads) {
      const wob = p.k === 9 ? 0 : (fb(u * .16 + p.k * 7, v * .16) - .5) * 3, d = hyp(u - p.u, v - p.v) - p.r + wob; const fl = p.f * (.55 + .9 * fb(u * .09 + 11, v * .09 + p.k)); if (d >= fl) continue;
      h = d <= 0 ? p.h : lerp(p.h, h, p.k === 9 ? Math.pow(d / fl, .8) : sst(0, fl, d));
    }
    for (const P of L.paths) { const o = onPath(P, u, v), e = o[0] - P.w - .9; if (e < 3.4) h = lerp(o[1], h, sst(0, 3.4, e)); }
    { const T = L.tarn, d = hyp((u - T.u) * .82, v - T.v) + (fb(u * .3, v * .3) - .5) * 2.2; if (d < T.r + 2) h = Math.min(h, lerp(T.y - T.d * .85, L.dell[0].h, sst(T.r * .35, T.r + 1.6, d))); }
    return lerp(h0, h, m);
  }
  const pathD = (u, v) => { let d = 1e9; for (const P of L.paths) d = Math.min(d, onPath(P, u, v)[0] - P.w); return d; };
  // 擺設用：離步道、平台多遠才算空地
  const clear = (u, v, m) => pathD(u, v) > m && hyp(u - L.gate.u, v - L.gate.v) > L.gate.r + m && hyp(u - L.pav.u, v - L.pav.v) > L.pav.r + m && hyp(u - L.arena.u, v - L.arena.v) > L.arena.pr + m && hyp(u - L.tarn.u, v - L.tarn.v) > L.tarn.r + 2 + m;
  function shape(G) {
    const { Hq, GN, LH, QTREES, QROCKS, OCC, occKey, hq, RD } = G, R = L.r1 + 8, old = new Map();
    const inR = (x, z) => hyp(x - L.c[0], z - L.c[1]) < R;
    for (const t of QTREES) if (inR(t.x, t.z)) old.set(t, hq(t.x, t.z)); for (const k of QROCKS) if (inR(k.x, k.z)) old.set(k, hq(k.x, k.z));
    const i0 = Math.max(0, Math.floor((L.c[0] - R + LH) / 2)), i1 = Math.min(GN - 1, Math.ceil((L.c[0] + R + LH) / 2)), j0 = Math.max(0, Math.floor((L.c[1] - R + LH) / 2)), j1 = Math.min(GN - 1, Math.ceil((L.c[1] + R + LH) / 2));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const u = -LH + i * 2, v = -LH + j * 2, k = j * GN + i; Hq[k] = height(u, v, Hq[k]); const m = mask(u, v); if (m > 0) { OCC.delete(occKey(u, v)); const d = pathD(u, v); if (d < RD[k]) RD[k] = d; } }
    const slope = (x, z) => hyp(hq(x + 1, z) - hq(x - 1, z), hq(x, z + 1) - hq(x, z - 1)) / 2;
    const edge = (x, z, y, r) => { for (let i = 0; i < 8; i++) if (y - hq(x + Math.sin(i * .785) * r, z + Math.cos(i * .785) * r) > r * .5) return true; return false; };      // half of it would hang over a cut edge
    const keep = (a, m, s) => { for (let i = a.length - 1; i >= 0; i--) { const t = a[i], h = old.get(t); if (h === undefined || mask(t.x, t.z) <= .02) continue; if (!clear(t.x, t.z, m) || slope(t.x, t.z) > s || (a === QROCKS && edge(t.x, t.z, t.y + hq(t.x, t.z) - h, t.r))) { a.splice(i, 1); continue; } t.y += hq(t.x, t.z) - h; if (a === QTREES) { const l = .12 + .14 * (t.seed * 7 % 1); t.lx = L.wind[0] * l; t.lz = L.wind[1] * l; t.s *= .82; } } };
    keep(QTREES, 2.4, 1.3); keep(QROCKS, 3, 1.6);
    // 散落的紫灰岩塊（小的可敲）；位置由雜湊決定，不動用場景的亂數
    for (let i = 0, n = 0; i < 260 && n < 30; i++) {
      const a = h2(i, 5) * 6.2832, d = Math.sqrt(h2(i, 6)) * 52, u = L.c[0] + Math.cos(a) * d, v = L.c[1] + Math.sin(a) * d, big = n % 4 === 0, r = big ? 1.9 + 1.3 * h2(i, 7) : .75 + .8 * h2(i, 7);
      if (!clear(u, v, r + .5) || slope(u, v) > .7 || QROCKS.some(k => hyp(k.x - u, k.z - v) < k.r + r + 1.5) || QTREES.some(t => hyp(t.x - u, t.z - v) < r + 1.4)) continue;
      n++; if (edge(u, v, hq(u, v) - r * .22, r)) continue;
      QROCKS.push({ x: u, z: v, y: hq(u, v) - r * .22, r, sy: r * (.6 + .3 * h2(i, 8)), seed: h2(i, 9), rot: h2(i, 10) * 6.283 });
    }
  }
  L.wind = [-.8, .6];                                                                           // 樹都倒向同一邊：山外來的風（世界座標方向）
  // 地色：紫灰岩、暗褐紫的矮叢、焦黑的盆地
  const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  function col(u, v, h, ny, c) {
    const m = mask(u, v); if (m <= 0) return c; const n = fb(u * .13, v * .13), n2 = fb(u * .45 + 9, v * .45), ad = hyp(u - L.arena.u, v - L.arena.v);
    let q = mix3([.33, .33, .27], [.40, .33, .40], sst(.35, .65, n)); q = mix3(q, [.43, .39, .47], sst(.18, .42, 1 - ny)); q = mix3(q, [.50, .46, .43], 1 - sst(-.4, 1.2, pathD(u, v)));
    if (ad < L.arena.pr + 2) q = mix3([.36, .345, .365], [.30, .285, .31], n2);
    return mix3(c, q, m * .92);
  }
  const GO = { g: 0, w: 0, r: 0, gr: 0, b: 0 };
  function grid(u, v, sl, g, w, r, gr, b) {
    const m = mask(u, v); GO.g = g; GO.w = w; GO.r = r; GO.gr = gr; GO.b = b; if (m <= 0) return GO;
    const n = fb(u * .12 + 2, v * .12), n2 = fb(u * .5, v * .5 + 3), ad = hyp(u - L.arena.u, v - L.arena.v), pd = pathD(u, v), td = hyp(u - L.tarn.u, v - L.tarn.v) - L.tarn.r;
    let G = (1 - sst(.40, .75, sl)) * (.25 + .75 * sst(.36, .62, n)) * sst(-.2, 1.6, pd) * .8, W = sst(.5, .75, n2) * .4;
    if (td < 1.5) { G *= sst(-.5, 1.5, td); W = Math.max(W, 1 - sst(-1, 1.6, td)); }
    const gd = hyp(u - L.gate.u, v - L.gate.v) - 5; G *= sst(-1, 3.5, gd);
    if (ad < L.arena.pr + 3) { const f = 1 - sst(L.arena.r - 1, L.arena.pr + 3, ad); G *= 1 - f; W = Math.max(W, f * .95); }
    GO.g = lerp(g, G, m); GO.w = lerp(w, W, m); GO.r = lerp(r, .39 + n2 * .04, m); GO.gr = lerp(gr, .365 + n2 * .03, m); GO.b = lerp(b, .385 + n2 * .05, m); return GO;
  }
  // 世界座標：抵達點、王者的圓場、不生妖怪的地方（圓場留給王者；其餘障礙由 99-qz-ziyunfoot.js 補上）
  const spot = { arrive: { x: 1200 - L.gate.u, z: 300 + L.gate.v }, arena: { x: 1200 - L.arena.u, z: 300 + L.arena.v, r: L.arena.r },
    avoid: (x, z, y) => hyp(x - spot.arena.x, z - spot.arena.z) < L.arena.r + 4 || !!(XX.ziyunFoot.blocked && XX.ziyunFoot.blocked(x, z, y)) };
  XX.ziyunFoot = { L, spot, height, mask, pathD, clear, col, grid, onPath, noise: fb };
  (XX.qmLate = XX.qmLate || []).push({ id: 'qz_ziyun_foot', spot, shape, col, grid, x0: L.c[0] - 80, x1: L.c[0] + 80, z0: L.c[1] - 80, z1: L.c[1] + 80 });
})();
