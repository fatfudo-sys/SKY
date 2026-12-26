// 99-qz-remnant.js — 青州第二批（築基）的六種敵手：古劍侍（太古劍修洞府）、噬靈蛾（夜間；洞府與紫雲外麓）、血河鬼卒（血魔分壇）、
//   雷角鹿、銀背山魈、首領紫霄雷麟（紫雲外麓）
//   · 招式照例寫在 attacks 表（70-enemies），聯機時由主持者按索引廣播；這裡只由招式的進度推出身段，鏡像（e.rep）算得出同一個結果：
//       e.guard  0..1 古劍侍的守勢          e.lift   蛾離地的高度（公尺）      e.revive 0..1 鬼卒重聚成形（平時 undefined）
//       e.charge 0..1 鹿與雷麟角上聚起的雷   e.phase  雷麟 1..3                e.daze   true = 撞昏、洩雷後的破綻
//   · 不能只靠招式表的部分都做成「永不自選」的招式（w8 0），由主持者在時機到時叫出來：反擊、重聚、飛散、洩雷。
//   · 雷麟的落雷圖形由瞄準點推出（不用亂數），所以每台電腦看到的是同一幅圖。
//   Hooks: 70 [remnant] attack.lay(e, base, foe, strikes), T.phases 兩段, pop.bossP；60 [remnant] e.beforeDeath, [beasts] e.takeHit。
//   API XX.qzRemnant { tune, types, drops, pillars(e), night() }
(() => {
  'use strict';
  const XX = window.XX;
  if (!XX || !XX.game) return;
  const ES = XX.enemySys, C = XX.combat, TL = XX.townLife, QB = XX.qzBeasts, P = S.player, PL = XX.player;
  if (!ES || !ES.net || !C || !QB) { XX.logErr && XX.logErr('qzRemnant', new Error('enemySys / combat / qzBeasts missing — 築基敵手 disabled')); return; }
  const N = ES.net, FX = XX.fx || {}, rnd = Math.random, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, floor = Math.floor, PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const TU = {
    front: .25, dot: .6, backMul: 1.35, heavy: .14, guardStag: 1.7, counterAt: 3,      // sword guard: through the raised sword, of poison and burns, from behind; one blow above this share of its hp breaks it; s it reels; blows it bears before it answers
    drainR: 7, drainEvery: .5, drain: .045, drainHeal: .02,                             // moth: m at which the thread snaps; share of the player's 內力 per beat, share of its own hp it gains
    fallT: .4, heapHp: .1, heapMul: 3, reviveHp: .45,                                             // blood soldier: hp of the heap; × damage of fire, thunder and 佛光 against it; hp it rises with
    daze: 2.2,                                                                         // s a stag that ran into something, or past everybody, stands stunned
    pillarR: 5, pillarRest: 16, grounded: 1.3, outMul: .25, outR: 1.5,                   // qilin: m within which a pillar draws the bolt; s it needs afterwards; × damage while the thunder has left it; damage from outside the arena (m past the rim)
    sectorT: 1.3, sectorWarn: 1.25, sectorTurn: 30,
    retire: 3
  };
  const st = (id, chance, stacks, dur) => ({ id, chance, stacks: stacks || 1, dur });
  const now = N.now, SELF = 'self', BOSS = 'qz_thunder_qilin', FOOT = 'qz_ziyun_foot';
  const float = (e, t, c, s, up) => { try { XX.ui.floatText(e.x, e.y + e.h + (e.airUp || 0) + .55 + (up || 0), e.z, t, c, s || 1); } catch (er) { /* hud */ } };
  const toast = t => { try { XX.ui.toast(t); } catch (er) { /* hud */ } };
  const fx = (k, o) => { try { return FX[k] ? FX[k](o) : null; } catch (er) { return null; } };
  const drop = p => ({ cancel() { if (p) p.dead = true; } });                          // a drawing that goes when its art is cancelled
  const foe = e => (e.rep ? e.tgp : e.tg) || P;                                        // whom it is after, on whichever computer
  const foeDead = f => (f === P ? PL.dead || XX.state === 'dead' : !!f.dead);
  const near = (e, r) => { const dx = P.x - e.x, dz = P.z - e.z; return dx * dx + dz * dz < r * r; };
  const busy = () => typeof parts !== 'undefined' && parts.length > 2200;
  function motes(x, y, z, n, col, r, h, up, size, kind) { if (typeof spawnPart !== 'function' || busy()) return; for (let i = 0; i < n; i++) { const a = rnd() * TAU, q = r * rnd(); spawnPart(x + cos(a) * q, y + rnd() * h, z + sin(a) * q, -sin(a) * .3, up, cos(a) * .3, col, size * (.7 + rnd() * .6), 1, .7 + rnd() * .6, kind || 3); } }
  const DUST = [.62, .56, .74], BLOOD = [.46, .05, .07], BLOOD2 = [.70, .12, .10], VOLT = [.80, .70, 1], VOLT2 = [.95, .92, 1], BRONZE = [.55, .34, .18], BRONZE2 = [.70, .47, .25];

  // the hints are given once per save
  let SV = null; const sv = () => { if (!SV) { let v = null; try { v = XX.save.get('qzRemnant', null); } catch (er) { v = null; } SV = v && typeof v === 'object' ? v : {}; } return SV; };
  XX.on('saveModeChanged', () => { SV = null; });
  function hint(k, e, t) { if (sv()[k] || !near(e, 22)) return; SV[k] = 1; try { XX.save.set('qzRemnant', SV); } catch (er) { /* storage */ } toast(t); }

  const isNight = () => (XX.day && XX.day.isNight ? XX.day.isNight() : S.tod < 5.5 || S.tod > 19.5);

  // ---------------------------------------------------------------------------------------------
  // 1. strikes laid out by hand
  // ---------------------------------------------------------------------------------------------
  // the same number on every computer: made from the point aimed at (sent rounded to centimetres)
  const seed = (F, k) => { const a = sin(Math.round(F.x * 100) * .129898 + Math.round(F.z * 100) * .78233 + (k || 0) * 3.7) * 43758.5453; return a - floor(a); };
  const inside = (e, x, z, m) => !(e.arenaR > 0) || hyp(x - e.cx, z - e.cz) < e.arenaR - m;
  const circle = (S0, base, x, z, r, delay, k, extra) => { S0.push(C.enemyStrike(Object.assign({}, base, { shape: 'circle', x, z, r, delay, dmg: base.dmg * (k || 1) }, extra || null))); };
  const skyFlash = (x, z, size) => { const y = hAt(x, z); try { FX.bolt(x + 1.2, y + 17, z + .7, x, y + .2, z, 'lightning', size); } catch (er) { /* fx */ } };

  // stag: how far the way is open. A tree, a wall or a drop ends the run early (e.bump)
  const PRB = { x: 0, y: 0, z: 0 }, QM = XX.qingming;
  function openWay(e, fx0, fz0, L) {
    for (let l = 1; l < L; l += .5) {
      const x = e.x + fx0 * l, z = e.z + fz0 * l; PRB.x = x; PRB.z = z; PRB.y = hAt(x, z);
      try { if (XX.collide) XX.collide(PRB, e.r * .6); } catch (er) { /* solid */ }
      if (hyp(PRB.x - x, PRB.z - z) > .1 || (QM && QM.blocked && QM.inPlain && QM.inPlain(x, z) && QM.blocked(x, z, PRB.y, e.r * .6))) return max(.4, l - .7);
    }
    return L;
  }
  // how far it could run at its target now: a stag on broken ground does not begin a run of a step or two
  function runWay(e) {
    const t = now(); if (t - e.wayT < .3) return e.way; e.wayT = t;
    const f = foe(e), yaw = Math.atan2(f.x - e.x, f.z - e.z), fx0 = sin(yaw), fz0 = cos(yaw); let L = 0, h = hAt(e.x, e.z);
    while (L < 5) { const x = e.x + fx0 * (L + .8), z = e.z + fz0 * (L + .8); if (!N.canStand(e.T, x, z, h, .8)) break; h = hAt(x, z); L += .8; }
    return e.way = L < 4 ? L : openWay(e, fx0, fz0, L);
  }
  function layCharge(e, base, F, S0) {
    const a = e.cur, s = e.sc, yaw = e.ayaw, fx0 = sin(yaw), fz0 = cos(yaw), L0 = hyp(e.ax - e.x, e.az - e.z), want = min(a.len * s, e.dist + 3.5), L = openWay(e, fx0, fz0, L0);
    e.hitOk = false;
    const h0 = hAt(e.ax, e.az), wall = L0 < want - .85 && (hAt(e.ax + fx0 * .8, e.az + fz0 * .8) - h0 > 1 || hAt(e.ax + fx0 * 1.6, e.az + fz0 * 1.6) - h0 > 1.9);      // a rock face stuns it; a mere slope only ends the run
    e.bump = L < L0 - .1 || wall;
    if (L < L0 - .1) { if (e.strike) e.strike.cancel(); e.ax = e.x + fx0 * L; e.az = e.z + fz0 * L; e.strike = C.enemyStrike(Object.assign({}, base, { shape: 'line', x: e.x, z: e.z, yaw, len: L + e.r + .8, w: a.w * s })); }
    if (e.strike) e.strike.s.onStrike = q => { e.hitOk = q && !(XX.isDodging && XX.isDodging()); };
    circle(S0, base, e.ax, e.az, 3.2 * s, e.windDur + a.act + .5, .6, { kb: 2, status: st('shock', .5) });      // what was gathered in the antlers discharges where it stops
  }
  // ape: the blow runs outwards as two rings of upheavals; one can stand between them
  function layRings(e, base, F, S0) {
    const s = e.sc;
    for (let w = 0; w < 2; w++) for (let k = 0; k < 6; k++) {
      const a = e.ayaw + k * PI / 3 + w * PI / 6, R = (w ? 9.4 : 5.7) * s;
      circle(S0, base, e.x + sin(a) * R, e.z + cos(a) * R, (w ? 2.1 : 1.6) * s, e.windDur + .5 + w * .5, .75, { kb: 3 });
    }
  }
  // qilin, thunder marks: three figures, each with a place to stand
  function layMarks(e, base, F, S0) {
    const q = seed(F, e.phase), pat = floor(q * 3), off = q * 40, d0 = e.windDur, sx = { kb: 1.5, status: st('shock', .35), onStrike: null };
    const mark = (x, z, r, d, k) => { if (!inside(e, x, z, .5)) return; circle(S0, base, x, z, r, d, k, { kb: 1.5, status: sx.status, onStrike: () => skyFlash(x, z, .9) }); };
    if (pat === 0) {                                        // 環: a ring; the middle is safe, until (phase 3) the last bolt falls into it
      for (let k = 0; k < 6; k++) { const a = off + k * PI / 3; mark(F.x + sin(a) * 4.8, F.z + cos(a) * 4.8, 2.2, d0, 1); }
      if (e.phase > 2) mark(F.x, F.z, 2.4, d0 + 1.15, 1);
    } else if (pat === 1) {                                 // 十字: the diagonals are safe
      mark(F.x, F.z, 2.1, d0, 1);
      for (let k = 0; k < 4; k++) { const a = off + k * PI / 2; for (let j = 1; j < 3; j++) mark(F.x + sin(a) * 4.4 * j, F.z + cos(a) * 4.4 * j, 2.1, d0 + j * .12, 1); }
    } else {                                                // 走雷: bolts that march from the beast through its target; step aside
      const a = e.ayaw; for (let k = 1; k < 9; k++) mark(e.x + sin(a) * (e.r + k * 2.6), e.z + cos(a) * (e.r + k * 2.6), 2, d0 + k * .1, 1);
    }
  }
  // qilin, storm: danger and shelter take turns round the arena, 60° each; every wave the whole wheel turns on by 30°
  const wedge = (e, base, S0, w, delay) => {
    const q = seed(AIMED(e), 9), dir = q < .5 ? 1 : -1, a0 = q * TAU + dir * w * TU.sectorTurn * PI / 180, R = (e.arenaR || 20) + 2, y = hAt(e.cx, e.cz);
    for (let k = 0; k < 3; k++) {
      const yaw = a0 + k * TAU / 3, t = fx('telegraph', { shape: 'cone', x: e.cx, z: e.cz, y, r: R, yaw, angle: 60, dur: delay, element: 'lightning', a: 1.25 }); if (t) S0.push(t);
      S0.push(C.enemyStrike(Object.assign({}, base, { shape: 'cone', x: e.cx, z: e.cz, y, yaw, r: R - .3, angle: 46, delay, quiet: true, kb: 0, onStrike: () => { for (let j = 0; j < 4; j++) { const b = yaw + (j % 2 ? .3 : -.3), d = 4 + j * (R - 6) / 4; skyFlash(e.cx + sin(b) * d, e.cz + cos(b) * d, .8); } } })));      // 46°: the hit test allows 7° on either side
    }
  };
  const AIMED = e => e.aimP || (e.aimP = { x: 0, z: 0 });
  function layStorm(e, base, F, S0) { const p = AIMED(e); p.x = Math.round(F.x * 100) / 100; p.z = Math.round(F.z * 100) / 100; e.wave = 0; wedge(e, base, S0, 0, e.windDur + .1); }
  function layFollow(e, base, F, S0) {                      // the bolt picks its victim first: a circle runs along with them
    const f = foe(e); e.locked = false; e.toPillar = -1;
    S0.push(drop(fx('circle', { follow: f, r: 2.6, element: 'lightning', style: 0, sides: 6, petals: 6, dur: e.windDur + .1, a: .9, rot: 1.5 })));
    const L = pillars(e); for (let i = 0; i < L.length; i++) if (!(e.pilT[i] > now())) S0.push(drop(fx('pillar', { x: L[i].x, z: L[i].z, r: .8, taper: .8, h: L[i].h + 1, style: 1, element: 'metal', dur: e.windDur + 1.1, a: .8 })));
  }
  function lockBolt(e) {
    const a = e.cur, f = foe(e), L = pillars(e); let x = f.x, z = f.z, bi = -1, bd = TU.pillarR;
    e.locked = true; if (!e.strikes) e.strikes = [];
    for (let i = 0; i < L.length; i++) { if (e.pilT[i] > now()) continue; const d = hyp(L[i].x - x, L[i].z - z); if (d < bd) { bd = d; bi = i; } }
    if (bi >= 0) {
      const p = L[bi], y = hAt(p.x, p.z); e.toPillar = bi; e.pilT[bi] = now() + TU.pillarRest;
      e.strikes.push(drop(fx('beam', { x0: x, y0: hAt(x, z) + .3, z0: z, x1: p.x, y1: y + p.h, z1: p.z, w: .5, style: 1, element: 'lightning', dur: 1, a: .8 })));
      e.strikes.push(C.enemyStrike({ shape: 'circle', x: p.x, z: p.z, r: 1.4, delay: 1.1, dmg: 0, quiet: true, from: e, onStrike() { try { FX.bolt(p.x + 1, y + 19, p.z + 1, p.x, y + p.h + .2, p.z, 'lightning', 1.3); FX.burst(p.x, y + p.h, p.z, 2.6, 'lightning', 1); } catch (er) { /* fx */ } } }));
    } else circle(e.strikes, { from: e, dmg: e.atk * a.mult, element: 'lightning', kb: 4, status: st('shock', .8) }, x, z, 3.2, 1.1, 1, { onStrike: () => skyFlash(x, z, 1.4) });
  }

  // ---- the copper pillars: the place's own if it tells where they stand (zone.arena.pillars / zone.pillars), else four thought up on the rim and drawn here ----
  const PIL = [];                                          // by the middle of the arena: a mirror does not carry its zone's id
  function pillarSet(e) {
    for (let i = 0; i < PIL.length; i++) if (hyp(PIL[i].x - e.cx, PIL[i].z - e.cz) < .1) return PIL[i];
    const R = e.arenaR || 20, L = [], z = ((XX.world && XX.world.zones) || []).find(o => o.arena && hyp(o.arena.x - e.cx, o.arena.z - e.cz) < 1), zf = XX.ziyunFoot; let src = z && ((z.arena && z.arena.pillars) || z.pillars), own = false;
    if (!src && z && z.id === FOOT && zf && Array.isArray(zf.pillars)) src = zf.pillars.map(p => ({ x: e.cx + p[0], z: e.cz + p[1], h: p[2] }));      // 99-qz-ziyunfoot: [dx, dz, height, …] from the middle of the basin
    if (Array.isArray(src)) for (const p of src) { const x = Array.isArray(p) ? p[0] : p && p.x, zz = Array.isArray(p) ? p[p.length - 1] : p && p.z; if (isFinite(x) && isFinite(zz) && hyp(x - e.cx, zz - e.cz) < R + 6 && L.length < 12) L.push({ x: +x, z: +zz, h: +p.h || 4 }); }
    if (!L.length) { own = true; for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; L.push({ x: e.cx + sin(a) * (R - 3), z: e.cz + cos(a) * (R - 3), h: 4 }); } }
    const q = { x: e.cx, z: e.cz, L, own }; PIL.push(q); if (PIL.length > 6) PIL.shift(); return q;
  }
  const pillars = e => pillarSet(e).L;

  // ---------------------------------------------------------------------------------------------
  // 2. types
  // ---------------------------------------------------------------------------------------------
  const DEFS = (XX.mobKit && XX.mobKit.defs) || {}, body = (m, alt) => (DEFS[m] ? m : alt);
  const TYPES = {
    qz_sword_guard: {
      name: '古劍侍', element: 'metal', hp: 1.2, atk: 1.7, def: 1.35, mdef: 1.05, speed: 4.5, r: .55, h: 2.05, dieT: 2.4, dieDis: .5, aggro: 13, reach: 2.3, stride: 2.2, model: body('swordguard', 'puppet'),
      attacks: [
        { id: 'thrust', anim: 'bite', shape: 'line', min: 0, max: 4, cd: 2.5, wind: .6, act: .18, rec: .55, mult: .95, len: 4.8, w: 1.2, lunge: 1, status: st('sword_wound', .35) },
        { id: 'wideCut', anim: 'sweep', shape: 'cone', min: 0, max: 3, cd: 4.5, wind: .8, rec: .6, mult: 1.1, r: 3.7, angle: 165, kb: 3 },
        { id: 'swordLight', anim: 'cast', shape: 'line', min: 4, max: 12, cd: 7.5, wind: 1, rec: .7, mult: 1.05, len: 13, w: 1.5, cast: true, w8: 1.3 },
        { id: 'guard', anim: 'guard', shape: SELF, min: 0, max: 6, cd: 10, wind: .35, act: 3.2, rec: .35, mult: 0, w8: 1.8, when: e => e.hp < e.hpMax * .95 },
        { id: 'counter', anim: 'sweep', shape: 'cone', min: 0, max: -9, cd: 0, wind: .5, act: .16, rec: .8, mult: 1.3, r: 3.8, angle: 130, kb: 4, w8: 0 }      // never picked: the answer to blows on its guard
      ]
    },
    qz_spirit_moth: {
      name: '噬靈蛾', element: 'poison_yin', hp: .5, atk: 1.3, def: .8, speed: 4.4, r: .5, h: .9, dieT: 1.9, dieDis: .45, aggro: 13, keep: [2.6, 4.6], stride: 2, model: body('moth', 'leafwisp'), pack: 3, assist: true, expMul: .7, night: true,
      attacks: [
        { id: 'wingcut', anim: 'bite', shape: 'cone', min: 0, max: 2.8, cd: 3, wind: .6, act: .16, rec: .5, mult: .7, r: 3, angle: 100, lunge: .8 },
        { id: 'drain', anim: 'breath', shape: SELF, min: 0, max: 5.6, cd: 9, wind: .9, act: 3, rec: .5, mult: 0, cast: true, w8: 1.6, when: e => !drained(e) },
        { id: 'dust', anim: 'cast', shape: 'circle', at: 'player', min: 1.5, max: 9, cd: 8, wind: 1.1, rec: .6, mult: .35, r: 2.6, status: st('slow', 1, 1, 2.4), cast: true },
        { id: 'flit', anim: 'cast', shape: SELF, min: 0, max: -9, cd: 0, wind: 2.6, rec: .4, mult: 0, w8: 0 }                                               // never picked: at daybreak it flies off
      ]
    },
    qz_blood_soldier: {
      name: '血河鬼卒', element: 'poison_yin', hp: .85, atk: 1.65, def: 1.1, speed: 4.9, r: .55, h: 1.9, aggro: 14, reach: 2.1, stride: 2.4, model: body('bloodsoldier', 'puppet'), pack: 2,
      attacks: [
        { id: 'chop', anim: 'sweep', shape: 'cone', min: 0, max: 2.8, cd: 2.2, wind: .6, act: .18, rec: .5, mult: .95, r: 3.2, angle: 120, lunge: .9, status: st('bleed', .3) },
        { id: 'rush', anim: 'dash', shape: 'dash', min: 4, max: 9.5, cd: 6, wind: .85, act: .26, rec: .7, mult: 1.15, len: 8.5, w: 1.6, kb: 3 },
        { id: 'bloodMist', anim: 'cast', shape: 'circle', at: SELF, min: 0, max: 3.6, cd: 9, wind: 1.05, rec: .6, mult: .9, r: 3.8, status: st('bleed', .8), cast: true },
        { id: 'rise', anim: 'rise', shape: SELF, min: 0, max: -9, cd: 0, wind: 3, act: .6, rec: .2, mult: 0, w8: 0 }                                          // never picked: follows its first fall
      ]
    },
    qz_thunder_stag: {
      name: '雷角鹿', element: 'lightning', hp: 1.1, atk: 1.75, def: 1, mdef: 1.3, speed: 7, r: .75, h: 2, aggro: 4.6, reach: 2.2, stride: 2.2, model: body('thunderstag', 'deer'),
      attacks: [
        { id: 'gore', anim: 'bite', shape: 'cone', min: 0, max: 2.8, cd: 2.3, wind: .55, act: .16, rec: .5, mult: .9, r: 3.1, angle: 90, kb: 3, lunge: 1 },
        { id: 'charge', anim: 'dash', shape: 'dash', min: 4.5, max: 14, cd: 7, wind: 1.25, act: .45, rec: .8, mult: 1.3, len: 14, w: 2, kb: 5, w8: 1.8, lay: layCharge, when: e => runWay(e) >= 4 },
        { id: 'antlerRing', anim: 'cast', shape: 'circle', at: SELF, min: 0, max: 4, cd: 9, wind: 1.1, rec: .7, mult: 1, r: 4.4, status: st('shock', .6) }
      ]
    },
    qz_silver_ape: {
      name: '銀背山魈', element: 'earth', hp: .95, atk: 1.8, def: 1.45, mdef: 1.05, speed: 5.2, r: .9, h: 2, aggro: 13, reach: 2.6, stride: 1.8, model: body('ape', 'tiger'), elite: true, sa: 2, rankBoost: .4,
      attacks: [
        { id: 'backhand', anim: 'sweep', shape: 'cone', min: 0, max: 3.2, cd: 2.6, wind: .65, rec: .55, mult: .95, r: 3.6, angle: 125, kb: 4, lunge: .9 },
        { id: 'leap', anim: 'leap', shape: 'leap', min: 4.5, max: 12, cd: 7.5, wind: 1.15, rec: .85, mult: 1.25, r: 3.2, kb: 5, shake: .3, w8: 1.5 },
        { id: 'rockThrow', anim: 'cast', shape: 'circle', at: 'player', min: 6, max: 17, cd: 6.5, wind: 1.1, fly: .65, rec: .9, mult: 1.1, r: 2.7, kb: 3, w8: 1.2 },
        { id: 'ringSlam', anim: 'slam', shape: 'circle', at: SELF, min: 0, max: 5, cd: 11, wind: 1.2, rec: 1.2, mult: 1.25, r: 3.3, kb: 6, shake: .5, w8: 1.6, lay: layRings }
      ]
    },
    qz_thunder_qilin: {
      name: '紫霄雷麟', title: '紫雲外麓之主', element: 'lightning', hp: 25, atk: 2.6, def: 1.2, mdef: 1.2, speed: 6.4, r: 1.5, h: 3, dieT: 8, dieDis: .78, aggro: 24, reach: 3.2, stride: 1.7, model: body('qilin', 'tiger'),
      boss: true, inArena: true, sa: 3, phases: [.7, .35], phaseEl: 'lightning', banner: ['紫霄雷麟', '紫雲外麓之主'], bannerEnd: ['雷息收鳴', '紫霄雷麟伏地稱服'], phaseBanner: [['引雷入地', '紫霄雷麟'], ['紫霄雷暴', '紫霄雷麟']],
      attacks: [
        { id: 'gore', anim: 'bite', shape: 'cone', min: 0, max: 3.8, cd: 2.2, wind: .7, act: .2, rec: .55, mult: .95, r: 4.4, angle: 110, lunge: 1.2, kb: 2, w8: 2 },
        { id: 'stomp', anim: 'slam', shape: 'circle', at: SELF, min: 0, max: 4.4, cd: 6.5, wind: 1.05, rec: .7, mult: 1.1, r: 5.2, kb: 5, shake: .4, status: st('shock', .3) },
        { id: 'charge', anim: 'dash', shape: 'dash', min: 5, max: 18, cd: 7.5, wind: 1.15, act: .42, rec: .8, mult: 1.25, len: 16, w: 2.6, kb: 5, chain: [0, 0, 1, 2], w8: 1.4 },
        { id: 'marks', anim: 'cast', shape: SELF, min: 0, max: 30, cd: 9, wind: 1.35, act: 1.4, rec: .5, mult: 1.05, ph: 2, w8: 2.2, lay: layMarks },
        { id: 'skyBolt', anim: 'cast', shape: SELF, min: 0, max: 30, cd: 15, wind: 1.6, act: 1.3, rec: .5, mult: 1.6, ph: 2, w8: 2.6, lay: layFollow },
        { id: 'storm', anim: 'rain', shape: SELF, min: 0, max: 30, cd: 28, wind: 2.4, act: 4.1, rec: 4.6, mult: 1.2, ph: 3, w8: 5, lay: layStorm },
        { id: 'grounded', anim: 'daze', shape: SELF, min: 0, max: -9, cd: 0, wind: .2, act: .1, rec: 3.2, mult: 0, w8: 0 }                                   // never picked: a pillar has taken its thunder
      ]
    },
    qz_thunder_cub: {                                      // only in the story 〈開飯〉: no arena, no phases, no storm. The body is .36 of the grown one; the quest enlarges it
      name: '紫霄幼麟', element: 'lightning', hp: 1.4, atk: 1.7, def: 1, mdef: 1.2, speed: 5.6, r: .55, h: 1.1, aggro: 14, reach: 1.9, stride: 1.7, model: body('qilin', 'tiger'), dieT: 6, dieDis: .78,
      attacks: [
        { id: 'gore', anim: 'bite', shape: 'cone', min: 0, max: 2.6, cd: 2.4, wind: .6, act: .18, rec: .55, mult: .9, r: 2.8, angle: 100, lunge: .9, kb: 2 },
        { id: 'stomp', anim: 'slam', shape: 'circle', at: SELF, min: 0, max: 3.2, cd: 7, wind: .95, rec: .7, mult: 1, r: 3.2, kb: 3, status: st('shock', .3) },
        { id: 'charge', anim: 'dash', shape: 'dash', min: 4, max: 11, cd: 7, wind: 1, act: .36, rec: .8, mult: 1.15, len: 10, w: 1.7, kb: 3, w8: 1.3 },
        { id: 'spark', anim: 'cast', shape: 'circle', at: 'player', min: 2, max: 12, cd: 8, wind: 1.1, rec: .6, mult: 1, r: 2.4, cast: true, status: st('shock', .5) }
      ]
    }
  };
  for (const id in TYPES) {
    const t = TYPES[id]; t.id = id; t.qz = true; t.rem = true; t.def = t.def || 1; t.mdef = t.mdef || 1; t.own = !/^(puppet|leafwisp|deer|tiger)$/.test(t.model);
    for (const a of t.attacks) { a.act = a.act || .2; if (a.w8 == null) a.w8 = 1; }
    ES.types[id] = t;
  }
  const idx = (t, id) => TYPES[t].attacks.findIndex(a => a.id === id);
  const I_COUNTER = idx('qz_sword_guard', 'counter'), I_FLIT = idx('qz_spirit_moth', 'flit'), I_RISE = idx('qz_blood_soldier', 'rise'), I_GROUND = idx(BOSS, 'grounded');

  // ---- where they live. The foot of 紫雲 is another module's: its population is filled in only when the place exists ----
  ES.tune.respawnQilin = 420;
  function settleZones() {
    const ZP = ES.zonePop || {}, Z = (XX.world && XX.world.zones) || [];
    if (!ZP[FOOT] && Z.some(z => z.id === FOOT)) ZP[FOOT] = { cap: 8, mix: [], tune: { leash: 26, giveUp: 30, respawn: 50, minSpawnDist: 14 } };
    const mix = (z, type, w, cap, o) => { const p = ZP[z]; if (!p || p.mix.some(m => m[0] === type)) return; p.mix.push(o ? [type, w, o] : [type, w]); if (cap) (p.maxOf || (p.maxOf = {}))[type] = cap; };
    mix('qz_grotto_sword', 'qz_sword_guard', 2.5, 4); mix('qz_grotto_sword', 'qz_spirit_moth', 2, 3, { night: true });
    mix('qz_blood_altar', 'qz_blood_soldier', 3, 4);
    mix(FOOT, 'qz_thunder_stag', 6, 5); if (ZP[FOOT]) ZP[FOOT].maxOf = Object.assign({ qz_frost_spirit: 1, qz_valley_tiger: 2, qz_ancient_sword: 1 }, ZP[FOOT].maxOf); mix(FOOT, 'qz_silver_ape', 1.2, 1); mix(FOOT, 'qz_spirit_moth', 5, 4, { night: true });
    const f = ZP[FOOT]; if (f && !f.boss) { f.boss = BOSS; f.bossAt = 'centre'; f.bossRespawn = 'respawnQilin'; f.bossP = 33; }
  }
  settleZones(); if (XX.onReady) XX.onReady(settleZones, 'qzRemnantZones');

  // ---------------------------------------------------------------------------------------------
  // 3. the creatures
  // ---------------------------------------------------------------------------------------------
  const cancelAll = e => { const live = e.state === 'strike'; N.cancel(e); if (live && !e.rep && XX.netmob && XX.netmob.cancel) { try { XX.netmob.cancel(e); } catch (er) { /* net */ } } };      // 70 tells the others only of broken wind-ups
  const reel = (e, t) => { e.state = 'recover'; e.stT = 0; e.recDur = t; e.cdG = now() + t + .3; };
  const curId = e => (e.cur ? e.cur.id : '');

  // ---- 古劍侍 ----
  function breakGuard(e) {
    if (curId(e) !== 'guard') return false;
    if (e.rep) C.applyStatus(e, 'stun', 1);                     // [mp] its owner hears of it as a stun, which ends the guard there
    cancelAll(e); reel(e, TU.guardStag); e.counter = false;
    float(e, '破勢', '#ffd24a', 1.3); fx('hitFlash', null);
    try { FX.hitFlash(e.x, e.y + e.h * .6, e.z, 'metal', 1.4); } catch (er) { /* fx */ }
    return true;
  }
  function guardHit(dmg, o) {                                   // this = the sword guard; before the blow counts
    const e = this; if (!(e.guard > .5) || curId(e) !== 'guard') return dmg;
    if (o && o.dot) return dmg * TU.dot;
    const al = !!o && o.slot === 'ally' && o.x != null;
    if (QB.behind(e, al ? o.x : P.x, al ? o.z : P.z)) { breakGuard(e); return dmg * TU.backMul; }
    if ((o && o.heavy) || dmg >= e.hpMax * TU.heavy) { breakGuard(e); return dmg; }
    if (!(now() - e.refT < .3)) { e.refT = now(); float(e, '格擋', '#cfd8e8', .95); try { FX.hitFlash(e.x + sin(e.yaw) * e.r, e.y + e.h * .6, e.z + cos(e.yaw) * e.r, 'metal', .8); } catch (er) { /* fx */ } }
    return dmg * TU.front;
  }
  function guardTick(e, dt) {
    const g = curId(e) === 'guard'; let to = 0;
    if (g && e.state === 'windup') { to = sst(0, 1, e.stT / (e.windDur || 1)); e.guardN = 0; e.counter = false; if (to > .3) hint('guard', e, '古劍侍舉劍守勢，正面的劍招多半被擋下，連打三下還會反擊。繞到背後，或用重招破它。'); } else if (g && e.state === 'strike') to = 1;
    if (e.counter) { e.counter = false; if (g && !e.rep && !e.cc && e.state === 'strike') { cancelAll(e); float(e, '反擊', '#ff9a55', 1.1); N.attack(e, I_COUNTER, false, foe(e)); } }
    e.guard += clamp(to - e.guard, -6 * dt, 6 * dt);
  }

  // ---- 噬靈蛾 ----
  function drained(e) { const L = ES.list, f = foe(e); for (let i = 0; i < L.length; i++) { const o = L[i]; if (o !== e && o.type === e.type && o.alive && curId(o) === 'drain' && foe(o) === f) return true; } return false; }      // one thread at a time
  function snap(e, say) { if (!e.tether) return; e.tether = false; if (say) { float(e, '靈絲斷了', '#e2c8ff', 1); try { FX.hitFlash(e.x, e.y + e.lift + .4, e.z, 'lilac', .7); } catch (er) { /* fx */ } } if (!e.rep) { cancelAll(e); reel(e, .9); } }
  function mothTick(e, dt) {
    const id = curId(e), f = foe(e), t = now(); let base = 1.55 + .28 * sin(t * 1.7 + e.seed * 20);
    if (id === 'drain' && e.state === 'strike') {
      if (e.stT < .12 && !e.pulled) { e.pulled = true; e.tether = true; e.drainT = .25; if (f === P) hint('drain', e, '噬靈蛾牽著一縷靈絲吸你的內力。退開七步，或打牠一下，靈絲就斷。'); }
      if (e.tether) {
        if (foeDead(f) || hyp(f.x - e.x, f.z - e.z) > TU.drainR) snap(e, true);
        else if ((e.drainT -= dt) <= 0) {
          e.drainT += TU.drainEvery;
          if (f === P && PL.mp > 0) { const n = min(PL.mp, (PL.mpMax || 0) * TU.drain); PL.mp -= n; if (n >= 1) { try { XX.ui.floatText(P.x, P.y + 1.7, P.z, '內力 -' + Math.round(n), '#c9a8ff', .85); } catch (er) { /* hud */ } } }
          if (!e.rep) e.hp = min(e.hpMax, e.hp + e.hpMax * TU.drainHeal);
        }
      }
    } else { e.pulled = false; e.tether = false; }
    if (id === 'dust') { base += .5; if (e.state === 'strike' && !e.landed) { e.landed = true; motes(e.ax, hAt(e.ax, e.az), e.az, 14, DUST, 2.4, 1.6, .15, .3); } else if (e.state === 'windup') e.landed = false; }
    if (id === 'wingcut' && (e.state === 'windup' || e.state === 'strike')) base = 1.2;
    let to = clamp(base, 1.2, 2);
    if (id === 'flit') { const k = e.state === 'windup' ? e.stT / (e.windDur || 1) : 1; to = 1.6 + 9 * k * k; e.lift = to; e.mist = sst(.35, 1, k); e.noLock = k > .4; if (near(e, 40) && (e.puffT -= dt) <= 0) { e.puffT = .12; motes(e.x, e.y + e.lift, e.z, 1, DUST, .5, .5, -.2, .04, 5); } if (!e.rep && e.state !== 'windup') { ES.remove(e); return; } }
    else { e.mist = 0; e.noLock = false; if (!e.rep && !e.aggro && !e.cc && e.state !== 'return' && !isNight()) { if ((e.dayT += dt) > 2 + e.seed * 6) { e.passive = true; N.attack(e, I_FLIT, false, f); } } else e.dayT = 0; }      // daylight: those not fighting leave
    e.lift += clamp(to - e.lift, -4 * dt, 4 * dt);
  }
  const THREAD = [.72, .50, 1];
  function mothDraw(e, A, K) {
    const id = curId(e); if (id !== 'drain') return; const f = foe(e), wu = e.state === 'windup'; if (!wu && !e.tether) return;
    const x1 = e.x + sin(e.yaw) * .3, y1 = e.y + e.lift + e.h * .45, z1 = e.z + cos(e.yaw) * .3, x0 = f.x, y0 = (f.y != null ? f.y : e.y) + 1.15, z0 = f.z, n = 34, t = now(), k = wu ? clamp(e.stT / (e.windDur || 1), 0, 1) : 1;
    for (let i = 0; i < n; i++) {                                // winding up, the feeler grows out of the moth; then light runs back along it
      const u = (i + .5) / n; if (wu && u < 1 - k) continue;
      const w = sin(u * PI) * .16, x = x0 + (x1 - x0) * u + sin(u * 9 + t * 5) * w, y = y0 + (y1 - y0) * u + sin(u * 7 - t * 4) * w - sin(u * PI) * .22, z = z0 + (z1 - z0) * u + cos(u * 9 + t * 5) * w, p = wu ? .35 : .5 + .5 * sin(u * 16 - t * 14), s = .012 + .026 * p;
      K.gat(K.SPH, x, y, z, s, s, s, THREAD, .5 + p, .55 + .4 * p);
    }
  }

  // ---- 血河鬼卒 ----
  const PURGE = { fire: 1, lightning: 1, holy_zen: 1 };
  const heap = e => curId(e) === 'rise' && e.state === 'windup';
  function soldierHit(dmg, o) { const e = this; if (e.revive == null) return dmg; const el = (o && o.element) || e.lastEl0 || ''; return heap(e) && PURGE[el] ? dmg * TU.heapMul : dmg; }
  function firstFall(o) {                                       // this = the soldier, on its owner's computer: true = not dead yet
    const e = this; if (e.risen || e.summon || !(now() - e.lastT < .06)) return false;      // lastT: only a blow in the fight, not a script that removes it
    if (PURGE[e.lastEl]) { float(e, '血煞散盡', '#ffd9a0', 1.05); return false; }
    e.risen = true; e.hp = max(1, Math.round(e.hpMax * TU.heapHp)); C.removeStatus(e, '*'); e.kvx = e.kvz = 0;
    cancelAll(e); e.cc = false; e.frozen = false; e.statusImmune = true; e.revive = 0; e.invuln = 1; e.sealed = true;      // the rest of the same flurry does not finish the heap
    N.attack(e, I_RISE, false, foe(e));
    float(e, '血身未散', '#ff8a7a', 1.1);
    return true;
  }
  function soldierTick(e, dt) {
    const up = curId(e) === 'rise'; if (up) e.risen = true;                          // [mp] on mirrors too: whoever takes the place over knows that it has fallen once
    if (up && e.state === 'windup') {
      const u = e.stT / (e.windDur || 1); if (e.revive == null || !e.wasUp) { motes(e.x, e.y, e.z, 14, BLOOD2, 1, .8, .5, .05, 5); hint('heap', e, '血河鬼卒倒下還會重聚。趁它是一灘血泥，再補一記；用火、雷、佛光了結，它就起不來。'); }
      e.revive = .82 * sst(.72, 1, u); e.statusImmune = true; e.wasUp = true; e.invuln = e.stT < TU.fallT ? 1 : 0;
      if (near(e, 40) && (e.puffT -= dt) <= 0) { e.puffT = .12; motes(e.x, e.y + .1, e.z, 1, u > .7 ? BLOOD2 : BLOOD, .9, .2 + u, .35 + u * .6, .045, 5); }
    } else if (up && e.state === 'strike') {
      e.revive = .82 + .18 * min(1, e.stT / (e.actDur || .5));
      if (!e.rep && e.wasUp) { e.hp = max(e.hp, Math.round(e.hpMax * TU.reviveHp)); float(e, '重聚', '#ff8a7a', 1); try { FX.ring({ x: e.x, y: e.y + .1, z: e.z, r: 1.8, element: 'danger', dur: .45 }); } catch (er) { /* fx */ } }
      e.wasUp = false;
    } else if (e.revive != null) {
      if (e.wasUp && !e.rep) e.hp = max(e.hp, Math.round(e.hpMax * TU.reviveHp));      // broken off by something else (its target fell): it stands up all the same
      e.wasUp = false; e.revive = min(1, e.revive + dt * 2.5); if (e.revive >= 1) { e.revive = undefined; e.statusImmune = false; }
    }
    if (e.sealed && !heap(e)) { e.sealed = false; e.invuln = 0; } else if (heap(e)) e.sealed = true;
    if (e.risen && e.state === 'idle' && e.hp >= e.hpMax) e.risen = false;      // back home and whole again
  }
  const HEAPC = [BLOOD, [.34, .03, .05], [.55, .50, .44]];
  function soldierDraw(e, A, K) {                               // only when a borrowed body stands in: the pool it lies in
    if (e.T.own || e.revive == null || e.revive >= 1) return; const k = 1 - e.revive * .8, s = e.sc;
    K.T(e.x, e.y, e.z); K.RY(e.seed * 6);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = (i ? .2 + i * .07 : 0) * s; K.at(K.SPH, cos(a) * r, .06, sin(a) * r, (.42 - i * .022) * k * s, (.20 - i * .012) * k * s, (.36 - i * .02) * k * s, HEAPC[i % 3], .1); }
  }

  // ---- 雷角鹿 ----
  const volt = (e, y, n, r) => { motes(e.x + sin(e.yaw) * e.r * .9, e.y + y, e.z + cos(e.yaw) * e.r * .9, n, rnd() < .5 ? VOLT : VOLT2, r, .5, .4, .03, 5); };
  function stagTick(e, dt) {
    const id = curId(e), wu = e.state === 'windup', sk = e.state === 'strike', p = wu ? clamp(e.stT / (e.windDur || 1), 0, 1) : 1; let to = 0;
    if (id === 'charge') {
      if (wu) { to = .3 + .7 * sst(0, .8, p); e.ranOut = false; }
      else if (sk) { to = 1; if (e.bump && !e.rep && !e.ranOut && foe(e) !== P) e.hitOk = false; }
      else if (e.state === 'recover' && !e.ranOut) {
        e.ranOut = true; const f = foe(e); if (f !== P) e.hitOk = onLine(e, f);
        if (e.bump || !e.hitOk) { e.daze = true; e.recDur = TU.daze; e.cdG = max(e.cdG, now() + TU.daze + .2); float(e, e.bump ? '撞昏了' : '衝過頭了', '#ffe28a', 1.1); fx('circle', { follow: e, oy: e.h + .2, r: e.r * 1.4, style: 7, element: 'holy_zen', dur: TU.daze, a: 1.1, rot: 3, lift: 0 }); hint('daze', e, '雷角鹿蓄滿了雷才衝。讓牠撲空或撞上樹石，牠會昏上兩秒。'); }
      }
    } else if (id === 'antlerRing') to = wu ? sst(0, .8, p) : sk ? 1 : 0;
    else if (e.aggro) to = .22;
    else if (!e.passive && near(e, 9.5) && !PL.dead && (e.state === 'idle' || e.state === 'wander')) {      // a warning before it takes offence
      to = near(e, 7) ? .5 : .3; e.state = 'idle'; e.stT = min(e.stT, .5); let d = Math.atan2(P.x - e.x, P.z - e.z) - e.yaw; d -= TAU * Math.round(d / TAU); if (!e.rep) e.yaw += clamp(d, -3 * dt, 3 * dt);
      if (to > .4) hint('stag', e, '雷角鹿低頭刨地，角上生雷。牠不先惹人，再靠近就要動手了。');
    }
    if (e.state !== 'recover') e.daze = false;
    e.charge += clamp(to - e.charge, -2.6 * dt, (id ? 2.4 : 1) * dt);
    if (e.charge > .25 && near(e, 45) && (e.puffT -= dt) <= 0) { e.puffT = .26 - .2 * e.charge; volt(e, e.h * .9, 1, .5); }
  }
  function onLine(e, f) { const dx = e.ax - e.sx, dz = e.az - e.sz, l = hyp(dx, dz) || 1, t = clamp(((f.x - e.sx) * dx + (f.z - e.sz) * dz) / l, 0, l + e.r + .8), a = e.cur; return hyp(f.x - e.sx - dx / l * t, f.z - e.sz - dz / l * t) < (a && a.w ? a.w * e.sc * .5 : 1) + .6; }

  // ---- 紫霄雷麟 ----
  function qilinHit(dmg, o) {
    const e = this, al = !!o && o.slot === 'ally' && o.x != null, x = al ? o.x : P.x, z = al ? o.z : P.z;
    if (e.arenaR > 0 && hyp(x - e.cx, z - e.cz) > e.arenaR + TU.outR) { if (!(now() - e.refT < 1.2)) { e.refT = now(); float(e, '雷光護體', '#c9a8ff', 1); hint('out', e, '站在雷壇外頭打牠，十成力只剩兩成半。進壇來。'); } return dmg * TU.outMul; }
    return e.daze ? dmg * TU.grounded : dmg;
  }
  function qilinTick(e, dt) {
    const id = curId(e), a = e.cur, wu = e.state === 'windup', sk = e.state === 'strike', p = wu ? clamp(e.stT / (e.windDur || 1), 0, 1) : 1; let to = !e.aggro ? .1 : e.phase >= 3 ? .55 : e.phase >= 2 ? .35 : .15;
    if (id === 'marks') to = wu ? .3 + .7 * p : sk ? .8 : to;
    else if (id === 'skyBolt') {
      to = 1;
      if (wu) { if (p < .2) hint('pillar', e, '雷麟的天雷先盯人再落下。跑到壇邊的銅柱旁，讓銅柱替你接這一記，牠會洩了雷氣。'); }
      else if (sk && !e.locked) lockBolt(e);
      else if (e.state === 'recover' && e.toPillar >= 0) { e.toPillar = -1; if (!e.rep) N.attack(e, I_GROUND, false, foe(e)); }
    } else if (id === 'storm') {
      to = sk ? 1 - .5 * e.stT / (e.actDur || 1) : wu ? .4 + .6 * p : 0;
      if (wu && !e.rooted) { const k = sst(0, .45, p); e.x = e.sx + (e.cx - e.sx) * k; e.z = e.sz + (e.cz - e.sz) * k; N.settle(e); if (p < .1) hint('storm', e, '雷暴把整座雷壇分成六塊，三塊落雷，三塊無事。雷區每次轉三十度，跟著空處走。'); }
      if (sk) { const w = 1 + floor(e.stT / TU.sectorT); if (w > e.wave && w < 4) { e.wave = w; if (!e.strikes) e.strikes = []; wedge(e, { from: e, dmg: e.atk * a.mult, element: 'lightning', status: st('shock', .4) }, e.strikes, w, TU.sectorWarn); } }
      if (e.state === 'recover' && !e.daze) spent(e, e.recDur, '雷息耗盡');
    } else if (id === 'grounded') { to = 0; if (e.state === 'recover' && !e.daze) spent(e, e.recDur, '雷入銅柱'); }
    else if (id === 'charge' && (wu || sk)) to = max(to, .5);
    if (e.state !== 'recover') e.daze = false;
    if (e.daze) to = 0;
    e.charge += clamp(to - e.charge, -2.2 * dt, 1.6 * dt);
    if (e.charge > .2 && near(e, 60) && (e.puffT -= dt) <= 0) { e.puffT = .2 - .14 * e.charge; volt(e, e.h * .85, 1, .8); }
  }
  function spent(e, t, say) { e.daze = true; float(e, say, '#ffe28a', 1.35); fx('circle', { follow: e, oy: .06, r: e.r * 2, style: 7, element: 'holy_zen', dur: t, a: 1, rot: 2, lift: 0 }); if (e.y != null) motes(e.x, e.y + .3, e.z, 12, VOLT, 1.6, 1.4, .8, .035, 5); }
  function qilinDraw(e, A, K) {                                 // stand-in pillars where the place has none of its own; a pillar that has drunk a bolt glows until it can take another
    const q = pillarSet(e); if (!q.own && !e.aggro) return; const t = now();
    for (let i = 0; i < q.L.length; i++) {
      const b = q.L[i], y = b.y != null ? b.y : (b.y = hAt(b.x, b.z)), hot = e.pilT[i] > t ? (e.pilT[i] - t) / TU.pillarRest : 0;
      if (q.own) {
        K.at(K.CYL, b.x, y + .2, b.z, .75, .35, .75, BRONZE); K.at(K.CYL, b.x, y + 1.9, b.z, .3, 1.8, .3, BRONZE2, hot * .4);
        for (let j = 0; j < 3; j++) K.at(K.CYL, b.x, y + .9 + j * 1.15, b.z, .42, .09, .42, BRONZE, hot * .7);
        K.at(K.SPH, b.x, y + 3.95, b.z, .42, .42, .42, BRONZE2, .1 + hot);
      }
      if (hot > 0) K.gat(K.SPH, b.x, y + b.h, b.z, .7 + .2 * sin(t * 9 + i), .7, .7, VOLT, 1, .5 * hot);
    }
  }
  // it is beaten, not killed: it lies down, stays a while with its head on the ground, then fades into the mist of the mountain
  // (T.dieT / T.dieDis: down by about 5 s, dissolving after 6)
  XX.on('bossEnd', (e, won) => {
    if (!won || !e || e.type !== BOSS) return;
    if (near(e, 60)) toast(e.credit === false ? '雷麟收起角上的雷，伏地低首，認了輸。' : '雷麟收起角上的雷，伏地低首，把一片舊鱗推到你腳邊。它認了輸，你也沒有再出手。');
  });
  function cubTick(e, dt) { const w = e.state === 'windup', to = e.cur && (w || e.state === 'strike') ? (e.cur.id === 'spark' ? 1 : .55) : e.aggro ? .25 : .1; e.charge += clamp(to - e.charge, -1.8 * dt, 1.8 * dt); if (e.charge > .3 && near(e, 45) && (e.puffT -= dt) <= 0) { e.puffT = .3 - .2 * e.charge; volt(e, e.h * .9, 1, .4); } }

  const TICK = { qz_sword_guard: guardTick, qz_spirit_moth: mothTick, qz_blood_soldier: soldierTick, qz_thunder_stag: stagTick, qz_silver_ape: QB.rock.tick, qz_thunder_qilin: qilinTick, qz_thunder_cub: cubTick };
  const HIT = { qz_sword_guard: guardHit, qz_blood_soldier: soldierHit, qz_thunder_qilin: qilinHit };
  TYPES.qz_spirit_moth.extra = mothDraw; TYPES.qz_blood_soldier.extra = soldierDraw; TYPES.qz_silver_ape.extra = QB.rock.draw; TYPES[BOSS].extra = qilinDraw;

  // onHit of 70 is called on the owner for its own blows and for those sent in by others
  function hitWrap(e) {
    const f0 = e.onHit;
    e.onHit = function (dealt, info) {
      if (!this.rep && this.alive && info) {
        this.lastEl = info.element || ''; this.lastT = now();
        if (this.type === 'qz_blood_soldier' && heap(this)) { this.fl = min(1, this.fl + .5); return; }      // a heap does not flinch
        if (dealt > 0 && !info.dot) {
          if (this.type === 'qz_spirit_moth' && this.tether) snap(this, true);
          else if (this.type === 'qz_sword_guard' && this.guard > .5 && curId(this) === 'guard' && ++this.guardN >= TU.counterAt) this.counter = true;
        }
      }
      return f0.call(this, dealt, info);
    };
  }
  XX.on('enemySpawn', e => {
    if (!e || !e.T || !e.T.rem) return;
    e.lift = e.type === 'qz_spirit_moth' ? 1.5 : 0; e.airUp = e.lift; e.mist = 0; e.guard = 0; e.guardN = 0; e.counter = false; e.charge = 0; e.daze = false; e.revive = undefined; e.risen = false; e.wasUp = false; e.sealed = false; e.lastEl = ''; e.lastT = -9;
    e.tether = false; e.pulled = false; e.drainT = 0; e.dayT = 0; e.puffT = 0; e.refT = -9; e.landed = false; e.rockT = -9; e.bump = false; e.way = 0; e.wayT = -9; e.hitOk = false; e.ranOut = false; e.wave = 0; e.locked = false; e.toPillar = -1; e.noLock = false;
    if (e.type === BOSS) e.pilT = new Float64Array(12);
    if (HIT[e.type]) e.takeHit = HIT[e.type];
    if (e.type === 'qz_blood_soldier') e.beforeDeath = firstFall;
    hitWrap(e);
  });
  XX.on('enemyHit', (e, dealt) => { if (e && e.rep && e.tether && dealt > 0 && !e.hitDot) snap(e, true); });      // the thread breaks at once on the screen of whoever hit it

  // nightfall in a full place: a few idle ones out of sight make room, or no moth would ever come (caps stay as they are)
  let roomT = 0; const roomed = {};
  function makeRoom(dt) {
    if ((roomT -= dt) > 0) return; roomT = 3; const night = isNight();
    for (const z of ['qz_grotto_sword', FOOT]) {
      const zs = N.zst[z], pop = ES.zonePop[z]; if (!night) { roomed[z] = 0; if (zs) zs.next = null; continue; } if (!zs || !pop || !zs.filled || roomed[z] >= TU.retire || zs.n < pop.cap) continue;
      let moths = 0, pick = null; for (const e of ES.list) { if (e.zone !== z) continue; if (e.T.night) moths++; else if (!pick && !e.rep && !e.aggro && !e.boss && !e.elite && e.state !== 'return' && e.dist > 24 && !(XX.sphereVisible && XX.sphereVisible(e.x, e.y + 1, e.z, 2))) pick = e; }
      if (moths < 3 && pick) { ES.remove(pick); zs.next = 'qz_spirit_moth'; roomed[z] = (roomed[z] | 0) + 1; }
    }
  }

  XX.reg('tick', function qzRemnantTick(dt) {
    if ((XX.state !== 'play' && XX.state !== 'dead') || !(dt > 0)) return;
    if (ES.tune.spawner) makeRoom(dt);
    const L = ES.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const e = L[i], f = e && TICK[e.type]; if (!f || !e.alive || e.state === 'dead') continue;
      f(e, dt);
      if (e.lift > 0) { if (e.T.own) e.airUp = e.lift; else if (e.alive) e.air = e.lift; }
      if (e.noLock && XX.target && XX.target() === e) XX.lockOff();
    }
  }, 'qzRemnantTick');

  // ---------------------------------------------------------------------------------------------
  // 4. what they leave
  // ---------------------------------------------------------------------------------------------
  const ITEMS = {
    mothDust: { name: '噬靈鱗粉', kind: 'mat', sell: 26, desc: '噬靈蛾翅上抖落的鱗粉，灰裡透紫，沾在手上會悄悄吸走一點靈氣。可入煉氣聚靈丹' },
    thunderAntler: { name: '雷紋鹿角', kind: 'mat', sell: 45, desc: '雷角鹿脫落的角，紋路如閃電，夜裡會輕輕作響。結金丹的引雷之材' },
    qilinScale: { name: '紫霄麟甲', kind: 'mat', sell: 160, desc: '紫霄雷麟認輸後留下的舊鱗，握久了掌心發麻。可代秘境主藥入結金丹' },
    swordRelic: { name: '古劍殘片', kind: 'mat', sell: 30, desc: '古劍侍佩劍的碎片，斷口仍有劍意。回爐可取庚金神鐵' },
    bloodSigil: { name: '血河令', kind: 'mat', sell: 34, desc: '血魔殿餘孽的腰牌，正面一道河，背面沒有名字。令上血煞可煉成血蠶神絲' }
  };
  if (TL && TL.items) for (const k in ITEMS) if (!TL.items[k]) TL.items[k] = ITEMS[k];
  const DROPS = { qz_sword_guard: [['swordRelic', .4]], qz_spirit_moth: [['mothDust', .45]], qz_blood_soldier: [['bloodSigil', .38]], qz_thunder_stag: [['thunderAntler', .4]], qz_silver_ape: [['tr_20', .5], ['tr_21', .35]],
    qz_thunder_qilin: [['qilinScale', 1], ['thunderAntler', .6], ['tr_47', .35], ['tr_23', .25], ['@dan', 1], ['@dan2', .35]] };
  const DAN = { '@dan': ['tr_10', 'tr_12'], '@dan2': ['mj_moonice', 'mj_corefire'] };                 // 結金丹的四味主藥：秘境以外的另一條來路
  XX.on('enemyKilled', e => {
    try {
      const D = e && DROPS[e.type]; if (!D || e.summon || e.tower || !TL || !TL.give) return; let up = 1.35;
      for (const d of D) {
        if (rnd() >= min(1, d[1] * (e.rank >= 3 && !e.boss && !e.T.elite ? 1.6 : 1))) continue;
        const id = DAN[d[0]] ? DAN[d[0]][floor(rnd() * 2)] : d[0]; if (!TL.items[id] || !TL.give(id, 1, XX.stars ? XX.stars.drop(e) : 0)) continue;
        XX.ui.floatText(e.x, e.y + e.h * .6 + up, e.z, TL.iname(id), '#cfe8c0', .85); up += .45;
      }
    } catch (er) { XX.logErr('qzRemnant.drop', er); }
  });

  XX.qzRemnant = { tune: TU, types: TYPES, drops: DROPS, pillars, breakGuard, night: isNight, isHeap: heap, zones: settleZones };
})();
