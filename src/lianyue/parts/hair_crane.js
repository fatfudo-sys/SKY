// 鶴雲高冠 m_crane：男主角的髮型（青年、成年共用）。額前中分垂簾、鬢邊往外挑的髮梢、垂到胸前的長鬢、
// 兩側層層攏向腦後的盤圓髻、及腰直髮；飾物是深色鑲金高冠嵌玉、鶴雲金簪垂玉流蘇、髻後金飾與兩條白漸青髮帶。
// 簪、冠前蓮座、髻後金飾直接借漣月 accessories.js 的做法（換位置），兩人的首飾是一對。
import { makeHair } from './hair_kit.js';
import { build as herPins } from './accessories.js';

export async function build(ctx0) {
  // 整款的簡化容差放寬（遠近兩級一起省）：髮束多，不放寬會超出三角形預算
  const loose = Object.create(ctx0.rig); loose.add = (g, m, o = {}) => ctx0.rig.add(g, m, { ...o, lod: (o.lod ?? 1) * ({ metal: 1.3, silk: 1 }[m.userData.kind] ?? 2.5) }); const ctx = { ...ctx0, rig: loose };
  const { GX, rig, kit, anat, toon, canvasTex, PAL, rest } = ctx, { lerp, clamp, smooth, curve } = kit, PI = Math.PI, id = 'mcrane';
  const h = await makeHair(ctx, { id, pole: [0, 0.77, -0.64], ring: 0.46, backRing: [1.44, 1.15], swirl: 0.6 }), { V, DY, A, FW, onAxis, lens, lockSurf, taper, ringAt, matIn, put, pair } = h;
  h.shell(); h.fade();
  /* ───────── 頂髮：大片、少紋，往髻根收 ───────── */
  for (const [a, w, o] of [[0, 0.30, 0.0100], [0.50, 0.30, 0.0088], [-0.50, 0.30, 0.0090], [1.00, 0.30, 0.0100], [-1.00, 0.30, 0.0102], [1.46, 0.28, 0.0088], [-1.46, 0.28, 0.0088]]) h.comb(a, w, { o, bend: 0.06, pt: 0.3 });
  for (const [a, w] of [[0.22, 0.06], [-0.27, 0.055], [0.74, 0.06], [-0.78, 0.06], [1.22, 0.06], [-1.20, 0.06]]) h.comb(a, w, { o: 0.0128, bend: 0.06, pt: 0.1, nu: 3, nv: 14, col: 2, puff: 0.0038, outline: 0.7 }); await rest();
  await h.roots({ range: (a) => a < 1.35, temple: false });
  /* ───────── 兩側攏髮：由額角繞過耳上、往後上收進髻根，一層壓一層 ───────── */
  const R = (k, q) => q.map(([az, y, o]) => ringAt(az * PI * k, y, o).p);
  for (const k of [1, -1]) { const j = k > 0 ? 0 : 0.002; for (const [q, w, puff] of [
    [[[0.36, 1.556, 0.006], [0.45, 1.538 + j, 0.0135], [0.57, 1.531 + j, 0.0165], [0.70, 1.546, 0.0165], [0.83, 1.585, 0.0150], [0.94, 1.628, 0.0120]], 0.0145, 0.0070],
    [[[0.33, 1.580, 0.006], [0.44, 1.560, 0.0165], [0.57, 1.553 - j, 0.0190], [0.71, 1.570, 0.0180], [0.84, 1.606, 0.0155], [0.95, 1.642, 0.0120]], 0.0150, 0.0070],
    [[[0.28, 1.608, 0.007], [0.42, 1.588 + j, 0.0170], [0.57, 1.580, 0.0190], [0.72, 1.596, 0.0175], [0.86, 1.626, 0.0150], [0.96, 1.652, 0.0120]], 0.0150, 0.0065],
    [[[0.24, 1.632, 0.008], [0.42, 1.616, 0.0155], [0.58, 1.608, 0.0165], [0.74, 1.622, 0.0150], [0.90, 1.650, 0.0130]], 0.0140, 0.0055]]) h.lockF(R(k, q), w, { root: 0.45, peak: 0.45, pw: 0.62, nu: 6, nv: 26, puff });
    h.lockF(R(k, [[0.40, 1.548, 0.012], [0.53, 1.541, 0.0215], [0.68, 1.556, 0.0215], [0.82, 1.594, 0.0185], [0.92, 1.630, 0.0150]]), 0.0045, { nu: 3, nv: 20, col: 2, puff: 0.003 }); } await rest();
  /* ───────── 額前垂簾：由中央分線蓬起，往兩側落；外側三束在鬢邊往外挑 ───────── */
  for (const k of [1, -1]) { const e = k > 0 ? 0 : 0.003, X = (q) => q.map((p) => (p.length < 4 && p[2] > 0.012 ? [p[0], p[1], 0.012 + (p[2] - 0.012) * 0.30] : p)).map((p) => (p.length > 3 ? V(p[0] * k, p[1], p[2]) : [p[0] * k, p[1], p[2]])), L = (q, w, o) => h.lockF(X(q), w, { root: 0.14, peak: 0.44, pw: 1.0, nu: 7, nv: 28, puff: 0.0052, ...o });
    // 三束掠過額角：側面看下緣從眉尾上方收上去，太陽穴與額頭露出來，到耳前才落下外挑
    L([[0.002, 1.614, 0.006], [0.024, 1.644, 0.0180], [0.056, 1.638, 0.0220], [0.0800, 1.609, 0.0180], [0.0955, 1.583, 0.010, 1], [0.1090, 1.571 + e, -0.008, 1], [0.1220, 1.570 + e, -0.022, 1], [0.1330, 1.579 + e, -0.032, 1]], 0.0195);
    L([[0.002, 1.610, 0.005], [0.022, 1.636, 0.0195], [0.050, 1.624, 0.0230], [0.0740, 1.594, 0.0190], [0.0915, 1.562, 0.012, 1], [0.1040, 1.540 - e, 0.000, 1], [0.1170, 1.533 - e, -0.012, 1], [0.1290, 1.541 - e, -0.022, 1]], 0.0180);
    L([[0.002, 1.606, 0.004], [0.018, 1.629, 0.0185], [0.043, 1.614, 0.0220], [0.0670, 1.589, 0.0180], [0.0850, 1.556, 0.018, 1], [0.0965, 1.526 + e, 0.008, 1], [0.1090, 1.512 + e, -0.003, 1], [0.1220, 1.516 + e, -0.012, 1]], 0.0140);
    // 青年額前每邊兩束垂到眉上；成年只留靠外的一束，前額敞開、收得整齊
    if (ctx.form.stage === 'adult') L([[0.002, 1.606, 0.004], [0.018, 1.629, 0.0185], [0.040, 1.612, 0.0240], [0.0580, 1.584, 0.0225], [0.0655, 1.553, 0.0165], [0.0690, 1.530 - e, 0.0130]], 0.0074, { nu: 4, nv: 24, puff: 0.0040 });
    else {
      L([[0.002, 1.604, 0.003], [0.014, 1.624, 0.0160], [0.028, 1.606, 0.0245], [0.0350, 1.576, 0.0290], [0.0300 + e, 1.537 + e, 0.0230]], 0.0084, { nu: 4, nv: 22, puff: 0.0042 });
      L([[0.002, 1.606, 0.004], [0.017, 1.628, 0.0185], [0.035, 1.606, 0.0245], [0.0460, 1.576, 0.0250], [0.0480, 1.546 - e, 0.0190]], 0.0070, { nu: 4, nv: 22, puff: 0.0038 }); }
    // 頰前短鬢：兩個尖
    L([[0.0810, 1.566, 0.032, 1], [0.0835, 1.530, 0.030, 1], [0.0790, 1.500, 0.033, 1], [0.0640, 1.470 + e, 0.041, 1]], 0.0095, { nu: 4, nv: 18, puff: 0.0036, out: () => [0.8 * k, 0.1, 0.6] }); L([[0.0815, 1.560, 0.022, 1], [0.0850, 1.522, 0.020, 1], [0.0815, 1.496, 0.022, 1], [0.0740, 1.476 - e, 0.027, 1]], 0.0066, { nu: 3, nv: 16, col: 2, puff: 0.0028, out: () => [0.95 * k, 0.1, 0.3] }); await rest(); }
  /* ───────── 長鬢：耳前垂到胸前，兩側長短略有差 ───────── */
  for (const [s, l] of [[1, 0], [-1, 0.020]]) h.side({ s, w: 0.0135, segs: 5, from: 1.535, tint: 0.6, subs: [[0.93, 0.0072, 0.0085, -0.014], [0.70, 0.0042, -0.007, 0.008]], path: [V(0.0800, 1.590, 0.022), V(0.0870, 1.560, 0.017), V(0.0830, 1.515, 0.011), V(0.0775, 1.465, 0.009), V(0.0755, 1.420, 0.022), V(0.0780, 1.370, 0.060), V(0.0825, 1.310, 0.099), V(0.0890, 1.255 + l * 0.5, 0.114), V(0.0900, 1.205 + l, 0.119)] });
  /* ───────── 披髮：耳後起一路直落到腰，尾端分成尖束 ───────── */
  for (const k of [1, -1]) for (const [y, w, x, z, y1] of [[1.545, 0.0165, 0.091, -0.052, 1.40], [1.560, 0.0170, 0.084, -0.082, 1.38]]) h.lockF([V(0.086 * k, y, z + 0.030), V((x + 0.004) * k, y - 0.035, z + 0.010), V((x + 0.002) * k, 1.47, z), V(x * k, y1, z - 0.020)], w, { root: 0.6, peak: 0.45, nv: 18, out: () => [0.85 * k, 0, -0.5] });
  // 左右各一大片長髮合成一整面（中間留一道分線），下緣再伸出幾束長短不一的收尖髮尾，朝同一邊彎；側面看是一道緩緩的 S
  const B = h.backSheet({ y1: 0.870, segs: 7, wide: 1.04, flare: 0.46, tuck: 0.04, bow: kit.ease([[0.70, 0.050], [0.88, 0.012], [1.02, -0.016], [1.16, -0.016], [1.30, -0.004], [1.45, 0], [1.7, 0]]) }); { const d = B.L, y = B.y1; B.lk({ s0: 0, w: 1, y0: 1.628, y: y + 0.40 * d, o: -0.010, o0: -0.010, puff: 0.001, nu: 10, nv: 12, col: 3, m: matIn, ao: () => 0.62, root: 1, peak: 0.55, pw: 0.7, line: false });
    for (const [s, e] of [[-0.62, .24], [-0.20, .16], [0.22, .15], [0.60, .22]]) B.lk({ s0: s, w: 0.27, y0: 1.50, y: y + e * d, o: -0.013, o0: -0.013, hook: 0.12 * Math.sign(s), lift: -0.008, m: matIn, puff: 0.004, nu: 4, nv: 14, col: 3, ao: () => 0.70, root: 0.95, peak: 0.45, pw: 1.0 }); await rest();
    B.mane({ s0: -0.02, s1: 1.04, tips: [[0.15, y - 0.03 * d, 0.17], [0.45, y + 0.06 * d, 0.24], [0.72, y + 0.01 * d, 0.30], [0.95, y + 0.16 * d, 0.36]], notch: 0.190, wave: 0.034, groove: 0.45, o: 0.0055 });
    B.mane({ s0: -1.05, s1: 0.04, tips: [[0.05, y + 0.17 * d, -0.36], [0.29, y + 0.02 * d, -0.30], [0.56, y + 0.09 * d, -0.23], [0.85, y + 0.02 * d, -0.15]], notch: 0.190, wave: -0.034, groove: 0.45, o: 0.0055 }); await rest();
    // 壓在上面的兩束與離群的細縷：[起 s, 迄 s, 半寬, 起高, 尾高（佔長度）, 離面, 尾勾, 尾翹, 波, 厚, nu, nv, 根, 峰, 尖]
    for (const [s0, s1, w, y0, e, o, hook, lift, wave, puff, nu, nv, root, peak, pw] of [[0.30, 0.34, 0.110, 1.56, .10, 0.0140, 0.16, 0.014, 0.022, 0.0060, 4, 24, 0.30, 0.50, 1.0], [-0.40, -0.40, 0.110, 1.55, .13, 0.0140, -0.17, 0.014, -0.022, 0.0060, 4, 24, 0.30, 0.50, 1.0], [0.95, 0.98, 0.050, 1.46, .05, 0.0040, 0.32, 0.024, 0.020, 0.0048, 3, 20, 0.30, 0.5, 1.15], [-0.95, -0.98, 0.050, 1.46, .10, 0.0040, -0.34, 0.024, -0.020, 0.0048, 3, 20, 0.30, 0.5, 1.15], [0.62, 0.66, 0.040, 1.30, -.04, 0.0080, 0.24, 0.020, 0.020, 0.0045, 3, 18, 0.25, 0.5, 1.15]]) B.lk({ s0, s1, w, y0, y: y + e * d, o, hook, lift, wave, puff, nu, nv, col: 2, root, peak, pw, ph: 1.4, o0: -0.009 }); await rest(); }
  /* ───────── 圓髻：頭髮繞橫軸對折成環，正面、背面看是花瓣，側面看是一圈圈 ───────── */
  const Br = [0.0500, 0.0412], BC = onAxis(0.0372), X = V(1, 0, 0), bunN = (p) => { const d = p.clone().sub(BC); d.x *= 0.7; return d.normalize(); };
  const bunP = (phi, v, k) => { const th = lerp(-2.5, 2.5, v), a = Math.abs(th), pin = lerp(1, 0.42, smooth(1.0, 2.5, a)), r = Br[1] * Math.pow(Math.max(0.02, Math.cos(phi)), 0.62) * k; return BC.clone().addScaledVector(X, Math.sin(phi) * Br[0] * pin * k).addScaledVector(A, Math.cos(th) * r * lerp(1, 1.14, smooth(1.3, 2.5, a)) - 0.008 * (1 - Math.cos(phi))).addScaledVector(FW, -Math.sin(th) * r); };
  const lobe = (phi, w, k, puff) => lens((u, v) => { const p = bunP(phi + (2 * u - 1) * w, v, k); return { p, n: bunP(phi, v, k).sub(BC).normalize() }; }, 8, 28, { puff, under: 0.004, proxy: bunN, nk: 0.35, col: phi ? 2 : 1, ao: (u, v) => lerp(0.62, 1, smooth(0, 0.26, v)) * lerp(1, 0.68, smooth(0.74, 1, v)) * (1 - 0.15 * Math.abs(2 * u - 1) ** 3) * lerp(1, 0.78, smooth(0.9, 1.4, phi)) });
  put(lobe(0, 0.40, 0.86, 0.0060), 'head', { lod: 0.4 }); for (const [a, w, k] of [[0.72, 0.34, 0.84], [1.12, 0.22, 0.82]]) pair(lobe(a, w, k, 0.0055), null, { lod: 0.5 });
  // 髻面兩股斜繞的粗髮：由髻前往後下收，在髻後交叉，從背面看是一個清楚的「乂」
  for (const [m, k, a0] of [[1, 0.93, 0.98], [-1, 0.99, 1.06]]) { const pts = Array.from({ length: 13 }, (_, i) => { const t = i / 12, th = lerp(-1.5, 2.45, t); return bunP(m * a0 * Math.cos(PI * clamp((th + 0.75) / 3.4)), (th + 2.5) / 5, k); }); put(lens(lockSurf(pts, (v) => 0.0135 * lerp(0.60, 1, Math.sin(PI * clamp(v * 0.92 + 0.04)) ** 0.6), (v, p) => p.clone().sub(BC).normalize()), 7, 26, { puff: 0.0072, under: 0.004, col: 2, nk: 0.22, round: 0.55, ao: (u, v) => lerp(1, 0.42, Math.abs(2 * u - 1) ** 2.4) * lerp(0.6, 1, smooth(0, 0.2, v)) * lerp(1, 0.55, smooth(0.84, 1, v)) }), 'head', { lod: 0.35 }); }
  pair(lens((u, v) => { const a = -v * PI * 2, q = 0.0215 * u + 1e-4; return { p: BC.clone().add(V(0.0345 + 0.004 * u, 0, 0)).addScaledVector(A, Math.cos(a) * q - 0.004).addScaledVector(FW, Math.sin(a) * q), n: X }; }, 3, 16, { nb: 1, puff: 0.0004, under: 0.006, col: 2, ao: (u) => lerp(0.40, 0.6, u), proxy: () => X, nk: 1 }), null, { mat: matIn, outline: false });
  pair(lens(lockSurf(Array.from({ length: 11 }, (_, i) => { const t = i / 10, a = lerp(-2.6, 2.3, t), q = lerp(0.0160, 0.0085, t); return BC.clone().add(V(0.0405 - 0.012 * Math.abs(2 * t - 1) ** 3, 0, 0)).addScaledVector(A, Math.cos(a) * q - 0.003).addScaledVector(FW, -Math.sin(a) * q); }), (v) => 0.0050 * Math.max(0, Math.sin(PI * v)) ** 0.55, () => [1, 0, 0]), 4, 20, { puff: 0.004, under: 0.002, col: 2, nk: 0, ao: () => 0.84 }));
  // 髻根纏一圈半：背面看是兩條交叉的髮帶
  const coil = (dy, tilt, r, ph) => { const c = curve(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 2 * PI + ph; return onAxis(0.004 + dy + tilt * Math.cos(a), Math.cos(a) * 0.0345, Math.sin(a) * 0.0315); })), b = onAxis(0.004 + dy); return lens((u, v) => { const p = c(v), n = p.clone().sub(b).normalize(), s = n.clone().cross(c.tangent(v)).normalize(); return { p: p.addScaledVector(s, (2 * u - 1) * r), n }; }, 5, 28, { puff: 0.0085, under: 0.004, proxy: bunN, nk: 0.3, col: 1, ao: () => 0.86 }); };
  put(coil(-0.004, 0.005, 0.0115, PI / 2)); put(coil(0.006, -0.006, 0.0100, PI / 2 + 0.6)); { const g = kit.bead([0, 0, 0], 1, 12); g.scale(0.030, 0.034, 0.030); g.translate(...onAxis(0.016).toArray()); put(h.flat(g, 0.55), 'head', { mat: matIn, outline: false }); } await rest();
  /* ───────── 髮帶：白漸青，尾端金線卷草（貼圖上端＝帶尾；藏在髻裡的最底一條是冠板的深鐵色） ───────── */
  const bm = toon({ name: `${id}_band`, kind: 'silk', tint: 'A', recv: 0.3, color: '#ffffff', map: canvasTex(256, 1024, (x, w, H) => {
    const g = x.createLinearGradient(0, 0, 0, H); [[0, '#62a8a2'], [0.10, PAL.tealLight], [0.28, '#f4f4f1'], [1, '#f4f4f1']].forEach(([t, c]) => g.addColorStop(t, c)); x.fillStyle = g; x.fillRect(0, 0, w, H); x.strokeStyle = PAL.gold; x.lineCap = 'round'; const hw = w / 2;
    for (const o of [0, hw]) { x.lineWidth = 5; for (const u of [0.05, 0.95]) { x.beginPath(); x.moveTo(o + u * hw, 0); x.lineTo(o + u * hw, H); x.stroke(); } x.lineWidth = 6; x.beginPath(); x.moveTo(o + hw * .5, 250); x.bezierCurveTo(o + hw * .10, 190, o + hw * .85, 150, o + hw * .70, 90); x.bezierCurveTo(o + hw * .58, 48, o + hw * .22, 66, o + hw * .34, 104); x.bezierCurveTo(o + hw * .42, 122, o + hw * .56, 112, o + hw * .50, 96); x.stroke(); x.lineWidth = 4; x.beginPath(); x.moveTo(o + hw * .42, 205); x.quadraticCurveTo(o + hw * .14, 170, o + hw * .22, 140); x.stroke(); } x.fillStyle = '#2c2e3b'; x.fillRect(0, H - 26, w, 26); }) });
  /* ───────── 高冠：髻前一片上寬下窄的深色冠板，金框、兩道山形金線、頂心一枚金星 ───────── */
  const gold = h.gold();
  const U = A.clone().addScaledVector(FW, 0.26).normalize(), N = X.clone().cross(U).normalize(), B0 = onAxis(0.002).addScaledVector(FW, 0.0390), LEN = 0.101, hw = (v) => lerp(0.0265, 0.0350, v ** 0.9), topY = (x) => LEN + 0.0075 * (1 - Math.min(1, Math.abs(x) / 0.0350)), P = (x, y, z = 0) => B0.clone().addScaledVector(X, x * 1.12).addScaledVector(U, y * 1.36).addScaledVector(N, z - 7 * x * x);
  const face = (z, flip) => kit.grid((u, v) => { const s = 2 * u - 1, x = s * hw(v); return P(x, v * topY(x), z).toArray(); }, 6, 8, { flip }), T = (q, r, o = {}) => kit.tube(curve(q.map(([x, y, z = 0.0012]) => P(x, y, z))), r, { segs: 14, radial: 6, up: N.toArray(), ...o }), Gs = [];
  for (const [z, f] of [[0.0014, false], [-0.0014, true]]) { const g = face(z, f), t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, 0.25, 0.006); put(g, 'head', { mat: bm, outline: false }); } // 冠板的深色取自髮帶貼圖最底一條，不多一個材質
  for (const s of [1, -1]) { Gs.push(T([[0.0265 * s, 0, 0], [0.0308 * s, LEN / 2, 0], [0.0350 * s, LEN, 0]], [0.0037, 0.0036]), T([[0.0355 * s, LEN - 0.001, 0], [0.0180 * s, LEN + 0.0030, 0], [0, LEN + 0.0085, 0]], [0.0035, 0.0036], { segs: 8 })); Gs.push(T([[0.0300 * s, 0.036], [0.0150 * s, 0.0465], [0, 0.0570]], [0.0025, 0.0018], { segs: 8 })); }
  Gs.push(T([[0, 0.069, 0.0010], [0, 0.083, 0.0020], [0, 0.091, 0.0022], [0, 0.099, 0.0010]], (t) => { const w = 0.0040 * Math.sin(PI * clamp(t, 0.02, 0.98)) ** 1.6; return [w + 2e-4, w * 0.6 + 2e-4]; }, { radial: 4 }));
  Gs.push(T([[0, 0.056, 0.0008], [0, 0.069, 0.0010]], [0.0007, 0.0007], { segs: 2, radial: 4 }));
  // 髻根前半圈的金箍
  { const n = 22, band = (r, f) => kit.grid((u, v) => { const a = lerp(-1.75, 1.75, u), e = 1 - Math.abs(2 * u - 1) ** 6 * 0.35; return onAxis(-0.004 + 0.0145 * v * e, Math.sin(a) * (0.0425 + r), Math.cos(a) * (0.0395 + r)).toArray(); }, n, 2, { flip: f }); Gs.push(band(0.0012, false), band(-0.0010, true)); for (const v of [0, 1]) Gs.push(kit.tube(curve(Array.from({ length: 15 }, (_, i) => { const a = lerp(-1.75, 1.75, i / 14), e = 1 - Math.abs(2 * i / 14 - 1) ** 6 * 0.35; return onAxis(-0.004 + 0.0145 * v * e, Math.sin(a) * 0.0428, Math.cos(a) * 0.0398); })), 0.0016, { segs: 26, radial: 6, up: A.toArray() })); }
  await rest(); put(kit.merge(Gs), 'head', { mat: gold, outlineScale: 0.75, lod: 0.45 });
  /* ───────── 借漣月的首飾：0 金簪與流蘇、1 冠前蓮座、2 髻後金飾。每件一個剛體位移 ───────── */
  { const M4 = (p, rx, s, o) => new GX.Matrix4().makeTranslation(...p).multiply(new GX.Matrix4().makeRotationX(rx)).multiply(new GX.Matrix4().makeScale(s, s, s)).multiply(new GX.Matrix4().makeTranslation(...o.map((v) => -v)));
    const pin = onAxis(0.0135), base = P(0, 0.001, 0.0045), tilt = Math.atan2(U.z, U.y) - Math.atan2(-0.0175, 0.0445), mats = [M4([0, pin.y + DY, pin.z + 0.010], 0, 1, [0, 1.6745, -0.068]), M4([base.x, base.y + DY, base.z], tilt, 0.92, [0, 1.684, -0.0435]), M4([0, DY, 0], 0, 1, [0, 0, 0])], inv = mats.map((m) => m.clone().invert());
    let n = 0; const which = () => (n < 7 ? 0 : n < 9 ? 1 : 2), q = V(), R2 = Object.create(rig);
    R2.add = (g, m, o) => { const i = which(), f = (F) => (typeof F === 'function' ? (p, ...a) => F(q.set(...p).applyMatrix4(inv[i]).toArray(), ...a) : F); n++; g.applyMatrix4(mats[i]); return rig.add(g, m, { ...o, skin: f(o.skin), ...(o.shade && { shade: f(o.shade) }), ...(o.color && { color: f(o.color) }) }); };
    R2.chain = (name, host, pts, o) => { const m = mats[which()], c = rig.chain(name, name === 'acc_back' ? `${id}_back3_0` : host, pts.map((p) => V(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]).applyMatrix4(m)), o); return Object.assign(Object.create(c), { points: pts.map((p) => (p.isVector3 ? p : V(...p))) }); };
    const zb = kit.ease([[1.50, -0.150], [1.56, -0.1450], [1.60, -0.1400], [1.64, -0.1300]]);
    await herPins({ ...ctx, only: 'hair', shared: {}, rig: R2, anat: { ...anat, hitBack: (x, y) => ({ p: [x, y, zb(y) + 6 * x * x], n: [x * 8, 0.12, -1] }) } }); }
  /* ───────── 髮帶垂在髻後 ───────── */
  const O = onAxis(-0.002).addScaledVector(FW, -0.034), onHair = (x, y, o) => { let s = x / 0.13; for (let i = 0; i < 5; i++) s *= x / B.veil(s, y, o).p.x; return B.veil(s, y, o).p; };
  for (const s of [1, -1]) h.ribbon(`rib${s > 0 ? 'L' : 'R'}`, [V(0.012 * s, O.y, O.z + 0.004), V(0.0150 * s, 1.620, -0.1500), ...[[0.021, 1.56, 0.024], [0.031, 1.47, 0.027], [0.044, 1.38, 0.029], [0.057, 1.28, 0.031], [0.070, 1.175, 0.032]].map(([x, y, o]) => onHair(x * s, y - (y < 1.2 ? 0.012 * s : 0), o))], 0.0125, { m: bm, sway: 0.18, on: B.skin });
}
