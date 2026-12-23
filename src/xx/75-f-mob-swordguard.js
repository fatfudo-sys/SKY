// 75-f-mob-swordguard.js — 古劍侍 qz_sword_guard on XX.mobKit (model 'swordguard'): the empty armour that still guards the tomb of an ancient sword cultivator.
// Verdigris bronze and dark iron lamellae laced over grey silk, a closed helm with a cold light behind the slit, a long bronze jian in the right hand and
// a broad plate shaped like a sword's guard on the left forearm. 2.0 m. Guide: docs/modules/mobkit.md (section 古劍侍).
// Also here: KIT.arm = helpers for laced armour (lamellae set one by one on any sheet), used by 75-g-mob-bloodsoldier.js.
const XX = window.XX, KIT = XX.mobKit; if (!KIT || !KIT.sp) return;
const { sst, clamp, norm3, cross3, mix3, spl, noise3 } = KIT.math, { add3, sub3, dot3, len3, rng } = KIT.vec, { reg, chains, biRig, lerp } = KIT.sp, AN = KIT.anim, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2;

// ===============================================================================================================
// laced armour
// ===============================================================================================================
// contact shadow of the part added last: fn(x, y, z) → 0..1, x ≥ 0 on the creature's left. The kit only knows occlusion by volumes; def.coat calls KIT.arm.bake(v) once
const shade = (b, fn) => { const h = b.hard[b.hard.length - 1], n = h.P.length / 3, a = h.A0 = new Float32Array(n), s = b.s; for (let i = 0; i < n; i++) a[i] = clamp(typeof fn === 'number' ? fn : fn(h.P[i * 3] * s, h.P[i * 3 + 1], h.P[i * 3 + 2]), .05, 1); return h; };
const bake = v => { if (v.i === 0) for (const h of v.b.hard) if (h.A0) h.AO.set(h.A0); };
const LAM = [[-1, -1], [1, -1], [1, .62], [.55, 1], [-.55, 1], [-1, .62]];      // outline of one plate, y down, lower corners cut
// single plates on the sheet fn(u, v) (v runs down): nu × nv of them, every one a bevelled piece of its own that laps over the row below.
// o: mats [{share, …part options}] one part per metal; bw(u, v) → [boneA, boneB, w]; keep(u, v, i, j) false = lost; loose = share hanging crooked; th thickness, tilt; cord colour or null; dark = shade of the upper edge
function* lamellae(b, nu, nv, fn, o) {
  const M = o.mats.map(m => Object.assign(b._h(Object.assign({}, m, { share: undefined }), { mode: 'bronze', lod: 2, ao: false, rough: .5, metal: .5 }), { I1: [], I2: [], A0: [] })), rd = rng(o.seed || 3), bw = o.bw || (() => [o.bone, o.bone, 0]), e = .004;
  const C = o.cord ? Object.assign(b._h({ mode: 'silk', col: o.cord, col2: o.cord, trans: 0, rough: .9, lod: 0, ao: false }), { A0: [] }) : null, th = o.th || .0045, s = b.s;
  const put = (h, p, n, t, k, B) => { h.P.push(...b._p(p)); h.N.push(...b._d(n)); h.T.push(0, -1, 0); h.C.push(t); h.U.push(p[0] + p[2], p[1]); h.B.push(B[0], B[1], B[2]); h.A0.push(k); return h.P.length / 3 - 1; };
  const tri = (I, x, y, z) => s > 0 ? I.push(x, y, z) : I.push(x, z, y);
  let np = 0; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (++np % 16 === 0) yield;
    const r0 = rd(), r1 = rd(), r2 = rd(), r3 = rd(), u = (i + .5 + (o.brick ? (j & 1) * .5 - .25 : 0)) / nu, v = (j + .5) / nv; if (o.keep && !o.keep(u, v, i, j, r3)) continue;
    let c = fn(u, v), du = sub3(fn(u + e, v), fn(u - e, v)), dv = sub3(fn(u, v + e), fn(u, v - e)); const w = len3(du) / (2 * e) / nu * .53, l = len3(dv) / (2 * e) / nv * .64; let X = norm3(du), Y = norm3(dv), N = norm3(cross3(Y, X)); if (o.out && dot3(N, o.out(c)) < 0 || !o.out && dot3(N, [c[0] - (o.cx || 0), 0, c[2] - (o.cz || 0)]) < 0) N = N.map(q => -q);
    const lo = r2 < (o.loose || 0) ? 1 : 0, an = (r1 - .5) * (lo ? .85 : .07), tl = (o.tilt == null ? .16 : o.tilt) + (r0 - .5) * .10 + lo * .22, yw = .10 + (r3 - .5) * .10; let X1 = add3(X.map(q => q * cos(an)), Y, sin(an)), Y1 = add3(Y.map(q => q * cos(an)), X, -sin(an)); Y1 = norm3(add3(Y1, N, tl)); X1 = norm3(add3(X1, N, yw)); N = norm3(sub3(N, add3(Y1.map(q => q * dot3(N, Y1)), X1, dot3(N, X1)))); c = add3(add3(c, N, th * (1.2 + .5 * r0)), Y1, lo * l * .25);
    let q = 0, a = r1, mi = 0; for (let m = 0; m < o.mats.length; m++) { a -= o.mats[m].share == null ? 1 : typeof o.mats[m].share === 'function' ? o.mats[m].share(u, v) : o.mats[m].share; mi = m; if (a < 0) break; } const h = M[mi]; q = clamp(r0 * .8 + (o.wear || 0), 0, 1);
    const W = bw(u, v), B = [b._b(W[0])[0], b._b(W[1])[0], W[2] || 0], dk = o.dark == null ? .42 : o.dark, sh = y => lerp(dk, 1, sst(-1, .25, y)) * (o.ao ? o.ao(u, v) : 1), at = (x, y, z) => add3(add3(add3(c, X1, x * w), Y1, y * l), N, z);
    const F = LAM.map(p => put(h, at(p[0] * .86, p[1] * .90, th), norm3(add3(add3(N, X1, p[0] * .22), Y1, p[1] * .16)), q, sh(p[1]), B)); for (let k = 1; k < 5; k++) tri(h.I, F[0], F[k + 1], F[k]);
    for (const I of o.far === false ? [h.I1] : [h.I1, h.I2]) { tri(I, F[0], F[3], F[1]); tri(I, F[0], F[4], F[3]); }
    for (let k = 0; k < 6; k++) { const p = LAM[k], z = LAM[(k + 1) % 6]; if (k === 0) continue; const n = norm3(add3(add3(add3(N.map(q => q * .55), X1, (p[0] + z[0]) * .6), Y1, (p[1] + z[1]) * .6), N, 0)), a = put(h, at(p[0] * .86, p[1] * .90, th), n, min(1, q + .35), sh(p[1]), B), d = put(h, at(z[0] * .86, z[1] * .90, th), n, min(1, q + .35), sh(z[1]), B), f = put(h, at(z[0], z[1], -th * .8), n, q, sh(z[1]) * .7, B), g = put(h, at(p[0], p[1], -th * .8), n, q, sh(p[1]) * .7, B); tri(h.I, a, d, f); tri(h.I, a, f, g); }
    if (C && !lo) for (const x of [-.40, .40]) { const k = [[-.10, -.35], [.10, -.35], [.10, .42], [-.10, .42]].map(z => put(C, at(x + z[0], z[1], th * 1.35), N, r0, .75, B)); tri(C.I, k[0], k[2], k[1]); tri(C.I, k[0], k[3], k[2]); }
  }
  if (C && !C.I.length) b.hard.splice(b.hard.indexOf(C), 1); for (const h of M) if (!h.I.length) b.hard.splice(b.hard.indexOf(h), 1); return M;
}
// rim along a list of points: a bead of bronze that closes the edge of a sheet
const bead = (b, bn, pts, r, o) => b.pole(bn, pts, [r, r, r], Object.assign({ mode: 'bronze', col: BRZ, col2: BRZ2, rough: .45, metal: .66, sides: 5, seg: (pts.length - 1) * 2, lod: 1 }, o));
const arc = (n, f) => { const P = []; for (let i = 0; i <= n; i++) P.push(f(i / n)); return P; };
// a cushion of moss: green on top, earth below
const moss = (b, bn, p, r, o) => b.ball(bn, p, r, Object.assign({ mode: 'rock', col: [.21, .20, .13], col2: [.27, .33, .13], rough: 1, seg: 4, lod: 1, ao: false }, o));
// look at the player within what a neck allows
const gaze = (r, A, i, k) => { if (A.look > 0) r.rot(i, clamp(A.lookPitch || 0, -.4, .4) * k * A.look, clamp(A.lookYaw || 0, -1.1, 1.1) * k * A.look, 0); };
// a piece that has come loose: solve the figure once, then carry the bone by the amount q (0..1) to the place [x, y above the ground, z] and the turn [rx, ry, rz]
const M9 = new Float64Array(9);
const lay = (r, i, q, x, y, z, rx, ry, rz) => {
  if (q <= 0) return; const P = r.P, R = r.R, o = i * 9, k = i * 3, g = q * q; KIT.math.eul(rx, ry, rz, M9); P[k] += (x - P[k]) * q; P[k + 2] += (z - P[k + 2]) * q; P[k + 1] += (y + r.floor(P[k], P[k + 2]) - P[k + 1]) * g; for (let j = 0; j < 9; j++) R[o + j] += (M9[j] - R[o + j]) * q;
  let l = Math.hypot(R[o], R[o + 3], R[o + 6]) || 1; for (let j = 0; j < 9; j += 3) R[o + j] /= l; const d = R[o] * R[o + 1] + R[o + 3] * R[o + 4] + R[o + 6] * R[o + 7]; for (let j = 0; j < 9; j += 3) R[o + j + 1] -= R[o + j] * d; l = Math.hypot(R[o + 1], R[o + 4], R[o + 7]) || 1; for (let j = 0; j < 9; j += 3) R[o + j + 1] /= l;
  R[o + 2] = R[o + 3] * R[o + 7] - R[o + 6] * R[o + 4]; R[o + 5] = R[o + 6] * R[o + 1] - R[o] * R[o + 7]; R[o + 8] = R[o] * R[o + 4] - R[o + 3] * R[o + 1]; r.done[i] = 1;
};
// long bodies: `...sliced(function* (b) {…})` in a def gives prep + body, so the parts are made in short steps (yield between them) and handed over at the end.
// both(b, gen) = b.mirror for a generator
const sliced = g => { let B = null; return { prep: function* () { const b = new KIT.Body(this); yield* g(b); B = b; }, body(b) { const d = b.def; Object.assign(b, B); b.def = d; B = null; } }; };
function* both(b, g) { b.s = 1; b.sfx = 'L'; yield* g(1); b.s = -1; b.sfx = 'R'; yield* g(-1); b.s = 1; b.sfx = ''; }
// keep the end of a held weapon out of the ground: turn bone i in the hand until the point at distance l along its +Z axis is `gap` above the floor. Last call of a pose
const tipUp = (r, i, l, gap) => {
  const o = i * 9, k = i * 3, R = r.R, P = r.P, dx = R[o + 2], dy = R[o + 5], dz = R[o + 8], y = P[k + 1] + dy * l, lo = r.floor(P[k] + dx * l, P[k + 2] + dz * l) + gap; if (y >= lo) return;
  const h = Math.hypot(dx, dz), ux = h > .05 ? dx / h : 0, uz = h > .05 ? dz / h : 1, a = Math.asin(clamp((lo - P[k + 1]) / abs(l), -1, 1)) * Math.sign(l) - Math.atan2(dy, h), c = cos(a), s = sin(a), ax = -uz, az = ux;      // turn about the level axis at right angles to the shaft
  for (let j = 0; j < 3; j++) { const x = R[o + j], q = R[o + 3 + j], z = R[o + 6 + j], d = (ax * x + az * z) * (1 - c); R[o + j] = x * c - az * q * s + ax * d; R[o + 3 + j] = q * c + (az * x - ax * z) * s; R[o + 6 + j] = z * c + ax * q * s + az * d; }
  r.done[i] = 1;
};
KIT.arm = { sliced, tipUp, lay, gaze, lamellae, shade, bake, bead, arc, moss };

// ===============================================================================================================
// 古劍侍
// ===============================================================================================================
const BRZ = [.36, .335, .215], BRZ2 = [.52, .49, .33], IRN = [.215, .212, .215], IRN2 = [.37, .36, .35], SILK = [.335, .325, .310], SILK2 = [.165, .155, .150], SASH = [.31, .095, .065], SASH2 = [.15, .065, .055], CORD = [.27, .115, .085], COLD = [.50, .80, .95];
const J = { hips: [0, 1.0, 0], waist: [0, 1.13, 0], chest: [0, 1.29, -.005], head: [0, 1.625, 0], pau: [.150, 1.535, -.005], arm: [.232, 1.475, -.01], fore: [.292, 1.185, -.02], hand: [.322, .925, .035], thigh: [.105, .965, 0], shin: [.135, .53, .030], foot: [.150, .098, -.005] };
const TS = [[-.33, .30], [.33, .30], [1.32, .52], [-1.32, .52], [2.62, .55], [-2.62, .55]];                                                   // skirt plates: middle angle, half width
const TRK = [[.174, .136], [.158, .124], [.168, .128], [.194, .142], [.212, .150], [.194, .132], [.118, .098]];
const ring = (y, k) => { const q = spl(TRK, clamp((y - 1.02) / .58, 0, 1) * 6); return [q[0] * (k || 1), q[1] * (k || 1)]; };
function bones(b) {
  const dn = { flow: [0, -1, 0] }, up = { flow: [0, 1, 0] }; b.bone('hips', null, J.hips, up); b.bone('waist', 'hips', J.waist, up); b.bone('chest', 'waist', J.chest, up); b.bone('head', 'chest', J.head, up);
  b.mirror(() => { b.bone('pau', 'chest', J.pau, dn); b.bone('arm', 'chest', J.arm, dn); b.bone('fore', 'arm', J.fore, dn); b.bone('hand', 'fore', J.hand, dn); b.bone('thigh', 'hips', J.thigh, dn); b.bone('shin', 'thigh', J.shin, dn); b.bone('foot', 'shin', J.foot, { flow: [0, 0, 1] }); });
  b.bone('plate', 'foreL', [.352, 1.065, .004], dn); b.bone('sword', 'handR', [-.322, .862, .055], { flow: [0, 0, 1] });
  TS.forEach(([a], i) => b.bone('ta' + i, 'hips', [sin(a) * .165, 1.045, cos(a) * .128], dn));
  for (const [n, a] of [['cf', 0], ['cb', PI], ['cl', PI / 2], ['cr', -PI / 2]]) { const x = sin(a), z = cos(a); b.bone(n + 0, 'hips', [x * .15, 1.02, z * .12], dn); b.bone(n + 1, n + 0, [x * .22, .68, z * .19], dn); }
  b.bone('ss0', 'hips', [.13, 1.03, .115], dn); b.bone('ss1', 'ss0', [.16, .78, .165], dn); b.bone('ss2', 'ss1', [.17, .56, .185], dn);
  b.bone('sc0', 'chest', [0, 1.52, -.135], dn); b.bone('sc1', 'sc0', [0, 1.24, -.185], dn); b.bone('sc2', 'sc1', [0, .96, -.215], dn); b.bone('pl0', 'head', [0, 1.955, -.03], dn); b.bone('pl1', 'pl0', [0, 1.86, -.14], dn);
  for (let i = 0; i < 5; i++) b.bone('lb' + i, 'chest', [(i - 2) * .30, 1.95 - abs(i - 2) * .12, -.30], { flow: [0, 1, 0] });
}
const cloth = (o, k) => Object.assign({ mode: 'weave', col: SILK, col2: SILK2, trans: .25, rough: .92, lod: 2 }, o, k);
function* helm(b) {
  const Y = 1.765, ir = { mode: 'iron', col: IRN, col2: IRN2, rough: .5, metal: .88, lod: 2 }, bz = { mode: 'bronze', col: BRZ, col2: BRZ2, rough: .42, metal: .68, lod: 2 };
  // bowl of eight riveted plates, drawn up to a socket
  b.surf(24, 8, (u, v) => { const a = u * TAU, r = Math.pow(sin(v * PI * .5), .82), f = 1 + .035 * Math.pow(abs(cos(a * 4)), 10) * sst(0, .3, v); return [sin(a) * .122 * r * f, Y + .155 * Math.pow(cos(v * PI * .5), .92) + .01 * (1 - v), -.004 + cos(a) * .142 * r * f]; }, Object.assign({ bone: 'head', trans: 0, tip: 0, t: (u, v) => .25 + .5 * Math.pow(abs(cos(u * TAU * 4)), 8) }, ir)); yield;
  b.lathe('head', [0, 1.915, -.004], [[.044, -.006], [.040, .006], [.020, .014], [.015, .034], [.021, .044], [.012, .056], [.004, .075], [0, .076]], Object.assign({ sides: 9 }, bz, { lod: 1 })); yield;
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; b.pole('head', arc(4, t => { const v = .10 + t * .82, r = Math.pow(sin((1 - v) * PI * .5), .82) * 1.035; return [sin(a) * .122 * r, Y + .012 + .150 * Math.pow(cos((1 - v) * PI * .5), .92), -.004 + cos(a) * .142 * r]; }), [.0062, .0055, .0040], Object.assign({}, bz, { sides: 4, seg: 6, lod: 1 })); }
  // brow: a band with an eave that shadows the slit
  bead(b, 'head', arc(16, t => { const a = t * TAU; return [sin(a) * .125, Y + .004, -.004 + cos(a) * .146]; }), .0095, { seg: 26 }); yield;
  b.surf(14, 2, (u, v) => { const x = (u - .5) * 2, a = x * 1.28, r = 1 + .30 * v * (1 - x * x * .55); return [sin(a) * .124 * r, Y + .010 - .018 * v + .022 * abs(x) * v, -.004 + cos(a) * .146 * r]; }, Object.assign({ bone: 'head', trans: 0, tip: 0, t: (u, v) => v * .8 }, bz)); yield;
  b.blade('head', [0, Y + .012, .150], [0, .86, -.16], [1, 0, 0], .150, .021, .008, { mode: 'bronze', col: BRZ, col2: BRZ2, seed: 3, tip: 0, rough: .4, metal: .55, seg: 6, lod: 1, ao: false }); yield;      // the crest: a short sword laid up the brow
  // face plate: a keel down the middle, slit above it, breathing holes; behind it nothing but a cold light
  const face = (u, v) => { const x = (u - .5) * 2, a = x * 1.22, k = max(0, 1 - abs(x) * 1.6), y = lerp(Y - .034 + .024 * abs(x), 1.590 + .060 * x * x, v), r = 1 - .17 * v * v; return [sin(a) * .128 * r, y, -.004 + cos(a) * .146 * r + .034 * k * (.30 + .70 * sin(v * PI * .92)) - .010 * sst(.25, .5, abs(x)) * sst(.95, .6, abs(x)) * sin(v * PI)]; };
  b.surf(16, 7, face, Object.assign({ bone: 'head', trans: 0, tip: 0, t: (u, v) => .15 + .75 * Math.pow(max(0, 1 - abs(u - .5) * 7), 2) }, bz)); shade(b, (x, y) => .55 + .45 * sst(1.60, 1.70, y)); yield;
  bead(b, 'head', arc(10, t => face(t, 0)), .0058, { seg: 16, lod: 1 }); bead(b, 'head', arc(8, t => face(t, 1)), .0065, { seg: 12, lod: 1 }); yield;
  b.mirror(() => { for (let i = 0; i < 3; i++) { const o = [0, 0, .0022], x = .60 + i * .058; b.pole('head', [add3(face(x, .34 + i * .05), o), add3(face(x + .008, .60), o), add3(face(x - .004, .86 - i * .05), o)], [.0022, .0042, .0022], { mode: 'lacquer', col: [.006, .006, .008], col2: [.006, .006, .008], rough: 1, metal: 0, sides: 4, seg: 3, lod: 0, ao: false }); } b.ball('head', [.127, Y - .012, .012], [.012, .020, .020], Object.assign({ seg: 5, ao: false }, bz)); }); yield;
  b.surf(12, 3, (u, v) => { const x = (u - .5) * 2, a = x * 1.02; return [sin(a) * .103, Y + .012 - .045 * v, cos(a) * .118]; }, { bone: 'head', mode: 'ember', col: [.24, .52, .70], trans: 0, lod: 2, em: .38 });  yield;
  b.lathe('head', [0, 1.70, -.004], [[.088, -.12], [.100, -.05], [.100, .06], [.07, .12]], { mode: 'lacquer', col: [.010, .010, .013], col2: [.010, .010, .013], rough: 1, metal: 0, sides: 12, ao: false, lod: 2 }); yield;
  // aventail
  const av = (u, v) => { const a = PI + (u - .5) * 2 * 1.98, r = 1.0 + .50 * Math.pow(v, 1.25); return [sin(a) * .131 * r, Y - .010 - .150 * v, -.006 + cos(a) * .148 * r]; };
  b.surf(16, 4, (u, v) => { const p = av(u, v); return [p[0] * .965, p[1], p[2] * .965]; }, { bone: 'head', mode: 'weave', col: [.09, .08, .08], trans: 0, lod: 2, t: () => .2 }); shade(b, .5); yield;
  yield* lamellae(b, 13, 4, av, { bone: 'head', seed: 11, cord: CORD, mats: [{ mode: 'iron', col: IRN, col2: IRN2, metal: .86, share: .72 }, { mode: 'bronze', col: BRZ, col2: BRZ2, metal: .60 }], keep: (u, v, i, j) => !(j === 3 && (i === 2 || i === 9)), loose: .06, tilt: .12 }); yield;
  // what is left of the plume
  for (let i = 0; i < 5; i++) b.surf(1, 6, (u, v) => { const q = (i - 2) * .012, w = (u - .5) * .020 * (1 - .5 * v); return [q * (1 + 2.4 * v) + w, 1.965 + .035 * sin(v * 2.6) - (.20 + .05 * sin(i * 3)) * v * v, -.012 - .20 * Math.pow(v, .8) - .01 * i]; }, { mode: 'silk', col: SASH, col2: SASH2, trans: .4, lod: 1, bw: (u, v) => ['pl0', 'pl1', v], uv: (u, v) => [u * .03, v * .3], t: (u, v) => v * .95 }); yield;
}
function* armBody(b) {
  bones(b); b.point('neckP', [0, 1.56, 0]);
  // ---- what the volumes are used for: hands, boots, the dark inside of the trunk
  b.with({ res: .021, k: .03, tag: 'dark' }, () => { b.cap(['hips', 'waist'], [0, .97, 0], [0, 1.12, 0], .115, .110, { flat: [[0, 0, 1], .8] }); b.cap(['waist', 'chest'], [0, 1.14, 0], [0, 1.44, -.005], .115, .140, { flat: [[0, 0, 1], .72] }); b.cap(['chest', 'head'], [0, 1.50, -.005], [0, 1.66, 0], .062, .058); }); yield;
  b.mirror(() => {
    b.with({ res: .0105, k: .006, tag: 'glove' }, () => {
      const x0 = .324; b.box('hand', [x0, .885, .055], [.017, .036, .034], .012); for (let i = 0; i < 4; i++) { const z = .024 + i * .0195; b.cap('hand', [x0 + .004, .858, z], [x0 - .004, .829, z + .003], .0105, .0100, { k: .003 }); b.cap('hand', [x0 - .006, .828, z + .003], [x0 - .034, .840, z + .005], .0098, .0085, { k: .003 }); } b.cap('hand', [x0 - .010, .895, .085], [x0 - .036, .862, .098], .0115, .0090, { k: .008 });
      b.box('hand', [x0 + .020, .892, .055], [.005, .032, .034], .004, { tag: 'iron', k: .003 }); b.cap(['fore', 'hand'], [.316, .955, .028], [.322, .90, .048], .034, .032, { tag: 'glove', k: .014 });
    });
    b.with({ res: .0155, k: .012, tag: 'boot' }, () => { b.cap(['shin', 'foot'], [.147, .22, .004], [.150, .085, -.006], .047, .046, { flat: [[1, 0, 0], .92] }); b.cap('foot', [.150, .060, -.030], [.158, .048, .110], .048, .040, { flat: [[0, 1, 0], .84] }); b.cap('foot', [.158, .048, .110], [.159, .062, .165], .036, .018, { flat: [[0, 1, 0], .8] }); b.box('foot', [.154, .017, .045], [.036, .006, .092], .011, { k: .010, tag: 'sole' }); });
  });
  b.xs.push([[0, 1.60, 0], .94, [0, .004, 0]]); b.q *= .94; yield* helm(b); b.q /= .94; b.xs.pop(); yield;
  const bz = { mode: 'bronze', col: BRZ, col2: BRZ2, rough: .42, metal: .66, lod: 2, ao: false }, ir = { mode: 'iron', col: IRN, col2: IRN2, rough: .5, metal: .85, lod: 2, ao: false };
  // ---- cuirass
  const cu = k => (u, v) => { const a = u * TAU, y = 1.560 - v * .520 - .035 * (1 - v) * cos(a), q = ring(y, k), bk = 1 + .04 * max(0, -cos(a)) * sst(1.2, 1.4, y); return [sin(a) * q[0], y, cos(a) * q[1] * bk]; }, spine = (u, v) => v < .45 ? ['waist', 'chest', sst(.75, .30, v)] : ['hips', 'waist', sst(1.0, .55, v)];
  b.surf(24, 8, cu(.955), { mode: 'lamellar', col: [.13, .125, .12], col2: [.10, .05, .04], rough: .8, trans: 0, lod: 2, uv: (u, v) => [u * 24, v * 7], t: () => 0, bw: spine, em: .18 }); shade(b, .5); yield;
  yield* lamellae(b, 24, 7, cu(1), { far: false, bw: spine, seed: 5, cord: CORD, loose: .05, ao: (u, v) => { const c = abs(sin(u * TAU)); return 1 - .45 * c * c * c * (1 - v * .4); }, keep: (u, v, i, j) => { const c = abs(sin(u * TAU)); return !(j < 2 && c > .90) && !((i === 5 && (j === 4 || j === 5)) || (i === 4 && j === 5) || (i === 14 && j === 3) || (i === 20 && j === 6) || (i === 1 && j === 6)); },
    mats: [{ mode: 'bronze', col: BRZ, col2: BRZ2, metal: .66, rough: .45, share: (u, v) => v < .3 || v > .84 ? .86 : .16 }, { mode: 'iron', col: IRN, col2: IRN2, metal: .88, rough: .48 }] });
  bead(b, 'chest', arc(16, t => { const a = t * TAU, q = ring(1.555, 1.03); return [sin(a) * q[0], 1.568 - .036 * cos(a), cos(a) * q[1]]; }), .0095, { seg: 26 }); yield;
  // heart mirror on its straps, cracked through
  b.lathe('chest', [0, 1.392, .158], [[0, .018], [.036, .016], [.060, .009], [.065, .014], [.077, .015], [.083, .007], [.084, -.010]], Object.assign({}, bz, { rot: [PI / 2 - .10, 0, 0], lod: 1, sides: 18, col: [.44, .41, .28], rough: .28, metal: .86 })); b.ball('chest', [0, 1.394, .176], [.014, .014, .006], Object.assign({}, ir, { seg: 5, lod: 1 })); yield;
  b.mirror(() => b.surf(2, 8, (u, v) => { const p = spl([[.052, 1.430, .160], [.092, 1.498, .150], [.112, 1.566, .100], [.114, 1.594, .02], [.106, 1.580, -.06], [.09, 1.52, -.145]], v * 5); return [p[0] + (u - .5) * .026, p[1] + .004 * sin(u * PI), p[2] + .004 * sin(u * PI)]; }, { bone: 'chest', mode: 'lacquer', col: [.12, .075, .06], col2: [.22, .15, .11], trans: 0, tip: 0, lod: 1, t: (u, v) => abs(u - .5) * 1.2 })); yield;
  // belt, buckle, sash
  bead(b, 'hips', arc(16, t => { const a = t * TAU; return [sin(a) * .182, 1.048, cos(a) * .143]; }), .017, { mode: 'lacquer', col: [.13, .08, .06], col2: [.24, .16, .12], seg: 24 }); b.block('hips', [0, 1.048, .158], [.040, .027, .009], .006, Object.assign({}, bz, { rot: [-.05, 0, 0] })); b.block('hips', [0, 1.048, .168], [.018, .013, .005], .004, Object.assign({}, ir, { lod: 1 })); yield;
  bead(b, 'waist', arc(16, t => { const a = t * TAU; return [sin(a) * .176, 1.088 + .010 * sin(a), cos(a) * .137]; }), .021, { mode: 'weave', col: SASH, col2: SASH, lod: 2, seg: 24, tip: 1, rough: .9 }); b.ball('hips', [.128, 1.072, .118], [.034, .026, .026], { mode: 'silk', col: SASH, col2: SASH, rough: .9, seg: 5, lod: 1, ao: false }); yield;
  for (const s of [0, 1]) b.surf(6, 9, (u, v) => { const w = (u - .5) * (.046 + .040 * v); return [.128 + s * .026 + .025 * v + w, 1.065 - v * (.60 - s * .15), .130 + .078 * Math.pow(v, .6) + .014 * s + .012 * sin(v * 8 + s * 2) + w * .35 + .010 * sin(u * 12 + s + v * 2)]; }, { mode: 'silk', col: SASH, col2: SASH2, trans: .35, lod: 2, bw: (u, v) => v < .5 ? ['ss0', 'ss1', v * 2] : ['ss1', 'ss2', v * 2 - 1], uv: (u, v) => [u * .07, v * .6], t: (u, v) => v * .97 }); yield;
  // ---- skirt plates over grey silk
  for (let i = 0; i < TS.length; i++) { const [m, w] = TS[i];
    const L = i < 2 ? .40 : i < 4 ? .36 : .40, f = (u, v) => { const a = m + (u - .5) * 2 * w, e = Math.pow(v, .85); return [sin(a) * lerp(.186, .262, e), 1.040 - v * L, cos(a) * lerp(.146, .222, e)]; }, n = i < 2 ? 4 : 7;
    b.surf(n, 5, (u, v) => { const p = f(u, v); return [p[0] * .965, p[1], p[2] * .965]; }, { bone: 'ta' + i, mode: 'weave', col: [.11, .10, .095], col2: [.08, .07, .07], trans: 0, lod: 2, t: (u, v) => v > .9 ? .5 : .2 }); shade(b, .55);
    yield* lamellae(b, n, 5, f, { bone: 'ta' + i, seed: 20 + i, cord: CORD, loose: .07, ao: (u, v) => .62 + .38 * sst(0, .3, v), keep: (u, v, k, j, r) => !(j === 4 && r < .22) && !(j === 3 && r < .05), mats: [{ mode: 'iron', col: IRN, col2: IRN2, metal: .84, share: (u, v) => v > .78 ? .15 : .80 }, { mode: 'bronze', col: BRZ, col2: BRZ2, metal: .60 }] });
    yield;
  }
  const C = (n, a, sd, len) => { b.drape({ bones: [n + 0, n + 1], c: [0, 1.03, 0], a, r0: [.150, .118], r1: [.262, .235], len, folds: 2.6, deep: .17, hem: .26, seed: sd, nu: 12, nv: 7 }, cloth({ lod: 2 })); shade(b, (x, y) => .38 + .62 * sst(.82, .48, y)); };
  C('cf', [-.60, .60], 1, .62); yield; C('cb', [2.45, 3.85], 2, .70); yield; C('cl', [.60, 2.55], 3, .64); yield; C('cr', [-2.55, -.60], 4, .58); yield;
  // ---- arms
  yield* both(b, function* (s) {
    const D = (u, v) => { const th = .06 + v * 1.62, a = (u - .5) * 2.7, R = .112 + .032 * v; return [.202 + sin(th) * R * (.35 + .65 * cos(a * .62)) * 1.02, 1.468 + cos(th) * .108 - .125 * v * v, -.008 + sin(a) * R * (.66 + .46 * sin(th))]; };
    b.surf(8, 6, (u, v) => { const p = D(u, v); return [p[0] - .008, p[1] - .006, p[2] * .96]; }, { bone: 'pau', mode: 'weave', col: [.10, .09, .09], trans: 0, lod: 2, t: () => .2 }); shade(b, .5); yield;
    yield* lamellae(b, 7, 5, D, { bone: 'pau', seed: 40 + s, cord: CORD, out: p => [p[0] - .19, p[1] - 1.42, p[2]], tilt: .20, loose: s < 0 ? .10 : .03, keep: (u, v, i, j) => s > 0 ? !(j === 4 && i === 1) : !((j === 4 && (i === 4 || i === 5)) || (j === 3 && i === 5)), mats: [{ mode: 'bronze', col: BRZ, col2: BRZ2, metal: .66, share: (u, v) => v < .2 || v > .8 ? .9 : .10 }, { mode: 'iron', col: IRN, col2: IRN2, metal: .88 }] }); yield;
    bead(b, 'pau', arc(8, t => D(t, .02)), .010, { seg: 12 }); yield;
    // shoulder boss: a small sword guard
    b.lathe('pau', [.212, 1.578, -.006], [[0, .020], [.012, .018], [.017, .008], [.034, .006], [.038, -.004]], Object.assign({}, bz, { rot: [0, 0, -.35], sides: 8, lod: 1 })); yield;
    // sleeve: grey silk, gathered at the elbow
    b.surf(12, 9, (u, v) => { const a = u * TAU, c = spl([[.212, 1.530, -.008], [.236, 1.455, -.010], [.266, 1.31, -.014], [.292, 1.185, -.02], [.300, 1.125, -.008]], v * 4), r = spl([.028, .078, .080, .078, .060], v * 4) * (1 + .10 * sin(a * 4 + v * 9 + s) + .06 * sin(a * 7 - v * 14)); return [c[0] + sin(a) * r * .95, c[1] + .012 * sin(a * 2 + v * 5), c[2] + cos(a) * r]; }, cloth({ bw: (u, v) => ['arm', 'fore', sst(.60, .84, v)], uv: (u, v) => [u * .46, v * .4], t: (u, v) => .34 * sst(.35, .75, noise3(u * 5, v * 6, s)), trans: .12 })); shade(b, (x, y) => .55 + .45 * sst(.20, .30, x)); yield;
    // vambrace of six splints between two rings
    const A0 = [.296, 1.135, -.012], A1 = [.316, .965, .026], ax = norm3(sub3(A1, A0)), ex = norm3(cross3([0, 0, 1], ax)), ez = cross3(ax, ex), P = (t, a, r) => add3(add3(mix3(A0, A1, t), ex, -sin(a) * r), ez, cos(a) * r);
    b.pole('fore', [A0, mix3(A0, A1, .5), A1], [.049, .046, .040], { mode: 'lacquer', col: [.10, .075, .065], col2: [.18, .13, .10], sides: 9, seg: 3, lod: 2 }); yield;
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .3, h = b._h({ mode: i % 3 ? 'iron' : 'bronze', col: i % 3 ? IRN : BRZ, col2: i % 3 ? IRN2 : BRZ2, metal: i % 3 ? .85 : .62, rough: .6, lod: 1, ao: false }), w = .30; if (s < 0 && i === 2) { b.hard.pop(); continue; } const L = [[-w, 0, .047], [0, 0, .056], [w, 0, .047], [-w, 1, .039], [0, 1, .047], [w, 1, .039]].map(q => { const p = P(q[1] * .92 + .04, a + q[0], q[2]), n = norm3(sub3(P(q[1], a + q[0] * 1.3, 1), P(q[1], a, 0))); h.P.push(...b._p(p)); h.N.push(...b._d(n)); h.T.push(...b._d(ax)); h.C.push(q[0] ? .1 : .9); h.U.push(0, q[1]); const B = b._b('fore')[0]; h.B.push(B, B, 0); return h.P.length / 3 - 1; }); for (const [x, y, z] of [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4]]) h.I.push(...(s > 0 ? [L[x], L[z], L[y]] : [L[x], L[y], L[z]])); }
    for (const [t, r] of [[.02, .056], [.98, .048]]) bead(b, 'fore', arc(12, k => P(t, k * TAU, r)), .0075, { seg: 14, lod: 1 }); yield;
    b.ball('fore', [.306, 1.182, -.052], [.036, .044, .026], Object.assign({}, bz, { seg: 6, lod: 1, rot: [.1, .25, 0] })); yield;       // elbow cop
    // ---- legs: trousers gathered under the knee, greaves, knee cop
    b.surf(12, 8, (u, v) => { const a = u * TAU, c = spl([[.098, 1.00, -.002], [.115, .78, .012], [.133, .56, .028], [.140, .40, .020]], v * 3), r = spl([.092, .098, .086, .062], v * 3) * (1 + .09 * sin(a * 3 + v * 10 + s) + .05 * sin(a * 7 - v * 13)); return [c[0] + sin(a) * r * .94, c[1] + .012 * sin(a * 2 + v * 5), c[2] + cos(a) * r]; }, cloth({ bw: (u, v) => ['thigh', 'shin', sst(.58, .86, v)], uv: (u, v) => [u * .55, v * .6], t: (u, v) => .34 * sst(.35, .75, noise3(u * 5, v * 8, s + 3)), trans: .1 })); shade(b, (x, y) => .32 + .68 * sst(.86, .58, y)); yield;
    b.pole('shin', [[.138, .44, .018], [.144, .30, .010], [.149, .15, .0]], [.053, .057, .047], { mode: 'weave', col: [.17, .16, .155], col2: [.13, .12, .12], sides: 9, seg: 4, lod: 2, tip: 1, rough: .95 }); yield;
    const gr = (u, v) => { const x = (u - .5) * 2, a = x * 1.75, c = spl([[.137, .505, .024], [.143, .33, .012], [.149, .165, .002]], v * 2), r = spl([.062, .067, .054], v * 2), k = max(0, 1 - abs(x) * 2.2); return [c[0] + sin(a) * r * .95, c[1] + .030 * k * (1 - v) * (v < .2 ? 1 : 0), c[2] + cos(a) * r * 1.06 + .016 * k]; };
    b.surf(12, 6, gr, Object.assign({}, bz, { bone: 'shin', trans: 0, tip: 0, metal: .60, t: (u, v) => .1 + .8 * Math.pow(max(0, 1 - abs(u - .5) * 5), 2) })); bead(b, 'shin', arc(10, t => gr(t, .02)), .0065, { seg: 14, lod: 1 }); bead(b, 'shin', arc(10, t => gr(t, .98)), .0070, { seg: 14, lod: 1 }); yield;
    b.lathe('shin', [.136, .548, .080], [[0, .026], [.020, .023], [.036, .014], [.046, .002], [.050, -.012]], Object.assign({}, bz, { rot: [PI / 2 - .12, .06, 0], sides: 10, lod: 1 })); yield;
  });
  // ---- the great guard on the left forearm: outline of a jian's guard, two wings and a waist, ridge and two slots
  const OU = v => { const y = (v - .5) * 2, c = abs(y); return .150 * (1 - .26 * Math.exp(-c * c * 26)) * Math.pow(max(0, 1 - Math.pow(c, 5)), .5) * (1 + .20 * Math.exp(-(c - .62) * (c - .62) * 22)); }, PX = (u, v, d) => { const x = (u - .5) * 2, y = (v - .5) * 2, z = x * OU(v); return [.392 + d - .060 * x * x * .9 - .030 * y * y + .016 * max(0, 1 - abs(x) * 4), 1.045 - y * .325 + .012 * y * y, .004 + z + .045 * y]; };
  b.s = 1; const plk = Object.assign({}, bz, { bone: 'plate', trans: 0, tip: 0, metal: .58, rough: .45 }); yield;
  b.surf(14, 20, (u, v) => PX(u, v, 0), Object.assign({}, plk, { flip: true, t: (u, v) => { const x = abs(u - .5) * 2, y = abs(v - .5) * 2; return clamp(.10 + .8 * Math.pow(max(0, 1 - x * 4), 2) + .75 * sst(.80, .95, max(x, y)) - (x > .28 && x < .50 && y > .28 && y < .72 ? .3 : 0), 0, 1); } })); shade(b, (x, y, z) => { const v = (1.045 - y) / .65 + .5, q = abs(z - .004 - .045 * (v - .5) * 2) / .16; return 1 - .55 * sst(.26, .34, q) * sst(.60, .50, q) * sst(.10, .16, abs(v - .5)) * sst(.40, .34, abs(v - .5)); }); yield;
  b.surf(10, 12, (u, v) => PX(u, v, -.014), Object.assign({}, plk, { mode: 'iron', col: [.13, .13, .14], col2: [.2, .2, .2], metal: .3 })); shade(b, .5); yield;
  for (const e of [.004, .996]) bead(b, 'plate', arc(18, t => PX(e, .015 + t * .97, -.007)), .0105, { seg: 26 }); yield;
  for (const m of [-1, 1]) b.lathe('plate', PX(.5, .5 + m * .20, .004), [[0, .014], [.010, .012], [.016, .004], [.026, .002], [.028, -.006]], Object.assign({}, bz, { rot: [0, 0, -PI / 2], sides: 9, lod: 1 })); yield;
  b.lathe('plate', PX(.5, .5, .002), [[0, .030], [.018, .027], [.034, .014], [.042, .010], [.052, .010], [.055, -.004]], Object.assign({}, bz, { rot: [0, 0, -PI / 2], sides: 14, metal: .6, lod: 1 })); yield;
  for (const y of [1.115, .985]) b.pole('foreL', arc(8, t => [.306 + cos(t * PI - PI / 2) * .070 + .012, y, .006 + sin(t * PI - PI / 2) * .056]), [.009, .009], { mode: 'lacquer', col: [.12, .08, .06], col2: [.2, .14, .1], sides: 5, seg: 8, lod: 0 }); yield;
  // ---- the sword: bronze, a hand and a half, script in the fuller that wakes with him
  const H = [-.322 + .012, .862, .055]; b.blade('sword', add3(H, [0, 0, .115]), [0, 0, 1], [0, 1, 0], 1.06, .0300, .0080, { nicks: 2, seed: 4, seg: 26, col: [.56, .53, .39], lod: 2, metal: .78, rough: .34, em: .22, ao: false });
  b.pole('sword', [add3(H, [0, 0, -.150]), add3(H, [0, 0, -.05]), add3(H, [0, 0, .080])], [.0135, .0160, .0145], { mode: 'rope', col: [.17, .12, .10], sides: 7, seg: 6, lod: 1 }); yield;
  b.pole('sword', [add3(H, [0, -.078, .120]), add3(H, [0, -.040, .098]), add3(H, [0, 0, .092]), add3(H, [0, .040, .098]), add3(H, [0, .078, .120])], [.0065, .0125, .0185, .0125, .0065], Object.assign({}, bz, { sides: 7, seg: 10, metal: .6 })); b.lathe('sword', add3(H, [0, 0, -.158]), [[.010, .012], [.024, .004], [.027, -.008], [.020, -.018], [0, -.021]], Object.assign({}, bz, { rot: [PI / 2, 0, 0], sides: 10, lod: 1 })); yield;
  for (const s of [0, 1]) b.surf(2, 6, (u, v) => { const w = (u - .5) * .016; return [H[0] + w + .008 * sin(v * 5 + s), H[1] - .010 - v * (.17 + .05 * s), H[2] - .168 + s * .010 + .01 * sin(v * 6)]; }, { bone: 'sword', mode: 'silk', col: SASH, col2: SASH2, trans: .4, lod: 0, uv: (u, v) => [u * .03, v * .2], t: (u, v) => v * .9 }); yield;
  // ---- time: torn shoulder cloth, a broken blade nobody pulled out, moss and a fern in the seams
  for (const s of [0, 1]) b.surf(10, 9, (u, v) => { const x = (u - .5), w = .19 - .03 * v; return [(s ? -.078 : .078) + x * w * (1 + .2 * v) + (s ? -.02 : .02) * v, 1.530 - v * (.66 - s * .20) + .02 * sin(u * 9), -.152 - .085 * Math.sqrt(v) - (.010 + .022 * v) * sin(u * 13 + v * 2.5 + s * 2)]; }, cloth({ col: mix3(SILK, [.30, .32, .33], s * .5), bw: (u, v) => v < .5 ? ['sc0', 'sc1', v * 2] : ['sc1', 'sc2', v * 2 - 1], uv: (u, v) => [u * .2, v * .65], t: (u, v) => Math.pow(v, 1.3) * .97, lod: s ? 1 : 2 })); yield;
  b.blade('chest', [-.075, 1.435, -.150], norm3([-.20, .52, -.60]), [.9, .1, -.2], .30, .024, .007, { nicks: 2, seed: 9, broken: true, seg: 7, col: [.36, .35, .33], metal: .74, lod: 1, ao: false }); yield;
  for (const [bn, p, r] of [['pauL', [.205, 1.572, -.055], [.034, .015, .026]], ['pauL', [.250, 1.545, -.078], [.026, .015, .020]], ['pauL', [.180, 1.572, -.080], [.020, .011, .017]], ['chest', [.060, 1.560, -.128], [.028, .013, .017]], ['chest', [-.02, 1.572, -.118], [.022, .012, .014]], ['pauR', [-.250, 1.548, .045], [.021, .011, .017]], ['head', [.050, 1.895, -.070], [.026, .010, .024]], ['head', [.075, 1.868, -.050], [.018, .009, .018]], ['head', [-.03, 1.780, -.150], [.024, .011, .012]], ['plate', PX(.30, .10, .006), [.010, .014, .024]], ['plate', PX(.62, .885, .006), [.009, .012, .022]], ['hips', [-.10, 1.066, -.122], [.026, .012, .015]]]) moss(b, bn, p, r); yield;
  const F = []; for (let i = 0; i < 5; i++) { const a = i * 1.35, d = norm3([sin(a) * .55 + .25, .95, cos(a) * .5 - .25]); for (let k = 0; k < 5; k++) { const p = add3([.215, 1.566, -.062], d, .006 + k * .012), side = norm3(cross3(d, [sin(a), 0, cos(a)])); for (const m of k < 4 ? [-1, 1] : [0]) F.push({ b: 'pauL', p, d: norm3(add3(d.map(x => x * .55), side, m)), n: [0, .3, 1], l: .021 - k * .003, w: .005, t: .3 + .1 * k, c: .3 }); } } b.leaves(F, { col: [.17, .23, .08], col2: [.35, .40, .16], lod: 1 });
  // ---- blades of light behind him, shown only while he casts
  for (let i = 0; i < 5; i++) b.energy('lb' + i, [(i - 2) * .30, 1.60 - abs(i - 2) * .12, -.30], [(i - 2) * .30, 2.45 - abs(i - 2) * .12, -.30], [.030, .44, .012], { col: COLD, em: .75, lod: 2 }); yield;
}
function armCoat(v) {
  bake(v); const a = v.ao; v.mode = 'weave'; v.base([.045, .040, .040]); v.rough = .95; v.lean = .7;
  if (v.w('glove') > .5) { v.mode = 'lacquer'; v.base([.155, .110, .085]).mul(.55 + .5 * a); v.r2 = .24; v.g2 = .18; v.b2 = .13; v.pat = clamp(.30 + .4 * sst(.45, .7, v.fbm(14, 3)), 0, 1); }
  if (v.w('iron') > .5) { v.mode = 'iron'; v.base(IRN).mix(IRN2, v.n(20, 2) * .5).mul(.6 + .5 * a); v.metal = .85; v.rough = .5; }
  if (v.w('boot') > .5) { v.mode = 'weave'; v.base([.175, .160, .150]).mix([.33, .31, .28], sst(.35, .75, v.fbm(9, 2)) * .5).mul(.5 + .55 * a); v.rough = .95; } if (v.w('sole') > .5) { v.mode = 'lacquer'; v.base([.12, .10, .085]); v.pat = .4; v.r2 = .28; v.g2 = .25; v.b2 = .21; }
}

// ---- movement: a swordsman of the old school. Every key is [wind-up, strike] of absolute joint angles; they replace the carrying pose by the amount of the attack ----
const Z = [0, 0, 0], K = (o) => o;
const REST = { waist: [.03, 0, 0], chest: [.03, 0, 0], head: [.02, 0, 0], armR: [-.10, -.10, -.20], foreR: [-.55, 0, 0], handR: [1.25, 0, 0], sword: [0, 0, 0], armL: [-.12, .05, .17], foreL: [-.62, -.15, 0], handL: [.1, 0, 0] };
const ATK = {
  sweep: K({ waist: [[0, -.30, 0], [.06, .32, 0]], chest: [[.02, -.55, .04], [.12, .62, -.04]], head: [[0, .62, 0], [0, -.55, 0]], armR: [[-1.05, -.75, -.75], [-1.38, .80, .10]], foreR: [[-1.05, 0, 0], [-.10, 0, 0]], handR: [[.75, 0, 0], [1.25, 0, 0]], armL: [[-.95, -.55, .15], [.35, .1, .65]], foreL: [[-1.20, 0, 0], [-.55, 0, 0]], handL: [Z, Z] }),
  bite: K({ waist: [[.02, -.22, 0], [.12, .24, 0]], chest: [[.02, -.42, 0], [.16, .52, 0]], head: [[0, .55, 0], [-.12, -.60, 0]], armR: [[.62, -.10, -.18], [-1.66, -.42, 0]], foreR: [[-2.02, 0, 0], [-.06, 0, 0]], handR: [[1.10, 0, 0], [1.42, 0, 0]], armL: [[-1.15, -.45, .10], [.45, 0, .55]], foreL: [[-.95, 0, 0], [-.65, 0, 0]], handL: [Z, Z] }),
  slam: K({ waist: [[-.14, 0, 0], [.26, 0, 0]], chest: [[-.20, -.10, 0], [.34, .06, 0]], head: [[.12, .08, 0], [-.30, 0, 0]], armR: [[-2.62, .05, .30], [-1.02, .22, 0]], foreR: [[-.95, 0, 0], [-.22, 0, 0]], handR: [[.95, 0, 0], [1.22, 0, 0]], armL: [[-2.30, 0, -.10], [-.75, -.10, .32]], foreL: [[-1.05, -.55, 0], [-.80, -.3, 0]], handL: [Z, Z] }),
  dash: K({ waist: [[.14, -.20, 0], [.26, .22, 0]], chest: [[.16, -.45, 0], [.34, .50, 0]], head: [[-.22, .60, 0], [-.52, -.60, 0]], armR: [[.55, 0, -.20], [-1.95, -.35, 0]], foreR: [[-2.10, 0, 0], [-.05, 0, 0]], handR: [[.95, 0, 0], [1.38, 0, 0]], armL: [[-1.15, -.40, .05], [.85, .1, .50]], foreL: [[-1.10, 0, 0], [-.35, 0, 0]], handL: [Z, Z] }),
  cast: K({ waist: [[-.05, 0, 0], [.10, 0, 0]], chest: [[-.12, -.12, 0], [.12, .20, 0]], head: [[-.14, .06, 0], [-.04, -.12, 0]], armR: [[-2.30, .10, -.18], [-1.45, -.10, 0]], foreR: [[-.55, 0, 0], [-.12, 0, 0]], handR: [[1.30, 0, 0], [1.30, 0, 0]], armL: [[-.90, -.55, .10], [-1.10, -.10, .15]], foreL: [[-1.75, -.2, 0], [-.35, 0, 0]], handL: [Z, Z] })
}; ATK.leap = ATK.dash; ATK.roar = ATK.breath = ATK.rain = ATK.summon = ATK.cast; ATK.any = ATK.bite;
const GUARD = { waist: [.08, .10, 0], chest: [.12, .16, 0], head: [-.10, -.18, 0], armR: [-.92, .42, -.10], foreR: [-1.35, .30, 0], handR: [.70, .10, 0], sword: [0, .72, 0], armL: [-.85, -.85, .22], foreL: [-1.42, 0, 0], handL: [0, 0, 0] };
const NM = Object.keys(REST);
// blend rest → guard → attack for every joint of the table
function carry(r, A, R0, G, g, T, NM_) {
  const t = T && (T[A.ak] || T.any), p = A.pull, h = A.hit, act = t ? min(1, p + h) : 0, n = act > 0 ? 1 / max(1, p + h) : 0;
  const N = NM_ || NM; for (let i = 0; i < N.length; i++) { const k = N[i], b = r.B[k]; if (b == null) continue; const a = R0[k], c = G[k], q = act > 0 ? t[k] : null; let x = lerp(a[0], c[0], g), y = lerp(a[1], c[1], g), z = lerp(a[2], c[2], g); if (q) { x = x * (1 - act) + (q[0][0] * p + q[1][0] * h) * n; y = y * (1 - act) + (q[0][1] * p + q[1][1] * h) * n; z = z * (1 - act) + (q[0][2] * p + q[1][2] * h) * n; } r.rot(b, x, y, z); }
  return act;
}
KIT.arm.carry = carry;
function armPose(r, A, e) {
  const B = r.B, t = A.t, d = A.die, fl = A.fl || 0, g = r.spring(clamp(e.guard || 0, 0, 1), 2.6, .8) * (1 - sst(0, .15, d)), al = r.spring(e.aggro ? 1 : 0, 1.2, 1), s = AN.biped(r, A, e, { stride: .92 - .25 * g, lift: .115 }), p = s.ph * TAU, w = s.arm, run = s.run, ak = A.ak, pl = A.pull, ht = A.hit, act = carry(r, A, REST, GUARD, g, ATK), C = chains(r, ['cf', 'cb', 'cl', 'cr', 'ss', 'sc', 'pl']);
  const br = sin(t * 1.15), low = ak === 'dash' ? .15 : ak === 'bite' ? .07 : ak === 'slam' ? .05 : ak === 'sweep' ? .06 : 0, st = (1 - run) * (.45 + .55 * max(al, g, act));
  // stance: left foot leads, knees never locked
  for (let i = 0; i < r.legs.length; i++) { const L = r.legs[i], l = L.side > 0; L.tx += L.side * (.030 + .045 * g + .02 * act) * (1 - run * .6); L.tz += (l ? .10 : -.12) * st + (l ? .04 : -.05) * g; L.fy = l ? .06 : -.42 * st; }
  const fw = act * (ak === 'cast' ? 0 : 1), lung = ak === 'dash' ? .46 : ak === 'bite' ? .34 : ak === 'slam' ? .24 : ak === 'sweep' ? .16 : 0;
  if (fw > 0) { const F = r.legs[r.legs[0].side > 0 ? 1 : 0], R = r.legs[r.legs[0].side > 0 ? 0 : 1], q = ht * lung, up = sin(PI * clamp(ht, 0, 1)) * .06; F.tz += q * 1.35 - pl * lung * .25; F.ty += up; F.tx -= .0; F.fy *= 1 - ht; R.tz -= q * .55 + pl * lung * .10; R.fp += q * 1.1; R.ty += q * .16; }
  const by = s.bob - .022 - .030 * al * (1 - run) - .075 * g - low * pl * 1.0 - (low + lung * .34) * ht + br * .004;
  r.mov(B.hips, 0, by, -pl * lung * .28 + ht * lung * .42 - fl * .05); r.rot(B.hips, .04 * run + .03 * g, sin(p) * .10 * run + (1 - run) * (-.10 * al + -.10 * g) + (pl * -.10 + ht * .12) * (fw > 0 ? 1 : 0), -sin(p) * .035 * run);
  r.rot(B.waist, .05 * run, -sin(p) * .05 * run, sin(p) * .02 * run); r.rot(B.chest, .05 * run - fl * .32 + br * .008, -w * .16 * (1 - act), fl * .10); r.scl(B.chest, 1 + br * .004); r.rot(B.head, fl * .22, 0, 0); gaze(r, A, B.head, .60 * (1 - g * .3));
  const sw = (1 - act) * (1 - g * .8); r.rot(B.armL, w * .42 * sw, 0, 0); r.rot(B.armR, -w * .26 * sw + run * .16 * sw, 0, 0); r.rot(B.foreL, -max(0, -w) * .25 * sw, 0, 0); r.rot(B.handR, (br * .02 + w * .06) * sw + run * .10 * sw, 0, 0); r.rot(B.armR, fl * .25, 0, -fl * .15); r.rot(B.armL, -fl * .5, 0, fl * .25);
  for (let k = 0; k < 2; k++) { const l = k === 0, a = l ? B.armL : B.armR, q = l ? B.pauL : B.pauR, m = l ? 1 : -1, ex = -r.e[a * 3], ez = r.e[a * 3 + 2] * m; r.rot(q, -clamp(ex, -1, 3) * .16, 0, m * (clamp(ez, -.2, 1.2) * .30 + clamp(ex - .5, 0, 2.5) * .22)); }
  // hanging things: armour skirts lag a little, silk a lot; the thigh in front pushes its plates
  const dz = r.spring(clamp(s.vz * .10, -.35, .50), 1.1, .38), dx = r.spring(clamp(-s.vx * .08 + s.turn * .04, -.3, .3), 1.1, .38), sp = r.spring(by * 1.5, 2.4, .30);
  const TL = r.legs[0].side > 0 ? r.legs[0] : r.legs[1], TR = r.legs[0].side > 0 ? r.legs[1] : r.legs[0], fL = max(0, TL.tz - .02) * 1.35 + max(0, -by - .05) * 1.2, fR = max(0, TR.tz - .02) * 1.35 + max(0, -by - .05) * 1.2, bk = max(0, -min(TL.tz, TR.tz)) * .9;
  r.rot(B.ta0, -fR + dz * .10, 0, 0); r.rot(B.ta1, -fL + dz * .10, 0, 0); r.rot(B.ta2, dz * .30, 0, .05 + dx * .3 + g * .10 + abs(sp) * .3); r.rot(B.ta3, dz * .30, 0, -.05 + dx * .3 - g * .10 - abs(sp) * .3); r.rot(B.ta4, .04 + dz * .45 + bk * .5, 0, .02); r.rot(B.ta5, .04 + dz * .45 + bk * .5, 0, -.02);
  for (let c = 0; c < C.length; c++) { const Q = C[c]; for (let i = 0; i < Q.length; i++) { const q = (i + 1) / Q.length, h = c * 1.9 - i * .8; r.rot(Q[i], (dz * .75 + sin(t * 1.5 + h) * .030 + sin(t * 3.7 + h * 2) * .010 + sp * .5) * (.5 + q), 0, (dx * .8 + sin(t * 1.15 + h) * .026) * (.5 + q)); } }
  r.rot(C[0][0], -max(fL, fR) * .85, 0, 0); r.rot(C[1][0], bk * .7, 0, 0); r.rot(C[4][0], -fL * .8, 0, .03); r.rot(C[5][0], .10 + .22 * run, 0, 0);
  // light: a breath in the slit, more in the lacing and the blade when he draws
  s.gk = max(pl, ht) * (ak === 'cast' ? 3.2 : 1.7) + g * .8 + .10 + .08 * br; const cs = ATK[ak] === ATK.cast ? act : 0; for (let i = 0; i < 5; i++) { const k = sst(i * .12, .4 + i * .12, cs) * (1 - d), b = B['lb' + i]; r.scl(b, max(.0001, k)); r.mov(b, 0, .05 * sin(t * 2 + i * 1.3) - (1 - k) * .4 + ht * .1, ht * .25); r.rot(b, ht * 1.1, 0, (i - 2) * -.16); }
  if (d > 0) fallApart(r, A, s, B, C, d); r.solve(); tipUp(r, B.sword, 1.18, .015);
}
// death: the light goes out, he sinks on one knee over the sword, then nothing holds the pieces together
function fallApart(r, A, s, B, C, d) {
  const k = sst(0, .22, d), q = k * k * (1.6 - .6 * k), c = sst(.24, .62, d), f = c * c; s.gk = 0; const n = 1 - q; for (let i = 0; i < NM.length; i++) { const o = B[NM[i]] * 3; if (B[NM[i]] == null) continue; r.e[o] *= n; r.e[o + 1] *= n; r.e[o + 2] *= n; }
  for (const L of r.legs) { const l = L.side > 0; if (l) { L.tz += .20 * q; L.tx += .05 * q; } else { L.tz -= .36 * q; L.fp += 1.15 * q; L.ty += .03 * q; } L.fy *= 1 - q; }
  r.mov(B.hips, 0, -.455 * q - .17 * f, -.03 * q - .05 * f); r.rot(B.hips, .10 * q, 0, .05 * f); r.rot(B.waist, .24 * q + .35 * f, 0, .10 * f); r.rot(B.chest, .22 * q + .30 * f, -.10 * q, .16 * f); r.rot(B.head, .52 * q, .10 * q, .12 * q);
  r.rot(B.armR, -1.10 * q + .3 * f, .30 * q, 0); r.rot(B.foreR, -.55 * q, 0, 0); r.rot(B.handR, 2.62 * q - .7 * f, 0, 0); r.rot(B.armL, -.75 * q, -.2 * q, .15 * q); r.rot(B.foreL, -.35 * q - .2 * f, 0, 0);
  // pieces: helm, shoulders, the great plate, the sword
  r.rot(B.ta0, -.30 * q, 0, 0); r.rot(B.ta1, -.75 * q, 0, 0); r.rot(B.ta2, 0, 0, .35 * q); r.rot(B.ta3, 0, 0, -.35 * q); r.rot(B.ta4, .45 * q, 0, 0); r.rot(B.ta5, .45 * q, 0, 0); r.rot(C[0][0], -.5 * q, 0, 0); r.rot(C[1][0], .6 * q, 0, 0); r.rot(C[1][1], .5 * q, 0, 0); r.rot(C[2][1], 0, 0, .8 * q); r.rot(C[3][1], 0, 0, -.8 * q); r.rot(C[0][1], -.5 * q, 0, 0); r.rot(C[4][1], -.8 * q, 0, 0);
  if (c > 0) { r.solve(); tipUp(r, B.sword, 1.18, .015); lay(r, B.head, c, .20, .06, .66, .95, .5, .75); lay(r, B.pauL, sst(.1, 1, c), .42, .04, .16, .2, .3, -.25); lay(r, B.pauR, sst(.2, 1, c), -.40, .03, -.02, .1, -.4, .35); lay(r, B.plate, c, .62, .07, .34, 0, .5, 1.50); lay(r, B.sword, sst(.15, .9, c), -.38, .035, .30, .02, -.55, 1.45); }
}
reg('swordguard', { ...sliced(armBody), resK: 1.4, tris: [7000, 1300, 330], lodK: 1.3, mode: 'iron', aoR: .05, thinR: .012, glow: [.50, .82, 1, .9], coat: armCoat, pose: armPose, rig: biRig });
