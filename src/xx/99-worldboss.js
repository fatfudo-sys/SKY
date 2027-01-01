// 99-worldboss.js — 地區世界首領（光柱・宗門援軍・無盡小妖）
//   每隔數分鐘，某一野外地區降下一頭「妖王」：沿用既有妖獸模型放大（不新增建模），血量極厚。
//   · 光柱：首領所在處升起一道數百丈的光柱（XX.fx.pillar 持續刷新），小地圖亦有標記。
//   · 小妖：與首領交戰時，其身邊每隔數息湧出一批小妖（上限 8 隻），首領不死不休。
//   · 宗門援軍：已入雲夢宗者交戰數息後，宗門派弟子御劍來援（2–4 人，依首領強度），自動攻擊首領與小妖。
//   · 擊殺：豐厚修為、靈石、兩件裝備、玄元靈乳，機率紫府蓮心。
//   API XX.worldBoss { state, spawn(i, near), despawn(), allies(), regions, tune }
(() => {
  'use strict';
  const XX = window.XX;
  if (!XX || !XX.game) return;
  const ES = XX.enemySys, C = XX.combat;
  if (!ES || !ES.spawn || !C) { XX.logErr && XX.logErr('worldBoss', new Error('enemySys / combat missing — world boss disabled')); return; }
  const PL = XX.player, P = S.player, TAU = Math.PI * 2, hyp = Math.hypot, rnd = Math.random;
  const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
  const banner = (a, b) => { try { XX.ui.banner(a, b); } catch (e) { /* hud */ } };
  const flt = (x, y, z, t, c, s) => { try { XX.ui.floatText(x, y, z, t, c || '#fff1c8', s || 1); } catch (e) { /* hud */ } };
  const gY = (x, z) => { let y = 0; try { y = XX.groundY(x, z); } catch (e) { y = 0; } return isFinite(y) ? y : 0; };
  const RLM = () => (XX.realm && XX.realm.ready ? XX.realm : null);
  const pP = () => { const r = RLM(); return r ? r.P() : Math.max(1, (PL.lv | 0) / 3); };
  const now = () => XX.time;
  const NM = () => XX.netmob || null;
  const mine = () => !NM() || NM().wbMine();              // 官方 MMOG：全頻道同一隻首領，由一位玩家的電腦驅動
  const nearD = e => (NM() ? NM().nearDist(e) : PL.dead ? 1e9 : hyp(P.x - e.x, P.z - e.z));

  // ---------------------------------------------------------------------------------------------
  // regions: zone id → boss model (existing type, scaled) + minion pool
  // ---------------------------------------------------------------------------------------------
  const REG = [
    { zone: 'forestDeep', type: 'gumu', name: '萬年古木妖王', minion: ['huilang', 'mozhu'], el: 'wood' },
    { zone: 'forestW', type: 'huilang', name: '青冥狼王', minion: ['huilang', 'qinghu'], el: 'wood' },
    { zone: 'bamboo', type: 'zhuling', name: '竹海靈主', minion: ['zhuling', 'qinghu'], el: 'wood' },
    { zone: 'shrineWood', type: 'shichan', name: '千年石蟾', minion: ['shichan', 'yezhu'], el: 'earth' },
    { zone: 'maple', type: 'chilang', name: '焚天赤狼王', minion: ['chilang', 'fengyao'], el: 'fire' },
    { zone: 'coldPool', type: 'hanjiao', name: '寒潭老蛟', minion: ['bingpo', 'hanjiao'], el: 'water' },
    { zone: 'swordRoad', type: 'shikui', name: '鎮道石傀王', minion: ['jiankui', 'shikui'], el: 'metal' },
    { zone: 'north', type: 'yezhu', name: '後山豬魔', minion: ['yezhu', 'mozhu'], el: 'earth' }
  ];
  const TU = {
    first: 150, gapMin: 300, gapMax: 450,   // s: first boss after entering play; gap after one ends
    idle: 900,                              // s: an unfought boss leaves
    scale: 2.45,                            // × the rank-6 (領主) size 1.72 → ≈ 4.2× the base model
    hpStd: 120, atkK: 1.25,                 // hp = 120 standard monsters of its P (any model); atk on top of the 領主 rank (×1.88)
    pAdd: 1.5,                              // P above the zone's top / the player's
    engageR: 38, leaveR: 120, leaveT: 45,
    waveT: 8, waveN: 2, minionCap: 8,
    allyDelay: 3.5, allyHit: .17,           // ally hit = allyHit × a standard monster's hp at the player's P
    pillarT: 1.4
  };

  const W = { boss: null, reg: null, t0: 0, next: -1, engaged: false, farT: 0, waveCd: 0, pillarCd: 0, allyT: -1, byeT: -1, allies: [], minions: [], hits: 0, kills: 0 };

  function zoneOf(id) { const zs = (XX.world && XX.world.zones) || []; for (const z of zs) if (z.id === id) return z; return null; }
  function zoneTop(z) { const lv = z && z.lv; return lv ? +lv[1] || +lv[0] || 1 : 1; }
  function canFight() { const r = RLM(); return !r || !r.isMortal || !r.isMortal(); }
  function sectJoined() { try { const RL = XX.route && XX.route.life; return !!(RL && RL.joined && RL.joined()); } catch (e) { return false; } }

  // ---------------------------------------------------------------------------------------------
  // spawn / despawn
  // ---------------------------------------------------------------------------------------------
  // not on top of somebody who lives here (霜兒 at the pool, the gatherers of 後山 ...)
  function people(x, z) { const L = (XX.playerFx && XX.playerFx.interactables) || []; for (const o of L) if (/^(ppl_|spar_|ch1_|bond|saga_[pr]:)/.test(o.id || '') && hyp(o.x - x, o.z - z) < 16) return true; return false; }
  function spotIn(z, reg) {
    const T = ES.types[reg.type];
    for (let i = 0; i < 24; i++) {
      const a = rnd() * TAU, d = (z.r || 30) * (.15 + rnd() * .35), x = z.x + Math.sin(a) * d, zz = z.z + Math.cos(a) * d, y = gY(x, zz);
      if ((y > -30 || (T && T.swim)) && (i > 15 || !people(x, zz))) return { x, z: zz };
    }
    return { x: z.x, z: z.z };
  }
  function spawnBoss(idx, near) {
    if (W.boss) despawn(true);
    let reg = REG[idx != null ? ((idx | 0) % REG.length + REG.length) % REG.length : (rnd() * REG.length) | 0], z = zoneOf(reg.zone);
    if (!z) { const ok = REG.filter(r => zoneOf(r.zone)); if (!ok.length) return null; reg = ok[(rnd() * ok.length) | 0]; z = zoneOf(reg.zone); }
    let at = null;
    if (near) for (let i = 0; i < 16 && !at; i++) {    // debug / test: on solid ground around the player
      const a = (P.yaw || 0) + i * .8, x = P.x + Math.sin(a) * 16, zz = P.z + Math.cos(a) * 16;
      if (Math.abs(gY(x, zz) - P.y) < 4) at = { x, z: zz };
    }
    if (!at) at = spotIn(z, reg);
    setup(reg, z);
    const p = Math.round(Math.max(zoneTop(z), pP()) * 100 + TU.pAdd * 100) / 100;
    const e = ES.spawn(reg.type, at.x, at.z, { p, rank: 6, prefix: false, scale: TU.scale });
    if (!e) return null;
    e.nk = 'wb'; e.name = reg.name; e.title = '世界首領・' + (z.name || ''); e.wb = true;
    let std = 0; try { std = ES.stats({ hp: 1, atk: 1, def: 1, mdef: 1 }, p, false).hp; } catch (er) { std = 0; }
    if (std > 0) e.hpMax = e.hp = Math.round(std * TU.hpStd); e.atk = +(e.atk * TU.atkK).toFixed(1);
    e.leash = 70; e.giveUp = 80; e.noKb = true; e.ccImmune = true; e.sa = Math.max(e.sa | 0, 2);
    e.exp = Math.round(e.exp * 2); e.stones = Math.round(e.stones * 2);
    e.cmf = Object.assign({}, e.cmf || {}, { rim: 1.25, crown: 3 });
    W.boss = e;
    herald(e, reg, z);
    return e;
  }
  function setup(reg, z) { if (W.allies.length) alliesLeave(true); W.reg = reg; W.zone = z; W.t0 = now(); W.engaged = false; W.farT = 0; W.waveCd = 2; W.pillarCd = 0; W.allyT = -1; W.hits = 0; W.kills = 0; }
  function herald(e, reg, z) {
    banner('世界首領現世', reg.name + '・' + (z.name || ''));
    toast('【天象異變】' + (z.name || '野外') + ' 光柱沖霄——' + reg.name + ' 現世！' + (sectJoined() ? '宗門將派弟子馳援。' : ''));
    XX.emit('worldBossSpawn', e, reg.zone);
  }
  // another player's computer runs the boss: this is its local copy
  function adopt(e, i) {
    const reg = REG[i]; if (!reg || W.boss === e) return;
    if (W.boss) despawn(true);
    const z = zoneOf(reg.zone) || { id: reg.zone, name: '' };
    e.wb = true; e.leash = 70; e.giveUp = 80; e.noKb = true; e.ccImmune = true; e.sa = Math.max(e.sa | 0, 2); e.cmf = Object.assign({}, e.cmf || {}, { rim: 1.25, crown: 3 });
    setup(reg, z); W.boss = e; herald(e, reg, z);
  }
  function clearMinions() {
    for (const m of W.minions) if (m.alive && !m.rep) { try { ES.remove ? ES.remove(m) : (m.alive = false); } catch (er) { m.alive = false; } }
    W.minions.length = 0;
  }
  function despawn(silent) {
    const e = W.boss; W.boss = null;
    clearMinions(); alliesLeave(silent);
    if (e) {
      if (e.alive && !e.rep) { try { ES.remove(e); } catch (er) { e.alive = false; } if (!silent) toast(W.reg.name + ' 遁入雲霧，光柱散去。'); }
      if (W.engaged) XX.emit('bossEnd', e, false);
    }
    W.engaged = false; W.next = now() + TU.gapMin + rnd() * (TU.gapMax - TU.gapMin);
  }

  // ---------------------------------------------------------------------------------------------
  // fight: engage, minion waves, light pillar
  // ---------------------------------------------------------------------------------------------
  function pillar(e) {
    const F = XX.fx; if (!F || !F.pillar) return;
    const el = W.reg.el || 'holy_zen', y = (e.y || gY(e.x, e.z)) - 1;
    try {
      // a beacon from afar; close up it thins out, or it would stand in front of the beast it marks
      const c = S.cam.pos, d = Math.max(0, Math.min(1, (hyp(c[0] - e.x, c[2] - e.z) - 22 - e.r * 2) / 60)), k = .16 + .84 * d * d * (3 - 2 * d);
      F.pillar({ x: e.x, y, z: e.z, r: 1.6, taper: .55, h: 220, style: 0, element: el, dur: TU.pillarT + .6, a: .95 * k, hdr: 1.2 + k });
      F.pillar({ x: e.x, y, z: e.z, r: 4.2, taper: 1.1, h: 60, style: 1, element: 'holy_zen', dur: TU.pillarT + .6, a: .4 * Math.max(.4, k), hdr: 1.4 });
    } catch (er) { /* fx */ }
  }
  function wave(e) {
    for (let i = W.minions.length - 1; i >= 0; i--) if (!W.minions[i].alive) W.minions.splice(i, 1);
    const room = TU.minionCap - W.minions.length; if (room <= 0) return;
    const n = Math.min(room, TU.waveN + (e.hp < e.hpMax * .5 ? 1 : 0)), pool = W.reg.minion;
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, d = (e.r || 3) + 4 + rnd() * 5, x = e.x + Math.sin(a) * d, z = e.z + Math.cos(a) * d;
      const m = ES.spawn(pool[(rnd() * pool.length) | 0], x, z, { p: Math.max(1, e.p - 1.5), rank: (rnd() * 4) | 0, summon: true, owner: e });
      if (!m) continue;
      m.nk = 'wb';
      m.leash = 60; m.giveUp = 70; W.minions.push(m);
      try { ES.aggro(m); } catch (er) { /* ai */ }
      try { XX.fx && XX.fx.burst && XX.fx.burst(x, gY(x, z) + .5, z, 1.6, W.reg.el || 'physical', .8); } catch (er) { /* fx */ }
    }
  }
  function engage(e) {
    if (W.engaged) return;
    W.engaged = true; W.allyT = sectJoined() ? now() + TU.allyDelay : -1;
    try { ES.aggro(e); } catch (er) { /* ai */ }
    XX.emit('bossStart', e);
  }
  function rewards(e) {
    const out = [], r = RLM(), TL = XX.townLife;
    try {
      const base = r && r.E ? r.E(pP()) : 10 * Math.pow(pP(), 1.5), g = r ? r.gain(Math.round(base * 10), 'boss') : C.gainExp(Math.round(base * 10));
      if (g > 0) out.push('修為 +' + g);
    } catch (er) { XX.logErr('worldBoss.exp', er); }
    const st = Math.round(200 + e.p * 25); try { C.addStones(st); out.push('靈石 +' + st); } catch (er) { /* */ }
    if (TL) {
      const give = (id, n) => { if (TL.items && TL.items[id] && TL.give(id, n)) out.push((TL.items[id].name || id) + (n > 1 ? ' ×' + n : '')); };
      give('dt_02', 1); if (rnd() < .25) give('dt_03', 1);
      give('mt_spirit', 2); give('dan_page', 2); give('qi_page', 2);
      if (XX.gearGen && XX.gearGen.dropFor && TL.giveGear) for (let i = 0; i < 2; i++) {
        try {
          const spec = XX.gearGen.dropFor('boss', { lv: PL.lv | 0, zone: W.reg.zone, realm: PL.tier | 0, owned: TL.state && TL.state.heir, force: true });
          const uid = spec && TL.giveGear(spec); if (uid) out.push('裝備：' + ((TL.items[uid] && TL.items[uid].name) || uid));
        } catch (er) { XX.logErr('worldBoss.gear', er); }
      }
    }
    for (const s of out) toast(s);
  }
  function died(e) {
    if (e.credit === false) {                              // 他人討伐，自己沒有出手：沒有獎賞
      toast('世界首領 ' + W.reg.name + ' 已被其他修士討伐。'); despawn(true); return;
    }
    banner('世界首領・伏誅', W.reg.name);
    for (const a of W.allies) { try { flt(a.x, a.y + 2.3, a.z, '恭賀師兄（姊）！', '#ffe7a6', .9); } catch (er) { /* */ } }
    rewards(e);
    XX.emit('bossEnd', e, true);
    XX.emit('worldBossDown', e, W.reg.zone);
    W.boss = null; W.engaged = false;
    clearMinions();
    W.byeT = now() + 2.5;      // game time, and only this party: a timer of the clock could send home the helpers of the next fight
    W.next = now() + TU.gapMin + rnd() * (TU.gapMax - TU.gapMin);
  }

  // ---------------------------------------------------------------------------------------------
  // 宗門援軍: figures with a small melee / flying-sword AI; they hit monsters through C.damageEnemy
  // ---------------------------------------------------------------------------------------------
  const SUR = '林沈蘇顧陸葉秦柳謝韓江白雲方宋'.split(''), GIV = '清遠然晴霜嵐衡舟寧秋玄若塵安岳'.split('');
  const LOOKS = ['man,young,white,topknot,sword', 'woman,young,teal,topknot,sword', 'man,grey,topknot,sword', 'woman,young,lilac,veil,sword', 'man,stocky,blue,headband,spear'];
  function allyName(i) { return SUR[(rnd() * SUR.length) | 0] + GIV[(i * 5 + ((rnd() * GIV.length) | 0)) % GIV.length]; }
  function allyRef() { try { return ES.stats({ hp: 1, atk: 1, def: 1, mdef: 1 }, pP(), false).hp; } catch (e) { return 100; } }
  function alliesCome(e) {
    if (W.allies.length) return;
    const n = Math.min(4, 2 + (e.p > pP() + 1 ? 1 : 0) + (W.hits > 30 ? 1 : 0)), ttl = ['內門師兄', '內門師姐', '執劍弟子', '真傳弟子'];
    const names = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rnd() * .5, x = P.x + Math.sin(a) * 5, z = P.z + Math.cos(a) * 5, y = gY(x, z), rng = i % 2 === 1;
      const f = ES.figure({ T: { model: 'human', hover: 0, far: 140 }, x, y, z, yaw: Math.atan2(e.x - x, e.z - z), r: .42, h: 1.75, look: LOOKS[i % LOOKS.length], glow: .3, pose: 'guard' });
      Object.assign(f, { ally: true, onBoss: i % 2 === 1, name: allyName(i), title: ttl[i % ttl.length], rng, cd: .5 + rnd(), tgt: null, retarget: 0 });
      ES.figures.push(f); W.allies.push(f); names.push(f.name);
      try { XX.fx && XX.fx.pillar && XX.fx.pillar({ x, y, z, r: .9, taper: .4, h: 14, style: 0, element: 'holy_zen', dur: .9, a: 1 }); } catch (er) { /* fx */ }
      flt(x, y + 2.4, z, f.name, '#bfe3ff', .9);
    }
    toast('雲夢宗弟子 ' + names.join('、') + ' 奉命前來助陣！');
    XX.emit('worldBossAllies', n);
  }
  function alliesLeave(silent) {
    W.byeT = -1;
    for (const f of W.allies) {
      try { if (!silent && XX.fx && XX.fx.pillar) XX.fx.pillar({ x: f.x, y: f.y, z: f.z, r: .8, taper: .4, h: 16, style: 0, element: 'holy_zen', dur: .8, a: .9 }); } catch (er) { /* fx */ }
      f.dead = true; f.hide = true; const i = ES.figures.indexOf(f); if (i >= 0) ES.figures.splice(i, 1);
    }
    W.allies.length = 0;
  }
  // the boss's minions, whoever's computer runs them
  function minions() { const b = W.boss; return b && (b.rep || XX.netmob && XX.netmob.on()) ? ES.list.filter(m => m.summon && m.nk === 'wb') : W.minions; }
  function pickTarget(f) {
    const b = W.boss; let best = null, bd = 1e9;
    for (const m of minions()) { if (!m.alive) continue; const d = hyp(m.x - f.x, m.z - f.z) + hyp(m.x - P.x, m.z - P.z) * .5; if (d < bd) { bd = d; best = m; } }
    if (best && bd < 30 && !(f.onBoss && b && b.alive)) return best;   // half the party clears minions, half presses the boss
    return b && b.alive ? b : best;
  }
  function allyTick(f, dt) {
    f.stT += dt;
    if ((f.retarget -= dt) <= 0 || !f.tgt || !f.tgt.alive) { f.tgt = pickTarget(f); f.retarget = 1.5; }
    const t = f.tgt;
    if (!t) { // idle: stay near the player
      const d = hyp(P.x - f.x, P.z - f.z); if (d > 4) step(f, P.x, P.z, dt, 6); else f.mv = 0; f.state = 'guard'; return;
    }
    const d = hyp(t.x - f.x, t.z - f.z), reach = (t.r || .6) + (f.rng ? 8 : 1.9);
    if (f.state === 'windup') { if (f.stT >= f.windDur) { f.state = 'strike'; f.stT = 0; hit(f, t); } return; }
    if (f.state === 'strike') { if (f.stT >= f.actDur) { f.state = 'recover'; f.stT = 0; } return; }
    if (f.state === 'recover') { if (f.stT >= f.recDur) { f.state = 'guard'; f.stT = 0; f.cd = .5 + rnd() * .6; f.cur = null; } return; }
    if (d > reach) { step(f, t.x, t.z, dt, 7); return; }
    f.mv = Math.max(0, f.mv - dt * 4); f.yaw = Math.atan2(t.x - f.x, t.z - f.z);
    if ((f.cd -= dt) <= 0) { f.state = 'windup'; f.stT = 0; f.windDur = .35; f.actDur = .2; f.recDur = .4; f.cur = { anim: f.rng ? 'cast' : 'slash' }; }
  }
  function step(f, tx, tz, dt, sp) {
    const dx = tx - f.x, dz = tz - f.z, d = hyp(dx, dz) || 1, s = Math.min(d, sp * dt);
    f.x += dx / d * s; f.z += dz / d * s; f.y = gY(f.x, f.z); f.yaw = Math.atan2(dx, dz); f.mv = 1;
    if (hyp(P.x - f.x, P.z - f.z) > 70) { f.x = P.x + (rnd() - .5) * 4; f.z = P.z + (rnd() - .5) * 4; f.y = gY(f.x, f.z); }   // fell behind: catch up
  }
  function hit(f, t) {
    if (!t.alive) return;
    const dmg = Math.max(1, Math.round(allyRef() * TU.allyHit * (f.rng ? 1.1 : 1) * (.85 + rnd() * .3)));
    const F = XX.fx, ty = (t.y || 0) + (t.h || 1.6) * .5;
    try {
      if (f.rng && F && F.beam) F.beam({ x0: f.x, y0: f.y + 1.4, z0: f.z, x1: t.x, y1: ty, z1: t.z, w: .45, element: 'metal', dur: .3, a: 1.1 });
      else if (F && F.arc) F.arc({ x: f.x, y: f.y + 1, z: f.z, yaw: f.yaw, r: 2.4, angle: 110, element: 'holy_zen', dur: .3, a: .9 });
    } catch (er) { /* fx */ }
    try { C.damageEnemy(t, dmg, { element: f.rng ? 'metal' : 'physical', x: f.x, z: f.z, kb: t.boss || t.wb ? 0 : 1.5, slot: 'ally', noFx: false }); } catch (er) { XX.logErr('worldBoss.ally', er); }
  }

  // ---------------------------------------------------------------------------------------------
  // tick
  // ---------------------------------------------------------------------------------------------
  let started = false;
  XX.reg('tick', function worldBossTick(dt) {
    if (XX.state !== 'play') return;
    try {
      const t = now();
      if (!started) { started = true; if (W.next < 0) W.next = t + TU.first; }
      const e = W.boss;
      if (!e) { if (t >= W.next && canFight() && !(XX.wei && XX.wei.on) && mine() && !(PL.dead) && !(XX.tower && XX.tower.busy && XX.tower.busy()) && !(XX.mijing && XX.mijing.busy()) && !(XX.modi && XX.modi.busy()) && !(XX.wei && XX.wei.on)) spawnBoss(); if (!e && W.byeT > 0 && t >= W.byeT) alliesLeave(false); if (!e && W.allies.length) for (const f of W.allies) allyTick(f, dt); return; }
      if (!e.alive || e.hp <= 0) { if (e.deadT > 0) died(e); else despawn(true); return; }   // no deadT: it left (or its owner did), nobody killed it
      const own = !e.rep;
      if ((W.pillarCd -= dt) <= 0) { W.pillarCd = TU.pillarT; pillar(e); }
      const d = hyp(P.x - e.x, P.z - e.z);
      if (!W.engaged) {
        if ((e.aggro || d < TU.engageR) && !PL.dead) engage(e);
        else if (own && t - W.t0 > TU.idle) { despawn(false); return; }
      }
      if (W.engaged) {
        if (d > TU.leaveR || PL.dead) {
          W.farT += dt;
          if (W.farT > TU.leaveT) {   // abandoned: the boss heals and waits again
            if (own && nearD(e) > TU.leaveR) { e.hp = e.hpMax; e.by = null; clearMinions(); } else if (nearD(e) <= TU.leaveR) { W.farT = 0; alliesLeave(false); W.engaged = false; W.t0 = t; XX.emit('bossEnd', e, false); return; }
            alliesLeave(false); W.engaged = false; W.t0 = t; XX.emit('bossEnd', e, false);
            toast(W.reg.name + ' 調息復原，光柱仍在。'); return;
          }
        } else W.farT = 0;
        if (own && nearD(e) < TU.engageR + 10 && (W.waveCd -= dt) <= 0) { W.waveCd = TU.waveT * (e.hp < e.hpMax * .3 ? .7 : 1); wave(e); }
        if (W.allyT > 0 && t >= W.allyT) { W.allyT = -1; alliesCome(e); }
        for (const f of W.allies) allyTick(f, dt);
      }
    } catch (err) { XX.logErr('worldBoss.tick', err); }
  }, 'worldBossTick');
  XX.on('enemyHit', e => { if (e && e.wb && e === W.boss) W.hits++; });
  XX.on('enemyKilled', e => { if (e && e.owner && e.owner === W.boss) W.kills++; });

  // minimap / map marker (rides the town-life marker list)
  const TL = XX.townLife;
  if (TL && TL.markers) {
    const mk0 = TL.markers, OUT = [];
    TL.markers = function () {
      const a = mk0.apply(this, arguments) || []; const e = W.boss;
      if (!e || !e.alive) return a;
      OUT.length = 0; for (const m of a) OUT.push(m); OUT.push({ kind: 'quest', x: e.x, z: e.z, name: '世界首領・' + W.reg.name });
      return OUT;
    };
  }

  XX.worldBoss = {
    get state() { const e = W.boss; return { boss: e ? { name: e.name, zone: W.reg.zone, hp: Math.round(e.hp), hpMax: e.hpMax, p: e.p, x: e.x, z: e.z, sc: e.sc } : null, engaged: W.engaged, allies: W.allies.map(f => f.name), minions: W.minions.filter(m => m.alive).length, next: W.boss ? 0 : Math.max(0, Math.round(W.next - now())) }; },
    boss: () => (W.boss && W.boss.alive ? W.boss : null), get engaged() { return W.engaged; }, index: () => REG.indexOf(W.reg), adopt,
    spawn: (i, near) => { const e = spawnBoss(i, near); return e ? e.name : null; },
    despawn: () => despawn(false), allies: () => W.allies, regions: REG, tune: TU,
    debugAllies() { if (W.boss) { engage(W.boss); W.allyT = -1; alliesCome(W.boss); } return W.allies.length; }
  };
})();
