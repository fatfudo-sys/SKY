// 99-sx-fb-w3-2-fight.js — 萬骨洞前兩位首領的打法：骨面雙使 wb_whip＋wb_hammer（第四廳）、萬骨血傀 wb_titan（祭壇）。身體在 w3-1，幡靈與聲音、畫面在 w3-3。
//   · 重招用 MD.big（12／18／25%，預警照難度，不短於 .9 秒）在 lay 裡鋪；普通招走 70-enemies 的表。
//   · 雙使共用一條命：打誰都算在同一條血上。靠近時互相補血，被拉開 7 公尺以上時多受四成傷。鎚子劈完一條線會卡在地上五秒：這時把鞭使引開，或趁機打扛鎚的。
//   · 血傀的兩面膝盤各有自己的耐打；都碎了他就跪下六秒，胸口打得進去。先碎左膝，他會當場倒下；先碎右膝，他會撐兩秒。
//   API XX.wbBoss { tune, live, big… }。說明：docs/modules/fuben-boss.md
const XX = window.XX, ES = XX && XX.enemySys, C = XX && XX.combat, KIT = XX && XX.mobKit, MD = XX && XX.modi; if (!ES || !ES.net || !C || !MD || !MD.fires || !XX.fuben || !KIT || !KIT.defs.wbTitan) return;
const P = S.player, FX = XX.fx || {}, N = ES.net, now = N.now, rnd = Math.random, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, abs = Math.abs, PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const O = XX.wbBoss = { v: 1, show: { decals: [] }, tune: {
  near: 5.2, heal: .0026, apart: 7, apartMul: 1.4, tired: 9, stuck: 5, r0: 3.5, r1: 8.6,          // 雙使：多近會補血、每秒補多少、拉開多遠、多受幾倍、分開幾秒後鞭使會走回去、鞭圈的內外
  knee: .062, kneel: 6, prop: 2, chest: 1.6,                                               // 血傀：一面膝盤的耐打（占血量）、跪幾秒、先右後左時撐幾秒、跪下時受的傷
  rise: 3.6
} }, TU = O.tune;
const fx = (k, o) => { try { return FX[k] ? FX[k](o) : null; } catch (e) { return null; } }, burst = (x, y, z, r, el, k) => { try { FX.burst(x, y, z, r, el, k); } catch (e) { /* fx */ } }, toast = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } };
const float = (e, t, c, s) => { try { XX.ui.floatText(e.x, e.y + e.h + .5, e.z, t, c, s || 1); } catch (er) { /* hud */ } }, snd = (k, x, z, v) => { try { if (O.sound) O.sound(k, x, z, v); } catch (e) { /* sound */ } }, shake = (v, x, z) => { try { const d = hyp(P.x - x, P.z - z); if (d < 30) HIT.shake = max(HIT.shake || 0, v * (1 - d / 34)); } catch (e) { /* hit */ } };
const mote = (x, y, z, vx, vy, vz, c, s, k, life) => { if (typeof spawnPart === 'function' && !(typeof parts !== 'undefined' && parts.length > 1500)) spawnPart(x, y, z, vx, vy, vz, c, s, 1, life || 1, k || 3); };
const hinted = new Set(), hint = (k, t) => { if (hinted.has(k)) return; hinted.add(k); toast(t); };
const big = (e, S0, o) => { const h = MD.big(Object.assign({ from: { x: e.x, z: e.z }, element: 'holy_zen', wind: e.windDur }, o)); S0.push(h); return h; };
const COLD = { c1: [.86, 1, .95], c2: [.20, .82, .62], c3: [.45, 1, .82] };
O.kit = { fx, burst, toast, float, snd, shake, mote, hint, clamp, lerp, COLD };

// 地上的記號：w3-3 每幀畫 O.show.decals。{ kind 'ring' | 'shadow', x, y, z, r0, r1, t0, t1, … }
const decal = d => { O.show.decals.push(d); return { cancel() { d.dead = true; } }; };
// 三段：剩三分之二、三分之一時各換一次；最後一段各招的間隔短三成
const phaseOf = e => e.hp > e.hpMax * .66 ? 1 : e.hp > e.hpMax * .33 ? 2 : 3, hurry = (e, dt) => { for (const k in e.cds) e.cds[k] -= dt * .4; };
// 時間到了才算的事（跟著招式取消）
const LATER = []; const later = (e, S0, sec, fn) => { const q = { t: now() + sec, fn, dead: false, cancel() { this.dead = true; } }; LATER.push(q); if (S0) S0.push(q); return q; };
const laterTick = () => { const t = now(); for (let i = LATER.length - 1; i >= 0; i--) { const q = LATER[i]; if (q.dead) LATER.splice(i, 1); else if (t >= q.t) { LATER.splice(i, 1); try { q.fn(); } catch (er) { XX.logErr && XX.logErr('wbBoss.later', er); } } } };
// 圈形的大招：外圈打得到，內圈打不到
function ringHit(e, S0, k, r0, r1, wind) {
  wind = max(wind, MD.DIF[MD.run ? MD.run.dif : 0].warn); const x = e.x, z = e.z, y = e.y; S0.push(decal({ kind: 'ring', x, y, z, r0, r1, t0: now(), t1: now() + wind }));
  later(e, S0, wind, () => { fx('ring', { x, y: y + .3, z, r: r1 + 1, dur: .5, a: 1.2, ...COLD }); shake(.2, x, z); const d = hyp(P.x - x, P.z - z), ok = d > r0 + .1 && d < r1 + .3 && abs(P.y - y) < 3.5; if (ok && !(MD.run && MD.run.dead)) C.enemyStrike({ shape: 'circle', x: P.x, z: P.z, y: P.y, r: 1.2, delay: .01, quiet: true, element: 'holy_zen', dmg: MD.bigDmg(k, 'holy_zen'), kb: 5, from: { x, z } }); });
}

// ===============================================================================================================
// 骨面雙使
// ===============================================================================================================
const heavy = e => { const m = e.mate; return !(m && m.alive && (m.state === 'windup' || m.state === 'strike') && m.cur && m.cur.lay) || (e.phase | 0) > 1; };      // 後半場才會同時出重招
function layRing(e, base, f, S0) { ringHit(e, S0, 1, TU.r0, TU.r1, e.windDur); hint('ring', '鞭子掃的是外圈。往他身邊靠，就打不到。'); }
function laySplit(e, base, f, S0) { const go = (yaw, w) => { const x = e.x, z = e.z; big(e, S0, { k: 1, shape: 'line', x, z, yaw, len: 13, w: 2.4, wind: w, kb: 5, onStrike: () => { for (let j = 0; j < 5; j++) burst(x + sin(yaw) * (2.4 + j * 2.4), e.y + .1, z + cos(yaw) * (2.4 + j * 2.4), 1.2, 'earth', .8); snd('split', x, z); shake(.45, x, z); } }); };
  go(e.ayaw, e.windDur); hint('split', '鎚子只劈一條線。往旁邊走一步。'); if ((e.phase | 0) > 1) later(e, S0, e.windDur + .06, () => { if (e.alive) go(Math.atan2(P.x - e.x, P.z - e.z), 1.2); }); }
const HUM = { mz: true, human: true, element: 'poison_yin', aggro: 30, sa: 3, dieT: 3.2, dieDis: .16, noKnock: true };
ES.types.wb_whip = Object.assign({ id: 'wb_whip', name: '骨面使・鞭', hp: 2.2, atk: 1.35, def: 1.2, mdef: 1.2, speed: 4.9, r: .5, h: 2.02, reach: 6, keep: [5.6, 8.2], stride: 2.2, model: 'wbWhip', drive: whipDrive, attacks: [
  { id: 'lash', anim: 'slam', shape: 'line', min: 0, max: 9, cd: 2.3, wind: 1, act: .22, rec: .7, mult: 1, len: 9.6, w: 1.3, kb: 2, w8: 1.5 },
  { id: 'ring', anim: 'sweep', shape: 'none', at: 'self', min: 0, max: 9, cd: 9, wind: 1.65, act: .55, rec: 1.3, mult: 2, w8: 2, lay: layRing, when: heavy }] }, HUM);
ES.types.wb_hammer = Object.assign({ id: 'wb_hammer', name: '骨面使・鎚', hp: 2.2, atk: 1.45, def: 1.4, mdef: 1.1, speed: 3.0, r: .66, h: 2.24, reach: 2.7, stride: 1.8, model: 'wbHammer', attacks: [
  { id: 'swing', anim: 'sweep', shape: 'cone', min: 0, max: 3.3, cd: 2.8, wind: 1.05, act: .24, rec: .9, mult: 1.1, r: 3.9, angle: 125, lunge: .6, kb: 4, w8: 1.3 },
  { id: 'split', anim: 'slam', shape: 'none', min: 0, max: 10, cd: 12.5, wind: 1.6, act: .22, rec: 5, mult: 2, w8: 2.2, lay: laySplit, when: heavy },
  { id: 'whirl', anim: 'whirl', shape: 'circle', at: 'self', min: 0, max: 3.6, cd: 12, wind: 1.35, act: .6, rec: 1.4, mult: 1.1, r: 4.3, kb: 6, w8: .8 }] }, HUM);
// 鞭使：平常站在四到六公尺外；和同伴分開太久，會先走回去
function whipDrive(e, dt, f, kb) {
  const m = e.mate; if (!m || !m.alive || !(e.apT > TU.tired) || kb || m.stuckT > 0) return false; const dx = m.x - e.x, dz = m.z - e.z, d = hyp(dx, dz); if (d < 3.4) { e.apT = 0; return false; }
  const v = e.T.speed * 1.05 * dt; const x = e.x + dx / d * v, z = e.z + dz / d * v; if (MD.path.free(x, z)) { e.x = x; e.z = z; e.gx = x; e.gz = z; } else e.apT = 0; e.mvT = 1; const face = Math.atan2(dx, dz); let q = (face - e.yaw) % TAU; if (q > PI) q -= TAU; else if (q < -PI) q += TAU; e.yaw += q * min(1, dt * 7); return true;
}
function whipHit(dmg) { return this.apart ? dmg * TU.apartMul : dmg; }
// 扛鎚的挨打：同一下也算在共用的那條命上
function hammerHit(dmg, o) { const w = this.mate; if (!w || !w.alive) return dmg; const hp = w.hp, d = this.apart ? dmg * TU.apartMul : dmg; C.damageEnemy(w, Math.round(dmg), { element: o && o.element, slot: o && o.slot, dot: o && o.dot, silent: true, noFx: true }); return max(1, min(d, max(0, hp - w.hp) || 1)); }
function twinTick(e, dt) {
  if (e.type === 'wb_hammer') { const w = e.mate, st = e.alive !== false && e.state === 'recover' && e.cur && e.cur.id === 'split' ? max(0, e.recDur - e.stT) : 0, s0 = e.stuckT || 0; e.stuckT = st;      // 鎚子劈進地裡，拔不出來
    if (st > 0) { if (!(s0 > 0)) { float(e, '鎚子卡住了', '#ffe2a4', 1.15); hint('stuck', '鎚子卡住了。把另一個引開。'); } const hx = e.x + sin(e.yaw) * 2.1, hz = e.z + cos(e.yaw) * 2.1; if (st > .5 && (e.tugT = (e.tugT || 0) - dt) <= 0) { e.tugT = .8; dust(hx, e.y, hz, .7, 5); snd('stone', hx, hz, .35); } }
    if (!w || e.alive === false) return; if (w.alive) { e.hpMax = w.hpMax; e.hp = max(1, w.hp); } else { e.mate = null; e.hp = 1; C.damageEnemy(e, 9, { silent: true, noFx: true }); } return; }
  let m = e.mate; if (!m || !ES.list.includes(m) && m.alive) { m = e.mate = live.find(q => q.type === 'wb_hammer' && q.alive) || null; if (m) m.mate = e; } if (!e.alive) return;
  if (!m || !m.alive) return; const d = hyp(e.x - m.x, e.z - m.z), was = e.apart; e.apart = m.apart = d >= TU.apart - (was ? .8 : 0); e.apT = e.apart ? (e.apT || 0) + dt : max(0, (e.apT || 0) - dt * 2);
  if (e.apart && !was) { float(e, '分開了', '#ffe2a4', 1.25); float(m, '分開了', '#ffe2a4', 1.25); hint('apart', '兩個人離得遠，就護不住對方。趁現在。'); snd('snap', e.x, e.z); }
  const c = e.state !== 'idle' && d < TU.near && e.hp < e.hpMax; e.linkT = (e.linkT || 0) - dt; if (c) { e.hp = min(e.hpMax, e.hp + e.hpMax * TU.heal * dt); if (e.linkT <= 0) { e.linkT = .34; fx('beam', { x0: e.x, y0: e.y + 1.25, z0: e.z, x1: m.x, y1: m.y + 1.4, z1: m.z, w: .55, style: 1, dur: .42, a: .9, ...COLD }); for (const q of [e, m]) mote(q.x + (rnd() - .5) * .8, q.y + .5 + rnd(), q.z + (rnd() - .5) * .8, 0, 1 + rnd(), 0, [.45, 1, .8], .05, 5, .9); } hint('heal', '他們靠在一起，傷口就會合起來。把兩個人拉開。'); }
  const ph = phaseOf(e); if (ph > (e.phase | 0) && e.state === 'chase') { e.phase = m.phase = ph; XX.emit('bossPhase', e, ph); snd('flute', e.x, e.z); toast(ph < 3 ? '「一起上。」扛鎚的人終於開口了。' : '兩個人都在喘。鞭子越揮越急。'); } if (ph > 2) { hurry(e, dt); hurry(m, dt); }
  for (const q of [e, m]) { const a = q.cur; if (a && q.state === 'windup' && q.did !== a.id) { q.did = a.id; snd(a.id === 'ring' ? 'whirl' : a.id === 'split' ? 'lift' : 'creak', q.x, q.z, .8); } else if (a && q.state === 'strike' && q.did !== a.id + '!') { q.did = a.id + '!'; snd(q === e ? 'crack' : 'heavy', q.x, q.z); } else if (!a) q.did = ''; }
}

// ===============================================================================================================
// 萬骨血傀
// ===============================================================================================================
const side = (e, f) => { const dx = f.x - e.x, dz = f.z - e.z; return dx * cos(e.yaw) - dz * sin(e.yaw); };      // > 0：在他的左手邊（正對著他時，是你的右邊）
function fist(e, S0, k, x, z, r, w, arm) { const a = e.ayaw, sx = e.x + cos(a) * arm * 1.6, sz = e.z - sin(a) * arm * 1.6; S0.push(decal({ kind: 'shadow', x: sx, z: sz, x1: x, z1: z, y: e.y, r, t0: now(), t1: now() + w })); big(e, S0, { k, x, z, r, wind: w, kb: 5, onStrike: () => { burst(x, e.y + .2, z, r * .75, 'earth', 1.1); snd('slam', x, z); shake(.5, x, z); dust(x, e.y, z, r, 12); } }); }
function dust(x, y, z, r, n) { for (let i = 0; i < n; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r; mote(x + cos(a) * d, y + .1, z + sin(a) * d, cos(a) * 1.3, .8 + rnd() * 1.6, sin(a) * 1.3, [.62, .56, .45], .10 + rnd() * .10, 3, 1.2 + rnd() * .6); } }
function layPunch(e, base, f, S0) { const q = .75, vx = clamp(f.vx || 0, -6, 6), vz = clamp(f.vz || 0, -6, 6), n = (e.phase | 0) > 1 ? 3 : 2; for (let i = 0; i < n; i++) fist(e, S0, i ? 0 : 1, f.x + vx * q * i, f.z + vz * q * i, 3.1, e.windDur + i * .55, i & 1 ? -1 : 1); hint('punch', '影子比拳頭先到。看見地上變暗，就走開。'); }
function laySweep(s) { return (e, base, f, S0) => { const y = e.ayaw + s * 1.12; big(e, S0, { k: 1, shape: 'cone', x: e.x, z: e.z, yaw: y, r: 10.5, angle: 168, kb: 7, onStrike: () => { snd('heavy', e.x, e.z); shake(.35, e.x, e.z); for (let i = 0; i < 7; i++) dust(e.x + sin(y - 1.2 + i * .4) * 7.5, e.y, e.z + cos(y - 1.2 + i * .4) * 7.5, 1.4, 3); } }); hint('sweep', '他一次只掃得到一邊。從他身前繞到另一邊去。'); }; }
const seed = (F, k) => { const a = sin(Math.round(F.x * 100) * .129898 + Math.round(F.z * 100) * .78233 + k * 3.7) * 43758.5453; return a - Math.floor(a); };
function layQuake(e, base, f, S0) {
  const L = MD.live, n = 5, D = []; e.fs = D; for (let i = 0; i < n; i++) { let x = f.x, z = f.z; if (i) { const a = seed(f, i) * TAU, r = 3.4 + 3.2 * seed(f, i + 9); x += sin(a) * r; z += cos(a) * r; } const dx = x - L.x, dz = z - (L.z + 40), d = hyp(dx, dz); if (d > 13.6) { x = L.x + dx / d * 13.6; z = L.z + 40 + dz / d * 13.6; } const w = e.windDur + .15 + i * .32, y = MD.ground(x, z); D.push([x, z, now() + w, y]); S0.push(decal({ kind: 'dust', x, y, z, r: 2.3, t0: now(), t1: now() + w }));
    big(e, S0, { k: 0, x, z, y, r: 2.4, wind: w, kb: 3, onStrike: () => { burst(x, y + .2, z, 1.7, 'earth', .9); snd('stone', x, z); shake(.22, x, z); dust(x, y, z, 2, 8); } }); }
  S0.push({ cancel() { if (e.fs === D) e.fs = null; } }); hint('quake', '洞頂在掉灰。灰落下來的地方，石頭也會落下來。');
}
ES.types.wb_titan = { id: 'wb_titan', name: '萬骨血傀', element: 'earth', hp: 2.5, atk: 1.4, def: 1.5, mdef: 1.3, speed: 2.5, r: 1.02, h: 3.12, aggro: 60, reach: 2.5, stride: 1.05, model: 'wbTitan', mz: true, sa: 3, dieT: 6.5, dieDis: .70, drive: titanDrive, attacks: [
  { id: 'swat', anim: 'swat', shape: 'cone', min: 0, max: 3, cd: 3.2, wind: 1.1, act: .24, rec: .9, mult: 1.1, r: 3.4, angle: 95, kb: 5, w8: 1 },
  { id: 'punch', anim: 'punch', shape: 'none', at: 'self', min: 0, max: 9, cd: 7, wind: 1.6, act: 1.05, rec: 1.2, mult: 2, w8: 1.7, lay: layPunch },
  { id: 'sweepL', anim: 'sweepL', shape: 'none', at: 'self', min: 0, max: 6.4, cd: 9, wind: 1.65, act: .45, rec: 1.2, mult: 2, w8: 1.7, lay: laySweep(1), when: e => side(e, P) > 0 },
  { id: 'sweepR', anim: 'sweepR', shape: 'none', at: 'self', min: 0, max: 6.4, cd: 9, wind: 1.65, act: .45, rec: 1.2, mult: 2, w8: 1.7, lay: laySweep(-1), when: e => side(e, P) <= 0 },
  { id: 'quake', anim: 'quake', shape: 'none', at: 'self', min: 0, max: 16, cd: 12, wind: 1.7, act: .4, rec: 1.9, mult: 2, w8: 1.3, lay: layQuake }] };
function titanDrive(e) { if (e.rise < 1 || e.kn > .02 || e.knT > 0 || e.prT > 0) { e.cdG = max(e.cdG || 0, now() + .4); return true; } return false; }
function titanHit(dmg, o) {
  if (this.knT > 0) return dmg * TU.chest; if (this.prT > 0 || o && o.dot) return dmg; const L = side(this, P) > 0, k = L && !this.kL ? 'L' : !L && !this.kR ? 'R' : this.kL ? 'R' : 'L', own = (k === 'L') === L; this['h' + k] = (this['h' + k] || 0) + dmg * (own ? 1 : .5); this.lastK = k; return dmg;
}
function titanTick(e, dt) {
  const s = MD.live; if (!s) return;
  if (XX.cam) XX.cam.least = e.alive === false ? 0 : 8.8; if (e.alive === false) { e.fs = null; e.kn = max(0, (e.kn || 0) - dt); return; }
  if (e.rise < 1) { if (!e.riseSaid) { e.riseSaid = 1; snd('rise', e.x, e.z); shake(.3, e.x, e.z); for (const a of [-1, 1]) for (let i = 0; i < 12; i++) mote(e.x + a * (3.4 - i * .25), e.y + 1 + rnd(), e.z - 5 + i * .45, -a * 1.8, .5, 2.2, [.4, 1, .75], .07, 5, 1.5); } e.rise = min(1, e.rise + dt / TU.rise); e.invuln = e.rise < .95 ? 1 : 0; e.invulnT = 0; if (rnd() < dt * 22) dust(e.x + (rnd() - .5) * 4, e.y + rnd() * 3 * e.rise, e.z + (rnd() - .5) * 3, .5, 1); if (e.rise >= 1) { e.invuln = 0; fx('ring', { x: e.x, y: e.y + .3, z: e.z, r: 13, element: 'fire', dur: 1 }); snd('roar', e.x, e.z); shake(.5, e.x, e.z); } return; }
  const K = e.hpMax * TU.knee; for (const k of ['L', 'R']) if (!e['k' + k] && (e['h' + k] || 0) >= K && !(e.knT > 0)) { e['k' + k] = 1; const q = k === 'L' ? 1 : -1, x = e.x + cos(e.yaw) * q * .85 + sin(e.yaw) * .6, z = e.z - sin(e.yaw) * q * .85 + cos(e.yaw) * .6; burst(x, e.y + .9, z, 1.5, 'metal', 1.1); dust(x, e.y + .8, z, .6, 12); snd('knee', x, z); shake(.35, x, z); float(e, k === 'L' ? '左膝碎了' : '右膝碎了', '#ffe2a4', 1.3); if (!e.kF) { e.kF = k; hint('knee', k === 'L' ? '還有右膝。打碎了，他就會跪下來。' : '還有左膝。先碎左膝的話，他會倒得更快。'); } if (e.kL && e.kR) { N.cancel && N.cancel(e); e.cur = null; e.state = 'chase'; e.stT = 0; if (e.kF === 'L') e.knT = TU.kneel; else { e.prT = TU.prop; float(e, '他撐住了', '#d8d2c4', 1); } if (e.knT > 0) down(e); } }
  if (e.prT > 0) { e.prT -= dt; if (rnd() < dt * 14) dust(e.x, e.y + .4, e.z, 1.6, 1); if (e.prT <= 0) { e.prT = 0; e.knT = TU.kneel; down(e); } }
  if (e.knT > 0) { e.knT -= dt; e.kn = min(1, (e.kn || 0) + dt * 2.4); if (rnd() < dt * 26) mote(e.x + sin(e.yaw) * 1.3 + (rnd() - .5) * 1.4, e.y + 1.7 + rnd() * 1.2, e.z + cos(e.yaw) * 1.3 + (rnd() - .5) * 1.4, sin(e.yaw) * .8, .8, cos(e.yaw) * .8, [1, .68, .34], .06, 5, 1); if (e.knT <= 0) { e.knT = 0; e.kL = e.kR = 0; e.hL = e.hR = 0; e.kF = ''; snd('rise', e.x, e.z, .6); e.cdG = now() + 1.1; } }
  else e.kn = max(0, (e.kn || 0) - dt * 1.4);
  const ph = phaseOf(e); if (ph > (e.phase | 0) && !(e.knT > 0) && !(e.prT > 0) && e.state === 'chase') { e.phase = ph; XX.emit('bossPhase', e, ph); snd('roar', e.x, e.z); toast(ph < 3 ? '胸口那圈鐵釘在發燙。他多揮了一拳。' : '他胸口的光跳得很急。就快撐不住了。'); } if (ph > 2) hurry(e, dt);
  const a = e.cur; if (a && e.state === 'windup') { if (e.did !== a.id) { e.did = a.id; snd('creak', e.x, e.z); } if (a.id === 'quake' && e.fs && rnd() < dt * 60) { const q = e.fs[rnd() * e.fs.length | 0]; mote(q[0] + (rnd() - .5) * 3, q[3] + 7 + rnd() * 4, q[1] + (rnd() - .5) * 3, 0, -5 - rnd() * 3, 0, [.72, .66, .54], .06 + rnd() * .07, 3, 1.4); } } else if (a && e.state === 'strike' && e.did !== a.id + '!') { e.did = a.id + '!'; if (a.id === 'quake') { snd('slam', e.x, e.z); shake(.55, e.x, e.z); } else if (a.id !== 'punch') snd('heavy', e.x, e.z); } else if (!a) e.did = '';
  if (e.fs && e.fs.every(q => q[2] < now() - 1.7)) e.fs = null;
}
function down(e) { snd('slam', e.x, e.z); shake(.6, e.x, e.z); dust(e.x, e.y, e.z, 3, 22); float(e, '跪下了', '#ffd27a', 1.5); hint('chest', '他胸口空著，裡面有光。往那裡打。'); fx('ring', { x: e.x, y: e.y + .2, z: e.z, r: 8, element: 'fire', dur: .7 }); }

// ===============================================================================================================
// 掛上樓層
// ===============================================================================================================
const live = O.live = []; const reset = O.reset = () => { if (XX.cam) XX.cam.least = 0; live.length = 0; LATER.length = 0; O.show.decals.length = 0; };
XX.on('enemySpawn', e => { if (!e || !/^wb_/.test(e.type)) return; e.noKb = true; e.ccImmune = true; e.phase = 1; e.takeHit = e.type === 'wb_whip' ? whipHit : e.type === 'wb_hammer' ? hammerHit : titanHit; if (e.type === 'wb_titan') { e.rise = 0; e.kn = 0; e.invuln = 1; } live.push(e); });
O.need = { b4: ['wbWhip', 'wbHammer'], b5: ['wbTitan'] };
// 身體在背後慢慢烘，不佔黑幕；人走到了還沒好就等一下（最多十二秒，之後先出來再換上）
const want = L => { for (const n of L) if (KIT.defs[n] && !KIT.models[n] && !KIT.errors[n]) try { const r = KIT.rush; KIT.want(n); KIT.rush = r; } catch (e) { /* kit */ } }, ready = L => L.every(n => KIT.off || !KIT.defs[n] || KIT.models[n] || KIT.errors[n]);
O.bake = () => want(['wbTitan', 'wbHammer', 'wbWhip']);
let wT = 0, lt = 0;
function tick(dt, T) {
  laterTick(); for (let i = live.length - 1; i >= 0; i--) { const e = live[i]; if (!ES.list.includes(e) && !XX.enemies.includes(e)) { live.splice(i, 1); continue; } if (e.type === 'wb_titan') titanTick(e, dt); else twinTick(e, dt); }
  if ((lt -= dt) > 0) return; const q = .15; lt = q; const x = P.x - T.s.x, z = P.z - T.s.z;
  for (const [id, cx, cz, r] of [['b4', 0, 2, 17], ['b5', 0, 40, 13.4]]) { const G = MD.group(id); if (!G || G.st !== 'wait' || G.def.after && !T.done.has(G.def.after) || T.dead || hyp(x - cx, z - cz) > r || (T.keep.wbW = T.keep.wbW || 0) < 20 && T.G.some(g => g !== G && g.st === 'live' && g.foes.some(e => e.alive && hyp(e.x - P.x, e.z - P.z) < 26)) && (T.keep.wbW += q, true)) continue;      // 後面還有人追著，就等那一架打完；最多二十秒
    if (!ready(O.need[id])) { want(O.need[id]); KIT.rush = 2; if ((wT += q) < 12) break; } wT = 0; MD.wake(id); break; }
}
XX.onReady(() => {
  MD.floor('wangu', 1, { clear: G => { if (G.id === 'a2') O.bake(); } });
  MD.floor('wangu', 2, {
    groups: [
      { id: 'b4', when: 'call', sec: 64, boss: true, mid: true, name: '骨面雙使', title: '守骨壇的兩個人', at: [[3.4, 9.6, PI], [-3.4, 9.6, PI]], list: [['wb_whip', 1, {}], ['wb_hammer', 1, { name: '扛鎚的骨面使' }]] },
      { id: 'b5', when: 'call', sec: 66, after: 'b4', boss: true, mid: true, name: '萬骨血傀', title: '骨壇自己站了起來', at: [[0, 43, PI]], list: [['wb_titan', 1, { scale: 1.22 }]] }],
    enter: () => { reset(); O.bake(); }, tick, leave: reset, fall: (T, why) => { if (why === 'dead') reset(); },
    bossUp: (e, G) => { if (G.id === 'b4') { snd('flute', e.x, e.z); toast('「燈放下。」拿鞭子的人說，「放下就讓你走。」'); } },
    clear: (G, T) => {      // 打過一位就記住位置：倒下、重開都從骨門旁邊再來
      if (G.id !== 'b4' && G.id !== 'b5') return; reset(); const l = T.F.lamps.find(q => q.id === 'cp3'), a = l && (l.stand || l); if (a) T.cp = { id: 'cp3', x: a.x, z: a.z, y: a.y, yaw: a.yaw || 0 };
      const p = XX.player; if (!p.dead) { p.hp = min(p.hpMax, p.hp + p.hpMax * .4); p.mp = p.mpMax; }
      toast(G.id === 'b4' ? '骨面裂了。兩道影子往門後面逃去，門慢慢沉進地裡。' : '石頭散了一地。裡面的兩個人昏了過去，還有氣。');
      if (G.id === 'b4') for (const e of G.foes) for (let i = 0; i < 16; i++) mote(e.x + (rnd() - .5), e.y + rnd() * 1.8, e.z + (rnd() - .5), (T.s.x - e.x) * .5, .5 + rnd(), (T.s.z + 24 - e.z) * .5, [.4, .95, .75], .07, 5, 1.8);
    }
  });
}, 'wbBoss');
