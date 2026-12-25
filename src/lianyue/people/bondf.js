// 青梅竹馬（女）：藍灰短褂、月白百褶短裙、過膝長靴，跑起來誰也追不上。衣上結的是青梅（gold 色槽在她身上是梅子青，金具另用銀）。
//   'bondf:outfit' 衣裳與腰間的小木劍、'bondf:hair' 髮與藍頭帶。色槽：a_main 月白、a_teal 藍灰、a_navy 深藍灰、gold 梅青、hairband 頭帶藍。
import { modes, band, DARK } from '../parts/robe_modes.js';
import { grad, stroke } from '../parts/broider.js';
import { compose, UNDER, napeFall } from '../parts/hair_set.js';
import { woodSword, headband } from './qingmei.js';

const WH = '#f4f4f1', TL = '#4c9196', TLL = '#9cc6c6', NV = '#474b6e', G = '#d8b77a';
export const build = (ctx) => (ctx.only === 'hair' ? hair(ctx) : outfit(ctx));

/** 一枝青梅：(cx, cy) 枝根、s 大小、d 往左或右長。葉、梅子各幾枚，梅子有一道淺溝 */
const sprig = (x, cx, cy, s, d, c = NV) => {
  const at = (u, v) => [cx + d * u * s, cy - v * s], ln = (a, b, m, w) => stroke(x, (t) => at(a[0] + (b[0] - a[0]) * t + m * Math.sin(Math.PI * t) * 0.4, a[1] + (b[1] - a[1]) * t + m * Math.sin(Math.PI * t)), w * s, c, { a: 0.4, b: 0.7, n: 24 }); ln([-0.5, -0.05], [0.5, 0.42], 0.10, 0.030); ln([-0.12, 0.16], [0.02, 0.62], -0.05, 0.016); ln([0.10, 0.28], [0.44, 0.10], 0.05, 0.014);
  for (const [u, v, a, l] of [[-0.30, 0.10, 2.3, 0.24], [0.00, 0.60, 1.2, 0.25], [0.02, 0.60, 2.4, 0.20], [0.46, 0.44, 0.5, 0.26], [0.40, 0.42, 1.5, 0.21], [0.44, 0.11, -0.3, 0.20]]) { const p = at(u, v), q = [Math.cos(a) * d, -Math.sin(a)], n = [-q[1], q[0]], w = l * 0.27; x.fillStyle = G; x.beginPath(); x.moveTo(...p); for (const k of [1, -1]) { const P = [0.35, 0.75, 1].map((t) => [p[0] + (q[0] * l * t + n[0] * w * k * (t < 1 ? 1 - Math.abs(t - 0.45) : 0)) * s, p[1] + (q[1] * l * t + n[1] * w * k * (t < 1 ? 1 - Math.abs(t - 0.45) : 0)) * s]); k > 0 ? x.bezierCurveTo(...P[0], ...P[1], ...P[2]) : x.bezierCurveTo(...P[1], ...P[0], ...p); } x.fill(); x.strokeStyle = WH; x.lineWidth = s * 0.010; x.beginPath(); x.moveTo(p[0] + q[0] * l * s * 0.12, p[1] + q[1] * l * s * 0.12); x.lineTo(p[0] + q[0] * l * s * 0.82, p[1] + q[1] * l * s * 0.82); x.stroke(); }
  for (const [u, v, r] of [[-0.14, 0.02, 0.098], [0.17, 0.15, 0.108], [0.30, 0.52, 0.088]]) { const p = at(u, v), R = r * s; x.strokeStyle = c; x.lineWidth = s * 0.012; x.beginPath(); x.moveTo(p[0], p[1] - R); x.lineTo(p[0] + 0.02 * s, p[1] - R * 1.7); x.stroke(); x.fillStyle = G; x.beginPath(); x.arc(...p, R, 0, 7); x.fill(); x.lineWidth = s * 0.013; x.stroke(); x.strokeStyle = WH; x.lineWidth = s * 0.016; x.beginPath(); x.arc(p[0] + R * 0.9, p[1], R * 0.95, 2.5, 3.8); x.stroke(); }
};
const cotton = (x, w, h, c, a = 0.30, n = 5) => { let s = 9; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); x.save(); x.strokeStyle = c; x.lineWidth = 0.8; for (let i = 0; i < w; i += n) { x.globalAlpha = a * r(); x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let i = 0; i < h; i += n) { x.globalAlpha = a * r(); x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } x.restore(); };

async function outfit(ctx) {
  const { kit, form, canvasTex, rest, rig } = ctx, { lerp, smooth, ease } = kit, id = 'bondf', { PI, sin, max } = Math, J = form.joints, xh = J.L_hand[0], xS = xh - 0.080;
  const silver = ctx.toon({ name: `${id}_silver`, kind: 'metal', tint: 'silver', color: '#cfd6e2' }), M = await modes(ctx, { id, sleeveEase: ease([[0, 0.0050], [0.30, 0.0100], [0.62, 0.0165], [0.80, 0.0150], [1, 0.0060]]), xEnd: xS + 0.03, metal: silver, ease: 0.0070 }), { T, R, K } = M, { fy } = R, { fabric } = T, dark = { ...DARK, spec: '#0a0a10' };
  const blue = T.dawnMat('cord', { spec: '#0a0a10' }), under = fabric('under', { color: TL });

  /* 短褂：藍灰棉布，月白交領鑲深藍；左胸一小枝青梅 */
  await K.upper({ low: fy(1.13), xS, base: TL, ink: '40,62,96', seam: '#3f7f86', edge: WH, wide: 0.046, up: 0.034, lapel: (x, w, h) => { x.fillStyle = WH; x.fillRect(0, 0, w, h); x.fillStyle = NV; x.fillRect(0, 0, 8, h); x.fillRect(w - 13, 0, 13, h); x.fillStyle = TLL; x.fillRect(11, 0, 1.6, h); x.fillRect(w - 17.5, 0, 1.6, h); },
    draw: (x, b, P) => { const a = P(-1, 2); x.save(); x.scale(0.001, 0.001); x.translate(a[0] * 1000, 0); cotton(x, 2000, 700, '#8fc0c0', 0.42, 5); x.restore(); if (!b) { const o = P(0.058, fy(1.262)); x.save(); x.scale(0.001, 0.001); sprig(x, o[0] * 1000, o[1] * 1000, 62, 1); x.restore(); } } });
  T.wear(K.B, under, { g: (p) => { const d = Math.hypot(p[0], p[2] - T.zN, p[1] - T.yN); return Math.min(d - T.nx - 0.008, 0.110 - d, T.yN + 0.016 - p[1], Math.max(T.zN + 0.030 - p[2], Math.abs(p[0]) - 0.042 - 1.3 * max(0, p[1] - 1.44))); }, off: -0.0045 }, { outline: false }); await rest();

  /* 小臂：白裡袖露一截，深藍皮護腕、藍繩交叉綁緊 */
  const guard = fabric('guard', { ...dark, map: canvasTex(512, 512, (x, w, h) => { x.fillStyle = NV; x.fillRect(0, 0, w, h); x.strokeStyle = TLL; x.lineWidth = 6; for (const v of [0.10, 0.90]) { x.beginPath(); x.moveTo(0, v * h); x.lineTo(w, v * h); x.stroke(); } x.strokeStyle = WH; x.lineWidth = 11; for (let i = 0; i < 4; i++) for (const s of [1, -1]) { x.beginPath(); x.moveTo(w * 0.27 - s * 48, h * (0.18 + i * 0.16)); x.lineTo(w * 0.27 + s * 48, h * (0.18 + (i + 1) * 0.16)); x.stroke(); } }) });
  T.sleeve(xh - 0.090, xh - 0.004, (v) => lerp(0.0125, 0.0068, v), guard, { nv: 7, nu: 24 }); for (const [x, e] of [[xh - 0.090, 0.0128], [xh - 0.004, 0.0070]]) T.hoop(x, e, blue, { r: [0.0024, 0.0020] }); await rest();

  /* 裙：及膝百褶，月白，裙腳兩道藍；外面短褂的下擺四片，鑲深藍 */
  const rows = M.flare(1.12, 0.004, 0.006);
  const F = await M.skirt('skirt_side', { a0: -0.12, a1: PI + 0.03, y: (u) => 0.560 - 0.030 * u, rows, amp: 0.008, folds: [[9, 0.6, 0.4], [16, 0.4, 1.7]], off: 0.0215, chains: 5, segs: 4, nu: 40, bw: 0, rim: [0, 0, 0], stops: [[0, WH], [0.62, WH], [1, '#d9e6ea']], pleat: 15, pleatA: 0.26, wm: 640, tw: 1024, th: 768, lining: fabric('in', { color: TLL, side: ctx.GX.FrontSide }), knee: (u) => 0.6 * smooth(0.02, 0.16, u) * max(0, 1 - u * 1.9), kneeTo: [0.98, 0.80],
    art: (x, w, h, P) => { band(x, w, h, P, 12, 40, TL); band(x, w, h, P, 46, 50, NV); for (const [u, s, d] of [[0.20, 118, 1], [0.47, 96, -1], [0.76, 118, 1]]) sprig(x, w * u, h - P(u) - 78, s, d); } });
  /* 短褂的下擺：四片貼著百褶裙走（右片的 u 是反的）（同一副骨鏈），越往下離得越開；深弓步也不會互相穿過 */
  const mir = (S, u) => (S === 'R' ? 1 - u : u), flap = (n) => fabric(n ? 'flapF' : 'flapB', { map: R.panelArt(512, 512, 260, 320, (x, w, h) => { x.fillStyle = TL; x.fillRect(0, 0, w, h); cotton(x, w, h, '#8fc0c0', 0.42, 5); x.fillStyle = NV; x.fillRect(0, h - 15, w, 15); x.fillRect(0, 0, 9, h); x.fillRect(w - 9, 0, 9, h); x.fillStyle = WH; x.fillRect(9, h - 20, w - 18, 2.6); if (n) sprig(x, w * 0.46, h - 74, 96, 1); }) });
  for (const [n, a, b] of [[1, 0.36, 1.61], [0, 1.67, PI - 0.05]]) { const m = flap(n); for (const S of ['L', 'R']) { const uv = (q, t) => [mir(S, (lerp(a, b, q) + 0.12) / (PI + 0.15)), t * (0.600 - 0.085 * (2 * q - 1) ** 2 - 0.02 * n * q)], g = kit.grid((q, t) => F[S].at(...uv(q, t), lerp(0.0050, 0.0150, t)), 14, 12, { flip: S === 'R' }); rig.add(g, m, { name: `${id}_flap${n}${S}`, skin: (p, _, q) => F[S].skinUV(...uv(q[0], q[1]), p), lod: 0.6 }); } } await rest();
  await M.slacks({ ...dark, color: NV }, { bottom: 0.34, e0: 0.009, e1: 0.017, tie: 0.440 });
  await M.shoes({ top: 0.450, base: WH, sole: NV, gold: silver, slim: [0.90, 1.0, 0.62, 0.74], paint: (x, w, h, Y) => { cotton(x, w, h, '#c4ccd8', 0.35, 5); x.fillStyle = TL; x.beginPath(); x.moveTo(0, Y(0.070)); x.quadraticCurveTo(w * 0.32, Y(0.066), w / 2, Y(0.118)); x.quadraticCurveTo(w * 0.68, Y(0.066), w, Y(0.070)); x.lineTo(w, h); x.lineTo(0, h); x.fill(); x.fillStyle = TL; x.fillRect(0, Y(0.46), w, Y(0.415) - Y(0.46)); x.fillStyle = NV; x.fillRect(0, Y(0.415), w, 3); x.strokeStyle = TL; x.lineWidth = 3.4; for (let i = 0; i < 7; i++) for (const s of [1, -1]) { x.beginPath(); x.moveTo(w / 2 - 17 * s, Y(0.135 + i * 0.037)); x.lineTo(w / 2 + 17 * s, Y(0.135 + (i + 1) * 0.037)); x.stroke(); } } });

  /* 腰：深藍寬腰帶，和頭帶同一匹布的藍繩繞兩圈，右前打結；結下吊兩顆青梅 */
  await M.waist({ y0: 1.078, y1: 1.166, off: 0.0112, bulge: 0.0022, kick: 0.008, edge: 0.0022, color: NV, paint: (x, w, h) => { grad(x, 0, 0, w, h, [[0, '#565b80'], [0.5, NV], [1, '#3d4162']]); cotton(x, w, h, '#8f95c0', 0.4, 7); x.fillStyle = TLL; for (const v of [0.15, 0.82]) x.fillRect(0, v * h, w, 5); } });
  for (const [y, o] of [[1.128, 0.0196], [1.118, 0.0198]]) T.beltCord(fy(y), o, [0.0032, 0.0028], blue);
  await M.tie({ a: -0.40, y: 1.122, g: 0.0225, s: 0.040, mat: blue, trim: null, center: false, rows, tails: [] });
  for (const [u1, v1, o] of [[0.185, 0.40, 0.0050], [0.150, 0.33, 0.0080]]) { const uv = (q, t) => [mir('R', lerp(0.164, u1, t) + (q - 0.5) * 0.030), 0.030 + v1 * t], g = kit.grid((q, t) => F.R.at(...uv(q, t), lerp(0.0050, 0.0150, uv(q, t)[1] / 0.6) + o + 0.0020 * sin(PI * q)), 4, 14, { flip: true }); rig.add(g, blue, { name: `${id}_tail`, skin: (p, _, q) => F.R.skinUV(...uv(q[0], q[1]), p), lod: 0.6 }); } // 帶尾貼著下擺走
  { const a = -0.30, SF = R.coat(rows, { amp: 0 }), y0 = fy(1.108), P = (y) => SF(a, y, 0.050), y1 = y0 - 0.115, ch = rig.chain(`${id}_acc_plum`, 'hips', [y0, y0 - 0.05, y1, y1 - 0.03].map(P), { like: 'acc_jade', stiffness: 0.07, damping: 0.12, radius: 0.014, gravity: 1.1, wind: 0.25 }), sk = (p) => ctx.chainW(ch, (y0 - p[1]) / 0.145), jade = fabric('plum', { color: G, spec: '#4a5a3a', shade: '#a9c4a8', shade2: '#86a888', line: '#3b4a30' }), B = [], C = [];
    for (const [dx, dy, r] of [[0.011, -0.074, 0.0125], [-0.010, -0.098, 0.0135]]) { const c = P(y0 + dy); B.push(kit.bead([c[0] + dx, c[1], c[2] + 0.004], r, 14)); C.push(kit.tube(kit.curve([P(y0 + 0.006), [c[0] + dx * 0.4, c[1] + 0.040, c[2]], [c[0] + dx, c[1] + r * 0.8, c[2] + 0.004]]), 0.0015, { segs: 6, radial: 5 })); } const l = P(y0 - 0.062); for (const s of [1, -1]) B.push(kit.shell((u, v) => { const w = 0.0085 * Math.sin(PI * Math.min(1, 0.06 + 0.94 * v)) ** 0.8, q = 2 * u - 1; return [l[0] + s * (0.003 + 0.026 * v - 0.004 * q * q), l[1] + 0.012 * sin(v * 2.6) + q * w, l[2] + 0.006 + 0.006 * v - 0.003 * q * q]; }, 4, 7, { thickness: 0.0010 }));
    rig.add(kit.merge(B), jade, { name: `${id}_plum`, skin: sk, outlineScale: 0.7, lod: 0.15 }); rig.add(kit.merge(C), blue, { name: `${id}_plumcord`, skin: sk, outlineScale: 0.5 }); }
  woodSword(ctx, T, { id });
}

/* 髮：深棕高馬尾，蓬、短、尾巴往外翹；瀏海壓著藍頭帶，頂上一撮不聽話 */
const FRONT = { temple: 1, L: [
  // 分線在左額：右邊一大片斜斜掠過，髮梢落在眉上；左邊短、往外撥。寬的在下、細的壓在縫上
  [9, 0.0185, 0, [0.018, 1.624, 0.004], [0.000, 1.655, 0.017], [-0.032, 1.644, 0.024], [-0.0590, 1.606, 0.0250], [-0.0760, 1.566, 0.0220], [-0.0830, 1.536, 0.0160]],
  [9, 0.0170, 0, [0.018, 1.621, 0.004], [0.004, 1.649, 0.018], [-0.022, 1.632, 0.025], [-0.0450, 1.594, 0.0255], [-0.0620, 1.561, 0.0210], [-0.0720, 1.543, 0.0170]],
  [9, 0.0135, 1, [0.018, 1.619, 0.004], [0.008, 1.643, 0.019], [-0.010, 1.622, 0.0265], [-0.0280, 1.588, 0.0260], [-0.0430, 1.561, 0.0210], [-0.0540, 1.547, 0.0170]],
  [9, 0.0100, 1, [0.018, 1.617, 0.004], [0.012, 1.638, 0.019], [0.001, 1.614, 0.0265], [-0.0120, 1.584, 0.0255], [-0.0250, 1.563, 0.0205], [-0.0350, 1.553, 0.0165]],
  [9, 0.0040, 2, [0.019, 1.616, 0.004], [0.015, 1.634, 0.019], [0.008, 1.608, 0.0260], [-0.0010, 1.579, 0.0240], [-0.0120, 1.561, 0.0185]],
  [9, 0.0044, 2, [0.018, 1.620, 0.004], [0.005, 1.645, 0.021], [-0.017, 1.622, 0.0290], [-0.0370, 1.585, 0.0280], [-0.0500, 1.556, 0.0215], [-0.0570, 1.537, 0.0170]],
  [9, 0.0175, 0, [0.022, 1.624, 0.004], [0.040, 1.652, 0.016], [0.0630, 1.630, 0.022], [0.0800, 1.592, 0.0225], [0.0890, 1.556, 0.0170], [0.0930, 1.532, 0.0100]],
  [9, 0.0130, 1, [0.021, 1.620, 0.004], [0.034, 1.643, 0.018], [0.0520, 1.617, 0.0250], [0.0670, 1.581, 0.0245], [0.0780, 1.553, 0.0185], [0.0850, 1.538, 0.0130]],
  [9, 0.0080, 1, [0.020, 1.618, 0.004], [0.029, 1.637, 0.019], [0.0410, 1.609, 0.0260], [0.0520, 1.578, 0.0250], [0.0620, 1.558, 0.0195], [0.0700, 1.549, 0.0150]],
  [9, 0.0036, 2, [0.020, 1.617, 0.004], [0.025, 1.633, 0.019], [0.0330, 1.606, 0.0250], [0.0390, 1.580, 0.0230], [0.0460, 1.563, 0.0180]],
  [0, 0.0120, 1, [0.0790, 1.628, 0.010], [0.0890, 1.588, 0.016, 1], [0.0920, 1.546, 0.014, 1], [0.0895, 1.504, 0.018, 1], [0.0880, 1.470, 0.028, 1], [0.0920, 1.444, 0.034, 1]],
  [0, 0.0060, 1, [0.0820, 1.612, 0.012], [0.0900, 1.570, 0.026, 1], [0.0905, 1.528, 0.026, 1], [0.0870, 1.492, 0.032, 1], [0.0850, 1.470, 0.040, 1]],
  [0, 0.0030, 2, [0.0820, 1.600, 0.016], [0.0895, 1.560, 0.034, 1], [0.0885, 1.520, 0.036, 1], [0.0850, 1.498, 0.043, 1]]] };
const TAIL = { opt: {}, under: UNDER.high, async build(h, ctx, T) {
  const { V, onAxis, A } = h; await h.ponytail({ path: [onAxis(-0.004), onAxis(0.034), V(0.002, 1.744, -0.128), V(0.006, 1.728, -0.174), V(0.011, 1.660, -0.214), V(0.014, 1.570, -0.226), V(0.011, 1.470, -0.216), V(0.004, 1.370, -0.216), V(-0.006, 1.285, -0.236), V(-0.016, 1.225, -0.268)], rx: [[0, 0.014], [0.09, 0.018], [0.22, 0.042], [0.45, 0.055], [0.74, 0.046], [0.92, 0.024], [1, 0.006]], rz: [[0, 0.014], [0.09, 0.017], [0.22, 0.036], [0.45, 0.042], [0.74, 0.034], [0.92, 0.018], [1, 0.005]], segs: 6, stiff: 0.15, bulk: 1.1 });
  T.wrap(onAxis(0.004), A, 0.0235, { n: 4, step: 0.0050, w: 0.0050 }); headband(h, ctx, T);
  for (const [x, l, s] of [[0.004, 0.032, 1], [-0.010, 0.024, -1], [0.016, 0.018, 1]]) h.lockF([V(x, 1.706, -0.030), V(x + 0.004 * s, 1.722, -0.036), V(x + 0.014 * s, 1.722 + l * 0.7, -0.050), V(x + 0.030 * s, 1.722 + l * 0.62, -0.066)], 0.0060, { nu: 3, nv: 14, puff: 0.0034, col: 2, out: () => [0, 0.6, 1] }); // 頂上那撮
  napeFall(h, ctx, 0); } };
const hair = (ctx) => compose(ctx, { id: 'bondf_hair', back: TAIL, front: FRONT });
