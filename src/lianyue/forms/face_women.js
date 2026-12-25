// 女性臉型：一份青年底稿、一份成年底稿，加上八種臉（骨架＋自己配好的眼眉鼻嘴）。欄位說明見 docs/modules/figures-form.md。
// 底稿不是漣月：下巴往前、鼻根與眉骨有轉折、唇下溝清楚（擁有者對側面的意見），頸由 female.js 的表決定。
import { makeFace, faceHandles } from '../core/face.js';
import { shapeFace } from './face_presets.js';
import { LIDS, BROWS, NOSES, LIPS, setEyes } from './features.js';

const youth = {
  sect: [
    [1.4325, 0.0000, 0.0645, 0.0645, 0.0645], [1.4345, 0.0098, 0.0699, 0.0600, 0.0475], [1.4398, 0.0178, 0.0743, 0.0530, 0.0290], [1.4500, 0.0300, 0.0766, 0.0375, 0.0030],
    [1.4655, 0.0452, 0.0786, 0.0205, -0.0290], [1.4795, 0.0556, 0.0790, 0.0128, -0.0510], [1.5000, 0.0654, 0.0792, 0.0100, -0.0680], [1.5240, 0.0726, 0.0790, 0.0078, -0.0880],
    [1.5500, 0.0773, 0.0818, -0.0032, -0.1000], [1.5850, 0.0819, 0.0842, -0.0110, -0.1072],
  ], crown: 0.0992,
  shape: { apple: 1.6, inner: 2.2, socket: 3.3, zygoma: 1.5, brow: 1.0, browY: 1.5460, nasion: 2.2, fore: 2.2, hollow: 0, chin: 2.0, chinW: 8.5, groove: 1.7, jaw: 0.3 },
  eye: { x: 0.0398 }, lash: { thick: 3.5, wing: 1, lower: 0.9, curl: 1 },
  nose: { h: 16.2, pow: 1.8, wing: 0.5, wingX: 6.0, profile: [[1.4806, 0], [1.4840, 0.22], [1.4874, 0.56], [1.4914, 0.90], [1.4952, 1], [1.4990, 0.92], [1.5035, 0.74], [1.5095, 0.53], [1.5165, 0.35], [1.5245, 0.20], [1.5330, 0.09], [1.5420, 0.04], [1.5520, 0]],
    width: [[1.4830, 5.8], [1.4945, 4.5], [1.5050, 3.8], [1.5220, 4.4], [1.5440, 6.6]] },
  mouth: { y: 1.4668, w: 14.2, muzzleW: 10.5, up: 3.1, lo: 4.2, curve: 1.9, bow: 0.8,
    muzzle: [[1.4480, 0], [1.4545, 0.1], [1.4592, 1.0], [1.4630, 3.5], [1.4651, 3.3], [1.4668, 2.0], [1.4690, 3.6], [1.4722, 4.4], [1.4760, 3.4], [1.4810, 2.5], [1.4870, 1.7], [1.4935, 0]] },
  ear: { o: [0.0664, 1.5075, -0.0125], k: 0.98 },
  paint: { blush: 0.22, shadow: 0.24, lip: 0.69, lipC: '#ec958d', under: 0.22, nose: 0.20, lines: 0, side: 0.16, cheek: 0.06, plane: 0.55 },
  hairline: { up: 0.0005, peak: 0.5, temple: 0.001, side: 0.012 },
};
// 成年：同一個人長大。下半臉長三公釐、下顎角實一點、頰略收、眼略扁，腮紅淡、唇色深。
const adult = { ...youth,
  sect: youth.sect.map(([y, w, a, b, c], i) => [y < 1.525 ? 1.525 - (1.525 - y) * 1.032 : y, w * [1, 1.06, 1.05, 1.04, 1.03, 1.015, 0.995, 0.998, 1, 1][i], a + 0.0004, b, c]),
  shape: { ...youth.shape, apple: 0.9, zygoma: 2.2, hollow: 0.8, brow: 1.4, nasion: 2.5, inner: 2.6, socket: 3.7, chin: 2.2, jaw: 0.8 },
  nose: { ...youth.nose, h: 16.9, profile: youth.nose.profile.map(([y, v]) => [y < 1.525 ? 1.525 - (1.525 - y) * 1.03 : y, v]), width: youth.nose.width.map(([y, w]) => [y - 0.0008, w]) },
  mouth: { ...youth.mouth, y: 1.4650, w: 14.9, up: 3.2, lo: 4.4, muzzle: youth.mouth.muzzle.map(([y, v]) => [y - 0.0018, v]) },
  paint: { ...youth.paint, blush: 0.13, lip: 0.69, lipC: '#e48a83', nose: 0.27, side: 0.26, cheek: 0.14, plane: 0.68, bag: 0.08 },
};
/**
 * 八種臉。骨架欄位同 face_presets.js 的 FACE_TYPES（long 眼下長度、chin 頦、jaw 下顎、cheek 顴、temple 顳、edge 下顎線前後）；
 * lids／brow／nose／lips 是這張臉自己配的五官代號，可以在造型裡逐項換掉。gap 眼距（公尺）。
 */
export const FACES_F = {
  f_egg: { name: '鵝蛋', who: ['f'], long: 1, chin: 1.06, jaw: 1.02, cheek: 1, temple: 1, edge: 0, lids: 'e_almond', brow: 'b_willow', nose: 'n_straight', lips: 'l_small' },
  f_seed: { name: '瓜子', who: ['f'], long: 1.035, chin: 0.80, jaw: 0.925, cheek: 0.99, temple: 1, edge: 0.002, gap: -0.0004, shape: { apple: 0.9, zygoma: 2.2, hollow: 0.6, chin: 2.3, chinW: 7 }, lids: 'e_fox', brow: 'b_arch', nose: 'n_slim', lips: 'l_smile', paint: { blush: 0.14, plane: 0.65 } },
  f_round: { name: '圓臉', who: ['f'], long: 0.925, chin: 1.36, jaw: 1.135, cheek: 1.045, temple: 1, edge: 0.004, gap: 0.0010, shape: { apple: 2.8, zygoma: 0.8, socket: 2.6, chin: 1.6, chinW: 10, groove: 1.6, jaw: 0 }, lids: 'e_round', brow: 'b_short', nose: 'n_up', lips: 'l_smile', paint: { blush: 0.32, plane: 0.4 } },
  f_diamond: { name: '菱形', who: ['f'], long: 1.03, chin: 0.88, jaw: 0.945, cheek: 1.025, temple: 0.955, edge: -0.002, gap: 0.0002, shape: { apple: 0.6, zygoma: 3.6, hollow: 1.6, brow: 1.8, nasion: 2.7, chin: 2.3, jaw: 0.5 }, lids: 'e_phoenix', brow: 'b_flying', nose: 'n_slim', lips: 'l_full', paint: { blush: 0.10, plane: 0.8, cheek: 0.16, side: 0.24 } },
  f_cool: { name: '清冷長臉', who: ['f'], long: 1.06, chin: 0.98, jaw: 0.955, cheek: 0.955, temple: 0.965, edge: -0.002, gap: -0.0002, shape: { apple: 0.2, zygoma: 2.2, hollow: 1.0, brow: 1.8, nasion: 2.0, chin: 2.2 }, lids: 'e_cold', brow: 'b_straight', nose: 'n_slim', lips: 'l_thin', paint: { blush: 0.05, lip: 0.62, lipC: '#e6a49d', plane: 0.8, shadow: 0.42 } },
  f_square: { name: '方頜英氣', who: ['f'], long: 1.0, chin: 1.42, jaw: 1.14, cheek: 1.01, temple: 1.005, edge: -0.008, shape: { apple: 0.8, zygoma: 2.0, brow: 1.8, hollow: 0.5, chin: 2.0, chinW: 12, jaw: 1.8 }, square: [[1.445, 2.1], [1.470, 2.5], [1.500, 2.9], [1.5250, 3.05], [1.5450, 2.75], [1.572, 2.25], [1.600, 2.1]], lids: 'e_single', brow: 'b_sword', nose: 'n_straight', lips: 'l_wide', paint: { blush: 0.12, plane: 0.85 } },
  f_heart: { name: '小巧心形', who: ['f'], long: 0.945, chin: 0.80, jaw: 0.955, cheek: 1.035, temple: 1.02, edge: 0.003, gap: 0.0012, shape: { apple: 2.4, zygoma: 1.0, socket: 2.8, chin: 1.8, chinW: 7 }, lids: 'e_deer', brow: 'b_worry', nose: 'n_up', lips: 'l_small', paint: { blush: 0.28 } },
  f_soft: { name: '柔長臉', who: ['f'], long: 1.035, chin: 1.16, jaw: 1.03, cheek: 0.985, temple: 0.98, edge: 0.002, shape: { apple: 1.8, zygoma: 1.0, socket: 2.8, chin: 1.8, chinW: 11, groove: 1.7 }, lids: 'e_droop', brow: 'b_straight', nose: 'n_straight', lips: 'l_full', paint: { blush: 0.18 } },
};
const ONE = { long: 1, chin: 1, jaw: 1, cheek: 1, temple: 1, edge: 0 }, pack = (spec) => { const F = makeFace(spec); return { spec, F, eye: [F.EYE.x, F.EYE.y], mouthY: F.MY, chinY: F.chinY, handles: faceHandles(F) }; };
/** 底稿 → 套上臉型與五官。sel：{ type, lids, brow, nose, lips }（代號；沒寫用臉型配好的） */
export function womanFace(stage, sel = {}) {
  const T = FACES_F[sel.type] || FACES_F.f_egg, g = (k, t) => t[sel[k]] || t[T[k]], base = stage === 'adult' ? adult : youth;
  const s = shapeFace(base, { ...ONE, ...T, nose: g('nose', NOSES), mouth: g('lips', LIPS) }); if (T.gap) s.eye = { ...s.eye, x: s.eye.x + T.gap };
  return pack(setEyes(s, g('lids', LIDS), g('brow', BROWS), 'f', stage === 'adult' ? 0.95 : 1));
}
