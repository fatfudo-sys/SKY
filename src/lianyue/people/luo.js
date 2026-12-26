// 洛清漪：玄水宗聖女。上寬下收，像一滴倒過來的水；髮長及膝，髮上的水珠從來不落；銀履踩過的地方，漾開一圈水紋。
//   'luo:outfit' 衣裳、銀履與水紋、'luo:hair' 及膝長髮與水珠。色槽：a_teal 湖青、a_main 珍珠、a_navy 淡紫、gold 銀、jade 水青、hairband 淡紫帶。水珠與水紋是固定色。
import { modes, band } from '../parts/robe_modes.js';
import { grad } from '../parts/broider.js';
import { compose, BACKS } from '../parts/hair_set.js';
import { thin } from './xuansong.js';
import { ripples } from './ink.js';

const WH = '#f4f4f1', TL = '#4c9196', TLL = '#a9cfcd', NV = '#474b6e', G = '#d8b77a', { PI, sin, cos, abs, max, min } = Math, TAU = 2 * PI;
export const build = (ctx) => (ctx.only === 'hair' ? hair(thin(ctx, 2.1)) : outfit(thin(ctx, 1.6)));
/** 水面的紋：一疊同心的橫弧，中間斷開 */
const water = (x, w, y0, y1, n, c, lw, a = 9) => { x.strokeStyle = c; x.lineCap = 'round'; for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * i / max(1, n - 1); x.lineWidth = lw * (1 - 0.35 * (i % 2)); for (let k = 0; k < 7; k++) { const u = ((k * 0.171 + i * 0.37) % 1) * w, l = w * (0.07 + 0.05 * ((k * 3 + i) % 4) / 3); x.beginPath(); for (let j = 0; j <= 10; j++) x.lineTo(u + l * (j / 10 - 0.5), y + a * cos((j / 10 - 0.5) * PI)); x.stroke(); } } };
/** 一圈一圈的漣漪 */
const drop = (x, u, v, r, c, lw = 2.2) => { x.strokeStyle = c; for (const [k, w] of [[0.30, 1.2], [0.62, 1], [1, 0.7]]) { x.lineWidth = lw * w; x.beginPath(); x.ellipse(u, v, r * k, r * k * 0.42, 0, 0, 7); x.stroke(); } };

async function outfit(ctx) {
  const { kit, form, rest, rig, GX, canvasTex } = ctx, { lerp, ease } = kit, id = 'luo', J = form.joints, xS = J.L_forearm[0] - 0.040, wl = { rim: 0.2 };
  const M = await modes(ctx, { id, xEnd: xS + 0.03, ease: 0.0068, sleeveEase: ease([[0, 0.0050], [0.2, 0.0095], [0.42, 0.0130], [1, 0.0130]]), metal: ctx.toon({ name: 'luo_silver', kind: 'metal', tint: 'gold', color: G }) }), { T, R, K } = M, { fy } = R, { fabric, q, yN } = T;
  await K.upper({ low: fy(1.10), xS, base: WH, edge: TL, up: 0.030, wide: 0.050, lapel: (x, w, h) => { grad(x, 0, 0, w, h, [[0, TLL], [1, TL]]); x.fillStyle = WH; x.fillRect(0, 0, 8, h); x.fillStyle = G; x.fillRect(w - 7, 0, 2, h); for (let i = 0; i < 9; i++) drop(x, w * 0.54, (i + 0.5) * h / 9, 13, WH, 1.3); } });
  /* 廣袖：像兩片水，下緣一道一道的波 */
  await M.wide({ xS, drop: 0.52, sq: 0.25, d1: 0.040, cuffC: NV, cuffG: G, back: 0.052, len: 0, inner: TLL, pic: (x, w, h) => { grad(x, 0, 0, w, h, [[0, TL], [0.45, TL], [0.8, TLL], [1, WH]]); water(x, w, h * 0.55, h * 0.95, 8, WH, 2.0, 7); drop(x, w * 0.62, h * 0.40, 30, WH, 1.7); x.fillStyle = NV; x.fillRect(w - 13, 0, 13, h); }, lin: [[0, NV], [1, WH]] });
  /* 裙：腰下鼓起、往腳踝收攏，一片布圍成 */
  const rows = [[1.25, 0.106, 0.004, 0.088, 0.078], [1.10, 0.114, 0.004, 0.094, 0.086], [1.00, 0.146, 0.000, 0.116, 0.114], [0.86, 0.180, -0.004, 0.146, 0.148], [0.70, 0.184, -0.006, 0.156, 0.162], [0.50, 0.172, -0.010, 0.152, 0.162], [0.30, 0.150, -0.014, 0.146, 0.152], [0.10, 0.128, -0.018, 0.142, 0.140]];
  const F = await M.round('skirt_side', { y: (u) => 0.108 + 0.006 * cos((u - 0.5) * TAU * 3), rows, amp: 0.008, off: 0.0220, chains: 8, nu: 58, cl: wl, stops: [[0, TLL], [0.42, TL], [0.82, TL], [1, '#3c7a80']], pleat: 16, pleatA: 0.20, pleatC: '50,110,130', wm: 1150, tw: 2048, lining: fabric('hemin', { color: TLL, side: GX.FrontSide }), legs: 0.48, art: (x, w, h, P) => { water(x, w, h * 0.70, h * 0.94, 11, 'rgba(244,244,241,.85)', 2.6, 9); band(x, w, h, P, 0, 9, G, null); } });
  /* 外層三片水瓣：珍珠色，邊上淡紫，下緣圓圓的 */
  for (const [n, a, w0, w1, y] of [['petalL', 1.45, 1.00, 0.44, 0.44], ['petalR', -1.45, 1.00, 0.44, 0.44], ['petalF', 0, 0.80, 0.34, 0.50]]) await M.over(F, n, { y: (u) => y + 0.30 * abs(2 * u - 1) ** 2.2, span: (v) => { const k = lerp(w0, w1, v); return [a - k, a + k]; }, off: a ? 0.0095 : 0.0150, wm: 300, nu: 16, nv: 20, cl: wl, stops: a ? [[0, NV], [1, WH]] : [[0, WH], [0.6, WH], [1, TLL]], art: (x, w, h, P) => { band(x, w, h, P, 0, 15, a ? TL : NV, G, 2.2); if (!a) { drop(x, w / 2, h * 0.50, 46, TL, 3.2); drop(x, w * 0.34, h * 0.34, 26, NV, 2.4); drop(x, w * 0.64, h * 0.66, 34, TL, 2.6); } } });
  await M.slacks({ ...wl, color: TL }, { bottom: 0.150, e1: 0.004, under: 0.17 });
  /* 銀履：薄底、包住腳背，鞋尖一粒珠 */
  await M.shoes({ top: 0.150, base: '#dfe6ee', cl: { tint: false, spec: '#ffffff', shade: '#a9b8cc', shade2: '#8496b0', line: '#4c5a74' }, sole: '#8fa0b8', gold: null, e: 0.0035, slim: [0.84, 1.0, 0.42, 0.52], paint: (x, w, h, Y) => { x.fillStyle = WH; x.fillRect(0, 0, w, Y(0.100)); drop(x, w / 2, Y(0.040), 26, '#8fa4c0', 3); x.strokeStyle = '#93a6c2'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, Y(0.092)); x.quadraticCurveTo(w / 2, Y(0.050), w, Y(0.092)); x.stroke(); } });
  await M.waist({ y0: 1.085, y1: 1.170, off: 0.0120, bulge: 0.0014, kick: 0.002, color: NV, cl: wl, edge: 0.0020, paint: (x, w, h) => { water(x, w, h * 0.3, h * 0.75, 3, WH, 4, 14); } });
  /* 水滴形的披肩：前後都垂成一個圓尖；邊上一圈珍珠 */
  const r = (t) => q * (0.185 + 0.030 * abs(cos(t)) ** 3 + 0.115 * abs(sin(t)) ** 2); r.max = 0.32; M.collarPiece(r, fabric('mantle', { ...wl, map: canvasTex(1024, 256, (x, w, h) => { grad(x, 0, 0, w, h, [[0, WH], [0.55, TLL], [1, TL]]); x.fillStyle = WH; x.fillRect(0, h * 0.76, w, h * 0.018); x.fillRect(0, h * 0.83, w, h * 0.012); x.fillStyle = NV; x.fillRect(0, h * 0.92, w, h); }) }), { off: 0.0185, trim: [0.0022, 0.0016] }); await rest();
  const pearl = ctx.toon({ name: 'luo_pearl', kind: 'jade', tint: false, color: '#f3f1f6', shade: '#c3c4da', shade2: '#a7aac8', spec: '#ffffff', gloss: 50, specThr: 0.6, rim: 0.4, line: '#6c7094', recv: 0.2 });
  { const lay = (x, y) => { const h = ctx.anat.hitFront(x, y, 0.0275, ctx.anat.torsoSDF); return h ? h.p : null; }, G1 = []; for (const [w, y0, s] of [[0.052, yN - 0.050, 0.030], [0.076, yN - 0.040, 0.066]]) { const m = Math.round(w * 2 / 0.0098) + 4, L = Array.from({ length: m }, (_, i) => { const u = i / (m - 1) * 2 - 1; return lay(u * w, y0 - s * (1 - u * u)); }).filter(Boolean); for (const p of L) G1.push(kit.bead(p, 0.0040, 5)); } { const p = lay(0, yN - 0.128); if (p) G1.push(kit.xf(kit.bead([0, 0, 0], 0.0085, 10), { s: [0.8, 1.35, 0.8], p })); } rig.add(kit.merge(G1), pearl, { name: 'luo_pearl', skin: (p) => T.W(p), outlineScale: 0.4, lod: 0.06 }); }
  const rib = M.ribbon('rib', [[0, NV], [0.55, TLL], [1, WH]], G, (x, w, h) => { for (let i = 0; i < 3; i++) drop(x, w / 2, h - 40 - 34 * i, 15, TL, 1.8); }); await M.tie({ a: 1.05, y: 1.126, g: 0.0240, s: 0.034, mat: rib, trim: null, center: false, name: 'skirt_ribs', rows, tails: [[0.08, 0.60, 0.0250, 0.040], [-0.12, 0.50, 0.0250, 0.036]] });
  T.onBelt(kit.xf(kit.bead([0, 0, 0.004], 0.0105, 12), { s: [0.85, 1.25, 0.8] }), 0, fy(1.126), 0.0190, pearl);
  /* 腳下的水紋：站著隔一陣漾開一圈，走路時每一步踩出一圈 */
  const go = ripples(ctx, { name: 'luo_rip', n: 5, r: 0.30, mat: ctx.toon({ name: 'luo_ripple', kind: 'silk', tint: false, color: '#dff6fa', emissive: '#3a6a78', recv: 0.3, rim: 0, spec: '#000000', side: GX.DoubleSide }) }), v = { L: new GX.Vector3(), R: new GX.Vector3() }, o = new GX.Vector3(), was = { L: 1, R: 1 }, last = new GX.Vector3(), lo = { L: 0.2, R: 0.2 }; let t = 1.0, spd = 0;
  rig.updaters.push((dt) => { rig.root.getWorldPosition(o); if (dt > 0) spd += (min(3, o.distanceTo(last) / dt) - spd) * min(1, dt * 6); last.copy(o); const y0 = o.y; for (const s of ['L', 'R']) { const b = rig.map[s + '_toe'] || rig.map[s + '_foot']; v[s].setFromMatrixPosition(b.matrixWorld); const dn = v[s].y - y0 < (s === 'L' ? lo.L : lo.R) + 0.012; lo[s] = min(lo[s] + dt * 0.02, v[s].y - y0); if (spd > 0.25 && dn && !was[s]) { v[s].y = y0 + 0.026; go(v[s], 0.80, 1.5); t = 1.2; } was[s] = dn; }
    t -= dt; if (t < 0 && spd < 0.15) { v.L.add(v.R).multiplyScalar(0.5); v.L.y = y0 + 0.026; go(v.L, 1.15, 0.55); t = 1.5; } });
}

/* 髮：黑中透青，筆直垂到膝下；水珠一顆一顆停在髮上 */
const L0 = BACKS.b_long, BACK = { ...L0, build(h, ctx, T, f) { let B = null; L0.build(h, ctx, { ...T, bow() {}, cloth() {}, flow: () => (B = T.flow({ segs: 8, y1: 0.480, top: 1.672, flare: -0.16, wide: 1.02, wave: 0.012, notch: 0.05, tips: [0.02, 0.035, 0.015, 0.05], hook: -0.35, wisps: 1, tuck: 0.05 })) }, f);
  const { kit } = ctx, { lerp } = kit, m = ctx.toon({ name: 'luo_drop', kind: 'jade', tint: false, color: '#cdeef6', shade: '#86c3d6', shade2: '#66a9c0', spec: '#ffffff', gloss: 60, specThr: 0.45, rim: 0.8, line: '#3f7f95', recv: 0.1 }), R = kit.rng(9), G = [], bead = (p, r) => kit.xf(kit.bead([0, 0, 0], r, 7), { s: [0.86, 1.22, 0.86], p });
  for (let i = 0; i < 30; i++) { const v = (i + R()) / 30, s = 0.92 * (2 * ((i * 0.618) % 1) - 1), y = lerp(1.560, B.y1 + 0.10, v), q = B.veil(s, y, 0.0150 + 0.003 * R()); G.push(bead(q.p.toArray(), 0.0050 + 0.0038 * R())); }
  h.put(kit.merge(G), B.skin, { mat: m, outlineScale: 0.45, lod: 0.03 });
  const G2 = []; for (const [a, y, o] of [[0.52, 1.638, 0.0235], [-0.50, 1.632, 0.0235], [0.95, 1.606, 0.0245], [-0.98, 1.612, 0.0245], [1.50, 1.560, 0.0245], [-1.46, 1.548, 0.0245], [0.16, 1.664, 0.0205], [-0.22, 1.668, 0.0205], [1.9, 1.610, 0.027], [-1.9, 1.590, 0.027]]) { const q = h.ringAt(a, y, o); G2.push(bead(q.p.toArray(), 0.0044 + 0.0016 * R())); } h.put(kit.merge(G2), 'head', { mat: m, outlineScale: 0.45, lod: 0.03 });
  /* 一串細珠橫過額上，正中垂一滴水 */
  const P = []; for (let i = -9; i <= 9; i++) { const a = i / 9 * 1.15, q = h.ringAt(a, 1.626 - 0.022 * cos(a * 1.2) + 0.010 * abs(a), 0.0245); P.push(kit.bead(q.p.toArray(), i ? 0.0030 : 0.0044, 4)); } const c = h.ringAt(0, 1.590, 0.0100).p; P.push(bead([c.x, c.y, c.z + 0.002], 0.0056)); h.put(kit.merge(P), 'head', { mat: m, outlineScale: 0.4, lod: 0.03 }); } };
const FRONT = { temple: 1, L: [
  [0, 0.0185, 0, [0.001, 1.614, 0.006], [0.020, 1.648, 0.019], [0.050, 1.642, 0.0250], [0.0770, 1.606, 0.0230], [0.0925, 1.562, 0.020, 1], [0.0940, 1.514, 0.014, 1], [0.0900, 1.466, 0.020, 1]],
  [0, 0.0140, 0, [0.001, 1.609, 0.005], [0.017, 1.636, 0.0200], [0.043, 1.618, 0.0270], [0.0670, 1.580, 0.0240], [0.0810, 1.540, 0.040, 1], [0.0845, 1.500, 0.036, 1], [0.0830, 1.468, 0.034, 1]],
  [0, 0.0060, 2, [0.001, 1.606, 0.004], [0.012, 1.626, 0.0180], [0.026, 1.606, 0.0245], [0.0390, 1.580, 0.0220], [0.0455, 1.558, 0.0180]]],
fall: [[1, { w: 0.0125, y1: 1.000, curl: 0.003, gap: 0.056, stiff: 0.7 }], [-1, { w: 0.0125, y1: 1.030, curl: 0.003, gap: 0.056, stiff: 0.7 }]] };
const hair = (ctx) => compose(ctx, { id: 'luo_hair', back: BACK, front: FRONT });
