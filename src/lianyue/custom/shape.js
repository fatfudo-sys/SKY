// 體型與五官形變：在「靜止 T-pose 空間」定義一個連續的形變場，套用到所有頂點、骨骼、碰撞體與布料鏈。
// 皮膚與衣服吃同一個場，所以調整體型不會讓衣服與身體分離；表情 morph 也重新映射，眨眼仍會完全閉合。
import * as GX from '../gl/index.js';
import { JOINTS as J, smooth } from '../core/anatomy.js';

const MM = 0.001, gs = (d, s) => Math.exp(-0.5 * (d / s) ** 2), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** 體型滑桿：-1..1，0 = 原始 */
export const BODY = {
  height: { name: '身高', lo: '嬌小', hi: '高挑' }, head: { name: '頭部', lo: '小', hi: '大' }, slim: { name: '體態', lo: '纖細', hi: '豐腴' }, shoulder: { name: '肩寬', lo: '窄', hi: '寬' },
  bust: { name: '胸圍', lo: '平', hi: '滿' }, waist: { name: '腰身', lo: '細', hi: '寬' }, hip: { name: '臀圍', lo: '窄', hi: '寬' }, leg: { name: '腿長', lo: '短', hi: '長' },
};
/** 五官拉點。at：靜止座標(公尺，落在臉部表面上)，角色左側(+X)；r：影響半徑(公釐 [x,y])；max：可拉距離(公釐)；mid：在中線上，只能上下/前後；side：臉側輪廓，向外不衰減、r 第三值為往上的半徑 */
export const HANDLES = {
  eye: { name: '眼睛位置', tab: 'eye', at: [0.0402, 1.5250, 0.0716], r: [19, 15], max: 6 },
  eyeIn: { name: '眼頭', tab: 'eye', at: [0.0220, 1.5236, 0.0756], r: [6.8, 6.8], max: 4 },
  eyeOut: { name: '眼尾', tab: 'eye', at: [0.0612, 1.5282, 0.0612], r: [8.5, 8.5], max: 5 },
  lidUp: { name: '上眼瞼', tab: 'eye', at: [0.0392, 1.5348, 0.0732], r: [11, 7], max: 5 },
  lidTail: { name: '上瞼外側', tab: 'eye', at: [0.0545, 1.5337, 0.0665], r: [7, 6.5], max: 4.2 },
  lidLo: { name: '下眼瞼', tab: 'eye', at: [0.0402, 1.5133, 0.0729], r: [12, 6.5], max: 4 },
  crease: { name: '雙眼皮', tab: 'eye', at: [0.0442, 1.5429, 0.0722], r: [14, 4.6], max: 3.5 },
  lashTip: { name: '睫毛尾', tab: 'eye', at: [0.0684, 1.5361, 0.0530], r: [7, 6], max: 4 },
  browIn: { name: '眉頭', tab: 'eye', at: [0.0200, 1.5511, 0.0803], r: [9, 7.5], max: 6 },
  browMid: { name: '眉峰', tab: 'eye', at: [0.0480, 1.5560, 0.0712], r: [11, 7.5], max: 6 },
  browOut: { name: '眉尾', tab: 'eye', at: [0.0687, 1.5526, 0.0492], r: [9, 7.5], max: 6 },
  mouth: { name: '嘴巴位置', tab: 'mouth', at: [0, 1.4687, 0.0793], r: [18, 9.5], max: 5, mid: true },
  mouthC: { name: '嘴角', tab: 'mouth', at: [0.0143, 1.4699, 0.0766], r: [8, 6.5], max: 4.5 },
  lipUp: { name: '上唇', tab: 'mouth', at: [0, 1.4722, 0.0808], r: [9, 3.4], max: 3.4, mid: true },
  lipLo: { name: '下唇', tab: 'mouth', at: [0, 1.4638, 0.0777], r: [9, 3.6], max: 4, mid: true },
  noseTip: { name: '鼻尖', tab: 'mouth', at: [0, 1.4962, 0.0948], r: [8, 9], max: 6, mid: true },
  noseBr: { name: '鼻樑', tab: 'mouth', at: [0, 1.5130, 0.0832], r: [7, 10], max: 4, mid: true },
  noseW: { name: '鼻翼', tab: 'mouth', at: [0.0068, 1.4908, 0.0846], r: [6, 6.5], max: 2.6 },
  cheek: { name: '臉頰', tab: 'face', at: [0.0610, 1.4970, 0.0495], r: [19, 21, 12], max: 7, side: true },
  jaw: { name: '下顎', tab: 'face', at: [0.0415, 1.4650, 0.0440], r: [15, 19, 17], max: 7, side: true },
  chin: { name: '下巴', tab: 'face', at: [0, 1.4400, 0.0689], r: [17, 13], max: 9, mid: true },
  temple: { name: '太陽穴', tab: 'face', at: [0.0700, 1.5650, 0.0441], r: [18, 17, 20], max: 6, side: true },
};
export const EYE_C = [0.0402, 1.5250];

/** 套用次序：細部（先）→ 大範圍（後）。每一步各自是單射、依序「複合」而非相加，因此怎麼拉都不會摺疊或自我相交 */
const ORDER = { crease: 0, lashTip: 0, lidTail: 1, eyeIn: 1, eyeOut: 1, lidUp: 2, lidLo: 2, browIn: 2, browOut: 2, browMid: 2, eye: 4, lipUp: 5, lipLo: 5, noseW: 5, mouthC: 6, noseTip: 6, noseBr: 6, mouth: 8, cheek: 9, jaw: 9, chin: 9, temple: 9 };
const FOLD = 0.70; // 單步最大壓縮率：1 + d·∇w ≥ 1-FOLD
/** 理想化的臉部水平截面 z(|x|)：眼、眉左右移動時沿著它滑，外拉時順勢往側臉後收 */
const faceArc = (ax) => { const a = Math.min(ax, 0.058), q = a / 0.0745; return 0.008 + 0.071 * Math.cbrt(1 - q * q * q) - Math.max(0, ax - 0.058) * 0.95; }; // 眼尾之後改為直線，睫毛尾才不會被臉側吃掉
/** 臉部場：p 為靜止座標，回傳新座標（寫入 out）。face: {pts:{id:[mm x,y,z]}, eyeSize, eyeTilt(度), mouthSize}
 *  pts.fx 不是拉點，而是眼型附帶的 [高光, 水光, 眼周紅暈]，由 head.js 讀取（makeFaceWarp.fx） */
export function makeFaceWarp(face = {}) {
  makeFaceWarp.fx = face.pts?.fx || null;
  const hs = Object.entries(face.pts || {}).filter(([k, v]) => HANDLES[k] && v && (v[0] || v[1] || v[2])).map(([k, v]) => {
    const h = HANDLES[k], k0 = 0.6065 * Math.hypot(h.mid ? 0 : v[0] / h.r[0], v[1] / Math.min(h.r[1], h.r[2] || 99)), s = (k0 > FOLD ? FOLD / k0 : 1) * MM; // 預設眼型＋手動拉點疊加過頭時收斂
    return { o: ORDER[k] ?? 5, eye: h.tab === 'eye', mid: !!h.mid, x: h.at[0], y: h.at[1], ix: 0.5 / (h.r[0] * MM) ** 2, iy: 0.5 / (h.r[1] * MM) ** 2, iu: 0.5 / ((h.r[2] || h.r[1]) * MM) ** 2, side: h.side, dx: h.mid ? 0 : v[0] * s, dy: v[1] * s, dz: clamp(v[2] || 0, -1.6 * h.max, 1.6 * h.max) * MM, tz: k === 'mouthC' ? -0.3 : 0 };
  }).sort((a, b) => a.o - b.o);
  const es = clamp(face.eyeSize || 0, -0.3, 0.3), et = clamp(face.eyeTilt || 0, -16, 16) * Math.PI / 180, ms = clamp(face.mouthSize || 0, -0.4, 0.4); if (!hs.length && !es && !et && !ms) return null;
  const E = hs.filter((h) => h.eye), M = hs.filter((h) => !h.eye && h.o < 9), C = hs.filter((h) => h.o === 9), hasE = E.length || es || et; let ax = 0, y = 0, z = 0, f = 0;
  const step = (h) => {
    const ex = h.side && ax > h.x ? 0 : ax - h.x, ey = y - h.y, q = ex * ex * h.ix + ey * ey * (ey > 0 ? h.iu : h.iy); if (q > 9) return; const w = (Math.exp(-q) - 1.234e-4) * f; let m = 0;
    if (!h.mid) { const ez = ax + h.x, r = ez * ez * h.ix + q - ex * ex * h.ix; if (r < 9) m = (Math.exp(-r) - 1.234e-4) * f; } // 另一側同名拉點的影響：橫向相消、縱向相加 → 跨過中線仍平滑，不會折出尖角
    if (h.dx) { const d = h.dx * (w - m); ax += d; z += d * h.tz; } y += h.dy * (w + m); z += h.dz * (w + m);
  };
  return (x0, y0, z0, out) => {
    if (y0 < 1.395 || y0 > 1.64 || z0 < -0.03) { out[0] = x0; out[1] = y0; out[2] = z0; return; }
    ax = Math.abs(x0); y = y0; z = z0; f = z0 > 0.03 ? 1 : smooth(-0.03, 0.03, z0);
    if (hasE && y > 1.47) {
      const a0 = ax; for (const h of E) if (h.o < 4) step(h);
      if (es || et) { const ex = ax - EYE_C[0], ey = y - EYE_C[1], r = Math.sqrt(ex * ex / 1.5625 + ey * ey) / MM - 15; if (r < 30) { const w = (r > 0 ? gs(r, 8.5) : 1) * f, c = Math.cos(et * w), s = Math.sin(et * w), k = 1 + es * w; const nx = EYE_C[0] + (ex * c - ey * s) * k; y = EYE_C[1] + (ex * s + ey * c) * k; ax = a0 < 0.004 ? ax + (nx - ax) * smooth(0, 0.004, a0) : nx; } }
      for (const h of E) if (h.o >= 4) step(h);
      if (ax !== a0) z += (faceArc(ax) - faceArc(a0)) * f;
    }
    if (y < 1.55) { for (const h of M) if (h.o < 8) step(h);
      if (ms) { const ey = y - 1.469, r = Math.sqrt(ax * ax / 2.56 + ey * ey) / MM - 6; if (r < 24) { const w = (r > 0 ? gs(r, 6) : 1) * f; ax += ax * ms * w; y += ey * ms * w; } }
      for (const h of M) if (h.o === 8) step(h); }
    for (const h of C) step(h);
    out[0] = x0 < 0 ? -Math.max(ax, 1e-6) : ax < 1e-6 ? x0 : Math.max(ax, 1e-6); out[1] = y; out[2] = z;
  };
}

/** 整體場。回傳 {body, arm, head}(x,y,z,out)；三者依頂點的骨骼歸屬權重混合 */
export function makeWarp({ body = {}, face = {} } = {}) {
  const q = (k) => clamp(+body[k] || 0, -1, 1), sl = q('slim'), sh = q('shoulder'), bu = q('bust'), wa = q('waist'), hi = q('hip'), lg = 1 + 0.085 * q('leg'), hd = 1 + 0.085 * q('head');
  const F = makeFaceWarp(face), Y0 = 0.105, Y1 = 0.90, up = (Y1 - Y0) * (lg - 1), t = [0, 0, 0], fat = 1 + 0.15 * sl, soft = (v) => 0.30 * Math.tanh(v / 0.30);
  const B = (x, y, z, o) => {
    const ax = Math.abs(x), core = 1 + soft(0.18 * wa * gs(y - 1.115, 0.055) + 0.17 * hi * gs(y - 0.90, 0.09) + 0.11 * sl * (1 - smooth(1.36, 1.42, y)) * smooth(0.02, 0.12, y));
    const sho = 1 + 0.16 * sh * smooth(1.22, 1.335, y) * (1 - smooth(1.375, 1.41, y)) , b = bu * 0.019 * gs(y - 1.246, 0.038) * smooth(0.0, 0.055, z) * (1 - smooth(0.10, 0.16, ax));
    o[0] = x * core * sho + Math.sign(x) * b * 0.25 * smooth(0, 0.05, ax); o[1] = y <= Y0 ? y : y < Y1 ? Y0 + (y - Y0) * lg : y + up; o[2] = z * (1 + (core - 1) * 0.85) + b;
  };
  const S = J.L_upperArm, p0 = [0, 0, 0]; B(...S, p0); const N = J.head, n0 = [0, 0, 0]; B(...N, n0); n0[0] = 0;
  const A = (x, y, z, o) => { const s = x < 0 ? -1 : 1, ax = Math.abs(x), near = gs(Math.max(0, Math.hypot(y - S[1], z - S[2]) - 0.03), 0.02), r = 1 + (fat - 1) * near; o[0] = s * (p0[0] + (ax - S[0]) * (1 + 0.035 * q('leg'))); o[1] = p0[1] + (y - S[1]) * r; o[2] = p0[2] + (z - S[2]) * r; };
  const H = (x, y, z, o) => { if (F) { F(x, y, z, t); x = t[0]; y = t[1]; z = t[2]; } o[0] = n0[0] + (x - N[0]) * hd; o[1] = n0[1] + (y - N[1]) * hd; o[2] = n0[2] + (z - N[2]) * hd; };
  return { body: B, arm: A, head: H, headScale: hd, scale: 1 + 0.075 * q('height'), identity: !F && !sl && !sh && !bu && !wa && !hi && lg === 1 && hd === 1 };
}
