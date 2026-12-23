// 中式紋樣（canvas 2D）。所有函式在目前座標系以「單位尺寸 s」描線；呼叫端先設 strokeStyle/lineWidth。
export const spiral = (x, cx, cy, r, turns = 1.6, a0 = 0, dir = 1, tail = 0) => { x.beginPath(); const n = 60; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + dir * t * turns * Math.PI * 2, q = r * (1 - 0.88 * t); const X = cx + Math.cos(a) * q, Y = cy + Math.sin(a) * q; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); };
/** 蓮花線稿，中心底部 (cx,cy)，寬約 s */
export function lotus(x, cx, cy, s) {
  const petal = (a, len, w) => { x.save(); x.translate(cx, cy); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-w, -len * 0.35, -w * 0.9, -len * 0.75, 0, -len); x.bezierCurveTo(w * 0.9, -len * 0.75, w, -len * 0.35, 0, 0); x.fill(); x.stroke(); x.restore(); };
  x.save(); const f = x.fillStyle; x.fillStyle = x.__petalFill || 'rgba(0,0,0,0)'; for (const [a, l, w] of [[-1.32, .50, .10], [1.32, .50, .10], [-0.95, .56, .13], [0.95, .56, .13], [-0.52, .60, .14], [0.52, .60, .14], [0, .64, .15]]) petal(a, l * s, w * s); x.fillStyle = f; x.restore();
}
/** 如意雲頭，中心 (cx,cy)，寬約 s */
export function ruyi(x, cx, cy, s, flip = 1) { x.save(); x.translate(cx, cy); x.scale(s, s * flip); const lw = x.lineWidth / s; x.lineWidth = lw; x.beginPath(); x.moveTo(-.5, .12); x.bezierCurveTo(-.56, -.10, -.34, -.20, -.26, -.06); x.bezierCurveTo(-.30, -.34, .30, -.34, .26, -.06); x.bezierCurveTo(.34, -.20, .56, -.10, .5, .12); x.stroke(); for (const k of [-1, 1]) { spiral(x, k * .34, .06, .13, 1.3, k > 0 ? Math.PI : 0, k); } spiral(x, 0, -.06, .13, 1.4, -Math.PI / 2, 1); x.restore(); }
/** 捲浪：沿底部一排，(x0,y)→寬 w，浪高 h */
export function waves(x, x0, y, w, h, n = 3, dir = 1) { for (let i = 0; i < n; i++) { const cx = x0 + (i + .5) * w / n, r = Math.min(w / n * .42, h * .5); spiral(x, cx, y - r, r, 1.5, dir > 0 ? Math.PI * .5 : Math.PI * .5, dir); x.beginPath(); x.moveTo(cx, y); x.quadraticCurveTo(cx + dir * w / n * .5, y + h * .06, cx + dir * w / n * .9, y - h * .28); x.stroke(); } }
/** S 形藤蔓：由 (x0,y0) 往上到 (x1,y1)，左右擺幅 amp，帶捲鬚 */
export function vine(x, x0, y0, x1, y1, amp, curls = 3) { const f = (t) => [x0 + (x1 - x0) * t + Math.sin(t * Math.PI * curls) * amp * (1 - t * .5), y0 + (y1 - y0) * t]; x.beginPath(); for (let i = 0; i <= 80; i++) { const p = f(i / 80); i ? x.lineTo(...p) : x.moveTo(...p); } x.stroke(); for (let i = 0; i < curls; i++) { const t = (i + .5) / curls, p = f(t), s = i % 2 ? -1 : 1; spiral(x, p[0] - s * amp * .55, p[1], amp * .5 * (1 - t * .4), 1.3, s > 0 ? 0 : Math.PI, s); } }
/** 沿折線描金邊：pts canvas 座標；dark 先描深色底線 */
export function trim(x, pts, w, color, dark) { const path = () => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); }; x.lineJoin = 'miter'; if (dark) { x.strokeStyle = dark; x.lineWidth = w * 1.35; path(); x.stroke(); } x.strokeStyle = color; x.lineWidth = w; path(); x.stroke(); }
/** 垂直漸層填滿 stops [[t,color],...] */
export function vgrad(x, X, Y, W, H, stops) { const g = x.createLinearGradient(0, Y, 0, Y + H); stops.forEach(([t, c]) => g.addColorStop(t, c)); x.fillStyle = g; x.fillRect(X, Y, W, H); }
