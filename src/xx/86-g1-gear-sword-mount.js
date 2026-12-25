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
const hang = (K, A, u, len, q) => { const p = A.p(u, 0); K.pendant(p[0] - .5, p[1] + 1, len, q || { sway: 5 }); };
const S = (n, f, q) => def('sword', n, (g, K, o) => f(g, K, o, o.mat, o.g), q);

// 龍泉劍: drawn and laid across its lacquered scabbard; water ripples in the steel
S('1:龍泉劍', (g, K, o, M, G) => {
  const B = K.axis(88, 86, 17, 15), A = K.axis(12, 88, 90, 10), lac = G ? '#3c1a1c' : '#5a4430';
  K.bar(B, 6, 92, 6, 5.2, lac, { grain: G ? 'lacquer' : 'wood', in() { if (G > 1) for (let u = 14; u < 88; u += 9) K.relief(B.line([[u, -3], [u + 4, 0], [u, 3]]), M.trim, .8); } }); K.collar(B, 84, 7, 8, M.trim, { n: 3 }); K.guard(B, 4, [[-4, 0], [-3, 5], [2, 7], [8, 6.6], [6, 3], [9, 0]], M.trim); K.collar(B, 58, 6.6, 5, M.trim, { n: 2 });
  twin(K, A, tab([[30, 6.6], [84, 5.6], [T1(A), 0, 1]]), { u0: 30, u1: T1(A), w: 6.6, fuller: false, inlay: 0, in(b) { for (let u = 34; u < 98; u += 4.4) b.line === 0 || K.line(A.line([[u, -6.4], [u + 2.6, -3.4], [u, 0], [u + 2.6, 3.4], [u, 6.4]]), K.al(u % 8 > 4 ? '#eaf6ff' : '#2a5a70', .5), .9); } });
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
  const A = K.axis(24, 76, 94, 6), T = A.len, c = G > 1 ? '#f0b8b0' : G ? '#d8a48c' : '#b49a80', P = A.p(3, 0);
  twin(K, A, tab([[27, 7.4], [40, 7.4], [58, 6.2], [76, 7.2], [T, 0, 1]]), { u0: 27, u1: T, w: 7.4, ramp: K.tint(G > 2 ? 'gold' : 'bronze', '#8a9a80', .3), bev: .22, fuller: false, inlay: 0, damask: 0, in() { for (let u = 20; u < T; u += 6.6) for (const s of [1, -1]) K.line(A.line([[u, -8 * s], [u + 16, 8 * s]]), 'rgba(40,24,6,.6)', 1); for (let u = 30; u < T - 6; u += 6.6) for (const v of [-3.3, 0, 3.3]) { const q = A.p(u + (v ? 0 : 3.3), v); K.fill(K.ell(q[0], q[1], .9), G > 1 ? o.el.light : '#ffe9a8'); } } });
  K.grip(A, 9, 25, 3.2); K.guard(A, 26, [[-2.4, 0], [-3, 6], [-1, 11], [2.4, 8.6], [5, 10], [6, 4], [9, 0]], M.trim); const q = A.p(27, 0); K.stud(q[0], q[1], 2.4, '#3fa090');
  for (const [n, r, l, w, t] of [[7, 78, 18, 10, .22], [5, 52, 15.4, 9, 0], [3, 26, 11, 7.4, -.2]]) for (let i = 0; i < n; i++) { const a = 225 + (i / (n - 1) - .5) * 2 * r; K.leaf(P[0] + Math.sin(a * RAD) * 1.5, P[1] - Math.cos(a * RAD) * 1.5, a, l, w, t > 0 ? K.shade(c, t) : K.lit(c, -t), { prof: 'lotus', vein: 3, base: '#f4e4c0', tip: K.sat(K.shade(c, .22), 1.5), bend: (i / (n - 1) - .5) * 24 }); } K.stud(P[0], P[1], 3.2, '#e8c04a', M.trim); K.collar(A, 6.6, 4.4, 2.6, M.trim);
}, { fx: [[76, 26, 16], [44, 56, 13]] });

// 魚腸劍: a dagger whose hilt is a whole fish; the wavy blade comes out of the open mouth
S('4:魚腸劍', (g, K, o, M, G) => {
  const A = K.axis(10, 90, 90, 10), T = A.len, r = K.ramp(['iron', 'brass', 'silver', 'gold', 'gold'][G]), wav = (u, s) => s * tab([[50, 7.4], [94, 6], [T, 0, 1]])(u) + 2.6 * Math.sin((u - 50) * .27) * tab([[50, .4], [62, 1], [100, 1], [T, 0]])(u);
  K.blade(A, { u0: 50, u1: T, w: 7.4, l: u => wav(u, -1), r: u => wav(u, 1), fuller: false, inlay: 0, glint: [.5], in() { for (const v of [-3.6, 0, 3.6]) K.line(A.line([...Array(13)].map((_, i) => [50 + i * 5, v + 2.8 * Math.sin(i * 1.35 + v)])), K.al(v ? '#22303c' : '#eef6ff', .55), 1); } });
  for (const s of [-1, 1]) { K.metal(A.blob([[14, 0], [6, 5 * s], [-4, 14 * s], [1, 15 * s], [8, 10 * s], [15, 4 * s]]), r, { bevel: 1.6 }); K.metal(A.blob([[36, 8 * s], [30, 16.5 * s], [24, 17 * s], [26, 11 * s], [22, 7 * s]]), r, { bevel: 1.4 }); }
  for (const s of [-1, 1]) for (const e of [[1, 11], [2, 7]]) K.engrave(A.line([[13, 1.5 * s], [e[0], e[1] * s]]), r[2], .6);
  const P = A.sym([[12, 0], [13, 3], [22, 8], [34, 11], [44, 10.4], [52, 7.6], [57, 5], [53, 3.4], [50, 0]], 1); K.metal(P, r, { bevel: 2.6 }); K.clip(P, () => { K.clip(A.poly([[10, -14], [38, -14], [41, 0], [38, 14], [10, 14]]), () => K.scales(P.b, 7.4, K.mix(r[2], '#3a5a6a', .3), { la: .8 })); K.fill(P, A.across(32, 11, 0, 'rgba(255,255,255,.35)', .4, 'rgba(255,255,255,0)', 1, 'rgba(10,8,20,.55)')); });
  K.relief(A.line([[37, -10], [41.5, 0], [37, 10]]), r, 1.6); for (const s of [-1, 1]) { const e = A.p(46.5, 5.4 * s); K.ball(e[0], e[1], 2.6, G ? M.gem : '#d8c8a0', { gloss: 1 }); K.fill(K.ell(e[0], e[1], 1.1), '#141018'); }
}, { fx: [[76, 24, 15], [22, 62, 13]], fit: .97 });

// 太阿劍: the king's sword; steel wings rise from the guard along the blade, waves run down the middle
S('6:太阿劍', (g, K, o, M, G) => {
  const A = K.axis(15, 85, 93, 7), T = A.len; hang(K, A, 3, 19, { sway: 4, c: o.els[0] ? M.cord : '#a8322c' });
  twin(K, A, tab([[29, 7], [86, 6.4], [T, 0, 1]]), { u0: 29, u1: T, w: 7, bev: .28, fuller: false, inlay: 0, in() { for (const v of [-1.6, 1.6]) K.line(A.line([...Array(15)].map((_, i) => [44 + i * 4, v + (i % 2 ? 1.5 : -1.5)])), v < 0 ? '#eefaff' : '#2c4c66', 1.1); } });
  for (const [a, b, w] of [[58, 15, 5], [51, 19, 5], [43, 21.5, 5]]) for (const s of [-1, 1]) K.metal(A.blob([[28, 2 * s], [30, 11 * s], [a - 8, b * s], [a, (b + 1.4) * s], [a - 9, (b - w) * s], [34, 5 * s]]), a === 51 && G > 1 ? M.trim2 : M.trim, { bevel: 1.5, a: s < 0 ? 55 : 80 });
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
  K.locks([[P[0] - 2, P[1] - 2], [P[0] + 1, P[1] + 1], [P[0] + 4, P[1] + 3]], 5, t => 34 - t * 6, 4.6, t => 196 - t * 92, hair, { bend: -46, tip: '#54404e' });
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
  for (const [s, d] of [[-1, 2], [1, -5]]) { const Q = L => A.poly(L.map(e => [e[0] + d, e[1] * s])); K.metal(Q([[58, 4], [77, 4], [77, 23], [58, 23]]), ir, { bevel: 2.4, matte: 1 }); K.metal(Q([[58, 4], [77, 4], [80, 7.4], [61, 7.4]]), 'bright', { bevel: .8 }); for (const v of [12, 18]) K.engrave(A.line([[60 + d, v * s], [75 + d, v * s]]), ir[2], .9); }
  facet(K, A, [[29, 6.6], [92, 6.6], [T, 0]], K.tint('bright', '#1f9a8c', .42), { edge: 2, in(r) { K.fill(A.poly([[92, -7], [T, 0], [92, 7], [88, 0]]), K.al('#eafffa', .7)); if (G > 2) K.beam(A.line([[34, 0], [84, 0]]), o.els[0] ? o.el.glow : '#7af0d8', 1.3); } });
  K.grip(A, 7, 27, 3.7, { c: '#27424a' }); K.jade(A.sym([[25, 0], [26, 8.4], [29, 9.4], [32, 6], [34, 0]]), M.jade); hoop(K, A, 1, 6, 2.8, M.trim); K.collar(A, 6, 4.6, 2.6, M.trim);
}, { fx: [[80, 20, 14], [30, 58, 12]] });

// 君子劍: upright and plain. Dark blunt-pointed blade with a gold bamboo, stepped square guard, a jade disc on a white cord
S('15:君子劍', (g, K, o, M, G) => {
  const A = K.axis(20, 74, 93, 7), T = A.len, P = A.p(0, 0);
  K.rope([[P[0], P[1]], [P[0] + 6, P[1] + 5], [P[0] + 13, P[1] + 2]], 1.6, '#f0ead8'); const X = P[0] + 21, Y = P[1] + 9; K.rope([[P[0] + 13, P[1] + 2], [X, Y - 4]], 1.6, '#f0ead8'); K.tassel(X, Y + 7, 12, 6, '#f0ead8');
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
  for (const [u, v, r, k] of [[25, -14, 5.6, .1], [40, 10, 4.6, .3], [32, 17, 5.6, 0], [27, 0, 7.6, .16]]) { const q = A.p(u, v); K.bloom(q[0], q[1], r, 5, K.lit(M.dye('#ee92ac'), k), {}); }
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
  const C = [...Array(20)].map((_, i) => { const t = i / 19, a = 2.2 + t * 6.6, q = 2 + t * 9.4; return [17 + Math.cos(a) * q, 83 + Math.sin(a) * q]; }); K.tube(C.concat([A.p(12, 5), A.p(20, 0)]), 1.6, 7, '#d8a030', { n: 50 });
  K.blade(A, { u0: 42, u1: T, w: 6, l: u => w(u, -1), r: u => w(u, 1), ramp: K.tint('gold', '#fff0c0', .25), fuller: false, inlay: 0, bev: .3, in(b) { b.line(0, '#8a4f10', 1.6); } });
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
  const seg = (a, b) => { const q = C.slice(a, b + 1), W = i => 5 * (i > 70 ? Math.pow((n - i) / 20, .7) : 1), e = (s, k) => q.map((p, j) => { const i = a + j, u = C[Math.max(0, i - 1)], v = C[Math.min(n, i + 1)], l = Math.hypot(v[0] - u[0], v[1] - u[1]), w = W(i) * s * k; return [p[0] - (v[1] - u[1]) / l * w, p[1] + (v[0] - u[0]) / l * w]; }), P = K.poly(e(-1, 1).concat(e(1, 1).reverse())); K.line(P, r[0], 2); K.fill(P, r[2]);
    for (let j = 0; j < q.length - 1; j++) { const i = a + j, u = q[j], v = q[j + 1], l = Math.hypot(v[0] - u[0], v[1] - u[1]), k = (-.5 * (v[1] - u[1]) - .86 * (v[0] - u[0])) / l, L1 = e(-1, 1), L0 = e(0, 1), L2 = e(1, 1), sh = Math.pow(Math.abs(Math.sin(i * .11 + .6)), 3); for (const [X, s] of [[L1, 1], [L2, -1]]) { const f = K.poly([X[j], X[j + 1], L0[j + 1], L0[j]]), col = s * k > 0 ? K.mix(r[1], r[2], sh) : K.mix(r[3], r[4], sh); K.fill(f, col); K.line(f, col, .4); } }
    K.line(K.poly(q, 1), K.al(r[4], .8), .8); K.line(K.poly(e(-1, .92), 1), '#ffffff', .7); K.line(K.poly(e(1, .92), 1), K.al(r[4], .7), .6); };
  seg(48, 90); seg(0, 50);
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
  K.back(() => { K.fill(A.sym([[44, 0], [50, 6], [63, 9], [76, 6], [86, 0]], 1), 'rgba(18,6,34,.92)'); for (let j = 0; j < 3; j++) { const L = []; for (let i = 0; i <= 20; i++) { const a = j * TAU / 3 + i * .26, q = 1 + i * .62; L.push(A.p(63 + Math.cos(a) * q * 1.35, Math.sin(a) * q * .72)); } K.wisp(L, 3, j % 2 ? '#8cd83c' : '#a050f0', .95, '#eaffb8', .7); } K.soft(cx[0], cx[1], 7, '#e8c0ff', .9); });
  for (const s of [-1, 1]) K.metal(A.blob([[32, 2 * s], [36, 9 * s], [48, 13 * s], [63, 16 * s], [77, 13 * s], [90, 6.6 * s], [T, 0], [88, 0], [77, 5.6 * s], [63, 8.4 * s], [50, 5.6 * s], [42, 0]]), r, { bevel: 2.4, a: s < 0 ? 55 : 95 });
  for (const s of [-1, 1]) for (const u of [54, 63, 72]) K.bit(...A.p(u, 8.6 * s), A.ang - 90 * s, 5.4, 3.4, '#d8c8f0');
  K.grip(A, 9, 27, 3.8, { c: '#3a2454' }); for (const s of [-1, 1]) K.metal(A.blob([[28, 0], [25, 8 * s], [31, 15 * s], [40, 15 * s], [34, 11 * s], [35, 5 * s], [38, 0]]), M.trim, { bevel: 2 }); const q = A.p(32, 0); K.ball(q[0], q[1], 3.6, '#9ae04a', { gloss: 1 }); K.fill(K.ell(q[0], q[1], .9, 3, A.ang), '#160a20');
  const e = A.p(3, 0); for (let i = 0; i < 6; i++) K.ring(e[0] + 3 + i * 4.6, e[1] + 3 + 3 * Math.sin(i * .9), 2.9, i % 2 ? 1.2 : 2.1, i * 12, 1.3, '#8a84a0'); K.guard(A, 4, [[-5, 0], [-3, 5.4], [3, 5], [4, 0]], M.trim);
}, { fx: [[84, 32, 12], [22, 58, 11]] });

// 絕仙劍: a blade already broken into five shards, held in line by one bolt of lightning
S('27:絕仙劍', (g, K, o, M, G) => {
  const A = K.axis(11, 89, 92, 8), T = A.len, c = o.els[0] ? o.el.glow : '#9a74f0', r = K.tint('bright', '#7a6ad0', .32); K.back(() => K.soft(...A.p(66, 0), 34, c, .6));
  const sh = [[[31, 0], [31, 8], [40, 10], [44, 4], [48, 0], [43, -5], [42, -9], [32, -8]], [[47, 6], [53, 11.6], [59, 7.6], [62, 0], [56, -6], [51, -10.4], [47, -5], [51, 0]], [[63, 7], [70, 10], [75, 3], [73, -4], [70, -10.6], [64, -6], [66, 0]], [[78, 5], [84, 9.6], [90, 3], [86, -3], [85, -9.4], [78, -5]], [[92, 6], [T + 4, 0], [92, -6.4], [95, 0]]], off = [0, 1.6, -1.8, 1.4, -.4];
  sh.forEach((L, i) => { const q = L.map(e => [e[0], e[1] + off[i]]), P = A.poly(q), m = off[i]; K.fill(P, r[2]); K.clip(P, () => { K.fill(A.poly([[28, m], [T + 6, m], [T + 6, -16], [28, -16]]), A.along(L[0][0], L[0][0] + 16, 0, r[3], .5, r[4], 1, r[3])); K.fill(A.poly([[28, m], [T + 6, m], [T + 6, 16], [28, 16]]), A.along(L[0][0], L[0][0] + 16, 0, r[1], .5, r[2], 1, r[0])); K.line(P, K.al(r[4], .8), 2.2); }); K.line(P, r[0], .9); });
  K.front(() => { const L = [30, 38, 47, 55, 64, 71, 80, 88, T].map((u, i) => A.p(u, i % 2 ? 2.8 : -2.8)); K.beam(K.poly(L, 1), c, 1.2); });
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

/** Point just short of the axis end: tips stay clear of the frame. */
function T1(A) { return A.len; }
