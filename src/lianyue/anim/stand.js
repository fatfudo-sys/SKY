// 空手站著：重心真的落在一條腿上，另一膝放鬆；每隔不等的秒數換腿，換好之後才把空出來的腳挪一小步。中間偶爾看一眼、換個手的擺法、做個小動作，也有長長的安靜。
// 全部是（進入站立後的秒數 t、ctx.seed）的純函數：沒有亂數、不存狀態，同一個 seed 每次都一樣。踩著的腳一動不動（換腳那一小步除外），ctx.plant 會說明。
import { SLOTS } from './ik.js';
import { add, set, drift, sm, lerp, hash, clamp01, overlay, legsOf, span, hipShift, putFoot } from './gait.js';
const { sin, PI, floor, sqrt, abs, max, min, log, exp } = Math;
const ease = (x) => { x = clamp01(x); return x * x * x * (x * (6 * x - 15) + 10); };
/** 不等距的時間格：第 i 格從 at(i) 開始；回傳 [i, 已經過了幾秒, 這一格多長]。第一格之前都算第 0 格 */
const beat = (t, T, J, off, H) => { const at = (i) => (i < 1 ? -99 : off + T * (i - 1) + J * (H(i) - 0.5)); let i = max(0, floor((t - off) / T) + 1); if (t < at(i)) i--; else if (t >= at(i + 1)) i++; return [max(0, i), t - at(i), at(i + 1) - at(i)]; };
const body = (flat) => flat.filter(([k]) => k !== 'hipR' && k !== 'spine' && k !== 'hip'); // 骨盆與腰由重心決定，小動作不去搶
const h = [0, 0, 0], r = [0, 0, 0], A = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]];
/**
 * I：x 腳印往外、z [最後, 最前]、yaw [最小, 最大] 放鬆那隻腳落在哪；heel [機率, 弧度] 放鬆的腳跟離地
 *    shift 骨盆移到承重腳上的比例、roll 骨盆傾、turn 骨盆轉、ks／kf 承重與放鬆的膝；T [平均秒數, 離散]
 *    poses 手的擺法（flatten 過，null＝片段本身的）、fid 小動作 [{pose, hold, arc, live}]、fidT、look 張望幅度；first：第一次先站哪隻腳（1 左 −1 右）
 */
export function stand(P, t, c, I) {
  const seed = (c.seed | 0) % 9973, Hs = (n, k) => hash(n * 7.31 + k * 31.7 + seed * 13.17), B = legsOf(c), slow = I.slow || 1, start = (seed ? (hash(seed + 5) < 0.5 ? 1 : -1) : I.first || 1);
  const [i, x, xl] = beat(t, I.T[0], I.T[1], I.T[0] * 0.62, (n) => Hs(n, 1)), side = (n) => (n & 1 ? -start : start), level = (n) => (n > 0 && Hs(n, 2) < 0.16 ? 0.12 : 0.80 + 0.20 * Hs(n, 3)), D = (1.35 + 0.65 * Hs(i, 4)) * slow, u = i ? x / D : 9, w = ease(u), W = lerp(side(i - 1) * level(i - 1), side(i) * level(i), i ? w : 1);
  // 腳：承重的腳留在它上次放鬆時落的地方；剛空出來的腳等重心走了才挪
  const free = side(i) > 0 ? 1 : 0, spot = (n, o) => { o[0] = I.x + 0.022 * Hs(n, 5); o[2] = lerp(I.z[0], I.z[1], Hs(n, 6)); o[3] = 0; o[4] = lerp(I.yaw[0], I.yaw[1], Hs(n, 7)); return o; }, lift = (n) => (Hs(n, 8) < I.heel[0] ? I.heel[1] * (0.6 + 0.4 * Hs(n, 9)) : 0), ds = 0.46 * slow, s = i ? clamp01((x - D * 0.66) / ds) : 1; let plant = 1;
  { const o = spot(i - 1, A[1 - free]); o[1] = 0; o[3] = i ? lift(i - 1) * (1 - sm(0, 0.40, u)) : 0; }
  { const o = A[free], q = spot(i - 2, [0, 0, 0, 0, 0]), e = ease((s - 0.16) / 0.68); spot(i, o); for (const j of [0, 2, 4]) o[j] = lerp(q[j], o[j], e); o[1] = I.step * sin(PI * s) ** 1.3; o[3] = lift(i) * sm(0.7, 1, s) + 0.30 * sin(PI * clamp01(s * 1.25)) ** 2 * (1 - s); if (s > 0 && s < 1) plant = 0; }
  // 骨盆
  const sw = W * 0.5 + 0.5, hs = (S) => abs(B.R[0] + B.O[0]) + A[S][0], sh = clamp01(sw), px = lerp(-hs(1), hs(0), 0.5 + W * I.shift * 0.5), pz = lerp(A[1][2], A[0][2], 0.5 + W * I.shift * 0.42), q = t / slow;
  h[0] = px + 0.0024 * drift(q * 0.9) + 0.0008 * sin(q * 2.9); h[2] = pz * 0.92 + I.hz + 0.0030 * drift(q * 0.8, 1.7); r[0] = I.pitch || 0; r[1] = W * I.turn + 0.006 * drift(q * 0.5, 3); r[2] = W * I.roll + 0.003 * drift(q * 0.7, 5);
  let y = 0; { const k = 0.004; for (const [n, S, g] of [[0, 'L', 1], [1, 'R', -1]]) { const a = A[n], [py, pz2] = B.pivot(a[3]), f = hipShift(B, S, r, [0, 0, 0]), dx = B.R[0] + a[0] - (h[0] + f[0]) * g, dz = B.R[2] + a[2] + pz2 - h[2] - f[2], L = span(B, lerp(I.kf, I.ks, n ? 1 - sh : sh)); y += exp(-(B.R[1] + a[1] * 0.3 + py - f[1] + sqrt(max(0.01, L * L - dx * dx - dz * dz))) / k); } y = -k * log(y); }
  h[1] = y - 0.006 * sin(PI * clamp01(u)); set(P, 'hip', h[0], h[1], h[2]); set(P, 'hipR', r[0], r[1], r[2]);
  for (const [n, S] of [[0, 'L'], [1, 'R']]) { const a = A[n], [py, pz2] = B.pivot(a[3]); putFoot(P, B, S, a[0], a[1] + py, a[2] + pz2, a[3], a[4], -a[3]); set(P, `${S}.knee`, 0.05 + a[4] * 0.75, 0, 1); if (c.plant) c.plant[n] = n === free ? plant : 1; }
  // 上身：肩線反向、頭回正；換腿時肩先動一點
  const dW = (side(i) - side(i - 1)) * 0.5 * sin(PI * clamp01(u * 1.1)) * (i ? 1 : 0), R = I.roll; add(P, 'spine', 0.004 * drift(q * 0.8, 1.7), -W * I.turn * 0.55, -W * R * 0.78 - 0.010 * dW); add(P, 'chest', 0.004 * drift(q * 0.6, 4), -W * I.turn * 0.55, -W * R * 0.52 - 0.012 * dW); add(P, 'neck', 0.010 * drift(q * 0.55, 2), 0, W * R * 0.12); add(P, 'head', 0.012 * drift(q * 0.7, 4), 0.022 * drift(q * 0.37, 1), W * R * (I.tilt ?? 0.25) + 0.010 * drift(q * 0.5, 6));
  for (const [S, g, j] of [['L', 1, 3], ['R', -1, 8]]) { const v = 0.020 * g * dW; add(P, `${S}.u`, v + 0.008 * drift(q, j), 0, 0.012 * drift(q * 0.8, j + 1)); add(P, `${S}.f`, v * 1.3 + 0.006 * drift(q, j + 4), 0, 0.018 * drift(q * 0.8, j + 0.6)); add(P, `${S}.h`, 0, 0, 0.03 * drift(q * 0.8, j + 0.2)); add(P, `${S}.t`, 0.002 * drift(q, j), 0.004 * drift(q * 0.8, j + 2), 0.002 * drift(q, j + 5)); for (let m = 1; m < 5; m++) { const o = SLOTS[`${S}.fin`][0] + m * 3; P[o] += sin(q * 0.8 - m * 0.4 + j) * 0.025; P[o + 1] += sin(q * 0.8 - m * 0.4 - 0.3 + j) * 0.02; } }
  // 手的擺法：二三十秒換一次，兩手一前一後
  const bk = { L: 0, R: 0 }; if (I.poses?.length > 1) { const [n, y1] = beat(t, I.poseT || 27, 14, 15, (m) => Hs(m, 11)), N = I.poses.length, pick = (m) => (m < 1 ? 0 : (pick0(m) + (seed ? floor(Hs(0, 12) * (N - 1)) : 0)) % N) /* 一開始一定是第 0 種（手在身側或身前）：直接從負手開始，前臂會挑錯扭轉的方向 */, pick0 = (m) => (m + (N === 4 && m & 1 && Hs(m, 13) < 0.4 ? 2 : 0)) % N /* 相鄰兩次一定不同 */, a = pick(n - 1), b = pick(n), e = n ? ease(y1 / (2.1 * slow)) : 1; for (const S of ['L', 'R']) bk[S] = lerp(I.poses[a]?.back?.includes(S) ? 1 : 0, I.poses[b]?.back?.includes(S) ? 1 : 0, e); if (a !== b && e < 1) { const A1 = I.poses[a], B1 = I.poses[b]; if (A1) { const both = B1 ? A1.filter(([k]) => B1.some(([m]) => m === k)) : [], own = B1 ? A1.filter((v) => !both.includes(v)) : A1; overlay(P, both, 1); overlay(P, own, 1 - e); } if (B1) overlay(P, B1, e); } /* 兩種擺法都有寫的部位直接換過去，不先退回原位 */ else if (I.poses[b]) overlay(P, I.poses[b], 1); }
  // 小動作
  let fw = 0; if (I.fid?.length) { const [n, y1] = beat(t, I.fidT || 36, min(16, (I.fidT || 36) * 0.6), (I.fidT || 36) * 0.62, (m) => Hs(m, 14)); if (n && Hs(n, 15) < 0.8) { const F = I.fid[floor(Hs(n, 16) * I.fid.length) % I.fid.length], a = F.in ?? 1.3; fw = ease(y1 / a) * (1 - ease((y1 - a - F.hold) / (a * 1.15))); F.flat ||= body(F.pose); F.side ??= ['L', 'R'].filter((S) => F.flat.some(([k]) => k.startsWith(S + '.'))); for (const S of F.side) fw *= 1 - sm(0, 0.35, bk[S]); if (F.leg) fw *= (i ? sm(D + 0.2, D + 1.0, x) : 1) * (1 - sm(xl - 1.4, xl - 0.3, x)); /* 手負在背後時不從背後硬抽出來；踢腳只在重心站定時做 */ if (fw > 0) { overlay(P, F.flat, fw); if (F.arc) { const [k, ...d] = F.arc, m = sin(PI * fw); add(P, k, ...d.map((v) => v * m)); } F.live?.(P, y1, fw, free ? 'R' : 'L', c); } } }
  // 張望：頭先到、胸跟一點；看完慢慢回來
  { const [n, y1, l1] = beat(t, 11.5, 8, 6.5, (m) => Hs(m, 17)); if (n && Hs(n, 18) < 0.66) { const o = min(l1 - 1.6, 0.8 + 2.6 * Hs(n, 19)), k = sm(0, 0.62 * slow, y1) * (1 - sm(o, o + 1.0 * slow, y1)) * (1 - fw) * (1 - (c.gaze || 0)), kc = sm(0.15, 1.1 * slow, y1) * (1 - sm(o + 0.1, o + 1.4 * slow, y1)) * (1 - fw) * (1 - (c.gaze || 0)), a = (Hs(n, 20) < 0.5 ? -1 : 1) * I.look * (0.45 + 0.55 * Hs(n, 21)), p = (Hs(n, 22) - 0.55) * 0.14; add(P, 'neck', p * 0.4 * k, a * 0.32 * k, 0); add(P, 'head', p * 0.6 * k, a * 0.58 * k, -a * 0.10 * k); add(P, 'chest', 0, a * 0.10 * kc, 0); } }
}
