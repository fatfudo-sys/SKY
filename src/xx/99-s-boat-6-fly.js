// 99-s-boat-6-fly.js — 飛舟（六）：世界裡的那一艘。停泊、登舟、駕駛、停下、召舟、船體耐久、抬頭顯示與觸控按鈕。
//   主角在船上時借用引擎的「木筏」狀態（不走路、不碰撞、不挨打），位置每幀跟著舵位。API 接在 XX.boat 上：call board land aboard mode why padKey
(() => {
'use strict';
const XX = window.XX, B = XX && XX.boat, G = XX && XX.boatGL, BK = XX && XX.boatKit, DK = XX && XX.boatDock; if (!B || !G || !DK) return;
const D = document, body = D.body, P = S.player, cam = S.cam, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, ang = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; }, tryq = f => { try { return f(); } catch (e) { return false; } };
const say = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } }, SPAN = B.T.SPAN, W = XX.world, CY = W && W.cloudSea && W.cloudSea.y != null ? W.cloudSea.y : -12, QM = XX.qingming, plain = (x, z) => !!(QM && QM.inPlain && QM.inPlain(x, z));
// mode: none 沒船 ｜ dock 在泊台 ｜ moor 停在外面 ｜ fly 主角在船上 ｜ come 正飛來 ｜ scene 劇情拿去用 ｜ gone 看不見（飛回去的路上）
const F = B.fly = { mode: 'none', on: false, b: null, x: 0, y: 0, z: 0, yaw: PI, v: 0, vy: 0, w: 0, roll: 0, pitch: 0, bt: 0, bc: 0, boosting: false, st: null, hp: 1, hitT: -99, rec: 0, near: 0, at: null, act: { up: 0, down: 0, fire: 0 }, pad: { up: 0, down: 0, fire: 0 }, tch: { up: 0, down: 0, fire: 0 }, targets: [], idle: 0, fireT: 0 };
const berth = () => { const q = DK.berth(B.grade); return { x: q.x, y: q.y, z: q.z, yaw: q.yaw }; }, set = o => Object.assign(F, o), restat = () => { F.st = B.stats(); };

// ---- 船 --------------------------------------------------------------------------------------------------------------------
function ensure() {
  if (!B.have) { if (F.b) { F.b.free(); F.b = null; } F.mode = 'none'; return null; } DK.covered = false; restat();
  if (!F.b) { F.b = G.make(B.spec()); F.hp = B.s.hp; } if (F.mode === 'none') { set(berth()); F.mode = 'dock'; } return F.b;
}
function pose() {
  const b = F.b; if (!b || F.mode === 'scene') return; const fly = F.mode === 'fly' || F.mode === 'come', k = F.st ? F.v / F.st.speed : 0;
  b.vis = F.mode !== 'gone'; b.walk = !fly && b.vis; b.pose({ x: F.x, y: F.y, z: F.z, yaw: F.yaw, pitch: F.pitch, roll: F.roll, sail: fly ? (F.dock ? lerp(1, .78, ss(0, 1.1, F.dock.t)) : 1) : .78, wing: fly ? clamp(.35 + k, 0, 1) : .15, speed: fly ? clamp(k, 0, 1.4) : 0, turn: clamp(F.w * 1.2, -1, 1), boost: F.boosting ? 1 : 0, shield: clamp(1 - (XX.time - F.hitT) / .7, 0, 1) * (B.spec().eq.ward ? 1 : 0), hurt: F.hp < .35 ? (.35 - F.hp) * 2.2 : 0, bob: fly && k > .3 ? .4 : 1, build: 1, core: null, lamp: null });
}
XX.on('boatChange', () => { restat(); if (F.b) { F.b.set(B.spec()); if (F.mode === 'dock') set(berth()); pose(); } }); XX.on('boatGet', () => { DK.covered = false; ensure(); pose(); });

// ---- 地面 ------------------------------------------------------------------------------------------------------------------
const gy = (x, z) => { let y = -1e3; try { y = Math.max(hAt(x, z), waterH(x, z), XX.groundY(x, z, F.y + 60)); } catch (e) { /* 地形還沒好 */ } return isFinite(y) ? y : -1e3; };
const keel = () => F.b ? F.b.meta.keel : 1.5, floorAt = (x, z) => { const y = gy(x, z); return plain(x, z) || y > CY - 2 ? y : CY + 3; };
// 停得下嗎：船身下方要平、不是水面，離地 25 m 以內。回傳 {ok, y, why, x, z}
function berthAt(x, z, y, near) {
  const R = F.st.room * .62, h0 = hAt(x, z), top = gy(x, z); let hi = top, lo = h0, wet = 0; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, X = x + sin(a) * R, Z = z + cos(a) * R, h = hAt(X, Z); hi = Math.max(hi, gy(X, Z)); lo = Math.min(lo, h); if (waterH(X, Z) > h + .35) wet++; }
  if (!plain(x, z) && h0 < CY + 4) return { ok: false, why: '底下是雲海' }; if (!near && y - top > 25 + keel()) return { ok: false, why: '離地太高，再低一些' }; if (wet > 3 || waterH(x, z) > h0 + .35 && !near) return { ok: false, why: '底下是水' }; if (!near && hi - lo > R * .75 + 1) return { ok: false, why: '這裡不夠平' };
  if (F.b && !near) { const l = F.b.meta.L * .46; for (const k of [-l, l]) { const g = gy(x + sin(F.yaw) * k, z + cos(F.yaw) * k); if (g > hi + 4) return { ok: false, why: k > 0 ? '船頭會撞上東西' : '船尾會撞上東西' }; hi = Math.max(hi, g); } }
  return { ok: true, x, z, y: hi + keel() + .9, g: h0 };
}
const SIDE = ['正前方', '左前方', '左邊', '左後方', '後方', '右後方', '右邊', '右前方'];
function hintFlat() { for (const r of [35, 70, 120]) for (const i of [0, 1, 7, 2, 6, 3, 5, 4]) { const a = F.yaw + i * PI / 4, x = F.x + sin(a) * r, z = F.z + cos(a) * r, q = berthAt(x, z, gy(x, z) + 8); if (q.ok) return '，' + SIDE[i] + '約 ' + r + ' 公尺有平地'; } return ''; }
const nearDock = () => { const q = berth(); return hyp(F.x - q.x, F.z - q.z) < 46 && F.y > 138 && F.y < 190; };
// 下船站的地方：船邊的平地（泊台有自己的登舟處）
function sideSpot() { if (F.mode === 'dock' || nearDock() && hyp(F.x - berth().x, F.z - berth().z) < 4) return Object.assign({}, DK.board); const w = F.b.meta.W / 2; for (const d of [1.6, 3.2, 6, 10]) for (const a of [PI / 2, -PI / 2, PI * .25, -PI * .25, PI * .75, -PI * .75, 0, PI]) { const x = F.x + sin(F.yaw + a) * (w + d), z = F.z + cos(F.yaw + a) * (w + d), h = hAt(x, z); if (waterH(x, z) > h + .3 || !plain(x, z) && h < CY + 4) continue; const y = XX.groundY(x, z, F.y + 1); if (y > h + 6) continue; return { x, y, z, yaw: Math.atan2(F.x - x, F.z - z) }; } return { x: F.x, y: gy(F.x, F.z), z: F.z, yaw: F.yaw }; }

// ---- 不能用船的時候：只講一句原因 ------------------------------------------------------------------------------------------------------
function busy() {
  const L = XX.route && XX.route.life, IN = XX.interior; if (XX.player.dead) return '此刻動不了'; if (IN && (IN.active || IN.busy)) return '先走出' + (IN.room && IN.room.name || '屋子'); if (tryq(() => XX.tower.busy())) return '塔裡叫不到船'; if (tryq(() => XX.mijing.run || XX.mijing.busy())) return '秘境裡叫不到船'; if (tryq(() => XX.modi.busy())) return '地底下叫不到船'; if (tryq(() => L.duel() || XX.spar.busy())) return '比試還沒完'; if (tryq(() => XX.realm.busy())) return '衝關之中，靜心'; if (tryq(() => XX.enemySys.inCombat > 0)) return '戰鬥中沒空招船'; if (XX.player.meditating) return '先起身'; return '';
}
B.why = busy;
function callWhy() { if (!B.have) return '還沒有自己的飛舟'; if (F.on) return '已經在船上'; if (F.mode === 'scene' || F.mode === 'come') return '船正趕來'; const w = busy(); if (w) return w; if (P.fly || P.air || P.swim) return '先站穩在地上'; if (S.horse) return '先下馬'; if (F.rec > 0) return '船在泊台修補，再 ' + Math.ceil(F.rec / 60) + ' 分鐘就好'; return ''; }
/** 召舟：兩秒飛到身邊；已經在旁邊就直接登船 */
B.call = function () {
  const w = callWhy(); if (w) { say(w); return false; } ensure(); if ((F.mode === 'dock' || F.mode === 'moor') && hyp(F.x - P.x, F.z - P.z) < 14 && Math.abs(F.y - P.y) < 9) return B.board();
  const fx = sin(cam.yaw), fz = cos(cam.yaw), w2 = F.b.meta.W / 2 + 2.6; let q = null; for (const [a, d] of [[-PI / 2, w2], [PI / 2, w2], [0, w2 + 3], [-PI / 4, w2 + 3], [PI / 4, w2 + 3], [PI, w2 + 3], [-PI / 2, w2 + 6], [PI / 2, w2 + 6], [0, w2 + 9]]) { const c = cam.yaw + a, x = P.x + sin(c) * d, z = P.z + cos(c) * d; F.y = P.y; const r = berthAt(x, z, P.y, true); if (r.ok && r.y < P.y + 9 && r.y > P.y - 3) { q = r; break; } } if (!q) { say('這裡太窄，船下不來，換個開闊的地方'); restore(); return false; }
  const a = cam.yaw + PI + .35, D0 = 90; F.mode = 'come'; F.come = { t: 0, a: [P.x + sin(a) * D0, q.y + 34, P.z + cos(a) * D0], b: [q.x, q.y, q.z], yaw: cam.yaw, at: { x: P.x, y: P.y, z: P.z } }; F.v = F.st.speed; void fx; void fz; F.b.vis = true; say('「' + B.name + '」應聲而來'); snd('call'); return true;
};
const restore = () => { if (F.mode === 'dock') F.y = berth().y; };
B.home = function (quiet) { if (!B.have || F.on || F.mode === 'dock' || F.mode === 'scene') return; ensure(); set(berth()); F.v = F.w = F.roll = F.pitch = 0; F.at = null; F.mode = 'dock'; pose(); if (!quiet) say('「' + B.name + '」自己飛回泊台了'); };

// ---- 上船、下船 -----------------------------------------------------------------------------------------------------------------
const z0 = {}; let kd = 0;
B.board = function (o) {
  o = o || {}; if (F.on) return true; if (!B.have) { say('還沒有自己的飛舟'); return false; } const w = o.force ? '' : busy(); if (w) { say(w); return false; } if (F.rec > 0) { say('船身還在修補，再 ' + Math.ceil(F.rec / 60) + ' 分鐘就好'); return false; } ensure();
  if (S.horse) { S.horse = false; S.legs = []; } P.fly = P.air = P.swim = false; P.dodge = P.atk = 0; P.vx = P.vy = P.vz = 0; if (tryq(() => XX.playerFx.isMeditating())) XX.playerFx.meditate(false); F.on = true; F.mode = 'fly'; F.v = 0; F.vy = 0; F.w = 0; F.lift = o.lift === undefined ? 3 : o.lift; F.y0 = F.y; F.bt = F.st.boostT; F.bc = 0; F.t = 0; F.idle = 9; P.onRaft = true; kd = cam.dist; F.cd = SPAN[B.grade] * (body.classList.contains('touch') ? .88 : 1); const T = XX.playerFx.tune; z0.a = T.zoomMax; z0.b = T.zoomMaxFly; T.zoomMax = T.zoomMaxFly = 46; cam.yaw = F.yaw; cam.pitch = -.24; XX.cam.snap(); body.classList.add('bt-on'); hud(true); sit(); pose(); snd('board'); XX.emit('boatBoard', B.name); return true;
};
function off() { if (!F.on) return; F.on = false; P.onRaft = false; F.boosting = false; F.targets.length = 0; for (const k of ['act', 'pad', 'tch']) F[k] = { up: 0, down: 0, fire: 0 }; const T = XX.playerFx.tune; T.zoomMax = z0.a || 14; T.zoomMaxFly = z0.b || 18; cam.dist = clamp(kd || 6, 3, 14); XX.cam.snap(); body.classList.remove('bt-on'); hud(false); B.s.hp = F.hp; B.save(); }
B.land = function () {
  if (!F.on) return false; if (F.dock) return false; if (nearDock()) { F.dock = { t: 0, x: F.x, y: F.y, z: F.z, yaw: F.yaw, to: berth(), end: 'dock' }; F.v = 0; return true; }
  const r = berthAt(F.x, F.z, F.y); if (!r.ok) { say(r.why + '，停不了' + hintFlat()); snd('no'); return false; } F.dock = { t: 0, x: F.x, y: F.y, z: F.z, yaw: F.yaw, to: { x: F.x, y: r.y, z: F.z, yaw: F.yaw }, end: 'moor' }; return true;
};
function landed(end, spot) { F.dock = null; F.v = F.vy = F.w = F.roll = F.pitch = 0; F.mode = end; const s = spot || sideSpot(); off(); own = 1; XX.teleport(s.x, s.z, s.yaw, s.y + .3); own = 0; F.at = { x: s.x, y: s.y, z: s.z }; B.s.spot = { x: +s.x.toFixed(2), y: +s.y.toFixed(2), z: +s.z.toFixed(2), yaw: +(s.yaw || 0).toFixed(3) }; B.s.seen.flown = 1; B.save(); pose(); snd('land'); XX.emit('boatLand', end); }
B.landed = landed; B.leave = off;
Object.defineProperty(B, 'aboard', { configurable: true, get: () => F.on }); Object.defineProperty(B, 'mode', { configurable: true, get: () => F.mode });
let own = 0; for (const k of ['teleport', 'respawn']) { const f = XX[k]; if (typeof f === 'function') XX[k] = function (...a) { if (!own && F.on && F.mode !== 'scene') { off(); F.dock = null; F.mode = 'moor'; const r = f.apply(this, a); B.home(true); return r; } return f.apply(this, a); }; }
F.warp = (x, y, z, yaw) => { own = 1; const p = cam.pitch, d = cam.dist; try { XX.teleport(x, z, yaw, y); } finally { own = 0; } cam.pitch = p; cam.dist = d; P.onRaft = F.on; set({ x, y, z, yaw }); };

// ---- 駕駛 ------------------------------------------------------------------------------------------------------------------
const code = (a, c) => { const m = XX.keyMap[a]; return (Array.isArray(m) ? m.some(k => XX.keys.has(k)) : m && XX.keys.has(m)) || c && XX.keys.has(c); };
const rd0 = raftDeck; raftDeck = function (dt, mx, mz, run, f, r) { if (!F.on) return rd0(dt, mx, mz, run, f, r); P.vx = P.vz = 0; steer(dt, mx, mz, f, r); };   // eslint-disable-line no-global-assign
const eu0 = envUpdate; envUpdate = function (dt) { if (!F.on) return eu0(dt); P.onRaft = false; const x = P.x, y = P.y, z = P.z; try { eu0(dt); } finally { if (F.on) { P.onRaft = true; P.x = x; P.y = y; P.z = z; sit(); } } };   // eslint-disable-line no-global-assign
const point = (h, q) => { q = q || (F.mode === 'scene' ? F.b.P : F); const m = G.mats(q.x, q.y, q.z, q.yaw, q.pitch, q.roll); return [m[0] * h[0] + m[4] * h[1] + m[8] * h[2] + m[12], m[1] * h[0] + m[5] * h[1] + m[9] * h[2] + m[13], m[2] * h[0] + m[6] * h[1] + m[10] * h[2] + m[14]]; }; B.point = point;      // 船身座標 → 世界（用這一刻的位置，不等下一次繪製）
function sit() { const b = F.b; if (!b) return; if (F.mode === 'scene' && F.helm === false) return; const q = F.mode === 'scene' ? b.P : F, h = b.anchors.helm, m = G.mats(q.x, q.y, q.z, q.yaw, q.pitch, q.roll); P.x = m[0] * h[0] + m[4] * h[1] + m[8] * h[2] + m[12]; P.y = m[1] * h[0] + m[5] * h[1] + m[9] * h[2] + m[13] + .02; P.z = m[2] * h[0] + m[6] * h[1] + m[10] * h[2] + m[14]; P.yaw = q.yaw; P.air = P.fly = P.swim = false; P.vy = 0; }
B.sit = sit;
function boost() { if (!F.on || F.dock || F.boosting || F.mode === 'scene') return false; if (F.bc > 0) { snd('no'); return false; } F.boosting = true; F.bt = F.st.boostT; XX.cam.kick(7); snd('boost'); return true; } B.boost = boost;
function steer(dt, mx, mz, f, r) {
  if (F.mode === 'scene' || dt <= 0) return; F.t += dt; const st = F.st, b = F.b; if (F.dock) { glide(dt); return; }
  const act = F.act; if (P.lock || XX.state !== 'play') { mx = mz = 0; act.up = act.down = act.fire = 0; } else { act.up = code('jump', 'Space') || F.pad.up || F.tch.up ? 1 : 0; act.down = code('descend', 'KeyX') || F.pad.down || F.tch.down ? 1 : 0; act.fire = F.mouse || code('attack', 'KeyJ') || F.pad.fire || F.tch.fire ? 1 : 0; }
  // 加力
  if (F.boosting) { F.bt -= dt; if (F.bt <= 0) { F.boosting = false; F.bc = st.refill; } } else if (F.bc > 0) F.bc = Math.max(0, F.bc - dt);
  const g0 = floorAt(F.x, F.z), clr = keel() + 2.2, sy = sin(F.yaw), cy = cos(F.yaw), hw = b.meta.W * .4, look = b.meta.L * .5; let rise = 0;      // 前方一扇：每一點要多快爬升才過得去，取最急的；太陡就先慢下來
  for (let i = 0; i < 6; i++) { const d = look * (i ? 1 : .5) + F.v * [0, .25, .7, 1.3, 2.1, 3.1][i], w = (i & 1 ? 1 : -1) * hw, g = Math.max(floorAt(F.x + sy * d, F.z + cy * d), i < 4 ? floorAt(F.x + sy * d + cy * w, F.z + cy * d - sy * w) : -1e3), need = g + clr - F.y; if (need > 0) rise = Math.max(rise, need / Math.max(.3, (d - look) / Math.max(8, F.v))); }
  const alt = F.y - g0, low = plain(F.x, F.z) && alt < 60;
  let top = st.speed * (st.near > 1 && (Math.abs(F.y - CY) < 15 || alt < 15 && waterH(F.x, F.z) > hAt(F.x, F.z) + .3) ? st.near : 1) * (F.boosting ? st.boostK : 1); if (low) top = Math.min(top, 34); F.top = top;
  // 方向：往鏡頭的哪一邊推就往哪一邊轉；往後拉是減速
  let want = 0, w = 0; const m = Math.min(1, hyp(mx, mz)); if (m > .15) { const wx = f[0] * mz + r[0] * mx, wz = f[1] * mz + r[1] * mx, a = Math.atan2(wx, wz), d = ang(a, F.yaw), back = mz < -.5 * m && Math.abs(mx) < .75 * m; if (back) want = 0; else { want = top * m; w = clamp(d * 2.2, -1, 1); if (mx && Math.abs(mx) > Math.abs(mz)) w = clamp(w - Math.sign(mx) * .25, -1, 1); } } else if (F.boosting) want = top;
  // 世界邊緣：柔和掉頭
  if (typeof XB === 'object' && XB) { const lo = plain(F.x, F.z) && F.y < CY + 8, M = 34 + F.v * .5, cx = (XB.x0 + XB.x1) / 2, cz = (XB.z0 + XB.z1) / 2; let ex = 0; if (F.x < XB.x0 + M && sin(F.yaw) < .3 || F.x > XB.x1 - M && sin(F.yaw) > -.3 || F.z < XB.z0 + M && cos(F.yaw) < .3 || F.z > XB.z1 - M && cos(F.yaw) > -.3) ex = 1; if (ex && F.v > 1) { w = clamp(ang(Math.atan2(cx - F.x, cz - F.z), F.yaw) * 2, -1, 1); want = Math.max(want, top * .5); if (XX.time - (F.edge || -99) > 12) { F.edge = XX.time; say(lo ? '前面是青州地界的盡頭，船身自己轉了回來' : '再過去是茫茫雲海，船身自己轉了回來'); } } }
  for (const q of zones()) { const dx = q.x - F.x, dz = q.z - F.z, d = hyp(dx, dz), a = ang(Math.atan2(dx, dz), F.yaw); if (d < q.r + F.v * 2.2 && Math.abs(a) < 1.25) w = a > 0 ? -1 : 1; }
  if (rise > 20) { const k = clamp(20 / rise, .12, 1); want *= k; if (F.v > top * k) F.v = Math.max(top * k, F.v - 34 * dt); }
  F.w += (w - F.w) * Math.min(1, dt * 3.2); const tr = st.turn * PI / 180 * lerp(1.15, .8, clamp(F.v / 40, 0, 1)); F.yaw = ang(F.yaw + F.w * tr * dt, 0); F.v += (want - F.v) * (1 - Math.exp(-dt * (want > F.v ? 2.4 / st.acc : want > 0 ? 1.4 : .9))); if (want === 0 && F.v < .15) F.v = 0;
  F.x += sin(F.yaw) * F.v * dt; F.z += cos(F.yaw) * F.v * dt;
  if (typeof XB === 'object' && XB) { const q = b.meta.L * .55 + 5; F.x = clamp(F.x, XB.x0 + q, XB.x1 - q); F.z = clamp(F.z, XB.z0 + q, XB.z1 - q); }
  for (const q of zones()) { const dx = F.x - q.x, dz = F.z - q.z, d = hyp(dx, dz) || 1; if (d < q.r) { F.x = q.x + dx / d * q.r; F.z = q.z + dz / d * q.r; if (XX.time - (F.edge || -99) > 12) { F.edge = XX.time; say('這一帶有陣法護著，船貼著霧繞了過去'); } } }
  // 高低：上下鍵；靠近地面自動抬升；起飛先升三公尺
  let vy = (act.up ? 11 : 0) - (act.down ? 12 : 0); if (F.lift > 0) { vy = Math.max(vy, 2.2); F.lift -= dt * 2.2; } if (F.y < g0 + clr) rise = Math.max(rise, (g0 + clr - F.y) * 2.5); if (rise > 0) vy = Math.max(vy, clamp(rise * 1.15, .5, 30)); F.vy += (vy - F.vy) * (1 - Math.exp(-dt * (rise > 6 ? 7 : 3))); F.y += F.vy * dt; if (F.t > 2.5) F.y = Math.max(F.y, floorAt(F.x, F.z) + keel() + .5); const tp = typeof MOVE === 'object' && MOVE.flyTop || 380; if (F.y > tp) { F.y = tp; F.vy = Math.min(0, F.vy); }
  F.roll += (-F.w * clamp(F.v / 22, .15, 1) * .30 - F.roll) * Math.min(1, dt * 2.6); F.pitch += (clamp(F.vy / Math.max(14, F.v) * .55, -.3, .3) - F.pitch) * Math.min(1, dt * 2.4);
  // 船體：木屬自行修補；離戰二十秒後慢慢回滿
  if (F.hp < 1) { const q = XX.time - F.hitT; F.hp = Math.min(1, F.hp + dt * (st.mend + (q > 20 ? .04 : 0))); } if (st.array && XX.player) { const R = XX.player; R.mp = Math.min(R.mpMax, R.mp + (R.mpRegen || R.mpMax * .012) * dt); }
  if (act.fire) fire(); camera(dt); pose();
}
let ZN = null; const zones = () => { if (ZN) return ZN; ZN = []; const t = XX.tower && XX.tower.space, m = XX.mijing && XX.mijing.list; if (t) ZN.push({ x: t.x, z: t.z, r: t.r + 44 }); for (const k in m || {}) ZN.push({ x: m[k].x, z: m[k].z, r: (m[k].R || m[k].r || 24) + 22 }); return ZN; };      // 修練塔與秘境藏在雲裡的地方：人靠近會被送走，船繞開
function glide(dt) { const k = F.dock; k.t += dt; const d = hyp(k.x - k.to.x, k.z - k.to.z), T = clamp(d / 14, 1.1, 3.4), e = ss(0, T, k.t), a = e < .6 ? e / .6 : 1; F.x = lerp(k.x, k.to.x, e); F.z = lerp(k.z, k.to.z, e); F.y = lerp(k.y, k.to.y, e) + (k.end === 'dock' ? sin(e * PI) * 1.5 : 0); F.yaw = k.yaw + ang(k.to.yaw, k.yaw) * ss(0, 1, a); F.v *= Math.exp(-dt * 3); F.roll *= Math.exp(-dt * 3); F.pitch *= Math.exp(-dt * 3); F.w = 0; camera(dt); pose(); if (k.t >= T) landed(k.end); }
// 鏡頭跟在船後：沒碰滑鼠或右搖桿時自己轉回船頭方向
let ly = 0, lp = 0; function camera(dt) { if (Math.abs(ang(cam.yaw, ly)) > 1e-4 || Math.abs(cam.pitch - lp) > 1e-4) F.idle = 0; else F.idle += dt; if (F.idle > .9 && F.v > 2) { cam.yaw += ang(F.yaw, cam.yaw) * (1 - Math.exp(-dt * 1.5)); cam.pitch += (-.24 - cam.pitch) * (1 - Math.exp(-dt * .5)); } if (F.t < 1.6) cam.dist = lerp(cam.dist, F.cd, 1 - Math.exp(-dt * 4)); cam.dist = clamp(cam.dist, F.cd * .6, F.cd * 1.5); ly = cam.yaw; lp = cam.pitch; }

// ---- 武裝與船體 ----------------------------------------------------------------------------------------------------------------
function fire() { const st = F.st; if (!st.kind) { if (XX.time - (F.noArm || -99) > 6) { F.noArm = XX.time; say(B.grade > 1 ? '船上沒有武裝，可以請煉器坊裝連弩或靈炮' : '小木舟裝不了武裝，升到玄階就可以'); } return; } if (XX.time < F.fireT) return; const bow = st.kind === 'bow', every = bow ? .28 : 1.7, dmg = st.dps * every; F.fireT = XX.time + every; let best = null, bd = 170; for (const t of F.targets) { const d = hyp(t.x - F.x, t.y - F.y, t.z - F.z); if (t.hp > 0 && d < bd) { bd = d; best = t; } } const guns = F.b.anchors.gun, g = guns[(F.gun = (F.gun | 0) + 1) % Math.max(1, guns.length)] || F.b.anchors.bow, p = point(g); if (B.sky) B.sky.shot(p, best, bow, dmg, F.yaw); snd(bow ? 'bow' : 'cannon'); }
B.hurt = function (n, quiet) { if (!F.on) return 0; const d = n * (1 - F.st.guard); F.hp = clamp(F.hp - d / F.st.hull, 0, 1); F.hitT = XX.time; HIT.shake = Math.max(HIT.shake || 0, .22); if (!quiet) snd('hurt'); if (F.hp <= 0 && F.mode === 'fly') wreck(); return d; };
function wreck() { say('船身撐不住了，「' + B.name + '」把你放下，自己回泊台修補'); let q = null; for (const r of [0, 18, 36, 60, 90, 130]) { for (let i = 0; i < (r ? 8 : 1) && !q; i++) { const x = F.x + sin(i * PI / 4) * r, z = F.z + cos(i * PI / 4) * r, k = berthAt(x, z, gy(x, z)); if (k.ok && (plain(x, z) || hAt(x, z) > CY + 4)) q = { x, z }; } if (q) break; } F.rec = 180; off(); F.mode = 'moor'; own = 1; if (q) XX.teleport(q.x, q.z, F.yaw); else { const s = DK.board; XX.teleport(s.x, s.z, s.yaw, s.y + .3); } own = 0; F.hp = 1; B.s.hp = 1; B.home(true); B.save(); }
{ const C = XX.combat, d0 = C && C.damagePlayer; if (d0) C.damagePlayer = function (n, o) { if (F.on) { if (F.mode === 'fly' && n > 0) B.hurt(clamp(n / Math.max(1, XX.player.hpMax), .01, .4) * 100); return 0; } return d0.call(this, n, o); }; }
XX.onReady(() => { const C = XX.combat, a0 = XX.onAttack; XX.onAttack = function (e) { if (F.on) return; return a0 && a0.call(this, e); }; for (const k of ['cast', 'basicAttack']) { const f = C && C[k]; if (typeof f === 'function') C[k] = function (...a) { if (F.on) return false; return f.apply(this, a); }; } }, 'boat:combat');
addEventListener('mousedown', e => { if (F.on && e.button === 0 && XX.state === 'play' && (e.target === canvas || D.pointerLockElement)) F.mouse = 1; }, true); addEventListener('mouseup', e => { if (e.button === 0) F.mouse = 0; }, true); addEventListener('blur', () => { F.mouse = 0; });

// ---- 存檔：在船上時記的是上一次停船的地方，不記半空 --------------------------------------------------------------------------------------------------
{ const s0 = XX.save.set; XX.save.set = function (k, v) { if (k === 'pos' && F.on) { const s = B.s.spot || DK.board; v = { x: s.x, y: s.y, z: s.z, yaw: s.yaw || 0, cy: s.yaw || 0 }; } return s0.call(this, k, v); }; }

// ---- 每幀：召來、自己回去、修補、互動點 -------------------------------------------------------------------------------------------------------
const IT = { id: 'boat_board', x: 0, y: 0, z: 0, r: 3.4, prio: 1.4, off: true, label: () => F.rec > 0 ? '「' + B.name + '」修補中' : '登上「' + B.name + '」', onInteract: () => B.board() };
const MO = { id: 'boat_moor', x: 0, y: 0, z: 0, r: 60, prio: 1e4, fight: true, off: true, label: () => nearDock() ? '停回泊台' : '停泊在這裡', onInteract: () => B.land() };
const SIT = { id: 'boat_sit', x: 0, y: 0, z: 0, r: 1.1, prio: 2, off: true, label: '坐下打坐', onInteract: () => { const s = seat(); if (!s) return; own = 1; XX.teleport(s[0], s[2], F.yaw, s[1] + .4); own = 0; XX.press('meditate'); } };
const seat = () => { if (!F.b || !B.s.deco.some(d => d === 'tea' || d === 'cushion')) return null; const a = F.b.anchors.seat; return a && a[0] ? point(a[0]) : null; };
let reg = 0, chk = 0;
XX.reg('tick', Object.assign(function boatFly(dt, raw) {
  if (XX.state === 'title') return; if (!B.have) { if (F.b) ensure(); return; } if (!F.b || F.mode === 'none') { ensure(); pose(); } if (!reg && XX.playerFx && XX.playerFx.addInteractable) { reg = 1; for (const o of [IT, MO, SIT]) XX.playerFx.addInteractable(o); }
  if (F.rec > 0) { F.rec -= dt; if (F.rec <= 0) say('「' + B.name + '」修好了'); } if (!F.on && F.hp < 1 && XX.time - F.hitT > 20) F.hp = Math.min(1, F.hp + dt * .04);
  if (F.mode === 'come') { const c = F.come; c.t += dt; const e = ss(0, 1, c.t / 2), h = 1 - Math.pow(1 - clamp(c.t / 2, 0, 1), 2.2); F.x = lerp(c.a[0], c.b[0], h); F.z = lerp(c.a[2], c.b[2], h); F.y = lerp(c.a[1], c.b[1], e); F.yaw = lerp(0, 1, 0) + Math.atan2(c.b[0] - c.a[0], c.b[2] - c.a[2]) + ang(c.yaw, Math.atan2(c.b[0] - c.a[0], c.b[2] - c.a[2])) * ss(.55, 1, c.t / 2); F.roll = sin(e * PI) * .2; F.pitch = -.12 * (1 - e); F.v = F.st.speed * (1 - e); if (c.t >= 2) { F.mode = 'moor'; F.v = F.roll = F.pitch = 0; F.at = c.at; snd('land'); } pose(); }
  if (F.mode === 'moor' && !F.on && hyp(F.x - P.x, F.z - P.z) > 150) B.home();
  if (F.on && F.mode === 'fly' && XX.interior && XX.interior.active) { off(); F.dock = null; F.mode = 'moor'; B.home(true); }      // 人已經進了屋：船自己回去
  if (F.on) XX.player.invuln = Math.max(XX.player.invuln || 0, .3); if (F.on && F.mode === 'fly') { MO.off = !!F.dock; MO.x = P.x; MO.y = P.y; MO.z = P.z; if ((chk -= dt) <= 0) { chk = .3; F.can = berthAt(F.x, F.z, F.y); } } else MO.off = true;
  IT.off = F.on || !(F.mode === 'dock' || F.mode === 'moor'); if (!IT.off) { const q = F.mode === 'dock' ? DK.board : F.at && hyp(F.at.x - P.x, F.at.z - P.z) < 12 ? F.at : F.b.c ? { x: F.x, y: P.y, z: F.z } : F; IT.x = q.x; IT.y = q.y; IT.z = q.z; IT.r = F.mode === 'dock' ? 2.6 : 4.2; const d = F.b.ground(P.x, P.z, P.y); if (d !== null && Math.abs(d - P.y) < 1) { IT.x = P.x; IT.y = P.y; IT.z = P.z; } }
  const s = !IT.off && seat(); SIT.off = !s; if (s) { SIT.x = s[0]; SIT.y = s[1]; SIT.z = s[2]; } hudTick(raw || dt);
}, { label: 'boatFly' }));
XX.on('state', s => { if (s === 'title' && F.on) { off(); F.dock = null; F.mode = 'moor'; B.home(true); } });

// ---- 按鍵 ------------------------------------------------------------------------------------------------------------------
const typing = e => e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '');
addEventListener('keydown', e => { if (e.repeat || typing(e) || XX.state !== 'play' || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'KeyT' && !(typeof ED === 'object' && ED.on)) { if (F.on) return; if (B.have) B.call(); else if (B.past()) say('還沒有自己的飛舟'); } else if (F.on && (e.code === 'ShiftLeft' || e.code === 'ShiftRight')) boost(); else if (F.on && MO.off && !F.dock && F.mode === 'fly' && XX.actionsOf(e.code).includes('interact')) B.land(); }, true);
/** 手把：在船上時先問這裡。回傳 true 表示已處理（A 升、B 降、X 發射、LB 加力；Y 停泊走一般的互動） */
B.padKey = (i, down) => { if (!F.on) return false; if (i === 0) F.pad.up = down ? 1 : 0; else if (i === 1) F.pad.down = down ? 1 : 0; else if (i === 2) F.pad.fire = down ? 1 : 0; else if (i === 4) { if (down) boost(); } else if (i === 3 && MO.off) { if (down && !F.dock) B.land(); } else if (i === 5 || i === 6 || i === 7 || i === 13) return true; else return false; return true; };

// ---- 畫面左下的狀態與觸控按鈕 ---------------------------------------------------------------------------------------------------------
const KAI = '"Kaiti TC","STKaiti","DFKai-SB","BiauKai","KaiTi","Noto Serif TC","Songti TC","PMingLiU",serif', SERIF = '"Noto Serif TC","Songti TC","PMingLiU",serif';
{ const q = D.getElementById('btCss'); if (q) q.remove(); for (const id of ['btHud', 'btPad']) { const e = D.getElementById(id); if (e) e.remove(); } } const css = D.createElement('style'); css.id = 'btCss'; css.textContent = `
body.bt-on :is(#xhPrompt,#xpPrompt){display:none!important}#btHud{position:fixed;left:calc(22px + env(safe-area-inset-left));bottom:calc(22px + env(safe-area-inset-bottom));z-index:29;display:none;grid-template-columns:auto auto;align-items:end;gap:2px 16px;padding:12px 26px 13px 18px;pointer-events:none;color:#fff3da;font-family:${SERIF};text-shadow:0 1px 3px #120a04;background:linear-gradient(90deg,rgba(18,12,8,.74),rgba(18,12,8,.5) 70%,rgba(18,12,8,0));border-left:2px solid #c9a45c}
#btHud.on{display:grid}#btHud .n{grid-column:1/-1;font-family:${KAI};font-size:19px;letter-spacing:.14em;display:flex;align-items:baseline;gap:10px}#btHud .n i{font-style:normal;font-size:12px;letter-spacing:.06em;color:#ecd391}
#btHud .v{font-size:36px;line-height:1;font-variant-numeric:tabular-nums;min-width:58px}#btHud .v small{font-size:12px;margin-left:5px;opacity:.8}#btHud .q{display:grid;gap:7px;width:178px;padding-bottom:3px}
#btHud .r{display:grid;grid-template-columns:34px 1fr;align-items:center;gap:8px;font-size:12px}#btHud .r u{display:block;height:7px;border-radius:4px;background:rgba(0,0,0,.55);box-shadow:0 0 0 1px rgba(236,211,145,.45);overflow:hidden;text-decoration:none}#btHud .r b{display:block;height:100%;width:100%;transform-origin:0 50%;background:linear-gradient(90deg,#8fb89a,#d3e6bf)}#btHud .r.b b{background:linear-gradient(90deg,#c98a3a,#ffe0a0)}#btHud .r.b.wait b{background:#7c6f5c}#btHud.low .r.h b{background:linear-gradient(90deg,#a3352a,#f08a6c)}
#btHud .k{grid-column:1/-1;margin-top:6px;font-size:12px;letter-spacing:.03em;color:#e9dcc0;opacity:.92}#btHud .k b{color:#ffdf9a;font-weight:600;margin:0 3px 0 9px}#btHud .k b:first-child{margin-left:0}
@media (max-height:480px){body.touch.bt-on #xhQuest{visibility:hidden}}body.bt-on :is(#xhSB,#vbtns,#tgRet){opacity:0!important;pointer-events:none!important}body.bt-on #vbtns *,body.bt-on #xhSB *{pointer-events:none!important}
body:is(.xh-modal,.xh-menu,.xt-panel,.bt-scene,[data-xs=title],[data-xs=menu],[data-xs=dead]) :is(#btHud,#btPad){display:none!important}
#btPad{position:fixed;right:calc(14px + env(safe-area-inset-right));bottom:calc(14px + env(safe-area-inset-bottom));width:236px;height:214px;z-index:47;display:none;pointer-events:none}body.touch.bt-on #btPad{display:block}
#btPad button{position:absolute;pointer-events:auto;touch-action:none;-webkit-user-select:none;user-select:none;border:0;border-radius:50%;width:62px;height:62px;font:700 21px/1 ${KAI};color:#f8edd2;text-shadow:0 1px 3px #000;background:radial-gradient(circle at 38% 28%,rgba(74,52,36,.9),rgba(26,17,11,.88));box-shadow:0 0 0 1.5px #d8bd7c,0 0 0 4px rgba(18,12,8,.42),0 3px 10px rgba(0,0,0,.45)}#btPad button.dn{filter:brightness(1.5)}#btPad .s{font-size:16px}
#btPad .up{right:0;top:0}#btPad .dw{right:0;top:74px}#btPad .bo{right:78px;bottom:0;width:74px;height:74px;font-size:20px}#btPad .fi{right:76px;top:52px}#btPad .mo{right:0;bottom:2px;font-size:17px}#btPad .bo::after{content:'';position:absolute;inset:-1px;border-radius:50%;background:conic-gradient(rgba(18,12,8,0) calc(100% - var(--p,0%)),rgba(18,12,8,.66) 0);pointer-events:none}#btPad .off{opacity:.42}
body.touch #btHud{left:calc(12px + env(safe-area-inset-left));top:calc(96px + env(safe-area-inset-top));bottom:auto;padding:6px 16px 8px 10px;gap:0 10px}body.touch #btHud .k{display:none}body.touch #btHud .n{font-size:15px}body.touch #btHud .n i{display:none}body.touch #btHud .v{font-size:22px;min-width:44px}body.touch #btHud .v small{font-size:10px}body.touch #btHud .q{width:96px;gap:4px;padding:0}body.touch #btHud .r{font-size:10.5px;grid-template-columns:26px 1fr;gap:5px}body.touch #btHud .r u{height:5px}
body.touch.bt-on #xpPrompt{display:none!important}
`; D.head.appendChild(css);
const hel = D.createElement('div'); hel.id = 'btHud'; hel.innerHTML = '<div class="n"><span></span><i></i></div><div class="v"><span>0</span><small>航速</small></div><div class="q"><div class="r h"><span>船體</span><u><b></b></u></div><div class="r b"><span>加力</span><u><b></b></u></div></div><div class="k"></div>'; body.appendChild(hel); const qs = s => hel.querySelector(s), hv = { n: qs('.n span'), i: qs('.n i'), v: qs('.v span'), h: qs('.h b'), b: qs('.b b'), br: qs('.b'), k: qs('.k') };
const pd = D.createElement('div'); pd.id = 'btPad'; pd.innerHTML = '<button type="button" class="up" data-k="up">升</button><button type="button" class="dw" data-k="down">降</button><button type="button" class="fi s" data-k="fire">發射</button><button type="button" class="bo" data-k="boost">加力</button><button type="button" class="mo" data-k="moor">停泊</button>'; body.appendChild(pd);
const dn = new Map(); pd.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation(); dn.set(e.pointerId, b); b.classList.add('dn'); const k = b.dataset.k; if (k === 'boost') boost(); else if (k === 'moor') B.land(); else F.tch[k] = 1; }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { const b = dn.get(e.pointerId); if (!b) return; dn.delete(e.pointerId); b.classList.remove('dn'); if (b.dataset.k in F.tch) F.tch[b.dataset.k] = 0; }, true); for (const n of ['touchstart', 'touchend']) pd.addEventListener(n, e => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); }, { passive: false });
let hs = ''; function hud(on) { hel.classList.toggle('on', on); hs = ''; if (!on) hv.k.innerHTML = hv.k._h = ''; if (on) { hv.n.textContent = B.name; hv.i.textContent = B.T.GN[B.grade] + '階・' + BK.GRADES[B.grade].hull; } }
let hk = 0; function hudTick(dt) { if (!F.on || (hk -= dt) > 0) return; hk = .1; const v = Math.round(F.v), t = v + '|' + F.hp.toFixed(2); if (t !== hs) { hs = t; hv.v.textContent = v; hv.h.style.transform = 'scaleX(' + F.hp.toFixed(3) + ')'; hel.classList.toggle('low', F.hp < .35); } const bk = F.boosting ? F.bt / F.st.boostT : F.bc > 0 ? 1 - F.bc / F.st.refill : 1; hv.b.style.transform = 'scaleX(' + clamp(bk, 0, 1).toFixed(3) + ')'; hv.br.classList.toggle('wait', !F.boosting && F.bc > 0); const c = pd.children; c[3].style.setProperty('--p', (F.boosting ? 0 : (1 - bk) * 100).toFixed(0) + '%'); c[2].style.display = F.st.kind ? '' : 'none'; c[4].classList.toggle('off', !!(F.can && !F.can.ok && !nearDock()));
  const PD = XX.pad && XX.pad.on ? XX.pad : null, gl_ = i => { try { return PD.glyph(i); } catch (e) { return ''; } }, K = PD ? gl_(0) + ' 升　' + gl_(1) + ' 降　' + gl_(4) + ' 加力　' + (F.st.kind ? gl_(2) + ' 發射　' : '') + gl_(3) + ' 停泊' : '<b>空白</b>升<b>X</b>降<b>Shift</b>加力' + (F.st.kind ? '<b>左鍵</b>發射' : '') + '<b>F</b>停泊<b>N</b>地圖'; if (hv.k._h !== K) hv.k.innerHTML = hv.k._h = K; }

// ---- 聲音：全部用振盪器與雜訊合成 -------------------------------------------------------------------------------------------------------
let nz = null; function snd(k) {
  if (!S.sfx) return; try {
    AC = AC || new AudioContext(); const t = AC.currentTime, out = AC.createGain(); out.gain.value = .5; out.connect(AC.destination);   // eslint-disable-line no-global-assign
    const tone = (f, a, d, at, ty, f2) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = ty || 'sine'; o.frequency.setValueAtTime(f, t + at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + at + d); g.gain.setValueAtTime(.0001, t + at); g.gain.exponentialRampToValueAtTime(a, t + at + .015); g.gain.exponentialRampToValueAtTime(.0001, t + at + d); o.connect(g); g.connect(out); o.start(t + at); o.stop(t + at + d + .05); };
    const wind = (f, a, d, at, f2, q) => { if (!nz) { nz = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const c = nz.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; } const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = nz; s.loop = true; b.type = 'bandpass'; b.Q.value = q || .8; b.frequency.setValueAtTime(f, t + at); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + at + d); g.gain.setValueAtTime(.0001, t + at); g.gain.exponentialRampToValueAtTime(a, t + at + d * .25); g.gain.exponentialRampToValueAtTime(.0001, t + at + d); s.connect(b); b.connect(g); g.connect(out); s.start(t + at); s.stop(t + at + d + .05); };
    if (k === 'board') { tone(210, .12, .16, 0, 'triangle', 150); tone(170, .10, .2, .12, 'triangle', 120); wind(500, .10, 1.1, .1, 900); } else if (k === 'land') { wind(800, .10, .9, 0, 260); tone(130, .16, .3, .35, 'triangle', 90); } else if (k === 'call') { tone(880, .10, 1.2, 0); tone(1320, .06, 1.4, .1); wind(300, .12, 1.8, .1, 1200); } else if (k === 'boost') { wind(300, .28, 1.3, 0, 1900); tone(120, .16, .8, 0, 'sawtooth', 320); } else if (k === 'bow') { tone(520, .09, .12, 0, 'triangle', 180); wind(2400, .08, .14, 0, 900); } else if (k === 'cannon') { tone(130, .34, .5, 0, 'sine', 46); wind(700, .28, .45, 0, 160); } else if (k === 'hurt') { tone(150, .22, .25, 0, 'square', 70); wind(1200, .18, .22, 0, 400); } else if (k === 'no') tone(180, .06, .14, 0, 'triangle', 140); else if (k === 'hammer') { tone(640, .16, .7, 0, 'triangle', 610); tone(1730, .10, .9, 0); tone(2480, .06, .6, 0); wind(3000, .12, .1, 0); } else if (k === 'bell') { for (const [f, a] of [[392, .14], [588, .09], [784, .08], [1176, .05]]) tone(f, a, 2.6, 0); } else if (k === 'ok') { tone(660, .08, .3, 0, 'triangle'); tone(990, .07, .5, .09, 'triangle'); } else if (k === 'mote') { tone(1480, .05, .4, 0); tone(2220, .03, .6, .05); }
  } catch (e) { /* no audio */ }
}
B.snd = snd; F.ensure = ensure; F.pose = pose; F.berth = berth; F.berthAt = berthAt; F.hud = hud; F.restat = restat; F.off = off; F.floorAt = floorAt; F.busy = busy;
XX.onReady(() => { ensure(); pose(); }, 'boat:fly');
})();
