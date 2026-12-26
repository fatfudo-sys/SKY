// 99-rz-mz-1-keep.js — 幽冥血魔殿・正面：三階黑城牆、登天階、上殿臺西牆與鐵門、三重簷幽冥殿（門關著）與兩座輔樓。
//   · 位置一律取 XX.mz.L；零件在 99-rz-mz-0-kit.js。區域座標 +x = 觀者右手（西，s 減少），+z = 朝壇心。
(() => {
  'use strict';
  const XX = window.XX, Z = XX && XX.mz, K = XX && XX.qzKit; if (!Z || !Z.wall) return;
  const L = Z.L, C = Z.C, M = K.M, P = K.parts, W = L.wall, ST = L.stair, PI = Math.PI;
  const XA = -W.s1, XB = -W.s0, SX = ST.s1, LA = ST.land;            // 牆的 x 範圍；石階 x 由 −SX 到 SX
  // 牆：每階四段；牆面讓開石階那一段的扶壁
  W.tiers.forEach((t, i) => {
    const nx = W.tiers[i + 1], h = t.h1 - t.h0, bat = (t.f[1] - t.f[0]) / h, th = (nx ? nx.f[0] - t.f[1] : 3.4) + .4;
    const cuts = [XA, -17, 0, 14.5, XB]; for (let k = 0; k < 4; k++) { const a = cuts[k], b0 = cuts[k + 1], mid = (a + b0) / 2, side = k === 0 || k === 3; Z.add(t.f[0], -mid, t.h0, {}, (b, lod) => Z.wall(b, lod, { x0: a - mid, x1: b0 - mid, h: h + .04, bat, th, butt: side ? 1.5 : 0, bay: side ? 6.2 : 8, slit: side && i < 2 ? 1 : 0, sd: .13 + i * .21 + k * .07, noEnd: k === 1 || k === 2 })); }
    // 鉤齒：石階平台那一段留口
    const open = i === 1 ? [-SX - LA, -SX] : [SX, SX + LA], gap = i === 0 ? [-SX - .2, SX + LA] : i === 1 ? [-SX - LA, SX + .2] : open, zc = -(t.f[1] - t.f[0]) - .30;
    for (const [a, c] of [[XA, gap[0]], [gap[1], XB]]) { const n = Math.ceil((c - a) / 16); for (let k = 0; k < n; k++) { const x0 = a + (c - a) * k / n, x1 = a + (c - a) * (k + 1) / n, m = (x0 + x1) / 2; Z.add(t.f[0], -m, t.h1 + .04, {}, (b, lod) => Z.crown(b, lod, x0 - m, x1 - m, 0, zc)); } }
    // 石階與平台（奇偶階左右對調）
    const R = t.run, dir = i & 1 ? -1 : 1; Z.add(R[0], 0, t.h0, {}, (b, lod) => {
      if (dir < 0) Z.flip(b); b.push(-SX, 0, 0); Z.stair(b, lod, { L: SX * 2, H: h + .04, w: R[1] - R[0] + .3, base: 0 }); b.pop(); if (dir < 0) b.pop();
    });
    Z.add(R[0], -dir * (SX + LA / 2), t.h0, {}, (b, lod) => { const D = t.f[1] - R[0] + .2; if (lod === 3) { b.box(0, -1, -D / 2, LA, h + 1.04, D, { skip: 4 }); b.box(0, h, .21, LA, 1.1, .42, { skip: 4 }); b.box(dir * (LA / 2 + .2), h, -D / 2, .42, 1.1, D, { skip: 4 }); return; }
      b.mat(M.ASHLAR, C.stone, .95).aux(1); { const iu = b.nv; b.box(0, -.6, -D / 2, LA, h * .5 + .6, D, { skip: 12, a0: .6 }); b.box(0, h * .5, -D / 2, LA, h * .5, D, { skip: 12, v0: h * .5 }); Z.up(b, iu, -.5, h * .9, .5); } b.mat(M.FLAG, C.floor, .9).aux(0); b.face([-LA / 2, h + .05, 0], [LA / 2, h + .05, 0], [LA / 2, h + .05, -D], [-LA / 2, h + .05, -D]); b.mat(M.ASHLAR, C.stone, 1.08).aux(0); b.box(0, h, .21, LA + .8, .98, .42, { skip: 4, ch: .03 }); b.box(dir * (LA / 2 + .2), h, -D / 2, .42, .98, D, { skip: 4, ch: .03 }); b.mat(M.STONE, C.pale, .85); b.box(0, h + .98, .21, LA + .9, .16, .56, { skip: 0, ch: .03 }); b.box(dir * (LA / 2 + .2), h + .98, -D / 2, .56, .16, D, { skip: 0, ch: .03 });
      b.mat(M.ASHLAR, C.deep, 1.1).aux(0); b.box(0, -.4, .12, LA + .5, 1.3, .7, { skip: 16, ch: .05 }); b.push(dir * (LA / 2 + .21), h + 1.1, .21); Z.brazier(b, lod, 0, 0, 0, .62); b.pop(); });
    { const x = dir * (SX + LA); Z.fire(R[0], 0, t.h1, x, .9, .2, .62, { pri: 1 }); }
  });
  // 牆面長幡與中央宗徽
  for (const [x, w, h, i] of [[-26.7, 2.8, 14, 2], [-20.2, 3.2, 15.4, 2], [17.4, 3.2, 15.4, 2], [23.1, 2.8, 14, 2]]) { const t = W.tiers[i]; Z.add(t.f[0], -x, t.h1, {}, (b, lod) => { if (lod < 3) { b.mat(M.IRON, C.iron, .8); for (const s of [-1, 1]) b.beam([s * w * .4, -.3, -.8], [s * w * .4, .05, .62], .12, .16); } Z.banner(b, lod, 0, .0, .62, w, h * .5, { sign: true }); }); }
  // 上殿臺西牆（朝西，牆腳接灶院）；鐵門開在 d = L.door.d
  { const T = L.top, s0 = T.s0 + 1.2, H = T.h - 84, n = 3, d0 = T.d0 + .4, d1 = 82; for (let k = 0; k < n; k++) { const a = d0 + (d1 - d0) * k / n, c = d0 + (d1 - d0) * (k + 1) / n, m = (a + c) / 2, w = (c - a) / 2; Z.add(m, s0 - 2.2, 84, { yaw: PI / 2 }, (b, lod) => { Z.wall(b, lod, { x0: -w, x1: w, h: H, bat: .10, th: 2.2, butt: k ? 1.3 : 0, bay: 6.8, slit: .7, cap: 1, sd: .41 + k * .13, noEnd: k > 0 }); if (!k) { if (lod < 3) b.mat(M.ASHLAR, C.deep, 1.15).aux(1); b.box(0, -5, -.9, w * 2, 5.1, 2.6, { skip: 4, a0: .5 }); } }); }   /* 第一段的牆腳伸到西塔腳下的低地 */ }
  // 測試步道：壇心 → 登天階 → 上殿臺 → 殿門
  Z.routes = Object.assign(Z.routes || {}, { stair: [[0, 0, 80], [20, 11, 80], [28, 11, 80], [28, 7, 81], [28, -11, 88], [33.4, -11, 88], [33.4, -7, 89], [33.4, 11, 96], [38.6, 11, 96], [38.6, 7, 97], [38.6, -11, 104], [44, -11, 104], [45.4, 2, 104], [50, 2, 106]] });
})();
