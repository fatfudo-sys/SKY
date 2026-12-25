// 99-rsite-2-dan-1-kit.js — 碧竹丹宗圓樓的共用零件：環形面、弦牆、常明火、五品丹爐、丹房與租價表。
//   圓樓各檔共用 XX.rsite.dan（說明見 docs/modules/realmsites.md「碧竹丹宗」）：
//     band(b, 輪廓 [[r, y], …], a0, a1, 段數, 列數) 繞中心的環形面    chord(b, r, a0, a1, 向外, fn(L)) 弦上的一段直牆（原點在左端、+z 為正面）
//     furnace(b, lod, 品) 丹爐    flame / glow 常明火與常明光    bays[16] 開間：角度、品階、用途    G[1–5] 品階表（房租也在這裡）
const XX = window.XX, R = XX && XX.rsite, K = XX && XX.qzKit; if (!R || !K || !K.parts) return;
const M = K.M, P = K.parts, TC = P.TC, { L, W, O } = R, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, lerp = (a, b, t) => a + (b - a) * t;
const [CX, CZ] = W(L.dan.u, L.dan.v), CY = L.dan.h + O.y, STEP = TAU / 16, wd = c => K.WORDS.indexOf(c);

// ---- 品階：一眼分得出的爐、門、火、門牌；房租（靈石／爐）、地火加成（%）---------------------------------------------------------
const RO = 36, G = [null,
  { n: '凡', rent: 2, fire: 0, H: 1.45, flame: [1, .62, .26], glow: [1, .52, .18], tag: [.86, .74, .55], ink: 0, vent: [1, .5, .16], say: '陶爐一口，竹簾半捲。初學的人，手燙壞了也不心疼。' },
  { n: '黃', rent: 6, fire: 2, H: 1.8, flame: [1.15, .8, .3], glow: [1, .68, .22], tag: [1.5, 1.12, .42], ink: 0, vent: [1, .7, .2], say: '生鐵鑄的爐，火穩。黃品丹在這裡煉，廢得少。' },
  { n: '玄', rent: 18, fire: 4, H: 2.25, flame: [.3, 1.2, 2], glow: [.3, 1.1, 1.7], tag: [.20, .22, .26], ink: 1, vent: [.3, 1.1, 1.7], say: '青銅三足，燒的是地脈裡引上來的青火。' },
  { n: '地', rent: 45, fire: 6, H: 2.9, flame: [1.9, .5, 1.05], glow: [1.8, .34, .62], tag: [1.15, .34, .26], ink: 1, vent: [1.8, .3, .6], say: '赤銅雙龍耳，火色帶紫。爐門開的時候，人要站遠一點。' },
  { n: '天', rent: 140, fire: 8, H: 3.7, flame: [2, 1.7, 1.15], glow: [1.7, 1.35, .8], tag: [.62, .95, .78], ink: 1, vent: [1.8, 1.4, .8], say: '丹宗只有這一口天爐。白火不見煙，爐壁上能照見人影。' }];
// 開間：角度自正南（樓門）起算。busy：弟子占用中
const KIND = [0, 2, 3, 1, 4, 2, 3, 1, 5, 1, 9, 2, 4, 1, 3, 2], BUSY = { 3: 1, 6: 1, 11: 1 };
const bays = KIND.map((g, i) => ({ i, a: i * STEP, g: g > 0 && g < 9 ? g : 0, k: !i ? 'gate' : g === 9 ? 'hall' : 'room', busy: !!BUSY[i], dw: g === 5 ? 3.2 : g === 9 ? 3.2 : 2.6 }));

// ---- 環形面 ---------------------------------------------------------------------------------------------------------------
// 輪廓由 (r, y) 折線組成，每折一面（硬邊）；rows 有值時 u = 瓦壟數，否則 u = 公尺；u0 = [起, 迄]（以開間寬計）讓大牆的紋理跨開間相接；ak(j) 每個輪廓點的遮蔽
function band(b, pr, a0, a1, n, rows, ak, v0, u0) {
  let vv = v0 || 0; for (let j = 0; j < pr.length - 1; j++) {
    const p = pr[j], q = pr[j + 1], dr = q[0] - p[0], dy = q[1] - p[1], l = hyp(dr, dy) || 1e-6, nr = dy / l, ny = -dr / l, i0 = b.nv, rm = (p[0] + q[0]) / 2, A = ak ? ak(j) : 1, B = ak ? ak(j + 1) : 1;
    b.need(n * 2 + 2, n * 6); for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), s = sin(a), c = cos(a), u = u0 ? lerp(u0[0], u0[1], i / n) * RO * STEP : rows ? i / n * rows : (a - a0) * rm; b.V(s * p[0], p[1], c * p[0], s * nr, ny, c * nr, c, 0, -s, u, vv, A); b.V(s * q[0], q[1], c * q[0], s * nr, ny, c * nr, c, 0, -s, u, vv + l, B); }
    for (let i = 0; i < n; i++) { const k = i0 + i * 2; b.Q(k, k + 2, k + 3, k + 1); } vv += l;
  }
}
// 弦牆：原點在左端，+x 沿牆、+z 正面（朝中庭；out = 朝外）
function chord(b, r, a0, a1, out, fn) { const h = (a1 - a0) / 2, m = (a0 + a1) / 2, len = 2 * r * sin(h), d = r * cos(h), y = out ? m : m + PI; b.push(sin(m) * d, 0, cos(m) * d, y); b.push(-len / 2, 0, 0, 0); fn(len); b.pop(); b.pop(); }
// 放射面上的一點：角 a、半徑 r；frame：以該點為原點，+z 朝中庭
const at = (a, r) => [sin(a) * r, cos(a) * r];
const frame = (b, a, r, fn) => { b.push(sin(a) * r, 0, cos(a) * r, a + PI); fn(); b.pop(); };

// ---- 常明火與常明光（白天也燒：燈路 7 ＋ seed 255）--------------------------------------------------------------------------
function glow(b, c, k) { b.mat(M.GLOW, c, k == null ? 1 : k); b.ck = 7; b.seed(255); return b; }
const cold = b => { b.ck = 0; };
const gilt = b => b.mat(M.CERAMIC, [.50, .37, .15]);                    // 鎏金：光滑的金面
function flame(b, lod, x, y, z, w, h, c) {
  if (lod === 3) return; glow(b, c); if (lod === 2) { b.aux(0); b.tbox(x, y, z, w, w * .8, w * .15, w * .15, h * .7); cold(b); return; }
  for (let i = 0; i < (lod ? 2 : 3); i++) { b.push(x, y, z, i * 1.05 + .3); const hh = h * (1 - i * .13), ww = w * (1 - i * .08); b.sheet((u, v) => [(u - .5) * 2 * ww * .5 * (1 - .55 * v), v * hh, (u - .5) * (u - .5) * .2], 2, lod ? 2 : 4, .5, hh, (u, v) => Math.min(1, .02 + v * .98)); b.pop(); } b.aux(0); cold(b);
}
const ring = P.floor.ring, bead = P.floor.bead;
const disc = (b, r, y, n) => { const i = b.nv; b.need(n + 2, n * 3); b.V(0, y, 0, 0, 1, 0, 1, 0, 0, 0, 0); for (let j = 0; j <= n; j++) { const a = j / n * TAU, s = sin(a), c = cos(a); b.V(s * r, y, c * r, 0, 1, 0, 1, 0, 0, s * r, c * r); } for (let j = 0; j < n; j++) b.T(i, i + 1 + j, i + 2 + j); };
// 沿折線的圓管（粗細漸變），pts = [[x, y, z, r], …]；相鄰段共用一圈，不裂縫
function tube(b, pts, seg, cap, ak) {
  const n = pts.length, i0 = b.nv; let up = [0, 0, 1], v = 0; b.need((seg + 1) * n + seg * 2, seg * n * 6);
  for (let k = 0; k < n; k++) {
    const a = pts[Math.max(k - 1, 0)], c = pts[Math.min(k + 1, n - 1)]; let d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = hyp(...d) || 1; d = d.map(q => q / l); let e = up[0] * d[0] + up[1] * d[1] + up[2] * d[2]; let s = [up[0] - d[0] * e, up[1] - d[1] * e, up[2] - d[2] * e]; l = hyp(...s); if (l < .05) { s = [1 - d[0] * d[0], -d[0] * d[1], -d[0] * d[2]]; l = hyp(...s) || 1; } s = s.map(q => q / l); up = s; const t = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]], p = pts[k]; if (k) v += hyp(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1], p[2] - pts[k - 1][2]);
    for (let i = 0; i <= seg; i++) { const g = i / seg * TAU, x = cos(g), y = sin(g), N = [s[0] * x + t[0] * y, s[1] * x + t[1] * y, s[2] * x + t[2] * y]; b.V(p[0] + N[0] * p[3], p[1] + N[1] * p[3], p[2] + N[2] * p[3], N[0], N[1], N[2], d[0], d[1], d[2], v, i / seg * TAU * p[3], ak ? ak(k) : 1); }
  }
  for (let k = 0; k < n - 1; k++) for (let i = 0; i < seg; i++) { const a = i0 + k * (seg + 1) + i; b.Q(a, a + 1, a + seg + 2, a + seg + 1); }
  if (cap) { const p = pts[n - 1], a = i0 + (n - 1) * (seg + 1); for (let i = 1; i < seg - 1; i++) b.T(a, a + i, a + i + 1); void p; }
}
const curve = (pts, m) => { const o = []; for (let i = 0; i < pts.length - 1; i++) { const p = [pts[Math.max(i - 1, 0)], pts[i], pts[i + 1], pts[Math.min(i + 2, pts.length - 1)]]; for (let j = 0; j < m; j++) { const t = j / m, q = []; for (let k = 0; k < 4; k++) q.push(.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t * t * t)); o.push(q); } } o.push(pts[pts.length - 1]); return o; };

// ---- 五品丹爐：原點在地面，+z 是爐口 --------------------------------------------------------------------------------------------
const COL = { clay: [.86, .50, .33], iron: [.62, .60, .60], bronze: [.62, .95, .80], bronze2: [.85, .92, .66], copper: [1.18, .62, .44], gold: [1.5, 1.22, .70], jade: [.20, .37, .28], jade2: [.40, .47, .41], black: [.36, .34, .36] };
const mouth = (b, lod, y, z, w, h, g) => { b.mat(M.DARK, [.5, .3, .2]); b.box(0, y, z - .05, w, h, .12, { skip: 4 }); flame(b, lod, 0, y + .02, z + .06, w * .8, h * 1.0, g.flame); };
const FUR = [null,
  (b, lod, g) => {                                              // 凡：陶爐坐在磚灶上，草繩箍腰
    b.mat(M.BRICK, [1.05, .92, .84]); b.box(0, 0, 0, 1.3, .40, 1.2, { ch: .02, a0: .7 }); if (lod < 3) mouth(b, lod, .06, .60, .46, .27, g);
    const s = lod === 0 ? 20 : lod === 1 ? 12 : 8; b.mat(M.PLASTER, COL.clay).aux(0); b.lathe(0, .40, 0, lod > 1 ? [[.34, 0], [.62, .42], [.36, .80], [.40, .86]] : [[.30, 0], [.50, .10], [.61, .26], [.63, .42], [.56, .62], [.40, .76], [.35, .80], [.40, .84], [.42, .88], [.37, .90]], s, j => .65 + j * .05); b.lathe(0, 1.27, 0, [[.36, 0], [.30, .08], [.14, .13], [.05, .15], [.08, .20], [0, .24]], s);
    if (lod) return; b.mat(M.STRAW, [.95, .82, .56]); for (const y of [.94, .985]) b.lathe(0, y, 0, [[.55, -.02], [.60, 0], [.55, .02]], 20); b.mat(M.PLASTER, [.55, .30, .20]).aux(0); for (const e of [-1, 1]) tube(b, curve([[e * .54, 1.02, 0, .045], [e * .72, 1.0, 0, .05], [e * .72, .84, 0, .05], [e * .60, .78, 0, .04]], 3), 7); b.mat(M.DARK, [.5, .4, .35]); for (let i = 0; i < 5; i++) b.box(-.3 + i * .15, .44, .565 - Math.abs(i - 2) * .03, .05, .05, .02);
  },
  (b, lod, g) => {                                              // 黃：四足生鐵爐，鉚釘、提環、煙帽
    const s = lod === 0 ? 24 : lod === 1 ? 14 : 8; b.mat(M.ASHLAR, [.62, .60, .57]).aux(1); b.box(0, 0, 0, 1.9, .22, 1.8, { ch: .03, a0: .7 }); b.mat(M.IRON, COL.iron); if (lod < 3) for (let i = 0; i < 4; i++) { const a = (i + .5) * PI / 2; if (lod < 2) tube(b, [[sin(a) * .62, .85, cos(a) * .62, .13], [sin(a) * .78, .5, cos(a) * .78, .10], [sin(a) * .74, .22, cos(a) * .74, .13]], 7, 1); else b.beam([sin(a) * .62, .8, cos(a) * .62], [sin(a) * .74, .22, cos(a) * .74], .2, .2); }
    b.lathe(0, .58, 0, lod > 1 ? [[.2, 0], [.78, .28], [.80, .62], [.52, .92]] : [[0, 0], [.40, .03], [.70, .16], [.80, .34], [.84, .36], [.84, .42], [.80, .44], [.80, .66], [.84, .68], [.84, .74], [.78, .76], [.60, .90], [.52, .93]], s, j => .6 + j * .035); b.lathe(0, 1.48, 0, [[.58, 0], [.58, .06], [.40, .20], [.16, .26], [.14, .30], [.09, .32]], s); if (lod < 3) { b.lathe(0, 1.80, 0, [[.05, 0], [.09, .04], [.09, .10], [0, .14]], 8); b.mat(M.IRON); b.lathe(0, .22, 0, [[.28, 0], [.38, .14], [.33, .14], [.25, .05], [0, .05]], s); flame(b, lod, 0, .26, 0, .60, .62, g.flame); }
    if (lod > 1) return; b.push(0, 0, .02); mouth(b, lod, .86, .80, .34, .30, g); b.mat(M.IRON, COL.iron); b.box(0, .83, .80, .46, .05, .10, { skip: 0 }); b.box(0, 1.15, .80, .46, .05, .10, { skip: 0 }); b.pop(); if (lod) return;
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, x = sin(a), z = cos(a); for (const y of [.97, 1.29]) b.pole([x * .82, y, z * .82], [x * .875, y, z * .875], .03, .012, 5, 2); } for (const e of [-1, 1]) { let pv = null; for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU, p = [e * .93, 1.04 + cos(a) * .13, sin(a) * .13]; if (pv) b.pole(pv, p, .022, .022, 5, 0); pv = p; } b.box(e * .87, 1.13, 0, .12, .09, .09, { ch: .01, skip: 0 }); }
    glow(b, g.glow, .8); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.push(sin(a) * .44, 1.62, cos(a) * .44, a, -.9); b.box(0, 0, 0, .13, .05, .02, { skip: 0 }); b.pop(); } cold(b);
  },
  (b, lod, g) => {                                              // 玄：青銅三足鼎，博山蓋，青火
    const s = lod === 0 ? 28 : lod === 1 ? 16 : 9; b.mat(M.STONE, [.40, .42, .44]); b.lathe(0, 0, 0, [[1.35, 0], [1.35, .16], [1.28, .22], [0, .22]], lod > 1 ? 8 : 24); b.mat(M.BRONZE, COL.bronze); if (lod < 3) for (let i = 0; i < 3; i++) { const a = (i + .5) * TAU / 3, S = sin(a), C = cos(a), p = [[S * .60, 1.20, C * .60, .20], [S * .84, .92, C * .84, .17], [S * .78, .55, C * .78, .10], [S * .90, .24, C * .90, .15]]; tube(b, lod ? p : curve(p, 3), lod === 2 ? 5 : 8, 1); }
    b.lathe(0, .82, 0, lod > 1 ? [[.2, 0], [.84, .32], [.80, .70], [.94, .82]] : [[0, 0], [.42, .02], [.72, .13], [.87, .34], [.88, .44], [.92, .45], [.92, .50], [.86, .51], [.83, .66], [.87, .68], [.95, .74], [.95, .82], [.82, .82]], s, j => .55 + j * .04);
    if (lod === 2) { b.lathe(0, 1.64, 0, [[.80, 0], [.60, .30], [.2, .55], [0, .62]], 8); flame(b, lod, 0, .24, 0, .8, .55, g.flame); return; } if (lod === 3) { b.lathe(0, 0, 0, [[.9, 0], [.9, 1.64], [0, 2.2]], 8); return; }
    b.mat(M.IRON); b.lathe(0, .22, 0, [[.34, 0], [.46, .16], [.40, .16], [.30, .06], [0, .06]], s); flame(b, lod, 0, .27, 0, .8, .80, g.flame); { const r = P.rng(.31); b.mat(M.BRONZE, COL.bronze); b.lathe(0, 1.64, 0, [[.80, 0], [.72, .12], [.46, .26], [.2, .36], [0, .38]], s, .5); for (let i = 0; i < (lod ? 9 : 22); i++) { const a = i * 2.4, q = .68 * Math.sqrt(1 - i / 23), h = .16 + .22 * (i / 22) + r() * .06; b.lump(sin(a) * q, 1.70 + i / 22 * .28, cos(a) * q, .13, h, .11, lod ? 5 : 7, 4, .16, r); } }
    if (lod === 0) { glow(b, g.glow, .9); for (let i = 0; i < 9; i++) { const a = i * 2.4 + 1.1, q = .62 - i * .04; b.lump(sin(a) * q, 1.78 + i * .02, cos(a) * q, .05, .05, .05, 5, 3, 0, P.rng(.5)); } cold(b); b.mat(M.BRONZE, COL.bronze2); }
    for (const e of [-1, 1]) { let pv = null; for (let i = 0; i <= (lod ? 5 : 10); i++) { const a = -PI * .12 + i / (lod ? 5 : 10) * PI * 1.24, p = [e * .90, 1.66 + sin(a) * .26, -cos(a) * .19]; if (pv) b.beam(pv, p, .09, .07); pv = p; } }
    if (lod) return; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; b.push(sin(a) * .88, 1.10, cos(a) * .88, a); for (const e of [-1, 1]) { b.lump(e * .13, .08, 0, .055, .035, .03, 8, 5, 0, P.rng(.2)); let pv = null; for (let k = 0; k <= 7; k++) { const t = k / 7, g2 = t * 4.4, p = [e * (.20 + cos(g2) * .10 * (1 - t * .5)), .02 + sin(g2) * .11 * (1 - t * .4), .01]; if (pv) b.pole(pv, p, .016, .016, 4, 0); pv = p; } } b.tbox(0, -.12, 0, .10, .05, .05, .05, .24); b.pop(); } b.mat(M.BRONZE, COL.bronze); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; b.push(sin(a) * .83, 1.36, cos(a) * .83, a); b.box(0, 0, 0, .09, .10, .03, { skip: 0 }); b.pop(); }
  },
  (b, lod, g) => {                                              // 地：赤銅葫蘆爐，雙龍耳，四面火窗
    const s = lod === 0 ? 30 : lod === 1 ? 18 : 9; b.mat(M.ASHLAR, COL.black).aux(1); b.lathe(0, 0, 0, [[1.75, 0], [1.75, .26], [1.60, .34], [1.18, .34], [1.14, .16], [0, .16]], lod > 1 ? 8 : 8); if (lod < 3) { b.mat(M.POND, g.flame).aux(24); band(b, [[.35, .26], [1.16, .27]], 0, TAU, lod === 0 ? 24 : 10); }
    b.mat(M.BRONZE, COL.copper); if (lod === 3) { b.lathe(0, 0, 0, [[1.15, .2], [1.15, 1.7], [.8, 2.4], [0, 2.9]], 8); return; } for (let i = 0; i < 4; i++) { const a = (i + .5) * PI / 2, S = sin(a), C = cos(a), p = [[S * .72, 1.0, C * .72, .19], [S * .98, .74, C * .98, .17], [S * .94, .44, C * .94, .12], [S * 1.08, .16, C * 1.08, .17]]; tube(b, lod ? p : curve(p, 3), lod === 2 ? 5 : 8, 1); }
    b.lathe(0, .66, 0, lod > 1 ? [[.3, 0], [1.05, .40], [1.0, .86], [.58, 1.18], [.78, 1.5], [.4, 1.86], [.55, 1.92]] : [[0, 0], [.52, .02], [.86, .15], [1.06, .40], [1.10, .42], [1.10, .48], [1.06, .50], [1.03, .78], [.88, 1.0], [.62, 1.14], [.58, 1.18], [.66, 1.20], [.66, 1.26], [.60, 1.28], [.74, 1.42], [.78, 1.56], [.68, 1.74], [.48, 1.84], [.44, 1.88], [.56, 1.92], [.56, 1.98], [.46, 1.99]], s, j => .6 + j * .02);
    b.lathe(0, 2.64, 0, [[.50, 0], [.40, .10], [.16, .16], [.10, .20]], s); b.push(0, 2.80, 0); glow(b, g.flame, .9); b.lathe(0, 0, 0, [[.10, 0], [.13, .06], [.05, .16], [0, .20]], 8); cold(b); b.pop();
    for (const e of [-1, 1]) { b.mat(M.BRONZE, COL.gold); const p = [[e * .92, 1.0, 0, .11], [e * 1.30, 1.02, 0, .13], [e * 1.50, 1.42, 0, .11], [e * 1.24, 1.78, 0, .10], [e * 1.28, 2.12, 0, .11], [e * 1.52, 2.22, 0, .09]]; tube(b, lod ? p : curve(p, 4), lod === 2 ? 5 : 9, 1); if (lod < 2) { b.push(e * 1.60, 2.22, 0, e * PI / 2, .1); b.tbox(0, -.07, .06, .16, .30, .10, .24, .15, { skip: 0 }); b.box(0, -.10, .12, .12, .03, .20, { skip: 0 }); if (!lod) { for (const q of [-1, 1]) { b.pole([q * .05, .07, -.05], [q * .13, .26, -.24], .025, .006, 5, 2); glow(b, g.glow); b.lump(q * .075, .05, .06, .022, .022, .022, 6, 4, 0, P.rng(.2)); cold(b); b.mat(M.BRONZE, COL.gold); } for (let i = 0; i < 5; i++) b.tbox(0, .02, -.12 - i * .09, .03, .06, .008, .02, .12 - i * .012); } b.pop(); } }
    for (let i = 0; i < 4; i++) { const a = i * PI / 2; b.push(sin(a) * 1.0, 1.26, cos(a) * 1.0, a, -.10); glow(b, g.glow, .95); b.box(0, 0, .0, .34, .28, .06, { skip: 4 }); cold(b); b.mat(M.BRONZE, COL.gold); if (!lod) { for (let k = -1; k < 2; k++) b.box(k * .10, -.01, .04, .03, .30, .03, { skip: 0 }); b.box(0, .27, .03, .42, .05, .07, { skip: 0, ch: .01 }); b.box(0, -.04, .03, .42, .05, .07, { skip: 0, ch: .01 }); } b.pop(); }
    if (!lod) { b.mat(M.BRONZE, COL.gold); for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU; b.push(sin(a) * .74, 2.10, cos(a) * .74, a); b.lump(0, 0, 0, .06, .09, .04, 6, 4, 0, P.rng(.3)); b.pop(); } }
  },
  (b, lod, g) => {                                              // 天：白玉蓮座上的鎏金閣式爐，三層，白金火
    const s = lod === 0 ? 32 : lod === 1 ? 18 : 10, oct = lod > 1 ? 8 : 16; b.mat(M.CERAMIC, COL.jade2); b.lathe(0, 0, 0, [[2.05, 0], [2.05, .22], [1.92, .28], [1.75, .28], [1.75, .48], [1.6, .54], [0, .54]], 8); if (lod === 3) { b.lathe(0, 0, 0, [[1.3, .5], [1.3, 2.0], [.8, 3.0], [0, 3.7]], 8); return; }
    if (lod < 2) for (const [n, r, y, k] of [[12, 1.42, .54, 1], [12, 1.16, .60, .8]]) for (let i = 0; i < n; i++) { const a = (i + (k < 1 ? .5 : 0)) / n * TAU; b.push(sin(a) * r, y, cos(a) * r, a, .55); b.mat(M.CERAMIC, k < 1 ? COL.jade2 : COL.jade); b.lump(0, .12 * k, 0, .22 * k, .26 * k, .07, lod ? 6 : 10, lod ? 4 : 6, 0, P.rng(.4)); b.pop(); }
    const gold = () => gilt(b); gold(); b.lathe(0, .74, 0, lod > 1 ? [[.5, 0], [1.06, .34], [1.02, .82], [1.16, .96]] : [[.42, 0], [.60, .04], [.88, .16], [1.06, .38], [1.10, .40], [1.10, .46], [1.05, .48], [1.02, .74], [1.06, .78], [1.18, .86], [1.18, .96], [.98, .98]], s, j => .7 + j * .025);
    flame(b, lod, 0, .56, 0, .95, .36, g.flame); b.mat(M.CERAMIC, COL.jade); b.lathe(0, 1.72, 0, [[.84, 0], [.80, .62]], 8); if (lod < 2) for (let i = 0; i < 8; i++) { const a = (i + .5) * PI / 4; b.push(sin(a) * .765, 1.78, cos(a) * .765, a); glow(b, g.glow, .95); b.box(0, 0, .0, .30, .44, .04, { skip: 4 }); cold(b); gold(); if (!lod) { b.box(0, .2, .03, .30, .03, .03, { skip: 0 }); b.box(0, 0, .03, .03, .44, .03, { skip: 0 }); } b.pop(); b.pole([sin(a + PI / 8) * .92, 1.70, cos(a + PI / 8) * .92], [sin(a + PI / 8) * .90, 2.36, cos(a + PI / 8) * .90], .045, .04, 6, 0); } gold();
    b.lathe(0, 2.34, 0, [[1.30, 0], [1.28, .06], [.98, .16], [.72, .34], [.60, .38]], 8); if (!lod) for (let i = 0; i < 8; i++) { const a = i * PI / 4, S = sin(a), C = cos(a); tube(b, [[S * .66, 2.72, C * .66, .035], [S * 1.0, 2.52, C * 1.0, .04], [S * 1.30, 2.40, C * 1.30, .04], [S * 1.46, 2.52, C * 1.46, .015]], 6, 1); b.mat(M.CERAMIC, COL.jade); b.lathe(S * 1.32, 2.12, C * 1.32, [[.02, .2], [.05, .14], [.06, .02], [0, 0]], 7); gold(); }
    b.lathe(0, 2.72, 0, [[.52, 0], [.52, .30], [.78, .32], [.60, .42], [.30, .58], [.20, .60]], lod > 1 ? 8 : 16); b.lathe(0, 3.32, 0, [[.16, 0], [.09, .06], [.17, .16], [.15, .24], [.05, .30], [0, .30]], lod ? 8 : 14); b.push(0, 3.60, 0); glow(b, g.flame, .9); b.lathe(0, 0, 0, [[0, 0], [.10, .06], [.07, .16], [0, .26]], 8); cold(b); b.pop();
    if (lod) return; for (let i = 0; i < 4; i++) { const a = (i + .5) * PI / 2; b.push(sin(a) * 1.72, .28, cos(a) * 1.72, a); b.mat(M.CERAMIC, COL.jade2); b.lathe(0, 0, 0, [[.13, 0], [.13, .1], [.09, .14], [.09, .62], [.13, .68], [.05, .74], [0, .84]], 10); b.pop(); }
    gold(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; b.push(sin(a) * 1.07, 1.30, cos(a) * 1.07, a); b.lump(0, 0, 0, .055, .08, .03, 7, 4, 0, P.rng(.3)); b.pop(); }
  }];
const furnace = (b, lod, g) => FUR[g](b, lod, G[g]);

const add = o => K.add(Object.assign({}, o, { x: CX + (o.x || 0), z: CZ + (o.z || 0), fn(b, lod) { b.push(CX, CY, CZ, 0); o.fn(b, lod); b.pop(); } }));          // 以圓樓中心、中庭地面為原點
const lamp = o => R.lamp(Object.assign({}, o, { x: CX + o.x, y: CY + o.y, z: CZ + o.z }));
R.dan = { G, bays, CX, CY, CZ, STEP, wd, band, chord, frame, at, glow, cold, gilt, flame, disc, ring, bead, tube, curve, furnace, COL, add, lamp,
  world: (a, r) => [CX + sin(a) * r, CZ + cos(a) * r], bayOf: (x, z) => { const a = Math.atan2(x - CX, z - CZ); return bays[(Math.round(a / STEP) + 16) % 16]; } };
