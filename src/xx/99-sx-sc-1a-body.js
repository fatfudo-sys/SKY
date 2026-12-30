// 99-sx-sc-1a-body.js — 〈鎮西關・獸潮〉的獸群：四種身體（花鹿、灰鬃狼、鐵脊山豕、裂岩猿）。
//   · 身體用 XX.mobKit 的零件做（連皮的一張面、肌肉、毛色、獠牙），每種四級細度（遠處那一級只有三、四百面）；一種三副花色，花色放在貼圖裡，所以一種獸一次就畫得完。
//   · 動作（1b）、模擬（1c）、畫（1d）各在自己的檔。說明見 docs/modules/fuben-shouchao-herd.md
const XX = window.XX, KIT = XX && XX.mobKit; if (!KIT || !KIT.defs || !KIT.defs.deer || !KIT.defs.greywolf || !KIT.defs.ironboar || !KIT.defs.ape) return;
const SC = XX.shouchao = XX.shouchao || {}, { sst, clamp } = KIT.math, abs = Math.abs, max = Math.max, min = Math.min, sin = Math.sin, as = Object.assign;
const D0 = KIT.defs, BO = { kinds: ['deer', 'wolf', 'boar', 'ape'] };

// 硬的零件（蹄、角、獠牙、毛束）在哪一級還看得到，由這裡改；原來那一隻不受影響
const edit = (b, fn) => { const h0 = b._h; b._h = function (o, d) { const q = as({}, o), r = fn(q, d); return h0.call(this, r || q, d); }; };
const dark = c => c && c[0] < .1;
const tint = (v, m, sat) => { const l = v.r * .3 + v.g * .55 + v.bl * .15, k = sat == null ? 1 : sat; v.r = (l + (v.r - l) * k) * m[0]; v.g = (l + (v.g - l) * k) * m[1]; v.bl = (l + (v.bl - l) * k) * m[2]; };

// ================= 花鹿：角另掛一根骨頭，沒有角的母鹿把它收掉 =================
function deerBody(b) {
  edit(b, o => { if (o.mode === 'crystal') { o.mode = 'bone'; o.col = [.72, .62, .48]; o.em = 0; o.lod = 0; } else if (dark(o.col)) o.lod = min(o.lod == null ? 1 : o.lod, 1); else if (o.seg === 20) { o.lod = 3; o.far = 1; o.seg = 14; o.sides = 6; } else if (o.pow === .72) { o.lod = 3; o.far = 1; o.seg = 5; o.sides = 5; } else if (o.mode === 'eye' || o.iris) o.lod = 1; });
  D0.deer.body(b); b.bone('horn', 'head', [0, 1.325, .552], { flow: [0, 1, 0] }); const k = b.bi.horn; for (const h of b.hard) { let y = 9; for (let i = 1; i < h.P.length; i += 3) y = min(y, h.P[i]); if (y > 1.30 && h.o.mode === 'bone') for (let i = 0; i < h.B.length; i += 3) h.B[i] = h.B[i + 1] = k; }
}
// 白斑不畫在頂點上（遠處面少，會糊成一大塊一大塊）：這裡只標出哪裡有斑（pat ≤ .22），一點一點由著色器畫，每隻都不同；臀後那一塊白照舊
const deerCoat = (v, V) => {
  D0.deer.coat(v, V); if (V.t) tint(v, V.t, V.s); const hd = v.w('head') + v.w('muz') + v.w('jaw') + v.w('nose') + v.w('ear') + v.w('earIn'), y = v.y, z = v.z; if (hd > .02 || v.w('tail') > .3) return;
  const leg = max(v.w('leg'), v.w('fet')), fl = max(v.w('trunk'), v.w('thigh') * sst(.60, .70, y), v.w('rump')) * (1 - min(1, leg)), rp = sst(-.500, -.550, z + (y - .8) * .15) * sst(.62, .70, y); v.pat = 0; v.mark([.80, .75, .66], max(rp, .22 * fl * sst(.62, .72, y) * sst(.38, .26, z) * (V.spot == null ? 1 : V.spot)));
};

// ================= 灰鬃狼：肩到頭後面一道立起來的鬃，遠處也看得出來 =================
const MANE = [[.520, 1.030, .060], [.460, 1.015, .080], [.395, .990, .096], [.325, .965, .104], [.250, .945, .100], [.170, .925, .084], [.085, .905, .062]];
function wolfBody(b) {
  edit(b, o => { if (o.mode === 'eye' || o.iris) o.lod = 1; }); D0.greywolf.body(b);
  b.with({ res: .0165, k: .035, tag: 'mane' }, () => { for (const [z, y, h] of MANE) { const bn = z > .42 ? 'neck1' : z > .27 ? 'neck' : 'chest'; b.cap(bn, [0, y - .075, z + .03], [0, y - .02 + h * .55, z - h * .72], .046, .008, { flat: [[1, 0, 0], .62] }); } });
  b.mirror(() => b.with({ res: .0175, k: .04, tag: 'mane' }, () => { for (const [y, z, x, l] of [[.90, .40, .085, .12], [.83, .36, .100, .13], [.76, .36, .085, .12]]) b.cap(z > .38 ? 'neck' : 'chest', [x * .8, y, z + .05], [x * 1.28, y - .045, z - l], .046, .010, { flat: [[1, 0, .2], .6] }); }));
  // 鬃上的毛束：短而密，往後倒，貼著鬃長
  for (let i = 0; i < 66; i++) { const u = i / 65, k = u * (MANE.length - 1), j = min(MANE.length - 2, k | 0), f = k - j, z = MANE[j][0] + (MANE[j + 1][0] - MANE[j][0]) * f, y = MANE[j][1] + (MANE[j + 1][1] - MANE[j][1]) * f, h = (MANE[j][2] + (MANE[j + 1][2] - MANE[j][2]) * f) * (.85 + .35 * ((i * .618) % 1)), x = ((i * 7) % 5 - 2) * .015, c = (i * 5) % 3, lay = 1 - abs(x) * 9; b.strip(z > .42 ? 'neck1' : z > .27 ? 'neck' : 'chest', [[x, y - .055, z + .02], [x * 1.9, y + h * .26 * lay, z - h * .52], [x * 2.9, y + h * .24 * lay, z - h * 1.45]], [.022, .024, .003], i % 3 ? [1, .5 * (i % 3 - 1.5), .3] : [1, 0, .3], { mode: 'hair', col: [[.20, .19, .185], [.25, .24, .23], [.15, .145, .145]][c], col2: [[.52, .50, .47], [.62, .60, .56], [.40, .385, .375]][c], cup: .25, seg: 3, lod: 1 }); }
}
const wolfCoat = (v, V) => { D0.greywolf.coat(v, V); const m = min(1, v.w('mane') * 1.3); if (m > .02) { const n = v.fbm(26, 9), tip = sst(.02, .10, v.z < .5 ? -(v.ny) * .1 + .06 : .04); v.mix(V.mane || [.215, .205, .205], m * .75).mix([.52, .50, .48], m * sst(.45, .8, n) * .45 * (.4 + tip)); v.fur = max(v.fur, .05 * m); v.lean = .5; v.pat *= 1 - m; } };

// ================= 鐵脊山豕：背上一片一片的鐵色硬皮 =================
function boarBody(b) { edit(b, o => { if (o.mode === 'eye' || o.iris) o.lod = 1; else if (o.mode === 'bone' && dark(o.col)) o.lod = min(o.lod == null ? 1 : o.lod, 1); else if (o.mode === 'bone' && o.seg === 9) { o.lod = 3; o.far = 1; o.seg = 7; o.sides = 6; } }); D0.ironboar.body(b); }
const boarCoat = (v, V) => { D0.ironboar.coat(v, V); if (V.t) tint(v, V.t, V.s); };

// ================= 裂岩猿：不要身上的礦，只留肩背幾塊裂開的石片 =================
function apeBody(b) {
  let k = 0; edit(b, o => { if (o.mode === 'eye' || o.iris) o.lod = 1; else if (o.mode === 'metal' || o.mode === 'stone') { k++; o.mode = 'stone'; o.metal = 0; o.rough = .92; o.col = [.40, .375, .34]; o.col2 = [.52, .49, .44]; o.faces = 9; o.lod = 1; } });
  D0.ape.body(b); const keep = h => h.o.mode !== 'stone' || (() => { let y = 0, n = h.P.length / 3, r = 0, x = 0; for (let i = 0; i < h.P.length; i += 3) { y += h.P[i + 1] / n; x += h.P[i] / n; } for (let i = 0; i < h.P.length; i += 3) r = max(r, abs(h.P[i + 1] - y), abs(h.P[i] - x)); return y > 1.3 && r > .055; })();
  b.hard = b.hard.filter(keep); b.pts = b.pts.filter(p => p.n !== 'oreS' && !(p.n === 'ore' && p.p[1] < 1.3));
}
const apeCoat = (v, V) => { D0.ape.coat(v, V); if (V.t) tint(v, V.t, V.s); };

// ================= 登記 =================
// size：各種的個頭（倍）；h 肩高；len 身長；r 半寬（碰撞與接觸影）
const reg = (n, base, o) => KIT.register(n, as({}, D0[base], { lazy: true, onCall: true, hardPaint: null, scale: 1, variantOf: null }, o));
reg('scDeer', 'deer', { tris: [13000, 3600, 1000, 330], body: deerBody, coat: deerCoat, variants: { '': { t: [.98, .99, 1.02], s: .74 }, b: { t: [.62, .68, .78], s: .62, spot: .5 }, c: { t: [1.14, 1.10, 1.0], s: .64 } } });
reg('scWolf', 'greywolf', { tris: [13500, 3600, 1000, 330], resK: 2.05, body: wolfBody, coat: wolfCoat, keep: (x, y, z) => (z > .6 && y > .85 ? 1.6 : 0),
  variants: { '': { back: [.235, .225, .225], mid: [.44, .42, .40], tan: [.42, .375, .315], cream: [.62, .59, .535] }, b: { back: [.120, .115, .120], mid: [.255, .245, .245], tan: [.33, .30, .27], cream: [.50, .48, .45], mane: [.105, .10, .105] }, c: { back: [.33, .285, .235], mid: [.56, .485, .39], tan: [.50, .385, .265], cream: [.66, .60, .50], mane: [.30, .265, .235] } } });
const ib = D0.ironboar.variants[''];
reg('scBoar', 'ironboar', { tris: [14500, 3800, 1050, 340], body: boarBody, coat: boarCoat, keep: (x, y, z) => (z > .8 ? 1 : 0), variants: { '': as({}, ib), b: as({}, ib, { t: [1.25, 1.02, .84], s: 1.15 }), c: as({}, ib, { t: [.66, .68, .74], s: .7 }) } });
reg('scApe', 'ape', { tris: [15000, 3900, 1080, 350], body: apeBody, coat: apeCoat, keep: (x, y, z) => (z > .70 && y > 1.28 ? 1.4 : 0), variants: { '': { fur: [.36, .325, .285], dark: [.26, .23, .20], grey: [.54, .505, .455], skin: [.25, .215, .20] }, b: { fur: [.265, .255, .255], dark: [.185, .178, .180], grey: [.44, .43, .42] }, c: { fur: [.46, .36, .255], dark: [.33, .25, .175], grey: [.62, .53, .42], skin: [.29, .23, .20] } } });
BO.K = {
  deer: { i: 0, m: 'scDeer', h: 1.0, len: .95, r: .30, size: [.98, 1.22], horn: 'horn', step: 3.15, trot: 1.75, top: 11.5, mass: .8, sh: [.34, .95] },
  wolf: { i: 1, m: 'scWolf', h: .86, len: .80, r: .26, size: [1.02, 1.28], step: 2.75, trot: 1.45, top: 10.5, mass: .7, sh: [.30, .84] },
  boar: { i: 2, m: 'scBoar', h: .93, len: .95, r: .36, size: [1.05, 1.42], step: 1.95, trot: 1.20, top: 9.0, mass: 1.6, sh: [.38, .95] },
  ape: { i: 3, m: 'scApe', h: 1.5, len: .85, r: .52, size: [.80, .98], step: 2.55, trot: 1.70, top: 9.0, mass: 1.7, sh: [.58, .90] }
};
SC.herdBody = BO;
