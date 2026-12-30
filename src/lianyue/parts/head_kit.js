// 參數化的頭（漣月以外的體格）：做法承襲 parts/head.js——水平橫斷面＋正面高度場雕塑，眼、口為網格上的裂縫，表情由同一組參數重算頂點 → morph。
// 差別：臉型、五官、髮際、明暗全部由規格（forms/face_men.js）給；著色器文字各體格共用，只差 uniform；沒有模組層級的狀態。
// 介面與 parts/head.js 相同：{ setExpression, setGaze, setIris, ready, names }。網格名 head_face、head_eye、head_line。
import { lookFace, lookEye } from '../core/skinlook.js';
import { FRINGE_GLSL } from '../core/fringe.js';

import { DETAIL } from '../core/detail.js';
import * as GX from '../gl/index.js';
import { onTint } from '../custom/tint.js';
import { MM, clamp, lerp, smooth, gauss, spline, mono, path2 } from '../core/face.js';
const _k = new GX.Color(), _k2 = new GX.Color();

/** 最小平方多項式擬合（給著色器的眼瞼曲線）：回傳 t=x/20 的 n+1 個係數 */
function polyfit(f, a, b, n) {
  const N = n + 1, A = Array.from({ length: N }, () => new Float64Array(N + 1)); for (let i = 0; i <= 80; i++) { const x = lerp(a, b, i / 80), t = x / 20, y = f(x), p = Array.from({ length: N }, (_, k) => t ** k); for (let r = 0; r < N; r++) { for (let c = 0; c < N; c++) A[r][c] += p[r] * p[c]; A[r][N] += p[r] * y; } }
  for (let c = 0; c < N; c++) { let m = c; for (let r = c + 1; r < N; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r; [A[c], A[m]] = [A[m], A[c]]; for (let r = 0; r < N; r++) if (r !== c) { const k = A[r][c] / A[c][c]; for (let j = c; j <= N; j++) A[r][j] -= k * A[c][j]; } } return A.map((r, i) => r[N] / r[i]);
}

export async function buildHead(ctx, faceDef = ctx.form.face) {
  const { rest, form } = ctx; // rest：讓出畫面，做滿幾毫秒就等下一幀（見 character.js）
  const { spec: SP, F } = faceDef, { SECTQ, sect, faceZ, surf, secZ, bumps, EYE } = F, MOUTH = { y: F.MY }, DY = form.headDy, JD = (F.MY - F.chinY) / MM - 2, TIP = SP.nose.profile.reduce((a, r) => (r[1] > a[1] ? r : a))[0];
  const { rig, anat, PAL, toon, canvasTex, G } = ctx, TAP = DETAIL.on ? DETAIL.tap : 9; void G; void mono;
  const rgb = (h) => { const c = new GX.Color(h); return [c.r, c.g, c.b]; };
  const mixc = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  /** 頭部座標 → 靜止世界座標（頸部一開始就是世界座標，寫入前已先扣掉） */
  const lift = (A) => { for (let i = 0; i < A.count; i++) A.setY(i, A.getY(i) + DY); A.needsUpdate = true; };

  /* ───────── 眼瞼輪廓（mm，+X 側眼，原點虹膜中心） ───────── */
  const { XI, XO, CI, CO } = SP.eye, { UP, LO } = F; // 內、外眼角與上下瞼
  const cornerLine = (x) => lerp(CI, CO, clamp((x - XI) / (XO - XI)));
  const arch = (x) => { const s = clamp((x - XI) / (XO - XI)) * 2 - 1; return Math.pow(Math.max(0, 1 - s * s), 0.85); };
  const CLOSE = (x) => cornerLine(x) - SP.eye.close * Math.pow(arch(x), 1.45); // 闔眼線：貼近下眼瞼的淺弧
  const JOY = (x) => cornerLine(x) - 2.0 + SP.eye.close * 0.86 * Math.pow(arch(x), 1.2) - 1.2 * smooth(0.6, 1, Math.abs((x - (XI + XO) / 2) / ((XO - XI) / 2 + 0.4))); // 笑眼 ^^
  /** 給定表情參數 → 上/下瞼高度 */
  function lids(x, p, side) {
    const s = clamp((x - XI) / (XO - XI)), a = arch(x), b = Math.min(1, side > 0 ? p.bL : p.bR);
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
  const eK = (UP(0) - LO(0)) / 21.5, REST = { bL: 0, bR: 0, joy: 0, lidU: 0, lidIn: 0, lidOut: 0, lidL: 0, smile: 0, oU: 0, oL: 0, jaw: 0, narrow: 0, round: 0, browIn: 0, browOut: 0, browUp: 0, browPull: 0, cheek: 0 }; if (SP.mouth.grin) REST.oL = SP.mouth.grin; if (SP.odd) REST.bL = SP.odd; /* 兩眼一大一小 */ // 缺牙笑：平時就露一點牙
    const EXPR = { // 每一種表情都要眉、眼、口一起動，遠看也分得出來
      blinkL: { bL: 1 }, blinkR: { bR: 1 },
      smile: { smile: 1.75, lidL: 3.2 * eK, lidU: -0.7 * eK, lidOut: 0.8 * eK, cheek: 1.5, browUp: 1.9, browIn: 2.2, browOut: -0.4, oU: 0.5, oL: 1.7 },
      joy: { joy: 1, smile: 1.9, oU: 1.3, oL: 7.4, jaw: 3.2, cheek: 1.8, browUp: 3.4, browIn: 2.6, browOut: -0.6 },
      angry: { lidIn: 3.6 * eK, lidU: -0.6 * eK, lidL: 1.8 * eK, browIn: -5.2, browOut: 3.4, browPull: 3.4, smile: -1.9, narrow: 0.08 },
      sad: { lidOut: 3.0 * eK, lidU: -2.6 * eK, lidL: 0.8 * eK, browIn: 7.6, browOut: -4.6, browPull: 1.8, smile: -2.1, narrow: 0.08 },
      surprised: { lidU: 2.8, lidL: -1.3, browUp: 6.0, browIn: 2.8, oU: 1.7, oL: 7.4, jaw: 4.2, narrow: 0.44, round: 0.8 },
      A: { oU: 1.4, oL: 7.8, jaw: 4.6, narrow: 0.04 }, O: { oU: 2.2, oL: 5.0, jaw: 3.2, narrow: 0.60, round: 1 },
    };
  let WM = SP.mouth.w; // 嘴半寬 mm（建網格時對齊到欄）
  const mouthOpen = (ax) => Math.pow(Math.max(0, 1 - (ax / WM) ** 2), 0.62);
  /** 口周與下顎的位移（輸入/輸出皆為公尺的 x,y；kind 'u' 上唇側 'l' 下唇側） */
  function mouthWarp(x, y, kind, p) {
    const ax = Math.abs(x) / MM, d = (y - MOUTH.y) / MM, rest = (SP.mouth.curve * smooth(3, WM, ax) - 0.25) * gauss(d, 3.5) * (1 - smooth(WM, WM + 7, ax));
    let dy = rest, dx = 0; const cy = gauss(d, 7.5), c1 = gauss(ax - WM, 7.5) * cy, c2 = gauss(ax + WM, 7.5) * cy, cr = c1 + c2, cd = c1 - c2; // 左右對稱相加／相減，中線才不會折角
    dy += p.smile * (2.7 * cr - 0.5 * gauss(ax, 7) * gauss(d, 5)); dx += Math.max(p.smile, 0) * 1.7 * cd;
    dy += p.cheek * 1.0 * gauss(ax - 34, 11) * gauss(d - 22, 9);
    const o = p.round ? Math.pow(mouthOpen(ax), 1 - 0.45 * p.round) : mouthOpen(ax); // round：嘴形趨近圓形
    if (kind === 'u') dy += p.oU * o * Math.pow(clamp(1 - d / 14), 1.4); else { dy -= p.oL * o * Math.pow(clamp(1 + d / 25), 1.6); dy -= p.jaw * smooth(0, -JD, d); }
    dx -= p.narrow * ax * Math.exp(-((ax / 21) ** 4)) * gauss(d, 9);
    return [x + Math.sign(x) * dx * MM, y + dy * MM];
  }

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
  const wM = sect(MOUTH.y)[1]; let cM = 0; for (let i = 0; i < cO; i++) if (Math.abs(cols[i].X * wM - SP.mouth.w * MM) < Math.abs(cols[cM].X * wM - SP.mouth.w * MM)) cM = i; WM = cols[cM].X * wM / MM;
  // 列高度（由上而下），ey / mo 為裂縫列
  const ys = []; const span = (a, b, n, k = 1) => { for (let i = 0; i < n; i++) ys.push(lerp(a, b, Math.pow(i / n, k))); };
  const qTop = SECTQ.q1, qa = (y) => SECTQ.ofY(y); const rowsQ = [];
  for (let i = 1; i < 8; i++) rowsQ.push(lerp(qTop, qa(1.572), i / 8));
  const nB = SP.nose.profile[0][0] + 0.0018, mB = MOUTH.y - 0.0155; span(1.572, EYE.y, 14, 0.86); const eyI = rowsQ.length + ys.length; span(EYE.y, 1.503, 10, 1.12); span(1.503, nB, 13); span(nB, MOUTH.y, 9); const moI = rowsQ.length + ys.length; span(MOUTH.y, mB, 9, 1.05);
  for (const y of ys) rowsQ.push(qa(y));
  { const a = qa(mB), n = 12; for (let i = 0; i < n; i++) rowsQ.push(lerp(a, SECTQ.q0, i / n)); }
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
  function jawBack(q, p) { return p.jaw ? [q[0], q[1] - p.jaw * MM * smooth(0, -JD, (q[1] - MOUTH.y) / MM) * smooth(-0.005, 0.045, q[2]), q[2]] : q; }

  // 三角形
  const idx = []; const quad = (a, b, c, d) => { idx.push(a, c, b, b, c, d); };
  for (let j = 0; j < NR - 1; j++) for (let i = 0; i < NC; i++) { const k = (i + 1) % NC; quad(vid[1][j][i], vid[1][j][k], vid[0][j + 1][i], vid[0][j + 1][k]); }
  for (let i = 0; i < NC; i++) { const k = (i + 1) % NC; idx.push(poleT, vid[0][0][i], vid[0][0][k], poleB, vid[1][NR - 1][k], vid[1][NR - 1][i]); }

  /* 附加頂點（眼瞼厚度、口腔）：以主網格頂點 + 位移描述 */
  const UY = Math.min(1.395, F.chinY - 0.0265), uvF = (x, y, z) => [0.5 + (x + Math.sign(x) * 0.0038 * Math.log(1 + Math.exp((0.062 - z) / 0.007))) / 0.3, (y - UY) / 0.225]; // 側面依深度展開，避免貼圖拉長
  const neckP = [], extra = []; // {pos(p), n, uv, col, face, ol}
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
    const prof = [[0, 0, 0], [0.01, 0.9, 0.0], [0.24, 1.6, 0.30], [0.30, 6, 0.36], [0.55, 11, 0.55], [0.92, 4, 0.9], [1, 0.5, 1]].map((q) => (SP.mouth.grin ? [q[0], q[1] * 0.4, q[2] < 0.6 ? q[2] * 0.5 : q[2]] : q)), P = list.map((i, m) => prof.map(([t, dz, tv]) => addX({
      pos: (p) => { const a = vpos(V[vid[0][moI][i]], p), b = vpos(V[vid[1][moI][i]], p), y = lerp(a[1], b[1], t); return [lerp(a[0], b[0], t) * (1 - dz * 0.012), y, lerp(a[2], b[2], t) - dz * MM * (0.2 + 0.8 * mouthOpen(Math.abs(ring[i].X * wM / MM)))]; },
      uv: [lerp(0.3, 0.7, m / (list.length - 1)), lerp(0.088, 0.006, tv)], col: white, n: [0, 0, 1], ol: 0, face: 2 })));
    for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < prof.length - 1; k++) { const a = P[i][k], b = P[i + 1][k], c = P[i][k + 1], d = P[i + 1][k + 1]; idx.push(a, c, b, b, c, d); }
  }

  /* 2. 耳朵：環狀輪廓 × 徑向起伏 */
  const earOut = (() => { const P = [[-3, 5], [-1, 13], [4, 19.5], [11.5, 22], [19, 18.5], [22, 10.5], [20.5, 1.5], [15.5, -7], [9.5, -14], [4, -17.5], [-0.5, -14.5], [-2, -8], [-3.6, -1.5]]; const n = P.length, a = [...P.slice(-3), ...P, ...P.slice(0, 4)], t = a.map((_, i) => i - 3), f = spline(t, a); return (u) => f((((u % 1) + 1) % 1) * n); })();
  for (const sg of [1, -1]) {
    const EK = SP.ear.k, O = SP.ear.o, B = [0.56, 0.02, -1.02], U = [0.05, 0.985, -0.165], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], N = cr(B, U).map((v) => v), cen = [7.5, 3.5], nu = 24;
    const RR = [0.0, 0.22, 0.40, 0.54, 0.66, 0.77, 0.87, 0.95, 1.0, 0.985, 0.90, 0.62], rows = [];
    const at = (u, k) => {
      const [ox, oy] = earOut(u), r = RR[k], back = k >= 9, low = smooth(-6, -13, oy), front = smooth(3, -2, ox); // 耳垂 / 耳屏側
      const ridge = (c, w) => gauss(r - c, w);
      let h = back ? [0.2, -2.4, -7][k - 9] : -3.6 * (1 - smooth(0.25, 0.52, r)) * (1 - low * 0.5) + 1.5 * ridge(0.58, 0.075) * (1 - low) * (1 - front) - 1.1 * ridge(0.76, 0.07) * (1 - low) * (1 - front * 0.7) + 1.9 * ridge(0.92, 0.075) * (1 - 0.6 * low) * (1 - 0.8 * front) + 0.9 * low * ridge(0.75, 0.2) + 1.4 * front * ridge(0.62, 0.12) * smooth(6, 0, Math.abs(oy + 1));
      const x = lerp(cen[0], ox, r), y = lerp(cen[1], oy, r); h -= front * r * 2.5;
      return [0, 1, 2].map((i) => O[i] + (B[i] * x + U[i] * y + N[i] * (h + 1.2)) * MM * EK).map((v, i) => (i ? v : v * sg));
    };
    for (let k = 0; k < RR.length; k++) { rows.push([]); for (let i = 0; i < nu; i++) { const q = at(i / nu, k), r = RR[k]; const pit = k < 9 ? Math.max(1 - smooth(0.12, 0.5, r), 0.75 * gauss(r - 0.77, 0.055) * smooth(-9, 0, earOut(i / nu)[1])) : 0; rows[k].push(addX({ pos: () => q, col: mixc(white, rgb('#f7c3b2'), pit), sh: 1 - pit * 0.35, ol: k < 7 ? 0 : 0.9, face: -1, auto: true })); } }
    for (let k = 0; k < RR.length - 1; k++) for (let i = 0; i < nu; i++) { const m = (i + 1) % nu, a = rows[k][i], b = rows[k][m], c = rows[k + 1][i], d = rows[k + 1][m]; sg < 0 ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  }
  /* 3. 頸到鎖骨：沿體格的身體表面取樣，加上喉結、胸鎖乳突肌與鎖骨的起伏；下段讓衣領蓋住 */
  neckMesh();

  /* 4. 組裝主網格 */
  const NV = base + extra.length, posOf = (p) => { const a = new Float32Array(NV * 3); V.forEach((v, i) => a.set(vpos(v, p), i * 3)); extra.forEach((e, i) => a.set(e.pos(p), (base + i) * 3)); return a; };
  // 表情中的眼瞼部分拆成獨立 morph（名稱_eye），閉眼時可單獨淡出，疊加才不會過衝
  const expr = {}; for (const [k, v] of Object.entries(EXPR)) { const a = { ...REST }, e = { ...REST }; let eye = false; for (const q in v) if (q.startsWith('lid')) { e[q] = v[q]; eye = true; } else a[q] = v[q]; expr[k] = a; if (eye) expr[k + '_eye'] = e; }
  const morphsOf = async (fn, P0) => { const o = {}; for (const [k, p] of Object.entries(expr)) { await rest(); const a = fn(p); for (let i = 0; i < a.length; i++) { a[i] -= i % 3 === 1 ? P0[i] - DY : P0[i]; /* P0 已經抬到靜止高度 */ if (Math.abs(a[i]) < 1e-6) a[i] = 0; } o[k] = a; } return o; };
  const P0 = posOf(REST), uv = new Float32Array(NV * 2), nor = new Float32Array(NV * 3), colr = new Float32Array(NV * 3).fill(1), face = new Float32Array(NV), ol = new Float32Array(NV).fill(1), sh = new Float32Array(NV).fill(1);
  const g = new GX.BufferGeometry(); g.setAttribute('position', new GX.BufferAttribute(P0, 3)); g.setIndex(idx); g.computeVertexNormals(); const gn = g.attributes.normal.array;
  const nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  V.forEach((v, i) => {
    const q = [P0[i * 3], P0[i * 3 + 1], P0[i * 3 + 2]]; uv.set(uvF(...q), i * 2); let n = [gn[i * 3], gn[i * 3 + 1], gn[i * 3 + 2]];
    if (!v.pole && !v.c.back && Math.abs(v.c.X) < 0.93) { const e = 4e-4; n = nrm([-(faceZ(q[0] + e, q[1]) - faceZ(q[0] - e, q[1])) / (2 * e), -(faceZ(q[0], q[1] + e) - faceZ(q[0], q[1] - e)) / (2 * e), 1]); }
    if (!(n[0] + n[1] + n[2] === n[0] + n[1] + n[2])) n = [0, -0.6, 0.8]; // 下巴尖的極點沒有有限差分
    nor.set(n, i * 3); if (!v.pole && v.c.back) sh[i] = 1 - 0.35 * smooth(1.486, 1.464, q[1]); face[i] = v.pole ? 0 : v.c.back ? 0 : 1 - smooth(0.93, 1.0, v.c.X);
    if (!v.pole && !v.c.back) { // 描邊：眼、口周圍歸零，鼻尖減弱
      const lx = (Math.abs(q[0]) - EYE.x) / MM, ly = (q[1] - EYE.y) / MM, e = Math.hypot(lx / 27, ly / 18), m = Math.hypot(q[0] / ((WM + 4) * MM), (q[1] - MOUTH.y) / 0.0017);
      ol[i] = Math.min(smooth(0.95, 1.35, e), smooth(0.8, 1.3, m)) * (1 - 0.35 * gauss(q[0] / MM, 9) * gauss((q[1] - TIP) / MM, 9)) * (1 - 0.85 * gauss(q[0] / MM, 13) * gauss((q[1] - MOUTH.y - 0.012) / MM, 9)); // 人中一帶減弱，避免正面出現雜線
    }
  });
  extra.forEach((e, k) => { const i = base + k; uv.set(e.uv || [0.03, 0.5], i * 2); nor.set(e.auto ? [gn[i * 3], gn[i * 3 + 1], gn[i * 3 + 2]] : nrm(e.n), i * 3); colr.set(e.col, i * 3); face[i] = e.face; ol[i] = e.ol; if (e.sh) sh[i] = e.sh; });
  g.setAttribute('normal', new GX.BufferAttribute(nor, 3)); g.setAttribute('uv', new GX.BufferAttribute(uv, 2)); g.setAttribute('color', new GX.BufferAttribute(colr, 3));

  /* 5. 臉部貼圖：腮紅、唇、眼影（髮際線與明暗由 shader 解析計算） */
  const faceTex = canvasTex(1024, 1024, (x, W, Hh) => {
    const X = (m) => (0.5 + m / 300) * W, Y = (y) => (1 - (y - UY) / 0.225) * Hh, K = W / 300; // mm → px
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, Hh);
    const blob = (cx, cy, rx, ry, c, a, rot = 0) => { x.save(); x.translate(X(cx), Y(cy)); x.rotate(rot); x.scale(rx * K, ry * Hh / 210); const gr = x.createRadialGradient(0, 0, 0, 0, 0, 1); const [r, g2, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); for (let i = 0; i <= 8; i++) { const t = i / 8; gr.addColorStop(t, `rgba(${r},${g2},${b},${a * Math.pow(1 - t * t, 1.6)})`); } x.fillStyle = gr; x.fillRect(-1, -1, 2, 2); x.restore(); };
    paintFace(x, { X, Y, K, W, Hh, blob });
    // 口腔（下方條帶）：牙 / 深紅 / 舌
    const t0 = Hh * (1 - 0.10); x.fillStyle = '#7c2b35'; x.fillRect(0, t0, W, Hh - t0); let gr = x.createLinearGradient(0, t0, 0, Hh); gr.addColorStop(0, '#5e1f2b'); gr.addColorStop(0.5, '#8a323b'); gr.addColorStop(1, '#a8434a'); x.fillStyle = SP.mouth.grin ? '#b5655f' : gr; x.fillRect(0, t0, W, Hh - t0);
    x.fillStyle = '#fffaf5'; x.beginPath(); x.moveTo(W * 0.36, t0); x.lineTo(W * 0.64, t0); x.quadraticCurveTo(W * 0.62, t0 + Hh * 0.030, W * 0.5, t0 + Hh * 0.032); x.quadraticCurveTo(W * 0.38, t0 + Hh * 0.030, W * 0.36, t0); x.fill(); if (SP.mouth.grin) { x.fillStyle = '#6b2430'; x.fillRect(W * 0.508, t0, W * 0.046, Hh * 0.036); x.strokeStyle = '#d9b9ae'; x.lineWidth = 1.2; for (const q of [0.415, 0.458, 0.592]) { x.beginPath(); x.moveTo(W * q, t0); x.lineTo(W * q, t0 + Hh * 0.027); x.stroke(); } }
    x.fillStyle = '#dd7f7c'; x.beginPath(); x.ellipse(W * 0.5, Hh * 0.998, W * 0.135, Hh * 0.036, 0, 0, 7); x.fill();
  });
  // 妝容：唇形、眼影、眼周紅暈皆在 shader 以靜止座標解析繪製（不受貼圖解析度限制，並跟著五官形變）
  const LIPK = SP.paint.lip, LIP0 = SP.paint.lipC || '#dc8f80'; // 原妝唇色（比色票再透亮一點，配合半透明疊色）
  const makeU = { uLip: { value: new GX.Color(LIP0) }, uLipK: { value: LIPK }, uShadow: { value: new GX.Color('#f3a28e') }, uShadowK: { value: 0 }, uShut: { value: new GX.Vector2() }, uRosy: { value: 0 }, uShy: { value: 0 } }, specU = specUniforms();
  const faceMat = toon({ name: 'head_face', kind: 'skin', color: PAL.skin, map: faceTex, spec: '#000000', rim: 0.12, shade: '#f1cbbf', shade2: '#e3b1a9',
    hook: {
      vpars: 'attribute float aFace; varying float vFace;', vmain: 'vFace = aFace;',
      uniforms: { uScalp: { value: new GX.Color(PAL.hairShade) }, ...makeU, ...specU },
      fpars: /* glsl */`
varying float vFace; uniform vec3 uScalp, uLip, uShadow, uLidA, uLidB, uLidC, uLidD; uniform float uHDy, uLipK, uShadowK, uRosy, uShy; uniform vec2 uShut; uniform vec4 uFeat, uLipS, uHairK, uPlane, uSide; uniform vec3 uBeard;
// uFeat：眼 x(mm)、口裂 y、鼻尖高光 y、眼尾 x(mm)；uLipS：嘴半寬、上唇高、下唇高、嘴角彎度(mm)；uHairK：髮際抬高、美人尖、額角後退；uPlane：骨相明暗、唇下影、鼻側影、鼻底影；uHairK.w：鬢角長(m)
// uSide：鼻翼外緣 x(mm)、鼻翼中心離鼻尖高光(mm)、側面線的濃度、顴下斜面；uBeard：鬍青、口到頦尖(mm)、唇峰
#define vH (vO - vec3(0., uHDy, 0.))
float gs(float d, float s){ return exp(-d*d/(2.*s*s)); }
// 每點的「受光門檻角」：光由正面(0)水平轉到側後方(1)時，何時落入陰影。p.x>0 = 向光側。
float faceT(vec3 p){
  vec2 q = vec2(p.x*1000., (p.y-1.5)*1000.); float ny0 = (uFeat.z-1.4995)*1000., my = (uFeat.y-1.469)*1000.;
  float az = atan(p.x*1.12, p.z + .016) / PI;
  float T = .555 + az * 1.02, k = uPlane.x;
  float ny = clamp((31.-q.y)/37., 0., 1.), y0 = q.y - ny0*ny;
  T -= (.18+.07*k) * gs(q.x+mix(11.5,5.6,ny), mix(3.4,3.9,ny)) * smoothstep(-11.,-4.5,y0-(q.x+6.)*.45) * (1.-smoothstep(20.,42.,q.y));   // 鼻側影：由眉頭直落到鼻翼
  T -= .11*k * gs(q.x+17., 7.5) * gs(q.y-32., 9.);          // 眼窩內側先入影
  T += .11 * gs(q.x+32. + (q.y+2.)*.25, 10.) * gs(q.y-3., 9.);   // 臉頰光三角
  T -= .05*k * gs(q.x+40. - (q.y+14.)*.45, 9.) * gs(q.y+15., 12.); // 顴下斜影
  T -= .06 * gs(q.x+30., 17.) * gs(q.y+31.-my, 14.);        // 嘴側較早入影
  T -= .05*k * smoothstep(-26.,-44.,q.y-my) * smoothstep(8.,30.,abs(q.x)); // 下顎線
  T += .05 * smoothstep(40., 85., q.y);
  return T;
}
float lidUpY(float x){ float t = clamp(x,-18.,19.)/20.; return uLidA.x+t*(uLidA.y+t*(uLidA.z+t*(uLidB.x+t*(uLidB.y+t*uLidB.z)))); }
float lidLoY(float x){ float t = clamp(x,-18.,19.5)/20.; return uLidC.x+t*(uLidC.y+t*(uLidC.z+t*(uLidD.x+t*(uLidD.y+t*uLidD.z)))); }
/** 唇形：x=遮罩 y=上唇(1)/下唇(0) z=離口裂的比例 0..1。男性的唇薄、上緣平、下唇中段較厚 */
vec3 lipShape(vec2 p){
  float a = min(abs(p.x)/uLipS.x, 1.), d = p.y - (-.25 + uLipS.w*smoothstep(3.,uLipS.x,abs(p.x)));
  float hu = uLipS.y*(1.-pow(a,2.1)) - .55*gs(p.x,1.9) + uBeard.z*(.55*gs(abs(p.x)-4.2,2.4) - .50*gs(p.x,1.6)), hl = uLipS.z*pow(1.-min(a*1.12,1.)*min(a*1.12,1.), .75);
  float h = d > 0. ? hu : hl, e = abs(d), w = max(fwidth(p.y), .001)*.8;
  float m = (1.-smoothstep(h-1.1-w, h+.3+w, e)) * smoothstep(0., .5, h);
  return vec3(m, step(0.,d), clamp(e/max(h,.4),0.,1.));
}
${FRINGE_GLSL}
/** 柔化的瀏海影：在垂直於光線的平面上取一圈（約 1 公分）平均，避免生硬的色塊 */
float softHairShadow(float s0){
  float s = 0.; vec3 X = normalize(cross(vec3(0.,1.,0.), uLightDir)), Y = cross(uLightDir, X);
  for (int i = 0; i < ${TAP}; i++) { float r = sqrt((float(i)+.5)/${TAP}.)*.0105, a = float(i)*2.39996; s += hostShadow(vW + (X*cos(a) + Y*sin(a))*r, vN); }
  return mix(1., smoothstep(.0,1.,s/${TAP}.), uShadowOn);
}
float hairline(vec3 p){ // >0 = 頭皮。額頭較高、額角較方，鬢角在耳前收成一道尖
  float ax = abs(p.x)*1000., a = smoothstep(.062,.030,p.z), b = smoothstep(.030,.006,p.z), c = smoothstep(-.026,-.052,p.z+(p.y-1.50)*.25);
  float h = 1.6100 + uHairK.x + uHairK.z*gs(ax-46.,15.)*(1.-a) - .026*a - .046*b - .115*c + .0050*gs(ax-13., 8.) - .0040*uHairK.y*exp(-ax*.30);
  h -= uHairK.w*gs((p.z-.0035)*1000., 6.5) - .0009*sin(p.z*2600.+p.y*700.)*smoothstep(.040,.015,p.z)*smoothstep(-.012,-.002,p.z);
  return p.y - h;
}`,
      shade: /* glsl */`
{
  vec3 hu = cross(uHeadF, uHeadR); vec3 lh = vec3(dot(L,uHeadR), dot(L,hu), dot(L,uHeadF)), hp = vH;
  float side = lh.x < 0. ? -1. : 1.; float ang = atan(abs(lh.x), lh.z + .30*abs(lh.y)) / PI;
  vec3 fp = vec3(hp.x*side, hp.yz); float fx = uThr + (faceT(fp) - ang) * 2.6;
  float fk = clamp(vFace, 0., 1.);
  float cool = smoothstep(.02,.10,uKt[0].g-uKt[0].r);
  if (cool > 0. && vFace < 1.5) { vec3 rr = base/max(uKt[0], vec3(.01)); float fl = clamp(rr.r-.5*(rr.g+rr.b), 0., 1.); vec3 k0 = uKt[0]*rr.r;
    base = mix(base, mix(k0*(1.-fl*vec3(.50,.22,.26)), mix(k0, vec3(.90,.47,.47)*mix(.6,1.,uKt[0].g), min(fl*2.6,.6)), fk), cool); }
  x = mix(x, fx, fk);
  float shF = shadow, fore = smoothstep(1.530,1.562,hp.y)*smoothstep(.12,.35,lh.z); // 臉中央不吃陰影貼圖，額頭保留一層淡而柔的瀏海影
  if (fk > 0.) shF = mix(shadow, fore > .001 && uLook < .5 ? mix(1., softHairShadow(shadow), fore*.52) : 1., smoothstep(0.,.3,fk));
  lit = smoothstep(uThr-uSoft, uThr+uSoft, x) * shF; shadow = shF;
  deep = max(smoothstep(uThr2-.07, uThr2+.07, x), fk*.9); x = uThr + (x-uThr)*mix(1., 2.2, fk);
  if (vFace < -.5) deep = 1.; // 頸、耳只用第一階陰影
  if (uShy > 0. && vFace < 1.5) base *= mix(vec3(1.), vec3(1.,.54,.50), uShy*(vFace < -.5 ? smoothstep(.066,.073,abs(hp.x))*smoothstep(1.478,1.500,hp.y) : .30*gs(abs(hp.x)*1000.-44.,15.)*gs((hp.y-uFeat.z)*1000.-2.,13.))); // 害臊：耳朵先紅
  float sk = smoothstep(.02,.30,abs(lh.x)) , lk = fk * step(vFace, 1.5); vec2 n2 = vec2(fp.x*1000., (hp.y-uFeat.z)*1000.);
  // 鼻：鼻尖小高光、鼻梁一線亮、背光側一道影、鼻底一小塊影
  float hiN = smoothstep(1.15,.55, length(vec2((n2.x-1.0*sk + n2.y*.05)/1.15, n2.y/3.2)));
  float loN = smoothstep(1.1,.35, length(vec2((n2.x+3.6 + (n2.y+3.)*.12)/1.1, (n2.y+4.2)/4.2))) * sk;
  float brN = gs(n2.x+5.4-(n2.y-14.)*.12, 2.3) * smoothstep(-2.,8.,n2.y) * (1.-smoothstep(10.,34.,n2.y)) * sk;
  float unN = max(.62*smoothstep(1.25,.35, length(vec2(n2.x/7.4, (n2.y+13.3)/1.7))), smoothstep(1.2,.45, length(vec2((abs(n2.x)-4.4)/2.3, (n2.y+12.5-(abs(n2.x)-4.4)*.25)/.95)))); // 鼻底一抹影，兩側各一點鼻孔
  base = mix(base, base*vec3(.90,.72,.67), max(loN*.42, brN*.20*uPlane.x)*lk*uPlane.z*1.4); base = mix(base, base*vec3(.86,.66,.62), unN*uPlane.w*lk); extra += vec3(.09,.105,.11)*hiN*lk*lit;
  if (vFace > -.5 && vFace < 1.5) { // 顴下斜面與鬍：整個側臉都要連續
    float sv = smoothstep(.25,.80,abs(dot(V,uHeadR))), ax = abs(hp.x)*1000., my = (hp.y-uFeat.y)*1000., cd = (hp.y-1.4875-(.047-hp.z)*.42)*1000.;
    base = mix(base, base*vec3(.93,.79,.74), uSide.w*mix(.35,1.,sv)*(cd > 0. ? gs(cd,3.6) : gs(cd,11.))*smoothstep(-.028,.006,hp.z)*smoothstep(.074,.050,hp.z));
    if (uBeard.x > 0.) { // 鬍青：唇上、頦、沿下顎連到鬢角，一層很淡的青影
      float uc = uBeard.y, jl = 1.500-(hp.z+.004)*((1.500-(uFeat.y-.0125))/.066), jd = (hp.y-jl)*1000.;
      float sh = max(smoothstep(6.,-9.,jd)*smoothstep(uLipS.x-4.,uLipS.x+12.,ax), max(smoothstep(1.5,.55,length(vec2(hp.x*1000./27.,(my+uc*.75)/(uc*.85)))), .8*gs(my-6.,3.2)*smoothstep(uLipS.x+5.,uLipS.x-7.,ax)));
      base *= mix(vec3(1.), vec3(.885,.905,.945), uBeard.x*sh);
    }
  }
  if (vFace > .3 && vFace < 1.5) {
    vec2 m = vec2(hp.x*1000., (hp.y-uFeat.y)*1000.); vec3 skinK = uKt[0]/uKs[0]; // 膚色倍率
    if (abs(m.x) < 20. && abs(m.y) < 14.) {
      vec3 lp = lipShape(m); float in1 = smoothstep(0.,.55,lp.z), up = lp.y;
      vec3 lc = uLip * mix(vec3(1.), min(skinK*1.10, vec3(1.)), .45) * mix(mix(vec3(.98,.84,.84), vec3(.80,.66,.70), step(.7,uLipK)), vec3(1.04), in1) * mix(1., .90, up);
      base = mix(base, lc, lp.x*uLipK*mix(1., .80, up*step(uLipK,.7)));
      base = mix(base, vec3(1.,.96,.94), gs(m.x-1.4*side, 4.8)*gs(m.y+uLipS.z*.52, .55)*lp.x*.22);
      base = mix(base, base*vec3(.90,.74,.70), uPlane.y*smoothstep(1.1,.35,length(vec2(m.x/7.6,(m.y+uLipS.z+2.3-m.x*m.x*.018)/1.25)))); // 唇下影：一小塊
    }
    // 側面的線條：鼻翼溝、鼻與頰的交界、顴下斜面。側看時加濃，正面只留一點
    float sv = smoothstep(.25,.80,abs(dot(V,uHeadR))), ax = abs(m.x);
    { vec2 w = vec2(ax-uSide.x+2.6, n2.y-uSide.y); float q = length(w/vec2(1.,1.12)), aw = max(fwidth(q), .25);
      float al = gs(q-4.6, .42+aw*.7) * smoothstep(-.8,2.4,w.x) * smoothstep(-4.6,-1.6,w.y) * smoothstep(5.6,2.2,w.y);
      float nc = gs(ax-uSide.x-1.6-1.6*smoothstep(4.,24.,n2.y), 2.6) * smoothstep(1.,9.,n2.y) * smoothstep(34.,17.,n2.y);
      base = mix(base, base*vec3(.74,.48,.43), al*uSide.z*mix(.22,.80,sv)); base = mix(base, base*vec3(.90,.73,.68), nc*uSide.z*sv*.55);
      base = mix(base, base*vec3(.86,.62,.58), sv*uSide.z*.7*smoothstep(1.2,.2,length(vec2((ax-uLipS.x-.6)/2.4,(m.y-uLipS.w*.6)/1.5)))); } // 嘴角的一點凹
    vec2 e = vec2(abs(m.x)-uFeat.x, (hp.y-1.525)*1000.);
    if (abs(e.x) < 40. && abs(e.y) < 30.) {
      float far = smoothstep(13.,24.,e.x), h = e.y-lidUpY(e.x), hl = lidLoY(e.x)-e.y, es = 0.;
      base = mix(base, base*vec3(.93,.80,.77), .75*uPlane.x*gs(e.x+13.,8.)*smoothstep(-1.,2.,h)*(1.-smoothstep(3.,11.,h))); // 眼窩內側：眉骨下的一片淡影
      if (uShadowK > 0.) {
        float wing = smoothstep(15.,27.,e.x), top = mix(8.,13.,smoothstep(-14.,17.,e.x)) - 3.*wing;
        float a = smoothstep(-1.6-5.*wing, 1.2+1.5*wing, h) * (1.-smoothstep(mix(.46,.30,wing)*top, top, h)) * mix(.50,1.,smoothstep(-15.,9.,e.x)) * smoothstep(-22.,-12.,e.x) * (1.-smoothstep(20.,33.,e.x));
        a *= mix(1., mix(.80,.34,smoothstep(-1.,4.5,h)) * smoothstep(-19.,2.,e.x) * (1.-.5*wing), hp.x > 0. ? uShut.x : uShut.y);
        float b = smoothstep(-1.8,.4,hl) * (1.-smoothstep(1.,4.,hl)) * smoothstep(-2.,15.,e.x) * (1.-smoothstep(19.,27.,e.x)); es = max(a, b*.64) * uShadowK;
        base = mix(base, uShadow*mix(.8,1.,uKt[0].g), es*.80);
      }
      float ro = max(gs(max(h,0.),5.)*smoothstep(-4.,17.,e.x)*smoothstep(-2.-7.*far,1.,h), gs(max(hl,0.),4.6)*smoothstep(-1.5,.5,hl)*smoothstep(-16.,14.,e.x)) * (1.-smoothstep(23.,34.,e.x)) * uRosy * (1.-es);
      base *= mix(vec3(1.), vec3(1.,.80,.77), ro*.85);
    }
  }
  float hs = hairline(hp); float isS = (vFace < -.5 || vFace > 1.5) ? 0. : smoothstep(-.0007 - .0030*smoothstep(.034,.012,hp.z),.0007,hs);
  float an = atan(hp.x, max(hp.z,.001))*30., st = abs(fract(an + .35*sin(hp.y*90.))-.5)*2., sw = fwidth(an)*2.;
  vec3 sc = uScalp*mix(1.07,.90,smoothstep(0.,.022,hs)) * (1.-.13*(1.-smoothstep(.10,.10+max(sw,.12),st))*(1.-smoothstep(.5,1.2,sw)));
  sc *= mix(1., 1.45, smoothstep(1.548,1.528,hp.y)*smoothstep(.030,.018,hp.z)*smoothstep(-.012,-.004,hp.z)); base = mix(base*mix(vec3(1.), vec3(.955,.87,.86), smoothstep(-.011,.001,hs)*step(-.5,vFace)*step(vFace,1.5)), sc*mix(.86,1.,lit), isS); lit = mix(lit, 1., isS); x = mix(x, 1., isS);
  if (vFace > 1.5) { x = 1.; lit = 1.; } // 口腔不受光
${lookFace('hp', 'vec4(uFeat.xyz, uSide.x)', 'uLipS.xyz')}
}` } });
  g.attributes.position.needsUpdate = true;
  const neckFrom = base + extra.findIndex((e) => e.neck); lift(g.attributes.position);
  const skinHead = (p, i) => (i >= neckFrom ? anat.bodyWeights(p) : [['head', 1]]);
  await rest();
  rig.add(g, faceMat, { name: 'head_face', skin: skinHead, morphs: await morphsOf(posOf, P0), outlineScale: (p, i) => Math.max(0.02, ol[i]), /* 0 會讓 core 把頂點丟到螢幕外而拉出碎片 */ shade: (p, i) => sh[i], attrs: { aFace: new GX.BufferAttribute(face, 1) } });

  /* ═════════ 眼球：略內凹的曲面，眼白/虹膜/高光皆在 shader 合成（視差 + 視線） ═════════ */
  await rest();
  const irisTex = canvasTex(1024, 1024, drawIris);
  const eyeU = { uIrisR: { value: irisRamp(new GX.Color('#e59a2c')) }, uFx: { value: new GX.Vector3() }, uHiY: { value: 3.2 }, uIrisK: { value: 0 }, uHDy: specU.uHDy, uEyeK: { value: new GX.Vector4(EYE.x, UP(0) + 1.7, 0.024, 0) }, uIris0: { value: new GX.Vector2(...SP.eye.iris) }, uIrisS: { value: new GX.Vector2(1, 1) }, uIrisT: { value: irisTex }, uGaze: { value: new GX.Vector2() }, uPup: { value: 1 } };
  const eyeMat = toon({ name: 'head_eye', kind: 'cloth', tint: false, rim: 0, lineW: 0, shade: '#d6cfe0', recv: 0,
    hook: { uniforms: eyeU, fpars: /* glsl */`
uniform sampler2D uIrisT; uniform vec2 uGaze, uIrisS, uIris0; uniform vec4 uEyeK; uniform float uHDy; uniform float uPup, uIrisK, uHiY; uniform vec3 uFx, uIrisR[4];
float oval(vec2 p, vec2 c, vec2 r, float a){ vec2 d = p-c; float s=sin(a), k=cos(a); d = vec2(k*d.x+s*d.y, -s*d.x+k*d.y)/r; float l = length(d); float w = max(fwidth(l), .02); return 1.-smoothstep(1.-w, 1.+w, l); }`,
    shade: /* glsl */`
{
  vec3 hu = cross(uHeadF, uHeadR); vec3 v = vec3(dot(V,uHeadR), dot(V,hu), max(dot(V,uHeadF),.35));
  float sd = vO.x < 0. ? -1. : 1.;
  vec2 er = vec2(abs(vO.x)-uEyeK.x, vO.y-uHDy-1.5250)*1000.; // 靜止座標：眼瞼陰影跟著眼型走；e：形變後座標，虹膜保持正圓
  vec2 e = (vUv-.5)*60., g = uGaze*vec2(5.2,3.4); vec2 px = clamp(v.xy/v.z*1.5, -1.3, 1.3); // 虹膜在角膜後方：視差朝觀者移動
  vec2 q = (e - g - px)/(uIris0*1.065*uPup*uIrisS);
  float lidY = uEyeK.y - uEyeK.z*er.x*er.x; float sh0 = smoothstep(-6.4,-3.0, er.y-lidY);
  vec3 w = mix(vec3(1.,.995,.99), vec3(.80,.80,.89), sh0); w = mix(w, vec3(.98,.86,.82), smoothstep(15.5,21.,abs(er.x-1.4))*.55);
  vec4 t = texture2D(uIrisT, q*.5+.5); if (max(abs(q.x),abs(q.y))>1.) t.a = 0.;
  vec3 ir = t.rgb; { // 換色：依原圖的感知明度取「瞳孔→深→本色→透光」四段色階，纖維與漸層細節全數保留
    float l = sqrt(dot(ir, vec3(.30,.55,.15))); vec3 nc = mix(uIrisR[0], uIrisR[1], smoothstep(.12,.38,l)); nc = mix(nc, uIrisR[2], smoothstep(.36,.64,l)); nc = mix(nc, uIrisR[3], smoothstep(.62,.92,l)); ir = mix(ir, nc, uIrisK); }
  ir *= mix(vec3(1.), mix(vec3(.80,.68,.64), vec3(.72,.70,.76), uIrisK), smoothstep(-5.6,-1.6, er.y-lidY)); // 上瞼投影（跟著眼瞼走）
  base = mix(w, ir, t.a);
  vec2 hq = (e - g*.8 - px*.25)/mix(vec2(1.), uIrisS, .7); // 高光浮在角膜上；遠看時略放大，5 公尺外仍有神
  float far = clamp(length(fwidth(e))*.7 - .25, 0., 1.);
  float h1 = oval(hq, vec2(-3.9,uHiY), vec2(2.35,1.95)*(1.+uFx.x)+far*.8, .18), h2 = oval(hq, vec2(4.1,-4.4), vec2(1.0,1.3)*(1.+uFx.x*.8)+far*.4, -.5), h3 = oval(hq, vec2(-1.0,uHiY-2.7), vec2(.55,.5)*(1.+uFx.x), 0.);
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
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const lx = lerp(-23.5, 25, i / nx), ly = lerp(-16, 15.5, j / ny), x = EYE.x + lx * MM, y = EYE.y + ly * MM; P.push(s * x, y + DY, faceZ(x, y) - 0.0017 + 0.0004 * smooth(8, 20, lx)); U2.push(0.5 + s * lx / 60, 0.5 + ly / 60); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; s > 0 ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); }
    const q = new GX.BufferGeometry(); q.setAttribute('position', new GX.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new GX.Float32BufferAttribute(U2, 2)); q.setIndex(I); q.computeVertexNormals(); eyeGeos.push(q);
  }
  for (const q of eyeGeos) { const e = rig.add(q, eyeMat, { skin: 'head', name: 'head_eye', solo: true, outline: false, cast: false }); void e; }

  /* ═════════ 線條件：睫毛、雙眼皮、下睫毛、眉、口線（立體薄片，共用一個材質） ═════════ */
  const LV = [], LI = []; // {pos(p), col}
  const lashDark = rgb('#2c1c24'), lashRed = rgb('#7a4238'), lowC = rgb('#8f5148'), browC = rgb(PAL.brow), browL = rgb('#a09aa2'), mouthC = rgb('#a2544d'), mouthM = rgb('#cf8a80');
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
  // 上睫毛：一道由細到粗的線，貼著上瞼，眼尾短短一挑。男性不畫捲翹的長睫
  const LK = SP.lash, lashA = (t) => { const x = lerp(XI + 0.2, XO, lerp(t, 0.5 - 0.5 * Math.cos(Math.PI * t), 0.6)), m = (UP(Math.min(XO, x + 0.1)) - UP(Math.max(XI, x - 0.1))) / 0.2, l = Math.hypot(m, 1); return [x + Math.min(0, m) / l * 0.3, UP(x) - 0.3 / l]; };
  const lashW = (t) => LK.thick * (0.16 + 0.84 * smooth(0.02, 0.46, t)) * (1 - 0.30 * smooth(0.80, 1, t)), lashB = (t) => { const q = lashA(t), x = clamp(q[0], XI + 0.4, XO - 0.4), m = (UP(x + 0.4) - UP(x - 0.4)) / 0.8, l = Math.hypot(m, 1), w = lashW(t); return [q[0] - m / l * w * 0.75, q[1] + w / l]; };
  for (const sg of [1, -1]) {
    const shutW = (t) => 1.7 * Math.pow(Math.sin(Math.PI * clamp(t, 0.004, 0.996)), 0.6); // 閉眼時的線寬
    band(sg, lashA, lashB, 40, 4, (t, s) => ({ lid: 'U', c: [lerp(XI - 0.8, XO + 0.8, t), lerp(-0.40, -0.40 + shutW(t), s)], lift: [0.15, 0.85, 1.05, 0.75, 0.1][Math.round(s * 4)] * (0.35 + 0.65 * smooth(0, 0.25, t)) + (1 - s) * 0.4 * smooth(0.72, 0.9, t) }), (t, s) => mixc(lashDark, lashRed, clamp((1 - smooth(0.02, 0.22, t)) * 0.8 + 0.35 * smooth(0.9, 1, t) * (1 - s))));
    for (let i = 0; i < (LK.spikes || 0); i++) { const x = XO - 5.4 - i * 5.2, y = UP(x) + LK.thick * 0.55, l = 3.4 - i * 0.7; spike(sg, 'U', [[x - 1.5, y], [x + 1.5, y - 0.5], [x + 2.6 + l * 0.35, y + l], [0.5, -0.3]], [[x - 1.2, 0.7], [x + 1.2, 0.5], [x + 2.4, -1.0], [0, 0]], 1.4, lashDark, lashDark, 4); } // 女孩：外側幾根翹起的睫毛
    if (LK.curl) { // 女性：眼尾一撮上翹的長睫、外側兩根、眼頭勾回一點、下睫三根；形狀跟著眼裂走，闔眼時垂下
      const c = LK.curl, top = (x) => UP(x) + LK.thick * 0.72, S = (x, w, dx, dy, bx, by, k = 6) => spike(sg, 'U', [[x - w, top(x - w) - 0.2], [x + w, top(x + w) - 0.6], [x + dx, top(x) + dy], [bx, by]], [[x - w, 0.6], [x + w, 0.4], [x + dx * 0.8, -3.6], [0.2, -0.9]], 1.7, lashDark, lashDark, k);
      S(XO - 3.4, 1.7, 7.6 * c * LK.wing ** 0.4, 3.6 * c, 1.0, -1.3, 8); S(XO - 8.4, 1.5, 4.6 * c, 3.7 * c, 0.9, -0.8); S(XO - 14.2, 1.3, 2.8 * c, 3.0 * c, 0.6, -0.5);
      spike(sg, 'U', [[XI + 5.2, UP(XI + 5.2) + 0.9], [XI + 2.2, UP(XI + 2.2) + 0.2], [XI - 2.0, CI - 1.4], [-0.5, 0.8]], [[XI + 5, 0.9], [XI + 3.8, 0.2], [XI + 1, 0.2], [0, 0]], 0.9, mixc(lashDark, lashRed, 0.6), lashRed, 5);
      for (const [f, l] of [[0.72, 1.6], [0.81, 1.9], [0.89, 1.7]]) { const x = lerp(XI, XO, f), w = 0.5; spike(sg, 'L', [[x - w, LO(x - w) - 0.1], [x + w, LO(x + w) - 0.1], [x + l * 0.95, LO(x) - l * c * Math.min(1.2, LK.lower)], [-0.3, -0.4]], [[x - w, 0.6], [x + w, 0.6], [x, 0.5], [0, 0]], 0.25, lowC, lashRed, 4); }
    }
    // 眼尾：上線順勢帶出去的一小筆，再往下收一點點
    spike(sg, 'U', [[XO - 4.2, UP(XO - 4.2) + LK.thick * 0.9], [XO - 0.4, UP(XO - 0.4) - 0.2], [XO + 4.4 * LK.wing, UP(XO - 4) + 1.2 * LK.wing], [0.6, -0.5]], [[XO - 3.6, 0.9], [XO - 1.0, -0.4], [XO + 3.4, -0.6], [0, -0.5]], 0.9, lashDark, lashDark, 7);
    band(sg, (t) => { const x = lerp(XO - 0.2, XO - 5.4, t); return [x, LO(x) + 0.05]; }, (t) => { const x = lerp(XO - 0.2, XO - 5.4, t); return [x + 0.5 * (1 - t), LO(x) - 1.25 * Math.pow(1 - t, 0.8)]; }, 8, 1, (t, s) => ({ lid: 'L', c: [lerp(XO - 0.4, XO - 5, t), 0.1 + 0.5 * s * (1 - t)], lift: 0.4 }), (t) => mixc(lashDark, lashRed, 0.25 + 0.7 * t));
    // 下瞼線：只有外側三分之二，很細
    const lw = (t) => 0.62 * LK.lower * Math.pow(Math.sin(Math.PI * clamp(t * 0.86 + 0.1)), 0.7) * lerp(0.6, 1.3, t), lxs = (t) => lerp(-8, XO - 1.6, t);
    band(sg, (t) => [lxs(t), LO(lxs(t)) + 0.12], (t) => [lxs(t), LO(lxs(t)) + 0.12 - lw(t)], 22, 1, (t, s) => ({ lid: 'L', c: [lxs(t), 0.1 - 0.2 * s], lift: 0.28 }), (t) => mixc(rgb('#c08c7e'), lowC, smooth(0.1, 0.6, t)));
    // 雙眼皮：貼近睫毛的一道淺線，內側淡出
    const cg = SP.eye.crease, cr = (t) => { const x = lerp(-14.5, XO - 1.5, t); return [x, UP(x) + LK.thick * smooth(0.02, 0.4, t) + cg * lerp(0.42, 0.72, Math.sin(Math.PI * clamp(t * 0.82 + 0.08)))]; };
    band(sg, (t) => { const q = cr(t); return [q[0], q[1] - 0.26 * Math.sin(Math.PI * clamp(t, 0.02, 0.98))]; }, (t) => { const q = cr(t); return [q[0], q[1] + 0.26 * Math.sin(Math.PI * clamp(t, 0.02, 0.98))]; }, 20, 1, () => ({ lid: 'skin', lift: 0.22 }), (t) => mixc(rgb('#a5685c'), rgb('#d6a08f'), Math.max(smooth(0.7, 1, t), 1 - smooth(0, 0.25, t))));
    // 眉：前端斜切、中段最厚、尾端收尖；角色左眉尾有一處缺口（三個年紀都在）
    const B0 = SP.brow, br = path2(B0.path), NB = 40, bs = B0.soft || 0, bw = (t) => Math.max(0.02, B0.half * (0.62 + 0.38 * smooth(0, 0.38, t)) * Math.pow(1 - Math.pow(t, 2.6), 0.9) * lerp(1, smooth(-0.10, 0.22, t), bs)), nt = (sg > 0 ? B0.notch : B0.notchR) || null;
    // 缺口：把靠近的兩個取樣點移到缺口兩緣，中間不連面，兩緣斜切；看起來是一道乾淨的斷眉
    const TB = Array.from({ length: NB + 1 }, (_, i) => i / NB); let cut = -1; if (nt) { cut = Math.round(nt[0] * NB); TB[cut] = nt[0] - nt[1]; TB[cut + 1] = nt[0] + nt[1]; }
    const id = []; for (let i = 0; i <= NB; i++) { const t = TB[i], c = br(t), c2 = br(Math.min(1, t + 0.01)), c1 = br(Math.max(0, t - 0.01)), T = nrm([c2[0] - c1[0], c2[1] - c1[1], 0]); id.push([]); for (let k = 0; k <= 4; k++) { const v = k / 2 - 1, o = v * bw(t), slant = (1 - smooth(0, 0.14, t)) * (-2.6 * v) * 0.9 * (1 - bs) + (nt ? 1.1 * v * Math.max(0, 1 - Math.abs(i - cut - 0.5) / 4) : 0), lx = c[0] - T[1] * o - slant * T[0] * -1 * 0.8, ly = c[1] + T[0] * o; id[i].push(addL({ col: mixc(browC, browL, 0.30 * (k === 2 ? 1 : 0) + 0.35 * (1 - smooth(0, 0.12 + 0.12 * bs, t))), pos: (p) => { const s = clamp((c[0] + 21.5) / 50), dy = p.browUp + p.browIn * Math.pow(1 - s, 1.5) + p.browOut * Math.pow(s, 1.4), x = EYE.x + (lx - p.browPull * (1 - s)) * MM, y = EYE.y + (ly + dy) * MM; return [sg * x, y, faceZ(x, y) + (0.45 + [0, 0.30, 0.38, 0.30, 0][k]) * MM]; } })); } }
    for (let i = 0; i < NB; i++) for (let k = 0; k < 4 && i !== cut; k++) { const a = id[i][k], b = id[i + 1][k], c = id[i][k + 1], d = id[i + 1][k + 1]; sg > 0 ? LI.push(a, b, c, b, d, c) : LI.push(a, c, b, b, c, d); }
  }
  details();
  // 口線：上、下唇緣各一條，靜止時重合成一條兩端漸細的線
  for (const lo of [0, 1]) {
    const id = []; for (let m = -cM; m <= cM; m++) { const i = (m + NC) % NC, s = m / cM, v = V[vid[lo][moI][i]], wd = (lo ? 0.10 + 0.22 * (1 - s * s) : 0.24 + 0.34 * smooth(0.25, 0.75, Math.abs(s))) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(s), 6)), 0.8); id.push([0, 1].map((k) => addL({ lip: 1, col: lo ? mixc(mouthC, mouthM, 0.5) : mixc(mouthM, mouthC, 0.35 + 0.65 * smooth(0.1, 0.7, Math.abs(s))), pos: (p) => { const q = vpos(v, p); return [q[0], q[1] + (k ? wd : -0.06) * MM * (lo ? -1 : 1), q[2] + 0.34 * MM]; } }))); }
    for (let i = 0; i < id.length - 1; i++) { const [a, c] = id[i], [b, d] = id[i + 1]; lo ? LI.push(a, c, b, b, c, d) : LI.push(a, b, c, b, d, c); }
  }
  const lposOf = (p) => { const a = new Float32Array(LV.length * 3); LV.forEach((v, i) => a.set(v.pos(p), i * 3)); return a; }, L0 = lposOf(REST);
  const lg = new GX.BufferGeometry(); lg.setAttribute('position', new GX.BufferAttribute(L0, 3)); lg.setAttribute('color', new GX.BufferAttribute(new Float32Array(LV.flatMap((v) => v.col)), 3)); lg.setAttribute('uv', new GX.BufferAttribute(new Float32Array(LV.flatMap((v) => [v.lip || 0, 0])), 2)); lg.setIndex(LI); lg.computeVertexNormals(); lift(lg.attributes.position); // uv.x=1：口線，跟著唇色加深
  const lineMat = toon({ name: 'head_line', kind: 'cloth', rim: 0, lineW: 0, shade: '#dcc6cc', shade2: '#dcc6cc', band: '#ffffff', recv: 0, side: GX.DoubleSide, tint: 'line', hook: { uniforms: { uLip: makeU.uLip, uLipK: makeU.uLipK }, fpars: 'uniform vec3 uLip; uniform float uLipK;', shade: 'if (vUv.x > .5) base = mix(base, uLip*vec3(.42,.34,.36), step(.7,uLipK)*.85); lit = mix(.4,1.,smoothstep(-.35,.25,dot(L,uHeadF)+.15)); x = 1.;' + lookEye('.35') } });
  rig.add(lg, lineMat, { skin: SP.age > 2 ? (p, i) => (LV[i].nk ? anat.bodyWeights(p) : [['head', 1]]) : 'head', name: 'head_line', outline: false, cast: false, morphs: await morphsOf(lposOf, L0) });

  /* ═════════ API ═════════ */
  const names = ['blink', 'shy', ...Object.keys(EXPR)], state = Object.fromEntries(names.map((n) => [n, 0]));
  let shared = null;
  const setExpression = (name, w = 1) => {
    if (!(name in state)) return; state[name] = clamp(w); if (name === 'shy') { makeU.uShy.value = state.shy; return; }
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
    if (slot === 'lip') { if (def) makeU.uLip.value.set(LIP0); else makeU.uLip.value.copy(c); makeU.uLipK.value = def ? LIPK : 0.60; }
    if (slot === 'shadow') { makeU.uShadow.value.copy(c); makeU.uShadowK.value = def ? 0 : 1; }
    if (slot === 'iris') { irisRamp(c, eyeU.uIrisR.value); eyeU.uIrisK.value = def ? 0 : 1; }
    if (slot === 'skin') faceMat.uniforms.uBand.value.copy(band0).lerp(_k.setRGB(0.93, 1, 0.97), smooth(0.02, 0.10, c.g - c.r)); // 冷膚的明暗交界帶不用暖橘
    if (slot === 'hair') faceMat.uniforms.uScalp.value.set(PAL.hairShade).multiply(_k.copy(c).multiply(_k2.set(PAL.hair).set(1 / _k2.r, 1 / _k2.g, 1 / _k2.b)));
  });
  /** 形變後：虹膜 UV 依新的眼睛中心重新投影（正圓、隨眼裂中心移動一半），高光避開上瞼；眼型附帶的效果參數也在此讀取 */
  const eyeUV = (g, W) => {
    const P = g.attributes.position, U = g.attributes.uv, c = [0, 0, 0], u = [0, 0, 0], l = [0, 0, 0], k = W.headScale * MM, A = g.attributes.aRest; W.head(EYE.x, EYE.y + DY, 0.0716, c);
    const at = (x, y, o) => W.head(EYE.x + x * MM, EYE.y + DY + y * MM, 0.0716, o); at(0, UP(0), u); at(0, LO(0), l); const dy = ((u[1] + l[1]) / 2 - c[1]) / k - (UP(0) + LO(0)) / 2, cy = c[1] + dy * 0.55 * k; at(XI, CI, u); at(XO, CO, l); const cx = c[0] + ((u[0] + l[0]) / 2 - c[0] - (XI + XO) / 2 * k) * 0.45;
    for (let i = 0; i < P.count; i++) { const s = A.getX(i) < 0 ? -1 : 1; U.setXY(i, 0.5 + (P.getX(i) - cx * s) / k / 60, 0.5 + (P.getY(i) - cy) / k / 60); } U.needsUpdate = true;
    at(-5, UP(-5), u); at(5, UP(5), l); const f = W.fx || [0, 0, 0], top = (Math.min(u[1], l[1]) - cy) / k; eyeU.uFx.value.set(...f); makeU.uRosy.value = f[2]; hiTop = top; placeHi();
  };
  let hiTop = UP(0); const placeHi = () => { const s = lerp(1, eyeU.uIrisS.value.y, 0.7), r = 1.95 * (1 + eyeU.uFx.value.x); eyeU.uHiY.value = Math.min(3.2, hiTop / s - r - 0.7); }; // 高光上緣留在上瞼之下
  /** 網格成形後呼叫一次：標記臉部網格（拉五官時只更新這些） */
  const ready = () => { for (const n of ['head_face', 'head_line', 'head_eye']) rig.meshes[n].geometry.userData.face = true; rig.meshes.head_eye.geometry.userData.onWarp = eyeUV; };
  const setIris = (sx = 1, sy = sx) => { eyeU.uIrisS.value.set(sx, sy); placeHi(); };
  return { setExpression, setGaze, setIris, ready, names };

  /* ═════════ 規格相關的小段 ═════════ */
  function specUniforms() {
    const U = polyfit(UP, XI, 19, 5), D = polyfit(LO, XI, 19.5, 5), P = SP.paint, L = SP.mouth, K = SP.hairline, v3 = (...a) => ({ value: new GX.Vector3(...a) }), v4 = (...a) => ({ value: new GX.Vector4(...a) });
    return { uHDy: { value: DY }, uLidA: v3(U[0], U[1], U[2]), uLidB: v3(U[3], U[4], U[5]), uLidC: v3(D[0], D[1], D[2]), uLidD: v3(D[3], D[4], D[5]), uFeat: v4(EYE.x / MM, F.MY, TIP + 0.0030, XO), uLipS: v4(WM, L.up, L.lo, L.curve), uHairK: v4(K.up, K.peak, K.temple, K.side ?? 0.030), uSide: v4(SP.nose.width[0][1] * 1.35 + 0.6, (SP.nose.profile[0][0] + 0.0066 - TIP - 0.0030) / MM, P.side ?? 0.6, P.cheek ?? 0.2), uBeard: v3(P.stubble || 0, (F.MY - F.chinY) / MM, L.bow || 0), uPlane: v4(P.plane, P.under, P.nose, P.nose * 0.55) };
  }
  /** 臉部貼圖：淡血色、眼窩、鼻頭與下巴的暖色；成年再加眼尾一道很淡的紋與鬍青 */
  function paintFace(x, { X, Y, K, Hh, blob }) {
    const P = SP.paint, my = F.MY;
    for (const s of [1, -1]) {
      blob(s * 47, 1.5010, 32, 15, '#f4a898', P.blush, s * 0.12); 
      for (const [bx, by, rx, ry, a] of [[22, 1.5345, 8, 7, 0.30], [32, 1.5385, 11, 5, 0.20], [44, 1.5390, 13, 4.5, 0.18], [58, 1.5370, 13, 6, 0.26]]) blob(s * bx, by, rx, ry, '#dc927c', a * P.shadow * 1.5, s * 0.15);
      blob(s * 44, 1.5100, 15, 3.0, '#e9a896', 0.22 * P.shadow);
      if (P.lines) { // 年紀：眼尾一筆，很淡
        x.lineCap = 'round'; x.strokeStyle = 'rgba(176,112,94,' + 0.4 * P.lines + ')'; x.lineWidth = 0.75 * K; x.beginPath(); x.moveTo(X(s * 63.5), Y(1.5225)); x.quadraticCurveTo(X(s * 66), Y(1.5205), X(s * 69), Y(1.5165)); x.stroke();
      }
    }
    const ct = P.contour || 0, bagY = EYE.y + LO(0) * MM; if (ct) for (const s of [1, -1]) { blob(s * 60, my + 0.030, 34, 15, '#d79a84', 0.26 * ct, -s * 0.95); blob(s * 6.8, TIP + 0.020, 2.6, 18, '#d59a84', 0.17 * ct, s * 0.05); blob(s * 66, 1.5560, 9, 20, '#cf9580', 0.20 * ct); blob(s * 30, F.chinY + 0.0085, 22, 6, '#c98a74', 0.26 * ct, -s * 0.55); }
    if (P.fold) for (const s of [1, -1]) { // 年紀：鼻翼往嘴角外的一道淺溝、嘴角收進去的暗、下瞼內側一筆（只有臉譜寫了 fold 的人有）
      const w = SP.mouth.w; x.lineCap = 'round'; for (const [k, a] of [[3.4, 0.13], [1.7, 0.17], [0.7, 0.30]]) { x.strokeStyle = `rgba(178,108,88,${a * P.fold})`; x.lineWidth = k * K; x.beginPath(); x.moveTo(X(s * 12.6), Y(TIP + 0.0005)); x.quadraticCurveTo(X(s * 19), Y(TIP - 0.0085), X(s * (w + 6.0)), Y(my + 0.0065)); x.stroke(); }
      blob(s * (w + 2.2), my - 0.0016, 3.6, 2.6, '#b9705c', 0.42 * P.fold, -s * 0.5); x.strokeStyle = `rgba(170,102,86,${0.34 * P.fold})`; x.lineWidth = 0.7 * K; x.beginPath(); x.moveTo(X(s * (EYE.x / MM - 14)), Y(bagY - 0.0030)); x.quadraticCurveTo(X(s * (EYE.x / MM - 6)), Y(bagY - 0.0066), X(s * (EYE.x / MM + 5)), Y(bagY - 0.0066)); x.stroke();
    }
    if (P.bag) for (const s of [1, -1]) blob(s * (EYE.x / MM + 1), bagY - 0.0042, 14, 1.9, '#d0907c', 0.34 * P.bag, -s * 0.06); // 下瞼的一道淺影
    if (SP.smudge) for (const [a, b, l, w, q] of [[4.8, 0.0034, 4.6, 1.6, 0.24], [6.4, 0.0046, 3.4, 1.0, 0.20], [3.4, 0.0016, 2.6, 0.9, 0.15]]) blob(a, TIP + b, l, w, '#5c5860', q, 0.5); // 鼻尖偏左一抹炭灰：指頭蹭過的兩三道
    for (const k of SP.marks || []) { const r = ctx.kit.rng(71), spot = (n, w, hy, c, a0, r0) => { for (let i = 0; i < n; i++) { const X0 = (r() + r() + r() - 1.5) * w, y = TIP + 0.0085 + (r() + r() - 1) * hy - Math.abs(X0) * 0.00004, q = r0 * (0.6 + 0.7 * r()); x.globalAlpha = a0 * (0.5 + 0.5 * r()); x.fillStyle = c; x.beginPath(); x.ellipse(X(X0), Y(y), q * K, q * K * 0.92, 0, 0, 7); x.fill(); } x.globalAlpha = 1; };
      if (k === 'k_freckle') spot(58, 38, 0.0105, '#b9785a', 0.62, 0.62);
      if (k === 'k_sun') { for (const s of [1, -1]) { blob(s * 43, TIP + 0.0070, 30, 13, '#d07e60', 0.26, -s * 0.12); blob(s * 50, TIP + 0.0035, 13, 6, '#c4694f', 0.14); } blob(0, TIP + 0.011, 18, 8, '#d07e60', 0.24); spot(16, 48, 0.012, '#a8664a', 0.34, 1.1); }
      if (k === 'k_tired') for (const s of [1, -1]) { blob(s * (EYE.x / MM + 1), bagY - 0.0028, 17, 4.6, '#8f8fae', 0.44, -s * 0.05); blob(s * (EYE.x / MM - 13), bagY - 0.0005, 7, 4.5, '#8f8fae', 0.28); }
      if (k === 'k_dimple') for (const s of SP.one?.k_dimple ? [SP.one.k_dimple] : [1, -1]) SP.one?.k_dimple ? (blob(s * (SP.mouth.w + 7.0), my + 0.0040, 2.0, 3.6, '#c97e68', 0.30, -s * 0.35), blob(s * (SP.mouth.w + 9.2), my + 0.0046, 2.4, 4.0, '#fff4ea', 0.30, -s * 0.35)) : blob(s * (SP.mouth.w + 7.4), my + 0.0015, 3.2, 4.4, '#cf8672', 0.30);
      if (k === 'k_wavescar') { x.lineCap = 'round'; for (const [c, w, a] of [['#6fa9b4', 2.3, 0.75], ['#d5eef0', 1.0, 0.95]]) for (const [d, l] of [[0, 1], [5.4, 0.84], [10.6, 0.56]]) { x.strokeStyle = c; x.globalAlpha = a; x.beginPath(); for (let i = 0; i <= 30; i++) { const t = i / 30 * l, X0 = (SP.one?.k_wavescar || -1) * (27 + d * 0.5 + 33 * t), y = TIP + 0.0065 - d * MM - 0.014 * t + 0.0017 * Math.sin(t * 13 + d); x[i ? 'lineTo' : 'moveTo'](X(X0), Y(y)); } x.lineWidth = w * K; x.stroke(); } x.globalAlpha = 1; } }
    if (SP.vein) { x.lineCap = 'round'; const go = (X0, y, a, l, w, n) => { const X1 = X0 + Math.cos(a) * l, y1 = y + Math.sin(a) * l * MM; x.lineWidth = w * K; x.beginPath(); x.moveTo(X(X0), Y(y)); x.quadraticCurveTo(X((X0 + X1) / 2 - Math.sin(a) * l * 0.14), Y((y + y1) / 2), X(X1), Y(y1)); x.stroke(); if (n) for (const s of [1, -1]) go(X1, y1, a + s * (0.42 + 0.12 * Math.sin(n * 3 + X1)), l * (s > 0 ? 0.78 : 0.64), w * 0.70, n - 1); }; for (const s of [1, -1]) { blob(s * 74, EYE.y + 0.022, 12, 20, '#8a2030', 0.24); for (const [c, k] of [['rgba(150,26,42,.35)', 2.4], ['#8e1626', 1]]) { x.strokeStyle = c; for (const [X0, y, a, l, w, n] of [[80, 0.012, 1.95, 15, 1.4, 3], [80, 0.008, 2.75, 12, 1.0, 2], [80, -0.002, 4.10, 13, 1.0, 2]]) go(s * X0, EYE.y + y, s > 0 ? a : Math.PI - a, l, w * k, n); } } } // 鬢角的血紋
    blob(0, TIP - 0.002, 8, 4, '#eea28e', 0.22); blob(0, F.chinY + 0.004, 13, 5, '#eda792', 0.18);
  }
  /** 眉的毫鋒與垂毫、年紀線、記號：都是貼在臉上的細薄片，跟口形走；規格沒寫就什麼都不做 */
  function details() {
    const ex = EYE.x / MM, B = SP.brow, br = path2(B.path), age = SP.age || 0, has = (k) => (SP.marks || []).includes(k), lineA = rgb('#c08a78'), lineB = rgb('#a2685a');
    /** 臉上一點（公釐、公尺）→ 隨口形變化的 3D 位置 */
    const on = (x, y, o, p) => { if (y < 1.512) [x, y] = mouthWarp(x * MM, y, y > MOUTH.y ? 'u' : 'l', p).map((v, i) => (i ? v : v / MM)); return [x * MM, y, faceZ(x * MM, y) + o * MM]; };
    const quadL = (a, b, c, d, f) => (f ? LI.push(a, c, b, b, c, d) : LI.push(a, b, c, b, d, c));
    /** 一筆：pts [x 公釐, y 公尺]，w 半寬，兩端收尖；at(x,y,off,p) 可換成別的面 */
    const ink = (pts, w, c0, { c1 = null, n = 14, o = 0.30, at = on, nk = 0, blunt = 0 } = {}) => { const f = path2(pts.map(([x, y]) => [x, y / MM])), id = []; for (let i = 0; i <= n; i++) { const t = i / n, q = f(t), a = f(Math.max(0, t - 0.02)), b = f(Math.min(1, t + 0.02)), T = nrm([b[0] - a[0], b[1] - a[1], 0]), h = w * Math.max(0.03, blunt ? 1 - Math.abs(2 * t - 1) ** 6 : Math.sin(Math.PI * Math.pow(t, 0.8))); id.push([-1, 1].map((k) => { const x = q[0] - T[1] * h * k, y = (q[1] + T[0] * h * k) * MM; return addL({ nk, col: c1 ? mixc(c0, c1, t) : c0, pos: (p) => at(x, y, o, p) }); })); } for (let i = 0; i < n; i++) quadL(id[i][0], id[i + 1][0], id[i][1], id[i + 1][1]); };
    const dot = (x, y, r, c, ry = r, rot = 0) => { const n = 10, m = addL({ col: c, pos: (p) => on(x, y, 0.70, p) }), v = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, u = Math.cos(a) * r, w = Math.sin(a) * ry; return addL({ col: c, pos: (p) => on(x + u * Math.cos(rot) - w * Math.sin(rot), y + (u * Math.sin(rot) + w * Math.cos(rot)) * MM, 0.55, p) }); }); v.forEach((a, i) => LI.push(m, a, v[(i + 1) % n])); };
    const two = (pts, ...a) => { for (const s of [1, -1]) ink(pts.map(([x, y]) => [x * s, y]), ...a); }, eye = (x, y) => [ex + x, EYE.y + y * MM];
    for (const sg of [1, -1]) {
      const move = (cx, lx, ly, lift, p) => { const s = clamp((cx + 21.5) / 50), dy = p.browUp + p.browIn * Math.pow(1 - s, 1.5) + p.browOut * Math.pow(s, 1.4), x = EYE.x + (lx - p.browPull * (1 - s)) * MM, y = EYE.y + (ly + dy) * MM; return [sg * x, y, lashZ(x, y) + lift * MM]; };
      const hair = (cx, shape, l0, l1, n = 7) => { const f = thorn(shape), id = []; for (let i = 0; i <= n; i++) { const t = i / n; id.push([0, 0.5, 1].map((s) => { const q = f(t, s); return addL({ col: mixc(browC, browL, s === 0.5 ? 0.30 : 0), pos: (p) => move(cx, q[0], q[1], lerp(l0, l1, t) + (s === 0.5 ? 0.35 * (1 - t) : 0), p) }); })); } for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) quadL(id[i][k], id[i + 1][k], id[i][k + 1], id[i + 1][k + 1], sg < 0); };
      for (const [t, l, out] of B.tufts || []) { const c = br(t), h = B.half; hair(c[0], [[c[0] - 3.4, c[1] + h * 0.1], [c[0] + 3.0, c[1] + h * 0.5], [c[0] + out, c[1] + h + l], [-0.6, 0.2]], 0.55, 1.6); }
      (B.hang || []).forEach(([l, out], i) => { const c = br(0.90 - i * 0.07), h = B.half * 0.75; hair(c[0], [[c[0] - h, c[1] + 0.8], [c[0] + h, c[1] - 0.2], [c[0] + out, c[1] - l], [1.6, 2.6]], 0.6 + i * 0.3, 3.2, 12); });
    }
    if (age) { const w = SP.mouth.w, my = MOUTH.y, k = [0, 0.24, 0.30, 0.35][age] * (SP.paint.wrinkle || 1), c = age > 1 ? lineB : lineA, naso = [[12.2, TIP + 0.0016], [17.6, TIP - 0.0024], [w + 3.6, my + 0.0150], [w + 6.4, my + 0.0070]];
      two(age === 1 ? naso.slice(0, 3) : naso, k * (age > 1 ? 1.15 : 0.9), c, { c1: lineA }); two([eye(XO + 3.6, CO - 2.6), eye(XO + 7.4, CO - 5.0), eye(XO + 11, CO - 9.0)], k * 0.85, c, { c1: lineA, n: 8 });
      if (age > 1) { two([eye(XO + 4.0, CO + 0.8), eye(XO + 8.4, CO + 1.2), eye(XO + 12.6, CO + 0.2)], k * 0.85, c, { c1: lineA, n: 8 }); two([eye(-15, LO(-14) - 2.6), eye(-7, LO(-7) - 5.2), eye(3, LO(3) - 5.6), eye(12, LO(12) - 4.2)], k * 0.8, lineA, { c1: lineB }); if (!SP.calm) two([[4.4, 1.5445], [3.6, 1.5500], [4.6, 1.5560]], k * 0.9, c, { n: 7 }); ink([[-29, 1.5700], [-14, 1.5722], [0, 1.5708], [15, 1.5724], [28, 1.5698]], k * 0.85, lineA, { n: 22 }); }
      if (age > 2) { ink([[-22, 1.5612], [-9, 1.5630], [2, 1.5616], [13, 1.5632], [23, 1.5608]], k * 0.8, lineA, { n: 20 }); ink([[-24, 1.5790], [-8, 1.5806], [6, 1.5796], [22, 1.5788]], k * 0.75, lineA, { n: 20 }); two([[w + 3.6, my - 0.0040], [w + 6.2, my - 0.0092], [w + 6.6, my - 0.0140]], k * 0.75, lineA, { n: 8 }); two([eye(XO + 2.6, CO - 6.4), eye(XO + 5.4, CO - 9.6), eye(XO + 7.6, CO - 14)], k * 0.7, lineA, { n: 7 });
        const K = neckP.length - 1, at = (x, y, o) => { const a = x / 180 * Math.PI, i = ((a / (Math.PI * 2) * 40) % 40 + 40) % 40, y0 = neckP[0][0][1], v = clamp((y - y0) / (neckP[K][0][1] - y0)) * K, j = Math.min(K - 1, v | 0), m = i | 0, q = (r) => neckP[r][m].map((e, d) => lerp(e, neckP[r][(m + 1) % 40][d], i - m)), P = q(j).map((e, d) => lerp(e, q(j + 1)[d], v - j)); return [P[0] + Math.sin(a) * o * MM * 2, P[1], P[2] + Math.cos(a) * o * MM * 2]; };
        for (const [y, r, s] of [[-0.030, 58, 3], [-0.044, 50, -3]]) ink([[-r, F.chinY + y + 0.006], [-r * 0.4, F.chinY + y - 0.001 + s * 0.0003], [r * 0.4, F.chinY + y], [r, F.chinY + y + 0.006]], 0.42, lineB, { n: 20, at, nk: 1 }); } }
    const mole = rgb('#5a342c'), scar = rgb('#c98274'), pale = rgb('#f6d6cb');
    const one = SP.one || {}; /* 記號只在哪一側：1 角色左、-1 右 */ if (has('k_tear')) dot((ex + 8.5) * (one.k_tear || 1), EYE.y + (LO(8) - 6.2) * MM, 0.85, mole); if (has('k_lipmole')) dot(SP.mouth.w * 0.72, MOUTH.y - 0.0092, 0.8, mole);
    if (has('k_dimple') && !one.k_dimple) for (const s of [1, -1]) ink([[WM + 5.4, MOUTH.y + 0.0056], [WM + 7.4, MOUTH.y + 0.0018], [WM + 6.4, MOUTH.y - 0.0026]].map(([x, y]) => [x * s, y]), 0.30, lineA, { n: 8 });
    const cut = (pts, w = 0.75) => { ink(pts.map(([x, y]) => [x + w * 0.8, y - w * 0.0004]), w * 1.15, scar, { o: 0.42, blunt: 1 }); ink(pts, w * 0.75, pale, { o: 0.60, blunt: 1 }); };
    if (has('k_browscar')) { const c = br(0.62), x = -(ex + c[0]), y = EYE.y + c[1] * MM; cut([[x - 1.6, y + 0.0095], [x - 0.2, y + 0.002], [x + 1.4, y - 0.0055]]); cut([[x + 3.4, EYE.y + (LO(c[0] - 4) - 3.5) * MM], [x + 4.4, EYE.y + (LO(c[0] - 4) - 11) * MM]], 0.55); }
    if (has('k_nosescar')) cut([[-19, TIP + 0.0120], [-9, TIP + 0.0145], [0, TIP + 0.0152], [10, TIP + 0.0132], [18, TIP + 0.0142]], 0.8);
    if (has('k_cheekscar')) { cut([[37, TIP + 0.0065], [41.5, TIP - 0.004], [44, TIP - 0.0145], [48, TIP - 0.0245]], 0.95); cut([[37.4, TIP - 0.0085], [42.6, TIP - 0.0065], [48.2, TIP - 0.0075]], 0.45); }
    if (has('k_huadian')) { const y = 1.5595, red = rgb('#c4414a'), g = rgb('#e2b45e'); for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i * Math.PI * 0.4, r = 3.7; dot(Math.cos(a) * r, y + Math.sin(a) * r * 1.12 * MM, 2.6, red, 1.55, a); } dot(0, y, 0.95, g); dot(0, y - 0.0086, 0.85, red, 1.5); }
    if (has('k_fang')) { const i = Math.max(2, Math.round(cM * 0.52)), v = V[vid[0][moI][i]], tooth = rgb('#fffdf8'), P = [[-1.15, 0.25], [1.0, 0.25], [0.15, -2.3]]; LI.push(...[0, 2, 1].map((k) => k).map((k) => addL({ col: tooth, pos: (p) => { const q = vpos(v, p); return [q[0] + P[k][0] * MM, q[1] + P[k][1] * MM, q[2] + 0.75 * MM]; } }))); }
  }
  /** 頸到鎖骨：以體格的身體表面為底 */
  function neckMesh() {
    const soft = form.stage === 'child' ? 0.2 : form.sex === 'f' ? 0.5 : 1 /* 孩子與女性的頸沒有喉結，筋骨不顯 */, J = form.joints, chin = F.chinY + DY, bot = J.neck[1] - (SP.bib ?? 0.075), top = chin + 0.050, nu = 40, nv = 26, rows = [], trunk = (p) => { const a = anat.torsoSDF(p), b = anat.neckSDF(p), h = Math.max(0.034 - Math.abs(a - b), 0) / 0.034; return Math.min(a, b) - h * h * 0.0085; }, pit = J.neck[1] - 0.012, q = (J.L_upperArm[1] - J.hips[1]) / 0.398;
    const tuck = new Array(nu).fill(1); // 上緣若露在下顎外（瘦臉），整圈往頸軸收進頭裡
    for (let n = -1; n <= nv; n++) { const probe = n < 0, k = probe ? nv : n, y = lerp(bot, top, k / nv); if (!probe) rows.push([]); for (let i = 0; i < nu; i++) {
      const th = i / nu * Math.PI * 2, up = smooth(chin - 0.004, top, y), h = anat.around(y, th, 0, trunk, 0, lerp(-0.030, -0.012, clamp((y - bot) / (top - bot)))) || { p: [0, y, 0], n: [0, 0, 1] }; let [px, , pz] = h.p; const sx = Math.abs(Math.sin(th)), a = th > Math.PI ? th - Math.PI * 2 : th, ax = Math.abs(px) / MM, fr = Math.cos(th) > 0 ? 1 : 0; let d = 0;
      d += (soft < 1 ? 0 : form.stage === 'adult' ? 4.6 : 3.6) * gauss(ax, 6.2) * gauss((y - (chin - 0.026)) / MM, 7.5) * fr;                               // 喉結
      const t = clamp((y - pit) / (chin + 0.02 - pit)), mx = lerp(9, 46, t); d += 1.5 * soft * gauss(ax - mx, 5.5) * smooth(-0.02, 0.12, t) * (1 - smooth(0.7, 1, t)) * fr;   // 胸鎖乳突肌
      d -= 3.4 * soft * gauss(ax, 7) * gauss((y - pit) / MM, 7) * fr;                                                                                 // 胸骨上窩
      d += 2.8 * soft * gauss((y - (pit - 0.004 + 0.10 * Math.max(0, ax - 12) * MM)) / MM, 4.8) * smooth(8, 18, ax) * (1 - smooth(95, 125, ax)) * fr * q; // 鎖骨
      d += 9 * Math.pow(up, 1.5) * (0.7 + 0.3 * sx) * lerp(0.08, 1, smooth(-0.75, 0.05, Math.cos(th)));                                                                                          // 上緣外擴，接進下顎底
      px += h.n[0] * d * MM; pz += h.n[2] * d * MM; void a;
      if (probe) { let f = 1; while (f > 0.4 && anat.headSDF([px * f, y, -0.012 + (pz + 0.012) * f]) > -0.002) f -= 0.04; tuck[i] = f; continue; }
      if (tuck[i] < 1) { const f = lerp(1, tuck[i], smooth(0.15, 1, up)); px *= f; pz = -0.012 + (pz + 0.012) * f; }
      const s = 1 - 0.50 * smooth(chin - 0.030, chin - 0.002, y) * (0.55 + 0.45 * Math.max(0, Math.cos(th)));
      const P = [px, y - DY, pz]; (neckP[k] ||= [])[i] = P; rows[k].push(addX({ pos: () => P, col: white, ol: 0.9 * smooth(bot, bot + 0.02, y), sh: s, face: -1, auto: true, neck: true }));
    } }
    for (let k = 0; k < nv; k++) for (let i = 0; i < nu; i++) { const m = (i + 1) % nu; idx.push(rows[k][i], rows[k][m], rows[k + 1][i], rows[k][m], rows[k + 1][m], rows[k + 1][i]); }
  }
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