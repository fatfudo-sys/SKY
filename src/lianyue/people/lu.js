// 陸星河：青雲御劍宗首徒。一條筆直的夜藍，沒有任何飾物；星星藏在袍子裡面，走動時才看得見。胸前露出一角絲帕，包著一枚借來的銅錢。
//   'lu:outfit' 夜藍直袍（襯裡是星圖）與絲帕、'lu:bare' 還沒借錢的時候（沒有絲帕）、'lu:hair' 墨藍長髮半束。
//   色槽：a_navy 夜藍、a_main 白、a_teal 深夜藍、gold 銀、hairband 白帶。星圖、絲帕、銅錢是固定色。
import { modes, DARK } from '../parts/robe_modes.js';
import { grad } from '../parts/broider.js';
import { compose, BACKS } from '../parts/hair_set.js';
import { behindEar } from '../parts/hair_men.js';
import { thin } from './xuansong.js';

const WH = '#f4f4f1', TL = '#4c9196', NV = '#474b6e', NVD = '#343850', G = '#d8b77a', { PI, sin, cos, abs, max, min } = Math;
export const build = (ctx) => (ctx.only === 'hair' ? hair(thin(ctx, 1.1)) : robe(thin(ctx, 1.05), ctx.only !== 'bare'));

/** 一顆星：n 芒的亮點，r 半徑 */
const star = (x, u, v, r, c, n = 4) => { x.fillStyle = c; x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * PI, q = i % 2 ? r * 0.26 : r; x.lineTo(u + sin(a) * q, v - cos(a) * q); } x.fill(); };
/** 星圖：北斗與幾座小星宿，連著細線；一道銀河斜斜過去。公釐 */
const MAP = [[[60, 250], [104, 292], [150, 308], [205, 330], [222, 392], [290, 404], [300, 340], [205, 330]], [[330, 560], [388, 520], [440, 566], [420, 640], [352, 636], [330, 560]], [[70, 600], [120, 560], [176, 590], [226, 552], [280, 600]], [[380, 250], [430, 300], [484, 270], [520, 330]], [[90, 790], [160, 760], [214, 806], [170, 860], [96, 850], [90, 790]], [[300, 780], [360, 820], [430, 790], [500, 830], [540, 770]]];
const heaven = (rng) => (x, w, h) => {
  grad(x, 0, 0, w, h, [[0, '#101a44'], [0.45, '#1b2b6a'], [1, '#2a3f8e']]); const kx = w / 580, ky = h / 900;
  for (let i = 0; i < 46; i++) { const t = rng(), u = w * (t + 0.20 * (rng() - 0.5)), v = h * (0.98 - 0.86 * t + 0.16 * (rng() - 0.5)), r = 26 + 46 * rng(), g = x.createRadialGradient(u, v, 0, u, v, r); g.addColorStop(0, 'rgba(150,176,236,.20)'); g.addColorStop(1, 'rgba(150,176,236,0)'); x.fillStyle = g; x.fillRect(u - r, v - r, 2 * r, 2 * r); }
  for (let i = 0; i < 190; i++) { x.fillStyle = i % 5 ? 'rgba(214,226,255,.85)' : '#ffe9b0'; const r = 0.9 + 1.7 * rng() ** 2; x.beginPath(); x.arc(rng() * w, rng() * h, r, 0, 7); x.fill(); }
  for (const L of MAP) { x.strokeStyle = 'rgba(206,220,255,.72)'; x.lineWidth = 1.9; x.beginPath(); L.forEach(([u, v], i) => (i ? x.lineTo(u * kx, v * ky) : x.moveTo(u * kx, v * ky))); x.stroke(); L.forEach(([u, v], i) => star(x, u * kx, v * ky, 12 + 6 * (i * 7 % 3), i % 3 ? '#ffffff' : '#ffe6a4')); } };

async function robe(ctx, silk) {
  const { kit, form, canvasTex, rest, rig, GX, anat } = ctx, { lerp, smooth, ease } = kit, id = 'lu', J = form.joints, xh = J.L_hand[0], xS = xh - 0.030 - 0.016, V = (x, y, z) => new GX.Vector3(x, y, z), cl = DARK;
  const M = await modes(ctx, { id, sleeveEase: ease([[0, 0.0052], [0.35, 0.0100], [0.7, 0.0125], [1, 0.0135]]), xEnd: xS + 0.03, ease: 0.0072, metal: ctx.toon({ name: 'lu_silver', kind: 'metal', tint: 'gold', color: G }) }), { T, R, K } = M, { fy } = R, { fabric, yN, yW } = T;
  /* 上身：領面與衣身同色，只有內緣一線白、外緣一線銀；兩條縫線由肩直落到腰 */
  await K.upper({ low: fy(1.10), xS, base: NV, edge: WH, seam: NVD, ink: '12,16,44', cloth: cl, up: 0.044, wide: 0.046, seamLap: 0.004, cut: 0.002, lapel: (x, w, h) => { x.fillStyle = NVD; x.fillRect(0, 0, w, h); x.fillStyle = WH; x.fillRect(0, 0, 8, h); x.fillStyle = G; x.fillRect(w - 8, 0, 2.2, h); }, draw: (x, b, P) => { x.fillStyle = 'rgba(14,18,46,.55)'; for (const s of [1, -1]) { const p = P(0.070 * s, yN - 0.03), q = P(0.070 * s, yW); x.fillRect(p[0] - 0.0009, p[1], 0.0018, q[1] - p[1]); } } });
  T.sleeve(xS - 0.004, xS + 0.034, (v) => 0.0165 + 0.0062 * sin(PI * (0.12 + v * 0.80)), fabric('hem', { ...cl, map: canvasTex(64, 128, (x, w, h) => { x.fillStyle = NVD; x.fillRect(0, 0, w, h); x.fillStyle = G; x.fillRect(0, h * 0.86, w, h * 0.06); x.fillRect(0, h * 0.10, w, h * 0.06); }) }), { nv: 5, nu: 22, lod: 0.1 }); T.sleeve(xS - 0.012, xh - 0.004, (v) => 0.0078 - 0.0022 * v, fabric('cuff', { color: WH, ...K.wl }), { nv: 4, nu: 20 }); await rest();

  /* 長襬：左右兩幅由腰直落到踝，正中與背後都開到腰下；襯裡是整張星圖 */
  const rows = M.flare(0.52, 0.004, 0.012), sky = fabric('sky', { tint: false, side: GX.FrontSide, map: R.panelArt(1024, 1024, 580, 900, heaven(kit.rng(17))), shade: '#dfe4ff', shade2: '#cdd5fb', recv: 0.10, rim: 0, spec: '#000000', soft: 0.2 });
  const F = await M.skirt('skirt_side', { a0: 0.10, a1: PI, shape: (u, v) => lerp(lerp(0.075, 0.66, smooth(0.04, 1, v)), PI - lerp(0, 0.24, smooth(0.25, 1, v)), u), y: () => 0.120, rows, amp: 0.006, off: 0.0270, chains: 5, segs: 5, nu: 40, bw: 0, rim: [0, 0, 0], cl, stops: [[0, NV], [0.7, NV], [1, NVD]], pleat: 5, pleatA: 0.22, pleatC: '10,14,44', wm: 620, lining: sky, opt: { stiffness: 0.15, damping: 0.13, wind: 0.9 }, art: (x, w, h) => { x.fillStyle = 'rgba(14,18,46,.55)'; x.fillRect(w * 0.18, 0, 1.8, h); x.fillStyle = G; x.fillRect(9, 0, 2.4, h); x.fillRect(w - 11, 0, 2.4, h); x.fillRect(9, h - 12, w - 20, 2.4); x.fillRect(9, h - 30, w - 20, 7); } });
  /* 會閃的星：釘在襯裡上的四芒亮片，一叢一根骨，走得越快閃得越勤 */
  { const gl = ctx.toon({ name: 'lu_glint', kind: 'silk', tint: false, color: '#ffffff', emissive: '#aebcf0', side: GX.DoubleSide, recv: 0, rim: 0, spec: '#000000' }), B = []; let n = 0;
    for (const [sd, P] of [['L', F.L], ['R', F.R]]) for (const [u, v, r] of [[0.10, 0.80, 0.0200], [0.24, 0.62, 0.0150], [0.40, 0.86, 0.0190], [0.62, 0.72, 0.0210], [0.80, 0.86, 0.0200], [0.86, 0.60, 0.0160]]) {
      const uu = sd === 'L' ? u : 1 - u, p = V(...P.at(uu, v, -0.0080)), a = V(...P.at(uu + 0.02, v, -0.0080)).sub(p), b = V(...P.at(uu, v + 0.02, -0.0080)).sub(p), N = a.cross(b).normalize(); if (N.x * p.x + N.z * (p.z + 0.01) > 0) N.multiplyScalar(-1);
      const bone = `lu_g${n++}`; rig.bone(bone, P.skinUV(uu, v, [p.x, p.y, p.z])[0][0], [p.x, p.y, p.z]); B.push(rig.map[bone]); const g = kit.plate(Array.from({ length: 8 }, (_, i) => { const q = i % 2 ? r * 0.17 : r; return [sin(i / 4 * PI) * q * (i % 4 ? 0.8 : 1), cos(i / 4 * PI) * q]; }), 0.0016, 0.0002); rig.add(kit.place(g, [p.x, p.y, p.z], [N.x, N.y, N.z]), gl, { name: 'lu_glint', skin: bone, outline: false, cast: false, lod: 0.05 }); }
    const last = V(), now = V(); let t = 0, k = 0; rig.updaters.push((dt) => { now.setFromMatrixPosition(rig.map.hips.matrixWorld); if (dt > 0 && last.lengthSq()) k += (min(1, now.distanceTo(last) / dt / 1.2) - k) * min(1, dt * 3); last.copy(now); t += dt * (0.55 + 1.3 * k); B.forEach((b, i) => { const s = max(0, sin(t * 2.1 + i * 2.4 + (i % 3))) ** 3; b.scale.setScalar(0.12 + (0.62 + 0.55 * k) * s); }); }); } await rest();
  await M.slacks({ ...K.wl, color: WH, line: '#5d668c', shade: '#c9d1e8', shade2: '#aab4d6' }, { bottom: 0.34, e1: 0.010, under: 0.06 }); await M.shoes({ top: 0.420, base: NVD, sole: WH, cl, gold: null, slim: [0.94, 1.0, 0.62, 0.74], paint: (x, w, h, Y) => { x.fillStyle = WH; x.fillRect(0, Y(0.43), w, Y(0.385) - Y(0.43)); } });
  await M.waist({ y0: 1.080, y1: 1.160, off: 0.0130, bulge: 0.0012, kick: 0.001, edge: 0, color: WH, cl: {}, paint: (x, w, h) => { x.fillStyle = 'rgba(120,130,170,.35)'; for (const v of [0.30, 0.62]) x.fillRect(0, h * v, w, 5); } });
  if (!silk) return;

  /* 絲帕：斜斜塞在左襟裡，露出兩個角，中間鼓著一枚銅錢；帕子裂開的地方看得見錢邊 */
  const torso = anat.torsoSDF, lay = (x, y, o) => { const h = anat.hitFront(x, y, o, torso); return h ? h.p : [x, y, 0.09]; }, c = [0.066, yN - 0.150], skin = (p) => T.W(p), at = (P, o) => (u, v) => { const a = P[0], q = P[1], b = P[2], X = lerp(lerp(a[0], q[0], u), b[0], v), Y = lerp(lerp(a[1], q[1], u), b[1], v); return V(...lay(c[0] + X, c[1] + Y, o + 0.0050 * sin(PI * min(1, v * 1.1)) * sin(PI * u) + 0.0012 * sin(u * 11 + v * 4))); };
  const cloth = fabric('silk', { tint: false, line: '#6a6f94', shade: '#cfd6ee', shade2: '#b7c0e0', map: canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#fbfcff'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(150,170,220,.35)'; x.fillRect(0, 0, w, 6); }) });
  for (const [P, o] of [[[[-0.044, 0.002], [0.044, -0.004], [-0.004, 0.056]], 0.0165], [[[-0.044, 0.002], [-0.002, -0.052], [0.006, 0.008]], 0.0190], [[[0.044, -0.004], [-0.002, -0.052], [-0.006, 0.004]], 0.0215]]) rig.add(kit.shell(at(P, o), 8, 8, { thickness: 0.0014 }), cloth, { name: 'lu_silk', skin, outlineScale: 0.6, lod: 0.6 });
  { const p = lay(c[0], c[1] + 0.012, 0.0262), q = lay(c[0], c[1] + 0.028, 0.0262), z = lay(c[0] + 0.012, c[1] + 0.012, 0.0262), n = V(z[0] - p[0], z[1] - p[1], z[2] - p[2]).cross(V(q[0] - p[0], q[1] - p[1], q[2] - p[2])).normalize(), N = [n.x, n.y, abs(n.z)], coin = ctx.toon({ name: 'lu_coin', kind: 'metal', tint: false, color: '#c9973f' }), ringOf = (r, w) => kit.tube(kit.curve(Array.from({ length: 16 }, (_, i) => V(cos(i / 8 * PI) * r, sin(i / 8 * PI) * r, 0)), true), [w, 0.0014], { segs: 20, radial: 5, closed: true, up: [0, 0, 1] }), sq = kit.tube(kit.curve([[-1, -1], [-1, 1], [1, 1], [1, -1]].flatMap(([a, b], i, L) => { const [e, f] = L[(i + 1) % 4]; return [0, 0.33, 0.66].map((t) => V(lerp(a, e, t) * 0.0036, lerp(b, f, t) * 0.0036, 0)); }), true), 0.0009, { segs: 20, radial: 4, closed: true });
    rig.add(kit.merge([kit.place(ringOf(0.0128, 0.0018), p, N), kit.place(kit.xf(ringOf(0.0084, 0.0042), { p: [0, 0, -0.0006] }), p, N), kit.place(kit.xf(sq, { p: [0, 0, 0.0010] }), p, N)]), coin, { name: 'lu_coin', skin, outlineScale: 0.4, lod: 0.3 }); }
  void TL;
}

/* 髮：墨藍。中分兩道，左右一模一樣；上半束起，用一條素白的帶子，沒有冠、沒有簪 */
const L0 = BACKS.b_half, BACK = { ...L0, build(h, ctx, T) { const { onAxis, A, V } = h; behindEar(h); T.flow({ y1: 0.850, top: 1.670, flare: 0.05, wide: 0.98, wave: 0, notch: 0.030, tips: [0.02, 0.022, 0.02, 0.03], hook: 0.08, wisps: 0, tuck: 0.12 }); T.ball(onAxis(0.012), A, 0.0220, { m: 6, tw: 1.2, flat: 0.72 }); T.wrap(onAxis(0.004), A, 0.0215, { n: 4, step: 0.0046, w: 0.0050 });
  for (const s of [1, -1]) h.ribbon(`rib${s > 0 ? 'L' : 'R'}`, [onAxis(0.004, 0.008 * s, -0.020), V(0.013 * s, 1.640, -0.128), V(0.015 * s, 1.540, -0.142), V(0.015 * s, 1.360, -0.150)], 0.0085, { segs: 4, m: T.band(), sway: 0.15 }); } };
const FRONT = { back: true, temple: 1, sweep: { o: 0.0120, end: 0.0130 }, L: [
  [0, 0.0150, 0, [0.001, 1.612, 0.006], [0.018, 1.643, 0.018], [0.048, 1.634, 0.0230], [0.0760, 1.598, 0.0200], [0.0905, 1.558, 0.016, 1], [0.0920, 1.515, 0.010, 1], [0.0885, 1.472, 0.014, 1]],
  [0, 0.0092, 1, [0.001, 1.608, 0.005], [0.014, 1.630, 0.0180], [0.038, 1.616, 0.0250], [0.0640, 1.584, 0.0220], [0.0800, 1.553, 0.0190], [0.0870, 1.530, 0.024, 1]]],
fall: [[1, { w: 0.0100, y1: 1.330, curl: 0 }], [-1, { w: 0.0100, y1: 1.330, curl: 0 }]] };
const hair = (ctx) => compose(ctx, { id: 'lu_hair', back: BACK, front: FRONT });
