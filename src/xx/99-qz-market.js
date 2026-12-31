// 99-qz-market.js — 青溪散修坊市：江南水鄉。一條運河穿過坊市接汴河，兩岸房子的背面直接臨水，店門開在另一邊的街上。
//   位於青州平原東端、雲夢仙山腳下（宗門外的市集；地形、運河、道路見 98-qz-market-ground.js，版面座標共用 XX.qzMarketL）。
//   · 座標：本地 (lx, lz) = 世界偏移（公尺），lx 正 = 西岸（地圖左），lz 正 = 北（上游）。街面 y = 0，水面 y = −2。
//   · 剖面：後院牆 31 ｜ 西排 B 21.4–29 ｜ 西街 12.8–21.4 ｜ 臨水排 A 4.75–12.8 ｜ 運河 ±4.9 ｜ 臨水排 C ｜ 東巷 −12.4…−19.2 ｜ 東排 D。
//   · 三座石拱橋：南端官道橋（lz −58）、坊內兩座（±22）。橋面高度由 hl() 給，人與妖都走得過。
//   · 店家：赤砂幫分舵（白玉衡，第二章第二回）、臨水客棧（歇息）、回春丹坊、萬用雜貨、千錘煉器鋪、懸賞榜、聽雨茶樓、
//     永和當鋪、土地廟、北渡口（飛舟渡口）、戲台；北廣場的傳送陣可開青州大地圖。
(() => {
  'use strict';
  const XX = window.XX;
  if (!XX || !XX.game) return;
  const QZ = XX.qingzhou, W2 = XX.ch2World, TL = XX.townLife, C = XX.combat, PL = XX.player, P = S.player;
  const QMg = XX.qingming;
  if (!QZ || !W2 || !QZ.spec || !QZ.spec.qz_market || !QMg) { XX.logErr && XX.logErr('qzMarket', new Error('qingzhou missing — 青溪坊市 disabled')); return; }
  const hyp = Math.hypot;
  const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
  const has = id => (TL && TL.has ? TL.has(id) : 0), give = (id, n) => (TL && TL.give ? TL.give(id, n || 1) : 0);
  const iname = id => (TL && TL.items && TL.items[id] ? TL.items[id].name : id);
  const stones = () => (PL.stones | 0);


  // ---- 位置 -----------------------------------------------------------------------------------------------
  const KT = XX.qzKit, PT = KT && KT.parts, LAY = XX.qzMarketL, O = QMg.O; if (!KT || !PT || !LAY) return;
  const MX = O.x - LAY.c.u, MZ = O.z + LAY.c.v, MY = O.y + LAY.H, Z0 = -61, Z1 = 56, CW = 4.9;
  const BRG = [{ z: -58, w: 6.4, hw: 10.5, r: 2.5 }, { z: -22, w: 3.4, hw: 8.6, r: 2.45 }, { z: 22, w: 3.4, hw: 8.6, r: 2.45 }];
  const deck = (b, x) => b.r * Math.pow(Math.max(0, 1 - (x / b.hw) ** 2), 1.25);
  const paved = (x, z) => z > Z0 && z < Z1 && (x > CW - .2 && x < 22 || x < -CW + .2 && x > -19.4 || x > 4.7 && x < 31 && z > 43);
  const LND = [[1, -1.6, 1], [-1, 1.2, -1], [1, 45, 1]];   // 河埠頭：[岸, 起點 lz, 往下的方向]；水裡只認地面高度，石級由 hl() 給
  function hl(x, z) { for (const b of BRG) if (Math.abs(z - b.z) < b.w / 2 && Math.abs(x) < b.hw) return deck(b, x); for (const [s, z0, u] of LND) { const a = s * x, t = (z - z0) * u; if (a > CW - 1.35 && a < CW - .1 && t > -1.4 && t < 3.96) return t < 0 ? 0 : -(t / .33 + .5) * .29; } return paved(x, z) ? 0 : null; }
  const W = (lx, lz) => ({ x: MX + lx, z: MZ + lz });
  const ARR = { lx: 23, lz: 49.5 }, arrive = W(18.5, 46.5), gate = W(ARR.lx, ARR.lz);
  QZ.addRegion({ id: 'qz_market', own: true, x: MX, z: MZ, y: MY, rb: 70,
    h: (x, z) => { const v = hl(x - MX, z - MZ); return v == null ? null : MY + v; },
    arrive: { x: arrive.x, z: arrive.z, yaw: Math.PI }, gate: { x: gate.x, z: gate.z } });

  // ---- 幾何 -----------------------------------------------------------------------------------------------
  const M = KT.M, TC = PT.TC, PI = Math.PI, lerp = (a, b, t) => a + (b - a) * t;
  const wd = w => { const i = KT.WORDS.indexOf(w); return i >= 0 ? i : KT.WORDS.push(w) - 1; };
  for (const w of ['赤砂', '戲台', '土地', '渡口', '雜貨']) wd(w);   // 字圖集只畫一次：新字要在載入時就登記，不能等到砌房子才加
  const LIME = [1.04, 1.02, .97], TILE = [.74, .77, .82], RT = [.62, .64, .68], ST = [1, 1, .97], LT = [1.13, 1.12, 1.07], WET = [.62, .66, .60], OAK = [.74, .60, .50], DOOR = [.90, .66, .50];
  const put = (lx, lz, ly, fn) => KT.add({ x: MX + lx, z: MZ + lz, k: 'mkt', fn(b, lod) { b.push(MX + lx, MY, MZ + lz, ly || 0); fn(b, lod); b.pop(); } });
  const lamp = (lx, y, lz, o) => KT.lamp(Object.assign({ x: MX + lx, y: MY + y, z: MZ + lz, R: 8.5, k: 1.5, h: .7, c: [1, .56, .24], ck: 2 }, o));
  const rnd = (a, b) => PT.rng(PT.hash(a * 1.7 + 3, b * 1.3 + 7));

  // 鋪地：石板一塊塊砌，街心一道長條石，兩側石溝
  function pave(x0, x1, z0, z1, o) { o = o || {}; const n = Math.max(1, Math.round((z1 - z0) / 9)), d = (z1 - z0) / n, cx = (x0 + x1) / 2; for (let i = 0; i < n; i++) put(cx, z0 + (i + .5) * d, 0, (b, lod) => {
    b.seed(i * 31 + x0 * 7 & 255).mat(M.FLAG, o.c || (i & 1 ? [.93, .93, .90] : [.98, .97, .93])).aux(0); b.box(0, -.5, 0, x1 - x0, .5, d, { skip: 4 }); if (lod > 1) return;
    for (const s of o.mid || []) { const m = Math.round(d / 1.7); for (let k = 0; k < m; k++) { const t = .74 + PT.hash(k + z0, s * 5 + i) * .16; b.seed(k * 53 + i * 7 & 255).mat(M.STONE, [t, t * .99, t * .95]); b.box(s - cx + (PT.hash(k, i) - .5) * .05, 0, -d / 2 + (k + .5) * d / m, 1.12, .022, d / m - .05, { ch: .012, skip: 4 }); } }
    for (const s of o.gut || []) { b.mat(M.STONE, [.44, .45, .42]); b.box(s - cx, 0, 0, .22, .006, d, { skip: 4 }); b.mat(M.STONE, [.84, .84, .80]); for (const e of [-1, 1]) b.box(s - cx + e * .21, 0, 0, .2, .02, d, { skip: 4 }); } }); }
  // 石欄一段：望柱、尋杖、欄板。(x0,y0,z0)→(x1,y1,z1)，在本地座標
  function srail(b, lod, A, B, h) { const L = hyp(B[0] - A[0], B[2] - A[2]), n = Math.max(1, Math.round(L / 1.7)), P = t => [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)]; h = h || .78;
    if (lod === 3) { b.mat(M.STONE); b.beam([A[0], A[1] + .5, A[2]], [B[0], B[1] + .5, B[2]], .24, 1.1); return; }
    b.mat(M.STONE, LT); for (let i = 0; i <= n; i++) { const p = P(i / n); b.seed(i * 41 & 255); b.box(p[0], p[1] - .1, p[2], .2, h + .22, .2, { ch: .02 }); if (lod < 2) b.lathe(p[0], p[1] + h + .12, p[2], [[.07, 0], [.11, .04], [.12, .12], [.07, .2], [0, .24]], lod ? 6 : 10); }
    b.beam([A[0], A[1] + h - .08, A[2]], [B[0], B[1] + h - .08, B[2]], .15, .13, { ch: .02 }); b.mat(M.STONE, ST); b.beam([A[0], A[1] + .3, A[2]], [B[0], B[1] + .3, B[2]], .09, .44); }
  // 藤：一簇簇垂下的細葉，不成球
  function vine(b, lod, x, y, z, w, h, r, along) { const n = lod ? 26 : 90; b.mat(M.LEAF, [.16, .25, .08]); for (let i = 0; i < n; i++) { const u = (r() - .5) * 2, t = r() * (1 - .55 * Math.abs(u)), s = (lod ? .10 : .055) * (.7 + r() * .7), px = u * w, py = y - t * h, o = (r() - .5) * .09, a = r() * 6.28, c = Math.cos(a) * s, d = Math.sin(a) * s, k = .62 + r() * .6; b.mat(M.LEAF, [.17 * k, .27 * k, .075 * k]); const P = (e, f) => along ? [x + o, py + f, z + px + e] : [x + px + e, py + f, z + o]; b.face(P(-c, -d), P(d * .55, -c * .55), P(c, d), P(-d * .55, c * .55)); b.face(P(-d * .55, c * .55), P(c, d), P(d * .55, -c * .55), P(-c, -d)); } }
  // 沿折線砌石駁岸：牆身、壓頂、繫船石、草縫
  function bank(p, side, o) { for (let i = 0; i < p.length - 1; i++) { const a = p[i], c = p[i + 1], L = hyp(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / 8)), dx = (c[0] - a[0]) / L, dz = (c[1] - a[1]) / L, yw = Math.atan2(dx, dz), nx = dz * side, nz = -dx * side;
    for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = lerp(a[0], c[0], t) + nx * CW, z = lerp(a[1], c[1], t) + nz * CW, d = L / n + (o && o.lap || .02); put(x, z, yw, (b, lod) => { const s = side;   // 本地 +x·s 朝岸
      b.seed(k * 29 + i * 71 & 255).mat(M.ASHLAR, WET).aux(1); b.box(s * 1.25, -4.4, 0, 2.5, 2.75, d, { skip: 12 }); b.mat(M.ASHLAR, [.88, .89, .84]).aux(1); b.box(s * 1.25, -1.65, 0, 2.5, 1.45, d, { skip: 12 }); b.mat(M.STONE, LT); b.box(s * 1.15, -.2, 0, 2.6, .2, d, { ch: .03, skip: 4 });
      if (lod > 1) return; b.mat(M.STONE, ST); if (k & 1) { b.box(s * -.12, -1.0, 0, .3, .3, .34, { ch: .04, skip: 0 }); if (!lod) b.pole([-s * .28, -.85, -.1], [-s * .28, -.85, .1], .06, .06, 8, 3); }
      const r = rnd(x, z); for (let q = 0; q < 3; q++) if (r() < .55) vine(b, lod, -s * .06, -.18 - r() * .5, (r() - .5) * d * .9, .3 + r() * .5, .5 + r() * .7, r, 1); }); } } }
  // 石拱橋
  function bridge(B) { const { z, w, hw, r } = B, R = CW - .35, top = r - .5, under = x => Math.abs(x) >= R ? -4.4 : -2.4 + (top + 2.4) * Math.sqrt(1 - (x / R) ** 2);
    put(0, z, 0, (b, lod) => { if (lod === 3) { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x0 = lerp(-hw, hw, i / 6), x1 = lerp(-hw, hw, (i + 1) / 6); b.mat(M.STONE); b.beam([x0, deck(B, x0) + .35, s * (w / 2 + .05)], [x1, deck(B, x1) + .35, s * (w / 2 + .05)], .3, 1.2); } return; }
      const n = lod === 0 ? 40 : lod === 1 ? 26 : 14, dk = x => deck(B, x);
      for (const s of [-1, 1]) { b.seed(9).mat(M.ASHLAR, [.95, .95, .90]).aux(1); for (let i = 0; i < n; i++) { let x0 = lerp(-hw, hw, i / n), x1 = lerp(-hw, hw, (i + 1) / n); const f = (a, c, y0, y1) => s > 0 ? b.face([a, y0, w / 2], [c, y1, w / 2], [c, dk(c) - .02, w / 2], [a, dk(a) - .02, w / 2], a, y0) : b.face([c, y1, -w / 2], [a, y0, -w / 2], [a, dk(a) - .02, -w / 2], [c, dk(c) - .02, -w / 2], c, y0);
          for (const e of [-R, R]) if (x0 < e && x1 > e) { f(x0, e, e < 0 ? -.6 : under(x0), e < 0 ? -.6 : -2.4); f(e, x1, e < 0 ? -2.4 : -.6, e < 0 ? under(x1) : -.6); x0 = x1; } if (x0 !== x1) f(x0, x1, Math.max(under(x0), Math.abs(x0) > R ? -.6 : -9), Math.max(under(x1), Math.abs(x1) > R ? -.6 : -9)); }
        // 拱券石、橋名石、長繫石
        b.mat(M.STONE, LT); const m = lod < 2 ? 21 : 9; for (let i = 0; i < m; i++) { const a0 = PI * i / m, a1 = PI * (i + 1) / m, P = (a, k) => [-Math.cos(a) * (R + k), -2.4 + Math.sin(a) * (top + 2.4 + k * .8), s * (w / 2 + .05)], q = [P(a0 + .01, 0), P(a1 - .01, 0), P(a1 - .01, .36), P(a0 + .01, .36)]; b.seed(i * 37 & 255); if (s > 0) b.face(q[0], q[1], q[2], q[3]); else b.face(q[1], q[0], q[3], q[2]); }
        if (lod < 2) for (const e of [-1, 1]) { b.box(e * 5.6, -.15, s * (w / 2 + .1), .4, .4, .5, { ch: .04, skip: 0 }); b.box(e * 5.6, -.9, s * (w / 2 + .04), .5, 1.1, .16, { ch: .02 }); }
        const N = 8; for (let i = 0; i < N; i++) { const x0 = lerp(-hw + .5, hw - .5, i / N), x1 = lerp(-hw + .5, hw - .5, (i + 1) / N); srail(b, lod, [x0, dk(x0), s * (w / 2 - .14)], [x1, dk(x1), s * (w / 2 - .14)], .72); }
        for (const e of [-1, 1]) { b.mat(M.STONE, LT); b.box(e * (hw - .3), 0, s * (w / 2 - .14), .7, .55, .26, { ch: .06 }); if (lod < 2) { b.push(e * (hw - .15), .32, s * (w / 2 - .14), 0, PI / 2); b.lathe(0, -.14, 0, [[0, 0], [.3, 0], [.34, .07], [.34, .21], [.3, .28], [0, .28]], lod ? 10 : 18); b.pop(); } } }
      b.mat(M.ASHLAR, WET).aux(1); for (let i = 0; i < n; i++) { const a0 = PI * i / n, a1 = PI * (i + 1) / n, P = (a, zz) => [-Math.cos(a) * R, -2.4 + Math.sin(a) * (top + 2.4), zz]; b.face(P(a0, -w / 2), P(a1, -w / 2), P(a1, w / 2), P(a0, w / 2), 0, i * .3, 0, .7, .7); }
      // 橋面：中段平砌，兩頭石級
      const S = lod < 2 ? Math.round(hw * 2 / .46) : 16; for (let i = 0; i < S; i++) { const x0 = lerp(-hw, hw, i / S), x1 = lerp(-hw, hw, (i + 1) / S), y = Math.max(dk(x0), dk(x1)) - .03, lo = Math.min(dk(x0), dk(x1)) - .1; b.seed(i * 47 & 255).mat(M.STONE, i & 1 ? ST : [.92, .92, .88]); b.box((x0 + x1) / 2, lo, 0, x1 - x0 + .02, Math.max(y - lo, .06), w - .3, { ch: .02, skip: 4 }); }
      if (lod < 2) { b.mat(M.STONE, LT); b.box(0, r - .02, 0, 1.5, .03, 1.5, { skip: 4 }); b.mat(M.STONE, [.7, .7, .68]); PT.floor.ring(b, .5, .6, r + .015, 24); const q = rnd(z, 5); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const x = (q() - .5) * 13; vine(b, lod, x, dk(x) - .02, s * (w / 2 + .1), .4 + q() * .5, .45 + q() * .75, q, 0); } }
    }); }
  // 沿岸石級（河埠頭）：貼著駁岸往水裡下
  function landing(sd, z, up) { put(sd * CW, z, 0, (b, lod) => { if (lod === 3) return; const n = 12, w = 1.3; for (let i = 0; i < n; i++) { const y = -(i + 1) * .29; b.seed(i * 61 & 255).mat(M.STONE, i > 6 ? WET : LT); b.box(-sd * w / 2, i === n - 1 || lod === 3 ? -4.4 : y - .5, up * (i + .5) * .33, w, (i === n - 1 || lod === 3 ? 4.4 : .5) + y, .37, { ch: .025 }); } b.mat(M.ASHLAR, [.88, .89, .84]).aux(1); b.box(-sd * w / 2, -4.4, -up * .7, w - .04, 4.2, 1.4); b.mat(M.STONE, LT); b.box(-sd * w / 2, -.2, -up * .7, w + .06, .2, 1.44, { ch: .03, skip: 0 }); b.mat(M.ASHLAR, WET).aux(1); b.box(-sd * w / 2, -4.4, up * n * .165, w - .1, .9, n * .33); }); }

  // 馬頭牆：三或五級跌落的山牆，瓦脊兩頭翹起
  function matou(b, lod, sx, w, d, H, rh, n) { const m = n || 5, dp = (d + 1.0) / m; for (const e of [-1, 1]) { b.mat(M.PLASTER, LIME).aux(80); b.push(sx * (w / 2 + .04), H - 1.5, e * (d / 2 + .06)); b.tbox(0, 0, 0, .34, .02, .34, .88, .62, { skip: 12 }); b.pop(); if (lod < 2) { b.mat(M.BRICK, [.7, .7, .7]); b.box(sx * (w / 2 + .04), H - .94, e * (d / 2 + .26), .4, .1, .56, { skip: 0 }); } } for (let i = 0; i < m; i++) { const k = Math.abs(i - (m - 1) / 2), z = (i - (m - 1) / 2) * dp, y = H + .42 + rh * Math.max(0, 1 - k / (m / 2 - .1)) * .95 + (k ? 0 : .1); b.mat(M.PLASTER, LIME).aux(80); b.box(sx * (w / 2 + .04), H - .9, z, .34, y - H + .9, dp + .01, { v0: 2, skip: 4 });
      b.mat(M.BRICK, [.7, .7, .7]); if (lod < 2) b.box(sx * (w / 2 + .04), y - .16, z, .44, .1, dp + .06, { skip: 0 }); b.mat(M.ROOF, RT); b.tbox(sx * (w / 2 + .04), y - .06, z, .72, dp + .34, .14, dp + .30, .26, { skip: 0 }); b.mat(M.STONE, [.42, .44, .47]); b.box(sx * (w / 2 + .04), y + .19, z, .13, .12, dp + .1, { skip: 0 }); if (lod < 2) for (const e of [-1, 1]) if (k === 0 || e * (i - (m - 1) / 2) > 0) b.beam([sx * (w / 2 + .04), y + .24, z + e * dp * .42], [sx * (w / 2 + .04), y + .52, z + e * (dp * .5 + .34)], .11, .11, { w1: .05, h1: .05 }); } }

  // 櫃面陳設：開著的那一間，按店種擺貨
  function goods(b, lod, x, w, z, kind, r) { const back = z - 1.75, h = 2.5; b.lamp(.4).mat(M.PLANK, [.72, .58, .46]); b.box(x, .15, back, w, h, .06); for (const s of [-1, 1]) b.box(x + s * (w / 2 - .03), .15, z - .9, .06, h, 1.75); b.mat(M.DARK, [.34, .27, .2]); b.box(x, 2.6, z - .9, w, .05, 1.8, { skip: 0 }); b.lamp(0); if (lod > 1) return;
    b.lamp(.55); for (let k = 0; k < 3; k++) { b.mat(M.WOOD, OAK); b.box(x, .75 + k * .6, back + .22, w - .2, .05, .4, { skip: 0 }); if (lod) { b.mat(M.CERAMIC, [.6, .5, .4]); b.box(x, .8 + k * .6, back + .22, w * .8, .26, .2); continue; }
      const m = Math.floor(w / .3); if (kind === 'cloth') { PT.bolts(b, lod, x - w / 2 + .2, x + w / 2 - .2, .80 + k * .6, back + .22, r); continue; } for (let i = 0; i < m; i++) { const px = x - w / 2 + .25 + i * (w - .5) / Math.max(1, m - 1), q = r(); if (q < .15) continue; const c = [[.34, .42, .50], [.62, .60, .52], [.45, .27, .18], [.30, .42, .33]][(r() * 4) | 0]; q < .65 ? PT.jar(b, lod, px, .80 + k * .6, back + .22, .085 + r() * .03, .24 + r() * .1, c, r() < .5) : PT.vase(b, px, .80 + k * .6, back + .22, .9 + r() * .4, c); } }
    b.lamp(0); b.mat(M.PLANK, DOOR); b.box(x, .15, z - .12, w - .24, .82, .5); b.mat(M.WOOD, OAK); b.box(x, .97, z - .12, w - .1, .07, .66, { ch: .015, skip: 0 });
    for (let i = 0; i < 4; i++) { const px = x - w / 2 + .35 + i * (w - .7) / 3; if (kind === 'food') PT.bowls(b, px, 1.04, z - .1, 2 + (r() * 3 | 0), [.8, .82, .8]); else if (kind === 'herb') PT.basket(b, lod, px, 1.04, z - .1, .17, .11, [.5, .6, .3], r); else if (i & 1) PT.basket(b, lod, px, 1.04, z - .1, .18, .12, [.75, .45, .25], r); else PT.vase(b, px, 1.04, z - .1, 1.1, [.4, .5, .55]); } }

  // 一棟房：s 店面朝向（±1 = ±lx），x 店面所在 lx，z 中心，w 面寬，d 進深，n 樓層；back: 臨水背面樣式 0 水閣 1 挑樓 2 粉牆 undefined 不臨水
  const HOUSES = [];
  function house(o) { const { s, x, z, w, d } = o, n = o.n || 1, r0 = o.sd || 1, h1 = 3.35, h2 = 2.8, H = n > 1 ? h1 + h2 : h1 + .25, rh = d * .29, yb = o.back !== undefined, mt = o.mt || 0; HOUSES.push(o);
    put(x - s * d / 2, z, s * PI / 2, (b, lod) => { const r = PT.rng(PT.hash(z * 3 + r0, x * 5)), f = d / 2, wood = o.wood || OAK, sg = o.sd * 23 & 255;
      if (lod === 3) { b.mat(M.PLASTER); b.box(0, -.5, 0, w, H + .5, d); b.box(0, H, 0, w + .3, rh * .55, d * .55); b.box(0, H, 0, w + .3, .3, d + .8); if (o.back === 0) { b.box(0, -.15, -f - .65, w - .5, .3, 1.4); b.box(0, .15, -f - 1.3, w - .5, 1, .12); } return; }
      b.seed(sg).mat(M.ASHLAR, [.86, .86, .82]).aux(1); b.box(0, -.3, 0, w + .14, .45, d + .14); b.mat(M.STONE, LT); b.box(0, 0, f + .32, w - .4, .13, .55, { ch: .03 });
      if (yb) { b.mat(M.ASHLAR, WET).aux(1); b.box(0, -4.4, -f + .3, w + .1, 2.8, .72); b.mat(M.ASHLAR, [.84, .85, .80]).aux(1); b.box(0, -1.6, -f + .3, w + .1, 1.75, .74); b.mat(M.STONE, LT); b.box(0, .02, -f + .26, w + .16, .16, .9, { ch: .03, skip: 0 }); }
      // 側牆
      for (const e of [-1, 1]) { b.push(e * w / 2, 0, e * d / 2, e * PI / 2); if (mt) { b.seed(sg).mat(M.PLASTER, LIME).aux(H * 16); b.box(d / 2, .1, .04, d + .12, H - .9, .34, { v0: 0, skip: 12 }); b.mat(M.BRICK, [.82, .82, .82]); b.box(d / 2, .1, .06, d + .18, .75, .36, { skip: 12 }); if (lod < 2) { b.mat(M.STONE); b.box(d / 2, .84, .07, d + .2, .06, .38, { skip: 4 }); PT.lattice(b, lod, d * .3, H - 1.5, .21, .7, .7, 2, wood, .4); } }
        else PT.wall(b, lod, d, .1, H - .1, { w: LIME, wood, skirt: 'brick', sd: sg, win: n > 1 ? [{ x: d * .5, w: 1.1, h: 1.05, y: h1 + .75, pat: 2, lit: .5 }] : [] }); b.pop(); }
      // 店面
      const nb = Math.max(2, Math.round(w / 2.35)), bw = (w - .2) / nb, zf = f - .02, open = o.open === undefined ? (r0 % nb) : o.open, nl = lod < 2;
      for (let i = 0; i <= nb; i++) PT.column(b, lod, -w / 2 + .1 + i * bw, .13, f + .04, h1 - .25, .125, wood);
      b.mat(M.WOOD, wood); b.box(0, h1 - .42, f + .02, w, .34, .24, { ch: .02, skip: 0 });
      for (let i = 0; i < nb; i++) { const x0 = -w / 2 + .1 + i * bw + .13, ww = bw - .26, cx = x0 + ww / 2; if (nl || i !== open) PT.lattice(b, lod, x0, 2.42, zf, ww, .5, 1, wood, .8); if (i === open || i === o.open2) { goods(b, lod, cx, ww, zf, o.kind, r); continue; } const L = Math.max(2, Math.round(ww / .58)); for (let k = 0; k < L; k++) PT.leaf(b, lod, x0 + k * ww / L, .15, zf - .02, ww / L - .01, 2.25, (r0 + i) % 3, i === o.door ? DOOR : wood, .7); }
      // 樓上
      if (n > 1) { b.push(-w / 2, 0, f, 0); const ws = []; for (let i = 0; i < nb; i++) ws.push({ x: .1 + (i + .5) * bw, w: bw - .5, h: 1.45, y: .72, pat: (r0 + i) % 3, lit: r() < .7 ? .85 : .2 }); PT.wall(b, lod, w, h1, h2, { w: LIME, wood, sd: sg, noMid: 1, win: ws }); b.pop(); if (o.bal) { b.mat(M.PLANK, wood); b.box(0, h1 - .02, f + .5, w - .1, .1, 1.05, { skip: 0 }); b.push(-w / 2 + .1, h1 + .08, f + .98, 0); PT.rail(b, lod, w - .2, 0, .85, wood); b.pop(); } }
      // 街面腰簷
      const ov = n > 1 ? 1.35 : 1.15; if (n > 1) { b.push(0, 0, 0); PT.roof(b, lod, { kind: 'skirt', hw: w / 2, hd: f, iw: w / 2, id: f, ov, ovx: .12, cy: h1 - (o.bal ? .75 : .52), rh: .62, sides: 1, wood: TC.dark, tint: TILE, rtint: RT, sd: sg }); b.pop(); if (nl) { b.mat(M.WOOD, wood); for (let i = 0; i <= nb; i++) b.beam([-w / 2 + .1 + i * bw, h1 - 1.15, f + .1], [-w / 2 + .1 + i * bw, h1 - .72, f + .95], .09, .12, { ch: .01 }); } }
      // 臨水背面
      b.push(w / 2, 0, -f, PI); const wb = Math.max(2, Math.round(w / 2.3)), win = (y, h, pat, k) => Array.from({ length: wb }, (_, i) => ({ x: (i + .5) * w / wb, w: Math.min(1.5, w / wb - .55) * (k || 1), h, y, pat: pat === 9 ? (i + r0) % 3 : pat, lit: r() < .6 ? .8 : .15, sh: 0 }));
      if (!yb) { PT.wall(b, lod, w, .1, H - .1, { w: LIME, wood, skirt: 'brick', sd: sg, win: [{ x: w * .3, w: .9, h: .9, y: 1.4, pat: 0, lit: .5 }] }); b.pop(); }
      else if (o.back === 1 && n > 1) { PT.wall(b, lod, w, .1, h1 - .1, { w: LIME, wood, skirt: 0, sd: sg, win: win(1.0, 1.1, 0, .8) }); b.pop(); const e = 1.05; b.mat(M.PLANK, wood); b.box(0, h1 - .1, -f - e / 2, w, .16, e, { skip: 0 }); b.push(w / 2, 0, -f - e, PI); PT.wall(b, lod, w, h1, h2 - .1, { w: LIME, wood, skirt: 'plank', sd: sg, win: win(.8, 1.5, 9, 1.12) }); b.pop(); for (const k of [-1, 1]) { b.push(k * w / 2, 0, k > 0 ? -f : -f - e, k * PI / 2); PT.wall(b, lod, e, h1, h2 - .1, { w: LIME, wood, sd: sg }); b.pop(); } if (nl) { b.mat(M.WOOD, wood); for (let i = 0; i <= wb; i++) { const q = lerp(-w / 2 + .12, w / 2 - .12, i / wb); b.beam([q, 1.9, -f + .05], [q, h1 - .1, -f - .9], .13, .16, { ch: .015 }); } }
        PT.roof(b, lod, { kind: 'skirt', hw: w / 2, hd: f + .1, iw: w / 2, id: f, ov: e + .55, ovx: .1, cy: H - .55, rh: .7, sides: 2, wood: TC.dark, tint: TILE, rtint: RT, sd: sg }); }
      else { PT.wall(b, lod, w, .1, H - .1, { w: LIME, wood, skirt: o.back === 2 ? 0 : 'plank', sd: sg, win: win(o.back === 2 ? 1.25 : .85, o.back === 2 ? .95 : 1.45, 9, o.back === 2 ? .7 : 1).concat(n > 1 ? win(h1 + .65, 1.3, 9, .9) : []) }); b.pop();
        if (o.back === 0) { const g = 1.3, gw = w - .5; b.mat(M.PLANK, [.80, .68, .56]); b.box(0, 0, -f - g / 2, gw, .13, g, { skip: 0 }); b.mat(M.WOOD, wood); b.box(0, -.14, -f - g + .1, gw, .16, .16, { skip: 0 }); const c = Math.max(2, Math.round(gw / 2.2)); for (let i = 0; i <= c; i++) { const q = lerp(-gw / 2 + .1, gw / 2 - .1, i / c); b.mat(M.WOOD, [.5, .46, .40]); b.pole([q, -4.2, -f - g + .12], [q, .0, -f - g + .12], .11, .10, lod ? 6 : 9, 0); b.mat(M.WOOD, wood); if (nl) b.box(q, .1, -f - g + .12, .13, 2.55, .13, { ch: .015 }); }
          b.push(gw / 2, 0, -f - g + .08, PI); PT.rail(b, lod, gw, .13, .82, wood); b.pop(); for (const e of [-1, 1]) { b.push(e * gw / 2, 0, -f - .02, PI / 2); PT.rail(b, lod, g - .12, .13, .82, wood); b.pop(); }
          PT.roof(b, lod, { kind: 'skirt', hw: gw / 2, hd: f, iw: gw / 2, id: f, ov: g + .5, ovx: .2, cy: 2.62, rh: .82, sides: 2, wood: TC.dark, tint: TILE, rtint: RT, sd: sg }); for (const e of [-1, 1]) PT.lantern(b, lod, e * (gw / 2 - .5), 2.05, -f - g + .1, .19, [1, .42, .2], { cord: .4 }); if (!lod) { PT.table(b, lod, -gw * .2, .13, -f - .55, .7, .5, .7, wood); PT.jar(b, lod, gw * .32, .13, -f - .4, .2, .5, [.38, .3, .24], 1); } }
        else if (nl) { b.mat(M.BAMBOO); b.pole([-w * .36, 2.7, -f - .75], [w * .30, 2.74, -f - .7], .025, .02, 5, 3); for (const q of [-.34, .28]) b.pole([w * q, 2.75, -f], [w * q, 2.7, -f - .8], .025, .025, 5, 2); const cs = [[.35, .45, .6], [.8, .76, .66], [.6, .35, .32], [.45, .55, .5]]; for (let i = 0; i < 4; i++) PT.banner(b, lod, -w * .26 + i * w * .14, 2.72, -f - .73, .55 + r() * .25, .7 + r() * .5, cs[(i + r0) & 3]); } }
      // 屋頂
      PT.roof(b, lod, { kind: 'gable', hw: w / 2, hd: f, ov: n > 1 ? .85 : 1.0, ovx: mt ? -.05 : .36, cy: H, rh, wood: TC.dark, tint: TILE, rtint: RT, sd: sg, gable: { m: M.PLASTER, c: LIME } });
      if (mt) for (const e of [-1, 1]) matou(b, lod, e, w, d, H, rh, mt);
      // 招牌、布招、燈
      if (o.word) { PT.textBoard(b, lod, o.wx || 0, n > 1 ? h1 - .02 : h1 - .5, f + (n > 1 ? (o.bal ? 1.06 : .95) : .22), Math.min(2.5, w * .42), n > 1 ? .72 : .56, wd(o.word), TC.dark, 1, { fc: [1.4, 1.1, .6] }); }
      if (o.flag) { b.mat(M.WOOD, TC.dark); b.pole([w / 2 - .25, h1 - .1, f], [w / 2 - .25, h1 + .12, f + 1.75], .04, .03, 6, 2); b.push(w / 2 - .25, 0, f + 1.35, PI / 2); PT.banner(b, lod, 0, h1 - .05, 0, .62, 1.35, o.fc || [.75, .24, .18], wd(o.flag)); b.pop(); }
      for (const e of [-1, 1]) PT.lantern(b, lod, e * (w / 2 - .55), 2.35, f + ov * .72, .22, [1, .42, .2], { cord: .3 });
      if (lod || o.noProp) return; const e = r0 & 1 ? 1 : -1; PT.jar(b, lod, e * (w / 2 - .35), 0, f + .8, .24, .55, [.36, .30, .24], 1); PT.crate(b, lod, -e * (w / 2 - .5), 0, f + .85, .6, .45, .5); PT.basket(b, lod, -e * (w / 2 - .5), .45, f + .85, .24, .16, [.7, .5, .25], r); if (r0 % 3 === 0) PT.bench(b, lod, e * w * .16, 0, f + .95, 1.3, 0); });
    lamp(x + s * .9, 2.35, z, { ck: 2 + (r0 & 1) }); if (yb) lamp(x - s * (d + 1), 1.9, z, { R: 7.5, k: 1.3, ck: 6 }); }

  const A = 12.8, dA = 8.05, B = 21.4, dB = 7.6;
  // 西岸臨水排（門朝西街）
  for (const [z, w, n, back, mt, o] of [[-47.2, 7.6, 2, 1, 5, { word: '腳店', flag: '酒', kind: 'food' }], [-39.2, 7.8, 1, 0, 0, { word: '瓷器' }], [-30.2, 9.4, 2, 1, 5, { word: '布莊', kind: 'cloth', bal: 1 }], [-15.4, 7.8, 2, 0, 0, { word: '茶坊', flag: '茶', kind: 'food', fc: [.24, .42, .30], bal: 1 }], [-6.6, 8.6, 1, 2, 5, { word: '米行' }], [7.4, 10.6, 2, 0, 5, { word: '客棧', flag: '酒旗', kind: 'food', bal: 1 }], [16.4, 6.8, 1, 1, 0, { word: '香鋪', kind: 'herb' }], [28.4, 7.6, 2, 1, 5, { word: '書坊' }], [36.6, 8.2, 1, 0, 3, { word: '飲子', flag: '香', kind: 'food', fc: [.70, .55, .25] }]]) house(Object.assign({ s: 1, x: A, z, w, d: dA, n, back, mt, sd: Math.round(z + 90) }, o));
  // 西街對面一排（門朝東，對著臨水排）
  for (const [z, w, n, mt, o] of [[-33.4, 8.2, 1, 3, { word: '果子', kind: 'food' }], [-8.2, 9.2, 2, 5, { word: '藥鋪', flag: '藥', kind: 'herb', fc: [.25, .40, .30], bal: 1 }], [2.6, 9.6, 1, 5, { word: '雜貨', flag: '福' }], [23.6, 8.4, 2, 5, { word: '典當', flag: '當', fc: [.20, .20, .24] }], [32.6, 8.2, 1, 0, { word: '麵食', kind: 'food', flag: '福' }]]) house(Object.assign({ s: -1, x: B, z, w, d: dB, n, mt, sd: Math.round(z + 91) }, o));
  // 東岸臨水排（門朝東巷）與巷對面
  for (const [z, w, n, back, mt, o] of [[-46.4, 8.0, 1, 0, 3, {}], [-37.8, 7.6, 2, 1, 5, { word: '布莊', kind: 'cloth' }], [-29.4, 7.8, 1, 2, 0, {}], [-14.6, 8.2, 2, 1, 5, { word: '正店', kind: 'food', bal: 1 }], [-5.8, 7.6, 1, 0, 0, { flag: '酒', fc: [.35, .3, .2] }], [6.6, 8.2, 2, 2, 5, {}], [15.2, 7.4, 1, 0, 0, { word: '香飲', kind: 'food' }], [29.4, 8.4, 2, 0, 5, { word: '茶坊', flag: '茶', kind: 'food', fc: [.24, .42, .30] }], [38.0, 7.4, 1, 1, 3, {}], [46.2, 7.8, 2, 1, 5, {}]]) house(Object.assign({ s: -1, x: -12.4, z, w, d: 7.65, n, back, mt, sd: Math.round(z + 92) }, o));
  for (const [z, w, n, mt] of [[-34, 8, 1, 5], [-10, 8.6, 2, 5], [12, 8, 1, 0], [34, 8.4, 2, 5]]) house({ s: 1, x: -19.4, z, w, d: 5.6, n, mt, sd: Math.round(z + 93), noProp: 1 });

  pave(4.7, 22, Z0, 43, { mid: [16.5, 17.7], gut: [14.0, 20.2] }); pave(4.7, 31, 43, Z1, { c: [.98, .97, .93] }); pave(-19.4, -4.7, Z0, Z1, { mid: [-16], gut: [-13.6, -18.4] });
  { const C = LAY.canal.map(p => [LAY.c.u - p[0], p[1] - LAY.c.v]), up = C.slice(4), dn = [[-2.6, -96], [-.6, -79], [0, -64], [0, 59]]; for (const s of [-1, 1]) { bank(dn, s, { lap: .12 }); bank([[0, 59]].concat(up.slice(1)), s, { lap: .5 }); } }
  for (const b of BRG) bridge(b);
  for (const l of LND) landing(...l);
  // 臨水開口的石欄：小弄、北廣場、橋頭
  for (const [x, z0, z1] of [[1, -56, -51.4], [1, -54.6, -51.4], [1, 41, 45], [1, 48.8, 50.5], [1, 54.3, 56], [-1, -54.6, -50.8], [-1, 50.4, 56]]) if (z1 > z0) put(x * 5.15, 0, 0, (b, lod) => srail(b, lod, [0, 0, z0], [0, 0, z1]));

  // ---- 門、牆、廣場 ----
  for (const [x, z, w] of [[17, -51.6, 7.4], [17, 55.2, 7.6], [-16, -51.2, 5.4], [-16, 55.2, 5.4]]) put(x, z, 0, (b, lod) => PT.marketGate(b, lod, 0, 0, w));
  const wall = (x0, z0, x1, z1) => { const L = hyp(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 8)), yw = Math.atan2(x1 - x0, z1 - z0) - PI / 2; for (let i = 0; i < n; i++) { const t = (i + .5) / n; put(lerp(x0, x1, t), lerp(z0, z1, t), yw, (b, lod) => PT.gardenWall(b, lod, L / n, 2.3, LIME, 0, i)); } };
  wall(31, -51.6, 31, 55.6); wall(21.6, -51.6, 31, -51.6); wall(21.8, 55.6, 31, 55.6); wall(5.4, 55.8, 12.4, 55.8); wall(-25.2, -51.2, -25.2, 55.4); wall(-19.4, -51.2, -25.2, -51.2); wall(-19.4, 55.4, -25.2, 55.4);
  for (const [a, c] of [[-38, -14.4], [-5.6, 8], [16, 29.8], [38.2, 55.4], [-51.2, -38]]) wall(-19.7, a, -19.7, c); for (const [a, c] of [[18.7, 19.4], [36.7, 42]]) wall(21.9, a, 21.9, c);
  // 赤砂分舵：高臺、朱柱、歇山頂
  put(B + 3.9, -21.8, -PI / 2, (b, lod) => { const w = 12, d = 7.6, f = d / 2, y = .9, h = 4.3; b.mat(M.ASHLAR, ST).aux(1); b.box(0, -.4, .2, w + .6, y + .28, d + .4); b.mat(M.STONE, LT); b.box(0, y - .12, .2, w + .8, .14, d + .6, { ch: .03, skip: 0 }); for (let i = 0; i < 4; i++) { b.mat(M.STONE, i & 1 ? ST : LT); b.box(0, -.3, f + 1.55 - i * .32, 4.2, .3 + .22 * (i + 1), .34, { ch: .02 }); } if (lod === 3) { b.box(0, 0, -.6, w, y + h + 1, d - 1.4); return; }
    for (const s of [-1, 1]) { b.push(s * 4, y, f - 1.5, 0); b.pop(); srail(b, lod, [s * 2.3, y, f + .25], [s * (w / 2 + .1), y, f + .25], .7); for (let i = 0; i < 3; i++) PT.column(b, lod, s * (1.9 + i * 2), y, f - .1, h, .2, TC.red, { m: M.LACQ }); b.push(s * w / 2, y, s * (s > 0 ? f - 1.5 : f), s * PI / 2); PT.wall(b, lod, d - 1.5, 0, h, { w: LIME, wood: TC.red, skirt: 'brick', sd: 5 }); b.pop(); b.mat(M.STONE, LT); b.box(s * 2.75, 0, f + 1.5, .9, .5, .9, { ch: .05 }); if (lod < 2) { b.push(s * 2.75, .98, f + 1.5, 0, 0, PI / 2); b.lathe(0, -.18, 0, [[0, 0], [.42, 0], [.5, .09], [.5, .27], [.42, .36], [0, .36]], lod ? 10 : 20); b.pop(); } PT.lantern(b, lod, s * 2.9, y + 3.1, f + .5, .32, [1, .4, .18], { cord: .5 }); }
    for (let i = 0; i < 5; i++) { const x0 = -w / 2 + .3 + i * (w - .6) / 5, ww = (w - .6) / 5 - .16, L = 4; for (let k = 0; k < L; k++) PT.leaf(b, lod, x0 + k * ww / L, y, f - 1.55, ww / L - .01, 3.0, i % 3, [.62, .2, .14], .7, { m: M.LACQ }); PT.lattice(b, lod, x0, y + 3.05, f - 1.55, ww, .8, 1, [.62, .2, .14], .8, { m: M.LACQ }); } b.push(w / 2, y, -f, PI); PT.wall(b, lod, w, 0, h, { w: LIME, wood: TC.red, skirt: 'brick', sd: 4 }); b.pop();
    b.mat(M.LACQ, TC.green); b.box(0, y + h - .4, f - .1, w, .42, .26, { ch: .03, skip: 0 }); if (lod < 2) for (let i = 0; i <= 10; i++) PT.dougong(b, lod, lerp(-w / 2, w / 2, i / 10), y + h - .02, f - .1, .6, TC.green); PT.roof(b, lod, { kind: 'xie', hw: w / 2, hd: f, ov: 1.4, ovx: 1.1, cy: y + h + .35, rh: 3.1, up: .8, rich: 1, wood: TC.red, tint: TILE, rtint: RT, sd: 33, tc: .5 }); PT.textBoard(b, lod, 0, y + h - 1.15, f + .15, 3.0, 1.05, wd('赤砂'), TC.dark, 1, { fc: [1.5, 1.2, .7] }); }); for (const s of [-1, 1]) lamp(B - 1.2, 4, -21.8 + s * 2.9, { R: 8, ck: 0 });
  // 戲台：臨街高臺，藻井燈、守舊、朱欄
  put(B + 3.6, -44, -PI / 2, (b, lod) => { const w = 8.4, f = 3.4, y = 1.35, h = 4.0, L = M.LACQ; b.mat(M.ASHLAR, ST).aux(1); b.box(0, -.4, 0, w, y + .28, f * 2); b.mat(M.PLANK, [.9, .66, .5]); b.box(0, y - .12, 0, w + .3, .14, f * 2 + .3, { skip: 0 }); if (lod === 3) { b.box(0, y, -f, w, h, .2); return; }
    for (const s of [-1, 1]) { for (const e of [-1, 1]) PT.column(b, lod, s * (w / 2 - .3), y, e * (f - .3), h, .19, TC.red, { m: L }); b.push(s * (w / 2 - .1), y, s > 0 ? f - .4 : -f + .4, s * PI / 2); PT.rail(b, lod, f * 2 - .8, 0, .7, TC.red, { m: L }); b.pop(); b.push(s > 0 ? w / 2 - 2 : -w / 2 + .4, y, f - .05, 0); PT.rail(b, lod, 1.6, 0, .55, TC.red, { m: L }); b.pop(); PT.lantern(b, lod, s * 1.5, y + 3.0, f - .4, .30, [1, .4, .18], { cord: .5 }); b.mat(M.CLOTH, [.62, .14, .10]); b.sheet((u, v) => [s * (w / 2 - .5 - u * 1.0 * (1 - .5 * v)), y + 3.5 - v * 3.2, f - .55 + .07 * Math.sin(u * 14)], lod ? 5 : 12, lod ? 2 : 6, 1, 3, () => .05); }
    b.mat(L, [.5, .16, .12]); b.box(0, y, -f + .5, w - .5, h, .1); b.mat(M.CLOTH, [.80, .60, .28]); b.sheet((u, v) => [(u - .5) * 4.6, y + 3.4 - v * 3.0, -f + .62 + .05 * Math.sin(u * 30)], lod ? 8 : 24, 2, 4, 3, () => .03); b.mat(L, TC.green); b.box(0, y + h - .4, f - .3, w - .3, .4, .24, { ch: .03, skip: 0 }); if (lod < 2) for (let i = 0; i <= 8; i++) PT.dougong(b, lod, lerp(-w / 2 + .3, w / 2 - .3, i / 8), y + h, f - .3, .55, TC.green);
    PT.roof(b, lod, { kind: 'xie', hw: w / 2, hd: f, ov: 1.25, ovx: 1.1, cy: y + h + .32, rh: 2.9, up: 1.0, rich: 1, wood: TC.red, tint: TILE, rtint: RT, sd: 51, tc: .5 }); PT.textBoard(b, lod, 0, y + h - 1.0, f - .05, 2.4, .85, wd('戲台'), TC.dark, 1, { fc: [1.5, 1.2, .7] }); if (lod < 2) for (let i = 0; i < 4; i++) for (const k of [0, 1]) PT.bench(b, lod, (i - 1.5) * 1.75, 0, f + 1.35 + k * .9, 1.4, 0); }); for (const s of [-1, 1]) lamp(B - 1, 4.3, -44 + s * 1.5, { R: 8, ck: 0 });
  // 千錘煉器鋪：敞棚、爐子、鐵砧
  put(B + 3.8, 13.2, -PI / 2, (b, lod) => { const w = 8.4, f = 3.8, h = 3.5; b.mat(M.ASHLAR, [.8, .8, .77]).aux(1); b.box(0, -.4, 0, w, .5, f * 2); if (lod === 3) { b.box(0, 0, -1.6, w, h + 1.2, f * 2 - 3.2); return; } for (const e of [-1, 1]) for (const z of [-f + .2, 0, f - .2]) PT.column(b, lod, e * (w / 2 - .2), .1, z, h, .15, OAK); b.push(w / 2, 0, -f + .1, PI); PT.wall(b, lod, w, .1, h, { w: LIME, m: M.BRICK, wood: OAK, sd: 8 }); b.pop(); for (const e of [-1, 1]) { b.push(e * w / 2, 0, e > 0 ? .1 : -f, e * PI / 2); PT.wall(b, lod, f, .1, h, { w: LIME, m: M.BRICK, wood: OAK, sd: 8 }); b.pop(); }
    b.mat(M.BRICK, [.72, .66, .62]); b.box(-1.7, .1, -1.6, 2.4, 1.0, 1.8); b.tbox(-1.7, 1.1, -1.9, 2.0, 1.2, .8, .7, 1.3); b.box(-1.7, 2.4, -1.9, .8, 3.6, .7); b.mat(M.GLOW, [1, .42, .12]).aux(0); b.box(-1.7, .5, -.72, .9, .45, .06); b.box(-1.7, 1.08, -1.1, 1.3, .06, .6); if (lod < 2) { b.mat(M.WOOD, OAK); b.pole([.9, .1, .6], [.9, .75, .6], .32, .28, 12, 2); b.mat(M.IRON); b.box(.9, .75, .6, .7, .2, .28, { ch: .03 }); b.tbox(.9, .6, .6, .3, .2, .45, .26, .15); b.pole([1.25, .87, .6], [1.6, .9, .6], .08, .01, 8, 0); b.mat(M.PLANK, OAK); b.box(2.9, .1, -.4, 1.2, .85, 2.4); b.mat(M.IRON); const r = rnd(4, 4); for (let i = 0; i < 7; i++) b.beam([2.5 + r() * .7, .98, -1.4 + i * .3], [3.3, .98, -1.3 + i * .3], .06, .02); for (let i = 0; i < 6; i++) { const x = -3.4 + i * 1.3; b.beam([x, 1.6, -f + .3], [x, 2.6, -f + .3], .07, .02); } PT.jar(b, lod, -3.4, .1, .4, .34, .7, [.35, .3, .26], 0); PT.woodpile(b, lod, 3.0, .1, -2.7, 1.8, 1.2, r); }
    b.mat(M.WOOD, OAK); b.box(0, h - .3, f - .2, w, .3, .2, { skip: 0 }); PT.roof(b, lod, { kind: 'gable', hw: w / 2, hd: f, ov: 1.1, ovx: .4, cy: h + .1, rh: 2.3, wood: TC.dark, tint: TILE, rtint: RT, sd: 77, gable: { m: M.PLASTER, c: LIME } }); PT.textBoard(b, lod, 0, h - .55, f + .02, 2.2, .62, wd('鐵鋪'), TC.dark, 1, { fc: [1.4, 1.1, .6] }); for (const e of [-1, 1]) PT.lantern(b, lod, e * 3.5, 2.5, f + .5, .24, [1, .42, .2], { cord: .4 }); }); lamp(B + 3.2, 1.3, 14.9, { R: 7.5, k: 1.3, c: [1, .42, .14] });
  // 土地廟、懸賞榜、船渡口（傳送陣與城外的泊舟台在 99-qz-ways.js）
  put(27.2, 41.2, PI, (b, lod) => { b.mat(M.ASHLAR, ST).aux(1); b.box(0, -.3, 0, 4.4, .75, 3.6); if (lod === 3) { b.box(0, 0, -.5, 3.4, 3.4, 2.4); return; } b.mat(M.STONE, LT); b.box(0, 0, 2.0, 1.8, .22, .5); for (const e of [-1, 1]) { PT.column(b, lod, e * 1.6, .45, 1.3, 2.7, .14, TC.red, { m: M.LACQ }); b.push(e * 1.7, .45, e > 0 ? .5 : -1.5, e * PI / 2); PT.wall(b, lod, 2, 0, 2.7, { w: [.84, .60, .42], wood: TC.red, sd: 3 }); b.pop(); PT.lantern(b, lod, e * 1.1, 2.55, 1.6, .2, [1, .4, .18], { cord: .3 }); } b.mat(M.PLASTER, [.84, .60, .42]); b.box(0, .45, -1.4, 3.4, 2.7, .2); b.mat(M.STONE, [.8, .78, .72]); b.box(0, .45, -.8, 1.8, .7, .8, { ch: .04 }); b.lathe(0, 1.15, -.8, [[.36, 0], [.42, .2], [.3, .55], [.16, .72], [.2, .86], [.16, 1.02], [0, 1.1]], lod < 2 ? 14 : 7); PT.roof(b, lod, { kind: 'xie', hw: 1.8, hd: 1.4, ov: .8, ovx: .7, cy: 3.3, rh: 1.5, up: .5, rich: 1, wood: TC.red, tint: TILE, rtint: RT, sd: 61, tc: .5 }); PT.textBoard(b, lod, 0, 2.62, 1.5, 1.5, .5, wd('土地'), TC.dark, 1, { fc: [1.5, 1.2, .7] }); b.push(0, 0, 3.0); b.mat(M.BRONZE, [.9, .8, .6]); b.lathe(0, .45, 0, [[.1, 0], [.4, .1], [.46, .35], [.5, .38], [.4, .36], [0, .3]], lod < 2 ? 16 : 7); for (let i = 0; i < 3; i++) { const a = i * 2.1; b.pole([Math.cos(a) * .3, 0, Math.sin(a) * .3], [Math.cos(a) * .3, .55, Math.sin(a) * .3], .05, .04, 6, 0); } if (lod < 2) { b.mat(M.GLOW, [1, .4, .15]).aux(0); for (let i = 0; i < 3; i++) b.box(-.1 + i * .1, 1.05, 0, .015, .03, .015); b.mat(M.WOOD, [1.1, .5, .3]); for (let i = 0; i < 3; i++) b.box(-.1 + i * .1, .75, 0, .012, .3, .012); } b.pop(); }); lamp(27.2, 2.5, 39.4, { R: 6 });
  put(20.8, -38.6, -PI / 2, (b, lod) => { if (lod === 3) { b.box(0, 0, 0, 3.4, 2.2, .3); return; } for (const e of [-1, 1]) { b.mat(M.STONE, ST); b.box(e * 1.55, 0, 0, .4, .3, .6, { ch: .03 }); b.mat(M.WOOD, OAK); b.box(e * 1.55, .2, 0, .16, 2.5, .16, { ch: .015 }); } b.mat(M.PLANK, [.7, .55, .42]); b.box(0, .85, 0, 3.0, 1.45, .08); PT.roof(b, lod, { kind: 'gable', hw: 1.7, hd: .3, ov: .5, ovx: .25, cy: 2.65, rh: .5, wood: TC.dark, tint: TILE, rtint: RT, sd: 5 }); if (lod < 2) { const r = rnd(1, 2); b.mat(M.PAPER, [1.02, .95, .78]); for (let i = 0; i < 9; i++) { const x = -1.25 + (i % 5) * .6 + r() * .1, y = 1.0 + (i / 5 | 0) * .66 + r() * .08; b.push(x, y, .05, 0, 0, (r() - .5) * .12); b.box(0, 0, 0, .42, .54, .01); b.pop(); } } });
  put(5, 50.6, 0, (b, lod) => { b.mat(M.PLANK, [.80, .68, .56]); b.box(-1.6, -.12, 1.8, 3.4, .13, 3.4, { skip: 0 }); if (lod === 3) return; for (const x of [-3.1, -1.6]) for (const z of [.3, 3.3]) { b.mat(M.WOOD, [.5, .46, .40]); b.pole([x, -4.2, z], [x, .75, z], .13, .12, 8, 2); if (lod < 2) { b.mat(M.STRAW, [.8, .7, .5]); b.lathe(x, .4, z, [[.15, 0], [.17, .06], [.15, .12]], 8); } } });
  put(7.4, 50.4, PI / 2, (b, lod) => { if (lod === 3) return; for (const e of [-1, 1]) PT.column(b, lod, e * 1.5, 0, 0, 3.0, .13, OAK); b.mat(M.WOOD, OAK); b.box(0, 2.7, 0, 3.6, .22, .18, { ch: .02, skip: 0 }); PT.roof(b, lod, { kind: 'gable', hw: 1.6, hd: .5, ov: .5, ovx: .35, cy: 3.0, rh: .7, wood: TC.dark, tint: TILE, rtint: RT, sd: 15 }); PT.textBoard(b, lod, 0, 2.1, .1, 1.5, .55, wd('渡口'), TC.dark, 1, { fc: [1.4, 1.1, .6], two: 1 }); for (const e of [-1, 1]) PT.lantern(b, lod, e * 1.1, 2.2, .1, .2, [1, .42, .2], { cord: .3 }); }); lamp(7.4, 2.2, 50.4);

  // ---- 街市：攤子、茶座、過街燈 ----
  const stall = (x, z, k, ly) => put(x, z, ly || 0, (b, lod) => { const r = rnd(x, z); if (lod === 3) { b.box(0, 0, 0, 1.9, .9, .9); return; } b.push(0, 0, -.1); PT.umbrella(b, lod, 1.45, 2.45, [[.80, .72, .52], [.46, .24, .18], [.30, .42, .44], [.62, .56, .36]][k & 3], k * 17); b.pop(); PT.table(b, lod, 0, 0, .1, 1.8, .8, .8, OAK); if (lod > 1) return; for (let i = 0; i < 4; i++) { const px = -.68 + i * .45; if (k % 3 === 0) PT.basket(b, lod, px, .8, .1, .19, .13, [[.85, .3, .2], [.9, .65, .2], [.45, .65, .25], [.8, .5, .4]][i], r); else if (k % 3 === 1) PT.vase(b, px, .8, .1, 1.5 + r(), [[.45, .56, .60], [.7, .68, .6], [.32, .45, .38], [.6, .35, .25]][i]); else PT.bowls(b, px, .8, .1, 3, [.82, .84, .82]); } PT.sack(b, lod, -1.2, 0, -.2, 1, null, r, 1); PT.crate(b, lod, 1.2, 0, -.2, .6, .5, .5); });
  stall(19.3, -30.6, 0, -PI / 2); stall(14.5, -35.1, 1, PI / 2); stall(19.4, -14.6, 2, -PI / 2); stall(14.5, 0.4, 3, PI / 2); stall(19.4, 18.6, 4, -PI / 2); stall(14.5, 32.4, 5, PI / 2); stall(19.4, 37.8, 6, -PI / 2); stall(-13.9, -33.6, 7, -PI / 2); stall(-13.9, 11, 3, -PI / 2); stall(28.2, 46.4, 5, -PI / 2);
  for (const [x, z] of [[14.7, -17.6], [14.7, -13.4], [14.5, 38.4], [9.2, 46.2], [9.2, 53]]) put(x, z, 0, (b, lod) => { if (lod === 3) { b.box(0, 0, 0, .8, .75, .8); return; } PT.table(b, lod, 0, 0, 0, .85, .85, .72, OAK); if (lod < 2) for (const e of [-1, 1]) { PT.bench(b, lod, e * .72, 0, 0, .9, PI / 2); PT.bowls(b, e * .2, .72, .1, 1, [.8, .84, .82]); } });
  const str = (z, x0, x1, y) => put((x0 + x1) / 2, z, 0, (b, lod) => { if (lod === 3) return; const L = x1 - x0, n = 6, P = t => [(t - .5) * L, y - .8 * 4 * t * (1 - t), 0]; b.mat(M.DARK, [.3, .24, .2]); if (lod < 2) for (let i = 0; i < 12; i++) b.pole(P(i / 12), P((i + 1) / 12), .014, .014, 4, 0); for (let i = 1; i < n; i++) { const p = P(i / n); PT.lantern(b, lod, p[0], p[1] - .32, 0, .17 + (i % 2) * .03, i % 3 ? [1, .42, .2] : [1, .62, .28], { cord: .12 }); } });
  for (const z of [-34.6, -11.4, 6, 27]) { str(z, A + .2, B - .2, 4.9); lamp(17.1, 3.7, z, { R: 9, k: 1, ck: 0 }); } for (const z of [-34, -8, 34]) str(z, -19.2, -12.6, 4.4);

  // ---- 樹：探向水面的柳與樟，院裡的樹 ----
  const tree = (kind, x, z, s, y) => { const f = (x * 7.13 + z * 3.71 + 900) % 1; try { XX.trees && XX.trees.add && XX.trees.add({ kind, x: MX + x, y: MY + (y || 0) - .05, z: MZ + z, s, rot: f * 6.283, seed: f }); } catch (e) { /* 裝飾 */ } };
  const tub = (x, z) => put(x, z, 0, (b, lod) => { b.mat(M.STONE, LT); const w = 1.7; if (lod > 1) { b.box(0, 0, 0, w, .42, w); return; } for (const e of [-1, 1]) { b.box(e * (w / 2 - .1), 0, 0, .2, .42, w, { ch: .03 }); b.box(0, 0, e * (w / 2 - .1), w, .42, .2, { ch: .03 }); } b.mat(M.SOIL); b.box(0, 0, 0, w - .3, .3, w - .3); });
  for (const [k, x, z, s] of [['willow', 6.6, -53.2, .62], ['willow', -6.6, -52.6, .58], ['willow', 6.7, 1.4, .52], ['willow', -6.7, -.6, .5], ['willow', 6.8, 43.2, .66], ['willow', -6.6, 52.6, .62], ['willow', -6.7, 24.8, .5], ['willow', 6.7, -24.7, .5], ['camphor', 12.4, 49.6, .62]]) { tree(k, x, z, s, .25); tub(x, z); }
  for (const [k, x, z, s] of [['blossom', 29.8, -30, .5], ['camphor', 29.6, 40.6, .7], ['bamboo', -22, -46, .8], ['bamboo', -23.4, -44, .7], ['maple', -22.4, -22, .62], ['camphor', -22.4, 2, .66], ['blossom', -22.3, 22, .52], ['ginkgo', -22.4, 46, .66], ['bamboo', -23, 23.6, .7]]) tree(k, x, z, s, 0);
  { const C = LAY.canal.map(p => [LAY.c.u - p[0], p[1] - LAY.c.v]); let k = 0; for (let i = 4; i < C.length - 1; i++) { const a = C[i], c = C[i + 1], L = hyp(c[0] - a[0], c[1] - a[1]), n = Math.round(L / 9); for (let q = 0; q < n; q++) { const t = (q + .5) / n, z = lerp(a[1], c[1], t); if (z < 60) continue; k++; const s = k & 1 ? 1 : -1, nx = (c[1] - a[1]) / L, nz = -(c[0] - a[0]) / L; tree(k % 3 ? 'willow' : 'camphor', lerp(a[0], c[0], t) + s * nx * 8.4, z + s * nz * 8.4, .55 + (k % 4) * .06); } } }

  // ---- 坊市店家 -------------------------------------------------------------------------------------------
  function pay(n) { if (stones() < n) { toast('靈石不足（需 ' + n + '）。'); return false; } try { C.addStones(-n); } catch (e) { return false; } return true; }
  function shopDlg(id, seal, name, title, text, wares) {
    const items = wares.filter(w => TL && TL.items && TL.items[w[0]]).map(([it, price, n]) => ({ label: iname(it) + (n > 1 ? ' ×' + n : ''), note: price + ' 靈石', act: () => { if (pay(price)) { give(it, n || 1); toast('購得 ' + iname(it) + (n > 1 ? ' ×' + n : '')); } return shopDlg(id, seal, name, title, text, wares); } }));
    return { id, seal, name, title, text: text + '\n\n（持有靈石：' + stones() + '）', cols: [{ head: '貨品', items, none: '今日無貨' }], choices: [{ label: '離開', leave: true, act: () => null }] };
  }
  const RUMOR = ['聽說黑風礦洞的黑煞門在挖一條往地底的靈脈，夜裡礦口會冒紫光。', '鏡月靈湖的玄水宗聖女，三年沒下過湖心亭了。', '丹霞赤焰山的地火，比去年旺了兩成——怕是要出一爐好丹。',
    '東海蓬萊礁的海寇，背後有陰煞谷的人撐腰。', '紫雲主脈仙山的青雲御劍宗，最近在四處招攬能打的散修。', '演武島每三年論劍一次，魁首能直入一等大宗。', '碧霞散人遺府的玉鑰，聽說落在赤砂幫手裡。'];
  const FOLK = {
    mk_inn:    { lx: 13.7, lz: 7.4, yaw: Math.PI / 2, name: '柳三娘', title: '臨水客棧・掌櫃', look: 'woman,young,teal,topknot,sword',
      dlg: () => ({ id: 'mk_inn', seal: '棧', name: '柳三娘', title: '臨水客棧・掌櫃', text: '柳三娘：「客官歇腳？上房一間二十靈石，熱水熱飯，睡一覺氣血內力都回滿。」',
        choices: [{ label: '歇息一晚（20 靈石）', pri: true, act: () => { if (pay(20)) { PL.hp = PL.hpMax; PL.mp = PL.mpMax; toast('一夜好眠，氣血內力回滿。'); } return null; } }, { label: '離開', leave: true, act: () => null }] }) },
    mk_clinic: { lx: 20.5, lz: -8.2, yaw: -Math.PI / 2, name: '葉知秋', title: '回春丹坊・坐堂', look: 'man,grey,topknot,sword',
      dlg: () => shopDlg('mk_clinic', '丹', '葉知秋', '回春丹坊・坐堂', '葉知秋：「丹坊的藥，童叟無欺。」', [['pill_11', 30], ['pill_12', 70], ['pill_13', 70], ['pill_41', 90], ['pill_14', 260]]) },
    mk_shop:   { lx: 20.5, lz: 2.6, yaw: -Math.PI / 2, name: '錢多多', title: '萬用雜貨・掌櫃', look: 'man,stocky,blue,headband,spear',
      dlg: () => shopDlg('mk_shop', '貨', '錢多多', '萬用雜貨・掌櫃', '錢多多：「陣眼靈石、御獸靈符、開孔的鑽子——青州跑江湖要的，這裡都有。」', [['q2_array_stone', 90], ['q2_beast_talisman', 80], ['yh_drill', 260], ['mt_spirit', 60], ['dan_page', 90], ['qi_page', 90], ['tr_38', 170], ['tr_23', 480]]) },
    mk_smith:  { lx: 20.6, lz: 13.2, yaw: -Math.PI / 2, name: '歐冶平', title: '千錘煉器鋪', look: 'man,big,monkCap,staff',
      dlg: () => ({ id: 'mk_smith', seal: '錘', name: '歐冶平', title: '千錘煉器鋪', text: '歐冶平：「爐火正旺。要煉器、強化、精煉，自己動手。」',
        choices: [{ label: '開爐煉器', pri: true, act: () => { try { XX.craft && XX.craft.open && XX.craft.open('forging'); } catch (e) { /* */ } return null; } }, { label: '離開', leave: true, act: () => null }] }) },
    mk_tea:    { lx: 13.8, lz: -15.4, yaw: Math.PI / 2, name: '阿菱', title: '聽雨茶樓・茶博士', look: 'woman,young,lilac,topknot,sword',
      dlg: () => ({ id: 'mk_tea', seal: '茶', name: '阿菱', title: '聽雨茶樓・茶博士', text: '阿菱：「' + RUMOR[(Math.random() * RUMOR.length) | 0] + '」', choices: [{ label: '再聽一則', act: () => FOLK.mk_tea.dlg() }, { label: '離開', leave: true, act: () => null }] }) },
    mk_pawn:   { lx: 20.5, lz: 23.6, yaw: -Math.PI / 2, name: '永和朝奉', title: '永和當鋪', look: 'man,black,mask,daggers2',
      dlg: () => ({ id: 'mk_pawn', seal: '當', name: '永和朝奉', title: '永和當鋪', text: '朝奉：「寄賣收貨，開行囊來看。」', choices: [{ label: '打開行囊', pri: true, act: () => { try { TL.openBag && TL.openBag(); } catch (e) { /* */ } return null; } }, { label: '離開', leave: true, act: () => null }] }) },
    mk_board:  { lx: 19.7, lz: -38.6, yaw: -Math.PI / 2, name: '坊市懸賞榜', title: '赤砂幫張貼',
      dlg: () => { const s = W2.state, list = Object.keys(W2.NODES).filter(k => k !== 'qz_yunmeng').map(k => { const n = W2.NODES[k], o = n.owner && W2.SECTS[n.owner]; return n.name + '　' + (o ? o.name : n.by || '無主') + (s.discovered.indexOf(k) >= 0 ? '' : '　（未至）'); });
        return { id: 'mk_board', seal: '榜', name: '坊市懸賞榜', title: '青州據點', text: list.slice(0, 8).join('\n'), why: '反撲值 ' + s.threat + '/100　已吞併 ' + s.annexed.length + ' 處', choices: [{ label: '離開', leave: true, act: () => null }] }; } },
    mk_temple: { lx: 27.2, lz: 45.2, yaw: 0, name: '土地廟', title: '香火',
      dlg: () => ({ id: 'mk_temple', seal: '香', name: '土地廟', title: '香火', text: '一爐清香，裊裊上升。', choices: [{ label: '上香（回復三成氣血）', pri: true, act: () => { PL.hp = Math.min(PL.hpMax, PL.hp + PL.hpMax * .3); toast('心神一定。'); return null; } }, { label: '離開', leave: true, act: () => null }] }) },
    mk_ferry:  { lx: 9.4, lz: 51.6, yaw: Math.PI / 2, name: '北渡口', title: '飛舟渡口',
      dlg: () => ({ id: 'mk_ferry', seal: '渡', name: '北渡口', title: '飛舟渡口', text: '渡口泊著幾艘雲海飛舟，船夫在等客。', choices: [...(XX.boat && XX.boat.ferry ? XX.boat.ferry() : []), { label: '開啟青州大地圖', pri: true, act: () => { W2.openMap('qz_market'); return null; } }, { label: '離開', leave: true, act: () => null }] }) }
  };
  const mkY = (lx, lz) => MY + (hl(lx, lz) || 0);
  for (const id in FOLK) {
    const f = FOLK[id], w = W(f.lx, f.lz);
    QZ.people[id] = { node: 'qz_market', name: f.name, title: f.title, look: f.look, spot: { x: w.x, z: w.z, y: mkY(f.lx, f.lz), yaw: f.yaw }, dlg: f.dlg };
  }
  { const w = W(18.6, -21.8); QZ.people.bai.spot = { x: w.x, z: w.z, y: mkY(18.6, -21.8), yaw: -Math.PI / 2 }; }
  // 街巷與屋裡不長草（32-undergrowth.js）；東西兩側的後院留草
  XX.grassCut = (x, z) => { const a = x - MX, b = z - MZ; return b > Z0 && b < Z1 && a > -19.8 && a < 29.4; };
  XX.qzMarket = { scale: 1, origin: { x: MX, y: MY, z: MZ }, toWorld: W, local: (x, z) => ({ lx: x - MX, lz: z - MZ }), folk: FOLK, houses: HOUSES, bridges: BRG, h: hl };
})();
