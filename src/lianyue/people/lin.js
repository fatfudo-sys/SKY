// 林岫：霜白窄袖長衫，直上直下只有一條線；灰藍寬腰封與前襟，衣上雪裡一枝梅。左撇子，劍佩右腰；右臂從小臂到手背纏著舊布，布尾一朵朱紅小梅。
//   'lin:outfit' 衣裳、'lin:hair' 髮。色槽：a_main 霜白、a_teal 灰藍、a_navy 深灰藍、gold 朱紅（畫布上的金線在她身上都是朱線；金具另用 silver）、hairband 髮帶。
import { modes, band, DARK } from '../parts/robe_modes.js';
import { grad, stroke, yun } from '../parts/broider.js';
import { compose, UNDER } from '../parts/hair_set.js';

const WH = '#f4f4f1', TL = '#4c9196', TLL = '#9cc6c6', NV = '#474b6e', G = '#d8b77a', RED = G, VERM = '#b8372b';
export const build = (ctx) => (ctx.only === 'hair' ? hair(ctx) : outfit(ctx));

/** 一朵五瓣梅：r 半徑、a 轉角；half 側開的半朵 */
const plum = (x, cx, cy, r, a = 0, half = 0, RED = G) => { x.save(); x.translate(cx, cy); x.rotate(a); if (half) x.scale(1, 0.55); for (let i = 0; i < 5; i++) { x.save(); x.rotate(i * Math.PI * 0.4); x.fillStyle = RED; x.beginPath(); x.moveTo(0, -r * 0.10); x.bezierCurveTo(-r * 0.62, -r * 0.42, -r * 0.46, -r * 1.02, 0, -r * 0.94); x.bezierCurveTo(r * 0.46, -r * 1.02, r * 0.62, -r * 0.42, 0, -r * 0.10); x.fill(); x.strokeStyle = 'rgba(80,10,10,.35)'; x.lineWidth = r * 0.05; x.stroke(); x.restore(); } x.strokeStyle = WH; x.lineWidth = r * 0.055; for (let i = 0; i < 9; i++) { const q = i * 0.698, l = r * (0.30 + 0.10 * (i % 2)); x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(q) * l, Math.sin(q) * l); x.stroke(); x.fillStyle = WH; x.beginPath(); x.arc(Math.cos(q) * l, Math.sin(q) * l, r * 0.05, 0, 7); x.fill(); } x.restore(); };
/** 雪裡一枝梅：由 (cx, cy) 往 d 側斜上的老枝，枝上積雪，疏疏幾朵 */
const branch = (x, cx, cy, s, d, c = NV, RED = G) => { const at = (u, v) => [cx + d * u * s, cy - v * s], L = (P, w) => stroke(x, (t) => { const f = t * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), k = f - i, q = (j) => P[Math.max(0, Math.min(P.length - 1, j))], h = (e) => { const [a, b, m, n] = [q(i - 1)[e], q(i)[e], q(i + 1)[e], q(i + 2)[e]]; return 0.5 * (2 * b + (m - a) * k + (2 * a - 5 * b + 4 * m - n) * k * k + (3 * b - a - 3 * m + n) * k ** 3); }; return at(h(0), h(1)); }, w * s, c, { a: 0.35, b: 0.7, n: 40 });
  L([[-0.46, -0.10], [-0.26, 0.06], [-0.12, 0.04], [0.08, 0.26], [0.22, 0.30], [0.40, 0.56]], 0.026); L([[-0.10, 0.05], [0.02, -0.04], [0.20, 0.02], [0.34, -0.02]], 0.013); L([[0.08, 0.26], [0.04, 0.44], [0.12, 0.62], [0.09, 0.78]], 0.014); L([[0.24, 0.32], [0.40, 0.30], [0.52, 0.38]], 0.010);
  for (const [u, v, r, a, h] of [[-0.20, 0.10, 0.056, 0.3, 0], [0.10, 0.33, 0.066, 1.1, 0], [0.09, 0.62, 0.050, 0.2, 0], [0.33, 0.47, 0.058, 2.0, 0], [0.24, 0.045, 0.046, 0.7, 0], [0.42, 0.31, 0.040, 1.5, 1]]) plum(x, ...at(u, v), r * s, a, h, RED); for (const [u, v] of [[0.41, 0.60], [0.10, 0.80], [0.35, -0.01], [0.53, 0.39], [0.02, 0.17], [0.16, 0.71]]) { x.fillStyle = RED; x.beginPath(); x.arc(...at(u, v), 0.016 * s, 0, 7); x.fill(); } };
const snow = (x, w, h, n, y0, y1, c) => { let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); x.fillStyle = c; for (let i = 0; i < n; i++) { x.beginPath(); x.arc(r() * w, y0 + r() * (y1 - y0), 0.9 + 2.2 * r() ** 3, 0, 7); x.fill(); } };

async function outfit(ctx) {
  const { kit, form, canvasTex, rest, rig } = ctx, { lerp, smooth, ease } = kit, id = 'lin', { PI, sin } = Math, J = form.joints, xh = J.L_hand[0], xS = xh - 0.092, V = (x, y, z) => new ctx.GX.Vector3(x, y, z);
  const silver = ctx.toon({ name: `${id}_silver`, kind: 'metal', tint: 'silver', color: '#cfd6e2' });
  const M = await modes(ctx, { id, sleeveEase: ease([[0, 0.0046], [0.3, 0.0082], [0.65, 0.0098], [1, 0.0070]]), xEnd: xS + 0.03, metal: silver, ease: 0.0072 }), { T, R, K } = M, { fy } = R, { fabric } = T, TAU = 2 * PI;
  const cord = fabric('cord', { color: RED, spec: '#100808' });

  /* 長衫：右衽、立得高的領；肩頭一層淡淡的雪影 */
  await K.upper({ low: fy(1.15), xS, up: 0.038, wide: 0.050, edge: WH, seam: '#c4ccd8', ink: '120,134,168', lapel: (x, w, h) => { x.fillStyle = TL; x.fillRect(0, 0, w, h); x.fillStyle = NV; x.fillRect(0, 0, 7, h); x.fillStyle = WH; x.fillRect(9, 0, 1.4, h); x.fillStyle = RED; x.fillRect(w - 5, 0, 2.6, h); x.fillStyle = 'rgba(244,244,241,.16)'; for (let i = 0; i < h; i += 7) x.fillRect(12, i, w - 20, 1); },
    draw: (x, b, P) => { const p = P(0, T.yN + 0.05), q = P(0, T.yN - 0.17); const g = x.createLinearGradient(0, p[1], 0, q[1]); g.addColorStop(0, 'rgba(130,160,186,.42)'); g.addColorStop(1, 'rgba(130,160,186,0)'); x.fillStyle = g; x.fillRect(-1, p[1] - 0.05, 2, q[1] - p[1] + 0.05); if (!b) { const m = 0.001, o = P(0.074, fy(1.275)); x.save(); x.scale(m, m); branch(x, o[0] / m, o[1] / m, 112, 1, TLL, TLL); x.restore(); } } });
  T.wear(K.B, fabric('under', { color: WH }), { g: (p) => { const d = Math.hypot(p[0], p[2] - T.zN, p[1] - T.yN); return Math.min(d - T.nx - 0.008, 0.094 - d, T.yN + 0.004 - p[1], T.zN + 0.030 - p[2]); }, off: -0.0030 }, { outline: false }); await rest(); // 領面底下的裡衣：由側後方看進領縫也是布

  /* 左臂：灰藍護腕，兩道銀邊、朱繩交叉 */
  const guard = fabric('guard', { spec: '#20242c', map: canvasTex(512, 512, (x, w, h) => { grad(x, 0, 0, w, h, [[0, NV], [0.16, TL], [0.85, TL], [1, NV]]); x.lineWidth = 7; x.strokeStyle = 'rgba(244,244,241,.55)'; for (const v of [0.13, 0.87]) { x.beginPath(); x.moveTo(0, v * h); x.lineTo(w, v * h); x.stroke(); } yun(x, w * 0.25, h * 0.50, 66, 1, WH, WH, 1.6, 2.6); x.strokeStyle = RED; x.lineWidth = 10; for (let i = 0; i < 4; i++) for (const s of [1, -1]) { x.beginPath(); x.moveTo(w * 0.74 - s * 44, h * (0.20 + i * 0.15)); x.lineTo(w * 0.74 + s * 44, h * (0.20 + (i + 1) * 0.15)); x.stroke(); } }) });
  T.sleeve(xh - 0.112, xh - 0.004, (v) => lerp(0.0136, 0.0072, v), guard, { side: 1, nv: 8, nu: 26 }); for (const [x, e] of [[xh - 0.112, 0.0140], [xh - 0.004, 0.0076]]) T.hoop(x, e, silver, { side: 1, r: [0.0022, 0.0018] });

  /* 右臂：舊布由小臂一圈圈纏到手背，洗得發黃、邊緣起毛；布尾繡著一朵朱紅小梅 */
  const old = '#d9d2c0', rag = (x, w, h, n, tilt) => { x.fillStyle = old; x.fillRect(0, 0, w, h); let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(${r() > 0.5 ? '176,160,128' : '244,240,226'},.10)`; x.beginPath(); x.ellipse(r() * w, r() * h, 20 + 60 * r(), 8 + 22 * r(), r() * 3, 0, 7); x.fill(); } const g = h / n; for (let i = -2; i < n + 2; i++) { const y = (u) => (i + tilt * u + 0.05 * sin(u * TAU * 2 + i * 2.1)) * g, ln = (o, c, lw) => { x.strokeStyle = c; x.lineWidth = lw; x.beginPath(); for (let k = 0; k <= 40; k++) x.lineTo(k / 40 * w, y(k / 40) + o); x.stroke(); }; ln(-9, 'rgba(120,104,80,.20)', 16); ln(0, 'rgba(92,76,60,.80)', 4); ln(5, 'rgba(250,247,236,.65)', 5); for (let k = 0; k < 26; k++) { const u = r(), l = 3 + 9 * r(); x.strokeStyle = 'rgba(110,94,74,.55)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(u * w, y(u)); x.lineTo(u * w + 5 * (r() - 0.5), y(u) - l); x.stroke(); } } };
  const wrapM = fabric('wrap', { tint: false, rim: 0.1, line: '#6d6459', shade: '#cfc9cc', shade2: '#b2abb0', map: canvasTex(512, 1024, (x, w, h) => { rag(x, w, h, 7, 1); x.save(); x.translate(w * 0.41, h * 0.27); x.scale(1, 2.8); stroke(x, (t) => [4 * t, 20 + 34 * t], 3.4, '#4a4038', { a: 0.4, b: 0.6 }); plum(x, 0, 0, 44, 0.25, 0, VERM); plum(x, 32, 44, 16, 1.2, 1, VERM); x.restore(); }) });
  const n = 7, turn = (v, a) => { const q = (v * n + a / TAU) % 1; return 0.0013 * smooth(0, 0.25, q) * smooth(1.0, 0.86, q); }; T.sleeve(xh - 0.122, xh + 0.012, (v, a) => lerp(0.0150, 0.0050, smooth(0, 0.80, v)) + turn(v, a), wrapM, { side: -1, nv: 30, nu: 24 });
  { const x = xh - 0.112, [cy, cz, ry, rz] = ctx.anat.armAt(x), b = V(-x, cy - ry - 0.012, cz), end = (dx, dz, l) => [b.clone(), V(-x + dx * 0.4, b.y - l * 0.34, cz + dz * 0.5), V(-x + dx * 0.8, b.y - l * 0.68, cz + dz), V(-x + dx, b.y - l, cz + dz * 1.1)]; const tailM = fabric('ragtail', { tint: false, rim: 0.1, line: '#6d6459', shade: '#cfc9cc', shade2: '#b2abb0', map: canvasTex(64, 256, (X, w, h) => { X.fillStyle = old; X.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { X.fillStyle = 'rgba(120,104,80,.13)'; X.fillRect((i * 37) % w, 0, 1.4, h); } }) });
    R.bow([-x, b.y + 0.002, cz], [0, -1, 0.25], 0.022, tailM, { skin: 'R_forearm', loops: [] }); for (const [i, o] of [[0.012, 0.010, 0.075], [-0.010, 0.020, 0.055]].entries()) R.tail(`rag${i}`, 'R_forearm', end(...o), [0.5, 0, 0.86], (t) => 0.0062 * (1 - 0.15 * t), tailM, { segs: 10, nu: 2, end: 0.010 * (i ? -1 : 1), opt: { radius: 0.008, stiffness: 0.10 } }); } await rest();

  /* 下裳：四片直落的長衣，開衩到膝；前幅灰藍，雪地一枝梅 */
  const rows = M.flare(0.20, 0, 0.008), hem = (x, w, h, P) => { band(x, w, h, P, 10, 30, TL, null); band(x, w, h, P, 35, 38, RED, null); };
  const F = await M.skirt('skirt_side', { a0: 0.20, a1: PI + 0.02, y: (u) => 0.150 - 0.020 * u, rows, amp: 0.005, off: 0.0275, chains: 5, segs: 5, nu: 36, bw: 0, rim: [0, 0, 0], stops: [[0, WH], [0.55, WH], [0.86, '#dde6ea'], [1, TLL]], pleat: 9, pleatA: 0.15, wm: 620, tw: 1024, lining: fabric('in', { color: TLL, side: ctx.GX.FrontSide }), knee: (u) => 0.7 * Math.max(0, 1 - u * 2.2), art: (x, w, h, P) => { snow(x, w, h, 150, h * 0.55, h - 60, 'rgba(255,255,255,.9)'); hem(x, w, h, P); } });
  await M.apron('skirt_front', { top: fy(1.069), y: (u) => 0.205 - 0.012 * sin(PI * u), wa: (v) => lerp(0.36, 0.42, v), rows, off: 0.0385, legs: 0.55, wm: 210, bw: 0, stops: [[0, NV], [0.30, TL], [0.74, TL], [1, '#7fb0b4']], pleat: 0, art: (x, w, h, P) => { snow(x, w, h, 90, h * 0.10, h - 20, 'rgba(244,244,241,.75)'); const g = x.createLinearGradient(0, h - 170, 0, h); g.addColorStop(0, 'rgba(244,244,241,0)'); g.addColorStop(1, 'rgba(244,244,241,.85)'); x.fillStyle = g; x.fillRect(0, h - 170, w, 170); branch(x, w * 0.46, h * 0.66, w * 1.02, 1, '#343850'); } });
  await M.slacks(null, { bottom: 0.140, e1: 0.014 });
  await M.shoes({ top: 0.235, base: WH, sole: NV, gold: silver, paint: (x, w, h, Y) => { x.fillStyle = TL; x.beginPath(); x.moveTo(0, Y(0.058)); x.quadraticCurveTo(w * 0.34, Y(0.056), w / 2, Y(0.112)); x.quadraticCurveTo(w * 0.66, Y(0.056), w, Y(0.058)); x.lineTo(w, h); x.lineTo(0, h); x.fill(); x.strokeStyle = RED; x.lineWidth = 3; x.beginPath(); x.moveTo(0, Y(0.063)); x.quadraticCurveTo(w * 0.34, Y(0.061), w / 2, Y(0.118)); x.quadraticCurveTo(w * 0.66, Y(0.061), w, Y(0.063)); x.stroke(); } });

  /* 腰：深灰藍寬腰封，朱繩一道、左側打結；背後兩條長絛直直垂下 */
  await M.waist({ y0: 1.070, y1: 1.180, off: 0.0092, bulge: 0.0012, kick: 0.002, edge: 0.0024, color: NV, paint: (x, w, h) => { grad(x, 0, 0, w, h, [[0, '#565b80'], [0.5, NV], [1, '#3d4162']]); x.fillStyle = 'rgba(244,244,241,.10)'; for (let i = 0; i < w; i += 12) x.fillRect(i, 0, 3, h); x.strokeStyle = 'rgba(244,244,241,.55)'; x.lineWidth = 3; for (const v of [0.13, 0.87]) { x.beginPath(); x.moveTo(0, v * h); x.lineTo(w, v * h); x.stroke(); } } });
  for (const [y, o] of [[1.130, 0.0180], [1.121, 0.0182]]) T.beltCord(fy(y), o, [0.0030, 0.0028], cord);
  await M.tie({ a: 0.62, y: 1.125, g: 0.0205, s: 0.030, mat: cord, trim: null, center: false, rows, tails: [] });
  // 繩的兩條垂頭貼著左裙片、跟著它一起動，走跑時才不會戳進裙裡
  for (const [i, u1, v1] of [[0, 0.200, 0.40], [1, 0.152, 0.33]]) { const uv = (q, t) => [lerp(0.170, u1, t) + (q - 0.5) * 0.020, 0.030 + v1 * t], at = (q, t) => { const a = uv(q, t); return F.L.at(a[0], a[1], lerp(0.0030, 0.0090, smooth(0, 0.3, t)) + 0.0028 * sin(PI * q) + 0.003 * i); }; rig.add(kit.grid(at, 4, 18), cord, { name: `${id}_tail`, skin: (p, _, q) => F.L.skinUV(...uv(q[0], q[1]), p), lod: 0.6 }); }
  for (const d of [-0.007, 0.007]) rig.add(kit.tube(kit.curve([1.123, 1.100, 1.080, 1.062].map((y, i) => T.beltAt(0.62 + d * (1 + i * 0.6), fy(y), 0.0195 + 0.002 * i).p)), [0.0040, 0.0022], { segs: 8, radial: 5 }), cord, { name: `${id}_tail`, skin: T.wSkin, outlineScale: 0.7 });
  const rib = M.ribbon('rib', [[0, NV], [0.5, TL], [1, TLL]], WH); await M.tie({ a: PI, y: 1.140, g: 0.0190, s: 0.046, mat: rib, trim: null, center: false, name: 'skirt_backrib', rows, tails: [[0.16, 0.80, 0.0170, 0.052], [-0.16, 0.74, 0.0170, 0.050]] });
}

/* 髮：墨黑高馬尾，束得緊、垂得直；左鬢那一束用舊布條紮短，右鬢一縷直直垂到胸口 */
const FRONT = { L: [
  [9, 0.0165, 0, [0.010, 1.617, 0.006], [0.030, 1.651, 0.018], [0.0580, 1.638, 0.0235], [0.0800, 1.600, 0.0215], [0.0905, 1.560, 0.022, 1], [0.0900, 1.530, 0.018, 1], [0.0860, 1.506, 0.020, 1]],
  [9, 0.0172, 0, [0.006, 1.617, 0.006], [-0.018, 1.651, 0.018], [-0.0500, 1.640, 0.0235], [-0.0765, 1.602, 0.0220], [-0.0895, 1.560, 0.024, 1], [-0.0900, 1.522, 0.020, 1], [-0.0855, 1.486, 0.024, 1]],
  [9, 0.0135, 0, [0.010, 1.611, 0.005], [0.027, 1.639, 0.0190], [0.0510, 1.620, 0.0255], [0.0715, 1.582, 0.0235], [0.0835, 1.548, 0.038, 1], [0.0850, 1.522, 0.034, 1]],
  [9, 0.0142, 0, [0.006, 1.611, 0.005], [-0.013, 1.640, 0.0190], [-0.0410, 1.623, 0.0260], [-0.0650, 1.586, 0.0240], [-0.0800, 1.549, 0.041, 1], [-0.0835, 1.512, 0.036, 1]],
  [9, 0.0080, 1, [0.009, 1.607, 0.004], [0.022, 1.628, 0.0180], [0.0400, 1.607, 0.0250], [0.0560, 1.576, 0.0230], [0.0655, 1.550, 0.0185]],
  [9, 0.0092, 1, [0.007, 1.607, 0.004], [-0.008, 1.630, 0.0185], [-0.0280, 1.610, 0.0260], [-0.0490, 1.578, 0.0245], [-0.0640, 1.548, 0.0190], [-0.0700, 1.528, 0.0170]],
  [9, 0.0046, 2, [0.007, 1.606, 0.004], [-0.004, 1.627, 0.0175], [-0.0140, 1.602, 0.0250], [-0.0230, 1.570, 0.0230], [-0.0270, 1.546, 0.0170]],
  [9, 0.0030, 2, [0.009, 1.606, 0.004], [0.015, 1.624, 0.0170], [0.0230, 1.602, 0.0235], [0.0310, 1.576, 0.0210]]],
  temple: 1, fall: [[-1, { w: 0.0100, y1: 1.235, curl: 0.002 }]] };
const TAIL = { opt: {}, under: UNDER.high, build: async (h, ctx, T) => { const { V, onAxis, A } = h;
  const path = [onAxis(-0.004), onAxis(0.040), V(0.001, 1.756, -0.116), V(0.003, 1.750, -0.158), V(0.005, 1.694, -0.192), V(0.006, 1.60, -0.205), V(0.006, 1.46, -0.195), V(0.004, 1.32, -0.185), V(0.000, 1.18, -0.182), V(-0.004, 1.045, -0.186)];
  await h.ponytail({ path, rx: [[0, 0.013], [0.08, 0.017], [0.18, 0.034], [0.36, 0.043], [0.66, 0.040], [0.88, 0.024], [1, 0.006]], rz: [[0, 0.013], [0.08, 0.016], [0.18, 0.030], [0.36, 0.031], [0.66, 0.027], [0.88, 0.016], [1, 0.005]], segs: 7 });
  T.wrap(onAxis(0.004), A, 0.0225, { n: 5, step: 0.0046, w: 0.0044 });
  const O = onAxis(0.006); for (const [s, l] of [[1, 0.40], [-1, 0.33]]) h.ribbon(`rib${s > 0 ? 'L' : 'R'}`, [O, V(0.020 * s, O.y + 0.010, O.z - 0.026), V(0.044 * s, 1.715, -0.132), V(0.054 * s, 1.63, -0.160), V(0.058 * s, 1.52, -0.172), V(0.060 * s, 1.715 - l, -0.176)], 0.0080);
  /* 左鬢：紮短的一束。兩圈舊布、一小截布頭 */
  const P = [V(0.0700, 1.612, 0.040), V(0.0850, 1.580, 0.036), V(0.0895, 1.548, 0.030), V(0.0890, 1.518, 0.027), V(0.0885, 1.488, 0.028), V(0.0870, 1.452, 0.034), V(0.0850, 1.426, 0.041)]; h.lockF(P, 0.0122, { root: 0.4, peak: 0.45, pw: 1.0, nu: 6, nv: 22, puff: 0.0062 }); h.lockF(P.map((p, i) => p.clone().add(V(0.003, 0.002, 0.004 - 0.001 * i))), 0.0042, { col: 2, nu: 3, puff: 0.003, root: 0.4 });
  const c = V(0.0890, 1.503, 0.0275); for (const k of [0.5, 1.5]) T.cloth(ctx.kit.tube(ctx.kit.curve(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.2832; return V(c.x + Math.cos(a) * 0.0074, c.y + (k - 1) * 0.0040 + 0.0012 * Math.sin(a + k), c.z + Math.sin(a) * 0.0090); }), true), [0.0014, 0.0030], { segs: 18, radial: 6, closed: true, up: (t, p) => p.clone().sub(c).setY(0).normalize() }), 'head', { gold: true });
  for (const [dx, l] of [[0.010, 0.026], [0.003, 0.034]]) T.cloth(ctx.kit.ribbon(ctx.kit.curve([V(c.x + 0.006, c.y, c.z + 0.007), V(c.x + 0.008 + dx * 0.5, c.y - 0.004, c.z + 0.014), V(c.x + 0.008 + dx, c.y - l, c.z + 0.014)]), () => [0.8, 0, 0.6], (t) => 0.0038 * (0.7 + 0.3 * t), { segs: 8, nu: 2, thickness: 0.0009 }), 'head', { gold: true });
} };
const hair = (ctx) => compose(ctx, { id: 'lin_hair', back: TAIL, front: FRONT });
