// 99-dl-lovers.js — 道侶與青梅竹馬在場上、在介面裡的共用小工具（說明：docs/modules/fine-people.md「一個人只有一個身體」與「演出」）
//   XX.lovers.taken(名字)      有名有姓的人此刻有沒有更要緊的身體在場（切磋對手＞同行＞劇情這一步的人）；有的話，平常站著等人的那一位先不畫、也不能搭話
//   XX.lovers.face(id, canvas) 情緣譜的小像：由真正的模型拍一張，存在瀏覽器裡；還沒拍好時先是剪影
//   演出：雙修（相對盤坐、雙掌相抵）、結為道侶（對拜）、護道（虛影現身）。都先問 XX.romance.ok
(() => {
  'use strict';
  const XX = window.XX; if (!XX || !XX.game || typeof HERO === 'undefined') return;
  const hyp = Math.hypot, P = S.player, tryq = f => { try { return f(); } catch (e) { return undefined; } }, ES = () => XX.enemySys, sheOf = id => id === 'bond' && XX.bond && XX.bond.female && XX.bond.female() ? 'bondf' : id;
  // ---- 1. 一個人只有一個身體 ----
  const rank = f => f.dead || f.gone ? 0 : f.lover ? 5 : f.rival ? 4 : f.mate ? 3 : f.sagaFig ? 2 : 0;
  function taken(name, over) { const m = over || 0; for (const L of [ES() && ES().figures, XX.enemies]) if (L) for (const f of L) if ((f.name === name || f.who === name || f.guise && XX.fine && (XX.fine.reg[f.guise] || {}).name === name) && rank(f) > m) return f; return null; }

  // ---- 2. 小像 ----
  const KEY = 'xx_faces', PIC = new Map(), WAIT = new Map(), SHOT = { w: 132, h: 168, focus: .872, size: .58, yaw: .26, ss: 2 }; let busy = false, disk = null;
  function stamp() { const s = document.querySelector('script[data-xx="lianyue"]'), T = s ? s.textContent : ''; let h = T.length; for (let i = 0; i < T.length; i += 997) h = (h * 31 + T.charCodeAt(i)) | 0; return SHOT.size + '|' + h; }
  function store() { if (disk) return disk; const v = stamp(); disk = tryq(() => JSON.parse(localStorage.getItem(KEY))); if (!disk || disk.v !== v) disk = { v, p: {} }; return disk; }
  const paint = (c, im) => { const x = c.getContext('2d'); x.globalAlpha = 1; x.clearRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); c.classList.remove('wait'); };
  function face(id0, c) {
    const id = sheOf(id0); c = c || document.createElement('canvas'); c.width = SHOT.w; c.height = SHOT.h; c.setAttribute('aria-hidden', 'true'); if (PIC.has(id)) { paint(c, PIC.get(id)); return c; }
    c.classList.add('wait'); const u = store().p[id]; if (u) { const im = new Image(); im.onload = () => { PIC.set(id, im); paint(c, im); }; im.src = u; return c; }
    tryq(() => { const F = HERO.lookTables().FORMS['p_' + id], p = XX.looks.buildPic('p_' + id), k = c.height / SHOT.size / 69.7, y = 144 - F.H * SHOT.focus * 69.7, x = c.getContext('2d'); x.globalAlpha = .3; x.drawImage(p, c.width / 2 - 36 * k, c.height / 2 - y * k, 72 * k, 150 * k); });
    if (!WAIT.has(id)) WAIT.set(id, []); WAIT.get(id).push(c); shoot(); return c;
  }
  const open = () => [...WAIT].find(([, L]) => L.some(c => c.isConnected));
  async function shoot() {
    if (busy || !HERO.model) return; busy = true; await new Promise(r => setTimeout(r, 60)); let bad = 0;
    try { for (let q; (q = open()) && bad < 40;) { const [id, L] = q, im = await HERO.model({ form: 'p_' + id }, Object.assign({ stopIf: () => !L.some(c => c.isConnected) }, SHOT)); if (!im) { bad++; await new Promise(r => setTimeout(r, 150)); continue; } PIC.set(id, im); WAIT.delete(id); L.forEach(c => paint(c, im)); const D = store(); D.p[id] = im.toDataURL('image/webp', .9); tryq(() => localStorage.setItem(KEY, JSON.stringify(D))); } }
    catch (e) { XX.logErr('lovers.face', e); } finally { busy = false; for (const [k, L] of [...WAIT]) if (!L.some(c => c.isConnected)) WAIT.delete(k); if (!WAIT.size) HERO.model(null); }
  }

  // ---- 3. 演出：另放一個身體在主角面前，她（他）平常站著的那一個先藏起來，結束時還原 ----
  let SC = null;
  function body(id, x, z, yaw, o) {
    const r = XX.fine && XX.fine.reg[id], n = id === 'bond' || id === 'bondf' ? XX.bond.name() : r.name, e = ES().figure(Object.assign({ look: r.far && r.far.body === 'f' ? 'woman,young,white' : 'man,young,white', x, y: XX.groundY(x, z, P.y + 1.5), z, yaw, who: n, name: n }, o)); e.fineId = id; e.lover = 1; if (XX.interior && XX.interior.active) e.interior = 1; if (!ES().figures.includes(e)) ES().figures.push(e); return e;
  }
  function gone(e) { if (!e) return; e.dead = true; e.gone = true; const L = ES().figures, i = L.indexOf(e); if (i >= 0) L.splice(i, 1); }
  function hush(id, me) { const out = []; if (XX.figBridge) for (const [o, R] of XX.figBridge.recs) if (R.fine === id && o !== me) { const k = R.town ? 'hidden' : 'hide'; out.push([o, k, o[k]]); o[k] = true; } return () => { for (const [o, k, v] of out) if (!o.dead) o[k] = v; }; }
  /** 主角面前平坦、走得到的一處：從眼前開始往兩側找 */
  function front(d) { const W = XX.world, ok = (x, z) => (!W || !W.isWalkable || tryq(() => W.isWalkable(x, z)) !== false) && Math.abs(XX.groundY(x, z, P.y + 1.5) - P.y) < .12; for (const a of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.14]) { const y = P.yaw + a; if (ok(P.x + Math.sin(y) * d, P.z + Math.cos(y) * d) && ok(P.x + Math.sin(y) * d * 1.6, P.z + Math.cos(y) * d * 1.6)) return y; } return P.yaw; }
  const KIND = { dual: { d: .7, her: 'dual', me: 'dual', cam: { h: .46, dist: 3.5, a: 1.4 } }, wed: { d: 1.5, her: 'bow', me: 'bow', cam: { h: 1.08, dist: 4, a: 1.25 } } };
  function begin(kind, id0) {
    if (!XX.romance || !XX.romance.ok(id0) || !XX.fine || !HERO.ready || P.fly || P.swim || S.horse || S.boat) return; end(true); const id = sheOf(id0), K = KIND[kind], me = SC = { kind, id, on: false };
    XX.ui.fade(760, () => {
      if (SC !== me) return; if (!XX.romance.ok(id0)) { end(true); return; } const y = front(K.d); P.yaw = y; me.e = body(id, P.x + Math.sin(y) * K.d, P.z + Math.cos(y) * K.d, y + Math.PI, { pose: K.her }); me.back = hush(id, me.e); me.on = true; me.y = y; me.t = 0; if (kind === 'dual') HERO.play(K.me, { hold: 600 }); if (XX.figBridge) { XX.figBridge.select(); XX.figBridge.sync(); }
    });
  }
  function end(now) { const me = SC; if (!me) return; SC = null; const fin = () => { gone(me.e); if (me.back) me.back(); if (me.on) { XX.cam.stage(null); HERO.lookTarget = null; HERO.guests.awake = false; HERO.stop(); } }; if (now || !me.on) fin(); else XX.ui.fade(560, fin); }
  XX.reg('drawUI', function loversScene() {
    const me = SC; if (!me || !me.on) return; if (XX.state === 'dead' || XX.state === 'title') { end(true); return; }      // 對話開著時是 paused
    const K = KIND[me.kind], c = K.cam, e = me.e, dt = Math.min(.1, XX.rawDt || .016); me.t += dt; const s = XX.fine.slots.get(me.id); if (!me.met && (s && s.live && s.o === e || me.t > 4)) { me.met = 1; me.t = 0; if (me.kind === 'wed') HERO.play(K.me, { hold: 2.6 }); }      // 等對方現身才一起行禮
    HERO.guests.awake = true; HERO.lookTarget = [e.x, e.y + (K.her === 'dual' ? .75 : 1.5), e.z]; if (me.kind === 'wed') e.pose = me.met && me.t < 2.6 ? K.her : '';
    const nar = innerWidth < innerHeight; XX.cam.stage({ focus: [(P.x + e.x) / 2, P.y + c.h, (P.z + e.z) / 2], yaw: me.y + c.a, pitch: -.08, dist: c.dist * (nar ? 1.35 : 1), fov: 33, sx: 0, sy: nar ? .3 : .26 });
    if (!(XX.ui.talkOpen && XX.ui.talkOpen())) end();
  }, 'loversScene');
  XX.on('heroCommit', () => { if (!XX.romance.heroOk()) end(true); });      // 換成幼年的存檔：演到一半也立刻停
  XX.on('daolvDual', id => begin('dual', id)); XX.on('daolvWed', id => begin('wed', id));
  // 護道：人在身邊就由他本人出手；不在就是一道虛影（半透明，兩息多便散）
  let GH = null;
  XX.on('daolvGuard', id0 => {
    if (!XX.romance || !XX.romance.ok(id0) || !XX.fine || GH) return; const id = sheOf(id0), s = XX.fine.slots.get(id); if (s && s.live && s.o && hyp(s.o.x - P.x, s.o.z - P.z) < 12) { XX.fine.force(id, 'cast', 1.6); return; }
    const a = P.yaw + 2.3, e = body(id, P.x + Math.sin(a) * 1.25, P.z + Math.cos(a) * 1.25, P.yaw, { pose: 'cast', fade: .05 }); GH = { e, t: 0, back: hush(id, e) };
  });
  XX.reg('tick', function loversGuard(dt) { if (!GH) return; const g = GH, e = g.e; g.t += dt; e.fade = .72 * Math.min(1, g.t / .35, Math.max(0, (3 - g.t) / .6)); e.yaw = P.yaw; if (g.t >= 3 || P.dead || !XX.romance.heroOk()) { gone(e); g.back(); GH = null; } }, 'loversGuard');
  XX.lovers = { taken, rank, face, sheOf, begin, end, get scene() { return SC; }, get ghost() { return GH && GH.e; }, pics: PIC };
})();
