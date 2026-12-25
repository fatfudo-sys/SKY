// 同一個男性臉型底稿變出不同的人：四種臉型（骨架、鼻、嘴）× 四種眉眼。青年、成年的底稿都適用。
//   look.face = { type: 'square', brows: 'phoenix' }，建立角色時決定（和 form 一樣，之後要換就重建）。沒有寫就是底稿本人。
// 單位：眼、眉為公釐（以瞳孔為原點），高度為頭部座標公尺。
import { makeFace, faceHandles } from '../core/face.js';
const EY = 1.5250, lerp = (a, b, t) => a + (b - a) * t, pack = (spec) => { const F = makeFace(spec); return { spec, F, eye: [F.EYE.x, F.EYE.y], mouthY: F.MY, chinY: F.chinY, handles: faceHandles(F) }; };
/** 分段線性：高度 → 倍率 */
const ramp = (pts) => (y) => { if (y <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], (y - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return pts.at(-1)[1]; };

/**
 * 臉型。long 眼睛以下的長度倍率；chin 頦、jaw 下顎、cheek 顴、temple 顳 的寬度倍率；edge 下顎線往前收（公尺，正＝下顎角靠後、較方）
 * nose：{ h, wide, long, bridge }，mouth：{ w, up, lo, curve }，shape 直接覆寫
 */
export const FACE_TYPES = {
  square: { name: '方正', long: 1.02, chin: 1.30, jaw: 1.11, cheek: 1.025, temple: 1.01, edge: -0.009, shape: { apple: 0.2, zygoma: 1.8, brow: 2.8, hollow: 0.4, chin: 3.2, chinW: 14, groove: 2.6, jaw: 2.8 }, nose: { h: 1.02, wide: 1.32, wing: 1.8, bridge: 1.07 }, mouth: { w: 1.14, up: 0.95, lo: 1.08, curve: 1.5 }, square: [[1.445, 2.2], [1.470, 2.6], [1.500, 2.95], [1.5250, 3.1], [1.5450, 2.8], [1.572, 2.3], [1.600, 2.1]], ear: 1.08 },
  oval: { name: '溫潤鵝蛋', long: 0.975, chin: 1.08, jaw: 1.045, cheek: 1.035, temple: 0.985, edge: 0.005, shape: { apple: 1.7, inner: 2.1, socket: 2.7, zygoma: 0.7, brow: 1.8, nasion: 2.8, hollow: 0.2, chin: 2.4, chinW: 11, groove: 2.0, jaw: 0.6 }, nose: { h: 0.95, wide: 1.04, wing: 0.8, bridge: 0.80 }, mouth: { w: 0.98, up: 1.18, lo: 1.15, curve: 2.9 } },
  round: { name: '圓朗', long: 0.95, chin: 1.16, jaw: 1.10, cheek: 1.055, temple: 0.995, edge: 0.004, shape: { apple: 2.3, inner: 1.9, socket: 2.3, zygoma: 0.8, brow: 2.0, nasion: 3.0, hollow: 0, chin: 2.6, chinW: 11, groove: 2.2, jaw: 1.0 }, nose: { h: 0.88, wide: 1.10, wing: 1.1, bridge: 0.76, up: 0.0020 }, mouth: { w: 1.15, up: 0.95, lo: 1.05, curve: 3.7 } },
  gaunt: { name: '瘦削', long: 1.04, chin: 0.94, jaw: 0.985, cheek: 0.97, temple: 0.985, edge: 0.001, shape: { apple: 0, inner: 3.3, socket: 4.5, zygoma: 3.9, brow: 3.4, nasion: 3.2, hollow: 1.7, chin: 3.4, chinW: 9, groove: 2.6, jaw: 1.6 }, nose: { h: 1.02, wide: 0.88, wing: 0.7, bridge: 1.09 }, mouth: { w: 1.02, up: 0.72, lo: 0.88, curve: 0.5 }, paint: { plane: 1.35 } },
};

/** 眉眼：眼的上下緣、眼距、虹膜、睫毛、眉形與粗細 */
export const BROW_EYES = {
  phoenix: { name: '丹鳳・劍眉', x: 0.0002, XI: -19.0, XO: 23.0, CI: -2.6, CO: 5.6, close: 5.4, iris: [9.4, 10.0], crease: 2.6,
    up: [[-19.0, -2.6], [-17.8, -0.6], [-15.2, 1.6], [-11.2, 3.7], [-6.2, 5.2], [0, 6.2], [7, 6.9], [13, 7.2], [18.4, 7.0], [21.4, 6.4], [23.0, 5.6]],
    lo: [[-19.0, -2.6], [-17.2, -4.6], [-13.8, -6.4], [-8.6, -7.5], [-1, -7.8], [6, -6.9], [12, -4.9], [17.4, -1.7], [21.2, 2.6], [23.0, 5.6]],
    lash: { thick: 2.7, wing: 1.5, lower: 0.25 }, brow: { path: [[-19.0, 16.8], [-10, 18.8], [0, 21.4], [11, 24.2], [21, 25.6], [31.5, 23.4]], half: 2.7 } },
  droop: { name: '垂尾溫眼・平眉', x: 0.0008, XI: -17.6, XO: 20.4, CI: -0.6, CO: -1.4, close: 6.6, iris: [10.9, 11.7], crease: 4.6,
    up: [[-17.6, -0.6], [-16.6, 2.0], [-14.2, 4.6], [-10.6, 6.7], [-5.8, 7.9], [0, 8.2], [6.6, 7.3], [12, 5.6], [16.6, 3.0], [19.2, 0.8], [20.4, -1.4]],
    lo: [[-17.6, -0.6], [-16.2, -3.4], [-13, -6.2], [-8.4, -8.4], [-1, -9.9], [6, -10.1], [12, -8.9], [16.6, -6.4], [19.2, -3.8], [20.4, -1.4]],
    lash: { thick: 2.2, wing: 0.35, lower: 0.7 }, brow: { path: [[-20.0, 18.8], [-11, 20.6], [0, 22.2], [11, 22.8], [21, 21.4], [30.5, 17.6]], half: 2.1 } },
  bright: { name: '圓亮眼・短濃眉', x: 0.0004, XI: -16.8, XO: 18.8, CI: -2.0, CO: 1.6, close: 7.8, iris: [11.6, 12.6], crease: 3.8,
    up: [[-16.8, -2.0], [-15.8, 1.6], [-13.4, 5.0], [-10, 7.6], [-5.6, 9.3], [0, 10.0], [6.2, 9.6], [11.4, 8.0], [15.6, 5.6], [17.8, 3.4], [18.8, 1.6]],
    lo: [[-16.8, -2.0], [-15.4, -5.0], [-12.4, -7.9], [-8, -10.0], [-1, -10.9], [5.6, -10.3], [11, -8.2], [15.4, -4.8], [17.8, -1.0], [18.8, 1.6]],
    lash: { thick: 2.6, wing: 0.6, lower: 0.45 }, brow: { path: [[-18.0, 19.6], [-9, 21.8], [0, 24.2], [10, 25.6], [19, 24.6], [27.5, 20.8]], half: 2.9 } },
  narrow: { name: '細長單瞼・濃直眉', x: -0.0004, XI: -18.4, XO: 21.6, CI: -1.0, CO: 1.0, close: 4.4, iris: [9.0, 9.4], crease: 1.6,
    up: [[-18.4, -1.0], [-17.2, 0.6], [-14.8, 1.9], [-11.2, 3.2], [-6.2, 4.1], [0, 4.6], [7, 4.6], [13, 4.0], [17.8, 2.9], [20.4, 1.9], [21.6, 1.0]],
    lo: [[-18.4, -1.0], [-16.6, -3.0], [-13.4, -4.9], [-8.6, -6.4], [-1, -7.2], [6, -6.9], [12, -5.4], [17, -2.9], [20.2, -0.6], [21.6, 1.0]],
    lash: { thick: 1.9, wing: 0.4, lower: 0.2 }, brow: { path: [[-21.0, 14.0], [-11, 15.4], [0, 16.8], [11, 18.0], [21, 17.8], [32, 14.6]], half: 2.9 } },
};

/** 把臉型、眉眼套到一份規格上 */
export function applyFace(sp, type, brows) { return shapeFace(sp, FACE_TYPES[type], BROW_EYES[brows]); }
/** 同上，直接給資料（T：臉型那一列，E：眉眼那一列）；女性與長者的表也用它 */
export function shapeFace(sp, T0, E) {
  let s = sp; const kA = Math.min(1, (0.0222 / sp.sect[2][1]) ** 2) /* 成年底稿本來就下顎寬、臉長，加寬加長要打折 */, wide = (v) => (v > 1 ? 1 + (v - 1) * kA : v), T = T0 && { ...T0, chin: wide(T0.chin), jaw: wide(T0.jaw), long: wide(T0.long) };
  if (T) {
    const y0 = sp.sect[0][0], L = EY - y0, fy = (y) => (y < EY ? EY - (EY - y) * T.long : y), at = (k) => EY - L * k; // k：1 頦尖 → 0 眼
    const W = ramp([[at(0.92), T.chin], [at(0.78), lerp(T.chin, T.jaw, 0.62)], [at(0.60), T.jaw], [at(0.42), lerp(T.jaw, T.cheek, 0.55)], [at(0.20), T.cheek], [EY + 0.02, lerp(T.cheek, T.temple, 0.7)], [1.585, T.temple]]), D = (y) => T.edge * Math.max(0, 1 - Math.abs((EY - y) / L - 0.58) / 0.42);
    const n = T.nose, m = T.mouth, ny = (y) => fy(y) + (n.up || 0) * Math.max(0, 1 - Math.abs(y - 1.494) / 0.03), top = sp.nose.profile.reduce((a, r) => (r[1] > a[1] ? r : a))[0], w8 = W(1.508);
    s = { ...s, sect: sp.sect.map(([y, w, zf, zc, zb]) => [fy(y), w * W(y), zf, zc + D(y), zb]), shape: { ...sp.shape, ...T.shape }, square: T.square || sp.square,
      nose: { ...sp.nose, h: sp.nose.h * n.h, wing: n.wing, wingX: 7.2 * Math.sqrt(n.wide), profile: sp.nose.profile.map(([y, v]) => [ny(y), y > top && v > 0 ? Math.min(0.985, v * lerp(1, n.bridge, Math.min(1, (y - top) / 0.018))) : v]), width: sp.nose.width.map(([y, w], i) => [ny(y), w * lerp(n.wide, 1, i / (sp.nose.width.length - 1))]) },
      mouth: { ...sp.mouth, y: fy(sp.mouth.y), w: sp.mouth.w * m.w, up: sp.mouth.up * m.up, lo: sp.mouth.lo * m.lo, curve: m.curve, bow: m.bow ?? sp.mouth.bow, muzzle: sp.mouth.muzzle.map(([y, v]) => [fy(y), v]) }, ear: { o: [sp.ear.o[0] * w8, sp.ear.o[1], sp.ear.o[2]], k: sp.ear.k * (T.ear || 1) }, paint: { ...sp.paint, ...(T.paint || {}) } };
  }
  if (E) { const { name, x, lash, brow, ...eye } = E, old = sp.eye.close / 6.9; void name; s = { ...s, eye: { ...s.eye, ...eye, x: sp.eye.x + x, close: eye.close * Math.min(1, old + 0.05) }, lash: { ...s.lash, ...lash }, brow: { path: brow.path.map((p) => p.slice()), half: brow.half * (sp.brow.half / 2.5) ** 0.5 } }; }
  return s;
}
/** def.face 的替代：底稿 → 套好的臉。頦尖位置跟著臉型走（頭部碰撞、陰影用） */
export const faceOf = (base, type, brows) => () => pack(applyFace(base().spec, type, brows));
