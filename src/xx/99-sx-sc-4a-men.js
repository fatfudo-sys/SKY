// 99-sx-sc-4a-men.js — 〈獸潮〉裡的守軍：操其他床弩的、搬箭的、頂門的、傷兵與醫官。用城裡的人群（XX.qzLife：整批畫），不擋路、不能打、也不會被打倒。
//   弩手跟著自己那一架轉、放箭之後上弦；你坐上去，他讓到旁邊指路；獸到身邊就抱頭蹲下。撞門時頂門的人跟著往後一震。
//   第 2 層：關牆頭上還站著人，看你往谷裡走。說明：docs/modules/fuben-shouchao.md 第 10 節
const XX = window.XX, MD = XX && XX.modi, SC = XX && XX.shouchao, L = XX && XX.qzLife; if (!MD || !MD.floor || !SC || !L || !L.person || !L.fig || !L.motion) return;
const FIG = L.fig, MO = L.motion, { ARCH, CARRY, HEAD, HATS, SL, BN, RIGS } = FIG, { rod, ell, lathe, ribbon } = FIG, { both, rigid, eul, wave } = MO, CL = MO.CL;
const P = S.player, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = PI * 2, min = Math.min, max = Math.max, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, err = (w, e) => XX.logErr && XX.logErr('shouchao:men.' + w, e), WZ = SC.WZ, TOP = SC.TOP;
const NS = SC.men = { list: [], on: true, stat: {} };

// ================= 動作：瞄、上弦、抱頭、頂門、烤火、歇著 =================
const M = RIGS.M, W2 = wave;
Object.assign(MO.CLIPS, {
  scAim: { R: M, n: 32, dur: 3.6, lean: .20, squat: .05, feet: [[.26, .05], [-.24, -.07]], head: [-.08, 0, 0], arms: both((k, q, s, R) => [k * (.20 + .006 * W2(q, 1)) * s, (1.06 + .008 * W2(q, 2)) * s, .46 * s], k => [-k * .25, .1, 1], k => [-k * .6, .8, .1]) },
  scCrank: { R: M, n: 32, dur: 1.05, lean: .36, squat: .09, feet: [[.24, .08], [-.22, -.10]], head: [.10, 0, 0], arms: (k, q, s) => { const a = q * TAU + (k > 0 ? PI : 0); return { hand: [k * .27 * s, (.92 + .17 * cos(a)) * s, (.42 + .17 * sin(a)) * s], pole: [k * .9, -.5, -.5] }; } },
  scDuck: { R: M, n: 24, dur: .9, sq: 1, low: .36, lean: .75, head: [.30, 0, 0], arms: (k, q, s, R, P) => ({ hand: P.at(BN.head, [k * .115 * s, R.headC + (.075 + .006 * W2(q, 2)) * s, -.02 * s]), pole: [k * .9, -.2, .5], up: [-k * .7, .5, -.2], fwd: [0, -.6, .5] }) },
  scBrace: { R: M, n: 32, dur: 1.5, lean: .62, squat: .12, feet: [[.20, .05], [-.52, -.05, 0, .02, .5]], head: [.22, 0, 0], arms: both((k, q, s, R) => [k * .26 * s, (1.34 + .012 * W2(q, 1)) * s, (.66 + .015 * W2(q, 2)) * s], k => [0, .95, .3], k => [0, .1, 1]) },
  scWarm: { R: M, n: 32, dur: 4.4, lean: .10, hd: 1, feet: [[.03, .04], [-.02, -.04]], arms: both((k, q, s, R) => [k * (.15 + .02 * W2(q, 2, k * .2)) * s, (1.02 + .015 * W2(q, 1, k * .3)) * s, .38 * s], k => [0, .35, 1], k => [0, -1, .2]) },
  scRest: { R: M, n: 32, dur: 7, sit: 1, lean: .30, hd: 1, head: [.16, 0, 0], arms: (k, q, s) => k < 0 ? { hand: [-.10 * s, .60 * s, .30 * s], pole: [-.9, -.3, -.3], up: [.3, -.2, .9], fwd: [.6, .5, 0] } : { hand: [.02 * s, .74 * s, .26 * s], pole: [.9, -.4, -.2], up: [-.9, .1, .3], fwd: [0, 1, 0] } },
  scHaul: { R: M, n: 32, stride: 1.16, lean: .06, lift: .075, swing: .34, side: .05, arms: (k, q, s, R, P) => k < 0 ? { hand: P.at(BN.chest, [-.20 * s, R.shY + .11 * s, .20 * s]), pole: [-.8, -.6, .1], up: [.4, .7, .4], fwd: [.5, 0, -.8] } : {} }
});
for (const k of ['scAim', 'scCrank', 'scDuck', 'scBrace', 'scWarm', 'scRest', 'scHaul']) MO.reserveClip(k);

// ================= 樣子：四種。一種樣子一次畫完，種類越少越省 =================
CARRY.scBolts = (B, R, Q) => { const s = R.top / 1.7, b = BN.chest, y = R.shY + .115 * s, x = -.165 * s, n = [6, 5, 4, 3][Q], off = [[0, 0], [-.055, .012], [.05, .015], [-.02, .062]]; for (let i = 0; i < (Q > 2 ? 1 : 4); i++) { const u = x + off[i][0] * s, v = y + off[i][1] * s, r = Q > 2 ? .055 : .021; rod(B, [u, v, -.78 * s], [u, v - .02 * s, .74 * s], r * s, b, SL.WOOD, n, { c: [1.15, .95, .7] }); if (Q > 2) return; ell(B, [u, v - .022 * s, .80 * s], [.040 * s, .040 * s, .085 * s], b, SL.PLAIN, Q ? 6 : 9, Q ? 4 : 6, { c: [.82, .77, .64] }); if (Q < 2) for (let j = 0; j < 3; j++) { const a = j / 3 * TAU; ribbon(B, [[u + sin(a) * .03 * s, v + cos(a) * .03 * s, -.76 * s], [u + sin(a) * .03 * s, v + cos(a) * .03 * s, -.60 * s]], [sin(a) * .028 * s, cos(a) * .028 * s, 0], b, SL.PLAIN, { c: [.55, .12, .09] }); } } };
CARRY.scBand = (B, R, Q) => { const s = R.top / 1.7, C = R.headC, h = R.hs || 1; if (Q < 3) lathe(B, [0, C + .045 * h, .0], [[.099 * h, -.022], [.104 * h, 0], [.100 * h, .022]], Q ? 10 : 18, BN.head, SL.PLAIN, { c: [.86, .82, .72], rad: a => 1 + .10 * Math.abs(cos(a)) }); if (Q < 2) { const p = [.185 * s, R.shY - .20 * s, 0]; void p; ell(B, [.05 * h, C + .05 * h, .098 * h], [.026 * h, .02 * h, .008 * h], BN.head, SL.PLAIN, 8, 5, { c: [.55, .13, .10] }); ribbon(B, [[-.13 * s, R.shY + .03 * s, .06 * s], [-.02 * s, R.chest - .02 * s, .165 * s], [.10 * s, R.spine + .16 * s, .15 * s]], [.03 * s, .03 * s, .004], BN.chest, SL.PLAIN, { c: [.86, .82, .72] }); } };
L.DYE.scMen = { a: L.hx('5c6066 666058 54606a 6a6a6c 5f5650'), b: L.hx('4a4644 554a40 3f444c'), c: L.hx('8a3428 6a3a2c 38485c') };
L.DYE.scLay = { a: L.hx('6a6c6a 5d625f 736a5c'), b: L.hx('4a4644 4c4a44'), c: L.hx('8a8068 7a7462 6e6a60') };
L.DYE.scAid = { a: L.hx('b5ab94 a49a86 8f9a94'), b: L.hx('5a5650 4c5258'), c: L.hx('c2b89e 9aa79a') };
const add = (k, d) => { ARCH[k] = Object.assign({ up: 1, R: M }, d); };
add('scMan', { wear: ['armor', {}], head: ['helm', 'm2', 'mus'], grip: 'open', walk: 'walk', stand: ['idle', 'akimbo'], tint: 'scMen', sc: [.98, 1.05] });
add('scHaul', { wear: ['work', { seed: 2.9, roll: 1 }], head: ['jin', 'm4'], carry: ['scBolts'], walk: 'scHaul', stand: ['idle'], tint: 'scLay', sc: [.97, 1.03] });
add('scHurt', { wear: ['work', { seed: 4.7 }], head: ['topknot', 'm', 'mus'], carry: ['scBand'], walk: 'walk', stand: ['scRest', 'sit'], tint: 'scLay', sc: [.96, 1.02] });
add('scMedic', { wear: [FIG.WEAR.cook ? 'cook' : 'work', { seed: 1.8, roll: 1, shoe: 'cloth' }], head: ['wrapbun', 'o', 'goat'], walk: 'walk', stand: ['tend', 'talk'], tint: 'scAid', sc: [.96, 1.0] });

// ================= 每個人每幀 =================
let save_ = false;      // 低、中畫質：你在牆頂的時候，校場裡看不到的人就不畫
const low = () => typeof qName === 'string' && qName === 'low', turn = (a, y, dt, v) => { let g = (y - a.W) % TAU; if (g > PI) g -= TAU; if (g < -PI) g += TAU; a.W += clamp(g, -v * dt, v * dt); };
/** 換姿勢：半秒接過去 */
function pose(a, name, dt) { const c = CL[name]; if (!c) return; if (a.want !== name) { if (a.cs2) { if (a.xf > .5) a.cs = a.cs2; a.xf = 0; a.cs2 = null; } a.want = name; if (a.cs !== c) { a.cs2 = c; a.xf = 0; } } if (a.cs2) { a.xf += dt * 3.2; if (a.xf >= 1) { a.cs = a.cs2; a.cs2 = null; a.xf = 0; } } }
let FO = [], foT = 0; const near = (x, z, r) => { for (const e of FO) if (hyp(e.x - x, e.z - z) < r + (e.mdBoss ? 3.5 : 0)) return e; return null; };
/** 走到 (x, z)：回 true = 到了 */
function walk(a, x, z, v, dt) { const dx = x - a.x0, dz = z - a.z0, d = hyp(dx, dz); if (d < .06) { a.mv = max(0, a.mv - dt * 5); return true; } const st = min(d, v * dt); a.x0 += dx / d * st; a.z0 += dz / d * st; a.ph = (a.ph + st / a.stride) % 1; a.mv = min(1, a.mv + dt * 5); if (d > .15) turn(a, Math.atan2(dx, dz), dt, 7); return false; }
/** 主角走過來就側身讓一步 */
function put(a, y, dt) { const s = MD.live; if (!s) return; a.fk = save_ && P.y - s.y > 7 && (y < 4 && !(a.z0 > -24) || a.haul && SC.waves && /^(on|king)$/.test(SC.waves.ph)) ? 0 : 1; const X = s.x + a.x0, Z = s.z + a.z0, dx = X - P.x, dz = Z - P.z, d = hyp(dx, dz), k = min(1, dt * 7), w = d < 1.25 && Math.abs(P.y - s.y - y) < 1.6 ? (1.25 - d) : 0, ux = d > .05 ? dx / d : 1, uz = d > .05 ? dz / d : 0; a.sx += (ux * w - a.sx) * k; a.sz += (uz * w - a.sz) * k; a.X = X + a.sx; a.Y = s.y + y; a.Z = Z + a.sz; }
function man(s, key, x, y, z, yaw, fn, o) { try { const a = L.person(key, { fn: (a, now, dt, close) => { try { fn(a, now, min(dt, .1), close); } catch (e) { a.fn = null; err(key, e); } }, X: s.x + x, Y: s.y + y, Z: s.z + z, W: yaw, fk: 1, x0: x, z0: z, y0: y, W0: yaw, hx: x, hz: z, sx: 0, sz: 0, go: 1, mv: 0, xf: 0 }, Object.assign({ list: NS.list }, o)); a.lt = 0; a.want = Object.keys(CL).find(k => CL[k] === a.cs); return a; } catch (e) { err(key, e); return null; } }
const V = () => SC.waves || {}, B = () => SC.bow || {}, fight = () => { const p = V().ph; return p === 'on' || p === 'king'; };

// ---- 弩手 ----
function gunner(i, side) { return (a, now, dt) => {
  const Q = B().list && B().list[i], b = SC.bows[i], yaw = Q ? Q.yaw : b.yaw, mine = B().cur === i, R = side ? 2.0 : 2.75, off = side ? side * 1.45 : mine ? 1.9 : 0; const bx = b.x - sin(yaw) * R + cos(yaw) * off, bz = b.z - cos(yaw) * R - sin(yaw) * off, X = MD.live.x, Z = MD.live.z, f = near(X + a.x0, Z + a.z0, side ? 3.2 : 3.6); if (Q && Q.kick > .7) a.shot = now;
  const there = walk(a, bx, bz, 2.2, dt); if (there || a.mv < .3) turn(a, f ? Math.atan2(X + a.x0 - f.x, Z + a.z0 - f.z) : mine && !side ? yaw + .5 : yaw + (side ? -side * .55 : 0), dt, 5);
  if (f) a.duck = now + 1.1; const V0 = V(), on = V0.ph === 'on' && !(B().crewOn === false), t = now - (a.shot || -9); pose(a, now < (a.duck || 0) ? 'scDuck' : side ? (t < 2.4 && t > .2 ? 'scCrank' : V0.ph === 'done' ? 'akimbo' : 'idle') : mine ? 'talk' : on || V0.ph === 'king' ? (t > .25 && t < 2.2 ? 'scCrank' : 'scAim') : V0.ph === 'done' ? 'talk2' : a.seed > .5 ? 'akimbo' : 'scAim', dt); put(a, TOP, dt); }; }
// ---- 搬箭：車邊抱一捆，上石階，送到弩邊，走回來 ----
const ROUTE = s => [[s * 18.4, -34.6], [s * 19.6, -46.3], [s * 26, -46.6], [s * 26, -44], [s * 26, -22.4], [s * 24.2, -18.8], [s * 18, -17.2]];
function hauler(s, k0) { const R = ROUTE(s); return (a, now, dt) => {
  if (a.i == null) { a.haul = 1; a.i = k0; a.dir = 1; a.x0 = R[k0][0]; a.z0 = R[k0][1]; a.rest = 0; } const X = MD.live.x, Z = MD.live.z, f = near(X + a.x0, Z + a.z0, 4); if (f) { a.duck = now + 1.2; } if (now < (a.duck || 0)) { a.mv = max(0, a.mv - dt * 6); pose(a, 'scDuck', dt); put(a, a.y0, dt); return; } pose(a, 'idle', dt);
  if (a.rest > 0) { a.rest -= dt; a.mv = max(0, a.mv - dt * 5); } else if (walk(a, R[a.i][0], R[a.i][1], fight() ? 2.5 : 1.65, dt)) { if (a.i === R.length - 1 && a.dir > 0) { a.dir = -1; a.rest = 2.6; } else if (a.i === 0 && a.dir < 0) { a.dir = 1; a.rest = 3.4; } a.i = clamp(a.i + a.dir, 0, R.length - 1); }
  const y = clamp((a.z0 + 44.5) / 21, 0, 1) * TOP * (Math.abs(a.x0) > 20 || a.z0 > -23.5 ? 1 : 0), g = a.z0 > -45 ? stairY(a.x0, a.z0, y) : 0; a.y0 += (g - a.y0) * min(1, dt * 12); put(a, a.y0, dt); }; }
const stairY = (x, z, y) => { let g = null; try { g = MD.ground(MD.live.x + x, MD.live.z + z) - MD.live.y; } catch (e) { /* 還沒好 */ } return g != null && g > -1 && g < TOP + 1 ? g : y; };
// ---- 頂門 ----
function bracer(k) { return (a, now, dt) => {
  const G = SC.gate || {}, V0 = V(), on = V0.ph === 'on' && V0.w > 0, open = V0.ph === 'done', X = MD.live.x, Z = MD.live.z; a.jo = max((a.jo || 0) - dt * 3.2, G.jolt > .9 && on ? 1 : G.jolt > .3 && on ? .35 : 0); const hx = open ? Math.sign(a.hx) * (5.6 + k * .7) : a.hx, hz = on ? WZ - 6.08 : open ? WZ - 8.2 - k * 1.1 : WZ - 8.4 - (k % 2) * .9;
  const there = walk(a, hx, hz, on ? 3.4 : 1.4, dt); if (there || a.mv < .3) turn(a, on ? 0 : open ? Math.atan2(-a.x0, 4) : a.W0, dt, 5); pose(a, on ? 'scBrace' : open ? 'talk2' : a.seed > .6 ? 'akimbo' : a.seed > .3 ? 'talk' : 'idle', dt); put(a, 0, dt); const j = a.jo * a.jo * .30; a.Z -= j; a.Y += a.jo > .8 ? (a.jo - .8) * .3 : 0; void X; void Z; }; }
const stay = (name, y, look) => (a, now, dt) => { const s = MD.live; pose(a, typeof name === 'function' ? name(a, now) : name, dt); if (look && hyp(P.x - s.x - a.x0, P.z - s.z - a.z0) < 5) turn(a, Math.atan2(P.x - s.x - a.x0, P.z - s.z - a.z0), dt, 2); else turn(a, a.W0, dt, 2); put(a, y, dt); };
/** 醫官：在鍋邊調藥，隔一會走到傷兵那邊看一看 */
const WARD = [[-16.6, -49.4, 1.3], [-17.6, -51.6, 1.1], [-16.9, -53.8, .8], [-12.2, -54.2, -.5]];
const medic = (a, now, dt) => { a.tt = (a.tt || 0) + dt; const n = Math.floor(a.tt / 9) % (WARD.length + 1), w = WARD[n - 1], to = w ? [w[0] + sin(w[2]) * 1.0, w[1] + cos(w[2]) * 1.0] : [-11.8, -50.8]; const at = walk(a, to[0], to[1], 1.2, dt); if (at || a.mv < .3) turn(a, w ? w[2] + PI : PI, dt, 5); pose(a, w && a.tt % 9 > 6.4 ? 'talk' : 'tend', dt); put(a, 0, dt); };

// ================= 擺人 =================
const keep = () => { L.deep = NS.list; for (const k of ['qzLife:build', 'qzLife:draw', 'qzLife:shadow']) MD.keep(k); };
function one(run) {
  const s = run.s, q = low(), A = NS.list; A.length = 0;
  SC.bows.forEach((b, i) => { man(s, 'scMan', b.x - sin(b.yaw) * 2.75, TOP, b.z - cos(b.yaw) * 2.75, b.yaw, gunner(i, 0)); if (!q || i === 1 || i === 6) man(s, 'scMan', b.x - 1.5, TOP, b.z - 2, b.yaw, gunner(i, i & 1 ? 1 : -1)); });
  for (const [x, k] of q ? [[-2.3, 0], [2.3, 0]] : [[-2.0, 0], [2.0, 0], [-3.1, 1], [3.1, 1]]) man(s, 'scMan', x, 0, WZ - 8.4, x > 0 ? -1.1 : 1.1, bracer(k));
  for (const [sd, k] of q ? [[1, 0]] : [[1, 0], [-1, 3]]) man(s, 'scHaul', sd * 18.4, 0, -34.6, 0, hauler(sd, k));
  WARD.forEach((w, i) => { if (q && i > 1) return; man(s, 'scHurt', w[0], 0, w[1], w[2], stay(i & 1 ? 'sit' : 'scRest', 0), { stand: i & 1 ? 'sit' : 'scRest' }); }); man(s, 'scMedic', -11.8, 0, -50.8, PI, medic, { stand: 'tend' });
  if (!q) for (const [x, z, y] of [[14.8, -40.2, .75], [16.9, -39.9, -.9]]) man(s, 'scMan', x, 0, z, Math.atan2(15.8 - x, -39 - z), stay((a) => fight() ? 'akimbo' : 'scWarm', 0), { stand: 'scWarm' });
  keep();
}
function two(run) { const s = run.s, W = SC.foe && SC.foe.tune.wall || { y: 12.05, z: -58.6 }, A = NS.list; A.length = 0; for (const x of low() ? [-14, -8, 9, 15] : [-27, -20, -14, -8, 9, 15, 21, 28]) man(s, 'scMan', x, W.y, W.z + (rnd() - .5) * .3, (rnd() - .5) * .3, stay(a => run.won ? 'talk2' : a.seed > .5 ? 'akimbo' : 'idle', W.y)); keep(); }
// 傷兵坐的矮凳
const stools = o => { const K = XX.qzKit.M; for (const w of WARD) o.at(w[0], w[1], w[2], (b, lod) => { if (lod > 1) return; b.mat(K.WOOD, [.46, .34, .22]).aux(0); b.box(0, .36, -.02, .46, .06, .34, { ch: lod ? 0 : .012 }); for (const x of [-.18, .18]) for (const z of [-.13, .10]) b.box(x, 0, z, .05, .37, .05, {}); }, { r: 1, noSh: true }); };
const start = (f, run) => { NS.q = low(); try { if (f === 1) one(run); else two(run); } catch (e) { err('put', e); } };
for (const f of [1, 2]) MD.floor('shouchao', f, Object.assign({
  enter(run) { start(f, run); },
  tick(dt, run) { if (!NS.on) return; if (NS.list.length && L.deep !== NS.list) keep(); save_ = typeof qName !== 'string' || /^(low|med)$/.test(qName); if (NS.q !== low()) start(f, run); if ((foT -= dt) <= 0) { foT = .2; FO = XX.enemies.filter(e => e.alive && e.md); } },
  leave() { if (L.deep === NS.list) L.deep = null; NS.list.length = 0; FO = []; }
}, f === 1 ? { build: stools } : null));
