// 99-qz-moat.js — 試劍台前護城河上的三座石拱橋、兩岸石駁岸與石欄。河道見 98-qz-arena-moat-ground.js。
//   中間一座最寬，對牌樓正門；左右兩座窄些，各對一個側門。橋面高度接在 hAt 上，人、妖、導航都走得過；橋上不算水。
(() => {
  'use strict';
  const XX = window.XX, K = XX && XX.qzKit, Q = XX && XX.qingming, L = XX && XX.qzArenaMoat; if (!K || !K.parts || !Q || !L) return;
  const OX = Q.O.x, OY = Q.O.y, OZ = Q.O.z, X0 = OX - L.u, Z0 = OZ + L.v, PT = K.parts, M = K.M, PI = Math.PI, lerp = (a, b, t) => a + (b - a) * t;
  const HW = L.hw, F = L.half, FL = -2.6, base = z => lerp(L.hn, L.hs, (z + HW) / (2 * HW)) + .03, deck = z => base(z) + L.rise * Math.pow(Math.max(0, 1 - (z / HW) ** 2), 1.2);
  // 中橋與邊橋之間的水面四面都是直壁：城那一側貼著駁岸各砌一道石級，掉下去的人游得上來
  const EX = { w: 1.25, a0: 3.35, a1: 8.0, a2: 8.95, lo: -1.75 }, exY = q => q < EX.a0 || q > EX.a2 ? null : lerp(EX.lo, L.hn + .03, Math.min(1, (q - EX.a0) / (EX.a1 - EX.a0)));
  const ex = (a, b) => b > -F && b < -F + EX.w ? exY(Math.abs(a)) : null;
  const on = (x, z) => { const b = z - Z0; if (b < -5.4 || b > 5.4) return null; const a = x - X0, q = Math.abs(b); if (q <= HW) for (const [c, w] of L.bridges) if (Math.abs(a - c) < w / 2) return deck(b); if (q <= F) return ex(a, b); return q > F && Math.abs(a) < L.quay - .4 ? (b < 0 ? L.hn : L.hs) + .03 : null; };      // 橋面與駁岸頂
  { const g0 = hAt, g1 = function (x, z) { const d = on(x, z); return d == null ? g0(x, z) : d + OY; }; for (const k in g0) g1[k] = g0[k]; hAt = g1; }   // eslint-disable-line no-global-assign
  { const w0 = waterH; waterH = function (x, z) { const d = on(x, z); return d != null && d > -.25 ? -1e3 : w0(x, z); }; for (const k in w0) waterH[k] = w0[k]; }   // eslint-disable-line no-global-assign

  const ST = [1, 1, .97], LT = [1.13, 1.12, 1.07], DK = [.80, .81, .82], WET = [.60, .64, .59];
  const put = (lx, lz, fn) => K.add({ x: X0 + lx, z: Z0 + lz, k: 'amoat', fn(b, lod) { b.push(X0 + lx, OY, Z0 + lz, 0); fn(b, lod); b.pop(); } });
  // 石欄：望柱（蓮頭）、尋杖、欄板
  function rail(b, lod, A, B) {
    const n = Math.max(1, Math.round(Math.hypot(B[0] - A[0], B[2] - A[2]) / 1.6)), P = t => [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)], h = .8;
    if (lod === 3) { b.mat(M.STONE); b.beam([A[0], A[1] + .5, A[2]], [B[0], B[1] + .5, B[2]], .26, 1.1); return; }
    b.mat(M.STONE, LT); for (let i = 0; i <= n; i++) { const p = P(i / n); b.seed(i * 41 & 255); b.box(p[0], p[1] - .1, p[2], .22, h + .24, .22, { ch: .02 }); if (lod < 2) b.lathe(p[0], p[1] + h + .14, p[2], [[.08, 0], [.12, .04], [.13, .13], [.08, .22], [0, .27]], lod ? 6 : 12); }
    b.beam([A[0], A[1] + h - .08, A[2]], [B[0], B[1] + h - .08, B[2]], .16, .13, { ch: .02 }); b.mat(M.STONE, ST); b.beam([A[0], A[1] + .3, A[2]], [B[0], B[1] + .3, B[2]], .09, .46);
  }
  // 拱橋：半圓拱洞、券石、石級橋面、兩側石欄、橋頭抱鼓
  function bridge([cx, w], idx) {
    const R = F - .1, top = 3.5, under = z => Math.abs(z) >= R ? FL : top * Math.sqrt(1 - (z / R) ** 2), e = w / 2, big = w > 5;
    put(cx, 0, (b, lod) => {
      const N = lod === 0 ? 8 : lod === 1 ? 6 : 4, re = e - .13;
      for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const a = lerp(-HW + .12, HW - .12, i / N), c = lerp(-HW + .12, HW - .12, (i + 1) / N); rail(b, lod === 3 ? 3 : lod, [s * re, deck(a), a], [s * re, deck(c), c]); }
      if (lod === 3) return;
      const n = lod === 0 ? 36 : lod === 1 ? 22 : 12, m = lod < 2 ? 19 : 9;
      for (const s of [-1, 1]) {
        b.seed(9 + idx).mat(M.ASHLAR, [.97, .97, .93]).aux(1);
        const f = (a, c, y0, y1) => s < 0 ? b.face([-e, y0, a], [-e, y1, c], [-e, deck(c) - .02, c], [-e, deck(a) - .02, a], a, y0) : b.face([e, y1, c], [e, y0, a], [e, deck(a) - .02, a], [e, deck(c) - .02, c], c, y0);
        for (let i = 0; i < n; i++) { const a = -R + 2 * R * i / n, c = -R + 2 * R * (i + 1) / n; f(a, c, i ? under(a) : 0, i === n - 1 ? 0 : under(c)); } f(-HW, -R, FL, FL); f(R, HW, FL, FL);
        b.mat(M.STONE, LT); const p = (a, k) => [s * (e + .06), Math.sin(a) * (top + k * .8), -Math.cos(a) * (R + k)];
        for (let i = 0; i < m; i++) { const a0 = PI * i / m + .012, a1 = PI * (i + 1) / m - .012, q = [p(a0, 0), p(a1, 0), p(a1, .34), p(a0, .34)]; b.seed(i * 37 & 255); if (s < 0) b.face(q[0], q[1], q[2], q[3]); else b.face(q[1], q[0], q[3], q[2]); }
        if (lod < 2) { b.mat(M.STONE, DK); b.box(s * (e + .12), top - .12, 0, .5, .5, .56, { ch: .08 }); b.mat(M.STONE, LT); b.lathe(s * (e + .30), top - .06, 0, [[0, 0], [.17, .06], [.2, .2], [.13, .34], [0, .4]], 10); }
        for (const g of [-1, 1]) { const z = g * (HW - .12), y = deck(z); b.mat(M.STONE, LT); b.box(s * re, y - .1, z, .34, big ? 1.35 : 1.15, .34, { ch: .03 }); if (lod < 2) { b.push(s * re, y + .42, z - g * .1, 0, 0, PI / 2); b.lathe(0, -.17, 0, [[0, 0], [.32, 0], [.36, .08], [.36, .26], [.32, .34], [0, .34]], lod ? 10 : 18); b.pop(); } if (big) PT.lantern(b, lod, s * re, y + 1.62, z, .26, [1, .5, .22], { cord: 0 }); }
      }
      b.mat(M.ASHLAR, WET).aux(1); for (let i = 0; i < n; i++) { const P = (a, x) => [x, Math.sin(a) * top, -Math.cos(a) * R], a0 = PI * i / n, a1 = PI * (i + 1) / n; b.face(P(a0, e), P(a1, e), P(a1, -e), P(a0, -e), 0, i * .3, 0, .7, .7); }
      const S = lod < 2 ? 22 : 10; for (let i = 0; i < S; i++) { const a = lerp(-HW, HW, i / S), c = lerp(-HW, HW, (i + 1) / S), y = (deck(a) + deck(c)) / 2, lo = Math.min(deck(a), deck(c)) - .16; b.seed(i * 47 + idx & 255).mat(M.STONE, i & 1 ? ST : [.92, .92, .89]); b.box(0, lo, (a + c) / 2, w - .24, y - lo, c - a + .01, { ch: .015, skip: 4 }); }
      if (big && lod < 2) { b.mat(M.STONE, LT); for (const z of [-3.1, -1.55, 0, 1.55, 3.1]) { b.push(0, deck(z) + .015, z, 0); PT.floor.ring(b, .5, .6, .012, 24); b.pop(); } }
      // 城邊橋頭一片鋪石
      b.mat(M.FLAG, [.95, .95, .92]).aux(0); b.box(0, L.hn - .4, -HW - 1.6, w + 1.2, .50, 3.3, { ch: .02 });
    });
    if (big) for (const g of [-1, 1]) K.lamp({ x: X0 + cx, y: OY + deck(HW) + 1.7, z: Z0 + g * (HW - .1), R: 9, k: .9, h: .5, c: [1, .56, .24], ck: 0 });
  }
  L.bridges.forEach(bridge);
  // 駁岸：橋與橋之間一段段砌；頂上壓石、石欄，水線以下顏色深
  const END = L.quay - .4, cuts = [-END]; for (const [c, w] of L.bridges) cuts.push(c - w / 2, c + w / 2); cuts.push(END);
  for (const s of [-1, 1]) {
    const H = s < 0 ? L.hn : L.hs, z = s * (F + .95);
    for (let i = 0; i < cuts.length; i += 2) { const a = cuts[i], c = cuts[i + 1], w = c - a, m = (a + c) / 2, gap = s < 0 && Math.abs(m) < 9 && Math.abs(m) > 3, seg = !gap ? [[-w / 2, w / 2]] : m > 0 ? [[-w / 2, EX.a1 - .35 - m]] : [[-EX.a1 + .35 - m, w / 2]]; put((a + c) / 2, z, (b, lod) => {
      if (lod === 3) { for (const [p, q] of seg) rail(b, 3, [p, H, -s * .72], [q, H, -s * .72]); return; }
      b.seed(i * 29 + 7).mat(M.ASHLAR, WET).aux(1); b.box(0, FL, 0, w, .45 - FL, 1.9, { skip: 12 }); b.mat(M.ASHLAR, [.93, .93, .89]).aux(1); b.box(0, .45, 0, w, H - .63, 1.9, { skip: 4 }); b.mat(M.STONE, [.90, .90, .86]); b.box(0, H - .18, -s * .04, w, .22, 2.02, { ch: .03, skip: 0 });
      for (const [p, q] of seg) rail(b, lod, [p + .12, H + .03, -s * .72], [q - .12, H + .03, -s * .72]);
      if (gap) { const g = Math.sign(m), n = 15; for (let i = 0; i <= n; i++) { const q0 = i === n ? EX.a1 : lerp(EX.a0, EX.a1, i / n), q1 = i === n ? EX.a2 : lerp(EX.a0, EX.a1, (i + 1) / n), y = exY((q0 + q1) / 2); b.seed(i * 31 & 255).mat(M.STONE, y < .35 ? WET : i & 1 ? ST : [.92, .92, .89]); b.box(g * (q0 + q1) / 2 - m, FL, .95 + EX.w / 2, q1 - q0 + .01, y - FL, EX.w, { ch: .015 }); } }
    }); }
  }
  // 水墨地圖
  { const I = XX.mapInk; if (I && I.facts) { const f0 = I.facts; I.facts = function (id, E) { const a = f0.apply(this, arguments); if (a && a.build && id === 'plain') for (const [c, w] of L.bridges) a.build.push({ k: 'bridge', a: [X0 + c, Z0 - HW - 1], b: [X0 + c, Z0 + HW + 1], w: Math.max(4, w), arch: 1 }); return a; }; for (const k in f0) I.facts[k] = f0[k]; } }
  L.deck = deck; L.on = on; L.X = X0; L.Z = Z0;
})();
