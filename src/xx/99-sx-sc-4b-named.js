// 99-sx-sc-4b-named.js — 〈獸潮〉裡有名有姓的三位：韓鎮、石破天、虎嘯天。臉與身形就是別處見過的那一位（figKit 的同一筆），韓鎮這一夜穿的是舊銅甲、肩披麻布、手裡是刀。
//   他們自己走：韓鎮跟著你上牆、守完了下來開閘；石破天守西段，猿近身就掄槍；虎嘯天在城樓前聽谷裡的聲音。說話的那一位會比手勢（看 XX.wangu 現在是誰在說）。
//   不擋路、不能打、不會倒。第 2 層：韓鎮與石破天在關牆頭，虎嘯天先在寨門外，後來到獸王坪邊上；收尾他走在獸群前頭。
const XX = window.XX, MD = XX && XX.modi, SC = XX && XX.shouchao, ES = XX && XX.enemySys, W = XX && XX.wangu; if (!MD || !MD.floor || !SC || !ES || !ES.figure || !W) return;
const P = S.player, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = PI * 2, min = Math.min, max = Math.max, clamp = (v, a, b) => v < a ? a : v > b ? b : v, WZ = SC.WZ, TOP = SC.TOP, err = (w, e) => XX.logErr && XX.logErr('shouchao:named.' + w, e);
const N = SC.named = { list: [], by: {} }, LK = XX.figKit && XX.figKit.LOOKS, HAN = '韓鎮・西關';
if (LK && LK['韓鎮'] && !LK[HAN]) { const a = LK['韓鎮'], b = LK[HAN] = Object.assign({}, a); b.col = Object.assign({}, a.col, { outer: '#4A4238', inner: '#7A3226', trim: '#6A4A30', steel: '#C48E55', silver: '#D2A566', accent: '#C79A54', sash: '#6E2C22', under: '#C9B68C' }); b.gear = Object.assign({}, a.gear, { weapon: 'dao', sheath: undefined }); b.add = a.add.concat([['cape', 'u', { len: .13 }]]); SC.hanLook = HAN; LK[HAN + '・收'] = Object.assign({}, b, { add: a.add }); SC.hanBare = HAN + '・收'; }      // 收尾那一刻麻布已經解下來了
// 現在是誰在說話
const WHO = new Map(); { const s0 = W.say; if (s0) W.say = function (name, text) { if (MD.run && MD.run.F.dun.id === 'shouchao' && name) { if (WHO.size > 60) WHO.clear(); WHO.set(text, name); } return s0.apply(this, arguments); }; }
const says = n => !!(W.saying && WHO.get(W.text) === n);

function add(name, x, y, z, yaw, o) { const s = MD.live, f = ES.figure(Object.assign({ who: name === '韓鎮' && SC.hanLook || name, name, look: 'man,stocky', x: s.x + x, y: s.y + y, z: s.z + z, yaw, tag: 'scNamed', noTalk: true, seed: .1 + N.list.length * .29 }, o)); f.fx = x; f.fz = z; f.fy = y; f.key = name; f.path = null; f.mv = 0; ES.figures.push(f); N.list.push(f); N.by[name] = f; return f; }
const clear = () => { for (const f of N.list) { const i = ES.figures.indexOf(f); if (i >= 0) ES.figures.splice(i, 1); } N.list.length = 0; N.by = {}; };
const turn = (f, y, dt, v) => { let g = (y - f.yaw) % TAU; if (g > PI) g -= TAU; if (g < -PI) g += TAU; f.yaw += clamp(g, -v * dt, v * dt); }, face = (f, x, z, dt, v) => turn(f, Math.atan2(x - f.x, z - f.z), dt, v || 4);
const ground = f => { let y = f.fy; try { y = MD.ground(MD.live.x + f.fx, MD.live.z + f.fz) - MD.live.y; } catch (e) { /* 還沒好 */ } return y > -2 && y < TOP + 3 ? y : f.fy; };
/** 照著路走；回 true = 到了 */
function go(f, L, v, dt) { if (f.L !== L) { f.L = L; f.i = 0; } const q = L[f.i]; if (!q) { f.mv = max(0, f.mv - dt * 4); return true; } const dx = q[0] - f.fx, dz = q[1] - f.fz, d = hyp(dx, dz), st = v * dt; if (d <= st + .02) { f.fx = q[0]; f.fz = q[1]; f.i++; } else { f.fx += dx / d * st; f.fz += dz / d * st; turn(f, Math.atan2(dx, dz), dt, 9); } f.mv = min(v > 3 ? 1 : .42, f.mv + dt * 3); f.fy += (ground(f) - f.fy) * min(1, dt * 14); return false; }
const set = (f, dt) => { const s = MD.live, X = s.x + f.fx, Z = s.z + f.fz, dx = X - P.x, dz = Z - P.z, d = hyp(dx, dz), w = d < 1.2 && Math.abs(P.y - s.y - f.fy) < 1.6 ? 1.2 - d : 0, k = min(1, dt * 7); f.ox = (f.ox || 0) + ((d > .05 ? dx / d : 1) * w - (f.ox || 0)) * k; f.oz = (f.oz || 0) + ((d > .05 ? dz / d : 0) * w - (f.oz || 0)) * k; f.x = X + f.ox; f.y = s.y + f.fy; f.z = Z + f.oz; };
let FO = [], foT = 0; const close = (f, r) => { let b = null, d = r; for (const e of FO) { const q = hyp(e.x - f.x, e.z - f.z) - (e.r || .5); if (q < d) { d = q; b = e; } } return b; };

// ---- 第 1 層：各人的路（樓層座標） ----
const UP = { 韓鎮: [[8, -44], [21, -46.3], [26, -46.2], [26, -22], [19.5, -18.6], [12.0, -15.4], [11.8, -12.9]], 虎嘯天: [[-8, -43], [-21, -46.3], [-26, -46.2], [-26, -22], [-18, -18.4], [-12.0, -15.4], [-11.8, -12.9]], 石破天: [[-24.6, -14.4]] };
const DOWN = { 韓鎮: UP.韓鎮.slice(0, -2).reverse().concat([[8.4, -33], [4.6, -30.2]]), 虎嘯天: UP.虎嘯天.slice(0, -2).reverse().concat([[-8.4, -33], [-4.8, -30.6]]) }, HOME = { 韓鎮: [3.2, -44.8], 虎嘯天: [-4.4, -43.4], 石破天: [-24.6, -14.4] };
function f1(dt) {
  const V = SC.waves || {}, idle = V.ph === 'idle' || !V.ph, done = V.ph === 'done' && V.end == null, s = MD.live;
  for (const f of N.list) { const n = f.key; let at = true; if (done && DOWN[n]) at = go(f, DOWN[n], 4.4, dt); else if (!idle && UP[n]) at = go(f, UP[n], n === '石破天' ? 2.4 : 4.6, dt); else f.mv = 0; if (at) f.mv = 0;
    const talk = says(n), e = at && !idle ? close(f, n === '石破天' ? 5.5 : 3.6) : null; f.at = max(0, (f.at || 0) - dt);
    if (!at) f.pose = ''; else if (e && n === '石破天') { face(f, e.x, e.z, dt, 9); if (f.at <= 0) { f.k = ((f.k | 0) + 1) % 3; f.pose = 'atk' + (f.k + 1); f.t = 0; f.poseT = 0; f.at = 1.05; if (SC.foe && SC.foe.sfx) SC.foe.sfx('whoosh', f.x, f.z, .5); if (!e.mdBoss && hyp(e.x - f.x, e.z - f.z) < 3.4 && XX.szBoss) XX.szBoss.dust(e.x, e.y, e.z, .5, 4, [.62, .54, .42]); } else if (f.at < .2) f.pose = 'guard'; }
    else if (e) { face(f, e.x, e.z, dt, 7); f.pose = 'guard'; } else { f.pose = talk ? 'talk' : V.ph === 'on' && n !== '虎嘯天' ? 'guard' : ''; const pd = hyp(P.x - f.x, P.z - f.z); if (idle || done || talk && pd < 14 && V.ph !== 'on') { if (pd < 16) face(f, P.x, P.z, dt, 3); } else turn(f, n === '韓鎮' ? .25 : n === '虎嘯天' ? -.2 : 0, dt, 3); }
    set(f, dt); } void s; }
// ---- 第 2 層 ----
const WALL = () => SC.foe && SC.foe.tune.wall || { x: 0, y: 12.05, z: -58.6 }, KING = [-5.2, 33.6];
function f2(dt, run) {
  const E = SC.foe && SC.foe.ending && SC.foe.ending(), cast = E && E.k >= 2 || run.keep.said, h = N.by['韓鎮'], t = N.by['石破天'], b = N.by['虎嘯天']; if (h) { h.hide = !!cast; h.pose = says('韓鎮') ? 'talk' : 'guard'; } if (t) { t.pose = says('石破天') ? 'talk' : ''; }
  if (b) { b.hide = !!(run.won && (!E || E.k >= 1 || run.keep.said)); const deep = run.done.has('piper'); if (deep && !b.deep && hyp(P.x - b.x, P.z - b.z) > 30) { b.deep = 1; b.fx = KING[0]; b.fz = KING[1]; b.fy = ground(b); } const K = SC.foe && SC.foe.king && SC.foe.king(); b.mv = 0; if (says('虎嘯天')) b.pose = 'talk'; else b.pose = K && b.deep ? 'guard' : ''; const o = b.deep && K && K.scB && K.scB.live ? K : hyp(P.x - b.x, P.z - b.z) < 9 ? P : null; if (o) face(b, o.x, o.z, dt, 3); else turn(b, .2, dt, 2); }
  for (const f of N.list) set(f, dt); }

function enter(f, run) { clear(); try { if (f === 1) { const V = SC.waves || {}, up = V.ph && V.ph !== 'idle'; for (const n of ['韓鎮', '石破天', '虎嘯天']) { const L = up && n !== '石破天' && (V.ph === 'done' ? DOWN[n] : null), q = L ? L[L.length - 1] : HOME[n], y = n === '石破天' ? TOP : 0, g = add(n, q[0], y, q[1], n === '石破天' ? 0 : PI); if (L) { g.L = L; g.i = L.length; } } }
  else { const w = WALL(); add('韓鎮', w.x + 3.4, w.y, w.z - .1, 0); add('石破天', w.x - 3.2, w.y, w.z, .1); const deep = run.done.has('piper'), q = deep ? KING : [-4.4, -43.6], b = add('虎嘯天', q[0], 0, q[1], deep ? .9 : PI); b.deep = deep; b.fy = ground(b); } } catch (e) { err('enter', e); } }
for (const f of [1, 2]) MD.floor('shouchao', f, { enter(run) { enter(f, run); }, tick(dt, run) { if ((foT -= dt) <= 0) { foT = .15; FO = f === 1 ? XX.enemies.filter(e => e.alive && e.md) : []; } try { if (f === 1) f1(min(dt, .1)); else f2(min(dt, .1), run); } catch (e) { err('tick', e); } }, leave() { clear(); FO = []; } });
