// 86-g0-gear-icons.js — 裝備圖像 XX.gearIcons：建立在 XX.itemIcons 的引擎與畫具上（docs/modules/gearicons.md）
// This file: registry by category + index, grade materials, gear painting tools (added to the kit K), element effects, slot plate, cache, tags.
// Painters live in 86-g0s- (twelve samples) and 86-g1- … 86-g6-. No assets, everything is Canvas2D code.
const XX = window.XX; if (!XX || !XX.itemIcons || !XX.itemIcons.engine) return;
const E = XX.itemIcons.engine, D = document, TAU = Math.PI * 2, RAD = Math.PI / 180;
const GD = () => (XX.DB && XX.DB.gear) || { bases: {}, categories: {}, elements: {} }, BASES = GD().bases;
const items = () => (XX.townLife && XX.townLife.items) || {};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

// =====================================================================================================
// 1. materials by grade
// =====================================================================================================
// Metal ramps, five tones: deepest, dark, body, light, glint.
const RAMP = {
  iron: ['#17171b', '#403f43', '#78746f', '#aba6a0', '#e6e0d6'], steel: ['#141a24', '#3c4858', '#8593a5', '#c6d2de', '#ffffff'], bright: ['#182032', '#4c607c', '#9fb4ca', '#e2ecf5', '#ffffff'],
  dark: ['#07090e', '#1d212b', '#3d4452', '#7b879d', '#d8e4f4'], brass: ['#2c1a09', '#6c4818', '#b28636', '#e6c476', '#fff5cc'], bronze: ['#1b150a', '#54431c', '#9a7e3a', '#d8bd72', '#fff2c0'],
  copper: ['#270e08', '#6c2f18', '#b5633b', '#e9a573', '#ffe8d0'], silver: ['#1f212c', '#626777', '#a7aebb', '#e0e5ec', '#ffffff'], gold: ['#371804', '#8a4f10', '#d99a28', '#ffd868', '#fffce4'], redgold: ['#240a1a', '#642e46', '#ab6460', '#eeb680', '#fff2d6']
};
const ELC = { metal: ['#f0c860', '#fff3c4'], wood: ['#5fc070', '#d6ffc8'], water: ['#3f9ae8', '#d0ecff'], fire: ['#f0602c', '#ffd884'], earth: ['#c08a48', '#f4dcae'], ice: ['#86d8f4', '#ffffff'], lightning: ['#9a74f0', '#efe4ff'], wind: ['#74dcb8', '#e4fff4'], poison_yin: ['#8cc83c', '#c89af0'], holy_zen: ['#f2cf74', '#fff8dc'] };
const EL_IDS = Object.keys(ELC);
const CORD = { metal: '#c89a3a', wood: '#3f8a58', water: '#2f6aa8', fire: '#c23a26', earth: '#8a5a2e', ice: '#6ab0d0', lightning: '#6a4ab4', wind: '#3f9a86', poison_yin: '#6a4a86', holy_zen: '#d0a040' };
const GEM = { metal: '#e8b23c', wood: '#3fb06a', water: '#2f82d8', fire: '#e2401e', earth: '#c27a34', ice: '#8adcf6', lightning: '#8a5cf0', wind: '#48c8a4', poison_yin: '#7ab82e', holy_zen: '#f4d06a' };

/** Materials for one grade and its elements. Everything a painter needs to show grade through finish, not colour frames. */
function matOf(K, g, el) {
  const e = el.ids[0], T = (c, k) => e ? K.mix(c, ELC[e][0], k) : c, blade = ['iron', 'steel', 'steel', 'bright', 'bright'][g];
  return {
    g, worn: g === 0, orn: g, blade: K.ramp(blade).map((c, i) => g >= 2 && i > 0 && i < 4 ? T(c, .05 * g) : c),    // blade steel, tinted a little by the element from 玄 up
    trim: K.ramp(['iron', 'brass', 'silver', 'gold', 'gold'][g]), trim2: K.ramp(['iron', 'copper', 'steel', 'redgold', 'silver'][g]),   // fittings, and a second metal beside them
    wrap: ['#8f7450', '#6e4228', '#2f4a63', '#6c2236', '#e9dcc0'][g], cord: e ? CORD[e] : ['#8a6a48', '#a8402e', '#2f6f6a', '#b8332c', '#c23a2c'][g],
    gem: e ? GEM[e] : ['#8a6a50', '#b8482e', '#46b088', '#d0283a', '#5ad0c0'][g], jade: ['#8fa089', '#8dbb96', '#7cc8a2', '#bfe4cc', '#e2f4e4'][g],
    wood: ['#8a6844', '#7a4c2a', '#5c3224', '#4a2020', '#3a1c24'][g], leather: ['#87643f', '#7a4a28', '#5a3426', '#5c2a22', '#4a2230'][g],
    /** Dye: the design's own cloth colour, faded and undyed for 凡, clean for 黃, deep silk from 玄 on. */
    dye: c => g === 0 ? K.mix(K.sat(c, .6), '#a39478', .34) : g === 1 ? K.sat(c, .92) : g === 2 ? c : K.sat(K.lit(c, .06 * (g - 2)), 1.12),
    sheen: [0, .12, .4, .6, .75][g]
  };
}

// =====================================================================================================
// 2. gear tools added to the kit
// =====================================================================================================
function tools(K, o) {
  const g = K.g, R = K.R, al = K.al, mix = K.mix, lit = K.lit, shade = K.shade;
  const fn = v => typeof v === 'function' ? v : () => v;
  /** Five metal tones from a name or a colour. */
  K.ramp = r => Array.isArray(r) ? r : RAMP[r] ? RAMP[r].slice() : [shade(r, .85), shade(r, .5), r, mix(lit(r, .5), '#ffffff', .15), '#ffffff'];
  K.tint = (r, c, t) => K.ramp(r).map((q, i) => i === 4 ? q : mix(q, c, t));

  /** Mirror an absolute SVG path string about x = 50: K.P(K.mir(d)). */
  K.mir = d => d.replace(/(-?\d*\.?\d+)[ ,]+(-?\d*\.?\d+)/g, (m, x, y) => Math.round((100 - x) * 100) / 100 + ' ' + y);

  // ---- axis: a local line on which long things are built; u runs from the root to the tip, v across (− = lit side when it points up right) ----
  /** axis(x0, y0, x1, y1, bend): p(u, v), poly(pts), blob(pts), line(pts), sym(right half), across(u, half, …stops), along(u0, u1, …stops), at(u, v, deg, s, fn). */
  K.axis = (x0, y0, x1, y1, bend) => {
    const len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len, rx = -uy, ry = ux, b = bend || 0, ang = Math.atan2(ux, -uy) / RAD;
    const A = { len, ang, x0, y0 };
    A.p = (u, v) => { const t = u / len, c = b * t * t, s = 2 * b * t / len, q = 1 / Math.hypot(1, s), a = u - v * s * q, d = c + v * q; return [x0 + ux * a + rx * d, y0 + uy * a + ry * d]; };
    A.map = L => L.map(q => A.p(q[0], q[1]));
    A.poly = (L, open) => K.poly(A.map(L), open); A.blob = (L, open) => K.blob(A.map(L), open); A.line = L => K.blob(A.map(L), true);
    /** Mirrored shape from its right half, root to tip: [[u, v ≥ 0], …]. */
    A.sym = (L, smooth) => { const q = L.concat(L.slice().reverse().map(k => [k[0], -k[1]])); return smooth ? A.blob(q) : A.poly(q); };
    A.across = (u, h, ...s) => { const a = A.p(u, -h), c = A.p(u, h); return K.lin(a[0], a[1], c[0], c[1], ...s); };
    A.along = (u0, u1, ...s) => { const a = A.p(u0, 0), c = A.p(u1, 0); return K.lin(a[0], a[1], c[0], c[1], ...s); };
    A.at = (u, v, rot, s, f) => { const q = A.p(u, v), e = A.p(u + 1, v); K.at(q[0], q[1], Math.atan2(e[0] - q[0], q[1] - e[1]) / RAD + (rot || 0), s, f); };
    return A;
  };
  const offs = (pts, d0, d1, n) => { const q = K.curve(pts, n || 24), m = q.length - 1, a = [], b = [], f = fn(d0), h = fn(d1); for (let i = 0; i <= m; i++) { const p = q[Math.max(0, i - 1)], s = q[Math.min(m, i + 1)], l = Math.hypot(s[0] - p[0], s[1] - p[1]) || 1, nx = -(s[1] - p[1]) / l, ny = (s[0] - p[0]) / l, t = i / m; a.push([q[i][0] + nx * f(t), q[i][1] + ny * f(t)]); b.push([q[i][0] + nx * h(t), q[i][1] + ny * h(t)]); } return [a, b]; };
  /** Band between two offsets of a curve (numbers or functions of 0–1; + = right of the direction of travel). */
  K.strip = (pts, d0, d1, n) => { const [a, b] = offs(pts, d0, d1, n); return K.poly(a.concat(b.reverse())); };
  K.offset = (pts, d, n) => offs(pts, d, d, n)[0];

  // ---- metal ----
  /** Polished (or matte) metal over any path: sky, hard dark horizon, ground bounce, rim light. o: a (direction of the light, degrees), matte, bevel, line, in(fn), rot (move the horizon −.3…+.3), flat. */
  K.metal = (p, r, o) => {
    o = o || {}; r = K.ramp(r); const b = p.b, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, a = (o.a == null ? 55 : o.a) * RAD, dx = Math.cos(a), dy = Math.sin(a), h = Math.abs(dx) * (b[2] - b[0]) / 2 + Math.abs(dy) * (b[3] - b[1]) / 2, k = o.rot || 0, s = t => clamp(t + k, .01, .99);
    const m = Math.min(b[2] - b[0], b[3] - b[1]), bv = o.bevel == null ? Math.min(3, m * .16) : o.bevel;
    K.fill(p, o.flat ? r[2] : o.matte ? K.lin(cx - dx * h, cy - dy * h, cx + dx * h, cy + dy * h, 0, r[3], .32, mix(r[2], r[3], .3), .7, mix(r[1], r[2], .4), 1, r[1]) : K.lin(cx - dx * h, cy - dy * h, cx + dx * h, cy + dy * h, 0, r[3], s(.13), r[4], s(.24), r[3], s(.44), r[2], s(.52), r[1], s(.58), mix(r[0], r[1], .5), s(.72), r[2], s(.86), r[3], 1, r[1]));
    g.save(); g.clip(p); if (o.in) { g.save(); o.in(r); g.restore(); }
    if (bv > 0) { g.lineJoin = 'round'; for (const q of [[-1, r[0], .5, 1.5], [-.55, r[0], .45, .8], [1, r[4], .42, 1.3], [.5, r[4], .7, .7]]) { const d = bv * q[0] * .5; g.translate(d * .6, d * .8); g.strokeStyle = al(q[1], q[2]); g.lineWidth = bv * q[3]; g.stroke(p); g.translate(-d * .6, -d * .8); } }
    g.restore(); if (o.line !== 0) K.line(p, al(r[0], .85), o.line || .9);
  };
  /** Round bar along an axis from u0 to u1 (half widths w0, w1). r = ramp or colour. o: grain 'wood' | 'bamboo' | 'lacquer', cap (bulge of the ends), in, line. */
  K.bar = (A, u0, u1, w0, w1, r, o) => {
    o = o || {}; const met = Array.isArray(r) || RAMP[r]; r = K.ramp(r); const c = o.cap == null ? .28 : o.cap, W = Math.max(w0, w1), N = o.w ? 14 : 5, L = [], Q = []; for (let i = 0; i <= N; i++) { const t = i / N, u = u0 + (u1 - u0) * t, w = o.w ? W * o.w(t) : w0 + (w1 - w0) * t; L.push([u, -w]); Q.push([u, w]); }
    const p = A.poly(L.concat([[u1 + w1 * c, -w1 * .5], [u1 + w1 * c, w1 * .5]], Q.reverse(), [[u0 - w0 * c, w0 * .5], [u0 - w0 * c, -w0 * .5]]));
    K.fill(p, A.across((u0 + u1) / 2, W, ...(met ? [0, r[2], .14, r[3], .27, r[4], .38, r[3], .52, r[2], .7, r[0], .84, r[1], .94, r[2], 1, r[1]] : [0, r[2], .2, r[3], .32, mix(r[3], r[4], o.grain === 'lacquer' ? .75 : .3), .44, r[2], .74, r[1], .9, mix(r[0], r[1], .5), 1, mix(r[1], r[2], .4)])));
    if (o.grain === 'wood') K.clip(p, () => { for (let i = 0; i < 6; i++) { const v = K.rr(-W * .85, W * .85); K.line(A.line([[u0, v], [(u0 * 2 + u1) / 3, v + K.rr(-.5, .5)], [u1, v + K.rr(-.4, .4)]]), al(i % 2 ? r[0] : r[3], .32), .5); } });
    if (o.grain === 'bamboo') for (let u = u0 + (o.step || 11); u < u1 - 3; u += o.step || 11) { K.line(A.line([[u, -W * 1.08], [u + W * .3, 0], [u, W * 1.08]]), r[0], 1.1); K.line(A.line([[u + 1, -W], [u + 1 + W * .3, 0], [u + 1, W]]), al(r[4], .7), .7); }
    if (o.in) K.clip(p, () => o.in(r)); if (o.line !== 0) K.line(p, al(r[0], .8), .9); return p;
  };
  /** Collar on a bar: raised rings of metal, height h along the axis. */
  K.collar = (A, u, w, h, r, o) => { const n = (o && o.n) || 1; for (let i = 0; i < n; i++) K.bar(A, u + h * i / n, u + h * (i + .86) / n, w * (n > 1 && i % 2 ? .86 : 1), w * (n > 1 && i % 2 ? .86 : 1), r, { w: t => .9 + .1 * Math.sin(Math.PI * t), line: .8 }); };

  // ---- blades ----
  /**
   * Blade along an axis. o: u0, u1, w (half width), tip (length of the point), kind 'sword' (two edges, ridge) | 'sabre' (edge on +v) , l(u), r(u) = own outlines in design units (l negative),
   * ramp, mid (ridge −1…1), bev (width of the ground edge 0–1), fuller [u0, u1, half width, v] or false, damask, inlay (0–1 length of the gold work), light (colour of the inner light), nicks, glint.
   * Defaults follow the grade: 凡 rust, nicks · 黃 clean · 玄 folded steel pattern · 地 gold inlay and inner light · 天 all of it, brighter.
   */
  K.blade = (A, q) => {
    const M = o.mat, G = M.g, sab = q.kind === 'sabre', u0 = q.u0, u1 = q.u1, w = q.w, tp = q.tip == null ? w * 2.6 : q.tip, r = K.ramp(q.ramp || M.blade), N = 30, mid = q.mid == null ? 0 : q.mid;
    const lf = q.l || (sab ? u => -w * (u > u1 - tp ? 1 - .0 * (u - u1 + tp) : 1) * .55 : u => -w * (u > u1 - tp ? Math.pow(Math.max(0, (u1 - u) / tp), .72) : 1));
    const rf = q.r || (sab ? u => { const t = (u - u1 + tp) / tp; return t > 0 ? w * (.55 + .45 - 1.55 * Math.pow(t, 2.1)) * 1 : w * (.8 + .2 * (u - u0) / (u1 - tp - u0)); } : u => -lf(u));
    const L = [], Q = [], us = []; for (let i = 0; i <= N; i++) { const t = i / N, u = u0 + (u1 - u0) * (1 - Math.pow(1 - t, 1.35)); us.push(u); L.push([u, lf(u)]); Q.push([u, rf(u)]); }
    const v = (i, f) => { const a = L[i][1], b = Q[i][1], m = (a + b) / 2 + (b - a) / 2 * mid; return f < 0 ? m + (m - a) * f : m + (b - m) * f; };
    const band = (a, b) => A.poly(us.map((u, i) => [u, v(i, a)]).concat(us.map((u, i) => [u, v(i, b)]).reverse())), P = A.poly(L.concat(Q.slice().reverse())), bv = q.bev == null ? (sab ? .5 : .3) : q.bev, dull = M.worn ? .35 : 0, k = i => dull ? mix(r[i], r[2], dull) : r[i];
    const al2 = (...s) => A.along(u0, u1, ...s), ln = (f, c, lw, a, b) => K.line(K.poly(us.map((u, i) => [u, i]).filter(e => e[0] >= u0 + (u1 - u0) * (a || 0) && e[0] <= u0 + (u1 - u0) * (b || 1)).map(e => A.p(e[0], v(e[1], f))), true), c, lw);
    K.fill(P, r[2]); g.save(); g.clip(P);
    if (sab) {                                                          // flat with a broad sky reflection, ground edge on the far side
      K.fill(band(-1, bv), al2(0, k(2), .12, k(3), .3, k(4), .42, k(3), .56, k(2), .68, k(3), .86, k(4), 1, k(3)));
      K.fill(band(-1, bv), A.across((u0 + u1) / 2, w, 0, al(r[4], .55), .22, al(r[3], .2), .5, al(r[1], .15), .74, al(r[1], .6), 1, al(r[1], .3)));
      K.fill(band(bv, 1), al2(0, k(3), .2, k(4), .5, k(3), .62, k(2), .8, k(4), 1, k(4)));
    } else {
      K.fill(band(-1, 0), al2(0, k(2), .1, k(3), .26, k(4), .4, k(3), .55, k(2), .66, k(3), .84, k(4), 1, k(3)));
      K.fill(band(0, 1), al2(0, r[0], .14, k(1), .34, r[0], .5, k(1), .62, k(2), .74, k(1), 1, k(2)));
      K.fill(band(-1, -1 + bv), al2(0, k(3), .3, k(4), .6, k(3), 1, k(4))); K.fill(band(1 - bv, 1), al2(0, k(2), .3, k(3), .5, k(2), .8, k(3), 1, k(4)));
    }
    if (G >= 2 && q.damask !== 0) { g.strokeStyle = al(r[4], .2); g.lineWidth = .5; g.beginPath(); for (let u = u0 + 2, j = 0; u < u1; u += K.rr(1.5, 2.8), j++) { const s = K.rr(-2.6, 2.6), W = w * 1.1, a = A.p(u, -W), b = A.p(u + s + 2.4, -W * .3), c = A.p(u - s, W * .3), d = A.p(u + 1.6, W); g.moveTo(a[0], a[1]); g.bezierCurveTo(b[0], b[1], c[0], c[1], d[0], d[1]); } g.stroke(); }
    if (q.in) { g.save(); q.in({ v, us, band, line: ln, r }); g.restore(); }
    if (q.fuller !== false) { const F = q.fuller || [u0 + 1, u0 + (u1 - u0) * .72, w * .13, sab ? -w * .12 : 0]; for (const f of Array.isArray(F[0]) ? F : [F]) { const a = [[f[0], f[3] || 0], [f[1], f[3] || 0]], p = c => A.line(a.map(e => [e[0], e[1] + c])); K.line(p(0), al(mix(r[0], r[1], .3), .95), f[2] * 2.2); K.line(p(f[2] * .8), al(r[4], .8), f[2] * .6); K.line(p(-f[2] * 1.1), al(r[0], .5), f[2] * .4); if (G >= 3 && q.light !== 0) { const c = q.light || o.el.glow; K.line(p(0), al(c, .35), f[2] * 4); K.beam(p(0), c, f[2] * .8); } } }
    if (G >= 3 && q.inlay !== 0) { const n = Math.max(2, Math.round((u1 - u0) * (q.inlay || .34) / (w * .8))), sz = w * .92, st = w * .8; for (const s of [-1, 1]) { K.relief(A.line([[u0 + 1, s * w * .3], [u0 + 1 + n * st, s * w * .3], [u0 + 1 + (n + .9) * st, s * w * .56]]), M.trim, Math.max(.7, w * .09)); for (let i = 0; i < n; i++) A.at(u0 + 1.5 + i * st, s * w * .32, 0, 1, () => K.scroll(0, 0, sz * (1 - i * .07), s * 24, M.trim, Math.max(.7, w * .1), s)); } }
    if (M.worn && q.rust !== 0) { for (let i = 0; i < 7; i++) { const e = A.p(K.rr(u0, u1 - tp), K.rr(-w, w)); K.soft(e[0], e[1], K.rr(2, 5.5), i % 3 ? '#8a4a26' : '#2c2624', .42); } for (let i = 0; i < 6; i++) { const u = K.rr(u0, u1 - tp), e = K.rr(-w * .7, w * .5); K.line(A.line([[u, e], [u + K.rr(3, 8), e + K.rr(-1, 1.5)]]), al(i % 2 ? r[4] : r[0], .5), .4); } }
    if (q.glint !== 0 && !M.worn) for (const t of q.glint || [.38, .78]) { const u = u0 + (u1 - u0) * t, h = w * 1.15; K.fill(A.poly([[u, -h], [u + w * .55, -h], [u - w * .25, 0], [u - w * .8, 0]]), al('#ffffff', .4 + .1 * G)); }
    g.restore();
    if (!sab) { const F = q.fuller === false ? 0 : ((q.fuller && !Array.isArray(q.fuller[0]) ? q.fuller[1] : u0 + (u1 - u0) * .72) - u0) / (u1 - u0); ln(0, al(r[4], .85), .8, F, .985); } else ln(bv, al(r[4], .7), .55);
    K.line(P, al(r[0], .8), .8); ln(-.95, al(r[4], M.worn ? .6 : .95), sab ? 1 : .8); ln(.95, al(r[4], M.worn ? .4 : .85), sab ? 1.1 : .5);
    if (M.worn && q.nicks !== 0) { g.save(); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 3; i++) { const u = u0 + (u1 - tp - u0) * (.3 + .25 * i + R() * .1), e = rf(u) + .4; g.fill(A.poly([[u - 1, e], [u, e - w * .22], [u + 1.4, e]])); } g.restore(); }
    return P;
  };

  // ---- hilt and shaft parts ----
  /** Wrapped grip. o.kind: 'coil' (cord), 'cross' (silk over ray skin), 'leather', 'plain'. */
  K.grip = (A, u0, u1, w, q) => {
    q = q || {}; const c = q.c || o.mat.wrap, kd = q.kind || ['coil', 'leather', 'cross', 'cross', 'cross'][o.mat.g];
    K.bar(A, u0, u1, w, w, kd === 'cross' ? '#d9d0bc' : c, { w: q.w || (t => .92 + .1 * Math.sin(Math.PI * t)), cap: .2, in() {
      const st = kd === 'cross' ? w * 1.35 : kd === 'leather' ? 3.4 : 2.1, sl = kd === 'cross' ? w * 1.1 : .9;
      if (kd === 'plain') return; for (let u = u0 - w; u < u1 + w; u += st) for (const s of kd === 'cross' ? [1, -1] : [1]) { const e = f => A.line([[u - sl * s + f, -w * 1.1], [u + f, 0], [u + sl * s + f, w * 1.1]]); K.line(e(.35), al(shade(c, .85), .75), kd === 'cross' ? 2.1 : 1); if (kd === 'cross') { K.line(e(0), c, 1.7); K.line(e(-.35), al(lit(c, .55), .6), .5); } else K.line(e(-.7), al(lit(c, .6), .5), .7); }
      const f = A.across((u0 + u1) / 2, w, 0, al('#ffffff', .1), .3, al('#ffffff', .22), .55, al('#140c1e', 0), 1, al('#140c1e', .55)); K.fill(A.poly([[u0 - 2, -w * 1.2], [u1 + 2, -w * 1.2], [u1 + 2, w * 1.2], [u0 - 2, w * 1.2]]), f);
    } });
  };
  /** Guard from its right half in axis units relative to u ([[du, v], …], root to tip), mirrored. */
  K.guard = (A, u, half, r, q) => { const p = A.sym(half.map(e => [u + e[0], e[1]]), !(q && q.hard)); K.metal(p, r || o.mat.trim, Object.assign({ matte: o.mat.worn, bevel: 2 }, q)); return p; };
  /** Cabochon in a metal setting. */
  K.stud = (x, y, r, c, rp, q) => { q = q || {}; rp = K.ramp(rp || o.mat.trim); if (rp && q.rim !== 0) { const p = K.ell(x, y, r * 1.36); K.metal(p, rp, { bevel: r * .3, line: .8 }); } K.ball(x, y, r, c, { sss: lit(c, .6), gloss: 1, line: .8 }); };
  /** Horse-hair tuft or plume: strands leave (x, y) toward a (degrees from up), bent by gravity. o: spread, n, band (ramp of the collar). */
  K.tuft = (x, y, a, len, w, c, q) => {
    q = q || {}; const n = q.n || 60, sp = q.spread || 34, gr = q.grav == null ? .35 : q.grav, ca = Math.cos(a * RAD), sa = Math.sin(a * RAD), P = [], hair = (t, l) => { const d = (a + t * sp) * RAD, bx = x + ca * t * w * .5, by = y + sa * t * w * .5, m = (a + t * sp * 1.5) * RAD; return [bx, by, bx + Math.sin(m) * l * .5, by - Math.cos(m) * l * .5, bx + Math.sin(d) * l, by - Math.cos(d) * l + gr * l, t]; };
    const lock = (e, h) => K.lock(...e.slice(0, 6), h);
    for (let i = 0; i < 13; i++) K.fill(lock(hair((i / 12 - .5) * 2, len * K.rr(.8, .96)), len * .11), shade(c, .55));
    for (let i = 0; i < n; i++) { const t = K.rr(-1, 1); P.push(hair(t, len * K.rr(.6, 1.02) * (1 - .14 * t * t))); }
    P.forEach((e, i) => { const k = (-.7 * (e[4] - x) - .5 * (e[5] - y)) / len * .8 + (i / n - .5) * .9 + K.rr(-.25, .25); K.fill(lock(e, len * K.rr(.018, .042)), k > 0 ? lit(c, k * .6) : shade(c, -k * .6)); });
  };
  /** Silk ribbon through points, light changing with its turns. w = width (number or function of 0–1). o: tail (swallow end), edge (colour of the border). */
  K.ribbon = (pts, w, c, q) => {
    q = q || {}; const n = q.n || 22, f = fn(w), C = K.curve(pts, n), [a, b] = offs(pts, t => -f(t) / 2, t => f(t) / 2, n), ol = a.concat(b.slice().reverse()); if (q.tail !== 0) { const e = C[n], d = C[n - 1], l = Math.hypot(e[0] - d[0], e[1] - d[1]) || 1, k = f(1) * .7; ol.splice(n + 1, 0, [e[0] - (e[0] - d[0]) / l * k, e[1] - (e[1] - d[1]) / l * k]); }
    const p = K.poly(ol); K.line(p, al(shade(c, .8), .75), 1); K.fill(p, c); g.save(); g.clip(p);
    for (let i = 0; i < n; i++) { const dx = C[i + 1][0] - C[i][0], dy = C[i + 1][1] - C[i][1], l = Math.hypot(dx, dy) || 1, v = (-.55 * dy / l + .5 * dx / l) * Math.sin(i / n * Math.PI * (q.turns || 3) + (q.ph || 0)) * .9; const s = K.poly([a[i], a[i + 1], b[i + 1], b[i]]); const k = v > 0 ? lit(c, v * .7) : shade(c, -v * .75); K.fill(s, k); K.line(s, k, .4); }
    K.line(K.poly(a, true), al(lit(c, .7), .6), .8); if (q.edge) { for (const e of [.36, -.36]) K.line(K.poly(offs(pts, t => f(t) * e, 0, n)[0], true), q.edge, f(.5) * .1); } g.restore();
  };
  /** Hanging ornament for hilts and pendants: cord, knot, bead, tassel, straight down from (x, y). */
  K.pendant = (x, y, len, q) => { q = q || {}; const c = q.c || o.mat.cord, G = o.mat.g, s = q.s || 1, sw = q.sway || 0; K.line(K.P(`M${x} ${y} Q${x + sw * .2} ${y + len * .25} ${x + sw * .5} ${y + len * .42}`), shade(c, .5), 2 * s); K.line(K.P(`M${x} ${y} Q${x + sw * .2} ${y + len * .25} ${x + sw * .5} ${y + len * .42}`), lit(c, .2), 1.1 * s); const X = x + sw * .5, Y = y + len * .42; if (G >= 2) K.knot(X, Y - 4 * s, 3.4 * s, c); if (G >= 1) K.stud(X, Y + 2 * s, 2.5 * s, G >= 2 ? o.mat.jade : o.mat.gem, null, { rim: 0 }); K.tassel(X, Y + 4.5 * s, len * .5, 7 * s, c); if (G >= 1) K.metal(K.rrect(X - 2.6 * s, Y + 5 * s, 5.2 * s, 2.6 * s, 1), o.mat.trim, { bevel: .8, line: .6 }); };
  /** Endless knot (盤長結): woven diamond with loops at the sides and corners. */
  K.knot = (x, y, r, c) => {
    const L = [], d = r * .62; for (const s of [-1, 1]) { L.push(K.ell(x + s * r * .92, y, r * .36, r * .27), K.ell(x + s * r * .55, y - r * .6, r * .24, r * .24), K.ell(x + s * r * .55, y + r * .6, r * .24, r * .24)); } L.push(K.ell(x, y - r * .95, r * .26, r * .36));
    for (const [lw, k] of [[r * .4, shade(c, .78)], [r * .24, c], [r * .08, lit(c, .6)]]) for (const p of L) K.line(p, k, lw);
    const D0 = K.poly([[x, y - r * .86], [x + r * .86, y], [x, y + r * .86], [x - r * .86, y]]); K.fill(D0, shade(c, .5)); K.line(D0, shade(c, .8), r * .1);
    for (let i = -1; i <= 1; i++) for (const s of [1, -1]) { const o1 = i * d * .72, p = K.poly([[x + o1 - s * d * .5, y - o1 * s - d * .5 + 0], [x + o1 + s * d * .5, y - o1 * s + d * .5]].map(e => [e[0], e[1]]), true); K.line(p, shade(c, .6), r * .32); K.line(p, lit(c, s > 0 ? .22 : .08), r * .2); }
  };

  // ---- ornament ----
  /** Raised or inlaid line: dark below, light above. r = ramp or colour. */
  K.relief = (p, r, w) => { r = K.ramp(r); g.translate(w * .3, w * .36); K.line(p, al(r[0], .8), w * 1.25); g.translate(-w * .3, -w * .36); K.line(p, r[2], w); g.translate(-w * .16, -w * .2); K.line(p, r[3], w * .42); g.translate(w * .16, w * .2); };
  /** Cut line: light below, dark above. */
  K.engrave = (p, c, w) => { g.translate(w * .4, w * .5); K.line(p, al(lit(c, .65), .65), w * .8); g.translate(-w * .4, -w * .5); K.line(p, al(shade(c, .75), .85), w); };
  /** Scrolling tendril (卷草), root (x, y), size s, turned rot degrees, flip −1 mirrors it. */
  K.scroll = (x, y, s, rot, r, w, flip) => { const f = flip || 1, k = s / 10, a = rot * RAD, T = (u, v) => { u *= f * k; v *= k; return [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]; }, L = []; for (let i = 0; i <= 15; i++) { const t = i / 15, q = 4.4 * (1 - t * .85), b = Math.PI + t * 7.2; L.push(T(4.6 + Math.cos(b) * q, -5.4 + Math.sin(b) * q)); } K.relief(K.blob([T(0, 0), T(-.2, -2.6)].concat(L), true), r, w || 1.2); K.relief(K.blob([T(0, -1), T(-2.6, -2.8), T(-2.4, -5.6)], true), r, (w || 1.2) * .8); };
  /** Gold filigree filling a path: scrolls on both sides of its middle line plus a beaded edge. n = scrolls per side. */
  K.filigree = (p, r, q) => { q = q || {}; const b = p.b, w = b[2] - b[0], h = b[3] - b[1], n = q.n || Math.max(1, Math.round(h / (w * .5))), s = Math.min(w * .5, h / n) * .95, cx = (b[0] + b[2]) / 2; K.clip(p, () => { for (let i = 0; i < n; i++) for (const f of [1, -1]) K.scroll(cx + f * w * .04, b[3] - h * i / n - s * .1, s, 0, r, q.w || 1.1, f); }); };
  /** Square spirals (回紋) along a curve, unit size s. */
  K.meander = (pts, s, c, w) => { const q = K.curve(pts, 60); let d = 0, nx = s * .8; g.strokeStyle = c; g.lineWidth = w || s * .16; g.lineCap = 'butt'; g.lineJoin = 'miter'; for (let i = 1; i < q.length; i++) { const l = Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); d += l; if (d >= nx) { nx += s * 1.5; const a = Math.atan2(q[i][1] - q[i - 1][1], q[i][0] - q[i - 1][0]), C = Math.cos(a) * s * .5, S = Math.sin(a) * s * .5; g.beginPath(); for (const e of [[-1.4, 1], [-1, 1], [-1, -1], [1, -1], [1, .55], [-.35, .55], [-.35, -.3], [.4, -.3]]) g.lineTo(q[i][0] + e[0] * C - e[1] * S, q[i][1] + e[0] * S + e[1] * C); g.stroke(); } } };
  /** Beads or studs evenly along a curve. */
  K.beads = (pts, n, r, c, q) => { const L = K.curve(pts, n - 1); for (const e of L) q && q.flat ? K.bit(e[0], e[1] + r, 0, r * 2, r * 2, c) : K.ball(e[0], e[1], r, c, { gloss: 1, line: .7 }); };
  /** Jade: light sinks in and comes out on the far side. o: in, line, bevel. */
  K.jade = (p, c, q) => { q = q || {}; const b = p.b, w = b[2] - b[0], h = b[3] - b[1], m = Math.min(w, h); K.solid(p, c, { mat: 'jade', bevel: q.bevel == null ? Math.min(5, m * .18) : q.bevel, line: q.line, in() { K.soft(b[0] + w * .72, b[1] + h * .78, m * .7, lit(c, .9), .75); if (q.in) q.in(); } }); K.clip(p, () => { g.translate(1.1, 1.3); K.line(p, al('#ffffff', .62), .9); g.translate(-1.1, -1.3); }); };

  // ---- cloth, leather, fur ----
  /** Creases inside a cloth: [x0, y0, cx, cy, x1, y1, width]; each is a tapered shadow with a lit ridge beside it. */
  K.crease = (L, c, k) => { for (const e of L) { const w = (e[6] || 3) * (k || 1); for (const s of [1, -1]) { const d = s > 0 ? 0 : -w * .75, p = new Path2D(); p.moveTo(e[0] + d, e[1]); p.quadraticCurveTo(e[2] + d - w * .5, e[3], e[4] + d, e[5]); p.quadraticCurveTo(e[2] + d + w * .5, e[3], e[0] + d, e[1]); g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = s > 0 ? al(shade(c, .72), .26) : al(lit(c, .75), .2); g.lineWidth = w * .6; g.stroke(p); g.lineWidth = w * .2; g.stroke(p); g.fill(p); } } };
  /** Woven pattern inside the current clip. kind: cloud lotus coin diamond wave crane stripe. s = repeat. */
  K.brocade = (b, kind, c, s, a) => {
    g.save(); g.strokeStyle = g.fillStyle = al(c, a == null ? .5 : a); g.lineWidth = Math.max(.5, s * .075); g.lineCap = 'round'; let j = 0; for (let y = b[1]; y < b[3] + s; y += s * .86, j++) for (let x = b[0] + (j % 2 ? s / 2 : 0); x < b[2] + s; x += s) { const q = s * .3; g.beginPath();
      if (kind === 'cloud') { g.arc(x - q * .5, y, q * .5, Math.PI * .7, Math.PI * 2); g.arc(x + q * .5, y - q * .1, q * .55, Math.PI, Math.PI * 2.4); g.moveTo(x - q * 1.3, y + q * .6); g.quadraticCurveTo(x, y + q * .2, x + q * 1.4, y + q * .7); } else if (kind === 'lotus') for (let i = -2; i <= 2; i++) { const t = i * .5; g.moveTo(x, y + q * .7); g.quadraticCurveTo(x + Math.sin(t - .3) * q * 1.2, y - Math.cos(t) * q * .3, x + Math.sin(t) * q, y + q * .6 - Math.cos(t) * q * 1.4); g.quadraticCurveTo(x + Math.sin(t + .3) * q * 1.2, y - Math.cos(t) * q * .3, x, y + q * .7); } else if (kind === 'coin') { g.arc(x, y, q, 0, TAU); g.rect(x - q * .32, y - q * .32, q * .64, q * .64); } else if (kind === 'wave') for (const k of [1, .62, .28]) { g.moveTo(x + q * 1.5 * k, y); g.arc(x, y, q * 1.5 * k, 0, Math.PI, true); } else if (kind === 'crane') { g.moveTo(x - q * 1.3, y - q * .5); g.quadraticCurveTo(x - q * .4, y - q * .6, x, y); g.quadraticCurveTo(x + q * .5, y - q, x + q * 1.3, y - q * .8); g.moveTo(x - q * .1, y - q * .2); g.lineTo(x + q * .1, y + q * .9); } else if (kind === 'stripe') { g.moveTo(x, y - s * .5); g.lineTo(x, y + s * .5); } else { g.moveTo(x, y - q); g.lineTo(x + q, y); g.lineTo(x, y + q); g.lineTo(x - q, y); g.closePath(); } g.stroke(); } g.restore();
  };
  /** Cloth panel. o: folds (list for crease), brocade [kind, colour, size, alpha], silk 0–1 (default by grade), a (light direction), bevel, line, in. The colour should come from o.mat.dye(). */
  K.cloth = (p, c, q) => {
    q = q || {}; const b = p.b, w = b[2] - b[0], h = b[3] - b[1], G = o.mat.g, sh = q.silk == null ? o.mat.sheen : q.silk;
    K.solid(p, c, { bevel: q.bevel == null ? Math.min(5, Math.min(w, h) * .16) : q.bevel, hi: lit(c, .26), lo: shade(c, .42), line: q.line, in() {
      if (G === 0) { g.lineWidth = .35; for (const s of [0, 1]) { g.strokeStyle = al(s ? lit(c, .5) : shade(c, .6), .3); g.beginPath(); for (let i = s; i < (s ? h : w); i += 1.9) { s ? (g.moveTo(b[0], b[1] + i), g.lineTo(b[2], b[1] + i)) : (g.moveTo(b[0] + i, b[1]), g.lineTo(b[0] + i, b[3])); } g.stroke(); } }
      if (q.brocade) K.brocade(b, ...q.brocade); if (q.in) q.in(); if (q.folds) K.crease(q.folds, c); if (sh && q.folds) for (const e of q.folds) { const d = (e[6] || 3) * 1.25; g.strokeStyle = al(mix(lit(c, .8), '#ffffff', .4), sh * .42); g.lineCap = 'round'; for (const lw of [1.5, .6]) { g.lineWidth = lw; g.beginPath(); g.moveTo(e[0] - d, e[1]); g.quadraticCurveTo(e[2] - d, e[3], e[4] - d, e[5]); g.stroke(); } }
    } });
  };
  /** Trim band laid along a curve; w wide to the right of the direction of travel. o: edge (ramp or colour of the piping), pat 'meander' | 'beads' | 'none' (default by grade). */
  K.hem = (pts, w, c, q) => {
    q = q || {}; const G = o.mat.g, p = K.strip(pts, 0, w), sg = w < 0 ? -1 : 1, ed = K.ramp(q.edge || o.mat.trim), pt = q.pat || ['none', 'none', 'meander', 'meander', 'beads'][G]; const mid = K.offset(pts, w / 2); w *= sg; K.solid(p, c, { bevel: Math.min(2, w * .3), line: .8 });
    if (G === 0) { g.setLineDash([1.4, 1.2]); K.line(K.poly(mid, true), al(lit(c, .6), .7), .6, 'butt'); g.setLineDash([]); } else for (const f of w > 3.4 ? [.12, .88] : [.12]) K.line(K.poly(K.offset(pts, w * f * sg), true), ed[f < .5 ? 3 : 2], Math.max(.55, w * .1));
    if (pt === 'meander') K.meander(mid, w * .46, ed[3], Math.max(.5, w * .085)); else if (pt === 'beads') { K.relief(K.poly(mid, true), ed, w * .2); const L = K.curve(mid, Math.max(3, Math.round(q.n || 9))); for (const e of L.slice(1, -1)) K.ball(e[0], e[1], w * .2, '#fff6e4', { gloss: .8, line: .5 }); }
  };
  /** Leather: broad soft shine, grain, optional stitching paths. */
  K.leather = (p, c, q) => { q = q || {}; const b = p.b, w = b[2] - b[0], h = b[3] - b[1]; K.solid(p, c, { bevel: q.bevel == null ? 4 : q.bevel, hi: lit(c, .3), lo: shade(c, .55), line: q.line, in() { if (q.in) q.in(); for (let i = 0; i < 36; i++) { g.fillStyle = al(i % 2 ? shade(c, .6) : lit(c, .5), .2); g.fillRect(K.rr(b[0], b[2]), K.rr(b[1], b[3]), K.rr(.4, 1.3), K.rr(.3, .8)); } if (q.folds) K.crease(q.folds, c); K.soft(b[0] + w * .3, b[1] + h * .3, Math.min(w, h) * .5, lit(c, .8), .3 + .1 * o.mat.g); } }); for (const s of q.stitch || []) K.stitch(s, q.thread || lit(c, .6)); };
  K.stitch = (p, c) => { g.save(); g.setLineDash([1.7, 1.3]); K.line(p, al(shade(c, .8), .6), 1.3, 'butt'); K.line(p, c, .7, 'butt'); g.restore(); };
  /** Fur along a curve (collar, cuff, hem): tufts to both sides of the line, w wide. */
  K.furTrim = (pts, w, c, q) => {
    q = q || {}; const n = q.n || 40, C = K.curve(pts, n), P = K.strip(pts, -w * .36, w * .36), L = []; K.line(P, shade(c, .75), w * .12); K.fill(P, shade(c, .22));
    for (let k = 0; k < 4; k++) for (let i = 0; i <= n; i++) { const a = C[Math.max(0, i - 1)], b = C[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, s = (i + k) % 2 ? 1 : -1, r0 = k * .1 - .05, e = (.62 - k * .1) * K.rr(.8, 1.15), f = K.rr(.1, .5) * w * .5, x = C[i][0] + nx * w * r0 * s, y = C[i][1] + ny * w * r0 * s, X = C[i][0] + nx * w * e * s + (b[0] - a[0]) / l * f, Y = C[i][1] + ny * w * e * s + (b[1] - a[1]) / l * f; L.push([k, x, y, X, Y, s * (nx * -.6 + ny * -.8)]); }
    for (let i = 0; i < n * 1.6; i++) { const j = K.rr(0, n - 3) | 0, a = C[j], b = C[j + 3], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, o0 = K.rr(-.2, .2) * w, o1 = o0 + K.rr(-.16, .16) * w, m = w * .5 / l; L.push([1.5, a[0] + nx * o0, a[1] + ny * o0, a[0] + nx * o1 + (b[0] - a[0]) * m, a[1] + ny * o1 + (b[1] - a[1]) * m, (nx * -.6 + ny * -.8) * o0 / w * 3]); }
    for (const pass of [0, 1]) for (const e of L) { if (!pass && e[0]) continue; const p = K.lock(e[1], e[2], (e[1] + e[3]) / 2, (e[2] + e[4]) / 2, e[3], e[4], w * .1); if (!pass) K.line(p, shade(c, .8), 1.6); else { const v = e[5] * .5 + e[0] * .13 + K.rr(-.18, .12); K.fill(p, v > 0 ? lit(c, Math.min(.85, v)) : shade(c, -v * .7)); } }
  };
  /** One tapered lock of hair (path) from (x0, y0) through (x1, y1) to the point (x2, y2), h = half width. */
  K.lock = (x0, y0, x1, y1, x2, y2, h) => { const l = Math.hypot(x2 - x0, y2 - y0) || 1, nx = -(y2 - y0) / l * h, ny = (x2 - x0) / l * h, p = new Path2D(); p.moveTo(x0 - nx * .6, y0 - ny * .6); p.quadraticCurveTo(x1 - nx * 1.3, y1 - ny * 1.3, x2, y2); p.quadraticCurveTo(x1 + nx * 1.3, y1 + ny * 1.3, x0 + nx * .6, y0 + ny * .6); p.closePath(); return p; };
  /** Long hair or mane: overlapping locks from points along a curve, each toward dir (degrees from up, or function of 0–1). */
  K.locks = (pts, n, len, w, dir, c, q) => {
    q = q || {}; const C = K.curve(pts, n), D2 = fn(dir), L2 = fn(len), bn = (q.bend == null ? 30 : q.bend);
    for (let i = 0; i <= n; i++) { const t = i / n, a = D2(t) + K.rr(-6, 6), l = L2(t) * K.rr(.85, 1.1), x = C[i][0], y = C[i][1], r0 = (a - bn * .3) * RAD, r1 = (a + bn * .6) * RAD, mx = x + Math.sin(r0) * l * .5, my = y - Math.cos(r0) * l * .5, X = mx + Math.sin(r1) * l * .5, Y = my - Math.cos(r1) * l * .5, k = i % 2 ? c : lit(c, .14), p = K.lock(x, y, mx, my, X, Y, w * .5); K.line(p, al(shade(c, .8), .8), 1.1); K.fill(p, K.lin(x, y, X, Y, 0, shade(k, .3), .4, k, 1, q.tip || shade(k, .1)));
      for (let j = 0; j < 5; j++) { const f = (j / 4 - .5) * w * .75, u = Math.cos(a * RAD) * f, v = Math.sin(a * RAD) * f, h = new Path2D(); h.moveTo(x + u * .5, y + v * .5); h.quadraticCurveTo(mx + u, my + v, X - (X - mx) * .12 * Math.abs(j - 2), Y - (Y - my) * .12 * Math.abs(j - 2)); K.line(h, al(j < 2 ? lit(c, .7) : shade(c, .6), j < 2 ? .55 : .4), .55); } }
  };
  /** Armour surface inside the current clip. kind: lamellar scale shanwen ring. s = unit, r = ramp. */
  K.armor = (b, kind, s, r, q) => {
    r = K.ramp(r); if (kind === 'scale') return K.scales(b, s, r[2], q); let j = 0; const dy = kind === 'lamellar' ? s * 1.25 : s * (kind === 'ring' ? .62 : .8);
    for (let y = b[1]; y < b[3] + s; y += dy, j++) for (let x = b[0] - (j % 2 ? s / 2 : 0); x < b[2] + s; x += s) { const t = clamp(((x - b[0]) / (b[2] - b[0]) + (y - b[1]) / (b[3] - b[1])) * .5, 0, 1), up = t < .5 ? mix(r[2], r[3], 1 - t * 2) : mix(r[2], r[1], t * 2 - 1);
      if (kind === 'ring') { g.lineWidth = s * .2; g.strokeStyle = r[0]; g.beginPath(); g.arc(x + .3, y + .4, s * .4, 0, TAU); g.stroke(); g.lineWidth = s * .13; g.strokeStyle = up; g.beginPath(); g.arc(x, y, s * .4, 0, TAU); g.stroke(); g.strokeStyle = al(r[4], .8 * (1 - t)); g.lineWidth = s * .08; g.beginPath(); g.arc(x, y, s * .42, 3.4, 4.9); g.stroke(); continue; }
      g.fillStyle = K.lin(x - s * .4, y - s * .5, x + s * .4, y + s * .7, 0, mix(up, r[4], .45), .35, up, 1, mix(up, r[0], .6)); g.beginPath(); if (kind === 'lamellar') { g.moveTo(x - s * .48, y - s * .6); g.lineTo(x + s * .48, y - s * .6); g.lineTo(x + s * .48, y + s * .45); g.quadraticCurveTo(x, y + s * .85, x - s * .48, y + s * .45); } else for (let i = 0; i < 3; i++) { const a = i * TAU / 3 - Math.PI / 2, P = (d, k) => [x + Math.cos(a + d) * s * k, y + Math.sin(a + d) * s * k], c = P(-1.05, .25), e = P(-.42, .64), h = P(.42, .64), l = P(1.05, .25); g.lineTo(c[0], c[1]); g.lineTo(e[0], e[1]); g.lineTo(h[0], h[1]); g.lineTo(l[0], l[1]); } g.closePath(); g.fill(); g.strokeStyle = al(r[0], .8); g.lineWidth = s * .1; g.stroke(); if (kind === 'lamellar') { g.fillStyle = al(o.mat.cord, .95); g.fillRect(x - s * .1, y - s * .32, s * .2, s * .34); } }
  };
  /** Animal eye: r = radius, look −1…1. Dark rim, iris with a lit lower half, one clear highlight. */
  K.eye = (x, y, r, c, q) => { q = q || {}; g.save(); g.translate(x, y); g.rotate((q.rot || 0) * RAD); const p = K.P(`M${-r * 1.35} ${r * .1} Q${-r * .3} ${-r * 1.15} ${r * 1.3} ${-r * .1} Q${r * .2} ${r * 1.05} ${-r * 1.35} ${r * .1}Z`); K.line(p, '#1a1014', r * .42); K.fill(p, q.white || '#f2e8d8'); K.clip(p, () => { const l = (q.look || 0) * r * .4; K.fill(K.ell(l, -r * .03, r * .82), K.lin(0, -r, 0, r, 0, shade(c, .6), .5, c, 1, lit(c, .65))); K.fill(q.slit ? K.ell(l, 0, r * .17, r * .72) : K.ell(l, -r * .03, r * .42), '#120a10'); }); K.fill(K.ell(-r * .22, -r * .34, r * .2), '#ffffff'); g.restore(); };
  /** Animal body: smooth coat with soft muscle lights. lights: [x, y, r, amount] (negative = hollow). */
  K.coat = (p, c, lights, q) => { q = q || {}; K.solid(p, c, { hi: lit(c, .4), lo: shade(c, .42), bevel: q.bevel == null ? 5 : q.bevel, line: q.line, in() { if (q.in) q.in(); for (const e of lights || []) K.soft(e[0], e[1], e[2], e[3] > 0 ? lit(c, .75) : shade(c, .7), Math.abs(e[3])); const b = p.b, n = q.hair == null ? 46 : q.hair, d = (q.dir == null ? 150 : q.dir); g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = K.rr(b[0], b[2]), y = K.rr(b[1], b[3]), a = (d + K.rr(-18, 18)) * RAD, l = K.rr(1.5, 3.6); g.strokeStyle = al(i % 2 ? lit(c, .6) : shade(c, .55), .26); g.lineWidth = .5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); g.stroke(); } } }); };
  /** Let the picture run out between y0 and y1 (portraits of mounts: neck and shoulders). Call it last. */
  K.fade = (y0, y1) => { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = K.lin(0, y0, 0, y1, 0, 'rgba(0,0,0,0)', 1, '#000'); g.fillRect(-20, y0, 140, 120); g.restore(); };
  /** Tapered wisp of energy, smoke, water or flame through points: soft outside, bright core. Use inside K.back / K.front. t0 = where it is widest (0–1). */
  K.wisp = (pts, w, c, a, l, t0) => { const e = Math.log(.5) / Math.log(clamp(t0 == null ? .4 : t0, .05, .95)); for (const [k, col, q] of [[1.5, c, a * .3], [1, c, a * .75], [.42, l || lit(c, .7), a]]) K.fill(K.strip(pts, t => -w * k * .5 * Math.sin(Math.PI * Math.pow(t, e)), t => w * k * .5 * Math.sin(Math.PI * Math.pow(t, e)), 18), al(col, Math.min(1, q))); };
  /** Bird feather: root (x, y), a from up; soft vane with slits and a clear quill. */
  K.feather = (x, y, a, len, w, c, q) => { q = q || {}; const M = K.leaf(x, y, a, len, w, c, Object.assign({ prof: 'oval', bend: 8, vein: 0, fold: .5, line: .7 }, q)), n = M.length - 1; g.lineWidth = .45; g.strokeStyle = al(shade(c, .5), .45); g.beginPath(); for (let i = 2; i < n; i += 1) for (const s of [-1, 1]) { const d = (a + s * 42) * RAD, l = w * .4 * Math.sin(Math.PI * i / n); g.moveTo(M[i][0], M[i][1]); g.lineTo(M[i][0] + Math.sin(d) * l, M[i][1] - Math.cos(d) * l); } g.stroke(); K.line(K.poly(M, true), al(lit(c, .85), .9), Math.max(.5, w * .07)); if (q.eye) { const e = M[n - 3]; K.ball(e[0], e[1], w * .26, q.eye, { gloss: .5 }); } };
}

// =====================================================================================================
// 3. element effects and the light of a grade (never part of the outlined silhouette)
// =====================================================================================================
// f(K, x, y, r, k, c, l): spot, size, strength 0–1 by grade, colour, light colour
const FX = {
  metal(K, x, y, r, k, c, l) { K.spark(x, y, r * (.34 + .22 * k), l); K.spark(x - r * .55, y + r * .62, r * .2, l); if (k > .5) K.spark(x + r * .5, y + r * .5, r * .16, l); },
  wood(K, x, y, r, k, c) { const L = [[-.7, -.5, -40, 1], [.75, -.1, 60, .85], [-.35, .8, 200, .7], [.45, -.9, 20, .75]]; K.front(() => { for (const e of L.slice(0, 1 + Math.round(k * 3))) K.leaf(x + e[0] * r, y + e[1] * r, e[2], r * .46 * e[3], r * .24 * e[3], '#5fb45a', { prof: 'ovate', bend: 24, vein: 2, line: .9 }); }); if (k > .4) K.motes(3, c, x - r, y - r, x + r, y + r); },
  water(K, x, y, r, k, c, l) { const P = L => L.map(e => [x + e[0] * r, y + e[1] * r]); K.back(() => { K.wisp(P([[-1.5, .9], [-.5, 1.15], [.7, .6], [1.05, -.3], [.55, -1], [.1, -.7]]), r * .5, c, .8, l, .5); if (k > .4) K.wisp(P([[-1.2, 1.35], [0, 1.4], [1.1, .8], [1.4, 0]]), r * .26, c, .7, l, .5); }); K.front(() => { for (const e of [[-.7, -.5, .15], [1.05, -1, .13], [-.35, .75, .1]].slice(0, 1 + Math.round(2 * k))) { const q = r * e[2] * 1.2, X = x + e[0] * r, Y = y + e[1] * r; K.solid(K.P(`M${X} ${Y - q * 2} C${X + q * .4} ${Y - q} ${X + q} ${Y - q * .5} ${X + q} ${Y + q * .1} C${X + q} ${Y + q * 1.3} ${X - q} ${Y + q * 1.3} ${X - q} ${Y + q * .1} C${X - q} ${Y - q * .5} ${X - q * .4} ${Y - q} ${X} ${Y - q * 2}Z`), c, { bevel: q * .5, gloss: 1 }); } }); },
  fire(K, x, y, r, k, c) { K.back(() => { K.soft(x, y, r * 1.5, c, .3 + .25 * k); if (k < .3) return; for (const e of [[0, 0, .95, 1], [.75, .25, .7, .8], [-.8, .35, .65, .85], [.4, .7, .5, .6]].slice(0, 2 + Math.round(k * 2))) { const X = x + e[0] * r, Y = y + e[1] * r + r * .6, h = r * 1.9 * e[3] * (.7 + .4 * k), f = e[0] < 0 ? -1 : 1; K.wisp([[X, Y], [X + f * h * .16, Y - h * .3], [X - f * h * .05, Y - h * .62], [X + f * h * .14, Y - h]], r * e[2] * .75, c, .9, '#ffd070', .26); } }); K.motes(2 + Math.round(3 * k), '#ffb050', x - r, y - r * 1.3, x + r, y + r * .3); },
  earth(K, x, y, r, k, c) { K.glow(x, y, r * 1.25, c, .3 + .25 * k); K.front(() => { for (const e of [[-.95, .55, .24, 0], [.95, .1, .2, 1], [.5, .9, .15, 2], [-.6, -.8, .14, 1]].slice(0, 2 + Math.round(k * 2))) { const q = e[2] * r * 1.25, X = x + e[0] * r, Y = y + e[1] * r, L = [[[-1, .2], [-.5, -.9], [.6, -.7], [1, .3], [.1, .9]], [[-.8, -.5], [.3, -1], [1, 0], [.4, .9], [-.9, .6]], [[-1, 0], [0, -.9], [.9, -.3], [.6, .8], [-.6, .8]]][e[3]]; K.solid(K.poly(L.map(v => [X + v[0] * q, Y + v[1] * q])), '#8a6238', { bevel: q * .5, hi: '#e8c890' }); } }); if (k > .3) K.motes(3, '#f0d090', x - r, y - r, x + r, y + r); },
  ice(K, x, y, r, k, c, l) { K.glow(x, y, r * 1.2, c, .25 + .25 * k); K.front(() => { for (const e of [[-.75, .45, -38, .5], [-.5, .65, -8, .36], [.85, -.3, 48, .42], [.7, -.05, 78, .3]].slice(0, 2 + Math.round(k * 2))) { const q = e[3] * r, a = e[2] * RAD, X = x + e[0] * r, Y = y + e[1] * r, s = Math.sin(a), d = Math.cos(a), P = (u, v) => [X + u * d + v * s, Y + u * s - v * d]; K.gem([P(-q * .22, 0), P(-q * .24, q * .7), P(0, q * 1.15), P(q * .24, q * .7), P(q * .22, 0)], '#a8e4fa', { table: .3 }); } }); K.spark(x + r * .1, y - r * .75, r * .24, l); },
  lightning(K, x, y, r, k, c) { const f = m => m(() => { for (const e of [[-1, -.5, -.1, .7, 1], [1.05, -.8, .55, .45, .8], [.1, -1.1, .65, -.35, .7]].slice(0, 1 + Math.round(k * 2))) K.bolt(x + e[0] * r, y + e[1] * r, x + e[2] * r, y + e[3] * r, c, 1.1 * e[4], r * .16); }); K.glow(x, y, r * 1.25, c, .2 + .3 * k); f(K.front); },
  wind(K, x, y, r, k, c, l) { const P = L => L.map(e => [x + e[0] * r, y + e[1] * r]); K.back(() => { K.wisp(P([[-1.7, .8], [-.6, .85], [.6, .3], [1.15, -.6], [.85, -1.3]]), r * .34, c, .75, l, .6); K.wisp(P([[-1.2, .1], [-.2, .1], [.8, -.4], [1, -1.1], [.5, -1.45]]), r * .22, c, .7, l, .6); if (k > .4) K.wisp(P([[-1, 1.4], [.3, 1.2], [1.3, .5], [1.6, -.4]]), r * .22, c, .65, l, .55); }); K.front(() => { if (k > .4) K.wisp(P([[-1.5, -.2], [-.6, -.35], [.1, -.8], [.3, -1.35]]), r * .12, c, .8, l, .6); }); },
  poison_yin(K, x, y, r, k, c, l) { const P = L => L.map(e => [x + e[0] * r, y + e[1] * r]); K.back(() => { K.soft(x, y, r * 1.5, '#5a3488', .35 + .25 * k); K.wisp(P([[-1, 1.2], [-.4, .5], [-.95, -.2], [-.3, -.9], [-.7, -1.6]]), r * .55, '#7a4ab4', .6, l, .3); K.wisp(P([[.7, 1.1], [1.15, .4], [.65, -.2], [1.1, -.8], [.7, -1.5]]), r * .5, c, .65, '#e4ffb0', .3); if (k > .4) K.wisp(P([[0, 1.4], [.4, .7], [-.1, 0], [.4, -.7], [.1, -1.3]]), r * .4, '#9a5cd0', .5, l, .3); }); K.motes(2 + Math.round(3 * k), k > .4 ? l : c, x - r, y - r, x + r, y + r); },
  holy_zen(K, x, y, r, k, c, l) { K.back(() => { K.soft(x, y, r * 1.35, c, .28 + .25 * k); for (const q of [1.12, .98].slice(0, k > .4 ? 2 : 1)) K.line(K.ell(x, y, r * q), K.al(l, .55), .9); }); K.motes(2 + Math.round(3 * k), l, x - r, y - r, x + r, y + r * .5); }
};
/** After the ink outline: aura that follows the silhouette, then rays for 天. */
function after(c, g, K, o) {
  const G = o.g, px = c.width; if (o.aura === 0 || G < 2) return; const s = px / 100, col = o.el.glow;
  g.save(); g.globalCompositeOperation = 'destination-over'; g.shadowColor = K.al(col, [0, 0, .55, .8, .95][G]); g.shadowBlur = [0, 0, 4, 7, 10][G] * s; g.drawImage(c, 0, 0); g.restore();
  if (G < 3) return; const x = (o.auraAt || [50, 50])[0], y = (o.auraAt || [50, 50])[1];
  if (G === 4) K.back(() => { const q = K.g; q.save(); q.translate(x, y); for (let i = 0; i < 18; i++) { q.rotate(TAU / 18); const l = i % 3 ? i % 3 === 1 ? 38 : 43 : 49; q.fillStyle = K.lin(0, -14, 0, -l, 0, K.al(col, .5), 1, K.al(o.el.light, 0)); q.beginPath(); q.moveTo(-.5, -12); q.lineTo(-1.5, -l); q.lineTo(1.5, -l); q.lineTo(.5, -12); q.fill(); } q.restore(); K.line(K.ell(x, y, 41), K.al(o.el.light, .5), .7); K.line(K.ell(x, y, 43.4), K.al(col, .4), .5); K.soft(x, y, 48, col, .5); });
  else K.back(() => K.soft(x, y, 46, col, .36));
}

// =====================================================================================================
// 4. registry
// =====================================================================================================
const defs = new Map(), fixed = new Map(), warns = [], names = {}; for (const c in BASES) names[c] = BASES[c].map(b => b.name);
const warn = t => { warns.push(t); console.warn('[gearIcons] ' + t); };
/** Index of a base from 5, '青鋒劍' or '0:青鋒劍' (index + name as a check; the name wins only when the table was reordered). */
function index(cat, ref) {
  const N = names[cat]; if (!N) return -1; if (typeof ref === 'number') return N[ref] ? ref : -1; const m = /^(\d+):(.*)$/.exec(ref), n = m ? m[2] : ref, i = N.indexOf(n); if (!m) return i;
  if (N[+m[1]] === n) return +m[1]; if (i >= 0) { warn(cat + ' ' + ref + ' 已移到 ' + i); return i; } if (N[+m[1]]) { warn(cat + ' ' + ref + ' 已改名為「' + N[+m[1]] + '」，圖像照用'); return +m[1]; } return -1;
}
const drop = f => { for (const k of [...cache.keys()]) if (f(k)) { bytes -= cache.get(k).width ** 2 * 4; cache.delete(k); } for (const k of [...cells.keys()]) if (f(k)) { cbytes -= cells.get(k).width ** 2 * 4; cells.delete(k); } };
// Fixed pieces: [cat, nearest base, grade, …elements]. Used until defFixed() gives them their own picture.
const FIX = {
  woodSword: ['sword', '青鋒劍', 0], eq_wp_01: ['sabre', '雁翎刀', 0, 'metal'], eq_wp_02: ['sword', '玄鐵重劍', 1, 'metal'], eq_wp_06: ['sword', '青鋒劍', 2, 'wood'], eq_wp_07: ['sword', '七星龍淵', 2, 'wood', 'lightning'], eq_wp_09: ['exotic', '玉骨摺扇', 3, 'fire', 'poison_yin'], eq_wp_10: ['fist', '白虎爪', 3, 'metal'], eq_wp_12: ['pole', '龍頭拐杖', 3, 'wood', 'fire'], eq_wp_14: ['sword', '誅仙劍', 4, 'metal'],
  eq_rb_01: ['body', '粗布短打', 0, 'earth'], eq_rb_02: ['body', '青衫', 1, 'wood'], eq_rb_06: ['body', '鶴氅', 2, 'wood'], eq_rb_07: ['body', '道袍', 2, 'earth'], eq_rb_09: ['body', '五行靈袍', 3, 'fire', 'ice'], eq_rb_14: ['body', '星辰法袍', 4, 'metal'], eq_oh_06: ['artifact', '八卦羅盤', 2, 'water'],
  eq_hd_01: ['head', '竹編斗笠', 0, 'wood'], eq_hd_02: ['head', '玉冠', 1, 'water'], eq_hd_03: ['head', '道冠', 2, 'lightning'], eq_lg_01: ['legs', '綁腿褲', 0, 'earth'], eq_lg_02: ['legs', '獸皮裙', 1, 'earth'], eq_lg_03: ['legs', '雲錦仙裙', 2, 'holy_zen'], eq_ft_01: ['feet', '草鞋', 0, 'wood'], eq_ft_02: ['feet', '踏雲靴', 1, 'water'], eq_ft_03: ['feet', '凌波仙履', 2, 'ice'],
  eq_jw_01: ['jewel', '玉珮', 0, 'holy_zen'], eq_jw_02: ['jewel', '玉墜', 1, 'water'], eq_jw_03: ['jewel', '五行靈珠串', 2, 'metal'], eq_mt_01: ['mount', '老青驢', 0, 'earth'], eq_mt_02: ['mount', '白鹿', 1, 'wood'], eq_mt_03: ['mount', '麒麟', 2, 'fire']
};
const SLOT = { blade: 'sword', weapon: 'sword', robe: 'body', offhand: 'artifact', head: 'head', legs: 'legs', feet: 'feet', jewel: 'jewel', mount: 'mount', token: 'token' }, GW = { 凡: 0, 黃: 1, 靈: 1, 玄: 2, 地: 3, 天: 4 };
const elsOk = L => (L || []).filter((e, i, a) => has(ELC, e) && a.indexOf(e) === i).slice(0, 2);
/** Anything → { cat, b, name, g, q, els, heir, fixed } or null. Takes an item id, a generated spec { cat, b, g, q, els }, or a key from key(). */
function resolve(ref) {
  if (!ref) return null; if (typeof ref === 'string' && ref[0] === 'g' && ref[1] === ':') return unkey(ref);
  let s = null, id = '';
  if (typeof ref === 'object') { const b = ref.b == null && ref.base != null ? index(ref.cat, ref.base) : ref.b | 0; if (!names[ref.cat]) return null; s = { cat: ref.cat, b: names[ref.cat][b] ? b : -1, g: ref.g == null ? ref.grade | 0 : ref.g | 0, q: ref.q == null ? (ref.qual == null ? 1 : ref.qual | 0) : ref.q | 0, els: ref.els || [], fixed: ref.fixed || '' }; }
  else {
    id = String(ref); const it = has(items(), id) ? items()[id] : null, f = has(FIX, id) ? FIX[id] : null; if (!it && !f) return null;
    if (it && it.gen && names[it.cat]) s = { cat: it.cat, b: names[it.cat].indexOf(it.base), g: it.grade | 0, q: it.qual == null ? 1 : it.qual | 0, els: it.els || [], heir: !!it.heir, fixed: '' };
    else if (f) s = { cat: f[0], b: index(f[0], f[1]), g: f[2], q: 1, els: f.slice(3), fixed: id };
    else { const c = XX.gearGen && XX.gearGen.catOf ? XX.gearGen.catOf(it) : SLOT[it.kind === 'gear' ? it.slot || 'blade' : it.kind]; if (!names[c]) return null; const m = /([凡黃靈玄地天])品/.exec(it.desc || ''); s = { cat: c, b: names[c].findIndex(n => (it.name || '').includes(n)), g: m ? GW[m[1]] : 0, q: 1, els: it.els || [it.element], fixed: id }; }
  }
  s.g = clamp(s.g, 0, 4); s.q = clamp(s.q, 0, 5); s.els = elsOk(s.els); const B = s.b >= 0 ? BASES[s.cat][s.b] : null; s.name = s.fixed && has(items(), s.fixed) ? items()[s.fixed].name : B ? B.name : id; if (B && B.heirloom && !s.fixed) s.heir = true; return s;
}
// key: g:cat.index.grade.elements[.fixed id] and, for tags with a plate, |quality heirloom
const key = s => 'g:' + s.cat + '.' + s.b + '.' + s.g + '.' + s.els.map(e => EL_IDS.indexOf(e)).join('-') + (s.fixed && fixed.has(s.fixed) ? '.' + s.fixed : '');
function unkey(k) { const [a, p] = k.slice(2).split('|'), m = a.split('.'); if (!names[m[0]]) return null; const B = BASES[m[0]][+m[1]]; return { cat: m[0], b: +m[1], g: +m[2], q: p ? +p[0] : 1, els: m[3] ? m[3].split('-').map(i => EL_IDS[i]) : [], heir: p ? p[1] === '1' : !!(B && B.heirloom), plate: !!p, name: B ? B.name : m[4] || '', fixed: m[4] || '' }; }

function find(s) {
  const f = s.fixed && fixed.get(s.fixed); if (f && f.paint) return f; const b = f ? index(f.cat, f.base) : s.b, c = f ? f.cat : s.cat, d = defs.get(c + '.' + b);
  if (d) return f ? { paint: d.paint, opts: Object.assign({}, d.opts, f.opts) } : d; return { paint: FALL[c] || FALL.jewel, opts: { generic: true } };
}
function render(s, px, safe) {
  const d = safe ? { paint: FALL[s.cat], opts: { generic: true } } : find(s); let bad = null;
  const ids = s.els, e0 = ids[0], neutral = ['#d8cbb0', '#e8c87a', '#8fd0c8', '#ffd070', '#ffe9a8'][s.g];
  const el = { ids, a: e0 ? ELC[e0][0] : '', b: ids[1] ? ELC[ids[1]][0] : e0 ? ELC[e0][0] : '', glow: e0 ? ELC[e0][0] : neutral, light: e0 ? ELC[e0][1] : '#fff6dc', has: e => ids.includes(e) };
  let spots = d.opts.fx;
  const o = Object.assign({}, d.opts, { g: s.g, cat: s.cat, b: s.b, name: s.name, els: ids, el, heir: s.heir, spec: s }); o.fx = (...L) => { spots = L; };      // o.fx([x, y, r], [x, y, r]) moves the element effect; o.fx() turns it off
  const seed = d.opts.seed || s.cat + '.' + s.b;
  const c = E.paint({ opts: Object.assign({ ink: .72 }, d.opts, { seed }), paint(g, K) {
    try { d.paint(g, K, o); } catch (e) { bad = e; return; } const S = spots === 0 ? [] : spots || [[66, 30, 20], [30, 70, 17]]; ids.forEach((e, i) => { const q = S[i] || (S.length === 1 && i ? [100 - S[0][0], 100 - S[0][1], S[0][2] * .85] : null); if (q) FX[e](K, q[0], q[1], q[2], [.1, .3, .55, .8, 1][s.g], ELC[e][0], ELC[e][1]); });
    if (s.g === 4) { K.motes(5, o.el.light, 12, 10, 88, 80); }
  } }, seed, o, px, { kit(K) { if (px >= 192) K.fine = 2; tools(K, o); o.mat = matOf(K, s.g, el); }, after });
  if (!bad) return c; const n = 'gearIcons ' + seed + ' ' + s.name; if (XX.logErr) XX.logErr(n, bad); else console.error(n, bad); return safe ? c : render(s, px, true);      // a painter that fails gives the stand-in, never half a picture
}

// =====================================================================================================
// 5. plate: the ground and frame of a slot
// =====================================================================================================
const PC = [['#6d6355', '#4d463c', '#bab298', '#a89c86'], ['#a8873c', '#50401f', '#d6b05c', '#e0c070'], ['#8a6fc4', '#3a2f60', '#a88ce2', '#c0a8f0'], ['#c65a44', '#5e261d', '#e87a5a', '#f09a78'], ['#e8c468', '#5e4519', '#ffe6a4', '#fff0b8']];   // frame, ground, glow, mark — same family as the item cells
const plates = new Map(), rgba = (c, a) => { const p = E.rgb(c); return 'rgba(' + p + ',' + a + ')'; };
/** Slot plate, size px (device pixels). o: g 0–4, q 0–5, els, heir, empty (no piece: quiet ground), layer 'under' | 'over' (beads and crest belong above the picture; both when left out). Drawn on whole pixels so it stays sharp at 40–96. */
function plate(px, o) {
  o = o || {}; px = Math.max(24, Math.round(px)); const L = o.layer || '', els = elsOk(o.els), G = clamp(o.g | 0, 0, 4), Q = o.q == null ? 1 : clamp(o.q | 0, 0, 5), k = [px, G, Q, o.heir ? 1 : 0, o.empty ? 1 : 0, els.join('-'), L].join(); let c = plates.get(k); if (c) return c;
  c = D.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), P = PC[G], n = v => Math.max(1, Math.round(v * px / 64)), lw = n(1), r = n(3), box = (d, rr) => { g.beginPath(); const a = d, b = px - d; g.moveTo(a + rr, a); g.arcTo(b, a, b, b, rr); g.arcTo(b, b, a, b, rr); g.arcTo(a, b, a, a, rr); g.arcTo(a, a, b, a, rr); g.closePath(); }, lin = (a, ...s) => { const q = g.createLinearGradient(...a); for (let i = 0; i < s.length; i += 2) q.addColorStop(s[i], s[i + 1]); return q; }, rad = (x, y, R, ...s) => { const q = g.createRadialGradient(x, y, 0, x, y, R); for (let i = 0; i < s.length; i += 2) q.addColorStop(s[i], s[i + 1]); return q; };
  if (L !== 'over') {
  box(0, r); g.fillStyle = lin([0, 0, px * .45, px], 0, o.empty ? '#2c2520' : P[1], 1, '#17100c'); g.fill(); g.save(); g.clip();
  if (!o.empty) { g.fillStyle = rad(px * .5, px * .46, px * .55, 0, rgba(P[2], [.26, .32, .36, .38, .42][G]), 1, rgba(P[2], 0)); g.fillRect(0, 0, px, px); }
  if (G >= 2 && !o.empty) { g.strokeStyle = rgba(P[2], .1 + .02 * G); g.lineWidth = Math.max(.6, px / 110); for (let i = 0; i < 3; i++) for (const [x, y, s] of [[px * .5, px * 1.06, 1]]) { g.beginPath(); for (let j = -2; j <= 2; j++) { g.moveTo(x + j * px * .26 + px * (.13 - i * .036), y); g.arc(x + j * px * .26, y, px * (.13 - i * .036), 0, Math.PI, true); } g.stroke(); } }
  g.fillStyle = lin([0, px * .6, 0, px], 0, 'rgba(10,6,8,0)', 1, 'rgba(10,6,8,.5)'); g.fillRect(0, 0, px, px); g.restore();
  // frame: dark seat, metal line lit from the upper left, thin inner line
  const fr = o.empty ? '#6a5a40' : P[0]; box(lw * .5, r); g.lineWidth = lw; g.strokeStyle = '#120b08'; g.stroke(); box(lw * 1.5, r); g.strokeStyle = lin([0, 0, px, px], 0, rgba('#fff4d8', .85), .22, fr, .6, fr, 1, rgba('#1a0f0c', .9)); g.stroke(); box(lw * 1.5, r); g.strokeStyle = rgba(fr, .55); g.stroke();
  if (G >= 3 && !o.empty) { box(lw * 3.5, n(2)); g.strokeStyle = rgba(P[3], G === 4 ? .5 : .3); g.lineWidth = Math.max(1, lw * .6); g.stroke(); }
  }
  const cor = (f, L) => { for (const i of L) { g.save(); g.translate(i % 2 ? px : 0, i > 1 ? px : 0); g.scale(i % 2 ? -1 : 1, i > 1 ? -1 : 1); f(); g.restore(); } }, m = P[3], u = px / 64, bar = (a, b, w, h) => { g.fillStyle = '#120b08'; g.fillRect(Math.round(a) - 1, Math.round(b) - 1, w + 2, h + 2); g.fillStyle = m; g.fillRect(Math.round(a), Math.round(b), w, h); };
  if (!o.empty && L !== 'over') {
    if (Q === 0) cor(() => { g.fillStyle = '#120b08'; g.beginPath(); g.moveTo(0, 0); g.lineTo(9 * u, 0); g.lineTo(6 * u, 3 * u); g.lineTo(5 * u, 6 * u); g.lineTo(2 * u, 5 * u); g.lineTo(0, 10 * u); g.fill(); g.strokeStyle = rgba(P[3], .4); g.lineWidth = 1; g.beginPath(); g.moveTo(6 * u, 3 * u); g.lineTo(11 * u, 8 * u); g.stroke(); }, [3]);     // broken corner
    if (Q >= 2) cor(() => { const l = n(Q >= 4 ? 8 : 6), w = n(1.3), d = lw * 2; bar(d, d, l, w); bar(d, d, w, l); }, Q === 2 ? [0, 3] : [0, 1, 2, 3]);
    if (Q >= 4) cor(() => { const d = lw * 2 + n(4.4), s = Math.max(1.4, (Q === 5 ? 2.2 : 1.6) * px / 64); g.beginPath(); g.moveTo(d, d - s); g.lineTo(d + s, d); g.lineTo(d, d + s); g.lineTo(d - s, d); g.closePath(); g.fillStyle = Q === 5 ? '#fff6d8' : m; g.strokeStyle = '#120b08'; g.lineWidth = 1; g.stroke(); g.fill(); }, [0, 1, 2, 3]);
    if (Q === 5) { box(lw * 1.5, r); g.shadowColor = P[2]; g.shadowBlur = 6 * u; g.strokeStyle = rgba('#fff2c8', .9); g.lineWidth = lw; g.stroke(); g.shadowBlur = 0; }
  }
  if (!o.empty && L !== 'under') {
    if (o.heir) { const x = px / 2, y = n(1), s = Math.max(4.6, 6 * u); g.beginPath(); g.moveTo(x - s * 1.9, y); g.quadraticCurveTo(x - s * 1.3, y + s * .2, x - s * 1.15, y + s * .75); g.quadraticCurveTo(x - s * .5, y + s * .45, x, y + s * 1.5); g.quadraticCurveTo(x + s * .5, y + s * .45, x + s * 1.15, y + s * .75); g.quadraticCurveTo(x + s * 1.3, y + s * .2, x + s * 1.9, y); g.closePath(); g.fillStyle = lin([0, y, 0, y + s * 1.5], 0, '#fff0b8', .5, '#e0a63a', 1, '#8a4f14'); g.strokeStyle = '#1a0c06'; g.lineWidth = Math.max(1, u); g.stroke(); g.fill(); g.beginPath(); g.arc(x, y + s * .55, s * .36, 0, TAU); g.fillStyle = '#c0281c'; g.fill(); g.lineWidth = .7; g.stroke(); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(x - s * .16, y + s * .36, Math.max(1, s * .14), Math.max(1, s * .14)); }     // 傳世器: gold crest with a red pearl
    els.forEach((e, i) => { const R0 = Math.max(2.6, 3.4 * u), x = px - lw * 3 - R0 - i * R0 * 2.1 - (Q >= 2 ? n(3) : 0), y = lw * 3 + R0 + (Q >= 2 ? n(3) : 0), q = ELC[e]; g.beginPath(); g.arc(x, y, R0 + Math.max(1, u), 0, TAU); g.fillStyle = '#120b08'; g.fill(); g.beginPath(); g.arc(x, y, R0, 0, TAU); g.fillStyle = rad(x - R0 * .35, y - R0 * .4, R0 * 1.4, 0, q[1], .45, q[0], 1, rgba(q[0], .55)); g.fill(); });
  }
  plates.set(k, c); if (plates.size > 60) plates.delete(plates.keys().next().value); return c;
}

// =====================================================================================================
// 6. cache, tags
// =====================================================================================================
const cache = new Map(); let bytes = 0; const CAP = 16e6, INSET = .045, snap = px => { for (const v of [128, 192, 256, 384]) if (px <= v) return v; return 512; };    // never painted below 128: small cells are scaled down, which keeps fine metalwork clean
function canvas(ref, px) {
  const s = resolve(ref); if (!s) return null; px = snap(px || 128); const k = key(s), q = k + '@' + px; let c = cache.get(q); if (c) { cache.delete(q); cache.set(q, c); return c; }
  c = render(s, px); cache.set(q, c); bytes += px * px * 4; for (const [i, v] of cache) { if (bytes <= CAP || i === q) break; bytes -= v.width ** 2 * 4; cache.delete(i); } return c;
}
/** Scale down in halves: one large step would skip pixels. */
let tmp = null; function shrink(x, c, w) { let s = c.width; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; if (s < w * 2) return x.drawImage(c, 0, 0, w, w); if (!tmp) tmp = [D.createElement('canvas'), D.createElement('canvas')]; let src = c, i = 0; while (s >= w * 2) { const t = tmp[i ^= 1], h = s >> 1, y = (t.width = t.height = h, t.getContext('2d')); y.imageSmoothingQuality = 'high'; y.drawImage(src, 0, 0, h, h); src = t; s = h; } x.drawImage(src, 0, 0, w, w); }
// Finished cells (plate + picture at the exact size on screen): a bag that is rebuilt on every click only copies these.
const cells = new Map(); let cbytes = 0; const CCAP = 6e6;
function cell(id, w) {
  const k = id + '@' + w; let c = cells.get(k); if (c) { cells.delete(k); cells.set(k, c); return c; } const s = unkey(id), p = s && canvas(id.split('|')[0], w); if (!p) return null;
  c = D.createElement('canvas'); c.width = c.height = w; const x = c.getContext('2d'); if (!s.plate) shrink(x, p, w); else { x.drawImage(plate(w, Object.assign({ layer: 'under' }, s)), 0, 0); const i = Math.round(w * INSET); x.translate(i, i); shrink(x, p, w - 2 * i); x.translate(-i, -i); if (s.els.length || s.heir) x.drawImage(plate(w, Object.assign({ layer: 'over' }, s)), 0, 0); }
  cells.set(k, c); cbytes += w * w * 4; for (const [i, v] of cells) { if (cbytes <= CCAP || i === k) break; cbytes -= v.width ** 2 * 4; cells.delete(i); } return c;
}
E.ext.g = { cached: (id, w) => cells.has(id + '@' + w) || !unkey(id), draw(x, id, w) { const c = cell(id, w); if (c) x.drawImage(c, 0, 0); } };
/** HTML for one piece, cssPx wide. opts: plate (ground and frame included), q (quality for the plate), cls. Unknown ids give an empty string, so it can be concatenated. */
function tag(ref, px, opts) { const s = resolve(ref); if (!s) return ''; opts = opts || {}; px = px || 56; const n = Math.round(px * Math.min(2, window.devicePixelRatio || 1)); E.wake(); return '<canvas class="xx-ii xx-gi' + (opts.cls ? ' ' + opts.cls : '') + '" data-ii="' + key(s) + (opts.plate ? '|' + (opts.q == null ? s.q : opts.q) + (s.heir ? 1 : 0) : '') + '" width="' + n + '" height="' + n + '" style="width:' + px + 'px;height:' + px + 'px" aria-hidden="true"></canvas>'; }

const G = XX.gearIcons = {
  /** def('sword', '0:青鋒劍', painter(g, K, o), opts). Refs: '0:青鋒劍' (recommended), an index, or a bare name; several at once as an array. opts: fit dx dy seed (as in itemIcons), fx (spots of the element effect), aura 0, anything else reaches the painter in o. */
  def(cat, refs, paint, opts) { for (const ref of [].concat(refs)) { const i = index(cat, ref); if (i < 0) { warn('找不到 ' + cat + ' ' + ref); continue; } defs.set(cat + '.' + i, { paint, opts: opts || {} }); drop(k => k.startsWith('g:' + cat + '.' + i + '.')); } },
  /** defFixed('eq_wp_06', painter, opts) or defFixed('eq_wp_06', { cat: 'sword', base: '0:青鋒劍', …opts for that painter }). */
  defFixed(ids, p, opts) { for (const id of [].concat(ids)) { if (typeof p === 'function') fixed.set(id, { paint: p, opts: opts || {} }); else { if (index(p.cat, p.base) < 0) { warn('找不到 ' + p.cat + ' ' + p.base); continue; } fixed.set(id, { cat: p.cat, base: p.base, opts: Object.assign({}, p) }); } drop(k => new RegExp('\\.' + id + '[@|]').test(k)); } },
  tag, canvas, plate, resolve, key: r => { const s = resolve(r); return s ? key(s) : ''; },
  /** Has its own picture (not the category's stand-in). */
  has: r => { const s = resolve(r); return !!s && !find(s).opts.generic; },
  /** { bases: ['sword 1:龍泉劍', …], fixed: ids still borrowing a base's picture }. */
  missing() { const o = { bases: [], fixed: Object.keys(FIX).filter(i => !fixed.has(i)) }; for (const c in names) names[c].forEach((n, i) => { if (!defs.has(c + '.' + i)) o.bases.push(c + ' ' + i + ':' + n); }); return o; },
  cached: (r, px) => { const s = resolve(r); return !!s && cache.has(key(s) + '@' + snap(px || 128)); }, fill: () => E.wake(), stats: () => ({ n: cache.size, bytes, cap: CAP, cells: cells.size, cellBytes: cbytes, cellCap: CCAP, plates: plates.size }), warnings: () => warns.slice(), clear() { cache.clear(); cells.clear(); bytes = cbytes = 0; },
  RAMP, EL: ELC, FIX
};

// =====================================================================================================
// 7. stand-ins, one per category, so nothing is ever blank
// =====================================================================================================
const half = (K, A, o, u, w) => K.guard(A, u, [[-1.5, 0], [-2, w * .6], [-3.5, w], [1.5, w], [2, w * .5], [2, 0]]);
const FALL = {
  sword(g, K, o) { K.shadow(); const A = K.axis(14, 86, 90, 10), M = o.mat; K.blade(A, { u0: 27, u1: A.len, w: 6 }); K.grip(A, 5, 24, 3.2); half(K, A, o, 25, 11); const p = A.p(3, 0); K.stud(p[0], p[1], 3.6, M.gem); },
  sabre(g, K, o) { K.shadow(); const A = K.axis(12, 84, 84, 14, -9); K.blade(A, { kind: 'sabre', u0: 27, u1: A.len, w: 9, tip: 20 }); K.grip(A, 4, 24, 3.4); half(K, A, o, 25, 9); const p = A.p(2, 0); K.ring(p[0], p[1], 4.5, 4.5, 0, 2.4, o.mat.trim[2]); },
  fist(g, K, o) { const M = o.mat, c = M.leather; K.leather(K.P('M30 88 L26 60 C16 50 18 28 32 22 C46 12 74 14 80 30 C88 44 82 58 72 64 L72 88Z'), c, { stitch: [K.P('M30 68 C44 74 60 74 72 68')] }); for (const x of [32, 46, 60, 73]) K.stud(x, 30 + Math.abs(x - 52) * .12, 5, M.g ? M.gem : '#8a8a8e'); K.hem([[27, 76], [50, 81], [73, 76]], 9, K.shade(c, .4)); },
  pole(g, K, o) { K.shadow(); const A = K.axis(8, 92, 90, 10), M = o.mat; K.bar(A, 0, 74, 3, 3, M.wood, { grain: 'wood' }); K.blade(A, { u0: 76, u1: A.len, w: 7, l: u => -7 * Math.sin(Math.PI * Math.pow((A.len - u) / (A.len - 76), .7)) - 1.5 * (A.len - u) / 40 }); K.collar(A, 66, 4.6, 11, M.trim, { n: 3 }); },
  exotic(g, K, o) { K.shadow(); const A = K.axis(16, 84, 84, 16), M = o.mat; K.bar(A, 10, 80, 4, 5, M.wood, { grain: 'lacquer' }); for (const u of [8, 42, 74]) K.collar(A, u, 6.4, 9, M.trim, { n: 3 }); const p = A.p(88, 0); K.stud(p[0], p[1], 7, M.gem); K.pendant(...A.p(9, 0), 22); },
  head(g, K, o) { const M = o.mat; K.metal(K.P('M20 70 C18 44 32 30 50 14 C68 30 82 44 80 70 C62 62 38 62 20 70Z'), M.trim, { matte: !M.g }); K.metal(K.P('M16 68 C36 58 64 58 84 68 L82 80 C62 71 38 71 18 80Z'), M.trim2, {}); K.stud(50, 48, 7, M.gem); },
  body(g, K, o) { const M = o.mat, c = M.dye('#5c7a86'); K.shadow(50, 92, 30, 5); for (const s of [1, -1]) g.save(), s < 0 && (g.translate(100, 0), g.scale(-1, 1)), K.cloth(K.P('M40 16 L18 26 L6 66 L24 72 L36 40Z'), c, { folds: [[26, 30, 20, 48, 14, 66, 3]] }), g.restore(); K.cloth(K.P('M38 14 L62 14 L68 40 L76 90 C60 94 40 94 24 90 L32 40Z'), c, { folds: [[44, 56, 40, 74, 36, 90, 4], [56, 56, 60, 74, 64, 90, 4]] }); K.hem([[42, 14], [50, 34], [58, 54]], -6, K.shade(c, .6)); K.hem([[58, 14], [50, 34], [40, 54]], 6, K.shade(c, .6)); K.solid(K.P('M31 50 L69 50 L70 58 L30 58Z'), M.cord, { bevel: 2 }); },
  legs(g, K, o) { const M = o.mat, c = M.dye('#6a6f8a'); K.cloth(K.P('M30 14 L70 14 L80 88 C70 92 60 92 55 88 L50 46 L45 88 C40 92 30 92 20 88Z'), c, { folds: [[38, 24, 34, 56, 32, 88, 4], [62, 24, 66, 56, 68, 88, 4]] }); K.hem([[28, 14], [50, 17], [72, 14]], 8, M.cord); },
  feet(g, K, o) { const M = o.mat; K.leather(K.P('M34 12 L62 12 L62 52 C70 60 88 62 90 76 L88 82 L34 82 C30 60 34 34 34 12Z'), M.leather, { folds: [[40, 58, 50, 62, 62, 56, 3]] }); K.solid(K.P('M32 80 L90 80 L88 88 L32 88Z'), '#e6dcc4', { bevel: 2 }); K.hem([[33, 13], [48, 16], [63, 13]], 9, K.shade(M.leather, .4)); },
  jewel(g, K, o) { const M = o.mat; K.line(K.P('M50 8 L50 22'), M.cord, 2.4); const p = K.ell(50, 44, 24); K.jade(p, M.jade); K.metal(K.ell(50, 44, 10), M.trim, {}); K.stud(50, 44, 5.5, M.gem); K.pendant(50, 66, 30, { s: 1.2 }); },
  artifact(g, K, o) { const M = o.mat; K.lathe(50, [[14, 6], [20, 12], [26, 10], [34, 22], [54, 30], [72, 24], [80, 16], [88, 20]], M.trim[2], { mat: 'metal' }); K.stud(50, 54, 8, M.gem); },
  mount(g, K, o) { const M = o.mat; K.cloth(K.P('M18 40 C30 30 70 30 82 40 L88 78 C70 88 30 88 12 78Z'), M.dye('#8a3a30'), { folds: [[34, 46, 30, 62, 28, 80, 4], [66, 46, 70, 62, 72, 80, 4]] }); K.leather(K.P('M22 34 C24 14 36 16 40 28 C48 34 58 34 64 26 C70 12 82 18 80 36 C72 54 30 54 22 34Z'), M.leather, {}); K.hem([[13, 74], [50, 84], [87, 74]], 5, M.cord); K.stud(50, 42, 4, M.gem); },
  token(g, K, o) { const M = o.mat; K.solid(K.P('M34 12 L66 12 L74 24 L74 70 L50 80 L26 70 L26 24Z'), M.wood, { mat: 'wood', vert: 1, bevel: 4 }); K.relief(K.P('M34 28 L66 28 L66 64 L50 70 L34 64Z'), M.trim, 2); K.scroll(50, 58, 18, 0, M.trim, 2); K.pendant(50, 79, 20); }
};
