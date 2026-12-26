// 女性臉型：一份青年底稿、一份成年底稿，加上八種臉（骨架＋自己配好的眼眉鼻嘴）。欄位說明見 docs/modules/figures-form.md。
// 底稿不是漣月：下巴往前、鼻根與眉骨有轉折、唇下溝清楚（擁有者對側面的意見），頸由 female.js 的表決定。
import { pack, faceSpec } from './face_presets.js';
import { lid } from './features.js';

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
/** 這張臉自己的一組五官（寫法同 features.js 的一列）。造型裡指定了代號就改用代號那一組 */
const eyes = (iris, crease, close, lash, ...l) => ({ name: '自己', ...lid(...l), iris, crease, close, lash }), brow = (half, soft, ...path) => ({ name: '自己', path, half, soft }), nose = (h, wide, wing, bridge, up = 0) => ({ name: '自己', h, wide, wing, bridge, up }), lips = (w, up, lo, curve, bow) => ({ name: '自己', w, up, lo, curve, bow });
/**
 * 八種臉：八個不相干的人，不是八個姊妹。骨架欄位同 face_presets.js 的 FACES_M（long 眼下長度、chin 頦、jaw 下顎、cheek 顴、temple 顳、edge 下顎線前後、gap 眼距公尺）；
 * 五官一人一組；iris 是沒有另外選瞳色時的顏色。
 */
export const FACES_F = {
  /* 端正溫婉：每一項都在正中間 */
  f_egg: { name: '鵝蛋', who: ['f'], long: 1, chin: 1.10, jaw: 1.04, cheek: 1, temple: 1, edge: 0, iris: '#8a5a34', shape: { apple: 1.4 }, lids: eyes([11.8, 12.9], 4.2, 8, [1, 0.9, 1, 1], -18.4, -1.8, 21, 2.4, 9.8, 0.52, 11.2, 0.52),
    brow: brow(1.25, 0.9, [-17.5, 21.6], [-9, 24.0], [0, 25.8], [10, 26.2], [19.5, 24.2], [29, 19.0]), nose: nose(1, 0.96, 0.25, 1), lips: lips(1.02, 1.12, 1.16, 2.2, 1.0), paint: { lipC: '#e88b86' } },
  /* 明艷：尖頦、眼尾高挑、細而高的眉、一點紅唇 */
  f_seed: { name: '瓜子', who: ['f'], long: 1.035, chin: 0.80, jaw: 0.88, cheek: 0.985, temple: 0.99, edge: 0.003, gap: -0.0008, low: -1.4, iris: '#7d4f4a', shape: { apple: 0.7, zygoma: 2.6, hollow: 0.9, chin: 2.6, chinW: 6 }, lids: eyes([11.0, 12.0], 3.4, 6.8, [1.35, 2.1, 0.9, 1.1], -20.0, -4.2, 23.6, 6.8, 9.0, 0.63, 9.6, 0.40),
    brow: brow(0.95, 1, [-16.5, 22.2], [-9, 25.0], [0, 28.2], [10, 30.4], [18.5, 29.4], [29.5, 23.6]), nose: nose(1.04, 0.80, 0.1, 1.14), lips: lips(0.96, 1.22, 1.24, 3.0, 1.6), paint: { blush: 0.10, plane: 0.7, lip: 0.86, lipC: '#dc6a6c', shadow: 0.42 } },
  /* 討喜：短而圓、眼大分得開、短粗眉、鼻頭小、笑口寬 */
  f_round: { name: '圓臉', who: ['f'], long: 0.875, chin: 1.62, jaw: 1.215, cheek: 1.055, temple: 0.985, edge: 0.006, gap: 0.0022, eyeK: 1.05, low: -1.2, iris: '#9a5a2c', shape: { apple: 3.6, inner: 1.9, zygoma: 0.3, socket: 2.2, chin: 1.3, chinW: 12, groove: 1.5, jaw: 0 }, lids: eyes([13.0, 14.2], 3.6, 9, [0.9, 0.35, 1, 1.1], -17.0, -1.2, 19.0, 0.8, 11.8, 0.50, 11.6, 0.52, 0.42),
    brow: brow(1.75, 0.7, [-13.5, 24.0], [-7, 26.0], [0, 27.2], [7.5, 27.4], [13.5, 26.2], [20, 23.0]), nose: nose(0.78, 1.04, 0.35, 0.58, 0.0030), lips: lips(1.24, 0.84, 1.02, 4.0, 0.7), paint: { blush: 0.40, plane: 0.3, lipC: '#ee8f7c' } },
  /* 異域般的深邃：高顴、窄顳、丹鳳眼、斜飛濃眉、厚唇 */
  f_diamond: { name: '菱形', who: ['f'], long: 1.03, chin: 0.98, jaw: 0.925, cheek: 1.065, temple: 0.905, edge: -0.003, gap: 0.0010, low: 0.6, iris: '#66785a', shape: { apple: 0.2, inner: 3.0, socket: 4.6, zygoma: 4.6, hollow: 2.4, brow: 2.4, nasion: 2.7, chin: 2.6, jaw: 0.6 }, lids: eyes([10.4, 11.2], 2.6, 5.6, [1.1, 1.7, 0.4, 0.7], -19.8, -3.4, 24.2, 6.8, 6.9, 0.52, 8.0, 0.46),
    brow: brow(1.45, 0.7, [-16, 22.0], [-8, 23.8], [1, 26.2], [12, 28.8], [21.5, 29.4], [31, 26.2]), nose: nose(1.06, 0.92, 0.3, 1.16), lips: lips(1.12, 1.40, 1.46, 2.0, 1.4), paint: { blush: 0.04, plane: 1.0, cheek: 0.30, side: 0.34, lip: 0.78, lipC: '#dc8074', shadow: 0.36 } },
  /* 清冷：長而窄、眼小而半垂、眉壓得低而平、薄唇 */
  f_cool: { name: '清冷長臉', who: ['f'], long: 1.095, chin: 1.12, jaw: 0.925, cheek: 0.93, temple: 0.95, edge: -0.002, gap: -0.0012, eyeK: 0.94, low: 0.8, iris: '#5d7391', shape: { apple: 0, zygoma: 2.4, hollow: 1.4, brow: 2.0, nasion: 1.8, chin: 2.4, chinW: 8 }, lids: eyes([10.6, 11.0], 3.0, 6.2, [1.05, 1.1, 0.5, 0.5], -19.8, -1.6, 22.8, 1.8, 6.4, 0.58, 10.4, 0.50),
    brow: brow(1.10, 0.7, [-18, 19.8], [-9, 20.2], [1, 20.6], [12, 21.0], [22, 20.8], [32, 18.6]), nose: nose(1.05, 0.80, 0.1, 1.12), lips: lips(1.02, 0.80, 0.82, 0.3, 0.5), paint: { blush: 0, lip: 0.66, lipC: '#dd9a98', plane: 0.85, shadow: 0.30 } },
  /* 英氣：方頜、劍眉粗直、細長單瞼、寬口 */
  f_square: { name: '方頜英氣', who: ['f'], long: 1.01, chin: 1.70, jaw: 1.225, cheek: 1.0, temple: 1.0, edge: -0.010, gap: 0.0004, low: 0.8, iris: '#4a3a34', shape: { apple: 0.4, zygoma: 2.4, brow: 2.4, hollow: 0.9, chin: 2.2, chinW: 15, jaw: 2.6 }, square: [[1.445, 2.2], [1.470, 2.7], [1.500, 3.05], [1.5250, 3.1], [1.5450, 2.75], [1.572, 2.25], [1.600, 2.1]], lids: eyes([10.8, 11.6], 1.2, 5.4, [0.95, 0.9, 0.3, 0.3], -19.4, -1.8, 23.0, 3.4, 7.4, 0.50, 8.4, 0.48),
    brow: brow(1.95, 0.4, [-17, 21.8], [-8.5, 22.8], [1, 24.4], [12, 26.2], [21.5, 26.2], [30.5, 22.8]), nose: nose(1.04, 1.06, 0.4, 1.08), lips: lips(1.30, 0.92, 1.12, 2.0, 0.6), paint: { blush: 0.08, plane: 0.95, lipC: '#e0897e', side: 0.24 } },
  /* 惹人憐：額寬頦小、眼最大也最開、八字淡眉、嘴最小 */
  f_heart: { name: '小巧心形', who: ['f'], long: 0.915, chin: 0.86, jaw: 0.93, cheek: 1.045, temple: 1.045, edge: 0.004, gap: 0.0016, eyeK: 1.06, low: -1.0, iris: '#775a72', shape: { apple: 2.4, zygoma: 0.8, socket: 2.4, chin: 1.8, chinW: 7 }, lids: eyes([13.4, 14.8], 3.0, 9, [1.0, 0.4, 1.4, 1.3], -18.4, -0.4, 20.2, -2.2, 11.4, 0.44, 12.6, 0.57, 0.42),
    brow: brow(1.05, 1, [-16, 27.4], [-8, 27.8], [0, 27.0], [8.5, 24.8], [16.5, 21.6], [24, 17.8]), nose: nose(0.80, 0.86, 0.1, 0.66, 0.0024), lips: lips(0.74, 1.20, 1.18, 1.2, 1.3), paint: { blush: 0.32, lipC: '#ee8d95' } },
  /* 慵懶溫柔：長圓、眼尾下垂、眼瞼厚、平而粗的淡眉、豐唇 */
  f_soft: { name: '柔長臉', who: ['f'], long: 1.06, chin: 1.42, jaw: 1.09, cheek: 0.97, temple: 0.955, edge: 0.005, gap: 0.0002, eyeK: 0.98, low: 0, iris: '#4f6b70', shape: { apple: 2.4, zygoma: 0.4, socket: 2.6, chin: 1.6, chinW: 13, groove: 1.7 }, lids: eyes([11.4, 12.0], 5.6, 6.6, [1.1, 0.5, 1, 0.8], -18.0, 0.8, 22.4, -3.6, 8.0, 0.42, 9.6, 0.60),
    brow: brow(1.55, 1, [-17, 23.0], [-8.5, 23.8], [1, 24.2], [11, 23.4], [20, 20.8], [28.5, 16.4]), nose: nose(0.96, 1.04, 0.3, 0.92), lips: lips(1.06, 1.36, 1.44, 1.8, 0.8), paint: { blush: 0.20, lip: 0.80, lipC: '#dd7f7c' } },
};
/** 底稿（給 face_elder.js 用） */
export const BASE_F = { youth, adult };
/** 底稿 → 套上臉型與五官。sel：{ type, lids, brow, nose, lips, mark, age }（代號；沒寫用臉型配好的） */
export const womanFace = (stage, sel = {}) => pack(faceSpec(BASE_F[stage === 'adult' ? 'adult' : 'youth'], sel.type?.shape ? sel.type : FACES_F[sel.type] || FACES_F.f_egg, sel, 'f', stage === 'adult' ? 0.95 : 1));
