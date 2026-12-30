// 99-sx-sc-3e-beasts.js — 〈獸潮〉狼、山豕、鷂、猿、鼓手的打法；紅眼睛；被打倒以後「翻一下、爬起來、跑掉、淡掉」（沒有屍體）。
//   狼一次最多兩隻撲，其他的繞著走；山豕直衝，撞到石頭會暈；鷂在天上繞，落點先亮圈；鼓手守著鼓，有人靠近才打。鼓在 -3e2。
const XX = window.XX, SC = XX && XX.shouchao, X = SC && SC.foe, MD = XX && XX.modi, KIT = XX && XX.mobKit; if (!X || !KIT) return;
const ES = XX.enemySys, C = XX.combat, P = S.player, B = XX.szBoss, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = PI * 2, rnd = Math.random, min = Math.min, max = Math.max, abs = Math.abs, as = Object.assign, { clamp, lerp, sst } = B, now = () => XX.time || 0, TU = X.tune;
as(TU, { pair: 2, orbit: 5.4, dizzy: 2.4, hawkUp: 5.2, hawkDown: 2.0, red: 5.2, redSpeed: 1.3, dieT: 3.9, dieDis: .80 });
const EYES = {}, tip = (r, bone, p, o) => { const b = bone * 3, c = bone * 9, R = r.R, Q = r.P, t = r.rest, x = p[0] - t[b], y = p[1] - t[b + 1], z = p[2] - t[b + 2]; o[0] = Q[b] + R[c] * x + R[c + 1] * y + R[c + 2] * z; o[1] = Q[b + 1] + R[c + 3] * x + R[c + 4] * y + R[c + 5] * z; o[2] = Q[b + 2] + R[c + 6] * x + R[c + 7] * y + R[c + 8] * z; return o; }, V = [0, 0, 0];
X.tip = tip;
// 紅眼：鼓響的時候亮起來，平常只剩一點
for (const n of ['scWolf', 'scBoar', 'scApe']) { const D = KIT.defs[n]; if (!D) continue; const b0 = D.body; D.body = function (b) { const keep = () => { EYES[n] = b.eyes.map(p => p.slice()); }, q = b0.apply(this, arguments); if (q && q.next) return (function* () { yield* q; keep(); })(); keep(); return q; };
  D.fx = function (e, A, g) { const k = e.scRed || 0; if (!(k > .03) || !EYES[n] || A.die > .1) return; const M_ = KIT.models[n], s = e._mk; if (!M_ || !s || !M_.rig) return; const r = M_.rig, h = r.B && r.B.head; if (h == null) return; r.R = s.R; r.P = s.P; const fl = .85 + .15 * sin(now() * 13 + e.seed * 9); for (const p of EYES[n]) { tip(r, h, [p[0] * 1.12, p[1], p[2] + .012], V); g.gat(g.SPH, V[0], V[1], V[2], .017, .017, .017, [1, .20, .08], 1.7, .95 * k); g.gat(g.SPH, V[0], V[1], V[2], .055 * fl, .055 * fl, .055 * fl, [1, .08, .03], .9, .26 * k); } }; }

// ================= 種類 =================
const T0 = ES.types, DIE = { dieT: TU.dieT, dieDis: TU.dieDis }, HUM = { mz: true, human: true };
const free = (x, z) => MD.path.free(x, z);
// ---- 狼：輪到的撲，沒輪到的繞 ----
function wolfDrive(e, dt, f, kb) {
  if (stunned(e, dt)) return true; if (kb || e.rooted) return false; if (e.scTurn > 0) { e.scTurn -= dt; if (e.cur) e.scTurn = max(e.scTurn, .1); return false; }
  const dx = e.x - f.x, dz = e.z - f.z, d = hyp(dx, dz) || 1, R = TU.orbit + ((e.seed * 7) % 1.6), s = e.side = e.side || 1, a = Math.atan2(dx, dz) + s * (.55 + .12 * sin(now() + e.seed * 9)), r = lerp(d, R, .35), x = f.x + sin(a) * r, z = f.z + cos(a) * r, far = d > R + 5;
  if (far) return false; if (!X.step(e, x, z, e.T.speed * (.62 + .1 * sin(e.seed * 40)) * (e.speedMul || 1), dt)) { e.side = -s; }
  const mv = Math.atan2(x - e.x, z - e.z), look = Math.atan2(-dx, -dz); X.turn(e, mv + clamp(X.angd(mv, look), -.9, .9), dt, 7); if (rnd() < dt * .12) e.side = -s; return true;
}
let turnT = 0; function pack(dt) { if ((turnT -= dt) > 0) return; turnT = .28; let n = 0, best = null, bw = -1; for (const e of XX.enemies) { if (e.type !== 'sc_wolf' || !e.alive || !e.aggro) continue; if (e.scTurn > 0) n++; else { e.scWait = (e.scWait || 0) + turnT; if (e.scWait > bw) { bw = e.scWait; best = e; } } } if (best && n < TU.pair) { best.scTurn = 3.2; best.scWait = -1.5 * rnd(); best.cdG = min(best.cdG || 0, now()); } }
T0.sc_wolf = as({}, T0.huilang, DIE, { id: 'sc_wolf', name: '灰鬃狼', hp: .85, speed: 7.0, r: .5, h: 1.15, reach: 2.0, stride: 3.2, model: 'scWolf', elite: false, pack: 0, drive: wolfDrive, attacks: [
  { id: 'bite', anim: 'bite', shape: 'cone', min: 0, max: 2.6, cd: 2.0, wind: .55, act: .16, rec: .55, mult: .85, r: 2.8, angle: 100, lunge: 1.3, w8: 2.4 },
  { id: 'pounce', anim: 'leap', shape: 'leap', min: 3.0, max: 9, cd: 3.2, wind: .95, act: .20, rec: .85, mult: 1.1, r: 1.9, w8: 2 }] });
// ---- 山豕：直直地衝。停下來的地方如果是石頭，暈 ----
const stunned = (e, dt) => { if (!(e.scStun > 0)) { return false; } e.scStun -= dt; e.fl = .28 + .1 * sin(now() * 9); e.cdG = now() + .5; if (e.scStun <= 0) e.fl = 0; return true; };
T0.sc_boar = as({}, T0.yezhu, DIE, { id: 'sc_boar', name: '鐵脊山豕', hp: 1.5, atk: 1.15, def: 1.3, speed: 4.4, r: .72, h: 1.25, reach: 2.2, stride: 2.8, model: 'scBoar', elite: false, pack: 0, drive: (e, dt) => stunned(e, dt), attacks: [
  { id: 'charge', anim: 'dash', shape: 'dash', min: 3, max: 15, cd: 5.2, wind: 1.1, act: .62, rec: .7, mult: 1.35, len: 13, w: 1.9, kb: 6, w8: 2.4 },
  { id: 'gore', anim: 'bite', shape: 'cone', min: 0, max: 2.6, cd: 2.6, wind: .65, act: .18, rec: .6, mult: .95, r: 2.9, angle: 90, kb: 2.5, lunge: 1, w8: 2.4 }] });
function boarTick(e, dt) { const a = e.cur, st = e.state; if (a && a.id === 'charge') { if (st === 'windup') { if (e.scP !== 1) { e.scP = 1; X.sfx('squeal', e.x, e.z); } if (rnd() < dt * 16) B.dust(e.x - sin(e.yaw) * .7, e.y, e.z - cos(e.yaw) * .7, .3, 2, DUST); } else if (st === 'strike') { if (e.scP !== 2) { e.scP = 2; X.sfx('hooves', e.x, e.z, .6); } if (rnd() < dt * 34) B.dust(e.x, e.y, e.z, .5, 3, DUST); } else if (st === 'recover' && e.scP === 2) { e.scP = 3; const L = hyp(e.ax - e.sx, e.az - e.sz), ux = sin(e.ayaw), uz = cos(e.ayaw), wall = [1.2, 2.0, 2.8].some(k => !free(e.x + ux * k, e.z + uz * k)); if (wall && L < a.len * e.sc - 1) { e.scStun = TU.dizzy; X.float(e, '撞暈了', '#ffe2a4', 1.1); X.sfx('stone', e.x, e.z, .8); X.shake(.25, e.x, e.z); B.dust(e.x + ux, e.y + .4, e.z + uz, .6, 10, DUST); X.count('boarStun'); X.hint('boar', '山豕只會直衝。站到大石前面再讓開，牠會撞暈自己。'); } } } else e.scP = 0; if (e.scStun > 0) stars(e, dt); }
const DUST = [.56, .47, .36]; X.DUST = DUST;
const stars = X.stars = (e, dt) => { if (rnd() < dt * 12) { const a = now() * 5 + rnd() * .6; B.part(e.x + sin(e.yaw) * e.r + cos(a) * e.r * .8, e.y + e.h * 1.08, e.z + cos(e.yaw) * e.r + sin(a) * e.r * .8, cos(a + 1.6) * 1.4, .1, sin(a + 1.6) * 1.4, [1, .86, .42], .055, .5, 5); } };
// ---- 猿：牆上翻上來的也是牠 ----
T0.sc_ape = as({}, T0.huilang, DIE, { id: 'sc_ape', name: '裂岩猿', element: 'earth', hp: 1.35, atk: 1.1, def: 1.2, speed: 5.0, r: .6, h: 1.75, reach: 2.2, stride: 2.4, model: 'scApe', elite: false, pack: 0, drive: (e, dt) => { if (e.scHop > 0) return true; return stunned(e, dt); }, attacks: [
  { id: 'cuff', anim: 'sweep', shape: 'cone', min: 0, max: 2.8, cd: 2.1, wind: .6, act: .18, rec: .55, mult: .9, r: 3.1, angle: 120, lunge: .8, w8: 1.3 },
  { id: 'smash', anim: 'slam', shape: 'circle', at: 'self', min: 0, max: 3, cd: 6, wind: .95, act: .2, rec: .8, mult: 1.2, r: 3.0, kb: 4, shake: .2, w8: 2.4 },
  { id: 'spring', anim: 'leap', shape: 'leap', min: 4, max: 9, cd: 6.5, wind: 1.0, act: .2, rec: .8, mult: 1.1, r: 2.1, w8: 2.4 }] });
// ---- 鐵羽鷂：一直在天上繞；圈亮起來 1.3 秒後落下來，在地上停一下 ----
T0.sc_hawk = as({}, T0.huilang, { id: 'sc_hawk', name: '鐵羽鷂', element: 'metal', hp: .6, atk: .95, def: .8, speed: 8, r: .5, h: 1.0, reach: 2, stride: 1.6, model: 'scHawk', elite: false, pack: 0, dieT: 3.0, dieDis: .62, noKnock: true, attacks: [{ id: 'dive', anim: 'dash', shape: 'none', min: 0, max: 60, cd: 1, wind: 1.3, act: .3, rec: .6, mult: 1, w8: 2.4 }], drive: () => true });
function hawkTick(e, dt) {
  const H = e.scH || (e.scH = { m: 'fly', t: 1.6 + rnd() * 2.4, a: rnd() * TAU, s: rnd() < .5 ? 1 : -1, h: 0 }), f = P; H.t -= dt; const home = e.aggro;
  if (H.m === 'fly') { H.h = min(TU.hawkUp, H.h + dt * 5); H.a += H.s * dt * .95 * (e.speedMul || 1); const R = 7 + sin(now() * .6 + e.seed * 9) * 1.4, cx = home ? f.x : e.hx, cz = home ? f.z : e.hz, x = cx + sin(H.a) * R, z = cz + cos(H.a) * R, ox = e.x, oz = e.z, k = min(1, dt * 1.7); let nx = lerp(e.x, x, k), nz = lerp(e.z, z, k); if (!free(nx, nz) && free(ox, oz)) { H.s = -H.s; nx = ox; nz = oz; } X.place(e, nx, nz); if (hyp(nx - ox, nz - oz) > .002) X.turn(e, Math.atan2(nx - ox, nz - oz), dt, 5); e.mvT = 1; e.lift = H.h + .3 * sin(now() * 2 + e.seed * 8);
    if (H.t <= 0 && home && !XX.player.dead && !e.cc && !(MD.run && MD.run.dead)) { H.m = 'dive'; H.w = max(1.3, MD.DIF[MD.run.dif].warn); H.t = H.w; H.x0 = e.x; H.z0 = e.z; H.h0 = H.h; const q = MD.path.spot(f.x + (f.vx || 0) * .3, f.z + (f.vz || 0) * .3, .1); H.x = q ? q[0] : f.x; H.z = q ? q[1] : f.z; H.big = X.big(e, null, { k: 0, shape: 'circle', x: H.x, z: H.z, r: 1.8, wind: H.w, kb: 4, onStrike: () => { if (!e.alive) return; X.sfx('stone', H.x, H.z, .5); B.dust(H.x, MD.ground(H.x, H.z), H.z, 1.2, 9, DUST); } }); X.sfx('kee', e.x, e.z); X.count('dive'); } }
  else if (H.m === 'dive') { const u = clamp(1 - H.t / H.w, 0, 1), k = sst(.52, 1, u); e.lift = u < .52 ? H.h0 + sst(0, .5, u) * 1.6 : lerp(H.h0 + 1.6, 0, k * k); X.place(e, lerp(H.x0, H.x, k), lerp(H.z0, H.z, k)); X.turn(e, Math.atan2(H.x - H.x0, H.z - H.z0), dt, 9); if (u > .5) mime(e, 'dash', u, 0); if (H.t <= 0) { H.m = 'sit'; H.t = TU.hawkDown; H.big = null; e.mime = null; X.place(e, H.x, H.z); e.lift = 0; } }
  else if (H.m === 'sit') { e.lift = 0; X.turn(e, Math.atan2(f.x - e.x, f.z - e.z), dt, 4); if (H.t <= 0) { H.m = 'fly'; H.h = 0; H.a = Math.atan2(e.x - f.x, e.z - f.z); H.t = 3 + rnd() * 2.6; } }
}
const mime = X.mime = (e, ak, pull, hit) => { const m = e.mime || (e.mime = {}); m.ak = ak; m.pull = pull; m.hit = hit; m.wp = pull; };
// ---- 鼓手 ----
T0.sc_drummer = as({}, T0.huilang, DIE, HUM, { id: 'sc_drummer', name: '鼓手', element: 'earth', hp: 1.15, atk: 1.05, def: 1.1, speed: 4.6, r: .46, h: 1.85, reach: 2.1, stride: 2.1, model: 'scDrummer', elite: false, pack: 0, drive: drumDrive, attacks: [
  { id: 'club', anim: 'sweep', shape: 'cone', min: 0, max: 2.6, cd: 2.0, wind: .6, act: .18, rec: .55, mult: .95, r: 2.9, angle: 110, lunge: .8, w8: 1.4 },
  { id: 'both', anim: 'slam', shape: 'circle', at: 'self', min: 0, max: 2.6, cd: 6, wind: .95, act: .2, rec: .8, mult: 1.2, r: 2.7, kb: 4, w8: 2.4 }] });
/** 站到鼓面前一左一右；主角走近七公尺、或挨了打，才轉過來 */
function drumDrive(e, dt, f, kb) {
  if (stunned(e, dt)) return true; const D = X.drumOf && X.drumOf(e); if (!D || !D.up) { e.mime = null; return false; } const hurt = e.hp < e.hpMax * .98 && now() - (e.hitT || -9) < 7, d = hyp(f.x - e.x, f.z - e.z); if (d < 5.2 || hurt && d < 14) { if (e.mime) e.mime = null; return false; } if (kb) return false;
  const q = D.q, s = e.scSlot = e.scSlot || D.seat(e), sx = sin(q.yaw), cz = cos(q.yaw), x = D.x + sx * 1.62 + cz * s * .72, z = D.z + cz * 1.62 - sx * s * .72, g = hyp(x - e.x, z - e.z); if (g > .35) { e.mime = null; if (!X.step(e, x, z, e.T.speed, dt)) { X.step(e, x, z, e.T.speed, dt, false); } X.turn(e, Math.atan2(x - e.x, z - e.z), dt, 8); return true; }
  X.turn(e, q.yaw + PI, dt, 8); const t = D.t0, side = s > 0; const near = D.next - now(); // 平常輕輕地敲，響的那一下兩個人一起用力
  const u = ((now() * 1.5 + (side ? .5 : 0)) % 1), big = near < .62 && near > -.25; const pull = big ? sst(.62, .12, near) * (near > 0 ? 1 : 0) : u < .7 ? sst(0, .7, u) * .55 : 0, hit = big ? (near <= 0 ? 1 - sst(0, .25, -near) : 0) : u >= .7 ? .6 * (1 - sst(.7, 1, u)) : 0; mime(e, ((Math.floor(now() * .75) & 1) ^ (side ? 1 : 0)) ? 'beatR' : 'beatL', pull, hit); void t; return true;
}

// ================= 出生 =================
const MINE = /^sc_/, SIZE = { sc_wolf: [1.04, .20], sc_boar: [1.12, .26], sc_ape: [.86, .12], sc_hawk: [1.6, .2], sc_drummer: [1.0, .06] };
XX.on('enemySpawn', e => { if (!e || !MINE.test(e.type || '')) return; const q = SIZE[e.type]; if (q) { e.scRed = 0; e.speedMul = 1; } if (q && !(e.boss || e.mdBoss)) { const k = q[0] + rnd() * q[1], r = k / (e.sc || 1); e.sc = k; e.r = e.T.r * (e.type === 'sc_hawk' ? 1 : k); e.h = e.T.h * (e.type === 'sc_hawk' ? 1 : k); void r; } if (e.type === 'sc_hawk') { e.noKb = true; e.lift = .01; } });

// ================= 退走 =================
const DIRS = 12; function way(e, wall) { let best = Math.atan2(e.x - P.x, e.z - P.z), bs = -1e9; for (let i = 0; i < DIRS; i++) { const a = i / DIRS * TAU, dx = sin(a), dz = cos(a); let L = 0; while (L < 13 && free(e.x + dx * (L + 1), e.z + dz * (L + 1))) L++; const s = L + 3.2 * cos(X.angd(best, a)) + (wall ? dz * 5 : 0); if (s > bs) { bs = s; e.scGoL = L; e.scGoA = a; } } }
const CRY = { sc_wolf: 'yelp', sc_boar: 'squeal', sc_ape: 'hoot', sc_hawk: 'kee' };
const onTop = e => X.here(1) && e.y - MD.live.y > SC.TOP - 2.5;
XX.on('enemyKilled', e => { if (!e || !MINE.test(e.type || '') || !X.here() || e.type === 'sc_drum') return; if (e.scH && e.scH.big) e.scH.big.cancel(); e.mime = null; e.scGo = 0; e.scV = 0; e.scTop = onTop(e); if (e.type === 'sc_king') return; way(e, e.scTop); if (e.scTop) e.scGoA = Math.abs(e.x - MD.live.x) < 11 ? e.scGoA : 0; X.count('fled'); if (CRY[e.type]) X.sfx(CRY[e.type], e.x, e.z); });
function flee(e, dt) {
  const big = e.type === 'sc_apeking' ? 1.6 : 1, hawk = e.type === 'sc_hawk', run = hawk ? .3 : SC.goT.run * big; e.scGo += dt; e.scRed = max(0, (e.scRed || 0) - dt * 2);
  if (e.scGo < run * .75) { if (e.scGo > run * .35) X.turn(e, e.scGoA, dt, 5); return; } X.turn(e, e.scGoA, dt, 6); if (e.scGo < run) return;
  e.scV = min(hawk ? 11 : e.type === 'sc_drummer' || e.type === 'sc_piper' ? 5.6 : 8.6, e.scV + dt * 14); const s = e.scV * dt, x = e.x + sin(e.yaw) * s, z = e.z + cos(e.yaw) * s;
  if (hawk) { e.lift = (e.lift || 0) + dt * 4.5; e.x = x; e.z = z; return; }
  if (e.scTop) {      // 牆上：跑到女牆，跳下去
    if (e.scJ == null) { if (z - MD.live.z > -10.4) { e.scJ = 0; e.scY = e.y; e.scVy = 5.2; } else { e.x = x; e.z = z; return; } }
    e.scJ += dt; e.scVy -= 17 * dt; e.scY += e.scVy * dt; e.x = x; e.z = z; const g = MD.live.y + SC.valley(x - MD.live.x, max(-8, z - MD.live.z)); e.y = max(g, e.scY); if (e.scY <= g && !e.scLd) { e.scLd = 1; B.dust(x, g, z, .8, 8, DUST); } e.top = e.y + e.h; return; }
  if (free(x, z)) { e.x = x; e.z = z; } else { e.scV *= .3; e.scGoA += .9 * dt * 60 * .1; } e.y = MD.ground(e.x, e.z); if (rnd() < dt * 12) B.dust(e.x, e.y, e.z, .3, 1, DUST);
}
X.wild = e => /^sc_(wolf|boar|ape|hawk)$/.test(e.type || '');
/** 不是被打倒的：自己掉頭跑了（鼓破了、頭目退了）。照樣算一隻 */
X.shoo = e => { if (e && e.alive) C.damageEnemy(e, e.hp + e.hpMax * 9, { raw: true, silent: true, noFx: true, element: 'physical' }); };

// ================= 每一幀 =================
XX.reg('tick', function scBeasts(dt) {
  if (!X.here()) return; pack(dt); const L = XX.enemies; for (let i = L.length - 1; i >= 0; i--) { const e = L[i]; if (!e || !MINE.test(e.type || '')) continue; if (!e.alive) { if (e.scGo != null && e.type !== 'sc_king') flee(e, dt); continue; }
    if (!SIZE[e.type]) continue; if (e.scRedT > 0) { e.scRedT -= dt; e.scRed = min(1, (e.scRed || 0) + dt * 3); e.speedMul = TU.redSpeed; } else if (e.scRed > 0 || e.speedMul !== 1) { e.scRed = max(0, (e.scRed || 0) - dt * 1.2); e.speedMul = 1; }
    if (e.type === 'sc_hawk') hawkTick(e, dt); else if (e.type === 'sc_boar') boarTick(e, dt); else if (e.type === 'sc_wolf') { if (e.scStun > 0) stars(e, dt); } else if (e.type === 'sc_ape' && e.scIn === 'climb') { if (e.scHop == null) { e.scHop = .75; e.scZ0 = e.z; } if (e.scHop > 0) { e.scHop -= dt; const u = clamp(1 - e.scHop / .75, 0, 1); e.air = sin(u * PI) * 1.9 + (1 - u) * .4; const z = lerp(e.scZ0, e.scZ0 - 2.6, u); if (free(e.x, z)) X.place(e, e.x, z); if (e.scHop <= 0) { e.air = 0; B.dust(e.x, e.y, e.z, .7, 6, DUST); } } } }
});
