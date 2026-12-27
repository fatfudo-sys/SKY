// 99-rz-mz-a3-foes.js — 幽冥血魔殿・青州分壇的人當敵手：種類、招式、各自的打法、腰牌、換身、預先烘製、試驗台。
//   · 招式照例寫在 attacks 表（70-enemies），聯機時由主持者按索引廣播；這裡的 tick 只由招式的進度推出其餘，鏡像（e.rep）算得出同一個結果。
//   · 一個種類有好幾副身子（a2 的 F.cast）。生成時輪流挑，寫在 e.body；93-netmob 把它一起送出去，兩邊看見同一個人。
//   · 這裡不放人進世界。放人、分組、人數上限歸進場模組：用 F.kinds 的名字當 zonePop 的種類，或 F.spawn。
//   說明：docs/modules/demon-folk.md
const XX = window.XX, F = XX && XX.mz && XX.mz.folk, ES = XX && XX.enemySys, C = XX && XX.combat; if (!F || !F.cast || !ES || !ES.net || !C) return;
const KIT = XX.mobKit, N = ES.net, FX = XX.fx || {}, P = S.player, PL = XX.player, TL = XX.townLife, rnd = Math.random, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, now = N.now, SELF = 'self';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const TU = F.tune = {
  cap: 40,                                          // 同時在場的人（含燈召來的）；進場模組也看這個數
  fleeR: 15, fleeShare: .5, fleeT: 5.5,               // 教眾：這麼近的同伴算一夥；倒下這麼多就逃；逃幾秒
  turn: 3,                                          // 同一個人面前最多幾個同時蓄招（菁英不受限）：圍上來再多，也看得清是誰要出手
  auraR: 10, auraMul: 1.25,                         // 幡：公尺內的同伴攻擊倍率
  callN: 3, callR: [12, 16], callAt: 6,             // 燈：叫來幾個、從多遠處來、敵人在這個距離外才舉
  front: .22, frontArc: 62, dot: .6, backMul: 1.35, // 血衛的盾：正面吃到的傷害、半角（度）、毒與灼燒、背後
  nearR: 3.4, nearMul: 1.3,                         // 血符師：被貼近時挨打的倍率
  warm: 420, warmLow: 260, camp: [752, -146]        // 走到離分壇多近（公尺）開始烘人；低畫質近一點才開始
};
const st = (id, chance, stacks, dur) => ({ id, chance, stacks: stacks || 1, dur });
const fx = (k, o) => { try { return FX[k] ? FX[k](o) : null; } catch (er) { return null; } }, burst = (x, y, z, r, el, k) => { try { FX.burst(x, y, z, r, el, k); } catch (er) { /* fx */ } };
const float = (e, t, c, s) => { try { XX.ui.floatText(e.x, e.y + e.h + .5, e.z, t, c, s || 1); } catch (er) { /* hud */ } };
const foe = e => (e.rep ? e.tgp : e.tg) || P, near = (e, r) => (P.x - e.x) ** 2 + (P.z - e.z) ** 2 < r * r;
const circle = (e, base, L, x, z, r, delay, k, o) => L.push(C.enemyStrike(Object.assign({}, base, { shape: 'circle', x, z, r, delay, dmg: base.dmg * (k || 1) }, o || null)));

// ---- 招式：血符三道，第一道在腳下，後兩道斷他的去路。位置只由瞄準點推出，每台電腦同一幅圖 ----
const laySeals = (e, base, f, L) => { const a = Math.atan2(f.x - e.x, f.z - e.z), s = (Math.round(f.x * 10) + Math.round(f.z * 10)) & 1 ? 1 : -1, vx = clamp((f.vx || 0) * .55, -3, 3), vz = clamp((f.vz || 0) * .55, -3, 3), R = 2.3 * e.sc; circle(e, base, L, f.x, f.z, R, e.windDur, 1); circle(e, base, L, f.x + vx + sin(a + s * 1.7) * 3, f.z + vz + cos(a + s * 1.7) * 3, R, e.windDur + .38, 1); circle(e, base, L, f.x + vx * 1.6 - sin(a) * 3.2, f.z + vz * 1.6 - cos(a) * 3.2, R, e.windDur + .76, 1); };
const T = F.types = {
  mz_novice: { name: '血衣教眾', element: 'poison_yin', hp: .7, atk: 1.3, speed: 4.6, h: 1.76, aggro: 14, reach: 2.0, stride: 2.2, pack: 3, drive: flee, attacks: [
    { id: 'chop', anim: 'sweep', shape: 'cone', min: 0, max: 2.6, cd: 2.4, wind: .62, act: .18, rec: .55, mult: .8, r: 2.9, angle: 100, lunge: .8 },
    { id: 'stab', anim: 'bite', shape: 'line', min: 1.2, max: 3.2, cd: 3.4, wind: .68, act: .16, rec: .6, mult: .9, len: 3.6, w: 1, lunge: .7, status: st('bleed', .2), w8: .8 },
    { id: 'rush', anim: 'dash', shape: 'dash', min: 4, max: 8, cd: 8, wind: .9, act: .26, rec: .8, mult: 1, len: 7, w: 1.3, kb: 2, w8: .8 },
    { id: 'ash', anim: 'cast', shape: 'cone', min: 0, max: 3.4, cd: 14, wind: .8, act: .2, rec: .7, mult: .25, r: 3.8, angle: 60, status: st('slow', .9, 1, 1.8), w8: .5 }] },
  mz_blade: { name: '血刀手', element: 'metal', hp: 1.05, atk: 1.6, def: 1.2, speed: 4.3, h: 1.82, aggro: 14, reach: 2.4, stride: 2.1, pack: 2, sa: 1, attacks: [
    { id: 'cleave', anim: 'sweep', shape: 'cone', min: 0, max: 3, cd: 2.6, wind: .8, act: .2, rec: .6, mult: 1, r: 3.5, angle: 130, lunge: .9, kb: 2, status: st('bleed', .35) },
    { id: 'split', anim: 'slam', shape: 'line', min: 1.5, max: 5, cd: 6, wind: 1.05, act: .18, rec: .9, mult: 1.35, len: 5.6, w: 1.5, kb: 3, shake: .15, w8: 1.2 },
    { id: 'whirl', anim: 'whirl', shape: 'circle', at: SELF, min: 0, max: 3.2, cd: 10, wind: 1.15, act: .55, rec: 1.0, mult: 1.15, r: 3.7, kb: 4 }] },
  mz_lantern: { name: '提燈執事', element: 'fire', hp: 1, atk: 1.45, mdef: 1.2, speed: 4.4, h: 1.80, aggro: 17, reach: 2.6, keep: [5, 9], stride: 2.1, attacks: [
    { id: 'poke', anim: 'bite', shape: 'line', min: 0, max: 3.6, cd: 2.8, wind: .7, act: .16, rec: .6, mult: .85, len: 4.2, w: 1.1, kb: 3 },
    { id: 'oil', anim: 'cast', shape: 'circle', at: 'player', min: 3, max: 13, cd: 5, wind: 1, fly: .55, act: .25, rec: .7, mult: .95, r: 2.4, status: st('burn', .7), cast: true, w8: 1.2 },
    { id: 'signal', anim: 'summon', shape: SELF, min: 3.5, max: 20, cd: 13, wind: 2.8, act: .5, rec: .8, mult: 0, cast: true, w8: 5, when: e => !e.called && count() < TU.cap - 1 }] },
  mz_banner: { name: '執幡弟子', element: 'poison_yin', hp: .9, atk: 1.25, def: 1.1, speed: 3.8, h: 1.86, aggro: 14, reach: 3, stride: 2, attacks: [
    { id: 'sweep', anim: 'sweep', shape: 'cone', min: 0, max: 3.6, cd: 3.4, wind: .95, act: .24, rec: .8, mult: .95, r: 4.2, angle: 140, lunge: .5, kb: 5 },
    { id: 'gust', anim: 'cast', shape: 'line', min: 2.5, max: 9, cd: 7.5, wind: 1.1, act: .25, rec: .8, mult: .7, len: 10, w: 2.4, kb: 4, status: st('slow', .8, 1, 2.2), cast: true },
    { id: 'plant', anim: 'slam', shape: 'circle', at: SELF, min: 0, max: 4, cd: 11, wind: 1.15, act: .25, rec: .9, mult: 1, r: 4.2, kb: 3, shake: .2 }] },
  mz_seal: { name: '血符師', element: 'poison_yin', hp: .75, atk: 1.65, mdef: 1.35, speed: 4, h: 1.80, aggro: 18, keep: [10, 14], stride: 1.9, attacks: [
    { id: 'seals', anim: 'rain', shape: SELF, min: 4, max: 17, cd: 6.5, wind: 1.2, act: .9, rec: .6, mult: .9, cast: true, status: st('bleed', .5), lay: laySeals, w8: 1.6 },
    { id: 'slip', anim: 'cast', shape: 'shot', min: 3.5, max: 16, cd: 2.8, wind: .75, act: .2, rec: .5, mult: .7, speed: 13, style: 'orb', cast: true },
    { id: 'ward', anim: 'slam', shape: 'circle', at: SELF, min: 0, max: 2.8, cd: 7, wind: .9, act: .25, rec: 1.1, mult: .5, r: 3.2, kb: 7, cast: true }] },
  mz_guard: { name: '殿前血衛', element: 'metal', hp: 1.8, atk: 2.0, def: 1.7, mdef: 1.2, speed: 3.9, r: .62, h: 1.98, aggro: 15, reach: 2.6, stride: 2, elite: true, sa: 2, dieT: 3, attacks: [
    { id: 'bash', anim: 'bite', shape: 'cone', min: 0, max: 2.8, cd: 4.5, wind: .85, act: .2, rec: .8, mult: .8, r: 3.1, angle: 80, lunge: 1.2, kb: 6, status: st('slow', .5, 1, 1.4) },
    { id: 'reap', anim: 'sweep', shape: 'cone', min: 0, max: 3.4, cd: 3.4, wind: 1, act: .24, rec: .95, mult: 1.1, r: 4, angle: 150, lunge: .6, kb: 2, status: st('bleed', .4) },
    { id: 'split', anim: 'slam', shape: 'line', min: 1.5, max: 5.5, cd: 8, wind: 1.25, act: .2, rec: 1.3, mult: 1.45, len: 6.2, w: 1.8, kb: 4, shake: .3 },
    { id: 'press', anim: 'dash', shape: 'dash', min: 4.5, max: 11, cd: 9, wind: 1.2, act: .5, rec: 1.0, mult: 1.1, len: 10, w: 2, kb: 6 }] },
  mz_shadow: { name: '影衛', element: 'poison_yin', hp: .7, atk: 2.0, speed: 5.4, h: 1.74, aggro: 11, reach: 2, stride: 2.4, attacks: [
    { id: 'cross', anim: 'sweep', shape: 'cone', min: 0, max: 2.5, cd: 2.6, wind: .62, act: .16, rec: .6, mult: .85, r: 2.9, angle: 110, lunge: 1, status: st('bleed', .4) },
    { id: 'pierce', anim: 'dash', shape: 'dash', min: 3, max: 10, cd: 5, wind: .95, act: .2, rec: 1.1, mult: 1.35, len: 10, w: 1.2, w8: 2 },
    { id: 'dust', anim: 'cast', shape: 'circle', at: SELF, min: 0, max: 3, cd: 12, wind: .8, act: .2, rec: .5, mult: .3, r: 3.2, status: st('blind', .7), w8: .7 }] },
  mz_keeper: { name: '飼獸使', element: 'physical', hp: .9, atk: 1.4, speed: 4.2, h: 1.80, aggro: 15, reach: 3, keep: [3, 6], stride: 2.1, attacks: [
    { id: 'fork', anim: 'bite', shape: 'line', min: 0, max: 4.2, cd: 3, wind: .8, act: .18, rec: .6, mult: .9, len: 4.8, w: 1.2, kb: 3, status: st('bleed', .3) },
    { id: 'snare', anim: 'slam', shape: 'circle', at: 'player', min: 2, max: 9, cd: 5, wind: 1.05, act: .2, rec: .7, mult: .6, r: 2, status: st('slow', 1, 1, 2.5) },
    { id: 'goad', anim: 'roar', shape: SELF, min: 0, max: 14, cd: 14, wind: 1.6, act: .3, rec: .6, mult: 0, cast: true, w8: 2, when: e => mates(e, 14, o => o.T.mzBeast || o.T.beast || o.type === 'greywolf').length > 0 }] },
  mz_refiner: { name: '煉血師', element: 'fire', hp: .85, atk: 1.45, mdef: 1.2, speed: 3.8, h: 1.80, aggro: 14, keep: [6, 10], stride: 1.9, attacks: [
    { id: 'ladle', anim: 'sweep', shape: 'cone', min: 0, max: 3, cd: 3, wind: .8, act: .2, rec: .7, mult: .8, r: 3.4, angle: 110, status: st('burn', .5) },
    { id: 'flask', anim: 'cast', shape: 'circle', at: 'player', min: 3, max: 13, cd: 4.5, wind: 1, fly: .6, act: .2, rec: .7, mult: .9, r: 2.6, status: st('burn', .8), cast: true, w8: 1.4 }] }
};
for (const id in T) { const t = T[id]; t.id = id; t.mz = t.human = true; t.def = t.def || 1; t.mdef = t.mdef || 1; t.r = t.r || .45; t.dieT = t.dieT || 2.6; t.dieDis = .72; t.model = F.cast[id][0]; for (const a of t.attacks) { a.act = a.act || .2; if (a.w8 == null) a.w8 = 1; } ES.types[id] = t; }
F.kinds = Object.keys(T);
// 舊的血衣執事（主線、支線都在用它的編號）：換上這裡的身子，多一道血箭；數值不動
if (XX.onReady) XX.onReady(function mzCultist() { const t = ES.types.qz_blood_cultist; if (!t || !F.cast.qz_blood_cultist) return; t.name = '血衣執事'; t.mz = t.human = true; t.look = undefined; t.model = F.cast.qz_blood_cultist[0]; t.dieT = 2.6; t.dieDis = .72; if (!t.attacks.some(a => a.id === 'bloodArrow') && t.attacks.length < 8) t.attacks = t.attacks.concat([{ id: 'bloodArrow', anim: 'cast', shape: 'line', min: 3.5, max: 10, cd: 6.5, wind: 1, act: .2, rec: .6, mult: 1, len: 11, w: 1.1, kb: 2, cast: true, w8: 1, status: st('bleed', .3) }]); }, 'mzCultist');

// ===============================================================================================================
// 換身：同一種類的幾副身子輪流上，身邊不會站著雙胞胎
// ===============================================================================================================
const TW = new Map(), RR = {};
F.dress = (e, i) => { const L = F.cast[e.type]; if (!L) return; if (i == null) { if (RR[e.type] == null) RR[e.type] = Math.floor(rnd() * L.length); i = RR[e.type]++; } e.body = ((i | 0) % L.length + L.length) % L.length; const m = L[e.body]; let t = TW.get(m); if (!t || Object.getPrototypeOf(t) !== ES.types[e.type]) { t = Object.create(ES.types[e.type], { model: { value: m, enumerable: true } }); TW.set(m, t); } e.T = t; if (KIT.want && !KIT.models[m]) KIT.want(m); return m; };
XX.on('enemySpawn', e => { if (!e || !F.cast[e.type]) return; F.dress(e, e.body); e.rageK = TU.auraMul; if (e.type === 'mz_guard') e.takeHit = guardHit; else if (e.type === 'mz_seal') e.takeHit = sealHit; });

// ===============================================================================================================
// 打法
// ===============================================================================================================
// 輪流出手：魔宗的人與獸蓄招前先看同一個目標面前已經有幾個在蓄。出手由主持者決定，鏡像不必算
const turn = e => { if (e.rank >= 3 || e.boss) return true; let n = 0; const f = e.tg || P; for (const o of ES.list) if (o !== e && o.alive && o.T.mz && o.state === 'windup' && (o.tg || P) === f && ++n >= TU.turn) return false; return true; };
F.takeTurns = t => { for (const a of t.attacks) { if (a.turned) continue; const w = a.when; a.turned = 1; a.when = w ? e => w(e) && turn(e) : turn; } };
XX.reg('ready', () => { for (const id in ES.types) if (ES.types[id].mz) F.takeTurns(ES.types[id]); }, 'mzTurns');
const count = F.count = () => { let n = 0; for (const e of ES.list) if (e.alive && e.T.mz) n++; return n; };
const mates = (e, r, ok) => { const L = []; for (const o of ES.list) if (o !== e && o.alive && hyp(o.x - e.x, o.z - e.z) < r && (ok ? ok(o) : o.T.mz)) L.push(o); return L; };
// 教眾：一夥倒了一半，剩下的掉頭就跑；跑完一段還被追著就回頭再打，一輩子只逃一次
function flee(e, dt, f, kb) {
  if (!(e.fleeT > now())) return false; if (kb || e.rooted) return true;
  const a = Math.atan2(e.x - f.x, e.z - f.z) + sin(e.slot + now() * .9) * .5, x = e.x + sin(a) * 5, z = e.z + cos(a) * 5; if (!N.move(e, x, z, e.T.speed * 1.12, dt)) { e.fleeStuck = (e.fleeStuck || 0) + dt; if (e.fleeStuck > .6) e.fleeT = 0; } return true;
}
XX.on('enemyKilled', d => { if (!d || !d.T || !d.T.mz) return; for (const e of ES.list) { if (e.type !== 'mz_novice' || !e.alive || e.rep || !e.aggro || e.fled || e.rank >= 3 || hyp(e.x - d.x, e.z - d.z) > TU.fleeR) continue; e.lost = (e.lost || 0) + 1; const live = mates(e, TU.fleeR).filter(o => o.aggro).length + 1; if (e.lost + live >= 3 && e.lost / (e.lost + live) >= TU.fleeShare) { e.fled = true; e.fleeT = now() + TU.fleeT * (.8 + rnd() * .4); if (e.state === 'windup') N.cancel(e); if (e.state !== 'dead') { e.state = 'chase'; e.stT = 0; } if (rnd() < .6) float(e, ['快走！', '去叫執事！', '點子硬！'][Math.floor(rnd() * 3)], '#e8c9a8', .9); } } });
// 血衛：盾擋正面；出手與收招時盾讓開，從背後打更痛
const facing = (e, x, z) => { const dx = x - e.x, dz = z - e.z, d = hyp(dx, dz); return d < .05 ? 1 : (dx * sin(e.yaw) + dz * cos(e.yaw)) / d; };
function guardHit(dmg, o) { const q = facing(this, P.x, P.z), open = this.cc || this.state === 'strike' || this.state === 'recover' || (this.state === 'windup' && this.cur && this.cur.id !== 'press' && this.cur.id !== 'bash'); if (o && o.dot) return dmg * TU.dot; if (q < -.35) return dmg * TU.backMul; if (!open && q > cos(TU.frontArc * PI / 180)) { if (!(now() - (this.blockT || -9) < .25)) { this.blockT = now(); burst(this.x + sin(this.yaw) * .8, this.y + 1.2, this.z + cos(this.yaw) * .8, .8, 'metal', .6); float(this, '格擋', '#d8c9a0', .85); if (near(this, 14)) hint('guard', '殿前血衛的盾只護得住正面：繞到背後，或等他揮戟收勢的空檔。'); } return dmg * TU.front; } return dmg; }
function sealHit(dmg, o) { return o && o.dot || !near(this, TU.nearR) ? dmg : dmg * TU.nearMul; }
// 提示一個存檔只說一次
let SV = null; XX.on('saveModeChanged', () => { SV = null; });
function hint(k, t) { if (!SV) { let v = null; try { v = XX.save.get('mzFolk', null); } catch (er) { v = null; } SV = v && typeof v === 'object' ? v : {}; } if (SV[k]) return; SV[k] = 1; try { XX.save.set('mzFolk', SV); } catch (er) { /* storage */ } try { XX.ui.toast(t); } catch (er) { /* hud */ } }
// 燈召人：從敵人看不見的那一側進場，直接衝上來
function call(e) { e.called = true; const f = foe(e), a0 = Math.atan2(e.x - f.x, e.z - f.z); let n = 0; for (let k = 0; k < 14 && n < TU.callN && count() < TU.cap; k++) { const a = a0 + (rnd() - .5) * 2.2, d = TU.callR[0] + rnd() * (TU.callR[1] - TU.callR[0]), x = e.x + sin(a) * d, z = e.z + cos(a) * d; if (!N.canStand(ES.types.mz_novice, x, z, null)) continue; const m = ES.spawn('mz_novice', x, z, { p: max(1, e.p - 1), rank: 1, prefix: 'none', summon: true, owner: e, zone: e.zone || undefined, yaw: Math.atan2(f.x - x, f.z - z) }); if (!m) continue; n++; N.setAggro(m, false); fx('ring', { x, y: m.y + .1, z, r: 1.6, element: 'fire', dur: .5 }); } if (n) float(e, '有人！', '#ffb26b', 1.05); }
F.spawn = (kind, x, z, o) => ES.spawn(kind, x, z, o || {});      // o.body：指定哪一副身子
let scan = 0;
XX.reg('tick', function mzFolkTick(dt) {
  if ((XX.state !== 'play' && XX.state !== 'dead') || !(dt > 0)) return; const t = now(); scan -= dt; const sweep = scan <= 0; if (sweep) scan = .3;
  for (let i = ES.list.length - 1; i >= 0; i--) { const e = ES.list[i]; if (!e || !e.alive || !e.T.mz || e.state === 'dead') continue;
    if (e.type === 'mz_banner' && sweep) { for (const o of mates(e, TU.auraR)) if (o.type !== 'mz_banner') o.enrage = max(o.enrage || 0, t + .8); if (e.aggro && near(e, 16)) hint('banner', '幡下的人出手更重。先把執幡的放倒。'); }
    const a = e.cur; if (!a || (e.state !== 'windup' && e.state !== 'strike')) { e.did = 0; continue; }
    if (a.id === 'signal') { if (e.state === 'windup') { if (e.did !== 1) { e.did = 1; float(e, '舉燈', '#ffb26b', 1); const c = fx('pillar', { x: e.x, z: e.z, r: .5, taper: .5, h: 9, style: 1, element: 'fire', dur: e.windDur, a: .55 }); if (c) (e.strikes || (e.strikes = [])).push({ cancel() { c.dead = true; } }); if (near(e, 24)) hint('lamp', '他把燈舉起來了——三息之內打斷他，否則會來更多的人。'); } } else if (e.did !== 2) { e.did = 2; fx('ring', { x: e.x, y: e.y + 1.6, z: e.z, r: 7, element: 'fire', dur: .7 }); burst(e.x, e.y + e.h * 1.1, e.z, 1.6, 'fire', 1); if (!e.rep) call(e); } }
    else if (a.id === 'goad' && e.state === 'strike' && e.did !== 2) { e.did = 2; for (const o of mates(e, 14, q => q.T.mzBeast || q.T.beast || q.type === 'greywolf')) { o.enrage = t + 8; if (!e.rep) N.setAggro(o, false); } fx('ring', { x: e.x, y: e.y + .2, z: e.z, r: 6, element: 'fire', dur: .6 }); }
    else if (e.state === 'strike' && e.did !== 2) { e.did = 2; const s = e.sc, fxz = [sin(e.ayaw), cos(e.ayaw)]; if (a.id === 'gust' || a.id === 'bloodArrow') fx('beam', { x0: e.x + fxz[0] * .8, y0: e.y + 1.1, z0: e.z + fxz[1] * .8, x1: e.x + fxz[0] * a.len * s, y1: e.y + .9, z1: e.z + fxz[1] * a.len * s, w: a.id === 'gust' ? 1.4 : .4, style: 1, element: a.id === 'gust' ? 'poison_yin' : 'fire', dur: .35, a: .8 }); else if (a.id === 'oil' || a.id === 'flask') { try { FX.enemyShot && FX.enemyShot({ x: e.x + fxz[0] * .7, y: e.y + 1.6, z: e.z + fxz[1] * .7, tx: e.ax, ty: hAt(e.ax, e.az) + .3, tz: e.az, speed: max(6, hyp(e.ax - e.x, e.az - e.z) / a.fly), dmg: 0, element: 'fire', r: .01, range: 20, from: e, style: 'orb', quiet: true }); } catch (er) { /* fx */ } } }
  }
  warm(sweep);
}, 'mzFolkTick');

// ===============================================================================================================
// 預先烘製：走近分壇就在背景一個一個做好（每影格只花幾毫秒），到了關前不會頓、也不會有人缺身子
// ===============================================================================================================
let WL = null; const order = ['mz_novice', 'mz_lantern', 'mz_blade', 'mz_banner', 'mz_seal', 'mz_guard', 'qz_blood_cultist', 'mz_keeper', 'mz_refiner', 'mz_shadow'];
F.warm = kinds => { WL = []; const K = kinds || order; for (let i = 0; i < 8; i++) for (const k of K) if (F.cast[k] && F.cast[k][i] && !KIT.models[F.cast[k][i]]) WL.push(F.cast[k][i]); return WL.length; };
F.outer = ['mz_novice', 'mz_lantern', 'mz_blade', 'mz_banner', 'mz_seal', 'mz_guard', 'qz_blood_cultist'];
function warm(sweep) { if (!sweep) return; if (!WL) { const q = typeof qName === 'string' && qName === 'low' ? TU.warmLow : TU.warm; if (hyp(P.x - TU.camp[0], P.z - TU.camp[1]) > q) return; F.warm(F.outer); } if (KIT.job || KIT.queue.some(n => F.bodies[n])) return; while (WL.length) { const n = WL.shift(); if (KIT.defs[n] && !KIT.models[n] && !KIT.errors[n]) { const r = KIT.rush; KIT.want(n); KIT.rush = r; return; } } }

// ===============================================================================================================
// 掉落：腰牌。人身上沒有妖核（99-yaohe）
// ===============================================================================================================
if (TL && TL.items && !TL.items.mzToken) TL.items.mzToken = { name: '血魔鐵令', kind: 'mat', sell: 24, desc: '玄鐵鑄的腰牌，正面陰刻「血魔」二字，背面是一盞倒懸的燈。鐵是好鐵，可以回爐' };
const DROP = { mz_novice: .14, mz_lantern: .45, mz_banner: .3, mz_seal: .4, mz_blade: .35, mz_guard: .8, mz_shadow: .4, mz_keeper: .35, mz_refiner: .35 };
XX.on('enemyKilled', e => { try { const c = e && DROP[e.type]; if (!c || e.summon || e.tower || e.noDrop || !TL || !TL.give || rnd() >= c * (e.rank >= 3 && !e.T.elite ? 1.6 : 1)) return; if (TL.give('mzToken', 1, XX.stars ? XX.stars.drop(e) : 0)) XX.ui.floatText(e.x, e.y + e.h * .6 + 1.35, e.z, '血魔鐵令', '#d8a898', .85); } catch (er) { XX.logErr('mzFolk.drop', er); } });

// ===============================================================================================================
// 試驗台：#mzcast 全員站一排（不動手）；#mzfight 或 #mzfight=mz_seal,mz_novice,… 真的打
// ===============================================================================================================
F.stage = o => { o = o || {}; const L = [], K = o.kinds || Object.keys(F.cast), x0 = o.x != null ? o.x : P.x, z0 = o.z != null ? o.z : P.z + (o.d || 7); let n = 0, m = 0; for (const k of K) m += o.each ? o.each : F.cast[k].length; for (const k of K) for (let i = 0; i < (o.each || F.cast[k].length); i++) { const e = ES.spawn(k, x0 + (n - (m - 1) / 2) * (o.gap || 1.6), z0, { p: o.p || 30, yaw: PI, rank: 1, prefix: 'none', passive: !o.fight }); n++; if (!e) continue; F.dress(e, i); if (!o.fight) { e.idleDur = 1e9; } L.push(e); } return L; };
const hs = /(?:^#|[#&])(mzcast|mzfight)(?:=([\w,]+))?/.exec(location.hash || ''); if (hs) { let w = 3; XX.reg('tick', function mzStage(dt) { if (w < 0 || XX.state !== 'play') return; w -= dt; if (w < 0) F.stage({ fight: hs[1] === 'mzfight', kinds: hs[2] ? hs[2].split(',').filter(k => F.cast[k]) : undefined, each: hs[1] === 'mzfight' ? 1 : 0, d: hs[1] === 'mzfight' ? 12 : 7 }); }, 'mzStage'); }
