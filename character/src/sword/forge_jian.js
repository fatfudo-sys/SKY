// 劍（增補）：木劍（道家桃木劍）、古劍（春秋青銅劍）。
import { GX, kit, blade, start, join, sym, mir, torus, tube, cone, ball, box, both, spike, lathe, grip, collar, IRON, pal, at } from './forge.js';
const { lerp, clamp, smooth } = kit, PI = Math.PI, X = kit.xf;

/* ── 小工具 ── */
/** 頂點上色：只對 'dark'／'metal' 有效。本檔的 'dark' 配色為中性白，顏色全由這裡決定 */
function tint(g, hex) { g = g.clone(); const c = new GX.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new GX.BufferAttribute(a, 3)); return g; }
const ints = (hex, gs) => join(gs.map((g) => tint(g, hex)));
/** 銅綠斑：按位置雜訊把頂點色推向青綠 */
function patina(g, k = 1) { g = g.clone(); const p = g.attributes.position, n = p.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const q = Math.sin(p.getX(i) * 310 + p.getY(i) * 97) + Math.sin(p.getY(i) * 233 - p.getZ(i) * 410) + Math.sin(p.getX(i) * 127 - p.getY(i) * 61 + 2), m = k * smooth(.1, 1.4, q); a.set([lerp(1, .42, m), lerp(1, 1.12, m), lerp(1, 1.20, m)], i * 3); } g.setAttribute('color', new GX.BufferAttribute(a, 3)); return g; }
/** 平面筆畫：沿 pts[[x,y,z]] 的扁帶（朝 ±Z），w 為寬度或 w(t) */
function ink(pts, w) {
  const n = pts.length, pos = [], nor = [], uv = [], idx = [], W = typeof w === 'function' ? w : () => w;
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = W(i / (n - 1)) / 2, [x, y, z] = pts[i]; for (const s of [-1, 1]) { pos.push(x - dy / l * h * s, y + dx / l * h * s, z); nor.push(0, 0, z < 0 ? -1 : 1); uv.push(s, y); } if (i < n - 1) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const g = new GX.BufferGeometry(); g.setAttribute('position', new GX.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new GX.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new GX.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
/** 劍面貼皮（兩面）：覆住劍身中央 |u|<um，兩側刃帶仍顯五行紋；col(x,y)→GX.Color */
function skin(y0, y1, w, um, zf, col, ny = 64, nu = 11, c = () => 0) {
  const pos = [], nor = [], uv = [], cl = [], idx = [];
  for (const s of [1, -1]) { const o = pos.length / 3; for (let j = 0; j < ny; j++) { const y = lerp(y0, y1, j / (ny - 1)), hw = w(y) * um * Math.pow(clamp((y1 - y) / .09), .7); for (let i = 0; i < nu; i++) { const u = i / (nu - 1) * 2 - 1, x = c(y) + u * hw, k = col(x, y); pos.push(x, y, s * zf(x - c(y), y)); nor.push(0, 0, s); uv.push(u, y); cl.push(k.r, k.g, k.b); } }
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nu - 1; i++) { const k = o + j * nu + i; s > 0 ? idx.push(k, k + 1, k + nu, k + 1, k + nu + 1, k + nu) : idx.push(k, k + nu, k + 1, k + 1, k + nu, k + nu + 1); } }
  const g = new GX.BufferGeometry(), A = (n, a, k) => g.setAttribute(n, new GX.Float32BufferAttribute(a, k)); A('position', pos, 3); A('normal', nor, 3); A('uv', uv, 2); A('color', cl, 3); g.setIndex(idx); return g;
}
const mixC = (a, b) => { const A = new GX.Color(a), B = new GX.Color(b), o = new GX.Color(); return (k) => o.copy(A).lerp(B, clamp(k)); };
const smoothPts = (p, n = 14) => new GX.CatmullRomCurve3(p.map(([x, y]) => new GX.Vector3(x, y, 0)), false, 'centripetal').getPoints(n).map((v) => [v.x, v.y]);
/** 環片（璧、銅錢）：外徑 r、孔徑 h（square 為方孔）、厚 d */
function annulus(r, h, d, square = false, seg = 48) { const s = new GX.Shape(); s.absarc(0, 0, r, 0, PI * 2, false); const o = new GX.Path(); if (square) { o.moveTo(-h, -h); o.lineTo(-h, h); o.lineTo(h, h); o.lineTo(h, -h); o.closePath(); } else o.absarc(0, 0, h, 0, PI * 2, true); s.holes.push(o); return kit.plate(s, d, Math.min(d * .3, .0016), { curveSegments: seg / 2, bevelSegments: 1 }); }
const low = (p, r, s = [1, 1, 1]) => { const g = new GX.SphereGeometry(r, 6, 4); g.scale(...s); g.translate(...p); return g; };

/* ══ 一、木劍：桃木法劍，逐階返生 ══ */
const WOOD = ['#ffffff', '#8f8a94'];
const P_MU = [
  pal(['#c69a66', '#62421f'], ['#a87a4c', '#4c321d'], WOOD, ['#8a7558', '#41332a']),
  pal(['#cf8656', '#602a1a'], ['#d9a05c', '#6e3f22'], WOOD, ['#b8352c', '#4e1214']),
  pal(['#e0946a', '#6c2a22'], ['#e8b864', '#7a4a22'], WOOD, ['#c4302c', '#4e1016']),
  pal(['#eeac7c', '#7c3226'], ['#f6cb72', '#8c5826'], WOOD, ['#cc3430', '#52101a']),
  pal(['#ffd6a2', '#a44c34'], ['#ffe196', '#a8702e'], WOOD, ['#de3c34', '#ffd884']),
];
const BARK = '#6e3e28', BARK2 = '#8c5432', LEAF = '#58b45a', LEAF2 = '#9ad468', PINK = '#ff8fac', PINK2 = '#ffc4d4', PAPER = '#ffd860', CINNABAR = '#c4161c';
/** 桃花：五瓣＋花蕊，面朝 ±Z */
function blossom(s, p, r, spin = 0, anim, col = PINK) {
  const petals = []; for (let i = 0; i < 5; i++) { const a = spin + i / 5 * PI * 2, g = kit.plate(smoothPts([[0, 0], [r * .52, r * .40], [r * .44, r * .94], [r * .10, r * 1.02], [0, r * .86], [-r * .10, r * 1.02], [-r * .44, r * .94], [-r * .52, r * .40], [0, 0]], 11).slice(0, -1), r * .16, r * .04, { bevelSegments: 1, curveSegments: 4 }); petals.push(X(g, { r: [0, 0, a], p: [p[0], p[1], p[2] + (i % 2) * r * .06] })); }
  s.add('dark', ints(col, petals), anim); s.add('dark', ints('#ffe27a', [low([p[0], p[1], p[2]], r * .24, [1, 1, 1.1]), ...[0, 1, 2, 3, 4].flatMap((i) => { const a = spin + (i + .5) / 5 * PI * 2; return [1, -1].map((z) => low([p[0] + Math.sin(a) * r * .42, p[1] + Math.cos(a) * r * .42, p[2] + z * r * .14], r * .075)); })]), anim);
}
const leaf = (p, a, L, k = .006, z = 0, col = LEAF) => { const g = blade({ y0: 0, y1: L, n: 9, th: .0018, sec: 'feather', w: (y) => L * .24 * Math.pow(Math.sin(PI * lerp(.08, 1, clamp(y / L))), .8) + 1e-5, c: (y) => k * (y / L) * (y / L) }); return tint(X(g, { r: [0, 0, -a], p: [p[0], p[1], z], order: 'ZYX' }), col); };
const branch = (pts, r0, col = BARK, segs = 20) => tint(tube(pts, (t) => r0 * (1 - .72 * t) * (1 + .10 * Math.sin(t * 23)), { segs: Math.round(segs * .8), radial: 6 }), col);
/** 黃符：紙面＋朱砂符文（兩面），中心在原點 */
function talisman(k = 1) {
  const w = .019, h = .060, paper = tint(kit.plate([[-w, -h + .006], [-w * .5, -h], [0, -h + .006], [w * .5, -h], [w, -h + .006], [w, h], [-w, h]], .0016, .0004, { bevelSegments: 1 }), PAPER), red = [];
  for (const z of [.0014, -.0014]) {
    const L = (pts, wd = .0024) => red.push(ink(pts.map(([x, y]) => [x, y, z]), wd));
    for (const x of [-.008, 0, .008]) L([[x - .002, .052], [x, .047], [x + .003, .050]], .0026);
    L([[-.012, .041], [0, .043], [.012, .040]], .003); L(smoothPts([[0, .043], [-.006, .028], [.007, .018], [-.007, .006], [.006, -.006], [0, -.016]], 22), .0026);
    L([[-.011, .024], [.011, .027]]); L([[-.012, .001], [.012, .004]]); L(smoothPts([[0, -.016], [.010, -.024], [.002, -.036], [-.010, -.028], [-.002, -.022], [.003, -.028]], 20), .0024);
    L([[-.011, -.040], [-.004, -.048]]); L([[.011, -.040], [.004, -.048]]);
    for (const [x, y] of [[-.015, .056], [.015, .056]]) L([[x, y], [x, -.046]], .0012);
  }
  const g = join([paper, ints(CINNABAR, red)]); return k === 1 ? g : X(g, { s: k });
}
function coin(r, p, rz = 0) { return X(annulus(r, r * .28, r * .22, true, 28), { p, r: [0, 0, rz] }); }

function mujian(T) {
  const s = start(P_MU, T), L = at(T, .82, .88, .95, 1.02, 1.11), W = at(T, .0230, .0245, .0265, .0285, .0310), tl = at(T, .075, .10, .12, .13, .15), th = at(T, .0075, .0078, .0082, .0086, .0092);
  const w = (y) => W * (1.04 - .14 * smooth(0, L * .6, y) + .07 * smooth(L * .55, L - tl, y) * (T > 1)) * (y > L - tl ? Math.pow(clamp((L - y) / tl), T ? .66 : .48) : 1); s.len = L; s.half = (y) => [-w(y), w(y)];
  s.add('blade', blade({ y0: 0, y1: L, w, th, sec: T ? 'diamond' : 'flat', n: T ? 60 : 36, taper: .35 }));
  const zAt = (u) => th * (T ? (Math.abs(u) < .7 ? 1 - .48 * Math.abs(u) / .7 : .52 * (1 - Math.abs(u)) / .3) : (Math.abs(u) < .66 ? .9 : .9 * (1 - Math.abs(u)) / .34)) * .97 + .0007;
  const gl = .19 + T * .010; s.add('grip', grip(-gl, -.014, .0132, .80, .05));
  if (T === 0) { // 素木練功劍：一條橫木護手、麻繩、圓柄頭、幾道刻痕
    s.add('metal', sym([[[0, .012], [.040, .012]], [[.040, .012], [.056, .006], [.056, -.008], [.040, -.014]], [[.040, -.014], [0, -.014]]], .026, .004));
    s.add('metal', [collar(-.032, .0138, .016), lathe([[.0001, -.030], [.0130, -.027], [.0175, -.014], [.013, -.002], [.012, 0]], -gl, .8)]);
    s.add('dark', ints('#6a4426', [...[1, -1].flatMap((z) => [ink([[0, .030, z * (th + .0006)], [0, L - tl - .02, z * (th + .0006)]], .0026), ink([[-w(.30), .305, z * zAt(-1)], [-w(.30) * .62, .296, z * zAt(.62)]], .003)])]));
    s.add('dark', ints('#b09870', [-.036, -.046].map((y) => X(torus(.0140, .0022, 20), { r: [PI / 2, 0, 0], s: [1, .8, 1], p: [0, y, 0] })))); return s;
  }
  // 桃木心：暖色木紋貼皮，元素紋只走兩側刃帶
  const wc = mixC(at(T, '#000', '#c67c46', '#d08450', '#dc9058', '#f0b070'), at(T, '#000', '#7c3c22', '#823a22', '#8a3c24', '#a8502c'));
  s.add('dark', skin(.004, L - tl * .7, w, .62, (x, y) => zAt(x / w(y)) - .0003, (x, y) => wc(smooth(.35, 1, Math.sin(x * 620 + 2.4 * Math.sin(y * 17) + 1.3 * Math.sin(y * 47 + x * 210))) * .85 + .15 * Math.sin(y * 9 + x * 90))));
  // 朱砂敕令（劍身根部）
  const red = [], H = at(T, 0, .22, .28, .30, .34); for (const z of [1, -1]) {
    const L2 = (pts, wd = .0030) => { const q = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < 4; j++) { const x = lerp(pts[i][0], pts[i + 1][0], j / 4), y = lerp(pts[i][1], pts[i + 1][1], j / 4); q.push([x, y, z * zAt(x / w(y))]); } const [x, y] = pts.at(-1); q.push([x, y, z * zAt(x / w(y))]); red.push(ink(q, wd * 1.3)); };
    const k = W * .62, y0 = .060; L2(smoothPts([[0, y0 + H], [-k * .7, y0 + H * .84], [k * .7, y0 + H * .68], [-k * .7, y0 + H * .52], [k * .6, y0 + H * .38], [0, y0 + H * .27], [0, y0]], 36), .0032);
    for (const [f, q] of [[.90, .9], [.60, .75], [.20, 1]]) L2([[-k * q, y0 + H * f], [0, y0 + H * f + .006], [k * q, y0 + H * f]]);
    L2(smoothPts([[0, y0], [k * .8, y0 + .012], [k * .2, y0 + .030], [-k * .5, y0 + .018], [0, y0 + .012]], 16), .0026);
  }
  s.add('dark', ints(T >= 3 ? '#e8261c' : CINNABAR, red));
  // 七星
  if (T >= 2) { const star = [[-.30, .0], [.22, .07], [-.14, .14], [.10, .22], [.34, .31], [-.26, .38], [-.02, .47]], y0 = .060 + H + .045, hh = Math.min(L - tl - y0, .40), pts = star.map(([u, f]) => [u * W * 1.1, y0 + f / .47 * hh]);
    for (const [x, y] of pts) s.add('gem', ball([x, y, 0], .0058 + T * .0003, [1, 1, th / .0058 * 1.12]));
    s.add('metal', [1, -1].map((z) => ink(pts.map(([x, y]) => [x, y, z * zAt(x / w(y))]), .0018))); }
  // 如意雲頭護手：紅木身、銅包邊
  const k = at(T, 0, 1, 1.08, 1.18, 1.28), shape = [[[0, .040], [.012, .030], [.030, .022]], [[.030, .022], [.048, .034], [.070, .032], [.080, .014], [.070, -.002], [.056, .006]], [[.056, .006], [.050, -.014], [.028, -.018], [0, -.030]]].map((q) => q.map(([x, y]) => [x * k, y * k]));
  s.add('dark', ints('#8e3f26', [sym(shape, .024, .004)]));
  s.add('metal', mir(tube([...shape[0], ...shape[1], ...shape[2]].map(([x, y]) => [x, y, 0]), () => .0036, { segs: 56, radial: 6 })));
  s.add('metal', [collar(-.042 * k, .0150, .018), collar(-gl - .004, .0142, .016), collar(-gl * .55, .0140, .010)]);
  // 劍首與銅錢
  const py = -gl - .022;
  if (T < 3) { s.add('metal', lathe([[.0001, -.028], [.014, -.025], [.019, -.014], [.014, -.003], [.012, 0]], -gl, .8)); s.add('metal', coin(.020 + .002 * T, [0, -gl - .048, 0])); s.tassel = [0, -gl - .068, 0]; }
  else { // 仙桃劍首
    const peach = lathe([[.0001, -.052], [.010, -.044], [.022, -.030], [.025, -.018], [.018, -.006], [.006, -.001], [.0001, -.008]], -gl, .82); s.add('dark', ints('#ff8a7a', [peach])); s.add('dark', [leaf([.004, -gl - .006], 1.9, .044, .006, .016), leaf([-.004, -gl - .006], -1.9, .044, -.006, .016, LEAF2), leaf([.004, -gl - .006], 1.9, .044, .006, -.016), leaf([-.004, -gl - .006], -1.9, .044, -.006, -.016, LEAF2)]);
    s.add('metal', [coin(.019, [0, -gl - .074, 0]), coin(.015, [0, -gl - .100, 0])]); s.tassel = [0, -gl - .116, 0];
  }
  if (T === 1) { s.add('gem', both(X(ball([0, 0, 0], .010, [1, 1, .6]), { p: [0, .004, .013] }))); return s; }
  // 八卦鏡
  const R = .024 + .002 * T, oct = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * PI * 2 + PI / 8; return [Math.cos(a) * R, Math.sin(a) * R]; }), bars = [];
  s.add('metal', X(kit.plate(oct, .036, .003), { p: [0, -.002, 0] })); s.add('dark', ints('#2c6a58', [X(kit.plate(oct.map(([x, y]) => [x * .82, y * .82]), .040, .002), { p: [0, -.002, 0] })]));
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; for (let j = 0; j < 2; j++) { const r = R * (.50 + .17 * j), h = r * .30, split = (i >> j) & 1; for (const z of [.0212, -.0212]) for (const [p, q] of split ? [[-1, -.25], [.25, 1]] : [[-1, 1]]) bars.push(ink([p, q].map((v) => [Math.sin(a) * r + Math.cos(a) * h * v, -.002 + Math.cos(a) * r - Math.sin(a) * h * v, z]), R * .09)); } }
  s.add('metal', bars); s.add('gem', both(X(ball([0, 0, 0], R * .34, [1, 1, .55]), { p: [0, -.002, .020] })));
  // 護手抽枝
  for (const m of [1, -1]) {
    const x = (v) => m * v * k;
    s.add('dark', [branch([[x(.060), -.004, 0], [x(.092), -.008, 0], [x(.112), .014, 0], [x(.108), .044, 0], [x(.122), .066, 0]], .0078), branch([[x(.100), .000, 0], [x(.128), -.010, .004], [x(.142), -.030, .004]], .0045, BARK2, 10), leaf([x(.108), .044], m * -.5, .040, m * .008, 0, LEAF2), leaf([x(.118), .060], m * .75, .034), leaf([x(.138), -.026], m * 2.3, .034, m * -.006)]);
  }
  if (T === 2) { for (const m of [1, -1]) { blossom(s, [m * .122 * k, .068 * k, .002], .016, m); const an = { p: [m * .064 * k, -.022, .016], rock: m * .10 }; s.add('dark', talisman(.95).translate(0, -.072, 0), an); s.add('metal', tube([[0, .002, -.002], [m * .002, -.016, 0]], () => .0012, { segs: 2, radial: 4 }), an); } return s; }
  // 地：靈枝沿劍身向上、桃花盛放
  const rise = at(T, 0, 0, 0, .40, .52);
  for (const m of [1, -1]) {
    const hi = rise * (m > 0 ? 1 : .74), p = [[m * .030, .020, -.008], [m * .075, .085, -.010], [m * .058, hi * .42, -.006], [m * .086, hi * .68, -.004], [m * .062, hi * .88, 0], [m * .080, hi + .03, 0]];
    s.add('dark', [branch(p, .0105, BARK, 36), branch([p[1], [m * .118, .112, 0], [m * .126, .160, .004], [m * .148, .186, .004]], .0062), branch([p[2], [m * .100, hi * .47, .004], [m * .114, hi * .60, .006]], .0050, BARK2, 12), branch([p[3], [m * .055, hi * .74, .010], [m * .040, hi * .82, .012]], .0040, BARK2, 10),
      leaf([m * .075, .086], m * 1.5, .046, m * .008), leaf([m * .126, .160], m * .1, .040, m * .008, .004, LEAF2), leaf([m * .058, hi * .42], m * -.6, .040, m * -.006), leaf([m * .100, hi * .47], m * 1.7, .036, m * .006, .004, LEAF2), leaf([m * .086, hi * .68], m * 1.1, .040, m * .006), leaf([m * .080, hi + .03], m * -.15, .042, m * -.008, 0, LEAF2), leaf([m * .080, hi + .025], m * .95, .032, m * .006)]);
    blossom(s, [m * .150, .190, .008], .024, m * .3); blossom(s, [m * .116, hi * .61, .010], .020, m * 1.4, undefined, PINK2); blossom(s, [m * .064, hi * .885, .008], .018, m * 2.2); blossom(s, [m * .072, .088, .004], .015, m, undefined, PINK2);
  }
  // 浮空黃符
  const talArray = (spots, k2, bob) => { let i = 0; for (const [x, y, tz] of spots) for (const m of [1, -1]) s.add('dark', talisman(k2), { p: [m * x, y, .004], rock: m * tz, bob, ph: i++ * 1.7 }); }; // 浮空符陣：左右成對、外傾
  if (T === 3) { talArray([[.180, .44, .10], [.125, .68, .06]], 1.05, .012); return s; }
  // 天：神木成翼、藤環、符陣、落英
  for (const m of [1, -1]) {
    const an = { p: [m * .045, .000, -.028], rock: 0, bob: .006, ph: m > 0 ? 0 : 1.2 }, main = [[0, 0, 0], [m * .085, .030, 0], [m * .165, .110, 0], [m * .185, .225, 0], [m * .245, .320, 0], [m * .250, .420, 0]];
    s.add('dark', [branch(main, .0170, BARK, 40), branch([main[1], [m * .170, .022, 0], [m * .235, .050, 0], [m * .285, .028, 0], [m * .310, .052, 0]], .0100, BARK, 26), branch([main[2], [m * .240, .128, .004], [m * .262, .185, .004], [m * .320, .210, .004]], .0080), branch([main[3], [m * .140, .280, .004], [m * .150, .345, .006]], .0060, BARK2, 14), branch([main[4], [m * .305, .345, .004], [m * .330, .400, .004]], .0050, BARK2, 12), branch([main[2], [m * .132, .165, .006], [m * .100, .200, .008]], .0050, BARK2, 12), branch([[m * .050, .012, 0], [m * .095, -.046, 0], [m * .165, -.062, 0], [m * .200, -.108, 0]], .0085, BARK2, 18),
      ...[[.165, .110, .7, .055], [.185, .225, -.55, .052], [.240, .128, 1.9, .046], [.245, .320, -.75, .050], [.250, .420, -.25, .062], [.248, .415, .65, .048], [.285, .028, 2.5, .048], [.310, .052, .9, .052], [.320, .210, .55, .050], [.320, .210, 1.8, .040], [.150, .345, .25, .046], [.330, .400, .2, .048], [.100, .200, -.5, .038], [.200, -.108, 2.5, .052], [.165, -.062, 1.5, .040]].map(([x, y, a, l], i) => leaf([m * x, y], m * a, l, m * (i % 2 ? .008 : -.008), 0, i % 2 ? LEAF2 : LEAF))], an);
    for (const [x, y, r, c] of [[.188, .232, .030, PINK], [.318, .058, .024, PINK2], [.326, .214, .023, PINK], [.252, .424, .026, PINK2], [.150, .350, .020, PINK], [.335, .404, .017, PINK], [.102, .203, .017, PINK2], [.204, -.110, .022, PINK], [.238, .132, .016, PINK2]]) blossom(s, [m * x, y, .012], r, x * 9, an, c);
  }
  // 藤環（背後光輪）
  const cy = L * .645, halo = { p: [0, cy, -.046], rock: .09, bob: .006 }, Rh = .265, vine = (ph, r, col) => tint(kit.tube(Array.from({ length: 73 }, (_, i) => { const a = i / 72 * PI * 2, q = Rh + .0085 * Math.cos(a * 11 + ph); return [Math.cos(a) * q, Math.sin(a) * q, .0085 * Math.sin(a * 11 + ph)]; }), () => r, { segs: 96, radial: 5, closed: true, cap: false }), col);
  s.add('dark', [vine(0, .0080, BARK), vine(PI, .0062, BARK2)], halo); s.add('metal', new GX.TorusGeometry(Rh + .022, .0024, 6, 72), halo); s.add('metal', Array.from({ length: 8 }, (_, i) => { const a = i / 8 * PI * 2 + PI / 8; return coin(.019, [Math.cos(a) * (Rh + .024), Math.sin(a) * (Rh + .024), 0], a - PI / 2); }), halo);
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; blossom(s, [Math.cos(a) * Rh, Math.sin(a) * Rh, .014], i % 2 ? .020 : .030, a, halo, i % 2 ? PINK2 : PINK); s.add('dark', [leaf([Math.cos(a + .20) * Rh, Math.sin(a + .20) * Rh], -(a + .20) - .5, .036, .005), leaf([Math.cos(a - .20) * Rh, Math.sin(a - .20) * Rh], -(a - .20) + PI + .5, .032, -.005, 0, LEAF2)], halo); }
  talArray([[.435, .260, .30], [.425, .540, .14], [.340, .830, -.06]], 1.18, .014);
  for (const m of [1, -1]) for (let i = 0; i < 2; i++) s.add('crystal', spike([0, 0], m * (.10 + .16 * i), L * (.34 - .08 * i), .012, m * -.016, { th: .003, sec: 'diamond', base: .2 }), { p: [m * (.082 + .036 * i), L * (.60 - .10 * i), 0], bob: .010, ph: i * 2 + m, sway: m * .006 });
  const r = kit.rng(7); for (let k = 0; k < 2; k++) s.add('dark', Array.from({ length: 8 }, (_, i) => { const a = i / 8 * PI * 2 + r(), R3 = .12 + r() * .22; return X(leaf([0, -.012], 0, .026, .004, 0, i % 2 ? PINK : PINK2), { p: [Math.cos(a) * R3, .05 + r() * L, Math.sin(a) * R3], r: [r() * 2, r() * 3, r() * 6] }); }), { p: [0, 0, 0], spin: k ? -.22 : .30, bob: .02, ph: k * 3 }); // 落英
  return s;
}

/* ══ 二、古劍：春秋青銅劍。寬葉刃、中脊、箍柄、圓首；逐階甦醒為宗廟重器 ══ */
const P_GU = [
  pal(['#8c7c50', '#35301e'], ['#77744e', '#2e3022'], WOOD, ['#5a543c', '#26241a']),
  pal(['#d2a862', '#5e4020'], ['#c99b54', '#5a3c1e'], WOOD, ['#3e6a5c', '#18302c']),
  pal(['#dcb46c', '#62401e'], ['#f0c864', '#7e5420'], WOOD, ['#2f7264', '#103430']),
  pal(['#e6c078', '#6a4520'], ['#ffd870', '#8e5e22'], WOOD, ['#8c2a24', '#351010']),
  pal(['#fbe0a0', '#906430'], ['#ffe488', '#aa742a'], WOOD, ['#a8302a', '#ffd878']),
];
const JADE = '#62b492', JADE2 = '#b4e2c8', TURQ = '#2fb6a4', BRONZE_D = '#4a3a24';
/** 玉璧：谷紋乳丁＋金緣 */
function bidisc(s, r, anim, n = 2, jade = JADE) {
  s.add('dark', tint(annulus(r, r * .40, .010, false, r > .1 ? 72 : 44), jade), anim);
  s.add('dark', ints('#2f7a5e', [annulus(r * .985, r * .905, .0125, false, r > .1 ? 72 : 44), annulus(r * .52, r * .41, .0125, false, 32)]), anim);
  s.add('metal', [torus(r, .0032, r > .1 ? 96 : 56), torus(r * .40, .0028, 40)], anim);
  s.add('dark', tint(torus(r * .49, .0030, 40), '#3f8a6c'), anim); s.add('dark', tint(torus(r * .93, .0026, r > .1 ? 72 : 48), '#3f8a6c'), anim);
  const dots = []; for (let k = 0; k < n; k++) { const q = r * lerp(.56, .86, n > 1 ? k / (n - 1) : .5), m = Math.round(q * 2 * PI / (r > .1 ? .030 : .017)); for (let i = 0; i < m; i++) { const a = (i + k * .5) / m * PI * 2; for (const z of [.0052, -.0052]) dots.push(low([Math.cos(a) * q, Math.sin(a) * q, z], r > .1 ? .0062 : .0040, [1, 1, .6])); } }
  s.add('dark', ints(JADE2, dots), anim);
}
/** 合瓦形編鐘：頂點（鈕）在 [x,y,z]，高 h */
function bell(x, y, z, h) {
  const hw = (t) => h * lerp(.28, .43, t), top = y - h * .22, body = blade({ y0: top - h, y1: top, w: (v) => hw((top - v) / h), th: h * .19, sec: 'diamond', n: 4, taper: 0, cut0: (u) => h * .15 * (1 - u * u) }), trim = [X(torus(h * .13, h * .042, 14), { p: [x, y - h * .11, z] })];
  for (const v of [.03, .60]) trim.push(box(hw(v) * 2 + h * .03, h * .060, h * .40, [x, top - h * v, z]));
  trim.push(box(h * .08, h * .54, h * .41, [x, top - h * .32, z]));
  for (const i of [-1, 1]) for (const j of [.18, .32, .46]) for (const q of [1, -1]) trim.push(cone([x + i * hw(j) * .55, top - h * j, z + q * h * .12], [0, 0, q], h * .15, h * .045));
  return { body: tint(X(body, { p: [x, 0, z] }), '#a8742c'), trim };
}
/** 編磬：倨句折角石磬，頂點懸孔在 [x,y]，長鼓朝 m 方向 */
function chime(x, y, h, m) {
  const P = [[0, .06], [-.44, -.18], [-.32, -.52], [0, -.34], [.52, -.70], [.70, -.44]].map(([a, b]) => [m * a * h, b * h]); if (m < 0) P.reverse();
  const body = X(kit.plate(P, h * .15, h * .03, { bevelSegments: 1 }), { p: [x, y, 0] }), rim = tube([...P, P[0]].map(([a, b]) => [x + a, y + b, 0]), () => h * .030, { segs: 48, radial: 5 });
  return { body: tint(body, '#6fc09c'), trim: [rim, X(torus(h * .09, h * .030, 14), { p: [x, y - h * .09, h * .09] }), X(torus(h * .09, h * .030, 14), { p: [x, y - h * .09, -h * .09] })] };
}
/** 鳥蟲篆：在 (cx,cy) 寫一個字（兩面），zf(x,y) 為劍面高度 */
function glyph(out, cx, cy, w, h, seed, zf, wd) {
  const r = kit.rng(seed), S = [];
  S.push(smoothPts([[cx - w * .1, cy + h * .5], [cx + w * (.3 * r() - .1), cy + h * .22], [cx - w * (.3 * r()), cy - h * .10], [cx + w * .15, cy - h * .38], [cx - w * .25, cy - h * .5]], 12));
  for (let i = 0; i < 3; i++) { const y = cy + h * (.30 - .28 * i) + h * .06 * (r() - .5), m = r() > .5 ? 1 : -1; S.push(smoothPts([[cx - m * w * .48, y - h * .07 * r()], [cx - m * w * .15, y + h * .08], [cx + m * w * .22, y - h * .02], [cx + m * w * .48, y + h * (.04 + .10 * r())], [cx + m * w * .30, y + h * .13]], 10)); }
  for (const z of [1, -1]) for (const p of S) out.push(ink(p.map(([x, y]) => [x, y, z * zf(x, y)]), (t) => wd * (1 - .55 * t)));
}
function gujian(T) {
  const s = start(P_GU, T), L = at(T, .85, .86, .93, 1.01, 1.12), W = at(T, .0285, .0305, .0330, .0360, .0400), tl = at(T, .15, .17, .19, .21, .24), th = at(T, .0058, .0062, .0066, .0070, .0076), R2 = kit.rng(23), CH = Array.from({ length: 48 }, () => R2());
  const chips = T ? [] : [[.15, -1, .012, .020], [.31, 1, .008, .012], [.36, 1, .005, .010], [.47, -1, .007, .009], [.56, 1, .016, .028]], bite = (y, m) => chips.reduce((a, [yc, side, d, hl]) => side === m ? Math.max(a, d * clamp((1 - Math.abs(y - yc) / hl) * 1.25)) : a, 0), c = (y) => (bite(y, -1) - bite(y, 1)) / 2;
  const prof = (y) => 1 - .22 * smooth(L * .05, L * .42, y) + .28 * smooth(L * .44, L * .72, y), w = (y) => W * prof(y) * (y > L - tl ? Math.pow(clamp((L - y) / tl), .74) : 1) - (bite(y, -1) + bite(y, 1)) / 2, end = T ? L : L - .085; s.len = end; s.half = (y) => [c(y) - w(y), c(y) + w(y)];
  s.add('blade', blade({ y0: 0, y1: end, w, c, th, sec: 'diamond', n: T ? 72 : 110, cut1: T ? null : (u) => .026 * u - .022 * Math.abs(Math.sin(u * 5.3 + .6)) })); // 凡階：折尖、崩口
  const uz = (u) => th * (Math.abs(u) < .7 ? 1 - .48 * Math.abs(u) / .7 : .52 * Math.max(0, 1 - Math.abs(u)) / .3), zf = (x, y) => uz(x / Math.max(.004, w(y))) + .0008;
  // 中脊
  const ribW = (y) => .0046 * (y > L - .16 ? clamp((L - .05 - y) / .11) * .7 + .3 : 1) * (1 + T * .08);
  s.add(T >= 3 ? 'glow' : T ? 'metal' : 'blade', blade({ y0: .004, y1: T ? L - .05 : end - .04, w: ribW, th: th + (T >= 3 ? .0010 : .0017), sec: 'diamond', n: 24 }));
  if (T) { // 青銅劍脊兩從：保住銅色，元素紋走兩刃
    const bc = mixC(at(T, '#000', '#b4884a', '#bc8c48', '#c4944a', '#d8aa58'), at(T, '#000', '#4e7a58', '#86602e', '#946a30', '#ac7e38'));
    s.add('dark', skin(.004, L - tl * .75, w, .66, (x, y) => uz(x / w(y)) + .0003, (x, y) => bc(smooth(at(T, 0, .5, .2, .2, .2), 1.5, Math.sin(x * 340 + y * 47) + Math.sin(y * 113 - x * 190))), 56, 9));
  }
  // 菱形暗格紋
  const lines = [], y0 = T >= 2 ? .262 : .045, y1 = at(T, L * .46, L * .56, L * .62, L * .68, L * .70), step = .052;
  for (let y = y0; y < y1; y += step) for (const m of [1, -1]) for (const z of [1, -1]) for (const d of [1, -1]) { const p = [.12, .28, .44, .58, .70].map((u) => { const yy = y + d * ((u - .12) / .58 - .5) * step * .92 + step * .5, x = m * u * w(yy); return [c(yy) + x, yy, z * zf(x, yy)]; }); lines.push(ink(p, .0028)); }
  s.add('dark', ints(T ? '#3c240e' : '#3e4a34', T ? lines : lines.filter((_, i) => CH[i % 48] > .42)));
  if (T >= 2) { // 鳥篆銘文：兩行四字，金框分欄
    const txt = [], wd = .0024; for (const m of [1, -1]) for (let i = 0; i < 4; i++) glyph(txt, m * W * .46, .055 + i * .054, W * .60, .042, 31 + i * 7 + (m > 0 ? 0 : 3), zf, wd);
    for (const m of [1, -1]) for (const z of [1, -1]) txt.push(ink(Array.from({ length: 9 }, (_, i) => { const y = .025 + i / 8 * .225, x = m * w(y) * .84; return [x, y, z * zf(x, y)]; }), .0022));
    s.add(T >= 4 ? 'glow' : 'metal', txt);
  }
  const gl = .200 + T * .008;
  if (T === 0) {
    s.add('metal', patina(sym([[[0, .024], [.012, .012], [W + .012, .019]], [[W + .012, .019], [W + .009, -.008]], [[W + .009, -.008], [.018, -.015], [0, -.016]]], .026, .003)));
    s.add('metal', patina(lathe(Array.from({ length: 30 }, (_, i) => { const v = i / 29; return [.0112 + .0008 * Math.sin(v * 9), lerp(-gl, -.012, v)]; }), 0, .85)));
    s.add('metal', [-gl * .36, -gl * .66].map((y) => patina(lathe([[.011, y - .007], [.019, y - .004], [.019, y + .004], [.011, y + .007]], 0, .85))));
    s.add('metal', patina(lathe([[.0001, -.022], [.014, -.020], [.031, -.022], [.033, -.017], [.016, -.009], [.0118, .002]], -gl, .62)));
    s.add('grip', [-.040, -.052].map((y) => lathe([[.011, y - .005], [.0132, y], [.011, y + .005]], 0, .85))); return s;
  }
  // 箍柄與圓首
  s.add('grip', grip(-gl, -.012, .0122, .85, .03));
  s.add('metal', [collar(-.030, .0142, .018, .85), ...[-gl * .36, -gl * .66].map((y) => lathe([[.011, y - .009], [.018, y - .007], [.0205, y - .003], [.0168, y], [.0205, y + .003], [.018, y + .007], [.011, y + .009]], 0, .85))]);
  for (const y of [-gl * .36, -gl * .66]) s.add('gem', [1, -1].map((z) => ball([0, y, z * .0165], .0045, [1.3, 1, .6])));
  s.add('metal', lathe([[.0001, -.026], [.016, -.023], [.033, -.027], [.037, -.022], [.030, -.017], [.017, -.010], [.0125, .003]], -gl, .62));
  s.add('gem', ball([0, -gl - .024, 0], .0095, [1.4, .9, 1.1]));
  // 劍格：獸面
  const g = W + at(T, 0, .016, .020, .028, .034), h = at(T, 0, 1, 1.12, 1.30, 1.45);
  s.add('metal', sym([[[0, .040], [.010, .022], [.024, .014]], [[.024, .014], [g * .72, .016], [g, .034]], [[g, .034], [g * 1.04, .004], [g * .90, -.014]], [[g * .90, -.014], [g * .50, -.012], [.020, -.026], [0, -.030]]].map((q) => q.map(([x, y]) => [x, y * h])), .028, .004));
  for (const m of [1, -1]) {
    s.add('dark', ints(TURQ, [1, -1].flatMap((z) => [ball([m * g * .50, .000, z * .0142], .0068, [1.4, .9, .55]), ball([m * g * .82, .006 * h, z * .0135], .0036, [1, 1.3, .55])])));
    s.add('dark', ints(BRONZE_D, [1, -1].map((z) => ball([m * g * .50, .000, z * .0180], .0026))));
    s.add('metal', [1, -1].map((z) => tube([[m * .004, .018 * h, z * .015], [m * g * .34, .002, z * .016], [m * g * .48, .016 * h, z * .016], [m * g * .70, .010, z * .0145]], (t) => .0028 * (1 - .5 * t), { segs: 12, radial: 5 })));
  }
  s.add('gem', both(X(new GX.OctahedronGeometry(.0095 + .001 * T, 0), { s: [.9, 1.35, .55], p: [0, .000, .0158] })));
  // 劍首垂璧
  const by = -gl - .060;
  if (T >= 2) { s.add('metal', tube([[0, -gl - .026, 0], [0, -gl - .040, 0]], () => .0028, { segs: 2, radial: 6 })); s.add('dark', tint(annulus(.022, .008, .008, false, 32), JADE), undefined); s.parts.at(-1).geo.translate(0, by, 0); s.add('metal', X(torus(.022, .0024, 32), { p: [0, by, 0] })); s.tassel = [0, by - .026, 0]; }
  else s.tassel = [0, -gl - .032, 0];
  if (T === 1) return s;
  // 玄：背後玉璧
  const cy = at(T, 0, 0, .100, .110, .0);
  if (T === 2) { bidisc(s, .092, { p: [0, cy, -.028], bob: .006, rock: .16 }); return s; }
  // 劍格獸角（雲雷卷）
  for (const m of [1, -1]) {
    s.add('metal', tube([[m * g * .92, .020, 0], [m * (g + .034), .040, 0], [m * (g + .048), .082, 0], [m * (g + .030), .108, 0], [m * (g + .012), .094, 0], [m * (g + .022), .078, 0]], (t) => .0082 * (1 - .74 * t), { segs: 30, radial: 8 }));
    s.add('metal', tube([[m * g * .94, -.008, 0], [m * (g + .030), -.022, 0], [m * (g + .050), -.052, 0], [m * (g + .032), -.070, 0], [m * (g + .020), -.052, 0]], (t) => .0064 * (1 - .72 * t), { segs: 24, radial: 7 }));
    s.add('dark', ints(TURQ, [ball([m * (g + .022), .078, 0], .0062), ball([m * (g + .020), -.052, 0], .0050)]));
  }
  if (T === 3) { // 地：玉璧加大、四鐘懸浮
    bidisc(s, .118, { p: [0, .150, -.030], bob: .006, rock: .14 }, 2);
    for (const m of [1, -1]) { const an = { p: [m * .185, .30, 0], bob: .009, ph: m > 0 ? 0 : 2, sway: m * .006 };
      for (const b of [bell(0, .170, 0, .078), bell(m * .016, .040, 0, .100)]) { s.add('dark', b.body, an); s.add('metal', b.trim, an); }
      s.add('metal', tube([[m * -.030, .190, 0], [0, .207, 0], [m * .040, .196, 0], [m * .055, .216, 0], [m * .044, .232, 0]], (t) => .0060 * (1 - .7 * t), { segs: 24 }), an); s.add('gem', ball([m * -.034, .188, 0], .0085), an); s.add('dark', ints(CINNABAR, [tube([[0, .207, 0], [0, .160, 0]], () => .0022, { segs: 2, radial: 5 }), tube([[0, .090, 0], [m * .016, .032, 0]], () => .0022, { segs: 2, radial: 5 })]), an);
    }
    s.add('metal', [1, -1].flatMap((m) => [spike([m * W * .7, L * .075], m * .62, .085, .0090, m * -.014, { th: .0035, sec: 'diamond' })]));
    return s;
  }
  // 天：覺醒的宗廟重器──大玉璧、雙懸鐘架、玉琮、靈刃
  const hy = L * .56, halo = { p: [0, hy, -.055], bob: .005, rock: .07 };
  bidisc(s, .185, halo, 3, '#55a686');
  const rays = []; for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, long = i % 2 === 0; rays.push(spike([Math.cos(a) * .192, Math.sin(a) * .192], a ? PI / 2 - a : PI / 2, long ? .078 : .040, long ? .0125 : .0090, 0, { th: .004, sec: 'diamond', base: .5 })); } s.add('metal', rays, halo);
  s.add('metal', torus(.212, .0022, 96), halo);
  for (const m of [1, -1]) {
    const an = { p: [m * .10, .175, 0], bob: .008, ph: m > 0 ? 0 : 1.7 }, P = (t) => [m * (.015 + .29 * t), .135 + .135 * Math.sin(t * PI * .62) + .02 * t, 0], pts = Array.from({ length: 12 }, (_, i) => P(i / 11));
    s.add('metal', tube(pts, (t) => .0100 - .0030 * t, { segs: 40, radial: 8 }), an);
    const e = P(1), b = P(0); // 龍首梁端
    s.add('metal', [tube([e, [e[0] + m * .034, e[1] + .006, 0], [e[0] + m * .052, e[1] + .034, 0], [e[0] + m * .036, e[1] + .056, 0], [e[0] + m * .020, e[1] + .044, 0]], (t) => .0085 * (1 - .72 * t), { segs: 24 }), tube([[e[0] + m * .030, e[1] + .004, 0], [e[0] + m * .060, e[1] - .012, 0], [e[0] + m * .078, e[1] + .004, 0]], (t) => .0048 * (1 - .75 * t), { segs: 14 }), cone([e[0] + m * .014, e[1] + .006, 0], [m * -.15, 1, 0], .044, .0080), cone([b[0], b[1], 0], [-m, -.3, 0], .030, .0085)], an);
    s.add('gem', [1, -1].map((z) => ball([e[0] + m * .010, e[1] + .004, z * .0085], .0058)), an);
    for (const [t, h] of [[.26, .060], [.51, .072], [.75, .084], [.98, .098]]) { const p = P(t); const b = bell(p[0], p[1] - .028, 0, h); s.add('dark', b.body, an); s.add('metal', [...b.trim, tube([[p[0], p[1], 0], [p[0], p[1] - .030, 0]], () => .0022, { segs: 2, radial: 5 })], an); s.add('gem', ball([p[0], p[1] - .028 - h * .76, h * .20], h * .062, [1, 1, .5]), an); }
    { const X0 = (x) => m * (x - .10), Y0 = (y) => y - .175, by2 = Y0(.135); // 下層編磬橫樑與立柱（座標相對鐘架樞點）
      s.add('metal', tube([[X0(.150), by2 - .006, 0], [X0(.30), by2 + .006, 0], [X0(.452), by2, 0]], () => .0078, { segs: 20, radial: 8 }), an);
      s.add('metal', [tube([[X0(.452), Y0(.085), 0], [X0(.452), Y0(.458), 0]], () => .0090, { segs: 6, radial: 8 }), tube([[X0(.452), Y0(.458), 0], e], () => .0075, { segs: 4, radial: 8 }), cone([X0(.452), Y0(.090), 0], [0, -1, 0], .034, .017), X(torus(.012, .0045, 18), { r: [PI / 2, 0, 0], p: [X0(.452), by2, 0] }), X(torus(.012, .0045, 18), { r: [PI / 2, 0, 0], p: [X0(.452), Y0(.30), 0] }), cone([X0(.150), by2 - .006, 0], [-m, -.2, 0], .030, .0085)], an);
      for (const [x, h] of [[.172, .052], [.232, .060], [.305, .070], [.388, .080]]) { const b = chime(X0(x), by2 - .024, h, m); s.add('dark', b.body, an); s.add('metal', b.trim, an); s.add('dark', ints(CINNABAR, [tube([[X0(x), by2, 0], [X0(x), by2 - .024, 0]], () => .0024, { segs: 2, radial: 5 })]), an); } }
    for (let i = 0; i < 2; i++) s.add('crystal', spike([0, 0], m * (.12 + .20 * i), L * (.30 - .07 * i), .015, 0, { th: .0036, sec: 'diamond', base: .35 }), { p: [m * (.085 + .075 * i), L * (.66 - .06 * i), .006], bob: .010, ph: i * 2 + m, sway: m * .006 });
  }
  s.add('metal', [1, -1].flatMap((m) => [spike([m * W * .7, L * .075], m * .55, .120, .0105, m * -.020, { th: .0038, sec: 'diamond' }), spike([m * W * .7, L * .050], m * 1.05, .080, .0090, m * -.014, { th: .0035, sec: 'diamond' })]));
  return s;
}

export const WEAPONS = {
  mujian: { cat: 'jian', name: '木劍', kind: '桃木法劍', steps: ['素木練功劍、麻繩', '朱砂敕令、雲頭格', '八卦鏡、七星、垂符', '靈枝桃花、浮空符', '神木雙翼、花環符陣'], pic: 'M20 4C23 6 23 9 23 12L23 52H30Q33 50 33 55L23 57V68C25 70 25 74 20 74C15 74 15 70 17 68V57L7 55Q7 50 10 52H17V12C17 9 17 6 20 4ZM20 16L18 22L22 28L18 34L20 40V48', surf: 1, design: mujian },
  gujian: { cat: 'jian', name: '古劍', kind: '青銅古劍', steps: ['折尖崩口銅劍', '獸面格、菱紋、垂穗', '鳥篆金銘、背懸玉璧', '雲雷獸角、浮空編鐘', '大璧光輪、鐘磬雙架'], pic: 'M20 3C25 10 25 15 25 19C23 28 23 33 25 42V52L30 50L29 56H23V59H25V62H23V65H25V68H23V71L28 74H12L17 71V68H15V65H17V62H15V59H17V56H11L10 50L15 52V42C17 33 17 28 15 19C15 15 15 10 20 3ZM20 8V52', surf: 2, design: gujian },
};
