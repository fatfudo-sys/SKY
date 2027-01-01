// 99-sw-wei-4-night.js — 第四章前四回的時辰，與「坐一會兒」這一步。
//   時辰：4.2 天沒亮、4.3 夜裡、4.4 最後一段夜裡。只換眼前看到的天色（XX.day.snap／restore），而且人要在山上、手邊追的就是這一回；一離開就還回去。
//   sit：兩個人在玉階上坐著，話一句一句慢慢出來。隨時可以起身，坐多久都可以。o { who:(fl)=>名字, say:(名字, fl)=>[句…], hour }
(() => {
'use strict';
const XX = window.XX; if (!XX || !XX.saga || !XX.saga.kind) return;
const G = XX.saga, I = G._int, P = S.player, D = document, hyp = Math.hypot, PI = Math.PI;

// ---- 時辰 ----
const H = { s: null, h: 0, t: 0, need: null };
// 封山那幾回的時辰：圍山裡面照這張表；外面的步驟只在那一步的地方 120 公尺內。步驟自己寫 hour 就用它的
const HR = { c4_5: () => 12.2, c4_6: s => (s < 2 ? 21.5 : 23), c4_7: () => 1.5, c4_8: s => (s ? null : 4.6), c4_9: () => 20.5, c4_10: s => (s < 2 ? 19.2 : 4.7), c4_13: s => (s < 2 ? 18.4 : null) }, pt = { x: 0, z: 0 };
const spotOf = st => { let p = st.at || st.npc && String(st.npc).split('@')[1] || st.path && st.path[0]; if (!p) return null; p = String(p).replace(/^=/, ''); try { const q = G.place(p); pt.x = q.x; pt.z = q.z; return pt; } catch (e) { return null; } };
function want() {
  if (H.need != null) return H.need; const z = G.state, st8 = XX.state; if (st8 !== 'play' && st8 !== 'menu' && st8 !== 'paused') return null; const wei = XX.wei, inn = !!(wei && wei.on), id = inn ? wei.id : G.cur && G.cur(), a = id && z.on[id]; if (!a) return null;
  if (XX.interior && XX.interior.active) return H.s ? H.h : null; const st = (G.raw || G.step)(id), h = st && st.hour != null ? st.hour : HR[id] ? HR[id](a.s) : null; if (h != null && st) { if (st.wei) return inn ? h : null; const p = spotOf(st); if (p && hyp(P.x - p.x, P.z - p.z) < 120) return h; const e = st.o && st.o.to && G.place(st.o.to); return e && hyp(P.x - e.x, P.z - e.z) < 120 ? h : null; }      // 跑步的那幾步：起點、終點都算
  const q = G.main[z.m]; if (!q || q.id !== id || P.y < 120 || hyp(P.x, P.z) > 330) return null; return id === 'c4_2' && a.s <= 1 ? 5.1 : id === 'c4_3' ? 22 : id === 'c4_4' && a.s >= 1 ? 22.5 : null;
}
function hour() {
  const h = want(), day = XX.day; if (!day) return; if (h == null) { if (H.s) { const s = H.s; H.s = null; try { day.restore(s); } catch (e) { XX.logErr('wei.hour', e); } } return; }
  if (!H.s) { if (day.held) return; H.s = day.snap(); day.hold(true); H.h = h; day.set(h, true); } else if (H.h !== h) { H.h = h; day.set(h, true); }
}
XX.weiHour = { get on() { return !!H.s; }, need: h => { H.need = h == null ? null : h; hour(); }, get want() { return want(); } };

// ---- 坐一會兒 ----
const K = { on: false, i: -1, t: 0, L: [], fig: null, id: null, st: null, who: '' }; let C = null;
function cap(t) {
  if (!C) { const s = D.createElement('style'); s.textContent = `#weiSay{position:fixed;left:50%;top:26%;transform:translateX(-50%);z-index:23;width:min(680px,calc(100vw - 48px));text-align:center;pointer-events:none;color:#fbf3df;font:400 22px/1.7 "Kaiti TC","STKaiti","DFKai-SB","BiauKai","KaiTi","Noto Serif TC",serif;letter-spacing:.06em;text-shadow:0 1px 3px #0a0c12,0 0 14px rgba(8,10,18,.95);opacity:0;transition:opacity 1.1s}#weiSay.on{opacity:1}@media (max-width:640px),(max-height:480px){#weiSay{font-size:18px;line-height:1.55;top:242px}}@media (max-height:480px){#weiSay{top:156px;width:min(560px,calc(100vw - 310px))}body:has(#weiSay.on) #xtFeed{margin-top:50px}}@media (max-width:640px) and (orientation:portrait){body.touch:has(#weiSay.on) #xtStack{margin-top:calc(var(--pt,0px) + 90px)}}body.wei-sit:not(.touch) #xpPrompt{left:40px;transform:none}body.wei-sit.touch :is(#vpad,#vpad *,#xhSB,#xhSB *){opacity:0;pointer-events:none!important}body.wei-sit.touch #xpPrompt{bottom:calc(var(--sb) + var(--k)*64px);right:calc(var(--sr) + 14px)}`; D.head.appendChild(s); C = D.createElement('div'); C.id = 'weiSay'; C.setAttribute('aria-live', 'polite'); D.body.appendChild(C); }
  if (t) { C.textContent = t; C.classList.add('on'); } else C.classList.remove('on');
}
XX.weiSay = cap;
const small = () => !!K.who && K.who === G.t('{T}') && !!(XX.heroIsChild && XX.heroIsChild());
const seat = i => { const s = XX.weiSite && XX.weiSite.step, p = s || G.place('summit'); return { x: p.x - (s ? .60 : 0), z: p.z + (i ? .52 : -.52), y: p.y + (s ? (i ? small() : (HERO.height || 1.69) < 1.35) ? .19 : .07 : 0), yaw: PI / 2 }; };      // 個子小的，腳碰不到地
// 兩個人中間放著的那盞燈。只在坐著的時候有
const LN = { o: null, l: null }, KIT = XX.qzKit, RV = XX.rsite;
function lantern(on) {
  if (on && !LN.o && RV && RV.mover && KIT && KIT.lamp && KIT.parts.lantern) {
    LN.o = RV.mover({ x: 0, y: 0, z: 0, r: .5, far: 40, solid: false, hide: true, build: b => { const M = KIT.M; b.mat(M.WOOD, [.30, .20, .13]); b.lathe(0, 0, 0, [[.10, 0], [.11, .018], [.09, .03], [0, .03]], 10); KIT.parts.lantern(b, 0, 0, .165, 0, .105, [1, .70, .36], { noCord: 1 }); b.mat(M.WOOD, [.30, .20, .13]); let p = null; for (let i = 0; i <= 8; i++) { const a = i / 8 * PI, q = [Math.cos(a) * .10, .27 + Math.sin(a) * .13, 0]; if (p) b.pole(p, q, .007, .007, 5); p = q; } } });
    LN.l = KIT.lamp({ x: 0, y: 0, z: 0, R: 5.5, k: 0, h: .16, c: [1, .66, .34], ck: 0 });
  }
  if (!LN.o) return; const s = XX.weiSite && XX.weiSite.step, p = s || G.place('summit'); LN.o.hide = !on; LN.l.k = on ? 1.1 : 0; if (on) { const x = p.x - (s ? .74 : .1), y = p.y + (s ? .44 : .02); LN.o.x = LN.l.x = x; LN.o.z = LN.l.z = p.z; LN.o.y = y; LN.l.y = y + .17; }
}
function sitDown(id, st) {
  const fl = G.state.fl, w = G.t(st.o.who(fl)), a = (K.who = w, seat(0)), b = seat(1); Object.assign(K, { on: true, i: -1, t: 3.2, id, st, who: w, L: st.o.say(w, fl).map(G.t) }); if (S.fly && XX.playerFx && XX.playerFx.land) XX.playerFx.land();
  XX.teleport(a.x, a.z, a.yaw, a.y); S.cam.pitch = -.14; K.cd = 0; if (innerHeight > innerWidth && S.cam.dist < 7) { K.cd = S.cam.dist; S.cam.dist = 7; } XX.weiHour.need(st.o.hour || 20.4); const f = XX.lovers && XX.lovers.taken(w); if (!f) { K.fig = I.mkFig(w, b, { pose: 'sit' }); K.fig.yaw = b.yaw; }
  cap(''); D.body.classList.add('wei-sit'); lantern(true); XX.lockMove('weiSit', true); try { XX.shifu.rite.clipIn(); HERO.play('rite_sit', { hold: 900 }); } catch (e) { XX.logErr('wei.sit', e); }
}
function up() { if (!K.on) return; K.on = false; if (K.cd) S.cam.dist = K.cd; D.body.classList.remove('wei-sit'); lantern(false); XX.lockMove('weiSit', false); cap(''); if (K.fig) { I.rmFig(K.fig); K.fig = null; } try { if (HERO.stop) HERO.stop(); } catch (e) { /* 替身 */ } XX.weiHour.need(null); }
G.kind('sit', {
  nodes: (id, st) => { const a = seat(0); return K.on ? [{ key: 'up', p: { x: a.x + .3, y: a.y, z: a.z }, r: 2.4, glow: 0, label: '起身', act: () => { up(); G.finish(id, st); return null; } }] : [{ key: 'sit', p: { x: a.x + 1, y: a.y, z: a.z + .5 }, r: 2.6, label: '坐下來', act: () => { sitDown(id, st); return null; } }]; },
  tick(dt) { if (!K.on) return; const a = seat(0); P.x = a.x; P.z = a.z; P.y = a.y; P.vx = P.vy = P.vz = 0; P.yaw = a.yaw; if ((K.t -= dt) > 0) return; if (K.i < K.L.length - 1) { K.i++; cap(K.L[K.i]); K.t = 4.6 + K.L[K.i].length * .10; } else { cap(''); K.t = 1e9; } },
  stop: up, busy: () => K.on, line: () => (K.on ? '（想坐多久都可以）' : ''), target: () => (K.on ? null : undefined)
});
XX.weiSit = K;
XX.reg('tick', Object.assign(function weiHour(dt) { if ((H.t -= dt) <= 0) { H.t = .5; hour(); } }, { label: 'weiHour' })); XX.on('state', () => { H.t = 0; if (XX.state === 'title') { K.on && up(); hour(); } });
})();
