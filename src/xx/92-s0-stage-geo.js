// 92-s0-stage-geo.js — 丹爐／煉器爐舞台的模型工具：車削、管、倒角方、擠出、雕塑（圓錐平滑相聯後取面）、蓋章。只產生頂點與索引，不碰 WebGL。
//   座標：公尺，y 向上，爐心在原點，鏡頭在 +z。說明見 docs/modules/craftstage.md
const XX = window.XX; if (!XX) return;
const CS = XX._cs = {}, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, max = Math.max, min = Math.min;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
CS.rng = a => () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
CS.u = { PI, TAU, clamp, lerp, sm };

// 樣條：點的第三（平面）或第四（空間）個元素為 1 表示折角。回傳加密後的點
CS.spline = (P, k, dim) => {
  dim = dim || 2; const out = [], n = P.length, f = p => p[dim] ? 1 : 0;
  for (let i = 0; i < n - 1; i++) {
    const b = P[i], c = P[i + 1], a = f(b) || !i ? b : P[i - 1], d = f(c) || i === n - 2 ? c : P[i + 2];
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, q = []; for (let e = 0; e < dim; e++) q.push(.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t2 + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t3)); q.push(j ? 0 : f(b)); out.push(q); }
  }
  out.push(P[n - 1].slice(0, dim).concat(f(P[n - 1]))); return out;
};
CS.path = (P, n) => {           // 空間樣條，等弧長重取 n+1 點
  const S = CS.spline(P, 10, 3), L = [0]; for (let i = 1; i < S.length; i++) L.push(L[i - 1] + hyp(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1], S[i][2] - S[i - 1][2]));
  const out = [], T = L[L.length - 1]; let j = 0; for (let i = 0; i <= n; i++) { const s = T * i / n; while (j < L.length - 2 && L[j + 1] < s) j++; const t = clamp((s - L[j]) / (L[j + 1] - L[j] || 1), 0, 1), a = S[j], b = S[j + 1]; out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]); }
  return out;
};

const ST = 40;                  // 位置 f32×3 · 法線 i16×3 ＋骨 i16 · uv f32×2 · 色 u8×3 ＋自發光 · 圖層、刻深、粗糙、金屬 · 種類、銅綠、符光、錯金
CS.STRIDE = ST;
CS.Geo = function (q) {
  const G = this; let cap = 60000, ic = 300000, buf = new ArrayBuffer(cap * ST), f = new Float32Array(buf), s = new Int16Array(buf), b = new Uint8Array(buf), I = new Uint32Array(ic);
  let nv = 0, ni = 0, M = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], C = M, flip = 1, bone = 0, mt = null;
  const D = new Uint8Array(12);
  G.q = q; G.sk = 1; G.seg = n => max(3, Math.round(n * [.48, .74, 1][q] * G.sk));      // 依畫質減面
  G.count = () => [nv, ni / 3]; G.done = () => ({ v: b.slice(0, nv * ST), i: I.slice(0, ni), nv, ni });
  const grow = () => { if (nv >= cap - 4) { cap *= 2; const o = b; buf = new ArrayBuffer(cap * ST); f = new Float32Array(buf); s = new Int16Array(buf); b = new Uint8Array(buf); b.set(o); } if (ni >= ic - 8) { ic *= 2; const o = I; I = new Uint32Array(ic); I.set(o); } };
  /** 材質：{ c:[r,g,b] 線性, r 粗糙, m 金屬, k 種類, l 圖層, h 刻深, p 銅綠, g 符光, i 錯金, e 自發光 } */
  G.mat = (o, x) => { mt = x ? Object.assign({}, o, x) : o; const B = (i, v) => { D[i] = clamp(Math.round(v * 255), 0, 255); }, c = mt.c || [1, 1, 1]; B(0, Math.sqrt(c[0])); B(1, Math.sqrt(c[1])); B(2, Math.sqrt(c[2])); B(3, mt.e || 0); D[4] = mt.l || 0; B(5, mt.h === undefined ? .5 : mt.h); B(6, mt.r === undefined ? .5 : mt.r); B(7, mt.m || 0); D[8] = mt.k || 0; B(9, mt.p || 0); B(10, mt.g || 0); B(11, mt.i || 0); return G; };
  G.cur = () => mt; G.with = (o, fn) => { const k = mt; G.mat(Object.assign({}, mt, o)); fn(); G.mat(k); };
  G.bone = (i, fn) => { const k = bone; bone = i; fn(); bone = k; };
  const v = G.v = (x, y, z, nx, ny, nz, u, w) => {
    grow(); const o = nv * 10, S = nv * 20 + 6, B = nv * ST + 28;
    f[o] = M[0] * x + M[3] * y + M[6] * z + M[9]; f[o + 1] = M[1] * x + M[4] * y + M[7] * z + M[10]; f[o + 2] = M[2] * x + M[5] * y + M[8] * z + M[11];
    let X = C[0] * nx + C[3] * ny + C[6] * nz, Y = C[1] * nx + C[4] * ny + C[7] * nz, Z = C[2] * nx + C[5] * ny + C[8] * nz; const l = 32767 / (hyp(X, Y, Z) || 1);
    s[S] = X * l; s[S + 1] = Y * l; s[S + 2] = Z * l; s[S + 3] = bone; f[o + 5] = u; f[o + 6] = w; b.set(D, B); return nv++;
  };
  const tri = G.tri = (a, c, d) => { grow(); I[ni++] = a; if (flip > 0) { I[ni++] = c; I[ni++] = d; } else { I[ni++] = d; I[ni++] = c; } };
  const quad = G.quad = (a, c, d, e) => { tri(a, c, d); tri(a, d, e); };
  // 變換：平移、繞 Y、X、Z 轉、縮放
  const mul = (A, x, y, z, ry, rx, rz, sx, sy, sz) => {
    const a = cos(ry), c = sin(ry), d = cos(rx), e = sin(rx), g = cos(rz), h = sin(rz), R = [a * g + c * e * h, d * h, -c * g + a * e * h, -a * h + c * e * g, d * g, c * h + a * e * g, c * d, -e, a * d], o = [];
    for (let i = 0; i < 3; i++) { const k = [sx, sy, sz][i]; for (let j = 0; j < 3; j++) o[i * 3 + j] = (A[j] * R[i * 3] + A[3 + j] * R[i * 3 + 1] + A[6 + j] * R[i * 3 + 2]) * k; } for (let j = 0; j < 3; j++) o[9 + j] = A[j] * x + A[3 + j] * y + A[6 + j] * z + A[9 + j]; return o;
  };
  const cof = m => { const o = [m[4] * m[8] - m[5] * m[7], m[5] * m[6] - m[3] * m[8], m[3] * m[7] - m[4] * m[6], m[7] * m[2] - m[8] * m[1], m[8] * m[0] - m[6] * m[2], m[6] * m[1] - m[7] * m[0], m[1] * m[5] - m[2] * m[4], m[2] * m[3] - m[0] * m[5], m[0] * m[4] - m[1] * m[3]]; const d = m[0] * o[0] + m[1] * o[1] + m[2] * o[2]; if (d < 0) for (let i = 0; i < 9; i++) o[i] = -o[i]; return [o, d < 0 ? -1 : 1]; };
  G.at = (t, fn) => { const k = M, kc = C, kf = flip, S = t.s === undefined ? [1, 1, 1] : Array.isArray(t.s) ? t.s : [t.s, t.s, t.s]; M = mul(M, t.x || 0, t.y || 0, t.z || 0, t.ry || 0, t.rx || 0, t.rz || 0, S[0], S[1], S[2]); [C, flip] = cof(M); const r = fn(); M = k; C = kc; flip = kf; return r; };
  G.ring = (n, fn, a0, r) => { for (let i = 0; i < n; i++) { const a = (a0 || 0) + i / n * TAU; G.at({ x: sin(a) * (r || 0), z: cos(a) * (r || 0), ry: a }, () => fn(i, a)); } };      // fn 裡 +z 朝外
  /** 錄一段，之後可用別的變換蓋章（省去重雕） */
  G.rec = fn => { const k = [M, C, flip, bone]; M = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; C = M; flip = 1; const a = nv, c = ni; fn(); const r = { v: b.slice(a * ST, nv * ST), i: Array.from(I.subarray(c, ni), x => x - a), n: nv - a }; nv = a; ni = c; [M, C, flip, bone] = k; return r; };
  G.stamp = (r, t) => G.at(t || {}, () => {
    const rb = r.v.buffer, rf = new Float32Array(rb, r.v.byteOffset), rs = new Int16Array(rb, r.v.byteOffset), b0 = nv;
    for (let i = 0; i < r.n; i++) { const o = i * 10, S = i * 20 + 6, id = v(rf[o], rf[o + 1], rf[o + 2], rs[S], rs[S + 1], rs[S + 2], rf[o + 5], rf[o + 6]); if (!(t && t.mat)) b.set(r.v.subarray(i * ST + 28, i * ST + 40), id * ST + 28); }
    for (let i = 0; i < r.i.length; i += 3) tri(b0 + r.i[i], b0 + r.i[i + 1], b0 + r.i[i + 2]);
  });

  /** 車削。P：[半徑, 高, 折角?]；o：n 段數、ru 繞一圈幾格圖、v0 v1 圖的縱向範圍（或 vm＝幾公尺一格）、a0 a1 角度、rad(角, 高, t)＝半徑倍率 */
  G.lathe = (P, o) => {
    o = o || {}; const n = o.nx || G.seg(o.n || 64), m = P.length, a0 = o.a0 || 0, a1 = o.a1 === undefined ? a0 + TAU : o.a1, L = [0]; for (let j = 1; j < m; j++) L.push(L[j - 1] + hyp(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]));
    const T = L[m - 1] || 1, ru = o.ru || 4, v0 = o.v0 || 0, v1 = o.vm ? v0 + T / o.vm : o.v1 === undefined ? 1 : o.v1, N = []; for (let j = 0; j < m - 1; j++) { const x = P[j + 1][0] - P[j][0], y = P[j + 1][1] - P[j][1], l = hyp(x, y) || 1e-6; N.push([y / l, -x / l]); }
    let prev = -1; const row = (j, q) => {
      const r0 = nv, t = L[j] / T; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, S = sin(a), K = cos(a); let r = P[j][0], tx = 0, y = P[j][1]; if (o.rad) { const k = o.rad(a, y, t), k2 = o.rad(a + .004, y, t); r *= k; tx = -(k2 - k) / .004 / max(k, .01); } if (o.dy) y += o.dy(a, P[j][0], t); v(S * r, y, K * r, (S + K * tx) * q[0], q[1], (K - S * tx) * q[0], (a - a0) / TAU * ru + (o.u0 || 0), lerp(v0, v1, t)); } return r0;
    }, link = (a, c) => { if (a >= 0) for (let i = 0; i < n; i++) quad(a + i, a + i + 1, c + i + 1, c + i); };
    for (let j = 0; j < m; j++) { const a = N[j - 1], c = N[j]; if (a && c && !P[j][2] && a[0] * c[0] + a[1] * c[1] > .5) { const l = hyp(a[0] + c[0], a[1] + c[1]) || 1, r = row(j, [(a[0] + c[0]) / l, (a[1] + c[1]) / l]); link(prev, r); prev = r; } else { if (a) link(prev, row(j, a)); if (c) prev = row(j, c); } }
  };
  /** 沿路徑的管。r：數或 f(t)（可回傳 [橫, 縱]）；o：n 斷面段數、sec(角)＝斷面倍率、um 幾公尺一格、ru 繞一圈幾格、up 起始法線、closed、cap */
  G.tube = (P, r, o) => {
    o = o || {}; { const l = P.length - 1, d = [2.1, 1.4, 1][q] / G.sk; if (l > 5 && d > 1.05 && !o.closed && !o.keep) { const k = max(4, Math.ceil(l / d)); P = Array.from({ length: k + 1 }, (_, j) => P[Math.round(j / k * l)]); } } const n = o.nx || G.seg(o.n || 12), m = P.length, rf = typeof r === 'function' ? r : () => r, um = o.um || .2, ru = o.ru || 1; let U = o.up || [0, 1, 0], len = 0, prev = -1, TL = 1e-3; for (let j = 1; j < m; j++) TL += hyp(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1], P[j][2] - P[j - 1][2]);
    for (let j = 0; j < m; j++) {
      const c = o.closed, a = P[c ? (j + m - 2) % (m - 1) : max(j - 1, 0)], d = P[c ? (j + 1) % (m - 1) : min(j + 1, m - 1)]; let x = d[0] - a[0], y = d[1] - a[1], z = d[2] - a[2], l = hyp(x, y, z) || 1; x /= l; y /= l; z /= l; if (j) len += hyp(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1], P[j][2] - P[j - 1][2]);
      if (o.upf) U = o.upf(j / (m - 1), P[j]); let k = U[0] * x + U[1] * y + U[2] * z, ux = U[0] - k * x, uy = U[1] - k * y, uz = U[2] - k * z; l = hyp(ux, uy, uz); if (l < .05) { ux = Math.abs(x) < .9 ? 1 - x * x : -x * z; uy = -x * y; uz = Math.abs(x) < .9 ? -x * z : 1 - z * z; l = hyp(ux, uy, uz); } ux /= l; uy /= l; uz /= l; if (!o.fix) U = [ux, uy, uz];
      const vx = y * uz - z * uy, vy = z * ux - x * uz, vz = x * uy - y * ux, t = j / (m - 1), q = rf(t), rx = q.length ? q[0] : q, ry = q.length ? q[1] : q, e = .01, q2 = rf(min(1, t + e)), q0 = rf(max(0, t - e)), g = o.slope === 0 ? 0 : clamp(-((q2.length ? q2[0] : q2) - (q0.length ? q0[0] : q0)) / (min(1, t + e) - max(0, t - e)) / TL, -1.5, 1.5), st = nv, tw = o.twist ? o.twist(t) : 0;
      for (let i = 0; i <= n; i++) { const A = i / n * TAU + tw, w = o.sec ? o.sec(A - tw, t) : 1, w2 = o.sec ? (o.sec(A - tw + .01, t) - w) / .01 : 0, ca = cos(A), sa = sin(A), X = ca * rx * w, Y = sa * ry * w; let nx = (ca * w + sa * w2) * ry, ny = (sa * w - ca * w2) * rx; l = hyp(nx, ny) || 1; nx /= l; ny /= l;
        v(P[j][0] + vx * X + ux * Y, P[j][1] + vy * X + uy * Y, P[j][2] + vz * X + uz * Y, vx * nx + ux * ny + x * g, vy * nx + uy * ny + y * g, vz * nx + uz * ny + z * g, i / n * ru, len / um); }
      if (j) for (let i = 0; i < n; i++) quad(prev + i, st + i, st + i + 1, prev + i + 1); prev = st;
      if ((!j || j === m - 1) && o.cap !== 0 && !c && rx > .0005) { const sg = j ? 1 : -1, cc = v(P[j][0], P[j][1], P[j][2], x * sg, y * sg, z * sg, 0, 0), s0 = nv; for (let i = 0; i <= n; i++) { const w = o.sec ? o.sec(i / n * TAU, t) : 1, X = cos(i / n * TAU + tw) * rx * w, Y = sin(i / n * TAU + tw) * ry * w; v(P[j][0] + vx * X + ux * Y, P[j][1] + vy * X + uy * Y, P[j][2] + vz * X + uz * Y, x * sg, y * sg, z * sg, X / um, Y / um); } for (let i = 0; i < n; i++) if (j) tri(cc, s0 + i, s0 + i + 1); else tri(cc, s0 + i + 1, s0 + i); }
    }
  };
  /** 環：圓心在原點的水平環 */
  G.torus = (R, r, o) => { const n = (o && o.N) || G.seg(48), P = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; P.push([sin(a) * R, 0, cos(a) * R]); } G.tube(P, r, Object.assign({ closed: 1, up: [0, 1, 0], fix: 1, n: 10 }, o)); };
  /** 倒角方塊，(x, y, z) 是中心 */
  G.box = (x, y, z, sx, sy, sz, o) => {
    o = o || {}; const hx = sx / 2, hy = sy / 2, hz = sz / 2, c = min(o.b === undefined ? .012 : o.b, min(sx, sy, sz) * .3), id = [], um = o.um || 1, tp = o.taper || 1, off = o.uo || 0;
    for (let i = 0; i < 8; i++) { const X = i & 1 ? 1 : -1, Y = i & 2 ? 1 : -1, Z = i & 4 ? 1 : -1, k = Y > 0 ? tp : 1, A = [x + X * hx * k, y + Y * hy, z + Z * hz * k], a = [x + X * (hx - c) * k, y + Y * (hy - c), z + Z * (hz - c) * k];
      const U = o.gx ? [[Z * hz, Y * hy], [Z * hz, X * hx], [Y * hy, X * hx]] : [[Z * hz, Y * hy], [X * hx, Z * hz], [X * hx, Y * hy]];
      id.push(v(A[0], a[1], a[2], X, 0, 0, U[0][0] / um + off, U[0][1] / um + off), v(a[0], A[1], a[2], 0, Y, 0, U[1][0] / um + off, U[1][1] / um + off), v(a[0], a[1], A[2], 0, 0, Z, U[2][0] / um + off, U[2][1] / um + off)); }
    const F = (a, c2, d, e, k) => quad(id[a * 3 + k], id[c2 * 3 + k], id[d * 3 + k], id[e * 3 + k]), E = (a, c2, k, l) => quad(id[a * 3 + k], id[c2 * 3 + k], id[c2 * 3 + l], id[a * 3 + l]);
    F(0, 2, 6, 4, 0); F(1, 3, 7, 5, 0); F(0, 1, 5, 4, 1); F(2, 3, 7, 6, 1); F(0, 1, 3, 2, 2); F(4, 5, 7, 6, 2); if (c > 0) { E(0, 4, 0, 1); E(1, 5, 0, 1); E(2, 6, 0, 1); E(3, 7, 0, 1); E(0, 2, 0, 2); E(1, 3, 0, 2); E(4, 6, 0, 2); E(5, 7, 0, 2); E(0, 1, 1, 2); E(2, 3, 1, 2); E(4, 5, 1, 2); E(6, 7, 1, 2); for (let i = 0; i < 8; i++) tri(id[i * 3], id[i * 3 + 1], id[i * 3 + 2]); }
  };
  /** 平面輪廓（逆時針 [x, y]）沿 z 擠出 h，倒角 c。smooth：側面平滑 */
  G.extrude = (P, h, c, o) => {
    o = o || {}; const n = P.length, um = o.um || .25; let ar = 0; for (let i = 0; i < n; i++) { const a = P[i], d = P[(i + 1) % n]; ar += a[0] * d[1] - d[0] * a[1]; } if (ar < 0) P = P.slice().reverse();
    const NN = [], IN = []; for (let i = 0; i < n; i++) { const p = P[i], a = P[(i + n - 1) % n], d = P[(i + 1) % n]; let ax = p[0] - a[0], ay = p[1] - a[1], bx = d[0] - p[0], by = d[1] - p[1]; const la = hyp(ax, ay) || 1, lb = hyp(bx, by) || 1; ax /= la; ay /= la; bx /= lb; by /= lb; NN.push([[ay, -ax], [by, -bx]]); const nx = ay + by, ny = -ax - bx, k = c * 2 / max(nx * nx + ny * ny, .6); IN.push([p[0] - nx * k, p[1] - ny * k]); }
    const T = earclip(P), H = h / 2, dome = o.dome || 0;
    for (const z of [-1, 1]) { const f0 = nv; for (let i = 0; i < n; i++) v(IN[i][0], IN[i][1], z * H, 0, 0, z, IN[i][0] / um + (o.uo || 0), IN[i][1] / um + (o.uo || 0)); if (dome) { let cx = 0, cy = 0; for (const p of IN) { cx += p[0]; cy += p[1]; } const cc = v(cx / n, cy / n, z * (H + dome), 0, 0, z, cx / n / um, cy / n / um); for (let i = 0; i < n; i++) tri(cc, f0 + i, f0 + (i + 1) % n); } else for (let i = 0; i < T.length; i += 3) tri(f0 + T[i], f0 + T[i + 1], f0 + T[i + 2]); }
    let sL = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = P[i], d = P[j], l = hyp(d[0] - a[0], d[1] - a[1]), n0 = NN[i][1]; let na = n0, nb = n0; if (o.smooth) { const s0 = NN[i], s1 = NN[j]; if (s0[0][0] * s0[1][0] + s0[0][1] * s0[1][1] > .3) na = [s0[0][0] + s0[1][0], s0[0][1] + s0[1][1]]; if (s1[0][0] * s1[1][0] + s1[0][1] * s1[1][1] > .3) nb = [s1[0][0] + s1[1][0], s1[0][1] + s1[1][1]]; }
      const w = (p, q2, z, nz) => v(p[0], p[1], z, q2[0], q2[1], nz, (p === a || p === IN[i] ? sL : sL + l) / um, z / um), h0 = H - c, A = w(a, na, -h0, 0), B = w(d, nb, -h0, 0), E = w(d, nb, h0, 0), F2 = w(a, na, h0, 0); quad(A, B, E, F2); if (c > 0) { const x = w(IN[i], na, H, .8), y = w(IN[j], nb, H, .8); quad(F2, E, y, x); const x2 = w(IN[i], na, -H, -.8), y2 = w(IN[j], nb, -H, -.8); quad(x2, y2, B, A); } sL += l; }
  };
  /** 參數曲面 p = f(u, v) → [x, y, z]；o.uv(u, v)、o.flip */
  G.surf = (nu, nw, fn, o) => {
    o = o || {}; nu = o.nu || G.seg(nu); nw = G.seg(nw); const b0 = nv, e = .002, uv = o.uv || ((u, w) => [u, w]);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nw; j++) { const u = i / nu, w = j / nw, p = fn(u, w), a = fn(max(u - e, 0), w), c = fn(min(u + e, 1), w), d = fn(u, max(w - e, 0)), g = fn(u, min(w + e, 1)), ax = c[0] - a[0], ay = c[1] - a[1], az = c[2] - a[2], bx = g[0] - d[0], by = g[1] - d[1], bz = g[2] - d[2], k = o.flip ? -1 : 1, t = uv(u, w); v(p[0], p[1], p[2], (ay * bz - az * by) * k, (az * bx - ax * bz) * k, (ax * by - ay * bx) * k, t[0], t[1]); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) { const a = b0 + i * (nw + 1) + j; quad(a, a + nw + 1, a + nw + 2, a + 1); }
  };
  G.ball = (x, y, z, r, o) => { const n = (o && o.n) || 14, sy = (o && o.sy) || 1, P = []; const m = G.seg(Math.ceil(n * .6)); for (let j = 0; j <= m; j++) { const a = -PI / 2 + PI * j / m; P.push([max(.0001, cos(a) * r), sin(a) * r * sy]); } G.at({ x, y, z }, () => G.lathe(P, Object.assign({ n, ru: 1 }, o))); };
  /** 雕塑。prims：[x0,y0,z0, x1,y1,z1, r0,r1, k 融合半徑（負＝挖掉）, [sx,sy,sz] 壓扁]；mirror 左右對稱。cell 是格子大小 */
  G.sculpt = (prims, cell, o) => {
    o = o || {}; cell *= [2.3, 1.5, 1][q]; const L = []; for (const p of prims) { L.push(p); if (o.mirror && (Math.abs(p[0]) > 1e-4 || Math.abs(p[3]) > 1e-4)) { const c = p.slice(); c[0] = -c[0]; c[3] = -c[3]; L.push(c); } }
    const bb = [9e9, 9e9, 9e9, -9e9, -9e9, -9e9], Q = L.map(p => { const s0 = p[9] || [1, 1, 1], rr = max(p[6], p[7]); if (!(p[8] < 0)) for (let a = 0; a < 3; a++) { bb[a] = min(bb[a], p[a] - rr * s0[a], p[a + 3] - rr * s0[a]); bb[a + 3] = max(bb[a + 3], p[a] + rr * s0[a], p[a + 3] + rr * s0[a]); }
      const X = p[0] / s0[0], Y = p[1] / s0[1], Z = p[2] / s0[2], bx = p[3] / s0[0] - X, by = p[4] / s0[1] - Y, bz = p[5] / s0[2] - Z; return { X, Y, Z, bx, by, bz, l2: bx * bx + by * by + bz * bz, r0: p[6], dr: p[7] - p[6], k: p[8] === undefined ? .03 : p[8], ix: 1 / s0[0], iy: 1 / s0[1], iz: 1 / s0[2], q: min(s0[0], s0[1], s0[2]), c: [(p[0] + p[3]) / 2, (p[1] + p[4]) / 2, (p[2] + p[5]) / 2], R: hyp(p[3] - p[0], p[4] - p[1], p[5] - p[2]) / 2 + rr * max(s0[0], s0[1], s0[2]) }; });
    const fld = (x, y, z) => { let d = 9; for (let i = 0; i < Q.length; i++) { const p = Q[i], ux = x - p.c[0], uy = y - p.c[1], uz = z - p.c[2], K = Math.abs(p.k), lim = p.R + K + min(Math.abs(d), 3) + .001; if (ux * ux + uy * uy + uz * uz > lim * lim) continue; let a = x * p.ix - p.X, c = y * p.iy - p.Y, e = z * p.iz - p.Z; const t = p.l2 > 1e-12 ? clamp((a * p.bx + c * p.by + e * p.bz) / p.l2, 0, 1) : 0; a -= p.bx * t; c -= p.by * t; e -= p.bz * t; const w = (Math.sqrt(a * a + c * c + e * e) - p.r0 - p.dr * t) * p.q; if (p.k < 0) { const h = max(K - Math.abs(d + w), 0) / K; d = max(d, -w) + h * h * K * .25; } else if (K > 0) { const h = max(K - Math.abs(d - w), 0) / K; d = min(d, w) - h * h * K * .25; } else d = min(d, w); } return o.bump ? d + o.bump(x, y, z) : d; };
    const x0 = bb[0] - cell * 2, y0 = bb[1] - cell * 2, z0 = bb[2] - cell * 2, nx = Math.ceil((bb[3] - x0) / cell) + 3, ny = Math.ceil((bb[4] - y0) / cell) + 3, nz = Math.ceil((bb[5] - z0) / cell) + 3, W = new Float32Array(nx * ny * nz), at = (i, j, k) => (k * ny + j) * nx + i;
    for (let k = 0; k < nz; k += 4) for (let j = 0; j < ny; j += 4) for (let i = 0; i < nx; i += 4) { const g = fld(x0 + (i + 1.5) * cell, y0 + (j + 1.5) * cell, z0 + (k + 1.5) * cell), far = Math.abs(g) > cell * 4.4, k1 = min(k + 4, nz), j1 = min(j + 4, ny), i1 = min(i + 4, nx); for (let c = k; c < k1; c++) for (let d = j; d < j1; d++) for (let a = i; a < i1; a++) W[at(a, d, c)] = far ? g : fld(x0 + a * cell, y0 + d * cell, z0 + c * cell); }
    const id = new Int32Array(nx * ny * nz).fill(-1), um = o.um || .2, g8 = [0, 0, 0, 0, 0, 0, 0, 0];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let sx = 0, sy = 0, sz = 0, c = 0, neg = 0; for (let e = 0; e < 8; e++) { g8[e] = W[at(i + (e & 1), j + (e >> 1 & 1), k + (e >> 2))]; if (g8[e] < 0) neg++; } if (!neg || neg === 8) continue;
      for (let e = 0; e < 8; e++) for (let x = 1; x < 8; x <<= 1) if (!(e & x) && g8[e] < 0 !== g8[e | x] < 0) { const t = g8[e] / (g8[e] - g8[e | x]); sx += (e & 1) + (x === 1 ? t : 0); sy += (e >> 1 & 1) + (x === 2 ? t : 0); sz += (e >> 2) + (x === 4 ? t : 0); c++; }
      let x = x0 + (i + sx / c) * cell, y = y0 + (j + sy / c) * cell, z = z0 + (k + sz / c) * cell, X = 0, Y = 0, Z = 0; const e = cell * .35; for (let it = 0; it < 2; it++) { const a = fld(x + e, y - e, z - e), d = fld(x - e, y - e, z + e), g = fld(x - e, y + e, z - e), h = fld(x + e, y + e, z + e), F0 = (a + d + g + h) * .25; X = a - d - g + h; Y = g + h - a - d; Z = d + h - a - g; const l = hyp(X, Y, Z) || 1; X /= l; Y /= l; Z /= l; if (!it) { x -= X * F0; y -= Y * F0; z -= Z * F0; } }
      if (o.paint) G.mat(o.paint(x, y, z)); const t = o.uv ? o.uv(x, y, z) : [(x + z) / um, y / um]; id[at(i, j, k)] = v(x, y, z, X, Y, Z, t[0], t[1]);
    }
    const qd = (a, c, d, e) => { if (a >= 0 && c >= 0 && d >= 0 && e >= 0) quad(a, c, d, e); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = W[at(i, j, k)] < 0; if (a !== W[at(i + 1, j, k)] < 0) qd(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)]); if (a !== W[at(i, j + 1, k)] < 0) qd(id[at(i - 1, j, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i - 1, j, k)]); if (a !== W[at(i, j, k + 1)] < 0) qd(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)]); }
  };
};
function earclip(P) {
  const n = P.length, id = P.map((_, i) => i), T = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let guard = 0;
  while (id.length > 2 && guard++ < 2 * n) { let ok = false; for (let i = 0; i < id.length; i++) { const l = id.length, a = id[(i + l - 1) % l], b = id[i], c = id[(i + 1) % l]; if (cr(P[a], P[b], P[c]) <= 1e-12) continue; let hit = false; for (const q of id) if (q !== a && q !== b && q !== c && cr(P[a], P[b], P[q]) >= 0 && cr(P[b], P[c], P[q]) >= 0 && cr(P[c], P[a], P[q]) >= 0) { hit = true; break; } if (!hit) { T.push(a, b, c); id.splice(i, 1); ok = true; break; } } if (!ok) id.splice(0, 1); }
  return T;
}
