// 鑄劍：太素五階的幾何，以及其他兵器檔共用的舊工具（裂嶽、凰羽、蟠龍、星闕在 forge_xian.js）。劍尖朝 +Y、劍面朝 ±Z、護手在原點，單位公尺。
// 每把劍回傳 { len, half(y)→[左,右], parts:[{ mat, geo, anim? }], pal, ... }；anim 為浮空件的動態（見 index.js）。
import * as GX from '../gl/index.js';
import * as kit from '../core/kit.js';
import * as K from './craft.js';
import { liyue, huangyu, panlong, xingque } from './forge_xian.js';
const { lerp, clamp, smooth } = kit, PI = Math.PI, V3 = GX.Vector3;

/* ── 工具 ── */
const join = K.join;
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
};
const at = (T, ...a) => a[T];
const base = (id, T) => ({ pal: PAL[id][T], parts: [], add(mat, geo, anim) { for (const g of [geo].flat()) this.parts.push({ mat, geo: g, anim }); return this; } });

/* ══ 一、太素：漢劍。直、窄、靜。八面研磨的劍身、玉與銅的裝具；愈高階愈精，不愈雜 ══ */
/** 雲頭劍格：兩端如意卷雲，正中留鑲座。k 尺寸、H 中央半厚、q 細節程度 0..1 */
function cloudGuard(k, H, q, o) {
  const P = K.outline([[[0, .0185], [.010, .0165], [.0195, .0150]], [[.0195, .0150], [.027, .0205], [.0365, .0225], [.0450, .0175], [.0465, .0085], [.0405, .0010], [.0320, -.0010], [.0265, .0010]], [[.0265, .0010], [.0225, -.0075], [.0130, -.0125], [.0070, -.0155], [0, -.0195]]].map((s) => s.map(([x, y]) => [x * k, y * k])), { mirror: true });
  const F = K.field(P), curl = [1, -1].map((m) => K.volute(m * .0365 * k, .0098 * k, .0100 * k, .0016 * k, m > 0 ? -2.3 : PI + 2.3, m * -1.35, 44)), vein = [1, -1].flatMap((m) => [[[m * .0250, .0110], [m * .0200, .0055], [m * .0150, -.0020], [m * .0070, -.0095]]].map((s) => s.map(([x, y]) => [x * k, y * k])));
  const V = K.lines(F, curl), W = K.lines(F, q > .4 ? vein : []), g = .0016 * k;
  return K.relief(P, { sdf: F, edge: H * .30, round: .0052 * k, h: (x, y, d) => { const c = Math.abs(x) / k, v = V(x, y), w = W(x, y), lobe = Math.exp(-(((c - .0365) / .0105) ** 2)) * Math.exp(-(((y / k - .0098) / .0115) ** 2)); return H * (.78 + .22 * Math.exp(-((c / .013) ** 2))) + lobe * H * .26 - H * .36 * Math.exp(-((v / g) ** 2)) - H * .20 * q * Math.exp(-((w / g) ** 2)); }, ...o });
}
/** 蓮座：n 瓣一圈，根部坐進托環 */
const lotus = (n, r, y, o, off = 0) => K.join(K.around(xfp(K.petal(o), [0, y, r]), n, off));
const xfp = (g, p, r = [0, 0, 0], s = 1) => K.xf(g, { p, r, s });
function taisu(T) {
  const s = base('taisu', T), L = at(T, .80, .87, .95, 1.03, 1.13), W = at(T, .0175, .0198, .0222, .0240, .0262), tl = .070 + T * .010, put = (g, a) => s.add('fit', g, a), J = K.fin;
  /* 劍身：根寬、過半微收、尖前再收鋒；厚度由根到尖減去近半 */
  const w = (y) => { const v = y / L, t = clamp((L - y) / tl); return W * (1 - .20 * smooth(0, .62, v) + .05 * smooth(.62, .90, v)) * (y > L - tl ? Math.pow(Math.sin(t * PI / 2), .92) : 1); }, th = (y) => (.0037 + T * .00022) * (1 - .42 * clamp(y / L)); s.len = L; s.half = (y) => [-w(y), w(y)];
  const steel = [J('dull', { c: '#8f9192', r: .43, p: .55 }), J('steel', { p: .35 }), J('folded', { c: '#b4bbc2', p: .70 }), J('steel', { c: '#c9d2d8', r: .20, p: .55 }), J('bright', { c: '#dfe7ea', r: .15, p: .40 })][T];
  const rnd = kit.rng(21), nicks = T ? [] : [[.205, 1, .0016, .0032], [.338, -1, .0011, .0022], [.352, -1, .0007, .0016], [.512, 1, .0009, .0020], [.634, -1, .0018, .0036], ...Array.from({ length: 2 }, () => [.12 + rnd() * .60, rnd() > .5 ? 1 : -1, .0003 + rnd() * .0004, .0010 + rnd() * .0012])];
  const sec = T < 2 ? 'eight' : 'twin', zoneY = at(T, 0, .30, .46, .62, .82) * L;
  s.add('blade', K.blade({ y0: -.004, y1: L, w, th, sec, tip: tl * 1.25, tipRows: 16, rows: at(T, 34, 42, 44, 45, 43), hone: at(T, .0011, .0010, .0009, .0009, .0008), ricasso: T ? .030 : 0, nicks, fin: steel, fuller: T < 2 ? null : { w: .0027 + .0002 * T, d: .40, y0: .030, y1: L * at(T, 0, 0, .52, .66, .80) }, zone: (u, y) => (T && Math.abs(u) < .80 ? .9 * smooth(zoneY, zoneY - .10, y) : T ? 0 : .02) }));
  /* 柄：莖外夾木，外纏；外徑與原規格相同 */
  const gl = .20 + T * .008, yb = -gl, yt = T ? -.024 : -.0185, bul = (v) => 1 + .085 * Math.sin(PI * v), tw = at(T, .0012, .0013, .0011, .0011, .0011), H = K.handle({ y0: yb, y1: yt, rx: (v) => (.0128 - tw) * bul(v), rz: (v) => (.0104 - tw) * bul(v), n: 2.25 });
  const metal = [J('iron', { c: '#77736c', p: .45, r: .5 }), J('bronze', { p: .10, r: .33 }), J('oldgold', { r: .30 }), J('gilt', { r: .25 }), J('gilt', { c: '#f0cd80', r: .20 })][T], dark = [J('black'), J('shakudo'), J('silver', { c: '#aeb4b8', r: .34 }), J('silver', { r: .26 }), J('silver', { c: '#e6ebec', r: .20 })][T];
  if (T === 0) put(K.core(H, { fin: J('wood', { c: '#5d3f28' }), seg: 18, rows: 8 }), 0), put(K.spiral(H, { w: .0034, t: .0014, y0: yb + .003, y1: yt - .001, seg: 11, prof: 3, fin: J('hemp', { c: '#94794f' }) }));
  else if (T === 1) put(K.core(H, { fin: 'darkwood', seg: 18, rows: 8 })), put(K.spiral(H, { w: .0098, t: .0010, pitch: .0086, y0: yb + .004, y1: yt - .001, seg: 18, prof: 5, lap: .34, fin: J('leather', { c: '#4a3328' }) }));
  else put(K.core(H, { fin: T > 3 ? J('gilt', { c: '#d9b566', r: .36 }) : J('rayskin', { c: T > 2 ? '#3f7f78' : '#d2cdba' }), seg: 26, rows: 12 })), put(K.crossWrap(H, { y0: yb + .0065, y1: yt - .001, s: .0170, w: .0074, t: .00105, pinch: .56, fin: J('ito', { c: at(T, 0, 0, '#2c5552', '#e6ebe4', '#f1efe2'), r: .5 }), seg: 20, prof: 3 }));
  /* 上下箍：緣有兩道凸弦 */
  const band = (y, h, r, f) => K.loft({ prof: [[r * .90, y], [r, y], [r, y + h * .22], [r * .955, y + h * .28], [r * .955, y + h * .72], [r, y + h * .78], [r, y + h], [r * .88, y + h]], rz: .83, n: 2.25, seg: 20, bevel: .00035, fin: f });
  put(band(yt - .002, T ? .0088 : .0135, .0139, metal)); put(band(yb - .006, T ? .0135 : .0105, .0137, metal));
  /* 劍格 */
  if (T === 0) { put(K.boxed(K.relief(K.outline([[[0, .0090], [.030, .0090]], [[.030, .0090], [.0400, .0065], [.0430, 0], [.0395, -.0060]], [[.0395, -.0060], [.014, -.0085], [0, -.0100]]], { mirror: true }), { h: (x, y, d) => .0098 * (1 - .22 * Math.abs(x) / .043) - .0006 * Math.exp(-(((d - .0030) / .0007) ** 2)), edge: .0062, round: .0016, cell: .0023, fin: metal }), -.0115));
    put(K.loft({ prof: [[0, yb - .0300], [.0085, yb - .0295], [.0150, yb - .0240], [.0165, yb - .0165], [.0140, yb - .0085], [.0118, yb - .0050]], rz: .80, n: 2.2, seg: 24, bevel: .0006, fin: metal })); put(K.rivet([0, yb - .0300, 0], [0, -1, 0], .0034, { fin: metal })); for (const z of [1, -1]) put(K.peg([0, -.150, z * .0104 * bul(.3)], [0, 0, z], .0021, { fin: metal })); return s; }
  const k = at(T, 0, 1.02, 1.12, 1.22, 1.34), HG = .0092 + T * .0004, GC = at(T, 0, .00160, .00148, .00150, .00162), stone = (y, z0, r, sy, cl) => { for (const z of [1, -1]) put(K.cab([0, y, z * z0], [0, 0, z], r, { bezel: T > 2 ? dark : metal, sy, claws: cl, seg: 18 })); };
  put(K.boxed(cloudGuard(k, HG, clamp((T - .4) / 2), { cell: GC, fin: metal, glow: null }), at(T, 0, -.0135, -.0155, -.0190, -.0320))); stone(.0010 * k, HG * .96, .0052 + .0004 * T, 1.22, T > 2 ? 4 : 0);
  /* 吞口：劍身根部的套，讓劍身像是從口中吐出 */
  const col = T === 1 ? .012 : .030 + .006 * T, cw = (y) => w(y) + .0016, mouth = K.blade({ y0: .008, y1: col + .012, w: (y) => cw(y) * (1 - .06 * smooth(.008, col, y)), th: th(0) + .0013, sec: 'lens', hone: .0008, tip: .004, tipRows: 2, keep: 0, rows: 200, cut1: T === 1 ? null : (u) => .011 * (1 - Math.abs(u)) - .013 * u * u, cap: true, fin: metal }); put(mouth);
  if (T > 1) { // 吞口沿邊一道錯銀，內裡再一道細的，都是刻槽再嵌
    const on = K.drape(mouth), lip = (q, d) => Array.from({ length: 15 }, (_, i) => { const u = (i / 7 - 1) * q; return [u * cw(col), col + .012 + .011 * (1 - Math.abs(u)) - .013 * u * u - d]; }), g = [K.strip(on, lip(.90, .0024), { w: .00045, groove: .0004, fin: dark, glow: T > 2 ? .5 : 0, seg: 28 }), K.strip(on, lip(.62, .0070), { w: .0003, groove: .0003, fin: dark, seg: 20 })]; for (const q of g) put(K.both(q)); }
  /* 劍首：瓜稜、束腰、底嵌石 */
  put(K.loft({ prof: [[0, yb - .0350], [.0080, yb - .0345], [.0110, yb - .0310], [.0112, yb - .0285], [.0098, yb - .0270], [.0150, yb - .0225], [.0166, yb - .0165], [.0140, yb - .0095], [.0112, yb - .0065], [.0112, yb - .0040]], rz: .84, seg: 36, bevel: .0004, flute: T > 1 ? [9, .10] : [6, .07], fin: metal })); put(K.ring(.0040, .0011, { seg: 18, rad: 7, fin: metal }), 0); s.parts.at(-1).geo = xfp(s.parts.at(-1).geo, [0, yb - .0380, 0]); s.tassel = [0, yb - .0425, 0]; s.cord = at(T, 0, '#3f6e6b', '#2f716a', '#e4ece6', '#f3efe0');
  if (T > 1) { // 蓮座托在劍格之上，花瓣貼著吞口往外開
    const jade = J(T > 3 ? 'whitejade' : 'jade', { c: at(T, 0, 0, '#80ab98', '#93bfae', '#d4ebe0'), p: .7 }), pr = { cup: .34, curl: .85, tilt: .42, ridge: .0007, thick: .0019, nu: 6, nv: 9 };
    put(K.loft({ prof: [[.0060, .0135 * k], [.0190, .0135 * k], [.0205, .0150 * k], [.0190, .0175 * k], [.0150, .0190 * k]], rz: .62, n: 2.3, seg: 30, bevel: .0004, fin: dark }));
    const ell = (g, a) => xfp(g, [Math.sin(a) * W * .62, .0150 * k, Math.cos(a) * .0042], [0, a, 0]); const row = (n, o, off) => { const g = K.petal({ ...pr, ...o }); put(K.boxed(K.join(Array.from({ length: n }, (_, i) => ell(g, off + i / n * 2 * PI))))); }; row(8, { len: .030 + .003 * T, w: .0112, fin: jade }, 0); if (T > 2) row(8, { len: .034 + .004 * T, w: .0118, tilt: .95, curl: .70, fin: metal }, .39); if (T > 3) row(8, { len: .048, w: .0145, tilt: 1.40, curl: .50, fin: jade, rim: metal }, 0);
    /* 玉環：真的繞著劍身，三枚各自浮轉 */
    const hoop = (R, y, sp, tl2, f) => { const r = .0024 + .0002 * T; s.add('fit', K.join([xfp(K.ring(R, r, { seg: 30, rad: 6, fin: jade, flat: .8 }), [0, 0, 0], [PI / 2, 0, 0]), ...[0, 1, 2].map((i) => xfp(K.loft({ prof: [[r * 1.02, -.0040], [r * 1.24, -.0040], [r * 1.24, .0040], [r * 1.02, .0040]], seg: 8, bevel: .0003, fin: metal }), [Math.cos(i * 2.094) * R, 0, Math.sin(i * 2.094) * R], [PI / 2, 0, -i * 2.094]))]), { p: [0, y, 0], tilt: tl2, spin: sp, bob: .008, ph: f }); }; hoop(.043, L * .34, .7, .20, 0); hoop(.036, L * .52, -.9, -.24, 2); if (T > 3) hoop(.056, L * .17, -.5, .14, 4); }
  if (T > 2) { // 浮空靈刃：是薄薄的晶片，不是光條
    const cr = (x, y, l, wd, ph) => { for (const m of [1, -1]) s.add('crystal', xfp(K.blade({ y0: 0, y1: l, w: (q) => wd * Math.pow(Math.max(0, Math.sin(PI * lerp(.0, 1, Math.pow(q / l, .62)))), .8), c: (q) => m * -.010 * (q / l) ** 2, th: .0030, sec: 'diamond', tip: l * .3, rows: 40, tipRows: 8, hone: .0006 }), [0, 0, 0], [0, 0, -m * .035]), { p: [m * x, y, 0], bob: .010, ph, sway: m * .006 }); }; cr(.052 + .010 * (T - 3), L * .22, L * (.44 + .05 * (T - 3)), T > 3 ? .0140 : .0088, 0); if (T > 3) { cr(.104, L * .11, L * .44, .0120, 1.4); cr(.036, L * .72, L * .26, .0070, 2.6); }
    /* 雲翼：薄鑄片，自雲頭背後展開；天階再疊一層銀翼 */
    const wing = (q, zs, dy, t, f) => { const P = K.outline([[[.0300, .0125], [.0440, .0165], [.0560, .0260], [.0600, .0420], [.0560, .0560]], [[.0560, .0560], [.0670, .0470], [.0720, .0360]], [[.0720, .0360], [.0790, .0410], [.0870, .0430]], [[.0870, .0430], [.0855, .0290], [.0760, .0140], [.0600, .0030], [.0440, -.0030], [.0300, -.0020]]].map((c) => c.map(([x, y]) => [x * q, y * q + dy]))), F = K.field(P), V = K.lines(F, [[[.034, .0040], [.052, .0110], [.0640, .0240], [.0650, .0390]], [[.050, .0050], [.0660, .0150], [.0760, .0290], [.0820, .0385]]].map((c) => K.outline([c]).map(([x, y]) => [x * q, y * q + dy])).map((c) => (c[0][0] > c.at(-1)[0] ? c.reverse() : c)));
      const g = K.relief(P, { sdf: F, h: (x, y, d) => t * (.72 + .28 * Math.min(1, d / .005)) - t * (f === dark ? .26 : .36) * Math.exp(-((V(x, y) / (f === dark ? .0030 : .0025)) ** 2)), edge: t * .40, round: .0022, cell: f === dark ? .0044 : T > 3 ? .0032 : .0023, fin: f }); for (const z of zs) put(K.pair(xfp(g, [0, 0, z])).map((q) => K.boxed(q))); };
    wing(k * (T > 3 ? 1.26 : .94), [0], 0, .0042, metal); if (T > 3) wing(k * .98, [.0036, -.0036], -.0050, .0020, dark); }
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
