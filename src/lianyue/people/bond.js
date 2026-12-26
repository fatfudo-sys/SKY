// 青梅竹馬（男）：什麼都要比你早半個月的「師兄」。藍頭帶從小戴到大，七歲削的小木劍一直掛在真劍旁邊；衣上繡的是竹。
//   'bond:outfit' 鎮上：藍灰半袖短褂、深藍窄袖、白布纏腕；'bond:sect' 入門後：月白長衫、藍灰披領、流雲襬、門派玉環；'bond:hair' 髮與藍頭帶。
//   色槽：a_main 月白、a_teal 藍灰、a_navy 深藍灰、hairband 頭帶藍、gold 白銅、jade 玉環。
import { modes, band, DARK } from '../parts/robe_modes.js';
import { xiRing } from '../parts/tailor_kit.js';
import { grad } from '../parts/broider.js';
import { compose, UNDER, cape } from '../parts/hair_set.js';
import { woodSword, headband } from './qingmei.js';
import { coarse } from './fang.js';
import { hang } from './awu.js';

const WH = '#f4f4f1', TL = '#4c9196', TLL = '#9cc6c6', NV = '#474b6e', N1 = '#565b84', N2 = '#383b58';
export const build = (ctx) => (ctx.only === 'hair' ? hair(ctx) : outfit(ctx, ctx.only === 'sect'));

/** 一竿竹：(cx, cy) 竿底、s 一節的長、n 節數、d 斜向；葉三兩成簇、尖端往下 */
const bamboo = (x, cx, cy, s, n, d, c = NV, lf = c) => {
  const at = (k) => [cx + d * s * (0.10 * k + 0.016 * k * k), cy - s * k]; x.save(); x.strokeStyle = c; x.lineCap = 'round';
  for (let k = 0; k < n; k++) { const a = at(k + 0.05), b = at(k + 0.95); x.lineWidth = s * 0.085; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); x.lineWidth = s * 0.05; x.beginPath(); x.moveTo(b[0] - s * 0.075, b[1] - s * 0.02); x.lineTo(b[0] + s * 0.075, b[1] - s * 0.02); x.stroke(); }
  for (let k = 1; k <= n; k++) for (const e of k % 2 ? [1] : [-1]) { const p = at(k - 0.03), o = [p[0] + e * s * 0.42, p[1] - s * 0.16]; x.lineWidth = s * 0.022; x.beginPath(); x.moveTo(...p); x.quadraticCurveTo(p[0] + e * s * 0.2, p[1] - s * 0.16, ...o); x.stroke(); for (const [a, l] of [[0.15, 0.74], [0.80, 0.92], [1.45, 0.70]].slice(k === n ? 0 : (k & 1))) { const q = [Math.cos(a) * e, Math.sin(a)]; x.fillStyle = lf; x.beginPath(); const L = l * s, W = 0.095 * s, X = (u, w) => [o[0] + q[0] * L * u - q[1] * W * w, o[1] + q[1] * L * u + q[0] * W * w]; x.moveTo(...o); x.quadraticCurveTo(...X(0.30, 1.5), ...X(1, 0)); x.quadraticCurveTo(...X(0.30, -1.5), ...o); x.fill(); } } x.restore();
};
/** 流雲：兩道平行的雲頭線 */
const clouds = (x, w, y, r, n, c, lw) => { x.strokeStyle = c; x.lineWidth = lw; x.lineCap = 'round'; for (let i = 0; i < n; i++) { const X = (i + 0.5) / n * w, k = i % 2 ? 0.8 : 1, R = r * k; for (const e of [0, 0.34]) { x.beginPath(); x.moveTo(X - 1.9 * R, y + R * e * 0.9); x.quadraticCurveTo(X - R, y + R * e, X - 0.85 * R, y - R * (0.5 - e)); x.arc(X, y - R * 0.55, R * (0.85 - e), Math.PI, 0); x.quadraticCurveTo(X + R, y + R * e, X + 1.9 * R, y + R * e * 0.9); x.stroke(); } x.beginPath(); x.arc(X + 0.05 * R, y - R * 0.5, R * 0.24, 2.4, 7.4); x.stroke(); } };

async function outfit(ctx, sect) {
  const { kit, form, canvasTex, rest } = ctx, { lerp, smooth, ease } = kit, id = sect ? 'bondS' : 'bond', { PI, sin, max, abs, hypot } = Math, J = form.joints, xh = J.L_hand[0], xe = J.L_forearm[0], xS = sect ? xh - 0.088 : xe - 0.066;
  const M = await modes(ctx, { id, sleeveEase: sect ? ease([[0, 0.0065], [0.35, 0.0130], [0.62, 0.0215], [0.85, 0.0190], [1, 0.0070]]) : ease([[0, 0.0065], [0.6, 0.0120], [1, 0.0240]]), xEnd: xS + 0.03, ease: 0.0070 }), { T, R, K } = M, { fy } = R, { fabric, q } = T, dark = { ...DARK, spec: '#0a0a10' };
  const blue = T.dawnMat('cord', { spec: '#0a0a10' }), main = sect ? WH : TL, weave = (x, w, h) => (sect ? coarse(x, w, h, '#dfe3e6', '#ffffff', 0.5) : coarse(x, w, h, '#8fc0c0', '#3f7f86', 1.0)), cl = sect ? {} : { spec: '#0a0c10', line: '#33405c' };

  /* 上身 */
  await K.upper({ low: fy(1.13), xS, thin: [-0.070, -0.020, 0.93], base: main, ink: sect ? '120,176,180' : '68,132,137', seam: sect ? '#c3ccd6' : '#3f7f86', edge: sect ? NV : WH, wide: sect ? 0.040 : 0.050, up: 0.036, lapel: (x, w, h) => { x.fillStyle = sect ? TL : WH; x.fillRect(0, 0, w, h); x.fillStyle = NV; x.fillRect(0, 0, 7, h); x.fillRect(w - (sect ? 5 : 15), 0, 15, h); x.fillStyle = sect ? WH : TL; x.fillRect(12, 0, 2, h); },
    draw: (x, b, P) => { const a = P(-1, 2); x.save(); x.scale(0.001, 0.001); x.translate(a[0] * 1000, 0); weave(x, 2000, 700); x.restore(); if (!sect) for (const [d, w, c] of [[0.034, 0.040, NV], [0.027, 0.013, WH]]) for (const m of [1, -1]) { const X = P(m * (xS - d), 0)[0], Y = P(m * (xS - d + w), 0)[0]; x.fillStyle = c; x.fillRect(Math.min(X, Y), P(0, fy(1.70))[1], abs(X - Y), 1); } if (sect) { const c = P(0, fy(1.13)), d = P(0, fy(1.24)), g = x.createLinearGradient(0, c[1], 0, d[1]); g.addColorStop(0, 'rgba(156,198,198,.55)'); g.addColorStop(1, 'rgba(156,198,198,0)'); x.fillStyle = g; x.fillRect(-2, d[1], 4, c[1] - d[1]); } if (!b) { const o = P(0.082, fy(1.215)); x.save(); x.scale(0.001, 0.001); bamboo(x, o[0] * 1000, o[1] * 1000, 38, 3, 1, sect ? TL : NV); x.restore(); } } });
  T.wear(K.B, fabric('under', { color: sect ? WH : NV, ...(!sect && dark) }), { g: (p) => { const d = hypot(p[0], p[2] - T.zN, p[1] - T.yN); return Math.min(d - T.nx - 0.008, 0.110 - d, T.yN + 0.006 - p[1], max(T.zN + 0.030 - p[2], abs(p[0]) - 0.006 - 1.3 * max(0, p[1] - 1.470))); }, off: -0.0045 }, { outline: false }); await rest();

  /* 手臂 */
  if (sect) { // 寬肩的藍灰披領，雲頭角；深藍護腕
    const r = (a) => 0.158 + 0.012 * Math.cos(a * 2); r.max = 0.20; M.collarPiece(r, fabric('mantle', { ...cl, spec: '#0c0e14', line: '#33405c', map: canvasTex(1024, 512, (x, w, h) => { grad(x, 0, 0, w, h, [[0, TL], [1, TLL]]); coarse(x, w, h, '#8fc0c0', '#3f7f86', 1.2); x.fillStyle = WH; x.fillRect(0, h * 0.235, w, 9); clouds(x, w, h * 0.36, 26, 8, WH, 5); }) }), { off: 0.0170, open: (y) => 0.030 + 0.45 * max(0, T.yN - y), trim: [0.0030, 0.0022] }); await rest();
    M.cuff(0.094, 0.004, fabric('guard', { ...dark, map: canvasTex(512, 256, (x, w, h) => { grad(x, 0, 0, w, h, [[0, N1], [1, NV]]); x.fillStyle = TLL; for (const v of [0.10, 0.86]) x.fillRect(0, v * h, w, 7); clouds(x, w, h * 0.60, 24, 6, TLL, 5); }) }), { e0: 0.0135, e1: 0.0074, edges: [0.0024, 0.0020], nv: 7 });
  } else { // 底下深藍窄袖；小臂用白布一圈圈纏緊
    T.sleeve(xS - 0.030, xh - 0.098, (v) => 0.0080 + 0.0052 * smooth(0.25, 0.6, v) * smooth(1.05, 0.8, v) + 0.0014 * sin(v * 17), fabric('armw', { ...dark, color: NV }), { nv: 12, nu: 24 });
    T.sleeve(xh - 0.112, xh - 0.004, (v) => lerp(0.0115, 0.0062, v) + 0.0014 * abs(sin(v * 14)), fabric('wrap', { map: canvasTex(256, 512, (x, w, h) => { x.fillStyle = WH; x.fillRect(0, 0, w, h); coarse(x, w, h, '#c8ced4', '#ffffff', 0.7); for (let i = -1; i < 7; i++) { x.strokeStyle = 'rgba(110,134,160,.65)'; x.lineWidth = 7; x.beginPath(); x.moveTo(0, (i + 0.2) * h / 6); x.lineTo(w, (i + 0.75) * h / 6); x.stroke(); } }) }), { nv: 12, nu: 22 }); T.hoop(xh - 0.104, 0.0128, blue, { r: [0.0030, 0.0036] }); T.hoop(xh - 0.012, 0.0072, blue, { r: [0.0024, 0.0030] }); } await rest();

  /* 下擺 */
  const inn = (n, c) => fabric(n, { color: c, side: ctx.GX.FrontSide, ...(c === NV && DARK) });
  let F; if (sect) { const rows = M.flare(0.74, 0.004, 0.004), S1 = { stops: [[0, WH], [0.50, WH], [0.86, TLL], [1, TL]], pleatA: 0.22 }, art = (x, w, h, P) => { clouds(x, w, h - 92, 30, max(2, Math.round(w / 130)), WH, 3.4); band(x, w, h, P, 0, 15, NV); band(x, w, h, P, 19, 22, WH); };
    F = await M.skirt('skirt_outer', { ...S1, a0: 0.30, a1: PI - 0.03, y: (u) => 0.340 - 0.030 * u, rows, off: 0.0300, chains: 6, segs: 5, nu: 40, bw: 0, rim: [0, 0, 0], cl, pleat: 9, wm: 620, tw: 1024, th: 1024, lining: inn('in', TLL), knee: (u) => 0.55 * max(0, 1 - u * 1.9), kneeTo: [0.98, 0.66], art: (x, w, h, P) => { art(x, w, h, P); x.fillStyle = NV; x.fillRect(0, 0, 9, h); bamboo(x, w * 0.20, h - P(0.2) - 128, 62, 5, 1, TL, TL); } });
    await M.apron('skirt_front', { ...S1, y: () => 0.330, wa: (v) => lerp(0.36, 0.42, v), rows, off: 0.0225, legs: 0.5, chains: 3, segs: 5, wm: 230, bw: 0, rim: [0, 0, 0], cl, pleat: 4, art });
  } else { const rows = M.flare(0.62, 0.004, 0.004), art = (n) => (x, w, h, P) => { weave(x, w, h); band(x, w, h, P, 0, 15, NV); band(x, w, h, P, 20, 26, WH); for (const u of [0, w - 9]) { x.fillStyle = NV; x.fillRect(u, 0, 9, h); } if (n) bamboo(x, w * 0.60, h - P(0.6) - 34, 52, 4, -1, NV); }, S0 = { rows, amp: 0.006, segs: 3, chains: 3, bw: 0, rim: [0, 0, 0], cl, stops: [[0, TL], [1, TL]], lining: inn('in2', NV) };
    await M.skirt('skirt_outer', { ...S0, a0: 0.24, a1: 1.52, y: (u) => 0.840 - 0.055 * u, off: 0.0330, nu: 18, wm: 290, tw: 512, th: 512, art: art(1) });
    await M.skirt('skirt_backflap', { ...S0, a0: 1.58, a1: PI - 0.04, y: (u) => 0.735 - 0.020 * u, off: 0.0315, segs: 4, nu: 18, wm: 330, tw: 512, th: 512, pleat: 3, pleatA: 0.2, art: art(0) });
    await M.apron('skirt_front', { y: () => 0.700, wa: () => 0.36, rows, off: 0.0235, legs: 0.5, chains: 3, segs: 3, wm: 190, bw: 0, rim: [0, 0, 0], stops: [[0, WH], [0.7, WH], [1, '#dbe5ea']], pleat: 0, art: (x, w, h, P) => { coarse(x, w, h, '#dfe3e6', '#ffffff', 0.5); bamboo(x, w * 0.46, h - 24, 66, 5, 1, TL); band(x, w, h, P, 0, 13, NV); band(x, w, h, P, 17, 19, TL); x.fillStyle = NV; for (const u of [0, w - 7]) x.fillRect(u, 0, 7, h); } }); }
  await M.slacks(sect ? { color: WH } : { ...dark, map: R.art(64, 256, 100, 200, (x, w, h) => grad(x, 0, 0, w, h, [[0, NV], [1, N2]])) }, { bottom: 0.30, e0: 0.010, e1: 0.020, tie: 0.40 });
  await M.shoes({ top: sect ? 0.440 : 0.400, base: sect ? WH : TL, sole: NV, slim: [0.92, 0.95, 0.60, 0.74], cl, paint: (x, w, h, Y) => { weave(x, w, h); const c = sect ? TL : NV; x.fillStyle = c; x.beginPath(); x.moveTo(0, Y(0.052)); x.quadraticCurveTo(w * 0.34, Y(0.048), w / 2, Y(0.112)); x.quadraticCurveTo(w * 0.66, Y(0.048), w, Y(0.052)); x.lineTo(w, h); x.lineTo(0, h); x.fill(); const t = sect ? 0.44 : 0.40; x.fillRect(0, Y(t + 0.03), w, Y(t - 0.036) - Y(t + 0.03)); x.fillStyle = sect ? NV : WH; x.fillRect(0, Y(t - 0.036), w, 4); x.fillRect(w / 2 - 4, Y(t - 0.036), 8, Y(0.112) - Y(t - 0.036)); } });
  if (!sect) for (const y of [0.300, 0.165]) { const Y = fy(y), [cx, z, rx, rz] = ctx.anat.legAt(Y); T.both(kit.tube(kit.curve(Array.from({ length: 14 }, (_, i) => { const b = i / 14 * 6.283; return [cx + Math.cos(b) * (rx + 0.0092), Y + 0.004 * sin(b), z + sin(b) * (rz + 0.0092)]; }), true), [0.0060, 0.0020], { segs: 22, radial: 6, closed: true, up: (t, p) => [p.x - cx, 0, p.z - z] }), blue, { name: `${id}_strap`, skin: (p) => T.W(p), outlineScale: 0.6 }); } await rest();

  /* 腰 */
  await M.waist({ y0: 1.078, y1: sect ? 1.158 : 1.164, off: 0.0112, bulge: 0.0022, kick: 0.006, edge: 0.0022, color: NV, paint: (x, w, h) => { grad(x, 0, 0, w, h, [[0, N1], [0.5, NV], [1, N2]]); coarse(x, w, h, N1, N2, 0.8); x.fillStyle = TLL; for (const v of [0.13, 0.84]) x.fillRect(0, v * h, w, 5); } });
  const rw = M.flare(sect ? 0.74 : 0.62); for (const [y, o] of [[1.126, 0.0196], [1.115, 0.0199]]) T.beltCord(fy(y), o, [0.0034, 0.0028], blue); await M.tie({ a: -0.55, y: 1.120, g: 0.0225, s: sect ? 0.046 : 0.038, mat: blue, trim: null, center: false, rows: rw, tails: sect ? [] : [[-0.06, 0.24, 0.0100, 0.050], [0.10, 0.18, 0.0090, 0.046]] });
  if (sect) hang(ctx, F.R, blue, id, [[0.905, 0.900, 0.62, 0.019, 0.0110], [0.910, 0.945, 0.48, 0.018, 0.0150]]); if (sect) xiRing(ctx, T, { id, a: -1.05, y0: fy(1.095), off: 0.034, R: 0.020, len: 0.080, cord: blue });
  woodSword(ctx, T, { id });
}

/* 髮：剪到領口的半長髮，層層蓬開、髮尾往外翹；瀏海偏分，藍頭帶壓在底下。後腦那撮壓不平 */
const FRONT = { temple: 1, L: [
  [9, 0.0180, 0, [0.016, 1.628, 0.004], [-0.004, 1.661, 0.016], [-0.036, 1.650, 0.024], [-0.0640, 1.612, 0.0260], [-0.0830, 1.574, 0.0230], [-0.0960, 1.548, 0.0190]],
  [9, 0.0165, 0, [0.016, 1.625, 0.004], [0.001, 1.655, 0.018], [-0.025, 1.638, 0.026], [-0.0480, 1.600, 0.0265], [-0.0640, 1.566, 0.0220], [-0.0760, 1.546, 0.0190]],
  [9, 0.0135, 1, [0.016, 1.622, 0.004], [0.006, 1.648, 0.019], [-0.012, 1.627, 0.0270], [-0.0300, 1.592, 0.0265], [-0.0430, 1.562, 0.0215], [-0.0500, 1.541, 0.0175]],
  [9, 0.0105, 1, [0.016, 1.620, 0.004], [0.010, 1.643, 0.019], [-0.001, 1.618, 0.0270], [-0.0130, 1.585, 0.0260], [-0.0210, 1.558, 0.0210], [-0.0220, 1.538, 0.0170]],
  [9, 0.0042, 2, [0.017, 1.619, 0.004], [0.013, 1.639, 0.020], [0.005, 1.612, 0.0270], [-0.0020, 1.582, 0.0250], [-0.0060, 1.558, 0.0195]],
  [9, 0.0170, 0, [0.021, 1.628, 0.004], [0.040, 1.660, 0.016], [0.0640, 1.638, 0.023], [0.0830, 1.600, 0.0235], [0.0960, 1.566, 0.0190], [0.1060, 1.546, 0.0150]],
  [9, 0.0135, 1, [0.020, 1.624, 0.004], [0.034, 1.650, 0.018], [0.0530, 1.624, 0.0260], [0.0680, 1.588, 0.0255], [0.0780, 1.558, 0.0205], [0.0850, 1.540, 0.0165]],
  [9, 0.0095, 1, [0.019, 1.622, 0.004], [0.028, 1.644, 0.019], [0.0410, 1.615, 0.0270], [0.0510, 1.582, 0.0260], [0.0570, 1.557, 0.0205], [0.0590, 1.538, 0.0170]],
  [9, 0.0040, 2, [0.019, 1.621, 0.004], [0.024, 1.640, 0.020], [0.0320, 1.611, 0.0260], [0.0370, 1.582, 0.0245], [0.0380, 1.560, 0.0190]],
  [0, 0.0125, 1, [0.0790, 1.630, 0.010], [0.0895, 1.590, 0.018, 1], [0.0915, 1.552, 0.024, 1], [0.0885, 1.522, 0.030, 1], [0.0880, 1.500, 0.036, 1]],
  [0, 0.0065, 1, [0.0820, 1.614, 0.012], [0.0905, 1.572, 0.028, 1], [0.0900, 1.540, 0.034, 1], [0.0865, 1.516, 0.042, 1]]] };
const BACK = { opt: { pole: [0, 0.90, -0.44], ring: 0.50, swirl: 0 }, under: UNDER.drop, async build(h, ctx, T) {
  const { V, onAxis } = h, { kit } = ctx, { smooth } = kit, { abs } = Math, P = (n, y, d, seed, sw) => { const r = kit.rng(seed); return Array.from({ length: n }, (_, i) => [(i + 0.5 + 0.3 * (r() - 0.5)) / n, y + d * (r() - 0.5), sw * (r() - 0.5) * 2]); };
  cape(h, kit, { a: [0.60, 1.40], top: 1.590, tips: P(7, 1.412, 0.026, 3, 0.10), notch: 0.034, edge: 0.03, o: 0.0100, hang: 1.482, turn: -0.012, dark: 0.12 }); cape(h, kit, { a: [0.575, 1.425], top: 1.660, tips: P(8, 1.444, 0.036, 8, 0.14), notch: 0.044, edge: 0.032, pow: 0.95, o: 0.0155, hang: 1.530, turn: -0.012, puff: 0.0105 });
  cape(h, kit, { a: [0.42, 1.58], top: 1.692, tips: P(11, 1.508, 0.044, 21, 0.20).map(([u, y, d]) => [u, y + 0.078 * smooth(0.30, 0.44, abs(u - 0.5)), d]), notch: 0.052, edge: 0.036, pow: 0.95, o: 0.0195, hang: 1.565, turn: -0.006, puff: 0.0115 }); await ctx.rest();
  headband(h, ctx, T, { out: 0.0345, ramp: [0.15, 0.36], y1: 1.578, tails: [0.33, 0.26] });
  for (const [a, l, w] of [[0.0, 0.050, 0.0085], [0.5, 0.040, 0.0070], [-0.55, 0.036, 0.0070], [0.2, 0.028, 0.0055]]) h.lockF([onAxis(-0.002, 0.004 * a, 0.006), onAxis(0.016, 0.014 * a, 0.002), onAxis(0.016 + l * 0.62, 0.030 * a, -0.010), onAxis(0.012 + l, 0.054 * a, -0.034 - 0.2 * l)], w, { nu: 3, nv: 14, puff: 0.0040, col: 2, out: () => V(a, 0.5, -0.8) }); // 那一撮
} };
const hair = (ctx) => compose(ctx, { id: 'bond_hair', back: BACK, front: FRONT });
