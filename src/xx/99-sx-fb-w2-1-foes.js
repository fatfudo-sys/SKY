// 99-sx-fb-w2-1-foes.js — 萬骨洞兩種守洞的人。
//   吹笛人 wg_flute：笛聲一長三短。笛聲響著的時候他在聽（地上一圈一圈往外走的光就是他聽得到的地方），這時走動會被聽見；笛聲歇了就能走。站著不動永遠安全。
//     被發現或挨打以後，還沒挨打的那一個會吹一聲很長的高音（1.9 秒，地上的紅圈長滿為止）。打斷就沒事；吹完了，地上的骨頭站起來。
//   提鬼火的骨傀 wg_watch：沿著固定的圈走。前面地上那一片藍光就是他看的地方；踩進去、又沒躲開，藍光會變成橘的，變滿就喊人。
//     你站在燈亮的地方，他看得遠一倍半。把燈捏熄，就只剩那一片藍光要躲。
const XX = window.XX, W = XX && XX.wangu, MD = XX && XX.modi, ES = XX && XX.enemySys, KIT = XX && XX.mobKit; if (!W || !ES) return;
const P = S.player, FI = MD.fires, { clamp, lerp, sst, hyp } = W.math, sin = Math.sin, cos = Math.cos, PI = Math.PI, on = W.on, err = (w, e) => XX.logErr && XX.logErr('wangu.' + w, e);
const TU = Object.assign(W.tune, { hear: 9.6, still: 1.2, hearT: .42, alarm: 1.9, see: 7.2, seeDeg: 74, seeT: .75, walk: 1.35 });
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], COLD = [.34, .56, .92], RED = [1.15, .26, .12], AMB = [1.15, .60, .20];
const angd = (a, b) => { const d = b - a; return Math.atan2(sin(d), cos(d)); }, turn = (e, yaw, dt, r) => { e.yaw += clamp(angd(e.yaw, yaw), -r * dt, r * dt); };

// ================= 笛聲的拍子：全場一起，聽得出來也看得出來 =================
const SCORE = [[0, 1.5, 740], [1.75, .30, 880], [2.15, .30, 830], [2.55, .42, 740]], PLAY = 3.0, LOOP = 5.8; const FL = W.flute = { t: 3.2, sus: 0, hear: false, rings: [], n: -1, mv: 0, get score() { return SCORE; }, PLAY, LOOP };
const players = () => XX.enemies.filter(e => e.alive && e.md && e.type === 'wg_flute');
let px = 0, pz = 0;
function fluteTick(dt) {
  const L = players().filter(e => !e.aggro), v = dt > 0 ? hyp(P.x - px, P.z - pz) / dt : 0; px = P.x; pz = P.z; FL.mv += (Math.min(v, 9) - FL.mv) * Math.min(1, dt * 12); const lead = L[0];
  for (let i = FL.rings.length - 1; i >= 0; i--) { const q = FL.rings[i]; q.t += dt; if (q.t > q.life) FL.rings.splice(i, 1); else { const k = q.t / q.life; W.fx.ring(q.x, q.z, .4 + (TU.hear - .4) * k, .34 + .30 * k, mixc(COLD, RED, clamp(FL.sus * 1.2, 0, 1)), .85 * (1 - k) * Math.min(1, q.t * 8)); } }
  if (!lead) { FL.hear = false; FL.sus = 0; return; }
  const t0 = FL.t; FL.t = (FL.t + dt) % LOOP; const wrap = FL.t < t0; for (const [at, len, f] of SCORE) if (wrap ? FL.t >= at && at < .5 : t0 < at && FL.t >= at) for (const [i, e] of L.entries()) { if (!i) W.sfx.flute(e.x, e.z, len, f); FL.rings.push({ x: e.x, z: e.z, t: 0, life: 1.15 }); if (len > 1) FL.rings.push({ x: e.x, z: e.z, t: -.45, life: 1.15 }); }
  FL.hear = FL.t < PLAY; let near = null, nd = 1e9; for (const e of L) { const d = hyp(e.x - P.x, e.z - P.z); if (d < nd) { nd = d; near = e; } }
  const noise = clamp((FL.mv - TU.still) / 3, 0, 1); if (FL.hear && noise > 0 && nd < TU.hear) { FL.sus += dt * noise / TU.hearT; W.fx.ring(P.x, P.z, .75 + .25 * sin(XX.time * 14), .22, mixc(AMB, RED, FL.sus), .9); } else FL.sus = Math.max(0, FL.sus - dt * .55);
  if (FL.sus >= 1) { FL.sus = 0; FL.by = near; try { XX.ui.floatText(near.x, near.y + near.h + .5, near.z, '誰在走路？', '#ffcf9a', .9); } catch (e) { /* hud */ } MD.wake('a1'); }
}
// 一個人出手了、或被聽見了：離得最遠、還沒挨打的那一個去吹長音
function sound(run, by) { const L = players().filter(e => !e.wgHit && !e.wgA); if (!L.length || run.done.has('a1x') || W.bag().a1) return; L.sort((a, b) => hyp(b.x - P.x, b.z - P.z) - hyp(a.x - P.x, a.z - P.z)); const e = by && L.includes(by) ? by : L[0]; e.wgA = .001; W.sfx.alarm(e.x, e.z, TU.alarm); try { XX.ui.floatText(e.x, e.y + e.h + .5, e.z, '打斷他！', '#ffcf9a', 1); } catch (er) { /* hud */ } }
XX.on('enemyHit', e => { if (e && e.type === 'wg_flute' && on()) { e.wgHit = 1; if (e.wgA > 0) { e.wgA = -1; W.stat.cut = (W.stat.cut | 0) + 1; } } });

// ================= 兩種人 =================
const foot = (x, z) => MD.live ? MD.ground(x, z) : hAt(x, z), stand = (x, z, st) => MD.live ? MD.stand(null, x, z, null, st) : true;
const LOOPS = W.loops = {};      // 組 → 巡走的點（樓層座標）
XX.onReady(function wanguTypes() {
  const c = ES.types.qz_blood_cultist, p = ES.types.qz_bone_puppet; if (!c || !p) return;
  ES.types.wg_flute = Object.assign({}, c, { id: 'wg_flute', name: '吹笛人', guest: { foot, stand, drive(e, dt) { e.mvT = 0; const d = hyp(P.x - e.x, P.z - e.z), y = e.wgY == null ? e.wgY = e.yaw : e.wgY; turn(e, y + .10 * sin(XX.time * .5 + e.x), dt, 2); if (d < 1.1) { FL.by = e; MD.wake('a1'); } } }, drive(e, dt) {
    if (!(e.wgA > 0)) return false; e.wgA += dt; e.mvT = 0; turn(e, Math.atan2(P.x - e.x, P.z - e.z), dt, 5); const k = clamp(e.wgA / TU.alarm, 0, 1); W.fx.ring(e.x, e.z, 5.5, .16, RED, .45); W.fx.ring(e.x, e.z, 5.5 * k, .55, RED, .95); W.fx.ring(e.x, e.z, 5.5 * k * .6, .3, RED, .6);
    if (e.wgA >= TU.alarm) { e.wgA = -1; W.bag().a1 = 'loud'; MD.note(); W.sfx.bones(); if (MD.wake('a1x')) W.say('', '笛聲變尖了。地上的骨頭站了起來。'); } return true;
  } });
  ES.types.wg_watch = Object.assign({}, p, { id: 'wg_watch', name: '提鬼火的骨傀', guest: { foot, stand, drive: watch } });
}, 'wangu:types');

function watch(e, dt, kb) {
  const L = LOOPS[e.mdG0]; if (e.wake === false) e.wake = true; if (!L) { e.mvT = 0; return; } if (e.wgI == null) { let b = 0, bd = 1e9; L.forEach((q, i) => { const w = W.L(q[0], q[1]), d = hyp(w[0] - e.x, w[1] - e.z); if (d < bd) { bd = d; b = i; } }); e.wgI = b; e.wgP = 0; e.wgS = 0; }
  const lit = FI.at(P.x, P.z) > .22, r = TU.see * (lit ? 1.5 : 1), dx = P.x - e.x, dz = P.z - e.z, d = hyp(dx, dz), a = Math.abs(angd(e.yaw, Math.atan2(dx, dz))), q = L[e.wgI], w = W.L(q[0], q[1]);
  const seen = !XX.player.dead && d < r && (a < TU.seeDeg * PI / 360 || d < 1.5) && Math.abs(P.y - e.y) < 3 && MD.sight(e, P);
  e.wgS = clamp(e.wgS + (seen ? dt / (TU.seeT * (d < 3 ? .6 : 1)) : -dt * .6), 0, 1); e.wgK = (e.wgK || 0) + dt; const kc = mixc(COLD, AMB, sst(0, 1, e.wgS));
  W.fx.fan(e.x, e.z, e.yaw, r, TU.seeDeg, kc, .62 + .3 * e.wgS);
  if (e.wgS >= 1) { const G = MD.group(e.mdG0); try { XX.ui.floatText(e.x, e.y + e.h + .5, e.z, '火光照到你了', '#ffcf9a', .9); } catch (er) { /* hud */ } W.sfx.wisp(e.x, e.z); if (G) MD.wake(G); else ES.aggro(e); return; }
  if (kb) return; if (seen && e.wgS > .25) { e.mvT = 0; turn(e, Math.atan2(dx, dz), dt, 1.1); return; }      // 看見一點影子：停下來，慢慢轉過來看
  if (e.wgP > 0) { e.wgP -= dt; e.mvT = 0; turn(e, (e.wgT || 0) + .7 * sin(e.wgP * 2.4), dt, 1.6); return; }
  if (hyp(w[0] - e.x, w[1] - e.z) < .5) { e.wgI = (e.wgI + 1) % L.length; if (q[2]) { e.wgP = q[2]; e.wgT = q[3] == null ? e.yaw : q[3]; } return; }
  ES.net.move(e, w[0], w[1], TU.walk, dt, true); turn(e, Math.atan2(w[0] - e.x, w[1] - e.z), dt, 2.2);
}

// 吹笛人的手：把笛子舉到嘴邊，刀先收起來；打起來才拿刀
if (KIT && KIT.defs) for (const n of ['mzCultA', 'mzCultB']) { const D = KIT.defs[n], F = XX.mz && XX.mz.folk, ik = F && F.ik; if (!D || !D.pose || !ik) continue; const p0 = D.pose, w = (r, A, e) => { p0(r, A, e); if (!e || e.type !== 'wg_flute' || A.die > 0) return; const go = !e.aggro || e.wgA > 0 ? 1 : 0; e.wgF = e.wgF == null ? go : e.wgF + clamp(go - e.wgF, -.09, .09); if (e.wgF <= 0) return; const k = e.wgF, h = r.B.head * 3, B = r.B, hx = r.P[h], hy = r.P[h + 1], hz = r.P[h + 2], up = e.wgA > 0 ? .06 : .015 * sin((XX.time || 0) * 2.1), T = (L, H, x, y, z, px_) => { const o = H * 3, X = r.P[o], Y = r.P[o + 1], Z = r.P[o + 2]; ik.reach(r, L, lerp(X, x, k), lerp(Y, y, k), lerp(Z, z, k), px_, -.8, -.25); }; const fy = hy + .035 + up, fz = hz + .165; T(r.aL, B.handL, hx - .13, fy - .035, fz + .03, .7); T(r.aR, B.handR, hx - .36, fy - .03, fz - .02, -.8); r.R.fill(0, B.wp * 9, B.wp * 9 + 9); r.done[B.wp] = 1; const f = e.wgM || (e.wgM = [0, 0, 0]); f[0] = hx - .17; f[1] = fy; f[2] = fz; }; w.base = p0; D.pose = w; }

// ================= 笛子與鬼火：一支笛子、一朵藍火 =================
const boneFlute = b => { const M = K0.M; b.mat(M.STONE, [.93, .87, .72], 1).aux(0); const n = 9, L = .62; for (let i = 0; i < n; i++) { const x0 = -L / 2 + L * i / n, x1 = x0 + L / n, r0 = .0165 + .006 * Math.abs(i / n * 2 - 1) ** 3, r1 = .0165 + .006 * Math.abs((i + 1) / n * 2 - 1) ** 3; for (let q = 0; q < 6; q++) { const a = q / 6 * PI * 2, c = (q + 1) / 6 * PI * 2; b.face([x0, sin(a) * r0, cos(a) * r0], [x1, sin(a) * r1, cos(a) * r1], [x1, sin(c) * r1, cos(c) * r1], [x0, sin(c) * r0, cos(c) * r0]); } } b.mat(M.CLOTH, [.55, .13, .10], 1); b.box(-L / 2 + .02, -.14, 0, .012, .14, .012, {}); };
const K0 = XX.qzKit; let props = null;
function build(o) {
  props = { fl: [0, 1].map(i => { const m = o.mover({ x: 0, y: -40 - i, z: -47, r: 1, far: 34, solid: false, build: boneFlute }); m.hide = true; return m; }), fire: [0, 1].map(() => { let l = null; l = o.lamp({ x: 0, y: -40, z: 0, R: 5.5, k: 0, h: .26, c: [.30, .62, 1], ck: 0, b: 0 }); return l; }) };
}
function propTick() {
  if (!props) return; const F = players(), Q = XX.enemies.filter(e => e.alive && e.md && e.type === 'wg_watch');
  props.fl.forEach((m, i) => { const e = F[i]; m.hide = !(e && e.wgM && e.wgF > .5); if (m.hide) return; const s = (e.sc || 1) * 1.03, c = cos(e.yaw), n = sin(e.yaw), q = e.wgM; m.x = e.x + (q[0] * c + q[2] * n) * s; m.z = e.z + (-q[0] * n + q[2] * c) * s; m.y = e.y + q[1] * s; m.yaw = e.yaw; });
  props.fire.forEach((l, i) => { const e = Q[i]; if (!e) { l.k = 0; l.R = 0; return; } const c = cos(e.yaw), n = sin(e.yaw); l.x = e.x + n * .62 - c * .30; l.z = e.z + c * .62 + n * .30; l.y = e.y + 1.25 + .06 * sin(XX.time * 2.3 + i); l.k = .95 + .12 * sin(XX.time * 8.1); l.R = 5.5; if (!e.aggro && Math.random() < .006) W.sfx.wisp(e.x, e.z); });
}
// 一廳一廳來：人真的走進這一廳，而且身後追著的只剩一個，睡著的那一組才醒。四旗坪另外要走過簾口（z > -27），叫來的人還在的時候也不醒
const HALL = { a2: 1, a3b: 3, a3c: 4 };
function hallTick(run) {
  const lx = P.x - run.s.x, lz = P.z - run.s.z; for (const id in HALL) { const G = run.F.G[id]; if (!G || G.st !== 'up' || !G.foes.length) continue; const h = run.F.halls[HALL[id]]; if (id === 'a2' ? lz < -27 || lz > 4 || Math.abs(lx) > 18 : hyp(lx - h.x, lz - h.z) > h.r - .6) continue;
    let n = 0; for (const e of XX.enemies) if (e.alive && e.md && e.mdG0 !== id && (e.aggro || e.upT > 0) && hyp(e.x - P.x, e.z - P.z) < 40) n++; if (n <= (id === 'a2' ? 0 : 1)) MD.wake(id); }
}
// 低畫質：身邊擠了四個以上，就全部用中等的身體（近看差不多，面數少八成）
let lodOn = false; function lodTick() { let n = 0; for (const e of XX.enemies) if (e.alive && e.md && !e.mdBoss && hyp(e.x - P.x, e.z - P.z) < 12) n++; lodOn = K0.tier() === 0 && (n > 3 || lodOn && n > 2); for (const e of XX.enemies) if (e.md && !e.mdBoss) e.lodMin = lodOn ? 1 : 0; }
const tick = (dt, run) => { fluteTick(dt); propTick(); hallTick(run); lodTick(); };
MD.floor('wangu', 1, { build(o) { W.warm(); build(o); }, unload() { props = null; }, enter() { FL.t = 3.2; FL.sus = 0; FL.rings.length = 0; px = P.x; pz = P.z; }, tick, wake(G, run) { if (G.id === 'a1') sound(run, FL.by); FL.by = null; } });
MD.floor('wangu', 2, { build() { W.warm(); }, tick: lodTick });

// ================= 叫來的一小組：用過可以再叫 =================
W.call = id => { const G = MD.group(id); if (!G) return false; if (G.foes.some(e => e.alive) || G.left.length) return false; if (G.st === 'done') { G.st = 'wait'; MD.run.done.delete(id); } G.foes = []; return MD.wake(id); };
W.angd = angd; W.err = err;

// ================= 睡著的骨傀：跪坐著垂下頭，醒了才站起來 =================
if (KIT && KIT.defs && KIT.defs.bonepuppet && !KIT.defs.bonepuppet.pose.wg) {
  const D = KIT.defs.bonepuppet, p0 = D.pose, w = (r, A, e) => {
    p0(r, A, e); if (!e || !e.md) return; const to = e.wake === false && !e.aggro && !(e.upT < 1.1) && !(A.die > 0) ? 1 : 0; e.wgZ = e.wgZ == null ? to : e.wgZ + clamp(to - e.wgZ, -.045, .02); const g = e.wgZ; if (g <= .001) return; const k = g * g * (3 - 2 * g), B = r.B, q = sin((XX.time || 0) * .9 + (e.seed || 0) * 9) * .02;
    for (const L of r.legs) { L.tx += L.side * .07 * k; L.tz += .20 * k; } r.mov(B.hips, 0, -.46 * k, -.12 * k); r.rot(B.waist, .34 * k + q, 0, .06 * k); r.rot(B.chest, .40 * k + q, .08 * k, .08 * k); r.rot(B.head, .62 * k, 0, .20 * k); r.rot(B.armL, -.62 * k, 0, .10 * k); r.rot(B.armR, -.52 * k, 0, -.12 * k);
  }; w.wg = 1; w.base = p0; D.pose = w;
}
