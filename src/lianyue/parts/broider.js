// 刺繡筆法：粗細有變化的線、飛雲、捲浪、旭日、飛鶴、垂枝。給男裝的大幅繡片用；座標為畫布像素、y 向下＝衣服往下。
// 只畫線與淡色塊，不畫底布；顏色請用色槽原色或它們之間的混合，換色才跟得上。
const { sin, cos, PI, hypot, max } = Math, TAU = PI * 2;
/** 收尖的筆畫：f(t)→[x,y]，w 最寬處半寬；a、b 為起筆收筆的收尖快慢 */
export function stroke(x, f, w, c, { n = 36, a = 0.5, b = 0.7, m = 0.35 } = {}) {
  const L = [], R = []; for (let i = 0; i <= n; i++) { const t = i / n, p = f(t), q = f(Math.min(1, t + 0.004)), o = f(max(0, t - 0.004)), dx = q[0] - o[0], dy = q[1] - o[1], l = hypot(dx, dy) || 1, h = w * Math.pow(max(0, sin(PI * Math.pow(t, a))), b) + m; L.push([p[0] - dy / l * h, p[1] + dx / l * h]); R.unshift([p[0] + dy / l * h, p[1] - dx / l * h]); }
  x.fillStyle = c; x.beginPath(); [...L, ...R].forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.fill();
}
const curlF = (cx, cy, r, turns, a0, d) => (t) => { const a = a0 + d * t * turns * TAU, q = r * (1 - 0.86 * t); return [cx + cos(a) * q, cy + sin(a) * q]; };
export const curl = (x, cx, cy, r, turns, a0, d, w, c) => stroke(x, curlF(cx, cy, r, turns, a0, d), w, c, { n: 44, a: 0.42, b: 0.6 });
/** 流雲：兩三個雲頭由身後長長的尾線一筆捲成。s＝雲頭大小，d＝頭朝哪一邊，len＝尾長（s 的倍數） */
export function yun(x, cx, cy, s, d, c, c2 = c, len = 2.4, w = s * 0.045) {
  x.save(); x.translate(cx, cy); x.scale(d, 1);
  const roll = (X, Y, r, L, dy, k, col, turns = 1.35) => stroke(x, (t) => { if (t < 0.5) { const u = t * 2; return [(X - L * (1 - u)) * s, (Y + r + dy * (1 - u) + 0.07 * sin(u * PI * 1.6) * (1 - u)) * s]; } const u = t * 2 - 1, a = PI / 2 - u * turns * TAU, q = r * (1 - 0.80 * u); return [(X + cos(a) * q) * s, (Y + sin(a) * q) * s]; }, w * k, col, { n: 60, a: 0.8, b: 0.45, m: 0.15 });
  roll(0, 0, 0.36, len, 0.16, 1.15, c); roll(0.55, 0.20, 0.23, len * 0.80, 0.20, 0.9, c2, 1.2); roll(-0.58, 0.02, 0.18, len * 0.42, 0.02, 0.7, c2, 1.1);
  for (const [a, b, y, k] of [[-0.75, 0.40, 0.56, 0.6], [-0.42, 0.85, 0.66, 0.5]]) stroke(x, (t) => [(b - t * len * (b - a) / 1.5) * s, (y + 0.07 * sin(t * PI * 1.7) + t * 0.10) * s], w * k, c, { a: 0.8, m: 0.1 }); x.restore();
}
/** 捲浪：一束平行的水紋由遠端湧起、越過浪峰向 d 捲進浪心，後面跟一朵小浪花。(cx, y) 為浪底中心，s 為浪高 */
export function lang(x, cx, y, s, d, c, c2 = c, w = s * 0.018, n = 5) {
  x.save(); x.translate(cx, y); x.scale(d * s, s); const lw = w / s, P = [[-1.15, 0.0], [-0.55, -0.04], [-0.30, -0.98], [0.30, -0.94]], B = (t) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]); };
  const F = (t) => { if (t < 0.55) return B(t / 0.55); const k = (t - 0.55) / 0.45, a = -PI * 0.5 + k * PI * 2.5, r = 0.27 * (1 - 0.80 * k); return [0.30 + cos(a) * r, -0.67 + sin(a) * r]; };
  for (let i = 0; i < n; i++) { const f = (t) => { const p = F(t), q = F(Math.min(1, t + 0.004)), o = F(max(0, t - 0.004)), dx = q[0] - o[0], dy = q[1] - o[1], l = hypot(dx, dy) || 1, k = i * 0.062 * (t < 0.55 ? 1 : Math.pow(max(0, 1 - (t - 0.55) / 0.45), 1.6)); return [p[0] - dy / l * k, p[1] + dx / l * k]; }; stroke(x, (t) => f(t * (1 - i * 0.085)), lw * (i ? 0.62 : 1.1), i % 2 ? c2 : c, { n: 64, a: 0.75, b: 0.35, m: 0 }); }
  for (const [px, py, r, g] of [[0.66, -0.98, 0.030, 0], [0.76, -0.80, 0.020, 0], [0.50, -1.08, 0.018, 0]]) { x.fillStyle = c; x.beginPath(); x.arc(px, py + g, r, 0, TAU); x.fill(); }
  x.restore();
}
/** 水紋：一束長而緩的平行線 */
export const water = (x, x0, x1, y, amp, n, gap, w, c, ph = 0) => { for (let i = 0; i < n; i++) stroke(x, (t) => [x0 + (x1 - x0) * t, y + i * gap + sin(t * PI * 2.2 + ph + i * 0.35) * amp * (1 - i * 0.12)], w * (1 - i * 0.15), c, { n: 48, a: 0.9, b: 0.4 }); };
/** 旭日：柔光、雙環與長短相間的光芒。half＝只畫水平線以上 */
export function xuri(x, cx, cy, r, c, fill, { half = true, w = r * 0.045, rays = 11 } = {}) {
  const a0 = half ? PI : 0, span = half ? PI : TAU, g = x.createRadialGradient(cx, cy, r * 0.1, cx, cy, r); g.addColorStop(0, fill); g.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.globalAlpha *= 0.75; x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, a0, a0 + span); x.fill(); x.restore();
  for (const [q, k] of [[1, 1], [0.80, 0.55]]) { x.strokeStyle = c; x.lineWidth = w * 2 * k; x.beginPath(); x.arc(cx, cy, r * q, a0, a0 + span); x.stroke(); }
  for (let i = 0; i < rays; i++) { const a = a0 + (i + (half ? 0.5 : 0)) / rays * span, l = i % 2 ? 1.42 : 1.78; stroke(x, (t) => [cx + cos(a + 0.05 * sin(t * PI)) * r * (1.16 + (l - 1.16) * t), cy + sin(a) * r * (1.16 + (l - 1.16) * t)], w * 0.95, c, { n: 8, a: 0.45 }); }
}
/** 飛鶴：展翅的線繡。ang 前進方向，s 翼展的一半 */
export function he(x, cx, cy, s, ang, d, c, c2, w = s * 0.030) {
  x.save(); x.translate(cx, cy); x.rotate(ang); x.scale(d, 1); const b = (P) => (t) => { const u = 1 - t; return [0, 1].map((k) => (u * u * u * P[0][k] + 3 * u * u * t * P[1][k] + 3 * u * t * t * P[2][k] + t * t * t * P[3][k]) * s); };
  stroke(x, b([[-0.10, 0.02], [0.25, -0.10], [0.42, 0.10], [0.80, -0.10]]), w * 1.5, c, { a: 0.5 }); stroke(x, b([[0.78, -0.10], [0.86, -0.10], [0.92, -0.08], [1.0, -0.05]]), w * 0.7, c); // 頸、喙
  stroke(x, b([[-0.42, 0.10], [-0.2, -0.10], [0.1, -0.14], [0.3, 0.0]]), w * 3.0, c, { b: 0.9 }); // 身
  for (let i = 0; i < 8; i++) { const k = i / 7; stroke(x, b([[0.12 - k * 0.24, -0.06], [0.02 - k * 0.30, -0.42 + k * 0.1], [-0.10 - k * 0.46, -0.78 + k * 0.24], [-0.02 - k * 0.80, -1.02 + k * 0.50]]), w * (1.15 - k * 0.4), i % 3 === 1 ? c2 : c, { a: 0.8 }); } // 遠翼
  for (let i = 0; i < 6; i++) { const k = i / 5; stroke(x, b([[0.10 - k * 0.22, 0.04], [0.05 - k * 0.2, 0.30], [-0.05 - k * 0.4, 0.52 - k * 0.1], [0.06 - k * 0.72, 0.80 - k * 0.40]]), w * (1.0 - k * 0.4), i % 3 === 1 ? c2 : c, { a: 0.8 }); } // 近翼
  for (let i = 0; i < 3; i++) stroke(x, b([[-0.38, 0.08], [-0.55, 0.10 + i * 0.03], [-0.75, 0.08 + i * 0.07], [-0.98, 0.04 + i * 0.12]]), w * 0.7, i === 1 ? c2 : c); x.restore();
}
/** 柔性漸層：stops [[t, 色]…]，由上往下 */
export const grad = (x, X, Y, W, H, stops) => { const g = x.createLinearGradient(0, Y, 0, Y + H); stops.forEach(([t, c]) => g.addColorStop(t, c)); x.fillStyle = g; x.fillRect(X, Y, W, H); };
/** 布邊：寬帶＋內外兩道金線。path 為折線（像素） */
export function hemline(x, pts, w, band, line) { const go = (o) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); void o; x.stroke(); }; x.lineJoin = 'round'; x.strokeStyle = line; x.lineWidth = w * 2 + w * 0.36; go(); x.strokeStyle = band; x.lineWidth = w * 2; go(); x.strokeStyle = line; x.lineWidth = w * 0.92; go(); x.strokeStyle = band; x.lineWidth = w * 0.66; go(); }
