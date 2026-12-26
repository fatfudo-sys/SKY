// 幼年（約 10 歲）的臉型規格。座標與欄位同 forms/face_men.js（頭部座標：眼高 1.5250）。
// 孩子的臉：下巴到眼只有 74 公釐（青年 95），額頭佔的比例大；頰圓、下顎沒有稜角、鼻短而圓、眼大、眉淡。
// 男童是澹曦小時候：左眉尾已經有同一個小缺口。女童是漣月小時候：下巴略尖、睫毛長一點、眉更細。
import { pack, faceSpec } from './face_presets.js';

const boy = {
  sect: [
    [1.4505, 0.0000, 0.0625, 0.0625, 0.0625], [1.4524, 0.0132, 0.0702, 0.0590, 0.0455], [1.4576, 0.0258, 0.0744, 0.0502, 0.0282], [1.4675, 0.0414, 0.0754, 0.0360, 0.0050],
    [1.4800, 0.0548, 0.0760, 0.0230, -0.0200], [1.4930, 0.0644, 0.0768, 0.0145, -0.0440], [1.5080, 0.0702, 0.0770, 0.0100, -0.0640], [1.5250, 0.0736, 0.0768, 0.0070, -0.0820],
    [1.5500, 0.0770, 0.0798, -0.0030, -0.0960], [1.5850, 0.0812, 0.0826, -0.0100, -0.1040],
  ], crown: 0.1010,
  shape: { apple: 2.5, inner: 1.6, socket: 1.4, zygoma: 0.3, brow: 0, hollow: 0, chin: 1.5, chinW: 9, jaw: 0 },
  eye: { x: 0.0386, XI: -17.4, XO: 19.4, CI: -2.0, CO: 1.4, close: 8.0, iris: [11.7, 12.7], crease: 3.6,
    up: [[-17.4, -2.0], [-16.5, 1.0], [-14.3, 4.4], [-10.8, 7.5], [-6, 9.5], [0, 10.5], [6, 10.3], [11.6, 8.9], [15.8, 6.4], [18.2, 3.9], [19.4, 1.4]],
    lo: [[-17.4, -2.0], [-16, -4.8], [-12.8, -7.9], [-8.2, -10.2], [-1, -11.2], [5.6, -10.7], [11.2, -8.5], [15.6, -5.0], [18.3, -1.2], [19.4, 1.4]] },
  lash: { thick: 2.3, wing: 0.55, lower: 0.35 },
  brow: { path: [[-16.0, 23.0], [-8.5, 24.3], [0, 25.2], [9, 25.2], [18, 23.6], [26, 20.0]], half: 1.9, notch: [0.72, 0.030] },
  nose: { h: 11.0, pow: 1.9, wing: 0.5, wingX: 6.2, profile: [[1.4885, 0], [1.4915, 0.26], [1.4945, 0.62], [1.4978, 0.93], [1.5006, 1], [1.5038, 0.86], [1.5085, 0.58], [1.5145, 0.33], [1.5220, 0.17], [1.5300, 0.08], [1.5400, 0.03], [1.5500, 0]],
    width: [[1.4890, 6.2], [1.5000, 5.3], [1.5100, 4.7], [1.5250, 5.2], [1.5450, 7.0]] },
  mouth: { y: 1.4752, w: 14.4, muzzleW: 10.5, up: 1.9, lo: 2.8, curve: 2.8,
    muzzle: [[1.4602, 0], [1.4646, 0.1], [1.4678, 0.7], [1.4714, 2.2], [1.4749, 1.7], [1.4780, 2.8], [1.4807, 2.7], [1.4840, 1.9], [1.4872, 0.9], [1.4910, 0]] },
  ear: { o: [0.0662, 1.5040, -0.0120], k: 0.98 },
  paint: { blush: 0.26, shadow: 0.24, lip: 0.50, under: 0.22, nose: 0.40, lines: 0, side: 0.4, cheek: 0, plane: 0.45 },
  hairline: { up: 0.0, peak: 0.2, temple: 0.001, side: 0.014 },
};
const girl = { ...boy,
  sect: boy.sect.map(([y, w, a, b, c], i) => [y - (i < 3 ? 0.0008 : 0), w * [1, 0.92, 0.93, 0.95, 0.97, 0.985, 0.995, 1, 1, 1][i], a, b, c]),
  eye: { ...boy.eye, CO: 2.4, iris: [12.0, 13.0], crease: 3.8, up: boy.eye.up.map(([x, y], i) => [x, y + [0, 0, 0.1, 0.2, 0.3, 0.4, 0.6, 0.8, 0.9, 1.0, 1.0][i]]), lo: boy.eye.lo.map(([x, y], i) => [x, y + (i < 7 ? 0 : [0.3, 0.7, 1.0][i - 7])]) },
  lash: { thick: 2.6, wing: 1.0, lower: 0.55, spikes: 2 },
  brow: { path: [[-15.0, 23.6], [-8, 24.8], [0, 25.7], [9, 25.6], [17.5, 23.9], [24.5, 20.4]], half: 1.35 },
  nose: { ...boy.nose, h: 10.2, wing: 0.3 }, mouth: { ...boy.mouth, w: 13.6, up: 2.0, lo: 2.9, curve: 2.7 },
  paint: { ...boy.paint, blush: 0.34, lip: 0.66, nose: 0.34 },
};
/** 四種孩子的臉（男女共用）；欄位同 FACES_M，加寬加長都很小：孩子的臉差在頰、下巴與眼 */
export const FACES_C = {
  c_round: { name: '圓團', who: ['c'], long: 0.945, chin: 1.45, jaw: 1.13, cheek: 1.055, edge: 0.004, gap: 0.0008, shape: { apple: 3.6, chin: 1.2, chinW: 11 }, lids: 'e_grape', brow: 'b_short', nose: 'n_up', lips: 'l_smile', paint: { blush: 0.38 } },
  c_egg: { name: '小鵝蛋', who: ['c'], long: 1.045, chin: 1.02, jaw: 0.985, cheek: 0.995, edge: 0.002, shape: { apple: 2.0 }, lids: 'e_fawn', brow: 'b_worry', nose: 'n_straight', lips: 'l_small' },
  c_square: { name: '小方臉', who: ['c'], long: 1.0, chin: 1.50, jaw: 1.09, cheek: 1.010, edge: -0.005, shape: { apple: 2.0, chin: 1.8, chinW: 12, jaw: 0.6, brow: 0.6 }, lids: 'e_grape', brow: 'b_sword', nose: 'n_straight', lips: 'l_smile' },
  c_point: { name: '尖下巴', who: ['c'], long: 1.040, chin: 0.74, jaw: 0.915, cheek: 1.010, temple: 1.01, edge: 0.002, gap: 0.0004, shape: { apple: 2.0, chin: 1.8, chinW: 7 }, lids: 'e_fawn', brow: 'b_straight', nose: 'n_up', lips: 'l_smile' },
};
const face = (base) => (sel) => pack(sel && Object.keys(sel).length ? faceSpec(base, sel.type?.shape ? sel.type : FACES_C[sel.type], sel, 'c') : base);
export const FACE_CHILD = { mChild: face(boy), fChild: face(girl) };
