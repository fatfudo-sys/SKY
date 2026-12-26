// 97-a-duelring-1-paint.js — 比試卷幕（一）：卷上的水墨長卷。全部由程式一筆一筆畫，沒有圖檔、不靠字型（大字是自己的筆畫資料）。
// 說明：docs/modules/duelring.md。畫一次存成貼圖：濃淡 4096×288（單色、有縮圖層）＋ 設色 1024×72；分成許多小步，每幀只做約 3 ms。
// 左右兩端相接（u = 0 ≡ 1），所以圓周再小也只是少看一段，接縫不露。
if (!window.XX || !XX.game) return;
const DR = XX.duelRing = { on: false, center: { x: 0, y: 0, z: 0 }, r: 0 };
const W = 4096, H = 288, CW = 1024, CH = 72, { sin, cos, PI, abs, min, max, floor, pow, hypot, atan2 } = Math, TAU = PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t;

// ---- 色與題字（資料）。pap 紙、ink 墨、bro 錦底、gold 織金、cap 軸頭（0 鎏金 1 青玉）、glow 夜裡的燈色 ----
const MOODS = DR.moods = {
  yun: { n: '雲山', pap: [.93, .895, .81], ink: [.075, .08, .095], bro: [.17, .25, .37], gold: [.80, .67, .40], cap: 1, glow: [1, .80, .54], ch: '山月', line: '雲起處　萬峰無語' },
  zhu: { n: '竹溪', pap: [.925, .90, .80], ink: [.07, .085, .075], bro: [.24, .32, .22], gold: [.76, .66, .42], cap: 0, glow: [1, .82, .54], ch: '竹心', line: '風過竹　不留聲' },
  jian: { n: '寒江', pap: [.90, .905, .885], ink: [.06, .075, .10], bro: [.36, .39, .42], gold: [.80, .79, .72], cap: 1, glow: [.95, .86, .70], ch: '江月', line: '一江雪　一劍寒' },
  xia: { n: '丹霞', pap: [.94, .885, .77], ink: [.095, .075, .065], bro: [.42, .19, .14], gold: [.85, .67, .36], cap: 0, glow: [1, .76, .46], ch: '丹山', line: '霜後葉　紅於初陽' },
  ye: { n: '墨夜', pap: [.150, .165, .235], ink: [.80, .78, .70], bro: [.09, .085, .13], gold: [.60, .55, .44], cap: 1, glow: [.62, .66, .95], ch: '止心', line: '月在水　人在鏡', dark: 1 }
};

// ---- 筆畫資料：每一筆是 [x, y, 粗] 的點，在 100×100 的格子裡 ----
const HAN = {
  山: [[[51, 6, 9], [49, 22, 11], [49, 50, 9], [50, 77, 12]], [[17, 36, 7], [18, 52, 10], [16, 78, 10], [22, 83, 12], [52, 80, 8], [84, 79, 10]], [[85, 32, 8], [86, 46, 12], [84, 68, 10], [84, 90, 8]]],
  月: [[[31, 9, 7], [32, 26, 10], [30, 56, 10], [24, 78, 8], [10, 95, 2]], [[31, 13, 7], [52, 11, 8], [69, 8, 10], [74, 14, 12], [72, 46, 10], [73, 84, 12], [69, 90, 10], [57, 81, 2]], [[34, 36, 6], [50, 35, 7], [66, 33, 8]], [[33, 59, 6], [50, 58, 7], [66, 57, 8]]],
  心: [[[18, 44, 3], [12, 58, 9], [12, 68, 10], [18, 71, 4]], [[33, 34, 5], [35, 56, 9], [44, 75, 11], [60, 82, 12], [77, 81, 13], [81, 74, 10], [76, 57, 2]], [[48, 25, 3], [56, 36, 10], [57, 44, 8]], [[75, 27, 4], [86, 40, 11], [88, 51, 8]]],
  竹: [[[25, 6, 9], [19, 22, 7], [5, 42, 2]], [[18, 29, 6], [30, 27, 7], [45, 24, 9]], [[31, 29, 8], [32, 56, 9], [30, 94, 4]], [[64, 5, 9], [57, 21, 7], [45, 39, 2]], [[57, 27, 6], [73, 25, 7], [93, 21, 10]], [[75, 27, 8], [76, 56, 10], [75, 86, 12], [71, 91, 10], [59, 83, 2]]],
  江: [[[10, 11, 4], [20, 19, 10], [22, 26, 7]], [[4, 36, 4], [13, 43, 9], [16, 49, 7]], [[7, 88, 10], [14, 76, 8], [30, 53, 2]], [[40, 24, 7], [60, 22, 7], [84, 18, 10]], [[62, 24, 8], [62, 50, 9], [60, 80, 9]], [[33, 84, 8], [60, 81, 7], [96, 80, 13]]],
  丹: [[[31, 12, 8], [31, 38, 10], [27, 68, 9], [10, 94, 2]], [[32, 15, 7], [54, 13, 8], [70, 10, 10], [75, 16, 12], [73, 48, 10], [74, 84, 12], [70, 90, 10], [57, 81, 2]], [[43, 25, 4], [52, 34, 9], [54, 42, 7]], [[4, 55, 8], [40, 52, 7], [70, 51, 8], [97, 49, 12]]],
  止: [[[52, 6, 8], [54, 24, 11], [52, 56, 9], [52, 84, 9]], [[55, 44, 6], [70, 42, 7], [87, 39, 10]], [[25, 38, 7], [27, 54, 10], [25, 84, 9]], [[4, 88, 8], [40, 86, 7], [70, 85, 8], [97, 84, 13]]]
};

// ---- 工具 ----
let sd = 1; const R = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (a, b) => a + (b - a) * R(), hs = (n, s) => { let h = Math.imul(n | 0, 374761393) ^ Math.imul(s | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const pn = (x, n, s) => { x = ((x / W) % 1 + 1) % 1 * n; const i = floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(hs(i % n, s), hs((i + 1) % n, s), u); };      // 週期雜訊：左右相接
const fn = (x, n, s, o) => { let a = .5, v = 0, k = 0; for (let i = 0; i < o; i++) { v += a * pn(x, n << i, s + i * 7); k += a; a *= .52; } return v / k; };
const an = (x, n, s) => { x = ((x / W) % 1 + 1) % 1 * n; const i = floor(x); return mix(hs(i % n, s), hs((i + 1) % n, s), x - i); };      // 不磨圓的：石頭的稜角
let cv = null, g = null, c2 = null, k2 = null, SP = null;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const near = (x, w, f) => { f(0); if (x - w < 0) f(W); if (x + w > W) f(-W); };                                  // 靠近兩端的東西畫兩次
// 一筆：P = [x, y, 粗]…，依弧線插點，邊緣帶毛；dry > 0 時尾段露出飛白
function brush(P, tone, o) {
  o = o || {}; const n = P.length, L = [], q = o.step || 5, amp = o.rough == null ? .10 : o.rough;
  for (let i = 0; i < n - 1; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(n - 1, i + 2)], m = max(2, Math.ceil(hypot(c[0] - b[0], c[1] - b[1]) / q)); for (let j = 0; j < m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3); L.push([f(0), f(1), max(.15, f(2))]); } }
  L.push(P[n - 1]); const A = [], B = [], ph = R() * 99;
  for (let i = 0; i < L.length; i++) { const a = L[max(0, i - 1)], b = L[min(L.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, w = L[i][2] * .5, e = 1 + (hs(i, ph * 97 | 0) - .5) * 2 * amp, e2 = 1 + (hs(i, ph * 131 + 7 | 0) - .5) * 2 * amp; A.push(L[i][0] - dy / l * w * e, L[i][1] + dx / l * w * e); B.push(L[i][0] + dy / l * w * e2, L[i][1] - dx / l * w * e2); }
  const x0 = P[0][0], sp = max(...P.map(p => abs(p[0] - x0))) + 20;
  near(x0, sp, ox => {
    g.fillStyle = 'rgba(0,0,0,' + tone + ')'; g.beginPath(); g.moveTo(A[0] + ox, A[1]); for (let i = 2; i < A.length; i += 2) g.lineTo(A[i] + ox, A[i + 1]); for (let i = B.length - 2; i >= 0; i -= 2) g.lineTo(B[i] + ox, B[i + 1]); g.closePath(); g.fill();
    if (o.cap) { const a = L[0], e = L[L.length - 1]; g.beginPath(); g.ellipse(a[0] + ox, a[1], a[2] * .62, a[2] * .46, .7, 0, TAU); g.fill(); if (e[2] > 4) { g.beginPath(); g.ellipse(e[0] + ox, e[1], e[2] * .56, e[2] * .50, .5, 0, TAU); g.fill(); } }
    if (o.dry) { g.lineCap = 'butt'; const m = L.length; for (let k = 0; k < o.dry; k++) { const off = (hs(k, 91) - .5) * .86, s = floor(m * (.18 + .55 * hs(k, 17))), e = min(m - 1, s + floor(m * (.12 + .4 * hs(k, 33)))); g.strokeStyle = 'rgba(255,255,255,' + (.35 + .5 * hs(k, 5)) + ')'; g.lineWidth = .5 + 1.1 * hs(k, 71); g.beginPath(); for (let i = s; i <= e; i++) { const a = L[max(0, i - 1)], b = L[min(m - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, w = L[i][2] * off, x = L[i][0] - dy / l * w + ox, y = L[i][1] + dx / l * w; if (i === s) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); } }
  });
}
function line(x0, y0, x1, y1, w, tone, b) { const mx = (x0 + x1) / 2 + (b || 0) * (y1 - y0), my = (y0 + y1) / 2 - (b || 0) * (x1 - x0); g.strokeStyle = 'rgba(0,0,0,' + tone + ')'; g.lineWidth = w; g.lineCap = 'round'; near(min(x0, x1), abs(x1 - x0) + 8, ox => { g.beginPath(); g.moveTo(x0 + ox, y0); g.quadraticCurveTo(mx + ox, my, x1 + ox, y1); g.stroke(); }); }
function put(s, x, y, w, h, a) { g.globalAlpha = a; near(x, w, ox => g.drawImage(s, x + ox - w / 2, y - h / 2, w, h)); g.globalAlpha = 1; }
function wash(x, y, w, h, col, a) { k2.globalAlpha = a; k2.fillStyle = col; const S = CW / W; for (const ox of [0, W, -W]) { const X = (x + ox) * S; if (X + w * S < 0 || X - w * S > CW) continue; const gr = k2.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, col); gr.addColorStop(.55, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); k2.fillStyle = gr; k2.save(); k2.translate(X, y * S); k2.scale(w * S, h * S); k2.beginPath(); k2.arc(0, 0, 1, 0, TAU); k2.fill(); k2.restore(); } k2.globalAlpha = 1; }
function disc(x, y, r, col, a) { const S = CW / W; for (const ox of [0, W, -W]) { const X = (x + ox) * S; if (X + r * S < 0 || X - r * S > CW) continue; k2.globalAlpha = a; const q = k2.createRadialGradient(X, y * S, 0, X, y * S, r * S); q.addColorStop(0, col); q.addColorStop(.80, col); q.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); k2.fillStyle = q; k2.fillRect(X - r * S, y * S - r * S, r * S * 2, r * S * 2); } k2.globalAlpha = 1; }
// 小圖章：漸淡的一條、霧團、松針叢、竹葉叢、點葉
function sprites() {
  const S = {}; { const [c, x] = canvas(2, 128), q = x.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(0,0,0,.95)'); q.addColorStop(.06, 'rgba(0,0,0,.66)'); q.addColorStop(.30, 'rgba(0,0,0,.36)'); q.addColorStop(.66, 'rgba(0,0,0,.12)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, 2, 128); S.fall = c; }
  { const [c, x] = canvas(2, 64), q = x.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, 'rgba(255,255,255,.96)'); q.addColorStop(.55, 'rgba(255,255,255,.90)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 2, 64); S.clear = c; }
  { const [c, x] = canvas(64, 64), q = x.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(0,0,0,.55)'); q.addColorStop(.5, 'rgba(0,0,0,.25)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.translate(32, 32); x.scale(32, 32); x.fillStyle = q; x.fillRect(-1, -1, 2, 2); S.blot = c; }
  { const [c, x] = canvas(128, 64), q = x.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.45, 'rgba(255,255,255,.72)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.translate(64, 32); x.scale(64, 32); x.fillStyle = q; x.fillRect(-1, -1, 2, 2); S.mist = c; }
  S.pine = [0, 1, 2].map(() => { const [c, x] = canvas(96, 48); let q = x.createRadialGradient(48, 34, 2, 48, 34, 40); q.addColorStop(0, 'rgba(0,0,0,.34)'); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, 96, 48); x.lineCap = 'round'; for (let j = 0; j < 9; j++) { const cx = 12 + j * 9 + rr(-2, 2), cy = 40 - 13 * sin(PI * (j + .5) / 9) + rr(-2, 2); for (let i = 0; i < 17; i++) { const a = PI + PI * (i + rr(-.3, .3)) / 16, l = rr(8, 15); x.strokeStyle = 'rgba(0,0,0,' + rr(.42, .86).toFixed(2) + ')'; x.lineWidth = rr(.6, 1.25); x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + cos(a) * l, cy + sin(a) * l); x.stroke(); } } return c; });
  S.leaf = [0, 1, 2, 3].map(k => { const [c, x] = canvas(96, 96); for (let i = 0; i < 9 + k; i++) { const a = PI * .5 + rr(-1.15, 1.15), l = rr(26, 44), ox = 48 + rr(-6, 6), oy = 26 + rr(-14, 10), w = rr(3, 5.2), ex = ox + cos(a) * l, ey = oy + sin(a) * l, px = -sin(a) * w, py = cos(a) * w; x.fillStyle = 'rgba(0,0,0,' + rr(.38, .88).toFixed(2) + ')'; x.beginPath(); x.moveTo(ox, oy); x.quadraticCurveTo(mix(ox, ex, .38) + px, mix(oy, ey, .38) + py, ex, ey); x.quadraticCurveTo(mix(ox, ex, .38) - px * .7, mix(oy, ey, .38) - py * .7, ox, oy); x.fill(); } return c; });
  S.dots = [0, 1, 2].map(() => { const [c, x] = canvas(96, 64); for (let i = 0; i < 95; i++) { const a = R() * TAU, q = pow(R(), .6), px = 48 + cos(a) * q * 40, py = 34 + sin(a) * q * 24; x.fillStyle = 'rgba(0,0,0,' + rr(.25, .8).toFixed(2) + ')'; x.beginPath(); x.ellipse(px, py, rr(1.4, 3.4), rr(1, 2.1), rr(-.6, .6), 0, TAU); x.fill(); } return c; });
  return S;
}

// ---- 畫山：f(x) = 稜線高（px，離上緣）----
function* range(f, dep, tone, cun, o) {
  o = o || {};
  const dx = o.w || 2; if (o.clear) { for (let x = 0; x < W; x += 2) { const y = f(x); if (y < H) g.drawImage(SP.clear, x, y, 2, o.clear); if ((x & 511) === 510) yield; } }      // 前山擋住後山
  for (let x = 0; x < W; x += dx) { const y = f(x); if (y >= H) continue; const d = dep * (.65 + .7 * fn(x, 64, o.s + 3, 2)); g.globalAlpha = min(1, tone * (.55 + .9 * fn(x, 90, o.s + 9, 3))); g.drawImage(SP.fall, x, y, dx, d); if ((x & 255) >= 256 - dx) { g.globalAlpha = 1; yield; } }
  g.globalAlpha = 1;
  // 稜線：斷斷續續、有粗有細
  for (let x = 0; x < W;) { const n = 5 + floor(R() * 9), P = []; for (let i = 0; i <= n; i++) { const X = x + i * 7; P.push([X, f(X) + rr(-.7, .7), (o.lw || 2) * (.35 + 1.1 * R()) * sin(PI * (i + .6) / (n + 1.2))]); } if (P[0][1] < H + 4 || P[n][1] < H + 4) brush(P, min(1, tone * rr(.8, 1.35)), { step: 6, rough: .2 }); x += n * 7 * rr(.72, 1.15); if (R() < .3) yield; }
  // 皴：順著山勢往下拖的短筆，背光的一面濃
  for (let i = 0; i < cun; i++) {
    const x = R() * W, y = f(x), s = (f(x + 6) - f(x - 6)) / 12; if (y > H - 4) continue; const dn = pow(R(), 1.7) * dep * .52, st = clamp(abs(s), 0, 3), dir = s > 0 ? 1 : -1, l = rr(7, 17) * (1 + st * .6), ax = dir * l * .75 / (1 + st * 1.5), dark = s > 0 ? 1 : .45;
    line(x + ax * dn / 20, y + dn + 2, x + ax * dn / 20 + ax, y + dn + 2 + l * (.45 + min(1, st)), rr(.6, o.cw || 2.1), min(1, tone * rr(.35, 1) * dark) * (1 - dn / dep * .8), rr(-.2, .2)); if ((i & 63) === 63) yield;
  }
  if (o.moss) for (let i = 0; i < o.moss; i++) { const x = R() * W, y = f(x) + pow(R(), 2) * 34 + 1; g.fillStyle = 'rgba(0,0,0,' + (tone * rr(.5, 1.1)).toFixed(3) + ')'; g.beginPath(); g.ellipse(x, y, rr(.8, 2.4), rr(.7, 1.6), 0, 0, TAU); g.fill(); if ((i & 127) === 127) yield; }
}
function mists(n, y0, y1, a) { for (let i = 0; i < n; i++) put(SP.mist, (i + R()) / n * W, rr(y0, y1), rr(260, 620), rr(26, 62), rr(a * .6, a)); }
function pine(x, y, h, lean, tone) {
  const P = [], n = 5; let px = x, bend = rr(.6, 1.2) * (R() < .5 ? -1 : 1); for (let i = 0; i <= n; i++) { const t = i / n; px = x + lean * h * t + sin(t * PI * 1.5) * h * .07 * bend; P.push([px, y - h * t, mix(h * .072, h * .018, t)]); }
  brush(P, tone, { rough: .28, step: 4 }); for (let i = 0; i < 9; i++) { const t = R() * .6, q = P[floor(t * n)]; line(q[0] - 1, y - h * t, q[0] + 2, y - h * t - rr(2, 5), .7, tone * .8, .3); }
  const m = 7; for (let i = 0; i < m; i++) { const t = .34 + .62 * i / (m - 1), q = P[min(n, Math.round(t * n))], sd2 = i & 1 ? 1 : -1, w = h * mix(.62, .26, (i / (m - 1))) * rr(.8, 1.15), len = w * .58, bx = mix(P[floor(t * n)][0], P[min(n, floor(t * n) + 1)][0], t * n % 1), by = y - h * t; brush([[bx, by, h * .024], [bx + sd2 * len * .5, by + rr(-3, 2), h * .017], [bx + sd2 * len, by - rr(0, 5), h * .008]], tone, { rough: .3 }); put(SP.pine[i % 3], bx + sd2 * len * .82, by - h * .035, w * 1.02, w * .47, tone); if (i === m - 1) put(SP.pine[1], P[n][0], P[n][1] - 1, w * 1.1, w * .5, tone); }
}
function bamboo(x, y0, h, lean, w, tone) {      // 一竿：節節分開，節上生枝，枝頭成叢的葉
  const n = 7 + floor(R() * 3); let px = x, py = y0; for (let i = 0; i < n; i++) { const l = h / n * (.72 + .5 * i / n), a = lean * (i / n + .3), qx = px + sin(a) * l, qy = py - cos(a) * l; brush([[px, py - 1.6, w], [mix(px, qx, .5), mix(py, qy, .5), w * .80], [qx, qy + 1.6, w]], tone, { rough: .06, dry: w > 4 ? 3 : 0 }); line(qx - w * .6, qy + .6, qx + w * .6, qy, 1.3, min(1, tone * 1.5), .2); px = qx; py = qy; if (i > 1) { const s = i & 1 ? 1 : -1, l2 = h * rr(.05, .10); line(px, py, px + s * l2, py - l2 * .7, 1.1, tone, .15); const z = h * rr(.20, .30); put(SP.leaf[(i + floor(x)) & 3], px + s * l2 * 1.2, py - l2 * .55 + z * .22, z, z, min(1, tone * 1.12)); } }
}
function foot(y, d) { const q = g.createLinearGradient(0, y - d, 0, y + 5); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = q; g.fillRect(0, y - d, W, d + 6); g.fillStyle = '#fff'; g.fillRect(0, y + 5, W, H - y); }      // 山腳沒進霧裡
function house(x, y, s, tone) {                 // 水邊小亭
  brush([[x - 17 * s, y - 13 * s, .8 * s], [x - 12 * s, y - 16 * s, 2.6 * s], [x, y - 24 * s, 3 * s], [x + 12 * s, y - 16 * s, 2.6 * s], [x + 17 * s, y - 13 * s, .8 * s]], tone, { rough: .1, step: 3 }); for (const k of [-10, -4, 4, 10]) line(x + k * s, y - 15 * s, x + k * s, y, 1 * s, tone, 0); line(x - 13 * s, y, x + 13 * s, y, 1.5 * s, tone, 0); line(x - 11 * s, y - 4 * s, x + 11 * s, y - 4 * s, .7 * s, tone * .8, 0); line(x, y - 24 * s, x, y - 29 * s, 1.3 * s, tone, 0); brush([[x - 38 * s, y + 5 * s, .6], [x - 14 * s, y + 1.6 * s, 2.6 * s], [x + 16 * s, y + 1.8 * s, 3 * s], [x + 42 * s, y + 6 * s, .6]], tone * .9, { rough: .3 });
}
function boat(x, y, s, tone) { brush([[x - 26 * s, y - 3 * s, .6 * s], [x - 10 * s, y + 2 * s, 3 * s], [x + 12 * s, y + 2 * s, 3 * s], [x + 27 * s, y - 5 * s, .6 * s]], tone, { step: 3 }); brush([[x + 4 * s, y - 1 * s, 1.6 * s], [x + 5 * s, y - 7 * s, 5.4 * s], [x + 5 * s, y - 11 * s, 2.4 * s]], tone * .9, { step: 2 }); brush([[x - 1 * s, y - 10.6 * s, .5], [x + 5 * s, y - 14.6 * s, 2.6 * s], [x + 11 * s, y - 10.6 * s, .5]], tone, { step: 2 }); line(x + 8 * s, y - 8 * s, x + 34 * s, y - 20 * s, .8 * s, tone, .06); line(x + 34 * s, y - 20 * s, x + 35 * s, y + 2 * s, .35 * s, tone * .5, 0); }
function* waters(y, tone, n) { for (let i = 0; i < n; i++) { const x = R() * W, k = pow(R(), .8), Y = mix(y, H - 6, k), l = mix(18, 74, k) * rr(.6, 1.3), P = []; for (let j = 0; j <= 6; j++) P.push([x + l * (j / 6 - .5), Y + sin(j * 1.1 + i) * mix(.5, 1.6, k), mix(.4, 1.5, k) * sin(PI * (j + .4) / 6.8)]); brush(P, tone * rr(.3, .9), { step: 8 }); if ((i & 31) === 31) yield; } }
function birds(x, y, n, s) { for (let i = 0; i < n; i++) { const X = x + (i - n / 2) * 17 * s + rr(-5, 5), Y = y - abs(i - n * .4) * 5 * s + rr(-3, 3), w = rr(5, 8) * s; line(X - w, Y + w * .12, X, Y, 1.2 * s, .75, .34); line(X, Y, X + w, Y + w * .05, 1.2 * s, .75, .34); } }
function cloudLines(x, y, s, tone) {            // 勾雲：幾道回捲的線
  for (let k = 0; k < 4; k++) { const r = (14 - k * 2.4) * s, cx = x + k * 21 * s - 30 * s, cy = y + (k & 1 ? 5 : 0) * s, P = []; for (let i = 0; i <= 15; i++) { const a = PI * .92 + i / 15 * PI * 1.62, q = r * (1 - i / 15 * .62); P.push([cx + cos(a) * q, cy + sin(a) * q * .72, 1.5 * s * (.35 + sin(PI * i / 15))]); } brush(P, tone, { step: 3 }); } brush([[x - 62 * s, y + 11 * s, .5], [x - 20 * s, y + 14 * s, 1.7 * s], [x + 30 * s, y + 12 * s, 1.6 * s], [x + 76 * s, y + 15 * s, .4]], tone, { step: 5 });
}
function hanzi(ch, x, y, s, tone) { const Q = HAN[ch]; if (!Q) return; const k = s / 100; for (const st of Q) { const t = st.map(p => [x + (p[0] - 50) * k, y + (p[1] - 50) * k, p[2] * k * 1.18]), big = st.length > 2 && max(...st.map(p => p[2])) > 9; brush(t, tone, { step: 3, rough: .055, cap: 1, dry: big ? 9 : 3 }); } }
function inscription(t, x, y, s) { g.fillStyle = 'rgba(0,0,0,.80)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = s + 'px "Kaiti TC","BiauKai","DFKai-SB","KaiTi","STKaiti","Noto Serif TC","Noto Serif CJK TC","Songti TC",serif'; let i = 0; for (const c of t) { if (c !== '　') g.fillText(c, x, y + i * s * 1.12); i += c === '　' ? .5 : 1; } }
const seals = [];
function seal(x, y, s, k) {                     // 印：在濃淡圖上畫，著色器裡這一格改用硃砂色
  seals.push([(x - s / 2 - 1) / W, (y - s / 2 - 1) / H, (x + s / 2 + 1) / W, (y + s / 2 + 1) / H]); g.fillStyle = 'rgba(255,255,255,1)'; g.fillRect(x - s / 2, y - s / 2, s, s); const q = s / 2; g.fillStyle = 'rgba(0,0,0,.92)'; g.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, c = cos(a), d = sin(a), m = q / max(abs(c), abs(d)) * (1 - .07 * R()); g.lineTo(x + c * m, y + d * m); } g.fill();
  g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = max(1.4, s * .062); g.lineCap = 'butt'; const L = k ? [[-.3, -.3, -.3, .3], [-.3, .3, .32, .3], [.32, .3, .32, -.32], [0, -.34, 0, .3]] : [[-.32, -.26, .32, -.26], [0, -.26, 0, .06], [-.32, -.05, .32, -.05], [-.3, .12, .3, .12], [-.3, .12, -.3, .34], [.3, .12, .3, .34], [-.3, .33, .3, .33]]; for (const l of L) { g.beginPath(); g.moveTo(x + l[0] * s, y + l[1] * s); g.lineTo(x + l[2] * s, y + l[3] * s); g.stroke(); }
}
// 高峰：一座座直立的峰，連成起伏；K = [中心 0..1, 半寬 px, 高 px, 陡]
const peaks = (K, base, rough, s, det) => x => { let h = 0; for (const p of K) { let d = abs(x - p[0] * W); d = min(d, W - d); d += (an(x, 150, s + 5) - .5) * p[1] * .55; h = max(h, p[2] * Math.exp(-pow(max(0, d) / p[1], p[3]))); } if (h < 9) return H + 30; const k = an(x, 170, s + 21), st = an(x, 340, s + 23); h += (k - .5) * h * .20 + (st - .5) * 9 + (fn(x, det || 60, s, 4) - .5) * rough * (.35 + h / 90); return base - h; };
// 山骨：每座峰從頂上分下來幾道折線，一側積墨，石頭才有厚薄
function* bones(K, f, base, tone, m) { for (const p of K) { for (let j = 0; j < m; j++) { let x = p[0] * W + rr(-.72, .72) * p[1], y = f(x) + rr(0, 16); if (y > base - 14) continue; const dir = x > p[0] * W ? 1 : -1, P = []; let n = 0; while (y < base - 6 - p[2] * .12 && n++ < 12) { P.push([x, y, rr(1, 3.6) * (1 - n / 16)]); const bx = x + dir * rr(2, 8), by = y + rr(4, 12), bw = rr(16, 32); if (f(bx - bw * .42) < by - 8 && f(bx + bw * .42) < by - 8) put(SP.blot, bx, by, bw, rr(26, 48), tone * rr(.45, 1) * (1 - n / 14)); y += rr(8, 19); x += dir * rr(-1.5, 6.5); } if (P.length > 2) brush(P, tone, { rough: .3, step: 4 }); } yield; } }

// ---- 每一種卷的構圖。題字與主景放在 u ≈ .42（正對玩家起手看出去的方向）----
const SCENE = {
  *yun(M) {
    disc(.50 * W, 58, 25, 'rgba(196,74,48,.86)', .85); for (let i = 0; i < 26; i++) wash(R() * W, rr(120, 200), rr(120, 300), rr(26, 60), i & 1 ? 'rgba(126,158,176,.6)' : 'rgba(196,158,112,.6)', rr(.2, .42)); yield;
    const f0 = x => 118 - fn(x, 13, 13, 4) * 96; yield* range(f0, 110, .10, 60, { s: 13, lw: 1, cw: 1 }); mists(12, 120, 170, .7); const f1 = x => 176 - (fn(x, 17, 11, 4) * .72 + an(x, 70, 12) * .28) * 112; yield* range(f1, 110, .24, 420, { s: 11, lw: 1.3, cw: 1.2 }); mists(16, 170, 220, .8); yield;
    const K = [[.45, 52, 176, 2.6], [.475, 36, 140, 2.8], [.425, 40, 118, 2.4], [.20, 60, 150, 2.4], [.225, 38, 112, 3], [.70, 56, 166, 2.8], [.675, 34, 128, 2.6], [.735, 44, 104, 2.4], [.94, 54, 142, 2.6], [.055, 44, 116, 2.4], [.56, 50, 84, 2.2], [.84, 48, 92, 2.2], [.33, 46, 58, 2]], f2 = peaks(K, 236, 26, 31);
    yield* range(f2, 126, .74, 2300, { s: 31, lw: 3.1, cw: 2.6, moss: 900, clear: 190, w: 1 }); yield* bones(K, f2, 236, .70, 7); foot(238, 40); mists(22, 222, 262, .97); yield;
    for (const p of [[.4535, .52, 62], [.443, .4, 48], [.207, .5, 56], [.70, .5, 60], [.688, -.4, 46], [.937, .4, 54], [.062, -.4, 46], [.476, .3, 40]]) { const x = p[0] * W; pine(x, f2(x) + 5, p[2], p[1] * .5, .86); yield; }
    yield* waters(248, .42, 210); const f3 = x => { const k = max(0, pn(x, 9, 5) - .38) * 1.7; return H + 5 - k * (52 + 40 * an(x, 60, 47)); }; yield* range(f3, 52, .86, 800, { s: 47, lw: 2.9, cw: 2.6, moss: 700, clear: 60 }); for (let i = 0; i < 11; i++) { const x = (i + R() * .7) / 11 * W; if (abs(x / W - .37) > .03 && f3(x) < H - 14) pine(x, f3(x) + 4, rr(34, 66), rr(-.3, .3), .9); yield; }
    cloudLines(.26 * W, 96, 1.05, .52); cloudLines(.60 * W, 116, 1.2, .5); cloudLines(.86 * W, 84, .95, .5); cloudLines(.10 * W, 128, 1, .46); house(.518 * W, min(f3(.518 * W) + 5, 262), 1.15, .84); boat(.585 * W, 262, 1.15, .85); boat(.155 * W, 258, .95, .8); birds(.55 * W, 52, 7, 1); birds(.13 * W, 58, 5, .9); yield;
  },
  *zhu(M) {
    for (let i = 0; i < 34; i++) wash(R() * W, rr(60, 230), rr(90, 240), rr(40, 90), i % 3 ? 'rgba(142,172,120,.62)' : 'rgba(168,176,132,.6)', rr(.2, .44)); disc(.515 * W, 52, 24, 'rgba(226,198,120,.8)', .8); yield;
    const f1 = x => 190 - (fn(x, 15, 71, 4) * .75 + an(x, 60, 72) * .25) * 108; yield* range(f1, 100, .20, 340, { s: 71, lw: 1.2, cw: 1.2 }); mists(14, 184, 226, .85); yield;
    for (let i = 0; i < 40; i++) { const x = (i + R()) / 40 * W; bamboo(x, rr(236, 254), rr(150, 230), rr(-.10, .12), rr(2, 3.2), .24); if (i & 1) yield; } mists(12, 205, 250, .8);
    const f3 = x => 276 - fn(x, 22, 83, 4) * 46 * (.35 + pn(x, 9, 85)); for (const c of [.44, .475, .50, .57, .19, .215, .24, .30, .66, .69, .72, .80, .90, .93, .97, .06, .10]) for (let j = 0; j < 2; j++) { const x = (c + rr(-.008, .008)) * W; bamboo(x, f3(x) + 4, rr(190, 268), rr(-.16, .2), rr(5, 7.5), rr(.72, .92)); yield; }
    yield* range(f3, 44, .74, 620, { s: 83, lw: 2.6, moss: 620 }); for (let i = 0; i < 16; i++) { const x = R() * W, y = f3(x) + 6, r = rr(8, 22); put(SP.blot, x + r * .3, y - r * .3, r * 2.2, r * 1.6, .8); brush([[x - r, y, 1.2], [x - r * .8, y - r * .8, 2.6], [x + r * .1, y - r * 1.05, 2.2], [x + r, y - r * .3, 2.4], [x + r * .9, y + 2, 1]], .75, { rough: .25 }); for (let j = 0; j < 6; j++) line(x + rr(-.5, .5) * r, y - r * .7, x + rr(-.5, .7) * r, y - 1, 1.2, .4, .1); } yield;
    house(.548 * W, f3(.548 * W) + 5, 1.5, .85); yield* waters(262, .34, 110); birds(.585 * W, 60, 5, .9); birds(.27 * W, 48, 4, .8);
  },
  *jian(M) {
    disc(.488 * W, 56, 30, 'rgba(222,208,160,.7)', .75); for (let i = 0; i < 26; i++) wash(R() * W, rr(110, 240), rr(140, 320), rr(30, 60), 'rgba(140,166,190,.62)', rr(.2, .46)); yield;
    const f1 = x => 172 - (fn(x, 14, 111, 4) * .7 + an(x, 64, 112) * .3) * 118; yield* range(f1, 100, .24, 480, { s: 111, lw: 1.4, cw: 1.2 }); mists(16, 160, 204, .9); yield;
    const K = [[.46, 74, 168, 1.35], [.505, 60, 120, 1.3], [.42, 60, 96, 1.4], [.19, 84, 156, 1.35], [.24, 60, 104, 1.4], [.69, 80, 164, 1.3], [.735, 66, 116, 1.4], [.95, 80, 148, 1.35], [.035, 60, 100, 1.4], [.84, 60, 66, 1.4]], f2 = peaks(K, 222, 34, 131, 76);
    yield* range(f2, 92, .70, 2600, { s: 131, lw: 3.1, cw: 3, clear: 130, w: 1 }); yield* bones(K, f2, 222, .66, 9); foot(224, 26); mists(16, 212, 236, .9); yield;
    g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(0, 226, W, H - 226); yield* waters(230, .52, 330); const f3 = x => { const k = max(0, pn(x, 6, 151) - .46) * 1.85; return H + 6 - k * (40 + 24 * fn(x, 40, 153, 3)); }; yield* range(f3, 40, .82, 520, { s: 153, lw: 2.8, moss: 380 });
    for (let i = 0; i < 90; i++) { const x = R() * W; if (f3(x) > H - 12) continue; const y = f3(x) + 3, h = rr(16, 42), b = rr(-.3, .5); line(x, y, x + b * h, y - h, 1.1, .7, .16); line(x + b * h * .8, y - h * .8, x + b * h + h * .3, y - h * .74, 1.6, .7, .2); } yield;
    for (let i = 0; i < 9; i++) { const x = (i + .3 + R() * .5) / 9 * W; if (f3(x) < H - 14) pine(x, f3(x) + 4, rr(56, 96), rr(-.4, .4), .9); yield; } boat(.545 * W, 254, 1.5, .92); boat(.29 * W, 246, 1, .7); boat(.82 * W, 250, 1.15, .8); birds(.565 * W, 74, 9, .95); birds(.11 * W, 66, 6, .9);
    for (let i = 0; i < 520; i++) { g.fillStyle = 'rgba(255,255,255,' + rr(.5, 1).toFixed(2) + ')'; g.beginPath(); g.arc(R() * W, R() * 240, rr(.6, 1.7), 0, TAU); g.fill(); } yield;
  },
  *xia(M) {
    disc(.51 * W, 60, 32, 'rgba(206,84,46,.9)', .88); for (let i = 0; i < 34; i++) wash(R() * W, rr(90, 220), rr(120, 280), rr(30, 70), i % 3 ? 'rgba(214,142,96,.7)' : 'rgba(176,96,72,.6)', rr(.25, .5)); yield;
    const f1 = x => 178 - (fn(x, 16, 171, 4) * .74 + an(x, 60, 172) * .26) * 106; yield* range(f1, 100, .22, 400, { s: 171, lw: 1.3, cw: 1.3 }); mists(14, 176, 222, .82); yield;
    const K = [[.452, 78, 160, 5], [.487, 44, 118, 4.6], [.195, 84, 148, 5], [.232, 46, 100, 4], [.695, 80, 156, 5], [.735, 50, 108, 4.4], [.945, 74, 138, 5], [.03, 50, 96, 4], [.58, 60, 66, 3], [.84, 58, 72, 3.4]], f2 = peaks(K, 238, 20, 191);
    yield* range(f2, 136, .66, 1500, { s: 191, lw: 3.2, cw: 2.6, moss: 420, clear: 190, w: 1 }); yield* bones(K, f2, 238, .58, 6); foot(242, 34); for (const p of K) wash(p[0] * W, 238 - p[2] * .55, p[1] * 1.25, p[2] * .62, 'rgba(206,112,70,.8)', .55); for (let i = 0; i < 230; i++) { const x = R() * W, y = f2(x), d = H - y; if (d < 100 || abs(f2(x + 30) - f2(x - 30)) > 60) continue; const Y = y + rr(16, 90), l = rr(18, 60); line(x - l / 2, Y, x + l / 2, Y + rr(-2, 3), rr(.7, 1.9), rr(.2, .45), .03); if ((i & 31) === 31) yield; } mists(18, 228, 262, .92); yield;     // 丹霞：橫著一層一層
    const f3 = x => 280 - (fn(x, 24, 211, 4) * .7 + an(x, 60, 213) * .3) * 58 * (.3 + pn(x, 9, 215)); yield* range(f3, 44, .80, 700, { s: 211, lw: 2.8, moss: 620 });
    for (const c of [.435, .468, .515, .56, .60, .17, .21, .26, .30, .65, .69, .75, .80, .92, .97, .05, .11]) { const x = (c + rr(-.006, .006)) * W, y = f3(x) + 4, h = rr(56, 118), ln = rr(-.3, .3); brush([[x, y, h * .075], [x + ln * h * .3, y - h * .35, h * .05], [x + ln * h * .5, y - h * .7, h * .025]], .88, { rough: .25 }); for (let j = 0; j < 7; j++) { const a = -PI / 2 + ln * .4 + rr(-1.2, 1.2), t = rr(.35, .75), bx = x + ln * h * .6 * t, by = y - h * t, l = h * rr(.24, .42), ex = bx + cos(a) * l, ey = by + sin(a) * l; line(bx, by, ex, ey, h * .014, .82, .12); put(SP.dots[j % 3], ex, ey, h * .52, h * .34, .62); wash(ex, ey, h * .36, h * .25, 'rgba(196,58,34,.95)', .62); } yield; }
    cloudLines(.61 * W, 104, 1.1, .5); cloudLines(.14 * W, 92, 1, .5); house(.535 * W, f3(.535 * W) + 5, 1.3, .86); birds(.565 * W, 56, 8, 1); birds(.27 * W, 60, 5, .9); yield* waters(272, .3, 60);
  },
  *ye(M) {
    disc(.485 * W, 66, 46, 'rgba(255,250,20,.95)', .95); yield; g.strokeStyle = 'rgba(0,0,0,.6)'; near(.485 * W, 80, ox => { g.lineWidth = 1.6; g.beginPath(); g.arc(.485 * W + ox, 66, 47, 0, TAU); g.stroke(); });
    const f1 = x => 184 - (fn(x, 15, 231, 4) * .74 + an(x, 60, 232) * .26) * 112; yield* range(f1, 100, .26, 400, { s: 231, lw: 1.4 }); yield;
    const K = [[.45, 60, 130, 2], [.52, 54, 96, 2], [.20, 70, 140, 2], [.70, 70, 150, 2], [.94, 66, 134, 2], [.83, 50, 80, 2], [.06, 50, 90, 2]], f2 = peaks(K, 226, 30, 251); yield* range(f2, 92, .62, 1600, { s: 251, lw: 2.8, moss: 500, clear: 130, w: 1 }); yield* bones(K, f2, 226, .58, 7); foot(228, 30);
    yield* waters(224, .55, 380); wash(.485 * W, 256, 74, 22, 'rgba(255,250,20,.8)', .5); boat(.520 * W, 258, 1.2, .9); cloudLines(.60 * W, 86, 1.2, .5); cloudLines(.27 * W, 80, 1.1, .5); cloudLines(.78 * W, 70, 1, .5); for (let i = 0; i < 7; i++) { const x = (i + .2 + R() * .5) / 7 * W; if (abs(x / W - .37) > .035 && abs(x / W - .52) > .02) pine(x, 290, rr(80, 130), rr(-.4, .4), .85); yield; } birds(.555 * W, 60, 5, .9);
  }
};

// ---- 工作佇列：DR._paint(mood) 開始；DR._paintStep(ms) 每幀做一點；DR._tex 好了才畫 ----
const T = DR._tex = { ink: null, col: null, mood: '', ready: false, seals: new Float32Array(8), ms: 0 };
let job = null, buf = null, step = 0;
function* art(mood) {
  const M = MOODS[mood]; sd = 7000 + Object.keys(MOODS).indexOf(mood) * 977; seals.length = 0;
  if (!cv) { [cv, g] = canvas(W, H); [c2, k2] = canvas(CW, CH); yield; } if (!SP) { SP = sprites(); yield; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); k2.fillStyle = '#fff'; k2.fillRect(0, 0, CW, CH); yield;
  yield* SCENE[mood](M);
  // 題字：先把底下的墨洗淡，再落兩個大字、一行小字、兩方印
  const x = .372 * W; put(SP.mist, x, 128, 330, 330, .92); put(SP.mist, x, 150, 250, 300, .9); yield; hanzi(M.ch[0], x, 74, 104, .95); hanzi(M.ch[1], x, 184, 108, .95); yield; inscription(M.line, x + (DR._flip ? 78 : -78), 44, 17); seal(x - 74, 238, 30, 0); seal(x + 76, 236, 22, 1); yield;
  const x2 = .885 * W; put(SP.mist, x2, 96, 220, 210, .85); inscription(M.line, x2, 34, 17); seal(x2, 196, 22, 1); yield;
  T.seals.fill(-1); for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) T.seals[i * 4 + k] = seals[i][k];
}
function* work(mood) {
  yield* art(mood);
  // 上傳：一次 512 px 寬
  if (!T.ink) { gl.activeTexture(gl.TEXTURE7); T.ink = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T.ink); gl.texStorage2D(gl.TEXTURE_2D, 9, gl.R8, W, H); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const ex = gl.getExtension('EXT_texture_filter_anisotropic'); if (ex) gl.texParameteri(gl.TEXTURE_2D, ex.TEXTURE_MAX_ANISOTROPY_EXT, 4); T.col = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T.col); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, CW, CH); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.activeTexture(gl.TEXTURE0); yield; }
  buf = buf || new Uint8Array(512 * H);
  for (let i = 0; i < W; i += 512) { const D = g.getImageData(i, 0, 512, H).data; for (let j = 0, n = 512 * H; j < n; j++) buf[j] = 255 - D[j * 4]; yield; pix(); gl.bindTexture(gl.TEXTURE_2D, T.ink); gl.texSubImage2D(gl.TEXTURE_2D, 0, i, 0, 512, H, gl.RED, gl.UNSIGNED_BYTE, buf); gl.activeTexture(gl.TEXTURE0); yield; }
  { const D = k2.getImageData(0, 0, CW, CH).data; pix(); gl.bindTexture(gl.TEXTURE_2D, T.col); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, CW, CH, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(D.buffer)); gl.activeTexture(gl.TEXTURE0); } yield;
  gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, T.ink); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0);
}
let al = null;
function pix() { if (al == null) al = gl.getParameter(gl.UNPACK_ALIGNMENT); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.activeTexture(gl.TEXTURE7); }
DR._paint = mood => { if (T.mood === mood && (T.ready || job)) return; T.mood = mood; T.ready = false; T.ms = 0; job = work(mood); step = 0; };
const flush = DR._flush = () => { if (g) g.getImageData(0, 0, 1, 1); if (k2) k2.getImageData(0, 0, 1, 1); };      // 瀏覽器把畫圖指令攢著一次做，會攢出 40 ms 的一頓：每一小步都叫它當場做完
DR._paintStep = ms => {
  if (!job) return; const t0 = performance.now(); let n = 0;
  try { for (;;) { const s0 = performance.now(), r = job.next(); flush(); const d = performance.now() - s0; n++; if (d > (DR.stats.worst || 0)) DR.stats.worst = +d.toFixed(2); if (r.done) { job = null; T.ready = true; cv = g = c2 = k2 = SP = buf = null; break; } if (performance.now() - t0 >= ms) break; } } catch (e) { job = null; XX.logErr('duelRing:paint', e); }
  if (al != null) { gl.pixelStorei(gl.UNPACK_ALIGNMENT, al); al = null; } T.ms += performance.now() - t0; step += n;
};
DR.stats = { worst: 0 }; DR._art = art; DR._canvas = () => [cv, c2];      // 看樣用（tools）
