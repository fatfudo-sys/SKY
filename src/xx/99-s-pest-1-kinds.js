// 99-s-pest-1-kinds.js — 田間變異蟲獸的打法：銅翅稻蝗、蝕月螟蛾、赤目禾雀、掘根田鼠、裂畦泥豬（住在哪裡、鬧蟲害的規則在 99-s-pest-2-infest.js）
//   · 招式都是 70-enemies 的普通招式（attacks 表），聯機由主持者照常廣播。招式之外的身段每幀由招式的進度推出來，鏡像也算得出同一個結果：
//       e.lift 離地的高度（公尺）　e.burrow 0..1 田鼠鑽進土裡的深度　e.arrive 剛出現的那一秒：飛落、跳出、破土
//   · 各有各的打法：稻蝗成群、先蹲後跳；螟蛾離得遠，灑慢粉；禾雀拉高再直線俯衝；田鼠鑽地、圓圈預警後破土；泥豬直衝，近身砸泥。
//   · 身體在 75-p-mob-pest-*.js（mobKit），缺了就借用現有的。掉落只用現成的東西。
//   API XX.pest { types, drops, flee(e), dust(e) }
(() => {
'use strict';
const XX = window.XX, ES = XX && XX.enemySys; if (!XX || !XX.game || !ES || !ES.net) return;
const N = ES.net, TL = XX.townLife, P = S.player, PL = XX.player, rnd = Math.random, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const st = (id, chance, stacks, dur) => ({ id, chance, stacks: stacks || 1, dur }), DEFS = (XX.mobKit && XX.mobKit.defs) || {}, body = (m, alt) => DEFS[m] ? m : alt;

const KINDS = {
  fd_huang: { name: '銅翅稻蝗', element: 'metal', hp: .55, atk: .6, def: 1.05, speed: 7.2, r: .42, h: .62, aggro: 12, reach: 1.5, stride: 2.4, model: body('pestlocust', 'fox'), pack: 4,
    attacks: [
      { id: 'snip', anim: 'bite', shape: 'cone', min: 0, max: 1.7, cd: 2.2, wind: .5, act: .16, rec: .5, mult: .85, r: 1.9, angle: 95, lunge: .6 },
      { id: 'leap', anim: 'dash', shape: 'dash', min: 2.8, max: 6.5, cd: 5, wind: .75, act: .34, rec: .7, mult: 1.1, len: 6, w: 1.3, kb: 1.5, w8: 1.3 }
    ] },
  fd_e: { name: '蝕月螟蛾', element: 'poison_yin', hp: .5, atk: .7, mdef: 1.25, speed: 5.6, r: .5, h: .75, aggro: 13, keep: [5, 8.5], reach: 1.5, stride: 1, model: body('pestmoth', 'moth'), pack: 2, fly: 1.2,
    attacks: [
      { id: 'scale', anim: 'cast', shape: 'shot', min: 2.5, max: 12, cd: 3.4, wind: .85, act: .25, rec: .6, mult: .7, speed: 8.5, style: 'orb', status: st('slow', .7, 1, 1.5), cast: true },
      { id: 'puff', anim: 'cast', shape: 'circle', at: 'self', min: 0, max: 2.6, cd: 7, wind: .95, act: .3, rec: .7, mult: .6, r: 2.8, status: st('slow', .8, 1, 1.5), cast: true, w8: 1.2 }
    ] },
  fd_que: { name: '赤目禾雀', element: 'fire', hp: .45, atk: .7, speed: 8.4, r: .4, h: .62, aggro: 14, reach: 1.5, stride: 2.2, model: body('pestfinch', 'crane'), pack: 3, fly: 1.5,
    attacks: [
      { id: 'peck', anim: 'bite', shape: 'line', min: 0, max: 1.9, cd: 2.4, wind: .5, act: .14, rec: .5, mult: .8, len: 2.4, w: .9, lunge: .6 },
      { id: 'dive', anim: 'dash', shape: 'dash', min: 3.5, max: 8.5, cd: 5.5, wind: .95, act: .34, rec: .9, mult: 1.15, len: 7.5, w: 1.3, w8: 1.6 }
    ] },
  fd_shu: { name: '掘根田鼠', element: 'earth', hp: .9, atk: .85, def: 1.1, speed: 6, r: .5, h: .62, aggro: 11, reach: 1.6, stride: 2.8, model: body('pestmole', 'boar'), pack: 2,
    attacks: [
      { id: 'gnaw', anim: 'bite', shape: 'cone', min: 0, max: 1.8, cd: 2.2, wind: .52, act: .16, rec: .5, mult: .85, r: 2.1, angle: 95, lunge: .7 },
      { id: 'burrow', anim: 'burrow', shape: 'self', min: 2, max: 10, cd: 9, wind: .7, act: .75, rec: .25, mult: 0, w8: 1.5, when: e => !e.rooted },
      { id: 'erupt', anim: 'slam', shape: 'circle', at: 'player', min: 0, max: -9, cd: 0, wind: .85, act: .3, rec: .8, mult: 1.2, r: 1.7, kb: 3, w8: 0, shake: .12 }      // 接在 burrow 後面，不會單獨挑中
    ] },
  fd_zhu: { name: '裂畦泥豬', element: 'earth', hp: 2.2, atk: 1.2, def: 1.45, speed: 5.4, r: .82, h: 1.35, aggro: 11, reach: 2.1, stride: 2.6, model: body('pestboar', 'boar'), sa: 1,
    attacks: [
      { id: 'gore', anim: 'bite', shape: 'cone', min: 0, max: 2.6, cd: 2.8, wind: .65, act: .18, rec: .65, mult: .9, r: 2.9, angle: 95, kb: 2, lunge: .8 },
      { id: 'charge', anim: 'dash', shape: 'dash', min: 3.5, max: 10, cd: 7, wind: 1.05, act: .44, rec: 1, mult: 1.25, len: 9, w: 2, kb: 5, w8: 1.4 },
      { id: 'mudslam', anim: 'slam', shape: 'circle', at: 'self', min: 0, max: 2.6, cd: 8, wind: 1, act: .3, rec: .9, mult: 1.1, r: 2.9, kb: 3, status: st('slow', .8, 1, 1.8), w8: 1.2, shake: .2 }
    ] }
};
for (const id in KINDS) { const t = KINDS[id]; t.id = id; t.pest = true; t.own = /^pest/.test(t.model); t.def = t.def || 1; t.mdef = t.mdef || 1; for (const a of t.attacks) { a.act = a.act || .2; if (a.w8 == null) a.w8 = 1; } ES.types[id] = t; }
const I_ERUPT = KINDS.fd_shu.attacks.findIndex(a => a.id === 'erupt');

// ---- 泥、灰、鱗粉 ----
const EARTH = [.30, .24, .17], MUD = [.42, .34, .25], HUSK = [.52, .53, .42], HUSK2 = [.40, .43, .36], SCALE = [.74, .77, .64];
const busy = () => typeof spawnPart !== 'function' || typeof parts !== 'undefined' && parts.length > 2200, near = (e, r) => { const dx = P.x - e.x, dz = P.z - e.z; return dx * dx + dz * dz < r * r; };
function clods(x, y, z, n, v, r) { if (busy()) return; for (let i = 0; i < n; i++) { const a = rnd() * TAU, s = v * (.4 + rnd() * .6); spawnPart(x + cos(a) * r * rnd(), y + .08, z + sin(a) * r * rnd(), cos(a) * s * .6, s * (.8 + rnd() * .7), sin(a) * s * .6, rnd() < .6 ? EARTH : MUD, .035 + rnd() * .06, 1, .7 + rnd() * .5, 4); } }
function puff(x, y, z, n, col, r, up) { if (busy()) return; for (let i = 0; i < n; i++) { const a = rnd() * TAU, q = r * rnd(); spawnPart(x + cos(a) * q, y + rnd() * up, z + sin(a) * q, cos(a) * .35, .15 + rnd() * .2, sin(a) * .35, col, .10 + rnd() * .13, 1, .8 + rnd() * .6, 3); } }
const dust = e => { puff(e.x, e.y + (e.lift || 0) + .1, e.z, 7, HUSK, e.r * 1.3, e.h); puff(e.x, e.y + (e.lift || 0), e.z, 4, HUSK2, e.r, e.h * .6); };      // 死去化成灰綠的穀殼粉

// ---- 每一隻的身段 ----
const go = (v, to, k) => v + clamp(to - v, -k, k), foe = e => (e.rep ? e.tgp : e.tg) || P, AIM = { x: 0, y: 0, z: 0, vx: 0, vz: 0, dead: false, id: null };
function flyTick(e, dt) {      // 螟蛾一直懸著；禾雀平時在田裡啄食，打起來才飛
  const a = e.cur, wu = e.state === 'windup', sk = e.state === 'strike', T = e.T, bob = .18 * sin(XX.time * 1.7 + e.seed * 9); let to;
  if (e.type === 'fd_e') to = T.fly + bob + (e.aggro ? .15 : 0); else to = e.aggro || e.fleeT ? T.fly + bob : e.state === 'wander' && e.seed > .35 || e.state === 'return' ? 1.1 + bob : 0;
  if (a && a.id === 'dive' && (wu || sk)) { e.lift = wu ? max(e.lift, T.fly) + (3.1 - max(e.lift, T.fly)) * min(1, dt * 5) : (e.lift0 || 3) * (1 - sst(0, .7, e.stT / (e.actDur || .3))) + .15; if (wu) e.lift0 = e.lift; }
  else if (a && a.id === 'peck' && (wu || sk)) e.lift = go(e.lift, .45, dt * 4); else e.lift = go(e.lift, to, dt * (e.lift < to ? 2.6 : 2.2) + (e.arrive > 0 ? dt * 3 : 0));
  if (e.type === 'fd_e' && sk && !e.landed) { e.landed = true; if (near(e, 45)) puff(e.x, e.y + e.lift, e.z, a && a.id === 'puff' ? 14 : 5, SCALE, a && a.id === 'puff' ? 1.6 : .5, .8); } else if (!sk) e.landed = false;
}
function surface(e) { e.invuln = 0; e.statusImmune = false; e.noLock = false; e.isUnder = false; }
function digTick(e, dt) {
  const a = e.cur, id = a ? a.id : '', f = foe(e); let to = 0;
  if (id === 'burrow') {
    if (e.state === 'windup') to = sst(.25, 1, e.stT / (e.windDur || 1));
    else if (e.state === 'strike') { to = 1; if (!e.rooted && !e.cc) { const dx = f.x - e.x, dz = f.z - e.z, d = hyp(dx, dz), sp = min(8.5 * dt, max(0, d - .6)); if (sp > 0) { const nx = e.x + dx / d * sp, nz = e.z + dz / d * sp; if (N.canStand(e.T, nx, nz, null)) { e.x = nx; e.z = nz; e.yaw = Math.atan2(dx, dz); N.settle(e); } } } }
    else if (e.state === 'recover') { to = 1; if (!e.rep) { const ok = f === P ? !PL.dead : !f.dead, there = ok && hyp(f.x - e.x, f.z - e.z) < 6 && N.canStand(e.T, f.x, f.z, null), t0 = e.tg; if (there) N.attack(e, I_ERUPT, false, f); else { AIM.x = e.x; AIM.y = e.y; AIM.z = e.z; e.tg = AIM; try { N.attack(e, I_ERUPT, false, AIM); } finally { e.tg = t0; } } } }
  } else if (id === 'erupt') {
    if (e.state === 'windup') { to = 1; const k = sst(0, .5, e.stT / (e.windDur || 1)); e.x = e.sx + (e.ax - e.sx) * k; e.z = e.sz + (e.az - e.sz) * k; N.settle(e); e.landed = false; }
    else if (e.state === 'strike' && !e.landed) { e.landed = true; clods(e.x, e.y, e.z, 12, 5, .9); puff(e.x, e.y, e.z, 4, MUD, 1, .5); }
  }
  if (e.fleeT) to = 1;
  if (e.underT > 2 && !e.fleeT) { if (id === 'burrow' || id === 'erupt') { N.cancel(e); e.state = e.aggro ? 'chase' : 'idle'; e.stT = 0; } to = 0; }      // 無論出了什麼差錯，都會浮出來
  if (e.arrive > 0) to = max(to, sst(.15, .8, e.arrive)); e.burrow = to > e.burrow ? min(to, e.burrow + dt * 5) : max(to, e.burrow - 5 * dt); if (id === 'erupt' && e.state === 'strike') { surface(e); e.burrow = 0; }
  if (e.burrow > .92 && !(e.arrive > 0)) { if (!e.isUnder) clods(e.x, e.y, e.z, 5, 3, .6); e.isUnder = true; e.invuln = 1; e.statusImmune = true; e.noLock = true; e.underT += dt; } else { if (e.isUnder && !e.fleeT) surface(e); if (e.burrow < .3) e.underT = 0; }
  if (e.burrow > .1 && near(e, 45) && (e.puffT -= dt) <= 0) { e.puffT = .11; clods(e.x, e.y, e.z, 2, 2, .35); }
}
// 土堆跟著地底下的田鼠走
function digDraw(e, A, K) { const b = e.burrow; if (!(b > .12)) return; const s = e.sc * sst(.1, .7, b) * .62, t = XX.time * 9; K.T(e.x, e.y, e.z); K.RY(e.yaw); for (let i = 0; i < 5; i++) { const u = i / 4, w = (.55 - u * .32) * s, h = (.25 - u * .15 + .03 * sin(t + i * 1.7)) * s, x = sin(i * 2.3 + t * .1) * .09 * s, z = (.3 - u * 1.6) * s; K.at(K.SPH, x, 0, z, w, h, w * .95, i & 1 ? EARTH : MUD); K.atR(K.BOX, x + (i & 1 ? .5 : -.5) * w, h * .5, z + w * .2, i * 1.3, i * .9, .5, .14 * s, .1 * s, .12 * s, i & 1 ? MUD : EARTH); } }
KINDS.fd_shu.extra = digDraw;
function hopTick(e, dt) { e.lift = e.arrive > 0 ? 2.4 * sst(0, 1, e.arrive) * (1 - .3 * e.arrive) : go(e.lift, 0, dt * 5); }
function boarTick(e) { const a = e.cur, sk = e.state === 'strike'; if (sk && a && a.id === 'mudslam') { if (!e.landed) { e.landed = true; if (near(e, 45)) { clods(e.x + sin(e.yaw) * e.r, e.y, e.z + cos(e.yaw) * e.r, 20, 6, 1.4); puff(e.x, e.y, e.z, 6, MUD, 2, .5); } } } else e.landed = false; }
const TICK = { fd_huang: hopTick, fd_e: flyTick, fd_que: flyTick, fd_shu: digTick, fd_zhu: boarTick }, MY = [];

// 潰散：會飛的飛走，會鑽的鑽走，其餘的跑開，一會兒就不見了；沒有獎勵
function flee(e) { if (!e || !e.alive || e.rep || e.fleeT) return; N.cancel(e); const dx = e.x - P.x, dz = e.z - P.z, d = hyp(dx, dz) || 1; e.fleeT = .001; e.passive = true; e.aggro = false; e.noAggroT = 99; e.invuln = 1; e.noDrop = true; e.noLock = true; e.hx = e.x + dx / d * 30; e.hz = e.z + dz / d * 30; e.state = 'return'; e.stT = 0; }
XX.on('enemySpawn', e => {
  if (!e || !e.T || !e.T.pest) return; e.lift = 0; e.burrow = 0; e.underT = 0; e.isUnder = false; e.noLock = false; e.airUp = 0; e.puffT = 0; e.landed = false; e.fleeT = 0; e.noJoin = false; e.y0 = null; e.stepY = 0; e.arrive = 1; if (e.T.fly) e.lift = 6.5; if (e.type === 'fd_shu') e.burrow = 1;
  if (!XX.pest.arrive) { e.arrive = 0; e.burrow = 0; e.lift = e.type === 'fd_e' ? e.T.fly : 0; }
  MY.push(e);
});
XX.reg('tick', function pestTick(dt) {
  if (XX.state !== 'play' && XX.state !== 'dead' || !(dt > 0) || !MY.length) return;
  for (let i = MY.length - 1; i >= 0; i--) {
    const e = MY[i]; if (!e.alive) { MY.splice(i, 1); if (e.state === 'dead' && e.deadT != null) { if (near(e, 60)) dust(e); if (XX.pest.onFall) XX.pest.onFall(e); } continue; } if (e.state === 'dead') continue;
    if (e.arrive > 0) { e.arrive = max(0, e.arrive - dt / (e.T.fly ? 1.6 : .75)); if (e.type === 'fd_zhu') e.arrive = 0; }
    if (e.fleeT) { e.fleeT += dt; if (e.T.fly) e.lift = min(9, e.lift + dt * 4.5); else if (e.type !== 'fd_shu') e.lift = max(0, e.lift); if (e.fleeT > 2.4 || e.state !== 'return') { dust(e); ES.remove(e); continue; } if (e.T.fly) { e.airUp = e.lift; continue; } }
    if (e.y0 != null) { const d = e.y0 - e.y; if (Math.abs(d) > .22 && Math.abs(d) < 5) e.stepY = clamp(e.stepY + d, -3.2, 3.2); }      // 田坎一階一公尺半：腳下忽然高低，身子跳過去，不是瞬間換位置
    e.y0 = e.y; if (e.stepY) { const k = Math.exp(-dt * 9); e.stepY = Math.abs(e.stepY) < .02 ? 0 : e.stepY * k; }
    TICK[e.type](e, dt); if (e.T.own) e.airUp = e.lift + e.stepY * (e.stepY < 0 ? .75 : 1); else e.air = e.lift - e.burrow * (e.h + .3);
    if (e.noLock && !e.fleeT && XX.target && XX.target() === e) XX.lockOff();
  }
}, 'pestTick');

// ---- 掉落：都是現成的東西 ----
const DROPS = { fd_huang: [['fert_spirit', .15], ['crop_rice', .20]], fd_e: [['tr_01', .20], ['spiderSilk', .10]], fd_que: [['seed_rice', .35], ['tr_01', .10]], fd_shu: [['herb', .35], ['tr_01', .15]], fd_zhu: [['boarHide', .6], ['crop_rice', .5], ['fert_spirit', .3]] };
XX.on('enemyKilled', e => {
  try { const D = e && DROPS[e.type]; if (!D || e.summon || e.noDrop || !TL || !TL.give) return; let up = 1.2; for (const d of D) { if (rnd() >= min(1, d[1] * (e.rank >= 3 ? 1.6 : 1)) || !TL.give(d[0], 1, XX.stars ? XX.stars.drop(e) : 0)) continue; XX.ui.floatText(e.x, e.y + e.h * .6 + up, e.z, TL.iname(d[0]), '#cfe8c0', .85); up += .45; } } catch (er) { XX.logErr('pest.drop', er); }
});
XX.pest = { types: KINDS, drops: DROPS, flee, dust, list: MY, onFall: null, arrive: true };      // arrive：false = 不演飛落、破土（拍照、測試用）
})();
