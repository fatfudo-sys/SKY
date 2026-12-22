// 99-tower.js — 宗門修練塔（無盡層）與 宗門天梯榜
//   入塔：選單「修練塔」（須已入雲夢宗、身在宗門）。塔靈以幻陣將挑戰者送入比武台結界，逐層迎敵。
//   · 層數無上限：奇數層為一群妖獸，偶數層為一隊修仙者（每五層由「守塔使」領隊，有首領血條）；
//     每上一層，敵方境界（P）、數量、階位與血量皆隨之提升，百層之後再按層數加乘。
//   · 首次通關某層：修為、靈石，每 5 層裝備、每 10 層首領裝備與拓脈丹、每 25 層玄元靈乳。重複通關只得少量修為。
//   · 每層之間可「繼續登塔」（回復三成氣血內力）或「離塔」；戰敗則送回塔外，最高紀錄保留。
//   · 宗門天梯榜：同門弟子的最高層數（每日緩慢上升）與玩家並列排名；首次進入前十、前三、榜首另有獎勵。
//   API XX.tower { state, open, busy, start(f), leave(), ladder(), pOf(f), debugSet(best) }
(() => {
  'use strict';
  const XX = window.XX;
  if (!XX || !XX.game) return;
  const ES = XX.enemySys, C = XX.combat, RL = XX.route && XX.route.life, PL = XX.player, P = S.player;
  if (!ES || !ES.spawn || !C || !RL || !RL.startCustomDuel) { XX.logErr && XX.logErr('tower', new Error('enemySys / route.life missing — tower disabled')); return; }
  const TAU = Math.PI * 2, hyp = Math.hypot, rnd = Math.random;
  const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
  const banner = (a, b) => { try { XX.ui.banner(a, b); } catch (e) { /* hud */ } };
  const talk = d => { try { return XX.ui.talk(d); } catch (e) { XX.logErr('tower.talk', e); return false; } };
  const gY = (x, z) => { let y = 0; try { y = XX.groundY(x, z); } catch (e) { y = 0; } return isFinite(y) ? y : 0; };
  const RLM = () => (XX.realm && XX.realm.ready ? XX.realm : null);
  const pP = () => { const r = RLM(); return r ? r.P() : Math.max(1, (PL.lv | 0) / 3); };
  const now = () => XX.time;
  const NUM = n => String(n);

  // 修練塔幻境: a floating stone disc over the eastern cloud sea, far from every other chunk. Entered only through the
  // door of 聽濤峰・修練塔 (the old 聽濤塔); the 天梯石碑 stands south of its front steps, beside the bridge landing. Enemies and the player stand on
  // the terrain height (hAt), so hAt reports the disc's top inside its radius (the void elsewhere stays as it was).
  const SP = { x: 420, z: 0, y: 150, r: 19.5 };
  const AR = { x: SP.x, z: SP.z, r: 13 };
  const DOOR = { x: 106.2, z: 14 }, STELE = { x: 104, z: 6.2, yaw: -1.0 }, OUT = { x: 101, z: 14, yaw: -Math.PI / 2 };
  if (typeof hAt === 'function' && !hAt.towerSpace) {
    const h0 = hAt, R2 = (SP.r + .2) * (SP.r + .2);
    const hT = function (x, z) { const dx = x - SP.x, dz = z - SP.z; return dx * dx + dz * dz < R2 ? SP.y : h0(x, z); };
    hT.towerSpace = true;
    hAt = hT;   // eslint-disable-line no-global-assign
  }
  const inSpace = (x, z, m) => hyp(x - SP.x, z - SP.z) < SP.r + (m || 0);
  if (XX.world && Array.isArray(XX.world.unsafe)) XX.world.unsafe.push({ x: AR.x, z: AR.z, r: AR.r + 8, on: () => !!RUN });

  // ---------------------------------------------------------------------------------------------
  // save
  // ---------------------------------------------------------------------------------------------
  const KEY = 'tower';
  const day = () => Math.floor(Date.now() / 864e5);
  let SV = null;
  function sload() {
    let v = null; try { v = XX.save.get(KEY, null); } catch (e) { v = null; }
    SV = Object.assign({ best: 0, runs: 0, clears: 0, d0: 0, rk: 99, last: 0 }, v || {});
    if (!SV.d0) SV.d0 = day();
  }
  function ssave() { try { XX.save.set(KEY, SV); } catch (e) { /* storage */ } }
  sload();

  // ---------------------------------------------------------------------------------------------
  // floor strength
  // ---------------------------------------------------------------------------------------------
  const pOf = f => Math.round((2.5 + .55 * (f - 1)) * 100) / 100;               // P: floor 1 ≈ 後天, 20 ≈ 13, 50 ≈ 29.5, 100 ≈ 57
  const beyond = f => 1 + Math.max(0, f - 100) * .03;                            // past 100: hp/atk keep climbing
  const isTeam = f => f % 2 === 0;
  const MON = [['zhuling', 'qinghu', 'huilang', 'yezhu'], ['shichan', 'mozhu', 'chilang', 'gumu'], ['fengyao', 'bingpo', 'jiankui', 'chilang'], ['shikui', 'jiankui', 'bingpo', 'gumu']];
  const SUR = '林沈蘇顧陸葉秦柳謝韓江白方宋孟溫姜裴'.split(''), GIV = ['清遠', '若霜', '玄衡', '晴嵐', '子舟', '寧秋', '景岳', '素心', '凌雲', '問天', '飛白', '靜姝', '長歌', '照夜', '聽雪', '慕寒'];
  const KITS = ['jn', 'sw', 'mo', 'jw', 'mu'];
  const LOOK = { jn: 'man,grey,topknot,sword', sw: 'man,young,white,gold,topknot,sword', mo: 'woman,young,grey,veil,staff', jw: 'man,stocky,blue,headband,spear', mu: 'woman,young,indigo,silver,fan' };
  const LOOKF = { jn: 'woman,young,teal,topknot,sword', sw: 'woman,young,white,topknot,sword', mo: 'man,big,monkCap,staff', jw: 'woman,young,lilac,topknot,sword', mu: 'man,black,mask,daggers2' };
  function seeded(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
  function teamDefs(f) {
    const n = Math.min(4, 2 + Math.floor(f / 15)), r = seeded('team' + f), lead = f % 5 === 0, out = [];
    for (let i = 0; i < n; i++) {
      const kit = KITS[(r() * KITS.length) | 0], fem = r() < .45, nm = SUR[(r() * SUR.length) | 0] + GIV[(r() * GIV.length) | 0];
      const named = lead && i === 0;
      out.push({ name: nm, title: named ? '第' + NUM(f) + '層・守塔使' : '第' + NUM(f) + '層・塔中修士', p: pOf(f) + (named ? .6 : 0), kit, look: fem ? LOOKF[kit] : LOOK[kit], named,
        hpK: (1.5 + f * .012) * beyond(f) * (named ? 1.3 : 1) / (n > 2 ? 1.2 : 1), atkK: (.9 + f * .004) * Math.sqrt(beyond(f)),
        ch: named ? '能登至此層，已非庸手——且過我這一關。' : null, yl: named ? '塔門已開，去吧。' : '技不如人。', win: '下回再來。',
        offA: (i - (n - 1) / 2) * .8, dist: 8 });
    }
    return out;
  }

  // ---------------------------------------------------------------------------------------------
  // run state
  // ---------------------------------------------------------------------------------------------
  let RUN = null;   // { f, kind:'mon'|'team', mobs[], t0, back:{x,z,yaw}, done }
  const busy = () => !!RUN;
  function canEnter() {
    const RLs = RL.joined ? RL.joined() : true;
    if (!RLs) return '尚未拜入雲夢宗，修練塔不對外人開放。';
    const r = RLM(); if (r && r.isMortal && r.isMortal()) return '凡人之軀，入不得修練塔。';
    if (RL.duel && RL.duel()) return '正在比試之中。';
    if (XX.state !== 'play' && !(XX.ui.talkOpen && XX.ui.talkOpen())) return '此刻不便入塔。';
    if (PL.dead) return '氣血已竭。';
    if (!RUN && (hyp(P.x - DOOR.x, P.z - DOOR.z) > 9 || Math.abs(P.y - gY(DOOR.x, DOOR.z)) > 6)) return '須親至聽濤峰・修練塔門前，方可入塔。';
    return null;
  }
  function arenaY() { return SP.y; }
  const tpFx = () => { try { XX.xvfx && XX.xvfx.teleportFx && XX.xvfx.teleportFx({ x: P.x, y: P.y, z: P.z }); } catch (e) { /* fx */ } };
  function start(f) {
    f = Math.max(1, f | 0);
    const why = canEnter(); if (why && !RUN) { toast(why); return false; }
    const back = OUT, fresh = !RUN;
    clearMobs();
    RUN = { f, kind: isTeam(f) ? 'team' : 'mon', mobs: [], t0: now(), back, done: false, go: now() + 2.2 };
    if (!SV.runs || f === 1) SV.runs = (SV.runs | 0) + (f === 1 ? 1 : 0);
    SV.last = f; ssave();
    if (fresh) tpFx();
    XX.teleport(AR.x, AR.z - 9, 0, SP.y);
    tpFx();
    banner('修練塔・第' + NUM(f) + '層', RUN.kind === 'team' ? (f % 5 === 0 ? '守塔使率眾把關' : '塔中修士結陣') : (f % 10 === 0 ? '妖王坐鎮' : '妖獸盤踞') + '　境界 ' + plabel(pOf(f)));
    try { XX.fx && XX.fx.pillar && XX.fx.pillar({ x: AR.x, z: AR.z, y: arenaY(), r: AR.r * .9, taper: 1, h: 3, style: 1, element: 'lilac', dur: 2.4, a: .6 }); } catch (e) { /* fx */ }
    XX.emit('towerFloor', f);
    return true;
  }
  function plabel(p) { try { const r = RLM(); return r ? r.label(p).text : 'P ' + p; } catch (e) { return 'P ' + p; } }
  function spawnFloor() {
    const f = RUN.f;
    if (RUN.kind === 'team') {
      const rs = RL.startCustomDuel(teamDefs(f), {
        arena: { x: AR.x, y: arenaY(), z: AR.z, r: AR.r + 6 }, noExp: true, tokens: f >= 30 ? 3 : 2,
        banner: f % 5 === 0 ? ['第' + NUM(f) + '層', '守塔使'] : null,
        onWin: () => floorWon(), onLose: () => floorLost('敗於塔中修士之手')
      });
      if (!rs) { floorLost('幻陣未能展開'); return; }
      RUN.mobs = rs.slice();
      return;
    }
    const pool = MON[Math.floor((f - 1) / 10) % MON.length], n = Math.min(8, 3 + Math.floor(f / 8)), p = pOf(f), rb = Math.min(6, Math.floor(f / 6)), bk = beyond(f);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rnd() * .4, d = 6 + rnd() * 4, x = AR.x + Math.sin(a) * d, z = AR.z + Math.cos(a) * d;
      const king = f % 10 === 9 && i === 0;
      const rank = king ? 7 : Math.max(0, Math.min(6, rb + ((rnd() * 3) | 0) - 1));
      const e = ES.spawn(pool[(rnd() * pool.length) | 0], x, z, { p, rank, prefix: rank >= 3 ? undefined : false });
      if (!e) continue;
      e.tower = true; e.leash = 40; e.giveUp = 40; e.exp = Math.round(e.exp * .4); e.stones = Math.round(e.stones * .3);
      if (bk > 1) { e.hpMax = e.hp = Math.round(e.hpMax * bk); e.atk = +(e.atk * Math.sqrt(bk)).toFixed(1); }
      if (king) { e.title = '第' + NUM(f) + '層・塔中妖王'; XX.emit('bossStart', e); RUN.king = e; }
      RUN.mobs.push(e);
      try { ES.aggro(e); } catch (er) { /* ai */ }
    }
    if (!RUN.mobs.length) floorLost('幻陣未能展開');
  }
  function clearMobs() {
    if (!RUN) return;
    if (RUN.kind === 'team') { try { RL.endCustomDuel && RL.endCustomDuel(); } catch (e) { /* */ } }
    else for (const e of RUN.mobs) if (e.alive) { try { ES.remove(e); } catch (er) { e.alive = false; } }
    if (RUN.king) { XX.emit('bossEnd', RUN.king, false); RUN.king = null; }
    RUN.mobs.length = 0;
  }

  // ---------------------------------------------------------------------------------------------
  // rewards / results
  // ---------------------------------------------------------------------------------------------
  function give(id, n, out) { const TL = XX.townLife; if (!TL || !TL.items || !TL.items[id] || !(n > 0)) return; if (TL.give(id, n)) out.push((TL.items[id].name || id) + (n > 1 ? ' ×' + n : '')); }
  function gear(src, out) {
    const TL = XX.townLife; if (!XX.gearGen || !XX.gearGen.dropFor || !TL || !TL.giveGear) return;
    try { const spec = XX.gearGen.dropFor(src, { lv: PL.lv | 0, zone: null, realm: PL.tier | 0, owned: TL.state && TL.state.heir, force: true }); const uid = spec && TL.giveGear(spec); if (uid) out.push('裝備：' + ((TL.items[uid] && TL.items[uid].name) || uid)); } catch (e) { XX.logErr('tower.gear', e); }
  }
  function reward(f) {
    const out = [], first = f > SV.best, r = RLM();
    try {
      const base = r && r.E ? r.E(Math.min(pOf(f), pP() + 2)) : 10 * Math.pow(pOf(f), 1.5);
      const ex = Math.round(base * (2 + f * .05) * (first ? 1 : .25));
      const g = r ? r.gain(ex, 'rival', r.style ? r.style() : null) : C.gainExp(ex);
      if (g > 0) out.push('修為 +' + g);
    } catch (e) { XX.logErr('tower.exp', e); }
    if (first) {
      const st = 15 + f * 4; try { C.addStones(st); out.push('靈石 +' + st); } catch (e) { /* */ }
      if (f % 5 === 0) gear(f % 10 === 0 ? 'boss' : 'elite', out);
      if (f % 10 === 0) give('dt_01', 1, out);
      if (f % 25 === 0) give('dt_02', 1, out);
      if (f % 3 === 0) give('mt_spirit', 1, out);
      SV.best = f; SV.clears = (SV.clears | 0) + 1;
    }
    ssave();
    return { out, first };
  }
  function floorWon() {
    if (!RUN || RUN.done) return;
    RUN.done = true;
    const f = RUN.f, res = reward(f);
    if (RUN.king) { XX.emit('bossEnd', RUN.king, true); RUN.king = null; }
    XX.emit('towerClear', f, res.first);
    banner('第' + NUM(f) + '層・破', res.first ? '新紀錄' : '再臨此層');
    for (const s of res.out) toast(s);
    const rk = ladderRank();
    rankPrize(rk);
    setTimeout(() => {
      if (!RUN) return;
      talk({ id: 'tower', seal: '塔', name: '修練塔', title: '第' + NUM(f) + '層・已破',
        text: '塔靈：「第' + NUM(f) + '層已破。」\n\n' + (res.out.length ? res.out.join('　') + '\n' : '') +
          '最高紀錄：第 ' + SV.best + ' 層　　宗門天梯榜：第 ' + rk + ' 名\n\n下一層：' + (isTeam(f + 1) ? '修士一隊' : '妖獸一群') + '・境界 ' + plabel(pOf(f + 1)) + '（你：' + plabel(pP()) + '）',
        instant: true,
        choices: [
          { label: '繼續登塔（第' + NUM(f + 1) + '層，回復三成氣血內力）', pri: true, act: () => { heal(.3); start(f + 1); return null; } },
          { label: '離塔', leave: true, act: () => { leave(); return null; } }
        ] });
    }, 1800);
  }
  function heal(k) { PL.hp = Math.min(PL.hpMax, PL.hp + PL.hpMax * k); PL.mp = Math.min(PL.mpMax, PL.mp + PL.mpMax * k); }
  function floorLost(why) {
    if (!RUN || RUN.done) return;
    RUN.done = true; const f = RUN.f;
    if (RUN.kind !== 'team') clearMobs(); else if (RUN.king) { XX.emit('bossEnd', RUN.king, false); RUN.king = null; }
    XX.emit('towerFail', f);
    toast('修練塔・第' + NUM(f) + '層　' + (why || '敗退') + '。最高紀錄：第 ' + SV.best + ' 層');
    const back = RUN.back; RUN = null;
    setTimeout(() => { try { if (!PL.dead && back && inSpace(P.x, P.z, 30)) { XX.teleport(back.x, back.z, back.yaw); tpFx(); } PL.hp = Math.max(PL.hp, PL.hpMax * .6); } catch (e) { /* */ } }, 1200);
  }
  function leave() {
    if (!RUN) return;
    clearMobs(); const back = RUN.back; RUN = null;
    try { tpFx(); XX.teleport(back.x, back.z, back.yaw); tpFx(); } catch (e) { /* */ }
    toast('離開修練塔。最高紀錄：第 ' + SV.best + ' 層');
  }

  XX.reg('tick', function towerTick(dt) {
    if (XX.state !== 'play') return;
    // stranded in the space without a run (a reload, a lost duel): back to the tower door
    if (!RUN) { if (!PL.dead && inSpace(P.x, P.z, 30)) { try { XX.teleport(OUT.x, OUT.z, OUT.yaw); } catch (e) { /* */ } } return; }
    if (P.y < SP.y - 8 && !PL.dead) { try { XX.teleport(AR.x, AR.z - 9, 0, SP.y); toast('塔靈將你拉回幻陣之中。'); } catch (e) { /* */ } }
    try {
      if (RUN.go > 0 && now() >= RUN.go) { RUN.go = -1; spawnFloor(); return; }
      if (RUN.done || RUN.go > 0) return;
      if (RUN.kind === 'mon') {
        let alive = 0; for (const e of RUN.mobs) if (e.alive) alive++;
        if (!alive) { floorWon(); return; }
        if (hyp(P.x - AR.x, P.z - AR.z) > AR.r + 12) { floorLost('離開了幻陣'); return; }
        if (now() - RUN.t0 > 300) { floorLost('時辰已盡'); return; }
      }
    } catch (e) { XX.logErr('tower.tick', e); }
  }, 'towerTick');
  XX.on('playerDead', () => { if (RUN && RUN.kind === 'mon') floorLost('氣血耗盡'); });

  // ---------------------------------------------------------------------------------------------
  // 宗門天梯榜
  // ---------------------------------------------------------------------------------------------
  const TTL = ['外門弟子', '內門弟子', '內門弟子', '執劍弟子', '真傳弟子', '首座弟子'];
  const ROSTER = (() => {
    const r = seeded('yunmeng-ladder'), out = [], used = {};
    const fixed = [['雲裳', '接引師姐', 34, .5], ['沈蘅', '真傳弟子', 72, .9], ['陸驚鴻', '首座弟子', 96, 1.1], ['蘇晚晴', '真傳弟子', 61, .8], ['韓烈', '執劍弟子', 45, .7]];
    for (const [n, t, b, g] of fixed) { used[n] = 1; out.push({ name: n, title: t, base: b, rate: g }); }
    while (out.length < 28) {
      const n = SUR[(r() * SUR.length) | 0] + GIV[(r() * GIV.length) | 0]; if (used[n]) continue; used[n] = 1;
      const q = r(), base = Math.round(2 + Math.pow(q, 1.6) * 70), rate = +(.15 + q * .6).toFixed(2);
      out.push({ name: n, title: TTL[Math.min(TTL.length - 1, Math.floor(q * TTL.length))], base, rate });
    }
    return out;
  })();
  function ladder() {
    const dd = Math.max(0, day() - (SV.d0 || day()));
    const L = ROSTER.map(m => ({ name: m.name, title: m.title, best: Math.round(m.base + m.rate * dd), me: false }));
    L.push({ name: PL.name || '你', title: '（你）', best: SV.best | 0, me: true });
    L.sort((a, b) => b.best - a.best || (a.me ? -1 : b.me ? 1 : 0));
    L.forEach((m, i) => { m.rank = i + 1; });
    return L;
  }
  function ladderRank() { const L = ladder(); const m = L.find(x => x.me); return m ? m.rank : L.length; }
  function rankPrize(rk) {
    const tiers = [[1, '天梯榜首', 1500, 'dt_03'], [3, '天梯三甲', 600, 'dt_02'], [10, '天梯十傑', 200, 'dt_01']];
    for (const [cut, nm, st, it] of tiers) {
      if (rk <= cut && (SV.rk | 0) > cut) {
        const out = []; try { C.addStones(st); out.push('靈石 +' + st); } catch (e) { /* */ } give(it, 1, out);
        banner('宗門天梯榜', '躋身' + nm); toast('宗門賞賜（' + nm + '）：' + out.join('、'));
        break;
      }
    }
    if (rk < (SV.rk | 0)) { SV.rk = rk; ssave(); }
  }
  function ladderText() {
    const L = ladder(), me = L.find(x => x.me), lines = [];
    const row = m => (m.me ? '▶ ' : '') + m.rank + '.　' + m.name + '　' + m.title + '　第 ' + m.best + ' 層';
    if (!me || me.rank <= 6) for (const m of L.slice(0, 6)) lines.push(row(m));
    else { for (const m of L.slice(0, 3)) lines.push(row(m)); lines.push('⋯'); for (const m of L.slice(me.rank - 2, me.rank + 1)) lines.push(row(m)); }
    return lines.join('\n');
  }
  function ladderDlg(stele) {
    return { id: 'towerLadder', seal: '榜', name: '宗門天梯榜', title: '修練塔・最高層數', instant: true,
      text: ladderText(), why: '同門每日皆在登塔，名次會變；首入前十、前三、榜首各有宗門賞賜。',
      choices: stele ? [{ label: '離開', pri: true, leave: true, act: () => null }] : [{ label: '返回', pri: true, act: () => menu() }] };
  }

  // ---------------------------------------------------------------------------------------------
  // menu
  // ---------------------------------------------------------------------------------------------
  function menu() {
    const why = canEnter(), cp = Math.max(1, Math.floor(SV.best / 10) * 10 + 1), nx = SV.best + 1;
    const ch = [];
    if (RUN) ch.push({ label: '離塔', act: () => { leave(); return null; } });
    else {
      ch.push({ label: '挑戰第' + NUM(nx) + '層（' + (isTeam(nx) ? '修士' : '妖獸') + '・' + plabel(pOf(nx)) + '）', pri: true, disabled: !!why, reason: why, act: () => { start(nx); return null; } });
      if (cp > 1 && cp < nx) ch.push({ label: '自第' + NUM(cp) + '層登塔', disabled: !!why, reason: why, act: () => { start(cp); return null; } });
      if (SV.best > 0) ch.push({ label: '自第一層重登（重溫，獎勵減少）', disabled: !!why, reason: why, act: () => { start(1); return null; } });
    }
    ch.push({ label: '宗門天梯榜', act: () => ladderDlg() });
    return { id: 'tower', seal: '塔', name: '修練塔', title: '雲夢宗・無盡之塔', instant: true,
      text: '塔靈：「塔無頂，修無涯。每上一層，敵愈強。」\n\n最高紀錄：第 ' + SV.best + ' 層　　天梯榜：第 ' + ladderRank() + ' 名\n你的境界：' + plabel(pP()) +
        '\n\n奇數層：妖獸一群（十層一妖王）　偶數層：修士一隊（五層一守塔使）\n首次通關得修為、靈石；五層一件裝備，十層首領裝備與拓脈丹。' + (why && !RUN ? '\n\n※ ' + why : ''),
      choices: ch };
  }
  function open() { return talk(menu()); }

  // ---------------------------------------------------------------------------------------------
  // geometry: the space (floating disc) + the 天梯石碑 at the tower's steps
  // ---------------------------------------------------------------------------------------------
  function ringQuads(K, r0, r1, y, n) {
    for (let k = 0; k < n; k++) {
      const a0 = k / n * TAU, a1 = (k + 1) / n * TAU, s0 = Math.sin(a0), c0 = Math.cos(a0), s1 = Math.sin(a1), c1 = Math.cos(a1);
      K.face([s0 * r1, y, c0 * r1], [s1 * r1, y, c1 * r1], [s1 * r0, y, c1 * r0], [s0 * r0, y, c0 * r0], 0, 0, 1, 1);
    }
  }
  XX.arch && XX.arch.addBuilder && XX.arch.addBuilder('towerSpace', function towerBuild(K) {
    const Cc = K.C, M = K.M, R = SP.r;
    K.beginChunk('tower:space', { far: 240, farLow: 200 });
    K.sub(SP.x, SP.y, SP.z, 0, () => {
      // floating rock underneath, stone deck, inlaid rings
      K.style([.34, .35, .36], M.STONE, .06, 5);
      K.lathe(0, 0, 0, [[0, -30], [3.5, -25], [8, -17], [13, -9.5], [17, -4.2], [R - .2, -1.3], [R + .2, -.35], [R + .25, 0]], 28);
      K.style(Cc.stoneDk, M.STONE, .03, 3); K.polyTop(K.ngon(28, R + .25), 0);
      K.style(Cc.step, M.STONE, .02, 3); K.polyTop(K.ngon(28, AR.r + 1.2), .02);
      K.style(Cc.gold, M.GOLD); ringQuads(K, AR.r + 1.2, AR.r + 1.55, .035, 56); ringQuads(K, 2.2, 2.5, .035, 28);
      K.style(Cc.rune, M.GLOW); K.emis(.7); ringQuads(K, AR.r - .35, AR.r, .04, 56);
      for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; K.sub(Math.sin(a) * 7.5, .04, Math.cos(a) * 7.5, a, () => { K.face([-.12, 0, -1.6], [.12, 0, -1.6], [.12, 0, 1.6], [-.12, 0, 1.6], 0, 0, 1, 1); }); }
      K.emis(0);
      // rim: curb + railing (collides: nobody walks off the edge)
      K.style(Cc.white, M.PLAIN, .02); K.band(K.ngon(28, R + .25), -.35, .3, 0, 0);
      const pr = K.ngon(28, R - .2), pts = pr.map(q => [q[0], .3, q[1]]); pts.push(pts[0]);
      K.balustrade(pts, { collide: 1, sp: 2.3, h: 1.1 });
      // eight stone lanterns + four vermilion 華表 with lamps
      for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU; K.stoneLantern(Math.sin(a) * (R - 2.1), .02, Math.cos(a) * (R - 2.1), a + Math.PI, 1.25); }
      for (let k = 0; k < 4; k++) {
        const a = (k + .5) / 4 * TAU, x = Math.sin(a) * (R - 3.6), z = Math.cos(a) * (R - 3.6);
        K.style(Cc.stoneDk, M.STONE, .03); K.box(x, 0, z, 1.3, .6, 1.3);
        K.style(Cc.verm, M.WOOD, .03); K.cyl(x, .6, z, .38, .32, 7.2, 10);
        K.style(Cc.gold, M.GOLD); K.lathe(x, 7.8, z, [[.5, 0], [.62, .2], [.3, .5], [0, .9]], 10);
        K.style(Cc.lampPaper, M.GLOW); K.emis(1); K.box(x, 8.7, z, .5, .55, .5); K.emis(0);
        K.light(x, 8.9, z, 9, Cc.lanternGlow, 1.1, 'lantern');
        K.colCircle(x, z, .7, -.2, 9);
      }
      // entrance arch behind the arrival point, plaque facing the ring
      const gz = -(R - 2.4);
      K.style(Cc.stoneDk, M.STONE, .03); for (const sx of [-3.2, 3.2]) K.box(sx, 0, gz, 1.1, .5, 1.1);
      K.style(Cc.verm, M.WOOD, .03); for (const sx of [-3.2, 3.2]) K.cyl(sx, .5, gz, .34, .3, 5.6, 10);
      K.style(Cc.beam, M.BEAM, .02); K.box(0, 5.4, gz, 8.2, .5, .55, { bot: 1 }); K.box(0, 6.25, gz, 7.4, .3, .45, { bot: 1 });
      K.style(Cc.tile, M.TILE, .03); K.box(0, 6.55, gz, 9.2, .32, 1.6, { bot: 1 });
      K.style(Cc.ridge, M.TILE, .02); K.box(0, 6.87, gz, 8.6, .22, .3, { bot: 1 });
      if (K.plaqueTry('修練塔') >= 0) K.plaque(0, 4.75, gz + .36, 2.4, .85, '修練塔', 0, .08);
      for (const sx of [-3.2, 3.2]) K.colCircle(sx, gz, .6, -.2, 7);
      K.light(0, 3.5, 0, 22, [.75, .62, 1], .7, 'lantern', true);
    });
    K.endChunk();

    // 天梯石碑: south of the tower's front steps, turned to greet whoever comes up the path
    const sx = STELE.x, sz = STELE.z, y = K.H(sx, sz) - .05;
    K.beginChunk('tower:stele', { far: 520, farLow: 300 });
    K.sub(sx, y, sz, STELE.yaw, () => {
      K.style([.34, .35, .34], M.STONE, .05, 5); K.box(0, -.45, 0, 2.5, .85, 1.3, { ao0: .7 });
      K.style([.40, .41, .40], M.STONE, .04, 5); K.box(0, .4, 0, 2.15, .22, 1.0);
      K.style([.27, .28, .29], M.STONE, .04, 5); K.box(0, .62, 0, 1.75, 3.1, .38);
      K.style([.30, .31, .32], M.STONE, .04, 5); K.sweep([[-1.02, 3.55, 0], [0, 3.95, 0], [1.02, 3.55, 0]], .5, .2, {});
      // engraved ranks: gilt rows, the top three longer
      K.style(Cc.gold, M.GOLD, .02);
      for (let k = 0; k < 9; k++) { const w = k < 3 ? 1.15 - k * .1 : .62 + ((k * 37) % 5) * .07; K.box(-.62 + w / 2, 2.55 - k * .21, .192, w, .06, .012); }
      if (K.plaqueTry('宗門天梯') >= 0) K.plaque(0, 3.05, .21, 1.25, .42, '宗門天梯', 0, 0);
      K.style(Cc.lampPaper, M.GLOW); K.emis(.8); for (const ox of [-1.15, 1.15]) K.box(ox, .0, .55, .16, .16, .16); K.emis(0);
    });
    K.colBox(sx, sz, 1.25, .65, STELE.yaw, y - 1, y + 4.2);
    K.endChunk();
  });

  // F at the door / the stele
  try {
    const FXI = XX.playerFx;
    if (FXI && FXI.addInteractable) {
      FXI.addInteractable({ id: 'tower_door', x: DOOR.x, y: null, z: DOOR.z, r: 3.4, prio: .3, label: () => (RUN ? '修練塔' : '進入修練塔'), onInteract: () => open() });
      FXI.addInteractable({ id: 'tower_stele', x: STELE.x, y: null, z: STELE.z, r: 3.0, prio: .4, label: '觀看・宗門天梯石碑', onInteract: () => talk(ladderDlg(true)) });
    }
  } catch (e) { XX.logErr('tower.inter', e); }

  XX.tower = {
    get state() { return { best: SV.best, runs: SV.runs, run: RUN ? { f: RUN.f, kind: RUN.kind, alive: RUN.mobs.filter(e => e.alive && !e.yielded).length, done: RUN.done } : null, rank: ladderRank() }; },
    open, busy, start, leave, ladder, pOf, teamDefs, arena: AR, space: SP, door: DOOR, stele: STELE,
    debugSet(b) { SV.best = Math.max(0, b | 0); ssave(); return SV.best; },
    debugWin() { if (!RUN) return false; if (RUN.kind === 'team') { for (const e of RUN.mobs) { e.yielded = true; } try { RL.endCustomDuel(); } catch (e) { /* */ } RUN.mobs.length = 0; } else for (const e of RUN.mobs) if (e.alive) C.damageEnemy(e, 1e9, {}); floorWon(); return true; }
  };
})();
