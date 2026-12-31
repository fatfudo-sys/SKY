// 99-sx-sc-3a-king-body.js — 〈鎮西關・獸潮〉鐵脊獸王的身子 'scKing'：肩高四公尺多的老山豕。
//   · 肩峰比頭高出一大截，背脊是一排生了鏽、長了青苔的鐵片（一片壓一片往後倒），腰側還嵌著山石；右邊的獠牙斷了，左邊那根長到捲起來；下巴掛著一把灰鬍子。
//   · 背上三根驚獸釘 nail0…2 各有自己的骨頭：拔的時候往外滑（e.scPull），拔掉就收起來（e.scNail 已經拔了幾根）。釘的紅光走發光頻道 1…3，眼睛裡的紅是另外一層，拔一根淡一分。
//   · 姿勢讀 e.scKneel（跪下喘氣 0…1）、e.scBow（低頭 0…1）、e.scDizzy（撞暈）。打法在 3h。說明：docs/modules/fuben-shouchao.md「獸與頭目」
const XX = window.XX, KIT = XX && XX.mobKit; if (!KIT || !KIT.anim || !KIT.chunk || !KIT.defs) return;
const { sst, clamp, norm3, mix3 } = KIT.math, AN = KIT.anim, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, as = Object.assign, lerp = (a, b, t) => a + (b - a) * t, fr = x => x - Math.floor(x), gs = (x, w) => Math.exp(-x * x / (w * w)), hash = i => fr(sin(i * 91.7 + 3.1) * 437.5);

const L = {
  body: [0, .600, -.06], hips: [0, .600, -.42], chest: [0, .620, .20], neck: [0, .650, .42], neck1: [0, .610, .55], head: [0, .570, .67], jaw: [0, .436, .755], ear: [.118, .742, .694],
  scap: [.110, .800, .26], hum: [.195, .480, .375], rad: [.215, .345, .245], mc: [.200, .165, .275], pawF: [.200, .055, .285],
  fem: [.130, .575, -.46], tib: [.185, .360, -.325], mt: [.165, .205, -.525], pawH: [.165, .055, -.500],
  tail: [[0, .665, -.665], [0, .610, -.735], [0, .490, -.765], [0, .370, -.755]], tails: 4
};
const HD = { at: [0, .640, .62], s: 1.22, by: [0, -.07, .05] };
// 三根釘：釘在哪、朝哪裡、掛在哪根骨頭上
const NAIL = [{ p: [.115, .955, .265], d: [.52, .82, .22], b: 'chest' }, { p: [-.165, .800, -.090], d: [-.66, .74, -.10], b: 'body' }, { p: [.120, .735, -.430], d: [.50, .80, -.34], b: 'hips' }];
for (const n of NAIL) n.d = norm3(n.d);
const IRON = [.150, .152, .165], RUST = [.360, .165, .075], MOSS = [.235, .300, .120], MOSS2 = [.360, .420, .190], LICH = [.560, .585, .470];

function plate(b, bone, c, r, seed, rot, o) { KIT.chunk(b, bone, c, r, seed, as({ rot, mode: 'metal', col: mix3(IRON, [.235, .225, .220], hash(seed) * .7), col2: mix3(RUST, [.42, .40, .39], hash(seed + 5) * .7), rough: .40, metal: .72, faces: 15, lod: r[1] > .06 ? 2 : 1 }, o)); }
function kingBody(b) {
  KIT.quadBones(b, L); NAIL.forEach((n, i) => b.bone('nail' + i, n.b, n.p, { flow: n.d })); b.mirror(() => b.bone('red', 'head', [.092, .600, .860], { flow: [0, 0, 1] }));
  // ---- 身子：前頭重、後頭輕，肩峰像一座小丘 ----
  b.with({ res: .021, k: .08 }, () => {
    b.ell('chest', [0, .570, .13], [.262, .300, .360], { tag: 'ribs' }); b.ell('chest', [0, .800, .205], [.150, .185, .285], { rot: [.20, 0, 0], tag: 'hump', k: .11 }); b.ell('chest', [0, .880, .270], [.098, .110, .180], { rot: [.34, 0, 0], tag: 'hump', k: .08 });
    b.cap(['body', 'hips'], [0, .550, -.03], [0, .565, -.42], .262, .215, { flat: [[1, 0, 0], .90], tag: 'waist', k: .10 }); b.ell('body', [0, .425, -.09], [.205, .155, .32], { tag: 'belly', k: .10 });
    b.ell('hips', [0, .585, -.49], [.190, .195, .175], { rot: [-.2, 0, 0], tag: 'rump', k: .08 });
    b.cap(['chest', 'head'], [0, .690, .30], [0, .585, .67], .262, .178, { flat: [[1, 0, 0], .88], tag: 'neck', k: .10 }); b.cap(['chest', 'neck1'], [0, .470, .32], [0, .480, .62], .168, .122, { flat: [[1, 0, 0], .95], tag: 'neck', k: .08 });
    b.tube('tail', L.tail, [.030, .019, .012, .014], { k: .02, tag: 'tail', res: .013, seg: 8 });
  });
  b.mirror(() => {
    b.with({ res: .019, k: .055 }, () => {
      b.ell('scap', [.188, .635, .270], [.092, .225, .165], { rot: [-.26, 0, .10], tag: 'shoulder', k: .07 }); b.cap(['scap', 'hum'], [.186, .55, .350], [.205, .440, .325], .108, .088, { flat: [[1, 0, 0], .84], tag: 'shoulder', k: .06 });
      b.cap(['hum', 'rad'], [.198, .470, .345], [.214, .360, .250], .102, .080, { tag: 'leg', k: .05, flat: [[1, 0, 0], .90] }); b.cap('hum', [.190, .500, .225], [.212, .380, .205], .074, .048, { tag: 'leg', k: .05, flat: [[1, 0, 0], .8] });
      b.ell('fem', [.150, .520, -.435], [.092, .190, .168], { rot: [-.30, 0, .08], tag: 'thigh', k: .07 }); b.cap(['fem', 'tib'], [.160, .475, -.385], [.183, .365, -.340], .118, .074, { flat: [[1, 0, 0], .78], tag: 'thigh', k: .055 }); b.cap(['fem', 'tib'], [.140, .545, -.570], [.170, .320, -.450], .070, .042, { flat: [[1, 0, 0], .8], tag: 'thigh', k: .055 });
    });
    b.with({ res: .0130, k: .026, tag: 'leg' }, () => {
      b.cap('rad', [.215, .350, .245], [.202, .185, .272], .078, .050, { bulge: .010, flat: [[1, 0, 0], .92] }); b.ell(['rad', 'mc'], [.200, .172, .276], [.053, .054, .052], { k: .020 });
      b.cap('mc', [.200, .170, .275], [.200, .062, .284], .046, .050, { k: .016 }); b.cap('tib', [.184, .360, -.340], [.167, .222, -.522], .076, .042, { flat: [[1, 0, 0], .84], k: .04 }); b.cap('tib', [.178, .315, -.415], [.166, .228, -.556], .034, .014, { k: .024 });
      b.ell(['tib', 'mt'], [.165, .211, -.540], [.043, .050, .046], { k: .018 }); b.cap('mt', [.165, .206, -.536], [.165, .062, -.506], .040, .047, { k: .014 });
      for (const [bn, x, z] of [['pawF', .200, .285], ['pawH', .165, -.500]]) { b.ell(bn, [x, .060, z + .008], [.058, .040, .055], { k: .014, tag: 'paw' });
        for (const s of [-1, 1]) { b.spike(bn, [x + s * .0240, .070, z + .010], [x + s * .0290, .0, z + .078], .0440, { col: [.075, .062, .055], col2: [.21, .17, .14], pow: .40, seg: 6, sides: 9, flat: [[1, 0, 0], .74], bend: [0, .008, .018], rough: .5, lod: 2 }); b.spike(bn, [x + s * .032, .092, z - .034], [x + s * .050, .036, z - .056], .0160, { col: [.07, .06, .05], pow: .5, seg: 4, sides: 6, lod: 1 }); } }
    });
  });
  b.xf(HD.at, HD.s, HD.by, () => kingHead(b));
  // ---- 鐵脊：正中一排大的，兩側各兩排小的，往後疊，肩峰上那幾片最高 ----
  const top = z => z > .36 ? lerp(.955, .780, sst(.36, .66, z)) : z > .20 ? .975 : lerp(.975, .745, sst(.20, -.40, z)) - .10 * sst(-.46, -.62, z), bone = z => z > .50 ? 'neck1' : z > .38 ? 'neck' : z > .04 ? 'chest' : z > -.26 ? 'body' : 'hips';
  for (let i = 0; i < 12; i++) { const z = .56 - i * .100, h = (.085 + .150 * gs(z - .14, .26)) * (.84 + .34 * hash(i * 3)), y = top(z), x = (i % 2 - .5) * .036; plate(b, bone(z), [x, y + h * .42, z - h * .34], [.024 + h * .10, h * 1.10, .052 + h * .36], i * 5 + 3, [-.66 + .14 * hash(i), (hash(i + 9) - .5) * .34, (i % 2 - .5) * .30], { faces: 17 }); b.point('iron', [x, y, z]); }
  b.mirror(s => {
    // 兩側的鐵片像屋瓦一樣貼著身子往下蓋三排
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - r * 2; i++) { const q = i * 13 + r * 37 + (s > 0 ? 100 : 160), z = .44 - r * .085 - i * .112 + .03 * (hash(q) - .5), w = gs(z - .13, .42), a = .52 + r * .33, X = (.150 + .062 * w) * sin(a) + .035, Y = top(z) - .035 - (1 - cos(a)) * (.20 + .13 * w) - r * .022, k = (.052 + .034 * w) * (.8 + .45 * hash(q + 1)); if (Y < .60) continue; plate(b, bone(z), [X, Y, z - k * .3], [k * 1.0, .020 + k * .12, k * 1.35], q, [-.24, .15 * (hash(q + 2) - .5), -a * .92], { faces: 13, lod: r < 2 ? 2 : 1 }); b.point('ironS', [X, Y, z]); }
    // 嵌在腰側的山石：甩背石甩的就是它們。一半埋在肉裡
    for (const [bn, p, r, sd] of [['body', [.225, .625, .010], [.052, .105, .098], 7], ['body', [.222, .600, -.170], [.046, .085, .082], 8], ['hips', [.168, .660, -.345], [.050, .072, .078], 9], ['body', [.205, .705, -.085], [.050, .064, .070], 10]]) { KIT.chunk(b, bn, p, r, sd + (s > 0 ? 0 : 20), { mode: 'stone', col: [.235, .195, .155], col2: [.330, .275, .215], rough: .95, faces: 16, lod: 2, rot: [0, 0, .12] }); b.point('rock', p); } });
  // ---- 肩到頭的硬鬃：一束一束，從鐵片縫裡長出來 ----
  // 一圈一圈從脖子蓋到肩膀（離身子的面往外長），越下面越長，最長的垂到喉嚨底下
  for (let i = 0; i < 300; i++) { const u = hash(i * 1.31 + .7), z = .69 - u * .60, sd = i & 1 ? 1 : -1, a = .14 + 2.15 * hash(i * 2.17 + 5), t = clamp((z - .30) / .37, 0, 1), cy = z > .30 ? lerp(.690, .600, t) : lerp(.660, .690, (z - .07) / .23), R = z > .30 ? lerp(.285, .200, t) : .285, sx = z > .30 ? .93 : 1.0, ry = z > .30 ? 1 : 1 + .20 * max(0, cos(a)), X = sin(a) * R * sx, y = cy + cos(a) * R * ry, nx = sin(a), ny = cos(a), l = (.125 + .075 * sst(.6, 1.9, a)) * (.65 + .7 * fr(i * .371)), c = (i * 5) % 3; b.strip(bone(z), [[sd * (X - nx * .012), y - ny * .012, z], [sd * (X + nx * .050), y + ny * .050 - l * .26, z - l * .38], [sd * (X + nx * .046 + .012 * hash(i + .3)), y + ny * .034 - l * .84, z - l * (.45 + .4 * hash(i + .6))]], [.0125, .0150, .0010], [.3 * sd * fr(i * .37), .1, 1], { mode: 'hair', col: [[.085, .070, .060], [.125, .102, .083], [.065, .057, .053]][c], col2: [[.33, .285, .23], [.47, .42, .355], [.21, .18, .155]][c], cup: .3, seg: 4, lod: i % 3 ? 0 : 1 }); }
  b.mirror(s => { for (let i = 0; i < 15; i++) { const q = i * 7 + (s > 0 ? 3 : 53), g = i % 5, z = [.21, -.02, -.12, -.27, -.42][g] + .05 * (hash(q) - .5), x = [.225, .255, .245, .215, .185][g], y = [.70, .665, .60, .64, .63][g] - .03 * hash(q + 1), l = .07 + .17 * hash(q + 2) * hash(q + 3); b.strip(bone(z), [[x, y, z], [x + .016, y - l * .5, z - .008], [x + .004, y - l, z - .02 - .02 * hash(q)]], [.0045, .0060, .0010], [0, .1, 1], { mode: 'leaf', col: [.085, .105, .045], col2: [.215, .245, .105], trans: .2, rough: .95, seg: 5, cup: .3, lod: 0 }); } });
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.strip('tail3', [[cos(a) * .010, .385, -.756 + sin(a) * .010], [cos(a) * .028, .325, -.752 + sin(a) * .028], [cos(a) * .022, .225, -.745 + sin(a) * .022]], [.010, .015, .001], [-sin(a), 0, cos(a)], { mode: 'hair', col: [.09, .07, .06], col2: [.26, .21, .16], seg: 4, lod: 1 }); }
  // ---- 驚獸釘：四稜的長釘，釘身纏著咒布，釘頭一個環；釘進去的地方一圈暗紅的硬痂 ----
  NAIL.forEach((n, i) => {
    const D = n.d, X = norm3([D[1], -D[0], .2]), P = (t, x) => [n.p[0] + D[0] * t + X[0] * (x || 0), n.p[1] + D[1] * t + X[1] * (x || 0), n.p[2] + D[2] * t + X[2] * (x || 0)], bn = 'nail' + i, MT = { mode: 'metal', col: [.150, .060, .058], col2: [.34, .10, .08], rough: .32, metal: .75, lod: 2 };
    b.rod(bn, [P(-.10), P(.02), P(.20), P(.335)], [.006, .0190, .0215, .0250], as({ sides: 4, seg: 6 }, MT)); b.rod(bn, [P(.325), P(.345), P(.372), P(.380)], [.026, .044, .040, .012], as({ sides: 6, seg: 6 }, MT));
    { const R = []; for (let k = 0; k <= 12; k++) { const a = k / 12 * TAU; R.push([P(.425)[0] + (D[0] * cos(a) + X[0] * sin(a)) * .040, P(.425)[1] + (D[1] * cos(a) + X[1] * sin(a)) * .040, P(.425)[2] + (D[2] * cos(a) + X[2] * sin(a)) * .040]); } b.rod(bn, R, R.map(() => .0085), as({ sides: 6, seg: 20 }, MT)); }
    // 發光的刻痕：一圈一圈繞著釘身
    for (let k = 0; k < 4; k++) { const t = .055 + k * .066, R = []; for (let q = 0; q <= 8; q++) { const a = q / 8 * TAU, Y = [D[1] * X[2] - D[2] * X[1], D[2] * X[0] - D[0] * X[2], D[0] * X[1] - D[1] * X[0]], c = cos(a) * .0225, s2 = sin(a) * .0225; R.push([P(t + q / 8 * .03)[0] + X[0] * c + Y[0] * s2, P(t + q / 8 * .03)[1] + X[1] * c + Y[1] * s2, P(t + q / 8 * .03)[2] + X[2] * c + Y[2] * s2]); } b.rod(bn, R, R.map(() => .0056), { mode: 'crystal', col: [1, .16, .08], col2: [1, .30, .14], em: 1, ch: i + 1, rough: .4, sides: 4, seg: 12, lod: 2, ao: false }); }
    for (const [k, l] of [[-.5, .17], [.5, .12]]) b.strip(bn, [P(.300, k * .02), [P(.300, k * .05)[0], P(.300)[1] - l * .45, P(.300)[2] - .03], [P(.300, k * .07)[0], P(.300)[1] - l, P(.300)[2] - .05]], [.017, .019, .015], [X[0], X[1], X[2] + .3], { mode: 'cloth', col: [.40, .060, .045], col2: [.16, .035, .030], rough: .9, trans: .2, seg: 5, lod: 1 });
    b.ell(n.b, [n.p[0] - D[0] * .012, n.p[1] - D[1] * .012, n.p[2] - D[2] * .012], [.052, .030, .052], { rot: [Math.atan2(D[2], D[1]), 0, -Math.asin(D[0])], tag: 'scab', k: .02, res: .0125 }); b.point('nail' + i, n.p);
  });
}
function kingHead(b) {
  b.with({ res: .0120, k: .042, tag: 'head' }, () => {
    b.ell('head', [0, .665, .655], [.122, .120, .135], { k: .06, tag: 'skull' }); b.cap('head', [0, .625, .700], [0, .500, 1.005], .116, .066, { flat: [[1, 0, 0], .86], tag: 'snout', k: .05 }); b.cap('head', [0, .745, .690], [0, .560, 1.000], .060, .042, { tag: 'snout', k: .04 });
    b.ell('head', [0, .655, .860], [.052, .034, .070], { rot: [.5, 0, 0], tag: 'boss', k: .025 });                  // 鼻梁上一塊老疤似的硬骨
    b.ell('head', [0, .492, 1.040], [.0660, .0700, .0260], { rot: [.16, 0, 0], tag: 'disc', k: .010, res: .0085 }); b.box('head', [0, .484, 1.105], [.10, .10, .038], .006, { rot: [.16, 0, 0], cut: true, k: .007, res: .0085, tag: 'disc' }); b.cap('jaw', [0, .515, .690], [0, .422, .960], .086, .044, { flat: [[1, 0, 0], .98], tag: 'jaw', k: .016, res: .0110 }); b.ell('jaw', [0, .418, .905], [.050, .040, .060], { tag: 'jaw', k: .025 });
  });
  b.mirror(s => {
    b.with({ res: .0120, k: .035, tag: 'head' }, () => {
      b.ell('head', [.088, .565, .665], [.060, .108, .100], { rot: [.15, .1, 0], tag: 'cheek', k: .05 }); b.cap('head', [.086, .650, .735], [.060, .585, .875], .032, .026, { k: .035, tag: 'cheek' });
      b.cap('head', [.040, .733, .752], [.100, .696, .748], .028, .022, { k: .022, res: .0095, tag: 'browk' });       // 壓在眼睛上的眉骨
      b.cap('head', [.052, .492, .860], [.042, .470, .985], .038, .030, { k: .018, tag: 'lip', res: .0095 }); b.ell('head', [.068, .500, .890], [.024, .028, .042], { k: .018, tag: 'lip', res: .0095 });
    });
    b.group(.02, () => b.with({ res: .0085, tag: 'ear' }, () => { b.cap('ear', [.098, .755, .640], [.182, .865, .590], .050, .012, { flat: [[.42, -.05, .9], .40], bulge: .012, k: .015 }); b.cap('ear', [.110, .758, .664], [.184, .848, .608], .036, .004, { flat: [[.42, -.05, .9], .55], bulge: .007, k: .007, cut: true, tag: 'earIn' }); if (s < 0) b.ell('ear', [.176, .838, .598], [.020, .024, .05], { cut: true, k: .004, res: .006 }); }));      // 右耳缺一角
    b.lidEye('head', [.0790, .6560, .7780], .0140, [.86, .12, .54], { gaze: [.68, .02, .74], open: [.0158, .0088], tilt: -.30, lid: .0046, iris: [.42, .26, .10], sclera: [.14, .10, .07], irisR: .88, glow: .10, lidCol: [.055, .045, .04], res: .0054 });
    b.ball('red', [.0825, .6575, .7825], [.0135, .0092, .0135], { mode: 'crystal', col: [1, .10, .05], col2: [1, .32, .16], em: 1, rough: .3, seg: 6, lod: 2, ao: false });      // 眼裡的紅
    b.ell('head', [.0245, .4920, 1.0660], [.0115, .0175, .024], { cut: true, k: .004, res: .0062, tag: 'nostril', rot: [0, .25, 0] });
    // 獠牙：左邊的長到捲起來，右邊的從半腰斷了
    const TK = { mode: 'bone', col: [.34, .275, .18], col2: [.80, .73, .58], rough: .28, sides: 11, lod: 2, flat: [[.4, 0, .9], .84] };
    if (s > 0) { b.spike('jaw', [.050, .455, .895], [.215, .800, .900], .0330, as({ bend: [.150, -.055, .165], pow: .58, seg: 16 }, TK)); b.spike('head', [.060, .492, .862], [.165, .610, .900], .0230, as({ bend: [.060, -.040, .030], pow: .6, seg: 9 }, TK)); }
    else { b.spike('jaw', [.050, .455, .895], [.128, .545, .955], .0320, as({ bend: [.035, -.020, .030], pow: .13, seg: 7 }, TK, { col2: [.52, .44, .32] })); KIT.chunk(b, 'jaw', [.126, .543, .953], [.024, .022, .024], 77, { mode: 'bone', col: [.62, .55, .42], col2: [.50, .42, .30], rough: .7, faces: 9, lod: 1 }); b.spike('head', [.060, .492, .862], [.145, .575, .880], .0220, as({ bend: [.045, -.030, .020], pow: .6, seg: 8 }, TK)); }
    b.rod('jaw', s > 0 ? [[.070, .468, .930], [.084, .476, .936], [.092, .492, .934]] : [[0, 0, 0], [0, 0, 0], [0, 0, 0]], s > 0 ? [.036, .0365, .036] : [0, 0, 0], { mode: 'bone', col: [.20, .15, .10], rough: .8, sides: 10, seg: 4, lod: 0 });
    b.cap('jaw', [.068, .5010, .745], [.040, .4560, .990], .0056, .0048, { cut: true, k: .006, res: .0076 }); b.point('cheek', [.098, .550, .70]); b.point('lip', [.052, .4640, .92]); b.point('brow', [.075, .705, .755]);
    for (let i = 0; i < 9; i++) { const u = i / 8; b.strip('ear', [[.108 + .060 * u, .768 + .088 * u, .640 - .030 * u], [.136 + .066 * u, .796 + .092 * u, .620 - .05 * u], [.165 + .062 * u, .792 + .095 * u, .590 - .05 * u]], [.008, .009, .0005], [0, .3, 1], { mode: 'hair', col: [.12, .10, .09], col2: [.42, .37, .30], seg: 3, lod: 0 }); }
    // 下巴與腮上的灰鬍子
    for (let i = 0; i < 34; i++) { const u = fr(i * .618034), a = hash(i * 3 + (s > 0 ? 0 : 60)), q = hash(i * 7 + (s > 0 ? 11 : 71)), x = lerp(.012, .112, u) - .012 * (i % 3), z = lerp(.940, .660, u) + .02 * (q - .5), y = lerp(.398, .460, u), l = lerp(.165, .085, u) * (.40 + .85 * a * a + .25 * q); b.strip(u < .75 ? 'jaw' : 'head', [[x, y + .020, z], [x * 1.15 + .006 * (q - .5), y - l * .45, z - .012], [x * (.75 + .5 * a), y - l, z - .030 - .05 * q]], [.0062, .0070, .0006], [.3 * (q - .5), .05, 1], { mode: 'hair', col: [[.16, .14, .12], [.27, .25, .22], [.10, .09, .08]][i % 3], col2: [[.50, .47, .42], [.62, .59, .53], [.32, .29, .25]][i % 3], cup: .3, seg: 4, lod: i % 3 ? 0 : 1 }); }
  });
  b.mouth('jaw', [.064, .5000, .755], [.036, .4550, .984], { gap: .0066, res: .0085 });
  for (const [x, y, z, r, sd, rx] of [[0, .770, .700, [.058, .030, .062], 31, .35], [.010, .722, .795, [.044, .024, .052], 32, .62], [-.006, .672, .880, [.030, .018, .040], 33, .62]]) plate(b, 'head', [x, y, z], r, sd, [rx, .3 * hash(sd), 0], { faces: 13 });      // 額上三片鐵
}

const COAT = { back: [.125, .112, .102], mid: [.245, .205, .170], tan: [.385, .325, .260], pale: [.50, .46, .40], skin: [.235, .175, .160], blk: [.060, .050, .046] };
function kingCoat(v) {
  const C = COAT, y = v.y, z = v.z, ax = abs(v.x), leg = max(v.w('leg'), v.w('paw')), hd = min(1, v.w('head') + v.w('skull') + v.w('cheek') + v.w('jaw') + v.w('snout') + v.w('lip') + v.w('disc') + v.w('boss') + v.w('browk')), ear = min(1, v.w('ear') + v.w('earIn')), n = v.fbm(6, 3), n2 = v.fbm(21, 7), n3 = v.fbm(11, 19);
  const top = .92 - sst(.15, -.5, z) * .20, up = sst(-.50, .0, y - top + (n - .5) * .22);
  v.base(C.mid).mix(C.tan, sst(.40, .72, n) * .55 * (1 - up)).mix(C.back, up * .92).mix(C.pale, sst(.40, .10, y) * .28 * (1 - leg)); v.mark(C.back, min(.5, .5 * sst(.2, .85, up + (n2 - .5) * .5)) * (1 - leg));
  v.mix(C.blk, leg * sst(.50, .26, y + (n2 - .5) * .1) * .80).mix([.34, .255, .180], sst(.40, .08, y + (n - .5) * .22) * .50);      // 腿與肚皮上的乾泥
  v.fur = .044 + .022 * n + .026 * up; v.fur = lerp(v.fur, .016 + .018 * sst(.25, .5, y), leg); v.tip = .55 * sst(.2, .9, up) + .15; v.lean = .66;
  // 青苔：朝上、潮的地方一塊一塊；苔的毛短而直
  { const m = sst(.30, .85, v.ny) * sst(.46, .60, n3 + .10 * up) * (1 - leg) * (1 - .8 * hd) * sst(.52, .66, y); if (m > .02) { v.mix(MOSS, m * .92).mix(MOSS2, m * sst(.45, .8, n2) * .55); v.fur = lerp(v.fur, .018, m); v.lean = lerp(v.lean, .25, m); v.pat *= 1 - m; v.tip = lerp(v.tip, .5, m); } }
  // 舊傷：肋側幾道斜的白痕
  { const q = (z - .02) * .9 + (y - .58) * .55, s1 = abs(fr(q * 7.5 + .2) - .5) * 2; const sc = sst(.10, .03, s1) * sst(.34, .44, y) * sst(.76, .66, y) * sst(.27, .12, z) * sst(-.20, -.06, z) * (v.x > 0 ? 1 : .0) * sst(.35, .6, v.fbm(3, 41)); if (sc > .05) { v.mix([.46, .36, .32], sc * .85); v.fur *= 1 - .9 * sc; v.pat *= 1 - sc; } }
  if (hd > .02) { v.local(HD.at, HD.s, HD.by); const Y = v.ly, Z = v.lz, X = v.lx, sn = sst(.76, .95, Z), r = v.r, g = v.g, bl = v.bl, pat = v.pat;
    v.base(mix3(C.mid, C.tan, .30)).mix(C.back, sst(-.1, .7, v.ny + (n2 - .5) * .5) * .80).mix([.46, .43, .39], sst(.42, .74, n2 + .22 * sn) * .60).mix(C.pale, gs(X - .10, .035) * gs(Y - .565 + (Z - .75) * .55, .045) * sst(.95, .78, Z) * .70);      // 老了：吻上、腮上花白
    v.mix(C.blk, v.near('eye', .022, .055) * .92); v.fur = lerp(.034, .0060, sst(.70, .92, Z)) + v.near('cheek', .03, .15) * .028; v.tip = .6 * (1 - sn); v.lean = .78; v.fur *= 1 - v.near('eye', .020, .036); v.pat = 0;
    if (v.w('boss') > .4) { v.mix([.40, .34, .29], .7); v.fur = .002; v.rough = .6; }
    const lip = v.near('lip', .025, .12) * sst(.012, .003, abs(Y - (.5005 - (Z - .755) * .197)) - .003); v.mix(C.blk, lip * .9); if (lip > .5) v.fur = .001;
    v.r = lerp(r, v.r, hd); v.g = lerp(g, v.g, hd); v.bl = lerp(bl, v.bl, hd); v.pat = max(v.pat, pat * (1 - hd)); v.comb((X > .02 ? v.side : 0) * .25, .1 * sn - .15, -1, hd * .6);
    if (v.w('disc') > .45 || v.w('nostril') > .3) { v.base(C.skin).mix([.10, .07, .065], sst(.3, .75, n2) * .5).mix([.05, .035, .035], v.w('nostril')); v.fur = 0; v.mode = 'skin'; v.rough = .34; v.pat = 0; } }
  if (ear > .05) { const f = min(1, ear), inn = sst(.1, .7, v.nz * .9 + v.nx * v.side * .42); v.pat *= 1 - f; v.mix(C.back, f * .8).mix(C.skin, f * inn * .5); v.fur = lerp(v.fur, .010 + .012 * inn, f); v.trans = f * .4 * v.thin; v.comb(0, 1, -.3, f * .8); }
  if (v.w('tail') > .3) v.fur = .012;
  // 鐵片與山石的根：毛磨掉了，硬皮上滲著鏽
  { const o = max(v.near('iron', .060, .125), v.near('ironS', .030, .075), v.near('rock', .085, .125) * .8); if (o > 0) { const q = sst(.15, .70, o + (n2 - .5) * .5) * (1 - hd * .5); v.mix([.165, .135, .118], q * .75).mix([.31, .165, .090], q * sst(.48, .78, n2) * .65); v.fur *= 1 - .72 * q; v.pat *= 1 - q; v.rough = lerp(v.rough, .82, q); } }
  // 釘子周圍：一圈暗紅的痂，血絲往外爬。三根各一個發光頻道
  for (let i = 0; i < 3; i++) { const d = v.dist('nail' + i); if (d > .30) continue; const sg = v.x > 0 === NAIL[i].p[0] > 0 ? 1 : sst(.05, .0, ax); const c = sst(.085, .050, d) * sg, a = Math.atan2(z - NAIL[i].p[2], v.x - NAIL[i].p[0] + (y - NAIL[i].p[1]) * .6), w = abs(fr(a / TAU * 9 + (v.fbm(9, 31) - .5) * 1.1) - .5) * 2, vein = sst(.24, .06, w) * sst(.29, .08, d) * sg; v.mix([.23, .040, .035], c * .92); v.mix([.42, .045, .035], vein * .85); v.fur *= 1 - max(c, vein * .8); v.pat *= 1 - max(c, vein); if (max(c * .55, vein) > .12) { v.em = max(c * .30, vein * .85); v.ch = i + 1; v.rough = .45; } }
  const mo = v.mouth(); if (mo > .02) { v.mix([.22, .065, .060], mo); v.fur *= 1 - mo; if (mo > .5) { v.fur = 0; v.mode = 'skin'; v.rough = .32; } }
  if (v.w('lid') > .5) { v.mix([.06, .045, .042], .7); v.fur = 0; v.rough = .4; }
}

// ================= 動作：重的東西先沉下去才動得起來 =================
const G = { walk: .62, trot: 1.35, h: .60, rr: .28, lift: .070, stride: .86, bounce: 1.25, flex: .50, sway: 1.25, look: .55, tail: 1.6, tailUp: .3 };
const DY = L.body[1] - L.hips[1], DZ = L.body[2] - L.hips[2];
function kingPose(r, A, e) {
  const B = r.B, s = r.st, k = A.ak, pl = A.pull, ht = A.hit, t = A.t, fl = A.fl || 0, sd = (e.scSide || 1), kn = clamp(e.scKneel || 0, 0, 1), bow = clamp(e.scBow || 0, 0, 1), dz = clamp(e.scDizzy || 0, 0, 1), alive = 1 - max(kn, dz * .5); let jaw = .03 * (1 + A.br), rear = 0;
  const pant = kn * (.5 + .5 * sin(t * 5.2));
  // 平常：頭低、一步一點頭；發怒的時候刨地、噴氣
  r.rot(B.neck, .06 + .05 * sin(t * .9), 0, 0); r.rot(B.head, .06 + .03 * sin(t * 1.3 + 1), 0, .03 * sin(t * .7));
  if (k === 'dash') { r.crouch += pl * .060 * alive; r.rot(B.body, pl * .09 - ht * .03, 0, 0); r.rot(B.neck, pl * .34 + ht * .26, 0, 0); r.rot(B.head, pl * .22 - ht * .10, 0, 0); r.mov(B.body, 0, 0, -pl * .08 + ht * .05); jaw += .14 * pl + .12 * ht; }
  else if (k === 'sweep') { r.crouch += pl * .050; r.rot(B.neck, pl * .42 - ht * .46, sd * (pl * .40 - ht * .46), 0); r.rot(B.neck1, pl * .10 - ht * .14, sd * (pl * .20 - ht * .22), 0); r.rot(B.head, pl * .20 - ht * .40, sd * (pl * .30 - ht * .34), sd * (pl * .30 - ht * .46)); r.rot(B.chest, -ht * .12, sd * (pl * .14 - ht * .16), 0); r.mov(B.body, sd * (-pl * .03 + ht * .03), 0, -pl * .08 + ht * .15); jaw += .26 * ht + .10 * pl; }
  else if (k === 'slam') { rear = (.52 * pl) * (1 - ht) - .06 * ht; r.crouch += ht * .055; r.rot(B.neck, -pl * .10 + ht * .36, 0, 0); r.rot(B.head, -pl * .12 + ht * .10, 0, 0); jaw += .30 * pl + .20 * ht; }
  else if (k === 'roar' || k === 'cast' || k === 'summon' || k === 'rain') { const q = sin(t * 31) * ht; r.crouch += pl * .075 - ht * .02; r.rot(B.body, .05 * pl, .05 * q, .20 * q); r.rot(B.chest, 0, -.04 * q, .16 * sin(t * 31 - .7) * ht); r.rot(B.hips, 0, 0, .18 * sin(t * 31 + .8) * ht); r.rot(B.neck, pl * .26 - ht * .40, .12 * sin(t * 31 - 1.4) * ht, 0); r.rot(B.head, pl * .16 - ht * .22, .10 * sin(t * 31 - 2) * ht, .22 * sin(t * 31 - 1.8) * ht); jaw += .10 * pl + .55 * ht; }
  if (fl > 0) { r.rot(B.neck, -fl * .12, fl * sd * .3, 0); r.rot(B.head, -fl * .22, fl * sd * .2, fl * .1); r.rot(B.body, 0, 0, fl * .07 * sd); r.crouch += fl * .03; jaw += fl * .32; }
  if (dz > 0) { r.rot(B.neck, dz * (.10 + .06 * sin(t * 3.1)), dz * .28 * sin(t * 2.3), 0); r.rot(B.head, dz * .10, dz * .22 * sin(t * 2.3 - .6), dz * .30 * sin(t * 2.3 - .9)); r.rot(B.body, 0, 0, dz * .05 * sin(t * 2.3 + .5)); r.crouch += dz * .055; jaw += dz * .20; }
  if (kn > 0) { r.mov(B.body, 0, -.235 * kn - .008 * pant, .015 * kn); r.rot(B.body, .20 * kn, 0, .015 * sin(t * 1.4) * kn); r.scl(B.chest, 1 + .020 * pant, 1 + .012 * pant, 1); r.scl(B.body, 1 + .026 * pant, 1 + .016 * pant, 1); r.rot(B.neck, kn * (-.02 + .05 * pant), 0, 0); r.rot(B.head, kn * (.06 - .07 * pant), 0, kn * .06); jaw += kn * (.16 + .12 * pant); }
  if (bow > 0) { r.crouch += .085 * bow; r.rot(B.body, .10 * bow, 0, 0); r.rot(B.neck, .40 * bow, 0, 0); r.rot(B.neck1, .12 * bow, 0, 0); r.rot(B.head, (-.12 + .02 * sin(t * 1.1)) * bow, 0, .05 * bow); jaw *= 1 - .8 * bow; }
  if (rear !== 0) { const c = cos(rear), n = sin(rear); r.rot(B.body, -rear, 0, 0); r.mov(B.body, 0, DY * c - DZ * n * -1 - DY - .02 * max(0, rear), DZ * c - DY * n - DZ + .03 * max(0, rear)); }
  AN.quad(r, A, e, G);
  for (let i = 0; i < 4; i++) { const Q = r.legs[i]; if (!Q.front) { if (kn > 0) { Q.tz += .05 * kn; Q.tx += Q.side * .02 * kn; } if (dz > 0) Q.tx += Q.side * .03 * dz; continue; }
    if (rear > 0) { const u = clamp(rear / .52, 0, 1), P = t * 6 + (Q.side > 0 ? 0 : 2); Q.ty = lerp(Q.ty, .44 + .03 * sin(P), u); Q.tz = lerp(Q.tz, .30, u); Q.lp = lerp(Q.lp, 1.0, u); Q.fp = lerp(Q.fp, 1.35, u); }
    if (kn > 0) { Q.ty = lerp(Q.ty, .050, kn); Q.tz = lerp(Q.tz, L.pawF[2] - .115, kn); Q.lp = lerp(Q.lp, 1.38, kn); Q.fp = lerp(Q.fp, 1.95, kn); }
    if (dz > 0) Q.tx += Q.side * .035 * dz; }
  if (k === 'dash' && pl > .3 && ht <= 0) { const Q = r.legs[sd > 0 ? 1 : 3], c = fr(t * 1.45), z = c < .55 ? lerp(.12, -.15, c / .55) : lerp(-.15, .12, sst(0, 1, (c - .55) / .45)); Q.tz += z * pl; Q.ty += (c < .55 ? .004 : .100 * sin((c - .55) / .45 * PI)) * pl; Q.lp += (c > .5 ? .5 : .1) * pl; Q.fp += (c > .5 ? .8 : .2) * pl; }
  r.rot(B.jaw, jaw - .02, 0, 0);
  // 釘：拔了的收起來，正在拔的往外滑、抖
  const done = e.scNail | 0, now = e.scPull || 0, gl = e.scGlow || 0, W = [0, 0, 0];
  for (let i = 0; i < 3; i++) { const b = B['nail' + i], D = NAIL[i].d; if (i < done) { r.scl(b, .001, .001, .001); continue; } let u = 0; if (i === done && now > 0) { u = now * .16; const j = .004 * sin(t * 46) * now; r.mov(b, D[0] * u + j, D[1] * u, D[2] * u - j); } W[i] = i === done && gl > 0 ? .55 + .45 * sin(t * 6.5) : gl > 0 ? .10 : .34 + .10 * sin(t * 2.1 + i * 2); }
  KIT.glow(s, W[0], W[1], W[2]); const er = max(.001, (e.scRed == null ? 1 - done / 3 : e.scRed)) * (.94 + .06 * sin(t * 7)); r.scl(B.redL, er, er, er); r.scl(B.redR, er, er, er);
}
KIT.register('scKing', {
  tris: [34000, 9000, 2400], lodK: 1.75, resK: 1.6, furMax: .075, scale: 1.72, body: kingBody, coat: kingCoat, pose: kingPose, tipCol: [.60, .54, .46], tipAmt: .5, sheen: .5, strand: 1.7, furFreq: 15, wet: .25, aoR: .15, thinR: .025, lazy: true, onCall: true,
  keep: (x, y, z) => (z > .80 ? 1.8 : 0), variants: { '': {} }, glow: [1, .10, .05, 1]
});
const SC = XX.shouchao = XX.shouchao || {}; SC.kingRig = { NAIL, L, scale: 1.72 };
