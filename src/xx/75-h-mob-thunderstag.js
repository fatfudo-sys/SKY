// 75-h-mob-thunderstag.js — 雷角鹿 qz_thunder_stag on XX.mobKit (model 'thunderstag'): a stag of the storm ridges, 1.5 m at the withers, slate-violet winter coat,
// neck mane, pale rump, wide dark antlers whose thin veins fill with light (e.charge 0..1), old lightning scars.
// Also the parts shared by the hoofed storm beasts: KIT.hoofed = { limbs, hoof, antler, locks, pose } (75-j-mob-qilin.js uses them too).
// Guide: docs/modules/mobkit.md (section 雷角鹿).
const XX = window.XX, KIT = XX.mobKit; if (!KIT || !KIT.anim) return;
const { sst, clamp, norm3, cross3, spl } = KIT.math, AN = KIT.anim, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, hyp = Math.hypot, PI = Math.PI, TAU = PI * 2, as = Object.assign;
const lerp = (a, b, t) => a + (b - a) * t, fr = x => x - Math.floor(x), hash = i => fr(sin(i * 91.7 + 3.1) * 437.5), gs = (x, w) => Math.exp(-x * x / (w * w)), add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mid = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// ===============================================================================================================
// SHARED PARTS OF HOOFED BEASTS
// ===============================================================================================================
// one toe of a cloven hoof: D-shaped horn, steep in front, flat sole. c = [x, z] under the toe, y0 coronet, w half width, l half length, out = which side is the outer one
function toe(b, bone, x, z, y0, w, l, out, o) {
  const h = b._h(o, { mode: 'bone', rough: .42, lod: 2, far: true, ao: false }), B = b._b(bone)[0], P0 = b._p([x, 0, z]), q = b.q, s = b.s, ring = (t, a) => { const c = cos(a), S = sin(a), g = lerp(.80, 1.10, t), fz = S > 0 ? l * g * (.94 + .34 * t) : l * g * .74; let px = c * w * g * (1 - .30 * max(0, S) * max(0, S)); if (px * out < 0) px *= .62; return [px, y0 * (1 - t), S * fz + (t - .5) * l * .34]; };
  const mk = (nt, na, I) => { const base = h.P.length / 3; for (let i = 0; i <= nt; i++) for (let j = 0; j <= na; j++) { const t = i / nt, a = j / na * TAU, p = ring(t, a), e = ring(t, a + .05), f = ring(min(1, t + .05), a), f0 = ring(max(0, t - .05), a), N = norm3(cross3([f0[0] - f[0], f0[1] - f[1], f0[2] - f[2]], [e[0] - p[0], e[1] - p[1], e[2] - p[2]])); h.P.push(P0[0] + p[0] * q * s, P0[1] + p[1] * q, P0[2] + p[2] * q); h.N.push(N[0] * s, N[1], N[2]); h.T.push(0, -1, .3); h.C.push(t); h.U.push(t * .30, a / TAU); h.B.push(B, B, 0); }
    const tri = (a, b, c) => s > 0 ? I.push(a, b, c) : I.push(a, c, b); for (let i = 0; i < nt; i++) for (let j = 0; j < na; j++) { const a = base + i * (na + 1) + j, d = a + na + 1; tri(a, a + 1, d + 1); tri(a, d + 1, d); }
    const c = h.P.length / 3; h.P.push(P0[0], P0[1], P0[2]); h.N.push(0, -1, 0); h.T.push(0, 0, 1); h.C.push(.4); h.U.push(.2, 0); h.B.push(B, B, 0); for (let j = 0; j < na; j++) tri(c, base + nt * (na + 1) + j, base + nt * (na + 1) + j + 1); };
  mk(4, 12, h.I); h.I1 = []; mk(1, 6, h.I1);
}
function hoof(b, bone, p, q, o) {      // p = fetlock joint, q = size (1 = the stag)
  for (const s of [-1, 1]) { toe(b, bone, p[0] + s * .0165 * q, p[2] + .052 * q, .062 * q, .0175 * q, .034 * q, s, o); b.spike(bone, [p[0] + s * .017 * q, p[1] - .012 * q, p[2] - .030 * q], [p[0] + s * .022 * q, p[1] - .048 * q, p[2] - .046 * q], .0105 * q, as({}, o, { pow: .5, seg: 3, sides: 6, lod: 1 })); }
}
// muscles, tendons and joints of all four legs from the joints in L (KIT.quadBones table); q = thickness (1 = the stag). Call inside b.mirror
function limbs(b, L, q, o) {
  o = o || {}; const X = [1, 0, 0], mv = (p, x, y, z) => [p[0] + x * q, p[1] + y * q, p[2] + z * q];
  b.with({ res: .022 * q, k: .050 * q }, () => {
    const s = L.scap, h = L.hum, e = L.rad; b.ell('scap', mid(s, h, .48).map((x, i) => i ? x : x + .012 * q), [.052 * q, .235 * q, .120 * q], { rot: [-Math.atan2(h[2] - s[2], s[1] - h[1]) * .95, 0, .10], tag: 'trunk' });
    b.cap(['scap', 'hum'], mv(mid(s, e, .45), .030, 0, -.045), mv(e, .004, .045, -.035), .092 * q, .055 * q, { flat: [X, .66], tag: 'thigh' }); b.cap(['scap', 'hum'], mv(mid(s, h, .55), .020, 0, .035), mv(h, 0, .01, -.005), .080 * q, .070 * q, { flat: [X, .78], tag: 'thigh' }); b.cap(['hum', 'rad'], mv(h, 0, 0, -.012), mv(e, 0, .010, .020), .076 * q, .058 * q, { flat: [X, .80], tag: 'thigh' });
    const f = L.fem, k = L.tib, m = L.mt; b.ell('fem', mv(mid(f, k, .42), -.012, .015, -.050), [.090 * q, .250 * q, .195 * q], { rot: [-.34, 0, .06], tag: 'thigh', k: .06 * q }); b.cap(['fem', 'tib'], mv(mid(f, k, .40), .012, 0, .040), mv(k, -.004, .010, -.015), .120 * q, .066 * q, { flat: [X, .66], tag: 'thigh' }); b.cap(['fem', 'tib'], mv(f, -.010, -.060, -.150), mv(mid(k, m, .42), -.004, 0, -.030), .082 * q, .040 * q, { flat: [X, .70], tag: 'thigh' });
  });
  b.with({ res: .0155 * q, k: .026 * q, tag: 'leg' }, () => {
    const e = L.rad, c = L.mc, p = L.pawF, k = L.tib, m = L.mt, h = L.pawH, F = o.fet || 1;
    b.cap('rad', mv(e, 0, 0, .008), c, .054 * q, .0290 * q, { flat: [X, .80], bulge: .005 * q, k: .040 * q }); b.cap('rad', mv(mid(e, c, .06), .006, 0, .026), mv(mid(e, c, .60), .003, 0, .014), .034 * q, .015 * q, {}); b.ell(['hum', 'rad'], mv(e, .002, .020, -.050), [.022 * q, .042 * q, .026 * q], { k: .022 * q });      // forearm, extensor, elbow
    b.ell(['rad', 'mc'], c, [.0315 * q, .046 * q, .0360 * q], { k: .014 * q }); b.ell('rad', mv(c, 0, .010, -.026), [.016 * q, .024 * q, .014 * q], { k: .012 * q }); b.cap('mc', mv(c, 0, -.01, .002), mv(p, 0, .025, 0), .0235 * q, .0220 * q, { k: .014 * q }); b.cap('mc', mv(c, 0, -.045, -.024), mv(p, 0, .030, -.024), .0110 * q, .0125 * q, { k: .012 * q });      // carpus, cannon, tendon
    b.ell(['mc', 'pawF'], p, [.0290 * q * F, .035 * q, .0320 * q * F], { k: .014 * q, tag: 'fet' }); b.cap('pawF', mv(p, 0, -.010, .006), mv([p[0], .064 * q, p[2]], 0, 0, .044), .0245 * q, .0265 * q, { k: .012 * q, tag: 'fet' });
    b.cap('tib', mv(k, 0, -.010, -.010), mv(m, 0, .030, .010), .066 * q, .0290 * q, { flat: [X, .74], k: .045 * q, bulge: .004 * q }); b.cap('tib', mv(mid(k, m, .38), 0, 0, -.052), mv(m, 0, .034, -.032), .027 * q, .0120 * q, { k: .020 * q });      // gaskin, Achilles tendon
    b.ell(['tib', 'mt'], m, [.0290 * q, .050 * q, .0385 * q], { k: .016 * q }); b.ell('mt', mv(m, 0, .030, -.034), [.0170 * q, .034 * q, .0170 * q], { k: .012 * q }); b.cap('mt', mv(m, 0, -.01, .004), mv(h, 0, .025, 0), .0265 * q, .0220 * q, { k: .014 * q }); b.cap('mt', mv(m, 0, -.03, -.030), mv(h, 0, .030, -.024), .0125 * q, .0125 * q, { k: .012 * q });
    b.ell(['mt', 'pawH'], h, [.0290 * q * F, .035 * q, .0320 * q * F], { k: .014 * q, tag: 'fet' }); b.cap('pawH', mv(h, 0, -.010, .006), mv([h[0], .064 * q, h[2]], 0, 0, .044), .0245 * q, .0265 * q, { k: .012 * q, tag: 'fet' });
  });
}
// one antler: S = { pts, r (beam), tines: [{ at 0..1 on the beam, pts: offsets from there, r }], q }. Glowing veins wander along beam and tines: glow channel 1
function antler(b, bone, S, M, VM) {
  const q = S.q || 1, m = S.pts.length - 1, mr = S.r.length - 1, bp = t => spl(S.pts, t * m), br = t => q * max(.0012, spl(S.r, t * mr));
  b.rod(bone, S.pts, S.r.map(x => x * q), as({ mode: 'bone', rough: .58, lod: 2, sides: 9, seg: m * 5, far: true, ao: false, em: .30, emTip: 1, ch: 1 }, M));
  const vein = (P, R, a0, tw, t0, t1, n, w) => { const pts = []; let u = null; for (let i = 0; i <= n; i++) { const t = lerp(t0, t1, i / n), p = P(t), d = P(min(1, t + .02)), e = P(max(0, t - .02)), D = norm3([d[0] - e[0], d[1] - e[1], d[2] - e[2]]); if (!u) u = abs(D[1]) < .9 ? [0, 1, 0] : [0, 0, 1]; const x = norm3(cross3(u, D)), y = cross3(D, x); u = y; const a = a0 + tw * i / n + .45 * sin(i * 2.1 + a0 * 3), r = R(t) * 1.0; pts.push([p[0] + (x[0] * cos(a) + y[0] * sin(a)) * r, p[1] + (x[1] * cos(a) + y[1] * sin(a)) * r, p[2] + (x[2] * cos(a) + y[2] * sin(a)) * r]); }
    b.rod(bone, pts, [w * .8, w, w * .9, w * .3].map(x => x * q), as({ mode: 'bone', rough: .4, lod: 1, sides: 3, seg: Math.round(n * 1.7), ao: false, em: 1, ch: 1 }, VM)); };
  vein(bp, br, .4, 2.6, .05, .97, 11, .0050); vein(bp, br, 2.5, 2.2, .10, .90, 11, .0044); vein(bp, br, 4.5, 2.9, .03, .80, 10, .0040);
  S.tines.forEach((T, i) => { const o = bp(T.at), R = [o].concat(T.pts.map(p => add3(o, p))), n = R.length - 1, w = T.r * q, P = t => spl(R, t * n), rt = t => w * Math.pow(max(0, 1 - t), .72) + .0008; b.rod(bone, R, [w, w * .93, w * .74, w * .48, .0012], as({ mode: 'bone', rough: .40, lod: 2, sides: 7, seg: 7, far: true, ao: false, em: .55, emTip: 1, ch: 1 }, M, S.tip ? { col2: S.tip } : null)); vein(P, t => spl([w, w * .93, w * .74, w * .48, .0012], t * 4), .8 + i, 1.4, .02, .82, 6, .0038); vein(P, t => spl([w, w * .93, w * .74, w * .48, .0012], t * 4), 3.7 + i, 1.1, .02, .60, 5, .0032); });
}
// a lock of hair on the skin: root p, normal n, hangs along dir (made tangent first, then free), length L, half width w
function mane(b, bones, p, n, dir, L, w, o) {
  const k = dir[0] * n[0] + dir[1] * n[1] + dir[2] * n[2], t = norm3([dir[0] - n[0] * k * .9, dir[1] - n[1] * k * .9, dir[2] - n[2] * k * .9]), side = norm3(cross3(t, n)), lf = o && o.lift != null ? o.lift : .20, at = (a, c, g) => [p[0] + t[0] * L * a + n[0] * L * c + dir[0] * L * g, p[1] + t[1] * L * a + n[1] * L * c + dir[1] * L * g, p[2] + t[2] * L * a + n[2] * L * c + dir[2] * L * g];
  const s = b.s, m = q => s > 0 ? q : [-q[0], q[1], q[2]]; b.strip(bones, [m(at(-.06, -.03, 0)), m(at(.28, lf * .8, 0)), m(at(.55, lf * 1.1, .12)), m(at(.72, lf, .34))], [w * .70, w, w * .80, w * .10], m(side), as({ mode: 'hair', cup: .35, seg: 5, lod: 1, ao: false, rough: .6 }, o));
}

// ---- animation of a hoofed beast on KIT.anim.quad ----------------------------------------------------------------
// g = { h trunk height, hip: [y, z] hip joint, sh: [y, z] shoulder, rr, walk, trot …, low (how far the head goes down in a charge), grave (0..1 slower, dignified), lie: true lies down when it dies }
const FT = [0, 0, 0];
function rearUp(r, g, a) {             // the trunk turns up about the hip joint by a (radians)
  const B = r.B, b = r.rest, o = B.body * 3, dy = b[o + 1] - g.hip[0], dz = b[o + 2] - g.hip[1], c = cos(a), s = sin(a); r.rot(B.body, -a, 0, 0); r.mov(B.body, 0, dy * c + dz * s - dy, -dy * s + dz * c - dz);
}
const tuck = (L, x, y, z, lp, fp, u) => { L.tx = lerp(L.tx, x, u); L.ty = lerp(L.ty, y, u); L.tz = lerp(L.tz, z, u); L.lp = lerp(L.lp, lp, u); L.fp = lerp(L.fp, fp, u); };
function pose(r, A, e, g) {
  const B = r.B, s = r.st, k = A.ak, pl = A.pull, ht = A.hit, d = A.die, fl = A.fl || 0, H = r.legs[0].len, t = A.t, sd = (e.seed || 0) < .5 ? 1 : -1, live = 1 - sst(0, .2, d);
  const slam = k === 'slam', cast = k === 'cast' || k === 'breath' || k === 'summon', rain = k === 'rain', roar = k === 'roar', sweep = k === 'sweep', dash = k === 'dash' || k === 'leap', bite = !slam && !cast && !rain && !roar && !sweep && !dash, P = r.spring(pl * live, 3, .85), Q = r.spring(ht * live, 5.5, .8), chg = clamp(e.charge || 0, 0, 1), calm = (1 - max(pl, ht)) * live;
  let jaw = .012 * (1 + A.br) + .05 * (s.gallop || 0);
  // head carriage: up and alert when awake, now and then down to graze
  const al = r.spring(e.aggro ? 1 : 0, 1, 1), gq = t / 11 + (e.seed || 0) * 5, gc = Math.floor(gq), gf = gq - gc, gz = r.spring(!e.aggro && !(A.look > .3) && s.v < .15 && g.graze && hash(gc) < .45 && calm > .9 ? sst(0, .1, gf) * sst(1, .85, gf) : 0, .8, 1);
  r.rot(B.neck, gz * .80 - al * .08, 0, 0); r.rot(B.neck1, gz * .62 - al * .04, sin(t * .5) * gz * .25, 0); r.rot(B.head, gz * .12 + al * .10, sin(t * .5) * gz * .2, 0); r.crouch += gz * .02 * H; jaw += gz * (.03 + .04 * sin(t * 7));
  // the walk nods, the canter rocks (the quad helper moves the trunk)
  const wp = s.ph * TAU, nod = (s.run || 0) * (1 - (s.gallop || 0)) * calm; r.rot(B.neck, sin(wp * 2 + .7) * .030 * nod, 0, 0); r.rot(B.head, -sin(wp * 2 + .2) * .022 * nod, 0, 0);
  let ra = 0, fold = 0, stampL = 0;
  if (dash) {           // head down, brow towards the target; paws the ground, then runs through
    const lo = max(P, Q) * (g.low || 1); r.crouch += (.06 * P + .03 * Q) * H; r.rot(B.body, .05 * P + .05 * Q, 0, 0); r.rot(B.neck, lo * .92, 0, 0); r.rot(B.neck1, lo * .36, 0, 0); r.rot(B.head, lo * .16, 0, 0); r.mov(B.body, 0, 0, (-.10 * P + .10 * Q) * H);
  } else if (sweep) {   // antlers swung across: wound up to one side, then through and up
    const a = P * (1 - Q); r.crouch += .05 * max(P, Q) * H; r.rot(B.body, .04 * P, sd * (.10 * a - .12 * Q), 0); r.rot(B.chest, 0, sd * (.20 * a - .24 * Q), sd * (.06 * a - .08 * Q)); r.rot(B.neck, .52 * P + .34 * Q, sd * (.42 * a - .50 * Q), 0); r.rot(B.neck1, .30 * P + .10 * Q, sd * (.34 * a - .38 * Q), 0); r.rot(B.head, .34 * P + .10 * Q, sd * (.20 * a - .22 * Q), sd * (.35 * a - .45 * Q));
  } else if (slam) { ra = P * (g.rear || .74) * (1 - Q); stampL = Q; r.rot(B.body, .10 * Q, 0, 0); r.rot(B.neck, .30 * P * (1 - Q) + .10 * Q, 0, 0); r.rot(B.neck1, .10 * P + .08 * Q, 0, 0); r.rot(B.head, .26 * P + .06 * Q, 0, 0); r.crouch += .07 * Q * H; jaw += .22 * P; }
  else if (cast || rain || roar) {      // head thrown up, the antlers draw the lightning in; on the strike a sharp nod sends it off
    const q = roar ? 1 : .8, a = P, z = rain ? Q * .4 : Q; r.rot(B.body, -.05 * a + .03 * z, 0, 0); r.rot(B.neck, -.22 * a * q + .20 * z * (roar ? -.2 : 1), 0, 0); r.rot(B.neck1, -.22 * a * q + .22 * z * (roar ? -.3 : 1), 0, 0); r.rot(B.head, -.30 * a * q + .42 * z * (roar ? -.35 : 1), 0, 0); r.mov(B.body, 0, 0, (-.05 * a + .05 * z) * H); jaw += roar ? .42 * max(P * .4, Q) + .02 * sin(t * 38) * Q : .08 * a + .16 * z; if (rain) ra = .30 * P * (1 - Q * .8) * (g.rainRear || 0);
    r.rot(B.head, 0, 0, sin(t * 33) * .012 * max(P * chg, Q * .5));
  } else {              // bite: a foreleg is lifted and strikes out, the antlers toss after it
    const a = P * (1 - Q); r.rot(B.body, -.07 * a + .05 * Q, 0, 0); r.rot(B.neck, .12 * a + .46 * Q, 0, 0); r.rot(B.neck1, -.10 * a + .22 * Q, 0, 0); r.rot(B.head, .22 * a + .16 * Q, 0, 0); r.mov(B.body, 0, 0, (-.07 * a + .14 * Q) * H); r.crouch += .03 * Q * H; jaw += .06 * a;
  }
  if (fl > 0) { r.rot(B.body, -fl * .05, 0, fl * .06 * sd); r.rot(B.neck, -fl * .22, fl * .22 * sd, 0); r.rot(B.head, -fl * .22, fl * .12 * sd, 0); r.crouch += fl * .05 * H; jaw += fl * .25; }
  if (ra > 0) rearUp(r, g, ra);
  s.flp = ra;
  AN.quad(r, A, e, g);
  const LF = r.legs[1], RF = r.legs[3], near = A.near, sc = s.fs || 1;
  if (slam && (P > .01 || Q > .01)) {
    const u = sst(0, .35, ra / (g.rear || .74)), c = cos(ra), q = sin(ra); r.mov(B.body, 0, -.05 * H * u, .10 * H * u * (1 - Q));
    for (let i = 0; i < 2; i++) { const L = i ? RF : LF, dy = g.sh[0] - g.hip[0] - H * (i ? .60 : .52), dz = g.sh[1] - g.hip[1] + H * (i ? .30 : .20); tuck(L, L.rx, g.hip[0] + dy * c + dz * q - .05 * H * u, g.hip[1] - dy * q + dz * c, i ? .70 : 1.00, i ? 1.1 : 1.5, u); }      // forelegs folded before the chest
    for (let i = 0; i < 4; i += 2) { const L = r.legs[i]; L.tz += .06 * H * u; }
  }
  if ((dash || bite) && P > .01) { const L = sd > 0 ? LF : RF, u = P * (1 - Q), sw = dash ? sin(t * 7.5) : 0; tuck(L, L.rx, L.ry + H * (dash ? .10 + .07 * sw : .34), L.rz + H * (dash ? -.02 - .13 * sw : .16), dash ? .55 : 1.05, dash ? .8 : 1.5, u * sst(.05, .4, u)); }      // pawing / the lifted hoof
  if (bite && Q > .01) { const L = sd > 0 ? LF : RF; tuck(L, L.rx * .8, L.ry + H * .20 * (1 - Q * .85), L.rz + H * .46, -.30, -.25, Q); }
  // tail and ears follow the mood
  const T = r.tails, sws = g.swish || .5, tw = sin(t * 2.3) * max(0, sin(t * .41 + 2)) * calm; for (let i = 0; i < T.length; i++) r.rot(T[i], 0, tw * sws * (.3 + i * .16), 0);
  if (B.earL != null) for (let i = 0; i < 2; i++) { const q = i ? -1 : 1, E = i ? B.earR : B.earL, w = sin(t * 1.3 + q * 2.2) > .86 ? sin(t * 26) * .20 : 0, back = max(dash ? max(P, Q) : 0, sweep ? P : 0, bite ? max(P, Q) * .8 : 0); r.rot(E, w - back * .5, q * (.28 * sin(t * .6 + q) * calm - al * .25 * calm + back * .5), w * .5); }
  // death
  if (d > 0 && !g.lie) { const c = AN.fall(r, A, B.body, g.h, g.rr, s.side || 1), w = s.side || 1; r.rot(B.neck, .22 * c, -w * .10 * c, -w * .12 * c); r.rot(B.head, .10 * c, 0, -w * .10 * c); jaw += .10 * c; for (let i = 0; i < 4; i++) { const L = r.legs[i]; L.lp += c * (L.front ? .45 : .10); L.fp += c * .5; } }
  if (d > 0 && g.lie) lie(r, A, g, H);
  if (B.jaw != null) r.rot(B.jaw, jaw, 0, 0);
  const c0 = max(chg, (cast || rain) ? max(P * .9, Q) : 0) * live; s.chg = c0; return c0;
}
// lies down as an animal does: knees first, then the haunches, the neck last; all four legs folded under it
function lie(r, A, g, H) {
  const B = r.B, d = A.die, f = sst(0, .26, d), h = sst(.10, .42, d), n = sst(.24, .60, d), dy = g.hip[0], down = (g.h - g.rr) * 1.0, L0 = r.legs, span = g.sh[1] - g.hip[1];
  r.rot(B.body, (f - h) * .52, 0, .10 * h * (r.st.side || 1)); r.mov(B.body, 0, -down * (f * .55 + h * .45), -.04 * H * f);
  r.rot(B.neck, .26 * f + .56 * n, .14 * n * (r.st.side || 1), 0); r.rot(B.neck1, .10 * f + .62 * n, .16 * n * (r.st.side || 1), 0); r.rot(B.head, .06 * f - .62 * n, .10 * n, .10 * n * (r.st.side || 1));
  for (let i = 0; i < 4; i++) { const L = L0[i], q = L.front ? f : h, y = L.ry * .45; if (L.front) tuck(L, L.rx * 1.12, y, L.rz - .02 * H + .10 * H * (1 - q) - .18 * H * q, 1.50, 1.75, q); else tuck(L, L.rx * 1.45, y, L.rz + .50 * H * q, -1.36, -.10, q); }
}
// place on the creature of a point given in the rest pose of a bone (for sparks at the tips)
function tip(r, bone, p, o) { const b = bone * 3, c = bone * 9, R = r.R, P = r.P, t = r.rest, x = p[0] - t[b], y = p[1] - t[b + 1], z = p[2] - t[b + 2]; o[0] = P[b] + R[c] * x + R[c + 1] * y + R[c + 2] * z; o[1] = P[b + 1] + R[c + 3] * x + R[c + 4] * y + R[c + 5] * z; o[2] = P[b + 2] + R[c + 6] * x + R[c + 7] * y + R[c + 8] * z; return o; }
// small discharges between antler tips: T = list of tip points (rest pose, head bone), k = charge
const BOLT2 = [.95, .93, 1], a3 = [0, 0, 0], b3 = [0, 0, 0];
function seg(g, a, b, w, al, sc) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], h = Math.sqrt(dx * dx + dz * dz), l = Math.sqrt(h * h + dy * dy); if (l < .01) return; g.gatR(g.CYL, a[0] * sc, a[1] * sc, a[2] * sc, Math.atan2(h, dy), Math.atan2(dx, dz), 0, w * sc, l * sc, w * sc, BOLT2, 2.6, al); }
const m3 = [0, 0, 0], n3 = [0, 0, 0];
function sparks(g, r, e, A, T, k, sc, w) {
  if (!(k > .12)) return; const B = r.B.head, n = T.length, st = Math.floor(A.t * 14);
  for (let i = 0; i < 4; i++) {
    const h = hash(st * 7 + i * 13); if (h > k * .9) continue; const i0 = Math.floor(hash(st * 3 + i * 5) * n) % n, i1 = (i0 + 1 + Math.floor(hash(st * 11 + i) * 2.99)) % n; tip(r, B, T[i0], a3); tip(r, B, T[i1], b3);
    const al = .55 + .35 * k, n6 = 6, dx = b3[0] - a3[0], dy = b3[1] - a3[1], dz = b3[2] - a3[2], j = .16 * Math.sqrt(dx * dx + dy * dy + dz * dz);
    m3[0] = a3[0]; m3[1] = a3[1]; m3[2] = a3[2]; for (let q = 1; q <= n6; q++) { const u = q / n6, z = q < n6 ? j : 0, k7 = st * 5 + i * 17 + q; n3[0] = a3[0] + dx * u + (hash(k7) - .5) * z; n3[1] = a3[1] + dy * u + (hash(k7 + 9) - .35) * z; n3[2] = a3[2] + dz * u + (hash(k7 + 5) - .5) * z; seg(g, m3, n3, .0032 * w * (1 - .45 * u), al, sc); m3[0] = n3[0]; m3[1] = n3[1]; m3[2] = n3[2]; }
  }
}
KIT.hoofed = { limbs, hoof, toe, antler, mane, pose, sparks, tip };

// ===============================================================================================================
// 雷角鹿
// ===============================================================================================================
const SL = {
  body: [0, 1.210, -.06], hips: [0, 1.290, -.560], chest: [0, 1.210, .300], neck: [0, 1.400, .480], neck1: [0, 1.680, .640], head: [0, 1.955, .770], jaw: [0, 1.896, .830], ear: [.072, 2.030, .725],
  scap: [.070, 1.420, .300], hum: [.128, 1.055, .480], rad: [.142, .895, .300], mc: [.130, .500, .335], pawF: [.128, .128, .350],
  fem: [.112, 1.225, -.600], tib: [.152, .905, -.405], mt: [.132, .600, -.770], pawH: [.130, .128, -.705], tail: [[0, 1.335, -.800], [0, 1.255, -.880], [0, 1.130, -.905]], tails: 2
};
const HA = [0, 1.255, .545], HS = 1.50, HB = [0, .700, .225];      // the head is laid out in the coordinates of the smaller 靈鹿 and enlarged
const toH = p => [(p[0] - HB[0] - HA[0]) / HS + HA[0], (p[1] - HB[1] - HA[1]) / HS + HA[1], (p[2] - HB[2] - HA[2]) / HS + HA[2]];
const SA = { q: 1, tip: [.52, .48, .56], pts: [[.052, 2.035, .845], [.115, 2.140, .770], [.255, 2.265, .665], [.395, 2.420, .610], [.470, 2.600, .640], [.455, 2.780, .735]], r: [.0285, .0230, .0200, .0180, .0150, .0085], tines: [
  { at: .08, r: .0170, pts: [[.030, .040, .090], [.056, .110, .175], [.062, .215, .235]] }, { at: .22, r: .0145, pts: [[.048, .050, .070], [.090, .125, .125], [.108, .225, .150]] }, { at: .50, r: .0155, pts: [[.020, .075, .085], [.040, .175, .155], [.040, .300, .195]] },
  { at: .72, r: .0135, pts: [[.060, .070, -.020], [.115, .165, -.045], [.135, .285, -.045]] }, { at: .87, r: .0115, pts: [[-.045, .070, .005], [-.085, .155, .000], [-.100, .255, -.015]] } ] };
for (const p of SA.pts) { p[1] += .030; p[2] -= .080; }
const STIP = []; { for (const s of [1, -1]) { const l = SA.pts[SA.pts.length - 1]; STIP.push([s * l[0], l[1], l[2]]); for (const T of SA.tines) { const o = spl(SA.pts, T.at * (SA.pts.length - 1)), p = T.pts[T.pts.length - 1]; STIP.push([s * (o[0] + p[0]), o[1] + p[1], o[2] + p[2]]); } } }
const HORN = { col: [.150, .125, .150], col2: [.225, .190, .225] }, VEIN = { col: [.62, .56, .86], col2: [.80, .76, .98] };
function* stagBody(b) {
  KIT.quadBones(b, SL);
  b.with({ res: .026, k: .075 }, () => {
    b.ell('chest', [0, 1.165, .150], [.195, .310, .400], { rot: [.08, 0, 0], tag: 'trunk' }); b.ell('chest', [0, 1.140, .400], [.150, .230, .165], { rot: [-.45, 0, 0], tag: 'trunk' }); b.cap(['body', 'hips'], [0, 1.195, -.06], [0, 1.255, -.480], .240, .185, { flat: [[1, 0, 0], .84], tag: 'trunk' }); b.cap(['chest', 'hips'], [0, 1.425, .230], [0, 1.395, -.540], .058, .066, { tag: 'trunk' }); b.ell('hips', [0, 1.270, -.640], [.165, .175, .185], { rot: [-.25, 0, 0], tag: 'rump' });
    b.cap(['chest', 'neck'], [0, 1.290, .320], [0, 1.480, .515], .215, .172, { flat: [[1, 0, 0], .72], tag: 'neck' }); b.cap(['neck', 'neck1'], [0, 1.455, .505], [0, 1.725, .650], .172, .130, { flat: [[1, 0, 0], .78], tag: 'neck' }); b.cap(['neck1', 'head'], [0, 1.705, .640], [0, 1.915, .738], .130, .094, { flat: [[1, 0, 0], .84], tag: 'neck', k: .06 });
    b.tube('tail', SL.tail, [.040, .036, .010], { tag: 'tail', res: .018, k: .03 });
  });
  yield; b.mirror(() => { limbs(b, SL, 1); const HF = { col: [.055, .050, .058], col2: [.135, .120, .130] }; hoof(b, 'pawF', SL.pawF, 1, HF); hoof(b, 'pawH', SL.pawH, 1, HF); });
  b.xf(HA, HS, HB, () => {
    b.with({ res: .0105, k: .026, tag: 'head' }, () => { b.ell('head', [0, 1.268, .575], [.053, .056, .082], { rot: [.30, 0, 0], k: .034 }); b.cap('head', [0, 1.250, .625], [0, 1.188, .775], .0420, .0290, { flat: [[1, 0, 0], .88], tag: 'muz' }); b.cap('head', [0, 1.286, .620], [0, 1.214, .770], .0205, .0200, { tag: 'muz' }); b.cap('jaw', [0, 1.212, .590], [0, 1.162, .748], .0345, .0175, { tag: 'jaw', k: .014 }); b.ell('head', [0, 1.197, .788], [.0245, .0195, .0175], { k: .010, tag: 'nose', res: .0070 }); });
    b.mirror(() => {
      b.with({ res: .0098, k: .020, tag: 'head' }, () => { b.ell('head', [.034, 1.234, .590], [.023, .044, .054], { rot: [.4, 0, 0] }); b.cap('head', [.040, 1.292, .612], [.030, 1.264, .660], .0145, .011); b.cap('head', [.028, 1.305, .562], [.034, 1.334, .556], .020, .0170, { tag: 'ped', k: .012 }); });
      b.lidEye('head', [.0450, 1.2710, .6210], .0126, [.90, .14, .42], { gaze: [.86, .02, .50], open: [.0138, .0092], tilt: -.22, lid: .0034, iris: [.30, .20, .34], sclera: [.10, .08, .10], irisR: .93, pupil: -1, lidCol: [.06, .05, .06], res: .0050 }); b.ell('head', [.0150, 1.1980, .8000], [.0052, .0068, .0110], { cut: true, k: .003, res: .0045, tag: 'nostril', rot: [0, .6, .5] }); b.ell('head', [.0355, 1.2470, .6500], [.003, .004, .012], { cut: true, k: .004, res: .006, rot: [.5, 0, 0] });
      b.group(.012, () => b.with({ res: .0070, tag: 'ear' }, () => { b.cap('ear', [.046, 1.300, .512], [.108, 1.340, .478], .0195, .0280, { flat: [[-.10, .45, .90], .40], k: .010 }); b.cap('ear', [.108, 1.340, .478], [.166, 1.372, .448], .0280, .0060, { flat: [[-.10, .45, .90], .36], k: .012, bulge: .004 }); b.cap('ear', [.066, 1.316, .518], [.150, 1.368, .476], .0190, .0060, { flat: [[-.10, .45, .90], .55], cut: true, k: .005, bulge: .006, tag: 'earIn' }); }));
      b.point('cheek', [.050, 1.215, .60]);
    });
    b.mouth('jaw', [.0300, 1.2000, .655], [.0145, 1.1770, .782], { gap: .0042, res: .0062 });
  });
  yield; b.mirror(() => { b.point('ped', [.052, 2.065, .765]); antler(b, 'head', SA, HORN, VEIN); b.lathe('head', [.0530, 2.070, .7620], [[.026, -.012], [.040, -.006], [.042, .006], [.026, .016]], { mode: 'bone', col: [.17, .14, .16], rot: [-.45, 0, -.35], sides: 14, rough: .6, lod: 1, ao: false }); });
  // mane: a ruff down the throat and the sides of the neck, rooted on the skin
  yield; const hit = b.toSkin(), NA = u => u < .5 ? mid([0, 1.330, .345], [0, 1.570, .555], u * 2) : mid([0, 1.570, .555], [0, 1.830, .690], u * 2 - 1);
  for (let i = 0; i < 132; i++) { if (i % 24 === 23) yield; const u = fr(i * .618), a = (i % 2 ? 1 : -1) * (.05 + 2.15 * fr(i * .7549 + .2)), h = hit(NA(u), [sin(a), cos(a) * -.62, cos(a) * .78]), L = lerp(.27, .15, u) * (.8 + .4 * hash(i)) * (1 - .35 * sst(1.3, 2.2, abs(a))), q = hash(i + 7) * .09 ; mane(b, u < .30 ? ['chest', 'neck'] : u < .70 ? 'neck' : ['neck1', 'neck'], h.p, h.n, [0, -.96, -.28], L * 1.06, .0165 + .008 * hash(i + 3), { col: [.250 + q, .222 + q, .272 + q], col2: [.345 + q, .312 + q, .362 + q], trans: .2, lift: .30, cup: 0, seg: 4, lod: i % 5 < 2 ? 0 : 1 }); }
}
const NSC = [[.17, 1.27, .02, .115, .5], [-.19, 1.10, .24, .10, -.7], [.15, 1.33, -.52, .12, .2], [-.15, 1.36, -.28, .085, .9]];      // lightning scars: x, y, z, length, slant
KIT.register('thunderstag', {
  tris: [18000, 4700, 1700], resK: 1.34, furMax: .075, relief: .75, tipCol: [.60, .56, .64], tipAmt: .40, sheen: .7, strand: 1.05, furFreq: 23, wet: .25, aoR: .13, thinR: .022, scale: 1, lazy: true, lodK: 1.5, tailR: .04, variants: { '': {} },
  body: stagBody,
  coat(v) {
    const y = v.y, z = v.z, leg = max(v.w('leg'), v.w('fet')), hd = min(1, v.w('head') + v.w('muz') + v.w('jaw') + v.w('nose') + v.w('ped')), ear = min(1, v.w('ear') + v.w('earIn')), nk = v.w('neck'), n = v.fbm(5.5, 3), n2 = v.fbm(19, 7), ax = abs(v.x), dk = [.170, .150, .195], pale = [.780, .745, .755];
    v.base([.462, .424, .462]).mix([.570, .528, .550], sst(.4, .75, n) * .6).mix([.235, .210, .275], sst(.05, .85, v.ny + (n - .5) * .5) * .85).mix([.640, .598, .625], sst(-.15, -.85, v.ny + (n2 - .5) * .3) * .8 * (1 - nk)); v.mix(dk, sst(.050, .016, ax - .02 * n2) * sst(.35, .8, v.ny) * (1 - hd) * .85);
    v.fur = .030 + .010 * n; v.lean = .74; v.tip = .55; v.mix([.285, .256, .320], nk * .8).mix(dk, nk * sst(.62, .40, n) * .4); v.fur += nk * (.016 + .008 * n2) * sst(1.89, 1.69, y); v.lean -= .16 * nk;
    v.mix([.215, .193, .245], leg * .9).mix([.52, .48, .51], leg * sst(.05, -.7, v.nx * v.side) * .55); v.fur = lerp(v.fur, .0085, leg * sst(.95, .70, y)); if (v.w('fet') > .5) v.fur = .010;
    const rp = sst(-.745, -.815, z + (y - 1.22) * .22 + (n2 - .5) * .03) * sst(.93, 1.05, y); if (rp > .05) { v.mark(pale, rp); v.fur += .018 * rp; v.lean -= .2 * rp; v.mix(dk, sst(.12, .3, rp) * sst(.62, .4, rp) * .6); } if (v.w('tail') > .3) { v.pat = 0; v.base(pale).mix(dk, sst(.1, .7, v.ny * .4 - v.nz * .9 + .1) * .9); v.fur = .045; }
    for (const q of NSC) { if (q[0] * v.x < 0) continue; const dy = y - q[1], dz = z - q[2], c = cos(q[4]), s = sin(q[4]), l = dy * c + dz * s, w = -dy * s + dz * c + .016 * sin(l * 46) + .010 * sin(l * 113 + 1), br = abs(w - .5 * max(0, l)) , t = sst(q[3], q[3] * .55, abs(l)), m = max(sst(.024, .007, abs(w)), l > 0 ? sst(.018, .005, br) : 0) * t; if (m > .05) { v.fur *= 1 - .92 * m; v.mix([.055, .046, .058], m).mix([.30, .22, .27], sst(.30, .45, m) * sst(.7, .5, m) * .5); v.tip *= 1 - m; } }
    if (hd > .02) { v.local(HA, HS, HB); const lz = v.lz, m = v.w('muz') * sst(.67, .75, lz), ed = v.dist('eye') / HS; v.pat *= 1 - hd; v.base([.410, .375, .435]).mix([.275, .248, .305], sst(.1, .9, v.ny) * .75).mix([.63, .59, .61], max(v.w('jaw') * .75, sst(-.1, -.7, v.ny) * .7)).mix([.115, .100, .125], sst(.020, .010, ax / HS) * sst(.60, .66, lz) * .5 * sst(.3, .8, v.ny)).mix([.55, .51, .53], m * sst(.4, -.2, v.ny) * .6).mix([.09, .078, .095], gs(ed - .017, .0055) * .8); v.fur = lerp(.020, .006, sst(.62, .74, lz)) * (1 - sst(.019, .013, ed)); v.lean = .84; v.tip = .3; }
    if (ear > .05) { const inn = sst(.1, .7, v.nz * .9 + v.ny * .3); v.pat = 0; v.base([.345, .312, .375]).mix([.56, .51, .53], inn * .7).mix(dk, sst(.225, .255, ax) * .8); v.fur = .010 + .016 * inn; v.trans = .6 * v.thin; v.ao = max(v.ao, .6); v.comb(v.side, .55, -.4, .9); }
    if (v.w('nose') > .4) { v.base([.060, .054, .064]); v.fur = 0; v.mode = 'skin'; v.rough = .30; v.pat = 0; } if (v.w('nostril') > .4) v.mix([.02, .018, .02], .8); const mo = v.mouth(); if (mo > .1) { v.mix([.16, .08, .09], mo); v.fur *= 1 - mo; } if (v.w('lid') > .55) { v.base([.075, .065, .08]); v.fur = 0; v.rough = .5; }
  },
  keep: (x, y, z) => (z > .70 && y > 1.75 ? 1.7 : 0),
  pose(r, A, e) { const c = pose(r, A, e, SG), t = A.t; KIT.glow(r.st, .13 + .05 * sin(t * 1.7 + (e.seed || 0) * 9) + c * (.78 + .22 * sin(t * 31) * sin(t * 17)), 0, 0); },
  fx(e, A, g) { const M = KIT.models.thunderstag, s = e._mk; if (!M || !s || !(s.chg > .12) || A.die > .1) return; const r = M.rig; r.R = s.R; r.P = s.P; sparks(g, r, e, A, STIP, s.chg, 1, 1); }
});
const SG = { walk: 1.8, trot: 4.6, h: 1.21, rr: .20, hip: [1.225, -.600], sh: [1.055, .480], lift: .17, stride: 1.0, bounce: 1.1, flex: .8, sway: .8, look: .8, tail: .8, tailUp: .1, low: 1, rear: .74, graze: true, swish: .8 };
