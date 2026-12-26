// 墨長老：陣堂長老。一滴落下來的墨：尖頂的兜帽、圓肩、越往下越開的黑斗篷，下緣化成靛色的暈；裡面是靛袍，襬上銅綠線畫著陣圖。
// 手杖是他的陣筆（zhenbi.js），杖尾每點一次地就留下一點墨，兩秒多淡掉（ink.js）。
//   'mo:outfit' 衣裳與墨點、'mo:hair' 兜帽與鬢髮（兜帽跟著頭；說不戴就只剩頭）。
// 色槽：a_navy 玄黑、a_main 靛、a_teal 銅綠、hairband 深銅綠、gold 舊銅。
import { modes, band, DARK, lapel } from '../parts/robe_modes.js';
import { grad, stroke } from '../parts/broider.js';
import { compose } from '../parts/hair_set.js';
import { inkDots } from './ink.js';

const WH = '#f4f4f1', TL = '#4c9196', TLL = '#a9cfcd', NV = '#474b6e', { PI, sin, cos, abs, min, max, hypot } = Math, TAU = 2 * PI;
export const build = (ctx) => (ctx.only === 'hair' ? hair(ctx) : outfit(ctx));

/** 陣圖：同心圈、八方的爻、內接的方與星，線條手畫似的略斷 */
const array = (x, cx, cy, r, c, lw) => { x.save(); x.translate(cx, cy); x.strokeStyle = x.fillStyle = c; x.lineWidth = lw; for (const [k, a, b] of [[1, 0.1, 6.0], [0.92, 0.6, 6.7], [0.56, 0, 6.3], [0.20, 0, 6.3]]) { x.beginPath(); x.arc(0, 0, r * k, a, b); x.stroke(); } for (const t of [0, PI / 4]) { x.beginPath(); for (let i = 0; i <= 4; i++) x.lineTo(cos(i * PI / 2 + t) * r * 0.56, sin(i * PI / 2 + t) * r * 0.56); x.stroke(); }
  for (let g = 0; g < 8; g++) { x.save(); x.rotate(g * PI / 4); for (let i = 0; i < 3; i++) { const y = -r * (0.64 + i * 0.085), w = r * 0.26; if ((g >> i) & 1) x.fillRect(-w / 2, y, w, r * 0.040); else { x.fillRect(-w / 2, y, w * 0.42, r * 0.040); x.fillRect(w * 0.08, y, w * 0.42, r * 0.040); } } x.beginPath(); x.moveTo(0, -r * 0.20); x.lineTo(0, -r * 0.56); x.stroke(); x.restore(); } x.restore(); };
/** 墨暈：由下緣往上爬的深淺不一的水痕 */
const bleed = (x, w, h, y0, cs) => { let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); cs.forEach((c, k) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); const n = 26, b = y0 * (1 - k * 0.27); let py = h - b; x.lineTo(0, py); for (let i = 1; i <= n; i++) { const X = i / n * w, Y = h - b * (0.62 + 0.62 * r()); x.quadraticCurveTo(X - w / n / 2, min(py, Y) - b * 0.20 * r(), X, Y); py = Y; } x.lineTo(w, h); x.fill(); }); };

async function outfit(ctx) {
  const { kit, form, canvasTex, rest, rig } = ctx, { ease, smooth } = kit, id = 'mo', M = await modes(ctx, { id, xEnd: form.joints.L_hand[0] - 0.01, sleeveEase: ease([[0, 0.0050], [0.25, 0.0120], [0.6, 0.0200], [0.85, 0.0170], [1, 0.0110]]) }), { T, R, K } = M, { fy } = R, { fabric, q } = T, dark = (n, o = {}) => fabric(n, { ...DARK, ...(o.map ? {} : { color: NV }), ...o });
  await K.upper({ low: fy(1.16), xS: M.xh - 0.018, base: WH, ink: '210,210,206', seam: '#d4d4d0', cloth: { ...DARK, rim: 0.2 }, lapel: lapel(NV, TL, TLL, NV), edge: TL, clip: (p) => (p[2] > T.S[2] - 0.02 ? 1 : max(abs(p[0]) - 0.105 * q, T.yN - 0.32 * q - p[1])) });
  M.cuff(0.070, 0.000, dark('cuff', { map: canvasTex(512, 128, (x, w, h) => { x.fillStyle = NV; x.fillRect(0, 0, w, h); x.fillStyle = TL; for (const v of [0.10, 0.84]) x.fillRect(0, v * h, w, h * 0.05); for (let i = 0; i < 12; i++) { x.save(); x.translate((i + 0.5) * w / 12, h * 0.50); for (let k = 0; k < 3; k++) (i * 5 + k * 3) % 2 ? x.fillRect(-12, -14 + k * 11, 24, 5) : (x.fillRect(-12, -14 + k * 11, 10, 5), x.fillRect(2, -14 + k * 11, 10, 5)); x.restore(); } }) }), { e0: 0.0205, e1: 0.0150, edges: [0.0020, 0.0020] });
  const rows = M.flare(0.60, 0, 0.012);
  await M.skirt('skirt_side', { a0: -0.05, a1: PI + 0.02, y: (u) => 0.180 - 0.010 * u, rows, amp: 0.008, lining: fabric('skirt_lin', { side: ctx.GX.FrontSide, color: WH }), off: 0.0240, chains: 5, nu: 40, bw: 0.0070, rim: [0, 0, 0], cl: { ...DARK }, pleat: 9, pleatA: 0.42, pleatC: '206,206,202', wm: 640, stops: [[0, WH], [0.6, WH], [1, '#c8c8c4']], knee: (u) => 0.65 * max(0, 1 - u * 1.8), kneeTo: [0.9, 0.7], art: (x, w, h, P) => { array(x, w * 0.17, h - 300, 118, TLL, 3.0); array(x, w * 0.62, h - 250, 90, TL, 2.4); bleed(x, w, h, 150, ['rgba(71,75,110,.35)', 'rgba(71,75,110,.55)', NV]); x.fillStyle = NV; x.fillRect(0, 0, 34, h); x.fillStyle = TL; x.fillRect(34, 0, 3, h - 60); } });
  await M.slacks({ ...DARK, color: NV }, { bottom: 0.150, e1: 0.013 }); await M.shoes({ top: 0.215, base: NV, cl: DARK, sole: '#c9c6bd', gold: null, paint: (x, w, h, Y) => { x.fillStyle = TL; x.fillRect(0, Y(0.110), w, 4); } });
  await M.waist({ y0: 1.086, y1: 1.170, color: NV, edge: 0.0022, paint: (x, w, h) => { T.weave(x, w, h, '#6a6e92', 0.35, 6); x.strokeStyle = TL; x.lineWidth = 6; for (let i = 0; i < 9; i++) { const X = (i + 0.5) * w / 9; x.strokeRect(X - 28, h * 0.32, 56, h * 0.36); } } });
  const rib = M.ribbon('tail', [[0, NV], [1, NV]], TL, (x, w, h) => { x.fillStyle = TL; for (let i = 0; i < 3; i++) x.fillRect(w * 0.25, h - 36 - i * 10, w * 0.5, 4); }, DARK); await M.tie({ a: 0.34, y: 1.128, g: 0.0230, s: 0, mat: rib, rows, tails: [[0.03, 0.52, 0.0150, 0.056, rib], [-0.09, 0.44, 0.0140, 0.054, rib]] });
  /* 陣盤：腰前一枚舊銅圓盤，三圈刻紋 */
  { const D = [kit.lathe([[0.0001, 0.0060], [0.0110, 0.0060], [0.0120, 0.0040], [0.0200, 0.0042], [0.0210, 0.0058], [0.0230, 0.0058], [0.0240, 0.0036], [0.0330, 0.0034], [0.0345, 0.0056], [0.0375, 0.0050], [0.0385, 0], [0.0001, -0.0010]].reverse(), [0, 0, 0], 28)]; for (let i = 0; i < 8; i++) { const a = i * PI / 4, b = kit.plate([[-0.0032, -0.0014], [0.0032, -0.0014], [0.0032, 0.0014], [-0.0032, 0.0014]], 0.0022, 0.0004); D.push(kit.xf(kit.xf(b, { r: [-PI / 2, 0, 0], p: [0, 0.0040, 0.0285] }), { r: [0, a, 0] })); } T.onBelt(kit.xf(kit.merge(D), { r: [PI / 2, 0, 0] }), 0, fy(1.128), 0.0190, T.gold); }
  await rest();
  /* 斗篷：及踝、越往下越圓；下緣墨暈成靛 */
  const cloak = dark('cape', { spec: '#0a0a12', map: R.panelArt(1024, 1024, 900, 1250, (x, w, h) => { grad(x, 0, 0, w, h, [[0, NV], [1, NV]]); x.save(); x.globalAlpha = 0.6; M.pleats(x, w, h, 13, 0.34, '26,26,44'); x.restore(); x.save(); x.beginPath(); x.rect(0, 0, w, h - 26); x.clip(); bleed(x, w, h, 300, ['rgba(244,244,241,.10)', 'rgba(244,244,241,.13)', 'rgba(76,145,150,.20)']); x.restore(); for (const f of [1, -1]) for (const [u, d, r] of [[0.23, 610, 150], [0.36, 330, 74]]) { x.globalAlpha = 0.5; array(x, w * (0.5 + f * u), h - d, f > 0 ? r : r * 0.8, TL, 2.6); } x.globalAlpha = 0.9; array(x, w * 0.5, h - 900, 104, TL, 3); x.globalAlpha = 1; band(x, w, h, () => 0, 7, 12, TL, null); }) });
  await M.cape({ y0: 0.006, y1: (u) => 0.170 + 0.020 * abs(2 * u - 1) ** 2, w0: 0.152, w1: 0.262, a1: 2.45, whole: true, n: 7, nu: 36, nv: 34, rows: M.flare(1.34, 0.016), mat: cloak, lining: fabric('cape_in', { side: ctx.GX.FrontSide, ...DARK, color: WH }), off: 0.032, lift: 0.022, edge: 0.0030 });
  const r0 = (o) => { const f = (t) => o * q * (1 + 0.05 * cos(t * 2)); f.max = o * 1.1; return f; }, open = ease([[T.yN - 0.26, 0.112], [T.yN - 0.10, 0.026], [T.yN - 0.050, 0.003], [T.yN, 0.002]]);
  M.collarPiece(r0(0.250), dark('mantle', { spec: '#0a0a12', map: canvasTex(1024, 512, (x, w, h) => { x.fillStyle = NV; x.fillRect(0, 0, w, h); x.save(); x.scale(w / 1200, h / 288); for (let i = 0; i < 26; i++) { const X = i * 48 + 10; x.strokeStyle = 'rgba(26,26,44,.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(X, 20); x.quadraticCurveTo(X + 10, 150, X + 4 * sin(i), 288); x.stroke(); } band(x, 1200, 288, () => 0, 12, 17, TL, null); band(x, 1200, 288, () => 0, 24, 26, TL, null); x.restore(); }) }), { off: 0.0190, open }); await rest();
  M.cowl({ color: NV, fold: '#2c2e46', light: '#6a6e92', h: 0.072, r: 0.052 }); M.stick(kit.merge([kit.xf(kit.lathe([[0.0001, 0.0050], [0.0085, 0.0045], [0.0100, 0.0020], [0.0170, 0.0030], [0.0190, 0.0010], [0.0190, -0.0010]].reverse(), [0, 0, 0], 22), { r: [PI / 2, 0, 0] })]), [0, T.S[1] - 0.056 * q, 0.13], T.gold, { off: 0.0270 });
  { const drop = inkDots(ctx, { name: 'mo_ink', n: 7, r: 0.040, mat: ctx.toon({ name: 'mo_ink', kind: 'cloth', tint: 'A', color: NV, recv: 0, rim: 0, spec: '#000000' }) }), last = new ctx.GX.Vector3(9, 9, 9), p = new ctx.GX.Vector3(); let was = false;
    rig.updaters.push(() => { const d = !!rig.tipDown; rig.tipDown = false; if (d && !was) { rig.root.localToWorld(p.copy(rig.tipAt)); p.y += 0.004; if (p.distanceTo(last) > 0.12) { drop(p); last.copy(p); } } was = d; }); }
  void smooth; void stroke; void hypot;
}

/* 兜帽：尖頂往後的一滴，前緣一線銅綠；兩側垂到肩上，跟斗篷的領接住。裡面只有往後攏的短髮和兩鬢 */
const HOOD = { opt: { pole: [0, 0.80, -0.60], ring: 0.44, tip: 0.35 }, under: async (h) => { h.shell({ off: 0.0004 }); h.fade(); },
  build(h, ctx) { const { V } = h, { kit } = ctx, { lerp, smooth, clamp } = kit, C = [0, 1.590, -0.010], DY = ctx.form.headDy, low = 1.420, m = ctx.toon({ name: 'mo_hood', kind: 'cloth', color: NV, ...DARK, side: ctx.GX.DoubleSide, recv: 0.5 });
    const at = (u, v, o = 0) => { const w = (u - 0.5) * 2, s = Math.sign(w) || 1, t = abs(w), f = Math.pow(max(0, 1 - v ** 2.25), 0.5), fold = 0.0030 * sin(v * 11 + w * 4) * smooth(0.1, 0.4, v), rx = 0.1120 + o + fold, ry = 0.1230 + o; let x, y, z = lerp(0.066, -0.150, v);
      if (t < 0.55) { const a = t / 0.55 * PI / 2; x = s * sin(a) * rx * f; y = C[1] + cos(a) * ry * (0.30 + 0.70 * f) * lerp(0.87, 1, smooth(0, 0.60, v)) + 0.054 * Math.exp(-(((v - 0.72) / 0.15) ** 2)) * cos(a) ** 5; z += 0.012 * cos(a) ** 2 * (1 - v) - 0.040 * cos(a) ** 5 * Math.exp(-(((v - 0.70) / 0.20) ** 2)); } else { const k = (t - 0.55) / 0.45; x = s * (rx * lerp(f, max(f, 0.62 * (1 - smooth(0.62, 0.97, v))), k * k) * (1 - 0.10 * sin(PI * k)) + 0.012 * k * k); y = lerp(C[1], low - 0.060 * v, k); z += -0.022 * smooth(0, 1, k) * (1 - v) + 0.092 * k * smooth(0.30, 1, v); }
      x *= 1 - 1.05 * smooth(0.80, 0.965, v); return V(x, y, z); }; /* 後面收攏成一道縫 */
    const skin = (p) => { const k = smooth(1.505, 1.430, p[1] - DY); return [['head', 1 - k], ['chest', k]]; };
    h.put(kit.shell((u, v) => at(u, v * 0.985, 0.0), 44, 18, { thickness: 0.0042 }), skin, { mat: m, outlineScale: 1 });
    h.put(kit.tube(kit.curve(Array.from({ length: 36 }, (_, i) => at(0.004 + 0.992 * i / 35, 0.0))), [0.0034, 0.0044], { segs: 60, radial: 6 }), skin, { mat: ctx.toon({ name: 'mo_hoodrim', kind: 'cloth', color: TL, recv: 0.4, line: '#23263c' }), outlineScale: 0.7 }); void clamp; } };
const FRONT = { back: true, L: [[0, 0.0085, 1, [0.0640, 1.622, 0.036], [0.0770, 1.590, 0.030], [0.0820, 1.552, 0.024], [0.0800, 1.510, 0.024], [0.0770, 1.470, 0.030]], [0, 0.0055, 2, [0.0720, 1.606, 0.034], [0.0840, 1.565, 0.026], [0.0850, 1.520, 0.024], [0.0800, 1.485, 0.034]]] };
const hair = (ctx) => compose(ctx, { id: 'mo_hair', back: HOOD, front: FRONT });
