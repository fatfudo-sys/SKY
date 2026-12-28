// 99-rz-mz-e1-2-foes.js — 迎客廊的規矩：舉燈喚醒下一廳、犬廊裡拴著的獒、廊上看熱鬧的人、吊籠的鑰匙、那八雙靴。
//   · 提燈執事在這一層不憑空叫人：燈舉完了，喚醒的是下一廳原本就在的那一組（h1 → h2 → h3）。打斷就沒事。
//   · 下一廳的燈平常壓得暗，人醒了才亮起來。站在通道這頭就看得出來。
//   · 樓上的人只看，不下來；首領倒下以後散去。
const XX = window.XX, Z = XX && XX.mz, E = Z && Z.e1, FK = Z && Z.folk; if (!E || !FK) return;
const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, atan2 = Math.atan2, clamp = Z.clamp, P = S.player, TU = E.tune = { next: { h1: 'h2', h2: 'h3' }, near: 6, dim: .5, crowd: { low: 40, med: 80, high: 140, ultra: 140 } };
const h1 = i => { const v = sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); }, toast = s => { try { XX.ui.toast(s); } catch (e) { /* hud */ } };
const near = (a, w, r) => { a = (w - a) % TAU; if (a > PI) a -= TAU; if (a < -PI) a += TAU; return clamp(a, -r, r); };

// 趴著的獒：沿用原本的姿勢，把身子放低、頭擱到地上；醒了就站起來
const KIT = XX.mobKit; if (KIT && KIT.defs) for (const n of ['mzHoundA', 'mzHoundB', 'mzHoundLord']) { const D = KIT.defs[n]; if (!D || !D.pose) continue; const p = D.pose.base || D.pose, w = (r, A, e) => { const k = e.e1lie || 0; if (k > 0) r.crouch += .38 * k; p(r, A, e); if (k > 0) { const b = sin((XX.time || 0) * 1.5 + (e.seed || 0) * 9) * .03; r.rot(r.B.neck, .55 * k + b, 0, 0); r.rot(r.B.head, -.30 * k, 0, 0); } }; w.base = p; D.pose = w; }

XX.onReady(function mzE1Foes() {
  const MD = XX.modi, LIFE = XX.qzLife; if (!MD || !MD.floor) return;
  const talk = (name, text, ch) => { try { XX.ui.talk({ id: 'modi', seal: '籠', name, title: '迎客廊', instant: true, text, choices: (ch || []).concat([{ label: '走開', leave: true, act: () => null }]) }); } catch (e) { XX.logErr('e1.talk', e); } };
  let old = null, T = null, lit = null, slow = 0;

  E.reg('foes', {
    warm: ['mz_novice', 'mz_lantern', 'mz_blade', 'qz_blood_cultist', 'mz_hound', 'mz_houndlord'],
    groups: [
      { id: 'h1', hall: 1, list: [['mz_novice', 4], ['mz_lantern', 1], ['qz_blood_cultist', 1]], at: [[-20.2, -25.2, PI], [-22.6, -24.2, PI], [-29.4, -34.6, .8], [-20.6, -34.4, -.6], [-25.2, -22.6, PI], [-17.4, -26.4, -1.6]] },
      { id: 'h2', hall: 2, r: 10, list: [['mz_novice', 4], ['mz_blade', 2], ['mz_lantern', 1], ['qz_blood_cultist', 1]], at: [[-6.2, -9.6, -2], [-6.8, -3.4, -1.6], [5.8, -10.4, -1.6], [1.2, -14.2, -1.6], [-1.6, 2.6, -2.4], [6.6, -2.2, -1.9], [8.6, 3.2, -2.2], [3.8, 7.0, -2.4]] },
      { id: 'h3', hall: 3, asleep: true, near: 26, list: [['mz_hound', 4], ['mz_houndlord', 1]], at: [[36.6, -16.6, -PI / 2], [35.4, -9.6, -2.0], [30.2, -21.2, -.6], [31.8, -6.6, -2.6], [35.6, -13.2, -PI / 2]] }
    ],
    // ---- 進出：這一層借走召人的數目，離開還回去 ----
    enter(run) { T = run; if (!old) old = { n: FK.tune.callN, c: FK.tune.cap }; FK.tune.callN = 0; FK.tune.cap = 99; lit = { 1: 1, 2: TU.dim, 3: TU.dim, 4: TU.dim }; for (const [i, g] of [[2, 'h2'], [3, 'h3'], [4, 'boss']]) if (run.done.has(g)) lit[i] = 1; glow(9); key(run); acts(); crowd(run); },
    leave() { if (old) { FK.tune.callN = old.n; FK.tune.cap = old.c; old = null; } T = null; if (LIFE) LIFE.deep = null; },
    tick(dt, run) {
      T = run; for (const e of XX.enemies) if (e.md && e.alive && e.type === 'mz_lantern' && e.called && !e.e1c) { e.e1c = 1; const n = TU.next[e.mdG0]; if (n && MD.wake(n)) { toast('燈亮了三下，下一廳的人都醒了。'); E.woke = n; } }
      const g = MD.group('h3'); if (g && g.st === 'up' && g.foes.some(e => e.alive && hyp(e.x - P.x, e.z - P.z) < TU.near)) MD.wake('h3');
      if (g) for (const e of g.foes) if (e.alive && e.T.mzBeast) { const w = e.wake === false && !e.aggro ? 1 : 0; if (e.e1lie == null) e.e1lie = w; e.e1lie += clamp(w - e.e1lie, -dt * 2.2, dt); }
      glow(dt); if (E.keyM && !E.keyM.hide) { E.keyM.yaw = (XX.time || 0) * 1.1; E.keyM.y = E.keyY + sin((XX.time || 0) * 2) * .05; } if ((slow -= dt) < 0) { slow = .4; crowdTick(run); }
    },
    wake(G) { if (lit) { const i = { h1: 1, h2: 2, h3: 3, boss: 4 }[G.id]; if (i) lit[i] = 1; } },
    bossDown(e, run) { key(run); },
    build(o) { E.keyM = o.mover({ x: 0, y: o.h(0, 29) + .95, z: 29, r: 1, far: 40, build(b) { const K = o.K, M = K.M; b.mat(M.BRONZE, [1.2, .92, .5], 1.2); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, c = (i + 1) / 12 * TAU; b.beam([sin(a) * .13, .22 + cos(a) * .13, 0], [sin(c) * .13, .22 + cos(c) * .13, 0], .045, .045, { up: [0, 0, 1] }); } b.box(0, -.34, 0, .05, .44, .05, { skip: 0 }); b.box(.07, -.33, 0, .12, .05, .04, { skip: 0 }); b.box(.06, -.22, 0, .10, .05, .04, { skip: 0 }); } }); E.keyM.hide = true; E.keyY = E.keyM.y; }
  });

  // ---- 燈：沒醒的廳暗一半 ----
  function glow(dt) { if (!lit || !E.lamps) return; for (const i of [2, 3, 4]) for (const l of E.lamps[i] || []) { const k = l.k0 * lit[i]; if (l.k !== k) l.k += clamp(k - l.k, -dt * .7, dt * .7); } }

  // ================= 鑰匙、吊籠、八雙靴 =================
  const has = () => !!MD.save(T && T.F.dun).key;
  function key(run) { if (!E.keyM) return; const show = run.won && !has(); E.keyM.hide = !show; if (show && !run.e1k) { run.e1k = 1; MD.act({ id: 'e1_key', x: 0, z: 29, r: 2.4, prio: .9, label: '拾起鑰匙', can: () => !has(), onInteract() { if (has()) return; MD.note({ key: 1 }); E.keyM.hide = true; toast('是吊籠的鑰匙。井底的籠子可以開了。'); } }); } }
  function acts() {
    const c = E.cagePos; MD.act({ id: 'e1_cage', x: c[0], z: c[1], r: 2.3, prio: .5, label: '吊籠', onInteract() {
      if (!has()) { talk('吊籠', '籠門鎖著，鎖孔磨得發亮。\n鑰匙應該在守門的人身上。'); return; } const v = MD.save(T.F.dun), D = T.F.dun, ch = []; for (const n of v.lamp) if (n !== T.F.f && MD.has(D.id, n)) ch.push({ label: '到第' + '〇一二三四五六七八九十'[n] + '層', act: () => { MD.lift(n); return null; } }); ch.push({ label: '升到井口', act: () => { MD.leave('吊籠把你送回了地面。'); return null; } }); talk('吊籠', ch.length > 1 ? '鎖開了。粗鍊繃得很直，等你說往哪裡去。' : '鎖開了。底下還沒有別的燈，它只認得上去的路。', ch);
    } });
    MD.act({ id: 'e1_boots', x: sin(82 * PI / 180) * 6.6, z: -46 + cos(82 * PI / 180) * 6.6, r: 1.7, prio: .35, label: '看看', onInteract() { talk('石臺', '八雙一樣的靴子，擦得很亮。\n別人的鞋都朝裡，只有這八雙朝外。'); } });
  }

  // ================= 樓上的人 =================
  let L = null, mood = { on: 0, n: 0, won: 0 };
  function crowd(run) {
    if (!LIFE || !LIFE.person || !E.gallery) return; const s = run.s; if (!L) { L = []; const R = []; let j = 0; for (const g of E.gallery) { const len = (g.a1 - g.a0) * (g.r0 + .8), n = Math.floor(len / .74); for (let i = 0; i < n; i++) { j++; if (h1(j) < .16) continue; const back = i % 3 === 2, r = g.r0 + (back ? 1.55 : .72) + h1(j + 40) * .22, a = g.a0 + (g.a1 - g.a0) * (i + .5 + (h1(j + 80) - .5) * .5) / n; R.push({ g, x: g.x + sin(a) * r, z: g.z + cos(a) * r, y: g.y, W: a + PI + (h1(j + 7) - .5) * .7, h: g.h, o: h1(j * 3 + 11), k: h1(j + 21) < .72 ? 'mzRobe' : h1(j + 22) < .5 ? 'mzHand' : 'mzSpear', r: h1(j + 5) }); } } R.sort((a, b) => a.o - b.o); R.slice(0, 140).forEach((q, i) => { q.i = i; LIFE.person(q.k, { fn: one, q, X: 0, Y: 0, Z: 0, W: q.W, fk: 0 }, { list: L }); }); }
    for (const a of L) { const q = a.q; a.X = q.x + s.x; a.Y = q.y + s.y; a.Z = q.z + s.z; a.W = q.W; a.fk = 0; a.lt = 0; a.slot = s; } LIFE.deep = L; MD.keep('qzLife:build'); MD.keep('qzLife:draw'); MD.keep('qzLife:shadow'); crowdTick(run);
  }
  function crowdTick(run) { if (!L || !run) return; const q = typeof qName === 'string' ? qName : 'high'; mood.n = TU.crowd[XX.ultra && XX.ultra() ? 'ultra' : q] || 140; mood.on = XX.enemies.some(e => e.md && e.alive && e.aggro) ? 1 : 0; mood.won = run.won; mood.z = P.z - run.s.z; mood.open = MD.doorOpen('g2'); if (LIFE.deep !== L) LIFE.deep = L; }
  E.crowd = () => ({ all: L ? L.length : 0, on: L ? L.filter(a => a.fk > .5).length : 0, okUp: LIFE.G && LIFE.G.okUp });
  function one(a, now, dt) { const q = a.q; dt = Math.min(dt, .2); let want = q.i < mood.n && !mood.won && (q.h === 2 ? mood.z < 16 : mood.open || mood.z > 14) ? 1 : 0; a.fk += clamp(want - a.fk, -dt * (.35 + q.r), dt * 1.2); const d = hyp(P.x - a.X, P.z - a.Z); let W = q.W; if (mood.on && d < 34) W = atan2(P.x - a.X, P.z - a.Z); else if (q.r < .3) W += sin(now * .23 + q.r * 40) * .5; a.W += near(a.W, W, (.7 + q.r) * dt); }
}, 'mz:e1foes');
