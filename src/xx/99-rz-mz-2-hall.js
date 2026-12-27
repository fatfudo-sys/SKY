// 99-rz-mz-2-hall.js — 上殿臺與三重簷幽冥殿的外觀（門關著）：鋪地、石座、迴廊、抱廈與巨門、平座、十字脊、脊頂懸燈、輔樓長幡、繫山粗鏈、殿前銅器。
//   · 位置取 XX.mz.L；零件在 99-rz-mz-0-kit.js。區域座標 +x = 觀者右手（西，s 減少），+z = 朝壇心。
//   · 遠級（lod 2）是低畫質與截圖距離主要看到的樣子：窗仍一格一格、明暗不一，屋簷有鉤、有簷燈。大件拆開寫，一件不超過約一萬三千面。
(() => {
  'use strict';
  const XX = window.XX, Z = XX && XX.mz, K = XX && XX.qzKit; if (!Z || !Z.wall) return;
  const L = Z.L, C = Z.C, M = K.M, P = K.parts, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, h2 = Z.h2, STR = K.STR;
  const H0 = L.keep, D0 = H0.d, S0 = H0.s, Y0 = H0.h, W1 = H0.w, D1 = H0.dp, PL = 2.2;      // PL 石座高
  // 殿身的色：近黑的漆，紅只留在窗、布、椽底
  const lac = [.30, .62, .66], col = [.40, .36, .36], beam = [.34, .42, .42], raft = [.50, .27, .25], brz = [.62, .54, .44], stn = C.stone.map(v => v * .80), dep = C.deep.map(v => v * .92), pal = C.pale.map(v => v * .74), RED = [1, .30, .15];
  const hall = (y, o, fn) => Z.add(D0, S0, Y0 + y, o || {}, fn), lampAt = (x, y, z, o) => Z.lamp(D0, S0, Y0, x, y, z, o);
  // 朝下的面（簷底、天花）烘上窗裡透出來的紅光
  const soffit = (b, i0, k) => { for (let i = i0; i < b.nv; i++) { const o = i * STR, n = 1 - (Math.abs(b.i8[o + 12]) + Math.abs(b.i8[o + 13])) / 127; if (n < -.25) b.u8[o + 25] = Math.max(b.u8[o + 25], k * 255 * (.55 + .45 * h2(i >> 2, 5))); } };
  // 窗帶：每格分上下兩截，燈有亮有暗有熄的；遠級也畫中梃與橫檔
  function win(b, lod, x0, x1, y, z, h, n, o) {
    if (lod === 3) return; o = o || {}; const w = (x1 - x0) / n, hl = h * .68, t = lod === 2 ? .17 : .22, sd = o.sd || 0, wc = [.26, .22, .22], put = (x, yy, ww, hh, d) => { if (lod === 2) b.face([x - ww / 2, yy, z + d], [x + ww / 2, yy, z + d], [x + ww / 2, yy + hh, z + d], [x - ww / 2, yy + hh, z + d]); else b.box(x, yy, z + d / 2, ww, hh, d, { ch: .02, skip: 16 }); };
    for (let i = 0; i < n; i++) { const r = h2(i * 3 + sd, 17 + sd), q = h2(i + sd * 5, 3), k = (r < .12 ? .08 : r < .34 ? .46 : .80 + .20 * q) * (o.k || 1), xa = x0 + i * w + t / 2; P.lattice(b, lod, xa, y, z, w - t, hl, o.pat === undefined ? 2 : o.pat, wc, k, { m: M.LACQ }); P.lattice(b, lod, xa, y + hl + .12, z, w - t, h - hl - .12, 0, wc, k * .82, { m: M.LACQ }); }
    b.mat(M.LACQ, beam); for (let i = 0; i <= n; i++) put(x0 + i * w, y - .1, t, h + .2, .20); for (let i = 0; i < n; i++) put(x0 + (i + .5) * w, y, .09, hl, .11); put((x0 + x1) / 2, y + hl, x1 - x0, .13, .17); put((x0 + x1) / 2, y - .26, x1 - x0 + .2, .26, .30); put((x0 + x1) / 2, y + h, x1 - x0 + .2, .26, .26);
  }
  // 漆柱：石礎、銅箍；遠級一根方料
  function post(b, lod, x, y, z, h, r) { if (lod === 3) { b.box(x, y, z, r * 1.7, h, r * 1.7, { skip: 12 }); return; } P.column(b, lod, x, y, z, h, r, col, { m: M.LACQ }); if (lod < 2) { b.mat(M.BRONZE, brz, .6); for (const q of [.10, .86]) b.lathe(x, y + h * q, z, [[r * 1.03, 0], [r * 1.12, .05], [r * 1.12, .26], [r * 1.03, .31]], lod ? 6 : 12); } }
  // 額枋與斗栱一列（簷下）
  function brackets(b, lod, x0, x1, y, z, n, s, lo) {
    if (lod === 3) return; const X = (x0 + x1) / 2; b.mat(M.LACQ, beam); b.box(X, y - .62, z, x1 - x0 + .5, .46, .40, { ch: .03, skip: 0 }); b.mat(M.BRONZE, brz, .42); if (lod < 2) b.box(X, y - .46, z + .21, x1 - x0 + .3, .13, .03, { skip: 16 }); b.mat(M.LACQ, col); b.box(X, y - .14, z, x1 - x0 + .6, .16, .54, { skip: 0 });
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; if (lod < 2) P.dougong(b, lo ? 1 : lod, x, y, z + .12, s || 1, raft); else { b.mat(M.LACQ, raft); b.tbox(x, y, z + .2, .3, .3, 1.0, .9, .62, { skip: 28 }); } }
  }
  // 平座：斗栱托著的外廊與黑欄杆
  function deck(b, lod, w, d, out) {
    if (lod === 3) { b.box(0, -.3, 0, w + out * 2, .3, d + out * 2, { skip: 0 }); return; } const iu = b.nv; b.mat(M.LACQ, beam); b.box(0, -.34, 0, w + out * 2, .34, d + out * 2, { ch: .04, skip: 0 }); soffit(b, iu, .30); b.mat(M.BRONZE, brz, .42);
    Z.four(b, w, d, (q, z, i) => { if (i === 2 && lod === 2) return; if (lod < 2) for (let k = 0, n = Math.round(q / 2.2); k <= n; k++) { const x = -q / 2 + q * k / n; b.mat(M.LACQ, raft); b.tbox(x, -1.0, z + out * .45, .22, .4, .30, out * 1.3, .66, { skip: 8 }); } b.push(-q / 2 - out + .1, 0, z + out - .12); P.rail(b, lod, q + out * 2 - .2, 0, 1.05, beam, { m: M.LACQ }); b.pop(); });
  }
  const roofs = (y, o, hook) => { for (const q of [{ sides: 1, hook }, { sides: 2, noRidge: 1, hook: 0 }, { sides: 12, noRidge: 1, hook: 0 }]) hall(y, q.sides === 1 ? {} : { solid: false }, (b, lod) => { if (lod === 3) { P.roof(b, 3, Object.assign({ kind: 'skirt', rich: true, bend: 1 }, o)); return; } const iu = b.nv; Z.roof(b, lod, 'L', Object.assign({ kind: 'skirt', wood: raft, raft }, o, q)); soffit(b, iu, lod === 2 ? .26 : .30); }); };   // 腰簷分前、後、兩側三件

  // ---- 上殿臺鋪地：大石板、正中一道暗紅石的御道、殿前低欄墩 ----
  { const T = L.top, x0 = -(T.s1 - S0) + .6, x1 = -(T.s0 - S0) - 3.4, zf = D0 - 41.9, zb = -14, nx = 4; for (let i = 0; i < nx; i++) for (let j = 0; j < 2; j++) { const xa = x0 + (x1 - x0) * i / nx, xb = x0 + (x1 - x0) * (i + 1) / nx, za = j ? 13.4 : zb, zc = j ? zf : 13.4; if (!j && (i === 1 || i === 2)) continue; hall(0, { noSh: true, solid: false }, (b, lod) => { const st = lod === 2 ? 1 : 2, w = (xb - xa) / st; for (let k = 0; k < st; k++) { b.mat(M.FLAG, C.floor, .86 + .12 * h2(i * 2 + k, j)).aux(0); b.seed(40); b.face([xa + k * w, .055, zc], [xa + (k + 1) * w, .055, zc], [xa + (k + 1) * w, .055, za], [xa + k * w, .055, za], xa + k * w + 60, 30 - zc); } if (j && lod < 2) { b.mat(M.STONE, dep, 1.1); b.face([xa, .065, za + .55], [xb, .065, za + .55], [xb, .065, za + .2], [xa, .065, za + .2]); } }); }
    hall(0, { noSh: true, solid: false }, (b, lod) => { b.mat(M.STONE, [.40, .24, .25], .9).aux(1); b.seed(3); b.face([-2.6, .07, zf], [2.6, .07, zf], [2.6, .07, 15], [-2.6, .07, 15]); b.mat(M.BRONZE, brz, .4); for (const s of [-1, 1]) b.face([s * 2.75 - .12, .075, zf], [s * 2.75 + .12, .075, zf], [s * 2.75 + .12, .075, 15], [s * 2.75 - .12, .075, 15]); }); }

  // ---- 石座：束腰、角獸首、正面十二級階 ----
  const zF = D1 / 2 + 2.6, zP = D1 / 2 + 4.6, zS = zP + 3.0, SX = 6.4;               // 座前緣、抱廈前緣、階腳；階半寬
  hall(0, {}, (b, lod) => {
    const w = W1 + 5, d = D1 + 5.2, cx = W1 / 4 + SX / 2 + 1.25 + .6; if (lod === 3) { b.box(0, -1, 0, w, 3.2, d, { skip: 4 }); b.box(0, -1, (zF + zP) / 2, SX * 2 + 2.4, 3.2, zP - zF, { skip: 4 }); b.face([-SX, 0, zS], [SX, 0, zS], [SX, PL, zP], [-SX, PL, zP]); for (const s of [-1, 1]) { b.box(s * (SX + .6), -1, zP + 1.5, 1.2, 3.7, 3.2, { skip: 4 }); b.box(s * (SX + 1.0), PL, (zF + zP) / 2, .4, .95, zP - zF, { skip: 4 }); b.box(s * (SX + 1.2 + w / 2) / 2, PL, zF - .25, w / 2 - SX - 1.2, .95, .4, { skip: 4 }); b.box(s * (w / 2 - .3), PL, 0, .4, .95, d, { skip: 4 }); } return; }
    const iu = b.nv; b.mat(M.ASHLAR, dep, 1.15).aux(1); b.tbox(0, -.6, 0, w + 1.4, d + 1.4, w, d, 1.5, { skip: 12, a0: .55 }); b.mat(M.ASHLAR, dep, .95).aux(2); b.box(0, .9, 0, w - .5, .7, d - .5, { skip: 12 }); b.mat(M.STONE, pal, .8); b.box(0, .72, 0, w + .5, .28, d + .5, { ch: .06, skip: 4 }); b.box(0, 1.50, 0, w + .5, .34, d + .5, { ch: .06, skip: 0 }); b.mat(M.FLAG, C.floor).aux(0); b.box(0, 1.84, 0, w, .36, d, { skip: 4, ch: .03 });
    b.mat(M.ASHLAR, dep, 1.15).aux(1); b.box(0, -.6, (zF + zP) / 2, SX * 2 + 2.4, 2.44, zP - zF, { skip: 20 }); b.mat(M.FLAG, C.floor).aux(0); b.box(0, 1.84, (zF + zP) / 2, SX * 2 + 2.6, .36, zP - zF + .1, { skip: 20, ch: .03 });
    if (lod < 2) for (let i = 0; i < 12; i++) { const y = PL * (i + 1) / 12, z = zP + 3.0 * (1 - (i + 1) / 12); b.mat(M.STONE, C.floor, .9 + .15 * h2(i, 2)); b.box(0, y - .3, z + .14, SX * 2, .3, .30, { skip: 20 }); } else for (let i = 0; i < 6; i++) { const y = PL * (i + 1) / 6, z = zP + 3.0 * (1 - (i + 1) / 6); b.mat(M.STONE, C.floor, i & 1 ? .8 : .95); b.box(0, y - .5, z + .28, SX * 2, .5, .56, { skip: 23 }); }
    for (const s of [-1, 1]) { b.mat(M.ASHLAR, stn).aux(0); b.box(s * (SX + .6), -.4, zP + 1.5, 1.2, 3.0, 3.2, { skip: 4, ch: .05 }); b.mat(M.STONE, pal, .8); b.box(s * (SX + .6), 2.6, zP + 1.5, 1.5, .24, 3.5, { ch: .05, skip: 0 }); Z.brazier(b, lod, s * (SX + .6), 2.8, zP + 2.2, .95); }
    const rail = (xa, za, xb, zb) => { const L0 = Math.hypot(xb - xa, zb - za), n = Math.max(1, Math.round(L0 / 2.4)), yaw = Math.atan2(-(zb - za), xb - xa); b.push(xa, PL, za, yaw); b.mat(M.ASHLAR, stn, 1.05).aux(0); b.box(L0 / 2, 0, 0, L0, .62, .30, { skip: 4 }); b.mat(M.STONE, pal, .82); b.box(L0 / 2, .62, 0, L0, .16, .44, { ch: .03, skip: 4 }); for (let i = 0; i <= n; i++) { const x = L0 * i / n; b.box(x, 0, 0, .42, 1.0, .46, { ch: .04 }); b.tbox(x, 1.0, 0, .30, .34, .03, .03, .42, { skip: 0 }); } b.pop(); };
    for (const s of [-1, 1]) { rail(s * (SX + 1.0), zF - .25, s * (w / 2 - .3), zF - .25); rail(s * (SX + 1.0), zP - .1, s * (SX + 1.0), zF - .25); rail(s * (w / 2 - .3), zF - .25, s * (w / 2 - .3), -d / 2 + .3); } Z.up(b, iu, -.5, 3.0, .30);
    if (lod < 2) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.mat(M.BRONZE, brz, .55); b.push(sx * w / 2, 1.55, sz * d / 2, Math.atan2(sx, sz)); b.tbox(0, -.2, .3, .5, .7, .34, .5, .6, { skip: 0 }); b.beam([0, .05, .5], [0, -.05, 1.15], .36, .30, { w1: .20, h1: .16 }); for (const e of [-1, 1]) Z.horn(b, lod, [e * .16, .3, .3], e * .6, .8, .5, brz); b.pop(); }
  }); for (const s of [-1, 1]) Z.fire(D0, S0, Y0, s * (SX + .6), 2.8, zP + 2.2, .95, { pri: 1, k: .62, R: 7 });

  // ---- 一層：石牆腳、窗、迴廊柱 ----
  const w1 = W1 - 3.2, d1 = D1 - 3.2, Hc = 8.0;
  hall(PL, {}, (b, lod) => {
    if (lod === 3) { b.box(0, 0, 0, w1, 9, d1, { skip: 4 }); return; } const iu = b.nv; b.mat(M.ASHLAR, stn, .82).aux(1); b.tbox(0, 0, 0, w1 + .7, d1 + .7, w1 + .1, d1 + .1, 2.6, { skip: 12, a0: .6 }); b.mat(M.STONE, pal, .8); b.box(0, 2.55, 0, w1 + .5, .34, d1 + .5, { ch: .05, skip: 0 }); Z.up(b, iu, 0, 4.4, .55);
    b.mat(M.LACQ, lac); b.box(0, 2.8, 0, w1 - .4, Hc - 1.2, d1 - .4, { skip: 12 });
    Z.four(b, w1, d1, (q, z, i) => { if (i === 2) { win(b, lod, -q / 2 + 3, q / 2 - 3, 3.3, z - .18, 3.3, 5, { k: .5, sd: 9 }); return; } if (i) win(b, lod, -q / 2 + .9, q / 2 - .9, 3.2, z - .18, 3.7, 6, { sd: 20 + i, k: .8 }); else for (const s of [-1, 1]) win(b, lod, s > 0 ? 4.9 : -q / 2 + .8, s > 0 ? q / 2 - .8 : -4.9, 3.2, z - .18, 3.7, 4, { sd: s + 4 }); });
  });
  for (const f of [0, 1]) hall(PL, {}, (b, lod) => {                    // 迴廊：柱、額枋、斗栱、廊頂天花；前後（含側）兩件
    if (lod < 3 && f) { const iu = b.nv; b.mat(M.PLANK, raft, .8); b.box(0, Hc - .02, 0, W1 + .4, .08, D1 + .4, { skip: 56 }); soffit(b, iu, .26); }
    Z.four(b, W1 - .9, D1 - .9, (q, z, i) => { if (f ? i === 0 : i !== 0) return; if (i === 2 && lod === 2) return; const n = Math.round(q / 4.2); for (let k = 0; k <= n; k++) { const x = -q / 2 + q * k / n; if (k === n && i !== 0 || i === 0 && Math.abs(x) < 5) continue; post(b, lod, x, 0, z, Hc, .36); } if (i === 0) for (const s of [-1, 1]) brackets(b, lod, s > 0 ? 6.4 : -q / 2, s > 0 ? q / 2 : -6.4, Hc + .05, z, 5, .95); else brackets(b, lod, -q / 2, q / 2, Hc + .05, z, i === 2 ? 8 : 9, .95, 1); });
  });
  roofs(PL, { hw: W1 / 2 - .45, hd: D1 / 2 - .45, ov: 3.3, up: 3.0, cy: 7.75, rh: 4.3, iw: 13.4, id: 8.9 }, 1.1);

  // ---- 抱廈：兩根繞鏈的銅黑巨柱、橫枋、匾、正面山花掛宗徽 ----
  const zc = zP - .9, Hp = 8.6;
  hall(PL, {}, (b, lod) => {
    const X = 5.7; if (lod === 3) { for (const s of [-1, 1]) b.box(s * X, 0, zc, 1.6, Hp, 1.6, { skip: 4 }); return; } const n = lod ? 8 : 18;
    for (const s of [-1, 1]) { b.mat(M.ASHLAR, stn).aux(2); b.tbox(s * X, 0, zc, 1.9, 1.9, 1.5, 1.5, .9, { skip: 4, a0: .7 }); b.mat(M.BRONZE, brz, .5); if (lod === 2) { b.mat(M.LACQ, col); b.box(s * X, .9, zc, 1.05, Hp - .9, 1.05, { skip: 12 }); b.mat(M.BRONZE, brz, .55); for (const q of [.9, 4.4, 7.4]) b.box(s * X, q, zc, 1.3, .4, 1.3, { skip: 0 }); b.mat(M.IRON, C.iron); for (let k = 0; k < 6; k++) b.box(s * X, 1.6 + k * .95, zc, 1.22, .16, 1.22, { skip: 0 }); } else {
        b.lathe(s * X, .9, zc, [[.86, 0], [.90, .16], [.74, .40], [.64, .55]], n); b.mat(M.LACQ, col); b.pole([s * X, 1.4, zc], [s * X, Hp, zc], .62, .54, n, 0); b.mat(M.BRONZE, brz, .55); for (const q of [4.3, 7.5]) b.lathe(s * X, q, zc, [[.60, 0], [.70, .06], [.70, .42], [.60, .48]], n);
        const at = t => { const a = t * TAU * 3.2 * s, r = .76 - .07 * t; return [s * X + cos(a) * r, 1.7 + t * 5.6, zc + sin(a) * r]; }, m = lod ? 34 : 84; b.mat(M.IRON, C.iron, .9); for (let k = 0; k < m; k++) { const p = at(k / m), q = at((k + 1) / m), v = [p[0] - s * X, 0, p[2] - zc]; b.beam(p, q, lod ? .13 : k & 1 ? .09 : .24, lod ? .15 : k & 1 ? .24 : .09, { up: v, noCap: 1 }); } } }
    // 橫枋兩重、匾、天花
    b.mat(M.LACQ, beam); b.box(0, 6.6, zc, X * 2, .55, .55, { ch: .04, skip: 0 }); b.box(0, 8.0, zc, X * 2 + 2.0, .80, .72, { ch: .05, skip: 0 }); b.mat(M.BRONZE, brz, .5); if (lod < 2) { for (const y of [8.12, 8.58]) b.box(0, y, zc + .37, X * 2 + 1.8, .08, .04, { skip: 16 }); for (let k = 0; k < 11; k++) b.tbox(-5.5 + k * 1.1, 8.33, zc + .37, .26, .26, .10, .10, .01, { skip: 4 }); } for (const s of [-1, 1]) { b.mat(M.LACQ, beam); b.box(s * X, 7.2, (zc + d1 / 2) / 2, .5, .8, zc - d1 / 2, { ch: .04, skip: 0 }); }
    { const iu = b.nv; b.mat(M.PLANK, raft, .8); b.box(0, 7.98, (zc + d1 / 2) / 2, X * 2, .06, zc - d1 / 2, { skip: 56 }); soffit(b, iu, .34); if (lod < 2) { b.mat(M.LACQ, beam); for (let k = 1; k < 7; k++) b.box(-X + X * 2 * k / 7, 7.80, (zc + d1 / 2) / 2, .18, .2, zc - d1 / 2, { skip: 8 }); for (const q of [.33, .67]) b.box(0, 7.80, d1 / 2 + (zc - d1 / 2) * q, X * 2, .2, .18, { skip: 8 }); } }
    brackets(b, lod, -X - .4, X + .4, 8.95, zc, 7, 1.05); b.push(0, 6.86, zc + .62, 0, .14); P.textBoard(b, lod, 0, 0, 0, 5.4, 1.75, 60, C.board, true, { fc: [.55, .40, .26] }); b.pop();
    for (const s of [-1, 1]) Z.redLamp(b, lod, s * 3.6, 5.6, zc, .44, .5);
  }); for (const s of [-1, 1]) lampAt(s * 3.6, PL + 5.6, zc, { R: 8.5, k: .55, h: .46, c: RED, pri: 1 });
  hall(PL, {}, (b, lod) => {                              // 抱廈頂：山面朝前
    b.push(0, 0, (zc + 7) / 2, -PI / 2); const iu = b.nv, R = Z.roof(b, lod, 'M', { kind: 'xie', hw: (zc - 7) / 2, hd: 6.2, ov: 1.9, up: 2.1, cy: 9.55, rh: 6.0, tc: .34, hook: 1.15, wood: raft, raft, gtint: [.30, .24, .24], barge: beam, noSpike: 1 }); if (lod === 3) { b.pop(); return; } soffit(b, iu, .30); b.pop(); const xg = Math.max(R.ew - R.ed * .34, R.hw * .35); b.push(0, R.yE + R.rh * .47, (zc + 7) / 2 + xg + .16); Z.sign(b, lod, 0, 0, 0, 1.25); b.pop();
  }); lampAt(0, PL + 11.2, zc + 1.2, { R: 5, k: .5, h: .55, c: [1, .22, .08], pri: 1 });
  // 殿門：石框、兩扇包銅鐵門，門縫透光
  hall(PL, {}, (b, lod) => {
    const w = 6.6, h = 6.2, z = d1 / 2; if (lod === 3) { for (const s of [-1, 1]) b.box(s * (w / 2 + .65), 0, z + .4, 1.5, h + .8, 1.4, { skip: 4 }); b.box(0, 0, z + .2, w, h, .7, { skip: 4 }); return; } const iu = b.nv; b.mat(M.ASHLAR, pal, .68).aux(0); for (const s of [-1, 1]) b.tbox(s * (w / 2 + .65), 0, z + .4, 1.6, 1.5, 1.3, 1.1, h + .3, { skip: 4 }); b.mat(M.STONE, pal, .8); b.box(0, h, z + .4, w + 2.9, .8, 1.4, { ch: .07, skip: 0 }); Z.up(b, iu, 0, 7, .5); b.mat(M.GLOW, [.9, .12, .04]).aux(0); b.face([-.05, .2, z + .30], [.05, .2, z + .30], [.05, h - .1, z + .30], [-.05, h - .1, z + .30]); b.face([-w / 2, .02, z + .30], [w / 2, .02, z + .30], [w / 2, .10, z + .30], [-w / 2, .10, z + .30]);
    for (const s of [-1, 1]) { b.mat(M.IRON, C.iron, .75); b.box(s * (w / 4 + .02), .1, z + .36, w / 2 - .1, h - .12, .24, { ch: .03, skip: 16 }); b.mat(M.BRONZE, brz, .62); for (const q of [.35, 2.1, 3.85, 5.5]) b.box(s * (w / 4 + .02), q, z + .50, w / 2 - .16, .34, .10, { ch: .02, skip: 16 }); for (const x of [.42, w / 2 - .28]) b.box(s * x, .2, z + .49, .22, h - .3, .08, { ch: .02, skip: 16 }); if (lod < 2) { b.mat(M.BRONZE, brz, .8); for (let i = 0; i < 24; i++) b.tbox(s * (.62 + (i % 4) * .62), .98 + Math.floor(i / 4) % 2 * .62 + Math.floor(i / 8) * 1.75, z + .48, .24, .24, .04, .04, .14, { skip: 0 }); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, e = (k + 1) / 10 * TAU; b.pole([s * .95 + sin(a) * .34, 2.75 + cos(a) * .34, z + .64], [s * .95 + sin(e) * .34, 2.75 + cos(e) * .34, z + .64], .05, .05, lod ? 4 : 7, 0); } } }
  });

  // ---- 二層：平座、窗、柱 ----
  const y2 = 14.7, w2 = 23.6, d2 = 14.6;
  hall(y2, {}, (b, lod) => {
    if (lod === 3) { b.box(0, -3, 0, w2, 9, d2, { skip: 4 }); b.box(0, -.3, 0, w2 + 2.8, .3, d2 + 2.8, { skip: 0 }); return; } { const iu = b.nv; b.mat(M.LACQ, lac); b.box(0, -2, 0, w2, 7.4, d2, { skip: 12 }); Z.up(b, iu, -1, 5.4, .5); } deck(b, lod, w2, d2, 1.4);
    Z.four(b, w2, d2, (q, z, i) => { if (i === 2) { if (lod < 2) win(b, lod, -q / 2 + 2, q / 2 - 2, .8, z, 2.6, 6, { k: .5, sd: 31 }); return; } win(b, lod, -q / 2 + .5, q / 2 - .5, .75, z, 2.75, i ? 5 : 9, { sd: 40 + i, k: i ? .8 : 1 }); const n = i ? 3 : 5; for (let k = 0; k <= n; k++) post(b, lod, -q / 2 + q * k / n, 0, z + .28, 4.3, .24); brackets(b, lod, -q / 2 - .2, q / 2 + .2, 4.05, z + .25, i ? 6 : 10, .8, 1); });
  }); roofs(y2, { hw: w2 / 2, hd: d2 / 2, ov: 3.5, up: 2.7, cy: 4.0, rh: 3.7, iw: 8.6, id: 5.9 }, 1.05);

  // ---- 三層：十字脊大頂 ----
  const y3 = 22.6, w3 = 15.6, d3 = 10.4;
  hall(y3, {}, (b, lod) => {
    if (lod === 3) { b.box(0, -3, 0, w3, 8, d3, { skip: 4 }); P.roof(b, 3, { kind: 'xie', hw: w3 / 2, hd: d3 / 2, ov: 2.9, up: 2.4, cy: 4.2, rh: 6.6, rich: true }); return; } { const iu = b.nv; b.mat(M.LACQ, lac); b.box(0, -1.6, 0, w3, 6.2, d3, { skip: 12 }); Z.up(b, iu, -1, 4.6, .5); } deck(b, lod, w3, d3, .9);
    Z.four(b, w3, d3, (q, z, i) => { if (i !== 2 || lod < 2) win(b, lod, -q / 2 + .5, q / 2 - .5, .7, z, 2.4, i & 1 ? 4 : 6, { sd: 60 + i, k: i ? .8 : 1, pat: 2 }); if (i === 2) return; for (const s of [-1, 1]) post(b, lod, s * q / 2, 0, z, 4, .26); brackets(b, lod, -q / 2 - .2, q / 2 + .2, 3.7, z + .2, i ? 4 : 7, .75, 1); });
  });
  hall(y3, { solid: false }, (b, lod) => { const iu = b.nv; Z.roof(b, lod, 'L', { kind: 'xie', hw: w3 / 2, hd: d3 / 2, ov: 2.9, up: 2.5, cy: 3.95, rh: 6.8, hook: 1.1, wood: raft, raft, gtint: [.30, .24, .24], barge: beam, noSpike: 1 }); soffit(b, iu, lod === 2 ? .26 : .30); });
  hall(y3, { solid: false }, (b, lod) => { b.push(0, 0, 0, -PI / 2); const R = Z.roof(b, lod, 'M', { kind: 'gable', hw: d3 / 2 + 1.0, hd: 2.9, ov: 1.5, ovx: 1.2, up: 0, cy: 5.0, rh: 4.4, hook: 0, wood: raft, raft, barge: beam, gable: { m: M.PLANK, c: [.34, .26, .26] } }); b.pop(); for (const s of [-1, 1]) { if (s < 0 && lod === 2) continue; b.push(0, 5.0, s * (d3 / 2 + 1.04), s > 0 ? 0 : PI); Z.sign(b, lod, 0, 1.55, .05, .85); Z.horn(b, lod, [0, R.top - 5.0 + .25, 1.0], 0, 1, 2.0); b.pop(); } });
  // 脊頂：鐵圈裡倒懸的一盞燈，圈外三根鉤
  hall(y3 + 10.4, { solid: false }, (b, lod) => {
    if (lod === 3) return; const R = 1.45, y = 2.9, n = lod === 2 ? 10 : lod ? 16 : 28, I = lod === 2 ? .20 : .16; b.mat(M.IRON, C.iron, .7); b.tbox(0, 0, 0, .9, .9, .28, .28, y - R + .1, { skip: 12 }); for (let i = 0; i < n; i++) { const a = i / n * TAU, e = (i + 1) / n * TAU; b.beam([sin(a) * R, y - cos(a) * R, 0], [sin(e) * R, y - cos(e) * R, 0], I, I * 1.5, { up: [0, 0, 1], noCap: 1 }); }
    for (const s of [-1, 1]) { Z.horn(b, lod, [s * R * .95, y - .3, 0], s, 0, 1.5); Z.horn(b, lod, [s * R * .6, y + R * .75, 0], s, 0, 1.0); } b.tbox(0, y + R, 0, .26, .26, .02, .02, 1.7, { skip: 0 });
    b.push(0, y, 0); for (const f of [0, PI]) { b.push(0, 0, 0, f); Z.emblem(b, lod, (p, q) => [p * .95, q * .82 + .2, .04], brz, [1, .16, .05], M.BRONZE); b.pop(); } b.mat(M.GLOW, [1, .20, .06]).aux(0); b.lathe(0, -.52, 0, [[.02, 0], [.17, .16], [.10, .38], [0, .56]], lod === 2 ? 4 : 8); b.pop();
  }); lampAt(0, y3 + 10.4 + 2.75, 0, { R: 0, k: 1, h: 1.0, c: [1, .20, .07], pri: 1 });

  // ---- 簷燈：三層簷角與前簷，遠處也看得見一串紅點 ----
  { const E = []; for (const [y, X, zz, n] of [[PL + 6.5, W1 / 2 + 1.7, D1 / 2 + 1.7, 0], [y2 + 3.0, w2 / 2 + 2.3, d2 / 2 + 2.3, 4], [y3 + 2.9, w3 / 2 + 1.8, d3 / 2 + 1.8, 2]]) { for (const s of [-1, 1]) { E.push([s * X, y + .7, zz], [s * X, y + .7, -zz]); for (let k = 0; k < n; k++) if (k < n / 2) E.push([s * X * (2 * k + 1) / (n + 1), y, zz]); } } for (const s of [-1, 1]) for (const x of [9.6, 13.7]) E.push([s * x, PL + 6.4, D1 / 2 + 1.4]);
    hall(0, { solid: false, noSh: true }, (b, lod) => { for (const e of E) if (lod < 2 || e[2] > 0) Z.redLamp(b, lod, e[0], e[1], e[2], lod === 2 ? .34 : .30, .9); }); E.forEach((e, i) => { if (e[2] > 0) lampAt(e[0], e[1], e[2], { R: 5, k: .42, h: .36, c: RED, pri: i % 3 === 0 ? 1 : 0 }); }); }

  // ---- 垂幡：迴廊外側兩幅、輔樓各一幅長的 ----
  for (const x of [-11.7, 11.7]) hall(PL, { solid: false }, (b, lod) => Z.banner(b, lod, x, 7.2, D1 / 2 + .62, 2.6, 6.2, { tear: .26 }));
  const TA = [[52, -17.5, { w: 7, base: 13, st: [[6, 4.4], [4.8, 3.8]], sd: 21, size: 'M' }], [71, 25.6, { w: 7.4, base: 17, st: [[6.4, 4.6], [5.2, 4.0]], sd: 37, size: 'M' }]];
  for (const [d, s, o] of TA) { Z.towerAt(d, s, L.top.h, o); const y = o.base - .7, z = o.st[0][0] / 2 + .95; Z.add(d, s, L.top.h, { solid: false }, (b, lod) => { if (lod < 2) { b.mat(M.IRON, C.iron, .8); for (const e of [-1, 1]) b.beam([e * 1.1, y + .05, z - 1.1], [e * 1.1, y + .05, z], .12, .16); } Z.banner(b, lod, 0, y, z, 2.8, y - 2.2, { at: .20, tear: .34 }); }); Z.lamp(d, s, L.top.h, 0, o.base - 1.6, z + .5, { R: 8, k: .5, h: 0, c: RED }); for (const e of [-1, 1]) Z.lamp(d, s, L.top.h, e * (o.st[0][0] / 2 + 1.0), o.base + 2.6, o.st[0][0] / 2 + 1.0, { R: 5, k: .4, h: .32, c: RED }); }

  // ---- 粗鏈：從二層平座的角、大頂後緣繫到殿後黑峰，另兩條拉到輔樓 ----
  { const CH = [[[w2 / 2 + 1.2, y2 - .2, -d2 / 2 - 1], [18.5, 30, -21], 3.4], [[-w2 / 2 - 1.2, y2 - .2, -d2 / 2 - 1], [-19, 33, -21], 3.8], [[w3 / 2 + .5, y3 + .2, 2], [19.2, 16.2, 9.6], 1.6], [[-w3 / 2 - .5, y3 + .2, 0], [-22, 21, -4.6], 2.0]]; for (const [A, B, g] of CH) hall(0, { solid: false }, (b, lod) => { if (lod === 3) return; const m = [(A[0] + B[0]) / 2, 0, (A[2] + B[2]) / 2]; Z.chain(b, lod, A, B, g, .17); b.mat(M.IRON, C.iron, .8); b.box(A[0], A[1] - .4, A[2], .7, .8, .7, { ch: .05, skip: 0 }); }); }

  // ---- 殿前銅器：兩座三足大鼎（炭火）、兩口水缸、四竿黑幡、臺緣燈 ----
  function ding(b, lod) {
    if (lod === 3) { b.box(0, 0, 0, 1.9, 2.3, 1.9, { skip: 4 }); return; } b.mat(M.ASHLAR, stn).aux(0); b.tbox(0, -.2, 0, 2.6, 2.6, 2.3, 2.3, .6, { a0: .6 }); const n = lod === 2 ? 6 : lod ? 10 : 20; b.mat(M.IRON, [.62, .58, .54], .8); b.lathe(0, 1.0, 0, [[.25, 0], [.72, .10], [.94, .42], [.90, .86], [1.0, .96], [1.0, 1.08], [.84, 1.08], [.78, .92], [0, .84]], n); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .5, x = sin(a), z = cos(a); b.beam([x * .62, 1.25, z * .62], [x * .80, .38, z * .80], .30, .34, { w1: .17, h1: .19 }); } for (const s of [-1, 1]) { b.box(s * .86, 2.0, -.24, .16, .62, .14, { skip: 0 }); b.box(s * .86, 2.0, .24, .16, .62, .14, { skip: 0 }); b.box(s * .86, 2.55, 0, .18, .16, .62, { ch: .02, skip: 0 }); } if (lod < 2) { b.mat(M.BRONZE, brz, .9); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = sin(a), z = cos(a); b.tbox(x * .93, 1.48, z * .93, .16, .16, .10, .10, .26, { skip: 0 }); } }
    b.mat(M.GLOW, [1, .20, .05]).aux(0); b.lathe(0, 1.90, 0, [[.74, 0], [.4, .09], [0, .12]], lod === 2 ? 5 : 9);
  }
  function vat(b, lod) { if (lod === 3) { b.box(0, 0, 0, 1.5, 1.3, 1.5, { skip: 4 }); return; } b.mat(M.STONE, dep, 1.2); b.box(0, -.2, 0, 1.5, .42, 1.5, { ch: .04 }); b.mat(M.IRON, C.iron, .9); b.lathe(0, .2, 0, [[.50, 0], [.80, .35], [.86, .75], [.80, 1.0], [.90, 1.08], [.90, 1.18], [.76, 1.16], [.74, .96]], lod === 2 ? 6 : lod ? 9 : 18); b.mat(M.DARK, [1, 1, 1]); b.lathe(0, 1.10, 0, [[.76, 0], [0, .01]], lod === 2 ? 6 : 10); if (lod < 2) for (const s of [-1, 1]) for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, e = (k + 1) / 8 * TAU; b.mat(M.BRONZE, brz, .7); b.pole([s * .92, .72 + cos(a) * .17, sin(a) * .17], [s * .92, .72 + cos(e) * .17, sin(e) * .17], .028, .028, 4, 0); } }
  const FD = [[50.2, 13.2], [50.2, -7.6]]; for (const [d, s] of FD) { Z.add(d, s, Y0, {}, ding); Z.circle(d, s, Y0, 1.2, 2.4); Z.lamp(d, s, Y0, 0, 2.3, 0, { R: 7, k: .9, h: .42, c: Z.LC.fire, ck: 7 }); }
  for (const [d, s] of [[49.8, 17.6], [49.8, 21.0]]) { Z.add(d, s, Y0, {}, vat); Z.circle(d, s, Y0, 1, 1.4); }
  for (const [d, s, y] of [[43.2, 21.5, .2], [43.2, 14.5, -.1]]) Z.add(d, s, Y0, { yaw: y }, (b, lod) => Z.flagpole(b, lod, 0, 0, 0, 8.2, 1.5, 5.4, { c: C.clothB }));
})();
