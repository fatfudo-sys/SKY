// 99-sw-wei-0-core.js — 圍山（「局」）：第四章封山那幾回，人在裡面時是自己一個人的世界。進出、倒下、存檔、傳送、什麼不能用，都在這裡。
//   規矩：on 永遠不存檔。關掉網頁、回標題、換存檔，下次都在外面，同一步，再按一次「入局」。任何時候都出得來。
//   步驟資料加 wei:1 就是裡面的步驟；人在外面時引擎看到的是「入局」（GATE 這一個固定的物件），真正的那一步不會被動到。
//   介面 XX.wei：見 docs/modules/wei.md「圍山（局）」
(() => {
'use strict';
const XX = window.XX; if (!XX || !XX.saga || !XX.saga.kind) return;
const G = XX.saga, I = G._int, P = S.player, D = document, IN = XX.interior, hyp = Math.hypot, tryq = (f, d) => { try { return f(); } catch (e) { return d; } }, toast = m => tryq(() => XX.ui.toast(G.t(m)));
const GX = 0, GZ = -36, GY = 150, FAR = 330, LOW = 100, SEC = { qinglan: 1, xuanshui: 1, bizhu: 1, cuiwei: 1, yujian: 1, fuzhen: 1, yuling: 1, penglai: 1, chisha: 1, liushan: 1 }, WAIT = 300;
for (const n of ['weiEnter', 'weiLeave', 'weiAid', 'weiStep']) if (Array.isArray(XX.EVENTS) && XX.EVENTS.indexOf(n) < 0) XX.EVENTS.push(n);

// ---- 山上的位置（世界座標）；步驟資料寫 'w:x,z' 也行，這張表給程式用 ----
const PL = { gate: [0, -36, 150], camp: [-68, -164, 8], plaza: [0, -16, 150], court: [0, -59, 150], court2: [0, -46, 150], first: [0, -51.5, 150.3], lan: [0, -43, 150], eave: [0, 43, 150], tower: [-65, 79, 162], office: [36, 14.4, 150], kiln: [-34, 9, 150], pens: [-69, 96.5, 162], crack: [3.7, 140.3, 153.2], patrol: [-12, 210, 148.5], edge: [-8, 228, 143.3], ridge: [1151.7, -26.9, -100.7], cave: [-87, -342, 2.6] };
const place = id => { const p = PL[id]; if (p) return { x: p[0], z: p[1], y: XX.groundY(p[0], p[1], p[2] + 1.5), up: p[0] < 600 }; return G.place(id); };
const spot = c => { if (!c) return null; if (typeof c === 'string') { const p = PL[c] ? place(c) : G.place(c); return { x: p.x, z: p.z, y: p.y, yaw: 0 }; } return { x: c.x, z: c.z, y: c.y == null ? XX.groundY(c.x, c.z, 400) : c.y, yaw: c.yaw || 0, label: c.label }; };

const W = XX.wei = { on: false, phase: '', cp: null, id: null, skyK: 0, skyTo: 0, skyR: 1, t: 0 };
let last = null, own = 0, pend = false, farT = 0, idleT = 0, slow = 0, gripMsg = '', rec = null;
W.place = place;
W.need = (id, st) => !!(st && st.wei);
W.busy = () => (W.on ? '圍山之中，先離開才行' : gripMsg);
W.grip = v => { gripMsg = v ? typeof v === 'string' ? v : '現在不行，先把手邊的事做完' : ''; };      // 帶著箱子、正在跑：這段時間不能飛、不能叫船、不能傳送
W.mark = p => { W.cp = spot(p); };
W.sky = (k, sec) => { W.skyTo = k; W.skyR = sec > 0 ? Math.abs(k - W.skyK) / sec || 1 : 1e9; if (!(sec > 0)) W.skyK = k; };
W.own = f => { own++; try { return f(); } finally { own--; } };
W.tp = (p, o) => W.own(() => { const q = spot(p); if (IN && IN.active) IN.drop(false); XX.teleport(q.x, q.z, q.yaw || 0, q.y + .2); P.y = Math.max(P.y, q.y - .5); S.cam.yaw = q.yaw || 0; if (!(o && o.pitch === false)) S.cam.pitch = -.12; if (XX.cam && XX.cam.snap) XX.cam.snap(); });
W.q = () => G.tiered([0, 1, 2, 3, 4]);      // 0 低、1 手機、2 中、3 高、4 極高

// ---- 記錄：wei.aid（盟友）、wei.r4（這幾回的） ----
W.r4 = () => { const w = G.wei(); if (!w.r4 || typeof w.r4 !== 'object') w.r4 = { lamp: 0, spy: [], lit: 0 }; return w.r4; };
W.aid = (s, n) => { const a = G.wei().aid, v = a[s] | 0; if (!SEC[s]) { XX.logErr('wei.aid', new Error('unknown ' + s)); return 0; } if (n == null || n <= v) return v; a[s] = Math.min(2, n | 0); G.save(); XX.emit('weiAid', s, a[s]); return a[s]; };
W.lamps = () => 4 - Math.min(4, (G.wei().r4 || 0).lamp | 0);
W.effect = () => 0;      // 下一批：盟友在千梯與宗門裡的作用

// ---- 哪一步 ----
const mine = () => { const c = G.cur(), r = c && G.raw(c); if (r && r.wei) return c; return G.actives().find(id => { const s = G.raw(id); return s && s.wei; }) || null; };
const PH = { c4_7: 'under', c4_8: 'boat' }, home0 = () => ({ x: GX, z: GZ, y: GY, yaw: 0 }), cpOf = st => spot(st && (st.cp || st.o && st.o.cp)) || home0();
W.step = () => { const id = W.id; return id ? G.raw(id) : null; };
const GATE = { k: 'ext', ext: 'weiGate', at: 'gate', t: '入局', o: {} };
G.gate = () => (W.on ? null : GATE);

// ---- 進去 ----
function whyNot() {
  const L = XX.route && XX.route.life; if (XX.player.dead) return '此刻動不了。'; if (!mine()) return '山上現在沒有要打的事。'; const a = tryq(() => XX.away(), ''); if (a && a !== 'wei') return '先從這裡出去。'; if (IN && IN.busy) return '稍等一下。';
  if (tryq(() => L.duel()) || tryq(() => XX.spar.busy())) return '比試還沒完。'; if (tryq(() => XX.realm.busy())) return '衝關之中，靜心。'; if (tryq(() => XX.boat.film)) return '船還沒停穩。'; if (tryq(() => XX.home.going())) return '你正要回府。'; if (G.fight || G.run) return '手邊的事還沒做完。'; return '';
}
function goIn() {
  pend = false; XX.lockMove('weiGo', false); if (W.on || whyNot()) return false; const id = mine(), st = G.raw(id);
  if (tryq(() => XX.boat.fly.on)) tryq(() => XX.boat.leave()); P.fly = false; P.onRaft = false; S.horse = false; S.legs = []; tryq(() => { if (XX.playerFx.isMeditating()) XX.playerFx.meditate(false); }); tryq(() => { if (XX.auto && XX.auto.on) XX.auto.stop('進山了，自動已停'); });
  last = null; W.on = true; W.id = id; rec = G.state; W.phase = st.phase || PH[id] || 'fight'; W.cp = cpOf(st); W.t = farT = idleT = slow = 0; W.tp(W.cp); crowd(); W.sky(st.sky == null ? 1 : st.sky, 3); tryq(() => XX.bgm.hold('wei', 'demon')); D.body.classList.add('wei-in'); pill(true); I.rebuild(); XX.emit('weiEnter', id); return true;
}
W.why = whyNot;
W.enter = function (o) {
  o = o || {}; if (W.on || pend) return W.on; const w = whyNot(); if (w) { if (!o.quiet) toast(w); return false; } if (o.instant) return goIn();
  pend = true; XX.lockMove('weiGo', true); XX.ui.fade(1000, () => { if (pend) goIn(); }); return true;
};

// ---- 出來。why：walk button next far title load gm over。put:false＝叫的人自己安排位置 ----
function goOut(why, o) {
  pend = false; XX.lockMove('weiGo', false); if (!W.on) return false; o = o || {}; const room = IN && IN.active, stay = o.put === false || why === 'gm' || why === 'next' && !room && P.y > LOW && hyp(P.x, P.z) < FAR;
  tryq(() => { if (XX.ui.talkOpen()) XX.ui.talkClose(); }); I.xstopAll('leave'); { const F = G.fight; if (F && F.st && F.st.wei) I.endFight(); }
  W.on = false; W.phase = ''; W.id = null; W.cp = null; rec = null; crowd(); if (why === 'title' || why === 'load') W.sky(0, 0); else W.sky(0, 3); tryq(() => { XX.bgm.release('wei'); XX.bgm.duck('wei', 0); }); D.body.classList.remove('wei-in'); pill(false);
  last = why === 'next' && stay ? { x: P.x, y: P.y, z: P.z } : null; if (!stay) W.tp(home0()); else if (room && o.put !== false && why !== 'gm') W.tp(home0()); if (why !== 'title' && why !== 'load') I.rebuild(); XX.emit('weiLeave', why); return true;
}
W.leave = function (why, o) {
  why = why || 'button'; o = o || {}; if (pend) { pend = false; XX.lockMove('weiGo', false); } if (!W.on) return false; if (o.instant || why === 'title' || why === 'load' || why === 'gm' || why === 'next' || o.put === false || XX.player.dead) return goOut(why, o);
  if (leaving) return true; leaving = true; XX.lockMove('weiGo', true); XX.ui.fade(1000, () => { leaving = false; goOut(why, o); if (why === 'far') toast('你走出了血幕。要回來，再入局一次。'); }); return true;
};
let leaving = false;
W.ask = function () { if (!W.on) return; const st = W.id && G.raw(W.id); if (D.pointerLockElement) tryq(() => D.exitPointerLock()); XX.ui.confirm(st && st.wei ? '這一步還沒做完。先離開？' : '要離開圍山嗎？', '離開', () => W.leave('button')); };
W.debug = { enter: () => W.on || W.enter({ instant: true, quiet: true }), leave: () => W.leave('button', { instant: true }), win: () => G.debugStep(W.id || undefined) };

// ---- 入局的那一個點 ----
// 剛做完一回、下一回還在圍山裡：站著的地方就能接著走，不必回山門
const byLast = () => !!last && hyp(P.x - last.x, P.z - last.z) < 40 && Math.abs(P.y - last.y) < 30;
G.kind('weiGate', {
  nodes: id => [['gate', { x: GX, z: GZ, y: GY }], ['camp', place('camp')]].map(([key, p]) => ({ key, p, r: 3.4, label: '入局', act: () => ask(id) })).concat(byLast() ? [{ key: 'here', p: last, r: 7, glow: 0, label: '接著走', act: () => ask(id) }] : []),
  line: () => (byLast() ? '（在這裡就能接著走）' : '（在山門或問道坪入局）'), target: () => { if (byLast()) return null; const c = place('camp'), near = Math.abs(P.y - c.y) < 60 && hyp(P.x - c.x, P.z - c.z) < 150; return near ? c : { x: GX, z: GZ, y: GY, up: true }; }
});
function ask(id) { const pw = tryq(() => XX.realm.P(), 99); return G.pages('山門', [((G.raw(id) || {}).gate || '門裡的天是紅的。\n你往前走，就要走到這一段打完。中途想出來，隨時可以。') + (pw < 25 ? '\n\n山上的事不小，準備好再去。' : '')], [{ label: '進去', pri: true, act: () => { setTimeout(() => W.enter(), 0); return null; } }, { label: '再等一下', leave: true, act: () => null }]); }

// ---- 山上的人：都不在，只留神道兩旁與山門持兵器的弟子；來應選的、比武台邊看熱鬧的都走了。用自己的旗標（weiHide、weiAway），收回時一個都不會漏 ----
let hid = [], cr = [];
const KEEP = [4, 4, 8, 12, 12], up = o => o.y > LOW && hyp(o.x, o.z) < FAR, ours = f => f.sagaFig || f.mate || f.interior || f.lover || f.wei, OK = /^(saga_|wei)/;
function crowd() {
  const ES = XX.enemySys, B = XX.route && XX.route.build, L = XX.playerFx && XX.playerFx.interactables || [];
  if (!W.on) { for (const f of hid) f.weiHide = false; hid = []; for (const o of L) if (o.weiAway) o.weiAway = false; for (const [k, v] of cr) tryq(() => B.fig.set(B.crowd[k], { vis: v })); cr = []; return; }
  if (ES) for (const f of ES.figures) { const h = !ours(f) && up(f) && f.T && f.T.model === 'human'; if (h && !f.weiHide) { f.weiHide = true; hid.push(f); } else if (!h && f.weiHide) { f.weiHide = false; hid.splice(hid.indexOf(f), 1); } } hid = hid.filter(f => !f.dead || ES.figures.indexOf(f) >= 0);
  for (const o of L) o.weiAway = !OK.test(o.id || '') && !(IN && IN.active);
  if (B && B.crowd && B.fig && !cr.length) { let n = KEEP[W.q()]; for (const k of Object.keys(B.crowd).sort((a, b) => /^guard/.test(b) - /^guard/.test(a))) { const f = B.fig.get(B.crowd[k]); if (!f || !/^(disciple|guard|cand)/.test(k)) continue; if (/^(guard|disciple[0-5])/.test(k) && n-- > 0) continue; cr.push([k, f.vis]); B.fig.set(B.crowd[k], { vis: false }); } }
}

// ---- 倒下、存檔、傳送 ----
{ const t0 = XX.teleport; XX.teleport = function (x, z, yaw, y) { if (W.on && !own) { const far = hyp(x, z) > FAR || (y == null ? XX.groundY(x, z, 400) : y) < LOW; if (far) goOut('gm'); } if (!own && !W.on) last = null; return t0.apply(this, arguments); }; }
{ const r0 = XX.respawn; XX.respawn = function () { if (!W.on) return r0.apply(this, arguments); W.tp(W.cp || home0()); XX.emit('respawn'); }; }
{ const T = XX.townLife; if (T) { const f = T.respawnLabel; T.respawnLabel = function () { return W.on ? { sb: '回到剛才站的地方。\n身上的東西一樣不少。', btn: '再站起來' } : f ? f.apply(this, arguments) : null; }; } }
{ const s0 = XX.save.set; XX.save.set = function (k, v) { if (k === 'pos' && v && W.on) v = { x: GX, z: GZ, y: GY, yaw: 0, cy: 0 }; return s0.call(this, k, v); }; }
{ const a0 = XX.away; XX.away = () => (W.on ? 'wei' : a0 ? a0() : ''); }
{ let v = XX.flags.flight; const d = Object.getOwnPropertyDescriptor(XX.flags, 'flight'), g0 = d && d.get, s0 = d && d.set; Object.defineProperty(XX.flags, 'flight', { enumerable: true, configurable: true, get: () => (W.on || gripMsg ? false : g0 ? g0() : v), set: x => { if (s0) s0(x); else v = x; } }); }      // 存著的值照常更新，出來就是對的
if (IN) { const e0 = IN.enter; IN.enter = function (id) { const st = W.on && W.id && G.raw(W.id); if (W.on && !(st && st.o && st.o.room === id)) { toast('圍山之中，門都關著。'); return false; } return e0.apply(this, arguments); }; }
XX.onReady(() => { const no = (o, k) => { if (!o || typeof o[k] !== 'function') return; const f = o[k]; o[k] = function () { const w = W.busy(); if (w) { toast(w); return false; } return f.apply(this, arguments); }; }; for (const k of ['open', 'start']) { no(XX.tower, k); no(XX.mijing, k); } no(XX.modi, 'enter'); no(XX.spar, 'start'); }, 'wei:guard');
XX.on('state', s => { if (s === 'title') { pend = leaving = false; goOut('title'); } }); XX.on('saveModeChanged', () => goOut('load')); XX.on('playerDead', () => { pend = false; XX.lockMove('weiGo', false); });
XX.on('sagaStep', id => { if (!W.on || id !== W.id) return; const st = G.raw(id); if (st && st.wei) { if (st.cp || st.o && st.o.cp) W.cp = cpOf(st); if (st.sky != null) W.sky(st.sky, 4); W.phase = st.phase || PH[id] || W.phase; idleT = 0; } });
let done = false; XX.on('sagaDone', id => { if (W.on && id === W.id) done = true; });

// ---- 「離開圍山」：任務列旁的小鈕、暫歇選單、山門的一個點 ----
let B1 = null, B2 = null;
function pill(on) {
  if (on && !B1) {
    const s = D.createElement('style'); s.textContent = `#weiOut{position:fixed;z-index:24;display:none;align-items:center;gap:7px;min-height:44px;min-width:44px;padding:5px 14px 5px 9px;color:#f6ead0;font:400 17px/1 "Kaiti TC","STKaiti","DFKai-SB","BiauKai","KaiTi","Noto Serif TC",serif;letter-spacing:.1em;background:rgba(44,14,14,.76);border:1px solid rgba(214,110,84,.7);border-radius:23px;cursor:pointer;left:calc(14px + env(safe-area-inset-left));top:calc(238px + env(safe-area-inset-top));touch-action:manipulation}#weiOut.on{display:flex}#weiOut svg{width:24px;height:24px}#weiOut:hover{background:rgba(92,28,24,.92)}#weiOut:focus-visible{outline:2px solid #f0d790;outline-offset:2px}body:is(.wei-in,.wei-run) #xhHint{display:none!important}body:is(.xh-modal,.bt-scene,.wei-film) #weiOut{opacity:0;pointer-events:none}@media (max-height:480px){#weiOut{top:calc(150px + env(safe-area-inset-top))}body.wei-in #xtFeed{margin-top:50px}}@media (max-width:640px) and (orientation:portrait){#weiOut{top:calc(188px + env(safe-area-inset-top))}body.touch:is(.wei-in,.wei-run) #xtStack{margin-top:calc(var(--pt,0px) + 90px)}}`; D.head.appendChild(s);
    B1 = D.createElement('button'); B1.type = 'button'; B1.id = 'weiOut'; B1.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#f0c090" stroke-width="1.7" aria-hidden="true"><path d="M4 21V8q8-6 16 0v13M9 21v-8h6v8"/><path d="M2 9q10-7 20 0" /></svg><span>離開圍山</span>'; B1.addEventListener('click', e => { e.stopPropagation(); B1.blur(); W.ask(); }); for (const ev of ['pointerdown', 'mousedown', 'touchstart']) B1.addEventListener(ev, e => e.stopPropagation(), { passive: true }); D.body.appendChild(B1);
    const ls = D.querySelector('#xhPause .ls'); if (ls) { B2 = D.createElement('button'); B2.type = 'button'; B2.className = 'xh-btn wide'; B2.dataset.a = 'weiout'; B2.textContent = '離開圍山'; B2.addEventListener('click', e => { e.stopPropagation(); tryq(() => XX.ui.close()); W.ask(); }); ls.insertBefore(B2, ls.children[1] || null); }
  }
  if (B1) B1.classList.toggle('on', on); if (B2) B2.style.display = on ? '' : 'none';
}
XX.onReady(() => { if (XX.playerFx && XX.playerFx.addInteractable) XX.playerFx.addInteractable({ id: 'wei_out', x: 3.2, y: GY, z: -38.6, r: 1.8, prio: -.6, label: '先離開', get off() { return !W.on || !!G.fight; }, onInteract: () => W.ask() }); }, 'wei:out');

// ---- 每幀 ----
let jT = 0;
XX.reg('tick', Object.assign(function weiCore(dt) {
  if (W.skyK !== W.skyTo) { const d = W.skyTo - W.skyK, s = W.skyR * dt; W.skyK = Math.abs(d) <= s ? W.skyTo : W.skyK + Math.sign(d) * s; }
  if (!W.on) return; if (G.state !== rec) { goOut('load'); return; } if (done) { done = false; goOut('next'); return; } W.t += dt;
  if (S.horse) { S.horse = false; S.legs = []; toast('這裡騎不得。'); } if (jT > 0) jT -= dt; if (P.air && (P.jumps || 0) >= 2 && S.act.jump && jT <= 0) { jT = 6; toast('血幕壓著，飛不起來。'); }
  const room = IN && (IN.active || IN.busy), out = !room && W.phase !== 'boat' && !XX.player.dead && (P.y < LOW || hyp(P.x, P.z) > FAR); farT = out ? farT + dt : 0; if (farT > 2) { farT = 0; W.leave('far'); return; }
  if ((slow -= dt) > 0) return; slow = .5; crowd(); const st = W.id && G.raw(W.id); idleT = st && st.wei ? 0 : idleT + .5; if (idleT > WAIT) W.leave('over');
}, { label: 'weiCore' }));
})();
