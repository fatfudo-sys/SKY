// 99-rz-mz-0-kit.js — 魔宗共用零件：斜面黑城牆、鉤簷屋頂、紅窗帶、塔、樑柱、鐵鏈、破長幡、石階、火盆、紅燈、倒懸燈宗徽、岩峰、枯樹。
//   · 全部寫進 99-qz-bkit.js 的分級緩衝：lod 0 近、1 中、2 遠（低畫質與遠景主要看這一級）、3 碰撞（自動交給 XX.solid，人、鏡頭都擋）。
//   · 座標：XX.mz.add(d, s, h, o, fn) 把原點放在城寨軸 (d, s)、高 h；區域座標 +x = 觀者右手（−s），+z = 朝壇心（−d），y 向上。
//   · 說明與用法見 docs/modules/demon.md
(() => {
  'use strict';
  const XX = window.XX, Z = XX && XX.mz, K = XX && XX.qzKit; if (!Z || !K || !K.parts) return;
  const M = K.M, P = K.parts, hyp = Math.hypot, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, lerp = Z.lerp, clamp = Z.clamp, rng = P.rng;
  // 色：乘在材質上的倍率。石色要在月光下讀得出塊面，所以不取純黑
  const C = Z.C = { stone: [.405, .40, .455], pale: [.525, .515, .575], deep: [.255, .25, .29], floor: [.285, .29, .34], tile: [.29, .29, .345], ridge: [.36, .345, .40], lacq: [.40, 1.0, 1.1], lacqR: [.72, .62, .60], wood: [.40, .36, .36], iron: [.62, .60, .63], bronze: [.80, .66, .50], cloth: [.50, .050, .055], clothB: [.13, .12, .135], sign: [1.55, .30, .10], drop: [1.8, .80, .20], glow: [1, .15, .05], fire: [1, .50, .10], rock: [.355, .345, .395], water: [.30, .018, .022], board: [.20, .165, .165], latt: [.34, .29, .29] };
  const LC = { fire: [1, .46, .17], red: [1, .17, .07], cold: [.55, .62, .9] };
  Z.LC = LC;
  // ---- 擺放 ----
  Z.add = (d, s, h, o, fn) => { const w = Z.W(d, s), y = h + Z.OY, yaw = Z.yaw + (o && o.yaw || 0); return K.add(Object.assign({ x: w[0], z: w[1], k: 'demon', fn(b, lod) { b.push(w[0], y, w[1], yaw); fn(b, lod); b.pop(); } }, o)); };
  Z.addUV = (u, v, h, o, fn) => Z.add(Z.D(u, v), Z.S(u, v), h, o, fn);
  // 燈：同一盞只登記一次（不要寫在 fn 裡）。x, y, z 為相對 (d, s, h) 的區域座標；pri：遠處也優先點亮的地標
  Z.lamp = (d, s, h, x, y, z, o) => { const w = Z.W(d - z, s - x); return K.lamp(Object.assign({ x: w[0], y: h + Z.OY + y, z: w[1], R: 7, k: 1, h: .3, c: LC.red, ck: 0 }, o)); };
  Z.circle = (d, s, h, r, H) => { const w = Z.W(d, s); if (XX.colliders) XX.colliders.push({ x: w[0], z: w[1], r, bot: h + Z.OY - .5, top: h + Z.OY + H }); };

  Z.flip = b => { b.push(0, 0, 0); const m = b.m; m[0] = -m[0]; m[3] = -m[3]; m[6] = -m[6]; return b; };   // 左右對調（用完 b.pop()）

  // 腳燈：把 i0 以後的頂點照高度烘上由下往上的紅光（y0 最亮、y1 為零；區域座標），沒有新的燈，低畫質也看得到
  Z.up = (b, i0, y0, y1, k) => { const t0 = b.t[1]; for (let i = i0; i < b.nv; i++) { const t = clamp((b.f[i * 7 + 1] - t0 - y0) / (y1 - y0), 0, 1), v = k * 1.45 * Math.pow(1 - t, 1.35) * 255, o = i * K.STR + 25; if (v > b.u8[o]) b.u8[o] = Math.min(255, v); } };

  // ---- 宗徽：倒懸的油燈，燈口朝下，一滴火 ----
  // map(x, y) → [x, y, z]；高約 2（y −1…1），寬 1.4。只有平面片；two：兩面都看得見的布上用
  const EM = [[[-.16, 1], [.16, 1], [.10, .84], [-.10, .84]], [[-.045, .84], [.045, .84], [.045, .52], [-.045, .52]], [[-.13, .52], [.13, .52], [.36, .30], [-.36, .30]], [[-.36, .30], [.36, .30], [.55, -.02], [-.55, -.02]], [[-.70, -.02], [.70, -.02], [.62, -.13], [-.62, -.13]]], DR = [[0, -.26], [.13, -.60], [0, -.80], [-.13, -.60]];
  Z.emblem = function (b, lod, map, c, dc, mat) {
    const q = (p, r) => { const a = r.map(e => map(e[0], e[1])); b.face(a[3], a[2], a[1], a[0], 0, 0); };
    b.mat(mat === undefined ? M.CLOTH : mat, c || C.sign); for (let i = lod >= 2 ? 2 : 0; i < EM.length; i++) q(0, EM[i]);
    b.mat(mat === undefined ? M.CLOTH : M.GLOW, dc || C.drop); if (mat !== undefined) b.aux(0); q(0, DR);
  };
  // 掛牆的鐵徽（直徑約 2s）；(x, y, z) 中心，向 +z
  Z.sign = function (b, lod, x, y, z, s) {
    if (lod === 3) return; b.push(x, y, z);
    b.mat(M.IRON, C.iron); if (lod < 2) { const n = lod ? 14 : 28; for (let i = 0; i < n; i++) { const a = i / n * TAU, c = (i + 1) / n * TAU; b.beam([cos(a) * s * 1.12, sin(a) * s * 1.12, .06], [cos(c) * s * 1.12, sin(c) * s * 1.12, .06], .10 * s, .16 * s, { up: [0, 0, 1], noCap: 1 }); } }
    b.mat(M.DARK, [1, 1, 1]); { const n = lod === 2 ? 8 : 20, i0 = b.nv; b.need(n + 1, n * 3); b.V(0, 0, .02, 0, 0, 1, 1, 0, 0, 0, 0); for (let i = 0; i < n; i++) { const a = i / n * TAU; b.V(cos(a) * s * 1.1, sin(a) * s * 1.1, .02, 0, 0, 1, 1, 0, 0, 0, 0); } for (let i = 0; i < n; i++) b.T(i0, i0 + 1 + i, i0 + 1 + (i + 1) % n); }
    Z.emblem(b, lod, (p, q) => [p * s * .9, q * s * .9 + .04 * s, .10], C.bronze, C.glow, M.BRONZE); b.pop();
  };

  // ---- 黑城牆：o = { x0, x1, h, z 牆腳, y, bat 傾斜（公尺／公尺）, th 頂厚, bay 扶壁間距, butt 扶壁突出, slit 燈孔, cap 頂飾 0 平 | 1 鉤齒, sd, noEnd } ----
  Z.wall = function (b, lod, o) {
    const x0 = o.x0, x1 = o.x1, L = x1 - x0, h = o.h, y = o.y || 0, z = o.z || 0, bat = o.bat === undefined ? .12 : o.bat, th = o.th || 1.4, zt = z - bat * h, X = (x0 + x1) / 2, bay = o.bay || 7.6, n = Math.max(1, Math.round(L / bay)), bw = L / n, bt = o.butt === undefined ? 1.5 : o.butt, r = rng((o.sd || .37) % 1), Zf = q => z - bat * q;
    if (lod === 3) { b.face([x0, y - 1, z + bat], [x1, y - 1, z + bat], [x1, y + h, zt], [x0, y + h, zt]); b.box(X, y + h - .1, zt - th / 2, L, .1, th, { skip: 5 }); b.box(X, y, zt - th / 2, L, h - .1, th, { skip: 60 }); if (bt) for (let i = 0; i <= n; i++) b.tbox(x0 + i * bw, y - 1, z - .2, 1.9, bt * 2 + bat * 2, 1.2, bt * .7, h * .86 + 1, {}); if (o.cap) b.box(X, y + h, zt - .25, L, .9, .5, { skip: 4 }); return; }
    const cs = o.c || C.stone, far = lod >= 2, lifts = far ? 2 : 3, iu = b.nv; b.mat(M.ASHLAR, cs).aux(1); b.seed((o.sd || .37) * 97 | 0);
    for (let j = 0; j < lifts; j++) for (let i = 0; i < (far ? 1 : n); i++) { const a = j / lifts, c = (j + 1) / lifts, w = far ? L : bw, xa = x0 + i * w, sh = far ? 1 : .92 + .16 * r(); b.mat(M.ASHLAR, cs, sh).aux(1); b.face([xa, y + h * a - (j ? 0 : .6), Zf(h * a) + (j ? 0 : bat * .6)], [xa + w, y + h * a - (j ? 0 : .6), Zf(h * a) + (j ? 0 : bat * .6)], [xa + w, y + h * c, Zf(h * c)], [xa, y + h * c, Zf(h * c)], xa, h * a, 0, j ? 1 : .55, 1); }
    // 牆頂、兩端
    b.mat(M.FLAG, C.floor, .85).aux(0); b.face([x0, y + h, zt], [x1, y + h, zt], [x1, y + h, zt - th], [x0, y + h, zt - th]); if (!o.noEnd) { b.mat(M.ASHLAR, cs, .9).aux(1); b.face([x1, y, z], [x1, y, zt - th], [x1, y + h, zt - th], [x1, y + h, zt]); b.face([x0, y, zt - th], [x0, y, z], [x0, y + h, zt], [x0, y + h, zt - th]); }
    // 牆腳石座、腰線、簷線
    b.mat(M.STONE, C.pale, .8); const band = (q, d, hh) => b.box(X, y + q, Zf(q) - .1, L + .02, hh, d * 2 + .2, { ch: .05, skip: far ? 28 : 16, a0: .6 }); b.mat(M.ASHLAR, C.deep, 1.15).aux(0); band(-.4, .50, 1.5); b.mat(M.STONE, C.pale, .78); if (!far) band(h * .34, .16, .34); band(h * .70, .20, .36); band(h - .62, .34, .62);
    if (lod === 0) { b.mat(M.STONE, C.stone); for (let q = x0 + .5; q < x1; q += .95) b.box(q, y + h - 1.02, zt + .16, .42, .40, .42, { ch: .04, skip: 24 }); }
    // 扶壁：下寬上窄，頂上斜帽，鐵脊
    if (bt) for (let i = 0; i <= n; i++) { const q = x0 + i * bw, H = h * (.80 + .10 * r()), D = bt; b.mat(M.ASHLAR, cs, .84 + .2 * r()).aux(far ? 1 : 0); const f = (yy, w, zz) => [[q - w / 2, y + yy, zz], [q + w / 2, y + yy, zz]], a = f(-.6, 1.9, z + D), c = f(H, 1.15, Zf(H) + D * .42), zb = Zf(0) - .3, zc = Zf(H) - .3; b.face(a[0], a[1], c[1], c[0], 0, 0, 0, .55, 1); b.face(a[1], [q + .95, y - .6, zb], [q + .575, y + H, zc], c[1], 0, 0, 0, .5, .95); b.face([q - .95, y - .6, zb], a[0], c[0], [q - .575, y + H, zc], 0, 0, 0, .5, .95);
      const tz = Zf(H + 1.1); b.mat(M.STONE, C.pale, .8); b.face(c[0], c[1], [q + .5, y + H + 1.1, tz], [q - .5, y + H + 1.1, tz]); if (!far) { b.tri(c[1], [q + .575, y + H, zc], [q + .5, y + H + 1.1, tz]); b.tri([q - .575, y + H, zc], c[0], [q - .5, y + H + 1.1, tz]); b.box(q, y + H - .22, Zf(H) + D * .21, 1.4, .26, D * .42 + .5, { ch: .04, skip: 0 }); b.mat(M.IRON, C.iron, .8); b.beam([q, y + H * .30, lerp(z + D, Zf(H) + D * .42, .30) + .03], [q, y + H - .2, Zf(H) + D * .42 + .03], .16, .07, { up: [0, 0, 1] }); } }
    // 燈孔：扶壁之間的窄長石龕，鐵柵後面是紅光
    if (o.slit) for (let i = 0; i < n; i++) { if (o.slit < 1 && r() > o.slit) continue; const q = x0 + (i + .5) * bw, sh = Math.min(2.5, h * .26), y0 = h * .40, zz = Zf(y0) - .05; b.push(q, y + y0, zz, 0, -Math.atan(bat)); b.mat(M.PAPER, [1, .8, .7]).lamp(.95); b.face([-.34, 0, .10], [.34, 0, .10], [.34, sh, .10], [-.34, sh, .10], 0, .2); b.lamp(0); b.mat(M.STONE, C.pale, .8); if (!far) { for (const e of [-1, 1]) b.box(e * .46, -.12, .10, .26, sh + .2, .36, { ch: .04, skip: 16 }); b.box(0, sh, .14, 1.5, .34, .56, { ch: .06, skip: 16 }); b.box(0, -.34, .14, 1.4, .3, .56, { ch: .05, skip: 16 }); b.mat(M.IRON, C.iron, .6); for (const e of [-.15, .15]) b.box(e, 0, .20, .05, sh, .05, { skip: 12 }); for (let k = 1; k < 4; k++) b.box(0, sh * k / 4, .20, .68, .05, .05, { skip: 3 }); } b.pop(); }
    if (o.up !== 0) Z.up(b, iu, y - .5, y + Math.min(h * .95, 11), o.up || .62);
    if (o.cap) Z.crown(b, lod, x0, x1, y + h, zt - .30, r);
  };
  // 牆頂的鉤齒：一排向外彎的石牙，中間低牆。遠級只有齒
  Z.crown = function (b, lod, x0, x1, y, z, r) {
    const L = x1 - x0, X = (x0 + x1) / 2; r = r || rng(.37); if (lod === 3) { b.box(X, y, z, L, 1.5, .46, { skip: 4 }); return; } b.mat(M.ASHLAR, C.stone).aux(0); b.box(X, y, z, L, .92, .46, { skip: lod >= 2 ? 7 : 4, ch: .03 }); const st = lod >= 2 ? 2.5 : 1.25, n = Math.max(2, Math.round(L / st)), w = lod >= 2 ? .62 : .5;
    b.mat(M.STONE, C.stone, 1.05); for (let i = 0; i < n; i++) { const q = x0 + (i + .5) * L / n, h = 1.15 + (i & 1 ? .35 : 0) + (lod ? 0 : .1 * r()); b.tbox(q, y + .9, z, w, .44, w * .72, .34, h * .5, { skip: 12 }); const A = y + .9 + h * .5; b.face([q - w * .36, A, z + .17], [q + w * .36, A, z + .17], [q + .03, A + h * .6, z + .42], [q - .03, A + h * .6, z + .42]); b.face([q + w * .36, A, z - .17], [q - w * .36, A, z - .17], [q - .03, A + h * .6, z + .42], [q + .03, A + h * .6, z + .42]); b.tri([q + w * .36, A, z + .17], [q + w * .36, A, z - .17], [q + .03, A + h * .6, z + .42]); b.tri([q - w * .36, A, z - .17], [q - w * .36, A, z + .17], [q - .03, A + h * .6, z + .42]); }
  };

  // ---- 鐵鉤角：由簷角向外、向上再往裡捲；p 起點，(dx, dz) 朝外單位向量，s 長度 ----
  Z.horn = function (b, lod, p, dx, dz, s, c) {
    if (lod === 3) return; b.mat(M.IRON, c || C.iron, .75); const n = lod === 0 ? 7 : lod === 1 ? 4 : 2, at = t => { const a = t * 2.05, R = s * .62; return [p[0] + dx * (sin(a) * R + t * .1 * s), p[1] + (1 - cos(a)) * R, p[2] + dz * (sin(a) * R + t * .1 * s)]; }; let q = at(0);
    for (let i = 1; i <= n; i++) { const e = at(i / n), w0 = s * .16 * (1 - (i - 1) / n * .9), w1 = s * .16 * (1 - i / n * .9); b.beam(q, e, w0, w0 * 1.5, { w1, h1: w1 * 1.5, noCap: i > 1 }); q = e; }
  };
  // ---- 鉤簷屋頂：size 'S' | 'M' | 'L' 只決定起翹、鉤角、脊飾大小；其餘同 P.roof 的 R ----
  const SZ = { S: { ov: 1.1, up: .7, hk: .9 }, M: { ov: 1.8, up: 1.3, hk: 1.6 }, L: { ov: 2.6, up: 2.1, hk: 2.6 } };
  Z.roof = function (b, lod, size, R) {
    const z = SZ[size]; R = Object.assign({ kind: 'xie', ov: z.ov, up: z.up, rich: true, bend: 1, tint: C.tile, rtint: C.ridge, wood: C.wood, gtint: C.wood, barge: C.wood }, R); P.roof(b, lod, R); if (lod === 3) return R; const hk = (R.hook === undefined ? 1 : R.hook) * z.hk;
    if (hk > 0) for (const sx of [-1, 1]) for (const sz of [-1, 1]) Z.horn(b, lod, [sx * (R.ew - .05), R.yE + R.up + .10, sz * (R.ed - .05)], sx * .707, sz * .707, hk);
    if (R.kind === 'xie' || R.kind === 'hip') { const rx = R.kind === 'xie' ? Math.max(R.ew - R.ed * (R.tc || .42), R.hw * .35) : Math.max(R.hw - R.hd * .6, R.hw * .25); for (const s of [-1, 1]) Z.horn(b, lod, [s * rx, R.top + .2, 0], s, 0, hk * 1.15); if (!R.noSpike) { b.mat(M.IRON, C.iron, .75); const h = hk * 1.7; b.tbox(0, R.top, 0, h * .24, h * .24, h * .10, h * .10, h * .5, { skip: 12 }); b.tbox(0, R.top + h * .5, 0, h * .30, h * .30, .02, .02, h * .8, { skip: 0 }); } }
    return R;
  };

  // ---- 紅窗帶：沿 x 由 x0 到 x1、向 +z；n 格；近級真的窗櫺，遠級一片 ----
  Z.windows = function (b, lod, x0, x1, y, z, h, n, o) {
    if (lod === 3) return; o = o || {}; const L = x1 - x0, wc = o.wc || (lod ? C.latt : C.lacq), lit = o.lit === undefined ? .95 : o.lit, m = M.LACQ, w = L / n;
    for (let i = 0; i < n; i++) { const off = o.dark && P.hash(i * 7.3 + x0, y + z) < o.dark; P.lattice(b, lod, x0 + i * w + .09, y, z, w - .18, h, o.pat === undefined ? 1 : o.pat, wc, off ? .12 : lit, { m }); }
    if (lod < 2) { b.mat(m, wc); for (let i = 0; i <= n; i++) b.box(x0 + i * w, y - .1, z + .06, .20, h + .2, .22, { ch: .02, skip: 16 }); b.box((x0 + x1) / 2, y - .22, z + .06, L + .2, .2, .30, { ch: .02, skip: 16 }); b.box((x0 + x1) / 2, y + h, z + .06, L + .2, .22, .30, { ch: .02, skip: 16 }); }
  };
  const four = (b, w, d, f) => { for (let i = 0; i < 4; i++) { b.push(0, 0, 0, i * PI / 2); f(i & 1 ? d : w, (i & 1 ? w : d) / 2, i); b.pop(); } }; Z.four = four;

  // ---- 塔：o = { w 底寬, base 石座高, st [[寬, 高], …] 由下往上的木樓, size 屋頂號, flag, sd } ；回傳總高 ----
  // 立一座塔：塔身與各層屋頂分成兩件（一件一次寫完，太大會卡一幀）
  Z.towerAt = (d, s, h, o) => { Z.add(d, s, h, {}, (b, lod) => Z.tower(b, lod, Object.assign({ part: 1 }, o))); o.st.forEach((q, i) => Z.add(d, s, h, { solid: false }, (b, lod) => Z.tower(b, lod, Object.assign({ part: 2, only: i }, o)))); };
  Z.tower = function (b, lod, o) {
    if (o.part === 2) { let y = o.base; o.st.forEach((q, i) => { if (i === o.only) towerRoof(b, lod, o, i, y); y += q[1] + (i < o.st.length - 1 ? .3 : 0); }); return y; }
    const w = o.w, H = o.base, tw = o.st[0][0] + .5; if (lod === 3) { b.tbox(0, -1.5, 0, w * 1.02, w * 1.02, tw, tw, H + 1.5, {}); let y = H; for (const q of o.st) { b.box(0, y, 0, q[0], q[1], q[0], { skip: 4 }); y += q[1]; } return y; }
    const far = lod >= 2, sl = (w - tw) / 2 / H, k = o.c || C.stone; b.mat(M.ASHLAR, k).aux(1); b.seed(o.sd || 11); const iu = b.nv, hm = Math.min(H * .5, 9), wm = w - sl * 2 * hm; b.tbox(0, -1.5, 0, w + sl * 3, w + sl * 3, wm, wm, hm + 1.5, { skip: 12, a0: .55 }); b.tbox(0, hm, 0, wm, wm, tw, tw, H - hm, { skip: 12, v0: hm }); Z.up(b, iu, -1, hm, o.up === undefined ? .6 : o.up);
    const W = y => w - sl * 2 * y; b.mat(M.STONE, C.pale, .8); for (const q of far ? [.97] : [0, .33, .66, .965]) b.box(0, H * q, 0, W(H * q) + .5, q ? .42 : .9, W(H * q) + .5, { ch: .05, skip: far ? 4 : 0, a0: .7 });
    four(b, 1, 1, () => { if (!far) { b.mat(M.ASHLAR, k, .85).aux(0); for (const s of [-1, 1]) { const x = s * (w / 2 - .55), x1 = s * (tw / 2 - .45); b.beam([x, -1, w / 2 - .1], [x1, H - .4, tw / 2 - .05], 1.0, .8, { up: [0, 0, 1], w1: .8, h1: .5 }); } }
      if (H > 7) for (const q of H > 15 ? [.40, .72] : [.55]) { const y = H * q, z = W(y) / 2, h = 1.7; b.mat(M.PAPER, [1, .8, .7]).lamp(.95); b.face([-.26, y, z + .10], [.26, y, z + .10], [.26, y + h, z + .05], [-.26, y + h, z + .05], 0, .3); b.lamp(0); if (!far) { b.mat(M.STONE, C.pale, .8); for (const e of [-1, 1]) b.box(e * .38, y - .1, z + .05, .22, h + .2, .32, { ch: .03, skip: 16 }); b.box(0, y + h, z + .05, 1.2, .28, .5, { ch: .04, skip: 16 }); b.mat(M.IRON, C.iron, .6); b.box(0, y, z + .14, .05, h, .05, { skip: 12 }); } } });
    let y = H; const N = o.st.length; for (let i = 0; i < N; i++) {
      const [sw, sh] = o.st[i], last = i === N - 1, n = Math.max(2, Math.round(sw / 1.5)); b.mat(M.LACQ, C.lacq); b.box(0, y, 0, sw - .1, sh, sw - .1, { skip: 12, a1: .7 });
      four(b, 1, 1, () => { Z.windows(b, lod, -sw / 2 + .35, sw / 2 - .35, y + sh * .36, sw / 2 - .02, sh * .40, n, { dark: o.dark || 0, pat: i & 1 }); if (!far) { b.mat(M.LACQ, C.lacqR); b.box(sw / 2 - .1, y, sw / 2 - .1, .36, sh, .36, { ch: .04, skip: 12 }); if (lod === 0) for (let q = 0; q < 3; q++) P.dougong(b, 0, (q - 1) * sw * .36, y + sh - .72, sw / 2 + .06, .9, C.lacqR); } });
      if (!o.part) towerRoof(b, lod, o, i, y); y += sh + (last ? 0 : .3);
    } return y;
  };

  function towerRoof(b, lod, o, i, y) { const [sw, sh] = o.st[i]; if (i < o.st.length - 1) Z.roof(b, lod, 'S', { kind: 'skirt', hw: sw / 2, hd: sw / 2, ov: 1.15 * (o.ek || 1), cy: y + sh - .5, rh: .95, iw: o.st[i + 1][0] / 2, id: o.st[i + 1][0] / 2, hook: .8 }); else Z.roof(b, lod, o.size || 'M', { kind: 'hip', hw: sw / 2, hd: sw / 2 + .01, cy: y + sh - .2, rh: sw * (o.steep || .95), hook: o.hook || .9 }); }

  // ---- 方柱／圓柱（漆柱、石柱）----
  Z.column = (b, lod, x, y, z, h, r, c) => { if (lod === 3) { b.box(x, y, z, r * 1.8, h, r * 1.8, { skip: 12 }); return; } P.column(b, lod, x, y, z, h, r, c || C.lacqR, { m: M.LACQ }); if (lod < 2) { b.mat(M.IRON, C.iron, .8); b.lathe(x, y + h * .16, z, [[r * 1.06, 0], [r * 1.12, .04], [r * 1.12, .22], [r * 1.06, .26]], lod ? 6 : 12); b.lathe(x, y + h * .84, z, [[r * .98, 0], [r * 1.05, .04], [r * 1.05, .18], [r * .98, .22]], lod ? 6 : 12); } };

  // ---- 鐵鏈 A → B，sag 垂度，s 環粗（.09 粗鏈）----
  Z.chain = function (b, lod, A, B, sag, s) {
    if (lod === 3) return; const L = hyp(B[0] - A[0], B[1] - A[1], B[2] - A[2]) * (1 + 2.7 * (sag / Math.max(1, hyp(B[0] - A[0], B[1] - A[1], B[2] - A[2]))) ** 2), at = t => [lerp(A[0], B[0], t), lerp(A[1], B[1], t) - sag * 4 * t * (1 - t), lerp(A[2], B[2], t)]; b.mat(M.IRON, C.iron, .8);
    if (lod === 2) { const n = sag > .3 ? 6 : 1; for (let i = 0; i < n; i++) b.beam(at(i / n), at((i + 1) / n), s * 1.6, s * 1.6, { noCap: 1 }); return; }
    const pit = s * 4.4, n = Math.min(lod ? 40 : 90, Math.max(2, Math.round(L / pit))); for (let i = 0; i < n; i++) {
      const p = at(i / n), q = at((i + 1) / n), d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = hyp(d[0], d[1], d[2]) || 1; for (let k = 0; k < 3; k++) d[k] /= l; const h = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let u = [h[1] * d[2] - h[2] * d[1], h[2] * d[0] - h[0] * d[2], h[0] * d[1] - h[1] * d[0]]; const m = hyp(u[0], u[1], u[2]) || 1; u = u.map(v => v / m); const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], e = i & 1 ? v : u, o = i & 1 ? u : v, c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], W = s * 1.35, HL = l * .5 + s * .75;
      if (lod === 1) { b.beam(c.map((g, k) => g - d[k] * HL), c.map((g, k) => g + d[k] * HL), i & 1 ? s * .8 : W * 2.2, i & 1 ? W * 2.2 : s * .8, { up: v, noCap: 1 }); continue; }
      const pt = [[-HL, -W * .55], [-HL, W * .55], [-HL * .55, W], [HL * .55, W], [HL, W * .55], [HL, -W * .55], [HL * .55, -W], [-HL * .55, -W]].map(g => c.map((a, k) => a + d[k] * g[0] + e[k] * g[1])); for (let k = 0; k < 8; k++) b.beam(pt[k], pt[(k + 1) % 8], s * .62, s * .62, { up: o, noCap: 1 });
    }
  };

  // ---- 破長幡：掛在 (x, y1, z)，寬 w 長 h，下緣撕裂；sign：宗徽；c 布色；pole：自帶橫桿 ----
  Z.banner = function (b, lod, x, y1, z, w, h, o) {
    if (lod === 3) return; o = o || {}; const nu = lod === 0 ? 12 : lod === 1 ? 6 : 2, nv = lod === 0 ? 12 : lod === 1 ? 6 : 3, ph = P.hash(b.t[0] + x * 3, b.t[2] + z * 5 + y1), T = s => { const k = s * 6 + ph * 9, f = k - Math.floor(k), a = Z.h2(Math.floor(k), 3), e = Z.h2(Math.floor(k) + 1, 3); return (o.tear === undefined ? .22 : o.tear) * (lerp(a, e, f) * .8 + (lod < 2 ? .35 * Math.abs(((s * 11 + ph * 5) % 1) - .5) : 0)); };
    const fn = (s, t) => [x + (s - .5) * w * (1 - .06 * t), y1 - t * h * (1 - T(s)), z + (.02 + .05 * t) * w * sin(s * 7 + ph * 6 + t * 2.2) + .10 * sin(t * 5 + ph * 6)], sw = (s, t) => t * t * .95; b.mat(M.CLOTH, o.c || C.cloth); b.seed(ph * 240 | 0); b.sheet(fn, nu, nv, w, h, sw);
    if (o.sign !== false) { const S = w * .42, cy = o.at || .30, tt = (p, q) => clamp((cy - q * S / h) / (1 - T(.5 + p * S / w)), 0, 1); for (const e of lod >= 2 ? [1] : [1, -1]) for (let i = lod >= 2 ? 2 : 0; i <= EM.length; i++) { const r = EM[i] || DR; b.mat(M.CLOTH, EM[i] ? C.sign : C.drop); const a = r.map(g => { const v = fn(.5 + g[0] * S / w, tt(g[0], g[1])); return [v[0], v[1], v[2] + e * .035]; }), n = b.nv; b.face(a[3], a[2], a[1], a[0], 0, 0); for (let k = 0; k < 4; k++) { const g = r[3 - k], t = tt(g[0], g[1]); b.u8[(n + k) * K.STR + 27] = clamp(t * t * .95 * 255, 0, 255); } } }   // 徽的每一點照它所在的高度擺：布動徽也動
    if (lod < 2 || o.pole) { b.mat(M.IRON, C.iron, .8); b.beam([x - w / 2 - .22, y1 + .04, z], [x + w / 2 + .22, y1 + .04, z], .09, .09); if (lod < 2) for (const s of [-1, 1]) b.tbox(x + s * (w / 2 + .26), y1 - .1, z, .16, .16, .02, .02, .34, { skip: 0 }); }
  };
  // 立竿長幡（廣場、步道邊）；帶碰撞
  Z.flagpole = function (b, lod, x, y, z, H, w, h, o) {
    if (lod === 3) { b.box(x, y, z, .5, 2.4, .5, { skip: 4 }); return; } b.mat(M.ASHLAR, C.stone).aux(2); b.tbox(x, y - .4, z, 1.1, 1.1, .8, .8, 1.0, { a0: .6 }); b.mat(M.IRON, C.iron, .8); if (lod === 2) b.box(x, y + .5, z, .16, H - .5, .16, { skip: 12 }); else b.pole([x, y + .5, z], [x, y + H, z], .11, .07, lod ? 5 : 9, 2); b.tbox(x, y + H, z, .26, .26, .02, .02, .8, { skip: 0 });
    b.beam([x, y + H - .5, z], [x + w + .3, y + H - .5, z], .09, .11); Z.banner(b, lod, x + w / 2 + .2, y + H - .62, z, w, h, o);
  };

  // ---- 石階一段：由 (0,0) 沿 +x 上到 (L, H)，踏面深 w（z 由 0 往 −w）；外側（+z）有實心護欄；下方填實到 y = −base ----
  Z.stair = function (b, lod, o) {
    const L = o.L, H = o.H, w = o.w, base = o.base || 0, rail = o.rail === undefined ? .95 : o.rail; if (lod === 3) { b.face([0, 0, 0], [L, H, 0], [L, H, -w], [0, 0, -w]); b.face([0, -base - 1, 0], [L, -base - 1, 0], [L, H, 0], [0, 0, 0]); b.face([L, -base - 1, 0], [L, -base - 1, -w], [L, H, -w], [L, H, 0]); if (rail) { const q = (z, f) => f ? b.face([0, 0, z], [L, H, z], [L, H + rail, z], [0, rail, z]) : b.face([L, H, z], [0, 0, z], [0, rail, z], [L, H + rail, z]); q(.42, 1); q(0, 0); b.face([0, rail, .42], [L, H + rail, .42], [L, H + rail, 0], [0, rail, 0]); b.face([0, 0, 0], [0, 0, .42], [0, rail, .42], [0, rail, 0]); } return; }
    const n = Math.max(2, Math.round(H / .185)), far = lod >= 2, iu = b.nv; b.mat(M.ASHLAR, C.stone).aux(1); { const k = far ? 3 : 8, i0 = b.nv; b.need(k * 3 + 3, k * 12); for (let i = 0; i <= k; i++) { const x = L * i / k, y = H * i / k; for (const [yy, a] of [[-base - .5, .55], [(y - base) / 2, .9], [y, 1]]) b.V(x, yy, .02, 0, 0, 1, 1, 0, 0, x, yy, a); } for (let i = 0; i < k; i++) for (let j = 0; j < 2; j++) { const a = i0 + i * 3 + j; b.Q(a, a + 3, a + 4, a + 1); } if (!far) { b.mat(M.STONE, C.pale, .8); for (let i = 2; i <= k; i++) { const x = L * i / k - .5, y = H * (x / L) - .55; b.tbox(x, -base - .4, .16, .72, .46, .56, .30, y + .4 + base, { skip: 20, a0: .6 }); } b.beam([0, -.34, .14], [L, H - .34, .14], .34, .26, { ch: .03 }); } }   /* 側牆：uv 直接用公尺，三角形的牆面石縫才是平的 */ b.mat(M.ASHLAR, C.stone).aux(1); b.face([L, -base - .5, 0], [L, -base - .5, -w], [L, H, -w], [L, H, 0]);
    if (far) { b.mat(M.FLAG, C.floor, .72).aux(0); b.face([0, 0, 0], [L, H, 0], [L, H, -w], [0, 0, -w], 0, 0, 0, .8); } else for (let i = 0; i < n; i++) { const x = i / n * L, x1 = (i + 1) / n * L, y = i / n * H, y1 = (i + 1) / n * H, k = .86 + .2 * Z.h2(i, 7); b.mat(M.STONE, C.floor, k); b.face([x, y, -w], [x, y, 0], [x, y1, 0], [x, y1, -w], 0, 0, 0, .55, .9); b.face([x, y1, 0], [x1, y1, 0], [x1, y1, -w], [x, y1, -w], 0, 0, 0, 1); }
    if (rail) { const c = Math.max(2, Math.round(L / 2.6)); b.mat(M.ASHLAR, C.stone, 1.08).aux(0); b.beam([0, rail * .5, .21], [L, H + rail * .5, .21], .42, rail, {}); b.mat(M.STONE, C.pale, .85); b.beam([-.1, rail + .06, .21], [L, H + rail + .06, .21], .56, .16, { ch: .03 }); if (!far) for (let i = 0; i <= c; i++) { const x = i / c * L, y = i / c * H; b.box(x, y - .1, .21, .52, rail + .34, .56, { ch: .05 }); b.tbox(x, y + rail + .24, .21, .40, .44, .06, .06, .42, {}); } }
    Z.up(b, iu, -.5, H * .8, .42);
  };

  // 火舌（(x, y, z) 炭面、s 大小）：下寬上尖、各自扭轉，高的在中間。遠級三片
  Z.flames = function (b, lod, x, y, z, s) {
    const far = lod >= 2, r = rng(.713), nf = far ? 3 : lod ? 4 : 8; b.mat(M.GLOW, C.fire);
    for (let i = 0; i < nf; i++) { const q = far ? i * .16 : i / nf, h = (1.95 - 1.05 * q + .35 * r()) * s, w = (far ? .48 : .36 - .16 * q) * s, a = i * 2.4, o = far ? 0 : .34 * Math.sqrt(q) * s, bx = (r() - .5) * .5 * s; b.push(x + cos(a) * o, y, z + sin(a) * o, i * (far ? 1.05 : 1.13)); b.sheet((u, v) => { const g = v < .22 ? .72 + .28 * sin(v / .22 * PI / 2) : Math.pow(Math.max(0, 1 - (v - .22) / .78), .85) + .03; return [(u - .5) * 2 * w * g + bx * v * v + (far ? 0 : .09 * s * sin(v * 6 + i)), v * h, (u - .5) * (u - .5) * .3 * g + .07 * s * sin(v * 5 + i * 2)]; }, far ? 1 : 2, far ? 3 : lod ? 4 : 6, .5, h, (u, v) => Math.min(1, .02 + v * .80 + .5 * v * Math.abs(u - .5))); b.pop(); }
  };
  // ---- 大火盆：石座 + 鐵盆 + 火；s 尺寸（1 → 盆口約 1.3 公尺寬、全高約 2.6）。燈請另外呼叫 Z.fire() ----
  Z.brazier = function (b, lod, x, y, z, s) {
    if (lod === 3) { b.box(x, y, z, 1.1 * s, 1.9 * s, 1.1 * s, { skip: 4 }); return; } b.mat(M.ASHLAR, C.stone).aux(2); b.tbox(x, y - .3, z, 1.35 * s, 1.35 * s, .95 * s, .95 * s, .9 * s + .3, { a0: .55 }); b.mat(M.STONE, C.pale, .8); b.box(x, y + .86 * s, z, 1.15 * s, .16 * s, 1.15 * s, { ch: .03, skip: 0 });
    b.mat(M.IRON, C.iron, .8); if (lod < 2) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.push(x, y, z, a); b.beam([0, 1.55 * s, .52 * s], [0, 2.15 * s, .84 * s], .07 * s, .10 * s, { w1: .02, h1: .02 }); b.pop(); } const k = b.ck; b.ck = 7;
    if (lod === 2) { b.tbox(x, y + 1.0 * s, z, .5 * s, .5 * s, 1.3 * s, 1.3 * s, .62 * s, { skip: 12 }); Z.flames(b, 2, x, y + 1.50 * s, z, s); b.ck = k; return; }
    b.lathe(x, y + 1.0 * s, z, [[.16 * s, 0], [.42 * s, .10 * s], [.62 * s, .40 * s], [.68 * s, .62 * s], [.60 * s, .58 * s], [0, .50 * s]], lod ? 8 : 16); const r = rng(.413); for (let i = 0; i < (lod ? 5 : 12); i++) { const a = r() * TAU, q = Math.sqrt(r()) * .46 * s; b.mat(i % 3 ? M.SOIL : M.GLOW, i % 3 ? [.12, .09, .08] : [1, .30, .08], .8).aux(0); b.lump(x + cos(a) * q, y + 1.55 * s, z + sin(a) * q, .12 * s, .09 * s, .11 * s, 5, 3, .2, r); }
    Z.flames(b, lod, x, y + 1.50 * s, z, s); b.ck = k;
  };
  Z.fire = (d, s, h, x, y, z, k, o) => Z.lamp(d, s, h, x, y + 2.3 * k, z, Object.assign({ R: 9 * Math.sqrt(k), k: 1.15, h: .62 * k, c: LC.fire, ck: 7 }, o));

  // ---- 紅燈：鐵架長籠，r 半徑；(x, y, z) 燈心 ----
  Z.redLamp = function (b, lod, x, y, z, r, cord) {
    if (lod === 3) return; b.mat(M.GLOW, C.glow).aux(0); const h = r * 1.5; b.lathe(x, y, z, [[r * .62, -h], [r, -h * .45], [r, h * .45], [r * .5, h]], lod === 2 ? 4 : lod ? 6 : 10); if (lod === 2) return; b.mat(M.IRON, C.iron, .7); for (const e of [[-h, .66, .74], [h * .94, .92, .30]]) b.lathe(x, y + e[0] - .06, z, [[r * e[1], 0], [r * (e[1] + .12), .03], [r * e[2], .14]], lod ? 6 : 10); if (lod === 0) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = cos(a), s = sin(a); b.pole([x + c * r * .66, y - h, z + s * r * .66], [x + c * r * 1.05, y - h * .45, z + s * r * 1.05], .012, .012, 3, 0); b.pole([x + c * r * 1.05, y - h * .45, z + s * r * 1.05], [x + c * r * 1.05, y + h * .45, z + s * r * 1.05], .012, .012, 3, 0); b.pole([x + c * r * 1.05, y + h * .45, z + s * r * 1.05], [x + c * r * .5, y + h, z + s * r * .5], .012, .012, 3, 0); } if (cord) { b.pole([x, y + h, z], [x, y + h + cord, z], .016, .016, 4, 0); }
  };
  // 立柱紅燈（步道、廣場邊）
  Z.lampPost = function (b, lod, x, y, z, H) {
    if (lod === 3) { b.box(x, y, z, .5, 2.2, .5, { skip: 4 }); return; } b.mat(M.ASHLAR, C.stone).aux(2); b.tbox(x, y - .4, z, .80, .80, .52, .52, .95, { a0: .6 }); b.mat(M.IRON, C.iron, .8); b.box(x, y + .5, z, .13, H - .5, .13, { skip: lod === 2 ? 12 : 4 }); if (lod < 2) { b.beam([x, y + H - .7, z], [x, y + H - .05, z + .62], .06, .09); b.tbox(x, y + H, z, .2, .2, .02, .02, .5, {}); } b.beam([x, y + H - .06, z - .2], [x, y + H - .06, z + .85], .08, .10); Z.redLamp(b, lod, x, y + H - .68, z + .72, .20, .22);
  };

  // ---- 岩體：一根帶直溝與節理的黑岩柱。o = { r 底半徑, h, sd, lean:[x, z] 頂端偏移, top 頂半徑比, sq 壓扁, y0 埋深, c } ----
  Z.rock = function (b, lod, x, y, z, o) {
    const h = o.h, D = o.y0 === undefined ? 3 : o.y0, n = lod === 0 ? 22 : lod === 1 ? 14 : 9, m = lod === 0 ? Math.max(5, Math.min(18, Math.round(h / 1.8))) : lod === 1 ? Math.max(4, Math.min(12, Math.round(h / 3.2))) : Math.max(3, Math.min(8, Math.round(h / 6))), R = o.r, tp = o.top === undefined ? .16 : o.top, S = o.sd || 1, ln = o.lean || [0, 0], sq = o.sq || 1;
    const rad = (a, t) => { const k = Math.floor((a / TAU * 9 + S * 3.7) % 9), col = .80 + .34 * Z.h2(k, S * 17 | 0), st = Math.floor(t * (3 + h * .10) + col * 3), lp = 1 - .16 * Z.h2(st, k + S * 7 | 0), fl = 1 - .10 * Math.pow(Math.abs(sin(a * 4.5 + S * 5)), 6); return R * lerp(1, tp, Math.pow(t, .82)) * col * lp * fl * (1 + .10 * (Z.vn(cos(a) * 2.2 + S * 9, t * h * .22 + sin(a) * 2.2) - .5)) * (1 + .35 * Math.pow(Math.max(0, 1 - t * 4), 2)); };
    if (lod === 3) { b.need((n + 1) * (m + 1), n * m * 6); } else b.mat(M.ROCK, o.c || C.rock); b.seed(40);
    P.surf(b, (i, j) => { const a = -i * TAU, t = j, q = j > .999 ? .04 * R : rad((i % 1) * TAU, t), Y = -D + (h + D) * t, lx = ln[0] * t * t, lz = ln[1] * t * t; return [x + lx + cos(a) * q, y + Y + (j > .85 ? 0 : h * .02 * sin(a * 3 + S)), z + lz + sin(a) * q * sq, i * TAU * R, Y]; }, n, m, false, (i, j) => .62 + .38 * Math.min(1, j * 3 + .1));
  };
  // ---- 枯樹：黑幹、折枝，無葉 ----
  Z.deadTree = function (b, lod, x, y, z, s, sd) {
    const r = rng(sd % 1 + .013), H = (4.2 + 3.4 * r()) * s, r0 = .20 * s + .06; if (lod === 3) { b.box(x, y - .5, z, r0 * 1.7, H * .5, r0 * 1.7, { skip: 4 }); return; } b.mat(M.BARK, [.30, .27, .28]); const pt = [[x, y - .4, z]], ax = (r() - .5) * .5, az = (r() - .5) * .5, n = lod === 2 ? 2 : 4; for (let i = 1; i <= n; i++) { const t = i / n; pt.push([x + (ax * t * t + (r() - .5) * .10) * H, y + H * t, z + (az * t * t + (r() - .5) * .10) * H]); }
    const sg = lod === 0 ? 8 : lod === 1 ? 5 : 4, R = t => r0 * (1 - .86 * t); for (let i = 0; i < n; i++) b.pole(pt[i], pt[i + 1], R(i / n) * (i ? 1 : 1.5), R((i + 1) / n), sg, 0); const br = lod === 2 ? 4 : lod === 1 ? 7 : 11; for (let i = 0; i < br; i++) { const t = .32 + .62 * i / br, j = Math.min(n - 1, t * n | 0), f = t * n - j, A = [0, 1, 2].map(k => lerp(pt[j][k], pt[j + 1][k], f)), a = i * 2.4 + sd * 9, l = H * (.34 - .20 * t) * (.7 + .6 * r()), B = [A[0] + cos(a) * l, A[1] + l * (.12 + .6 * r()), A[2] + sin(a) * l]; b.pole(A, B, R(t) * .55, R(t) * .20, lod ? 3 : 5, 0); if (lod < 2) for (const e of [.8, -.9]) { const q = .55 + .3 * r(), E = [0, 1, 2].map(k => lerp(A[k], B[k], q)), c = a + e, g = l * .5; b.pole(E, [E[0] + cos(c) * g, E[1] + g * (.2 + .5 * r()), E[2] + sin(c) * g], R(t) * .22, .008, 3, 0); } }
  };

  // ---- 地上的薄片（深色石板圈等）：不進碰撞，離地 lift ----
  Z.disc = function (b, lod, x, y, z, r0, r1, n, mat, c, k) { if (lod === 3) return; b.mat(mat, c, k); for (let i = 0; i < n; i++) { const a = i / n * TAU, e = (i + 1) / n * TAU, q = (t, r) => [x + sin(t) * r, y, z + cos(t) * r], A = q(a, r1), B = q(e, r1), D = q(e, r0), E = q(a, r0), m = b.nv; b.need(4, 6); for (const v of [A, B, D, E]) b.V(v[0], v[1], v[2], 0, 1, 0, 1, 0, 0, v[0] - x + 40, v[2] - z + 40); b.Q(m, m + 1, m + 2, m + 3); } };

  // 枯樹：98-mz-ground.js 的 shape() 記下的位置（99-qingming.js 載入時就跑過了）
  for (const t of Z.dead) { const w = [Z.OX - t.u, Z.OZ + t.v]; K.add({ x: w[0], z: w[1], k: 'demon', fn: (b, lod) => Z.deadTree(b, lod, w[0], t.h + Z.OY, w[1], t.s, t.seed) }); }
})();
