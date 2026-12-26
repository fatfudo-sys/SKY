// 99-rsite-2-dan-2-house.js — 碧竹丹宗圓樓：夯土外牆、環形瓦頂、三層木迴廊、樓門、十四間丹房與主事堂。
//   每個開間拆成四件（外牆與外坡、內坡與煙道、迴廊、房內），各自選細節、各自裁剪；角度與品階見 99-rsite-2-dan-1-kit.js。
const XX = window.XX, R = XX && XX.rsite, D = R && R.dan, K = XX && XX.qzKit; if (!D) return;
const M = K.M, P = K.parts, TC = P.TC, { G, bays, CX, CY, CZ, STEP, wd, band, chord, frame, at, glow, cold, flame, tube, curve, furnace, COL, add, lamp } = D;
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, lerp = (a, b, t) => a + (b - a) * t, HB = STEP / 2, F1 = .32, F2 = 4.92, F3 = 8.22, C1 = 4.62, C2 = 7.92;
const RI = 23.2, RC = 23.55, RW = 26, RB = 34.5, RO = 36, RD = 30.5, EI = 22.7, EO = 38.6, YR = 14.8, GO = Math.asin(2.35 / RO), GI = Math.asin(2.35 / RI);
const roofO = t => YR - 3.95 * (1.25 * t - .25 * t * t), roofI = t => YR - 3.65 * (1.25 * t - .25 * t * t), yO = r => roofO((r - RD) / (EO - RD)), yI = r => roofI((RD - r) / (RD - EI));
const TRI = k => { k = ((k % 8) + 8) % 8; return k > 4 ? 8 - k : k; }, CLAY = [1.32, 1.20, 1.04], TILE = [.60, .66, .66], WD = TC.mid, POST = [.72, .60, .50], LIME = [.98, .92, .82], hash = P.hash, rng = P.rng;
const half = b => (b.k === 'gate' ? GI : Math.asin((b.dw / 2 + .55) / RW));

// ---- 屋面：從簷口往脊鋪 -----------------------------------------------------------------------------------------------------
function slope(b, lod, a0, a1, r0, y, rows, sd) {
  const n = lod < 2 ? 8 : 3, m = lod < 2 ? 4 : 2, pr = []; for (let j = 0; j <= m; j++) { const r = lerp(r0, RD, j / m); pr.push([r, y(r)]); }
  b.mat(M.ROOF, TILE); b.seed(sd); band(b, pr, a0, a1, n, rows); if (lod === 3) return;
  const out = r0 > RD, s = out ? 1 : -1, wr = out ? RO - .1 : RW - .2, th = .13; b.mat(M.WOOD, TC.dark); band(b, [[r0, y(r0) - th], [r0, y(r0)]], a0, a1, n, 0, () => .8); b.mat(M.PLANK, [.72, .62, .52]); band(b, [[r0, y(r0) - th], [wr, y(wr) - .22]], a0, a1, n, 0, j => (j ? .42 : .75)); if (lod) return;
  const nr = rows; for (let i = 0; i < nr; i++) {                    // 簷口的筒瓦、瓦當、椽
    const a = lerp(a0, a1, (i + .5) / nr), p = (r, h) => { const [x, z] = at(a, r); return [x, y(r) + h, z]; }; b.mat(M.RIB, TILE); b.seed(sd); b.pole(p(r0 + s * .02, .02), p(r0 - s * .9, .02), .075, .075, 6, 1, 1); b.pole(p(r0 - s * .9, .02), p(r0 - s * 1.9, -.02), .075, .06, 6, 0, 1);
    if (i % 2 === 0) { b.mat(M.WOOD, TC.dark); b.pole(p(wr, -.32), p(r0 - s * .05, -th - .05), .05, .045, 5, 2, .6); }
  }
}
// 脊
const ridge = (b, lod, a0, a1) => { const n = lod < 2 ? 8 : 3; b.mat(M.RIB, [.52, .56, .56]); b.seed(44); band(b, [[RD - .24, YR - .1], [RD - .22, YR + .34], [RD - .10, YR + .52], [RD + .10, YR + .52], [RD + .22, YR + .34], [RD + .24, YR - .1]], a0, a1, n, 0, j => (j === 0 || j === 5 ? .6 : 1)); };

// ---- 1. 外牆、外坡、樓門 --------------------------------------------------------------------------------------------------------
function shell(b, lod, B) {
  const T0 = TRI(B.i), T1 = TRI(B.i + 1), uw = (p, q) => [lerp(T0, T1, (p - B.a) / STEP + .5), lerp(T0, T1, (q - B.a) / STEP + .5)];
  const a0 = B.a - HB, a1 = B.a + HB, n = lod < 2 ? 8 : 3, gate = B.k === 'gate', two = gate ? [[a0, B.a - GO], [B.a + GO, a1]] : [[a0, a1]];
  for (const [p, q] of two) { const m = gate ? Math.ceil(n / 2) : n; b.mat(M.COBBLE, [.92, .84, .76]); b.seed(20); band(b, [[RO + .62, -1.3], [RO + .42, 1.55]], p, q, m, 0, j => (j ? 1 : .6)); b.mat(M.STONE, [.8, .74, .68]); band(b, [[RO + .44, 1.55], [RO + .44, 1.68], [RO + .1, 1.72]], p, q, m); b.mat(M.EARTH, CLAY).aux(200); b.seed(36); band(b, [[RO + .16, 1.7], [RO + .06, 4.95]], p, q, m, 0, j => (j ? 1 : .8), 1.7, uw(p, q)); }
  b.mat(M.EARTH, CLAY).aux(200); b.seed(36); band(b, [[RO + .06, 4.95], [RO - .14, 12.35]], a0, a1, n, 0, j => (j ? .55 : 1), 4.95, uw(a0, a1));
  if (lod === 3) { slope(b, 3, a0, a1, EO, yO, 50, 9); if (gate) gateFront(b, 3); return; }
  slope(b, lod, a0, a1, EO, yO, 50, 9); ridge(b, lod, a0, a1);
  // 高窗：越高越大
  for (const [y, w, h, off] of [[5.95, .62, 1.0, .5], [9.0, .86, 1.28, .5]]) for (const s of [-1, 1]) { if (gate && y < 8) continue; const lit = .35 + .6 * hash(B.i * 3 + s, y); b.push(0, 0, 0, B.a + s * HB * off); const z = RO + .02 + (y < 7 ? .02 : -.05); if (lod < 3) { b.mat(M.PLASTER, [1.0, .95, .86]).aux(0); b.box(0, y - .26, z - .02, w + .62, h + .56, .05, { skip: 16 }); } P.lattice(b, lod, -w / 2, y, z + .02, w, h, 0, TC.dark, lit, null); if (lod < 2) { b.mat(M.WOOD, TC.dark); b.box(0, y + h, z + .06, w + .34, .13, .22, { ch: .015, skip: 16 }); b.box(0, y - .12, z + .06, w + .26, .12, .24, { ch: .015, skip: 16 }); for (const e of [-1, 1]) b.box(e * (w / 2 + .05), y, z + .05, .10, h, .16, { skip: 28 }); } b.pop(); }
  // 每間房通到牆外的火口：青銅格柵，後面是該房的火色
  if (B.g) { const g = G[B.g]; b.push(0, 0, 0, B.a); glow(b, g.vent, .55); b.box(0, 2.35, RO + .12, 1.1, .42, .06, { skip: 4 }); cold(b); b.mat(M.BRONZE, COL.bronze); b.box(0, 2.28, RO + .14, 1.36, .08, .14, { skip: 16 }); b.box(0, 2.76, RO + .14, 1.36, .08, .14, { skip: 16 }); if (lod < 2) for (let i = 0; i <= 6; i++) b.box(-.62 + i * .2067, 2.34, RO + .15, .07, .44, .1, { skip: 28 }); b.pop(); }
  if (lod < 2) { b.push(0, 0, 0, B.a + HB * .98); b.mat(M.CERAMIC, [.5, .46, .4]); b.box(0, -.1, RO + 1.5, .3, .14, 1.7, { ch: .02 }); b.pop(); }      // 散水
  if (gate) gateFront(b, lod);
}
function gateFront(b, lod) {
  const far = lod >= 2, z0 = RO + .1; b.mat(M.ASHLAR, [.95, .88, .80]).aux(2); for (const s of [-1, 1]) b.box(s * 2.86, -.4, z0 - .3, .95, 5.0, 1.75, { ch: .04, v0: -.4 }); b.box(0, 4.42, z0 - .3, 6.67, .95, 1.75, { ch: .05, skip: 0 });
  // 門洞側牆（一直通到迴廊）
  for (const s of [-1, 1]) { b.mat(M.EARTH, CLAY).aux(200); b.box(s * 2.55, 0, (RW + RO - 1) / 2, .45, C1, RO - 1 - RW, { a1: .55, skip: 12 }); if (!far) { b.mat(M.BRICK, [1, .92, .86]); b.box(s * 2.31, 0, (RW + RO - 1.2) / 2, .06, 1.0, RO - 1.2 - RW, { skip: 4 }); b.mat(M.WOOD, POST); for (let i = 0; i < 4; i++) b.box(s * 2.27, 0, lerp(RW + .15, RO - 1.4, i / 3), .16, C1, .2, { ch: .015, a0: .7, a1: .5 }); } }
  if (lod === 3) { b.box(0, 4.42, (RW + RO) / 2, 4.7, .2, RO - RW, { skip: 0 }); b.box(0, 7.1, RO + .9, 7.6, .25, 1.7, { skip: 0 }); for (const s of [-1, 1]) { b.box(s * 2.18, 0, 33.9, .12, 4.2, 2.1); b.box(s * 3.95, 0, 37.5, .7, 1.5, .9); } return; }
  for (const s of [-1, 1]) {                                          // 兩扇大門向內開，貼著側牆
    b.push(s * 2.20, 0, 33.9, 0); b.mat(M.PLANK, [.62, .48, .40]); b.box(0, .06, 0, .10, 4.2, 2.1, { skip: 0, ch: .01 }); if (!far) { b.mat(M.IRON); for (const y of [.5, 1.6, 2.7, 3.8]) b.box(-s * .06, y, 0, .02, .16, 2.05, { skip: 0 }); if (!lod) { for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) b.pole([-s * .05, .35 + j * .45, -.85 + i * .34], [-s * .09, .35 + j * .45, -.85 + i * .34], .045, .016, 6, 2); b.mat(M.BRONZE, COL.bronze2); b.lathe(-s * .1, 1.55, -.75, [[.1, -.1], [.13, 0], [.1, .1]], 8); } } b.pop();
    if (!far) P.bench(b, lod, s * 1.95, 0, 29.6, 3.2, PI / 2, TC.dark);
    // 抱鼓石、門燈
    b.push(s * 3.95, 0, 37.5, 0); b.mat(M.STONE, [.86, .80, .74]); b.box(0, -.2, 0, .66, .58, 1.0, { ch: .05 }); b.pole([-.2, .92, 0], [.2, .92, 0], .52, .52, far ? 8 : 20, 3); if (!far) for (const e of [-1, 1]) { b.lathe(0, 0, 0, [[0, 0]], 3); b.pole([e * .2, .92, 0], [e * .25, .92, 0], .34, .28, 14, 3); } b.pop();
    P.lantern(b, lod, s * 1.7, 3.55, 37.35, .34, [1, .56, .24], { cord: .5 });
  }
  if (!lod) { b.mat(M.STONE, [1.05, .98, .88]); for (const s of [-1, 1]) { b.box(s * 2.86, .5, z0 + .58, .62, 3.4, .04, { ch: .02, skip: 20 }); } b.box(0, 4.56, z0 + .58, 5.2, .62, .05, { ch: .02, skip: 16 }); b.mat(M.STONE, [.8, .74, .68]); for (let i = 0; i < 9; i++) { b.push(-2.1 + i * .525, 4.87, z0 + .62, 0, 0, PI / 4); b.box(0, -.13, 0, .26, .26, .04, { skip: 16, ch: .02 }); b.pop(); } }
  b.push(0, 0, RO + .22, 0, -.06); P.textBoard(b, Math.min(lod, 1), 0, 5.62, .42, 4.5, 1.2, wd('碧竹丹宗'), [.20, .34, .27], 1, { fc: [1.1, .8, .36] }); b.pop();
  b.push(0, 0, RO + .55, 0); P.roof(b, lod, { kind: 'gable', hw: 3.4, hd: .55, ov: .75, ovx: .5, cy: 7.05, rh: .95, rich: 0, wood: TC.dark, tint: TILE, sd: 23, gable: { m: M.PLANK, c: TC.dark } }); if (!far) { b.mat(M.WOOD, POST); for (const s of [-1, 1]) for (const x of [2.6, 3.3]) b.beam([s * x, 6.2, -.35], [s * x, 7.0, .55], .16, .16, { ch: .015 }); } b.pop();
}

// ---- 2. 內坡、火牆、煙道 --------------------------------------------------------------------------------------------------------
const FIRE = { 1: 1, 5: 1, 10: 1, 14: 1 }, RF = 28.7;
function inner(b, lod, B) {
  const a0 = B.a - HB, a1 = B.a + HB; slope(b, lod, a0, a1, EI, yI, 30, 13);
  if (FIRE[B.i]) { const q = r => { const [x, z] = at(a1, r); return [x, (r > RD ? yO(r) : yI(r)) + .28, z]; }, rs = [EO - .5, 34.4, RD, 26.6, EI + .4]; for (let i = 0; i < 4; i++) { b.mat(M.EARTH, CLAY).aux(200); b.beam(q(rs[i]), q(rs[i + 1]), .42, .72); if (lod < 3) { b.mat(M.RIB, [.52, .56, .56]); const A = q(rs[i]), C = q(rs[i + 1]); A[1] += .42; C[1] += .42; b.beam(A, C, .62, .16); } } }
  if (!B.g) return; const g = G[B.g], h = [0, 1.3, 1.7, 2.3, 2.9, 3.6][B.g], y = yI(RF) - .4, c = B.g === 1 ? null : [null, null, COL.iron, COL.bronze, COL.copper, COL.gold][B.g], s = lod === 0 ? 14 : lod === 1 ? 9 : 6, [x, z] = at(B.a, RF), rr = .20 + B.g * .035;
  if (lod === 3) { b.box(x, y, z, rr * 2, h + .4, rr * 2); return; } if (c) b.mat(M.BRONZE, c); else b.mat(M.PLASTER, COL.clay).aux(0); b.push(x, y, z, B.a);
  b.lathe(0, 0, 0, B.g === 4 || B.g === 5 ? [[rr * 1.3, 0], [rr * 1.3, .5], [rr, .6], [rr, h * .45], [rr * 1.7, h * .58], [rr * 1.7, h * .66], [rr * .9, h * .8], [rr, h]] : [[rr * 1.25, 0], [rr * 1.25, .45], [rr, .52], [rr, h]], s); glow(b, g.glow, .9); b.lathe(0, h, 0, [[rr * .8, 0], [rr * .8, .16]], s); cold(b); if (c) b.mat(M.BRONZE, c); else b.mat(M.PLASTER, COL.clay).aux(0); b.lathe(0, h + .16, 0, [[rr * .9, 0], [rr * 1.9, .02], [rr * 1.8, .08], [rr * .7, .30], [.05, .42], [.08, .5], [0, .58]], s); b.mat(M.IRON); b.lathe(0, .56, 0, [[rr * 1.12, 0], [rr * 1.12, .07]], s); b.pop();
}

// ---- 3. 迴廊三層 ---------------------------------------------------------------------------------------------------------------
function gallery(b, lod, B) {
  const a0 = B.a - HB, a1 = B.a + HB, n = lod < 2 ? 8 : 3, d = half(B), gate = B.k === 'gate', secs = [[a0, B.a - d], [B.a - d, B.a + d], [B.a + d, a1]], parts = gate ? [secs[0], secs[2]] : [[a0, a1]];
  for (const [p, q] of parts) { const m = gate ? 3 : n; b.mat(M.ASHLAR, [.86, .80, .74]).aux(1); band(b, [[RI, -.4], [RI, F1 - .1]], p, q, m, 0, j => (j ? 1 : .7)); b.mat(M.STONE, [.92, .86, .80]); band(b, [[RI - .04, F1 - .1], [RI - .04, F1], [RI + .42, F1]], p, q, m); b.mat(M.FLAG, [.92, .87, .80]).aux(0); b.seed(12); band(b, [[RI + .42, F1], [RW, F1]], p, q, m, 0, j => (j ? .7 : 1)); if (!gate) { b.mat(M.FLAG, B.g >= 4 ? [.62, .58, .56] : [.90, .80, .70]).aux(0); b.seed(17); band(b, [[RW, F1], [RB, F1]], p, q, m, 0, () => .75); } }
  if (gate && lod !== 2) for (const s of [-1, 1]) { b.push(0, 0, 0, B.a); b.mat(M.STONE, [.92, .86, .80]); b.box(s * 2.45, -.2, (RI + RW) / 2, .2, F1 + .2, RW - RI); b.pop(); }
  // 樓板
  const fl = (y0, y1, r1) => { b.mat(M.PLANK, [.78, .66, .55]); band(b, [[r1, y0], [RI, y0]], a0, a1, n, 0, () => .45); b.mat(M.WOOD, POST); band(b, [[RI, y0], [RI, y1]], a0, a1, n); b.mat(M.PLANK, [.95, .84, .72]); band(b, [[RI, y1], [RW, y1]], a0, a1, n, 0, j => (j ? .65 : 1)); };
  fl(C1, F2, RB); fl(C2, F3, RW);
  // 柱：從廊沿到簷下
  for (const a of [a0, B.a - d, B.a + d]) { const [x, z] = at(a, RC); if (lod >= 2) { b.mat(M.WOOD, POST); b.push(x, 0, z, a); b.box(0, F1, 0, .28, yI(RC) - F1 - .2, .28, { skip: 12 }); b.pop(); } else { P.column(b, lod, x, F1, z, C1 - F1, .16, POST); P.column(b, lod, x, F2, z, C2 - F2, .135, POST, { stone: false }); P.column(b, lod, x, F3, z, yI(RC) - F3 - .2, .125, POST, { stone: false }); } }
  if (lod < 2) for (let i = 0; i < (lod ? 5 : 10); i++) { const a = lerp(a0, a1, (i + .5) / (lod ? 5 : 10)); for (const y of [C1, C2]) { const [x, z] = at(a, RI + .02), [X, Z] = at(a, RW); b.mat(M.WOOD, TC.mid); b.beam([x, y - .08, z], [X, y - .08, Z], .11, .16, { ao: .55 }); } }
  // 牆與門窗、欄杆
  secs.forEach(([p, q], k) => {
    const mid = k === 1, r = rng(hash(B.i * 7 + k, 3)), lit = v => .25 + .7 * r() * v;
    if (!mid || gate) { if (!gate || !mid) chord(b, RW, p, q, false, len => P.wall(b, lod, len, F1, C1 - F1, { m: M.PLASTER, w: LIME, skirt: 'brick', wood: WD, sd: B.i * 5 + k, win: len > 1.8 ? [{ x: len / 2, w: Math.min(len * .6, 1.9), h: 1.65, y: 1.15, pat: B.g > 3 ? 2 : 1, lit: .8 }] : [] })); }
    else chord(b, RW, p, q, false, len => doorway(b, lod, len, B));
    for (const [y0, h] of [[F2, C2 - F2], [F3, yI(RW) - F3 - .1]]) { chord(b, RW, p, q, false, len => P.wall(b, lod, len, y0, h, { m: M.PLANK, w: [.88, .76, .64], wood: POST, noMid: 1, sd: B.i * 3 + k + (y0 | 0), win: mid ? [] : [{ x: len / 2, w: .92, h: 1.15, y: .95, pat: (B.i + k) % 2, lit: lit(1) }], door: mid && len > 1.5 ? { x: len / 2, w: 1.15, h: 2.05, c: [.70, .56, .46] } : null })); chord(b, RC, p, q, false, len => { b.push(.14, 0, 0, 0); P.rail(b, lod, len - .28, y0, .92, POST); b.pop(); }); }
  });
  if (lod === 3) return; dress(b, lod, B, secs);
}
// 門：竹簾、木板、黑漆銅釘、朱漆金字、玉框雕門
function doorway(b, lod, len, B) {
  const w = B.dw, H = B.g === 5 || B.k === 'hall' ? 3.35 : 2.95, x0 = len / 2, e = (len - w) / 2, top = C1 - F1, g = B.g, gd = G[g] || G[4], lacq = g === 3 || g === 4 || !g, wc = [POST, [.80, .64, .44], POST, TC.black, TC.red, [1, 1, 1]][g] || TC.red, mt = g === 5 ? M.CERAMIC : lacq ? M.LACQ : g === 1 ? M.BAMBOO : M.WOOD, fc = g === 5 ? COL.jade2 : wc;
  b.mat(lod < 3 && g === 5 ? M.CERAMIC : g === 1 ? M.PLASTER : M.PLANK, g === 5 ? COL.jade2 : g === 1 ? LIME : g === 3 ? [.32, .30, .32] : [.72, .52, .42]).aux(0); for (const s of [0, 1]) b.box(s ? len - e / 2 : e / 2, F1, -.02, e, top, .12, { a1: .7 });
  if (lod === 3) { b.box(x0, F1 + H, -.02, w, top - H, .12, { skip: 0 }); if (g !== 1) for (const s of [-1, 1]) { b.push(x0 + s * w / 2, F1, -.08, s * 1.22); b.box(-s * w / 4, 0, 0, w / 2, H - .1, .07); b.pop(); } return; }
  if (lod < 2) { b.mat(M.WOOD, WD); b.box(x0, F1 + H + .1, -.03, w, .10, .12, { skip: 0 }); } P.lattice(b, lod, x0 - w / 2, F1 + H + .16, 0, w, top - H - .24, g > 2 ? 2 : 1, TC.dark, .85); b.mat(mt, fc); for (const s of [-1, 1]) if (g === 1 && lod < 2) b.pole([x0 + s * w / 2, F1, .1], [x0 + s * w / 2, F1 + H + .15, .1], .085, .08, 8, 2); else b.box(x0 + s * (w / 2 + .06), F1, .06, .2, H + .16, .24, { ch: .02, a0: .7 }); b.box(x0, F1 + H, .06, w + .5, .2, .26, { ch: .02, skip: 0 });
  if (g === 1) { b.mat(M.MATTING, [1.15, 1.0, .72]); b.sheet((s, t) => [x0 - w / 2 + s * w, F1 + H - t * .85, .10 + .02 * sin(s * 5)], lod ? 2 : 6, 2, w, .85); b.pole([x0 - w / 2, F1 + H - .93, .13], [x0 + w / 2, F1 + H - .93, .13], .11, .11, lod ? 6 : 12, 3); if (!lod) { b.mat(M.CLOTH, [.62, .26, .18]).aux(0); for (const s of [-1, 1]) b.box(x0 + s * w * .32, F1 + H - 1.05, .13, .05, 1.05, .25, { skip: 0 }); } }
  else for (const s of [-1, 1]) {                                    // 門扇向房內開
    b.push(x0 + s * w / 2, F1, -.08, s * 1.22); const hw = w / 2, X = -s * hw / 2; if (g === 5 || !g) { b.push(X - hw / 2, 0, 0, 0); P.leaf(b, lod, 0, .02, -.03, hw, H - .12, 2, g ? [1.6, 1.25, .62] : TC.red, .8, { m: M.LACQ }); b.pop(); b.mat(g ? M.CERAMIC : M.LACQ, g ? COL.jade2 : TC.red); b.box(X, .02, -.05, hw, H - .12, .05, { skip: 0 }); }
    else { b.mat(lacq ? M.LACQ : M.PLANK, wc); b.box(X, .02, 0, hw, H - .12, .07, { skip: 0, ch: .008 }); if (lod < 2) { b.mat(g === 2 ? M.IRON : M.BRONZE, g === 4 ? COL.gold : g === 3 ? COL.bronze2 : null); if (g === 2) for (const y of [.5, 2.1]) b.box(X, y, 0, hw * .9, .09, .10, { skip: 0 }); else if (!lod) for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) for (const f of [-1, 1]) b.pole([X - hw * .36 + i * hw * .24, .4 + j * .4, f * .03], [X - hw * .36 + i * hw * .24, .4 + j * .4, f * .07], .035, .012, 6, 2); } } b.pop();
  }
  b.push(0, 0, .26, 0); if (g) { const c = gd.tag; P.textBoard(b, lod > 1 ? 1 : lod, x0, F1 + H + .30, .06, .84, .84, wd(gd.n), c, gd.ink, { fc: g === 5 ? [1.9, 1.45, .62] : g > 2 ? [1.0, .72, .32] : TC.dark }); } else P.textBoard(b, lod > 1 ? 1 : lod, x0, F1 + H + .34, .06, 2.2, .72, wd('主事堂'), [.62, .16, .12], 1, { fc: [1.0, .72, .32] }); b.pop();
  if (B.busy) { b.push(x0 + w / 2 + .32, 0, .12, 0); P.textBoard(b, lod, 0, 1.55, 0, .34, .62, wd('有人'), [.55, .15, .12], 1, { fc: TC.dark }); b.pop(); }
}
// 廊上的日子：曬的布、吊著的藥草、燈籠、門邊的陶罐
const DYE = [[.36, .56, .44], [.70, .56, .30], [.60, .32, .24], [.80, .74, .58], [.30, .46, .50]];
function dress(b, lod, B, secs) {
  const r = rng(hash(B.i, 9)); for (const s of B.k === 'gate' ? [] : [1]) { const [x, z] = at(B.a + s * half(B), RC + .55); P.lantern(b, lod, x, 3.55, z, .23, [1, .60, .28], { cord: .8 }); }
  for (const [y, k] of [[F2, 0], [F2, 2], [F3, 0], [F3, 2]]) { const v = r(); if (v < .34) { const [p, q] = secs[k], w = 1.1 + r() * .6, h = 1.0 + r() * .7, c = DYE[(r() * 5) | 0]; frame(b, lerp(p, q, .5), RC - .10, () => { if (lod < 3) { if (lod === 2) { b.mat(M.CLOTH, c).aux(0); b.face([-w / 2, y + .95 - h, .08], [w / 2, y + .95 - h, .08], [w / 2, y + .95, .08], [-w / 2, y + .95, .08]); } else P.banner(b, lod, 0, y + .96, .10, w, h, c); } }); }
    else if (lod < 2 && v < .85) { const [p, q] = secs[k], m = lod ? 4 : 9; for (let i = 0; i < m; i++) { const a = lerp(p, q, (i + .7) / (m + .4)), [x, z] = at(a, RC + .25), top = y === F2 ? C2 - .12 : yI(RC + .25) - .3, l = .35 + r() * .25, c = [[.30, .34, .14], [.44, .36, .16], [.40, .22, .12]][(r() * 3) | 0]; b.mat(M.LEAF, c).aux(30); b.lump(x, top - .28 - l / 2, z, .10, l / 2, .10, lod ? 5 : 7, lod ? 3 : 5, .3, r); if (!lod) { b.mat(M.STRAW); b.pole([x, top - .3, z], [x, top, z], .008, .008, 3, 0); } } } }
  if (lod > 1 || B.k === 'gate') return; for (const s of [-1, 1]) { const m = 1 + (r() * 3 | 0); for (let i = 0; i < m; i++) { const a = B.a + s * (half(B) + .018 + i * .026), [x, z] = at(a, RW - .42), q = .20 + r() * .10; P.jar(b, lod, x, F1, z, q, q * 2.2, [P.CER.brown, P.CER.green, P.CER.black][(r() * 3) | 0], r() < .6 ? 1 : 0); } }
}

// ---- 4. 房內 --------------------------------------------------------------------------------------------------------------------
const ZF = -31, lightOf = (a, r, y, R0, k) => { const [x, z] = at(a, r); return [CX + x, CY + y, CZ + z, R0, k]; };
function room(b, lod, B) {
  const a0 = B.a - HB; b.ck = 7; b.lt = B.g ? lightOf(B.a, 28.9, 1.5, 5.5, 1.25) : null;
  b.mat(M.PLASTER, [.90, .82, .70]).aux(0); if (B.k !== 'gate') band(b, [[RB, F1], [RB, C1]], B.a - HB, B.a + HB, lod < 2 ? 6 : 3, 0, j => (j ? .55 : .7));
  frame(b, a0, (RW + RB) / 2, () => { b.mat(M.PLASTER, [.90, .82, .70]).aux(0); b.box(0, F1 - .1, 0, .26, C1 - F1 + .1, RB - RW, { skip: 60, a0: .7, a1: .5 }); if (lod < 2) { b.mat(M.WOOD, POST); for (const z of [-4.1, -1.4, 1.4]) b.box(0, F1, z, .36, C1 - F1, .20, { ch: .015, a0: .7, a1: .5 }); } });
  if (B.k === 'gate') { b.ck = 0; return; } b.push(0, 0, 0, B.a + PI); const w = z => -z * Math.tan(HB) - .3, r = rng(hash(B.i, 5));
  if (B.g) {
    const g = G[B.g]; b.push(0, F1, ZF, 0); furnace(b, lod, B.g); b.pop(); b.ck = 7; const [q, c] = [[0], [.13, 0], [.17, COL.iron], [.20, COL.bronze], [.23, COL.copper], [.26, COL.bronze2]][B.g], y0 = F1 + g.H - .15;
    if (lod < 3) { if (c) b.mat(M.BRONZE, c); else b.mat(M.PLASTER, COL.clay).aux(0); b.pole([0, y0, ZF], [0, C1, ZF], q, q, lod === 0 ? 14 : lod === 1 ? 8 : 5, 0, .8); if (lod < 2) for (const y of [y0 + .12, (y0 + C1) / 2, C1 - .1]) b.lathe(0, y, ZF, [[q, -.05], [q * 1.35, -.04], [q * 1.35, .04], [q, .05]], lod ? 8 : 14); }
    cabinet(b, lod, -w(-33.4) + 1.55, -34.05, 0, 2.5, 2.45, B.g); shelf(b, lod, w(-33.4) - 1.5, -34.1, 2.3, r, B.g);
    // 案：研缽、秤、藥碗
    const tx = -w(-29) + .75; P.table(b, lod, tx, F1, -29.2, 1.9, .8, .82, B.g > 3 ? TC.dark : TC.mid, PI / 2 - HB); if (lod < 2) { b.push(tx, F1 + .82, -29.2, PI / 2 - HB); b.mat(M.STONE); b.lathe(-.5, 0, 0, [[.10, 0], [.16, .05], [.17, .14], [.13, .13], [.08, .05]], 10); b.beam([-.52, .06, 0], [-.38, .26, .08], .04, .04); P.bowls(b, .1, 0, .12, 3, P.CER.white); P.jar(b, lod, .55, 0, -.1, .09, .2, P.CER.green, 1); if (!lod) { b.mat(M.PAPER); b.box(.15, 0, -.18, .34, .012, .24); b.mat(M.LEAF, [.34, .32, .14]); for (let i = 0; i < 5; i++) b.lump(.42 + r() * .2, .03, .16 + r() * .1, .05, .02, .03, 5, 3, .2, r); } b.pop(); }
    if (lod < 2) { b.mat(M.MATTING, [1.1, .98, .74]); b.lathe(0, F1, -28.35, [[.44, 0], [.47, .07], [.42, .13], [0, .15]], lod ? 10 : 20); }
    if (lod < 2) { b.mat(M.WOOD, POST); b.box(0, 3.15, -34.28, 2 * w(-34.2) - .4, .14, .10, { skip: 16 }); for (const s of [-1, 1]) { b.box(s * 2.35, F1, -34.3, .2, C1 - F1, .14, { skip: 28 }); const c = [null, [.62, .50, .32], [.80, .60, .22], [.16, .40, .46], [.60, .16, .16], [.40, .58, .46]][B.g]; P.banner(b, lod, s * 1.72, 4.4, -33.9, .95, 2.6, c, wd('丹')); } }
    fuel(b, lod, B.g, w(-29) - .75, -29.4, r); if (B.busy && lod < 2) { P.jar(b, lod, -1.0, F1, -28.0, .2, .42, P.CER.brown, 0); }
  } else hallIn(b, lod, w, r); b.pop(); b.ck = 0; b.lt = null;
}
function cabinet(b, lod, x, z, y, w, h, g) {
  const c = g > 3 ? TC.dark : g > 2 ? [.52, .42, .38] : TC.mid; b.push(x, F1, z, 0); b.mat(M.WOOD, c); b.box(0, 0, 0, w, h, .55, { ch: .02, a0: .75 }); if (lod > 1) { b.pop(); return; } b.box(0, h, 0, w + .16, .10, .68, { ch: .02, skip: 0 });
  const nx = 6, ny = 5; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const X = -w / 2 + (i + .5) * w / nx, Y = .35 + j * (h - .45) / ny; b.mat(M.PLANK, [c[0] * (1.1 + (i * 3 + j) % 3 * .08), c[1] * 1.08, c[2]]); b.box(X, Y, .285, w / nx - .05, (h - .45) / ny - .05, .03, { skip: 20, ch: .008 }); if (!lod) { b.mat(M.BRONZE, COL.bronze2); b.box(X, Y + .16, .31, .05, .035, .03, { skip: 0 }); b.mat(M.PAPER); b.box(X, Y + .24, .302, .12, .07, .006, { skip: 20 }); } } b.pop();
}
function shelf(b, lod, x, z, w, r, g) {
  b.push(x, F1, z, 0); b.mat(M.WOOD, g > 3 ? TC.dark : TC.mid); if (lod > 1) { b.box(0, 0, 0, w, 2.2, .42); b.pop(); return; } for (const s of [-1, 1]) b.box(s * w / 2, 0, 0, .08, 2.4, .42, { ch: .01 }); for (const y of [.25, .95, 1.65, 2.3]) { b.mat(M.PLANK, g > 3 ? TC.dark : TC.mid); b.box(0, y, 0, w, .05, .42, { skip: 0 }); if (y > 2) continue; let X = -w / 2 + .2; while (X < w / 2 - .15) { const q = .08 + r() * .07, c = g === 5 ? [COL.jade, COL.jade2, [.9, .88, .8]][(r() * 3) | 0] : [P.CER.brown, P.CER.green, P.CER.white, P.CER.blue, P.CER.black][(r() * 5) | 0]; if (r() < .8) P.jar(b, lod || (r() < .5 ? 0 : 1), X + q, y + .05, 0, q, q * (1.8 + r() * 1.2), c, r() < .5 ? 1 : 0); X += q * 2 + .05 + r() * .08; } } b.pop();
}
function fuel(b, lod, g, x, z, r) {      // 燃料：柴、炭、青火油、地肺熔流、白玉燈
  if (g === 1) { b.push(x, F1, z, -PI / 2 + HB); P.woodpile(b, lod, 0, 0, 0, 2.0, .9, r); b.pop(); P.jar(b, lod, x - .3, F1, z + 1.8, .34, .75, P.CER.brown, 0); }
  else if (g === 2) { for (let i = 0; i < 3; i++) P.basket(b, lod, x - (i % 2) * .4, F1, z - 1 + i * .85, .34, .48, { m: M.SOIL, c: [.10, .09, .09] }, r); if (lod < 2) { b.push(x - .9, F1, z - 1.5, .5); b.mat(M.PLANK, TC.mid); b.box(0, .1, 0, .5, .55, 1.0, { ch: .015, skip: 0 }); b.mat(M.WOOD, TC.dark); b.pole([0, .38, .5], [0, .38, 1.0], .035, .035, 6, 2); b.box(-.18, .24, .98, .36, .05, .06, { skip: 0 }); b.pop(); } }
  else if (g === 3) { for (const s of [0, 1]) { b.push(x - .1, F1, z - .9 + s * 1.9, 0); b.mat(M.BRONZE, COL.bronze); if (lod > 1) b.box(0, 0, 0, .3, 1.2, .3); else { b.lathe(0, 0, 0, [[.30, 0], [.28, .06], [.08, .12], [.06, .9], [.10, .96], [.26, 1.08], [.28, 1.16], [.2, 1.13]], lod ? 8 : 16); flame(b, lod, 0, 1.13, 0, .3, .42, G[3].flame); } b.pop(); } }
  else if (g === 4) { b.push(x - .1, F1, z, HB); b.mat(M.ASHLAR, COL.black).aux(1); b.box(0, 0, 0, .95, .34, 3.4, { ch: .03 }); if (lod < 3) { b.mat(M.POND, G[4].flame).aux(30); b.face([-.32, .345, 1.55], [.32, .345, 1.55], [.32, .345, -1.55], [-.32, .345, -1.55]); } b.mat(M.IRON); if (lod < 2) for (let i = 0; i < 9; i++) b.box(0, .35, -1.4 + i * .35, .74, .035, .05, { skip: 0 }); b.pop(); }
  else { for (const s of [0, 1]) { b.push(x - .15, F1, z - 1 + s * 2, 0); b.mat(M.CERAMIC, COL.jade2); if (lod > 1) b.box(0, 0, 0, .34, 1.4, .34); else { b.lathe(0, 0, 0, [[.30, 0], [.30, .08], [.12, .16], [.10, .95], [.16, 1.0], [.30, 1.14], [.32, 1.24], [.24, 1.2]], lod ? 8 : 16); flame(b, lod, 0, 1.2, 0, .28, .36, G[5].flame); } b.pop(); } }
}
function hallIn(b, lod, w, r) {           // 主事堂：長案、交椅、丹方軸、丹宗五品牌
  P.table(b, lod, 0, F1, -31.2, 3.4, 1.1, .84, TC.dark, 0); if (lod < 3) for (const [x, z, y] of [[-1, -32.4, 0], [1, -32.4, 0], [-2.6, -31.2, PI / 2], [2.6, -31.2, -PI / 2]]) { b.push(x, F1, z, y); b.mat(M.WOOD, TC.dark); if (lod > 1) b.box(0, 0, 0, .6, .5, .55); else { b.box(0, .44, 0, .62, .06, .56, { ch: .01, skip: 0 }); for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(i * .27, 0, j * .24, .06, .46, .06); b.box(0, .5, -.25, .6, .62, .05, { ch: .01, skip: 0 }); for (const i of [-1, 1]) b.box(i * .28, .70, 0, .05, .05, .5, { skip: 0 }); } b.pop(); }
  cabinet(b, lod, -w(-33.4) + 1.7, -34.05, 0, 2.8, 2.6, 4); cabinet(b, lod, w(-33.4) - 1.7, -34.05, 0, 2.8, 2.6, 4); if (lod > 1) return;
  for (let i = 0; i < 5; i++) { b.push(-1.7 + i * .85, 0, -34.36, 0); P.textBoard(b, lod, 0, 1.9, .06, .62, .92, wd(G[i + 1].n), G[i + 1].tag, G[i + 1].ink, { fc: TC.dark }); b.pop(); } b.mat(M.PAPER, [1.05, 1, .9]); b.box(.4, F1 + .84, -31.1, .7, .02, .42); b.mat(M.CERAMIC, P.CER.black); b.box(-.4, F1 + .84, -31.1, .26, .05, .16, { ch: .01 }); for (let i = 0; i < 4; i++) P.jar(b, lod, -1.4 + i * .22, F1 + .84, -31.3, .07, .16, [COL.jade, P.CER.white, P.CER.blue, P.CER.green][i], 1); P.lantern(b, lod, 0, 3.6, -31, .28, [1, .62, .3], { cord: .9 });
}

for (const B of bays) {
  const p = (r, k) => { const [x, z] = at(B.a, r); return { x, z, k }; };
  add(Object.assign(p(RO, 'danWall'), { fn: (b, l) => shell(b, l, B) })); add(Object.assign(p(27, 'danRoof'), { fn: (b, l) => inner(b, l, B) })); add(Object.assign(p(25, 'danGal'), { fn: (b, l) => gallery(b, l, B) })); add(Object.assign(p(30, 'danRoom'), { fn: (b, l) => room(b, l, B) }));
  const L1 = (r, y, o, da) => { const [x, z] = at(B.a + (da || 0), r); lamp(Object.assign({ x, y, z }, o)); };
  if (B.k !== 'gate') L1(RC + .55, 3.55, { R: 7, k: .9, h: .26, c: [1, .62, .30] }, half(B)); else for (const s of [-1, 1]) { const q = Math.atan2(s * 1.7, 37.35); lamp({ x: sin(q) * 37.4, y: 3.55, z: cos(q) * 37.4, R: 9, k: 1.1, h: .4, c: [1, .58, .26] }); lamp({ x: s * 1.6, y: 3.6, z: 30, R: 7, k: .8, h: 0, c: [1, .62, .3] }); }
  if (B.g) { const g = G[B.g].glow, m = Math.max(...g); L1(29.2, 1.5, { R: 7.5, k: 1.1, h: .34, ck: 7, c: g.map(v => v / m) }); } else if (B.k === 'hall') L1(31, 3.6, { R: 8, k: 1, h: .3, c: [1, .62, .3] });
}
D.lv = { F1, F2, F3, RI, RC, RW, RB, RO };
