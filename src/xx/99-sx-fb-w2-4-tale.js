// 99-sx-fb-w2-4-tale.js — 萬骨洞的字與路：哭聲（聽得到，也看得到）、點燈時的短句、任務列與指路、狀態列、白芷的三句話、自動模式、門前的「哭聲」設定。
//   哭聲從更深的地方來。每哭一次，地上有一絲很淡的冷光從那個方向流過來，所以關了聲音也知道往哪裡走。燈點得越多，聲音越輕、冷光越淡；二十盞都亮了就停。
const XX = window.XX, W = XX && XX.wangu, MD = XX && XX.modi; if (!W || !W.deep) return;
const P = S.player, FI = MD.fires, FB = XX.fuben, { clamp, hyp } = W.math, on = W.on, D = MD.duns.wangu;

// ================= 哭聲 =================
let cryT = 3, thr = null, thrA = 0;
const quiet = run => run.won || run.bossOn || run.done.has('b5') || FI.warm > .35 || W.lampK() >= 1;
W.sob = function () {      // 哭一次：聲音一下、冷絲一條。回傳音量（測試用）
  const run = MD.run, F = run.F, k = W.lampK(), to = F.f === 1 ? [F.down.x, F.down.z - 1.5] : [0, 38], w = W.L(to[0], to[1]), set = W.cry(), g = W.tune.cry * (1 - .88 * k) * (F.f === 2 ? 1.35 : 1) * [0, .4, 1][set]; W.sfx.sob(g);
  let L = W.path(P.x, P.z, w[0], w[1], 17, 1); if (L.length < 7 && F.f === 1) { const v = W.L(15.6, -5.4); L = W.path(P.x, P.z, v[0], v[1], 17, 1); }      // 骨簾還關著：聲音從簾子後面來
  if (L.length > 6 && !(F.f === 1 && W.bag().flag.length < 4 && hyp(P.x - run.s.x, P.z - run.s.z + 16) < 21)) { thr = L.slice(2).reverse(); thrA = 0; } return g;      // 四旗坪裡地上已經有一條指旗的冷絲，不再疊一條
};
function cryTick(dt, run) {
  if (thr) { thrA += dt * .42; const a = .16 * (1 - .80 * W.lampK()); W.fx.thread(thr, thrA, .50, .55, [.40, .50, .92], a); W.fx.thread(thr, thrA, .16, .14, [.75, .85, 1.15], a, .02); if (thrA > 1.42) thr = null; }
  if (quiet(run)) return; if ((cryT -= dt) > 0) return; const e = W.tune.cryEvery, k = W.lampK(); cryT = (e[0] + Math.random() * (e[1] - e[0])) * (1 + 1.2 * k); W.sob();
}

// ================= 點燈的短句 =================
const LIT = { 1: '亮了。\n哭聲小了一點點。', 5: '牆上的小手印，看得見了。', 10: '回頭看，來的路是亮的。', 15: '哭聲很輕了。\n像是有人在聽。', 20: '二十盞，都亮了。\n哭聲停了。' }, LIT2 = { 1: '亮了。這裡你來過。', 10: '回頭看，來的路是亮的。', 20: '二十盞，都亮了。\n洞裡很安靜。' };
XX.on('modiFire', (id, lit, run) => { if (!lit || !on() || run !== MD.run) return; const f = FI.get(id); if (!f || f.d.temp) return; const n = FI.count(), t = (run.past ? LIT2 : LIT)[n]; if (t) W.once('lit' + n, '', t); });

// ================= 白芷：她是同伴或道侶才說。只有聲音，人在洞口 =================
const baizhi = () => { try { if (XX.daolv && XX.daolv.partner && XX.daolv.partner() === 'bai') return true; const G = XX.saga; if (!G) return false; const m = typeof G.mates === 'function' ? G.mates() : G.mates; if (Array.isArray(m) && m.some(q => q && q.name === '白芷')) return true; const c = G.comp && G.comp['白芷']; return typeof c === 'number' && c > Date.now() / 1000; } catch (e) { return false; } };
const BAI = { in: '「我在洞口守著。裡面的路，我記得。」', note: '「……那張字，不用撿。」', cage: '「十三號的籠子，開了沒有？\n……那就好。」' };
W.tell = k => { if (!BAI[k] || !baizhi()) return false; return W.once('bai_' + k, '白芷・傳音', BAI[k], 5.5); };

// ================= 往哪裡走 =================
// goals 裡的函式先問先算：(run) → null 或 { text, x, z（樓層座標）, h, hand 要自己動手 }。首領那一份可以 W.goals.unshift(…)
const GP = [[0, -29], [17.4, -3.2], [28.4, 12.6], [21, 34], [-7, 40]];
W.goals = [run => {
  const g = W.bag(), F = run.F, done = id => run.done.has(id), lz = P.z - run.s.z, m = [P.x, P.z];
  if (F.f === 1) {
    if (done('a3c')) return { text: '往更深的地方走', x: F.down.x, z: F.down.z, h: 2 };
    if (lz < -37 && !g.flag.length) return { text: MD.alive('a1') && !g.a1 ? '穿過霧口。笛聲歇了再走' : '穿過霧口，往裡走', x: 0, z: -30, h: 2 };
    if (g.flag.length < 4) { const n = W.nextFlag(), t = W.flagTold(); return t ? { text: '收四面旗（' + g.flag.length + '／4）', x: W.flags[n][0], z: W.flags[n][1], h: 3, hand: 'wg_flag_' + n } : { text: g.read.includes('stone') ? '照石頭上的日頭收旗（' + g.flag.length + '／4）' : '看看中間的石頭', x: 0, z: -17.4, h: 2.6, hand: 'wg_stone', dim: g.read.includes('stone') }; }
    const w = q => W.L(q[0], q[1]), e = w(GP[4]), my = MD.path.dist(m[0], m[1], e[0], e[1]); let i = 1; for (; i < 4; i++) { const v = w(GP[i]); if (MD.path.dist(v[0], v[1], e[0], e[1]) < my - 3) break; } i = run.wgGP = Math.max(i, run.wgGP | 0); if (i < 4) return { text: '穿過石廊，往裡走', x: GP[i][0], z: GP[i][1], h: 2 }; return      /* 走過的路口不再指回去 */ { text: '清出往下的路', x: GP[4][0], z: GP[4][1], h: 2 };
  }
  if (run.won) return { text: '四十一個人，都回家了', x: F.exit.x, z: F.exit.z, h: 2 };
  if (done('b4')) return { text: '進骨門，到祭壇去', x: 0, z: 32, h: 2 };
  if (g.cage.length < W.CAGES) { const L = W.cages() || []; let b = null, bd = 1e9; for (const c of L) if (!g.cage.includes(c.i)) { const w = W.L(c.fx, c.fz), d = hyp(w[0] - m[0], w[1] - m[1]); if (d < bd) { bd = d; b = c; } } if (b && !done('b2')) return { text: '到地牢去', x: -25, z: -27, h: 2 }; if (b) return { text: '打開籠子（' + W.freed() + '／' + W.KIDS + ' 個人出來了）', x: b.fx, z: b.fz, h: 1.9, hand: 'wg_cage' }; }
  return { text: '守骨壇的人在正廳', x: 0, z: 1, h: 2.4 };
}];
let GC = null, gcT = -1; W.goal = () => { if (!on()) return null; if (XX.time - gcT < .25 && XX.time >= gcT && GC && GC.run === MD.run) return GC.g; let g = null; for (const f of W.goals) { try { g = f(MD.run); } catch (e) { W.err('goal', e); } if (g) break; } gcT = XX.time; GC = { run: MD.run, g }; return g; };
{ const TL = XX.townLife, q0 = TL && TL.quest, Q = {}; if (q0) TL.quest = function () { if (!on()) return q0.apply(this, arguments); const g = W.goal(); if (!g) return q0.apply(this, arguments); const run = MD.run, t = run.won || g.bare ? '' : '　燈 ' + FI.count() + '／' + FI.total(); Q.stage = 'wangu' + run.F.f; Q.title = '萬骨洞・' + run.F.name; Q.text = g.text + t; Q.hidden = false; if (g.x == null || g.dim) Q.target = null; else { const w = W.L(g.x, g.z); Q.target = { x: w[0], z: w[1], y: MD.ground(w[0], w[1]), h: g.h || 2.2, r: 2 }; } return Q; }; }
// 狀態列：一眼看得到還差多少
const status = run => { if (run.won) return '天亮了'; if (run.bossOn) return ''; const g = W.bag(), a = '燈 ' + FI.count() + '／' + FI.total(); return run.F.f === 1 ? (g.flag.length < 4 ? a + '　旗 ' + g.flag.length + '／4' : a) : a + '　出來 ' + W.freed() + '／' + W.KIDS + ' 人'; };

// ================= 自動模式：會走、會打、會點燈；旗與籠子留給玩家 =================
{ const N = XX.nav; if (N && N.mapOf) { const m0 = N.mapOf; N.mapOf = (x, z) => MD.live && MD.owns(x, z) ? 'md' : m0(x, z); } }
let auT = 0; const AU = W.auto = { skip: new Map(), n: 0, last: '' };
function autoTick(dt, run) {
  const A = XX.auto; if (!A || !A.on || (auT -= dt) > 0) return; auT = .4; const m = A.mode(); if (m.paused || m.foes || /fight|flee|rest|pick/.test(m.st) || W.busy() || A.walking || P.air || !XX.canMove()) return; if (XX.enemies.some(e => e.alive && e.md && e.aggro && hyp(e.x - P.x, e.z - P.z) < 26)) return;
  const say = t => { AU.last = t; A.stop(t); };
  let b = null, bd = 24; for (const f of FI.list()) { if (f.goal || f.d.temp || f.d.act === false || (AU.skip.get(f.id) || 0) > XX.time || run.F.fire && run.F.fire.can && !run.F.fire.can(f, run)) continue; const d = MD.path.dist(P.x, P.z, f.x, f.z), e = hyp(f.x - P.x, f.z - P.z), q = e < 2.3 ? e : d; if (q < bd) { bd = q; b = f; } }
  if (b) { const d = hyp(b.x - P.x, b.z - P.z); if (d < 2.3) { if (hyp(P.vx, P.vz) < .5) { AU.n++; FI.kindle(b.id); auT = FI.hold + .5; } return; } const c = AU.tr === b.id ? ++AU.trN : (AU.tr = b.id, AU.trN = 0); if (c > 3) { AU.skip.set(b.id, XX.time + 60); return; } A.walkTo({ x: b.x, z: b.z, r: 1.7 }, { name: '燈' }); return; }
  const g = W.goal(); if (!g || g.x == null) return; const w = W.L(g.x, g.z), d = hyp(w[0] - P.x, w[1] - P.z);
  if (g.stop) { if (g.now || d < 3) { say(g.stop); return; } }
  else if (d < 3) { if (g.hand) say(g.hand === 'wg_stone' ? '石頭上有畫，自己看一看。自動已停' : g.hand === 'wg_cage' ? '籠子要輕輕開，自己來。自動已停' : '旗要自己收。自動已停'); else if (run.F.f === 1 && run.done.has('a3c')) say('再往下就是深處，自己走吧。自動已停'); return; }
  if (g.dim) { say('照石頭上的日頭收旗，自己來。自動已停'); return; } A.walkTo({ x: w[0], z: w[1], r: 1.6 }, { name: '' });
}

// ================= 掛上 =================
const enter = run => { cryT = 3.5; thr = null; GC = null; AU.skip.clear(); auT = 0; if (run.F.f === 1) W.tell('in'); else { W.once('deep', '', run.past ? '石階還是很小。' : '哭聲近了。\n石階很小，像照著孩子的步子鑿的。'); } };
for (const f of [1, 2]) MD.floor('wangu', f, { enter, status, tick(dt, run) { cryTick(dt, run); autoTick(dt, run); } });
// 門前：哭聲可以調小，也可以關
D.extra = () => [{ label: '哭聲：' + ['關', '小聲', '開'][W.cry()], small: '地上的冷光還是看得到', act: () => { W.cry([2, 0, 1][W.cry()]); FB.open('wangu'); return null; } }];
