// 99-rz-mz-c2-crowd.js — 城牆、懸廊、平座、登天階、弟子寮前的人影：碰不到、打不到、不走網路，只讓這座城看起來住滿了人。
//   · 造型與繪製借 99-qz-0c-crowd.js（一種衣著一種精度畫一次）；衣著四種：罩袍、持槍、提燈、短褐。
//   · 主角走近就散：牆上的退進影裡（漸隱），階上的燈一盞盞讓開。人多人少看畫質（60／120／240，名冊一共約 190 人）、時辰（夜裡多）、第三章之後（只剩殿上的人）。
//   · 有人在壇心打起來，牆上的人全轉過來看。提燈與遠處的燈共用一次繪製（光暈）。說明：docs/modules/demon.md「住在裡面的人」
const XX = window.XX, Z = XX && XX.mz, LIFE = XX && XX.qzLife, FIG = LIFE && LIFE.fig; if (!Z || !Z.L || !Z.W || !LIFE || !LIFE.person || !FIG || !FIG.ARCH || !FIG.CARRY.lantern) return;
const { SL, BN, RIGS, grid, ell, lathe, rod, ribbon, tube, lin, ring, HEAD, CARRY, WEAR, ARCH, hang, head } = FIG, { clamp, mix, sst, h1, sin, cos, abs, min, max, hypot, PI, TAU } = LIFE.U, P = S.player, L = Z.L, A = Z.air, V = Z.posts;
void hang; void ell; void rod; void tube;

// ---- 頭面：深兜帽，帽簷壓過眉，口鼻蒙黑布 ----
// 口鼻的布：從鼻樑蓋到喉頭，中間鼓一點讓開鼻與唇；最遠一級也畫，不然一片白臉
const mask = (B, hs, C, Q, sl) => grid(B, lin([11, 8, 5, 4][Q], -1.3, 1.3), Q > 1 ? [0, .5, 1] : [0, .3, .65, 1], false, (a, t, q) => { q.p = [sin(a) * mix(.090, .080, t) * hs, C + mix(-.022, -.150, t) * hs, (cos(a) * mix(.112, .092, t) + .014 * sin(min(1, t * 1.4) * PI) * cos(a) ** 3 + .004) * hs]; q.b = [BN.head]; q.w = [1]; q.u = a * .08; q.v = t * .1; q.s = sl; q.ao = .8; });
HEAD.mzCowl = (B, R, Q, f) => {
  head(B, R, f, Q); const hs = R.hs, C = R.headC, n = [28, 16, 9, 6][Q], m = [12, 8, 5, 4][Q], s = R.top / 1.7;
  grid(B, lin(n, .56, TAU - .56), lin(m), false, (a, t, q) => { const c = cos(a), S1 = sin(a), k = t / .62, e = t < .62 ? mix(1.5, -.30, k) : 0, open = sst(.95, .5, min(a, TAU - a)); let x, y, z;
    if (t < .62) { const r = (.122 + .014 * sin(k * PI)) * hs; x = S1 * cos(e) * r * .94; y = C + (.004 + sin(e) * .142 + .012 * sst(.4, -.4, c) * (1 - k)) * hs; z = (c * cos(e) * .125 + .028 * open * sst(.05, .5, k) - .012) * hs; } else { const u = (t - .62) / .38, r = mix(.112, .205, Math.pow(u, .75)); x = S1 * r * 1.12 * s; y = C - .040 * hs - u * .165 * s; z = (c * (c > 0 ? .62 : .82) * r - .006) * s; }
    const w = t < .62 ? 0 : sst(.62, .85, t); q.p = [x, y, z]; q.b = [BN.head, BN.chest]; q.w = [1 - w, w]; q.u = a * .10; q.v = t * .42; q.s = SL.CC; q.ao = t < .62 ? .85 : .75 + .2 * t; });
  mask(B, hs, C, Q, SL.CB); const H = FIG.scalp(R, f); grid(B, lin([13, 9, 7, 5][Q], -1.45, 1.45), [[0, .2, .4, .6, .8, 1], [0, .2, .4, .6, .8, 1], [0, .33, .66, 1], [0, .33, .66, 1]][Q], false, (a, t, q) => { const el = mix(.30, 1.95, t); q.p = H(sin(a) * cos(el), sin(el), cos(a) * cos(el), [.005, .007, .011, .015][Q] + .004 * sst(.2, .6, t)); q.b = [BN.head]; q.w = [1]; q.u = a * .08; q.v = t * .1; q.s = SL.CB; q.ao = .7; });
};
HEAD.mzHelm = (B, R, Q, f) => { HEAD.helm(B, R, Q, f); mask(B, R.hs, R.headC, Q, SL.CC); };
// ---- 手裡：倒懸燈（六角鐵籠，火在下；掛在比人高的鉤桿上，欄杆擋不住），長戈 ----
CARRY.mzLamp = (B, R, Q) => { const b = BN.prop, x = -.30, z = .13, n = Q > 2 ? 4 : 6, iron = { c: [.35, .28, .28] }; rod(B, [x, .01, z], [x, 2.34, z], .0135, b, SL.WOOD, [7, 5, 4, 3][Q], { c: [.36, .26, .24] }); rod(B, [x, 2.32, z], [x, 2.50, z + .20], .011, b, SL.WOOD, Q > 1 ? 3 : 5, { c: [.36, .26, .24] }); rod(B, [x, 2.50, z + .20], [x, 2.44, z + .37], .010, b, SL.WOOD, Q > 1 ? 3 : 5, { c: [.36, .26, .24] }); if (Q < 2) rod(B, [x, 2.45, z + .36], [x, 2.36, z + .36], .004, b, SL.METAL, 3);
  const c = [x, 2.10, z + .36]; lathe(B, c, [[.034, 0], [.098, .17], [.040, .215]], n, b, SL.GLOW, { c: [1.6, .34, .16], ao: () => 1 }); if (Q < 3) { lathe(B, [c[0], c[1] + .165, c[2]], [[.108, 0], [.112, .018], [.05, .060], [.004, .085]], n, b, SL.METAL, iron); lathe(B, [c[0], c[1] - .03, c[2]], [[.002, -.05], [.030, 0], [.044, .035]], n, b, SL.METAL, iron); } };
CARRY.mzHalberd = (B, R, Q) => { const b = BN.prop, x = -.30, z = .13; rod(B, [x, .01, z], [x, 2.30, z], .0145, b, SL.WOOD, [7, 5, 4, 3][Q], { c: [.36, .22, .22] }); const blade = p => grid(B, [0, 1], lin(p.length), false, (u, t, q) => { const i = Math.round(t * (p.length - 1)), e = p[i]; q.p = [x, e[2] + 2.2, z + mix(e[0], e[1], u)]; q.b = [b]; q.w = [1]; q.s = SL.METAL; q.u = u * .1; q.v = t * .3; q.c = [.7, .62, .62]; q.ao = 1; }); blade([[0, .02, .02], [.0, .20, .10], [.0, .25, .20], [.0, .16, .30], [0, .04, .36]]); if (Q < 3) { blade([[-.13, -.10, .06], [-.09, 0, .12], [-.02, 0, .20]]); lathe(B, [x, 2.50, z], [[.018, 0], [.024, .05], [.001, .26]], Q ? 4 : 6, b, SL.METAL, { c: [.7, .62, .62] }); if (Q < 2) lathe(B, [x, 2.18, z], [[.012, .02], [.030, -.01], [.038, -.08], [.020, -.15]], 7, b, SL.CC, { c: [1.5, .5, .45] }); } };

const DY = LIFE.DYE, hx = LIFE.hx; DY.mzRobe = { a: hx('2a1c20 34181c 211c22 3b1a1c 2b2226 45201f'), b: hx('1b181c 241a1e'), c: hx('4c1518 17151a 2a1a1e 5a1b1a') }; DY.mzGuard = { a: hx('33161a 2a171b 3c191b'), b: hx('191619'), c: hx('5b1c1a 1b181c') }; DY.mzWork = { a: hx('39302e 2e2a2c 403332'), b: hx('231f22 2b2527'), c: hx('4c1c1c 2a2226') };
const M = RIGS.M, add = (k, o) => { ARCH[k] = Object.assign({ up: 1, mz: 1, R: M }, o); };      // up：不算在平原人群「可以開始畫」的門檻裡，最後才烘
add('mzRobe', { wear: ['robe', { seed: 2.9, wide: .11, up: .05, flare: .095 }], head: ['mzCowl', 'm3'], walk: 'clasp', stand: ['clasp0', 'back'], tint: 'mzRobe', sc: [.98, 1.06] });
add('mzSpear', { wear: ['armor', {}], head: ['mzHelm', 'm2'], carry: ['mzHalberd'], grip: 'R', walk: 'spear', stand: ['spear0'], tint: 'mzGuard', sc: [1.0, 1.07] });
add('mzLampman', { wear: ['robe', { seed: 4.4, up: .16, amp: .020 }], head: ['mzCowl', 'm4'], carry: ['mzLamp'], grip: 'R', walk: 'spear', stand: ['spear0'], tint: 'mzRobe', sc: [.98, 1.04] });
add('mzHand', { wear: ['work', { seed: 2.2, roll: 1, legs: 'wrap', len: .18 }], head: ['band', 'm'], walk: 'walk', stand: ['idle', 'talk', 'akimbo', 'talk2'], tint: 'mzWork' });
// 最細的一級不做：沒有人能走到這麼近
{ const g0 = FIG.buildG; FIG.buildG = function* (k, Q) { if (Q === 0 && ARCH[k] && ARCH[k].mz) return null; return yield* g0(k, Q); }; void WEAR; void ribbon; void ring; }

// ===============================================================================================================
// 名冊：{ d, s, h 站的位置，f 面向（朝壇心為 0），g 群，n 只在夜裡，r 走近多少公尺就退 }。順序打散，前面的低畫質也有
// ===============================================================================================================
const TU = { n: { low: 60, med: 120, high: 240, ultra: 240 }, r: 15, day: .55 }, C = Z.crowd = { tune: TU, list: [], shown: 0, stir: 0 };
const R_ = k => h1(k * 13.37 + 2.1), PL = [];
const yawF = Math.atan2(Z.W(0, 0)[0] - Z.W(10, 0)[0], Z.W(0, 0)[1] - Z.W(10, 0)[1]);      // 由城牆望向壇心
const stand = (k, d, s, h, f, o) => { const w = Z.W(d, s); PL.push(Object.assign({ k, X: w[0], Z: w[1], Y: h + Z.OY, W: yawF + (f || 0), r: TU.r, g: 'wall' }, o || null)); };
// 兩層牆頂的懸廊：槍兵隔幾步一個，袍子擠在中間
{ let j = 0; for (const [d, h] of [[32.05, 88], [37.25, 96]]) for (const [s0, s1] of [[-25, -14.6], [14.6, 29]]) for (let s = s0 + .4; s < s1; s += .68 + .26 * R_(j)) { const g = j % 5 === 2; stand(g ? 'mzSpear' : R_(j + 9) < .10 ? 'mzLampman' : 'mzRobe', d + (g ? 0 : .15 + .3 * R_(j + 3)), s, h, (R_(j + 5) - .5) * (g ? .2 : .9)); if (!g && h < 90 && R_(j + 40) < .8) stand('mzRobe', d + 1.15 + .3 * R_(j + 2), s + .4, h, (R_(j + 7) - .5) * 1.1); j++; } }
// 壇前：登天階腳下兩排人朝壇心立著，日夜都在；走近就一個個讓開
for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const k = i + r * 9; stand(r && i % 4 === 0 ? 'mzLampman' : !r && i % 4 === 2 ? 'mzSpear' : 'mzRobe', 23.4 + r * 1.5 + (R_(k + 120) - .5) * .3, -11.6 + i * 2.15 + r * 1.05 + (R_(k + 140) - .5) * .4, 80, (R_(k + 160) - .5) * .25, { r: 13, g: 'court' }); }
// 牆上的巡燈：上層懸廊裡三盞一隊，來回走
for (const [s0, s1] of [[-24.4, -15.2], [15.2, 28.4]]) for (let i = 0; i < 3; i++) PL.push({ k: 'mzLampman', g: 'beat', d: 38.45, h: 96, s0: s0 + i * 1.5, s1: s1 - 3 + i * 1.5, r: TU.r, X: 0, Z: 0, Y: 0, W: 0 });
// 幽冥殿的平座與三層廊：誰也上不去
{ const K = L.keep; for (let i = 0; i < 9; i++) stand(i % 3 === 1 ? 'mzSpear' : 'mzRobe', K.d - 7.95, K.s - 10.4 + i * 2.6 + (R_(i + 70) - .5) * .8, K.h + 14.72, (R_(i + 71) - .5) * .5, { r: 0, g: 'keep' }); for (let i = 0; i < 4; i++) stand('mzRobe', K.d - 5.72, K.s - 5.4 + i * 3.6, K.h + 22.62, (R_(i + 81) - .5) * .4, { r: 0, g: 'keep' }); }
// 弟子寮：五間長屋之間，坐立、說話、收拾；近了就進屋
{ const D = L.dorm, um = (D.u0 + D.u1) / 2 - .5; let j = 0; for (let i = 0; i < 5; i++) for (let k = 0; k < 7; k++) { j++; const u = um - 6.6 + k * 2.1 + (R_(j + 90) - .5) * 1.2, v = D.v0 + 5 + i * 9.4 + 4.6 + (R_(j + 97) - .5) * 1.5, w = [Z.OX - u, Z.OZ + v]; PL.push({ k: R_(j + 99) < .6 ? 'mzHand' : 'mzRobe', X: w[0], Z: w[1], Y: null, W: R_(j + 91) * TAU, r: 22, g: 'dorm' }); } }
// 登天階：一隊人沿右側上、沿左側下，首尾相接，夜裡人人有燈
const ST = (() => { const p = Z.routes && Z.routes.stair ? [[27.6, 12.4, 80], [28, 8.5, 80], [28, -8.5, 88], [28.4, -11.4, 88], [33, -11.4, 88], [33.4, -8.5, 88], [33.4, 8.5, 96], [33.8, 11.4, 96], [38.2, 11.4, 96], [38.6, 8.5, 96], [38.6, -8.5, 104], [39.4, -11.2, 104], [43.6, -11.2, 104]] : []; const c = [0]; for (let i = 1; i < p.length; i++) c.push(c[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2])); return { p, c, len: c[c.length - 1] || 0 }; })();
const T4 = [0, 0, 0, 0], onStair = (s, side) => { const { p, c } = ST; s = clamp(s, 0, ST.len); let i = 0; while (i < p.length - 2 && c[i + 1] < s) i++; const a = p[i], b = p[i + 1], t = (s - c[i]) / (c[i + 1] - c[i] || 1), dd = b[0] - a[0], ds = b[1] - a[1], l = hypot(dd, ds) || 1; T4[0] = mix(a[0], b[0], t) - ds / l * side; T4[1] = mix(a[1], b[1], t) + dd / l * side; T4[2] = mix(a[2], b[2], t); T4[3] = Math.atan2(dd, ds); return T4; };
if (ST.len) { const n = 26, loop = ST.len * 2 + 6; for (let i = 0; i < n; i++) PL.push({ k: i % 5 === 3 ? 'mzRobe' : 'mzLampman', g: 'stair', s0: i / n * loop + R_(i + 60) * 1.6, loop, r: 14, X: 0, Z: 0, Y: 0, W: 0 }); }
// 打散次序：畫質低時從前面取，每一處都還有人
PL.forEach((q, i) => { q.o = q.g === 'stair' ? (i * .618) % 1 * .62 : q.g === 'beat' ? .05 + i % 3 * .01 : q.g === 'keep' ? (i * .618) % 1 * .5 : q.g === 'court' ? (i * .618) % 1 * .55 : (i * .618034) % 1; }); PL.sort((a, b) => a.o - b.o);

const night = () => V && V.night ? V.night() : A.night > .5, E = { x: 0, z: 0, on: 0 };
// 一個人的一幀：該不該在、退不退、轉不轉過來看
function live(a, now, dt) {
  const q = a.q, lim = C.lim; let want = q.i < lim ? 1 : 0; dt = min(dt, .2); if (C.calm && want) want = q.g === 'keep' ? 1 : q.g === 'dorm' && q.i % 6 === 0 ? 1 : 0;      // 第三章之後：只剩殿上的人
  if (q.g === 'beat') { const L = q.s1 - q.s0, T = L / .82 + 3, u = now % (T * 2), k = u % T, dir = u < T ? 1 : -1, go = k < L / .82, s = dir > 0 ? q.s0 + min(k * .82, L) : q.s1 - min(k * .82, L), w = Z.W(q.d, s), v = Z.W(q.d, s + dir); a.X = w[0]; a.Z = w[1]; a.Y = q.h + Z.OY; let g = (Math.atan2(v[0] - w[0], v[1] - w[1]) + (go ? 0 : PI * min(1, (k - L / .82) / 2)) - a.W) % TAU; if (g > PI) g -= TAU; if (g < -PI) g += TAU; a.W += clamp(g, -3 * dt, 3 * dt); a.go = 1; a.mv += ((go ? 1 : 0) - a.mv) * min(1, dt * 5); a.ph = (a.ph + (go ? .82 : 0) * dt / a.stride) % 1; }
  if (q.g === 'stair') {
    let s = (q.s0 + now * .92) % q.loop, dir = 1, u; const L2 = ST.len; if (s > L2 + 3) { dir = -1; u = L2 - (s - L2 - 3); } else u = s; const end = s > L2 && s < L2 + 3 || s > L2 * 2 + 3; u = clamp(u, 0, L2); const p = onStair(u, dir * .95), w = Z.W(p[0], p[1]); a.X = w[0]; a.Z = w[1]; a.Y = p[2] + Z.OY; const e = onStair(clamp(u + dir * .4, 0, L2), dir * .95), v = Z.W(e[0], e[1]); if (!end) { const y = Math.atan2(v[0] - a.X, v[1] - a.Z); let g = (y - a.W) % TAU; if (g > PI) g -= TAU; if (g < -PI) g += TAU; a.W += clamp(g, -3 * dt, 3 * dt); } a.go = 1; a.mv += ((end ? 0 : 1) - a.mv) * min(1, dt * 5); a.ph = (a.ph + (end ? 0 : .92) * dt / a.stride) % 1;
    if (!night() && a.key === 'mzRobe') want = min(want, 1);
  }
  if (q.r && want) { const d = hypot(P.x - a.X, P.z - a.Z), dy = abs(P.y - a.Y); if (d < q.r + (a.fk > .5 ? 0 : 3) && dy < 14) want = 0; }
  a.fk += clamp(want - a.fk, -dt * 1.6, dt * .8); if (dt >= .2) a.fk = want;
  if (q.g === 'beat') return; if (E.on && q.g !== 'stair' && q.g !== 'dorm') { const y = Math.atan2(E.x - a.X, E.z - a.Z); let g = (y - a.W) % TAU; if (g > PI) g -= TAU; if (g < -PI) g += TAU; a.W += clamp(g, -1.4 * dt, 1.4 * dt); } else if (q.g !== 'stair') { let g = (q.W - a.W) % TAU; if (g > PI) g -= TAU; if (g < -PI) g += TAU; a.W += clamp(g, -.7 * dt, .7 * dt); }
}
XX.onReady(() => { if (!LIFE.agents.length && LIFE.err) return; PL.forEach((q, i) => { q.i = i; if (q.Y == null) q.Y = hAt(q.X, q.Z); const a = LIFE.person(q.k, { fn: live, q, X: q.X, Y: q.Y, Z: q.Z, W: q.W, fk: 0 }); if (q.g === 'stair' || q.g === 'beat') a.go = 1; C.list.push(a); }); }, 'demon:crowd');

let tt = 0; C.lim = 0;
XX.reg('tick', function mzCrowd(dt) {
  if ((tt -= dt) > 0) return; tt = .5; const q = typeof qName === 'string' ? qName : 'high', n = min(PL.length, TU.n[q] || 240), c = A.calm > .5, D = hypot(P.x - Z.W(20, 0)[0], P.z - Z.W(20, 0)[1]);
  C.calm = c; C.lim = C.off || D > 330 ? 0 : Math.round(n * (night() ? 1 : TU.day)); C.shown = c ? C.list.filter(a => a.fk > .5).length : C.lim;
  E.on = 0; if (D < 90) for (const e of XX.enemies) if (e.alive && e.aggro) { E.on = 1; E.x = P.x; E.z = P.z; break; } if (XX.duelRing && XX.duelRing.on && D < 90) { E.on = 1; E.x = P.x; E.z = P.z; } C.stir = E.on;
}, 'mzCrowd');

// ===============================================================================================================
// 光暈：人影手裡的燈、敵手的燈、山裡遠處慢慢走的燈。一次畫完，只加亮，不照東西；這一層沒有深度緩衝，自己跟 uSceneD 比遠近
// ===============================================================================================================
const HV = `layout(location=0) in vec2 aQ;layout(location=1) in vec4 aI;layout(location=2) in float aK;out vec2 vQ;out vec3 vW;flat out float vK;flat out float vD;void main(){vQ=aQ;vec3 c=aI.xyz,f=normalize(uCam-c),r=normalize(cross(vec3(0.,1.,0.),f)),u=cross(f,r);float d=distance(uCam,c),s=aI.w*(1.+d*.006);vK=aK*(.86+.14*sin(uTime*(6.+aI.x)+aI.z*3.));vec3 p=c+(r*aQ.x+u*aQ.y)*s+f*.25;vW=p;gl_Position=uVP*vec4(p,1.);vec4 q=uVP*vec4(c+f*.25,1.);vD=q.z/q.w*.5+.5;}`;
const HF = `in vec2 vQ;in vec3 vW;flat in float vK;flat in float vD;out vec4 o;uniform highp sampler2D uSceneD;void main(){float r=length(vQ);if(r>=1.)discard;float g=1.-r,z=texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r,n=.08,F=5000.,A=2.*n*F/(F+n-(z*2.-1.)*(F-n)),B=2.*n*F/(F+n-(vD*2.-1.)*(F-n)),v=clamp((A-B)/.5+1.,0.,1.);if(v<=0.)discard;vec3 c=vec3(1.,.27,.10)*g*g*g*.42+vec3(1.,.62,.36)*exp(-r*r*150.)*1.1+vec3(1.,.36,.15)*exp(-r*r*24.)*.42;float a=exp(-distance(uCam,vW)*.0035);o=vec4(c*vK*a*v,0.);}`;
const FAR = [[[-34, -66, 0], [-6, -74, 0], [22, -78, 0]], [[-52, 24, 0], [-34, 52, 0], [-10, 74, 0]], [[96, -26, 0], [98, 4, 0], [96, 34, 0]], [[60, 48, 0], [80, 52, 0], [92, 40, 0]], [[-60, -30, 0], [-58, 0, 0], [-46, 30, 0]]].map(p => p.map(q => Z.W(q[0], q[1])));
const MAXH = 160, HD = new Float32Array(MAXH * 5), H = C.halo = { n: 0 }; let vao = null, vb = null, pr = null;
XX.onReady(() => { try { pr = program(HV, HF, 'mzHalo'); vao = gl.createVertexArray(); gl.bindVertexArray(vao); attr(0, buf(new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1])), 2, 8, 0); vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, HD.byteLength, gl.DYNAMIC_DRAW); attr(1, vb, 4, 20, 0, 1); attr(2, vb, 1, 20, 16, 1); gl.bindVertexArray(null); } catch (e) { XX.logErr('demon:halo', e); pr = null; }
  const f = () => { if (!pr || !(A.k > .02) || XX.interior && XX.interior.active) return; let n = 0; const nk = .35 + .65 * A.night, put = (x, y, z, s, k) => { if (n >= MAXH || k < .02) return; const o = n++ * 5; HD[o] = x; HD[o + 1] = y; HD[o + 2] = z; HD[o + 3] = s; HD[o + 4] = k; };
    if (LIFE.G.ok) for (const a of C.list) if (a.key === 'mzLampman' && a.fk > .05 && a.vis) { const s = sin(a.W), c = cos(a.W), x = -.30 * a.sc, z = .49 * a.sc; put(a.X + x * c + z * s, a.Y + 2.20 * a.sc, a.Z - x * s + z * c, 1.05, a.fk * nk); }
    if (C.lampAt) for (const e of XX.enemies) if (e.alive && e.type === 'mz_lantern' && !(e.dieT > 0)) { const q = C.lampAt(e); if (q) put(q[0], q[1], q[2], min(1.15, .35 + hypot(q[0] - S.cam.pos[0], q[2] - S.cam.pos[2]) * .07), nk); }
    if (A.night > .3 && !(A.calm > .5)) { const t = XX.time; for (let i = 0; i < FAR.length; i++) for (let j = 0; j < 4; j++) { const p = FAR[i], u = Math.abs(((t * .012 + j * .035 + i * .37) % 2) - 1) * 1.999, k = Math.floor(u), g = u - k, x = mix(p[k][0], p[k + 1][0], g), z = mix(p[k][1], p[k + 1][1], g); put(x, hAt(x, z) + 1.4 + .12 * sin(t * 3 + j * 2), z, 1.0, A.night * .9); } }
    H.n = n; if (!n) return; gl.useProgram(pr); setCommon(pr); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, HD, 0, n * 5); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); gl.depthMask(false); gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n); stats.draws++; gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null); }; f.label = 'demon:halo'; XX.drawFxLate.push(f);
}, 'demon:halo');
C.lampAt = e => {      // 光暈跟著燈芯的骨頭走；還沒擺過姿勢（遠、剛生成）時用站姿的位置估
  const s = sin(e.yaw), c = cos(e.yaw), m = e._mk, M = XX.mobKit.models[e.T.model], i = m && m.posed && m.M === M && M ? M.b.bi.lm1 : null, k = i != null ? m.fs || e.sc || 1 : e.sc || 1, x = i != null ? m.P[i * 3] : -.48, y = i != null ? m.P[i * 3 + 1] - .33 : 1.50, z = i != null ? m.P[i * 3 + 2] : .50;
  return [e.x + (x * c + z * s) * k, e.y + y * k, e.z + (z * c - x * s) * k];
};
