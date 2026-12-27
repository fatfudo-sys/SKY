// 99-rz-mz-4-cliff.js — 東崖的懸樓：木樓掛在黑岩上，斜撐吃住岩壁，紅窗朝壇心與獸欄；樓與塔之間拉鐵鏈、掛紅燈。
//   · 圓場左手邊（s > 0）的岩壁高四十公尺，沒有東西就是一片空牆。樓的位置由崖面實際高度取（Z.height 之後的地形），背後埋進岩裡。
//   · 人走不到樓上；樓身有碰撞，御劍可以停在屋面。
(() => {
  'use strict';
  const XX = window.XX, Z = XX && XX.mz, K = XX && XX.qzKit; if (!Z || !Z.gallery) return;
  const C = Z.C, M = K.M, PI = Math.PI, T = Z.L.towers;
  // 一座懸樓：W 寬、D 出挑、H 樓高、n2 上層（0 沒有）；原點在樓板的岩壁側，+z 朝外
  function hang(b, lod, W, D, H, H2) {
    if (lod === 3) { b.box(0, -.4, D / 2 - 1, W, H + .4, D + 2, { skip: 0 }); if (H2) b.box(0, H, D / 2 - 1.6, W * .66, H2, D, { skip: 4 }); return; }
    const far = lod >= 2, i0 = b.nv;
    b.mat(M.LACQ, C.wood, .8); b.box(0, -.42, D / 2 - 1.2, W + .9, .34, D + 3, { ch: .04, skip: far ? 16 : 0 });
    // 斜撐與掛樑：粗料由板緣斜插進岩壁
    const m = far ? 2 : Math.max(3, Math.round(W / 2.2)); for (let i = 0; i < m; i++) { const x = (i / (m - 1) - .5) * (W - .5); b.mat(M.WOOD, C.wood, .75); b.beam([x, -.5, D - .2], [x, -5.2, -1.6], .34, .40, {}); if (!far) { b.beam([x, -.6, D + .35], [x, -.6, -2], .30, .36, { ch: .03 }); b.beam([x, -.5, D * .45], [x, -2.9, -1.4], .22, .26); b.mat(M.IRON, C.iron, .7); b.box(x, -.78, D - .1, .44, .30, .44, { skip: 0 }); } }
    Z.gallery(b, lod, W, D, H, 7);
    for (const s of [-1, 1]) { b.push(s * W / 2, 0, D * .5 - .4, s * PI / 2); Z.windows(b, lod, -D * .42, D * .42, .95, .16, H - 1.5, 2, { pat: 1 }); b.pop(); }
    if (!far) Z.redLamp(b, lod, -W / 2 - .3, -1.15, D + .3, .24, .5); else Z.redLamp(b, lod, -W / 2 - .3, -1.15, D + .3, .26, 0); Z.redLamp(b, lod, W / 2 + .3, -1.15, D + .3, .24, far ? 0 : .5);
    Z.up(b, i0, -5, 1.2, .30);
  }
  // 上層另成一件：一件一口氣寫完，兩層寫在一起要二十毫秒
  function upper(b, lod, W, D, H, H2) { if (lod === 3) return; const w = W * .66, d = D - .6; b.push(0, H + .55, -.9); b.mat(M.LACQ, C.lacq); b.box(0, 0, d / 2 - .4, w, H2 - .3, d, { skip: 12 }); Z.windows(b, lod, -w / 2 + .3, w / 2 - .3, .8, d - .38, H2 - 1.6, Math.max(2, Math.round(w / 1.6)), { pat: 0, dark: .25 }); b.push(0, 0, d / 2 - .4); Z.roof(b, lod, 'S', { kind: 'xie', hw: w / 2, hd: d / 2, cy: H2 - .45, rh: 2.0 }); b.pop(); b.pop(); }
  // [d, s, h, 寬, 出挑, 樓高, 上層, 偏轉]；朝 −s（觀者右手、壇心那一側）
  const HO = [[21, 66.6, 108.5, 8.4, 3.4, 3.5, 3.4, 0], [29.5, 63.6, 117.5, 6.2, 2.9, 3.3, 0, .1], [12, 65.8, 103, 5.8, 2.8, 3.3, 0, -.25]];
  for (const [d, s, h, W, D, H, H2, a] of HO) {
    Z.add(d, s, h, { yaw: PI / 2 + a, noSh: false }, (b, lod) => hang(b, lod, W, D, H, H2)); if (H2) Z.add(d, s, h, { yaw: PI / 2 + a, solid: false }, (b, lod) => upper(b, lod, W, D, H, H2));
    for (const e of [-1, 1]) Z.lamp(d + e * (W / 2 + .3), s - D - .3, h, 0, -1.15, 0, { R: 5, k: .9, h: .34 });
  }
  // 塔與塔、塔與樓之間的鐵鏈：中段掛三盞燈
  const run = (A, B, sag, n) => { const c = [0, 1, 2].map(i => (A[i] + B[i]) / 2), f = q => [-(q[1] - c[1]), q[2] - c[2], -(q[0] - c[0])], a = f(A), e = f(B), at = t => [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (e[2] - a[2]) * t];
    Z.add(c[0], c[1], c[2], { solid: false }, (b, lod) => { if (lod === 3) return; Z.chain(b, Math.max(1, lod), a, e, sag, .10); for (let i = 1; i <= n; i++) { const p = at(i / (n + 1)); Z.redLamp(b, lod, p[0], p[1] - .75, p[2], .26, lod === 2 ? 0 : .35); } });
    for (let i = 1; i <= n; i++) { const p = at(i / (n + 1)); Z.lamp(c[0], c[1], c[2], p[0], p[1] - .75, p[2], { R: 0, k: .9, h: .34 }); } };
  const R = T.ridge, P = T.spur, Q = T.crow; run([R.d, R.s + 2, R.h + 12.4], [Q.d, Q.s - 2.6, Q.h + 8], 2.6, 3); run([Q.d - 2.6, Q.s, Q.h + 8], [P.d + 2.4, P.s, P.h + 9.6], 3.0, 4);
})();
