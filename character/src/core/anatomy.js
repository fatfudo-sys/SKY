// 單一真相來源：身體尺寸。單位公尺，Y 朝上，角色面向 +Z，角色左手 = +X（正視圖右側）。
// 由設定圖量測：正視 X=(px-351)/600, Y=(1412-py)/600；側視 Z=(785-px)/600；背視 X=-(px-1251)/600
// 手臂比設定圖加長約 20%（原圖 T-pose 手臂過短，放下時不自然）。
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// 平滑查表（Catmull-Rom，非均勻以 key 為參數）
function table(rows) {
  const n = rows.length, m = rows[0].length;
  return (k) => {
    if (k <= rows[0][0]) return rows[0].slice(1);
    if (k >= rows[n - 1][0]) return rows[n - 1].slice(1);
    let i = 0; while (rows[i + 1][0] < k) i++;
    const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(n - 1, i + 2)];
    const h = c[0] - b[0], t = (k - b[0]) / h, out = [];
    for (let j = 1; j < m; j++) {
      const m0 = (c[j] - a[j]) / (c[0] - a[0] || 1) * h, m1 = (d[j] - b[j]) / (d[0] - b[0] || 1) * h, t2 = t * t, t3 = t2 * t;
      out.push((2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[j] + (t3 - t2) * m1);
    }
    return out;
  };
}
// 軀幹橫斷面：[y, 半寬 w, 前緣 zf, 後緣 zb]
export const torsoAt = table([
  [0.78, 0.095, 0.050, -0.060], [0.84, 0.122, 0.074, -0.074], [0.92, 0.134, 0.084, -0.086], [1.00, 0.118, 0.086, -0.074],
  [1.06, 0.102, 0.086, -0.060], [1.11, 0.094, 0.084, -0.052], [1.16, 0.095, 0.084, -0.052], [1.21, 0.102, 0.086, -0.058],
  [1.26, 0.111, 0.088, -0.066], [1.31, 0.117, 0.080, -0.071], [1.345, 0.112, 0.060, -0.068], [1.375, 0.088, 0.038, -0.060], [1.40, 0.052, 0.024, -0.050], [1.42, 0.034, 0.018, -0.044],
]);
// 腿（+X 側）：[y, cx, cz, rx, rz]
export const legAt = table([
  [0.05, 0.063, -0.034, 0.020, 0.024], [0.11, 0.063, -0.034, 0.0235, 0.027], [0.20, 0.064, -0.034, 0.027, 0.030], [0.32, 0.066, -0.032, 0.037, 0.041],
  [0.42, 0.067, -0.028, 0.0425, 0.048], [0.50, 0.068, -0.020, 0.040, 0.043], [0.56, 0.069, -0.012, 0.0405, 0.044],
  [0.62, 0.070, -0.008, 0.045, 0.049], [0.72, 0.072, 0.000, 0.056, 0.061], [0.82, 0.070, 0.002, 0.066, 0.071], [0.90, 0.062, 0.000, 0.066, 0.074], [0.96, 0.054, 0.002, 0.050, 0.060], [1.02, 0.046, 0.006, 0.026, 0.034],
]);
// 手臂（+X 側）：[x, cy, cz, ry, rz]
export const armAt = table([
  [0.09, 1.337, -0.020, 0.044, 0.042], [0.125, 1.338, -0.020, 0.043, 0.041], [0.17, 1.337, -0.020, 0.0365, 0.036], [0.23, 1.334, -0.020, 0.0325, 0.033],
  [0.30, 1.331, -0.020, 0.0275, 0.029], [0.335, 1.329, -0.020, 0.0265, 0.028], [0.385, 1.327, -0.019, 0.0275, 0.028], [0.44, 1.324, -0.018, 0.0235, 0.024], [0.50, 1.321, -0.018, 0.0170, 0.0205],
]);
const ell = (x, y, a, b) => { const k = Math.hypot(x / a, y / b); return (k - 1) * Math.min(a, b); };
const ellipsoid = (p, c, r) => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2]; const k = Math.hypot(x, y, z); return (k - 1) * Math.min(r[0], r[1], r[2]); };
export const JOINTS = {
  hips: [0, 0.94, 0], spine: [0, 1.05, 0.008], chest: [0, 1.17, 0.008], neck: [0, 1.395, -0.016], head: [0, 1.462, -0.010], headTop: [0, 1.69, -0.012],
  L_shoulder: [0.035, 1.355, -0.018], L_upperArm: [0.125, 1.338, -0.020], L_forearm: [0.335, 1.329, -0.020], L_hand: [0.50, 1.321, -0.018], L_handEnd: [0.64, 1.314, -0.012],
  L_thigh: [0.066, 0.875, 0.0], L_calf: [0.069, 0.56, -0.012], L_foot: [0.063, 0.105, -0.034], L_toe: [0.063, 0.028, 0.050], L_toeEnd: [0.063, 0.020, 0.115],
};
export const HEAD = { c: [0, 1.585, -0.012], r: [0.083, 0.100, 0.096], chin: [0, 1.437, 0.068], eyeY: 1.527, eyeX: 0.040, noseTip: [0, 1.495, 0.099], mouth: [0, 1.470, 0.084], browY: 1.550, hairlineY: 1.610, earY: 1.512, earX: 0.072, earZ: -0.012 };

export function torsoSDF(p) {
  const y = clamp(p[1], 0.78, 1.42), [w, zf, zb] = torsoAt(y), zc = (zf + zb) / 2, h = (zf - zb) / 2;
  let d = ell(p[0], p[2] - zc, w, h);
  if (p[1] < 0.78) d = Math.hypot(Math.max(d, 0), 0.78 - p[1]); if (p[1] > 1.42) d = Math.hypot(Math.max(d, 0), p[1] - 1.42);
  const ax = Math.abs(p[0]);
  // 胸部輪廓（衣料包覆後的柔和起伏）
  d = smin(d, ellipsoid([ax, p[1], p[2]], [0.050, 1.248, 0.066], [0.052, 0.052, 0.050]), 0.045);
  return d;
}
export function neckSDF(p) {
  const y = clamp(p[1], 1.36, 1.50), t = (y - 1.36) / 0.14, d = ell(p[0], p[2] - lerp(-0.018, -0.004, t), 0.0315, 0.0325);
  return p[1] === y ? d : Math.hypot(Math.max(d, 0), p[1] - y);
}
export function armSDF(p) {
  const ax = Math.abs(p[0]), x = clamp(ax, 0.09, 0.50), [cy, cz, ry, rz] = armAt(x); let d = ell(p[1] - cy, p[2] - cz, ry, rz);
  if (ax !== x) d = Math.hypot(Math.max(d, 0), ax - x); return d;
}
export function legSDF(p) {
  const ax = Math.abs(p[0]), y = clamp(p[1], 0.05, 1.02), [cx, cz, rx, rz] = legAt(y); let d = ell(ax - cx, p[2] - cz, rx, rz);
  if (p[1] !== y) d = Math.hypot(Math.max(d, 0), p[1] - y); return d;
}
/** 頭部近似（頭髮/頭飾貼合用；正式臉型由 parts/head.js 決定且必須大致落在此形體內外 3mm） */
export function headSDF(p) {
  let d = ellipsoid(p, HEAD.c, HEAD.r);
  d = smin(d, ellipsoid(p, [0, 1.507, 0.022], [0.066, 0.068, 0.068]), 0.03);
  d = smin(d, ellipsoid(p, [0, 1.456, 0.052], [0.026, 0.021, 0.024]), 0.045);
  return d;
}
/** 身體（不含頭與手掌）。負值 = 體內 */
export function bodySDF(p) { let d = smin(torsoSDF(p), armSDF(p), 0.035); d = smin(d, neckSDF(p), 0.03); return smin(d, legSDF(p), 0.028); }
export function grad(f, p, e = 6e-4) {
  const g = [0, 1, 2].map((i) => { const a = p.slice(), b = p.slice(); a[i] += e; b[i] -= e; return (f(a) - f(b)) / (2 * e); });
  const l = Math.hypot(...g) || 1; return { n: g.map((v) => v / l), l };
}
/** 把點沿梯度推到 f = offset 的等值面（衣物貼身用）。回傳 {p, n} */
export function project(p, offset = 0, f = bodySDF, it = 8) {
  p = p.slice(); let g;
  for (let i = 0; i < it; i++) { g = grad(f, p); const d = clamp((f(p) - offset) / Math.max(g.l, 0.35), -0.03, 0.03); p = p.map((v, k) => v - g.n[k] * d); if (Math.abs(d) < 1e-5) break; }
  return { p, n: grad(f, p).n };
}
/** 沿方向 d 從 o 射線打到 f=offset 表面；用於「從正/背視圖 (x,y) 找出 3D 點」。未命中回傳 null */
export function hit(o, d, offset = 0, f = bodySDF, max = 1) {
  let t = 0; for (let i = 0; i < 220 && t < max; i++) { const p = o.map((v, k) => v + d[k] * t), s = f(p) - offset; if (s < 2e-5) { const q = project(p, offset, f, 3); return q; } t += Math.max(s * 0.55, 2e-4); } return null;
}
export const hitFront = (x, y, offset = 0, f = bodySDF) => hit([x, y, 0.35], [0, 0, -1], offset, f, 0.7);
export const hitBack = (x, y, offset = 0, f = bodySDF) => hit([x, y, -0.35], [0, 0, 1], offset, f, 0.7);
/** 圍繞軀幹/腿的極座標取點：從 (0,y,zc) 往 theta 方向射出的表面。theta=0 為正前 +Z，theta>0 轉向 +X */
export function around(y, theta, offset = 0, f = bodySDF, cx = 0, cz = null) {
  if (cz === null) { const [, a, b] = torsoAt(clamp(y, 0.78, 1.42)); cz = (a + b) / 2; }
  const d = [-Math.sin(theta), 0, -Math.cos(theta)]; return hit([cx - d[0] * 0.34, y, cz - d[2] * 0.34], d, offset, f, 0.34);
}

/** 身體與貼身衣物共用的蒙皮權重：同一點 → 同權重，衣服才不會穿模。回傳 [[bone, w]...]（總和 1） */
export function bodyWeights(p) {
  const [x, y, z] = p, ax = Math.abs(x), S = x >= 0 ? 'L_' : 'R_', out = {};
  const add = (b, w) => { if (w > 1e-4) out[b] = (out[b] || 0) + w; };
  // 手臂
  const armRegion = smooth(1.24, 1.30, y);
  const kArm = armRegion * smooth(0.088, 0.150, ax + (y - 1.338) * 0.10);
  if (kArm > 0) {
    const e = smooth(0.310, 0.360, ax), h = smooth(0.487, 0.513, ax);
    add(S + 'upperArm', kArm * (1 - e)); add(S + 'forearm', kArm * e * (1 - h)); add(S + 'hand', kArm * e * h);
  }
  const rest = 1 - kArm;
  // 腿
  const kLeg = smooth(0.925, 0.815, y);
  if (kLeg > 0) {
    const l = smooth(-0.018, 0.018, x) ; const kn = smooth(0.605, 0.515, y), an = smooth(0.135, 0.085, y), to = smooth(0.035, 0.062, z) * smooth(0.10, 0.06, y);
    for (const [s, w] of [['L_', l], ['R_', 1 - l]]) { const k = rest * kLeg * w; add(s + 'thigh', k * (1 - kn)); add(s + 'calf', k * kn * (1 - an)); add(s + 'foot', k * kn * an * (1 - to)); add(s + 'toe', k * kn * an * to); }
  }
  const r2 = rest * (1 - kLeg);
  const a = smooth(0.98, 1.09, y), b = smooth(1.11, 1.22, y), n = smooth(1.385, 1.425, y) * smooth(0.075, 0.045, ax), hd = smooth(1.442, 1.478, y);
  const cl = b * smooth(0.045, 0.10, ax) * smooth(1.29, 1.36, y) * (1 - n) * 0.75;
  add('hips', r2 * (1 - a)); add('spine', r2 * a * (1 - b)); add('chest', r2 * a * b * (1 - n) * (1 - cl)); add(S + 'shoulder', r2 * a * b * (1 - n) * cl); add('neck', r2 * a * b * n * (1 - hd)); add('head', r2 * a * b * n * hd);
  let arr = Object.entries(out).sort((u, v) => v[1] - u[1]).slice(0, 4); const s = arr.reduce((q, v) => q + v[1], 0) || 1; return arr.map(([k, w]) => [k, w / s]);
}
