// 刀・第二組：長刀（雙手環首長刀）、本命刀（胚刀→蓮華魂晶）、妖刀（鬼面日式彎刀）。單刃：刃在 -X、刀背在 +X。
import { GX, kit, blade, start, join, torus, tube, cone, ball, box, both, spike, lathe, grip, collar, IRON, pal, at } from './forge.js';
const { lerp, clamp, smooth } = kit, PI = Math.PI, X = kit.xf;

/* ── 共用 ── */
/** 單刃刀身：刀背沿 cu(y) 延續，刃側在鋒尖 tl 段向刀背收攏 */
const saber = (L, W, cu, tl, k = .66, keep = .86) => {
  const w = (y) => W(y) * (y > L - tl ? Math.pow(clamp((L - y) / tl), k) : 1), c = (y) => cu(y) + (W(y) - w(y)) * keep;
  return { w, c, spine: (y) => c(y) + w(y), edge: (y) => c(y) - w(y), slope: (y) => Math.atan((cu(Math.min(L, y + .01)) - cu(Math.max(0, y - .01))) / .02), half: (y) => [c(y) - w(y), c(y) + w(y)] };
};
/** 以頂點色把配件染成指定色（紙符、象牙、朱砂），ref 為該材質的亮色 */
const tint = (g, hex, ref) => { const a = new GX.Color(hex), b = new GX.Color(ref), n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([a.r / b.r, a.g / b.g, a.b / b.b], i * 3); g.setAttribute('color', new GX.BufferAttribute(c, 3)); return g; };
const poly = (pts, d, bv = .0016) => kit.plate(pts, d, bv, { bevelSegments: 2 });
const curveP = (pts, n = 8) => new GX.CatmullRomCurve3(pts.map((p) => new GX.Vector3(...p, 0)), false, 'centripetal').getPoints(pts.length * n).map((p) => [p.x, p.y]);
const oct = (r, p, s = [1, 1, 1]) => X(new GX.OctahedronGeometry(r, 0), { p, s });
/** 飄帶 */
const ribbon = (pts, wd, side = [1, 0, .25]) => kit.ribbon(pts, side, (t) => wd * (.55 + .45 * Math.sin(PI * clamp(t * .8 + .1))) * (t > .94 ? (1 - t) / .06 * .8 + .2 : 1), { segs: 36, nu: 3, thickness: .0016, bulge: .004 });

/* ══ 一、長風：雙手長刀。長直微彎、長柄、環首 ══ */
const CD = [
  IRON,
  pal(['#cfd8de', '#56667a'], ['#c9a562', '#634624'], ['#3f5f86', '#1c2b45'], ['#33486b', '#18233a']),
  pal(['#dbe8f2', '#4f6c8c'], ['#dfc078', '#72522a'], ['#3672a6', '#15345c'], ['#2c527e', '#102440']),
  pal(['#e8f4ff', '#577fa8'], ['#eed292', '#82602e'], ['#2f88c4', '#123f74'], ['#24629a', '#e8d39a']),
  pal(['#ffffff', '#79a6d2'], ['#ffe6ac', '#a37a3a'], ['#48aee8', '#1a5296'], ['#2c72b8', '#ffeab4']),
];
function changdao(T) {
  const s = start(CD, T), L = at(T, .98, 1.04, 1.10, 1.17, 1.25), W = at(T, .0188, .0215, .0238, .0258, .0280), A = at(T, .045, .055, .066, .078, .090), gl = at(T, .34, .36, .375, .39, .405);
  const b = saber(L, (y) => W * (.96 + .10 * smooth(L * .45, L * .85, y)), (y) => A * Math.pow(clamp(y / L), 2.2), .11 + .008 * T);
  s.len = L; s.half = b.half;
  s.add('blade', blade({ y0: 0, y1: L, w: b.w, c: b.c, th: .0050 + .0002 * T, sec: 'sabre', n: 84 }));
  s.add('grip', grip(-gl, -.010, .0132, .74, .03));
  s.add('metal', [collar(-.028, .0145, .018), collar(-gl - .006, .0142, .020)]);
  // 環首
  const R = at(T, .030, .035, .040, .045, .050), ry = -gl - R - .004;
  s.add(T ? 'metal' : 'dark', X(torus(R, .0058 + .0004 * T, 48), { p: [0, ry, 0] }));
  if (T === 0) {
    s.add('metal', poly([[-.034, .006], [.034, .006], [.040, -.001], [.030, -.010], [-.030, -.010], [-.040, -.001]], .024, .003));
    s.add('dark', [collar(-gl * .5, .0137, .012)]);
    s.add('grip', ribbon([[0, ry - R, 0], [.012, ry - R - .045, .004], [.004, ry - R - .09, 0]], .007));
    return s;
  }
  // 雲鉤刀格
  const k = at(T, 0, 1, 1.14, 1.30, 1.46), guard = curveP([[0, .016], [.020, .014], [.040, .022], [.058, .038], [.062, .022], [.052, .002], [.030, -.012], [0, -.018]]).map(([x, y]) => [x * k, y * k]);
  s.add('metal', poly([...guard, ...guard.slice(1, -1).reverse().map(([x, y]) => [-x, y])], .026 + .002 * T, .004));
  for (const g of both(X(ball([0, 0, 0], .0085 + .0008 * T, [1, 1.2, .65]), { p: [0, 0, .0140 + .001 * T] }))) s.add('gem', g);
  // 吞口：包住刀根、上緣尖舌沿刀背延伸
  const th = .085 + .014 * T;
  s.add('metal', blade({ y0: 0, y1: th, w: (y) => b.w(y) + .0042, c: b.c, th: .0074, sec: 'flat', n: 12, cut1: (u) => -th * .62 * (1 - Math.pow(Math.abs(u), 1.6)) }));
  for (const z of both(X(oct(.0060 + .0006 * T, [0, 0, 0], [.8, 1.7, .6]), { p: [0, th * .24 + .006, .0088] }))) s.add('gem', z);
  for (const f of [.34, .66]) s.add('metal', collar(-gl * f, .0139, .013));
  // 環首內三葉
  for (const a of [0, 1.15, -1.15]) s.add('metal', spike([0, ry - R * .55], a, R * (a ? 1.05 : 1.35), R * .22, 0, { th: .0032, sec: 'diamond', base: .2 }));
  s.add('gem', ball([0, ry - R * .55, 0], R * .22));
  // 刀背血槽線
  const line = (y0, y1, off, r, z) => tube(Array.from({ length: 14 }, (_, i) => { const y = lerp(y0, y1, i / 13); return [b.c(y) + b.w(y) * off, y, z]; }), r, { segs: 36, radial: 5 });
  for (const z of [1, -1]) s.add('dark', line(th * .8, L * (.66 + .05 * T), .48, .0016, z * (.0046 + .0002 * T)));
  if (T < 3) s.tassel = [0, ry - R - .006, 0];
  if (T >= 2) {
    // 刀背回鉤
    const hooks = T === 2 ? [.56, .68] : T === 3 ? [.52, .64] : [.46, .57, .68];
    for (const [i, f] of hooks.entries()) { const y = L * f, x = b.spine(y) - .004, k2 = .84 + .09 * T - .08 * i; s.add('metal', poly([[0, -.052], [.020, -.030], [.040, .006], [.046, .060], [.031, .032], [.018, .022], [0, .030]].map(([u, v]) => [x + u * k2 + (b.spine(y + v * k2) - b.spine(y)), y + v * k2]), .0085, .0026)); }
    for (const z of [1, -1]) s.add('glow', line(th + .02, L * .86, -.02, .0014 + .0002 * T, z * (.0056 + .0002 * T)));
    for (const m of [1, -1]) s.add('metal', tube([[m * .020, -.008, 0], [m * .050, -.030, 0], [m * .052, -.062, 0], [m * .036, -.072, 0], [m * .030, -.058, 0]], (t) => .0052 * (1 - .72 * t), { segs: 18 }));
    s.add('dark', X(torus(R * .62, .0026, 36), { p: [0, ry, 0] }));
  }
  if (T >= 3) {
    // 影刃：刀背外側浮空分刃
    const seg = T === 3 ? [[.14, .36], [.40, .60], [.64, .80]] : [[.10, .30], [.33, .53], [.56, .74], [.77, .93]];
    for (const [i, [a, e]] of seg.entries()) { const y0 = L * a, y1 = L * e, o = .030 + .004 * T, ww = (y) => .0115 * Math.pow(Math.sin(PI * clamp(lerp(.12, .94, (y - y0) / (y1 - y0)))), .6) + .0008; s.add('blade', blade({ y0, y1, w: ww, c: (y) => b.spine(y) + o + .030 * Math.pow((y - y0) / (y1 - y0), 2), th: .0036, sec: 'diamond', n: 18 }), { p: [0, 0, 0], bob: .006, ph: i * 1.3 }); s.add('gem', oct(.0085, [0, 0, 0], [.8, 1.7, .8]), { p: [b.spine(y0) + o * .6, y0 - .006, 0], bob: .006, ph: i * 1.3 }); }
    // 環首雙輪
    s.add('metal', torus(R + .022, .0028, 64), { p: [0, ry, 0], spin3: [.5, .9, 0] });
    s.add('glow', torus(R + .040, .0012, 64), { p: [0, ry, 0], spin3: [-.7, .4, .5] });
    // 長帶
    for (const m of [1, -1]) { const py = ry - R * .75, l = T === 3 ? .18 : .22, n = m > 0 ? 1 : .80; s.add(m > 0 ? 'dark' : 'metal', ribbon([[0, 0, 0], [m * .040, -l * .20, .01 * m], [m * .024, -l * .48, -.012 * m], [m * .060, -l * .72, .008], [m * .048, -l, 0]].map(([x, y, z]) => [x * n, y * n, z]), .0105, [1, .35 * m, .5]), { p: [m * R * .6, py, 0], tail: 1, ph: m > 0 ? 0 : 1.7 }); }
    for (const m of [1, -1]) s.add('metal', spike([m * .050 * k, .030 * k], m * .72, .085 + .02 * (T - 3), .0115, m * -.022, { th: .0036, sec: 'diamond', base: .35 }));
  }
  if (T >= 4) {
    // 背後日輪與刃側刀陣
    const oy = .36;
    s.add('metal', torus(.142, .0050, 96), { p: [0, oy, -.034], bob: .004, ph: 0 });
    s.add('glow', torus(.124, .0016, 96), { p: [0, oy, -.034], bob: .004, ph: 0 });
    const flames = join(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 2 * PI + PI / 12; return spike([Math.sin(a) * .145, Math.cos(a) * .145], a + .22, i % 2 ? .045 : .072, .0105, -.018, { th: .003, sec: 'diamond', base: .5 }); }));
    s.add('metal', flames, { p: [0, oy, -.034], bob: .004, ph: 0 });
    // 刀翼：左右各三口小長刀，於日輪兩側斜張成雙翼
    for (const m of [1, -1]) for (let i = 0; i < 3; i++) {
      const a = .20 + i * .36, l = .31 - .038 * i, q = saber(l, () => .0150, (v) => .024 * Math.pow(clamp(v / l), 2), .07);
      const an = { p: [m * (.175 + .088 * i), oy + .175 - .072 * i, -.022], bob: .009, ph: i * .9 + (m > 0 ? 0 : .5), sway: m * .004 };
      const tf = (g, p = [0, 0, 0], r) => { let h = X(g, { r, p: [p[0], p[1] - l / 2, p[2]] }); if (m < 0) h = X(h, { r: [0, PI, 0] }); return X(h, { r: [0, 0, -m * a] }); };
      s.add('blade', tf(blade({ y0: 0, y1: l, w: q.w, c: q.c, th: .0034, sec: 'sabre', n: 28 })), an);
      s.add('metal', [tf(box(.046, .008, .013, [0, 0, 0]), [0, -.002, 0]), tf(torus(.0125, .0030, 24), [0, -.068, 0])], an);
      s.add('grip', tf(grip(-.056, -.004, .0062)), an);
    }
  }
  return s;
}

/* ══ 二、本命刀：由粗胚養成的蓮華魂晶之刃 ══ */
const BM = [
  { ...IRON, blade: ['#8d8b8c', '#38363a'] },
  pal(['#e4dfe6', '#6e6078'], ['#d8ae86', '#70473a'], ['#c4869c', '#62364e'], ['#6c4a68', '#2e1c30']),
  pal(['#f0e8f2', '#80698e'], ['#e8c096', '#7e5040'], ['#e290ac', '#7c385a'], ['#7a4a74', '#2e1a34']),
  pal(['#f9f0fa', '#8c70a4'], ['#f4d2a6', '#8c5c44'], ['#f49cbc', '#94406c'], ['#854a82', '#f2d4b0']),
  pal(['#ffffff', '#a490c8'], ['#ffe6bc', '#a87450'], ['#ffaccc', '#ac4c80'], ['#96549a', '#ffeccc']),
];
/** 立體蓮瓣一圈 */
const petals = (n, r, len, wd, tilt, y, off = 0) => join(Array.from({ length: n }, (_, i) => { const a = off + i / n * 2 * PI, g = kit.shell((u, v) => { const x = u * 2 - 1, q = wd * Math.pow(Math.sin(PI * lerp(.12, 1, v)), .7) * (1 - .25 * v); return [x * q, v * len * Math.cos(tilt * (.45 + v * .55)), r + v * len * Math.sin(tilt * (.45 + v * .55)) - .45 * x * x * q - (v > .8 ? (v - .8) * len * .25 : 0)]; }, 6, 10, { thickness: .0018 }); return X(g, { r: [0, a, 0], p: [0, y, 0] }); }));
/** 平面蓮瓣（光背用），由原點向上 */
const leafPts = (len, wd) => { const R = curveP([[0, 0], [wd * .75, len * .18], [wd, len * .46], [wd * .62, len * .72], [wd * .16, len * .90], [0, len]], 3); return [...R, ...R.slice(1, -1).reverse().map(([x, y]) => [-x, y])]; };
function benming(T) {
  const s = start(BM, T), L = at(T, .735, .80, .87, .95, 1.04), W = at(T, .0240, .0215, .0240, .0262, .0286), gl = at(T, .185, .20, .21, .22, .23);
  if (T === 0) {
    // 胚刀：鍛痕起伏、厚而鈍、斜切平頭
    const r = kit.rng(23), N = Array.from({ length: 24 }, () => r() - .5), nz = (y) => { const q = clamp(y / L) * 22, i = Math.floor(q); return lerp(N[i], N[i + 1], smooth(0, 1, q - i)); };
    const w = (y) => W * (.66 + .34 * smooth(0, L * .75, y) + .26 * nz(y)), c = (y) => .016 * Math.pow(y / L, 2) + .004 * nz(L - y);
    s.len = L; s.half = (y) => [c(y) - w(y), c(y) + w(y)];
    s.add('blade', blade({ y0: 0, y1: L, w, c, th: .0074, sec: 'flat', n: 66, cut1: (u) => -.050 * (1 - u) / 2 - .008 * Math.abs(u), taper: .35 }));
    s.add('dark', lathe([[.0001, -gl - .012], [.010, -gl - .008], [.0112, -.10], [.013, -.006], [.015, .002], [.0001, .006]], 0, .72));
    for (let i = 0; i < 11; i++) s.add('grip', X(torus(.0122, .0030, 20), { r: [PI / 2 + (i % 2 ? .22 : -.16), 0, 0], p: [0, -.018 - i * (gl - .022) / 10, 0], s: [1, 1, .80] }));
    s.add('grip', [ball([0, -gl - .016, 0], .012, [1, .8, .85]), ribbon([[.002, -gl - .018, 0], [.016, -gl - .038, .004], [.010, -gl - .058, 0], [.016, -gl - .078, 0]], .0055)]);
    return s;
  }
  const A = at(T, 0, .045, .058, .070, .084), Wf = (y) => { const v = clamp(y / L); return W * (.74 + .10 * (1 - v) * (1 - v) + .62 * Math.exp(-Math.pow((v - .70) / .19, 2))); };
  const b = saber(L, Wf, (y) => A * Math.pow(clamp(y / L), 2.6) - .012 * Math.sin(PI * clamp(y / L)), .19, .72, .92);
  const cy = L * .215, open = at(T, 0, 0, .023, .030, .038), y1 = cy + .085 + .008 * T;
  s.len = L;
  s.half = (y) => { const h = b.half(y); if (T >= 2 && y < y1) { const o = open * Math.sin(PI * clamp(y / y1)); return [h[0] - o, h[1] + o]; } return h; };
  if (T < 2) s.add('blade', blade({ y0: 0, y1: L, w: b.w, c: b.c, th: .0052, sec: 'sabre', n: 80 }));
  else {
    // 刀身下段分為兩股，環抱魂晶
    const bulge = (y) => open * Math.pow(Math.sin(PI * clamp(y / y1)), .8);
    for (const m of [1, -1]) s.add('blade', blade({ y0: 0, y1: y1 + .030, w: (y) => b.w(y) * (.62 - .14 * smooth(y1 - .04, y1 + .03, y)), c: (y) => b.c(y) + m * (b.w(y) * .5 + bulge(y)), th: .0050, sec: 'diamond', n: 34 }));
    s.add('blade', blade({ y0: y1 - .012, y1: L, w: b.w, c: b.c, th: .0054, sec: 'sabre', n: 70, cut0: (u) => .034 * (1 - Math.abs(u)) }));
    // 魂晶
    const q = at(T, 0, 0, .0205, .0240, .0285);
    s.add('metal', [cone([b.c(cy), cy - q * 2.9, 0], [0, 1, 0], q * 1.45, q * .52), cone([b.c(cy), cy + q * 2.9, 0], [0, -1, 0], q * 1.45, q * .52), ...[1, -1].map((m) => tube([[b.c(cy), cy - q * 2.6, 0], [b.c(cy) + m * q * 1.15, cy - q * 1.5, 0], [b.c(cy) + m * q * .85, cy - q * .4, 0]], (t) => .0030 * (1 - .8 * t), { segs: 12 }))]);
    const fl = { p: [b.c(cy), cy, 0], bob: .004, ph: 0, spin: .7 };
    s.add('gem', oct(q, [0, 0, 0], [.85, 1.9, .85]), fl);
    if (T >= 3) { s.add('crystal', oct(q * 1.55, [0, 0, 0], [.9, 1.8, .9]), { ...fl, spin: -.4 }); s.add('metal', X(torus(q * 1.9, .0020, 48), { r: [PI / 2, 0, 0] }), { p: [b.c(cy), cy, 0], tilt: .32, spin: 1.1, bob: .004, ph: 0 }); }
    s.add('glow', tube(Array.from({ length: 12 }, (_, i) => { const y = lerp(y1 + .02, L * .86, i / 11); return [b.c(y) + b.w(y) * .10, y, 0]; }), (t) => (.0022 + .0004 * T) * (1 - .8 * t), { segs: 30, radial: 6, up: [0, 0, 1], section: (a) => [Math.cos(a * 2 * PI) * .8, Math.sin(a * 2 * PI) * 2.6] }));
  }
  s.add('grip', grip(-gl, -.012, .0122, .80, .12));
  s.add('metal', [collar(-.026, .0136, .016), collar(-gl - .004, .0134, .014)]);
  // 蓮苞 → 蓮座
  const P = at(T, 0, .050, .062, .072, .082);
  s.add('metal', lathe([[.0001, -.026], [.014, -.022], [.022, -.008], [.021, .006], [.012, .012], [.0001, .012]], 0, .9));
  s.add('dark', petals(7, .012, P, .0135 + .0010 * T, at(T, 0, .48, .85, 1.02, 1.12), -.004, .2));
  if (T >= 2) s.add('metal', petals(7, .015, P * .92, .013 + .001 * T, at(T, 0, 0, 1.45, 1.55, 1.68), -.012, .65));
  if (T >= 3) s.add('dark', petals(10, .018, P * 1.05, .0145, at(T, 0, 0, 0, 2.05, 2.15), -.018, .1));
  // 劍首蓮蓬與靈珠
  const py = -gl - .012;
  s.add('metal', lathe([[.0001, -.026], [.010, -.022], [.019, -.008], [.012, .002], [.0001, .004]], py, .85));
  s.add('gem', ball([0, py - .032, 0], .0075 + .0008 * T));
  if (T >= 2) s.add('dark', petals(6, .008, .030 + .004 * T, .009, 2.35, py - .006, .1));
  s.tassel = [0, py - .042, 0];
  if (T >= 3) {
    // 浮空蓮瓣刃
    const n = T === 3 ? 2 : 3;
    for (const m of [1, -1]) for (let i = 0; i < n; i++) { const x = m * (.078 + .034 * i), y = .075 + .062 * i + (T - 3) * .015; const an = { p: [x, y, .006], bob: .012, ph: i * 1.5 + m, sway: m * .007 }, rz = -m * (.30 + .26 * i), tf = { r: [0, 0, rz], p: [0, -.02, 0] }; s.add('crystal', X(poly(leafPts(.178 - .022 * i, .031 - .003 * i), .006, .0018), tf), an); s.add('dark', X(poly(leafPts(.082 - .010 * i, .0135 - .001 * i), .0085, .002), tf), an); s.add('metal', X(spike([0, .070 - .008 * i], 0, .085 - .012 * i, .0042, 0, { th: .0046, sec: 'diamond', base: .2 }), tf), an); }
  }
  if (T >= 4) {
    // 蓮華光背：兩重大瓣與法輪
    const oy = cy, an = { p: [0, oy, -.040], bob: .004, ph: 0 };
    const big = [], rib = [], small = [];
    for (let i = 0; i < 9; i++) { const a = (i - 4) * .56, rz = { r: [0, 0, -a] }, l = .205 - .012 * Math.abs(i - 4); big.push(X(X(poly(leafPts(l, .038), .0036, .0012), { p: [0, .085, 0] }), rz)); rib.push(X(spike([0, .10], 0, l * .72, .0050, 0, { th: .0036, sec: 'diamond', base: .2 }), rz)); }
    for (let i = 0; i < 10; i++) { const a = (i - 4.5) * .56; small.push(X(X(poly(leafPts(.088, .021), .006, .0016), { p: [0, .074, 0] }), { r: [0, 0, -a] })); }
    s.add('crystal', join(big), an); s.add('metal', join(rib), an); s.add('dark', join(small), { ...an, p: [0, oy, -.030] });
    s.add('metal', torus(.082, .0038, 72), { ...an, p: [0, oy, -.030] });
    s.add('glow', torus(.104, .0016, 80), an);
    // 環身靈魄
    for (let i = 0; i < 6; i++) s.add('gem', oct(.0105, [0, 0, 0], [.75, 1.5, .75]), { orbit: [.14 + .02 * (i % 2), i * PI / 3, .55], p: [0, L * (.46 + .075 * i), 0], bob: .012, ph: i });
    // 刀尖化蓮
    const top = { p: [b.c(L) + .004, L + .068, 0], bob: .010, ph: 2, rock: .5 };
    const ring = (n, len, wd, d, off = 0) => join(Array.from({ length: n }, (_, i) => X(poly(leafPts(len, wd), d, .0012), { r: [0, 0, off + i / n * 2 * PI] })));
    s.add('crystal', ring(8, .082, .023, .004), top); s.add('dark', ring(8, .050, .015, .008, PI / 8), top); for (const z of [1, -1]) s.add('gem', ball([0, 0, z * .006], .0145), top); s.add('metal', torus(.0185, .0032, 32), top);
  }
  return s;
}

/* ══ 三、妖刀：鎬造反刀、菱卷柄。角、眼、符、鬼火逐階現形 ══ */
const YD = [
  IRON,
  pal(['#d4d2da', '#57526a'], ['#b89258', '#5a3e22'], ['#4a3550', '#1d1224'], ['#43283f', '#190e1c']),
  pal(['#cfc4dc', '#43305c'], ['#c49a5a', '#5e3a22'], ['#8c2c40', '#36101f'], ['#5c1f34', '#1e0a14']),
  pal(['#c8b4dc', '#38204e'], ['#d4a45c', '#663a20'], ['#b02c38', '#420e1a'], ['#761c2e', '#e6cfae']),
  pal(['#e2c8ee', '#40185a'], ['#f0c06c', '#7e4620'], ['#d8323a', '#560c1a'], ['#961c2c', '#f4dcb0']),
];
/** 鬼面（正面朝 +Z，原點在面心） */
function oni(k = 1) {
  const face = curveP([[0, .022], [.014, .024], [.030, .030], [.036, .010], [.028, -.012], [.018, -.030], [0, -.038]]);
  const F = poly([...face, ...face.slice(1, -1).reverse().map(([x, y]) => [-x, y])], .016, .005);
  const horn = [], brow = [], eye = [], fang = [], mouth = [];
  for (const m of [1, -1]) {
    horn.push(tube([[m * .018, .022, 0], [m * .034, .040, .002], [m * .046, .066, 0], [m * .040, .094, -.004]], (t) => .0075 * (1 - .9 * t), { segs: 18 }));
    brow.push(tube([[m * .002, .005, .010], [m * .014, .014, .012], [m * .032, .018, .006]], (t) => .0046 * (1 - .6 * t), { segs: 10 }));
    eye.push(ball([m * .0135, .0035, .0085], .0058, [1.3, .75, .7]));
    fang.push(cone([m * .0095, -.0230, .0090], [m * .2, 1, .15], .016, .0034), cone([m * .0060, -.0105, .0095], [0, -1, .1], .009, .0024));
  }
  mouth.push(poly([[-.015, -.011], [.015, -.011], [.010, -.024], [-.010, -.024]], .004, .001));
  const S = (g) => X(join(g), { s: k });
  return { face: X(F, { s: k }), horn: S(horn), brow: S(brow), eye: S(eye), fang: S(fang), mouth: X(join(mouth), { p: [0, 0, .0082 * k], s: k }), nose: X(ball([0, -.005, .010], .0062, [1, 1.15, .9]), { s: k }) };
}
/** 撕裂符紙（頂端在原點，向下垂）：紙面、朱砂字 */
function ofuda(s, T, h, wd, anim, rz = 0) {
  const ref = YD[T].metal[0], R = { r: [0, 0, rz] };
  s.add('metal', tint(X(poly([[-wd, -.012], [wd, -.012], [wd * 1.06, -h * .55], [wd * .9, -h * .86], [wd * .55, -h * .80], [wd * .18, -h], [-wd * .22, -h * .84], [-wd * .62, -h * .95], [-wd * 1.0, -h * .78], [-wd * .94, -h * .4]], .0022, .0006), R), '#eee3c2', ref), anim);
  const ink = [box(wd * 1.15, .0038, .0034, [0, -.022, 0]), box(.0030, h * .46, .0034, [0, -h * .45, 0]), box(wd * .9, .0032, .0034, [0, -h * .34, 0]), X(box(wd * .95, .0030, .0034, [0, 0, 0]), { r: [0, 0, .5], p: [0, -h * .50, 0] }), X(box(wd * .85, .0030, .0034, [0, 0, 0]), { r: [0, 0, -.55], p: [0, -h * .60, 0] })];
  s.add('metal', tint(X(join(ink), R), '#b81e22', ref), anim);
  s.add('metal', tube([[0, .004, 0], [0, -.014, 0]], .0012, { segs: 4, radial: 5 }), anim);
}
/** 鬼火：淚滴焰體＋焰芯 */
function wisp(s, p, r, ph, lean = 0) {
  const an = { p, bob: .016, ph, sway: .012 }, R = { r: [0, 0, lean] };
  s.add('crystal', X(tube([[0, -r, 0], [0, 0, 0], [r * .35, r * 1.3, 0], [-r * .15, r * 2.2, 0], [r * .30, r * 3.2, 0]], (t) => r * (t < .25 ? Math.sin(t / .25 * PI / 2) * .96 + .04 : Math.pow(1 - (t - .25) / .75, 1.2) + .02), { segs: 22, radial: 10, up: [0, 0, 1] }), R), an);
  s.add('glow', ball([0, -r * .1, 0], r * .46, [1, 1.2, 1]), an);
  s.add('crystal', X(spike([r * .5, r * .2], .45, r * 2.0, r * .30, r * .5, { th: r * .18 }), R), an);
}
function yaodao(T) {
  const s = start(YD, T), L = at(T, .78, .84, .90, .97, 1.05), W = at(T, .0168, .0180, .0196, .0214, .0236), A = at(T, .058, .066, .076, .088, .102), gl = at(T, .255, .265, .275, .285, .30);
  const cu = (y) => A * Math.pow(Math.abs(y) / L, 1.75), b = saber(L, (y) => W * (1.04 - .12 * clamp(y / L)), cu, .075 + .008 * T, .55, .80);
  s.len = L; s.half = b.half;
  s.add('blade', blade({ y0: 0, y1: L, w: b.w, c: b.c, th: .0056, sec: 'sabre', n: 90 }));
  // 柄：順著反勢微彎
  const gx = (y) => cu(y) * .9, hilt = Array.from({ length: 10 }, (_, i) => { const y = lerp(-.008, -gl, i / 9); return [gx(y), y, 0]; });
  s.add('grip', tube(hilt, (t) => { const q = .0132 * (1 - .07 * Math.sin(PI * t)); return [q, q * .74]; }, { segs: 40, radial: 16, up: [0, 0, 1] }));
  // 菱形鮫皮目與目貫
  const ref = YD[T].metal[0], nd = Math.floor((gl - .05) / .030);
  for (let i = 0; i < nd; i++) { const y = -.042 - i * .030; for (const z of [1, -1]) s.add('metal', tint(oct(.0062, [gx(y), y, z * .0094], [.85, 1.55, .34]), T < 3 ? '#cfc6ac' : '#f0d9a0', ref)); }
  s.add('metal', lathe([[.0001, -.020], [.010, -.019], [.0145, -.012], [.0145, .006], [.012, .007]], -gl, .76).translate(gx(gl), 0, 0));
  // 鎺
  if (T) s.add('metal', blade({ y0: .004, y1: .046, w: (y) => b.w(y) + .0022, c: b.c, th: .0074, sec: 'flat', n: 6, cut1: (u) => .008 * u }));
  // 鍔
  const tr = at(T, .032, .040, .045, .050, .056);
  if (T === 0) { s.add('dark', lathe([[.0001, -.0045], [tr - .003, -.0045], [tr, 0], [tr - .003, .0045], [.0001, .0045]], 0, .80)); return s; }
  const mokko = Array.from({ length: 48 }, (_, i) => { const a = i / 48 * 2 * PI, r = tr * (1 - .10 * Math.pow(Math.abs(Math.sin(2 * a)), 3)); return [Math.cos(a) * r, Math.sin(a) * r * .82]; });
  s.add('dark', X(poly(mokko, .010, .0026), { r: [PI / 2, 0, 0] }));
  s.add('metal', X(kit.tube(mokko.map(([x, z]) => [x, 0, z]), .0030, { closed: true, segs: 72, radial: 8 }), {}));
  s.add('metal', collar(-.020, .0142, .014, .76));
  s.tassel = [gx(gl), -gl - .022, 0];
  // 朱色下緒：自鍔背側垂下的長緒與結
  s.add('dark', ball([tr * .80, -.014, .006], .0095, [1, .85, .9]));
  for (const [i, l] of [[0, .185], [1, .135]].map(([i, l]) => [i, l + .016 * T])) s.add('dark', ribbon([[0, 0, 0], [.022 + .012 * i, -l * .25, .006], [.016 + .018 * i, -l * .55, -.004], [.040 + .016 * i, -l * .80, .004], [.034 + .022 * i, -l, 0]], .0085 - .001 * i), { p: [tr * .80, -.016, .006 - .010 * i], tail: 1, ph: i * 1.6 });
  if (T === 1) {
    for (const z of [1, -1]) s.add('gem', ball([0, -.001, z * tr * .80], .0058, [1.3, .9, .7]));
    for (const m of [1, -1]) s.add('metal', tube([[m * tr * .8, .002, 0], [m * (tr + .016), .010, 0], [m * (tr + .019), .030, 0], [m * (tr + .009), .042, 0]], (t) => .0072 * (1 - .9 * t), { segs: 18 }));
    return s;
  }
  // 鬼角鍔
  const hk = at(T, 0, 0, 1, 1.30, 1.75);
  for (const m of [1, -1]) {
    s.add('metal', tube([[m * tr * .8, .002, 0], [m * (tr + .022 * hk), .012 * hk, 0], [m * (tr + .030 * hk), .044 * hk, 0], [m * (tr + .016 * hk), .082 * hk, 0]], (t) => .0090 * (.8 + .2 * hk) * (1 - .93 * t), { segs: 24 }));
    s.add('dark', tube([[m * tr * .7, -.003, 0], [m * (tr + .018 * hk), -.016 * hk, 0], [m * (tr + .034 * hk), -.012 * hk, 0], [m * (tr + .042 * hk), .006 * hk, 0]], (t) => .0058 * (1 - .9 * t), { segs: 16 }));
  }
  // 妖眼（沿刀背）：眼瞼、眼珠、豎瞳
  const eyeAt = (y, k, anim) => {
    const x = b.spine(y) - .0035, a = b.slope(y), tf = (g) => X(g, { r: [0, 0, -a], p: [x, y, 0] });
    const lid = curveP([[-.0165, 0], [-.006, .0095], [.006, .0100], [.0175, .002]]), low = curveP([[.0175, .002], [.006, -.0092], [-.006, -.0088], [-.0165, 0]]);
    s.add('dark', tf(X(poly([...lid, ...low.slice(1, -1)], .0130, .0030), { s: [k, k, 1] })), anim);
    for (const z of [1, -1]) { s.add('gem', tf(ball([.001 * k, 0, z * .0062], .0064 * k, [1.25, .95, .55])), anim); s.add('metal', tf(tint(ball([.001 * k, 0, z * .0098], .0030 * k, [.34, 1.7, .5]), '#1a0508', ref)), anim); }
    s.add('metal', tf(tube([[-.017 * k, 0, 0], [-.005 * k, .0112 * k, 0], [.008 * k, .0112 * k, 0], [.024 * k, .006 * k, 0]], (t) => .0020 * k * (1 - .7 * t), { segs: 14, radial: 6 })), anim);
  };
  const ne = at(T, 0, 0, 1, 3, 5);
  for (let i = 0; i < ne; i++) eyeAt(T === 2 ? .100 : lerp(.135, L * .72, i / Math.max(1, ne - 1)), at(T, 0, 0, 1.35, 1.32, 1.46) * (1 - .075 * i));
  // 符紙
  const hang = (x, y, z, h, wd, ph, rz) => ofuda(s, T, h, wd, { p: [x, y, z], tail: 1, ph }, rz);
  hang(-tr - .004, -.010, .004, .105 + .012 * T, .0125 + .0008 * T, 0, -.20);
  if (T >= 3) hang(tr + .024 * hk, -.004, -.012, .090 + .012 * T, .0125, 1.8, .24);
  // 鬼面鍔
  if (T >= 3) {
    const o = oni(at(T, 0, 0, 0, 1.0, 1.22));
    for (const [mat, g, col] of [['metal', o.face], ['dark', o.horn], ['metal', o.brow], ['gem', o.eye], ['metal', o.fang, '#f2ead2'], ['metal', o.mouth, '#240608'], ['metal', o.nose]]) for (const q of both(X(g, { p: [0, -.006, tr * .82 - .002] }))) s.add(mat, col ? tint(q, col, ref) : q);
    // 妖紋刃文
    for (const z of [1, -1]) s.add('glow', tube(Array.from({ length: 34 }, (_, i) => { const y = lerp(.052, L - .07, i / 33); return [b.c(y) - b.w(y) * (.46 + .20 * Math.sin(i * 1.55) * (i % 3 ? 1 : .3)), y, z * .0042]; }), .0011 + .0002 * (T - 3), { segs: 120, radial: 5 }));
    wisp(s, [-.115, L * .26, .02], .0165, 0, .18); wisp(s, [b.spine(L * .5) + .085, L * .50, -.02], .0145, 2.1, -.18); wisp(s, [b.edge(L * .74) - .075, L * .72, 0], .012, 4.0, .12);
  }
  if (T >= 4) {
    // 背後鬼影
    const oy = L * .34, o = oni(3.3), an = { p: [0, oy, -.085], bob: .012, ph: 1.3 };
    s.add('dark', [o.face, o.nose, o.horn], an); s.add('metal', o.brow, an);
    s.add('metal', [tint(X(o.mouth, {}), '#240608', ref), ...[1, -1].map((m) => tint(X(ball([0, 0, 0], .017, [1.7, .85, .35]), { r: [0, 0, m * .38], p: [m * .046, .012, .027] }), '#2a060c', ref))], an);
    for (const m of [1, -1]) s.add('gem', X(ball([0, 0, 0], .014, [1.6, .7, .6]), { r: [0, 0, m * .38], p: [m * .046, .012, .032] }), an);
    s.add('metal', [1, -1].flatMap((m) => [cone([m * .031, -.076, .032], [m * .2, 1, .1], .052, .0090), cone([m * .019, -.035, .034], [0, -1, .1], .028, .0062)]).map((g) => tint(g, '#f2ead2', ref)), an);
    // 斷裂注連繩環與垂符
    const R = .215, rope = (ph) => tube(Array.from({ length: 80 }, (_, i) => { const t = i / 79, a = lerp(.42, 2 * PI - .42, t), q = .0062 * Math.sin(PI * clamp(t * .9 + .05)), tw = a * 17 + ph, r = R + Math.cos(tw) * q; return [Math.sin(a) * r, Math.cos(a) * r, Math.sin(tw) * q]; }), (t) => .0064 * (.35 + .65 * Math.sin(PI * clamp(t * .9 + .05))), { segs: 180, radial: 6 });
    const ring = { p: [0, oy, -.050], bob: .006, ph: 0 };
    s.add('metal', tint(join([rope(0), rope(PI)]), '#d9c48c', ref), ring);
    for (const [i, a] of [1.05, 1.95, -1.05, -1.95].entries()) ofuda(s, T, .105, .0125, { p: [Math.sin(a) * R, oy + Math.cos(a) * R - .004, -.040], tail: 1, ph: i * 1.4 });
    for (const [i, a] of [.62, 1.5, 2.4, -.62, -1.5, -2.4].entries()) s.add('dark', spike([Math.sin(a) * (R + .006), Math.cos(a) * (R + .006)], a, .058 - .006 * (i % 3), .0095, .012 * Math.sign(a), { th: .0035, sec: 'diamond', base: .5 }), ring);
    wisp(s, [.135, .02, .02], .0175, 3.1, -.2); wisp(s, [-.14, -.10, 0], .0135, 5.2, .2); wisp(s, [b.c(L) + .035, L + .075, 0], .016, 1.0, -.3);
  }
  return s;
}

export const WEAPONS = {
  changdao: { cat: 'dao', name: '長風', kind: '長刀', steps: ['素鐵長刃、鐵環首', '雲鉤刀格、三葉環首', '刀背回鉤、靈脈刀脊', '浮空影刃、環首雙輪', '日輪懸背、雙翼刀屏'], pic: 'M26 3C23 12 23 28 23 44L17 44C17 28 18 14 26 3ZM23 18L29 16L27 26L23 27M12 42C11 49 16 49 20 46C24 49 29 49 28 42M18 48V67M22 48V67M20 67a5 5 0 1 0 .1 0', design: changdao },
  benming: { cat: 'dao', name: '本命', kind: '本命刀', steps: ['鍛痕粗胚、布纏柄', '刀胚成形、蓮苞護手', '刀分兩股、懷抱魂晶', '蓮座盛開、浮空瓣刃', '蓮華光背、刀尖化蓮'], pic: 'M27 4C16 14 12 26 17 38L16 56H23L23 38C28 30 24 20 27 4ZM20 40l3 6-3 6-3-6ZM20 58C15 57 9 55 7 50C12 49 17 52 20 58C23 52 28 49 33 50C31 55 25 57 20 58M20 58V71M20 71a3 3 0 1 0 .1 0', design: benming },
  yaodao: { cat: 'dao', name: '妖刀', kind: '日本妖刀', steps: ['素鐵反刀、圓鍔', '角芽木瓜鍔、朱緒', '鬼角生鍔、刀背開眼', '鬼面鍔、三眼鬼火', '鬼影臨身、斷繩封符'], pic: 'M28 3C22 18 17 34 16 51L21 52C22 36 25 20 29 8ZM10 53L27 54M10 53C8 50 8 47 10 45M27 54C30 52 31 49 30 46M16 55L14 74H20L22 55', design: yaodao },
};
