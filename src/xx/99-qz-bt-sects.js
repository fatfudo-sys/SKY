// 99-qz-bt-sects.js — 四宗門的駐地：青雲御劍宗（紫雲主脈）、青嵐劍閣、玄清符閣（符籙峰）、御靈門（百獸谷）。
//   以試劍台的構件（99-qz-bsword.js 的 XX.qzArenaKit：三重簷大殿、石牌樓、盤龍柱、亭、旌旗、火鼎、巨劍）換上各宗的配色，再加各宗自己的地坪紋樣與鎮宗之物。
//   地基見 98-qz-sects-ground.js。由 99-saga-2-build.js 在 arch 建造期呼叫 XX.qzSites.{qingyun,qinglan,xuanqing,yuling}(x, y, z, yaw)。
//   廣場中央半徑 16 m 沒有高物（劇情站位、人物、比試）；傳送陣在本地 (0, 17…25)，那一帶也空著。
(() => {
  'use strict';
  const XX = window.XX, KT = XX && XX.qzKit, P = KT && KT.parts, A = XX && XX.qzArenaKit, L = XX && XX.qzSectsL; if (!P || !A || !L || !XX.qzSites) return;
  const M = KT.M, F = P.floor, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, lerp = (a, b, t) => a + (b - a) * t, { put, lamp, flag, fire, pavilion, gate, hall, sword, swordBody, pillar, BASE } = A;
  const theme = o => Object.assign({}, BASE, o);
  const TH = {
    // 青雲：白玉石、靛藍柱、霜銀飾
    qingyun: theme({ st: [1.16, 1.18, 1.24], lt: [1.34, 1.36, 1.42], dk: [.46, .56, .78], tile: [.40, .66, 1.45], ridge: [1.25, 1.32, 1.45], gold: [1.45, 1.45, 1.40], flag: [.12, .25, .58], red: [.10, .19, .42], green: [.62, .72, .88], m: M.CERAMIC, m2: M.CERAMIC, word: 72, steel: [.78, .88, 1.05], glow: [.45, .75, 1] }),
    // 青嵐：青瓷瓦、黛綠柱、青銅飾
    qinglan: theme({ st: [.94, 1.03, .99], lt: [1.10, 1.20, 1.15], dk: [.40, .60, .58], tile: [.34, 1.02, 1.02], ridge: [.86, 1.20, 1.05], gold: [1.35, 1.32, .84], flag: [.08, .42, .40], red: [.06, .22, .20], green: [.38, .66, .56], m: M.CERAMIC, m2: M.CERAMIC, word: 73, steel: [.66, .84, .84], glow: [.35, 1, .82], tall: 1 }),
    // 玄清：紫瓦、墨紫柱、赤金飾
    xuanqing: theme({ st: [1.0, .98, 1.08], lt: [1.16, 1.13, 1.24], dk: [.46, .40, .62], tile: [.66, .46, 1.25], ridge: [1.45, 1.20, .62], gold: [1.60, 1.28, .62], flag: [.27, .12, .50], red: [.17, .09, .30], green: [.40, .28, .62], m: M.CERAMIC, m2: M.CERAMIC, word: 74, steel: [.72, .68, .90], glow: [.68, .46, 1] }),
    // 御靈：褐瓦、原木柱、骨白與琥珀
    yuling: theme({ st: [1.06, .98, .84], lt: [1.20, 1.10, .92], dk: [.60, .48, .34], tile: [1.05, .66, .36], ridge: [1.15, .86, .50], gold: [1.45, 1.05, .46], flag: [.62, .30, .07], red: [1.30, .74, .44], green: [.80, .62, .34], m: M.WOOD, m2: M.WOOD, word: 75, steel: [.80, .74, .62], glow: [1, .70, .25] })
  };
  const BONE = [1.02, .95, .78];

  // ---- 地坪：整片鋪石、三道石圈；紋樣由各宗自己畫 ----
  function floor(id, emblem, ar) {
    const s = L[id], R = s.R - .6;
    put(0, 0, 0, (b, lod) => {
      const c = A.cl, n = lod === 0 ? 72 : lod === 1 ? 48 : 28, y = .045, dim = k => c.st.map(v => v * k), step = [ar, 14.2, 18.4, 22.6, R - 1.2];
      b.mat(M.FLAG, dim(.90)).aux(0); if (lod === 3) { F.ring(b, 0, R, y + .02, n); return; }
      for (let i = 0; i < 4; i++) { const r0 = step[i], r1 = step[i + 1], m = Math.max(1, Math.round((r1 - r0) / 1.4)); for (let k = 0; k < m; k++) { b.mat(M.FLAG, dim((i & 1 ? .84 : .96) * (k & 1 ? .97 : 1.03))).aux(0); b.seed(i * 40 + k * 9); F.ring(b, lerp(r0, r1, k / m), lerp(r0, r1, (k + 1) / m), y, n); } }
      for (const r of [14.2, 18.4, 22.6]) { b.mat(M.STONE, c.dk); F.ring(b, r - .28, r + .28, y + .014, n); if (lod < 2) { b.mat(M.BRONZE, c.gold); F.ring(b, r - .06, r + .06, y + .032, n); } }
      b.mat(M.STONE, c.lt); F.ring(b, R - 1.2, R, y + .004, n); for (let i = 0; i < n; i++) { const p = i / n * TAU, q = (i + 1) / n * TAU; b.face([sin(p) * R, -.5, cos(p) * R], [sin(q) * R, -.5, cos(q) * R], [sin(q) * R, y + .004, cos(q) * R], [sin(p) * R, y + .004, cos(p) * R]); }
      if (lod < 2) { b.mat(M.STONE, c.lt); F.scroll(b, R - .6, y, 58, .30, .07, .028, lod ? 6 : 10); F.petals(b, 13.1, 14.0, y, 44, .055, .024, lod ? 4 : 8); }
      emblem(b, lod, y, c);
    }, 'sectfloor');
    put(0, -22, 0, (b, lod) => { const c = A.cl; b.mat(M.FLAG, c.st.map(v => v * .95)).aux(0); b.box(0, -.4, 0, 11.4, .47, 9); if (lod < 2) { b.mat(M.STONE, c.dk); for (const e of [-1, 1]) b.box(e * 5.8, -.4, 0, .4, .50, 9, { ch: .03 }); } }, 'sectfloor');
  }
  const disc = (b, x, z, rx, rz, y, n, a) => { const i = b.nv, c = cos(a || 0), s = sin(a || 0); b.V(x, y, z, 0, 1, 0, 1, 0, 0, 0, 0); for (let k = 0; k <= n; k++) { const t = k / n * TAU, p = cos(t) * rx, q = sin(t) * rz; b.V(x + p * c + q * s, y, z - p * s + q * c, 0, 1, 0, 1, 0, 0, p, q); } for (let k = 0; k < n; k++) b.T(i, i + 1 + k, i + 2 + k); };
  const oval = (x, z, rx, rz, n, a) => { const c = cos(a || 0), s = sin(a || 0), o = []; for (let k = 0; k < n; k++) { const t = k / n * TAU, p = cos(t) * rx, q = sin(t) * rz; o.push([x + p * c + q * s, z - p * s + q * c]); } return o; };
  const courses = (b, r0, r1, m, y, c, n) => { for (let k = 0; k < m; k++) { b.mat(M.FLAG, c.map(v => v * (k & 1 ? .97 : 1.03))).aux(0); b.seed(k * 31 + r0 * 7 | 0); F.ring(b, lerp(r0, r1, k / m), lerp(r0, r1, (k + 1) / m), y, n); } };

  // 宗門台：小鼓座、欄、匾牌等共用的石座
  const plinth = (b, lod, r, h, n) => { const c = A.cl; b.mat(M.ASHLAR, c.st).aux(0); b.lathe(0, -.5, 0, [[r, 0], [r, .5 + h * .45], [r * .9, .5 + h * .5], [r * .9, .5 + h], [0, .5 + h]], n || (lod < 2 ? 8 : 6)); if (lod < 2) { b.mat(M.STONE, c.lt); b.lathe(0, h * .42, 0, [[r * .98, 0], [r * 1.05, .06], [r * 1.05, .16], [r * .9, .22]], n || 8); } };
  const hoop = (b, r, w, n) => { for (let i = 0; i < n; i++) { const p = i / n * TAU, q = (i + 1) / n * TAU; b.pole([cos(p) * r, sin(p) * r, 0], [cos(q) * r, sin(q) * r, 0], w, w, 6, 0); } };
  function common(id, x, y, z, yaw, th) { A.at(x, y, z, yaw, th); const g = L[id].gate; hall(); gate(g[0], g[1], g[2], true); for (const s of [-1, 1]) { fire(s * 7.6, -25.4, 1.2); for (const q of [11.5, 16]) flag(s * q, -25.6, 13, th.flag); } }

  // =================================================================================================
  // 青雲御劍宗：殿後一柄擎天巨劍，左右兩柄斜立；廣場上空八劍成陣；白玉盤龍柱；銅鐘亭
  // =================================================================================================
  XX.qzSites.qingyun = (x, y, z, yaw) => {
    const th = TH.qingyun; common('qz_ziyun', x, y, z, yaw, th);
    floor('qz_ziyun', (b, lod, Y, c) => {
      const f = lod < 2, n = lod ? 32 : 64; courses(b, 2.2, 13.1, 6, Y, c.st, n); F.taiji(b, 2.0, Y + .006, [1.36, 1.38, 1.42], [.16, .26, .50], f); b.mat(M.STONE, c.dk); F.ring(b, 2.0, 2.3, Y + .008, n); F.ring(b, 11.3, 11.6, Y + .008, n);
      for (let k = 0; k < 16; k++) { const big = !(k & 1), r1 = big ? 10.9 : 7.4, w = big ? .95 : .55, m = big ? 4.2 : 3.6; b.push(0, 0, 0, k / 16 * TAU); for (const e of [-1, 1]) { b.mat(M.STONE, e > 0 ? big ? [.18, .32, .62] : [.52, .62, .82] : big ? [.34, .50, .84] : [.72, .80, .96]); const q = [[0, Y + .012, 2.5], [e * w, Y + .012, m], [0, Y + .012, r1], [0, Y + .012, m]]; b.face(...(e > 0 ? q : [q[0], q[3], q[2], q[1]])); } if (f && big) { b.mat(M.BRONZE, c.gold); F.line(b, [[0, 2.5], [w, m], [0, r1], [-w, m]], Y + .012, .07, .03, true); } b.pop(); }
      if (f) { b.mat(M.GLOW, c.glow, .5); F.ring(b, 11.42, 11.48, Y + .016, n); }
    }, 13.1);
    sword(0, -62, 58, 7.0, 0, 3); sword(-27, -56, 36, 4.6, .10, 3); sword(27, -56, 36, 4.6, -.10, 3);
    for (const s of [-1, 1]) { pillar(s * 14.8, 20.4, 1.55, s); pillar(s * 23.5, -9.6, 1.55, s * 2);
      pavilion(s * 21.5, -19.5, -s * .7, (b, lod) => { const c = A.cl, f = lod < 2; b.mat(c.m, c.red); b.box(0, 5.6, 0, 5.2, .36, .4, { ch: .04, skip: 0 }); b.mat(M.BRONZE, [1.05, 1.0, .82]); b.lathe(0, 2.35, 0, [[1.28, 0], [1.30, .14], [1.12, .3], [.98, 1.1], [.90, 1.9], [.70, 2.45], [.34, 2.72], [0, 2.78]], f ? 28 : 10); b.pole([0, 5.1, 0], [0, 5.62, 0], .12, .12, 8, 0); if (f) { b.mat(M.BRONZE, c.gold); for (const h of [2.72, 3.5, 4.3]) b.lathe(0, h, 0, [[h < 3 ? 1.13 : h < 4 ? .99 : .92, 0], [h < 3 ? 1.17 : h < 4 ? 1.04 : .96, .05], [h < 3 ? 1.13 : h < 4 ? .98 : .90, .1]], 28); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; b.lump(cos(a) * .99, 3.85 + (i & 1) * .24, sin(a) * .99, .06, .06, .06, 6, 4, 0, () => .5); } } b.mat(M.WOOD, P.TC.dark); b.pole([-1.4, 2.85, 1.6], [1.4, 2.85, 1.6], .15, .15, f ? 10 : 6, 2); b.mat(M.IRON); for (const e of [-1, 1]) b.pole([e * .8, 2.9, 1.6], [e * .8, 5.7, .3], .02, .02, 4, 0); }); }
    // 八劍懸空，劍尖朝下
    for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU, R = 19.6; if (Math.abs(a - PI) < .5) continue; if (k === 0 || k === 7) continue; put(sin(a) * R, cos(a) * R, a, (b, lod) => { if (lod === 3) return; b.push(0, 6.4 + (k & 1) * .9, 0, 0, .10, 0); swordBody(b, lod, 5.4, .85, -2.4, true); b.pop(); b.mat(M.GLOW, [.45, .75, 1], .55); b.push(0, 0, 0, 0); F.ring(b, .9, .98, .07, lod < 2 ? 28 : 12); F.ring(b, 1.35, 1.39, .07, lod < 2 ? 28 : 12); b.pop(); }, 'sectair'); }
  };

  // =================================================================================================
  // 青嵐劍閣：四重高閣；兩側劍林與修竹；梅花樁；試劍石
  // =================================================================================================
  const bamboo = (lx, lz, n, r, sd) => put(lx, lz, 0, (b, lod) => { const R = P.rng(sd); if (lod === 3) { b.mat(0); b.box(0, 0, 0, r * 1.2, 4, r * 1.2); return; } b.mat(M.STONE, A.cl.lt); b.lathe(0, -.4, 0, [[r + .35, 0], [r + .35, .75], [r + .05, .75], [r + .05, .55], [0, .55]], lod < 2 ? 12 : 8); const m = lod < 2 ? n : Math.ceil(n * .5); for (let i = 0; i < m; i++) { const a = R() * TAU, q = Math.sqrt(R()) * r, h = 6.5 + R() * 4, dx = (R() - .5) * 1.8, dz = (R() - .5) * 1.8, p = t => [cos(a) * q + dx * t * t, h * t, sin(a) * q + dz * t * t]; b.mat(M.BAMBOO, [.55, .95, .50]); const g = lod < 2 ? 4 : 2; for (let j = 0; j < g; j++) b.pole(p(j / g), p((j + 1) / g), .075 - .03 * j / g, .075 - .03 * (j + 1) / g, lod ? 5 : 7, 0); for (const t of lod < 2 ? [.55, .74, .92] : [.8]) { const c = p(t), s = lod < 2 ? 1 : 1.7; P.foliage(b, Math.max(lod, 1), [c[0], c[1], c[2], .85 * s, .55 * s, .85 * s], [.30, .50, .22]); } } }, 'sectplant');
  XX.qzSites.qinglan = (x, y, z, yaw) => {
    const th = TH.qinglan; common('qz_qinglan', x, y, z, yaw, th);
    floor('qz_qinglan', (b, lod, Y, c) => {
      const f = lod < 2, n = lod ? 32 : 64; courses(b, 1.9, 13.1, 6, Y, c.st, n); b.mat(M.STONE, [.12, .40, .38]); disc(b, 0, 0, 1.9, 1.9, Y + .004, n); b.mat(M.STONE, c.dk); F.ring(b, 1.9, 2.15, Y + .008, n); F.ring(b, 11.8, 12.1, Y + .008, n);
      for (let k = 0; k < 6; k++) for (const [w, o, t] of [[1.5, 0, [.16, .48, .45]], [.55, .30, [.50, .86, .78]]]) { const N = f ? 22 : 10, p = []; for (let i = 0; i <= N; i++) { const q = i / N, r = lerp(2.4, 11.4, q), a = k / 6 * TAU + o + q * 1.75, h = w * Math.sin(Math.min(1, q * 1.12) * PI) * .5 + .02; p.push([a, r, h]); } b.mat(M.STONE, t); for (let i = 0; i < N; i++) { const g = (q, s) => { const [a, r, h] = p[q], d = a + s * h / r; return [sin(d) * (r + s * h * .2), Y + .012 + (o ? .004 : 0), cos(d) * (r + s * h * .2)]; }; b.face(g(i, -1), g(i, 1), g(i + 1, 1), g(i + 1, -1)); } }
      if (f) { b.mat(M.BRONZE, c.gold); F.petals(b, .3, 1.75, Y + .006, 8, .06, .03, 10); b.mat(M.GLOW, c.glow, .45); F.ring(b, 11.92, 11.98, Y + .016, n); }
    }, 13.1);
    // 劍林：兩弧，近殿的高、近門的矮
    for (const s of [-1, 1]) { for (let k = 0; k < 11; k++) { if (k === 2 || k === 10 || k === 6 && s < 0) continue; /* 竹臺、側亭門口、試劍石 */ const a = s * (.30 + k * .043) * PI, R = 24.4 + (k % 3) * 1.7, H = 3.0 + (k * 7 % 5) * .65 + k * .14; put(sin(a) * R, cos(a) * R, a + (k * 5 % 7) * .3, (b, lod) => { if (lod < 2) { b.mat(M.ROCK, [.80, .92, .88]); b.lump(0, .05, 0, .85, .45, .75, 9, 6, .3, P.rng(k * .13 + .1)); } b.push(0, .1, 0, 0, (k % 3 - 1) * .07, (k * 3 % 5 - 2) * .06); swordBody(b, lod, H, H * .15, -.8); b.pop(); }, 'sectsword'); }
      pavilion(s * 21.5, -19.5, -s * .7, (b, lod) => { b.push(0, 1.33, 0); plinth(b, lod, 1.3, .8); b.push(0, 1.5, 0); swordBody(b, lod, 3.4, .55, -.7, true); b.pop(); b.mat(M.GLOW, [.35, 1, .82], .5); if (lod < 2) for (const h of [.86, 1.9, 3.1]) F.ring(b, h > 2 ? .55 : .8, h > 2 ? .59 : .85, h, 24); b.pop(); });
      flag(s * 10.6, 32, 11, th.flag); flag(s * 10.6, 28, 11, [.80, .86, .82]); bamboo(s * 26.4, 9.5, 9, 1.3, .21 + s * .1); bamboo(s * 23.6, 14.6, 9, 1.3, .52 + s * .1); }
    for (const s of [-1, 1]) sword(s * 25, -57, 34, 4.2, -s * .09, 3);
    // 梅花樁
    for (let k = 0; k < 12; k++) { const lx = 20.4 + (k % 3) * 1.9 - (k > 5 ? .5 : 0), lz = -11.6 + (k / 3 | 0) * 2.1, h = 1.2 + (k * 7 % 5) * .34; put(lx, lz, k, (b, lod) => { if (lod === 3) { b.mat(0); b.box(0, -.3, 0, .44, h + .3, .44); return; } b.mat(M.WOOD, [.86, .74, .58]); b.pole([0, -.3, 0], [0, h, 0], .26, .24, lod < 2 ? 12 : 6, 2); if (lod < 2) { b.mat(M.CLOTH, [.10, .44, .42]); b.lathe(0, h - .34, 0, [[.265, 0], [.27, .16], [.262, .17]], 12); b.mat(M.BRONZE, th.gold); b.lathe(0, h - .06, 0, [[.25, 0], [.27, .02], [.27, .06], [.24, .07]], 12); } }, 'sectpost'); }
    // 試劍石：一塊被劈開的青岩，劍痕裡還亮著
    put(-23, -5, .5, (b, lod) => { const r = P.rng(.37), n = lod < 2 ? 16 : 8, q = lod < 2 ? 10 : 6; b.mat(M.ROCK, [.74, .86, .84]); for (const s of [-1, 1]) { b.push(s * 1.15, 0, 0, 0, 0, -s * .12); b.lump(0, 1.4, 0, 1.15, 2.5, 1.5, n, q, .22, r); b.pop(); } if (lod === 3) return; b.mat(M.GLOW, [.35, 1, .82], .8); b.box(0, .1, 0, .07, 3.2, 1.7); b.push(-1.4, 1.9, 1.42, -.2, 0, .5); b.box(0, 0, 0, .05, 1.7, .05); b.pop(); b.push(1.5, 1.5, 1.42, .2, 0, -.6); b.box(0, 0, 0, .05, 1.5, .05); b.pop(); }, 'sectrock'); lamp(-23, 1.8, -5, { R: 6, k: .5, h: 1.6, c: [.3, 1, .8], ck: 0 });
  };

  // =================================================================================================
  // 玄清符閣：發光的八卦地坪；八面符碑；渾天儀與丹鼎；懸空的黃符
  // =================================================================================================
  const glyph = (b, w, h, z, sd, c) => { const r = P.rng(sd); b.mat(M.GLOW, c, .85); b.box(0, h * .04, z, w * .07, h * .92, .03, { skip: 0 }); for (let i = 0; i < 6; i++) { const y = h * (.12 + i * .145), q = w * (.34 + r() * .5), s = r() < .5 ? -1 : 1; b.box(0, y, z, q, h * .016 + .02, .03, { skip: 0 }); if (r() < .75) b.box(s * q * .5, y - h * .05, z, w * .05, h * .065, .03, { skip: 0 }); if (r() < .5) b.box(-s * q * .32, y + h * .016, z, w * .05, h * .05, .03, { skip: 0 }); } };
  XX.qzSites.xuanqing = (x, y, z, yaw) => {
    const th = TH.xuanqing; common('qz_talisman_peak', x, y, z, yaw, th);
    floor('qz_talisman_peak', (b, lod, Y, c) => {
      const n = lod ? 36 : 72, TG = [7, 3, 5, 1, 6, 2, 4, 0]; b.push(0, .02, 0); F.arena(b, lod, 10.05); b.pop(); courses(b, 10.4, 13.1, 2, Y, c.st, n); if (lod > 2) return;
      b.mat(M.STONE, [.20, .13, .34]); F.ring(b, 5.74, 8.71, Y + .012, n); b.mat(M.GLOW, [.62, .44, 1], .75); for (const r of [5.6, 8.84, 10.22]) F.ring(b, r - .05, r + .05, Y + .02, n);
      for (let k = 0; k < 8; k++) { b.push(0, 0, 0, k / 8 * TAU); for (let j = 0; j < 3; j++) { const zz = 6.5 + j * .72, g = (p, q) => b.box((p + q) / 2, Y + .012, zz, q - p, .03, .34); b.mat(M.GLOW, [.78, .66, 1], .8); if (TG[k] >> j & 1) g(-1.0, 1.0); else { g(-1.0, -.17); g(.17, 1.0); } } b.pop(); b.push(0, 0, 0, (k + .5) / 8 * TAU); b.mat(M.BRONZE, c.gold); if (lod < 2) { F.ring(b, 0, .01, Y, 3); b.lathe(0, Y + .012, 7.2, [[.34, 0], [.30, .03], [0, .03]], 12); } b.pop(); }
    }, 13.1);
    for (const s of [-1, 1]) {
      // 符碑：左右各三面，朝陣心
      for (let k = 0; k < 3; k++) { const a = s * [.31, .43, .55][k] * PI, R = 24.2; put(sin(a) * R, cos(a) * R, a + PI, (b, lod) => { const c = A.cl; b.mat(M.ASHLAR, c.st); b.box(0, -.4, 0, 3.0, 1.0, 1.7, { ch: .06 }); b.mat(M.STONE, c.lt); b.box(0, .6, 0, 2.6, .3, 1.35, { ch: .06 }); b.mat(M.STONE, [.42, .34, .58]); b.tbox(0, .9, 0, 1.95, .62, 1.7, .5, 5.4); b.mat(M.STONE, c.lt); b.box(0, 6.25, 0, 2.3, .34, .85, { ch: .06 }); b.tbox(0, 6.59, 0, 2.1, .75, .9, .4, .55); if (lod === 3) return; b.mat(M.BRONZE, c.gold); b.lathe(0, 7.1, 0, [[.2, 0], [.3, .16], [.2, .34], [0, .6]], lod < 2 ? 14 : 6); for (const e of [0, PI]) { b.push(0, 1.15, 0, e); glyph(b, 1.5, 4.9, .33, k * .17 + s * .05 + .3, [.68, .46, 1]); b.pop(); } }, 'sectstele'); lamp(sin(a) * R, 3.4, cos(a) * R, { R: 6, k: .5, h: 2, c: [.66, .46, 1], ck: 0 }); }
      flag(s * 10.4, 25.6, 11, th.flag);
    }
    pavilion(-21.5, -19.5, .7, (b, lod) => { b.push(0, 1.33, 0); plinth(b, lod, 1.4, .7); b.mat(M.BRONZE, [1.2, 1.05, .72]); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; b.pole([sin(a) * .9, .7, cos(a) * .9], [sin(a) * .7, 1.5, cos(a) * .7], .14, .18, 8, 0); } b.lathe(0, 1.35, 0, [[.4, 0], [1.0, .3], [1.12, .8], [.95, 1.2], [1.1, 1.32], [0, 1.32]], lod < 2 ? 22 : 9); for (const e of [-1, 1]) b.pole([e * 1.05, 2.5, 0], [e * 1.25, 3.2, 0], .10, .08, 6, 0); if (lod < 3) { b.mat(M.GLOW, [.68, .46, 1], .6); disc(b, 0, 0, .9, .9, 2.7, 16); } b.pop(); });
    pavilion(21.5, -19.5, -.7, (b, lod) => { b.push(0, 1.33, 0); b.mat(M.WOOD, P.TC.dark); b.box(0, 0, 0, 3.2, .95, 1.3, { ch: .04 }); if (lod < 3) { b.mat(M.CLOTH, [.88, .74, .34]); for (let i = 0; i < 5; i++) b.box(-1.2 + i * .6, .95, .1, .34, .02, .8); b.mat(M.CERAMIC, [.20, .12, .32]); b.lathe(1.2, .95, -.4, [[.14, 0], [.2, .14], [.1, .34], [.13, .4]], 12); } b.mat(M.WOOD, [.62, .5, .42]); b.box(0, 0, -1.7, 4.2, 3.6, .5, { ch: .03 }); if (lod < 2) for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { b.mat(M.PAPER, i * 7 % 3 ? [.95, .88, .66] : [.56, .40, .78]); b.pole([-1.8 + i * .45, .5 + r * .82, -1.42], [-1.8 + i * .45, .5 + r * .82, -1.30], .15, .15, 8, 2); } b.pop(); });
    // 渾天儀與丹鼎
    put(20, -6, .4, (b, lod) => { const c = A.cl, n = lod === 0 ? 40 : 20; plinth(b, lod, 2.6, 1.0); b.mat(M.BRONZE, c.gold); if (lod === 3) { b.box(0, 1, 0, 2, 3.8, 2); return; } for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * TAU; b.pole([sin(a) * 1.6, 1, cos(a) * 1.6], [sin(a) * 1.95, 2.9, cos(a) * 1.95], .16, .10, 8, 0); } b.push(0, 3.4, 0); for (const [p, yw, r, w] of [[PI / 2, 0, 2.05, .10], [0, 0, 2.0, .09], [0, PI / 2, 2.0, .09], [.42, .4, 1.75, .07], [PI / 2 - .41, 0, 1.6, .07]]) { b.push(0, 0, 0, yw, p); hoop(b, r, w, n); b.pop(); } b.mat(M.GLOW, [.72, .52, 1], .8); b.lump(0, 0, 0, .42, .42, .42, 14, 10, 0, () => .5); b.mat(M.BRONZE, c.gold); b.pole([-.8, -1.7, 0], [.8, 1.7, 0], .05, .05, 6, 0); b.pop(); }, 'sectorb'); lamp(20, 3.4, -6, { R: 8, k: .7, h: 3, c: [.68, .48, 1], ck: 0 });
    put(-20, -6, 0, (b, lod) => { const c = A.cl, f = lod < 2; plinth(b, lod, 2.6, 1.0); b.mat(M.BRONZE, [1.15, 1.0, .74]); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; b.pole([sin(a) * 1.5, 1, cos(a) * 1.5], [sin(a) * 1.15, 2.3, cos(a) * 1.15], .2, .3, f ? 10 : 6, 0); } b.lathe(0, 2.0, 0, [[.6, 0], [1.5, .4], [1.75, 1.1], [1.5, 1.8], [1.62, 1.95], [1.3, 2.1], [1.1, 2.6], [.5, 3.0], [.34, 3.2], [.45, 3.5], [0, 3.9]], f ? 28 : 10); for (const e of [-1, 1]) b.pole([e * 1.6, 3.6, 0], [e * 2.05, 4.6, 0], .15, .12, 6, 0); if (f) { b.mat(M.BRONZE, c.gold); b.lathe(0, 3.0, 0, [[1.74, 0], [1.80, .05], [1.74, .12]], 28); b.mat(M.GLOW, [1, .55, .2], .7); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.lump(sin(a) * 1.18, 4.35, cos(a) * 1.18, .12, .10, .12, 6, 4, 0, () => .5); } } }, 'sectorb'); lamp(-20, 4.4, -6, { R: 7, k: .7, h: 1.4, ck: 0 });
    // 懸空黃符兩圈
    for (let k = 0; k < 20; k++) { const a = (k + .5) / 20 * TAU, R = k & 1 ? 12.4 : 14.6, h = k & 1 ? 6.6 : 5.2; put(sin(a) * R, cos(a) * R, a + PI, (b, lod) => { if (lod === 3) return; b.push(0, h + sin(k * 2.1) * .5, 0, 0, .12, sin(k * 1.7) * .08); b.mat(M.CLOTH, [.90, .72, .26]); b.sheet((s, t) => [(s - .5) * .8, -t * 2.1, .06 * sin(t * 5 + k)], lod < 2 ? 3 : 1, lod < 2 ? 8 : 2, .8, 2.1, () => 0); if (lod < 2) for (const e of [0, PI]) { b.push(0, -2.0, 0, e); const r = P.rng(k * .043 + .02); b.mat(M.CLOTH, [.62, .05, .04]); b.box(0, .15, .07, .06, 1.7, .01); for (let i = 0; i < 5; i++) b.box((r() - .5) * .1, .3 + i * .33, .07, .24 + r() * .3, .05, .01); b.pop(); } b.pop(); }, 'sectair'); }
    // 殿後兩面擎天符碑
    for (const s of [-1, 1]) { put(s * 25.5, -57, -s * .16, (b, lod) => { const c = A.cl; b.mat(M.ASHLAR, c.st).aux(1); b.box(0, -10, 0, 7.6, 14, 4.4, { ch: .1 }); b.mat(M.STONE, c.lt); b.box(0, 4, 0, 8.2, .5, 5, { ch: .1 }); b.mat(M.STONE, [.40, .32, .58]); b.tbox(0, 4.5, 0, 5.8, 2.0, 4.9, 1.5, 24); b.mat(M.STONE, c.lt); b.box(0, 28.4, 0, 6.4, .7, 2.6, { ch: .1 }); b.tbox(0, 29.1, 0, 5.9, 2.4, 2.4, 1.2, 1.7); if (lod === 3) return; b.mat(M.BRONZE, c.gold); b.lathe(0, 30.7, 0, [[.6, 0], [.9, .5], [.6, 1.0], [.2, 1.5], [0, 2.4]], lod < 2 ? 16 : 7); for (const e of [-1, 1]) b.box(e * 2.35, 6, 1.0, .16, 21, .1, { skip: 0 }); b.push(0, 5.6, 0); glyph(b, 4.4, 21.5, 1.03, .4 + s * .2, [.68, .46, 1]); b.pop(); }, 'sectstele'); lamp(s * 25.5, 16, -54.5, { R: .1, k: .7, h: 7, c: [.62, .42, 1], ck: 0 }); }
  };

  // =================================================================================================
  // 御靈門：獸牙拱門與骨飾、四根獸首圖騰、一對石虎、戰鼓亭、獸欄
  // =================================================================================================
  function tiger(b, lod, s) {
    const f = lod < 2, r = P.rng(.5), n = f ? 16 : 8, m = f ? 11 : 6, G = (x, y, z, a, c, d, j) => b.lump(x * s, y * s, z * s, a * s, c * s, d * s, n, m, j || 0, r), leg = (p, q, u, v) => b.pole(p.map(k => k * s), q.map(k => k * s), u * s, v * s, f ? 12 : 6, 0);
    b.mat(M.STONE, [1.10, 1.02, .86]); G(0, .95, -.35, .56, .80, .72); G(0, 1.38, .12, .50, .62, .46); G(0, 2.12, .38, .46, .42, .44); G(0, 1.96, .78, .25, .20, .22); G(0, 1.80, .72, .20, .10, .20);
    for (const e of [-1, 1]) { G(e * .46, .50, -.38, .30, .50, .52); G(e * .50, .12, .02, .20, .14, .34); leg([e * .30, 1.3, .30], [e * .30, .12, .56], .20, .15); G(e * .30, .12, .70, .19, .14, .26); G(e * .33, 2.50, .28, .14, .17, .08); G(e * .30, 2.0, .60, .20, .17, .20); }
    if (!f) return; for (let i = 0; i < 9; i++) { const t = i / 9, u = (i + 1) / 9, p = q => [.55 + .35 * sin(q * 3), .2 + q * 1.5, -.95 - .25 * sin(q * 4)]; leg(p(t), p(u), .10 - .03 * t, .10 - .03 * u); }
    b.mat(M.STONE, [.42, .36, .28]); for (const [y, w] of [[2.46, .16], [2.38, .22], [2.30, .16]]) b.box(0, y * s, .74 * s, w * s, .025 * s, .10 * s); b.box(0, 2.30 * s, .76 * s, .03 * s, .18 * s, .08 * s); b.lump(0, 2.06 * s, 1.0 * s, .08 * s, .05 * s, .05 * s, 8, 5, 0, () => .5); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { b.push(e * .50 * s, (.75 + i * .24) * s, (-.55 + i * .06) * s, 0, 0, e * .3); b.box(0, 0, 0, .12 * s, .05 * s, .5 * s); b.pop(); }
    b.mat(M.STONE, [1.25, 1.2, 1.05]); for (const e of [-1, 1]) b.tbox(e * .10 * s, 1.72 * s, .90 * s, .02 * s, .02 * s, .06 * s, .05 * s, .16 * s); b.mat(M.GLOW, [1, .70, .22], .8); for (const e of [-1, 1]) b.lump(e * .19 * s, 2.20 * s, .77 * s, .06 * s, .045 * s, .04 * s, 8, 5, 0, () => .5);
  }
  function totem(lx, lz, h, sd) {
    put(lx, lz, Math.atan2(-lx, -lz), (b, lod) => {
      const f = lod < 2, n = f ? 18 : 8, W = [[1.05, .62, .36], [.72, .46, .32], [1.25, .86, .52]]; if (lod === 3) { b.mat(0); b.box(0, -.3, 0, 1.7, h * 4, 1.7); return; }
      b.mat(M.STONE, A.cl.st); b.lathe(0, -.4, 0, [[1.5, 0], [1.5, .8], [1.25, .95], [0, .95]], f ? 12 : 8);
      for (let j = 0; j < 3; j++) { b.push(0, .5 + j * h, 0); const q = 1 - j * .07, a = (j + sd) % 3; b.mat(M.WOOD, W[a]); b.lathe(0, 0, 0, [[.72 * q, 0], [.92 * q, h * .12], [.98 * q, h * .5], [.90 * q, h * .82], [.74 * q, h]], n);
        const face = .86 * q; b.lump(0, h * .40, face, .42, .30, .42, n, 9, 0, () => .5); b.mat(M.WOOD, W[(a + 1) % 3]); b.box(0, h * .66, face * .98, 1.35, .20, .34, { ch: .05 }); for (const e of [-1, 1]) { b.push(e * .92 * q, h * .72, .1, 0, 0, -e * .5); b.tbox(0, 0, 0, .34, .5, .06, .1, .75); b.pop(); }
        b.mat(M.GLOW, [1, .68, .22], .75); for (const e of [-1, 1]) b.lump(e * .36, h * .56, face * .96, .13, .10, .10, 8, 6, 0, () => .5); b.mat(M.CERAMIC, BONE); for (const e of [-1, 1]) { b.push(e * .22, h * .10, face + .26, 0, .15, 0); b.tbox(0, 0, 0, .13, .12, .03, .03, .38); b.pop(); b.push(e * .20, h * .36, face + .30, 0, 0, PI); b.tbox(0, 0, 0, .16, .14, .03, .03, .42); b.pop(); }
        if (f) { b.mat(M.CLOTH, [.62, .12, .06]); b.lathe(0, h * .90, 0, [[.86 * q, 0], [.90 * q, .08], [.86 * q, .16]], n); } b.pop(); }
      b.push(0, .5 + 3 * h, 0); b.mat(M.CERAMIC, BONE); for (const e of [-1, 1]) { let p = [e * .35, 0, 0], w = .22; for (let i = 1; i <= 7; i++) { const t = i / 7, q = [e * (.35 + 1.25 * sin(t * 1.7)), 2.0 * t, -.25 * t], v = .22 * (1 - t) + .02; b.pole(p, q, w, v, f ? 9 : 5, 0); p = q; w = v; } } b.pop(); }, 'secttotem'); lamp(lx * .96, h * 2, lz * .96, { R: 6, k: .5, h: 2, ck: 0 }); }
  const tusk = (lx, lz, H, lean, ly) => put(lx, lz, ly || 0, (b, lod) => { const n = lod < 2 ? 14 : 6, f = lod < 2 ? 14 : 6; b.mat(M.STONE, A.cl.st); b.lathe(0, -.4, 0, [[1.1, 0], [1.1, .9], [.8, 1.1], [0, 1.1]], 8); if (lod < 3) { b.mat(M.BRONZE, A.cl.gold); b.lathe(0, .7, 0, [[.72, 0], [.76, .1], [.74, .8], [.66, .9]], f); } b.mat(M.CERAMIC, BONE); let p = [0, .5, 0], w = .62; for (let i = 1; i <= n; i++) { const t = i / n, q = [lean * (-.9 * sin(t * PI) + 3.6 * t * t * t), .5 + H * (1 - Math.pow(1 - t, 1.35)), 0], v = .62 * Math.pow(1 - t, .75) + .02; b.pole(p, q, w, v, f, 0); p = q; w = v; } }, 'secttusk');
  XX.qzSites.yuling = (x, y, z, yaw) => {
    const th = TH.yuling, g = L.qz_beast_valley.gate; common('qz_beast_valley', x, y, z, yaw, th);
    floor('qz_beast_valley', (b, lod, Y, c) => {      // 一枚大爪印，外圈獸牙
      const f = lod < 2, n = lod ? 32 : 64; courses(b, 0, 13.1, 7, Y, c.st, n); b.mat(M.STONE, [.46, .34, .22]); F.ring(b, 10.9, 11.2, Y + .008, n); F.ring(b, 12.6, 12.9, Y + .008, n);
      const T = [[0, -1.7, 3.5, 2.7, 0], [-4.5, 1.9, 1.15, 1.9, -.45], [-1.65, 4.6, 1.25, 2.1, -.14], [1.65, 4.6, 1.25, 2.1, .14], [4.5, 1.9, 1.15, 1.9, .45]]; for (const [px, pz, rx, rz, a] of T) { b.mat(M.STONE, [.30, .19, .10]); disc(b, px, pz, rx, rz, Y + .012, f ? 28 : 12, a); if (f) { b.mat(M.BRONZE, c.gold); F.line(b, oval(px, pz, rx, rz, 32, a), Y + .012, .12, .04, true); } }
      for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, w = .11, p = (d, r) => [sin(a + d) * r, Y + .012, cos(a + d) * r]; b.mat(M.STONE, [1.28, 1.20, 1.0]); b.face(p(-w, 12.55), p(w, 12.55), p(.012, 11.3), p(-.012, 11.3)); b.face(p(-.012, 11.3), p(.012, 11.3), p(w, 12.55), p(-w, 12.55)); }
    }, 13.1);
    for (const [lx, lz, sd] of [[17, -11, 0], [-17, -11, 1], [21, -3, 2], [-21, -3, 0]]) totem(lx, lz, 2.15, sd);
    for (const s of [-1, 1]) { put(s * 10.6, -21.6, s * -.12, (b, lod) => { const c = A.cl; b.mat(M.ASHLAR, c.st).aux(1); b.box(0, -.4, 0, 2.6, 1.5, 3.4, { ch: .06 }); b.mat(M.STONE, c.lt); b.box(0, 1.06, 0, 2.8, .2, 3.6, { ch: .05 }); if (lod === 3) { b.box(0, 1, 0, 1.6, 3.6, 2.4); return; } b.push(0, 1.24, -.1); tiger(b, lod, 1.55); b.pop(); }, 'secttiger'); lamp(s * 10.6, 3.6, -20.4, { R: 5, k: .4, h: 1.6, ck: 0 });
      pavilion(s * 21.5, -19.5, -s * .7); tusk(s * 6.9, -23.4, 9.5, -s); flag(s * 13, 26, 11, th.flag); }
    tusk(g[0], g[1] - 9.6, 8.5, 1, g[2] + PI); tusk(g[0], g[1] + 9.6, 8.5, -1, g[2] + PI);
    // 獸欄：兩圈原木欄，裡頭有草墊與食槽
    put(24, 8, -1.25, (b, lod) => { const f = lod < 2, W = 5.4, D = 3.6; b.mat(M.WOOD, [.95, .70, .48]); for (const [x0, z0, x1, z1] of [[-W, -D, W, -D], [-W, -D, -W, D], [W, -D, W, D], [-W, D, -1.3, D], [1.3, D, W, D]]) { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.35)); for (let i = 0; i <= n; i++) { const px = lerp(x0, x1, i / n), pz = lerp(z0, z1, i / n); f ? b.pole([px, -.3, pz], [px, 1.55, pz], .13, .10, 7, 2) : b.box(px, -.3, pz, .2, 1.85, .2); } for (const h of [.55, 1.15]) b.beam([x0, h, z0], [x1, h, z1], .12, .16); } if (lod === 3) return; b.mat(M.STRAW, [1, .9, .6]); b.lump(-3, 0, -1.2, 1.7, .4, 1.3, 12, 6, .25, P.rng(.3)); b.lump(2.6, 0, -1.6, 1.4, .34, 1.2, 12, 6, .25, P.rng(.6)); b.mat(M.PLANK, P.TC.mid); b.box(1.6, 0, 1.6, 2.4, .5, .7); b.mat(M.CERAMIC, BONE); for (const e of [-1, 1]) { b.push(e * 1.3, 1.5, D, 0, 0, e * -.3); b.tbox(0, 0, 0, .16, .16, .03, .03, .8); b.pop(); } }, 'sectpen');
  };
})();
