// 刀・第一組：雁翎（雁翎刀）、偃月（長柄大刀）、天狼（彎刀）。座標慣例同 forge.js：刃朝 -X、刀背朝 +X。
import { GX, kit, blade, shaft, start, mir, torus, tube as tube0, ball, both, spike, lathe, grip, collar, IRON, pal, at } from './forge.js';
const { lerp, clamp, smooth } = kit, PI = Math.PI, X = kit.xf;
/** 本檔的管件多在 XY 平面內：以 +Z 為截面參考軸，路徑近乎鉛直時才不會翻面扭斷 */
const tube = (pts, r, o) => tube0(pts, r, { up: [0, 0, 1], ...o });

/** 通過各控制點的平滑曲線（Catmull-Rom，單值函數） */
const spline = (K) => (t) => { const n = K.length; if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1]; let i = 1; while (t > K[i][0]) i++; const [x0, y0] = K[i - 1], [x1, y1] = K[i], m = (j) => { const a = K[Math.max(0, j - 1)], b = K[Math.min(n - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }, h = x1 - x0, u = (t - x0) / h, u2 = u * u, u3 = u2 * u; return y0 * (2 * u3 - 3 * u2 + 1) + m(i - 1) * h * (u3 - 2 * u2 + u) + y1 * (-2 * u3 + 3 * u2) + m(i) * h * (u3 - u2); };

/** 把直刃沿中線彎曲：phi(s) 為弧長 s 處的切線偏角（0 朝上、正值向 +X 倒）。回傳彎曲器 */
function arc(len, phi) {
  const N = 240, P = [[0, 0]]; for (let i = 1; i <= N; i++) { const a = phi((i - .5) / N * len), [x, y] = P[i - 1]; P.push([x + Math.sin(a) * len / N, y + Math.cos(a) * len / N]); }
  const at = (s, x = 0) => { const a = phi(clamp(s, 0, len)), f = clamp(s / len) * N, i = Math.min(N - 1, f | 0), k = f - i, o = s < 0 ? s : s > len ? s - len : 0; return [lerp(P[i][0], P[i + 1][0], k) + x * Math.cos(a) + o * Math.sin(a), lerp(P[i][1], P[i + 1][1], k) - x * Math.sin(a) + o * Math.cos(a)]; };
  const bend = (g0) => { const g = g0.clone(), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const s = p.getY(i), a = phi(clamp(s, 0, len)), q = at(s, p.getX(i)), nx = n.getX(i), ny = n.getY(i); p.setXY(i, q[0], q[1]); n.setXY(i, nx * Math.cos(a) + ny * Math.sin(a), -nx * Math.sin(a) + ny * Math.cos(a)); } return g; };
  return { at, bend, phi };
}
/** 弦月刃：長 len、最寬半幅 W、總彎角 ang（凸面朝 -X），以中點為原點 */
function crescent(len, W, ang, { th = .0045, n = 30 } = {}) {
  const a = arc(len, (s) => ang * (s / len - .5)), g = a.bend(blade({ y0: 0, y1: len, n, th, sec: 'diamond', w: (y) => W * Math.pow(Math.sin(PI * clamp(y / len, .004, .996)), .85) })), m = a.at(len / 2); g.translate(-m[0], -m[1], 0); return g;
}
const gemPair = (x, y, z, r, s = [1, 1.3, .6]) => both(X(ball([0, 0, 0], r, s), { p: [x, y, z] }));

/* ══ 一、雁翎刀：身直鋒翹、近尖反刃；雁羽成行，逐階列陣，終成秋月雁陣 ══ */
const YP = [IRON,
  pal(['#cfd6dc', '#5c6774'], ['#c6a266', '#5e4428'], ['#6d7482', '#2a2f3d'], ['#38507a', '#18233c']),
  pal(['#dbe3ea', '#56688a'], ['#d8b36a', '#6f4d28'], ['#8494b4', '#333d5e'], ['#2f4a80', '#121d3a']),
  pal(['#e8eef6', '#62769e'], ['#ecc776', '#805a2c'], ['#a9bcdc', '#45547e'], ['#2a467e', '#e2c27a']),
  pal(['#ffffff', '#8598c4'], ['#ffdc8e', '#a27032'], ['#e4edff', '#6b7fb4'], ['#3355a0', '#ffe2a0'])];
/** 雁翎：不對稱飛羽（羽軸偏前緣、後緣兩道缺口），尖端朝 +Y、長 1 */
const vane = () => [[0, 0], [-.055, .12], [-.085, .40], [-.070, .72], [-.030, .93], [.012, 1], [.050, .90], [.095, .72], [.140, .52], [.092, .50], [.150, .40], [.150, .28], [.100, .27], [.130, .17], [.070, .05]];
function feather(s, T, x, y, l, a, z, anim, mat) {
  const P = (g) => X(g, { r: [0, 0, -a], p: anim ? [0, 0, 0] : [x, y, z] }), an = anim && { p: [x, y, z], ...anim }, v = kit.plate(vane().map(([px, py]) => [px * l * 1.16, (py - .5) * l]), .0052, .0014);
  s.add(mat, P(v), an); s.add('metal', P(tube([[.004 * l, -.62 * l, 0], [-.006 * l, -.2 * l, .0006], [-.008 * l, .2 * l, .0006], [.010 * l, .46 * l, 0]], (t) => .0042 * (1 - .8 * t), { segs: 14, radial: 8 })), an);
}
function yanling(T) {
  const s = start(YP, T), L = at(T, .84, .91, .98, 1.06, 1.15), W = at(T, .0215, .0235, .0255, .0275, .0300), A = at(T, .058, .064, .070, .078, .088);
  const c = (y) => A * Math.pow(clamp(y / L), 3.0), yf = L * .715;
  const back = (y) => c(y) + (y < yf ? W * (.92 + .08 * y / yf) : y < L - .085 ? lerp(W, W * .46, smooth(yf, yf + .014, y)) + W * .36 * smooth(yf + .02, L - .085, y) : lerp(W * .82, W * .50, smooth(L - .085, L, y)));
  const edge = (y) => c(y) + (y < L - .17 ? -W * (.94 + .34 * smooth(L * .55, L - .17, y)) : lerp(-W * 1.28, W * .50, Math.pow(clamp((y - L + .17) / .17), 1.9)));
  s.len = L; s.half = (y) => [edge(y), back(y)];
  s.add('blade', blade({ y0: 0, y1: L, w: (y) => (back(y) - edge(y)) / 2, c: (y) => (back(y) + edge(y)) / 2, th: .0048 + T * .0003, sec: 'sabre', n: 120 }));
  const gl = .205 + T * .007, gc = (t) => -.014 * t * t; // 刀柄略向刃側沉
  s.add('grip', tube(Array.from({ length: 9 }, (_, i) => [gc(i / 8), lerp(-.010, -gl, i / 8), 0]), (t) => .0126 * (1 + .09 * Math.sin(t * PI)), { radial: 14, segs: 30 }));
  s.add('metal', [collar(-.028, .0140, .018), X(collar(-gl - .004, .0135, .018), { p: [gc(1), 0, 0] })]);
  const px = gc(1) - .002, py = -gl - .022;
  if (T === 0) { s.add('metal', X(kit.lathe([[.0001, -.005], [.030, -.0045], [.034, 0], [.030, .0045], [.0001, .005]], [0, 0, 0], 8), { s: [1, 1, .66] })); s.add('metal', X(torus(.0135, .0038, 32), { p: [px, py, 0] })); return s; }
  // 四瓣雲紋刀盤
  const gk = at(T, 0, 1, 1.08, 1.16, 1.26), disc = Array.from({ length: 64 }, (_, i) => { const a = i / 64 * 2 * PI, q = 1 + .20 * Math.pow(Math.abs(Math.cos(2 * a)), .5); return [Math.cos(a) * .042 * q * gk, Math.sin(a) * .013 * q * gk]; });
  s.add('metal', kit.plate(disc, .030, .006)); for (const g of gemPair(0, -.001, .0155, .0075 + .0006 * T, [1.2, 1.1, .6])) s.add('gem', g);
  // 吞口與護背銅脊
  s.add('metal', blade({ y0: .004, y1: .070, w: () => W + .0036, c: () => 0, th: .0074, sec: 'flat', n: 8, cut1: (u) => -.030 * (1 - Math.abs(u)) }));
  s.add('metal', tube(Array.from({ length: 24 }, (_, i) => { const y = lerp(.05, yf - .008, i / 23); return [back(y) + .0004, y, 0]; }), (t) => .0042 + .0004 * T - .001 * t, { segs: 48, radial: 8 }));
  s.add('metal', spike([back(yf - .014), yf - .014], .42, .040 + .006 * T, .0066, .006, { th: .0045, sec: 'diamond' }));
  // 環首
  s.add('metal', X(torus(.022 + .0012 * T, .0048, 44), { p: [px, py - .014, 0] })); s.add('gem', ball([px, py - .014, 0], .0078 + .0005 * T)); s.tassel = [px, py - .040 - .0012 * T, 0];
  if (T >= 2) { // 血槽靈線
    for (const z of [1, -1]) s.add('glow', tube(Array.from({ length: 20 }, (_, i) => { const y = lerp(.085, yf - .05, i / 19); return [lerp(edge(y), back(y), .60), y, z * (.0050 + T * .0003)]; }), (t) => .0014 * Math.sin(PI * clamp(t * .96 + .02)) + .0003, { segs: 30, radial: 5 }));
    for (const m of [1, -1]) s.add('dark', spike([m * .040 * gk, 0], m * 1.95, .050 + .010 * T, .0100, m * .012, { th: .004 }));
  }
  // 雁行：刀背外斜列飛羽
  const n = at(T, 0, 0, 3, 5, 6);
  for (let i = 0; i < n; i++) { const f = i / Math.max(1, n - 1), y = lerp(.10, L * (T === 2 ? .50 : .80), f), l = (.130 + .016 * T) * (1 - .26 * f), x = back(y) + .046 + .012 * (T - 2) + .018 * Math.sin(PI * f) + l * .12; feather(s, T, x, y, l, .46 - .12 * f, 0, { bob: .006, ph: i * .7, sway: .004 }, i % 2 ? 'dark' : 'metal'); }
  if (T >= 3) { // 刃側對飛的靈羽
    const m = T === 3 ? 3 : 6; for (let i = 0; i < m; i++) { const f = i / (m - 1), y = lerp(.11, L * (T === 3 ? .46 : .80), f), l = (.145 + .020 * (T - 3)) * (1 - .28 * f); feather(s, T, edge(y) - .064 - .012 * (T - 3) - .022 * Math.sin(PI * f), y, l, -.46 + .12 * f, -.004, { bob: .006, ph: i * .7 + 2, sway: .004 }, T === 4 && !(i % 2) ? 'dark' : 'crystal'); }
    // 護手展羽
    for (const m2 of [1, -1]) for (let i = 0; i < T - 1; i++) feather(s, T, m2 * (.062 * gk + .020 * i), -.004 - .020 * i, .115 + .012 * T - .020 * i, m2 * (1.20 + .30 * i), -.004 - .004 * i, null, i % 2 ? 'dark' : 'metal');
  }
  if (T >= 4) { // 秋月：刀身後方的缺月輪與月下雙雁
    const cy = L * .42, R = .300, ring = (r0, r1, a0, a1) => { const P = (r, a) => [Math.sin(a) * r, Math.cos(a) * r], N = 64; return [...Array.from({ length: N + 1 }, (_, i) => P(r1, lerp(a0, a1, i / N))), ...Array.from({ length: N + 1 }, (_, i) => { const a = lerp(a1, a0, i / N), v = (a - a0) / (a1 - a0); return P(r1 - (r1 - r0) * Math.pow(Math.sin(PI * clamp(v, .01, .99)), .7), a); })]; };
    const an = { p: [0, cy, -.030], bob: .006, rock: .09, ph: 1 }; s.add('metal', kit.plate(ring(R - .036, R, .42, 5.86), .008, .002), an); s.add('crystal', kit.plate(ring(R + .004, R + .040, 1.1, 5.18), .004, .001), an);
    // 雁陣：三隻飛雁斜列於月輪之外
    const goose = [[0, .040], [.006, .026], [.008, .012], [.028, .022], [.054, .018], [.086, -.016], [.050, -.002], [.024, -.006], [.009, -.012], [.014, -.036], [0, -.026], [-.014, -.036], [-.009, -.012], [-.024, -.006], [-.050, -.002], [-.086, -.016], [-.054, .018], [-.028, .022], [-.008, .012], [-.006, .026]];
    [[-.335, L * .64, 1.05], [-.262, L * .82, .90], [-.180, L * .97, .76]].forEach(([x, y, k], i) => s.add('metal', X(kit.plate(goose.map(([u, v]) => [u * k * 1.15, v * k * 1.15]), .006, .0012), { r: [0, 0, -.62] }), { p: [x, y, -.01], bob: .012, ph: i * 1.4 }));
    for (let i = 0; i < 7; i++) { const a = .9 + i * .747; s.add('gem', ball([Math.sin(a) * (R - .008), Math.cos(a) * (R - .008), .004], .0064), an); }
    s.add('glow', blade({ y0: yf + .02, y1: L - .05, w: () => .0022, c: (y) => c(y) - W * .2, th: .0068, n: 8 }));
  }
  return s;
}

/* ══ 二、偃月大刀：長杆巨刃。凡鐵朴刀身，逐階生吞口、月魄、浮月，終成滿月輪 ══ */
const DP = [{ ...IRON, dark: ['#8a6a4a', '#3a2a1e'], grip: ['#8d6a55', '#3a2a22'] },
  pal(['#bfd0d0', '#4a5e66'], ['#c9a25c', '#5c4122'], ['#7a3a30', '#2c1214'], ['#c02c28', '#4e0e14']),
  pal(['#c2e2da', '#356466'], ['#dcb664', '#6c4a22'], ['#2f5c50', '#0e2622'], ['#d0302a', '#560e16']),
  pal(['#d4f2e8', '#3a7474'], ['#f0ca72', '#7e5628'], ['#2a6a5a', '#0c2a26'], ['#e03428', '#640f18']),
  pal(['#f4fffb', '#5ea4a4'], ['#ffdf8a', '#9c6a28'], ['#3a9a80', '#10403a'], ['#ff4430', '#7a1020'])];
const EDGE = spline([[0, -.022], [.07, -.044], [.22, -.078], [.42, -.102], [.62, -.099], [.78, -.076], [.90, -.040], [.96, -.006], [1, .056]]);
const BACK = spline([[0, .022], [.14, .026], [.32, .020], [.48, .030], [.58, .016], [.72, .002], [.84, .010], [.93, .034], [1, .056]]);
function dadao(T) {
  const s = start(DP, T), L = at(T, .88, .92, .97, 1.02, 1.08), H = at(T, .42, .47, .52, .57, .63), yb = L - H, bot = -at(T, .62, .63, .64, .65, .66), k = at(T, .86, .96, 1.05, 1.15, 1.28), R = at(T, .0128, .0135, .0140, .0146, .0152);
  const e = (y) => EDGE(clamp((y - yb) / H)) * k, b = (y) => BACK(clamp((y - yb) / H)) * k; s.len = L; s.half = (y) => (y < yb ? [-R, R] : [e(y), b(y)]);
  s.add('blade', blade({ y0: yb, y1: L, w: (y) => (b(y) - e(y)) / 2, c: (y) => (b(y) + e(y)) / 2, th: .0058 + T * .0004, sec: 'sabre', n: 100 }));
  // 杆
  s.add('dark', shaft(bot, yb, R * .96, R, { seg: 20, n: 8 })); s.add('grip', [grip(-.14, .09, R + .0012, 1, .04), grip(bot + .10, bot + .24, R + .0012, 1, .04)]);
  const band = (y, r = R + .003, h = .018) => s.add('metal', collar(y - h / 2, r, h, 1)); for (const y of [-.15, .10, bot + .09, bot + .25]) band(y);
  // 刀背鉤刺
  const hy = yb + H * .47, hx = BACK(.47) * k - .006; s.add('blade', spike([hx, hy - .012], 1.02, (.066 + .010 * T) * k, .0125 * k, -.030, { th: .0055, sec: 'diamond', base: .5 }));
  if (T >= 2) s.add('blade', spike([BACK(.34) * k - .005, yb + H * .34], 1.32, .045 + .008 * T, .0095, -.016, { th: .0045, sec: 'diamond', base: .5 }));
  // 吞口與鐏
  s.add('metal', lathe([[R, yb - .075], [R + .006, yb - .064], [R + .004, yb - .035], [R + .012, yb - .012], [R + .016, yb + .006], [R + .006, yb + .014], [.0001, yb + .016]], 0, .85));
  if (T === 0) { s.add('metal', lathe([[.0001, bot - .030], [R + .002, bot - .022], [R + .003, bot + .012], [R, bot + .020]], 0, 1)); return s; }
  s.add('metal', lathe([[.0001, bot - .060 - .010 * T], [.0065, bot - .040], [R + .006, bot - .014], [R + .008, bot], [R + .002, bot + .008], [R + .005, bot + .022], [R, bot + .032]], 0, 1));
  { const tas = kit.tassel([0, yb - .068, 0], .105 + .020 * T, .030 + .0035 * T, 22); s.add('metal', tas.knot); s.add('thread', tas.threads); band(yb - .066, R + .016, .014); }
  // 雲頭吞口：兩股捲雲啣住刀身
  const cl = 1 + .13 * (T - 1); for (const g of mir(tube([[.012, -.022, 0], [.044, -.018, 0], [.062, .006, 0], [.056, .030, 0], [.040, .028, 0], [.040, .014, 0]], (t) => .0092 * (1 - .72 * t), { segs: 30, radial: 10 }))) s.add('metal', X(g, { s: [cl, cl, 1], p: [0, yb, 0] }));
  s.add('metal', blade({ y0: yb, y1: yb + .090 + .006 * T, w: () => .026 * k, th: .0090, sec: 'flat', n: 10, cut1: (u) => -.050 * Math.pow(Math.abs(u), .7) }));
  for (const g of gemPair(0, yb + .022, .0098, .0095 + .001 * T, [1, 1.15, .65])) s.add('gem', g);
  // 刀面偃月紋（嵌金）
  const moon = (mat, v0, v1, f, r, z) => { for (const q of [1, -1]) s.add(mat, tube(Array.from({ length: 22 }, (_, i) => { const v = lerp(v0, v1, i / 21), y = yb + H * v; return [lerp(e(y), b(y), f(i / 21)), y, q * z]; }), (t) => r * Math.pow(Math.sin(PI * clamp(t * .94 + .03)), .8) + .0002, { segs: 36, radial: 6 })); };
  moon('metal', .20, .82, (t) => .44 - .14 * Math.sin(PI * t), .0034, .0060 + .0004 * T);
  if (T >= 2) { // 月魄
    moon('glow', .26, .78, (t) => .55 - .10 * Math.sin(PI * t), .0022, .0064 + .0004 * T);
    const my = yb + H * .60, mx = lerp(e(my), b(my), .66); for (const q of [1, -1]) { s.add('metal', X(torus(.017 + .0012 * T, .0032, 36), { p: [mx, my, q * .0066] })); s.add('gem', X(ball([0, 0, 0], .0125 + .001 * T, [1, 1, .55]), { p: [mx, my, q * .0064] })); }
    // 背月牙：以兩枚短榫接在刀背上的金弦月
    { const l = .175 + .012 * (T - 2), y = yb + H * .66, x = BACK(.66) * k + .050; s.add('metal', X(crescent(l, .0145, 2.5, { th: .0055 }), { r: [0, PI, 0], p: [x, y, 0] })); for (const d of [-.028, .028]) s.add('metal', spike([BACK(.66 + d / H) * k - .008, y + d], PI / 2, x + .004 - BACK(.66 + d / H) * k, .0072, 0, { th: .0045, sec: 'diamond', base: .4 })); s.add('gem', ball([x + .014, y, 0], .0095, [1, 1.5, 1])); }
    for (let i = 0; i < 3; i++) { const u = i / 2; s.add('blade', spike([BACK(.14 + .07 * i) * k - .004, yb + H * (.14 + .07 * i)], 1.0 - .1 * i, .028 + .004 * T - .004 * u, .0062, -.008, { th: .0035, sec: 'diamond', base: .5 })); }
  }
  if (T >= 3) { // 浮月刃與杆上靈環
    if (T === 3) for (const [i, m, v] of [[0, 1, .70], [1, -1, .30]]) { const y = yb + H * v, l = .24 - .03 * i, x = m > 0 ? BACK(v) * k + .165 : EDGE(v) * k - .085, tf = m > 0 ? { r: [0, PI, 0] } : {}, an = { p: [x, y, 0], bob: .010, ph: i * 2, sway: m * .006 }; s.add('blade', X(crescent(l, .022, 2.2), tf), an); s.add('metal', X(crescent(l * .72, .0062, 2.2, { th: .004 }), { ...tf, p: [-m * .012, 0, 0] }), an); s.add('gem', ball([m * .006, 0, 0], .0085), an); }
    for (const [i, y] of [[0, yb - .25], [1, -.28]]) s.add(i ? 'metal' : 'gem', X(torus(.052 + .010 * (T - 3), .0048, 56), { r: [PI / 2 - .48, 0, 0] }), { p: [0, y, 0], tilt: i ? -.28 : .28, bob: .008, ph: i * 2 });
    for (const q of [0, PI]) s.add('metal', tube0(Array.from({ length: 80 }, (_, i) => { const v = i / 79, a = q + v * 5.5 * PI; return [Math.cos(a) * (R + .0016), lerp(.13, yb - .20, v), Math.sin(a) * (R + .0016)]; }), (t) => .0030 * Math.sin(PI * clamp(t * .96 + .02)) + .0006, { segs: 160, radial: 5 }));
    for (const m of [1, -1]) s.add('metal', spike([m * .030, yb - .006], m * 2.25, .085 + .012 * T, .0125, m * .022, { th: .0045 }));
  }
  if (T >= 4) { // 滿月輪：刀後分段金輪、月芒，兩側游月
    const cy = yb + H * .48, Rr = .285, an = { p: [0, cy, -.040], bob: .006, rock: .07, ph: 1 };
    const seg = (r, w, a0, a1, d) => { const N = 30, P = (r, a) => [Math.sin(a) * r, Math.cos(a) * r]; return kit.plate([...Array.from({ length: N + 1 }, (_, i) => P(r + w * Math.sin(PI * i / N) * .5 + .002, lerp(a0, a1, i / N))), ...Array.from({ length: N + 1 }, (_, i) => P(r - w * Math.sin(PI * i / N) * .5 - .002, lerp(a1, a0, i / N)))], d, .0016); };
    for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI + PI / 6; s.add('metal', seg(Rr, .040, a + .07, a + 2 * PI / 6 - .07, .007), an); s.add('gem', X(new GX.OctahedronGeometry(.0135, 0), { s: [.8, 1.6, .7], r: [0, 0, -a], p: [Math.sin(a) * Rr, Math.cos(a) * Rr, 0] }), an); s.add('crystal', spike([Math.sin(a + PI / 6) * (Rr + .014), Math.cos(a + PI / 6) * (Rr + .014)], a + PI / 6, .120, .018, 0, { th: .0028, base: .3 }), an); }
    s.add('dark', torus(Rr - .030, .0032, 90), an);
    // 雙月護持：輪外左右兩口大弦月刃
    for (const m of [1, -1]) { const tf = m > 0 ? { r: [0, PI, 0] } : {}, a2 = { p: [m * (Rr + .100), cy, 0], bob: .012, ph: 1 + m, sway: m * .007 }; s.add('blade', X(crescent(.40, .030, 2.3), tf), a2); s.add('metal', X(crescent(.29, .0085, 2.3, { th: .0046 }), { ...tf, p: [-m * .018, 0, 0] }), a2); s.add('gem', ball([m * .006, 0, 0], .012, [1, 1.6, 1]), a2); }
    s.add('glow', ball([0, L + .070, 0], .013), { p: [BACK(1) * k, 0, 0], bob: .010, ph: 2 }); s.add('metal', X(crescent(.19, .0130, 4.0, { th: .005 }), { r: [0, 0, PI / 2], p: [0, L + .034, 0] }), { p: [BACK(1) * k, 0, 0], bob: .010, ph: 2 });
  }
  return s;
}

/* ══ 三、天狼：大彎刀。深月弧、前寬後收、鉤柄；逐階生牙、化爪 ══ */
const WP = [IRON,
  pal(['#c8c6cc', '#55525e'], ['#d8ccb4', '#6e6050'], ['#74343c', '#2c1018'], ['#4a2a34', '#1c0e14']),
  pal(['#d2ccdc', '#524a6e'], ['#e8ddc2', '#7a6a58'], ['#8c2c40', '#340c1c'], ['#541c30', '#1e0812']),
  pal(['#dcd4ea', '#5a4c82'], ['#f4e9cc', '#8a745a'], ['#a42c44', '#3c0c20'], ['#601830', '#e8d4a8']),
  pal(['#f6f0ff', '#8470b8'], ['#fff5da', '#b09068'], ['#d03450', '#520e2c'], ['#7a1a38', '#fff0c8'])];
function wandao(T) {
  const s = start(WP, T), len = at(T, .95, 1.01, 1.08, 1.16, 1.25), W = at(T, .022, .0245, .027, .030, .0335), bendA = arc(len, (q) => -.30 + 1.72 * Math.pow(q / len, 1.45)), P = bendA.at;
  const w = (y) => { const v = clamp(y / len); return Math.max(.00001, W * (v < .70 ? lerp(.80, 1.52, smooth(.08, .70, v)) : 1.52 * Math.pow(clamp((1 - v) / .30), .78))); };
  s.add('blade', bendA.bend(blade({ y0: 0, y1: len, w, th: .0052 + T * .0003, sec: 'sabre', n: 110 })));
  const N = 64, pts = []; for (let i = 0; i <= 400; i++) { const q = i / 400 * len; for (const u of [-1, 1]) pts.push(P(q, u * w(q))); }
  const top = Math.max(...pts.map((p) => p[1])), lo = Array(N).fill(null), hi = Array(N).fill(null); for (const [x, y] of pts) { const i = clamp(Math.floor(y / top * N), 0, N - 1); lo[i] = lo[i] == null ? x : Math.min(lo[i], x); hi[i] = hi[i] == null ? x : Math.max(hi[i], x); }
  for (let i = 1; i < N; i++) { lo[i] ??= lo[i - 1]; hi[i] ??= hi[i - 1]; } s.len = top; s.half = (y) => { const i = clamp(Math.floor(y / top * N), 0, N - 1); return [lo[i] ?? -W, hi[i] ?? W]; };
  // 彎柄與鉤首
  const gl = .19 + T * .007, H = new GX.CatmullRomCurve3([[0, -.008], [.010, -gl * .35], [.012, -gl * .70], [-.004, -gl], [-.030, -gl - .018]].map(([x, y]) => new GX.Vector3(x, y, 0))), hp = H.getPoints(30).map((v) => [v.x, v.y, 0]);
  s.add('grip', tube(hp.slice(0, 25), (t) => .0122 * (1 + .10 * t), { segs: 30, radial: 14 }));
  s.add('metal', [collar(-.030, .0142, .020), X(tube(hp.slice(23), (t) => .0150 * (1 - .30 * t), { segs: 16, radial: 12 }), {})]);
  const tip = hp.at(-1);
  if (T === 0) { s.add('metal', kit.plate([[-.046, .010], [.046, .010], [.052, -.002], [.040, -.010], [-.040, -.010], [-.052, -.002]], .022, .004)); s.add('metal', ball([tip[0], tip[1], 0], .0115)); return s; }
  // 獸角護手：兩支彎角一上一下
  const gk = at(T, 0, 1, 1.12, 1.26, 1.42), horn = (m, pts2, r, mat) => s.add(mat, tube(pts2.map(([x, y]) => [m * x * gk, y * gk, 0]), (t) => r * (1 - .90 * t) + .0003, { segs: 30, radial: 9 }));
  horn(-1, [[.008, -.004], [.040, -.008], [.068, .006], [.082, .036], [.078, .068]], .0158, 'metal'); horn(1, [[.008, -.004], [.042, -.004], [.066, -.022], [.074, -.052], [.064, -.078]], .0158, 'metal');
  s.add('dark', kit.plate(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 2 * PI, r = i % 2 ? .026 : .033; return [Math.sin(a) * r * gk * .95, Math.cos(a) * r * gk]; }), .030, .006));
  for (const g of gemPair(0, 0, .0155, .0095 + .0008 * T, [1.45, .72, .6])) s.add('gem', g);
  s.add('metal', bendA.bend(blade({ y0: .012, y1: .068, w: (y) => w(y) + .0032, th: .0078, sec: 'flat', n: 10, cut1: (u) => .026 * (Math.abs(u) - .6) + .006 * u })));
  s.add('dark', bendA.bend(blade({ y0: .022, y1: .040, w: (y) => w(y) + .0046, th: .0088, sec: 'flat', n: 3 })));
  s.add('metal', spike([tip[0], tip[1]], -2.15, .050 + .008 * T, .0095, -.012, { th: .005, sec: 'diamond' })); s.add('gem', ball([tip[0], tip[1], 0], .0125)); s.tassel = [tip[0] + .008, tip[1] - .014, 0];
  // 背牙
  const fang = (q, l, wd, mat, lean = .62) => { const p = P(q, w(q) * .82); s.add(mat, spike(p, bendA.phi(q) + lean, l, wd, -l * .30, { th: .0038, sec: 'diamond', base: .55 })); };
  const nf = at(T, 0, 2, 4, 6, 7); for (let i = 0; i < nf; i++) { const f = i / Math.max(1, nf - 1); fang(len * lerp(.13, T === 1 ? .22 : .56, f), (.038 + .008 * T) * (1 - .30 * f), .0085 + .0005 * T, i % 2 && T > 1 ? 'dark' : 'metal'); }
  if (T >= 2) {
    for (const z of [1, -1]) s.add('glow', bendA.bend(tube(Array.from({ length: 20 }, (_, i) => { const q = len * lerp(.13, .78, i / 19); return [w(q) * .18, q, z * (.0054 + T * .0003)]; }), (t) => .0017 * Math.sin(PI * clamp(t * .94 + .03)) + .0002, { segs: 40, radial: 5 })));
    s.add('gem', Array.from({ length: T + 1 }, (_, i) => { const q = len * lerp(.18, .62, i / T), p = P(q, w(q) * .50); return X(ball([0, 0, 0], .0058, [.85, 1.8, 1.45]), { r: [0, 0, -bendA.phi(q)], p: [p[0], p[1], 0] }); }));
    // 狼顎副刃：自護手背側岔出的短彎刃
    { const l = len * (.33 + .012 * T), sb = arc(l, (q) => 1.05 - 1.30 * q / l), g = sb.bend(blade({ y0: 0, y1: l, n: 40, th: .0048, sec: 'sabre', w: (y) => W * .82 * Math.pow(clamp(1 - y / l), .62) + .0001 })); g.translate(W * .45, .034, 0); s.add('blade', g);
      s.add('metal', X(sb.bend(blade({ y0: 0, y1: .050, n: 6, th: .0072, sec: 'flat', w: () => W * .84 })), { p: [W * .45, .034, 0] }));
      const q = sb.at(l * .40, W * .30); s.add('gem', ball([q[0] + W * .45, q[1] + .034, 0], .0085, [1, 1.4, 1.3])); }
    horn(-1, [[.034, -.014], [.066, -.018], [.092, -.004], [.106, .020]], .0094, 'dark'); horn(1, [[.036, .006], [.062, .012], [.086, .002], [.100, -.022]], .0094, 'dark');
  }
  if (T >= 3) { // 爪刃：與主刀同弧的浮空副刃（刃側與背側各一，天階各二）
    const claw = (q0, k, off, i) => { const sub = len * k, g = bendA.bend(blade({ y0: 0, y1: sub, n: 44, th: .0042, sec: 'diamond', w: (y) => W * .66 * Math.pow(Math.sin(PI * clamp(y / sub, .004, .996)), .85) })), m = bendA.at(sub / 2), c2 = P(q0, off), a = bendA.phi(q0) - bendA.phi(sub / 2); g.translate(-m[0], -m[1], 0); const h = X(g, { r: [0, 0, -a] }); const an = { p: [c2[0], c2[1], -.002], bob: .008, ph: i * 1.7, sway: Math.sign(off) * .005 }; s.add('blade', h, an); const rb = bendA.bend(blade({ y0: sub * .12, y1: sub * .80, n: 30, th: .0058, sec: 'flat', w: (y) => W * .15 * Math.sin(PI * clamp((y / sub - .12) / .68, .02, .98)) + .0004 })); rb.translate(-m[0], -m[1], 0); s.add('dark', X(rb, { r: [0, 0, -a] }), an); s.add('gem', ball([0, 0, 0], .0078, [1, 1.6, 1.2]), an); };
    claw(len * .46, .46, -(W * 1.52 + .092), 0); claw(len * .58, .38, W * 1.5 + .100, 1);
    if (T >= 4) { claw(len * .33, .32, -(W * 1.52 + .180), 2); claw(len * .42, .27, W * 1.5 + .205, 3); }
    for (const m of [1, -1]) { s.add('metal', spike([m * .040 * gk, -.012], m * 2.20, .070 + .016 * T, .020, m * .030, { th: .006, sec: 'diamond', base: .6, z: -.006 })); s.add('dark', spike([m * .044 * gk, .010], m * 1.25, .050 + .014 * T, .0135, -m * .022, { th: .005, sec: 'diamond', base: .6, z: -.009 })); }
  }
  if (T >= 4) { // 狼牙環陣與天狼星
    const c0 = P(len * .34, 0), an = { p: [c0[0], c0[1], -.040], bob: .005, spin3: [0, 0, .28], ph: 1 }, R = .235;
    s.add('dark', torus(R, .0040, 96), an); s.add('metal', torus(R - .020, .0022, 96), an);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, l = i % 3 ? .050 : .092; s.add(i % 3 ? 'metal' : 'crystal', spike([Math.sin(a) * R, Math.cos(a) * R], a + .34, l, i % 3 ? .0095 : .0145, -l * .28, { th: .0035, sec: 'diamond', base: .55 }), an); }
    const st = P(len * .84, W * 1.5 + .130); s.add('glow', X(new GX.OctahedronGeometry(.028, 0), { s: [.40, 2.1, .40] }), { p: [st[0], st[1], 0], bob: .010, ph: 0, spin: 1.1 }); s.add('glow', X(new GX.OctahedronGeometry(.022, 0), { s: [1.8, .40, .40] }), { p: [st[0], st[1], 0], bob: .010, ph: 0 });
    s.add('gem', ball([0, 0, 0], .0125), { p: [st[0], st[1], 0], bob: .010, ph: 0 });
  }
  return s;
}

export const WEAPONS = {
  yanling: { cat: 'dao', name: '雁翎', kind: '雁翎刀', steps: ['直身翹鋒素刀', '雲紋刀盤、銅脊環首', '靈線血槽、三羽雁行', '雙側雁陣、護手展羽', '秋月缺輪、群雁列天'], pic: 'M17 56C17 40 17 22 23 3C27 12 26 14 22 20L22 56M12 57H28M19 58V69M19 69a3 3 0 1 0 .1 0M28 46L33 38M29 34L34 26M29 22L33 15', surf: 0, design: yanling },
  dadao: { cat: 'dao', name: '偃月', kind: '大刀', steps: ['朴鐵大刀、木杆', '雲頭吞口、紅纓', '月魄寶珠、背生月牙', '雙浮月刃、雙靈環', '滿月金輪、雙月護持'], pic: 'M18 36C6 28 5 14 24 3C20 10 22 14 23 18L31 16L23 24L22 36ZM14 37H26M18 39L14 50L17 48L20 52L23 48L26 50L22 39M20 52V75M17 72L20 77L23 72', surf: 0, design: dadao },
  wandao: { cat: 'dao', name: '天狼', kind: '彎刀', steps: ['深弧鐵刀、鉤柄', '獸角護手、初生背牙', '狼顎副刃、血晶靈紋', '雙爪浮刃、重角', '四爪裂空、狼牙星環'], pic: 'M15 54C9 36 14 14 36 6C26 16 22 32 21 54M7 48C10 58 16 56 20 55C26 54 30 58 30 63M18 56C21 64 20 70 14 73M22 38L26 34M22 46L27 43', surf: 0, design: wandao },
};
