// 99-rv-guest-1-pavilion.js — 會客亭（一）：亭子。三種樣子（茅頂草亭 → 青瓦竹亭 → 碧瓦玉亭），佔地都是 3.5 × 3.5 公尺，升級不必重擺；第四種（天階・圓頂雲亭）在 99-ru-style-8-top.js。
//   零件原點在佔地中心的地面，亭口朝 z+。亭頂是另一件（fc_guest_top，附屬品）：主角走近、有人說話、佈置的時候散開，走遠就蓋上。
//   座位、亭口、臺高在 XX.home.guest.pav，來客（2-people）照著它走。說明：docs/modules/guests.md。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, Kt = IN && IN.kit, SK = H && H.sect; if (!H || !Kt || !Kt.farm || !SK || !H.facItem) return;
const { M, C, parts: Q } = Kt, { paint, line, arc, disc, leaf, flower } = Kt.farm, CER = Q.CER, rng = Q.rng, P = S.player, PI = Math.PI, TAU = PI * 2, cos = Math.cos, sin = Math.sin, lerp = (a, b, t) => a + (b - a) * t, hyp = Math.hypot;
const V = H.guest = H.guest || {}, W = 1.42, TIN = [.74, .96, .90], GOLD = [.80, .62, .31], JADE = [.30, .50, .42];
// 座位 [x, z]：都面向桌子；door 亭口裡一步、out 亭口外一步；top：各級的臺面高、椅面高
V.pav = { size: [3.5, 3.5], seats: [[-.92, -.62], [.92, -.62], [-.94, .52], [.94, .52]], table: [0, -.10], door: [0, 1.15], out: [0, 2.15], y: [0, .05, .16, .22, .22], cup: .46 };
const PV = V.pav, lvl = o => Math.max(1, Math.min(4, (o && o.lv) | 0 || 1));

// ---- 小零件 ---------------------------------------------------------------------------------------------------------------------------------------------
const gold = b => b.mat(M.CERAMIC, GOLD).aux(0);
// 茶具：壺、四杯、點心；y 桌面高，R 杯子離桌心多遠
function tea(b, lod, y, R, k) {
  const [tx, tz] = PV.table, n = lod ? 9 : 16, tray = k > 2 ? [M.CERAMIC, [.34, .50, .43]] : k > 1 ? [M.LACQ, C.red] : [M.WOOD, C.pale], pot = k > 2 ? [.94, .96, .92] : k > 1 ? CER.green : [.46, .28, .19];
  b.mat(tray[0], tray[1]).aux(0); b.lathe(tx, y, tz, [[.175, 0], [.19, .012], [.19, .022], [.172, .014], [0, .013]], lod ? 12 : 26);
  b.mat(M.CERAMIC, pot).aux(0); const px = tx - .03, pz = tz - .02, y0 = y + .014; b.lathe(px, y0, pz, [[.040, 0], [.070, .03], [.074, .062], [.050, .092], [.040, .098], [.042, .104], [.018, .116], [.012, .122], [.017, .132], [0, .142]], n);
  line(b, [[px + .062, y0 + .040, pz], [px + .092, y0 + .058, pz], [px + .112, y0 + .096, pz]], .011, lod ? 4 : 7, .008); line(b, arc(lod ? 6 : 12, t => [px - .060 - .042 * sin(t * PI), y0 + .030 + t * .052, pz]), .0065, lod ? 4 : 6);
  if (k > 2) { gold(b); b.lathe(px, y0 + .100, pz, [[.043, 0], [.047, .003], [.043, .006]], n); }
  for (const s of PV.seats) if (k > 1) { const dx = s[0] - tx, dz = s[1] - tz, l = hyp(dx, dz); b.mat(M.WOOD, C.dark).aux(0); b.lathe(tx + dx / l * R, y, tz + dz / l * R, [[.046, 0], [.052, .005], [.044, .007], [0, .003]], lod ? 8 : 14); }      // 杯托；杯子在 2-people，客人坐下才擺
  // 點心：糕、果
  const q = [tx + .02, tz + R * .92]; b.mat(M.CERAMIC, k > 1 ? CER.white : [.70, .60, .46]).aux(0); b.lathe(q[0], y, q[1], [[.030, 0], [.040, .012], [.078, .026], [.070, .027], [0, .016]], lod ? 10 : 18);
  const COL = k > 1 ? [[.96, .90, .82], [.92, .66, .62], [.72, .80, .52], [.96, .90, .82]] : [[.86, .30, .20], [.92, .58, .26], [.80, .34, .22], [.88, .66, .30]]; for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .4, r = i < 3 ? .032 : 0, h = i < 3 ? .030 : .056; paint(b, COL[i]); if (k > 1) { b.push(q[0] + cos(a) * r, y + h - .008, q[1] + sin(a) * r, a); b.box(0, 0, 0, .040, .022, .040, { ch: .006, skip: 0 }); if (!lod) { paint(b, [.70, .20, .16]); disc(b, 0, .0232, 0, .007, 6); } b.pop(); } else b.lump(q[0] + cos(a) * r, y + h, q[1] + sin(a) * r, .024, .022, .024, lod ? 6 : 9, lod ? 4 : 6, 0, () => .5); }
}
// 掛燈：小圓紗燈
const lamp = (b, lod, x, y, z, s, red) => { b.mat(M.IRON); b.pole([x, y + s * 1.2, z], [x, y + s * 2.2, z], .005, .005, 4); b.mat(M.WOOD, C.dark).aux(0); b.lathe(x, y, z, [[s * .34, 0], [s * .40, s * .08], [s * .30, s * .16]], 8); b.lathe(x, y + s * .98, z, [[s * .36, 0], [s * .46, s * .06], [s * .14, s * .20], [0, s * .28]], 8); b.mat(M.GLOW, red ? [1, .52, .30] : [1, .74, .42], .92); b.lathe(x, y + s * .15, z, [[s * .28, 0], [s * .46, s * .22], [s * .48, s * .46], [s * .40, s * .70], [s * .28, s * .84]], lod ? 8 : 14); paint(b, [.70, .16, .12]); b.lathe(x, y - s * .62, z, [[s * .05, 0], [s * .12, s * .10], [s * .05, s * .46], [0, s * .62]], 6); };
const spans = [[-W, -W, W, -W], [-W, W, -W, -W], [W, -W, W, W]];      // 後、左、右三邊；亭口（z+）不擋
const mossy = (b, r, lod, L) => { for (const [x, z, k] of L) { if (k === 'f') SK.fern(b, x, 0, z, .22 + r() * .10, r, lod); else if (k === 's') SK.stone(b, x, -.02, z, .10 + r() * .08, r, lod); else SK.grass(b, x, 0, z, .17, lod ? 5 : 9, r); } };

// ---- 一級：茅頂草亭 ---------------------------------------------------------------------------------------------------------------------------------------
function strawBase(b, lod, r) {
  const S = lod ? 7 : 11, y = PV.y[1];
  // 夯土地面，嵌幾塊碎石板
  b.mat(M.SOIL, [.80, .68, .50]).aux(0); Q.surf(b, (i, j) => { const a = (i - .5) * 2, c = (j - .5) * 2, k = 1.64 + .05 * SK.n2(a * 3 + 7, c * 3), e = Math.max(Math.abs(a), Math.abs(c)); return [a * k, y * (1 - Math.pow(e, 9)) + .006 * SK.n2(a * 7, c * 7), c * k, a * 1.6, c * 1.6]; }, lod ? 8 : 18, lod ? 8 : 18, true);
  for (const [x, z, w, d, a] of [[0, 1.30, .74, .44, .06], [-.40, .84, .52, .42, -.2], [.34, .80, .60, .46, .15], [0, .36, .56, .40, .02], [-1.06, -.02, .48, .46, .3], [1.10, .02, .50, .44, -.22], [.10, -1.10, .62, .44, .1]]) { b.mat(M.STONE, [.98, .96, .90], .86 + r() * .22).aux(0); b.seed(r() * 255); b.push(x, y - .040, z, a); b.tbox(0, 0, 0, w, d, w - .06, d - .06, .056, { skip: 0 }); b.pop(); }
  // 四根帶皮原木柱、斜撐、橫木
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.mat(M.STONE, [.94, .92, .86]); b.seed(sx * 9 + sz * 5 + 40); b.lump(sx * W, .04, sz * W, .17, .10, .16, lod ? 7 : 10, 5, .10, r); b.mat(M.BARK, [.86, .72, .58]).aux(0); line(b, [[sx * W, .06, sz * W], [sx * (W + .02), .9, sz * (W - .015)], [sx * (W - .01), 1.6, sz * (W + .01)], [sx * W, 2.26, sz * W]], .072, S, .058); b.mat(M.WOOD, C.mid); for (const [ax, az] of [[-sx, 0], [0, -sz]]) b.pole([sx * W, 1.68, sz * W], [sx * W + ax * .42, 2.12, sz * W + az * .42], .028, .024, 6, 2); }
  b.mat(M.WOOD, C.mid, .92); for (const s of [-1, 1]) { b.pole([-W - .18, 2.16, s * W], [W + .18, 2.17, s * W], .046, .042, S, 3); b.pole([s * W, 2.23, -W - .18], [s * W, 2.22, W + .18], .044, .046, S, 3); } paint(b, [.70, .58, .38]); if (!lod) for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 4; i++) b.lathe(sx * W, 2.10 + i * .034, sz * W, [[.064, 0], [.072, .010], [.064, .020]], 9);
  // 竹欄：兩橫一排斜竹，後面高一些
  spans.forEach(([x0, z0, x1, z1], q) => { const L = hyp(x1 - x0, z1 - z0), h = q ? .48 : .60, at = t => [lerp(x0, x1, t), lerp(z0, z1, t)]; b.mat(M.BAMBOO, [.96, .92, .70]).aux(0); for (const y1 of [.14, h]) { const a = at(.02), c = at(.98); b.pole([a[0], y1, a[1]], [c[0], y1 + .01, c[1]], .022, .021, 7, 3); } const n = Math.round(L / .24); for (let i = 0; i < n; i++) { const a = at((i + .12) / n), c = at((i + .88) / n); b.mat(M.BAMBOO, [1.0, 1.0, .82], .86 + r() * .26); b.pole([a[0], .14, a[1]], [c[0], h, c[1]], .0125, .0115, 5, 1); if (!lod) b.pole([c[0], .14, c[1]], [a[0], h, a[1]], .0125, .0115, 5, 1); } });
  // 樹墩桌、木墩凳
  const [tx, tz] = PV.table; b.mat(M.BARK, [.80, .66, .54]).aux(0); b.lathe(tx, y - .02, tz, [[.33, 0], [.27, .07], [.235, .22], [.245, .46], [.29, .60]], lod ? 10 : 18); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3; b.lump(tx + cos(a) * .28, y + .03, tz + sin(a) * .28, .12, .07, .10, 7, 4, .1, r); } b.mat(M.WOOD, [.80, .62, .42]); b.lathe(tx, y + .58, tz, [[.40, 0], [.43, .015], [.43, .055], [.41, .070], [0, .070]], lod ? 14 : 30); paint(b, [.52, .36, .22]); if (!lod) for (const q of [.10, .19, .28, .36]) line(b, arc(30, t => [tx + cos(t * TAU) * q * (1 + .05 * sin(t * 13)), y + .6515, tz + sin(t * TAU) * q]), .0028, 4); tea(b, lod, y + .650, .275, 1);
  for (const [x, z] of PV.seats) { b.mat(M.BARK, [.78, .64, .52], .9 + r() * .2).aux(0); b.lathe(x, y - .02, z, [[.185, 0], [.170, .10], [.172, .36], [.186, .42]], lod ? 9 : 15); b.mat(M.WOOD, [.86, .68, .46]); b.lathe(x, y + .395, z, [[.186, 0], [.176, .012], [0, .014]], lod ? 9 : 15); b.mat(M.MATTING, [1.12, 1.0, .72]); b.lathe(x, y + .408, z, [[.150, 0], [.165, .012], [.150, .026], [0, .030]], lod ? 10 : 20); if (!lod) { paint(b, [.66, .50, .28]); for (const q of [.05, .10]) line(b, arc(20, t => [x + cos(t * TAU) * q, y + .4385, z + sin(t * TAU) * q]), .003, 4); } }
  // 亭口：木牌、葫蘆、小燈；角落一缸水、竹杓
  b.push(-W, 1.50, W + .06, .12, 0, .04); b.mat(M.PLANK, C.pale); b.box(.03, 0, .03, .27, .40, .026, { ch: .008, skip: 0 }); if (Kt.text) { paint(b, [.30, .18, .11]); Kt.text(b, '歇腳', .03, .20, .046, .135, { v: 1, n: lod ? 12 : 22 }); } b.pop();
  lamp(b, lod, W, 1.50, W + .17, .20); b.mat(M.WOOD, C.mid); b.pole([W, 1.98, W - .02], [W, 1.95, W + .24], .016, .013, 5, 2);
  const g = [-W + .02, 1.86, W + .10]; b.mat(M.CERAMIC, [.76, .56, .28]); void g; b.lathe(W - .16, 1.62, -W + .10, [[0, 0], [.060, .02], [.078, .07], [.052, .13], [.034, .155], [.046, .19], [.036, .225], [.012, .245], [.010, .27]], lod ? 8 : 14); b.pole([W - .16, 1.88, -W + .10], [W - .16, 2.14, -W + .04], .004, .004, 4);
  b.mat(M.CERAMIC, [.44, .34, .27]); b.lathe(-1.10, y - .01, -1.12, [[.12, 0], [.18, .08], [.205, .22], [.17, .34], [.18, .37], [.160, .37], [.150, .31], [0, .30]], lod ? 11 : 20); b.mat(M.POND, [.14, .24, .22]); disc(b, -1.10, y + .325, -1.12, .150, 14); b.mat(M.BAMBOO); b.pole([-1.16, y + .39, -1.06], [-.90, y + .50, -.94], .009, .009, 5, 2); b.lathe(-1.17, y + .345, -1.07, [[.030, 0], [.032, .055]], 8);
  mossy(b, r, lod, [[-1.62, .9, 'g'], [1.62, -.4, 'g'], [-1.60, -1.0, 'f'], [1.60, 1.30, 'f'], [.7, -1.62, 'g'], [-.8, -1.64, 'f'], [1.62, .6, 's'], [-1.63, .2, 's']]); if (!lod) for (const [x, z] of [[-1.60, .74], [-1.66, 1.02], [1.64, -.22], [.62, -1.66]]) { flower(b, x, .16, z, .032, [.96, .94, .90], [.92, .76, .28], 6); b.mat(M.BAMBOO, [.5, .7, .35]); b.pole([x, 0, z], [x, .155, z], .003, .003, 3); }
}
function strawTop(b, lod, r) {
  Q.roof(b, lod, { kind: 'hip', hw: W + .02, hd: W + .02, ov: .46, ovx: .46, cy: 2.18, rh: 1.12, thatch: 1, up: 0, sd: 21, wood: C.mid });
  // 簷下垂穗、脊上的草結與竹針
  const E = W + .46, y = 2.02; for (let q = 0; q < 4; q++) { b.push(0, 0, 0, q * PI / 2); b.mat(M.THATCH, [1.04, .96, .74]).aux(0); b.sheet((u, v) => [(u - .5) * 2 * (E + .015), y + .10 - v * (.15 + .035 * sin(u * 97) * sin(u * 41)), E + .012 + .012 * sin(u * 60)], lod ? 14 : 46, 1, 3.7, .16); b.pop(); }
  b.mat(M.THATCH, [.90, .82, .62]); b.lathe(0, 3.02, 0, [[.30, 0], [.25, .10], [.13, .22], [.09, .30], [.12, .36], [.05, .44], [0, .46]], lod ? 9 : 16); paint(b, [.62, .46, .26]); for (const q of [3.27, 3.30, 3.33]) b.lathe(0, q, 0, [[.098, 0], [.108, .010], [.098, .020]], 12);
}

// ---- 二級：青瓦竹亭 ---------------------------------------------------------------------------------------------------------------------------------------
// 美人靠：坐板、彎靠背；沿 x 長 L，原點在中間，靠背朝 z−
function bench(b, lod, L, y, wc, sc, o) {
  o = o || {}; b.mat(o.m || M.WOOD, sc).aux(0); b.box(0, y + .30, .02, L, .040, .30, { ch: .010, skip: 0 }); const n = Math.max(2, Math.round(L / .8)); for (let i = 0; i <= n; i++) b.box((i / n - .5) * (L - .10), y, .02, .05, .30, .22, { ch: .008, skip: 0 });
  b.mat(o.m || M.WOOD, wc); const k = Math.round(L / (lod ? .26 : .12)), F = t => [.0, y + .34 + t * .36, -.10 - .13 * Math.pow(t, 1.5)]; for (let i = 0; i <= k; i++) { const x = (i / k - .5) * (L - .05), a = F(0), c = F(.55), d = F(1); b.beam([x, a[1], a[2]], [x, c[1], c[2]], .020, .026, { ch: 0 }); b.beam([x, c[1], c[2]], [x, d[1], d[2]], .020, .026, { ch: 0 }); } const d = F(1.02); b.beam([-L / 2, d[1], d[2]], [L / 2, d[1], d[2]], .055, .050, { ch: .012 }); const e = F(.45); b.beam([-L / 2, e[1], e[2]], [L / 2, e[1], e[2]], .026, .022, { ch: 0 });
}
// 訂單架：亭口左邊一塊立牌，掛著竹籤
function slips(b, lod, x, y, z, k) {
  b.push(x, y, z, 0); const wd = k > 2 ? C.dark : C.mid; b.mat(k > 2 ? M.LACQ : M.WOOD, k > 2 ? C.black : wd).aux(0); for (const s of [-1, 1]) { b.box(s * .24, 0, 0, .045, 1.22, .045, { ch: .008 }); b.box(s * .24, 0, 0, .07, .05, .24, { ch: .012 }); } b.mat(M.PLANK, k > 2 ? [.30, .38, .34] : C.pale); b.box(0, .54, 0, .44, .50, .022, { ch: .004, skip: 0 }); b.mat(k > 2 ? M.LACQ : M.WOOD, k > 2 ? C.black : wd); for (const q of [.52, 1.02]) b.box(0, q, 0, .56, .040, .050, { ch: .008, skip: 0 });
  b.push(0, 1.10, 0); if (lod) { b.mat(M.ROOF, TIN); b.tbox(0, 0, 0, .74, .26, .70, .03, .13, { skip: 0 }); } else { b.mat(M.WOOD, wd); b.beam([-.37, .0, .115], [.37, .0, .115], .018, .018); b.mat(M.ROOF, k > 2 ? TIN : [.90, .98, 1.04]); b.tbox(0, 0, 0, .74, .26, .70, .03, .13, { skip: 0 }); b.mat(M.RIB, Q.TC.ridge); b.box(0, .12, 0, .76, .035, .04, { ch: .008, skip: 0 }); } b.pop();
  for (let i = 0; i < 3; i++) { const u = -.13 + i * .13, h = .30 - (i === 1 ? .04 : 0); b.mat(M.PAPER, i === 1 ? [.98, .90, .74] : [.94, .92, .82]); b.box(u, .94 - h, .020, .088, h, .006, { skip: 0 }); paint(b, [.70, .16, .12]); disc(b, u, .945, .026, .012, 7, 'z'); if (!lod) { paint(b, [.22, .18, .15]); for (let j = 0; j < 5; j++) b.box(u + (j & 1 ? .014 : -.014), .905 - j * .046 - .02, .0275, .022 + (j * 7 % 3) * .005, .012, .002, { skip: 0 }); } } b.pop();
}
function tileBase(b, lod, r) {
  const S = lod ? 7 : 12, y = PV.y[2], wd = C.mid, dk = C.dark;
  b.mat(M.STONE, C.stone, .96).aux(0); b.box(0, 0, 0, 3.36, y - .02, 3.36, { ch: .03, a0: .65 }); b.mat(M.FLAG, [.98, 1, .98]); b.face([-1.60, y, 1.60], [1.60, y, 1.60], [1.60, y, -1.60], [-1.60, y, -1.60], 0, 0); b.mat(M.STONE, C.stone, 1.02); for (const s of [-1, 1]) { b.box(0, y - .055, s * 1.60, 3.40, .065, .20, { ch: .014 }); b.box(s * 1.60, y - .055, 0, .20, .065, 3.02, { ch: .014 }); } b.box(0, -.01, 1.74, 1.10, .085, .26, { ch: .02, a0: .7 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * W, z = sz * W; b.mat(M.STONE, C.stone); b.lathe(x, y, z, [[.16, 0], [.17, .04], [.13, .09], [.11, .12]], S); b.mat(M.WOOD, dk).aux(0); b.pole([x, y + .11, z], [x, 2.42, z], .078, .070, S, 2, .85);
    for (const [ax, az] of [[-sx, 0], [0, -sz]]) { b.push(x, 0, z, Math.atan2(-az, ax)); b.mat(M.WOOD, wd); line(b, arc(lod ? 5 : 9, t => [.07 + t * .40, 1.86 + .30 * Math.pow(t, .55), 0]), .017, 5, .013); b.box(.17, 2.02, 0, .10, .10, .022, { ch: .006, skip: 0 }); b.pop(); } }
  // 額枋、掛落（楣子）
  b.mat(M.WOOD, dk); for (const s of [-1, 1]) { b.box(0, 2.28, s * W, 3.06, .13, .085, { ch: .014, skip: 0 }); b.box(s * W, 2.28, 0, .085, .13, 3.06, { ch: .014, skip: 0 }); }
  for (let q = 0; q < 4; q++) { b.push(0, 0, 0, q * PI / 2); b.mat(M.WOOD, wd); b.box(0, 2.04, W, 2.68, .026, .034, { ch: 0, skip: 0 }); const n = 12; for (let i = 0; i <= n; i++) { const x = (i / n - .5) * 2.62; if (lod && i % 2) continue; b.box(x, 2.06, W, .018, .22, .022, { skip: 12 }); if (!lod && i < n) b.box(x + .109, i & 1 ? 2.12 : 2.19, W, .20, .016, .020, { skip: 0 }); } b.pop(); }
  // 三面美人靠
  const L = 2 * W - .22; b.push(0, 0, -W + .06, 0); bench(b, lod, L, y, wd, C.mid); b.pop(); for (const s of [-1, 1]) { b.push(s * (W - .06), 0, 0, -s * PI / 2); bench(b, lod, L, y, wd, C.mid); b.pop(); }
  // 方桌、鼓凳
  const [tx, tz] = PV.table; b.push(tx, y, tz); Kt.desk(b, .84, .84, .70, dk, { leg: .06, rail: 1 }); b.pop(); b.mat(M.CLOTH, [.24, .40, .42]).aux(1); b.push(tx, y + .7025, tz); b.box(0, 0, 0, .30, .004, .845, { skip: 0 }); for (const s of [-1, 1]) { b.box(0, -.16, s * .424, .30, .163, .004, { skip: 0 }); paint(b, [.86, .74, .46]); b.box(0, -.150, s * .4275, .30, .010, .002, { skip: 0 }); b.mat(M.CLOTH, [.24, .40, .42]).aux(1); } b.pop(); tea(b, lod, y + .707, .275, 2);
  for (const [x, z] of PV.seats) { b.mat(M.WOOD, dk).aux(0); b.lathe(x, y, z, [[.135, 0], [.15, .02], [.185, .12], [.198, .21], [.185, .31], [.155, .40], [.160, .425], [0, .425]], lod ? 10 : 20); gold(b); for (const q of [.045, .365]) b.lathe(x, y + q, z, [[.160 + (q > .2 ? .006 : 0), 0], [.172 + (q > .2 ? .006 : 0), .008], [.160, .018]], lod ? 10 : 18); paint(b, [.26, .44, .46]); b.lathe(x, y + .424, z, [[.150, 0], [.156, .014], [.130, .030], [0, .034]], lod ? 10 : 18); }
  // 匾、燈、訂單架、盆蘭
  b.push(0, 0, 0, 0); b.mat(M.PLANK, [.24, .32, .28]); b.box(0, 2.08, W + .055, .80, .30, .045, { ch: .012, skip: 0 }); b.mat(M.WOOD, wd); for (const q of [2.07, 2.365]) b.box(0, q, W + .062, .88, .030, .060, { ch: .008, skip: 0 }); if (Kt.text) { paint(b, [.92, .78, .44]); Kt.text(b, '會客', 0, 2.235, W + .086, .20, { n: lod ? 12 : 24, gap: 1.3 }); } b.pop();
  for (const s of [-1, 1]) lamp(b, lod, s * .92, 1.66, W + .10, .21); slips(b, lod, -1.02, y, 1.32, 2);
  b.mat(M.CERAMIC, [.36, .48, .50]); b.lathe(1.06, y, 1.28, [[.085, 0], [.095, .02], [.135, .15], [.150, .19], [.135, .195], [.12, .16], [0, .155]], lod ? 10 : 18); SK.grass(b, 1.06, y + .15, 1.28, .30, lod ? 9 : 20, r, [.26, .40, .20]); if (!lod) for (let i = 0; i < 4; i++) flower(b, 1.06 + (r() - .5) * .16, y + .38 + r() * .08, 1.28 + (r() - .5) * .16, .022, [.86, .88, .62], [.72, .30, .34], 5);
  mossy(b, r, lod, [[-1.72, 1.2, 'f'], [1.72, -.6, 'g'], [-1.72, -.9, 'g'], [.9, -1.72, 'f'], [-.6, -1.72, 's'], [1.72, .9, 's']]);
}
function tileTop(b, lod) {
  Q.roof(b, lod, { kind: 'hip', hw: W + .02, hd: W + .02, ov: .62, ovx: .62, cy: 2.40, rh: 1.34, up: .42, wood: C.mid, tint: [.80, .98, .94], sd: 45 });
  b.mat(M.RIB, Q.TC.ridge); b.lathe(0, 3.60, 0, [[.17, 0], [.18, .05], [.12, .10], [.14, .15], [.17, .22], [.13, .30], [.06, .35], [.075, .39], [.05, .45], [0, .50]], lod ? 9 : 16);
}

// ---- 三級：碧瓦玉亭 ---------------------------------------------------------------------------------------------------------------------------------------
function jadeBase(b, lod, r) {
  const S = lod ? 8 : 14, y = PV.y[3], ST = [.96, 1.02, .99], LQ = [.90, .42, .32];
  // 兩層玉臺：束腰、蓮瓣、亭口三級小階
  b.mat(M.STONE, [ST[0] * .90, ST[1] * .92, ST[2] * .92]).aux(0); b.box(0, 0, 0, 3.44, .075, 3.44, { ch: .022, a0: .65 }); b.mat(M.CERAMIC, JADE); b.box(0, .07, 0, 3.26, .085, 3.26, { ch: .006, a0: .7 }); b.mat(M.STONE, ST); b.box(0, y - .075, 0, 3.40, .075, 3.40, { ch: .020 }); b.mat(M.FLAG, [1.0, 1.06, 1.03]); b.face([-1.58, y + .004, 1.58], [1.58, y + .004, 1.58], [1.58, y + .004, -1.58], [-1.58, y + .004, -1.58], 0, 0);
  if (!lod) { gold(b); for (let q = 0; q < 4; q++) { b.push(0, 0, 0, q * PI / 2); for (let i = 0; i < 9; i++) { const x = -1.40 + i * .35; if (!q && Math.abs(x) < .6) continue; line(b, arc(10, t => { const e = t * PI * 1.6; return [x + (.07 - cos(e) * .055 * (1 - t * .6)) * (i & 1 ? 1 : -1), .112 + sin(e) * .028 * (1 - t * .5), 1.634]; }), .0045, 4, .002); } b.pop(); } }
  b.mat(M.STONE, ST, .98); b.box(0, 0, 1.76, 1.24, .14, .30, { ch: .018, a0: .7 }); b.box(0, 0, 1.86, 1.40, .07, .34, { ch: .018, a0: .7 });
  // 地心一朵纏枝蓮
  b.mat(M.CERAMIC, [.40, .60, .52]).aux(0); const R0 = .98; for (const q of [R0, R0 + .055]) line(b, arc(lod ? 28 : 64, t => [cos(t * TAU) * q, y + .010, PV.table[1] + .02 + sin(t * TAU) * q]), .009, 4); if (!lod) { gold(b); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, c = a + TAU / 24; line(b, [[cos(a) * .62, y + .012, PV.table[1] + sin(a) * .62], [cos(c) * .93, y + .012, PV.table[1] + sin(c) * .93], [cos(a + TAU / 12) * .62, y + .012, PV.table[1] + sin(a + TAU / 12) * .62]], .006, 4); } }
  // 朱柱、金箍、玉礎；額枋上描金
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * W, z = sz * W; b.mat(M.STONE, ST); b.lathe(x, y, z, [[.17, 0], [.18, .03], [.15, .06], [.165, .10], [.12, .15], [.105, .17]], S); b.mat(M.LACQ, LQ).aux(0); b.pole([x, y + .16, z], [x, 2.62, z], .082, .076, S, 2, .85); gold(b); for (const q of [.20, .27, 2.18, 2.42]) b.lathe(x, y + q - (q > 1 ? y : 0), z, [[.083, 0], [.093, .012], [.093, .030], [.083, .042]], S);
    for (const [ax, az] of [[-sx, 0], [0, -sz]]) { b.push(x, 0, z, Math.atan2(-az, ax)); b.mat(M.CERAMIC, JADE).aux(0); if (lod) b.beam([.07, 2.08, 0], [.50, 2.36, 0], .03, .10); else { for (const [o, w] of [[0, .018], [.08, .012]]) line(b, arc(12, t => [.08 + t * (.52 - o), 1.98 + o + .38 * Math.pow(t, .5), 0]), w, 6, w * .7); gold(b); line(b, arc(12, t => { const e = t * PI * 1.8; return [.22 - cos(e) * .075 * (1 - t * .6), 2.26 + sin(e) * .075 * (1 - t * .6), .012]; }), .008, 4, .003); } b.pop(); } }
  for (let q = 0; q < 4; q++) { b.push(0, 0, 0, q * PI / 2); b.mat(M.LACQ, [.32, .62, .58]).aux(0); b.box(0, 2.44, W, 3.10, .16, .10, { ch: .014, skip: 0 }); b.mat(M.LACQ, LQ); b.box(0, 2.60, W, 3.20, .05, .16, { ch: .012, skip: 0 }); gold(b); for (const e of [2.455, 2.578]) b.box(0, e, W + .051, 2.86, .009, .004, { skip: 0 }); const n = lod ? 5 : 9; for (let i = 0; i < n; i++) { const x = lerp(-1.18, 1.18, i / (n - 1)); disc(b, x, 2.52, W + .054, .030, 10, 'z'); if (!lod && i < n - 1) line(b, arc(9, t => [x + .06 + t * .175, 2.52 + .024 * sin(t * TAU), W + .054]), .005, 4); }
    b.mat(M.WOOD, C.dark); b.box(0, 2.20, W, 2.64, .024, .030, { skip: 0 }); if (!lod) Q.lattice(b, 0, -1.30, 2.215, W, 2.60, .225, 1, C.dark, 0); else for (let i = 0; i <= 10; i++) b.box(-1.3 + i * .26, 2.22, W, .02, .22, .02, { skip: 12 }); b.pop(); }
  // 玉欄：後與兩側；欄內一圈坐板
  const post = (x, z) => { b.mat(M.STONE, ST).aux(0); b.box(x, y, z, .12, .62, .12, { ch: .018, a0: .75 }); b.lathe(x, y + .62, z, [[.05, 0], [.07, .022], [.042, .045], [.060, .08], [.052, .12], [0, .155]], S); gold(b); b.lathe(x, y + .625, z, [[.056, 0], [.074, .010], [.056, .020]], S); };
  for (const [x0, z0, x1, z1] of spans) { const hz = z0 === z1, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, L = 2 * W; b.push(mx, y, mz, hz ? 0 : x0 < 0 ? PI / 2 : -PI / 2); b.mat(M.STONE, ST).aux(0); b.box(0, .07, 0, L - .2, .05, .07, { ch: .010, skip: 0 }); b.box(0, .34, 0, L - .2, .045, .06, { ch: .010, skip: 0 }); b.box(0, .55, 0, L - .2, .065, .09, { ch: .016, skip: 0 }); b.mat(M.CERAMIC, [.36, .58, .50]); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * (L - .2) / 4; b.box(x, .12, 0, (L - .2) / 4 - .08, .215, .024, { ch: .006 }); } b.mat(M.STONE, ST); const n = 8; for (let i = 0; i < n; i++) { const x = ((i + .5) / n - .5) * (L - .2); b.lathe(x, .385, 0, [[.022, 0], [.042, .05], [.026, .10], [.038, .17]], lod ? 6 : 9); } if (!lod) { gold(b); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) for (const f of [-1, 1]) line(b, arc(10, t => { const e = t * PI * 1.7; return [(i - 1.5) * (L - .2) / 4 + s * (.09 - cos(e) * .07 * (1 - t * .6)), .225 + sin(e) * .06 * (1 - t * .6), f * .015]; }), .006, 4, .003); } b.pop(); if (hz) for (const t of [.34, .66]) post(lerp(x0, x1, t), z0); else for (const t of [.34, .66]) post(x0, lerp(z0, z1, t)); }
  // 圓玉桌、繡墩
  const [tx, tz] = PV.table; b.mat(M.STONE, ST).aux(0); b.lathe(tx, y, tz, [[.24, 0], [.25, .04], [.15, .10], [.10, .22], [.13, .34], [.10, .44], [.20, .58], [.24, .62]], lod ? 12 : 24); b.mat(M.CERAMIC, [.44, .66, .57]); b.lathe(tx, y + .62, tz, [[.40, 0], [.455, .018], [.455, .055], [.430, .070], [0, .070]], lod ? 16 : 36); gold(b); b.lathe(tx, y + .632, tz, [[.455, 0], [.463, .009], [.455, .018]], lod ? 16 : 36); if (!lod) line(b, arc(48, t => [tx + cos(t * TAU) * .37, y + .6915, tz + sin(t * TAU) * .37]), .0032, 4); tea(b, lod, y + .690, .275, 3);
  const CU = [[.68, .24, .22], [.28, .42, .52], [.76, .60, .30], [.36, .52, .40]]; PV.seats.forEach(([x, z], i) => { b.mat(M.CERAMIC, [.90, .93, .88]).aux(0); b.lathe(x, y, z, [[.13, 0], [.145, .02], [.185, .13], [.195, .21], [.185, .30], [.150, .39], [.155, .415], [0, .415]], lod ? 10 : 22); b.mat(M.CERAMIC, [.24, .40, .52]); for (const q of [.035, .365]) b.lathe(x, y + q, z, [[.154, 0], [.166, .008], [.158, .020]], lod ? 10 : 20); if (!lod) for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.push(x + sin(a) * .194, y + .205, z + cos(a) * .194, a); line(b, arc(14, t => [cos(t * TAU) * .036, sin(t * TAU) * .050, .004]), .0042, 4); leaf(b, [0, -.03, .005], 0, 1.5, .06, .026, [.24, .40, .52], 0); b.pop(); } paint(b, CU[i]); b.lathe(x, y + .414, z, [[.148, 0], [.160, .018], [.140, .042], [.04, .050], [0, .046]], lod ? 10 : 22); gold(b); b.lathe(x, y + .424, z, [[.157, 0], [.164, .006], [.157, .012]], lod ? 10 : 20); });
  // 兩側垂紗、匾額、宮燈、訂單架、香爐、瓶花
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.mat(M.CLOTH, [.72, .88, .82]).aux(0); b.sheet((u, v) => { const g = 1 - .72 * sin(Math.min(1, v * 1.55) * PI / 2) * (v < .64 ? 1 : 1 - (v - .64) * .8); return [sx * (W - .10 + .018 * sin(u * 22 + v * 3)), 2.40 - v * 1.86, sz * (W - .10 - u * .54 * g)]; }, lod ? 5 : 12, lod ? 5 : 12, .5, 1.8, (u, v) => v * .4); gold(b); b.lathe(sx * (W - .10), 2.40 - 1.86 * .60, sz * (W - .19), [[.050, 0], [.058, .012], [.050, .024]], 9); }
  b.mat(M.LACQ, [.16, .24, .30]); b.box(0, 2.24, W + .075, 1.02, .36, .050, { ch: .014, skip: 0 }); gold(b); for (const q of [2.235, 2.585]) b.box(0, q, W + .084, 1.10, .026, .064, { ch: .008, skip: 0 }); for (const s of [-1, 1]) b.box(s * .53, 2.24, W + .084, .026, .36, .064, { ch: .008, skip: 0 }); if (Kt.text) { b.mat(M.CERAMIC, [.94, .78, .42]); Kt.text(b, '迎仙', 0, 2.42, W + .110, .25, { n: lod ? 12 : 26, gap: 1.35 }); }
  for (const s of [-1, 1]) lamp(b, lod, s * .98, 1.70, W + .12, .25, 1); slips(b, lod, -1.04, y, 1.30, 3);
  b.mat(M.BRONZE, [.92, .84, .66]).aux(0); b.push(1.08, y, 1.28); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; b.beam([cos(a) * .08, 0, sin(a) * .08], [cos(a) * .065, .10, sin(a) * .065], .026, .026, { ch: .006 }); } b.lathe(0, .09, 0, [[.05, 0], [.105, .04], [.12, .10], [.10, .14], [.115, .155], [.09, .16], [0, .15]], S); for (const s of [-1, 1]) line(b, arc(7, t => [s * (.115 + .03 * sin(t * PI)), .19 + t * .09, 0]), .009, 5); b.lathe(0, .25, 0, [[.09, 0], [.07, .04], [.03, .06], [.018, .085], [.024, .10], [0, .12]], S); b.pop();
  b.mat(M.CERAMIC, [.90, .93, .90]); b.lathe(-1.08, y, -1.10, [[.075, 0], [.085, .02], [.115, .15], [.10, .26], [.045, .33], [.042, .38], [.062, .41], [.050, .41], [0, .36]], S); b.mat(M.BARK, [.50, .38, .32]); for (const [dx, dz, h] of [[.16, .08, .52], [-.06, .16, .62], [.10, -.06, .74]]) { const T = [[-1.08, y + .38, -1.10], [-1.08 + dx * .4, y + .38 + h * .4, -1.10 + dz * .5], [-1.08 + dx, y + .38 + h * .8, -1.10 + dz]]; b.mat(M.BARK, [.50, .38, .32]).aux(0); line(b, T, .009, 5, .004); for (let i = 0; i < (lod ? 3 : 7); i++) { const t = .35 + i / 7 * .65, k = t < .5 ? [T[0], T[1], t * 2] : [T[1], T[2], t * 2 - 1], p = [0, 1, 2].map(q => lerp(k[0][q], k[1][q], k[2])); flower(b, p[0] + (r() - .5) * .04, p[1] + .01, p[2] + (r() - .5) * .04, .026, [.94, .66, .70], [.92, .80, .40], 5); } }
  mossy(b, r, lod, [[-1.76, 1.15, 'f'], [1.76, -.5, 'f'], [.8, -1.76, 'g'], [-1.0, -1.76, 'f'], [1.76, .9, 's'], [-1.76, -.7, 's']]);
}
function jadeTop(b, lod, r) {
  // 重簷：下簷一圈，上面收成攢尖，寶頂金珠
  Q.roof(b, lod, { kind: 'skirt', hw: W + .04, hd: W + .04, iw: .98, id: .98, ov: .66, ovx: .66, cy: 2.62, rh: .54, up: .36, wood: C.mid, tint: TIN, sd: 47 });
  b.mat(M.LACQ, [.90, .42, .32]).aux(0); b.box(0, 3.06, 0, 1.92, .34, 1.92, { ch: 0, skip: 12, a0: .7 }); if (!lod) for (let q = 0; q < 4; q++) { b.push(0, 0, 0, q * PI / 2); Q.lattice(b, 0, -.86, 3.13, .972, 1.72, .22, 1, C.dark, .4); b.pop(); }
  Q.roof(b, lod, { kind: 'hip', hw: .98, hd: .98, ov: .56, ovx: .56, cy: 3.38, rh: 1.10, up: .42, wood: C.mid, tint: TIN, sd: 49 });
  const Y = 4.30; b.mat(M.STONE, [.98, 1.02, 1]); b.lathe(0, Y, 0, [[.19, 0], [.20, .05], [.12, .10], [.15, .15], [.10, .20]], lod ? 9 : 16); gold(b); b.lathe(0, Y + .19, 0, [[.10, 0], [.15, .05], [.17, .11], [.13, .19], [.06, .24], [.075, .27], [.045, .32], [0, .42]], lod ? 10 : 18);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const E = W + .62; b.mat(M.CERAMIC, GOLD).aux(0); b.lathe(sx * E, 2.52, sz * E, [[.040, 0], [.036, .008], [.026, .045], [.013, .065], [0, .072]], lod ? 6 : 10); b.pole([sx * E, 2.59, sz * E], [sx * E, 2.74, sz * E], .003, .003, 3); paint(b, [.70, .18, .14]); b.lathe(sx * E, 2.42, sz * E, [[.006, 0], [.013, .03], [0, .10]], 5); } void r;
}

const GLIM = [null, { x: .9, y: 1.6, z: 1.3, r: 4.6, k: .85, col: [1, .70, .40], halo: .3 }, { y: 1.72, z: 1.1, r: 5.6, k: 1.4, col: [1, .70, .40], halo: 0 }, { y: 1.78, z: 1.0, r: 6.8, k: 1.75, col: [1, .66, .40], halo: 0 }, { y: 2.0, z: .9, r: 7.6, k: 1.9, col: [1, .80, .58], halo: 0 }];
IN.kind('fc_guest', { looks: 4, lamp: o => GLIM[lvl(o.opt)], key: o => String(lvl(o)), size: PV.size, h: 2.4, contact: .4, inset: .2, lod: 2, noFade: 1, on: 'outdoor', onWhy: '要蓋在院子裡', placed(o) { if (o.col) { const i = XX.colliders.indexOf(o.col); if (i >= 0) XX.colliders.splice(i, 1); o.col = null; } }, build(b, o, lod) { const l = lvl(o), r = rng(.53 + l * .13); (l === 1 ? strawBase : l === 2 ? tileBase : jadeBase)(b, lod, r); } });
IN.kind('fc_guest_top', { size: PV.size, h: 4, layer: 'rug', walk: 1, solid: false, contact: 0, lod: 2, noFade: 1, nobatch: 1, key: o => String(lvl(o)), build(b, o, lod) { const l = lvl(o), r = rng(.21 + l * .17); (l === 1 ? strawTop : l === 2 ? tileTop : jadeTop)(b, lod, r); } });
H.facility('guest', { item: 'guest_home' });
H.item('guest_home', { name: '會客亭', k: 'fc_guest', cat: 'fac', sz: 0, style: 'farm', cost: {}, el: '木', fac: 'guest', one: 1, text: '客人來了有地方坐，桌上永遠有一壺熱茶' });
H.attach('fc_guest', o => [{ k: 'fc_guest_top', opt: { lv: o.opt.lv } }]);
{ const f = H.facParts; H.facParts = (id, lv) => { const L = f(id, lv); if (id === 'guest' && L) L.push({ k: 'fc_guest_top', opt: { lv: L[0].opt.lv } }); return L; }; }

// ---- 碰撞：柱、欄、桌、凳各擋各的，亭口走得進去；臺面托住主角 -------------------------------------------------------------------------------------------------
V.obj = () => { const o = PV.o; if (o && !o.gone) return o; return (PV.o = H.isHome() ? IN.objs.find(q => q.k === 'fc_guest' && !q.kin && q.opt.it) || null : null); };
V.top = o => IN.objs.find(q => q.k === 'fc_guest_top' && q.kin === o.id) || null;
V.floor = o => PV.y[lvl(o.opt)];
V.loc = (o, x, z) => { const a = o.r * PI / 2, c = Math.round(cos(a)), s = Math.round(sin(a)); return [o.x + c * x + s * z, o.z - s * x + c * z]; };
let COL = [], key = '';
const clear = () => { for (const c of COL) { const i = XX.colliders.indexOf(c); if (i >= 0) XX.colliders.splice(i, 1); } COL = []; key = ''; };
function solid(o) {
  const l = lvl(o.opt), add = (x, z, q) => { const p = V.loc(o, x, z), w = IN.toWorld(p[0], p[1]), c = Object.assign({ x: w[0], z: w[1], bot: IN.O[1] + o.y - .2, top: IN.O[1] + o.y + 1.2, noCam: 1, interior: 1 }, q); if (c.hw != null) { if (o.r & 1) { const t = c.hw; c.hw = c.hd; c.hd = t; } c.yaw = 0; } COL.push(c); XX.colliders.push(c); };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(sx * W, sz * W, { r: .13, top: IN.O[1] + o.y + 2.4 }); const t = l === 1 ? .05 : l === 2 ? .20 : .10, e = l === 2 ? .10 : 0;
  add(0, -W + e, { hw: W, hd: t }); for (const s of [-1, 1]) add(s * (W - e), 0, { hw: t, hd: W }); add(PV.table[0], PV.table[1], { r: l === 2 ? .50 : .45 }); for (const s of PV.seats) add(s[0], s[1], { r: .19 }); if (l > 1) { add(-1.04, 1.31, { hw: .28, hd: .10 }); add(1.07, 1.28, { r: .15 }); }
}
(XX.groundFns = XX.groundFns || []).push(Object.assign(function (x, z) { const o = IN.active && COL.length ? PV.o : null; if (!o || o.held || o.gone) return -1e9; const dx = Math.abs(x - IN.O[0] - o.x), dz = Math.abs(z - IN.O[2] - o.z); if (dx > 1.70 || dz > 1.70) return -1e9; return IN.O[1] + o.y + V.floor(o); }, { label: 'home:pavilion' }));

// ---- 亭頂：走近就散開 ---------------------------------------------------------------------------------------------------------------------------------------
let fd = 0; V.open = () => false;      // open：2-people 有人在說話時回 true
IN._on.push({
  close() { clear(); PV.o = null; fd = 0; },
  tick(dt) {
    const o = V.obj(); if (!o) { if (COL.length) clear(); return; } const k = [o.id, o.x, o.z, o.r, o.y, lvl(o.opt), o.held ? 1 : 0].join(); if (k !== key) { clear(); if (!o.held) solid(o); key = k; }
    let t = V.top(o); if (t && !o.held && lvl(t.opt) !== lvl(o.opt)) { H.kin(o); t = V.top(o); } if (!t) return;
    const a = IN.toRoom(P.x, P.z), d = Math.max(Math.abs(a[0] - o.x), Math.abs(a[1] - o.z)), bx = a[0] - o.x, bz = a[1] - o.z, u = bx * sin(IN.YAW) + bz * cos(IN.YAW), v = Math.abs(bx * cos(IN.YAW) - bz * sin(IN.YAW)), scene = H.facPlaying, want = scene ? 0 : H.place && H.place.on || o.held ? .55 : d < (V.busyIn && V.busyIn() ? 5 : 2.3) || V.open() || u > 0 && u < 4.4 && v < 2.1 ? 1 : 0;
    fd += (want - fd) * (1 - Math.exp(-dt * 7)); if (Math.abs(fd - want) < .01) fd = want; t.ghost = fd > .985 ? 0 : fd; t.hide = fd > .985;
  }
});
Object.defineProperty(V, 'roof', { get: () => fd });
// 蓋好先擺在留給它的位子：門朝院門那一側（docs/modules/home-earth.md）
const WISH = { tian: [[34.5, 34, 3], [34.5, 34, 0]], huang: [[18, 20, 3], [19, 20, 3]], xuan: [[20.25, 29.25, 3], [20.25, 22.5, 3]], di: [[24.25, 32.75, 3], [23.25, 32.75, 3], [23.25, 31.25, 3], [22.5, 32, 3], [22.5, 32.5, 3]] };
{ const f = H.facSpot; H.facSpot = function (id) { if (id === 'guest' && H.isHome()) for (const [x, z, r] of WISH[H.state().tier] || []) { const c = IN.canPlace('fc_guest', x, z, r, {}); if (c.ok && IN.allReach({ k: 'fc_guest', x: c.x, z: c.z, r })) return { x: c.x, z: c.z, r }; } return f.apply(this, arguments); }; }
})();
