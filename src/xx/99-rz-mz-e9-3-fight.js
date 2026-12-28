// 99-rz-mz-e9-3-fight.js — 燈井兩個首領的打法：鎮獄力士 mz_warden（第一層）、血相 mz_shade（第八層）。身體在 e9-1、e9-2，水面、寶箱、聲音在 e9-4。
//   · 招式照例寫在 attacks 表（70-enemies），重招用 MD.big 在 lay 裡鋪（12／18／25%，預警照難度），所以主持者廣播招式編號、鏡像就能鋪出同一幅圖。
//   · 主動的事（換段、潮水、位置）只由主持者決定（!e.rep），結果寫在 e 的欄位與 XX.mzBoss.tide，以後聯機照送這幾個欄位即可。
//   · 柱子：F.pillars = [[x, z, 半徑], …]（樓層座標）；沒寫就用下面 PIL 的六根。造景的人移了柱子，把 F.pillars 一起改。
//   API XX.mzBoss { tune, tide, pillars(), warden, shade }。說明：docs/modules/modi-boss.md
const XX = window.XX, ES = XX && XX.enemySys, C = XX && XX.combat, KIT = XX && XX.mobKit; if (!ES || !ES.net || !C || !KIT || !KIT.defs.mzwarden) return;
const P = S.player, FX = XX.fx || {}, N = ES.net, now = N.now, rnd = Math.random, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, abs = Math.abs, PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
const O = XX.mzBoss = { v: 1, tune: {
  stuck: 4, stuckMul: 1.35, call: .5,                                                   // 力士：纏住幾秒、那時多受的傷、剩多少血時叫人
  at: [.66, .33], rise: 3.4, bell: 7, inT: 1.1, hold: 8, out: 2.2, ebb: 6, ebbMul: 1.35, gap: [15, 20], first: 5, again: 2.7,      // 血相：兩次換段；鐘響到水來、漲、停、退、擱淺；兩次潮的間隔
  low: 1.15, high: .62                                                                    // 水淹過下臺／上臺多高（公尺）
} }, TU = O.tune;
const MD = () => XX.modi, fx = (k, o) => { try { return FX[k] ? FX[k](o) : null; } catch (e) { return null; } }, burst = (x, y, z, r, el, k) => { try { FX.burst(x, y, z, r, el, k); } catch (e) { /* fx */ } }, toast = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } };
const float = (e, t, c, s) => { try { XX.ui.floatText(e.x, e.y + e.h + .5, e.z, t, c, s || 1); } catch (er) { /* hud */ } }, snd = (k, x, z, v) => { try { if (O.sound) O.sound(k, x, z, v); } catch (e) { /* sound */ } }, shake = (v, x, z) => { try { const d = hyp(P.x - x, P.z - z); if (d < 30) HIT.shake = max(HIT.shake || 0, v * (1 - d / 34)); } catch (e) { /* hit */ } };
const busy = () => typeof parts !== 'undefined' && parts.length > 1800, mote = (x, y, z, vx, vy, vz, c, s, k, life) => { if (typeof spawnPart === 'function' && !busy()) spawnPart(x, y, z, vx, vy, vz, c, s, 1, life || 1, k || 3); };
const hinted = new Set(), hint = (k, t) => { if (hinted.has(k)) return; hinted.add(k); toast(t); };
const PIL = []; for (let k = 0; k < 6; k++) { const a = (k + .5) / 6 * TAU; PIL.push([sin(a) * 12.5, 34 + cos(a) * 12.5, 1]); }
O.pillars = () => { const M = MD(), T = M && M.run; const L = T && T.F.pillars; return L ? L.map(p => Array.isArray(p) ? p : [p.x, p.z, p.r]) : PIL; };
// from 不帶五行：不然土的首領站在土地上會多打一成，12／18／25 就不準了
const big = (e, S0, o) => { const h = MD().big(Object.assign({ from: { x: e.x, z: e.z }, element: 'holy_zen', wind: e.windDur }, o)); S0.push(h); return h; };

// ===============================================================================================================
// 鎮獄力士：拳（一般）、砸地、橫掃、擲鍊。擲鍊碰到柱子就纏住，四秒動不了
// ===============================================================================================================
function laySlam(e, base, f, S0) { const a = e.ayaw, d = 2.6 * e.sc, x = e.x + sin(a) * d, z = e.z + cos(a) * d; e.ax = x; e.az = z; big(e, S0, { k: 1, x, z, r: 6.2, kb: 6, onStrike: () => { burst(x, e.y + .2, z, 3.4, 'earth', 1.2); snd('slam', x, z); shake(.55, x, z); } });
  if ((e.phase | 0) > 1) for (let i = 0; i < 5; i++) { const y = a + (i + .5) / 5 * TAU; big(e, S0, { k: 0, shape: 'line', x: x + sin(y) * 3, z: z + cos(y) * 3, yaw: y, len: 12, w: 1.7, wind: e.windDur + 1.05, kb: 2, onStrike: () => { for (let j = 0; j < 4; j++) burst(x + sin(y) * (5 + j * 2.6), e.y + .1, z + cos(y) * (5 + j * 2.6), 1.1, 'earth', .7); if (!i) snd('crack', x, z); } }); } }      // 後半場：地裂成五道，站在兩道之間
function laySweep(e, base, f, S0) { e.wdL = 9.6; big(e, S0, { k: 0, shape: 'cone', x: e.x, z: e.z, yaw: e.ayaw, r: 10, angle: 205, kb: 7 }); }      // 背後是安全的
O.reach = (e, yaw, len, w) => { const M = MD(), s = M && M.live; if (!s) return null; let b = null, bt = len + .6; const fs = sin(yaw), fc = cos(yaw); for (const p of O.pillars()) { const dx = p[0] + s.x - e.x, dz = p[1] + s.z - e.z, t = dx * fs + dz * fc, q = abs(dx * fc - dz * fs), r = p[2] || 1; if (t > r + 1.2 && t < bt && q < w * .5 + r * .75) { bt = t; b = { x: p[0] + s.x, z: p[1] + s.z, r, t }; } } return b; };
function layThrow(e, base, f, S0) { const L = 17, w = 2.2, p = O.reach(e, e.ayaw, L, w); e.wrap = null; e.wdL = p ? p.t : L; e.wrapNext = p ? { x: p.x, z: p.z, r: p.r, y: e.y } : null; if (p) e.recDur = TU.stuck * (e.phase > 1 ? .9 : 1);
  big(e, S0, { k: 1, shape: 'line', x: e.x, z: e.z, yaw: e.ayaw, len: p ? max(3, p.t - p.r) : L, w, kb: 5 }); if (p) { const c = fx('circle', { x: p.x, z: p.z, r: p.r + 1.1, style: 0, sides: 6, petals: 6, element: 'metal', dur: e.windDur, a: .7, rot: 1 }); if (c) S0.push({ cancel() { c.dead = true; } }); } }      // 會纏上的那根柱子腳下亮一圈
ES.types.mz_warden = { id: 'mz_warden', name: '鎮獄力士', element: 'earth', hp: 2.3, atk: 1.35, def: 1.6, mdef: 1.2, speed: 3.3, r: 1.0, h: 3.25, aggro: 34, reach: 2.7, stride: 1.25, model: 'mzwarden', mz: true, sa: 3, dieT: 4.2, dieDis: .8, attacks: [
  { id: 'punch', anim: 'punch', shape: 'cone', min: 0, max: 3.4, cd: 2.4, wind: .95, act: .2, rec: .75, mult: 1, r: 3.9, angle: 95, lunge: .8, kb: 4, w8: 1.3 },
  { id: 'slam', anim: 'slam', shape: 'none', at: 'self', min: 0, max: 5.2, cd: 9, wind: 1.55, act: .24, rec: 1.3, mult: 2, w8: 1.2, lay: laySlam },
  { id: 'sweep', anim: 'sweep', shape: 'none', at: 'self', min: 0, max: 6.6, cd: 10, wind: 1.5, act: .5, rec: 1.15, mult: 2, w8: 1.2, lay: laySweep },
  { id: 'throw', anim: 'throw', shape: 'none', min: 3.4, max: 14, cd: 7.5, wind: 1.6, act: .3, rec: 1.5, mult: 2, w8: 2.2, lay: layThrow },
  { id: 'call', anim: 'roar', shape: 'none', at: 'self', min: -1, max: -9, cd: 1, wind: 1.7, act: .3, rec: .6, mult: 0, w8: 0 }] };
function wardenHit(dmg) { return this.wrap && this.state === 'recover' ? dmg * TU.stuckMul : dmg; }
function wardenTick(e, dt) {
  const s = e.state, a = e.cur;
  if (e.alive === false) { e.wrap = null; return; }
  if (a && a.id === 'throw') {
    if (s === 'windup') { e.whT = (e.whT || 0) - dt; if (e.whT <= 0) { e.whT = lerp(.62, .30, clamp(e.stT / e.windDur, 0, 1)); snd('whirl', e.x, e.z, .5 + .5 * e.stT / e.windDur); } }
    else if (s === 'strike' && e.did !== 'throw') { e.did = 'throw'; snd('throw', e.x, e.z); }
    else if (s === 'recover' && e.wrapNext) { e.wrap = e.wrapNext; e.wrapNext = null; const w = e.wrap; burst(w.x, e.y + 1.6, w.z, 1.8, 'metal', 1); snd('wrap', w.x, w.z); shake(.3, w.x, w.z); float(e, '鍊子纏住了', '#ffe2a4', 1.25); hint('wrap', '鍊子纏在柱子上，他一時走不開。趁現在。'); }
    else if (s === 'recover' && e.wrap) { e.whT = (e.whT || 0) - dt; if (e.whT <= 0) { e.whT = 1.0; snd('tug', e.x, e.z, .8); } }
  } else if (a && a.id === 'sweep') { if (s === 'strike' && e.did !== 'sweep') { e.did = 'sweep'; snd('throw', e.x, e.z); shake(.25, e.x, e.z); } }
  else if (a && a.id === 'call') { if (s === 'windup' && e.did !== 'call0') { e.did = 'call0'; float(e, '他拉響了鍊子', '#ffd9a0', 1.1); snd('call', e.x, e.z); } else if (s === 'strike' && e.did !== 'call') { e.did = 'call'; fx('ring', { x: e.x, y: e.y + .2, z: e.z, r: 12, element: 'metal', dur: .9 }); if (!e.rep && MD().run && MD().run.F.G.h4) MD().wake('h4'); } }
  if (s !== 'windup' && s !== 'strike' && s !== 'recover') { if (e.wrap) snd('drop', e.x, e.z); e.wrap = e.wrapNext = null; e.did = ''; }
  if (!e.rep && (e.phase | 0) < 2 && e.hp < e.hpMax * TU.call && s === 'chase') { e.phase = 2; XX.emit('bossPhase', e, 2); go(e, 'call'); }
}
const go = (e, id) => { const i = e.T.attacks.findIndex(a => a.id === id); if (i >= 0 && O.start) O.start(e, i); };
O.start = (e, i) => { if (e.rep || !e.alive) return; N.cancel && N.cancel(e); e.dist = hyp(P.x - e.x, P.z - e.z); N.attack(e, i); };

// ===============================================================================================================
// 血相：一 退潮，在島上；二 漲潮，下臺會淹，往高處走，潮退時她擱淺；三 倒潮，先高後低輪著淹
// ===============================================================================================================
const G = () => MD().pool, TD = O.tide = { on: false, mode: '', kind: 'low', t: 0, lo: 0, hi: 0, n: 0, next: 0 };      // lo、hi 0…1：下臺、上臺的水位。畫水的人讀這幾個數；mode bell in hold out
const loc = o => { const s = MD().live; return [o.x - s.x, o.y - s.y, o.z - s.z]; }, gy = (x, z) => { const s = MD().live; return s.y + (hyp(x, z) > G().isle && hyp(x, z) < G().pool ? .1 : G().h(x, z)); };
const lowSafe = p => { const q = loc(p); return q[1] > TU.low + .1; }, highSafe = p => { const q = loc(p); return q[1] < 3.2; };
const pool = (e, S0, o) => big(e, S0, Object.assign({ element: 'holy_zen' }, o));
function layFan(e, base, f, S0) { const n = 6, off = e.ayaw, y = e.gy0; const set = (o, w) => { for (let i = 0; i < n; i++) pool(e, S0, { k: 0, shape: 'line', x: e.x, z: e.z, y, yaw: o + i * TAU / n, len: 16, w: 2.1, wind: w, kb: 3, onStrike: () => { fx('beam', { x0: e.x, y0: y + 1.2, z0: e.z, x1: e.x + sin(o + i * TAU / n) * 15, y1: y + .5, z1: e.z + cos(o + i * TAU / n) * 15, w: 1.5, style: 1, dur: .4, a: .8, c1: [1, .93, .86], c2: [.95, .34, .30], c3: [1, .72, .6] }); if (!i) snd('sleeve', e.x, e.z); } }); }; set(off, e.windDur); if ((e.stage | 0) > 1) set(off + PI / n, e.windDur + 1.15); }      // 六道水袖，中間留著空；第二段起再轉半格補一次
function layPearl(e, base, f, S0) { const n = 3 + (e.stage | 0), y = f.y; for (let i = 0; i < n; i++) { const q = i * .5, a = seed(f, i) * TAU, r = i ? 1.6 + 1.5 * (i % 2) : 0, x = f.x + (f.vx || 0) * q * .8 + sin(a) * r, z = f.z + (f.vz || 0) * q * .8 + cos(a) * r; pool(e, S0, { k: 0, x, z, y, r: 2.6, wind: e.windDur + i * .42, kb: 2, onStrike: () => { fx('pillar', { x, y, z, r: 1.1, taper: .3, h: 5, style: 1, dur: .6, a: .8, c1: [1, .92, .86], c2: [.9, .30, .28], c3: [1, .7, .6] }); drops(x, y, z, 1.6, 10); snd('drop2', x, z); } }); } }
function layCrush(e, base, f, S0) { const x = f.x, z = f.z, y = f.y; e.ax = x; e.az = z; pool(e, S0, { k: 2, x, z, y, r: 6.8, wind: max(1.9, e.windDur), kb: 8, onStrike: () => { burst(x, y + .3, z, 4.4, 'danger', 1.2); drops(x, y, z, 5, 26); snd('crush', x, z); shake(.6, x, z); } }); }
function laySweep2(e, base, f, S0) { pool(e, S0, { k: 1, shape: 'cone', x: e.x, z: e.z, y: f.y, yaw: e.ayaw, r: 17, angle: 58, kb: 5, onStrike: () => snd('sleeve', e.x, e.z) }); }
const seed = (F, k) => { const a = sin(Math.round(F.x * 100) * .129898 + Math.round(F.z * 100) * .78233 + k * 3.7) * 43758.5453; return a - Math.floor(a); };
function drops(x, y, z, r, n) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r; mote(x + cos(a) * d, y + rnd() * .5, z + sin(a) * d, cos(a) * .5, 1.6 + rnd() * 3, sin(a) * .5, rnd() < .3 ? [1, .72, .58] : [.62, .10, .11], .05 + rnd() * .07, 3, 1.1 + rnd()); } }
ES.types.mz_shade = { id: 'mz_shade', name: '血相', element: 'water', hp: 2.4, atk: 1.35, def: 1.1, mdef: 1.6, speed: 4.6, r: .95, h: 4.5, aggro: 60, reach: 4, stride: 3, model: 'mzshade', mz: true, sa: 3, hover: .01, dieT: 5, dieDis: .55, drive: shadeDrive, attacks: [
  { id: 'brush', anim: 'brush', shape: 'cone', min: 0, max: 5, cd: 2.6, wind: .95, act: .26, rec: .7, mult: 1, r: 5.6, angle: 110, kb: 2, w8: 1.4 },
  { id: 'fan', anim: 'fan', shape: 'none', at: 'self', min: 0, max: 14, cd: 9, wind: 1.6, act: .3, rec: 1.2, mult: 2, w8: 1.3, lay: layFan },
  { id: 'pearl', anim: 'pearl', shape: 'none', at: 'self', min: 0, max: 30, cd: 7.5, wind: 1.3, act: .5, rec: 1.2, mult: 2, w8: 1.4, lay: layPearl },
  { id: 'crush', anim: 'crush', shape: 'none', at: 'self', min: 0, max: 24, cd: 15, wind: 1.95, act: .3, rec: 1.5, mult: 2, w8: 1.2, lay: layCrush, when: e => (e.stage | 0) > 1 },
  { id: 'wave', anim: 'sweep', shape: 'none', at: 'self', min: 0, max: 17, cd: 5, wind: 1.5, act: .4, rec: .9, mult: 2, w8: 3, lay: laySweep2, when: e => TD.on && TD.mode !== 'out' },
  { id: 'bell', anim: 'bell', shape: 'none', at: 'self', min: -1, max: -9, cd: 1, wind: 1.7, act: .4, rec: .5, mult: 0, w8: 0 }] };
function shadeHit(dmg) { return this.ebb > .5 ? dmg * TU.ebbMul : dmg; }
// 走到哪裡：平時在島上與最近的臺邊之間；鐘響後滑到靠近玩家的那一段下臺（低潮）或回到下面（高潮）；擱淺時不動
function shadeGoal(e, f) {
  const s = MD().live, x = f.x - s.x, z = f.z - s.z, r = hyp(x, z) || .01, a = Math.atan2(x, z), g = G();
  if (TD.on && TD.kind === 'low') return TD.mode === 'bell' ? [a + .10, clamp(r, 30, 35.5)] : [a, TD.mode === 'out' ? 34 : 36.1];
  if (TD.on) return [a, r > 38 ? 34 : clamp(r - 4, 2, 34)];
  if (r < g.isle + 3) return [a, max(0, r - 4.2)]; if (r > g.wall - .6) return [a, 35.8]; return [a, max(r - 4.4, 0) < g.pool ? (e.stage > 1 ? max(r - 4.4, g.pool + .5) : clamp(r - 4.4, 0, g.pool - 1)) : r - 4.4];
}
function shadeDrive(e, dt, f, kb) {
  if (e.riseT > 0 || e.ebb > .02) { e.cdG = max(e.cdG || 0, now() + .3); return true; }
  const s = MD() && MD().live; if (!s || !G()) return false; const g = shadeGoal(e, f), tx = s.x + sin(g[0]) * g[1], tz = s.z + cos(g[0]) * g[1], dx = tx - e.x, dz = tz - e.z, d = hyp(dx, dz);
  if (d > .35) { const v = e.T.speed * (d > 9 ? 2.6 : d > 4 ? 1.5 : 1) * dt, k = min(1, v / d); e.x += dx * k; e.z += dz * k; e.gx = e.x; e.gz = e.z; e.mvT = min(1, d / 4); }
  const face = Math.atan2(f.x - e.x, f.z - e.z); let q = (face - e.yaw) % TAU; if (q > PI) q -= TAU; else if (q < -PI) q += TAU; e.yaw += q * min(1, dt * 5);
  return d > 12;      // 還遠就先趕路，近了才出手
}
const tideAt = (y, r) => { const g = G(); return r < g.wall ? max(lerp(g.water, TU.low, TD.lo), g.tide && !TD.on ? g.tide.level : -99) : TD.hi > .01 ? g.up + TU.high * TD.hi : -99; };
O.waterAt = r => G() ? tideAt(0, r) : -99;
function tideStart(e, kind) { TD.on = true; TD.mode = 'bell'; TD.kind = kind; TD.t = 0; TD.n++; TD.hitT = 0; e.belled = true; snd(kind === 'low' ? 'bellLow' : 'bellHigh', e.x, e.z, 1); toast(kind === 'low' ? '鐘聲很低。水要上來了，往高處走。' : '鐘聲很亮。水往高處倒流，下來。'); XX.emit('mzTide', 'bell', kind); TD.sent = false; }
function flood(e, half) { const lo = TD.kind === 'low', ok = lo ? lowSafe(P) : highSafe(P), m = MD(); if (ok || XX.state !== 'play') return; C.enemyStrike({ shape: 'circle', x: P.x, z: P.z, y: P.y, r: 3, delay: .02, quiet: true, element: 'water', dmg: m.bigDmg(half ? 0 : 1, 'water') * (half ? .5 : 1), kb: 0, from: null }); drops(P.x, P.y, P.z, 1.4, 12); snd('crush', P.x, P.z); }
function tideTick(e, dt) {
  if (!TD.on) { const k = min(1, dt * 1.2); TD.lo -= TD.lo * k; TD.hi -= TD.hi * k; if (e && e.alive && !e.rep && (e.stage | 0) > 1 && !(e.ebb > .02) && !(e.riseT > 0)) { TD.next -= dt; if (TD.next <= 0 && e.state === 'chase') { TD.next = 99; O.start(e, 5); } } return; }
  TD.t += dt; const lo = TD.kind === 'low', T = TD.t; let k = 0;
  if (TD.mode === 'bell') { k = .56 * sst(0, TU.bell, T); if (T >= TU.bell) { TD.mode = 'in'; TD.t = 0; snd('tide', P.x, P.z, 1); shake(.3, P.x, P.z); XX.emit('mzTide', 'in', TD.kind); } }
  else if (TD.mode === 'in') { k = .56 + .44 * sst(0, TU.inT, T); if (T >= TU.inT) { TD.mode = 'hold'; TD.t = 0; TD.hitT = TU.again; flood(e, false); } }
  else if (TD.mode === 'hold') { k = 1; TD.hitT -= dt; if (TD.hitT <= 0) { TD.hitT = TU.again; flood(e, true); } if (T >= TU.hold || !e || !e.alive) { TD.mode = 'out'; TD.t = 0; XX.emit('mzTide', 'out', TD.kind); } }
  else { k = 1 - sst(0, TU.out, T); if (T >= TU.out) { TD.on = false; TD.mode = ''; TD.next = TU.gap[0] + rnd() * (TU.gap[1] - TU.gap[0]); if (e && e.alive && lo) { e.ebbT = TU.ebb; N.cancel && N.cancel(e); snd('ebb', e.x, e.z); float(e, '擱淺', '#ffdcc0', 1.3); hint('ebb', '潮退了，她擱在下臺上。下去打。'); } XX.emit('mzTide', 'done', TD.kind); } }
  if (lo) { TD.lo = k; TD.hi = max(0, TD.hi - dt); } else { TD.hi = TD.mode === 'bell' ? 0 : TD.mode === 'in' ? (k - .56) / .44 : k; TD.up = TD.mode === 'bell' ? T / TU.bell : TD.mode === 'out' ? k : 1; TD.lo = max(0, TD.lo - dt); } if (lo) TD.up = 0;
}
function shadeTick(e, dt) {
  const s = MD().live; if (!s) return;
  if (e.wake === false && !e.aggro) { e.rise = 0; e.riseT = 0; e.invuln = 1; }
  else if (e.rise == null || e.rise < 1) { if (!(e.riseT > 0) && !(e.rise > 0)) { e.riseT = TU.rise; e.rise = .001; snd('rise', e.x, e.z); } e.riseT = max(0, e.riseT - dt); e.rise = 1 - e.riseT / TU.rise; e.invuln = e.rise < .9 ? 1 : 0; if (rnd() < dt * 40) { const a = rnd() * TAU, r = 1.2 + rnd() * 3.4 * (1 - e.rise) + .5; mote(e.x + sin(a) * r, s.y + .35, e.z + cos(a) * r, -cos(a) * 1.6, 1.4 + rnd() * 2.4, sin(a) * 1.6, [.66, .12, .12], .06 + rnd() * .07, 3, 1.6); } if (e.riseT <= 0) { e.rise = 1; e.invuln = 0; TD.next = 9e9; fx('ring', { x: e.x, y: s.y + .4, z: e.z, r: 13, element: 'danger', dur: 1.1 }); } }
  e.ebbT = max(0, (e.ebbT || 0) - dt); const eb = e.ebbT > .5 ? 1 : 0; e.ebb = clamp((e.ebb || 0) + (eb ? dt * 1.6 : -dt * 1.8), 0, 1);
  // 站在水上或地上，取高的
  const x = e.x - s.x, z = e.z - s.z, r = hyp(x, z), g0 = max(gy(x, z), s.y + (e.alive === false ? -9 : tideAt(0, r) + .05), s.y - 1.4), y = g0 + (e.rise < 1 ? (e.rise - 1) * 5.2 : 0); e.gy0 = max(gy(x, z), s.y); e.fy = e.fy == null || e.rise < 1 ? y : e.fy + (y - e.fy) * min(1, dt * 3.5); e.y = e.fy; e.top = e.y + e.h;
  if (e.alive === false) return;
  if (e.rise >= 1 && !e.rep) { const h = e.hp / e.hpMax, want = h < TU.at[1] ? 3 : h < TU.at[0] ? 2 : 1; if (want > (e.stage | 0) && e.state === 'chase' && !TD.on) { const was = e.stage | 0; e.stage = e.phase = was ? was + 1 : 1; if (was) { XX.emit('bossPhase', e, e.stage); TD.next = TU.first; TD.k3 = 0; fx('ring', { x: e.x, y: e.gy0 + .3, z: e.z, r: 16, element: 'danger', dur: 1.2 }); snd('rise', e.x, e.z); float(e, e.stage === 2 ? '漲潮' : '倒潮', '#ffd8c4', 1.4); } } }
  const a = e.cur; if (a && a.id === 'bell') { if (e.state === 'strike' && !e.rang) { e.rang = 1; if (!e.rep) tideStart(e, e.stage > 2 && !(TD.k3 = (TD.k3 | 0) ^ 1) ? 'low' : e.stage > 2 ? 'high' : 'low'); } } else e.rang = 0;
  if (a && a.id === 'crush' && e.state === 'windup' && rnd() < dt * 26) { const q = rnd() * TAU, d = 6.8 * Math.sqrt(rnd()); mote(e.ax + sin(q) * d, P.y + .1, e.az + cos(q) * d, 0, 1.2 + rnd() * 2, 0, [.9, .42, .34], .05, 3, 1.1); }
  if (e.rise > .5 && rnd() < dt * (e.ebb > .4 ? 14 : 7)) { const q = rnd() * TAU, d = .5 + rnd() * 1.6; mote(e.x + sin(q) * d, e.y + .1 + rnd() * 2.8, e.z + cos(q) * d, 0, .5 + rnd() * .8, 0, rnd() < .25 ? [1, .74, .6] : [.55, .09, .10], .035 + rnd() * .05, 3, 1.8); }
}
function reset() { TD.on = false; TD.mode = ''; TD.lo = TD.hi = TD.up = 0; TD.next = 9e9; TD.k3 = 0; }
O.reset = reset;

// ===============================================================================================================
// 掛上樓層
// ===============================================================================================================
const live = [], mine = e => { if (e.type === 'mz_warden') { e.takeHit = wardenHit; e.phase = 1; } else { e.takeHit = shadeHit; e.stage = 0; e.phase = 1; e.rise = e.wake === false ? 0 : null; e.riseT = 0; e.fy = null; } e.noKb = true; e.ccImmune = true; if (!live.includes(e)) live.push(e); };
XX.on('enemySpawn', e => { if (e && (e.type === 'mz_warden' || e.type === 'mz_shade')) mine(e); });
const each = dt => { for (let i = live.length - 1; i >= 0; i--) { const e = live[i]; if (!ES.list.includes(e)) { live.splice(i, 1); continue; } if (e.type === 'mz_warden') wardenTick(e, dt); else if (MD() && MD().live && G()) shadeTick(e, dt); } };
XX.onReady(() => {
  const M = MD(); if (!M || !M.floor) return;
  M.floor('well', 1, { warm: ['mzwarden'], groups: [{ id: 'boss', name: '鎮獄力士', title: '迎客廊的守門人', list: [['mz_warden', 1, { scale: 1.1 }]] }], tick: dt => each(dt),
    enter: () => { try { KIT.want('mzwarden'); } catch (e) { /* kit */ } }, fall: (T, why) => { if (why === 'dead') live.length = 0; }, leave: () => { live.length = 0; } });
  M.floor('well', 8, { warm: ['mzshade'], groups: [{ id: 'boss', name: '血相', title: '池水裡站起來的影子', asleep: true, near: 60, at: [[0, 2, PI]], list: [['mz_shade', 1, { scale: 1 }]] }],
    tick: (dt, T) => { each(dt); tideTick(live.find(e => e.type === 'mz_shade' && e.alive), dt); const B = T.F.G && T.F.G.boss; if (B && B.st === 'up' && hyp(P.x - M.live.x, P.z - M.live.z) < G().isle + 1.5 && !P.air) M.wake('boss'); },      // 踏上島，他就起來
    enter: () => { reset(); try { KIT.want('mzshade'); } catch (e) { /* kit */ } }, fall: (T, why) => { if (why === 'dead') { reset(); live.length = 0; } }, leave: () => { reset(); live.length = 0; }, bossDown: () => { TD.on = false; } });
}, 'mzBoss');
O.live = live; O.tideStart = k => { const e = live.find(q => q.type === 'mz_shade'); if (e) tideStart(e, k || 'low'); };
