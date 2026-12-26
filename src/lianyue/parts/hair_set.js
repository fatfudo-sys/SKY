// 髮型模板：前髮十款 × 後髮二十款，兩邊分開寫、任意接（合法搭配見 custom/hair_table.js）。
// 接縫的規矩：後髮決定頭髮往哪裡攏（pole）與底層；前髮只用臉部座標，壓在底層上面，不依賴 pole。
// 前髮的 back:true ＝ 額前沒有瀏海，底層必須由髮際往後梳；披散類的後髮這時改成往後攏再披下。
import { makeHair } from './hair_kit.js';
import { FRONTS } from '../custom/hair_table.js';
import { BACK, behindEar, sweepLow } from './hair_men.js';

/* ───────── 前髮：一列＝[左右 k（0 兩側、±1 單側、9 不分側）, 半寬, 級別 0 寬 1 中 2 細, 控制點…]；點 [x, y, 離面]，第四個數代表絕對座標 ───────── */
const SIZE = [{ nu: 7, nv: 26, puff: 0.0068, col: 0 }, { nu: 5, nv: 22, puff: 0.0050 }, { nu: 3, nv: 18, puff: 0.0032, col: 2 }];
const FRONT = {
  // 中分垂鬢：兩道簾幕沿額角彎下，到顴骨外側內收；胸前兩縷長鬢
  f_mid: { L: [
    [0, 0.0190, 0, [0.002, 1.615, 0.006], [0.022, 1.648, 0.019], [0.052, 1.640, 0.025], [0.0770, 1.604, 0.023], [0.0920, 1.566, 0.026, 1], [0.0935, 1.530, 0.021, 1], [0.0870, 1.497, 0.027, 1]],
    [0, 0.0165, 0, [0.002, 1.610, 0.005], [0.020, 1.637, 0.0195], [0.047, 1.619, 0.0265], [0.0700, 1.583, 0.0240], [0.0825, 1.549, 0.045, 1], [0.0845, 1.517, 0.042, 1]],
    [0, 0.0115, 1, [0.002, 1.607, 0.004], [0.016, 1.628, 0.0185], [0.036, 1.606, 0.0260], [0.0560, 1.574, 0.0235], [0.0680, 1.545, 0.0185], [0.0735, 1.525, 0.0165]],
    [0, 0.0062, 2, [0.002, 1.606, 0.004], [0.014, 1.625, 0.0175], [0.029, 1.603, 0.0245], [0.0410, 1.577, 0.0225], [0.0460, 1.556, 0.0180]]],
  temple: 1, fall: [[1, { w: 0.0120, y1: 1.245 }], [-1, { w: 0.0115, y1: 1.275 }]] },
  // 側分長瀏海：分線在角色左額，一大片斜掠過右眉，左邊短短撥開
  f_side: { L: [
    [9, 0.0200, 0, [0.022, 1.612, 0.005], [0.006, 1.649, 0.020], [-0.022, 1.641, 0.028], [-0.0540, 1.603, 0.029], [-0.0745, 1.563, 0.0230], [-0.0885, 1.525, 0.036, 1], [-0.0870, 1.488, 0.038, 1]],
    [9, 0.0178, 0, [0.020, 1.610, 0.005], [0.006, 1.640, 0.021], [-0.014, 1.622, 0.029], [-0.0400, 1.586, 0.029], [-0.0600, 1.551, 0.0230], [-0.0715, 1.520, 0.0180]],
    [9, 0.0130, 1, [0.018, 1.608, 0.004], [0.010, 1.632, 0.021], [-0.004, 1.612, 0.029], [-0.0220, 1.580, 0.0275], [-0.0390, 1.553, 0.0220], [-0.0500, 1.533, 0.0170]],
    [9, 0.0060, 2, [0.016, 1.607, 0.004], [0.012, 1.628, 0.021], [0.003, 1.606, 0.027], [-0.0080, 1.580, 0.0250], [-0.0160, 1.561, 0.0200]],
    [9, 0.0175, 0, [0.026, 1.612, 0.005], [0.041, 1.646, 0.018], [0.063, 1.629, 0.024], [0.0810, 1.594, 0.0220], [0.0940, 1.557, 0.018, 1], [0.0930, 1.519, 0.015, 1], [0.0870, 1.488, 0.022, 1]],
    [9, 0.0110, 1, [0.025, 1.608, 0.004], [0.034, 1.630, 0.0185], [0.050, 1.608, 0.025], [0.0670, 1.574, 0.0220], [0.0775, 1.545, 0.0165], [0.0810, 1.524, 0.0150]]],
  temple: 1, fall: [[-1, { w: 0.0085, y1: 1.330 }], [1, { w: 0.0075, y1: 1.360 }]] },
  // 碎髮：一整片瀏海由髮旋披下，下緣長短、方向都不同；上面再壓幾束翹的
  f_messy: { temple: 1, fringe: [{ a: [-0.435, 0.430], top: 1.672, o: 0.0175, notch: 0.026, edge: 0.026, pow: 0.95, fan: 0.72, mid: 0, hug: 1, wave: 0.05, tips: [[0.03, 1.488, 0.02], [0.115, 1.512, -0.08], [0.215, 1.538, -0.20], [0.30, 1.546, -0.26], [0.405, 1.560, -0.30], [0.49, 1.552, -0.26], [0.60, 1.566, -0.14], [0.69, 1.545, 0.16], [0.80, 1.532, 0.18], [0.895, 1.515, 0.10], [0.97, 1.490, 0.02]] }], L: [
    [0, 0.0135, 1, [0.050, 1.660, 0.004], [0.0700, 1.635, 0.030, 1], [0.0860, 1.602, 0.028, 1], [0.0930, 1.565, 0.022, 1], [0.0915, 1.530, 0.014, 1], [0.0870, 1.502, 0.012, 1]],
    [9, 0.0120, 1, [0.004, 1.655, 0.012], [-0.012, 1.655, 0.030], [-0.0330, 1.622, 0.0440], [-0.0520, 1.585, 0.0400], [-0.0730, 1.557, 0.0330]],
    [9, 0.0105, 1, [0.004, 1.655, 0.012], [0.020, 1.655, 0.030], [0.0360, 1.620, 0.0440], [0.0400, 1.586, 0.0400], [0.0320, 1.560, 0.0310]],
    [9, 0.0050, 2, [0.002, 1.655, 0.012], [0.004, 1.652, 0.034], [0.0030, 1.616, 0.0460], [-0.0060, 1.585, 0.0400], [-0.0200, 1.565, 0.0310]]] },
  // 全攏：額頭全露，只有髮際幾根細短的絨髮
  f_swept: { back: true, L: [
    [0, 0.0024, 2, [0.043, 1.6060, 0.005], [0.050, 1.6070, 0.0120], [0.0580, 1.5930, 0.0130], [0.0625, 1.5740, 0.0085], [0.0610, 1.5600, 0.0060]], [1, 0.0020, 2, [0.026, 1.6100, 0.005], [0.031, 1.6130, 0.0120], [0.0380, 1.6000, 0.0130], [0.0400, 1.5860, 0.0080]], [-1, 0.0018, 2, [0.049, 1.6030, 0.005], [0.057, 1.6020, 0.0110], [0.0660, 1.5860, 0.0110], [0.0690, 1.5660, 0.0060]]] },
  // 單縷：全攏之後，額前鬆脫一長縷彎過右頰
  f_single: { back: true, L: [
    [9, 0.0085, 1, [-0.012, 1.6100, 0.001], [-0.020, 1.6320, 0.0120], [-0.036, 1.6310, 0.0190], [-0.0560, 1.6020, 0.0200], [-0.0710, 1.5650, 0.0190], [-0.0800, 1.5250, 0.0190], [-0.0800, 1.485, 0.044, 1], [-0.0700, 1.445, 0.062, 1], [-0.0620, 1.410, 0.070, 1]],
    [9, 0.0042, 2, [-0.010, 1.6100, 0.001], [-0.016, 1.6270, 0.0110], [-0.029, 1.6230, 0.0190], [-0.0450, 1.5930, 0.0210], [-0.0580, 1.5600, 0.0190], [-0.0650, 1.5300, 0.0170], [-0.0660, 1.5050, 0.0180]]],
  fall: [[1, { w: 0.0060, y1: 1.400, subs: [] }]] },
  // 齊眉：一整片，下緣幾乎齊平、輕輕內彎；兩側及顎的直鬢
  f_blunt: { temple: 1, fringe: [{ a: [-0.445, 0.445], top: 1.676, o: 0.0165, notch: 0.0050, edge: 0.012, pow: 1.8, fan: 0.72, mid: 0, hug: 1, tips: [[0.035, 1.490, 0], [0.105, 1.502, 0], [0.18, 1.532, 0.01], [0.28, 1.544, -0.01], [0.38, 1.549, 0], [0.465, 1.551, 0.01], [0.555, 1.548, -0.01], [0.645, 1.550, 0], [0.735, 1.542, 0.01], [0.82, 1.530, -0.01], [0.895, 1.504, 0], [0.965, 1.488, 0]] }], L: [
    [0, 0.0130, 1, [0.0800, 1.635, 0.008], [0.0900, 1.585, 0.022, 1], [0.0905, 1.535, 0.022, 1], [0.0875, 1.490, 0.027, 1], [0.0830, 1.455, 0.036, 1]],
    [0, 0.0040, 2, [0.010, 1.655, 0.012], [0.018, 1.652, 0.032], [0.0290, 1.612, 0.0420], [0.0310, 1.575, 0.0360], [0.0290, 1.545, 0.0270]],
    [0, 0.0036, 2, [0.020, 1.655, 0.012], [0.034, 1.648, 0.032], [0.0520, 1.606, 0.0400], [0.0560, 1.570, 0.0340], [0.0540, 1.540, 0.0260]]] },
  // 八字：短簾由中央向兩側彎開，髮梢在顴骨旁往外挑，額前留兩根細絲
  f_eight: { temple: 1, L: [
    [0, 0.0175, 0, [0.000, 1.622, 0.004], [0.026, 1.657, 0.012], [0.0600, 1.638, 0.0170], [0.0810, 1.602, 0.0170], [0.0890, 1.566, 0.0150], [0.0900, 1.535, 0.0100]],
    [0, 0.0178, 0, [0.000, 1.614, 0.006], [0.018, 1.647, 0.020], [0.044, 1.634, 0.029], [0.0670, 1.594, 0.0290], [0.0820, 1.557, 0.0240], [0.0970, 1.530, 0.040, 1], [0.1080, 1.522, 0.026, 1]],
    [0, 0.0140, 0, [0.000, 1.609, 0.005], [0.014, 1.634, 0.021], [0.033, 1.612, 0.0290], [0.0510, 1.577, 0.0280], [0.0670, 1.549, 0.0215], [0.0810, 1.532, 0.0200]],
    [0, 0.0068, 2, [0.000, 1.606, 0.004], [0.010, 1.627, 0.019], [0.021, 1.604, 0.0260], [0.0300, 1.578, 0.0240], [0.0400, 1.558, 0.0190]],
    [0, 0.0100, 1, [0.0800, 1.585, 0.020, 1], [0.0885, 1.545, 0.018, 1], [0.0860, 1.500, 0.022, 1], [0.0780, 1.466, 0.034, 1]]] },
  // 側掠：分線偏右，一大片往左掠過額頭、收到左耳後；右邊及顎
  f_sweep: { temple: 1, L: [
    [9, 0.0240, 0, [-0.030, 1.650, -0.002], [-0.006, 1.668, 0.006], [0.028, 1.658, 0.012], [0.0600, 1.632, 0.0130], [0.0830, 1.602, 0.0130], [0.0960, 1.578, -0.012, 1], [0.0930, 1.570, -0.048, 1]],
    [9, 0.0205, 0, [-0.030, 1.610, 0.005], [-0.018, 1.649, 0.020], [0.012, 1.645, 0.029], [0.0480, 1.613, 0.0290], [0.0770, 1.576, 0.0240], [0.0965, 1.555, 0.010, 1], [0.1000, 1.545, -0.022, 1], [0.0930, 1.540, -0.050, 1]],
    [9, 0.0165, 0, [-0.028, 1.606, 0.004], [-0.014, 1.634, 0.021], [0.012, 1.620, 0.0290], [0.0430, 1.586, 0.0280], [0.0690, 1.555, 0.0230], [0.0915, 1.537, 0.016, 1], [0.0965, 1.530, -0.010, 1]],
    [9, 0.0098, 1, [-0.026, 1.604, 0.004], [-0.012, 1.624, 0.020], [0.007, 1.603, 0.0270], [0.0280, 1.573, 0.0260], [0.0470, 1.552, 0.0205], [0.0620, 1.542, 0.0170]],
    [9, 0.0175, 0, [-0.032, 1.612, 0.005], [-0.047, 1.645, 0.018], [-0.0680, 1.621, 0.0230], [-0.0860, 1.584, 0.0200], [-0.0960, 1.545, 0.012, 1], [-0.0930, 1.505, 0.014, 1], [-0.0850, 1.470, 0.026, 1]],
    [9, 0.0062, 2, [-0.031, 1.608, 0.004], [-0.040, 1.630, 0.0185], [-0.0560, 1.605, 0.0250], [-0.0710, 1.570, 0.0220], [-0.0790, 1.540, 0.0180]]],
  fall: [[1, { w: 0.0070, y1: 1.360 }]] },
  // 雙鬢長縷：前額柔柔往後攏，鬢邊兩縷長髮彎彎垂到胸下
  f_tendril: { back: true, L: [
    [0, 0.0190, 0, [0.001, 1.614, 0.006], [0.020, 1.650, 0.017], [0.053, 1.645, 0.0210], [0.0820, 1.608, 0.0180], [0.0960, 1.575, 0.000, 1], [0.0970, 1.560, -0.032, 1], [0.0880, 1.556, -0.062, 1]],
    [0, 0.0160, 0, [0.001, 1.609, 0.005], [0.019, 1.636, 0.017], [0.050, 1.619, 0.0220], [0.0780, 1.580, 0.0185], [0.0940, 1.556, 0.006, 1], [0.0965, 1.543, -0.022, 1], [0.0900, 1.536, -0.046, 1]]],
  fall: [[1, { w: 0.0105, y1: 1.140, curl: 0.011 }], [-1, { w: 0.0100, y1: 1.175, curl: 0.011 }]] },
  // 高髮際：髮際退高、額角更退，稀疏幾束往後梳
  f_high: { back: true, L: [] },
};

/** 圍著頭披下的一片髮：由 top 高度往下，分成幾束，每束收成自己的尾巴；相鄰兩束共用邊界、縫上再壓一細束，所以沒有洞，也不會像一排刀片。
 *  a：起迄方位（×π，0＝正前）；tips：[片上位置 0..1, 尾高, 尾端偏轉（弧度）]；o 離頭；hang：低於這個高度就離開頭自由垂，turn 尾端內收（負＝外翹）；
 *  notch：兩尾之間缺口的高度；pow：尾巴的尖（1 尖、2 以上圓）；fan：<1 時上緣往 mid 收（髮由前往後攏的樣子）；hug：片的兩邊貼回頭上，側面看不到掀開的邊 */
function cape(h, kit, { a, top = 1.682, tips, notch = 0.03, edge = 0.03, o = 0.018, o0 = 0.002, hang = 0, turn = 0.012, wave = 0, puff = 0.0085, nv = 20, col = 1, pow = 1.15, dark = 0, seam = 1, fan = 1, mid = 1, sheet = null, line = 0.9, uneven = 0.0016, hug = 0 }) {
  const { V, HC } = h, { lerp, clamp, smooth } = kit, N = tips.length, U = tips.map((t) => t[0]), M = [0, ...U.slice(1).map((u, i) => (u + U[i]) / 2), 1], R = new Map();
  const rad = (b) => { const k = Math.round(b * 1e4); let r = R.get(k); if (!r) { const p = h.ringAt(b, hang, o).p; R.set(k, (r = Math.hypot(p.x, p.z - HC[2]))); } return r; };
  const at = (u, y, v, d, yE, lift) => { const s = lerp(a[0], a[1], u), b = (fan === 1 ? s : mid + (s - mid) * lerp(fan, 1, smooth(0, 0.8, v))) * Math.PI + d * smooth(0.35, 1, v) ** 2 + wave * Math.sin(v * 5 + s * 9) * smooth(0.1, 0.6, v), e = lerp(o0, o, smooth(0, 0.42, v)) * (hug ? lerp(0.30, 1, smooth(0, 0.20, Math.min(u, 1 - u))) : 1) + lift; if (sheet && y < hang) { const A = (1 - b / Math.PI) * Math.PI, w = smooth(hang, hang - 0.05, y), q = sheet.veil(clamp(A / 1.45, -1.12, 1.12), y, 0.0075 + lift), g = h.ringAt(b, Math.max(y, hang - 0.05), e); g.p.y = y; return { p: g.p.lerp(q.p, w), n: g.n.lerp(q.n, w).normalize() }; } if (hang && y < hang) { const t = (hang - y) / (hang - yE || 1), r = rad(b) + lift - turn * t * t; return { p: V(Math.sin(b) * r, y, HC[2] + Math.cos(b) * r), n: V(Math.sin(b), 0.12, Math.cos(b)).normalize() }; } return h.ringAt(b, y, e); };
  const ao = (u, v) => (1 - dark) * h.aoRoot(0.66, 0.24, 0.26)(u, v), J = (i) => Math.sin(i * 12.9898 + a[0] * 7) * 0.5;
  for (let i = 0; i < N; i++) { const [c, y1, d] = tips[i], lo = M[i], hi = M[i + 1], yn = (j, u) => (j < 0 || j >= N ? y1 + edge : Math.max(y1, tips[j][1]) + notch * (0.75 + 0.5 * Math.abs(J(i + (j > i ? 1 : 0))))), L = yn(i - 1), H = yn(i + 1), lift = uneven * [0, 1, 0.3, 1.4, 0.1, 0.8, 0.4, 1.2][i % 8]; // 兩側缺口不等深，尾巴才不會是對稱的三角形
    h.put(h.lens((x, v) => { const u = lerp(lo - 0.012, hi + 0.012, x), q = clamp(u < c ? (c - u) / (c - lo) : (u - c) / (hi - c)), yE = lerp(y1, u < c ? L : H, q ** pow); return at(u, lerp(top, yE, v), v, d, Math.min(yE, y1 + 1e-3), lift); }, 6, nv, { puff: (v) => puff * lerp(0.35, 1, smooth(0, 0.35, v)), under: 0.0025, col: i % 3 ? col : 0, nk: 0.32, round: 0.55, tipRes: 1.25, ao }), sheet ? sheet.skin : 'head', { outlineScale: line, lod: 0.5 }); }
  if (seam) for (let i = 1; i < N; i++) { const c = M[i], w = (M[i + 1] - M[i - 1]) * (0.15 + 0.07 * J(i * 3)), t0 = 0.10 + 0.22 * Math.abs(J(i * 5)), ye = Math.max(tips[i][1], tips[i - 1][1]) + notch * (0.35 + 0.5 * J(i * 7)), d = (tips[i][2] + tips[i - 1][2]) / 2 + 0.05 * J(i * 2); // 縫上的細束
    h.put(h.lens((x, v) => { const t = lerp(t0, 1, v), W = w * Math.max(0, lerp(0.25, 1, smooth(0, 0.4, v)) * (1 - smooth(0.45, 1.02, v))); return at(c + (2 * x - 1) * W, lerp(top, ye, t), t, d, ye, (0.0014 + uneven) * smooth(0, 0.3, v)); }, 3, 14, { puff: puff * 0.55, under: 0.002, col: 2, nk: 0.32, ao: (u, v) => (1 - dark) * lerp(0.75, 1, smooth(0, 0.3, v)) }), sheet ? sheet.skin : 'head', { outlineScale: line * 0.78 }); }
}
/** 額前往後攏的一整片：由髮際長出、微微拱起、收進束點；相鄰兩束共用邊界，髮際不會露出底殼或一排尖爪 */
function sweep(h, kit, { n = 11, span = 0.43, o = 0.0120, end = 0.0135, k = 0, over = false } = {}) { // over：束點在頸後，要翻過頭頂（極座標在額頭正好是對蹠點，改用三點彎過去）
  const { lerp, smooth } = kit, A = [0]; for (let i = 0; i < n; i++) A.push(A[i] + 1 + 0.45 * Math.sin(i * 2.7 + 0.8)); const B = A.map((v) => (v / A[n] * 2 - 1) * span), e = Math.min(0.30, h.sH(0) * 0.3);
  const dir = (b, v, root, sw) => { if (!over) { const x = h.phiAt(b); return h.dirAt(x + sw * v * (1 - v), lerp(h.sH(x) + root, e, v)); } const a = b * Math.PI, y = h.edge(Math.abs(b)) - root * 0.09, p = h.dirY(a, y), q = h.V(Math.sin(a) * 1.15 + sw, 1.05, Math.cos(a) * 0.35), r = h.dirAt(b / span * 1.25, 0.34), w = (1 - v) ** 2, m = 2 * v * (1 - v); return p.multiplyScalar(w).addScaledVector(q, m).addScaledVector(r, v * v).normalize(); };
  const off = (t, v) => lerp(0.0026, lerp(t, end, smooth(0.45, 1, v)), smooth(-0.09, 0.26, v)); // 髮根貼著額頭慢慢隆起，髮際才不會像一塊板子的切口
  for (let i = 0; i < n; i++) { const top = o + 0.0022 * Math.sin(i * 2.1), root = 0.012 + k + 0.007 * Math.sin(i * 1.7), sw = 0.06 * Math.sin(i * 1.3 + 0.4);
    h.put(h.lens((u, v) => h.skull(dir(lerp(B[i], B[i + 1], lerp(-0.05, 1.05, u)), v, root, sw), off(top, v)), 6, 20, { puff: (v) => 0.0012 + 0.0050 * smooth(-0.02, 0.28, v), under: 0.0018, col: i % 3 ? 1 : 0, nk: 0.35, round: 0.5, ao: h.aoRoot(0.84, 0.14, 0.24) }), 'head', { outlineScale: 0.8, lod: 0.5 });
    if (i) h.put(h.lens((u, v) => { const t = lerp(0.12 + 0.07 * (i % 3), 0.96, v), W = 0.017 * Math.sin(Math.PI * Math.min(1, v * 0.8 + 0.2)) * (0.7 + 0.4 * (i % 2)); return h.skull(dir(B[i] + (2 * u - 1) * W, t, root, sw), off(o + 0.0030, t)); }, 3, 15, { puff: 0.0040, under: 0.0015, col: 2, nk: 0.35, ao: h.aoRoot(0.8, 0.2, 0.1) }), 'head', { outlineScale: 0.65 }); }
}
/** 胸前的長鬢：由太陽穴垂下，下頷處退到顎角後，過了鎖骨才貼著衣服往前 */
function fall(h, s, { w = 0.0100, y1 = 1.26, curl = 0.004, x = 0, gap = 0.026, stiff, tint = 0.6, subs = [[0.92, w * 0.55, 0.0080, -0.012], [0.68, w * 0.36, -0.0065, 0.008]] }, kit) {
  const { V } = h, { smooth, lerp } = kit, sy = h.shoulder, P = [V(0.0800 + x, 1.590, 0.022), V(0.0875 + x, 1.558, 0.018), V(0.0845 + x, 1.515, 0.012)]; let z = 0.012;
  const n = Math.max(2, Math.round((1.468 - y1) / 0.05)); for (let i = 0; i <= n; i++) { const y = lerp(1.468, y1, i / n), X = 0.0790 + x + 0.012 * smooth(1.40, 1.24, y) + curl * Math.sin((1.468 - y) * 24); z = Math.max(z, lerp(0.010, h.bodyZ(X, Math.min(y, sy - 0.02), gap), smooth(sy + 0.12, sy - 0.02, y))); P.push(V(X, y, z)); }
  h.side({ s, w, path: P, subs, tint, stiff, from: 1.535, segs: y1 > 1.34 ? 3 : 5 });
}

async function front(h, ctx, D, short) { // short：短髮，胸前不留長鬢
  const { V, lockF } = h, { kit } = ctx; if (D.back) { sweep(h, kit, { ...(h.P0.y < 0.2 && { o: 0.0180, end: 0.0165, over: true }), ...D.sweep }); await ctx.rest(); }
  if (D.temple) for (const k of [1, -1]) for (const [w, z, ...q] of [[0.0170, 1, [0.052, 1.640, 0.018], [0.0720, 1.610, 0.040], [0.0835, 1.575, 0.030], [0.0855, 1.540, 0.018], [0.0820, 1.505, 0.016]], [0.0140, 1, [0.060, 1.642, -0.002], [0.0795, 1.608, 0.012], [0.0880, 1.572, 0.004], [0.0890, 1.540, -0.004], [0.0850, 1.512, -0.002]]]) lockF(q.map((p) => V(p[0] * k, p[1], p[2])), w, { root: 0.12, peak: 0.55, pw: 0.75, ...SIZE[z], line: 0.6 }); // 額角：補住瀏海與鬢髮之間的縫
  for (const [k0, w, z, ...q] of D.L) for (const k of k0 === 0 ? [1, -1] : [1]) { const e = k0 === 0 && k < 0 ? 0.0022 : 0; // 左右不完全對稱
    lockF(q.map((p, i) => { const y = p[1] + e * i * (z === 2 ? -1 : 1) * 0.4; return p.length > 3 ? V(p[0] * k, y, p[2]) : [p[0] * k, y, p[2] > 0.012 ? 0.012 + (p[2] - 0.012) * 0.50 : p[2]]; }), w, { root: 0.16, peak: 0.46, pw: 0.95, ...SIZE[z] }); }
  await ctx.rest();
  for (const g of D.fringe || []) cape(h, kit, g); await ctx.rest();
  for (const [s, o] of (!short && D.fall) || []) fall(h, s, o, kit); await ctx.rest();
}

/* ───────── 做髻、環、結的小工具 ───────── */
function tools(h, ctx) {
  const { V, GX, lens, put } = h, { kit } = ctx, { lerp, smooth, curve, clamp } = kit, PI = Math.PI, TAU = 2 * PI, fn = (f) => (typeof f === 'function' ? f : () => f);
  const T = {
    /** 一股頭髮：沿 path 的圓管，表面是 m 片互相疊壓的髮束，繞 tw 弧度。up：截面的參考方向 */
    hank(path, R, { m = 4, tw = 1.0, nu = 5, nv = 26, up = [0, 0, 1], flat = 1, puff = 0.0045, skin = 'head', w = 1.28, col = 1, ao = null, seam = 0 } = {}) {
      const c = curve(path), rr = fn(R), U = V(...(up.isVector3 ? up.toArray() : up)), fr = h.row((v) => { const t = c.tangent(v), n = U.clone().addScaledVector(t, -U.dot(t)).normalize(); return { p: c(v), n, b: t.clone().cross(n), r: rr(v) }; });
      for (let i = 0; i < m; i++) { const a0 = i / m * TAU + seam, k = 1 + 0.05 * (i % 2), S = (u, v) => { const f = fr(v), a = a0 + tw * v + (2 * u - 1) * w * PI / m, n = f.n.clone().multiplyScalar(Math.cos(a) / 1).addScaledVector(f.b, Math.sin(a) / flat).normalize(); return { p: f.p.clone().addScaledVector(f.n, Math.cos(a) * f.r * k).addScaledVector(f.b, Math.sin(a) * f.r * flat * k), n }; };
        put(lens(S, nu, nv, { puff, under: 0.002, nk: 0.30, proxy: (p, u, v) => S(u, v).n, col: i % 2 ? 2 : col, ao: ao || ((u) => 1 - 0.30 * Math.abs(2 * u - 1) ** 3) }), skin, { outlineScale: 0.85 }); }
    },
    /** 圓髻：髮束由髻心旋著包住一顆扁球。c 中心、d 朝外的軸 */
    ball(c, d, R, { m = 7, tw = 1.7, flat = 0.86, puff = 0.0050, nv = 18, nu = 5, t0 = 0.05, t1 = 0.92 } = {}) {
      const z = V(...(d.isVector3 ? d.toArray() : d)).normalize(), x = V(0, 0, 1).addScaledVector(z, -z.z).normalize(), y = z.clone().cross(x), at = (a, th, k) => { const n = x.clone().multiplyScalar(Math.cos(a) * Math.sin(th)).addScaledVector(y, Math.sin(a) * Math.sin(th)).addScaledVector(z, Math.cos(th)); return { p: c.clone().addScaledVector(n, R * k).addScaledVector(z, -(1 - flat) * R * k * Math.cos(th)), n }; };
      for (let i = 0; i < m; i++) { const k = 1 + 0.045 * (i % 2); put(lens((u, v) => { const th = PI * lerp(t0, t1, v), w = (1.35 * PI / m) * lerp(0.75, 1, smooth(0, 0.4, v)); return at(i / m * TAU + tw * (1 - v) ** 1.3 + (2 * u - 1) * w, th, k); }, nu, nv, { puff, under: 0.002, nk: 0.35, proxy: (p) => p.clone().sub(c).normalize(), col: i % 2 ? 2 : 1, ao: (u, v) => lerp(0.70, 1, smooth(0, 0.25, v)) * lerp(1, 0.62, smooth(0.72, 1, v)) * (1 - 0.30 * Math.abs(2 * u - 1) ** 3) }), 'head', { outlineScale: 0.85 }); }
    },
    /** 髮際到任一束點的攏髮（不靠 pole，所以一顆頭可以有兩個束點）。half ±1：只梳那一側，界線在中線 */
    gather(P, { half = 0, n = 9, w = 1.35, o = 0.0105, puff = 0.0065, thin = true, end = 0.94, ks = 1 } = {}) {
      const d1 = V(...P).normalize(), A = d1, sl = (a, b, t) => { const q = Math.acos(clamp(a.dot(b), -1, 1)), s = Math.sin(q) || 1; return a.clone().multiplyScalar(Math.sin((1 - t) * q) / s).addScaledVector(b, Math.sin(t * q) / s); };
      const D = (t) => { t = clamp(t); if (!half) { const k = t * 2 - 1; return h.dirY(k * PI, h.edge(Math.abs(k)) + 0.004); } if (t < 0.60) { const k = t / 0.60; return h.dirY(k * PI * half, h.edge(k) + 0.004); } const q = (t - 0.60) / 0.40, a = h.dirY(PI, h.edge(1)), b = h.dirY(0, h.edge(0)), e0 = Math.atan2(a.y, a.z), e1 = Math.atan2(b.y, b.z), e = lerp(e0 < 0 ? e0 + TAU : e0, e1, q); return V(0.004 * half, Math.sin(e), Math.cos(e)).normalize(); };
      const one = (tc, hw, off, pf, nu, nv, col, line) => put(lens((u, v) => { const x = 2 * u - 1, t = tc + x * hw, a = D(half ? (tc < 0.6 ? Math.min(t, 0.6) : Math.max(t, 0.603)) : t), b = A, d = sl(a, b, v * end), p = h.skull(d, lerp(0.0045, off, smooth(0, 0.35, v))); if (half && p.p.x * half < 0.0012) p.p.x = 0.0012 * half; return p; }, nu, nv, { puff: (v) => pf * lerp(0.35, 1, smooth(0, 0.35, v)), under: 0.003, col, nk: 0.5, ends: 0.3, ao: (u, v) => lerp(0.86, 1, smooth(0, 0.2, v)) * lerp(1, 0.60, smooth(0.80, 1, v)) * (1 - 0.18 * Math.abs(2 * u - 1) ** 3) }), 'head', { outlineScale: line });
      const cut = Math.round(n * 0.6), T0 = (i) => (!half ? (i + 0.5) / n : i < cut ? (i + 0.5) / cut * 0.6 : 0.6 + (i - cut + 0.5) / (n - cut) * 0.4); for (let i = 0; i < n; i++) { const t = T0(i); one(t, w * 0.5 / n, o + 0.0022 * (i % 2), puff, 5, 15, i % 2, 1); } if (thin) for (let i = 0; i < n; i++) one((i + 0.02) / n + 0.006 * (i % 3), 0.13 / n, o + 0.0050, 0.0040, 3, 13, 2, 0.7);
    },
    /** 布料取髮帶貼圖上的純色；gold：取同一張圖的金線，所以小金飾不必另開材質 */
    cloth(g, skin = 'head', { gold = false, line = 0.7 } = {}) { const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, gold ? 0.05 : 0.25, 0.5); put(g, skin, { mat: T.band(), outlineScale: line }); },
    band() { return (h._band ||= h.bandMat()); },
    /** 纏髮根的布 */
    wrap(c, d, r, { n = 3, step = 0.0045, w = 0.0046, squash = 1 } = {}) { const z = V(...(d.isVector3 ? d.toArray() : d)).normalize(), x = V(1, 0, 0).addScaledVector(z, -z.x).normalize(), y = z.clone().cross(x), G = []; for (let i = 0; i < n; i++) { const o = c.clone().addScaledVector(z, (i - (n - 1) / 2) * step), t = 0.10 * Math.sin(i * 2.1 + 1); G.push(kit.tube(curve(Array.from({ length: 16 }, (_, j) => { const a = j / 16 * TAU; return o.clone().addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r * squash).addScaledVector(z, Math.sin(a) * r * t); }), true), [0.0024, w], { segs: 26, radial: 7, closed: true, up: (_, p) => p.clone().sub(o).normalize() })); } T.cloth(kit.merge(G)); },
    /** 布花：兩層圓瓣、金蕊 */
    flower(p, n, r, { petals = 5, spin = 0 } = {}) {
      const G = [], z = V(...(n.isVector3 ? n.toArray() : n)).normalize(); for (const [m, k, up, a0] of [[petals, 1, 0.30, 0], [petals, 0.66, 0.62, 0.6]]) for (let i = 0; i < m; i++) { const a = i / m * TAU + a0 + spin, ca = Math.cos(a), sa = Math.sin(a); G.push(kit.shell((u, v) => { const q = (2 * u - 1), L = r * k * v, W = r * k * 0.62 * Math.sin(PI * Math.min(0.96, 0.12 + 0.80 * v)) ** 0.8 * q, zz = r * k * (up * v * v + 0.16 * q * q * v) - 0.10 * r * k * smooth(0.8, 1, v); return V(ca * L - sa * W, sa * L + ca * W, zz); }, 4, 5, { thickness: 0.0010 })); }
      const pl = (g) => kit.place(g, p, z, Math.abs(z.y) > 0.9 ? [0, 0, 1] : [0, 1, 0]); T.cloth(pl(kit.merge(G)), 'head', { line: 0.6 }); const B = [kit.bead([0, 0, r * 0.30], r * 0.17, 8)]; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; B.push(kit.bead([Math.cos(a) * r * 0.24, Math.sin(a) * r * 0.24, r * 0.30], r * 0.07, 6)); } T.cloth(pl(kit.merge(B)), 'head', { gold: true, line: 0.4 });
    },
    /** 蝴蝶結；name 給了，兩條尾巴就有骨鏈 */
    bow(o, n, r, { tails = 0.05, name = null } = {}) {
      const z = V(...(n.isVector3 ? n.toArray() : n)).normalize(), y = V(0, 1, 0).addScaledVector(z, -z.y).normalize(), x = y.clone().cross(z), P = (a, b, c) => o.clone().addScaledVector(x, a).addScaledVector(y, b).addScaledVector(z, c), G = [];
      for (const s of [1, -1]) { G.push(kit.ribbon([P(0, 0, 0.002), P(s * r * 0.55, r * 0.42, 0.006), P(s * r * 1.12, r * 0.30, 0.004), P(s * r * 1.02, -r * 0.18, 0.001), P(s * r * 0.45, -r * 0.16, 0.003), P(0, 0, 0.003)], z.toArray(), (t) => r * (0.20 + 0.22 * Math.sin(PI * t)), { segs: 20, nu: 2, thickness: 0.0016 }));
        const e = tails * (s > 0 ? 1 : 0.84), pts = [P(s * 0.002, -0.001, 0.002), P(s * r * 0.36, -e * 0.40, 0.006), P(s * r * 0.55, -e * 0.75, 0.005), P(s * r * 0.62, -e, 0.005)], g = kit.ribbon(pts, x.toArray(), (t) => r * (0.16 + 0.12 * t), { segs: 10, nu: 2, thickness: 0.0016 });
        if (!name) { G.push(g); continue; } const c = h.chain(`${name}${s > 0 ? 0 : 1}`, pts, { like: 'hair_L_cheek_b', stiffness: 0.16, damping: 0.2, gravity: 0.6, radius: 0.004, wind: 0.9 }), t = Array.from({ length: g.attributes.uv.count }, (_, i) => g.attributes.uv.getY(i)); T.cloth(g, (_, i) => (t[i] < 0.02 ? [['head', 1]] : ctx.chainW(c, t[i]))); }
      const k = kit.bead([0, 0, 0], 1, 8); k.scale(r * 0.26, r * 0.26, r * 0.20); G.push(kit.place(k, P(0, 0, 0.004), z)); T.cloth(kit.merge(G));
    },
    /** 木簪：一頭略粗、刻兩道的素簪 */
    woodPin(a, b, r = 0.0030) { const m = ctx.toon({ name: `${h.id}_wood`, kind: 'cloth', tint: 'M', color: '#6f4a37', recv: 0.2 }), c = curve([a, a.clone().lerp(b, 0.5).add(V(0, 0.003, 0)), b]), up = [0, 1, 0]; put(kit.tube(c, (t) => r * (lerp(1.25, 0.55, t) + 0.35 * Math.exp(-(((t - 0.05) / 0.035) ** 2)) - 0.28 * Math.exp(-(((t - 0.12) / 0.012) ** 2)) - 0.28 * Math.exp(-(((t - 0.155) / 0.012) ** 2))), { segs: 40, radial: 8, up }), 'head', { mat: m, outlineScale: 0.8 }); },
    /** 披在背後的一整面長髮：左右兩大片，下緣收成柔尾，再壓幾縷。tips 尾高（佔長度） */
    flow({ y1 = 0.98, top = 1.668, flare = 0.30, wide = 1.03, wave = 0.02, notch = 0.10, tips = [0.02, 0.10, 0.03, 0.16], hook = 1, even = 0, wisps = 1, tuck = 0.10, bow = null, lower = 0, segs = 7 } = {}) {
      const B = h.backSheet({ y1, segs, wide, flare, tuck, bow }), y = B.y1, d = B.L, U = [0.12, 0.40, 0.68, 0.94], H = [0.10, 0.14, 0.18, 0.24].map((v) => v * hook);
      B.lk({ s0: 0, w: 1, y0: top - 0.012, y: y + 0.40 * d, o: -0.010, o0: -0.010, puff: 0.001, nu: 10, nv: 12, col: 3, m: h.matIn, ao: () => 0.62, root: 1, peak: 0.55, pw: 0.7, line: false }); for (const [s, e] of [[-0.6, .2], [-0.2, .13], [0.2, .12], [0.6, .18]]) B.lk({ s0: s, w: 0.27, y0: 1.50, y: y + e * d, o: -0.013, o0: -0.013, hook: 0.10 * Math.sign(s) * hook, lift: -0.008, m: h.matIn, puff: 0.004, nu: 4, nv: 14, col: 3, ao: () => 0.70, root: 0.95, peak: 0.45, pw: 1.0 });
      const q = (i) => y + (even ? tips[i] * even : tips[i]) * d; B.mane({ s0: -0.02, s1: 1.04, y0: top, tips: U.map((u, i) => [u, q(i), H[i]]), notch, wave, o: 0.0055 }); B.mane({ s0: -1.05, s1: 0.04, y0: top, tips: U.map((u, i) => [1 - u, q(3 - i ? 3 - i : 3) + 0, 0]).map((_, i) => [1 - U[3 - i], q(3 - i) + 0.02 * d * (i % 2), -H[3 - i]]), notch, wave: -wave, o: 0.0055 });
      if (wisps) for (const [s0, s1, w, a, e, o, hk, nv] of [[0.30, 0.34, 0.10, 1.57, .12, 0.0135, 0.14, 22], [-0.42, -0.40, 0.10, 1.55, .16, 0.0135, -0.15, 22], [0.95, 0.98, 0.045, 1.46, .06, 0.0040, 0.28, 18], [-0.95, -0.98, 0.045, 1.46, .12, 0.0040, -0.30, 18]]) B.lk({ s0, s1, w, y0: a - lower, y: y + e * d, o, hook: hk * hook, lift: 0.014 * hook, wave: wave * Math.sign(s0), puff: 0.0055, nu: 4, nv, col: 2, root: 0.30, peak: 0.5, pw: 1.05, ph: 1.4, o0: -0.009 }); return B;
    },
  };
  return T;
}

/* ───────── 底層 ───────── */
const high = async (h, ctx, f, half = false) => { h.shell({ off: f.back ? 0.0006 : 0.0014 }) /* 額前往後梳的髮根只離頭皮 2.6 公釐，底殼要再低 */; h.fade(); await h.combAll({ range: (a) => (!half || a < 1.8) && (!f.back || a > 1.0) }); await h.roots({ range: (a) => (!half || a < 1.35) && (!f.back || a > 1.0), temple: !half && !f.back }); };
/** 頸後束點：額前由髮際正中往後梳的幾束，免得沒有瀏海時露出底殼 */
const low = async (h, ctx, f) => { const { V } = h; h.shell({ s0: 0.05, grow: 0.022, off: f.back ? 0.0006 : 0.0014 }); h.fade(); await sweepLow(h, ctx); if (!f.back) for (const [x, w, y] of [[0.003, 0.0165, 1.6150], [0.021, 0.0150, 1.6160], [-0.016, 0.0150, 1.6165], [0.036, 0.0130, 1.6135], [-0.032, 0.0130, 1.6135], [0.050, 0.0135, 1.6085], [-0.046, 0.0135, 1.6090], [0.012, 0.0080, 1.6125], [-0.007, 0.0080, 1.6130]]) h.lockF([[x, y + h.hl, 0.0012], [x * 0.97, y + h.hl * 0.6 + 0.013, 0.0085], [x * 0.90, 1.6480, 0.0150], V(x * 0.8, 1.6790, 0.028), V(x * 0.7, 1.6920, -0.010), V(x * 0.55, 1.6860, -0.055)], w, { root: 0.12, peak: 0.42, pw: 0.7, puff: 0.0048, nu: 6, nv: 20 }); };
/** 由髮旋垂落；沒有瀏海時改成往後攏 */
const drop = async (h, ctx, f) => { if (f.back) { await high(h, ctx, f, true); behindEar(h); } else { h.shell({ s0: 0.0, grow: 0.022 }); h.fade(); await BACK.fall(h, ctx); } };
const HIGH = {}, LOW = { pole: [0, -0.36, -0.93], shine: [0, 0.87, -0.49], swirl: 0, backRing: [1.40, 1.18] }, FALL = (f) => (f.back ? { pole: [0, 0.80, -0.60], ring: 0.44 } : { pole: [0, 0.965, -0.26], ring: 0.52, swirl: 0 }), KID = { pole: [0, 0.965, -0.26], ring: 0.50, swirl: 0 };

/* ───────── 後髮：opt 給 makeHair；under 底層；build 主體與飾物 ───────── */
const back = {
  b_tail: { opt: HIGH, under: high, build: (h) => BACK.tail(h) },
  b_half: { opt: HIGH, under: (h, c, f) => high(h, c, f, true), build(h, ctx, T) { behindEar(h); T.flow({ y1: 0.985, top: 1.670 }); h.bun(); h.crown(); } },
  b_topknot: { opt: { ring: 0.40 }, under: high, build(h, ctx, T) {
    const { V, onAxis, A } = h; T.ball(onAxis(0.030), A, 0.0290, { m: 7, tw: 2.0, flat: 0.92 }); T.wrap(onAxis(0.006), A, 0.0235, { n: 3 });
    const e = [onAxis(0.028, 0.064, 0.006), onAxis(0.020, -0.060, -0.004)]; T.woodPin(e[0], e[1]);
    for (const [x, z, y] of [[0.012, 0.006, 0.013], [-0.014, -0.002, 0.010]]) h.lockF([onAxis(0.054, x * 0.3, 0), onAxis(0.062 + y * 0.4, x, z), onAxis(0.064 + y * 0.2, x * 2.0, z * 2.5), onAxis(0.054, x * 3.0, z * 4)], 0.0036, { ...SIZE[2], nv: 12, out: () => A.toArray() });
    for (const s of [1, -1]) h.ribbon(`rib${s > 0 ? 'L' : 'R'}`, [onAxis(0.004, 0.010 * s, -0.022), V(0.018 * s, 1.655, -0.125), V(0.026 * s, 1.610, -0.140), V((0.032 + 0.004 * s) * s, 1.545 - 0.012 * s, -0.144)], 0.0070, { segs: 3, m: T.band(), sway: 0.2 }); } },
  b_low: { opt: LOW, under: low, build: (h) => BACK.low(h) },
  b_loose: { opt: FALL, under: drop, async build(h, ctx, T, f) { const B = T.flow({ y1: 1.02, top: 1.672, wide: 1.06, flare: 0.36, wave: 0.03, notch: 0.12 }); crownCover(h, ctx, f, B); } },
  b_crop: { short: true, opt: FALL, under: drop, build(h, ctx) { // 後腦蓬、頸後收短；層層往下疊，尾端各自翹
    const { kit } = ctx, P = (n, y, d, seed, sw = 0.10) => { const r = kit.rng(seed); return Array.from({ length: n }, (_, i) => [(i + 0.5 + 0.3 * (r() - 0.5)) / n, y + d * (r() - 0.5), sw * (r() - 0.5) * 2]); };
    cape(h, kit, { a: [0.60, 1.40], top: 1.590, tips: P(7, 1.442, 0.022, 3, 0.12), notch: 0.022, edge: 0.03, o: 0.0085, hang: 1.482, turn: 0.004, dark: 0.12 }); cape(h, kit, { a: [0.435, 1.565], top: 1.660, tips: P(10, 1.480, 0.034, 8, 0.24), notch: 0.036, edge: 0.026, pow: 0.95, o: 0.0140, hang: 1.530, turn: 0.012, puff: 0.0105 });
    cape(h, kit, { a: [0.40, 1.60], top: 1.690, tips: P(9, 1.535, 0.040, 21, 0.34), notch: 0.046, edge: 0.034, pow: 0.95, o: 0.0185, hang: 1.565, turn: 0.004, puff: 0.0115 }); } },
  b_braid: { opt: { ...LOW, pole: [0.09, -0.38, -0.92] }, under: low, build: (h, ctx) => BACK.braid(h, ctx) },

  b_chignon: { opt: LOW, under: low, build(h, ctx, T) { // 頸後一個橫臥的大髻：兩股交盤，外側一朵布花
    const { V, onAxis, A } = h, c = onAxis(0.020).add(V(0, -0.012, 0)), P = (a, r, o) => c.clone().add(V(Math.cos(a) * r * 1.35, Math.sin(a) * r, 0)).addScaledVector(A, o); T.ball(c.clone().addScaledVector(A, -0.004), A, 0.0270, { m: 6, tw: 1.0 });
    T.hank(Array.from({ length: 12 }, (_, i) => P(2.2 - i / 11 * 5.6, 0.0235, 0.004 + 0.006 * Math.sin(i / 11 * 3.1))), (v) => 0.0165 * ctx.kit.smooth(-0.15, 0.2, v) * ctx.kit.lerp(1, 0.45, ctx.kit.smooth(0.70, 1, v)), { m: 4, tw: 2.4, up: A, nv: 34 }); T.hank(Array.from({ length: 8 }, (_, i) => P(-1.2 - i / 7 * 4.0, 0.0085, 0.020 + 0.003 * i / 7)), (v) => 0.0105 * ctx.kit.lerp(1, 0.4, v), { m: 3, tw: 1.6, up: A, nv: 20 });
    const q = V(0.058, c.y + 0.026, c.z + 0.022); T.flower(q, [0.80, 0.25, -0.50], 0.0185); T.flower(q.clone().add(V(-0.014, 0.022, -0.006)), [0.62, 0.55, -0.55], 0.0115, { spin: 0.4 });
    for (const [x, l] of [[0.030, 0.05], [-0.024, 0.036]]) h.lockF([V(x, 1.480, -0.108), V(x * 1.3, 1.462, -0.112), V(x * 1.35, 1.462 - l * 0.5, -0.104), V(x * 1.1, 1.462 - l, -0.096)], 0.0042, { ...SIZE[2], out: () => [x * 8, 0, -1] }); } },
  b_rings: { opt: { pole: [0, 0.93, -0.36], ring: 0.42 }, under: (h) => { h.shell(); h.fade(); }, async build(h, ctx, T) { // 頭頂兩側兩個立著的髮環，根部纏布、垂短帶
    const { V } = h, { kit } = ctx; for (const s of [1, -1]) { const d = V(0.50 * s, 0.82, -0.26).normalize(); T.gather(d.toArray(), { half: s, n: 9 }); await ctx.rest(); const b = h.skull(d, 0.006).p, up = V(0.42 * s, 0.90, -0.06).normalize(), sd = V(0.80 * s, -0.40, -0.45).normalize(), c = b.clone().addScaledVector(up, 0.045), nn = up.clone().cross(sd).normalize();
      T.hank(Array.from({ length: 16 }, (_, i) => { const a = -Math.PI / 2 + 0.26 + (i / 15) * (2 * Math.PI - 0.52); return c.clone().addScaledVector(sd, Math.cos(a) * 0.0290).addScaledVector(up, Math.sin(a) * 0.0400); }), (v) => 0.0128 * (1 + 0.16 * Math.sin(Math.PI * v)), { m: 4, tw: 3.0, up: nn, nv: 40, flat: 1.12 }); T.ball(b.clone().addScaledVector(up, 0.003), up, 0.0205, { m: 5, tw: 0.8, flat: 0.8, nv: 12 }); T.wrap(b.clone().addScaledVector(up, 0.010), up, 0.0185, { n: 2 });
      T.flower(b.clone().addScaledVector(up, 0.012).add(V(-0.002 * s, 0, 0.021)), [0.15 * s, 0.25, 0.95], 0.0125); h.ribbon(`rib${s > 0 ? 'L' : 'R'}`, [b.clone().add(V(0.010 * s, 0.006, -0.016)), b.clone().add(V(0.030 * s, -0.012, -0.024)), V(0.098 * s, 1.560, -0.070), V(0.104 * s, 1.490, -0.074), V(0.102 * s, 1.415 - 0.01 * s, -0.070)], 0.0066, { segs: 4, m: T.band(), sway: 0.2 }); await ctx.rest(); } napeFall(h, ctx, 1.415); void kit; } },
  b_plait: { opt: { ...LOW, pole: [0.30, -0.30, -0.90] }, under: low, async build(h, ctx, T) { h.lockF([[0.044, 1.608, 0.003], [0.057, 1.630, 0.0095], h.V(0.0740, 1.640, 0.022), h.V(0.0840, 1.628, -0.016), h.V(0.0850, 1.602, -0.055)], 0.0200, { root: 0.3, peak: 0.5, pw: 0.7, nu: 6 }); /* 辮子偏一側，另一頭頂前補一束 */ // 斜斜一條鬆編長辮，由左耳後搭到胸前，辮上別幾朵小布花
    const { V, onAxis } = h, sy = h.shoulder, z = (x, y, o) => Math.max(0.02, h.bodyZ(x, y, o)), O = onAxis(-0.004), K = [O, onAxis(0.016), V(0.070, sy + 0.135, -0.066), V(0.092, sy + 0.095, -0.020), V(0.092, sy + 0.050, 0.040), V(0.084, sy - 0.020, z(0.084, sy - 0.020, 0.042)), V(0.076, sy - 0.120, z(0.076, sy - 0.120, 0.044)), V(0.070, sy - 0.220, z(0.070, sy - 0.220, 0.046)), V(0.072, sy - 0.330, z(0.072, sy - 0.330, 0.050))];
    await h.braid({ path: K, R: 0.0200, n: 5.6 }); T.wrap(onAxis(0.006), h.A, 0.0195, { n: 2 }); const q = onAxis(0.014, 0.018, 0.010); T.flower(q, [0.86, 0.30, -0.35], 0.0170); T.flower(q.clone().add(V(-0.012, 0.024, 0.002)), [0.75, 0.60, -0.25], 0.0110, { spin: 0.5 }); } },
  b_pinned: { opt: { pole: [0, 0.62, -0.78], ring: 0.40 }, under: (h, c, f) => high(h, c, f, true), build(h, ctx, T) { // 上半鬆挽成橫髻、插一枝如意簪，下半長髮及腰
    const { V, onAxis, A, FW } = h, c = onAxis(0.010); behindEar(h); T.flow({ y1: 0.955, top: 1.645, flare: 0.22, wave: 0.024, notch: 0.12 }); T.hank([c.clone().add(V(-0.046, -0.006, 0.010)), c.clone().add(V(-0.034, 0.004, 0)), c.clone().add(V(0, 0.010, 0)), c.clone().add(V(0.034, 0.002, 0)), c.clone().add(V(0.050, -0.012, 0.012))], (v) => 0.0230 * Math.sin(Math.PI * Math.min(0.97, Math.max(0.10, v))) ** 0.55, { m: 5, tw: 3.4, up: A, nv: 30 });
    T.hank(Array.from({ length: 10 }, (_, i) => { const a = -0.4 + i / 9 * 4.2; return c.clone().add(V(-0.012 + Math.cos(a) * 0.020, 0, 0)).addScaledVector(FW, Math.sin(a) * 0.016).addScaledVector(A, 0.022); }), (v) => 0.0100 * ctx.kit.lerp(1, 0.35, v), { m: 3, tw: 1.5, up: A, nv: 20 }); h.hairpin({ y: 0.020, len: 0.078, tilt: 0.016, z: 0.004, side: -1 }); } },
  b_tower: { opt: { pole: [0, 0.93, -0.36], ring: 0.40 }, under: high, build(h, ctx, T) { // 高髻：三層往上收、往一側微傾，前面一把金梳與布花
    const { V, onAxis, A } = h, { kit } = ctx, S = (y, x = 0, z = 0) => onAxis(y, x + y * 0.10, z - y * 0.10); T.ball(S(0.012), A, 0.0400, { m: 8, tw: 1.0, flat: 0.62 });
    const coil = (y, R, r, a0, n = 1.02) => T.hank(Array.from({ length: 15 }, (_, i) => { const t = i / 14, a = a0 + t * n * 2 * Math.PI; return S(y + 0.010 * t, Math.cos(a) * R, Math.sin(a) * R); }), (v) => r * kit.smooth(-0.12, 0.10, v) * kit.lerp(1, 0.55, kit.smooth(0.80, 1, v)), { m: 4, tw: 3.2, up: A, nv: 36 }); coil(0.022, 0.0250, 0.0170, 2.0); coil(0.044, 0.0165, 0.0155, 4.2); coil(0.064, 0.0080, 0.0135, 0.6, 0.9); T.ball(S(0.074), A, 0.0145, { m: 5, tw: 1.4, nv: 12 });
    const G = [], q = S(0.030, 0, 0.044), W = (a, b) => q.clone().add(V(a, b, -a * a * 6)).addScaledVector(A, 0); for (const [y, w] of [[0, 0.024], [0.0050, 0.0245]]) G.push(kit.tube(kit.curve([W(-w, y - 0.003), W(-w * 0.5, y + 0.001), W(0, y + 0.002), W(w * 0.5, y + 0.001), W(w, y - 0.003)]), 0.0013, { segs: 16, radial: 6 })); for (const [x, r] of [[0, 0.0042], [0.010, 0.0032], [-0.010, 0.0032], [0.019, 0.0024], [-0.019, 0.0024]]) G.push(kit.bead(W(x, 0.0100 - x * x * 6).toArray(), r, 8)); T.cloth(kit.merge(G), 'head', { gold: true }); const f = S(0.018, 0.041, 0.018); T.flower(f, [0.72, 0.35, 0.60], 0.0200); T.flower(f.clone().add(V(0.004, -0.020, -0.008)), [0.88, 0.05, 0.40], 0.0120, { spin: 0.5 }); napeFall(h, ctx, 0); } },
  b_bob: { short: true, opt: FALL, under: drop, build(h, ctx, T) { // 齊耳短髮：一圈到顎線，尾端內彎；一側細辮帶與小花
    const { kit } = ctx, E = (n, y, d) => Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n; return [u, y + d * Math.sin(i * 2.4) + 0.010 * (2 * u - 1) ** 2 * -1, 0]; });
    cape(h, kit, { a: [0.42, 1.58], top: 1.640, tips: E(7, 1.440, 0.003), notch: 0.010, edge: 0.006, pow: 1.8, o: 0.0120, hang: 1.522, turn: 0.022, dark: 0.15 }); cape(h, kit, { a: [0.31, 1.69], top: 1.688, tips: E(11, 1.446, 0.004), notch: 0.012, edge: 0.006, pow: 1.8, o: 0.0205, hang: 1.532, turn: 0.020, puff: 0.0120, nv: 26 });
    const q = h.ringAt(0.385 * Math.PI, 1.602, 0.0310); T.flower(q.p, q.n, 0.0165); T.flower(h.ringAt(0.44 * Math.PI, 1.578, 0.0320).p, q.n, 0.0105, { spin: 0.5 }); } },
  b_long: { opt: FALL, under: drop, build(h, ctx, T, f) { // 長直：及臀的一整面，下緣幾乎齊平；髮帶在後腦打結
    const { V } = h, sheet = T.flow({ segs: 6, y1: 0.860, top: 1.672, flare: 0.06, wide: 1.05, wave: 0, notch: 0.030, tips: [0.02, 0.026, 0.02, 0.04], hook: 0.12, wisps: 0, tuck: 0.05 }); crownCover(h, ctx, f, sheet); const B = [], q = (a) => h.ringAt(a, 1.6460 - 0.0260 * (1 - Math.cos(a)) / 2, 0.0225 + 0.0135 * ctx.kit.smooth(0.55, 0.9, a > Math.PI ? 2 - a / Math.PI : a / Math.PI)).p; for (let i = 0; i <= 16; i++) B.push(q(Math.PI * (0.34 + 1.32 * i / 16))); T.cloth(ctx.kit.ribbon(B, [0, 1, 0], 0.0052, { segs: 40, nu: 2, thickness: 0.0014 })); const o = q(Math.PI).add(V(0, 0, -0.004)); T.bow(o, [0, 0.12, -1], 0.0300, { tails: 0.10, name: 'bow' }); } },

  b_buns: { opt: KID, under: (h) => { h.shell(); h.fade(); }, async build(h, ctx, T) { for (const s of [1, -1]) { const d = h.V(0.62 * s, 0.75, -0.22).normalize(); T.gather(d.toArray(), { half: s, n: 8 }); const b = h.skull(d, 0.004).p; T.ball(b.clone().addScaledVector(d, 0.022), d, 0.0320, { m: 7, tw: 1.8 }); T.wrap(b.clone().addScaledVector(d, 0.003), d, 0.0240, { n: 2 }); T.bow(b.clone().add(h.V(0.014 * s, -0.002, 0.030)), [0.40 * s, 0.10, 0.90], 0.0185, { tails: 0.055, name: s > 0 ? 'bowL' : 'bowR' }); await ctx.rest(); } napeFall(h, ctx, 1.440, 1.625); } },
  b_sprout: { opt: { pole: [0, 0.965, -0.26], ring: 0.44 }, under: high, build(h, ctx, T) { const { onAxis, A, V } = h; T.hank([onAxis(-0.004), onAxis(0.020), onAxis(0.044).add(V(0.002, 0, -0.002)), onAxis(0.062).add(V(0.008, 0, -0.006))], ctx.kit.ease([[0, 0.0150], [0.25, 0.0120], [0.62, 0.0230], [1, 0.0060]]), { m: 6, tw: 0.7, up: [0, 0, 1], nv: 18 }); T.wrap(onAxis(0.014), A, 0.0150, { n: 3 });
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, x = Math.cos(a), z = Math.sin(a), l = 0.026 + 0.012 * Math.sin(i * 2.4); h.lockF([onAxis(0.038, x * 0.010, z * 0.010), onAxis(0.056, x * 0.018, z * 0.018), onAxis(0.056 + l * 0.5, x * 0.026, z * 0.026), onAxis(0.052 + l * 0.55, x * 0.040, z * 0.040)], 0.0080, { ...SIZE[1], nv: 14, out: () => V(x, 0.4, z) }); } T.bow(onAxis(0.012, 0, 0.0170), [0, 0.20, 0.98], 0.0230, { tails: 0.046, name: 'bow' }); napeFall(h, ctx, 0); } },
  b_tuft: { opt: { pole: [0, 0.36, -0.93], shine: [0, 0.87, -0.49], swirl: 0 }, under: high, build(h, ctx, T) { const { V, onAxis, A } = h, O = onAxis(0); T.wrap(onAxis(0.006), A, 0.0140, { n: 3 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, x = Math.cos(a), y = Math.sin(a), l = 0.055 + 0.020 * Math.sin(i * 1.9); h.lockF([onAxis(0.002, x * 0.007, y * 0.007), onAxis(0.022, x * 0.012, y * 0.012), V(x * 0.022, O.y + y * 0.014 - 0.004 - l * 0.35, O.z - 0.038 - 0.006 * y), V(x * 0.028 * (1 + 0.3 * Math.sin(i)), O.y - l + y * 0.010, O.z - 0.034 - 0.010 * y)], 0.0105, { ...SIZE[1], root: 0.6, out: () => V(x, 0.3 + y, -0.8) }); }
    T.bow(onAxis(0.010, 0, 0.0150), [0, 0.92, -0.40], 0.0200, { tails: 0.045, name: 'bow' }); napeFall(h, ctx, 1.452); } },
  b_plaits: { opt: KID, under: (h) => { h.shell(); h.fade(); }, async build(h, ctx, T) { const { V } = h, sy = h.shoulder; cape(h, ctx.kit, { a: [0.86, 1.14], top: 1.672, tips: [[0.2, 1.480, 0], [0.5, 1.474, 0], [0.8, 1.480, 0]], notch: 0.006, o: 0.0058, puff: 0.004, dark: 0.18 }); for (const s of [1, -1]) { const d = V(0.74 * s, -0.22, -0.62).normalize(); T.gather(d.toArray(), { half: s, n: 8 }); const o = h.skull(d, 0.004).p, z = (x, y) => Math.max(0.02, h.bodyZ(x, y, 0.036)); await h.braid({ name: s > 0 ? 'plL' : 'plR', path: [o, o.clone().addScaledVector(d, 0.014), V(0.088 * s, sy + 0.070, -0.030), V(0.084 * s, sy + 0.030, 0.030), V(0.074 * s, sy - 0.030, z(0.074, sy - 0.030)), V(0.068 * s, sy - 0.100, z(0.068, sy - 0.100)), V(0.066 * s, sy - 0.170, z(0.066, sy - 0.170))], R: 0.0140, n: 4.6, segs: 5, loose: 0 }); T.bow(o.clone().addScaledVector(d, 0.010).add(V(0.004 * s, 0.004, 0.006)), [0.90 * s, 0.10, -0.30], 0.0190, { tails: 0.036 }); await ctx.rest(); } } },

  b_oldbun: { opt: { pole: [0, 0.70, -0.71], ring: 0.42, tip: 0.3 }, under: high, build(h, ctx, T) { // 鬆鬆一個扁髻壓在腦後上方，斜插木簪，頸後散著短髮
    const { V, onAxis, A } = h, c = onAxis(0.014).add(V(0, -0.006, 0)); T.ball(c, A, 0.0310, { m: 6, tw: 1.3, flat: 0.60 }); T.hank(Array.from({ length: 11 }, (_, i) => { const a = 0.8 + i / 10 * 4.9; return c.clone().add(V(Math.cos(a) * 0.022, 0, 0)).addScaledVector(h.FW, Math.sin(a) * 0.019).addScaledVector(A, 0.012); }), (v) => 0.0120 * ctx.kit.lerp(1, 0.4, ctx.kit.smooth(0.6, 1, v)), { m: 3, tw: 2.2, up: A, nv: 26 }); T.woodPin(onAxis(0.032, 0.060, 0.012), onAxis(0.016, -0.054, -0.010), 0.0034);
    for (const [x, y, z, l] of [[0.026, 1.690, -0.090, 0.020], [-0.030, 1.680, -0.100, 0.024], [0.006, 1.700, -0.080, 0.016]]) h.lockF([V(x * 0.6, y - 0.012, z), V(x, y + 0.004, z - 0.008), V(x * 1.6, y + 0.004, z - 0.018), V(x * 2.0, y - l, z - 0.026)], 0.0032, { ...SIZE[2], nv: 12, out: () => [x * 10, 1, 0] }); napeFall(h, ctx, 1.420); } },
  b_sparse: { opt: { pole: [0, 0.80, -0.60], ring: 0.44, tip: 0.3 }, under: (h, c, f) => high(h, c, f, true), build(h, ctx, T) { // 稀長白髮：幾股細長的髮垂到腰下，股與股之間看得到衣服；頂上只夠一個小髻
    const { onAxis, A } = h, B = h.backSheet({ y1: 0.80, segs: 7, wide: 0.98, flare: 0.30, tuck: 0.12 }), y = B.y1, d = B.L; behindEar(h); B.lk({ s0: 0, w: 0.92, y0: 1.655, y: 1.36, o: -0.008, o0: -0.008, puff: 0.001, nu: 10, nv: 9, col: 3, m: h.matIn, ao: () => 0.66, root: 1, peak: 0.6, pw: 0.6, line: false });
    for (const [s0, s1, w, e, hk, o] of [[-0.78, -0.86, 0.20, .16, -0.22, 0.003], [-0.40, -0.46, 0.22, .02, -0.10, 0.006], [-0.04, -0.02, 0.21, .10, 0.05, 0.004], [0.36, 0.40, 0.22, .00, 0.12, 0.006], [0.76, 0.82, 0.20, .20, 0.20, 0.003], [-0.60, -0.66, 0.06, .30, -0.10, 0.012], [0.16, 0.20, 0.07, .24, 0.10, 0.013], [0.58, 0.64, 0.06, .08, 0.16, 0.012], [-0.20, -0.24, 0.06, .34, -0.10, 0.013]]) B.lk({ s0, s1, w, y0: w > 0.1 ? 1.660 : 1.60, y: y + e * d, o, hook: hk, lift: 0.012, wave: 0.028 * (s0 < 0 ? -1 : 1), puff: w > 0.1 ? 0.009 : 0.005, nu: w > 0.1 ? 6 : 3, nv: 28, col: w > 0.1 ? 1 : 2, root: 0.85, peak: 0.24, pw: 1.8, o0: w > 0.1 ? -0.003 : -0.008 }); T.ball(onAxis(0.012), A, 0.0185, { m: 5, tw: 1.6 }); T.wrap(onAxis(0.002), A, 0.0155, { n: 2 }); } },
};
/** 披髮的頂蓋：由髮旋蓋到後腦的一片，尾端融進背後長髮，遮住底層與披髮的接縫 */
function crownCover(h, ctx, f, sheet) { cape(h, ctx.kit, { a: [0.46, 1.54], fan: f.back ? 0.45 : 0.85, top: 1.686, tips: [[0.05, 1.430, 0], [0.16, 1.300, 0.02], [0.29, 1.355, -0.03], [0.42, 1.225, 0.02], [0.55, 1.330, 0.03], [0.68, 1.250, -0.02], [0.82, 1.340, -0.02], [0.95, 1.420, 0]], notch: 0.085, edge: 0.05, o: 0.0205, o0: f.back ? 0.010 : 0.006, hang: 1.585, puff: 0.0085, nv: 28, pow: 1.0, sheet, uneven: 0.0030 }); }
/** 頸後沒收進去的短髮。y1＝0：只有髮際的碎尖 */
function napeFall(h, ctx, y1, up = 1.560) { const y = y1 || 1.450; cape(h, ctx.kit, { a: [0.63, 1.37], top: up, tips: [0.07, 0.22, 0.37, 0.52, 0.66, 0.80, 0.94].map((u, i) => [u, y + 0.007 * Math.sin(i * 2.3) + 0.016 * (2 * u - 1) ** 2, 0.06 * Math.sin(i * 1.7)]), notch: y1 ? 0.022 : 0.012, edge: 0.018, o: 0.0085, o0: up > 1.58 ? 0.0015 : 0.0045, hang: 1.484, turn: y1 ? 0.004 : 0.012, puff: 0.0065, nv: 16 }); }

export async function build(ctx0) { const [b, fr] = ctx0.only.split('.'); await compose(ctx0, { id: ctx0.only.replace('.', '_'), back: back[b], front: FRONT[fr], up: FRONTS[fr].hairline }); }
/** 給人物專屬髮型用的底層與小片：UNDER 底層、napeFall 頸後碎髮、cape 一整片往下疊的短髮 */
export const UNDER = { high, low, drop }; export { napeFall, cape, back as BACKS };
/** 組一款髮型。back 與 front 是同上兩張表的一列，也可以只寫代號；人物專屬的髮型由 people/ 裡的檔案直接呼叫 */
export async function compose(ctx0, { id, back: D0, front: f0, up = null }) {
  const D = D0.build ? D0 : back[D0], f = f0.L ? f0 : FRONT[f0], loose = Object.create(ctx0.rig); loose.add = (g, m, o = {}) => ctx0.rig.add(g, m, { ...o, lod: (o.lod ?? 1) * ({ metal: 1.2, silk: 1, cloth: 1 }[m.userData.kind] ?? 2.0) });
  let form = ctx0.form; if (up) { const s = form.face.spec, H = s.hairline; form = Object.create(form, { face: { value: { ...form.face, spec: { ...s, hairline: { ...H, up: H.up + up.up, temple: H.temple + up.temple, peak: up.peak } } } } }); }
  const ctx = { ...ctx0, rig: loose, form }, opt = typeof D.opt === 'function' ? D.opt(f) : D.opt, h = await makeHair(ctx, { id, ...opt }); h.id = id; h.shoulder = form.joints.L_upperArm[1] - h.DY; h.hl = up ? up.up : 0;
  await D.under(h, ctx, f); await ctx.rest(); await front(h, ctx, f, D.short); await D.build(h, ctx, tools(h, ctx), f);
}
