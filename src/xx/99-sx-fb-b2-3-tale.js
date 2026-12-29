// 99-sx-fb-b2-3-tale.js — 〈汴河水寨〉的字與路：一路上的短句、任務列與指路、狀態列、自動模式。
//   指路：SZ.goals 裡的函式先問先算（首領那一份可以 SZ.goals.unshift(…)）：(run) → null 或 { text, x, z（樓層座標）, h, hand 要自己動手的那一件 }。
//   全部寫在 onReady 裡（檔名排在打底的地圖前面）。說明：docs/modules/fuben-shuizhai.md 第 1、15 節
const XX = window.XX;
if (XX && XX.onReady) XX.onReady(function szTale() {
  const MD = XX.modi, W = XX.wangu, SZ = XX.shuizhai; if (!MD || !MD.fires || !W || !SZ || !SZ.rule || !SZ.pass) return;
  const P = S.player, R = SZ.rule, on = R.on, bag = () => SZ.bag(), L = (x, z) => MD.toWorld(x, z), hyp = Math.hypot, once = SZ.once, err = (w, e) => XX.logErr && XX.logErr('shuizhai.' + w, e);

  // ================= 一路上的話：走到了、看到了才說，每一句一趟只說一次 =================
  const near = (run, x, z, r) => hyp(P.x - run.s.x - x, P.z - run.s.z - z) < r;
  function lines(run) {
    const lx = P.x - run.s.x, lz = P.z - run.s.z, f = run.F.f;
    if (f === 1) {
      const d = R.dozer; if (d && d.alive && !d.aggro && hyp(d.x - P.x, d.z - P.z) < 9) once('doze', '', '他抱著一件小棉襖，睡著了。');
      if (lz > -37 && lz < -10 && XX.enemies.some(e => e.alive && e.md && e.szg && !e.aggro && e.szg.mode !== 'doze' && hyp(e.x - P.x, e.z - P.z) < 17)) once('eyes', '', '地上淡黃的一片，就是他的眼睛。\n從背後走近，也能讓他睡一覺。');
      if (near(run, 0, 26, 13)) once('winch', '', '絞盤上的鐵鍊是新的。\n柵後面，有燈。');
    } else {
      if (lz > -38) { once('talk1', '水匪', '「拿棉襖墊酒窖？」'); once('talk2', '另一個', '「你墊你的，我那件不墊。」'); }
      if (near(run, -28, -4, 15) && SZ.rule.on() && bag().bow.length < 2) once('bow', '滄溟散人', '「箭樓的弩塗了魚油，沾火就著。」');
      if (near(run, 0, 40, 13) && !run.won) once('ship', '', '貨船還在。\n八大包衣裳，一包也沒拆。');
    }
  }
  // 進場的話等地名的大字走了再說
  function greet(run) {
    if (run.F.f !== 1) return;
    if (run.past) { once('past', '', '陣靈把那一夜的水影留在這裡。\n水是假的，衣裳還是想讓人把它帶回去。'); return; }
    once('boat', '老槳頭', '「前頭水淺，我只能送到這兒。\n最小的那雙鞋，勞你也帶回來。」');
    once('hint', '滄溟散人', '「想不驚動人，就走蘆葦。\n燈照得到的地方，他們也看得到。」');
  }

  // ================= 往哪裡走 =================
  const W1 = { id: 'w_a4' }, goal1 = run => {
    const d = id => run.done.has(id), lz = P.z - run.s.z, lx = P.x - run.s.x, F = run.F, w = SZ.winch[1][0];
    if (MD.doorOpen('gate1')) return { text: '穿過水柵，往水寨裡走', x: F.down.x, z: F.down.z, h: 2 };
    if (near(run, 0, 26, 15) || d('a3w') || d('a3e')) return { text: '轉開水柵的絞盤', x: w.x, z: w.z, h: 2.4, hand: 'winch' };
    if (lz < -34) return { text: '往蘆葦裡走', x: 0, z: -28, h: 2 };
    if (near(run, -26, 2, 13) || lx < -9) return { text: '穿過蘆葦深處', x: -16, z: 12, h: 2 };
    if (near(run, 24, 4, 13) || lx > 9) return { text: '過哨樓，往水柵走', x: 14, z: 15, h: 2 };
    return { text: '西邊是蘆葦，東邊是浮橋', x: -15, z: -9.5, h: 2 };
  };
  const goal2 = run => {
    const d = id => run.done.has(id), b = bag(), F = run.F;
    if (run.won) { if (!run.keep.said) return null; const c = F.chest; return c && XX.fuben.pending() ? { text: '打開船邊的箱子', x: c.x, z: c.z, h: 1.6, hand: 'chest' } : { text: '衣裳找回來了', x: F.exit.x, z: F.exit.z, h: 2 }; }
    if (d('tou')) return { text: '到東灣看看貨船', x: 0, z: 36, h: 2.4 };
    if (MD.doorOpen('gate2')) return { text: '上聚義台', x: 0, z: 10, h: 2.4 };
    const bows = SZ.bows[2].filter(q => !b.bow.includes(q.id)), west = near(run, -28, -4, 14), east = near(run, 28, -4, 14);
    const gBow = () => { let q = bows[0]; for (const o of bows) if (hyp(P.x - L(o.x, o.z)[0], P.z - L(o.x, o.z)[1]) < hyp(P.x - L(q.x, q.z)[0], P.z - L(q.x, q.z)[1])) q = o; return west ? { text: '燒斷大弩的弦（' + (2 - bows.length) + '／2）', x: q.x, z: q.z, h: 2.6, hand: 'bow' } : { text: '到西箭樓去，廢掉大弩', x: -21, z: -10, h: 2 }; };
    const gEr = () => MD.alive('er') && d('b3e') ? { text: '打倒二當家', x: 28, z: -4, h: 2.4 } : { text: b.crew.length ? '到貨倉裡面去' : '到貨倉找船工', x: 33, z: -3.5, h: 2, hand: east && !b.crew.length ? 'crew' : null };
    const er = d('er'), bowsOk = !bows.length;
    if (east && !er) return gEr(); if (!bowsOk && (west || er || P.x - run.s.x < -4)) return gBow();
    if (!er) return gEr(); if (!bowsOk) return gBow();
    if (!d('b3w') && MD.alive('b3w')) return { text: '西箭樓還有人盯著', x: -28, z: -4, h: 2 };
    const w = SZ.winch[2][0]; return { text: '轉開第二道水柵', x: w.x, z: w.z, h: 2.4, hand: 'winch' };
  };
  SZ.goals = [run => run.F.f === 1 ? goal1(run) : goal2(run)];
  let GC = null, gcT = -9;
  SZ.goal = () => { if (!on()) return null; if (XX.time - gcT < .25 && XX.time >= gcT && GC && GC.run === MD.run) return GC.g; let g = null; for (const f of SZ.goals) { try { g = f(MD.run); } catch (e) { err('goal', e); } if (g) break; } gcT = XX.time; GC = { run: MD.run, g }; return g; };
  { const TL = XX.townLife, q0 = TL && TL.quest, Q = {}; if (q0) TL.quest = function () { if (!on()) return q0.apply(this, arguments); const g = SZ.goal(); if (!g) return q0.apply(this, arguments); const run = MD.run; Q.stage = 'shuizhai' + run.F.f; Q.title = '汴河水寨・' + run.F.name; Q.text = g.text; Q.hidden = false; if (g.x == null) Q.target = null; else { const w = L(g.x, g.z); Q.target = { x: w[0], z: w[1], y: MD.ground(w[0], w[1]), h: g.h || 2.2, r: 2 }; } return Q; }; }
  // 狀態列：一眼看得到還差什麼
  const status = run => { if (run.won) return '衣裳找回來了'; if (run.bossOn) return ''; const b = bag(), quiet = b.gong.length ? '' : '鑼沒響'; if (run.F.f === 1) return quiet; if (MD.doorOpen('gate2') || run.done.has('tou')) return quiet; return '大弩 ' + b.bow.length + '／2　船工 ' + b.crew.length + '／6'; };

  // ================= 自動模式：會走、會打；絞盤、大弩、船工留給玩家。要悄悄走請自己走 =================
  let auT = 0; const AU = SZ.auto = { last: '' };
  function autoTick(dt, run) {
    const A = XX.auto; if (!A || !A.on || (auT -= dt) > 0) return; auT = .4; const m = A.mode(); if (m.paused || m.foes || /fight|flee|rest|pick/.test(m.st) || W.busy() || A.walking || P.air || !XX.canMove() || SZ.chased()) return;
    const say = t => { AU.last = t; A.stop(t); }, g = SZ.goal(); if (!g || g.x == null) return; const w = L(g.x, g.z), d = hyp(w[0] - P.x, w[1] - P.z);
    if (d < 3) { if (g.hand) say(g.hand === 'winch' ? '絞盤要自己轉。自動已停' : g.hand === 'bow' ? '弩弦要自己燒。自動已停' : '船工要自己解開。自動已停'); else if (run.F.f === 1 && MD.doorOpen('gate1')) say('往水寨裡走，自己決定。自動已停'); return; }
    A.walkTo({ x: w[0], z: w[1], r: 1.6 }, { name: '' });
  }

  // ================= 掛上 =================
  let lt = 0, age = 0, greeted = false;
  const banner = () => { const e = document.getElementById('xhBanner'); return !!e && e.classList.contains('on') && !e.classList.contains('out'); };
  const enter = () => { GC = null; auT = 0; lt = .4; age = 0; greeted = false; };
  const tick = (dt, run) => { age += dt; if (!greeted && age > 2.5 && (!banner() || age > 9)) { greeted = true; greet(run); } if (greeted && (lt -= dt) <= 0) { lt = .4; lines(run); } autoTick(dt, run); };
  for (const f of [1, 2]) MD.floor('shuizhai', f, { enter, tick, status });
}, 'shuizhai:tale');
