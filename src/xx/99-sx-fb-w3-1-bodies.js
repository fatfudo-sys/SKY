// 99-sx-fb-w3-1-bodies.js — 萬骨洞三位首領裡有身體的兩位：骨面雙使（'wbWhip' 執鞭、'wbHammer' 扛鎚）與萬骨血傀（'wbTitan'）。
//   雙使用魔宗人物的零件（99-rz-mz-a0-kit）：灰袍、白骨面、肩上的骨刺。鞭子有 22 節自己的骨頭，平時垂在腳邊，出手時一節一節甩直。
//   血傀是祭壇自己站起來：骨白色的方石一塊一塊嵌成，沒有血肉；胸口空著，裡面有光；胸前一圈六根鐵釘；背後立著七片石碑；兩邊膝上各一面石盤（打碎它，他就跪下）。
//   姿勢只看招式的進度與這幾個欄位：e.rise 0…1 站起來、e.kn 0…1 跪、e.kL / e.kR 膝盤碎了沒。說明：docs/modules/fuben-boss.md
const XX = window.XX, KIT = XX && XX.mobKit, F = XX && XX.mz && XX.mz.folk; if (!KIT || !KIT.arm || !KIT.defs.golem || !F || !F.register || !XX.fuben) return;
const { sst, clamp, norm3 } = KIT.math, { add3 } = KIT.vec, { reg, lerp } = KIT.sp, { arc } = KIT.arm, H = F.kit, M = H.M, C = H.C, GOL = KIT.defs.golem;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot;
const BONE = [.80, .735, .60], BONE2 = [.45, .37, .27], GREY = [.255, .250, .262], GREY2 = [.125, .122, .140], PALE = [.60, .58, .54], COLD = [.38, 1, .74], BLACK = [.105, .100, .110];
const bone = o => M.bone(Object.assign({ col: [.84, .79, .68], col2: [.50, .44, .36], lod: 2 }, o)), iron = o => M.iron(Object.assign({ col: BLACK, col2: [.30, .29, .30], lod: 2 }, o));

// ===============================================================================================================
// 雙使共用：肩上的骨刺、胸前的骨條、腰間一串骨牌
// ===============================================================================================================
const spurs = function* (b, P, k, n) { b.mirror(() => { const J = P.J.arm; for (let i = 0; i < n; i++) { const q = i / max(1, n - 1), a = lerp(-.5, .9, q), l = (.19 - .05 * q) * k; b.pole('arm', [[J[0] + .010, J[1] + .035, J[2] + .06 - .10 * q], [J[0] + .070 * k, J[1] + .085 + l * .35, J[2] + .07 - .13 * q], [J[0] + .045 * k + a * .02, J[1] + .06 + l, J[2] + .05 - .18 * q]], [.022 * k, .017 * k, .002], bone({ sides: 7, seg: 7 })); }
  b.lathe('arm', [J[0] + .018, J[1] + .030, J[2] + .004], [[.092 * k, -.055], [.098 * k, -.030], [.088 * k, .012], [.060 * k, .046], [.022 * k, .060], [0, .062]], bone({ rot: [0, 0, -.55], sides: 14, col: BONE2.map(x => x * 1.25) })); }); yield; };
const ribs = function* (b, P, n, w) { const S = H.torso(P); b.mirror(() => { for (let i = 0; i < n; i++) { const y = 1.385 - i * .052, L = 1.36 - .10 * i; b.pole(y > 1.24 ? 'chest' : 'waist', arc(7, t => { const a = .16 + t * L; return S(a, y - .050 * t * t - .012 * i * t, .020 + .010 * sin(t * PI)); }), [w * .8, w, w * .9, w * .4], bone({ sides: 6, seg: 9, lod: i % 2 ? 1 : 2 })); } }); b.pole('chest', [S(0, 1.41, .030), S(0, 1.30, .036), S(0, 1.17, .034)], [w * 1.1, w * 1.5, w * .7], bone({ sides: 6, seg: 6 })); yield; };
const tags = function* (b, P, side) { for (let i = 0; i < 4; i++) { const x = side * (.085 + .036 * i), z = .150 - .030 * i, l = .11 + .05 * abs(sin(i * 2.3)); b.surf(1, 4, (u, v) => [x + (u - .5) * .026 * (1 - .3 * v), 1.00 - v * l, z + .012 * v], bone({ bone: side > 0 ? 'kl0' : 'kr0', t: () => .25, uv: (u, v) => [u * .03, v * l], trans: 0, tip: 0, lod: 1 })); } yield; };

// ---- 執鞭：瘦、高、長髮、半張臉的白骨面 ----
const NW = 22, SEG = .245; KIT.wbWhip = { n: NW, seg: SEG };
F.bodies.wbWhip = { P: { sex: 'm', face: 'm3', skin: 'pale', sh: .98, wd: .90, skirt: .86, long: 1, seed: 61, tip: [], noEar: 1, eye: { em: .5 } }, style: 'dao', scale: 1.13, tris: [2600, 760, 110], make: function* (b, P) {
  H.bones(b, P, { hair: 1, sash: 1, sleeve: 1 }); yield* H.legs(b, P, { c: C.black }); H.hands(b, P, { glove: 1 }); yield* H.head(b, P); yield* H.hair(b, P, { k: [0, .86, -.50], bun: .034, pin: 1, tie: GREY2, fall: .62, wide: 2.6, lock: 2.0 }); yield* H.mask(b, P, 'full', { c: [.86, .81, .70], c2: [.10, .10, .11] });
  yield* H.robe(b, P, { c: GREY, c2: GREY2, trim: PALE, inner: C.black, edge: BONE2 }); yield* H.sleeve(b, P, 'wide', { c: GREY, c2: GREY2, trim: PALE, wide: .15 }); yield* H.skirt(b, P, { c: GREY, c2: GREY2, trim: PALE, len: .86, tear: .16, hemW: .05 }); yield* H.belt(b, P, { c: C.black, trim: PALE, sash: 1, buckle: 0 }); yield* ribs(b, P, 3, .010); yield* spurs(b, P, 1.05, 2); yield* tags(b, P, -1);
  const g = H.G0(P, -1); H.shaft(b, P, 'wp', -.10, .16, .017, { mode: 'lacquer', col: BLACK, col2: BONE2 }); b.lathe('wp', [g[0], g[1], g[2] + .15], [[.016, -.02], [.034, 0], [.030, .020], [.018, .035]], bone({ rot: [PI / 2, 0, 0], sides: 9 })); yield;
  for (let i = 0; i < NW; i++) b.bone('w' + i, null, [1.4, .2, .4 + i * SEG], { flow: [0, 0, 1] });
  for (let i = 0; i < NW; i++) { const q = i / (NW - 1), r = lerp(.032, .013, q), z = .4 + i * SEG, h = SEG * .56, n = 'w' + i; b.pole(n, [[1.4, .2, z - h], [1.4, .2, z], [1.4, .2, z + h]], [r, r * 1.08, r * .96], { mode: 'lacquer', col: [.16, .155, .165], col2: [.40, .36, .30], rough: .45, trans: 0, sides: 6, seg: 3, lod: 2 });
    b.lathe(n, [1.4, .2, z], [[r * 1.02, -.035], [r * 1.95, -.012], [r * 1.95, .012], [r * 1.02, .035]], i % 3 === 1 ? { mode: 'ember', col: COLD, em: .55, ao: false, trans: 0, lod: 2, rot: [PI / 2, 0, 0], sides: 7 } : bone({ rot: [PI / 2, 0, 0], sides: 7, lod: i % 3 ? 1 : 2 })); if (i % 6 === 5) yield; }
  b.spike('w' + (NW - 1), [1.4, .2, .4 + (NW - 1) * SEG + SEG * .4], [1.4, .2, .4 + (NW - 1) * SEG + SEG * 1.25], .030, bone({ seg: 3, sides: 5 })); yield;
} };
// ---- 扛鎚：寬肩、綁髮、整張骨面；黑鐵的大鎚，鎚身嵌著一條一條的骨紋 ----
F.bodies.wbHammer = { P: { sex: 'm', face: 'm2', skin: 'tan', sh: 1.34, wd: 1.30, skirt: .66, seed: 62, stub: 1, heavy: 1, tip: [1.02], neckK: 1.2 }, style: 'great', scale: 1.24, tris: [2600, 760, 110], make: function* (b, P) {
  H.bones(b, P, { hair: 1, sash: 1 }); yield* H.legs(b, P, { c: GREY2, greave: 1, cuff: PALE }); H.hands(b, P, { glove: 1 }); yield* H.head(b, P); yield* H.hair(b, P, { k: [0, .90, -.42], bun: .046, pin: 1, tie: PALE, lock: .8 }); yield* H.beard(b, P, .10, 1); yield* H.mask(b, P, 'full', { c: [.78, .71, .57], c2: [.12, .11, .10] });
  b.mirror(() => b.pole('head', [[.066, 1.715, .070], [.120, 1.785, .062], [.128, 1.885, .020]], [.017, .013, .002], bone({ sides: 7, seg: 8 }))); yield;
  yield* H.robe(b, P, { c: GREY, c2: GREY2, trim: PALE, inner: C.linen2, edge: BONE2 }); yield* H.sleeve(b, P, 'roll', { c: GREY, c2: GREY2, trim: PALE, k: 1.2 }); yield* ribs(b, P, 5, .017); yield* spurs(b, P, 1.45, 3); yield* H.skirt(b, P, { c: GREY, c2: GREY2, trim: PALE, len: .66, tear: .18 }); yield* H.belt(b, P, { m: M.leather(), trim: PALE, sash: 1, buckle: 0 }); yield* tags(b, P, 1);
  const g = H.G0(P, -1), z0 = g[2] + .92, I = iron({ metal: .75, rough: .42 }); H.shaft(b, P, 'wp', -.34, .96, .021, { mode: 'timber', col: [.16, .12, .10] }); H.wraps(b, P, 'wp', [-.18, -.02, .12], .026, PALE); yield;
  b.lathe('wp', [g[0], g[1], z0], [[0, -.300], [.120, -.296], [.166, -.262], [.170, -.215], [.142, -.190], [.138, .190], [.170, .215], [.166, .262], [.120, .296], [0, .300]], Object.assign({}, I, { sides: 16 })); yield;
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.pole('wp', [[g[0] + cos(a) * .150, g[1] - .200, z0 + sin(a) * .150], [g[0] + cos(a + .22) * .172, g[1], z0 + sin(a + .22) * .172], [g[0] + cos(a) * .150, g[1] + .200, z0 + sin(a) * .150]], [.010, .021, .010], bone({ sides: 6, seg: 6, lod: i % 2 ? 1 : 2 })); } yield;
  for (const s of [-1, 1]) { b.lathe('wp', [g[0], g[1] + s * .301, z0], [[0, .012], [.052, .010], [.060, 0]], { mode: 'ember', col: COLD, em: .5, ao: false, trans: 0, lod: 1, sides: 10, rot: [s < 0 ? PI : 0, 0, 0] }); } b.spike('wp', [g[0], g[1], z0 + .13], [g[0], g[1], z0 + .32], .052, bone({ seg: 3, sides: 6 })); yield;
} };
for (const n of ['wbWhip', 'wbHammer']) { F.register(n); KIT.defs[n].glow = [...COLD, .9]; }

// 鎚子卡在地裡：身子壓著鎚柄，一下一下往上拔
{ const base = KIT.defs.wbHammer.pose; KIT.defs.wbHammer.pose = function (r, A, e) { const s = e && e.stuckT > .45; if (!s) return base(r, A, e); const h = A.hit, B = r.B, u = max(0, sin(A.t * 7.85)) ** 2; A.hit = .97 - .10 * u; base(r, A, e); A.hit = h; r.mov(B.hips, 0, -.05 + .05 * u, -.05 * u); r.rot(B.waist, .10 - .12 * u, 0, .03 * sin(A.t * 7.85)); r.rot(B.head, -.10 * u, 0, 0); }; }
// ================= 鞭子的走法 =================
const Q = []; for (let i = 0; i < 40; i++) Q.push([0, 0, 0]); let nq = 0; const put = (x, y, z) => { const p = Q[nq++]; p[0] = x; p[1] = y; p[2] = z; };
{ const base = KIT.defs.wbWhip.pose; KIT.defs.wbWhip.pose = function (r, A, e) {
  base(r, A, e); const B = r.B, s = r.st, k = s.fs || e.sc || 1, w = B.wp * 3, o = B.wp * 9, dx = r.R[o + 2], dy = r.R[o + 5], dz = r.R[o + 8], t = A.t, st = e.state, id = e.cur && e.cur.id, d = A.die;
  // 鞭根：握把前端（wp 骨的靜止位置就在手心）
  const hx = r.P[w] + dx * .20, hy = r.P[w + 1] + dy * .20, hz = r.P[w + 2] + dz * .20, fl = r.floor(hx, hz) + .035; nq = 0; put(hx, hy, hz);
  const rest = u => { const sw = sin(t * 1.3) * .10; for (let i = 1; i <= 16; i++) { const q = i / 16, g = sst(0, .28, q), a = 2.6 + q * 5.6; put(hx + lerp(dx * .25 * sin(q * PI * 3), -.10 + cos(a) * .55 * q + sw * q, g) * u, max(fl, lerp(hy, fl, g) + .10 * sin(q * 9 + t * 1.7) * (1 - q) * (1 - g)), hz + lerp(.12 * q, sin(a) * .55 * q - .20 - clamp(s.vz * .22, -.5, 1.2) * q * 2, g) * u); } };
  if (id === 'ring' && !(d > 0)) {
    const L = 7.2 / k; if (st === 'windup') { const u = sst(.05, .35, A.wp), a0 = t * (5 + 5 * A.wp), R = lerp(.5, 1.5, u); for (let i = 1; i <= 16; i++) { const q = i / 16, a = a0 - q * 7; put(hx * (1 - q * u) + sin(a) * R * q * u, lerp(hy - q * (hy - fl) * (1 - u), hy + .55 + .25 * sin(a0 * .7 + q * 4), u * sst(0, .3, q)), hz * (1 - q * u) + cos(a) * R * q * u); } }
    else { const p = st === 'strike' ? clamp(e.stT / (e.actDur || .6), 0, 1) : 1, back = st === 'recover' ? sst(.05, .7, clamp(e.stT / (e.recDur || 1), 0, 1)) : 0, a0 = -1.2 + p * 7.6, LL = lerp(L * sst(-.25, .22, p), 1.2, back); for (let i = 1; i <= 16; i++) { const q = i / 16, a = a0 - q * 1.15; put(lerp(hx, sin(a) * LL * q, min(1, q * 2.5)), lerp(lerp(hy, .62, sst(0, .4, q)), fl, back), lerp(hz, cos(a) * LL * q, min(1, q * 2.5))); } }
  } else if (id === 'lash' && !(d > 0)) {
    const L = 7.6 / k; if (st === 'windup') { const u = sst(.05, .5, A.wp); for (let i = 1; i <= 16; i++) { const q = i / 16, a = lerp(-1.2, 1.5, u) + q * 1.8 * u; put(hx + .16 * sin(q * 6 + t * 4) * q, max(fl, lerp(hy - q * 1.0, hy + sin(a) * 1.5 * q + .2, u)), hz - q * lerp(.6, 2.6, u) * abs(cos(a * .5))); } }
    else { const p = st === 'strike' ? clamp(e.stT / (e.actDur || .2), 0, 1) : 1, back = st === 'recover' ? sst(.15, .8, clamp(e.stT / (e.recDur || 1), 0, 1)) : 0, LL = lerp(L * sst(-.1, .7, p), .8, back); for (let i = 1; i <= 16; i++) { const q = i / 16; put(lerp(hx, 0, q) + .10 * sin(q * 9 - p * 6) * q, max(fl, lerp(lerp(hy, .55, q) + sin(q * PI) * .9 * (1 - p), fl, back * sst(0, .3, q))), hz + LL * q); } }
  } else rest(1);
  let tot = 0; for (let j = 1; j < nq; j++) tot += hyp(Q[j][0] - Q[j - 1][0], Q[j][1] - Q[j - 1][1], Q[j][2] - Q[j - 1][2]); const step = max(tot / NW, .02), str = step / SEG; let i = 0, need = step * .5, len = 0;
  for (let j = 1; j < nq && i < NW; j++) { const p = Q[j - 1], q = Q[j], x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], l = hyp(x, y, z); if (l < 1e-5) continue; while (len + l >= need && i < NW) { const u = (need - len) / l; r.place(B['w' + i], p[0] + x * u, p[1] + y * u, p[2] + z * u, -Math.asin(clamp(y / l, -1, 1)), Math.atan2(x, z), 0); r.scl(B['w' + i], 1, 1, str); i++; need += step; } len += l; }
  for (; i < NW; i++) { const q = Q[nq - 1]; r.place(B['w' + i], q[0], q[1], q[2], 0, 0, 0); r.scl(B['w' + i], .0001); }
  s.gk = d > 0 ? 0 : max(s.gk, id === 'ring' || id === 'lash' ? 1.8 : .4);
}; }

// ===============================================================================================================
// 萬骨血傀
// ===============================================================================================================
const NF = 5; KIT.wbTitan = { stones: NF };
function titanBody(b) {
  const J = { hips: [0, 1.10, 0], chest: [0, 1.52, 0], head: [0, 2.44, .38], arm: [.98, 2.30, 0], fore: [1.30, 1.56, .04], hand: [1.36, .74, .22], thigh: [.42, 1.06, 0], shin: [.54, .62, .10], foot: [.56, .16, .02] };
  b.bone('hips', null, J.hips); b.bone('chest', 'hips', J.chest); b.bone('head', 'chest', J.head); b.bone('halo', 'chest', [0, 2.2, -.45]); b.bone('stone', null, [0, -3, 0]);
  b.mirror(() => { b.bone('arm', 'chest', J.arm); b.bone('fore', 'arm', J.fore); b.bone('hand', 'fore', J.hand); b.bone('thigh', 'hips', J.thigh); b.bone('shin', 'thigh', J.shin); b.bone('foot', 'shin', J.foot); b.bone('knee', 'shin', [.545, .64, .36]); });
  for (let i = 0; i < NF; i++) b.bone('f' + i, null, [2 + i, .5, 2]);
  const tone = ['ra', 'rb', 'rc'], R = (bn, c, r, seed, rot, o) => b.rock(bn, c, r, seed, Object.assign({ rot, k: .004, tag: tone[seed % 3], boxy: .9, n: 9, bev: min(r[0], r[1], r[2]) * .12 }, o));
  // 石縫裡的暗芯：發光的是它
  b.with({ res: .055, k: .05, tag: 'core' }, () => { b.cap('hips', [0, 1.02, 0], [0, 1.42, 0], .24, .22); b.cap('chest', [0, 1.45, -.16], [0, 2.32, -.20], .26, .34); b.cap(['chest', 'head'], [0, 2.26, 0], [0, 2.52, .30], .21, .17); b.mirror(() => { b.cap(['chest', 'arm'], [.35, 2.22, -.08], J.arm, .24, .22); b.cap(['arm', 'fore'], J.arm, J.fore, .17, .15); b.cap(['fore', 'hand'], J.fore, J.hand, .16, .14); b.cap(['hips', 'thigh'], [.2, 1.02, 0], J.shin, .19, .15); b.cap(['shin', 'foot'], J.shin, J.foot, .15, .16); }); });
  b.with({ res: .05 }, () => {
    // 胸膛是一圈拱起的石條，中間空著
    R('chest', [0, 2.50, -.10], [.62, .19, .36], 3, [.06, 0, .02]); R('chest', [0, 1.86, -.46], [.60, .62, .20], 4, [-.08, 0, 0]); R('chest', [0, 1.40, .22], [.34, .15, .22], 5, [.12, 0, 0]);
    R('hips', [0, 1.10, .02], [.40, .20, .34], 6, [0, .06, 0]); R('hips', [0, .90, .10], [.22, .16, .26], 7, [.1, 0, 0]); R('hips', [0, 1.28, -.22], [.36, .16, .20], 8);
    // 頭：一塊低低壓在肩前的石，額上一道簷
    R('head', [0, 2.56, .50], [.255, .215, .235], 9, [.10, 0, 0], { res: .036 }); R('head', [0, 2.76, .52], [.335, .085, .30], 10, [.18, 0, 0], { res: .036 }); R('head', [0, 2.35, .56], [.175, .095, .155], 11, [-.05, 0, 0], { res: .036 });
  });
  b.mirror(s => { const q = s > 0 ? 0 : 30; b.with({ res: .05 }, () => {
    for (let i = 0; i < 4; i++) R('chest', [.40 - .03 * i, 2.24 - i * .225, .30 - .035 * i], [.150, .098, .31], 12 + i + q, [0, -.72 + .04 * i, .10], { res: .04 }); R('chest', [.60, 1.98, -.10], [.17, .34, .30], 17 + q, [0, 0, .10]); R('chest', [.52, 1.56, -.05], [.16, .20, .28], 18 + q, [0, .1, .16]);
    // 肩：像壓頂的石板；上臂、前臂是一節一節的柱石
    R('arm', [1.04, 2.52, -.02], [.44, .19, .42], 19 + q, [0, .10, -.20]); R('arm', [1.02, 2.26, .02], [.29, .21, .30], 20 + q, [.05, .2, -.1]); R('arm', [1.15, 1.93, .02], [.25, .235, .26], 21 + q, [0, .3, .26]);
    R('fore', [1.31, 1.55, .05], [.255, .205, .27], 22 + q, [.05, .1, .05]); R('fore', [1.335, 1.27, .10], [.31, .195, .32], 23 + q, [.10, .35, 0]); R('fore', [1.35, .99, .15], [.36, .195, .36], 24 + q, [.14, 0, 0]);
    R('hand', [1.36, .67, .25], [.29, .21, .28], 25 + q, [.05, .1, 0]); for (let i = 0; i < 4; i++) R('hand', [1.15 + i * .145, .44, .33 + (i % 3 ? .04 : 0)], [.074, .145, .12], 26 + i + q, [.22, 0, (i - 1.5) * .05], { res: .036 }); R('hand', [1.09, .60, .44], [.085, .13, .095], 41 + q, [.4, 0, .5], { res: .036 });
    R('thigh', [.44, .92, .04], [.225, .215, .245], 42 + q, [0, .1, 0]); R('shin', [.545, .44, .08], [.235, .17, .25], 43 + q, [0, .2, 0]); R('foot', [.57, .19, .10], [.29, .165, .38], 44 + q, [0, .10, 0]); R('foot', [.46, .10, .45], [.115, .09, .14], 45 + q); R('foot', [.68, .10, .43], [.115, .09, .14], 46 + q);
  }); });
  for (let i = 0; i < NF; i++) R('f' + i, [2 + i, .5, 2], [.30 - .02 * i, .24, .27], 70 + i, [.3, .5 + i, .2], { res: .07 });
  // 骨：胸側一根一根的長肋、前臂與小腿的長骨、關節上的圓頭。石頭是舊的，骨頭是人的
  const old = o => bone(Object.assign({ col: [.60, .545, .44], col2: [.33, .28, .215], sides: 7 }, o)), kn = (bn, p, r) => { b.ball(bn, add3(p, [r * .42, 0, 0]), [r * .72, r * .8, r * .74], old({ seg: 6 })); b.ball(bn, add3(p, [-r * .42, 0, 0]), [r * .72, r * .8, r * .74], old({ seg: 6 })); };
  b.mirror(s => { for (let i = 0; i < 5; i++) { const y = 2.40 - i * .20, w = .74 - .035 * i, d = .60 - .05 * i, drop = .10 + .035 * i + (s > 0 ? .02 : 0); b.pole('chest', [[.16, y + .06, -.62], [w * .86, y + .03, -.42], [w, y - drop * .5, .02], [w * .82, y - drop, d * .72], [.30 + .02 * i, y - drop * 1.25, d]], [.036, .046, .050, .044, .024], old({ seg: 14, lod: i % 2 ? 1 : 2 })); }
    for (const [x, z, r] of [[1.10, .30, .062], [1.52, .34, .054]]) { b.pole('fore', [[x, 1.74, z - .06], [x + .02, 1.30, z + .10], [x - .01, .92, z + .16]], [r * 1.15, r * .82, r * 1.1], old({ seg: 7 })); kn('fore', [x, 1.76, z - .06], r * 1.5); kn('fore', [x - .01, .90, z + .16], r * 1.45); }
    b.pole('arm', [[1.34, 2.26, .24], [1.42, 1.98, .20], [1.40, 1.74, .16]], [.070, .052, .066], old({ seg: 6 })); kn('arm', [1.33, 2.30, .24], .10); b.pole('thigh', [[.36, 1.10, .30], [.46, .92, .34], [.54, .78, .32]], [.066, .050, .064], old({ seg: 6 })); b.pole('shin', [[.40, .56, .30], [.42, .38, .34], [.44, .20, .34]], [.056, .044, .056], old({ seg: 6 })); });
  for (let i = 0; i < 6; i++) b.ball('chest', [.02 * sin(i * 3), 1.50 + i * .17, -.70], [.105 - .006 * i, .070, .085], old({ seg: 6, lod: i % 2 ? 1 : 2 }));
  // 背後的石碑：斷的斷、歪的歪，高矮不一
  const slab = (x, y, a, w, h, i) => { const c = cos(a), s = sin(a), at = (u, v) => [x + u * c + v * s, y - u * s + v * c, -.60 - .02 * abs(i)]; const t0 = .5 + .5 * sin(i * 5.3 + 1), g = { mode: 'rock', col: BONE.map(k => k * (.50 + .12 * t0)), col2: BONE2.map(k => k * .7), rough: .95 }; b.block('halo', at(0, h * .34), [w, h * .34, .070], .022, Object.assign({ rot: [.05 * sin(i * 7), 0, -a], lod: 2 }, g)); b.block('halo', at(w * (t0 - .5) * .7, h * .80), [w * (.42 + .25 * t0), h * .20, .050], .03, Object.assign({ rot: [.10 * sin(i * 3), 0, -a + .30 * (t0 - .5)], lod: 2 }, g)); b.spike('halo', at(-w * .45, h * .62), at(-w * (.2 + .5 * t0), h * (1.0 + .16 * t0)), .055, old({ seg: 3, sides: 5 })); };
  const SL = [[-1.22, .13, .50], [-.86, .19, .92], [-.50, .12, .58], [-.13, .20, 1.12], [.30, .14, .74], [.62, .18, .44], [1.05, .15, .82]]; SL.forEach(([a, w, h], i) => slab(sin(a) * .62, 2.16 + cos(a) * .48, a, w, h, i - 3));
  b.pole('halo', arc(16, u => { const a = lerp(-1.45, 1.45, u); return [sin(a) * .93, 2.20 + cos(a) * .88, -.52]; }), [.045, .055, .045], iron({ sides: 6, seg: 16 }));
  // 眼：兩道細細的光
  b.mirror(() => { b.ell('head', [.105, 2.60, .725], [.076, .032, .055], { rot: [0, .1, .16], cut: true, k: .006, res: .018, tag: 'eye' }); b.ball('head', [.105, 2.597, .690], [.064, .024, .032], { mode: 'ember', col: [1, .74, .42], em: .95, ao: false, lod: 2, seg: 5 }); });
  // 胸口的光，與繞著它的六根鐵釘
  b.ball('chest', [0, 1.90, .06], [.235, .30, .20], { mode: 'ember', col: [1, .60, .28], em: .75, ao: false, lod: 2, seg: 8 });
  for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU, d = [sin(a), cos(a), 0], p = add3([0, 1.90, .44], [d[0] * .50, d[1] * .56, -.05 * abs(d[0])]), q = add3(p, [d[0] * .20, d[1] * .20, .30]); b.pole('chest', [add3(p, [-d[0] * .10, -d[1] * .10, -.18]), p, q], [.030, .040, .046], iron({ sides: 6, seg: 3 })); b.lathe('chest', q, [[0, .035], [.070, .030], [.098, .010], [.092, -.012], [.045, -.020]], iron({ rot: [PI / 2 - d[1] * .55, d[0] * .55, 0], sides: 8, col: [.20, .19, .20] })); }
  // 膝上的石盤：淺色，刻一圈，中間一點光
  b.mirror(() => { const k = [.545, .66, .385], o = { rot: [PI / 2 - .10, 0, 0], sides: 16 }; b.lathe('knee', k, [[.225, -.070], [.245, -.020], [.235, .035], [.190, .055], [.175, .040], [.120, .040], [.105, .060], [0, .066]], Object.assign({ mode: 'rock', col: [.90, .84, .71], col2: BONE2, rough: .85, lod: 2 }, o)); b.lathe('knee', add3(k, [0, .004, .043]), [[.172, .002], [.146, .010], [.122, .002]], Object.assign({ mode: 'ember', col: [1, .70, .36], em: .62, ao: false, lod: 2 }, o)); });
  // 腰間垂下來的舊布，和綁石頭的粗繩
  b.bone('tf0', 'hips', [0, .98, .36], { flow: [0, -1, 0] }); b.bone('tf1', 'tf0', [0, .68, .42], { flow: [0, -1, 0] }); b.drape({ bones: ['tf0', 'tf1'], c: [0, 1.06, .02], a: [-.62, .62], r0: [.44, .38], r1: [.50, .46], len: .78, folds: 2, deep: .08, nu: 8, nv: 6, seed: 9 }, { mode: 'weave', col: [.40, .37, .34], col2: [.16, .14, .14], lod: 2 });
  for (const [y, k] of [[1.17, 1], [1.27, .96]]) b.pole('hips', arc(18, u => { const a = u * TAU; return [sin(a) * .47 * k, y + .015 * sin(a * 3), cos(a) * .40 * k]; }), [.042, .042], { mode: 'rope', col: [.55, .46, .32], sides: 6, seg: 20, up: [0, 1, 0], lod: 1 });
}
function titanCoat(v) {
  const n = v.fbm(.9, 3), c = v.w('core'), a = v.ao; v.rough = .9; v.mode = 'rock';
  v.base([.500, .455, .375]).mix([.400, .358, .290], v.w('rb')).mix([.565, .525, .445], v.w('rc')).mix([.300, .262, .210], sst(.48, .74, n) * .6).mul((.50 + .54 * a) * (.72 + .28 * sst(.2, 2.6, v.y))); v.mark([.30, .27, .22], .30 * sst(.62, .80, v.fbm(2.1, 5)) + .20 * sst(.9, .2, v.y));
  v.em = clamp(max(c * .46 * sst(.50, .16, a), sst(.26, .10, a) * .30 * (1 - c)), 0, 1); if (c > .6) v.base([.13, .10, .09]);
}
const ATK = {
  punch: { chest: [-.30, .10, 0, .42, 0, 0], head: [-.12, 0, 0, .10, 0, 0], armL: [-2.75, .1, .20, -1.05, .05, .05], armR: [-2.35, -.1, -.25, -.95, -.05, -.05], foreL: [-.70, 0, 0, -.08, 0, 0], foreR: [-.80, 0, 0, -.08, 0, 0] },
  sweepL: { chest: [-.05, -.85, .06, .18, .90, -.04], hips: [0, -.28, 0, 0, .30, 0], armL: [.25, .5, 1.25, -.70, -.80, .95], foreL: [-.35, 0, 0, -.10, 0, 0], armR: [-.5, 0, -.45, .35, 0, -.55], foreR: [-.7, 0, 0, -.3, 0, 0], head: [0, .5, 0, 0, -.5, 0] },
  quake: { chest: [-.42, 0, 0, .74, 0, 0], head: [-.25, 0, 0, .05, 0, 0], armL: [-2.95, .1, .35, -.80, .15, .12], armR: [-2.95, -.1, -.35, -.80, -.15, -.12], foreL: [-.40, 0, 0, -.05, 0, 0], foreR: [-.40, 0, 0, -.05, 0, 0] },
  swat: { chest: [-.05, .45, 0, .15, -.45, 0], armR: [.45, 0, -.35, -1.25, .30, -.10], foreR: [-1.2, 0, 0, -.12, 0, 0], armL: [-.4, 0, .3, .3, 0, .3], foreL: [-.7, 0, 0, -.4, 0, 0] },
  roar: { chest: [-.45, 0, 0, 0, 0, 0], head: [-.40, 0, 0, 0, 0, 0], armL: [-.30, 0, .95, 0, 0, 0], armR: [-.30, 0, -.95, 0, 0, 0], foreL: [-.9, 0, 0, 0, 0, 0], foreR: [-.9, 0, 0, 0, 0, 0] }
}; { const a = ATK.sweepL, m = ATK.sweepR = {}, sw = { armL: 'armR', armR: 'armL', foreL: 'foreR', foreR: 'foreL' }; for (const n in a) { const q = a[n]; m[sw[n] || n] = [q[0], -q[1], -q[2], q[3], -q[4], -q[5]]; } }
function titanPose(r, A, e) {
  const B = r.B, s = r.st, t = A.t, ak = A.ak, pull = A.pull, hit = A.hit, act = max(pull, hit), d0 = A.die, rise = e.rise == null ? 1 : e.rise, K = e.kn || 0;
  A.pull = A.hit = 0; if (d0 <= 0 && rise < 1) A.die = .34 * (1 - sst(.12, .86, rise)); GOL.pose(r, A, e); A.pull = pull; A.hit = hit; const die = A.die; A.die = d0; r.scl(B.stone, .0001);
  const T = ATK[ak]; if (T && act > 0 && die <= 0) for (const n in T) { const q = T[n]; let p = pull, h = hit; if (ak === 'punch' && n.endsWith('R')) { const u = e.state === 'strike' ? clamp(e.stT / (e.actDur || .9), 0, 1) : e.state === 'recover' ? 1 : 0; h = e.state === 'recover' ? hit : sst(.55, .78, u); p = e.state === 'strike' ? 1 - h : pull; } r.rot(B[n], q[0] * p + q[3] * h, q[1] * p + q[4] * h, q[2] * p + q[5] * h); }
  if (act > 0 && die <= 0) r.mov(B.hips, 0, -(ak === 'quake' ? hit * .30 + pull * .05 : .07 * act), ak === 'quake' ? hit * .16 : 0);
  // 膝盤碎了：那一邊矮一截
  const l = (e.kL ? 1 : 0) * (1 - K), q = (e.kR ? 1 : 0) * (1 - K); if (l || q) { r.mov(B.hips, 0, -.05 * (l + q), 0); r.rot(B.hips, 0, 0, .09 * (q - l)); r.rot(B.chest, 0, 0, -.05 * (q - l)); }
  // 跪下：膝著地，兩手撐著，胸膛打開
  if (K > 0) { r.mov(B.hips, 0, -.47 * K, .10 * K); r.rot(B.hips, .10 * K, 0, 0); r.rot(B.chest, (-.12 + .03 * sin(t * 2.2)) * K, 0, 0); r.rot(B.head, .42 * K, .12 * sin(t * 1.1) * K, 0); r.rot(B.armL, .10 * K, 0, .34 * K); r.rot(B.armR, .10 * K, 0, -.34 * K); r.rot(B.foreL, -.28 * K, 0, -.10 * K); r.rot(B.foreR, -.28 * K, 0, .10 * K); for (const L of r.legs) { L.tz -= .50 * K; L.tx += L.side * .06 * K; L.ty += .06 * K; L.fp += .95 * K; } }
  for (const [n, br] of [['L', e.kL], ['R', e.kR]]) if (br) r.scl(B['knee' + n], .0001);
  const sw = clamp(s.vz * .14, -.5, .7); r.rot(B.tf0, sw * .5 + sin(t * 1.4) * .03 - .3 * K, 0, 0); r.rot(B.tf1, sw * .7 + sin(t * 1.4 - .9) * .05, 0, 0); r.rot(B.halo, -.04 * pull + .05 * hit, 0, .01 * sin(t * .7)); if (d0 > 0 || rise < 1) { const g = d0 > 0 ? sst(0, .34, d0) : 1 - sst(.5, .95, rise); r.mov(B.halo, 0, -1.2 * g * g, -.25 * g); r.rot(B.halo, -.5 * g, 0, 0); }
  // 胸口的光跟著呼吸；跪下時最亮
  const br = .5 + .5 * sin(t * (e.phase > 1 ? 2.6 : 1.7)); s.gk = d0 > 0 ? 2 * (1 - sst(0, .5, d0)) : rise < 1 ? 1.2 * sst(.3, 1, rise) : K > 0 ? 3.2 + 1.2 * sin(t * 7) : .35 + .55 * br + act * 1.2;
  // 落石：由招式的計時擺在世界座標上（e.fs = [[x, z, 落地時刻], …]）
  const L = e.fs, k = s.fs || e.sc || 1, c = cos(e.yaw), n = sin(e.yaw), now = XX.time; for (let i = 0; i < NF; i++) { const b = B['f' + i], p = L && L[i], u = p ? p[2] - now : 99; if (!p || u > .55 || u < -1.6 || d0 > 0) { r.place(b, 0, -4, 0, 0, 0, 0); r.scl(b, .0001); continue; } const x = p[0] - e.x, z = p[1] - e.z, h = u > 0 ? 28 * u * u + 6 * u : -.0, sh = u > 0 ? 1 : 1 - sst(.9, 1.6, -u); r.place(b, (x * c - z * n) / k, (p[3] - e.y + h) / k + .16 * sh, (x * n + z * c) / k, now * (u > 0 ? 5 : 0) + i, i * 2 + (u > 0 ? now * 3 : 0), 0); r.scl(b, max(.0001, sh)); }
}
reg('wbTitan', { tris: [8000, 2100, 700], lodK: 2.1, mode: 'rock', aoR: .26, resK: 1.25, lazy: true, onCall: true, noFur: true, glow: [1, .60, .28, 1.15], rig: GOL.rig, body: titanBody, coat: titanCoat, pose: titanPose });
