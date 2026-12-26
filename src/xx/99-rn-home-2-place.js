// 99-rn-home-2-place.js — 洞府（二）：佈置模式。拿、放、轉、收、連放、刷地板、砌牆、復原五十步、範本、關閉時檢查走得到嗎，以及格線與佔地的顯示。
//   只管「做什麼」；按鍵、手把、觸控與畫面在 99-rn-home-3-ui.js。鏡頭用 IN.viewAt，物件用 IN.hold / carry / settle。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, HOME = XX && XX.home; if (!HOME) return;
const PI = Math.PI, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, P = S.player, cam = S.cam, items = HOME.items;
const PM = HOME.place = { on: false, hand: null, brush: null, hover: null, cur: { x: 0, z: 0 }, chk: null, undoN: 0, redoN: 0, fresh: null, erase: false, bn: 1, door: false, bad: [], msg: '', view: { x: 0, z: 0 }, pointer: false, stroke: null };
IN.nameOf = o => { const q = items[o.opt && o.opt.it]; return q ? q.name : ''; };
IN.kinds.c_stove.back = true;
{ const k = IN.kinds.c_chimney, up = o => { const h = IN.houseAt(o.x, o.z), H = h >= 0 && IN.room.houses[h]; o.house = -1; if (!H || !H.roof) return; const R = H.roof, rh = R.rh || 2, along = (H.ridge || (H.w >= H.d ? 'x' : 'z')) === 'x', half = (along ? H.d : H.w) / 2, t = Math.abs(along ? o.z - H.z - half : o.x - H.x - half) / (half + (R.ov || .6)); const L = Math.max(0, H.h + rh * (1 - t) - 3.62); o.y += L - (o.lift || 0); o.lift = L; };      // 煙囪要露出屋頂：靠屋脊就高一些
  k.placed = up; }

// ---- 聲音：自己合成的木頭、布、紙聲 -------------------------------------------------------------------------------------------------------
let nb = null;
function snd(k) {
  if (!S.sfx) return; try {
    AC = AC || new AudioContext(); const t = AC.currentTime, out = AC.createGain(); out.connect(AC.destination);
    const tone = (f, f1, a, d, ty, at) => { const o = AC.createOscillator(), g = AC.createGain(), s = t + (at || 0); o.type = ty || 'sine'; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(f1, s + d); g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(a, s + .006); g.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(g); g.connect(out); o.start(s); o.stop(s + d + .02); };
    const hiss = (f, q, a, d, at) => { if (!nb) { nb = AC.createBuffer(1, AC.sampleRate * .4 | 0, AC.sampleRate); const b = nb.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; } const o = AC.createBufferSource(), g = AC.createGain(), w = AC.createBiquadFilter(), s = t + (at || 0); o.buffer = nb; w.type = 'bandpass'; w.frequency.value = f; w.Q.value = q; g.gain.setValueAtTime(a, s); g.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(w); w.connect(g); g.connect(out); o.start(s); o.stop(s + d); };
    if (k === 'pick') { tone(330, 520, .05, .09, 'triangle'); hiss(1800, .8, .05, .08); } else if (k === 'put') { tone(150, 78, .22, .13); hiss(420, 1.1, .20, .10); tone(620, 420, .03, .05, 'triangle', .01); } else if (k === 'turn') { hiss(1300, 2.5, .10, .07); tone(420, 380, .035, .05, 'triangle'); } else if (k === 'step') tone(900, 860, .012, .03, 'triangle'); else if (k === 'no') { tone(190, 150, .09, .11, 'triangle'); tone(170, 130, .08, .12, 'triangle', .10); } else if (k === 'store') { hiss(900, .7, .13, .16); tone(420, 210, .05, .16, 'triangle'); } else if (k === 'brush') hiss(700 + Math.random() * 500, 1.2, .07, .07); else if (k === 'undo') { hiss(2400, .9, .07, .12); } else if (k === 'done') { tone(523, 523, .05, .35, 'sine'); tone(784, 784, .04, .45, 'sine', .09); } else if (k === 'open') { hiss(1600, .6, .08, .22); tone(392, 392, .04, .3, 'sine', .04); }
  } catch (e) { /* no audio */ }
}
PM.snd = snd;
function dust(x, z, w, d, y) { const n = qName === 'low' ? 5 : 11, O = IN.O; for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + Math.random() * .5, c = Math.cos(a), s = Math.sin(a), g = IN.houseAt(x, z) >= 0 ? [.86, .78, .64] : [.78, .74, .58]; spawnPart(O[0] + x + c * w * .5, O[1] + y + .05, O[2] + z + s * d * .5, c * (.35 + Math.random() * .4), .12 + Math.random() * .2, s * (.35 + Math.random() * .4), g, .028 + Math.random() * .02, 1, .45 + Math.random() * .35, 3); } }

// ---- 開與關 ---------------------------------------------------------------------------------------------------------------------------------
let dist0 = 0, vis0 = true, bill = null, undo = [], redo = [], last = '';
const say = t => { try { XX.ui.toast(t); } catch (e) { /* no hud */ } };
PM.can = () => HOME.isHome() && XX.state === 'play' && !IN.busy && !(XX.fight && XX.fight.on);
PM.open = function (tab) {
  if (PM.on) return true; if (!PM.can()) { if (!HOME.isHome()) say('回到自己家裡才能佈置'); return false; }
  XX.setState('menu'); if (XX.state !== 'menu') return false; PM.on = true; dist0 = cam.dist; vis0 = HERO.visible; HERO.visible = false; const a = IN.toRoom(P.x, P.z); PM.view.x = a[0]; PM.view.z = a[1]; PM.cur.x = a[0]; PM.cur.z = a[1]; IN.viewAt = PM.view; IN.cutaway = 'all'; cam.dist = Math.max(cam.dist, 10.5); try { XX.stopClip(); } catch (e) { /* no clips */ }
  bill = {}; undo = []; redo = []; last = snap(); PM.undoN = PM.redoN = 0; PM.hand = PM.brush = PM.hover = PM.chk = null; PM.bad = []; PM.erase = PM.door = false; snd('open'); XX.emit('homePlace', true, tab); return true;
};
PM.unreach = function () { const R = []; for (const o of IN.objs) { const q = items[o.opt.it]; if (!q || o.held || o.layer !== 1) continue; if (!(q.fac || q.use || o.use || q.cat === 'field' || o.kind.use)) continue; if (!IN.reachObj(o)) R.push(o); } return R; };
// 離開：有走不到的東西先問（回傳那些物件）；force 就照樣離開
PM.close = function (force) {
  if (!PM.on) return []; if (PM.hand) cancelHand(); PM.brush = null; PM.stroke = null; const U = PM.unreach(); PM.bad = U; if (U.length && !force) { snd('no'); return U; } PM.on = false; for (const o of IN.objs) { o.hl = 0; o.ghost = 0; } finish(); PM.bad = []; HOME.sync(); HOME.save(true);
  standUp(); HERO.visible = vis0; IN.viewAt = null; IN.cutaway = undefined; cam.dist = dist0; if (XX.state === 'menu') XX.setState('play'); snd('done'); XX.emit('homePlace', false); XX.emit('homeChanged'); return [];
};
function standUp() {      // 站的地方被擺了東西：移到最近走得到的地方
  const a = IN.toRoom(P.x, P.z), ok = (x, z) => IN.reachable(x, z) && !(q => q && !q.kind.walk && q.kind.solid !== false)(IN.objectAt(x, z, [1])); if (ok(a[0], a[1])) return; let B = null, b = 1e9; for (let j = 0; j < IN.grid.nz; j++) for (let i = 0; i < IN.grid.nx; i++) { const x = i / 2 + .25, z = j / 2 + .25, d = (x - a[0]) ** 2 + (z - a[1]) ** 2; if (d < b && ok(x, z)) { b = d; B = [x, z]; } } if (B) { const w = IN.toWorld(B[0], B[1]); P.x = w[0]; P.z = w[1]; P.y = IN.O[1] + IN.heightAt(B[0], B[1]); P.vx = P.vz = 0; }
}
// 房間被別的事情關掉（傳送、倒下）：放回原處，不留半套
IN._on.push({ close() { if (!PM.on) return; PM.on = false; HERO.visible = vis0; IN.viewAt = null; IN.cutaway = undefined; cam.dist = dist0; PM.hand = PM.brush = PM.hover = PM.stroke = null; PM.bad = []; ANIM.length = SPIN.length = 0; if (XX.state === 'menu') XX.setState('play'); XX.emit('homePlace', false); } });
// 佈置到一半，別的事換了狀態：回到遊戲（例如暫停後繼續）就接著佈置；倒下、回標題就放回原處、收工
XX.on('state', q => { if (!PM.on || q === 'menu' || q === 'paused') return; if (q === 'play') { setTimeout(() => { if (PM.on && XX.state === 'play') XX.setState('menu'); }, 0); return; } if (PM.hand) cancelHand(true); for (const o of IN.objs) { o.hl = 0; o.ghost = 0; } finish(); HOME.sync(); HOME.save(true); PM.on = false; PM.brush = PM.stroke = null; PM.bad = []; HERO.visible = vis0; IN.viewAt = null; IN.cutaway = undefined; cam.dist = dist0; XX.emit('homePlace', false); });

// ---- 復原：整份擺設的字串，照編號比對差異 -------------------------------------------------------------------------------------------------------
const copy = o => Object.assign({}, o);
function snap() { const s = HOME.state(); HOME.sync(); return JSON.stringify({ o: s.objs, s: s.store.furn, f: s.floors, w: s.walls, t: s.stones, k: s.look, b: bill }); }
PM.snap = snap;
function commit() { const n = snap(); if (n === last) return false; undo.push(last); if (undo.length > 50) undo.shift(); redo.length = 0; last = n; PM.undoN = undo.length; PM.redoN = 0; HOME.save(); XX.emit('homeEdit'); return true; }
function restore(str) {
  const T = JSON.parse(str), s = HOME.state(), W = new Map(T.o.map(q => [q[0], q])); finish(); for (const o of IN.objs.slice()) if (o.opt.it && !o.kin) { const q = W.get(o.opt.uid); if (!q) { for (const p of IN.objs.slice()) if (p.host === o.id && W.has(p.opt.uid)) p.host = 0; IN.remove(o); } }
  const mv = []; for (const o of IN.objs.slice()) if (o.opt.it && !o.kin) { const q = W.get(o.opt.uid); if (Math.abs(o.x - q[2] / 4) > .01 || Math.abs(o.z - q[3] / 4) > .01 || o.r !== q[4]) mv.push([o, q]); }
  { const ids = new Set(mv.map(e => e[0].id)), M = new Set(mv.map(e => e[0])); for (const o of IN.objs) if (o.opt.it && !o.kin && !M.has(o) && ids.has(o.host)) mv.push([o, W.get(o.opt.uid)]); }      // 桌子挪了、桌上的東西位子沒變：也要一起重擺，不然會一直算在手上、存檔就少一件
  for (const e of mv) if (!e[0].held) IN.hold(e[0]); for (const e of mv) { e[0].held = 1; e[0].on = (e[0].on || []).filter(p => p.kin === e[0].id); } s.objs = T.o; s.store.furn = T.s; const wall = JSON.stringify([s.floors, s.walls, s.stones, s.look]) !== JSON.stringify([T.f, T.w, T.t, T.k]); s.floors = T.f; s.walls = T.w; s.stones = T.t; s.look = T.k; if (wall) IN.relayout();
  mv.sort((a, b) => a[0].layer % 2 === b[0].layer % 2 ? a[0].layer - b[0].layer : (a[0].layer === 1 ? 0 : 1) - (b[0].layer === 1 ? 0 : 1)); for (const [o, q] of mv) { IN.settle(o, q[2] / 4, q[3] / 4, q[4], true); pop(o, .10); }
  const have = new Set(IN.objs.filter(o => o.opt.it).map(o => o.opt.uid)), N = T.o.filter(q => !have.has(q[0])), ly = q => { const l = IN.layerOf(IN.kinds[items[q[1]].k]); return l === 1 ? 0 : l + 1; }; N.sort((a, b) => ly(a) - ly(b)); for (const q of N) { const o = IN.add(items[q[1]].k, q[2] / 4, q[3] / 4, q[4], HOME.optOf(q[1], q[0]), true); if (o) { HOME.kin(o); pop(o, .10); } }
  for (const o of IN.objs) if (o.layer === 2 && !o.kin && !o.held && o.opt.it) { const c = IN.canPlace(o.k, o.x, o.z, o.r, o.opt, o.id); if (c.ok && c.host) { o.host = c.host.id; o.y = c.y; for (const e of ANIM) e.L.forEach((q, k) => { if (q === o) e.y[k] = c.y; }); } }      // 桌子比桌上的東西晚擺回來：重新認桌子
  // 花費跟著退回或再付
  for (const k of new Set([...Object.keys(bill), ...Object.keys(T.b)])) { const d = (bill[k] || 0) - (T.b[k] || 0); if (d > 0) HOME.refund({ [k]: d }); else if (d < 0) HOME.pay({ [k]: -d }); } bill = T.b;
}
PM.undo = function () { if (PM.hand) { cancelHand(); return true; } if (!undo.length) { snd('no'); return false; } const t = undo.pop(); redo.push(last); restore(t); last = t; done_('undo'); return true; };
PM.redo = function () { if (PM.hand) cancelHand(); if (!redo.length) { snd('no'); return false; } const t = redo[redo.length - 1], b = JSON.parse(t).b, need = {}; for (const k in b) if (b[k] > (bill[k] || 0)) need[k] = b[k] - (bill[k] || 0); if (HOME.short(need).length) { snd('no'); PM.say('還差' + HOME.costText(need)); return false; } redo.pop(); undo.push(last); restore(t); last = t; done_('undo'); return true; };
function done_(k) { PM.undoN = undo.length; PM.redoN = redo.length; PM.hover = null; snd(k); HOME.save(); XX.emit('homeEdit'); }
PM.say = (t, good) => { PM.msg = t; PM.msgT = 1.8; PM.msgOk = !!good; };

// ---- 小動畫：放下時落一下、壓一下；轉的時候滑過去 ---------------------------------------------------------------------------------------------------
const ANIM = [];
function pop(o, h) { finish(o); const L = [o]; for (const q of IN.objs) if (q.host === o.id || q.kin === o.id) L.push(q); ANIM.push({ o, t: 0, h: h == null ? .3 : h, L, y: L.map(q => q.y) }); }
function finish(only) { for (let i = ANIM.length - 1; i >= 0; i--) { const a = ANIM[i]; if (only && a.o !== only && !a.L.includes(only)) continue; a.L.forEach((q, k) => { q.y = a.y[k]; q.sq = 1; }); ANIM.splice(i, 1); } }
PM.finish = finish;
function animate(dt) { for (let i = ANIM.length - 1; i >= 0; i--) { const a = ANIM[i]; a.t += dt; const f = .11, u = Math.min(1, a.t / f), s = a.t > f ? (a.t - f) / .22 : 0, y = a.h * (1 - u * u), q = s > 0 && s < 1 ? 1 - .10 * Math.sin(s * PI) * (1 - s) * 1.6 : 1; a.L.forEach((e, k) => { e.y = a.y[k] + y; e.sq = k ? 1 : q; }); if (s >= 1) { a.L.forEach((e, k) => { e.y = a.y[k]; e.sq = 1; }); ANIM.splice(i, 1); } } }

// ---- 手上的東西 -----------------------------------------------------------------------------------------------------------------------------
let lastR = 0, vis = { x: 0, z: 0, y: 0, l: 0 };
const movable = o => !!(o && !o.gone && o.opt.it && items[o.opt.it] && !o.kin);
PM.pick = function (o) {      // 拿起已經擺著的
  if (o && o.kin) o = IN.byId(o.kin); if (!movable(o)) return false; if (PM.hand) cancelHand(); PM.brush = null; finish(); IN.hold(o); PM.hand = o; PM.fresh = null; lastR = o.r; vis.x = o.x; vis.z = o.z; vis.y = o.y; vis.l = 0; PM.cur.x = o.x; PM.cur.z = o.z; o.hl = 0; PM.hover = null; PM.chk = null; snd('pick'); check(); XX.emit('homeHand'); return true;
};
PM.take = function (id, quiet) {      // 從卡片拿一件：庫房有就用庫房的，沒有就要現做（放下才付）
  const q = items[id]; if (!q) return false; const c = HOME.canGet(id); if (!c.ok) { if (!quiet) { snd('no'); PM.say(c.why); } return false; } const B = HOME.burden(); if (q.load && B.n + (HOME.placed(id) < gift(id) ? 0 : q.load) > B.max) { if (!quiet) { snd('no'); PM.say('承載滿了：先收起幾件，或換更大的洞府'); } return false; }
  if (PM.hand) cancelHand(true); PM.brush = null; const o = IN.ghost(q.k, lastR, HOME.optOf(id, 0)); if (!o) return false; o.use = null; PM.hand = o; PM.fresh = { id, cost: c.free ? null : c.cost }; vis.l = 0; vis.x = PM.cur.x; vis.z = PM.cur.z; vis.y = IN.heightAt(PM.cur.x, PM.cur.z); PM.chk = null; IN.carry(o, vis.x, vis.z, vis.y, lastR); HOME.kin && ghostKin(o); if (!quiet) snd('pick'); check(); XX.emit('homeHand'); return true;
};
const gift = id => HOME.gifts()[id] | 0;
function ghostKin(o) { HOME.kin(o); o.on = o.on || []; for (const q of IN.objs) if (q.kin === o.id && !o.on.includes(q)) { q.held = 2; const a = -o.r * PI / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), dx = q.x - o.x, dz = q.z - o.z; q.rel = [c * dx + s * dz, -s * dx + c * dz, q.y - o.y - (q.lift || 0), (q.r - o.r) & 3]; o.on.push(q); } }
function dropGhost(o) { for (const q of (o.on || []).slice()) IN.remove(q); o.on = null; const i = IN.objs.indexOf(o); if (i >= 0) IN.objs.splice(i, 1); o.gone = true; if (o.kind.taken) o.kind.taken(o); IN.grid.ver++; if (IN.dirty) IN.dirty(o); }
function cancelHand(quiet) { const o = PM.hand; if (!o) return false; PM.hand = null; o.ghost = 0; o.spin = 0; for (const q of o.on || []) q.ghost = 0; if (PM.fresh) dropGhost(o); else { IN.unhold(o); pop(o, .12); } PM.fresh = null; PM.chk = null; if (!quiet) snd('store'); XX.emit('homeHand'); return true; }
PM.cancel = function () { if (PM.stroke) { PM.stroke = null; return true; } if (PM.hand) return cancelHand(); if (PM.brush) { PM.brush = null; PM.erase = false; snd('store'); XX.emit('homeHand'); return true; } return false; };
const NEAR = [[0, -.5], [.5, 0], [-.5, 0], [0, .5], [.5, -.5], [-.5, -.5], [.5, .5], [-.5, .5]];
// 目前位置能不能放。牆飾、要靠牆的東西會自己轉向
function check() {
  const o = PM.hand; if (!o) { PM.chk = null; return null; } let r = lastR, c = IN.canPlace(o.k, PM.cur.x, PM.cur.z, r, o.opt, o.id); if (!c.ok && (o.layer === 3 || o.kind.back)) for (let i = 1; i < 4; i++) { const e = IN.canPlace(o.k, PM.cur.x, PM.cur.z, (r + i) & 3, o.opt, o.id); if (e.ok) { c = e; r = (r + i) & 3; break; } }
  if (!c.ok && PM.pointer && !PM.pad) for (const [i, j] of NEAR) { const e = IN.canPlace(o.k, PM.cur.x + i, PM.cur.z + j, r, o.opt, o.id); if (e.ok) { c = e; break; } }      // 滑鼠、手指：差半格就能放的，自己靠過去
  if (o.layer === 3 && !c.ok && PM.wallR != null && PM.wallR !== r) { r = PM.wallR; c = IN.canPlace(o.k, PM.cur.x, PM.cur.z, r, o.opt, o.id); } c.r = r; if (o.layer === 2 && c.host) c.y = c.host.y + c.host.kind.top; const p = PM.chk; if (p && (p.x !== c.x || p.z !== c.z || p.r !== c.r)) snd('step'); PM.chk = c; return c;
}
PM.check = check;
PM.rotate = function (n) {
  n = n || 1; if (PM.brush) { if (PM.brush.t === 'floor') { PM.bn = PM.bn % 3 + 1; PM.say('筆寬 ' + PM.bn + ' 格', true); } else if (PM.brush.t === 'wall') { PM.door = !PM.door; PM.say(PM.door ? '改砌門口' : '改砌牆面', true); } snd('turn'); XX.emit('homeHand'); return true; }
  const o = PM.hand; if (o) { lastR = (o.r + n) & 3; o.spin = (o.spin || 0) - n * PI / 2; o.r = lastR; const s = o.opt.size || o.kind.size; [o.w, o.d] = lastR & 1 ? [s[1], s[0]] : s; snd('turn'); check(); return true; }
  const h = PM.hover; if (!movable(h)) return false; for (let i = 1; i < 4; i++) { const r = (h.r + n * i) & 3, c = IN.canPlace(h.k, h.x, h.z, r, h.opt, h.id); if (c.ok || i === 3 && !c.ok) { if (!c.ok) { snd('no'); PM.say('這裡轉不開：' + IN.canPlace(h.k, h.x, h.z, (h.r + n) & 3, h.opt, h.id).why); return false; } finish(); IN.hold(h); h.spin = 0; const from = -n * i * PI / 2; IN.settle(h, c.x, c.z, r); SPIN.push({ o: h, a: from }); snd('turn'); commit(); return true; } } return false;
};
const SPIN = [];
PM.put = function () {      // 放下：放不下就說為什麼
  const o = PM.hand; if (!o) return false; const c = check(); if (!c.ok) { snd('no'); PM.say(c.why || '放不下'); PM.shake = .3; return false; } const F = PM.fresh; if (F) { const g = HOME.canGet(F.id); if (!g.ok) { snd('no'); PM.say(g.why); return false; } if (!g.free) { const p = HOME.pay(g.cost); if (!p.ok) { snd('no'); PM.say(p.why); return false; } for (const k in g.cost) bill[k] = (bill[k] || 0) + g.cost[k]; } const s = HOME.state(), a = s.store.furn[F.id]; o.opt = HOME.optOf(F.id, a && a.length ? a.pop() : s.nid++); if (a && !a.length) delete s.store.furn[F.id]; o.use = o.opt.use || null; o.from = null; }
  o.ghost = 0; for (const q of o.on || []) q.ghost = 0; const lift = vis.l; PM.hand = null; PM.fresh = null; IN.settle(o, c.x, c.z, c.r); if (F) HOME.kin(o); lastR = o.r; pop(o, Math.max(.12, lift)); if (o.layer < 2) dust(o.x, o.z, o.w, o.d, o.y); snd('put'); try { if (XX.pad && XX.pad.rumble) XX.pad.rumble(.25, 60); } catch (e) { /* none */ } PM.chk = null; commit(); XX.emit('homePut', o); XX.emit('homeHand');
  if (F && !items[F.id].one && HOME.canGet(F.id).ok) PM.take(F.id, true); return true;
};
PM.stow = function (o) {      // 收進庫房
  if (PM.brush) return false; if (!o && PM.hand) { if (PM.fresh) return cancelHand(); o = PM.hand; const c = HOME.canStow(o); if (!c.ok) { snd('no'); PM.say(c.why); return false; } PM.hand = null; o.ghost = 0; for (const q of o.on || []) q.ghost = 0; IN.unhold(o); } else { o = o || PM.hover; if (!movable(o)) return false; const c = HOME.canStow(o); if (!c.ok) { snd('no'); PM.say(c.why); return false; } } finish(); const n = items[o.opt.it].name; dust(o.x, o.z, o.w * .7, o.d * .7, o.y + .1); HOME.stowRaw(o); PM.hover = null; PM.chk = null; snd('store'); PM.say(n + '收進庫房了', true); commit(); XX.emit('homeHand'); return true;
};
PM.copy = function () { const o = PM.hand && !PM.fresh ? PM.hand : PM.hover; if (!movable(o)) return false; const id = o.opt.it; if (PM.hand) cancelHand(true); lastR = o.r; return PM.take(id); };

// ---- 刷：地板、牆、擦掉 -------------------------------------------------------------------------------------------------------------------------
PM.useBrush = function (t, id) { if (PM.hand) cancelHand(true); PM.brush = { t, id }; PM.stroke = null; PM.erase = false; PM.door = false; PM.hover = null; snd('pick'); XX.emit('homeHand'); return true; };
const cellOk = (x, z, on) => { const s = IN.room.size; if (x < 0 || z < 0 || x >= s[0] || z >= s[1] || IN.nogo && IN.nogo(x + .5, z + .5)) return false; const h = HOME.inHouse(x + .5, z + .5) >= 0; const T = IN.room.ground && IN.room.ground.tiers, y = T ? HOME.outAt(x + .5, z + .5) : IN.heightAt(x + .5, z + .5); return on === 'in' ? h : on === 'out' ? !h && y < .07 : h || y < .07; };
function edgeAt(x, z) { const fx = x - Math.floor(x), fz = z - Math.floor(z), a = Math.min(fx, 1 - fx), b = Math.min(fz, 1 - fz), st = PM.stroke; const D = st && st.dir != null ? st.dir : a < b ? 1 : 0; return D ? [Math.round(x), Math.floor(z), 1] : [Math.floor(x), Math.round(z), 0]; }
function edgeWhy(e, on) {      // 這一段牆砌得了嗎
  const [x, z, D] = e, s = IN.room.size; if (x < 0 || z < 0 || x > s[0] || z > s[1]) return '超出院子了'; const m = D ? [x, z + .5] : [x + .5, z], h = HOME.inHouse(m[0], m[1]); if (on === 'in' && h < 0) return '內牆要砌在屋裡'; if (on === 'out' && (HOME.inHouse(m[0] - .1, m[1] - .1) >= 0 || HOME.inHouse(m[0] + .1, m[1] + .1) >= 0)) return '籬笆要圍在院子裡'; if (IN.nogo) for (const t of [-.1, .1]) if (IN.nogo(m[0] + (D ? t : 0), m[1] + (D ? 0 : t))) return '這裡沒有地';
  for (let k = 0; k < 2; k++) { const a = IN.objectAt(m[0] + (D ? -.25 : k * .5 - .25), m[1] + (D ? k * .5 - .25 : -.25), [1]), b = IN.objectAt(m[0] + (D ? .25 : k * .5 - .25), m[1] + (D ? k * .5 - .25 : .25), [1]); if (a && a === b) return '有' + (IN.nameOf(a) || '東西') + '擋著'; const c = IN.objectAt(m[0] + (D ? -.25 : k * .5 - .25), m[1] + (D ? k * .5 - .25 : -.25), [0]), d = IN.objectAt(m[0] + (D ? .25 : k * .5 - .25), m[1] + (D ? k * .5 - .25 : .25), [0]); if (c && c === d && c.opt.it) return '底下鋪著' + IN.nameOf(c); const p = IN.objectAt(m[0] + (D ? -.25 : k * .5 - .25), m[1] + (D ? k * .5 - .25 : -.25), [3]), q = IN.objectAt(m[0] + (D ? .25 : k * .5 - .25), m[1] + (D ? k * .5 - .25 : .25), [3]); if (p && p === q && p.opt.it) return '牆上掛著' + IN.nameOf(p); if (PM.door) for (const g of [a, b]) if (g && !g.kind.walk && g.kind.solid !== false) return (IN.nameOf(g) || '東西') + '會擋住門口'; } return '';
}
const inBrush = () => { const n = PM.bn, x = Math.floor(PM.cur.x - (n - 1) / 2 + (n % 2 ? 0 : 1e-6)), z = Math.floor(PM.cur.z - (n - 1) / 2); const R = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) R.push([x + i, z + j]); return R; };
PM.brushCells = function () { const b = PM.brush; if (!b) return []; if (b.t === 'wall') { const e = edgeAt(PM.cur.x, PM.cur.z); return [e]; } return inBrush(); };
PM.down = function (erase) { if (!PM.brush) return false; PM.stroke = { m: new Map(), erase: !!(erase || PM.erase), dir: null, n: 0 }; paint(); return true; };
function paint() {
  const k = PM.stroke, b = PM.brush; if (!k || !b) return; if (b.t === 'wall') { const e = edgeAt(PM.cur.x, PM.cur.z), key = e.join(); if (k.m.has(key)) return; if (!k.erase) { const w = edgeWhy(e, (HOME.WALLS[b.id] || {}).on); if (w) { if (PM.msg !== w) PM.say(w); return; } } if (k.dir == null) k.dir = e[2]; k.m.set(key, e); k.n++; snd('brush'); return; }
  const on = k.erase ? 'any' : (HOME.FLOORS[b.id] || {}).on; for (const c of inBrush()) { const key = c.join(); if (k.m.has(key)) continue; if (!cellOk(c[0], c[1], on)) { if (!k.n && PM.bn === 1) PM.say(on === 'in' ? '這種地要鋪在屋裡' : on === 'out' ? '這種地要鋪在院子裡' : '這裡鋪不了'); continue; } k.m.set(key, c); k.n++; snd('brush'); }
}
PM.up = function () {
  const k = PM.stroke, b = PM.brush; PM.stroke = null; if (!k || !b || !k.n) return false; const s = HOME.state(), ed = JSON.stringify([s.floors, s.walls, s.stones]);
  if (b.t === 'wall') { const M = new Map(s.walls.map(q => [q[0] + ',' + q[1] + ',' + q[2], q])), c = (HOME.WALLS[b.id] || {}).cost || {}; let add = {}, back = {}; const sum = (o, q, f) => { for (const e in q) o[e] = (o[e] || 0) + q[e] * f; }; const N = []; for (const [key, e] of k.m) { const old = M.get(key); if (k.erase) { if (old) { sum(back, (HOME.WALLS[old[3]] || {}).cost || {}, 1); M.delete(key); } continue; } if (old && old[3] === b.id) { N.push([key, [e[0], e[1], e[2], b.id, PM.door ? 1 : 0]]); continue; } if (old) sum(back, (HOME.WALLS[old[3]] || {}).cost || {}, 1); sum(add, c, 1); N.push([key, [e[0], e[1], e[2], b.id, PM.door ? 1 : 0]]); }
    const net = {}; for (const e of new Set([...Object.keys(add), ...Object.keys(back)])) { const d = (add[e] || 0) - (back[e] || 0); if (d > 0) net[e] = d; } const p = HOME.pay(net); if (!p.ok) { snd('no'); PM.say(p.why); return false; } for (const e of new Set([...Object.keys(add), ...Object.keys(back)])) { const d = (add[e] || 0) - (back[e] || 0); bill[e] = (bill[e] || 0) + d; if (d < 0) HOME.refund({ [e]: -d }); if (!bill[e]) delete bill[e]; } for (const [key, q] of N) M.set(key, q); s.walls = [...M.values()]; }
  else { const G = new Map(); for (const q of s.floors) for (let i = 0; i < q[2]; i++) G.set((q[0] + i) + ',' + q[1], q[3]); const R = HOME.rooms[s.tier].stones; for (const [key, c] of k.m) { if (k.erase || b.id === 'plank' && HOME.inHouse(c[0] + .5, c[1] + .5) >= 0 && IN.room.houses[0].floor === 'plank') G.delete(key); else G.set(key, b.id); if (s.stones) s.stones = s.stones.filter(i => { const f = R[i]; return !f || f.x + f.w * .7 < c[0] || f.x + f.w * .3 > c[0] + 1 || f.z + f.d * .7 < c[1] || f.z + f.d * .3 > c[1] + 1; }); } s.floors = pack(G); }
  if (JSON.stringify([s.floors, s.walls, s.stones]) === ed) { PM.say(k.erase ? '這裡沒有自己鋪的東西' : '已經是這樣了', true); return false; } finish(); const sits = () => (b.t === 'floor' ? IN.objs.filter(o => o.opt.it && !o.kin && !o.held && o.layer < 2 && !IN.canPlace(o.k, o.x, o.z, o.r, o.opt, o.id).ok) : []), was = sits(); IN.relayout(); const tilt = sits().find(o => !was.includes(o)); if (tilt) { const n = IN.nameOf(tilt); restore(last); snd('no'); PM.say(n + '會站不平，先搬開再鋪'); return false; } if (b.t === 'wall') { const L = IN.objs.filter(o => o.opt.it && !o.kin && !o.held && (o.layer === 3 || o.kind.back) && !IN.canPlace(o.k, o.x, o.z, o.r, o.opt, o.id).ok), n = L.find(o => items[o.opt.it].need); if (n) { restore(last); snd('no'); PM.say(IN.nameOf(n) + '還靠著這面牆，先搬開'); return false; } for (const o of L) HOME.stowRaw(o); if (L.length) PM.say('牆上掛著的收進庫房了', true); }
  snd('put'); let i = 0; for (const [, c] of k.m) if (i++ < 6) dust(c[0] + .5, c[1] + .5, .8, .8, IN.heightAt(c[0] + .5, c[1] + .5)); commit(); return true;
};
function pack(G) { const L = [...G].map(([k, v]) => { const a = k.split(','); return [+a[0], +a[1], v]; }).sort((a, b) => a[1] - b[1] || a[0] - b[0]), R = []; for (const [x, z, v] of L) { const q = R[R.length - 1]; if (q && q[1] === z && q[3] === v && q[0] + q[2] === x) q[2]++; else R.push([x, z, 1, v]); } return R; }
PM.look = function (id) { const s = HOME.state(); if ((s.look.wall || 'mud') === id) return; if (id === 'mud') delete s.look.wall; else s.look.wall = id; IN.relayout(); snd('brush'); commit(); };

// ---- 範本 --------------------------------------------------------------------------------------------------------------------------------------
// 自己的：{ n 名字, o [[物品, x4, z4, r]], f, w, k, t }；同樣的東西沿用原來那一件（編號不變），缺的留空
PM.savePreset = function (i, name) { const s = HOME.state(); if (PM.hand) cancelHand(true); HOME.sync(); s.presets[i] = { n: String(name || '範本' + '一二三四五'[i]).slice(0, 12), o: s.objs.map(q => q.slice(1, 5)), f: s.floors, w: s.walls, k: copy(s.look), t: s.stones, d: Date.now() }; s.presets[i] = JSON.parse(JSON.stringify(s.presets[i])); for (let k = 0; k < i; k++) if (s.presets[k] === undefined) s.presets[k] = null; HOME.save(true); snd('done'); XX.emit('homeEdit'); return true; };
PM.samples = [];      // { n, text, get: () => { o, f, w, k, t } }；own: 1（現成擺法都有）：沒寫到的設施與田留在原地，擋到才往旁邊挪
PM.applyPreset = function (p) {
  if (!p) return null; if (PM.hand) cancelHand(true); finish(); const s = HOME.state(); HOME.sync(); const pool = new Map(), was = new Map(); const put = (id, e) => { if (!pool.has(id)) pool.set(id, []); pool.get(id).push(e); }; for (const q of s.objs) { put(q[1], { u: q[0], q }); was.set(q[0], q); } for (const id in s.store.furn) for (const u of s.store.furn[id]) put(id, { u, q: null }); for (const id of p.buy || []) put(id, { u: s.nid++, q: null });      // 當場補做的：錢記在帳上，復原就退
  const O = [], more = {}; let miss = 0; const W = (p.o || []).filter(q => items[q[0]]); for (const pass of [0, 1]) for (const q of W) { if (q.d && !pass) continue; if (q.used) continue; const L = pool.get(q[0]); if (!L || !L.length) { if (pass) { const g = items[q[0]]; if (g.grant && HOME.owned(q[0]) + (more[q[0]] | 0) < g.grant()) { more[q[0]] = (more[q[0]] | 0) + 1; O.push([s.nid++, q[0], q[1], q[2], q[3]]); } else miss++; } continue; } if (!pass) { const i = L.findIndex(e => e.q && e.q[2] === q[1] && e.q[3] === q[2] && e.q[4] === q[3]); if (i < 0) continue; O.push([L[i].u, ...q.slice(0, 4)]); L.splice(i, 1); q.used = 1; } else { L.sort((a, b) => (a.q ? hyp(a.q[2] - q[1], a.q[3] - q[2]) : 1e6) - (b.q ? hyp(b.q[2] - q[1], b.q[3] - q[2]) : 1e6)); O.push([L.shift().u, ...q.slice(0, 4)]); } } for (const q of W) delete q.used;
  const F = {}, keep = []; for (const [id, L] of pool) for (const e of L) { const o = e.q && HOME.byUid(e.u); if (o && (!HOME.canStow(o).ok || p.own && (items[id].fac || id === 'field')) && !(items[id].need && O.some(q => items[q[1]].fac === items[id].fac))) keep.push(e.q); else (F[id] = F[id] || []).push(e.u); }
  const T = { o: O.concat(keep), s: F, f: p.f || [], w: s.walls, t: p.t === undefined ? s.stones : p.t, k: p.k || {}, b: copy(bill) }; for (const id of p.buy || []) for (const e in items[id].cost) if (items[id].cost[e]) T.b[e] = (T.b[e] || 0) + items[id].cost[e]; const c = {}; for (const [L, f] of [[p.w || [], 1], [s.walls, -1]]) for (const q of L) for (const e in (HOME.WALLS[q[3]] || {}).cost || {}) c[e] = (c[e] || 0) + HOME.WALLS[q[3]].cost[e] * f; const need = {}; for (const e in c) if (c[e] > 0) need[e] = c[e]; if (!HOME.short(need).length) { T.w = p.w || []; for (const e in c) { T.b[e] = (T.b[e] || 0) + c[e]; if (!T.b[e]) delete T.b[e]; } } else miss++;
  restore(JSON.stringify(T)); finish(); let out = 0; const wait = []; const all = IN.objs.slice(), fix = o => (o.opt.it && items[o.opt.it].fac ? 1 : 0); if (p.near) all.sort((a, b) => fix(a) - fix(b)); else if (p.own) all.sort((a, b) => fix(b) - fix(a)); for (const L of [1, 0, 3, 2]) for (const o of all) if (o.opt.it && !o.gone && !o.kin && o.layer === L) { const k = IN.canPlace(o.k, o.x, o.z, o.r, o.opt, o.id); if (k.ok) continue; out++; const q = was.get(o.opt.uid), t = p.near || keep.some(e => e[0] === o.opt.uid) || items[o.opt.it].need ? HOME.findSpot(o.opt.it, o.x, o.z, o.r) : null; if (t && (!p.near || items[o.opt.it].need || (HOME.inHouse(t.x, t.z) >= 0) === (HOME.inHouse(o.x, o.z) >= 0))) IN.move(o, t.x, t.z, t.r); else if (p.own && fix(o)) { out--; wait.push(o); } else { void q; HOME.stowRaw(o); } } for (const o of wait) { const bad = () => !IN.canPlace(o.k, o.x, o.z, o.r, o.opt, o.id).ok; if (o.gone || !bad()) continue; for (const q of all) { if (q === o || q.gone || q.kin || q.layer !== 1 || !q.opt.it || fix(q) || q.opt.it === 'field' || Math.abs(q.x - o.x) >= (q.w + o.w) / 2 - .01 || Math.abs(q.z - o.z) >= (q.d + o.d) / 2 - .01 || !HOME.canStow(q).ok) continue; const t = HOME.findSpot(q.opt.it, q.x, q.z, q.r); if (t) IN.move(q, t.x, t.z, t.r); else { out++; HOME.stowRaw(q); } } if (bad()) { out++; HOME.stowRaw(o); } else IN.move(o, o.x, o.z, o.r); }      // 設施沒地方挪：讓擋著的家具收走
  commit(); snd('done'); return { miss, out };
};

// ---- 每幀 ----------------------------------------------------------------------------------------------------------------------------------------
IN._on.push({ tick(dt) {
  for (let i = SPIN.length - 1; i >= 0; i--) { const s = SPIN[i]; s.a *= Math.exp(-dt * 16); if (Math.abs(s.a) < .01 || s.o.held || s.o.gone) { s.a = 0; SPIN.splice(i, 1); } s.o.spin = s.a; } if (ANIM.length) animate(dt); if (!PM.on) return; if (HERO.visible) HERO.visible = false;
  if (PM.msgT > 0 && (PM.msgT -= dt) <= 0) PM.msg = ''; if (PM.shake > 0) PM.shake -= dt; const o = PM.hand;
  if (o) { const c = PM.chk || check(), k = 1 - Math.exp(-dt * 22), wl = o.layer === 3; vis.x += (c.x - vis.x) * k; vis.z += (c.z - vis.z) * k; const y = c.ok || c.host ? c.y : IN.heightAt(c.x, c.z); vis.y += (y - vis.y) * k; vis.l += ((wl ? 0 : c.ok ? .16 : .30) - vis.l) * (1 - Math.exp(-dt * 12)); if (o.spin) { o.spin *= Math.exp(-dt * 16); if (Math.abs(o.spin) < .01) o.spin = 0; } if (c.r !== o.r) { o.spin = 0; } const sh = PM.shake > 0 ? Math.sin(time * 70) * .05 * PM.shake / .3 : 0, sp = o.spin; IN.carry(o, vis.x + sh, vis.z - sh, vis.y + vis.l + (wl ? 0 : Math.sin(time * 3) * .012), c.r); o.spin = sp; const g = c.ok ? .30 : -.8; o.ghost = 0; o.hl = g; for (const q of o.on || []) q.hl = g; }
  else if (PM.stroke) paint();
  for (const q of IN.objs) { if (q === o || q.held) continue; const t = PM.bad.length && (PM.bad.includes(q) || q.kin && PM.bad.some(b => b.id === q.kin)) ? -.9 : PM.hover && (q === PM.hover || q.kin === PM.hover.id || q.host === PM.hover.id) ? 2 : 0; if (t !== (q.hl || 0)) q.hl = t; }
} });
PM.setHover = function (o) { if (o && o.kin) o = IN.byId(o.kin); if (o && !movable(o)) o = null; if (PM.hover !== o) { PM.hover = o || null; XX.emit('homeHover', o || null); } };
// 手把與「目前位置」：游標下是哪一件（桌面 → 地上 → 牆 → 毯）
PM.under = function (x, z) { for (const L of [[2], [1], [3], [0]]) { const o = IN.objectAt(x, z, L); if (movable(o)) return o; } return null; };
// 滑鼠：射線先碰到哪一件的盒子
PM.ray = function (cx, cy) {
  const R = mgPointerRay(cx, cy); if (!R) return null; const a = R.o || R[0], d = R.d || R[1], O = IN.O, p = [a[0] - O[0], a[1] - O[1], a[2] - O[2]], at = y => { const t = (y - p[1]) / d[1]; return [p[0] + d[0] * t, p[2] + d[2] * t, t]; }; let g = at(.15); if (HOME.inHouse(g[0], g[1]) < 0) g = at(0); let B = null, bt = 1e9;
  for (const o of IN.objs) { if (o.held || o.hide || !movable(o.kin ? IN.byId(o.kin) || o : o) || o.k === 'c_chimney') continue; const m = IN.meshOf(o); if (!m) continue; const h = Math.min(o.layer === 3 ? m.top : Math.max(m.top, .06), 2.4), y0 = o.y + (o.layer === 3 ? Math.max(0, m.y0) : 0), k = o.layer === 1 && o.kind.on === 'outdoor' && m.top > 3 ? .3 : 0; let t0 = 0, t1 = 1e9; for (const [e, lo, hi] of [[0, o.x - o.w / 2 + k, o.x + o.w / 2 - k], [1, y0, o.y + h], [2, o.z - o.d / 2 + k, o.z + o.d / 2 - k]]) { const u = (lo - p[e]) / d[e], v = (hi - p[e]) / d[e]; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } if (t0 > t1) continue; const s = t0 - (o.layer === 2 ? .25 : 0) + (o.layer === 0 ? .2 : 0); if (s < bt) { bt = s; B = o; } }
  return { x: g[0], z: g[1], o: B, p, d, at };
};
// 指到哪裡 → 手上的東西該在哪：桌上小物跟著桌面的高度、牆飾貼著指到的那面後牆
PM.aim = function (cx, cy) {
  const q = PM.ray(cx, cy); if (!q) return null; const o = PM.hand; PM.wallR = null; let x = q.x, z = q.z; if (o && o.layer === 3) { let bt = 1e9; for (const w of IN.walls()) { if (w.cut || w.house == null) continue; const e = Math.abs(w.ux) > .5 ? 2 : 0, c = e ? w.z0 : w.x0, t = (c - q.p[e]) / q.d[e]; if (t < 0 || t > bt) continue; const a = q.p[e ? 0 : 2] + q.d[e ? 0 : 2] * t, h = q.p[1] + q.d[1] * t, s0 = e ? Math.min(w.x0, w.x1) : Math.min(w.z0, w.z1); if (h < w.y - .1 || h > w.y + w.h + .5 || a < s0 || a > s0 + w.L) continue; bt = t; if (e) { x = a; z = c + .25; PM.wallR = 0; } else { z = a; x = c - .25; PM.wallR = 3; } } }
  else if (o && o.layer === 2) { let bt = 1e9; for (const e of IN.objs) if (!e.held && e.kind.top && e.layer === 1) { const g = q.at(e.y + e.kind.top); if (g[2] < bt && Math.abs(g[0] - e.x) < e.w / 2 && Math.abs(g[1] - e.z) < e.d / 2) { bt = g[2]; x = g[0]; z = g[1]; } } }
  const s = IN.room.size; PM.setCur(clamp(x, 0, s[0]), clamp(z, 0, s[1])); return q;
};
PM.setCur = function (x, z) { const c = PM.cur; if (c.x === x && c.z === z) return; c.x = x; c.z = z; if (PM.hand) check(); if (PM.stroke) paint(); };
PM.commit = commit;

// ---- 格線、佔地、筆觸 -------------------------------------------------------------------------------------------------------------------------------
let gp = null, vb = null, va = null, on01 = 0; const VD = new Float32Array(13 * 6 * 700); let nv = 0;
const GV = `
layout(location=0) in vec3 aP;layout(location=1) in vec4 aQ;layout(location=2) in vec4 aC;layout(location=3) in vec2 aM;uniform vec3 uO;out vec4 q;out vec4 c;out vec3 w;flat out vec2 m;void main(){q=aQ;c=aC;m=aM;w=aP;gl_Position=uVP*vec4(aP+uO,1.);}`;
const GF = `
in vec4 q;in vec4 c;in vec3 w;flat in vec2 m;uniform vec4 uCur;uniform float uT;uniform float uA;out vec4 o;
float ln(vec2 p,vec2 fw,float s,float k){vec2 e=fw/s,g=abs(fract(p/s-.5)-.5)/max(e,1e-5);float t=min(g.x,g.y);return clamp(k-t,0.,1.)*clamp(1.6-max(e.x,e.y)*3.,0.,1.);}
void main(){
 vec2 fw=fwidth(w.xz);float e=fwidth(q.x)+fwidth(q.y)+1e-4;      // 導數先在分支外算好：Direct3D 不喜歡在分支裡求
 if(m.x<.5){float d=length(w.xz-uCur.xy),f=1.-smoothstep(2.,uCur.z,d);float a=max(ln(w.xz,fw,1.,1.35)*.62,ln(w.xz,fw,.5,.95)*.26*(1.-smoothstep(1.2,4.5,d)));a*=mix(.30,1.,f)*uCur.w;if(a<.004)discard;o=vec4(c.rgb*a,a*.9);return;}
 vec2 h=q.zw*.5,p=abs(q.xy-h);float r=min(m.y,min(h.x,h.y));vec2 v=p-h+r;float s=length(max(v,0.))+min(max(v.x,v.y),0.)-r;float fill=1.-smoothstep(-e,e,s),edge=fill*smoothstep(-.05-e,-.05+e,s);
 if(m.x>2.5){vec2 t=q.xy/q.zw;float y=t.y-abs(t.x-.5)*.95;fill=smoothstep(0.,.07,y-.12)*smoothstep(0.,.07,.46-y)*step(abs(t.x-.5),.46);edge=fill;}
 if(m.x>1.5&&m.x<2.5){float st=step(.5,fract((w.x+w.z)*2.2-uT*.5));fill*=.62+.38*st;}
 float a=c.a*uA*(fill*.52+edge*.48);if(a<.004)discard;o=vec4(c.rgb*a,a);}`;
function quad(x, z, w, d, y, col, a, mode, r, rot) { if (nv + 6 > VD.length / 13) return; const C = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) { const [u, v] = C[i]; let U = u, V = v; for (let k = 0; k < (rot || 0); k++) { const t = U; U = 1 - V; V = t; } const o = nv++ * 13; VD[o] = x + u * w; VD[o + 1] = y; VD[o + 2] = z + v * d; VD[o + 3] = U * (rot & 1 ? d : w); VD[o + 4] = V * (rot & 1 ? w : d); VD[o + 5] = rot & 1 ? d : w; VD[o + 6] = rot & 1 ? w : d; VD[o + 7] = col[0]; VD[o + 8] = col[1]; VD[o + 9] = col[2]; VD[o + 10] = a; VD[o + 11] = mode; VD[o + 12] = r || 0; } }
// 立著的一片：牆的預覽
function stand(x0, z0, x1, z1, y, h, col, a, mode) { if (nv + 6 > VD.length / 13) return; const L = hyp(x1 - x0, z1 - z0), C = [[0, 0], [1, 0], [1, 1], [0, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) { const [u, v] = C[i], o = nv++ * 13; VD[o] = lerp(x0, x1, u); VD[o + 1] = y + v * h; VD[o + 2] = lerp(z0, z1, u); VD[o + 3] = u * L; VD[o + 4] = v * h; VD[o + 5] = L; VD[o + 6] = h; VD[o + 7] = col[0]; VD[o + 8] = col[1]; VD[o + 9] = col[2]; VD[o + 10] = a; VD[o + 11] = mode; VD[o + 12] = .03; } }
const OKC = [.42, .92, .52], NOC = [1.0, .27, .18], INK = [1, .95, .78], GOLD = [1, .80, .36], BADS = new Set(); let gerr = 0;
function overlay(dt) {
  on01 += ((PM.on ? 1 : 0) - on01) * (1 - Math.exp(-Math.min(.1, dt || .016) * 9)); if (on01 < .02 || !IN.room) return; if (!gp) { try { gp = program(GV, GF, 'homeGrid'); } catch (e) { if (gerr++ < 2) XX.logErr('home:grid', e); return; } vb = gl.createBuffer(); va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); for (const [i, n, o] of [[0, 3, 0], [1, 4, 12], [2, 4, 28], [3, 2, 44]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 52, o); } gl.bindVertexArray(null); }
  nv = 0; const d = IN.room, W = d.size[0], Z = d.size[1], O = IN.O, h = PM.hand, c = PM.chk; quad(0, 0, W, Z, .028, INK, 1, 0); for (const H of d.houses) quad(H.x, H.z, H.w, H.d, (H.y == null ? .15 : H.y) + .03, INK, 1, 0);
  if (PM.over) for (const f of PM.over) f(quad, stand); const n1 = nv;      // 風水九宮之類鋪在最底下的
  if (h && c) { const a = h.layer === 3 ? .55 : .85, t = c.host ? c.y : null; BADS.clear(); if (c.bad) for (let i = 0; i < c.bad.length; i += 2) BADS.add(c.bad[i] + ',' + c.bad[i + 1]); const i0 = Math.round((c.x - c.w / 2) * 2), j0 = Math.round((c.z - c.d / 2) * 2), n = Math.round(c.w * 2), m = Math.round(c.d * 2); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = (i0 + i) / 2, z = (j0 + j) / 2, b = !c.ok && (!BADS.size || BADS.has((i0 + i) + ',' + (j0 + j))), y = (t != null ? t : IN.heightAt(clamp(x + .25, 0, W), clamp(z + .25, 0, Z))) + .045; quad(x + .025, z + .025, .45, .45, y, b ? NOC : c.ok ? OKC : GOLD, a, b ? 2 : 1, .07); } const f = [[0, 1], [1, 0], [0, -1], [-1, 0]][c.r], q = (c.r & 1 ? c.w : c.d) / 2 + .27, ax = c.x + f[0] * q - .22, az = c.z + f[1] * q - .22; if (h.layer < 3) quad(ax, az, .44, .44, (t != null ? t : IN.heightAt(clamp(ax + .22, 0, W), clamp(az + .22, 0, Z))) + .05, c.ok ? OKC : NOC, .95, 3, 0, [0, 3, 2, 1][c.r]); }
  else if (PM.brush) { const k = PM.stroke, e = PM.erase || k && k.erase, col = e ? NOC : PM.brush.t === 'wall' ? GOLD : OKC, wl = PM.brush.t === 'wall', put = (q, a) => { const y = IN.heightAt(clamp(q[0] + .5, 0, W), clamp(q[1] + .5, 0, Z)); if (wl) { const dr = PM.door && !e, H1 = (HOME.WALLS[PM.brush.id] || {}).on === 'out' ? .9 : 1.5, x1 = q[0] + (q[2] ? 0 : 1), z1 = q[1] + (q[2] ? 1 : 0); if (dr) { stand(q[0], q[1], lerp(q[0], x1, .16), lerp(q[1], z1, .16), y, H1, col, a * .7, 1); stand(lerp(q[0], x1, .84), lerp(q[1], z1, .84), x1, z1, y, H1, col, a * .7, 1); } else stand(q[0], q[1], x1, z1, y, H1, col, a * .55, 1); if (q[2]) quad(q[0] - .13, q[1] + .03, .26, .94, y + .05, dr ? OKC : col, a, dr ? 2 : 1, .06); else quad(q[0] + .03, q[1] - .13, .94, .26, y + .05, dr ? OKC : col, a, dr ? 2 : 1, .06); } else quad(q[0] + .03, q[1] + .03, .94, .94, y + .05, col, a, 1, .1); }; if (k) for (const [, q] of k.m) put(q, .8); for (const q of PM.brushCells()) put(q, .95); }
  else if (PM.hover && !PM.hover.gone) { const o = PM.hover; quad(o.x - o.w / 2 - .06, o.z - o.d / 2 - .06, o.w + .12, o.d + .12, o.y + (o.layer === 3 ? .05 : .04), GOLD, .75, 1, .12); }
  else if (PM.pad) { const x = Math.floor(PM.cur.x * 2) / 2, z = Math.floor(PM.cur.z * 2) / 2; quad(x + .02, z + .02, .46, .46, IN.heightAt(clamp(x + .25, 0, W), clamp(z + .25, 0, Z)) + .05, GOLD, .9, 1, .1); }
  for (const o of PM.bad) if (!o.gone) quad(o.x - o.w / 2 - .1, o.z - o.d / 2 - .1, o.w + .2, o.d + .2, o.y + .05, NOC, .75 + .25 * Math.sin(time * 4), 2, .14);
  gl.useProgram(gp); gl.uniformMatrix4fv(gp.u('uVP'), false, VP); gl.uniform3f(gp.u('uO'), O[0], O[1], O[2]); gl.uniform1f(gp.u('uT'), time % 600); gl.uniform4f(gp.u('uCur'), PM.pointer || PM.pad || h ? PM.cur.x : PM.view.x, PM.pointer || PM.pad || h ? PM.cur.z : PM.view.z, h || PM.brush ? 9 : 7, on01 * (h || PM.brush ? .8 : .45)); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, VD.subarray(0, nv * 13), gl.DYNAMIC_DRAW);
  gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.uniform1f(gp.u('uA'), 1); gl.drawArrays(gl.TRIANGLES, 0, nv); if (h || PM.brush && PM.brush.t === 'wall') { gl.depthFunc(gl.GREATER); gl.uniform1f(gp.u('uA'), h && h.layer !== 3 ? .20 : .5); gl.uniform4f(gp.u('uCur'), 0, 0, 1, 0);      // 被家具擋住的那一截只留淡淡的影子，手上的東西才看得清楚
    gl.drawArrays(gl.TRIANGLES, n1, nv - n1); gl.depthFunc(gl.LEQUAL); } gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.depthMask(true); stats.draws++;
}
overlay.label = 'home:grid'; overlay.interior = true; XX.onReady(() => { (XX.drawFx = XX.drawFx || []).push(overlay); }, 'home:grid');
})();
