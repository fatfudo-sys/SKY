// 99-rv-auto-3-home.js — 田傀儡（三）：在院子裡走動做事。收成丟進背簍、走進田裡翻土、撒種、提桶澆水，滿了背去庫房；沒事回座墩上坐著，夜裡打盹。
//   找路與防卡跟靈獸同一套：走格子（IN.path），每秒看有沒有真的在動，走不動換路，再不行退回最近的空地。佈置時停手。
//   規則（什麼時候收、種子從哪裡扣）在 99-rv-auto-1-rules.js；這裡演到那一下才真的動手，所以看到的就是發生的。XX.home.puppet：acts、LINES
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, PU = H && H.puppet, F = XX && XX.farm; if (!PU || !PU.body) return;
const P = S.player, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => a - TAU * Math.round(a / TAU), say = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } }, pick = L => L[rnd() * L.length | 0];
const LIST = PU.acts = [], { mote, few } = PU; let ver = -1, pathN = 0, sT = 0;
const me = () => IN.toRoom(P.x, P.z), night = () => !!(XX.day && XX.day.isNight()), snd = (a, k) => { const m = me(); if (XX.time - sT > .22 && hyp(m[0] - a.x, m[1] - a.z) < 6.5) { sT = XX.time; try { H.place.snd(k); } catch (e) { /* audio */ } } };
PU.LINES = [['阿榫把頭歪了歪，頭上的芽也跟著歪了。', '敲敲牠的肚子，咚的一聲，是好木頭。', '阿榫拍拍胸口：交給我。', '牠從背簍裡挑了最圓的一顆，又捨不得，放了回去。'], ['阿鉚吐了一口白氣，好像在笑。', '牠的肚子暖暖的，冬天站在旁邊正好。', '阿鉚轉了轉脖子，喀啦、喀啦。該上油了。', '牠低頭看看自己的腳，把沾上的泥仔細抹掉。']];

// ---- 地方 -------------------------------------------------------------------------------------------------------------------------------------------------
const okAt = (x, z) => IN.reachable(x, z) && IN.reachable(x + .2, z) && IN.reachable(x - .2, z) && IN.reachable(x, z + .2) && IN.reachable(x, z - .2), desk = () => H.find('puppet_home').find(o => !o.held && !o.gone) || null;
const loc = (o, q) => { const a = o.r * PI / 2, c = Math.cos(a), s = Math.sin(a); return [o.x + q[0] * c + q[1] * s, o.z - q[0] * s + q[1] * c]; };
function safe(x, z) { if (IN.reachable(x, z)) return [x, z]; for (let r = .5; r < 16; r += .5) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (IN.reachable(X, Z)) return [X, Z]; } const d = IN.room.doors[0] || IN.room.spawn; return [d.x, d.z]; }
const taken = (a, x, z) => LIST.some(q => q !== a && hyp((q.goal ? q.goal[0] : q.x) - x, (q.goal ? q.goal[1] : q.z) - z) < .7) || !!H.live && H.live.taken(x, z, a);
function beside(o, a, gap) { const hw = (o.w || 1) / 2 + gap, hd = (o.d || 1) / 2 + gap; let B = null, b = 1e9; for (const g of [0, .25]) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const s of [0, .45, -.45]) { const x = o.x + dx * (hw + g) + (dx ? 0 : s), z = o.z + dz * (hd + g) + (dz ? 0 : s); if (!okAt(x, z) || taken(a, x, z)) continue; const d = hyp(x - a.x, z - a.z) + g * 3 + Math.abs(s); if (d < b) { b = d; B = [x, z]; } } return B; }
const fieldOf = p => { const f = F.scene && F.scene.by.get(p.uid); return f && f.o && !f.o.gone && !f.o.held ? f : null; };

// ---- 走 ----------------------------------------------------------------------------------------------------------------------------------------------------
function go(a, x, z, then) { a.want = [x, z, then]; a.goal = [x, z]; a.path = null; a.fail = 0; a.st = 'go'; }
// 直直走幾步（進田裡、上座墩）：不查格子，走完叫 then
function hop(a, L, then, y) { a.pre = L; a.then = then; a.st = 'hop'; a.hy = y || 0; }
function step(a, tx, tz, dt) { const dx = tx - a.x, dz = tz - a.z, l = hyp(dx, dz), s = a.sp * dt; a.v = a.sp; if (l > .02) { const q = wrap(Math.atan2(dx, dz) - a.yaw); a.yaw += clamp(q, -dt * 6, dt * 6); if (Math.abs(q) > 1.3 && l > .2) { a.v = .3; return false; } } if (l <= s) { a.x = tx; a.z = tz; return true; } a.x += dx / l * s; a.z += dz / l * s; return false; }
function warp(a, x, z) { const s = safe(x, z); a.x = s[0]; a.z = s[1]; a.y = IN.heightAt(a.x, a.z); a.seat = 0; a.pre = a.path = a.want = a.goal = a.then = a.plot = null; a.o.hide = true; a.hid = .25; puff(a, 10); rest(a, 1); PU.warps = (PU.warps | 0) + 1; }
const puff = (a, n) => { const O = IN.O; for (let i = 0; i < n * few(); i++) { const t = rnd() * TAU; mote(O[0] + a.x, O[1] + a.y + rnd() * .8, O[2] + a.z, Math.cos(t) * .6, .3 + rnd() * .6, Math.sin(t) * .6, a.k ? [1, .78, .42] : [.62, 1, .70], .018 + rnd() * .016, .9, .7 + rnd() * .5, 0, 0); } };
function rest(a, t, act) { a.st = 'rest'; a.rt = t; a.set(act || 'idle'); }
function walk(a, dt) {
  if (a.act !== 'walk') a.set('walk', { tool: a.next || 0 }); if (a.st === 'hop') { const q = a.pre[0]; if (!q || step(a, q[0], q[1], dt)) { a.pre.shift(); if (!a.pre.length) { const f = a.then; a.pre = a.then = null; f(); } } return; }
  const w = a.want; if (!w) return rest(a, .5); if (!a.path) { if (pathN > 0) return; pathN++; a.path = IN.path(a.x, a.z, w[0], w[1]); a.i = 1; a.ck = [a.x, a.z, 0]; if (!a.path) { if (++a.fail > 1) return warp(a, a.x, a.z); a.want = a.goal = a.plot = null; return rest(a, 1); } }
  const g = a.path[a.i]; if (!g) { a.want = a.goal = a.path = null; w[2](); return; }
  const m = me(), pd = hyp(m[0] - a.x, m[1] - a.z), ah = (m[0] - a.x) * Math.sin(a.yaw) + (m[1] - a.z) * Math.cos(a.yaw); if (pd < .75 && ah > 0 && (a.wait = (a.wait || 0) + dt) < 1.2) { a.v = 0; return; } if (pd > 1.2) a.wait = 0;      // 主人擋在前面：等一下，久了就從旁邊過
  if (step(a, g[0], g[1], dt)) a.i++; a.ck[2] += dt; if (a.ck[2] > 1.4) { if (hyp(a.x - a.ck[0], a.z - a.ck[1]) < .12 && !(a.wait > 0)) { a.path = null; if (++a.fail > 2) return warp(a, w[0], w[1]); } a.ck = [a.x, a.z, 0]; }
}
const face = (a, x, z) => { a.face = Math.atan2(x - a.x, z - a.z); };
function act(a, n, on, end) { a.st = 'act'; a.set(n, { on(k, i) { if (k === 'hit') { if (on) on(i); } else if (end) end(); } }); }

// ---- 農事 --------------------------------------------------------------------------------------------------------------------------------------------------
const tip = (a, id, q) => { const p = a.at(id, q[0], q[1], q[2]), O = IN.O; return [O[0] + p[0], O[1] + p[1], O[2] + p[2]]; };
function clods(a) { const t = tip(a, PU.HOE, PU.HOE_TIP), n = 12 * few(); for (let i = 0; i < n; i++) { const w = a.yaw + (rnd() - .5) * 2.2, s = .4 + rnd() * .8; mote(t[0] + (rnd() - .5) * .12, IN.O[1] + a.y + .08, t[2] + (rnd() - .5) * .12, -Math.sin(w) * s * .6, 1.2 + rnd() * 1.0, -Math.cos(w) * s * .6, i % 3 ? [.42, .32, .24] : [.58, .46, .34], .020 + rnd() * .022, 1, .4 + rnd() * .25, 2); } snd(a, 'brush'); }
function seeds(a) { const t = tip(a, 6, [0, -.20, .02]), n = 14 * few(); for (let i = 0; i < n; i++) { const w = a.yaw - .3 + (rnd() - .5) * 1.5, s = .5 + rnd() * .9; mote(t[0], t[1], t[2], Math.sin(w) * s, .7 + rnd() * .7, Math.cos(w) * s, i % 4 ? [1, .88, .52] : [.86, .62, .30], .011 + rnd() * .006, 1, .50 + rnd() * .10, 2); } }
function drops(a, dt) { a.wt = (a.wt || 0) + dt * (qName === 'low' ? 34 : 88); const t = tip(a, PU.CAN, PU.SPOUT), T = .50; while (a.wt > 1) { a.wt--; const w = a.yaw - a.sm[24] * -.9 + (rnd() - .5) * .75, s = .55 + rnd() * 1.35; mote(t[0] + (rnd() - .5) * .03, t[1], t[2] + (rnd() - .5) * .03, Math.sin(w) * s, .35 + rnd() * .25, Math.cos(w) * s, [.72, .90, 1], .013 + rnd() * .009, .85, T, 2); } }
const free = a => { a.plot = null; a.next = 0; think(a); };
function begin(a, j) {
  const f = fieldOf(j.p); if (!f) return rest(a, 1); a.plot = j.p.uid; const o = f.o, e = beside({ x: o.x, z: o.z, w: 1.92, d: 1.92 }, a, .30), go2 = fn => { if (e) go(a, e[0], e[1], () => { face(a, o.x, o.z); fn(); }); else { const c = safe(o.x, o.z); go(a, c[0], c[1], fn); } };
  if (j.k === 'reap') { a.next = 0; go2(() => reap(a, j.p, f)); } else if (j.k === 'sow') { a.next = PU.HOE; go2(() => till(a, j.p, f)); } else { a.next = PU.CAN; go2(() => water(a, j.p)); }
}
function reap(a, p, f) { act(a, 'reap', i => { if (i) { snd(a, 'pick'); return; } const r = PU.run(a.who, { p, k: 'reap' }); if (!r) return; a.got = 1; F.scene.fly(f, r.cropId, r.qty, .08, a.back); a.fillTo = Math.min(1, a.fillTo + .10 + r.qty * .05); snd(a, 'open'); }, () => { const g = a.got; a.got = 0; if (g && PU.task(p) === 'sow') till(a, p, f); else free(a); }); }
// 順著田壟走：從近的那頭進去，三處各刨兩下，再撒著種子走回來
function till(a, p, f) {
  if (PU.task(p) !== 'sow') return free(a); a.next = PU.HOE; const o = f.o, ax = o.r & 1 ? [1, 0] : [0, 1], d = (a.x - o.x) * ax[0] + (a.z - o.z) * ax[1] <= 0 ? 1 : -1, at = s => [o.x + ax[0] * s * d, o.z + ax[1] * s * d], S1 = [-.86, -.36, .14], S2 = [.52, -.12]; let i = 0; const top = .085;
  const plant = () => { a.next = 0; const q = at(S2[i]); hop(a, [q], () => { face(a, ...at(S2[i] - 1)); act(a, 'sow', n => { seeds(a); if (i === 1 && n === 1) { a.sown = PU.run(a.who, { p, k: 'sow' }); if (a.sown && F.scene.soil) F.scene.soil(f); snd(a, 'put'); } }, () => { if (++i < 2) return plant(); const ok = a.sown; a.sown = null; a.next = ok ? PU.CAN : 0; const q = beside({ x: o.x, z: o.z, w: 1.92, d: 1.92 }, a, .30); if (!ok || !q) return hop(a, [q || at(-1.3)], () => free(a)); hop(a, [q], () => { face(a, o.x, o.z); if (PU.task(p) === 'water') water(a, p); else free(a); }); }); }, top); };
  const dig = () => { const q = at(S1[i]); hop(a, [q], () => { face(a, ...at(S1[i] + 1)); act(a, 'till', () => clods(a), () => { if (++i < 3) return dig(); i = 0; plant(); }); }, top); }; dig();
}
function water(a, p) { act(a, 'water', () => { PU.run(a.who, { p, k: 'water' }); snd(a, 'store'); }, () => free(a)); }
function unload(a) {
  const o = H.find('store_farm').find(q => !q.held), e = o && beside(o, a, .32); if (!e) { a.fillTo = 0; return false; }
  a.next = 0; go(a, e[0], e[1], () => { face(a, o.x, o.z); act(a, 'tip', () => { a.fillTo = 0; snd(a, 'put'); const O = IN.O, b = a.back(); for (let i = 0; i < 16 * few(); i++) mote(O[0] + b[0], O[1] + b[1] + .1, O[2] + b[2], (o.x - b[0]) * 1.5 + (rnd() - .5) * .5, .9 + rnd() * .6, (o.z - b[2]) * 1.5 + (rnd() - .5) * .5, i % 2 ? [1, .80, .36] : [.56, .80, .34], .020 + rnd() * .014, 1, .55 + rnd() * .15, 0, 4); }, () => { if (rnd() < .5) act(a, 'happy', null, () => think(a)); else think(a); }); }); return true;
}
function toSeat(a) { const d = desk(), i = a.who % PU.SEAT.length; if (!d || LIST.some(q => q !== a && q.who % PU.SEAT.length === i && q.seat)) return false; const e = loc(d, PU.OUT[i]), s = loc(d, PU.SEAT[i]); if (!IN.reachable(e[0], e[1])) return false; a.next = 0; go(a, e[0], e[1], () => { hop(a, [s], () => { a.seat = 1; a.face = d.r * PI / 2; a.st = 'seat'; a.rt = 1; a.set(night() ? 'sleep' : 'sit'); }, PU.SEATY); }); return true; }
function think(a) {      // 一件事做完，看下一件
  a.plot = null; a.face = null; const j = PU.job(a.who, a.x, a.z, u => LIST.some(q => q !== a && q.plot === u)); if (a.fillTo > .92 || a.fillTo > .05 && (!j || j.k !== 'reap' && rnd() < .25)) if (unload(a)) return; if (j) { a.idle = 0; return begin(a, j); }
  a.idle = (a.idle || 0) + 1; if (a.idle < 2 && !night()) { act(a, 'look', null, () => think(a)); return; } if (toSeat(a)) return; rest(a, 4, night() ? 'idle' : 'idle');
}
function rise(a) { const d = desk(), i = a.who % PU.SEAT.length, e = d ? loc(d, PU.OUT[i]) : [a.x, a.z]; a.seat = 0; hop(a, [e], () => think(a)); }

function tick(a, dt) {
  if (a.hid > 0 && (a.hid -= dt) <= 0) a.o.hide = false;
  if (a.st === 'go' || a.st === 'hop') walk(a, dt); else { if (a.face != null) { const q = wrap(a.face - a.yaw); a.yaw += clamp(q, -dt * 5, dt * 5); if (Math.abs(q) < .02) a.face = null; } a.rt -= dt;
    if (a.st === 'seat') { if (a.rt <= 0 && !a.busy) { a.rt = 1; if (a.pt) { a.pt = 0; } const n = night() ? 'sleep' : 'sit'; if (PU.job(a.who, a.x, a.z)) rise(a); else if (a.act !== n) a.set(n); } } else if (a.st === 'rest' && a.rt <= 0) think(a); }
  if (a.act === 'water' && a.t > .45 && a.t < 2.05) drops(a, dt);
  // 高度：平地、田裡墊高一點、座墩
  const seat = a.seat || a.st === 'hop' && a.hy === PU.SEATY && a.pre && a.pre.length, h = IN.heightAt(a.x, a.z) + (a.seat ? PU.SEATY : seat ? .10 : 0), fd = a.plot && !seat ? fieldOf({ uid: a.plot }) : null, y = fd && Math.max(Math.abs(fd.o.x - a.x), Math.abs(fd.o.z - a.z)) < .95 ? fd.o.y + .085 : h; a.y += (y - a.y) * Math.min(1, dt * 10);
  // 主人走近就抬頭看一眼
  const m = me(), d = hyp(m[0] - a.x, m[1] - a.z), g = d < 3.2 && d > .3 && /^(idle|sit|walk)$/.test(a.act) ? wrap(Math.atan2(m[0] - a.x, m[1] - a.z) - a.yaw) : 0; a.gaze = Math.abs(g) < 1.5 ? clamp(g, -.85, .85) : 0;
  a.tick(dt); if (a.it) { const w = IN.toWorld(a.x, a.z), f = a.it.it; f.x = w[0]; f.y = IN.O[1] + a.y; f.z = w[1]; }
}
function pat(a) {
  const m = me(); P.yaw = Math.atan2(IN.toWorld(a.x, a.z)[0] - P.x, IN.toWorld(a.x, a.z)[1] - P.z); P.vx = P.vz = 0; try { XX.playClip('gather', 1, { hold: .2 }); } catch (e) { /* hero */ } try { HERO.expr.smile = 1.8; } catch (e) { /* face */ } try { H.place.snd('step'); } catch (e) { /* audio */ }
  say(PU.NAMES[a.who] + '：' + pick(PU.LINES[a.k])); const O = IN.O; for (let i = 0; i < 8 * few(); i++) mote(O[0] + a.x + (rnd() - .5) * .3, O[1] + a.y + 1.0, O[2] + a.z + (rnd() - .5) * .3, (rnd() - .5) * .2, .3 + rnd() * .3, (rnd() - .5) * .2, a.k ? [1, .74, .36] : [.60, 1, .62], .015 + rnd() * .012, .9, 1 + rnd() * .4, 0, 0);
  if (a.st === 'rest' || a.st === 'seat') { if (!a.seat) a.face = Math.atan2(m[0] - a.x, m[1] - a.z); a.set(a.seat ? 'pat' : pick(['pat', 'happy', 'wave'])); if (a.seat) { a.set('sit'); a.gaze = 0; } a.rt = 2.6; }
}
function spawn(i) {
  const a = PU.body(i); if (!a) return; const d = desk(), k = i % PU.SEAT.length; if (d && i < PU.SEAT.length) { const s = loc(d, PU.SEAT[k]); a.x = s[0]; a.z = s[1]; a.y = IN.heightAt(s[0], s[1]) + PU.SEATY; a.yaw = d.r * PI / 2; a.seat = 1; a.st = 'seat'; a.rt = 1.2 + i * .9; a.set(night() ? 'sleep' : 'sit'); } else { const s = safe(IN.room.size[0] / 2 + i, IN.room.size[1] * .6); a.x = s[0]; a.z = s[1]; a.y = IN.heightAt(a.x, a.z); a.st = 'rest'; a.rt = 1; }
  const w = IN.toWorld(a.x, a.z); void w; a.it = IN.interact({ id: 'puppet_' + i, x: a.x, z: a.z, r: 1.35, prio: -3.2, label: () => '拍拍' + PU.NAMES[i], off: () => a.o.hide || H.place.on || !!a.seat, fn: () => pat(a) }); LIST.push(a); a.tick(0); return a;
}
const drop = a => { if (a.it) a.it(); a.dispose(); const i = LIST.indexOf(a); if (i >= 0) LIST.splice(i, 1); };
PU.reset = function () { while (LIST.length) drop(LIST[0]); if (!H.isHome()) return; const n = desk() ? PU.n() : 0; for (let i = 0; i < n; i++) spawn(i); ver = IN.grid.ver; };
let hello = 0; XX.on('interiorEnter', () => { PU.reset(); hello = 1.4; });
const sync = () => { if (H.isHome() && !H.facPlaying && LIST.length !== (desk() ? PU.n() : 0)) { PU.reset(); for (const a of LIST) { puff(a, 26); a.set('sit'); } } };
XX.on('homeChanged', sync); XX.on('homePlace', on => { if (!on) sync(); });
IN._on.push({
  tick(dt) {
    if (!H.isHome()) { if (LIST.length) PU.reset(); return; } dt = Math.min(dt, .1); pathN = 0; if (H.place.on) { for (const a of LIST) { if (a.seat && desk()) { const d = desk(), s = loc(d, PU.SEAT[a.who % PU.SEAT.length]); a.x = s[0]; a.z = s[1]; a.yaw = d.r * PI / 2; } if (a.act === 'walk') a.v = 0; a.tick(a.seat ? dt : 0); } return; }
    if ((sT2 -= dt) < 0) { sT2 = 1; sync(); }
    if (hello > 0 && (hello -= dt) <= 0 && !night()) { const a = LIST.find(q => q.st === 'seat'); if (a && !PU.job(a.who, a.x, a.z)) a.gaze = .3; }
    if (IN.grid.ver !== ver) { ver = IN.grid.ver; for (const a of LIST) { a.path = null; if (a.seat) { const d = desk(), s = d && loc(d, PU.SEAT[a.who % PU.SEAT.length]); if (!s) warp(a, a.x, a.z); else { a.x = s[0]; a.z = s[1]; a.yaw = d.r * PI / 2; } } else if (a.st !== 'hop' && a.st !== 'act' && !IN.reachable(a.x, a.z)) warp(a, a.x, a.z); } }
    for (let i = LIST.length - 1; i >= 0; i--) { const a = LIST[i]; try { tick(a, dt); } catch (e) { XX.logErr('puppet:home', e); a.st = 'rest'; a.rt = 3; a.pre = a.path = a.want = a.plot = null; } }
  }, close() { while (LIST.length) drop(LIST[0]); }
}); let sT2 = 0;
})();
