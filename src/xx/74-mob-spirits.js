// 74-mob-spirits.js — creatures of wood, stone, iron and light on XX.mobKit: 墨蛛 spider (+ 玄鐵 orespider), 竹靈 bamboo, 楓妖 leafwisp, 冰魄 icewisp,
// 古木 treant, 石傀 golem (+ 青銅傀 bronzeguard), 劍傀 puppet (+ 骨傀 bonepuppet), 太古劍魂 swordwisp, 殘劍 boss.
// Guide: docs/modules/mobkit.md; materials and helpers: 73-mob-materials.js. All bodies are built on demand (lazy).
const XX = window.XX, KIT = XX.mobKit; if (!KIT || !KIT.sculptBy) return;
const { sst, clamp, norm3, cross3, mix3, spl, noise3, fbm3 } = KIT.math, { add3, sub3, rng } = KIT.vec, AN = KIT.anim, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, lerp = (a, b, t) => a + (b - a) * t;
const reg = (n, d) => KIT.register(n, Object.assign({ mats: true, noFur: true, lazy: true, aoR: .16, thinR: .03 }, d));

// ---- shared animation ----
// attack tables: bone → [wind-up x y z, strike x y z]; the amounts come from the state machine, so the telegraph timing is unchanged
function strike(r, A, T) { const t = T[A.ak] || T.any; if (!t || !(A.pull > 0 || A.hit > 0)) return; for (const n in t) { const q = t[n]; r.rot(r.B[n], q[0] * A.pull + q[3] * A.hit, q[1] * A.pull + q[4] * A.hit, q[2] * A.pull + q[5] * A.hit); } }
function look(r, A, i, k) { r.rot(i, (A.lookPitch || 0) * k, (A.lookYaw || 0) * k, 0); }
// hanging things: drag against the motion, sway in the wind; C = [[bone, bone…], …]
function hang(r, A, C, k, w) {
  const s = r.st, dz = r.spring(clamp(s.vz * .13, -.45, .6), 1.1, .38), dx = r.spring(clamp(s.vx * .13, -.4, .4) - s.turn * .05, 1.1, .38), t = A.t;
  for (let c = 0; c < C.length; c++) for (let i = 0; i < C[c].length; i++) { const q = (i + 1) / C[c].length, p = c * 1.9 - i * .8; r.rot(C[c][i], (dz * .6 + sin(t * 1.5 + p) * .035 * w + sin(t * 3.7 + p * 2) * .012 * w) * k * (.6 + q), 0, (-dx * .6 + sin(t * 1.15 + p) * .03 * w) * k * (.6 + q)); }
}
const chainOf = (r, n) => { const o = []; for (let i = 0; r.B[n + i] != null; i++) o.push(r.B[n + i]); return o; };
const chains = (r, L) => r.ch || (r.ch = L.map(n => chainOf(r, n)));

// ===============================================================================================================
// 墨蛛 — ink spider: hairy hunting spider, leg span 2.2 m; every tarsus planted
// ===============================================================================================================
const SPL = [[.52, .30, .62, .92, .17], [1.12, .27, .60, .86, .13], [1.86, .27, .60, .86, .03], [2.56, .31, .66, 1.00, -.08]];   // yaw from the front, knee radius, ankle radius, tip radius, hip z
function spiderBody(b, ore) {
  b.bone('body', null, [0, .40, 0]); b.bone('ceph', 'body', [0, .40, .0], { flow: [0, .1, -1] }); b.bone('abd', 'body', [0, .42, -.14], { flow: [0, .1, -1] }); b.bone('abd1', 'abd', [0, .46, -.46], { flow: [0, -.3, -1] });
  b.mirror(() => {
    b.bone('chel', 'ceph', [.038, .405, .255], { flow: [0, -1, .15] }); b.bone('p0', 'ceph', [.085, .375, .215], { flow: [.3, .1, 1] }); b.bone('p1', 'p0', [.145, .405, .395], { flow: [0, -.9, .4] });
    SPL.forEach(([a, k, n, t, z], i) => { const X = sin(a), Z = cos(a), P = [[.125 * X + .02, .375, z], [k * X + .03, .70, z + (k - .06) * Z], [n * X, .30, z * .8 + n * Z], [t * X, .02, z * .6 + t * Z]]; b.bone('c' + i, 'ceph', P[0], { flow: sub3(P[1], P[0]) }); b.bone('t' + i, 'c' + i, P[1], { flow: sub3(P[2], P[1]) }); b.bone('m' + i, 't' + i, P[2], { flow: sub3(P[3], P[2]) }); b.bone('f' + i, 'm' + i, P[3], { flow: sub3(P[3], P[2]) }); });
  });
  b.with({ res: .02, k: .035 }, () => {
    b.ell('ceph', [0, .395, .02], [.155, .085, .185], { tag: 'ceph' }); b.ell('ceph', [0, .425, .165], [.092, .078, .10], { tag: 'ceph', rot: [-.12, 0, 0] });
    b.ell('ceph', [0, .468, -.03], [.03, .03, .05], { cut: true, k: .04 });                                          // fovea
    b.cap('abd', [0, .405, -.12], [0, .415, -.19], .035, .04, { k: .02 });
    b.ell(['abd', 'abd1'], [0, .47, -.44], [.205, .195, .29], { rot: [.16, 0, 0], tag: 'abd', k: .02 }); b.ell('abd', [0, .50, -.30], [.15, .14, .15], { tag: 'abd', k: .06 }); b.ell('abd1', [0, .43, -.68], [.07, .065, .09], { tag: 'abd', k: .06 });
  });
  b.mirror(() => {
    b.with({ res: .012, k: .012 }, () => {
      b.cap('chel', [.040, .415, .245], [.046, .315, .315], .042, .036, { bulge: .008, tag: 'chel' }); b.cap('chel', [.046, .315, .315], [.044, .255, .312], .034, .022, { tag: 'chel' });
      b.cap('p0', [.085, .375, .20], [.145, .405, .395], .026, .024, { bulge: .003, tag: 'leg' }); b.cap('p1', [.145, .405, .395], [.150, .235, .48], .022, .024, { tag: 'leg' });
      for (let i = 0; i < 2; i++) b.cap('abd1', [.022 + i * .02, .41, -.745 - i * .005], [.030 + i * .026, .415, -.815 + i * .01], .012, .006, { k: .006, res: .009 });     // spinnerets
    });
    b.spike('chel', [.044, .268, .325], [.022, .165, .268], .016, { bend: [.012, -.012, .022], mode: 'chitin', col: [.05, .035, .035], col2: [.30, .08, .05], rough: .2, seg: 7, sides: 7 });
    SPL.forEach((q, i) => { const p = n => b.bones.find(x => x.n === n + 'L' || x.name === n + 'L').p, P = [p('c' + i), p('t' + i), p('m' + i), p('f' + i)], s = i === 1 || i === 2 ? .93 : 1;
      b.with({ res: .017, k: .012, tag: 'leg' }, () => {
        b.cap('ceph', [P[0][0] * .72, .372, P[0][2] * .95], P[0], .036, .034, { tag: 'coxa', k: .015 });
        b.cap('c' + i, P[0], mix3(P[0], P[1], .93), .034 * s, .029 * s, { bulge: .010 }); b.cap(['c' + i, 't' + i], mix3(P[0], P[1], .93), mix3(P[1], P[2], .10), .029 * s, .028 * s, { tag: 'knee' });
        b.cap('t' + i, mix3(P[1], P[2], .10), P[2], .027 * s, .021 * s, { bulge: .004 }); b.cap('m' + i, P[2], mix3(P[2], P[3], .97), .019 * s, .0105 * s, { bulge: .001, res: .013 });
      });
      for (const e of [-1, 1]) b.spike('f' + i, mix3(P[2], P[3], .95), add3(P[3], [e * .012, -.018, .02 * Math.sign(q[0] < 1.5 ? 1 : -1)], 1), .006, { mode: 'chitin', col: [.05, .04, .04], rough: .3, seg: 3, sides: 4, lod: 0 });
      const rd = rng(i + 3); for (let n = 0; n < 9; n++) { const sg = n < 5 ? 1 : 2, t = .15 + .8 * rd(), c = mix3(P[sg], P[sg + 1], t), d = norm3(sub3(P[sg + 1], P[sg])), o = norm3([rd() - .5, rd() - .3, rd() - .5]), o1 = norm3(sub3(o, d.map(x => x * (o[0] * d[0] + o[1] * d[1] + o[2] * d[2])))); b.spike((sg === 1 ? 't' : 'm') + i, add3(c, o1, .015), add3(add3(c, o1, .055 + .02 * rd()), d, .045), .0022, { mode: 'chitin', col: [.06, .05, .05], rough: .4, seg: 2, sides: 3, lod: 0 }); }
    });
    // eyes: two large ones in front, the other six in a crown behind them
    const E = (p, r, d) => b.eye('ceph', p, r, d, { iris: [.05, .02, .03], sclera: [.02, .015, .02], irisR: .98, pupil: 0, glow: .22, seg: 7 });
    E([.027, .458, .245], .0225, [.12, .1, 1]); E([.066, .462, .222], .0155, [.6, .15, .8]); E([.026, .496, .212], .0125, [.25, .8, .6]); E([.070, .498, .180], .0145, [.9, .5, .1]);
  });
  if (ore) { const rd = rng(5); for (let i = 0; i < 26; i++) { const a = i * 2.4, u = .12 + .8 * Math.sqrt((i + .5) / 26), x = sin(a) * u * .19, z = cos(a) * u * .26, y = Math.sqrt(max(0, 1 - (x * x) / .042 - (z * z) / .084)) * .185, n = norm3([x * 3.2, y * 3.4 + .25, z * 1.6 - .25]), p = [x, .465 + y, -.44 + z], l = .05 + .13 * rd() * (1.2 - u); b.gem(i % 3 ? 'abd' : 'abd1', add3(p, n, -.03), add3(p, [n[0] + (rd() - .5) * .5, n[1], n[2] + (rd() - .5) * .5], l), .018 + .02 * rd(), { col: [.30, .34, .40], col2: [.62, .72, .82], rough: .2, em: .10, lod: 2 }); } }
}
const INK = [.085, .080, .088];
function spiderCoat(v, V) {
  const n = v.fbm(9, 2), a = v.w('abd'), leg = v.w('leg'), C = V.base || INK; v.base(C).mix(V.pale || [.20, .185, .175], (n - .35) * .9); v.rough = .55; v.tip = .55; v.lean = .5; v.fur = .017 + .012 * a;
  if (V.ore) { v.mode = 'chitin'; v.fur = 0; v.rough = .32; v.mark(V.mark, sst(.35, .75, v.fbm(5, 4)) * .8); return; }
  // legs: pale rings at the joints; abdomen: a brushed ink figure in cinnabar on a paler ground
  if (leg > .3) { v.mark(V.ring || [.40, .36, .32], KIT.math.stripe(v.fbm(3, 1) * .5 + v.v * 0 + v.y * 5.5, .20) * .9 * leg); v.mix(V.pale || [.20, .18, .17], v.w('knee') * .6); }
  if (a > .4) { const z = v.z + .44, x = abs(v.x) * (1 + .3 * (v.fbm(7, 5) - .5)), h = v.ny; v.mix(V.pale || [.21, .195, .19], .35 * a); const f = max(1 - abs(x - .055 - .03 * sin(z * 26)) / .022, 1 - x / .022 - abs(abs(z + .02) - .05) * 6, 1 - Math.hypot(x - .02, (z - .13) * .8) / .035); if (h > .1) v.mark(V.mark || [.58, .07, .05], clamp(f, 0, 1) * sst(.1, .45, h) * sst(-.27, -.17, z) * 1.1); v.mix([.05, .045, .05], sst(.1, -.6, h) * .7); }
  v.fur *= 1 - .55 * v.near('eye', .02, .055); if (v.w('chel') > .5) { v.fur = .02; v.mix(V.chel || [.30, .10, .08], .35); }
}
function spiderPose(r, A, e) {
  const B = r.B, s = AN.multi(r, A, e, { stride: .62, lift: .13, duty: .60 }), k = A.ak, pl = A.pull, ht = A.hit, d = A.die, fl = A.fl || 0, t = A.t, web = k === 'cast', leap = k === 'leap', run = s.run;
  const thr = r.spring(e.aggro ? 1 : 0, 1.1, 1), rear = web ? pl * .30 + ht * .1 : leap ? -pl * .12 : pl * .42 - ht * .16, air = clamp((e.air || 0) / (e.sc || 1) * 2.5, 0, 1);
  r.mov(B.body, 0, (s.gm || 0) + A.br * .006 + sin(s.ph * TAU * 2) * .010 * run - (leap ? pl * .13 : 0) + (web ? pl * .05 : pl * .06) - fl * .05, (web ? 0 : -pl * .10 + ht * .30) - fl * .05);
  r.rot(B.body, -rear + sin(s.ph * TAU) * .012 * run, 0, sin(s.ph * TAU) * .02 * run + fl * .12); r.rot(B.abd, web ? pl * 1.05 + ht * .7 : .05 + rear * .7 + sin(t * 1.3) * .02, sin(t * .9) * .03, 0); r.scl(B.abd, 1 + A.br * .012); r.rot(B.abd1, web ? pl * .5 + ht * .3 : 0, 0, 0);
  const bite = !web && !leap ? pl : 0; for (const q of ['L', 'R']) { const m = q === 'L' ? 1 : -1; r.rot(B['chel' + q], -bite * .75 + ht * .25 - .08 * thr + sin(t * 9 + m) * .02 * thr, m * bite * .25, 0); r.rot(B['p0' + q], -.10 * thr - bite * .5 + sin(t * 2.3 + m * 1.4) * .10, m * bite * .25, 0); r.rot(B['p1' + q], sin(t * 2.3 + m * 1.4 + 1) * .16 + bite * .2, 0, 0); }
  for (let i = 0; i < r.legs.length; i++) { const L = r.legs[i], f = Math.floor(i / 2) === 0 ? 1 : Math.floor(i / 2) === 1 ? .35 : 0;
    const up = f * (bite * .62 + (web ? pl * .2 : 0)); L.ty += up * .62; L.tz += f * (bite * .05 + (!web && !leap ? ht * .20 : 0)); L.tx *= 1 - up * .35; L.lp = -up * .5 * (f > .5 ? 1 : .5);
    if (air > 0) L.follow = max(L.follow, air * .7);
    if (d > 0) { L.on = false; const c = sst(.02, .32, d) * (1 + .06 * sin(d * 60 + i) * (1 - sst(.2, .4, d))), dx = L.rx / L.len, dz = L.rz / L.len; r.rot(L.a, .35 * c * dz, 0, -.35 * c * dx); r.rot(L.b, 1.25 * c * dz, 0, -1.25 * c * dx); r.rot(L.c, .8 * c * dz, 0, -.8 * c * dx); } }
  if (d > 0) { const q = sst(0, .30, d), sd = s.side || 1; r.rot(B.body, 0, 0, sd * PI * .96 * q); r.mov(B.body, 0, sin(PI * min(1, q * 1.05)) * .16 - .17 * q, 0); }
}
const spiderRig = r => { for (let i = 0; i < 4; i++) for (const s of ['L', 'R']) r.addLeg('c' + i + s, 't' + i + s, 'm' + i + s, 'f' + i + s, { ph: (i + (s === 'L' ? 0 : 1)) % 2 * .5 + i * .02, pole: [0, 1, 0] }); };
const SPD = { mats: false, noFur: false, tris: [14800, 3600, 900], lodK: 1.5, furMax: .034, aoR: .09, thinR: .02, mode: 'fur', furFreq: 26, tipCol: [.42, .38, .35], tipAmt: .45, sheen: 1.2, coat: spiderCoat, pose: spiderPose, rig: spiderRig };
reg('spider', Object.assign({}, SPD, { resK: 1.4, body: b => spiderBody(b), variants: { '': {}, qz_corpse_spider: { base: [.17, .07, .085], pale: [.36, .24, .22], ring: [.55, .42, .36], mark: [.72, .62, .50], chel: [.35, .30, .24] } } }));
reg('orespider', Object.assign({}, SPD, { resK: 1.4, noFur: true, mode: 'chitin', body: b => spiderBody(b, true), variants: { '': { ore: 1, base: [.15, .15, .155], pale: [.27, .26, .25], mark: [.36, .24, .16] } } }));

// ===============================================================================================================
// 古木 — treant: a hollow old tree that has pulled up its roots
// ===============================================================================================================
const barkCut = (x, y, z, k, s) => { const r = Math.pow(abs(noise3(x * 13 + s, y * 13 * k, z * 13) * 2 - 1), .55), q = noise3(x * 31, y * 31 * k + s, z * 31); return r * .026 + q * .008 - .016; };
function treantBody(b) {
  const up = { flow: [0, 1, 0] }, dn = { flow: [0, -1, 0] };
  b.bone('hips', null, [0, .86, 0], up); b.bone('chest', 'hips', [0, 1.30, 0], up); b.bone('head', 'chest', [0, 1.98, .02], up); b.bone('jaw', 'head', [0, 1.93, .20], up);
  const BR = [[[0, 2.42, 0], [.10, 2.95, -.08], [.30, 3.45, .02], [.28, 3.85, .12]], [[.14, 2.36, .02], [.50, 2.72, .10], [.92, 2.95, .22], [1.22, 3.28, .20]], [[-.16, 2.36, 0], [-.46, 2.80, -.04], [-.86, 3.10, .04], [-1.02, 3.52, .10]], [[.02, 2.36, -.16], [.16, 2.74, -.52], [.12, 3.10, -.86], [.30, 3.42, -1.05]], [[-.08, 2.40, .10], [-.30, 2.92, .30], [-.36, 3.32, .56], [-.60, 3.62, .60]]];
  BR.forEach((P, i) => { b.bone('br' + i, 'head', P[0], { flow: sub3(P[2], P[0]) }); b.bone('bq' + i, 'br' + i, P[1], { flow: sub3(P[3], P[1]) }); });
  b.mirror(s => { b.bone('arm', 'chest', [.33, 1.86, .02], { flow: [.6, -.75, .1] }); b.bone('fore', 'arm', [.76, 1.34, .10], { flow: [.15, -1, .35] }); b.bone('hand', 'fore', [.86, .74, .32], { flow: [.05, -1, .3] }); b.bone('thigh', 'hips', [.19, .82, 0], dn); b.bone('shin', 'thigh', [.27, .44, .06], dn); b.bone('foot', 'shin', [.33, .10, .03], { flow: [.5, -.2, .7] }); });
  b.with({ res: .035, k: .12 }, () => {
    b.cap(['hips', 'chest'], [0, .78, -.01], [.05, 1.36, -.03], .36, .29, { flat: [[0, 0, 1], .92], tag: 'trunk' }); b.cap(['chest', 'head'], [.05, 1.36, -.03], [-.03, 1.96, .0], .30, .30, { flat: [[0, 0, 1], .92], tag: 'trunk' }); b.cap('head', [-.03, 1.96, 0], [.02, 2.42, -.02], .30, .22, { tag: 'trunk' });
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .3, tw = 1.1, sd = sin(a) > 0 ? 'L' : 'R', q = i * 1.7, lx = (sd === 'L' ? .27 : -.27) + sin(a) * .15, lz = .05 + cos(a) * .16; b.tube(['shin' + sd, 'hips', 'chest', 'head'], [[lx, .34, lz], [sin(a) * .36, .80, cos(a) * .32], [.05 + sin(a + tw * .4) * .26, 1.30, cos(a + tw * .4) * .25], [sin(a + tw * .8) * .25, 1.84, cos(a + tw * .8) * .23], [sin(a + tw) * .18, 2.38, cos(a + tw) * .17]], [.085, .115, .08 + .02 * sin(q), .08, .055], { k: .045, seg: 11, tag: 'trunk' }); }    // twisted buttresses that run into the legs
    b.ell('chest', [.27, 1.30, .08], [.10, .13, .13], { k: .07, tag: 'trunk' }); b.ell('hips', [-.26, .98, .16], [.11, .10, .11], { k: .07, tag: 'trunk' });      // burls
  });
  BR.forEach((P, i) => b.tube(['br' + i, 'bq' + i], P.slice(0, 3), [i ? .115 : .14, .068, .040], { k: .06, res: .03, seg: 6, tag: 'limb' }));
  b.mirror(s => {
    b.with({ res: .03, k: .07, tag: 'limb' }, () => {
      b.cap(['chest', 'arm'], [.20, 1.84, 0], [.36, 1.84, .02], .20, .155); b.tube(['arm', 'fore'], [[.33, 1.86, .02], [.56, 1.60, .02], [.76, 1.34, .10]], [.145, .105, .10], { seg: 5 }); b.tube(['fore', 'hand'], [[.76, 1.34, .10], [.88, 1.06, .20], [.86, .74, .32]], [.105, .11, .072], { seg: 5 });
      b.cap('fore', [.74, 1.38, .02], [.68, 1.50, -.10], .055, .015, { k: .04 });
      b.cap(['hips', 'thigh'], [.17, .86, 0], [.27, .44, .06], .20, .165); b.cap(['thigh', 'shin'], [.27, .48, .06], [.33, .12, .03], .16, .19);
    });
    b.group(.03, () => b.with({ res: .022, k: .03, tag: 'root' }, () => { const rd = rng(s > 0 ? 3 : 8); for (let i = 0; i < 7; i++) { const a = -2.5 + i * .83 + rd() * .3 + .35, l = .26 + .20 * rd(), q = [.33, .11, .03], x = sin(a), z = cos(a); b.tube('foot', [[q[0] + x * .04, .20, q[2] + z * .04], [q[0] + x * .16, .11, q[2] + z * .16], [q[0] + x * l * .8, .035, q[2] + z * l * .8], [q[0] + x * l + .02 * z, -.015, q[2] + z * l]], [.085, .062, .036, .012], { seg: 6 }); } }));
    b.group(.02, () => b.with({ res: .017, k: .022, tag: 'hand' }, () => { const H = [.86, .74, .32]; b.ell('hand', [.865, .70, .33], [.07, .095, .06]); for (let i = 0; i < 4; i++) { const u = i / 3 - .5, z = .33 + u * .16; b.tube('hand', [[.87, .68, z], [.90 + .02 * i, .54, z + .06 + u * .06], [.86, .42 + abs(u) * .06, z + .09 + u * .1], [.80, .32 + abs(u) * .1, z + .10 + u * .12]], [.036, .027, .020, .007], { seg: 6 }); } b.tube('hand', [[.82, .72, .36], [.74, .62, .43], [.72, .50, .46]], [.032, .022, .007], { seg: 5 }); }));
    // face: where the bark has fallen away — heavy brow, deep hollow eyes with a coal of light, cheek burls
    b.with({ res: .016, k: .03, tag: 'face' }, () => { b.cap('head', [.03, 2.235, .285], [.225, 2.315, .135], .052, .060, { k: .04 }); b.ell('head', [.112, 2.150, .265], [.078, .062, .12], { rot: [0, .40, -.20], cut: true, k: .022, res: .012 }); b.ell('head', [.150, 2.030, .225], [.075, .070, .070], { k: .04 }); b.cap('head', [.085, 1.900, .275], [.165, 1.985, .215], .034, .030, { k: .03 }); b.point('eyeT', [.112, 2.15, .20]); });
    b.ball('head', [.112, 2.146, .185], [.036, .028, .026], { mode: 'ember', col: [.80, 1, .42], em: .7, ao: false, lod: 2, seg: 6 });
  });
  b.with({ res: .016, k: .03, tag: 'face' }, () => {
    b.tube('head', [[0, 2.27, .25], [.014, 2.17, .302], [0, 2.085, .325]], [.034, .040, .050], { seg: 5 }); b.cap('head', [-.09, 1.850, .285], [.09, 1.850, .285], .042, .042, { k: .04 });       // nose burl, lower lip
    b.sdf('head', [0, 1.955, .27], .19, (x, y, z) => { const u = x / .16, m = y - 1.962 + .040 * u * u + .010 * sin(x * 70) * (1 - u * u); return max(abs(m) - .056 * (1 - u * u * .8), abs(x) - .158, abs(z - .30) - .13); }, { cut: true, k: .015, res: .012 }); b.point('maw', [0, 1.95, .20]);
  });
  // small broken teeth of splintered wood
  for (let i = 0; i < 9; i++) { const u = i / 8 - .5, up1 = i % 2; b.spike(up1 ? 'head' : 'jaw', [u * .25, up1 ? 2.022 : 1.900, .292 - u * u * .5], [u * .24 + .004, up1 ? 1.965 : 1.950, .302 - u * u * .5], .015, { mode: 'timber', col: [.42, .33, .22], rough: .8, seg: 2, sides: 4, lod: 0 }); }
  // crown: twigs and leaves; ferns on the shoulders; shelf fungi; hanging vines; an old votive rope with paper charms
  const L = [], TW = [], rd = rng(77);
  const spray = (bn, p, d, n, l, sp) => { for (let i = 0; i < n; i++) { const t = (i + .6) / n, side = i % 2 ? 1 : -1, s = norm3(cross3(d, [0, 1, .2])), q = add3(p, d, t * l), dd = norm3([d[0] * .6 + s[0] * side * .8 + (rd() - .5) * .5, d[1] * .5 - .15 + (rd() - .5) * .5, d[2] * .6 + s[2] * side * .8 + (rd() - .5) * .5]); L.push({ b: bn, p: q, d: dd, n: norm3([(rd() - .5) * .8, 1, (rd() - .5) * .8]), l: sp * (.8 + .5 * rd()), w: sp * .30, t: clamp(.25 + .5 * rd() + (q[1] - 3) * .3, 0, 1), c: .3 }); } };
  BR.forEach((P, i) => { b.pole(['br' + i, 'bq' + i], P.slice(1), [.066, .036, .014], { mode: 'bark', col: [.33, .27, .21], sides: 6, seg: 5, knob: .3, seed: i, lod: 2 });
    for (let j = 0; j < 23; j++) { const t = .8 + 2.2 * (j + rd()) / 23, p = spl(P, t), a = rd() * TAU, d = norm3([sin(a) + (P[3][0] - P[0][0]) * .45, .15 + rd() * .9, cos(a) + (P[3][2] - P[0][2]) * .45]), l = .30 + .34 * rd(), q = add3(p, d, l * .5), m = add3(add3(p, d, l), [0, -.06, 0], 1); if (j % 2 === 0) b.pole('bq' + i, [p, add3(q, [0, .03, 0], 1), m], [.013, .008, .003], { mode: 'bark', col: [.28, .22, .17], sides: 4, seg: 3, lod: 0 }); spray('bq' + i, add3(p, d, l * .15), d, 10, l, .155); } });
  b.leaves(L, { col: [.13, .23, .075], col2: [.33, .44, .14], rough: .45, trans: .75 });
  const F = []; for (const [bn, c, m] of [['armL', [.34, 2.03, .02], 11], ['armR', [-.36, 2.02, .0], 13], ['hips', [-.05, 1.13, .30], 5]]) for (let i = 0; i < m; i++) { const a = rd() * TAU, d = norm3([sin(a), .75 + rd() * .5, cos(a)]); F.push({ b: bn, p: add3(c, [sin(a) * .06, -.02, cos(a) * .06], 1), d, n: [-sin(a), .6, -cos(a)], l: .20 + .16 * rd(), w: .022, c: .7, f: .2, t: .3 + .6 * rd() }); }
  b.leaves(F, { col: [.12, .22, .06], col2: [.30, .42, .12], lod: 1 });
  for (const [bn, p, a, s] of [['chest', [.27, 1.52, .17], 1.0, 1], ['chest', [.30, 1.40, .08], 1.25, .8], ['chest', [.27, 1.64, .12], 1.1, .6], ['foreR', [-.93, 1.16, .20], -1.4, .7], ['foreR', [-.96, 1.06, .24], -1.3, .55], ['hips', [-.30, 1.02, .16], -1.1, 1.05], ['hips', [-.33, .92, .10], -1.3, .7]]) b.sdf(bn, p, .15 * s, (x, y, z) => { const dx = x - p[0], dy = y - p[1], dz = z - p[2], u = (dx * sin(a) + dz * cos(a)) / s, w = (dx * cos(a) - dz * sin(a)) / s, r = Math.hypot(u + .02, w), e = .030 * (1 - clamp(r / .13, 0, 1) * .75); return max(r - .13, abs(dy / s - r * .12) - e) * s * .8; }, { k: .012, res: .018, tag: 'shelf' });
  for (let i = 0; i < 9; i++) { const j = i % 5, p = spl(BR[j], 1 + (i * .37) % 1), l = .5 + .5 * rd(); b.pole('bq' + j, [p, add3(p, [.05, -l * .5, .03], 1), add3(p, [.02, -l, .06], 1)], [.008, .007, .003], { mode: 'bark', col: [.20, .24, .11], sides: 4, seg: 4, lod: 0 }); const VL = []; for (let k = 0; k < 7; k++) VL.push({ b: 'bq' + j, p: add3(p, [.04, -l * (k + 1) / 7.2, .04], 1), d: [cos(k * 2.4), -.7, sin(k * 2.4)], n: [0, .5, .8], l: .075, w: .03, t: rd() }); b.leaves(VL, { col: [.15, .26, .08], col2: [.30, .42, .14], lod: 0 }); }
  const R = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU; R.push([sin(a) * .365, 1.26 + .03 * sin(a * 3) - .03 * cos(a), cos(a) * .335]); } b.pole('chest', R, [.028, .028], { mode: 'rope', col: [.55, .46, .31], sides: 7, seg: 34, up: [0, 1, 0], lod: 1 });
  for (let i = 0; i < 5; i++) charm(b, 'chest', [sin(-.9 + i * .45) * .385, 1.225, cos(-.9 + i * .45) * .36], -.9 + i * .45, .055, .20, i);
}
// paper charm hanging from p, facing angle a
function charm(b, bn, p, a, w, l, id, o) { const s = [cos(a), 0, -sin(a)], n = [sin(a), 0, cos(a)]; b.surf(2, 5, (u, v) => add3(add3(add3(p, s, (u - .5) * 2 * w), n, .012 + .05 * v * v + .012 * sin(v * 5 + id)), [0, -v * l, 0], 1), Object.assign({ bone: bn, mode: 'talisman', col: [.72, .58, .30], col2: [.50, .09, .05], rough: .85, trans: .4, uv: (u, v) => [(u - .5) * 2 + 4 * id, v], lod: 1 }, o)); }
const BARK = [.35, .285, .22];
function treantCoat(v, V) {
  const n = v.fbm(2.2, 1); v.base(V.bark || BARK).mix([.20, .165, .135], sst(.55, .3, n)).mix([.47, .42, .36], sst(.58, .75, n) * .6); v.mul(.62 + .5 * v.ao); v.rough = .9; v.comb(0, 1, 0, .0);
  const g = v.fbm(1.7, 5), up = v.ny; let m = .30 * sst(-.2, .8, up) + .62 * sst(.45, .72, g + .16 * up) + .16 * sst(.6, .1, v.y) - .25 * v.w('face') - .9 * v.near('face', .16, .36) - .35 * v.w('hand'); v.mark(V.moss || [.22, .30, .085], clamp(m * (V.mossK || 1), 0, 1));
  if (v.w('shelf') > .5) { const c = v.ny < -.3; v.mode = 'timber'; v.base(c ? [.62, .55, .42] : [.45, .30, .17]).mix([.66, .56, .40], v.w('shelf') * sst(.35, .7, v.fbm(14, 3)) * .5); v.r2 = .5; v.g2 = .4; v.b2 = .28; v.pat = .15; }
  const f = v.w('face') * max(v.near('eyeT', .07, .14), v.near('maw', .11, .20)) - .25 * v.fbm(9, 5); if (f > .25) { v.mode = 'timber'; v.base([.47, .37, .26]).mix([.33, .25, .17], v.fbm(6, 3)).mul(.35 + .75 * v.ao); v.r2 = .24; v.g2 = .27; v.b2 = .11; v.pat = clamp(.10 + .5 * sst(.5, .72, v.fbm(5, 8)), 0, 1); v.rough = .8; }
  v.em = .75 * v.near('eyeT', .035, .095) * sst(.8, .35, v.ao) + .30 * v.near('maw', .05, .13) * sst(.6, .25, v.ao);
}
const TREANT_ATK = {
  sweep: { chest: [-.05, .55, .05, .16, -.75, -.05], hips: [0, .18, 0, .03, -.25, 0], armR: [-.7, -.5, -1.0, -1.15, .75, -.35], foreR: [-.35, 0, 0, -.35, 0, .1], armL: [.25, 0, .35, .35, 0, .3], head: [0, -.35, 0, 0, .4, 0] },
  cast: { chest: [-.20, 0, 0, .38, 0, 0], head: [-.22, 0, 0, .15, 0, 0], armL: [-1.9, .2, .5, -.55, .1, .15], armR: [-1.9, -.2, -.5, -.55, -.1, -.15], foreL: [-.5, 0, 0, -.15, 0, 0], foreR: [-.5, 0, 0, -.15, 0, 0], handL: [-.4, 0, 0, .3, 0, 0], handR: [-.4, 0, 0, .3, 0, 0] }
}; TREANT_ATK.any = TREANT_ATK.sweep;
function treantPose(r, A, e) {
  const B = r.B, s = AN.biped(r, A, e, { stride: .95, lift: .17 }), t = A.t, d = A.die, fl = A.fl || 0, w = s.arm;
  r.mov(B.hips, 0, s.bob - A.pull * .06, 0); r.rot(B.hips, .03 * s.run, sin(s.ph * TAU) * .10 * s.run, sin(s.ph * TAU) * .07 * s.run); r.rot(B.chest, .05 + sin(t * .7) * .015 + .05 * s.run - fl * .12, -w * .12, -sin(s.ph * TAU) * .05 * s.run + fl * .08); r.rot(B.head, sin(t * .5) * .02 - .03, 0, sin(t * .43) * .025); look(r, A, B.head, .4);
  r.rot(B.jaw, 0, 0, 0); r.rot(B.armL, w * .28 + sin(t * .8) * .03, 0, .04 + sin(t * .6) * .02); r.rot(B.armR, -w * .28 + sin(t * .8 + 1) * .03, 0, -.04 - sin(t * .6 + 1) * .02); r.rot(B.foreL, -.10 - max(0, w) * .2, 0, 0); r.rot(B.foreR, -.10 - max(0, -w) * .2, 0, 0); r.rot(B.handL, sin(t * 1.1) * .06, 0, 0); r.rot(B.handR, sin(t * 1.1 + 2) * .06, 0, 0);
  strike(r, A, TREANT_ATK); const sw = r.spring(clamp(-s.vz * .05 + A.pull * .08 - A.hit * .14 - fl * .1, -.25, .25), .9, .22), sx = r.spring(clamp(s.turn * .03 + w * .02, -.2, .2), .9, .25);
  for (let i = 0; i < 5; i++) { r.rot(B['br' + i], sw * .6 + sin(t * .9 + i * 2) * .014, 0, sx + sin(t * .75 + i) * .014); r.rot(B['bq' + i], sw * 1.2 + sin(t * 1.4 + i * 1.7) * .03, 0, sx * 1.5 + sin(t * 1.2 + i * 2.3) * .03); }
  r.st.gk = max(A.pull, A.hit) * 1.6 + (e.aggro ? .4 : 0);
  if (d > 0) { const q = AN.fall(r, A, B.hips, .86, .30, s.side || 1); const lo = s.side > 0; r.rot(B.armL, (lo ? -.5 : -1.1) * q, 0, (lo ? .5 : -.1) * q); r.rot(B.armR, (lo ? -1.1 : -.4) * q, 0, (lo ? .1 : -.5) * q); r.rot(B.head, .1 * q, 0, 0); r.st.gk = 0; }
}
const biRig = r => { for (const s of ['L', 'R']) r.addLeg('thigh' + s, 'shin' + s, null, 'foot' + s, {}); };
reg('treant', {
  resK: 1.7, tris: [17600, 4200, 1000], lodK: 2.2, mode: 'bark', aoR: .22, glow: [.70, 1, .35, 1],
  body(b) { b.point('face', [0, 2.05, .25]); treantBody(b); }, coat: treantCoat, pose: treantPose, rig: biRig,
  sculpt: KIT.sculptBy((x, y, z, nx, ny, nz) => { const ax = abs(x), lim = ax > .5 && y < 1.75 ? .7 : .22; return barkCut(x, y, z, lim, 0) * (y < .05 ? .2 : 1) * (y > 1.84 && y < 2.36 && z > .15 && ax < .24 ? .16 : 1); }),
  variants: { '': {}, qz_moss_treant: { moss: [.20, .33, .11], mossK: 1.45, bark: [.29, .27, .21] } }
});

// ===============================================================================================================
// 石傀 — golem of quarried and fallen rock round a burning core; 青銅傀 — cast bronze guard of the 碧霞 residence
// ===============================================================================================================
function golemBody(b, brz) {
  const J = { hips: [0, 1.18, 0], chest: [0, 1.62, 0], head: [0, 2.72, .20], arm: [.88, 2.36, 0], fore: [1.18, 1.62, .02], hand: [1.24, .86, .22], thigh: [.40, 1.12, 0], shin: [.50, .66, .06], foot: [.54, .16, .02] };
  b.bone('hips', null, J.hips); b.bone('chest', 'hips', J.chest); b.bone('head', 'chest', J.head); b.bone('stone', null, [0, 2.2, 1.2]);
  b.mirror(() => { b.bone('arm', 'chest', J.arm); b.bone('fore', 'arm', J.fore); b.bone('hand', 'fore', J.hand); b.bone('thigh', 'hips', J.thigh); b.bone('shin', 'thigh', J.shin); b.bone('foot', 'shin', J.foot); });
  const R = (bn, c, r, seed, rot, o) => b.rock(bn, c, brz ? r.map(x => x * .93) : r, seed, Object.assign({ rot: brz ? (rot || [0, 0, 0]).map(x => x * .45) : rot, k: .006, tag: 'rock' }, brz ? { cast: min(.026, .09 * min(r[0], r[1], r[2])) } : { boxy: .35 }, o));
  b.with({ res: .05, k: .05, tag: 'core' }, () => { b.cap(['hips', 'chest'], [0, 1.05, -.02], [0, 2.30, -.02], .34, .46); b.cap(['chest', 'head'], [0, 2.3, 0], [0, 2.74, .16], .28, .2); b.mirror(() => { b.cap(['chest', 'arm'], [.35, 2.3, -.02], [.9, 2.36, 0], .28, .24); b.cap(['arm', 'fore'], J.arm, J.fore, .20, .17); b.cap(['fore', 'hand'], J.fore, J.hand, .19, .16); b.cap(['hips', 'thigh'], [.2, 1.1, 0], J.shin, .24, .18); b.cap(['shin', 'foot'], J.shin, J.foot, .19, .2); }); });
  b.with({ res: .045 }, () => {
    R('chest', [.30, 2.12, .24], [.36, .40, .34], 11, [.10, .25, .10]); R('chest', [-.29, 2.16, .22], [.35, .42, .33], 12, [.05, -.3, -.12]); R('chest', [.02, 2.26, -.30], [.62, .46, .36], 13, [-.15, .1, .05]); R('chest', [.05, 1.72, .28], [.34, .20, .25], 14, [0, .1, .06]); R('chest', [-.40, 1.74, .02], [.20, .25, .30], 15, [0, 0, .1]); R('chest', [.42, 1.72, -.02], [.20, .24, .31], 16, [0, .1, -.1]); R('chest', [0, 1.66, -.33], [.40, .27, .20], 17);
    R('hips', [.02, 1.36, .18], [.36, .17, .26], 18, [.1, 0, -.04]); R('hips', [0, 1.12, .0], [.42, .20, .36], 19, [0, .1, .03]); R('hips', [0, 1.36, -.24], [.38, .19, .20], 20); R('hips', [.02, .93, .02], [.26, .17, .30], 24, [0, .2, .05]);
    R('head', [0, 2.80, .22], [.27, .22, .27], 21, [.08, .1, 0], { res: .035 }); R('head', [.0, 2.96, .16], [.30, .11, .26], 22, [-.12, .3, .06], { res: .035 }); R('head', [0, 2.62, .30], [.20, .11, .18], 23, [.1, 0, 0], { res: .035 });
  });
  b.mirror(s => { const q = s > 0 ? 0 : 50; b.with({ res: .045 }, () => {
    R('arm', [.94, 2.50, -.02], [.40, .30, .40], 31 + q, [.1, .2, -.28]); R('arm', [1.04, 2.02, 0], [.28, .34, .28], 32 + q, [0, .3, .35]); R('chest', [.54, 2.46, .06], [.26, .20, .30], 48 + q, [.1, .3, -.35]); if (q) R('arm', [.95, 2.80, -.08], [.20, .16, .19], 38, [.2, .5, -.5]);
    R('fore', [1.20, 1.56, .04], [.23, .21, .24], 33 + q, [0, .2, 0]); R('fore', [1.23, 1.20, .12], [.31, .32, .31], 34 + q, [.2, .4, 0]); if (!q) R('fore', [1.42, 1.32, .06], [.14, .25, .19], 35, [.1, .3, -.2]);
    R('thigh', [.42, .94, .03], [.25, .24, .27], 36 + q, [0, .2, 0]); R('shin', [.51, .56, .08], [.27, .23, .29], 37 + q, [.05, .3, 0]); R('foot', [.55, .20, .08], [.31, .20, .38], 39 + q, [0, .15, 0]); R('foot', [.47, .11, .42], [.14, .11, .16], 40 + q); R('foot', [.68, .10, .38], [.13, .10, .17], 41 + q, [0, .3, 0]);
    R('hand', [1.24, .72, .24], [.26, .21, .26], 42 + q, [0, .3, 0]); for (let i = 0; i < 3; i++) R('hand', [1.08 + i * .165, .50, .30 + (i === 1 ? .04 : 0)], [.088, .16, .13], 43 + i + q, [.25, 0, (i - 1) * .06], { res: .035 }); R('hand', [1.00, .66, .38], [.09, .14, .10], 47 + q, [.4, 0, .5], { res: .035 });
  }); });
  R('stone', [0, 2.2, 1.2], [.46, .42, .44], 61, [.3, .5, 0], { res: .06, tag: 'boulder' });
  // face: carved sockets in the head block
  b.mirror(() => { b.ell('head', [.105, 2.835, .475], [.065, .032, .07], { rot: [0, .15, .28], cut: true, k: .008, res: .018, tag: 'eye' }); b.ball('head', [.105, 2.832, .428], [.05, .022, .03], { mode: 'ember', col: [1, .72, .38], em: .7, ao: false, lod: 2, seg: 4 }); }); b.point('eyeG', [0, 2.83, .43]); b.box('head', [0, 2.66, .49], [.11, .010, .06], .006, { cut: true, k: .006, res: .02 });
  if (brz) { // rings, nails, horns and a mirror on the chest: a machine, not a boulder
    const br = { mode: 'bronze', col: [.55, .42, .22], rough: .35, metal: .9, lod: 2 }; b.lathe('chest', [0, 2.16, .585], [[.165, 0], [.155, .03], [.13, .03], [.10, .012], [.05, .02], [0, .022]], Object.assign({}, br, { rot: [PI / 2, 0, 0] }));
    b.mirror(() => { b.spike('head', [.20, 2.98, .20], [.46, 3.34, .12], .075, Object.assign({}, br, { bend: [.12, -.08, 0], ridge: 9, seg: 10, sides: 9 })); for (let i = 0; i < 5; i++) b.ball('arm', [.94 + cos(i * .8 - 1.6) * .27, 2.70 - abs(i - 2) * .035, sin(i * .8 - 1.6) * .27], .032, br); });
  } else {
    // a votive rope from the days when it was a mountain shrine stone, ferns in the joints, an old sword nobody could pull out
    const P = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU, x = sin(a), z = cos(a); P.push([x * .64, 1.90 + .10 * x + .02 * sin(a * 3), z * (z > 0 ? .53 : .50) - .02]); } b.pole('chest', P, [.042, .042], { mode: 'rope', col: [.52, .44, .30], sides: 7, seg: 40, up: [0, 1, 0], lod: 1 });
    for (let i = 0; i < 4; i++) { const a = -.75 + i * .5; charm(b, 'chest', [sin(a) * .66, 1.86 + .1 * sin(a), cos(a) * .55], a, .075, .30, i); }
    b.blade('chest', [-.20, 2.42, -.36], [-.22, .80, -.42], [1, .1, -.3], .78, .042, .010, { nicks: 3, seed: 4, col: [.40, .40, .40], tip: 0 }); b.pole('chest', [[-.37, 3.05, -.69], [-.42, 3.24, -.79]], [.020, .022], { mode: 'rope', col: [.25, .18, .14], sides: 6, seg: 3 }); b.block('chest', [-.373, 3.06, -.695], [.09, .018, .022], .008, { rot: [-.45, -.3, .25], mode: 'bronze', col: [.45, .36, .2], metal: .8, rough: .4 });
    const L = [], rd = rng(9); for (const [bn, c, m] of [['armL', [.95, 2.80, -.05], 16], ['armR', [-.86, 2.80, .10], 10], ['head', [.05, 3.06, .10], 9], ['chest', [.20, 2.70, -.35], 14]]) for (let i = 0; i < m; i++) { const a = rd() * TAU, q = rd() * .14; L.push({ b: bn, p: add3(c, [sin(a) * q, -.04, cos(a) * q], 1), d: norm3([sin(a) * .7, 1, cos(a) * .7]), n: [-sin(a), .5, -cos(a)], l: .16 + .18 * rd(), w: .014 + .008 * rd(), c: .65, f: .3, t: rd() }); } b.leaves(L, { col: [.14, .22, .06], col2: [.34, .42, .14], lod: 1 });
  }
}
function golemCoat(v, V) {
  const n = v.fbm(.9, 3), c = v.w('core'), a = v.ao; v.rough = .9;
  if (V.brz) { v.mode = 'bronze'; v.base([.40, .33, .20]).mix([.52, .42, .24], v.w('trim')).mix([.22, .19, .13], sst(.6, .3, n) * .6); v.tip = 0; v.lean = clamp(.35 + .6 * a - .25 * sst(.4, .7, v.fbm(3, 6)), 0, 1); v.rough = .42; v.pat = 0; }
  else { v.base(V.rock || [.45, .435, .405]).mix(V.rock2 || [.36, .325, .28], sst(.42, .68, n)).mix([.56, .545, .51], sst(.55, .75, v.fbm(1.6, 8)) * .55).mul(.72 + .32 * a); const g = v.fbm(1.5, 4), m = .52 * sst(.05, .9, v.ny) + .55 * sst(.45, .7, g) * sst(-.5, .5, v.ny) + .12 * sst(1, .2, v.y) - .8 * c; v.mark(V.moss || [.21, .28, .08], clamp(m * (V.mossK == null ? 1 : V.mossK), 0, .95)); }
  const deep = sst(.42, .18, a); v.em = v.w('boulder') > .5 ? 0 : clamp((V.brz ? .30 : 1) * max(c * .9 * sst(.75, V.brz ? .10 : .35, a) * (V.brz ? .5 : 1), deep * .55 * (v.w('rock') + v.w('trim'))) + .8 * v.near('eyeG', .10, .20) * sst(.75, .4, a), 0, 1); if (c > .6) { v.base(V.brz ? [.15, .13, .11] : [.16, .12, .10]); v.mul(.8); }
}
const GOLEM_ATK = {
  slam: { chest: [-.30, 0, 0, .62, 0, 0], head: [-.15, 0, 0, .05, 0, 0], armL: [-2.55, .1, .25, -.95, .1, .05], armR: [-2.55, -.1, -.25, -.95, -.1, -.05], foreL: [-.65, 0, 0, -.05, 0, 0], foreR: [-.65, 0, 0, -.05, 0, 0] },
  bite: { chest: [-.05, -.62, 0, .16, .70, 0], hips: [0, -.18, 0, 0, .2, 0], armR: [.55, 0, -.35, -1.45, .25, -.1], foreR: [-1.35, 0, 0, -.12, 0, 0], armL: [-.5, 0, .3, .5, 0, .3], foreL: [-.8, 0, 0, -.4, 0, 0], head: [0, .45, 0, 0, -.5, 0] },
  cast: { chest: [-.22, .35, 0, .35, -.30, 0], armR: [-2.35, 0, -.35, -.75, .2, -.1], armL: [-1.7, 0, .35, .3, 0, .3], foreR: [-.75, 0, 0, -.1, 0, 0], foreL: [-.9, 0, 0, -.3, 0, 0], head: [-.2, 0, 0, .1, 0, 0] }
}; GOLEM_ATK.any = GOLEM_ATK.bite;
function golemPose(r, A, e) {
  const B = r.B, s = AN.biped(r, A, e, { stride: 1.05, lift: .22 }), t = A.t, d = A.die, fl = A.fl || 0, w = s.arm, p = s.ph * TAU, act = max(A.pull, A.hit), sl = A.ak === 'slam';
  r.mov(B.hips, 0, s.bob * 1.6 - act * .10 - (sl ? A.hit * .22 : 0) + sin(t * .9) * .008, sl ? A.hit * .12 : 0); r.rot(B.hips, 0, sin(p) * .10 * s.run, sin(p) * .07 * s.run); r.rot(B.chest, .06 + sin(t * .9) * .012 + .05 * s.run - fl * .10, -w * .16, -sin(p) * .07 * s.run + fl * .06); r.rot(B.head, .02 - sin(t * .9) * .015, 0, 0); look(r, A, B.head, .5);
  r.rot(B.armL, w * .34 + .04, 0, .05 + sin(t * .9) * .012); r.rot(B.armR, -w * .34 + .04, 0, -.05 - sin(t * .9) * .012); r.rot(B.foreL, -.18 - max(0, w) * .3, 0, 0); r.rot(B.foreR, -.18 - max(0, -w) * .3, 0, 0); strike(r, A, GOLEM_ATK);
  s.gk = act * 2.2 + (e.aggro ? .35 : 0);
  // the thrown boulder: torn out of the ground during the wind-up, then a lob to the aimed point (same path as the telegraph)
  let k = .0001, X = 0, Y = -3, Z = 0; const sc = s.fs || e.sc || 1; if (A.ak === 'cast' && e.state === 'windup' && !(d > 0)) { const q = A.wp; if (q < .45) { k = sst(.10, .35, q); X = -1.0; Y = lerp(-.3, 3.55, sst(.12, .42, q)); Z = .55; } else { const u = (q - .45) / .55, wx = lerp(0, (e.ax == null ? e.x : e.ax) - e.x, u) / sc, wz = lerp(0, (e.az == null ? e.z : e.az) - e.z, u) / sc, c = cos(e.yaw), n = sin(e.yaw); k = 1; X = wx * c - wz * n - 1.0 * (1 - u); Z = wx * n + wz * c + .55 * (1 - u); Y = 3.55 + (sin(u * PI) * 5 - u * 3.3) / Math.max(.7, sc); } } r.place(B.stone, X, Y, Z, A.wp * 5, A.wp * 3, 0); r.scl(B.stone, k);
  if (d > 0) { // the light goes out and the rocks fall apart
    const q = sst(0, .34, d), g = q * q; s.gk = 0; for (const L of r.legs) { L.follow = 0; } r.mov(B.hips, 0, -.78 * g, -.10 * g); r.rot(B.hips, .30 * g, .2 * g, .10 * g); r.mov(B.chest, .05 * g, -.22 * g, .06 * g); r.rot(B.chest, .75 * g, .25 * g, .22 * g); r.mov(B.head, .06 * g, -.22 * g, .16 * g); r.rot(B.head, .7 * g, .4 * g, .5 * g); r.mov(B.armL, .06 * g, -.18 * g, .05 * g); r.rot(B.armL, -.9 * g, 0, .55 * g); r.mov(B.armR, -.06 * g, -.20 * g, .05 * g); r.rot(B.armR, -.5 * g, 0, -.65 * g); r.rot(B.foreL, -.5 * g, 0, .3 * g); r.rot(B.foreR, -.6 * g, 0, -.3 * g); }
}
const GOL = { tris: [17800, 4600, 1100], lodK: 2.1, mode: 'rock', aoR: .26, coat: golemCoat, pose: golemPose, rig: biRig };
reg('golem', Object.assign({}, GOL, { resK: 1.25, glow: [1, .44, .12, 1], body: b => golemBody(b), variants: { '': {}, qz_blood_golem: { rock: [.31, .245, .24], rock2: [.24, .15, .15], mossK: 0, glow: [1, .07, .09, 1.25] } } }));
reg('bronzeguard', Object.assign({}, GOL, { resK: 1.25, mode: 'bronze', glow: [.35, 1, .72, .42], body: b => golemBody(b, true), variants: { '': { brz: 1 } }, hardPaint: o => o.mode === 'ember' ? { col: [.55, 1, .8] } : null }));

// ===============================================================================================================
// 竹靈 — bamboo sprite: one old culm that woke up, sheaths and leaves for a coat
// ===============================================================================================================
const CANE = [.33, .42, .17], CANE2 = [.62, .56, .32];
function bambooBody(b) {
  b.bone('hips', null, [0, .42, 0], { flow: [0, 1, 0] }); b.bone('waist', 'hips', [0, .66, 0], { flow: [0, 1, 0] }); b.bone('chest', 'waist', [0, .90, 0], { flow: [0, 1, 0] }); b.bone('head', 'chest', [0, 1.12, 0], { flow: [0, 1, 0] }); b.bone('crown', 'head', [0, 1.44, 0], { flow: [0, 1, 0] });
  b.mirror(() => { b.bone('arm', 'chest', [.115, 1.03, 0], { flow: [.7, -.6, .1] }); b.bone('fore', 'arm', [.30, .82, .05], { flow: [.2, -.8, .5] }); b.bone('hand', 'fore', [.36, .60, .20], { flow: [0, -.8, .5] }); b.bone('thigh', 'hips', [.062, .42, 0], { flow: [0, 1, 0] }); b.bone('shin', 'thigh', [.095, .24, .035], { flow: [0, 1, 0] }); b.bone('foot', 'shin', [.11, .05, .0], { flow: [.4, -.1, .8] }); b.bone('lf', 'chest', [.05, 1.08, -.06], { flow: [.3, -1, -.3] }); });
  // the culm: four internodes with swollen nodes; the top one is the head, split open into a face
  const Y = [.40, .655, .895, 1.125, 1.46], Rr = [.108, .112, .108, .113, .106];
  b.with({ res: .013, k: .012 }, () => {
    for (let i = 0; i < 4; i++) { const bn = ['hips', 'waist', 'chest', 'head'][i]; b.cap(bn, [0, Y[i] + .03, 0], [0, Y[i + 1] - .03, 0], Rr[i], Rr[i + 1], { k: .004, tag: 'culm' }); }
    for (let i = 0; i < 5; i++) { const bn = ['hips', 'waist', 'chest', 'head', 'head'][i]; b.ring(bn, [0, Y[i] + .008, 0], Rr[i] - .006, .017, { k: .010, tag: 'node' }); b.ring(bn, [0, Y[i] - .020, 0], Rr[i] - .002, .008, { k: .008, tag: 'node' }); }
    b.sdf('head', [0, 1.52, 0], .2, (x, y, z) => { const a = Math.atan2(x, z), h = 1.485 + .035 * sin(a * 3 + 1) + .025 * sin(a * 7); return max(-(y - h), Math.hypot(x, z) - .4); }, { cut: true, k: .006 }); b.cap('head', [0, 1.38, 0], [0, 1.60, 0], .089, .092, { cut: true, k: .004 });      // broken, hollow top
  });
  b.mirror(() => {
    b.with({ res: .0055, k: .005, tag: 'face' }, () => { b.cap('head', [.008, 1.350, .112], [.082, 1.382, .078], .012, .007, { k: .008 }); b.ell('head', [.046, 1.333, .100], [.031, .017, .034], { rot: [0, .42, .24], cut: true, k: .004 }); b.point('eyeB', [.046, 1.333, .085]); });
    b.ball('head', [.043, 1.332, .076], [.024, .014, .013], { mode: 'ember', col: [.80, 1, .40], em: .45, ao: false, lod: 2, seg: 5 });
    b.cane(['arm', 'arm', 'fore'], [[.10, 1.03, 0], [.21, .94, .02], [.30, .82, .05]], .030, .026, 2, { col: CANE, col2: [.40, .48, .20], sides: 9 }); b.cane(['fore', 'fore', 'hand'], [[.30, .82, .05], [.345, .71, .12], [.36, .60, .20]], .026, .021, 2, { col: CANE, col2: [.42, .50, .22], sides: 9 });
    b.with({ res: .012, k: .014 }, () => { b.ell('hand', [.362, .585, .208], [.026, .034, .026], { tag: 'root' }); for (let i = 0; i < 4; i++) { const u = i / 3 - .5; b.tube('hand', [[.362 + u * .03, .575, .215], [.372 + u * .09, .515, .245 + .01 * i], [.366 + u * .11, .455, .262 + .012 * i]], [.011, .009, .003], { seg: 4, res: .009, tag: 'root', k: .008 }); }
      b.cap(['hips', 'thigh'], [.055, .44, 0], [.095, .24, .035], .056, .050, { tag: 'root' }); b.cap(['thigh', 'shin'], [.095, .25, .035], [.11, .06, 0], .050, .060, { tag: 'root' }); for (let i = 0; i < 6; i++) { const a = -2.2 + i * .88, l = .13 + .035 * sin(i * 5), x = sin(a), z = cos(a); b.tube('foot', [[.11 + x * .02, .075, z * .02], [.11 + x * .07, .045, z * .07], [.11 + x * l, .004, z * l]], [.030, .021, .006], { seg: 5, tag: 'root', k: .014 }); } });
  });
  b.sdf('head', [0, 1.225, .10], .08, (x, y, z) => { const u = x / .060, m = y - 1.232 + .022 * u * u + .009 * Math.abs(((x * 42 + 9.5) % 1) - .5) * 2 - .004; return max(abs(m) - .010 * (1 - u * u * .85), abs(x) - .058, abs(z - .10) - .035); }, { cut: true, k: .003, res: .0055, tag: 'face' });
  for (const [x0, y0, x1, y1, bn] of [[.03, 1.14, .055, 1.06, 'chest'], [-.06, 1.30, -.085, 1.42, 'head'], [-.03, .88, -.05, .74, 'waist']]) b.box(bn, [(x0 + x1) / 2, (y0 + y1) / 2, .104], [.0028, abs(y1 - y0) / 2, .03], .001, { rot: [0, 0, (x0 - x1) / (y1 - y0) * -1], cut: true, k: .003, res: .008, tag: 'face' });
  // papery culm sheaths, sprays of leaves on the crown, the shoulders and the back
  const sheath = (bn, y, a, r, h, w, id) => b.surf(4, 5, (u, v) => { const q = (u - .5) * 2 * w * (1 - v * v * .92), o = r + .004 + .05 * v * v * v; return [sin(a + q) * o, y + h * v, cos(a + q) * o]; }, { bone: bn, mode: 'weave', col: [.52, .43, .25], col2: [.40, .28, .15], rough: .7, trans: .35, t: (u, v) => v * .35, uv: (u, v) => [u * .1, v * h], lod: 1 }); sheath('hips', .40, 2.2, .114, .24, 1.2, 0); sheath('waist', .66, -1.7, .118, .26, 1.2, 1); sheath('chest', .90, 1.5, .114, .22, 1.0, 2); sheath('head', 1.13, PI - .3, .118, .34, 1.3, 3); sheath('hips', .42, -.9, .110, .19, 1.0, 4);
  const L = [], rd = rng(21), spray = (bn, p, d, n, l, sz) => { b.pole(bn, [p, add3(add3(p, d, l * .5), [0, .02, 0]), add3(add3(p, d, l), [0, -.05, 0])], [.0075, .005, .0025], { mode: 'cane', rough: .4, col: CANE, sides: 4, seg: 4, lod: 1 }); for (let i = 0; i < n; i++) { const t = .35 + .65 * (i + .3) / n, a = i * 2.2, dd = norm3([d[0] + sin(a) * .75, d[1] * .4 - .30 + cos(a) * .35, d[2] + cos(a * 1.3) * .75]); L.push({ b: bn, p: add3(add3(p, d, l * t), [0, .02 - .07 * t * t, 0], 1), d: dd, n: [dd[0] * .2, 1, dd[2] * .2], l: sz * (.8 + .5 * rd()), w: sz * .075, c: .28, f: .4, t: rd(), s: b.s }); } };
  for (let i = 0; i < 9; i++) { const a = i * .698 + .2, e = .35 + .55 * (i % 3) / 2; spray('crown', [sin(a) * .095, 1.45, cos(a) * .095], norm3([sin(a), e + .3, cos(a)]), 9, .34, .20); }
  b.mirror(() => { spray('lf', [.10, 1.10, -.05], norm3([.8, .35, -.4]), 9, .24, .17); spray('lf', [.07, 1.08, -.11], norm3([.35, .2, -1]), 8, .24, .18); spray('fore', [.33, .75, .09], norm3([.9, .2, -.2]), 6, .15, .13); spray('hips', [.12, .66, .0], norm3([.9, -.1, .3]), 6, .13, .14); });
  // two younger culms grown from the same root, one of them cut off
  for (const [x, z, h, r, lean, bn] of [[-.115, -.085, 1.30, .034, -.10, 'waist'], [.10, -.115, .98, .042, .05, 'waist'], [-.05, -.15, 1.62, .022, -.02, 'waist']]) { b.cane(['hips', bn, 'chest'], [[x * .8, .34, z * .8], [x, .70, z], [x + lean, h, z - .05]], r * 1.12, r * .82, Math.round(h * 5), { col: CANE, col2: [.40, .46, .22], sides: 8, lod: 2 }); for (let i = 0; i < 3; i++) spray('chest', [x + lean * (.5 + i * .25), .62 * h + i * .18 * h, z - .03], norm3([Math.sign(x) * .8, .3, -.5 + i * .5]), 7, .20, .16); }
  b.leaves(L, { col: [.17, .27, .075], col2: [.40, .48, .17], rough: .42, trans: .8, lod: 2 });
}
function bambooCoat(v) {
  if (v.w('root') > .5) { v.mode = 'timber'; v.base([.40, .33, .20]).mix([.24, .19, .12], v.fbm(9, 2)).mul(.7 + .4 * v.ao); v.mark([.24, .28, .10], sst(.4, .8, v.fbm(4, 7)) * .8); v.rough = .8; return; }
  const n = v.fbm(3, 1); v.base(CANE).mix([.26, .36, .15], n).mix([.50, .56, .42], v.w('node') * .55).mix([.16, .17, .09], v.w('node') * sst(.6, .3, v.ao) * .6); v.rough = .3; v.mark(CANE2, clamp(.12 + .40 * sst(.50, .75, v.fbm(3, 9)) + .25 * sst(.6, .35, v.ao) * v.w('node'), 0, .5)); 
  v.mode = 'cane'; const r = Math.hypot(v.x, v.z); if (r < .093 && v.y > 1.3 || v.w('face') > .5 && v.ao < .62) { v.mode = 'timber'; v.base([.60, .50, .30]).mul(.35 + .6 * v.ao); v.r2 = .3; v.g2 = .22; v.b2 = .12; v.pat = .3; v.em = .5 * v.near('eyeB', .012, .035); }
}
const BAM_ATK = {
  cast: { chest: [-.16, 0, 0, .20, 0, 0], waist: [-.10, 0, 0, .10, 0, 0], head: [-.20, 0, 0, .16, 0, 0], armL: [-2.2, .1, .5, -1.2, .1, .1], armR: [-2.2, -.1, -.5, -1.2, -.1, -.1], foreL: [-.5, 0, 0, 0, 0, 0], foreR: [-.5, 0, 0, 0, 0, 0] },
  bite: { waist: [-.10, .30, 0, .22, -.35, 0], chest: [-.12, .45, 0, .25, -.55, 0], head: [0, -.5, 0, .05, .6, 0], armR: [-1.9, -.3, -.9, -1.25, .5, .1], foreR: [-1.0, 0, 0, .1, 0, 0], armL: [.3, 0, .4, .5, 0, .4] }
}; BAM_ATK.any = BAM_ATK.bite;
function bambooPose(r, A, e) {
  const B = r.B, s = AN.biped(r, A, e, { stride: .62, lift: .09 }), t = A.t, d = A.die, fl = A.fl || 0, w = s.arm, p = s.ph * TAU, bend = r.spring(-A.pull * .16 + A.hit * .22 - fl * .25 + s.vz * .03, 2.0, .22), sd = r.spring(sin(t * .8) * .03 + s.turn * .04, 1.4, .25);
  r.mov(B.hips, 0, s.bob * .8 + abs(sin(p)) * .02 * s.run, 0); r.rot(B.hips, 0, sin(p) * .18 * s.run, sin(p) * .09 * s.run); for (const q of [B.waist, B.chest]) r.rot(q, bend * .8, -w * .1, -sd - sin(p) * .05 * s.run); r.rot(B.head, bend * .6 + sin(t * 1.1) * .03, 0, -sd * 1.2); look(r, A, B.head, .7);
  r.rot(B.crown, -bend * 1.4 + sin(t * 1.7) * .05, 0, sd * 1.6 + sin(t * 1.3) * .05); for (const [q, m] of [['L', 1], ['R', -1]]) { r.rot(B['arm' + q], m * w * .55 + sin(t * 1.2 + m) * .05, 0, m * (.05 + .05 * sin(t * 1.4))); r.rot(B['fore' + q], -.15 - max(0, m * w) * .4, 0, 0); r.rot(B['hand' + q], sin(t * 1.9 + m) * .12, 0, 0); r.rot(B['lf' + q], bend * -1.5 + sin(t * 1.6 + m) * .06, 0, m * .06 * sin(t * 2.1)); }
  strike(r, A, BAM_ATK); s.gk = max(A.pull, A.hit) * 2; if (d > 0) { const q = AN.fall(r, A, B.hips, .42, .10, s.side || 1); const lo = s.side > 0; r.rot(B.waist, 0, 0, -.12 * q); r.rot(B.armL, (lo ? -.6 : -1.1) * q, 0, (lo ? .5 : -.1) * q); r.rot(B.armR, (lo ? -1.1 : -.4) * q, 0, (lo ? .1 : -.5) * q); s.gk = 0; }
}
reg('bamboo', { resK: 1.7, tris: [18000, 2800, 750], lodK: 1.6, mode: 'cane', aoR: .07, thinR: .015, glow: [.62, 1, .32, .9], body: bambooBody, coat: bambooCoat, pose: bambooPose, rig: biRig });

// ===============================================================================================================
// 楓妖 — maple wisp: a hooded cloak of autumn leaves round a flame that is really a flame (raymarched)
// ===============================================================================================================
function leafBody(b) {
  b.bone('body', null, [0, .72, 0], { flow: [0, 1, 0] }); b.bone('hood', 'body', [0, 1.02, 0], { flow: [0, 1, 0] }); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; b.bone('s' + i, 'body', [sin(a) * .15, .66, cos(a) * .14], { flow: [0, -1, 0] }); b.bone('q' + i, 's' + i, [sin(a) * .21, .42, cos(a) * .20], { flow: [0, -1, 0] }); }
  b.mirror(() => { b.bone('arm', 'body', [.13, .88, .02], { flow: [.8, -.5, .2] }); b.bone('hand', 'arm', [.31, .74, .10], { flow: [.5, -.6, .5] }); }); for (let i = 0; i < 7; i++) b.bone('o' + i, null, [0, .75, 0]);
  const L = [], rd = rng(31), put = (bn, p, d, n, l, t, c) => L.push({ b: bn, p, d: norm3(d), n: norm3(n), l, t, c, s: b.s });
  // cloak: overlapping rows of leaves hanging from the shoulders, longest at the hem; open in front
  for (let k = 0; k < 6; k++) { const v = k / 5, y = .97 - .62 * v, R0 = .125 + .16 * Math.pow(v, .8), m = 7 + k * 2; for (let i = 0; i < m; i++) { const a = (i + (k & 1) * .5) / m * TAU + .1 * rd(), x = sin(a), z = cos(a); if (z > .80 && v < .9) continue; const s = Math.round(a / TAU * 6) % 6, bn = v < .3 ? 'body' : v < .62 ? ['s' + s, 's' + s, 0] : ['s' + s, 'q' + s, clamp((v - .5) * 2, 0, 1)]; put(bn, [x * R0, y + .03 * rd(), z * R0 * .93], [x * (.25 + .5 * rd()) + (rd() - .5) * .35, -1, z * (.25 + .5 * rd())], [x + (rd() - .5) * .5, .35, z + (rd() - .5) * .5], .14 + .05 * v + .07 * rd(), rd(), .1 + .5 * rd()); } }
  // hood: leaves laid like scales from the peak down to the shoulders, a dark opening in front, twig antlers
  for (let k = 0; k < 4; k++) { const m = 5 + k * 2, y = 1.30 - k * .085, R0 = .035 + k * .038; for (let i = 0; i < m; i++) { const a = (i + (k & 1) * .5) / m * TAU + PI, x = sin(a), z = cos(a); if (k > 0 && z > (k > 1 ? .42 : .80)) continue; put('hood', [x * R0, y, z * R0 - .012 + k * .004], [x * .62, k > 1 && z > .2 ? -.8 : -1, z * .62], [x, .5, z], .145 + .02 * k + .03 * rd(), .15 + .7 * rd(), .30); } }
  put('hood', [0, 1.285, .03], [.05, -.30, 1], [0, 1, .3], .15, .6, .5); b.ball('hood', [0, 1.10, .0], [.088, .13, .085], { mode: 'iron', col: [.05, .03, .025], rough: .95, metal: 0, ao: false, seg: 7, lod: 2 });
  b.mirror(s => { b.pole('hood', [[.03, 1.27, -.02], [.085, 1.40, -.05], [.115, 1.53, -.03], [.17, 1.63, -.05]], [.012, .009, .007, .002], { col: [.24, .17, .12], sides: 5, seg: 7, knob: .4, seed: s, lod: 2 }); b.pole('hood', [[.10, 1.46, -.045], [.16, 1.50, .01], [.19, 1.57, .03]], [.007, .005, .0015], { col: [.24, .17, .12], sides: 4, seg: 3, lod: 1 }); put('hood', [.165, 1.625, -.05], [.4, .5, .2], [-.3, .8, .4], .085, .8, .4); put('hood', [.185, 1.565, .03], [.6, .1, .6], [-.1, 1, 0], .075, .3, .4); });
  b.mirror(s => { b.pole(['arm', 'arm', 'hand'], [[.10, .89, .01], [.22, .84, .03], [.31, .74, .10], [.34, .66, .16]], [.017, .013, .012, .006], { mode: 'bark', col: [.20, .14, .10], sides: 6, seg: 7, knob: .5, seed: s, lod: 2 }); for (let i = 0; i < 4; i++) { const u = i / 3 - .5; b.pole('hand', [[.335, .675, .15], [.36 + u * .07, .62, .20 + u * .02], [.355 + u * .10, .555, .225 + u * .03]], [.007, .005, .0015], { mode: 'bark', col: [.18, .12, .09], sides: 5, seg: 3, lod: 0 }); } for (let i = 0; i < 5; i++) put(i < 3 ? 'arm' : 'hand', [.12 + i * .045, .885 - i * .035, .02 + i * .018], [.5, -.9 + .2 * rd(), -.35 + .5 * rd()], [.5, .5, -.6], .13 + .03 * rd(), rd(), .3); });
  for (let i = 0; i < 7; i++) put('o' + i, [0, .75, 0], [0, 1, 0], [0, 0, 1], .085 + .03 * rd(), rd(), .5);
  b.maple(L, { col: [.36, .060, .030], col2: [.60, .24, .055], rough: .5, trans: .9, em: .55, lod: 2 });
  b.mirror(() => b.ball('hood', [.038, 1.130, .080], [.023, .013, .012], { rot: [0, .3, .25], mode: 'ember', col: [1, .80, .36], em: 1, ao: false, lod: 2, seg: 4 })); b.volume('body', LEAFV);
}
const LEAFV = { kind: 1, c: [0, .76, 0], r: [.27, .62, .26], dens: 6.5, freq: 1.5, speed: .75, c0: [1, .80, .42], c1: [.95, .38, .08], c2: [.70, .11, .03] };
function wispOrbit(r, A, n, R, y, sp, k) { const t = A.t * sp; for (let i = 0; i < n; i++) { const a = t + i * TAU / n + sin(i * 7) * .4, q = R * (1 + .25 * sin(i * 3.1 + t * .7)) * (1 + .5 * k); r.place(r.B['o' + i], sin(a) * q, y + sin(t * 1.3 + i * 2.3) * .28 + k * .1, cos(a) * q, sin(t * 1.7 + i) * 1.2, a + t * .6, cos(t * 1.1 + i * 2) * 1.2); r.scl(r.B['o' + i], 1 - (A.die || 0) * .5); } }
const WISP_ATK = {
  cast: { armL: [-1.5, -.4, .9, -1.0, .6, .1], armR: [-1.5, .4, -.9, -1.0, -.6, -.1], handL: [-.6, 0, 0, .1, 0, 0], handR: [-.6, 0, 0, .1, 0, 0], body: [-.22, 0, 0, .32, 0, 0], hood: [-.15, 0, 0, .1, 0, 0] },
  slam: { armL: [-.5, 0, 1.5, .1, 0, .5], armR: [-.5, 0, -1.5, .1, 0, -.5], body: [-.12, 0, 0, .15, 0, 0], hood: [-.35, 0, 0, .25, 0, 0] }
}; WISP_ATK.any = WISP_ATK.cast;
function leafPose(r, A, e) {
  const B = r.B, s = r.st, t = A.t, d = A.die, act = max(A.pull, A.hit), v = r.spring(clamp(s.vz * .11, -.3, .5), 1.2, .5), tw = r.spring(s.turn * .1, 1, .4);
  r.mov(B.body, 0, sin(t * 1.7) * .045 - d * .5, 0); r.rot(B.body, v * .7 - (A.fl || 0) * .3, tw * .3 + (A.ak === 'slam' ? A.pull * 1.2 - A.hit * 2.6 : 0), -s.vx * .06 + sin(t * 1.1) * .03); r.rot(B.hood, -v * .4, 0, sin(t * .9) * .05); look(r, A, B.hood, .6);
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6, x = sin(a), z = cos(a), f = .10 * sin(t * 2.1 + i * 1.3) + act * .55 - .05; r.rot(B['s' + i], v * .8 - f * z, 0, f * x); r.rot(B['q' + i], v * .7 - f * z * 1.1 - .12 * sin(t * 2.1 + i * 1.3 - .9) * z, 0, f * x * 1.1 + .12 * sin(t * 2.1 + i * 1.3 - .9) * x); }
  r.rot(B.armL, sin(t * 1.3) * .10 + v * .6, 0, .10 * sin(t * 1.6)); r.rot(B.armR, sin(t * 1.3 + 2) * .10 + v * .6, 0, -.10 * sin(t * 1.6 + 1)); strike(r, A, WISP_ATK); wispOrbit(r, A, 7, .42, .74, .8 + act * .4, act); s.gk = act * 1.6;
  if (d > 0) { const q = sst(0, .4, d); r.rot(B.body, .5 * q, 0, .3 * q); for (let i = 0; i < 6; i++) r.rot(B['s' + i], 0, 0, .3 * q); s.gk = 0; }
}
reg('leafwisp', { tris: [1, 1, 1], lodK: .8, mode: 'maple', glow: [1, .42, .10, .6], vol: LEAFV, body: leafBody, pose: leafPose });

// ===============================================================================================================
// 冰魄 — ice spirit: a figure of clear ice, shard by shard, trailing frost
// ===============================================================================================================
const ICEV = { kind: 2, c: [0, .62, 0], r: [.44, .72, .44], dens: 5, freq: 1.5, speed: .16, c0: [.96, .99, 1], c1: [.70, .86, .95], c2: [.48, .68, .84] };
function iceBody(b) {
  b.bone('body', null, [0, .82, 0], { flow: [0, 1, 0] }); b.bone('hood', 'body', [0, 1.08, 0], { flow: [0, 1, 0] }); b.bone('tail', 'body', [0, .64, 0], { flow: [0, -1, 0] }); b.bone('tail1', 'tail', [0, .36, .0], { flow: [0, -1, 0] }); b.mirror(() => { b.bone('arm', 'body', [.19, .95, 0], { flow: [.5, -.8, .1] }); b.bone('hand', 'arm', [.31, .72, .08], { flow: [.2, -.9, .3] }); }); for (let i = 0; i < 7; i++) b.bone('o' + i, null, [0, .75, 0]);
  const R = (bn, c, r, seed, rot, o) => b.rock(bn, c, r, seed, Object.assign({ rot, k: .004, tag: 'ice', bev: min(r[0], r[1], r[2]) * .05, n: 11 }, o));
  b.with({ res: .017 }, () => {
    R('body', [0, .92, .01], [.125, .17, .10], 3, [.05, .2, 0]); R('body', [.0, .76, 0], [.085, .13, .075], 4, [0, .5, 0]); b.mirror(s => { R('body', [.115, 1.005, -.005], [.10, .075, .085], s > 0 ? 5 : 6, [.1, 0, -.5]); R('arm', [.235, .90, .015], [.055, .135, .055], s > 0 ? 7 : 8, [.12, 0, .45]); R('hand', [.325, .665, .10], [.042, .15, .042], s > 0 ? 9 : 10, [-.35, 0, .12], { n: 9 }); });
    R('hood', [0, 1.165, .015], [.085, .115, .09], 11, [.12, .2, 0], { res: .013 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2, x = sin(a), z = cos(a), l = .20 + .07 * sin(i * 4); b.gem(i % 2 ? 'tail' : 'body', [x * .085, .76, z * .075], [x * (.19 + .02 * (i % 3)), .60 - l, z * (.18 + .02 * (i % 3))], .046, { mode: 'ice', col: [.46, .72, .85], rough: .1, lod: 2, sides: 5, shoulder: .55, low: .2 }); b.gem(i % 2 ? 'body' : 'tail', [sin(a + .35) * .07, .74, cos(a + .35) * .06], [sin(a + .35) * .13, .50 - l * .8, cos(a + .35) * .12], .034, { mode: 'ice', col: [.46, .72, .85], rough: .1, lod: 1, sides: 5, shoulder: .6, low: .2 }); }       // skirt of blades
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .6; b.gem('tail1', [sin(a) * .04, .50, cos(a) * .04], [sin(a) * .035, .04 + .09 * (i % 2), cos(a) * .035], .036, { mode: 'ice', col: [.46, .72, .85], rough: .1, lod: 2, sides: 5, shoulder: .5, low: .25 }); }
    b.mirror(() => b.sdf('hood', [.034, 1.168, .09], .04, (x, y, z) => max(abs((y - 1.168) - .25 * (x - .034)) - .0065 * (1 - Math.pow((x - .034) / .026, 2)), abs(x - .034) - .025, abs(z - .10) - .03), { cut: true, k: .003, res: .008 }));
  });
  const G = (bn, a, c, r, o) => b.gem(bn, a, c, r, Object.assign({ mode: 'ice', col: [.46, .72, .85], col2: [.86, .95, 1], rough: .1, lod: 2, sides: 6 }, o));
  for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 3.6 + PI, x = sin(a), z = cos(a), l = .17 + .12 * cos((i / 8 - .5) * 3); G('hood', [x * .055, 1.21, z * .055 - .01], [x * (.10 + .04 * (i % 2)), 1.235 + l, z * .13 - .02], .021 + .006 * (i % 2)); }     // crown
  G('hood', [0, 1.225, .075], [0, 1.36, .10], .015); b.mirror(() => { G('body', [.13, 1.04, -.03], [.27, 1.22, -.10], .034); G('body', [.16, 1.02, -.05], [.36, 1.10, -.12], .028); G('body', [.09, 1.02, -.07], [.17, 1.25, -.17], .026); for (let i = 0; i < 4; i++) G('hand', [.33 + (i / 3 - .5) * .05, .56, .145], [.335 + (i / 3 - .5) * .10, .42 + .02 * (i % 2), .20], .011, { lod: 1 }); b.ball('hood', [.034, 1.168, .076], [.020, .006, .008], { mode: 'ember', col: [.70, .93, 1], em: 1, ao: false, lod: 2, seg: 4 }); });
  G('body', [0, .83, .0], [0, 1.03, .0], .035, { mode: 'ember', col: [.55, .85, 1], em: .5, ao: false });
  for (let i = 0; i < 7; i++) G('o' + i, [0, .68, 0], [.01, .83 + .02 * (i % 3), 0], .020 + .006 * (i % 2), { ao: false }); b.volume('tail', ICEV);
}
function icePose(r, A, e) {
  const B = r.B, s = r.st, t = A.t, d = A.die, act = max(A.pull, A.hit), v = r.spring(clamp(s.vz * .10, -.3, .45), 1.1, .5);
  r.mov(B.body, 0, sin(t * 1.6) * .05 - d * .35, 0); r.rot(B.body, v * .6 - (A.fl || 0) * .3, sin(t * .5) * .06 + (A.ak === 'slam' ? A.pull * .6 - A.hit * 3.8 : 0), -s.vx * .05); r.rot(B.hood, -v * .4, 0, sin(t * .8) * .04); look(r, A, B.hood, .7); r.rot(B.tail, v * .6 + sin(t * 1.4) * .05, t * .0, cos(t * 1.1) * .05); r.rot(B.tail1, v * .8 + sin(t * 1.4 - .8) * .08, 0, cos(t * 1.1 - .8) * .08);
  r.rot(B.armL, sin(t * 1.2) * .06 + v * .5, 0, .05 * sin(t * 1.5)); r.rot(B.armR, sin(t * 1.2 + 2) * .06 + v * .5, 0, -.05 * sin(t * 1.5 + 1)); strike(r, A, WISP_ATK); wispOrbit(r, A, 7, .46, .80, .55 + act * .6, A.ak === 'slam' ? A.hit * 3 : act * .5); s.gk = act * 2.2;
  if (d > 0) { const g = sst(.02, .4, d); s.gk = 0; r.mov(B.hood, .12 * g, -.30 * g * g, .14 * g); r.rot(B.hood, 1.2 * g, .3, .5 * g); r.mov(B.armL, .22 * g, -.3 * g * g, 0); r.rot(B.armL, 0, 0, 1.4 * g); r.mov(B.armR, -.22 * g, -.3 * g * g, .05); r.rot(B.armR, .4 * g, 0, -1.3 * g); r.mov(B.tail, 0, -.12 * g, -.12 * g); r.rot(B.tail, -.8 * g, 0, .3 * g); }
}
reg('icewisp', { tris: [8000, 2400, 700], lodK: 1, mode: 'ice', aoR: .06, glow: [.55, .86, 1, .8], vol: ICEV, body: iceBody, coat: v => { v.base([.42, .68, .82]).mix([.60, .82, .92], v.n(6, 2)); v.rough = .12; v.mark([.9, .95, 1], clamp(.25 + .5 * v.ny * sst(.4, .7, v.fbm(4, 3)), 0, 1)); v.em = .15; }, pose: icePose, fx: novaFx,
  variants: { '': {}, qz_frost_spirit: { scale: 1.12, glow: [.45, .75, 1, 1.1], vol: { dens: 7, c1: [.62, .80, .95], c2: [.40, .58, .82] } } } });
// ground ring of the ice nova: drawn at the radius of the telegraph
function novaFx(e, A, g) { if (A.ak !== 'slam' || A.hit < .05) return; const n = 14; for (let i = 0; i < n; i++) { const a = i * TAU / n + (e.seed || 0) * 6, q = 1.2 + A.hit * 1.5; g.gatR(g.CRY, sin(a) * q, -.75, cos(a) * q, cos(a) * .5, 0, -sin(a) * .5, .10, .34 * A.hit, .10, [.75, .92, 1], .5, .5 * A.hit); } }

KIT.sp = { reg, wispOrbit, strike, look, hang, chainOf, chains, charm, biRig, lerp };      // shared with 75-mobs-armoured.js
