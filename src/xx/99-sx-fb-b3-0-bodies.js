// 99-sx-fb-b3-0-bodies.js — 〈汴河水寨・冬衣〉三位大的與一個後生的身子：二當家 'szEr'（精瘦、深青短打、兩支分水刺）、頭目 'szTou'（黑熊皮背心、砍山刀）、
//   黑蛟 'szJiao'（寒潭蛟的骨架換黑鱗紅縫）、搭在台邊的那一截尾巴 'szTail'、抱著小棉鞋蹲著的後生 'szLad'。全部程式畫。打法在 -2（兩個人）、-3（黑蛟）。
//   人身用魔宗人物的零件（99-rz-mz-a0-kit）但各自配衣服；登記名字只有自己用。說明：docs/modules/fuben-shuizhai.md「首領與河上」
const XX = window.XX, KIT = XX && XX.mobKit, F = XX && XX.mz && XX.mz.folk; if (!KIT || !F || !F.register || !KIT.defs.serpent || !XX.fuben) return;
const H = F.kit, M = H.M, C = H.C, { sst, clamp, norm3 } = KIT.math, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, lerp = (a, b, t) => a + (b - a) * t;

const TEAL = [.11, .27, .28], TEAL2 = [.055, .12, .14], BRN = [.34, .21, .12], BRN2 = [.17, .11, .07], FUR = [.075, .058, .048], FUR2 = [.30, .21, .14];

// ---- 二當家：瘦長、頭布、敞著領，腰上一捲纜繩；兩支細長的分水刺 ----
F.bodies.szEr = { P: { sex: 'm', face: 'm3', skin: 'tan', sh: .96, wd: .88, skirt: .40, dual: 1, scar: 1, stub: 1, seed: 131, tip: [.42], neckK: 1.05, eye: { open: .72 } }, style: 'twin', scale: 1.05, tris: [2900, 900, 130], make: function* (b, P) {
  H.bones(b, P, { hair: 1, sash: 1 }); yield* H.legs(b, P, { c: TEAL2, wrap: C.linen2 }); H.hands(b, P, {}); yield* H.head(b, P); yield* H.hair(b, P, { k: [0, .80, -.60], tail: .34, tie: C.ink, lock: 1.0, side: .7 }); yield* H.mask(b, P, 'band', { c: C.red2 });
  yield* H.robe(b, P, { c: TEAL, c2: TEAL2, trim: C.black, inner: C.linen2, tw: .05 }); yield* H.sleeve(b, P, 'tight', { c: TEAL, c2: TEAL2, wrap: C.linen2, k: .92 }); yield* H.skirt(b, P, { c: TEAL2, c2: C.black2, trim: C.ink, len: .40, tear: .22 }); yield* H.belt(b, P, { c: C.red2, rope: 1, sash: 1, trim: C.red2, buckle: 0 });
  // 胸前斜纏的一捲纜繩
  { const S = H.torso(P); for (const d of [0, .028]) b.pole('chest', KIT.arm.arc(20, t => { const a = t * TAU; return S(a, 1.20 + .17 * sin(a + .5) + d, .026); }), [.011, .011], { mode: 'rope', col: [.52, .41, .24], col2: [.30, .22, .12], sides: 6, seg: 24, lod: 1 }); } yield;
  for (const [n, s] of [['wp', -1], ['wq', 1]]) yield* H.sabre(b, P, n, s, { len: .52, w: v => .013 * (1 - v * .85) + .004, cur: 0, ring: 1, grip: .085 });
} };
// ---- 頭目：寬肩、滿臉鬍、黑熊皮背心（毛一撮一撮）、露兩條膀子、一把砍山刀 ----
F.bodies.szTou = { P: { sex: 'm', face: 'm2', skin: 'tan', sh: 1.34, wd: 1.34, skirt: .52, seed: 132, stub: 1, heavy: 1, neckK: 1.3, tip: [1.02], eye: { open: .78 } }, style: 'great', scale: 1.0, tris: [3000, 900, 130], make: function* (b, P) {
  H.bones(b, P, { hair: 1, sash: 1 }); yield* H.legs(b, P, { c: BRN2, greave: 1, cuff: C.leather2 }); H.hands(b, P, {}); yield* H.head(b, P); yield* H.hair(b, P, { k: [0, .82, -.52], bun: .040, tie: C.red2, lock: 1.4, side: 1.1 }); yield* H.beard(b, P, .14, 1);
  yield* H.robe(b, P, { c: C.linen2, c2: C.ash2, trim: BRN2, inner: C.linen2, tw: .045 }); yield* H.sleeve(b, P, 'none', { k: 1.34 }); yield* H.skirt(b, P, { c: BRN, c2: BRN2, trim: C.black, len: .52, tear: .2 }); yield* H.belt(b, P, { c: C.red2, trim: C.iron, sash: 1, buckle: 1 });
  // 熊皮背心：貼著身子的一層粗毛皮，敞著前襟；毛領與肩上的毛一撮一撮翹著
  { const S = H.torso(P); for (const s of [1, -1]) b.surf(14, 10, (u, v) => { const a = s * lerp(.50, PI, u), y = lerp(1.50, 1.02, v), bump = .006 * sin(u * 61 + v * 23) * sin(u * 17 + v * 53); return S(a, y, .020 + bump + .006 * v); }, M.cloth(FUR, FUR2, { trans: 0, mode: 'weave', rough: .95, bw: (u, v) => H.spine(lerp(1.50, 1.02, v)), uv: (u, v) => [u * 2.4, v * 1.8], t: (u, v) => .6 * KIT.math.noise3(u * 22, v * 18, 7) })); yield;
    for (let i = 0; i < 150; i++) { const q = i * .618 % 1, r = i * .7548 % 1, a = (i & 1 ? 1 : -1) * lerp(.52, PI, q), y = r < .62 ? 1.40 + .14 * r : 1.06 + .34 * (r - .62) * 2.6, p = S(a, y, .026), o = S(a, y, .075 + .022 * (i * .31 % 1)); b.spike(y > 1.36 ? 'chest' : 'waist', p, [o[0], o[1] - (r < .62 ? .012 : .045), o[2]], r < .62 ? .014 : .010, { mode: 'hair', col: i % 5 ? FUR : FUR2, col2: FUR2, rough: .8, seg: 3, sides: 4, lod: i % 3 ? 0 : 1 }); } yield; }
  b.mirror(() => { b.ball('arm', [P.J.arm[0] + .012, P.J.arm[1] + .030, P.J.arm[2]], [.100, .075, .095], M.cloth(FUR, FUR2, { seg: 9, rough: .95, trans: 0 })); for (let i = 0; i < 24; i++) { const a = i * 2.4, q = (i + .5) / 24, J = P.J.arm, d = [sin(a) * Math.sqrt(q), 1 - q * .9, cos(a) * Math.sqrt(q)], p = [J[0] + .012 + d[0] * .095, J[1] + .030 + d[1] * .072, J[2] + d[2] * .09]; b.spike('arm', p, [p[0] + d[0] * .05 + .012, p[1] + d[1] * .03 - .022, p[2] + d[2] * .05], .014, { mode: 'hair', col: i % 4 ? FUR : FUR2, col2: FUR2, rough: .8, seg: 3, sides: 4, lod: i % 2 ? 0 : 1 }); } }); yield;
  yield* H.sabre(b, P, 'wp', -1, { len: .98, w: v => .052 + .048 * sst(.30, .78, v) - .085 * sst(.84, 1.02, v), cur: .045, ring: 1, grip: .17 });
} };
// ---- 後生：斷了炊才上寨的鄉下人。舊麻衣、亂頭髮、手裡沒有兵器 ----
F.bodies.szLad = { P: { sex: 'm', face: 'm4', skin: 'tan', sh: .94, wd: .92, skirt: .46, seed: 133, tip: [], eye: { open: .9 } }, style: 'guard', scale: .99, tris: [2400, 700, 110], make: function* (b, P) {
  H.bones(b, P, { hair: 1 }); yield* H.legs(b, P, { c: C.ash2, wrap: C.linen2 }); H.hands(b, P, {}); yield* H.head(b, P); yield* H.hair(b, P, { k: [0, .74, -.66], bun: .022, tie: C.linen2, lock: 1.6, side: 1.1 }); yield* H.robe(b, P, { c: C.linen, c2: C.linen2, trim: C.ash, inner: C.linen2 }); yield* H.sleeve(b, P, 'roll', { c: C.linen, c2: C.linen2, trim: C.ash }); yield* H.skirt(b, P, { c: C.linen2, c2: C.ash2, trim: C.ash, len: .46, tear: .2 }); yield* H.belt(b, P, { c: C.ash2, rope: 1, buckle: 0 });
  // 懷裡抱著一件小棉襖（紅布面、領口一圈本色裡子），兩隻小袖子垂下來
  { const RED = [.66, .13, .09], RED2 = [.36, .06, .05], coat = M.cloth(RED, RED2, { sides: 12, trans: 0, rough: .95 });
    b.ell('chest', [0, 1.10, .225], [.125, .135, .052], { res: .012, tag: 'coat' });
    b.ball('chest', [0, 1.09, .235], [.118, .128, .050], coat);
    for (const s of [1, -1]) b.pole('chest', [[s * .09, 1.17, .235], [s * .17, 1.09, .25], [s * .19, .97, .255]], [.040, .034], Object.assign({ sides: 10, seg: 8 }, coat));
    b.pole('chest', [[-.05, 1.205, .265], [0, 1.175, .29], [.05, 1.205, .265]], [.016, .016], M.cloth([.80, .74, .60], null, { sides: 8, trans: 0 })); } yield;
  // 臂彎裡一隻小棉鞋（靛青布面、白底）
  b.ell('chest', [-.03, 1.13, .20], [.050, .030, .075], { res: .012, tag: 'shoe' });
  b.lathe('chest', [-.03, 1.118, .20], [[.02, 0], [.048, .002], [.050, .014], [.04, .020]], M.cloth([.60, .56, .46], null, { sides: 12, trans: 0 })); yield;
} };
for (const n of ['szEr', 'szTou', 'szLad']) { F.register(n); KIT.defs[n].glow = [1, .48, .20, n === 'szLad' ? 0 : .5]; }
// 蹲著：屁股放低、背弓著、頭垂下（他不打人，也打不到）
{ const base = KIT.defs.szLad.pose; KIT.defs.szLad.pose = function (r, A, e) { const B = r.B; r.mov(B.hips, 0, -.44, -.08); r.rot(B.waist, .24, 0, 0); r.rot(B.chest, .20, 0, 0); r.rot(B.head, .12 + .05 * sin(A.t * .9), .10 * sin(A.t * .37), 0); base(r, A, e); r.rot(B.thighL, -1.45, 0, -.08); r.rot(B.shinL, 1.55, 0, 0); r.rot(B.thighR, -.05, 0, .08); r.rot(B.shinR, 1.75, 0, 0); r.rot(B.armL, -.55, 0, .12); r.rot(B.armR, -.55, 0, -.12); r.rot(B.foreL, -1.15, 0, .35); r.rot(B.foreR, -1.15, 0, -.35); }; }
// 打倒以後：先跪下去抱著頭縮一會兒，再歪倒（打暈，不是沒命）
for (const n of ['szEr', 'szTou']) { const base = KIT.defs[n].pose; KIT.defs[n].pose = function (r, A, e) { const d = A.die; if (d > 0) A.die = d < .5 ? min(d, .085) : lerp(.085, 1, sst(.5, 1, d)); base(r, A, e); A.die = d; if (d > 0 && d < .7) { const B = r.B, k = sst(0, .14, d) * (1 - sst(.5, .7, d)); r.mov(B.hips, 0, -.20 * k, -.04 * k); r.rot(B.chest, .42 * k, 0, 0); r.rot(B.head, .46 * k, 0, 0); r.rot(B.armL, -2.1 * k, 0, -.25 * k); r.rot(B.armR, -2.1 * k, 0, .25 * k); r.rot(B.foreL, -1.7 * k, 0, -.3 * k); r.rot(B.foreR, -1.7 * k, 0, .3 * k); } }; }

// ===============================================================================================================
// 黑蛟：寒潭蛟的身子（同一套骨頭與姿勢），鱗是黑的、肚皮暗紅、鱗縫裡透血光，背上多一排黑刺
// ===============================================================================================================
const SD = KIT.defs.serpent, JN = 22, JS = .25, JY = .30, RED = [1, .10, .04];
const BL = { back: [.030, .028, .036], side: [.072, .060, .072], glint: [.20, .15, .19], belly: [.30, .135, .115], eye: { iris: [1, .12, .05] } };
const spine = (i) => i < 0 ? 'head' : 's' + min(JN - 1, i);
function jiaoBody(b) {
  // 寒潭蛟的角、鰭、鬚是青白的：借牠的骨架時，硬件一律換成焦黑帶紅（牙齒照舊）
  const keep = {}, dk = (o, col, col2) => o && o.col && o.col[0] < .7 ? Object.assign({}, o, { col, col2 }) : o;
  for (const n of ['spike', 'web', 'rod', 'lidEye']) keep[n] = b[n];
  b.spike = function (bn, a, c, r, o) { return keep.spike.call(this, bn, a, c, r, dk(o, [.06, .045, .05], [.34, .11, .08])); };
  b.web = function (ba, ea, bb, eb, o) { return keep.web.call(this, ba, ea, bb, eb, dk(o, [.07, .025, .03], [.50, .09, .05])); };
  b.rod = function (bn, pts, rr, o) { return keep.rod.call(this, bn, pts, rr, dk(o, [.08, .035, .04], [.56, .13, .07])); };
  b.lidEye = function (bn, c, r, iris, o) { return keep.lidEye.call(this, bn, c, r, [1, .14, .06], Object.assign({}, o, { iris: [1, .25, .08], sclera: [.20, .02, .02], glow: .7, lidCol: [.05, .03, .035] })); };
  try { SD.body(b); } finally { for (const n in keep) b[n] = keep[n]; }
  const ember = o => Object.assign({ mode: 'ember', col: RED, em: .85, ao: false, lod: 2 }, o), horn = { mode: 'bone', col: [.06, .05, .055], col2: [.34, .10, .07], rough: .3, sides: 6, lod: 1, seg: 6 };
  for (let i = 1; i < JN - 2; i++) { const z = -i * JS - .10, r = .215 * (1 - Math.pow(i / JN, 2.2) * .8);
    b.spike(spine(i), [0, JY + r * .8, z], [0, JY + r * 1.62 + .05 * (i % 2), z - .17], .030 * (1 - i / JN * .55), horn);      // 背刺
    if (i % 2) b.mirror(() => b.spike(spine(i), [r * .83, JY + r * .30, z], [r * .99, JY + r * .10, z - .13], .011, ember({ seg: 3, sides: 4, lod: 1 }))); }      // 鱗縫裡的紅
  b.mirror(() => { b.spike('head', [.085, .40, .02], [.17, .60, -.30], .030, horn); b.spike('head', [.13, .31, .06], [.30, .30, -.14], .022, horn); b.ball('head', [.093, .374, .262], [.014, .012, .012], ember({ seg: 5, em: 1 })); });
}
function jiaoCoat(v, V) { SD.coat(v, V); const n = v.fbm(3.4, 17, 3); if (abs(n - .5) < .022 && v.ny > -.55 && v.w('trunk') > .4) { v.mix([.62, .06, .02], .85); v.em = .35; } v.rough = min(v.rough, .30); }
KIT.register('szJiao', { tris: [18000, 5000, 1300], noFur: true, mode: 'scale', wet: .8, relief: 1.1, aoR: .10, resK: 1.4, lazy: true, onCall: true, body: jiaoBody, coat: jiaoCoat, variants: { '': BL, sz_jiao: BL }, glow: [1, .12, .05, .9],
  pose(r, A, e) { const lie = e.szLie || 0; if (lie > .01 && !(A.die > 0)) {
    // 擱在台上：抬起來的那截脖子放平，頭貼著板子
    const AN = KIT.anim, s0 = AN.serpent; AN.serpent = (rr, aa, ee, g) => { const th = g.th; g.th = (i, u) => th(i, u) * (1 - .88 * lie) - .05 * lie; try { return s0(rr, aa, ee, g); } finally { g.th = th; } }; const ak = A.ak, pl = A.pull, ht = A.hit; A.ak = 'bite'; A.pull = 1; A.hit = .55 + .45 * lie; try { SD.pose(r, A, e); } finally { AN.serpent = s0; } A.ak = ak; A.pull = pl; A.hit = ht; const B = r.B; r.rot(B.head, .14 * lie, 0, .04 * sin(A.t * 3) * lie); r.rot(B.jaw, .30 * lie + .05 * sin(A.t * 5) * lie, 0, 0); } else SD.pose(r, A, e); } });

// ===============================================================================================================
// 搭在台邊的一截尾巴：五節，末梢一面尾鰭；慢慢擺
// ===============================================================================================================
KIT.register('szTail', { tris: [1800, 700, 200], noFur: true, mode: 'scale', wet: .8, lazy: true, onCall: true, variants: { '': {} }, glow: [1, .12, .05, .6],
  body(b) {
    const P = [[0, -.5, -.9], [0, .12, -.55], [0, .42, -.10], [0, .40, .42], [0, .20, .90], [0, .08, 1.25]];
    for (let i = 0; i < 6; i++) b.bone('t' + i, i ? 't' + (i - 1) : null, P[i], { flow: [0, 0, 1] });
    b.tube(['t0', 't1', 't2', 't3', 't4', 't5'], P, [.36, .31, .25, .18, .11, .04], { seg: 20, k: .02, res: .03, uv: [18, 20] });
    const horn = { mode: 'bone', col: [.06, .05, .055], col2: [.34, .10, .07], rough: .3, sides: 6, lod: 1, seg: 5 };
    for (let i = 1; i < 5; i++) b.spike('t' + i, [0, P[i][1] + .2 - i * .025, P[i][2]], [0, P[i][1] + .52 - i * .07, P[i][2] - .22], .045, horn);
    b.mirror(() => b.web('t4', [[0, .22, .86], [0, .14, 1.05], [0, .07, 1.25]], 't5', [[.40, .34, 1.02], [.52, .10, 1.46], [.10, .03, 1.76]], { ribs: 7, scallop: .3, nu: 18, nv: 5, col: [.07, .04, .05], col2: [.46, .12, .08], trans: .45, lod: 2 }));
  },
  coat(v) { v.mode = 'scale'; v.rough = .3; v.base([.035, .030, .040]).mix([.11, .075, .085], sst(.3, -.6, v.ny)); if (abs(v.fbm(3.4, 17, 3) - .5) < .03) { v.mix([.62, .06, .02], .8); v.em = .35; } },
  pose(r, A, e) { const B = r.B, t = A.t; for (let i = 1; i < 6; i++) { const b = B['t' + i]; r.rot(b, .07 * sin(t * 2.1 - i * .8), .13 * sin(t * 1.5 - i * .7), 0); } } });
