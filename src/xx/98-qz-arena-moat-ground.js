// 98-qz-arena-moat-ground.js — 試劍台前的護城河：試劍台的平台把青州城南面的護城河填掉了一段（約 53 m），這裡重新挖通。
//   座標是平原本地 (u, v)：世界 x = 1200 − u、z = 300 + v；水面 y = 0。河心 v = 163，水寬 6.4 m；正對牌樓的一段兩岸直立（石駁岸），兩頭接回原來的土坡。
//   橋與駁岸的模型、橋面高度見 99-qz-moat.js，共用 XX.qzArenaMoat。
(() => {
  'use strict';
  const XX = window.XX; if (!XX) return;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // 橋：[離中線, 寬]。五間牌樓的柱礎淨寬：中間 6.1、兩側 3.1
  const L = XX.qzArenaMoat = { u: -300, v: 163, half: 3.2, quay: 18.6, reach: 36, hn: 3.0, hs: 3.2, bridges: [[-10.8, 3.5], [0, 6.4], [10.8, 3.5]], hw: 4.7, rise: 1.0 };
  const MW = 4.2;
  const late = { id: 'arena_moat', x0: L.u - L.reach - 4, x1: L.u + L.reach + 4, z0: L.v - 11, z1: L.v + 9,
    shape(G) {
      const { Hq, GN, LH, QTREES, QROCKS, OCC, occKey, hq } = G, inR = t => t.x > late.x0 && t.x < late.x1 && t.z > late.z0 && t.z < late.z1, old = new Map();
      for (const A of [QTREES, QROCKS]) for (const t of A) if (inR(t)) old.set(t, hq(t.x, t.z));
      for (let j = Math.ceil((late.z0 + LH) / 2); j <= (late.z1 + LH) / 2; j++) for (let i = Math.ceil((late.x0 + LH) / 2); i <= (late.x1 + LH) / 2; i++) {
        const u = -LH + i * 2, v = -LH + j * 2, k = j * GN + i, du = Math.abs(u - L.u), dv = v - L.v, md = Math.abs(dv); if (du > L.reach) continue;
        const bed = -1.6 + 1.3 * (md / MW) ** 2;
        if (md < MW) Hq[k] = Math.min(Hq[k], bed);
        else if (du < L.quay) { if (md < 7) Hq[k] = dv < 0 ? L.hn : L.hs; }
        else if (md < MW + 1.6) Hq[k] = Math.min(Hq[k], lerp(-.3, 3, sst(MW, MW + 1.6, md)));
      }
      for (const A of [QTREES, QROCKS]) for (let i = A.length - 1; i >= 0; i--) { const t = A[i], h = old.get(t); if (h === undefined) continue; if (Math.abs(t.z - L.v) < 6.5 || Math.abs(t.x - L.u) < L.quay && t.z > L.v - 9.5) A.splice(i, 1); else t.y += hq(t.x, t.z) - h; }
      for (let u = L.u - L.quay; u <= L.u + L.quay; u++) for (let v = L.v - 9; v <= L.v + 7; v++) OCC.add(occKey(u, v));
    },
    // 岸邊濕土，不長草
    col(u, v, h, ny, c) { const q = .7 * (1 - sst(-.2, 1.8, h)); return q <= 0 ? c : [lerp(c[0], .40, q), lerp(c[1], .38, q), lerp(c[2], .29, q)]; },
    grid(u, v, sl, g, w, r, gr, b) { const m = 1 - sst(4.4, 6.6, Math.abs(v - L.v)); GO.g = g * (1 - m); GO.w = w; GO.r = r; GO.gr = gr; GO.b = b; return GO; } };
  const GO = { g: 0, w: 0, r: 0, gr: 0, b: 0 };
  (XX.qmLate = XX.qmLate || []).push(late);
})();
