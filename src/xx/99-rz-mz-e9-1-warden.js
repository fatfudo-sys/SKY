// 99-rz-mz-e9-1-warden.js — 鎮獄力士的身體（model 'mzwarden'）：石傀的骨架與身段，換成牢頭的裝束——鐵籠面、鐘形盔、頸枷、胸前交叉的鐵鍊、腰上一把大鎖、
//   背後一個掛著四把鎖的大鐵環，右手拖著一條長鍊與鐵球。鍊子有 34 節自己的骨頭：平時垂在腳邊，擲出去時一節一節被拉直，碰到柱子就纏上去。
//   姿勢只看招式的進度與 e.wdL（鍊頭到多遠）、e.wrap（纏住的柱子 {x, z, r}），鏡像算得出同一個結果。說明：docs/modules/modi-boss.md
const XX = window.XX, KIT = XX && XX.mobKit; if (!KIT || !KIT.arm || !KIT.defs.golem) return;
const { sst, clamp, norm3, cross3, spl } = KIT.math, { add3, sub3, len3 } = KIT.vec, { reg, look, lerp } = KIT.sp, { arc, shade } = KIT.arm, GOL = KIT.defs.golem;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot;
const IRON = [.40, .375, .365], RUST = [.50, .33, .235], DARK = [.22, .21, .21], CLOTH = [.42, .075, .07], CLOTH2 = [.17, .055, .06], GOLD = [.74, .56, .28];
const NC = 34, GAP = .27, LINK = .118;                                // 節數、一節骨頭管多長的鍊（兩環）、鍊環半徑

function links(b, P, n, r, bone, col, lod) {
  const m = P.length - 1; for (let i = 0; i < n; i++) { const t = (i + .5) / n, c = spl(P, t * m), d = norm3(sub3(spl(P, min(1, t + .02) * m), spl(P, max(0, t - .02) * m))), x = norm3(cross3(abs(d[1]) < .9 ? [0, 1, 0] : [0, 0, 1], d)), y = cross3(d, x), s = i % 2 ? x : y;
    b.pole(bone, arc(12, u => add3(add3(c, d, cos(u * TAU) * r * 1.5), s, sin(u * TAU) * r)), [r * .40, r * .40], { mode: 'iron', col, col2: RUST, metal: .5, rough: .5, sides: 4, seg: 12, up: cross3(d, s), lod: lod == null ? 2 : lod }); }
}
function wardenBody(b) {
  // 石傀的石頭全留下；廟裡的草繩、符、蕨與插著的劍不要，丟的那塊石頭也不要
  const skip = () => b, keep = {}; for (const k of ['pole', 'blade', 'block', 'leaves', 'surf', 'strip', 'drape']) { keep[k] = 1; b[k] = skip; } const rock = b.rock; b.rock = function (n, ...a) { return n === 'stone' ? this : rock.call(this, n, ...a); };
  try { GOL.body(b); } finally { for (const k in keep) delete b[k]; delete b.rock; }
  const I = { mode: 'iron', col: IRON, col2: RUST, metal: .55, rough: .46, lod: 2 }, B = (x, o) => Object.assign({}, I, x, o);
  b.bone('ball', null, [2.4, .3, 0]); for (let i = 0; i < NC; i++) b.bone('c' + i, null, [2.4, .3, .6 + i * GAP], { flow: [0, 0, 1] });
  b.bone('tf0', 'hips', [0, 1.06, .52], { flow: [0, -1, 0] }); b.bone('tf1', 'tf0', [0, .72, .60], { flow: [0, -1, 0] }); b.bone('tb0', 'hips', [0, 1.06, -.42], { flow: [0, -1, 0] }); b.bone('tb1', 'tb0', [0, .70, -.52], { flow: [0, -1, 0] });
  // 鐘形盔，沿口一圈釘
  b.lathe('head', [0, 2.97, .15], [[.44, -.13], [.455, -.06], [.40, -.02], [.385, .05], [.33, .16], [.22, .25], [.10, .29], [.085, .33], [.115, .37], [.095, .42], [.03, .49], [0, .50]], B({ seg: 14 }));
  b.lathe('head', [0, 2.835, .15], [[.445, 0], [.485, .02], [.485, .06], [.445, .08]], B({ col: GOLD, metal: .7, rough: .38 }));
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.ball('head', [sin(a) * .405, 3.03, .15 + cos(a) * .405], .030, B({ seg: 3, lod: 1 })); }
  // 鐵籠面：七根直欄，兩道橫箍
  for (let i = -3; i <= 3; i++) { const a = i * .30; b.pole('head', [[sin(a) * .44, 2.87, .15 + cos(a) * .44], [sin(a) * .475, 2.68, .16 + cos(a) * .475], [sin(a) * .40, 2.45, .17 + cos(a) * .40]], [.021, .021], B({ sides: 5, seg: 4 })); }
  for (const [y, r] of [[2.70, .478], [2.49, .42]]) b.pole('head', arc(10, u => { const a = lerp(-1.12, 1.12, u); return [sin(a) * r, y, .16 + cos(a) * r]; }), [.026, .026], B({ sides: 5, seg: 10 }));
  // 頸枷：兩半合起來的厚鐵板
  b.lathe('chest', [0, 2.485, .06], [[.40, -.075], [.72, -.075], [.76, -.04], [.76, .04], [.72, .075], [.40, .075]], B({ seg: 16, rot: [.13, 0, 0] })); for (const s of [1, -1]) b.block('chest', [s * .72, 2.49, .10], [.075, .11, .12], .02, B({ col: DARK }));
  b.block('chest', [0, 2.40, .80], [.115, .13, .06], .025, B({ col: GOLD, metal: .72, rough: .36 })); b.pole('chest', arc(6, u => [cos(u * PI) * .075, 2.52 + sin(u * PI) * .11, .80]), [.024, .024], B({ sides: 5, seg: 6, lod: 1 })); b.block('chest', [0, 2.385, .862], [.018, .045, .008], .004, B({ col: [.03, .03, .03], lod: 0 }));
  // 交叉的胸鍊、腰帶與大鎖
  for (const s of [1, -1]) links(b, [[s * .66, 2.36, .30], [s * .36, 2.12, .66], [s * -.08, 1.80, .67], [s * -.44, 1.52, .40]], 9, .072, 'chest', IRON, 1);
  b.pole(['hips'], arc(16, u => { const a = u * TAU; return [sin(a) * .54, 1.24, cos(a) * (cos(a) > 0 ? .55 : .47) + .0]; }), [.085, .085], B({ sides: 6, seg: 16 })); b.block('hips', [0, 1.24, .60], [.20, .17, .07], .035, B({ col: GOLD, metal: .72, rough: .36 })); b.lathe('hips', [0, 1.24, .665], [[.125, 0], [.12, .02], [.085, .024], [.075, .008], [0, .008]], B({ rot: [PI / 2, 0, 0], col: DARK, seg: 12, lod: 1 }));
  // 肩甲：扣在石頭上的鐵碗，邊上一圈釘；手腕各一道箍
  b.mirror(() => {
    b.lathe('arm', [1.00, 2.60, 0], [[.47, -.16], [.50, -.13], [.47, -.05], [.40, .08], [.27, .18], [.12, .225], [0, .235]], B({ rot: [0, 0, -.42], seg: 14 })); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = sin(a) * .47, y = -.075, c = cos(-.42), q = sin(-.42); b.ball('arm', [1.0 + x * c - y * q, 2.60 + x * q + y * c, cos(a) * .47], .034, B({ seg: 3, lod: 1 })); }
    b.lathe('fore', [1.235, 1.02, .16], [[.27, -.13], [.33, -.12], [.35, -.07], [.35, .07], [.33, .12], [.27, .13]], B({ rot: [.28, 0, .05], seg: 12 })); });
  links(b, [[-1.02, 1.62, .32], [-1.52, 1.50, .15], [-1.38, 1.42, -.22], [-.98, 1.40, -.12], [-1.02, 1.32, .38], [-1.54, 1.22, .22], [-1.34, 1.14, -.16]], 13, .075, 'foreR', IRON, 1);
  // 背後的大鐵環：八齒，掛四把鎖
  const RC = [0, 2.62, -.72], RR = 1.24; b.pole('chest', arc(28, u => { const a = u * TAU; return [RC[0] + sin(a) * RR, RC[1] + cos(a) * RR, RC[2]]; }), [.075, .075], B({ sides: 6, seg: 28, up: [0, 0, 1] })); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, d = [sin(a), cos(a), 0]; b.spike('chest', add3(RC, d, RR + .03), add3(RC, d, RR + (i % 2 ? .22 : .32)), .068, B({ seg: 3, sides: 5, col: i % 2 ? IRON : GOLD })); }
  for (const s of [1, -1]) { b.pole('chest', [[s * .22, 2.35, -.42], [s * .52, 2.62, -.60], [s * .84, 3.50, -.72]], [.05, .042], B({ sides: 5, seg: 4 })); b.pole('chest', [[s * .22, 2.10, -.42], [s * .55, 1.95, -.60], [s * .92, 1.80, -.72]], [.05, .042], B({ sides: 5, seg: 4 })); }
  for (const a of [.62, -.62, 1.92, -1.92]) { const p = [RC[0] + sin(a) * RR, RC[1] + cos(a) * RR - .15, RC[2]]; b.block('chest', add3(p, [0, -.10, 0], 1), [.10, .10, .045], .02, B({ col: DARK })); b.pole('chest', arc(6, u => [p[0] + cos(u * PI) * .062, p[1] + sin(u * PI) * .13 - .01, p[2]]), [.02, .02], B({ sides: 4, seg: 6, lod: 1 })); }
  // 前後兩片舊布
  b.drape({ bones: ['tf0', 'tf1'], c: [0, 1.12, .0], a: [-.46, .46], r0: [.56, .58], r1: [.62, .72], len: .92, folds: 2, deep: .07, nu: 7, nv: 6, seed: 3 }, { mode: 'weave', col: CLOTH, col2: CLOTH2, lod: 2 }); b.drape({ bones: ['tb0', 'tb1'], c: [0, 1.12, .0], a: [PI - .6, PI + .6], r0: [.52, .46], r1: [.62, .66], len: .98, folds: 3, deep: .08, nu: 7, nv: 6, seed: 5 }, { mode: 'weave', col: CLOTH, col2: CLOTH2, lod: 2 });
  // 鐵球與長鍊
  b.lathe('ball', [2.4, .3, 0], [[0, -.33], [.12, -.31], [.23, -.24], [.305, -.12], [.33, -.03], [.345, -.03], [.345, .03], [.33, .03], [.305, .12], [.23, .24], [.12, .31], [0, .33]], B({ seg: 14, rough: .4 })); for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU; for (const y of [.55, -.55]) { const d = [sin(a) * cos(y), sin(y), cos(a) * cos(y)]; b.spike('ball', add3([2.4, .3, 0], d, .29), add3([2.4, .3, 0], d, .43), .06, B({ seg: 2, sides: 5, col: RUST, lod: 1 })); } }
  for (let i = 0; i < NC; i++) { const z = .6 + i * GAP; links(b, [[2.4, .3, z - GAP / 2], [2.4, .3, z], [2.4, .3, z + GAP / 2]], 2, LINK * .72, 'c' + i, IRON, 2); }
}

const ATK = {
  punch: { chest: [-.10, .62, .04, .26, -.66, 0], hips: [0, .22, 0, 0, -.22, 0], armL: [.45, 0, .30, -1.45, -.25, .15], foreL: [-1.55, 0, 0, -.10, 0, 0], armR: [-.35, 0, -.25, .35, 0, -.3], head: [0, -.45, 0, .05, .45, 0] },
  slam: { chest: [-.34, 0, 0, .66, 0, 0], head: [-.15, 0, 0, .05, 0, 0], armL: [-2.6, .1, .25, -.95, .1, .05], armR: [-2.6, -.1, -.25, -.95, -.1, -.05], foreL: [-.65, 0, 0, -.05, 0, 0], foreR: [-.65, 0, 0, -.05, 0, 0] },
  sweep: { chest: [-.05, -.80, .05, .14, .85, -.05], hips: [0, -.25, 0, 0, .3, 0], armR: [.2, -.5, -1.25, -.55, .75, -1.05], foreR: [-.35, 0, 0, -.10, 0, 0], armL: [-.5, 0, .55, .35, 0, .65], foreL: [-.7, 0, 0, -.3, 0, 0], head: [0, .55, 0, 0, -.5, 0] },
  throw: { chest: [-.22, -.42, .04, .30, .36, 0], hips: [0, -.15, 0, 0, .15, 0], armR: [-2.75, 0, -.45, -1.50, .12, -.10], foreR: [-.35, 0, 0, -.05, 0, 0], armL: [-1.25, 0, .35, .45, 0, .45], foreL: [-.35, 0, 0, -.4, 0, 0], head: [-.05, .30, 0, .05, -.2, 0] },
  roar: { chest: [-.42, 0, 0, 0, 0, 0], head: [-.35, 0, 0, 0, 0, 0], armL: [-.35, 0, .95, 0, 0, 0], armR: [-.35, 0, -.95, 0, 0, 0], foreL: [-.9, 0, 0, 0, 0, 0], foreR: [-.9, 0, 0, 0, 0, 0] }
}; ATK.any = ATK.punch;
// ---- 鍊子的走法：一串點，從鐵球走到手；沿線每 GAP 放一節，多出來的收進手裡 ----
const Q = []; for (let i = 0; i < 48; i++) Q.push([0, 0, 0]); let nq = 0; const put = (x, y, z) => { const p = Q[nq++]; p[0] = x; p[1] = y; p[2] = z; }, V = [0, 0, 0];
const local = (e, k, x, z) => { const dx = x - e.x, dz = z - e.z, c = cos(e.yaw), s = sin(e.yaw); V[0] = (dx * c - dz * s) / k; V[2] = (dx * s + dz * c) / k; return V; };
function wardenPose(r, A, e) {
  const B = r.B, s = r.st, k = s.fs || e.sc || 1, t = A.t, ak = A.ak, pull = A.pull, hit = A.hit, act = max(pull, hit), d = A.die, st = e.state;
  // 骨架走石傀的，招式換自己的
  A.pull = A.hit = 0; const dying = A.die; GOL.pose(r, A, e); A.pull = pull; A.hit = hit; r.scl(B.stone, .0001);
  const T = ATK[ak]; if (T && act > 0 && !(d > 0)) { for (const n in T) { const q = T[n]; r.rot(B[n], q[0] * pull + q[3] * hit, q[1] * pull + q[4] * hit, q[2] * pull + q[5] * hit); } const lo = ak === 'slam' ? hit * .26 : ak === 'throw' ? .10 * act : .06 * act; r.mov(B.hips, 0, -lo, ak === 'slam' ? hit * .14 : 0); }
  // 被自己的鍊子扯住：往後仰，一下一下地拉
  const wr = e.wrap && st === 'recover' ? e.wrap : null, tug = wr ? .5 + .5 * sin(t * 6.2) : 0; let wk = 0;
  if (wr) { wk = sst(0, .25, e.stT) * (1 - sst((e.recDur || 4) - .45, e.recDur || 4, e.stT)); r.rot(B.chest, (-.34 - .16 * tug) * wk, .25 * wk, 0); r.rot(B.head, .30 * wk, 0, .16 * sin(t * 2.1) * wk); r.rot(B.armR, (-1.42 + .12 * tug) * wk, 0, 0); r.rot(B.foreR, (-.05 - .35 * tug) * wk, 0, 0); r.rot(B.armL, (-1.30 + .2 * tug) * wk, -.55 * wk, .1 * wk); r.rot(B.foreL, (-.55 - .3 * tug) * wk, 0, 0); r.mov(B.hips, 0, -.12 * wk, -.10 * tug * wk); }
  s.gk = d > 0 ? 0 : wr ? .15 : act * 2.4 + (e.aggro ? .7 : .25) + (e.phase > 1 ? .8 : 0);
  const sw = clamp(s.vz * .14, -.5, .7); for (const [n, q] of [['tf', 1], ['tb', -1]]) { r.rot(B[n + 0], sw * .5 + sin(t * 1.4 + q) * .03, 0, sin(t * 1.1) * .02); r.rot(B[n + 1], sw * .7 + sin(t * 1.4 - .9 + q) * .05, 0, 0); }
  // ---- 鍊 ----
  r.solve(); const h = B.handR * 3, hr = B.handR * 9, hx = r.P[h] + r.R[hr + 1] * -.30, hy = r.P[h + 1] + r.R[hr + 4] * -.30, hz = r.P[h + 2] + r.R[hr + 7] * -.30; let bx, by, bz, spin = 0, sag = .25; nq = 0;
  const g0 = r.floor(-1.5, -.6), L = (e.wdL || 12) / k, ph = e.cur && e.cur.anim;
  const rx = -1.75 + clamp(s.vx * .1, -.4, .4), rz = -.35 - clamp(s.vz * .16, -.5, .9), ry = g0 + .34;       // 平時拖在右腳邊
  bx = rx; by = ry; bz = rz;
  if (ph === 'throw' && !(d > 0)) {
    if (st === 'windup') { const w = A.wp, u = sst(.06, .24, w), a = -t * (5 + 0) - 9 * w * w, R = 1.35; bx = lerp(rx, hx + sin(a) * R, u); bz = lerp(rz, hz + cos(a) * R, u); by = lerp(ry, hy + .35 + .22 * sin(a * 2), u); sag = .08; spin = a; }
    else { const f = st === 'strike' ? sst(0, .85, clamp(e.stT / (e.actDur || .3), 0, 1)) : wr ? 1 : 1 - sst(.30, .92, clamp(e.stT / (e.recDur || 1.2), 0, 1)); if (wr) { local(e, k, wr.x, wr.z); } else { V[0] = 0; V[2] = L; }
      const X = V[0], Z = V[2], off = wr ? 1 - sst((e.recDur || 4) - .8, (e.recDur || 4) - .2, e.stT) : 1;
      if (wr && off > .02) { // 纏柱：鍊頭繞著柱子轉兩圈，再拉回手上
        const R = wr.r / k + .10, a0 = Math.atan2(hx - X, hz - Z), wind = sst(0, .35, e.stT) * TAU * 1.9 * off, n = 22, py = (wr.y != null ? (wr.y - e.y) / k : 0) + 1.55; for (let i = 0; i <= n; i++) { const q = i / n, a = a0 + PI / 2 + wind * (1 - q); put(X + sin(a) * R, py - .55 * (1 - q) + .10 * sin(a), Z + cos(a) * R); } bx = Q[0][0]; by = Q[0][1] - .15; bz = Q[0][2]; Q[0][1] = by; sag = .10 * (1 - tug); }
      else { const q = f * off; bx = lerp(hx + (rx - hx) * (1 - q), X, q); bz = lerp(lerp(rz, hz, min(1, q * 4)), Z, q); by = lerp(ry, 1.05, min(1, q * 3)) + sin(q * PI) * .5 * (st === 'strike' ? 1 : 0) - (st === 'recover' ? (1 - q) * .6 * q * 2 : 0); sag = st === 'recover' ? .55 * q : .12; spin = q * 14; } }
  } else if (ph === 'sweep' && !(d > 0)) {
    const RR = L * .92; let a = -1.9, q = 1; if (st === 'windup') { q = sst(.1, .75, A.wp); a = -1.9 - .35 * sst(.5, 1, A.wp); } else if (st === 'strike') { const u = clamp(e.stT / (e.actDur || .45), 0, 1); a = lerp(-2.25, 1.95, sst(-.15, 1.05, u)); q = 1; } else { const u = clamp(e.stT / (e.recDur || 1), 0, 1); a = 1.95 + .3 * u; q = 1 - sst(.25, .95, u); }
    const R = lerp(1.8, RR, st === 'windup' ? q * .35 : q); bx = lerp(rx, sin(a) * R, q); bz = lerp(rz, cos(a) * R, q); by = lerp(ry, g0 + (st === 'windup' ? .34 : .95), q); sag = .15; spin = a * 3;
  }
  if (!nq) { put(bx, by, bz); const n = 10, D = hyp(bx - hx, by - hy, bz - hz), low = g0 + .10; for (let i = 1; i < n; i++) { const q = i / n; let y = lerp(by, hy, q) - sin(q * PI) * sag * (.4 + D * .22); if (y < low) y = low; const lag = ph === 'sweep' && st === 'strike' ? sin(q * PI) * -.10 * D : 0; put(lerp(bx, hx, q) + lag * (bz - hz) / (D || 1), y, lerp(bz, hz, q) - lag * (bx - hx) / (D || 1)); } }
  put(hx, hy, hz);
  if (d > 0) { const q = sst(.05, .3, d); by = lerp(by, g0 + .34, q); }
  r.place(B.ball, bx, by, bz, spin, spin * .3, 0);
  let i = 0, need = GAP * .5 + .30, len = 0, total = 0; for (let j = 1; j < nq; j++) total += hyp(Q[j][0] - Q[j - 1][0], Q[j][1] - Q[j - 1][1], Q[j][2] - Q[j - 1][2]); const step = max(GAP, (total - .3) / NC), str = step / GAP;
  for (let j = 1; j < nq && i < NC; j++) { const p = Q[j - 1], q = Q[j], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = hyp(dx, dy, dz); if (l < 1e-5) continue; while (len + l >= need && i < NC) { const u = (need - len) / l; r.place(B['c' + i], p[0] + dx * u, p[1] + dy * u, p[2] + dz * u, -Math.asin(clamp(dy / l, -1, 1)), Math.atan2(dx, dz), 0); if (str > 1.01) r.scl(B['c' + i], 1, 1, str); i++; need += step; } len += l; }
  for (; i < NC; i++) { r.place(B['c' + i], hx, hy, hz, 0, 0, 0); r.scl(B['c' + i], .0001); }
}
reg('mzwarden', {
  tris: [24000, 5200, 1300], lodK: 2.1, mode: 'rock', aoR: .26, resK: 1.25, lazy: true, onCall: true, noFur: true, glow: [1, .62, .26, 1.1], rig: GOL.rig, body: wardenBody, coat: GOL.coat, pose: wardenPose,
  variants: { '': { rock: [.53, .475, .445], rock2: [.40, .335, .32], mossK: 0 } }
});
