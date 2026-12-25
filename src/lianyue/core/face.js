// 臉的雕塑場（給 parts/head_kit.js 與拉點用）：由臉型規格算出表面 z = F(x, y)。純函式、沒有模組狀態，多張臉可同時存在。
// 全部在「頭部座標」：眼高固定 1.5250，與漣月相同；實際身高的位移由 form.headDy 處理。規格欄位見 forms/face_men.js。
export const MM = 0.001;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s));

/* ───────── 曲線工具 ───────── */
/** 自然三次樣條（C2）。t: 遞增參數；rows: 各點向量 */
export function spline(t, rows) {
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
export function mono(pts) {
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
export function path2(pts) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.sqrt(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])));
  const s = spline(L, pts); return (t) => s(clamp(t) * L[L.length - 1]);
}

/** 規格 → { SECTQ, sect, faceZ, surf, secZ, bumps, UP, LO, EYE, MY, … } */
export function makeFace(SP) {
  const EYE = { x: SP.eye.x, y: 1.5250 }, MY = SP.mouth.y, N0 = SP.nose, SECT = SP.sect.map((r) => r.slice());
  // 顱頂：由最寬處往上收圓
  { const [y0, w0, zf, zc, zb] = SECT.at(-1), c0 = (zf + zb) / 2; void zc; for (const a of [22, 44, 64, 79, 90]) { const r = a * Math.PI / 180, c = a === 90 ? 0 : Math.cos(r); SECT.push([y0 + SP.crown * Math.sin(r), w0 * c, c0 + (zf - c0) * c, c0, c0 + (zb - c0) * c]); } }
  const flip = (r) => [r[0], -r[1], r[4], r[3], r[2]], n = SECT.length, all = [flip(SECT[2]), flip(SECT[1]), ...SECT, flip(SECT[n - 2]), flip(SECT[n - 3])], q = [0];
  for (let i = 1; i < all.length; i++) q.push(q[i - 1] + Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1], all[i][2] - all[i - 1][2]));
  const q0 = q[2], q1 = q[2 + n - 1], f = spline(q, all), N = 3000, lut = new Float64Array(N + 1), y0 = SECT[0][0], y1 = SECT[n - 1][0];
  { const ys = []; for (let k = 0; k <= 6000; k++) ys.push(f(lerp(q0, q1, k / 6000))[0]); let k = 0; for (let i = 0; i <= N; i++) { const y = lerp(y0, y1, i / N); while (k < 6000 && ys[k + 1] < y) k++; const m = Math.min(k + 1, 6000); lut[i] = lerp(lerp(q0, q1, k / 6000), lerp(q0, q1, m / 6000), ys[m] > ys[k] ? clamp((y - ys[k]) / (ys[m] - ys[k])) : 0); } }
  const ofY = (y) => { const s = clamp((y - y0) / (y1 - y0)) * N, i = Math.min(N - 1, Math.floor(s)); return lerp(lut[i], lut[i + 1], s - i); }, sect = (y) => f(ofY(y));
  const NOSE = mono(N0.profile), NOSEW = mono(N0.width), MUZ = mono(SP.mouth.muzzle), [yb, yt] = [N0.profile[0][0], N0.profile.at(-1)[0]], S = SP.shape;
  /** 正面高度場上的雕塑起伏（加在 z，輸入公尺、輸出公尺） */
  function bumps(x, y) {
    const ax = Math.abs(x) / MM, mm = (h) => (y - h) / MM; let z = 0;
    if (y > yb && y < yt && ax < 26) { z += N0.h * NOSE(y) * Math.exp(-Math.pow(ax / (NOSEW(y) * 1.35), N0.pow ?? 1.75)); }
    if (N0.wing) z += N0.wing * gauss(ax - (N0.wingX ?? 7.2), 2.5) * gauss(mm(N0.profile[0][0] + 0.0062), 3.4); // 鼻翼
    z += MUZ(y) * gauss(ax, SP.mouth.muzzleW ?? 10.5);
    z += S.apple * gauss(ax - 43, 13) * gauss(mm(1.4985), 11) - S.inner * gauss(ax - 19, 7.5) * gauss(mm(1.530), 8) - S.socket * gauss(ax - 42, 17) * gauss(mm(1.527), 13) + S.zygoma * gauss(ax - 65, 7) * gauss(mm(1.522), 12);
    if (S.brow) z += S.brow * (gauss(ax - 26, 15) * gauss(mm(S.browY ?? 1.5455), 5.2) + 0.45 * gauss(ax, 11) * gauss(mm(1.5440), 7)); // 眉骨
    if (S.nasion) z -= S.nasion * gauss(ax, 7.5) * gauss(mm(1.5335), 5.2);                                         // 鼻根凹：側面眉與鼻之間的轉折
    if (S.fore) z += S.fore * gauss(ax, 34) * gauss(mm(1.5730), 13);                                              // 額頭微隆
    if (S.hollow) z -= S.hollow * gauss(ax - 49, 9) * gauss(mm(1.4870), 11);                                      // 顴下收
    if (S.chin) z += S.chin * gauss(ax, S.chinW ?? 10) * gauss(mm(SP.sect[0][0] + 0.0095), 5.5) - (S.groove ?? 0.55 * S.chin) * gauss(ax, 13) * gauss(mm(MY - 0.0125), 3.6); // 頦與唇下溝
    if (S.jaw) z += S.jaw * gauss(ax - 46, 7) * gauss(mm(1.4625), 8);                                             // 下顎線
    // 長者才寫的三項：法令外側的頰隆、下瞼的眼袋、下顎線鬆下來的垂肉
    if (S.naso) { const t = (ax - 13) / 13, yl = lerp(0.004, -0.024, t); z += S.naso * gauss(mm(1.4945 + yl) - 5, 6) * smooth(-0.15, 0.25, t) * (1 - smooth(1.2, 2.0, t)); }
    if (S.bagz) z += S.bagz * gauss(ax - 40, 11) * gauss(mm(1.5120), 2.6);
    if (S.jowl) z += S.jowl * gauss(ax - 38, 9) * gauss(mm(MY - 0.012), 8);
    return z * MM;
  }
  const SECN = mono(SP.square || [[1.445, 1.95], [1.470, 2.25], [1.500, 2.75], [1.5250, 3.0], [1.5450, 2.75], [1.572, 2.25], [1.600, 2.1]]);
  const secZ = (X, y) => { const n = SECN(y); return Math.pow(Math.max(0, 1 - Math.pow(Math.min(Math.abs(X), 1), n)), 1 / Math.max(2, n)); };
  const faceZ = (x, y) => { const [, w, zf, zc] = sect(y); return zc + (zf - zc) * secZ(x / w, y) + bumps(x, y); };
  const surf = (X, y, back, s = sect(y)) => { const [, w, zf, zc, zb] = s; return back ? [X * w, y, zc + (zb - zc) * Math.sqrt(Math.max(0, 1 - X * X))] : [X * w, y, zc + (zf - zc) * secZ(X, y) + bumps(X * w, y)]; };
  return { SP, SECT, SECTQ: { f, q0, q1, ofY }, sect, bumps, secZ, faceZ, surf, EYE, MY, UP: mono(SP.eye.up), LO: mono(SP.eye.lo), chinY: y0, topY: y1 };
}
/** 臉上的五官拉點（頭部座標）：x、y 由規格的五官位置推得，z 落在表面上 */
export function faceHandles(F) {
  const { SP, EYE, MY, UP, LO, faceZ } = F, e = (x, y) => [EYE.x + x * MM, EYE.y + y * MM], b = SP.brow.path, tip = SP.nose.profile.reduce((a, r) => (r[1] > a[1] ? r : a))[0], y0 = F.chinY, side = (y) => { const [, w] = F.sect(y); return [w * 0.94, y]; };
  const A = { eye: e(0, 0), eyeIn: e(-18.2, -1.4), eyeOut: e(21, 3), lidUp: e(-1, UP(-1)), lidTail: e(14, UP(14)), lidLo: e(0, LO(0)), crease: e(4, UP(4) + (SP.eye.crease ?? 5)), lashTip: e(26, UP(18) + 1.5), browIn: e(b[0][0] + 2, b[0][1]), browMid: e(...b[Math.floor(b.length / 2)]), browOut: e(b.at(-1)[0] - 2, b.at(-1)[1] + 1),
    mouth: [0, MY], mouthC: [SP.mouth.w * MM, MY + 0.001], lipUp: [0, MY + 0.003], lipLo: [0, MY - 0.005], noseTip: [0, tip], noseBr: [0, tip + 0.017], noseW: [0.0072, tip - 0.0055], cheek: side(1.497), jaw: side(1.4625), chin: [0, y0 + 0.004], temple: side(1.565) };
  return Object.fromEntries(Object.entries(A).map(([k, [x, y]]) => [k, [x, y, faceZ(x, y)]]));
}
