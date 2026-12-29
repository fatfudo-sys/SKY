// 99-sx-fb-b2-1-foes.js — 〈汴河水寨〉的水匪：五種人的招與身子、巡哨的眼睛（地上一片淡黃扇形）、打瞌睡、跑去敲鑼、走過去點燈、背後打暈、追丟了就回去。
//   檔名排在打底的地圖（99-sx-sz-0-map.js）前面，所以全部寫在 onReady 裡。跟著這一趟的小抄是 SZ.bag()。說明：docs/modules/fuben-shuizhai.md 第 3、4、15 節
const XX = window.XX;
if (XX && XX.onReady) XX.onReady(function szFoes() {
  const MD = XX.modi, ES = XX.enemySys, W = XX.wangu, SZ = XX.shuizhai; if (!MD || !MD.fires || !ES || !W || !W.fx || !SZ) return;
  const P = S.player, FI = MD.fires, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const angd = (a, b) => { const d = b - a; return Math.atan2(sin(d), cos(d)); }, turn = (e, yaw, dt, r) => { e.yaw += clamp(angd(e.yaw, yaw), -r * dt, r * dt); };
  // 「跑」= 真的在跑（按著 Shift、搖桿推到底）。走路不算：走路的腳步聲只有貼到身邊才聽得見
  const runAt = () => { const m = typeof MOVE !== 'undefined' ? MOVE : { walk: 4.4, run: 8.2 }; return (m.walk + m.run) / 2 * (typeof window.XX_speedMul === 'function' ? +window.XX_speedMul() || 1 : 1); };
  const R = SZ.rule = { runAt, see: 9, seeWatch: 11, deg: 80, dark: .55, t: .9, stat: { ko: 0, gong: 0, gave: 0, relit: 0 } };
  const on = R.on = () => !!(MD.run && MD.run.F.dun.id === 'shuizhai'), bag = () => SZ.bag();
  const L = (x, z) => MD.toWorld(x, z);
  /** 站在高蘆葦裡（x, z 世界座標） */
  const inReeds = R.inReeds = (x, z) => { if (!on()) return false; const s = MD.run.s, a = x - s.x, b = z - s.z; return (SZ.reeds[MD.run.F.f] || []).some(q => hyp(a - q[0], b - q[1]) < q[2]); };
  const hidden = R.hidden = () => inReeds(P.x, P.z);
  const lit = () => FI.at(P.x, P.z) > .22;
  const say = (e, text, col) => { try { XX.ui.floatText(e.x, e.y + e.h + .45, e.z, text, col || '#ffdca0', 1); } catch (er) { /* hud */ } };

  // ================= 五種人 =================
  const ST = (id, chance, stacks, dur) => ({ id, chance, stacks, dur });
  const at = o => Object.assign({ act: .2, rec: .55, w8: 1, anim: 'sweep', element: 'earth' }, o);      // 出手的光用暗琥珀色：夜裡不刺眼
  const foot = (x, z) => MD.live ? MD.ground(x, z) : hAt(x, z), stand = (x, z, st) => MD.live ? MD.stand(null, x, z, null, st) : true;
  const BASE = { element: 'water', def: 1, mdef: 1, model: 'human', human: true, r: .42, h: 1.75, stride: 2.6, aggro: 12, guest: { foot, stand, drive: guard }, drive: seek, dieT: 2.2 };
  const put = (id, o) => { ES.types[id] = Object.assign({ id }, BASE, o); };
  put('sz_knife', { name: '水匪', hp: .75, atk: .75, speed: 4.4, reach: 2.2, attacks: [at({ id: 'chop', shape: 'cone', min: 0, max: 2.4, cd: 2.6, wind: .9, mult: .9, r: 2.6, angle: 100, lunge: .6 }), at({ id: 'pounce', anim: 'dash', shape: 'dash', min: 4, max: 8, cd: 8, wind: 1, mult: 1.1, len: 6.5, w: 1.3 })] });
  put('sz_hook', { name: '撓鉤手', hp: .85, atk: .75, speed: 3.8, reach: 3.8, attacks: [at({ id: 'poke', anim: 'thrust', shape: 'line', min: 0, max: 4, cd: 2.8, wind: .9, mult: .85, len: 4.3, w: .9 }), at({ id: 'haul', anim: 'thrust', shape: 'line', min: 2.5, max: 5, cd: 9, wind: 1.1, mult: .55, len: 5.2, w: 1, kb: -4 })] });
  put('sz_bow', { name: '弩手', hp: .6, atk: .75, speed: 3.6, reach: 12, keep: [6, 11], attacks: [at({ id: 'bolt', anim: 'cast', shape: 'shot', min: 3, max: 15, cd: 3.4, wind: 1, mult: .8, speed: 20, style: 'dart', cast: true }), at({ id: 'shove', shape: 'cone', min: 0, max: 1.8, cd: 3, wind: .9, mult: .35, r: 2, angle: 100, kb: 4 })] });
  put('sz_watch', { name: '哨子', hp: .65, atk: .65, speed: 4.6, reach: 2, attacks: [at({ id: 'swing', shape: 'cone', min: 0, max: 2.2, cd: 2.8, wind: .9, mult: .75, r: 2.4, angle: 100 })] });
  put('sz_big', { name: '刀頭', hp: 1.7, atk: 1, speed: 3.5, reach: 2.8, r: .55, h: 2.05, elite: true, sa: 1, attacks: [at({ id: 'heavy', anim: 'slam', shape: 'cone', min: 0, max: 3, cd: 3.8, wind: 1.2, rec: .9, mult: 1.6, r: 3.3, angle: 120, kb: 5 }), at({ id: 'back', shape: 'circle', at: 'self', min: 0, max: 2.4, cd: 10, wind: 1.2, mult: 1.1, r: 2.9, kb: 3, status: ST('stun', .4, 1, .6) })] });
  // 同一種人也不是一個樣子
  const LOOKS = {
    sz_knife: ['man,patched,brown,headband,sabre', 'man,stocky,patched,red,headband,sabre', 'man,young,blue,headband,sabre', 'man,patched,black,cap,sabre', 'man,thin,patched,grey,douli,sabre'],
    sz_hook: ['man,patched,grey,headband,spear', 'man,stocky,brown,douli,spear', 'man,suoyi,patched,spear'],
    sz_bow: ['man,patched,green,headband,basket,short', 'man,black,douli,basket,short', 'man,young,brown,cap,basket,short'],
    sz_watch: ['man,patched,blue,cap,lantern', 'man,stocky,brown,douli,lantern', 'man,young,grey,headband,lantern'],
    sz_big: ['man,big,black,brown,headband,sabre', 'man,big,patched,red,sabre']
  };
  let looks = 0;
  const spawned = (e, G, run) => {
    const list = LOOKS[e.type]; if (!list) return; e.look = list[(looks++ + (G && G.k | 0)) % list.length]; e.lk = null; e.noJoin = true;      // noJoin：打一個不會把隔壁區的也叫來
    e.szg = { s: 0, mode: 'post', yaw: e.yaw, x: e.x, z: e.z, t: Math.random() * 5, i: 0 };
    const loop = G && LOOP[G.id] && LOOP[G.id][(G.k | 0) - 1]; if (loop) { e.szg.loop = loop.map(q => L(q[0], q[1])); e.szg.mode = 'patrol'; }
    if (G && G.id === 'a2a' && e.type === 'sz_watch') { e.szg.mode = 'doze'; e.pose = 'sit'; e.sitLow = true; e.yaw = e.szg.yaw = 0; R.dozer = e; }
  };
  // 會走動的人（樓層座標；第幾個 = 組裡第幾個出來的）。沒寫的人站崗，左右張望
  const LOOP = { a2a: [null, [[-10, -16], [-10.5, -22], [-6, -25.5], [-4, -19]]], a2b: [[[7, -15], [9, -22], [5, -24]], [[10.5, -19], [6, -13.5], [3, -18]]], a3w: [[[-23, 3], [-27, 7.5], [-22, 7]], null, [[-24, -3], [-30, -1.5], [-27, 3]]], a3e: [null, null, [[24, 8], [30, 5], [27, -1]]], a4: [null, null, [[-9, 26], [-4, 21], [-2, 29]]], b2: [null, null, [[-7, -28], [2, -30], [6, -26], [-2, -24]], null, null, [[3, -20], [-6, -17]]] };

  // ================= 沒發現人的時候 =================
  const groupOf = e => MD.group(e.mdG0), gongOf = e => (SZ.gongs[MD.run.F.f] || []).find(g => g.group === e.mdG0 && !bag().gong.includes(g.id));
  const runner = G => G.foes.find(e => e.alive && e.szg && (e.szg.mode === 'run' || e.szg.mode === 'shout'));
  /** 這一刻他看不看得到主角 */
  const sees = R.sees = e => {
    if (XX.player.dead || P.fly || Math.abs(P.y - e.y) > 3) return false; const q = e.szg, dx = P.x - e.x, dz = P.z - e.z, d = hyp(dx, dz), v = hyp(P.vx || 0, P.vz || 0);
    const run = v > runAt(), doze = q.mode === 'doze', off = Math.abs(angd(e.yaw, Math.atan2(dx, dz)));
    if (!doze && d < (run ? 1.6 : off > 1.75 ? .75 : 1.1)) return true; if (hidden()) return false; if (doze && !(run && d < 5) && !(d < 3.5 && off < .9)) return false;
    if (!doze) { const r = (e.type === 'sz_watch' ? R.seeWatch : R.see) * (lit() ? 1 : R.dark); if (d > r || Math.abs(angd(e.yaw, Math.atan2(dx, dz))) > R.deg * PI / 360) return false; }
    return MD.sight(e, P);
  };
  const walkTo = (e, x, z, sp, dt) => { if (hyp(x - e.x, z - e.z) < .5) { e.mvT = 0; return true; } ES.net.move(e, x, z, sp, dt, true); turn(e, Math.atan2(x - e.x, z - e.z), dt, 4); return false; };
  function guard(e, dt, kb) {
    const q = e.szg; if (!q || !on()) { e.mvT = 0; return; } const G = groupOf(e); if (!G) return; q.t += dt;
    if (e === R.held) { e.mvT = 0; return; }
    const d = hyp(P.x - e.x, P.z - e.z), see = sees(e);
    if (q.mode !== 'run' && q.mode !== 'shout') {
      const s0 = q.s; q.s = clamp(q.s + (see ? dt / (R.t * (d < 4 ? .5 : 1)) : -dt * .5), 0, 1); if (s0 < .3 && q.s >= .3) say(e, '？');
      if (q.s >= 1) { if (!runner(G)) { q.mode = 'shout'; q.w = .8; e.pose = ''; say(e, '誰！', '#ffb48a'); W.sfx.alarm(e.x, e.z, .7); } else q.s = .9; }
    }
    if (d < 34) { const r = q.mode === 'doze' ? 3.5 : (e.type === 'sz_watch' ? R.seeWatch : R.see) * (lit() ? 1 : R.dark), a = q.mode === 'run' || q.mode === 'shout' ? 1 : q.s; W.fx.fan(e.x, e.z, e.yaw, r, q.mode === 'doze' ? 100 : R.deg, [1.05, .9 - .62 * a, .42 - .28 * a], (q.mode === 'doze' ? .22 : .34) + .34 * a); }
    if (kb) return;
    switch (q.mode) {
      case 'shout': e.mvT = 0; turn(e, Math.atan2(P.x - e.x, P.z - e.z), dt, 6); if ((q.w -= dt) > 0) return; { const g = gongOf(e); if (g) { const w = L(g.x, g.z); q.mode = 'run'; q.g = g; q.sp = clamp(MD.path.dist(e.x, e.z, w[0], w[1]) / 3, 1.8, 4.5); q.rt = 0; } else { q.mode = 'post'; MD.wake(G); } } return;
      case 'run': { const w = L(q.g.x, q.g.z); q.rt += dt; walkTo(e, w[0], w[1], q.sp, dt); if (hyp(w[0] - e.x, w[1] - e.z) < 1.7 || q.rt > 8) { q.mode = 'post'; ring(G, q.g); } return; }
      case 'doze': e.mvT = 0; if (q.s > .02) { turn(e, Math.atan2(P.x - e.x, P.z - e.z), dt, .8); } return;
      case 'relight': {
        const f = FI.get(q.lamp); if (!f || FI.is(q.lamp)) { q.mode = q.loop ? 'patrol' : 'back'; return; } if ((q.wait -= dt) > 0) { e.mvT = 0; return; }
        const w = [f.x + .9, f.z + .3]; if (!walkTo(e, w[0], w[1], 1.6, dt) && hyp(f.x - e.x, f.z - e.z) > 2) return; e.mvT = 0; turn(e, Math.atan2(f.x - e.x, f.z - e.z), dt, 4);
        if ((q.lt = (q.lt || 0) + dt) > 1.4) { q.lt = 0; FI.set(q.lamp, true, { quick: true }); const o = bag().out, i = o.indexOf(q.lamp); if (i >= 0) o.splice(i, 1); R.stat.relit++; say(e, '風真大。'); q.mode = q.loop ? 'patrol' : 'back'; MD.note(); } return;
      }
    }
    if (see && q.s > .25) { e.mvT = 0; turn(e, Math.atan2(P.x - e.x, P.z - e.z), dt, 1.1); return; }      // 好像看見什麼：停下來，慢慢轉過來
    if (q.mode === 'back') { if (walkTo(e, q.x, q.z, 1.5, dt)) q.mode = 'post'; return; }
    if (q.mode === 'patrol') { if (q.pause > 0) { q.pause -= dt; e.mvT = 0; turn(e, q.py + .8 * sin(q.pause * 2), dt, 1.6); return; } const w = q.loop[q.i % q.loop.length]; if (walkTo(e, w[0], w[1], 1.15, dt)) { q.i++; q.pause = 1.6; q.py = e.yaw; } else if (e.stuck > 1) { q.i++; e.stuck = 0; } return; }
    e.mvT = 0; turn(e, q.yaw + .75 * sin(q.t * .45), dt, 1.2);
  }
  // ================= 追的時候：躲進蘆葦就看不見（三步以內除外），走到最後看見的地方找一找 =================
  function seek(e, dt) {
    const d = hyp(P.x - e.x, P.z - e.z); if (!on() || !hidden() || d < 3.2) { e.szLx = P.x; e.szLz = P.z; return false; }
    if (e.szLx == null) { e.szLx = e.x; e.szLz = e.z; }
    if (hyp(e.szLx - e.x, e.szLz - e.z) > 2.4) walkTo(e, e.szLx, e.szLz, e.T.speed * .55, dt); else { e.mvT = 0; turn(e, e.yaw + 1, dt, 1.3); }
    return true;
  }

  // ================= 銅鑼 =================
  const ring = R.ring = (G, g) => {
    const b = bag(); if (b.gong.includes(g.id) || G.st === 'done') return; b.gong.push(g.id); R.stat.gong++; const w = L(g.x, g.z);
    W.sfx.bell(w[0], w[1]); try { XX.ui.floatText(w[0], MD.ground(w[0], w[1]) + 2.4, w[1], '噹！噹！', '#ffb48a', 1.3); } catch (e) { /* hud */ }
    MD.wake(G); if (!G.def.boss) for (let i = 0; i < 3; i++) G.left.push(['sz_knife', {}]); G.szRang = true; MD.note(); W.say('', '銅鑼響了。這一頭的人都醒了。');
  };
  /** 整趟鑼沒響過 */
  SZ.quiet = () => !(bag() && bag().gong.length);

  // ================= 追丟了：回自己的崗位（活著的人數照舊，倒下的不會回來） =================
  const extras = (G, dif) => { const m = G.def.more, l = m && (dif >= 2 ? m.top || m.hard : dif === 1 ? m.hard : null); return (l || []).reduce((n, q) => n + q[1], 0); };
  function giveUp(G) {
    const list = []; for (const e of G.foes) if (e.alive) { list.push([e.type, {}]); ES.remove(e); }
    if (!list.length && !G.left.length) return false; G.left = list.concat(G.left); G.foes = []; G.k = 0; G.st = 'up'; G.fresh = true; G.t = .3; G.szWoke = true; G.lost = 0; R.stat.gave++; return true;
  }
  function lostTick(dt, run) {
    for (const G of run.G) {
      if (G.st !== 'live' || G.def.boss) continue; const h = run.F.halls[G.def.hall]; let near = 99, seen = false, n = 0;
      for (const e of G.foes) if (e.alive) { n++; const d = hyp(e.x - P.x, e.z - P.z); near = Math.min(near, d); if (!seen && d < (hidden() ? 3.2 : 20) && (d < 3.2 || MD.sight(e, P))) seen = true; }
      if (!n) continue; const far = h && hyp(P.x - run.s.x - h.x, P.z - run.s.z - h.z) > h.r + 16;
      G.lost = (hidden() && !seen) || (far && near > 8) || (!seen && near > 12) ? (G.lost || 0) + dt : 0;
      if (G.lost > 4 && giveUp(G)) W.say('', '他們找不到人，回崗位去了。');
    }
  }

  // ================= 背後打暈、睡著的人 =================
  const sleepers = R.sleepers = [];
  /** 把一個人換成不會動的影子（打暈睡著，或你走過去以後他還站在原地） */
  const figure = R.figure = (e, sleep) => { const f = ES.figure({ x: e.x, y: e.y, z: e.z, yaw: e.yaw, look: e.look || LOOKS.sz_knife[0], pose: sleep ? 'sit' : '', sitLow: sleep, sc: e.sc || 1, seed: e.seed, tag: sleep ? 'ko' : 'left' }); ES.figures.push(f); sleepers.push(f); return f; };
  const unfigure = () => { for (const f of sleepers) { const i = ES.figures.indexOf(f); if (i >= 0) ES.figures.splice(i, 1); } sleepers.length = 0; };
  const drop = (G, e) => { const i = G.foes.indexOf(e); if (i >= 0) G.foes.splice(i, 1); };
  const knock = R.knock = e => {
    const G = groupOf(e); if (!G || !e.alive) return false; drop(G, e); figure(e, true); ES.remove(e); R.stat.ko++; W.sfx.hush();
    if (!bag().seen.includes('ko')) { bag().seen.push('ko'); W.say('', '他靠著柱子，睡著了。'); }
    if (!G.left.length && !G.foes.some(o => o.alive)) MD.pass(G.id);
    return true;
  };
  // 正要去敲鑼的人，挨一下就倒，不吵醒別人
  XX.on('enemyHit', e => { if (!e || !e.md || !e.szg || !on()) return; const m = e.szg.mode; if (m !== 'run' && m !== 'shout') return; const G = groupOf(e); if (!G) return; e.szg.mode = 'post'; drop(G, e); if (e.alive) { figure(e, true); ES.remove(e); } R.stat.ko++; if (!G.left.length && !G.foes.some(o => o.alive)) MD.pass(G.id); });
  const behind = e => { const d = hyp(P.x - e.x, P.z - e.z); return d < 2.9 && Math.abs(P.y - e.y) < 1.6 && (e.szg.mode === 'doze' || Math.abs(angd(e.yaw, Math.atan2(P.x - e.x, P.z - e.z))) > 1.75); };
  const KO = { id: 'sz_ko', x: 0, z: 0, y: 0, r: 3.1, prio: 1.2, off: true, label: '打暈', onInteract() { const e = R.target; if (!e || !e.alive || e.aggro) return; R.held = e; W.hold({ x: e.x, z: e.z, y: e.y + 1.7, grace: .35, sec: e.type === 'sz_big' ? 1.4 : .8, done() { R.held = null; knock(e); }, cancel() { R.held = null; } }); } };
  let off = null;
  function koTick() {
    let b = null, bd = 9; for (const e of XX.enemies) if (e.alive && e.md && e.szg && !e.aggro && behind(e)) { const d = hyp(P.x - e.x, P.z - e.z); if (d < bd) { bd = d; b = e; } }
    R.target = R.held || b; const t = R.target; KO.off = !t || !!W.busy(); if (t) { KO.x = t.x; KO.z = t.z; KO.y = t.y; }
  }

  // ================= 捏熄了燈：最近的人走過去點 =================
  R.lampOut = id => { const f = FI.get(id); if (!f) return null; let b = null, bd = 22; for (const e of XX.enemies) if (e.alive && e.md && e.szg && !e.aggro && e.szg.mode !== 'run' && e.szg.mode !== 'shout') { const d = hyp(e.x - f.x, e.z - f.z) * (e.szg.mode === 'doze' ? 3 : 1); if (d < bd) { bd = d; b = e; } } if (b) { b.szg.mode = 'relight'; b.szg.lamp = id; b.szg.wait = 2.6; b.szg.lt = 0; say(b, '咦？燈怎麼熄了。'); } return b; };

  // ================= 掛上 =================
  const enter = () => { unfigure(); R.held = R.target = null; if (off) off(); off = XX.playerFx.addInteractable(KO); };
  const leave = () => { unfigure(); if (off) { off(); off = null; } R.held = R.target = R.dozer = null; };
  const tick = (dt, run) => { const hid = hidden(); for (const e of XX.enemies) if (e.md) e.noTag = !e.aggro && !(e.szg && e.szg.s > .1) && (hid || hyp(e.x - P.x, e.z - P.z) > 6); for (const e of XX.enemies) if (e.md && e.aggro && e.pose === 'sit') { e.pose = ''; e.sitLow = false; } koTick(); lostTick(dt, run); };
  const wake = (G, run) => {
    if (G.szWoke) { const n = Math.min(extras(G, run.dif), G.left.length); G.left.length -= n; }      // 回過崗位的組：凶險多出來的人不再補一次
    for (const e of G.foes) if (e.alive && e.szg) { e.szg.s = 0; e.szg.mode = 'post'; e.pose = ''; }
  };
  const fall = () => { unfigure(); R.held = null; };      // 倒下重來：沒清完的組整組回來，睡著的影子也收掉
  for (const f of [1, 2]) MD.floor('shuizhai', f, { spawn: spawned, enter, leave, unload: unfigure, tick, wake, fall });
}, 'shuizhai:foes');
