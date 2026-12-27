// 78-walk.js — 自動前往：按任務條（或 H、手把快捷選單的「前往」）就跑去目前任務的地方，再按一次停下。
//   · 走法由 78-nav.js 找，走起來就是平常的走跑（同一套碰撞、動作、鏡頭），只是把方向交給引擎的虛擬搖桿。
//   · 只走同一張地圖：目的地在雲海另一頭時，走到飛舟泊台或傳送陣為止；在屋裡先從門出去再走。
//   · 自己推方向、出手、閃避、挨打、開選單、交談、倒地、被傳走，都會停下。到了只是停在旁邊面向他，不替玩家開口。
//   XX.auto：walkTo(target, opts)、stopWalk(why)、questWalk()、walking、walkInfo()；XX.nav.drive(walker|null) 是共用的「把方向交給角色」，自動戰鬥也用它。
(() => {
'use strict';
const XX = window.XX, NAV = XX && XX.nav; if (!NAV || !NAV.Walker || typeof update !== 'function') return;
const P = S.player, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, angD = (a, b) => { let d = (a - b) % 6.283185307; return d > 3.14159265 ? d - 6.283185307 : d < -3.14159265 ? d + 6.283185307 : d; };
const IR = () => XX.interior && XX.interior.active ? XX.interior : null, say = t => { if (t && XX.ui && XX.ui.toast) XX.ui.toast(t); };

// ---- 把走法交給角色：每幀先問 driver 往哪走，再用引擎自己的 update 走 --------------------------------------------------------------
let DR = null, inj = false; const MK = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
NAV.drive = w => { DR = w || null; return DR; };
NAV.userMoves = () => { const k = S.keys; for (let i = 0; i < 8; i++) if (k.has(MK[i])) return true; return !inj && !!(VPAD.act && VPAD.m > .25); };      // 玩家自己在推方向
{
  const up0 = update;
  update = function navDrive(dt) {
    NAV.wish = 0; const W = DR; if (!W || !(dt > 0) || XX.state !== 'play') return up0(dt);
    let ok = false; try { if (XX.canMove() && !P.fly && !P.onRaft) { W.tick(dt); ok = W.state === 'walk' && W.m > 0 && !NAV.userMoves(); } } catch (e) { DR = null; XX.logErr('nav.drive', e); }
    if (!ok) return up0(dt);
    const a = VPAD.act, x = VPAD.mx, z = VPAD.mz, m = VPAD.m, s = Math.sin(S.cam.yaw), c = Math.cos(S.cam.yaw), v = W.m * MOVE.run, run = W.m > .93, sh = !run && v > MOVE.walk && !S.keys.has('ShiftLeft');
    const n = run ? 1 : v > MOVE.walk ? .85 * W.m : .85 * v / MOVE.walk; inj = true; NAV.wish = v; VPAD.act = true; VPAD.mx = (W.dz * s - W.dx * c) * n; VPAD.mz = (W.dx * s + W.dz * c) * n; VPAD.m = n; if (sh) S.keys.add('ShiftLeft');
    try { up0(dt); } finally { inj = false; VPAD.act = a; VPAD.mx = x; VPAD.mz = z; VPAD.m = m; if (sh) S.keys.delete('ShiftLeft'); }
  };
}

// ---- 去哪裡 ---------------------------------------------------------------------------------------------------------------
const W = new NAV.Walker(), A = { on: false, goal: { x: 0, z: 0, y: 0, dy: 2 }, src: null, name: '', stage: '', note: '', t: 0, chk: 0, held: 0, px: 0, pz: 0, no: 0, door: 0, face: null, camY: 0, camT: 0, turn: false, out: null, lost: 0 };
const inter = () => (XX.playerFx && XX.playerFx.interactables) || [];
function reachOf(t) {      // 停在離目標多遠：看那裡的互動範圍；沒有互動的（一片地方、一隻怪）停遠一點
  let b = null, bd = 1.6; for (const o of inter()) { if (!o || o.off) continue; const d = hyp(o.x - t.x, o.z - t.z); if (d < bd) { bd = d; b = o; } } if (t.stop) return [t.stop, t.stop + 1.5];
  if (!b) return t.room ? [1.1, 1.7] : t.r > 0 ? [clamp(t.r * .5, 1.5, 4), Math.max(3, t.r)] : [2.6, 6]; const r = b.r || 2.6; return [clamp(r * .62, 1, 1.9), Math.max(1.1, r - bd - .3)];
}
const gateNear = () => { let b = null, bd = 1e9; for (const o of inter()) if (o && !o.off && o.id && String(o.id).startsWith('qz_gate_')) { const d = hyp(o.x - P.x, o.z - P.z); if (d < bd) { bd = d; b = o; } } return b; };
const doorOf = I => { const D = I.room.doors; return D.find(o => !o.to || o.to === 'exit') || D[0]; };
// 目標 → 這張地圖上該走去的點。回傳 { x, z, y, r, rMax, note（走到之後要說的）, door } 或 { why }
function route(t, text) {
  const I = IR(), low = NAV.low(P.x, P.z);
  if (!t) {      // 任務說「按 N 換地方」：先走到換地方的門口
    if (/按 N/.test(text || '') && !I) return low ? exitGate() : exitBoat(); if (I && /按 N/.test(text || '')) return door(I);
    return { why: '這件事沒有固定的地點，任務錄裡有線索' };
  }
  if (I) { if (t.room === I.room.id || I.within && I.within(t)) { const q = I.wayTo(t), r = reachOf({ x: q.x, z: q.z, room: 1 }); return { x: q.x, z: q.z, y: q.y, r: r[0], rMax: r[1], look: q }; } return door(I); }
  if (!isFinite(t.x) || !isFinite(t.z)) return { why: '這件事沒有固定的地點，任務錄裡有線索' };
  const a = NAV.mapOf(P.x, P.z), b = NAV.mapOf(t.x, t.z);
  if (a !== b) return a === 'qz' ? exitGate() : a === 'up' && b === 'qz' ? exitBoat() : { why: a === 'up' ? '目的地不在這張地圖上' : '先離開這裡，再去下一處' };
  const r = reachOf(t), y = isFinite(t.y) && t.y != null ? t.y : undefined; return { x: t.x, z: t.z, y: y, r: r[0], rMax: r[1], look: t, src: t, dy: t.id === 'saga_boat' ? 4 : 2.2, note: t.id === 'saga_boat' ? BOAT : '' };
}
const BOAT = '到渡雲泊台了。目的地在青州大地，打開青州大地圖啟程', GATE = '到傳送陣了。目的地在雲海之上，打開大地圖回雲夢仙山';
const exitBoat = () => { const w = XX.ch2World && XX.ch2World.POS_BOAT || { x: 55, z: -31, y: 150 }; const r = reachOf(w); return { x: w.x, z: w.z, y: w.y, dy: 4, r: Math.max(1.6, r[0]), rMax: 6, note: BOAT, start: '目的地在青州大地，先到渡雲泊台' }; };
const exitGate = () => { const g = gateNear(); return g ? { x: g.x, z: g.z, y: isFinite(g.y) ? g.y : undefined, r: 2, rMax: 3.1, look: g, note: GATE, start: '目的地在雲海之上，先到傳送陣' } : { why: '目的地在雲海之上，打開大地圖回雲夢仙山' }; };
const door = I => { const q = doorOf(I); if (!q) return { why: '找不到出去的門' }; const w = I.wayTo(null); return { x: w.x, z: w.z, y: w.y, r: 1.1, rMax: Math.max(1.2, (q.r || 1.5) - .2), door: true }; };

function begin(q) {
  const g = A.goal; g.x = q.x; g.z = q.z; g.y = q.y; g.dy = q.dy || 2; A.note = q.note || ''; A.look = q.look || null; A.src = q.src || null; A.isDoor = !!q.door; A.near = false; A.held = NAV.userMoves() ? 1.4 : 0; A.px = P.x; A.pz = P.z; A.no = 0; A.chk = .5; A.t = 0; A.camY = S.cam.yaw; A.camT = 0; A.turn = false; A.on = true;
  W.go(g, { r: q.r, rMax: q.rMax }); NAV.drive(W); if (q.start) say(q.start); ui();
}
const blockedNow = () => {
  if (XX.state !== 'play') return ' '; if (XX.player.dead) return ' '; if (XX.duelRing && XX.duelRing.on) return '比試還沒完'; if (P.fly) return '先收劍落地，才能自動前往'; if (XX.boat && XX.boat.aboard || P.onRaft) return '先下船，才能自動前往'; if (P.sit) return ''; return '';
};
function stop(why, hit) { if (!A.on) return; A.on = false; A.out = null; W.stop(); if (NAV.driving() === W) NAV.drive(null); say(why); XX.emit('autoWalk', false, why || '', hit); ui(); }
NAV.driving = () => DR;
/** 走去某處。t：{x,z,y?,r?,stop?,room?}（會動的物件也行）；o：{name, text, quest} */
function walkTo(t, o) {
  o = o || {}; const b = blockedNow(); if (b) { if (b !== ' ') say(b); return false; }
  if (XX.player.meditating && XX.playerFx && XX.playerFx.meditate) XX.playerFx.meditate(false);
  const q = route(t, o.text); if (q.why) { stop(''); say(q.why); return false; }
  A.want = t; A.opt = o; A.name = o.name || ''; if (!q.door && hyp(q.x - P.x, q.z - P.z) <= q.r + .3 && (q.y == null || Math.abs(q.y - P.y) < 2.2)) { A.look = q.look; look(); say(q.note || (o.quest ? '就在這裡' : '')); return false; }
  begin(q); XX.emit('autoWalk', true, ''); return true;
}
const quest = () => { const T = XX.townLife, q = T && T.quest ? T.quest() : null; return q && !q.hidden && q.text ? q : null; };
function questWalk() {
  if (A.on) { stop(''); return false; } const q = quest(); if (!q) { say('眼下沒有要去的地方'); return false; }
  const ok = walkTo(q.target || null, { quest: true, text: q.text }); if (ok) { A.stage = q.stage + '|' + q.title; const s = seen(); if (s < 3 && XX.save && XX.save.set) XX.save.set('autoWalk', { n: s + 1 }); ui(); } return ok;
}
const seen = () => { const v = XX.save && XX.save.get ? XX.save.get('autoWalk') : null; return v && Number.isFinite(v.n) ? clamp(v.n | 0, 0, 9) : 0; };      // 用過幾次：頭幾次任務條多一句提示
function look() { const t = A.look; if (t && hyp(t.x - P.x, t.z - P.z) > .2 && !P.air) P.yaw = P.yaw + 0, A.face = { x: t.x, z: t.z, t: .5 }; }

const WHY = { none: '走不到那裡，路斷了', goal: '走路到不了那裡，得御劍過去', shut: '這裡四面不通，先走出去再試', start: '站的地方不好走，挪一步再試', far: '太遠了，找不到走得過去的路', stuck: '過不去，先停在這裡', off: '過不去，先停在這裡', map: '目的地不在這張地圖上', error: '找不到路' };
XX.reg('lateTick', function autoWalkTick(dt) {
  const F = A.face; if (F) { if ((F.t -= dt) <= 0 || NAV.userMoves() || P.atk > 0) A.face = null; else P.yaw += angD(Math.atan2(F.x - P.x, F.z - P.z), P.yaw) * Math.min(1, dt * 12); }
  if (!A.on || !(dt > 0)) return; A.t += dt;
  if (A.out) {      // 剛從門出來，等畫面換好再接著走
    if ((A.out.t -= dt) > 0 || XX.interior && (XX.interior.active && !A.out.moved || XX.interior.busy)) { if (A.out.t < -6) stop(''); return; } A.out = null; const T = fresh(); if (!A.on) return; const q = route(T, A.opt.text); if (q.why) { stop(q.why); return; } begin(q); return;
  }
  if (XX.state !== 'play' || XX.player.dead || XX.duelRing && XX.duelRing.on || XX.interior && XX.interior.busy) { stop(''); return; }
  if (P.fly || P.onRaft) { stop(''); return; }
  if (NAV.userMoves()) { if ((A.held -= dt) <= 0) { stop(''); return; } } else A.held = 0;
  if (hyp(P.x - A.px, P.z - A.pz) > 4 + dt * 40) { stop(''); return; } A.px = P.x; A.pz = P.z;      // 被傳走了
  if (XX.canMove()) A.no = 0; else if ((A.no += dt) > 3) { stop(''); return; }
  if ((A.chk -= dt) <= 0) { A.chk = .5; const T = fresh(); if (!A.on) return; if (T && T !== A.want) A.want = T; if (A.src && T && !A.isDoor && isFinite(T.x)) { A.goal.x = T.x; A.goal.z = T.z; A.goal.y = T.y != null && isFinite(T.y) ? T.y : undefined; A.look = T; } ui(); }
  camera(dt); const s = W.state;
  if (s === 'arrived') { if (A.isDoor) { through(); return; } const T = A.src && !A.near ? reachOf(A.want) : null; if (T && T[0] < W.r - .4) { A.near = true; W.go(A.goal, { r: T[0], rMax: Math.max(T[1], W.r) }); return; }      // 走近了人才出現：照他的互動範圍再靠近一點
    look(); const n = A.note; stop(n); XX.emit('autoWalkArrived', A.want); }
  else if (s === 'fail') stop(P.swim ? '先游上岸，才能自動前往' : WHY[W.why] || WHY.none);
}, 'autoWalkTick');
function fresh() {      // 任務的目標會動
  if (!A.opt || !A.opt.quest) return A.want; const q = quest(); if (!q) { stop(''); return null; } const k = q.stage + '|' + q.title; if (k !== A.stage) { stop(''); return null; }      // 這一步做完了：停下，下一步由玩家再按
  if (q.target) A.want = q.target; return q.target || A.want;
}
function through() {      // 走到門口：鎖著就說原因，不然推門
  const I = IR(); if (!I) { stop(''); return; } const q = doorOf(I), w = q && q.lock ? q.lock() : ''; if (w) { stop(w); return; }
  const deep = q && q.to && q.to !== 'exit', id = I.room.id; W.stop(); NAV.drive(null); A.out = { t: .25, moved: !!deep }; const done = () => { if (A.out) A.out.t = .35; };
  if (deep) { I.enter(q.to, { at: q.toDoor }); if (A.out) A.out.t = 1.2; } else if (!I.leave({ after: done })) stop(''); void id;
}
// 鏡頭：平常的跟隨鏡頭不管「往鏡頭這邊跑」；自動走的時候慢慢轉到身後，玩家一動鏡頭就讓開
function camera(dt) {
  const c = S.cam, set = XX.playerFx && XX.playerFx.settings; if (c.yaw !== A.camY) { A.camT = 0; A.turn = false; } else A.camT += dt; A.camY = c.yaw;
  if (set && set.autoRotate === false || document.pointerLockElement || XX.isHardLock && XX.isHardLock() || hyp(P.vx, P.vz) < 2.2 || IR()) return;
  const d = angD(Math.atan2(P.vx, P.vz), c.yaw), a = Math.abs(d); if (!A.turn) { if (a > 2.3 && A.camT > .8) A.turn = true; else return; } if (a < .5) { A.turn = false; return; }
  c.yaw += Math.sign(d) * Math.min(a, 1.5) * dt * 1.1; A.camY = c.yaw;
}
XX.on('playerHit', (n, o) => { if (A.on && !(o && o.dot) && (n > 0 || n && n.dmg > 0 || n == null)) stop(XX.auto.on ? '' : '遇襲，停下腳步', 'hit'); });
for (const e of ['swingStart', 'skillCast', 'dodge']) XX.on(e, () => { if (A.on) stop(''); });
for (const e of ['playerDead', 'duelStart', 'sparStart']) XX.on(e, () => { if (A.on) stop(''); });
XX.on('meditate', on => { if (on && A.on) stop(''); });
XX.keyMap.autoWalk = XX.keyMap.autoWalk || ['KeyH']; XX.bind('autoWalk', e => { if (!(e && e.repeat)) questWalk(); });
function ui() { if (XX.hud && XX.hud.questWalk) XX.hud.questWalk(); }
XX.auto = Object.assign(XX.auto || {}, { walkTo, stopWalk: stop, questWalk, seen, walkInfo: () => ({ left: W.left, state: W.state, replans: W.cnt.replans, stucks: W.cnt.stucks }), walker: W });
Object.defineProperty(XX.auto, 'walking', { configurable: true, enumerable: true, get: () => A.on });
NAV._.A = A;
})();
