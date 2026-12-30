// 99-sx-sc-2e-tale.js — 〈獸潮〉的字與路：SC.say / once / shout、任務列與指路（SC.goals）、狀態列、守關的自動模式。
//   指路：SC.goals 裡的函式先問先算，第 2 層與首領那一份用 SC.goals.unshift(…)：(run) → null 或 { text, x, z（樓層座標）, h, hand 要自己動手 }。
//   獸不是壞的：字一律「退了」「跑了」。說明：docs/modules/fuben-shouchao.md
const XX = window.XX;
{ const SC0 = XX && XX.shouchao, W0 = XX && XX.wangu, MD0 = XX && XX.modi; if (SC0 && W0 && MD0) {      // 別的檔案一載入就會用到的三句
  SC0.say = (name, text, sec) => W0.say(name, text, sec);
  SC0.once = (key, name, text, sec) => { const b = SC0.bag(); if (!b || b.said.includes(key)) return false; b.said.push(key); MD0.note(); return W0.say(name, text, sec); };
  // 喊的：現在就要聽見，前面還沒說的都不說了；同一句十秒內不重複
  let last = {}; SC0.shout = (name, text, sec) => { const t = XX.time; if (last[text] > t - 10 && last[text] <= t) return false; last[text] = t; if (Object.keys(last).length > 30) last = { [text]: t }; W0.hush(); return W0.say(name, text, sec || 3); };
} }
if (XX && XX.onReady) XX.onReady(function scTale() {
  const MD = XX.modi, W = XX.wangu, SC = XX.shouchao, U = SC && SC.guard, V = SC && SC.waves, B = SC && SC.bow, H = SC && SC.herd; if (!MD || !W || !V || !B) return;
  const P = S.player, hyp = Math.hypot, L = (x, z) => MD.toWorld(x, z), here = () => !!(MD.run && MD.run.F.dun.id === 'shouchao'), err = U.err, TOP = SC.TOP;
  const near = (x, z, r) => hyp(U.lx() - x, U.lz() - z) < r;

  // ================= 往哪裡走 =================
  const stair = () => { const s = U.lx() < 0 ? -1 : 1; return U.lz() > -48.5 && Math.abs(U.lx()) > 22 && Math.abs(U.lx()) < 30 ? { x: s * 26, z: -21.5 } : { x: s * 26, z: -46.5 }; };
  const bowAt = i => { const q = SC.bows[i]; return { x: q.x, z: q.z - 2.6 }; }; let nb = 0, nbT = -9; const need = () => { if (XX.time - nbT > 1.5 || XX.time < nbT) { nbT = XX.time; nb = B.need(); } return nb; };
  const goal1 = run => {
    if (V.ph === 'done') return { text: '開閘出關', x: run.F.down.x, z: run.F.down.z, h: 2.4 }; if (!U.onWall()) return Object.assign({ text: V.ph === 'on' ? '快回牆上去！' : '走石階，上關牆', h: 2 }, stair());
    if (V.ph === 'king') { const k = XX.enemies.find(e => e.alive && e.mdBoss); return { text: '把猿王趕下牆', x: k ? k.x - run.s.x : -26, z: k ? k.z - run.s.z : -16, h: 3.6 }; }
    if (V.ph === 'on') { const F = V.foes(); if (F.length) { let e = F[0]; for (const o of F) if (hyp(o.x - P.x, o.z - P.z) < hyp(e.x - P.x, e.z - P.z)) e = o; return { text: B.cur >= 0 ? '有獸上牆了！先離開床弩' : '把牆上的趕下去（' + F.length + '）', x: e.x - run.s.x, z: e.z - run.s.z, h: 2.4 }; } if (SC.gate.hp < 45 && SC.rock.left() && H.count().gate >= 6 && B.cur < 0) { const q = SC.rock.list.filter(q => !q.used).sort((a, b) => hyp(a.q.x - U.lx(), a.q.z - U.lz()) - hyp(b.q.x - U.lx(), b.q.z - U.lz()))[0].q; return { text: '把滾石推下去', x: q.x, z: q.z, h: 1.8, hand: 'rock' }; } }
    if (V.ph === 'ready' && V.w > 0 && B.cur < 0) { const q = SC.horns[U.lx() < 2 ? 0 : 1]; return { text: '喘口氣。準備好了就吹號角', x: q.x, z: q.z, h: 2, hand: 'horn' }; }
    if (B.cur >= 0) return { text: V.w === 0 ? '射退幾隻看看' : V.ph === 'ready' ? '等牠們來' : V.w === 3 ? '別讓山豕擠到門前' : '把獸群射退' }; const q = bowAt(need()); return { text: '到床弩那邊去', x: q.x, z: q.z, h: 2.2, hand: 'bow' };
  };
  SC.goals = SC.goals || []; SC.goals.push(run => run.F.f === 1 ? goal1(run) : null); let GC = null, gcT = -9;
  SC.goal = () => { if (!here()) return null; if (XX.time - gcT < .25 && XX.time >= gcT && GC && GC.run === MD.run) return GC.g; let g = null; for (const f of SC.goals) { try { g = f(MD.run); } catch (e) { err('goal', e); } if (g) break; } gcT = XX.time; GC = { run: MD.run, g }; return g; };
  { const TL = XX.townLife, q0 = TL && TL.quest, Q = {}; if (q0) TL.quest = function () { if (!here()) return q0.apply(this, arguments); const g = SC.goal(); if (!g) return q0.apply(this, arguments); const run = MD.run; Q.stage = 'shouchao' + run.F.f; Q.title = '鎮西關・' + run.F.name; Q.text = g.text; Q.hidden = false; if (g.x == null) Q.target = null; else { const w = L(g.x, g.z); Q.target = { x: w[0], z: w[1], y: MD.ground(w[0], w[1]), h: g.h || 2.2, r: 2 }; } return Q; }; }
  const status = run => { if (run.F.f !== 1 || run.bossOn) return ''; return V.ph === 'done' ? '守住了' : V.ph === 'idle' ? '還沒上牆' : V.bar(); };

  // ================= 自動模式：真的守。上最缺人的那一架，猿翻上來就下來打；門前擠滿了去推滾石；猿王留給玩家 =================
  const AU = SC.auto = { last: '', bows: 0, rocks: 0 }; let auT = 0, aim = null;
  const quiet = (A, s) => { const b = A._ && A._.B; if (b) { b.hold = Math.max(b.hold, s); b.noneT = 0; } };      // 站在弩後、等下一波：不是沒事做，別讓「附近沒有可打的」把它關掉
  function autoTick(dt, run) {
    const A = XX.auto; if (!A) return; if (!A.on) { if (B.auto && B.cur >= 0) B.auto = false; aim = null; return; } const m = A.mode(), say = t => { AU.last = t; A.stop(t); }, up = V.foes();
    if (V.ph === 'king') { if (V.t > 1.5) say('猿王要自己打。自動已停'); return; } if (V.ph === 'done') { if (V.end == null && !up.length && near(run.F.down.x, run.F.down.z, 3.4)) { say('守住了，閘開了。自動已停'); return; } }
    if (B.cur >= 0) { B.auto = true; if (up.length) { B.off('auto'); return; } quiet(A, .4); B.think(dt); if (V.ph === 'done') { B.off('auto'); return; } if ((auT -= dt) > 0) return; auT = 1; if (B.man > 0) return; const C = H.count(); if (V.rocksOn() && C.gate >= 7 && SC.rock.left() && SC.gate.hp < 92) { B.off('auto'); return; } if (V.ph === 'on' && V.t > 6 && XX.time - AU.t0 > 14) { const n = need(); if (n !== B.cur && !B.aimI) B.off('auto'); } return; }
    if ((auT -= dt) > 0) return; auT = .3; if (up.length || m.foes || /fight|flee|pick/.test(m.st) && m.e || W.busy() || P.air || !XX.canMove()) return; if (B.man > 0 || m.paused && !AU.wait) { AU.wait = false; return; }
    if (A.walking) return; if (XX.player.hp < XX.player.hpMax * .45 && V.ph === 'ready' && V.t > 5) return;      // 傷重：波間讓牠自己打坐
    let g, C = H.count(), rk = V.rocksOn() && C.gate >= 6 && SC.gate.hp < 94 ? SC.rock.list.filter(q => !q.used) : [];
    if (V.ph === 'done') g = run.F.down; else if (!U.onWall()) g = { x: (U.lx() < 0 ? -1 : 1) * 26, z: -20 }; else if (rk.length) { rk.sort((a, b) => hyp(a.q.x - U.lx(), a.q.z - U.lz()) - hyp(b.q.x - U.lx(), b.q.z - U.lz())); g = { x: rk[0].q.x, z: rk[0].q.z - .9, rock: rk[0].i }; } else { if (aim == null) aim = need(); g = Object.assign({ bow: aim }, bowAt(aim)); }
    if (near(g.x, g.z, g.rock != null ? 2 : g.bow != null ? 2.2 : 3)) { quiet(A, .7); AU.wait = true; if (g.rock != null) { if (SC.rock.push(g.rock)) AU.rocks++; } else if (g.bow != null && B.mount(g.bow, true)) { AU.bows++; AU.t0 = XX.time; aim = null; } return; }
    const w = L(g.x, g.z); A.walkTo({ x: w[0], z: w[1], y: MD.ground(w[0], w[1]), r: 1.2 }, { name: '' });
  }
  { const A = XX.auto, t0 = A && A.text; if (t0) A.text = function () { if (A.on && here() && MD.run.F.f === 1) { if (B.cur >= 0) return B.man > 0 ? '暫停・放手後接著' : V.ph === 'on' ? '守關・操床弩' : '守關・等牠們來'; } return t0.apply(this, arguments); }; }

  // ================= 一路上的話 =================
  let lt = 0, age = 0, greeted = false; const banner = () => { const e = document.getElementById('xhBanner'); return !!e && e.classList.contains('on') && !e.classList.contains('out'); };
  function greet(run) { if (run.F.f !== 1 || V.ph !== 'idle') return; if (run.past) { SC.once('past', '', '陣靈把那一夜的塵土又揚了起來。'); return; } SC.once('come', '韓鎮', '「谷口的塵，是獸。\n弩手不夠，你來得正好。上牆！」'); }
  function lines() { if (U.onWall() && V.ph === 'on' && V.w === 1 && V.t > 26 && SC.bow.big <= 0) SC.once('big', '韓鎮', '「擠成一團的，用藥火箭！\n煙裡的都會掉頭。」'); if (V.ph === 'on' && V.w >= 1 && H.count().gate >= 9 && SC.rock.left()) SC.once('rock', '守軍', '「門前擠滿了！\n城樓外頭有滾石！」'); }
  MD.floor('shouchao', 1, { enter() { GC = null; lt = .5; age = 0; greeted = false; auT = 0; aim = null; }, tick(dt, run) { age += dt; if (!greeted && age > 2.5 && (!banner() || age > 9)) { greeted = true; greet(run); } if (greeted && (lt -= dt) <= 0) { lt = .5; lines(); } autoTick(dt, run); }, status });
}, 'shouchao:tale');
