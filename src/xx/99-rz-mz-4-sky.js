// 99-rz-mz-4-sky.js — 城寨的天際線：黑岩峰、兩道暗紅瀑、各座塔、牆外岩針、紅月。
//   · 岩針在地圖邊外（u 525–640），沒有碰撞也不投影；紅月是畫上去的圓盤，不動遊戲時間。
(() => {
  'use strict';
  const XX = window.XX, Z = XX && XX.mz, K = XX && XX.qzKit; if (!Z || !Z.wall) return;
  const L = Z.L, C = Z.C, M = K.M, P = K.parts, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot;
  const T = L.towers, ground = (d, s) => { const p = Z.uv(d, s); return XX.qingming.hq(p[0], p[1]); };
  const rock = (d, s, h, o) => Z.add(d, s, h, o.far ? { noSh: true, solid: false } : {}, (b, lod) => Z.rock(b, lod, 0, 0, 0, o));
  // 塔
  const tw = (q, o) => Z.towerAt(q.d, q.s, q.h, Object.assign({ w: q.w }, o));
  tw(T.west, { base: 24, st: [[6.8, 4.6], [5.6, 4.0]], sd: 5, size: 'M' }); tw(T.east, { base: 27, st: [[7.2, 4.8], [6.0, 4.2]], sd: 9, size: 'M' });
  tw(T.blood, { base: 16, st: [[6.0, 4.2], [4.8, 3.6]], sd: 13, size: 'M' }); tw(T.bell, { base: 12, st: [[6.4, 5.2]], sd: 17, size: 'M' }); tw(T.ridge, { base: 9, st: [[5.6, 4.0], [4.4, 3.4]], sd: 23, size: 'S' });
  tw(T.gate, { base: 12, st: [[6.0, 4.2]], sd: 29, size: 'M' });
  Z.add(T.beacon.d, T.beacon.s, T.beacon.h, {}, (b, lod) => { const w = 7, H = 13; if (lod === 3) { b.tbox(0, -2, 0, w + 1, w + 1, w - 2, w - 2, H + 2, {}); return; } b.mat(M.ASHLAR, C.stone).aux(1); b.tbox(0, -2, 0, w + .9, w + .9, w - 1.8, w - 1.8, H + 2, { skip: 4, a0: .6 }); b.mat(M.STONE, C.pale, .8); b.box(0, H - .5, 0, w - .9, .6, w - .9, { ch: .05, skip: 0 }); Z.four(b, 1, 1, () => Z.crown(b, lod, -w / 2 + .6, w / 2 - .6, H, w / 2 - .85)); Z.brazier(b, lod, 0, H, 0, 2.0); }); Z.fire(T.beacon.d, T.beacon.s, T.beacon.h, 0, 13, 0, 2.0, { pri: 1, h: 1.6 });
  // 暗紅瀑：岩壁、瀑面、潭
  L.falls.forEach((F, i) => {
    const H = F.top - F.h, bk = F.d + F.back; rock(bk + 3.5, F.s + 5.4, F.h, { r: 4.8, h: H + 9, sd: 3.1 + i, top: .30, lean: [1, 1] }); if (i) rock(bk + 1.5, F.s - 4.4, F.h, { r: 3.2, h: H - 9, sd: 5.7 + i, top: .34, lean: [-1, 1] }); else rock(bk + 3.5, F.s - 5.4, F.h, { r: 5.4, h: H + 5, sd: 5.7, top: .34, lean: [-1, 1] });   // 東瀑緊貼東塔：塔那一側的岩要矮，不可吞掉窗
    rock(bk + (i ? 4.0 : 5.0), F.s + (i ? 1.6 : 0), F.h, { r: i ? 6.0 : 7.4, h: H + 1.5, sd: 8.3 + i, top: i ? .54 : .62, lean: [i ? -1 : 0, 2] });
    Z.add(F.d, F.s, F.h, { solid: false }, (b, lod) => { // 瀑面三股
      if (lod === 3) return; b.mat(M.POND, C.water).aux(1); const zb = -F.back + 3.4, zt = -F.back + 1.6, nv = lod === 2 ? 4 : 9; for (const [x, w, y0, z, k] of [[0, 3.0, 0, 0, 1], [-1.9, 1.2, 3, .3, .92], [1.8, 1.5, 5, .35, .95]]) { b.seed(x * 20 + 90); b.sheet((s, t) => [x + (s - .5) * w * (1 + .35 * t) + .2 * sin(t * 6 + x), H * k - (H * k - y0 * 0) * t, z + (t < .08 ? zt - 2 + t * 25 : zt + (zb - zt) * t) + .25 * sin(s * PI)], 3, nv, w, H); }
      b.mat(M.POND, C.water, .55).aux(0); const n = lod === 2 ? 10 : 24, i0 = b.nv; b.need(n + 1, n * 3); b.V(0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0); for (let q = 0; q < n; q++) { const a = q / n * TAU, r = F.r * (.95 + .14 * sin(q * 2.3 + i)); b.V(cos(a) * r, 0, sin(a) * r, 0, 1, 0, 1, 0, 0, cos(a) * r, sin(a) * r); } for (let q = 0; q < n; q++) b.T(i0, i0 + 1 + q, i0 + 1 + (q + 1) % n);
    });
    Z.add(F.d, F.s, F.h, {}, (b, lod) => { const n = 11; for (let q = 0; q < n; q++) { const a = q / n * TAU; if (sin(a) < -.75) continue; const r = F.r + .35; Z.rock(b, lod === 3 ? 3 : Math.min(2, lod + 1), cos(a) * r, 0, sin(a) * r, { r: .75 + .4 * Z.h2(q, i), h: .55 + .7 * Z.h2(q, 3 + i), y0: .8, top: .5, sd: q * 1.7 + i }); } });
  });
  // 城後與兩翼的黑峰：把大殿襯在暗的岩壁前，兩翼高低錯落
  for (const [d, s, r, h, sd, lx, lz] of [[88, -16, 9, 44, 1.3, 2, 0], [92, -4, 8, 38, 2.9, 0, 0], [90, 20, 10, 48, 4.7, -2, 0], [84, 37, 9, 40, 6.1, -2, 1], [70, -31, 7, 30, 7.7, 2, 0], [62, 55, 7, 27, 9.1, 0, 0], [26, 73, 8, 22, 10.3, -2, 0], [46, 66, 9, 28, 11.9, 0, 0], [20, -62, 7, 24, 12.7, 2, 0], [4, -58, 5, 14, 14.1, 1, 0]]) rock(d, s, Math.min(ground(d, s), ground(d + r * .6, s), ground(d - r * .6, s), ground(d, s + r * .6), ground(d, s - r * .6)) - 1, { r, h, sd, lean: [lx, lz], top: .14 });
  // 牆外岩針（地圖外）
  for (const [u, v, r, y1, sd] of [[528, -545, 15, 152, 1.1], [552, -520, 12, 138, 2.3], [585, -560, 20, 158, 3.7], [548, -590, 17, 146, 4.9], [470, -545, 12, 140, 5.3], [430, -560, 14, 128, 6.7], [392, -548, 11, 117, 7.9], [610, -500, 14, 132, 8.3], [345, -560, 13, 124, 9.7], [640, -590, 22, 157, 10.9]]) rock(Z.D(u, v), Z.S(u, v), -10, { r: r * 1.5, h: y1 + 10, sd, top: .10, far: 1, y0: 20 });
})();
