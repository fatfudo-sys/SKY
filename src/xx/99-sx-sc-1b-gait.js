// 99-sx-sc-1b-gait.js — 獸群的動作：奔、小跑、停住抬頭、擠著踏步、撞門、翻滾再爬起來、爬牆。
//   · 每一格都用 mobKit 的骨架算一次（腿是兩節反解，膝、腕、跗關節各彎自己的方向），結果存成一張貼圖；跑的時候頂點著色器自己查，JS 不算骨頭。
//   · 奔與小跑的相位照走過的路推進：腳踩著地的那一段，移動剛好等於身體走過的路，所以腳不滑。
//   · 翻滾的每一格都量一次身體最低的地方，讓牠貼著地滾，不陷下去、不浮起來。
const XX = window.XX, KIT = XX && XX.mobKit, SC = XX && XX.shouchao, BO = SC && SC.herdBody; if (!BO) return;
const { sst, clamp } = KIT.math, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, fr = x => x - Math.floor(x), lerp = (a, b, t) => a + (b - a) * t, bump = (a, m, b, x) => sst(a, m, x) * (1 - sst(m, b, x));

// 步法。ph：四隻腳落地的時刻（左後、左前、右後、右前）；d 踩地佔一步的多少；lift 抬多高；fold 前腕、後跗收多緊；cr 身子放低；y、p 起伏與俯仰；fh fc 腰背一收一放；nk hd 頸與頭平時的角度
// off 前、後腳的落點往前多少；back：在空中時往後帶、往前伸的幅度
const RUN = {
  deer: { ph: [0, .47, .09, .56], d: .27, lift: [.34, .30], fold: [1.75, .85], cr: .050, y: .075, p: .090, fh: .30, fc: .17, nk: .30, n1: .10, hd: -.30, bob: .10, off: [-.02, .16], back: .62, tail: 1.35, ear: -.45, in: .62 },
  wolf: { ph: [0, .46, .08, .55], d: .27, lift: [.20, .18], fold: [1.55, .75], cr: .060, y: .045, p: .080, fh: .46, fc: .30, nk: .42, n1: .16, hd: -.40, bob: .09, off: [.02, .13], back: .62, tail: .62, ear: -.38, in: .70 },
  boar: { ph: [0, .40, .11, .52], d: .31, lift: [.15, .13], fold: [1.35, .60], cr: .012, y: .038, p: .105, fh: .20, fc: .10, nk: .10, n1: 0, hd: .06, bob: .06, off: [0, .07], back: .55, tail: 1.1, ear: -.30, in: .82 },
  ape: { ph: [0, .44, .07, .52], d: .30, lift: [.30, .26], fold: [.95, .35], cr: .060, y: .085, p: .200, fh: .30, fc: .12, nk: .02, n1: .02, hd: .02, bob: .10, off: [.16, .16], back: .60, tail: 0, ear: 0, in: .92 }
};
const TROT = {
  deer: { ph: [0, .52, .5, .02], d: .43, lift: [.20, .15], fold: [1.35, .55], cr: .012, y: .030, p: 0, fh: .02, fc: .02, nk: -.06, n1: -.04, hd: .02, bob: .03, off: [0, .02], back: .25, tail: .5, ear: 0, in: .8 },
  wolf: { ph: [0, .52, .5, .02], d: .45, lift: [.12, .10], fold: [1.1, .5], cr: .022, y: .022, p: 0, fh: .02, fc: .02, nk: .30, n1: .1, hd: -.28, bob: .03, off: [0, .02], back: .2, tail: .22, ear: 0, in: .75 },
  boar: { ph: [0, .52, .5, .02], d: .45, lift: [.10, .08], fold: [1.0, .45], cr: .006, y: .018, p: 0, fh: .02, fc: .02, nk: .10, n1: 0, hd: .05, bob: .03, off: [0, .02], back: .2, tail: .5, ear: 0, in: .85 },
  ape: { ph: [0, .55, .5, .05], d: .52, lift: [.15, .12], fold: [.45, .2], cr: .045, y: .025, p: .02, fh: .04, fc: .04, nk: .04, n1: .02, hd: .02, bob: .04, off: [.05, .06], back: .15, tail: 0, ear: 0, in: .95 }
};
const POLE = r => { for (const L of r.legs) if (L.pole0) for (let k = 0; k < 3; k++) L.pole[k] = L.pole0[k]; };

// 一步的第 ph 格
function stride(r, G, K, ph, L0) {
  const B = r.B, H = r.legs[0].len, S = G.d * L0, ape = K.i === 3, ex = (G.ph[2] + G.d + G.ph[1]) / 2 - .02, ga = cos(TAU * (ph - ex - .5)), pit = G.p * sin(TAU * (ph - ex + .06)), tr = G === TROT[K.k];
  const y = -G.cr + G.y * (tr ? cos(TAU * 2 * (ph - .02)) : .62 * cos(TAU * 2 * (ph - ex)) + .38 * (K.i === 0 ? -ga : ga * .4));
  r.mov(B.body, 0, y, 0); r.rot(B.body, pit, 0, tr ? .025 * sin(TAU * ph) : .03 * sin(TAU * (ph - .1)));
  r.rot(B.hips, -G.fh * ga - (ape ? .05 : .02), tr ? .05 * sin(TAU * ph) : .03, tr ? .05 * sin(TAU * ph) : 0); r.rot(B.chest, G.fc * ga, tr ? -.05 * sin(TAU * ph) : -.02, 0);
  const nod = G.bob * sin(TAU * (ph - ex + .18)); r.rot(B.neck, G.nk - pit * .55 - G.fc * ga * .55 + nod, 0, 0); r.rot(B.neck1, G.n1 - pit * .2 - G.fc * ga * .25 + nod * .5, 0, 0); r.rot(B.head, G.hd - pit * .25 - G.fc * ga * .2 - nod * 1.1, 0, .02 * sin(TAU * ph)); r.rot(B.jaw, K.i === 1 ? .16 : K.i === 3 ? .10 : .03, 0, 0);
  if (B.earL != null) { const f = .10 * sin(TAU * (ph + .3)); r.rot(B.earL, G.ear * .8 + f, -G.ear * .35, G.ear * -.3); r.rot(B.earR, G.ear * .8 + f, G.ear * .35, G.ear * .3); }
  for (let i = 0; i < r.tails.length; i++) r.rot(r.tails[i], (i ? .14 : 1) * G.tail + .16 * sin(TAU * (ph - .12 * i) + 1.2), .05 * sin(TAU * ph - i * .5), 0);
  for (let i = 0; i < 4; i++) {
    const L = r.legs[i], front = L.front, k = front ? 0 : 1, p = fr(ph - G.ph[i]), st = p < G.d; let z, u = 0, q = 0;
    if (st) { q = p / G.d; z = S * (.5 - q); } else { q = (p - G.d) / (1 - G.d); const q2 = q * q, q3 = q2 * q, m = -L0 * (1 - G.d) * G.back; z = S * (-.5 + (3 * q2 - 2 * q3)) + m * (2 * q3 - 3 * q2 + q); u = Math.pow(sin(PI * Math.pow(q, front ? .72 : .80)), 1.15); }
    const off = G.off[k] * H, sw = st ? 0 : 1, zz = z / H, toe = st ? sst(.68, 1, q) : 1 - sst(.55, .96, q), fold = sw * bump(.0, front ? .36 : .34, front ? .84 : .80, q), fly = sw * sst(.62, .86, q) * (1 - sst(.92, 1, q));
    L.on = true; L.tx = L.rx * G.in; L.tz = L.rz + z + off; L.ty = L.ry + G.lift[k] * H * u;
    if (ape) { if (front) { L.lp = -zz * .55 + fold * G.fold[0] + toe * .10 - fly * .35; L.fp = L.lp; const s = L.side, P = L.pole; P[0] = lerp(L.pole0[0], s * .8, .35); P[1] = lerp(L.pole0[1], -.2, .2); } else { L.lp = toe * .50 + fold * G.fold[1] - fly * .3; L.fp = L.lp * .8; L.tx = L.rx * 1.12; } }
    else if (front) { L.lp = -zz * .80 + toe * .22 + fold * G.fold[0] - fly * .18; L.fp = toe * .65 + fold * (G.fold[0] + .55) - fly * .30; }
    else { L.lp = -zz * .55 + toe * .30 + fold * G.fold[1] - fly * .30; L.fp = toe * .75 + fold * (G.fold[1] + .75) - fly * .28; }
    L.ty += max(0, sin(st ? toe * .65 : 0)) * L.ry * .8;
    if (front) { const s = L.side > 0 ? B.scapL : B.scapR; r.rot(s, -zz * .34, 0, 0); r.mov(s, 0, st ? .015 * sin(PI * q) : 0, zz * .035); }
  }
}
// 站著：四腳放回原處；up 抬頭 0…1
function stand(r, K, t, o) {
  const B = r.B, br = sin(t * TAU); r.scl(B.chest, 1 + br * .016, 1 + br * .010, 1); r.mov(B.body, 0, -(o.cr || 0) + br * .004, o.z || 0); for (const L of r.legs) { L.on = true; L.tx = L.rx; L.ty = L.ry; L.tz = L.rz; }
  const u = o.up || 0, a = [[-.30, -.22, .16], [-.30, -.20, .34], [-.20, -.10, -.02], [-.16, -.20, -.10]][K.i]; r.rot(B.body, -.05 * u * (K.i === 3 ? 3 : 1), 0, 0); r.rot(B.neck, a[0] * u, 0, 0); r.rot(B.neck1, a[1] * u, 0, 0); r.rot(B.head, a[2] * u, 0, 0);
  if (B.earL != null) { r.rot(B.earL, .15 * u, .35 * u, 0); r.rot(B.earR, .15 * u, -.35 * u, 0); }
}
// 翻滾：side ±1 往哪一邊；flip：頭朝下翻一圈。t 0…1（實際 dur 秒）。回傳貼地的程度（1 = 照最低點貼地）
const YAW = 1.05;
function tumble(r, K, t, side, flip) {
  const B = r.B, H = r.legs[0].len, h = r.rest[B.body * 3 + 1], rr = K.r * .86, T1 = .06, T2 = .36, T3 = .50, T4 = .74, T5 = .80;
  const go = clamp((t - .015) / (T2 - .015), 0, 1), e1 = go * (1.55 - .55 * go), up = sst(T3, T4, t), down = sst(0, T1 + .05, t) * (1 - up), lie = K.i === 3 ? 1.15 : 1.36;
  const yaw = side * YAW * (flip ? sst(T2, T4, t) : sst(.02, .22, t)), roll = flip ? side * (lie * .9 * sst(T2 - .06, T3 - .06, t)) * (1 - up) : side * ((TAU + lie) * e1 - (lie) * up), pitch = flip ? TAU * e1 + .25 * bump(T2, T3, T4, t) : .42 * bump(0, .07, .26, t) - .30 * bump(T3, T3 + .10, T4, t);
  const hop = (flip ? .34 : .20) * H * max(0, sin(PI * clamp(t / .17, 0, 1))) + .10 * H * max(0, sin(PI * clamp((t - .19) / .11, 0, 1)));
  const yb = lerp(h, rr, down) + hop; r.place(B.body, 0, yb, r.rest[B.body * 3 + 2] * .3, pitch, yaw, flip ? roll : roll);
  const sh = t > T4 ? sin((t - T4) / (1 - T4) * TAU * 4.5) * bump(T4, T5 + .04, 1, t) : 0;
  const tuck = down * (1 - .55 * bump(T2 - .04, T3 - .03, T3 + .06, t)), kick = down * sst(T2 - .08, T2 + .04, t);
  r.rot(B.hips, -.42 * tuck, 0, sh * .16); r.rot(B.chest, .26 * tuck, 0, -sh * .20); r.rot(B.neck, .55 * tuck - .30 * bump(T3 - .05, T3 + .08, T4, t), .1 * side * kick, sh * .28); r.rot(B.neck1, .35 * tuck, 0, sh * .30); r.rot(B.head, .30 * tuck, 0, -sh * .55); r.rot(B.jaw, .10 * down, 0, 0);
  if (B.earL != null) { r.rot(B.earL, -.3 * down, sh, sh); r.rot(B.earR, -.3 * down, sh, sh); } for (let i = 0; i < r.tails.length; i++) r.rot(r.tails[i], .35 * tuck, sh * .5, 0);
  const cy = cos(yaw), sy = sin(yaw), bz = r.rest[B.body * 3 + 2] * .3 - r.rest[B.body * 3 + 2] * cy, bx = -r.rest[B.body * 3 + 2] * sy;
  for (let i = 0; i < 4; i++) {
    const L = r.legs[i], f = L.front, w = sin(t * 46 + i * 1.9) * kick, a0 = f ? T3 + .02 : T3 + .10, on = sst(a0, a0 + .09, t), pre = 1 - sst(0, T1 + .03, t);
    L.sv = [L.rx, L.ry, L.rz]; L.on = true; L.follow = 1 - max(on, pre); const x = L.rx * lerp(1, 1.18, up * (1 - sst(T4, 1, t))), z = L.rz; L.tx = bx + x * cy + z * sy; L.tz = bz - x * sy + z * cy; L.ty = L.ry + .10 * H * bump(a0 - .02, a0 + .05, a0 + .12, t); L.fy = yaw;
    const k = tuck * (1 - on); L.ry += H * (f ? .40 : .34) * k + H * .10 * w; L.rz += H * ((f ? -.06 : .20) * k + (f ? .34 : .26) * w); L.lp = (f ? 1.15 : .55) * k + .35 * w * f; L.fp = L.lp * 1.2;
  }
  return max(down, .0);
}
const untuck = r => { for (const L of r.legs) if (L.sv) { L.rx = L.sv[0]; L.ry = L.sv[1]; L.rz = L.sv[2]; L.sv = null; } };
// 撞門：t 0…1，.42 是撞上的那一下
function ram(r, K, t) {
  const B = r.B, back = bump(0, .20, .40, t), hit = sst(.30, .42, t) * (1 - sst(.46, .92, t)), jolt = bump(.41, .45, .60, t); const H = r.legs[0].len;
  stand(r, K, 0, { cr: .05 * back * H + .02 * H, z: -.26 * H * back + .34 * H * hit }); r.rot(B.jaw, .08 * hit, 0, 0);
  if (K.i === 3) {      // 兩拳舉高砸下
    const up = bump(0, .24, .42, t), dn = sst(.34, .42, t) * (1 - sst(.60, .95, t)); r.rot(B.body, -.70 * up - .28 * dn, 0, 0); r.mov(B.body, 0, .10 * up, -.10 * up); r.rot(B.head, .30 * up + .2 * dn, 0, 0); r.rot(B.jaw, .35 * up, 0, 0);
    for (const L of r.legs) if (L.front) { const u = max(up, dn), y = lerp(1.25, 2.15, up * (1 - dn)); L.tx = lerp(L.rx, L.side * .30, u); L.ty = lerp(L.ry, y, u); L.tz = lerp(L.rz, lerp(.35, 1.02, dn), u); L.lp = L.fp = lerp(0, lerp(-2.5, -1.5, dn), u); L.pole[0] = lerp(L.pole0[0], L.side, .7 * u); } }
  else if (K.i === 1) {      // 狼：人立起來撲在門上
    const u = bump(.10, .42, .90, t); r.rot(B.body, -.78 * u, 0, 0); r.mov(B.body, 0, .20 * u, .10 * u); r.rot(B.neck, .25 * u, 0, 0); r.rot(B.head, .30 * u - .3 * jolt, 0, 0); r.rot(B.jaw, .5 * bump(.2, .5, .9, t), 0, 0);
    for (const L of r.legs) if (L.front) { L.ty = lerp(L.ry, 1.02 - .16 * sst(.45, .85, t) * L.side, u); L.tz = lerp(L.rz, .62, u); L.lp = lerp(0, -1.15, u); L.fp = lerp(0, -.9, u); } }
  else { const dn = max(back * .8, hit); r.rot(B.body, .06 * dn - .05 * jolt, 0, 0); r.rot(B.neck, (K.i ? .32 : .75) * dn - (K.i ? .55 : .2) * jolt, 0, 0); r.rot(B.neck1, (K.i ? 0 : .30) * dn, 0, 0); r.rot(B.head, (K.i ? .28 : .42) * dn - (K.i ? .5 : .2) * jolt, .10 * jolt, .12 * jolt); r.rot(B.hips, -.12 * hit, 0, 0); r.rot(B.chest, .10 * hit, 0, 0); }
  for (const i of [0, 2]) { const L = r.legs[i]; L.tz -= .07 * r.legs[0].len * hit; L.lp += .2 * hit; L.fp += .3 * hit; }
}
// 擠著：左右換腳、甩頭、往前頂
function mill(r, K, t) {
  const B = r.B, H = r.legs[0].len; stand(r, K, t * 2, { cr: .03 * H, up: .35 + .35 * sin(TAU * t + .6) }); r.rot(B.body, 0, .03 * sin(TAU * t), .025 * sin(TAU * t)); r.mov(B.body, .02 * sin(TAU * t), .012 * cos(TAU * t * 2), .04 * H * sin(TAU * t * 2)); r.rot(B.neck, .10 * sin(TAU * t * 2), .28 * sin(TAU * t), 0); r.rot(B.head, .06, .22 * sin(TAU * t + .5), .10 * sin(TAU * t)); r.rot(B.jaw, .10 + .10 * sin(TAU * t * 2), 0, 0);
  for (let i = 0; i < 4; i++) { const L = r.legs[i], p = fr(t - [0, .75, .5, .25][i]), u = p < .22 ? sin(PI * p / .22) : 0; L.ty += .13 * H * u; L.tz += .05 * H * u; L.lp += (L.front ? .9 : .35) * u; L.fp += 1.1 * u; }
}
// 爬牆：牆面在身前 WALL 公尺（個頭 1），一格往上 RISE 公尺
const WALL = .74, RISE = 1.30;
function climb(r, K, t) {
  const B = r.B, d = .60, sw = sin(TAU * t); r.place(B.body, .05 * sw, 1.05, WALL - .56, -1.30, .07 * sw, .10 * sw); r.rot(B.hips, .30, 0, -.10 * sw); r.rot(B.chest, -.08, .10 * sw, .10 * sw); r.rot(B.neck, .10, .10 * sw, 0); r.rot(B.neck1, -.12, 0, 0); r.rot(B.head, -.10 + .08 * sin(TAU * t * 2), .12 * sw, 0); r.rot(B.jaw, .12, 0, 0);
  for (let i = 0; i < 4; i++) { const L = r.legs[i], f = L.front, p = fr(t - [0, .5, .5, 0][i] - (f ? .04 : 0)), S = d * RISE; let y, o = 0; if (p < d) y = S * (.5 - p / d); else { const q = (p - d) / (1 - d); y = S * (-.5 + sst(0, 1, q)); o = sin(PI * q); }
    L.on = true; L.tx = L.side * (f ? .46 : .40); L.ty = (f ? 1.86 : .52) + y; L.tz = WALL - (f ? .07 : .12) - o * (f ? .22 : .16); L.lp = L.fp = f ? -2.55 + .5 * o : -1.05 + .5 * o; const P = L.pole; P[0] = L.side * .85; P[1] = f ? -.35 : .3; P[2] = f ? -.2 : -.1; }
}

// ================= 烘成貼圖 =================
// 一段 = [名字, 格數, 秒數, 循環, 畫一格]。每段最後多一格（循環的接回第一格），取樣時前後兩格由貼圖自己混
const E1 = new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
BO.bake = function* (kind, M) {
  const K = BO.K[kind], r = M.rig, n = M.nb, H = n * 3; K.k = kind; if (kind === 'ape') for (const L of r.legs) if (!L.pole0) L.pole0 = Float32Array.from(L.pole);
  const st = { sp: new Float32Array(48), fs: 1, ph: 0, run: 1 }, fly = K.i === 3 ? 1.12 : 1, C = [
    ['run', 32, 0, 1, t => stride(r, RUN[kind], K, t, K.step)], ['trot', 24, 0, 1, t => stride(r, TROT[kind], K, t, K.trot)],
    ['look', 24, 3.2, 1, t => stand(r, K, t, { up: 1 })], ['mill', 24, 1.9, 1, t => mill(r, K, t)], ['ram', 28, 1.15, 0, t => ram(r, K, t)],
    ['rollL', 72, 2.35 * fly, 0, t => tumble(r, K, t, 1, 0)], ['rollR', 72, 2.35 * fly, 0, t => tumble(r, K, t, -1, 0)], ['flip', 72, 2.45 * fly, 0, t => tumble(r, K, t, K.i & 1 ? 1 : -1, 1)]];
  if (K.i === 3) C.push(['climb', 24, 0, 1, t => climb(r, K, t)]);
  let W = 0; const clips = {}; for (const c of C) { clips[c[0]] = { f0: W, n: c[1], dur: c[2], loop: !!c[3] }; W += c[1] + 2; } W = Math.ceil(W / 4) * 4;
  const D = new Float32Array(W * H * 4), Z = new Float32Array(n * 12), geo = new Float32Array(M.geo), by = new Uint8Array(M.geo), GS = KIT.GST, L3 = M.lods[M.lods.length - 1].solid, seen = new Set(), low = [];
  for (let i = L3[0]; i < L3[0] + L3[1]; i++) { const v = M.idx[i]; if (!seen.has(v)) { seen.add(v); if (!(K.i === 0 && by[v * GS + 16] === r.B.horn)) low.push(v); } }
  const feet = {}; for (const [name, N, , loop, fn] of C) {
    const f0 = clips[name].f0, F = feet[name] = [], roll = name.startsWith('roll') || name === 'flip';
    for (let j = 0; j <= N; j++) {
      r.begin(st, 0); POLE(r); const t = loop ? (j % N) / N : j / N, stick = fn(t) || 0; r.solve(); r.write(Z, 0, 0, 0, 0, E1, 1); untuck(r); F.push(r.legs.map(L => [r.P[L.f * 3], r.P[L.f * 3 + 1], r.P[L.f * 3 + 2]]));
      if (roll) { let y = 9; for (const v of low) { let q = 0; for (let k = 0; k < 4; k++) { const w = by[v * GS + 20 + k]; if (!w) continue; const o = by[v * GS + 16 + k] * 12 + 4; q += w / 255 * (Z[o] * geo[v * 8] + Z[o + 1] * geo[v * 8 + 1] + Z[o + 2] * geo[v * 8 + 2] + Z[o + 3]); } if (q < y) y = q; } const air = y > 0 ? 1 - sst(.10, .34, t) * .999 : 0, d = -(y + .012) * (y < 0 ? 1 : max(0, stick * (1 - air))); for (let k = 0; k < n; k++) Z[k * 12 + 7] += d; }
      for (let k = 0; k < H; k++) D.set(Z.subarray(k * 4, k * 4 + 4), (k * W + f0 + j) * 4); if (j === N) for (let k = 0; k < H; k++) D.set(Z.subarray(k * 4, k * 4 + 4), (k * W + f0 + N + 1) * 4);
    }
    yield;
  }
  return { W, H, D, clips, feet, yaw: YAW };
};
BO.gait = { RUN, TROT, WALL, RISE, YAW, HIT: .42 };
// 換一套步法數字之後重烘（試驗場用）：腳踩著的時候滑了多少（公尺），越接近零越好
BO.slip = function (kind, name, b) { const K = BO.K[kind], G = (name === 'run' ? RUN : TROT)[kind], F = b.feet[name], N = F.length - 1, L0 = name === 'run' ? K.step : K.trot; let worst = 0; for (let i = 0; i < 4; i++) { let a = 1e9, c = -1e9; for (let j = 0; j < N * 2; j++) { const t = j / N, p = fr(t - G.ph[i]); if (p > .03 && p < G.d - .03) { const s = Math.floor(t - G.ph[i]), z = F[j % N][i][2] + (t - s) * L0; if (s === 0) { a = min(a, z); c = max(c, z); } } } worst = max(worst, c - a); } return +worst.toFixed(3); };
