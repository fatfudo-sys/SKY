// 葉驚鴻：青嵐劍閣少主，每天掃三百級石階。袖子捲到肘下、前襟掖進腰帶、褲腳紮緊；一條麥黃布巾束髮。掃帚橫揹在背後（people/saozhou.js），劍就插在柄裡。
//   'ye:outfit' 衣裳與飄下來的那片葉子、'ye:hair' 布巾髻。色槽：a_teal 竹綠、a_main 灰白、a_navy 深竹青、hairband 麥黃、gold 麥稈。
import { modes, zhu, DARK } from '../parts/robe_modes.js';
import { compose, UNDER, napeFall } from '../parts/hair_set.js';
import { coarse } from './fang.js';
import { thin } from './xuansong.js';

const WH = '#f4f4f1', TL = '#4c9196', TLL = '#a9cfcd', NV = '#474b6e', NVD = '#343850', HB = '#4c5f9a', G = '#d8b77a', { PI, sin, cos, abs, max } = Math, TAU = PI * 2;
export const build = (ctx) => (ctx.only === 'hair' ? hair(thin(ctx, 1.2)) : outfit(thin(ctx, 1.1)));

async function outfit(ctx) {
  const { kit, form, canvasTex, rest, rig, GX } = ctx, { lerp, smooth, clamp, ease } = kit, id = 'ye', J = form.joints, xh = J.L_hand[0], xe = J.L_forearm[0], xS = lerp(xe, xh, 0.36), cl = DARK, rep = { repeat: true };
  const M = await modes(ctx, { id, sleeveEase: ease([[0, 0.0070], [0.4, 0.0135], [0.7, 0.0165], [1, 0.0150]]), xEnd: xS + 0.03, ease: 0.0082, metal: ctx.toon({ name: 'ye_straw', kind: 'cloth', tint: 'gold', color: G }) }), { T, R, K } = M, { fy } = R, { fabric, yN, S } = T, m = 0.001;
  const rough = (x, w, h, k = 1.3) => coarse(x, w, h, '#8fc0c0', '#2f666c', k), linen = (x, w, h, k = 1.1) => { x.fillStyle = WH; x.fillRect(0, 0, w, h); coarse(x, w, h, '#b9b6b4', '#cbc8c4', k); }, pale = { rim: 0.12, line: '#5f6a62', shade: '#cdd2cf', shade2: '#b2bbb6' };
  await K.upper({ low: fy(1.10), xS, base: TL, edge: WH, seam: '#35686c', ink: '16,46,40', cloth: cl, up: 0.030, wide: 0.052, seamLap: 0.004, cut: 0.002, lapel: (x, w, h) => { linen(x, w, h, 0.8); x.fillStyle = NV; x.fillRect(w - 9, 0, 9, h); x.strokeStyle = 'rgba(60,80,70,.55)'; x.lineWidth = 0.9; x.setLineDash([4, 2.8]); x.beginPath(); x.moveTo(w * 0.22, 0); x.lineTo(w * 0.22, h); x.stroke(); x.setLineDash([]); }, draw: (x, b, P) => { const o = P(-xS - 0.02, yN + 0.06); x.save(); x.scale(m, m); x.translate(o[0] / m, o[1] / m); rough(x, 2000 * (xS + 0.03), 560, 1.6); x.restore(); if (b) { x.save(); x.scale(m, m); const p = P(-0.045, fy(1.20)); zhu(x, p[0] / m, p[1] / m, 150, 1, NVD, TLL); x.restore(); } } });
  /* 捲起的袖口露出灰白裡布，再用草繩紮一道；前臂纏布 */
  for (const [d, e, r, mat] of [[0, 0.0150, 0.0085, fabric('roll', { ...pale, map: canvasTex(128, 128, linen, rep) })], [0.013, 0.0128, 0.0062, fabric('roll2', { ...cl, color: NV })]]) T.sleeve(xS + 0.002 + d, xS + 0.033 + d, (v, a) => e + 0.0005 + r * sin(PI * clamp(0.12 + v * 0.80)) + 0.0011 * sin(a * 3 + d * 300), mat, { nv: 6, nu: 22 });
  const wrap = fabric('wrap', { ...pale, map: canvasTex(256, 256, (x, w, h) => { linen(x, w, h); for (let i = -1; i < 6; i++) { x.strokeStyle = 'rgba(80,96,88,.55)'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, (i + 0.1) * h / 5); x.lineTo(w, (i + 1.1) * h / 5); x.stroke(); } }) }); T.sleeve(xh - 0.072, xh + 0.002, (v) => 0.0044 + 0.0012 * sin(v * PI * 5) + 0.0010 * (1 - v), wrap, { nv: 12, nu: 20 }); T.hoop(xh - 0.014, 0.0062, T.gold, { r: [0.0019, 0.0016] }); await rest();
  /* 下裳：前襟兩角掖進腰帶，後頭垂到膝彎；衣角幾竿竹 */
  const rows = M.flare(0.44, 0.004, 0.010);
  await M.skirt('skirt_side', { a0: 0.12, a1: PI + 0.02, y: (u) => 0.455 + 0.36 * smooth(0.46, 0, u) ** 1.25 + 0.010 * sin(u * 8), rows, off: 0.0310, chains: 4, segs: 4, nu: 36, bw: 0, rim: [0, 0, 0], cl, stops: [[0, TL], [0.6, TL], [1, '#3b757b']], pleat: 6, pleatA: 0.24, pleatC: '16,50,44', wm: 600, tw: 1024, lining: fabric('hemin', { ...cl, color: NV, side: GX.FrontSide, map: canvasTex(128, 128, linen, rep) }), art: (x, w, h, P) => { rough(x, w, h, 1.6); for (const [o, t, c] of [[0, 17, WH], [17, 3, NVD]]) { x.strokeStyle = c; x.lineWidth = t; x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(i / 40 * w, h - P(i / 40) - o - t / 2); x.stroke(); } for (const [u, s, d] of [[0.56, 210, 1], [0.66, 150, 1], [0.86, 190, -1]]) zhu(x, w * u, h - 34, s, d, NVD, TLL); } });
  await M.slacks({ ...pale, map: canvasTex(256, 256, (x, w, h) => linen(x, w, h, 1.3), rep) }, { bottom: 0.215, e0: 0.010, e1: 0.018, tie: 0.262, under: 0.08 });
  await M.shoes({ top: 0.300, base: WH, cl: pale, sole: '#cbbf9c', gold: T.gold, slim: [0.92, 1.0, 0.66, 0.80], paint: (x, w, h, Y) => { linen(x, w, h, 1.3); for (let i = 0; i < 6; i++) { const y = Y(0.140 + i * 0.030); x.strokeStyle = 'rgba(80,96,88,.6)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, y + 14); x.lineTo(w / 2, y - 12); x.lineTo(w, y + 14); x.stroke(); } x.fillStyle = NV; x.beginPath(); x.moveTo(0, Y(0.098)); x.quadraticCurveTo(w * 0.30, Y(0.094), w / 2, Y(0.112)); x.quadraticCurveTo(w * 0.70, Y(0.094), w, Y(0.098)); x.lineTo(w, h); x.lineTo(0, h); x.fill(); } });
  const sash = fabric('knot', { ...cl, tint: 'hairband', map: canvasTex(256, 256, (x, w, h) => { x.fillStyle = HB; x.fillRect(0, 0, w, h); coarse(x, w, h, '#8090c0', '#36446f', 1.4); }, rep) });
  await M.waist({ y0: 1.080, y1: 1.158, off: 0.0140, bulge: 0.0026, kick: 0.003, edge: 0, color: HB, cl: { ...cl, tint: 'hairband' }, paint: (x, w, h) => { coarse(x, w * 1, h, '#8090c0', '#36446f', 2.4); M.pleats(x, w, h, 13, 0.20); } });
  await M.tie({ a: -0.62, y: 1.118, g: 0.0240, s: 0.044, mat: sash, rows, center: false, trim: null, tails: [[-0.06, 0.34, 0.0170, 0.050], [0.09, 0.26, 0.0160, 0.052]] });

  /* 那片葉子：平常不在；小動作時由空中飄下來，落進掌心（頭骨的 userData.leaf：0..1 往下飄、1..2 停在掌心、之後收起） */
  { const V = (...p) => new GX.Vector3(...p), leaf = ctx.toon({ name: 'ye_leaf', kind: 'cloth', tint: false, color: '#d8a236', shade: '#c98a50', shade2: '#a8683a', line: '#6a4420', side: GX.DoubleSide }), b = rig.bone('ye_leaf', null, [0, 1.0, 0.3]); b.scale.setScalar(0.0001);
    const L = 0.050, g = kit.shell((u, v) => { const w = 0.0200 * sin(PI * Math.min(1, v * 0.94 + 0.03)) ** 0.75 * (1 - 0.25 * v), x = (2 * u - 1) * w; return V(x, 1.0 + 0.0060 * (abs(2 * u - 1) ** 1.6) + 0.010 * (v - 0.4) ** 2 * 4, 0.3 + (v - 0.5) * 2 * L); }, 6, 9, { thickness: 0.0012 }); rig.add(kit.merge([g, kit.tube(kit.curve([[0, 1.0005, 0.3 - L * 1.45], [0.002, 1.0005, 0.3 - L], [0, 1.001, 0.3 + L * 0.8]]), 0.0014, { segs: 8, radial: 4 })]), leaf, { name: 'ye_leaf', skin: 'ye_leaf', outlineScale: 0.6, lod: 0.1 });
    const p = V(), hq = new GX.Quaternion(), rq = new GX.Quaternion(), e = new GX.Euler(), q = new GX.Quaternion(); rig.updaters.push(() => { const N = rig.map.head.userData, k = N.leaf || 0; N.leaf = 0; if (k <= 0 || k > 2) { b.scale.setScalar(0.0001); return; } const H = rig.map.L_hand; H.localToWorld(p.set(0.070, -0.030, 0.006)); rig.root.worldToLocal(p); const f = max(0, 1 - k); p.x += 0.16 * f * sin(f * 9); p.z += 0.10 * f * cos(f * 7); p.y += 0.62 * f + 0.012; b.position.copy(p); H.getWorldQuaternion(hq); rig.root.getWorldQuaternion(rq).invert(); q.setFromEuler(e.set(0.9 * f * sin(f * 8), 2.2 * f + 0.5, 1.1 * f * cos(f * 9))); b.quaternion.copy(q); void hq; b.scale.setScalar(Math.min(1, k * 8, (2 - k) * 10)); }); }
  void S; void TAU;
}

/* 髮：黑髮全部攏到腦後上方，包進一條麥黃布巾裡，紮一道，兩條帶尾垂在腦後；額前幾綹自己掉下來的 */
const FRONT = { back: true, L: [
  [9, 0.0165, 1, [-0.014, 1.612, 0.002], [-0.022, 1.642, 0.016], [-0.0420, 1.640, 0.0260], [-0.0620, 1.602, 0.0260], [-0.0740, 1.556, 0.0220], [-0.0790, 1.514, 0.0200]],
  [9, 0.0105, 1, [-0.010, 1.611, 0.002], [-0.014, 1.636, 0.016], [-0.0260, 1.628, 0.0260], [-0.0420, 1.592, 0.0270], [-0.0510, 1.556, 0.0225]],
  [9, 0.0145, 1, [0.018, 1.612, 0.002], [0.026, 1.640, 0.016], [0.0460, 1.634, 0.0250], [0.0650, 1.596, 0.0240], [0.0750, 1.552, 0.0205], [0.0780, 1.520, 0.0190]],
  [9, 0.0078, 2, [0.004, 1.611, 0.002], [0.006, 1.640, 0.018], [0.0060, 1.622, 0.0280], [-0.0020, 1.590, 0.0270], [-0.0120, 1.566, 0.0225]],
  [0, 0.0090, 1, [0.0790, 1.590, 0.016, 1], [0.0885, 1.556, 0.012, 1], [0.0875, 1.516, 0.012, 1], [0.0830, 1.482, 0.018, 1]]] };
const KNOT = { opt: { pole: [0, 0.80, -0.60], ring: 0.40 }, under: UNDER.high, build(h, ctx, T) {
  const { V, onAxis, A } = h, { kit } = ctx, { smooth } = kit, prof = kit.ease([[0, 0.0205], [0.14, 0.0225], [0.42, 0.0370], [0.70, 0.0350], [0.90, 0.0190], [1, 0.0004]]);
  T.cloth(kit.grid((u, v) => { const a = u * TAU, k = smooth(0.1, 0.5, v) * smooth(1.02, 0.7, v), r = prof(v) * (1 + 0.075 * k * sin(a * 3 + v * 5) + 0.045 * k * sin(a * 7 - v * 3)); return onAxis(0.002 + 0.060 * v ** 0.9 + 0.004 * k * sin(a * 2 + 1), sin(a) * r, cos(a) * r).add(V(0, -0.010 * v * v, -0.006 * v * v)); }, 26, 14, { closedU: true }), 'head', { line: 0.8 });
  T.wrap(onAxis(0.007), A, 0.0232, { n: 3, step: 0.0052, w: 0.0056 }); const o = onAxis(0.008, 0, -0.024); T.bow(o, [0, 0.10, -1], 0.0260, { tails: 0.02, name: 'bow' });
  for (const [s, l] of [[1, 0.250], [-1, 0.205]]) h.ribbon(`rib${s > 0 ? 'L' : 'R'}`, [o.clone(), o.clone().add(V(0.018 * s, -0.018, -0.022)), o.clone().add(V(0.030 * s, -0.5 * l, -0.036)), o.clone().add(V(0.036 * s, -l, -0.034))], 0.0135, { segs: 4, m: T.band(), sway: 0.25 }); napeFall(h, ctx, 0); } };
const hair = (ctx) => compose(ctx, { id: 'ye_hair', back: KNOT, front: FRONT });
void max;
