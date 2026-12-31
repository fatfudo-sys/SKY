// 98-qz-market-ground.js — 青溪坊市的地形：坊市地面降到離水 2 m，中央挖一條運河，上游通山腳水源、下游接汴河；北口的路接古森林大道。
//   · 只有資料與純函數；99-qingming.js 在場景與道路都定案之後呼叫 XX.qmLate 的 shape()，平原其餘部分的亂數次序不變。
//   · 座標是平原的區域座標 (u, v)：世界 x = 1200 − u，z = 300 + v，y = h − 175。汴河水面 h = 0，運河同一水位，水由引擎的水面畫。
//   · 版面 XX.qzMarketL 同時給 99-qz-market.js 擺房子，兩邊不會對不上。
(() => {
  'use strict';
  const XX = window.XX; if (!XX) return;
  const hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const h2 = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + 91; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
  const L = XX.qzMarketL = {
    c: { u: 409, v: 91 }, H: 2, HW: 5.5,                                                          // 運河中線、街面高、運河半寬
    rect: [376, 27, 434, 147],                                                                    // 坊市平地（含南端官道橋）
    canal: [[413, -28], [412, -8], [409.6, 12], [409, 27], [409, 150], [406.5, 168], [399, 190], [393.5, 212], [391, 232]],
    spring: { u: 391, v: 234, r: 7 },
    // 路：[半寬, 點…]。street 沿坊市西街往北接古森林大道；east 沿東岸巷子到水源；south 兩條接官道與橋
    roads: [[3.3, [392, 28], [392, 146], [390, 160], [384, 180], [374, 203], [362, 226]], [2.4, [425, 33], [425, 146], [428, 165], [427, 190], [419, 212], [406, 229]], [3.0, [401, 33], [425, 33]]]
  };
  const seg = (p, u, v) => { let d = 1e9; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((u - a[0]) * dx + (v - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); d = Math.min(d, hyp(u - a[0] - dx * t, v - a[1] - dz * t)); } return d; };
  const canalD = L.canalD = (u, v) => Math.min(seg(L.canal, u, v), hyp(u - L.spring.u, v - L.spring.v) - L.spring.r + L.HW);
  const rectD = (u, v) => { const R = L.rect; return Math.max(R[0] - u, u - R[2], R[1] - v, v - R[3]); };
  const roadD = L.roadD = (u, v) => { let d = 1e9; for (const [w, ...p] of L.roads) d = Math.min(d, seg(p, u, v) - w); return d; };
  function height(u, v, h0) {
    const r = rectD(u, v), c = canalD(u, v); let h = h0;
    if (r < 10) h = lerp(L.H, h, sst(0, 10, r));
    if (r < 0) h -= .2 * sst(0, 1.5, -r);                                                         // 鋪地高出原地面一線，遠看才不閃
    if (c < 20 && h > L.H) h = lerp(L.H, h, sst(8, 20, c));                                       // 兩岸順下來，不成深溝
    if (c < 7) h = Math.min(h, lerp(-1.9 + .5 * sst(1, 5, c), h, sst(5.2, 6.9, c)));
    return h;
  }
  const late = { id: 'qz_market', x0: 352, x1: 446, z0: -34, z1: 250, spot: { x: 392, z: 95 },   // 地點改在西街上：原來的中心現在是運河，尋路不能從水裡出發
    shape(G) {
      const { Hq, GN, LH, QTREES, QROCKS, OCC, occKey, hq, RD } = G, old = new Map(), inR = t => t.x > late.x0 && t.x < late.x1 && t.z > late.z0 && t.z < late.z1;
      for (const a of [QTREES, QROCKS]) for (const t of a) if (inR(t)) old.set(t, hq(t.x, t.z));
      for (let j = Math.ceil((late.z0 + LH) / 2); j <= (late.z1 + LH) / 2; j++) for (let i = Math.ceil((late.x0 + LH) / 2); i <= (late.x1 + LH) / 2; i++) {
        const u = -LH + i * 2, v = -LH + j * 2, k = j * GN + i; Hq[k] = height(u, v, Hq[k]); const d = roadD(u, v); if (d < RD[k]) RD[k] = d;
        if (rectD(u, v) < 0) for (const a of [0, 1]) for (const b of [0, 1]) OCC.add(occKey(u + a, v + b));
      }
      const cut = (u, v, m) => rectD(u, v) < m || canalD(u, v) < 7 + m || roadD(u, v) < m;
      for (const a of [QTREES, QROCKS]) for (let i = a.length - 1; i >= 0; i--) { const t = a[i], h = old.get(t); if (h === undefined) continue; if (cut(t.x, t.z, 2.4)) a.splice(i, 1); else t.y += hq(t.x, t.z) - h; }
      if (G.drop) G.drop((u, v) => u > late.x0 && u < late.x1 && v > late.z0 && v < late.z1 && cut(u, v, 1.5));
      if (G.ag && G.path) try { folk(G.ag(), G.path); } catch (e) { XX.logErr && XX.logErr('qz_market:folk', e); }
    },
    // 地色與草量：街巷不長草；岸邊濕土
    col(u, v, h, ny, c) { const k = 1 - sst(5.5, 9, canalD(u, v)), m = 1 - sst(-1, 2, rectD(u, v)), q = Math.max(k * .8, m * .75); return q <= 0 ? c : [lerp(c[0], .47, q), lerp(c[1], .46, q), lerp(c[2], .36, q)]; },
    grid(u, v, sl, g, w, r, gr, b) {
      const c = canalD(u, v), k = 1 - sst(5.5, 8.5, c), lx = L.c.u - u, inn = rectD(u, v) < 0, town = inn && lx > -19 && lx < 29.5 ? 1 : 0, q = Math.max(k, town), n = vn(u * .4, v * .4);
      GO.g = town ? 0 : inn ? .55 * sst(.25, .6, n) * (1 - k) : g * (1 - k * .9); GO.w = lerp(w, .8, q); GO.r = lerp(r, .43 + n * .05, q); GO.gr = lerp(gr, .415 + n * .05, q); GO.b = lerp(b, .34 + n * .04, q); return GO;
    } };
  // 名單裡的 y 從平原地面（h = 3）起算。
  // 街上的行人、店前站著的人、泊在駁岸邊的船：加在青州名單的最後，前面的人不受影響
  function folk(AG, path) {
    const st = path([[392, 30], [392, 146], [390, 160], [384, 180], [374, 203], [362, 226]]), ea = path([[425, 34], [425, 146], [428, 165], [427, 190]]); let n = 0; const r = () => h2(++n * 7, 311), col = () => [.4 + r() * .3, .36 + r() * .2, .3 + r() * .25];
    for (let i = 0; i < 26; i++) AG.push({ wk: 1, m: ['p0', 'p0', 'p1', 'p2'][i & 3], P: st, s: (i + r()) / 26 * st.len * .8, dir: r() < .5 ? 1 : -1, spd: .75 + r() * .5, lat: (r() - .5) * 3.6, col: col(), yo: 0 });
    for (let i = 0; i < 9; i++) AG.push({ wk: 1, m: i % 3 ? 'p1' : 'p0', P: ea, s: (i + r()) / 9 * ea.len, dir: r() < .5 ? 1 : -1, spd: .7 + r() * .4, lat: (r() - .5) * 2.2, col: col(), yo: 0 });
    for (const [x, z, w] of [[18.2, -43, 1.6], [18, -45, 1.6], [16.6, -46.2, 1.7], [15.7, -35.4, -1.6], [18.2, -15, 1.6], [15.8, .2, -1.6], [18.2, 18.2, 1.6], [15.7, 32.6, -1.6], [18.2, 38.2, 1.6], [14.6, 28.6, -1.6], [15.2, 29.6, 2.6], [20, 32.2, 1.6], [10, 52.6, -1.2], [15.6, 47, .4], [16.6, 47.6, -2.4], [-15.1, -33.4, 1.6], [-15.1, 11.2, 1.6], [-14.2, 8, -1], [-14.8, 9, 2]]) AG.push({ m: r() < .5 ? 'p0' : 'p1', x: L.c.u - x, z: L.c.v + z, y: L.H - 3, yaw: -w, spd: 0, col: col() });
    for (const [x, z, yw, k] of [[2.4, -43, .04, 1], [-2.5, -33, 3.1, 0], [2.6, -9.5, .03, 1], [-2.5, -11.5, 3.2, 1], [2.5, 12.6, 3.1, 0], [-2.6, 33.8, .05, 1], [2.2, 35.6, 3.15, 1], [-2.5, 46.6, 3.1, 0], [1.9, 62, .05, 1], [-1.2, -72, .12, 1]]) AG.push({ m: 'small', x: L.c.u - x, z: L.c.v + z, y: -3, yaw: yw, spd: 0, col: [1, 1, 1], ch: k ? [[0, .6, -2.5]] : null });
  }
  const GO = { g: 0, w: 0, r: 0, gr: 0, b: 0 };
  (XX.qmLate = XX.qmLate || []).push(late);
})();
