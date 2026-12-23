// 41-sect-4-craft.js — detail layer of the sect architecture, part 4: joinery and castings of the regional sects and the elixir rooms
// (plank walls, medicine cabinet, elixir furnace, totem, posts). Every piece is the near version of a plain one: K.detail(old, D => …).
const XX = window.XX, A = XX && XX.arch, D = A && A.sect; if (!D || !D.turn) return;
const K = A.kit, M0 = K.M, M = D.M, P = D.P, { style, toFine, sub } = K, { bbox, turn, put, tint } = D, TAU = Math.PI * 2;
const wood = (c, k) => style(tint(c, k), M.LACQ, 0, 1), bz = [.40, .315, .19];

// plank wall along x: posts, sill, head and middle rail in front of upright boards of uneven width; both faces
D.planks = (cx, y0, cz, w, h, th, c) => toFine(() => {
  const t = th || .14, n = Math.max(2, Math.round(w / .27)), np = Math.max(1, Math.round(w / 2.3)); let x = cx - w / 2; const ws = []; let s = 0; for (let i = 0; i < n; i++) { const q = .8 + D.rnd() * .4; ws.push(q); s += q; }
  for (let i = 0; i < n; i++) { const b = ws[i] / s * w; wood(c, .84 + D.rnd() * .30); K.grain(0); bbox(x + b / 2, y0, cz + (D.rnd() - .5) * .012, b - .007, h, t * .5, { bev: .007, noTop: 1, ao0: .8, ao1: .65 }); x += b; }
  wood(c, .86); for (const [y, q] of [[y0, .16], [y0 + h * .56, .11], [y0 + h - .15, .15]]) bbox(cx, y, cz, w, q, t, { bev: .012, bot: 1, ao1: .8 });
  for (let i = 0; i <= np; i++) bbox(cx - w / 2 + .07 + (w - .14) * i / np, y0, cz, .15, h, t + .05, { bev: .016, noTop: 1, ao1: .75 });
});
// medicine cabinet: carcass with cornice and feet, m × k drawers with a raised field and a brass drop
D.cabinet = (w, h, d, m, k, c) => toFine(() => {
  wood(c, .9); for (const s of [-1, 1]) bbox(s * (w / 2 - .03), 0, 0, .06, h, d, { bev: .01 }); bbox(0, .06, -d / 2 + .02, w - .1, h - .1, .03, {}); bbox(0, h - .05, .015, w + .10, .07, d + .09, { bev: .018, bot: 1 }); bbox(0, h - .10, .01, w + .04, .05, d + .04, { bev: .012, bot: 1 }); bbox(0, .05, .0, w - .1, .06, d - .02, { bev: .01, bot: 1 });
  wood(c, .5); bbox(0, .1, -.03, w - .1, h - .2, d - .09, { noTop: 1 }); const cw = (w - .14) / m, ch = (h - .24) / k;
  for (let i = 0; i < m; i++) for (let j = 0; j < k; j++) { const x = -w / 2 + .07 + (i + .5) * cw, y = .13 + j * ch; wood([c[0] * 1.28, c[1] * 1.32, c[2] * 1.32], .86 + D.rnd() * .26); bbox(x, y, d / 2 - .025, cw - .018, ch - .018, .045, { bev: .010, bot: 1 }); style(P.gold, M0.GOLD, 0, 0); bbox(x, y + ch * .46, d / 2 + .004, .045, .05, .012, { bev: .004, bot: 1 }); bbox(x, y + ch * .30, d / 2 + .012, .018, .07, .012, { bev: .004, bot: 1 }); }
});
// elixir furnace: R = belly radius, y = under the belly; three feet, cloud bands, fire door ring, domed lid with a gourd knob
D.stove = (y, R) => toFine(() => {
  const B = p => style(bz, M0.GOLD, 0, p || 1), T = (a, n) => turn(0, y, 0, a.map(q => [q[0] * R, q[1] * R]), n || 40);
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU, r = R * .66; B(); turn(Math.sin(a) * r, 0, Math.cos(a) * r, [[0, 0], [R * .17, 0], [R * .19, R * .04], [R * .12, R * .14], [R * .10, (y + R * .1) * .5], [R * .17, y + R * .06], [R * .20, y + R * .26]], 14); }
  B(); T([[0, .02], [.36, 0], [.62, .10], [.86, .28], [.97, .48]]); B(3); T([[.97, .48], [1.02, .66], [1.0, .84]]); B(); T([[1.0, .84], [1.04, .86], [1.04, .90], [.94, .94], [.82, 1.08], [.78, 1.17], [.88, 1.25], [.92, 1.29], [.92, 1.33], [.84, 1.35]]);
  T([[.82, 1.34], [.76, 1.44], [.60, 1.56], [.40, 1.66], [.22, 1.72]]); B(2); T([[.20, 1.70], [.20, 1.80]], 20); B(); T([[.20, 1.80], [.25, 1.83], [.10, 1.88], [.15, 1.95], [.16, 2.01], [.09, 2.07], [.05, 2.10], [.07, 2.15], [0, 2.22]], 20);
  for (let k = 0; k < 6; k++) { const a = (k + .5) / 6 * TAU; sub(Math.sin(a) * R * .97, y + R * .66, Math.cos(a) * R * .97, a, () => { B(); turn(0, 0, 0, [[0, .05 * R], [.045 * R, .035 * R], [.06 * R, 0]], 10); }, { tx: Math.PI / 2 }); }      // bosses
});
// totem pole: three drums with carved bands and a beast mask on each
D.totem = cols => toFine(() => {
  cols.forEach((c, j) => { const y = j * 1.5 - .3; wood(c, 1); turn(0, y, 0, [[.50, 0], [.60, .05], [.62, .12], [.58, .16], [.58, .22], [.55, .45], [.55, .95], [.58, 1.12], [.55, 1.18], [.60, 1.24], [.60, 1.33], [.52, 1.40], [.50, 1.5]], 26); }); wood(cols[1], .9); turn(0, 4.2, 0, [[.50, 0], [.44, .10], [.20, .20], [0, .22]], 24);
});
// round post: bark-free timber, worn head, two rope lashings
D.post = (x, z, y, h, r) => toFine(() => {
  const c = [.40, .315, .22]; wood(c, .85 + D.rnd() * .3); turn(x, y, z, [[r * 1.08, 0], [r * 1.02, h * .4], [r, h - .05], [r * .93, h - .012], [r * .82, h], [0, h + .004]], 14);
  style([.46, .39, .26], M.LACQ, 0, 1); for (const t of [.62, .70]) turn(x, y + h * t, z, [[r, -.03], [r * 1.11, -.02], [r * 1.13, 0], [r * 1.11, .02], [r, .03]], 14);
});

// ---- furniture and works of the regional sects ------------------------------------------------------------------------------------------------------
const bz2 = p => style(bz, M0.GOLD, 0, p || 1), iron = () => style([.17, .165, .16], M0.GOLD, 0, 1), bar = (a, b, w, h) => D.psweep([a, b], D.rectProf(w, h || w, -(h || w) / 2, .012), {});
// beast mask: brow, snout, bared fangs; one mesh for every totem
const maskPr = [[.05, .30, .12, .34, .43, .02, .085, .055, .03], [0, .03, .10, 0, .00, .27, .17, .12, .06], [0, .09, .34, .06, .07, .36, .055, .045, .025], [.21, -.03, .06, .28, -.17, .02, .12, .10, .05], [.04, -.075, .345, .23, -.10, .13, .045, .040, .02], [0, -.31, .06, 0, -.30, .23, .15, .10, .05],
  [0, -.19, .10, 0, -.19, .46, .055, .085, -.025, [2.1, 1, 1]], [.16, .19, .22, .16, .19, .26, .085, .085, -.02], [.16, .19, .13, .16, .19, .14, .06, .06, .01], [.36, .36, .02, .50, .60, -.05, .095, .02, .04], [.36, .10, .0, .47, .20, -.06, .06, .03, .03], [0, .44, .07, 0, .60, .04, .06, .03, .03], [0, .05, -.16, 0, .05, -.10, .40, .36, .10]];
const PI2 = Math.PI / 2, maskP = () => D.part('totemMask', [.045, .075, .14].map((c, i) => () => { style([1, 1, 1], M.LACQ, 0, 1); D.sculpt(maskPr, c, { mirror: 1 }); if (!i) for (const s of [1, -1]) { style([1, 1, 1], M.LACQ, 0, 1); sub(s * .155, .195, .155, s * .35, () => turn(0, 0, 0, [[.095, 0], [.100, .035], [.088, .055], [.074, .050], [.066, .075], [.048, .096], [.024, .104], [.018, .090], [0, .088]], 14, { ao: j => j === 3 || j > 6 ? .4 : 1 }), { tx: PI2 }); for (const [x, y, z, l, d] of [[.105, -.085, .345, .17, 1], [.13, -.27, .27, .15, 0], [.045, -.085, .375, .07, 1], [.17, -.085, .29, .06, 1], [.065, -.245, .335, .055, 0]]) sub(s * x, y, z, 0, () => turn(0, 0, 0, [[l * .20, 0], [l * .17, l * .45], [l * .03, l]], 7), { tx: d ? Math.PI : .001 }); } }), [14, 40, 150], { r: .8, sh: 1 });
D.mask = (y, z, c, k) => { maskP(); D.putM('totemMask', [k, 0, 0], [0, k, 0], [0, 0, k], [0, y, z], c); };

// octagonal pillar of the blood altar: stepped foot, iron bands, a stone serpent coiled round the shaft, rune tablet on the inner face (−z)
D.bloodPillar = () => toFine(() => {
  const st = (k, p) => style([.255 * k, .215 * k, .215 * k], M.STONE, 0, p || 0), T = (p, n) => turn(0, 0, 0, p, n || 8, { phase: TAU / 16 });
  st(.95); T([[.98, 0], [.98, .74], [.92, .80], [.84, .82], [.84, .98], [.72, 1.06], [.62, 1.10]]); st(1.08); T([[.56, 1.08], [.55, 1.3], [.45, 5.15]]);
  iron(); for (const y of [1.42, 3.30, 5.02]) { const r = .56 - (y - 1.1) * .025; T([[r, y - .07], [r + .035, y - .06], [r + .035, y + .06], [r, y + .07]]); }
  st(.98); T([[.45, 5.15], [.60, 5.32], [.74, 5.42], [.76, 5.62], [.66, 5.70], [.50, 5.74]]); T([[.50, 5.74], [.42, 5.95], [.24, 6.12], [.20, 6.20], [.34, 6.34], [.40, 6.52], [.34, 6.72], [.16, 6.94], [0, 7.1]], 16);
  st(1.32); const P = []; for (let i = 0; i <= 44; i++) { const t = i / 44, a = t * TAU * 2.4 + 1.2, r = .60 - t * .10; P.push([Math.sin(a) * r, 1.15 + t * 3.7, Math.cos(a) * r]); }
  const o8 = []; for (let i = 0; i < 6; i++) o8.push([Math.cos(i / 6 * TAU) * .085, Math.sin(i / 6 * TAU) * .085, 1]); D.psweep(P, D.prof(o8, 0), { taper: t => Math.min(1, .15 + t * 3) }); D.put('chi', P[44][0] * 1.05, P[44][1] + .12, P[44][2] * 1.05, 1.2 + TAU * 2.4 + 1.3, .62, [.36, .30, .30]);
  st(.62); bbox(0, 1.62, -.50, .36, 3.0, .10, { bev: .02 });
});
D.runes = () => toFine(() => {   // cut characters on the tablet; they glow only as embers do
  style([.86, .16, .11], M0.GLOW, 0, 0); K.emis(.42); for (let j = 0; j < 6; j++) { const y = 1.80 + j * .46, w = .15 + (j * 7 % 3) * .03; bbox(0, y + .26, -.553, w, .030, .012, {}); bbox((j % 2 ? 1 : -1) * .03, y + .03, -.553, .028, .26, .012, {}); bbox(0, y + .13, -.553, w * .7, .026, .012, {}); if (j % 3) bbox(-w * .42, y + .02, -.553, .026, .12, .012, {}); } K.emis(0);
});
// watchtower of the river fort: round legs, cross braces, joists, ladder, boarded parapet, corner posts under the roof
D.watchtower = c => toFine(() => {
  const log = (x, z, y0, y1, r) => { wood(c, .82 + D.rnd() * .3); turn(x, y0, z, [[r * 1.08, 0], [r, (y1 - y0) * .5], [r * .92, y1 - y0]], 12); }; for (const a of [-1, 1]) for (const b of [-1, 1]) { log(a * 1.2, b * 1.2, -2, 6.1, .155); wood(c, .9); turn(a * 1.4, 5.2, b * 1.4, [[.075, 0], [.07, 2.5]], 10); style(P.stone, M.STONE, 0, 0); turn(a * 1.2, -.3, b * 1.2, [[.32, 0], [.32, .36], [.26, .42], [.1, .42]], 12); }
  for (const s of [-1, 1]) { wood(c, .86); for (const y of [2.2, 4.6]) { bar([-1.42, y, s * 1.2], [1.42, y, s * 1.2], .12, .16); bar([s * 1.2, y - .15, -1.42], [s * 1.2, y - .15, 1.42], .12, .16); } wood(c, 1.05); bar([-1.2, .35, s * 1.33], [1.2, 2.1, s * 1.33], .09, .11); bar([1.2, .35, s * 1.24], [-1.2, 2.1, s * 1.24], .09, .11); bar([-1.2, 2.45, s * 1.33], [1.2, 4.45, s * 1.33], .09, .11); bar([1.2, 2.45, s * 1.24], [-1.2, 4.45, s * 1.24], .09, .11); bar([s * 1.33, .35, -1.2], [s * 1.33, 4.4, 1.2], .09, .11); bar([s * 1.24, .35, 1.2], [s * 1.24, 4.4, -1.2], .09, .11); }
  for (let i = 0; i < 6; i++) { wood(c, .8 + D.rnd() * .25); bbox(-1.5 + i * .6, 4.80, 0, .13, .18, 3.7, { bev: .02, bot: 1 }); } for (let i = 0; i < 10; i++) { wood(c, .85 + D.rnd() * .35); bbox(0, 4.99, -1.55 + i * .345, 3.5, .06, .335, { bev: .008, bot: 1 }); }
  wood(c, 1.1); for (const s of [-1, 1]) bar([s * .27 - .5, -.4, 2.05], [s * .27 - .5, 5.6, 1.72], .07, .09); for (let i = 0; i < 15; i++) { const y = .05 + i * .36, z = 2.05 - (y + .4) / 6 * .33; bar([-.80, y, z], [-.20, y, z], .045); }
  wood(c, .9); for (const s of [-1, 1]) { bar([-1.75, 6.14, s * 1.64], [1.75, 6.14, s * 1.64], .13, .08); bar([s * 1.64, 6.14, -1.75], [s * 1.64, 6.14, 1.75], .13, .08); } bz2(); turn(.75, 5.72, 1.2, [[0, 0], [.10, .02], [.17, .10], [.20, .30], [.17, .46], [.05, .52], [0, .53]], 16); iron(); bar([.75, 6.25, 1.2], [.75, 7.5, 1.2], .02);      // watch bell
});
// cage of the bone cave: iron-bound posts, round bars, barred door with a lock, straw and bones on the floor
D.cage = c => toFine(() => {
  wood(c, .85); for (const s of [-1, 1]) { bar([-1.36, .06, s * 1.2], [1.36, .06, s * 1.2], .20, .22); bar([s * 1.2, .06, -1.36], [s * 1.2, .06, 1.36], .20, .22); bar([-1.36, 2.17, s * 1.2], [1.36, 2.17, s * 1.2], .17, .17); bar([s * 1.2, 2.17, -1.36], [s * 1.2, 2.17, 1.36], .17, .17); } for (let i = 0; i < 8; i++) { wood(c, .6 + D.rnd() * .3); bbox(-1.05 + i * .30, .02, 0, .285, .08, 2.3, { bev: .008 }); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { wood(c, .95); bbox(a * 1.2, -.4, b * 1.2, .19, 2.75, .19, { bev: .02 }); iron(); for (const y of [.25, 1.95]) bbox(a * 1.2, y, b * 1.2, .21, .07, .21, { bev: .008, bot: 1 }); }
  for (let j = 1; j < 8; j++) for (const f of [0, 1, 2, 3]) { const t = -1.2 + j * .30 + (D.rnd() - .5) * .03, r = .030 + D.rnd() * .010; wood(c, .8 + D.rnd() * .4); const x = f < 2 ? t : f === 2 ? 1.2 : -1.2, z = f < 2 ? (f ? -1.2 : 1.2) : t; turn(x, .15, z, [[r, 0], [r * .94, 1.95]], 7); }
  wood(c, 1); for (const s of [-1, 1]) bbox(s * .45, .15, 1.25, .10, 1.95, .09, { bev: .012 }); iron(); for (const y of [.70, 1.50]) { bbox(0, y, 1.27, 1.0, .06, .05, { bev: .006, bot: 1 }); bbox(0, y, -1.27, 2.5, .05, .04, { bev: .006, bot: 1 }); } bbox(.45, 1.0, 1.32, .14, .17, .06, { bev: .012, bot: 1 });
  style([.44, .38, .24], M.LACQ, 0, 1); for (let i = 0; i < 26; i++) { const a = D.rnd() * TAU, x = (D.rnd() - .5) * 1.8, z = (D.rnd() - .5) * 1.8, l = .16 + D.rnd() * .16; bar([x - Math.cos(a) * l, .115 + D.rnd() * .02, z - Math.sin(a) * l], [x + Math.cos(a) * l, .12 + D.rnd() * .03, z + Math.sin(a) * l], .018, .012); }
  style([.62, .58, .48], M.STONE, 0, 0); for (let i = 0; i < 5; i++) { const a = i * 2.1, x = -.5 + (i % 3) * .28, z = -.55 + (i >> 1) * .25; bar([x - Math.cos(a) * .17, .15, z - Math.sin(a) * .17], [x + Math.cos(a) * .17, .16, z + Math.sin(a) * .17], .045); } turn(.55, .10, -.5, [[0, 0], [.09, .02], [.12, .10], [.11, .18], [.06, .23], [0, .24]], 12);
});
// fittings of a regional hall (floor y .9, w = half width): tie beams, altar with bronze vessel and candles, screen with a hanging scroll, seats along the walls
D.hallIn = (w, c, flag) => toFine(() => {
  const y = .9, W = q => wood([.30, .20, .13], q); W(1); for (const x of [-w * .66, -w * .22, w * .22, w * .66]) { bbox(x, y + 3.62, -.6, .20, .34, 6, { bev: .03, bot: 1, ao1: .7 }); } for (const z of [-3.2, -1.7, -.1, 1.5]) bbox(0, y + 3.94, z, w * 2 - 1.1, .16, .15, { bev: .02, bot: 1, ao1: .6 });
  W(.95); for (const s of [-1, 1]) bbox(s * 2.05, y, -3.38, .13, 3.1, .13, { bev: .016 }); bbox(0, y + 2.98, -3.38, 4.5, .16, .16, { bev: .025, bot: 1 }); bbox(0, y + .05, -3.38, 4.0, .12, .12, { bev: .02 }); style([.40, .37, .31], M.LACQ, 0, 1); bbox(0, y + .14, -3.40, 4.0, 2.86, .05, { bev: .005 });
  style([.60, .56, .46], M.STONE, 0, 0); bbox(0, y + 1.02, -3.355, .86, 1.76, .012, { bev: .003 }); style([.16, .155, .15], M.LACQ, 0, 1); for (const [x, yy, p, q] of [[0, 1.55, .30, .055], [-.02, 1.75, .05, .52], [-.12, 1.86, .05, .22], [.12, 1.86, .05, .24], [0, 2.18, .36, .055], [.02, 2.30, .05, .20], [0, 1.32, .22, .05]]) bbox(x, y + yy, -3.345, p, q, .008, {}); style(tint(flag, .55), M.LACQ, 0, 1); for (const yy of [.94, 2.78]) bbox(0, y + yy, -3.352, .92, .09, .016, { bev: .004 }); W(.7); for (const yy of [.90, 2.86]) bar([-.52, y + yy, -3.33], [.52, y + yy, -3.33], .045);
  W(1.05); bbox(0, y + .91, -2.6, 3.7, .09, .96, { bev: .025, bot: 1 }); for (const s of [-1, 1]) { bbox(s * 1.80, y + .98, -2.6, .10, .09, .94, { bev: .03 }); for (const z of [-2.95, -2.25]) bbox(s * 1.62, y, z, .12, .91, .12, { bev: .02 }); bbox(s * 1.62, y + .16, -2.6, .07, .08, .6, { bev: .012 }); } bbox(0, y + .74, -2.21, 3.2, .16, .05, { bev: .012, bot: 1 }); bbox(0, y + .22, -2.6, 3.2, .07, .09, { bev: .012 });
  style(tint(flag, .50), M.LACQ, 0, 1); bbox(0, y + .34, -2.165, 1.25, .65, .016, { bev: .004, bot: 1 }); bbox(0, y + 1.0, -2.6, 1.25, .012, .90, { bev: .004 }); style(P.gold, M0.GOLD, 0, 0); bbox(0, y + .34, -2.155, 1.25, .035, .012, { bev: .003, bot: 1 });
  bz2(); turn(0, y + 1.10, -2.6, [[0, 0], [.18, .02], [.28, .10], [.30, .22], [.27, .32], [.31, .35], [.31, .38], [.26, .38], [.25, .30], [0, .28]], 24); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; turn(Math.sin(a) * .18, y + 1.0, -2.6 + Math.cos(a) * .18, [[.035, 0], [.028, .06], [.05, .16]], 8); } for (const s of [-1, 1]) { bbox(s * .33, y + 1.42, -2.6, .03, .16, .09, { bev: .008 }); bz2(); turn(s * .95, y + 1.0, -2.6, [[.11, 0], [.10, .03], [.035, .07], [.03, .20], [.07, .24], [.03, .28], [.03, .40], [.10, .44], [.10, .46], [0, .46]], 14); style([.62, .22, .16], M.STONE, 0, 0); turn(s * .95, y + 1.46, -2.6, [[.035, 0], [.035, .22], [.01, .23]], 10); style([1, .72, .34], M0.GLOW, 0, 0); K.emis(.55); turn(s * .95, y + 1.69, -2.6, [[0, 0], [.018, .025], [.010, .065], [0, .095]], 8); K.emis(0); }
  for (const s of [-1, 1]) { style([.46, .38, .24], M.LACQ, 0, 1); turn(s * .75, y, -1.15, [[.40, 0], [.43, .05], [.42, .10], [.36, .13], [0, .14]], 20); for (const z of [-2.15, .15]) sub(s * (w - 1.02), y, z, -s * Math.PI / 2, () => { W(1); bbox(0, .46, 0, .60, .055, .52, { bev: .014, bot: 1 }); for (const a of [-1, 1]) { bbox(a * .26, 0, .22, .055, .74, .055, { bev: .010 }); bbox(a * .26, 0, -.23, .055, 1.12, .055, { bev: .010 }); bbox(a * .26, .70, 0, .055, .045, .52, { bev: .012, bot: 1 }); bbox(a * .26, .12, 0, .035, .04, .42, {}); } bbox(0, 1.08, -.23, .66, .06, .06, { bev: .016, bot: 1 }); bbox(0, .55, -.235, .17, .54, .02, { bev: .006 }); bbox(0, .12, .22, .48, .045, .035, {}); });
    sub(s * (w - 1.02), y, -1.0, 0, () => { W(.92); bbox(0, .70, 0, .50, .045, .62, { bev: .014, bot: 1 }); for (const a of [-1, 1]) for (const b of [-1, 1]) bbox(a * .20, 0, b * .26, .045, .70, .045, { bev: .008 }); bbox(0, .22, 0, .42, .03, .54, { bev: .006, bot: 1 }); style([.40, .48, .47], M.TILE, 0, 6); turn(0, .745, -.05, [[0, 0], [.07, .01], [.10, .07], [.08, .13], [.03, .16], [.035, .18], [0, .19]], 14); for (const b of [.16, -.22]) turn(.06, .745, b, [[0, 0], [.022, .005], [.038, .05], [.032, .05], [0, .02]], 10); }); }
});
// ring set into the paving: two worn stone lips with a hair of light in the groove between them; same for the bars of a trigram
D.inlay = (r0, r1, y, col, e, n) => toFine(() => {
  const m = (r0 + r1) / 2, N = Math.max(n, Math.min(72, Math.round(r1 * 8))); style([.42, .42, .43], M.STONE, 0, 0); for (const [a, b] of [[r1 + .10, m + .025], [m - .025, r0 - .10]]) turn(0, y - .05, 0, [[a, 0], [a - .02, .038], [a - .05, .048], [b + .03, .048], [b, .040], [b, .01]], N);
  style(col.map(v => v * .5), M0.GLOW, 0, 0); K.emis(e); turn(0, y - .035, 0, [[m + .026, 0], [m - .026, 0]], N); K.emis(0);
});
D.yao = (x0, x1, z, col) => toFine(() => { style([.44, .44, .46], M.STONE, 0, 0); bbox((x0 + x1) / 2, -.06, z, x1 - x0, .095, .28, { bev: .02 }); style(col, M0.GLOW, 0, 0); K.emis(.4); bbox((x0 + x1) / 2, .03, z, x1 - x0 - .16, .010, .035, { bev: .003 }); K.emis(0); });
// talisman on a stake: paper in a wooden frame under a small roof board, vermilion script brushed down the middle
D.talisman = k => toFine(() => {
  wood([.33, .23, .16], 1); bbox(0, -.3, 0, .11, 2.98, .11, { bev: .015 }); bbox(0, 2.56, .06, 1.0, .05, .30, { bev: .015 }); for (const s of [-1, 1]) bbox(s * .39, 1.04, .10, .06, 1.52, .07, { bev: .01 }); for (const y of [1.04, 2.50]) bbox(0, y, .10, .84, .06, .07, { bev: .01 });
  style([.60, .52, .35], M0.CLOTH, .04, 0, 3); bbox(0, 1.10, .10, .72, 1.40, .025, {}); style([.50, .10, .06], M0.PLAIN);
  const S = (x, y, w, h) => bbox(x, y, .117, w, h, .006, {}); S(0, 1.22, .035, 1.10); S(0, 2.34, .42, .035); S(0, 2.24, .30, .030);
  for (let i = 0; i < 5; i++) { const y = 1.36 + i * .17, w = .16 + ((i * 7 + k * 3) % 4) * .05, s = (i + k) & 1 ? 1 : -1; S(s * w * .4, y, w, .028); S(s * w * .85, y - .06, .028, .09); if (i & 1) S(-s * .12, y + .05, .11, .024); } S(0, 1.20, .24, .034);
});
// boarded ceiling on beams: y underside, z centre, w × d, h thickness
D.ceil = (y, z, w, d, h, c) => toFine(() => {
  const n = Math.round(d / .42), b = d / n; for (let i = 0; i < n; i++) { wood(c, .80 + D.rnd() * .22); bbox(0, y + .02 + D.rnd() * .008, z - d / 2 + (i + .5) * b, w, h - .04, b - .008, { bev: .008 }); }
  for (let i = 0; i < 4; i++) { wood(c, .72); bbox(-w / 2 + .5 + i * (w - 1) / 3, y - .17, z, .17, .20, d - .1, { bev: .015 }); }
});
