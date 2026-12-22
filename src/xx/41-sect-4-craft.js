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
