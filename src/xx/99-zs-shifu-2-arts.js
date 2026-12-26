// src/xx/99-zs-shifu-2-arts.js — 三門師門絕學的第一式：留白（雲嵐）、聽劍（玄霜）、不滅爐（赤陽）。規則、畫面、聲音、試招的演出。規畫：docs/design/MASTER_PLAN.md 6.1
//   傷害一律用「秒」計：per(e) 算出玩家對這個敵人一秒打得出多少（換成近戰技能的倍率），絕學再乘上幾秒。境界、裝備、冷卻快慢都不影響三門的比例（tools/sim-shifu.mjs）。
//   每門另有一個「攢」：隔越久沒出手，下一次越重（夾在上下限之間）。打得快慢、手動或自動，一分鐘下來的份量才會接近。
//   API XX.shifu.arts { tune, info(k), kit(state), draw }
(() => {
const XX = window.XX; if (!XX || !XX.shifu || !XX.shifu.arts) return;
const C = XX.combat, FX = XX.fx, PL = XX.player, P = S.player, SF = XX.shifu, A = SF.arts, seal = SF.seal, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot, rnd = Math.random, PI = Math.PI;
const T = A.tune = {
  ink: { gap: 1.5, slowGap: 3, need: 3, r: 5, dur: 6, cd: 12, tick: 1, sec: .195, dr: .25, base: 15, lo: .6, hi: 1.7 },      // sec：每一跳等於玩家幾秒的輸出；base：隔幾秒算十成
  frost: { win: 3, cd: 4, dmg: .6, sec: .8, min: .15, len: 8, w: 2.6, ice: 1.2, slow: 2, still: 2.5, ring: 7.5, spare: .6, base: 8, lo: .5, hi: 1.15 },
  fire: { skill: 18, basic: 3, max: 14, hot: 70, dmg: .2, cool: 6, idle: 4, r: 6, sec: .55, self: .08, lock: 3, base: 14, lo: .5, hi: 1.7 }
};
const TEXT = {
  yunlan: ['招式落墨，三滴成圈。圈裡的敵人變慢，你少受傷。', '打中就滴一點墨，招式滴得快、普攻滴得慢；三點成一個墨圈，留六秒：圈裡的敵人走得慢，每秒受一次傷；你站在圈裡，少受兩成半傷害。', '血條旁的印：三個墨點就是三滴墨，外圈是墨圈還剩多久、或還要歇多久。'],
  xuanshuang: ['閃過攻擊，下一擊必定暴擊，帶出霜劍。', '翻滾時躲過一擊，劍就會響：三秒內的下一擊必定暴擊、多六成傷害，再帶出一柄霜劍，凍住一線敵人（首領只會變慢）。', '沒有閃也不要緊：停手一會兒，或打久了，劍會自己響，力道六成。血條旁的印結霜，就是響了。'],
  chiyang: ['越打越熱，火旺時更痛，滿了就炸開。', '出手就添火，招式添得多。火過七成，傷害多兩成；火滿就炸開四周，你也會燙掉當前氣血的百分之八，不會因此倒下。', '四秒不出手，火會慢慢退。血條旁的印：外圈就是火候。']
};
const st = { id: '', drops: 0, dropT: -9, cd: 0, at: -99, zone: null, win: 0, eff: 1, hitT: -99, seen: -99, heat: 0, lock: 0, bank: 0, boomT: -99, hx: 0, tickT: 0, flash: 0 };
function reset(a) { st.id = a ? a.id : ''; st.drops = 0; st.dropT = -9; st.cd = 0; st.at = st.boomT = XX.time - 99; st.zone = null; st.win = 0; st.hitT = st.seen = XX.time - 99; st.heat = 0; st.lock = 0; st.bank = 0; decal = null; lamp = null; }

// ---- 玩家一秒的份量 ----
let measuring = false; const RATE = { t: -9, id: '', v: 1 };
/** 對 e 出手一秒，相當於近戰技能的多少倍率（普攻連段、近戰、遠程照各自的冷卻平均；不含暴擊） */
function per(e) {
  const ml = PL.equipped && PL.equipped.melee; if (XX.time - RATE.t < 4 && RATE.id === ml) return RATE.v; measuring = true;
  try {
    const id = ml || Object.keys(PL.learned || {}).find(i => { const s = XX.DB.skill(i); return s && s.slot === 'melee'; }), sk = XX.DB.skill(id), d = C.derived(), one = C.preview(id, e, { mult: 1, crit: false }); if (!sk || !one || !(one.syn * one.base > 0)) return 1; const raw = q => q.base * q.mult * q.elem * q.mit * q.syn, unit = raw(one);      // 用乘積，不用取整後的數字：低等級一下只有個位數
    let busy = 0, v = 0; for (const slot of ['melee', 'ranged']) { const c = C.castState(slot), s = c.skill; if (!s) continue; const q = raw(C.preview(s.id, e, { rank: c.rank, crit: false })), n = Math.max(1, s.params && s.params.count ? Math.max(s.params.count, s.hits | 0) : s.hits | 0), i = C.skillInfo(s.id), w = i.castTime + s.recovery / (1 + Math.max(0, d.atkSpd) / 100), cyc = Math.max(.4, i.cd + .15); busy += w / cyc; v += q * n / cyc; }
    const B = C.tune.basic, H = XX.heroBeat, sw = [0, 1, 2].map(i => H ? H.swing(i, 'sword') : { len: .34, k: 1 }), rate = H ? H.rate(d.atkSpd) : 1, Y = XX.realm && XX.realm.ready && XX.realm.yi || {}, more = Y.full ? (Y.linePct || 0) * B.mult[2] + (Y.ringPct || 0) * B.mult[2] + (Y.echo || 0) * B.mult[1] * .8 : 0;
    const b = raw(C.preview('basic', e, { mult: 1, basic: true, slot: 'melee', crit: false })); v += b * (B.mult[0] + B.mult[1] + B.mult[2] + more) * sw[0].k / ((sw[0].len + sw[1].len + sw[2].len) / rate + .175) * clamp(1 - busy, .15, 1);
    RATE.t = XX.time; RATE.id = ml; return RATE.v = clamp(v / unit, .2, 60);
  } catch (err) { XX.logErr('shifu.per', err); return 1; } finally { measuring = false; }
}
const grow = (t0, q) => clamp((XX.time - t0) / q.base, q.lo, q.hi), boss = e => !!e.boss || (e.sa | 0) >= 3, live = e => !!e && e.alive !== false && !e.dead, midY = e => (e.y || 0) + (e.h || 1.6) * .55;
const ring = (x, z, r, y) => C.query.circle(x, z, r, y).filter(A.foe);
/** 緩速：線上別人那台的怪只收得到「種類、層數」，時間用它預設的 4.5 秒，所以不必一直送 */
function slow(e, sec) { const s = (e.statuses || []).find(q => q.id === 'slow'); if (s && s.t > .35 && (e.rep || sec < 1.5)) { if (!e.rep) s.t = Math.max(s.t, sec); return; } C.applyStatus(e, 'slow', boss(e) ? 1 : 2, { dur: e.rep ? 2.4 : sec * (e.boss ? 2 : 1) }); }
const fighting = () => XX.time - st.seen < 6;
function near(r) { for (const e of XX.enemies) if (A.foe(e) && (e.aggro !== false || e.dummy) && hyp(e.x - P.x, e.z - P.z) - (e.r || .5) < r) return e; return null; }
const say = (t, col) => { try { XX.ui.floatText(P.x, P.y + 2.45, P.z, t, col, 1.15); } catch (e) { /* 沒有畫面 */ } };

// =====================================================================================================
// 留白：招式滴墨，三滴成圈
// =====================================================================================================
A.reg('yunlan', { reset, hooks: () => ({
  hit(c) {
    if (A.busy || !A.foe(c.e)) return; st.seen = XX.time; if (st.zone || st.drops >= T.ink.need || XX.time - st.dropT < (c.basic ? T.ink.slowGap : T.ink.gap)) return; st.dropT = XX.time; const e = c.e; st.drops++; A.later(() => inkDrop(e));
  },
  hurt(d) { const z = st.zone; st.seen = XX.time; return z && hyp(P.x - z.x, P.z - z.z) < T.ink.r + .3 ? d * (1 - T.ink.dr) : d; },
  tick(dt) {
    const Q = T.ink, z = st.zone; if (st.cd > 0) st.cd -= dt;
    if (z) {
      z.t += dt; z.n -= dt; if (z.n <= 0 && z.i < Q.dur) { z.n += Q.tick; z.i++; const L = ring(z.x, z.z, Q.r, z.y + 1); if (L.length) { const m = Q.sec * z.k; for (const e of L) { slow(e, 1.3); A.strike(e, m * per(e), {}); inkCut(e); } decal && (decal.beat = XX.time); tone.brush(.35); } }
      if (z.t >= Q.dur) { st.zone = null; }
    } else if (st.drops >= Q.need && st.cd <= 0) { const e = near(12); if (e && fighting()) inkRing(e); }
    if (st.drops && !fighting() && XX.time - st.dropT > 20) st.drops = 0;
    seal.set(st.zone ? 1 - st.zone.t / Q.dur : st.cd > 0 ? 1 - st.cd / Q.cd : 0, !!st.zone, String(st.zone ? 3 : st.drops));
  }
}) });
function inkDrop(e) { splat(e.x, midY(e) + .35, e.z, 1.05); tone.drop(st.drops); try { FX.sparks && ink(e.x, midY(e), e.z, 7); } catch (q) { /* 特效 */ } }
function inkRing(e) {
  const d = hyp(e.x - P.x, e.z - P.z), k = d > 9 ? 1 : Math.min(1, 3.4 / Math.max(d, .1)) * .85, x = P.x + (e.x - P.x) * k, z = P.z + (e.z - P.z) * k; st.zone = { x, z, y: P.y, t: 0, n: .55, i: 0, k: grow(st.at, T.ink) }; st.at = XX.time; st.cd = T.ink.cd; st.drops = 0;
  decal = { kind: 0, x, y: XX.groundY(x, z, P.y + 2), z, r: T.ink.r * 1.22, yaw: Math.atan2(P.x - S.cam.pos[0], P.z - S.cam.pos[2]), t0: XX.time, dur: T.ink.dur + .9, seed: rnd() * 40, beat: -9 }; lamp = { x, y: decal.y + 1.1, z, r: 4.4, col: [.86, .92, .95], a: .22, t0: XX.time, dur: T.ink.dur }; say('留白', '#e8f0f2'); tone.brush(1); tone.drop(0);
}
const ink = (x, y, z, n) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, v = .8 + rnd() * 1.8; spawnPart(x, y, z, Math.cos(a) * v, rnd() * 1.6, Math.sin(a) * v, [.05, .055, .07], .035 + rnd() * .035, 1, .5 + rnd() * .4, 4); } };
const inkCut = e => { splat(e.x, midY(e), e.z, .75); };

// =====================================================================================================
// 聽劍：閃過去，劍就響
// =====================================================================================================
function hear(eff) { st.win = T.frost.win; st.eff = eff; st.cd = T.frost.cd; decal = { kind: 1, follow: P, x: P.x, y: P.y, z: P.z, r: 1.7, yaw: rnd() * 6, t0: XX.time, dur: T.frost.win, seed: rnd() * 40 }; lamp = { follow: P, oy: 1.1, r: 1.5, col: [.55, .85, 1.15], a: .34 * eff + .12, t0: XX.time, dur: T.frost.win }; say(eff < 1 ? '劍鳴' : '聽劍', '#cdeeff'); tone.bell(eff); for (let i = 0; i < 10; i++) snow(P.x, P.y + .3 + rnd() * 1.4, P.z, .9); }
const snow = (x, y, z, v) => { const a = rnd() * 6.283; spawnPart(x + Math.cos(a) * .4, y, z + Math.sin(a) * .4, Math.cos(a) * v, .3 + rnd() * .5, Math.sin(a) * v, [.86, .96, 1.1], .03 + rnd() * .03, 1, .8 + rnd() * .6, 4); };
const cut = () => (st.win > 0 || st.cutT === XX.time) && !A.busy && !measuring;      // 同一下掃到的也暴擊，加成減半
/** 暴擊的那一下已經多打了幾秒的份；霜劍補足剩下的，大招與普攻才會差不多重 */
function took(c) { measuring = true; try { const ml = PL.equipped.melee || c.sk.id, p1 = C.preview(ml, c.e, { mult: 1, crit: false }), q = c.basic ? { dmg: C.preview('basic', c.e, { mult: 1, basic: true, slot: 'melee', crit: false }).dmg } : C.preview(c.sk.id, c.e, { rank: C.rankOf(c.sk.id) || 1, crit: false }); return q.dmg / Math.max(1, p1.dmg) / per(c.e) * ((1 + T.frost.dmg * st.eff) * C.derived().critDmg / 100 - 1) * .7; } catch (e) { return 0; } finally { measuring = false; } }
A.reg('xuanshuang', { reset, hooks: () => ({
  critCh: () => cut() ? 999 : 0, dmg: () => cut() ? 1 + T.frost.dmg * st.eff * (st.win > 0 ? 1 : .5) : 1,
  hit(c) { if (A.busy || !A.foe(c.e)) return; st.seen = st.hitT = XX.time; if (st.win > 0) { const e = c.e, f = st.eff, w = took(c); st.win = 0; st.cutT = XX.time; A.later(() => sword(e, f, w)); } },
  hurt(d, o) { if (!o || !o.dot) st.seen = XX.time; return d; },
  tick(dt) {
    const Q = T.frost; if (st.cd > 0) st.cd -= dt; if (st.win > 0 && (st.win -= dt) <= 0 && decal) decal.dur = Math.min(decal.dur, XX.time - decal.t0 + .3);
    // 沒有閃的人：交戰中停手一會兒，或打了一陣子，劍也會自己響，力道六成
    if (st.win <= 0 && st.cd <= 0 && fighting() && (XX.time - st.hitT > Q.still && XX.time - st.at > Q.still || XX.time - st.at > Q.ring && XX.time - st.hitT < 1.2) && near(14)) hear(Q.spare);
    seal.set(st.win > 0 ? st.win / Q.win : st.cd > 0 ? 1 - st.cd / Q.cd : 0, st.win > 0, st.win > 0 ? 'ring' : '');
  }
}) });
XX.on('dodged', from => { if (st.id !== 'xuanshuang' || !XX.isDodging() || !A.active() || PL.dead) return; st.seen = XX.time; if (st.cd <= 0 || st.win > 0 && st.eff < 1) A.later(() => { if (st.id === 'xuanshuang') hear(1); }); });
function sword(e, eff, w) {
  const Q = T.frost, x0 = P.x, z0 = P.z; let dx = e.x - x0, dz = e.z - z0; const l = hyp(dx, dz); if (l > .05) { dx /= l; dz /= l; } else { dx = Math.sin(P.yaw); dz = Math.cos(P.yaw); } const len = Math.max(Q.len, Math.min(l + 1, 16)), x1 = x0 + dx * len, z1 = z0 + dz * len, m = Math.max(Q.min, Q.sec * eff * grow(st.at, Q) - (w || 0)); st.at = XX.time;
  decal = { kind: 2, x: x0 + dx * len * .5, y: XX.groundY(x0 + dx * 2, z0 + dz * 2, P.y + 2), z: z0 + dz * len * .5, r: len * .5, hw: 1.3, yaw: Math.atan2(dx, dz), t0: XX.time, dur: 1.5, seed: rnd() * 40 }; lamp = { x: x0 + dx * 3, y: P.y + 1.2, z: z0 + dz * 3, r: 2.6, col: [.6, .9, 1.25], a: .6, t0: XX.time, dur: .5 }; blade = { x: x0 + dx * .6, y: P.y + 1.25, z: z0 + dz * .6, dx, dz, len: len - 1.6, t0: XX.time, dur: .72 }; tone.slice(eff);
  const L = C.query.line(x0, z0, x1, z1, Q.w, P.y + 1).filter(A.foe); if (!L.includes(e) && A.foe(e)) L.push(e);
  for (const q of L) { A.strike(q, m * per(q), {}); if (!live(q) || q.hp <= 0) continue; if (boss(q)) slow(q, Q.slow); else C.applyStatus(q, 'freeze', 1, { dur: Q.ice }); for (let i = 0; i < 4; i++) snow(q.x, midY(q), q.z, 1.6); }
}

// =====================================================================================================
// 不滅爐：越打越熱
// =====================================================================================================
A.reg('chiyang', { reset, hooks: () => ({
  dmg: () => st.heat >= T.fire.hot && !A.busy && !measuring ? 1 + T.fire.dmg : 1,
  hit(c) {
    if (A.busy || !A.foe(c.e)) return; st.seen = st.hitT = XX.time; if (st.lock > 0) return; const Q = T.fire, n = Math.max(1, c.sk.hits | 0); let g = c.basic ? Q.basic : Q.skill / Math.sqrt(n); if (st.hx === XX.time) g *= .25; st.hx = XX.time;      // 同一下打到好幾個：第二個起只算四分之一
    g = Math.min(g, st.bank); st.bank -= g; if (g > 0) { const h = st.heat; st.heat = Math.min(100, h + g); if (h < Q.hot && st.heat >= Q.hot) A.later(roar); if (st.heat >= 100) { st.lock = Q.lock; A.later(boom); } }
  },
  hurt(d, o) { if (!o || !o.dot) st.seen = XX.time; return d; },
  tick(dt) {
    const Q = T.fire; st.bank = Math.min(Q.max * 1.5, st.bank + Q.max * dt); if (st.lock > 0) { st.lock -= dt; } else if (st.heat > 0 && XX.time - st.hitT > Q.idle) { const h = st.heat; st.heat = Math.max(0, h - Q.cool * dt); if (h >= Q.hot && st.heat < Q.hot) cooled(); }
    if (st.heat >= Q.hot && st.lock <= 0) { if (!decal || decal.kind !== 3) embers(); if ((st.tickT -= dt) <= 0) { st.tickT = .09; const a = rnd() * 6.283, r = .4 + rnd() * .8; spawnPart(P.x + Math.cos(a) * r, P.y + .15, P.z + Math.sin(a) * r, 0, 1.1 + rnd() * 1.2, 0, [1.6, .55 + rnd() * .35, .12], .022 + rnd() * .02, 1, .8 + rnd() * .5, 5); parts[parts.length - 1].g = -1.2; } }
    seal.set(st.lock > 0 ? 0 : st.heat / 100, st.heat >= Q.hot && st.lock <= 0, st.lock > 0 ? 'ash' : '');
  }
}) });
function embers() { decal = { kind: 3, follow: P, x: P.x, y: P.y, z: P.z, r: 2.1, yaw: 0, t0: XX.time, dur: 1e4, seed: 7 }; lamp = { follow: P, oy: .9, r: 1.9, col: [1.25, .55, .16], a: .42, t0: XX.time, dur: 1e4, flick: 1 }; }
function cooled() { if (decal && decal.kind === 3) decal.dur = XX.time - decal.t0 + .5; if (lamp && lamp.flick) lamp.dur = XX.time - lamp.t0 + .5; }
function roar() { if (st.lock > 0) return; embers(); say('火旺', '#ffb35a'); tone.roar(.5); }
function boom() {
  const Q = T.fire, m = Q.sec * grow(st.boomT, Q); st.boomT = XX.time; st.heat = 0; const cost = Math.min(PL.hp - 1, PL.hp * Q.self); if (cost >= 1 && !PL.dead) { PL.hp -= cost; XX.ui.floatText(P.x, P.y + 1.7, P.z, '-' + Math.round(cost), '#ffb070', .9); }
  decal = { kind: 4, x: P.x, y: P.y, z: P.z, r: Q.r * 1.05, yaw: rnd() * 6, t0: XX.time, dur: 1.7, seed: rnd() * 40 }; lamp = { x: P.x, y: P.y + 1.3, z: P.z, r: 5.5, col: [1.5, .62, .18], a: 1, t0: XX.time, dur: .6 }; forge = { x: P.x, y: P.y, z: P.z, t0: XX.time, dur: .95 }; say('爐開', '#ffd27a'); tone.boom(); HIT.shake = Math.max(HIT.shake, .34);
  for (let i = 0; i < 22; i++) { const a = rnd() * 6.283, v = 2 + rnd() * 4.5; spawnPart(P.x, P.y + .9, P.z, Math.cos(a) * v, 1.5 + rnd() * 3.5, Math.sin(a) * v, [1.8, .6 + rnd() * .5, .14], .03 + rnd() * .03, 1, .6 + rnd() * .6, 5); }
  for (const e of ring(P.x, P.z, Q.r, P.y + 1)) A.strike(e, m * per(e), { kb: 3, heavy: true });
}
XX.on('playerDead', () => reset(st.id ? { id: st.id } : null)); XX.on('state', s => { if (s === 'title') reset(null); });

// =====================================================================================================
// 畫面：一支著色器、同時最多一個貼花、一盞燈、一個立起來的東西（墨點／霜劍／爐影）
// =====================================================================================================
let decal = null, lamp = null, blade = null, forge = null, blots = [], prog = null, bad = false, GRID = null, QUAD = null, SWORD = null;
function splat(x, y, z, r) { if (blots.length > 5) blots.shift(); blots.push({ x, y, z, r, t0: XX.time, dur: .55, seed: rnd() * 40 }); }
const VS = `layout(location=0) in vec3 aPos;uniform int sfK;uniform vec4 sfP;uniform vec4 sfG;uniform mat4 sfM;uniform vec3 sfR;uniform vec3 sfU;out vec2 vQ;out vec3 vW;
void main(){vec3 w;vQ=aPos.xz;
 if(sfK<10){float c=cos(sfG.y),s=sin(sfG.y);vec2 q=aPos.xz*vec2(sfG.z,1.)*sfG.x;vec2 p=sfP.xz+vec2(c*q.x+s*q.y,-s*q.x+c*q.y);w=vec3(p.x,max(hgt(p),sfP.y)+.075,p.y);}
 else if(sfK==20)w=(sfM*vec4(aPos,1.)).xyz;
 else w=sfP.xyz+sfR*aPos.x*sfG.x*sfG.z+sfU*aPos.z*sfG.x;
 vW=w;gl_Position=uVP*vec4(w,1.);}`;
const FS = `in vec2 vQ;in vec3 vW;out vec4 o;uniform int sfK;uniform vec4 sfG;uniform vec4 sfA;uniform vec4 sfC;uniform float sfL;uniform highp sampler2D uSceneD;
float lz(float d){return 800.0128/(5000.08-(d*2.-1.)*4999.92);}
float ln(float x,float c,float w){return smoothstep(w,0.,abs(x-c));}
float f3(vec2 p){float s=vnoise(p)*.55+vnoise(p*2.13+5.2)*.3;return sfL>.5?s+.075:s+vnoise(p*4.4+1.7)*.15;}
void main(){vec2 q=vQ;float r=length(q),th=atan(q.x,q.y),t=sfA.x,age=sfA.y,sd=sfA.z;vec3 c=vec3(0.);float a=0.,op=1.;
 float dz=lz(texelFetch(uSceneD,ivec2(gl_FragCoord.xy),0).r)-lz(gl_FragCoord.z),vis=sfK<10?step(-.9,dz):clamp(dz*2.2+.5,0.,1.);if(vis<=0.||(sfK<10&&sfK!=2&&r>1.))discard;
 if(sfK==0){                                   // 墨圈：一筆圓、圈裡留白、遠山倒影
  vec2 d=q/max(r,1e-3);float R=r*1.22,g=fract((th+2.3)/6.28318),hd=clamp(age/.62,0.,1.);hd=1.-pow(1.-hd,2.2);float on=step(g,hd*1.02);
  float n=f3(d*2.3+sd),m=vnoise(vec2(g*46.,sd));float w=(.115-.055*g)*(.62+.75*n),c0=.93+.05*(n-.5);
  float body=smoothstep(w,w*.45,abs(R-c0)-.012*m),str=vnoise(vec2(R*74.,g*9.+sd)),dry=smoothstep(.28,.9,g)*.95;body*=mix(1.,smoothstep(.35,.72,str+.18*n),dry)*on;
  float feather=smoothstep(.17,0.,abs(R-c0))*.24*on*(.5+n);
  float in0=smoothstep(.95,.62,R)*smoothstep(.15,.8,age),wash=in0*(.20+.10*n);
  float hill=0.;for(int i=0;i<2;i++){float fi=float(i),h=.70-.17*fi-.17*f3(d*(2.6+1.9*fi)+sd+fi*9.)+.03*vnoise(d*19.+sd);hill=max(hill,smoothstep(h-.012,h+.012,R)*smoothstep(h+.27,h,R)*(.46-.17*fi));}hill*=in0*smoothstep(.3,1.3,age);
  float bt=sfC.w,wv=bt<1.?ln(R,.15+.8*bt,.035)*(1.-bt)*.55*step(R,.95):0.;
  vec2 ce=floor(q*17.),cf=fract(q*17.)-.5;float h2=hash12(ce+floor(sd)),sp=smoothstep(.30*h2,.12*h2,length(cf+(h2-.5)*.5))*step(.86,h2)*smoothstep(1.2,1.04,R)*smoothstep(.98,1.05,R)*on;
  float k=clamp(max(max(body*.93,feather),max(hill,max(wv,sp*.8))),0.,1.),er=smoothstep(.87,1.,t);k*=smoothstep(er*1.3-.25,er*1.3+.05,n*.8+.12+.2*str);wash*=1.-er;
  a=1.-(1.-k)*(1.-wash);c=mix(vec3(.90,.905,.88)*sfC.y,vec3(.035,.04,.055),k/max(a,1e-3));}
 else if(sfK==1){                              // 腳下結霜：六角枝晶
  float s=1.04719755,x=abs(mod(th,s)-s*.5),gr=clamp(age/.35,0.,1.);gr=1.-(1.-gr)*(1.-gr);vec2 p=r*vec2(sin(x),cos(x));
  float ax=ln(p.x,0.,.022)*smoothstep(.98*gr,.9*gr,p.y),br=0.;for(int i=0;i<4;i++){float y0=.2+.19*float(i),L=.27-.045*float(i);float u=p.x*.5+(p.y-y0)*.866,v=abs(p.x*.866-(p.y-y0)*.5);br=max(br,ln(v,0.,.017)*step(0.,u)*smoothstep(L,L*.7,u));}br*=step(r,gr);
  float hx=ln(p.y,.46*gr,.014)+ln(p.y,.93*gr,.018)*.7,fr=smoothstep(.45,.85,f3(q*7.+sd))*smoothstep(1.,.3,r)*.35;
  a=clamp(ax+br+hx*.8+fr+smoothstep(.9,0.,r)*.1,0.,1.)*smoothstep(1.,.8,t)*(.8+.2*sin(age*9.));c=mix(vec3(.42,.74,1.05),vec3(1.25,1.4,1.5),clamp(ax+br,0.,1.));op=.72;}
 else if(sfK==2){                              // 一線冰裂
  float v=q.y*.5+.5,x=abs(q.x),hd=clamp(age/.2,0.,1.),n=f3(vec2(q.x*2.4,v*11.)+sd),pf=smoothstep(0.,.1,v)*(1.-.55*v)*(.62+.6*vnoise(vec2(v*17.+sd,step(0.,q.x)*7.)));float ed=pf-x;
  vec2 g=vec2(q.x*3.4,v*13.)+n*1.1;vec2 gi=floor(g),gf=fract(g);float m1=9.,m2=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 b=vec2(float(i),float(j)),h=hash22(gi+b+floor(sd));float l=length(b+h-gf);if(l<m1){m2=m1;m1=l;}else if(l<m2)m2=l;}
  float ck=smoothstep(.12,.0,m2-m1),core=ln(q.x+.10*(vnoise(vec2(v*9.,sd))-.5),0.,.07);
  a=smoothstep(0.,.1,ed)*(.34+.62*ck+.25*(1.-m1))+ln(ed,.05,.06)*.55+core;a=clamp(a,0.,1.)*step(v,hd)*smoothstep(1.,.45,t+.25*n);c=mix(vec3(.34,.62,.92),vec3(1.3,1.45,1.55),clamp(ck*.75+core+ln(ed,.05,.05)*.5,0.,1.));op=.8;}
 else if(sfK==3||sfK==4){                      // 爐底的炭：裂紋透火；炸開時火牆往外推
  float bm=sfK==4?1.:0.,sc=mix(3.,6.,bm),n=f3(q*sc+sd),v=abs(vnoise(q*sc*1.5+n*1.6+sd)-.5)*2.,ck=smoothstep(.20,.02,v),R=bm>.5?1.-pow(1.-clamp(age/.42,0.,1.),2.4):1.,pulse=.72+.28*sin(age*5.+n*8.);
  float edge=smoothstep(1.,.55,r),heat=bm>.5?smoothstep(1.,.15,t*1.15+r*.25):smoothstep(0.,.35,age)*pulse;
  float fw=bm>.5?ln(r+.07*(n-.5),R*.95,.13)*(1.-R*.72)*1.5:0.,rim=bm>.5?0.:ln(r+.10*(n-.5),.80,.10)*.8*heat;float in1=bm>.5?step(r,R):1.;
  float coal=edge*in1*(bm>.5?.62*(1.-t):.40*smoothstep(0.,.3,age)),gl=ck*edge*in1*heat;
  a=clamp(coal+gl+fw+rim,0.,1.);c=(vec3(.05,.035,.03)*coal+mix(vec3(1.5,.34,.05),vec3(1.9,1.1,.35),ck*heat)*gl*1.25+mix(vec3(1.7,.42,.06),vec3(2.,1.35,.6),fw)*(fw+rim))/max(coal+gl+fw+rim,1e-3);if(bm<.5)a*=smoothstep(1.,.96,t);op=clamp((coal+.35*(gl+fw+rim))/max(a,1e-3),0.,1.);}
 else if(sfK==10){                             // 一點墨落在宣紙上
  float e=1.-pow(1.-t,4.),n=f3(vec2(cos(th),sin(th))*1.9+sd),h=vnoise(vec2(th*5.1+sd,2.)),R=e*(.34+.34*n+.42*pow(h,4.));float k=smoothstep(R,R*.72,r),hal=smoothstep(R*1.5,R*.7,r)*.32;a=max(k*.92,hal)*(1.-smoothstep(.45,1.,t+.25*n));c=mix(vec3(.12,.13,.16),vec3(.03,.034,.05),k);}
 else if(sfK==11){                             // 爐影：三足兩耳，肚子裡是火
  vec2 p=q*vec2(1.05,1.);p.y+=.02;float up=smoothstep(0.,.22,age);float by=(p.y+.12)/.46,bw=.50*sqrt(max(0.,1.-by*by));float body=smoothstep(.02,-.02,abs(p.x)-bw)*step(abs(by),1.);
  float neck=step(abs(p.x),.30-.05*(p.y-.3))*step(.26,p.y)*step(p.y,.44),lip=smoothstep(.02,0.,max(abs(p.x)-.40,abs(p.y-.46)-.035));float ears=smoothstep(.045,.02,abs(length(vec2(abs(p.x)-.44,(p.y-.50)*.8))-.13))*step(.42,p.y);
  float legs=0.;for(int i=-1;i<=1;i++){float x0=float(i)*.32;legs=max(legs,smoothstep(.02,-.01,abs(p.x-x0*(1.+.18*(-.45-p.y)))-(.065-.03*smoothstep(-.5,-.9,p.y)))*step(-.92,p.y)*step(p.y,-.38));}
  float lj=.52+.42*smoothstep(.12,.6,age),lid=step(abs(p.x),.34*sqrt(max(0.,1.-pow(max(p.y-lj,0.)/.17,2.))))*step(lj,p.y)*step(p.y,lj+.17)+smoothstep(.055,.03,length(p-vec2(0.,lj+.21)));
  float s=clamp(max(max(body,neck),max(max(lip,ears),max(legs,lid))),0.,1.);float fl=f3(vec2(p.x*4.5,p.y*3.-age*4.5)+sd),win=0.;for(int i=-1;i<=1;i++)win=max(win,smoothstep(.09,.045,length((p-vec2(float(i)*.24,-.08-.03*abs(float(i))))*vec2(1.,.82))));
  float jet=smoothstep(.26+.18*p.y,0.,abs(p.x))*smoothstep(.40,.5,p.y)*smoothstep(1.,.42,p.y+.35*fl)*smoothstep(.06,.2,age);float ed=smoothstep(.0,.16,abs(p.x)/max(bw,.05)-.72)*body;
  float fade=up*smoothstep(1.,.5,t);a=clamp(s*.62+win+jet,0.,1.)*fade;c=mix(vec3(.55,.13,.02)+vec3(1.1,.42,.08)*fl*fl+vec3(1.4,.7,.22)*ed*.7,vec3(2.1,1.45,.62),clamp(win+jet*.8,0.,1.));op=.55;}
 else if(sfK==12){float g=exp(-r*r*4.2)*smoothstep(1.,.6,r);a=g*sfC.w;c=sfC.rgb;op=.12;}
 else{                                         // 霜劍：冰的稜面
  vec3 N=normalize(cross(dFdx(vW),dFdy(vW))),V=normalize(uCam-vW);float fr=pow(1.-abs(dot(N,V)),2.),f=dot(N,normalize(vec3(.4,.8,.3)))*.5+.5,n=f3(vW.xz*5.+vW.y*7.),v=smoothstep(.07,0.,abs(vnoise(vW.xz*3.3+vW.y*4.)-.5));
  c=mix(vec3(.20,.46,.80),vec3(.92,1.12,1.28),f*f*.8+fr*.6)+vec3(.5,.62,.7)*v*.6+n*.12;a=(.66+.3*fr+.2*v)*smoothstep(1.,.62,t+n*.35);op=.92;}
 a*=vis*sfA.w;o=vec4(c*a,a*op);}`;
function mesh(v) { const vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); return { vao, n: v.length / 3 }; }
function initGL() {
  try {
    prog = program(VS, FS, 'sfArt'); const g = n => { const v = [], f = i => i / n * 2 - 1; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) v.push(f(i), 0, f(j), f(i + 1), 0, f(j), f(i + 1), 0, f(j + 1), f(i), 0, f(j), f(i + 1), 0, f(j + 1), f(i), 0, f(j + 1)); return mesh(v); }; GRID = g(14); QUAD = g(1);
    const v = [], ringOf = (z, w, h) => [[w, 0, z], [0, h, z], [-w, 0, z], [0, -h, z]], sec = [[0, .012, .012], [.05, .03, .03], [.07, .018, .018], [.25, .016, .016], [.26, .15, .03], [.30, .13, .035], [.31, .062, .02], [.55, .070, .022], [.86, .052, .017], [1, .002, .002]].map(q => ringOf(...q)), jag = [[.40, .16], [.52, .13], [.63, .105]];
    for (let i = 0; i + 1 < sec.length; i++) for (let k = 0; k < 4; k++) { const a = sec[i][k], b = sec[i][(k + 1) % 4], c = sec[i + 1][(k + 1) % 4], d = sec[i + 1][k]; v.push(...a, ...b, ...c, ...a, ...c, ...d); }
    for (const [z, w] of jag) for (const s of [1, -1]) for (const h of [.012, -.012]) v.push(s * .055, 0, z - .06, s * w, 0, z + .05, s * .05, h, z + .02, s * .055, 0, z + .07, s * w, 0, z + .05, s * .05, h, z + .02);      // 劍身兩側的冰刺
    SWORD = mesh(v);
  } catch (e) { bad = true; XX.logErr('shifu.arts.gl', e); }
}
const M = new Float32Array(16);
function draw() {
  const now = XX.time, dead = o => o && (now - o.t0 >= o.dur || now < o.t0 - 1); if (dead(decal)) decal = null; if (dead(lamp)) lamp = null; if (dead(blade)) blade = null; if (dead(forge)) forge = null; while (blots.length && dead(blots[0])) blots.shift();
  if (!decal && !lamp && !blade && !forge && !blots.length || bad) return; if (!prog) { initGL(); if (bad) return; }
  const p = prog, u = n => p.u(n), cp = S.cam.pos, low = (XX.atmo && XX.atmo.quality ? XX.atmo.quality() : 0) < 1; gl.useProgram(p); setCommon(p); gl.enable(gl.BLEND); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.uniform1f(u('sfL'), low ? 1 : 0);
  let fx = P.x - cp[0], fy = P.y + 1.3 - cp[1], fz = P.z - cp[2]; const fl = hyp(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl; const rl = hyp(fx, fz) || 1, rx = -fz / rl, rz = fx / rl; gl.uniform3f(u('sfR'), rx, 0, rz); gl.uniform3f(u('sfU'), -rz * fy, rz * fx - rx * fz, rx * fy);
  const put = (k, o, x, y, z, r, asp, a, m) => { const age = now - o.t0; gl.uniform1i(u('sfK'), k); gl.uniform4f(u('sfP'), x, y, z, 0); gl.uniform4f(u('sfG'), r, o.yaw || 0, asp, 0); gl.uniform4f(u('sfA'), clamp(age / o.dur, 0, 1), Math.max(0, age), o.seed || 0, a); gl.bindVertexArray(m.vao); gl.drawArrays(gl.TRIANGLES, 0, m.n); };
  if (decal) { const o = decal, f = o.follow; gl.uniform4f(u('sfC'), 0, .42 + .58 * (XX.day ? XX.day.dayK : 1), 0, o.beat > 0 ? clamp((now - o.beat) / .8, 0, 1) : 1); put(o.kind, o, f ? f.x : o.x, f ? XX.groundY(f.x, f.z, f.y + .6) : o.y, f ? f.z : o.z, o.r, o.hw ? o.hw / o.r : 1, 1, GRID); }
  if (lamp) { const o = lamp, f = o.follow, q = (now - o.t0) / o.dur, a = o.a * Math.min(1, (now - o.t0) * 9) * (o.dur > 99 ? 1 : 1 - q * q) * (o.flick ? .85 + .15 * Math.sin(now * 11) * Math.sin(now * 6.3) : 1); gl.uniform4f(u('sfC'), o.col[0], o.col[1], o.col[2], a); put(12, o, f ? f.x : o.x, f ? f.y + o.oy : o.y, f ? f.z : o.z, o.r, 1, 1, QUAD); }
  for (const o of blots) put(10, o, o.x, o.y, o.z, o.r, 1, 1, QUAD);
  if (forge) { const e = clamp((now - forge.t0) / .3, 0, 1), s = 2.1 * (.7 + .3 * (1 - (1 - e) * (1 - e))); put(11, forge, forge.x, forge.y + s * .9, forge.z, s, 1, 1, QUAD); }
  if (blade) {
    const o = blade, age = now - o.t0, k = clamp(age / .26, 0, 1), d = o.len * (1 - (1 - k) * (1 - k)) - 2.6, L = 3.4, w = 3.4, gy = .16 * Math.sin(k * PI); M[0] = o.dz * w; M[1] = 0; M[2] = -o.dx * w; M[3] = 0; M[4] = 0; M[5] = w; M[6] = 0; M[7] = 0; M[8] = o.dx * L; M[9] = -.02 * L; M[10] = o.dz * L; M[11] = 0; M[12] = o.x + o.dx * d; M[13] = o.y + gy; M[14] = o.z + o.dz * d; M[15] = 1;
    gl.uniformMatrix4fv(u('sfM'), false, M); put(20, o, 0, 0, 0, 1, 1, 1, SWORD); if (!o.broke && age > .42) { o.broke = 1; for (let i = 0; i < 14; i++) snow(o.x + o.dx * (d + rnd() * L), o.y, o.z + o.dz * (d + rnd() * L), .9); }
  }
  gl.bindVertexArray(null);
}
XX.reg('drawFxLate', draw, 'shifuArts');

// ---- 聲音：滴水與筆、鐘與冰、火與爐 ----
let NB = null; const snd = f => { if (!S.sfx) return; try { AC = AC || new AudioContext(); if (AC.state !== 'running') return; f(AC.currentTime, AC.destination); } catch (e) { /* 沒有聲音 */ } };
const sine = (t, f, f1, l, g, type) => { const o = AC.createOscillator(), a = AC.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + l * .7); a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0001, t + l); o.connect(a); a.connect(AC.destination); o.start(t); o.stop(t + l + .02); };
const air = (t, f, f1, l, g, q) => { if (!NB) { NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const b = NB.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = rnd() * 2 - 1; } const s = AC.createBufferSource(), w = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = NB; w.type = 'bandpass'; w.Q.value = q || .8; w.frequency.setValueAtTime(f, t); w.frequency.exponentialRampToValueAtTime(f1, t + l); a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + l * .25); a.gain.exponentialRampToValueAtTime(.0001, t + l); s.connect(w); w.connect(a); a.connect(AC.destination); s.start(t, rnd() * .3); s.stop(t + l + .02); };
const tone = {
  drop: n => snd(t => { const f = [392, 440, 523, 587][n | 0] || 440; sine(t, f * 2.2, f, .22, .07); sine(t + .015, f, 0, .5, .03); }), brush: k => snd(t => air(t, 900, 2600, .2 + .35 * k, .05 * k, .7)),
  bell: k => snd(t => { for (const [m, a, l] of [[1, 1, 1.5], [2.76, .42, .9], [5.4, .18, .5]]) sine(t, 988 * m, 0, l, .05 * a * k); }), slice: k => snd(t => { air(t, 5200, 1500, .32, .10 * k, 1.1); sine(t, 1976, 1480, .5, .03); sine(t + .3, 3136, 0, .22, .018); }),
  roar: k => snd(t => air(t, 160, 520, .6, .16 * k, .6)), boom: () => snd(t => { sine(t, 120, 38, .7, .34, 'triangle'); air(t, 700, 110, .75, .26, .5); sine(t + .05, 523, 494, .9, .035); })
};

// =====================================================================================================
// 試招的演出：師父站在場邊。玄霜自己慢慢出招，讓人練閃
// =====================================================================================================
SF.scene('trial', async c => {
  const k = c.id, Y = SF.spots.YARD, q = k === 'xuanshuang' ? { x: Y.x + 7, z: Y.z + 3.2 } : { x: Y.x + 5.6, z: Y.z + 1.6 }, talk = (t, sec) => { const F = XX.ch1._int.NPCS.find(n => n.sf === k); if (XX.greetBubble && F) XX.greetBubble.say({ name: SF.who[k].name, text: t, h: () => 1.95, at: o => { o.x = F.x; o.y = F.y; o.z = F.z; o[0] = F.x; o[1] = F.y; o[2] = F.z; return o; } }); }; q.yaw = Math.atan2(P.x - q.x, P.z - q.z); c.place(k, q); const L = TRY[k]; await c.wait(1.2); talk(L[0]);
  if (k !== 'xuanshuang') { await c.wait(9); talk(L[1]); return void await c.until(() => false, 90); }
  await c.wait(3.2); let n = 0, ok = 0; const off = { on: true }; c.onEnd(() => { off.on = false; if (off.h) off.h.cancel(); });
  for (;;) {      // 一線劍氣：地上先亮 1.5 秒，越來越快一點，最快 1.1 秒。被掃到只掉一點氣血
    const yaw = Math.atan2(P.x - q.x, P.z - q.z); q.yaw = yaw; c.place(k, { x: q.x, z: q.z, yaw }); const w = Math.max(1.1, 1.5 - n * .05); off.h = C.enemyStrike({ shape: 'line', x: q.x, z: q.z, y: P.y, yaw, len: Math.min(16, hyp(P.x - q.x, P.z - q.z) + 3), w: 1.7, delay: w, dmg: 1, element: 'ice', onStrike: hit => { if (!off.on) return; tone.slice(.5); if (hit && XX.isDodging()) { if (++ok === 1) talk(L[2]); } else if (hit && n < 3) talk(L[1]); } });
    n++; await c.wait(w + 2.3);
  }
});
const TRY = {
  yunlan: ['先出三招看看。墨會自己落下。', '站進圈裡來。那一塊地，是你的。'],
  xuanshuang: ['我出劍。你閃。', '早了。再來。', '聽見了？出手。'],
  chiyang: ['打！別停！停了火就涼了！', '再旺！再旺！炸了有老夫！']
};

// ---- 技能書：師門一欄 ----
A.info = k => { k = SF.idOf(k) || k; return TEXT[k] ? { name: SF.who[k].art, line: TEXT[k][0], how: TEXT[k][1], seal: TEXT[k][2] } : null; };
/** 技能書用：小標（一行）與說明欄；沒有絕學就是空字串 */
A.bookLine = () => { const a = A.active(); if (!a || a.trial) return ''; const w = SF.who[a.id]; return '<span class="sf-bl" style="--c:' + w.col + '"><b>' + w.ch + '</b><i>師門絕學・' + w.art + '</i><em>' + TEXT[a.id][0] + '</em></span>'; };
A.bookCard = () => { const a = A.active(); if (!a || a.trial) return ''; const w = SF.who[a.id], q = TEXT[a.id]; return '<div class="sf-bk"><div class="h"><span>師門絕學　' + w.art + '</span><small>' + w.name + '・第' + '一二三'[a.form - 1] + '式</small></div><p>' + q[1] + '</p><p class="s">' + q[2] + '</p><p class="s">自己會發動，不用按鍵，不佔技能欄。</p></div>'; };
{
  const c = document.createElement('style'); c.textContent = '#sfSeal.yunlan b{line-height:24px}#sfSeal.yunlan s{display:block;position:absolute;bottom:7px;left:9px;width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.16);box-shadow:0 0 0 1px rgba(207,224,234,.35)}#sfSeal.yunlan s:nth-of-type(2){left:16px;bottom:5px}#sfSeal.yunlan s:nth-of-type(3){left:23px}#sfSeal[data-m="1"] s:nth-of-type(-n+1),#sfSeal[data-m="2"] s:nth-of-type(-n+2),#sfSeal[data-m="3"] s{background:#f4f8fa}#sfSeal.yunlan.hot b{background:#eef2ee;color:#1b1d22}#sfSeal.yunlan.hot s{background:#1b1d22}' +
    '#sfSeal.xuanshuang.hot{filter:drop-shadow(0 0 5px #a9dcff)}#sfSeal.xuanshuang.hot b{background:radial-gradient(circle,#2a5f86,#123049);color:#fff}#sfSeal.xuanshuang.hot::before,#sfSeal.xuanshuang.hot::after{content:"";position:absolute;inset:-4px;background:conic-gradient(from 0deg,transparent 0 10deg,#dff4ff 12deg 14deg,transparent 16deg 60deg,transparent 60deg 70deg,#dff4ff 72deg 74deg,transparent 76deg 120deg,transparent 120deg 130deg,#dff4ff 132deg 134deg,transparent 136deg 180deg,transparent 180deg 190deg,#dff4ff 192deg 194deg,transparent 196deg 240deg,transparent 240deg 250deg,#dff4ff 252deg 254deg,transparent 256deg 300deg,transparent 300deg 310deg,#dff4ff 312deg 314deg,transparent 316deg);-webkit-mask:radial-gradient(circle,transparent 62%,#000 64%);mask:radial-gradient(circle,transparent 62%,#000 64%);border-radius:50%}#sfSeal.xuanshuang.hot::after{transform:rotate(30deg)}' +
    '#sfSeal.chiyang.hot b{background:radial-gradient(circle at 50% 80%,#ff8a2a,#8a2408 70%);color:#fff3d0}#sfSeal.chiyang.hot{--c:#ffc04a;filter:drop-shadow(0 0 6px #ff7a20)}#sfSeal.chiyang[data-m=ash] b{color:#8d7a6c}' +
    '.sf-bl{display:flex;align-items:center;gap:8px;min-width:0;margin:0 14px;font:600 13px/1.3 "Noto Serif TC","Songti TC",serif;color:#5b4a36}.sf-bl b{flex:none;width:24px;height:24px;border-radius:50%;background:#2a2018;color:var(--c);font:700 14px/24px "Kaiti TC","STKaiti","KaiTi",serif;text-align:center}.sf-bl i{flex:none;font-style:normal;font-weight:700;color:#3a2b1c}.sf-bl em{font-style:normal;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}@media(max-width:900px){.sf-bl em{display:none}}' +
    '.sf-bk{margin:10px 0 6px;padding:9px 12px 7px;border:1px solid rgba(110,80,45,.5);border-left:3px solid #7a4a2a;border-radius:3px;background:rgba(255,250,235,.45)}.sf-bk .h{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font:700 15px/1.5 "Kaiti TC","STKaiti","KaiTi",serif;color:#33261a}.sf-bk .h small{font:600 11.5px/1.4 "Noto Serif TC",serif;color:#7a6244}.sf-bk p{margin:3px 0 0;font:500 12.5px/1.65 "Noto Serif TC","Songti TC",serif;color:#41331f}.sf-bk p.s{color:#6d5a42;font-size:12px}'; document.head.appendChild(c);
}
A._ = { st, T, per, hear: e => hear(e || 1), boom, ring: inkRing, sword, get art() { return { decal, lamp, blade, forge, blots }; } };
})();
