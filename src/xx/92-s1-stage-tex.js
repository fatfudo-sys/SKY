// 92-s1-stage-tex.js — 舞台的刻紋與雜訊：十七層高度圖（回紋、雷紋、獸面、祥雲、蓮瓣、鱗、八卦、卷草、木、石、錘痕、靈紋、海水、磚、連珠、圓牌），全部用畫布與算式畫出。
//   每層存成 RGBA：法線 xy、高、凹處。圖塊左右（多半也上下）相接。
const XX = window.XX, CS = XX && XX._cs; if (!CS) return;
const { TAU, clamp, lerp, sm } = CS.u, sin = Math.sin, cos = Math.cos, fl = Math.floor, abs = Math.abs;
const L = CS.L = { PLAIN: 0, MEANDER: 1, LEI: 2, TAOTIE: 3, CLOUD: 4, LOTUS: 5, SCALE: 6, BAGUA: 7, VINE: 8, WOOD: 9, STONE: 10, HAMMER: 11, RUNE: 12, WAVE: 13, BRICK: 14, BEAD: 15, SEAL: 16 };
CS.LAYERS = 17;
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;
const vn = (x, y, p) => { const i = fl(x), j = fl(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = mod(i, p), b = mod(i + 1, p), c = mod(j, p), d = mod(j + 1, p); return lerp(lerp(h2(a, c), h2(b, c), u), lerp(h2(a, d), h2(b, d), u), v); };
const fb = (x, y, p, o) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * vn(x * p + i * 7, y * p + i * 13, p); p *= 2; a *= .5; } return s; };
const vor = (x, y, p, j) => { const i = fl(x * p), k = fl(y * p); let a = 9, b = 9, id = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const X = mod(i + u, p), Y = mod(k + v, p), dx = i + u + .5 + (h2(X, Y) - .5) * j - x * p, dy = k + v + .5 + (h2(X + 57, Y + 91) - .5) * j - y * p, d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; id = h2(X + 11, Y + 5); } else if (d < b) b = d; } return [a, b, id]; };

// ---- 畫布層：白是凸。單位是 0..1 的圖塊（y 向上），w9 會把畫面接成無縫 ----
const line = (g, P, w, close) => { g.lineWidth = w; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (close) g.closePath(); g.stroke(); };
const spiral = (g, x, y, r, turns, a0, dir, w) => { const P = [], n = 40; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + dir * t * turns * TAU, q = r * (1 - t * .9); P.push([x + cos(a) * q, y + sin(a) * q]); } line(g, P, w); };
const w9 = (g, fn) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { g.save(); g.translate(i, j); fn(g); g.restore(); } };
const wx = (g, fn) => { for (let i = -1; i <= 1; i++) { g.save(); g.translate(i, 0); fn(g); g.restore(); } };
const rails = g => { g.fillRect(-1, .015, 3, .045); g.fillRect(-1, .94, 3, .045); };
const lei = (g, x, y, s, w, m) => line(g, [[0, 0], [1, 0], [1, 1], [0, 1], [0, .3], [.7, .3], [.7, .7], [.32, .7], [.32, .55]].map(p => [x + (m ? 1 - p[0] : p[0]) * s, y + p[1] * s]), w);
// 如意雲頭：兩個對卷，尾巴拖出去
const ruyi = (g, x, y, s, rot, w) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); w /= s; for (const m of [1, -1]) { g.save(); g.scale(m, 1); spiral(g, .30, .06, .27, 1.55, Math.PI * .92, -1, w); g.restore(); } g.lineWidth = w; g.beginPath(); g.moveTo(-.57, .10); g.bezierCurveTo(-.62, -.35, -.16, -.40, 0, -.22); g.bezierCurveTo(.16, -.40, .62, -.35, .57, .10); g.stroke(); g.beginPath(); g.moveTo(-.06, -.30); g.bezierCurveTo(-.10, -.62, .35, -.62, .75, -.88); g.moveTo(.10, -.32); g.bezierCurveTo(.12, -.50, .45, -.50, .80, -.70); g.stroke(); g.restore(); };
const draw = {
  1: g => { rails(g); const n = 4, s = .74 / 1, u = 1 / n; for (let i = 0; i < n; i++) { const x = i * u, a = .13, b = .87, k = (y) => a + (b - a) * y, X = t => x + u * t; line(g, [[0, 0], [.94, 0], [.94, 1], [.16, 1], [.16, .28], [.72, .28], [.72, .74], [.40, .74], [.40, .52], [.55, .52]].map(p => [X(p[0]), k(p[1])]), .034); line(g, [[X(.0), k(0)], [X(1), k(0)]], .034); } void s; },
  2: g => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) lei(g, i / 8 + .018, j / 8 + .018, .089, .018, (i + j) & 1); },
  3: g => {       // 獸面：左右相對，眉、角、目、鼻樑、頰、爪，底是細雷紋
    g.globalAlpha = .34; for (let i = 0; i < 12; i++) for (let j = 1; j < 11; j++) lei(g, i / 12 + .012, j / 12 + .012, .058, .012, (i + j) & 1); g.globalAlpha = 1; rails(g);
    const blob = (P, w) => { g.beginPath(); P.forEach((p, i) => i ? g.bezierCurveTo(...p) : g.moveTo(...p)); g.closePath(); g.fillStyle = '#000'; g.lineWidth = .05; g.strokeStyle = '#000'; g.stroke(); g.fillStyle = '#b8b8b8'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = w || .018; g.stroke(); g.fillStyle = '#fff'; };
    for (const m of [1, -1]) { g.save(); g.translate(.5, 0); g.scale(m, 1);
      blob([[.07, .74], [.10, .92, .30, .93, .40, .86], [.47, .80, .47, .66, .38, .63], [.33, .62, .31, .69, .35, .72], [.28, .80, .16, .76, .15, .68]]); spiral(g, .375, .735, .06, 1.2, 0, 1, .016);
      blob([[.08, .60], [.15, .69, .30, .66, .36, .56], [.28, .60, .17, .58, .10, .53]]);
      blob([[.10, .47], [.14, .57, .28, .57, .33, .46], [.27, .38, .15, .38, .10, .47]]); g.beginPath(); g.arc(.215, .475, .047, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(.215, .475, .018, 0, TAU); g.fillStyle = '#000'; g.fill(); g.fillStyle = '#fff';
      blob([[.05, .27], [.12, .36, .26, .35, .37, .40], [.46, .43, .47, .28, .40, .20], [.36, .14, .26, .16, .28, .23], [.20, .27, .12, .22, .13, .13], [.08, .12, .05, .19, .05, .27]]); spiral(g, .375, .30, .062, 1.3, 1, -1, .016); line(g, [[.14, .27], [.17, .19], [.20, .27]], .018); line(g, [[.42, .52], [.47, .60], [.44, .50], [.485, .46]], .02); g.restore(); }
    blob([[.455, .90], [.47, .84, .465, .60, .45, .48], [.42, .38, .43, .30, .47, .30], [.49, .27, .51, .27, .53, .30], [.57, .30, .58, .38, .55, .48], [.535, .60, .53, .84, .545, .90], [.52, .95, .48, .95, .455, .90]], .02);
  },
  4: g => w9(g, () => { ruyi(g, .26, .30, .30, .1, .026); ruyi(g, .76, .78, .30, -.12, .026); ruyi(g, .74, .27, .20, 2.9, .022); ruyi(g, .24, .77, .20, 3.3, .022); }),
  5: g => { const n = 4; for (let k = 0; k < 2; k++) wx(g, () => { for (let i = 0; i < n; i++) { const x = (i + (k ? .5 : 0)) / n, w = 1 / n, p = s => { g.beginPath(); g.moveTo(x + w * (.5 - .47 * s), .02); g.bezierCurveTo(x + w * (.5 - .62 * s), .45 * s + .02, x + w * (.5 - .36 * s), .72 * s + .04, x + w * .5, (k ? .96 : .76) * s + .02); g.bezierCurveTo(x + w * (.5 + .36 * s), .72 * s + .04, x + w * (.5 + .62 * s), .45 * s + .02, x + w * (.5 + .47 * s), .02); }; g.fillStyle = '#000'; p(1.04); g.fill(); const gr = g.createLinearGradient(0, 0, 0, 1); gr.addColorStop(0, '#444'); gr.addColorStop(.9, '#c8c8c8'); g.fillStyle = gr; p(1); g.fill(); g.lineWidth = .016; p(1); g.stroke(); g.lineWidth = .010; p(.74); g.stroke(); line(g, [[x + w * .5, .08], [x + w * .5, .46]], .010); g.fillStyle = '#fff'; } }, k); },
  7: g => { rails(g); const T = [7, 3, 5, 1, 0, 4, 2, 6]; for (let i = 0; i < 8; i++) { const x = (i + .5) / 8; for (let k = 0; k < 3; k++) { const y = .30 + k * .17; if (T[i] >> k & 1) g.fillRect(x - .042, y, .084, .075); else { g.fillRect(x - .042, y, .034, .075); g.fillRect(x + .008, y, .034, .075); } } g.beginPath(); g.arc(i / 8 + (i ? 0 : 0), .5, .011, 0, TAU); g.fill(); } g.beginPath(); g.arc(1, .5, .011, 0, TAU); g.fill(); },
  8: g => { rails(g); wx(g, () => { const P = []; for (let i = 0; i <= 40; i++) P.push([i / 40, .5 + .20 * sin(i / 40 * TAU)]); line(g, P, .030); for (const [x, y, d, a] of [[.25, .47, 1, 1.6], [.75, .53, -1, -1.6]]) { spiral(g, x, y, .20, 1.5, a, d, .026); g.beginPath(); g.ellipse(x, y, .035, .035, 0, 0, TAU); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * .17, .5 + d * .27, .062, .022, s * d * .6, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x + s * .09, .5 + d * .33, .05, .018, s * d * 1.0, 0, TAU); g.fill(); } } }); },
  12: g => {      // 靈紋：自造的符篆筆畫，不成字
    const R = CS.rng(77); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i / 4 + .125, y = j / 4 + .125, s = .082, k = R() * 4 | 0, p = (P, w) => line(g, P.map(q => [x + q[0] * s, y + q[1] * s]), w || .014); p([[-.8, .9], [.8, .9]]); p([[0, 1.05], [0, -.9 + k * .1]]); if (k === 0) { p([[-.8, .4], [-.8, -.4], [.8, -.4], [.8, .4], [-.8, .4]]); spiral(g, x, y - s * .75, s * .35, 1.2, 0, 1, .012); } else if (k === 1) { p([[-.7, .5], [-.9, 0], [-.3, .1], [-.8, -.8]]); p([[.7, .5], [.9, 0], [.3, .1], [.8, -.8]]); } else if (k === 2) { spiral(g, x - s * .45, y, s * .4, 1.3, 0, 1, .012); spiral(g, x + s * .45, y, s * .4, 1.3, Math.PI, -1, .012); p([[-.8, -.7], [.8, -.7]]); } else { p([[-.8, .45], [.8, .45]]); p([[-.6, .1], [.6, .1]]); p([[-.8, -.3], [-.4, -.8], [0, -.4], [.4, -.8], [.8, -.3]]); } }
  },
  16: g => {      // 圓牌：太極居中，外一圈八卦，緣上連珠
    const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(.5, .5, r, 0, TAU); g.stroke(); }, T = [7, 3, 5, 1, 0, 4, 2, 6]; ring(.475, .016); ring(.245, .014); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; g.beginPath(); g.arc(.5 + cos(a) * .443, .5 + sin(a) * .443, .010, 0, TAU); g.fill(); }
    for (let i = 0; i < 8; i++) { g.save(); g.translate(.5, .5); g.rotate(i / 8 * TAU); for (let k = 0; k < 3; k++) { const y = .285 + k * .046, w = .070 + k * .010; if (T[i] >> k & 1) g.fillRect(-w, y, w * 2, .026); else { g.fillRect(-w, y, w * .78, .026); g.fillRect(w * .22, y, w * .78, .026); } } g.restore(); }
    g.save(); g.translate(.5, .5); g.rotate(-.5); const r = .205; g.beginPath(); g.arc(0, 0, r, -TAU / 4, TAU / 4); g.arc(0, r / 2, r / 2, TAU / 4, -TAU / 4, true); g.arc(0, -r / 2, r / 2, TAU / 4, -TAU / 4); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(0, -r / 2 , r * .16, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, r / 2, r * .16, 0, TAU); g.fill(); g.lineWidth = .012; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.restore(); },
  15: g => { g.fillRect(-1, .02, 3, .10); g.fillRect(-1, .88, 3, .10); for (let i = 0; i < 8; i++) { const x = (i + .5) / 8, r = g.createRadialGradient(x, .5, 0, x, .5, .062); r.addColorStop(0, '#fff'); r.addColorStop(.6, '#ccc'); r.addColorStop(1, '#333'); g.fillStyle = r; g.save(); g.translate(0, .5); g.scale(1, 4.6); g.translate(0, -.5); g.beginPath(); g.arc(x, .5, .062, 0, TAU); g.fill(); g.restore(); } }
};
const calc = {
  0: (x, y) => .5 + .5 * (fb(x, y, 24, 3) - .45),
  6: (x, y) => { let best = 0; for (let k = 0; k < 2; k++) { const n = 8, X = x * n + (k ? .5 : 0), Y = y * n + (k ? .5 : 0), u = X - fl(X) - .5, v = Y - fl(Y); const d = Math.hypot(u * 1.05, (v - .62) * .86) / .62; if (d < 1) { const h = (.45 + .55 * (1 - v)) * (1 - d ** 6) * (1 - .22 * Math.exp(-u * u * 90)) - .16 * sm(.70, .78, d) * (1 - sm(.80, .86, d)); best = Math.max(best, h); } } return best; },
  9: (x, y) => { const w = fb(x, y, 4, 2), g = y * 1 + .05 * sin(x * TAU + w * 5), r = Math.sin((fb(x * .25, g, 16, 2) * 14 + g * 10 | 0) + fb(x * .5, y, 32, 2) * 9); const f = vn(x * 6, y * 96, 96); return .5 + .22 * r + .28 * (f - .5); },
  10: (x, y) => { const v = vor(x + .03 * fb(x, y, 8, 2), y, 5, .8), e = v[1] - v[0]; return sm(.0, .22, e) * (.62 + .22 * v[2]) + .20 * (fb(x, y, 12, 4) - .4); },
  11: (x, y) => { const v = vor(x, y, 14, .95); return .45 + .55 * Math.min(1, v[0] * v[0] * 1.6) + .10 * (vn(x * 64, y * 64, 64) - .5); },
  13: (x, y) => { let r = 0; for (let k = 3; k >= 0; k--) { const n = 4, X = x * n + (k & 1 ? .5 : 0), Y = y * n * 2 + 0, j = fl(Y), row = j - k, ox = (row & 1) ? .5 : 0, u = mod(x * n + ox, 1) - .5, v = Y - row; void X; const d = Math.hypot(u, v * .5); if (d < .56 && k >= 0) { r = .30 + .65 * (.5 + .5 * cos(d * TAU * 5.4)) * (1 - .3 * d); } } return r; },
  14: (x, y) => { const n = 8, r = fl(y * n), u = x * 4 + (r & 1 ? .5 : 0), a = u - fl(u), b = y * n - r, e = Math.min(Math.min(a, 1 - a) * 2, Math.min(b, 1 - b)); return sm(.03, .16, e) * (.68 + .22 * h2(mod(fl(u), 4), r)) + .22 * (fb(x, y, 20, 3) - .42); }
};
/** 逐層產生器：每層做完讓一次路 */
CS.patterns = function* (N) {
  const out = new Uint8Array(N * N * 4 * CS.LAYERS), cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d', { willReadFrequently: true }), H = new Float32Array(N * N), W = new Float32Array(N * N), T = new Float32Array(N * N);
  const blur = (s, d, r) => { const k = 1 / (2 * r + 1); for (let y = 0; y < N; y++) { let a = 0; const o = y * N; for (let i = -r; i <= r; i++) a += s[o + mod(i, N)]; for (let x = 0; x < N; x++) { T[o + x] = a * k; a += s[o + (x + r + 1) % N] - s[o + (x - r + N) % N]; } } for (let x = 0; x < N; x++) { let a = 0; for (let i = -r; i <= r; i++) a += T[mod(i, N) * N + x]; for (let y = 0; y < N; y++) { d[y * N + x] = a * k; a += T[((y + r + 1) % N) * N + x] - T[((y - r + N) % N) * N + x]; } } };
  for (let l = 0; l < CS.LAYERS; l++) {
    if (draw[l]) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.setTransform(N, 0, 0, N, 0, 0); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; draw[l](g); const d = g.getImageData(0, 0, N, N).data; for (let i = 0; i < N * N; i++) H[i] = d[i * 4] / 255; blur(H, H, Math.max(1, N >> 8)); blur(H, H, Math.max(1, N >> 9)); }
    else { const f = calc[l]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] = f(x / N, y / N); if (l === 6) blur(H, H, 1); }
    blur(H, W, N >> 5); const K = N / 256 * 2.6, o0 = l * N * N * 4;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, dx = (H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N]) * K, dy = (H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x]) * K, o = o0 + i * 4; out[o] = clamp(127.5 + dx * 90, 0, 255); out[o + 1] = clamp(127.5 + dy * 90, 0, 255); out[o + 2] = clamp(H[i] * 255, 0, 255); out[o + 3] = clamp(127.5 + (H[i] - W[i]) * 200, 0, 255); }
    yield l;
  }
  return out;
};
/** 週期雜訊 RGBA：低頻、中頻、高頻、斑 */
CS.noise = N => { const o = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, u = x / N, v = y / N; o[i] = fb(u, v, 4, 4) * 272; o[i + 1] = fb(u + .3, v + .7, 8, 4) * 272; o[i + 2] = fb(u, v, 32, 2) * 330; const w = vor(u, v, 10, .9); o[i + 3] = clamp(w[0] * 230, 0, 255); } return o; };
