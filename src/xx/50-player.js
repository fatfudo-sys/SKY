// 50-player.js — 操作手感、相機、角色外觀（白／淡紫／粉）、靈氣特效、技能動作銜接、打坐、互動提示。
// Public API: XX.playerFx, XX.cam (see docs/modules/player.md). Everything here is run-time only: no engine edits.

const XX = window.XX;
const P = S.player, cam = S.cam, PL = XX.player;
const clamp = XX.clamp, lerp = XX.lerp, damp = XX.damp, angDiff = XX.angDiff;
const PI = Math.PI, TAU = PI * 2;
const safeCall = (label, fn) => { try { return fn(); } catch (e) { XX.logErr('player.' + label, e); } };

// =====================================================================================================
// 0. tunables / settings
// =====================================================================================================
const T = {
  // locomotion (written into the engine MOVE table at load)
  walk: 4.4, run: 8.2, fly: 12, flyRun: 21, dodgeV0: 3.5, dodgeV1: 13.5, dodgeCd: .55, djK: .95,
  accelAssist: 9,        // extra ground acceleration (1/s) on top of the engine's 9
  brake: 7,              // extra ground deceleration when there is no input
  airAssist: 1.6,        // extra air control
  turnAssist: 9,         // extra facing turn rate towards the input direction
  coyote: .13,           // s after walking off a ledge in which Space is still a ground jump
  jumpBuffer: .14,       // s before landing in which Space is remembered
  // sword flight
  flyDrainPct: .018,     // of mpMax per second while flying
  flyBoostPct: .03,      // extra while boosting (Shift)
  flyMinPct: .06,        // below this share of mpMax a new flight cannot start
  exhaustSink: -3.4,     // m/s descent once the resource is empty
  bank: 1.35, bankMax: .62, runLean: .45, runLeanMax: .16,
  // camera
  fov: 58, fovFly: 9, fovSprint: 3.5, fovDodge: 5, fovK: 4.5,
  lagXZ: 15, lagY: 9, lagYAir: 6, lagMax: 1.4,
  shoulder: .46, lift: .2, lookAhead: .05,
  flyPull: .38, sprintPull: .08,
  autoRot: 1.15, autoRotDelay: 1.1,
  lockAngle: .34, lockK: 3.6, lockDist: 4.6, lockDistK: .38, lockDistMax: 13,
  camR: .25,             // radius of the ball that is swept from her head to the camera (the near plane's corners lie within .18)
  colOut: 1.8, colHold: .3, colFast: 1.2,     // out: rate (1/s) after a short wait; in: at once, and begun early for what the next quarter second brings
  roomy: 3,              // m: with less than this behind her a better direction is looked for
  fadeFar: 1.25, fadeNear: .4, fovTight: 15,   // she fades and the lens widens when there is no room
  shake: 1, defaultPitch: -.16, defaultDist: 6.2,
  // meditation
  medHpPct: .03, medMpPct: .07, medDelay: .8, medHover: .24,
  // fx
  motes: 10, ghostLife: .42, ghostGap: .075, ribbonLife: .5,
  colA: [.80, .58, 1.0],   // lilac
  colB: [1.0, .64, .86],   // pink
  colC: [1.0, .93, .98]    // warm white
};
const SET = Object.assign({ autoRotate: true, pointerLock: false, shoulder: 1, camShake: 1, invertY: false, sens: 1 },
  safeCall('settings', () => XX.save.get('playerSettings', null)) || null);
SET.pointerLock = false; // always show mouse cursor by default; toggleable from top-left menu

Object.assign(MOVE, { walk: T.walk, run: T.run, fly: T.fly, flyRun: T.flyRun, dodgeV0: T.dodgeV0, dodgeV1: T.dodgeV1, dodgeCd: T.dodgeCd, djK: T.djK });
const MOVE0 = { flyUp: MOVE.flyUp, flySink: MOVE.flySink };

XX.keyMap.meditate = XX.keyMap.meditate || ['KeyZ'];
XX.keyMap.mouseLook = XX.keyMap.mouseLook || ['KeyP'];

const qScale = () => (typeof qName === 'string' ? (qName === 'low' ? .55 : qName === 'med' ? .8 : 1) : 1) * (typeof AQ !== 'undefined' && AQ.lvl >= 2 ? .6 : 1);
const rnd = Math.random;
function sparkle(x, y, z, vx, vy, vz, col, size, life, g) {
  spawnPart(x, y, z, vx, vy, vz, col, size, 1, life, 5);
  const q = parts[parts.length - 1]; if (q) q.g = g || 0;
}
function petals(x, y, z, n, speed, up) {
  n = Math.round(n * qScale());
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, v = speed * (.4 + rnd() * .8);
    spawnPart(x + Math.cos(a) * .2, y + rnd() * .3, z + Math.sin(a) * .2, Math.cos(a) * v, (up || 1) * (.4 + rnd() * 1.2), Math.sin(a) * v,
      rnd() < .5 ? [1, .74, .87] : rnd() < .5 ? [.93, .8, 1] : [1, .93, .97], .05 + rnd() * .05, .55 + rnd() * .3, 1 + rnd() * .9, 1);
  }
}

// =====================================================================================================
// 1. locomotion feel — acceleration / braking / turning assist, coyote time, jump buffer
// =====================================================================================================
const LOCO = { airT: 0, bufT: 0, idleT: 0, sprint: 0, lunge: null, aim: null };
function inputVec(out) {
  const k = S.keys; let mx = 0, mz = 0;
  if (k.has('KeyW') || k.has('ArrowUp')) mz++; if (k.has('KeyS') || k.has('ArrowDown')) mz--;
  if (k.has('KeyD') || k.has('ArrowRight')) mx++; if (k.has('KeyA') || k.has('ArrowLeft')) mx--;
  let am = 1, run = k.has('ShiftLeft') || k.has('ShiftRight');
  if (typeof VPAD !== 'undefined' && VPAD.act && VPAD.m > 0) { mx = VPAD.mx; mz = VPAD.mz; am = Math.max(.35, Math.min(1, VPAD.m / .85)); run = run || VPAD.m > .92; }
  out.mx = mx; out.mz = mz; out.am = am; out.run = run; out.any = !!(mx || mz);
  return out;
}
const IN = { mx: 0, mz: 0, am: 1, run: false, any: false };
function locoTick(dt) {
  inputVec(IN);
  const can = XX.canMove(), grounded = !P.air && !P.fly && !P.swim && !P.onRaft;
  // --- coyote time + jump buffer (Space sets S.act.jump from the key event, before this tick) ---
  LOCO.airT = P.air && !P.fly ? LOCO.airT + dt : 0;
  if (S.act.jump && can && P.air && !P.fly && !P.swim) {
    if ((P.jumps | 0) === 0 && LOCO.airT < T.coyote && P.vy <= .01) {          // walked off a ledge a moment ago
      S.act.jump = false; P.vy = JUMP_V * MOVE.jumpK; P.jumps = 1; LOCO.airT = 1;
      puff(P.x, P.y, P.z, 5, 1.1); sfx('swing', .6); XX.emit('jump');
    } else if (P.vy < 0) {                                                      // about to land: remember the press
      const h = P.y - groundAt(P.x, P.z, P.y);
      if (h >= 0 && h < Math.max(.3, -P.vy * T.jumpBuffer)) { S.act.jump = false; LOCO.bufT = T.jumpBuffer + .06; }
    }
  }
  if (LOCO.bufT > 0) { LOCO.bufT -= dt; if (grounded && can) { S.act.jump = true; LOCO.bufT = 0; } }
  // --- scripted root motion (skills) ---
  const L = LOCO.lunge;
  if (L) {
    L.t += dt;
    if (L.t >= L.dur || P.fly || P.swim) LOCO.lunge = null;
    else {
      const k = 1 - L.t / L.dur, sp = L.speed * (.35 + .65 * k);
      const ax = P.x + L.dx * .9, az = P.z + L.dz * .9;
      if (!P.air && groundAt(ax, az, P.y + .6) < P.y - 1.3) LOCO.lunge = null;       // never step off a cliff
      else { P.vx = L.dx * sp; P.vz = L.dz * sp; }
    }
  }
  const A = LOCO.aim;
  if (A) { A.t -= dt; P.yaw += angDiff(A.yaw, P.yaw) * (1 - Math.exp(-dt * 28)); if (A.t <= 0) LOCO.aim = null; }
  if (!can || P.dodge > 0 || LOCO.lunge || P.onRaft || S.horse) return;
  // --- acceleration / braking / turning assist ---
  const wet = waterH(P.x, P.z) - hAt(P.x, P.z) > .12 && P.y < waterH(P.x, P.z) + .25;
  if (wet) return;
  if (IN.any) {
    const fy = cam.yaw, fx = Math.sin(fy), fz = Math.cos(fy), l = Math.hypot(IN.mx, IN.mz);
    const dx = (fx * IN.mz - fz * IN.mx) / l, dz = (fz * IN.mz + fx * IN.mx) / l;
    if (grounded) {
      const vm = (IN.run ? MOVE.run : MOVE.walk) * (typeof window.XX_speedMul === 'function' ? window.XX_speedMul() : 1) * IN.am;
      const a = 1 - Math.exp(-dt * T.accelAssist);
      P.vx += (dx * vm - P.vx) * a; P.vz += (dz * vm - P.vz) * a;
      if (!(P.atk > 0 && P.atkLen - P.atk < .34)) P.yaw += angDiff(Math.atan2(dx, dz), P.yaw) * (1 - Math.exp(-dt * T.turnAssist));
    } else if (P.air && !P.fly) {
      const sp = Math.max(MOVE.walk, Math.hypot(P.vx, P.vz)), a = 1 - Math.exp(-dt * T.airAssist);
      P.vx += (dx * sp - P.vx) * a; P.vz += (dz * sp - P.vz) * a;
    }
  } else if (grounded) {
    const a = Math.exp(-dt * T.brake); P.vx *= a; P.vz *= a;
  }
}

// =====================================================================================================
// 2. dodge 瞬步 / double jump / flight 御劍 — events, resource drain, graceful landing
// =====================================================================================================
const FX = {
  ghostReq: 0, ghostT: 0, dashT: 0,                // afterimage capture requests / dash glow timer
  bursts: [], burstN: 0,                           // lotus bursts (double jump, buff casts)
  hover: 0, hoverT: 0, hoverTo: 0,                 // visual hover offset for casts (m)
  roll: 0, auraK: 0, lotusK: 0, flyK: 0, idle: 0
};
for (let i = 0; i < 6; i++) FX.bursts.push({ on: false, x: 0, y: 0, z: 0, t: 0, life: .6, r0: .3, r1: 1.2, rot: 0, k: 1 });
function lotusBurst(x, y, z, r1, life, k) {
  const b = FX.bursts[FX.burstN++ % FX.bursts.length];
  b.on = true; b.x = x; b.y = y; b.z = z; b.t = 0; b.life = life || .6; b.r0 = (r1 || 1.2) * .3; b.r1 = r1 || 1.2; b.rot = rnd() * TAU; b.k = k == null ? 1 : k;
  return b;
}
const FLY = { exhausted: false, ban: false, banToast: 0, drainAcc: 0 };
XX.on('doubleJump', () => {
  lotusBurst(P.x, P.y + .02, P.z, 1.3, .8, 1.15);
  petals(P.x, P.y + .1, P.z, 12, 2.2, .6);
  for (let i = 0; i < Math.round(8 * qScale()); i++) { const a = rnd() * TAU; sparkle(P.x + Math.cos(a) * .3, P.y + .1, P.z + Math.sin(a) * .3, Math.cos(a) * 1.6, -.4 - rnd(), Math.sin(a) * 1.6, rnd() < .5 ? T.colA : T.colB, .03 + rnd() * .03, .5 + rnd() * .3, 1.5); }
});
XX.on('dodge', () => {
  FX.ghostReq = 1; FX.ghostT = 0; FX.dashT = DODGE_T + .12;
  CAMS.fovKick = Math.max(CAMS.fovKick, T.fovDodge);
  petals(P.x, P.y + .6, P.z, 7, 1.6, .5);
  if (MED.on) meditate(false);
});
XX.on('jump', () => { if (MED.on) meditate(false); });
XX.on('land', hard => { if (hard > 9) petals(P.x, P.y + .05, P.z, 6, 1.8, .7); });
XX.on('flyStart', () => {
  FX.ghostReq = 1; lotusBurst(P.x, P.y + .05, P.z, 1.5, .7, .9); petals(P.x, P.y + .4, P.z, 10, 2.4, .8);
  if (MED.on) meditate(false);
});
XX.on('flyEnd', () => {
  if (FLY.exhausted) { FLY.exhausted = false; MOVE.flyUp = MOVE0.flyUp; MOVE.flySink = MOVE0.flySink; }
});
function flyTick(dt) {
  // [realms STEP 5] §6.4: flight spends the 靈力 pool (PL.sp / PL.spMax) once the player has one; else the old bar (fallback)
  const useSp = (+PL.spMax || 0) > 0, mpMax = useSp ? +PL.spMax : (+PL.mpMax || 0);
  if (P.fly) {
    if (mpMax > 0 && XX.state === 'play') {
      const boost = (S.keys.has('ShiftLeft') || S.keys.has('ShiftRight')) && Math.hypot(P.vx, P.vz) > MOVE.fly * .7;
      // net drain: the combat module keeps regenerating the resource (PL.d.mpRegen / spRegen per second), so cancel that first
      const rg = PL.d ? (useSp ? PL.d.spRegen : PL.d.mpRegen) : 0, regen = isFinite(rg) ? Math.max(0, +rg) : 0;
      const cur = Math.max(0, (useSp ? +PL.sp : +PL.mp) || 0) - (regen + mpMax * (T.flyDrainPct + (boost ? T.flyBoostPct : 0)) * (XX.flyDrainMul || 1)) * dt;
      if (useSp) PL.sp = Math.max(0, cur); else PL.mp = Math.max(0, cur);
      if (cur <= 0 && !FLY.exhausted) {
        FLY.exhausted = true; MOVE0.flyUp = MOVE.flyUp; MOVE0.flySink = MOVE.flySink;
        XX.ui.toast('靈力耗盡——飛劍緩緩降落');
      }
    }
    if (FLY.exhausted) { MOVE.flyUp = T.exhaustSink; MOVE.flySink = T.exhaustSink; }
    // petal / spark wake
    const sp = Math.hypot(P.vx, P.vz, P.vy || 0), q = qScale();
    if (sp > 5) {
      FLY.drainAcc += dt * (4 + sp * .9) * q;
      const bx = -Math.sin(P.yaw), bz = -Math.cos(P.yaw);
      while (FLY.drainAcc >= 1) {
        FLY.drainAcc--;
        const ox = (rnd() - .5) * .9, oy = .2 + rnd() * 1.1, ob = .4 + rnd() * .8;
        if (rnd() < .22) spawnPart(P.x + bx * ob + ox, P.y + oy, P.z + bz * ob + ox, P.vx * .25, .2, P.vz * .25, rnd() < .5 ? [1, .76, .88] : [.94, .82, 1], .05 + rnd() * .04, .6, 1 + rnd(), 1);
        else sparkle(P.x + bx * ob + ox, P.y + oy, P.z + bz * ob - ox, P.vx * .15, (rnd() - .5) * .4, P.vz * .15, rnd() < .5 ? T.colA : rnd() < .6 ? T.colB : T.colC, .02 + rnd() * .03, .4 + rnd() * .5, 0);
      }
    }
  }
  // not enough resource: flight cannot start (only our own ban is ever lifted)
  if (mpMax > 0 && !P.fly) {
    const low = (+(useSp ? PL.sp : PL.mp) || 0) < mpMax * T.flyMinPct;
    if (low && XX.flags.flight !== false) { XX.flags.flight = false; FLY.ban = true; }
    else if (!low && FLY.ban) { XX.flags.flight = true; FLY.ban = false; }
    if (FLY.ban && S.act.jump && P.air && (P.jumps | 0) >= 2 && XX.time > FLY.banToast) { FLY.banToast = XX.time + 3; XX.ui.toast('靈力不足，無法御劍'); }
  }
}

// =====================================================================================================
// 3. meditation 打坐
// =====================================================================================================
const MED = { on: false, w: 0, t: 0 };
function meditate(on) {
  on = on == null ? !MED.on : !!on;
  if (on === MED.on) return MED.on;
  if (on) {
    if (XX.state !== 'play' || PL.dead || !XX.canMove() || P.air || P.fly || P.swim || P.onRaft || P.atk > 0 || P.dodge > 0) { XX.ui.toast('此刻無法打坐'); return false; }
    MED.on = true; MED.t = 0; P.vx = P.vz = 0;
    if (!(XX.hush && XX.hush.on)) lotusBurst(P.x, P.y + .04, P.z, 1.7, .9, .8);
  } else MED.on = false;
  PL.meditating = MED.on;
  XX.emit('meditate', MED.on);
  return MED.on;
}
function medTick(dt) {
  if (MED.on) {
    inputVec(IN);
    if (IN.any || S.act.jump || S.act.dodge || P.atk > 0 || P.air || P.fly || P.swim || !XX.canMove() || PL.dead) meditate(false);
    else {
      MED.t += dt; P.vx *= Math.exp(-dt * 12); P.vz *= Math.exp(-dt * 12);
      if (MED.t > T.medDelay) {
        const hm = +PL.hpMax || 0, mm = +PL.mpMax || 0, k = +PL.meditateMul || 1;
        if (hm > 0 && PL.hp < hm) PL.hp = Math.min(hm, PL.hp + hm * T.medHpPct * k * dt);
        if (mm > 0 && PL.mp < mm) PL.mp = Math.min(mm, PL.mp + mm * T.medMpPct * k * dt);
      }
      if (MED.w > .6) HERO.blink = .3;     // eyes closed
    }
  }
  MED.w = damp(MED.w, MED.on ? 1 : 0, MED.on ? 3.2 : 6, dt);
  if (MED.w < .002) MED.w = 0;
}
XX.bind('meditate', () => { meditate(); });
XX.on('playerHit', () => { if (MED.on) meditate(false); CAMS.trauma = Math.min(1, CAMS.trauma + .25); });
XX.on('state', s => { if (s !== 'play' && MED.on) meditate(false); });
XX.on('respawn', () => { if (MED.on) meditate(false); CAMS.init = false; });
XX.on('spawn', () => { CAMS.init = false; });

// =====================================================================================================
// 4. skill animation glue — XX.playerFx.castPose(skill, opts)
// =====================================================================================================
const POSE = { frame: -1, skill: null, phase: '', alt: 0, fireQ: null };
const clipDur = name => HERO.clipDur(name);
function isBig(sk) {
  const pr = sk.params || {};
  return (sk.cast || 0) >= .8 || (sk.cd || 0) >= 25 || (sk.kb || 0) >= 6 || (pr.radius || 0) >= 7 || (Array.isArray(sk.tags) && sk.tags.includes('ultimate'));
}
// castPose(skill, {phase:'start'|'fire', yaw, castT, recT, tgt, motion:true, clip:true}) -> {clip, rate, hold, lunge, hover} | null
// 'start' = wind-up (called when the cast begins), 'fire' = the release moment. Without phase: 'start' when the skill
// has a cast time (>= .3 s), else 'fire'. Chooses the clip, matches its rate to the recovery time, turns the heroine
// towards opts.yaw and adds a small lunge / hover (root motion goes through S.player velocity, so colliders apply).
// which action a skill plays (names in 51-hero-acts.js; the last one of a list is the fallback while the dedicated clip does not exist)
function castClip(sk, cast, big) {
  const B = XX.heroBeat, pick = B ? B.pick : (...n) => n[n.length - 1], shape = sk.shape || '', n = sk.hits || 1, swing = ['atk1', 'atk2'], one = () => swing[POSE.alt++ & 1];
  if (sk.slot === 'buff') return { name: pick('buff', 'release'), solo: true };
  if (sk.slot === 'ranged') {
    if (shape === 'arc_cone' || shape === 'line_pierce') return n >= 3 ? { name: n === 3 ? pick('flurry', 'atk1') : 'atk1', names: swing } : { name: one(), names: swing };      // sword light: cut by cut
    if (shape === 'circle_aoe' || shape === 'ground_zone') return { name: pick(sk.params && sk.params.targetPoint ? 'call' : 'slam', 'release'), solo: true };
    if (shape === 'multi_projectile') return { name: pick('push', cast >= .3 || big ? 'release' : 'atk3'), solo: true };
    return { name: pick('point', cast >= .3 || big ? 'release' : one()), solo: true };
  }
  if (shape === 'ground_zone') return { name: pick('slam', 'release'), solo: true };
  if (shape === 'dash_strike') return { name: pick('dash', 'atk3'), names: ['atk1', 'atk2'] };
  if (n >= 3) return { name: n === 3 ? pick('flurry', 'atk1') : 'atk1', names: swing };
  if (n === 2) return { name: 'atk1', names: swing };
  return { name: big || shape === 'circle_aoe' ? 'atk3' : one(), names: swing };
}
function castPose(sk, o) {
  if (!sk) return null; o = o || {};
  const slot = sk.slot || 'melee', shape = sk.shape || '', cast = o.castT != null ? +o.castT : +sk.cast || 0, rec = o.recT != null ? +o.recT : (+sk.recovery || .35);
  const phase = o.phase || (cast >= .3 ? 'start' : 'fire'), big = isBig(sk), wantClip = o.clip !== false, wantMotion = o.motion !== false;
  const res = { clip: null, rate: 1, hold: 0, lunge: 0, hover: 0 };
  POSE.frame = XX.frame; POSE.skill = sk; POSE.phase = phase;
  if (MED.on) meditate(false);
  if (o.yaw != null && slot !== 'buff' && isFinite(o.yaw)) LOCO.aim = { yaw: +o.yaw, t: .14 };
  const yaw = o.yaw != null && isFinite(o.yaw) ? +o.yaw : P.yaw, grounded = !P.air && !P.fly && !P.swim;
  // the strike starts with the cast, so that the blade lands on the release frame (51-hero-beat.js). A long cast gathers first, then strikes
  const PLN = XX.combat && XX.combat.hitPlan ? XX.combat.hitPlan(sk) : { n: 1, gap: 0, first: 0 };
  const strike = castT => {
    const c = castClip(sk, castT, big), lead = castT >= .3 ? .22 : castT, n = c.solo ? 1 : PLN.n, first = c.solo && slot === 'ranged' ? 0 : PLN.first, hold = Math.max(castT + (slot === 'buff' ? .6 : .25), castT + rec + .12);
    const ok = HERO.play(c.name, { hit: Math.max(.05, lead + first), castT, delay: castT > lead ? castT - lead : 0, len: Math.max(lead + first + .16, lead + rec), hold: Math.max(.2, hold - (castT - lead)), clock: castT > .0001 ? { cast: sk } : null, n, gap: PLN.gap, names: c.names });
    res.clip = c.name; res.hold = hold; return ok;
  };
  if (phase === 'start') {
    if (wantClip) {
      if (cast >= .3) { XX.playClip('charge', clamp(clipDur('charge') / Math.max(.3, cast), .7, 1.5), { hold: cast, force: true }); }
      POSE.struck = strike(cast) ? sk : null;
    }
    if (wantMotion && (big || slot === 'buff') && grounded) { res.hover = big ? .42 : .16; FX.hoverTo = res.hover; FX.hoverT = cast + Math.min(.5, rec) * .6; }
    if (big) lotusBurst(P.x, P.y + .04, P.z, 1.9, Math.max(.6, cast), .7);
    return res;
  }
  // ---- fire ----
  const hold = Math.max(slot === 'buff' ? .6 : .25, rec + .12);
  if (wantClip && POSE.struck !== sk) strike(0);
  POSE.struck = null; res.hold = hold;
  if (wantMotion) {
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    let sp = 0, d = .14;
    if (slot === 'melee') {
      const tg = o.tgt, td = tg && isFinite(tg.x) ? Math.hypot(tg.x - P.x, tg.z - P.z) - (tg.r || .5) : 9;
      if (shape === 'dash_strike') { sp = o.lunge != null ? +o.lunge : 0; d = .2; }          // combat moves the dash itself; pass opts.lunge to let us do it
      else if (td > 1.1) { sp = big ? 6 : 3.6; d = big ? .16 : .13; }
      if (big) { HIT.shake = Math.max(HIT.shake, .12); }
    } else if (slot === 'ranged' && (big || cast >= .5) && grounded) { sp = -2.2; d = .12; }   // recoil
    if (o.lunge != null && shape !== 'dash_strike') sp = +o.lunge;
    if (sp && grounded && !sk.canMove) { LOCO.lunge = { t: 0, dur: d, dx: fx * Math.sign(sp), dz: fz * Math.sign(sp), speed: Math.abs(sp) }; res.lunge = sp; }
    if (slot === 'buff') { lotusBurst(P.x, P.y + .04, P.z, 1.6, .8, .9); petals(P.x, P.y + .2, P.z, 8, 1.6, 1.4); if (grounded) { FX.hoverTo = Math.max(FX.hoverTo, .14); FX.hoverT = Math.max(FX.hoverT, hold * .7); } HERO.expr.smile = Math.max(HERO.expr.smile, 1); }
    else if (big && grounded) { FX.hoverTo = 0; FX.hoverT = 0; }
    res.hover = FX.hoverTo;
  }
  return res;
}
// Fallback while combat does not call castPose itself: motion only (combat plays its own clips).
XX.on('skillCast', (sk, slot) => {
  if (!sk || (POSE.frame === XX.frame && POSE.skill === sk)) return;
  const cast = +sk.cast || 0;
  if (cast >= .3) { castPose(sk, { phase: 'start', clip: false }); POSE.fireQ = { sk, t: cast }; }
  else castPose(sk, { phase: 'fire', clip: false });
});
function poseTick(dt) {
  const q = POSE.fireQ;
  if (q) {
    q.t -= dt;
    if (POSE.skill === q.sk && POSE.phase === 'fire') POSE.fireQ = null;                 // combat called castPose('fire') itself
    else if (q.t <= 0) { POSE.fireQ = null; const casting = XX.combat && typeof XX.combat.isCasting === 'function' ? XX.combat.isCasting() : true; if (casting !== false || q.sk.cast < .05) castPose(q.sk, { phase: 'fire', clip: false }); else { FX.hoverT = 0; } }
  }
  if (FX.hoverT > 0) FX.hoverT -= dt; else FX.hoverTo = 0;
  FX.hover = damp(FX.hover, FX.hoverTo, FX.hoverTo > FX.hover ? 5 : 9, dt);
}

// =====================================================================================================
// 5. interaction prompt (F) — XX.playerFx.addInteractable({x,y,z,r,label,onInteract})
// =====================================================================================================
const INTER = { list: [], cur: null, dim: null, el: null, t: 0, shown: '' };
function addInteractable(o) {
  if (!o || !isFinite(o.x) || !isFinite(o.z)) return () => {};
  INTER.list.push(o);
  return () => { const i = INTER.list.indexOf(o); if (i >= 0) INTER.list.splice(i, 1); if (INTER.cur === o) INTER.cur = null; };
}
function keyLabel(action) { const v = XX.keyMap[action], c = Array.isArray(v) ? v[0] : v; return String(c || '').replace(/^Key|^Digit/, ''); }
function interTick(dt) {
  INTER.t -= dt; if (INTER.t > 0) return; INTER.t = .12;
  const FG = XX.fight && XX.fight.on ? XX.fight : null;      // [79-fight] while fighting, people and menus wait: only shown, not offered
  let best = null, bd = 1e9, dim = null, dd = 1e9;
  if (XX.state === 'play' && !PL.dead && !(XX.duelRing && XX.duelRing.on)) for (const o of INTER.list) {      // [97-a-duelring] 卷幕裡只有對手
    if (!o || o.off || o.rxAway || o.weiAway) continue;      // rxAway: [99-zq-react] ran off for the moment
    const d = Math.hypot(o.x - P.x, o.z - P.z), r = o.r || 2.6;
    const sc = d - (o.prio || 0) + (d > .6 ? .5 * (1 - ((o.x - P.x) * Math.sin(P.yaw) + (o.z - P.z) * Math.cos(P.yaw)) / d) : 0);      // 面對著的人優先（背後的多算一公尺）
      // [XX town] prio (m): shopkeepers / quest NPCs win over a bystander standing next to them
    if (d < r && Math.abs((o.y == null ? P.y : o.y) - P.y) < 3) { if (FG && !FG.allows(o)) { if (sc < dd) { dd = sc; dim = o; } } else if (sc < bd) { bd = sc; best = o; } }
  }
  INTER.dim = best ? null : dim;
  if (best !== INTER.cur) { INTER.cur = best; XX.emit('interactFocus', best); }
}
function interUI() {
  const no = !INTER.cur && INTER.dim, o = INTER.cur || no, txt = o ? (no ? '戰鬥中　' : document.body.classList.contains('touch') ? '' : '〔' + keyLabel('interact') + '〕') + (typeof o.label === 'function' ? o.label(o) : (o.label || '互動')) : '';
  if (txt === INTER.shown) return;
  INTER.shown = txt;
  if (!INTER.el) {
    const css = document.createElement('style');
    css.textContent = '#xpPrompt{position:fixed;left:50%;bottom:24%;transform:translateX(-50%);z-index:46;padding:8px 22px;pointer-events:auto;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;' +
      'font:600 17px/1.3 "Noto Serif TC","Songti TC","PMingLiU",serif;letter-spacing:.12em;color:#2b2330;background:linear-gradient(180deg,rgba(250,244,232,.96),rgba(240,230,214,.92));' +
      'border:1px solid #c9a45c;border-radius:4px;box-shadow:0 2px 14px rgba(40,20,60,.35),inset 0 0 0 2px rgba(255,255,255,.4);opacity:0;pointer-events:none;transition:opacity .18s}' +
      '#xpPrompt.on{opacity:1;pointer-events:auto}#xpPrompt.dim.on{opacity:.5;pointer-events:none;filter:grayscale(.7)}';      // touch position: 81-touch-ui.js
    document.head.appendChild(css);
    INTER.el = document.createElement('div'); INTER.el.id = 'xpPrompt';
    let lastTap = 0;
    const fireInteract = e => {
      if (!INTER.cur) return;
      const now = Date.now();
      if (now - lastTap < 220) return;
      lastTap = now;
      e.preventDefault(); e.stopPropagation();
      try { XX.press('interact'); } catch (er) { /* guarded */ }
    };
    INTER.el.addEventListener('pointerdown', fireInteract);
    INTER.el.addEventListener('click', fireInteract);
    document.body.appendChild(INTER.el);
  }
  if (txt) INTER.el.textContent = txt;
  INTER.el.classList.toggle('on', !!txt); if (txt) INTER.el.classList.toggle('dim', !!no);
}
XX.on('interact', (tgt, e) => {
  const o = INTER.cur, FG = XX.fight;
  if (FG && FG.on && o && !FG.allows(o)) { INTER.t = 0; return; }
  if (o && typeof o.onInteract === 'function') { if (MED.on) meditate(false); if (FG) FG.inter++; try { safeCall('interact', () => o.onInteract(o, e)); } finally { if (FG) FG.inter--; } }
});

// =====================================================================================================
// 6. camera — lag, shoulder composition, collision, lock-on framing, auto-rotate, FOV, shake, pointer lock
// =====================================================================================================
const CAMS = {
  on: true, init: false, fov: T.fov, fovKick: 0, look: [0, 0, 0], fx: 0, fy: 0, fz: 0, dist: 6, sx: 0, sy: 0, lockX: 0, lockY: 0, lockD: 0,
  lastYaw: 0, lastPitch: 0, lastDist: 0, idleT: 9, trauma: 0, side: 1, px: 0, pz: 0, blocked: false
};
// ---- where the lens may be ------------------------------------------------------------------------------------------
// A ball is swept from her head (free space, she stands there) to the wanted place against everything solid: XX.solid.sweep (12-solid.js) knows the drawn
// triangles of all buildings, boats, terrain, water, grown rock, boulders and big trunks. The camera therefore always stays in the space she can move in.
const SOLQ = XX.solid, KO = [[0, -.3], [0, -.6], [0, -.95], [0, -1.2], [0, .25], [0, .6], [.32, -.12], [-.32, -.12], [.65, -.15], [-.65, -.15], [.35, -.55], [-.35, -.55], [1.05, -.2], [-1.05, -.2], [1.6, -.3], [-1.6, -.3]];
const AIM = { v: new Float32Array(KO.length), i: 0, pick: -1, y: 0, p: 0, hold: 0, yr: 0, room: 14, roomT: 14, rt: 0, w: new Float32Array(8).fill(6), wi: 0, wide: 30, lastY: 0, tight: 0, px: 0, pz: 0, slim: 0, slimT: 0 }, OUT = [0, 0, 0];
const sweep = (ax, ay, az, bx, by, bz, r) => SOLQ && SOLQ.sweep ? SOLQ.sweep(ax, ay, az, bx, by, bz, r) : 1;
const ARM = { w: 1.5, hx: 0, hy: 0, hz: 0, fx: 0, fy: 0, fz: 0, sx: 0, sy: 0, L: 1, x: 0, y: 0, z: 0 };
// free way (m) from her head towards the camera place that belongs to yaw / pitch / distance; ox, oz: she and the focus moved by that much
function armFree(yaw, pitch, dist, ox, oz) {
  const A = ARM, cp = Math.cos(pitch), x = A.hx + ox, z = A.hz + oz;
  A.x = A.fx + ox - Math.cos(yaw) * A.sx - Math.sin(yaw) * cp * dist; A.y = A.fy + A.sy - Math.sin(pitch) * dist; A.z = A.fz + oz + Math.sin(yaw) * A.sx - Math.cos(yaw) * cp * dist;
  const dx = A.x - x, dy = A.y - A.hy, dz = A.z - z; A.L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-3;
  let f = sweep(x, A.hy, z, A.x, A.y, A.z, T.camR) * A.L; if (f < .9) f = Math.max(f, sweep(x, A.hy, z, A.x, A.y, A.z, .17) * A.L);   // a crack between two houses: the smallest ball the near plane fits into
  return f;
}
// the same, but a pole less than 1.5 m in front of the lens (it would hide half the picture) counts as the end of the way;
// two of them close together (both boards of a sign, a stall's cloth and its frame): in front of the first, never between them
function armClear(yaw, pitch, dist) { const f = armFree(yaw, pitch, dist, 0, 0), s0 = SOLQ ? SOLQ.slimFirst : 0, s1 = SOLQ && SOLQ.slimAt >= 0 ? SOLQ.slimAt : 1e9, two = s0 > .5 && s0 < s1 && s1 - s0 < 1, a = two ? s0 : s1, w = ARM.w = two ? 2.5 : 1.5; ARM.f = f; ARM.a = a; return a < f - .02 && f - a < w ? a : f; }
// what a distance is worth: from .5 to 1.4 m matters far more than from 2 to 3 (closer than about 1 m she must fade)
const roomVal = (d, good) => (1 - Math.exp(-d / .95)) / (1 - Math.exp(-good / .95));
function armPlace(yaw, pitch, dist) {   // the place only
  const A = ARM, cp = Math.cos(pitch); A.x = A.fx - Math.cos(yaw) * A.sx - Math.sin(yaw) * cp * dist; A.y = A.fy + A.sy - Math.sin(pitch) * dist; A.z = A.fz + Math.sin(yaw) * A.sx - Math.cos(yaw) * cp * dist;
  A.L = Math.hypot(A.x - A.hx, A.y - A.hy, A.z - A.hz) || 1e-3;
}
function camTick(dt, raw) {
  HERO.near = 1;      // whoever holds the camera: she is whole, unless the chase camera below is pressed to her
  if (!CAMS.on) return;
  const cdt = XX.paused ? 0 : Math.min(raw > 0 ? raw : dt || 0, .1);
  const C = CAMS;
  if (STAGE.on) { stageTick(raw > 0 ? Math.min(raw, .1) : cdt); return; }   // [XX hero] creator stage camera (S.cam untouched)
  if (XX.interior && XX.interior.active) { XX.interior.camera(cdt, C, T); return; }   // [interior] fixed 45° long lens (99-in-1-core.js)
  // game-mode zoom range (the engine wheel handler allows 2..90 for the demo)
  {
    const zFly = T.zoomMaxFly || 18, zMax = P.fly ? zFly : T.zoomMax || 14, zMin = T.zoomMin || 2.5;
    if (cam.dist > zFly) cam.dist = zFly;
    if (cam.dist > zMax) cam.dist = Math.max(zMax, cam.dist - cdt * 6);      // eases back in after landing
    else if (cam.dist < zMin) cam.dist = zMin;
  }
  // user input since the last frame?
  if (cam.yaw !== C.lastYaw || cam.pitch !== C.lastPitch || cam.dist !== C.lastDist) C.idleT = 0; else C.idleT += cdt;
  const sp = Math.hypot(P.vx, P.vz), plock = document.pointerLockElement === canvas;
  // ---- lock-on steering / auto-rotate (they write cam.yaw / cam.pitch: the engine's own orbit state) ----
  let tg = null, hard = false;
  try { tg = XX.target(); hard = !!(tg && XX.isHardLock() && isFinite(tg.x) && isFinite(tg.z)); } catch (e) { tg = null; hard = false; }
  let lockX = 0, lockY = 0, lockD = 0;
  if (hard) {
    const dx = tg.x - P.x, dz = tg.z - P.z, d = Math.hypot(dx, dz);
    if (d > .5) {
      const ty = Math.atan2(dx, dz), off = angDiff(cam.yaw, ty);
      if (Math.abs(off) > .06) C.side = off > 0 ? 1 : -1;
      if (C.idleT > .45) {
        cam.yaw += angDiff(ty + C.side * T.lockAngle, cam.yaw) * (1 - Math.exp(-cdt * T.lockK));
        const dy = (tg.y == null ? P.y : tg.y) + (tg.h || 1.6) * .5 - (P.y + 1.2);
        cam.pitch = damp(cam.pitch, clamp(-.2 + Math.atan2(dy, d + 4) * .7, -.75, .25), 1.8, cdt);
      }
      const rx = -Math.cos(cam.yaw), rz = Math.sin(cam.yaw);                // camera right
      lockX = clamp((dx * rx + dz * rz) * .5, -4.5, 4.5);
      lockY = clamp(((tg.y == null ? P.y : tg.y) + (tg.h || 1.6) * .5 - P.y - 1.2) * .35, -1.5, 2.5);
      lockD = Math.min(T.lockDistMax, T.lockDist + d * T.lockDistK);
    }
  } else if (SET.autoRotate && !plock && C.idleT > T.autoRotDelay && sp > 2.2 && !P.swim && !(P.dodge > 0) && XX.state === 'play') {
    const d = angDiff(Math.atan2(P.vx, P.vz), cam.yaw), ad = Math.abs(d);
    if (ad < 2.5) cam.yaw += d * (1 - Math.exp(-cdt * T.autoRot * Math.min(1, sp / 7) * (ad > .25 ? 1 : ad * 4)));
  }
  C.lockX = damp(C.lockX, lockX, 4, cdt); C.lockY = damp(C.lockY, lockY, 4, cdt); C.lockD = damp(C.lockD, lockD, 3, cdt);
  C.lastYaw = cam.yaw; C.lastPitch = cam.pitch; C.lastDist = cam.dist;
  // ---- focus point with lag ----
  const eye = P.fly ? 1.12 : 1.42, la = Math.min(1, sp * T.lookAhead / (Math.hypot(P.vx, P.vz) * T.lookAhead + 1e-3)) * T.lookAhead;
  const tx = P.x + P.vx * la, ty0 = P.y + eye + FX.hover + MED.w * (T.medHover - .5) * .8, tz = P.z + P.vz * la;
  const snapped = !C.init || Math.hypot(P.x - C.px, P.z - C.pz) > 9;
  if (snapped) { C.init = true; C.fx = tx; C.fy = ty0; C.fz = tz; C.dist = cam.dist; C.sx = 0; }
  else {
    C.fx = damp(C.fx, tx, T.lagXZ, cdt); C.fz = damp(C.fz, tz, T.lagXZ, cdt);
    C.fy = damp(C.fy, ty0, P.air ? T.lagYAir : T.lagY, cdt);
    const ex = C.fx - tx, ez = C.fz - tz, el = Math.hypot(ex, ez);
    if (el > T.lagMax) { C.fx = tx + ex / el * T.lagMax; C.fz = tz + ez / el * T.lagMax; }
    if (Math.abs(C.fy - ty0) > 2.2) C.fy = ty0 + Math.sign(C.fy - ty0) * 2.2;
  }
  C.px = P.x; C.pz = P.z;
  // ---- basis ----
  const cp = Math.cos(cam.pitch), dx = Math.sin(cam.yaw) * cp, dy = Math.sin(cam.pitch), dz = Math.cos(cam.yaw) * cp;
  const rx = -Math.cos(cam.yaw), rz = Math.sin(cam.yaw);
  // ---- distance: user zoom × speed pull-back, lock framing ----
  const flyK = P.fly ? clamp((Math.hypot(P.vx, P.vz) - 4) / (MOVE.flyRun - 4), 0, 1) : 0, sprK = !P.fly && !P.air ? clamp((sp - MOVE.walk * 1.25) / Math.max(.5, MOVE.run - MOVE.walk * 1.25), 0, 1) : LOCO.sprint;
  LOCO.sprint = damp(LOCO.sprint, sprK, 4, cdt);
  let want = cam.dist * (1 + T.flyPull * flyK + T.sprintPull * LOCO.sprint); if (XX.cam && XX.cam.least > want && cam.dist > 0) want = XX.cam.least;      // 很大的敵人在面前：至少退這麼遠
  if (C.lockD > .1) want = Math.max(want, C.lockD);
  // ---- composition: parallel shift (view direction stays camDir()) ----
  const zs = XX.smooth(1.6, 4.5, want), lockW = clamp(C.lockD / 3, 0, 1);
  const sx = T.shoulder * (+SET.shoulder || 0) * zs * clamp(want / 6, .6, 1.7) * (1 - lockW * .8) * (1 - MED.w * .7) + C.lockX;
  const sy = T.lift * zs * clamp(want / 6, .6, 2) + C.lockY;
  C.sx = damp(C.sx, sx, 5, cdt); C.sy = damp(C.sy, sy, 5, cdt);
  // ---- the space around her ----
  const A = ARM; let eyeY = clamp(ty0, P.y + .9, P.y + 1.5); if (SOLQ && SOLQ.camNear) SOLQ.camNear(P.x, eyeY, P.z, want + 4);
  // the arm starts a little off the wall she leans on (else nothing but the tangent is free), and below a ceiling right above her
  const mid = P.fly ? eyeY : P.y + .95; let ox = 0, oz = 0;
  if (SOLQ && SOLQ.camPush && !P.fly) { OUT[0] = P.x; OUT[1] = mid; OUT[2] = P.z; if (SOLQ.camPush(OUT, .62)) { ox = OUT[0] - P.x; oz = OUT[2] - P.z; const l = Math.hypot(ox, oz), k = l > 1e-4 ? sweep(P.x, mid, P.z, P.x + ox, mid, P.z + oz, .2) * Math.min(1, .4 / l) : 0; ox *= k; oz *= k; } }
  if (snapped) { AIM.px = ox; AIM.pz = oz; } else { AIM.px = damp(AIM.px, ox, 9, cdt); AIM.pz = damp(AIM.pz, oz, 9, cdt); }
  if (Math.abs(AIM.px) + Math.abs(AIM.pz) > .01) { const k = sweep(P.x, mid, P.z, P.x + AIM.px, mid, P.z + AIM.pz, .12); AIM.px *= k; AIM.pz *= k; }
  if (!P.fly) eyeY = mid + (eyeY - mid) * sweep(P.x + AIM.px, mid, P.z + AIM.pz, P.x + AIM.px, eyeY, P.z + AIM.pz, .3);
  A.hx = P.x + AIM.px; A.hy = eyeY; A.hz = P.z + AIM.pz; A.fx = C.fx + AIM.px; A.fy = C.fy; A.fz = C.fz + AIM.pz; A.sx = C.sx; A.sy = C.sy;
  // under a roof with a low ceiling (rooms, caves, gate arches): stay closer. Two probes: above her and half way back
  if (snapped || ++AIM.rt >= 6) {
    AIM.rt = 0; const up = 5, h1 = sweep(P.x, eyeY, P.z, P.x, eyeY + up, P.z, .1) * up; let h2 = up;
    if (h1 < 3.4) { const b = 2.6, u = sweep(P.x, eyeY, P.z, P.x - dx / cp * b, eyeY + .1, P.z - dz / cp * b, .12) * .9, qx = P.x - dx / cp * b * u, qz = P.z - dz / cp * b * u; h2 = sweep(qx, eyeY + .1, qz, qx, eyeY + up, qz, .1) * up; }
    const h = Math.max(h1, h2); AIM.roomT = h < 3.4 ? 2.3 + h * 1.15 : 30;
  }
  AIM.room = snapped ? AIM.roomT : AIM.roomT < AIM.room ? damp(Math.min(AIM.room, want + 1), AIM.roomT, 1.8, cdt) : damp(AIM.room, AIM.roomT, 1, cdt);
  // narrow streets, passages: eight whiskers (one per frame, fixed in the world) tell how much room there is all round; the distance adapts to it, so turning does not pump
  if (!P.fly && !P.onRaft) {
    for (let i = snapped ? 8 : 1; i > 0; i--) { const k = AIM.wi = (AIM.wi + 1) & 7; AIM.w[k] = Math.min(6, armFree(k * PI / 4, clamp(cam.pitch, -.6, .1), 6, 0, 0)); }
    let m = 0; for (let k = 0; k < 8; k++) m += AIM.w[k] * .125; const wt = m > 5.3 ? 30 : 1 + m * 1.05; AIM.wide = snapped ? wt : wt < AIM.wide ? damp(Math.min(AIM.wide, want + 1), wt, 2.2, cdt) : damp(AIM.wide, wt, .8, cdt);
    want = Math.min(want, Math.max(2.4, AIM.room), Math.max(2.8, AIM.wide));
  }
  // ---- too little room in the chosen direction: the best free direction near it (higher first, then a little sideways) ----
  const full = armClear(cam.yaw, cam.pitch, want), good = Math.min(want, T.roomy); let pick = -1, f0 = ARM.f, sa = ARM.a, sw = ARM.w;
  if (full < good * .8 || (AIM.pick >= 0 && full < good * .97)) {
    const n = snapped ? KO.length : full < 1.4 ? 5 : 2; for (let i = 0; i < n; i++) { const k = AIM.i = (AIM.i + 1) % KO.length, o = KO[k], p = clamp(cam.pitch + o[1], -1.3, .45); AIM.v[k] = roomVal(Math.min(armClear(cam.yaw + o[0], p, want), good * 1.15), good) - Math.abs(o[0]) * (Math.abs(o[0]) > 1.3 ? .6 : .3) - Math.abs(p - cam.pitch) * .2 - (Math.abs(p - cam.pitch) < Math.abs(o[1]) * .5 ? 1 : 0); }
    if (cdt > 0 || snapped) AIM.hold += cdt; const v0 = roomVal(Math.min(full, good), good); let bv = v0 + .12; if (AIM.pick >= 0) { pick = AIM.pick; bv = Math.max(bv - .05, AIM.v[pick] + .1); }
    if (snapped || AIM.hold > (f0 > good * .8 ? .3 : full < 1.4 ? .03 : .1)) for (let k = 0; k < KO.length; k++) if (AIM.v[k] > bv) { bv = AIM.v[k]; pick = k; }
    if (pick >= 0 && AIM.v[pick] < v0) pick = -1;
  } else { AIM.hold = 0; if (full > good * .97) for (let k = 0; k < KO.length; k++) AIM.v[k] = 0; }
  AIM.pick = pick; const oy = pick < 0 ? 0 : KO[pick][0], op = pick < 0 ? 0 : KO[pick][1], ok = pick < 0 ? 2.6 : full < 1.4 ? 9 : 5;
  if (snapped) { AIM.y = oy; AIM.p = op; } else { AIM.y = damp(AIM.y, oy, ok, cdt); AIM.p = damp(AIM.p, op, ok, cdt); } if (Math.abs(AIM.y) + Math.abs(AIM.p) < .002) AIM.y = AIM.p = 0;
  const vy = cam.yaw + AIM.y, vp = AIM.p ? clamp(cam.pitch + AIM.p, -1.3, Math.max(.45, cam.pitch)) : cam.pitch, off = AIM.y || AIM.p, free = off ? (armClear(vy, vp, want), ARM.f) : f0; if (off) { sa = ARM.a; sw = ARM.w; }
  // ---- distance: never past the first wall; what the turn or her run will bring within a quarter second is met early, then no jump is left ----
  // a pole close in front of the lens hides a lot: if it stays there, go in front of it, gently
  const sl = sa < free - .02 && sa > Math.max(.9, free - sw) ? free - sa + .06 : 0; AIM.slimT = sl ? AIM.slimT + cdt : 0; AIM.slim = snapped ? sl : damp(AIM.slim, sl && AIM.slimT < .15 ? AIM.slim : sl, sl ? 7 : 3, cdt);
  let lim = free - AIM.slim; const wy = snapped ? 0 : clamp(angDiff(cam.yaw, AIM.lastY) / Math.max(cdt, 1e-3), -7, 7); AIM.lastY = cam.yaw; AIM.yr = cdt > 0 ? damp(AIM.yr, wy, 18, cdt) : AIM.yr;
  lim = Math.max(Math.min(want, lim), .12);
  let early = 0; if (cdt > 0 && !snapped && (Math.abs(AIM.yr) > .25 || sp > 2)) { const run = sp > 2 ? sweep(A.hx, A.hy, A.hz, A.hx + P.vx * .24, A.hy, A.hz + P.vz * .24, .27) * .24 : 0; for (let k = 1; k <= 3; k++) { const t = k * .08, m = Math.min(t, run), g = C.dist - armFree(vy + AIM.yr * t, vp, want, P.vx * m, P.vz * m); if (g > .05) early = Math.max(early, Math.min(1, cdt / (t - .03)) * g); } }
  if (snapped) { C.dist = lim; AIM.wait = 0; } else if (early > 0 || lim < C.dist) { C.dist = Math.max(.12, Math.min(lim, C.dist - early)); AIM.wait = T.colHold + .4 * Math.min(1, Math.abs(AIM.yr) / 1.2); } else {
    if (C.dist < T.colFast) C.dist = damp(C.dist, Math.min(lim, T.colFast + .3), 9, cdt);          // off her back at once (she fades there); the rest of the way waits and is slow
    if ((AIM.wait = (AIM.wait || 0) - cdt) <= 0) C.dist = damp(C.dist, lim, T.colOut * (P.fly ? 1.5 : 1), cdt);
  } if (C.dist > free) C.dist = Math.max(free, .12);
  C.blocked = free < want - .05;
  armPlace(vy, vp, want); const pos = cam.pos, u = Math.min(1, C.dist / A.L);
  OUT[0] = A.hx + (A.x - A.hx) * u; OUT[1] = A.hy + (A.y - A.hy) * u; OUT[2] = A.hz + (A.z - A.hz) * u; const x0 = OUT[0], y0 = OUT[1], z0 = OUT[2];
  // a pole or a rail right at the lens: slip round it (only as far as the place beside it is free)
  if (SOLQ && SOLQ.camPush && SOLQ.camPush(OUT, .38)) { let k = sweep(x0, y0, z0, OUT[0], OUT[1], OUT[2], .16); if (SOLQ.slimAt >= 0) k = Math.min(k, SOLQ.slimFirst / Math.max(.01, Math.hypot(OUT[0] - x0, OUT[1] - y0, OUT[2] - z0))); OUT[0] = x0 + (OUT[0] - x0) * k; OUT[1] = y0 + (OUT[1] - y0) * k; OUT[2] = z0 + (OUT[2] - z0) * k; }
  // ---- shake (engine HIT.shake + own trauma) ----
  let ax = 0, ay = 0, az = 0, aw = 0; C.trauma = Math.max(0, C.trauma - cdt * 2.2);
  const k = (HIT.shake + C.trauma * C.trauma * .5) * T.shake * (+SET.camShake || 0);
  if (k > .002) {
    const t = time * 58; ax = Math.sin(t) * k * .2; ay = Math.sin(t * 1.31 + 1) * k * .17; az = Math.cos(t * .93) * k * .2; aw = Math.sin(t * .77) * k * .05;
    const m = sweep(OUT[0], OUT[1], OUT[2], OUT[0] + ax, OUT[1] + ay, OUT[2] + az, .2); ax *= m; ay *= m; az *= m;
  }
  pos[0] = OUT[0] + ax; pos[1] = OUT[1] + ay; pos[2] = OUT[2] + az;
  const vcp = Math.cos(vp), vl = Math.max(.6, C.dist);
  C.look[0] = OUT[0] + Math.sin(vy) * vcp * vl + ax * .55; C.look[1] = OUT[1] + Math.sin(vp) * vl + ay * .55 + aw; C.look[2] = OUT[2] + Math.cos(vy) * vcp * vl + az * .55;
  // 一段不搶操作的鏡頭（99-sx-fb-w3-3-spirit）：{ pos, look, k 0…1 }，從平常的鏡頭慢慢移過去、再移回來
  const fm = XX.cam && XX.cam.film; if (fm && fm.k > 0) for (let i = 0; i < 3; i++) { pos[i] += (fm.pos[i] - pos[i]) * fm.k; C.look[i] += (fm.look[i] - C.look[i]) * fm.k; }
  // no room: she turns see-through (51-hero-body.js reads HERO.near) and the lens widens
  const hd = Math.hypot(pos[0] - P.x, Math.max(0, pos[1] - P.y - 1.62, P.y - pos[1]), pos[2] - P.z); AIM.tight = damp(AIM.tight, 1 - XX.smooth(1.1, 2.2, C.dist), snapped ? 1e3 : 5, cdt || .016);
  HERO.near = P.fly ? 1 : XX.smooth(T.fadeNear, T.fadeFar, hd);
  // ---- FOV ----
  C.fovKick = Math.max(0, C.fovKick - cdt * 14);
  C.fov = damp(C.fov, T.fov + T.fovFly * flyK + T.fovSprint * LOCO.sprint + C.fovKick + T.fovTight * AIM.tight + (fm && fm.fov || 0), T.fovK, cdt);
}
// [XX hero] stage camera for the character creator (docs/modules/charcreate.md §2.2): own focus / yaw / pitch / dist / FOV,
// no 2.5 m min clamp, the normal camera collision; eased (~0.35 s). sx / sy: where the focus sits on screen (NDC offset).
// It never writes S.cam.yaw / pitch / dist, so the orbit state is unchanged when the stage hands back.
const SIDES = [0, .4, -.4, .8, -.8, 1.25, -1.25, 1.8, -1.8, 2.5, -2.5];
const STAGE = { on: false, init: false, t: { fx: 0, fy: 0, fz: 0, yaw: 0, pitch: 0, dist: 3, fov: 34, sx: 0, sy: 0 }, c: { fx: 0, fy: 0, fz: 0, yaw: 0, pitch: 0, dist: 3, fov: 34, sx: 0, sy: 0 } };
function stageSet(o) {
  if (!o) { if (STAGE.on) { STAGE.on = false; STAGE.init = false; CAMS.init = false; CAMS.fov = T.fov; } return false; }
  const t = STAGE.t, f = o.focus;
  if (f && isFinite(f[0]) && isFinite(f[1]) && isFinite(f[2])) { t.fx = f[0]; t.fy = f[1] + (+o.lift || 0); t.fz = f[2]; }
  for (const k of ['yaw', 'pitch', 'dist', 'fov', 'sx', 'sy']) if (o[k] != null && isFinite(o[k])) t[k] = +o[k];
  t.dist = clamp(t.dist, .3, 30); t.fov = clamp(t.fov, 10, 80); t.pitch = clamp(t.pitch, -1.2, 1.2);
  if (!STAGE.on || o.snap) { Object.assign(STAGE.c, t); STAGE.init = false; STAGE.k = null; STAGE.side = 0; }
  STAGE.free = !!o.free; STAGE.on = true; return true;      // free：素景攝影棚（創角頁），場上沒有東西會擋鏡頭
}
function stageTick(cdt) {
  const t = STAGE.t, c = STAGE.c, C = CAMS, k = 1 - Math.exp(-cdt * 9);
  for (const key of ['fx', 'fy', 'fz', 'pitch', 'dist', 'fov', 'sx', 'sy']) c[key] += (t[key] - c[key]) * k;
  c.yaw += angDiff(t.yaw, c.yaw) * k;
  const cp = Math.cos(c.pitch), dy = Math.sin(c.pitch); let dx = Math.sin(c.yaw) * cp, dz = Math.cos(c.yaw) * cp;
  let rx = -Math.cos(c.yaw), rz = Math.sin(c.yaw);
  const asp = (canvas.clientWidth || canvas.width || 16) / Math.max(1, canvas.clientHeight || canvas.height || 9), th = Math.tan(c.fov * PI / 360);
  // shift the look point so that the focus appears at NDC (sx, sy): look = focus - right*sx*th*asp*d - up*sy*th*d
  const ox = -c.sx * th * asp * c.dist, oy = -c.sy * th * c.dist;
  let lx = c.fx + rx * ox, ly = c.fy + oy, lz = c.fz + rz * ox;
  // the sweep starts at the focus (she stands there), not at the shifted look point, which a large sy can push below the ground (review F3), and ends at the wanted place.
  // A wall there: the free side nearest to the wanted one (she is still seen from the front), eased
  if (!STAGE.free && SOLQ && SOLQ.camNear) SOLQ.camNear(c.fx, c.fy, c.fz, c.dist + 4);
  const way = o => { if (STAGE.free) return 1; const y = c.yaw + o, a = Math.sin(y) * cp, b = Math.cos(y) * cp; return sweep(c.fx, c.fy, c.fz, c.fx - Math.cos(y) * ox - a * c.dist, c.fy + oy - dy * c.dist, c.fz + Math.sin(y) * ox - b * c.dist, .2); };
  if (STAGE.k == null || STAGE.k++ >= 12) { STAGE.k = 0; let b = STAGE.side || 0, v = Math.min(1, way(b)) - Math.abs(b) * .22 + .06; if (v < 1) for (const o of SIDES) { const w = way(o) - Math.abs(o) * .22; if (w > v) { v = w; b = o; } } STAGE.side = b; if (!STAGE.init) { STAGE.init = true; STAGE.off = b; } }
  STAGE.off = damp(STAGE.off || 0, STAGE.side || 0, 6, cdt || .016); if (Math.abs(STAGE.off) < .002) STAGE.off = 0;
  if (STAGE.off) { const y = c.yaw + STAGE.off; dx = Math.sin(y) * cp; dz = Math.cos(y) * cp; rx = -Math.cos(y); rz = Math.sin(y); lx = c.fx + rx * ox; lz = c.fz + rz * ox; }
  const free = Math.max(.25, c.dist * way(STAGE.off)); HERO.near = 1;
  // pulled in by a wall: widen the lens so that she keeps her size and her place on screen (before, a portrait equipment page
  // opened indoors showed only her legs); at the widest lens she grows, but stays where the page wants her
  let fov = c.fov;
  if (free < c.dist - .01) {
    const t2 = Math.min(Math.tan(37 * PI / 180), th * c.dist / free), s = Math.min(1, t2 * free / (th * c.dist));
    if (t2 > th) { fov = Math.atan(t2) * 360 / PI; lx = c.fx + rx * ox * s; ly = c.fy + oy * s; lz = c.fz + rz * ox * s; }
  }
  const pos = cam.pos;
  pos[0] = lx - dx * free; pos[1] = ly - dy * free; pos[2] = lz - dz * free;
  if (STAGE.free) { if (pos[1] < P.y + .06) pos[1] = P.y + .06; }
  else if (free < c.dist - .01) { const m = sweep(c.fx, c.fy, c.fz, pos[0], pos[1], pos[2], .16); pos[0] = c.fx + (pos[0] - c.fx) * m; pos[1] = c.fy + (pos[1] - c.fy) * m; pos[2] = c.fz + (pos[2] - c.fz) * m; lx = pos[0] + dx * free; ly = pos[1] + dy * free; lz = pos[2] + dz * free; }   // the wider lens moved the place: free as well?
  C.look[0] = lx; C.look[1] = ly; C.look[2] = lz; C.fov = fov; C.init = true; C.blocked = free < c.dist - .01;
}
// The engine builds its view with M4.lookAt(S.cam.pos, playerEye) and M4.persp(58°): substitute our look point / FOV there
// (the same two calls are used by the target-reticle projection, so everything stays consistent).
{
  const _lookAt = M4.lookAt, _persp = M4.persp, F0 = 58 * PI / 180;
  M4.lookAt = function (eye, tgt, up) { return _lookAt(eye, (CAMS.on && CAMS.init && eye === cam.pos) ? CAMS.look : tgt, up); };
  M4.persp = function (fov, asp, n, f) { if (CAMS.on && CAMS.init && n === .08 && f === 5000 && Math.abs(fov - F0) < 1e-6) fov = CAMS.fov * PI / 180; return _persp(fov, asp, n, f); };
}
// ---- pointer lock (optional mouse-look) ----
function setPointerLock(on) {
  SET.pointerLock = !!on; saveSettings();
  if (!on && document.pointerLockElement === canvas) safeCall('exitLock', () => document.exitPointerLock());
  return SET.pointerLock;
}
function wantLock() {
  if (!SET.pointerLock || XX.state !== 'play' || document.pointerLockElement === canvas || !canvas.requestPointerLock) return;
  try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* not allowed without a gesture */ }
}
canvas.addEventListener('pointerdown', XX.safe(e => { if (e.pointerType === 'mouse') wantLock(); }, 'player.lockDown'));
document.addEventListener('mousemove', XX.safe(e => {
  if (document.pointerLockElement !== canvas || XX.state !== 'play') return;
  const s = +SET.sens || 1;
  cam.yaw -= (e.movementX || 0) * .0026 * s;
  cam.pitch = clamp(cam.pitch - (e.movementY || 0) * .0022 * s * (SET.invertY ? -1 : 1), -1.35, .45);
}, 'player.mouseLook'));
XX.on('state', s => { if (s !== 'play' && document.pointerLockElement === canvas) safeCall('exitLock', () => document.exitPointerLock()); });
XX.bind('mouseLook', () => { const on = setPointerLock(!SET.pointerLock); const touch = document.body.classList.contains('touch'); XX.ui.toast(on ? (touch ? '滑鼠視角：開（接上滑鼠點擊畫面時生效）' : '滑鼠視角：已鎖定（點擊畫面生效，Esc 釋放）') : '滑鼠視角：拖曳模式'); if (on && !touch) wantLock(); });      // touch: a lock sends every tap to the canvas and there is no Esc, so only a real mouse click may lock
function saveSettings() { safeCall('saveSettings', () => XX.save.set('playerSettings', Object.assign({}, SET))); }
function setSetting(k, v) { if (!(k in SET)) return false; if (k === 'pointerLock') setPointerLock(v); else { SET[k] = v; saveSettings(); } return true; }

// =====================================================================================================
// 7. particle palette (lilac / pink) and what the hero's body needs from here: hover and bank
// =====================================================================================================
const LOOK = { e: -1 };
function applyLook() {        // the spirit colours of sparks, trails and board light (elPC reads EL.c / EL.w)
  if (LOOK.e >= 0) return;
  EL_LIST.push({ id: 'ling', n: '靈', ic: '✿', A: [.30, .20, .42], B: [.80, .60, .93], C: [1, .955, .985], G: [1, .62, .92], P: [.86, .62, 1], L: [1, .84, .96], d: '雲夢靈華' }); LOOK.e = EL_LIST.length - 1;
  EL_T.push({ n: '雲夢・靈華', s: '夢', rc: 0, cg: 0, sg: 0, rim: 0, sw: 1, tr: 1.25, aura: 0 });
  EL.c = { e: LOOK.e, t: EL_T.length - 1 }; EL.w = { e: LOOK.e, t: EL_T.length - 1 }; EL.link = false; EL.aura = false; EL.glow = 1;
}
function bodyTick() {
  HERO.lift = XX.soak && XX.soak.on ? XX.soak.lift + Math.sin(time * 1.6) * .012 : (HERO.raise || 0) + FX.hover + MED.w * (T.medHover + Math.sin(time * 1.6) * .03);     // casts and meditation float a little
  HERO.roll = FX.roll;                                                          // bank in flight, lean into turns
}

// =====================================================================================================
// 8. spirit FX — motes, lotus, light ribbons, speed lines (one dynamic buffer, one draw), dodge afterimages
// =====================================================================================================
const QMAX = 420, VSTR = 10;
const VB = new Float32Array(QMAX * 6 * VSTR); let vq = 0;
const G = { prog: null, vao: null, vb: null, bad: false };
const VW = { rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, dx: 0, dy: 0, dz: 1 };
function vtx(o, x, y, z, u, v, r, g, b, a, k) { VB[o] = x; VB[o + 1] = y; VB[o + 2] = z; VB[o + 3] = u; VB[o + 4] = v; VB[o + 5] = r; VB[o + 6] = g; VB[o + 7] = b; VB[o + 8] = a; VB[o + 9] = k; }
// quad a(u0,0) b(u1,0) c(u1,1) d(u0,1)
function quad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, col, a, kind, u0, u1) {
  if (vq >= QMAX || !(a > .003)) return;
  const o = vq++ * 6 * VSTR, r = col[0], g = col[1], b = col[2];
  vtx(o, ax, ay, az, u0, 0, r, g, b, a, kind); vtx(o + 10, bx, by, bz, u1, 0, r, g, b, a, kind); vtx(o + 20, cx, cy, cz, u1, 1, r, g, b, a, kind);
  vtx(o + 30, ax, ay, az, u0, 0, r, g, b, a, kind); vtx(o + 40, cx, cy, cz, u1, 1, r, g, b, a, kind); vtx(o + 50, dx, dy, dz, u0, 1, r, g, b, a, kind);
}
function sprite(x, y, z, s, col, a, kind) {
  const V = VW, rx = V.rx * s, ry = V.ry * s, rz = V.rz * s, ux = V.ux * s, uy = V.uy * s, uz = V.uz * s;
  quad(x - rx - ux, y - ry - uy, z - rz - uz, x + rx - ux, y + ry - uy, z + rz - uz, x + rx + ux, y + ry + uy, z + rz + uz, x - rx + ux, y - ry + uy, z - rz + uz, col, a, kind, 0, 1);
}
function decal(x, y, z, r, rot, col, a) {     // horizontal lotus
  const c = Math.cos(rot) * r, s = Math.sin(rot) * r;
  quad(x - c + s, y, z - s - c, x + c + s, y, z + s - c, x + c - s, y, z + s + c, x - c - s, y, z - s + c, col, a, 1, 0, 1);
}
// camera-facing strip segment between p0 and p1 (half widths w0,w1), u = along (0..1), alphas folded into one value per quad
function seg(x0, y0, z0, x1, y1, z1, w0, w1, col, a, kind, u0, u1) {
  const sx = x1 - x0, sy = y1 - y0, sz = z1 - z0, cx = (x0 + x1) * .5 - cam.pos[0], cy = (y0 + y1) * .5 - cam.pos[1], cz = (z0 + z1) * .5 - cam.pos[2];
  let nx = sy * cz - sz * cy, ny = sz * cx - sx * cz, nz = sx * cy - sy * cx; const l = Math.hypot(nx, ny, nz); if (l < 1e-6) return;
  nx /= l; ny /= l; nz /= l;
  quad(x0 - nx * w0, y0 - ny * w0, z0 - nz * w0, x1 - nx * w1, y1 - ny * w1, z1 - nz * w1, x1 + nx * w1, y1 + ny * w1, z1 + nz * w1, x0 + nx * w0, y0 + ny * w0, z0 + nz * w0, col, a, kind, u0, u1);
}
// ---- trailing light ribbons (history of two anchor points) ----
const RN = 22, RIBS = [new Float32Array(RN * 4), new Float32Array(RN * 4)]; let ribN = 0, ribT = 0;
function ribPush() {
  const c = Math.cos(P.yaw), s = Math.sin(P.yaw), h = P.fly ? .95 : 1.22, back = P.fly ? .25 : .12;
  const bob = Math.sin(time * 5.2) * .05;
  for (let k = 0; k < 2; k++) {
    const A = RIBS[k], sd = k ? 1 : -1;
    A.copyWithin(4, 0, (RN - 1) * 4);
    A[0] = P.x - s * back + c * .24 * sd; A[1] = P.y + h + bob * sd + FX.hover; A[2] = P.z - c * back - s * .24 * sd; A[3] = XX.time;
  }
  if (ribN < RN) ribN++;
}
function fxTick(dt) {
  const sp = Math.hypot(P.vx, P.vz), grounded = !P.air && !P.fly && !P.swim;
  FX.idle = grounded && sp < .4 && !(P.atk > 0) ? FX.idle + dt : 0;
  FX.dashT = Math.max(0, FX.dashT - dt);
  // roll: bank in flight, lean when running
  const turn = HERO.turn || 0;
  const rt = P.fly ? clamp(-turn * T.bank, -T.bankMax, T.bankMax) * clamp(sp / 8, 0, 1) : grounded && sp > 3 ? clamp(-turn * T.runLean, -T.runLeanMax, T.runLeanMax) : 0;
  FX.roll = damp(FX.roll, rt, P.fly ? 4.5 : 7, dt);
  FX.flyK = damp(FX.flyK, P.fly ? 1 : 0, 3, dt);
  FX.auraK = damp(FX.auraK, MED.on ? 1 : P.fly ? .75 : .5, 2.5, dt);
  FX.lotusK = damp(FX.lotusK, MED.on ? 1 : (FX.idle > 1.6 ? .34 : 0), MED.on ? 2.5 : 1.6, dt);
  // ribbons while dashing / flying fast / lunging
  const act = FX.dashT > 0 || (P.fly && sp > 6) || !!LOCO.lunge;
  ribT -= dt;
  if (act && ribT <= 0) { ribT = .022; ribPush(); }
  else if (!act && ribN > 0 && XX.time - RIBS[0][3] > T.ribbonLife) ribN = 0;
  // afterimage cadence during a dodge
  if (P.dodge > 0) { FX.ghostT += dt; if (FX.ghostT >= T.ghostGap) { FX.ghostT = 0; FX.ghostReq = 1; } }
  for (const b of FX.bursts) if (b.on) { b.t += dt; if (b.t >= b.life) b.on = false; }
  // meditation motes rising from the lotus
  if (MED.on && !(XX.hush && XX.hush.on) && rnd() < dt * 9 * qScale()) { const a = rnd() * TAU, r = .3 + rnd() * .9; sparkle(P.x + Math.cos(a) * r, P.y + .05, P.z + Math.sin(a) * r, 0, .35 + rnd() * .5, 0, rnd() < .5 ? T.colA : rnd() < .6 ? T.colB : T.colC, .02 + rnd() * .025, 1.2 + rnd(), -.15); }
}
const FXVS = `layout(location=0) in vec3 aP;layout(location=1) in vec2 aUV;layout(location=2) in vec4 aC;layout(location=3) in float aK;
out vec2 vUV;out vec4 vC;out float vK;void main(){vUV=aUV;vC=aC;vK=aK;gl_Position=uVP*vec4(aP,1.);}`;
const FXFS = `in vec2 vUV;in vec4 vC;in float vK;out vec4 o;uniform highp sampler2D uSceneD;
float xpLin(float d){return 800./(5000.08-(d*2.-1.)*4999.92);}
float xpPetal(vec2 q,float n,float r0,float r1,float rot){float r=length(q),th=atan(q.y,q.x)+rot;float u=fract(th*n/6.2831853)-.5;
 float t=clamp((r-r0)/(r1-r0),0.,1.);float w=.5*pow(max(sin(3.14159*pow(t,.72)),0.),.75);float d=w-abs(u);
 float m=step(r0,r)*step(r,r1);float inside=smoothstep(0.,.05,d)*m;float edge=smoothstep(.07,0.,abs(d))*m;
 return edge*.5+inside*(.22+.55*t*t)*(.72+.28*cos(u*12.566));}
void main(){vec2 q=vUV*2.-1.;float a=0.;vec3 c=vC.rgb;float bias=.02,soft=.35;
 if(vK<.5){float r2=dot(q,q);a=exp(-r2*4.5)*.55+exp(-r2*38.)*1.3;a*=smoothstep(1.,.6,r2);}
 else if(vK<1.5){float r=length(q);float p1=xpPetal(q,8.,.36,.97,0.),p2=xpPetal(q,8.,.15,.6,.3927),p3=xpPetal(q,6.,.03,.3,.2);
  a=p1*.8+p2+p3*.9+exp(-r*r*26.)*.7+exp(-r*r*3.2)*.22*smoothstep(1.,.5,r);
  c=mix(c,vec3(1.,.70,.90),smoothstep(.2,.95,r)*.65)+vec3(.35)*(p2+p3)*.5;bias=.3;soft=.25;}
 else if(vK<2.5){float e=max(1.-abs(q.y),0.);a=pow(e,2.2)*.5+pow(e,9.)*.9;}
 else{float e=max(1.-abs(q.y),0.);a=pow(e,3.)*sin(3.14159*vUV.x);}
 a*=vC.a;if(a<.002)discard;
 float sd=texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r;
 float k=clamp((xpLin(sd)-xpLin(gl_FragCoord.z)+bias)/soft,0.,1.);
 o=vec4(c*a*k,1.);}`;
function fxInit() {
  if (G.prog || G.bad) return !!G.prog;
  try {
    G.prog = program(FXVS, FXFS, 'xpFx');
    G.vao = gl.createVertexArray(); gl.bindVertexArray(G.vao);
    G.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, G.vb); gl.bufferData(gl.ARRAY_BUFFER, VB.byteLength, gl.DYNAMIC_DRAW);
    const st = VSTR * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, st, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, st, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, st, 20);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, st, 36);
    gl.bindVertexArray(null);
    return true;
  } catch (e) { G.bad = true; G.prog = null; XX.logErr('player.fxInit', e); return false; }
}
function buildFx() {
  vq = 0;
  // camera basis
  const cp = Math.cos(cam.pitch), dx = Math.sin(cam.yaw) * cp, dy = Math.sin(cam.pitch), dz = Math.cos(cam.yaw) * cp;
  let rx = -dz, rz = dx; const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;
  VW.rx = rx; VW.ry = 0; VW.rz = rz; VW.ux = -rz * dy; VW.uy = rz * dx - rx * dz; VW.uz = rx * dy; VW.dx = dx; VW.dy = dy; VW.dz = dz;
  const t = time, q = qScale(), px = P.x, py = P.y + FX.hover, pz = P.z;
  const vis = !P.swim && XX.state !== 'title' && !(XX.hush && XX.hush.on);      // 收斂氣息：不畫身上的蓮台、靈光與飄花
  // lotus at the feet (idle / meditation)
  if (FX.lotusK > .01 && vis) {
    const gy = P.y + .05, r = lerp(.95, 1.55, MED.w) * (1 + Math.sin(t * 1.3) * .02);
    decal(px, gy, pz, r, t * .16, T.colA, FX.lotusK * (.44 + .06 * Math.sin(t * 2.1)));
    if (MED.w > .05) decal(px, gy + .02, pz, r * 1.55, -t * .1, T.colB, MED.w * .16);
  }
  for (const b of FX.bursts) if (b.on) { const k = b.t / b.life, e = 1 - (1 - k) * (1 - k); decal(b.x, b.y, b.z, lerp(b.r0, b.r1, e), b.rot + k * .8, T.colB, Math.pow(1 - k, 1.4) * b.k * .7); }
  // orbiting motes
  if (vis && FX.auraK > .01) {
    const n = Math.max(4, Math.round(T.motes * q * (1 + MED.w * .8)));
    for (let i = 0; i < n; i++) {
      const ph = i * 2.399963, f = (t * (.1 + (i % 3) * .025) + i * .381) % 1, dir = i & 1 ? 1 : -1;
      const ang = t * (.55 + (i % 4) * .12) * dir + ph, r = .42 + .22 * Math.sin(t * .7 + ph) + MED.w * .35;
      const y = py + .15 + f * 1.75, fade = Math.sin(PI * f);
      const col = i % 3 === 0 ? T.colC : i % 3 === 1 ? T.colA : T.colB;
      sprite(px + Math.cos(ang) * r, y, pz + Math.sin(ang) * r, (.045 + (i % 5) * .012) * (1 + .25 * Math.sin(t * 5 + ph)), col, fade * FX.auraK * .8, 0);
    }
  }
  // ambient spirit aura (visual only): faint lilac-pink wisps curling round the body + a few drifting petals
  if (vis && MED.w < .6) {
    const ak = (1 - MED.w / .6) * (P.fly ? .75 : 1), NW = q < .7 ? 8 : 12, PK = [1, .70, .88], LI = [.80, .68, 1];
    for (let k = 0; k < (q < .7 ? 2 : 3); k++) {
      let lx = 0, ly = 0, lz = 0; const dir = k & 1 ? -1 : 1, ph = k * 2.1;
      const base = (t * .16 + k * .37) % 1;
      for (let i = 0; i <= NW; i++) {
        const u = i / NW, ang = t * .7 * dir + u * 2.6 * dir + ph, r = .46 + .16 * Math.sin(u * PI) + .05 * Math.sin(t * 1.3 + ph);
        const y = py + .1 + ((base + u * .42) % 1) * 1.7, x = px + Math.cos(ang) * r, z = pz + Math.sin(ang) * r;
        if (i && Math.abs(y - ly) < .5) { const w = .012 + .03 * Math.sin(PI * u); seg(lx, ly, lz, x, y, z, w, w, k === 1 ? LI : PK, ak * .26 * Math.sin(PI * (u - .5 / NW)) * Math.sin(PI * ((base + u * .42) % 1)), 2, 0, 1); }
        lx = x; ly = y; lz = z;
      }
    }
    const np = Math.round(7 * q);
    for (let i = 0; i < np; i++) {
      const h = XX.hash2(i * 3.7, 9.1), f2 = (t * (.07 + h * .05) + i * .273) % 1, ang = i * 2.4 + t * .25 + Math.sin(t * .6 + i) * .6, r = .55 + h * .9;
      sprite(px + Math.cos(ang) * r, py + 1.9 - f2 * 1.8 + Math.sin(t * 1.7 + i) * .05, pz + Math.sin(ang) * r, .028 + h * .022, i & 1 ? PK : [1, .9, .96], Math.sin(PI * f2) * ak * .6, 0);
    }
  }
  // spiral threads of light while meditating
  if (MED.w > .03 && vis) {
    const N2 = 18;
    for (let k = 0; k < 2; k++) {
      let lx = 0, ly = 0, lz = 0;
      for (let i = 0; i <= N2; i++) {
        const u = i / N2, ang = t * 1.1 * (k ? -1 : 1) + u * 4.2 + k * PI, r = .85 - u * .3, y = P.y + .15 + u * 1.9 + Math.sin(t * .8 + k) * .08;
        const x = px + Math.cos(ang) * r, z = pz + Math.sin(ang) * r;
        if (i) seg(lx, ly, lz, x, y, z, .05, .05, k ? T.colB : T.colA, MED.w * .5 * Math.sin(PI * (u - .5 / N2)), 2, 0, 1);
        lx = x; ly = y; lz = z;
      }
    }
  }
  // trailing ribbons (dash / flight)
  if (ribN > 1 && !(XX.hush && XX.hush.on)) {
    const now = XX.time, life = T.ribbonLife;
    for (let k = 0; k < 2; k++) {
      const A = RIBS[k], col = k ? T.colB : T.colA;
      for (let i = 0; i < ribN - 1; i++) {
        const o = i * 4, a0 = (now - A[o + 3]) / life, a1 = (now - A[o + 7]) / life; if (a1 >= 1) break;
        const fa = 1 - (a0 + a1) * .5, w0 = .11 * (1 - a0 * .7), w1 = .11 * (1 - a1 * .7);
        seg(A[o], A[o + 1] + a0 * .12, A[o + 2], A[o + 4], A[o + 5] + a1 * .12, A[o + 6], w0, w1, col, fa * fa * .75 * Math.min(1, i * .5 + .4), 2, 0, 1);
      }
    }
  }
  // speed lines in fast flight
  const sp = Math.hypot(P.vx, P.vz);
  if (P.fly && sp > 13.5) {
    const k = clamp((sp - 13.5) / 6, 0, 1), n = Math.round(18 * q), il = 1 / sp, fx = P.vx * il, fz = P.vz * il, sx = -fz, sz = fx;
    for (let i = 0; i < n; i++) {
      const h1 = XX.hash2(i * 1.7, 3.1), h2 = XX.hash2(i * 2.3, 7.7), h3 = XX.hash2(i * 3.1, 1.3);
      const f = ((t * (1.6 + h3) + h1 * 7) % 1), along = 16 - f * 34, ang = h2 * TAU, rr = 2.2 + h1 * 4.5, len = 2 + h3 * 3.5;
      const ox = sx * Math.cos(ang) * rr, oy = Math.sin(ang) * rr * .6 + 1.2, oz = sz * Math.cos(ang) * rr;
      seg(px + fx * along + ox, py + oy, pz + fz * along + oz, px + fx * (along - len) + ox, py + oy, pz + fz * (along - len) + oz, .018, .018, T.colC, k * .5 * Math.sin(PI * f), 3, 0, 1);
    }
  }
}
function drawPlayerFx() {
  if (!XX.game || !fxInit()) return;
  if (FX.ghostReq) { FX.ghostReq = 0; HERO.ghost && HERO.ghost(); }
  buildFx();
  if (vq > 0) {
    const p = G.prog; gl.useProgram(p); setCommon(p);
    gl.bindVertexArray(G.vao); gl.bindBuffer(gl.ARRAY_BUFFER, G.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, VB, 0, vq * 6 * VSTR);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
    gl.drawArrays(gl.TRIANGLES, 0, vq * 6);
    if (typeof stats !== 'undefined') stats.draws++;
  }
  // afterimages (51-hero-body.js)
  if (HERO.drawGhosts) HERO.drawGhosts(T.ghostLife, T.colA, T.colB);
}

// =====================================================================================================
// 9. registration, public API
// =====================================================================================================
XX.tick.push(function playerTick(dt) {
  locoTick(dt); flyTick(dt); medTick(dt); poseTick(dt); fxTick(dt); interTick(dt); bodyTick();
});
XX.lateTick.push(function playerCam(dt, raw) { camTick(dt, raw); });
XX.drawFxLate.push(function playerFx() { drawPlayerFx(); });
XX.drawUI.push(function playerUI() { interUI(); });
XX.onReady(function playerInit() {
  const sp = XX.world && XX.world.spawn;
  if (!sp || sp.pitch == null) cam.pitch = T.defaultPitch;
  if (!sp || sp.dist == null) cam.dist = T.defaultDist;
  fxInit(); applyLook();
});

XX.cam = {
  state: CAMS, settings: SET, aim: AIM,
  get enabled() { return CAMS.on; }, set enabled(v) { CAMS.on = !!v; },
  film: null, least: 0, snap() { CAMS.init = false; },
  shake(a) { CAMS.trauma = Math.min(1, CAMS.trauma + (+a || .3)); },
  kick(deg) { CAMS.fovKick = Math.max(CAMS.fovKick, +deg || 4); },
  get fov() { return CAMS.fov; },
  stage(o) { return stageSet(o); }, get staged() { return STAGE.on; }, stageState: STAGE,   // [XX hero]
  setPointerLock
};
XX.playerFx = {
  tune: T, settings: SET, setSetting,
  castPose,
  meditate, isMeditating: () => MED.on,
  lotusBurst, petals,
  afterimage() { FX.ghostReq = 1; },
  dashGlow(sec) { FX.dashT = Math.max(FX.dashT, +sec || .3); },
  hover(height, sec) { FX.hoverTo = +height || 0; FX.hoverT = +sec || .5; },
  lunge(yaw, speed, dur) { LOCO.lunge = { t: 0, dur: +dur || .15, dx: Math.sin(yaw) * Math.sign(speed || 1), dz: Math.cos(yaw) * Math.sign(speed || 1), speed: Math.abs(+speed || 4) }; },
  addInteractable, interactables: INTER.list, currentInteractable: () => INTER.cur,
  medW: () => MED.w,
  _dbg: { FX, MED, LOCO, FLY, POSE, G, LOOK }
};
