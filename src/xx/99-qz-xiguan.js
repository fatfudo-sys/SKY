// 99-qz-xiguan.js — 鎮西關：青州城西山口的關城。大門一座、兩側拱門各一、兩層城樓、八架朝外的床弩、兩條登城石階；關外拒馬與落石。
//   地形見 98-qz-xiguan-ground.js（版面數字共用 XX.qzXiguanL）。本地座標：+z 朝關外（世界 +x）、+x = 世界 −z、y = 0 是關內地面。
//   介面 XX.xiguan = { W(lx, lz) → 世界, top 牆頭高, bows [{ x, y, z, yaw }], gate, mouth }。
//   獸潮副本把同一座關城蓋在地底：XX.xiguan.build(put, lamp, o)，put(lx, lz, fn(b, lod), y, yaw) 與 lamp(lx, y, lz, o) 由呼叫的人給（本地座標）。
//     o.out 'full' 全部｜'front' 只要朝外那一面（內牆垛、石階、關內的東西不蓋）   o.shut 門合上、閘落下、三根大木頂著（預設開著）
//     o.stair { a, w, run } 石階   o.breach [x…] 外側牆垛打壞的缺口（寬 BREACH）   o.bowTop(i) → false：第 i 架只蓋弩座（弩身由操弩的人自己畫）
//     o.gd 城樓段半深（預設 8.6）、o.hw 城樓半寬（預設 11）：牆頂要走得過去的時候，城樓窄一點、走道寬一點
//     o.field false：不要拒馬、箭、落石   o.solidStair：石階側面也要擋（底下沒有地形的時候）
//   另有 bowBase(b, lod)、bowTop(b, lod)、bowGun(b, lod)、BOWPIV 弩身的轉軸（弩座原點起算）、LEAF / leaf(b, lod, s) 門扇、props(b, lod)。
(() => {
  'use strict';
  const XX = window.XX, K = XX && XX.qzKit, Q = XX && XX.qingming, L = XX && XX.qzXiguanL; if (!K || !K.parts || !K.parts.gateHall || !Q || !L) return;
  const P = K.parts, M = K.M, TC = P.TC, PI = Math.PI, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const X0 = Q.O.x - L.u, Y0 = Q.O.y + L.H, Z0 = Q.O.z + L.v, H = L.wall, D = L.d / 2, HX = L.half, YAW = PI / 2;
  const W = (lx, lz) => ({ x: X0 + lz, z: Z0 - lx }), NAME = K.WORDS.push('鎮西關') - 1;
  const put0 = (lx, lz, fn, y, yaw) => { const p = W(lx, lz); K.add({ x: p.x, z: p.z, k: 'xiguan', fn(b, lod) { b.push(p.x, Y0 + (y || 0), p.z, YAW + (yaw || 0)); fn(b, lod); b.pop(); } }); };
  const lamp0 = (lx, y, lz, o) => { const p = W(lx, lz); K.lamp(Object.assign({ x: p.x, y: Y0 + y, z: p.z, R: 10, k: 1.1, h: .7, c: [1, .54, .22], ck: 0 }, o)); };
  const BR = [.90, .89, .86], AS = [.86, .86, .83], LT = [1.06, 1.05, 1.0], IR = [1.1, 1.1, 1.15];

  // ---- 城身 -----------------------------------------------------------------------------------------------
  const PL = 2.2;      // 條石基座高
  function mass(b, lod, x0, x1, y0, dz) { const w = x1 - x0, x = (x0 + x1) / 2;
    if (lod === 3) { b.mat(M.BRICK); b.box(x, y0 - (y0 > 0 ? 0 : 2), 0, w, H - y0 + (y0 > 0 ? 0 : 2), dz * 2); return; }
    if (y0 <= 0) { b.mat(M.ASHLAR, AS).aux(1); b.tbox(x, -2, 0, w, dz * 2 + .7, w, dz * 2 + .3, 2 + PL, { a0: .75, v0: -2 }); b.mat(M.BRICK, BR); b.tbox(x, PL, 0, w, dz * 2 + .16, w, dz * 2, H - PL, { v0: PL }); }
    else { b.mat(M.BRICK, BR); b.box(x, y0, 0, w, H - y0, dz * 2, { v0: y0 }); } }
  // 拱門：洞壁由兩邊的城身圍成，這裡砌拱頂以上與券石
  function arch(b, lod, cx, w, h, dz) { const r = w / 2, sp = h - r; if (lod === 3) { b.mat(M.BRICK); b.box(cx, h - r * .35, 0, w, H - h + r * .35, dz * 2); return; }
    const n = lod === 0 ? 20 : lod === 1 ? 12 : 6, p = i => { const a = PI * i / n; return [cx - Math.cos(a) * r, sp + Math.sin(a) * r]; };
    for (let i = 0; i < n; i++) { const a = p(i), c = p(i + 1); b.mat(M.BRICK, BR); b.face([a[0], a[1], dz], [c[0], c[1], dz], [c[0], H, dz], [a[0], H, dz], a[0], a[1]); b.face([c[0], c[1], -dz], [a[0], a[1], -dz], [a[0], H, -dz], [c[0], H, -dz], c[0], c[1]); b.mat(M.ASHLAR, [.62, .61, .58]).aux(1); b.face([a[0], a[1], -dz], [c[0], c[1], -dz], [c[0], c[1], dz], [a[0], a[1], dz], i * .5, 0, 0, .55, .55); }
    b.mat(M.FLAG, [.8, .79, .76]).aux(0); b.box(cx, -.3, 0, w, .33, dz * 2 + 1.6, { skip: 4 }); if (lod > 1) return;
    const m = Math.max(9, Math.round(w * 2.6)) | 1, t = w > 5 ? .8 : .5; b.mat(M.STONE, LT);
    for (const s of [-1, 1]) { for (let i = 0; i < m; i++) { const a = PI * (i + .5) / m; b.seed(i * 37 & 255); b.push(cx - Math.cos(a) * (r + t / 2), sp + Math.sin(a) * (r + t / 2), s * (dz + .08), 0, 0, a - PI / 2 ? PI / 2 - a : 0); b.box(0, -t / 2, 0, (r + t / 2) * PI / m - .03, t, .34, { ch: .03, skip: 0 }); b.pop(); } for (const e of [-1, 1]) for (let y = 0, i = 0; y < sp - .05; i++) { const hh = Math.min(.72, sp - y); b.seed(i * 53 & 255); b.box(cx + e * (r + t / 2 + (i & 1 ? .12 : 0)), y, s * (dz + .16), t + (i & 1 ? .24 : 0), hh - .03, .42, { ch: .03, skip: 0 }); y += hh; } } }
  const GX = 12.4, GATE_D = D + 1.1, CW = 7.4, CH = 8, SX = 16.8, SW = 4, SH = 5, BOW = [14.8, 21.4, 28, 34.6], BREACH = 2.8;
  const BOWPIV = [0, 1.16, 0];

  // ---- 合上的門（獸潮副本）：兩扇鐵釘門、落到底的閘、三根頂門的大木 ------------------------------------------
  const LEAF = { w: CW / 2 - .02, h: CH - .02, z: -4.6 }, archY = x => CH - CW / 2 + Math.sqrt(Math.max(0, (CW / 2) ** 2 - x * x));
  // 一扇門：原點在門軸腳下，往門中間長（s = 門軸在哪一側）；上緣順著拱
  function leaf(b, lod, s) {
    const w = LEAF.w, n = lod < 2 ? 5 : 3, k = w / n, X = i => -s * i * k, yAt = i => archY(s * (CW / 2 - .02 - i * k)) - .05;
    if (lod === 3) { b.mat(0); b.box(-s * w / 2, 0, 0, w, 7, .3); return; }
    for (let i = 0; i < n; i++) { const a = X(i), c = X(i + 1), ya = Math.max(4.3, yAt(i)), yc = yAt(i + 1), L = Math.min(a, c), R = Math.max(a, c), yl = a < c ? ya : yc, yr = a < c ? yc : ya; b.seed(i * 41 + (s > 0 ? 9 : 90)).mat(M.PLANK, i & 1 ? [.60, .29, .23] : [.66, .33, .26]).ao(.86); for (const f of [1, -1]) { const z = f * .13; if (f > 0) b.face([L + .012, .04, z], [R - .012, .04, z], [R - .012, yr, z], [L + .012, yl, z], 0, 0, 1, .6, .95); else b.face([R - .012, .04, z], [L + .012, .04, z], [L + .012, yl, z], [R - .012, yr, z], 0, 0, 1, .6, .95); } }
    b.ao(1).mat(M.IRON, IR); for (const y of [.35, 2.3, 4.25]) b.box(-s * w / 2, y, 0, w - .02, .24, .33, { ch: lod ? 0 : .02, skip: 0 }); b.box(-s * (w - .1), .04, 0, .2, 7.6, .32, { skip: 0 }); b.box(-s * .1, .04, 0, .2, 4.2, .32, { skip: 0 });
    if (lod < 2) for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) { const x = (i + .5) * w / 6, y = .85 + j * .72; if (y > archY(CW / 2 - x) - .3) continue; for (const f of [-1, 1]) b.pole([-s * x, y, f * .12], [-s * x, y, f * .21], .085, .02, lod ? 4 : 7, lod ? 0 : 2); }
    if (lod < 2) { b.push(-s * (w - .62), 2.9, -.16, PI); b.mat(M.IRON, [1.3, 1.1, .8]); b.lathe(0, 0, 0, [[0, .10], [.17, .06], [.2, 0]], 9); b.pop(); }
  }
  // 三根頂門的大木與門閂；朝關內
  function props(b, lod) {
    const z = LEAF.z; if (lod === 3) { b.mat(0); b.box(0, 0, z - 2.1, 5.4, 2.2, 3.8); return; }
    b.mat(M.WOOD, TC.dark); for (const y of [1.45, 3.3]) { b.box(0, y, z - .36, CW - .3, .34, .3, { ch: .03, skip: 0 }); b.mat(M.IRON, IR); for (const x of [-2.6, -.9, .9, 2.6]) b.box(x, y - .06, z - .30, .16, .46, .5, { skip: 0 }); b.mat(M.WOOD, TC.dark); }
    for (const [x, x2, y] of [[-2.05, -2.3, 3.5], [0, .12, 4.1], [2.05, 2.35, 3.4]]) { b.mat(M.BARK, [.86, .74, .62]); b.pole([x2, .02, z - 4.0], [x, y, z - .42], .23, .19, lod === 0 ? 11 : lod === 1 ? 8 : 5, 3); b.mat(M.IRON, IR); b.box(x, y - .2, z - .42, .5, .4, .2, { skip: 0 }); if (lod < 2) for (const t of [.12, .8]) b.pole([lerp(x2, x, t), lerp(.02, y, t), lerp(z - 4, z - .42, t)], [lerp(x2, x, t + .04), lerp(.02, y, t + .04), lerp(z - 4, z - .42, t + .04)], .255, .255, 9, 0); b.mat(M.ASHLAR, AS).aux(1); b.box(x2, -.04, z - 4.25, .95, .42, .5, { ch: .04 }); }
  }
  const grille = (b, lod) => { const r = CW / 2; if (lod === 3) { b.mat(0); b.box(0, 0, 5.6, CW, 7, .4); return; } b.mat(M.IRON, [.75, .75, .8]); for (let i = -5; i <= 5; i++) { const x = i * .62, top = archY(x); b.box(x, .12, 5.6, .16, top - .12, .16, { skip: 0 }); if (lod < 2) b.tbox(x, -.12, 5.6, .03, .03, .16, .16, .26, { skip: 0 }); } for (let y = .7; y < 7.8; y += .95) { const w = 2 * Math.sqrt(Math.max(.1, r * r - Math.max(0, y - CH + r) ** 2)); b.box(0, y, 5.6, w, .15, .21, { skip: 0 }); if (lod === 0) for (let i = -5; i <= 5; i++) if (Math.abs(i * .62) < w / 2) b.pole([i * .62, y + .075, 5.7], [i * .62, y + .075, 5.76], .06, .02, 6, 2); } b.mat(M.WOOD, TC.dark); b.box(0, .06, 5.6, CW - .1, .3, .3, { skip: 0 }); };

  // 床弩：part 0 整架、1 弩座（不動）、2 弩身（弩床、弓、絞車、箭，跟著瞄準轉）
  // 三張弓（前二後一）、弩床、絞車、一支長槍似的箭；+z 朝外
  // part 3、4：不帶轉盤的腳架與弩身（鎮河水寨的弩會低頭，自己擺）；bare：剛射出去、弩床上還沒有箭
  function bowPart(b, lod, part, bare) {
    const B = part !== 2 && part !== 4, T = part !== 1 && part !== 3;
    if (lod === 3) { if (!B) return; b.mat(0); b.box(0, 0, -.2, 1.3, 1.5, 3.6); return; }
    const f = lod < 2, WD = [.72, .48, .34]; b.mat(M.WOOD, WD);
    for (const s of [-1, 1]) { if (T) b.beam([s * .42, 1.12, -2.1], [s * .42, 1.42, 1.9], .2, .26); if (B) for (const z of [-1.7, 1.3]) { b.beam([s * .42, 1.2, z], [s * .82, 0, z], .16, .16); if (f) b.beam([s * .8, .1, z], [-s * .4, .95, z], .08, .1); } if (B) b.beam([s * .8, .12, -2], [s * .8, .12, 1.7], .16, .16); }
    if (part === 1) { for (const z of [-1.7, 1.3]) b.box(0, 1.0, z * .8, 1.0, .16, .18, { skip: 0 }); b.box(0, .92, -.2, .34, .14, 2.5, { skip: 0 }); b.pole([0, .1, 0], [0, 1.12, 0], .17, .13, f ? 9 : 5, 3); b.mat(M.IRON, IR); b.pole([0, 1.04, 0], [0, 1.13, 0], .46, .46, f ? 14 : 6, 3); }
    if (!T) return; if (part === 2) { b.mat(M.WOOD, WD); b.box(0, 1.13, 0, 1.0, .12, .7, { skip: 0 }); }
    for (const z of [-1.9, -.4, 1.75]) b.box(0, 1.1 + (z + 2.1) * .075, z, 1.0, .18, .2, { skip: 0 }); b.beam([0, 1.3, -2.0], [0, 1.62, 2.1], .24, .12);
    const arc = (z0, dir, y, R) => { const n = f ? 7 : 3, pt = (s, t) => [s * R * t, y, z0 - dir * (.75 * t * t - .12 * t)]; for (const s of [-1, 1]) { for (let i = 0; i < n; i++) { const w = .12 * (1.15 - i / n * .75); b.mat(M.BAMBOO, [.62, .36, .22]); b.pole(pt(s, i / n), pt(s, (i + 1) / n), w, w * .92, f ? 7 : 4, 0); if (f && i % 2) { b.mat(M.IRON, IR); const q = pt(s, i / n); b.box(q[0], q[1] - w * 1.1, q[2], .08, w * 2.2, w * 2.2, { skip: 0 }); } } if (f) { b.mat(M.CLOTH, [.9, .85, .7]); b.pole(pt(s, 1), [0, y, dir > 0 ? -1.15 : -.9], .022, .022, 4, 0); } } };
    arc(1.7, 1, 1.56, 1.75); arc(.95, 1, 1.50, 1.5); arc(-1.0, -1, 1.36, 1.25);
    if (!bare) { b.mat(M.WOOD, [.8, .62, .42]); b.pole([0, 1.62, -1.3], [0, 1.86, 2.5], .055, .05, f ? 7 : 4, 0); b.mat(M.IRON, [1.5, 1.5, 1.6]); b.pole([0, 1.86, 2.5], [0, 1.92, 3.2], .13, .005, f ? 6 : 4, 0); if (f) { b.mat(M.CLOTH, [.55, .1, .07]); for (const e of [[.16, 0], [-.16, 0], [0, .16]]) b.beam([e[0] * .5, 1.63 + e[1] * .5, -1.25], [e[0] * .5, 1.67 + e[1] * .5, -.65], e[0] ? .16 : .02, e[0] ? .02 : .16); } }
    b.mat(M.WOOD, WD); b.pole([-.85, 1.02, -2.05], [.85, 1.02, -2.05], .13, .13, f ? 9 : 5, 3); if (f) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const a = k * PI / 4 + .3; b.pole([s * .8, 1.02 - Math.cos(a) * .5, -2.05 - Math.sin(a) * .5], [s * .8, 1.02 + Math.cos(a) * .5, -2.05 + Math.sin(a) * .5], .035, .035, 5, 0); }
  }

  const bowGun = (b, lod, bare, part) => bowPart(b, lod, part === 'leg' ? 3 : part === 'top' ? 4 : 0, bare), bowBase = (b, lod) => bowPart(b, lod, 1), bowTop = (b, lod) => bowPart(b, lod, 2);

  function build(put, lamp, o) {
  const S = o.stair || L.stair, GD = o.gd || GATE_D, HW = o.hw || 11, front = o.out === 'front', breach = o.breach || null, inBreach = x => breach && breach.some(q => Math.abs(x - q) < BREACH / 2);
  put(0, 0, (b, lod) => { for (const s of [-1, 1]) mass(b, lod, s < 0 ? -GX : CW / 2, s < 0 ? -CW / 2 : GX, 0, GD); arch(b, lod, 0, CW, CH, GD); b.mat(M.FLAG, [.9, .9, .87]).aux(1); if (lod < 3) b.box(0, H - .02, 0, GX * 2, .06, GD * 2, { skip: 4 });
    if (lod < 3) { b.mat(M.STONE, LT); for (const s of [-1, 1]) b.box(0, H - .75, s * GD, GX * 2 + .3, .28, .3, { ch: .04, skip: 0 }); } });
  for (const s of [-1, 1]) { const c = s * SX;
    put(c, 0, (b, lod) => { b.push(-c, 0, 0); const q = (a, e) => s < 0 ? [-e, -a] : [a, e]; mass(b, lod, ...q(GX, SX - SW / 2), 0, D); mass(b, lod, ...q(SX + SW / 2, 26), 0, D); arch(b, lod, c, SW, SH, D); if (lod < 3) { b.mat(M.FLAG, [.9, .9, .87]).aux(1); b.box(s * (GX + 26) / 2, H - .02, 0, 26 - GX, .06, L.d, { skip: 4 }); b.mat(M.STONE, LT); for (const e of [-1, 1]) b.box(s * (GX + 26) / 2, H - .75, e * D, 26 - GX, .24, .26, { ch: .04, skip: 0 }); } b.pop(); });
    put(s * 34, 0, (b, lod) => { mass(b, lod, -8, 8, 0, D); if (lod < 3) { b.mat(M.FLAG, [.9, .9, .87]).aux(1); b.box(0, H - .02, 0, 16, .06, L.d, { skip: 4 }); b.mat(M.STONE, LT); for (const e of [-1, 1]) b.box(0, H - .75, e * D, 16, .24, .26, { ch: .04, skip: 0 }); } });
    // 馬面：外側加厚的墩臺，把長牆分段
    put(s * 25, D + .9, (b, lod) => { if (lod === 3) { b.mat(0); b.box(0, -2, 0, 4.4, H + 2, 2.4); return; } b.mat(M.ASHLAR, AS).aux(1); b.tbox(0, -2, .2, 5.6, 3.6, 5.1, 2.9, 2 + PL, { v0: -2, a0: .75 }); b.mat(M.BRICK, BR); b.tbox(0, PL, .2, 5.0, 2.8, 4.4, 2.0, H - PL, { v0: PL }); if (lod < 2) P.banner(b, lod, 0, H - .9, 1.55, 1.7, 6.4, [.40, .07, .05]); });
  }
  // 雉堞：朝外高、朝內矮；床弩前面留口
  const SC = S.a + S.w / 2, gap = (a, c) => a < 0 ? [[a, -S.a - S.w], [-S.a, c]] : [[a, S.a], [S.a + S.w, c]];      // 石階口不砌
  const cut = (a, c, Q) => { let R = [[a, c]]; for (const q of Q) R = R.flatMap(([p, r]) => q <= p || q >= r ? [[p, r]] : [[p, q - BREACH / 2], [q + BREACH / 2, r]]); return R; };
  const inBow = x => BOW.some(q => Math.abs(Math.abs(x) - q) < 1.5);
  for (const [a, c] of [[-42, -GX], [-GX, GX], [GX, 42]]) { const mid = (a + c) / 2, z = a === -GX ? GD : D; put(mid, 0, (b, lod) => {
    const OUT = breach ? cut(a, c, breach) : [[a, c]];
    if (lod === 3) { b.mat(0); for (const [p, q] of OUT) b.box((p + q) / 2 - mid, H, z - .3, q - p, 1.0, .5); if (!front) for (const [p, q] of a === -GX ? [[a, c]] : gap(a, c)) b.box((p + q) / 2 - mid, H, -z + .3, q - p, .9, .5); return; }
    b.mat(M.BRICK, BR); for (const [p, q] of OUT) b.box((p + q) / 2 - mid, H, z - .3, q - p, .62, .55, { a0: .8 }); if (!front) for (const [p, q] of a === -GX ? [[a, c]] : gap(a, c)) b.box((p + q) / 2 - mid, H, -z + .3, q - p, .5, .5, { a0: .8 });
    const n = Math.round((c - a) / 1.8); for (let i = 0; i < n; i++) { const x = a + (i + .5) * (c - a) / n; if (!inBow(x) && !inBreach(x)) P.merlon(b, lod, x - mid, H + .5, z - .3, 1.15, 1.35, .55); if (!front && Math.abs(Math.abs(x) - SC) > S.w / 2 + .5) P.merlon(b, lod, x - mid, H + .4, -z + .3, 1.0, .55, .45); } }); }
  // 打壞的缺口：啃掉的磚、塌在牆頭的碎塊
  if (breach) for (const q of breach) put(q, D - .3, (b, lod) => { if (lod === 3) return; const R = P.rng(P.hash(q | 0, 53)); b.mat(M.BRICK, BR); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { b.seed(i * 57 + 8 & 255); b.box(e * (BREACH / 2 - .14 + .16 * i - .16), H + i * .2, (R() - .5) * .06, .42, .22, .5 - .05 * i, { skip: 0, a0: .7 }); } if (lod < 2) for (let i = 0; i < 16; i++) { const x = (R() - .5) * 3.6, z = -.2 - R() * 1.7, s = .10 + R() * .13; b.seed(i * 31 & 255); b.push(x, H + .03, z, R() * 6.3, (R() - .5) * .5, (R() - .5) * .5); b.box(0, 0, 0, s * 2, s, s * 1.2, { skip: 0 }); b.pop(); } });

  // ---- 城樓、匾、門 ---------------------------------------------------------------------------------------
  put(0, 0, (b, lod) => P.gateHall(b, lod, H, HW, { word: NAME, bw: 4.2, bh: 1.4 }));
  put(0, 0, (b, lod) => { if (lod > 2) return; for (const s of [-1, 1]) { b.push(0, 0, s * (GD + .12), s > 0 ? 0 : PI); b.mat(M.STONE, LT); b.box(0, CH + .78, -.02, 7.0, 2.05, .3, { ch: .05, skip: 0 }); P.textBoard(b, lod, 0, CH + .98, .17, 6.4, 1.66, NAME, [.20, .11, .22], 1, { fc: [1.0, .74, .34] }); b.pop(); } });
  // 千斤閘（提起，鐵齒露在門洞上緣）與開著的兩扇鐵釘大門
  if (o.shut) { put(0, 0, grille); for (const s of [-1, 1]) put(0, 0, (b, lod) => { b.push(s * (CW / 2), 0, LEAF.z); leaf(b, lod, s); b.pop(); }); put(0, 0, props);
    for (const s of [-1, 1]) put(s * SX, 0, (b, lod) => { const r = SW / 2; if (lod === 3) { b.mat(0); b.box(0, 0, 0, SW, SH, 9); return; } for (const f of [-1, 1]) { b.push(0, 0, f * 4.2, f > 0 ? 0 : PI); for (let i = 0; i < 7; i++) { const x = (i - 3) * SW / 7, y = SH - r + Math.sqrt(Math.max(.02, r * r - (Math.abs(x) + .2) ** 2)); b.seed(i * 43 & 255).mat(M.PLANK, i & 1 ? [.55, .40, .31] : [.62, .45, .34]); b.box(x, 0, 0, SW / 7 - .03, y, .18, { a0: .6 }); } b.mat(M.WOOD, TC.dark); for (const y of [.8, 2.4]) b.box(0, y, .16, SW, .26, .2, { skip: 0 }); if (lod < 2) { b.beam([-1.7, .3, .3], [1.7, 3.3, .3], .22, .16); } P.sack && lod < 2 && [[-1.3, 0], [-.3, .1], [.8, 0], [-.8, .42], [.3, .40]].forEach(([x, y], i) => P.sack(b, lod, x, y, .95 + (i % 2) * .12, 1.15, null, P.rng(P.hash(i, 37)))); b.pop(); } }); }
  else put(0, 0, (b, lod) => { const r = CW / 2;
    for (const s of [-1, 1]) { b.push(s * (r - .12), 0, -4.2, s * 1.5); if (lod === 3) { b.mat(0); b.box(-s * 1.6, 0, 0, 3.2, 5, .3); b.pop(); continue; } b.mat(M.PLANK, [.62, .30, .24]); b.box(-s * 1.7, .06, 0, 3.4, 5.0, .2, { skip: 0 }); b.mat(M.IRON, IR); for (const y of [.4, 2.4, 4.6]) b.box(-s * 1.7, y, 0, 3.42, .16, .25, { skip: 0 }); if (lod === 0) for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) for (const f of [-1, 1]) b.pole([-s * (i + .5) * .56, .75 + j * .6, f * .1], [-s * (i + .5) * .56, .75 + j * .6, f * .17], .06, .015, 6, 2); b.pop(); }
    if (lod > 2) return; b.mat(M.IRON, [.75, .75, .8]); for (let i = -5; i <= 5; i++) { const x = i * .62, top = CH - r + Math.sqrt(Math.max(0, r * r - x * x)), y = Math.min(5.6, top - .3); b.box(x, y, 5.6, .16, top - y, .16, { skip: 0 }); if (lod < 2) b.tbox(x, y - .4, 5.6, .02, .02, .16, .16, .4, { skip: 0 }); } for (const y of [6.0, 6.8]) { const w = 2 * Math.sqrt(Math.max(.1, r * r - Math.max(0, y - CH + r) ** 2)); b.box(0, y, 5.6, w, .16, .2, { skip: 0 }); } });
  for (const s of [-1, 1]) { put(s * 5.6, 0, (b, lod) => { if (lod < 3) for (const e of [-1, 1]) { b.mat(M.WOOD, TC.dark); b.beam([0, 6.3, e * GD], [0, 6.5, e * (GD + 1.2)], .12, .12); P.lantern(b, lod, 0, 5.3, e * (GD + 1.05), .42, [1, .46, .2], { cord: .6 }); } }); for (const e of [-1, 1]) lamp(s * 5.6, 5.4, e * (GD + 1.3), { R: 12 });
    for (const e of [-1, 1]) { put(s * 9.2, e * (GD + 2.4), (b, lod) => { b.mat(M.STONE, AS); b.box(0, -.3, 0, 1.3, .9, 1.3, { ch: .06 }); P.brazier(b, lod, 0, .6, 0, 1.25); }); lamp(s * 9.2, 2.2, e * (GD + 2.4), { R: 11, k: 1.3, ck: 7, h: .5, c: [1, .48, .18] }); }
    put(s * 11.6, 0, (b, lod) => { if (lod === 3) return; b.mat(M.WOOD, TC.dark); b.pole([0, H, 6.2], [0, H + 9.5, 6.2], .11, .07, lod ? 5 : 8, 0); b.push(0, H + 9.2, 6.2, PI / 2); P.banner(b, lod, 1.0, 0, 0, 1.9, 5.2, [.44, .06, .05]); b.pop(); }); }

  // ---- 床弩 -----------------------------------------------------------------------------------------------
  const bows = [];
  for (const s of [-1, 1]) BOW.forEach((q, i) => { const y = -s * .05 * (i + 1), k = bows.length; if (!o.bowTop) put(s * q, 4.5, bowGun, H + .04, y); else { put(s * q, 4.5, bowBase, H + .04, 0); put(s * q, 4.5, (b, lod) => { if (o.bowTop(k)) bowTop(b, lod); }, H + .04, y); } bows.push({ x: s * q, y: H, z: 4.5, yaw: y });
    put(s * (q + 1.9), 1.2, (b, lod) => { if (lod === 3) { b.mat(0); b.box(0, 0, 0, .8, .8, 2.6); return; } b.mat(M.WOOD, TC.mid); for (const z of [-.9, .9]) b.box(0, 0, z, .9, .16, .14, { skip: 0 }); const n = lod < 2 ? 9 : 3; for (let k = 0; k < n; k++) { const x = (k % 3 - 1) * .22, yy = .24 + (k / 3 | 0) * .17; b.mat(M.WOOD, [.8, .62, .42]); b.pole([x, yy, -1.4], [x, yy, 1.3], .05, .045, 5, 0); b.mat(M.IRON, [1.4, 1.4, 1.5]); b.pole([x, yy, 1.3], [x, yy, 1.8], .10, .005, 5, 0); } }, H + .04); });
  for (const s of [-1, 1]) for (const x of [18, 31.2]) { put(s * x, -4.6, (b, lod) => P.brazier(b, lod, 0, 0, 0, 1), H + .04); lamp(s * x, H + 1.3, -4.6, { R: 10, ck: 7, h: .5, c: [1, .48, .18] }); }

  // ---- 登城石階：貼著兩邊山腳，從關內往上 -------------------------------------------------------------------
  if (front) return { bows, stairs: null };
  if (!front) for (const s of [-1, 1]) put(s * SC, -D - S.run / 2, (b, lod) => { const h = S.run / 2;
    if (lod === 3 && o.solidStair) { b.mat(0); for (const e of [-1, 1]) { const x = e * (S.w / 2 + .12); for (const f of [-.15, .15]) { const A = [x + f, -2, h], B = [x + f, -2, -h], C = [x + f, .95, -h], E = [x + f, H + .95, h]; if (f > 0) b.face(A, B, C, E); else b.face(B, A, E, C); } b.face([x - .15, .95, -h], [x + .15, .95, -h], [x + .15, H + .95, h], [x - .15, H + .95, h]); } return; }
    for (const e of [-1, 1]) { b.mat(M.ASHLAR, AS).aux(1); if (lod === 3) { for (let i = 0; i < 6; i++) { const z0 = lerp(-h, h, i / 6), z1 = lerp(-h, h, (i + 1) / 6); b.beam([e * (S.w / 2 + .12), H * i / 6 + .3, z0], [e * (S.w / 2 + .12), H * (i + 1) / 6 + .3, z1], .3, 1.2); } continue; }
      if (o.solidStair) { const X = e * S.w / 2, t = -e, i = b.need(4, 6) || b.V(X, -2, e * h, e, 0, 0, 0, 0, t, -h, 0, .8); b.V(X, -2, e * -h, e, 0, 0, 0, 0, t, h, 0, .8); b.V(X, e > 0 ? .02 : H, e * -h, e, 0, 0, 0, 0, t, h, 2 + (e > 0 ? .02 : H), 1); b.V(X, e > 0 ? H : .02, e * h, e, 0, 0, 0, 0, t, -h, 2 + (e > 0 ? H : .02), 1); b.Q(i, i + 1, i + 2, i + 3); } else
      b.face(...(e > 0 ? [[S.w / 2, -2, h], [S.w / 2, -2, -h], [S.w / 2, .02, -h], [S.w / 2, H, h]] : [[-S.w / 2, -2, -h], [-S.w / 2, -2, h], [-S.w / 2, H, h], [-S.w / 2, .02, -h]]), 0, -2); b.mat(M.STONE, LT); b.beam([e * (S.w / 2 + .1), .42, -h], [e * (S.w / 2 + .1), H + .42, h], .34, .9, { ch: .04 }); }
    if (lod === 3) return; const n = lod === 0 ? 42 : lod === 1 ? 42 : 14; for (let i = 0; i < n; i++) { const y = H * (i + 1) / n, z = lerp(-h, h, (i + .5) / n); b.seed(i * 47 & 255).mat(M.STONE, i & 1 ? [.96, .96, .92] : [.88, .88, .85]); b.box(0, y - H / n - .12, z, S.w, H / n + .12, S.run / n + .02, { skip: 4 }); } });

  // ---- 關內：兵器架、箭垛、糧草 ----------------------------------------------------------------------------
  const goods = (lx, lz, fn, bx) => put(lx, lz, (b, lod) => { if (lod === 3) { b.mat(0); b.box(0, 0, 0, bx[0], bx[1], bx[2]); return; } fn(b, lod); });
  if (!o.bare) for (const s of [-1, 1]) { goods(s * 20.6, -11.4, (b, lod) => { b.mat(M.WOOD, TC.red); for (const e of [-1, 1]) { b.box(e * 1.6, 0, 0, .15, 1.6, .15); b.box(e * 1.6, 0, 0, .14, .14, 1); } for (const y of [.45, 1.35]) b.box(0, y, 0, 3.4, .12, .14, { skip: 0 }); if (lod < 2) for (let i = 0; i < 8; i++) { const x = -1.35 + i * .385; b.mat(M.WOOD, TC.pale); b.pole([x, .03, .26], [x, 2.7, -.1], .024, .022, 5, 0); b.mat(M.IRON, [1.5, 1.5, 1.6]); b.pole([x, 2.7, -.1], [x, 3.1, -.15], .055, .004, 5, 0); } }, [3.4, 1.6, .7]);
    goods(s * 12.4, -13.4, (b, lod) => { for (const [x, z, y] of [[-.6, 0, 0], [.6, .1, 0], [0, .05, .95]]) P.crate(b, lod, x, y, z, 1.1, .95, 1, TC.mid); }, [2.4, 1.6, 1.2]); }

  // ---- 關外：拒馬、射進土裡的箭、封谷落石 -------------------------------------------------------------------
  const out = { bows, stairs: [-1, 1].map(s => [s * SC, -D - S.run - 1]) }; if (o.field === false) return out;
  const rm = (lx, lz, yaw) => put(lx, lz, (b, lod) => { if (lod === 3) { b.mat(0); b.box(0, 0, 0, 3.6, 1.1, .8); return; } b.mat(M.WOOD, [.52, .40, .32]); b.pole([-1.9, .75, 0], [1.9, .75, 0], .12, .12, lod < 2 ? 7 : 4, 3); const n = lod < 2 ? 9 : 5; for (let i = 0; i < n; i++) { const x = -1.7 + i * 3.4 / (n - 1), a = i & 1 ? 1 : -1; b.pole([x, -.1, -a * .95], [x, 1.55, a * .95], .075, .02, lod < 2 ? 6 : 4, 0); } }, 0, yaw);
  for (const [x, z, y] of [[-13.5, 15, .1], [-9, 16.4, -.08], [9.2, 16, .06], [14, 14.8, -.12], [-17, 20.4, .2], [-6.2, 21.4, .04], [6.6, 21.8, -.1], [16.4, 20.6, -.18]]) rm(x, z, y);
  const rr = P.rng(P.hash(31, 7)); for (let i = 0; i < 26; i++) { const x = (rr() - .5) * 34, z = 11.5 + rr() * 12, yw = PI + (rr() - .5) * .5; if (Math.abs(x) < 3.4 && z < 16) continue; put(x, z, (b, lod) => { if (lod > 1) return; b.mat(M.WOOD, [.7, .55, .4]); b.pole([0, -.1, 0], [0, 1.0, .75], .03, .03, 5, 0); b.mat(M.CLOTH, [.5, .1, .07]); b.beam([0, .82, .60], [0, 1.0, .74], .16, .02); }, 0, yw); }
  const g = o.ground;
  for (let i = 0; i < 24; i++) { const x = (rr() - .5) * 40, z = 24.5 + rr() * 8.5, r = 1.0 + rr() * rr() * 3.0, y = g(x, z), sd = rr(); put(x, z, (b, lod) => { if (lod === 3) { b.mat(M.ROCK); b.box(0, -r, 0, r * 1.5, r * 1.65, r * 1.4); return; } const k = .72 + sd * .25; b.mat(M.ROCK, [k, k * .97, k * .92]); b.lump(0, r * .05, 0, r, r * .8, r * .9, lod === 0 ? 16 : lod === 1 ? 11 : 7, lod === 0 ? 11 : lod === 1 ? 7 : 5, .3, P.rng(sd)); }, y, sd * 6.28); }

  return out; }

  // ---- 青州這一座 -----------------------------------------------------------------------------------------
  const S = L.stair, SC = S.a + S.w / 2, stairY = lz => { const t = (-D - lz) / S.run; return t < 0 || t > 1 ? null : H * (1 - t); };
  { const g0 = hAt, g1 = function (x, z) { const lz = x - X0; if (lz > -D || lz < -D - S.run - .01) return g0(x, z); const a = Math.abs(z - Z0); if (a < S.a || a > S.a + S.w) return g0(x, z); const y = stairY(lz); return y == null ? g0(x, z) : Math.max(g0(x, z), Y0 + y); }; for (const k in g0) g1[k] = g0[k]; hAt = g1; }   // eslint-disable-line no-global-assign
  const MADE = build(put0, lamp0, { ground: (lx, lz) => { const p = W(lx, lz); return hAt(p.x, p.z) - Y0; } }), bows = MADE.bows.map(q => { const p = W(q.x, q.z); return { x: p.x, y: Y0 + H + 1.7, z: p.z, yaw: YAW + q.yaw }; });

  // ---- 水墨地圖 -------------------------------------------------------------------------------------------
  { const I = XX.mapInk; if (I && I.facts) { const f0 = I.facts; I.facts = function (id, E) { const a = f0.apply(this, arguments); if (a && a.build && (id === 'plain' || id === 'region')) { a.build.push({ k: 'wall', a: [X0, Z0 - 38], b: [X0, Z0 + 38], w: 13, h: 12 }, { k: 'house', x: X0, z: Z0, w: 26, d: 14, yaw: PI / 2, h: 26, tiers: 2, hip: 2, roof: 'jade', wall: 'brick', big: 1 }); a.roads.push({ p: [[X0 - 38, Z0], [X0 + 26, Z0]], w: 9, m: 2, st: false }); } return a; }; for (const k in f0) I.facts[k] = f0[k]; } }
  XX.xiguan = { W, top: Y0 + H, y: Y0, bows, gate: W(0, 0), mouth: W(0, 27), yaw: YAW, stairs: [-1, 1].map(s => W(s * SC, -D - S.run - 1)), word: NAME, build, bowGun, bowBase, bowTop, BOWPIV, BOW, BREACH, LEAF, leaf, props, grille, H, D, GX, GD: GATE_D, CW, CH };
  void clamp;
})();
