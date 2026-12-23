// 棍杖：齊眉棍、定海棍、九環錫杖、龍首杖、玉蓮法杖。原點＝握點上緣，杖身向下延伸約四成。
import { GX, kit, join, free, mir, torus, tube, cone, ball, box, spike, lathe, grip, start, IRON, pal } from './forge.js';
const PI = Math.PI, TAU = PI * 2, V3 = GX.Vector3, X = kit.xf;
const { lerp, clamp, smooth } = kit;
const at = (T, ...a) => a[T];

/* ── 工具 ── */
/** 杆身橫向座標：正背面中段約三分之一刻紋槽，兩側大面積留木/鐵本色，最外緣一線亮邊 */
const channel = (a) => { const b = Math.asin(Math.sin(a)), m = Math.abs(b); return Math.sign(b) * (m > 1.45 ? .87 : (m < .40 ? m * 2 : .80 + (m - .40) * .012)); };
/** 帶劍身屬性的掃掠桿：path(t)→V3，r(t) 半徑，s(t) 紋路用的高度座標（公尺） */
function sweep(path, r, s, { seg = 16, n = 60, sec = null, side = null } = {}) {
  const pos = [], nor = [], uv = [], ab = [], idx = []; let B = null;
  for (let j = 0; j <= n; j++) {
    const t = j / n, p = path(t), T = path(Math.min(1, t + 1e-3)).sub(path(Math.max(0, t - 1e-3))).normalize(), U = new V3(0, 0, 1);
    B = new V3().crossVectors(T, U).normalize(); if (side) B.multiplyScalar(side); U.crossVectors(B, T).normalize();
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * TAU, R = r(t) * (sec ? sec(a, t) : 1), q = p.clone().addScaledVector(B, Math.sin(a) * R).addScaledVector(U, Math.cos(a) * R), nn = B.clone().multiplyScalar(Math.sin(a)).addScaledVector(U, Math.cos(a));
      pos.push(q.x, q.y, q.z); nor.push(nn.x, nn.y, nn.z); uv.push(channel(a), s(t)); ab.push(r(t), 0);
    }
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < seg; i++) { const k = j * (seg + 1) + i; idx.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1); }
  for (const [t, up] of [[0, -1], [1, 1]]) { // 封口
    const p = path(t), T = path(Math.min(1, t + 1e-3)).sub(path(Math.max(0, t - 1e-3))).normalize().multiplyScalar(up), c = pos.length / 3, base = t ? n * (seg + 1) : 0;
    pos.push(p.x, p.y, p.z); nor.push(T.x, T.y, T.z); uv.push(0, s(t)); ab.push(r(t), 0);
    for (let i = 0; i <= seg; i++) { pos.push(pos[(base + i) * 3], pos[(base + i) * 3 + 1], pos[(base + i) * 3 + 2]); nor.push(T.x, T.y, T.z); uv.push(0, s(t)); ab.push(r(t), 0); }
    for (let i = 0; i < seg; i++) up > 0 ? idx.push(c, c + 2 + i, c + 1 + i) : idx.push(c, c + 1 + i, c + 2 + i);
  }
  const g = new GX.BufferGeometry(), A = (k, x, m) => g.setAttribute(k, new GX.BufferAttribute(new Float32Array(x), m)); A('position', pos, 3); A('normal', nor, 3); A('uv', uv, 2); A('aB', ab, 2); g.setIndex(idx); return g;
}
/** 直桿：y0→y1，r(y)、c(y)→[x,z] */
const pole = (y0, y1, r, { c = () => [0, 0], sec = null, ...o } = {}) => sweep((t) => { const y = lerp(y0, y1, t), q = c(y); return new V3(q[0], y, q[1]); }, (t) => r(lerp(y0, y1, t)), (t) => lerp(y0, y1, t), { side: -1, sec: sec && ((a, t) => sec(a, lerp(y0, y1, t))), ...o });
const orb = (p, r, sc = [1, 1, 1]) => { const g = new GX.SphereGeometry(r, 12, 9); g.scale(...sc); g.translate(...p); return g; };
/** 水平環 */
const hoop = (R, t, y, seg = 48) => X(new GX.TorusGeometry(R, t, 6, seg), { r: [PI / 2, 0, 0], p: [0, y, 0] });
/** 有稜的箍／柱頭：n 面體旋成 */
const prism = (pr, n = 8, rot = PI / 8) => { let g = new GX.LatheGeometry(pr.map(([r, y]) => new GX.Vector2(Math.max(r, 1e-5), y)), n, rot, TAU); g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
/** 雙緣箍：y0→y1，外徑 R */
const band = (y0, y1, R, lip = 1.14) => { const h = y1 - y0; return lathe([[R * .86, y0], [R * lip, y0 + h * .05], [R * lip, y0 + h * .17], [R, y0 + h * .22], [R, y0 + h * .78], [R * lip, y0 + h * .83], [R * lip, y0 + h * .95], [R * .86, y1]]); };
/** 圓柱面上的雲紋：以 (θ0,y0) 為心的捲雲，半徑 R */
function scroll(R, th0, y0, size, dir = 1, rad = .0022, turns = 1.35) {
  const pts = [], N = 18; for (let i = 0; i <= N; i++) { const t = i / N, a = t * turns * TAU, q = size * (1 - .72 * t), u = dir * (Math.cos(a) * q), v = Math.sin(a) * q; const th = th0 + u / R; pts.push([Math.sin(th) * R, y0 + v, Math.cos(th) * R]); }
  const lead = [-2.4, -1.7].map((k) => { const th = th0 + dir * size * k * -.55 / R * -1; return [Math.sin(th) * R, y0 - size * (k < -2 ? .9 : .35), Math.cos(th) * R]; });
  return tube([...lead, ...pts], (t) => rad * (.35 + .65 * Math.sin(PI * clamp(t * .92 + .04))), { segs: 30, radial: 5 });
}
/** XY 平面的捲鬚／浪花：自 (x,y) 以角度 a（0 向上、正向右）伸出長 L，末端向 dir 捲起 */
function curl(x, y, a, L, dir, rad, z = 0, turn = 3.9) {
  const pts = [[x, y, z]], N = 14; let h = a, px = x, py = y; for (let i = 1; i <= N; i++) { const t = i / N; h += dir * turn * 2.6 * t * t / N; const d = L / N * (1.15 - .55 * t); px += Math.sin(h) * d; py += Math.cos(h) * d; pts.push([px, py, z]); }
  return tube(pts, (t) => rad * (1 - .82 * t), { segs: 26, radial: 6 });
}
/** 蓮瓣一圈：a0 根部仰角、a1 尖端（0 朝上、正值外張） */
function petals(n, r0, len, wd, a0, a1, y, off = 0, th = .0018) {
  const N = 12, R = [0], Y = [0]; for (let i = 1; i <= N; i++) { const a = lerp(a0, a1, (i - .5) / N); R.push(R[i - 1] + Math.sin(a) * len / N); Y.push(Y[i - 1] + Math.cos(a) * len / N); }
  const f = (A, v) => { const i = Math.min(N - 1, Math.floor(v * N)), k = v * N - i; return lerp(A[i], A[i + 1], k); };
  return join(Array.from({ length: n }, (_, i) => X(kit.shell((u, v) => { const x = u * 2 - 1, q = wd * Math.pow(Math.sin(PI * lerp(.14, 1, Math.pow(v, .85))), .85) + 1e-4; return [x * q, y + f(Y, v), r0 + f(R, v) - .42 * x * x * q]; }, 8, 10, { thickness: th }), { r: [0, off + i / n * TAU, 0] })));
}
const gem8 = (r, sy = 1.5, p = [0, 0, 0]) => X(new GX.OctahedronGeometry(r, 0), { s: [1, sy, 1], p });
const wrap = (s, y0, y1, r) => { s.add('grip', grip(y0, y1, r, 1, .04)); };

/* ══ 一、齊眉棍：素木 → 擎天華表 ══ */
const P_QIMEI = [
  pal(['#bd9566', '#5a3d27'], ['#8a7a63', '#3d342b'], ['#6c5844', '#2e241c'], ['#8d7a5e', '#43372b']),
  pal(['#b87848', '#4a281a'], ['#b98f58', '#543822'], ['#5e6a62', '#25302d'], ['#7d4a32', '#341d16']),
  pal(['#a64f36', '#3c1714'], ['#d6ad62', '#6c4722'], ['#4f9080', '#173f3a'], ['#2f5c58', '#12282a']),
  pal(['#aa4a34', '#3a1214'], ['#e9c06a', '#7c5226'], ['#48a08a', '#10443c'], ['#2c6660', '#0f2a2c']),
  pal(['#c85a3c', '#4e1418'], ['#ffdc8a', '#9a6a2c'], ['#62c4a8', '#165a50'], ['#2f7a70', '#ffe4a0']),
];
function qimei(T) {
  const s = start(P_QIMEI, T), L = at(T, .92, .95, .98, 1.00, 1.02), B = at(T, .60, .62, .63, .63, .64), r = at(T, .0145, .0152, .0162, .0172, .0185);
  const knot = (y, y0, k) => k * Math.exp(-(((y - y0) / .014) ** 2));
  s.len = L; const bw = at(T, 0, 0, 0, .115, .165), by = L - at(T, 0, 0, 0, .19, .22); s.half = (y) => { const k = r * 1.2 + (T >= 3 ? .018 * Math.exp(-(((y - by) / .09) ** 2)) : 0); return [-k, k]; };
  s.add('blade', pole(-B, L, (y) => r * (1 - .07 * clamp(y / L) + (T < 2 ? knot(y, .47, .14) + knot(y, -.36, .11) + knot(y, .74, .08) : 0)), { c: (y) => T === 0 ? [.0022 * Math.sin(y * 4.3), .0018 * Math.sin(y * 3.1 + 1)] : [0, 0], n: 70, seg: 14 }));
  wrap(s, -.20, .004, r * 1.09);
  if (T === 0) { s.add('grip', [hoop(r * 1.1, .0026, .012, 24), hoop(r * 1.1, .0026, -.208, 24)]); s.add('dark', [orb([0, L, 0], r * .93, [1, .35, 1]), orb([0, -B, 0], r, [1, .35, 1])]); return s; }
  s.add('metal', [band(.006, .030, r * 1.1), band(-.232, -.208, r * 1.1)]);
  const fl = at(T, 0, .115, .12, .13, .15);
  for (const [y0, up] of [[L, -1], [-B, 1]]) { // 兩端包頭
    const a = Math.min(y0, y0 + up * fl), b = Math.max(y0, y0 + up * fl); s.add('metal', band(a, b, r * (T === 1 ? 1.34 : 1.17)));
    s.add('metal', X(prism(T === 1 ? [[0, -.004], [r * 1.6, 0], [r * 1.5, .012], [r * .9, .026], [0, .032]] : [[0, -.006], [r * 1.55, .004], [r * 1.55, .016], [r * .8, .024], [r * 1.1, .042], [0, .062]]), { r: [up > 0 ? PI : 0, 0, 0], p: [0, y0, 0] }));
    for (const d of [fl + .025, fl + .040]) s.add('metal', hoop(r * 1.05, .0024, y0 + up * d, 24));
    if (T >= 2) for (let i = 0; i < 4; i++) s.add('gem', X(gem8(.0068 + .0006 * T, 1.9), { p: [Math.sin(i * PI / 2) * r * 1.2, y0 + up * fl * .5, Math.cos(i * PI / 2) * r * 1.2] }));
    if (T >= 2) s.add('dark', petals(8, r * 1.0, .050 + .006 * T, .0095, .45, .05, 0, PI / 8), { p: [0, y0 + up * (fl - .012), 0], spin: 0 });
  }
  if (T === 1) { for (const y of [.34, .385, -.36]) s.add('metal', band(y - .014, y + .014, r * 1.12, 1.14)); s.add('dark', [box(.008, .040, .006, [0, L - .045, r * 1.2]), box(.008, .040, .006, [0, L - .045, -r * 1.2])]); return s; }
  // 玄：盤柱靈紋與雙玉環
  const sp = (y0, y1, turns, a0) => tube(Array.from({ length: 49 }, (_, i) => { const t = i / 48, a = a0 + t * turns * TAU; return [Math.cos(a) * r * 1.04, lerp(y0, y1, t), Math.sin(a) * r * 1.04]; }), (t) => .0022 * (.4 + .6 * Math.sin(PI * t)), { segs: 90, radial: 5 });
  for (const a0 of [0, PI]) s.add('metal', sp(.07, L - fl - .06, 3, a0));
  for (const y of [.30, .52]) s.add('metal', band(y - .011, y + .011, r * 1.06));
  const jade = (R, y, ph, tl) => s.add('gem', X(torus(R, .0042, 48), { r: [PI / 2, 0, 0] }), { p: [0, y, 0], bob: .008, ph, spin: .6, tilt: tl });
  jade(.042, .41, 0, .18); if (T === 2) jade(.034, .62, 2, -.2);
  if (T < 3) return s;
  // 地：雲板橫貫、柱頭離身
  const board = (w, h, y, mat) => { const half = [[.012, 0], [.34 * w, h * .10], [.55 * w, h * .46], [.74 * w, h * .50], [.90 * w, h * .30], [w, h * .62], [.93 * w, h * .92], [.82 * w, h * .86], [.83 * w, h * .68]];
    for (const m of [1, -1]) { s.add(mat, X(free([[...half.slice(0, 6).map(([x, q]) => [m * x, q])], [[m * w, h * .62], [m * .93 * w, h * .92], [m * .72 * w, h * .80], [m * .55 * w, h * .96], [m * .34 * w, h * .62], [m * .012, h * .52]], [[m * .012, h * .52], [m * .012, 0]]], .013, .0026), { p: [0, y, 0] }));
      for (const z of [.0075, -.0075]) { s.add('metal', curl(m * .03 * w / .1, y + h * .30, m * 1.45, w * .55, -m, .0034, z)); s.add('metal', curl(m * w * .66, y + h * .60, m * .9, w * .34, m, .0028, z)); } s.add('gem', gem8(.0085, 1.3, [m * w * .80, y + h * .66, 0])); }
    s.add('metal', band(y - .010, y + h * .56, r * 1.3)); for (const z of [1, -1]) s.add('gem', gem8(.010, 1.4, [0, y + h * .27, z * r * 1.42])); };
  board(bw, at(T, 0, 0, 0, .085, .105), by, 'dark');
  const cap = (y, up, k, ph, amp = .006) => { const g = [prism([[0, 0], [r * 1.0, 0], [r * 1.75, .012], [r * 1.75, .022], [r * 1.15, .030], [r * 1.15, .066], [r * 1.9, .078], [r * 1.9, .086], [r * .6, .100], [0, .112]])].map((q) => X(q, { s: k, r: [up > 0 ? 0 : PI, 0, 0] })); s.add('metal', g, { p: [0, y, 0], bob: amp, ph }); };
  cap(L + .028, 1, T > 3 ? 1.15 : .95, 0); cap(-B - .028, -1, .85, 2);
  s.add('glow', [pole(L + .006, L + .040, () => .0042, { n: 2, seg: 8 }), pole(-B - .040, -B - .006, () => .0042, { n: 2, seg: 8 })]);
  s.add('gem', gem8(.017 + .004 * (T - 3), 1.6), { p: [0, L + at(T, 0, 0, 0, .165, .185), 0], bob: .010, ph: 1, spin: 1.1 });
  if (T < 4) return s;
  // 天：下層雲板、八卦天輪、浮柱環列
  board(.100, .066, -B + .235, 'dark');
  const cy = L + .02, R = .170, halo = [X(torus(R, .0042, 96), {}), X(torus(R + .020, .0022, 96), {})];
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 8, bits = [[1, 1, 1], [0, 1, 1], [1, 0, 1], [0, 0, 1], [1, 1, 0], [0, 1, 0], [1, 0, 0], [0, 0, 0]][i];
    bits.forEach((b, j) => { const rr = R + .040 + j * .0125; for (const g of b ? [box(.042, .0072, .007, [0, 0, 0])] : [box(.018, .0072, .007, [-.012, 0, 0]), box(.018, .0072, .007, [.012, 0, 0])]) halo.push(X(g, { r: [0, 0, -a], p: [Math.sin(a) * rr, Math.cos(a) * rr, 0] })); });
    const a2 = i / 8 * TAU; s.add('gem', gem8(.0075, 1.4, [Math.sin(a2) * (R + .010), Math.cos(a2) * (R + .010), 0]), { p: [0, cy, -.035], bob: .006, ph: 3 }); }
  s.add('metal', halo, { p: [0, cy, -.035], bob: .006, ph: 3 });
  for (const m of [1, -1]) [[.092, .50, .34], [.150, .40, .27], [.208, .31, .20]].forEach(([x, y, h], i) => { const an = { p: [m * x, y, -.02], bob: .012, ph: i * 1.3 + (m > 0 ? 0 : .7), sway: m * .004 };
    s.add('blade', blade6(.0125 - .0010 * i, h), an); const tip = (up) => X(prism([[0, 0], [.0175, .002], [.0210, .015], [.0125, .024], [.0160, .040], [0, .064]]), { r: [up > 0 ? 0 : PI, 0, 0], p: [0, up * h / 2, 0] });
    s.add('metal', [tip(1), tip(-1), band(-.014, .014, .0146)], an); s.add('gem', gem8(.0085, 1.6, [0, h / 2 + .086, 0]), an); });
  return s;
}
/** 浮空小柱（劍身材質） */
function blade6(r, h) { return sweep((t) => new V3(0, lerp(-h / 2, h / 2, t), 0), () => r, (t) => .4 + t * h, { seg: 8, n: 4, side: -1 }); }

/* ══ 二、定海棍：玄鐵巨柱、金箍雲紋，至天階鎮海 ══ */
const P_DING = [
  { ...IRON, blade: ['#7c8088', '#2f3036'], metal: ['#76746e', '#2e2d2a'] },
  pal(['#737b90', '#242838'], ['#d9a94c', '#6c441a'], ['#46607a', '#1a2636'], ['#7a3428', '#30140f']),
  pal(['#62688a', '#1a1c32'], ['#ecbc55', '#7e4e1c'], ['#3c7492', '#122c44'], ['#8c2f26', '#36100e']),
  pal(['#66628e', '#1c1836'], ['#f6cb60', '#8a581e'], ['#3e8cac', '#0e3450'], ['#9a2a24', '#3a0c0e']),
  pal(['#8a6a86', '#2a1430'], ['#ffdc78', '#a26a22'], ['#54b4cc', '#114a68'], ['#b02c24', '#ffd680']),
];
function dinghai(T) {
  const s = start(P_DING, T), L = at(T, .90, .93, .96, .99, 1.02), B = at(T, .60, .62, .64, .64, .65), r = at(T, .0265, .0270, .0280, .0292, .0310);
  const bh = at(T, .05, .115, .14, .155, .185), R = r * at(T, 1.18, 1.24, 1.30, 1.36, 1.44);
  s.len = L; s.half = (y) => { const k = r * 1.1 + (R * 1.15 - r * 1.1) * smooth(L - bh - .09, L - bh + .02, y); return [-k, k]; };
  s.add('blade', pole(-B, L, () => r, { seg: 16, n: 40 }));
  wrap(s, -.22, .0, r * 1.07);
  if (T === 0) { for (const [y0, y1] of [[L - bh, L], [-B, -B + bh]]) { s.add('metal', band(y0, y1, R, 1.12)); const y = y0 > 0 ? y0 - .05 : y1 + .05; s.add('metal', band(y - .011, y + .011, r * 1.02, 1.1)); } s.add('dark', [orb([0, L, 0], R * .9, [1, .25, 1]), orb([0, -B, 0], R * .9, [1, .25, 1])]); s.add('metal', [band(.004, .022, r * 1.05), band(-.240, -.222, r * 1.05)]); return s; }
  s.add('metal', [band(.004, .034, r * 1.1), band(-.252, -.222, r * 1.1)]);
  for (const [end, up] of [[L, -1], [-B, 1]]) { // 兩端金箍
    const y0 = Math.min(end, end + up * bh), y1 = Math.max(end, end + up * bh), mid = (y0 + y1) / 2; s.add('metal', band(y0, y1, R, 1.17));
    s.add('metal', X(lathe([[0, -.002], [R * .95, 0], [R * .8, .012], [R * .4, .018], [.0001, .030]]), { r: [up > 0 ? PI : 0, 0, 0], p: [0, end, 0] }));
    for (let i = 0; i < 4; i++) { const a = i * PI / 2; for (const d of [1, -1]) s.add('metal', scroll(R * 1.03, a + d * .36, mid + d * bh * .12, bh * .17, d, .0026 + .0002 * T)); if (T >= 2) s.add('gem', X(gem8(.0068 + .0008 * (T - 2), 1.6), { p: [Math.sin(a) * R * 1.06, mid - up * bh * .02, Math.cos(a) * R * 1.06] })); }
    s.add('metal', hoop(r * 1.03, .0036, end + up * (bh + .022), 32)); if (T >= 2) s.add('metal', [band(Math.min(end + up * (bh + .045), end + up * (bh + .075)), Math.max(end + up * (bh + .045), end + up * (bh + .075)), r * 1.1)]);
  }
  if (T === 1) return s;
  // 玄：金雲盤柱
  const y0 = .09, y1 = L - bh - .12, turns = 2.6;
  s.add('metal', tube(Array.from({ length: 61 }, (_, i) => { const t = i / 60, a = t * turns * TAU; return [Math.sin(a) * r * 1.06, lerp(y0, y1, t), Math.cos(a) * r * 1.06]; }), (t) => .0040 * (.25 + .75 * Math.sin(PI * t)), { segs: 130, radial: 6 }));
  for (let i = 0; i < 8; i++) { const t = (i + .5) / 8, a = t * turns * TAU, y = lerp(y0, y1, t); s.add('metal', scroll(r * 1.07, a - .25, y + .024, .015, -1, .0025)); s.add('metal', scroll(r * 1.07, a + .35, y - .022, .012, 1, .0021)); }
  // 如意雲鉤：兩端箍下外翻，玄階起剪影分明
  for (const [end, up] of [[L, -1], [-B, 1]]) for (const m of [1, -1]) { const y = end + up * (bh + .010), a = up < 0 ? m * 2.05 : m * 1.09, d = up * m, k = T > 2 ? 1.12 : 1; s.add('metal', [curl(m * r * .8, y, a, .125 * k, d, .0095), curl(m * r * .9, y + up * .030, up < 0 ? m * 2.55 : m * .6, .070 * k, d, .0058)]); s.add('gem', gem8(.0075, 1.5, [m * (r + .018), y + up * .014, 0])); }
  s.tassel = [R * .9, L - bh - .03, .008];
  if (T < 3) return s;
  // 地：浪花拱珠、離身金輪
  const WAVE = [[[0, -.012], [.030, -.010], [.066, .012], [.090, .048], [.092, .082], [.076, .108], [.050, .114], [.032, .100]], [[.032, .100], [.046, .098], [.062, .090], [.064, .076], [.054, .068], [.044, .072]], [[.044, .072], [.050, .058], [.064, .062]], [[.064, .062], [.056, .040], [.036, .028], [.018, .030], [0, .036]], [[0, .036], [0, -.012]]];
  /** 一朵浪：浪身＋金邊；m 左右、up 朝上或朝下 */
  const wave = (k, m, up) => { const F = (g) => { let q = X(g, { s: k }); if (m < 0) q = X(q, { r: [0, PI, 0] }); return up < 0 ? X(q, { r: [PI, 0, 0] }) : q; }; const line = (pts, rad) => tube(pts.map(([x, y]) => [x, y, 0]), (t) => rad * (.45 + .55 * Math.sin(PI * clamp(t * .9 + .05))), { segs: 22, radial: 5 });
    return { body: F(free(WAVE, .012, .0025)), rim: [F(line([...WAVE[0], ...WAVE[1].slice(1)], .0042)), ...[.0092, -.0092].map((z) => F(X(line([[.012, .002], [.042, .014], [.066, .040], [.070, .070], [.058, .090], [.044, .090]], .0026), { p: [0, 0, z] })))] }; };
  const waves = (end, up, k) => { for (const m of [1, -1]) for (const [dy, x, q] of [[.62, .80, 1], [.02, .90, .66]]) { const w = wave(k * q, m, up), P = { p: [m * R * x, end - up * bh * (1 - dy), 0] }; s.add('dark', X(w.body, P)); s.add('metal', w.rim.map((g) => X(g, P))); } };
  waves(L, 1, T > 3 ? 1.08 : .88); waves(-B, -1, T > 3 ? .90 : .70);
  for (const [y, k, ph] of [[L + .052, 1, 0], [-B - .050, .85, 2]]) { s.add('metal', [hoop(R * 1.05 * k, .0075, 0), hoop(R * .70 * k, .0032, .014 * Math.sign(y))], { p: [0, y, 0], bob: .007, ph }); }
  s.add('glow', [pole(L + .020, L + .048, () => .006, { n: 2, seg: 8 }), pole(-B - .046, -B - .020, () => .006, { n: 2, seg: 8 })]);
  const py = L + at(T, 0, 0, 0, .12, .150);
  s.add('gem', orb([0, 0, 0], T > 3 ? .034 : .022), { p: [0, py, 0], bob: .010, ph: 1 });
  s.add('metal', torus(T > 3 ? .052 : .036, .0028, 48), { p: [0, py, 0], spin3: [.6, .9, .2] });
  if (T < 4) { for (let i = 0; i < 3; i++) s.add('gem', orb([0, 0, 0], .011), { orbit: [.095, i / 3 * TAU, .7], p: [0, L - bh * .5, 0], bob: .014, ph: i * 2 }); return s; }
  // 天：鎮海——兩側驚濤沖天（不用圓輪，剪影呈焰狀巨浪）、定海寶珠、雙環鎖柱
  s.add('metal', torus(.066, .0024, 60), { p: [0, py, 0], spin3: [-.7, .4, .5] });
  for (const m of [1, -1]) [[.060, -.50, 1.30, -.34], [.078, -.31, 2.15, -.10], [.052, -.07, 1.60, .16]].forEach(([x, dy, k, rz], i) => { const w = wave(k, m, 1), P = { r: [0, 0, rz * m] }, an = { p: [m * x, L + dy, -.045 - .004 * i], bob: .008, ph: i * 1.4, sway: m * .005 };
    s.add('dark', X(w.body, P), an); s.add('metal', w.rim.map((g) => X(g, P)), an); s.add('crystal', X(X(wave(k * 1.2, m, 1).body, { p: [m * .008, -.012, -.022] }), P), an); /* 後層水影 */ s.add('gem', X(orb([m * .112 * k, .112 * k, 0], .0085 + .002 * k), P), an); });
  for (const [y, k, ph] of [[.50, 1, 0], [.28, .82, 2.4]]) { s.add('metal', [hoop(.074 * k, .0065, 0, 64), hoop(.060 * k, .0022, 0, 64)], { p: [0, y, 0], bob: .010, ph, spin: .5, tilt: ph ? -.22 : .22 }); }
  for (let i = 0; i < 6; i++) s.add('gem', orb([0, 0, 0], .0125), { orbit: [.11, i / 6 * TAU, .55], p: [0, i % 2 ? -B + .24 : .66, 0], bob: .016, ph: i });
  return s;
}

/* ══ 三、九環錫杖 ══ */
const P_XI = [
  { ...IRON, blade: ['#8d8176', '#342c28'], metal: ['#8b8172', '#38322b'] },
  pal(['#a9774c', '#40241a'], ['#c59a5c', '#5a3c22'], ['#8a3a2c', '#34120f'], ['#8a5a36', '#38200f']),
  pal(['#a05a3c', '#3a1812'], ['#e2b862', '#74501f'], ['#a03428', '#3c0e0c'], ['#b0742c', '#4a2a0c']),
  pal(['#a44c34', '#38120e'], ['#f2c968', '#85591f'], ['#b4302a', '#400a0c'], ['#c4862c', '#542c08']),
  pal(['#cc6440', '#4c1610'], ['#ffe08c', '#a4722c'], ['#d8443a', '#581014'], ['#d89a30', '#fff0b0']),
];
function xizhang(T) {
  const s = start(P_XI, T), L = at(T, .94, .98, 1.02, 1.06, 1.10), B = at(T, .62, .63, .65, .66, .68), r = at(T, .0118, .0126, .0136, .0145, .0156);
  const H = at(T, .175, .215, .265, .29, .33), W = at(T, .058, .072, .092, .100, .116), y0 = L - H, wr = at(T, .0052, .0062, .0072, .0078, .0086);
  s.len = L; s.half = (y) => { const k = r * 1.2 + .030 * smooth(y0 - .08, y0 + H * .4, y) * (1 - .75 * smooth(y0 + H * .55, L, y)); return [-k, k]; };
  s.add('blade', pole(-B, y0 + .01, () => r, { n: 30, seg: 14 }));
  wrap(s, -.20, .0, r * 1.14);
  s.add('metal', [band(.003, .022, r * 1.15), band(-.220, -.201, r * 1.15)]);
  // 杖鐓
  s.add('metal', lathe([[.0001, -B - .075], [r * .35, -B - .060], [r * 1.05, -B - .010], [r * 1.25, -B], [r * 1.2, -B + .045], [r * 1.0, -B + .055]]));
  // 杖首雙耳圈
  const lobe = (w, h, yb, m) => [[0, yb + .004], [m * w * .42, yb + h * .04], [m * w * .92, yb + h * .24], [m * w, yb + h * .46], [m * w * .72, yb + h * .66], [m * w * .30, yb + h * .74], [m * w * .12, yb + h * .88], [0, yb + h * .93]];
  const wire = (w, h, yb, rad, mat, z = 0, anim) => { for (const m of [1, -1]) s.add(mat, tube(lobe(w, h, yb, m).map((p) => [p[0], p[1], z]), rad, { segs: 44, radial: 8 }), anim); };
  wire(W, H, y0, wr, 'metal');
  s.add('metal', pole(y0, y0 + H * .93, (y) => r * .5, { n: 4, seg: 10 }));
  s.add('metal', lathe([[r * .9, y0 - .030], [r * 1.7, y0 - .016], [r * 1.25, y0 - .004], [r * 1.75, y0 + .010], [r * .7, y0 + .022]]));
  s.add(T < 2 ? 'metal' : 'gem', orb([0, y0 + H * .30, 0], at(T, .008, .010, .016, .019, .023)));
  // 頂珠寶塔
  const top = y0 + H * .91; s.add('metal', lathe(T === 0 ? [[.0001, top], [.008, top + .008], [.004, top + .020], [.0001, L]] : [[r * .5, top], [r * 1.5, top + H * .03], [r * .7, top + H * .055], [r * 1.25, top + H * .08], [r * .5, top + H * .10], [r * .8, top + H * .13], [.0001, top + H * .17]]));
  // 懸環
  const lc = new GX.CatmullRomCurve3(lobe(W, H, y0, 1).map(([x, y]) => new V3(x, y, 0)), false, 'centripetal'), rr = at(T, .019, .021, .025, .027, .031);
  const hang = (x, y, rad, yaw, ph, mat = 'metal') => s.add(mat, X(new GX.TorusGeometry(rad, rad * .14, 7, 28), { p: [0, -rad + wr * .8, 0] }).applyQuaternion(new GX.Quaternion().setFromAxisAngle(new V3(0, 1, 0), yaw)), { p: [x, y, 0], rock: .10 + .02 * (ph % 3), ph });
  const slots = at(T, [.42], [.16, .31, .50], [.10, .23, .37, .52], [.10, .23, .37, .52], [.10, .23, .37, .52]);
  for (const m of [1, -1]) slots.forEach((u, i) => { const p = lc.getPointAt(u); hang(m * p.x, p.y, rr * (1 - .03 * i), m * (i % 2 ? .95 : .30), i * 2 + (m > 0 ? 0 : 1)); });
  if (T >= 2) hang(0, y0 + H * .72, rr * .95, .25, 9);
  if (T === 0) return s;
  s.tassel = [0, y0 - .034, r * 1.7];
  for (const m of [1, -1]) { s.add('metal', curl(m * W * .10, y0 + .020, m * 1.5, W * .55, -m, wr * .6)); s.add('metal', curl(m * W * .95, y0 + H * .50, m * .55, W * .42, m, wr * .55)); }
  for (const y of [.30, -.36]) s.add('metal', band(y - .010, y + .010, r * 1.04));
  if (T < 2) return s;
  // 玄：蓮座、火焰寶珠
  s.add('dark', petals(8, r * 1.2, .045 + .006 * (T - 2), .016, 1.35, .35, y0 - .036)); s.add('metal', petals(8, r * 1.0, .038 + .006 * (T - 2), .012, 1.0, .1, y0 - .030, PI / 8));
  for (const m of [1, -1]) for (let i = 0; i < 2; i++) s.add('dark', spike([m * W * (.90 - .34 * i), y0 + H * (.56 + .18 * i)], m * (.95 - .35 * i), .040 + .006 * T - .008 * i, .0085, m * -.018, { th: .003 }));
  s.add('gem', gem8(.0095, 1.7, [0, L + .014, 0]));
  s.add('metal', [band(.52, .545, r * 1.1), band(.56, .572, r * 1.05)]);
  if (T < 3) return s;
  // 地：外重浮圈、靈珠與飛環
  const W2 = W * 1.42, H2 = H * 1.04; for (const m of [1, -1]) {
    const pts = [[m * W2 * .40, y0 - .030], [m * W2 * .86, y0 + H2 * .10], [m * W2 * 1.02, y0 + H2 * .45], [m * W2 * .80, y0 + H2 * .76], [m * W2 * .36, y0 + H2 * 1.00]], an = { p: [0, 0, 0], sway: m * .006, bob: .004, ph: 1 };
    s.add('metal', tube(pts, (t) => wr * (.35 + .75 * Math.sin(PI * t)), { segs: 40, radial: 8 }), an);
    s.add('metal', [curl(m * W2 * .86, y0 + H2 * .10, m * 2.1, W * .55, -m, wr * .7), curl(m * W2 * 1.0, y0 + H2 * .55, m * .7, W * .55, m, wr * .65)], an);
    s.add('gem', [orb([m * W2 * .36, y0 + H2 * 1.00, 0], .0100), orb([m * W2 * .40, y0 - .030, 0], .0080)], an);
    hang(m * W2 * 1.02, y0 + H2 * .45, rr * .9, m * .4, 4 + m, 'metal'); }
  s.add('gem', orb([0, 0, 0], T > 3 ? .026 : .019), { p: [0, L + (T > 3 ? .085 : .062), 0], bob: .009, ph: 0 });
  s.add('glow', hoop(T > 3 ? .046 : .034, .0022, 0, 48), { p: [0, L + (T > 3 ? .085 : .062), 0], bob: .009, ph: 0, tilt: .25 });
  for (const [y, R2, ph] of [[y0 - .09, .048, 0], [.42, .036, 2]]) s.add('metal', [hoop(R2, .0048, 0), ...[0, 1, 2, 3].map((i) => X(torus(.012, .0022, 20), { p: [Math.sin(i * PI / 2) * R2, -.012, Math.cos(i * PI / 2) * R2], r: [0, i * PI / 2 + PI / 2, 0] }))], { p: [0, y, 0], spin: .45, bob: .008, ph });
  if (T < 4) return s;
  // 天：佛光背輪、蓮瓣光焰、九飛環
  const cy = y0 + H * .50, halo = [torus(.205, .0050, 110), torus(.190, .0022, 96)];
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; halo.push(spike([Math.sin(a) * .207, Math.cos(a) * .207], a, i % 2 ? .040 : .075, i % 2 ? .010 : .0145, i % 2 ? 0 : .012, { th: .0030, base: .5 })); }
  s.add('metal', halo, { p: [0, cy, -.050], bob: .005, ph: 2 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; s.add('gem', orb([Math.sin(a) * .1975, Math.cos(a) * .1975, 0], .0100), { p: [0, cy, -.050], bob: .005, ph: 2 }); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .35, R2 = .27; s.add('metal', [new GX.TorusGeometry(.027, .0046, 6, 28), new GX.TorusGeometry(.015, .0022, 5, 20)], { p: [Math.sin(a) * R2, cy + Math.cos(a) * R2 * 1.02, -.040], bob: .012, ph: i * .7, rock: .12 }); }
  s.add('crystal', petals(10, .020, .095, .026, 1.55, .80, 0, .3), { p: [0, y0 - .050, 0], spin: .25, bob: .004 });
  s.add('dark', petals(12, r * 1.2, .070, .017, 1.95, 1.0, y0 - .030, .2));
  return s;
}

/* ══ 四、龍首杖：老藤曲杖，龍首側顧、懸葫蘆 ══ */
const P_LONG = [
  pal(['#a88660', '#4a3320'], ['#8d7a5c', '#3c3024'], ['#6e5a42', '#2c2218'], ['#7b6852', '#3b3029']),
  pal(['#96603a', '#3a1f12'], ['#b98e52', '#52351c'], ['#4c6a52', '#1c2e22'], ['#4c5c46', '#1f281c']),
  pal(['#804430', '#2e130d'], ['#dcae58', '#6e461a'], ['#3f8468', '#123828'], ['#2f5c48', '#11261d']),
  pal(['#723428', '#260d0c'], ['#eec064', '#7e521e'], ['#38987a', '#0c4032'], ['#8c2c28', '#330c0e']),
  pal(['#8e4230', '#30100c'], ['#ffd880', '#9c6826'], ['#48bc98', '#0e5444'], ['#a82e2a', '#ffd884']),
];
function longshou(T) {
  const s = start(P_LONG, T), k = at(T, 1, 1.05, 1.18, 1.32, 1.50), yt = at(T, .90, .90, .93, .95, .99), B = at(T, .62, .63, .64, .65, .68), r = at(T, .0155, .0165, .0175, .0188, .0205);
  const L = yt + .075 * k, yn = yt - .25, wig = (y) => { const q = smooth(yn, yn - .12, y); return [q * (.0085 * Math.sin(y * 8.6) + .0040 * Math.sin(y * 21 + 1)), q * (.0050 * Math.sin(y * 11.3 + 2))]; };
  s.len = L; s.half = (y) => { const c = -.060 * Math.sin(PI * clamp((y - yn) / (L - yn) * .95)), w = r * 1.25; return [c - w, c + w]; };
  const knots = (y) => [[.50, .28], [.17, .16], [-.37, .24], [.71, .12], [-.55, .14]].reduce((a, [y0, q]) => a + q * Math.exp(-(((y - y0) / .016) ** 2)), 0);
  const gnarl = (a, y) => 1 + .07 * Math.sin(3 * a + y * 23) + .04 * Math.sin(5 * a - y * 41);
  s.add('blade', pole(-B, yn, (y) => r * (.86 + .14 * smooth(-B, .5, y) + knots(y)), { c: wig, sec: gnarl, n: 64, seg: 13 }));
  const crook = [[0, yn - .006], [-.001, yn + .022], [-.024, yt - .185], [-.066, yt - .115], [-.072, yt - .048], [-.040, yt - .004], [.004, yt + .002], [.040, yt - .022]];
  if (!T) crook.push([.056, yt - .056], [.040, yt - .082], [.022, yt - .068]);
  const cv = new GX.CatmullRomCurve3(crook.map(([x, y]) => new V3(x, y, 0)), false, 'centripetal');
  const cr = (t) => r * (T ? 1.0 + .10 * t - .05 * Math.sin(PI * t) : 1.0 + .25 * Math.sin(PI * t * .8) - .55 * smooth(.62, 1, t));
  s.add('blade', sweep((t) => cv.getPointAt(clamp(t)), cr, (t) => yn + t * cv.getLength(), { n: 36, seg: 14, sec: (a, t) => 1 + .06 * Math.sin(3 * a + t * 17) }));
  wrap(s, -.21, .0, r * 1.10);
  s.add('metal', lathe([[.0001, -B - .050], [r * .45, -B - .040], [r * .92, -B - .004], [r * 1.02, -B], [r * 1.0, -B + .040], [r * .86, -B + .046]]));
  // 葫蘆：掛在曲首內側
  const gourd = (x, y, q, drop, ph) => { const g = [lathe([[.0001, -.090], [.022, -.084], [.031, -.064], [.025, -.043], [.0085, -.030], [.0135, -.020], [.0185, -.006], [.013, .006], [.005, .010], [.0045, .020], [.0001, .022]])].map((o) => X(o, { s: q, p: [0, -drop, 0] }));
    s.add(T > 1 ? 'metal' : 'dark', g, { p: [x, y, 0], rock: .09, ph }); s.add('grip', [tube([[0, .004, 0], [.004, -drop * .5, 0], [0, -drop + .018 * q, 0]], .0022, { segs: 10, radial: 6 }), hoop(.0095 * q, .0030 * q, -drop - .030 * q, 20)], { p: [x, y, 0], rock: .09, ph }); if (T >= 2) s.add('gem', [orb([0, -drop - .064 * q, .030 * q], .0065 * q), orb([0, -drop - .064 * q, -.030 * q], .0065 * q)], { p: [x, y, 0], rock: .09, ph }); };
  if (!T) { s.add('dark', [orb([wig(.50)[0] + r * .9, .50, 0], .0085, [1, 1.3, 1]), tube([[wig(.71)[0] - r * .5, .71, 0], [-.030, .735, 0], [-.038, .765, 0]], (t) => .0062 * (1 - .6 * t), { segs: 8 })]); s.add('grip', [hoop(r * 1.12, .0028, .012, 24), hoop(r * 1.12, .0028, -.222, 24)]); return s; }
  gourd(-.010, yt - .006, T >= 3 ? 1.0 : .90, .100 + .004 * T, 0);
  s.add('metal', [band(yn - .028, yn + .010, r * 1.12), band(.004, .024, r * 1.1), band(-.232, -.212, r * 1.1)]);
  // 龍首（局部座標：面向 +X）
  const hp = cv.getPointAt(1), Hm = { p: [hp.x + .004, hp.y - .003, 0], r: [0, 0, -.20], s: k }, H = (mat, g, anim) => s.add(mat, [g].flat().map((o) => X(o, Hm)), anim);
  H('metal', [orb([.008, .004, 0], .030, [1.15, 1.0, .92]),
    tube([[.018, .010, 0], [.052, .013, 0], [.080, .011, 0], [.098, .018, 0]], (t) => .0235 - .0115 * t, { segs: 16, radial: 12 }),
    orb([.098, .022, 0], .0135, [1, .95, 1.15]),
    tube([[.004, -.016, 0], [.034, -.036, 0], [.064, -.041, 0], [.086, -.034, 0]], (t) => .0145 - .0090 * t, { segs: 16, radial: 10 }),
    lathe([[r * 1.0, -.012], [r * 1.35, -.002], [r * 1.05, .010]]).applyMatrix4(new GX.Matrix4().makeRotationZ(-PI / 2)).translate(-.012, 0, 0)]);
  for (const m of [1, -1]) {
    H('gem', orb([.034, .022, m * .0245], .0078, [1.25, .9, .8])); H('metal', [orb([.104, .030, m * .0095], .0062), tube([[.062, .026, m * .018], [.040, .037, m * .026], [.012, .040, m * .026], [-.014, .050, m * .024]], (t) => .0074 * (1 - .65 * t), { segs: 16 })]);
    for (let i = 0; i < 4; i++) H('metal', cone([.040 + .016 * i, -.002, m * (.014 - .0018 * i)], [.05, -1, 0], i === 3 ? .022 : .010, i === 3 ? .0042 : .0028));
    for (let i = 0; i < 3; i++) H('metal', cone([.038 + .016 * i, -.029 - .004 * i, m * .007], [0, 1, 0], i === 2 ? .018 : .009, .0030));
    // 鹿角
    const hl = T >= 2 ? 1 : .7, horn = (pts, rr) => H(T >= 3 ? 'metal' : 'dark', tube(pts.map(([x, y, z]) => [x, y, m * z]), (t) => rr * (1 - .8 * t), { segs: 18, radial: 7 }));
    horn([[.002, .028, .014], [-.030 * hl, .058 * hl + .006, .024], [-.070 * hl, .070 * hl + .004, .030], [-.104 * hl, .096 * hl, .032]], .0078); horn([[-.030 * hl, .056 * hl + .006, .024], [-.030 * hl, .082 * hl + .004, .030], [-.042 * hl, .100 * hl, .032]], .0048); if (T >= 2) horn([[-.066, .072, .029], [-.098, .068, .036], [-.118, .078, .040]], .0040);
    // 鬃
    for (let i = 0; i < 3 + Math.min(2, T - 1); i++) H(i % 2 ? 'metal' : 'dark', spike([-.004 - .004 * i, .020 - .013 * i], -PI / 2 + .50 - .28 * i, .052 + .009 * T - .004 * i, .0095, -.016 + .007 * i, { th: .0034, z: m * (.020 - .0022 * i) }));
    // 龍鬚
    H('metal', tube([[.096, .014, m * .013], [.118, .002, m * .024], [.124, -.026, m * .030], [.108, -.048 - .006 * T, m * .032], [.112 + .004 * T, -.068 - .010 * T, m * .030], [.126 + .006 * T, -.072 - .012 * T, m * .028]], (t) => .0034 * (1 - .75 * t), { segs: 30, radial: 6 }));
  }
  H(T < 2 ? 'dark' : 'gem', orb([.064, -.016, 0], at(T, 0, .0105, .0125, .0135, .0145)));
  for (let i = 0; i < 3; i++) H('dark', spike([.020 + .018 * i, -.046], PI + .55 - .1 * i, .034 - .006 * i, .0062, .010, { th: .0030 }));
  if (T < 2) return s;
  // 玄：背鰭、玉箍、盤杖靈藤
  for (let i = 1; i < 11; i++) { const t = i / 12, p = cv.getPointAt(t), q = cv.getTangentAt(t), n = new V3(-q.y, q.x, 0), a = Math.atan2(n.x, n.y); s.add('metal', spike([p.x + n.x * cr(t) * .75, p.y + n.y * cr(t) * .75], a - .55, .022 + .003 * T + .012 * Math.sin(PI * t), .0072, -.006, { th: .0030 })); }
  const vine = (y0, y1, turns, a0, rad) => tube(Array.from({ length: 49 }, (_, i) => { const t = i / 48, a = a0 + t * turns * TAU, y = lerp(y0, y1, t), c = wig(y), q = r * (1.06 + knots(y)); return [c[0] + Math.sin(a) * q, y, c[1] + Math.cos(a) * q]; }), (t) => rad * (.25 + .75 * Math.sin(PI * t)), { segs: 96, radial: 6 });
  s.add('dark', vine(.05, yn - .03, 2.3, 0, .0040));
  const leaf = (x, y, a, l, m = 'dark') => s.add(m, spike([x, y], a, l, l * .24, l * .15 * Math.sign(a || 1), { th: .0024, base: .15 }));
  for (let i = 0; i < 5; i++) { const t = (i + .5) / 5, a = t * 2.3 * TAU, y = lerp(.05, yn - .03, t), side = Math.sin(a) >= 0 ? 1 : -1; leaf(wig(y)[0] + side * r * .95, y, side * (.75 + .1 * (i % 2)), .036 + .004 * T); }
  s.add('gem', [gem8(.0085, 1.3, [wig(yn - .009)[0], yn - .009, r * 1.3]), gem8(.0085, 1.3, [0, yn - .009, -r * 1.3])]);
  s.tassel = [-r * 1.2, yn - .034, .006];
  if (T < 3) return s;
  // 地：靈芝祥雲、護珠
  const RUYI = [[[0, .030], [.012, .026], [.020, .016]], [[.020, .016], [.036, .022], [.050, .012], [.050, -.004], [.038, -.014], [.026, -.008]], [[.026, -.008], [.016, -.018], [0, -.014]]];
  const zhi = (x, y, q, m, ph) => { const an = { p: [x, y, 0], bob: .010, ph }, full = [...RUYI, ...RUYI.slice().reverse().map((g) => g.slice().reverse().map(([a, b]) => [-a, b]))];
    s.add('metal', X(free(full, .011, .0028), { s: q }), an); s.add('gem', gem8(.0085 * q, 1.2, [0, .006 * q, .008 * q]), an);
    for (const z of [.007, -.007]) s.add('dark', [curl(-.004 * q, -.006 * q, m * -PI / 2, .052 * q, m, .0042 * q, z), ...[1, -1].map((e) => curl(e * .016 * q, -.004 * q, e * 1.9, .040 * q, -e, .0028 * q, z))], an);
    s.add('metal', curl(-.010 * m * q, -.016 * q, -m * 2.0, .085 * q, m, .0052 * q), an); };
  zhi(-.170, yt - .070, 1.05, 1, 0); zhi(.130, yn - .01, .85, -1, 2);
  for (let i = 0; i < 3; i++) s.add('gem', orb([0, 0, 0], .0115), { orbit: [.085, i / 3 * TAU, .6], p: [0, yn - .07, 0], bob: .014, ph: i * 2 });
  for (const [y, R2, ph] of [[.30, .044, 0], [-.40, .036, 2]]) s.add('metal', [hoop(R2, .0042, 0), hoop(R2 * .82, .0016, 0)], { p: [0, y, 0], spin: .4, tilt: .14, bob: .008, ph });
  if (T < 4) return s;
  // 天：壽星祥輪、蟠桃靈珠、雲焰
  const cx = -.006, cy = yt - .02, halo = [new GX.TorusGeometry(.200, .0048, 6, 90), new GX.TorusGeometry(.214, .0020, 5, 90)];
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; halo.push(curl(Math.sin(a) * .216, Math.cos(a) * .216, a + PI / 2 - .5, .085, -1, .0068), curl(Math.sin(a) * .216, Math.cos(a) * .216, a + .15, .048, 1, .0050)); }
  s.add('metal', halo, { p: [cx, cy, -.060], bob: .006, ph: 1 });
  for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * TAU; s.add('gem', orb([Math.sin(a) * .200, Math.cos(a) * .200, 0], .0110, [1, 1.15, 1]), { p: [cx, cy, -.060], bob: .006, ph: 1 }); }
  zhi(-.20, .34, 1.15, 1, 4); zhi(.175, .50, 1.0, -1, 1);
  s.add('crystal', [[-1.05, .12], [-1.45, .15], [-1.88, .13], [-2.30, .09]].map(([a, l], i) => spike([-.050 - .004 * i, .030 - .022 * i], a, l, .0135, .040, { th: .003, base: .2, z: -.014 })), { p: [cx - .012, cy + .008, 0], bob: .005, ph: 0 });
  gourd(wig(.30)[0] + .075, .335, .72, .030, 2); s.add('metal', tube([[0, .345, 0], [.040, .360, 0], [.075, .335, 0]], .0032, { segs: 14, radial: 6 }));
  for (let i = 0; i < 6; i++) s.add('gem', orb([0, 0, 0], .0095), { orbit: [.10, i / 6 * TAU, -.5], p: [0, i % 2 ? .12 : -.33, 0], bob: .018, ph: i });
  return s;
}

/* ══ 五、玉蓮法杖 ══ */
const P_LIAN = [
  { ...IRON, blade: ['#a29a8e', '#48413a'], dark: ['#8e8272', '#3c352e'] },
  pal(['#9ccab4', '#2e5a4c'], ['#c2ccd2', '#5a6876'], ['#8cd4b6', '#2c6c5c'], ['#5a9486', '#22443e']),
  pal(['#a4d4c0', '#2a5e56'], ['#d8d4c2', '#6e6650'], ['#a2e4d2', '#34807c'], ['#e8e4f0', '#6c80a0']),
  pal(['#aedcca', '#2c6660'], ['#ecd596', '#8a682e'], ['#f4c4d8', '#a04c74'], ['#f0e8f4', '#7c6ca0']),
  pal(['#bce4d8', '#34707a'], ['#ffe6a8', '#ac7c34'], ['#ffd2e6', '#c05888'], ['#fff4fa', '#d8a060']),
];
function yulian(T) {
  const s = start(P_LIAN, T), yl = at(T, .80, .82, .83, .84, .87), B = at(T, .61, .63, .65, .66, .66), r = at(T, .0134, .0138, .0144, .0152, .0162);
  const L = yl + at(T, .100, .125, .24, .31, .375), q = at(T, .078, .088, .102, .122, .140);
  s.len = L; s.half = (y) => { const k = r * 1.2 + at(T, .006, .016, .032, .042, .050) * Math.exp(-(((y - yl - .04) / .07) ** 2)); return [-k, k]; };
  const bam = (y) => [-.42, -.22, .22, .42, .62].reduce((a, y0) => a + .20 * Math.exp(-(((y - y0) / .007) ** 2)), 0);
  s.add('blade', pole(-B, yl + .012, (y) => r * (.90 + .14 * smooth(-B, yl, y) + (T < 2 ? bam(y) * .6 : bam(y) * .4)), { n: 76, seg: 14, sec: T >= 2 ? (a, y) => 1 + .09 * Math.sin(3 * a + y * 34) : null }));
  wrap(s, -.19, .0, r * 1.14);
  if (T === 0) { // 木蓮苞
    s.add('metal', [band(.003, .018, r * 1.12), band(-.206, -.191, r * 1.12), lathe([[r * .9, yl - .014], [r * 1.6, yl], [r, yl + .010]])]);
    s.add('dark', petals(6, .012, q, .030, .92, -.78, yl)); s.add('dark', petals(5, .008, q * .92, .019, .48, -.56, yl + .004, .5)); s.add('dark', petals(3, .010, .032, .013, 1.9, .9, yl - .006, .3)); s.add('metal', orb([0, -B - .004, 0], r * 1.1, [1, .7, 1])); return s; }
  s.add('metal', [band(.003, .022, r * 1.15), band(-.212, -.192, r * 1.15), band(yl - .095, yl - .070, r * 1.12)]);
  s.add('metal', lathe([[.0001, -B - .070], [r * .5, -B - .050], [r * 1.3, -B - .022], [r * .9, -B - .008], [r * 1.25, -B + .004], [r * 1.0, -B + .020]]));
  s.add('metal', lathe([[r * .9, yl - .040], [r * 1.7, yl - .022], [r * 1.3, yl - .012], [r * 2.0, yl + .004], [r * 1.2, yl + .012]]));
  if (T === 1) { s.add('dark', petals(6, .012, q, .029, 1.0, -.55, yl)); s.add('dark', petals(6, .009, q * 1.02, .024, .62, -.48, yl + .003, PI / 6)); s.add('gem', orb([0, yl + .040, 0], .016, [1, 1.3, 1])); s.add('gem', gem8(.0085, 1.6), { p: [0, yl + .104, 0], bob: .005, spin: .8 });
    s.add('metal', petals(3, .012, .060, .013, 2.2, 1.1, yl - .012, .5)); for (const m of [1, -1]) s.add('metal', curl(m * r, yl - .075, m * 1.9, .060, -m, .0042)); return s; }
  // 玄以上：重瓣玉蓮
  const open = T - 2; // 0..2
  s.add('dark', petals(8, .016, q, .032 + .004 * open, 1.25 + .14 * open, .12 + .18 * open, yl));
  s.add('dark', petals(8, .012, q * .80, .025 + .003 * open, .72 + .08 * open, -.20 + .08 * open, yl + .006, PI / 8));
  s.add('metal', petals(8, .020, q * .55, .0090, 1.55, .85, yl - .004, PI / 8));
  s.add('crystal', petals(6, .008, q * .66, .017, .42, -.28, yl + .012, .2));
  s.add('gem', orb([0, yl + .030, 0], .018 + .002 * T, [1, .8, 1])); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; s.add('metal', [tube([[0, yl + .034, 0], [Math.sin(a) * .020, yl + .062, Math.cos(a) * .020], [Math.sin(a) * .028, yl + .078, Math.cos(a) * .028]], .0012, { segs: 8, radial: 5 }), orb([Math.sin(a) * .028, yl + .078, Math.cos(a) * .028], .0033)]); }
  s.add('metal', petals(5, r * 1.1, .068, .014, 2.45, 1.0, yl - .018, .3));
  // 懸空靈晶
  const cyr = yl + at(T, 0, 0, .170, .220, .270), cs = at(T, 0, 0, .028, .035, .043), ca = { p: [0, cyr, 0], bob: .009, ph: 0, spin: .7 };
  s.add('gem', gem8(cs * .72, 2.0), ca); s.add('crystal', [gem8(cs * 1.12, 1.9), ...[0, 1, 2, 3].map((i) => gem8(cs * .32, 2.4, [Math.sin(i * PI / 2) * cs * 1.45, -cs * .35, Math.cos(i * PI / 2) * cs * 1.45]))], ca);
  s.add('metal', [-1, 1].map((e) => X(lathe([[.0001, 0], [cs * .34, cs * .10], [cs * .20, cs * .30], [.0001, cs * .62]]), { r: [e < 0 ? PI : 0, 0, 0], p: [0, e * cs * 1.85, 0] })), ca);
  s.add('metal', hoop(cs * 1.75, .0022, 0, 48), { p: [0, cyr, 0], tilt: .30, spin: .5, bob: .009 });
  // 垂珠瓔珞
  const strand = (x, y, n, ph) => s.add('gem', [...Array.from({ length: n }, (_, i) => orb([0, -.016 - .017 * i, 0], .0048)), gem8(.0075, 2.0, [0, -.024 - .017 * n, 0])], { p: [x, y, 0], rock: .08, ph });
  const sw = q * at(T, 0, 0, .80, .86, .88); for (const m of [1, -1]) strand(m * sw, yl + q * at(T, 0, 0, .34, .30, .22), at(T, 0, 0, 3, 4, 5), m + 2);
  for (const m of [1, -1]) s.add('metal', curl(m * r, yl - .075, m * 1.8, .085 + .012 * open, -m, .0050));
  s.add('glow', pole(.05, yl - .11, () => r * .28, { c: () => [0, r * 1.10], n: 4, seg: 6 }));
  if (T < 3) return s;
  // 地：月弧雙翼、飛瓣
  const moon = (R, w, a0, a1, m) => { const N = 30, pt = (i, inner) => { const t = i / N, a = m * lerp(a0, a1, t), rr = R - (inner ? w * Math.sin(PI * t) : 0); return [Math.sin(a) * rr, -Math.cos(a) * rr]; }; return kit.plate([...Array.from({ length: N + 1 }, (_, i) => pt(i, false)), ...Array.from({ length: N - 1 }, (_, i) => pt(N - 1 - i, true))], .009, .0018, { bevelSegments: 1 }); };
  const my = yl + .085; for (const m of [1, -1]) { const R = .175 + .015 * open, an = { p: [0, my, -.012], sway: m * .006, bob: .006, ph: 1 }; s.add('metal', moon(R, .032, .30, 2.45, m), an); s.add('crystal', moon(R + .030, .024, .65, 2.20, m), an);
    for (let i = 0; i < 4; i++) { const a = m * (.75 + .46 * i), x = Math.sin(a) * R, y = -Math.cos(a) * R; s.add('gem', orb([x, y, 0], .0072), an); }
    s.add('metal', curl(m * Math.sin(2.45) * R, -Math.cos(2.45) * R, m * -.9, .055, m, .0042), an); }
  for (let i = 0; i < 5 + 3 * (T - 3); i++) s.add(i % 2 ? 'dark' : 'crystal', X(petals(1, 0, .042, .015, .3, -.3, -.020), {}), { orbit: [.11 + .020 * (i % 3), i * 2.4, .4 + .05 * (i % 3)], p: [0, yl - .14 - .055 * (i % 4) + (T > 3 ? .02 : 0), 0], bob: .02, ph: i });
  for (const [y, R2, ph] of [[yl - .125, .040, 0], [.34, .032, 2]]) s.add('metal', [hoop(R2, .0036, 0)], { p: [0, y, 0], spin: .4, tilt: .2, bob: .008, ph });
  if (T < 4) return s;
  // 天：千瓣天蓮、蓮華光輪、小蓮拱衛
  s.add('crystal', petals(12, .030, q * 1.12, .030, 1.85, 1.0, yl - .006, .26));
  s.add('metal', petals(12, .026, q * .80, .013, 2.05, 1.35, yl - .016));
  const cy = yl + .105, back = [torus(.150, .0030, 96)];
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; back.push(spike([Math.sin(a) * .235, Math.cos(a) * .235], a, i % 2 ? .050 : .090, i % 2 ? .0105 : .016, 0, { th: .0030, base: .12 })); }
  s.add('metal', back, { p: [0, cy, -.055], bob: .005, ph: 2 });
  s.add('glow', torus(.232, .0022, 110), { p: [0, cy, -.055], bob: .005, ph: 2 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; s.add('crystal', gem8(.012, 2.0), { orbit: [.080, a, .9], p: [0, cyr, 0], bob: .012, ph: i }); }
  for (const m of [1, -1]) { const an = { p: [m * .20, yl - .10, 0], bob: .012, ph: m * 2 }; s.add('dark', [petals(7, .006, .050, .017, 1.35, .25, 0), petals(5, .004, .040, .013, .65, -.15, .004, .5)], an); s.add('gem', orb([0, .016, 0], .011), an); s.add('metal', [lathe([[.0001, -.040], [.006, -.022], [.014, -.004], [.0001, .002]])], an); strand(m * .20, yl - .135, 4, m); }
  s.add('dark', petals(7, r * 1.2, .060, .018, 1.55, .5, -B - .004, .2), { p: [0, 0, 0] });
  return s;
}

export const WEAPONS = {
  qimei: { cat: 'gun', name: '齊眉', kind: '齊眉棍', surf: 1, steps: ['素木長棍', '銅箍包頭', '盤柱靈紋、玉環', '雲板橫空、浮柱頭', '八卦天輪、浮柱陣'], pic: 'M20 8V72M17 8h6M17 14h6M17 66h6M17 72h6M20 24C14 24 12 18 7 20C8 25 14 29 20 29C26 29 32 25 33 20C28 18 26 24 20 24', design: qimei },
  dinghai: { cat: 'gun', name: '定海', kind: '如意鐵棍', surf: 0, steps: ['玄鐵粗棍', '雙端雲紋金箍', '如意雲鉤、盤雲', '浪花拱寶珠', '沖天驚濤、雙環'], pic: 'M18 14V64M22 14V64M15 4h10v10H15zM15 64h10v10H15zM18 24c8 4 -4 8 4 12c-8 4 4 8 -4 12M15 12C9 12 7 7 10 5M25 12C31 12 33 7 30 5', design: dinghai },
  xizhang: { cat: 'gun', name: '九環', kind: '九環錫杖', surf: 0, steps: ['鐵圈雙環', '銅首六環、捲雲', '九環蓮座、火珠', '外重浮圈、飛環', '佛光背輪、九飛環'], pic: 'M20 30V74M20 30C8 28 6 14 13 11C17 9 18 8 20 5C22 8 23 9 27 11C34 14 32 28 20 30M20 5V30M10 26a3 3 0 1 0 .1 0M30 26a3 3 0 1 0 .1 0M9 18a3 3 0 1 0 .1 0M31 18a3 3 0 1 0 .1 0', design: xizhang },
  longshou: { cat: 'gun', name: '龍首', kind: '龍首杖', surf: 1, steps: ['老藤曲杖', '龍首銜珠、葫蘆', '鹿角背鰭、靈藤', '靈芝祥雲護珠', '壽輪雲焰、蟠珠'], pic: 'M19 74C22 58 17 46 20 32C20 24 9 22 9 14C10 6 20 5 26 10L36 12L33 15L27 15L33 19L25 19C22 18 21 16 20 15M24 8L18 3M20 14v6M20 20c-4 0 -4 4 -2 5c-5 2 -3 8 2 8s7 -6 2 -8c2 -1 2 -5 -2 -5', design: longshou },
  yulian: { cat: 'gun', name: '玉蓮', kind: '玉蓮法杖', surf: 0, steps: ['鐵杖含苞', '青玉蓮苞、靈珠', '重瓣半開、懸晶', '月弧雙翼、飛瓣', '天蓮光輪、雙小蓮'], pic: 'M20 34V74M20 34C12 34 8 28 8 22C13 23 17 26 20 32C23 26 27 23 32 22C32 28 28 34 20 34M20 32C14 26 16 20 20 17C24 20 26 26 20 32M20 4l3 5l-3 5l-3 -5zM6 16C2 26 6 36 14 40M34 16C38 26 34 36 26 40', design: yulian },
};
