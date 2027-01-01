// 99-sw-wei-8-run.js — 第四章的兩種步驟：run（跑過去：數三十息的、慢慢走的、後面有人替你打的）、hush（坐著別動，讓人上藥）。
//   run 不會失敗：時間到了再給十息，再不到就有人拉你一把。絆到東西只慢一下，不傷人。介面見 docs/modules/wei.md
//   o { mode?:'past', from, to, r, sec, extra, calm, lane:[[x,z]…], say:[頁…]（起跑前的話）, who?, label, block:[{ k:'net'|'crate'|'man', at:[x,z] }], back:[{ who, look, p:[x,z], foe }],
//       foes:{ boss:[種類,名字], n, keep, types, at:[x,z], leash }, lines:[[秒或公尺,'…']…], tip, end:(fn) }
(() => {
'use strict';
const XX = window.XX, W = XX && XX.wei; if (!W || !XX.saga || !XX.saga.kind) return;
const G = XX.saga, I = G._int, P = S.player, KIT = XX.qzKit, hyp = Math.hypot, PI = Math.PI, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), arr = t => (Array.isArray(t) ? t : [t]), toast = m => { try { XX.ui.toast(G.t(m)); } catch (e) { /* hud */ } };
const face = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), gy = (x, z, y) => XX.groundY(x, z, (y == null ? P.y : y) + 3);
const R = { on: false, t: 0, len: 1, i: 0, more: false, slow: 0, H: [], F: [], foes: [], warned: false, hit: 0, pull: false };
let sayT = 0; const say = (t, s) => { if (!t) return; XX.weiSay(G.t(t)); sayT = s || 3.6; };
const seg = (p, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1, u = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / L, 0, 1); return { d: hyp(p.x - a.x - dx * u, p.z - a.z - dz * u), u }; };
const lane = o => [G.place(o.from)].concat((o.lane || []).map(([x, z]) => ({ x, z })), [G.place(o.to)]);
/** 沿著路走了幾公尺、離路多遠 */
function along(L) { let s = 0, best = { d: 1e9, s: 0 }; for (let i = 1; i < L.length; i++) { const q = seg(P, L[i - 1], L[i]), l = hyp(L[i].x - L[i - 1].x, L[i].z - L[i - 1].z); if (q.d < best.d) best = { d: q.d, s: s + l * q.u }; s += l; } best.all = s; return best; }

// ---- 路上的三樣：撒下來的網、倒下來的木箱、從門裡站出來的人 ----
const netB = b => { const M = KIT.M; b.mat(M.CLOTH, [.36, .29, .20]).aux(1); const n = 9, S_ = 1.55, y = (x, z) => .05 + .10 * Math.abs(Math.sin(x * 3.1 + z * 2.3)); for (let i = 0; i <= n; i++) for (const k of [0, 1]) { let p = null; for (let j = 0; j <= 7; j++) { const u = -S_ + i / n * 2 * S_, v = -S_ + j / 7 * 2 * S_, q = k ? [u, y(u, v), v] : [v, y(v, u), u]; if (hyp(q[0], q[2]) > S_ * 1.08) { p = null; continue; } if (p) b.pole(p, q, .017, .017, 4); p = q; } } b.mat(M.IRON || M.BRONZE, [.4, .38, .36]); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; b.lump(Math.cos(a) * S_ * 1.03, .05, Math.sin(a) * S_ * 1.03, .06, .05, .06, 6, 4, .1, KIT.parts.rng(i * .1)); } };
const crateB = b => { const M = KIT.M; for (const [x, y, z, a, t] of [[-.45, 0, .1, .3, 0], [.52, 0, -.15, -.5, 0], [.05, .02, .75, 1.1, .4], [-.1, .62, -.05, .7, .15]]) { b.push(x, y, z, a, 0, t); b.mat(M.PLANK, [.50, .38, .25], .85 + Math.abs(x) * .3); b.box(0, 0, 0, .74, .62, .62, { ch: .015 }); b.mat(M.WOOD, [.34, .24, .15]); for (const s of [-1, 1]) { b.box(s * .33, -.005, 0, .09, .635, .645); b.box(0, s > 0 ? .53 : 0, 0, .765, .09, .645); } b.pop(); } };
function hazards(o) { R.H = (o.block || []).map((h, i) => { const x = h.at[0], z = h.at[1], y = gy(x, z); return { h, i, x, y, z, st: 0, t: 0, done: false, r: h.k === 'net' ? 1.45 : h.k === 'crate' ? 1.05 : .75, side: h.side || (i & 1 ? 1 : -1), m: null, f: null }; }); }
function hazTick(dt, dir) {
  for (const h of R.H) {
    const d = hyp(P.x - h.x, P.z - h.z), k = h.h.k; if (!h.st && d < (h.h.wake || 17)) { h.st = 1; h.t = 0; W.snd('arrow', { pan: h.side * .5 }); if (k === 'man') { h.f = I.mkFig(h.h.who || '骨面人', { x: h.x + h.side * Math.cos(dir) * 3.4, z: h.z - h.side * Math.sin(dir) * 3.4, y: h.y }, { look: h.h.look || 'man,dark,mask,sword', pose: 'guard' }); h.f.wei = 1; h.f.yaw = dir + PI; } else h.m = W.thing({ r: 2, far: 60, yaw: h.i * .8 }, k === 'net' ? netB : crateB); }
    if (!h.st) continue; h.t += dt; if (h.st === 1) {
      const u = clamp(h.t / (k === 'man' ? .8 : .7), 0, 1), e = u * u; if (h.m) { h.m.x = h.x + h.side * Math.cos(dir) * 3 * (1 - u); h.m.z = h.z - h.side * Math.sin(dir) * 3 * (1 - u); h.m.y = h.y + 3.4 * (1 - e) + Math.sin(u * PI) * .8; h.m.roll = (1 - u) * 1.4 * h.side; } if (h.f) { h.f.x = h.x + h.side * Math.cos(dir) * 3.4 * (1 - u); h.f.z = h.z - h.side * Math.sin(dir) * 3.4 * (1 - u); h.f.mv = .6; }
      if (u >= 1) { h.st = 2; h.t = 0; if (h.m) { h.m.roll = 0; W.snd('step'); } if (h.f) { h.f.mv = 0; h.f.state = 'windup'; h.f.cur = { anim: 'dash' }; } }
    } else if (h.st === 2 && h.f && h.t > 3.2) { h.st = 3; I.rmFig(h.f); h.f = null; }
    if (h.st === 2 && !h.done && d < h.r && P.y - h.y < .55 && !(P.dodge > 0)) { h.done = true; R.slow = 1; R.hit++; W.snd('hit'); try { XX.cam.kick && XX.cam.kick(4); } catch (e) { /* 鏡頭 */ } toast(k === 'net' ? '網子絆住了腳。' : k === 'crate' ? '撞上了木箱。' : '有人擋了你一下。'); if (h.f) h.t = 9; }
  }
  if (R.slow > 0) { R.slow -= dt; XX.move.mods.weiTrip = .6; if (R.slow <= 0) delete XX.move.mods.weiTrip; }
}
// ---- 後面替你擋著的人：兩兩對打，只有動作 ----
function friends(o) { R.F = (o.back || []).filter((q, i) => !q.lod || W.q() >= q.lod).map((q, i) => { const f = I.mkFig(q.who, { x: q.p[0], z: q.p[1], y: gy(q.p[0], q.p[1]) }, Object.assign({ pose: 'guard' }, q.look ? { look: q.look } : null)); f.wei = 1; f.k = i; f.vs = q.vs; f.foe = q.foe; f.sx = q.p[0]; f.sz = q.p[1]; return f; }); }
const ACT = ['slash', 'thrust', 'spin', 'dash'];
function brawl() { for (const f of R.F) { const g = R.F[f.vs == null ? (f.k ^ 1) % R.F.length : f.vs]; if (!g || g === f) continue; const t = R.clk + f.k * .37, u = t % 1.5, n = t / 1.5 | 0; f.yaw = face(f, g); if (u < .7) { f.state = 'strike'; f.cur = { anim: ACT[(n + f.k) % 4] }; } else if (u < .95 && f.k & 1) f.state = 'dodge'; else { f.state = 'guard'; f.cur = null; } const w = Math.sin(t * 1.7) * .35; f.x = f.sx + Math.sin(f.yaw) * w; f.z = f.sz + Math.cos(f.yaw) * w; if (f.foe && u < dtOf && hyp(P.x - f.x, P.z - f.z) < 60) try { XX.fx.sparks ? XX.fx.sparks((f.x + g.x) / 2, f.y + 1.2, (f.z + g.z) / 2, 'metal', 5, 4) : 0; } catch (e) { /* fx */ } } }
let dtOf = .03;
// ---- 真的追兵（past）：只在 leash 裡面追。一共 max 個（預設九），前 pay 個（預設四）才有酬勞；首領打到 floor 就打不下去 ----
function chasers(o, id) { const q = o.foes; if (!q) return; const c = { x: q.at[0], z: q.at[1] }; c.y = gy(c.x, c.z); c.up = !XX.qingming.inPlain(c.x, c.z); const p = I.lvOf(G.quests[id]); R.fc = c; R.fp = p; R.killed = 0; R.made = 0; R.pay = Math.max(0, (q.pay == null ? 4 : q.pay) - (ax(id).n | 0)); if (q.boss) { const e = I.mob(q.boss[0], c, p + 1, { rank: 4, prefix: false, name: q.boss[1], scale: 1.25, at: c }); if (e) { e.floor = q.floor || .3; e.beforeDeath = () => { e.hp = Math.max(1, e.hpMax * e.floor); return true; }; R.foes.push(e); } } for (let i = 0; i < Math.min(q.n || 3, 3 + W.q()); i++) more(q); }
const ax = id => { const a = G.state.on[id] || {}; return a.x || (a.x = {}); };      // n：這一步裡已經打倒幾個，重跑也算
function more(q) { const T = q.types || ['mz_blade'], e = I.mob(T[Math.random() * T.length | 0], R.fc, R.fp - .4, { r0: 3, r1: 8, rank: 0, name: q.name }); if (!e) return; if (R.made++ >= R.pay) { e.summon = true; e.noDrop = true; e.stones = 0; } R.foes.push(e); }
function chaseTick(dt, st) { const q = st.o.foes; if (!q || !R.fc) return; let n = 0; const away = hyp(P.x - R.fc.x, P.z - R.fc.z) > (q.leash || 18); for (const e of R.foes) { if (!e.alive) { if (!e.cnt) { e.cnt = 1; R.killed++; const x = ax(R.id); x.n = (x.n | 0) + 1; if (!R.told) { R.told = true; toast(q.fight || '「叫你走，你聽不懂嗎！」'); } } continue; } n++; if (e.floor && e.hp < e.hpMax * e.floor) e.hp = e.hpMax * e.floor; if (away || hyp(e.x - R.fc.x, e.z - R.fc.z) > (q.leash || 18) + 2) { e.aggro = false; e.state = 'guard'; const d = hyp(e.x - R.fc.x, e.z - R.fc.z); if (d > 6) { const s = Math.min(d, dt * 4); e.x += (R.fc.x - e.x) / d * s; e.z += (R.fc.z - e.z) / d * s; } } } if ((R.ft = (R.ft || 0) - dt) <= 0 && n < G.tiered(q.keep || 4) && R.made < (q.max || 9) && !away) { R.ft = 2.4; more(q); } }

// 跑的時候只有這件事：路邊的店、客棧都先不出聲（weiAway，停下來就還）
let mute = false; const quiet = v => { if (!v && !mute || XX.wei.on) return; mute = v; for (const o of XX.playerFx && XX.playerFx.interactables || []) o.weiAway = v && !/^(saga_|wei)/.test(o.id || ''); document.body.classList.toggle('wei-run', v); };
function begin(id, st) {
  const o = st.o; stop(); if (P.fly && XX.playerFx.land) XX.playerFx.land(); P.fly = false; S.horse = false; S.legs = []; R.on = true; R.id = id; R.st = st; R.t = 0; R.clk = 0; R.i = 0; R.more = R.told = R.pull = false; R.hit = 0; R.slow = 0; R.L = lane(o); if (!o.calm) W.grip('現在停不下來'); else W.grip('一步一步走上去吧'); hazards(o); friends(o); chasers(o, id); quiet(true); if (o.tip) toast(o.tip); if (!o.calm && o.mode !== 'past') W.snd('drum'); I.rebuild();
}
function stop() { quiet(false); if (sayT > 0) { sayT = 0; XX.weiSay(''); } delete XX.move.mods.weiTrip; delete XX.move.mods.weiCalm; for (const h of R.H) { W.unthing(h.m); if (h.f) I.rmFig(h.f); } for (const f of R.F) I.rmFig(f); for (const e of R.foes) if (e.alive) try { XX.enemySys.remove(e); } catch (er) { e.alive = false; } R.H = []; R.F = []; R.foes = []; R.fc = null; if (R.on) { R.on = false; W.grip(false); W.count(null); } XX.lockMove('weiPull', false); }
function done(id, st) { const o = st.o; stop(); if (typeof o.end === 'function') { try { o.end(); } catch (e) { XX.logErr('wei.run.end', e); } } G.finish(id, st); }
G.kind('run', {
  nodes(id, st) {
    if (R.on) return []; const o = st.o, go = () => { setTimeout(() => { if (G.step(id) === st && !R.on && !XX.player.dead) begin(id, st); }, 0); return null; }, lb = o.label || (o.calm ? '走上去' : '跑'), act = () => (o.say ? G.pages(o.who || o.name || '巷口', arr(o.say), [{ label: o.go || lb, pri: true, act: go }]) : go());
    return [o.who ? { key: 'go', npc: o.who + '@=' + (o.whoAt || o.from), label: o.who, act } : { key: 'go', p: G.place(o.from), r: 3.4, label: lb, act }];
  },
  tick(dt, id, st) {
    if (sayT > 0 && (sayT -= dt) <= 0) XX.weiSay(''); if (!R.on || R.pull) return; if ((R.qt = (R.qt || 0) - dt) <= 0) { R.qt = .4; quiet(true); } const o = st.o, q = along(R.L), to = R.L[R.L.length - 1]; R.t += dt; R.clk += dt; dtOf = dt; R.s = q.s; const dir = face(R.L[0], to);
    hazTick(dt, dir); brawl(); chaseTick(dt, st); const L = o.lines || [], v = o.calm || o.mode === 'past' ? q.s : R.t; while (R.i < L.length && v >= L[R.i][0]) say(L[R.i++][1]);
    if (o.calm) XX.move.mods.weiCalm = .62;
    if (hyp(P.x - to.x, P.z - to.z) < (o.r || 4)) { done(id, st); return; } if (q.d > 40) { stop(); toast(o.lost || '走岔了。回到剛才的地方，再來一次。'); I.rebuild(); return; }
    if (o.calm || o.mode === 'past' || !o.sec) return; const left = o.sec - R.t, ex = o.extra || 10; if (left > 0) { W.count('還有 ', left, o.sec); return; } if (!R.more) { R.more = true; toast(o.moreT || '「再十息！」'); } if (left > -ex) { W.count('再撐 ', left + ex, ex); return; }
    R.pull = true; W.count(null); XX.lockMove('weiPull', true); XX.ui.fade(900, () => { if (!R.on || G.step(id) !== st) return; XX.lockMove('weiPull', false); stop(); XX.teleport(to.x, to.z, dir, to.y + .2); toast(o.pullT || '一隻手抓住你的衣領，把你拉了進去。'); done(id, st); });
  },
  stop, busy: () => R.on, fig: () => null, target: (id, st) => (R.on ? Object.assign({}, G.place(st.o.to)) : undefined),
  line: (id, st) => (R.on ? st.o.calm || st.o.mode === 'past' ? '（' + Math.round(R.s || 0) + '/' + Math.round(along(R.L).all) + ' 步）' : '（還有 ' + Math.max(0, Math.ceil((R.more ? st.o.sec + (st.o.extra || 10) : st.o.sec) - R.t)) + ' 息）' : ''), rt: R,
  win(id, st) { stop(); const t = G.place(st.o.to); XX.teleport(t.x, t.z, 0, t.y + .2); }
});

// =====================================================================================================
// hush：坐下，別動。動了只是停在那裡，不會倒退；四息之後可以直接說好了。o { sec, who, lines, label, room, x, z, yaw, go }
// =====================================================================================================
const H = { on: false, t: 0, v: 0, i: 0, sec: 8, still: 0 };
const moving = () => { const k = XX.keys; if (VPAD && VPAD.act && (VPAD.m || hyp(VPAD.mx || 0, VPAD.mz || 0)) > .2) return true; for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']) if (k && k.has(c) || S.keys && S.keys[c]) return true; return false; };
const seat = o => { const s = XX.weiSite && o.room ? XX.weiSite.at(o.room, o.x == null ? 3.2 : o.x, o.z == null ? 4.25 : o.z) : G.place(o.at || 'plaza'); return { x: s.x, z: s.z, y: s.y + (o.lift == null ? (o.room ? .48 : 0) : o.lift), yaw: o.yaw == null ? 0 : o.yaw }; };
function sit(st) { const o = st.o, p = seat(o); Object.assign(H, { on: true, t: 0, v: 0, i: 0, sec: o.sec || 8, still: 0, back: { x: P.x, y: P.y, z: P.z } }); P.x = p.x; P.z = p.z; P.y = p.y; P.yaw = p.yaw; XX.lockMove('weiHush', true); try { XX.shifu.rite.clipIn(); HERO.play('rite_sit', { hold: 900 }); } catch (e) { XX.logErr('wei.hush', e); } say((o.lines || [])[0], 1e9); H.i = 1; I.rebuild(); }
function rise() { if (!H.on) return; H.on = false; XX.lockMove('weiHush', false); W.count(null); XX.weiSay(''); sayT = 0; try { if (HERO.stop) HERO.stop(); } catch (e) { /* 替身 */ } const b = H.back; if (b && hyp(P.x - b.x, P.z - b.z) < 6) { P.x = b.x; P.y = b.y; P.z = b.z; } }
G.kind('hush', {
  nodes(id, st) {
    const o = st.o; if (o.room && XX.weiSite && !XX.weiSite.inside(o.room)) return [{ key: 'door', p: XX.weiSite.at(o.room, 0, 0), r: 2.6, label: o.door || '往下看', act: () => { XX.weiSite.enter(o.room); return null; } }]; const s = seat(o);
    if (H.on) return H.t > 4 ? [{ key: 'ok', p: s, r: 3, glow: 0, label: o.go || '好了', act: () => { rise(); G.finish(id, st); return null; } }] : []; return [{ key: 'sit', p: { x: s.x, z: s.z + (o.room ? -.9 : .8), y: s.y }, r: 2, label: o.label || '坐著別動', act: () => { sit(st); return null; } }];
  },
  tick(dt, id, st) {
    if (sayT > 0 && sayT < 1e8 && (sayT -= dt) <= 0) XX.weiSay(''); if (!H.on) return; const o = st.o, p = seat(o), L = o.lines || []; if (o.room && !XX.weiSite.inside(o.room)) { rise(); return; } P.x = p.x; P.y = p.y; P.z = p.z; P.yaw = p.yaw; P.vx = P.vy = P.vz = 0; P.air = false; const was = H.t; H.t += dt; if (was <= 4 && H.t > 4) I.rebuild();
    if (moving()) { H.still = 0; W.count(o.move || '「別動。」', null); return; } H.still += dt; H.v += dt; W.count(o.bar || '別動', H.sec - H.v, H.sec); const n = Math.min(L.length, 1 + Math.floor(H.v / H.sec * L.length)); if (n > H.i) { H.i = n; XX.weiSay(G.t(L[n - 1])); } if (H.v >= H.sec) { rise(); G.finish(id, st); }
  },
  stop: rise, busy: () => H.on, line: () => (H.on ? '（別動）' : ''), rt: H
});
})();
