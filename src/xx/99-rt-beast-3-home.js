// 99-rt-beast-3-home.js — 靈獸的日子（三）：家裡的走動。散步、玩耍、上工、吃飯、回鋪位睡覺、陪主人打坐、進門時迎上來；給摸。
//   找路用院子的格子（IN.path）；每秒檢查有沒有真的在走，走不動就換路，再不行就退回最近的空地，所以不會卡在牆裡。
//   同時出來的隻數看畫質（低 3、中 5、高 8）；其餘的在山坡上玩，回來就輪替。XX.home.beast：acts、body()、petAct(a)、LINES
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, B = H && H.beast; if (!B || !B.pen) return;
const P = S.player, PL = XX.player, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, say = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } }, wrap = a => a - TAU * Math.round(a / TAU), pick = L => L[rnd() * L.length | 0];

// ---- 身體：XX.beasts；那一種還沒有身體時借別種的先用 ---------------------------------------------------------------------------------------------------------------
const NUL = { x: 0, y: 0, z: 0, yaw: 0, mood: .5, sleepy: 0, h: .5, r: .2, action: 'idle', busy: false, ready: false, set(a) { this.action = a; return this; }, tick() { return this; }, look() { return this; }, setStage() { return this; }, dispose() {}, head() { return { x: this.x, y: this.y + this.h, z: this.z }; }, hand() { return this.head(); } };
const kindOf = k => { const X = XX.beasts, L = X && X.kinds || []; return !L.length ? null : L.includes(k) ? k : L[B.IDS.indexOf(k) % L.length]; };
B.info = k => { const q = kindOf(k); return Object.assign({ r: .25, h: .5, len: .6, walk: .8, run: 2.6, fly: false }, q && XX.beasts.info(q)); };
B.body = function (b, x, y, z, yaw, big) { const k = kindOf(b.k); let o = null; if (k) try { o = XX.beasts.create(k, B.stage(b), { x, y, z, yaw, seed: b.u * 1.7 + 1, look: b.look, scale: big ? 1.25 : 1 }); } catch (e) { XX.logErr('beast:body', e); } if (!o) o = Object.assign(Object.create(NUL), { x, y, z, yaw }); return o; };
B.want = b => { const k = kindOf(b.k); if (k) try { XX.beasts.want(k, B.stage(b)); } catch (e) { /* 晚點再做 */ } };

// ---- 小光點 ---------------------------------------------------------------------------------------------------------------------------------------------------------------
const few = () => qName === 'low' ? .4 : 1, mote = B.mote = (x, y, z, vx, vy, vz, c, s, a, l, g) => { if (parts.length > 1300) return; spawnPart(x, y, z, vx, vy, vz, c, s, a, l, 0); const p = parts[parts.length - 1]; if (p) p.g = g || 0; };
const EC = { 木: [.62, 1, .52], 水: [.45, .82, 1], 土: [1, .84, .48], 火: [1, .60, .32], 金: [1, .93, .70], 水雷: [.52, .74, 1], 雷金: [.82, .66, 1] };
B.shine = function (o, c, n, big) { for (let i = 0; i < n * few(); i++) { const a = rnd() * TAU, r = o.r * (1 + rnd() * .6), s = big ? 1 : .4; mote(o.x + Math.cos(a) * r, o.y + rnd() * o.h, o.z + Math.sin(a) * r, Math.cos(a) * .5 * s, .5 + rnd() * 1.1 * s, Math.sin(a) * .5 * s, c, .016 + rnd() * .022, .95, .8 + rnd() * .9, 0); } };
const float = (o, t, c) => { try { XX.ui.floatText(o.x, o.y + o.h + .35, o.z, t, c || '#ffe2a0', .9); } catch (e) { /* hud */ } };

// ---- 摸牠時的反應 ---------------------------------------------------------------------------------------------------------------------------------------------------------
B.LINES = {
  beast_cloud_hare: ['把耳朵貼在你手心裡，耳朵尖是涼的。', '往你袖子裡鑽了半個身子，忘了後半個。', '輕輕磨著牙，那是牠最高興的聲音。'], beast_dew_frog: ['「咕。」牠背上的露水晃了一下，一滴也沒掉。', '閉上一隻眼睛，另一隻還看著你。', '你的手指沾了一點水，涼得像清晨。'], beast_loam_pig: ['往旁邊一倒，把肚皮翻給你。', '哼哼兩聲，拿鼻子頂你的手，還要。', '抖了抖，你也沾了一身的土。'],
  beast_coal_tanuki: ['瞇著眼睛，尾巴尖亮了一下。', '假裝沒在等你摸，頭卻低了下來。', '身上有烤芋頭的味道。'], beast_bronze_duck: ['「呱！」牠挺起胸，讓你摸得端正一點。', '在你手背上啄了一下，叮的一聲。', '繞著你走了一圈，像在點收。'], beast_bell_deer: ['角上的鈴，輕輕響了一聲。', '把額頭抵在你掌心，很久沒有動。', '呼出來的氣有青草的香。'],
  beast_cloud_crane: ['低下長長的脖子，把頭擱在你肩上。', '從翅膀底下銜出一片羽毛，放在你手裡。', '單腳站著，讓你摸完才換腳。'], beast_wick_moth: ['落在你指尖上，燭火暖暖的。', '翅膀一開一合，照亮了你的掌紋。', '輕得像一句沒說出口的話。'], beast_qingluan: ['昂著頭，假裝不在意，羽毛卻全蓬開了。', '學了一聲鳳鳴，破音了。'],
  beast_rock_ape: ['小心翼翼，伸出一根手指碰碰你。', '咧開嘴笑，遞給你一塊牠覺得好看的石頭。'], beast_flame_fox: ['尾巴繞住你的手腕，不燙，很暖。', '哼了一聲，又靠近了半步。'], beast_jade_turtle: ['慢慢地，慢慢地，把頭伸了過來。', '背上的水紋一圈一圈盪開。'], beast_tide_jiao: ['在你手臂上繞了一圈，像一道潮。', '鼻尖點了一下你的掌心，濕濕的。'], beast_thunder_qilin: ['「啾！」一個小小的雷，把牠自己嚇了一跳。', '鬃毛劈啪作響，你的頭髮也豎起來了。']
};
B.petBody = function (b, o, own) {
  const r = B.pet(b.u); if (!r) return; const h = o.hand ? o.hand() : null; P.yaw = Math.atan2(o.x - P.x, o.z - P.z); P.vx = P.vz = 0; o.set('pet', { at: { x: P.x, y: P.y + .7, z: P.z }, on: n => { if (n === 'end' && r.up) o.set('happy'); } }); try { HERO.expr.smile = 1.8; } catch (e) { /* face */ } H.place.snd('step');
  const c = h || o.head(); for (let i = 0; i < 9 * few(); i++) mote(c.x + (rnd() - .5) * .25, c.y + .05, c.z + (rnd() - .5) * .25, (rnd() - .5) * .22, .35 + rnd() * .35, (rnd() - .5) * .22, [1, .62, .66], .015 + rnd() * .014, .9, 1 + rnd() * .5, 0); say(b.n + '：' + pick(B.LINES[b.k] || ['很高興。'])); if (r.up) float(o, '心情 +8', '#ffc9c4'); void own;
};

// ---- 地方 ------------------------------------------------------------------------------------------------------------------------------------------------------------------
const loc = (o, x, z) => { const a = o.r * PI / 2, c = Math.cos(a), s = Math.sin(a); return [o.x + x * c + z * s, o.z - x * s + z * c]; }, pen = () => H.find('pen_home').find(o => !o.held && !o.gone) || null, BEDY = [[0, 0], [.05, .02], [.17, .03], [.24, .10], [.24, .10]];
const okAt = (x, z) => IN.reachable(x, z) && IN.reachable(x + .22, z) && IN.reachable(x - .22, z) && IN.reachable(x, z + .22) && IN.reachable(x, z - .22);
const crowd = (x, z, me) => B.acts.some(a => a !== me && a.bed == null && hyp((a.goal ? a.goal[0] : a.x) - x, (a.goal ? a.goal[1] : a.z) - z) < .95) || !!H.live && H.live.taken(x, z, me, .4);
function beside(o, me, gap) { const R = Math.max(o.w || 1, o.d || 1) / 2 + (gap || .35), a0 = rnd() * TAU; for (const g of [0, .3, .7]) for (let i = 0; i < 14; i++) { const a = a0 + i / 14 * TAU, x = o.x + Math.cos(a) * (R + g), z = o.z + Math.sin(a) * (R + g); if (okAt(x, z) && !crowd(x, z, me)) return [x, z]; } return null; }
function roam(me, cx, cz, r) { for (let i = 0; i < 26; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (okAt(x, z) && !crowd(x, z, me)) return [x, z]; } return null; }
function safe(x, z) { if (IN.reachable(x, z)) return [x, z]; for (let r = .5; r < 14; r += .5) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (IN.reachable(X, Z)) return [X, Z]; } const d = IN.room.doors[0] || IN.room.spawn; return [d.x, d.z]; }
const me2 = () => IN.toRoom(P.x, P.z), night = () => !!(XX.day && XX.day.isNight());

// ---- 一隻 ------------------------------------------------------------------------------------------------------------------------------------------------------------------
const ACT = B.acts = []; let pathN = 0, ver = -1, busy = 0;
const isComp = a => B.data().c === a.b.u;
function put(a) { const w = IN.toWorld(a.x, a.z), o = a.o; o.x = w[0]; o.z = w[1]; o.y = IN.O[1] + a.y; o.yaw = a.yaw; if (a.it) { const f = a.it.it; f.x = o.x; f.y = o.y; f.z = o.z; f.r = 1.15 + o.r; } }
function go(a, x, z, then, run) { if (a.bed != null) leave(a); a.want = [x, z, then || null, run ? 1 : 0]; a.goal = [x, z]; a.path = null; a.fail = 0; a.o.set('idle'); a.st = 'go'; }
// 從鋪位出來：先走到門口，再走格子
function leave(a) { const p = pen(), s = a.bed; a.bed = null; if (!p) return; const i = loc(p, ...B.pen.in), o = loc(p, ...B.pen.out); a.pre = s === 'in' ? [o] : [i, o]; }
function toBed(a, n) { const p = pen(); if (!p) return false; const o = loc(p, ...B.pen.out); if (!IN.reachable(o[0], o[1])) return false; go(a, o[0], o[1], () => { const q = B.pen.beds[n], lv = clamp(H.level('pen'), 1, 4), c = loc(p, q[0], q[1]); a.pre = [loc(p, ...B.pen.in), c]; a.bed = n; a.penY = BEDY[lv][n < 3 ? 0 : 1]; a.st = 'in'; a.bedYaw = q[3] + p.r * PI / 2; a.after = () => { a.o.set(night() ? 'sleep' : 'sit'); a.st = 'bed'; a.t = 40 + rnd() * 60; }; }); return true; }
const bedOf = a => { const n = pen() ? B.pen.beds.length : 0; for (let i = 0; i < n; i++) if (!ACT.some(q => q !== a && (q.bed === i || q.resv === i))) return i; return -1; };
function rest(a, act, t) { a.st = 'rest'; a.o.set(act || 'idle'); a.t = t || 3 + rnd() * 6; }
const toward = (a, x, z) => { a.face = Math.atan2(x - a.x, z - a.z); };

// 上工的地方：田邊、灶前、丹爐、坐臺、山石……
const cropsAt = () => XX.farm ? XX.farm.plots.filter(p => p.home && XX.farm.cropOf(p)) : [];
function work(a) {
  const j = B.JOB[B.jobOf(a.b)].job || B.jobOf(a.b), W = (o, tend, sec) => { const s = beside(o, a, .22); if (!s) return false; go(a, s[0], s[1], () => { toward(a, o.x, o.z); const w = IN.toWorld(o.x, o.z); a.st = 'work'; a.t = sec || 7 + rnd() * 6; a.o.set('work', { at: { x: w[0], y: IN.O[1] + (o.y || 0) + .1, z: w[1] }, on: n => { if (n === 'hit' && tend && !a.done) { a.done = 1; setTimeout(() => { if (a.dead) return; try { tend(); } catch (e) { XX.logErr('beast:tend', e); } }, 420); a.t = Math.min(a.t, 2.6); } } }); a.done = 0; a.tend = tend; }); return true; };
  if (j === 'water' || j === 'fert') { const L = B.todo(j).filter(p => !ACT.some(q => q !== a && q.plot === p.id)); if (L.length) { L.sort((p, q) => hyp(p.x - a.x, p.z - a.z) - hyp(q.x - a.x, q.z - a.z)); const p = L[0]; a.plot = p.id; return W({ x: p.x, z: p.z, w: 2, d: 2 }, () => { B.tend(j, p); a.plot = null; }, 5); } a.plot = null; if (rnd() < .6) return false; }
  if (/^(water|fert|weed|peck|lamp|canal)$/.test(j)) { const L = cropsAt(), p = L.length ? pick(L) : pick(XX.farm ? XX.farm.plots.filter(q => q.home) : []); if (j === 'canal' && rnd() < .5) { const w = H.find('well_farm')[0]; if (w) return W(w); } return p ? W({ x: p.x, z: p.z, w: 2, d: 2 }) : false; }
  const T = { cook: ['stove_farm'], dan: ['pill_home'], calm: ['calm_home', 'cushion_sage'], send: ['store_farm'], ore: ['rock_a', 'rock_b'], herb: ['plum', 'trays', 'flower_0', 'flower_1', 'flower_2'] }[j] || [], L = T.flatMap(id => H.find(id)).filter(o => !o.held); if (L.length) return W(pick(L), null, 9 + rnd() * 8); const q = roam(a, a.x, a.z, 6); if (!q) return false; go(a, q[0], q[1], () => { a.st = 'work'; a.t = 7; a.o.set('work'); }); return true;
}
function think(a) {      // 一件事做完，想想下一件
  const me = me2(), d = hyp(me[0] - a.x, me[1] - a.z), n = night(), b = a.b, c = isComp(a); a.o.mood = B.mood(b) / 100; a.o.sleepy = n ? .6 : 0; a.face = null; a.done = 0; a.tend = null;
  if (PL.meditating && (c || a.o.mood > .72) && d < 12) { const s = d < 2.2 && a.bed == null ? [a.x, a.z] : roam(a, me[0], me[1], 1.8); if (s) return go(a, s[0], s[1], () => { toward(a, ...me2()); rest(a, n ? 'sleepy' : 'sit', 5); a.sitBy = 1; }); }
  if (c && !(n && d > 9)) { if (d > 3.2) { const s = roam(a, me[0], me[1], 1.9); if (s) return go(a, s[0], s[1], () => rest(a, 'idle', 2 + rnd() * 2), d > 6); } const u = rnd(); if (u < .16) return rest(a, 'play', 5); if (u < .4) return rest(a, 'sit', 4 + rnd() * 5); if (u < .55) { const s = roam(a, me[0], me[1], 3); if (s) return go(a, s[0], s[1], () => rest(a)); } toward(a, ...me); return rest(a, 'idle', 2 + rnd() * 3); }
  const lamp = b.w && B.jobOf(b) === 'lamp'; if (n && !lamp) { if (a.bed != null) { a.o.set('sleep'); a.t = 60; return; } const i = bedOf(a); a.resv = i; if (i >= 0 && toBed(a, i)) return; if (a.st === 'sleep') { a.t = 40; return; } const h = H.find('stove_farm')[0] || H.find('bed_farm')[0], s = !pen() && h && beside(h, a, .4) || roam(a, a.x, a.z, 5) || [a.x, a.z]; return go(a, s[0], s[1], () => { a.st = 'sleep'; a.o.set('sleep'); a.t = 60; }); }
  a.resv = -1; if (b.w && rnd() < (lamp && !n ? .25 : .72) && work(a)) return;
  const u = rnd(), p = pen(); if (p && u < .10) { const o = loc(p, ...B.pen.out); if (IN.reachable(o[0], o[1])) return go(a, o[0], o[1], () => { const lv = clamp(H.level('pen'), 1, 4); a.bed = 'in'; a.penY = BEDY[lv][1]; a.pre = [loc(p, ...B.pen.in), loc(p, ...B.pen.stand)]; a.st = 'in'; const t = loc(p, ...B.pen.trough), w = IN.toWorld(t[0], t[1]); a.bedYaw = Math.atan2(t[0] - a.pre[1][0], t[1] - a.pre[1][1]); a.after = () => { a.o.set('eat', { at: { x: w[0], y: IN.O[1] + .2, z: w[1] } }); a.st = 'bed'; a.t = 5; }; }); }
  if (p && u < .20) { const i = bedOf(a); if (i >= 0 && toBed(a, i)) return; } if (u < .32) return rest(a, 'play', 5); if (u < .46) return rest(a, 'sit', 7 + rnd() * 9);
  const s = u < .60 && d < 14 ? roam(a, me[0], me[1], 3.2) : roam(a, p ? p.x : IN.room.size[0] / 2, p ? p.z : IN.room.size[1] * .6, IN.room.size[0] * .42); if (s) go(a, s[0], s[1], () => { if (rnd() < .5) toward(a, ...me2()); rest(a); }); else rest(a);
}
function step(a, tx, tz, v, dt) { const dx = tx - a.x, dz = tz - a.z, l = hyp(dx, dz), s = v * dt; if (l > .02) { const w = Math.atan2(dx, dz), q = wrap(w - a.yaw); a.yaw += clamp(q, -dt * 6.5, dt * 6.5); if (Math.abs(q) > 1.5 && l > .3) return false; } if (l <= s) { a.x = tx; a.z = tz; return true; } a.x += dx / l * s; a.z += dz / l * s; return false; }
function warp(a, x, z) { const s = safe(x, z); a.x = s[0]; a.z = s[1]; a.y = IN.heightAt(a.x, a.z); a.bed = null; a.pre = null; a.path = null; a.want = null; a.goal = null; a.o.hide = true; a.hid = .25; rest(a, 'idle', 1.5); }
function walk(a, dt) {
  const I = a.I, sc = clamp(a.o.h / Math.max(.2, I.h), .5, 1.2), run = a.want && a.want[3], v = (run ? I.run : I.walk) * (.55 + .45 * sc);
  if (a.pre && a.pre.length) { if (step(a, a.pre[0][0], a.pre[0][1], v, dt)) { a.pre.shift(); if (!a.pre.length) { a.pre = null; if (a.st === 'in') { a.face = a.bedYaw; const f = a.after; a.after = null; if (f) f(); } } } return; }
  const w = a.want; if (!w) return; if (!a.path) { if (pathN > 0) return; pathN++; a.path = IN.path(a.x, a.z, w[0], w[1]); a.i = 1; a.chk = [a.x, a.z, 0]; if (!a.path) { if (++a.fail > 1) return warp(a, a.x, a.z); a.want = null; a.goal = null; return rest(a, 'idle', 1); } }
  const g = a.path[a.i]; if (!g) { a.want = null; a.goal = null; a.path = null; if (w[2]) w[2](); else rest(a); return; }
  // 主人擋在前面：等一下，等久了就從旁邊過
  const m = me2(), pd = hyp(m[0] - a.x, m[1] - a.z), fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), ah = (m[0] - a.x) * fx + (m[1] - a.z) * fz; if (pd < .62 + a.o.r && ah > 0 && (a.wait = (a.wait || 0) + dt) < 1.1) return; if (pd > 1.2) a.wait = 0;
  if (step(a, g[0], g[1], v, dt)) a.i++; a.chk[2] += dt; if (a.chk[2] > 1.4) { if (hyp(a.x - a.chk[0], a.z - a.chk[1]) < .12 && !(a.wait > 0)) { a.path = null; if (++a.fail > 2) return warp(a, a.x, a.z); } a.chk = [a.x, a.z, 0]; }
}
function tick(a, dt) {
  if (a.hid > 0 && (a.hid -= dt) <= 0) a.o.hide = false; if (a.st === 'go' || a.st === 'in') walk(a, dt); else { if (a.face != null) { const q = wrap(a.face - a.yaw); a.yaw += clamp(q, -dt * 4, dt * 4); if (Math.abs(q) < .03) a.face = null; } a.t -= dt; if (isComp(a) && a.st === 'rest' && !a.o.busy && a.t > .8) { const m = me2(); if (hyp(m[0] - a.x, m[1] - a.z) > 4.2) a.t = .3; } if (a.sitBy && !PL.meditating) { a.sitBy = 0; a.t = Math.min(a.t, 1); a.o.set('happy'); } if (a.t <= 0 && !a.o.busy) think(a); }
  const h = a.bed != null || a.st === 'in' ? Math.max(a.penY || 0, 0) : IN.heightAt(a.x, a.z), pi = a.pre && a.st !== 'in' ? 0 : h; a.y += ((a.pre && a.st === 'in' && a.pre.length > 1 ? 0 : pi) - a.y) * Math.min(1, dt * 9); put(a);
}
function spawn(b, x, z, yaw) {
  const w = IN.toWorld(x, z), a = { b, x, z, y: IN.heightAt(x, z), yaw: yaw || 0, st: 'rest', t: rnd() * 2, resv: -1, bed: null, I: B.info(b.k), lvS: B.stage(b), o: null }; a.o = B.body(b, w[0], IN.O[1] + a.y, w[1], a.yaw); a.o.mood = B.mood(b) / 100;
  a.it = IN.interact({ id: 'beast_' + b.u, x, z, r: 1.3, prio: -3, label: () => '摸摸' + b.n, off: () => a.o.hide || H.place.on || a.st === 'in' && a.bed == null, fn: () => { if (a.path || a.pre && a.st !== 'in') { a.want = null; a.goal = null; a.path = null; } if (!a.pre) { if (a.bed == null) rest(a, 'idle', 5); toward(a, ...me2()); } B.petBody(b, a.o); a.t = Math.max(a.t, 5.5); } }); ACT.push(a); return a;
}
const drop = a => { a.dead = 1; try { a.o.dispose(); } catch (e) { /* 已經不在 */ } if (a.it) a.it(); const i = ACT.indexOf(a); if (i >= 0) ACT.splice(i, 1); };
const LIMIT = () => qName === 'low' ? 3 : qName === 'med' ? 5 : 8;
function cast() { const c = B.comp, L = B.list.filter(b => b.h || b === c), d = XX.day ? XX.day.n | 0 : 0; return L.sort((a, b) => (b === c) - (a === c) || b.w - a.w || ((a.u * 7 + d) % 11) - ((b.u * 7 + d) % 11)).slice(0, LIMIT()); }
function place(b, i) {      // 剛進門：夜裡在鋪位，白天在院子裡；隨行的跟著主人進來
  const p = pen(), m = me2(), c = B.comp === b; if (c) { const q = safe(m[0] - Math.sin(P.yaw) * .9 + .5, m[1] - Math.cos(P.yaw) * .9); return spawn(b, q[0], q[1], P.yaw); } if (night() && p && i < B.pen.beds.length && !(b.w && B.jobOf(b) === 'lamp')) { const q = B.pen.beds[i], s = loc(p, q[0], q[1]), a = spawn(b, s[0], s[1], q[3] + p.r * PI / 2); a.bed = i; a.penY = BEDY[clamp(H.level('pen'), 1, 4)][i < 3 ? 0 : 1]; a.y = a.penY; a.o.set('sleep'); a.st = 'bed'; a.t = 30 + rnd() * 40; return a; }
  const o = p || H.find('stove_farm')[0], q = roam(null, p ? p.x : IN.room.size[0] / 2, p ? p.z : IN.room.size[1] * .6, 7) || safe(o ? o.x : 4, o ? o.z : 8); return spawn(b, q[0], q[1], rnd() * TAU);
}
B.reset = function () { while (ACT.length) drop(ACT[0]); if (!H.isHome()) return; cast().forEach(place); ver = IN.grid.ver; };
// 迎門：心情最好的那隻跑過來
function greet() { if (night()) return; const m = me2(), c = B.comp, L = ACT.filter(a => a.b !== c).sort((a, b) => b.b.m - a.b.m); for (const a of L.slice(0, L.length > 2 ? 2 : 1)) { const s = roam(a, m[0], m[1], 1.7); if (s) go(a, s[0], s[1], () => { toward(a, ...me2()); a.o.set('happy'); a.st = 'rest'; a.t = 4; }, 1); } }
let greetT = 0, castQ = '';
XX.on('interiorEnter', () => { if (!H.isHome()) return; for (const b of cast()) B.want(b); B.dayTick(); B.reset(); greetT = 1.2; setTimeout(() => { if (H.isHome()) B.tell(); }, 2600); });
IN._on.push({
  tick(dt) {
    if (!H.isHome()) { if (ACT.length) B.reset(); return; } dt = Math.min(dt, .1); pathN = 0;
    if (H.place.on) { for (const a of ACT) { put(a); a.o.tick(dt); } return; } if (qn !== qName) { if (qn) XX.emit('beastChange'); qn = qName; } if (greetT > 0 && (greetT -= dt) <= 0) greet();
    if (IN.grid.ver !== ver) { ver = IN.grid.ver; for (const a of ACT) { a.path = null; if (a.bed != null || a.st === 'in' || a.pre) { const p = pen(); if (!p || a.bed != null && hyp(p.x - a.x, p.z - a.z) > 2.6) warp(a, a.x, a.z); } else if (!IN.reachable(a.x, a.z)) warp(a, a.x, a.z); } }
    for (let i = ACT.length - 1; i >= 0; i--) { const a = ACT[i]; try { tick(a, dt); a.o.tick(dt); } catch (e) { XX.logErr('beast:home', e); a.st = 'rest'; a.t = 3; a.pre = a.path = null; } }
  }, close() { if (H.isHome()) try { B.finish(); } catch (e) { XX.logErr('beast:finish', e); } while (ACT.length) drop(ACT[0]); }
});
// 名單變了（新來的、寄養、換隨行）：只動有變的那幾隻
XX.on('beastChange', () => { if (!H.isHome() || busy) return; busy = 1; try { const L = cast(), q = L.map(b => b.u).join(); if (q !== castQ) { castQ = q; for (const a of ACT.slice()) if (!L.includes(a.b)) drop(a); L.forEach((b, i) => { if (!ACT.some(a => a.b === b)) { const a = place(b, i); B.shine(a.o, EC[B.KIND[b.k].el], 26, 1); } }); } for (const a of ACT) if (!B.list.includes(a.b)) { const n = B.get(a.b.u); if (n) a.b = n; } } finally { busy = 0; } });
let qn = '';
B.actOf = u => ACT.find(a => a.b.u === u) || null;
XX.on('beastFed', b => { const a = B.actOf(b.u); if (!a) return; if (a.bed == null && a.st !== 'in') { a.want = a.path = a.pre = a.goal = null; rest(a, 'idle', 6); } const w = IN.toWorld(a.x + Math.sin(a.yaw) * (.25 + a.o.r), a.z + Math.cos(a.yaw) * (.25 + a.o.r)); a.o.set('eat', { at: { x: w[0], y: a.o.y, z: w[1] }, on: n => { if (n === 'end') a.o.set('happy'); } }); });
// 長大：等面板關了，在眼前演
const GROW = []; XX.on('beastLevel', (b, l0, s) => { GROW.push([b, l0, s]); });
B.colOf = b => EC[B.KIND[b.k].el] || [1, .9, .6];
XX.reg('tick', function beastGrow(dt) { if (!GROW.length || XX.state !== 'play') return; const [b, , s] = GROW[0]; const a = B.actOf(b.u), o = a ? a.o : B.out && B.out.b === b ? B.out.o : null; GROW.shift(); if (o) { B.shine(o, B.colOf(b), s ? 90 : 34, 1); float(o, s ? (s === 'grown' ? '長大了！' : '靈變！') : b.lv + ' 級', '#ffe08a'); if (s) { try { o.setStage(s, b.look); } catch (e) { XX.logErr('beast:stage', e); } o.set('happy'); try { XX.ui.banner(b.n + (s === 'grown' ? '長成了' : '靈變'), B.KIND[b.k].name + '・' + B.stageName(b)); } catch (e) { /* hud */ } } } else if (s) say(b.n + (s === 'grown' ? '長成了一隻漂亮的成獸。' : '靈變了，可以在靈獸冊裡挑牠的模樣。')); void dt; }, 'beastGrow');
H.use('pen_home', { label: '看看靈獸', r: 2.4, prio: -2.4, fn: () => H.panel.open('beasts') });
})();
