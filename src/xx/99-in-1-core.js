// 99-in-1-core.js — 室內空間引擎（一）：進出、鏡頭、暫停外界、存檔、人物、觸發。洞府、店鋪、特殊建築共用。
//   · 房間在自己的地方（高空一塊空地），外面的世界留在記憶體裡、不更新也不畫；進出以墨色淡入淡出。
//   · 鏡頭固定四十五度、長鏡頭，不能轉；滾輪、雙指、手把調遠近。按鍵的方向就是畫面的方向。
//   · 資料格式與範例見 docs/modules/interior.md。格子、碰撞、尋路在 99-in-2-grid.js；繪製在 99-qz-in-3-gl.js；基本物件與試作房間在 99-qz-in-4-kinds.js。
//   API: XX.interior = { define, kind, door, enter, leave, drop, active, room, add, move, remove, rotate, canPlace, path, reachable, tune, … }
(() => {
'use strict';
const XX = window.XX; if (!XX || !XX.game) return;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, PI = Math.PI, hyp = Math.hypot, sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const P = S.player, PL = XX.player, cam = S.cam;
const Y0 = 300, CX = -430, CZ = 40, YAW = PI * .75;      // x+ 在畫面右上、z+ 在畫面右下：後牆是 x+ 與 z−，前牆是 x− 與 z+
const IN = XX.interior = {
  active: false, room: null, defs: Object.create(null), kinds: Object.create(null), zone: null, busy: false, trees: 0, focus: [CX, CZ], O: [CX, Y0, CZ],
  outside: { x: 0, y: 0, z: 0, yaw: 0 }, view: null, YAW,
  tune: { pitch: 40, fov: 20, h: 11.5, min: 7, max: 22, lag: 9, lead: .28, panMax: 5, fade: 320, pace: 5.4 },
  _on: []                                                 // 其他三檔掛進來的：{ open(room), close(room), tick(dt, raw), ready() }
};
for (const e of ['interiorEnter', 'interiorLeave']) if (XX.EVENTS && XX.EVENTS.indexOf(e) < 0) XX.EVENTS.push(e);
const call = (k, ...a) => { for (const m of IN._on) if (m[k]) { try { m[k](...a); } catch (e) { XX.logErr('interior:' + k, e); } } };
const toWorld = IN.toWorld = (x, z) => [IN.O[0] + x, IN.O[2] + z], toRoom = IN.toRoom = (x, z) => [x - IN.O[0], z - IN.O[2]];

// ---- 房間資料 ----------------------------------------------------------------------------------------------------------
IN.define = function (d) {
  if (!d || !d.id || !d.size) throw new Error('interior.define: id and size are needed');
  d.name = d.name || d.id; d.floors = d.floors || []; d.houses = d.houses || []; d.walls = d.walls || []; d.objects = d.objects || []; d.doors = d.doors || []; d.lights = d.lights || []; d.people = d.people || []; d.triggers = d.triggers || [];
  d.allow = Object.assign({ fly: false, combat: false, jump: true, doubleJump: false }, d.allow); d.surround = Object.assign({ kind: 'cloud' }, d.surround);
  IN.defs[d.id] = d; return d;
};
IN.kind = function (id, k) { k.id = id; k.size = k.size || [1, 1]; k.h = k.h == null ? 1 : k.h; IN.kinds[id] = k; call('kind', id); return k; };
// 房間自己的存檔（佈置、開關）：一個房間一格
IN.save = { get: id => { const a = XX.save.get('interior', null); return a && a[id] || null; }, set(id, v) { const a = XX.save.get('interior', null) || {}; if (v == null) delete a[id]; else a[id] = v; XX.save.set('interior', a); } };

// ---- 墨幕 --------------------------------------------------------------------------------------------------------------
let run0 = 0;      // 進屋前的跑速，出門還原
let ink = null;
{ const st = document.createElement('style'); st.textContent = 'body.xin #xhMapW::after{display:none}body.xin #xhHint,body.xin-calm #xhSB,body.xin-calm #vbAtk,body.xin-calm #vbDown,body.xin-calm #vbLock,body.xin-calm #vbElem,body.xin-calm #vbAct,body.xin-calm #vbGust,body.xin-calm #vbSlash,body.xin-calm #vbHorse{display:none!important}'; document.head.appendChild(st); }
function curtain(on, ms) {
  if (!ink) {
    const st = document.createElement('style'); st.textContent = '#inInk{position:fixed;inset:-12%;z-index:70;pointer-events:none;opacity:0;transform:scale(1.5);background:radial-gradient(ellipse 62% 58% at 47% 52%,#0d0b0a 0 46%,rgba(16,13,12,.97) 62%,rgba(20,16,15,.90) 78%,rgba(24,20,18,.82) 100%),#141110;transition:opacity var(--d,.3s) ease-in,transform var(--d,.3s) cubic-bezier(.3,.1,.3,1)}#inInk.on{opacity:1;transform:none;pointer-events:auto}';
    document.head.appendChild(st); ink = document.createElement('div'); ink.id = 'inInk'; document.body.appendChild(ink); void ink.offsetWidth;
  }
  ink.style.setProperty('--d', ms / 1000 + 's'); ink.classList.toggle('on', on);
}
let seq = 0;
function through(mid, instant) {      // 暗下來 → mid() → 著色器備妥 → 亮起
  const my = ++seq, ms = IN.tune.fade;
  if (instant) { if (IN.busy) { IN.busy = false; XX.lockMove('interior', false); curtain(false, 200); } mid(); return; }      // 上一道黑幕還沒收完：它的收尾已經作廢，由這裡放開
  IN.busy = true; XX.lockMove('interior', true); curtain(true, ms);
  const end = () => { if (my !== seq) return; IN.busy = false; XX.lockMove('interior', false); curtain(false, ms * 1.35); };
  setTimeout(() => {
    if (my !== seq) return; const t0 = performance.now(); let done = false;
    const go = () => { if (my !== seq) return; const wait = IN._on.some(m => m.ready && !m.ready()) && performance.now() - t0 < 9000; if (wait) { setTimeout(go, 60); return; } if (!done) { done = true; try { mid(); } catch (e) { XX.logErr('interior:enter', e); } } setTimeout(end, 90); };
    go();
  }, ms + 20);
}

// ---- 進出 --------------------------------------------------------------------------------------------------------------
const RX = { yaw: 0, pitch: 0, dist: 0 };      // 外面的鏡頭
const spotOf = (d, at) => {      // at：門的 id、{x,z,yaw}，或不給（房間的 spawn → 第一道門）
  if (at && typeof at === 'object') return at;
  const q = d.doors.find(o => o.id === at) || (d.spawn ? null : d.doors[0]); if (!q) return d.spawn || { x: d.size[0] / 2, z: d.size[1] / 2, yaw: YAW + PI };
  const yaw = q.yaw == null ? YAW : q.yaw; return { x: q.x + Math.sin(yaw) * (q.step || 1), z: q.z + Math.cos(yaw) * (q.step || 1), yaw };      // 門的 yaw 朝室內
};
let tp0 = null;
function open(id, at) {
  const d = IN.defs[id], first = !IN.active; if (!d) return false;
  if (!first) close();
  IN.O[0] = Math.round(CX - d.size[0] / 2); IN.O[2] = Math.round(CZ - d.size[1] / 2);
  IN.room = d; IN.active = true; IN.zone = { name: d.name, kind: 'home', safe: d.safe !== false && !d.allow.combat, interior: true, sub: d.sub, x: CX, z: CZ, r: 80 };
  call('open', d);
  const s = spotOf(d, at), w = toWorld(s.x, s.z);
  if (S.horse && typeof toggleHorse === 'function') { S.horse = false; S.legs = []; } P.onRaft = false; if (XX.playerFx && XX.playerFx.isMeditating && XX.playerFx.isMeditating()) XX.playerFx.meditate(false);      // 馬、木筏留在門外；打坐起身
  P.fly = false; P.air = false; tp0(w[0], w[1], s.yaw || 0, Y0 + (s.y || 0) + 3.2); P.y = IN.floorAt(w[0], w[1]) ; P.vx = P.vz = P.vy = 0;
  if (first) cam.dist = V.want || (d.cam && d.cam.h || IN.tune.h) * (document.body.classList.contains('touch') ? .8 : 1); V.init = false; pan[0] = pan[1] = 0; fixCam(); lens(true);
  if (XX.zone !== IN.zone) { const p = XX.zone; XX.zone = IN.zone; XX.emit('enterZone', IN.zone, p); }
  document.body.classList.add('xin'); document.body.classList.toggle('xin-calm', !d.allow.combat); XX.emit('interiorEnter', d.id, d); if (d.onEnter) { try { d.onEnter(IN); } catch (e) { XX.logErr('interior:onEnter', e); } }
  return true;
}
function close() {
  const d = IN.room; if (!d) return; if (d.onLeave) { try { d.onLeave(IN); } catch (e) { XX.logErr('interior:onLeave', e); } }
  call('close', d); delete XX.move.mods.interior; if (run0) { MOVE.run = run0; run0 = 0; } IN.active = false; IN.room = null; document.body.classList.remove('xin', 'xin-calm'); XX.emit('interiorLeave', d.id, d);
}
function back(put) {      // 回到外面；put = 站回門口
  if (!IN.active) return; V.want = cam.dist; close(); lens(false);
  const o = IN.outside; cam.yaw = RX.yaw; cam.pitch = RX.pitch; cam.dist = RX.dist;
  if (put) { tp0(o.x, o.z, o.yaw, o.y); if (Math.abs(P.y - o.y) < 1) P.y = o.y; cam.yaw = o.cy == null ? RX.yaw : o.cy; cam.pitch = RX.pitch; cam.dist = RX.dist; }
  SM.dirty = true; if (XX.cam && XX.cam.snap) XX.cam.snap(); XX.zone = null;
}
// enter('home', { at: 門 id | {x,z,yaw}, from: { x, y, z, yaw, cy }, instant })；from 是出來時站的地方（預設：進門時的位置，轉身背對門）
IN.enter = function (id, o) {
  o = o || {}; if (!IN.defs[id]) { XX.logErr('interior', new Error('no room ' + id)); return false; }
  if (IN.busy && !o.instant || PL.dead || XX.state !== 'play' && !(XX.ui && XX.ui.talkOpen && XX.ui.talkOpen()) && !o.instant) return false;
  if (!IN.active) {
    const f = o.from || { x: P.x, y: P.y, z: P.z, yaw: P.yaw + PI };
    IN.outside = { x: f.x, y: f.y == null ? XX.groundY(f.x, f.z, P.y + 1) : f.y, z: f.z, yaw: f.yaw || 0, cy: f.cy == null ? cam.yaw : f.cy };
    RX.yaw = cam.yaw; RX.pitch = cam.pitch; RX.dist = cam.dist;
    XX.save.set('pos', doorPos());
  }
  through(() => { if (o.before) o.before(); open(id, o.at); }, o.instant); return true;
};
IN.leave = function (o) { if (!IN.active || IN.busy && !(o && o.instant)) return false; through(() => { back(true); if (o && o.after) o.after(); }, o && o.instant); return true; };
// 立刻離開（傳送、死亡、回標題、劇情搬人）：put = 站回門口，否則交給叫的人安排位置
IN.drop = function (put) { if (!IN.active) { if (IN.busy) { seq++; IN.busy = false; XX.lockMove('interior', false); curtain(false, 200); } return false; } seq++; IN.busy = false; XX.lockMove('interior', false); if (ink) curtain(false, 260); back(!!put); return true; };

const doorPos = () => { const o = IN.outside; return { x: +o.x.toFixed(2), y: +o.y.toFixed(2), z: +o.z.toFixed(2), yaw: +o.yaw.toFixed(3), cy: +(o.cy || 0).toFixed(3) }; };
{ // 任何傳送都先出房間；地面在房間裡是平的（各區的高低由 groundFns 給）
  tp0 = XX.teleport; XX.teleport = function (...a) { if (IN.active) IN.drop(false); return tp0.apply(this, a); };
  const rs = XX.respawn; XX.respawn = function (...a) { if (IN.active) IN.drop(false); return rs.apply(this, a); };
  const h0 = hAt, h1 = function (x, z) { if (IN.active && Math.abs(x - CX) < 34 && Math.abs(z - CZ) < 34) return Y0; return h0(x, z); };
  for (const k in h0) h1[k] = h0[k]; hAt = h1;   // eslint-disable-line no-global-assign
  // 位置存檔：人在屋裡就記門口
const s0 = XX.save.set; XX.save.set = function (k, v) { if (k === 'pos' && IN.active) v = doorPos(); return s0.call(this, k, v); };
  // 飛行、二段跳：房間不准就關，出來恢復原樣（別的模組在這段時間改的值照樣留下）
  for (const [f, a] of [['flight', 'fly'], ['doubleJump', 'doubleJump']]) { let v = XX.flags[f]; Object.defineProperty(XX.flags, f, { enumerable: true, configurable: true, get: () => IN.active && !IN.room.allow[a] ? false : v, set: x => { v = x; } }); }
}
XX.on('state', s => { if (s === 'title') IN.drop(true); });
XX.onReady(() => {      // 房間不准動武：普攻與武技都不出手
  const no = () => IN.active && !IN.room.allow.combat && !IN.room.allow.drill, C = XX.combat, a0 = XX.onAttack;
  XX.onAttack = function (e) { if (no()) return; return a0 && a0.call(this, e); };
  for (const k of ['cast', 'basicAttack']) { const f = C[k]; if (typeof f === 'function') C[k] = function (...a) { if (no()) return false; return f.apply(this, a); }; }
}, 'interior:combat');

// ---- 外界暫停：在房間裡只有名單上的照常 ------------------------------------------------------------------------------------
const REST = new Set(['cliffPush', 'waterFish', 'worldGatherEcoTick', 'worldGatherWildlife', 'netmobTick', 'qingming:tick', 'qzBeastsTick', 'qzCityTick', 'qzRemnantTick', 'ziyunFootTick', 'worldBossTick', 'peopleTick', 'shiBox', 'shenBox', 'worldRescue', 'worldFaceGuard', 'fdCub',
  'ch2WorldTick', 'routeLifeTick', 'enemiesTick', 'cliffCam', 'town:folkTick', 'qzLife:build', 'upfolk:tick', 'zhujiFly']);
const DRAW = new Set(['enemiesDraw', 'route:fig', 'enemiesShadow', 'route:figShadow', 'playerFx', 'combatFx', 'combatMotes', 'enemiesGhosts']);
IN.keep = (label, on) => { (on === false ? DRAW.delete(label) : DRAW.add(label)); REST[on === false ? 'add' : 'delete'](label); };
const LISTS = { draw: 1, drawOcc: 1, drawFx: 1, drawFxLate: 1, drawShadow: 1 };
XX.gate = function (list, fn) {
  if (!IN.active) return XX.outGate ? XX.outGate(list, fn) : true; const l = fn.label || fn.name;
  if (LISTS[list]) return fn.interior === true || DRAW.has(l);
  if (list === 'tick' || list === 'lateTick') return !REST.has(l) || !!(IN.room.allow.combat && l === 'enemiesTick');
  return true;
};

// ---- 光：室內沒有霧；夜裡主角與人物也吃得到燈 -------------------------------------------------------------------------------
const AMB = [0, 0, 0]; IN.ambBase = [0, 0, 0]; IN.lampAt = null;
{ const prev = window.XX_light; window.XX_light = function interiorLight(l) {
  if (typeof prev === 'function') prev(l); if (!IN.active) return;
  l.fogK = 0; if (l.xa) l.xa[3] = l.xa[1] = 0; if (l.cs0) l.cs0[3] = 0;
  const g = IN.lampAt ? IN.lampAt(P.x, P.y + 1, P.z) : [0, 0, 0]; for (let i = 0; i < 3; i++) { IN.ambBase[i] = l.amb[i]; AMB[i] = Math.sqrt(l.amb[i] * l.amb[i] + Math.min(.42, g[i] * .42)); } l.amb = AMB;
}; }

// ---- 鏡頭 --------------------------------------------------------------------------------------------------------------
const V = { init: false, h: 0, fx: 0, fy: 0, fz: 0, want: 0, asp: 1 }, pan = [0, 0]; let pitchFix = 0;
function lens(on) { XX.lensK = on ? Math.tan(29 * PI / 180) / Math.tan(IN.tune.fov * PI / 360) : 1; }
function fixCam() { cam.yaw = YAW; cam.pitch = pitchFix = -IN.tune.pitch * PI / 180; }
const maxH = R => R.cam && R.cam.max && R.cam.max * (R.size[0] > 40 && (qName === 'low' || document.body.classList.contains('touch')) ? .8 : 1) || clamp(Math.max(R.size[0], R.size[1]) * 1.3 + 2, IN.tune.min + 3, IN.tune.max) * (document.body.classList.contains('touch') ? .78 : 1);      // 小房間不必拉到很遠
IN.zoomNext = function () { const d = IN.room.cam || {}, t = IN.tune, a = d.min || t.min, b = maxH(IN.room), L = [a + (b - a) * .08, d.h || t.h, a + (b - a) * .72]; let i = 0, m = 1e9; L.forEach((v, k) => { const q = Math.abs(v - cam.dist); if (q < m) { m = q; i = k; } }); i = (i + 1) % 3; cam.dist = L[i]; XX.ui && XX.ui.toast && XX.ui.toast('鏡頭：' + ['近', '中', '遠'][i]); };
IN.cutaway = undefined;      // 佈置模式用：'all' 全部切開、null 全部蓋上、undefined 自動
// S.cam.dist 在房間裡 = 畫面高幾公尺（滾輪、雙指、手把都改它）；拖曳與右搖桿 = 挪動畫面，走動就回到主角身上
// IN.viewAt = { x, z, sx, sy }：鏡頭改看房間裡這一點（佈置模式）；sx、sy 是這一點要落在畫面的哪裡（−1…1，中央為 0）
IN.viewAt = null;
const AXR = [-Math.cos(YAW), Math.sin(YAW)], AXU = [Math.sin(YAW), Math.cos(YAW)];
// 沿一條畫面軸，房間四角的範圍；夾住中心，院子比畫面小就置中
function fit(v, a, half, m) { const R = IN.room.size, o = IN.O[0] * a[0] + IN.O[2] * a[1], p = R[0] * a[0], q = R[1] * a[1], l = o + Math.min(0, p) + Math.min(0, q) + half - m, h = o + Math.max(0, p) + Math.max(0, q) - half + m; return l > h ? (l + h) / 2 : clamp(v, l, h); }
IN.camera = function (dt, C, T) {
  const t = IN.tune, R = IN.room, d = R.cam || {}, A = Math.max(.3, rndW() / Math.max(1, rndH())), f = (d.fov || t.fov) * PI / 360;
  cam.dist = clamp(cam.dist, d.min || t.min, maxH(R)); if (!V.init) V.h = cam.dist; V.h += (cam.dist - V.h) * (1 - Math.exp(-dt * 7));
  const dy = Math.atan2(Math.sin(cam.yaw - YAW), Math.cos(cam.yaw - YAW)), dp = cam.pitch - pitchFix; fixCam();
  if (dy || dp) { pan[0] = clamp(pan[0] - dy * V.h * .9, -t.panMax * A, t.panMax * A); pan[1] = clamp(pan[1] + dp * V.h * .9, -t.panMax, t.panMax); }
  const sp = hyp(P.vx, P.vz); if (sp > .4) { const k = Math.exp(-dt * 3.2); pan[0] *= k; pan[1] *= k; }
  const H = V.h * Math.max(1, .92 / A), D = H / 2 / Math.tan(f), sp_ = Math.sin(-pitchFix), cp = Math.cos(pitchFix), r = AXR, u = AXU;      // 畫面右、畫面上（地面方向）
  let x = P.x + P.vx * t.lead, z = P.z + P.vz * t.lead, y = P.y + .95; x += r[0] * pan[0] + u[0] * pan[1] / sp_; z += r[1] * pan[0] + u[1] * pan[1] / sp_;
  const F = IN.viewAt; if (F) { const a = (F.sx || 0) * H * A / 2, b = (F.sy || 0) * H / 2 / sp_; x = IN.O[0] + F.x - r[0] * a - u[0] * b; z = IN.O[2] + F.z - r[1] * a - u[1] * b; y = IN.O[1] + .3; pan[0] = pan[1] = 0; }
  // 不讓畫面跑出院子：以畫面軸向的範圍夾住，院子比畫面小就置中
  const mg = d.margin == null ? 3 : d.margin;
  if (!F) { let qr = x * r[0] + z * r[1], qu = x * u[0] + z * u[1]; qr = fit(qr, r, H * A / 2, mg); qu = fit(qu, u, H / 2 / sp_, mg); x = qr * r[0] + qu * u[0]; z = qr * r[1] + qu * u[1]; }
  if (!V.init) { V.fx = x; V.fy = y; V.fz = z; V.init = true; } else { const k = 1 - Math.exp(-dt * t.lag * (F ? 1.5 : .55)); V.fx += (x - V.fx) * k; V.fz += (z - V.fz) * k; V.fy += (y - V.fy) * (1 - Math.exp(-dt * 5)); }
  let lx = V.fx, ly = V.fy, lz = V.fz; const sh = HIT.shake * .25; if (sh > .002) { lx += Math.sin(time * 58) * sh; ly += Math.sin(time * 71) * sh; }
  C.init = true; C.look[0] = lx; C.look[1] = ly; C.look[2] = lz; C.fov = (d.fov || t.fov); C.fx = lx; C.fy = ly; C.fz = lz; C.dist = D; C.px = P.x; C.pz = P.z;
  const p = cam.pos; p[0] = lx - u[0] * cp * D; p[1] = ly + sp_ * D; p[2] = lz - u[1] * cp * D;
  IN.focus[0] = lx; IN.focus[1] = lz; const v = IN.view || (IN.view = { h: 0, asp: 1, dist: 0, sin: 1, cos: 0, r, u, x: 0, y: 0 }); v.h = H; v.asp = A; v.dist = D; v.sin = sp_; v.cos = cp; v.x = (lx - CX) * r[0] + (lz - CZ) * r[1]; v.y = ((lx - CX) * u[0] + (lz - CZ) * u[1]) * sp_ + (ly - Y0) * cp;
  XX.lensK = Math.tan(29 * PI / 180) / Math.tan(f);
};

// 雙指縮放：直向的小螢幕，搖桿區佔了左下一大塊，一指落在那裡就只剩一指在畫面上。兩指前後 0.25 秒內落下、一指在搖桿區，就當成縮放
{ const T = new Map(); let d0 = 0, on = false; const len = () => { const [a, b] = [...T.values()]; return hyp(a.x - b.x, a.y - b.y); };
  addEventListener('pointerdown', e => { if (!IN.active || IN.viewAt || e.pointerType !== 'touch' || !e.target || !e.target.closest) return; const j = !!e.target.closest('#vjZone'); if (!j && e.target.id !== 'gl') return; T.set(e.pointerId, { x: e.clientX, y: e.clientY, j, t: performance.now() }); if (T.size !== 2) return; const [a, b] = [...T.values()]; if (Math.abs(a.t - b.t) < 250 && (a.j || b.j)) { on = true; d0 = len(); setTimeout(() => { if (on && typeof VPAD !== 'undefined') { VPAD.act = false; VPAD.mx = VPAD.mz = VPAD.m = 0; } }, 0); } }, true);
  addEventListener('pointermove', e => { const q = T.get(e.pointerId); if (!q) return; q.x = e.clientX; q.y = e.clientY; if (!on || T.size !== 2) return; const d = len(); if (d0 > 0 && d > 0) cam.dist = clamp(cam.dist * d0 / d, 2, 90); d0 = d; e.stopPropagation(); }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (T.delete(e.pointerId) && T.size < 2 && on) { on = false; if (typeof VPAD !== 'undefined' && VPAD.reset) VPAD.reset(); } }, true);
}
// ---- 門（外面的入口） ----------------------------------------------------------------------------------------------------
// door({ id, x, z, y?, r?, yaw（出來時面向）, room（字串或函式）, at, label, when(), lock() → 說明文字 }) → 移除
const DOORS = IN.doorsOut = [];
IN.door = function (o) {
  const q = Object.assign({ r: 2.2, prio: .4 }, o); q.y = o.y == null ? null : o.y;
  const act = () => { const why = q.lock && q.lock(); if (why) { XX.ui && XX.ui.toast(why); return; } const id = typeof q.room === 'function' ? q.room() : q.room; IN.enter(id, { at: q.at, from: { x: q.outX == null ? q.x : q.outX, z: q.outZ == null ? q.z : q.outZ, y: q.y == null ? undefined : q.y, yaw: q.yaw || 0, cy: q.cy } }); };
  const it = { id: 'in_' + (q.id || q.room), x: q.x, y: q.y, z: q.z, r: q.r, prio: q.prio, label: () => typeof q.label === 'function' ? q.label() : q.label || '進屋', onInteract: act, get off() { return IN.active || !!(q.when && !q.when()); } };
  q.it = it; DOORS.push(q); let rm = null; XX.onReady(() => { if (XX.playerFx && XX.playerFx.addInteractable) rm = XX.playerFx.addInteractable(it); }, 'interior:door');
  return () => { const i = DOORS.indexOf(q); if (i >= 0) DOORS.splice(i, 1); if (rm) rm(); it.off0 = true; };
};

// ---- 房間裡的門、可用的物件、觸發區、人物 -------------------------------------------------------------------------------------
const OFF = [], TRG = [], PPL = []; let slow = 0;
IN.interact = function (o) {      // 房間座標的互動點；離開房間自動收掉
  const w = toWorld(o.x, o.z), it = { id: o.id || 'in_use', x: w[0], y: Y0 + (o.y || 0), z: w[1], r: o.r || 1.7, prio: o.prio || 0, label: () => typeof o.label === 'function' ? o.label() : o.label, onInteract: () => { try { o.fn(o); } catch (e) { XX.logErr('interior:use', e); } } };
  Object.defineProperty(it, 'off', { get: () => !!(o.off && o.off()) }); const rm = XX.playerFx.addInteractable(it), f = () => { const i = OFF.indexOf(f); if (i >= 0) OFF.splice(i, 1); rm(); }; f.it = it; OFF.push(f); return f;
};
const hourIn = h => { if (!h) return true; const t = S.tod, a = h[0], b = h[1]; return a <= b ? t >= a && t < b : t >= a || t < b; };
function addPerson(q) { const n = { q, fig: null, path: null, i: 0, stop: 0, wait: 1 + Math.random() * 3, x: q.x, z: q.z, yaw: q.yaw || 0, off: null }; PPL.push(n); return n; }
function showPerson(n, on) {
  const ES = XX.enemySys; if (!ES || !ES.figure) return;
  if (on && !n.fig) {
    const w = toWorld(n.x, n.z), q = n.q; n.fig = ES.figure({ name: q.name, who: q.who || q.id || q.name, look: q.look || 'man,grey', x: w[0], y: Y0 + IN.heightAt(n.x, n.z), z: w[1], yaw: n.yaw, sc: q.sc || 1, pose: q.pose || '' }); n.fig.interior = 1; ES.figures.push(n.fig);
    if (q.talk) n.off = IN.interact({ id: 'in_talk', x: n.x, z: n.z, y: IN.heightAt(n.x, n.z), r: q.r || 2, prio: q.prio == null ? .9 : q.prio, label: () => (typeof q.label === 'function' ? q.label() : q.label) || '與' + q.name + '交談', fn: () => { n.fig.yaw = Math.atan2(P.x - n.fig.x, P.z - n.fig.z); n.busyT = 6; const t = typeof q.talk === 'function' ? q.talk(IN, n) : q.talk; if (t && XX.ui && XX.ui.talk) XX.ui.talk(Object.assign({ name: q.name, title: q.title || '', seal: q.seal }, typeof t === 'string' ? { text: t, choices: [] } : t)); } });
  } else if (!on && n.fig) { const f = n.fig; f.dead = f.hide = true; const i = ES.figures.indexOf(f); if (i >= 0) ES.figures.splice(i, 1); n.fig = null; if (n.off) n.off(); n.off = null; n.path = null; }
}
function walk(n, dt) {
  const f = n.fig, q = n.q; if (!f) return; if (n.busyT > 0) { n.busyT -= dt; f.mv = 0; if (XX.ui.talkOpen && XX.ui.talkOpen()) n.busyT = Math.max(n.busyT, 1); return; }
  if (!q.path || !q.path.length) { f.mv = 0; return; }
  if (!n.path) { f.mv = 0; if ((n.wait -= dt) > 0) return; const s = q.path[n.stop = (n.stop + 1) % q.path.length]; n.path = IN.path(n.x, n.z, s[0], s[1]) || null; n.i = 1; if (!n.path) { n.wait = 4; return; } f.pose = ''; }
  const t = n.path[n.i]; if (!t) { const s = q.path[n.stop]; n.path = null; n.wait = s[2] == null ? 4 : s[2]; if (s[3] != null) f.yaw = s[3]; f.pose = s[4] || q.pose || ''; return; }
  const dx = t[0] - n.x, dz = t[1] - n.z, l = hyp(dx, dz), v = (q.speed || 1.05) * dt, px = P.x - f.x, pz = P.z - f.z; if (!q.pass && hyp(px, pz) < .8 && px * dx + pz * dz > 0) { f.mv = 0; return; }      // 主角擋在前面就等一等
  if (l <= v) { n.x = t[0]; n.z = t[1]; n.i++; } else { n.x += dx / l * v; n.z += dz / l * v; const a = Math.atan2(dx, dz) - f.yaw; f.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 8); }
  f.mv = .35; const w = toWorld(n.x, n.z); f.x = w[0]; f.z = w[1]; f.y += (Y0 + IN.heightAt(n.x, n.z) - f.y) * Math.min(1, dt * 12); if (n.off) { const it = n.off.it; it.x = f.x; it.z = f.z; it.y = f.y; }
}
IN.people = PPL;
// 任務目標在外面：指向出口的門；目標自己寫了 room（房間 id）與 x、z（房間座標）就指到那裡
// 房間資料的 outside：外面某一處的人或事，屋裡也有 —— [{ x, z, r, person }]（世界座標）。任務指向那裡時，屋裡直接指到人，不必先出門
IN.within = t => { const d = IN.active && IN.room, q = t && d && d.outside && d.outside.find(o => hyp(o.x - t.x, o.z - t.z) < (o.r || 1.5)); return q ? PPL.find(n => n.q.id === q.person && n.fig) || null : null; };
IN.wayTo = function (t) { const n = IN.within(t); if (n) return { x: n.fig.x, z: n.fig.z, y: n.fig.y, h: 2.1 }; const d = IN.room, q = d.doors.find(o => !o.to || o.to === 'exit') || d.doors[0]; if (t && t.room === d.id) { const w = toWorld(t.rx, t.rz); return { x: w[0], z: w[1], y: Y0 + IN.heightAt(t.rx, t.rz), h: t.h }; } const w = q ? toWorld(q.x, q.z) : [P.x, P.z]; return { x: w[0], z: w[1], y: Y0 + (q ? IN.heightAt(q.x, q.z) : 0), h: 1.6 }; };
IN._on.push({
  open(d) {
    for (const q of d.doors) if (q.to !== null) IN.interact({ id: 'in_door', x: q.x, z: q.z, y: IN.heightAt(q.x, q.z), r: q.r || 1.5, prio: .3, label: q.label || (q.to && q.to !== 'exit' ? '進入' : '離開'), fn: () => { if (q.lock) { const w = q.lock(); if (w) { XX.ui.toast(w); return; } } if (!q.to || q.to === 'exit') IN.leave(); else IN.enter(q.to, { at: q.toDoor }); } });
    for (const t of d.triggers) TRG.push({ t, in: false }); for (const q of d.people) addPerson(q); slow = 0;
  },
  close() { for (const n of PPL) showPerson(n, false); PPL.length = 0; TRG.length = 0; for (const f of OFF.slice()) f(); OFF.length = 0; },
  tick(dt) {
    if ((slow -= dt) <= 0) { slow = .5; for (const n of PPL) showPerson(n, hourIn(n.q.hours) && !(n.q.when && !n.q.when())); }
    for (const n of PPL) walk(n, dt);
    const [x, z] = toRoom(P.x, P.z);
    for (const o of TRG) { const t = o.t, i = t.r ? hyp(x - t.x, z - t.z) < t.r : x >= t.x && x < t.x + t.w && z >= t.z && z < t.z + t.d; if (i === o.in || t.when && !t.when()) continue; o.in = i; const f = i ? t.enter : t.leave; if (f && !(o.done && t.once)) { if (i) o.done = true; try { f(IN, t); } catch (e) { XX.logErr('interior:trigger', e); } } }
  }
});
IN.addPerson = addPerson;

// ---- 每幀 --------------------------------------------------------------------------------------------------------------
let near = 0;
XX.reg('tick', Object.assign(function interiorTick(dt, raw) {
  if (!IN.active) { if ((near -= raw) <= 0) { near = 1; for (const q of DOORS) if (hyp(q.x - P.x, q.z - P.z) < 30) { call('near', q); break; } } return; }
  const d = IN.room; if (Math.abs(P.x - CX) > d.size[0] / 2 + 12 || Math.abs(P.z - CZ) > d.size[1] / 2 + 12 || Math.abs(P.y - Y0) > 40) { IN.drop(Math.abs(P.y - Y0) < 60); return; }      // 別的模組把人搬走了
  if (!d.allow.fly && P.fly) { P.fly = false; P.air = true; }
  const pc = d.pace || IN.tune.pace, mu = Math.max(.5, XX.move.speedMul || 1); if (!run0) run0 = MOVE.run; XX.move.mods.interior = Math.min(1, pc / (MOVE.walk * mu)); MOVE.run = Math.min(run0, pc / (mu * XX.move.mods.interior));      // 屋裡不狂奔：走路照常，跑步與身法再高也只到每秒 pace 公尺
  // 不出界（懸空的邊）
  const m = .35, x0 = IN.O[0] + m, z0 = IN.O[2] + m, x1 = IN.O[0] + d.size[0] - m, z1 = IN.O[2] + d.size[1] - m; P.x = clamp(P.x, x0, x1); P.z = clamp(P.z, z0, z1);
  call('tick', dt, raw);
}, { label: 'interiorTick' }));
IN.near = id => call('near', { room: id });
// 畫面很慢時一幀走半公尺以上（閃避、一秒十幀），推擠會把人推到牆的另一邊：屋裡只要這一幀跨過了牆的中線，就退回原處分段走過來，每段不到牆厚的一半
const crossed = (px, pz, x, z, y) => { for (const c of XX.colliders) { if (!c.interior || c.hw == null || c.off || c.top != null && y > c.top - .25 || c.bot != null && y + 1.7 < c.bot) continue; const cs = Math.cos(c.yaw || 0), sn = Math.sin(c.yaw || 0), a = px - c.x, b = pz - c.z, e = x - c.x, g = z - c.z, z0 = sn * a + cs * b, z1 = sn * e + cs * g; if (z0 * z1 >= 0) continue; const t = z0 / (z0 - z1), q = (cs * a - sn * b) * (1 - t) + (cs * e - sn * g) * t; if (Math.abs(q) < c.hw + .3) return true; } return false; };
if (XX.solid && XX.solid.step) { const f = XX.solid.step; XX.solid.step = function (P, px, pz) { if (!IN.active) return f.apply(this, arguments); const dx = P.x - px, dz = P.z - pz, l = hyp(dx, dz); if (l < .16 || l > 4 || !crossed(px, pz, P.x, P.z, P.y)) return; const n = Math.ceil(l / .14); P.x = px; P.z = pz; for (let i = 0; i < n; i++) { P.x += dx / n; P.z += dz / n; XX.collide(P, .32); } }; }
})();
