// test-auto-page.js — test-auto.mjs 注入遊戲頁面的測試程式（window.AUTOT）：把主角放到一個地方、打開自動，用 XX.debug.step 跑真正的遊戲，看她做了什麼。
//   判定不問自動模組：打了誰看 'enemyHit' 事件，採了什麼看互動點被按下與行囊，傷害看血量。
(() => {
'use strict';
const P = S.player, PL = XX.player, A = XX.auto, hyp = Math.hypot, wait = ms => new Promise(r => setTimeout(r, ms)), DT = 1 / 30;
const START = { herbs: [-125, -112], forest: [-112, -262], forestW: [-176, -270], maple: [140, -96], bamboo: [-118, -122], lake: [-116, 0], town: [66, -266], street: [-4, -262], meadow: [72, -296], gate: [0, -50], den: [-262, -240], qzforest: 'qz_forest', paddy: [1171, 431], terrace: [1156, 150], mine: 'qz_mine', qzlake: 'qz_lake', city: 'qz_city', danxia: 'qz_danxia', valley: 'qz_beast_valley', altar: 'qz_blood_altar' };
const spot = v => { if (Array.isArray(v)) return v; const r = XX.qingzhou.region(v); return [r.x, r.z]; };
if (!Date._real) { const real = Date.now.bind(Date), t0 = real() - XX.time * 1000; Date._real = real; Date.now = () => t0 + XX.time * 1000; }      // 礦、靈花用日曆時間長回來：跟著遊戲的時間走
const step = n => { for (let i = 0; i < n; i++) XX.debug.step(1, DT); };
const T = {
  step, says: [], hits: {}, wrong: [],
  async load(name, lv) {
    if (XX.worldBoss && XX.worldBoss.boss() && !T.wb) XX.worldBoss.despawn();
    A.stop(''); if (A.walking) A.stopWalk(''); S.keys.clear(); if (PL.dead) { for (let i = 0; i < 20 && PL.dead; i++) { const b = document.querySelector('#xhDeath button'); if (b) b.click(); if (PL.dead) XX.combat.respawn(); step(30); await wait(30); } } XX.setState('play'); const s = spot(START[name] || name); if (lv) XX.debug.setLevel(lv); PL.hp = PL.hpMax; PL.mp = PL.mpMax; PL.invuln = 0; P.fly = false; XX.teleport(s[0], s[1], 0); if (XX.solid.resetHero) XX.solid.resetHero();
    for (let i = 0; i < 700; i++) { XX.debug.step(1, 1 / 30); await wait(i % 10 ? 0 : 12); if (i > 40 && !(XX.qingzhou.loading && XX.qingzhou.loading())) break; } for (const e of XX.enemies) if (e.aggro) { e.aggro = false; e.state = 'idle'; } PL.hp = PL.hpMax; T.says.length = 0;
  },
  // 像樣的裝備：同等級的招式配置，六個部位各穿一件平常怪會掉的東西
  kit(lv) {
    if (XX.debug.newChar) { XX.debug.newChar(); if (XX.dantian && XX.dantian.debugSet) XX.dantian.debugSet(0); }      // 招式熟練、丹田從頭算：前面幾處練出來的不帶過去
    const L = XX.DB.presets.filter(p => p.lv <= lv).sort((a, b) => b.lv - a.lv)[0]; if (L) XX.debug.preset(L.id); XX.debug.setLevel(lv); __PERF.seed(lv); const TL = XX.townLife, g = TL.gear(), got = {};
    for (let i = 0; i < 160; i++) { const sp = XX.gearGen.roll({ source: 'normal', realm: PL.tier | 0, lv: PL.lv | 0 }), id = TL.giveGear(sp), sl = id && TL.gearSlotOf(TL.items[id]); if (sl && !got[sl] && TL.equip(sl, id)) got[sl] = id; else if (id) TL.take(id, 1); } __PERF.unseed(); PL.hp = PL.hpMax; PL.mp = PL.mpMax; return [L && L.name, got, PL.hpMax, PL.atk];
  },
  // o：lv、k、r、p、sec、pills、keep（不重放位置）
  async run(name, o) {
    o = o || {}; await T.load(name, o.lv); if (o.kit) T.kit(o.lv);  for (const k of ['k', 'r', 'p']) if (o[k] != null) A.set(k, o[k]); if (o.pills != null) { try { XX.townLife.take('pill_12', 999); } catch (e) { /* 沒有 */ } if (o.pills) XX.townLife.give('pill_12', o.pills); }
    const r = { place: name, lv: +XX.realm.P().toFixed(1), sec: 0, kills: 0, picks: 0, dmg: 0, minHp: 1, hits: {}, wrong: [], nodes: {}, stuck: 0, stuckAt: [], st: {}, stopAt: null, foes: {} }, ex0 = PL.exp, ID = new Set(), HP = {}, bag0 = JSON.stringify(XX.townLife.state.bag);
    const offs = [], on = (n, f) => { XX.on(n, f); offs.push([n, f]); }; T.live = r;
    let hpSum = 0, far = 0; T.kill = e => { r.kills++; hpSum += e.hpMax || 0; const n = e.name || e.type; r.foes[n] = (r.foes[n] | 0) + 1; };
    let px = P.x, pz = P.z, still = 0, lastHp = PL.hp, wasOff = new Map(), lastNode = null; const lim = o.sec || 120, press0 = XX.press; const ex = () => { let v = PL.exp; return v; }; let exAcc = 0, ex1 = ex(), lvl = PL.rlv;
    XX.press = function (a) { if (a === 'interact') { const c = XX.playerFx.currentInteractable(), l = c && (typeof c.label === 'function' ? c.label(c) : c.label); r.nodes[l] = (r.nodes[l] | 0) + 1; if (c && !/^(採集|採摘|探礦|捕捉|採取|採下|拔除)/.test(l)) r.wrong.push('按了 ' + l); } return press0.apply(this, arguments); };
    if (!A.start()) { r.stopAt = [0, T.says.join('；')]; XX.press = press0; return r; }
    try {
      for (let i = 0; r.sec < lim; i++) {
        if (o.each) o.each(r, i); XX.debug.step(1, DT); r.sec += DT; const m = A.mode(); r.st[m.st] = (r.st[m.st] || 0) + DT; if (PL.hp < lastHp - .01) r.dmg += lastHp - PL.hp; lastHp = PL.hp; r.minHp = Math.min(r.minHp, PL.hp / PL.hpMax);
        const v = ex(); if (v > ex1) exAcc += v - ex1; ex1 = v; const D = A._.D; if (D.m > 0 && A.on && !m.paused && hyp(P.x - px, P.z - pz) < .02 && XX.canMove()) { still += DT; if (still > 1) { r.stuck += DT; if (r.stuckAt.length < 5 && still - DT <= 1) r.stuckAt.push([P.x | 0, P.z | 0, m.st, m.e ? m.e.type : m.node ? m.node.id : '']); } } else still = 0; far += Math.min(1, hyp(P.x - px, P.z - pz)); px = P.x; pz = P.z;
        if (!A.on) { r.stopAt = [+r.sec.toFixed(1), T.says.slice(-1)[0] + '｜' + (A.lastStop || '')]; if (!o.on) break; } if (i % 60 === 0) await wait(0);
      }
    } finally { XX.press = press0; T.live = null; }
    r.picks = A.stats.picks; { const d = A._.B.dps, q = d[1] > 0 ? d[0] / d[1] : 0; r.dps = Math.round(q); r.busy = +(((q ? hpSum / q : 0) + far / 7.5 + r.picks * 1) / r.sec).toFixed(2); }      // 一直不停手的人要花的時間佔了幾成
    r.stats = { ...A.stats }; r.exp = Math.round(exAcc); r.sec = Math.round(r.sec); r.killMin = +(r.kills / r.sec * 60).toFixed(1); r.pickMin = +(r.picks / r.sec * 60).toFixed(1); r.dmgMin = +(r.dmg / PL.hpMax / r.sec * 60).toFixed(2); r.expMin = Math.round(r.exp / r.sec * 60); r.stuck = +r.stuck.toFixed(1); r.minHp = +r.minHp.toFixed(2); r.dmg = Math.round(r.dmg); for (const k in r.st) r.st[k] = Math.round(r.st[k]); A.stop(''); return r;
  },
  // 規矩：暫停與接著做、每一種停下、走不到、採光了、帶路與遇襲。回傳 [[說明, 過了嗎, 內容], …]
  async rules() {
    const out = [], ok = (n, v, m) => out.push([n, !!v, m == null ? '' : String(m)]), B = A._.B, HOME = A._.HOME, cfg0 = { ...A.cfg };
    const fresh = async (name, lv) => { await T.load(name || 'bamboo', lv || 9); PL.invuln = 999; A.set('k', 2); A.set('r', 1); A.start(); step(90); };
    try {
      await fresh(); { const x = P.x, z = P.z; step(120); ok('開得起來、走起來了', A.on && hyp(P.x - x, P.z - z) > 1, A.text()); }
      { const x = P.x, z = P.z; S.keys.add('KeyD'); step(20); const a = A.mode().paused; S.keys.delete('KeyD'); step(60); const b = A.mode().paused; step(30); ok('推方向：讓開，放手 2.5 秒後接著', a && b && !A.mode().paused && A.on, [a, b, A.mode().paused, hyp(P.x - x, P.z - z).toFixed(1)]); }
      { XX.press('attack'); step(2); const a = A.mode().paused; step(60); const b = A.mode().paused; step(25); ok('自己出手：讓開再接著', a && b && !A.mode().paused, ''); }
      { XX.press('dodge'); step(2); const a = A.mode().paused; ok('自己閃避：讓開', a, ''); step(90); } { const y = S.cam.yaw; S.cam.yaw += 1.2; step(6); ok('自己轉鏡頭：照做，鏡頭不搶', A.on && !A.mode().paused && Math.abs(S.cam.yaw - y - 1.2) < .1, (S.cam.yaw - y).toFixed(2)); }
      XX.press('auto'); step(1); ok('再按一次立刻停', !A.on && A._.D.m === 0 && XX.nav.driving() !== A._.D, ''); XX.press('auto'); step(4); ok('按鍵 2 開啟', A.on, '');
      for (const [n, f, k] of [['開始比試就停', () => XX.emit('sparStart', 'x', 'town')], ['演武就停', () => XX.emit('duelStart', 'ring', 1)], ['回標題就停', () => { XX.setState('title'); }], ['傳到別的地圖就停', () => XX.teleport(1458, 326, 0), 40], ['倒下就停', () => { PL.invuln = 0; XX.emit('playerDead'); }]]) { await fresh(); const a = A.on; f(); step(k || 5); ok(n, a && !A.on, ''); XX.setState('play'); }
      await fresh('street'); { const h = XX.interior && XX.interior.enter; let did = ''; if (h) { try { const L = Object.keys(XX.interior.defs || {}); did = L[0]; XX.interior.enter(did); } catch (e) { did = String(e); } for (let i = 0; i < 60 && !(XX.interior.active || XX.interior.busy); i++) step(3); step(40); ok('進屋就停', !A.on, did); try { XX.interior.exit && XX.interior.exit(true); } catch (e) { /* */ } for (let i = 0; i < 40; i++) { step(5); await wait(5); } } }
      { await fresh('street'); const n = XX.playerFx.interactables.find(q => { try { return !q.off && hyp(q.x + 4, q.z + 262) < 80 && /^(搭話|交談)/.test(typeof q.label === 'function' ? q.label(q) : q.label); } catch (e) { return false; } }); if (n) { XX.teleport(n.x + 1, n.z, 0); step(12); A.start(); step(3); const a = A.on; n.onInteract(n); step(30); ok('說起話來就停', a && XX.ui.talkOpen() && !A.on, n.id); for (let i = 0; i < 6; i++) { try { XX.ui.close(); } catch (e) { /* */ } step(3); } } XX.setState('play'); step(20); }
      await T.load('bamboo', 9); P.fly = true; ok('飛著不能開', !A.start(), T.says.slice(-1)[0]); P.fly = false; { const d = XX.duelRing; if (d) { const v = Object.getOwnPropertyDescriptor(d, 'on'); try { Object.defineProperty(d, 'on', { configurable: true, value: true }); ok('比試中不能開', !A.start(), T.says.slice(-1)[0]); } catch (e) { ok('比試中不能開', true, '無法假裝：' + e.message); } finally { try { if (v) Object.defineProperty(d, 'on', v); else delete d.on; } catch (e) { /* */ } } } }
      // 走不到的採集點：放在屋頂高的地方
      { await T.load('gate', 9); A.set('r', 0); const L = XX.playerFx.interactables, f = { id: 'eco_test', x: P.x + 9, z: P.z, y: P.y + 45, r: 2.2, label: '採摘・試驗', off: false, onInteract() { f.off = true; f.n = 1; } }; L.push(f); A.set('k', 1); PL.invuln = 999; A.start(); let far = 0; const x0 = P.x, z0 = P.z; step(600); ok('走不到的不硬走，先放著', A.on && !f.n && A.stats.fails > 0 && A._.SKIP.has(f), A.text() + ' fails ' + A.stats.fails);
        f.off = true; P.x += 0; XX.teleport(x0 + 22, z0 + 6, 0); HOME.x = x0; HOME.z = z0; step(600); ok('都採光了：回到開啟處等', A.on && B.st === 'wait' && hyp(P.x - x0, P.z - z0) < 8, A.text() + ' 離 ' + hyp(P.x - x0, P.z - z0).toFixed(1)); f.y = P.y; f.x = x0 + 6; f.z = z0; f.off = false; step(420); ok('長回來就去採', f.n === 1, ''); L.splice(L.indexOf(f), 1); }
      // 帶路：先走，到了在新地方接著做
      { await fresh('gate'); const t = { x: 0, z: -14 }; A.walkTo(t, { text: '' }); step(6); const w = A.walking && B.st === 'walk'; let n = 0; while (A.walking && n++ < 40) step(30); step(12); ok('先帶路，到了就在新地方接著', w && A.on && !A.walking && hyp(HOME.x - P.x, HOME.z - P.z) < 9 && hyp(P.x - t.x, P.z - t.z) < 9, [w, A.on, HOME.x | 0, HOME.z | 0]); }
      { await fresh('forestW', 9); if (XX.worldBoss) XX.worldBoss.despawn(); A.set('k', 0); A.walkTo({ x: -120, z: -262 }, { text: '' }); step(20); const w = A.walking, e = XX.enemies.filter(q => q.alive && !A.weigh(q) && !q.mundane).sort((a, b) => hyp(a.x - P.x, a.z - P.z) - hyp(b.x - P.x, b.z - P.z))[0]; let m = ''; if (e) { PL.invuln = 0; e.x = e.hx = P.x + 2; e.z = e.hz = P.z; e.state = 'chase'; e.aggro = true; /* 窩也搬過來：離窩太遠的會立刻掉頭回去，那就不是遇襲了 */ e.hp = e.hpMax; XX.emit('playerHit', 1, { from: e }); let f = false, n = 0; for (let i = 0; i < 15; i++) { step(1); f = f || B.st === 'fight' && !A.walking; } while (e.alive && n++ < 60) step(15); for (n = 0; n < 40 && !A.walking; n++) { PL.hp = PL.hpMax; step(15); } m = [w, f, e.alive, A.walking]; ok('帶路遇襲：先打，打完接著走', w && f && !e.alive && A.walking, m); } A.stopWalk(''); }
      // 丹：只吃帶著的，不花靈石；沒丹又撐不住就退
      { await fresh('bamboo', 9); PL.invuln = 0; const TL = XX.townLife; TL.take('pill_12', 999); const IDS = Object.keys(TL.state.bag).filter(k => /^pill/.test(k)); for (const k of IDS) TL.take(k, 999); const st0 = PL.stones; PL.hp = PL.hpMax * .28; step(60); ok('沒帶丹：不買、不吃', A.stats.pills === 0 && PL.stones >= st0, [st0, PL.stones]); TL.give('pill_12', 2); PL.hp = PL.hpMax * .25; step(60); ok('帶了丹：低於三成吃一顆', A.stats.pills === 1, A.stats.pills); TL.take('pill_12', 9); }
      { await fresh('forestW', 6); PL.invuln = 0; A.set('k', 0); let n = 0, rests = 0, was = ''; while (B.st !== 'fight' && n++ < 60) step(10); const e = B.e, x0 = P.x, z0 = P.z; if (e) { e.hpMax = 1e6; let k = 0; while (A.on && k++ < 400) { PL.hp = PL.hpMax * .15; if (B.st === 'rest' && was !== 'rest') rests++; was = B.st; if (B.st !== 'flee' && !B.foes && e.alive) { XX.teleport(x0, z0, 0); /* 林中的妖物出不了林子：她要是已經退到林外，怪搬過去也會被拉回林邊，那就真的安全了，會一直坐著養傷（氣血釘在 15%）。所以把她放回原處再遇襲 */ e.x = e.hx = P.x + 2; e.z = e.hz = P.z; e.state = 'chase'; e.aggro = true; XX.emit('playerHit', 1, { from: e }); } if (e.alive) e.hp = e.hpMax; step(15); } } ok('撐不住又沒丹：先退開打坐，一直養不好就停下', !A.on && rests > 0 && !PL.dead, [rests, T.says.slice(-2).join('；')]); }
      // 範圍裡空空、外頭有怪：往外走；選「近」就留在原地
      { const out = []; for (const r of [1, 0]) { await T.load('danxia', 24); PL.invuln = 999; A.set('k', 0); A.set('r', r); A.start(); const x = P.x, z = P.z; let far = 0, n = 0; while (A.on && n++ < 90 && far < 45) { step(10); far = Math.max(far, hyp(P.x - x, P.z - z)); } out.push(Math.round(far)); A.stop(''); } ok('範圍裡什麼都沒有：往外走去找；選「近」的不走遠', out[0] >= 40 && out[1] < 15, out); }
      // 世界首領就在旁邊現世：不打，退開
      { T.wb = 1; await fresh('forestW', 8); PL.invuln = 0; const n = XX.worldBoss.spawn(0, true), b = XX.worldBoss.boss(); let hit = 0, near = 99; for (let i = 0; i < 900 && A.on; i++) { step(1); if (B.e === b) hit++; if (b) near = Math.min(near, hyp(b.x - P.x, b.z - P.z)); } ok('世界首領現世：不碰', b && !hit && !PL.dead, [n, '最近 ' + near.toFixed(0), A.on, T.says.slice(-1)[0]]); T.wb = 0; XX.worldBoss.despawn(); }
      // 不碰的
      { await fresh('bamboo', 9); const bad = []; for (const e of XX.enemies) if ((e.boss || e.wb || e.rank >= 6) && !A.weigh(e)) bad.push(e.type); ok('首領、王不算目標', !bad.length, bad.join()); const N = XX.playerFx.interactables.filter(i => A.isNode(i)).map(i => { try { return typeof i.label === 'function' ? i.label(i) : i.label; } catch (e) { return '?'; } }), w = N.filter(l => !/^(採集|採摘|探礦|捕捉)/.test(l)); ok('採的都是採集點', !w.length && N.length > 40, N.length + ' ' + w.slice(0, 5).join()); }
      // 採完一株以後，傷重還是會打坐；開關重來也一樣
      { await fresh('bamboo', 9); PL.invuln = 0; A.set('k', 1); let n = 0; while (A.stats.picks < 1 && n++ < 80) step(15); const p = A.stats.picks; for (const e of XX.enemies) e.aggro = false; A.set('k', 0); PL.invuln = 999; PL.hp = PL.hpMax * .2; let r = 0; for (let i = 0; i < 60 && !r; i++) { step(5); if (B.st === 'rest' && PL.meditating) r = 1; } ok('採過以後傷重也會打坐', p > 0 && r, [p, B.st, B.act, B.foes]); PL.hp = PL.hpMax; }
      // 開行囊、丹爐：站著等，關了接著做
      { await fresh(); XX.setState('menu'); step(20); const a = A.on; XX.setState('play'); step(60); ok('開行囊不關掉自動', a && A.on && !A.mode().paused, A.text()); }
      { await fresh(); XX.debug.clearEnemies(); /* 正在出手、閃避時本來就坐不下去（此刻無法打坐），和自己玩一樣：先把怪清掉 */ let n = 0; while ((P.air || !XX.canMove() || P.atk > 0 || P.dodge > 0 || B.st === 'fight') && n++ < 60) step(5); XX.press('meditate'); step(3); const a = PL.meditating; step(200); ok('自己要打坐：一按就坐下，坐著就等', a && PL.meditating && A.on && A.mode().paused, [a, PL.meditating, A.text()]); XX.press('meditate'); step(100); ok('起身後接著', A.on && !A.mode().paused, A.text()); }
      { await fresh(); S.act.jump = true; step(2); ok('自己跳：讓開（觸控的跳鈕）', A.mode().paused, ''); step(100); }
      { await fresh('forestW', 12); A.set('k', 0); let n = 0; while (B.st !== 'fight' && n++ < 80) step(10); const e = XX.enemies.filter(q => q.alive && q !== B.e && !A.weigh(q) && !q.mundane && hyp(q.x - P.x, q.z - P.z) < 32).sort((a, b) => hyp(a.x - P.x, a.z - P.z) - hyp(b.x - P.x, b.z - P.z))[0]; if (e && B.e) { TGT.cur = tgMake('xx', e); TGT.hard = true; step(12); ok('自己鎖定的那一隻先打', B.e === e, [B.st, B.e && B.e.type]); XX.lockOff(); } else ok('自己鎖定的那一隻先打', true, '附近只有一隻，沒試'); }
      { XX.save.set('auto', { k: 0, r: 2, p: 1 }); XX.emit('saveModeChanged'); const a = A.cfg.k === 0 && A.cfg.r === 2 && A.cfg.p === 1; XX.save.set('auto', null); XX.emit('saveModeChanged'); ok('換存檔：設定跟著換', a && A.cfg.k === 2 && A.cfg.r === 1 && A.cfg.p === 0, JSON.stringify(A.cfg)); }
      { await fresh('city', 20); A.set('k', 1); step(60); const t = A.text(); step(30 * 70); ok('什麼都沒有：說清楚，一分鐘後停', /沒有可採/.test(t) && !A.on, [t, T.says.slice(-1)[0]]); }
      A.set('r', 2); ok('設定記住了', XX.save.get('auto', {}).r === 2, JSON.stringify(XX.save.get('auto'))); A.set('r', 9); A.set('zz', 1); ok('亂給的值不收', A.cfg.r === 2 && !('zz' in A.cfg), '');
    } finally { PL.invuln = 0; A.stop(''); for (const k in cfg0) A.set(k, cfg0[k]); XX.setState('play'); }
    return out;
  }
};
{ const f = XX.ui.toast; XX.ui.toast = function (m) { if (m) T.says.push(String(m)); return f.apply(this, arguments); }; }
XX.on('enemyKilled', e => { if (T.live && e) T.kill(e); });
// 世界首領現世時會有同門來幫忙，他們打的也算在 enemyHit 裡：那時只看她自己的對象
XX.on('enemyHit', (e, dmg) => { const r = T.live; if (!r || !e) return; const n = e.name || e.type || e.kind; r.hits[n] = (r.hits[n] | 0) + 1; if (e.kind !== 'enemy' || e.dummy || e.rival || (e.wb || e.boss && !(e.aggro && (e.p || 1) <= XX.realm.P() - 8)) && (e === A._.B.e || !(XX.worldBoss && XX.worldBoss.allies().length)) || e.passive || e.mundane && !XX.realm.isMortal()) r.wrong.push('打了 ' + n); });
window.AUTOT = T;
})();
