// 玄松長老：歪向一側的老松。松綠大袖長衫罩著灰袍，肩上一領松針蓑披；白長髮只夠挽一個小髻，插一截帶針的松枝。
//   'xuansong:outfit' 衣裳與拂塵、'xuansong:hair' 髮。色槽：a_main 灰、a_teal 松綠、a_navy 樹皮褐、gold 舊銅。松枝、松針、馬尾是固定色。
//   拂塵：柄是一截帶節的松枝，握在右手（有骨鏈，會垂會甩）；手指由這裡握住。合掌、對掌的動作（rig.palms）自動收起。
import { modes, band, song, lapel, DARK } from '../parts/robe_modes.js';
import { grad, stroke } from '../parts/broider.js';
import { compose, BACKS } from '../parts/hair_set.js';

const WH = '#f4f4f1', TL = '#4c9196', TLD = '#2f6670', TLL = '#a9cfcd', NV = '#474b6e', NVD = '#343850', G = '#d8b77a', { PI, sin, cos, abs, max } = Math, TAU = 2 * PI;
/** 束數與布片多：收合時放寬 k 倍，細緻度低的時候才不超過預算 */
export const thin = (ctx, k) => { const rig = Object.create(ctx.rig); rig.add = (g, m, o = {}) => ctx.rig.add(g, m, { ...o, lod: (o.lod ?? 1) * k }); return { ...ctx, rig }; };
export const build = (ctx) => (ctx.only === 'hair' ? hair(thin(ctx, 1.55)) : outfit(thin(ctx, 1.32)));
/** 一直握著東西的手：四指與拇指收攏。S 哪一手；on() 為真時才握 */
export const fist = (rig, S, on = () => true) => { const s = S === 'R' ? 1 : -1, F = ['index', 'middle', 'ring', 'pinky'].map((f) => [1, 2, 3].map((i) => rig.map[`${S}_${f}${i}`])), T = [1, 2, 3].map((i) => rig.map[`${S}_thumb${i}`]); rig.updaters.push(() => { if (rig.palms || !on()) return; F.forEach((f, i) => { const z = [0.66, 0.92, 1.04, 1.12][i], y = [0.86, 1.05, 1.12, 1.12][i]; f[0].rotation.set(0, 0, s * z); f[1].rotation.set(0, 0, s * y); f[2].rotation.set(0, 0, s * y * 0.7); }); T[0].rotation.set(0.42, -0.20 * s, 0.08 * s); T[1].rotation.set(0.06, -0.20 * s, 0.06 * s); T[2].rotation.set(0.06, -0.22 * s, 0.05 * s); }); };
/** 一叢松針：由 p 朝 d 張開的 n 根細錐 */
export const needles = (kit, p, d, l, n, k = 0.75, w = 0.0011) => { const V = kit.v3(d).normalize(), X = kit.v3([abs(V.y) > 0.9 ? 1 : 0, abs(V.y) > 0.9 ? 0 : 1, 0]).cross(V).normalize(), Y = V.clone().cross(X), P = kit.v3(p); return kit.merge(Array.from({ length: n }, (_, i) => { const a = i * 2.4, r = k * Math.sqrt((i + 0.5) / n), e = V.clone().addScaledVector(X, cos(a) * r).addScaledVector(Y, sin(a) * r).normalize().multiplyScalar(l * (0.8 + 0.2 * sin(i * 5.1))); return kit.tube(kit.curve([P, P.clone().addScaledVector(e, 0.55), P.clone().add(e).add(kit.v3([0, -l * 0.05, 0]))]), (t) => w * (1.15 - t), { segs: 3, radial: 3, cap: false }); })); };

/** 樹皮：一塊塊直裂的鱗片 */
const bark = (x, w, h, a, c, n = 16) => { x.save(); x.globalAlpha = a; for (let i = 0; i < n; i++) for (let j = 0; j < n * h / w; j++) { const s = w / n, X = (i + 0.5 * (j % 2)) * s, Y = j * s * 1.5; stroke(x, (t) => [X + s * 0.42 * sin(t * 3 + i * 1.7 + j), Y + s * 1.5 * t], s * 0.10, c, { a: 0.4, b: 0.4, n: 8 }); } x.restore(); };

async function outfit(ctx) {
  const { kit, form, canvasTex, rest, rig, GX } = ctx, { lerp, ease } = kit, J = form.joints, id = 'xs', xS = J.L_forearm[0] - 0.045, V = (x, y, z) => new GX.Vector3(x, y, z);
  const M = await modes(ctx, { id, xEnd: xS + 0.03, sleeveEase: ease([[0, 0.0055], [0.2, 0.0115], [0.42, 0.0150], [1, 0.0150]]) }), { T, R, K } = M, { fy } = R, { fabric, q } = T, raw = (n, c, o) => fabric(n, { tint: false, color: c, rim: 0.1, line: '#2a261f', shade: '#bfb9b0', shade2: '#97948f', ...o });
  await K.upper({ low: fy(1.16), xS, base: TL, edge: WH, seam: TLD, ink: '20,50,56', cloth: DARK, up: 0.040, wide: 0.054, lapel: (x, w, h) => { lapel(NV, G, TLL, WH, true)(x, w, h); bark(x, w, h, 0.5, NVD, 4); } });
  /* 大袖：灰裡、樹皮褐寬緣，袖上一枝斜松 */
  await M.wide({ xS, drop: 0.60, sq: 0.70, cl: DARK, cuffC: TL, pic: (x, w, h) => { grad(x, 0, 0, w, h, [[0, TL], [0.6, TL], [1, TL]]); M.pleats(x, w, h, 4, 0.22, '16,40,46'); song(x, w * 0.40, h * 0.80, 150, 1, TLL, TLD); x.fillStyle = NV; x.fillRect(w - 44, 0, 44, h); x.fillStyle = G; x.fillRect(w - 47, 0, 2, h); }, lin: [[0, WH], [1, '#cfdcdb']], len: 0, inner: WH });
  const rows = M.flare(0.56, 0, 0.012), rowsO = M.flare(0.80, 0.006, 0.010);
  await M.skirt('skirt_side', { a0: -0.05, a1: 0.60, y: () => 0.170, rows, amp: 0.008, off: 0.0165, chains: 3, nu: 18, bw: 0, rim: [0, 0, 0], pleat: 5, pleatA: 0.22, wm: 330, stops: [[0, WH], [0.7, WH], [1, '#cfd6d4']], knee: (u) => 0.65 * max(0, 1 - u * 1.8), kneeTo: [0.9, 0.7], art: (x, w, h, P) => { band(x, w, h, P, 0, 26, NV); band(x, w, h, P, 32, 35, TL); } });
  await M.skirt('skirt_outer', { a0: 0.34, a1: PI + 0.02, y: (u) => 0.215 - 0.020 * u, knee: (u) => 0.65 * max(0, 1 - u * 1.8), kneeTo: [0.9, 0.7], rows: rowsO, amp: 0.012, off: 0.0420, chains: 4, nu: 38, segs: 5, bw: 0, rim: [0, 0, 0], cl: DARK, pleat: 8, pleatA: 0.26, pleatC: '16,40,46', wm: 640, tw: 1024, stops: [[0, TL], [0.6, TL], [1, TL]], art: (x, w, h, P) => { band(x, w, h, P, 0, 40, NV, null); bark(x, w, h, 0.10, WH, 24); band(x, w, h, P, 44, 47, G, null); song(x, w * 0.30, h - 210, 250, 1, TLL, WH); song(x, w * 0.72, h - 300, 300, -1, TLL, WH); x.fillStyle = NV; x.fillRect(0, 0, 34, h); x.fillStyle = G; x.fillRect(36, 0, 2, h); } });
  await M.slacks({ ...DARK, color: '#8d8f8a' }, { bottom: 0.150, e1: 0.013 });
  await M.shoes({ top: 0.205, base: NV, cl: DARK, sole: '#cfc7b4', gold: null, paint: (x, w, h, Y) => { x.fillStyle = WH; x.fillRect(0, 0, w, Y(0.115)); bark(x, w, h, 0.35, NVD, 8); } });
  /* 腰：樹皮褐寬帶、草繩；前面兩條長短不一的灰帶 */
  await M.waist({ y0: 1.084, y1: 1.158, off: 0.0125, color: NV, cl: DARK, edge: 0, paint: (x, w, h) => bark(x, w, h, 0.7, NVD, 34) });
  const rope = raw('rope', '#a08a62'); for (const d of [0.008, -0.008]) T.beltCord(fy(1.122) + d, 0.0215, [0.0042, 0.0036], rope, { tilt: d * 1.2 }); const rib = M.ribbon('tail', [[0, WH], [1, '#cfd6d4']], NV); await M.tie({ a: -0.30, y: 1.120, g: 0.0250, s: 0.036, mat: rib, trim: null, center: false, rows, tails: [[0.05, 0.56, 0.0150, 0.058], [-0.10, 0.40, 0.0140, 0.056]] });
  /* 松針蓑披：由頸往外三層，邊緣參差；右肩長、左肩短，像被風吹歪的樹冠 */
  const pr = raw('needle', '#ffffff', { line: '#1f2f22', shade: '#a9bcae', shade2: '#7f968a', map: canvasTex(1024, 512, (x, w, h) => { x.fillStyle = '#3c5a40'; x.fillRect(0, 0, w, h); const r = kit.rng(7); for (let l = 0; l < 4; l++) for (let i = 0; i < 230; i++) { const X = r() * w, Y = h * (0.10 + l * 0.22 + 0.06 * r()), a = (r() - 0.5) * 0.9; stroke(x, (t) => [X + sin(a) * h * 0.30 * t, Y + cos(a) * h * 0.30 * t], 2.6, ['#2c4531', '#587a55', '#466a49', '#7a9668'][(i + l) % 4], { a: 0.8, b: 0.1, n: 4, m: 0.1 }); } }) });
  for (const [k, o] of [[1, 0.0105], [0.62, 0.0150]]) { const r = (t, p) => { const s = p ? p[0] / 0.13 : 0, z = t * 46 + (s > 0 ? 1.3 : 0); return k * q * (0.225 - 0.045 * s) * (1 + 0.075 * abs((z % 2) - 1) + 0.05 * abs((z * 0.37 % 2) - 1)); }; r.max = 0.27 * k; M.collarPiece(r, pr, { off: o, open: (y) => 0.030 + 0.28 * max(0, T.yN - 0.02 - y), trim: null }); await rest(); }
  whisk(ctx, raw); fist(rig, 'R');
}

/* 拂塵：松枝柄（四個節、兩根斷枝、一叢針），馬尾由枝頭翻過來垂到膝 */
function whisk(ctx, raw) {
  const { rig, kit, form, canvasTex, GX } = ctx, { lerp, smooth } = kit, W = form.joints.L_hand, c = [-W[0] - 0.066, W[1] - 0.026, W[2] + 0.006], { PI, sin, cos, abs } = Math, TAU = 2 * PI, P = (x, y, z) => [c[0] + x, c[1] + y, c[2] + z], wood = raw('twig', '#7a5a3e', { spec: '#1c1814' });
  rig.bone('xs_whisk', 'R_hand', c); const at = (g, m, o) => rig.add(g, m, { name: 'xs_whisk', skin: 'xs_whisk', outlineScale: 0.7, lod: 0.6, ...o });
  const knot = (t) => [0.10, 0.36, 0.60, 0.86].reduce((s, k) => s + Math.exp(-(((t - k) / 0.028) ** 2)), 0), h = [P(-0.004, -0.002, -0.155), P(0.003, 0.002, -0.085), P(0, 0, 0), P(-0.003, 0.002, 0.060), P(0.004, 0.004, 0.130), P(0, 0.002, 0.185)];
  at(kit.merge([kit.tube(kit.curve(h), (t) => 0.0076 + 0.0052 * knot(t) + 0.0012 * sin(t * 40), { segs: 44, radial: 8 }), kit.tube(kit.curve([P(0.002, 0.004, 0.092), P(0.016, 0.018, 0.108), P(0.021, 0.030, 0.128)]), (t) => 0.0052 - 0.002 * t, { segs: 7, radial: 6 }), kit.tube(kit.curve([P(-0.002, 0, -0.098), P(-0.015, 0.009, -0.112), P(-0.022, 0.013, -0.128)]), (t) => 0.0046 - 0.002 * t, { segs: 6, radial: 6 })]), wood);
  at(kit.merge([needles(kit, P(0.021, 0.030, 0.126), [0.5, 0.6, 0.6], 0.052, 22), needles(kit, P(-0.022, 0.013, -0.127), [-0.6, 0.3, -0.7], 0.030, 10)]), raw('pine', '#4f7a4c', { side: GX.DoubleSide }), { outlineScale: 0.25 });
  const L = [[0, 0.004, 0.182], [0, 0.016, 0.206], [0, 0.040, 0.204], [0, 0.054, 0.150], [0, 0.058, 0.060], [0, 0.058, -0.040], [0, 0.056, -0.140], [0, 0.054, -0.235]], cv = kit.curve(L.map((p) => P(...p))), ch = rig.chain('acc_xswhisk', 'xs_whisk', Array.from({ length: 8 }, (_, i) => cv(i / 7).toArray()), { like: 'acc_whisk', stiffness: 0.03, damping: 0.16, radius: 0.012, gravity: 1.5, wind: 0.5 });
  const mane = raw('mane', '#ffffff', { line: '#77736a', shade: '#cfcbc6', shade2: '#a9a7a8', side: GX.DoubleSide, map: canvasTex(256, 512, (x, w, h) => { x.fillStyle = '#efebdf'; x.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { x.fillStyle = i % 3 ? 'rgba(150,142,126,.34)' : 'rgba(255,255,255,.8)'; x.fillRect((i * 37 % 46) / 46 * w, 0, 1.6 + i % 3, h); } }) });
  const G = [], n = 13; for (let i = 0; i < n; i++) { const a = i / n * TAU, l = 1 - 0.20 * (i * 5 % 7) / 6; G.push(kit.grid((u, v) => { const t = v * l, p = cv(t), tn = cv.tangent(t), X = new GX.Vector3(1, 0, 0), N = tn.clone().cross(X).normalize(), r = lerp(0.0085, 0.0250 + 0.006 * sin(i * 2.7), smooth(0.05, 0.85, t)), b = a + 0.10 * sin(v * 7 + i * 1.9) + (u - 0.5) * lerp(0.66, 0.40, smooth(0.35, 0.7, v)) * (v > 0.70 ? (1 - v) / 0.30 : 1); return p.addScaledVector(X, cos(b) * r).addScaledVector(N, sin(b) * r * 0.8); }, 2, 20)); }
  const g = kit.merge(G); at(g, mane, { skin: (p, i, uv) => ctx.chainW(ch, uv[1]), outlineScale: 0.6, lod: 0.5 });
  at(kit.merge([0.176, 0.186].map((z, i) => kit.tube(kit.curve(Array.from({ length: 10 }, (_, j) => { const a = j / 10 * TAU; return P(cos(a) * 0.0125, 0.003 + sin(a) * 0.0125, z); }), true), 0.0032 - 0.0004 * i, { segs: 14, radial: 5, closed: true }))), wood);
  rig.updaters.push(() => rig.map.xs_whisk.scale.setScalar(rig.palms ? 0.001 : 1));
}

/* 髮：稀長白髮，頂上一個小髻斜插松枝 */
const S = BACKS.b_sparse, TWIG = { ...S, build(h, ctx, T) { S.build(h, ctx, T); const { onAxis } = h, a = onAxis(0.018, 0.052, 0.012), b = onAxis(0.010, -0.060, -0.004), n = needles(ctx.kit, a.toArray(), [0.8, 0.55, 0.1], 0.050, 20, 0.8, 0.0012); T.woodPin(a, b, 0.0042); h.put(n, 'head', { mat: ctx.toon({ name: 'xs_hairpine', kind: 'cloth', tint: false, color: '#4f7a4c', line: '#1f2f22', shade: '#a9bcae', shade2: '#7f968a' }), outlineScale: 0.25 }); } };
/* 額角往後攏過耳上的一束，鬢邊兩縷長短不齊的白髮垂在胸前 */
const SIDE = { back: true, sweep: { o: 0.0085, end: 0.0110 }, L: [[0, 0.0150, 0, [0.030, 1.618, 0.004], [0.056, 1.626, 0.012], [0.0800, 1.592, 0.0135], [0.0925, 1.566, 0.006, 1], [0.0950, 1.552, -0.024, 1], [0.0880, 1.545, -0.050, 1]]], fall: [[1, { w: 0.0085, y1: 1.150, curl: 0.006 }], [-1, { w: 0.0075, y1: 1.230, curl: 0.006 }]] };
const hair = (ctx) => compose(ctx, { id: 'xs_hair', back: TWIG, front: SIDE });
