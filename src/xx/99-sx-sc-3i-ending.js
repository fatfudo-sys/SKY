// 99-sx-sc-3i-ending.js — 〈獸潮〉收尾、第 2 層的指路、狀態列與自動模式。
//   三根釘拔完：獸王低頭碰一下你的手；接著三個鏡頭各一句（獸群回山、關上的兵放下弩、韓鎮把麻布披在小兵身上），右下角可以略過。說完才報過關、放箱子。
//   記帳在一拔完就做（重新整理也不會重打）；還沒演完就離開，回來從第一句接著演。
const XX = window.XX, SC = XX && XX.shouchao, X = SC && SC.foe, MD = XX && XX.modi, KIT = XX && XX.mobKit; if (!X || !KIT) return;
const ES = XX.enemySys, P = S.player, B = XX.szBoss, W = XX.wangu, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, PI = Math.PI, rnd = Math.random, min = Math.min, max = Math.max, { clamp, lerp, sst } = B, now = () => XX.time || 0;
const HALL = { x: 7.5, z: 42, r: 15.5 }, LINES = [['', '牠低下頭，鼻尖碰了一下你的手。\n是熱的。', 5], ['', '眼裡的紅都退了。\n谷裡的獸跟在牠後頭，一隻一隻走回山裡。', 5.4], ['守軍', '「……不用射了。\n弦都鬆了吧，把傢伙放下。」', 4.6], ['', '韓鎮解下肩上的麻布，\n披在一個睡著的小兵身上。', 5]];
let E = null, KG = null, cast = null, march = null; X.ending = () => E;
const wall = X.tune.wall = { x: 0, y: 12.05, z: -58.6 }, NAP = { x: 5.0, z: -47.6, yaw: 1.1 };
const add = o => { const f = ES.figure(o); ES.figures.push(f); return f; }, drop = L => { if (L) for (const f of L) { const i = ES.figures.indexOf(f); if (i >= 0) ES.figures.splice(i, 1); } };
const lock = on => { try { XX.lockMove('sc_end', on); } catch (e) { /* 沒有這一支 */ } };
// ---- 王與獸 ----
function marchOn(stay) {      // 回山：王在前頭，兩邊跟著狼、豕、鹿
  if (march) return; const s = MD.live, L = [], low = XX.quality === 'low' || S.quality === 'low', n = low ? 8 : 12, K = ['scWolf', 'scDeer', 'scBoar', 'scWolf', 'scDeer', 'scWolf', 'scBoar']; for (let i = 0; i < n; i++) { const m = K[i % K.length], sd = i & 1 ? 1 : -1, x = HALL.x + sd * (3.4 + (i % 3) * 1.8 + rnd()), z = HALL.z - 7 - (i >> 1) * 2.1 - rnd(); L.push(add({ T: { model: m, hover: 0, spawnT: 0 }, x: s.x + x, z: s.z + z, y: MD.ground(s.x + x, s.z + z), yaw: 0, r: .6, h: 1.2, sc: m === 'scBoar' ? 1.2 : m === 'scDeer' ? 1.1 : 1.1, alive: true, mv: .4, v: 1.9 + rnd() * .5 })); } L.push(add({ who: '虎嘯天', look: 'man,stocky', x: s.x + HALL.x - 3.0, z: s.z + HALL.z - 5.2, y: MD.ground(s.x + HALL.x - 3, s.z + HALL.z - 5.2), yaw: 0, tag: 'scEnd', seed: .5, mv: .42, v: 1.75, man: 1 })); march = L;      // 虎嘯天跟著走，沒有回頭
  if (KG && !stay) { X.place(KG, s.x + HALL.x, s.z + HALL.z - 3, .02); KG.y = MD.ground(KG.x, KG.z); }
}
function marchTick(dt) { if (!march) return; const s = MD.live; for (const f of march) { f.z += f.v * dt; f.x += sin(now() * .5 + f.seed * 9) * .15 * dt; f.y = MD.ground(f.x, f.z); const u = f.z - s.z - HALL.z - 9; if (f.man) f.fade = 1 - clamp(u / 4, 0, 1); else f.mist = clamp(u / 4, 0, 1); f.vis2 = u < 4; if (rnd() < dt * 2) B.dust(f.x, f.y, f.z, .3, 1, X.DUST); } }
function kingTick(dt) {
  const e = KG; if (!e) return; if (!XX.enemies.includes(e)) { KG = null; return; } e.dieT = min(e.dieT, 1); e.scGo = 99; e.scRed = max(0, (e.scRed || 0) - dt * .5); e.scKneel = max(0, (e.scKneel || 0) - dt * .8); e.scGlow = 0; e.scDizzy = 0; e.cur = null; e.state = 'idle';
  if (!march) { if (!E || !E.sh) return; e.scBow = min(.56, (e.scBow || 0) + dt * .34); return; } e.scBow = max(0, (e.scBow || 0) - dt); const s = MD.live, v = 1.7 * dt; e.z += v; e.gz = e.z; e.gx = e.x; e.mvT = .5; e.mv = .45; e.y = MD.ground(e.x, e.z); e.yaw = .02; const u = e.z - s.z - HALL.z - 9.5; e.mist = clamp(u / 4, 0, 1); if (u > 4.4) { ES.remove(e); KG = null; }
}
// ---- 關上與燈下的人 ----
const MEN = ['man,grey,headband,spear', 'man,brown,strawhat,spear', 'man,young,grey,headband,spear', 'man,old,brown,headband,spear'];
function castOn() { if (cast) return; const s = MD.live, L = []; for (let i = 0; i < 4; i++) L.push(add({ x: s.x + wall.x - 3.6 + i * 2.4, y: s.y + wall.y, z: s.z + wall.z + (i & 1 ? .25 : 0), yaw: (i - 1.5) * -.08, look: MEN[i], pose: 'guard', tag: 'scEnd', seed: .13 + i * .21, bow: 1 })); const h = add({ x: s.x + NAP.x - 1.6, y: 0, z: s.z + NAP.z - .5, yaw: NAP.yaw, who: SC.hanBare || '韓鎮', look: 'man,stocky,blue,headband', tag: 'scEnd', seed: .37 }), k = add({ x: s.x + NAP.x, y: 0, z: s.z + NAP.z, yaw: -2.2, look: 'boy,grey,bun', pose: 'sit', sitLow: true, tag: 'scEnd', seed: .7 }); for (const f of [h, k]) f.y = MD.ground(f.x, f.z); L.push(h, k); L.han = h; L.kid = k; cast = L; }
function castTick(dt) { const L = cast, Q = X.live(); if (!L) { if (Q && Q.cloth) Q.cloth.hide = true; return; } const k3 = E ? E.k >= 3 ? min(1, (E.kt || 0) / 2.2) : 0 : 1, k2 = E ? E.k >= 2 ? sst(.8, 2.2, E.k > 2 ? 9 : E.kt || 0) : 0 : 1; for (let i = 0; i < 4; i++) { const f = L[i]; f.pose = k2 > .3 + i * .12 ? '' : 'guard'; } const h = L.han; h.pose = k3 > .25 ? 'bow' : ''; if (k3 > .95 && !(E && E.k === 3 && E.kt < 3.4)) h.pose = ''; if (!Q || !Q.cloth) return; const c = Q.cloth, u = sst(.25, .95, k3), s = Q.s; c.hide = false; const hx = h.x - s.x + sin(h.yaw) * .45, hz = h.z - s.z + cos(h.yaw) * .45; X.put(c, lerp(hx, L.kid.x - s.x, u), lerp(1.12, .66, u) + MD.ground(L.kid.x, L.kid.z) - s.y, lerp(hz, L.kid.z - s.z - .02, u), L.kid.yaw); }
// ---- 鏡頭 ----
function shot(i) {
  const s = MD.live; if (!s || !E) return; E.k = i; E.kt = 0; E.sh = 1; const G = (x, z, h) => [s.x + x, MD.ground(s.x + x, s.z + z) + h, s.z + z];
  if (i === 0) { const e = KG; const dx = -1, dz = 0, px = s.x + HALL.x + 2.4, pz = s.z + HALL.z - 1.5; XX.teleport(px, pz, -PI / 2); if (e) { X.place(e, px + dx * 6.3, pz + dz * 6.3, PI / 2); e.y = MD.ground(e.x, e.z); } try { XX.playClip && XX.playClip('interact', .5, { force: true }); } catch (er) { /* 姿勢 */ } const mx = P.x + dx * 1.9, mz = P.z + dz * 1.9, rx = -dz, rz = dx, y = MD.ground(mx, mz); B.film.start({ from: [mx + rx * 7.6 - dx * 1.2, y + 1.5, mz + rz * 7.6 - dz * 1.2], to: [mx + rx * 5.6 - dx * .6, y + 1.35, mz + rz * 5.6 - dz * .6], look: [mx + dx * .5, y + 1.55, mz + dz * .5], sec: 40 }); }
  else if (i === 1) { marchOn(); B.film.start({ from: G(HALL.x - 4.5, HALL.z - 14, 2.2), to: G(HALL.x - 3.4, HALL.z - 12.2, 4.6), look: () => [s.x + HALL.x + .6, s.y + 3.4, s.z + HALL.z + 8], sec: 40 }); }
  else if (i === 2) { castOn(); B.film.start({ from: [s.x + wall.x + 7.4, s.y + wall.y + 1.9, s.z + wall.z - .9], to: [s.x + wall.x + 6.2, s.y + wall.y + 1.65, s.z + wall.z - .8], look: [s.x + wall.x - 1.5, s.y + wall.y + 1.05, s.z + wall.z + .5], sec: 40 }); }
  else { castOn(); B.film.start({ from: G(NAP.x - 2.4, NAP.z + 4.0, 1.9), to: G(NAP.x - 1.6, NAP.z + 3.0, 1.5), look: () => G(NAP.x - .5, NAP.z, .85), sec: 40 }); }
}
const clean = () => { drop(march); drop(cast); march = cast = null; E = null; KG = null; lock(false); const Q = X.P; if (Q && Q.cloth) Q.cloth.hide = true; };
XX.on('modiLeave', clean);
XX.on('enemyKilled', e => { if (!e || e.type !== 'sc_king' || !X.here(2)) return; KG = e; e.scGo = 99; e.dieT = .01; if (XX.cam) XX.cam.least = 0; const box = document.getElementById('xhToasts'); if (box) box.textContent = ''; SC.mood(3, 14); });
function tick(dt, T) {
  const Q = X.live(); if (!T.won) { if (Q && Q.chest) Q.chest.hide = true; return; } if (Q && Q.chest) { const c = SC.kingChest || { x: 16.5, z: 43 }; X.put(Q.chest, c.x, MD.ground(Q.s.x + c.x, Q.s.z + c.z) - Q.s.y, c.z); Q.chest.hide = !T.keep.said; }
  kingTick(dt); marchTick(dt); castTick(dt); if (E) E.kt = (E.kt || 0) + dt; if (T.keep.said) { if (E == null && march && march.every(f => !f.vis2)) { drop(march); march = null; } return; }
  if (!E) { E = { t: 0, i: 0, next: 1.3, k: -1, cut: -1 }; if (!KG) { E.next = 2.4; E.re = 1; } } E.t += dt; const L = LINES; { const b = document.getElementById('xhBanner'); if (b && b.classList.contains('on') && !b.classList.contains('out')) b.classList.add('out'); }      /* 大字讓開，話才接得上 */
  if (!E.st && E.t > (E.re ? 1.2 : .9)) { E.st = 1; if (W && W.hush) W.hush(); lock(true); shot(E.re ? 1 : 0); E.cut = E.k; if (E.re) E.i = 1; }
  if (B.film.skipped && E.st && !E.cutout) { E.cutout = 1; lock(false); if (W && W.hush) W.hush(); if (!march) marchOn(true); castOn(); E.k = 3; E.kt = 9; E.i = L.length; E.next = E.t + .3; }      /* 略過：王自己走回去，箱子馬上給 */ { const k = W && W.saying ? L.findIndex(l => l[1] === W.text) : -1; if (k > E.cut) { E.cut = k; if (!B.film.skipped) shot(k); else { E.k = k; E.kt = 0; if (k === 1) marchOn(); if (k > 1) castOn(); } } if (k >= 0) E.seen = max(E.seen | 0, k + 1); }
  if (E.st && E.t >= E.next && !B.saying() && (E.cutout || (E.seen | 0) >= E.i || E.t > E.next + 12)) { if (E.i < L.length) { const [n, t, sec] = L[E.i++]; X.say(n, t, sec); E.next = E.t + (B.film.skipped ? min(sec, 2.8) : sec) + .5; if (E.i === 2) X.sfx('free', null); } else { T.keep.said = 1; MD.note(); E = null; lock(false); B.film.end(); if (KG && !march) marchOn(true); X.count('ended'); MD.announce(); } }
}
XX.on('modiEnter', (id, f, run) => { if (id !== 'shouchao') return; const F = run.F; if (F.scQuiet) return; F.scQuiet = 1; const q = F.quiet; F.quiet = r => f === 2 && r.won && !r.keep.said || B.film.on || !!(q && q(r)); });

// ================= 指路、狀態列 =================
const foes = () => XX.enemies.filter(e => e.alive && e.md && e.type !== 'sc_drum'), near1 = L => { let b = null, d = 1e9; for (const e of L) { const q = hyp(e.x - P.x, e.z - P.z); if (q < d) { d = q; b = e; } } return b; };
function goal2(run) {
  if (run.F.f !== 2) return null; const s = run.s, F = run.F, D = id => run.done.has(id), lz = P.z - s.z;
  if (run.won) { if (!run.keep.said) return { text: '獸群走遠了' }; const c = F.chest; return !XX.fuben.pending() ? { text: '回關裡去', x: F.exit.x, z: F.exit.z, h: 2 } : { text: '打開坪邊的箱子', x: c.x, z: c.z, h: 1.6, hand: 'chest' }; }
  for (const [i, id, t, live] of [[1, 'v1', '往鼓聲的方向走', '打退狼群與鼓手'], [2, 'v2', '鼓聲在東邊，過枯河床', '打退山豕與鼓手'], [3, 'piper', '笛聲在石柱中間', '打退驅獸使'], [4, 'king', '往坪上走', '獸王']]) { if (D(id)) continue; const G = MD.group(id), h = F.halls[i]; if (!G || G.st !== 'live') return { text: t, x: h.x, z: h.z, h: 2.6 };
    if (id === 'king') { const e = X.king(), K = e && e.scB; if (!K) return { text: '獸王' }; const it = K.kneel ? X.it('sc_nail') : null; if (it) return { text: '拔出發亮的釘', x: it.x - s.x, z: it.z - s.z, h: 2.6, hand: 'nail' }; const c = X.cross && X.cross(); return { text: c ? '把獸王引進青圈' : '避開衝撞，等牠力竭', x: c ? c.x - s.x : e.x - s.x, z: c ? c.z - s.z : e.z - s.z, h: 4.4 }; }
    const L = foes(), e = near1(L), d = X.drums[i - 1], up = i < 3 && d && d.up; return { text: up ? live + '，或打破血骨鼓' : live + (L.length && i < 3 ? '（' + L.length + '）' : ''), x: (e ? e.x : s.x + h.x) - s.x, z: (e ? e.z : s.z + h.z) - s.z, h: 2.4 }; }
  void lz; return null;
}
const status = run => { if (run.F.f !== 2 || run.won) return ''; const K = X.king() && X.king().scB; if (K && K.live) return '釘　' + '●'.repeat(3 - K.n) + '○'.repeat(K.n); if (run.bossOn) return ''; for (let i = 0; i < 2; i++) { const G = MD.group('v' + (i + 1)), D = X.drums[i]; if (G && G.st === 'live' && D) return D.up ? '鼓聲' + (D.n ? '・急' : '・緩') : '鼓破了'; } return ''; };
MD.floor('shouchao', 2, { chest: { x: 16.5, z: 43, when: run => !!run.keep.said }, status, enter(run) { clean(); if (run.won && !run.keep.said && Array.isArray(run.keep.got)) run.got = run.keep.got; au = 0; }, tick(dt, T) { tick(dt, T); auto(dt, T); }, clear: (G, T) => { if (G.id !== 'king') return; MD.finish(null, { quiet: true }); if (T.got) { T.keep.got = T.got; MD.note(); } } });
// ================= 自動：一路打過去；獸王跪下就走過去拔釘 =================
let au = 0; function auto(dt, run) {
  const A = XX.auto; if (!A || !A.on || !A.mode || (au -= dt) > 0) return; au = .3; const m = A.mode(), go = (x, z, r) => A.walkTo({ x, z, y: MD.ground(x, z), r: r || 1.4 }, { name: '' }), quiet = s => { const b = A._ && A._.B; if (b) { b.hold = max(b.hold || 0, s); b.noneT = 0; } }; if (B.film.on || XX.player.dead || !XX.canMove()) { quiet(1); return; }
  const e = X.king(), K = e && e.scB; if (K && K.kneel) { quiet(1); if (X.held) return; const q = X.it('sc_nail'); if (!q) return; if (hyp(P.x - q.x, P.z - q.z) < 2.3) q.onInteract(); else if (!A.walking) go(q.x, q.z, 1.2); return; }
  if (run.won) { if (run.keep.said) A.stop('獸群回山了。自動已停'); return; } if (m.foes || foes().some(q => q.aggro) || /fight|flee|pick/.test(m.st) && m.e || W.busy() || A.walking || P.air || m.paused) return; if (XX.player.hp < XX.player.hpMax * .5 && !run.bossOn) return; const g = goal2(run); if (!g || g.x == null) return; const w = MD.toWorld(g.x, g.z); if (hyp(P.x - w[0], P.z - w[1]) > 2.5) go(w[0], w[1], 2); else quiet(.6);
}
XX.onReady(function scFoeTale() { SC.goals = SC.goals || []; SC.goals.unshift(goal2); if (SC.goal) return; const here = () => X.here(2); SC.goal = () => { for (const f of SC.goals) { let g = null; try { g = f(MD.run); } catch (e) { X.err('goal', e); } if (g) return g; } return null; };
  const TL = XX.townLife, q0 = TL && TL.quest, Q = {}; if (q0) TL.quest = function () { if (!here()) return q0.apply(this, arguments); const g = SC.goal(); if (!g) return q0.apply(this, arguments); const run = MD.run; Q.stage = 'shouchao' + run.F.f; Q.title = '鎮西關・' + run.F.name; Q.text = g.text; Q.hidden = false; if (g.x == null) Q.target = null; else { const w = MD.toWorld(g.x, g.z); Q.target = { x: w[0], z: w[1], y: MD.ground(w[0], w[1]), h: g.h || 2.2, r: 2 }; } return Q; }; }, 'shouchao:foeTale');
