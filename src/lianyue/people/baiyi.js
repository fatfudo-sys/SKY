// 白衣女子：林岫的師父。洗舊的白長衫鬆鬆罩著，領口露出梅紅的裡衣；長髮用一根筷子盤住，筷子是隨手拿的。
//   'baiyi:outfit' 衣裳與酒葫蘆、'baiyi:hair' 髮。色槽：a_main 舊白、a_teal 梅紅、a_navy 酒褐、gold 舊銅、hairband 梅紅。葫蘆與筷子是固定色。
//   葫蘆：動作片段寫 carry: 1 時提在右手，其餘動作自動掛回右腰。
import { modes, band, mei, DARK } from '../parts/robe_modes.js';
import { grad, stroke } from '../parts/broider.js';
import { compose, UNDER, napeFall } from '../parts/hair_set.js';
import { thin } from './xuansong.js';

const WH = '#f4f4f1', WD = '#d9ddd6', TL = '#4c9196', TLD = '#2f6670', NV = '#474b6e', { PI, sin, cos, abs, max } = Math, TAU = 2 * PI;
export const build = (ctx) => (ctx.only === 'hair' ? hair(thin(ctx, 1.45)) : outfit(thin(ctx, 1.2)));

async function outfit(ctx) {
  const { kit, form, canvasTex, rest, rig, GX } = ctx, { lerp, ease, smooth } = kit, id = 'by', J = form.joints, xS = J.L_forearm[0] - 0.030, M = await modes(ctx, { id, xEnd: xS + 0.03, ease: 0.0095, sleeveEase: ease([[0, 0.0070], [0.2, 0.0140], [0.42, 0.0180], [1, 0.0180]]) }), { T, R, K } = M, { fy } = R, { fabric, q } = T, wine = { ...DARK, line: '#3a2620' };
  /* 上身：梅紅裡衣高高交到頸根（穿得齊整），外衫的領子鬆鬆敞在外面 */
  await K.upper({ low: fy(1.12), xS, base: WH, edge: TL, seam: '#c3bdb0', ink: '150,130,110', up: 0.034, wide: 0.040, lapel: (x, w, h) => { x.fillStyle = TL; x.fillRect(0, 0, w, h); x.fillStyle = TLD; x.fillRect(w - 7, 0, 7, h); }, draw: (x, b, P) => { x.save(); x.scale(0.001, 0.001); const at = (a, y) => P(a, y).map((v) => v * 1000), r = kit.rng(9); x.strokeStyle = 'rgba(150,130,110,.30)'; x.lineWidth = 1.6; for (let i = 0; i < 26; i++) { const [X, Y] = at((r() - 0.5) * 0.5, T.yW + 0.30 * r()); x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + 20, Y + 18, X + 50 * (r() - 0.2), Y + 60); x.stroke(); } x.restore(); } });
  const V1 = { xo: ease([[fy(1.10), 0.030], [fy(1.26), 0.078], [fy(1.36), T.nx + 0.058], [T.yN + 0.02, T.nx + 0.040]]), y0: 1.10, sleeve: M.x0 + 0.050 };
  await M.vest({ ...V1, off: 0.0135, mat: fabric('coat', { map: canvasTex(256, 256, (x, w, h) => { x.fillStyle = WH; x.fillRect(0, 0, w, h);  }, { repeat: true }) }), uv: (p) => [p[0] / 0.3, p[1] / 0.3], w: 0.050, r: [0.0014, 0.0012], edge: fabric('edge', { map: R.panelArt(128, 512, 50, 240, (x, w, h) => { x.fillStyle = WD; x.fillRect(0, 0, w, h); x.fillStyle = TL; x.fillRect(0, 0, 4, h); x.fillStyle = 'rgba(120,100,80,.25)'; x.fillRect(w * 0.55, 0, 2, h); }) }) });
  await M.wide({ xS, drop: 0.62, sq: 0.42, cuffC: TL, cuffG: TLD, back: 0.060, pic: (x, w, h) => { grad(x, 0, 0, w, h, [[0, WH], [0.7, WH], [1, WD]]); M.pleats(x, w, h, 5, 0.18, '120,104,90'); mei(x, w * 0.42, h * 0.80, 150, 1, NV, TLD, TL); x.fillStyle = TL; x.fillRect(w - 9, 0, 9, h); }, lin: [[0, TL], [1, TL]], len: 0, inner: TL });
  /* 長衫：一片圍成，左襟長、右襟撩起來掖著，露出梅紅的裡裙 */
  const rows = M.flare(0.74, 0.004, -0.004), rowsO = M.flare(1.04, 0.012, 0.000), kn = (a) => 0.68 * smooth(1.7, 0.5, a);
  await M.skirt('skirt_side', { a0: -0.05, a1: 0.72,  y: () => 0.150, rows, amp: 0.008, off: 0.0110, chains: 3, nu: 22, bw: 0, rim: [0, 0, 0], cl: DARK, pleat: 7, pleatA: 0.26, pleatC: '60,16,36', wm: 430, stops: [[0, TL], [0.7, TL], [1, TL]], knee: (u) => kn(u - 0.05), kneeTo: [0.9, 0.7], art: (x, w, h, P) => { band(x, w, h, P, 10, 13, WD, null); } });
  await M.skirt('skirt_outer', { a0: 0.26, a1: PI + 0.02, y: (u) => 0.150 + 0.050 * smooth(0.25, 0, u) + 0.010 * sin(u * 8), knee: (u) => kn(0.26 + u * 2.9), kneeTo: [0.9, 0.7], rows: rowsO, amp: 0.018, off: 0.0500, chains: 5, nu: 40, segs: 5, bw: 0, rim: [0, 0, 0], pleat: 11, pleatA: 0.20, pleatC: '120,104,90', wm: 700, tw: 1024, lining: fabric('hemin', { color: TL, side: GX.FrontSide }), stops: [[0, WH], [0.6, WH], [1, WD]], art: (x, w, h, P) => { mei(x, w * 0.62, h - 260, 330, -1, NV, TLD, TL); mei(x, w * 0.16, h - 170, 210, 1, NV, TLD, TL); band(x, w, h, P, 0, 8, TL, null); x.fillStyle = 'rgba(122,60,60,.30)'; for (const [u, y, r] of [[0.30, 0.42, 12], [0.325, 0.455, 6], [0.28, 0.47, 4]]) { x.beginPath(); x.ellipse(u * w, y * h, r, r * 1.3, 0, 0, 7); x.fill(); } } });
  await M.slacks({ color: WH }, { bottom: 0.150, e1: 0.016 }); await M.shoes({ top: 0.190, base: NV, cl: wine, sole: WD, gold: null });
  /* 腰：酒褐的軟帶隨便繞兩圈，低低繫著，結鬆在左前 */
  await M.waist({ y0: 1.052, y1: 1.128, off: 0.0205, bulge: 0.0060, kick: 0.004, edge: 0, color: NV, cl: wine, paint: (x, w, h) => { for (let i = 0; i < 7; i++) stroke(x, (t) => [t * w, h * (0.10 + i * 0.14) + 13 * sin(t * TAU * 2 + i * 1.3)], 5, i % 2 ? '#343850' : '#5d628c', { n: 50, a: 0.6, b: 0.6, m: 0.1 }); } });
  const rib = M.ribbon('rib', [[0, NV], [1, '#5d628c']], null, null, wine); await M.tie({ a: 0.62, y: 1.086, g: 0.0330, s: 0.052, mat: rib, trim: null, center: false, rows: rowsO, tails: [[0.06, 0.60, 0.0200, 0.066], [-0.10, 0.38, 0.0190, 0.062]] });
  gourd(ctx, fabric, T, R);
  void q;
}

/* 酒葫蘆：上小下大，肚上一枝紅梅；頸上繞著麻繩，塞子一點紅綢。原點在葫蘆的頸 */
function gourd(ctx, fabric, T, R) {
  const { kit, rig, form, canvasTex, GX } = ctx, { smooth } = kit, O = [0, 0, 0], V = (...p) => new GX.Vector3(...p), at = [-0.178, R.fy(1.015), 0.075], own = (n, c, o) => fabric(n, { tint: false, color: c, line: '#4a2a18', ...o }), b = (rig.bone('by_gourd', 'hips', at), rig.map.by_gourd), put = (g, m, o) => { g.translate(...at); rig.add(g, m, { name: 'by_gourd', skin: 'by_gourd', outlineScale: 0.8, lod: 0.6, ...o }); };
  put(kit.lathe([[0.0001, -0.150], [0.016, -0.150], [0.034, -0.142], [0.0500, -0.118], [0.0540, -0.092], [0.0480, -0.062], [0.0300, -0.034], [0.0175, -0.014], [0.0155, 0.000], [0.0195, 0.014], [0.0275, 0.030], [0.0290, 0.044], [0.0235, 0.060], [0.0130, 0.072], [0.0100, 0.082], [0.0100, 0.092]], O, 28), own('gourd', '#ffffff', { spec: '#6a5a40', gloss: 34, shade: '#d5a48c', shade2: '#b37e70', map: canvasTex(1024, 512, (x, w, h) => { grad(x, 0, 0, w, h, [[0, '#c98a45'], [0.45, '#dfa45c'], [1, '#c58440']]); for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(140,80,30,.16)'; x.beginPath(); x.ellipse(w * (0.13 + i * 0.25), h * (0.3 + 0.16 * (i % 3)), 60, 26, 0.4, 0, 7); x.fill(); } for (const u of [0.02, 0.52]) mei(x, w * (u + 0.22), h * 0.66, 210, 1, '#4a2a20', '#8c1f38', '#d6405a'); }) }));
  const ring = (y, r, w) => kit.tube(kit.curve(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU; return [cos(a) * r, y + 0.0016 * sin(a), sin(a) * r]; }), true), w, { segs: 22, radial: 5, closed: true });
  put(kit.merge([ring(0.0045, 0.0185, 0.0030), ring(-0.0010, 0.0180, 0.0030), ring(-0.0065, 0.0185, 0.0028), kit.tube(kit.curve([[0.018, 0.002, 0], [0.034, 0.030, 0.004], [0.030, 0.076, 0.002], [0.010, 0.108, 0], [-0.012, 0.106, 0], [-0.030, 0.074, -0.002], [-0.033, 0.030, -0.004], [-0.018, 0.002, 0]]), 0.0022, { segs: 30, radial: 5 })]), own('hemp', '#8a6a44'));
  put(kit.merge([kit.bead([0, 0.095, 0], 0.0125, 9), kit.tube(kit.curve([[0.017, -0.004, 0.006], [0.026, -0.030, 0.034], [0.030, -0.070, 0.054], [0.028, -0.100, 0.060]]), (t) => 0.0030 + 0.0022 * t, { segs: 10, radial: 5 })]), T.dawnMat('plug', { line: '#4a1626' }));
  const H = rig.map.hips, D = rig.map.R_hand, hq = new GX.Quaternion(), q = new GX.Quaternion(), e = V(), p = V(), h = V(), r0 = rig.rest.hips, wr = form.joints.L_hand, up = V(0, 1, 0), side = V(), M4 = new GX.Matrix4(), Y = V(), Z = V(), X = V(), F = ['index', 'middle', 'ring', 'pinky'].map((f) => [1, 2, 3].map((i) => rig.map[`R_${f}${i}`])); let k = null, sw = 0; void wr;
  rig.updaters.push((dt) => { const want = rig.carry && !rig.palms ? 1 : 0; k = k === null || !dt ? want : k + (want - k) * (1 - Math.exp(-dt * 9)); const s = smooth(0, 1, k); H.getWorldQuaternion(hq); e.set(0, 0, 1).applyQuaternion(hq); q.setFromAxisAngle(up, Math.atan2(e.x, e.z)); hq.invert().multiply(q); // 掛著：直立
    h.set(at[0] - r0.x, at[1] - r0.y, at[2] - r0.z); H.worldToLocal(D.localToWorld(p.set(-0.070, -0.024, 0.002))); sw += (p.x + p.z - sw) * 0.2;
    /* 拿著：四指扣著頸，葫蘆的上下跟著拳眼的方向 */ H.worldToLocal(D.localToWorld(Y.set(-0.070, -0.024, 0.102))).sub(p).normalize(); H.worldToLocal(D.localToWorld(X.set(-0.170, -0.024, 0.002))).sub(p).normalize(); Z.crossVectors(X, Y).normalize(); X.crossVectors(Y, Z); M4.makeBasis(X, Y, Z); q.setFromRotationMatrix(M4);
    b.position.lerpVectors(h, p, s); b.quaternion.copy(hq).slerp(q, s); if (k > 0.5) F.forEach((f, i) => { const z = [0.60, 0.72, 0.80, 0.86][i], y = [0.78, 0.86, 0.92, 0.94][i]; f[0].rotation.set(0, 0, z); f[1].rotation.set(0, 0, y); f[2].rotation.set(0, 0, y * 0.7); }); }); void side;
}

/* 髮：鬆鬆盤在腦後偏右的一大團，一根筷子斜插著，髮尾翹在外面；前額散下幾縷長的 */
const COIL = { opt: { pole: [-0.10, 0.60, -0.79], ring: 0.42, tip: 0.3 }, under: UNDER.high, build(h, ctx, T) { const { V, onAxis, A } = h, k = ctx.kit, c = onAxis(0.018), X = V(1, 0, 0).addScaledVector(A, -A.x).normalize(), W = A.clone().cross(X), P = (a, r, o) => c.clone().addScaledVector(X, cos(a) * r).addScaledVector(W, sin(a) * r).addScaledVector(A, o);
  T.ball(c.clone().addScaledVector(A, 0.004), A, 0.0400, { m: 7, tw: 1.5, flat: 0.72 }); T.hank(Array.from({ length: 14 }, (_, i) => P(0.6 + i / 13 * 6.0, 0.0350, 0.004 + 0.010 * sin(i / 13 * 4))), (v) => 0.0215 * k.lerp(1, 0.5, k.smooth(0.7, 1, v)), { m: 4, tw: 3.0, up: A, nv: 38 });
  for (const [a, l, w, up] of [[1.0, 0.085, 0.0085, 0.6], [1.35, 0.070, 0.0062, 0.9], [2.5, 0.060, 0.0050, 0.4], [-0.5, 0.055, 0.0045, 0.3]]) h.lockF([P(a, 0.018, 0.026), P(a, 0.040, 0.040), P(a, 0.040 + l * 0.5, 0.034 + 0.02 * up), P(a + 0.2, 0.040 + l * 0.85, 0.020), P(a + 0.35, 0.042 + l, -0.006)], w, { root: 0.4, peak: 0.4, pw: 0.9, nu: 4, nv: 16, puff: 0.0042, out: () => [A.x, A.y + 0.4, A.z] });
  /* 筷子：上方下圓，竹節色，頭上一截暗紅漆 */
  const a = P(2.45, 0.150, 0.036), b = P(2.45 + PI, 0.112, 0.004), m = ctx.toon({ name: 'by_stick', kind: 'cloth', tint: false, color: '#ffffff', line: '#3a1c14', shade: '#cfa39a', shade2: '#aa7f7c', map: ctx.canvasTex(16, 256, (x, w, hh) => grad(x, 0, 0, w, hh, [[0, '#a8263a'], [0.22, '#a8263a'], [0.225, '#f2cf86'], [1, '#e8c184']])) }); h.put(k.tube(k.curve([a, a.clone().lerp(b, 0.5), b]), (t) => k.lerp(0.0050, 0.0032, t), { segs: 12, radial: 4, up: [0, 1, 0] }), 'head', { mat: m, outlineScale: 0.8 });
  napeFall(h, ctx, 0); } };
const FRONT = { back: false, temple: 1, L: [
  [9, 0.0190, 0, [-0.012, 1.614, 0.005], [0.010, 1.650, 0.020], [0.040, 1.640, 0.028], [0.0720, 1.600, 0.027], [0.0900, 1.556, 0.028, 1], [0.0960, 1.510, 0.024, 1], [0.0890, 1.462, 0.030, 1]],
  [9, 0.0140, 1, [-0.010, 1.610, 0.004], [0.010, 1.638, 0.021], [0.034, 1.614, 0.028], [0.0580, 1.576, 0.0255], [0.0740, 1.540, 0.0200], [0.0800, 1.505, 0.0190]],
  [9, 0.0042, 2, [-0.010, 1.608, 0.004], [-0.018, 1.630, 0.021], [-0.026, 1.604, 0.029], [-0.0300, 1.574, 0.0280], [-0.0250, 1.546, 0.0250], [-0.0320, 1.524, 0.0220]],
  [9, 0.0180, 0, [-0.016, 1.613, 0.005], [-0.038, 1.648, 0.020], [-0.064, 1.628, 0.0260], [-0.0850, 1.586, 0.0230], [-0.0960, 1.540, 0.026, 1], [-0.0940, 1.494, 0.026, 1]],
  [9, 0.0110, 1, [-0.014, 1.610, 0.004], [-0.030, 1.634, 0.020], [-0.050, 1.606, 0.0265], [-0.0680, 1.568, 0.0235], [-0.0770, 1.534, 0.0200], [-0.0740, 1.508, 0.0190]]],
  fall: [[1, { w: 0.0090, y1: 1.180, curl: 0.010 }], [-1, { w: 0.0070, y1: 1.300, curl: 0.010 }]] };
const hair = (ctx) => compose(ctx, { id: 'by_hair', back: COIL, front: FRONT });
