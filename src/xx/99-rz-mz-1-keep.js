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
  { const T = L.top, s0 = T.s0 + 1.2, H = T.h - 84, n = 3, d0 = T.d0 + .4, d1 = 82; for (let k = 0; k < n; k++) { const a = d0 + (d1 - d0) * k / n, c = d0 + (d1 - d0) * (k + 1) / n, m = (a + c) / 2, w = (c - a) / 2; Z.add(m, s0 - 2.2, 84, { yaw: PI / 2 }, (b, lod) => { Z.wall(b, lod, { x0: -w, x1: w, h: H, bat: .10, th: 2.2, butt: k ? 1.3 : 0, bay: 6.8, slit: .7, cap: 1, sd: .41 + k * .13, noEnd: k > 0 }); if (!k) { if (lod < 3) b.mat(M.ASHLAR, C.deep, 1.15).aux(1); b.box(0, -5, -.9, w * 2, 5.1, 2.6, { skip: 4, a0: .5 }); } }); }   /* 第一段的牆腳伸到西塔腳下的低地 */
    Z.add(L.door.d, s0 - 2.2, 84, { yaw: PI / 2 }, (b, lod) => door(b, lod)); }
  function door(b, lod) {                                               // 通往地底的鐵門（關著；第三批才開）
    const w = 3.6, h = 4.6; if (lod === 3) { b.box(0, -.5, .2, w + 2.6, h + 2, 1.6, { skip: 4 }); return; } b.mat(M.ASHLAR, C.pale, .8).aux(0); for (const s of [-1, 1]) b.tbox(s * (w / 2 + .75), -.5, .5, 1.6, 2.2, 1.3, 1.5, h + 1.1, { a0: .6 }); b.mat(M.STONE, C.pale, .85); b.box(0, h + .4, .5, w + 3.4, 1.0, 2.0, { ch: .08, skip: 0 }); b.tbox(0, h + 1.4, .3, w + 2.2, 1.5, w * .5, .8, 1.1, {}); b.mat(M.DARK, [1, 1, 1]); b.box(0, 0, .3, w, h + .4, .4, { skip: 20 }); b.mat(M.IRON, C.iron, .85); for (const s of [-1, 1]) { b.box(s * w / 4, .05, .62, w / 2 - .06, h + .2, .16, { ch: .02, skip: 16 }); if (lod < 2) { for (const q of [.5, 1.7, 2.9, 4.1]) b.box(s * w / 4, q, .72, w / 2 - .1, .20, .10, { ch: .02, skip: 16 }); if (lod === 0) for (let i = 0; i < 12; i++) b.tbox(s * w / 4 + ((i % 3) - 1) * .5, .60 + (i / 3 | 0) * 1.2, .82, .10, .10, .03, .03, .06, { skip: 0 }); b.lathe(s * .42, 2.05, .80, [[.02, 0], [.22, .02], [.26, .10], [.22, .18], [.02, .2]], 10); } } Z.sign(b, lod, 0, h + .92, 1.52, .42);
  }
  // 幽冥殿：石座、三層、三重簷；正面兩丈高的銅門關著
  const HK = L.keep, kx = { d: HK.d, s: HK.s, h: HK.h };
  const bx = (b, y, w, h, d) => b.box(0, y, 0, w, h, d, { skip: 12 });
  Z.add(kx.d, kx.s, kx.h, {}, (b, lod) => {                            // 石座、正面階
    const w = HK.w + 5, d = HK.dp + 5, iu = b.nv; if (lod === 3) { b.box(0, -1, 0, w, 3.2, d, { skip: 4 }); b.face([-5, 0, d / 2 + 3.6], [5, 0, d / 2 + 3.6], [5, 2.2, d / 2], [-5, 2.2, d / 2]); for (const s of [-1, 1]) b.box(s * 5.5, -1, d / 2 + 1.8, 1, 3.6, 3.8, { skip: 4 }); for (const x of [-1, 1]) b.box(x * (w / 4 + 2.6), 2.2, d / 2 - .3, w / 2 - 5.6, .95, .4, { skip: 4 }); for (const s of [-1, 1]) b.box(s * (w / 2 - .3), 2.2, 0, .4, .95, d, { skip: 4 }); return; }
    b.mat(M.ASHLAR, C.deep, 1.15).aux(1); b.tbox(0, -.6, 0, w + 1.6, d + 1.6, w, d, 2.0, { skip: 12, a0: .55 }); b.mat(M.STONE, C.pale, .85); b.box(0, 1.38, 0, w + .7, .5, d + .7, { ch: .06, skip: 4 }); b.mat(M.FLAG, C.floor).aux(0); b.box(0, 1.88, 0, w, .34, d, { skip: 4, ch: .03 });
    if (lod < 2) for (let i = 0; i < 12; i++) { const y = 2.2 * (i + 1) / 12, z = d / 2 + 3.6 * (1 - (i + 1) / 12); b.mat(M.STONE, C.floor, .9 + .15 * Z.h2(i, 2)); b.box(0, y - .3, z + .16, 10, .3, .34, { skip: 20 }); } else { b.mat(M.FLAG, C.floor, .75).aux(0); b.face([-5, 0, d / 2 + 3.6], [5, 0, d / 2 + 3.6], [5, 2.2, d / 2], [-5, 2.2, d / 2]); }
    for (const s of [-1, 1]) { b.mat(M.ASHLAR, C.stone).aux(0); b.box(s * 5.5, -.4, d / 2 + 1.8, 1.0, 2.7, 3.8, { skip: 4, ch: .05 }); Z.brazier(b, lod, s * 5.5, 2.3, d / 2 + 2.9, .85); }
    b.mat(M.STONE, C.stone, 1.1); for (const x of [-1, 1]) b.box(x * (w / 4 + 2.6), 2.2, d / 2 - .3, w / 2 - 5.6, .95, .4, { skip: 4, ch: .04 }); for (const s of [-1, 1]) b.box(s * (w / 2 - .3), 2.2, 0, .4, .95, d, { skip: 4, ch: .04 });
  }); for (const s of [-1, 1]) Z.fire(HK.d, HK.s, HK.h, s * 5.5, 2.3, (HK.dp + 5) / 2 + 2.9, .85, { pri: 1 });
  Z.add(kx.d, kx.s, kx.h + 2.2, {}, (b, lod) => {                      // 一層
    const w = HK.w, d = HK.dp, H = 9.4; if (lod === 3) { b.box(0, 0, 0, w, H, d, { skip: 4 }); return; } { const iu = b.nv; b.mat(M.ASHLAR, C.stone, .9).aux(1); bx(b, 0, w, 3.2, d); Z.up(b, iu, 0, 5, .7); } b.mat(M.LACQ, C.lacq); bx(b, 3.2, w - .6, H - 3.2, d - .6); b.mat(M.STONE, C.pale, .85); b.box(0, 3.1, 0, w + .3, .35, d + .3, { ch: .05, skip: 0 });
    Z.four(b, w, d, (W0, z, i) => { const n = Math.round(W0 / 4.4); if (i !== 2) for (let k = 0; k <= n; k++) { const x = -W0 / 2 + W0 * k / n; if (i === 0 && Math.abs(x) < 4) continue; Z.column(b, lod, x * .985, 0, z - .1, H, .42); } if (i === 0) { for (const s of [-1, 1]) Z.windows(b, lod, s > 0 ? 5.0 : -W0 / 2 + .9, s > 0 ? W0 / 2 - .9 : -5.0, 4.0, z - .28, 3.6, 5, {}); } else if (i !== 2) Z.windows(b, lod, -W0 / 2 + 1, W0 / 2 - 1, 4.0, z - .28, 3.6, 7, { dark: .3 }); });
    b.push(0, 0, d / 2); gateK(b, lod); b.pop();
  }); skirt(2.2, { hw: HK.w / 2, hd: HK.dp / 2, ov: 3.6, up: 2.6, cy: 8.5, rh: 2.9, iw: 13.3, id: 8.8 });   // 大頂各自成一件：一件一次寫完，太大會卡一幀
  function skirt(y, o) { for (const q of [{ sides: 1 }, { sides: 2, noRidge: 1, hook: 0 }, { sides: 12, noRidge: 1, hook: 0 }]) Z.add(kx.d, kx.s, kx.h + y, { solid: false }, (b, lod) => Z.roof(b, lod, 'L', Object.assign({ kind: 'skirt' }, o, q))); }   // 腰簷分前、後、兩側三件
  function gateK(b, lod) {                                              // 殿門：石框、銅門兩扇、匾
    const w = 6.2, h = 6.0; b.mat(M.ASHLAR, C.pale, .75).aux(0); for (const s of [-1, 1]) b.tbox(s * (w / 2 + .6), 0, .3, 1.5, 1.7, 1.2, 1.2, h + .4, { skip: 4 }); b.mat(M.STONE, C.pale, .85); b.box(0, h, .3, w + 2.8, .9, 1.5, { ch: .07, skip: 0 }); b.mat(M.DARK, [1, 1, 1]); b.face([-w / 2, 0, .08], [w / 2, 0, .08], [w / 2, h, .08], [-w / 2, h, .08]);
    for (const s of [-1, 1]) { b.mat(M.BRONZE, C.bronze, .62); b.box(s * w / 4, .05, .24, w / 2 - .08, h - .08, .2, { ch: .03, skip: 16 }); if (lod < 2) { b.mat(M.IRON, C.iron, .8); for (const q of [.6, 2.2, 3.8, 5.3]) b.box(s * w / 4, q, .36, w / 2 - .14, .26, .12, { ch: .02, skip: 16 }); if (lod === 0) for (let i = 0; i < 20; i++) b.tbox(s * w / 4 + ((i % 5) - 2) * .52, .73 + (i / 5 | 0) * 1.57, .48, .12, .12, .03, .03, .07, { skip: 0 }); } } Z.sign(b, lod, 0, 3.1, .44, .95); P.textBoard(b, lod, 0, h + 1.0, .75, 4.4, 1.3, 60, C.board, true);
  }
  Z.add(kx.d, kx.s, kx.h + 13.0, {}, (b, lod) => {                     // 二層
    const w = 26, d = 17, H = 7.2; if (lod === 3) { b.box(0, -2, 0, w, H + 2, d, { skip: 4 }); return; } b.mat(M.LACQ, C.lacq); bx(b, -1.6, w, H + 1.6, d); Z.four(b, w, d, (W0, z, i) => { if (i !== 2) Z.windows(b, lod, -W0 / 2 + .8, W0 / 2 - .8, 2.0, z, 3.4, Math.round(W0 / 2.6), { dark: i ? .3 : 0, pat: 2 }); const n = Math.round(W0 / 5); if (i !== 2) for (let k = 0; k <= n; k++) Z.column(b, lod, -W0 / 2 + W0 * k / n, -.6, z - .05, H + .4, .32); }); P.rail && lod < 2 && Z.four(b, w, d, (W0, z) => { b.push(-W0 / 2 - .9, 0, z + .95); P.rail(b, lod, W0 + 1.8, .15, 1.0, C.lacqR); b.pop(); });
  }); skirt(13.0, { hw: 13, hd: 8.5, ov: 3.0, up: 2.3, cy: 6.4, rh: 2.5, iw: 8.8, id: 6.3 });
  Z.add(kx.d, kx.s, kx.h + 21.4, {}, (b, lod) => {                     // 三層與大頂
    const w = 17, d = 12, H = 5.9; if (lod === 3) { b.box(0, -2, 0, w, H + 2, d, { skip: 4 }); P.roof(b, 3, { kind: 'xie', hw: w / 2, hd: d / 2, ov: 2.8, up: 2.2, cy: H, rh: 6.6, rich: true }); return; } b.mat(M.LACQ, C.lacq); bx(b, -1.6, w, H + 1.6, d); Z.four(b, w, d, (W0, z, i) => { if (i !== 2) { Z.windows(b, lod, -W0 / 2 + .7, W0 / 2 - .7, 1.5, z, 3.0, Math.round(W0 / 2.6), { pat: 1 }); for (const s of [-1, 1]) Z.column(b, lod, s * W0 / 2, -.6, z - .05, H + .4, .32); } }); Z.roof(b, lod, 'L', { kind: 'xie', hw: w / 2, hd: d / 2, ov: 2.8, up: 2.2, cy: H, rh: 6.6, hook: 1.05 });
  });
  // 殿前垂幡、輔樓
  for (const x of [-11.5, 11.5]) Z.add(HK.d - HK.dp / 2 - 2.6, HK.s - x, HK.h + 2.2, {}, (b, lod) => Z.banner(b, lod, 0, 8.6, 0, 2.2, 7.6, {}));
  Z.towerAt(52, -17.5, L.top.h, { w: 7, base: 13, st: [[6, 4.4], [4.8, 3.8]], sd: 21, size: 'M' });
  Z.towerAt(71, 25.6, L.top.h, { w: 7.4, base: 17, st: [[6.4, 4.6], [5.2, 4.0]], sd: 37, size: 'M' });
  // 測試步道：壇心 → 登天階 → 上殿臺 → 殿門
  Z.routes = Object.assign(Z.routes || {}, { stair: [[0, 0, 80], [20, 11, 80], [28, 11, 80], [28, 7, 81], [28, -11, 88], [33.4, -11, 88], [33.4, -7, 89], [33.4, 11, 96], [38.6, 11, 96], [38.6, 7, 97], [38.6, -11, 104], [44, -11, 104], [45.4, 2, 104], [50, 2, 106]] });
})();
