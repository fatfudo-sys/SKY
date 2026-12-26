// 99-qz-beasts.js — 青州四種新獸的打法：玄鐵礦猿（黑風礦場）、霧隱鶴、負碑老龜（鏡湖）、百足墨蚣（白骨洞）
//   · 招式都是 70-enemies 的普通招式（attacks 表），所以聯機時由主持者照常廣播，別人的電腦照樣演出、各自判定（93-netmob）。
//     這裡只補上招式之外的「身段」，每幀由招式的進度推出來，鏡像（e.rep）也算得出同一個結果：
//       e.lift    鶴離地的高度（公尺）        e.mist   0..1 霧隱（70 畫得半散）
//       e.burrow  0..1 蚣鑽入土中的深度        e.guard  0..1 龜縮殼守勢
//   · 蚣：burrow（鑽地、土堆跟著目標走）接 erupt（圓圈預警後破土）。全身入土時 invuln＋noLock，最長 UNDER 秒，到時一定浮出。
//   · 龜：guard 期間正面減傷並反震；從背後（偏離面向 BACK 度以上）打中則加傷、破勢、踉蹌。
//   · 掉落：舊鐵料／烏金玄鐵錠、霧隱鶴羽、劇毒蜈蚣千足囊、負碑龜甲。身體（模型）由 mobKit 的 ape / crane / centipede / turtle 提供，缺了就借用現有的。
//   Hooks in 70-enemies ([beasts]): a.when, T.extra, T.rankBoost, e.mist, e.noLock, e.airUp, net.canStand; in 60-combat: e.takeHit, e.noLock.
//   API XX.qzBeasts { tune, drops, under(e), behind(e, x, z), breakGuard(e) }
(() => {
  'use strict';
  const XX = window.XX;
  if (!XX || !XX.game) return;
  const ES = XX.enemySys, C = XX.combat, TL = XX.townLife, P = S.player, PL = XX.player;
  if (!ES || !ES.net || !C) { XX.logErr && XX.logErr('qzBeasts', new Error('enemySys / combat missing — 青州新獸 disabled')); return; }
  const N = ES.net, rnd = Math.random, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const TU = {
    lift: 3.8,                       // m, top of the crane's climb
    mistT: 6, mistLock: 9,           // s of mist; beyond this distance (m) a misted crane cannot be locked
    under: 3, digSpeed: 7.5,         // s: the longest the centipede may stay under; m/s below ground
    back: 110,                       // degrees off the turtle's facing from which a hit counts as "from behind"
    front: .2, dot: .5, backMul: 1.6, stagger: 1.9,      // damage through the shell from the front, of poison and burns, from behind; s it reels
    reflect: .15, reflectMax: .035, reflectEvery: .35    // share thrown back, at most this share of the player's 氣血, at most this often (s)
  };
  const st = (id, chance, stacks, dur) => ({ id, chance, stacks: stacks || 1, dur });
  const float = (e, t, c, s) => { try { XX.ui.floatText(e.x, e.y + e.h + .55, e.z, t, c, s || 1); } catch (er) { /* hud */ } };

  // ---------------------------------------------------------------------------------------------
  // 1. types
  // ---------------------------------------------------------------------------------------------
  const DEFS = (XX.mobKit && XX.mobKit.defs) || {}, body = (m, alt) => (DEFS[m] ? m : alt);
  const BEASTS = {
    qz_ore_ape: {
      name: '玄鐵礦猿', element: 'earth', hp: 1.35, atk: 1.1, def: 1.5, mdef: .95, speed: 4.5, r: .85, h: 1.9, aggro: 14, reach: 2.4, stride: 1.8, model: body('ape', 'tiger'), sa: 1,
      attacks: [
        { id: 'backhand', anim: 'sweep', shape: 'cone', min: 0, max: 3.2, cd: 2.5, wind: .55, rec: .55, mult: .95, r: 3.5, angle: 125, kb: 3, lunge: .8 },
        { id: 'groundSlam', anim: 'slam', shape: 'circle', at: 'self', min: 0, max: 3.8, cd: 7, wind: 1.05, rec: .95, mult: 1.3, r: 4.6, kb: 7, shake: .4, w8: 1.3 },
        { id: 'rockThrow', anim: 'cast', shape: 'circle', at: 'player', min: 6, max: 17, cd: 6, wind: 1.15, fly: .65, rec: .9, mult: 1.1, r: 2.7, kb: 3, w8: 1.2 }
      ]
    },
    qz_mist_crane: {
      name: '霧隱鶴', element: 'water', hp: .8, atk: 1, mdef: 1.2, speed: 7, r: .5, h: 1.75, aggro: 16, reach: 2.1, stride: 2, model: body('crane', 'deer'),
      attacks: [
        { id: 'stab', anim: 'bite', shape: 'line', min: 0, max: 2.6, cd: 2, wind: .45, act: .15, rec: .45, mult: .9, len: 3.3, w: 1.1, lunge: .8 },
        { id: 'buffet', anim: 'sweep', shape: 'cone', min: 0, max: 4, cd: 7.5, wind: .85, rec: .6, mult: .7, r: 5, angle: 110, kb: 5, status: st('slow', 1, 1, 2.6) },
        { id: 'dive', anim: 'dash', shape: 'dash', min: 5, max: 14, cd: 7.5, wind: 1.3, act: .42, rec: .8, mult: 1.35, len: 14, w: 2, kb: 3, w8: 1.6 },
        { id: 'mist', anim: 'cast', shape: 'self', min: 3, max: 16, cd: 16, wind: .9, rec: .3, mult: 0, cast: true, when: e => !(e.mistT > N.now()) }
      ]
    },
    qz_ink_centipede: {
      name: '百足墨蚣', element: 'poison_yin', hp: 1.05, atk: 1.02, def: 1.3, speed: 5.3, r: .7, h: .9, aggro: 13, reach: 2.2, stride: 2.4, model: body('centipede', 'spider'),
      attacks: [
        { id: 'bite', anim: 'bite', shape: 'cone', min: 0, max: 2.7, cd: 2.1, wind: .5, act: .18, rec: .5, mult: .75, r: 3, angle: 95, status: st('poison', .85, 2), lunge: 1 },
        { id: 'spit', anim: 'cast', shape: 'shot', min: 4, max: 13, cd: 5.5, wind: .75, rec: .6, mult: .65, speed: 13, style: 'orb', status: st('poison', .9, 1), cast: true },
        { id: 'burrow', anim: 'burrow', shape: 'self', min: 2.2, max: 14, cd: 13, wind: .9, act: 1.25, rec: .7, mult: 0, w8: 1.5, when: e => !e.rooted },
        { id: 'erupt', anim: 'slam', shape: 'circle', at: 'player', min: 0, max: -9, cd: 0, wind: 1.1, act: .35, rec: .85, mult: 1.35, r: 3, kb: 4, status: st('poison', 1, 1), w8: 0, shake: .25 }      // never picked: it follows burrow
      ]
    },
    qz_stele_turtle: {
      name: '負碑老龜', element: 'earth', hp: 1.9, atk: 1.15, def: 1.9, mdef: 1.4, speed: 1.9, r: 1.5, h: 2.2, aggro: 11, reach: 3.2, stride: 1, model: body('turtle', 'toad'), elite: true, sa: 2, rankBoost: 1.2,
      attacks: [
        { id: 'bodySlam', anim: 'slam', shape: 'circle', at: 'self', min: 0, max: 4, cd: 4.5, wind: 1.05, act: .25, rec: .8, mult: 1.15, r: 4.6, kb: 5, shake: .4 },
        { id: 'shunt', anim: 'dash', shape: 'dash', min: 3.5, max: 8, cd: 6.5, wind: 1, act: .38, rec: .9, mult: 1.2, len: 7, w: 3.2, kb: 6 },
        { id: 'stelePulse', anim: 'cast', shape: 'circle', at: 'self', min: 0, max: 8, cd: 12, wind: 1.5, rec: .9, mult: 1, r: 7.5, status: st('slow', .8, 1, 2.5) },
        { id: 'guard', anim: 'guard', shape: 'self', min: 0, max: 9, cd: 14, wind: .55, act: 3.5, rec: .6, mult: 0, w8: 2, when: e => e.hp < e.hpMax * .92 }
      ]
    }
  };
  for (const id in BEASTS) {
    const t = BEASTS[id]; t.id = id; t.qz = true; t.beast = true; t.def = t.def || 1; t.mdef = t.mdef || 1;
    for (const a of t.attacks) { a.act = a.act || .2; if (a.w8 == null) a.w8 = 1; }
    ES.types[id] = t;
  }
  const idx = (t, id) => BEASTS[t].attacks.findIndex(a => a.id === id), I_ERUPT = idx('qz_ink_centipede', 'erupt');
  // a body of its own reads lift / burrow / guard itself; a borrowed one is simply moved up and down
  const own = t => !/^(tiger|deer|spider|toad)$/.test(t.model);

  // ---- where they live: mixed into the populations of 99-qingzhou.js, caps unchanged ----
  const ZP = ES.zonePop || {};
  const mix = (z, type, w, cap) => { const p = ZP[z]; if (!p || p.mix.some(m => m[0] === type)) return; p.mix.push([type, w]); (p.maxOf || (p.maxOf = {}))[type] = cap; };
  mix('qz_mine', 'qz_ore_ape', 2, 3);
  mix('qz_lake', 'qz_mist_crane', 2.5, 3); mix('qz_lake', 'qz_stele_turtle', .8, 2);
  mix('qz_bone_cave', 'qz_ink_centipede', 2, 3);

  // ---------------------------------------------------------------------------------------------
  // 2. pieces
  // ---------------------------------------------------------------------------------------------
  const EARTH = [.36, .30, .23], DUST = [.50, .44, .36], MIST = [.80, .88, .92], ROCK = [.44, .42, .40], ROCK2 = [.52, .46, .40];
  const near = (e, r) => { const dx = P.x - e.x, dz = P.z - e.z; return dx * dx + dz * dz < r * r; };
  const busy = () => typeof parts !== 'undefined' && parts.length > 2200;
  function clods(x, y, z, n, v, r) { if (typeof spawnPart !== 'function' || busy()) return; for (let i = 0; i < n; i++) { const a = rnd() * TAU, s = v * (.4 + rnd() * .6); spawnPart(x + cos(a) * r * rnd(), y + .12, z + sin(a) * r * rnd(), cos(a) * s * .6, s * (.8 + rnd() * .7), sin(a) * s * .6, rnd() < .6 ? EARTH : DUST, .05 + rnd() * .09, 1, .9 + rnd() * .7, 4); } }
  function puff(x, y, z, n, col, r, up) { if (typeof spawnPart !== 'function' || busy()) return; for (let i = 0; i < n; i++) { const a = rnd() * TAU, q = r * rnd(); spawnPart(x + cos(a) * q, y + rnd() * up, z + sin(a) * q, cos(a) * .3, .12, sin(a) * .3, col, .16 + rnd() * .16, 1, .8 + rnd() * .5, 3); } }
  function fog(x, y, z, n) { if (typeof spawnPart !== 'function' || busy()) return; for (let i = 0; i < n; i++) { const a = rnd() * TAU, q = .3 + rnd() * .9; spawnPart(x + cos(a) * q, y + .1 + rnd() * 1.6, z + sin(a) * q, -sin(a) * .5, .1, cos(a) * .5, MIST, .34 + rnd() * .34, 1, .9 + rnd() * .6, 3); } }
  // whom this creature is after, on whichever computer
  const foe = e => (e.rep ? e.tgp : e.tg) || P;
  const AIM = { x: 0, y: 0, z: 0, vx: 0, vz: 0, dead: false, id: null };

  // ---- 玄鐵礦猿: the rock leaves the hand at the strike and lands when the circle closes (a.fly later) ----
  function apeTick(e) {
    const a = e.cur; if (!a || a.id !== 'rockThrow' || e.state === 'windup') { e.landed = false; e.rockT = -9; return; }
    if (e.rockT < 0) e.rockT = N.now();
    if (!e.landed && N.now() - e.rockT >= a.fly) { e.landed = true; const y = hAt(e.ax, e.az); clods(e.ax, y, e.az, 12, 5, 1.2); puff(e.ax, y, e.az, 5, DUST, 1.6, .5); }
  }
  function apeDraw(e, A, K) {
    const a = e.cur, wu = e.state === 'windup'; if (!a || a.id !== 'rockThrow' || e.landed || (wu ? e.T.own : e.rockT < 0)) return;      // the ape's own body holds its rock by itself
    const p = wu ? clamp(e.stT / (e.windDur || 1), 0, 1) : 1; if (p < .12) return;
    const s = e.sc, hx = e.x + sin(e.yaw) * .35 * s, hy = e.y + e.h * 1.08 + .25 * s, hz = e.z + cos(e.yaw) * .35 * s, q = wu ? 0 : clamp((N.now() - e.rockT) / a.fly, 0, 1), k = sst(.12, .34, p);
    const x = hx + (e.ax - hx) * q, z = hz + (e.az - hz) * q, gy = q > 0 ? hAt(e.ax, e.az) : 0, up = q > 0 ? 0 : (1 - k) * -1.1 * s;
    const y = q > 0 ? hy + (gy + .3 - hy) * q + sin(q * PI) * (1.6 + .16 * hyp(e.ax - hx, e.az - hz)) : hy + up, r = .33 * s * (.5 + .5 * k);
    K.T(x, y, z); K.RY(e.seed * 6 + q * 7); K.RX(q * 9);
    K.atR(K.BOX, 0, 0, 0, .5, .3, .2, r * 1.25, r * 1.05, r * 1.15, ROCK); K.atR(K.BOX, r * .12, r * .1, -r * .1, 1.2, .9, .6, r * 1.2, r * .95, r * 1.1, ROCK2); K.atR(K.BOX, -r * .15, -r * .12, r * .12, .2, 1.9, 1.1, r * 1.1, r * 1.05, r * 1.05, ROCK);
  }

  // ---- 霧隱鶴 ----
  function craneTick(e, dt) {
    const a = e.cur, tm = N.now(), wu = e.state === 'windup', sk = e.state === 'strike';
    if (a && a.id === 'dive' && (wu || sk)) e.lift = wu ? TU.lift * sst(.04, .62, e.stT / (e.windDur || 1)) : TU.lift * (1 - sst(.05, .8, e.stT / (e.actDur || .4)));
    else if (e.lift > 0) e.lift = max(0, e.lift - 7 * dt);
    if (sk && a && a.id === 'mist' && !(e.mistT > tm)) { e.mistT = tm + TU.mistT; fog(e.x, e.y, e.z, 14); }
    // it thickens out of a fight's reach and tears open as soon as the bird winds up a blow
    const on = e.mistT > tm && e.aggro, want = !on ? 0 : (wu || sk) && a && a.id !== 'mist' ? .2 : 1;
    e.mist += clamp(want - e.mist, -3.2 * dt, 1.6 * dt);
    const far = !near(e, TU.mistLock); e.noLock = e.mist > .55 && far;
    if ((e.mist > .15 || (wu && a && a.id === 'mist')) && near(e, 45) && (e.puffT -= dt) <= 0) { e.puffT = .08; fog(e.x, e.y + e.lift, e.z, 2); }
    if (wu && a && a.id === 'dive' && near(e, 45) && (e.puffT -= dt) <= 0) { e.puffT = .16; puff(e.x, e.y + .1, e.z, 1, MIST, .8, .2); }
  }

  // ---- 百足墨蚣 ----
  function surface(e) { e.burrow = min(e.burrow, .9); e.invuln = 0; e.statusImmune = false; e.noLock = false; e.isUnder = false; }
  function digTick(e, dt) {
    const a = e.cur, id = a ? a.id : '', f = foe(e); let to = 0;
    if (id === 'burrow') {
      if (e.state === 'windup') to = sst(.2, 1, e.stT / (e.windDur || 1));
      else if (e.state === 'strike') {
        to = 1;
        if (!e.rooted && !e.cc) {
          const dx = f.x - e.x, dz = f.z - e.z, d = hyp(dx, dz), sp = min(TU.digSpeed * dt, max(0, d - .8));
          if (sp > 0) { const nx = e.x + dx / d * sp, nz = e.z + dz / d * sp; if (N.canStand(e.T, nx, nz, null)) { e.x = nx; e.z = nz; e.yaw = Math.atan2(dx, dz); try { XX.collide && XX.collide(e, e.r * .8); } catch (er) { /* solid */ } N.settle(e); } }
        }
      } else if (e.state === 'recover') {                    // under and in place: the owner calls the eruption; a mirror waits here for its message
        to = 1;
        if (!e.rep) {
          const ok = f === P ? !PL.dead : !f.dead, there = ok && hyp(f.x - e.x, f.z - e.z) < 9 && N.canStand(e.T, f.x, f.z, null), t0 = e.tg;
          if (there) N.attack(e, I_ERUPT, false, f);
          else { AIM.x = e.x; AIM.y = e.y; AIM.z = e.z; e.tg = AIM; try { N.attack(e, I_ERUPT, false, AIM); } finally { e.tg = t0; } }      // out of reach: it comes up where it is
        }
      }
    } else if (id === 'erupt') {
      if (e.state === 'windup') { to = 1; const k = sst(0, .5, e.stT / (e.windDur || 1)); e.x = e.sx + (e.ax - e.sx) * k; e.z = e.sz + (e.az - e.sz) * k; N.settle(e); }
      else if (e.state === 'strike') to = 0;
      if (e.state === 'strike' && !e.landed) { e.landed = true; clods(e.x, e.y, e.z, 18, 7, 1.6); puff(e.x, e.y, e.z, 7, DUST, 2, .8); }
      else if (e.state === 'windup') e.landed = false;
    }
    if (e.underT > TU.under) { if (id === 'burrow' || id === 'erupt') { N.cancel(e); e.state = e.aggro ? 'chase' : 'idle'; e.stT = 0; } to = 0; }      // whatever went wrong, it comes up
    e.burrow = to > e.burrow ? to : max(to, e.burrow - 4.5 * dt);
    if (id === 'erupt' && e.state === 'strike') surface(e);
    if (e.burrow > .92) { if (!e.isUnder) clods(e.x, e.y, e.z, 8, 4, 1); e.isUnder = true; e.invuln = 1; e.statusImmune = true; e.noLock = true; e.underT += dt; }
    else { if (e.isUnder) surface(e); if (e.burrow < .3) e.underT = 0; }
    if (e.burrow > .1 && near(e, 50) && (e.puffT -= dt) <= 0) { e.puffT = .1; clods(e.x, e.y, e.z, 2, 2.2, .5); puff(e.x, e.y, e.z, 1, DUST, .5, .15); }
  }
  // the moving mound: loose earth over the back of what crawls below
  function digDraw(e, A, K) {
    const b = e.burrow; if (!(b > .12)) return; const s = e.sc * sst(.1, .7, b), t = XX.time * 9;
    K.T(e.x, e.y, e.z); K.RY(e.yaw);
    for (let i = 0; i < 6; i++) {
      const u = i / 5, w = (.60 - u * .34) * s, h = (.27 - u * .16 + .03 * sin(t + i * 1.7)) * s, x = sin(i * 2.3 + t * .1) * .09 * s, z = (.35 - u * 1.9) * s;
      K.at(K.SPH, x, 0, z, w, h, w * .95, i & 1 ? EARTH : ROCK2);
      K.atR(K.BOX, x + (i & 1 ? .5 : -.5) * w, h * .5, z + w * .2, i * 1.3, i * .9, .5, .15 * s, .1 * s, .13 * s, i & 1 ? ROCK2 : EARTH);
    }
  }

  // ---- 負碑老龜 ----
  let SV = null; const sv = () => { if (!SV) { let v = null; try { v = XX.save.get('qzBeasts', null); } catch (er) { v = null; } SV = v && typeof v === 'object' ? v : {}; } return SV; };
  XX.on('saveModeChanged', () => { SV = null; });
  function hint(e) {
    if (sv().guardHint || !near(e, 16)) return; SV.guardHint = 1; try { XX.save.set('qzBeasts', SV); } catch (er) { /* storage */ }
    float(e, '繞到背後', '#ffe28a', 1.4); try { XX.ui.toast('老龜縮進殼裡了，正面打不動還會震手。繞到背後！'); } catch (er) { /* hud */ }
  }
  function behind(e, x, z) { const dx = x - e.x, dz = z - e.z, d = hyp(dx, dz); return d > .05 && (dx * sin(e.yaw) + dz * cos(e.yaw)) / d < cos(TU.back * PI / 180); }
  function breakGuard(e) {
    if (!e.cur || e.cur.id !== 'guard') return false;
    if (e.rep) C.applyStatus(e, 'stun', 1);                     // [mp] its owner hears of it as a stun, which ends the guard there
    N.cancel(e); e.state = 'recover'; e.stT = 0; e.recDur = TU.stagger; e.cdG = N.now() + TU.stagger + .3;
    float(e, '破勢', '#ffd24a', 1.35);
    try { XX.fx.burst(e.x, e.y + 1.2, e.z, 2.6, 'earth', 1); } catch (er) { /* fx */ }
    return true;
  }
  function turtleHit(dmg, o) {                                  // this = the turtle; called by 60-combat before the blow counts
    const e = this; if (!(e.guard > .5) || !e.cur || e.cur.id !== 'guard') return dmg;
    if (o && o.dot) return dmg * TU.dot;
    const al = !!o && o.slot === 'ally' && o.x != null;           // a companion's blow is judged by where the companion stands, and never shakes the player's hands
    if (behind(e, al ? o.x : P.x, al ? o.z : P.z)) { breakGuard(e); return dmg * TU.backMul; }
    const tm = N.now();
    if (!al && !(tm - e.refT < TU.reflectEvery)) {
      e.refT = tm; const back = min(dmg * TU.reflect, (PL.hpMax || 100) * TU.reflectMax);
      float(e, '反震', '#d8c49a', .95);
      try { XX.fx.hitFlash(e.x + sin(e.yaw) * e.r, e.y + e.h * .5, e.z + cos(e.yaw) * e.r, 'earth', .8); } catch (er) { /* fx */ }
      if (back >= 1) C.damagePlayer(back, { element: 'earth', from: e, raw: true, noDodge: true });
    }
    return dmg * TU.front;
  }
  function turtleTick(e, dt) {
    const a = e.cur, g = a && a.id === 'guard'; let to = 0;
    if (g && e.state === 'windup') { to = sst(0, 1, e.stT / (e.windDur || 1)); if (to > .3) hint(e); } else if (g && e.state === 'strike') to = 1;
    if (e.wasG && !g && !e.rep && XX.netmob && XX.netmob.cancel) { try { XX.netmob.cancel(e); } catch (er) { /* net */ } }      // broken early: everybody's copy opens up
    e.wasG = !!(g && e.state === 'strike' && e.stT < e.actDur - .1);
    e.guard += clamp(to - e.guard, -5 * dt, 5 * dt);
    if (a && a.id === 'stelePulse' && e.state === 'strike') { if (!e.landed) { e.landed = true; try { XX.fx.ring({ x: e.x, y: e.y + .15, z: e.z, r: a.r * e.sc, element: 'earth', dur: .55 }); XX.fx.ring({ x: e.x, y: e.y + .15, z: e.z, r: a.r * e.sc * .6, element: 'metal', dur: .45 }); } catch (er) { /* fx */ } } } else e.landed = false;
  }

  const TICK = { qz_ore_ape: apeTick, qz_mist_crane: craneTick, qz_ink_centipede: digTick, qz_stele_turtle: turtleTick };
  BEASTS.qz_ore_ape.extra = apeDraw; BEASTS.qz_ink_centipede.extra = digDraw;
  for (const id in BEASTS) BEASTS[id].own = own(BEASTS[id]);

  XX.on('enemySpawn', e => {
    if (!e || !e.T || !e.T.beast) return;
    e.lift = 0; e.mist = 0; e.mistT = 0; e.burrow = 0; e.guard = 0; e.underT = 0; e.isUnder = false; e.noLock = false; e.rockT = -9; e.landed = false; e.puffT = 0; e.refT = -9; e.relock = 0; e.airUp = 0; e.wasG = false;
    if (e.type === 'qz_stele_turtle') e.takeHit = turtleHit;
  });
  XX.on('enemyHit', (e, dealt) => { if (e && e.mistT > 0 && dealt > 0) e.mistT = min(e.mistT, N.now() + .25); });      // a blow that lands tears the mist

  XX.reg('tick', function qzBeastsTick(dt) {
    if ((XX.state !== 'play' && XX.state !== 'dead') || !(dt > 0)) return;
    const L = ES.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const e = L[i], f = e && TICK[e.type]; if (!f || !e.alive || e.state === 'dead') continue;
      f(e, dt);
      if (e.T.own) e.airUp = e.lift; else if (e.lift > 0 || e.burrow > 0 || e.sunk) { e.air = e.lift - e.burrow * (e.h + .3); e.sunk = e.air !== 0; }
      if (e.noLock && XX.target && XX.target() === e) { e.relock = XX.isHardLock() ? N.now() + 5 : 0; XX.lockOff(); }
      else if (e.relock && !e.noLock) { if (N.now() < e.relock && !XX.isHardLock() && near(e, 24)) XX.lockOn(e); e.relock = 0; }      // back in sight: a manual lock is taken up again
    }
  }, 'qzBeastsTick');

  // ---------------------------------------------------------------------------------------------
  // 3. drops
  // ---------------------------------------------------------------------------------------------
  const ITEMS = {
    craneFeather: { name: '霧隱鶴羽', kind: 'mat', sell: 32, desc: '霧隱鶴的長翎，入手微涼，日光下像蒙著一層薄霧。可入輕身丹，也可襯靴底' },
    turtlePlate: { name: '負碑龜甲', kind: 'mat', sell: 60, desc: '負碑老龜脫落的背甲，紋路裡嵌著殘缺的碑文。可入鎮岳丹，也可刻成護爐符' }
  };
  if (TL && TL.items) for (const k in ITEMS) if (!TL.items[k]) TL.items[k] = ITEMS[k];
  const DROPS = { qz_ore_ape: [['oldIron', .5], ['tr_18', .22]], qz_mist_crane: [['craneFeather', .45]], qz_ink_centipede: [['tr_34', .4]], qz_stele_turtle: [['turtlePlate', .8]] };
  XX.on('enemyKilled', e => {
    try {
      const D = e && DROPS[e.type]; if (!D || e.summon || e.noDrop || !TL || !TL.give) return; let up = 1.35;
      for (const d of D) { if (rnd() >= min(1, d[1] * (e.rank >= 3 && e.type !== 'qz_stele_turtle' ? 1.6 : 1))) continue; if (!TL.give(d[0], 1, XX.stars ? XX.stars.drop(e) : 0)) continue; XX.ui.floatText(e.x, e.y + e.h * .6 + up, e.z, TL.iname(d[0]), '#cfe8c0', .85); up += .45; }
    } catch (er) { XX.logErr('qzBeasts.drop', er); }
  });

  XX.qzBeasts = { rock: { tick: apeTick, draw: apeDraw }, tune: TU, drops: DROPS, types: BEASTS, behind, breakGuard, under: e => !!e.isUnder };
})();
