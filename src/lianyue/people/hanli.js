// 韓厲：叛出雲夢的外門弟子。舊藍的外門衣還穿著，由下往上被染成黑紅；腰前那塊雲夢腰牌撕掉了一半，沒有丟。後腰交叉插兩把短刃，反手使。
//   'hanli:outfit' 衣裳、'hanli:hair' 髮。色槽：a_navy 褪了色的藍、a_teal 黑紅、a_main 髒了的白、hairband 黑紅、gold 舊鐵。
import { modes, DARK } from '../parts/robe_modes.js';
import { grad, stroke } from '../parts/broider.js';
import { compose, BACKS } from '../parts/hair_set.js';
import { coarse } from './fang.js';

const WH = '#f4f4f1', TL = '#4c9196', TLD = '#2f666c', NV = '#474b6e', DK = '#343850', LT = '#6a6e92', { PI, sin, cos, abs, floor } = Math;
/** 整件放寬 k 倍的簡化，但上衣與額帶要細：一粗，肩上就裂縫、布條會被頭髮咬成一截一截 */
export const fine = (ctx, k, re, q, more = {}, bare = null) => { const rig = Object.create(ctx.rig); rig.add = (g, m, o = {}) => ctx.rig.add(g, m, { ...o, lod: re.test(o.name || '') || re.test(m.userData.kind) ? q : (o.lod ?? 1) * k, ...(re.test(o.name || '') && more), ...(bare?.test(o.name || '') && { outline: false }) }); return { ...ctx, rig }; };
export const build = (ctx) => (ctx.only === 'hair' ? hair(fine(ctx, 2.7, /^cloth$|^silk$/, 0.6)) : outfit(fine(ctx, 2.0, /^hl_cloth$/, 0.19, {}, /scarf|_sleeve|_belt|_band|_lin$|boot|skirt/)));

async function outfit(ctx) {
  const { kit, form, canvasTex, rest, rig } = ctx, { lerp, ease } = kit, id = 'hl', xh = form.joints.L_hand[0], xS = xh - 0.070, rnd = kit.rng(7);
  const M = await modes(ctx, { id, xEnd: xS + 0.03, ease: 0.0084, sleeveEase: ease([[0, 0.0100], [0.35, 0.0115], [0.7, 0.0125], [1, 0.0060]]), metal: ctx.toon({ name: 'hl_iron', kind: 'metal', tint: 'gold', color: '#d8b77a' }) }), { T, R, K } = M, { fy } = R, { fabric } = T;
  /** 染上來的黑紅：上緣一條一條往上爬 */
  const soak = (x, w, h, y0, n, c = TL) => { for (const [k, a] of [[0, 0.45], [1, 0.9]]) { x.globalAlpha = a; x.fillStyle = k ? c : TLD; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= n; i++) { const X = i * w / n, l = rnd() ** 1.6 * h * 0.24; x.quadraticCurveTo(X - w / n * 0.45, y0 + k * 22, X, y0 - l + k * 26); } x.lineTo(w, h); x.fill(); } x.globalAlpha = 1; };
  await K.upper({ low: fy(1.10), xS, base: NV, edge: WH, seam: '#2c3048', ink: '14,14,30', cloth: DARK, up: 0.018, wide: 0.044, seamLap: 0.004, lapel: (x, w, h) => { x.fillStyle = DK; x.fillRect(0, 0, w, h); coarse(x, w, h, LT, '#2e3250', 0.8); x.fillStyle = TL; x.fillRect(0, h * 0.62, w, h); },
    draw: (x, b, P) => { x.save(); x.scale(0.001, 0.001); const at = (u, y) => P(u, y).map((v) => v * 1000), o = at(-xS - 0.02, form.joints.L_shoulder[1] + 0.12); x.save(); x.translate(...o); coarse(x, 2000 * (xS + 0.03), 620, LT, '#2e3250', 1.6); x.restore(); for (const s of [1, -1]) { const a = at(s * (xS - 0.20), fy(1.38)), c = at(s * (xS + 0.05), fy(1.38)), d = Math.sign(c[0] - a[0]); for (let i = 0; i < 9; i++) stroke(x, (t) => [c[0] - d * t * (110 + 90 * abs(sin(i * 2.3))), a[1] - 90 + i * 22 + 6 * sin(t * 5 + i)], 26, TL, { a: 1, b: 0.1, n: 10 }); } const q = at(0, fy(1.10)); for (let i = 0; i < 12; i++) stroke(x, (t) => [q[0] - 190 + i * 34, q[1] + 20 - t * (60 + 80 * abs(sin(i * 1.7)))], 34, TL, { a: 1, b: 0.1, n: 8 }); x.restore(); } });
  /* 右袖只剩一半的外層；兩腕纏髒布條 */
  const wrap = fabric('wrap', { shade: '#b6a99c', shade2: '#8d8078', line: '#3c3436', map: canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#d9d8d2'; x.fillRect(0, 0, w, h); coarse(x, w, h, '#a8a29c', '#c4beb6', 1.3); for (let i = -1; i < 7; i++) { x.strokeStyle = 'rgba(70,52,56,.60)'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, i * h / 6); x.lineTo(w, (i + 1.2) * h / 6); x.stroke(); } x.globalAlpha = 0.8; x.fillStyle = TL; for (const [u, v, r] of [[0.3, 0.8, 34], [0.7, 0.6, 22]]) { x.beginPath(); x.ellipse(u * w, v * h, r, r * 1.5, 0.3, 0, 7); x.fill(); } }) });
  T.sleeve(xh - 0.105, xh + 0.006, (v) => 0.0074 + 0.0013 * sin(v * PI * 7) + 0.0010 * (1 - v), wrap, { nv: 14, nu: 20, lod: 0.32 }); await rest();
  /* 下襬：破的。左右長短不一，邊是撕出來的 */
  const rows = M.flare(0.44, 0.006, 0.012), rag = (u, k) => { const a = u * 11 + k, i = floor(a), f = a - i, r = (j) => abs(sin(j * 12.99 + k * 3) * 43.7 % 1); return 0.075 * lerp(r(i), r(i + 1), f < 0.7 ? 0 : (f - 0.7) / 0.3); }, art = (x, w, h) => { coarse(x, w, h, LT, '#2e3250', 1.5); soak(x, w, h, h * 0.56, 26); };
  await M.skirt('skirt_side', { a0: 0.16, a1: PI - 0.05, y: (u) => 0.420 - 0.040 * u + rag(u, 2), rows, amp: 0.012, off: 0.0270, chains: 4, segs: 5, nu: 44, bw: 0, rim: [0, 0, 0], cl: DARK, stops: [[0, NV], [0.40, NV], [0.8, TL], [1, TLD]], pleat: 6, pleatA: 0.26, pleatC: '30,16,40', wm: 560, art });
  await M.slacks({ ...DARK, color: DK }, { bottom: 0.300, e0: 0.009, e1: 0.020, tie: 0.40 });
  await M.shoes({ top: 0.420, base: DK, cl: DARK, sole: '#23263c', gold: null, slim: [0.92, 0.8, 0.62, 0.76], paint: (x, w, h, Y) => { for (let i = 0; i < 10; i++) { x.strokeStyle = i % 3 ? TL : '#8d8078'; x.lineWidth = 15; x.beginPath(); x.moveTo(0, Y(0.40 - i * 0.031)); x.lineTo(w, Y(0.385 - i * 0.031)); x.stroke(); } } });
  /* 腰：兩圈舊皮帶 */
  await M.waist({ y0: 1.082, y1: 1.150, off: 0.0125, bulge: 0.003, kick: 0.003, edge: 0, color: TL, cl: DARK, paint: (x, w, h) => { x.fillStyle = TLD; for (const y of [0.0, 0.46, 0.94]) x.fillRect(0, h * y, w, h * 0.07); coarse(x, w, h, '#6aa8ac', TLD, 1.6); } });
  plaque(ctx, T, R); blades(ctx, T, R); await rest();
  /* 頸上：髒了的長領巾，遮到下巴 */
  M.cowl({ color: TL, fold: TLD, light: '#5fa0a4', h: 0.060, r: 0.040 }); await rest(); void cos; void grad;
}

/* 雲夢腰牌：白玉面、藍字，由右上到左下撕掉一半 */
function plaque(ctx, T, R) {
  const { kit, rig, canvasTex } = ctx, W = 0.038, a = 0.36, y0 = R.fy(1.070), p = T.beltAt(a, y0, 0.040).p, n = [sin(a), 0, cos(a)], s = [cos(a), 0, -sin(a)], P = (x, y, z = 0) => [p[0] + s[0] * x + n[0] * z, p[1] + y, p[2] + s[2] * x + n[2] * z], ch = rig.chain('hl_pai', 'hips', [0, -0.05, -0.10, -0.15].map((y) => P(0, y)), { like: 'acc_jade', stiffness: 0.12, damping: 0.16, radius: 0.022, gravity: 1.3, wind: 0.05 }), skin = (v) => ctx.chainW(ch, kit.clamp((p[1] - v[1]) / 0.15));
  const S = [[-W, -0.030], [-W * 0.72, -0.021], [W * 0.72, -0.021], [W, -0.030], [W, -0.066], [W * 0.62, -0.073], [W * 0.50, -0.084], [W * 0.05, -0.086], [-W * 0.10, -0.099], [-W * 0.48, -0.101], [-W * 0.60, -0.114], [-W, -0.119]].reverse(), g = kit.plate(S, 0.0085, 0.0016), A = g.attributes.position, U = g.attributes.uv;
  for (let i = 0; i < A.count; i++) { U.setXY(i, (A.getX(i) + W) / (2 * W), 1 - (-0.021 - A.getY(i)) / 0.100); const q = P(A.getX(i), A.getY(i), A.getZ(i) + 0.004); A.setXYZ(i, ...q); } g.computeVertexNormals();
  const m = ctx.toon({ name: 'hl_pai', kind: 'jade', tint: false, color: '#ffffff', shade: '#a9bccb', shade2: '#8298ad', line: '#27323e', recv: 0.3, map: canvasTex(256, 400, (x, w, h) => { grad(x, 0, 0, w, h, [[0, '#f0f5f6'], [1, '#d3e2ea']]); x.strokeStyle = '#3f74a8'; x.lineWidth = 11; x.strokeRect(17, 17, w - 34, h + 60); x.fillStyle = '#2f639a'; x.font = `900 ${w * 0.62}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('雲', w / 2, h * 0.27); x.fillText('夢', w / 2, h * 0.72); x.fillStyle = 'rgba(96,16,24,.75)'; for (const [u, v, r] of [[0.9, 0.42, 30], [0.75, 0.56, 16], [0.15, 0.9, 34]]) { x.beginPath(); x.arc(u * w, v * h, r, 0, 7); x.fill(); } }) });
  rig.add(g, m, { name: 'hl_pai', skin, outlineScale: 0.9, lod: 0.3 }); rig.add(kit.tube(kit.curve([P(-0.010, 0.012), P(-0.007, -0.008, 0.003), P(0, -0.027, 0.009), P(0.007, -0.008, 0.003), P(0.010, 0.012)]), 0.0024, { segs: 14, radial: 5 }), T.dawnMat('pcord', {}), { name: 'hl_pcord', skin, outlineScale: 0.6 });
}

/* 一對短刃：平日交叉插在後腰；片段寫 carry 就反握在手裡（刃朝小指那側） */
function blades(ctx, T, R) {
  const { kit, rig, form, GX } = ctx, { smooth } = kit, V = (...a) => new GX.Vector3(...a), H = rig.map.hips, r0 = rig.rest.hips, st = ctx.toon({ name: 'hl_blade', kind: 'metal', tint: false, color: '#b9c0c6', shade: '#6a5a62' }), gr = ctx.toon({ name: 'hl_grip', kind: 'cloth', tint: false, color: '#3a2024', line: '#14080a' });
  for (const s of [1, -1]) { const n = s > 0 ? 'hl_dagL' : 'hl_dagR', hand = s > 0 ? 'L' : 'R', back = T.beltAt(PI, R.fy(1.10), 0.040).p, at = [s * 0.052, back[1] + 0.014, back[2] - 0.012 - (s > 0 ? 0.010 : 0)], b = (rig.bone(n, 'hips', at), rig.map[n]), put = (g, m, o) => { g.translate(...at); rig.add(g, m, { name: n, skin: n, outlineScale: 0.7, lod: 0.5, ...o }); };
    const S = [[-0.012, 0.050], [0.012, 0.050], [0.0165, 0.110], [0.0150, 0.190], [0.0060, 0.262], [-0.0060, 0.292], [-0.0135, 0.210], [-0.0130, 0.120]]; put(kit.place ? kit.plate(S, 0.0056, 0.0024) : kit.plate(S, 0.0056), st);
    put(kit.merge([kit.xf(kit.plate([[-0.030, 0.040], [-0.034, 0.048], [0, 0.056], [0.034, 0.048], [0.030, 0.040]], 0.0130, 0.0030), { p: [0, 0, 0] }), kit.lathe([[0.0001, -0.064], [0.0110, -0.062], [0.0125, -0.055], [0.0090, -0.048]], [0, 0, 0], 12)]), T.gold); put(kit.lathe([[0.0085, -0.050], [0.0105, -0.030], [0.0095, 0], [0.0108, 0.025], [0.0088, 0.044]], [0, 0, 0], 12), gr);
    const D = rig.map[`${hand}_hand`], hq = new GX.Quaternion(), q0 = new GX.Quaternion().setFromEuler(new GX.Euler(0.05, 0, PI / 2 * s + s * 0.62)), q = new GX.Quaternion(), p = V(), h = V(at[0] - r0.x, at[1] - r0.y, at[2] - r0.z), X = V(), Y = V(), Z = V(), M4 = new GX.Matrix4(), F = ['index', 'middle', 'ring', 'pinky'].map((f) => [1, 2, 3].map((i) => rig.map[`${hand}_${f}${i}`])), x0 = s * 0.070; let k = null; void hq; void form;
    rig.updaters.push((dt) => { const want = rig.carry && !rig.palms ? 1 : 0; k = k === null || !dt ? want : k + (want - k) * (1 - Math.exp(-dt * 12)); const e = smooth(0, 1, k); H.worldToLocal(D.localToWorld(p.set(x0, -0.024, 0.002))); H.worldToLocal(D.localToWorld(Y.set(x0, -0.024, -0.098))).sub(p).normalize(); H.worldToLocal(D.localToWorld(X.set(x0 + s * 0.1, -0.024, 0.002))).sub(p).normalize(); Z.crossVectors(X, Y).normalize(); X.crossVectors(Y, Z); q.setFromRotationMatrix(M4.makeBasis(X, Y, Z));
      b.position.lerpVectors(h, p, e); b.quaternion.copy(q0).slerp(q, e); if (k > 0.5) F.forEach((f, i) => { f[0].rotation.set(0, 0, -s * [0.72, 0.80, 0.86, 0.90][i]); f[1].rotation.set(0, 0, -s * 0.95); f[2].rotation.set(0, 0, -s * 0.66); }); }); }
}

/* 髮：自己拿刀割的短髮，長短不齊，一大撮垂到左眼前；額上一條黑紅的布 */
const LC = (k, w, z, ...P) => [k, w, z, ...P], FRONT = { temple: 1, fringe: [{ a: [-0.420, 0.440], top: 1.674, o: 0.0190, notch: 0.040, edge: 0.034, pow: 0.90, fan: 0.70, mid: 0, hug: 1, wave: 0.07, tips: [[0.03, 1.470, 0.02], [0.13, 1.518, -0.10], [0.25, 1.556, -0.26], [0.37, 1.572, -0.30], [0.49, 1.556, 0.20], [0.60, 1.560, 0.24], [0.71, 1.552, 0.22], [0.83, 1.530, 0.16], [0.95, 1.462, 0.03]] }], L: [
  LC(9, 0.0125, 1, [0.000, 1.658, 0.012], [0.012, 1.662, 0.032], [0.0160, 1.624, 0.048], [0.0130, 1.578, 0.0500], [0.0060, 1.542, 0.0440], [-0.0020, 1.512, 0.0400]),
  LC(9, 0.0050, 2, [0.002, 1.655, 0.012], [0.010, 1.656, 0.036], [0.0060, 1.616, 0.0500], [-0.0020, 1.576, 0.0480], [-0.0120, 1.545, 0.0420]),
  LC(9, 0.0120, 1, [0.002, 1.655, 0.012], [-0.022, 1.660, 0.028], [-0.0500, 1.630, 0.0400], [-0.0740, 1.590, 0.0380], [-0.0930, 1.566, 0.0340]),
  LC(9, 0.0075, 2, [-0.030, 1.676, -0.020], [-0.050, 1.688, -0.012, 1], [-0.072, 1.680, -0.004, 1], [-0.092, 1.660, 0.004, 1]),
  LC(9, 0.0070, 2, [0.030, 1.678, -0.040], [0.052, 1.690, -0.046, 1], [0.076, 1.680, -0.040, 1], [0.098, 1.654, -0.030, 1])] };
const CROP = { ...BACKS.b_crop, build(h, ctx, T) { BACKS.b_crop.build(h, ctx, T); const { V } = h, q = (a) => h.ringAt(a, 1.600 - 0.030 * (1 - cos(a)) / 2, 0.0300 + 0.0045 * (1 - cos(a)) / 2).p, B = []; for (let i = 0; i <= 26; i++) B.push(q(PI * 2 * i / 26)); T.cloth(ctx.kit.ribbon(B, [0, 1, 0], 0.0095, { segs: 60, nu: 2, thickness: 0.0016 })); const o = q(PI).add(V(0.008, 0, -0.004)); for (const [i, dx, l] of [[0, 0.020, 0.150], [1, -0.022, 0.105]]) h.ribbon(`rib${i}`, [o, o.clone().add(V(dx * 0.6, -0.012, -0.018)), o.clone().add(V(dx, -l * 0.5, -0.026)), o.clone().add(V(dx * 1.4, -l, -0.026))], 0.0090, { segs: 3, m: T.band(), sway: 0.3 }); } };
const hair = (ctx) => compose(ctx, { id: 'hl_hair', back: CROP, front: FRONT });
