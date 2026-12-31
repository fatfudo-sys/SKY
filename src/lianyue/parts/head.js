// 頭部與臉：以「水平橫斷面 + 正面高度場」雕塑臉型，眼/口為網格上的裂縫（slit），所有表情都由同一組參數重算頂點 → morph。
// 尺寸以公尺計；眼睛局部座標以 mm 計（原點 = 虹膜中心）。
import { lookFace, lookEye } from '../core/skinlook.js';
import { FRINGE_GLSL } from '../core/fringe.js';

import { DETAIL } from '../core/detail.js';
import * as GX from '../gl/index.js';
import { onTint } from '../custom/tint.js';
import { makeFaceWarp } from '../custom/shape.js';
const MM = 0.001, _k = new GX.Color(), _k2 = new GX.Color();
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s));

/* ───────── 曲線工具 ───────── */
/** 自然三次樣條（C2）。t: 遞增參數；rows: 各點向量 */
function spline(t, rows) {
  const n = t.length, m = rows[0].length, M = rows.map(() => new Array(m).fill(0)), c = new Float64Array(n);
  for (let k = 0; k < m; k++) {
    const d = new Float64Array(n); c.fill(0);
    for (let i = 1; i < n - 1; i++) {
      const h0 = t[i] - t[i - 1], h1 = t[i + 1] - t[i], b = 2 * (h0 + h1) - h0 * c[i - 1];
      c[i] = h1 / b; d[i] = (6 * ((rows[i + 1][k] - rows[i][k]) / h1 - (rows[i][k] - rows[i - 1][k]) / h0) - h0 * d[i - 1]) / b;
    }
    for (let i = n - 2; i > 0; i--) M[i][k] = d[i] - c[i] * M[i + 1][k];
  }
  return (x) => {
    let a = 0, b = n - 1; while (b - a > 1) { const q = (a + b) >> 1; t[q] > x ? (b = q) : (a = q); }
    const h = t[b] - t[a], A = (t[b] - x) / h, B = 1 - A, out = new Array(m);
    for (let k = 0; k < m; k++) out[k] = A * rows[a][k] + B * rows[b][k] + ((A * A * A - A) * M[a][k] + (B * B * B - B) * M[b][k]) * h * h / 6;
    return out;
  };
}
/** 保形（單調）三次插值 y(x) */
function mono(pts) {
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return (x) => {
    if (x <= pts[0][0]) return pts[0][1]; if (x >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (pts[i + 1][0] < x) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (x - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
/** 2D 平滑折線 → 取樣 f(t∈0..1) */
function path2(pts) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.sqrt(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])));
  const s = spline(L, pts); return (t) => s(clamp(t) * L[L.length - 1]);
}

/* ───────── 頭型：美術控制曲線 ───────── */
// [Y, 半寬 w(正面輪廓), zf(側面輪廓，不含鼻), zc(最寬處 z = 下顎線), zb(後緣/下顎底)]
const SECT = [
  [1.4362, 0.0000, 0.0615, 0.0615, 0.0615], // 下巴尖
  [1.4382, 0.0094, 0.0672, 0.0590, 0.0480],
  [1.4435, 0.0182, 0.0710, 0.0530, 0.0320],
  [1.4535, 0.0312, 0.0736, 0.0390, 0.0080],
  [1.4680, 0.0462, 0.0768, 0.0225, -0.0230],
  [1.4810, 0.0560, 0.0785, 0.0135, -0.0480],
  [1.5000, 0.0660, 0.0794, 0.0105, -0.0680],
  [1.5240, 0.0732, 0.0790, 0.0080, -0.0880],
  [1.5500, 0.0776, 0.0812, -0.0030, -0.1000],
  [1.5850, 0.0820, 0.0836, -0.0110, -0.1070],
];
for (const a of [22, 44, 64, 79, 90]) { const r = a * Math.PI / 180, c = a === 90 ? 0 : Math.cos(r); SECT.push([1.585 + 0.0992 * Math.sin(r), 0.082 * c, -0.012 + 0.0956 * c, -0.012, -0.012 - 0.095 * c]); }
const SECTQ = (() => {
  // 兩端極點以鏡射虛點延伸，保證圓順
  const flip = (r) => [r[0], -r[1], r[4], r[3], r[2]], n = SECT.length, all = [flip(SECT[2]), flip(SECT[1]), ...SECT, flip(SECT[n - 2]), flip(SECT[n - 3])], q = [0];
  for (let i = 1; i < all.length; i++) q.push(q[i - 1] + Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1], (all[i][2] - all[i - 1][2])));
  const q0 = q[2], q1 = q[2 + n - 1], f = spline(q, all), N = 3000, lut = new Float64Array(N + 1);
  { let k = 0; for (let i = 0; i <= N; i++) { const y = lerp(SECT[0][0], SECT[n - 1][0], i / N); while (k < 6000 && f(lerp(q0, q1, (k + 1) / 6000))[0] < y) k++; const a = lerp(q0, q1, k / 6000), b = lerp(q0, q1, Math.min(k + 1, 6000) / 6000), ya = f(a)[0], yb = f(b)[0]; lut[i] = lerp(a, b, yb > ya ? clamp((y - ya) / (yb - ya)) : 0); } }
  const ofY = (y) => { const s = clamp((y - SECT[0][0]) / (SECT[n - 1][0] - SECT[0][0])) * N, i = Math.min(N - 1, Math.floor(s)); return lerp(lut[i], lut[i + 1], s - i); };
  return { f, q0, q1, ofY };
})();
const sect = (y) => SECTQ.f(SECTQ.ofY(y));

const EYE = { x: 0.0402, y: 1.5250 }, MOUTH = { y: 1.4690 };
// 鼻樑側面輪廓（相對鼻尖高 1）
const NOSE = mono([[1.4818, 0], [1.4853, 0.24], [1.4885, 0.55], [1.4925, 0.88], [1.4962, 1], [1.4995, 0.90], [1.5035, 0.68], [1.5090, 0.41], [1.5155, 0.21], [1.5230, 0.09], [1.5330, 0.02], [1.5430, 0]]);
const NOSEW = mono([[1.484, 6.0], [1.4955, 4.6], [1.506, 3.9], [1.522, 4.6], [1.543, 6.5]]);
// 口鼻間的側面起伏 mm：人中 → 上唇 → 口裂 → 下唇 → 唇下，單一平滑曲線（側臉由鼻尖一路斜收到下巴）
const MUZ = mono([[1.4500, 0], [1.4570, 0.15], [1.4615, 0.75], [1.4652, 2.15], [1.4688, 2.0], [1.4722, 3.3], [1.4760, 4.2], [1.4815, 4.1], [1.4870, 2.4], [1.4940, 0]]);
/** 正面高度場上的雕塑起伏（加在 z） */
function bumps(x, y) {
  const ax = Math.abs(x) / MM, Y = y;
  let z = 0;
  if (Y > 1.481 && Y < 1.543 && ax < 24) z += 15.4 * NOSE(Y) * Math.exp(-Math.pow(ax / (NOSEW(Y) * 1.35), 1.75));
  if (Y > 1.450 && Y < 1.494 && ax < 40) z += MUZ(Y) * gauss(ax, 10.5);
  z += 1.7 * gauss(ax - 43, 13) * gauss((Y - 1.4985) / MM, 11); // 蘋果肌
  z -= 1.7 * gauss(ax - 19, 7.5) * gauss((Y - 1.530) / MM, 8); // 眼窩內側
  z -= 3.4 * gauss(ax - 42, 17) * gauss((Y - 1.527) / MM, 13); // 眼窩：整個眼面後退，外側回升 → 眼睛朝前、遠側眼角仍看得見
  z += 1.8 * gauss(ax - 65, 7) * gauss((Y - 1.524) / MM, 13); // 眼尾外側顴弓
  return z * MM;
}
/** 橫斷面形狀：X = x/w ∈[0,1] → 前半深度比例。眼、頰高度用較方的超橢圓：眼睛所在面朝前，轉折集中到太陽穴 */
const SECN = mono([[1.445, 1.95], [1.470, 2.25], [1.500, 2.75], [1.5250, 3.0], [1.5450, 2.75], [1.572, 2.25], [1.600, 2.1]]);
const secZ = (X, y) => { const n = SECN(y); return Math.pow(Math.max(0, 1 - Math.pow(Math.min(Math.abs(X), 1), n)), 1 / Math.max(2, n)); };
/** 臉表面 z = F(x,y) */
function faceZ(x, y) { const [, w, zf, zc] = sect(y); return zc + (zf - zc) * secZ(x / w, y) + bumps(x, y); }
/** 表面點：X 為半寬比例（帶號），back=後半/下顎底 */
function surf(X, y, back, s = sect(y)) {
  const [, w, zf, zc, zb] = s;
  return back ? [X * w, y, zc + (zb - zc) * Math.sqrt(Math.max(0, 1 - X * X))] : [X * w, y, zc + (zf - zc) * secZ(X, y) + bumps(X * w, y)];
}

/* ───────── 眼瞼輪廓（mm，+X 側眼，原點虹膜中心） ───────── */
const XI = -18.2, XO = 21.0, CI = -1.4, CO = 3.2; // 內、外眼角
const UP = mono([[XI, CI], [-17.4, 1.7], [-15.4, 4.3], [-12, 6.9], [-7, 8.9], [0, 9.8], [8, 9.7], [14, 8.8], [18.2, 7.2], [20.4, 5.3], [XO, CO]]);
const LO = mono([[XI, CI], [-16.6, -5.0], [-13.4, -8.2], [-8.6, -10.6], [-1, -11.7], [6, -11.2], [12.2, -8.9], [17, -5.0], [20, -0.4], [XO, CO]]);
const cornerLine = (x) => lerp(CI, CO, clamp((x - XI) / (XO - XI)));
const arch = (x) => { const s = clamp((x - XI) / (XO - XI)) * 2 - 1; return Math.pow(Math.max(0, 1 - s * s), 0.85); };
const CLOSE = (x) => cornerLine(x) - 8.6 * Math.pow(arch(x), 1.45); // 闔眼線：貼近下眼瞼的淺弧
const JOY = (x) => cornerLine(x) - 2.2 + 7.4 * Math.pow(arch(x), 1.2) - 1.2 * smooth(0.6, 1, Math.abs((x - 0.9) / 20.5)); // 笑眼 ^^
/** 給定表情參數 → 上/下瞼高度 */
function lids(x, p, side) {
  const s = clamp((x - XI) / (XO - XI)), a = arch(x), b = side > 0 ? p.bL : p.bR;
  let u = UP(x), l = LO(x);
  u += (p.lidU || 0) * a - (p.lidIn || 0) * a * (1 - s) - (p.lidOut || 0) * a * s; l += (p.lidL || 0) * a;
  if (b) { const c = CLOSE(x); u = lerp(u, c, b); l = lerp(l, c, b); }
  if (p.joy) { const c = JOY(x); u = lerp(u, c, p.joy); l = lerp(l, c, p.joy); }
  return [u, l];
}
/** 眼周皮膚隨眼瞼推移：kind 'U' 上瞼側 / 'L' 下瞼側。回傳新的 y(mm) */
function eyeWarp(lx, ly, kind, p, side) {
  const xc = clamp(lx, XI, XO), out = Math.max(XI - lx, lx - XO, 0), g = 1 - smooth(0, 11, out), [u, l] = lids(xc, p, side);
  if (g <= 0) return ly;
  if (kind === 'U') return ly + u * g * Math.pow(clamp(1 - ly / 31), 1.7);
  return ly + l * g * Math.pow(clamp(1 + ly / 27), 1.7);
}

/* ───────── 表情參數 ───────── */
const REST = { bL: 0, bR: 0, joy: 0, lidU: 0, lidIn: 0, lidOut: 0, lidL: 0, smile: 0, oU: 0, oL: 0, jaw: 0, narrow: 0, round: 0, browIn: 0, browOut: 0, browUp: 0, browPull: 0, cheek: 0 };
const EXPR = {
  blinkL: { bL: 1 }, blinkR: { bR: 1 },
  smile: { smile: 1, lidL: 1.9, lidU: -0.6, cheek: 1, browUp: 0.6 },
  joy: { joy: 1, smile: 1.25, oU: 0.6, oL: 4.2, jaw: 1.6, cheek: 1.4, browUp: 1.8 },
  angry: { lidIn: 3.0, lidU: -0.6, lidL: 1.0, browIn: -4.6, browOut: 1.4, browPull: 2.0, smile: -0.75 },
  sad: { lidOut: 2.6, lidU: -1.0, browIn: 3.4, browOut: -2.2, browPull: 0.8, smile: -0.9 },
  surprised: { lidU: 1.7, lidL: -0.7, browUp: 3.6, oU: 0.9, oL: 3.2, jaw: 2.0, narrow: 0.42 },
  A: { oU: 1.5, oL: 7.6, jaw: 4.2, narrow: 0.06 },
  O: { oU: 2.3, oL: 4.6, jaw: 3.0, narrow: 0.54, round: 1 },
};
let WM = 14.5; // 嘴半寬 mm（建網格時對齊到欄）
const mouthOpen = (ax) => Math.pow(Math.max(0, 1 - (ax / WM) ** 2), 0.62);
/** 口周與下顎的位移（輸入/輸出皆為公尺的 x,y；kind 'u' 上唇側 'l' 下唇側） */
function mouthWarp(x, y, kind, p) {
  const ax = Math.abs(x) / MM, d = (y - MOUTH.y) / MM, rest = (1.25 * smooth(3, WM, ax) - 0.35) * gauss(d, 3.5) * (1 - smooth(WM, WM + 7, ax));
  let dy = rest, dx = 0; const cy = gauss(d, 7.5), c1 = gauss(ax - WM, 7.5) * cy, c2 = gauss(ax + WM, 7.5) * cy, cr = c1 + c2, cd = c1 - c2; // 左右對稱相加／相減，中線才不會折角
  dy += p.smile * (2.7 * cr - 0.5 * gauss(ax, 7) * gauss(d, 5)); dx += Math.max(p.smile, 0) * 1.7 * cd;
  dy += p.cheek * 1.0 * gauss(ax - 34, 11) * gauss(d - 22, 9);
  const o = p.round ? Math.pow(mouthOpen(ax), 1 - 0.45 * p.round) : mouthOpen(ax); // round：嘴形趨近圓形
  if (kind === 'u') dy += p.oU * o * Math.pow(clamp(1 - d / 14), 1.4); else { dy -= p.oL * o * Math.pow(clamp(1 + d / 25), 1.6); dy -= p.jaw * smooth(0, -31, d); }
  dx -= p.narrow * ax * Math.exp(-((ax / 21) ** 4)) * gauss(d, 9);
  return [x + Math.sign(x) * dx * MM, y + dy * MM];
}

export async function build(ctx) {
  const { rest } = ctx; // 讓出畫面：做滿幾毫秒就等下一幀（見 character.js）
  const { GX, rig, anat, PAL, toon, canvasTex, G } = ctx, TAP = DETAIL.on ? DETAIL.tap : 9;
  const rgb = (h) => { const c = new GX.Color(h); return [c.r, c.g, c.b]; };
  const mixc = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

  /* ═════════ 1. 臉/頭皮主網格（欄 = 橫斷面比例 X，列 = 高度） ═════════ */
  const wEye = sect(EYE.y)[1], cols = []; // 半側欄 {X, back}
  for (const x of [0, 1.5, 3.0, 4.6, 6.4, 8.6, 11.2, 14, 17]) cols.push({ X: x * MM / wEye });
  const cI = cols.length, NE = 22; // 眼裂 22 段，兩端較密
  for (let k = 0; k <= NE; k++) { const t = k / NE, s = lerp(t, 0.5 - 0.5 * Math.cos(Math.PI * t), 0.72); cols.push({ X: (EYE.x + lerp(XI, XO, s) * MM) / wEye, lx: lerp(XI, XO, s) }); }
  const cO = cols.length - 1;
  { const X0 = cols[cO].X, n = 6, N = 3, z0 = Math.pow(1 - X0 ** N, 1 / N); for (let k = 1; k <= n; k++) { const zr = z0 * (1 - k / n); cols.push({ X: k === n ? 1 : Math.pow(1 - zr ** N, 1 / N) }); } } // 依深度等分，太陽穴轉折才圓順
  const cSide = cols.length - 1;
  for (let k = 1; k <= 6; k++) cols.push({ X: k === 6 ? 0 : Math.cos(k / 6 * Math.PI / 2), back: true }); // 後腦全被髮蓋住，只需撐住下顎底
  const H = cols.length - 1, ring = []; // 整圈（+X 側往後繞到 -X）
  for (let i = 0; i <= H; i++) ring.push({ ...cols[i], s: 1, c: i }); for (let i = H - 1; i > 0; i--) ring.push({ ...cols[i], s: -1, c: i });
  const NC = ring.length;
  // 嘴角對齊到欄
  const wM = sect(MOUTH.y)[1]; let cM = 0; for (let i = 0; i < cO; i++) if (Math.abs(cols[i].X * wM - 0.0146) < Math.abs(cols[cM].X * wM - 0.0146)) cM = i; WM = cols[cM].X * wM / MM;
  // 列高度（由上而下），ey / mo 為裂縫列
  const ys = []; const span = (a, b, n, k = 1) => { for (let i = 0; i < n; i++) ys.push(lerp(a, b, Math.pow(i / n, k))); };
  const qTop = SECTQ.q1, qa = (y) => SECTQ.ofY(y); const rowsQ = [];
  for (let i = 1; i < 8; i++) rowsQ.push(lerp(qTop, qa(1.572), i / 8));
  span(1.572, EYE.y, 13, 0.86); const eyI = rowsQ.length + ys.length; span(EYE.y, 1.503, 10, 1.12); span(1.503, 1.4835, 13); span(1.4835, MOUTH.y, 9); const moI = rowsQ.length + ys.length; span(MOUTH.y, 1.4535, 9, 1.05);
  for (const y of ys) rowsQ.push(qa(y));
  { const a = qa(1.4535), n = 11; for (let i = 0; i < n; i++) rowsQ.push(lerp(a, SECTQ.q0, i / n)); }
  const NR = rowsQ.length, V = []; // 頂點描述
  const S = rowsQ.map((q) => SECTQ.f(q)); const vid = [[], []]; // [上側/一般, 下側]
  for (let j = 0; j < NR; j++) { vid[0].push([]); vid[1].push([]); for (let i = 0; i < NC; i++) {
    const c = ring[i], slitE = j === eyI && c.c > cI && c.c < cO && !c.back, slitM = j === moI && c.c < cM && !c.back;
    const mk = (up) => { V.push({ j, c, up }); return V.length - 1; };
    const a = mk(j < eyI || (j > eyI && j < moI) ? j < eyI || 'n' : true); vid[0][j].push(a); vid[1][j].push(slitE || slitM ? mk(false) : a);
  } }
  const poleT = V.push({ pole: 1 }) - 1, poleB = V.push({ pole: -1 }) - 1;

  /** 頂點位置（給定表情參數） */
  function vpos(v, p) {
    if (v.pole) { const s = SECTQ.f(v.pole > 0 ? SECTQ.q1 : SECTQ.q0); return v.pole > 0 ? [0, s[0], s[3]] : jawBack([0, s[0], s[3]], p); }
    const { j, c } = v, s = S[j], w = s[1];
    if (c.back) return jawBack(surf(c.s * c.X, s[0], true, s), p);
    let x = c.X * w, y = s[0]; const near = j <= eyI + 24 && s[0] < 1.557;
    if (near && c.c < cSide) { const lx = (x - EYE.x) / MM, ly = (y - EYE.y) / MM, U = j < eyI || (j === eyI && v.up === true); y = EYE.y + eyeWarp(lx, ly, U ? 'U' : 'L', p, c.s) * MM; }
    const X = c.X >= 0.9999 ? 1 : c.X; x *= c.s;
    if (y < 1.515) { // 口周
      const kind = j < moI || (j === moI && v.up === true) ? 'u' : 'l', fade = 1 - smooth(0.72, 1, X), [x1, y1] = mouthWarp(x, y, kind, p); x = lerp(x, x1, fade); y = lerp(y, y1, kind === 'l' ? 1 : fade);
      if (kind === 'l') { // 下顎以剛體方式下移：用原高度取 z，避免下巴變形
        const yr = mouthWarp(x, s[0], 'l', REST)[1]; return [x, y, X >= 0.9999 ? s[3] : zOf(x, s, X) + (y - yr) * 0.28 * smooth(0, 0.012, MOUTH.y - s[0])]; }
    }
    if (y === s[0]) return [x, y, s[3] + (s[2] - s[3]) * secZ(X, y) + bumps(x, y)];
    return [x, y, faceZ(x, y)];
  }
  const zOf = (x, s, X) => s[3] + (s[2] - s[3]) * secZ(Math.abs(X) > 0.9 ? X : x / s[1], s[0]) + bumps(x, s[0]);
  function jawBack(q, p) { return p.jaw ? [q[0], q[1] - p.jaw * MM * smooth(0, -31, (q[1] - MOUTH.y) / MM) * smooth(-0.005, 0.045, q[2]), q[2]] : q; }

  // 三角形
  const idx = []; const quad = (a, b, c, d) => { idx.push(a, c, b, b, c, d); };
  for (let j = 0; j < NR - 1; j++) for (let i = 0; i < NC; i++) { const k = (i + 1) % NC; quad(vid[1][j][i], vid[1][j][k], vid[0][j + 1][i], vid[0][j + 1][k]); }
  for (let i = 0; i < NC; i++) { const k = (i + 1) % NC; idx.push(poleT, vid[0][0][i], vid[0][0][k], poleB, vid[1][NR - 1][k], vid[1][NR - 1][i]); }

  /* 附加頂點（眼瞼厚度、口腔）：以主網格頂點 + 位移描述 */
  const uvF = (x, y, z) => [0.5 + (x + Math.sign(x) * 0.0038 * Math.log(1 + Math.exp((0.062 - z) / 0.007))) / 0.3, (y - 1.41) / 0.21]; // 側面依深度展開，避免貼圖拉長
  const extra = []; // {pos(p), n, uv, col, face, ol}
  const base = V.length, addX = (o) => base + extra.push(o) - 1;
  const lashC = rgb('#7a3b34'), rimLo = rgb('#e9b3a2'), white = [1, 1, 1];
  for (const sg of [1, -1]) { // 眼瞼內緣
    for (const lo of [0, 1]) {
      const list = ring.map((c, i) => [c, i]).filter(([c]) => c.s === sg && !c.back && c.c >= cI && c.c <= cO).sort((a, b) => a[0].c - b[0].c).map(([, i]) => vid[lo][eyI][i]);
      const pr = list.map((v) => [0, 1].map((k) => addX({ pos: (p) => { const q = vpos(V[v], p); return [q[0], q[1] + k * (lo ? -0.0004 : 0.0004), q[2] - k * 0.0050]; }, col: lo ? rimLo : lashC, n: [0, lo ? 1 : -1, 0.3], ol: 0, face: 0 })));
      for (let i = 0; i < pr.length - 1; i++) { const [a, b] = pr[i], [c, d] = pr[i + 1]; (lo ? sg > 0 : sg < 0) ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
    }
  }
  { // 口腔：上唇緣 → 內部 → 下唇緣
    const list = []; for (let i = -cM; i <= cM; i++) list.push((i + NC) % NC);
    const prof = [[0, 0, 0], [0.01, 0.9, 0.0], [0.24, 1.6, 0.30], [0.30, 6, 0.36], [0.55, 11, 0.55], [0.92, 4, 0.9], [1, 0.5, 1]], P = list.map((i, m) => prof.map(([t, dz, tv]) => addX({
      pos: (p) => { const a = vpos(V[vid[0][moI][i]], p), b = vpos(V[vid[1][moI][i]], p), y = lerp(a[1], b[1], t); return [lerp(a[0], b[0], t) * (1 - dz * 0.012), y, lerp(a[2], b[2], t) - dz * MM * (0.2 + 0.8 * mouthOpen(Math.abs(ring[i].X * wM / MM)))]; },
      uv: [lerp(0.3, 0.7, m / (list.length - 1)), lerp(0.088, 0.006, tv)], col: white, n: [0, 0, 1], ol: 0, face: 2 })));
    for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < prof.length - 1; k++) { const a = P[i][k], b = P[i + 1][k], c = P[i][k + 1], d = P[i + 1][k + 1]; idx.push(a, c, b, b, c, d); }
  }

  /* 2. 耳朵：環狀輪廓 × 徑向起伏 */
  const earOut = (() => { const P = [[-3, 5], [-1, 13], [4, 19.5], [11.5, 22], [19, 18.5], [22, 10.5], [20.5, 1.5], [15.5, -7], [9.5, -14], [4, -17.5], [-0.5, -14.5], [-2, -8], [-3.6, -1.5]]; const n = P.length, a = [...P.slice(-3), ...P, ...P.slice(0, 4)], t = a.map((_, i) => i - 3), f = spline(t, a); return (u) => f((((u % 1) + 1) % 1) * n); })();
  for (const sg of [1, -1]) {
    const O = [0.0660, 1.5115, -0.0120], B = [0.56, 0.02, -1.02], U = [0.05, 0.985, -0.165], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], N = cr(B, U).map((v) => v), cen = [7.5, 3.5], nu = 24;
    const RR = [0.0, 0.22, 0.40, 0.54, 0.66, 0.77, 0.87, 0.95, 1.0, 0.985, 0.90, 0.62], rows = [];
    const at = (u, k) => {
      const [ox, oy] = earOut(u), r = RR[k], back = k >= 9, low = smooth(-6, -13, oy), front = smooth(3, -2, ox); // 耳垂 / 耳屏側
      const ridge = (c, w) => gauss(r - c, w);
      let h = back ? [0.2, -2.4, -7][k - 9] : -3.6 * (1 - smooth(0.25, 0.52, r)) * (1 - low * 0.5) + 1.5 * ridge(0.58, 0.075) * (1 - low) * (1 - front) - 1.1 * ridge(0.76, 0.07) * (1 - low) * (1 - front * 0.7) + 1.9 * ridge(0.92, 0.075) * (1 - 0.6 * low) * (1 - 0.8 * front) + 0.9 * low * ridge(0.75, 0.2) + 1.4 * front * ridge(0.62, 0.12) * smooth(6, 0, Math.abs(oy + 1));
      const x = lerp(cen[0], ox, r), y = lerp(cen[1], oy, r); h -= front * r * 2.5;
      return [0, 1, 2].map((i) => O[i] + (B[i] * x + U[i] * y + N[i] * (h + 1.2)) * MM).map((v, i) => (i ? v : v * sg));
    };
    for (let k = 0; k < RR.length; k++) { rows.push([]); for (let i = 0; i < nu; i++) { const q = at(i / nu, k), r = RR[k]; const pit = k < 9 ? Math.max(1 - smooth(0.12, 0.5, r), 0.75 * gauss(r - 0.77, 0.055) * smooth(-9, 0, earOut(i / nu)[1])) : 0; rows[k].push(addX({ pos: () => q, col: mixc(white, rgb('#f7c3b2'), pit), sh: 1 - pit * 0.35, ol: k < 7 ? 0 : 0.9, face: -1, auto: true })); } }
    for (let k = 0; k < RR.length - 1; k++) for (let i = 0; i < nu; i++) { const m = (i + 1) % nu, a = rows[k][i], b = rows[k][m], c = rows[k + 1][i], d = rows[k + 1][m]; sg < 0 ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  }
  /* 3. 頸：下緣略內縮，讓 torso 的頸部蓋過；上緣外擴接下顎底 */
  { const nu = 28, nv = 8, rows = []; for (let k = 0; k <= nv; k++) { const y = lerp(1.408, 1.484, k / nv), t = (Math.min(y, 1.5) - 1.36) / 0.14, zc = lerp(-0.018, -0.004, t), d = -0.0013 * (1 - smooth(1.4415, 1.4505, y)) + 0.0075 * Math.pow(smooth(1.446, 1.487, y), 1.4); rows.push([]);
    for (let i = 0; i < nu; i++) { const a = i / nu * Math.PI * 2, q = [Math.sin(a) * (0.0315 + d), y, zc + Math.cos(a) * (0.0325 + d)]; rows[k].push(addX({ pos: () => q, col: white, ol: smooth(1.418, 1.43, y), sh: 1 - 0.58 * smooth(1.420, 1.432, y), face: -1, auto: true, neck: true })); } }
  for (let k = 0; k < nv; k++) for (let i = 0; i < nu; i++) { const m = (i + 1) % nu; idx.push(rows[k][i], rows[k][m], rows[k + 1][i], rows[k][m], rows[k + 1][m], rows[k + 1][i]); } }

  /* 4. 組裝主網格 */
  const NV = base + extra.length, posOf = (p) => { const a = new Float32Array(NV * 3); V.forEach((v, i) => a.set(vpos(v, p), i * 3)); extra.forEach((e, i) => a.set(e.pos(p), (base + i) * 3)); return a; };
  // 表情中的眼瞼部分拆成獨立 morph（名稱_eye），閉眼時可單獨淡出，疊加才不會過衝
  const expr = {}; for (const [k, v] of Object.entries(EXPR)) { const a = { ...REST }, e = { ...REST }; let eye = false; for (const q in v) if (q.startsWith('lid')) { e[q] = v[q]; eye = true; } else a[q] = v[q]; expr[k] = a; if (eye) expr[k + '_eye'] = e; }
  const morphsOf = async (fn, P0) => { const o = {}; for (const [k, p] of Object.entries(expr)) { await rest(); const a = fn(p); for (let i = 0; i < a.length; i++) { a[i] -= P0[i]; if (Math.abs(a[i]) < 1e-7) a[i] = 0; } o[k] = a; } return o; };
  const P0 = posOf(REST), uv = new Float32Array(NV * 2), nor = new Float32Array(NV * 3), colr = new Float32Array(NV * 3).fill(1), face = new Float32Array(NV), ol = new Float32Array(NV).fill(1), sh = new Float32Array(NV).fill(1);
  const g = new GX.BufferGeometry(); g.setAttribute('position', new GX.BufferAttribute(P0, 3)); g.setIndex(idx); g.computeVertexNormals(); const gn = g.attributes.normal.array;
  const nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  V.forEach((v, i) => {
    const q = [P0[i * 3], P0[i * 3 + 1], P0[i * 3 + 2]]; uv.set(uvF(...q), i * 2); let n = [gn[i * 3], gn[i * 3 + 1], gn[i * 3 + 2]];
    if (!v.pole && !v.c.back && Math.abs(v.c.X) < 0.93) { const e = 4e-4; n = nrm([-(faceZ(q[0] + e, q[1]) - faceZ(q[0] - e, q[1])) / (2 * e), -(faceZ(q[0], q[1] + e) - faceZ(q[0], q[1] - e)) / (2 * e), 1]); }
    if (!(n[0] + n[1] + n[2] === n[0] + n[1] + n[2])) n = [0, -0.6, 0.8]; // 下巴尖的極點沒有有限差分
    nor.set(n, i * 3); if (!v.pole && v.c.back) sh[i] = 1 - 0.35 * smooth(1.492, 1.470, q[1]); face[i] = v.pole ? 0 : v.c.back ? 0 : 1 - smooth(0.93, 1.0, v.c.X);
    if (!v.pole && !v.c.back) { // 描邊：眼、口周圍歸零，鼻尖減弱
      const lx = (Math.abs(q[0]) - EYE.x) / MM, ly = (q[1] - EYE.y) / MM, e = Math.hypot(lx / 27, ly / 18), m = Math.hypot(q[0] / 0.0185, (q[1] - MOUTH.y) / 0.0017);
      ol[i] = Math.min(smooth(0.95, 1.35, e), smooth(0.8, 1.3, m)) * (1 - 0.35 * gauss(q[0] / MM, 9) * gauss((q[1] - 1.496) / MM, 9));
    }
  });
  extra.forEach((e, k) => { const i = base + k; uv.set(e.uv || [0.03, 0.5], i * 2); nor.set(e.auto ? [gn[i * 3], gn[i * 3 + 1], gn[i * 3 + 2]] : nrm(e.n), i * 3); colr.set(e.col, i * 3); face[i] = e.face; ol[i] = e.ol; if (e.sh) sh[i] = e.sh; });
  g.setAttribute('normal', new GX.BufferAttribute(nor, 3)); g.setAttribute('uv', new GX.BufferAttribute(uv, 2)); g.setAttribute('color', new GX.BufferAttribute(colr, 3));

  /* 5. 臉部貼圖：腮紅、唇、眼影（髮際線與明暗由 shader 解析計算） */
  const faceTex = canvasTex(1024, 1024, (x, W, Hh) => {
    const X = (m) => (0.5 + m / 300) * W, Y = (y) => (1 - (y - 1.41) / 0.21) * Hh, K = W / 300; // mm → px
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, Hh);
    const blob = (cx, cy, rx, ry, c, a, rot = 0) => { x.save(); x.translate(X(cx), Y(cy)); x.rotate(rot); x.scale(rx * K, ry * Hh / 210); const gr = x.createRadialGradient(0, 0, 0, 0, 0, 1); const [r, g2, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); for (let i = 0; i <= 8; i++) { const t = i / 8; gr.addColorStop(t, `rgba(${r},${g2},${b},${a * Math.pow(1 - t * t, 1.6)})`); } x.fillStyle = gr; x.fillRect(-1, -1, 2, 2); x.restore(); };
    for (const s of [1, -1]) {
      blob(s * 48, 1.5030, 34, 16, '#f9b0a4', 0.23, s * 0.12);
      for (const [bx, by, rx, ry, a] of [[23, 1.5330, 8, 7, 0.20], [30, 1.5390, 11, 5, 0.16], [41, 1.5420, 13, 4.5, 0.14], [54, 1.5410, 14, 5.5, 0.24], [68, 1.5350, 14, 8, 0.36]]) blob(s * bx, by, rx, ry, '#f3a28e', a, s * 0.15); // 眼影：沿上瞼的柔弧，外側較深
      blob(s * 46, 1.5115, 16, 3.2, '#f7b3a2', 0.10);
    }
    blob(0, 1.4940, 7, 3.6, '#f7b09c', 0.26); blob(0, 1.4395, 12, 5, '#f8b7a5', 0.20);
    // 口腔（下方條帶）：牙 / 深紅 / 舌
    const t0 = Hh * (1 - 0.10); x.fillStyle = '#7c2b35'; x.fillRect(0, t0, W, Hh - t0); let gr = x.createLinearGradient(0, t0, 0, Hh); gr.addColorStop(0, '#5e1f2b'); gr.addColorStop(0.5, '#8a323b'); gr.addColorStop(1, '#a8434a'); x.fillStyle = gr; x.fillRect(0, t0, W, Hh - t0);
    x.fillStyle = '#fffaf5'; x.beginPath(); x.moveTo(W * 0.36, t0); x.lineTo(W * 0.64, t0); x.quadraticCurveTo(W * 0.62, t0 + Hh * 0.030, W * 0.5, t0 + Hh * 0.032); x.quadraticCurveTo(W * 0.38, t0 + Hh * 0.030, W * 0.36, t0); x.fill();
    x.fillStyle = '#dd7f7c'; x.beginPath(); x.ellipse(W * 0.5, Hh * 0.998, W * 0.135, Hh * 0.036, 0, 0, 7); x.fill();
  });
  // 妝容：唇形、眼影、眼周紅暈皆在 shader 以靜止座標解析繪製（不受貼圖解析度限制，並跟著五官形變）
  const LIPK = 0.55, LIP0 = '#ee958f'; // 原妝唇色（比色票再透亮一點，配合半透明疊色）
  const makeU = { uLip: { value: new GX.Color('#ee958f') }, uLipK: { value: LIPK }, uShadow: { value: new GX.Color('#f3a28e') }, uShadowK: { value: 0 }, uShut: { value: new GX.Vector2() }, uRosy: { value: 0 } };
  const faceMat = toon({ name: 'head_face', kind: 'skin', color: PAL.skin, map: faceTex, spec: '#000000', rim: 0.09,
    hook: {
      vpars: 'attribute float aFace; varying float vFace;', vmain: 'vFace = aFace;',
      uniforms: { uScalp: { value: new GX.Color(PAL.hairShade) }, ...makeU },
      fpars: /* glsl */`
varying float vFace; uniform vec3 uScalp, uLip, uShadow; uniform float uLipK, uShadowK, uRosy; uniform vec2 uShut;
float gs(float d, float s){ return exp(-d*d/(2.*s*s)); }
// 每點的「受光門檻角」：光由正面(0)水平轉到側後方(1)時，何時落入陰影。p.x>0 = 向光側。
float faceT(vec3 p){
  vec2 q = vec2(p.x*1000., (p.y-1.5)*1000.);
  float az = atan(p.x*1.12, p.z + .016) / PI;            // 理想化的臉部方位角
  float T = .555 + az * 1.02;
  float ny = clamp((31.-q.y)/37., 0., 1.);
  T -= .21 * gs(q.x+mix(12.,5.4,ny), mix(3.2,3.9,ny)) * smoothstep(-11.,-4.5,q.y-(q.x+6.)*.45) * (1.-smoothstep(18.,40.,q.y));   // 鼻側影（往上收窄接眼窩）
  T -= .10 * gs(q.x+17., 7.) * gs(q.y-31., 9.);             // 眼窩內側先入影
  T += .16 * gs(q.x+33. + (q.y+2.)*.25, 10.5) * gs(q.y-2., 9.5);        // 臉頰光三角
  T -= .06 * gs(q.x+30., 18.) * gs(q.y+30., 14.);           // 嘴側較早入影
  T += .05 * smoothstep(40., 85., q.y);
  return T;
}
// 上、下眼瞼輪廓（mm，與 UP/LO 相同曲線的多項式近似）
float lidUpY(float x){ float t = clamp(x,-18.,16.5)/20.; return 9.67+t*(-.13+t*(-2.01+t*(7.67+t*(-5.95-t*4.06)))); }
float lidLoY(float x){ float t = clamp(x,-18.,20.)/20.; return -11.46+t*(.55+t*(1.85+t*(-1.61+t*10.98))); }
/** 唇形：x=遮罩 y=上唇(1)/下唇(0) z=離口裂的比例 0..1 */
vec3 lipShape(vec2 p){ // p：mm，原點在口裂中央
  float a = min(abs(p.x)/14.4, 1.), d = p.y - (-.35 + 1.25*smoothstep(3.,14.5,abs(p.x)));
  float hu = 4.15*(1.-pow(a,1.65)) - .95*gs(p.x,1.7), hl = 5.3*pow(1.-a*a, .85);
  float h = d > 0. ? hu : hl, e = abs(d), w = max(fwidth(p.y), .001)*.8;
  float m = (1.-smoothstep(h-.55-w, h+.12+w, e)) * smoothstep(0., .5, h);
  return vec3(m, step(0.,d), clamp(e/max(h,.4),0.,1.));
}
${FRINGE_GLSL}
/** 柔化的瀏海影：在垂直於光線的平面上取一圈（約 1 公分）平均，避免生硬的色塊 */
float softHairShadow(float s0){
  float s = 0.; vec3 X = normalize(cross(vec3(0.,1.,0.), uLightDir)), Y = cross(uLightDir, X);
  for (int i = 0; i < ${TAP}; i++) { float r = sqrt((float(i)+.5)/${TAP}.)*.0105, a = float(i)*2.39996; s += hostShadow(vW + (X*cos(a) + Y*sin(a))*r, vN); }
  return mix(1., smoothstep(.0,1.,s/${TAP}.), uShadowOn);
}
float hairline(vec3 p){ // >0 = 頭皮。中央為兩道柔弧（中分處下探成美人尖），再順著瀏海內緣收下去
  float a = smoothstep(.066,.028,p.z), b = smoothstep(.030,.002,p.z), c = smoothstep(-.026,-.052,p.z+(p.y-1.50)*.25), ax = abs(p.x)*1000.;
  float h = 1.6100 - .036*a - .036*b - .115*c + .0085*gs(ax-11.5, 7.) - .0065*smoothstep(15.,30.,ax) - .0022*exp(-ax*.55);
  return p.y - h;
}`,
      shade: /* glsl */`
{
  vec3 hu = cross(uHeadF, uHeadR); vec3 lh = vec3(dot(L,uHeadR), dot(L,hu), dot(L,uHeadF));
  float side = lh.x < 0. ? -1. : 1.; float ang = atan(abs(lh.x), lh.z + .30*abs(lh.y)) / PI;
  vec3 fp = vec3(vO.x*side, vO.yz); float fx = uThr + (faceT(fp) - ang) * 2.6;
  float fk = clamp(vFace, 0., 1.);
  float cool = smoothstep(.02,.10,uKt[0].g-uKt[0].r); // 玉青等冷膚：粉暈逐通道相乘會變土黃 → 臉上改畫淡玫瑰色，頸與耳改為同色系的深一階（暖膚 cool=0，完全不變）
  if (cool > 0. && vFace < 1.5) { vec3 rr = base/max(uKt[0], vec3(.01)); float fl = clamp(rr.r-.5*(rr.g+rr.b), 0., 1.); vec3 k0 = uKt[0]*rr.r;
    base = mix(base, mix(k0*(1.-fl*vec3(.50,.22,.26)), mix(k0, vec3(.90,.47,.47)*mix(.6,1.,uKt[0].g), min(fl*2.6,.6)), fk), cool); }
  x = mix(x, fx, fk);
  float shF = shadow, fore = smoothstep(1.530,1.562,vO.y)*smoothstep(.12,.35,lh.z); // 臉中央不吃陰影貼圖，額頭保留一層淡而柔的瀏海影
  if (fk > 0.) shF = mix(shadow, fore > .001 && uLook < .5 ? mix(1., softHairShadow(shadow), fore*.52) : 1., smoothstep(0.,.3,fk));
  lit = smoothstep(uThr-uSoft, uThr+uSoft, x) * shF; shadow = shF;
  deep = max(smoothstep(uThr2-.07, uThr2+.07, x), fk*.9); x = uThr + (x-uThr)*mix(1., 2.2, fk); // 臉上的暖色交界帶收窄
  if (vFace < -.5) deep = 1.; // 頸、耳只用第一階陰影，與 torso 頸部一致
  // 鼻尖高光與鼻側細影（隨光左右移動）
  float sk = smoothstep(.02,.30,abs(lh.x)) , lk = fk * step(vFace, 1.5); vec2 n2 = vec2(fp.x*1000., (vO.y-1.4995)*1000.);
  float hiN = smoothstep(1.15,.55, length(vec2((n2.x-1.0*sk + n2.y*.05)/1.15, n2.y/3.6)));
  float loN = smoothstep(1.1,.35, length(vec2((n2.x+2.9 + (n2.y+3.)*.10)/.95, (n2.y+3.4)/3.4))) * sk;
  base = mix(base, base*vec3(.93,.76,.70), loN*lk*.75); extra += vec3(.10,.12,.13)*hiN*lk*lit;
  // 頭皮
  if (vFace > .3 && vFace < 1.5) {
    vec2 m = vec2(vO.x*1000., (vO.y-1.469)*1000.); vec3 skinK = uKt[0]/uKs[0]; // 膚色倍率
    if (abs(m.x) < 16. && abs(m.y) < 9.) {
      vec3 lp = lipShape(m); float in1 = smoothstep(0.,.55,lp.z), up = lp.y;
      vec3 lc = uLip * mix(vec3(1.), min(skinK*1.12, vec3(1.)), .30) * mix(mix(vec3(1.02,.84,.84), vec3(.80,.66,.70), step(.7,uLipK)), vec3(1.06), in1) * mix(1., .93, up); // 靠口裂較深，上唇略暗 → 有厚度
      lc = mix(lc, lc*.6+vec3(.4), .12*smoothstep(.45,.9,lp.z)*(1.-up));
      base = mix(base, lc, lp.x*uLipK*mix(1., .60, up*step(uLipK,.7))); // 原妝：上唇更淡
      float gl = gs(m.x-1.1*side, 4.6)*gs(m.y+2.75, .62) + .45*gs(m.x-1.4*side, 2.2)*gs(m.y-1.55, .42);
      base = mix(base, vec3(1.,.97,.95), gl*lp.x*.42);
    }
    vec2 e = vec2(abs(m.x)-40.2, (vO.y-1.525)*1000.);
    if (abs(e.x) < 40. && abs(e.y) < 30.) {
      float far = smoothstep(13.,24.,e.x), h = e.y-lidUpY(e.x), hl = lidLoY(e.x)-e.y;
      // 自訂眼影：睫毛上緣最濃 → 過雙眼皮後淡出，外側順著眼尾往太陽穴斜斜飛出；下瞼外側一抹細色與之相接
      float es = 0.;
      if (uShadowK > 0.) {
        float wing = smoothstep(15.,27.,e.x), top = mix(9.,15.5,smoothstep(-14.,17.,e.x)) - 3.*wing;
        float a = smoothstep(-1.6-5.*wing, 1.2+1.5*wing, h) * (1.-smoothstep(mix(.46,.30,wing)*top, top, h)) * mix(.50,1.,smoothstep(-15.,9.,e.x)) * smoothstep(-22.,-12.,e.x) * (1.-smoothstep(20.,33.,e.x));
        a *= mix(1., mix(.80,.34,smoothstep(-1.,4.5,h)) * smoothstep(-19.,2.,e.x) * (1.-.5*wing), vO.x > 0. ? uShut.x : uShut.y); // 闔眼時整片眼瞼攤開：改為睫毛邊濃、往上化開的淡暈
        float b = smoothstep(-1.8,.4,hl) * (1.-smoothstep(1.,4.,hl)) * smoothstep(-2.,15.,e.x) * (1.-smoothstep(19.,27.,e.x));
        es = max(a, b*.64) * uShadowK; float ed = es*(1.-smoothstep(2.,11.,h)*.30); // ed：貼近睫毛再深一階
        const vec3 Y = vec3(.2126,.7152,.0722); float pl = dot(uShadow, Y);
        vec3 pg = max(mix(vec3(pl), uShadow, 1.28), 0.); pg *= mix(.74, 1., smoothstep(.08,.42,distance(pg, uKt[0]))) * mix(.82, 1., smoothstep(.10,.55,dot(uKt[0], Y))); // 顏料：略提飽和；與膚色相近時壓深一階，深膚色上不浮粉
        base = mix(base, uKt[0], uShadowK*min(1., 1.5*gs(e.x-14.,20.)*gs(e.y-13.,9.))*smoothstep(-6.,4.,h)); // 先卸去原本的杏色
        base = mix(base, pg, ed*mix(.96,.86,smoothstep(.12,.45,pl))); base += (uShadow*.10+.01)*gs(h-6.5,1.8)*gs(e.x-3.,8.)*es; // 眼窩微光
      }
      float ro = max(gs(max(h,0.),5.)*smoothstep(-4.,17.,e.x)*smoothstep(-2.-7.*far,1.,h), gs(max(hl,0.),4.6)*smoothstep(-1.5,.5,hl)*smoothstep(-16.,14.,e.x)) * (1.-smoothstep(23.,34.,e.x)) * uRosy * (1.-es);
      base *= mix(vec3(1.), vec3(1.,.80,.77), ro*.85);
      float wo = smoothstep(-17.,-6.,e.x)*(1.-smoothstep(9.,18.,e.x))*uRosy; base = mix(base, base*vec3(.97,.86,.83), gs(hl-5.3,.75)*wo*.75); base += vec3(.045,.05,.05)*gs(hl-2.6,1.3)*wo; // 臥蠶
    }
  }
  float hs = hairline(vO); float isS = (vFace < -.5 || vFace > 1.5) ? 0. : smoothstep(-.0007,.0007,hs);
  float an = atan(vO.x, max(vO.z,.001))*30., st = abs(fract(an + .35*sin(vO.y*90.))-.5)*2., sw = fwidth(an)*2.;
  vec3 sc = uScalp*mix(1.07,.90,smoothstep(0.,.022,hs)) * (1.-.13*(1.-smoothstep(.10,.10+max(sw,.12),st))*(1.-smoothstep(.5,1.2,sw))); // 髮根：細髮絲線 + 越往瀏海深處越暗
  base = mix(base*mix(vec3(1.), vec3(.965,.885,.88), smoothstep(-.013,.001,hs)*step(-.5,vFace)*step(vFace,1.5)), sc*mix(.86,1.,lit), isS); lit = mix(lit, 1., isS); x = mix(x, 1., isS);
  if (vFace > 1.5) { x = 1.; lit = 1.; } // 口腔不受光
${lookFace('vO', 'vec4(40.2, 1.469, 1.4995, 10.5)', 'vec3(14.4, 4.15, 5.3)')}
}` } });
  g.attributes.position.needsUpdate = true;
  const neckFrom = base + extra.findIndex((e) => e.neck);
  const skinHead = (p, i) => (i >= neckFrom ? anat.bodyWeights(p) : [['head', 1]]);
  await rest();
  rig.add(g, faceMat, { name: 'head_face', skin: skinHead, morphs: await morphsOf(posOf, P0), outlineScale: (p, i) => Math.max(0.02, ol[i]), /* 0 會讓 core 把頂點丟到螢幕外而拉出碎片 */ shade: (p, i) => sh[i], attrs: { aFace: new GX.BufferAttribute(face, 1) } });

  /* ═════════ 眼球：略內凹的曲面，眼白/虹膜/高光皆在 shader 合成（視差 + 視線） ═════════ */
  await rest();
  const irisTex = canvasTex(1024, 1024, drawIris);
  const eyeU = { uIrisR: { value: irisRamp(new GX.Color('#e59a2c')) }, uFx: { value: new GX.Vector3() }, uHiY: { value: 4.1 }, uIrisK: { value: 0 }, uIrisS: { value: new GX.Vector2(1, 1) }, uIrisT: { value: irisTex }, uGaze: { value: new GX.Vector2() }, uPup: { value: 1 } };
  const eyeMat = toon({ name: 'head_eye', kind: 'cloth', tint: false, rim: 0, lineW: 0, shade: '#d6cfe0', recv: 0,
    hook: { uniforms: eyeU, fpars: /* glsl */`
uniform sampler2D uIrisT; uniform vec2 uGaze, uIrisS; uniform float uPup, uIrisK, uHiY; uniform vec3 uFx, uIrisR[4];
float oval(vec2 p, vec2 c, vec2 r, float a){ vec2 d = p-c; float s=sin(a), k=cos(a); d = vec2(k*d.x+s*d.y, -s*d.x+k*d.y)/r; float l = length(d); float w = max(fwidth(l), .02); return 1.-smoothstep(1.-w, 1.+w, l); }`,
    shade: /* glsl */`
{
  vec3 hu = cross(uHeadF, uHeadR); vec3 v = vec3(dot(V,uHeadR), dot(V,hu), max(dot(V,uHeadF),.35));
  float sd = vO.x < 0. ? -1. : 1.;
  vec2 er = vec2(abs(vO.x)-.0402, vO.y-1.5250)*1000.; er.x *= 1.; // 靜止座標：眼瞼陰影跟著眼型走；e：形變後座標，虹膜保持正圓
  vec2 e = (vUv-.5)*60., g = uGaze*vec2(5.2,3.4); vec2 px = clamp(v.xy/v.z*1.5, -1.3, 1.3); // 虹膜在角膜後方：視差朝觀者移動
  vec2 q = (e - g - px)/(vec2(12.9,14.0)*uPup*uIrisS);
  float lidY = 11.6 - .021*er.x*er.x; float sh0 = smoothstep(-6.8,-3.6, er.y-lidY);
  vec3 w = mix(vec3(1.,.995,.99), vec3(.80,.80,.89), sh0); w = mix(w, vec3(.98,.86,.82), smoothstep(15.5,21.,abs(er.x-1.4))*.55);
  vec4 t = texture2D(uIrisT, q*.5+.5); if (max(abs(q.x),abs(q.y))>1.) t.a = 0.;
  vec3 ir = t.rgb; { // 換色：依原圖的感知明度取「瞳孔→深→本色→透光」四段色階，纖維與漸層細節全數保留
    float l = sqrt(dot(ir, vec3(.30,.55,.15))); vec3 nc = mix(uIrisR[0], uIrisR[1], smoothstep(.12,.38,l)); nc = mix(nc, uIrisR[2], smoothstep(.36,.64,l)); nc = mix(nc, uIrisR[3], smoothstep(.62,.92,l)); ir = mix(ir, nc, uIrisK); }
  ir *= mix(vec3(1.), mix(vec3(.80,.68,.64), vec3(.72,.70,.76), uIrisK), smoothstep(-5.6,-1.6, er.y-lidY)); // 上瞼投影（跟著眼瞼走）
  base = mix(w, ir, t.a);
  vec2 hq = (e - g*.8 - px*.25)/mix(vec2(1.), uIrisS, .7); // 高光浮在角膜上；遠看時略放大，5 公尺外仍有神
  float far = clamp(length(fwidth(e))*.7 - .25, 0., 1.);
  float h1 = oval(hq, vec2(-4.7,uHiY), vec2(3.05,2.45)*(1.+uFx.x)+far, .18), h2 = oval(hq, vec2(5.0,-5.4), vec2(1.35,1.75)*(1.+uFx.x*.8)+far*.4, -.5), h3 = oval(hq, vec2(-1.0,uHiY-2.7), vec2(.72,.62)*(1.+uFx.x), 0.);
  h3 = max(h3, uFx.y*max(oval(hq, vec2(-5.6,-6.0), vec2(1.0,.8), .4), oval(hq, vec2(-3.4,-8.2), vec2(.55,.5), 0.))); // 水光：左下的碎亮點
  float fl = smoothstep(-.35,.25, dot(L,uHeadF)+.15);
  lit = mix(.25, 1., fl); x = 1.;
  base = mix(base, vec3(1.), max(h1, max(h2*.85, h3*.8))); extra += vec3(.10,.09,.08)*max(h1,h2*.7);
  extra += ir*t.a*(smoothstep(.0,-.9,q.y)*(.16+.10*uFx.y+.10*uIrisK)); // 虹膜下緣透光
${lookEye('smoothstep(-12.,-1.5,er.y-lidY)', 'extra = extra*.7 + (uLkKey+uLkSky*.3)*.35*h1;')}
}` } });
  const eyeGeos = [];
  for (const s of [1, -1]) {
    const nx = 14, ny = 10, P = [], U2 = [], I = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const lx = lerp(-23.5, 25, i / nx), ly = lerp(-16, 15.5, j / ny), x = EYE.x + lx * MM, y = EYE.y + ly * MM; P.push(s * x, y, faceZ(x, y) - 0.0017 + 0.0004 * smooth(8, 20, lx)); U2.push(0.5 + s * lx / 60, 0.5 + ly / 60); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; s > 0 ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); }
    const q = new GX.BufferGeometry(); q.setAttribute('position', new GX.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new GX.Float32BufferAttribute(U2, 2)); q.setIndex(I); q.computeVertexNormals(); eyeGeos.push(q);
  }
  for (const q of eyeGeos) { const e = rig.add(q, eyeMat, { skin: 'head', name: 'head_eye', solo: true, outline: false, cast: false }); void e; }

  /* ═════════ 線條件：睫毛、雙眼皮、下睫毛、眉、口線（立體薄片，共用一個材質） ═════════ */
  const LV = [], LI = []; // {pos(p), col}
  const lashDark = rgb('#381d24'), lashRed = rgb('#84402f'), creaseC = rgb('#b9796c'), lowC = rgb('#8f5148'), browC = rgb(PAL.brow), browL = rgb('#a39ca4'), mouthC = rgb('#a2544d'), mouthM = rgb('#cf8a80');
  /** 睫毛專用 z：外眼角之後不貼到側臉，順勢往外翹 */
  const lashZ = (x, y) => { const k = 0.0585; return x <= k ? faceZ(x, y) : faceZ(k, y) - (x - k) * 1.05 - (x - k) ** 2 * 14; };
  /** 眼睛局部點 → 3D。att:{lid:'U'|'L'|'skin' 附著哪一側眼瞼, c:[cx,dy] 閉眼時的位置(dy 相對於闔眼線), lift: 離面 mm} */
  function eyePt(lx, ly, att, p, sg) {
    const xc = clamp(lx, XI, XO), b = Math.max(sg > 0 ? p.bL : p.bR, p.joy), q = b ? { ...p, bL: 0, bR: 0, joy: 0 } : p, [u, l] = lids(xc, q, sg); let x = lx, y;
    if (att.lid === 'skin') { const w = b ? lids(xc, p, sg)[0] : u; y = ly + (w - UP(xc)) * 0.16; } else {
      y = att.lid === 'U' ? ly + u - UP(xc) : ly + l - LO(xc);
      if (b) { const [cx, dy] = att.c; x = lerp(lx, cx, b); y = lerp(y, lids(clamp(cx, XI, XO), p, sg)[0] + dy + Math.max(XI - cx, cx - XO, 0) * (p.joy ? -0.42 : 0.40), b); }
    }
    x = EYE.x + x * MM; const yy = EYE.y + y * MM;
    return [sg * x, yy, (att.lid === 'skin' ? faceZ(x, yy) : lashZ(x, yy)) + att.lift * MM];
  }
  const addL = (o) => LV.push(o) - 1;
  /** 由兩條邊線組成的帶狀面：A(t)、B(t) → 局部點；across 段數；lift(t,k)；att 固定附著 */
  function band(sg, A, B, n, m, attOf, colOf) {
    const id = []; for (let i = 0; i <= n; i++) { id.push([]); const t = i / n, a = A(t), b = B(t); for (let k = 0; k <= m; k++) { const s = k / m, lx = lerp(a[0], b[0], s), ly = lerp(a[1], b[1], s), at = attOf(t, s, lx, ly); id[i].push(addL({ pos: (p) => eyePt(lx, ly, at, p, sg), col: colOf(t, s) })); } }
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = id[i][k], b = id[i + 1][k], c = id[i][k + 1], d = id[i + 1][k + 1]; sg > 0 ? LI.push(a, b, c, b, d, c) : LI.push(a, c, b, b, c, d); }
  }
  /** 尖刺（睫毛尖）：根部兩點 a,b → 尖端 tip，bend 彎曲。回傳 (t, s) → 點 */
  const thorn = ([a, b, tip, bend]) => (t, s) => { const u = 1 - t, k = Math.pow(u, 1.15); return [0, 1].map((i) => { const m = (a[i] + b[i]) / 2, c = (m + tip[i]) / 2 + bend[i]; return u * u * m + 2 * u * t * c + t * t * tip[i] + (lerp(a[i], b[i], s) - m) * k; }); };
  /** open / shut：睜眼與閉眼時的尖刺形狀（shut 的 y 相對於闔眼線） */
  const spike = (sg, lid, open, shut, tipLift, c0, c1, n = 6) => { const E = thorn(open), C = thorn(shut); band(sg, (t) => E(t, 0), (t) => E(t, 1), n, 2, (t, s) => ({ lid, c: C(t, s), lift: lerp(lid === 'U' ? 1.2 : 0.35, tipLift, t) + (s === 0.5 ? 0.35 * (1 - t) : 0) }), (t) => mixc(c0, c1, t)); };
  // 上睫毛主帶：下緣貼上瞼，外側往下收成眼尾
  const lashA = (t) => { const k = 0.07; if (t < k) return [lerp(-20.0, XI + 0.15, t / k), lerp(-4.6, CI, t / k)]; const q = (t - k) / (1 - k), x = lerp(XI + 0.15, XO, lerp(q, 0.5 - 0.5 * Math.cos(Math.PI * q), 0.6)); const m = (UP(Math.min(XO, x + 0.1)) - UP(x - 0.1)) / (Math.min(XO, x + 0.1) - x + 0.1), l = Math.hypot(m, 1), o = lerp(0.24, 0.42, smooth(14, 20, x)); return [x + Math.min(0, m) / l * o, UP(x) - o / l]; };
  const lashB = path2([[-20.0, -4.6], [-18.9, 1.5], [-15.2, 6.9], [-10.4, 10.4], [-4, 12.9], [3, 14.0], [10, 14.0], [16, 12.7], [20.8, 10.4], [23.6, 6.4]]);
  for (const sg of [1, -1]) {
    const shutW = (t) => 2.5 * Math.pow(Math.sin(Math.PI * clamp(t, 0.004, 0.996)), 0.7); // 閉眼時的線寬
    band(sg, lashA, lashB, 44, 4, (t, s) => ({ lid: 'U', c: [lerp(-20.4, 23, t), lerp(-0.45, -0.45 + shutW(t), s)], lift: [0.15, 1.15, 1.55, 1.1, 0.1][Math.round(s * 4)] * (0.35 + 0.65 * smooth(0, 0.25, t)) + (1 - s) * 0.5 * smooth(0.72, 0.9, t) }), (t, s) => mixc(lashDark, lashRed, clamp((1 - smooth(0.02, 0.30, t)) * 0.95 + 0.65 * smooth(0.86, 1, t) * (1 - s * 0.5) + 0.22 * gauss(s - 0.5, 0.2) * smooth(0.3, 0.6, t))));
    // 眼尾下收（閉眼時收進睫毛帶）
    band(sg, path2([[20.65, 3.7], [19.35, -1.1], [16.6, -5.55]]), path2([[23.6, 6.4], [21.9, 0.2], [16.6, -5.55]]), 8, 2, (t, s) => ({ lid: 'L', c: [lerp(20.5, 16, t), 0.2 + 0.7 * s * (1 - t)], lift: 0.35 + 0.7 * (1 - t) * (s === 0.5 ? 1 : 0.65) }), (t) => mixc(lashDark, lashRed, 0.45 + 0.5 * t));
    // 眼尾翹起的長睫 + 上緣短睫 + 內側細睫（閉眼時尖端垂向外下方）
    spike(sg, 'U', [[17.0, 12.4], [23.3, 5.6], [29.6, 11.6], [1.4, -1.7]], [[17.5, 1.2], [19.5, -0.4], [28.4, 0.6], [0, -1.1]], 1.2, lashDark, lashDark, 9);
    spike(sg, 'U', [[9.4, 14.2], [12.4, 13.4], [14.6, 17.0], [0.9, -0.7]], [[13.0, 0.4], [15.4, 0.4], [18.6, -5.0], [0.2, -1.0]], 1.8, lashDark, lashDark);
    spike(sg, 'U', [[15.8, 12.8], [19.2, 11.0], [22.8, 15.2], [1.1, -0.9]], [[17.0, 0.4], [19.0, 0.4], [23.8, -3.8], [0.2, -0.9]], 1.8, lashDark, lashDark);
    spike(sg, 'U', [[-12.6, 9.3], [-15.6, 6.7], [-20.8, 4.0], [-0.6, 1.0]], [[-12, 0.9], [-13, 0.2], [-16, 0.4], [0, 0]], 0.9, mixc(lashDark, lashRed, 0.6), lashRed, 5);
    // 下睫毛線與短睫
    const lw = (t) => 0.62 * Math.pow(Math.sin(Math.PI * clamp(t * 0.86 + 0.1)), 0.7) * lerp(0.55, 1.1, t), lxs = (t) => lerp(-9, 19.6, t);
    band(sg, (t) => [lxs(t), LO(lxs(t)) + 0.12], (t) => [lxs(t), LO(lxs(t)) + 0.12 - lw(t)], 24, 1, (t, s) => ({ lid: 'L', c: [lxs(t), 0.1 - 0.2 * s], lift: 0.28 }), (t) => mixc(rgb('#c98e80'), lowC, smooth(0.1, 0.6, t)));
    for (const [x, tx, ty, w] of [[9.6, 11.0, -12.3, 0.55], [12.8, 14.8, -10.3, 0.6], [15.6, 18.1, -7.6, 0.55]]) spike(sg, 'L', [[x - w, LO(x - w) - 0.1], [x + w, LO(x + w) - 0.1], [tx, ty], [-0.3, -0.5]], [[x - w, 0.6], [x + w, 0.6], [x, 0.5], [0, 0]], 0.25, lowC, lashRed, 4);
    // 雙眼皮
    const cr = path2([[-18.2, 7.4], [-13.4, 12.0], [-6, 15.8], [3, 17.8], [11, 17.6], [17.5, 15.9]]);
    band(sg, (t) => { const q = cr(t); return [q[0], q[1] - 0.30 * Math.sin(Math.PI * clamp(t, 0.02, 0.98))]; }, (t) => { const q = cr(t); return [q[0], q[1] + 0.30 * Math.sin(Math.PI * clamp(t, 0.02, 0.98))]; }, 20, 1, () => ({ lid: 'skin', lift: 0.22 }), (t) => mixc(creaseC, rgb('#e0a797'), smooth(0.6, 1, t)));
    // 眉
    const br = path2([[-21.8, 25.6], [-12, 28.4], [0, 30.5], [11, 31.1], [21, 30.0], [30, 27.0]]), bw = (t) => 1.32 * Math.pow(Math.sin(Math.PI * clamp(Math.pow(t, 0.60))), 0.9);
    const id = []; for (let i = 0; i <= 26; i++) { const t = Math.pow(i / 26, 1.55), c = br(t), c2 = br(Math.min(1, t + 0.01)), c1 = br(Math.max(0, t - 0.01)), T = nrm([c2[0] - c1[0], c2[1] - c1[1], 0]); id.push([]); for (let k = 0; k <= 2; k++) { const o = (k - 1) * bw(t), lx = c[0] - T[1] * o, ly = c[1] + T[0] * o; id[i].push(addL({ col: mixc(browC, browL, 0.35 * (k === 1 ? 1 : 0)), pos: (p) => { const s = clamp((c[0] + 21.5) / 50), dy = p.browUp + p.browIn * Math.pow(1 - s, 1.5) + p.browOut * Math.pow(s, 1.4), x = EYE.x + (lx - p.browPull * (1 - s)) * MM, y = EYE.y + (ly + dy) * MM; return [sg * x, y, faceZ(x, y) + (0.30 + (k === 1 ? 0.25 : 0)) * MM]; } })); } }
    for (let i = 0; i < 26; i++) for (let k = 0; k < 2; k++) { const a = id[i][k], b = id[i + 1][k], c = id[i][k + 1], d = id[i + 1][k + 1]; sg > 0 ? LI.push(a, b, c, b, d, c) : LI.push(a, c, b, b, c, d); }
  }
  // 口線：上、下唇緣各一條，靜止時重合成一條兩端漸細的線
  for (const lo of [0, 1]) {
    const id = []; for (let m = -cM; m <= cM; m++) { const i = (m + NC) % NC, s = m / cM, v = V[vid[lo][moI][i]], wd = (lo ? 0.10 + 0.22 * (1 - s * s) : 0.24 + 0.34 * smooth(0.25, 0.75, Math.abs(s))) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), 6)), 0.8); id.push([0, 1].map((k) => addL({ lip: 1, col: lo ? mixc(mouthC, mouthM, 0.5) : mixc(mouthM, mouthC, 0.35 + 0.65 * smooth(0.1, 0.7, Math.abs(s))), pos: (p) => { const q = vpos(v, p); return [q[0], q[1] + (k ? wd : -0.06) * MM * (lo ? -1 : 1), q[2] + 0.34 * MM]; } }))); }
    for (let i = 0; i < id.length - 1; i++) { const [a, c] = id[i], [b, d] = id[i + 1]; lo ? LI.push(a, c, b, b, c, d) : LI.push(a, b, c, b, d, c); }
  }
  const lposOf = (p) => { const a = new Float32Array(LV.length * 3); LV.forEach((v, i) => a.set(v.pos(p), i * 3)); return a; }, L0 = lposOf(REST);
  const lg = new GX.BufferGeometry(); lg.setAttribute('position', new GX.BufferAttribute(L0, 3)); lg.setAttribute('color', new GX.BufferAttribute(new Float32Array(LV.flatMap((v) => v.col)), 3)); lg.setAttribute('uv', new GX.BufferAttribute(new Float32Array(LV.flatMap((v) => [v.lip || 0, 0])), 2)); lg.setIndex(LI); lg.computeVertexNormals(); // uv.x=1：口線，跟著唇色加深
  const lineMat = toon({ name: 'head_line', kind: 'cloth', rim: 0, lineW: 0, shade: '#dcc6cc', shade2: '#dcc6cc', band: '#ffffff', recv: 0, side: GX.DoubleSide, tint: 'line', hook: { uniforms: { uLip: makeU.uLip, uLipK: makeU.uLipK }, fpars: 'uniform vec3 uLip; uniform float uLipK;', shade: 'if (vUv.x > .5) base = mix(base, uLip*vec3(.42,.34,.36), step(.7,uLipK)*.85); lit = mix(.4,1.,smoothstep(-.35,.25,dot(L,uHeadF)+.15)); x = 1.;' + lookEye('.35') } });
  rig.add(lg, lineMat, { skin: 'head', name: 'head_line', outline: false, cast: false, morphs: await morphsOf(lposOf, L0) });

  /* ═════════ API ═════════ */
  const names = ['blink', ...Object.keys(EXPR)], state = Object.fromEntries(names.map((n) => [n, 0]));
  let shared = null;
  const setExpression = (name, w = 1) => {
    if (!(name in state)) return; state[name] = clamp(w);
    if (!shared) { const a = rig.meshes.head_face, b = rig.meshes.head_line; if (!a || !b) return; shared = a.morphTargetInfluences; b.morphTargetInfluences = shared; if (a.userData.outline) a.userData.outline.morphTargetInfluences = shared; }
    const D = rig.meshes.head_face.morphTargetDictionary, open = 1 - state.joy; // 笑眼時抵銷眨眼，避免眼瞼位移疊加過頭
    const lidK = (1 - Math.max(state.blink, state.blinkL, state.blinkR)) * open;
    for (const k of Object.keys(EXPR)) { shared[D[k]] = state[k]; if (D[k + '_eye'] !== undefined) shared[D[k + '_eye']] = state[k] * lidK; }
    for (const k of ['blinkL', 'blinkR']) shared[D[k]] = Math.max(state[k], state.blink) * open;
    makeU.uShut.value.set(Math.max(shared[D.blinkL], state.joy), Math.max(shared[D.blinkR], state.joy));
    // 驚訝時虹膜略縮
    eyeU.uPup.value = 1 - 0.13 * state.surprised;
  };
  const setGaze = (x, y) => eyeU.uGaze.value.set(clamp(x, -1, 1), clamp(y, -1, 1)); // x>0 看向角色左側(+X)
  const band0 = faceMat.uniforms.uBand.value.clone();
  onTint((slot, c, def) => {
    if (slot === 'lip') { if (def) makeU.uLip.value.set(LIP0); else makeU.uLip.value.copy(c); makeU.uLipK.value = def ? LIPK : 0.94; }
    if (slot === 'shadow') { makeU.uShadow.value.copy(c); makeU.uShadowK.value = def ? 0 : 1; }
    if (slot === 'iris') { irisRamp(c, eyeU.uIrisR.value); eyeU.uIrisK.value = def ? 0 : 1; }
    if (slot === 'skin') faceMat.uniforms.uBand.value.copy(band0).lerp(_k.setRGB(0.93, 1, 0.97), smooth(0.02, 0.10, c.g - c.r)); // 冷膚的明暗交界帶不用暖橘
    if (slot === 'hair') faceMat.uniforms.uScalp.value.set(PAL.hairShade).multiply(_k.copy(c).multiply(_k2.set(PAL.hair).set(1 / _k2.r, 1 / _k2.g, 1 / _k2.b)));
  });
  /** 形變後：虹膜 UV 依新的眼睛中心重新投影（正圓、隨眼裂中心移動一半），高光避開上瞼；眼型附帶的效果參數也在此讀取 */
  const eyeUV = (g, W) => {
    const P = g.attributes.position, U = g.attributes.uv, c = [0, 0, 0], u = [0, 0, 0], l = [0, 0, 0], k = W.headScale * MM, A = g.attributes.aRest; W.head(EYE.x, EYE.y, 0.0716, c);
    const at = (x, y, o) => W.head(EYE.x + x * MM, EYE.y + y * MM, 0.0716, o); at(0, UP(0), u); at(0, LO(0), l); const dy = ((u[1] + l[1]) / 2 - c[1]) / k - (UP(0) + LO(0)) / 2, cy = c[1] + dy * 0.55 * k; at(XI, CI, u); at(XO, CO, l); const cx = c[0] + ((u[0] + l[0]) / 2 - c[0] - (XI + XO) / 2 * k) * 0.45;
    for (let i = 0; i < P.count; i++) { const s = A.getX(i) < 0 ? -1 : 1; U.setXY(i, 0.5 + (P.getX(i) - cx * s) / k / 60, 0.5 + (P.getY(i) - cy) / k / 60); } U.needsUpdate = true;
    at(-5, UP(-5), u); at(5, UP(5), l); const f = makeFaceWarp.fx || [0, 0, 0], top = (Math.min(u[1], l[1]) - cy) / k; eyeU.uFx.value.set(...f); makeU.uRosy.value = f[2]; hiTop = top; placeHi();
  };
  let hiTop = 9; const placeHi = () => { const s = lerp(1, eyeU.uIrisS.value.y, 0.7), r = 2.45 * (1 + eyeU.uFx.value.x); eyeU.uHiY.value = Math.min(4.1, hiTop / s - r - 1.0); }; // 高光上緣留在上瞼之下
  /** 網格成形後呼叫一次：標記臉部網格（拉五官時只更新這些） */
  const ready = () => { for (const n of ['head_face', 'head_line', 'head_eye']) rig.meshes[n].geometry.userData.face = true; rig.meshes.head_eye.geometry.userData.onWarp = eyeUV; };
  const setIris = (sx = 1, sy = sx) => { eyeU.uIrisS.value.set(sx, sy); placeHi(); };
  return { setExpression, setGaze, setIris, ready, names };
}

/** 由單一瞳色推出 [瞳孔, 深, 本色, 透光] 四階：暗部偏冷偏豔，亮部朝鄰近的亮色相（黃／青／粉）偏移 → 任何顏色都有層次 */
function irisRamp(c, out = [0, 1, 2, 3].map(() => new GX.Color())) {
  const h = {}; c.getHSL(h, GX.SRGBColorSpace); const chroma = h.s * (1 - Math.abs(2 * h.l - 1)), hot = smooth(0.03, 0.14, chroma), S = GX.SRGBColorSpace, l = Math.max(h.l, 0.15);
  let best = 1 / 6, bd = 9; for (const t of [1 / 6, 1 / 2, 5 / 6]) { let d = t - h.h; d -= Math.round(d); if (Math.abs(d) < Math.abs(bd)) { bd = d; best = t; } } void best; const up = clamp(bd, -0.045, h.h > 0.02 && h.h < 0.16 ? 0.018 : 0.045) * hot, dn = -clamp(bd, -0.035, 0.035) * hot, W = (x) => ((x % 1) + 1) % 1;
  const cool = (s) => (hot < 0.5 && h.s < 0.08 ? [0.63, s * 0.12] : [h.h, s]);
  let [hh, ss] = cool(h.s); out[0].setHSL(W(hh + dn), clamp(ss * 0.75), 0.05 + l * 0.12, S); out[1].setHSL(W(hh + dn), clamp(ss * 1.05), l * 0.50, S); out[2].setHSL(W(hh), clamp(ss * 1.08), l, S);
  out[3].setHSL(W(hh + up), clamp(ss * lerp(0.9, 1.25, hot)), clamp(l + (0.90 - l) * lerp(0.36, 0.62, smooth(0.12, 0.45, l))), S); return out;
}
/** 琥珀金虹膜（1024²，圓形外輪廓＝半徑 0.96，外圍透明）：上半深褐、下半一彎發光琥珀月牙 */
function drawIris(x, W) {
  const c = W / 2, R = W * 0.482, disc = (r) => { x.beginPath(); x.arc(c, c, r, 0, 7); }, TAU = Math.PI * 2;
  const lin = (stops, y0 = c - R, y1 = c + R) => { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(([t, k]) => g.addColorStop(t, k)); return g; };
  const rad = (cx, cy, r, stops) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); stops.forEach(([t, k]) => g.addColorStop(t, k)); return g; };
  x.clearRect(0, 0, W, W); x.save(); disc(R); x.clip();
  x.fillStyle = lin([[0, '#4f230f'], [0.17, '#6b3012'], [0.33, '#a45417'], [0.48, '#d98722'], [0.62, '#f3ad35'], [0.80, '#ffcf5a'], [1, '#ffe68e']]); x.fillRect(0, 0, W, W);
  // 放射纖維：上半暗、下半亮
  for (let i = 0; i < 72; i++) { const a = i / 72 * TAU + Math.sin(i * 12.9) * 0.03, s = Math.sin(a), k = Math.cos(a), r0 = R * (0.40 + 0.06 * Math.sin(i * 7.7)), r1 = R * (0.78 + 0.10 * Math.sin(i * 4.1)), w = 0.010 + 0.006 * Math.sin(i * 3.3); x.fillStyle = s > 0 ? `rgba(255,244,180,${0.12 + 0.22 * s})` : `rgba(70,28,10,${0.10 - 0.20 * s})`; x.beginPath(); x.moveTo(c + Math.cos(a - w) * r0, c + Math.sin(a - w) * r0); x.lineTo(c + k * r1, c + s * r1); x.lineTo(c + Math.cos(a + w) * r0, c + Math.sin(a + w) * r0); x.fill(); }
  // 發光月牙：外圓減去上移的內圓，邊緣俐落
  x.save(); x.beginPath(); x.arc(c, c, R * 0.87, 0, TAU); x.moveTo(c + R * 0.80, c - R * 0.22); x.arc(c, c - R * 0.22, R * 0.80, 0, TAU, true); x.clip('evenodd'); x.fillStyle = lin([[0, 'rgba(255,226,120,0)'], [0.55, 'rgba(255,226,120,0)'], [0.72, 'rgba(255,232,132,.75)'], [1, 'rgba(255,250,205,1)']]); x.fillRect(0, c - R * 0.2, W, W); x.restore();
  x.fillStyle = rad(c, c + R * 0.62, R * 0.55, [[0, 'rgba(255,246,186,.80)'], [0.5, 'rgba(255,228,130,.38)'], [1, 'rgba(255,214,100,0)']]); x.fillRect(0, 0, W, W);
  // 瞳孔：直橢圓，外圍一圈暖光
  x.save(); x.translate(c, c - R * 0.02); x.scale(0.74, 1);
  x.fillStyle = rad(0, 0, R * 0.60, [[0.55, 'rgba(110,50,14,.60)'], [1, 'rgba(150,80,24,0)']]); disc0(x, R * 0.60);
  x.fillStyle = lin([[0, '#30130a'], [0.55, '#4e220d'], [1, '#97511a']], -R * 0.37, R * 0.37); disc0(x, R * 0.37);
  x.strokeStyle = 'rgba(255,196,84,.75)'; x.lineWidth = R * 0.035; x.lineCap = 'round'; x.beginPath(); x.arc(0, 0, R * 0.45, 0.16 * Math.PI, 0.84 * Math.PI); x.stroke(); x.restore();
  // 上瞼投影
  x.save(); x.globalAlpha = 0.45; x.filter = `blur(${W * 0.018}px)`; x.fillStyle = '#421a0c'; x.beginPath(); x.moveTo(c - R * 1.1, c - R * 1.1); x.lineTo(c + R * 1.1, c - R * 1.1); x.lineTo(c + R * 1.1, c + R * 0.02); x.quadraticCurveTo(c, c - R * 0.66, c - R * 1.1, c + R * 0.02); x.fill(); x.restore();
  // 外圈：上深下淺
  const ringC = (a) => lin([[0, `rgba(58,24,12,${a})`], [0.6, `rgba(98,46,16,${a})`], [1, `rgba(150,84,24,${a})`]]);
  x.strokeStyle = ringC(0.45); x.lineWidth = R * 0.24; disc(R); x.stroke(); x.strokeStyle = ringC(1); x.lineWidth = R * 0.115; disc(R); x.stroke();
  x.restore();
}
const disc0 = (x, r) => { x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); };
