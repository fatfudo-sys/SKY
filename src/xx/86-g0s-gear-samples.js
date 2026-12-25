// 86-g0s-gear-samples.js — 裝備圖像的十二張範例（docs/modules/gearicons.md）：各類一到兩張，作為品質標準。
// 負責該類的檔案（86-g1- … 86-g6-）可以把範例搬走或重新 def，後定義者生效。
const XX = window.XX; if (!XX || !XX.gearIcons) return;
const { def } = XX.gearIcons, TAU = Math.PI * 2, RAD = Math.PI / 180;

// 青鋒劍: slim straight sword, blue-green edge, open cloud guard, disc pommel with a cord
def('sword', '0:青鋒劍', (g, K, o) => {
  const M = o.mat, G = o.g, A = K.axis(19, 81, 94, 6), P = A.p(5, 0); K.shadow(52, 90, 30, 4, .3);
  K.pendant(P[0] - .5, P[1] + 1, 19, { sway: 5, s: .9 });
  K.blade(A, { u0: 29, u1: A.len, w: 6.6, tip: 15, ramp: K.tint(M.blade, '#4fb0a4', .3), fuller: [30, 84, 1.05], light: o.els[0] ? o.el.glow : '#8ff0dc' });
  K.grip(A, 9, 25, 3.1, { c: G ? M.wrap : '#6f6a50' });
  // guard: two cloud lobes reaching toward the blade
  K.guard(A, 27, [[-3, 0], [-3.4, 4.5], [-2.2, 9], [.6, 12.6], [4.6, 12.8], [6.4, 10], [4.4, 7.6], [2.8, 6.4], [3.4, 3.4], [5.8, 0]], M.trim, { bevel: 2.4 });
  if (G >= 2) for (const s of [-1, 1]) A.at(27.6, s * 4.2, s * 82, .72, () => K.scroll(0, 2, 9, 0, G > 2 ? M.trim2 : M.trim, 1.6, s));
  if (G) { const q = A.p(27.6, 0); K.stud(q[0], q[1], 2.7, G >= 2 ? M.gem : '#4f9a88', M.trim); }
  K.collar(A, 7.6, 3.7, 2.6, M.trim);
  K.guard(A, 4, [[-4.6, 0], [-3.8, 3.4], [-.4, 5], [2.8, 3.6], [4, 2], [4, 0]], M.trim, { bevel: 2 }); if (G) { K.ball(P[0] - .7, P[1] + .7, 2, G >= 2 ? M.jade : '#5a4a34', { gloss: .8, line: .8 }); }
}, { fit: .95, dy: -2, dx: 1, fx: [[76, 26, 17], [30, 66, 15]] });

// 巨闕劍: a slab of a sword. Broad bronze-cored blade with lozenge pattern, two cut-outs at the shoulder, mask guard, two-hand grip
def('sword', '5:巨闕劍', (g, K, o) => {
  const M = o.mat, G = o.g, A = K.axis(12, 88, 91, 9), T = A.len, w = 13.4, core = K.ramp(G >= 3 ? 'gold' : 'bronze'); K.shadow(54, 91, 34, 5, .4);
  const hw = u => { const t = (u - T + 20) / 20; return t > 0 ? w * (1 - Math.pow(t, 1.7) * .98) : u < 41 ? w - 3.6 * Math.sin(Math.PI * Math.max(0, (u - 34) / 7)) : w * (1 - .04 * (u - 41) / 50); };
  K.blade(A, { u0: 31, u1: T, w, l: u => -hw(u), r: hw, bev: .3, fuller: false, damask: 0, inlay: 0, glint: [.86], in() {
    const L = [[31, 6.2], [78, 5.4], [87, 0]], p = A.sym(L); K.metal(p, core, { bevel: 2, a: 45, matte: G < 2, in() { g.lineWidth = .8; for (let u = 24; u < 96; u += 6) for (const s of [1, -1]) { K.line(A.line([[u, -7 * s], [u + 7, 0], [u + 14, 7 * s]]), K.al(core[0], .75), 1); K.line(A.line([[u + .8, -7 * s], [u + 7.8, 0], [u + 14.8, 7 * s]]), K.al(core[4], .55), .5); } } });
    if (G >= 2) for (let u = 37; u < 80; u += 6) { const q = A.p(u, 0); K.fill(K.ell(q[0], q[1], 1.25), G >= 3 ? o.el.light : '#6fd0b0'); }
  } });
  K.grip(A, 7, 26, 4.1);
  K.guard(A, 27, [[-3.6, 0], [-4, 7], [-2.6, 13], [-4, 17.6], [2.4, 18.6], [5, 15], [4.4, 9.4], [6.4, 5], [5, 0]], M.trim, { bevel: 3 });
  // beast mask: brow scrolls and two eyes
  for (const s of [-1, 1]) { A.at(26.6, s * 8.6, s * 86, .9, () => K.scroll(0, 3, 9, 0, G >= 2 ? M.trim : core, 1.9, s)); const e = A.p(28.4, s * 4.4); K.stud(e[0], e[1], 1.9, G ? M.gem : '#3a2c22', null, { rim: 0 }); }
  K.collar(A, 6, 5, 3, M.trim); K.guard(A, 2, [[-4.4, 0], [-4, 5], [-1, 7.2], [3, 6.6], [4.4, 4.6], [4.4, 0]], M.trim, { bevel: 3, hard: 1 }); const q = A.p(1.2, 0); K.stud(q[0], q[1], 2.5, M.gem, core);
}, { fx: [[74, 30, 22], [30, 58, 16]] });

// 九環刀: broad sabre swelling toward the point, nine rings through the back, red cloth at the ring pommel
def('sabre', '5:九環刀', (g, K, o) => {
  const M = o.mat, G = o.g, A = K.axis(15, 87, 83, 15, 0), T = A.len + 1; K.shadow(54, 91, 32, 5, .35);
  const sp = u => -5.6 - 1.6 * Math.max(0, (u - 60) / 40), rings = [...Array(9)].map((_, i) => 35 + i * 6.8), ring = f => { for (const u of rings) { const q = A.p(u, sp(u) - .6); K.ring(q[0], q[1], 2.7, 2.7, -45, 1.5, M.trim[2], f); } }, sash = K.sat(G ? '#b8322a' : '#96503e', G ? 1 : .8);
  const P = A.p(1.5, 0); K.ribbon([[P[0], P[1]], [P[0] - 4, P[1] - 14], [P[0] + 1, P[1] - 27], [P[0] - 6, P[1] - 38]], t => 5 + 3 * t, sash, { turns: 3 }); K.ribbon([[P[0], P[1]], [P[0] + 13, P[1] + 3], [P[0] + 23, P[1] - 2], [P[0] + 34, P[1] + 4]], t => 5 + 3 * t, K.shade(sash, .12), { turns: 3, ph: 2 });
  ring('back');
  K.blade(A, { kind: 'sabre', u0: 28, u1: T, w: 12, tip: 22, bev: .42, l: u => sp(u) + (u > T - 9 ? (u - T + 9) * .32 : 0), r: u => { const t = (u - 28) / (T - 28); return t < .74 ? 6 + 9.4 * Math.pow(t / .74, 1.5) : 15.4 - 19.6 * Math.pow((t - .74) / .26, 1.9); }, fuller: [31, 74, .8, -2.4], glint: [.42, .7] });
  ring('front');
  K.grip(A, 7, 25, 3.4); K.guard(A, 26.4, [[-2, 0], [-2.8, 6], [-1.2, 10.4], [2.2, 10.4], [3.2, 6], [2.6, 0]], M.trim, { bevel: 2.4 }); K.collar(A, 6, 4, 2.4, M.trim);
  K.ring(P[0], P[1], 5, 5, 0, 2.9, M.trim[2]); if (G >= 2) { const q = A.p(26.6, 0); K.stud(q[0], q[1], 2.4, M.gem); }
}, { fx: [[78, 34, 18], [40, 78, 14]] });

// 紅纓槍: leaf head with a hard ridge, thick red horsehair, waxed ash shaft
def('pole', '0:紅纓槍', (g, K, o) => {
  const M = o.mat, G = o.g, A = K.axis(5, 95, 93, 7), T = A.len; K.shadow(46, 92, 28, 4, .3);
  K.bar(A, 0, 74, 3.1, 3.1, ['#b08a58', '#b98c50', '#8a4a2c', '#6c1f22', '#54222e'][G], { grain: G < 2 ? 'wood' : 'lacquer' }); if (G) { K.collar(A, 1, 3.9, 6, M.trim, { n: 2 }); K.collar(A, 34, 3.7, 4, M.trim, { n: G > 2 ? 3 : 1 }); }
  const q = A.p(77, 0), red = G ? '#cc2a20' : '#a8402e'; K.tuft(q[0], q[1], 218, 30, 10, red, { spread: 38, n: 84, grav: .12 });
  const hw = u => { const t = (u - 86) / (T - 86); return t < 0 ? 3 : t < .3 ? 3 + 7 * Math.sin(t / .3 * Math.PI / 2) : 10 * Math.pow(1 - (t - .3) / .7, .82); };
  K.collar(A, 73, 5.2, 7, M.trim, { n: 2 }); K.bar(A, 79, 89, 3.7, 2.9, M.trim);
  K.blade(A, { u0: 86, u1: T, w: 10, l: u => -hw(u), r: hw, fuller: G > 1 ? [92, 112, 1, 0] : false, inlay: 0, glint: [.55] }); if (G >= 2) { const e = A.p(90, 0); K.stud(e[0], e[1], 2.2, M.gem); }
}, { fx: [[72, 28, 18], [28, 72, 14]] });

// 虎頭拳套: a fist coming at you, the tiger's mask pulled over the back of the hand, fangs over steel knuckles
def('fist', '5:虎頭拳套', (g, K, o) => {
  const M = o.mat, G = o.g, hide = ['#a87c4a', '#c8822e', '#d88a2a', '#e89a34', '#f0ead8'][G], ink = G === 4 ? '#4a4258' : '#3a2018', lea = M.leather; K.shadow(48, 93, 32, 5);
  // forearm cuff going back to the upper right
  K.leather(K.P('M56 34 L74 6 L95 22 L82 54Z'), lea, { folds: [[70, 18, 74, 30, 72, 42, 3]] }); K.hem([[72, 5], [85, 10], [97, 24]], 8, K.shade(lea, .35)); for (const e of [[70, 26, 86, 38]]) K.hem([[e[0] - 6, e[1] - 3], [e[0] + 5, e[1] + 3], [e[2], e[3] + 3]], 5, K.shade(lea, .5), { pat: 'none' }); K.stud(80, 31, 2.8, G ? M.gem : '#8a8a8e');
  // fist and knuckle plates
  K.leather(K.P('M14 62 C12 80 20 92 34 93 L62 93 C76 92 83 80 80 62Z'), K.shade(lea, .2), {}); K.leather(K.P('M70 60 C82 60 88 68 85 77 C82 86 72 88 66 82 L62 68Z'), lea, { bevel: 3 });
  [[17, 15], [32, 16], [48, 16], [64, 14]].forEach((e, i) => { K.metal(K.P(`M${e[0]} 70 L${e[0] + e[1] - 1.6} 70 L${e[0] + e[1] - 2.4} 87 Q${e[0] + e[1] / 2 - 1} 92 ${e[0] + 1.4} 87Z`), M.blade, { matte: !G, bevel: 3.2 }); const x = e[0] + e[1] / 2 - .8, p = K.poly([[x - 3.6, 80], [x, 73.5], [x + 3.6, 80], [x, 86.5]]); K.metal(p, G >= 3 ? M.trim : M.blade, { bevel: 1.8 }); });
  // ears, mask
  for (const m of [d => d, K.mir]) { const f = d => K.P(m(d).replace(/(-?[\d.]+) (-?[\d.]+)/g, (q, a, b) => a - 2 + ' ' + b)); K.solid(f('M22 34 C12 26 13 12 21 9 C31 8 38 16 40 24Z'), hide, { bevel: 4 }); K.solid(f('M24 29 C19 24 19 17 22.5 15 C29 15 33 20 34 24Z'), K.shade(hide, .55), { bevel: 1, line: .4 }); }
  const face = K.P('M48 17 C62 16 74 22 79 34 L85 42 L80 47 L86 56 L77 59 C75 68 66 73 58 71 C53 68 43 68 38 71 C30 73 21 68 19 59 L10 56 L16 47 L11 42 L17 34 C22 22 34 16 48 17Z');
  K.coat(face, hide, [[34, 30, 14, .5], [48, 52, 14, .45], [74, 56, 14, -.4], [24, 60, 10, -.25]], { bevel: 5, dir: 200, hair: 70, in() {
    K.soft(48, 62, 17, '#fff6e2', .85, .7); for (const s of [-1, 1]) { K.soft(48 + s * 14, 34, 9, '#fff6e2', .8, .6); for (const e of [[33, 31, 24, 33, 21, 40, 4.4], [36, 45, 27, 47, 24, 55, 4.2], [33, 57, 26, 60, 24, 67, 3.4]]) { const X = v => 48 + s * v, L = [[X(e[0]), e[1]], [X(e[2]), e[3]], [X(e[4] - 3), e[5]]]; K.fill(K.strip(L, t => -e[6] / 2 * (1 - t), t => e[6] / 2 * (1 - t), 10), K.al(ink, .92)); } }
    for (const e of [[20, 11], [25.4, 9], [30.6, 6]]) K.fill(K.strip([[48 - e[1], e[0] - 1.4], [48, e[0] + 1], [48 + e[1], e[0] - 1.4]], t => -1.5 * Math.sin(Math.PI * t), t => 1.5 * Math.sin(Math.PI * t), 12), K.al(ink, .92)); K.fill(K.strip([[48, 18], [48, 33]], -1.1, 1.1, 4), K.al(ink, .9));
  } });
  for (const s of [-1, 1]) { K.solid(K.blob([[48 + s * 4.4, 45], [48 + s * 9, 37.6], [48 + s * 18, 32], [48 + s * 25, 30.6], [48 + s * 21, 36.6], [48 + s * 12, 41]]), G ? M.trim[2] : K.shade(hide, .45), { bevel: 1.6, mat: G ? 'metal' : '' }); K.eye(48 + s * 14.4, 43.6, 4.3, G >= 2 ? M.gem : '#e0a42a', { rot: -s * 20, slit: 1, look: -s * .3, white: '#f4d890' }); }
  K.solid(K.P('M41 50 C44 47 52 47 55 50 C54 56 50 58 48 58.6 C46 58 42 56 41 50Z'), G >= 2 ? '#a8443c' : '#6a3028', { bevel: 1.8, gloss: .8 }); for (const s of [-1, 1]) for (const e of [[47, 6.4, 9], [49.6, 7.6, 10.4]]) K.line(K.P(`M${48 + s * e[1]} ${e[0] - 3} Q${48 + s * (e[1] + 1)} ${e[0]} ${48 + s * e[2]} ${e[0] + 2.6}`), K.al(ink, .7), .9);
  K.fill(K.P('M48 61 C42 65 36 65 31 63 C31 70 35 72 40 71.4 L56 71.4 C61 72 65 70 65 63 C60 65 54 65 48 61Z'), '#2a0e12'); K.line(K.P('M48 58 L48 61.4 C43 66 36 66 30.6 62.4 M48 61.4 C53 66 60 66 65.4 62.4'), ink, 1.3); for (const x of [41.6, 45.2, 48.8, 52.4]) K.solid(K.P(`M${x - .2} 71.6 L${x + 1.6} 67.4 L${x + 3.4} 71.6Z`), '#f2ead8', { bevel: 0, line: .6 });
  for (const s of [-1, 1]) { const X = v => 48 + s * v; K.solid(K.P(`M${X(9)} 65.5 L${X(16.5)} 64.5 Q${X(14.6)} 75 ${X(11)} 80 Q${X(8.8)} 72 ${X(9)} 65.5Z`), G >= 3 ? '#fff2cc' : '#f2ead8', { bevel: 1.8, gloss: .9 }); if (G >= 3) K.metal(K.rrect(X(12.6) - 4.2, 64, 8.4, 3.4, 1), M.trim, { bevel: 1 }); g.fillStyle = K.al(ink, .7); for (const e of [[19, 58], [22, 61], [17, 62]]) g.fillRect(X(e[0]), e[1], .9, .9); }
  if (G >= 2) K.stud(48, 13.6, 3.6, M.gem);
}, { fx: [[84, 62, 14], [14, 24, 12]] });

// 玉骨摺扇: open fan, jade sticks below, pleated leaf with an ink landscape, tassel at the rivet
def('exotic', '1:玉骨摺扇', (g, K, o) => {
  const M = o.mat, G = o.g, X = 54, Y = 78, R1 = 57, R0 = 25, a0 = -63, a1 = 41, n = 11, at = (a, r) => [X + Math.sin(a * RAD) * r, Y - Math.cos(a * RAD) * r], pap = ['#d8c8a4', '#f0e4c8', '#f4ecd8', '#f6e8c8', '#fbf4e4'][G]; K.shadow(52, 90, 30, 5, .35);
  K.pendant(X + 1, Y + 1, 21, { s: 1, sway: 3 });
  const stick = (a, w, c) => { const A = K.axis(...at(a, -6), ...at(a, R0 + 7)); const p = A.poly([[0, -w * .7], [6, -w * .8], [20, -w], [40, -w * .8], [40, w * .8], [20, w], [6, w * .8], [0, w * .7]]); K.fill(p, A.across(20, w, 0, K.lit(c, .7), .4, c, 1, K.shade(c, .4))); K.line(p, K.al(K.shade(c, .8), .8), .8); if (G >= 2) K.line(A.line([[16, 0], [27, 0]]), K.al(M.trim[1], .7), .8); };
  for (let i = 1; i < n; i++) stick(a0 + (a1 - a0) * i / n, 2.1, M.jade);
  const arc = (r, b, e, m) => [...Array(m + 1)].map((_, i) => at(b + (e - b) * i / m, r)), leaf = K.poly(arc(R1, a0, a1, 30).concat(arc(R0, a0, a1, 30).reverse()));
  K.fill(leaf, pap); g.save(); g.clip(leaf);
  const inkc = G >= 3 ? '#2c4a5a' : '#3a4048', hill = (L, c, t) => { const p = K.blob(L.map(q => at(q[0], q[1])).concat([at(a1 + 4, R0 - 4), at(-10, R0 - 6), at(a0 - 4, R0 - 4)])); K.fill(p, K.rad(X, Y, 50, 0, K.al(c, 0), .5, K.al(c, 0), .72, K.al(c, t * .8), 1, K.al(c, t))); };
  if (G) { const s = at(14, 47); K.fill(K.ell(s[0], s[1], 4.8), G >= 3 ? M.trim[3] : '#d0503a'); }
  hill([[-66, 36], [-52, 45], [-44, 50], [-36, 42], [-22, 48], [-12, 38], [6, 41], [22, 34], [44, 38]], inkc, .5); hill([[-66, 32], [-56, 39], [-49, 41], [-38, 33], [-24, 38], [-12, 31], [10, 30], [26, 35], [34, 38], [44, 31]], inkc, .95);
  for (const e of [[-53, 41, 5], [-47, 38, 4], [31, 38, 4.5]]) { const q = at(...e.slice(0, 2)); K.line(K.P(`M${q[0]} ${q[1]} L${q[0] + 1} ${q[1] - e[2]}`), K.al('#2a2026', .85), .8); K.fill(K.ell(q[0] + 1, q[1] - e[2], 2.6, 1.3), K.al('#2f4a3a', .85)); }
  if (G >= 3) for (let i = 0; i < 26; i++) { const q = at(K.rr(a0, a1), K.rr(R0, R1)); K.fill(K.ell(q[0], q[1], K.rr(.4, .9)), K.al(M.trim[2], .8)); }
  for (let i = 0; i < n * 2; i++) { const b = a0 + (a1 - a0) * i / n / 2, e = a0 + (a1 - a0) * (i + 1) / n / 2; K.fill(K.poly([at(b, R1), at(e, R1), at(e, R0), at(b, R0)]), i % 2 ? 'rgba(40,24,44,.3)' : 'rgba(255,252,238,.3)'); K.line(K.poly([at(e, R0), at(e, R1)], true), i % 2 ? 'rgba(255,252,240,.5)' : 'rgba(40,24,30,.4)', .7); }
  K.fill(leaf, K.lin(10, 20, 88, 70, 0, 'rgba(255,248,220,.35)', .5, 'rgba(255,248,220,0)', 1, 'rgba(30,18,40,.38)')); g.restore();
  K.relief(K.poly(arc(R1 - .9, a0, a1, 30), true), G ? M.trim : '#8a7450', G >= 3 ? 2.4 : 1.7); K.relief(K.poly(arc(R0 + .8, a0, a1, 24), true), G ? M.trim : '#8a7450', 1.1); K.line(leaf, 'rgba(40,24,24,.8)', .9);
  // jade guards
  for (const a of [a1, a0]) { const A = K.axis(...at(a, -7), ...at(a, R1 + 1.5)), p = A.sym([[0, 0], [0, 2.4], [4, 3], [30, 3.1], [A.len - 3, 3.9], [A.len, 2.6], [A.len, 0]]); K.jade(p, M.jade, { bevel: 1.6 }); if (G) for (const u of [33, 57]) K.collar(A, u, 3.9, 3, M.trim); if (G >= 2) A.at(38, 0, 0, .74, () => { K.scroll(0, 0, 9, 0, M.trim, 1.3); K.scroll(0, -10, 8, 0, M.trim, 1.2, -1); }); }
  K.stud(X, Y, 3, G >= 2 ? M.gem : M.trim[2], M.trim);
}, { fit: .97, dy: -4, fx: [[72, 26, 15], [16, 74, 13]] });

// 玉冠: low jade hair crown of five rolled ribs on a metal band, a long hairpin through it, silk cords
def('head', '4:玉冠', (g, K, o) => {
  const M = o.mat, G = o.g, j = M.jade; K.shadow(50, 88, 28, 5, .4);
  for (const s of [-1, 1]) { K.ribbon([[50 + s * 27, 70], [50 + s * 34, 79], [50 + s * 30, 88], [50 + s * 36, 96]], 4.4, M.cord, { turns: 2, ph: s }); }
  const A = K.axis(1, 66, 99, 50), pin = (a, b) => K.bar(A, a, b, 1.9, 2.1, M.trim); pin(4, 24);
  // cloud outline: two rolled volutes on each side climbing to a tall middle lobe
  const roll = (x, y, r, s, k) => { const c = K.shade(j, k); K.jade(K.ell(x, y, r), c, { bevel: r * .4 }); const p = new Path2D(); for (let i = 0; i <= 24; i++) { const t = i / 24, a = (s > 0 ? Math.PI : 0) + s * (-1.2 + t * 9), q = r * .74 * (1 - t * .88); p.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } K.engrave(p, c, r * .15); };
  for (const s of [1, -1]) { roll(50 + s * 27, 38, 10.4, s, s > 0 ? .2 : .06); roll(50 + s * 17.4, 25.6, 9, s, s > 0 ? .12 : .02); }
  K.jade(K.P('M29 74 C24 64 22 54 24 45 C28 50 34 48 34.6 40 C33 35 32 33 32.6 30 C36 34 41 32 42 26 C41 16 45 10 50 7 C55 10 59 16 58 26 C59 32 64 34 67.4 30 C68 33 67 35 65.4 40 C66 48 72 50 76 45 C78 54 76 64 71 74 C60 78 40 78 29 74Z'), j, { bevel: 5, in() {
    for (const s of [1, -1]) for (const e of [[6, 74, 7, 50, 7.6, 30], [14, 75, 17, 58, 16.4, 42], [20, 74, 24, 64, 25, 52]]) { const p = K.P(`M${50 + s * e[0]} ${e[1]} Q${50 + s * e[2]} ${e[3]} ${50 + s * e[4]} ${e[5]}`); K.line(p, K.al(K.shade(j, .7), .28), 3.4); G >= 1 ? K.relief(p, M.trim, G >= 3 ? 1.6 : 1.1) : K.engrave(p, j, 1); }
    if (G >= 3) for (const s of [1, -1]) K.scroll(50 + s * 1.4, 42, 15, s * 6, M.trim, 1.2, s); else K.engrave(K.P('M50 40 C45 32 46 22 50 16 C54 22 55 32 50 40Z'), j, 1);
  } });
  K.metal(K.P('M21 70 C38 78 62 78 79 70 L80 80 C62 88 38 88 20 80Z'), M.trim, { matte: !G, bevel: 2.4 }); if (G >= 2) K.beads([[25, 77.6], [50, 83], [75, 77.6]], 9, 1.7, G >= 3 ? '#fff2dc' : M.gem); else if (G) K.meander([[23, 76.6], [50, 81.6], [77, 76.6]], 3.4, M.trim[0], .7);
  pin(77, 90); const q = A.p(91, 0); K.guard(A, 90, [[-2.5, 0], [-2, 3.2], [1, 5.2], [4.4, 4.2], [7, 1.2], [7, 0]], M.trim, { bevel: 2 }); K.stud(q[0], q[1], 2.2, G ? M.gem : '#7a8a78', null, { rim: 0 }); const e = A.p(5, 0); K.stud(e[0], e[1], 2.7, j, M.trim);
  K.metal(K.P('M50 41 C58 46 60 54 56 61 C54 65 46 65 44 61 C40 54 42 46 50 42Z'), M.trim, { matte: !G, bevel: 2 }); K.stud(50, 55, 4.6, G ? M.gem : K.shade(j, .3), null, { rim: 0 });
}, { fx: [[80, 24, 14], [17, 30, 12]] });

// 道袍: wide-sleeved robe laid open, dark borders, white under-collar, diagram roundel, long sash
def('body', '4:道袍', (g, K, o) => {
  const M = o.mat, G = o.g, c = M.dye('#33608c'), dk = M.dye(G >= 3 ? '#1c2440' : '#22283a'), wt = ['#cfc4aa', '#e6dfcc', '#f0ece0', '#f6f0e0', '#fdf8ea'][G], bro = G >= 2 ? ['cloud', G >= 3 ? M.trim[3] : K.lit(c, .5), 13, G >= 3 ? .5 : .34] : null; K.shadow(50, 95, 30, 4, .4);
  const both = f => { f(d => d, 1); f(K.mir, -1); }, X = (x, s) => s > 0 ? x : 100 - x;
  // back of the skirt and the inner lining at the neck
  K.cloth(K.P('M30 60 L70 60 L78 93 L22 93Z'), K.shade(c, .5), {}); K.solid(K.P('M38 13 C44 8 56 8 62 13 L58 24 L42 24Z'), K.shade(dk, .3), { bevel: 2 });
  both((m, s) => {      // sleeves: wide mouths, cloth falling from the shoulder
    K.cloth(K.P(m('M36 14 C27 16 21 20 18 28 L3 66 C6 74 16 79 25 77 L35 46Z')), c, { brocade: bro, folds: [[X(27, s), 24, X(22, s), 46, X(12, s), 68, 4], [X(31, s), 30, X(28, s), 50, X(21, s), 73, 3.4], [X(21, s), 32, X(15, s), 48, X(8, s), 64, 2.4]] });
    const L = [[2, 63], [8, 71.5], [17, 75], [26, 74]].map(q => [X(q[0], s), q[1]]); K.hem(s > 0 ? L : L.reverse(), 6.4, dk);
  });
  // body: under panel, then the left panel crossing over it
  K.cloth(K.P('M40 13 L62 13 C67 14 70 16 70 22 L68 50 L77 91 C70 94 60 94 50 93 L46 50Z'), c, { brocade: bro, folds: [[62, 56, 64, 74, 70, 91, 4.4], [57, 58, 57, 76, 60, 93, 3]] });
  K.hem([[77.4, 85], [66, 88], [52, 87.6]], -6, dk);
  K.cloth(K.P('M38 13 C33 14 30 17 30 22 L32 50 L23 91 C32 94.6 46 95.4 58 93.6 L56 52 L60 36 L50 26Z'), c, { brocade: bro, folds: [[37, 56, 35, 74, 30, 91, 4.4], [44, 57, 43, 76, 41, 93, 4], [50, 57, 51, 74, 51, 93, 3], [36, 22, 37, 34, 38, 46, 2.6]] });
  K.hem([[23.4, 85], [38, 88.8], [57.6, 87.6]], 6.4, dk); K.hem([[58, 55], [58.8, 74], [60.4, 93.6]], -4.4, dk, { pat: 'none' });
  // collars: white under-collar, dark crossing collar
  K.hem([[61, 11], [55, 24], [49, 34]], 3, wt, { pat: 'none', edge: wt }); K.hem([[64.5, 12], [58, 27], [51, 38]], 5.6, dk, { pat: 'none' }); K.hem([[39, 11], [46, 25], [59, 41]], -3, wt, { pat: 'none', edge: wt }); K.hem([[35.6, 12.6], [43, 29], [61, 49]], -6.4, dk, { pat: 'none' });
  // sash
  K.solid(K.P('M30.6 47 C42 51.6 58 51.6 69.4 47 L70 55 C58 60 42 60 30 55Z'), G < 2 ? wt : M.cord, { bevel: 2.4 }); if (G) K.relief(K.P('M31 51 C42 55.6 58 55.6 69.4 51'), M.trim, 1);
  K.ribbon([[47, 55], [45, 68], [48, 79], [45, 90]], 4.6, G < 2 ? wt : M.cord, { turns: 2 }); K.ribbon([[51, 55], [53, 66], [51, 75], [54, 85]], 4.6, G < 2 ? K.shade(wt, .12) : K.shade(M.cord, .1), { turns: 2, ph: 1.4 });
  const ty = (x, y, r) => { K.metal(K.ell(x, y, r * 1.2), M.trim, { bevel: 1.2, matte: !G }); K.fill(K.ell(x, y, r), '#f6f0e0'); g.fillStyle = '#1a1a26'; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, Math.PI / 2); g.arc(x, y + r / 2, r / 2, Math.PI / 2, -Math.PI / 2, true); g.arc(x, y - r / 2, r / 2, Math.PI / 2, -Math.PI / 2); g.fill(); K.fill(K.ell(x, y + r / 2, r * .17), '#1a1a26'); K.fill(K.ell(x, y - r / 2, r * .17), '#f6f0e0'); };
  ty(49, 53.6, 4.6);
}, { fit: .9, fx: [[86, 26, 13], [14, 28, 12]] });

// 皮靴: a pair of riding boots, stiff cuff, crossed straps and buckles, layered pale sole, toe slightly raised
def('feet', '2:皮靴', (g, K, o) => {
  const M = o.mat, G = o.g; K.shadow(52, 91, 40, 6);
  const boot = c => {
    K.solid(K.P('M30 80 C44 83 56 83 66 83 C80 84 92 82 96 72 L97 76 C96 87 84 91 70 91 L32 91 C29 91 29 84 30 80Z'), G ? '#e8dec8' : '#a89474', { bevel: 2, in() { for (const y of [85, 88]) K.line(K.P(`M28 ${y} L70 ${y} C84 ${y} 92 ${y - 3} 98 ${y - 9}`), K.al('#6a5438', .7), .7); } });
    K.leather(K.P('M29 82 C26 70 33 60 32 46 L29 13 L63 11 C61 26 62 38 63 48 C66 58 78 61 88 65 C95 68 97 71 96 74 C92 83 78 84.6 66 84.6 L36 84.6 C32 84.6 29.6 84 29 82Z'), c, { bevel: 6, folds: [[34, 52, 44, 60, 60, 52, 3.6], [32, 60, 46, 67, 64, 57, 3.4], [38, 44, 46, 49, 58, 45, 2.4]], in() { K.soft(82, 68, 12, K.lit(c, .8), .55, .6); K.soft(41, 28, 12, K.lit(c, .7), .4, 1.6); K.fill(K.P('M54 10 L68 10 L66 48 L56 46Z'), K.al(K.shade(c, .7), .25)); }, stitch: [K.P('M66 60 C68 68 66 76 62 83'), K.P('M44 18 C46 28 46 36 45 42')] });
    K.solid(K.P('M29.6 83 C29 72 32 67 35 64 C42 68 45 76 44 84.6 L36 84.6 C32 84.6 30 84.4 29.6 83Z'), K.shade(c, .3), { bevel: 2.5 });                      // heel counter
    if (G >= 1) { K.metal(K.P('M80 64.4 C90 66.4 97 70 96 74.4 C93 81.4 85 83.4 78 84 C82 78 83 70 80 64.4Z'), M.trim, { bevel: 2 }); if (G >= 2) K.scroll(86.6, 80, 11, 24, M.trim2, 1.2); }     // toe cap
    // straps
    const st = (pts, w, bx, by) => { K.hem(pts, w, K.shade(c, .45), { pat: 'none', edge: G ? M.trim : '#c8a878' }); K.metal(K.rrect(bx - 3.4, by - 3.6, 6.8, 7.2, 1.6), M.trim, { bevel: 1.4, matte: !G }); K.solid(K.rrect(bx - 1.5, by - 1.7, 3, 3.4, .6), K.shade(c, .6), { bevel: 0 }); };
    st([[31.4, 52], [46, 57.6], [65, 51]], 6, 53, 57.6); st([[30.4, 30], [46, 34], [62.6, 29.6]], 5.6, 52.6, 35.6);
    // cuff
    K.leather(K.P('M26 10 C38 5 54 4 66 8 L64 24 C52 20 40 21 29 27Z'), G >= 2 ? M.dye('#7a2c28') : K.lit(c, .14), { bevel: 3 }); K.hem([[28.6, 26.6], [40, 20.6], [64, 23.4]], -4, G >= 2 ? K.shade(M.leather, .5) : K.shade(c, .3)); K.fill(K.P('M26.6 10 C38 5 54 4 65.6 8 C54 11 40 12 26.6 10Z'), K.shade(c, .75)); K.line(K.P('M26.6 10 C40 12 54 11 65.6 8'), K.al(K.lit(c, .6), .8), 1.1);
    if (G >= 2) for (const s of [1, -1]) K.scroll(45 + s, 19, 10, 0, M.trim, 1.1, s);
  };
  K.at(-6, -2.5, 0, .93, () => boot(K.shade(M.leather, .3))); K.at(13, 6.2, 0, .9, () => boot(M.leather));
}, { fit: .97, fx: [[84, 44, 13], [14, 66, 11]] });

// 玉珮: pierced disc of pale jade between two coiled dragons, red knot above, beads and tassel below
def('jewel', '9:玉珮', (g, K, o) => {
  const M = o.mat, G = o.g, j = M.jade, cd = o.els[0] ? M.cord : '#b8322a', R = 21, Y = 44; K.shadow(50, 95, 16, 3, .3);
  K.line(K.P('M50 2 L50 14'), K.shade(cd, .6), 3); K.line(K.P('M49.6 2 L49.6 14'), K.lit(cd, .25), 1.6); K.knot(50, 10.6, 6.4, cd);
  // tassel side
  K.line(K.P('M50 62 L50 74'), K.shade(cd, .4), 2.2); K.ball(50, 72, 3.6, G >= 2 ? M.gem : '#c8a050', { gloss: 1, sss: '#ffffff' }); K.tassel(50, 76.6, 19, 11, cd); K.metal(K.rrect(46, 77, 8, 3.8, 1.4), M.trim, { bevel: 1.2 });
  // dragons hugging the rim: arched neck, turned-back head with horn and beard, clawed foot, curled tail
  for (const s of [-1, 1]) { const X = v => 50 + s * v, c = K.shade(j, s > 0 ? .16 : .03), body = [[X(19), 24], [X(29), 25], [X(27), 36], [X(33), 47], [X(29), 59], [X(19), 65], [X(12), 73], [X(20), 78], [X(24), 72]], C = K.curve(body, 26);
    for (let i = 3; i < 19; i += 2) { const a = C[i - 1], b = C[i + 1], d = Math.atan2(b[0] - a[0], a[1] - b[1]) / RAD; K.leaf(C[i][0], C[i][1], d - s * 118, 8.4 - Math.abs(i - 9) * .22, 4.6, K.shade(c, .12), { prof: 'lance', vein: 0, bend: s * 30, line: .8 }); }
    K.tube([[X(31), 43], [X(39), 42], [X(41), 36]], 4, 2, c, { n: 10 }); K.tube([[X(39), 39], [X(44), 39]], 1.8, .7, c, { n: 5 }); K.tube([[X(26), 61], [X(33), 66], [X(39), 63]], 4, 1.8, c, { n: 10 });
    K.tube(body, 6, 2, c, { n: 30, w: t => t < .5 ? 5.4 + 3 * Math.sin(Math.PI * t / .7) : Math.max(1.4, 8 * (1 - (t - .45) / .62)) });
    K.tube([[X(25), 19], [X(31), 14], [X(33), 7]], 2.8, .8, K.shade(c, .1), { n: 12 }); K.jade(K.P(`M${X(29)} 27 C${X(34)} 20 ${X(28)} 12.6 ${X(21)} 15.4 L${X(17)} 15.6 C${X(13)} 13 ${X(8.4)} 15 ${X(8.6)} 19 L${X(10)} 21.6 L${X(16.6)} 22 L${X(17)} 23.8 L${X(11)} 24.4 L${X(12)} 27.6 C${X(19)} 30 ${X(25)} 30.6 ${X(29)} 27Z`), c, { bevel: 1.8 }); for (const e of [[29, 22, 62], [29.6, 26, 92], [27, 28.6, 128]]) K.leaf(X(e[0]), e[1], s * e[2], 9.5, 4, K.shade(c, .1), { vein: 0, bend: s * 34, line: .8 }); K.ball(X(21), 19.2, 1.7, G >= 2 ? M.gem : '#3a2a24', { gloss: 1, line: .8 }); K.leaf(X(24), 26, s * 150, 8, 3, c, { vein: 0, bend: -s * 40, line: .8 }); }
  K.jade(K.ell(50, Y, R), j, { bevel: 5, in() { for (const q of [18.4, 9.6]) K.engrave(K.ell(50, Y, q), j, .9); for (const [r, n] of [[15.8, 16], [12, 11]]) for (let i = 0; i < n; i++) { const a = (i + (r > 13 ? 0 : .5)) / n * TAU, x = 50 + Math.cos(a) * r, y = Y + Math.sin(a) * r; K.fill(K.ell(x + .4, y + .5, 1.35), K.al(K.shade(j, .7), .5)); K.fill(K.ell(x, y, 1.1), K.lit(j, .75)); } } });
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fill(K.ell(50, Y, 6.6)); g.restore(); K.line(K.ell(50, Y, 7), K.al(K.shade(j, .7), .8), 1); if (G >= 1) { K.relief(K.ell(50, Y, 8), M.trim, G >= 3 ? 1.8 : 1.2); K.relief(K.ell(50, Y, R - .6), M.trim, G >= 3 ? 2 : 1.1); }
  K.metal(K.P('M43 24 C43 18 57 18 57 24 L54 29 L46 29Z'), M.trim, { bevel: 1.8 }); if (G >= 2) K.stud(50, 23.6, 2, M.gem, null, { rim: 0 });
  K.metal(K.P('M46 61 L54 61 L52 67 L48 67Z'), M.trim, { bevel: 1.4 }); if (G >= 3) K.glow(50, Y, 11, o.el.light, .9);
}, { fx: [[78, 30, 14], [22, 74, 12]] });

// 八卦羅盤: eight-sided lacquered board seen from above, trigram plates, graduated bronze rings, floating needle
def('artifact', '0:八卦羅盤', (g, K, o) => {
  const M = o.mat, G = o.g, tr = M.trim, wood = ['#7c5836', '#6a3a22', '#4a2230', '#3a1a26', '#2a1c38'][G], sq = .88, CY = 47; K.shadow(50, 90, 40, 7);
  const oct = (r, y, rot) => [...Array(8)].map((_, i) => { const a = (i * 45 + 22.5 + (rot || -9)) * RAD; return [50 + Math.cos(a) * r, CY + (y || 0) + Math.sin(a) * r * sq]; });
  const lower = oct(45, 8), top = oct(45), side = K.poly(lower.concat()); K.solid(side, K.shade(wood, .45), { bevel: 2 }); for (let i = 0; i < 8; i++) { const a = top[i], b = top[(i + 1) % 8], c = lower[(i + 1) % 8], d = lower[i]; if (a[1] + b[1] < 2 * CY) continue; const k = (b[0] + a[0]) / 2 < 50 ? .1 : .5; const f = K.poly([a, b, c, d]); K.fill(f, K.shade(wood, k)); K.line(f, K.al(K.shade(wood, .85), .8), .8); }
  K.solid(K.poly(top), wood, { mat: 'wood', bevel: 3, gloss: G ? .35 : 0 }); K.relief(K.poly(oct(42.6)), tr, G >= 3 ? 2.2 : 1.5); K.relief(K.poly(oct(28.6)), tr, 1.1);
  // trigrams (後天八卦, 離 on top): three bars each, drawn flat on the board
  g.save(); g.translate(50, CY); g.scale(1, sq); g.rotate(-9 * RAD);
  [[1, 0, 1], [0, 0, 0], [0, 1, 1], [1, 1, 1], [0, 1, 0], [1, 0, 0], [0, 0, 1], [1, 1, 0]].forEach((t, i) => { g.save(); g.rotate(i * 45 * RAD); t.forEach((v, j) => { const y = -31.4 - j * 3.3, w = 8.4; for (const [x, l] of v ? [[-w, w * 2]] : [[-w, w * .8], [w * .2, w * .8]]) { const p = K.rrect(x, y - 1.1, l, 2.2, .4); g.fillStyle = K.al(tr[0], .9); g.fillRect(x + .4, y - .6, l, 2.4); K.fill(p, K.lin(x, y - 1, x + l, y + 1, 0, tr[4], .3, tr[3], 1, tr[2])); } }); g.restore(); }); g.restore();
  // bronze dial
  const E = (r, dy) => K.ell(50, CY + (dy || 0), r, r * sq); K.fill(E(26.4, 1.6), K.al('#120a10', .55)); K.metal(E(26), tr, { bevel: 2.4, matte: !G }); K.solid(E(23.4), G >= 3 ? '#1e2c4a' : ['#a89068', '#d8c08a', '#2c4a52'][G] || '#2c4a52', { bevel: 1.5, line: .8 }); const mk = G >= 2 ? tr[3] : '#4a2a1a';
  g.save(); g.translate(50, CY); g.scale(1, sq); g.lineCap = 'butt'; for (let i = 0; i < 48; i++) { g.strokeStyle = mk; g.lineWidth = i % 6 ? .55 : 1.3; g.beginPath(); g.moveTo(0, -22.6); g.lineTo(0, i % 6 ? -20.2 : -17); g.stroke(); g.rotate(TAU / 48); } g.lineWidth = .7; for (const r of [19.4, 15.4]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } for (let i = 0; i < 24; i++) { g.rotate(TAU / 24); g.fillStyle = mk; g.fillRect(-.6, -18.4, 1.2, 1.9); } g.restore();
  // well and needle
  K.metal(E(14), tr, { bevel: 1.8 }); K.solid(E(12), '#f2ead6', { bevel: 3, in() { K.fill(E(12), K.rad(46, CY - 5, 20, 0, '#ffffff', .6, G >= 2 ? '#d4ecf0' : '#ece0c4', 1, G >= 2 ? '#7ab0c0' : '#b09a70')); K.line(K.P(`M50 ${CY - 11} L50 ${CY + 11} M38 ${CY} L62 ${CY}`), K.al('#6a3a2a', .4), .6); } });
  const N = (a, c, r) => { const s = Math.sin(a * RAD), k = -Math.cos(a * RAD) * sq, u = [50 + s * r, CY + k * r], v = [k * 2.3, -s * 2.3]; K.fill(K.poly([[50 + v[0], CY + v[1]], u, [50, CY]]), K.lit(c, .4)); K.fill(K.poly([[50 - v[0], CY - v[1]], u, [50, CY]]), K.shade(c, .2)); K.line(K.poly([[50 + v[0], CY + v[1]], u, [50 - v[0], CY - v[1]]]), K.shade(c, .75), .7); }; N(212, '#39424e', 10.6); N(32, '#d8321e', 11.4); K.stud(50, CY, 1.9, tr[3], null, { rim: 0 });
  g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(45, CY - 6, 5, 2, -.5, 0, TAU); g.fill();
  if (G >= 2) for (const i of [0, 2, 4, 6]) { const p = oct(43)[i]; K.stud(p[0], p[1], 2.3, M.gem); } if (G >= 3) { K.front(() => { K.g.globalCompositeOperation = 'lighter'; K.line(E(27.4), K.al(o.el.glow, .5), 2); K.g.globalCompositeOperation = 'source-over'; }); }
}, { fx: [[84, 22, 13], [15, 26, 11]] });

// 白鹿: head and neck to the left, tall branching antlers, soft ear, silk collar with a jade bell
def('mount', '4:白鹿', (g, K, o) => {
  const M = o.mat, G = o.g, c = ['#d8d0c0', '#e2ddd0', '#ebe9e2', '#f0eee8', '#f8f8f4'][G], ant = G >= 4 ? '#e8c878' : G >= 3 ? '#d8b070' : '#a88a64'; K.shadow();
  const horn = (L, w, k) => { const a = K.shade(ant, k); K.tube(L[0], w, w * .42, a, { n: 26 }); for (const e of L.slice(1)) K.tube(e, w * .66, .8, a, { n: 14 }); K.line(K.blob(L[0].map(q => [q[0] - .7, q[1] - .3]), true), K.al(K.lit(ant, .8), .6), .7); };
  horn([[[45, 38], [35, 30], [29, 18], [33, 5]], [[35.6, 30.6], [24, 28], [16, 19]], [[29.6, 19], [21, 14], [18, 6]], [[31, 26], [36, 20], [38, 13]]], 4.4, .28);
  // far ear
  K.leaf(45, 40, -58, 17, 8.6, K.shade(c, .3), { prof: 'ovate', vein: 0, bend: 12 });
  // neck and shoulder
  K.coat(K.P('M50 40 C62 36 70 42 75 52 C81 66 89 78 97 96 L30 97 C36 88 41 80 43 70Z'), c, [[60, 58, 16, .5], [52, 84, 16, -.3], [84, 84, 16, -.4], [66, 88, 14, .35]], { dir: 165, hair: 80, bevel: 7, in() { K.crease([[50, 70, 58, 78, 56, 94, 4], [68, 56, 76, 72, 82, 92, 4]], c); } });
  horn([[[51, 38], [61, 30], [67, 18], [62, 4]], [[61, 30.6], [72, 28.6], [80, 19]], [[66.6, 19], [75, 14], [77, 5]], [[65, 24], [59, 18], [54, 13]]], 4.8, 0);
  // head: long straight nose, narrow muzzle, deep cheek
  const H = K.P('M55 37 C49 34 43 36 39 41 C34 48 27 53 19 57 C13 60 10.6 63 11.6 67 C12 70 14 71.6 17 72 C18 74.6 22 75.8 26 74.6 C34 73.6 40 74.4 47 74 C56 73 62 66 63 56 C63.6 47 61 40 55 37Z');
  K.coat(H, c, [[38, 52, 12, .6], [22, 62, 7, .45], [50, 66, 11, -.34], [30, 70, 9, -.3], [54, 46, 8, .4]], { dir: 60, hair: 44, bevel: 4.6, in() { K.soft(43, 54, 8, K.shade(c, .6), .34); K.soft(12, 66, 7.5, '#5a4448', .8); K.crease([[50, 73, 58, 66, 57, 54, 2.6]], c); K.soft(33, 46, 6, '#ffffff', .8); } });
  K.fill(K.P('M11.8 62.6 C13 60 17 59 19.4 60.4 C20 63.6 16 66.6 12 66.6 C11 65 11 64 11.8 62.6Z'), '#4a383e'); K.fill(K.ell(16.6, 62.6, 1.7, 1, -30), '#170e14'); K.fill(K.ell(13.8, 61.8, 1.1, .7, -30), '#c8b4b8'); K.line(K.P('M15.6 70 C19 69.4 24 69.6 28 67.6'), '#5a464a', 1.1);
  K.eye(43, 52, 4.9, G >= 3 ? K.shade(o.els[0] ? M.gem : '#c08a30', .25) : '#4a2c20', { rot: 24, look: 0, white: '#20151a' }); K.line(K.P('M38 48.4 C41 45.6 46 45.6 49.4 49'), K.al(K.shade(c, .7), .7), 1); 
  // near ear
  K.leaf(56, 43, 66, 25, 12, c, { prof: 'ovate', vein: 0, bend: 16, fold: .7 }); K.leaf(59, 42.6, 69, 18, 6, '#d8a8a0', { prof: 'ovate', vein: 0, bend: 14, line: 0, sheen: 0, tip: K.shade(c, .2) });
  if (G >= 1) { K.hem([[43.4, 75], [60, 83], [85, 70]], 6.4, G >= 2 ? M.cord : '#8a5a34', {}); const q = [60, 87.6]; K.ball(q[0], q[1], 4.6, G >= 2 ? M.trim[2] : '#b08a3e', { gloss: 1, in() { K.line(K.P(`M${q[0] - 5} ${q[1] + .6} L${q[0] + 5} ${q[1] + .6}`), '#3a2010', 1.1); K.line(K.P(`M${q[0]} ${q[1] + .6} L${q[0]} ${q[1] + 5}`), '#3a2010', 1.4); } }); }
  if (G >= 2) { K.stud(45.6, 41, 2.2, M.gem, M.trim); K.relief(K.P('M48 40 C53 43 57 50 57 58'), M.trim, .9); for (const e of [[53, 44.4], [56.6, 51.6]]) K.ball(e[0], e[1], 1.1, M.gem, { gloss: 1, line: .6 }); }
  K.fade(89, 99);
}, { fx: [[86, 38, 12], [13, 42, 11]] });
