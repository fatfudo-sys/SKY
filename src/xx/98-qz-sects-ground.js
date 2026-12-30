// 98-qz-sects-ground.js — 青雲、青嵐、玄清、御靈四宗的地基：廣場、殿後山坡與門樓前後整平，鋪石的顏色隨宗門。建築見 99-qz-bt-sects.js。
//   座標：平原本地 (u, v)，世界 x = 1200 − u、z = 300 + v；本地 +lz 朝來路，-lz 靠山。只在 XX.qmLate 裡改高度表，不動場景的亂數。
(() => {
  'use strict';
  const XX = window.XX; if (!XX) return;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, hyp = Math.hypot;
  // k：1 = 面朝 +z（世界），-1 = 面朝 -z。gate：門樓 [lx, lz, 轉向]
  const T = XX.qzSectsL = {
    qz_ziyun:         { u: -40,  v: -430, k: 1,  R: 30, gate: [28, 3, Math.PI / 2],  tone: [.60, .62, .67] },
    qz_qinglan:       { u: 130,  v: 440,  k: -1, R: 30, gate: [0, 35, 0],            tone: [.55, .60, .58] },
    qz_talisman_peak: { u: -170, v: 430,  k: -1, R: 29, gate: [0, 29, 0],            tone: [.56, .54, .62] },
    qz_beast_valley:  { u: -400, v: 340,  k: -1, R: 30, gate: [-26.5, 5, -Math.PI / 2], tone: [.58, .52, .43] }
  };
  const FALL = 10, box = (x, z, x0, x1, z0, z1) => { const a = Math.max(x0 - x, x - x1), b = Math.max(z0 - z, z - z1); return hyp(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0); };
  for (const id in T) {
    const s = T[id], [gx, gz, gy] = s.gate, side = Math.abs(gy) > 1, near = (u, v) => { const lx = -(u - s.u) * s.k, lz = (v - s.v) * s.k; return Math.min(hyp(lx, lz) - s.R, box(lx, lz, -23.4, 23.4, -53.4, -20), side ? box(lx, lz, gx - 3, gx + 3, gz - 11, gz + 11) : box(lx, lz, gx - 11, gx + 11, 10, gz + 3.5)); };
    const M = FALL + 2, za = 54 + M, zb = Math.max(s.R, side ? 0 : gz + 4) + M, b = { x0: s.u - s.R - M, x1: s.u + s.R + M, z0: s.k > 0 ? s.v - za : s.v - zb, z1: s.k > 0 ? s.v + zb : s.v + za }, mask = (u, v) => 1 - sst(-.5, 1.6, near(u, v)), GO = { g: 0, w: 0, r: 0, gr: 0, b: 0 }, t = s.tone;
    (XX.qmLate = XX.qmLate || []).push(Object.assign({ id: 'sect_' + id,
      shape(G) {
        const { Hq, GN, LH, QTREES, QROCKS, OCC, occKey, hq, deck } = G, H = hq(s.u, s.v), old = new Map(); s.h = H;
        for (const A of [QTREES, QROCKS]) for (const q of A) if (q.x > b.x0 && q.x < b.x1 && q.z > b.z0 && q.z < b.z1) old.set(q, hq(q.x, q.z));
        for (let j = Math.max(0, Math.ceil((b.z0 + LH) / 2)); j <= Math.min(GN - 1, (b.z1 + LH) / 2); j++) for (let i = Math.max(0, Math.ceil((b.x0 + LH) / 2)); i <= Math.min(GN - 1, (b.x1 + LH) / 2); i++) { const q = j * GN + i, d = near(-LH + i * 2, -LH + j * 2) - 1.6; if (d < FALL && !(deck && deck.has(q))) Hq[q] = lerp(H, Hq[q], sst(0, FALL, d)); }
        for (const A of [QTREES, QROCKS]) for (let i = A.length - 1; i >= 0; i--) { const q = A[i], h = old.get(q); if (h === undefined) continue; if (near(q.x, q.z) < (A === QTREES ? 3.4 : q.r + 1)) A.splice(i, 1); else q.y += hq(q.x, q.z) - h; }
        if (G.drop) G.drop((u, v, kind) => near(u, v) < ({ house: 7, farm: 7, yard: 7, log: 4 }[kind] || 1.5));
        for (let u = b.x0; u <= b.x1; u++) for (let v = b.z0; v <= b.z1; v++) if (near(u, v) < .5) OCC.add(occKey(u, v));
      },
      col(u, v, h, ny, c) { const m = mask(u, v) * .85; return m <= 0 ? c : [lerp(c[0], t[0], m), lerp(c[1], t[1], m), lerp(c[2], t[2], m)]; },
      grid(u, v, sl, g, w, r, gr, bl) { const m = mask(u, v); GO.g = g * (1 - m); GO.w = lerp(w, .8, m); GO.r = lerp(r, t[0], m); GO.gr = lerp(gr, t[1], m); GO.b = lerp(bl, t[2], m); return GO; } }, b));
  }
})();
