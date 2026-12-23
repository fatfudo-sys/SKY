// 鑄劍：五把仙劍 × 五階的幾何。劍尖朝 +Y、劍面朝 ±Z、護手在原點，單位公尺。
// 每把劍回傳 { len, half(y)→[左,右], parts:[{ mat, geo, anim? }], pal, ... }；anim 為浮空件的動態（見 index.js）。
import * as GX from '../gl/index.js';
import * as kit from '../core/kit.js';
const { lerp, clamp, smooth } = kit, PI = Math.PI, V3 = GX.Vector3;

/* ── 工具 ── */
const join = (gs) => kit.merge(gs.map((g) => { if (!g.attributes.aB) g.setAttribute('aB', new GX.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }));
const SEC = {
  diamond: [[-1, 0], [-.70, .52], [0, 1], [.70, .52], [1, 0]], flat: [[-1, 0], [-.66, .9], [.66, .9], [1, 0]],
  fuller: [[-1, 0], [-.70, .66], [-.27, 1], [-.17, .55], [.17, .55], [.27, 1], [.70, .66], [1, 0]],
  slab: [[-1, 0], [-.80, .60], [-.58, 1], [-.30, 1], [-.22, .62], [.22, .62], [.30, 1], [.58, 1], [.80, .60], [1, 0]],
  sabre: [[-1, 0], [-.52, .62], [.20, 1], [.34, .62], [.62, .66], [.74, 1], [1, .82]], feather: [[-1, 0], [-.10, .9], [.10, .9], [1, 0]],
};
/** 劍刃類幾何：w(y) 半寬、c(y) 中線偏移、th 半厚、sec 截面、cut0/cut1(u) 兩端切口。面與面之間保持硬稜 */
export function blade({ y0 = 0, y1, w, c = () => 0, th = .004, sec = 'diamond', n = 48, cut0 = null, cut1 = null, taper = 1 }) {
  const S = SEC[sec], open = S.at(-1)[1] > 0, front = S, pos = [], nor = [], uv = [], ab = [], idx = [], wm = Math.max(...Array.from({ length: 20 }, (_, i) => w(lerp(y0, y1, i / 19)))), a = new V3(), b = new V3(), t = new V3();
  const P = (u, h, v, s) => { const y = lerp(y0 + (cut0 ? cut0(u) : 0), y1 + (cut1 ? cut1(u) : 0), v), W = Math.max(1e-5, w(y)); return [c(y) + u * W, y, s * h * th * lerp(1, Math.min(1, W / wm * 1.5 + .05), taper), W]; };
  const strip = (A, B, flip) => { const o = pos.length / 3; for (let j = 0; j <= n; j++) { const v = 1 - Math.pow(1 - j / n, 1.35), p = A(v), q = B(v), e = 1e-3, v2 = Math.min(1, v + e), v0 = Math.max(0, v - e), p2 = A(v2), p0 = A(v0), q2 = B(v2), q0 = B(v0); t.set(p2[0] - p0[0] + q2[0] - q0[0], p2[1] - p0[1] + q2[1] - q0[1], p2[2] - p0[2] + q2[2] - q0[2]); a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (a.lengthSq() < 1e-11) a.set(1, 0, p[2] > 0 ? -.3 : .3); b.crossVectors(a, t).normalize(); if (flip) b.negate(); for (const x of [p, q]) { pos.push(x[0], x[1], x[2]); nor.push(b.x, b.y, b.z); uv.push(x[4], x[1]); ab.push(x[3], 0); } if (j < n) { const k = o + j * 2; flip ? idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) : idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } };
  const at = (u, h, s) => (v) => { const p = P(u, h, v, s); p.push(u); return p; };
  for (const s of [1, -1]) for (let i = 0; i < front.length - 1; i++) strip(at(front[i][0], front[i][1], s), at(front[i + 1][0], front[i + 1][1], s), s < 0);
  if (open) { const [u, h] = S.at(-1); strip(at(u, h, 1), at(u, h, -1), false); }
  for (const [v, on] of [[0, cut0 || w(y0) > .004], [1, cut1 || w(y1) > .002]]) if (on) { const m = 10, o = pos.length / 3, hh = (u) => { for (let i = 0; i < S.length - 1; i++) if (u <= S[i + 1][0]) return lerp(S[i][1], S[i + 1][1], (u - S[i][0]) / (S[i + 1][0] - S[i][0])); return S.at(-1)[1]; }; for (let i = 0; i <= m; i++) { const u = -1 + 2 * i / m; for (const s of [1, -1]) { const p = P(u, hh(u), v, s); pos.push(p[0], p[1], p[2]); nor.push(0, v ? 1 : -1, 0); uv.push(u * .7, p[1]); ab.push(p[3], 0); } if (i < m) { const k = o + i * 2; v ? idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) : idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } }
  const g = new GX.BufferGeometry(), A = (k, x, s) => g.setAttribute(k, new GX.BufferAttribute(new Float32Array(x), s)); A('position', pos, 3); A('normal', nor, 3); A('uv', uv, 2); A('aB', ab, 2); g.setIndex(idx); return g;
}
/** 左右對稱外形：segs 為右半輪廓（每段內平滑，段間留角），由上中點走到下中點 */
const outline = (segs) => { const R = []; for (const s of segs) { const pts = s.length > 2 ? new GX.CatmullRomCurve3(s.map(([x, y]) => new V3(x, y, 0)), false, 'centripetal').getPoints(s.length * 6).map((p) => [p.x, p.y]) : s; for (const p of pts) if (!R.length || Math.hypot(p[0] - R.at(-1)[0], p[1] - R.at(-1)[1]) > 2e-4) R.push(p); } return R; };
const sym = (segs, d = .02, bv = .003) => { const R = outline(segs), L = R.filter((p) => p[0] > 1e-4).reverse().map(([x, y]) => [-x, y]); return kit.plate([...R, ...L].reverse(), d, bv, { bevelSegments: 3 }); };
const free = (segs, d = .012, bv = .002) => kit.plate(outline(segs), d, bv, { bevelSegments: 2 });
const X = kit.xf, mir = (g) => [g, flipX(g)];
const flipX = (g0) => { const g = kit.mirrorX(g0); return g; };
const torus = (r, t, seg = 64) => new GX.TorusGeometry(r, t, 10, seg);
const tube = (pts, r, o = {}) => kit.tube(pts, r, { segs: 28, radial: 8, ...o });
const cone = (p, dir, L, r) => { const d = new V3(...dir).normalize(), g = new GX.ConeGeometry(r, L, 8); g.translate(0, L / 2, 0); g.applyQuaternion(new GX.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d)); g.translate(...p); return g; };
const ball = (p, r, s = [1, 1, 1]) => { const g = new GX.SphereGeometry(r, 20, 14); g.scale(...s); g.translate(...p); return g; };
const box = (w, h, d, p) => { const g = kit.plate([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], d, Math.min(.0025, d * .3)); g.translate(...p); return g; };
const both = (g) => [g, X(g, { r: [0, PI, 0] })];
/** 羽刃／尖刺：由 p 出發、角度 a（0 向上、正值向右倒）、長 L、寬 W、彎曲 k */
const spike = (p, a, L, W, k = 0, { th = .004, sec = 'feather', z = 0, base = .35, ry = 0 } = {}) => X(blade({ y0: 0, y1: L, n: 14, th, sec, w: (y) => { const v = clamp(y / L); return W * Math.pow(Math.sin(PI * lerp(base * .5, 1, v)), .8) + 1e-5; }, c: (y) => k * (y / L) * (y / L) }), { r: [0, ry, -a], p: [p[0], p[1], z], order: 'ZYX' });
const lathe = (pr, y = 0, sz = 1) => X(kit.lathe(pr, [0, 0, 0], 24), { p: [0, y, 0], s: [1, 1, sz] });
const grip = (y0, y1, r, sz = .78, bulge = .10) => lathe(Array.from({ length: 25 }, (_, i) => { const v = i / 24; return [r * (1 + bulge * Math.sin(PI * v)) * (1 + .035 * Math.sin(v * 60)), lerp(y0, y1, v)]; }), 0, sz);
const collar = (y, r, h, sz = .8) => lathe([[r * .9, y], [r * 1.12, y + h * .15], [r * 1.12, y + h * .35], [r, y + h * .5], [r * 1.12, y + h * .65], [r * 1.12, y + h * .85], [r * .9, y + h]], 0, sz);
const tipW = (W, L, tl, k = .72) => (y) => W * (y > L - tl ? Math.pow(clamp((L - y) / tl), k) : 1);

/* ── 配色：各劍五階的劍身／配件金屬 ── */
const IRON = { blade: ['#99a0a6', '#3e444b'], metal: ['#8a7a63', '#3d342b'], dark: ['#5d5a58', '#2a292b'], grip: ['#7b6852', '#3b3029'] };
const pal = (b, m, d, g) => ({ blade: b, metal: m, dark: d, grip: g });
const PAL = {
  taisu: [IRON, pal(['#c9d3da', '#5a6876'], ['#cbb37a', '#6a5233'], ['#5f7f86', '#2b4048'], ['#4d7a7c', '#223a42']), pal(['#d9e8ea', '#547480'], ['#dcc07e', '#7a5a30'], ['#5aa79d', '#1f5552'], ['#dfe8e4', '#5c8a88']), pal(['#e8f5f3', '#5f8e96'], ['#ecd08a', '#8b6532'], ['#7fd0c0', '#256b66'], ['#f2f5ee', '#6ba39d']), pal(['#ffffff', '#86b7c4'], ['#ffe6a4', '#a87a38'], ['#b6f0e2', '#3a8f8a'], ['#ffffff', '#d8b86c'])],
  liyue: [{ ...IRON, blade: ['#85868a', '#35363c'] }, pal(['#a3a5ab', '#44474f'], ['#a97f4c', '#4d3522'], ['#5b5c66', '#26272e'], ['#6d4a34', '#2f1f19']), pal(['#5d6474', '#1f2430'], ['#c9984f', '#5c3b20'], ['#3c4152', '#171a24'], ['#7c3a2c', '#30171a']), pal(['#6c7489', '#20263a'], ['#e4b45c', '#734a22'], ['#474e66', '#191d2e'], ['#8f3b2b', '#3a161a']), pal(['#aab4cf', '#2f3a5c'], ['#ffd98a', '#96632a'], ['#5a6690', '#20284a'], ['#b04a34', '#4a1c20'])],
  huangyu: [IRON, pal(['#d2ccc8', '#6b5a58'], ['#c08a5a', '#5f3526'], ['#8a4038', '#3a1a1c'], ['#8c2f30', '#3b1418']), pal(['#ead6cc', '#8a5250'], ['#e0a45c', '#7a3f22'], ['#b5403a', '#4d161c'], ['#a62c33', '#43121a']), pal(['#f7e4d6', '#a35a50'], ['#f4be6c', '#924c24'], ['#d24c3e', '#651a20'], ['#c0303a', '#50141f']), pal(['#fff6ea', '#cf8468'], ['#ffdb92', '#b8662c'], ['#f0664e', '#7d1f26'], ['#e03c42', '#ffd98a'])],
  panlong: [IRON, pal(['#b6c4c4', '#4a5c60'], ['#a88c50', '#4e3c22'], ['#476a64', '#1e3432'], ['#2f5450', '#152a2c']), pal(['#7f9c9e', '#263f48'], ['#cda24e', '#61431e'], ['#2f7468', '#103432'], ['#1f4a4a', '#0d2228']), pal(['#96bab6', '#2b4c55'], ['#e8bb5a', '#7a5020'], ['#2f9482', '#0f4440'], ['#1f5a56', '#e0b860']), pal(['#d3f0e6', '#4a8486'], ['#ffdd86', '#9c6a28'], ['#4cc4a8', '#155c56'], ['#2a7068', '#ffe09a'])],
  xingque: [IRON, pal(['#c3c6d8', '#4f5272'], ['#a9adc0', '#4a4d66'], ['#555a86', '#24264a'], ['#474a78', '#1f2042']), pal(['#8c90bc', '#2c2e58'], ['#c8cce0', '#5a5e80'], ['#4a4c94', '#1c1d4c'], ['#34366c', '#15163a']), pal(['#a6a8dc', '#34356e'], ['#e4d8b0', '#766a86'], ['#5c5cb8', '#22225e'], ['#40428a', '#d6cfae']), pal(['#e6e6ff', '#6a68b4'], ['#fff0c4', '#9a84a0'], ['#8482ec', '#302e86'], ['#5654ac', '#ffeec0'])],
};
const at = (T, ...a) => a[T];
const base = (id, T) => ({ pal: PAL[id][T], parts: [], add(mat, geo, anim) { for (const g of [geo].flat()) this.parts.push({ mat, geo: g, anim }); return this; } });

/* ══ 一、太素：漢劍。直、窄、靜；蓮座與玉環逐階展開 ══ */
function taisu(T) {
  const s = base('taisu', T), L = at(T, .80, .87, .95, 1.03, 1.13), W = at(T, .0180, .0205, .0235, .0260, .0290), tl = .10 + T * .012, tp = tipW(W, L, tl), w = (y) => tp(y) * (1 - .16 * smooth(0, L * .55, y) + .10 * smooth(L * .55, L - tl, y)); s.len = L; s.half = (y) => [-w(y), w(y)];
  s.add('blade', blade({ y0: 0, y1: L, w, th: .0046 + T * .0004, sec: T ? 'fuller' : 'diamond', n: 70 }));
  const gl = .20 + T * .008; s.add('grip', grip(-gl, -.012, .0125)); s.add('metal', [collar(-.030, .0135, .018), collar(-gl - .004, .0135, .016)]);
  if (T === 0) { s.add('metal', sym([[[0, .012], [.034, .012]], [[.034, .012], [.046, .004], [.044, -.008]], [[.044, -.008], [0, -.012]]], .022)); s.add('metal', lathe([[.0001, -.030], [.018, -.026], [.021, -.012], [.012, 0]], -gl, .7)); return s; }
  // 雲頭劍格
  const k = at(T, 0, 1, 1.12, 1.24, 1.36), cloud = sym([[[0, .034], [.014, .026], [.030, .020]], [[.030, .020], [.050, .034], [.071, .030], [.077, .012], [.064, .001], [.052, .009]], [[.052, .009], [.044, -.008], [.024, -.014], [0, -.026]]].map((q) => q.map(([x, y]) => [x * k, y * k])), .024, .0035); s.add('metal', cloud);
  for (const g of both(X(ball([0, 0, 0], .0105, [1, 1.25, .7]), { p: [0, .002, .013] }))) s.add('gem', g);
  s.add('metal', lathe([[.0001, -.040], [.014, -.036], [.022, -.024], [.020, -.010], [.012, 0]], -gl, .72)); s.add('gem', ball([0, -gl - .043, 0], .0085)); s.tassel = [0, -gl - .048, 0];
  if (T >= 2) { // 吞口與蓮座
    s.add('metal', blade({ y0: 0, y1: .085, w: (y) => (W + .0055) * (1 - .25 * y / .085), th: .0075, sec: 'flat', n: 10, cut1: (u) => -.050 * Math.pow(Math.abs(u), .8) }));
    const petals = (n, r, len, wd, tilt, y, off = 0) => join(Array.from({ length: n }, (_, i) => { const a = off + i / n * 2 * PI, g = kit.shell((u, v) => { const x = u * 2 - 1, q = wd * Math.pow(Math.sin(PI * Math.pow(lerp(.10, 1, v), .72)), .8); return [x * q, v * len * Math.cos(tilt * (.5 + v * .5)), r + v * len * Math.sin(tilt * (.5 + v * .5)) - .35 * x * x * q]; }, 6, 8, { thickness: .0016 }); return X(g, { r: [0, a, 0], p: [0, y, 0] }); }));
    s.add('dark', petals(8, .014, .046 + T * .005, .0135, .95, .004)); if (T >= 3) s.add('metal', petals(8, .017, .052 + T * .006, .015, 1.45, -.006, .39)); if (T >= 4) s.add('dark', petals(12, .020, .075, .015, 1.85, -.012, .2));
    const ring = (r, y, sp, tl2, f) => s.add('gem', X(torus(r, .0030 + T * .0003), { r: [PI / 2, 0, 0] }), { p: [0, y, 0], tilt: tl2, spin: sp, bob: .008, ph: f }); ring(.046, L * .34, .7, .22, 0); ring(.038, L * .52, -.9, -.26, 2); if (T >= 4) ring(.060, L * .16, -.5, .16, 4);
  }
  if (T >= 3) { // 靈玉脊與浮空靈刃
    s.add('glow', blade({ y0: .10, y1: L * .80, w: tipW(.0021, L * .80, .2), th: .0064, sec: 'diamond', n: 20 }));
    const cr = (x, y, l, wd, ph) => { for (const m of [1, -1]) s.add('crystal', spike([0, 0], m * .035, l, wd, m * -.012, { th: .0035, sec: 'diamond', base: .2 }), { p: [m * x, y, 0], bob: .010, ph, sway: m * .006 }); }; cr(.054, L * .20, L * .52, .0105, 0); if (T >= 4) { cr(.086, L * .06, L * .46, .0095, 1.4); cr(.034, L * .74, L * .26, .006, 2.6); }
    s.add('metal', mir(X(tube([[.055, -.004, 0], [.095, .012, 0], [.118, .046, 0], [.106, .078, 0], [.088, .070, 0], [.092, .056, 0]], (t) => .0050 * (1 - .72 * t)), { s: [T > 3 ? 1.25 : 1, T > 3 ? 1.25 : 1, 1] })));
  }
  return s;
}

/* ══ 二、裂嶽：重劍。巨岩之刃，逐階崩解為浮空劍段，以靈脈相連 ══ */
function liyue(T) {
  const s = base('liyue', T), L = at(T, .90, .96, 1.04, 1.13, 1.24), W = at(T, .050, .056, .064, .072, .082), chip = kit.rng(11), CH = Array.from({ length: 40 }, () => chip()), nick = (y) => { const i = clamp(Math.floor(y * 24), 0, 39), f = y * 24 - i; return T === 0 && CH[i] > .72 ? .06 * Math.sin(PI * f) : 0; }; s.len = L;
  const w = (y) => W * (.80 + .20 * smooth(0, L * .8, y)) * (1 - nick(y)), tipCut = (u) => (T === 0 ? -.075 * (u + 1) / 2 : -.13 * Math.pow(Math.abs(u), 1.15) - .012 * (u + 1)); s.half = (y) => { const q = y > L - .13 ? clamp((L - y) / .13) : 1; return [-w(y) * q, w(y) * q]; };
  const th = .0085 + T * .0011, sec = T ? 'slab' : 'flat';
  if (T < 2) s.add('blade', blade({ y0: 0, y1: L, w, th, sec, n: 60, cut1: tipCut, taper: 0 }));
  else {
    const N = T === 2 ? 3 : T === 3 ? 4 : 5, gap = at(T, 0, 0, .016, .026, .038), jag = (k) => (u) => .020 * Math.sin(u * 4.1 + k * 2.3) + .012 * Math.sin(u * 9.7 + k) + .012 * (k % 2 ? u : -u), ys = Array.from({ length: N + 1 }, (_, i) => L * (T > 3 ? [0, .22, .42, .60, .78, 1][i] : i / N));
    for (let i = 0; i < N; i++) { const f = jag(i), g = jag(i + 1), last = i === N - 1; s.add('blade', blade({ y0: ys[i] + (i ? gap / 2 : 0), y1: ys[i + 1] - (last ? 0 : gap / 2), w: (y) => w(y) * (T > 3 ? 1 + .06 * (i % 2) : 1), th: th * (1 - .05 * i), sec, n: 22, taper: 0, cut0: i ? f : null, cut1: last ? tipCut : g }), i ? { p: [0, 0, 0], bob: .0025 * T, ph: i * .9, seg: i } : undefined); }
    s.add('glow', blade({ y0: .02, y1: L - .12, w: () => .0060 + T * .0018, th: .0042, sec: 'diamond', n: 8 })); for (let i = 1; i < N; i++) s.add('glow', X(new GX.IcosahedronGeometry(.011 + .002 * T, 0), { p: [0, ys[i], 0] }), { p: [0, 0, 0], ph: i });
  }
  const gl = .27 + T * .008; s.add('grip', grip(-gl, -.02, .0165, .85, .06)); s.add('metal', [collar(-.045, .018, .024, .9), collar(-gl * .55, .0185, .012, .9), collar(-gl - .004, .018, .022, .9)]);
  // 山形護手
  const g = at(T, .078, .098, .116, .134, .156), h = at(T, .018, .032, .046, .058, .070);
  s.add('metal', sym(T === 0 ? [[[0, h], [g, h]], [[g, h], [g, -.014]], [[g, -.014], [0, -.022]]] : [[[0, h * .55], [g * .30, h * .30]], [[g * .30, h * .30], [g * .52, h * 1.15]], [[g * .52, h * 1.15], [g * .66, h * .42]], [[g * .66, h * .42], [g * .92, h * 1.5]], [[g * .92, h * 1.5], [g, -.006]], [[g, -.006], [g * .74, -.030]], [[g * .74, -.030], [g * .34, -.022]], [[g * .34, -.022], [0, -.046]]], .036 + T * .003, .0045));
  if (T) { for (const q of both(X(new GX.OctahedronGeometry(.017 + T * .0016, 0), { s: [1, 1.25, .6], p: [0, .002, .021 + T * .0015] }))) s.add('gem', q); for (const y of T === 1 ? [.10, .62] : [.07]) s.add('metal', box(w(y) * 2 + .012, .020, th * 2 + .008, [0, y, 0])); }
  else s.add('dark', [box(w(.09) * 2 + .008, .014, th * 2 + .006, [0, .09, 0])]);
  // 鎮嶽印劍首
  s.add(T ? 'metal' : 'dark', X(kit.plate([[-.024, -.024], [.024, -.024], [.024, .024], [-.024, .024]], .040, .005), { p: [0, -gl - .024, 0], s: 1 + T * .09 })); if (T >= 2) s.add('gem', X(new GX.OctahedronGeometry(.013, 0), { p: [0, -gl - .064, 0], s: [1, 1.5, 1] })); if (T) s.tassel = [0, -gl - (T >= 2 ? .080 : .052), 0];
  if (T >= 2) for (const m of [1, -1]) for (let i = 0; i < T - 1; i++) s.add('dark', spike([m * g * (.62 + .14 * i), h * .4], m * (.30 + .28 * i), .13 + .03 * T - .025 * i, .015, 0, { th: .008, sec: 'diamond', base: .3 }));
  if (T >= 3) { // 浮空肩甲與碎岳
    for (const m of [1, -1]) { const o = W + .042; s.add('blade', blade({ y0: 0, y1: L * .40, w: (y) => .017 * (1 - .15 * y / L), th: .008, sec: 'diamond', n: 12, cut0: (u) => .05 * m * u, cut1: (u) => -.075 * (1 + m * u) }), { p: [m * o, L * .17, 0], bob: .007, ph: m, sway: m * .007 }); if (T >= 4) s.add('blade', blade({ y0: 0, y1: L * .27, w: () => .014, th: .007, sec: 'diamond', n: 10, cut0: (u) => .04 * m * u, cut1: (u) => -.06 * (1 + m * u) }), { p: [m * (o + .046), L * .33, 0], bob: .010, ph: m + 2, sway: m * .010 }); }
    const r = kit.rng(5), n = T === 3 ? 9 : 18; for (let i = 0; i < n; i++) { const R = .15 + r() * .10 + T * .010, q = .009 + r() * .013; s.add('dark', X(new GX.IcosahedronGeometry(q, 0), { s: [1, 1.2 + r(), .8], r: [r() * 3, r() * 3, 0] }), { orbit: [R, i / n * 6.283 + r() * .5, .28 + r() * .16], p: [0, .03 + r() * L * .75, 0], bob: .014, ph: r() * 6, spin: .6 }); }
  }
  return s;
}

/* ══ 三、凰羽：彎刃。刀背生羽，逐階展翼曳尾 ══ */
function huangyu(T) {
  const s = base('huangyu', T), L = at(T, .82, .88, .95, 1.03, 1.12), W = at(T, .0195, .0215, .0240, .0265, .0290), A = .085 + T * .012, c = (y) => A * Math.pow(clamp(y / L), 2.1) - .030 * Math.sin(PI * clamp(y / L)), tp = tipW(W, L, .20, .62), w = (y) => tp(y) * (.92 + .16 * smooth(L * .3, L * .78, y)); s.len = L; s.half = (y) => [c(y) - w(y), c(y) + w(y)];
  s.add('blade', blade({ y0: 0, y1: L, w, c, th: .0050, sec: 'sabre', n: 80 }));
  const nF = at(T, 0, 3, 6, 9, 13); for (let i = 0; i < nF; i++) { const v = (i + .5) / nF, y = lerp(L * .10, L * .80, v), q = Math.sin(PI * lerp(.25, .95, v)), l = (.085 + .020 * T) * (.62 + .5 * q); s.add(i % 2 && T > 1 ? 'dark' : 'metal', spike([c(y) + w(y) * .72, y - .012], .66 - .30 * v, l, .0088 + .0011 * T, -.030 * q, { th: .0026, z: 0 })); }
  if (T >= 2) s.add('gem', Array.from({ length: T + 1 }, (_, i) => { const y = L * lerp(.14, .66, i / T); return X(ball([0, 0, 0], .0055, [1, 1.7, 1.15]), { p: [c(y) + w(y) * .47, y, 0] }); }));
  const gl = .205 + T * .008, gc = (t) => -.010 * Math.sin(PI * t); s.add('grip', tube(Array.from({ length: 9 }, (_, i) => [gc(i / 8), lerp(-.012, -gl, i / 8), 0]), (t) => .0128 * (1 + .08 * Math.sin(t * PI)), { radial: 14, segs: 30 })); s.add('metal', [collar(-.028, .0140, .018), collar(-gl - .004, .0135, .016)]);
  if (T === 0) { s.add('metal', X(kit.lathe([[.0001, -.005], [.036, -.004], [.039, 0], [.036, .004], [.0001, .005]], [0, 0, 0], 32), { s: [1, 1, .72] })); s.add('metal', X(ball([0, 0, 0], .016, [1, 1.1, .8]), { p: [0, -gl - .010, 0] })); return s; }
  // 鳳翼護手
  s.add('metal', sym([[[0, .040], [.012, .022], [.028, .014]], [[.028, .014], [.036, 0], [.024, -.016], [0, -.026]]], .026, .004)); for (const q of both(X(ball([0, 0, 0], .0115, [1, 1.35, .7]), { p: [0, .004, .0135] }))) s.add('gem', q);
  const nW = at(T, 0, 3, 4, 6, 7), wing = (n, len, wd, a0, a1, z, mat, anim) => { for (const m of [1, -1]) for (let i = 0; i < n; i++) { const v = n > 1 ? i / (n - 1) : 0; s.add(typeof mat === 'function' ? mat(i) : mat, spike([m * lerp(.018, .034, v), lerp(.010, -.006, v)], m * lerp(a0, a1, v), len * lerp(1, .52, Math.pow(v, 1.2)), wd, m * -.022, { th: .0028, z: z * (1 - v) + .002 * i }), anim && { ...anim, flap: m }); } };
  wing(nW, .105 + .030 * T, .0092 + .0012 * T, .62, 1.72, .004, (i) => (i % 2 ? 'dark' : 'metal')); if (T >= 3) wing(nW - 1, .080 + .022 * T, .009, .85, 1.85, .012, 'metal');
  if (T >= 3) wing(T === 3 ? 4 : 7, .20 + .045 * T, .0155, .42, 1.45, -.012, 'crystal', { p: [0, .004, 0], ph: 0 });
  // 鳳首劍首與尾翎
  s.add('metal', X(ball([0, 0, 0], .0165, [1, 1.3, .85]), { p: [0, -gl - .014, 0] })); s.add('metal', [cone([0, -gl - .030, 0], [.35, -1, 0], .028, .0075), ...[0, 1, 2].map((i) => spike([-.006, -gl - .010], -1.9 - i * .32, .040 - i * .006, .0045, .008))]); for (const z of [1, -1]) s.add('gem', ball([.004, -gl - .016, z * .0125], .0036));
  if (T < 3) s.tassel = [.008, -gl - .056, 0]; const nT = at(T, 0, 0, 0, 3, 5); for (let i = 0; i < nT; i++) { const f = nT > 1 ? i / (nT - 1) * 2 - 1 : 0, l = (.36 + .10 * (T - 3)) * (1 - .24 * Math.abs(f)), pc = (t) => [f * (.020 * t + .080 * t * t) + .014 * Math.sin(t * 5.2 + i), -t * l, .012 * Math.sin(t * 4 + i * 2)], e = pc(.90), an = { p: [0, -gl - .024, 0], tail: 1, ph: i * .8 }; // 尾翎：羽軸、兩側細羽、羽眼
    s.add('metal', tube(Array.from({ length: 8 }, (_, j) => pc(j / 7 * .9)), (t) => .0028 * (1 - .55 * t), { segs: 30, radial: 6 }), an); for (let j = 3; j < 22; j++) { const t = j / 22 * .84, p = pc(t); for (const m of [1, -1]) s.add(j % 3 ? 'dark' : 'metal', spike([p[0], p[1]], PI - m * (.62 - .25 * t), .026 + .030 * Math.sin(PI * t), .0030, m * .006, { th: .0011, z: p[2] }), an); }
    s.add('crystal', spike([e[0], e[1] + .052], PI, .120, .024, 0, { th: .0024, base: .45, z: e[2] }), an); s.add('metal', spike([e[0], e[1] + .030], PI, .070, .0125, 0, { th: .0034, base: .5, z: e[2] }), an); s.add('gem', X(ball([0, 0, 0], .0078, [1, 1.7, .75]), { p: [e[0], e[1] - .008, e[2]] }), an); }
  return s;
}

/* ══ 四、蟠龍：波刃。龍口吞劍，逐階化出龍身盤刃 ══ */
function dragonHead(s, T, k, y) { // 正面獸面：雙面對稱
  const P = (g) => both(X(g, { p: [0, y, .010 * k], s: k })), add = (m, g) => s.add(m, P(g)); s.add('metal', X(sym([[[0, .010], [.014, .022], [.026, .046]], [[.026, .046], [.040, .030], [.046, .006], [.036, -.020], [.020, -.032], [0, -.036]]], .030, .006), { p: [0, y, 0], s: k }));
  add('metal', X(ball([0, 0, 0], .015, [1.05, .80, .75]), { p: [0, -.012, .010] })); for (const m of [1, -1]) {
    add('metal', X(ball([0, 0, 0], .0062, [1, .8, .9]), { p: [m * .0095, -.018, .019] })); add('gem', X(ball([0, 0, 0], .0058, [1.35, .8, .8]), { r: [0, 0, m * .45], p: [m * .0215, .006, .009] })); add('dark', X(spike([0, 0], m * .95, .036, .0056, m * -.008, { th: .004 }), { p: [m * .010, .004, .014] })); add('metal', cone([m * .024, .036, .002], [m * -.18, 1, 0], .024, .0042)); if (T >= 2) add('metal', cone([m * .014, .020, .006], [m * -.05, 1, .1], .015, .003));
    s.add('metal', X(tube([[m * .026, .002, 0], [m * .055, .012, -.004], [m * .076, .040, -.008], [m * .080, .078, -.010], [m * .070, .112 + .012 * T, -.010]], (t) => .0074 * (1 - .86 * t) + .0004 * Math.sin(t * 60)), { p: [0, y, 0], s: k * (T >= 2 ? 1 : .72) }));
    if (T >= 2) { s.add('metal', X(tube([[m * .063, .024, -.005], [m * .088, .040, -.004], [m * .100, .064, -.004]], (t) => .0044 * (1 - .8 * t), { segs: 12 }), { p: [0, y, 0], s: k })); s.add('dark', X(tube([[m * .012, -.022, .018], [m * .046, -.034, .024], [m * .078, -.018, .022], [m * .108, -.034, .014], [m * .128, -.022, .008]], (t) => .0026 * (1 - .8 * t)), { p: [0, y, 0], s: k })); }
    for (let i = 0; i < 2 + T; i++) s.add(i % 2 ? 'metal' : 'dark', X(spike([m * (.034 - .002 * i), -.002 - .008 * i], m * (1.05 + .30 * i), (.050 + .009 * T) * (1 - .10 * i), .0078, m * .010, { th: .0032, z: -.002 * i }), { p: [0, y, 0], s: k })); }
}
/** 盤身龍：沿螺旋的龍軀＋背鰭＋（可選）龍首 */
function coil(R, y0, y1, turns, r, a0, head) {
  const c = (t) => { const a = a0 + t * turns * 2 * PI, q = R(t); return new V3(Math.cos(a) * q, lerp(y0, y1, t), Math.sin(a) * q); }, n = Math.round(turns * 40), body = kit.tube(Array.from({ length: n + 1 }, (_, i) => c(i / n)), (t) => r * Math.pow(Math.sin(PI * clamp(t * .86 + .10)), .7) * (1 + .05 * Math.sin(t * turns * 190)), { segs: n * 3, radial: 9 }), fins = [], out = new V3(), q = new GX.Quaternion(), M = new GX.Matrix4();
  const m = Math.round(turns * 17); for (let i = 2; i < m; i++) { const t = i / m, p = c(t), T = c(Math.min(1, t + .004)).sub(c(t - .004)).normalize(); out.set(p.x, 0, p.z).normalize().addScaledVector(T, -out.dot(T)).normalize(); const f = spike([0, 0], 0, r * 2.3, r * .62, -r * .8, { th: r * .22 }), z = new V3().crossVectors(T, out); M.makeBasis(T, out, z); q.setFromRotationMatrix(M); fins.push(X(f, { q, p: p.addScaledVector(out, r * .55).toArray() })); }
  const res = { body, fins: join(fins) }; if (head) { const p = c(1), T = c(1).sub(c(.985)).normalize(), z = new V3(p.x, 0, p.z).normalize(); z.addScaledVector(T, -z.dot(T)).normalize(); M.makeBasis(new V3().crossVectors(T, z), T, z); q.setFromRotationMatrix(M); const h = r * 105, H = [X(ball([0, .006, 0], .013, [.85, 1.15, .75])), X(ball([0, .022, -.001], .0085, [.8, 1.35, .7])), ...[1, -1].flatMap((m2) => [tube([[m2 * .006, 0, .006], [m2 * .013, -.014, .014], [m2 * .015, -.034, .018], [m2 * .010, -.050, .022]], (t) => .0030 * (1 - .8 * t), { segs: 12 }), tube([[m2 * .005, .030, .002], [m2 * .018, .034, .006], [m2 * .028, .022, .010], [m2 * .036, .026, .012]], (t) => .0011 * (1 - .6 * t), { segs: 12, radial: 5 }), spike([m2 * .009, .002], m2 * 2.2, .024, .005, 0, { th: .002 }), spike([m2 * .008, -.004], m2 * 2.7, .026, .005, 0, { th: .002 })])]; res.head = X(join(H), { q, p: p.toArray(), s: h }); res.eyes = X(join([1, -1].map((m2) => ball([m2 * .0078, .013, .006], .0026))), { q, p: p.toArray(), s: h }); }
  return res;
}
function panlong(T) {
  const s = base('panlong', T), L = at(T, .80, .88, .96, 1.05, 1.15), W = at(T, .0200, .0225, .0255, .0285, .0315), am = at(T, .006, .010, .013, .0150, .0170), c = (y) => am * Math.sin(y * 2 * PI / .235) * (1 - .55 * y / L) * smooth(.02, .14, y), tp = tipW(W, L, .13), w = (y) => tp(y) * (1.06 - .22 * y / L) + (y < L - .02 ? .0022 * Math.cos(y * 4 * PI / .235) * (T ? 1 : 0) : 0) * smooth(L, L - .12, y); s.len = L; s.half = (y) => [c(y) - w(y), c(y) + w(y)];
  s.add('blade', blade({ y0: 0, y1: L, w, c, th: .0054, sec: T ? 'fuller' : 'diamond', n: 110 }));
  const gl = .21 + T * .009; s.add('grip', grip(-gl, -.02, .0135)); s.add('metal', [collar(-.040, .0145, .018), collar(-gl - .004, .0142, .016)]);
  if (T === 0) { s.add('metal', sym([[[0, .014], [.020, .012], [.048, .026]], [[.048, .026], [.042, .002], [.018, -.014], [0, -.016]]], .022, .003)); s.add('metal', X(ball([0, 0, 0], .017, [1, .9, .85]), { p: [0, -gl - .012, 0] })); return s; }
  dragonHead(s, T, at(T, 0, .92, 1.02, 1.16, 1.32), .010);
  // 龍爪托珠
  const py = -gl - .034, pr = .012 + .0017 * T; for (let i = 0; i < (T > 1 ? 4 : 3); i++) { const a = i / (T > 1 ? 4 : 3) * 2 * PI + .78, x = Math.cos(a), z = Math.sin(a); s.add('metal', tube([[x * .008, -gl + .004, z * .008], [x * pr * 1.35, -gl - .012, z * pr * 1.35], [x * pr * 1.38, py - .004, z * pr * 1.38], [x * pr * .55, py - pr * 1.25, z * pr * .55]], (t) => .0044 * (1 - .75 * t), { segs: 14 })); } s.add('gem', ball([0, py, 0], pr)); s.tassel = T < 4 ? [0, py - pr * 1.3, 0] : null;
  if (T >= 2) { const g = coil((t) => .0185, -gl + .02, -.045, 2.2, .0050, 0, false); s.add('metal', g.body); }
  if (T === 3) { const g = coil((t) => .046 - .010 * t, .075, L * .56, 2.4, .0088, 1.0, true); s.add('metal', [g.body, g.head]); s.add('dark', g.fins); s.add('gem', g.eyes); }
  if (T >= 4) { const an = { p: [0, 0, 0], spin: .32, bob: .012, ph: 0 }, g = coil((t) => .080 - .026 * t, .055, L * .86, 3.3, .0118, 0, true); s.add('metal', [g.body, g.head], an); s.add('dark', g.fins, an); s.add('gem', g.eyes, an); const g2 = coil((t) => .118 - .02 * t, -.06, L * .52, 1.9, .0062, 2.4, true), a2 = { p: [0, 0, 0], spin: -.24, bob: .016, ph: 2 }; s.add('crystal', [g2.body, g2.head, g2.fins], a2); s.add('gem', ball([0, 0, 0], .016), { p: [0, L + .075, 0], bob: .012, ph: 1 }); }
  if (T >= 3) for (const m of [1, -1]) for (let i = 0; i < T; i++) s.add('metal', spike([m * (w(.12 + i * .16) * .8 + m * c(.12 + i * .16)), .11 + i * .16], m * .55, .036 + .004 * T, .0066, m * -.008, { th: .003 }));
  return s;
}

/* ══ 五、星闕：雙鋒。劍脊中空懸星，逐階開闕、列星、轉儀 ══ */
function xingque(T) {
  const s = base('xingque', T), L = at(T, .82, .89, .97, 1.05, 1.15), g = at(T, .0016, .0055, .0110, .0160, .0230), W = at(T, .0100, .0112, .0126, .0140, .0156), oy = .175, bow = (y) => at(T, 0, .005, .012, .018, .024) * Math.exp(-Math.pow((y - oy) / .060, 2)), mid = (y) => g * (1 - .35 * smooth(L * .3, L, y)) + bow(y) + W; s.len = L;
  const pw = (len) => { const tp = tipW(W, len, .17, .85); return (y) => tp(y) * (1 + .10 * Math.sin(y * 7)); }, wR = pw(L), wL = pw(L - at(T, 0, .05, .055, .06, .065)); s.half = (y) => { const q = smooth(L - .13, L, y), tipx = mid(L) - W * .72; return [lerp(-(mid(y) + wL(Math.min(y, L - .066))), tipx, q), lerp(mid(y) + wR(y), tipx, q)]; };
  for (const m of [1, -1]) { const l = m > 0 ? L : L - at(T, 0, .05, .055, .06, .065), wf = m > 0 ? wR : wL; s.add('blade', blade({ y0: 0, y1: l, w: wf, c: (y) => m * (mid(y) - (W - wf(y)) * .72), th: .0052, sec: 'diamond', n: 70 }), T >= 4 ? { p: [0, 0, 0], sway: m * .005, bob: .004, ph: m > 0 ? 0 : 1.6 } : undefined); }
  const gl = .20 + T * .008; s.add('grip', grip(-gl, -.016, .0128)); s.add('metal', [collar(-.034, .0138, .018), collar(-gl - .004, .0135, .016)]);
  if (T === 0) { s.add('metal', torus(.030, .0050, 40)); s.add('dark', box(.070, .012, .018, [0, -.004, 0])); s.add('metal', X(ball([0, 0, 0], .015, [1, 1, .8]), { p: [0, -gl - .010, 0] })); return s; }
  // 月牙劍格
  const R = at(T, 0, .070, .086, .104, .124), arc = (r, a0, a1, n = 26, y = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [Math.sin(a) * r, y - Math.cos(a) * r]; }), q = 1.12 + .10 * T, inner = R * .86, lift = R * .34, tipA = q, ap = [Math.sin(tipA) * R, -Math.cos(tipA) * R], ia = Math.atan2(ap[0], -(ap[1] - lift)), ir = Math.hypot(ap[0], ap[1] - lift);
  s.add('metal', X(kit.plate([...arc(R, -tipA, tipA), ...arc(ir, ia, -ia, 26, lift).slice(1, -1)], .020, .0032), { p: [0, R * .74, 0] })); s.add('dark', X(kit.plate(Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 2 * PI + PI / 8, r = .023 + .002 * T; return [Math.cos(a) * r, Math.sin(a) * r]; }), .026, .003), { p: [0, -.004, 0] })); for (const z of both(X(new GX.OctahedronGeometry(.0105 + .001 * T, 0), { s: [1, 1.3, .6], p: [0, -.004, .014] }))) s.add('gem', z);
  s.add('metal', X(torus(.0165 + .001 * T, .0040, 36), { p: [0, -gl - .022, 0] })); s.add('gem', ball([0, -gl - .022, 0], .0072)); s.tassel = [0, -gl - .044, 0];
  if (T >= 1) s.add(T > 1 ? 'glow' : 'gem', X(new GX.IcosahedronGeometry(.0066 + .0030 * T, T > 1 ? 2 : 0), { p: [0, 0, 0] }), { p: [0, oy, 0], bob: .004, spin: .8, ph: 0 });
  if (T >= 2) { s.add('metal', X(torus(.034 + .008 * T, .0028, 60), { p: [0, 0, 0] }), { p: [0, oy, 0], spin3: [.9, .5, 0] }); for (const m of [1, -1]) s.add('dark', spike([m * R * .86, R * .55], m * .30, .070 + .012 * T, .0085, m * -.014, { th: .004, sec: 'diamond' })); }
  if (T >= 3) { s.add('metal', X(torus(.046 + .010 * T, .0024, 60), { p: [0, 0, 0] }), { p: [0, oy, 0], spin3: [-.4, .8, .5] }); if (T >= 4) s.add('dark', torus(.104, .0030, 72), { p: [0, oy, 0], spin3: [.3, -.5, .7] }); const N = T === 3 ? 4 : 7; for (let i = 0; i < N; i++) { const y = lerp(oy + .15, L * .92, i / (N - 1)); s.add('glow', X(new GX.OctahedronGeometry(.0074 + .0008 * (T - 3) + (i === N - 1 ? .002 : 0), 0), { s: [.75, 1.45, .75] }), { p: [0, y, 0], spin: 1.2, bob: .005, ph: i }); }
    s.add('glow', blade({ y0: oy + .03, y1: L * .92, w: () => .0009, th: .0009, n: 4 })); const n2 = T === 3 ? 2 : 4; for (const m of [1, -1]) for (let i = 0; i < n2; i++) s.add('crystal', spike([0, 0], m * .10, L * (.30 - .045 * i), .0095, m * -.010, { th: .003, sec: 'diamond', base: .25 }), { p: [m * (.070 + .026 * i), L * (.22 + .115 * i), 0], bob: .009, ph: i + m, sway: m * .006 }); }
  if (T >= 4) s.add('metal', X(kit.plate([...arc(.185, -2.2, 2.2, 60), ...arc(.174, 2.2, -2.2, 60, .010).slice(1, -1)], .006, .0015), {}), { p: [0, oy, -.020], bob: .006, rock: .10, ph: 1 });
  return s;
}

export const DESIGNS = { taisu, liyue, huangyu, panlong, xingque };

/* ── 給其他兵器檔（forge_*.js）用的工具 ── */
/** 圓杆：y0→y1、半徑 r0→r1。用在 'blade' 材質時紋路會沿杆身流動 */
export function shaft(y0, y1, r0, r1 = r0, { seg = 16, n = 24 } = {}) {
  const pos = [], nor = [], uv = [], ab = [], idx = [];
  for (let j = 0; j <= n; j++) { const v = j / n, y = lerp(y0, y1, v), r = lerp(r0, r1, v); for (let i = 0; i <= seg; i++) { const a = i / seg * 2 * PI; pos.push(Math.sin(a) * r, y, Math.cos(a) * r); nor.push(Math.sin(a), 0, Math.cos(a)); uv.push(Math.asin(Math.sin(a)) / (PI / 2) * .72, y); ab.push(r, 0); } }
  for (let j = 0; j < n; j++) for (let i = 0; i < seg; i++) { const k = j * (seg + 1) + i; idx.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1); }
  for (const [y, r, up] of [[y0, r0, -1], [y1, r1, 1]]) { const c = pos.length / 3; pos.push(0, y, 0); nor.push(0, up, 0); uv.push(0, y); ab.push(r, 0); for (let i = 0; i <= seg; i++) { const a = i / seg * 2 * PI; pos.push(Math.sin(a) * r, y, Math.cos(a) * r); nor.push(0, up, 0); uv.push(0, y); ab.push(r, 0); } for (let i = 0; i < seg; i++) up > 0 ? idx.push(c, c + 1 + i, c + 2 + i) : idx.push(c, c + 2 + i, c + 1 + i); }
  const g = new GX.BufferGeometry(), A = (k, x, s) => g.setAttribute(k, new GX.BufferAttribute(new Float32Array(x), s)); A('position', pos, 3); A('normal', nor, 3); A('uv', uv, 2); A('aB', ab, 2); g.setIndex(idx); return g;
}
/** 新兵器的空殼：pals 為五階配色陣列（用 pal(劍身, 金屬, 暗部, 纏柄) 組成） */
export const start = (pals, T) => ({ pal: pals[T], parts: [], add(mat, geo, anim) { for (const g of [geo].flat()) this.parts.push({ mat, geo: g, anim }); return this; } });
export { GX, kit, join, sym, free, mir, torus, tube, cone, ball, box, both, spike, lathe, grip, collar, tipW, IRON, pal, at };
