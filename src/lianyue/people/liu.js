// 柳青霜：青嵐劍閣的內門弟子。齊耳短髮、短披肩、窄腰帶，衣襬只到膝，靴筒紮得緊。劍鞘上一道一道刻痕：每輸林岫一次，就刻一道。
//   'liu:outfit' 衣裳、'liu:hair' 髮。色槽：a_teal 青黛、a_navy 深青、a_main 白、gold 與 hairband 橘紅。
import { modes, band, DARK } from '../parts/robe_modes.js';
import { grad, stroke } from '../parts/broider.js';
import { compose, UNDER, BACKS, cape } from '../parts/hair_set.js';
import { thin } from './xuansong.js';

const WH = '#f4f4f1', TL = '#4c9196', TLL = '#a9cfcd', NV = '#474b6e', DK = '#343850', LT = '#6a6e92', G = '#d8b77a', { PI, sin, cos, abs, max } = Math, TAU = 2 * PI;
export const build = (ctx) => (ctx.only === 'hair' ? hair(thin(ctx, 1.15)) : outfit(thin(ctx, 1.12)));
/** 嵐紋：三道往同一側掠過去的風 */
const lan = (x, cx, cy, s, d, c, w = 1) => { for (const [o, l, k] of [[0, 1, 1], [0.24, 0.78, 0.8], [-0.22, 0.66, 0.7]]) stroke(x, (t) => [cx + d * s * (t - 0.5) * l * 1.6, cy + s * (o + 0.20 * sin(t * 4.2 + o * 3) - 0.16 * t)], s * 0.034 * k * w, c, { a: 0.25, b: 0.05, m: 0.6, n: 22 }); };

async function outfit(ctx) {
  const { kit, form, canvasTex, rest } = ctx, { lerp, ease } = kit, id = 'lq', xh = form.joints.L_hand[0], xS = xh - 0.060, M = await modes(ctx, { id, xEnd: xS + 0.03, ease: 0.0066, sleeveEase: ease([[0, 0.0048], [0.35, 0.0100], [0.70, 0.0130], [1, 0.0060]]) }), { T, R, K } = M, { fy } = R, { fabric, q } = T;
  await K.upper({ low: fy(1.12), xS, base: TL, edge: WH, seam: '#2f666c', ink: '14,40,46', cloth: DARK, up: 0.026, wide: 0.040, lapel: (x, w, h) => { x.fillStyle = NV; x.fillRect(0, 0, w, h); x.fillStyle = WH; x.fillRect(0, 0, 12, h); x.fillStyle = G; x.fillRect(w - 6, 0, 2.2, h); },
    draw: (x, b, P) => { x.save(); x.scale(0.001, 0.001); for (const s of [1, -1]) { const o = P(s * (xS - 0.075), form.joints.L_shoulder[1]); lan(x, o[0] * 1000, o[1] * 1000, 66, s, WH, 1.2); } x.restore(); } });
  /* 護腕：深青布，橘紅的繩交叉纏上去 */
  M.cuff(0.118, 0.004, fabric('cuff', { ...DARK, map: canvasTex(512, 256, (x, w, h) => { x.fillStyle = NV; x.fillRect(0, 0, w, h); x.strokeStyle = G; x.lineWidth = 9; for (const e of [1, -1]) for (let i = -4; i < 9; i++) { x.beginPath(); x.moveTo(i * w / 4, e > 0 ? 0 : h); x.lineTo(i * w / 4 + w * 0.30, e > 0 ? h : 0); x.stroke(); } }) }), { e0: 0.0105, e1: 0.0070, edges: [0.0026, 0.0024] }); await rest();
  /* 下襬：青黛兩片，前後開衩，下緣一道白、一道橘；前面夾一幅白 */
  const rows = M.flare(0.52, 0.006, 0.014);
  await M.skirt('skirt_side', { a0: 0.34, a1: PI - 0.02, y: (u) => 0.545 - 0.055 * u, rows, amp: 0.008, off: 0.0265, chains: 4, segs: 4, nu: 34, bw: 0, rim: [0, 0, 0], cl: DARK, stops: [[0, TL], [0.6, TL], [1, NV]], pleat: 5, pleatA: 0.22, pleatC: '20,46,60', wm: 520, art: (x, w, h, P) => { band(x, w, h, P, 0, 9, G, null); band(x, w, h, P, 13, 26, WH, null); for (const [u, y, s, d] of [[0.26, 120, 78, 1], [0.70, 170, 110, 1], [0.48, 262, 64, 1]]) lan(x, u * w, h - P(u) - y, s, d, TLL, 1.1); } });
  await M.apron('skirt_front', { y: (u) => 0.560 - 0.060 * (1 - abs(2 * u - 1)), wa: (v) => lerp(0.34, 0.42, v), rows, off: 0.0170, wm: 190, bw: 0, rim: [0, 0, 0], stops: [[0, WH], [1, '#e2e4e4']], pleat: 3, pleatA: 0.14, art: (x, w, h, P) => { band(x, w, h, P, 0, 7, G, null); } });
  await M.slacks({ ...DARK, color: DK }, { bottom: 0.33, e0: 0.008, e1: 0.012 });
  await M.shoes({ top: 0.420, base: NV, cl: DARK, sole: DK, slim: [0.92, 0.9, 0.62, 0.74], paint: (x, w, h, Y) => { x.fillStyle = WH; x.fillRect(0, Y(0.42), w, Y(0.385) - Y(0.42)); x.strokeStyle = G; x.lineWidth = 5; for (let i = 0; i < 6; i++) for (const e of [1, -1]) { x.beginPath(); x.moveTo(0, Y(0.34 - i * 0.036) + e * 9); x.lineTo(w, Y(0.34 - i * 0.036) - e * 9); x.stroke(); } x.fillStyle = DK; x.fillRect(0, Y(0.085), w, h); } });
  /* 窄腰帶：橘紅，正中一枚平扣 */
  await M.waist({ y0: 1.112, y1: 1.162, off: 0.0120, bulge: 0.0016, kick: 0.002, edge: 0, cl: { ...DARK, tint: 'hairband' }, color: '#4c5f9a', paint: (x, w, h) => { x.strokeStyle = 'rgba(20,26,60,.35)'; x.lineWidth = 4; for (const y of [0.16, 0.84]) { x.beginPath(); x.moveTo(0, h * y); x.lineTo(w, h * y); x.stroke(); } } });
  const pale = ctx.toon({ name: 'lq_buckle', kind: 'metal', tint: false, color: '#c9d3d6' }); T.onBelt(kit.plate([[-0.017, -0.019], [0.017, -0.019], [0.017, 0.019], [-0.017, 0.019]], 0.0050, 0.0016), 0, fy(1.137), 0.0165, pale); T.onBelt(kit.plate([[-0.004, -0.013], [0.004, -0.013], [0.004, 0.013], [-0.004, 0.013]], 0.0030, 0.0008), 0, fy(1.137), 0.0215, T.gold); await rest();
  /* 短披肩：只蓋到肩頭，前面斜開；邊上一道橘 */
  const r = (t) => q * (0.122 + 0.094 * abs(sin(t)) ** 1.6 + 0.046 * max(0, -cos(t))); r.max = 0.24;
  M.collarPiece(r, fabric('mantle', { map: canvasTex(1024, 256, (x, w, h) => { grad(x, 0, 0, w, h, [[0, '#e6e8e8'], [0.3, WH], [1, WH]]); x.fillStyle = TL; x.fillRect(0, h * 0.86, w, h * 0.055); x.save(); x.scale(1, 0.6); for (let i = 0; i < 5; i++) lan(x, (i + 0.6) * w / 5, h * 1.10, 70, 1, TLL, 1); x.restore(); }) }), { off: 0.0165, up: 0.014, open: (y) => 0.004 + 0.20 * max(0, T.yN - 0.012 - y), trim: [0.0028, 0.0020] }); await rest(); void TAU; void LT;
}

/* 髮：齊耳一刀剪平，後頸推短；右邊一綹短的翹出來，左邊塞在耳後 */
const BOB = { ...BACKS.b_bob, build(h, ctx) { const { kit } = ctx, E = (n, y, d, a) => Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n; return [u, y + d * sin(i * 2.4) + a * (2 * u - 1) ** 2, 0.03 * sin(i * 1.9)]; });
  cape(h, kit, { a: [0.52, 1.48], top: 1.600, tips: E(7, 1.446, 0.004, 0.018), notch: 0.012, edge: 0.012, pow: 1.4, o: 0.0085, hang: 1.500, turn: 0.004, dark: 0.18 });
  cape(h, kit, { a: [0.455, 1.63], top: 1.688, tips: E(12, 1.482, 0.0035, -0.012), notch: 0.012, edge: 0.007, pow: 1.7, o: 0.0165, hang: 1.545, turn: 0.012, puff: 0.0115, nv: 26 }); void UNDER; } };
const S9 = (w, z, ...P) => [9, w, z, ...P], FRONT = { back: false, temple: 1, L: [
  S9(0.0200, 0, [0.026, 1.640, 0.006], [0.010, 1.662, 0.022], [-0.022, 1.648, 0.032], [-0.0520, 1.606, 0.0310], [-0.0740, 1.566, 0.0270], [-0.0890, 1.530, 0.0200]),
  S9(0.0165, 1, [0.027, 1.638, 0.005], [0.016, 1.658, 0.024], [-0.006, 1.640, 0.036], [-0.0290, 1.598, 0.0350], [-0.0480, 1.566, 0.0300], [-0.0620, 1.549, 0.0240]),
  S9(0.0110, 1, [0.028, 1.636, 0.005], [0.020, 1.654, 0.024], [0.004, 1.632, 0.037], [-0.0110, 1.594, 0.0360], [-0.0240, 1.569, 0.0300]),
  S9(0.0048, 2, [0.029, 1.636, 0.005], [0.026, 1.652, 0.025], [0.014, 1.626, 0.038], [0.0060, 1.594, 0.0350], [-0.0020, 1.576, 0.0290]),
  S9(0.0205, 0, [0.032, 1.640, 0.005], [0.050, 1.658, 0.018], [0.0720, 1.626, 0.028], [0.0880, 1.586, 0.0240], [0.0955, 1.548, 0.006, 1], [0.0930, 1.520, -0.018, 1]),
  S9(0.0175, 0, [-0.0760, 1.630, 0.012], [-0.0930, 1.592, 0.024, 1], [-0.0990, 1.550, 0.026, 1], [-0.0980, 1.512, 0.030, 1], [-0.0930, 1.482, 0.036, 1]),
  S9(0.0080, 2, [-0.0800, 1.612, 0.018], [-0.0950, 1.570, 0.034, 1], [-0.0970, 1.530, 0.040, 1], [-0.1010, 1.500, 0.046, 1]),
  S9(0.0070, 2, [-0.0840, 1.600, -0.020], [-0.1040, 1.560, -0.020, 1], [-0.1120, 1.520, -0.020, 1], [-0.1240, 1.496, -0.016, 1])] };
const hair = (ctx) => compose(ctx, { id: 'lq_hair', back: BOB, front: FRONT });
