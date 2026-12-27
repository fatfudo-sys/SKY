// 99-rp-sect-1-ridge.js — 洞府屋脊：正脊、垂脊、戧脊順著屋面彎，脊身有束腰與圓頂；脊端是一尾回捲的鴟吻，翼角末端一路收細翹起。
//   Q.roof 的 fine：1 才用這一套（比原來一節一節的方條少三角形）；ends: 'fish' 鴟吻 | 'cloud' 雲頭；beasts：翼角上幾隻小獸；trim：脊身中間嵌的一道顏色。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, Kt = IN && IN.kit; if (!Kt) return;
const { M, parts: Q } = Kt, PI = Math.PI, TAU = PI * 2, cos = Math.cos, sin = Math.sin, hyp = Math.hypot, lerp = (a, b, t) => a + (b - a) * t;
const nrm = a => { const l = hyp(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// 沿 P 掃出一道脊：prof 是半邊的剖面 [[離中線, 高], …]（由下往上，最後一點在中線上），左右對稱；k(t) 粗細
const PROF = [[.50, -.35], [.50, .10], [.36, .20], [.33, .60], [.46, .70], [.42, .92], [.22, 1.06], [0, 1.10]], LITE = [[.50, -.35], [.46, .55], [.30, .98], [0, 1.08]];
const sweep = Q.sweep = (b, P, w, h, prof, k) => {
  const F = prof.concat(prof.slice(0, -1).reverse().map(q => [-q[0], q[1]])), n = F.length, N = []; for (let i = 0; i < n; i++) { const a = F[Math.max(0, i - 1)], c = F[Math.min(n - 1, i + 1)], dx = (c[0] - a[0]) * w, dy = (c[1] - a[1]) * h, l = hyp(dx, dy) || 1; N.push([dy / l, -dx / l]); }
  const i0 = b.nv; b.need(P.length * n + n * 2 + 4, (P.length - 1) * (n - 1) * 6 + n * 6); let v = 0; const fr = [];
  for (let i = 0; i < P.length; i++) { const p = P[i], t = nrm([P[Math.min(P.length - 1, i + 1)][0] - P[Math.max(0, i - 1)][0], P[Math.min(P.length - 1, i + 1)][1] - P[Math.max(0, i - 1)][1], P[Math.min(P.length - 1, i + 1)][2] - P[Math.max(0, i - 1)][2]]), s = nrm(crs(t, [0, 1, 0])), u = crs(s, t), z = k ? k(i / (P.length - 1)) : 1; if (i) v += hyp(p[0] - P[i - 1][0], p[1] - P[i - 1][1], p[2] - P[i - 1][2]); fr.push([p, s, u, z, t]);
    let q = 0; for (let j = 0; j < n; j++) { const a = F[j][0] * w * z, c = F[j][1] * h * z, m = N[j]; if (j) q += hyp((F[j][0] - F[j - 1][0]) * w, (F[j][1] - F[j - 1][1]) * h); b.V(p[0] + s[0] * a + u[0] * c, p[1] + s[1] * a + u[1] * c, p[2] + s[2] * a + u[2] * c, s[0] * m[0] + u[0] * m[1], s[1] * m[0] + u[1] * m[1], s[2] * m[0] + u[2] * m[1], t[0], t[1], t[2], q, v, j < 1 || j > n - 2 ? .55 : Math.min(1, .82 + .18 * Math.max(0, F[j][1]))); } }
  for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i0 + i * n + j; b.Q(a, a + 1, a + n + 1, a + n); }
  for (const e of [0, P.length - 1]) { const [p, s, u, z, t] = fr[e], g = e ? 1 : -1, c0 = b.V(p[0] + u[0] * h * z * .4, p[1] + u[1] * h * z * .4, p[2] + u[2] * h * z * .4, t[0] * g, t[1] * g, t[2] * g, s[0], s[1], s[2], 0, 0, .8); for (let j = 0; j < n; j++) { const a = F[j][0] * w * z, c = F[j][1] * h * z; b.V(p[0] + s[0] * a + u[0] * c, p[1] + s[1] * a + u[1] * c, p[2] + s[2] * a + u[2] * c, t[0] * g, t[1] * g, t[2] * g, s[0], s[1], s[2], a, c, .8); } for (let j = 0; j < n - 1; j++) g > 0 ? b.T(c0, c0 + 1 + j, c0 + 2 + j) : b.T(c0, c0 + 2 + j, c0 + 1 + j); }
};
// 一片有厚度的剪影：O 是輪廓（逆時針），中間鼓起；放在 (x, y, z)，向 +x（s = −1 向 −x）
const blade = Q.blade = (b, O, T, s) => {      // T：每個輪廓點的半厚
  const n = O.length, c = O.reduce((a, q) => [a[0] + q[0] / n, a[1] + q[1] / n], [0, 0]);
  for (const g of [-1, 1]) { const i0 = b.nv; b.need(n * 2 + 1, n * 9); b.V(s * c[0], c[1], g * T * 1.25, 0, 0, g, 1, 0, 0, c[0], c[1], 1); for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const p = O[i], m = k ? 1 : .68, x = lerp(c[0], p[0], m), y = lerp(c[1], p[1], m), dx = p[0] - c[0], dy = p[1] - c[1], l = hyp(dx, dy) || 1, e = k ? .82 : .30; const nn = nrm([s * dx / l * e, dy / l * e, g * (k ? .45 : .9)]); b.V(s * x, y, g * T * (k ? .12 : 1.05), nn[0], nn[1], nn[2], 1, 0, 0, x, y, k ? .78 : .95); }
    const f = g * s > 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = i0 + 1 + i, d = i0 + 1 + j, A = a + n, B = d + n; if (f) { b.T(i0, a, d); b.T(a, A, B); b.T(a, B, d); } else { b.T(i0, d, a); b.T(a, B, A); b.T(a, d, B); } } }
};
// 鴟吻：張口含脊，尾巴高高捲回來；雲頭：三重捲雲
const FISH = [[-.34, -.04], [.10, -.10], [.34, .02], [.40, .24], [.32, .44], [.34, .66], [.42, .90], [.38, 1.12], [.20, 1.26], [-.02, 1.24], [-.13, 1.10], [-.06, .98], [.08, 1.02], [.14, .94], [.08, .78], [-.04, .62], [-.16, .46], [-.34, .38], [-.46, .26], [-.30, .18]], CLOUD = [[-.40, -.06], [.12, -.10], [.40, .02], [.50, .22], [.42, .42], [.24, .46], [.17, .36], [.12, .52], [.20, .70], [.10, .86], [-.08, .86], [-.16, .72], [-.12, .56], [-.22, .44], [-.40, .36]];
Q.finial = (b, kind, k, T, s) => { const O = (kind === 'cloud' ? CLOUD : FISH).map(p => [p[0] * k, p[1] * k]); blade(b, O, T, s); };
Q.fineRidge = function (b, lod, R, o) {      // o：{ rx, y9, rw, wid, dep, Y, hip: [t0, t1] 或 null, up, gable: [t0, x] 或 null, ew, ed }
  const L0 = lod === 0, rich = !!R.rich, RC = R.rtint || Q.TC.ridge, pf = L0 ? PROF : LITE, w = rich ? .30 : .23, h = rich ? .40 : .25, { rx, y9, Y, wid, dep } = o, tr = R.trim;
  if (!o.skirt) {
    const n = L0 ? 10 : 6, sag = Math.min(.16, rx * .035), ry = x => y9 - .06 + sag * Math.pow(Math.abs(x / rx), 2.4), P = []; for (let i = 0; i <= n; i++) { const x = lerp(-rx, rx, i / n); P.push([x, ry(x), 0]); } b.mat(M.RIB, RC).aux(0); b.seed(41); sweep(b, P, w, h, pf);
    if (tr && L0) { b.mat(M.CERAMIC, tr).aux(0); for (const s of [-1, 1]) { const S = P.map(p => [p[0], p[1] + h * .40, s * w * .345]); for (let i = 0; i < n; i++) { const a = S[i], c = S[i + 1], g = h * .10; s > 0 ? b.face([a[0], a[1] - g, a[2]], [c[0], c[1] - g, c[2]], [c[0], c[1] + g, c[2]], [a[0], a[1] + g, a[2]], 0, 0) : b.face([c[0], c[1] - g, c[2]], [a[0], a[1] - g, a[2]], [a[0], a[1] + g, a[2]], [c[0], c[1] + g, c[2]], 0, 0); } } }
    const k = (rich ? .86 : .52) * (R.endK || 1); b.mat(M.RIB, R.ends ? R.etint || RC : RC).aux(0); for (const s of [-1, 1]) { b.push(s * (rx - .10 * k), ry(rx) - .02, 0); Q.finial(b, R.ends || (rich ? 'fish' : 'cloud'), k, rich ? .13 : .095, s); b.pop(); }
  }
  const rib = (f, t0, t1, tip, k) => { const n = L0 ? 7 : 4, W = w * .72 * k, H = h * .74 * k; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const P = []; for (let i = n; i >= 0; i--) { const p = f(lerp(t0, t1, i / n)); P.push([sx * p[0], p[1], sz * p[2]]); } if (tip) { const a = P[P.length - 1], c = P[P.length - 2], d = nrm([a[0] - c[0], 0, a[2] - c[2]]), q = (rich ? 1.15 : .85) * (R.tipK || 1); P.push([a[0] + d[0] * .13 * q, a[1] + .075 * q, a[2] + d[2] * .13 * q], [a[0] + d[0] * .24 * q, a[1] + .20 * q, a[2] + d[2] * .24 * q], [a[0] + d[0] * .29 * q, a[1] + .36 * q, a[2] + d[2] * .29 * q]); }
      b.mat(M.RIB, RC).aux(0); b.seed(31); const m = P.length - 1; sweep(b, P, W, H, pf, tip ? t => { const i = t * m; return i < m - 2.5 ? 1 : lerp(1, .22, (i - m + 2.5) / 2.5); } : null);
      if (tip && R.beasts && L0) for (let i = 0; i < R.beasts; i++) { const t = .07 + i * .055, p = f(t); b.mat(M.CERAMIC, R.btint || RC).aux(0); b.lathe(sx * p[0], p[1] + H * .95, sz * p[2], [[.05, 0], [.06, .05], [.035, .12], [.05, .17], [.02, .24], [0, .25]], 6); } } };
  if (o.hip) rib(t => [wid(t), Y(1, t) + .02, dep(t)], o.hip[0], o.hip[1], 1, 1);
  if (o.gable) rib(t => [o.gable[1], Y(1, t) + .02, dep(t)], o.gable[0], 1, 0, o.gable[2] || 1);
};
void TAU; void cos; void sin; void PI;
})();
