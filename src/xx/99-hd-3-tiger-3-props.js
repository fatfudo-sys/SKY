// 99-hd-3-tiger-3-props.js — 山君尋子：線索的小物件（細毛、泥地上的腳印、藤球、舊獸夾、繩套）。都走 mobKit：同一套光影、遠近層級，用到才建
window.XX.onReady(function hdTigerProps() {
const XX = window.XX, HT = XX.hdTiger, KIT = XX.mobKit, BE = XX.beasts; if (!HT || !HT.voice) return; const { sin, cos, PI } = Math, TAU = PI * 2, rs = s => { let k = s; return () => { k = Math.sin(k * 91.7 + 13.1) * 43758.5; k -= Math.floor(k); return k; }; };
const IDLE = { idle: [['stay', 1, 9]], act: { idle: { fn() { } }, stay: { fn() { } } } };
function prop(id, r, h, body, coat) {
  BE.define(id, Object.assign({ name: '', el: '', food: '', works: '', r, h, len: r * 2, walk: 1, run: 1, scale: { young: 1, grown: 1, spirit: 1 }, frame: { size: r * 3.2, y: h * .4 }, build: () => ({ tris: [5200, 2000, 700], furMax: .02, resK: 1, relief: .3, aoR: .05, thinR: .01, furFreq: 40, wet: .8, body(b) { b.bone('body', null, [0, .02, 0], { flow: [0, 1, 0] }); body(b); }, coat: coat || (v => { v.base([.4, .33, .25]); v.fur = 0; }), pose() { } }) }, IDLE)); const i = BE.kinds.indexOf(id); if (i >= 0) BE.kinds.splice(i, 1);
}
// 一撮細毛，勾在折斷的枝子上
prop('hd_clue_fur', .30, .34, b => {
  const r = rs(3), twig = { mode: 'bone', col: [.27, .19, .12], col2: [.42, .32, .21], rough: .85, sides: 6, lod: 2 };
  b.with({ res: .02, k: .03, tag: 'soil' }, () => b.ell('body', [0, -.012, 0], [.20, .024, .16]));
  b.rod('body', [[-.16, .01, .05], [-.05, .13, .02], [.03, .24, 0], [.05, .36, -.03]], [.013, .011, .008, .003], { ...twig, seg: 9 }); b.rod('body', [[-.03, .15, .015], [.08, .20, .05], [.17, .22, .06]], [.008, .006, .002], { ...twig, seg: 6 }); b.rod('body', [[.02, .23, 0], [-.07, .30, .03], [-.12, .31, .06]], [.006, .004, .0015], { ...twig, seg: 5 });
  for (let i = 0; i < 74; i++) { const a = r() * TAU, l = .06 + r() * .075, y = .195 + (r() - .5) * .05, x = .07 + (r() - .5) * .055, c = r(); b.rod('body', [[x, y, .042 + (r() - .5) * .03], [x + cos(a) * l * .5, y - .008 + r() * .03, .045 + sin(a) * l * .5], [x + cos(a) * l * (.8 + r() * .3), y - l * (.3 + r() * .5), .045 + sin(a) * l]], [.0026, .0021, 0], { mode: 'hair', col: c < .62 ? [.93, .82, .60] : c < .86 ? [.80, .55, .28] : [.20, .14, .10], col2: [.98, .93, .80], sides: 3, seg: 4, lod: 1, ao: false }); }
}, v => { v.base([.30, .235, .165]).mix([.20, .16, .11], v.fbm(22, 5)); v.fur = 0; v.rough = .9; });
// 濕泥上的一串小腳印：掌墊與四個趾，真的凹下去
{
  const PR = [[-.10, -.44, .1], [.09, -.27, -.05], [-.08, -.08, .12], [.10, .11, -.08], [-.09, .29, .06], [.08, .46, -.1]];
  const pads = (x, z, a) => { const L = [[0, -.012, .034, .028]]; for (const [u, w] of [[-.036, .024], [-.013, .044], [.013, .044], [.036, .024]]) L.push([u, w, .0125, .0150]); return L.map(([u, w, p, q]) => [x + u * cos(a) + w * sin(a), z - u * sin(a) + w * cos(a), p, q]); };
  prop('hd_clue_print', .55, .05, b => { b.with({ res: .0135, k: .06, tag: 'mud' }, () => { b.ell('body', [0, -.030, 0], [.30, .050, .62]); b.ell('body', [.12, -.034, -.2], [.26, .046, .34]); b.ell('body', [-.13, -.034, .25], [.24, .046, .32]); }); for (const [x, z, a] of PR) for (const [u, w, p, q] of pads(x, z, a)) { b.ell('body', [u, .017, w], [p, .020, q], { cut: true, k: .006, res: .0075 }); b.point('pr', [u, .008, w]); } },
    v => { const n = v.fbm(9, 4), d = v.near('pr', .006, .030); v.base([.245, .185, .125]).mix([.175, .13, .085], n).mix([.095, .068, .045], d * .9); v.fur = 0; v.rough = .30 + .35 * n - .1 * d; });
}
// 藤球：交錯的藤條，一邊被啃得毛毛的，繫著一截紅線
prop('hd_clue_ball', .16, .24, b => {
  const R = .108, c = [0, R + .004, 0], r = rs(7); for (let i = 0; i < 13; i++) { const a = i * 2.399, t = Math.acos(1 - 2 * (i + .5) / 13), n = [sin(t) * cos(a), cos(t), sin(t) * sin(a)], u0 = Math.abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0]; let x = [n[1] * u0[2] - n[2] * u0[1], n[2] * u0[0] - n[0] * u0[2], n[0] * u0[1] - n[1] * u0[0]]; const l = Math.hypot(...x); x = x.map(q => q / l); const y = [n[1] * x[2] - n[2] * x[1], n[2] * x[0] - n[0] * x[2], n[0] * x[1] - n[1] * x[0]], P = []; for (let k = 0; k <= 18; k++) { const q = k / 18 * TAU, rr = R * (1 + .035 * sin(q * 5 + i)); P.push([c[0] + (x[0] * cos(q) + y[0] * sin(q)) * rr, c[1] + (x[1] * cos(q) + y[1] * sin(q)) * rr, c[2] + (x[2] * cos(q) + y[2] * sin(q)) * rr]); } b.rod('body', P, P.map(() => .0092), { mode: 'bone', col: [.60, .42, .20], col2: [.80, .62, .34], rough: .55, sides: 6, seg: 26, lod: 2 }); }
  for (let i = 0; i < 26; i++) { const a = .5 + r() * 1.3, t = .7 + r() * 1.2, d = [sin(t) * sin(a), cos(t), sin(t) * cos(a)], q = .018 + r() * .030; b.rod('body', [[c[0] + d[0] * R, c[1] + d[1] * R, c[2] + d[2] * R], [c[0] + d[0] * (R + q) + (r() - .5) * .02, c[1] + d[1] * (R + q) + .008, c[2] + d[2] * (R + q) + (r() - .5) * .02]], [.0030, .0008], { mode: 'hair', col: [.86, .72, .46], col2: [.95, .86, .64], sides: 3, seg: 2, lod: 0, ao: false }); }
  b.rod('body', [[-.07, .19, .03], [-.13, .13, .07], [-.17, .03, .10], [-.24, .008, .09]], [.005, .005, .0045, .003], { mode: 'hair', col: [.66, .10, .08], col2: [.84, .20, .14], sides: 5, seg: 12, lod: 1 }); b.ball('body', [-.075, .187, .032], .012, { mode: 'hair', col: [.66, .10, .08], col2: [.84, .20, .14], seg: 5, lod: 1 }); b.with({ res: .02, k: .02, tag: 'soil' }, () => b.ell('body', [0, -.012, 0], [.10, .016, .10]));
}, v => { v.base([.28, .24, .15]); v.fur = 0; v.rough = .9; });
// 舊獸夾：鏽鐵的兩排齒，一邊已經崩開；旁邊是斷了的麻繩與木樁
prop('hd_clue_trap', .42, .36, b => {
  const ir = { mode: 'stone', col: [.27, .155, .095], col2: [.43, .27, .17], rough: .62, sides: 7, lod: 2 }, arc = (tilt, s, y0) => { const P = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * PI, x = -cos(a) * .20, d = sin(a) * .19; P.push([x, y0 + d * sin(tilt), s * d * cos(tilt)]); } return P; };
  for (const [t, s] of [[1.05, 1], [.12, -1]]) { const P = arc(t, s, .028); b.rod('body', P, P.map(() => .0105), { ...ir, seg: 24 }); for (let i = 2; i < 13; i++) { const p = P[i], u = t > .5 ? [0, .010, -.040 * s] : [0, .042, .004]; b.spike('body', p, [p[0] * .97, p[1] + u[1], p[2] + u[2]], .0085, { mode: 'stone', col: [.33, .20, .13], col2: [.52, .38, .28], rough: .5, sides: 5, seg: 2, lod: 1 }); } }
  b.rod('body', [[-.31, .016, 0], [.31, .016, 0]], [.013, .013], { ...ir, seg: 4 }); b.ball('body', [0, .024, .01], [.052, .008, .052], { ...ir, seg: 8 }); for (const x of [-.215, .215]) b.ball('body', [x, .028, 0], [.020, .024, .020], { ...ir, seg: 6 });
  const wood = { mode: 'bone', col: [.34, .24, .15], col2: [.52, .40, .27], rough: .85, sides: 8, lod: 2 }; b.rod('body', [[.44, -.02, .16], [.43, .17, .15], [.415, .33, .14]], [.030, .028, .022], { ...wood, seg: 6 });
  const rope = { mode: 'hair', col: [.56, .45, .28], col2: [.74, .62, .42], rough: .9, sides: 6, lod: 1 }; b.rod('body', [[.45, .15, .175], [.38, .06, .22], [.22, .012, .25], [.06, .012, .30], [-.05, .02, .27]], [.011, .010, .010, .009, .007], { ...rope, seg: 18 }); b.rod('body', [[.462, .16, .12], [.40, .165, .185], [.462, .17, .175], [.45, .17, .12]], [.010, .010, .010, .010], { ...rope, seg: 10 }); for (let i = 0; i < 9; i++) b.rod('body', [[-.05, .02, .27], [-.085 - i * .004, .022 + (i % 3) * .010, .25 + i * .007]], [.0022, .0006], { ...rope, sides: 3, seg: 2, lod: 0 });
  b.with({ res: .022, k: .05, tag: 'soil' }, () => { b.ell('body', [0, -.020, .03], [.36, .028, .30]); b.ell('body', [.40, -.02, .15], [.12, .035, .11]); });
}, v => { const n = v.fbm(14, 5); v.base([.255, .20, .14]).mix([.17, .135, .095], n); v.fur = 0; v.rough = .92; });
// 繩套：纏在樹根上的一圈細麻繩，小虎的後腳卡在裡面
prop('hd_snare', .3, .2, b => {
  const rope = { mode: 'hair', col: [.60, .49, .31], col2: [.78, .66, .46], rough: .9, sides: 6, lod: 2 }, P = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU; P.push([sin(a) * .062, .045 + .012 * cos(a * 2), cos(a) * .058]); } b.rod('body', P, P.map(() => .0085), { ...rope, seg: 24 }); b.ball('body', [0, .045, .062], .016, { ...rope, seg: 6 });
  b.rod('body', [[0, .045, .062], [.10, .012, .14], [.24, .010, .12], [.36, .05, .16], [.42, .02, .18]], [.0085, .0085, .0085, .0085, .008], { ...rope, seg: 18 });
  const root = { mode: 'bone', col: [.27, .20, .14], col2: [.43, .34, .25], rough: .9, sides: 9, lod: 2 }; b.rod('body', [[.30, -.05, -.10], [.40, .045, .06], [.42, .055, .20], [.36, -.05, .38]], [.055, .050, .046, .040], { ...root, seg: 12 }); const Q = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; Q.push([.415 + sin(a) * .058, .055 + cos(a) * .056, .175 + sin(a) * .012]); } b.rod('body', Q, Q.map(() => .009), { ...rope, seg: 18 }); b.with({ res: .022, k: .04, tag: 'soil' }, () => b.ell('body', [.2, -.018, .1], [.32, .022, .26]));
}, v => { v.base([.24, .195, .13]).mix([.16, .14, .09], v.fbm(16, 5)); v.fur = 0; v.rough = .92; });
HT.prop = (id, x, y, z, yaw) => { const b = BE.create(id, 'grown', { x, y, z, yaw: yaw || 0 }); b.still = 1; b.tick(.001); return b; };
});
