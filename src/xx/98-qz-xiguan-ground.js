// 98-qz-xiguan-ground.js — 青州城西的山口：西門官道盡頭原本是一面山坡，這裡劈成一道 V 形谷口，關城（99-qz-xiguan.js）橫在中間。
//   座標是平原本地 (u, v)：世界 x = 1200 − u、z = 300 + v；西 = u 減。官道 v = 26，關牆中心 u = −477。
//   關內一片平地接官道；關外短谷往西收窄，盡頭落石封口（平原的邊界在 u = −512）。獸潮副本的獸群從那裡翻進來。
(() => {
  'use strict';
  const XX = window.XX; if (!XX) return;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const h2 = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + 177; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
  const L = XX.qzXiguanL = { u: -477, v: 26, H: 3, wall: 12, d: 15, half: 42, stair: { a: 23.6, w: 4, run: 21 }, drop: -446 };
  const width = u => u > -468 ? 29 : lerp(20, 29, sst(-506, -468, u));                                       // 谷底半寬
  const slopeD = (u, v) => Math.abs(v - L.v) - width(u) - (vn(u * .11, v * .11) - .5) * 5 * sst(-470, -490, u);
  function height(u, v, h0) {
    const d = slopeD(u, v); let y = L.H; if (d > 0) y += d * (1.02 + .012 * d) + (vn(u * .17 + 9, v * .17) - .45) * 7 * sst(0, 9, d);
    if (u < -500) y = Math.max(y, L.H + sst(-501, -510, u) * (8 + 6 * vn(u * .3, v * .22)));                 // 落石封住的谷口
    return Math.min(h0, y);
  }
  const roadD = (u, v) => u < -438 && u > -503 ? Math.abs(v - L.v) - 3.4 - 2 * sst(-445, -462, u) : 99;
  const late = { id: 'xiguan', x0: -512, x1: -436, z0: L.v - 80, z1: L.v + 80,
    shape(G) {
      const { Hq, GN, LH, QTREES, QROCKS, OCC, occKey, hq, RD } = G, old = new Map(), inR = t => t.x >= late.x0 && t.x < late.x1 && t.z > late.z0 && t.z < late.z1;
      for (const A of [QTREES, QROCKS]) for (const t of A) if (inR(t)) old.set(t, hq(t.x, t.z));
      if (G.drop) G.drop((u, v) => u < L.drop && u > late.x0 && Math.abs(v - L.v) < 44);
      for (let j = Math.ceil((late.z0 + LH) / 2); j <= (late.z1 + LH) / 2; j++) for (let i = 0; i <= (late.x1 + LH) / 2; i++) { const u = -LH + i * 2, v = -LH + j * 2, k = j * GN + i; Hq[k] = height(u, v, Hq[k]); const d = roadD(u, v); if (d < RD[k]) RD[k] = d; }
      for (const A of [QTREES, QROCKS]) for (let i = A.length - 1; i >= 0; i--) { const t = A[i], h = old.get(t); if (h === undefined) continue; const d = slopeD(t.x, t.z); if (t.x < L.drop && d < (A === QTREES ? 5 : 1.5) || Math.abs(t.x - L.u) < 12 && Math.abs(t.z - L.v) < L.half + 3) A.splice(i, 1); else t.y += hq(t.x, t.z) - h; }
      for (let u = -511; u < L.drop; u++) for (let v = L.v - 30; v <= L.v + 30; v++) OCC.add(occKey(u, v));
      // 守關的兵：牆頭朝外、大門兩側。名單裡的 y 從平原地面（h = 3）起算；本地東西鏡像，朝外 = −π/2
      if (G.ag) { const A = G.ag(), O = -Math.PI / 2, add = (lat, w, y, yaw) => A.push({ m: 'p0', x: L.u - w, z: L.v - lat, y, yaw, spd: 0, col: [.48, .30, .24] });
        for (const s of [-1, 1]) { for (const x of [18.1, 24.7, 31.3, 37.4]) add(s * x, 4.6, L.wall, O + s * .12); add(s * 5.6, -10.2, 0, -O); add(s * 4.6, 10.4, 0, O); add(s * 22.2, -9.4, 0, -O); } }
    },
    // 谷底踩實的黃土，兩壁露岩
    col(u, v, h, ny, c) { const d = slopeD(u, v), e = 1 - sst(-444, -438, u), f = e * .75 * (1 - sst(-1, 3, d)), r = e * .8 * sst(1, 5, d) * (1 - sst(26, 36, d)), n = .85 + .3 * vn(u * .5, v * .5); if (f > 0) c = [lerp(c[0], .46 * n, f), lerp(c[1], .39 * n, f), lerp(c[2], .29 * n, f)]; return r <= 0 ? c : [lerp(c[0], .40 * n, r), lerp(c[1], .385 * n, r), lerp(c[2], .35 * n, r)]; },
    grid(u, v, sl, g, w, r, gr, b) { const d = slopeD(u, v), e = 1 - sst(-444, -438, u), m = e * (1 - sst(24, 34, d)); GO.g = g * (1 - m); const f = e * (1 - sst(-1, 2, d)); GO.w = lerp(w, .7, f); GO.r = lerp(r, .42, f); GO.gr = lerp(gr, .36, f); GO.b = lerp(b, .27, f); return GO; } };
  const GO = { g: 0, w: 0, r: 0, gr: 0, b: 0 };
  L.slopeD = slopeD; (XX.qmLate = XX.qmLate || []).push(late);
})();
