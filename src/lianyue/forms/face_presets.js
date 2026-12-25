// 臉型：把一份底稿變成不同的人。這裡是男性八種（青年、成年共用）與共用的換臉函式 shapeFace；女性在 face_women.js、長者在 face_elder.js、幼年在 face_child.js。
//   look.face = { type: 'm_refined', lids: 'e_fox', brow: 'b_flying', nose: 'n_slim', lips: 'l_thin', beard: 'h_goat', mark: 'k_tear', age: 'a_light' }
// 建立角色時決定（和 form 一樣，之後要換就重建）。沒有寫 type 就是底稿本人（主角），仍可單獨換掉某一項五官。代號不再改名。
import { makeFace, faceHandles } from '../core/face.js';
import { LIDS, BROWS, NOSES, LIPS, setEyes, dress } from './features.js';
const EY = 1.5250, lerp = (a, b, t) => a + (b - a) * t;
export const pack = (spec) => { const F = makeFace(spec); return { spec, F, eye: [F.EYE.x, F.EYE.y], mouthY: F.MY, chinY: F.chinY, handles: faceHandles(F) }; };
/** 分段線性：高度 → 倍率 */
const ramp = (pts) => (y) => { if (y <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (y - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts.at(-1)[1]; };
/** 方臉的橫斷面：中段（顴、眼）也撐得比較平 */
export const SQUARE = [[1.445, 2.2], [1.470, 2.6], [1.500, 2.95], [1.5250, 3.1], [1.5450, 2.8], [1.572, 2.3], [1.600, 2.1]];

/**
 * long 眼睛以下的長度倍率；chin 頦、jaw 下顎、cheek 顴、temple 顳 的寬度倍率；edge 下顎線前後（公尺，負＝下顎角往前、較方）；gap 眼距；eyeK 眼的大小；low 眉往下壓（公釐，負＝抬高）；hair 髮際覆寫。
 * shape、paint 直接覆寫底稿；lids／brow／nose／lips 是這張臉配好的五官，造型裡可逐項換掉。
 */
export const FACES_M = {
  m_refined: { name: '清俊', who: ['m'], long: 1.065, chin: 1.02, jaw: 0.935, cheek: 0.95, temple: 0.985, edge: 0.002, gap: -0.0003, low: -1.2, shape: { apple: 0.6, zygoma: 2.6, hollow: 1.2, brow: 2.4, chin: 3.0, chinW: 9, jaw: 1.2 }, lids: 'e_fox', brow: 'b_flying', nose: 'n_slim', lips: 'l_smile', paint: { blush: 0.09 } },
  m_upright: { name: '劍眉方正', who: ['m'], long: 1.015, chin: 1.45, jaw: 1.17, cheek: 1.03, temple: 1.01, edge: -0.009, eyeK: 0.98, shape: { apple: 0.2, zygoma: 1.8, brow: 3.2, hollow: 0.5, chin: 3.2, chinW: 14, jaw: 2.8 }, square: SQUARE, ear: 1.06, lids: 'e_almond', brow: 'b_sword', nose: 'n_straight', lips: 'l_thin', paint: { nose: 0.85, contour: 0.10 } },
  m_oval: { name: '溫潤鵝蛋', who: ['m'], long: 0.985, chin: 1.20, jaw: 1.09, cheek: 1.035, temple: 0.985, edge: 0.005, gap: 0.0006, low: -1.6, shape: { apple: 1.7, inner: 2.3, socket: 3.0, zygoma: 0.8, brow: 1.8, nasion: 3.0, hollow: 0.2, chin: 2.6, chinW: 11, groove: 2.2, jaw: 0.6 }, lids: 'e_droop', brow: 'b_straight', nose: 'n_straight', lips: 'l_full', paint: { blush: 0.18, plane: 0.75 } },
  m_scholar: { name: '寬額書生', who: ['m'], long: 1.010, chin: 1.00, jaw: 0.915, cheek: 1.0, temple: 1.065, edge: 0.004, gap: 0.0002, low: -2.2, eyeK: 0.95, shape: { apple: 0.9, zygoma: 1.8, hollow: 0.8, brow: 1.6, nasion: 3.0, fore: 3.6, chin: 2.6, chinW: 8, groove: 2.2, jaw: 0.4 }, lids: 'e_phoenix', brow: 'b_arch', nose: 'n_slim', lips: 'l_small', hair: { up: -0.0050, peak: 0.2 }, paint: { blush: 0.07, plane: 0.85 } },
  m_martial: { name: '稜角武人', who: ['m'], long: 1.05, chin: 1.40, jaw: 1.15, cheek: 1.045, temple: 0.985, edge: -0.012, eyeK: 0.95, low: 1.2, shape: { apple: 0, inner: 3.6, socket: 5.0, zygoma: 4.2, brow: 4.4, nasion: 4.0, hollow: 2.6, chin: 3.8, chinW: 13, groove: 3.0, jaw: 3.8 }, square: SQUARE, ear: 1.06, lids: 'e_single', brow: 'b_cut', nose: 'n_hook', lips: 'l_down', paint: { nose: 1.0, under: 0.6, plane: 1.3, contour: 0.18, cheek: 0.55 } },
  m_boyish: { name: '圓朗少年相', who: ['m'], long: 0.915, chin: 1.12, jaw: 1.12, cheek: 1.07, temple: 0.995, edge: 0.005, gap: 0.0006, eyeK: 1.07, low: -1.8, shape: { apple: 2.4, inner: 2.1, socket: 2.5, zygoma: 0.8, brow: 1.8, nasion: 3.2, hollow: 0, chin: 2.6, chinW: 10, groove: 2.2, jaw: 0.8 }, lids: 'e_round', brow: 'b_short', nose: 'n_up', lips: 'l_smile', paint: { blush: 0.24, plane: 0.7 } },
  m_cold: { name: '瘦削冷面', who: ['m'], long: 1.09, chin: 1.0, jaw: 0.95, cheek: 0.955, temple: 0.975, edge: -0.004, gap: -0.0005, eyeK: 0.96, shape: { apple: 0, inner: 3.5, socket: 4.8, zygoma: 4.0, brow: 3.4, nasion: 3.2, hollow: 2.6, chin: 3.4, chinW: 9, groove: 2.8, jaw: 2.2 }, lids: 'e_cold', brow: 'b_straight', nose: 'n_straight', lips: 'l_thin', paint: { blush: 0.02, plane: 1.35, lip: 0.40, shadow: 0.62, cheek: 0.5 } },
  m_solid: { name: '厚實敦厚', who: ['m'], long: 0.97, chin: 1.75, jaw: 1.26, cheek: 1.10, temple: 1.005, edge: 0.001, gap: 0.0010, eyeK: 0.93, shape: { apple: 2.2, inner: 2.6, socket: 3.2, zygoma: 1.4, brow: 3.0, nasion: 3.4, hollow: 0, chin: 3.0, chinW: 15, groove: 2.6, jaw: 1.6 }, square: SQUARE, ear: 1.12, lids: 'e_smile', brow: 'b_heavy', nose: 'n_broad', lips: 'l_wide', paint: { nose: 0.95, under: 0.6, blush: 0.16, plane: 0.85 } },
};
const ONE = { long: 1, chin: 1, jaw: 1, cheek: 1, temple: 1, edge: 0 };

/** 把一種臉型的資料套到一份規格上。T.nose、T.mouth 是五官表裡的那一列（不寫＝不動） */
export function shapeFace(sp, T0) {
  const kA = Math.min(1, (0.0222 / sp.sect[2][1]) ** 2) /* 成年底稿本來就下顎寬、臉長，加寬加長要打折 */, wide = (v) => (v > 1 ? 1 + (v - 1) * kA : v), T = { ...ONE, ...T0 }; for (const k of ['chin', 'jaw', 'long']) T[k] = wide(T[k]);
  const y0 = sp.sect[0][0], L = EY - y0, fy = (y) => (y < EY ? EY - (EY - y) * T.long : y), at = (k) => EY - L * k; // k：1 頦尖 → 0 眼
  const W = ramp([[at(0.92), T.chin], [at(0.78), lerp(T.chin, T.jaw, 0.62)], [at(0.60), T.jaw], [at(0.42), lerp(T.jaw, T.cheek, 0.55)], [at(0.20), T.cheek], [EY + 0.02, lerp(T.cheek, T.temple, 0.7)], [1.585, T.temple]]), D = (y) => T.edge * Math.max(0, 1 - Math.abs((EY - y) / L - 0.58) / 0.42);
  const n = T.nose || { h: 1, wide: 1, wing: sp.nose.wing, bridge: 1 }, m = T.mouth || { w: 1, up: 1, lo: 1, curve: sp.mouth.curve }, ny = (y) => fy(y) + (n.up || 0) * Math.max(0, 1 - Math.abs(y - 1.494) / 0.03), top = sp.nose.profile.reduce((a, r) => (r[1] > a[1] ? r : a))[0], w8 = W(1.508);
  return { ...sp, sect: sp.sect.map(([y, w, zf, zc, zb]) => [fy(y), w * W(y), zf, zc + D(y), zb]), shape: { ...sp.shape, ...T.shape }, square: T.square || sp.square, eye: { ...sp.eye, x: sp.eye.x + (T.gap || 0) }, hairline: { ...sp.hairline, ...T.hair },
    nose: { ...sp.nose, h: sp.nose.h * n.h, wing: n.wing, wingX: T.nose ? 7.2 * Math.sqrt(n.wide) : sp.nose.wingX, profile: sp.nose.profile.map(([y, v]) => [ny(y), y > top && v > 0 ? Math.min(0.985, v * lerp(1, n.bridge, Math.min(1, (y - top) / 0.018))) : v]), width: sp.nose.width.map(([y, w], i) => [ny(y), w * lerp(n.wide, 1, i / (sp.nose.width.length - 1))]) },
    mouth: { ...sp.mouth, y: fy(sp.mouth.y), w: sp.mouth.w * m.w, up: sp.mouth.up * m.up, lo: sp.mouth.lo * m.lo, curve: m.curve, bow: m.bow ?? sp.mouth.bow, grin: m.grin, muzzle: sp.mouth.muzzle.map(([y, v]) => [fy(y), v]) }, ear: { o: [sp.ear.o[0] * w8, sp.ear.o[1], sp.ear.o[2]], k: sp.ear.k * (T.ear || 1) }, paint: { ...sp.paint, ...(T.paint || {}) } };
}
/** 底稿 base ＋ 臉型 T（可空）＋ 選好的五官 sel → 規格。sex：'m' 'f' 'c'；k 眼的開度、low 眉往下壓 */
export function faceSpec(base, T, sel, sex, k0 = 1, low0 = 0) {
  const k = k0 * (T?.eyeK || 1), low = low0 + (T?.low || 0);
  const g = (key, t) => t[sel[key]] || (T && (T[key]?.name ? T[key] : t[T[key]])); // 人物可以直接寫一組自己的五官
  return dress(setEyes(shapeFace(base, { ...T, nose: g('nose', NOSES), mouth: g('lips', LIPS) }), g('lids', LIDS), g('brow', BROWS), sex, k, low, T?.eyeK || 1), sel, T);
}
/** 男性：底稿（青年／成年）→ 套好的臉 */
export const manFace = (base, stage, sel) => { const a = stage === 'adult', T = sel.type?.shape ? sel.type : FACES_M[sel.type], s = faceSpec(base, T, sel, 'm', a ? 0.88 : 1, a ? 3.4 : 0); if (a && (T || sel.brow)) s.brow.half *= 1.2; if (a && T) s.nose.h *= 0.94; if (a && T && !sel.age) { s.paint.fold = 0.03; s.paint.contour = T.paint?.contour ?? 0.16; } return pack(s); };
