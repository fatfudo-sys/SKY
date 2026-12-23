// 44-townparts.js — joinery, masonry and household goods of 煙雨鎮 and the route, built on 44-townkit.js. docs/modules/town.md §2.9
// Lot-local coordinates like 45-town.js (+Z = street front). A part draws its plain body at once (seen from afar, solid) and queues
// the near relief with K.fine; nothing here may call K.light or a collider from inside fine().
const XX = window.XX, TK = XX && XX.townKit;
if (!TK) return;
const K = TK.kit, M = K.M, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const h1 = (a, b) => { const s = Math.sin(a * 127.1 + (b || 0) * 311.7) * 43758.5453; return s - Math.floor(s); };
const st = (c, m, j, a, b) => K.style(c, m || 0, j || 0, a, b), bx = K.box, sub = K.sub;
const C = {
  wood: [.25, .17, .115], woodLt: [.42, .30, .20], woodRed: [.36, .19, .12], woodGrey: [.36, .32, .27], lac: [.085, .07, .062], stone: [.53, .53, .51], stoneLt: [.60, .60, .57], stoneDk: [.43, .44, .43], clay: [.29, .30, .305], tile: [.30, .315, .325],
  iron: [.17, .165, .16], bronze: [.36, .30, .20], white: [.88, .86, .81], brick: [.44, .42, .40], straw: [.62, .52, .33], bamboo: [.60, .54, .32], bamGreen: [.42, .47, .24], paper: [.86, .80, .66], red: [.56, .10, .07], jar: [.27, .17, .105], jarDk: [.13, .10, .085], celadon: [.44, .52, .45], linen: [.72, .67, .55], leaf: [.22, .34, .14]
};
const solo = fn => { const s = K.solidMode(0); try { fn(); } finally { K.solidMode(s); } };       // drawn, not solid
const ghost = fn => { const s = K.solidMode(2); try { fn(); } finally { K.solidMode(s); } };      // solid, not drawn

// ---- walls --------------------------------------------------------------------------------------------
// lime-washed face: p0..p3 as K.face; v = metres above `base` (damp foot), `top` = wall top above base (rain streaks)
function limeFace(p0, p1, p2, p3, base, top, seed, a0, a1, u0) {
  st(C.white, M.PLASTER, .012, seed, clamp((top - base) * 20, 0, 255)); const l = hyp(p1[0] - p0[0], p1[2] - p0[2]); const uf = typeof u0 === 'function', ua = uf ? u0(p0) : u0 || 0, ub = uf ? u0(p1) : ua + l; K.face(p0, p1, p2, p3, ua, p0[1] - base, ub, p3[1] - base, a0 === undefined ? .92 : a0, a1 === undefined ? .78 : a1);
}
// front wall at z (facing +Z) with openings [{x,w,y,h}]; reveal depth d. Solid stays whole.
function frontWall(hx, z, y0, y1, base, top, seed, ops, d) {
  ghost(() => limeFace([hx, y0, z], [-hx, y0, z], [-hx, y1, z], [hx, y1, z], base, top, seed)); d = d || .24; const F = (xa, xb, ya, yb) => { if (xa - xb > .01 && yb - ya > .01) limeFace([xa, ya, z], [xb, ya, z], [xb, yb, z], [xa, yb, z], base, top, seed, .92, yb >= y1 - .01 ? .72 : .9, hx - xa); };
  solo(() => {
    ops = ops.slice().sort((a, b) => b.x - a.x); let x = hx; for (const o of ops) { const a = o.x + o.w / 2, b = o.x - o.w / 2; F(x, a, y0, y1); F(a, b, y0, o.y); F(a, b, o.y + o.h, y1); x = b; const Y0 = o.y, Y1 = o.y + o.h; limeFace([b, Y0, z], [b, Y0, z - d], [b, Y1, z - d], [b, Y1, z], base, top, seed, .8, .6); limeFace([a, Y0, z - d], [a, Y0, z], [a, Y1, z], [a, Y1, z - d], base, top, seed, .8, .6); limeFace([a, Y1, z], [b, Y1, z], [b, Y1, z - d], [a, Y1, z - d], base, top, seed, .55, .45); st(C.stone, M.STONE, .04, 3); K.face([b, Y0, z], [a, Y0, z], [a, Y0, z - d], [b, Y0, z - d], undefined, 0, 0, 0, .7, .6); }
    F(x, -hx, y0, y1);
  });
}
// tiled coping on a wall top along (a -> b), half width hw: brick corbels, two rows of small tiles, a ridge of tiles on edge
function coping(a, b, hw, o) {
  o = o || {}; const dx = b[0] - a[0], dz = b[2] - a[2], l = hyp(dx, dz), dy = b[1] - a[1], ux = dx / l, uz = dz / l, nx = uz, nz = -ux, rise = o.rise || .17, at = (t, s, y) => [a[0] + ux * t + nx * s, a[1] + dy * t / l + y, a[2] + uz * t + nz * s], L = (y, w, h) => K.sweep([at(-.02, 0, y), at(l + .02, 0, y)], w, h, { vert: 1, bot: 1 });
  K.fine(() => { st(C.white, M.PLASTER, .02, 33, 60); L(-.13, hw * 2 - .12, .06); st(C.brick, M.BRICK, .04); L(-.07, hw * 2 - .02, .055); }, (a[0] + b[0]) / 2, (a[2] + b[2]) / 2); K.coarse(() => { st(C.brick, M.BRICK, .04); L(-.12, hw * 2 - .06, .11); }, (a[0] + b[0]) / 2, (a[2] + b[2]) / 2);
  for (const s of [1, -1]) K.roofPlane((t, v) => at(t, s * (.04 + (hw + .06 - .04) * v), rise * (1 - v) + .015), { t0: 0, t1: l, len: hw * 1.15, rows: 1, tile: o.tile || C.tile, board: false, lite: true });
  st(C.clay, M.CLAY, .03, 1); L(rise - .02, .13, .11); st(C.clay, M.CLAY, .03); L(rise + .09, .17, .035);
}
// 座頭: the upturned end of a stepped gable
function zuotou(x, y, z, d, s) {
  K.fine(() => { st(C.clay, M.CLAY, .02); K.sweep([[x, y + .02, z - d * .28], [x, y + .10, z - d * .02], [x, y + .24, z + d * .20], [x, y + .50, z + d * .34]], .24 * s, .10, { taper: t => 1 - t * .45, bot: 1 }); K.sweep([[x, y + .24, z - d * .20], [x, y + .30, z + d * .0], [x, y + .44, z + d * .12]], .12 * s, .07, { bot: 1 }); }, x, z);
  K.coarse(() => { st(C.clay, M.CLAY, .02); K.sweep([[x, y + .02, z - d * .28], [x, y + .16, z + d * .06], [x, y + .50, z + d * .34]], .22 * s, .10, { taper: t => 1 - t * .45, bot: 1 }); }, x, z);
}

// ---- joinery ------------------------------------------------------------------------------------------
// one lattice leaf centred on (x, y0) in the plane z, both faces; hinge angle about its left / right edge
function leaf(x, y0, z, w, h, ang, hinge, col, two) {
  const f = () => { const X = hinge ? -hinge * w / 2 : 0; K.style(col || C.woodRed, M.LATTICE, .03, 0, clamp(h * 20, 0, 255)); K.face([X + w / 2, 0, .02], [X - w / 2, 0, .02], [X - w / 2, h, .02], [X + w / 2, h, .02], 0, 0, 1, 1, .95, .8); if (ang || two) { K.face([X - w / 2, 0, -.02], [X + w / 2, 0, -.02], [X + w / 2, h, -.02], [X - w / 2, h, -.02], 0, 0, 1, 1, .8, .7); st(col || C.woodRed, M.WOOD, .04); for (const e of [-1, 1]) K.face([X + e * w / 2, 0, -.02], [X + e * w / 2, 0, .02], [X + e * w / 2, h, .02], [X + e * w / 2, h, -.02]); K.face([X - w / 2, h, .02], [X + w / 2, h, .02], [X + w / 2, h, -.02], [X - w / 2, h, -.02]); } };
  sub(x + (hinge ? hinge * w / 2 : 0), y0, z, ang || 0, f);
}
// window in a wall face: stone sill, moulded frame, two leaves (sometimes ajar over a dim room)
function window_(cx, y0, z, w, h, o) {
  o = o || {}; const wd = o.frame || C.wood, k = h1(cx * 3.7 + y0, w + z * 1.3), n = Math.max(2, Math.round(w / .5)), lw = w / n;
  st(wd, M.WOOD, .04); bx(cx, y0 - .07, z + .035, w + .16, .07, .13); bx(cx, y0 + h, z + .035, w + .20, .085, .14); for (const s of [-1, 1]) bx(cx + s * (w / 2 + .035), y0, z + .03, .07, h, .12, { noTop: 1 });
  K.seed(); const open = o.shut ? 0 : k < .28;
  if (open) { room(cx, y0, z - .02, w, h, .5); K.seed(); for (const s of [-1, 1]) leaf(cx + s * (w / 2 - lw / 2), y0, z + .05, lw * n / 2 - .004, h, s * (1.1 + k * 2), s, wd); }
  else for (let i = 0; i < n; i++) leaf(cx - w / 2 + (i + .5) * lw, y0, z + .02, lw, h, 0, 0, wd);
  if (o.sill !== false) { st(C.stone, M.STONE, .05, 3); bx(cx, y0 - .17, z + .07, w + .34, .10, .22); if (h1(cx, y0 + z) < .3) flowerPot(cx + w * .25, y0 - .07, z + .11, .55, k * 9); }
}
// shallow lit room behind an opening (face plane z, going back depth d)
function room(cx, y0, z, w, h, d, o) {
  o = o || {}; const X0 = cx - w / 2 - (o.wide || 0), X1 = cx + w / 2 + (o.wide || 0), Y1 = y0 + h + (o.hi || 0), Z = z - d, q = K.solidMode(0), wl = o.wall || [.44, .39, .32];
  st(wl, M.PLASTER, .02, 90, 200); K.face([X1, y0, Z], [X0, y0, Z], [X0, Y1, Z], [X1, Y1, Z], 0, 2, X1 - X0, 2 + Y1 - y0, .52, .36); st(wl, M.PLASTER, .02, 91, 200);
  K.face([X0, y0, Z], [X0, y0, z], [X0, Y1, z], [X0, Y1, Z], 0, 2, d, 2 + Y1 - y0, .5, .34); K.face([X1, y0, z], [X1, y0, Z], [X1, Y1, Z], [X1, Y1, z], 0, 2, d, 2 + Y1 - y0, .5, .34);
  st(C.wood, M.WOOD, .02, 1, 0); K.face([X0, Y1, Z], [X1, Y1, Z], [X1, Y1, z], [X0, Y1, z], undefined, 0, 0, 0, .3, .3); st(C.brick, M.BRICK, .02); K.face([X0, y0 + .004, z], [X1, y0 + .004, z], [X1, y0 + .004, Z], [X0, y0 + .004, Z], undefined, 0, 0, 0, .55, .45);
  if (o.lamp) { st([1, .66, .30], M.GLOW, 0, 0, 0); K.setEmis(150); K.lathe(cx + o.lamp, y0 + h * .82, Z + .5, [[.05, 0], [.12, .06], [.12, .26], [.05, .32]], 8, { raw: 1 }); K.setEmis(0); }
  K.solidMode(q);
}
// pair of panelled plank doors in an opening; a0/a1 = how far each leaf stands open (radians, inward)
function doorPair(cx, y0, z, w, h, col, a0, a1) {
  const lw = w / 2 - .012, L = s => sub(cx + s * w / 2, y0 + .05, z, -s * (s > 0 ? a1 : a0), () => {
    const x = -s * lw / 2; st(col, M.WOOD, .04, 2); bx(x, 0, -.045, lw, h - .06, .035);
    K.fine(() => {
      st(col, M.WOOD, .05, 2); const n = 4; for (let i = 0; i < n; i++) bx(x - lw / 2 + (i + .5) * lw / n, .005, -.030, lw / n - .006, h - .07, .03);   // planks
      for (const y of [.16, h * .52, h - .30]) bx(x, y, -.008, lw - .02, .07, .028); st(C.iron, M.IRON); for (const y of [.16, h - .30]) { bx(x + s * lw * .22, y + .015, .007, lw * .52, .04, .006); for (let i = 0; i < 4; i++) K.latheN(x + s * lw * (.02 + i * .13), y + .035, .012, [[.012, -.008], [.012, .004], [0, .012]], 6); }
      const kx = x - s * (lw / 2 - .10); st(C.bronze, M.GOLD, .02, 1); sub(kx, h * .47, .006, 0, () => K.latheN(0, 0, 0, [[.055, 0], [.052, .008], [.03, .016], [.022, .03], [0, .034]], 12), { tx: PI / 2 });
      const ring = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU; ring.push([kx + Math.sin(a) * .042, h * .47 - .045 + Math.cos(a) * .042, .035]); } K.tube(ring, .006, .006, 5);
      st(col, M.WOOD, .05, 2); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) if (h > 2) K.latheN(x + (i - 1) * lw * .3, h * .30 + j * .2, .0, [[.018, 0], [.018, .004], [0, .014]], 6, { raw: 1 });
    }, x, 0);
  });
  L(-1); L(1);
}
// 石庫門 frame + threshold + leaves + couplets. o.open: leaves stand open over a lit room
function door(cx, z, w, h, o) {
  o = o || {}; const k = h1(cx + z, w * 7);
  st(C.stone, M.STONE, .05, 2); for (const s of [-1, 1]) { bx(cx + s * (w / 2 + .10), 0, z + .02, .20, h + .01, .20); st(C.stoneLt, M.STONE, .05, 3); bx(cx + s * (w / 2 + .10), 0, z + .07, .26, .26, .26); st(C.stone, M.STONE, .05, 2); }
  bx(cx, h, z + .02, w + .46, .24, .22); K.fine(() => { st(C.stoneLt, M.STONE, .05, 3); bx(cx, h + .24, z + .05, w + .56, .05, .30); for (const s of [-1, 1]) sub(cx + s * (w / 2 - .06), h - .10, z + .03, 0, () => bx(0, 0, 0, .13, .10, .16)); });
  st(C.stoneLt, M.STONE, .05, 1); bx(cx, -.5, z + .27, w + .6, .5 + (o.step || .02), .56); st(C.wood, M.WOOD, .04); bx(cx, 0, z - .04, w, .11, .10);
  if (o.open) { room(cx, 0, z - .22, w, h, 2.4, { wide: .9, hi: .25, lamp: .3 }); K.fine(() => roomGoods(cx, 0, z - 2.5, k)); }
  else solo(() => { st([.03, .028, .026], M.PLAIN); K.face([cx + w / 2, 0, z - .2], [cx - w / 2, 0, z - .2], [cx - w / 2, h, z - .2], [cx + w / 2, h, z - .2]); });
  doorPair(cx, 0, z - .06, w, h, o.col || C.lac, o.open ? 1.25 + k * .25 : 0, o.open ? 1.45 - k * .3 : k < .25 ? .5 : 0);
  if (o.couplets !== false) for (const s of [-1, 1]) couplet(cx + s * (w / 2 + .37), h * .26, z + .012, .20, h * .60, k * 7, s); if (o.couplets !== false) couplet(cx, h + .30, z + .012, w * .72, .20, k * 7, 0);
}
const CPL = ['春滿乾坤福滿門', '天增歲月人增壽', '四季平安', '戶納春風吉慶多', '門迎曉日財源廣', '萬事如意', '柳岸花明處處春', '山光水色家家好', '五福臨門'], CST = { key: 'cpl', bg: '#8e1c12', bg2: '#7c170f', fg: '#17110c', border: null, cloth: true, shadow: false };
function couplet(x, y, z, w, h, sd, side) {   // old red paper pasted to the wall: creases, a torn foot, brushed characters. side: +1 / -1 of the door, 0 the lintel strip
  const id = K.plaqueTry(CPL[Math.abs(Math.floor(sd)) % 3 * 3 + (side ? side > 0 ? 0 : 1 : 2)], h > w ? Object.assign({ v: true, squash: 2 * w / h }, CST) : CST), tone = .75 + .3 * h1(sd, 2);
  const pen = () => { if (id >= 0) st([tone, tone, tone], M.PLAQUE, 0, id, h > w ? 2 : 3); else st(C.red, M.PAPER, .10); };
  K.coarse(() => { pen(); K.sheet((u, v) => [x + (u - .5) * w, y + v * h, z + .008], 1, 1, 1, 1, { flip: 1 }); }, x, z);
  K.fine(() => { pen(); K.sheet((u, v) => [x + (u - .5) * w + (v < .02 ? Math.sin(u * 9 + sd) * .004 : 0), y + v * h + (v < .02 ? .02 * h1(Math.round(u * 6), sd) : 0), z + .004 + .008 * Math.abs(Math.sin(v * 7 + sd)) + (u > .93 || u < .07 ? .006 * h1(v * 9 | 0, sd) : 0)], 3, h > w ? 10 : 3, 1, 1, { flip: 1 }); }, x, z);
}
// plank shutters of a street front between x0..x1; skip(x) leaves the door free
function shutters(x0, x1, y0, y1, z, skip, sd) {
  const n = Math.max(4, Math.round((x1 - x0) / .30)), w = (x1 - x0) / n; st(C.wood, M.WOOD, .04); bx((x0 + x1) / 2, y1, z + .03, x1 - x0 + .24, .15, .20); bx((x0 + x1) / 2, y0, z + .03, x1 - x0 + .24, .11, .20);
  for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * w; if (skip(x)) continue; const q = h1(sd * 91, i); st([[.36, .26, .175], [.30, .22, .155], [.40, .30, .21]][(q * 3) | 0], M.WOOD, .07, 1); bx(x, y0 + .11, z + .025 + q * .012, w - .008, y1 - y0 - .11, .035); }
  K.fine(() => { st(C.woodGrey, M.WOOD, .06); bx((x0 + x1) / 2, (y0 + y1) / 2, z + .062, Math.max(.6, (x1 - x0) * .42), .06, .05); st(C.iron, M.IRON); for (let i = 1; i < n; i += 3) if (!skip(x0 + (i + .5) * w)) bx(x0 + (i + .5) * w, y0 + .35, z + .052, .05, .09, .012); });
}
// 美人靠 / plain rail helper: turned balusters between two rails along local X
function balusters(x0, x1, y0, h, z, lean, col) {
  const n = Math.max(2, Math.round((x1 - x0) / .16)); st(col, M.WOOD, .05); K.sweep([[x0, y0 + h, z + lean], [x1, y0 + h, z + lean]], .085, .06, { vert: 1, bot: 1 });
  K.coarse(() => { K.style(col, M.LATTICE, .02, 2, h * 20); K.face([x1, y0, z], [x0, y0, z], [x0, y0 + h, z + lean], [x1, y0 + h, z + lean], 0, 0, Math.round((x1 - x0) * 1.4), 1); }, (x0 + x1) / 2, z);
  K.fine(() => { for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), P = v => [x, y0 + h * v, z + lean * (v * v)]; st(col, M.WOOD, .06); K.sweep([P(0), P(.3), P(.62), P(1)], .034, .034, { bot: 1, noCap: 1 }); } st(col, M.WOOD, .05); K.sweep([[x0, y0 + h * .8, z + lean * .64], [x1, y0 + h * .8, z + lean * .64]], .03, .03, { vert: 1, bot: 1 }); }, (x0 + x1) / 2, z);
}
// 斜撐 / 牛腿: carved bracket from a wall (z) out to reach r under y
function bracket(x, y, z, r, h, col) { st(col || C.wood, M.WOOD, .05); K.sweep([[x, y - h, z], [x, y - h * .62, z + r * .22], [x, y - h * .25, z + r * .62], [x, y - .02, z + r]], .11, .13, { drop: 1, bot: 1, taper: t => 1 - t * .3 }); K.fine(() => { st(col || C.wood, M.WOOD, .05); K.latheN(x - .075, y - h * .52, z + r * .32, [[0, 0], [.09, .0], [.09, .15], [0, .15]], 10, { raw: 1 }); }, x, z); }

// ---- goods --------------------------------------------------------------------------------------------
const ring = (x, y, z, r, t, n) => { const p = []; for (let i = 0; i <= n; i++) p.push([x + Math.sin(i / n * TAU) * r, y, z + Math.cos(i / n * TAU) * r]); K.tube(p, t, t, 5); };
function jar(x, y, z, s, col, o) {   // stoneware jar: turned body, rolled lip, cloth lid or dark mouth
  o = o || {}; const k = h1(x * 7, z * 3), P = [[.19, 0], [.27, .10], [.345, .28], [.355, .44], [.31, .60], [.215, .73], [.19, .78], [.225, .815], [.215, .84], [.175, .835]].map(q => [q[0] * s, q[1] * s]);
  st(col || (k < .5 ? C.jar : C.jarDk), M.CERAMIC, .08); K.lathe(x, y, z, P, 9, { sm: 1 });
  if (o.lid === undefined ? k > .55 : o.lid) { st(k > .8 ? C.red : C.linen, M.CLOTH, .06, 0, 3); K.lathe(x, y + .74 * s, z, [[.26 * s, 0], [.235 * s, .05 * s], [.225 * s, .105 * s], [.15 * s, .135 * s], [0, .145 * s]], 10); st(C.straw, M.WEAVE, .05, 1); K.fine(() => ring(x, y + .79 * s, z, .225 * s, .012 * s, 14)); }
  else { st([.04, .035, .03], M.PLAIN); K.lathe(x, y + .80 * s, z, [[.18 * s, 0], [0, .001]], 10, { raw: 1 }); }
}
function crock(x, y, z, r, h, col, water) {   // wide glazed vat
  st(col || C.jarDk, M.CERAMIC, .06); K.lathe(x, y, z, [[r * .62, 0], [r * .86, h * .25], [r, h * .6], [r * .98, h * .86], [r * .9, h * .93], [r * 1.02, h * .97], [r * 1.0, h], [r * .86, h * .98], [r * .84, h * .75]], 12, { sm: 1 });
  st(water ? [.05, .08, .075] : [.05, .04, .035], water ? M.CERAMIC : M.PLAIN); K.lathe(x, y + h * .84, z, [[r * .88, 0], [0, .001]], 12, { raw: 1 });
}
function basket(x, y, z, r, h, o) {   // plaited basket with a rolled rim; o.fill(x, y, z, r)
  o = o || {}; const P = [[r * .68, 0], [r * .84, h * .3], [r * .95, h * .7], [r, h]]; st(o.col || C.straw, M.WEAVE, .08); K.lathe(x, y, z, P.concat([[r * .94, h], [r * .88, h * .6], [r * .7, h * .12], [0, h * .1]]), 9); K.fine(() => { st(C.bamboo, M.BAMBOO, .08); ring(x, y + h, z, r * .98, .012 + r * .02, 18); ring(x, y + h * .06, z, r * .72, .012 + r * .015, 16); if (o.handle) { const p = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * PI; p.push([x + Math.cos(a) * r, y + h + Math.sin(a) * r * 1.05, z]); } K.tube(p, .012, .012, 5); } }, x, z);
  if (o.fill) o.fill(x, y + h * .72, z, r * .86);
}
function heap(x, y, z, r, col, sz, n, m) {   // a heap of round goods
  K.coarse(() => { st(col, m || M.PLAIN, .05); K.latheN(x, y, z, [[r, 0], [r * .7, sz * 1.1], [0, sz * 1.7]], 7); }, x, z);
  K.fine(() => { st([col[0] * .5, col[1] * .5, col[2] * .5], M.PLAIN); K.latheN(x, y - sz * .2, z, [[r, 0], [0, sz * .5]], 9); for (let i = 0; i < n; i++) { const q = i / n, a = i * 2.39996, rr = Math.sqrt(q) * (r - sz * .7), s = sz * (.85 + .3 * h1(i, x)), yy = y + (1 - q) * sz * 1.1; st(col, m || M.CERAMIC, .16); K.latheN(x + Math.sin(a) * rr, yy - s * .3, z + Math.cos(a) * rr, [[0, -s * .72], [s * .52, -s * .55], [s * .74, -.04 * s], [s * .56, s * .45], [s * .16, s * .66], [0, s * .56]], 9); } }, x, z);
}
function sack(x, y, z, s, sd) {
  st(C.linen, M.CLOTH, .08, 0, 3); const tilt = (h1(sd, 1) - .5) * .18, f = (u, v) => { const a = u * TAU, neck = v > .8 ? 1 - (v - .8) * 3.4 : 1, bl = Math.pow(Math.sin(Math.min(v * 1.12 + .06, 1) * PI * .62 + .5), .5), r = (.25 + .02 * Math.sin(a * 3 + sd) + .012 * Math.sin(a * 7 + v * 8)) * (v > .8 ? neck * 1.0 : bl), t = v > .93 ? .06 + (v - .93) * 1.4 : r; return [x + (Math.sin(a) * t * 1.08 + tilt * v) * s, y + v * .66 * s, z + Math.cos(a) * t * .82 * s]; };
  K.coarse(() => K.sheet(f, 8, 5, 1.5, .6), x, z); K.fine(() => { K.sheet(f, 20, 14, 1.5, .6); st(C.straw, M.WEAVE, .05, 1); ring(x + tilt * .92 * s, y + .605 * s, z, .07 * s, .014 * s, 10); }, x, z);
}
function stool(x, y, z, sd) { st([.44, .32, .21], M.WOOD, .10, 1); sub(x, y, z, sd * 3, () => { K.lathe(0, .40, 0, [[.165, 0], [.18, .012], [.18, .04], [.17, .055], [0, .056]], 8); st(C.wood, M.WOOD, .06); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; K.sweep([[Math.sin(a) * .17, 0, Math.cos(a) * .17], [Math.sin(a) * .11, .41, Math.cos(a) * .11]], .035, .035, { noCap: 1 }); } K.fine(() => { for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4, b = a + TAU / 4; K.sweep([[Math.sin(a) * .15, .15, Math.cos(a) * .15], [Math.sin(b) * .15, .15, Math.cos(b) * .15]], .022, .028, { vert: 1, bot: 1 }); } }); }); }
function table(x, y, z, r, h, o) {
  o = o || {}; st(o.col || [.40, .27, .17], M.WOOD, .08, 1); bx(x, y + h - .045, z, r * 2, .045, r * 2); st(C.wood, M.WOOD, .05); for (const a of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bx(x + a[0] * (r - .07), y, z + a[1] * (r - .07), .062, h - .045, .062, { noTop: 1 });
  K.fine(() => { st(C.wood, M.WOOD, .05); for (const s of [-1, 1]) { bx(x, y + h - .13, z + s * (r - .07), r * 2 - .2, .075, .03); bx(x + s * (r - .07), y + h - .13, z, .03, .075, r * 2 - .2); bx(x, y + .16, z + s * (r - .07), r * 2 - .2, .03, .025); } }, x, z);
}
function teaSet(x, y, z, sd) { K.fine(() => { st(sd % 2 ? [.30, .17, .11] : C.celadon, M.CERAMIC, .05); K.latheN(x, y, z, K.smoothProf([[.04, 0], [.07, .03], [.075, .065], [.045, .10], [.03, .105], [.03, .115], [.008, .125], [.012, .14], [0, .145]], 2), 14); K.tube([[x + .07, y + .05, z], [x + .10, y + .07, z], [x + .125, y + .10, z]], .012, .007, 6); const p = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * PI - PI / 2; p.push([x - .065 - Math.cos(a) * .04, y + .06 + Math.sin(a) * .035, z]); } K.tube(p, .006, .006, 5); for (let i = 0; i < 3; i++) { const a = i * 2.1 + sd; st([.80, .79, .74], M.CERAMIC, .04); K.latheN(x + Math.sin(a) * .2, y, z + Math.cos(a) * .2, [[.018, 0], [.02, .006], [.034, .03], [.04, .045], [.035, .045], [.02, .01], [0, .008]], 12); } }, x, z); }
function flowerPot(x, y, z, s, sd) {
  st(sd % 1 < .5 ? [.40, .22, .14] : C.celadon, M.CERAMIC, .08); K.lathe(x, y, z, [[.12, 0], [.17, .12], [.20, .25], [.225, .27], [.22, .30], [.185, .30], [.17, .26]].map(q => [q[0] * s, q[1] * s]), 9); st([.16, .12, .08], M.SOIL); K.lathe(x, y + .25 * s, z, [[.185 * s, 0], [0, .02]], 8, { raw: 1 });
  K.coarse(() => { st(C.leaf, M.LEAF, .1); K.latheN(x, y + .27 * s, z, [[.1 * s, 0], [.30 * s, .20 * s], [.2 * s, .42 * s], [0, .5 * s]], 6); }, x, z); K.fine(() => plant(x, y + .26 * s, z, .42 * s, 46, sd), x, z);
}
function plant(x, y, z, r, n, sd, fl) {   // a bush of folded leaves on thin stems
  for (let i = 0; i < n; i++) { const a = i * 2.39996 + sd, q = (i + .5) / n, el = .25 + q * 1.1, rr = r * (.55 + .5 * h1(i, sd)), cx = x + Math.sin(a) * Math.cos(el) * rr, cz = z + Math.cos(a) * Math.cos(el) * rr, cy = y + Math.sin(el) * rr * 1.15, L = r * .34, W = L * .30, ux = Math.sin(a) * .8, uz = Math.cos(a) * .8, uy = -.25 + .7 * h1(i, 3 + sd), sx = Math.cos(a), sz = -Math.sin(a);
    st(fl && i % 5 === 0 ? fl : [C.leaf[0] * (.8 + q * .6), C.leaf[1] * (.8 + q * .5), C.leaf[2]], M.LEAF, .14); const A = [cx, cy, cz], T = [cx + ux * L, cy + uy * L, cz + uz * L], m = [cx + ux * L * .5, cy + uy * L * .5 + .02 * r, cz + uz * L * .5], l = [m[0] + sx * W, m[1] + W * .5, m[2] + sz * W], R = [m[0] - sx * W, m[1] + W * .5, m[2] - sz * W]; K.face(A, m, T, l); K.face(A, R, T, m);
    if (i % 4 === 0) { st([.24, .22, .12], M.BARK); K.tube([[x, y, z], [cx, cy, cz]], .006, .003, 3); } }
}
// hanging wash: a bamboo pole on crossed posts with robes, trousers and sheets that hang in folds
function laundry(x0, z0, x1, z1, cols) {
  const l = hyp(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, nx = uz, nz = -ux, Y = 2.03; st(C.bamboo, M.BAMBOO, .06);
  for (const p of [[x0, z0], [x1, z1]]) for (const s of [-1, 1]) K.tube([[p[0] + nx * s * .34, 0, p[1] + nz * s * .34], [p[0] - nx * s * .06, 2.22, p[1] - nz * s * .06]], .026, .02, 6);
  const sag = t => Y - .05 * Math.sin(t * PI); { const p = []; for (let i = -1; i <= 9; i++) p.push([lerp(x0, x1, i / 8), sag(clamp(i / 8, 0, 1)), lerp(z0, z1, i / 8)]); st(C.bamGreen, M.BAMBOO, .06); K.tube(p, .022, .016, 6); }
  const n = cols.length, at = (t, y, d) => [x0 + ux * t + nx * d, y, z0 + uz * t + nz * d];
  for (let k = 0; k < n; k++) {
    const c = (k + .5) / n * l, w = Math.min(l / n * .84, 1.5), kind = h1(x0 * 3 + k, z0) < .55 ? 0 : h1(k, x0) < .5 ? 1 : 2, H = kind === 0 ? 1.12 : kind === 1 ? 1.0 : 1.3, sd = k * 1.7 + x0, y = sag(c / l) + .02; st(cols[k], M.CLOTH, .05, 0, 3);
    const wob = (u, v) => (.045 * Math.sin(u * 14 + sd) + .02 * Math.sin(u * 31 + v * 4)) * (.35 + v * .9), sw = (u, v) => v * v * .8 * .5;
    if (kind === 2) { for (const s of [1, -1]) K.cloth((u, v) => at(c + (u - .5) * w, y - v * H * (s > 0 ? 1 : .8), s * (.022 + v * .05) + wob(u, v)), 14, 9, sw); }
    else if (kind === 0) { K.cloth((u, v) => at(c + (u - .5) * w * .52 * (1 + v * .35), y - v * H, .02 + wob(u, v)), 12, 10, sw); K.cloth((u, v) => at(c + (u - .5) * w * .52 * (1 + v * .35), y - v * H, -.03 + wob(u, v)), 12, 8, sw); for (const s of [-1, 1]) K.cloth((u, v) => at(c + s * (w * .25 + u * w * .27), y - .015 - v * (.34 + .08 * u) - u * .05, .012 + wob(u * .5 + s, v) * .7), 6, 5, (u, v) => v * .25); K.fine(() => { st([cols[k][0] * .45, cols[k][1] * .45, cols[k][2] * .5], M.CLOTH, 0, 0, 3); K.cloth((u, v) => at(c + (v < .5 ? .03 : .03 + (v - .5) * .24) + (u - .5) * .05, y - v * H * .98, .032 + wob(.5 + (u - .5) * .1 + (v < .5 ? .03 : .03 + (v - .5) * .24) / w * 1.6, v)), 1, 12, (u, v) => v * v * .4); }); }
    else for (const s of [-1, 1]) K.cloth((u, v) => { const a = u * TAU, r = w * .13 * (1 + .12 * Math.sin(u * 19)); return at(c + s * w * .15 * (v > .15 ? 1 + v * .3 : .9) + Math.sin(a) * r, y - .02 - v * H, Math.cos(a) * r * .32); }, 10, 8, sw);
  }
}
function scrollPic(x, y, z, w, h, sd) {   // hanging scroll: silk mount, ink hills, rollers
  st([.60, .54, .42], M.CLOTH, .04, 0, 3); bx(x, y, z, w, h, .006); st([.86, .82, .71], M.PAPER, .03); bx(x, y + h * .14, z + .004, w * .84, h * .70, .004); st(C.wood, M.WOOD); bx(x, y - .02, z + .006, w + .08, .03, .03); bx(x, y + h, z + .004, w + .04, .02, .02);
  K.fine(() => {      // ink landscape: four ranges, far to near, a pine on the bank, two lines of writing and a seal
    const x0 = x - w * .40, W = w * .80, N = 14, F = (a, b, c, d, zz) => K.face([a, b, zz], [c, b, zz], [c, d, zz], [a, d, zz]);
    for (let i = 0; i < 4; i++) { const q = 1 - i / 3, zz = z + .0085 + i * .0004, b = y + h * (.17 + q * .20), H = h * (.10 + q * .20), c = h1(i, sd), g = u => { const p = .22 + .56 * c, m = Math.max(0, 1 - Math.abs(u - p) / (.20 + .16 * h1(i * 3, sd))); return Math.pow(m, .8) * .75 + .22 * h1(Math.round(u * N), i + sd) * (.3 + m) + .06; };
      st([.30 + q * .36, .31 + q * .36, .31 + q * .33], M.PAPER, .02); for (let k = 0; k < N; k++) { const u0 = k / N, u1 = (k + 1) / N; K.face([x0 + u0 * W, b, zz], [x0 + u1 * W, b, zz], [x0 + u1 * W, b + H * g(u1), zz], [x0 + u0 * W, b + H * g(u0), zz]); } }
    st([.20, .20, .19], M.PAPER); const tx = x0 + W * (.15 + .6 * h1(sd, 9)), z2 = z + .0103; F(tx, y + h * .19, tx + w * .018, y + h * .40, z2); for (let k = 0; k < 5; k++) { const l = w * (.11 - k * .014), yy = y + h * (.29 + k * .026), s = k & 1 ? 1 : -1; F(tx + s * w * .03 - l, yy, tx + s * w * .03 + l, yy + h * .010, z2); }
    for (let c = 0; c < 2; c++) for (let k = 0; k < 5 - c; k++) { const cx = x0 + W * (.93 - c * .075), yy = y + h * (.79 - k * .036); F(cx - w * .018, yy, cx + w * .018 * h1(k, c + sd), yy + h * .007, z2); F(cx - w * .003, yy - h * .010, cx + w * .004, yy + h * .016, z2); } st([.52, .10, .06], M.PAPER); F(x0 + W * .90, y + h * .56, x0 + W * .945, y + h * .583, z2); });
}
function candle(x, y, z, s) { st([.72, .14, .08], M.PLAIN); K.lathe(x, y, z, [[.028 * s, 0], [.024 * s, .22 * s], [0, .225 * s]], 7); st([1, .72, .35], M.GLOW, 0, 255); K.setEmis(255); K.lathe(x, y + .225 * s, z, [[.0, 0], [.014 * s, .025 * s], [.008 * s, .06 * s], [0, .08 * s]], 6); K.setEmis(0); }
function roomGoods(cx, y, z, k) { table(cx, y, z + .45, .42, .80, { col: C.woodRed }); teaSet(cx, y + .80, z + .5, k * 9 | 0); scrollPic(cx, y + 1.15, z + .13, .55, 1.15, k * 9); for (const s of [-1, 1]) jar(cx + s * .85, y, z + .5, .7, C.celadon, { lid: false }); }
function rope(pts, r) { st([.52, .44, .30], M.WEAVE, .06, 1); K.tube(pts, r, r, 5); }
function drum(x, y, z, r, h, col) { st(col || C.stoneLt, M.STONE, .05, 3); K.lathe(x, y, z, [[r * .78, 0], [r * .96, h * .16], [r, h * .5], [r * .96, h * .84], [r * .78, h], [0, h + .005]], 10, { sm: 1 }); }

// rack of spears, halberds and sheathed swords facing local +Z, length L; the solid is the old plain block (h, d)
function weaponRack(L, h, d, n) {
  ghost(() => { st(C.wood, M.WOOD); bx(0, 0, 0, L, h, d); }); solo(() => {
    for (const s of [-1, 1]) { st(C.wood, M.WOOD, .05); bx(s * (L / 2 - .06), 0, 0, .09, 1.35, .09); bx(s * (L / 2 - .06), 0, 0, .13, .08, .52); } for (const y of [.28, 1.12]) { st(C.wood, M.WOOD, .05); bx(0, y, .02, L - .1, .075, .11, { bot: 1 }); }
    for (let i = 0; i < n; i++) { const x = lerp(-L / 2 + .3, L / 2 - .3, i / (n - 1)), k = i % 3, H = k === 1 ? 1.35 : 2.15 + .12 * h1(i, L), lean = .02 * (h1(i, 4) - .5); st(k === 1 ? C.lac : [.42, .28, .17], M.WOOD, .08, k === 1 ? 2 : 0);
      if (k === 1) { bx(x, .30, .10, .05, .82, .028); st(C.bronze, M.GOLD, .02, 1); bx(x, 1.12, .10, .15, .03, .04); K.tube([[x, 1.15, .10], [x, 1.33, .10]], .016, .016, 6); K.lathe(x, 1.33, .10, [[.02, 0], [.028, .02], [0, .05]], 7); }
      else { K.tube([[x, .02, .10], [x + lean, H - .28, .04]], .017, .015, 6); st([.52, .53, .54], M.IRON, .03); sub(x + lean, H - .30, .04, 0, () => { K.latheN(0, 0, 0, [[.020, 0], [.022, .05], [.014, .07]], 7); const b = k ? .055 : .028; K.latheN(0, .06, 0, [[.004, 0], [b * .8, .06], [b * .55, .16], [0, .29]], 4); if (k) K.sheet((u, v) => { const a = -.9 + u * 1.9; return [.03 + Math.cos(a) * (.05 + .06 * v), .12 + Math.sin(a) * (.06 + .05 * v), 0]; }, 8, 1, .2, .1); }); st([.52, .10, .07], M.CLOTH, .05, 0, 3); K.lathe(x + lean, H - .40, .04, [[.045, 0], [.03, .07], [.018, .11]], 8); }
    }
  });
}

// ---- paving --------------------------------------------------------------------------------------------
// one dressed slab, corners a b c d (counter-clockwise from above), top at y: worn, tilted by a hair; moss, wear 0..1
function slab(cx, cz, ux, uz, L, W, y, moss, wear, sd) {
  const g = .006 + .006 * h1(sd, 1), hx = L / 2 - g, hz = W / 2 - g, vx = -uz, vz = ux, t1 = (h1(sd, 2) - .5) * .010, t2 = (h1(sd, 3) - .5) * .010, j = i => (h1(sd, 10 + i) - .5) * .012, P = (a, b, i) => [cx + ux * (a * hx + j(i)) + vx * (b * hz + j(i + 4)), y + a * t1 + b * t2, cz + uz * (a * hx + j(i)) + vz * (b * hz + j(i + 4))], q = [P(-1, 1, 0), P(1, 1, 1), P(1, -1, 2), P(-1, -1, 3)], tone = .50 + .10 * h1(sd, 5);
  st([tone, tone * (.985 + .02 * h1(sd, 6)), tone * (.93 + .06 * h1(sd, 7))], M.PAVE, 0, moss * 255, wear * 255); K.seed(); K.setExt(2 * hx, 2 * hz); K.face(q[0], q[1], q[2], q[3], 0, 0, 2 * hx, 2 * hz); K.setExt(0, 0);
  for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; K.face([a[0], y - .10, a[2]], [b[0], y - .10, b[2]], b, a, undefined, 0, 0, 0, .30, .75); }
}
TK.parts = { C, h1, solo, ghost, limeFace, frontWall, coping, zuotou, leaf, window: window_, room, roomGoods, doorPair, door, couplet, shutters, balusters, bracket, ring, jar, crock, basket, heap, sack, stool, table, teaSet, flowerPot, plant, laundry, scrollPic, candle, rope, drum, slab, weaponRack };
