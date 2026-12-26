// 雲裳：七歲那年被放上紙船的孩子，長大後做了接引弟子。月白、薄藍的衣袖一層疊一層，像張滿的帆；半透明的面紗下緣縫著一排銀紙船，髻旁也停著一艘。
//   'yun:outfit' 衣裳；'yun:hair' 髮＋面紗；'yun:open' 面紗解開、掛在右耳邊（左頰的水紋淡疤看得見）；'yun:bare' 面紗已經放走。色槽：a_main 月白、a_teal 薄藍、a_navy 灰藍、hairband 珊瑚、gold 銀。
//   頭骨的 userData：lift（0..1）動作片段掀面紗（people/clips_yun.js 每幀寫）；open 面紗不在臉上，站姿就正面看人。
import { modes, DARK } from '../parts/robe_modes.js';
import { grad, stroke } from '../parts/broider.js';
import { compose, UNDER } from '../parts/hair_set.js';
import { behindEar } from '../parts/hair_men.js';

const WH = '#f4f4f1', TL = '#4c9196', TLL = '#a9cfcd', NV = '#474b6e', HB = '#4c5f9a', G = '#d8b77a', { PI, sin, cos, max, min } = Math, TAU = PI * 2;
export const build = (ctx) => (ctx.only === 'outfit' ? outfit(ctx) : hair(ctx, ctx.only));

/** 紙船（立體）：兩片船舷、中間一個帆尖。s 半長 */
export const boat = (GX, s) => {
  const A = [-1, 0.20, 0], B = [1, 0.20, 0], j = [-0.62, -0.40, 0], k = [0.62, -0.40, 0], p = [0, 0.06, 0.26], q = [0, 0.06, -0.26], t = [0, 0.84, 0], P = [], n = [-0.36, 0, 0.08], m = [0.36, 0, 0.08], r = [0, 0, -0.12];
  for (const T of [[A, j, p], [j, k, p], [k, B, p], [j, A, q], [k, j, q], [B, k, q], [p, B, A], [B, q, A], [n, m, t], [m, r, t], [r, n, t]]) P.push(...T.flat().map((v) => v * s));
  const g = new GX.BufferGeometry(), c = P.length / 3; g.setAttribute('position', new GX.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new GX.Float32BufferAttribute(new Float32Array(c * 2).fill(0.5), 2)); g.setIndex(Array.from({ length: c }, (_, i) => i)); g.computeVertexNormals(); return g;
};
/** 繡的紙船與水紋（公釐） */
const inkBoat = (x, cx, cy, s, a, f, l) => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = f; x.strokeStyle = l; x.lineWidth = s * 0.05; x.lineJoin = 'round'; for (const P of [[[-0.42, -0.02], [0, -0.80], [0.42, -0.02]], [[-1, -0.32], [0, 0.02], [1, -0.32], [0.54, 0.36], [-0.54, 0.36]]]) { x.beginPath(); P.forEach(([u, v], i) => x[i ? 'lineTo' : 'moveTo'](u * s, v * s)); x.closePath(); x.fill(); x.stroke(); } x.beginPath(); x.moveTo(0, -0.80 * s); x.lineTo(0, 0.36 * s); x.stroke(); x.restore(); };
const water = (x, w, y, c, n, a = 5, lw = 2, k = 0) => stroke(x, (t) => [t * w, y(t) + a * sin(t * n * TAU + k)], lw, c, { a: 1, b: 1, n: n * 12 });

async function outfit(ctx) {
  const { kit, form, canvasTex, rest, rig, GX } = ctx, { lerp, smooth, ease } = kit, id = 'yun', J = form.joints, xS = J.L_forearm[0] - 0.035;
  const M = await modes(ctx, { id, xEnd: xS + 0.03, sleeveEase: ease([[0, 0.0046], [0.2, 0.0095], [0.42, 0.0150], [1, 0.0150]]), ease: 0.0068 }), { T, R, K } = M, { fy } = R, { fabric } = T, coral = T.dawnMat('coral', { spec: '#181214' });
  /* 上衣：月白，肩頭染一層淡藍；灰藍領裡壓一線珊瑚 */
  await K.upper({ low: fy(1.15), xS, seamLap: 0.004, cut: -0.004, base: WH, ink: '96,128,176', seam: '#a9bcd4', edge: TL, wide: 0.050, up: 0.036, lapel: (x, w, h) => { x.fillStyle = WH; x.fillRect(0, 0, w, h); x.fillStyle = TLL; x.fillRect(w * 0.32, 0, w, h); x.fillStyle = G; x.fillRect(w * 0.32, 0, 1.4, h); x.fillStyle = NV; x.fillRect(w - 7, 0, 7, h); for (let i = 0; i < 7; i++) inkBoat(x, w * 0.60, (i + 0.5) * h / 7, 9, PI / 2, WH, '#7fa5ac'); },
    draw: (x, b, P) => { const p = P(0, T.yN + 0.04), q = P(0, T.yN - 0.16), g = x.createLinearGradient(0, p[1], 0, q[1]); g.addColorStop(0, 'rgba(76,145,150,.42)'); g.addColorStop(1, 'rgba(76,145,150,0)'); x.fillStyle = g; x.fillRect(-1, p[1] - 0.06, 2, q[1] - p[1] + 0.06); } });
  /* 袖：外層月白染水、外罩一層更長的薄紗、裡面再露一截薄藍 */
  const veil = R.gauze('sail', R.sleeveArt(512, 512, 200, 900, (x, w, h) => { grad(x, 0, 0, w, h, [[0, 'rgba(244,244,241,.10)'], [0.6, 'rgba(244,244,241,.34)'], [1, 'rgba(169,207,205,.60)']]); for (let i = 0; i < 5; i++) water(x, w, () => h - 40 - i * 34, WH, 2, 8, 1.6, i * 2); x.fillStyle = TLL; x.fillRect(0, h - 5, w, 5); }));
  await M.wide({ xS, drop: 0.86, sq: 0.34, back: 0.075, body: 0.036, len: 0.05, inner: HB, cuffC: WH, veil, ext: 0.050, veilFrom: 0.10, lin: [[0, WH], [1, TLL]], pic: (x, w, h) => { grad(x, 0, 0, w, h, [[0, WH], [0.30, WH], [0.66, TLL], [1, TL]]); M.pleats(x, w, h, 4, 0.16, '90,120,170'); for (const [o, a, c] of [[150, 9, WH], [128, 7, TLL], [104, 8, WH]]) water(x, w, () => h - o, c, 2, a, 3.4, o); inkBoat(x, w * 0.52, h - 196, 40, -0.06, WH, NV); inkBoat(x, w * 0.24, h - 236, 24, 0.08, WH, NV); x.fillStyle = NV; x.fillRect(w - 15, 0, 15, h); x.fillStyle = G; x.fillRect(w - 18, 0, 2, h); } });
  /* 裙：月白往下染成湖水，裙腳一圈水紋，浮著紙船 */
  const rows = [[1.25, 0.104, 0.004, 0.085, 0.076], [1.10, 0.112, 0.004, 0.092, 0.084], [1.00, 0.136, -0.004, 0.106, 0.104], [0.86, 0.158, -0.012, 0.120, 0.130], [0.62, 0.190, -0.022, 0.138, 0.162], [0.36, 0.234, -0.034, 0.160, 0.206], [0.12, 0.286, -0.046, 0.184, 0.256]];
  const F = await M.round('skirt_side', { y: () => 0.125, rows, amp: 0.014, off: 0.0225, chains: 9, stops: [[0, WH], [0.50, WH], [0.78, TLL], [1, TL]], pleat: 26, pleatA: 0.15, pleatC: '80,110,160', wm: 1300, tw: 2048, lining: fabric('hold', { color: '#8fbcbd', side: GX.FrontSide, hook: M.back(0.10) }), linOff: -0.0130, legs: 0.36, art: (x, w, h, P) => { const y = (o) => (t) => h - P(t) - o; for (const [o, a, c, lw] of [[200, 9, WH, 2.4], [166, 11, TLL, 3], [128, 10, WH, 3], [78, 8, TLL, 2.4], [46, 7, WH, 2.2]]) water(x, w, y(o), c, 11, a, lw, o); for (let i = 0; i < 11; i++) inkBoat(x, (i + 0.5) * w / 11, h - P(0) - (i % 2 ? 158 : 222), i % 2 ? 30 : 42, 0.10 * sin(i * 2.3), WH, NV); x.fillStyle = NV; x.fillRect(0, h - P(0) - 13, w, 13); } });
  /* 圍在外頭的短幅薄藍：左高右低，邊緣像一道浪 */
  await M.over(F, 'wave', { y: (u) => lerp(0.76, 0.46, u) + 0.022 * sin(u * 19), span: () => [-2.75, 2.35], off: 0.015, wm: 900, nu: 30, stops: [[0, TLL], [0.55, TL], [1, '#6aa6aa']], pleat: 13, pleatA: 0.22, pleatC: '40,70,120', art: (x, w, h, P) => { for (const [o, a, c, lw] of [[52, 5, WH, 2.4], [34, 5, TLL, 2]]) water(x, w, (t) => h - P(t) - o, c, 9, a, lw, o); stroke(x, (t) => [t * w, h - P(t) - 3], 5, NV); }, edge: 0 });
  await M.slacks({ color: TLL, spec: '#2a2f38' }, { bottom: 0.135, e1: 0.008 });
  await M.shoes({ top: 0.172, base: TL, sole: WH, gold: null, paint: (x, w, h, Y) => { x.fillStyle = TLL; x.fillRect(0, Y(0.21), w, Y(0.125) - Y(0.21)); inkBoat(x, w / 2, Y(0.078), 26, 0, WH, NV); } });
  /* 腰：灰藍寬帶，珊瑚繩繞兩圈，長長的珊瑚結垂到膝下；右側吊一串三艘紙船 */
  await M.waist({ y0: 1.072, y1: 1.170, off: 0.0130, bulge: 0.0020, kick: 0.003, edge: 0, color: NV, cl: DARK, paint: (x, w, h) => { for (const o of [0.30, 0.52, 0.74]) water(x, w, () => h * o, '#7079a6', 14, 9, 4, o * 9); } });
  for (const y of [1.108, 1.130]) T.beltCord(fy(y), 0.0205, [0.0034, 0.0030], coral);
  const rib = T.dawnMat('rib', { map: R.panelArt(64, 512, 34, 420, (x, w, h) => { x.fillStyle = HB; x.fillRect(0, 0, w, h); M.pleats(x, w, h, 2, 0.25); x.fillStyle = G; x.fillRect(0, h - 12, w, 3); }) });
  await M.tie({ a: 0.34, y: 1.118, g: 0.0250, s: 0.056, mat: rib, trim: null, center: false, rows, tails: [[0.06, 0.44, 0.0230, 0.082], [-0.07, 0.33, 0.0220, 0.082]] });
  const tin = fabric('paper', { color: WH });
  { const h = T.cone(-0.95, fy(0.98), 0.060), y0 = fy(1.085), P = [y0, y0 - 0.06, y0 - 0.17, y0 - 0.28], ch = rig.chain(`${id}_acc_boats`, 'hips', P.map((y, i) => [h[0], y, h[2] + 0.004 * i]), { like: 'acc_jade', stiffness: 0.07, damping: 0.13, radius: 0.026, gravity: 1.1, wind: 0.3 }), at = (y) => (y0 - y) / 0.28; rig.add(kit.tube(kit.curve(P.map((y) => [h[0], y, h[2]])), 0.0016, { segs: 8, radial: 3 }), coral, { name: `${id}_cord`, skin: (p) => ctx.chainW(ch, at(p[1])), outlineScale: 0.5 });
    for (const [i, y] of [y0 - 0.075, y0 - 0.165, y0 - 0.255].entries()) { const g = kit.xf(boat(GX, 0.0225 - 0.002 * i), { r: [0, -0.95 + 0.5 * i, 0], p: [h[0], y, h[2]] }); rig.add(g, tin, { name: `${id}_boat`, skin: () => ctx.chainW(ch, at(y)), outlineScale: 0.5, lod: 0.3 }); } }
  await rest();
}

/* 髮：墨黑，上半鬆鬆挽一個髻，珊瑚帶纏住，髻旁停一艘銀紙船；下半披到腰下。右額一大片斜斜垂下，左邊攏到耳後 */
const FRONT = { temple: 1, L: [
  [9, 0.0215, 0, [0.020, 1.616, 0.005], [0.002, 1.652, 0.019], [-0.030, 1.647, 0.026], [-0.0640, 1.612, 0.0260], [-0.0850, 1.572, 0.0230], [-0.0935, 1.530, 0.022, 1], [-0.0900, 1.486, 0.024, 1]],
  [9, 0.0160, 0, [0.018, 1.612, 0.005], [0.002, 1.641, 0.020], [-0.024, 1.628, 0.027], [-0.0540, 1.592, 0.0265], [-0.0745, 1.555, 0.0220], [-0.0860, 1.520, 0.034, 1]],
  [9, 0.0092, 1, [0.016, 1.609, 0.004], [0.005, 1.633, 0.019], [-0.014, 1.616, 0.026], [-0.0390, 1.582, 0.0250], [-0.0590, 1.552, 0.0200], [-0.0700, 1.530, 0.0170]],
  [9, 0.0195, 0, [0.024, 1.616, 0.005], [0.044, 1.650, 0.017], [0.0690, 1.634, 0.0210], [0.0880, 1.600, 0.0165], [0.0965, 1.572, 0.000, 1], [0.0950, 1.560, -0.032, 1], [0.0870, 1.552, -0.058, 1]],
  [9, 0.0130, 1, [0.023, 1.611, 0.004], [0.038, 1.636, 0.0175], [0.0600, 1.614, 0.0220], [0.0800, 1.580, 0.0175], [0.0935, 1.558, 0.004, 1], [0.0945, 1.548, -0.024, 1]],
  [9, 0.0036, 2, [0.022, 1.608, 0.003], [0.030, 1.626, 0.0165], [0.0430, 1.602, 0.0230], [0.0540, 1.574, 0.0210], [0.0600, 1.552, 0.0160]]],
  fall: [[-1, { w: 0.0115, y1: 1.150, curl: 0.008 }], [1, { w: 0.0060, y1: 1.330, curl: 0.006, subs: [] }]] };
const BACK = { opt: { pole: [0, 0.64, -0.77], ring: 0.40 }, under: (h, c, f) => UNDER.high(h, c, f, true), async build(h, ctx, T) {
  const { V, onAxis, A } = h, { kit } = ctx, { smooth, lerp } = kit, c = onAxis(0.016).add(V(0.004, 0.002, 0)); behindEar(h); T.flow({ y1: 0.900, top: 1.648, flare: 0.26, wave: 0.030, notch: 0.13 });
  const P = (a, r, o) => c.clone().add(V(cos(a) * r * 1.30, 0, 0)).addScaledVector(h.FW, sin(a) * r).addScaledVector(A, o); T.ball(c, A, 0.0270, { m: 6, tw: 1.2, flat: 0.80 }); T.hank(Array.from({ length: 15 }, (_, i) => P(-0.6 + i / 14 * 7.4, 0.0265 - 0.010 * i / 14, 0.004 + 0.022 * i / 14)), (v) => 0.0150 * smooth(-0.12, 0.15, v) * lerp(1, 0.42, smooth(0.62, 1, v)), { m: 4, tw: 2.8, up: A, nv: 32 }); T.wrap(onAxis(0.006), A, 0.0215, { n: 4 });
  T.hank([onAxis(0.006), P(0.6, 0.030, 0.010), P(0.9, 0.056, 0.004), P(0.3, 0.060, -0.012), P(-0.3, 0.034, -0.012)], (v) => 0.0095 * sin(PI * min(0.96, 0.12 + v * 0.84)) ** 0.6, { m: 3, tw: 2.0, up: A, nv: 26 }); /* 髻旁鬆出來的一環 */
  const O = onAxis(0.010); for (const [s, l] of [[1, 0.44], [-1, 0.32]]) h.ribbon(`rib${s > 0 ? 'L' : 'R'}`, [O, V(0.026 * s, O.y - 0.012, O.z - 0.026), V(0.044 * s, 1.625, -0.142), V(0.050 * s, 1.53, -0.150), V(0.050 * s, 1.625 - l, -0.148)], 0.0085, { m: T.band() });
  /* 銀紙船簪：船停在髻的左前方，簪身穿過髮髻 */
  const b = onAxis(0.022).add(V(0.052, 0.004, 0.020)), tin = h.silver(), g = kit.xf(boat(ctx.GX, 0.0265), { r: [0.10, -0.62, 0.16], p: b.toArray() }); h.put(g, 'head', { mat: tin, outlineScale: 0.7, lod: 0.3 }); h.put(kit.tube(kit.curve([b.clone().add(V(-0.004, -0.004, 0)), onAxis(0.018), onAxis(0.012).add(V(-0.050, -0.006, -0.004))]), (t) => lerp(0.0026, 0.0014, t), { segs: 10, radial: 6 }), 'head', { mat: tin, outlineScale: 0.6 });
} };

/** 面紗：mask 罩在臉上（掛在兩耳，下緣七艘船）；down 解開後掛在右耳邊的一折。都掛在右耳那根骨上，rig.lift 把它推開 */
function gauze(h, ctx, open) {
  const { V, DY } = h, { kit, rig, GX, canvasTex } = ctx, { lerp, smooth } = kit, id = 'yun', ear = [-0.0800, 1.5150, 0.0160], bone = (n, p) => (rig.bone(`${id}_${n}`, 'head', [p[0], p[1] + DY, p[2]]), rig.map[`${id}_${n}`]), tin = h.silver(), mat = (n, map) => ctx.toon({ name: `${id}_${n}`, kind: 'silk', tint: 'A', side: GX.DoubleSide, sheer: true, veil: 0.42, lineW: 0, soft: 0.2, spec: '#000000', recv: 0.2, map });
  const hook = bone('veil', ear), art = canvasTex(256, 128, (x, w, H) => { grad(x, 0, 0, w, H, [[0, 'rgba(169,207,205,.62)'], [0.3, 'rgba(244,244,241,.40)'], [1, 'rgba(244,244,241,.56)']]); x.fillStyle = 'rgba(255,255,255,.30)'; for (let i = 0; i < 8; i++) x.fillRect((i + 0.4) * w / 8, 0, 9, H); x.fillStyle = TLL; x.fillRect(0, 0, w, 5); x.fillRect(0, H - 6, w, 6); });
  if (!open) {
    const at = (u, v, o = 0) => { const a = (u * 2 - 1) * 1.50, s = sin(a), c = cos(a), top = 1.5055 + 0.0095 * s * s, bot = 1.3930 + 0.016 * s * s, y = lerp(top, bot, v), pin = smooth(0.24, 0, v) * Math.exp(-((a / 0.34) ** 2)), k = 1 + 0.05 * v + 0.020 * sin(a * 11) * smooth(0.1, 1, v); return V(s * 0.0805 * k, y, 0.006 + (0.0935 * c ** 0.86 - 0.006 * pin) * k + o); };
    h.put(kit.grid((u, v) => at(u, v), 34, 10), `${id}_veil`, { mat: mat('gauze', art), outline: false, lod: 0.2, name: `${id}_gauze` });
    h.put(kit.merge([kit.tube(kit.curve(Array.from({ length: 17 }, (_, i) => at(i / 16, 0, 0.0006))), 0.0010, { segs: 18, radial: 3 }), ...[1, 0].map((u) => kit.tube(kit.curve([at(u, 0), V(0.0850 * (u ? 1 : -1), 1.528, -0.006), V(0.0820 * (u ? 1 : -1), 1.540, -0.034)]), 0.0010, { segs: 6, radial: 4 }))]), `${id}_veil`, { mat: tin, outlineScale: 0.3 });
    const n = 7, B = []; for (let i = 0; i < n; i++) { const u = 0.5 + (i - (n - 1) / 2) * 0.128, p = at(u, 1, 0.001), a = (u * 2 - 1) * 1.50, g = kit.xf(boat(GX, 0.0135), { r: [0, a, 0.10 * sin(i * 2.1)], p: [p.x, p.y - 0.006, p.z] }); B.push(g); } h.put(kit.merge(B), `${id}_veil`, { mat: tin, outlineScale: 0.35, lod: 0.3 });
  }
  else { const at = (u, v) => { const w = lerp(0.010, 0.030, smooth(0, 0.6, v)), a = u * 2 - 1; return V(ear[0] - 0.012 + a * w * 0.55, ear[1] - 0.004 - v * (0.205 - 0.050 * u), ear[2] + 0.030 + 0.026 * smooth(0, 0.5, v) + 0.0085 * sin(u * 10) * smooth(0, 0.2, v) + a * 0.010); };
    h.put(kit.grid(at, 12, 12), `${id}_veil`, { mat: mat('gauze', art), outline: false, lod: 0.2, name: `${id}_gauze` }); const B = []; for (let i = 0; i < 5; i++) { const v = 0.36 + i * 0.155, p = at(1, v), g = kit.xf(boat(GX, 0.0125), { r: [0, 0.35 - 0.2 * (i % 2), 0.12 * sin(i * 2.3)], p: [p.x + 0.004, p.y, p.z + 0.006] }); B.push(g); } h.put(kit.merge(B), `${id}_veil`, { mat: tin, outlineScale: 0.35, lod: 0.3 }); }
  const e = new GX.Euler(), hq = new GX.Quaternion(), last = V(), now = V(); let t = 0, k = open ? 1 : 0, sx = 0, sv = 0;
  rig.updaters.push((dt) => { t += dt; const H = rig.map.head, N = H.userData; k = open ? 1 : N.lift || 0; N.lift = 0; now.setFromMatrixPosition(H.matrixWorld); if (dt > 0) { const v = min(3, now.distanceTo(last) / dt); sv += ((-sx) * 60 - sv * 7 + (last.lengthSq() ? v * 3.2 : 0)) * dt; sx += sv * dt; sx = max(-0.10, min(0.16, sx)); } last.copy(now);
    if (open) { H.getWorldQuaternion(hq); e.setFromQuaternion(hq, 'YXZ'); const x = e.x, z = e.z; hook.quaternion.setFromEuler(e.set(-x * 0.8 - sx + 0.03 * sin(t * 1.3), 0, -z * 0.8 + 0.02 * sin(t * 1.1 + 1), 'XYZ')); return; }
    const a = smooth(0, 0.70, k), f = smooth(0.40, 1, k); hook.quaternion.setFromEuler(e.set(-sx * 0.6 - 0.012 * sin(t * 1.7), -1.5 * a + 0.5 * f, 0.10 * a)); hook.scale.set(lerp(1, 0.34, f), lerp(1, 1.12, f), lerp(1, 0.42, f)); }); // 像推開一扇門：先往外盪開，再收成耳邊的一折
}
const hair = (ctx, state) => compose(ctx, { id: 'yun_hair', back: { ...BACK, async build(h, c, T) { await BACK.build(h, c, T); c.rig.map.head.userData.open = +(state !== 'hair'); if (state !== 'bare') gauze(h, c, state === 'open'); } }, front: FRONT });
