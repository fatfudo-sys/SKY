// 周執事：雲嵐宗管帳的執事。鴿灰直身長衫、墨色套袖與方巾；左腋夾著帳冊，右腰掛小算盤與硃砂印囊。
// 滑到鼻尖的水晶眼鏡和右耳後的硃筆也做在衣裳裡（跟著頭動），換髮型不會不見。
//   'zhou:outfit' 本人、'zhou:fake' 畫皮扮的：眼鏡推得端端正正、領子歪一邊、方巾帶子一長一短。'zhou:hair' 髮。
// 色槽：a_main 鴿灰、a_navy 墨、a_teal 硃砂（貼圖裡的）、hairband 硃砂、gold 黃銅。
import { modes, band, DARK, huiwen } from '../parts/robe_modes.js';
import { grad, stroke } from '../parts/broider.js';
import { compose } from '../parts/hair_set.js';

const WH = '#f4f4f1', RED = '#4c9196', NV = '#474b6e', { PI, sin, cos, abs, min, max } = Math, TAU = 2 * PI;
export const build = (ctx) => (/hair/.test(ctx.only) ? hair(ctx) : outfit(ctx, ctx.only === 'fake'));

/** 帳頁的直欄：朱絲欄與一行行數字，越往下越淡 */
const columns = (x, w, y0, y1, n, c, ink) => { let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < n; i++) { const X = (i + 0.5) * w / n; x.fillStyle = c; x.globalAlpha = 0.55; x.fillRect(X - w / n / 2, y0, 1.1, y1 - y0); x.globalAlpha = 0.62; x.strokeStyle = ink; x.lineWidth = 2; const m = 2 + Math.floor(r() * 5); for (let k = 0; k < m; k++) { const Y = y1 - 12 - k * 21, v = Math.floor(r() * 5); x.beginPath(); for (let j = 0; j <= v % 3; j++) { x.moveTo(X - 5, Y - j * 4); x.lineTo(X + 5, Y - j * 4); } if (v > 2) { x.moveTo(X, Y + 3); x.lineTo(X, Y - 12); } x.stroke(); } } x.globalAlpha = 1; };

async function outfit(ctx, fake) {
  const { kit, form, canvasTex, rest, rig, toon } = ctx, { lerp, smooth, ease } = kit, id = fake ? 'zhoux' : 'zhou', J = form.joints;
  const M = await modes(ctx, { id, xEnd: J.L_hand[0] - 0.01, ease: 0.0066, sleeveEase: ease([[0, 0.0050], [0.25, 0.0110], [0.55, 0.0150], [0.85, 0.0120], [1, 0.0080]]) }), { T, R, K } = M, { fy } = R, { fabric, q } = T, dark = (n, o = {}) => fabric(n, { ...DARK, color: NV, ...o }), red = T.dawnMat('cin', { spec: '#200a06' });

  /* 長衫：細條暗紋、墨領夾一線硃砂 */
  await K.upper({ low: fy(1.15), xS: M.xh - 0.030, seamLap: 0.004, edge: WH, wide: 0.050, up: 0.040, seam: '#bababa', ink: '212,212,208', ...(fake && { skew: 0.026, tilt: 0.015 }), lapel: (x, w, h) => { x.fillStyle = NV; x.fillRect(0, 0, w, h); x.fillStyle = RED; x.fillRect(5, 0, 2.4, h); x.fillStyle = '#6a6e92'; for (let i = 0; i < h; i += 9) x.fillRect(w * 0.45, i, w * 0.32, 0.8); },
    draw: (x, b, P) => { const [x0, y0] = P(-0.8, 1.7), [x1, y1] = P(0.8, 0.8); x.strokeStyle = 'rgba(206,206,202,.6)'; x.lineWidth = 0.0010; for (let i = 0; i < 90; i++) { const X = lerp(x0, x1, i / 90); x.beginPath(); x.moveTo(X, y0); x.lineTo(X, y1); x.stroke(); } } });
  T.wear(K.B, fabric('under', { color: WH }), { g: (p) => { const d = Math.hypot(p[0], p[2] - T.zN, p[1] - T.yN); return min(d - T.nx - 0.008, (fake ? 0.135 : 0.105) - d, T.yN + 0.004 - p[1], max(T.zN + 0.030 - p[2], fake ? abs(p[0]) - 0.050 : -1)); }, off: -0.0030 }, { outline: false }); /* 領子底下墊一層，領子扯歪了也不露肉 */
  /* 墨色套袖：管帳的人怕袖口沾墨 */
  const guard = dark('guard', { map: canvasTex(512, 256, (x, w, h) => { x.fillStyle = NV; x.fillRect(0, 0, w, h); T.weave(x, w, h, '#6a6e92', 0.30, 6); x.fillStyle = RED; x.fillRect(0, h * 0.10, w, h * 0.018); x.fillRect(0, h * 0.93, w, h * 0.018); }), color: undefined });
  M.cuff(0.175, -0.004, guard, { e0: 0.0190, e1: 0.0110, bulge: 0.0035, edges: [0, 0], nv: 10 }); for (const [d, e, r] of [[0.172, 0.0196, 0.0030], [0.000, 0.0118, 0.0024]]) T.hoop(M.xh - d, e, T.dawnMat('cin'), { r: [r, r * 0.7] }); await rest();

  /* 下襬：直身、右側開衩；襬上是帳頁的直欄 */
  const rows = M.flare(0.40, 0, 0.014);
  await M.skirt('skirt_side', { a0: -0.05, a1: PI + 0.02, y: (u) => 0.172 - 0.008 * u, rows, amp: 0.006, off: 0.0215, chains: 4, nu: 36, bw: 0, rim: [0, 0, 0], pleat: 7, pleatA: 0.20, pleatC: '206,206,202', wm: 560, lining: fabric('lin', { side: ctx.GX.FrontSide, color: WH }), stops: [[0, WH], [0.55, WH], [1, '#d6d6d2']], knee: (u) => 0.65 * max(0, 1 - u * 1.8), kneeTo: [0.9, 0.7],
    art: (x, w, h, P) => { columns(x, w, h * 0.66, h - 78, 13, RED, NV); band(x, w, h, P, 0, 44, NV, null); band(x, w, h, P, 50, 53, RED, null); huiwen(x, w, h, P, 22, 17, '#8a8eb0', 1.5); x.fillStyle = NV; x.fillRect(0, 0, 26, h); x.fillStyle = RED; x.fillRect(29, 0, 2.4, h - 60); } });
  await M.slacks({ ...DARK, color: NV }, { bottom: 0.150, e1: 0.011 }); await M.shoes({ top: 0.200, base: NV, cl: DARK, sole: '#e6e2d8', gold: null, paint: (x, w, h, Y) => { x.fillStyle = WH; x.fillRect(0, 0, w, Y(0.118)); x.fillStyle = '#6a6e92'; x.fillRect(w / 2 - 2, Y(0.118), 4, 46); } });
  await M.waist({ y0: 1.082, y1: 1.160, off: 0.0115, color: NV, edge: 0, paint: (x, w, h) => { T.weave(x, w, h, '#6a6e92', 0.35, 6); x.fillStyle = RED; for (const v of [0.10, 0.86]) x.fillRect(0, h * v, w, h * 0.035); } });
  const rib = M.ribbon('tail', [[0, NV], [1, NV]], RED, null, DARK); await M.tie({ a: 0.12, y: 1.120, g: 0.0210, s: 0.030, mat: rib, rows, trim: null, center: false, tails: [[0.04, 0.40, 0.0130, 0.044, rib], [-0.08, 0.31, 0.0125, 0.042, rib]] });

  const own = (n, o) => toon({ name: `${id}_${n}`, kind: 'cloth', tint: false, recv: 0.4, rim: 0.12, ...o }), brass = T.gold, V = (x, y, z) => new ctx.GX.Vector3(x, y, z);
  /* 小算盤：右腰 */
  { const G = [], B = [], w = 0.046, h = 0.027, bar = (a, b, r) => G.push(kit.tube(kit.curve([a, b]), r, { segs: 1, radial: 5 })); for (const s of [1, -1]) { bar([-w, s * h, 0], [w, s * h, 0], [0.0036, 0.0046]); bar([s * w, -h, 0], [s * w, h, 0], [0.0036, 0.0046]); } bar([-w, h * 0.36, 0], [w, h * 0.36, 0], 0.0022); let s = 5; for (let i = 0; i < 7; i++) { const x = lerp(-w, w, (i + 1) / 8); s = (s * 7 + 3) % 5; for (const y of [0.62 + 0.18 * (i % 2), ...[0, 1, 2, 3].map((k) => -0.80 + k * 0.235 + (k >= s ? 0.10 : 0))]) B.push(kit.lathe([[0.0001, -0.0026], [0.0050, 0], [0.0001, 0.0026]], [x, y * h, 0], 7)); }
    const at = T.beltAt(-0.95, fy(1.020), 0.034), pl = (g) => kit.place(g, at.p, [at.n[0], 0.05, at.n[2]]); for (const [L, m, o] of [[G, own('wood', { color: '#6d4430', line: '#33201a' }), 0.7], [B, own('bead', { color: '#33262a', line: '#1d1518' }), 0.4]]) rig.add(pl(kit.merge(L)), m, { name: `${id}_abacus`, skin: 'hips', outlineScale: o, lod: 0.6 });
    const t = T.beltAt(-0.95, fy(1.086), 0.018).p; rig.add(kit.tube(kit.curve([t, [at.p[0], at.p[1] + h + 0.020, at.p[2]], [at.p[0], at.p[1] + h, at.p[2]]]), 0.0018, { segs: 6, radial: 5 }), red, { name: `${id}_cord`, skin: 'hips', outlineScale: 0.5 }); }
  /* 印囊：左腰，硃砂小袋 */
  { const at = T.beltAt(0.98, fy(1.030), 0.030); rig.add(kit.place(kit.xf(kit.lathe([[0.0001, -0.036], [0.017, -0.034], [0.024, -0.020], [0.022, -0.002], [0.012, 0.012], [0.009, 0.017], [0.014, 0.026], [0.0001, 0.027]], [0, 0, 0], 14), { s: [1, 1, 0.62] }), at.p, [at.n[0], 0, at.n[2]]), red, { name: `${id}_pouch`, skin: 'hips', lod: 0.6 }); }
  await rest();

  /* 帳冊：夾在左腋下，書口朝前下 */
  { const w = 0.108, h = 0.082, d = 0.0125, c = [0.176 * q, fy(1.262), 0.014], n = V(1, 0.20, 0.06).normalize(), up = V(-0.20, 0.95, 0.24).normalize(), pl = (g) => kit.place(g, c, n.toArray(), up.toArray()), box = (a, b, e, z = 0) => { const g = kit.plate([[-a, -b], [a, -b], [a, b], [-a, b]], e, 0.0010); g.computeBoundingBox(); const k = g.boundingBox; g.translate(0, 0, z - (k.min.z + k.max.z) / 2); return g; }, page = own('page', { color: '#efe6d0', shade: '#d3c4ae', shade2: '#b5a48e', line: '#5a4a3c' });
    rig.add(pl(box(w - 0.004, h - 0.003, d * 2 - 0.004)), page, { name: `${id}_book`, skin: 'chest', lod: 0.6 }); rig.add(pl(kit.merge([1, -1].map((s) => box(w, h, 0.0020, s * d)))), own('cover', { color: '#33507a', line: '#1c2438' }), { name: `${id}_book`, skin: 'chest', lod: 0.6 });
    rig.add(pl(kit.merge([box(0.030, 0.012, 0.0008, d + 0.0022), ...[-0.72, -0.36, 0, 0.36, 0.72].map((k) => kit.tube(kit.curve([[k * w, h - 0.010, d + 0.002], [k * w, h + 0.0015, 0], [k * w, h - 0.010, -d - 0.002]]), 0.0011, { segs: 4, radial: 4 }))]).translate(0, 0, 0)), page, { name: `${id}_book`, skin: 'chest', outline: false });
    rig.add(pl(kit.merge([-0.2, 0.25, 0.55].map((k, i) => box(0.0045, 0.012, 0.0006, -0.006 + i * 0.004).translate(k * w, -h - 0.007, 0)))), red, { name: `${id}_tab`, skin: 'chest', outlineScale: 0.4 }); }
  await rest(); await specs(ctx, id, fake, { own, brass, red });
}

/** 水晶眼鏡與耳後的硃筆：頭部座標，跟頭動 */
async function specs(ctx, id, fake, { own, brass, red }) {
  const { kit, form, rig, toon } = ctx, { lerp } = kit, DY = form.headDy, F = form.face.F, P = F.SP.nose.profile, ty = P.reduce((a, r) => (r[1] > a[1] ? r : a))[0], C = (p) => [p[0], p[1] + DY, p[2]], add = (g, m, o = {}) => rig.add(g.translate(0, DY, 0), m, { name: `${id}_specs`, skin: 'head', cast: false, ...o });
  const eye = F.EYE, y = fake ? eye.y - 0.0010 : ty + 0.0075, X = fake ? eye.x : 0.0240, r = fake ? 0.0200 : 0.0185, zb = F.faceZ(0, y + 0.002) + 0.0022, tip = fake ? -0.06 : -0.30, zc = zb - 0.0005, n = [0, sin(-tip) * 1, cos(tip)], ear = [0.0800, 1.553, -0.006], arc = (a0, a1, f, m = 20) => Array.from({ length: m }, (_, i) => f(lerp(a0, a1, i / (m - (a1 - a0 > 6.2 ? 0 : 1))))), rim = [], arm = [], glass = [];
  for (const s of [1, -1]) { const at = (a, k = 1) => [s * X + cos(a) * r * k, y + sin(a) * r * k * cos(tip), zc + sin(a) * r * k * sin(tip) - abs(cos(a) * k) * 0.0010]; void at; const pt = (a, k = 1) => { const u = cos(a) * r * k, v = sin(a) * r * k; return [s * X + u, y + v * cos(tip), zc - v * sin(tip) - max(0, s * u) * 0.10]; };
    rim.push(kit.tube(kit.curve(arc(0, TAU, (a) => pt(a)), true), 0.0016, { segs: 30, radial: 5, closed: true })); const e = pt(s > 0 ? 0.5 : PI - 0.5), g = kit.grid((u, v) => pt(u * TAU, max(0.001, v)), 18, 1, { closedU: true, flip: true }); glass.push(g);
    arm.push(kit.tube(kit.curve([e, [s * 0.062, lerp(e[1], ear[1] + 0.012, 0.35), 0.056], [s * 0.0775, lerp(e[1], ear[1] + 0.014, 0.75), 0.022], [s * (ear[0] + 0.002), ear[1] + 0.013, 0.000], [s * ear[0], ear[1] - 0.004, -0.012]]), 0.0013, { segs: 18, radial: 5 })); }
  rim.push(kit.tube(kit.curve([[-(X - r) - 0.0004, y + 0.003, zc - 0.0005], [0, y + 0.0062, zb + 0.0022], [X - r + 0.0004, y + 0.003, zc - 0.0005]]), 0.0012, { segs: 8, radial: 5 }));
  add(kit.merge([...rim, ...arm]), brass, { outlineScale: 0.45, lod: 1.5 }); void n; void C;
  add(kit.merge(glass), toon({ name: `${id}_glass`, kind: 'cloth', tint: false, color: '#e9f4f6', transparent: true, opacity: 0.38, depthWrite: false, spec: '#ffffff', gloss: 60, rim: 0.6, recv: 0 }), { outline: false });
  /* 硃筆：架在右耳上，筆頭朝前 */
  const a = [-0.0800, 1.566, 0.062], b = [-0.0935, 1.590, -0.088], L = (t) => a.map((v, i) => lerp(v, b[i], t)), path = kit.curve([L(0), L(0.5), L(1)]);
  add(kit.tube(path, (t) => (t < 0.03 || t > 0.97 ? 0.0030 : 0.0036), { segs: 14, radial: 8 }), red, { name: `${id}_pen`, outlineScale: 0.6, lod: 1.5 });
  add(kit.tube(kit.curve([L(0.02), L(-0.10), L(-0.20)]), (t) => 0.0040 * sin(PI * min(1, 0.32 + 0.72 * t)) ** 0.8 + 0.0002, { segs: 9, radial: 8 }), own('hair', { color: '#8c2a22', line: '#3c1410', shade: '#c08078', shade2: '#9a5a54' }), { name: `${id}_pen`, outlineScale: 0.5 });
  add(kit.merge([kit.tube(kit.curve([L(0.985), L(1.03)]), 0.0042, { segs: 2, radial: 8 }), kit.tube(kit.curve([L(-0.015), L(0.05)]), 0.0042, { segs: 2, radial: 8 })]), brass, { name: `${id}_pen`, outlineScale: 0.5 });
}

/* 方巾：四角平頂的墨色小帽壓在髻上，後面兩條短帶；鬢邊露出灰髮 */
const CAP = { opt: { pole: [0, 0.80, -0.60], ring: 0.44, tip: 0.0 }, under: async (h, ctx, f) => { h.shell({ off: 0.0006 }); h.fade(); await h.combAll({ range: (a) => a > 1.0 }); await h.roots({ range: (a) => a > 1.0, temple: false }); void f; void ctx; },
  build(h, ctx, T) { const { V, onAxis } = h, { kit } = ctx, { smooth, lerp } = kit, fake = ctx.only === 'fhair', m = ctx.toon({ name: `${h.id}_cap`, kind: 'cloth', color: NV, ...DARK, recv: 0.4 });
    const sq = (a, k) => { const c = cos(a), s = sin(a), n = 5.0; return [Math.sign(c) * abs(c) ** (2 / n) * k, Math.sign(s) * abs(s) ** (2 / n) * k]; }, O = V(0, 1.662, -0.030), at = (a, v) => { const t = v < 0.72 ? v / 0.72 : 1, k = v < 0.72 ? lerp(0.0560, 0.0640, t) : lerp(0.0640, 0.0004, (v - 0.72) / 0.28), [x, z] = sq(a, k), y = 0.066 * smooth(0, 1, t) * (0.9 + 0.1 * t) + (v >= 0.72 ? 0.004 * (1 - (k / 0.064) ** 2) : 0); return V(O.x + x, O.y + y * 0.84 + z * (0.10 - 0.02 * t), O.z + z * 1.0 - y * 0.22); };
    h.put(kit.grid((u, v) => at(u * TAU, v), 40, 12, { closedU: true, flip: true }), 'head', { mat: m, outlineScale: 0.9 });
    T.cloth(kit.tube(kit.curve(Array.from({ length: 24 }, (_, i) => at(i / 24 * TAU, 0.03)), true), [0.0022, 0.0062], { segs: 48, radial: 6, closed: true, up: [0, 1, 0] }));
    for (const s of [1, -1]) h.ribbon(`rib${s > 0 ? 'L' : 'R'}`, [V(0.020 * s, 1.690, -0.110), V(0.026 * s, 1.650, -0.135), V(0.030 * s, 1.590, -0.140), V(0.034 * s, (fake && s > 0 ? 1.500 : 1.535), -0.140)], 0.0085, { segs: 3, m: T.band(), sway: 0.2 }); void onAxis; } };
const FRONT = { back: true, L: [] };
const hair = (ctx) => compose(ctx, { id: ctx.only === 'fhair' ? 'zhoux_hair' : 'zhou_hair', back: CAP, front: FRONT });
void stroke; void grad;
