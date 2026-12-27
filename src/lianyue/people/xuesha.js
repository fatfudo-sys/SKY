// 血煞真人：幽冥血魔殿的青州壇主。高大、端正、慈和，兩幅大袖張開像拉開的帷幕。深絳與黑的長袍，象牙色的領；衣上的紋樣全是血絡。
//   'xuesha:outfit' 衣裳、'xuesha:hair' 髮。色槽：a_teal 深絳、a_navy 黑、a_main 象牙、gold 舊金、hairband 深絳。鬢角的血紋寫在臉上（forms/people.js 的 k_xuewen）；慢半拍的影子在 src/xx/51-hero-body.js。
import { modes, band, DARK } from '../parts/robe_modes.js';
import { grad, stroke } from '../parts/broider.js';
import { compose, BACKS } from '../parts/hair_set.js';
import { thin } from './xuansong.js';
import { fine } from './hanli.js';

const WH = '#f4f4f1', TL = '#4c9196', TLD = '#2f666c', NV = '#474b6e', DK = '#343850', G = '#d8b77a', { PI, sin, cos, abs } = Math, TAU = 2 * PI;
export const build = (ctx) => (ctx.only === 'hair' ? hair(thin(ctx, 1.35)) : outfit(fine(ctx, 1.4, /^xs_wide$/, 0.30, { outline: false })));
/* 掌心朝上時袖子頂端會擰過去，前後兩層交錯：大袖不描邊，免得露出一道深藍（袖緣本來就是黑的） */
/** 血絡：由一點往下分岔的細線，像葉脈，也像血管 */
const veins = (x, cx, cy, a, l, w, c, n = 0) => { const e = [cx + cos(a) * l, cy + sin(a) * l], b = 0.16 * sin(cx * 0.7 + n * 3); stroke(x, (t) => [cx + cos(a + b * sin(t * PI)) * l * t, cy + sin(a + b * sin(t * PI)) * l * t], w, c, { a: 1, b: 0.6, m: 0, n: 8 }); if (n < 3) for (const s of [1, -1]) veins(x, ...e, a + s * (0.36 + 0.10 * sin(e[0])), l * (0.70 + 0.10 * s), w * 0.62, c, n + 1); };

async function outfit(ctx) {
  const { kit, form, canvasTex, rest } = ctx, { ease } = kit, id = 'xs', J = form.joints, xS = J.L_forearm[0] - 0.030, M = await modes(ctx, { id, xEnd: xS + 0.03, ease: 0.0080, sleeveEase: ease([[0, 0.0060], [0.3, 0.0120], [1, 0.0150]]) }), { T, R, K } = M, { fy } = R, { fabric } = T;
  await K.upper({ low: fy(1.10), xS, base: TL, edge: NV, seam: TLD, ink: '40,8,16', cloth: DARK, up: 0.050, wide: 0.062, lapel: (x, w, h) => { x.fillStyle = WH; x.fillRect(0, 0, w, h); x.fillStyle = NV; x.fillRect(0, 0, w * 0.24, h); x.fillStyle = G; x.fillRect(w * 0.24, 0, 2, h); x.fillRect(w - 8, 0, 2, h); } });
  /* 大袖：外黑內象牙，一道道直褶垂到膝，張開手就是兩片帷幕 */
  await M.wide({ xS, drop: 0.66, sq: 0.92, cl: DARK, d1: 0.004, cuffC: TL, cuffG: G, back: 0.050, corner: 0.06, pic: (x, w, h) => { grad(x, 0, 0, w, h, [[0, TL], [0.55, TL], [1, NV]]); M.pleats(x, w, h, 7, 0.30, '40,10,30'); for (let i = 0; i < 6; i++) veins(x, (i + 0.5) * w / 6, h * 0.30, PI / 2 + 0.10 * sin(i * 2), h * 0.16, 3.0, G); x.fillStyle = NV; x.fillRect(w - 22, 0, 22, h); x.fillRect(0, h - 34, w, 34); x.fillStyle = G; x.fillRect(w - 25, 0, 2.4, h - 34); x.fillRect(0, h - 38, w, 3); }, lin: fabric('wide_lin', { side: ctx.GX.DoubleSide, map: canvasTex(64, 256, (x, w, h) => grad(x, 0, 0, w, h, [[0, '#dcdad2'], [1, WH]])), hook: M.back(0.022) }), len: 0, inner: TL });
  /* 長袍：黑，正面中央一幅深絳，下緣血絡往上長 */
  const rows = [[1.25, 0.110, 0.004, 0.090, 0.080], [1.10, 0.122, 0.004, 0.100, 0.092], [1.00, 0.150, 0.000, 0.116, 0.114], [0.86, 0.178, -0.004, 0.138, 0.140], [0.62, 0.216, -0.010, 0.168, 0.186], [0.36, 0.256, -0.020, 0.200, 0.236], [0.10, 0.300, -0.030, 0.236, 0.294]];
  const F2 = await M.round('skirt_side', { y: (u) => 0.082 + 0.004 * cos((u - 0.5) * TAU), rows, amp: 0.010, off: 0.0250, chains: 8, nu: 64, cl: DARK, stops: [[0, NV], [0.6, NV], [1, DK]], pleat: 15, pleatA: 0.26, pleatC: '16,10,20', wm: 1400, tw: 2048, lining: fabric('hemin', { color: TLD, side: ctx.GX.FrontSide }), legs: 0.34, art: (x, w, h, P) => { band(x, w, h, P, 0, 12, G, null); band(x, w, h, P, 17, 40, TL, null); for (let i = 0; i < 16; i++) veins(x, (i + 0.5) * w / 16, h - 46, -PI / 2 + 0.16 * sin(i * 2.1), 92 + 34 * sin(i * 1.7), 7, TL); } });
  await M.over(F2, 'slab', { y: (u) => 0.150 - 0.030 * (1 - abs(2 * u - 1)), span: (v) => [-0.36 + 0.06 * v, 0.36 - 0.06 * v], off: 0.0140, wm: 230, nu: 12, nv: 22, cl: DARK, stops: [[0, TL], [1, TL]], pleat: 4, pleatA: 0.20, pleatC: '40,8,20', art: (x, w, h) => { x.fillStyle = WH; for (const u of [0, w - 12]) x.fillRect(u, 0, 12, h); x.fillStyle = G; for (const u of [16, w - 19]) x.fillRect(u, 0, 3, h); veins(x, w / 2, h * 0.30, PI / 2, h * 0.20, 11, G); } });
  await M.slacks({ ...DARK, color: DK }, { bottom: 0.140, e1: 0.004, under: 0.17 }); await M.shoes({ top: 0.185, base: NV, cl: DARK, sole: DK, gold: null });
  await M.waist({ y0: 1.050, y1: 1.165, off: 0.0160, bulge: 0.002, kick: 0.003, edge: 0.0028, color: NV, cl: DARK, paint: (x, w, h) => { M.pleats(x, w, h, 26, 0.22, '16,10,20'); x.fillStyle = TL; x.fillRect(0, h * 0.40, w, h * 0.20); } });
  /* 扣：一枚象牙的半月 */
  const ivory = ctx.toon({ name: 'xs_ivory', kind: 'jade', tint: false, color: '#efe3c8', shade: '#c9ac8c', shade2: '#a98870', line: '#4a2a20' }), O = []; for (let i = 0; i <= 14; i++) { const a = PI * (1.12 + 0.76 * i / 14 * 1.0); O.push([cos(a) * 0.036, sin(a) * 0.036 + 0.014]); } for (let i = 14; i >= 0; i--) { const a = PI * (1.12 + 0.76 * i / 14); O.push([cos(a) * 0.035, sin(a) * 0.019 + 0.012]); } T.onBelt(kit.plate(O, 0.0080, 0.0022), 0, fy(1.108), 0.0240, ivory); await rest();
  const rib = M.ribbon('rib', [[0, TL], [1, TLD]], G, (x, w, h) => veins(x, w / 2, h - 20, -PI / 2, 40, 5, G), DARK); await M.tie({ a: 0.30, y: 1.070, g: 0.0280, s: 0, mat: rib, trim: null, center: false, name: 'skirt_ribL', rows, tails: [[0.03, 0.62, 0.0190, 0.060]] }); await M.tie({ a: -0.30, y: 1.070, g: 0.0280, s: 0, mat: rib, trim: null, center: false, name: 'skirt_ribR', rows, tails: [[-0.03, 0.62, 0.0190, 0.060]] });
  /* 肩：黑披領，象牙滾邊，兩角往外斜出去，撐起整個人的寬 */
  const { q } = T, r = (t) => q * (0.140 + 0.098 * abs(sin(t)) ** 1.8); r.max = 0.25; M.collarPiece(r, fabric('mantle', { ...DARK, map: canvasTex(1024, 256, (x, w, h) => { grad(x, 0, 0, w, h, [[0, NV], [1, DK]]); x.fillStyle = WH; x.fillRect(0, h * 0.84, w, h * 0.07); for (let i = 0; i < 9; i++) veins(x, (i + 0.5) * w / 9, h * 0.80, -PI / 2, 42, 6, TL); }) }), { off: 0.0170, open: (y) => 0.034 + 0.10 * Math.max(0, T.yN - y), trim: [0.0030, 0.0022] }); await rest();
}

/* 髮：鐵灰，一絲不亂地往後梳，上半束進一只矮矮的象牙冠，其餘披滿整片背；兩鬢各垂一綹 */
const FRONT = { back: true, temple: 0, sweep: { n: 11, o: 0.0125, end: 0.0140 }, L: [], fall: [[1, { w: 0.0105, y1: 1.130, curl: 0.002, tint: 1 }], [-1, { w: 0.0105, y1: 1.130, curl: 0.002, tint: 1 }]] };
const hair = (ctx) => compose(ctx, { id: 'xs_hair', back: { ...BACKS.b_half }, front: FRONT });
