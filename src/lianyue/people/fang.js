// 方遠：靛藍粗布短打、鐵灰絎縫的護肩背墊（給「石頭」壓著的那一塊）、鏽橙寬腰帶。補丁是自己縫的，針腳歪。
//   'fang:outfit' 衣裳、'fang:hair' 髮。色槽：a_navy 靛藍、a_teal 鐵灰、a_main 本色麻布、hairband 鏽橙、gold 舊鐵。
import { modes, DARK } from '../parts/robe_modes.js';
import { grad } from '../parts/broider.js';
import { compose, UNDER, napeFall } from '../parts/hair_set.js';

const WH = '#f4f4f1', TL = '#4c9196', NV = '#474b6e', RU = '#4c5f9a', DK = '#383c5a';
export const build = (ctx) => (ctx.only === 'hair' ? hair(ctx) : outfit(ctx));

/** 粗布：經緯兩向的粗紗與結子 */
export const coarse = (x, w, h, c, c2, k = 1) => { x.save(); let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); x.lineWidth = 0.55 * k; for (let i = 0; i < w; i += 2.2 * k) { x.strokeStyle = c; x.globalAlpha = 0.10 + 0.22 * r(); x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let j = 0; j < h; j += 2.2 * k) { x.strokeStyle = c2; x.globalAlpha = 0.08 + 0.18 * r(); x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); } x.globalAlpha = 0.45; x.strokeStyle = c2; for (let i = 0; i < w * h / 900; i++) { const a = r() * w, b = r() * h; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 5 * k * r() + 2, b); x.stroke(); } x.restore(); };
/** 一塊補丁：歪的方布，四周大針腳；cross 交叉縫 */
export const patch = (x, cx, cy, w, h, a, bg, th, k = 1) => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = bg; x.fillRect(-w / 2, -h / 2, w, h); x.strokeStyle = 'rgba(20,22,40,.45)'; x.lineWidth = 1.1 * k; x.strokeRect(-w / 2, -h / 2, w, h); x.strokeStyle = th; x.lineWidth = 1.7 * k; x.lineCap = 'round'; const n = Math.round(w / 9 / k), m = Math.round(h / 9 / k), j = (i) => 1.4 * k * Math.sin(i * 5.3); for (let i = 0; i <= n; i++) for (const s of [1, -1]) { const X = (i / n - 0.5) * w * 0.94 + j(i); x.beginPath(); x.moveTo(X, s * (h / 2 - 4 * k)); x.lineTo(X + 2 * k, s * (h / 2 + 4 * k + j(i))); x.stroke(); } for (let i = 1; i < m; i++) for (const s of [1, -1]) { const Y = (i / m - 0.5) * h + j(i + 3); x.beginPath(); x.moveTo(s * (w / 2 - 4 * k), Y); x.lineTo(s * (w / 2 + 4 * k), Y + 2 * k); x.stroke(); } x.restore(); };
const STITCH = '#c9784a';

async function outfit(ctx) {
  const { kit, form, PAL, canvasTex, rest, rig } = ctx, { lerp, smooth, clamp } = kit, id = 'fang', { PI, sin, cos, abs, max, min } = Math, J = form.joints, xh = J.L_hand[0], xS = xh - 0.112, eS = kit.ease([[0, 0.010], [0.45, 0.016], [0.75, 0.0165], [1, 0.0150]]);
  const iron = ctx.toon({ name: `${id}_iron`, kind: 'metal', color: PAL.gold });
  const M = await modes(ctx, { id, sleeveEase: eS, xEnd: xS + 0.03, metal: iron, wrinkle: undefined, ease: 0.0080 }), { T, R, K } = M, { fy } = R, { q, S, yW, yN, W, fabric } = T;
  const rep = { repeat: true }, cl = { ...DARK, spec: '#06060a' };
  const wool = (name, c, a, b, o = {}) => fabric(name, { ...cl, map: canvasTex(256, 256, (x, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); coarse(x, w, h, a, b, 1.2); }, rep), ...o });
  const linen = fabric('linen', { rim: 0.12, line: '#6a6470', shade: '#cfcbd2', shade2: '#b3aeb9', map: canvasTex(256, 256, (x, w, h) => { x.fillStyle = WH; x.fillRect(0, 0, w, h); coarse(x, w, h, '#b9b6b4', '#cbc8c4', 1.1); }, rep) });
  const grey = wool('grey', TL, '#8fc0c0', '#2f666c'), rust = T.dawnMat('rsash', { spec: '#08080a', map: canvasTex(256, 256, (x, w, h) => { x.fillStyle = RU; x.fillRect(0, 0, w, h); coarse(x, w, h, '#8090c0', '#36446f', 1.4); }, rep) }), cord = T.dawnMat('cord', { spec: '#050505' });

  /* 上衣：右衽粗布短打，袖子捲到小臂 */
  await K.upper({ low: fy(1.10), xS, base: NV, ink: '14,16,34', seam: '#2c3048', cloth: cl, edge: WH, wide: 0.058, lapel: (x, w, h) => { x.fillStyle = NV; x.fillRect(0, 0, w, h); coarse(x, w, h, '#6a6f98', '#2e3250', 0.8); x.strokeStyle = 'rgba(18,20,40,.55)'; x.lineWidth = 0.9; for (const u of [0.16, 0.84]) { x.setLineDash([4, 2.6]); x.beginPath(); x.moveTo(u * w, 0); x.lineTo(u * w, h); x.stroke(); } x.setLineDash([]); },
    draw: (x, b, P) => { const k = abs(P(0.1, yW)[0] - P(0, yW)[0]) * 10, m = k / 1000, o = P(-xS - 0.02, yN + 0.06); x.save(); x.translate(...o); x.scale(m, m); coarse(x, 2000 * (xS + 0.03), 560, '#6a6f98', '#2e3250', 1.5); x.restore(); x.save(); x.scale(m, m); const at = (a, y) => P(a, y).map((v) => v / m); if (!b) { const p = at(-0.062 * q, yN - 0.325 * q); patch(x, ...p, 44, 38, 0.14, TL, STITCH); } { const p = at((b ? 1 : 1) * (J.L_forearm[0] - 0.05), S[1] - 0.006); patch(x, ...p, 60, 58, -0.12, TL, STITCH); } x.restore(); } });
  // 捲起的袖口：兩折鬆鬆的布卷，露出一點本色的裡
  for (const [d, e, r, m] of [[0.0, 0.0150, 0.0085, wool('roll', NV, '#6a6f98', '#2e3250')], [0.012, 0.0125, 0.0068, linen]]) T.sleeve(xS - 0.018 + d, xS + 0.012 + d, (v, a) => e - 0.004 + r * sin(PI * clamp(0.12 + v * 0.80)) + 0.0010 * sin(a * 3 + d * 300), m, { nv: 6, nu: 22 });
  // 纏腕：麻布條繞幾圈，尾端打結
  const band = fabric('wrap', { rim: 0.1, line: '#6a6470', shade: '#cfcbd2', shade2: '#b3aeb9', map: canvasTex(256, 256, (x, w, h) => { x.fillStyle = WH; x.fillRect(0, 0, w, h); coarse(x, w, h, '#b9b6b4', '#cbc8c4', 1.1); for (let i = -1; i < 6; i++) { x.strokeStyle = 'rgba(96,88,98,.55)'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, (i + 0.1) * h / 5); x.lineTo(w, (i + 1.1) * h / 5); x.stroke(); } }) });
  T.sleeve(xh - 0.070, xh + 0.002, (v) => 0.0040 + 0.0011 * sin(v * PI * 5) + 0.0010 * (1 - v), band, { nv: 12, nu: 20 }); for (const x of [xh - 0.012]) T.hoop(x, 0.0058, cord, { r: [0.0019, 0.0016] }); await rest();

  /* 護肩背墊：鐵灰厚布絎成菱格，由右肩蓋到整片後背，左肩只留一條；皮邊 */
  const quilt = fabric('quilt', { ...cl, map: canvasTex(1024, 1024, (x, w, h) => { x.fillStyle = TL; x.fillRect(0, 0, w, h); coarse(x, w, h, '#8fc0c0', '#2f666c', 2.2); const g = 86; for (const d of [1, -1]) for (let i = -14; i < 28; i++) { const X = i * g; x.strokeStyle = NV; x.lineWidth = 5; x.beginPath(); x.moveTo(X, 0); x.lineTo(X + d * h, h); x.stroke(); x.strokeStyle = '#dcdcd8'; x.lineWidth = 2.2; x.setLineDash([9, 15]); x.beginPath(); x.moveTo(X, 0); x.lineTo(X + d * h, h); x.stroke(); x.setLineDash([]); } }) });
  const zS = S[2], cutPad = (p) => { const [x, y, z] = p, r = Math.hypot(x, z - T.zN, (y - yN) * 0.9) - T.nx - 0.030, armR = S[0] + 0.060 * q + x, front = z > zS - 0.004; // x<0 是角色右側
    const lowF = y - (fy(1.285) + 0.10 * smooth(-0.14, 0.02, x)), inner = -0.030 - x + 0.25 * max(0, yN - y); const lowB = y - fy(1.165) - 0.02 * (x / 0.12) ** 2; return min(r, yN + 0.022 - y, armR, S[0] - 0.020 - x, front ? (x > 0 ? y - fy(1.40) : min(lowF, max(inner, y - fy(1.40)))) : lowB); };
  const L = T.wear(K.B, quilt, { g: cutPad, off: 0.0130, uv: (p) => [0.5 + p[0] * 1.9, 0.5 + (p[1] - fy(1.3)) * 1.9] }); T.trim(L, cord, { r: [0.0030, 0.0022] }); await rest();

  /* 下裳：及膝的兩片粗布，前後開衩；膝上一塊補丁 */
  const rows = M.flare(0.36, 0.004, 0.010), stops = [[0, NV], [0.7, NV], [1, DK]], art = (x, w, h, P) => { coarse(x, w, h, '#6a6f98', '#2e3250', 1.5); x.strokeStyle = 'rgba(18,20,40,.55)'; x.lineWidth = 1.4; x.setLineDash([7, 5]); x.beginPath(); for (let i = 0; i <= 20; i++) x.lineTo(i / 20 * w, h - P(i / 20) - 44); x.stroke(); x.setLineDash([]); for (const [o, t, c] of [[0, 16, TL], [16, 3, WH]]) { x.strokeStyle = c; x.lineWidth = t; x.beginPath(); for (let i = 0; i <= 30; i++) x.lineTo(i / 30 * w, h - P(i / 30) - o - t / 2); x.stroke(); } for (const u of [0, w - 9]) { x.fillStyle = TL; x.fillRect(u, 0, 9, h); } };
  const under = fabric('lin', { ...cl, color: DK, side: ctx.GX.FrontSide });
  const O = await M.skirt('skirt_outer', { a0: 1.30, a1: PI - 0.03, y: (u) => 0.640 + 0.030 * (1 - u) ** 2, rows, off: 0.0250, chains: 4, segs: 4, nu: 26, bw: 0, rim: [0, 0, 0], cl, stops, pleat: 5, pleatA: 0.24, pleatC: '20,22,50', lining: under, wm: 380, art });
  const F = await M.skirt('skirt_front', { a0: 0.05, a1: 1.40, y: (u) => 0.735 - 0.080 * u ** 1.4, rows, off: 0.0320, chains: 4, segs: 4, nu: 22, bw: 0, rim: [0, 0, 0], cl, stops, pleat: 4, pleatA: 0.22, pleatC: '20,22,50', lining: under, wm: 360, like: 'skirt_front0', each: null, art });
  // 腰側的絎縫護片：和護肩背墊同一塊布裁的，扛石頭時墊著胯；貼著後片、一起動
  for (const s of ['L', 'R']) { const uv = (u, t) => [0.02 + 0.48 * u + (s === 'R' ? 0.46 : 0), 0.02 + t * lerp(0.60, 0.50, s === 'L' ? u : 1 - u) + 0.05 * sin(PI * u) * t], at = (u, t, k = 0) => O[s].at(...uv(u, t), 0.0095 + k), g = kit.grid((u, t) => at(u, t), 10, 12), U = g.attributes.uv; const q0 = Array.from({ length: U.count }, (_, i) => [U.getX(i), U.getY(i)]); q0.forEach(([u, t], i) => U.setXY(i, u * 0.42, t * 0.46)); rig.add(g, quilt, { name: `${id}_guard`, skin: (p, i) => O[s].skinUV(...uv(...q0[i]), p), lod: 0.6 }); R.hemBand({ at, skinUV: (u, t, p) => O[s].skinUV(...uv(u, t), p) }, R.line2([0, 0, 12], [0, 1, 12], [1, 1, 12], [1, 0]), 0.0065, { mat: rust }); }

  /* 長褲、綁腿、布鞋 */
  await M.slacks({ ...cl, map: R.art(64, 256, 100, 200, (x, w, h) => { grad(x, 0, 0, w, h, [[0, DK], [1, DK]]); }) }, { bottom: 0.36, e0: 0.010, e1: 0.022, tie: 0.44 });
  await M.shoes({ top: 0.455, base: TL, sole: WH, cl, gold: cord, slim: [0.94, 0.8, 0.70, 0.80], paint: (x, w, h, Y) => { coarse(x, w, h, '#8fc0c0', '#2f666c', 1.3); for (let i = 0; i < 9; i++) { const y = Y(0.150 + i * 0.036); for (const [c, lw, d] of [[NV, 2.6, 0]]) { x.strokeStyle = c; x.lineWidth = lw; x.beginPath(); x.moveTo(0, y + 16 + d); x.lineTo(w / 2, y - 14 + d); x.lineTo(w, y + 16 + d); x.stroke(); } } x.fillStyle = DK; x.beginPath(); x.moveTo(0, Y(0.105)); x.quadraticCurveTo(w * 0.30, Y(0.100), w / 2, Y(0.052 + 0.060)); x.quadraticCurveTo(w * 0.70, Y(0.100), w, Y(0.105)); x.lineTo(w, h); x.lineTo(0, h); x.fill(); } });
  await rest();

  /* 鏽橙寬腰帶：繞兩圈、前左打一個大結 */
  const bh = 0.044 * q; T.belt(yW - bh, yW + bh, 0.0105, rust, { uvRep: 5, nv: 9, bulge: 0.0060, shade: (p) => 0.84 + 0.16 * sin((p[1] - yW) * 260 + Math.atan2(p[0], p[2]) * 2) }); for (const y of [-0.30, 0.42]) T.beltCord(yW + y * bh, 0.0168, [0.0030, 0.0026], cord);
  await M.tie({ a: 0.52, y: 1.112, g: 0.026, s: 0.046, mat: rust, trim: null, center: false, tails: [] });
  // 兩條垂帶貼著左前片、跟著它一起動，跑起來才不會戳進裙片
  for (const [i, u0, u1, v1, w, o] of [[0, 0.355, 0.42, 0.66, 0.080, 0.0120], [1, 0.335, 0.27, 0.47, 0.072, 0.0165]]) { const uv = (s, t) => { const k = smooth(0, 0.16, t), e = t > 0.99 ? 0.03 * (s - 0.5) * (i ? -1 : 1) : 0; return [lerp(u0, u1, t) + (s - 0.5) * 2 * w * lerp(0.42, 1, k), v1 * t + e]; }, at = (s, t) => { const a = uv(s, t); return F.L.at(a[0], a[1], o * lerp(0.6, 1, smooth(0, 0.3, t)) + 0.0045 * sin(s * 7 + t * 2) * smooth(0, 0.2, t)); }; rig.add(kit.grid(at, 8, 14), rust, { name: `${id}_tail`, skin: (p, _, q1) => F.L.skinUV(...uv(q1[0], q1[1]), p), lod: 0.6 }); } await rest();
}

/* 髮：粗硬的短髻，纏一圈鏽橙布條；額前那一叢怎麼紮都掉下來 */
const FRONT = { back: true, sweep: { n: 9, o: 0.0085, end: 0.0125 }, L: [
  [9, 0.0165, 0, [0.016, 1.634, 0.004], [0.004, 1.664, 0.018], [-0.028, 1.652, 0.028], [-0.0560, 1.612, 0.0270], [-0.0740, 1.572, 0.0220], [-0.0860, 1.546, 0.0170]],
  [9, 0.0135, 1, [0.016, 1.632, 0.004], [0.008, 1.660, 0.020], [-0.015, 1.640, 0.031], [-0.0380, 1.598, 0.0290], [-0.0520, 1.562, 0.0235], [-0.0600, 1.538, 0.0180]],
  [9, 0.0110, 1, [0.016, 1.630, 0.004], [0.012, 1.655, 0.021], [-0.004, 1.632, 0.032], [-0.0190, 1.592, 0.0300], [-0.0260, 1.560, 0.0240], [-0.0240, 1.536, 0.0180]],
  [9, 0.0085, 1, [0.018, 1.630, 0.004], [0.020, 1.652, 0.021], [0.0140, 1.624, 0.031], [0.0060, 1.590, 0.0290], [0.0050, 1.566, 0.0220]],
  [9, 0.0040, 2, [0.017, 1.630, 0.004], [0.015, 1.650, 0.022], [0.0050, 1.618, 0.033], [-0.0060, 1.584, 0.0300], [-0.0070, 1.560, 0.0230]],
  [9, 0.0150, 0, [0.022, 1.634, 0.004], [0.040, 1.660, 0.016], [0.0640, 1.634, 0.0240], [0.0810, 1.594, 0.0220], [0.0900, 1.560, 0.0170]],
  [9, 0.0085, 1, [0.021, 1.631, 0.004], [0.034, 1.652, 0.018], [0.0520, 1.622, 0.0260], [0.0650, 1.586, 0.0240], [0.0690, 1.558, 0.0180]],
  [0, 0.0135, 1, [0.0760, 1.606, 0.012], [0.0900, 1.578, 0.008, 1], [0.0935, 1.554, -0.010, 1], [0.0930, 1.540, -0.032, 1], [0.0880, 1.534, -0.054, 1]],
  [0, 0.0110, 1, [0.0790, 1.622, 0.012], [0.0890, 1.582, 0.020, 1], [0.0905, 1.548, 0.021, 1], [0.0870, 1.514, 0.024, 1], [0.0830, 1.490, 0.030, 1]],
  [0, 0.0042, 2, [0.0800, 1.610, 0.012], [0.0890, 1.568, 0.030, 1], [0.0870, 1.530, 0.036, 1], [0.0830, 1.504, 0.042, 1]]] };
const BUN = { opt: { ring: 0.42 }, under: UNDER.high, build(h, ctx, T) {
  const { V, onAxis, A } = h; T.ball(onAxis(0.020), A, 0.0330, { m: 6, tw: 1.1, flat: 0.70, puff: 0.0070 }); T.wrap(onAxis(0.003), A, 0.0265, { n: 4, step: 0.0050, w: 0.0054 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.4, x = cosv(a), z = Math.sin(a), l = 0.004 + 0.011 * Math.sin(i * 2.9); h.lockF([onAxis(0.036, x * 0.006, z * 0.006), onAxis(0.049, x * 0.014 - 0.002, z * 0.012), onAxis(0.048 + l * 0.6, x * 0.028 - 0.004, z * 0.024), onAxis(0.036 + l, x * 0.044 - 0.006, z * 0.038)], 0.0070, { nu: 4, nv: 12, puff: 0.0040, col: i % 2 ? 2 : 1, out: () => V(x, 0.5, z) }); } // 髮梢粗硬，收不進髻裡，刺刺地翹著
  const o = onAxis(0.004, 0.024, -0.016); for (const [i, dx, l] of [[0, 0.030, 0.052], [1, 0.044, 0.036]]) h.ribbon(`rib${i}`, [o, o.clone().add(V(dx * 0.5, 0.004, -0.014)), o.clone().add(V(dx * 0.9, -l * 0.5, -0.022)), o.clone().add(V(dx, -l, -0.024))], 0.0085, { segs: 3, m: T.band(), sway: 0.2 });
  napeFall(h, ctx, 0); } }, cosv = Math.cos;
const hair = (ctx) => compose(ctx, { id: 'fang_hair', back: BUN, front: FRONT });
