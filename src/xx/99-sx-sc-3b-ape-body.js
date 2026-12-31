// 99-sx-sc-3b-ape-body.js — 〈鎮西關・獸潮〉裂岩猿王的身子 'scApeKing'：手比腿粗、拳頭拖到地上的老猿，背上長著一整塊層層疊疊的岩板。
//   · 岩板 slab 自己一根骨頭（跟著身子晃，慢半拍）；板縫裡的紅光走發光頻道 1，隨 e.scRage 0…1 亮起來。肩膀、前臂外側結著碎岩；頭上一圈灰白的長鬃，下排兩根獠牙往上翹。
//   · 右拳抓的那塊城磚 merlon（拔雉堞丟人用）平常縮成零。姿勢讀 e.scDizzy（撞暈）、e.scAir（騰空 0…1）、e.scLand（落地的那一下 0…1）。打法在 3f。
const XX = window.XX, KIT = XX && XX.mobKit; if (!KIT || !KIT.anim || !KIT.chunk || !KIT.defs) return;
const { sst, clamp, norm3, mix3 } = KIT.math, AN = KIT.anim, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, as = Object.assign, lerp = (a, b, t) => a + (b - a) * t, fr = x => x - Math.floor(x), gs = (x, w) => Math.exp(-x * x / (w * w)), hash = i => fr(sin(i * 91.7 + 3.1) * 437.5);

const L = {
  body: [0, 1.13, -.10], hips: [0, .96, -.46], chest: [0, 1.25, .14], neck: [0, 1.42, .42], neck1: [0, 1.44, .56], head: [0, 1.42, .67], jaw: [0, 1.314, .776], ear: [.147, 1.457, .726],
  scap: [.21, 1.47, .20], hum: [.450, 1.365, .29], rad: [.610, .800, .20], mc: [.535, .305, .37], pawF: [.535, .140, .395],
  fem: [.185, .90, -.46], tib: [.300, .535, -.165], mt: [.250, .140, -.470], pawH: [.265, .055, -.265]
};
const HD = { at: [0, 1.47, .58], s: 1.25, by: [0, -.05, .09] }, HAND = { at: [.386, .018, .345], s: 1.36, by: [.149, 0, .050] }, FOOT = { at: [.224, .0, -.430], s: 1.12, by: [.026, 0, -.040] };
const SAND = [.300, .238, .178], SAND2 = [.420, .335, .245], DARKR = [.165, .130, .105];
const rock = (b, bone, c, r, seed, rot, o) => KIT.chunk(b, bone, c, r, seed, as({ rot, mode: 'stone', col: mix3(SAND, DARKR, hash(seed) * .55), col2: mix3(SAND2, SAND, hash(seed + 3) * .7), rough: .93, faces: 15, lod: max(r[0], r[1], r[2]) > .09 ? 2 : 1 }, o));

function apeBody(b) {
  KIT.quadBones(b, L); b.bone('slab', 'chest', [0, 1.42, -.02], { flow: [0, 1, -.3] }); b.sfx = 'R'; b.s = -1; b.bone('rock', 'pawF', [.535, .02, .42], { flow: [0, -1, 0] }); b.sfx = ''; b.s = 1;
  b.with({ res: .032, k: .11 }, () => {
    b.ell('chest', [0, 1.175, .150], [.440, .375, .385], { rot: [-.25, 0, 0], tag: 'ribs' }); b.ell('chest', [0, 1.415, .130], [.385, .175, .300], { rot: [.12, 0, 0], tag: 'ribs' });
    b.cap(['body', 'hips'], [0, 1.070, -.05], [0, .955, -.44], .355, .240, { tag: 'waist', k: .13 }); b.ell('body', [0, .915, -.115], [.340, .285, .350], { tag: 'belly', k: .12 }); b.ell('hips', [0, .905, -.515], [.215, .210, .185], { rot: [-.3, 0, 0], tag: 'rump' });
    b.cap(['chest', 'neck1'], [0, 1.440, .190], [0, 1.445, .540], .250, .190, { tag: 'neck', k: .10 }); b.cap(['chest', 'neck1'], [0, 1.240, .360], [0, 1.320, .600], .225, .150, { tag: 'neck', k: .08 });
  });
  b.mirror(() => {
    b.with({ res: .027, k: .06 }, () => {
      b.ell('chest', [.165, 1.130, .445], [.195, .175, .110], { rot: [-.10, .32, 0], tag: 'pec', k: .05 }); b.cap(['neck', 'scap'], [.095, 1.530, .360], [.340, 1.490, .230], .125, .140, { tag: 'neck', k: .10 });
      b.ell('scap', [.275, 1.390, .060], [.150, .235, .205], { rot: [.35, .1, -.35], tag: 'ribs', k: .10 }); b.ell(['scap', 'hum'], [.485, 1.370, .265], [.185, .225, .205], { rot: [.05, 0, .28], tag: 'shoulder', k: .07 });
      b.cap('hum', [.495, 1.240, .320], [.600, .870, .260], .130, .098, { bulge: .020, tag: 'arm', k: .07 }); b.cap('hum', [.515, 1.230, .180], [.615, .830, .135], .128, .090, { bulge: .022, tag: 'arm', k: .07 });
      b.cap(['fem', 'tib'], [.180, .860, -.460], [.292, .560, -.195], .186, .112, { tag: 'thigh', k: .08 }); b.cap(['fem', 'tib'], [.165, .840, -.550], [.272, .470, -.320], .122, .074, { tag: 'thigh', k: .07 });
    });
    b.with({ res: .0205, k: .04 }, () => {
      b.cap(['hum', 'rad'], [.612, .840, .175], [.612, .765, .190], .098, .110, { tag: 'arm', k: .045 }); b.cap('rad', [.606, .770, .215], [.542, .350, .360], .134, .084, { bulge: .034, tag: 'fore', k: .05 });
      b.cap('rad', [.640, .730, .205], [.590, .460, .330], .088, .050, { bulge: .014, tag: 'fore', k: .045 }); b.ell(['rad', 'mc'], [.536, .305, .370], [.086, .072, .066], { tag: 'fore', k: .03 });
      b.cap('tib', [.294, .535, -.190], [.253, .190, -.450], .106, .062, { bulge: .012, tag: 'shin', k: .045 }); b.cap('tib', [.278, .440, -.300], [.250, .200, -.490], .060, .034, { tag: 'shin', k: .04 }); b.ell(['tib', 'mt'], [.250, .142, -.468], [.056, .060, .060], { tag: 'shin', k: .03 });
    });
    b.xf(HAND.at, HAND.s, HAND.by, () => b.group(.020, () => b.with({ res: .0125, k: .014, tag: 'hand' }, () => {
      b.cap('mc', [.386, .262, .328], [.386, .140, .342], .052, .056, { flat: [[1, 0, 0], 1.42], k: .02 });
      for (let i = 0; i < 4; i++) { const x = .386 + (i - 1.5) * .0435, l = i === 0 || i === 3 ? .92 : 1; b.cap('pawF', [x, .130, .352], [x, .046, .352 + .046 * l], .0285, .0265, { bulge: .001 }); b.cap('pawF', [x, .040, .352 + .042 * l], [x, .030, .318], .0255, .0205, { k: .010 }); b.cap('pawF', [x, .032, .314], [x, .078, .300], .0205, .0170, { k: .008 }); }
      b.cap('pawF', [.330, .205, .345], [.316, .120, .342], .026, .0195, { k: .014 }); b.cap('pawF', [.316, .120, .342], [.330, .085, .322], .0190, .0150, { k: .008 });
    })));
    b.xf(FOOT.at, FOOT.s, FOOT.by, () => b.group(.024, () => b.with({ res: .0140, k: .018, tag: 'foot' }, () => {
      b.cap('mt', [.224, .062, -.452], [.236, .058, -.270], .052, .056, { flat: [[0, 1, 0], .84], k: .025 }); b.ell('mt', [.224, .058, -.470], [.050, .054, .052], { k: .025 });
      for (let i = 0; i < 4; i++) { const x = .222 + i * .0335, z = -.108 - i * .017 - (i === 0 ? .012 : 0); b.cap('pawH', [x + .002, .046, -.232], [x + .010, .030, z], .0225, .0185, { bulge: .002 }); } b.cap('mt', [.190, .050, -.330], [.142, .036, -.205], .030, .0240, { bulge: .003 });
    })));
  });
  b.xf(HD.at, HD.s, HD.by, () => apeHead(b));
  // ---- 背上的岩板：三大塊直立的山岩並排往後斜，中間那塊比頭還高；板腳一圈碎岩咬住肩背 ----
  const T = -.62, cT = cos(T), sT = sin(T), P = (u, v, n) => [u, 1.500 + cT * v + sT * n, -.045 + sT * v - cT * n], RK = (c, r, sd, rx, ry, rz, o) => KIT.chunk(b, 'slab', c, r, sd, as({ rot: [T + (rx || 0), ry || 0, rz || 0], mode: 'stone', col: mix3(SAND, DARKR, .1 + .5 * hash(sd + 2)), col2: mix3(SAND2, [.50, .42, .32], hash(sd + 4)), rough: .95, faces: 19, lod: 2 }, o));      // u 左右、v 沿板往上、n 往背後
  RK(P(.015, .330, .030), [.250, .560, .150], 3, 0, .05, .03, { faces: 24 }); RK(P(.300, .215, .015), [.205, .420, .135], 14, .04, -.22, -.20, { faces: 22 }); RK(P(-.285, .245, .020), [.200, .450, .130], 25, .02, .20, .17, { faces: 22 });
  RK(P(.165, .180, .135), [.180, .300, .090], 36, .10, -.10, -.08); RK(P(-.130, .235, .150), [.170, .340, .085], 47, .08, .12, .10); RK(P(.020, .080, .185), [.240, .230, .085], 58, .14, 0, .02);      // 背後再疊一層
  for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + .3, k = .070 + .060 * hash(i + 70), u = cos(a) * .44, n = sin(a) * .17; RK(P(u, -.015 - .10 * abs(cos(a)) + .05 * hash(i + 90), .04 + n), [k, k * .85, k * 1.05], i * 7 + 61, hash(i) - .5, hash(i + 1), hash(i + 2) - .5 - .5 * cos(a), { faces: 13, lod: i & 1 ? 1 : 2 }); }
  // 板縫裡的紅光：三塊之間的直縫、板面上的裂紋
  const GL = (pts, w, o) => b.rod('slab', pts, pts.map((_, i) => i === 0 || i === pts.length - 1 ? .002 : w), as({ mode: 'crystal', col: [1, .24, .07], col2: [1, .48, .18], em: 1, ch: 1, sides: 4, seg: pts.length * 2, lod: 2, ao: false }, o)), zig = (u0, v0, u1, v1, n, m, sd, w) => { const q = []; for (let i = 0; i <= m; i++) { const t = i / m; q.push(P(lerp(u0, u1, t) + (i % m ? (hash(sd + i) - .5) * .055 : 0), lerp(v0, v1, t), n + .012 * hash(sd + i * 3))); } GL(q, w); };
  zig(.180, -.05, .200, .560, .148, 7, 3, .013); zig(-.165, -.05, -.150, .620, .152, 7, 13, .013); zig(.02, .30, .01, .800, .176, 6, 23, .012); zig(.16, .02, .185, .60, -.118, 6, 33, .011); zig(-.15, .02, -.165, .62, -.112, 6, 43, .011); zig(.01, .40, .06, .80, -.128, 5, 53, .009); zig(-.30, .12, -.14, .30, .175, 4, 63, .009); zig(.30, .10, .14, .26, .170, 4, 73, .009); zig(-.05, .05, .02, .30, .262, 4, 83, .010); zig(.12, .02, .02, .20, .258, 3, 93, .008);
  // 板頂、板縫裡的枯草
  for (let i = 0; i < 56; i++) { const g = i % 7, h = hash(i * 1.7), p = P([.02, .30, -.29, .17, -.15, .36, -.36][g] + (h - .5) * .20, [.80, .56, .62, .42, .50, .05, .06][g] - .10 * abs(h - .5), [.02, .02, .02, .13, .14, .10, .10][g] + .08 * (hash(i + 3) - .5)), l = .07 + .11 * hash(i + 8), a = hash(i * 2.9) * TAU; b.strip('slab', [[p[0], p[1] - .03, p[2]], [p[0] + cos(a) * l * .3, p[1] + l * .7, p[2] + sin(a) * l * .25 - .02], [p[0] + cos(a) * l * .8, p[1] + l * .9, p[2] + sin(a) * l * .7 - .05]], [.0050, .0058, .0004], [sin(a), 0, -cos(a)], { mode: 'hair', col: [.22, .18, .09], col2: [.56, .47, .26], seg: 3, lod: 0 }); }
  // ---- 肩、前臂、膝上結的碎岩 ----
  const put = (bn, p, n, sz, sd, k) => { n = norm3(n); rock(b, bn, [p[0] + n[0] * sz * .15, p[1] + n[1] * sz * .15, p[2] + n[2] * sz * .15], [sz * (.85 + .3 * hash(sd)), sz * (k || .62), sz * (.9 + .4 * hash(sd + 1))], sd, [Math.atan2(n[2], n[1]), 0, -Math.asin(n[0])]); b.point(sz > .06 ? 'ore' : 'oreS', p); };
  b.mirror(s => { const q = s > 0 ? 0 : 300; for (const [bn, p, n, sz, h] of [['hum', [.560, 1.500, .300], [.62, .75, .12], .125, .6], ['hum', [.640, 1.400, .250], [.92, .38, 0], .115, .6], ['hum', [.560, 1.480, .165], [.55, .72, -.42], .100, .65], ['hum', [.655, 1.290, .310], [.96, .05, .25], .085, .6], ['hum', [.645, 1.270, .185], [.92, .0, -.38], .078], ['scap', [.420, 1.590, .300], [.32, .94, .10], .095, .7],
    ['rad', [.725, .710, .200], [.94, .20, -.25], .105, .62], ['rad', [.712, .600, .250], [.95, .02, -.25], .100, .62], ['rad', [.680, .490, .300], [.93, -.05, -.30], .080, .62], ['rad', [.655, .690, .100], [.52, .25, -.80], .078], ['rad', [.640, .570, .165], [.62, 0, -.78], .066], ['rad', [.700, .620, .330], [.80, .05, .58], .058], ['rad', [.625, .400, .320], [.88, 0, -.42], .050], ['mc', [.560, .275, .430], [.25, .35, .90], .052, .5], ['mc', [.500, .285, .432], [-.15, .35, .92], .046, .5],
    ['tib', [.345, .560, -.090], [.55, .30, .78], .058], ['fem', [.340, .720, -.330], [.90, .30, .25], .056]]) put(bn, p, n, sz * (.9 + .2 * hash(q + p[1] * 9)), q + Math.round(p[1] * 97 + p[2] * 53), h); });
  // ---- 長毛：頭後一圈灰白鬃、肩上與前臂的長毛 ----
  for (let i = 0; i < 150; i++) { const sd = i & 1 ? 1 : -1, a = .05 + 2.5 * hash(i * 1.31), u = hash(i * 2.7 + 1), z = lerp(.635, .400, u), cy = 1.425, R = lerp(.215, .275, u), nx = sin(a), ny = cos(a), X = nx * R, Y = cy + ny * R * (a > 1.5 ? 1.12 : 1), l = (.17 + .10 * sst(.6, 2.2, a)) * (.65 + .6 * hash(i + 9)), c = i % 3; b.strip(u > .5 ? 'neck' : 'neck1', [[sd * (X - nx * .02), Y - ny * .02, z], [sd * (X + nx * .070), Y + ny * .060 - l * .16, z - l * .28], [sd * (X + nx * .085), Y + ny * .050 - l * .70, z - l * .62]], [.0170, .0195, .0010], [.4 * sd * hash(i), .1, 1], { mode: 'hair', col: [[.30, .265, .225], [.40, .36, .31], [.22, .19, .16]][c], col2: [[.66, .62, .55], [.76, .72, .65], [.50, .46, .40]][c], cup: .3, seg: 4, lod: i % 3 ? 0 : 1 }); }
  b.mirror(s => { for (let i = 0; i < 46; i++) { const q = i + (s > 0 ? 0 : 77), u = hash(q * 1.3), a = -2.6 + 3.4 * hash(q * 2.1), y = lerp(1.18, .42, u), up_ = y > .82, cx = up_ ? lerp(.500, .612, (1.24 - y) / .4) : lerp(.612, .545, (.80 - y) / .45), cz = up_ ? .225 : lerp(.200, .345, (.80 - y) / .45), R = up_ ? .150 : lerp(.160, .100, (.80 - y) / .45), nx = cos(a), nz = sin(a), l = .16 * (.7 + .6 * hash(q + 4)); b.strip(up_ ? 'hum' : 'rad', [[cx + nx * R * .9, y, cz + nz * R * .9], [cx + nx * (R + .035), y - l * .5, cz + nz * (R + .035)], [cx + nx * (R + .030), y - l, cz + nz * (R + .030) - .03]], [.0135, .0150, .0008], [-nz, .1, nx], { mode: 'hair', col: [[.17, .115, .075], [.24, .165, .105]][i & 1], col2: [[.42, .30, .19], [.52, .39, .25]][i & 1], cup: .3, seg: 4, lod: i % 3 ? 0 : 1 }); } });
  // ---- 拔下來的雉堞：青磚砌的一塊，灰縫看得見 ----
  b.sfx = 'R'; b.s = -1; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const o = (j & 1) * .055, q = i + j * 3 + k * 9; if (j === 2 && i === 0 && k) continue; b.block('rock', [.535 + (i - 1) * .132 + o - .03, -.075 + (j - 1) * .098, .455 + (k - .5) * .128], [.063, .0455, .061], .008, { rot: [0, (hash(q) - .5) * .08, 0], mode: 'stone', col: mix3([.25, .27, .29], [.36, .36, .35], hash(q + 2)), col2: [.34, .35, .36], rough: .95, lod: 2, ao: false }); } b.block('rock', [.535, -.080, .455], [.165, .125, .110], .01, { mode: 'stone', col: [.46, .43, .38], rough: 1, lod: 1, ao: false }); b.sfx = ''; b.s = 1;
}
function apeHead(b) {
  b.with({ res: .0135, k: .045, tag: 'head' }, () => {
    b.ell('head', [0, 1.515, .615], [.112, .090, .135], { tag: 'skull', k: .06 }); b.cap('head', [0, 1.575, .690], [0, 1.625, .540], .050, .066, { flat: [[1, 0, 0], .95], tag: 'crest', k: .06 });
    b.ell('head', [0, 1.415, .790], [.094, .068, .090], { tag: 'face', k: .035, res: .0115 }); b.ell('head', [0, 1.392, .838], [.082, .036, .050], { tag: 'face', k: .025, res: .0105 });
    b.cap('jaw', [0, 1.325, .665], [0, 1.316, .820], .084, .062, { flat: [[1, 0, 0], 1.18], tag: 'jaw', k: .016, res: .0115 }); b.ell('jaw', [0, 1.318, .850], [.066, .042, .038], { tag: 'jaw', k: .02, res: .0105 }); b.cap('head', [0, 1.525, .780], [0, 1.465, .832], .023, .024, { tag: 'face', k: .022, res: .0095 });
  });
  b.mirror(s => {
    b.with({ res: .0125, k: .035, tag: 'head' }, () => {
      b.ell('head', [.066, 1.545, .610], [.060, .085, .100], { tag: 'skull', k: .05 }); b.ell('head', [.096, 1.415, .672], [.052, .100, .078], { rot: [.1, .1, 0], tag: 'cheek', k: .045 });
      b.cap('head', [0, 1.560, .790], [.056, 1.566, .786], .0330, .0350, { tag: 'brow', k: .022, res: .0095 }); b.cap('head', [.056, 1.566, .786], [.104, 1.540, .722], .0350, .0250, { tag: 'brow', k: .022, res: .0095 });
      b.cap('head', [.088, 1.497, .738], [.055, 1.462, .788], .0265, .0240, { tag: 'face', k: .026, res: .0095 }); b.cap('head', [.034, 1.492, .802], [.060, 1.425, .846], .0110, .0130, { tag: 'ridge', k: .010, res: .0075 });
    });
    b.group(.012, () => b.with({ res: .0068, k: .010, tag: 'nose' }, () => { b.cap('head', [.012, 1.456, .860], [.0420, 1.436, .853], .0195, .0165, {}); b.cap('head', [.0420, 1.436, .853], [.014, 1.420, .874], .0140, .0110, {}); b.ell('head', [.0220, 1.4365, .878], [.0125, .0098, .018], { cut: true, k: .005, res: .0055, tag: 'nostril', rot: [.35, .35, 0] }); }));
    b.group(.012, () => b.with({ res: .0072, tag: 'ear' }, () => { b.ell('ear', [.136, 1.500, .628], [.0125, .036, .027], { rot: [0, -.45, -.1], k: .012 }); b.ell('ear', [.148, 1.500, .634], [.0100, .024, .017], { rot: [0, -.45, -.1], cut: true, k: .006, tag: 'earIn' }); }));
    b.lidEye('head', [.0520, 1.5180, .7860], .0165, [.34, -.05, 1], { gaze: [.10, 0, 1], open: [.0170, .0082], tilt: -.26, lid: .0052, iris: [.95, .44, .10], sclera: [.10, .055, .045], irisR: .72, glow: .75, lidCol: [.10, .088, .085], res: .0052 });
    b.point('cheek', [.115, 1.40, .66]); b.point('lip', [.060, 1.352, .840]); b.cap('jaw', [.088, 1.3555, .745], [.060, 1.3530, .892], .0050, .0046, { cut: true, k: .006, res: .0080 });
    // 下排獠牙翹到鼻翼旁邊
    const T = { mode: 'bone', col: [.44, .36, .24], col2: [.82, .76, .62], rough: .28, lod: 2, seg: 8, sides: 8 };
    b.spike('jaw', [.0560, 1.330, .850], [.0800, s > 0 ? 1.448 : 1.425, .868], .0185, as({ bend: [.018, -.012, .030], pow: .62 }, T)); b.spike('jaw', [.0730, 1.330, .815], [.0920, 1.392, .820], .0120, as({ bend: [.010, -.004, .010] }, T, { lod: 1 })); b.spike('head', [.0420, 1.370, .846], [.0400, 1.322, .852], .0110, as({ bend: [.002, 0, .006] }, T, { lod: 0 }));
    for (let i = 0; i < 3; i++) { b.spike('head', [.008 + i * .0140, 1.370, .864 - i * .003], [.008 + i * .0140, 1.3480, .865 - i * .003], .0078, as({}, T, { pow: .35, flat: [[0, 0, 1], .6], lod: 0 })); b.spike('jaw', [.007 + i * .0130, 1.336, .866 - i * .002], [.007 + i * .0130, 1.355, .867 - i * .002], .0070, as({}, T, { pow: .35, flat: [[0, 0, 1], .6], lod: 0 })); }
    // 眉骨上結的岩片
    for (const [x, y, z, k, sd] of [[.030, 1.598, .770, .034, 5], [.076, 1.590, .748, .030, 6], [.108, 1.566, .700, .026, 7]]) { rock(b, 'head', [x, y, z], [k, k * .5, k * .9], sd + (s > 0 ? 0 : 20), [.5, .2, -.35 * x * 10], { lod: 2, faces: 12 }); b.point('oreS', [x, y - .012, z]); }
    // 腮鬍
    for (let i = 0; i < 26; i++) { const q = i + (s > 0 ? 0 : 50), u = hash(q * 1.7), x = lerp(.030, .135, u), y = lerp(1.285, 1.400, u * u), z = lerp(.840, .640, u), l = .055 + .075 * hash(q + 3); b.strip(u < .7 ? 'jaw' : 'head', [[x, y + .015, z], [x * 1.12, y - l * .45, z - .008], [x * (.95 + .3 * hash(q)), y - l, z - .03]], [.0068, .0078, .0005], [.3, .05, 1], { mode: 'hair', col: [.33, .295, .25], col2: [.76, .72, .65], cup: .3, seg: 4, lod: i % 3 ? 0 : 1 }); }
  });
  b.mouth('jaw', [.082, 1.3555, .752], [.060, 1.3530, .888], { gap: .0060, res: .0085, tongue: false }); b.ball('jaw', [0, 1.3440, .800], [.040, .0060, .050], { mode: 'skin', col: [.40, .16, .16], col2: [.50, .24, .23], rough: .3, lod: 0 });
}
function apeCoat(v) {
  const fur = [.345, .250, .170], dark = [.190, .138, .098], och = [.520, .395, .250], ash = [.560, .520, .455], skin = [.205, .172, .160], deep = [.075, .060, .056], pale = [.345, .295, .265], y = v.y, z = v.z, ax = abs(v.x), n = v.fbm(6, 3), n2 = v.fbm(21, 7);
  const arm = min(1, v.w('arm') + v.w('shoulder')), fore = v.w('fore'), leg = min(1, v.w('thigh') + v.w('shin')), hand = v.w('hand'), foot = v.w('foot'), hd = min(1, v.w('head') + v.w('skull') + v.w('crest') + v.w('cheek') + v.w('jaw') + v.w('face') + v.w('brow') + v.w('ridge') + v.w('nose') + v.w('lid')), ear = min(1, v.w('ear') + v.w('earIn')), up = sst(-.1, .75, v.ny);
  v.base(fur).mix(dark, .60 * min(1, fore + leg * .8)).mix(och, .55 * sst(.42, .72, n) * (1 - leg)).mix(ash, v.w('neck') * sst(1.2, 1.45, y) * .55); v.mark(dark, min(.5, .5 * sst(.40, .9, n2 + .15) * (1 - hd)));
  v.fur = .058 + .020 * n; v.lean = .64; v.tip = .5 * (.4 + .6 * up); v.fur = lerp(v.fur, .080 + .020 * n, arm); v.fur = lerp(v.fur, .095 * sst(.26, .46, y) + .012, min(1, fore)); v.fur = lerp(v.fur, .070, leg); if (fore > .3) { v.lean = .58; v.comb(v.side * .25, -.62, -.72, .55 * fore); } if (arm > .3) v.comb(v.side * .15, -.95, -.35, .6 * arm);
  const bare = sst(.10, .55, v.nz * .75 - .62 * v.ny + (n2 - .5) * .35) * sst(.350, .250, ax + (n - .5) * .06) * sst(1.34, 1.20, y) * sst(.02, .20, z + (n2 - .5) * .08) * (1 - hd); v.mix(skin, bare).mix(pale, bare * .70 * sst(.15, .65, n2)); v.fur = lerp(v.fur, .0022, bare); v.pat *= 1 - bare; v.rough = lerp(v.rough, .64, bare); v.mix(deep, bare * .45 * sst(.030, .0, ax));
  { const f = hand * sst(.29, .20, y + (n2 - .5) * .06), g = foot * sst(.095, .050, y + (n2 - .5) * .03 + (z + .30) * -.22), q = max(f, g); v.mix(skin, q).mix(deep, q * .45 * sst(.06, .02, y)).mix([.36, .29, .215], q * .55 * sst(.45, .75, n2)); v.fur = lerp(lerp(v.fur, .030, hand), 0, q); v.fur = lerp(v.fur, .018 * (1 - g), min(1, foot)); v.pat *= 1 - q; v.rough = lerp(v.rough, .62, q); v.tip *= 1 - q; }
  v.local(HD.at, HD.s, HD.by); if (hd > .02) {
    const x = v.lx, y = v.ly, z = v.lz, hf = hd, ey = v.dist('eye') / HD.s, crown = sst(1.55, 1.60, y); const face = sst(.690, .722, z + (n2 - .5) * .020 - max(0, x - .07) * .25) * sst(1.606, 1.588, y + (n2 - .5) * .014) * sst(1.285, 1.310, y + (n2 - .5) * .01);
    v.mix(ash, hf * .75).mix(dark, hf * crown * .35); v.fur = lerp(v.fur, .034 + .030 * v.w('crest') + v.near('cheek', .02, .12) * .030, hf); v.lean = .7; v.comb((x > .02 ? v.side : 0) * .4, crown * .25 - .25 * (1 - crown), -1, hf * .6);
    if (face > 0) { const f = face * hf; v.mix([.235, .190, .172], f); v.fur *= 1 - f; v.pat *= 1 - f; v.tip *= 1 - f; v.rough = lerp(v.rough, .62, f); v.mix(pale, f * .55 * v.w('brow') * sst(.1, .8, v.ny + .3)).mix(pale, f * .30 * sst(1.41, 1.35, y) * sst(.80, .86, z)).mix(deep, f * .85 * sst(.040, .019, ey)); v.mix(deep, f * .5 * sst(.75, .45, v.ao)); v.mul(1 - f * .26 * sst(.3, .1, abs(fr(y * 58 + x * 8 + n2 * .8) - .5)) * (1 - v.w('nose'))); v.mix([.36, .135, .095], f * .45 * v.w('ridge')); v.mix(deep, f * .55 * v.w('nose') * .7); v.mix(deep, v.w('nostril')); }
    const lip = v.near('lip', .02, .10) * sst(.0070, .0025, abs(y - 1.3545)); v.mix(deep, lip * .85); if (lip > .5) v.fur = 0;
  }
  if (ear > .1) { v.mix(skin, ear * .95); v.fur *= 1 - ear; v.pat *= 1 - ear; v.trans = .3 * v.thin; v.rough = .5; }
  { const o = max(v.near('ore', .070, .150), v.near('oreS', .034, .080)); if (o > 0) { const q = sst(.15, .65, o + (n2 - .5) * .5); v.mix([.225, .175, .130], q * .8).mix([.36, .29, .21], q * sst(.5, .8, n2) * .6); v.fur *= 1 - .8 * q; v.pat *= 1 - q; v.rough = lerp(v.rough, .9, q); v.tip *= 1 - q; } }
  { const q = sst(.44, .34, Math.hypot(v.x, (y - 1.46) * .6, z + .08)) * sst(.2, .5, v.ny - .2 * v.nz); if (q > .02) { v.mix([.20, .155, .115], q * .85); v.fur *= 1 - .75 * q; v.pat *= 1 - q; } }      // 板子底下
  const mo = v.mouth(); if (mo > .02) { v.mix([.20, .060, .058], mo); v.fur *= 1 - mo; if (mo > .5) { v.fur = 0; v.mode = 'skin'; v.rough = .32; } } if (v.w('lid') > .5) { v.mix(deep, .55); v.fur = 0; v.rough = .38; }
}

// ================= 動作 =================
const G = { walk: 1.7, trot: 3.8, h: 1.12, rr: .36, lift: .10, stride: .92, bounce: .9, flex: .62, sway: 1.35, look: .8 };
const DY = L.body[1] - L.hips[1], DZ = L.body[2] - L.hips[2], CP = [0, 0];
function fist(F, u, x, y, z, lp, fy, out) { F.tx = lerp(F.tx, x, u); F.ty = lerp(F.ty, y, u); F.tz = lerp(F.tz, z, u); F.lp = lerp(F.lp, lp, u); F.fp = F.lp; F.fy = lerp(F.fy, fy, u); const p = F.pole, q = F.pole0, k = u * out; p[0] = lerp(q[0], F.side * .95, k); p[1] = lerp(q[1], -.30, k); p[2] = lerp(q[2], -.10, k); }
function apePose(r, A, e) {
  const B = r.B, s = r.st, k = A.ak, pl = A.pull, ht = A.hit, d = A.die, fl = A.fl || 0, sd = e.scSide || 1, wind = e.state === 'windup', act = max(pl, ht), t = A.t, FL = r.legs[1], FR = r.legs[3], air = clamp(e.scAir || 0, 0, 1), land = clamp(e.scLand || 0, 0, 1), dz = clamp(e.scDizzy || 0, 0, 1);
  let rear = 0, fwd = 0, dip = 0, tw = 0, jaw = .02 * (1 + A.br), nod = 0, dig = 0, up = 0; const wp = A.wp == null ? 1 : A.wp;
  if (k === 'slam') { rear = .92 * pl - .10 * ht; fwd = -.04 * pl + .19 * ht; dip = .14 * ht; nod = -.20 * pl + .12 * ht; jaw += .45 * pl + .30 * ht; }
  else if (k === 'cast') { up = wind ? sst(.42, .86, wp) : pl; dig = wind ? sst(0, .24, wp) * (1 - sst(.42, .64, wp)) : 0; rear = .80 * up + .22 * ht - .14 * dig; dip = .10 * dig; fwd = .12 * dig - .05 * up + .13 * ht; tw = -.42 * up + .50 * ht - .20 * dig + .05 * dig * sin(t * 26); nod = .10 * dig; jaw += .16 * up + .42 * ht; }
  else if (k === 'sweep') { rear = .34 * pl + .20 * ht; tw = sd * (-.60 * pl + .70 * ht); fwd = -.05 * pl + .12 * ht; dip = .06 * act; jaw += .14 * pl + .38 * ht; }
  else if (k === 'roar' || k === 'summon' || k === 'breath' || k === 'rain') { rear = .88 * act; nod = -.14 * pl - .24 * ht; jaw += .16 * pl + .62 * ht + .03 * sin(t * 34) * ht; }
  else if (k === 'leap') { dip = .26 * pl * (1 - air); fwd = -.06 * pl; rear = -.10 * pl; nod = .10 * pl; jaw += .12 * pl; }
  else if (act > 0) { dip = .10 * pl; rear = -.05 * pl + .10 * ht; fwd = -.12 * pl + .26 * ht; nod = .12 * pl - .10 * ht; jaw += .22 * pl * (1 - ht) + .5 * sin(PI * min(1, ht)); }
  if (air > 0) { rear += .55 * air; nod -= .1 * air; jaw += .45 * air; } if (land > 0) { rear -= .14 * land; dip += .26 * land; fwd += .10 * land; nod += .10 * land; jaw += .3 * land; }
  if (fl > 0) { rear += .22 * fl; tw += .22 * fl * sd; nod -= .18 * fl; jaw += .30 * fl; fwd -= .07 * fl; }
  if (dz > 0) { dip += .20 * dz; tw += .22 * dz * sin(t * 2.2); nod += dz * (.16 + .08 * sin(t * 3.1)); jaw += .22 * dz; }
  const alive = 1 - sst(0, .22, d); rear *= alive; rear = max(-.25, rear); const q = clamp(rear, 0, 1.1), idle = 1 - min(1, (s.run || 0) + act + d * 4 + dz + air);
  r.rot(B.neck, .08 + nod * .4, 0, 0); r.rot(B.head, .10 + nod * .6 + idle * sin(t * .61) * .03, 0, idle * sin(t * .43 + 2) * .05 + dz * .3 * sin(t * 2.2 - .7));
  { const c = cos(rear), n = sin(rear); r.rot(B.body, -rear, 0, 0); r.mov(B.body, 0, -.050 * q + DY * c + DZ * n - DY - dip, .13 * q - DY * n + DZ * c - DZ + fwd); r.rot(B.hips, rear * .30, -tw * .25, 0); r.rot(B.chest, -rear * .10, tw, tw * .10); r.rot(B.neck, rear * .30, -tw * .35, 0); r.rot(B.neck1, rear * .28, -tw * .25, 0); r.rot(B.head, rear * .42, -tw * .25, 0); }
  r.crouch = .060 * (1 - min(1, q)) * alive; AN.quad(r, A, e, G);
  // 岩板慢半拍：跟著身子的上下晃一下
  { const v = (s.run || 0) + act * .6 + land * 2 + fl; r.rot(B.slab, .020 * v * sin((s.ph || 0) * TAU + 1.2) + .05 * land * sin(t * 40) + .012 * A.br, 0, .014 * v * sin(t * 5)); }
  for (let i = 0; i < 4; i++) { const F = r.legs[i], p = F.pole, o = F.pole0; p[0] = o[0]; p[1] = o[1]; p[2] = o[2]; if (F.front) F.fp = F.lp *= .8; else { F.tz += .14 * q; F.tx += F.side * .09 * q; } }
  if (act > 0) {
    if (k === 'slam') for (const F of [FL, FR]) { const S = F.side; fist(F, pl, S * .30, 2.55, .16, -2.65, 0, .9); fist(F, ht, S * .24, .16 + 1.2 * sin(PI * ht) * (e.state === 'strike' ? 1 : .1), 1.06 + .22 * sin(PI * ht), -.30, 0, .35); }
    else if (k === 'cast') { fist(FR, dig, -.36, .16, .92, -.35, 0, .3); fist(FR, up, -.72, 2.40, -.42, -3.45, 0, .8); fist(FR, ht, -.18, 1.56 + .80 * sin(PI * ht) * (e.state === 'strike' ? 1 : 0), 1.25, -1.75, 0, .5); fist(FL, .85 * up, .50, 1.60, .80, -1.35, -.2, .7); fist(FL, ht * .7, .58, .60, .34, -.2, 0, .4); }
    else if (k === 'sweep') { const F = sd > 0 ? FL : FR, S = F.side; fist(F, pl, -S * .34, 1.12, .84, -1.15, -S * .95, .85); fist(F, ht, S * lerp(-.10, 1.32, ht), .95, .74 + .50 * sin(PI * ht), -1.35, S * lerp(-.4, 1.15, ht), .75); }
    else if (k === 'roar' || k === 'summon' || k === 'breath' || k === 'rain') { const c = cos(rear), n = sin(rear); for (const F of [FL, FR]) { const S = F.side, bt = .5 + .5 * sin(t * 15 + (S > 0 ? 0 : PI)), o = Math.pow(bt, .7), y = 1.00 - .22 * o, z = .48 + .16 * o, yy = y - L.hips[1], zz = z - L.hips[2]; CP[0] = L.hips[1] - .050 * q + yy * c + zz * n; CP[1] = L.hips[2] + .13 * q - yy * n + zz * c; fist(F, sst(.25, .8, act), S * (.190 + .24 * o), CP[0], CP[1], -1.75, -S * 1.15, 1); } }
    else if (k === 'leap') for (const F of [FL, FR]) fist(F, pl * (1 - air), F.side * .58, .16, .30, .25, 0, .8);
    else if (k === 'dash') for (const F of [FL, FR]) fist(F, ht * .8, F.side * .44, .48, 1.05, -.8, 0, .2);
  }
  if (air > 0) { for (const F of [FL, FR]) fist(F, air, F.side * .55, 2.35, .30, -2.4, 0, .9); for (const i of [0, 2]) { const F = r.legs[i]; F.ty = lerp(F.ty, .42, air); F.tz = lerp(F.tz, -.12, air); F.lp = lerp(F.lp, .7, air); F.fp = F.lp; } }
  if (land > 0) for (const F of [FL, FR]) fist(F, land, F.side * .52, .15, .82, -.2, 0, .5);
  if (dz > 0) { fist(FR, dz * .85, -.20, 1.30, .92, -2.2, .6, .7); fist(FL, dz * .5, .62, .14, .52, 0, 0, .3); }
  if (k !== 'slam' && k !== 'cast' && k !== 'sweep' && fl > 0) { const F = sd > 0 ? FR : FL; fist(F, fl * .7, F.side * .50, .60, .62, -.6, 0, .4); }
  { let g = 0; if (k === 'cast') g = wind ? sst(.30, .44, wp) : e.state === 'strike' ? (ht < .55 ? 1 : 0) : 0; if (false) g = 1; r.scl(B.rockR, max(.001, g)); }
  if (d > 0) { const u = AN.fall(r, A, B.body, G.h, G.rr, s.side || 1); r.rot(B.neck, u * .22, 0, -(s.side || 1) * .20 * u); r.rot(B.head, u * .18, 0, -(s.side || 1) * .12 * u); jaw = lerp(jaw, .20, u); for (let i = 0; i < 4; i++) { const F = r.legs[i]; F.lp -= u * (F.front ? .7 : -.25); F.fp = F.lp; } }
  r.rot(B.jaw, jaw - .045, 0, 0); r.mov(B.jaw, 0, -jaw * .006, 0); const rg = clamp(e.scRage || 0, 0, 1); KIT.glow(s, .10 + rg * (.70 + .20 * sin(t * 5)) + .25 * act * rg);
}
KIT.register('scApeKing', {
  tris: [32000, 8600, 2300], lodK: 1.5, resK: 1.85, furMax: .125, body: apeBody, coat: apeCoat, pose: apePose, tipCol: [.60, .50, .36], tipAmt: .5, sheen: .5, strand: 1.6, furFreq: 15, wet: .14, aoR: .17, thinR: .025, lazy: true, onCall: true,
  rig: r => { for (const F of r.legs) F.pole0 = Float32Array.from(F.pole); }, keep: (x, y, z) => (z > .76 && y > 1.10 ? 2 : 0), variants: { '': {} }, glow: [1, .30, .08, 1]
});
