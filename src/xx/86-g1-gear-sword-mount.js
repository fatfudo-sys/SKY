// 86-g1-gear-sword-mount.js — 裝備圖像：劍 28 種、坐騎 25 種與其固定裝備（docs/modules/gearicons.md）
// 青鋒劍、巨闕劍、白鹿 stay in the samples file. Each painter below is one object with its own outline and construction.
const XX = window.XX; if (!XX || !XX.gearIcons) return;
const { def, defFixed } = XX.gearIcons, TAU = Math.PI * 2, RAD = Math.PI / 180;

// =====================================================================================================
// swords: shared parts
// =====================================================================================================
/** Piecewise profile: value at u from [[u, v], …], eased between the points. */
const tab = L => u => { if (u <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (u <= L[i][0]) { const a = L[i - 1], b = L[i], t = (u - a[0]) / (b[0] - a[0] || 1), s = b[2] ? b[2] === 2 ? 1 - (1 - t) * (1 - t) : t * t : t * t * (3 - 2 * t); return a[1] + (b[1] - a[1]) * s; } return L[L.length - 1][1]; };
/** K.blade with one half outline for both edges. */
const twin = (K, A, hw, q) => K.blade(A, Object.assign({ l: u => -hw(u), r: hw }, q));
/** Hard faceted blade from any right half outline [[u, v], …] root → tip: lit half, dark half, ground edge. Keeps corners that K.blade would round. */
function facet(K, A, H, r, q) {
  q = q || {}; r = K.ramp(r); const g = K.g, u0 = H[0][0], u1 = H[H.length - 1][0], S = s => A.poly([[u0, 0]].concat(H.map(e => [e[0], e[1] * s]), [[u1, 0]])), P = A.sym(H), e = q.edge || 2.2;
  K.fill(P, r[1]); K.fill(S(-1), A.along(u0, u1, 0, r[2], .2, r[3], .36, r[4], .5, r[3], .64, r[2], .82, r[3], 1, r[4])); K.fill(S(1), A.along(u0, u1, 0, r[0], .2, r[1], .42, r[0], .56, r[2], .7, r[1], 1, r[2]));
  K.clip(P, () => { if (q.in) { g.save(); q.in(r, P); g.restore(); } K.line(S(1), K.al(r[2], .85), e * 2); K.line(S(1), K.al(r[3], .9), e); K.line(S(-1), K.al(r[4], .75), e * 1.7); if (q.ridge !== 0) K.line(A.line([[u0, 0], [u1, 0]]), K.al(r[4], .8), .8); });
  K.line(P, K.al(r[0], .85), .9); return P;
}
/** Disc pommel (bronze age type) seen a little from the side. */
const disc = (K, A, u, r, m, c) => { const p = A.p(u, 0); K.at(p[0], p[1], A.ang, 1, () => { K.metal(K.ell(0, 1.6, r, r * .62), m, { bevel: 1.4 }); K.metal(K.ell(0, .2, r, r * .6), m, { bevel: 1.6, rot: .12 }); K.engrave(K.ell(0, .2, r * .62, r * .36), K.ramp(m)[2], .7); }); if (c) K.ball(p[0], p[1], r * .3, c, { gloss: 1 }); };
/** Ring pommel. */
const hoop = (K, A, u, r, w, m) => { const p = A.p(u, 0), k = K.ramp(m); K.ring(p[0], p[1], r, r, 0, w, k[2]); };
/** Symmetric dragon mask seen from above, the blade leaves its mouth. s = scale. */
function maw(K, A, u, s, r, eye) {
  const f = (a, b) => [u + a * s, b * s], m = K.ramp(r);
  for (const k of [-1, 1]) { const L = [[-3, 4.4], [-8, 7.5], [-13, 13.4], [-11, 18.5]].map(e => A.p(...f(e[0], e[1] * k))); K.tube(L, 3.6 * s, .8, m[k < 0 ? 3 : 2], { n: 14 }); K.metal(A.blob([[-1, 5], [-3, 11], [2, 14.4], [3, 9.6], [6, 11.6], [6, 6]].map(e => f(e[0], e[1] * k))), r, { bevel: 1.6 }); }
  K.guard(A, u, [[-7, 0], [-6, 4], [-2, 6.4], [2, 7.6], [6, 6], [10, 6.6], [14, 5.4], [12.6, 2.6], [15.5, 0]].map(e => [e[0] * s, e[1] * s]), r, { bevel: 2.2 });
  K.relief(A.line([f(-5, 0), f(3, 0), f(9, 0)]), r, 1.4 * s); for (const k of [-1, 1]) { K.relief(A.line([f(1, 2.2 * k), f(5, 4.6 * k), f(9, 3 * k)]), r, 1.1 * s); const e = A.p(...f(3.4, 4.6 * k)); K.ball(e[0], e[1], 1.7 * s, eye, { gloss: 1, line: 1 }); const n = A.p(...f(11.6, 2.4 * k)); K.fill(K.ell(n[0], n[1], .9 * s), m[0]); }
}
/** Sword tassel swinging out to the right of the pommel, so that it stays inside the cell. */
const hang = (K, A, u, len, q) => { const p = A.p(u, 0); K.at(p[0] + 1, p[1] + .5, -76, 1, () => K.pendant(0, 0, len + 5, Object.assign({ sway: 3 }, q, { sway: 4 }))); };
const S = (n, f, q) => def('sword', n, (g, K, o) => f(g, K, o, o.mat, o.g), q);

// 龍泉劍: drawn and laid across its lacquered scabbard; water ripples in the steel
S('1:龍泉劍', (g, K, o, M, G) => {
  const B = K.axis(88, 86, 17, 15), A = K.axis(12, 88, 90, 10), lac = G ? '#3c1a1c' : '#5a4430';
  K.bar(B, 6, 92, 6, 5.2, lac, { grain: G ? 'lacquer' : 'wood', in() { if (G > 1) for (let u = 14; u < 88; u += 9) K.relief(B.line([[u, -3], [u + 4, 0], [u, 3]]), M.trim, .8); } }); K.collar(B, 84, 7, 8, M.trim, { n: 3 }); K.guard(B, 4, [[-4, 0], [-3, 5], [2, 7], [8, 6.6], [6, 3], [9, 0]], M.trim); K.collar(B, 58, 6.6, 5, M.trim, { n: 2 });
  twin(K, A, tab([[30, 6.6], [84, 5.6], [A.len, 0, 1]]), { u0: 30, u1: A.len, w: 6.6, fuller: false, inlay: 0, in() { for (let u = 34; u < 98; u += 4.4) K.line(A.line([[u, -6.4], [u + 2.6, -3.4], [u, 0], [u + 2.6, 3.4], [u, 6.4]]), K.al(u % 8 > 4 ? '#eaf6ff' : '#2a5a70', .5), .9); } });
  K.grip(A, 8, 27, 3.5); K.guard(A, 28, [[-2.6, 0], [-4, 5], [-7, 9.4], [-4, 13], [.6, 11], [4, 6.4], [6, 0]], M.trim, { bevel: 2.4 }); const q = A.p(28.6, 0); if (G) K.stud(q[0], q[1], 2.6, M.gem); K.guard(A, 4, [[-4, 0], [-2.6, 5], [2.4, 5.4], [4.4, 3], [4, 0]], M.trim);
}, { fx: [[80, 24, 16], [28, 70, 13]] });

// 湛盧劍: black bronze-age leaf blade, pale edges, a calm open eye at the shoulder, two rings on the bare grip
S('2:湛盧劍', (g, K, o, M, G) => {
  const A = K.axis(16, 84, 93, 7), T = A.len; hang(K, A, 3, 20);
  twin(K, A, tab([[27, 8.4], [48, 8.8], [62, 7], [82, 7.6], [T, 0, 1]]), { u0: 27, u1: T, w: 8.4, ramp: K.tint('dark', M.blade[2], G * .05), bev: .22, fuller: [52, 92, .9], inlay: 0, glint: [.6] });
  K.bar(A, 8, 25, 2.9, 2.6, 'dark', {}); K.collar(A, 12, 4.4, 2.8, M.trim); K.collar(A, 18.6, 4.4, 2.8, M.trim);
  K.guard(A, 26, [[-2.4, 0], [-1, 8.6], [2, 12], [4, 9], [8, 0]], M.trim, { hard: 1 }); disc(K, A, 4.6, 7, M.trim, G ? M.gem : 0);
  A.at(43, 0, 0, 1, () => { K.fill(K.P('M0 -11 C7 -5 7 4 0 10 C-7 4 -7 -5 0 -11Z'), '#0a0c12'); K.relief(K.P('M0 -11 C7 -5 7 4 0 10 C-7 4 -7 -5 0 -11Z'), G ? 'silver' : 'iron', 1.3); K.ball(0, 0, 3.6, G > 1 ? M.gem : '#c8d4dc', { gloss: 1 }); K.fill(K.ell(0, 0, .9, 2.6), '#0a0c12'); });
}, { fx: [[78, 24, 16], [32, 66, 14]] });

// 純鈞劍: bronze blade with a starry lozenge ground; the pommel is a lotus in full bloom
S('3:純鈞劍', (g, K, o, M, G) => {
  const A = K.axis(24, 76, 94, 6), T = A.len, c = G > 1 ? '#f2a8b0' : G ? '#e09a90' : '#c08a80', P = A.p(3, 0);
  twin(K, A, tab([[27, 7.4], [40, 7.4], [58, 6.2], [76, 7.2], [T, 0, 1]]), { u0: 27, u1: T, w: 7.4, ramp: K.tint(G > 2 ? 'gold' : 'bronze', '#8a9a80', .3), bev: .22, fuller: false, inlay: 0, damask: 0, in() { for (let u = 20; u < T; u += 6.6) for (const s of [1, -1]) K.line(A.line([[u, -8 * s], [u + 16, 8 * s]]), 'rgba(40,24,6,.6)', 1); for (let u = 30; u < T - 6; u += 6.6) for (const v of [-3.3, 0, 3.3]) { const q = A.p(u + (v ? 0 : 3.3), v); K.fill(K.ell(q[0], q[1], .9), G > 1 ? o.el.light : '#ffe9a8'); } } });
  K.grip(A, 9, 25, 3.2); K.guard(A, 26, [[-2.4, 0], [-3, 6], [-1, 11], [2.4, 8.6], [5, 10], [6, 4], [9, 0]], M.trim); const q = A.p(27, 0); K.stud(q[0], q[1], 2.4, '#3fa090');
  for (const [n, r, l, w, t] of [[6, 92, 18.5, 11.5, .3], [5, 58, 16.4, 10.5, .06], [3, 26, 12, 9, -.25]]) for (let i = 0; i < n; i++) { const a = 225 + (i / (n - 1) - .5) * 2 * r; K.leaf(P[0] + Math.sin(a * RAD) * 1.5, P[1] - Math.cos(a * RAD) * 1.5, a, l, w, t > 0 ? K.shade(c, t) : K.lit(c, -t), { prof: 'lotus', vein: 3, base: '#f4e4c0', tip: K.sat(K.shade(c, .1), 1.4), bend: (i / (n - 1) - .5) * 24, fold: .6 }); } K.stud(P[0], P[1], 3.2, '#e8c04a', M.trim); K.collar(A, 6.6, 4.4, 2.6, M.trim);
}, { fx: [[76, 26, 16], [44, 56, 13]] });

// 魚腸劍: a dagger whose hilt is a whole fish; the wavy blade comes out of the open mouth
S('4:魚腸劍', (g, K, o, M, G) => {
  const A = K.axis(10, 90, 90, 10), T = A.len, r = K.ramp(['iron', 'brass', 'silver', 'gold', 'gold'][G]), wav = (u, s) => s * tab([[50, 7.4], [94, 6], [T, 0, 1]])(u) + 2.6 * Math.sin((u - 50) * .27) * tab([[50, .4], [62, 1], [100, 1], [T, 0]])(u);
  K.blade(A, { u0: 50, u1: T, w: 7.4, l: u => wav(u, -1), r: u => wav(u, 1), fuller: false, inlay: 0, glint: [.5], in() { for (const v of [-3.6, 0, 3.6]) K.line(A.line([...Array(13)].map((_, i) => [50 + i * 5, v + 2.8 * Math.sin(i * 1.35 + v)])), K.al(v ? '#22303c' : '#eef6ff', .55), 1); } });
  for (const s of [-1, 1]) { K.metal(A.blob([[14, 0], [6, 5 * s], [-4, 14 * s], [1, 15 * s], [8, 10 * s], [15, 4 * s]]), r, { bevel: 1.6 }); K.metal(A.blob([[36, 8 * s], [30, 16.5 * s], [24, 17 * s], [26, 11 * s], [22, 7 * s]]), r, { bevel: 1.4 }); }
  for (const s of [-1, 1]) for (const e of [[1, 11], [2, 7]]) K.engrave(A.line([[13, 1.5 * s], [e[0], e[1] * s]]), r[2], .6);
  const P = A.sym([[12, 0], [13, 3], [22, 8], [34, 11], [44, 10.4], [52, 7.6], [57, 5], [53, 3.4], [50, 0]], 1); K.metal(P, r, { bevel: 2.6 }); K.clip(P, () => { K.clip(A.poly([[10, -14], [38, -14], [41, 0], [38, 14], [10, 14]]), () => K.scales(P.b, 7.4, K.mix(r[2], '#3a5a6a', .3), { la: .8 })); K.fill(P, A.across(32, 11, 0, 'rgba(255,255,255,.35)', .4, 'rgba(255,255,255,0)', 1, 'rgba(10,8,20,.55)')); });
  K.relief(A.line([[37, -10], [41.5, 0], [37, 10]]), r, 1.6); for (const s of [-1, 1]) { const e = A.p(46.5, 5.4 * s); K.ball(e[0], e[1], 2.6, G ? M.gem : '#d8c8a0', { gloss: 1 }); K.fill(K.ell(e[0], e[1], 1.1), '#141018'); }
}, { fx: [[76, 24, 15], [22, 62, 13]], fit: .9, dx: 2, dy: -2 });

// 太阿劍: the king's sword; steel wings rise from the guard along the blade, waves run down the middle
S('6:太阿劍', (g, K, o, M, G) => {
  const A = K.axis(15, 85, 93, 7), T = A.len; hang(K, A, 3, 19, { sway: 4, c: o.els[0] ? M.cord : '#a8322c' });
  twin(K, A, tab([[29, 7], [86, 6.4], [T, 0, 1]]), { u0: 29, u1: T, w: 7, bev: .28, fuller: false, inlay: 0, in() { for (const v of [-1.6, 1.6]) K.line(A.line([...Array(15)].map((_, i) => [44 + i * 4, v + (i % 2 ? 1.5 : -1.5)])), v < 0 ? '#eefaff' : '#2c4c66', 1.1); } });
  for (const [a, b, w] of [[61, 14, 7], [53, 19, 7.4], [43, 22, 7]]) for (const s of [-1, 1]) K.metal(A.blob([[28, 2 * s], [30, 11 * s], [a - 8, b * s], [a, (b + 1.4) * s], [a - 10, (b - w) * s], [34, 5 * s]]), a === 53 && G > 1 ? M.trim2 : M.trim, { bevel: 1.5, a: s < 0 ? 55 : 80 });
  K.grip(A, 9, 27, 3.6); K.guard(A, 29, [[-4, 0], [-3.4, 6], [0, 8.4], [4, 6.4], [10, 0]], M.trim, { hard: 1 }); const q = A.p(30.6, 0); K.stud(q[0], q[1], 3, M.gem); K.guard(A, 5, [[-5.6, 0], [-4, 3], [-5, 7], [1, 6.4], [4.4, 3.6], [4, 0]], M.trim);
}, { fx: [[80, 22, 15], [22, 64, 13]] });

// 干將劍: the male sword. Wide squared shoulders, tortoise-shell cells, metal still glowing from the furnace
S('7:干將劍', (g, K, o, M, G) => {
  const A = K.axis(13, 87, 93, 7), T = A.len, hot = o.els[0] ? o.el.glow : '#ff7a2c';
  facet(K, A, [[30, 6], [31, 12], [38, 12], [42, 9], [84, 9.4], [T, 0]], K.tint('steel', '#7a4a3a', .24), { ridge: 0, in() {
    K.fill(A.sym([[30, 6], [80, 6], [92, 0]]), A.along(30, 92, 0, K.mix(hot, '#ffe08a', .45), .3, hot, .75, K.shade(hot, .55), 1, '#2a1c1c')); g.lineCap = 'butt';
    for (let i = 0; i < 9; i++) for (const v of [-6, 0, 6]) { const u = 33 + i * 7 + (v ? 3.5 : 0), k = 3.9 - i * .05, p = A.poly([...Array(6)].map((_, j) => [u + Math.cos(j * TAU / 6) * k, v + Math.sin(j * TAU / 6) * k])); if (u < 88) { K.fill(p, K.mix('#4a3e42', '#8a6a5a', v < 0 ? .5 : .1)); K.line(p, 'rgba(255,220,170,.35)', .5); } } } });
  K.grip(A, 8, 27, 4.2, { c: G ? '#5a2a1e' : null }); K.guard(A, 28, [[-4, 0], [-4, 9], [-7, 13], [-6, 17], [3, 17], [5, 12], [3, 8], [4, 0]], G > 1 ? M.trim : 'copper', { hard: 1, bevel: 3 }); for (const s of [-1, 1]) A.at(27.6, s * 9, s * 88, .8, () => K.scroll(0, 3, 9, 0, M.trim, 1.8, s)); const q = A.p(28, 0); K.stud(q[0], q[1], 3.2, hot);
  K.guard(A, 4, [[-5, 0], [-5, 5], [-1, 7.4], [4, 5], [4, 0]], G > 1 ? M.trim : 'copper', { hard: 1, bevel: 2.6 });
}, { fx: [[78, 24, 16], [30, 64, 14]] });

// 莫邪劍: the female sword. Waisted and curved, water-grain steel, crescent guard with a pearl, her cut hair tied to the pommel
S('8:莫邪劍', (g, K, o, M, G) => {
  const A = K.axis(24, 78, 92, 8, -5), T = A.len, P = A.p(5, 0), hair = '#2c2430';
  hair(K, [[P[0] - 2, P[1] - 2], [P[0] + 1, P[1] + 1], [P[0] + 4, P[1] + 3]], 5, t => 34 - t * 6, 4.6, t => 196 - t * 92, hair, { bend: -46, tip: '#54404e' });
  K.ribbon([[P[0], P[1]], [P[0] - 7, P[1] - 8], [P[0] - 8, P[1] - 20], [P[0] - 14, P[1] - 27]], 4.6, M.dye('#c0465a'), {});
  twin(K, A, tab([[27, 4.6], [40, 7.4], [60, 4.8], [80, 6], [T, 0, 1]]), { u0: 27, u1: T, w: 6.4, ramp: K.tint(M.blade, '#8a9ed0', .24), fuller: false, inlay: 0, glint: [.3, .72], in() { for (let i = 0; i < 9; i++) K.line(A.line([[30 + i * 7, -7], [38 + i * 7, -1.5], [36 + i * 7, 2], [44 + i * 7, 7]]), K.al(i % 2 ? '#ffffff' : '#31406a', .5), .9); } });
  K.grip(A, 9, 25, 2.9, { c: G ? '#8a3a50' : null }); K.metal(A.blob([[24, 0], [25, 7], [33, 12.6], [42, 12.8], [36, 10], [31, 5], [30, 0], [31, -5], [36, -10], [42, -12.8], [33, -12.6], [25, -7]]), G > 1 ? M.trim : G ? 'silver' : 'iron', { bevel: 1.8 }); const q = A.p(29, 0); K.ball(q[0], q[1], 3.3, '#f4ecf0', { gloss: 1, sss: o.el.light }); K.guard(A, 5, [[-3, 0], [-2, 3.6], [2, 4], [4, 0]], M.trim);
}, { fx: [[78, 24, 15], [32, 50, 12]] });

// 承影劍: only the hilt is solid; the blade is a rim of light and the shadow it lets fall
S('9:承影劍', (g, K, o, M, G) => {
  const A = K.axis(14, 86, 92, 8), T = A.len, hw = tab([[36, 6.2], [86, 5.4], [T, 0, 1]]), H = [...Array(13)].map((_, i) => { const u = 35 + (T - 35) * i / 12; return [u, hw(u)]; }), P = A.sym(H), l = o.el.light;
  K.back(() => { g.save(); g.translate(7, 9); for (const w of [5, 2.6]) K.line(P, 'rgba(14,16,34,.22)', w); K.fill(P, A.along(30, T, 0, 'rgba(14,16,34,.75)', 1, 'rgba(14,16,34,.42)')); g.restore(); K.fill(P, A.along(35, T, 0, K.al(l, .34), .5, K.al(l, .1), 1, K.al(l, .22))); });
  K.front(() => { for (const s of [-1, 1]) { const L = H.map(e => [e[0], e[1] * s]); K.line(A.poly(L, 1), 'rgba(40,60,90,.5)', 1.7); K.line(A.poly(L, 1), K.al('#ffffff', s < 0 ? .95 : .6), s < 0 ? 1.1 : .7); } K.line(A.line([[40, 0], [T, 0]]), K.al(l, .5), .6); for (const u of [52, 78]) K.fill(A.poly([[u, -6], [u + 6, -6], [u, 6], [u - 6, 6]]), 'rgba(255,255,255,.3)'); });
  hang(K, A, 3, 19); K.grip(A, 10, 29, 4); K.guard(A, 31, [[-3, 0], [-5, 7], [-1, 14], [6, 17], [4, 11], [8, 7], [5, 0]], M.trim, { bevel: 2.6 }); for (const s of [-1, 1]) A.at(31, s * 5, s * 80, .8, () => K.scroll(0, 1, 9, 0, M.trim2, 1.5, s)); K.jade(A.sym([[27.6, 0], [31, 4.2], [37, 0]]), M.jade); K.guard(A, 6, [[-5.4, 0], [-4, 4.6], [0, 6.4], [4.4, 4], [4.4, 0]], M.trim); const q = A.p(5.4, 0); K.stud(q[0], q[1], 2.6, M.gem);
}, { fx: [[70, 30, 15], [26, 60, 12]] });

// 含光劍: two thin rails of steel hold a band of light between them; a lotus-bud guard keeps it shut
S('10:含光劍', (g, K, o, M, G) => {
  const A = K.axis(14, 86, 93, 7), T = A.len, c = o.els[0] ? o.el.glow : '#ffe08a', l = o.el.light;
  for (const s of [-1, 1]) K.metal(A.poly([[34, 3 * s], [34, 7.4 * s], [84, 7.8 * s], [T, 0], [T - 9, 0], [82, 4 * s]]), M.blade, { bevel: 1.4, a: s < 0 ? 50 : 100 });
  K.fill(A.sym([[34, 3], [82, 4], [T - 9, 0]]), A.along(34, T, 0, '#ffffff', .4, l, 1, c)); K.back(() => K.soft(...A.p(66, 0), 30, c, .7)); K.front(() => { K.beam(A.line([[36, 0], [T - 11, 0]]), c, 1.8); K.spark(...A.p(T - 10, 0), 11, l); });
  for (const u of [50, 66]) K.metal(A.sym([[u - 1.6, 8.6], [u + 1.6, 8.6]]), M.trim, { bevel: 1 });
  K.grip(A, 9, 27, 3.4); for (const s of [-1, 1]) K.metal(A.blob([[25, 0], [26, 9 * s], [34, 13 * s], [44, 8 * s], [35, 6 * s], [31, 0]]), M.trim, { bevel: 2 }); K.metal(A.sym([[24, 0], [27, 5], [34, 6], [41, 0]], 1), M.trim, { bevel: 2 }); const q = A.p(32, 0); K.stud(q[0], q[1], 2.6, M.gem);
  K.guard(A, 5, [[-6, 0], [-2, 4.6], [4, 3.4], [4, 0]], M.trim); K.collar(A, 8, 4.4, 2.4, M.trim);
}, { fx: [[84, 34, 13], [26, 62, 12]] });

// 宵練劍: one half is day, one half is night; crescent moon guard opening toward the point
S('11:宵練劍', (g, K, o, M, G) => {
  const A = K.axis(15, 85, 93, 7), T = A.len; hang(K, A, 3, 19, { c: o.els[0] ? M.cord : '#3a4a8a', sway: 5 });
  twin(K, A, tab([[30, 8], [80, 7.4], [T, 0, 1]]), { u0: 30, u1: T, w: 8, bev: .2, fuller: false, damask: 0, inlay: 0, glint: 0, in(b) { K.fill(b.band(-1, 0), A.along(30, T, 0, '#aebccc', .3, '#ffffff', .6, '#d8e2ee', 1, '#ffffff')); K.fill(b.band(0, .84), A.along(30, T, 0, '#0c1030', .5, '#28306e', 1, '#141a44')); for (let i = 0; i < 16; i++) { const q = A.p(K.rr(34, T - 14), K.rr(1.4, 5.4)); K.fill(K.ell(q[0], q[1], K.rr(.35, .9)), '#f4f0ff'); } } });
  K.grip(A, 9, 26, 3.4, { c: '#27305c' });
  const m = [], n = []; for (let i = 0; i <= 14; i++) { const a = -2.15 + 4.3 * i / 14; m.push([40 - Math.cos(a) * 14.4, Math.sin(a) * 15.6]); n.push([42.6 - Math.cos(a * .98) * 11.4, Math.sin(a * .98) * 12.6]); } K.metal(A.poly(m.concat(n.reverse())), G > 2 ? 'gold' : 'silver', { bevel: 2 });
  const q = A.p(28.4, 0); K.stud(q[0], q[1], 2.8, '#cfe0ff'); K.guard(A, 5, [[-3, 0], [-2, 4], [2, 4.4], [4, 0]], M.trim); const p = A.p(3, 0); K.ball(p[0], p[1], 4, '#dfe6ff', { gloss: 1, sss: '#8a9af0' });
}, { fx: [[80, 22, 15], [24, 62, 12]] });

// 赤霄劍: long crimson blade set with nine jewels, sunrise-cloud guard with beads of seven colours, big ring pommel
S('12:赤霄劍', (g, K, o, M, G) => {
  const A = K.axis(16, 84, 94, 6), T = A.len; hoop(K, A, 2, 6.4, 3, M.trim);
  twin(K, A, tab([[29, 6.4], [50, 7.4], [84, 6.6], [T, 0, 1]]), { u0: 29, u1: T, w: 7, ramp: ['#300606', '#8a1a14', '#cc3a24', '#ff9a6a', '#fff0d8'], fuller: false, inlay: 0, light: '#ffb060', bev: .26 });
  for (let i = 0; i < 9; i++) { const q = A.p(40 + i * 6, 0); K.stud(q[0], q[1], 1.9 - i * .08, i % 2 ? '#bfe4cc' : '#ffcf5a', 'gold'); }
  K.grip(A, 9, 26, 3.4, { c: '#f0dcb0' }); K.guard(A, 27, [[-3, 0], [-5, 6], [-1, 9], [-3, 14], [4, 17.6], [6, 12.4], [11, 10.6], [8, 6], [13, 0]], M.trim, { bevel: 2.6 });
  ['#e84a3a', '#f0a030', '#f4e060', '#54c070', '#50b8d8', '#4a6ae0', '#a058d8'].forEach((c, i) => { const v = (i - 3) * 4.3, q = A.p(30.4 - Math.abs(i - 3) * .5, v); K.ball(q[0], q[1], i === 3 ? 2.7 : 1.9, c, { gloss: 1, line: 1 }); }); K.collar(A, 7, 4.4, 2.6, M.trim);
}, { fx: [[76, 24, 17], [40, 48, 13]] });

// 七星龍淵: deep blue channel with the seven stars of the Dipper, blade leaving a dragon's mouth
S('13:七星龍淵', (g, K, o, M, G) => {
  const A = K.axis(12, 88, 93, 7), T = A.len;
  twin(K, A, tab([[34, 9], [82, 8.6], [T, 0, 1]]), { u0: 34, u1: T, w: 9, bev: .24, fuller: false, inlay: 0, damask: 0, glint: [.9], in(b) { K.fill(b.band(-.68, .68), A.along(34, T, 0, '#0a1a3c', .5, '#1d4c84', .85, '#5a9cc8', 1, '#d8f0ff')); for (let i = 0; i < 6; i++) K.line(A.line([[36 + i * 10, -7], [42 + i * 10, -1], [40 + i * 10, 2], [48 + i * 10, 7]]), 'rgba(140,210,255,.35)', 1); K.line(b.band(-.68, .68), 'rgba(6,14,36,.8)', 1); } });
  const st = [[48, -3.4], [54, 1.6], [60.6, -2.6], [67, 1.4], [73, 4.2], [81, 3], [81.4, -3.2]]; K.line(A.poly(st, 1), 'rgba(8,16,40,.8)', 2.2); K.line(A.poly(st, 1), '#ffe08a', 1); st.forEach((e, i) => { const q = A.p(...e); K.ball(q[0], q[1], 2.1, '#ffd24a', { gloss: 1, line: 1 }); if (G > 1 && i % 3 === 0) K.spark(q[0], q[1], 5.5, '#fff4c0'); });
  K.grip(A, 9, 25, 3.8); maw(K, A, 31, 1.04, M.trim, o.els[0] ? M.gem : '#4ab8e8'); K.guard(A, 5, [[-5, 0], [-4, 5], [1, 6.4], [4, 3.4], [4, 0]], M.trim);
}, { fx: [[82, 26, 14], [24, 62, 12]] });

// 青釭劍: Han battle sword, blue-green with a chisel point; it has just gone through an iron ingot
S('14:青釭劍', (g, K, o, M, G) => {
  const A = K.axis(14, 86, 93, 7), T = A.len, P = A.p(2, 0), ir = K.ramp('iron');
  K.ribbon([[P[0], P[1]], [P[0] + 10, P[1] + 4], [P[0] + 20, P[1] - 1], [P[0] + 31, P[1] + 3]], t => 4.6 + 2 * t, M.dye('#2f6a78'), {});
  for (const [u, v, a, r, f] of [[66, -27, 0, 6.6, 1.5], [67, -17.5, 90, 7, 1], [68, -8, 0, 6.6, 1.5], [62, 9.6, 14, 6.6, 1.5], [59, 19, 100, 7, 1], [57.6, 28, 24, 6.6, 1.5]]) A.at(u, v, a, 1, () => { K.ring(0, 0, r * f * .72, r * .72, 0, 3.4, ir[2]); });
  facet(K, A, [[29, 6.6], [92, 6.6], [T, 0]], K.tint('bright', '#1f9a8c', .42), { edge: 2, in(r) { K.fill(A.poly([[92, -7], [T, 0], [92, 7], [88, 0]]), K.al('#eafffa', .7)); if (G > 2) K.beam(A.line([[34, 0], [84, 0]]), o.els[0] ? o.el.glow : '#7af0d8', 1.3); } }); K.spark(...A.p(64, 8), 8, '#ffe8a0'); K.spark(...A.p(68, -7), 6, '#fff4d0');
  K.grip(A, 7, 27, 3.7, { c: '#27424a' }); K.jade(A.sym([[25, 0], [26, 8.4], [29, 9.4], [32, 6], [34, 0]]), M.jade); hoop(K, A, 1, 6, 2.8, M.trim); K.collar(A, 6, 4.6, 2.6, M.trim);
}, { fx: [[80, 20, 14], [30, 58, 12]] });

// 君子劍: upright and plain. Dark blunt-pointed blade with a gold bamboo, stepped square guard, a jade disc on a white cord
S('15:君子劍', (g, K, o, M, G) => {
  const A = K.axis(17, 74, 92, 7), T = A.len, P = A.p(0, 0);
  K.rope([[P[0], P[1]], [P[0] + 6, P[1] + 5], [P[0] + 13, P[1] + 2]], 1.6, '#f0ead8'); const X = P[0] + 21, Y = P[1] + 6; K.rope([[P[0] + 13, P[1] + 2], [X, Y - 4]], 1.6, '#f0ead8'); K.tassel(X, Y + 7, 9, 6, '#f0ead8');
  const ann = K.ell(X, Y, 8.6); ann.moveTo(X + 3, Y); ann.arc(X, Y, 3, 0, TAU, true); K.jade(ann, M.jade, { bevel: 1.6 }); for (let i = 0; i < 8; i++) K.ball(X + Math.cos(i * TAU / 8) * 5.8, Y + Math.sin(i * TAU / 8) * 5.8, .9, K.lit(M.jade, .3), { line: .6 });
  twin(K, A, tab([[25, 6.8], [T - 9, 6.8], [T, 1.4, 1]]), { u0: 25, u1: T, w: 6.8, ramp: K.tint('dark', '#4a5a68', .5), fuller: false, inlay: 0, bev: .16, glint: [.82] });
  K.relief(A.line([[30, 2.6], [50, 1], [84, 1.6]]), 'gold', 1.4); for (const u of [38, 50, 62, 74]) { const s = (u / 12 | 0) % 2 ? 1 : -1, q = A.p(u, 1.3); K.stud(q[0], q[1], .7, '#ffe08a', null, { rim: 0 }); for (const a of [34, 62]) K.leaf(q[0], q[1], A.ang + a * s * .7, 7.4, 2.2, '#e8b840', { vein: 0, line: .8 }); }
  K.grip(A, 6, 21, 3.2, { c: '#e6dfcc', kind: 'coil' }); K.guard(A, 22.6, [[-3, 0], [-3, 7], [-1, 7], [-1, 11], [2.6, 11], [2.6, 7], [4.6, 7], [4.6, 0]], M.trim, { hard: 1, bevel: 1.8 }); K.guard(A, 2, [[-3.4, 0], [-3.4, 4.6], [3.4, 4.6], [3.4, 0]], M.trim, { hard: 1, bevel: 1.8 });
}, { fx: [[82, 26, 14], [38, 40, 12]] });

// 淑女劍: the pair of 君子劍, leaning the other way: needle-slim, a branch of peach blossom for a guard, a silk bow
S('16:淑女劍', (g, K, o, M, G) => {
  const A = K.axis(76, 78, 9, 7), T = A.len, P = A.p(6, 0), Q = A.p(27, 0), pk = M.dye('#e88aa4');
  for (const L of [[[0, 0], [8, 7], [4, 15], [12, 20]], [[0, 0], [-10, 5], [-20, 3], [-30, 10]]]) K.ribbon(L.map(e => [P[0] + e[0], P[1] + e[1]]), t => 4.4 + 3 * t, pk, {});
  twin(K, A, tab([[28, 5], [60, 4.6], [T, 0]]), { u0: 28, u1: T, w: 5, ramp: K.tint('bright', '#f0b8c8', .24), fuller: [32, 72, .9], light: '#ffc0d4', inlay: 0 });
  K.grip(A, 9, 25, 2.9, { c: G ? '#c25a78' : null }); K.tube([A.p(23, -15), A.p(27, -6), A.p(26, 5), A.p(33, 17)], 3.2, 1.6, '#6a4038'); K.tube([A.p(27, 6), A.p(36, 11), A.p(42, 10)], 2, 1, '#6a4038');
  for (const [u, v, r, k] of [[25, -14, 5.6, .1], [40, 10, 4.6, .3], [32, 17, 5.6, 0], [27, 0, 7.6, .16]]) { const q = A.p(u, v); for (let i = 0; i < 5; i++) K.leaf(q[0], q[1], i * 72 + u, r * 1.25, r * 1.2, K.lit(M.dye('#f08aa8'), k), { prof: 'heart', vein: 0, base: '#c23a62' }); for (let i = 0; i < 5; i++) K.ball(q[0] + Math.sin(i * 1.257 + u) * r * .34, q[1] - Math.cos(i * 1.257 + u) * r * .34, r * .11, '#ffe07a', { line: 0 }); }
  const b = A.p(6, 0); for (const s of [-1, 1]) K.cloth(A.blob([[6, 0], [2, 6 * s], [4, 13 * s], [11, 12 * s], [10, 5 * s]]), pk, { bevel: 2, folds: [[...b, ...A.p(6, 6 * s), ...A.p(7, 11 * s), 1.6]] }); K.stud(b[0], b[1], 2.6, G > 1 ? M.jade : '#f4e0e0');
}, { fx: [[24, 26, 14], [74, 50, 12]] });

// 碧血劍: jade blade that has drunk blood; a red vein branches inside, thorns at the guard, one drop at the point
S('17:碧血劍', (g, K, o, M, G) => {
  const A = K.axis(14, 86, 90, 10), T = A.len, hw = tab([[30, 5], [46, 9], [66, 7.4], [T, 0]]), H = [...Array(14)].map((_, i) => { const u = 30 + (T - 30) * i / 13; return [u, hw(u)]; }), e = A.p(T, 0);
  K.jade(A.sym(H), '#3aa87c', { bevel: 3, in() { K.fill(A.poly([[28, 0], ...H.map(k => [k[0], k[1]]), [T, 0]]), 'rgba(4,60,48,.5)'); K.line(A.line([[30, 0], [50, -1], [70, 1], [T - 4, 0]]), '#7a0c18', 3.4); K.line(A.line([[30, 0], [50, -1], [70, 1], [T - 4, 0]]), '#e8283a', 1.7); for (let i = 0; i < 7; i++) { const u = 38 + i * 8, s = i % 2 ? 1 : -1; K.line(A.line([[u, 0], [u + 4, 2.4 * s], [u + 9, 5 * s]]), '#b8162a', 1.4); } } });
  K.line(A.poly(H.map(k => [k[0], -k[1]]), 1), '#e8fff0', 1); K.back(() => K.soft(...A.p(60, 0), 26, '#e8283a', .4));
  K.front(() => K.ball(e[0] - 2, e[1] + 7, 2.4, '#d81c30', { gloss: 1 }));
  for (const s of [-1, 1]) for (const [a, b, u] of [[44, 17, 28], [34, 20, 27], [20, 17, 27]]) K.metal(A.poly([[u - 2, 2 * s], [(u + a) / 2 - 1, (b * .7) * s], [a, b * s], [(u + a) / 2 + 3, b * .5 * s], [u + 4, 2 * s]]), M.trim, { bevel: 1.2 });
  K.grip(A, 8, 26, 3.4, { c: '#5a1420' }); K.guard(A, 28, [[-4, 0], [-2, 6], [3, 6], [9, 0]], M.trim); const q = A.p(29, 0); K.stud(q[0], q[1], 3, '#e0203a'); K.guard(A, 4, [[-8, 0], [-1, 5], [4, 3], [4, 0]], M.trim, { hard: 1 });
}, { fx: [[76, 32, 14], [28, 58, 13]] });

// 金蛇劍: a golden snake: coiled tail for a pommel, scaled body for a grip, hooded head whose blade writhes to the point
S('18:金蛇劍', (g, K, o, M, G) => {
  const A = K.axis(17, 83, 92, 8), T = A.len, r = K.ramp('gold'), w = (u, s) => s * tab([[42, 6], [92, 5.6], [T, 0, 1]])(u) + 4.6 * Math.sin((u - 42) * .215) * tab([[42, 0], [54, 1], [92, .9], [T, 0]])(u);
  const C = [...Array(20)].map((_, i) => { const t = i / 19, a = -2.6 + t * 9.6, q = .5 + t * 10.4; return [18 + Math.cos(a) * q, 81 + Math.sin(a) * q]; }); K.fill(K.ell(18, 81, 9), '#4a2406'); K.tube(C.concat([A.p(20, 2)]), 1.8, 6, '#d8a030', { n: 60 });
  K.blade(A, { u0: 42, u1: T, w: 6, l: u => w(u, -1), r: u => w(u, 1), ramp: K.tint('gold', '#ffb030', .2), fuller: false, inlay: 0, bev: .3, in(b) { b.line(0, '#8a4f10', 1.6); } });
  const p = K.bar(A, 14, 32, 4.2, 4.4, 'gold', {}); K.clip(p, () => { K.scales(p.b, 4.6, '#d8982c', { la: .9 }); K.fill(p, A.across(23, 4.6, 0, 'rgba(255,255,255,.4)', .4, 'rgba(255,255,255,0)', 1, 'rgba(50,16,0,.65)')); });
  const h = A.sym([[27, 4], [31, 11], [37, 12.6], [43, 9], [50, 6.4], [54, 3], [50, 0]], 1); K.metal(h, 'gold', { bevel: 3, in() { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.engrave(A.line([[30 + i * 3, 4 * s], [33 + i * 2.6, 11 * s]]), r[2], .7); } }); K.relief(A.line([[28, 0], [38, 0], [46, 0]]), 'gold', 1.4);
  for (const s of [-1, 1]) { const e = A.p(43.4, 5.4 * s); K.ball(e[0], e[1], 2.3, o.els[0] && o.els[0] !== 'metal' ? M.gem : '#e02a24', { gloss: 1 }); K.fill(K.ell(e[0], e[1], .6, 1.9, A.ang), '#200408'); }
}, { fx: [[80, 24, 14], [30, 54, 12]] });

// 玄鐵重劍: no edge, no point, no ornament worth the name: a slab of black iron with a faint red heart
S('19:玄鐵重劍', (g, K, o, M, G) => {
  const A = K.axis(9, 91, 89, 11), T = A.len, r = K.ramp(['#0b0a0e', '#1e1d24', '#3b3a44', '#74727e', '#c8c4cc']); K.shadow(54, 92, 34, 5, .5);
  const p = A.poly([[30, -14], [33, -16], [T - 5, -15.4], [T, -9], [T + 1, 9], [T - 4, 15.4], [33, 16], [30, 14]]); K.metal(p, r, { bevel: 4.6, matte: 1, in() { for (let i = 0; i < 26; i++) { const e = A.p(K.rr(34, T - 4), K.rr(-13, 13)); K.soft(e[0], e[1], K.rr(2, 6), i % 2 ? '#0a090d' : '#8a8690', .32); } K.fill(A.poly([[46, -15], [56, -15], [46, 15], [36, 15]]), 'rgba(210,214,230,.2)'); K.fill(A.poly([[76, -15], [80, -15], [70, 15], [66, 15]]), 'rgba(210,214,230,.16)'); } });
  const c = o.els[0] ? o.el.glow : '#c83c28', ch = A.poly([[36, -3], [T - 14, -3], [T - 9, 0], [T - 14, 3], [36, 3]]); K.fill(ch, '#0a080c'); K.line(ch, r[3], .8); K.clip(ch, () => { K.line(A.line([[38, 0], [50, -1.5], [62, 1], [76, -1], [T - 12, 0]]), K.al(c, .5), 3.6); K.beam(A.line([[38, 0], [50, -1.5], [62, 1], [76, -1], [T - 12, 0]]), c, .8 + .2 * G); });
  for (const [u, v] of [[44, 15.6], [83, -15.4], [72, 15.4]]) { const e = A.p(u, v), f = A.p(u + 2, v * .72); K.line(K.poly([e, f, A.p(u + 5, v * .6)], 1), r[0], 1.4); }
  K.grip(A, 7, 27, 4.8, { kind: 'leather', c: '#4a3a34' }); K.guard(A, 29, [[-3.6, 0], [-3.6, 17], [3.6, 17], [3.6, 0]], r, { hard: 1, bevel: 2.6, matte: 1 }); for (const v of [-12, 0, 12]) { const q = A.p(29, v); K.stud(q[0], q[1], 2, v ? r[3] : c, 'dark'); } K.guard(A, 4, [[-5, 0], [-5, 7], [4, 7], [4, 0]], r, { hard: 1, bevel: 2.6, matte: 1 }); if (G > 3) K.relief(A.line([[33, -12.4], [T - 6, -12.4]]), 'gold', 1.2);
}, { fx: [[78, 26, 16], [24, 60, 13]], fit: .98 });

// 紫薇軟劍: soft sword. The blade springs up, loops over itself and whips out again
S('20:紫薇軟劍', (g, K, o, M, G) => {
  const c = o.els[0] ? K.mix('#9a6ad8', o.el.glow, .35) : '#9a6ad8', r = K.tint('bright', c, .42), L = [[27, 73], [42, 60], [62, 46], [78, 30], [70, 13], [50, 12], [42, 27], [52, 43], [70, 55], [84, 68], [93, 88]], C = K.curve(L, 90), n = 90;
  const seg = (a, b) => { const q = C.slice(a, b + 1), W = i => 5 * (i > 70 ? Math.pow((n - i) / 20, .7) : 1), e = (s, k) => q.map((p, j) => { const i = a + j, u = C[Math.max(0, i - 1)], v = C[Math.min(n, i + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]), w = W(i) * s * k; return [p[0] - (v[1] - u[1]) / l * w, p[1] + (v[0] - u[0]) / l * w]; }), P = K.poly(e(-1, 1).concat(e(1, 1).reverse())); for (const s of [-1, 1]) K.line(K.poly(e(s, 1), 1), r[0], 2, 'butt'); K.fill(P, r[2]);
    for (let j = 0; j < q.length - 1; j++) { const i = a + j, u = q[j], v = q[j + 1], l = Math.hypot(v[0] - u[0], v[1] - u[1]), k = (-.5 * (v[1] - u[1]) - .86 * (v[0] - u[0])) / l, L1 = e(-1, 1), L0 = e(0, 1), L2 = e(1, 1), sh = Math.pow(Math.abs(Math.sin(i * .11 + .6)), 3); for (const [X, s] of [[L1, 1], [L2, -1]]) { const f = K.poly([X[j], X[j + 1], L0[j + 1], L0[j]]), col = s * k > 0 ? K.mix(r[1], r[2], sh) : K.mix(r[3], r[4], sh); K.fill(f, col); K.line(f, col, .4); } }
    K.line(K.poly(q, 1), K.al(r[4], .8), .8); K.line(K.poly(e(-1, .92), 1), '#ffffff', .7); K.line(K.poly(e(1, .92), 1), K.al(r[4], .7), .6); };
  seg(0, 90); seg(8, 38);
  const A = K.axis(13, 87, 40, 60); K.grip(A, 5, 17, 3.6, { c: '#4c2a70' }); const q = A.p(19, 0);
  for (let i = 0; i < 6; i++) K.leaf(q[0], q[1], A.ang + 30 + i * 60, 11, 6.4, i % 2 ? K.shade('#c07ae0', .12) : '#cc8cec', { prof: 'petal', serr: 5, vein: 3 }); K.stud(q[0], q[1], 2.8, '#ffe07a'); K.guard(A, 3, [[-4, 0], [-2, 4.6], [3, 4], [3.4, 0]], M.trim); hang(K, A, 1, 0 + 12, { sway: 4, s: .7 });
}, { fx: [[56, 28, 13], [26, 50, 12]] });

// 長生劍: grown, not forged. Pale jade blade from a living branch, reishi guard, gourd pommel
S('21:長生劍', (g, K, o, M, G) => {
  const A = K.axis(17, 83, 92, 8), T = A.len, hw = tab([[30, 6], [54, 8], [76, 6.6], [T, 0, 1]]), H = [...Array(14)].map((_, i) => { const u = 30 + (T - 30) * i / 13; return [u, hw(u)]; }), bk = '#7a5638';
  K.jade(A.sym(H), K.mix(M.jade, '#d8f0d0', .35), { bevel: 3, in() { K.fill(A.poly([[28, 0], ...H, [T, 0]]), 'rgba(30,110,80,.32)'); if (G > 1) K.beam(A.line([[34, 0], [84, 0]]), '#8af0a8', 1.2); } }); K.line(A.poly(H.map(k => [k[0], -k[1]]), 1), '#ffffff', 1);
  K.tube([A.p(24, 2), A.p(34, 8.6), A.p(44, 6), A.p(50, -5), A.p(58, -10), A.p(68, -8)], 3.8, 1, bk); K.tube([A.p(43, 7), A.p(52, 11), A.p(60, 9.6)], 2, .9, bk); for (const [u, v, a, l] of [[60, 9, 50, 11], [52, 11, 100, 9], [68, -8, -12, 11], [58, -10, -70, 10], [40, 8, 120, 8]]) { const q = A.p(u, v); K.leaf(q[0], q[1], A.ang + a, l, l * .5, '#5aa850', { prof: 'ovate', vein: 3, bend: 16 }); }
  K.tube([A.p(8, 0), A.p(15, .8), A.p(26, 0)], 7, 6, bk); K.rope([A.p(12, -3.8), A.p(14, 3.8)], 1.5, '#d8b860'); K.rope([A.p(19, -3.8), A.p(21, 3.8)], 1.5, '#d8b860');
  for (const [u, v, w, a] of [[25, -11, 13, -24], [25, 11, 13, 26], [29, 0, 17, 0]]) A.at(u, v, a, 1, () => { const p = K.P(`M${-w / 2} 1 C${-w / 2} -6 ${-w / 4} -8 0 -7 C${w / 4} -8 ${w / 2} -6 ${w / 2} 1 C${w / 3} 4 ${w / 6} 3 0 4.4 C${-w / 6} 3 ${-w / 3} 4 ${-w / 2} 1Z`); K.solid(p, '#b4452c', { hi: '#f0a070', lo: '#5a1a14', bevel: 2, gloss: .5, in() { K.line(K.P(`M${-w * .36} .6 C${-w * .3} -4 ${w * .3} -4 ${w * .36} .6`), '#ffd08a', 1); K.line(K.P(`M${-w / 2} 1 C${-w / 3} 4 ${w / 3} 4 ${w / 2} 1`), '#fbe8b8', 1.8); } }); });
  const a = A.p(6.6, 0), b = A.p(-1.4, 0); K.ball(a[0], a[1], 4, '#d8943c', { gloss: .8 }); K.ball(b[0], b[1], 6.2, '#d8943c', { gloss: .9 }); K.line(K.ell(a[0] - 1.8, a[1] + 1.8, 3, 1.4, 45), '#a8322c', 1.6);
}, { fx: [[78, 24, 15], [26, 54, 12]] });

// 倚天劍: a giant blade leaning on the sky, sunk to the waist in a bank of cloud, crescent peaks for a guard
S('22:倚天劍', (g, K, o, M, G) => {
  const A = K.axis(20, 97, 78, 1), T = A.len; K.back(() => K.soft(60, 34, 36, '#bfe0ff', .45));
  twin(K, A, tab([[36, 9.4], [52, 10.4], [86, 9.4], [T, 0, 1]]), { u0: 36, u1: T, w: 10, bev: .26, fuller: [[40, 92, 1.2, -2.6], [40, 92, 1.2, 2.6]], inlay: .5, light: '#a8dcff', in(b) { K.fill(b.band(-1, 1), A.along(36, T, 0, 'rgba(40,90,170,.5)', .5, 'rgba(120,180,240,.12)', 1, 'rgba(255,255,255,.5)')); } });
  K.grip(A, 8, 30, 4, { c: '#e8eef4' }); K.guard(A, 32, [[-4, 0], [-5, 8], [-1, 15], [9, 23], [6, 15], [12, 12], [8, 7], [15, 0]], M.trim, { bevel: 3, hard: 1 }); for (const s of [-1, 1]) A.at(34, s * 7, s * 62, 1, () => K.scroll(0, 1, 9, 0, M.trim2, 1.6, s)); const q = A.p(34, 0); K.stud(q[0], q[1], 3.4, M.gem);
  K.guard(A, 5, [[-5, 0], [-3, 6], [3, 5], [4, 0]], M.trim); K.cloud(28, 98, 46, '#d6e2f0'); K.cloud(80, 90, 38, '#e6eef8'); K.cloud(60, 60, 26, '#f2f6fc'); K.cloud(32, 42, 20, '#e2eaf4');
}, { fx: [[84, 34, 13], [18, 58, 12]], auraAt: [50, 46] });

// 軒轅劍: the sovereign's gold. Sun, moon, stars and mountains cast into a broad blade, a rayed sun for the guard
S('23:軒轅劍', (g, K, o, M, G) => {
  const A = K.axis(12, 88, 92, 8), T = A.len, r = K.ramp('gold'); hang(K, A, 3, 0 + 18, { sway: 6, c: '#e8b83a' });
  facet(K, A, [[33, 9], [46, 10.4], [80, 9.6], [T - 9, 7.4], [T, 0]], 'gold', { ridge: 0, edge: 2.4, in() { K.fill(A.sym([[33, 6.6], [82, 6], [T - 9, 0]]), A.along(33, T, 0, '#5a1c10', .5, '#8a3a14', 1, '#d89030')); } });
  const at = (u, f) => A.at(u, 0, 0, 1, f); at(49, () => { for (const [y, k] of [[-1, '#e0a030'], [2.6, '#ffd868']]) K.fill(K.P(`M-6 ${y + 4} L-3.6 ${y - 2} L-1.6 ${y + 1} L.6 ${y - 4} L3 ${y + 1} L4.4 ${y - 1} L6 ${y + 4}Z`), k); }); at(61, () => { for (const y of [0, 3]) K.relief(K.P(`M-5 ${y} Q-2.5 ${y - 3} 0 ${y} Q2.5 ${y + 3} 5 ${y}`), 'gold', 1.2); }); at(72, () => { K.fill(K.ell(0, 0, 4.4), '#ffe9a0'); K.fill(K.ell(1.8, -1.2, 3.7), '#8a3a14'); }); { const q = A.p(84, 0); K.ball(q[0], q[1], 4, '#ff8a2a', { gloss: 1, sss: '#ffe08a' }); }
  K.grip(A, 9, 25, 4, { c: '#8a1f1c' }); for (let i = 0; i < 16; i++) { const a = i * TAU / 16, l = i % 2 ? 13 : 18.6; if (Math.abs(Math.cos(a)) > .95) continue; K.metal(A.poly([[31 + Math.cos(a - .17) * 9, Math.sin(a - .17) * 9], [31 + Math.cos(a) * l, Math.sin(a) * l], [31 + Math.cos(a + .17) * 9, Math.sin(a + .17) * 9]]), i % 2 ? 'redgold' : 'gold', { bevel: 1 }); }
  const q = A.p(31, 0); K.metal(K.ell(q[0], q[1], 10.4), 'gold', { bevel: 2.4 }); K.beads([...Array(13)].map((_, i) => [q[0] + Math.cos(i * TAU / 12) * 8, q[1] + Math.sin(i * TAU / 12) * 8]), 13, .8, '#fff2c0'); K.stud(q[0], q[1], 5, '#e8401c', 'redgold'); K.guard(A, 5, [[-6, 0], [-7, 5], [-3, 5], [-1, 8], [3, 6], [4, 0]], 'gold', { hard: 1, bevel: 2 });
}, { fx: [[84, 34, 12], [22, 56, 12]] });

// 誅仙劍: executioner of the array. Cold steel with barbs that point both ways and a cut red spell line
S('24:誅仙劍', (g, K, o, M, G) => {
  const A = K.axis(12, 88, 94, 6), T = A.len, c = '#ff3a34';
  facet(K, A, [[32, 5], [38, 8], [36, 19], [47, 9.4], [50, 7], [58, 7.4], [56, 15.6], [67, 8.4], [70, 6.6], [82, 7.6], [T, 0]], K.tint('bright', '#8a94b0', .3), { edge: 1.8, in() { K.fill(A.sym([[32, 2.2], [88, 1.8], [96, 0]]), '#2a0608'); } });
  K.beam(A.line([[36, 0], [92, 0]]), c, 1.3); for (let u = 42; u < 86; u += 7) K.line(A.line([[u, -2.6], [u + 2.4, 0], [u, 2.6]]), '#ffb0a0', .9);
  K.grip(A, 9, 27, 3.8, { c: '#3a1216' }); K.guard(A, 30, [[-4, 0], [-3, 8], [-9, 15], [-1, 13], [3, 9], [5, 12], [7, 6], [8, 0]], M.trim, { hard: 1, bevel: 2.2 }); const q = A.p(30.6, 0); K.stud(q[0], q[1], 3.2, c); K.guard(A, 4, [[-9, 0], [-3, 3], [-2, 7.4], [4, 4], [4, 0]], M.trim, { hard: 1 });
}, { fx: [[84, 30, 12], [22, 60, 12]] });

// 戮仙劍: broad butcher's blade, both edges cut into tongues of flame, swallow-tailed point
S('25:戮仙劍', (g, K, o, M, G) => {
  const A = K.axis(12, 88, 88, 12), T = A.len, H = [[32, 7]]; for (let i = 0; i < 5; i++) { const u = 34 + i * 11.4, w = 8 + i * 1.5; H.push([u + 2, w - 1.4], [u + 5, w + 1], [u + 10, w + 5.4], [u + 11.2, w + .4]); } H.push([T - 6, 14], [T + 5, 9.6], [T - 1, 5], [T - 7, 0]);
  facet(K, A, H, ['#1e0406', '#5c1012', '#a82c1c', '#f08a4a', '#ffeec0'], { edge: 2, ridge: 0, in() { K.fill(A.blob([[30, 0], [42, 4], [56, 3], [70, 7], [88, 5.6], [T - 9, 0], [88, -5.6], [70, -7], [56, -3], [42, -4]]), A.along(32, T, 0, '#fff0b0', .4, '#ff9a30', 1, '#c02a14')); K.fill(A.blob([[30, 0], [46, 2], [60, 1.4], [80, 0], [60, -1.4], [46, -2]]), '#fffbe0'); } });
  K.grip(A, 9, 27, 4, { c: '#2a1a1c' }); for (const s of [-1, 1]) K.metal(A.blob([[27, 0], [24, 8 * s], [28, 16 * s], [38, 21 * s], [35, 14 * s], [40, 11 * s], [34, 7 * s], [35, 0]]), M.trim, { bevel: 2 }); const q = A.p(30, 0); K.stud(q[0], q[1], 3.8, '#ff6a1c'); K.guard(A, 4, [[-6, 0], [-5, 5], [0, 7], [4, 4], [4, 0]], M.trim);
}, { fx: [[72, 26, 14], [24, 58, 12]] });

// 陷仙劍: the trap. Two bowed edges close around a hollow where a purple whirl waits, chained at the root
S('26:陷仙劍', (g, K, o, M, G) => {
  const A = K.axis(12, 88, 93, 7), T = A.len, r = K.tint('dark', '#6a4a9a', .35), cx = A.p(63, 0);
  { K.fill(A.sym([[38, 0], [48, 8], [63, 11], [78, 8], [92, 0]], 1), '#140620'); for (let j = 0; j < 3; j++) { const L = []; for (let i = 0; i <= 20; i++) { const a = j * TAU / 3 + i * .26, q = 1 + i * .62; L.push(A.p(63 + Math.cos(a) * q * 1.35, Math.sin(a) * q * .72)); } K.wisp(L, 3, j % 2 ? '#8cd83c' : '#a050f0', .95, '#eaffb8', .7); } K.soft(cx[0], cx[1], 7, '#e8c0ff', .9); }
  for (const s of [-1, 1]) K.metal(A.blob([[32, 2 * s], [36, 9 * s], [48, 13 * s], [63, 16 * s], [77, 13 * s], [90, 6.6 * s], [T, 0], [88, 0], [77, 5.6 * s], [63, 8.4 * s], [50, 5.6 * s], [42, 0]]), r, { bevel: 2.4, a: s < 0 ? 55 : 95 });
  for (const s of [-1, 1]) for (const u of [54, 63, 72]) K.bit(...A.p(u, 8.6 * s), A.ang - 90 * s, 5.4, 3.4, '#d8c8f0');
  K.grip(A, 9, 27, 3.8, { c: '#3a2454' }); for (const s of [-1, 1]) K.metal(A.blob([[28, 0], [25, 8 * s], [31, 15 * s], [40, 15 * s], [34, 11 * s], [35, 5 * s], [38, 0]]), M.trim, { bevel: 2 }); const q = A.p(32, 0); K.ball(q[0], q[1], 3.6, '#9ae04a', { gloss: 1 }); K.fill(K.ell(q[0], q[1], .9, 3, A.ang), '#160a20');
  const e = A.p(3, 0); for (let i = 0; i < 6; i++) K.ring(e[0] + 3 + i * 4.6, e[1] + 3 + 3 * Math.sin(i * .9), 2.9, i % 2 ? 1.2 : 2.1, i * 12, 1.3, '#8a84a0'); K.guard(A, 4, [[-5, 0], [-3, 5.4], [3, 5], [4, 0]], M.trim);
}, { fx: [[84, 32, 12], [22, 58, 11]] });

// 絕仙劍: a blade already broken into five shards, held in line by one bolt of lightning
S('27:絕仙劍', (g, K, o, M, G) => {
  const A = K.axis(11, 89, 92, 8), T = A.len, c = o.els[0] ? o.el.glow : '#9a74f0', r = K.tint('bright', '#7a6ad0', .32); K.back(() => K.soft(...A.p(66, 0), 34, c, .6));
  const hw = tab([[31, 8.6], [84, 8.6], [T + 4, 0, 1]]), off = [0, 2.6, -2.8, 2, -.6], cut = [[31, 31], [40, 50], [60, 52], [66, 76], [86, 78], [T + 4, T + 4]], sh = off.map((_, i) => { const [a, b] = cut[i], [c1, d] = cut[i + 1], e = i ? 2 : 0, w = u => hw(u), m = (d + c1) / 2; return [[a + e, -w(a)], [a + e + (b - a) * .4, 0], [b + e, w(b)], [d - e, w(d)], [m - e + (i % 2 ? 2 : -2), 0], [c1 - e, -w(c1)]]; });
  sh.forEach((L, i) => { const q = L.map(e => [e[0], e[1] + off[i]]), P = A.poly(q), m = off[i]; K.fill(P, r[2]); K.clip(P, () => { K.fill(A.poly([[28, m], [T + 6, m], [T + 6, -16], [28, -16]]), A.along(L[0][0], L[0][0] + 16, 0, r[3], .5, r[4], 1, r[3])); K.fill(A.poly([[28, m], [T + 6, m], [T + 6, 16], [28, 16]]), A.along(L[0][0], L[0][0] + 16, 0, r[1], .5, r[2], 1, r[0])); K.line(P, K.al(r[4], .8), 2.2); }); K.line(P, r[0], .9); });
  K.front(() => { const L = [30, 38, 47, 55, 64, 71, 80, 88, T].map((u, i) => A.p(u, i % 2 ? 2.8 : -2.8)); K.beam(K.poly(L, 1), c, 1); });
  for (const [u, v, k] of [[57, 17, 2.4], [74, -16, 2], [49, -16, 1.6]]) K.gem([[u, v - k], [u + k * 1.8, v], [u, v + k], [u - k, v]].map(e => A.p(...e)), '#d8d0ff', {});
  K.grip(A, 9, 26, 3.8, { c: '#2a2250' }); K.guard(A, 29, [[-4, 0], [-2, 7], [-6, 9], [2, 19], [1, 11], [7, 13], [5, 6], [6, 0]], M.trim, { hard: 1, bevel: 2 }); const q = A.p(29.6, 0); K.stud(q[0], q[1], 3.2, M.gem); K.guard(A, 4, [[-7, 0], [-4, 4], [-1, 7], [4, 4], [4, 0]], M.trim, { hard: 1 });
}, { fx: [[84, 36, 13], [22, 58, 12]] });

// ---- fixed swords ----
// 木劍: carved from one plank with a kitchen knife, twine grip, a split and a knot in the wood
defFixed('woodSword', (g, K, o) => {
  const A = K.axis(13, 87, 90, 10), c = '#b98a52', P = A.poly([[29, -6.6], [90, -7], [104, -4], [109, 1], [102, 5], [90, 7], [29, 6.8]]); K.shadow(54, 90, 30, 4, .3);
  K.solid(A.poly([[4, -4.6], [29, -3.8], [29, 3.8], [4, 4.8], [1, 0]]), K.shade(c, .12), { bevel: 2 }); K.solid(P, c, { bevel: 2.6, hi: '#e8c48c', lo: '#6e4722', in() { K.fill(A.poly([[28, 0], [110, 0], [100, 8], [28, 9]]), 'rgba(70,36,10,.32)'); for (let i = 0; i < 9; i++) { const v = -6 + i * 1.6; K.line(A.line([[28, v], [52, v + K.rr(-1, 1)], [68, v * (v < 0 ? 1.4 : .8)], [108, v * .6]]), K.al(i % 2 ? '#6a4018' : '#f4d8a0', .5), .8); } const q = A.p(66, 2.4); K.fill(K.ell(q[0], q[1], 3, 1.9, -45), '#6a3c18'); K.line(K.ell(q[0], q[1], 4.2, 2.9, -45), 'rgba(80,44,14,.7)', .8); } });
  K.line(A.line([[30, 0], [58, 0], [96, .4]]), '#f6dcaa', 1); K.line(A.line([[31, 3], [40, 2.4], [49, 3.2]]), '#3a1e0c', 1.3); for (const u of [78, 88]) K.fill(A.poly([[u, 7.6], [u + 1, 4.6], [u + 3.4, 7.6]]), '#7a4c22');
  K.solid(A.poly([[26, -13], [31, -12], [31, 12.6], [26, 13.4]]), K.shade(c, .2), { mat: 'wood', bevel: 2, vert: 0 }); for (const s of [[1, -1], [-1, 1]]) K.rope([A.p(25, 6 * s[0]), A.p(32, 6 * s[1])], 2, '#d8c49a'); for (let u = 8; u < 24; u += 2.6) K.rope([A.p(u, -4.8), A.p(u + 1.2, 4.8)], 2.2, u % 5 > 2.4 ? '#c8b080' : '#d8c49a');
}, { cat: 'sword', base: '0:青鋒劍', fx: [[76, 26, 14]] });

// 玄鐵長劍: dark long sword with an unsharpened root, two lugs and a leather-wrapped long hilt
defFixed('eq_wp_02', (g, K, o) => {
  const M = o.mat, A = K.axis(11, 89, 94, 6), T = A.len; twin(K, A, tab([[34, 5], [47, 5], [49, 7], [90, 5.8], [T, 0, 1]]), { u0: 34, u1: T, w: 6.6, ramp: K.tint('dark', '#8a93a8', .42), fuller: [38, 90, 1.5], glint: [.44, .8] });
  K.metal(A.sym([[43, 4], [46, 11], [50, 4.6]]), 'dark', { bevel: 1.4 }); K.grip(A, 7, 31, 3.6, { kind: 'leather', c: '#3f3a42' }); K.collar(A, 18, 4.6, 2.6, M.trim); K.guard(A, 33, [[-2.4, 0], [-1, 10], [-4, 16.4], [1, 17], [3.4, 10], [3, 0]], 'steel', { hard: 1, bevel: 2 }); const q = A.p(33, 0); K.stud(q[0], q[1], 2.6, M.gem); K.guard(A, 4, [[-6, 0], [-1, 6.4], [4, 3.6], [4, 0]], 'steel', { hard: 1, bevel: 2 });
}, { cat: 'sword', base: '19:玄鐵重劍', fx: [[78, 24, 14]], fit: 1, dx: 0 });

// 青竹蜂雲靈劍: living bamboo hardened into a blade, and its swarm of small flying copies
defFixed('eq_wp_06', (g, K, o) => {
  const M = o.mat, bam = (A, u0, T, w, big) => { const hw = tab([[u0, w], [T - w * 3, w * .92], [T, 0]]), H = [...Array(12)].map((_, i) => { const u = u0 + (T - u0) * i / 11; return [u, hw(u)]; }), P = A.sym(H); K.fill(P, '#2f8a4c'); K.clip(P, () => { K.fill(A.poly([[u0 - 2, 0], [T, 0], [T, -w * 1.2], [u0 - 2, -w * 1.2]]), A.along(u0, T, 0, '#5cc06c', .4, '#c8f8b0', .7, '#74d080', 1, '#f4ffe0')); K.fill(A.poly([[u0 - 2, 0], [T, 0], [T, w * 1.2], [u0 - 2, w * 1.2]]), A.along(u0, T, 0, '#17522e', .5, '#3a9a58', 1, '#9ae0a0')); for (let i = 1; i < 5; i++) { const u = u0 + (T - u0) * i / 5.4; K.line(A.line([[u, -w * 1.1], [u + w * .3, 0], [u, w * 1.1]]), '#123c20', w * .3); K.line(A.line([[u + w * .26, -w * 1.1], [u + w * .56, 0], [u + w * .26, w * 1.1]]), '#e8ffc8', w * .2); } if (big) K.line(P, 'rgba(240,255,220,.8)', 1.6); }); K.line(P, '#0c2c18', .9); };
  for (const [x, y, s] of [[22, 40, 26], [36, 22, 22], [64, 84, 26], [82, 66, 20], [54, 20, 15]]) { const B = K.axis(x, y, x + s * .7, y - s * .7); K.back(() => K.wisp([[x - 15, y + 17], [x - 7, y + 6], [x, y]], 3, '#8af0a0', .6)); bam(B, 6, s, 2.3); K.metal(B.sym([[4, 3.6], [6.4, 3.6]]), 'gold', { bevel: .6 }); K.bar(B, 0, 4, 1.2, 1.2, '#3a5a30', {}); }
  const A = K.axis(14, 86, 92, 8); bam(A, 32, A.len, 7.6, 1); K.bar(A, 7, 28, 3.5, 3.5, '#4a7a3a', { grain: 'bamboo', step: 7 }); for (const s of [-1, 1]) for (const [a, l] of [[34, 18], [74, 15], [112, 11]]) { const q = A.p(29, 1.6 * s); K.leaf(q[0], q[1], A.ang + a * s, l, 5.6, a > 40 ? '#4aa04c' : '#74c860', { vein: 2 }); } const q = A.p(30, 0); K.stud(q[0], q[1], 3.2, M.jade, 'gold'); K.guard(A, 5, [[-3, 0], [-2, 4.6], [3, 4], [3, 0]], 'gold');
}, { cat: 'sword', base: '0:青鋒劍', fx: 0, fit: .98 });

// 天師桃木雷符劍: red peach wood, a yellow talisman wound around the blade, copper coins on red string
defFixed('eq_wp_07', (g, K, o) => {
  const A = K.axis(14, 86, 92, 8), T = A.len, c = '#a8482a', P = A.sym([[30, 7], [84, 7], [T, 0]]);
  K.solid(P, c, { bevel: 2, hi: '#e89a68', lo: '#5a1c12', in() { K.fill(A.poly([[28, 0], [T, 0], [84, 8], [28, 8]]), 'rgba(60,10,6,.4)'); for (let i = 0; i < 7; i++) K.line(A.line([[28, -6 + i * 2], [60, -5.4 + i * 1.8], [T, -2 + i * .6]]), K.al(i % 2 ? '#5a1c10' : '#f0b080', .45), .7); } }); K.line(A.line([[30, 0], [T - 1, 0]]), '#f4c49a', 1);
  K.bolt(...A.p(74, 0), ...A.p(T - 2, 0), '#a88cf8', 1, 3); const tp = [A.p(44, -11), A.p(47, -4), A.p(55, 4), A.p(56, 14), A.p(50, 24)]; K.ribbon(tp, 12.5, '#ecc452', { tail: 0, turns: 1.4 });
  for (const w of [2.4, 1.1]) { K.line(K.blob([A.p(47, -5), A.p(53, -1), A.p(51, 3), A.p(57, 5), A.p(53, 10), A.p(57, 15), A.p(51, 20)], 1), w > 2 ? 'rgba(120,20,10,.35)' : '#c0241a', w); } for (const [u, v] of [[48.6, -2], [56, 9]]) K.line(A.poly([[u, v - 2.4], [u + 1.6, v + 2.4]], 1), '#c0241a', 1.4);
  K.grip(A, 8, 27, 3.6, { kind: 'cross', c: '#b02a20' }); K.solid(A.sym([[25, 5], [24, 15], [28, 17], [32, 13], [31, 5]]), '#7a2c1c', { bevel: 2, hi: '#d8825a' }); const q = A.p(28.4, 0); K.at(q[0], q[1], 0, 1, () => { K.metal(K.ell(0, 0, 6), 'brass', { bevel: 1.4 }); K.fill(K.ell(0, 0, 4), '#f0e6d0'); K.fill(K.P('M0 -4 A4 4 0 0 1 0 4 A2 2 0 0 1 0 0 A2 2 0 0 0 0 -4Z'), '#1c1418'); K.fill(K.ell(0, -2, .8), '#1c1418'); K.fill(K.ell(0, 2, .8), '#f0e6d0'); });
  const e = A.p(4, 0); K.line(K.blob([e, [e[0] + 10, e[1] + 6], [e[0] + 24, e[1] + 2], [e[0] + 36, e[1] + 6]], 1), '#b8281e', 1.6); for (let i = 0; i < 4; i++) { const x = e[0] + 9 + i * 8.4, y = e[1] + [5.6, 5.4, 3, 4.4][i]; K.metal(K.ell(x, y, 4.6, 4.3), 'brass', { bevel: 1.2 }); K.fill(K.rrect(x - 1.4, y - 1.4, 2.8, 2.8, .3), '#3a1808'); } K.solid(A.sym([[0, 0], [1, 5], [6, 5], [8, 0]]), '#7a2c1c', { bevel: 2 });
}, { cat: 'sword', base: '13:七星龍淵', fx: [[82, 20, 14], [24, 54, 13]] });

// 庚金太白誅邪劍: white gold cut like a crystal, the morning star for a guard, a split lit core
defFixed('eq_wp_14', (g, K, o) => {
  const M = o.mat, A = K.axis(12, 88, 93, 7), T = A.len, w = ['#3a2c1c', '#8a7a5c', '#dccfae', '#fffaea', '#ffffff']; hang(K, A, 3, 17, { sway: 6, c: '#f4ead0' });
  facet(K, A, [[34, 5], [40, 11.6], [52, 8], [78, 8.6], [84, 11.6], [T, 0]], w, { edge: 2.2, in() { K.fill(A.sym([[36, 1.6], [44, 5], [50, 3], [80, 3.4], [86, 5], [T - 10, 0]]), A.along(36, T, 0, '#ffd45a', .5, '#fff6c8', 1, '#ffb82a')); } }); K.relief(A.sym([[36, 1.6], [44, 5], [50, 3], [80, 3.4], [86, 5], [T - 10, 0]]), 'gold', 1.1); K.front(() => K.beam(A.line([[48, 0], [T - 14, 0]]), '#ffcf50', 1));
  K.grip(A, 9, 26, 3.8, { c: '#e8dcc0' }); const q = A.p(32, 0); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, l = i % 4 === 2 ? 23 : i % 2 ? 11.6 : 13; for (const s of [-1, 1]) K.fill(A.poly([[32, 0], [32 + Math.cos(a) * l, Math.sin(a) * l], [32 + Math.cos(a + s * .4) * 5.6, Math.sin(a + s * .4) * 5.6]]), s * Math.cos(a + .2) > 0 ? '#fff4c4' : '#a8701c'); } K.stud(q[0], q[1], 4.2, '#fff8dc', 'gold'); K.front(() => K.spark(q[0], q[1], 9, '#fff8d0')); K.guard(A, 4, [[-8, 0], [-2, 3.4], [-1, 7], [4, 4], [4, 0]], 'gold', { hard: 1 });
}, { cat: 'sword', base: '24:誅仙劍', fx: [[84, 32, 13]] });


// =====================================================================================================
// mounts: shared anatomy. Everything is given as points in the animal's own frame (it looks to the left) and
// placed by rig(); a flipped animal keeps the light on the left because only the points are mirrored.
// =====================================================================================================
const rig = (K, x, y, s, rot, flip) => {
  const f = flip ? -1 : 1, a = (rot || 0) * f * RAD, C = Math.cos(a) * s, N = Math.sin(a) * s, T = (u, v) => [x + u * f * C - v * N, y + u * f * N + v * C];
  return Object.assign(T, { s, f, m: L => L.map(e => T(e[0], e[1])), b: (L, o) => K.blob(L.map(e => T(e[0], e[1])), o), p: (L, o) => K.poly(L.map(e => T(e[0], e[1])), o), a: d => (d + (rot || 0)) * f });
};
const wfn = w => t => { const i = Math.min(w.length - 2, t * (w.length - 1) | 0), k = t * (w.length - 1) - i; return (w[i] + (w[i + 1] - w[i]) * k) / 2; };
/** Limb outline (points) from joints and full widths at the joints. */
const limb = (K, J, w) => { const f = wfn(w); return K.offset(J, t => -f(t), 26).concat(K.offset(J, f, 26).reverse()); };
/** One coat over many overlapping outlines: shared gradient, one silhouette line, no seams. L = [points, smooth?]. o: box, soft: [[x, y, r, amount]], in. */
function hide(K, L, c, o) {
  o = o || {}; const g = K.g, U = new Path2D(), P = L.map(e => { const sm = e.sm, q = e; let a = 0; for (let i = 0; i < q.length; i++) { const u = q[i], v = q[(i + 1) % q.length]; a += u[0] * v[1] - v[0] * u[1]; } const r = a < 0 ? q.slice().reverse() : q, p = sm ? K.blob(r) : K.poly(r); U.addPath(p); return p; });
  const b = o.box || P.reduce((m, p) => [Math.min(m[0], p.b[0]), Math.min(m[1], p.b[1]), Math.max(m[2], p.b[2]), Math.max(m[3], p.b[3])], [99, 99, 0, 0]), G = K.lin(b[0], b[1], b[0] + (b[2] - b[0]) * .55, b[3], 0, K.lit(c, .42), .4, c, .75, K.shade(c, .22), 1, K.shade(c, .46));
  for (const p of P) K.line(p, K.shade(c, .84), o.line || 1.9); for (const p of P) K.fill(p, G);
  g.save(); g.clip(U); if (o.in) { g.save(); o.in(b); g.restore(); } for (const e of o.soft || []) K.soft(e[0], e[1], e[2], e[3] > 0 ? K.lit(c, .8) : K.shade(c, .75), Math.abs(e[3])); g.restore(); U.b = b; return U;
}
const sm = L => { L.sm = 1; return L; };
/** Coat colour by grade: dusty and dull for 凡, clear from 黃 on. */
const pelt = (K, o, c) => o.g ? K.sat(c, 1 + .05 * o.g) : K.mix(K.sat(c, .82), '#83745f', .14);
/** Hair, mane or ruff: like K.locks, with the strands of a lock batched into two strokes. dir and len may be functions of 0–1. */
function hair(K, pts, n, len, w, dir, c, q) {
  q = q || {}; const g = K.g, C = K.curve(pts, n), f = v => typeof v === 'function' ? v : () => v, D = f(dir), N = f(len), b = q.bend == null ? 30 : q.bend, dk = K.al(K.shade(c, .8), .8), s1 = K.al(K.shade(c, .65), .45), s2 = K.al(K.lit(c, .75), .6); g.lineCap = g.lineJoin = 'round';
  for (let i = 0; i <= n; i++) { const t = i / n, a = D(t) + K.rr(-7, 7), l = N(t) * K.rr(.82, 1.12), [x, y] = C[i], r0 = (a - b * .3) * RAD, r1 = (a + b * .6) * RAD, mx = x + Math.sin(r0) * l * .5, my = y - Math.cos(r0) * l * .5, X = mx + Math.sin(r1) * l * .5, Y = my - Math.cos(r1) * l * .5, k = i % 2 ? c : K.lit(c, .14), p = K.lock(x, y, mx, my, X, Y, w * .5);
    g.strokeStyle = dk; g.lineWidth = 1.1; g.stroke(p); g.fillStyle = K.lin(x, y, X, Y, 0, K.shade(k, .3), .4, k, 1, q.tip || K.shade(k, .1)); g.fill(p); g.lineWidth = .6;
    for (const [L, col] of [[[-.34, -.14], s2], [[.08, .26, .4], s1]]) { g.strokeStyle = col; g.beginPath(); for (const e of L) { const u = Math.cos(a * RAD) * w * e, v = Math.sin(a * RAD) * w * e; g.moveTo(x + u * .6, y + v * .6); g.quadraticCurveTo(mx + u, my + v, X - (X - mx) * Math.abs(e) * .5, Y - (Y - my) * Math.abs(e) * .5); } g.stroke(); } }
}
/** Overlapping scales, one path a row: cheap enough for a whole body. */
function scaly(K, b, s, c) {
  const g = K.g, w = b[2] - b[0], h = b[3] - b[1]; let j = 0; for (let y = b[3] + s; y > b[1] - s; y -= s * .62, j++) { const p = new Path2D(), q = new Path2D(), t = (y - b[1]) / h, k = v => v < .5 ? K.lit(c, (.5 - v) * .8) : K.shade(c, (v - .5) * .9);
    for (let x = b[0] - s + (j % 2) * s * .5; x < b[2] + s; x += s) { p.moveTo(x - s * .52, y - s * .5); p.quadraticCurveTo(x - s * .5, y + s * .35, x, y + s * .6); p.quadraticCurveTo(x + s * .5, y + s * .35, x + s * .52, y - s * .5); q.moveTo(x - s * .36, y); q.quadraticCurveTo(x - s * .28, y + s * .3, x, y + s * .44); }
    g.fillStyle = K.lin(b[0], y, b[2], y, 0, k(t * .5), 1, k(.5 + t * .5)); g.fill(p); g.strokeStyle = K.al(K.shade(c, .75), .75); g.lineWidth = Math.min(.9, s * .11); g.stroke(p); g.strokeStyle = K.al(K.lit(c, .8), .6); g.lineWidth = Math.min(.9, s * .1); g.stroke(q); }
}
/** Flight feather without gradients: outline, two vanes, quill. */
function plume(K, x, y, a, len, w, c) {
  const S = Math.sin(a * RAD), C = Math.cos(a * RAD), P = (u, v) => [x + S * u + C * v, y - C * u + S * v], half = s => { const p = new Path2D(), m = (f, ...e) => p[f](...e.flat()); m('moveTo', P(0, 0)); m('bezierCurveTo', P(len * .2, w * .62 * s), P(len * .8, w * .66 * s), P(len, w * .08 * s)); m('lineTo', P(0, 0)); return p; }, up = -.6 * C - .8 * S > 0 ? 1 : -1, g = K.g, A = half(up), B = half(-up);
  g.lineJoin = 'round'; g.lineWidth = 1.5; g.strokeStyle = K.shade(c, .75); g.stroke(A); g.stroke(B); g.fillStyle = K.lit(c, .2); g.fill(A); g.fillStyle = K.shade(c, .22); g.fill(B); K.line(K.poly([P(0, 0), P(len * .92, 0)], 1), K.al(K.lit(c, .7), .8), .7);
}
/** Horse head in profile, poll at the origin, about 46 long. q: c, dark (points), blaze, muz, ear [len, w], eye, open (mouth), tack, ring (pale eye ring). */
function horse(K, o, T, q) {
  const c = q.c, s = T.s, G = o.g, M = o.mat, dk = q.dark || K.shade(c, .6), e = q.ear || [15, 7.4], P = (u, v) => T(u, v), ep = P(3, 0), en = P(-1.5, 1);
  K.leaf(en[0], en[1], T.a(-14), e[0] * .92 * s, e[1] * .8 * s, K.shade(c, .34), { prof: 'ovate', vein: 0, bend: 10 * T.f, line: 1 });
  if (q.open) { K.solid(T.b([[-10, 34], [-20, 43], [-27, 51], [-24, 55], [-17, 53], [-8, 43], [-2, 36]]), K.shade(c, .14), { bevel: 2 * s }); K.fill(T.b([[-9, 33], [-21, 43], [-27, 48], [-20, 48], [-8, 38]]), '#6a2028'); K.fill(T.p([[-29, 44], [-25, 49], [-22, 45]]), '#f4ecdc'); }
  const H = T.b([[2, -1], [-5, 1], [-11, 8], [-20, 21], [-28, 31], [-33.5, 37], [-34, 41.5], [-30, 45], [-25, 45.6], [-21, 42.6], [-14, 38], [-5, 35.5], [3, 30], [8, 21], [8.5, 11], [7, 3]]);
  const S = (u, v, r, col, a) => K.soft(...P(u, v), r * s, col, a), L = K.lit(c, .8), D = K.shade(c, .7);
  K.solid(H, c, { bevel: 4 * s, hi: K.lit(c, .42), lo: K.shade(c, .4), in() {
    S(-29, 40, 13, q.muz || dk, .85); S(-24, 36, 8, q.muz || dk, .4); S(1, 20, 11, L, .4); S(-14, 27, 8, D, .5); S(6, 27, 9, D, .45); S(-11, 14, 8, D, .35); S(-14, 11, 6, L, .6);
    if (q.ring) S(-7, 12, 8, q.ring, .95); if (q.blaze) K.fill(T.b(q.blaze), '#fbf6ec'); if (q.in) q.in(P);
    K.line(T.b([[5.5, 9], [8, 19], [3, 28], [-6, 33]], 1), K.al(D, .5), 1.8 * s); K.line(T.b([[4, 9], [6.4, 19], [1.6, 27], [-6, 31.6]], 1), K.al(L, .5), 1 * s); K.line(T.b([[-10, 18], [-17, 27], [-23, 33]], 1), K.al(L, .55), 1.4 * s);
  } });
  K.fill(T.b([[-31.6, 35], [-29, 34.6], [-27.6, 37], [-29.6, 39.4], [-31.6, 38]]), '#140c10'); K.line(T.b([[-28, 33.4], [-26, 36], [-28, 40]], 1), K.al(K.lit(c, .6), .7), .9 * s);
  if (!q.open) K.line(T.b([[-31.4, 43], [-27, 41.6], [-22, 39.4]], 1), K.al('#1a1014', .8), 1.1 * s);
  const y = P(-7, 11.6); if (q.shut) { K.line(T.b([[-11, 12], [-7.4, 14.6], [-3.4, 12]], 1), '#1a1014', 1.7 * s); K.line(T.b([[-11.4, 9.4], [-7, 8.6], [-3, 10]], 1), K.al(D, .8), 1.2 * s); } else { K.eye(y[0], y[1], 3.6 * s, q.eye || '#5a3018', { rot: T.a(q.er == null ? 36 : q.er) + (T.f < 0 ? 180 : 0), white: '#20141a' }); K.line(T.b([[-12, 9.4], [-7.6, 6.8], [-2.6, 9]], 1), K.al(D, .8), 1.1 * s); }
  if (q.tack !== 0) {                                                 // halter: rope, leather and brass, silk and silver, gold with stones
    const tc = G > 1 ? M.cord : G ? '#6a3520' : '#b09a70', w = 2.5 * s, B = (L, k) => { K.line(T.b(L, 1), K.shade(tc, .75), w + 1.2); K.line(T.b(L, 1), tc, w); K.line(T.b(L, 1), K.lit(tc, .5), w * .3); };
    B([[-22.4, 24], [-17.6, 31.4], [-13.6, 38.4]]); B([[-9.6, 6], [-2, 5.6], [6.8, 5]]); B([[3.6, 5], [.6, 20], [-15.4, 34]]); if (G) for (const e of [[-15.8, 34, 2.3], [3.2, 5.4, 1.9]]) { const z = P(e[0], e[1]); K.stud(z[0], z[1], e[2] * s, G > 1 ? M.gem : '#c09030', M.trim); }
    if (G > 1) { K.relief(T.b([[-10, 6], [-14, 13], [-21.6, 24]], 1), M.trim, 1.3 * s); const z = P(-11.6, 9.6); K.stud(z[0], z[1], 2.1 * s, M.gem, M.trim); } if (G > 2) { const z = P(4, 6); K.tassel(z[0], z[1], 12 * s, 5 * s, M.cord); }
  }
  K.leaf(ep[0], ep[1], T.a(q.back ? 60 : 12), e[0] * s, e[1] * s, c, { prof: 'ovate', vein: 0, bend: 14 * T.f, fold: .7 }); const z = P(3.4, -1.6); K.leaf(z[0], z[1], T.a(q.back ? 62 : 14), e[0] * .7 * s, e[1] * .5 * s, K.shade(q.inner || c, .5), { prof: 'ovate', vein: 0, bend: 12 * T.f, line: 0, sheen: 0 });
}
/** Leg with a hoof ('hoof', 'cleft') or a paw. J = joints, W = widths. Returns the outline for hide() and keeps the foot for later. */
const LW = { h: [13, 8.4, 4, 3.2, 3], f: [10, 6.4, 4.2, 3.2, 3] };
function hoof(K, J, c, r, cleft) { const a = J[J.length - 2], b = J[J.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, P = (u, v) => [b[0] + ux * u - uy * v, b[1] + uy * u + ux * v], p = K.poly([P(-.4, -r * .62), P(r * 1.15, -r), P(r * 1.15, r * .95), P(-.4, r * .62)]); K.solid(p, c, { bevel: .8, line: 1.4 }); if (cleft) K.line(K.poly([P(r * .2, 0), P(r * 1.2, 0)], 1), '#140c10', .8); }
/** Full animal looking left inside a 100 box. q: far / near legs (joint lists), torso (points), neck (joints) nw (widths), c, soft, in. */
function beast(K, q) {
  const T = q.T, c = q.c, f = K.shade(c, .4), w = q.lw || LW, ht = q.hoof || '#2a2024', r = q.hr || 2.5;
  hide(K, q.far.map((J, i) => limb(K, T.m(J), i ? w.f : w.h)), f, { line: 1.7 }); q.far.forEach(J => q.paw ? paw(K, T.m(J), K.shade(q.sock || c, .35), q.paw) : hoof(K, T.m(J), K.shade(ht, .3), r, q.cleft)); if (q.mid) q.mid();
  const U = hide(K, [sm(T.m(q.torso)), limb(K, T.m(q.neck), q.nw || [20, 14, 9])].concat(q.near.map((J, i) => limb(K, T.m(J), i ? w.f : w.h))), c, { in: q.in, soft: (q.soft || [[40, 46, 11, .4], [68, 46, 10, .45], [54, 58, 13, -.4], [47, 51, 8, -.22], [33, 38, 8, .3]]).map(e => T(e[0], e[1]).concat([e[2], e[3]])) });
  q.near.forEach(J => q.paw ? paw(K, T.m(J), q.sock || c, q.paw) : hoof(K, T.m(J), ht, r, q.cleft)); return U;
}
const paw = (K, J, c, r) => { const b = J[J.length - 1], a = J[0], d = b[0] < 50 ? -1 : 1; K.solid(K.ell(b[0] - r * .2 * 1, b[1], r * 1.3, r * .85), c, { bevel: 1, line: 1.4 }); for (const k of [-.55, .1]) K.line(K.poly([[b[0] + k * r, b[1]], [b[0] + k * r - .2, b[1] + r * .8]], 1), K.shade(c, .7), .7); };
const TOR = [[37, 37], [52, 39.6], [66, 37.6], [75, 43], [75, 53], [67, 60], [53, 61], [38, 60], [29, 53], [29, 43]];
const N1 = (n, f, q) => def('mount', n, (g, K, o) => f(g, K, o, o.mat, o.g), Object.assign({ fx: [[86, 24, 12], [14, 78, 11]] }, q));
/** Antler: beam and tines. L[0] = beam points, the rest tines. */
const horn = (K, L, w, c) => { K.tube(L[0], w, w * .4, c, { n: 24 }); for (const e of L.slice(1)) K.tube(e, w * .7, .7, c, { n: 12 }); };

// 老青驢: old grey donkey dozing on its feet: ears like oars, pale muzzle, a straw in its mouth
const donkey = (K, o, T, q) => horse(K, o, T, Object.assign({ c: pelt(K, o, '#7e8790'), ear: [29, 11], inner: '#c8a898', muz: '#e6ddd0', ring: '#e6ddd0' }, q));
N1('0:老青驢', (g, K, o, M, G) => {
  const c = pelt(K, o, '#7e8790'), T = rig(K, 57, 33, 1.12, -6);
  hide(K, [sm([[56, 32], [66, 34], [76, 46], [84, 62], [97, 98], [34, 98], [44, 78], [52, 62]])], c, { soft: [[62, 58, 14, .5], [58, 84, 15, -.4], [84, 84, 14, -.35]], in() { K.line(K.blob([[70, 40], [80, 58], [92, 88]], 1), K.al('#2a2428', .8), 5); K.crease([[52, 66, 60, 78, 58, 96, 4]], c); } });
  hair(K, [[62, 32], [70, 39], [77, 49], [83, 62]], 13, 8, 4.6, t => 20 + t * 40, '#3a343a', { bend: 12 }); donkey(K, o, T, { shut: 1 }); hair(K, [[60, 30], [56, 31], [53, 33]], 4, 9, 4, t => 196 + t * 20, '#3a343a', { bend: 18 });
  const m = T(-28, 44); K.line(K.blob([[m[0] + 5, m[1] - 2], [m[0] - 7, m[1] + 4], [m[0] - 13, m[1] + 13]], 1), '#7a5a1c', 1.9); K.line(K.blob([[m[0] + 5, m[1] - 2], [m[0] - 7, m[1] + 4], [m[0] - 13, m[1] + 13]], 1), '#f0d070', 1.1); for (let i = 0; i < 4; i++) K.bit(m[0] - 10 - i * 1.1, m[1] + 7 + i * 2.4, i % 2 ? 160 : 235, 4.6, 2.2, '#f0d070');
  if (G) K.hem([[42, 80], [60, 88], [88, 76]], 6, G > 1 ? M.cord : '#8a4a30'); K.fade(89, 99);
});

// 黃驃馬: straw-gold horse, roached mane, a full white moon on the brow and white flecks on the shoulder
N1('1:黃驃馬', (g, K, o, M, G) => {
  const c = pelt(K, o, '#d8a03c'), T = rig(K, 54, 24, 1.34, 4), mn = '#f2dcae'; 
  hide(K, [sm([[50, 22], [64, 20], [78, 32], [88, 54], [99, 98], [32, 98], [44, 78], [52, 58]])], c, { soft: [[64, 52, 16, .5], [54, 86, 16, -.45], [86, 84, 14, -.35], [70, 84, 10, .3]], in() { K.crease([[50, 66, 60, 78, 58, 97, 4.6], [72, 50, 82, 70, 84, 96, 4]], c); for (let i = 0; i < 15; i++) K.soft(K.rr(62, 92), K.rr(66, 92), K.rr(1.4, 2.6), '#fff8e8', .95); } });
  hair(K, [[56, 21], [66, 21], [76, 29], [84, 44], [90, 62]], 19, 9.6, 5, t => 8 + t * 62, mn, { bend: 10 }); horse(K, o, T, { c, dark: '#6a4420', in(P) { const q = P(-16.4, 18); K.fill(K.ell(q[0], q[1], 5.8), '#fffaf0'); K.line(K.ell(q[0], q[1], 5.8), 'rgba(110,70,20,.5)', .8); } }); hair(K, [[57, 22], [53, 21]], 3, 9, 4, 215, mn, { bend: 20 }); K.fade(89, 99);
});

// 絕影: at full stretch, faster than its own shadow: three dark images trail behind
N1('2:絕影', (g, K, o, M, G) => {
  const c = pelt(K, o, '#4c5468'), T = rig(K, 3, 7, .96, 0), tor = [[37, 36], [52, 40], [66, 36], [76, 41], [76, 50], [66, 55], [52, 56], [38, 57], [29, 51], [29, 42]];
  const far = [[[68, 46], [77, 58], [86, 60], [90, 67]], [[37, 50], [25, 59], [15, 56], [8, 61]]], near = [[[67, 46], [72, 63], [82, 70], [86, 79]], [[37, 50], [29, 66], [17, 68], [11, 75]]], nk = [[37, 47], [28, 33], [20, 22]];
  const H0 = rig(K, ...T(19, 18), .52, 18), gh = o.g > 1 ? '#8a78d0' : '#66708e'; for (const d of [22, 15, 8]) { g.save(); g.globalAlpha = .62 - d * .018; g.translate(d, -d * .1); hide(K, [sm(T.m(tor)), limb(K, T.m(nk), [16, 12, 9]), sm(H0.m([[2, -1], [-11, 8], [-28, 31], [-34, 41], [-25, 45], [-14, 38], [3, 30], [8, 11]]))], gh, { line: .1 }); g.restore(); }
  for (const [x, y, l, w] of [[34, 72, 62, 4], [44, 82, 56, 3], [22, 64, 50, 3], [50, 22, 48, 3]]) K.wisp([[x, y], [x + l * .5, y - 1.4], [x + l, y + .6]], w, gh, .8, '#c8d0f0', .3);
  beast(K, { T, c, torso: tor, neck: nk, near, far, lw: { h: [16, 8.6, 4.6, 3.6], f: [12, 6.6, 4.4, 3.6] }, mid() { hair(K, [T(75, 40), T(77, 42), T(78, 45)], 5, 25, 6, t => 78 + t * 16, '#20222e', { bend: 22 }); }, in() { if (G) { K.solid(T.b([[44, 35], [58, 36], [59, 47], [45, 47]]), M.dye('#8a2f38'), { bevel: 1.6 }); } } });
  if (G) K.solid(T.b([[43, 37], [46, 33], [52, 37], [58, 34], [60, 38], [54, 41], [46, 40]]), M.leather, { bevel: 1.4 }); hair(K, T.m([[20, 17], [27, 24], [36, 36]]), 9, t => 15 + 3 * t, 5, t => 74 + t * 8, '#20222e', { bend: 14 }); horse(K, o, rig(K, ...T(19, 18), .56, 18), { c, back: 1, dark: '#1c1e28' });
}, { fx: [[84, 24, 11], [22, 84, 10]] });

// 汗血寶馬: slim arched neck, metallic chestnut, braided mane, blood-red sweat beading on the shoulder
N1('3:汗血寶馬', (g, K, o, M, G) => {
  const c = pelt(K, o, '#b85a26'), T = rig(K, 56, 21, 1.26, -26, 1);
  hide(K, [sm([[60, 20], [46, 13], [31, 22], [21, 42], [10, 72], [2, 98], [66, 98], [62, 80], [50, 62], [49, 44]])], c, { soft: [[34, 40, 14, .75], [24, 66, 13, .5], [52, 88, 16, -.5], [40, 60, 9, -.3], [42, 82, 10, .35]], in() { K.crease([[48, 54, 38, 68, 46, 96, 4], [30, 62, 18, 78, 20, 96, 4]], c); for (let i = 0; i < 15; i++) { const x = K.rr(16, 52), y = K.rr(60, 90); K.solid(K.P(`M${x} ${y - 3.6} C${x + 1} ${y - 1.4} ${x + 2} ${y} ${x + 1.8} ${y + 1} C${x + 1.4} ${y + 2.8} ${x - 1.4} ${y + 2.8} ${x - 1.8} ${y + 1} C${x - 2} ${y} ${x - 1} ${y - 1.4} ${x} ${y - 3.6}Z`), '#d01c1c', { bevel: .8, gloss: .9 }); } } });
  for (let i = 0; i < 7; i++) { const t = i / 6, x = 50 - 27 * t - 3 * Math.sin(t * 3), y = 14 + 40 * t * t + 6 * t; K.rope([[x, y], [x - 5, y + 5], [x - 6.6, y + 13]], 4.6, i % 2 ? '#3a1810' : '#54241a'); K.ball(x - 6.6, y + 14, 2, G ? M.trim[2] : '#b09060', { gloss: .8 }); }
  horse(K, o, T, { c, dark: '#4a1c10', blaze: [[-10, 7], [-13, 10], [-15, 16], [-13, 14], [-10, 10]] }); K.fade(89, 99);
}, { fx: [[14, 22, 11], [88, 66, 11]] });

// 赤兔馬: rearing, blood bay, mane and tail burning like a torch
N1('13:赤兔馬', (g, K, o, M, G) => {
  const c = '#c8281c', fl = (L, w, k) => { K.wisp(L, w, '#d83018', 1, '#ff9a30', .3); K.wisp(L.map((e, i) => [e[0], e[1] + 1]), w * .5, '#ffa030', 1, '#fff0a0', .3); };
  const R0 = rig(K, 100, 0, 1, 0, 1);
  for (const L of [[[78, 60], [88, 62], [94, 76], [88, 92]], [[78, 58], [92, 56], [97, 66], [99, 82]], [[77, 62], [84, 72], [84, 84], [78, 94]]]) fl(R0.m(L), 10);
  beast(K, { T: R0, c, torso: [[36, 30], [47, 36], [59, 45], [72, 51], [80, 60], [76, 72], [64, 72], [51, 63], [38, 54], [29, 44], [29, 34]], neck: [[38, 41], [32, 29], [32, 16]], nw: [21, 15, 10], far: [[[70, 64], [60, 74], [68, 84], [63, 92]], [[37, 46], [24, 44], [16, 53], [11, 48]]], near: [[[71, 62], [66, 77], [76, 85], [71, 94]], [[37, 47], [24, 54], [22, 66], [15, 67]]], lw: { h: [17, 9, 4.6, 3.8], f: [12, 6.4, 4.4, 3.6] }, hr: 3, soft: [[40, 42, 10, .5], [68, 58, 9, .5], [56, 64, 10, -.4]] });
  K.solid(R0.b([[45, 34], [58, 43], [55, 54], [42, 45]]), '#23405e', { bevel: 1.6, in() { K.relief(R0.b([[45, 34], [58, 43], [55, 54], [42, 45]]), 'gold', 2); } }); K.solid(R0.b([[43, 34], [45, 28], [51, 34], [59, 37], [61, 44], [55, 43]]), '#6a2a1a', { bevel: 1.4 });
  for (const [x, y, d] of [[34, 10, 0], [37, 15, 3], [40, 21, 5], [42, 28, 7]]) fl(R0.m([[x - 2, y + 3], [x + 7, y - 1], [x + 12, y + 1 + d * .4], [x + 20, y - 6 + d]]), 8.6); horse(K, o, rig(K, ...R0(31, 13), .54, 12, 1), { c, dark: '#5a0c0c', eye: '#ffb020' });
}, { fx: [[78, 74, 13], [18, 82, 11]] });

/** Two mirrored strokes of a face about x = 50. */
const two = f => { f(-1); f(1); }, half = (K, L) => K.blob(L.map(e => [50 + e[0], e[1]]).concat(L.slice().reverse().filter(e => e[0]).map(e => [50 - e[0], e[1]])));

// 的盧: seen from the front: white blaze running from the brow into the mouth, tear hollows under the eyes
N1('14:的盧', (g, K, o, M, G) => {
  const c = '#8a5a3c'; hide(K, [sm([[34, 40], [28, 60], [14, 98], [86, 98], [72, 60], [66, 40]])], K.shade(c, .12), { soft: [[34, 74, 12, .4], [64, 88, 16, -.5], [50, 70, 14, -.6]] });
  two(s => { K.leaf(50 + s * 11, 20, s * 20, 19, 9.6, c, { prof: 'ovate', vein: 0, bend: -s * 12 }); K.leaf(50 + s * 11.4, 18.6, s * 20, 14, 5, '#3a2018', { prof: 'ovate', vein: 0, bend: -s * 10, line: 0 }); });
  const H = half(K, [[0, 13], [12, 15], [18, 25], [18.6, 37], [14, 52], [11, 66], [13.6, 76], [12, 86], [5, 90], [0, 91]]);
  K.solid(H, c, { bevel: 5, hi: K.lit(c, .42), lo: K.shade(c, .45), in() { two(s => { K.soft(50 + s * 15, 48, 9, K.shade(c, .7), .6); K.soft(50 + s * 12, 24, 7, K.lit(c, .7), .5); }); K.soft(50, 84, 16, '#5a4a4c', .7);
    K.fill(half(K, [[0, 17], [5, 23], [6.4, 32], [4, 46], [4.6, 60], [8, 72], [7, 84], [0, 91]]), '#fbf6ee'); K.soft(56, 60, 8, '#8a7a86', .4); K.soft(50, 88, 9, '#d8a8a4', .7); } });
  two(s => { K.eye(50 + s * 14.4, 36, 5, '#4a2814', { rot: s > 0 ? 24 : 156, white: '#1e1216' }); K.line(K.blob([[50 + s * 9, 32], [50 + s * 14, 29.6], [50 + s * 19, 34]], 1), K.shade(c, .6), 1.4); K.line(K.blob([[50 + s * 11.6, 41], [50 + s * 11, 47], [50 + s * 8.4, 54]], 1), '#241418', 2.6); K.line(K.blob([[50 + s * 13.4, 42], [50 + s * 12.8, 48]], 1), K.lit(c, .5), .9); K.fill(K.ell(50 + s * 8.4, 77, 3.1, 4.4, s * 24), '#160e12'); K.line(K.blob([[50 + s * 5.4, 80], [50 + s * 5, 74], [50 + s * 9, 71.6], [50 + s * 12, 75]], 1), K.al('#fff4ec', .7), 1); }); K.line(K.blob([[42, 87], [46, 86], [50, 87.4], [54, 86], [58, 87]], 1), '#3a2226', 1.3);
  hair(K, [[43, 14], [47, 12], [53, 12], [57, 14]], 5, t => 17 + 8 * Math.sin(t * 3), 5.4, t => 200 - t * 40, '#2c1a18', { bend: 0 }); two(s => { for (const [k, w] of [[K.shade(M.cord, .7), 3.6], [M.cord, 2.2]]) K.line(K.blob([[50 + s * 19, 44], [50 + s * 17, 52], [50 + s * 12.6, 62]], 1), k, w); }); K.hem([[37.6, 61], [50, 65], [62.4, 61]], 4.6, M.cord, { pat: 'none' }); two(s => K.stud(50 + s * 13, 63, 2.8, M.gem, M.trim)); K.stud(50, 23, 3.4, M.gem, M.trim); two(s => { K.stud(50 + s * 21, 42, 2.4, M.gem, M.trim); K.tassel(50 + s * 21.6, 44, 18, 7, M.cord); }); K.fade(91, 100);
}, { fx: [[86, 30, 12], [14, 74, 11]] });

// 烏騅: raven black with four snow-white feet, high-stepping through the shallows
N1('15:烏騅', (g, K, o, M, G) => {
  const c = '#2c3042', T = rig(K, -3, 5, 1, 0), wh = ['#f4f6fa'];
  const far = [[[69, 50], [75, 64], [82, 70], [78, 82], [76, 86]], [[38, 52], [28, 60], [25, 71], [28, 81], [26, 86]]], near = [[[68, 50], [64, 65], [70, 73], [66, 84], [64, 88]], [[38, 52], [25, 55], [17, 62], [23, 71], [20, 75]]];
  hair(K, T.m([[74, 41], [77, 44], [77, 48]]), 6, t => 40 - t * 4, 7, t => 128 + t * 26, '#1a1c28', { bend: 40, tip: '#4a5270' });
  const sock = J => { const L = T.m(J).slice(2); K.solid(K.poly(limb(K, L, [4.6, 5.6, 7.4])), wh[0], { bevel: 1, line: 1.2 }); };
  beast(K, { T, c, torso: TOR, neck: [[37, 49], [31, 32], [29, 17]], nw: [23, 17, 11], far, near, hoof: '#e8dcc8', soft: [[40, 45, 9, .5], [67, 45, 9, .55], [54, 58, 13, -.5], [31, 32, 7, .4], [55, 41, 8, .3]] }); [...far, ...near].forEach(sock); [...far, ...near].forEach(J => hoof(K, T.m(J), '#4a4450', 3));
  K.cloth(T.b([[43, 37], [61, 39], [63, 54], [44, 55]]), '#8a2430', { bevel: 2, in() { K.relief(T.b([[43, 37], [61, 39], [63, 54], [44, 55]]), M.trim, 2.6); } }); K.solid(T.b([[42, 38], [45, 32], [51, 37], [58, 37], [62, 33], [63, 40], [52, 42]]), M.leather, { bevel: 1.6 });
  hair(K, T.m([[30, 12], [36, 18], [40, 27], [42, 37]]), 11, t => 17 - t * 2, 6, t => 112 + t * 34, '#1a1c28', { bend: 30, tip: '#4a5270' }); horse(K, o, rig(K, ...T(27, 12), .58, -14), { c, eye: '#d8a040' }); K.front(() => { for (const [x, y] of [[23, 91], [61, 93], [74, 91]]) { K.line(K.ell(x, y, 8, 1.8), 'rgba(190,220,250,.8)', .9); K.line(K.ell(x, y, 4.6, 1), 'rgba(255,255,255,.7)', .7); } });
}, { fx: [[86, 22, 12], [12, 40, 10]] });

// 照夜玉獅子: white stallion calling at the moon, mane as thick as a lion's
N1('16:照夜玉獅子', (g, K, o, M, G) => {
  const c = '#eef0f6', T = rig(K, 57, 33, 1.06, 38); K.fill(K.ell(35, 33, 30), K.lin(14, 12, 58, 58, 0, '#fffbe6', .6, '#e8dcb8', 1, '#a8a0b8')); for (const e of [[22, 20, 6], [40, 16, 5], [16, 36, 4]]) K.soft(e[0], e[1], e[2], '#a89a80', .55);
  hide(K, [sm([[52, 32], [64, 33], [76, 46], [86, 68], [97, 98], [34, 98], [42, 78], [46, 60]])], c, { soft: [[48, 60, 12, .5], [42, 86, 15, -.35], [70, 88, 16, -.4]] });
  for (const [q, n, l, a] of [[[[54, 24], [66, 30], [77, 45], [85, 64]], 11, 22, 66], [[[55, 28], [64, 35], [72, 49], [78, 68]], 9, 24, 100], [[[57, 34], [62, 43], [67, 56], [70, 72]], 7, 21, 128]]) hair(K, q, n, l, 9.6, t => a + t * 24, a > 100 ? '#f6f8ff' : '#d4dcf0', { bend: 44, tip: '#a8b8e0' });
  horse(K, o, T, { c, open: 1, dark: '#6a6478', eye: '#4a78c0', er: -10 }); hair(K, [[55, 29], [59, 27], [62, 29]], 4, 17, 7, t => 30 + t * 34, '#ffffff', { bend: 40, tip: '#a8b8e0' }); K.fade(89, 99);
}, { fx: [[88, 24, 11], [14, 84, 11]], auraAt: [44, 46] });

// 白龍馬: half dragon: branched horns, whiskers, scales down the neck, a mane of water, rising from the waves
N1('17:白龍馬', (g, K, o, M, G) => {
  const c = '#e6eef4', T = rig(K, 48, 35, 1, 0, 1), sc = '#9ec8dc';
  for (const [q, n, l, a] of [[[[48, 28], [36, 30], [24, 42], [16, 60]], 9, 27, -92]]) hair(K, q, n, l, 9, t => a - t * 18, '#6ab4e0', { bend: -50, tip: '#e8fbff' });
  hide(K, [sm([[56, 32], [44, 28], [32, 36], [22, 56], [8, 98], [68, 98], [62, 80], [50, 64]])], c, { soft: [[36, 48, 12, .5], [56, 90, 16, -.5]], in(b) { K.clip(K.blob([[44, 30], [54, 40], [46, 62], [58, 98], [22, 98], [30, 60]]), () => scaly(K, [18, 30, 64, 98], 9, sc, { la: .6 })); } });
  hair(K, [[50, 28], [40, 31], [31, 42], [25, 58]], 7, 21, 8, t => -112 - t * 24, '#a8dcf4', { bend: -46, tip: '#ffffff' });
  horn(K, [[[50, 32], [42, 22], [40, 10], [33, 4]], [[41.4, 19], [33, 17], [28, 11]], [[40, 10], [46, 4]]], 4, '#c89c50'); horn(K, [[[55, 31], [55, 20], [60, 9], [57, 2]], [[56, 18], [66, 14], [70, 7]]], 4.4, '#e8c070');
  horse(K, o, T, { c, dark: '#8a9aa8', eye: '#2a9ad8', ear: [13, 6.6] }); const n = T(-31, 38), m = T(-24, 46); for (const L of [[[0, 0], [9, -3], [13, -12], [8, -17]], [[0, 2], [10, 6], [12, 14], [6, 18]]]) K.tube(L.map(e => [n[0] + e[0], n[1] + e[1]]), 1.8, .6, '#f0d8a0', { n: 14 }); hair(K, [[m[0] - 4, m[1]], [m[0] + 1, m[1]]], 3, 13, 4.4, 186, '#a8dcf4', { bend: 20, tip: '#ffffff' });
  K.fade(86, 97); K.front(() => { for (const [y, d, k] of [[90, 0, '#2a78b8'], [94, 5, '#5aaede']]) { let s = `M-4 104 L-4 ${y}`; for (let x = -4 + d; x < 104; x += 14) s += ` C${x + 4} ${y - 7} ${x + 11} ${y - 8} ${x + 12} ${y - 3} C${x + 9} ${y - 4} ${x + 9} ${y} ${x + 14} ${y}`; const p = K.P(s + ' L108 104Z'); K.fill(p, K.lin(0, y - 7, 0, 102, 0, k, 1, K.al(K.shade(k, .5), .9))); K.line(p, '#eafaff', .9); } });
}, { fx: [[86, 62, 12], [14, 24, 11]] });

// 青驄馬: dappled blue-grey, head down to graze
N1('22:青驄馬', (g, K, o, M, G) => {
  const c = pelt(K, o, '#7f93a6'), T = rig(K, 104, -19, 1.18, 0, 1), dk = '#36404e';
  hair(K, T.m([[74, 41], [77, 44], [77.6, 48]]), 6, 44, 7, t => 170 + t * 12, dk, { bend: 16 });
  beast(K, { T, c, torso: TOR, neck: [[38, 49], [25, 53], [16, 66]], nw: [23, 15, 10], far: [[[70, 50], [73, 66], [78, 75], [75, 87], [74, 92]], [[39, 54], [40, 68], [39, 78], [41, 88], [39, 92]]], near: [[[69, 50], [67, 67], [72, 76], [69, 89], [67, 94]], [[37, 54], [33, 69], [33, 80], [33, 90], [31, 94]]], hoof: '#2a2c34', in() { for (let i = 0; i < 26; i++) { const q = T(K.rr(33, 76), K.rr(38, 60)); K.soft(q[0], q[1], K.rr(2.4, 4), '#eef4fa', .7); } for (const L of [[33, 76], [39, 74], [69, 74]]) K.soft(...T(L[0], L[1] + 10), 9, dk, .7); } });
  hair(K, T.m([[34, 41], [25, 45], [17, 54], [13, 62]]), 11, 11, 5.4, t => 190 + t * -50, dk, { bend: -14 }); horse(K, o, rig(K, ...T(18, 60), .74, -20, 1), { c, dark: dk }); hair(K, [T(15, 61), T(17, 60)], 2, 8, 4, 200, dk, {});
  K.front(() => { for (let i = 0; i < 9; i++) K.bit(70 + i * 3, 97, -34 + i * 9, 6 + (i % 3) * 3, 2, i % 2 ? '#5a9a44' : '#8ac85a'); }); if (G) { K.solid(T.b([[44, 37], [60, 39], [61, 50], [45, 51]]), M.dye('#a84a34'), { bevel: 1.8 }); K.solid(T.b([[42, 38], [45, 32], [51, 37], [58, 37], [62, 33], [63, 40], [52, 42]]), M.leather, { bevel: 1.6 }); }
}, { fx: [[24, 22, 12], [80, 30, 10]] });

/** Spread wing: bone = points shoulder → wrist → tip, n flight feathers, angles a0 (at the body) → a1 (at the tip), len / col as functions of 0–1, then rows of coverts. */
function wing(K, bone, n, a0, a1, len, w, col, cov) {
  const C = K.curve(bone, n), lf = typeof len === 'function' ? len : () => len; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + (a1 - a0) * t; plume(K, C[i][0], C[i][1], a, lf(t), w, col(t)); }
  if (cov) for (const [k, q, c] of [[.55, .9, cov], [.3, .8, K.lit(cov, .3)]]) for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + (a1 - a0) * t; plume(K, C[i][0], C[i][1], a, lf(t) * k, w * q, c); }
  K.tube(bone, w * .8, w * .2, K.lit(cov || col(0), .42), { line: 0, n: 14 });
}
// 仙鶴: red-crowned crane in flight, neck reaching up to the left, legs trailing
N1('5:仙鶴', (g, K, o, M, G) => {
  const wt = '#f6f4ee', bk = '#262a38', len = t => 21 + 17 * Math.sin(Math.PI * Math.min(1, t * .8 + .12)), col = t => t < .42 ? bk : K.mix(wt, '#c8d4e4', t * .4);
  wing(K, [[56, 52], [62, 36], [50, 20], [40, 10]], 11, 100, 8, t => len(t) * .84, 7, t => K.shade(t < .4 ? bk : wt, .18), '#d0d4de');
  for (const y of [0, 3]) K.tube([[66, 66 + y], [80, 76 + y], [95, 84 + y]], 2.6, 1.6, '#3a3036');
  for (const a of [104, 116, 128]) K.leaf(66, 62, a, 25, 8, bk, { prof: 'oval', vein: 0, line: 1 });
  hide(K, [sm([[36, 52], [46, 50], [60, 54], [73, 64], [66, 71], [50, 70], [38, 62]]), limb(K, [[42, 58], [29, 54], [30, 42], [21, 33], [16, 26]], [15, 9, 6.6, 6, 6.6])], wt, { soft: [[56, 68, 11, -.4]], in() { K.line(K.blob([[37, 57], [30, 52], [31, 42], [22, 33]], 1), K.al(bk, .92), 4.4); K.crease([[44, 56, 54, 58, 66, 64, 3]], wt); } });
  K.solid(K.P('M13 25.6 L-1 27.4 L12 30Z'), '#c8a860', { bevel: .8 }); K.solid(K.ell(16.4, 26, 5.6, 4.8), wt, { bevel: 1.6 }); K.solid(K.P('M11.6 23.6 C12.6 19.4 19.4 18.6 21.6 22.6 C18.6 23.4 15 23.6 11.6 23.6Z'), '#e02a24', { bevel: 1, gloss: .5 }); K.fill(K.ell(15.6, 26, 1.4), '#140e14'); K.fill(K.ell(15.1, 25.5, .5), '#fff');
  wing(K, [[50, 57], [64, 44], [74, 26], [88, 14]], 13, 150, 24, len, 8.4, col, '#eef0f4'); if (G > 1) K.stud(35, 57.6, 2.6, M.gem, M.trim); if (G > 2) K.relief(K.blob([[39, 63], [35, 58], [35, 51]], 1), M.trim, 1.3);
}, { fx: [[14, 74, 14], [88, 66, 10]], fit: .85, dx: -1, dy: 3 });

// 青鸞: blue-green phoenix turning on a coil of its own long tail
N1('6:青鸞', (g, K, o, M, G) => {
  const c = '#2a9a90', d = '#1c5a7a', l = '#8ae8c8', gd = G > 1 ? M.trim[3] : '#d8b860';
  for (const [L, w] of [[[[52, 62], [38, 76], [18, 76], [9, 58], [18, 40], [30, 42]], 7], [[[54, 64], [48, 84], [28, 93], [8, 84], [5, 72]], 7.4], [[[58, 64], [62, 84], [78, 93], [92, 84], [90, 72]], 7]]) { const N = 24, C = K.curve(L, N); for (let i = 3; i < N; i++) { const a = Math.atan2(C[i + 1][1] - C[i][1], C[i + 1][0] - C[i][0]) / RAD + 90; for (const s of [-1, 1]) K.bit(C[i][0], C[i][1], a + s * 34, w * 1.1, w * .44, i % 2 ? c : s < 0 ? l : d); } K.line(K.blob(L, 1), gd, 1.5); const e = C[N], a = Math.atan2(e[1] - C[N - 1][1], e[0] - C[N - 1][0]) / RAD + 90; K.leaf(e[0], e[1], a, 17, 13, l, { prof: 'petal', vein: 4, line: 1 }); const q = [e[0] + Math.sin(a * RAD) * 10, e[1] - Math.cos(a * RAD) * 10]; K.stud(q[0], q[1], 3, G > 1 ? M.gem : '#2a4aa0', 'gold'); }
  wing(K, [[56, 48], [70, 38], [82, 20]], 9, 150, 34, t => 26 + 8 * Math.sin(Math.PI * t), 8, t => t < .5 ? d : K.mix(d, c, t), c);
  hide(K, [sm([[44, 42], [54, 40], [62, 50], [62, 64], [54, 70], [44, 62], [40, 52]]), limb(K, [[50, 50], [46, 38], [52, 27], [48, 17]], [18, 11, 8, 9])], c, { soft: [[46, 54, 9, .7]], in(b) { K.clip(K.blob([[40, 36], [58, 34], [62, 70], [44, 66], [38, 52]]), () => scaly(K, b, 6, K.lit(c, .1), { la: .5 })); } });
  wing(K, [[50, 50], [36, 42], [24, 24]], 10, 196, 330, t => 24 + 10 * Math.sin(Math.PI * t), 8.4, t => t < .4 ? d : K.mix(c, l, t * .7), K.lit(c, .22));
  for (const [a, h] of [[14, 15], [40, 17], [66, 15]]) { K.line(K.blob([[50, 14], [50 + Math.sin(a * RAD) * h * .6, 13 - Math.cos(a * RAD) * h * .5], [50 + Math.sin(a * RAD) * h, 14 - Math.cos(a * RAD) * h * .7]], 1), '#14343c', 2); K.line(K.blob([[50, 14], [50 + Math.sin(a * RAD) * h * .6, 13 - Math.cos(a * RAD) * h * .5], [50 + Math.sin(a * RAD) * h, 14 - Math.cos(a * RAD) * h * .7]], 1), gd, 1); K.ball(50 + Math.sin(a * RAD) * h, 14 - Math.cos(a * RAD) * h * .7, 2.4, l, { gloss: 1 }); }
  K.solid(K.P('M42 13.6 C37 14 33.6 16.6 32.6 21 C36 19.6 40 19.8 43 20.4Z'), '#e8b83c', { bevel: 1 }); K.solid(K.ell(47, 16.6, 6.6, 5.6), c, { bevel: 2 }); K.eye(45, 15.8, 1.9, '#ffb030', { rot: 10 }); if (G > 2) K.relief(K.blob([[45, 29], [50, 31.6], [55, 30]], 1), 'gold', 1.8);
}, { fx: [[86, 56, 11], [16, 22, 10]], fit: .92 });

/** Front face of a beast: ears, head, muzzle block, eyes. q: c, half (outline), muz colour, nose, eye, eyeY, slit. */
function face(K, o, q) {
  const g = K.g, c = q.c; K.solid(half(K, q.half), c, { bevel: 5, hi: K.lit(c, .4), lo: K.shade(c, .4), in() { if (q.in) q.in(); two(s => { K.soft(50 + s * q.ex, q.ey, 9, K.shade(c, .8), .5); K.soft(50 + s * q.ex * 1.1, q.ey - 9, 8, K.lit(c, .8), .5); }); } });
  two(s => { K.eye(50 + s * q.ex, q.ey, q.er || 4.4, q.eye, { rot: s > 0 ? -(q.tilt || 14) : 180 + (q.tilt || 14), slit: q.slit, white: q.white || '#f0ead8' }); });
}
// 白澤: the beast that knows all spirits: white, swept ram horns, a third eye on the brow, a scholar's beard
N1('7:白澤', (g, K, o, M, G) => {
  const c = '#ece8e2', mn = '#a8b8d8', hc = G > 2 ? '#e0b050' : '#7a6a58';
  for (const [r, n, l, k] of [[31, 15, 24, .22], [25, 13, 21, 0]]) for (let i = 0; i < n; i++) { const a = -150 + 300 * i / (n - 1), x = 50 + Math.sin(a * RAD) * r * .8, y = 50 - Math.cos(a * RAD) * r * .8; hair(K, [[x, y], [x + .1, y]], 1, l * .9, 9, a, K.shade(mn, k), { bend: a < 0 ? -40 : 40, tip: '#f4f8ff' }); }
  two(s => { K.tube([[50 + s * 9, 30], [50 + s * 18, 15], [50 + s * 33, 13], [50 + s * 41, 27], [50 + s * 33, 38], [50 + s * 26, 31]], 9.4, 1.6, hc, { n: 26 }); const C = K.curve([[50 + s * 9, 30], [50 + s * 18, 15], [50 + s * 33, 13], [50 + s * 41, 27], [50 + s * 33, 38]], 13); for (let i = 1; i < 12; i++) K.line(K.poly([[C[i][0] - s * 1.4 + (i > 6 ? 2 * s : 0), C[i][1] - 3.6 + i * .2], [C[i][0] + s * .6, C[i][1] + 3 - i * .1]], 1), K.al('#2a1c18', .5), .9); K.leaf(50 + s * 19, 42, s * 104, 17, 8.4, K.shade(c, .06), { prof: 'ovate', vein: 0, bend: s * 24 }); });
  hair(K, [[41, 74], [50, 79], [59, 74]], 6, t => 14 + 9 * Math.sin(Math.PI * t), 6, t => 200 - t * 40, '#dfe6f4', { bend: 0, tip: '#ffffff' });
  face(K, o, { c, ex: 11, ey: 48, er: 4.8, eye: '#3a7ac0', tilt: 10, half: [[0, 24], [11, 26], [18, 36], [19, 48], [14, 58], [13, 68], [9, 77], [0, 80]], in() { K.soft(50, 60, 10, '#fff', .6); two(s => K.soft(50 + s * 9, 60, 7, '#7a8098', .45)); } });
  two(s => hair(K, [[50 + s * 6, 41], [50 + s * 12, 40]], 2, 13, 5, s > 0 ? 62 : -62, '#fbfcff', { bend: s * -26 })); K.solid(half(K, [[0, 60], [6, 60.4], [8.4, 64], [4, 68.4], [0, 70]]), '#4a4450', { bevel: 1.6, gloss: .7 }); K.line(K.blob([[41, 74], [46, 74.6], [50, 71.4], [54, 74.6], [59, 74]], 1), '#2a2028', 1.4);
  K.solid(K.P('M50 25 C56 29.6 56 37 50 41.4 C44 37 44 29.6 50 25Z'), '#fbf4e0', { bevel: .8, line: 1.6 }); K.ball(50, 33.4, 3.6, G > 1 ? M.gem : '#c89030', { gloss: 1 }); K.fill(K.ell(50, 33.4, .9, 2.8), '#120c14'); if (G > 1) K.relief(K.P('M50 23 C58.4 28.6 58.4 38 50 43.6 C41.6 38 41.6 28.6 50 23Z'), M.trim, 1);
}, { fx: [[86, 66, 11], [14, 70, 11]] });

/** Qilin head in profile, looking left, nape at the origin, about 46 long. */
function lung(K, o, T1, q) {
  const sq = L => L.map(e => [e[0] < -8 ? -8 + (e[0] + 8) * .7 : e[0], e[1]]), T = Object.assign((u, v) => T1(...sq([[u, v]])[0]), T1, { m: L => T1.m(sq(L)), b: (L, k) => T1.b(sq(L), k), p: (L, k) => T1.p(sq(L), k) });
  const c = q.c, s = T.s, P = T, mn = q.mane, lit = K.lit(c, .7);
  K.solid(T.b([[-29, 27], [-30, 32], [-24, 35], [-12, 34], [0, 32], [6, 24], [-6, 22]]), K.shade(c, .2), { bevel: 2 * s }); K.fill(T.b([[-28, 20], [-29, 28], [-12, 29], [0, 23], [-6, 17]]), '#5a1420'); K.fill(T.b([[-24, 26], [-16, 24], [-6, 24], [-8, 28], [-20, 29]]), '#d8485a');
  for (const [u, v, k] of [[-27, 28.6, -1], [-20, 29.4, -1], [-13, 29, -1], [-31, 20, 1.5], [-23, 21, 1], [-16, 21, 1]]) K.fill(T.p([[u - 1.5, v], [u + 1.5, v], [u, v + 4.4 * k]]), '#fff8e8');
  K.solid(T.b([[4, -2], [-4, -4], [-10, 1], [-16, 7], [-23, 10], [-30, 9], [-35, 13], [-34, 19.6], [-28, 21.6], [-18, 20.6], [-10, 23], [-2, 29], [7, 26], [11, 14], [9, 3]]), c, { bevel: 3.4 * s, in() { K.soft(...P(-22, 13), 8 * s, lit, .6); K.soft(...P(2, 18), 10 * s, K.shade(c, .6), .45); K.soft(...P(-9, 17), 7 * s, K.shade(c, .6), .4); K.clip(T.b([[6, 4], [12, 10], [8, 28], [-4, 30], [0, 14]]), () => scaly(K, [Math.min(P(-4, 4)[0], P(12, 4)[0]), P(0, 4)[1], Math.max(P(-4, 4)[0], P(12, 4)[0]), P(0, 30)[1]], 5 * s, c, { la: .6 })); } });
  const n = P(-31, 12); K.ball(n[0], n[1], 4 * s, K.lit(c, .22), { gloss: .7 }); K.fill(K.ell(...P(-31.6, 14.6), 1.5 * s, 1 * s), '#160c12'); K.tube(T.m([[-30, 17], [-37, 22], [-39, 31], [-35, 36]]), 1.8 * s, .6, q.wh || '#f0d890', { n: 14 });
  const e = P(-8, 8); K.eye(e[0], e[1], 3.9 * s, q.eye || '#ffc030', { rot: T.a(26) + (T.f < 0 ? 180 : 0), white: '#1a1014', slit: 1 }); hair(K, T.m([[-13, 5], [-6, 1.6], [0, 3]]), 3, 10 * s, 5 * s, t => T.a(46 + t * 30), mn, { bend: 30 * T.f }); hair(K, T.m([[-24, 34], [-16, 34.6], [-6, 33]]), 4, 11 * s, 5 * s, t => T.a(196 - t * 40), mn, { bend: -30 * T.f });
  const r = P(4, 6); K.leaf(r[0], r[1], T.a(84), 14 * s, 7 * s, c, { prof: 'ovate', vein: 0, bend: 16 * T.f });
}
// 麒麟: portrait. Jade-green scales, stag antlers of gold, cloud-curled mane
N1('8:麒麟', (g, K, o, M, G) => {
  const c = '#3f9c84', T = rig(K, 53, 36, 1.2, 0), hc = G > 2 ? '#e8b848' : '#c8a468', mn = G > 2 ? '#e8c060' : '#d8a848';
  horn(K, [[[48, 34], [38, 24], [38, 12], [31, 5]], [[38, 18], [27, 16], [21, 9]]], 4.4, K.shade(hc, .3));
  hair(K, [[56, 30], [70, 36], [80, 52], [86, 72]], 9, t => 22 - t * 3, 10, t => 52 + t * 66, mn, { bend: 54, tip: '#fff0b8' });
  hide(K, [sm([[52, 34], [66, 38], [78, 54], [96, 98], [34, 98], [44, 80], [50, 64]])], c, { soft: [[84, 84, 16, -.5]], in() { scaly(K, [40, 36, 98, 98], 10, c, { la: .7 }); const b = K.blob([[40, 60], [54, 60], [52, 78], [50, 100], [26, 100]]); K.fill(b, '#e8d8a8'); K.line(b, K.shade(c, .6), 1.2); for (let y = 66; y < 98; y += 6) K.line(K.blob([[36, y + 2], [46, y + 4], [55, y]], 1), '#a88848', 1.4); } });
  hair(K, [[62, 34], [70, 45], [75, 60], [78, 76]], 7, 17, 9.6, t => 92 + t * 40, K.lit(mn, .15), { bend: 60, tip: '#fff6d0' }); horn(K, [[[57, 35], [58, 22], [66, 14], [65, 4]], [[59, 20], [70, 21], [80, 13]], [[66, 13], [74, 9], [76, 3]]], 5, hc);
  lung(K, o, T, { c, mane: mn }); if (G > 1) { const q = T(-14, 3); K.stud(q[0], q[1], 2.8, M.gem, M.trim); } K.fade(89, 99);
}, { fx: [[90, 40, 10], [14, 82, 11]] });

/** Whole qilin walking left: scaled body, cloven feet, flame or cloud tufts at the joints. q: c, mane, near, far, neck, head [x, y, s, rot], tail, flip via T. */
function qilin(K, o, T, q) {
  hair(K, T.m([[74, 40], [77, 43], [77, 47]]), 6, t => 27 + 4 * Math.sin(t * 3), 8, t => T.a(24 + t * 64), q.mane, { bend: 62 * T.f, tip: q.tip });
  beast(K, { T, c: q.c, torso: TOR, neck: q.neck, nw: [23, 17, 13], far: q.far, near: q.near, cleft: 1, hoof: q.hoof || '#3a2a24', hr: 3, in(b) { scaly(K, b, 6.4, q.c, { la: .6 }); K.line(T.b([[33, 57], [45, 61], [60, 61], [70, 57]], 1), K.al(q.belly || '#f4dca0', .85), 5); } });
  for (const J of q.near) { const p = T(J[2][0] + 1, J[2][1]); hair(K, [[p[0], p[1]], [p[0], p[1] + 1.6]], 1, 10, 3.6, T.a(56), q.mane, { bend: -40 * T.f, tip: q.tip }); }
  const n = q.neck, m = n.map(e => [e[0] + 6, e[1] - 2]); hair(K, T.m([m[2], m[1], m[0]]), 7, 15, 8, t => T.a(52 + t * 44), q.mane, { bend: 50 * T.f, tip: q.tip });
  const [hx, hy, hs, hr] = q.head, H = rig(K, ...T(hx, hy), hs * T.s, hr, T.f < 0), hp = L => H.m(L); horn(K, [hp([[4, 0], [9, -10], [18, -14], [22, -23]]), hp([[11, -11], [9, -20], [12, -27]])], 3.4, q.horn); lung(K, o, H, { c: q.c, mane: q.mane, eye: q.eye });
}
// 火麒麟: whole beast striding to the right through its own fire
N1('9:火麒麟', (g, K, o, M, G) => {
  const R0 = rig(K, 101, 2, 1.02, 0, 1), fr = (x, y, h, l) => K.wisp([[x, y], [x + l * .3, y - h * .3], [x - l * .2, y - h * .65], [x + l, y - h]], h * .42, '#e8481c', 1, '#ffd060', .28); for (const [x, h] of [[12, 26], [26, 18], [46, 20], [62, 16], [78, 24], [92, 20]]) fr(x, 97, h, 5);
  qilin(K, o, R0, { c: '#b8261a', mane: '#ff8a24', tip: '#ffe890', horn: '#f0b840', belly: '#ffc060', hoof: '#2a1410', neck: [[37, 49], [28, 38], [27, 27]], head: [28, 20, .74, -8], far: [[[69, 50], [72, 65], [80, 72], [79, 84], [77, 88]], [[38, 52], [27, 58], [21, 66], [14, 71]]], near: [[[68, 51], [62, 66], [66, 75], [60, 86], [57, 89]], [[38, 53], [36, 67], [32, 77], [32, 87], [29, 90]]] });
  if (G > 2) K.solid(R0.b([[47, 38], [60, 39], [62, 50], [48, 51]]), '#5a1424', { bevel: 1.6, in() { K.relief(R0.b([[47, 38], [60, 39], [62, 50], [48, 51]]), 'gold', 2.4); } }); K.front(() => { for (const [x, h] of [[18, 13], [36, 10], [70, 12], [86, 14]]) fr(x, 99, h, 4); });
}, { fx: [[14, 24, 12], [88, 66, 10]] });

// 白虎: white tiger from the front, head low, eyes like ice, shoulders moving behind
N1('10:白虎', (g, K, o, M, G) => {
  const c = '#eceae6', st = '#2e2c38', w = o.els[0] && o.els[0] !== 'metal' ? o.el.glow : '#3fa0e0', bar = (L, k) => { const p = K.strip(L, t => -k * Math.sin(Math.PI * Math.min(1, t * .9 + .1)) * .5, t => k * Math.sin(Math.PI * Math.min(1, t * .9 + .1)) * .5); K.fill(p, st); };
  hide(K, [sm([[26, 30], [50, 24], [74, 30], [90, 52], [96, 98], [4, 98], [10, 52]])], K.shade(c, .16), { soft: [[24, 42, 12, .6], [74, 44, 10, .4], [50, 84, 24, -.6]], in() { two(s => { for (const [y, k] of [[38, 0], [50, 5], [63, 7], [77, 9]]) bar([[50 + s * (48 + k), y - 6], [50 + s * 40, y], [50 + s * 28, y + 6]], 5); }); } });
  two(s => { K.solid(K.ell(50 + s * 23, 25, 9.6, 9, s * 20), c, { bevel: 2 }); K.fill(K.ell(50 + s * 22.4, 26.4, 5.4, 5.4), '#5a4a58'); K.line(K.ell(50 + s * 23, 25, 8.6, 8), st, 2.2); hair(K, [[50 + s * 17, 27], [50 + s * 21, 30]], 2, 8, 4, s * 24, '#ffffff', { bend: 0 }); });
  two(s => hair(K, [[50 + s * 27, 38], [50 + s * 29, 52], [50 + s * 24, 68], [50 + s * 13, 80]], 7, t => 12 + 5 * t, 8, t => s * (104 + t * 70), c, { bend: s * 20, tip: '#ffffff' }));
  const H = [[0, 16], [11, 18], [22, 28], [28, 42], [27, 57], [19, 69], [10, 77], [0, 79]]; K.solid(half(K, [[0, 70], [10, 72], [10, 84], [5, 90], [0, 91]]), '#f4f2ee', { bevel: 2 }); K.fill(half(K, [[0, 70], [11, 71], [8.6, 82], [0, 85]]), '#4a1220'); K.fill(half(K, [[0, 78], [4.6, 79], [4, 84], [0, 85.4]]), '#e0687a'); two(s => K.fill(K.poly([[50 + s * 5.4, 84.6], [50 + s * 8.4, 83.6], [50 + s * 6.6, 77]]), '#fffdf4')); K.solid(half(K, H), c, { bevel: 5, in() { two(s => { K.soft(50 + s * 14, 38, 9, '#fff', .8); K.soft(50 + s * 21, 66, 9, '#8a8498', .5); bar([[50 + s * 30, 40], [50 + s * 23, 42], [50 + s * 19, 40]], 4.4); bar([[50 + s * 31, 52], [50 + s * 23, 53], [50 + s * 18, 58]], 4.6); bar([[50 + s * 28, 64], [50 + s * 21, 64], [50 + s * 17, 68]], 4.2); bar([[50 + s * 14, 22], [50 + s * 12, 28], [50 + s * 6, 32]], 3.4); }); bar([[42, 26], [50, 28.6], [58, 26]], 4); bar([[44, 33], [50, 35], [56, 33]], 3.4); bar([[50, 20], [50, 30], [50, 40]], 4); } });
  two(s => { K.fill(K.blob([[50 + s * 6, 49], [50 + s * 12, 41.6], [50 + s * 22, 41], [50 + s * 18, 49], [50 + s * 11, 51]]), st); K.eye(50 + s * 13.4, 45.6, 5.4, w, { rot: s > 0 ? -16 : 196, white: '#e8f4ff', slit: 0 }); });
  K.solid(half(K, [[0, 44], [4, 46], [6, 56], [0, 60]]), K.shade(c, .06), { line: .3, bevel: 1.6 }); two(s => { K.solid(K.ell(50 + s * 7, 67, 8.6, 7, s * 16), '#faf8f4', { bevel: 2.6 }); for (const [x, y] of [[8, 66], [11, 69], [7, 71]]) K.fill(K.ell(50 + s * x, y, .7), st); { const f = K.poly([[50 + s * 6, 72.6], [50 + s * 10.6, 71.6], [50 + s * 8, 83]]); K.line(f, st, 1.2); K.fill(f, '#fffdf4'); } K.line(K.blob([[50 + s * 22, 34], [50 + s * 12, 37], [50 + s * 6, 43]], 1), st, 2.2); for (const a of [-8, 4]) K.line(K.blob([[50 + s * 14, 68 + a * .3], [50 + s * 26, 66 + a], [50 + s * 37, 68 + a * 2]], 1), 'rgba(255,255,255,.85)', .7); });
  K.solid(half(K, [[0, 56], [7, 56], [5, 61], [0, 65]]), '#d8848c', { bevel: 1.2, gloss: .6 }); K.line(K.poly([[50, 65], [50, 71]], 1), st, 1.2); if (G > 2) { K.hem([[22, 86], [50, 97], [78, 86]], 5, M.cord); K.stud(50, 97, 3, M.gem, 'gold'); } K.fade(92, 100);
}, { fx: [[88, 26, 11], [12, 26, 10]] });

// 玄龜: the dark tortoise, shell like a mountain of hexagons, a serpent rising over its back
N1('11:玄龜', (g, K, o, M, G) => {
  const c = '#4a6a5c', sh = '#26424e', ed = G > 2 ? 'gold' : G > 1 ? 'bronze' : 'iron', sn = '#2f8a6a';
  K.tube([[84, 74], [94, 66], [96, 50], [84, 42], [78, 30], [84, 18]], 7, 6, sn, { n: 30 });
  hide(K, [limb(K, [[76, 74], [82, 84], [84, 91]], [15, 12, 13]), limb(K, [[40, 74], [36, 84], [34, 91]], [14, 12, 13])], K.shade(c, .35)); hide(K, [limb(K, [[62, 74], [66, 86], [68, 93]], [17, 14, 15]), limb(K, [[30, 72], [23, 84], [19, 93]], [17, 14, 15]), limb(K, [[34, 68], [20, 58], [13, 48]], [22, 16, 13]), sm([[22, 40], [10, 37], [2, 45], [3, 53], [14, 57], [25, 52]])], c, { soft: [[14, 42, 8, .6], [28, 64, 9, -.4]], in(b) { K.clip(K.poly([[12, 54], [40, 50], [80, 70], [80, 99], [10, 99]]), () => scaly(K, b, 6, c, { la: .5 })); } });
  for (const [x, y] of [[68, 93], [19, 93]]) for (const d of [-5, 0, 5]) K.bit(x + d, y - 1, 190, 5, 3.6, '#e8dcc0'); K.eye(12.4, 45.4, 3, '#ffc83c', { rot: 14, white: '#141014' }); K.line(K.blob([[2.6, 50.6], [10, 52], [17, 49.4]], 1), '#16201c', 1.3); K.leaf(17, 40, 60, 11, 5, K.lit(c, .2), { vein: 0 }); K.leaf(12, 39, 30, 8, 4, K.lit(c, .2), { vein: 0 });
  const S = K.P('M20 66 C22 40 38 26 55 26 C74 26 88 42 91 66 C80 75 34 76 20 66Z'); K.solid(S, sh, { bevel: 5, hi: '#7ab0b8', lo: '#0c1a24', in() {
    for (const [x, y, r, k] of [[55, 38, 12.6, .3], [35.6, 47, 11.6, .24], [74, 47.4, 11.6, .02], [55, 59, 11.4, .1], [22, 61, 10, .14], [88, 62, 10, 0], [38, 68, 9, 0], [72, 69, 9, 0]]) { const p = K.poly([...Array(6)].map((_, i) => [x + Math.cos(i * TAU / 6) * r, y + Math.sin(i * TAU / 6) * r * .84])); K.solid(p, K.lit('#2e5a64', k), { bevel: 3, line: 1.6 }); K.line(K.poly([...Array(6)].map((_, i) => [x + Math.cos(i * TAU / 6) * r * .55, y + Math.sin(i * TAU / 6) * r * .46])), G > 1 ? K.al(o.el.glow, .9) : K.al('#a8d0c8', .5), 1.1); } } });
  K.metal(K.strip([[19, 65], [36, 73.4], [55, 75.4], [76, 73], [92, 65]], -3.2, 3.2), ed, { bevel: 1.4 });
  K.tube([[86, 72], [72, 66], [62, 50], [68, 34], [82, 28], [80, 14], [64, 10]], 7.6, 6.4, sn, { n: 44 }); K.tube([[85, 74], [71, 68], [60.6, 50], [66, 33], [80, 28.6]], 2.4, 2, '#d8e0a0', { line: 0, n: 30 });
  K.solid(K.blob([[70, 5], [60, 4.6], [50, 9], [48, 13], [56, 17], [68, 16]]), sn, { bevel: 2.2 }); K.eye(60, 9, 2.1, '#ff5a2a', { rot: 10, slit: 1, white: '#160c10' }); K.line(K.poly([[48.6, 13], [42, 14.6], [38.6, 12.6]], 1), '#e02a34', 1.1); K.line(K.poly([[42, 14.6], [39, 17]], 1), '#e02a34', 1.1); K.line(K.blob([[48.4, 12.6], [55, 14.6], [62, 13]], 1), '#0c241c', 1);
}, { fx: [[24, 26, 12], [92, 86, 10]], fit: .97 });

// 金翅大鵬: stooping from the sky, wings thrown wide, hooked bill, talons first
N1('12:金翅大鵬', (g, K, o, M, G) => {
  const c = '#d8982c', d = '#8a4a14', l = '#ffd868';
  for (let i = -2; i <= 2; i++) K.leaf(50 + i * 3, 66, 180 - i * 17, 27 - Math.abs(i) * 2, 9, i % 2 ? c : d, { prof: 'oval', vein: 0, line: 1 });
  two(s => wing(K, [[50 + s * 7, 46], [50 + s * 20, 28], [50 + s * 36, 21], [50 + s * 43, 12]], 10, s * 166, s * 34, t => 27 + 13 * Math.sin(Math.PI * Math.min(1, t * .9)), 9.6, t => K.mix(d, l, t * .9), s < 0 ? '#eab040' : c));
  hide(K, [sm([[41, 40], [50, 36], [59, 40], [62, 54], [57, 68], [50, 73], [43, 68], [38, 54]])], c, { soft: [[45, 50, 9, .7]], in(b) { scaly(K, b, 6.6, '#e0a83c', { la: .55 }); } });
  two(s => { hide(K, [limb(K, [[50 + s * 6, 64], [50 + s * 12, 72], [50 + s * 11, 79]], [12, 9, 4.6])], K.shade(c, .1)); for (const a of [-34, 0, 34]) { K.tube([[50 + s * 11, 79], [50 + s * 11 + Math.sin(a * RAD) * 5, 83], [50 + s * 11 + Math.sin(a * RAD) * 7, 88]], 3.6, 2.4, '#e8c04a', { n: 8 }); K.bit(50 + s * 11 + Math.sin(a * RAD) * 7, 86, 180 - a * .3, 7, 3.4, '#241a1c'); } });
  hair(K, [[43, 24], [50, 19], [58, 24], [62, 34]], 7, 13, 6.4, t => 6 + t * 116, l, { bend: 20, tip: '#fff4c0' }); K.solid(K.blob([[42, 24], [52, 21], [61, 27], [62, 38], [54, 46], [44, 43], [39, 34]]), c, { bevel: 3, hi: '#ffe08a' }); K.fill(K.blob([[41, 30], [48, 28.6], [54, 32], [48, 35], [42, 35]]), '#fff0c0');
  K.solid(K.P('M43 28 C34 27 26 31 26 42 C30 38.6 35 38.6 43 39.6 C45 36 45 31 43 28Z'), '#f0b830', { bevel: 1.8, gloss: .7 }); K.line(K.P('M29.4 38 C34 35.4 39 35.6 45 37.4'), '#5a2a0c', 1.2); K.fill(K.ell(38, 31.6, 1.3, .8), '#4a200c'); K.eye(48, 31.4, 3.2, '#e03818', { rot: 12, white: '#fff4d0' }); K.line(K.P('M41 27.6 C46 26 51 27.4 55 31'), '#5a2a0c', 2.2); if (G > 2) { K.relief(K.blob([[41, 47], [50, 52], [60, 46]], 1), 'gold', 2.4); K.stud(50, 52.6, 3, M.gem, 'gold'); }
}, { fx: [[88, 78, 11], [12, 78, 11]], fit: .88 });

// 青牛: water buffalo from the front, horns like a drawn bow, brass ring, a sage's scroll tied over the neck
N1('18:青牛', (g, K, o, M, G) => {
  const c = '#5a7484', hc = '#4a4048';
  hide(K, [sm([[24, 48], [50, 38], [76, 48], [92, 70], [98, 98], [2, 98], [8, 70]])], K.shade(c, .2), { soft: [[24, 66, 14, .5], [72, 72, 12, .3], [50, 90, 22, -.6]], in() { K.crease([[20, 60, 30, 74, 24, 96, 5], [82, 60, 72, 76, 78, 96, 5]], c); } });
  two(s => { const L = [[50 + s * 10, 33], [50 + s * 26, 34], [50 + s * 42, 27], [50 + s * 43, 11], [50 + s * 33, 5]]; K.tube(L, 14, 1.4, hc, { n: 30, w: t => 13.6 * (1 - Math.pow(t, 1.7)) + 1.2 }); const C = K.curve(L, 16); for (let i = 2; i < 12; i++) K.line(K.poly([[C[i][0], C[i][1] - 5 + i * .3], [C[i][0] + s * 1.6, C[i][1] + 5 - i * .3]], 1), K.al(i % 2 ? '#14100f' : '#b8a8a8', .5), 1); if (G > 2) K.metal(K.strip([C[6], C[7], C[8]], -6.4, 6.4), 'gold', { bevel: 1.2 }); K.leaf(50 + s * 17, 43, s * 108, 25, 12, K.shade(c, .1), { prof: 'ovate', vein: 0, bend: s * -20 }); K.leaf(50 + s * 20, 44, s * 108, 18, 6, '#8a6a70', { prof: 'ovate', vein: 0, bend: s * -20, line: 0 }); });
  face(K, o, { c, ex: 14.6, ey: 47, er: 4.2, eye: '#6a3a18', tilt: -14, white: '#1c1418', half: [[0, 26], [13, 28], [20, 38], [20, 50], [15, 62], [15, 74], [18, 82], [13, 91], [0, 94]], in() { K.soft(50, 86, 20, '#2c3840', .8); K.soft(44, 44, 11, '#c8dce4', .5); for (let i = 0; i < 4; i++) K.line(K.blob([[42, 58 + i * 5], [50, 60 + i * 5], [58, 58 + i * 5]], 1), K.al('#24323c', .3), 1.2); } });
  hair(K, [[42, 28], [50, 26], [58, 28]], 6, t => 11 + 6 * Math.sin(t * 3), 6, t => 204 - t * 48, '#34444e', { bend: 0 }); K.solid(half(K, [[0, 75], [10, 75], [16, 80], [12, 88], [0, 90]]), '#36444c', { bevel: 3, gloss: .5 }); two(s => K.fill(K.ell(50 + s * 9, 81, 4, 2.8, s * -24), '#0c0c10')); K.line(K.blob([[38, 90], [50, 92], [62, 90]], 1), '#141a20', 1.4);
  K.ring(50, 88, 8.6, 8.4, 0, 2.8, M.trim[2]); K.solid(half(K, [[0, 76], [7, 77], [6, 83.4], [0, 84]]), '#3e4e56', { bevel: 2, line: 0 }); if (G > 1) K.stud(50, 45, 2.8, M.gem, M.trim);
}, { fx: [[88, 50, 10], [12, 54, 10]] });

// 九色鹿: leaping deer in snow white, nine colours scattered over its back, a rainbow stole streaming behind
const NINE = ['#e84a4a', '#f08a30', '#f4cc3a', '#7ac850', '#36b48c', '#40b8e0', '#4a78e0', '#9a5ad8', '#e870b0'];
/** Slim deer for the rig: small head with antlers. */
function deer(K, o, q) {
  const T = q.T, c = q.c, w = { h: [13, 7, 3.4, 2.8], f: [10, 5.4, 3.4, 2.8] }; K.leaf(...T(75, 41), T.a(q.up || 40), 9 * T.s, 6 * T.s, '#ffffff', { vein: 0, prof: 'ovate', line: 1 });
  beast(K, { T, c, torso: [[37, 39], [52, 41.6], [66, 39], [75, 43], [75, 51], [67, 57], [53, 57], [39, 58], [31, 52], [31, 44]], neck: q.neck, nw: [18, 11, 7.6], far: q.far, near: q.near, lw: w, cleft: 1, hoof: '#4a3430', hr: 2.3, in: q.in }); const H = rig(K, ...T(...q.head), .42 * T.s, q.hr || 0, T.f < 0); q.horns(H);
  for (const [a, k] of [[62, .3], [80, 0]]) { const e = H(3, 2); K.leaf(e[0], e[1], H.a(a), 11 * T.s, 5.6 * T.s, K.shade(c, k), { prof: 'ovate', vein: 0, bend: 12 * T.f }); }
  K.solid(H.b([[4, -3], [-6, 1], [-14, 13], [-24, 25], [-31, 33], [-31, 40], [-24, 42], [-12, 36], [2, 31], [10, 20], [10, 6]]), c, { bevel: 2, in() { K.soft(...H(-28, 38), 5, '#5a4048', .7); } }); K.fill(K.ell(...H(-30, 35), 1.6, 1.2), '#1c1216'); K.fill(K.ell(...H(-7, 12), 2.1, 1.8, 0), '#1c1014'); K.fill(K.ell(...H(-8.4, 10), .7), '#fff');
}
N1('19:九色鹿', (g, K, o, M, G) => {
  const T = rig(K, 99, 4, 1, 0, 1), c = '#f6f0ea', hn = '#f0c050'; K.cloud(26, 95, 34, '#f0dce8'); K.cloud(70, 98, 40, '#dce8f8');
  const L = [[66, 38], [50, 30], [34, 40], [18, 32], [2, 44]]; NINE.forEach((k, i) => { const d = i - 4, O = K.offset(L, t => d * (1.1 + 1.5 * Math.sin(Math.PI * t) - .5 * t) * (1 + .12 * Math.sin(t * 9 + i)), 20); K.fill(K.strip(O, t => -.4 - 1.2 * Math.sin(Math.PI * Math.min(1, t * .92 + .1)), t => .4 + 1.2 * Math.sin(Math.PI * Math.min(1, t * .92 + .1))), K.mix(k, '#fff0dc', .22)); });
  deer(K, o, { T, c, up: 20, neck: [[37, 50], [29, 38], [28, 25]], head: [29, 21], hr: 0, far: [[[68, 49], [78, 58], [87, 60], [93, 68]], [[38, 50], [25, 52], [22, 62], [15, 61]]], near: [[[67, 49], [73, 63], [83, 68], [87, 78]], [[38, 51], [28, 60], [19, 60], [15, 68]]], in() { NINE.forEach((k, i) => { for (const e of [[41 + i * 3.7, 43.6 + (i % 2) * 3.4], [43 + i * 3.5, 51 - (i % 2) * 2]]) { const q = T(...e); K.fill(K.ell(q[0], q[1], 1.9), K.shade(k, .3)); K.fill(K.ell(q[0] - .2, q[1] - .3, 1.5), k); } }); },
    horns(H) { horn(K, [H.m([[4, 0], [12, -14], [8, -30], [16, -42]]), H.m([[12, -16], [26, -22], [34, -34]]), H.m([[9, -30], [-2, -38]])], 3, K.shade(hn, .25)); horn(K, [H.m([[-2, 0], [-6, -16], [-14, -28], [-10, -42]]), H.m([[-7, -18], [-20, -20], [-28, -30]])], 3.2, hn); } });
  K.beads(T.m([[23, 38], [28, 43], [36, 41]]), 7, 1.5, '#ffd24a'); K.stud(...T(28.6, 44), 2.4, M.gem, M.trim);
}, { fx: [[14, 76, 11], [90, 78, 10]] });

// 四不像: horse's face, stag's antlers thrown backward, goat's beard, scales on the neck, the bell of a general's mount
N1('20:四不像', (g, K, o, M, G) => {
  const c = '#a8703c', T = rig(K, 46, 40, 1.18, 14, 1), hc = '#d8c49a';
  horn(K, [[[40, 38], [32, 28], [18, 26], [6, 16]], [[30, 27], [28, 16], [20, 8]], [[17, 25.6], [8, 30]]], 5, K.shade(hc, .3));
  hide(K, [sm([[52, 38], [40, 36], [28, 46], [18, 66], [5, 98], [66, 98], [60, 82], [48, 66]])], c, { soft: [[30, 58, 11, .5], [54, 90, 16, -.5]], in() { K.clip(K.blob([[44, 60], [52, 72], [62, 98], [16, 98], [26, 72]]), () => scaly(K, [10, 56, 68, 98], 9, '#5a8a78', { la: .7 })); } });
  hair(K, [[42, 36], [32, 41], [24, 54], [16, 72]], 10, 15, 7.4, t => -84 - t * 40, '#5a2e1c', { bend: -30, tip: '#c08a50' });
  horse(K, o, T, { c, tack: 0, ear: [17, 8.4], muz: '#4a3024', eye: '#d89a30', blaze: [[-11, 8], [-15, 12], [-24, 27], [-27, 30], [-20, 24], [-14, 16]] }); horn(K, [[[48, 40], [46, 26], [34, 18], [30, 5]], [[45, 25], [56, 18], [58, 7]], [[35, 19], [22, 17]], [[56, 17], [66, 14]]], 5.6, hc);
  hair(K, T.m([[-24, 45], [-19, 44], [-14, 40]]), 4, 17, 5, t => 178 + t * 12, '#e8d8b8', { bend: 16 }); K.hem([[24, 74], [42, 86], [60, 78]], 6, M.cord); K.ball(43, 92, 5, M.trim[2], { gloss: 1, in() { K.line(K.P('M37 92.6 L49 92.6'), '#3a2010', 1.4); K.line(K.P('M43 92.6 L43 98'), '#3a2010', 1.6); } }); K.stud(...T(-10, 6), 2.6, M.gem, M.trim); K.fade(93, 101);
}, { fx: [[88, 30, 11], [88, 84, 10]] });

/** Dog or wolf head in profile, looking left; nape at the origin, about 44 long. */
function hound(K, o, T, q) {
  const c = q.c, s = T.s, D = K.shade(c, .65); if (q.open) { K.solid(T.b([[-4, 20], [-16, 25], [-27, 27.6], [-27.6, 31], [-18, 33.4], [-2, 32]]), K.shade(c, .2), { bevel: 1.6 * s }); K.fill(T.b([[-4, 16], [-18, 17], [-30, 17], [-25.6, 27], [-16, 27], [-2, 27]]), '#6a1a24'); K.fill(T.b([[-24, 25], [-18, 22], [-8, 21], [-6, 26], [-20, 27.4]]), '#e06a78'); for (const u of [-25.6, -22]) K.fill(T.p([[u - 1.2, 28], [u + 1.2, 27.6], [u - .6, 22.6]]), '#fffaf0'); }
  K.solid(T.b([[4, -4], [-6, -4], [-12, 2], [-20, 7], [-32, 9], [-37, 11], [-37, 16], [-32, 18.6], [-20, 20], [-10, 23], [-2, 29], [8, 28], [13, 12]]), c, { bevel: 3 * s, in() { if (q.mask) { K.soft(...T(-12, 21), 12 * s, q.mask, .95); K.soft(...T(-24, 18), 8 * s, q.mask, .8); K.soft(...T(-14, 4), 3.4 * s, q.mask, .9); } K.soft(...T(-24, 9), 7 * s, K.lit(c, .7), .5); K.soft(...T(-10, 14), 7 * s, D, .4); } });
  if (q.open) for (const [u, k] of [[-31, 5.4], [-24, 3], [-18, 2.6]]) K.fill(T.p([[u - 1.5, 18], [u + 1.6, 18.6], [u, 18 + k]]), '#fffaf0'); else K.line(T.b([[-34, 17.4], [-24, 19], [-13, 21]], 1), '#160e12', 1.2 * s); K.ball(...T(-36, 11.6), 3.1 * s, '#1c1620', { gloss: 1 });
  K.eye(...T(-10.6, 7.6), 2.9 * s, q.eye, { rot: T.a(16) + (T.f < 0 ? 180 : 0), white: '#120c12' }); K.line(T.b([[-15.6, 5.4], [-10, 3.2], [-5, 5]], 1), K.al(D, .9), 1.4 * s);
}
// 哮天犬: lean celestial hound, black and tan, head thrown up to bay at the sky
N1('21:哮天犬', (g, K, o, M, G) => {
  const c = '#343848', tn = '#d8904a', T = rig(K, 47, 42, 1.12, 46, 1);
  hide(K, [sm([[56, 42], [44, 36], [34, 46], [28, 66], [12, 98], [74, 98], [70, 80], [60, 62]])], c, { soft: [[38, 54, 9, .5], [30, 82, 14, .35], [64, 90, 13, -.5]], in() { K.soft(62, 88, 15, tn, .95); K.crease([[52, 56, 44, 74, 52, 96, 4]], c); } });
  K.leaf(...T(3, 0), 236, 23, 11, K.shade(c, .3), { prof: 'ovate', vein: 0, bend: 20 }); hound(K, o, T, { c, open: 1, mask: tn, eye: '#ffc040' }); K.leaf(...T(5, 3), 214, 27, 13, K.lit(c, .1), { prof: 'ovate', vein: 0, bend: 26 });
  const N = [[29, 62], [44, 72], [64, 68]]; K.metal(K.strip(N, 0, 8), 'gold', { bevel: 2 }); for (let i = 0; i < 6; i++) { const q = K.curve(K.offset(N, 0), 5)[i]; K.metal(K.poly([[q[0] - 2, q[1]], [q[0] + 2, q[1] + .6], [q[0] + .4, q[1] - 6]]), 'gold', { bevel: .8 }); } K.stud(47, 77, 3.4, M.gem, 'gold'); K.front(() => { const m = T(-36, 24); for (const r of [7, 12, 17]) { const p = new Path2D(); p.arc(m[0], m[1], r, -1.3, -.1); K.line(p, K.al(o.el.light, .8 - r * .03), 1.5); } }); K.fade(90, 99);
}, { fx: [[88, 56, 10], [14, 30, 11]] });

// 雪狼: arctic wolf from the front, wedge face, ice-pale eyes, a ruff full of snow
N1('23:雪狼', (g, K, o, M, G) => {
  const c = G > 2 ? '#dfe8f2' : '#c4ccd6', dk = '#6a7688', wt = '#fafcff';
  for (const [r, n, l, k] of [[35, 19, 21, dk], [29, 17, 20, K.mix(dk, c, .55)], [22, 13, 20, wt]]) for (let i = 0; i < n; i++) { const a = -165 + 330 * i / (n - 1), y = 57 - Math.cos(a * RAD) * r * .74; if (Math.abs(a) < 40) continue; hair(K, [[50 + Math.sin(a * RAD) * r * .8, y], [50.1 + Math.sin(a * RAD) * r * .8, y]], 1, l, 8.6, a * .94, k, { bend: a < 0 ? -16 : 16, tip: wt }); }
  two(s => { K.solid(K.blob([[50 + s * 9, 30], [50 + s * 15, 10], [50 + s * 20, 3], [50 + s * 26, 16], [50 + s * 27, 38]]), dk, { bevel: 2.4 }); K.fill(K.blob([[50 + s * 14, 30], [50 + s * 18, 14], [50 + s * 20, 10], [50 + s * 23, 20], [50 + s * 23, 34]]), '#d0b8bc'); hair(K, [[50 + s * 14, 32], [50 + s * 18, 33]], 2, 14, 4, s * 14, wt, { bend: 0 }); });
  face(K, o, { c, ex: 11.4, ey: 47, er: 4.2, eye: '#6ad0f0', tilt: 24, half: [[0, 26], [12, 26], [23, 36], [26, 50], [18, 60], [11, 68], [8, 80], [0, 85]], in() { K.fill(half(K, [[0, 26], [7, 27], [8, 36], [5, 44], [0, 48]]), K.al(dk, .85)); two(s => { K.fill(K.blob([[50 + s * 28, 48], [50 + s * 18, 53], [50 + s * 9, 58], [50 + s * 10, 88], [50 + s * 30, 70]]), wt); K.soft(50 + s * 6, 42, 4.4, wt, .9); K.soft(50 + s * 15, 60, 6, '#8a98ac', .4); }); K.fill(half(K, [[0, 60], [7, 64], [9, 84], [0, 90]]), wt); } });
  two(s => K.line(K.blob([[50 + s * 4, 51.4], [50 + s * 10, 42.6], [50 + s * 18, 41]], 1), '#2c3440', 1.8)); K.solid(half(K, [[0, 65], [6, 65.6], [5, 71], [0, 74]]), '#22242e', { bevel: 1.4, gloss: 1 }); K.line(K.poly([[50, 74], [50, 78]], 1), '#22242e', 1.3); K.line(K.blob([[41.6, 77], [45, 80], [50, 78], [55, 80], [58.4, 77]], 1), '#22242e', 1.5); two(s => K.fill(K.poly([[50 + s * 4.4, 79.6], [50 + s * 7.4, 78.8], [50 + s * 6, 84]]), '#fff'));
  if (G > 1) { K.relief(K.P('M50 30 L54 36 L50 42 L46 36Z'), M.trim, 1.2); K.ball(50, 36, 2, M.gem, { gloss: 1 }); } K.front(() => { for (const [x, y, r] of [[18, 28, 2.4], [84, 22, 2], [80, 82, 1.8], [22, 86, 2]]) for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; K.line(K.poly([[x - Math.cos(a) * r, y - Math.sin(a) * r], [x + Math.cos(a) * r, y + Math.sin(a) * r]], 1), '#f0faff', .8); } }); K.fade(90, 100);
}, { fx: [[88, 40, 10], [12, 48, 10]] });

// 赤鬃獅: roaring lion in profile, the mane a red bonfire around a tawny face
N1('24:赤鬃獅', (g, K, o, M, G) => {
  const c = '#d89a50', mn = '#b8301c', T = rig(K, 47, 28, 1.02, 0);
  for (const [r, n, l, k, w] of [[34, 15, 24, .4, 11], [27, 14, 24, .16, 10.4], [19, 12, 22, 0, 9.4]]) for (let i = 0; i < n; i++) { const a = -28 + 236 * i / (n - 1), x = 56 + Math.sin(a * RAD) * r * .72, y = 48 - Math.cos(a * RAD) * r * .82; hair(K, [[x, y], [x + .1, y]], 1, l * (1 + .16 * Math.sin(i * 2.4)), w, a + 6, K.lit(K.shade(mn, k), k ? 0 : .16), { bend: 34, tip: k > .3 ? '#7a1a14' : '#ff8a3a' }); }
  const s = 1.02; K.solid(T.b([[-26, 42], [-30, 50], [-22, 56], [-8, 54], [4, 46], [6, 34], [-8, 34]]), K.shade(c, .12), { bevel: 3 }); hair(K, T.m([[-24, 54], [-15, 56], [-4, 52]]), 5, 13, 6, t => 188 - t * 26, mn, { bend: -10, tip: '#ff8a3a' }); K.fill(T.b([[-28, 29], [-30, 38], [-25, 47], [-12, 47], [-2, 38], [-6, 28]]), '#4a1018'); K.fill(T.b([[-23, 44], [-19, 38], [-10, 36], [-6, 40], [-12, 46]]), '#e0606a');
  K.fill(T.p([[-27.4, 45], [-23.4, 46], [-26, 36]]), '#fff8ea'); K.fill(T.p([[-29, 30], [-24, 31], [-26.6, 41]]), '#fff8ea'); for (const u of [-20, -16]) K.fill(T.p([[u, 31.6], [u + 3, 31.6], [u + 1.4, 34.6]]), '#fff8ea');
  K.solid(T.b([[6, -3], [-4, -6], [-13, -1], [-19, 7], [-28, 12], [-34, 17], [-34, 23], [-31, 30], [-24, 33], [-15, 32], [-7, 33], [0, 42], [10, 38], [15, 20], [13, 4]]), c, { bevel: 4, in() { K.soft(...T(-25, 27), 9, '#fff0d4', .9); K.soft(...T(-20, 14), 7, '#ffe4a8', .7); K.soft(...T(-6, 22), 9, '#7a3a14', .4); K.soft(...T(6, 20), 10, '#ffe0a8', .4); for (const e of [[-27, 25], [-24, 27.6], [-28, 28.6], [-21, 25]]) K.fill(K.ell(...T(...e), .8), '#5a2a14'); K.crease([[...T(-16, 13), ...T(-14, 19), ...T(-18, 23), 2.4], [...T(-19, 11), ...T(-18, 17), ...T(-22, 20), 2]], c); } });
  K.solid(T.b([[-35, 15], [-30, 13.4], [-26, 16], [-29, 20.4], [-34, 21.6]]), '#4a2220', { bevel: 1.4, gloss: .8 }); K.eye(...T(-10.6, 8.6), 3.9, '#ffb020', { rot: 24, white: '#1c0e0c' }); K.line(T.b([[-18, 7.6], [-12, 3.6], [-4, 5]], 1), '#4a2010', 2.4); K.solid(K.ell(...T(7, 1), 7.4, 6.6, 30), K.shade(c, .06), { bevel: 2 }); K.fill(K.ell(...T(7, 2), 4.2, 3.8, 30), '#6a2a1c'); hair(K, T.m([[-6, -4], [2, -5], [10, -2]]), 4, 17, 8, t => 20 + t * 40, K.lit(mn, .2), { bend: 30, tip: '#ff9a48' });
  if (G > 2) { K.relief(T.b([[-13, -1], [-8, -4], [0, -5]], 1), 'gold', 1.6); K.stud(...T(-13, 0), 2.6, M.gem, 'gold'); } K.fade(91, 100);
}, { fx: [[88, 24, 10], [14, 80, 11]] });

// ---- fixed mounts ----
// 老青驢 (the first mount of the story): whole animal with straw panniers, going at its own pace
defFixed('eq_mt_01', (g, K, o) => {
  const c = pelt(K, o, '#7e8790'), T = rig(K, 0, 4, 1, 0), dk = '#3a343a'; K.tube(T.m([[75, 43], [80, 54], [79, 66]]), 2.8, 2, c); hair(K, [T(79, 64), T(80, 66)], 3, 13, 5, 182, dk, { bend: 6 });
  beast(K, { T, c, torso: [[37, 38], [52, 40], [66, 39], [75, 44], [76, 54], [67, 63], [53, 65], [38, 63], [29, 54], [30, 44]], neck: [[37, 49], [29, 38], [25, 29]], nw: [21, 16, 12], hoof: '#2c282c', hr: 2.8, far: [[[69, 52], [73, 68], [79, 76], [77, 86], [76, 90]], [[39, 54], [35, 68], [30, 77], [31, 86], [29, 90]]], near: [[[68, 52], [64, 68], [68, 77], [64, 88], [62, 92]], [[38, 54], [37, 69], [38, 79], [39, 89], [37, 93]]], lw: { h: [15, 9, 4.8, 4, 3.8], f: [12, 7.4, 4.8, 4, 3.8] }, in() { K.soft(...T(52, 64), 14, '#e6ddd0', .7); K.line(T.b([[43, 36], [41, 46], [40, 56]], 1), K.al(dk, .7), 3); } });
  hair(K, T.m([[27, 26], [33, 32], [38, 38]]), 8, 6, 4, t => 30 + t * 20, dk, { bend: 8 }); donkey(K, o, rig(K, ...T(24, 26), .56, -4), { tack: 1 });
  K.cloth(T.b([[45, 37], [62, 38], [63, 46], [45, 46]]), '#a8583a', { bevel: 1.6 }); const B = T.b([[43, 45], [65, 45], [63, 63], [46, 63]]); K.solid(B, '#c89a54', { bevel: 3, in() { for (let y = 40; y < 72; y += 3.4) for (let x = 40; x < 70; x += 4.6) { K.line(K.P(`M${x + (y % 2)} ${y} Q${x + 2.3} ${y - 1.6} ${x + 4.4} ${y}`), '#6a4418', 1); K.line(K.P(`M${x} ${y + 1.4} Q${x + 2.3} ${y} ${x + 4.4} ${y + 1.4}`), '#f0d090', .7); } } }); K.rope(T.m([[43, 46], [54, 48], [65, 46]]), 2.4, '#e0c080'); for (let i = 0; i < 9; i++) K.bit(...T(46 + i * 2.2, 46), -34 + i * 8, 9 + (i % 3) * 2, 2.4, i % 2 ? '#8ab04a' : '#e8cc70');
}, { cat: 'mount', base: '0:老青驢', fx: [[14, 78, 10]] });

// 林間白鹿: standing alert among young leaves
defFixed('eq_mt_02', (g, K, o) => {
  const T = rig(K, -1, 7, 1, 0), c = '#f0ece4', hn = '#b8905c'; K.tube([[98, 88], [92, 60], [78, 30], [60, 12]], 2.6, 1, '#6a4a34'); for (const [x, y, a, l] of [[86, 44, -40, 18], [91, 58, 20, 15], [80, 32, 60, 16], [72, 22, -20, 14], [93, 66, -50, 14], [62, 14, -60, 13]]) K.leaf(x, y, a, l, l * .5, y % 4 ? '#3f8a50' : '#6ab060', { vein: 3 });
  deer(K, o, { T, c, neck: [[37, 49], [31, 35], [28, 23]], head: [28, 20], hr: -4, far: [[[68, 50], [74, 64], [80, 72], [78, 86]], [[40, 52], [39, 66], [38, 76], [38, 88]]], near: [[[67, 50], [65, 66], [70, 75], [67, 90]], [[38, 52], [33, 65], [27, 72], [24, 82]]], in() { for (let i = 0; i < 14; i++) { const q = T(K.rr(44, 74), K.rr(42, 50)); K.fill(K.ell(q[0], q[1], 1.2), 'rgba(196,160,110,.75)'); } }, horns(H) { horn(K, [H.m([[5, 0], [18, -12], [16, -28], [26, -40]]), H.m([[17, -14], [32, -18], [40, -28]]), H.m([[16, -28], [6, -36]])], 3, K.shade(hn, .28)); horn(K, [H.m([[-2, -1], [-8, -16], [-20, -26], [-20, -40]]), H.m([[-9, -17], [-24, -16], [-34, -24]]), H.m([[-8, -15], [-2, -28]])], 3.2, hn); } });
  K.hem(T.m([[25, 35], [31, 41], [38, 38]]), 3.4, '#8a5a34', { pat: 'none' }); K.ball(...T(31, 44.6), 2.8, '#d8a83c', { gloss: 1 }); K.front(() => { for (let i = 0; i < 9; i++) K.leaf(8 + i * 10.4, 99, -34 + (i * 37) % 68, 9 + (i % 3) * 3, 5, i % 2 ? '#4a9a54' : '#7ac060', { vein: 0, line: .8 }); });
}, { cat: 'mount', base: '4:白鹿', fx: [[84, 62, 10]] });

// 踏雲麒麟: prancing on cloud, sapphire scales and a gold mane
defFixed('eq_mt_03', (g, K, o) => {
  const T = rig(K, 0, 1, 1, 0); K.cloud(76, 95, 46, '#f0dcc8'); K.cloud(14, 82, 26, '#f4e4d0');
  qilin(K, o, T, { c: '#2f7ab0', mane: '#f0b040', tip: '#ffe8a0', horn: '#e8c878', belly: '#f4e4b0', hoof: '#c89030', neck: [[37, 49], [31, 36], [31, 25]], head: [31, 19, .76, -6], far: [[[69, 50], [74, 66], [81, 74], [78, 86], [76, 90]], [[38, 52], [27, 62], [19, 70], [15, 77]]], near: [[[68, 51], [66, 68], [71, 77], [67, 87], [65, 91]], [[38, 53], [24, 54], [20, 65], [12, 66]]] });
  K.cloth(T.b([[46, 38], [61, 39], [63, 53], [47, 54]]), '#a82c2c', { bevel: 1.8, in() { K.relief(T.b([[46, 38], [61, 39], [63, 53], [47, 54]]), 'gold', 2.4); } }); K.solid(T.b([[44, 39], [47, 33], [53, 38], [59, 38], [63, 34], [64, 41], [54, 43]]), '#6a3420', { bevel: 1.6 }); K.front(() => { K.cloud(40, 101, 44, '#fff4e4'); });
}, { cat: 'mount', base: '8:麒麟', fx: [[88, 22, 11]] });
