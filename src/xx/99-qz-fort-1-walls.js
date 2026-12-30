// 99-qz-fort-1-walls.js — 鎮河水寨的骨架：寨牆（石腳、木骨夯土、垛口、可走的牆道）、寨門、四座望樓、登牆石階、駁岸、台地擋土牆。
//   版面在 98-qz-fort-ground.js（XX.qzFortL，世界座標）。樓上樓下都走 lod 3 的碰撞面；石階與駁岸另走 hAt（人、妖都認）。
//   共用工具 XX.qzFortK 給 -2 水關、-3 殿閣、-4 各家站臺用。
(() => {
  'use strict';
  const XX = window.XX, K = XX && XX.qzKit, L = XX && XX.qzFortL; if (!K || !K.parts || !L || typeof hAt !== 'function') return;
  const P = K.parts, M = K.M, TC = P.TC, PI = Math.PI, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, Y = L.Y, G0 = L.G;
  const C = { AS: [.80, .81, .79], WET: [.52, .58, .51], EA: [1.02, .96, .86], BR: [.86, .85, .82], LT: [1.02, 1.01, .97], DK: [.60, .62, .64], IR: [1.05, 1.05, 1.1], TILE: [.74, .80, .84], RIDGE: [.92, .90, .84], RED: TC.red, GREEN: [.42, 1.7, 1.55], WD: [.74, .60, .48], WD2: [.90, .76, .62], GOLD: [1.5, 1.25, .7], FLAG: [.60, .075, .055] };
  const put = (x, h, z, yaw, fn, o) => { const it = Object.assign({ x, z, k: 'fort', fn(b, lod) { b.push(x, Y(h), z, yaw || 0); fn(b, lod); b.pop(); } }, o); K.add(it); return it; };
  const lamp = (x, h, z, o) => K.lamp(Object.assign({ x, y: Y(h), z, R: 9, k: 1, h: .7, c: [1, .54, .22], ck: 0 }, o));
  const col = (x, z, hw, hd, yaw, h0, h1) => { (XX.colliders = XX.colliders || []).push({ x, z, hw, hd, yaw: yaw || 0, bot: Y(h0), top: Y(h1), fort: 1 }); };
  const rnd = (a, b) => P.rng(P.hash(a, b));

  // ---- 字：圖集滿了，寨裡的匾與旗字另有一張小圖，見 -4 的畫法 ------------------------------------------------------------
  const text = [];                                                                                         // { w 字, x, y, z, yaw, W, H, c, v 直書, wave }
  // ---- 零件 -----------------------------------------------------------------------------------------------
  // 火盆：石座加鐵盆
  function fire(x, h, z, s, stone) { put(x, h, z, 0, (b, lod) => { if (stone !== 0) { if (lod === 3) { b.mat(0); b.box(0, 0, 0, 1.1 * s, .7 + s, 1.1 * s); return; } b.mat(M.STONE, C.AS); b.box(0, -.2, 0, 1.15 * s, .75, 1.15 * s, { ch: .05 }); P.brazier(b, lod, 0, .55, 0, 1.15 * s); } else P.brazier(b, lod, 0, 0, 0, s); }); lamp(x, h + (stone === 0 ? 1.2 : 1.8) * s, z, { R: 10, k: 1.2, ck: 7, h: .5, c: [1, .48, .18] }); }
  // 開敞的木樓一層：柱、額枋、斗栱、欄、屋頂。hw/hd 半寬半深，nx/nz 間數；o.lat 哪幾面上半裝橫披格子
  function frame(b, lod, y, hw, hd, h, nx, nz, o) {
    o = o || {}; const c = o.c || C.RED, m = o.m || M.LACQ, f = lod < 2, r = o.r || .19, X = i => lerp(-hw, hw, i / nx), Z = j => lerp(-hd, hd, j / nz);
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { if (i > 0 && i < nx && j > 0 && j < nz) continue; if (o.skip && o.skip(X(i), Z(j))) continue; P.column(b, lod, X(i), y, Z(j), h, r, c, { m, stone: !!o.stone }); }
    if (lod === 3) return; b.mat(M.LACQ, o.g || C.GREEN); for (const s of [-1, 1]) { b.box(0, y + h - .42, s * hd, hw * 2 + .5, .36, .24, { ch: .02, skip: 0, a0: .6, a1: .5 }); b.box(s * hw, y + h - .42, 0, .24, .36, hd * 2 + .4, { ch: .02, skip: 0, a0: .6, a1: .5 }); }
    if (f) { b.mat(m, c); for (const s of [-1, 1]) { b.box(0, y + h - .95, s * hd, hw * 2, .16, .14, { skip: 0 }); b.box(s * hw, y + h - .95, 0, .14, .16, hd * 2, { skip: 0 }); }
      const sp = o.sp || 1.35; for (const s of [-1, 1]) { const n = Math.max(2, Math.round(hw * 2 / sp)), k = Math.max(2, Math.round(hd * 2 / sp)); for (let i = 0; i <= n; i++) P.dougong(b, lod, lerp(-hw, hw, i / n), y + h - .06, s * hd, .62, C.GREEN, s > 0 ? 0 : PI); for (let i = 1; i < k; i++) P.dougong(b, lod, s * hw, y + h - .06, lerp(-hd, hd, i / k), .62, C.GREEN, s * PI / 2); }
      if (lod === 0) { b.mat(m, c); for (let i = 0; i < nx; i++) for (const s of [-1, 1]) for (const e of [0, 1]) b.beam([X(i + e), y + h - 1.5, s * hd], [lerp(X(i + e), X(i + 1 - e), .24), y + h - .95, s * hd], .1, .12); } }
    if (o.floor) { b.mat(M.PLANK, C.WD); b.box(0, y - .16, 0, hw * 2 + .3, .2, hd * 2 + .3, { skip: 0 }); }
  }
  // 欄杆一段 (x0,z0)→(x1,z1)
  const rail = (b, lod, x0, z0, x1, z1, y, h, c, m) => { const n = hyp(x1 - x0, z1 - z0); if (n < .25) return; b.push(x0, y, z0, Math.atan2(x1 - x0, z1 - z0) - PI / 2); if (lod === 3) { b.mat(0); b.box(n / 2, 0, 0, n, h + .1, .16, { skip: 4 }); } else P.rail(b, lod, n, 0, h, c || C.RED, { m: m || M.LACQ }); b.pop(); };
  // 旗：立桿、橫桿、直幅；字寫進 text
  function flag(x, h, z, H, c, w, o) {
    o = o || {}; const yaw = o.yaw || 0, W = o.W || 1.5, hh = o.hh || H * .5; put(x, h, z, yaw, (b, lod) => { if (lod === 3) return; b.mat(M.WOOD, TC.dark); b.pole([0, 0, 0], [0, H, 0], .09, .05, lod ? 5 : 8, 0); b.mat(M.IRON, C.IR); b.pole([0, H, 0], [0, H + .55, 0], .06, .004, lod ? 4 : 6, 0); b.mat(M.WOOD, TC.dark); b.pole([-.12, H - .25, .06], [W + .2, H - .25, .06], .035, .03, 5, 0);
      b.push(.1 + W / 2, H - .28, .07); P.banner(b, lod, 0, 0, 0, W, hh, c); if (o.trim && lod < 2) { b.mat(M.CLOTH, o.trim); for (const e of [-1, 1]) { b.box(e * (W / 2 - .05), -hh, .03, .09, hh, .012, { skip: 0 }); b.box(e * (W / 2 - .05), -hh, -.03, .09, hh, .012, { skip: 0 }); } b.box(0, -hh - .02, 0, W, .1, .06, { skip: 0 }); } if (o.patch && lod < 2) o.patch(b, W, hh);
      if (o.tail && lod < 2) { b.mat(M.CLOTH, o.tail); for (const e of [-1, 1]) b.sheet((s, t) => [e * W * .3 + (s - .5) * .22 + sin(t * 5 + e) * .06, -hh - t * .9, sin(t * 6 + e) * .08], 1, 4, .22, .9, (s, t) => .7 + t * .3); } b.pop(); });
    if (w) for (const s of [0, PI]) { const q = .1 + W / 2, sg = s ? -1 : 1; text.push({ w, x: x + q * cos(yaw) + sin(yaw) * (.07 + sg * .1), y: Y(h + H - .28 - hh * .42), z: z - q * sin(yaw) + cos(yaw) * (.07 + sg * .1), yaw: yaw + s, W: W * .78, H: W * .78 * (w.length > 1 ? w.length : 1), v: 1, c: o.tc || [.95, .86, .62] }); }
  }
  const board = (x, h, z, yaw, w, W, H, c) => { put(x, h, z, yaw, (b, lod) => { if (lod === 3) return; b.mat(M.PLANK, [.12, .16, .20]); b.box(0, 0, 0, W, H, .1, { ch: .02, skip: 0 }); if (lod < 2) { b.mat(M.BRONZE, C.GOLD); for (const e of [0, H - .07]) b.box(0, e, .03, W + .06, .07, .1, { ch: .015, skip: 0 }); for (const s of [-1, 1]) b.box(s * W / 2, 0, .03, .07, H, .1, { ch: .015, skip: 0 }); } }); text.push({ w, x: x + sin(yaw) * .075, y: Y(h + H / 2), z: z + cos(yaw) * .075, yaw, W: W * .9, H: Math.min(H * .8, W * .9 / w.length * 1.05), c: c || [1.0, .78, .36] }); };

  // ---- 夯土寨牆：石腳、立柱橫木、夯土，頂上木板牆道 ------------------------------------------------------------------------
  const FOOT = 1.9, isRamp = w => w.ramp || null;
  const walkH = L.walkH = (w, s) => { const n = w.n; return w.ramp ? lerp(w.ha, w.hb, clamp((s - w.ramp[0]) / (w.ramp[1] - w.ramp[0]), 0, 1)) : lerp(w.ha, w.hb, clamp(s / n, 0, 1)); };
  for (const w of L.walls) { const dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1]; w.n = hyp(dx, dz); w.e = [dx / w.n, dz / w.n]; w.o = [-w.e[1] * w.out, w.e[0] * w.out]; w.yaw = Math.atan2(w.o[0], w.o[1]); w.at = (s, l) => [w.a[0] + w.e[0] * s + w.o[0] * (l || 0), w.a[1] + w.e[1] * s + w.o[1] * (l || 0)]; }
  const onWall = (id) => L.walls.find(w => w.id === id);
  // 內側欄杆要讓開的地方：石階頂、樓門
  const gapIn = (w, s) => { const p = w.at(s, -w.w / 2 - .4); for (const t of L.stairs) { if (t.open) continue; const dx = t.b[0] - t.a[0], dz = t.b[1] - t.a[1], n = hyp(dx, dz), q = ((p[0] - t.a[0]) * dx + (p[1] - t.a[1]) * dz) / n, l = Math.abs((p[0] - t.a[0]) * dz - (p[1] - t.a[1]) * dx) / n; if (l < t.w / 2 + .5 && q > n - .3 && q < n + L.land) return true; } return false; };
  function wallPiece(w, s0, s1, bot) {                                                                      // bot：門洞上的一段從這個高度起
    const sm = (s0 + s1) / 2, p = w.at(sm), len = s1 - s0, dir = w.out, T = w.w, h0 = walkH(w, s0), h1 = walkH(w, s1), hl = dir > 0 ? h0 : h1, hr = dir > 0 ? h1 : h0, g = w.g, seed = P.hash(p[0], p[1]);
    put(p[0], g, p[1], w.yaw, (b, lod) => {
      const HL = hl - g, HR = hr - g, x0 = -len / 2, x1 = len / 2, zz = T / 2, y0 = bot === undefined ? -2 : bot - g, f = lod < 2, top = x => lerp(HL, HR, (x - x0) / len);
      const face = (m, c, ya, yb, z, a0, a1, s) => { b.mat(m, c); if (m === M.ASHLAR) b.aux(1); const ta = yb === null, A = [s > 0 ? x0 : x1, ya, s * z[0]], B = [s > 0 ? x1 : x0, ya, s * z[0]]; b.face(A, B, [B[0], ta ? top(B[0]) : yb, s * z[1]], [A[0], ta ? top(A[0]) : yb, s * z[1]], (seed * 40) | 0, ya, 0, a0, a1); };
      if (lod === 3) { b.mat(0); b.beam([x0, HL - .25, 0], [x1, HR - .25, 0], T, .5); for (const s of [-1, 1]) face(0, null, y0, null, [zz, zz], 1, 1, s); b.face([x0, y0, zz], [x0, y0, -zz], [x0, HL, -zz], [x0, HL, zz]); b.face([x1, y0, zz], [x1, y0, -zz], [x1, HR, -zz], [x1, HR, zz]); if (bot !== undefined) b.face([x0, y0, zz], [x1, y0, zz], [x1, y0, -zz], [x0, y0, -zz]); }
      else if (bot === undefined) for (const s of [-1, 1]) { face(M.ASHLAR, C.AS, -2, FOOT, [zz + .42, zz + .22], .7, 1, s); b.mat(M.STONE, C.LT); if (f) b.box(0, FOOT - .1, s * (zz + .2), len, .2, .34, { ch: .04, skip: 3 }); face(M.EARTH, C.EA, FOOT, null, [zz + .06, zz], .95, .8, s); }
      else { for (const s of [-1, 1]) face(M.EARTH, C.EA, y0, null, [zz + .02, zz], .9, .8, s); b.mat(M.WOOD, TC.dark); if (f) { for (let i = -2; i <= 2; i++) b.box(0, y0 - .3, i * T / 4.4, len + 1.2, .34, .5, { ch: .03, skip: 0 }); } else b.box(0, y0 - .3, 0, len + 1.2, .34, T + .2, { skip: 0 }); }
      // 木骨：立柱、兩道橫枋、鐵箍
      if (lod < 3) { const n = Math.max(1, Math.round(len / 2.9)); b.mat(M.WOOD, C.WD); for (const s of [-1, 1]) { const yb = bot === undefined ? FOOT : y0; if (f) for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), xx = clamp(x, x0 + .12, x1 - .12); b.seed(i * 31 + 7); b.box(xx, yb, s * (zz + .09), .26, top(xx) - yb + .02, .2, { ch: .025, skip: 12, a0: .8 }); }
          for (const q of [.36, .74]) { const ya = lerp(yb, HL, q), yc = lerp(yb, HR, q); b.beam([x0, ya, s * (zz + .1)], [x1, yc, s * (zz + .1)], .2, .2, { noCap: 1 }); }
          if (lod === 0) { b.mat(M.IRON, C.IR); for (let i = 0; i <= n; i++) for (const q of [.36, .74]) { const x = clamp(lerp(x0, x1, i / n), x0 + .12, x1 - .12), y = lerp(yb, top(x), q); b.box(x, y - .14, s * (zz + .1), .3, .06, .24, { skip: 0 }); b.box(x, y + .09, s * (zz + .1), .3, .06, .24, { skip: 0 }); b.pole([x, y, s * (zz + .2)], [x, y, s * (zz + .26)], .05, .02, 6, 2); } b.mat(M.WOOD, C.WD); } }
        // 牆道
        b.mat(M.PLANK, C.WD2); b.beam([x0, HL - .04, 0], [x1, HR - .04, 0], T + .5, .12, { noCap: 1 }); if (f) { b.mat(M.WOOD, TC.dark); for (const s of [-1, 1]) b.beam([x0, HL - .1, s * (zz + .22)], [x1, HR - .1, s * (zz + .22)], .16, .3, { noCap: 1 }); if (Math.abs(HL - HR) > .4) { b.mat(M.WOOD, C.WD); const k = Math.round(len / .55); for (let i = 0; i < k; i++) { const x = lerp(x0, x1, (i + .5) / k); b.box(x, top(x), 0, .09, .07, T - .6, { skip: 4 }); } } } }
      // 外側垛牆、內側欄
      const bow = s => w.bast.some(q => Math.abs(s - q.s) < q.w / 2 + .1), S = x => sm + x * dir, cr = (xa, xb) => { const m = (xa + xb) / 2, l = xb - xa; if (l < .2) return; const ya = top(xa), yb = top(xb);
        if (lod === 3) { b.mat(0); b.beam([xa, ya + .6, zz - .22], [xb, yb + .6, zz - .22], .44, 1.2); return; } b.mat(M.BRICK, C.BR); if (Math.abs(ya - yb) < .01) b.box(m, ya, zz - .22, l, .95, .42, { a0: .8 }); else b.beam([xa, ya + .47, zz - .22], [xb, yb + .47, zz - .22], .42, .95);
        const n = Math.max(1, Math.round(l / 1.75)); for (let i = 0; i < n; i++) { const x = lerp(xa, xb, (i + .5) / n); P.merlon(b, lod, x, top(x) + .9, zz - .22, 1.12, .95, .42); } };
      const cuts = [x0, x1]; for (const q of w.bast) for (const e of [-1, 1]) { const x = (q.s + e * q.w / 2 - sm) * dir; if (x > x0 && x < x1) cuts.push(x); } cuts.sort((a, c) => a - c); for (let i = 0; i < cuts.length - 1; i++) if (!bow(S((cuts[i] + cuts[i + 1]) / 2))) cr(cuts[i], cuts[i + 1]);
      let xa = x0; const st = .3, N = Math.round(len / st); let open = gapIn(w, S(x0 + .01)); for (let i = 1; i <= N; i++) { const x = x0 + len * i / N, o2 = gapIn(w, S(Math.min(x, x1 - .01))); if (o2 !== open || i === N) { if (!open) { b.push(0, 0, 0); const ya = top(xa), yb = top(x), n = x - xa; if (n > .3) { if (Math.abs(ya - yb) < .02) rail(b, lod, xa, -zz - .1, x, -zz - .1, ya, .95, C.WD, M.WOOD); else { b.mat(M.WOOD, C.WD); b.beam([xa, ya + .95, -zz - .1], [x, yb + .95, -zz - .1], .1, .12); b.beam([xa, ya + .5, -zz - .1], [x, yb + .5, -zz - .1], .06, lod === 3 ? .9 : .08); const k = Math.max(1, Math.round(n / 1.6)); for (let q = 0; q <= k; q++) { const xx = lerp(xa, x, q / k); b.box(xx, top(xx), -zz - .1, .1, 1.05, .1); } } } b.pop(); } xa = x; open = o2; } }
      if (lod === 3) return;
    });
  }
  // 馬面：外側加厚的墩臺，架床弩
  function bastion(w, q) { const h = w.ha, p = w.at(q.s, w.w / 2 + q.d / 2 - .1), H = h - w.g; put(p[0], w.g, p[1], w.yaw, (b, lod) => { const W = q.w, D = q.d + .2; if (lod === 3) { b.mat(0); b.box(0, -5, 0, W, H + 5, D); b.box(0, H, D / 2 - .2, W, .8, .4); for (const s of [-1, 1]) b.box(s * (W / 2 - .2), H, 0, .4, 1.1, D); return; }
      const f = lod < 2; b.mat(M.ASHLAR, C.WET).aux(1); b.tbox(0, -5.2, 0, W + 1.2, D + 1.2, W + .7, D + .7, 3.2, { a0: .6, skip: 12 }); b.mat(M.ASHLAR, C.AS).aux(1); b.tbox(0, -2, 0, W + .7, D + .7, W, D, H + 1.9, { a0: .8, skip: 4, v0: -2 }); b.mat(M.FLAG, C.LT).aux(1); b.box(0, H - .1, 0, W + .3, .12, D + .3, { ch: .03 }); b.mat(M.BRICK, C.BR); b.box(0, H, D / 2 - .2, W, .7, .4); for (const s of [-1, 1]) { b.box(s * (W / 2 - .2), H, 0, .4, .95, D); P.merlon(b, lod, s * (W / 2 - .55), H + .7, D / 2 - .2, 1.0, 1.05, .4); P.merlon(b, lod, s * (W / 2 - .2), H + .95, -.3, .4, .8, 1.0); }
      if (f) { b.mat(M.STONE, C.LT); for (const s of [-1, 1]) for (const y of [H * .35, H * .7]) b.box(s * W * .28, y, D / 2 + .02 + .35 * (1 - y / H), .34, .3, .5, { ch: .04, skip: 0 }); } }); col(p[0], p[1], q.w / 2, q.d / 2, w.yaw, -4, h - .5); }
  for (const w of L.walls) {
    const ends = [0]; for (const o of w.open) ends.push(o.s - o.w / 2, o.s + o.w / 2); ends.push(w.n);
    for (let i = 0; i < ends.length - 1; i += 2) { const a = ends[i], c = ends[i + 1]; if (c - a < .1) continue; const n = Math.max(1, Math.round((c - a) / 10)); for (let k = 0; k < n; k++) wallPiece(w, lerp(a, c, k / n), lerp(a, c, (k + 1) / n)); const m = w.at((a + c) / 2); col(m[0], m[1], (c - a) / 2, w.w / 2, w.yaw, w.g - 4, Math.min(w.ha, w.hb) - .6); }
    for (const o of w.open) if (o.k !== 'main' && !(o.k === 'quay' && w.id === 'N_river')) wallPiece(w, o.s - o.w / 2, o.s + o.w / 2, w.g + o.h);
    for (const q of w.bast) bastion(w, q);
  }

  // ---- 寨門：厚一倍的門墩、排叉柱門道、鐵葉大門、門樓 --------------------------------------------------------------------------
  function leaves(b, lod, w, h, z, ang) { for (const s of [-1, 1]) { b.push(s * (w / 2 - .12), 0, z, s * ang); const l = w / 2 - .25; if (lod === 3) { b.mat(0); b.box(-s * l / 2, 0, 0, l, h, .26); b.pop(); continue; } b.mat(M.PLANK, [.62, .34, .27]); b.box(-s * l / 2, .08, 0, l, h - .1, .2, { skip: 0, a0: .7 }); b.mat(M.IRON, C.IR); for (const y of [.35, h * .5, h - .4]) b.box(-s * l / 2, y, 0, l + .02, .17, .26, { skip: 0 }); if (lod === 0) for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) for (const f of [-1, 1]) b.pole([-s * (i + .5) * l / 5, .75 + j * (h - 1.1) / 7, f * .1], [-s * (i + .5) * l / 5, .75 + j * (h - 1.1) / 7, f * .17], .055, .015, 6, 2); b.pop(); } }
  function gate(w, o, big) {
    const p = w.at(o.s), yaw = w.yaw, H = w.ha - w.g, W = o.w, h = o.h, D = 3.6, X = W / 2 + 4.2, hall = big ? { hw: 6.4, hd: 2.9 } : { hw: 5, hd: 2.7 };
    put(p[0], w.g, p[1], yaw, (b, lod) => { const f = lod < 2;
      for (const s of [-1, 1]) { const cx = s * (W / 2 + 2.1); if (lod === 3) { b.mat(0); b.box(cx, -2, 0, 4.2, H + 2, D * 2); continue; } b.mat(M.ASHLAR, C.AS).aux(1); b.tbox(cx, -2, 0, 4.2, D * 2 + .9, 4.2, D * 2 + .4, 4.2, { a0: .72, v0: -2 }); b.mat(M.STONE, C.LT); if (f) b.box(cx, 2.1, 0, 4.24, .22, D * 2 + .6, { ch: .04, skip: 0 }); b.mat(M.BRICK, C.BR); b.tbox(cx, 2.2, 0, 4.2, D * 2 + .16, 4.2, D * 2, H - 2.2, { v0: 2.2 }); }
      if (lod === 3) { b.mat(0); b.box(0, h, 0, W, H - h, D * 2); } else {
        b.mat(M.WOOD, TC.dark); const n = f ? 8 : 3; for (let i = 0; i < n; i++) { const z = lerp(-D + .3, D - .3, i / (n - 1)); for (const s of [-1, 1]) { b.box(s * (W / 2 - .17), 0, z, .34, h - .3, .36, { ch: .03, a0: .75, a1: .55 }); if (f) b.beam([s * (W / 2 - .15), h - 1.4, z], [s * (W / 2 - 1.2), h - .3, z], .2, .24, { ao: .6 }); } b.box(0, h - .36, z, W, .42, .4, { ch: .03, skip: 0, a0: .5 }); }
        b.mat(M.PLANK, TC.dark); b.box(0, h - .02, 0, W, .2, D * 2, { skip: 3, a0: .45 }); b.mat(M.BRICK, C.BR); b.box(0, h + .15, 0, W, H - h - .15, D * 2, { skip: 7 }); b.mat(M.FLAG, [.72, .71, .68]).aux(0); b.box(0, -.4, 0, W, .43, D * 2 + 1.4, { skip: 4 }); }
      leaves(b, lod, W - .68, h - .5, -1.2, 1.46);
      if (lod < 3) { b.mat(M.FLAG, C.LT).aux(1); b.box(0, H - .02, 0, X * 2, .08, D * 2 + .2, { skip: 4 }); b.mat(M.STONE, C.LT); for (const s of [-1, 1]) b.box(0, H - .5, s * D, X * 2 + .2, .22, .3, { ch: .04, skip: 0 }); }
      // 垛口：朝外高，朝內矮；兩側接牆道處留口
      for (const s of [-1, 1]) { const z = s * (D - .22); if (lod === 3) { b.mat(0); b.box(0, H, z, X * 2, 1.15, .44); for (const e of [-1, 1]) b.box(e * (X - .2), H, s * (w.w / 2 + D) / 2, .4, 1.1, D - w.w / 2); continue; } b.mat(M.BRICK, C.BR); b.box(0, H, z, X * 2, s > 0 ? .95 : .8, .42, { a0: .8 }); for (const e of [-1, 1]) b.box(e * (X - .2), H, s * (w.w / 2 + D) / 2, .4, .95, D - w.w / 2); if (s > 0) for (let i = 0, k = Math.round(X * 2 / 1.75); i < k; i++) P.merlon(b, lod, lerp(-X, X, (i + .5) / k), H + .9, z, 1.12, .95, .42); }
      // 門樓
      const { hw, hd } = hall, y = H + .06; frame(b, lod, y, hw, hd, 3.5, big ? 4 : 3, 2, { skip: (x, z) => Math.abs(z) < .1 }); if (big) {
        P.roof(b, lod, { kind: 'skirt', hw, hd, iw: hw - 1.3, id: hd - 1.0, ov: 1.5, ovx: 1.5, cy: y + 3.9, rh: 1.35, up: .6, rich: 1, wood: C.RED, tint: C.TILE, rtint: C.RIDGE, sd: 5 }); const y2 = y + 5.0, w2 = hw - 1.3, d2 = hd - 1.0; b.mat(M.LACQ, C.RED); b.box(0, y2 - .3, 0, w2 * 2 - .2, 2.4, d2 * 2 - .2); if (lod < 3) for (const s of [-1, 1]) { b.push(0, y2, s * (d2 - .1), s > 0 ? 0 : PI); for (let i = 0; i < 5; i++) P.lattice(b, lod, lerp(-w2, w2, i / 5) + .12, .2, .03, w2 * .4 - .24, 1.35, 1 + (i & 1), C.RED, .85, { m: M.LACQ }); b.pop(); } frame(b, lod, y2, w2, d2, 2.1, 5, 1, { r: .15 });
        P.roof(b, lod, { kind: 'xie', hw: w2, hd: d2, ov: 1.6, ovx: 1.5, cy: y2 + 2.4, rh: 2.7, up: .8, rich: 1, wood: C.RED, tint: C.TILE, rtint: C.RIDGE, sd: 6, tc: .5 }); }
      else P.roof(b, lod, { kind: 'xie', hw, hd, ov: 1.5, ovx: 1.4, cy: y + 3.9, rh: 2.7, up: .75, rich: 1, wood: C.RED, tint: C.TILE, rtint: C.RIDGE, sd: 9, tc: .5 });
      if (f) for (const s of [-1, 1]) for (const e of [-1, 1]) P.lantern(b, lod, s * hw * .5, y + 2.6, e * (hd + .3), .32, [1, .42, .2], { cord: .6 });
      // 門前燈
      if (lod < 3) for (const s of [-1, 1]) for (const e of [-1, 1]) { b.mat(M.WOOD, TC.dark); b.beam([s * (W / 2 + .7), h - .3, e * D], [s * (W / 2 + .7), h - .1, e * (D + 1.1)], .12, .14); P.lantern(b, lod, s * (W / 2 + .7), h - 1.25, e * (D + .95), .36, [1, .44, .2], { cord: .5 }); }
    });
    for (const s of [-1, 1]) { const q = w.at(o.s + s * (W / 2 + 2.1)); col(q[0], q[1], 2.1, D, yaw, w.g - 4, w.ha - .6); for (const e of [-1, 1]) { const l = w.at(o.s + s * (W / 2 + .7), e * (D + 1)); lamp(l[0], w.g + h - 1.2, l[1], { R: 10 }); } }
    const c = w.at(o.s, hall.hd + .4); lamp(c[0], w.ha + 2.6, c[1], { R: 7, k: .8 });
    return { p, D, H };
  }
  { const w = onWall('S_south'), o = w.open[0]; gate(w, o, 1); const p = w.at(o.s, 3.74), q = w.at(o.s, -3.74); board(p[0], G0 + o.h - .02, p[1], w.yaw, '鎮河水寨', 5.2, 1.3); board(q[0], G0 + o.h + .1, q[1], w.yaw + PI, '守土安瀾', 4.2, 1.05);
    for (const s of [-1, 1]) { const f = w.at(o.s + s * 5.4, 6); fire(f[0], G0, f[1], 1); const g = w.at(o.s + s * 8.6, 5); flag(g[0], G0, g[1], 9, C.FLAG, '鎮', { yaw: w.yaw, W: 1.7, hh: 5, trim: [.86, .62, .22] }); } }
  { const w = onWall('N_river'), o = w.open[0]; gate(w, o, 0); const p = w.at(o.s, 3.74); board(p[0], G0 + o.h - .1, p[1], w.yaw, '同舟共濟', 4.2, 1.05); for (const s of [-1, 1]) { const f = w.at(o.s + s * 4.6, 4.7); fire(f[0], G0, f[1], .8); } }
  // 小門：木門框、提起的鐵柵
  for (const [id, k] of [['S_river', 'slip'], ['S_river', 'quay'], ['N_west', 'postern']]) { const w = onWall(id), o = w.open.find(q => q.k === k), p = w.at(o.s); put(p[0], w.g, p[1], w.yaw, (b, lod) => { const W = o.w, T = w.w + .5; if (lod === 3) return; b.mat(M.ASHLAR, C.AS).aux(1); for (const s of [-1, 1]) b.box(s * (W / 2 - .05), -4, 0, .3, 4 + o.h - .3, T + .5, { a0: .7 }); b.mat(M.WOOD, TC.dark); for (const s of [-1, 1]) for (const e of [-1, 1]) b.box(s * (W / 2 - .2), 0, e * (T / 2), .34, o.h, .34, { ch: .03 }); b.box(0, o.h - .42, T / 2, W, .4, .36, { ch: .03, skip: 0 }); b.box(0, o.h - .42, -T / 2, W, .4, .36, { ch: .03, skip: 0 });
      b.mat(M.IRON, [.75, .75, .8]); const n = lod < 2 ? Math.round(W / .5) : Math.round(W / 1.1); for (let i = 1; i < n; i++) { const x = lerp(-W / 2, W / 2, i / n); b.box(x, o.h - 1.35, 0, .1, 1.0, .1, { skip: 0 }); if (lod < 2) b.tbox(x, o.h - 1.7, 0, .01, .01, .1, .1, .35, { skip: 0 }); } for (const y of [o.h - 1.2, o.h - .8]) b.box(0, y, 0, W - .3, .1, .14, { skip: 0 });
      if (lod < 2) for (const e of [-1, 1]) for (const s of [-1, 1]) P.lantern(b, lod, s * (W / 2 - .9), o.h - 1.2, e * (T / 2 + .25), .26, [1, .5, .22], { cord: .5 }); }); for (const e of [-1, 1]) { const l = w.at(o.s, e * 2.4); lamp(l[0], w.g + o.h - 1.2, l[1], { R: 9 }); } }

  // ---- 望樓：石墩到牆道高，上面木樓一層（樓梯在裡面），頂上弩臺與歇山頂 -----------------------------------------------------------
  const B = 4.2, SW = 1.4;                                                                                 // 半邊、梯寬
  function tower(t) {
    const H0 = t.fl, H1 = t.top, dh = H1 - H0, A = t.A, g = t.g, mz = t.mz, r1 = -2.5, r0 = 2.9, sc = -B + .3 + SW / 2 + .05;                // 樓梯本地座標：第一段沿 −x、第二段沿 −z（mz 翻轉）
    const side = { '+x': PI / 2, '-x': -PI / 2, '+z': 0, '-z': PI };
    put(t.x, 0, t.z, 0, (b, lod) => { const f = lod < 2;
      if (lod === 3) { b.mat(0); b.box(0, -3.5, 0, B * 2, H0 + 3.5, B * 2); } else { b.mat(M.ASHLAR, C.WET).aux(1); b.tbox(0, -3.6, 0, B * 2 + 1.7, B * 2 + 1.7, B * 2 + 1.1, B * 2 + 1.1, 4.4, { a0: .6, skip: 12 }); b.mat(M.ASHLAR, C.AS).aux(1); b.tbox(0, .8, 0, B * 2 + 1.1, B * 2 + 1.1, B * 2 + .1, B * 2 + .1, H0 - .9, { a0: .85, skip: 4, v0: .8 }); b.mat(M.STONE, C.LT); if (f) { for (const y of [H0 * .5, H0 - .42]) b.box(0, y, 0, B * 2 + (y < H0 * .7 ? .75 : .35), .24, B * 2 + (y < H0 * .7 ? .75 : .35), { ch: .05, skip: 0 }); }
        if (lod === 0) { b.mat(M.ASHLAR, C.DK).aux(1); for (const s of [-1, 1]) for (const e of [-1, 1]) for (let y = 1, i = 0; y < H0 - .8; y += .62, i++) { const k = B + .5 - (y - .8) / (H0 - .9) * .5; b.box(s * (k - .3), y, e * (k - .3), .8 + (i & 1) * .25, .56, .8 + (i & 1 ? 0 : .25), { ch: .04, skip: 0 }); } } b.mat(M.PLANK, C.WD2); b.box(0, H0 - .1, 0, B * 2 + .4, .12, B * 2 + .4, { skip: 4 }); }
      // 樓身：角柱、木板牆、門洞、橫窗
      const h = dh - .3; for (const k in side) { b.push(0, H0, 0, side[k]); const ds = t.doors.filter(d => d[0] === k).map(d => ({ '+z': d[1], '-z': -d[1], '+x': -d[1], '-x': d[1] })[k]), cut = [-B]; ds.sort((a, c) => a - c).forEach(d => cut.push(d - .85, d + .85)); cut.push(B);
        for (let i = 0; i < cut.length; i += 2) { const a = cut[i], c = cut[i + 1], w = c - a; if (w < .15) continue; if (lod === 3) { b.mat(0); b.box((a + c) / 2, 0, B - .12, w, h, .24); continue; } b.mat(M.PLANK, C.WD); b.box((a + c) / 2, 0, B - .12, w, h, .16, { a0: .7, a1: .6 }); }
        for (const d of ds) { if (lod === 3) { b.mat(0); b.box(d, 2.5, B - .12, 1.7, h - 2.5, .24); continue; } b.mat(M.PLANK, C.WD); b.box(d, 2.5, B - .12, 1.7, h - 2.5, .16, { a0: .6 }); b.mat(M.WOOD, TC.dark); for (const s of [-1, 1]) b.box(d + s * .85, 0, B - .1, .18, 2.6, .34, { ch: .02 }); b.box(d, 2.45, B - .1, 1.9, .2, .34, { ch: .02, skip: 0 }); }
        if (lod < 3) { b.mat(M.LACQ, C.RED); for (const x of [-B, B]) b.box(x, 0, B - .08, .36, h, .36, { ch: .04 }); if (f) for (const x of [-1.4, 1.4]) if (!ds.some(d => Math.abs(d - x) < 1.1)) b.box(x, 0, B - .02, .2, h, .16, { ch: .02 }); b.mat(M.WOOD, TC.dark); for (const y of [.1, h * .55, h - .4]) if (y > .5 || !ds.length) b.box(0, y, B - .02, B * 2, .24, .16, { ch: .02, skip: 0 }); const wy = Math.max(2.9, h * .55 + .3), wh = Math.min(1.5, h - wy - .5); if (wh > .6) for (const x of [-2.7, 0, 2.7]) P.lattice(b, lod, x - 1, wy, B - .02, 2, wh, 0, TC.dark, .85);
          if (f) { b.mat(M.LACQ, C.RED); for (const x of [-3.4, -1.2, 1.2, 3.4]) b.beam([x, h - 1.15, B], [x, h + .1, B + .95], .16, .2); } } b.pop(); }
      // 弩臺板：讓開梯口
      b.push(0, 0, 0, A); const q = z => z * mz, slab = (x0, x1, z0, z1, y, th, m, c) => { b.mat(m, c); const a = Math.min(q(z0), q(z1)), d = Math.max(q(z0), q(z1)); b.box((x0 + x1) / 2, y - th, (a + d) / 2, x1 - x0, th, d - a, { skip: 0 }); }, E = B + .85, hz = -B + .25, hx0 = r1 - .1, hx1 = r0;
      for (const [x0, x1, z0, z1] of [[-E, E, hz + SW + .15, E], [-E, E, -E, hz], [-E, hx0, hz, hz + SW + .15], [hx1, E, hz, hz + SW + .15]]) slab(x0, x1, z0, z1, H1, lod === 3 ? .2 : .16, M.PLANK, C.WD2);
      // 兩段梯、轉角平臺、梯欄
      const mid = (H0 + H1) / 2, st = (A0, A1) => { const [x0, y0, z0] = A0, [x1, y1, z1] = A1; if (lod === 3) { const al = Math.abs(x1 - x0) > .1, w = SW / 2; b.mat(0); al ? b.face([x0, y0, q(z0 - w)], [x1, y1, q(z0 - w)], [x1, y1, q(z0 + w)], [x0, y0, q(z0 + w)]) : b.face([x0 - w, y0, q(z0)], [x0 + w, y0, q(z0)], [x0 + w, y1, q(z1)], [x0 - w, y1, q(z1)]); return; }
        const al = Math.abs(x1 - x0) > .1, n = f ? Math.round((y1 - y0) / .24) : 6; b.mat(M.PLANK, C.WD2); for (let i = 0; i < n; i++) { const u = (i + .5) / n, y = lerp(y0, y1, (i + 1) / n); b.box(lerp(x0, x1, u), y - .07, q(lerp(z0, z1, u)), al ? Math.abs(x1 - x0) / n + .05 : SW, .07, al ? SW : Math.abs(z1 - z0) / n + .05, { skip: 0 }); } b.mat(M.WOOD, TC.dark); for (const s of [-1, 1]) al ? b.beam([x0, y0 - .1, q(z0 + s * SW / 2)], [x1, y1 - .1, q(z0 + s * SW / 2)], .1, .28) : b.beam([x0 + s * SW / 2, y0 - .1, q(z0)], [x0 + s * SW / 2, y1 - .1, q(z1)], .1, .28); };
      st([sc, H0, r0], [sc, mid, r1]); slab(sc - SW / 2, sc + SW / 2, r1 - SW - .05, r1, mid, .14, M.PLANK, C.WD2); st([r1, mid, sc], [r0, H1, sc]);
      if (lod === 3) { b.mat(0); b.beam([sc + SW / 2, H0 + .4, q(r0 - .6)], [sc + SW / 2, mid + .45, q(r1)], .1, 1.0); b.beam([r1, mid + .45, q(sc + SW / 2)], [r0, H1 + .3, q(sc + SW / 2)], .1, 1.0); } else if (f) { b.mat(M.WOOD, C.RED); b.beam([sc + SW / 2, H0 + .95, q(r0)], [sc + SW / 2, mid + .95, q(r1)], .08, .1); b.beam([r1, mid + .95, q(sc + SW / 2)], [r0, H1 + .95, q(sc + SW / 2)], .08, .1); for (let i = 0; i <= 5; i++) { const u = i / 5; b.box(sc + SW / 2, lerp(H0, mid, u), q(lerp(r0, r1, u)), .07, 1, .07); b.box(lerp(r1, r0, u), lerp(mid, H1, u), q(sc + SW / 2), .07, 1, .07); } }
      rail(b, lod, hx0, q(hz + SW + .15), hx1 - .1, q(hz + SW + .15), H1, .95, C.RED); rail(b, lod, hx0, q(hz), hx0, q(hz + SW + .15), H1, .95, C.RED); b.pop();
      // 弩臺周圈：盾板垛牆（弩那一面放低）、角柱、屋頂
      for (const k in side) { b.push(0, H1, 0, side[k]); const front = Math.abs(sin(side[k]) - sin(t.yaw)) < .01 && Math.abs(cos(side[k]) - cos(t.yaw)) < .01, E = B + .75; if (lod === 3) { b.mat(0); b.box(0, 0, E, E * 2, front ? .85 : 1.15, .2); } else { b.mat(M.PLANK, [.66, .36, .29]); if (front) b.box(0, 0, E, E * 2, .8, .13, { a0: .8 }); else { const n = 6; for (let i = 0; i < n; i++) { const x = lerp(-E, E, (i + .5) / n); b.box(x, 0, E, E * 2 / n - .06, i & 1 ? .85 : 1.5, .13, { a0: .8 }); } } b.mat(M.IRON, C.IR); for (const y of front ? [.12, .66] : [.12, .72]) b.box(0, y, E, E * 2 + .1, .09, .17, { skip: 0 }); if (lod === 0) for (let i = 0; i < 12; i++) b.pole([lerp(-E, E, (i + .5) / 12), .42, E + .06], [lerp(-E, E, (i + .5) / 12), .42, E + .12], .06, .02, 6, 2); } b.pop(); }
      frame(b, lod, H1, B - .1, B - .1, 3.7, 1, 1, { r: .23 });
      P.roof(b, lod, { kind: 'xie', hw: B - .1, hd: B - .1, ov: 1.7, ovx: 1.6, cy: H1 + 4.05, rh: 3.8, up: 1.0, rich: 1, wood: C.RED, tint: C.TILE, rtint: C.RIDGE, sd: t.x | 0, tc: .5 });
      if (f) for (const s of [-1, 1]) for (const e of [-1, 1]) P.lantern(b, lod, s * (B - .7), H1 + 2.7, e * (B - .7), .34, [1, .42, .2], { cord: .6 });
    });
    col(t.x, t.z, B, B, 0, -4, H0 - .6); for (const s of [-1, 1]) lamp(t.x + s * 3.4, H1 + 2.6, t.z + s * 3.4, { R: 8, k: 1, h: 1.2 }); lamp(t.x, H0 + 2.2, t.z, { R: 6, k: .7 });
    const fx = t.x + (t.x > 1650 ? 1 : -1) * 4.9, fz = t.z - (t.z > 131 ? 1 : -1) * 0; void fx; void fz;
  }
  for (const t of L.towers) tower(t);

  // ---- 登牆石階（高度在 hAt）--------------------------------------------------------------------------------------------
  for (const s of L.stairs) { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], n = hyp(dx, dz), H = s.h1 - s.h0, m = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2], yaw = Math.atan2(-dx, -dz), w = s.w;                                                   // 本地 +z 朝下
    put(m[0], s.h0, m[1], yaw, (b, lod) => { const h = n / 2, L1 = s.open ? L.land2 : L.land, f = lod < 2;
      for (const e of [-1, 1]) { const X = e * (w / 2 + .12); if (lod === 3) { b.mat(0); if (s.open) b.beam([X, H + .3, -h], [X, .3, h], .3, 1.2); else { const p = [m[0] + Math.cos(yaw) * X * 1.6, m[1] - Math.sin(yaw) * X * 1.6], inn = L.walls.some(q => { const a = (p[0] - q.a[0]) * q.e[0] + (p[1] - q.a[1]) * q.e[1], l = (p[0] - q.a[0]) * q.o[0] + (p[1] - q.a[1]) * q.o[1]; return a > -1 && a < q.n + 1 && Math.abs(l) < q.w / 2 + .3; }); if (!inn) { b.beam([X, H + .3, -h], [X, .3, h], .3, 1.3); b.box(X, H - .3, -h - L1 / 2, .3, 1.4, L1); } } continue; }
        b.mat(M.ASHLAR, C.AS).aux(1); const A = [X, -1, h], B2 = [X, -1, -h - L1], Q = [X, H, -h - L1], R = [X, H, -h], S = [X, .02, h]; const A2 = [X, -1, -h], N2 = [X, .02, -h]; if (e > 0) { b.face(A, A2, N2, S, 0, -1); b.tri(S, N2, R, 0, .02); if (L1) b.face(A2, B2, Q, R, n, -1); } else { b.face(A2, A, S, N2, 0, -1); b.tri(N2, S, R, 0, .02); if (L1) b.face(B2, A2, R, Q, n, -1); } b.mat(M.STONE, C.LT); if (s.open || L1) { b.beam([X, H + .26, -h], [X, .26, h], .34, s.open ? .8 : .34, { ch: .04 }); if (L1) b.box(X, H - .02, -h - L1 / 2, .34, .3, L1, { ch: .03 }); } if (s.open) { b.box(X, -.2, h + .3, .6, 1.5, .6, { ch: .05 }); if (f) b.lump(X, 1.55, h + .3, .26, .26, .26, 10, 7, 0, () => .5); } }
      if (lod === 3) { b.mat(0); b.box(0, -1, -h - L1 - .1, w, H + 1, .2); return; } const k = f ? Math.round(H / .17) : Math.round(H / .5); for (let i = 0; i < k; i++) { const y = H * (i + 1) / k, z = lerp(h, -h, (i + .5) / k); b.seed(i * 47).mat(M.STONE, i & 1 ? [.94, .94, .9] : [.86, .86, .83]); b.box(0, y - H / k - .12, z, w, H / k + .12, n / k + .02, { skip: 4 }); }
      if (L1) { b.mat(M.FLAG, C.LT).aux(0); b.box(0, H - .3, -h - L1 / 2, w, .3, L1); b.mat(M.ASHLAR, C.AS).aux(1); b.box(0, -1, -h - L1 + .05, w, H + .8, .1); } });
    if (!s.open) for (const [a, l] of [[n * .75, n * .25], [n + .9, .9]]) { const t = [s.a[0] + dx / n * a, s.a[1] + dz / n * a]; void t; void l; } }
  { const g0 = hAt, BX = L.box, g1 = function (x, z) { if (x < BX.x0 || x > BX.x1 || z < BX.z0 || z > BX.z1) return g0(x, z); const h = L.deckH(x, z); return h < -100 ? g0(x, z) : Math.max(g0(x, z), h - 175); }; for (const k in g0) g1[k] = g0[k]; hAt = g1; }   // eslint-disable-line no-global-assign
  // 牆道底下的地形是院子的高度，走向石階頂平臺時引擎會當成五公尺的陡坡：平臺另外報一次地面，比 hAt 高一點點
  XX.groundFns.push(Object.assign((x, z) => { const B = L.box; if (x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1) return null; const h = L.stairH(x, z); return h > L.WN - .6 && h < L.WS + .1 ? L.Y(h) + .02 : null; }, { label: 'fort:landing' }));
  if (typeof waterH === 'function') { const w0 = waterH, BX = L.box, w1 = function (x, z) { return x > BX.x0 && x < BX.x1 && z > BX.z0 && z < BX.z1 && L.deckH(x, z) > .5 ? -1e3 : w0(x, z); }; for (const k in w0) w1[k] = w0[k]; waterH = w1; }   // eslint-disable-line no-global-assign

  // ---- 駁岸：條石直壁、水線青苔、壓頂石、木護舷、繫纜樁 ---------------------------------------------------------------------------
  function quay(edge, x0, x1, sd) { const n = Math.max(1, Math.round((x1 - x0) / 5.5)); for (let i = 0; i < n; i++) { const xa = lerp(x0, x1, i / n), xb = lerp(x0, x1, (i + 1) / n), za = edge(xa), zb = edge(xb), m = [(xa + xb) / 2, (za + zb) / 2], l = hyp(xb - xa, zb - za), yaw = Math.atan2(-(zb - za), xb - xa) + (sd > 0 ? PI : 0);          // 本地 +z 朝河
      put(m[0], 0, m[1], yaw, (b, lod) => { const D = 4.4, f = lod < 2, hl = l / 2 + .04; if (lod === 3) { b.mat(0); b.box(0, -3, -D / 2, l + .1, 3 + G0, D); return; }
        b.mat(M.ASHLAR, C.WET).aux(1); b.face([-hl, -3.2, .22], [hl, -3.2, .22], [hl, .5, .06], [-hl, .5, .06], i * 5.5, -3.2, 0, .55, .8); b.mat(M.ASHLAR, C.AS).aux(1); b.face([-hl, .5, .06], [hl, .5, .06], [hl, G0 - .25, 0], [-hl, G0 - .25, 0], i * 5.5, .5, 0, .85, 1); b.mat(M.STONE, C.LT); b.box(0, G0 - .28, -.3, l + .06, .3, .8, { ch: .05, skip: 4 }); b.mat(M.FLAG, [.80, .79, .75]).aux(0); b.box(0, G0 - .2, -D / 2 - .35, l + .1, .215, D - .7, { skip: 20 });
        if (f) { b.mat(M.SOIL, [.30, .36, .20]); const r = rnd(m[0], m[1]); for (let k = 0; k < (lod ? 7 : 18); k++) { const x = (r() - .5) * l, w = .2 + r() * .5, y = .02 + r() * .28; b.face([x - w / 2, -.4, .14], [x + w / 2, -.4, .14], [x + w * .35, y, .1], [x - w * .3, y + r() * .3, .1], 0, 0, 0, .7, 1); }
          b.mat(M.WOOD, [.46, .38, .31]); for (const x of [-l / 4, l / 4]) { b.box(x, -1.2, .16, .26, G0 + .9, .24, { ch: .04 }); b.mat(M.IRON, C.IR); b.box(x, G0 - 1.1, .17, .3, .08, .28, { skip: 0 }); b.mat(M.WOOD, [.46, .38, .31]); } b.beam([-hl, 1.35, .18], [hl, 1.35, .18], .18, .24, { noCap: 1 });
          if (i % 2 === 0) { b.mat(M.STONE, C.DK); b.lathe(0, G0, -.75, [[.26, 0], [.22, .1], [.17, .4], [.26, .52], [.24, .66], [0, .72]], lod ? 7 : 12); b.mat(M.STRAW, [.72, .62, .46]); b.lathe(0, G0 + .2, -.75, [[.2, 0], [.27, .04], [.27, .1], [.2, .14]], lod ? 7 : 12); } } }); } }
  const eS = L.eS, eN = L.eN, S = L.slip;
  quay(eS, 1613.4, S.x - S.hw, 1); quay(eS, S.x + S.hw, 1688, 1); quay(eN, L.beach.x1, 1688, -1);
  // 船坡兩側與北灘頭的端牆
  const end = (x, z0, z1) => put(x, 0, (z0 + z1) / 2, 0, (b, lod) => { const D = Math.abs(z1 - z0); b.mat(M.ASHLAR, lod === 3 ? null : C.WET).aux(1); b.box(0, -3, 0, .7, 3.5, D, { skip: 4 }); b.mat(M.ASHLAR, C.AS).aux(1); b.box(0, .5, 0, .66, G0 - .75, D, { skip: 4 }); b.mat(M.STONE, C.LT); b.box(0, G0 - .28, 0, .8, .3, D + .1, { ch: .05, skip: 0 }); });
  for (const s of [-1, 1]) end(S.x + s * (S.hw + .2), eS(S.x) - .1, 152.4); end(L.beach.x1 + .2, eN(L.beach.x1) + .1, eN(L.beach.x1) - 9);
  // 船坡：石級與中間的滑道
  put(S.x, 0, 0, 0, (b, lod) => { if (lod === 3) return; const n = lod < 2 ? 16 : 5; for (let i = 0; i < n; i++) { const z = lerp(152.4, 145.2, (i + .5) / n), y = clamp(3 * (z - 147.2) / 5.4, -2.2, 3); b.mat(M.FLAG, y < .7 ? [.5, .55, .48] : [.78, .77, .73]).aux(0); b.seed(i * 9); b.box(0, y - .4, z, S.hw * 2 - .1, .46, 7.2 / n + .04, { skip: 4, ch: .03 }); } b.mat(M.WOOD, [.42, .35, .29]); for (const s of [-1, 1]) b.beam([s * 1.1, 3.02, 152.4], [s * 1.1, -.8, 145.6], .22, .14); });

  // ---- 台地擋土牆、山腳護壁 -----------------------------------------------------------------------------------------------
  function face(x0, z0, x1, z1, hb, ht, o) { // 面朝走向的左手邊外側（法線 = (dz, −dx)）
    o = o || {}; const L0 = hyp(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L0 / 8)), yaw = Math.atan2(z1 - z0, -(x1 - x0)), T = o.t || 2.3; for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t), l = L0 / n; put(x, hb, z, yaw, (b, lod) => { const H = ht - hb; if (lod === 3) { b.mat(0); b.box(0, -1.5, -T / 2, l, H + 1.5, T); return; }
        b.mat(M.ASHLAR, i & 1 ? C.AS : [.76, .77, .75]).aux(1); b.tbox(0, -1.5, -T / 2, l, T + .5, l, T, H + 1.4, { a0: .72, v0: -1.5, skip: 4 | (i ? 0 : 0) }); b.mat(M.STONE, C.LT); b.box(0, H - .16, -T / 2 + .06, l + .02, .2, T + .24, { ch: .04, skip: 4 });
        if (lod < 2) { b.mat(M.DARK, [.2, .2, .2]); for (const s of [-1, 1]) b.box(s * l / 4, H * .3, .17, .2, .16, .06, { skip: 20 }); if (H > 3) { b.mat(M.STONE, C.DK); for (const s of [-1, 0, 1]) b.box(s * l / 3, H * .62, .12, .3, .3, .5, { ch: .05, skip: 0 }); } } }); col(x + Math.sin(yaw) * -T / 2, z + Math.cos(yaw) * -T / 2, l / 2, T / 2, yaw, hb - 3, ht - .5); } }
  const [T2, T3] = L.terraces, AX = L.AX, rl = (x0, z0, x1, z1, h) => put((x0 + x1) / 2, h, (z0 + z1) / 2, 0, (b, lod) => { const m = [(x0 + x1) / 2, (z0 + z1) / 2]; if (lod === 3) { rail(b, lod, x0 - m[0], z0 - m[1], x1 - m[0], z1 - m[1], 0, 1.0); return; } const A = XX.qzArenaKit; if (A && A.srail) { A.at(0, 0, 0, 0, null); A.srail(b, lod, x0 - m[0], z0 - m[1], x1 - m[0], z1 - m[1], 0); } else rail(b, lod, x0 - m[0], z0 - m[1], x1 - m[0], z1 - m[1], 0, 1, C.LT, M.STONE); });
  const e2 = [T2.r[0] - 1, T2.r[2] + 1], e3 = [T3.r[0], T3.r[2]], sw = 4.7;
  face(AX - sw, 92.1, e2[0], 92.1, G0, L.T2); face(e2[1], 92.1, AX + sw, 92.1, G0, L.T2); face(AX - sw, 78.1, e3[0], 78.1, L.T2, L.T3); face(e3[1], 78.1, AX + sw, 78.1, L.T2, L.T3);
  for (const [a, c, z, h] of [[e2[0], AX - sw, 91.7, L.T2], [AX + sw, e2[1], 91.7, L.T2], [e3[0], AX - sw, 77.7, L.T3], [AX + sw, e3[1], 77.7, L.T3]]) { const n = Math.max(1, Math.round((c - a) / 9)); for (let i = 0; i < n; i++) rl(lerp(a, c, i / n), z, lerp(a, c, (i + 1) / n), z, h); }
  // 山腳護壁（矮）：沿平地邊；後面是劈開的岩坡
  const toe = (pts, h, H) => { for (let i = 0; i < pts.length - 1; i++) face(pts[i + 1][0], pts[i + 1][1], pts[i][0], pts[i][1], h, h + H, { t: 1.2 }); };
  toe([[1688.6, 153], [1688.6, 171.4], [1667.4, 171.4], [1667.4, 187]], G0, 3.4);
  toe([[1604, 91], [1604, 77], [1625.6, 77]], L.T2, 2.6); toe([[1626.4, 77], [1626.4, 58.6], [1665.6, 58.6], [1665.6, 77]], L.T3, 3.2); toe([[1666.4, 77], [1675.6, 77], [1675.6, 91]], L.T2, 3.0); toe([[1677.2, 92.6], [1680.6, 92.6], [1680.6, 96.6], [1686, 96.6]], G0, 3.2);

  XX.qzFortK = { K, P, M, C, TC, Y, put, lamp, col, rnd, text, fire, frame, rail, flag, board, leaves, wallPiece, onWall, lerp, clamp, face, end };
  void isRamp;
})();
