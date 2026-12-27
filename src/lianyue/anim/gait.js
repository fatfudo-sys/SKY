// 走與跑的腳步產生器（全部體格共用）＋姿勢程序層的小工具。
// 想法：著地的腳釘在地上往後走，膝蓋的角度由「骨盆到腳踝的距離」自然得出；騰空的腳反過來，先決定膝蓋與腿的擺角，再求腳踝在哪裡。
// 兩段在離地與著地那一刻位置、速度都相接，所以不會鎖膝、不會刮地。長度都以漣月的腿長為單位（ctx.solver 換算）。
import { SLOTS, footPivot } from './ik.js';
const { sin, cos, PI, max, min, sqrt, acos, atan2, exp, log } = Math, TAU = PI * 2;
export const clamp01 = (x) => min(1, max(0, x)), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = clamp01((x - a) / (b - a)); return x * x * (3 - 2 * x); }, wrap1 = (x) => x - Math.floor(x);
export const add = (P, k, ...v) => { const o = SLOTS[k][0]; for (let i = 0; i < v.length; i++) P[o + i] += v[i]; }, set = (P, k, ...v) => { const o = SLOTS[k][0]; for (let i = 0; i < v.length; i++) P[o + i] = v[i]; };
/** 緩慢、不重複的有機擺動 */
export const drift = (t, s = 0) => 0.6 * sin(t * 0.61 + s) + 0.4 * sin(t * 1.07 + s * 2.3);
/** 可重現的亂數 0..1 */
export const hash = (n) => wrap1(sin(n * 127.1 + 11.7) * 43758.5453);
/** 把一個姿勢以權重 w 疊到 P 上（四元數取最短路徑） */
export const overlay = (P, flat, w) => { if (w <= 0) return; for (const [k, o, v] of flat) { let g = 1; if (k.endsWith('.hq')) { let d = 0; for (let i = 0; i < 4; i++) d += P[o + i] * v[i]; g = d < 0 ? -1 : 1; } for (let i = 0; i < v.length; i++) P[o + i] += (v[i] * g - P[o + i]) * w; } };

/** 這副身體的腿：各段長、髖到踝的靜止向量、鞋底（漣月腿長的單位） */
export function legsOf(c) {
  const s = c.solver; if (!s) return HER; if (s.dims) return s.dims; const J = s.J, F = s.F, k = F ? F.legK : 1, f = F ? F.foot : null, q = (v) => [v.x / k, v.y / k, v.z / k], h = q(J.L_thigh), a = q(J.L_foot), p = q(J.hips);
  return (s.dims = { t: s.l.t / k, c: s.l.c / k, R: [a[0] - h[0], a[1] - h[1], a[2] - h[2]], O: [h[0] - p[0], h[1] - p[1], h[2] - p[2]], ay: a[1], ball: f ? (f.ballZ - f.ankleZ) / k : 0.086, heel: f ? (f.heelZ - f.ankleZ) / k : -0.062, tip: (J.L_toe.z - J.L_foot.z) / k + 0.065, toeY: J.L_toe.y / k, pivot: F ? (x) => { const [y, z] = F.pivot(x); return [y / k, z / k]; } : footPivot });
}
const HER = { t: 0.315, c: 0.456, R: [-0.003, -0.770, -0.034], O: [0.066, -0.065, 0], ay: 0.105, ball: 0.086, heel: -0.062, tip: 0.17, toeY: 0.03, pivot: footPivot };
/** 膝屈 k（弧度）↔ 髖踝距離 */
export const span = (B, k) => sqrt(B.t * B.t + B.c * B.c + 2 * B.t * B.c * cos(k)), bendOf = (B, l) => acos(min(1, max(-1, (l * l - B.t * B.t - B.c * B.c) / (2 * B.t * B.c))));
/** 骨盆歪、轉之後，髖關節比靜止時偏了多少（歐拉 YXZ，同 ik.js） */
export function hipShift(B, S, r, o) { const x = B.O[0] * (S === 'L' ? 1 : -1), y = B.O[1], z = B.O[2], cz = cos(r[2]), sz = sin(r[2]), cx = cos(r[0]), sx = sin(r[0]), cy = cos(r[1]), sy = sin(r[1]), x1 = x * cz - y * sz, y1 = x * sz + y * cz, y2 = y1 * cx - z * sx, z2 = y1 * sx + z * cx; o[0] = x1 * cy + z2 * sy - x; o[1] = y2 - y; o[2] = -x1 * sy + z2 * cy - z; return o; }
/** 寫入一隻腳：A＝踝的實際位移，a＝俯角（把鞋跟高度的差扣掉，ik.js 會再補回） */
export function putFoot(P, B, S, x, y, z, a, yaw, toe) { const [py, pz] = B.pivot(a), [hy, hz] = footPivot(a); set(P, `${S}.foot`, x, y - py + hy, z - pz + hz); set(P, `${S}.fr`, a, yaw, 0); set(P, `${S}.toe`, toe); }
/** 走跑時關節本來就不會打直，腿長不必再收軟；animator 給有 gait 的片段 .045，會讓腳搆不到地 */
export const firm = (c) => { if (c.solver) c.solver.soft += (0.003 - c.solver.soft) * 0.5; };

const herm = (a, b, ma, mb, x) => { const x2 = x * x, x3 = x2 * x; return (2 * x3 - 3 * x2 + 1) * a + (x3 - 2 * x2 + x) * ma + (3 * x2 - 2 * x3) * b + (x3 - x2) * mb; };
const h0 = [0, 0, 0], r0 = [0, 0, 0], A0 = [0, 0, 0];
/**
 * 一步的規格 G：
 *   st 著地比例、D 著地期身體走過的距離、z0 著地期中點在骨盆前後多少、x 腳印橫向、yaw 腳尖外開
 *   strike 著地勾腳角、flat 放平時刻（著地期比例）、rise 腳跟開始抬、heel 離地時踮腳角、pow 抬跟的曲線
 *   k0 著地時的膝角、kp 擺動期最大膝角、tp 它在擺動期的哪裡、amid 擺動中途的腳掌角、clear 擺動中鞋底至少離地、arc 擺動時往外繞
 *   sway roll yawP pitch 骨盆：左右移、傾、轉、前傾；bob 起伏、low 最低點在週期哪裡、hz 前後位置、sag 再低一點
 */
export function pelvis(G, f, o, r) { const c = f * TAU; o[0] = G.sway * sin(c - 0.30); o[1] = -0.5 * G.bob * cos(2 * (c - G.low * TAU)); o[2] = G.hz + (G.surge || 0) * sin(2 * (c - G.low * TAU)); r[0] = G.pitch; r[1] = -G.yawP * cos(c - (G.yl || 0)); r[2] = G.roll * sin(c + 0.10); }
function plantAt(B, G, s, o) { // 著地期 s 0..1：回傳俯角，o＝踝位移
  const a = s < G.flat ? -G.strike * (1 - sm(0, G.flat, s)) : s > G.rise ? G.heel * Math.pow((s - G.rise) / (1 - G.rise), G.pow) : 0, [y, z] = B.pivot(a); o[0] = G.x; o[1] = y + (a > 0 ? max(0, (B.ay - B.toeY) * cos(a) + (B.tip - 0.065) * sin(a) + B.toeY - B.ay - y - 0.002) : 0); /* 趾關節在前掌之前，踮高時整隻腳略抬，腳尖才不會插進地裡 */ o[2] = (0.5 - s) * G.D + G.z0 + z; return a;
}
/** φ 時（該腳的相位）髖到踝的距離與前後擺角；y0＝骨盆高度基準 */
function polar(B, G, S, f, s, y0, out) {
  const g = S === 'L' ? 1 : -1; pelvis(G, S === 'L' ? f : f + 0.5, h0, r0); const hx = h0[0] * g, hy = h0[1] + y0, hz = h0[2]; hipShift(B, S, r0, h0); const a = plantAt(B, G, s, A0), x = B.R[0] + A0[0] - hx - h0[0] * g, y = B.R[1] + A0[1] - hy - h0[1], z = B.R[2] + A0[2] - hz - h0[2];
  out.x = x; out.k = bendOf(B, sqrt(x * x + y * y + z * z)); out.th = atan2(z, -y); out.a = a; return out;
}
const p0 = {}, p1 = {}, p2 = {}, p3 = {}, EPS = 0.004;
export function footAt(B, G, S, f, y0, out) {
  const g = S === 'L' ? 1 : -1; if (f < G.st) { const s = f / G.st, a = plantAt(B, G, s, A0); out.a = a; out.x = A0[0]; out.y = A0[1]; out.z = A0[2]; out.toe = a > 0 ? -a : 0; out.plant = 1; return out; }
  const w = 1 - G.st, u = (f - G.st) / w; polar(B, G, S, G.st, 1, y0, p1); polar(B, G, S, G.st - EPS, 1 - EPS / G.st, y0, p0); polar(B, G, S, 0, 0, y0, p2); polar(B, G, S, EPS, EPS / G.st, y0, p3);
  const q = w / EPS, th = herm(p1.th, p2.th, (p1.th - p0.th) * q, (p3.th - p2.th) * q, u), kp = G.kp, k = u < G.tp ? herm(p1.k, kp, min(max((p1.k - p0.k) * q * G.tp, -1.5 * p1.k), 3 * (kp - p1.k)), 0, u / G.tp) : herm(kp, p2.k, 0, min((p3.k - p2.k) * q * (1 - G.tp), G.k0 * 0.8), (u - G.tp) / (1 - G.tp));
  const am = G.amid, t1 = 0.52, a = u < t1 ? herm(p1.a, am, min((p1.a - p0.a) * q * t1, 1.2), -(p1.a - am) * 0.9, u / t1) : herm(am, p2.a, -(p1.a - am) * 0.9 * (1 - t1) / t1, (p3.a - p2.a) * q * (1 - t1), (u - t1) / (1 - t1));
  pelvis(G, S === 'L' ? f : f + 0.5, h0, r0); const hx = h0[0] * g, hy = h0[1] + y0, hz = h0[2]; hipShift(B, S, r0, h0); const x = lerp(p1.x, p2.x, u), L = span(B, k), v = sqrt(max(0.01, L * L - x * x));
  out.x = G.x + (G.arc || 0) * sin(PI * u) ** 2; out.y = -v * cos(th) + hy + h0[1] - B.R[1]; out.z = v * sin(th) + hz + h0[2] - B.R[2]; out.a = a; const rel = 1 - sm(0, 0.45, u); out.toe = -max(0, a) * rel;
  // 鞋底離地：腳跟、前掌、腳尖取最低，太低就柔和地抬
  const ca = cos(a), sa = sin(a), ay = out.y + B.ay, y1 = ay - B.ay * ca - B.heel * sa, y2 = ay - B.ay * ca - B.ball * sa, tl = ay - (B.ay - B.toeY) * ca - (B.tip - 0.065) * sa, ta = a + out.toe, y3 = tl - B.toeY * cos(ta) - 0.065 * sin(ta), lo = min(y1, y2, y3), d = (G.clear * min(1, u * 12, (1 - u) * 9) - lo) / 0.004;
  out.low = lo; out.y += 0.004 * (d > 30 ? d : log(1 + exp(d))) * sm(0, 0.05, u) * (1 - sm(0.95, 1, u)); out.plant = 0; return out;
}
/** 骨盆高度：讓前腳著地時膝蓋正好是 k0。步幅大自然就低 */
export function height(B, G) { pelvis(G, 0, h0, r0); const x0 = h0[0], y0 = h0[1], z0 = h0[2]; hipShift(B, 'L', r0, h0); plantAt(B, G, 0, A0); const L = span(B, G.k0), x = B.R[0] + A0[0] - x0 - h0[0], z = B.R[2] + A0[2] - z0 - h0[2]; return B.R[1] + A0[1] - h0[1] - y0 + sqrt(max(0.01, L * L - x * x - z * z)); }
const F1 = {};
/** 寫入骨盆與兩腳。ctx.plant（可省略）記下哪隻腳此刻該踩著不動 */
export function step(P, c, G) {
  const B = legsOf(c), y = height(B, G), h = [0, 0, 0], r = [0, 0, 0]; firm(c); pelvis(G, c.phase, h, r); set(P, 'hip', h[0], h[1] + y, h[2]); set(P, 'hipR', r[0], r[1], r[2]);
  for (const [i, S] of [[0, 'L'], [1, 'R']]) { const f = wrap1(c.phase + i * 0.5), o = footAt(B, G, S, f, y, F1); putFoot(P, B, S, o.x, o.y, o.z, o.a, G.yaw, o.toe); set(P, `${S}.knee`, G.kx ?? 0.04, 0, 1); if (c.plant) c.plant[i] = f < G.st ? 1 - sm(G.st * 0.93, G.st, f) : 0; }
}
/** 手臂擺動：上臂、前臂、手各繞肩軸往前轉（弧度，正＝往前）。手由 IK 帶著的（拿東西）不轉 */
export function swing(P, S, u, f, h) {
  const o = SLOTS[`${S}.u`][0], q = SLOTS[`${S}.f`][0], w = SLOTS[`${S}.hq`][0], k = 1 - clamp01(P[SLOTS[`${S}.ik`][0]]); for (const [i, a] of [[o, u], [q, f]]) { const y = P[i + 1], z = P[i + 2], c = cos(a), s = sin(a); P[i + 1] = y * c + z * s; P[i + 2] = z * c - y * s; }
  h *= -0.5 * k; const s = sin(h), n = cos(h), x = P[w], y = P[w + 1], z = P[w + 2], v = P[w + 3]; P[w] = n * x + s * v; P[w + 1] = n * y - s * z; P[w + 2] = n * z + s * y; P[w + 3] = n * v - s * x;
}

// ───────────────────────── 走、跑的規格 ─────────────────────────
// 數值由一般步態的膝角曲線擬合（著地 5–8 度、承重約 18、單腳中約 5、離地約 35、擺動約 60；慢跑 15／50／20／97），兩種腿的比例都試過。step：一步多長（漣月腿長的單位）
/** 走。W：各體格的樣子（腳印橫向 x、腳尖 yaw、骨盆 sway roll yawP pitch） */
export const walkSpec = (step, W) => { const q = min(0.16, max(-0.22, step - 0.62)), st = 0.535; return { st, D: 2 * step * st, z0: -0.040 - 0.074 * q, x: W.x, yaw: W.yaw, strike: 0.24, flat: 0.144, rise: 0.624, heel: 0.733 + 0.63 * q, pow: 3, k0: 0.140, kp: 1.04 + 0.09 * q + (W.kp || 0), tp: 0.275, amid: 0.21, clear: 0.024, sway: W.sway, roll: W.roll, yawP: W.yawP, pitch: W.pitch ?? 0.03, bob: max(0.024, 0.035 + 0.08 * q), low: -0.003, hz: -0.022 }; };
/** 跑。慢跑與疾跑兩組，依步幅混合：慢跑著地久、騰空短；疾跑步幅大、縱躍 */
export const runSpec = (step, W) => {
  const q = min(0.3, max(-0.75, step - 1.36)), g = sm(1.55, 2.25, step), m = (a, b) => lerp(a, b, g), D = m(0.712 + 0.38 * q, 0.716), st = D / (2 * step);
  return { st, D, z0: m(-0.046 + 0.046 * q, -0.042), x: W.x, yaw: W.yaw, strike: 0.20, flat: 0.118, rise: m(0.40 - 0.09 * q, 0.53), heel: m(0.947 + 0.61 * q, 0.97), pow: 1.28, k0: m(0.26, 0.284), kp: m(1.46 + 0.03 * q, 1.68) + (W.kp || 0), tp: m(0.548, 0.621), amid: m(0, 0.05), clear: 0.03, sway: W.sway, roll: W.roll, yawP: W.yawP, pitch: W.pitch, bob: 0.057, low: st / 2 + 0.031, hz: m(0.019, 0.009) };
};
/** 走路的上半身：肩線與骨盆反向、頭穩；手臂由肩垂下，前臂、手逐節慢半拍。a：半幅（弧度）、e：肘多彎多少。步與步之間的強弱緩緩變，只動上身與手，不動腳 */
export function walkBody(P, t, c, W) {
  const u = c.phase * TAU, k = c.k ?? 1, y = W.yawP, s = sin(u + 0.10), n = cos(u - 0.12), v = 1 + 0.08 * drift(t * 1.3, 3);
  add(P, 'spine', 0.005, (y * 0.75 + 0.012) * n, -W.roll * 0.62 * s); add(P, 'chest', 0.007 * cos(2 * u + 0.5), (y * 0.75 + 0.030) * k * n * v, -W.roll * 0.42 * s); add(P, 'neck', 0.004 * drift(t * 0.9, 1), -(y * 0.25 + 0.021) * k * n, W.roll * 0.10 * s); add(P, 'head', -0.007 * cos(2 * u + 0.2) + 0.010 * drift(t * 0.8, 5), -(y * 0.25 + 0.021) * k * n + 0.018 * drift(t * 0.55, 2), W.roll * 0.08 * s);
  for (const [S, e, j] of [['L', -1, 0], ['R', 1, 4]]) { const w = e * cos(u - 0.22), w2 = e * cos(u - 0.60), w3 = e * cos(u - 1.05), a = W.a * k * (1 + 0.10 * drift(t * 0.9, j)); swing(P, S, a * w + 0.012 * drift(t * 0.7, j + 1), a * w2 + W.e * k * (0.5 + 0.5 * w2) * (1 + 0.15 * drift(t * 0.8, j + 2)), a * w3 + W.e * k * (0.5 + 0.5 * w3) + 0.05 * w3); add(P, `${S}.f`, -0.07 * max(0, w2) * k, 0, 0); add(P, `${S}.clav`, 0, 0.03 * w * k); }
}
/** 跑的上半身。g：疾跑程度 0..1（只看真實速度，4.4 公尺／秒時為 0） */
export function runBody(P, t, c, W, g) {
  const f = c.phase, u = f * TAU, k = min(1.1, c.k ?? 1), n = cos(u + 0.10), p = u - (W.low || 0.19) * TAU, b = cos(2 * p), s = sin(u - 0.55), y = W.yawP, v = 1 + 0.06 * drift(t * 1.6, 3), L = W.lean * g;
  add(P, 'spine', 0.015 * b + L * 0.25, (y * 0.7 + 0.02) * n, -W.roll * 0.60 * s); add(P, 'chest', 0.018 * cos(2 * p - 0.6) + L * 0.15, (y * 0.7 + 0.05) * n * v, -W.roll * 0.35 * s); add(P, 'neck', -0.012 * b - L * 0.60, -(y * 0.2 + 0.035) * n, 0); add(P, 'head', -0.018 * cos(2 * p - 0.8) - L * 0.65, -(y * 0.2 + 0.035) * n + 0.012 * drift(t * 0.7, 2), W.roll * 0.2 * s);
  for (const [S, e, j] of [['L', -1, 0], ['R', 1, 4]]) { const w = e * cos(u + 0.55), w2 = e * cos(u + 0.30), w3 = e * cos(u - 0.05), a = W.a * lerp(k, 1.15, g) * (1 + 0.06 * drift(t * 1.2, j)); swing(P, S, a * w, a * w + W.e * w2, a * w + W.e * w3 + 0.10 * w3); add(P, `${S}.u`, 0, 0.012 * b, 0); add(P, `${S}.f`, -0.16 * max(0, w2), 0, 0); add(P, `${S}.clav`, 0.012 * cos(2 * p - 0.5), 0.05 * w); }
}
/** 疾跑程度：RUNTIME 給的真實速度；沒有時由自身尺寸的速度推 */
export const sprintOf = (c) => c.sprint ?? sm(5.2, 7.6, c.speed ?? 4.4 * (c.r ?? 1));
/** 一步多長（漣月腿長的單位） */
export const strideOf = (c, d) => (c.stride ? c.stride / 2 : d);
