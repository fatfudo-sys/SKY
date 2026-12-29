// 99-sx-fb-b3-2-men.js — 二當家與水寨頭目的打法。身子在 -0，聲音與小東西在 -1。說明：docs/modules/fuben-shuizhai.md「首領與河上」
//   · 二當家（貨倉前）：分水刺直刺、掃膝；剩三分之二、三分之一時各翻下水一次——台邊三個缺口裡的一個先冒泡 1.5 秒，他從那裡翻上來。
//     人在那個缺口 3.5 公尺內，他一上來就踉蹌 4 秒（多受六成傷）；不在那裡，他照常撲過來。血停在門檻上，下過水才往下掉。
//   · 頭目（聚義台）：橫砍、衝撞、踢酒罈（地上滑）、開山劈——刀一定卡在木板裡 3.5 秒（頭上寫「刀卡住了」，多受五成傷）。
//     剩一半血時吼三個人從台下爬上來；之後開山劈會劈開一道木板縫，6 秒內踩進去掉進淺水（接回原地，不扣血）。
const XX = window.XX, ES = XX && XX.enemySys, C = XX && XX.combat, MD = XX && XX.modi, B = XX && XX.szBoss, KIT = XX && XX.mobKit; if (!ES || !C || !MD || !MD.floor || !B || !KIT || !KIT.defs.szTou) return;
const P = S.player, N = ES.net, now = N && N.now ? N.now : () => XX.time, rnd = Math.random, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, atan2 = Math.atan2, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, { clamp, lerp, sst } = B;
const TU = Object.assign(B.tune, {
  dive: { at: [.66, .33], down: .6, bubble: 1.5, up: .35, near: 3.5, stag: 4, stagMul: 1.6, leap: 1.0 },
  stuck: 3.5, stuckMul: 1.5, gapSec: 6, gapLen: 4, gapW: 1.0, slick: 4
});
const HUM = { human: true, mz: true, element: 'poison_yin', aggro: 40, sa: 3, noKnock: true, dieT: 4.6, dieDis: .72 };
const big = (e, S0, o) => { const h = MD.big(Object.assign({ from: { x: e.x, z: e.z }, element: 'earth', wind: e.windDur }, o)); S0.push(h); return h; };
const stop = e => { if (N && N.cancel) N.cancel(e); e.cur = null; e.strike = null; e.strikes = null; e.state = 'chase'; e.stT = 0; };

// ================= 二當家 =================
const STAB = { id: 'stab', anim: 'bite', shape: 'line', min: 0, max: 5.6, cd: 2.6, wind: .95, act: .18, rec: .8, mult: 1, len: 5.0, w: 1.15, lunge: 2.0, kb: 2, w8: 2 }, KNEE = { id: 'knee', anim: 'sweep', shape: 'cone', min: 0, max: 3.1, cd: 5, wind: 1.2, act: .24, rec: 1.1, mult: 1.25, r: 3.3, angle: 180, lunge: .4, kb: 4, w8: 1.8 };
ES.types.sz_er = Object.assign({ id: 'sz_er', name: '二當家', hp: 1.2, atk: 1.35, def: 1.15, mdef: 1.15, speed: 5.6, r: .44, h: 1.85, reach: 2.3, stride: 2.4, model: 'szEr', attacks: [STAB, KNEE], drive: erDrive }, HUM);
function erDrive(e) { if (e.dive || e.stag > 0) { e.cdG = max(e.cdG || 0, now() + .3); return true; } return false; }
const floorOf = (e) => { const i = e.dived | 0; return e.dive || i >= TU.dive.at.length ? 0 : e.hpMax * TU.dive.at[i]; };
function erHit(dmg) { let d = this.stag > 0 ? dmg * TU.dive.stagMul : dmg; const f = floorOf(this); return f > 0 ? min(d, max(1, this.hp - f)) : d; }
const gaps = () => (XX.shuizhai && XX.shuizhai.gaps[2]) || [];
function startDive(e, T) {
  stop(e); const G = gaps(); if (!G.length) { e.dived = 9; return; } const last = e.lastGap, L = G.map((g, i) => i).filter(i => i !== last), i = L[rnd() * L.length | 0]; e.lastGap = i; const g = G[i], at = MD.path.spot(g.x + T.s.x, g.z + T.s.z, 1.2); e.dive = { t: 0, gap: g, x: at[0], z: at[1], st: 'down', fx: e.x, fz: e.z }; e.invuln = 1; e.noLock = true; e.stag = 0; B.float(e, '翻下水了', '#bfe0f0', 1.2); B.sfx('splash', e.x, e.z); B.splash(e.x, e.y, e.z, 1.2); B.plays.dive = (B.plays.dive || 0) + 1; B.stat.dive = (B.stat.dive | 0) + 1;
  B.hint('dive', '他下水了。看台邊哪個缺口在冒泡，趕過去。');
}
function diveTick(e, dt, T) {
  const D = e.dive, q = TU.dive; D.t += dt; const Ty = e.T;
  const set = (x, z) => { e.x = e.gx = x; e.z = e.gz = z; };
  if (D.st === 'down') { const u = clamp(D.t / q.down, 0, 1); e.szSink = 3.4 * u * u; if (D.t >= q.down) { D.st = 'bubble'; D.t = 0; e.szSink = 3.4; set(D.x, D.z); e.yaw = D.gap.yaw; B.sfx('bubble', D.x, D.z, 1.2); } }
  else if (D.st === 'bubble') { for (let i = 0; i < 3; i++) if (rnd() < dt * 22) B.bubble(D.x, T.s.y + .05, D.z, .9); const k = .5 + .5 * sin(D.t * 9); B.ring(D.x, D.z, 1.0 + .25 * k, .2, [.35, .75, .95], .55); B.ring(D.x, D.z, q.near, .07, [.55, .8, .95], .3 + .15 * k); B.arrow('dive', D.x, T.s.y + .6, D.z, '冒泡'); if (rnd() < dt * 26) B.part(D.x + rnd() * .7 - .35, T.s.y + .1, D.z + rnd() * .7 - .35, rnd() * .4 - .2, 2.6 + rnd() * 1.6, rnd() * .4 - .2, [.62, .84, .98], .09, .8, 2);
    if (D.t >= q.bubble) { D.st = 'up'; D.t = 0; e.yaw = atan2(P.x - D.x, P.z - D.z); B.sfx('splash', D.x, D.z, 1.3); B.splash(D.x, T.s.y, D.z, 1.6); } }
  else if (D.st === 'up') { const u = clamp(D.t / q.up, 0, 1); e.szSink = 2.2 * (1 - u); e.air = sin(u * PI) * .9; if (D.t >= q.up) { e.szSink = 0; e.air = 0; e.invuln = 0; e.noLock = false; e.dived = (e.dived | 0) + 1; e.dive = null; const near = hyp(P.x - D.x, P.z - D.z) <= q.near && Math.abs(P.y - e.y) < 3 && !T.dead;
      if (near) { e.stag = q.stag; e.fl = 1; B.float(e, '踉蹌', '#ffd27a', 1.5); B.stat.stagger = (B.stat.stagger | 0) + 1; B.shake(.25, e.x, e.z); B.hint('stag', '你就在缺口邊。他還沒站穩，快打。'); }
      else { // 撲過來
        const tx = P.x, tz = P.z, w = max(q.leap, MD.DIF[T.dif].warn); e.lp = { t: 0, w, x0: e.x, z0: e.z, x1: tx, z1: tz }; MD.big({ k: 1, shape: 'circle', x: tx, z: tz, r: 2.3, wind: w, kb: 5, element: 'earth', from: { x: e.x, z: e.z }, onStrike: () => { B.sfx('thud', tx, tz); B.dust(tx, T.s.y, tz, 1.6, 10); B.shake(.3, tx, tz); } }); } } } }
function erTick(e, dt, T) {
  if (!e.alive) return; const f = floorOf(e); if (f > 0 && e.hp < f) e.hp = Math.round(f);
  if (e.dive) { diveTick(e, dt, T); return; }
  if (e.lp) { const L = e.lp; L.t += dt; const u = sst(.35, 1, L.t / L.w), x = lerp(L.x0, L.x1, u), z = lerp(L.z0, L.z1, u); if (MD.path.free(x, z)) { e.x = e.gx = x; e.z = e.gz = z; } e.air = sin(u * PI) * 1.9; e.cdG = now() + .5; if (L.t >= L.w) { e.lp = null; e.air = 0; e.cdG = now() + .9; } return; }
  if (e.stag > 0) { e.stag -= dt; stop(e); e.fl = .6 + .3 * sin(e.stag * 9); if (rnd() < dt * 12) B.part(e.x + (rnd() - .5), e.y + 2.1, e.z + (rnd() - .5), 0, .5, 0, [1, .85, .4], .05, .6, 1); if (e.stag <= 0) { e.stag = 0; e.cdG = now() + .6; } return; }
  if ((e.dived | 0) < TU.dive.at.length && e.hp <= e.hpMax * TU.dive.at[e.dived | 0] + 1 && e.state === 'chase' && e.aggro) startDive(e, T);
}

// ================= 頭目 =================
const HEW = { id: 'hew', anim: 'sweep', shape: 'cone', min: 0, max: 3.0, cd: 3.6, wind: 1.2, act: .26, rec: 1.0, mult: 1.2, r: 3.0, angle: 140, kb: 5, lunge: .5, w8: 2 };
const CHARGE = { id: 'charge', anim: 'bite', shape: 'dash', min: 4, max: 9.5, cd: 9, wind: 1.2, act: .55, rec: 1.3, mult: 1.3, len: 7.7, w: 1.6, kb: 7, w8: 2 };
const JARS = { id: 'jars', anim: 'cast', shape: 'none', at: 'self', min: 0, max: 11, cd: 15, wind: 1.4, act: .3, rec: 1.0, mult: 1, w8: 1.2, lay: layJars };
const CLEAVE = { id: 'cleave', anim: 'slam', shape: 'none', at: 'self', min: 0, max: 5, cd: 8.5, wind: 1.6, act: .2, rec: TU.stuck, mult: 2, w8: 2.6, lay: layCleave };
ES.types.sz_tou = Object.assign({ id: 'sz_tou', name: '水寨頭目', hp: 1.5, atk: 1.45, def: 1.4, mdef: 1.15, speed: 3.7, r: .52, h: 1.9, reach: 2.4, stride: 2.0, model: 'szTou', attacks: [HEW, CHARGE, JARS, CLEAVE], drive: e => { if (e.roarT > 0) { e.cdG = max(e.cdG || 0, now() + .3); return true; } return false; } }, HUM, { element: 'earth' });
const Z = { slick: [], gaps: [] }; B.zones = Z;
function layCleave(e, base, f, S0) {
  const yaw = e.ayaw, x = e.x, z = e.z, len = 6, T = MD.run;
  big(e, S0, { k: 2, shape: 'line', x, z, yaw, len, w: 1.9, kb: 6, onStrike: () => { const hx = x + sin(yaw) * 3.4, hz = z + cos(yaw) * 3.4; B.sfx('chop', hx, hz); B.shake(.5, hx, hz); for (let i = 1; i < 6; i++) B.dust(x + sin(yaw) * i, e.y, z + cos(yaw) * i, .5, 3, [.45, .33, .2]);
    if (!e.alive || !T || T.dead) return; e.stuckT = TU.stuck; e.recDur = TU.stuck; B.float(e, '刀卡住了', '#ffe2a4', 1.45); B.stat.stuck = (B.stat.stuck | 0) + 1; B.hint('stuck', '刀卡在木板裡了。站到他身邊打。'); if (e.half) openGap(T, x, z, yaw); } });
}
function openGap(T, x, z, yaw) {
  const g = { x: x + sin(yaw) * 4.3, z: z + cos(yaw) * 4.3, yaw, t: TU.gapSec, len: TU.gapLen, w: TU.gapW }; if (!MD.path.free(g.x, g.z)) return;
  // 剛記下的立足點落在縫上：改記在他身邊，免得接回去又掉下去
  if (T.safe && inGap(g, T.safe[0], T.safe[1], 1.6)) T.safe = [x - sin(yaw) * .2 + cos(yaw) * 2.2, z - cos(yaw) * .2 - sin(yaw) * 2.2, T.safe[2]];
  Z.gaps.length = 0; Z.gaps.push(g); B.stat.gap = (B.stat.gap | 0) + 1; B.sfx('creak', g.x, g.z, 1.5); B.hint('gap', '木板劈開了一道縫，底下是水。別踩進去。');
}
const inGap = (g, x, z, m) => { const dx = x - g.x, dz = z - g.z, a = dx * sin(g.yaw) + dz * cos(g.yaw), s = dx * cos(g.yaw) - dz * sin(g.yaw); return Math.abs(a) < g.len / 2 + (m || 0) && Math.abs(s) < g.w / 2 + (m || 0); };
B.inGap = (x, z) => { const s = MD.live; if (!s) return false; for (const g of Z.gaps) if (g.t > 0 && g.t < TU.gapSec - .15 && inGap(g, x + s.x, z + s.z, 0)) return true; return false; };      // 樓層座標進來
function layJars(e, base, f, S0) {
  const vx = clamp(f.vx || 0, -5, 5), vz = clamp(f.vz || 0, -5, 5), w = e.windDur, L = [[f.x, f.z]]; const a = atan2(P.x - e.x, P.z - e.z); L.push([f.x + cos(a) * 3.3, f.z - sin(a) * 3.3], [f.x + vx * .9 - cos(a) * 3.0, f.z + vz * .9 + sin(a) * 3.0]);
  for (const [x0, z0] of L) { const q = MD.path.spot(x0, z0, .8), x = q[0], z = q[1]; big(e, S0, { k: 0, shape: 'circle', x, z, r: 1.8, wind: w, element: 'earth', onStrike: () => { B.sfx('jar', x, z); B.dust(x, MD.ground(x, z), z, 1.3, 12, [.55, .36, .18]); Z.slick.push({ x, z, t: TU.slick, r: 1.8 }); B.stat.jars = (B.stat.jars | 0) + 1; } }); }
  B.hint('jars', '酒罈碎了，地上又濕又滑。踩著會走不快。');
}
function roar(e, T) {
  e.half = 1; stop(e); e.roarT = 1.4; B.float(e, '「都給我上來！」', '#ffb27a', 1.35); B.sfx('roar', e.x, e.z, .6); B.shake(.3, e.x, e.z); const G = MD.group('tou'), h = T.F.halls[4], n = T.dif === 2 ? 5 : T.dif === 1 ? 4 : 3;
  for (let i = 0; i < n; i++) { const a = PI / 2 + PI * i + (i >> 1) * .5 * (i & 1 ? -1 : 1), q = MD.path.spot(T.s.x + h.x + sin(a) * (h.r - 2), T.s.z + h.z + cos(a) * (h.r - 2), 1); const m = MD.spawn('sz_knife', q[0], q[1], {}, G); if (m) { ES.aggro(m); B.sfx('splash', q[0], q[1], .7); B.splash(q[0], m.y, q[1], 1); } }
  B.stat.roar = (B.stat.roar | 0) + 1;
}
function touHit(dmg) { return this.stuckT > 0 ? dmg * TU.stuckMul : dmg; }
function touTick(e, dt, T) {
  if (e.roarT > 0) e.roarT -= dt; if (e.stuckT > 0) { e.stuckT -= dt; if (e.state === 'chase' || e.state === 'idle') e.stuckT = 0; }
  if (!e.alive) return; if (!e.half && e.aggro && e.hp <= e.hpMax * .5 && e.state === 'chase') roar(e, T);
}
// 刀卡住的樣子：保持劈到底，身子一下一下往上拔
{ const base = KIT.defs.szTou.pose; KIT.defs.szTou.pose = function (r, A, e) { if (!(e && e.stuckT > .35) || A.die > 0) return base(r, A, e); const h = A.hit, p = A.pull, u = max(0, sin(A.t * 7.5)) ** 2, ak = A.ak; A.ak = 'slam'; A.pull = 0; A.hit = .97 - .08 * u; base(r, A, e); A.ak = ak; A.hit = h; A.pull = p; const bn = r.B; r.rot(bn.waist, .12 - .10 * u, 0, .03 * sin(A.t * 7.5)); }; }

// ================= 生出來、每一幀、說話 =================
const live = B.men = [];
XX.on('enemySpawn', e => { if (!e || e.type !== 'sz_er' && e.type !== 'sz_tou') return; e.noKb = true; e.ccImmune = true; e.takeHit = e.type === 'sz_er' ? erHit : touHit; e.dived = 0; e.stag = 0; e.stuckT = 0; e.half = 0; e.szSink = 0; live.push(e); });
const reset = () => { if (ES.types.sz_er) ES.types.sz_er.hover = 0; live.length = 0; Z.slick.length = 0; Z.gaps.length = 0; const m = B.live(); if (m && m.gap) m.gap.hide = true; };
XX.on('modiLeave', reset);
let st = 0;
function tick(dt, T) {
  for (let i = live.length - 1; i >= 0; i--) { const e = live[i]; if (!XX.enemies.includes(e)) { live.splice(i, 1); continue; } e.stuck = 0;      // 台邊走不直也不算脫戰（脫戰會回滿血）
    if (e.type === 'sz_er') erTick(e, dt, T); else touTick(e, dt, T); }
  st -= dt; for (let i = Z.slick.length - 1; i >= 0; i--) { const q = Z.slick[i]; q.t -= dt; if (q.t <= 0) { Z.slick.splice(i, 1); continue; } const a = min(1, q.t / 1.2); B.ring(q.x, q.z, q.r * .92, .16, [.95, .62, .22], .34 * a); B.ring(q.x, q.z, q.r * .5, .5, [.55, .35, .14], .22 * a); if (st <= 0 && !T.dead && hyp(P.x - q.x, P.z - q.z) < q.r && Math.abs(P.y - MD.ground(q.x, q.z)) < 1) { try { C.applyStatus(XX.player, 'slow', 1, { dur: .6, force: true, chance: 1 }); B.stat.slowed = (B.stat.slowed | 0) + 1; } catch (er) { /* status */ } } } if (st <= 0) st = .3;
  const m = B.live(); for (let i = Z.gaps.length - 1; i >= 0; i--) { const g = Z.gaps[i]; g.t -= dt; if (g.t <= 0) { Z.gaps.splice(i, 1); if (m && m.gap) m.gap.hide = true; B.sfx('creak', g.x, g.z, .8); continue; } if (m && m.gap) { m.gap.hide = false; B.put(m.gap, g.x - T.s.x, MD.ground(g.x, g.z) - T.s.y + .02, g.z - T.s.z, g.yaw); } const c = cos(g.yaw) * g.w / 2, s = sin(g.yaw) * g.w / 2, ex = sin(g.yaw) * g.len / 2, ez = cos(g.yaw) * g.len / 2; for (const k of [-1, 1]) B.line([[g.x - ex + c * k, g.z - ez - s * k], [g.x + c * k, g.z - s * k], [g.x + ex + c * k, g.z + ez - s * k]], .14, [1, .34, .2], .6 * min(1, g.t), .08); if (rnd() < dt * 9) B.bubble(g.x + ex * (rnd() * 2 - 1), MD.ground(g.x, g.z) + .1, g.z + ez * (rnd() * 2 - 1), .3); }
  // 二當家沉在水下的時候，身子壓到台面底下（畫面上看不到）
  for (const e of live) if (e.type === 'sz_er') e.T.hover = -(e.szSink || 0);
}

// 他們的話。每一位開口一次，倒下再一次
const LINES = { sz_er: ['二當家', '「水裡是我的路。」', '「帶血藥來的那個人……不是我們寨裡的。」'], sz_tou: ['頭目', '「前年大水，田沒了。誰給飯吃，跟誰。」', '「別下水。那東西餓了三天。」'] };
XX.on('enemyKilled', e => { const L = e && e.md && LINES[e.type]; if (!L) return; e.dive = null; e.stag = 0; e.stuckT = 0; e.szSink = 0; B.say(L[0], L[2], 4.6); });

XX.onReady(() => {
  MD.floor('shuizhai', 2, {
    warm: ['sz_er', 'sz_tou'],
    build(o) { B.props(o); },
    hazard: (x, z) => B.inGap(x, z), hazardH: .9,
    enter: reset, tick,
    fall: (T, why) => { if (why === 'dead') reset(); },
    bossUp: (e, G) => { const L = LINES[e.type]; if (!L) return; e.lineSaid = 1; B.say(L[0], L[1], 4.2); if (e.type === 'sz_er') { B.sfx('splash', e.x, e.z); B.splash(e.x, e.y, e.z, 1.4); } else B.sfx('roar', e.x, e.z, .7); },
    clear: (G, T) => {      // 打贏頭目：記住聚義台那盞燈，倒下或重開都從那裡接
      if (G.id !== 'tou') return; reset(); const l = T.F.lamps.find(q => q.id === 'cp3'), a = l && (l.stand || { x: l.x, z: l.z + 2.2 }); if (a) T.cp = { id: 'cp3', x: a.x, z: a.z, y: a.y, yaw: a.yaw || 0 };
      const p = XX.player; if (!p.dead) { p.hp = min(p.hpMax, p.hp + p.hpMax * .4); p.mp = p.mpMax; }
    }
  });
}, 'szBoss:men');
