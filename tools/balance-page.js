// balance-page.js — balance.mjs 放進遊戲裡執行的那一半（window.BAL）。只擺好角色、呼叫遊戲自己的公式，不自己算傷害。
//   builds：五種配裝；sheet(c, who)：一個角色的數字；tables()：區域、任務、獎勵、境界表；fight()：真的自動戰鬥，量每分鐘幾隻。
(() => {
'use strict';
const C = XX.combat, DB = XX.DB, PL = XX.player, TL = XX.townLife, GG = XX.gearGen, R = XX.realm, RT = DB.realm2, D = () => C.derived(), EXT = {};
C.modSources.push(() => EXT);
const sum = (o, f) => Object.values(o).reduce((a, x) => a + f(x), 0);

// ---- 每一招、整套輪替的每秒傷害（暴擊取期望值；冷卻、收招、出手速度都照遊戲）----
const foe = P => ({ lv: Math.round(P), alive: true, statuses: [], hp: 1e9, hpMax: 1e9, element: 'physical', x: 0, z: 0, y: 0, h: 1.6 });
function hit(id, e, o) { const n = C.preview(id, e, { ...o, crit: false }).dmg, c = C.preview(id, e, { ...o, crit: true }).dmg; return n + (c - n) * Math.min(1, (D().crit + (o.critBonus || 0)) / 100); }
function basic(P) { const B = XX.heroBeat, K = B.k('sword'), p = B.preset, w = p.kind[B.kindOf('sword')], e = foe(P); let d = 0; for (let i = 0; i < 3; i++) d += hit('basic', e, { mult: C.tune.basic.mult[i] * K, basic: true, slot: 'melee', rank: 1 }); const s = a => a[0] + a[1] + a[2]; return d / (s(w.len) / B.rate(D().atkSpd) + s(p.stop)); }
function skill(id, P) { const s = DB.skill(id), I = C.skillInfo(id), per = hit(id, foe(P), { rank: C.rankOf(id) || 1, critBonus: (s.params && s.params.critBonus) || 0, slot: s.slot }), busy = I.castTime + s.recovery / (1 + Math.max(0, D().atkSpd) / 100), cyc = Math.max(I.cd, busy); return { id, dps: per * Math.max(1, s.hits | 0) / cyc, busy: busy / cyc, cost: I.cost / cyc }; }
function rot(P) { let d = 0, busy = 0; for (const s of ['melee', 'ranged']) { const id = PL.equipped[s]; if (id) { const x = skill(id, P); d += x.dps; busy += x.busy; } } return (busy > 1 ? d / busy : d) + basic(P) * Math.max(0, 1 - busy); }
const tough = () => { const d = D(), f = d.hpMax / (1 - Math.min(85, d.dr) / 100) / (1 - d.dodge / 100); return { p: f * (1 + d.pdef / 100), m: f * (1 + d.mdef / 100) }; };
function buffOn(id) {
  PL.buffs = PL.buffs.filter(b => !b.bal); if (id) { const s = DB.skill(id), def = C.effectOf(id), I = C.skillInfo(id), b = { bal: 1, id, name: s.name, el: s.element, t: 99, dur: 99, k: I.potency, def, mods: {}, sa: def.sa || 0, sk: s, rank: C.rankOf(id) || 1, fx: [], r: 0, pulseT: 0, hotAcc: 0 }; for (const k in def.mods) b.mods[k] = def.mods[k] * (def.mods[k] > 0 ? I.potency : 1); PL.buffs.push(b); } C.recalc();
}
function full(P) {      // 增益招式有多少時間開著，就照比例算
  const id = PL.equipped.buff; buffOn(null); const a = rot(P), e = tough(); if (!id) return { dps: a, e }; const I = C.skillInfo(id), u = Math.min(1, I.dur / (I.cd + I.castTime)); buffOn(id); const b = rot(P), f = tough(); buffOn(null); return { dps: a * (1 - u) + b * u, e: { p: e.p * (1 - u) + f.p * u, m: e.m * (1 - u) + f.m * u } };
}

// ---- 擺角色 ----
const SLOT = { robe: 'body', offhand: 'artifact', head: 'head', legs: 'legs', feet: 'feet', jewel: 'jewel', mount: 'mount', token: 'token' }, SLOTS = ['blade', ...Object.keys(SLOT)], avail = s => DB.skills.filter(q => (!s || q.slot === s) && R.meets(q.req));
function fill() { const s = R.state(); for (const [k, f] of [['m', 0], ['i', 4]]) if (s[k]) s[k].hist = s[k].hist.map((v, j) => RT[f + j].max); R.setDantian(R.dantianK()); }      // 每個境界都當作練滿才往上；setDantian 只是請遊戲重算戰力
function realm(c) {
  if (!c.i) XX.debug.clearImmortal(); XX.debug.setRealm('m', c.m[0], c.m[1]); if (c.i) XX.debug.setRealm('i', c.i[0], c.i[1]); if (c.full) fill(); for (const k in PL.alloc) PL.alloc[k] = 0; for (const k in PL.learned) delete PL.learned[k]; PL.equipped = { melee: null, ranged: null, buff: null, passive: null }; PL.buffs = []; const b = TL.state.buffs; for (const k in b || {}) delete b[k]; for (const k in EXT) delete EXT[k]; C.recalc(); const r = XX.debug.realm(); return { P: r.P, pts: r.totals };
}
function practice(x) {      // 一路打過 x 場之後，招式與門派練到幾級
  let y = x, L = 0; while (y >= 8 + 6 * L ** 1.25) { y -= 8 + 6 * L ** 1.25; L++; } let z = 3 * x, t = 0; while (z >= 60 + 30 * t ** 1.3) { z -= 60 + 30 * t ** 1.3; t++; } const S = XX.skillProf.state; S.s = {}; S.b = {}; S.t = [t, 0]; for (const s of DB.skills) S.s[XX.skillProf.chainKey(s.id)] = [L, 0]; for (const f of DB.factions) S.b[f.id] = [Math.round(t * 1.3), 0]; C.recalc();
}
function wear(o, slots) {
  for (const s of SLOTS) TL.equip(s, null); let n = 0; for (const sl of slots || SLOTS) { const cat = sl === 'blade' ? 'sword' : SLOT[sl], b = GG.BASES[cat].findIndex(x => !x.heir && o.g >= x.g0 && o.g <= x.g1), sp = { cat, b: Math.max(0, b), g: o.g, q: o.q, els: [], seed: 12345 + n * 777, up: o.up, src: 'normal', so: 0, ...(o.x ? o.x(sl, n) : {}) }; n++; if (!sp.af) sp.af = GG.roll({ cat, base: sp.b, grade: o.g, qual: o.q, seed: sp.seed }).af; const id = TL.giveGear(sp); if (!id) throw new Error('裝備 ' + cat); TL.equip(sl, id); } C.recalc();
}
const alloc = a => { for (const k in PL.alloc) PL.alloc[k] = Math.round(a[k] || 0); C.recalc(); }, spent = () => Object.keys(PL.learned).reduce((n, id) => n + C.skillSpent(id), 0), learn = (id, r) => { PL.learned[id] = r; };
function pickAttacks(P) { const ids = ['melee', 'ranged'].map(s => avail(s).map(q => skill(q.id, P)).sort((a, b) => b.dps - a.dps)[0]); ['melee', 'ranged'].forEach((s, i) => { if (ids[i]) { PL.learned[ids[i].id] = PL.learned[ids[i].id] || 1; PL.equipped[s] = ids[i].id; } }); C.recalc(); }
const worth = P => { const x = full(P); return x.dps * Math.sqrt(x.e.p + x.e.m); };
function pickBuff(P) { let v = -1, b = null; for (const s of avail('buff')) { const had = PL.learned[s.id]; PL.learned[s.id] = had || 1; PL.equipped.buff = s.id; C.recalc(); const w = worth(P); if (!had) delete PL.learned[s.id]; if (w > v) { v = w; b = s.id; } } if (b) { PL.learned[b] = PL.learned[b] || 1; PL.equipped.buff = b; } C.recalc(); }
function spend(P, n) {      // 技能點一點一點投到當下最划算的地方
  let left = n - spent(); for (let g = 0; left > 0 && g < 60; g++) { const v0 = worth(P), L = []; for (const s of avail()) { const r = PL.learned[s.id] | 0; if (r >= 10 || !r && s.slot !== 'passive' && (g + 1) % 3) continue; const c = r ? C.rankPrice(r) : 1; if (c > left) continue; PL.learned[s.id] = r + 1; C.recalc(); L.push([(worth(P) - v0) / c, s.id, c]); if (r) PL.learned[s.id] = r; else delete PL.learned[s.id]; } L.sort((a, b) => b[0] - a[0]); let did = 0; for (const q of L.slice(0, Math.max(1, Math.ceil(left / 14)))) if (q[0] > 0 && q[2] <= left) { PL.learned[q[1]] = (PL.learned[q[1]] | 0) + 1; left -= q[2]; did++; } C.recalc(); if (!did) break; }
}
function bestStats(P, n) { const K = Object.keys(PL.alloc), step = Math.max(1, Math.round(n / 20)); for (const k of K) PL.alloc[k] = 0; for (let left = n; left > 0;) { const q = Math.min(step, left); let v = -1, b = K[0]; for (const k of K) { PL.alloc[k] += q; C.recalc(); const w = worth(P); PL.alloc[k] -= q; if (w > v) { v = w; b = k; } } PL.alloc[b] += q; left -= q; } C.recalc(); }
const core = (P, tier, n, W) => Array.from({ length: n }, (_, i) => XX.yaohe.make(W ? ['qz_thunder_qilin', 'qinghu', 'qz_silver_ape', 'qz_sword_guard'][i % 4] : 'qinghu', { tier, p: P, prefix: 'fierce', rank: 7 })).sort((a, b) => (W ? sum(b.lines || [], l => (W[l.m] || 0) * l.v) - sum(a.lines || [], l => (W[l.m] || 0) * l.v) : b.lines.length - a.lines.length))[0];

// 隨便配 weak、輕鬆 casual、一般 normal、強 strong、極限 best。c：{ m, i, cap 當下能拿的最高品階, kills 走到這裡約打了幾隻 }
const builds = {
  weak(c) { const r = realm(c), P = r.P; practice(c.kills * 2); wear({ g: Math.max(0, c.cap - 2), q: 1, up: 0 }, ['blade', 'robe', 'feet', 'head']); const n = Math.floor(r.pts.stat * .7 / 6); alloc(Object.fromEntries(Object.keys(PL.alloc).map(k => [k, n]))); pickAttacks(P); const b = avail('buff')[0]; if (b) { learn(b.id, 1); PL.equipped.buff = b.id; } for (const s of avail('passive').slice(0, 3)) learn(s.id, 1); for (const s of ['melee', 'ranged']) if (PL.equipped[s] && spent() < r.pts.skill) learn(PL.equipped[s], 2); return r; },
  casual(c) { const r = realm(c), P = r.P, n = Math.round(r.pts.stat * .7), m = c.i ? 'spirit' : 'strength'; practice(c.kills * 4); wear({ g: Math.max(0, c.cap - 2), q: 1, up: 3 }); alloc({ [m]: n * .45, vitality: n * .35, agility: n * .2 }); pickAttacks(P); const b = avail('buff').sort((x, y) => y.lv - x.lv)[0]; if (b) { learn(b.id, 1); PL.equipped.buff = b.id; } for (const s of avail('passive').filter(s => /^(jw|jn|sw)_/.test(s.id)).slice(0, 5)) if (spent() < r.pts.skill) learn(s.id, 1); for (let k = 2; k <= 3; k++) for (const s of ['melee', 'ranged']) if (PL.equipped[s] && spent() < r.pts.skill) learn(PL.equipped[s], k); return r; },
  normal(c) { const r = realm(c), P = r.P, n = r.pts.stat, a = Math.round(n * .5), v = Math.round(n * .3); practice(c.kills * 6); wear({ g: Math.max(0, c.cap - 1), q: 2, up: Math.min(7, 2 + Math.round(P / 9)) }); alloc({ [c.i ? 'spirit' : 'strength']: a, vitality: v, agility: n - a - v }); pickAttacks(P); pickBuff(P); const L = avail('passive').filter(s => /^(jw|jn|sw)_/.test(s.id)); for (const s of L) if (spent() < r.pts.skill) learn(s.id, 1); for (let k = 2; k <= 5; k++) for (const s of ['melee', 'ranged', 'buff']) if (PL.equipped[s] && spent() < r.pts.skill) learn(PL.equipped[s], k); for (const s of L) if (spent() < r.pts.skill) learn(s.id, 2); return r; },
  strong(c) {
    const r = realm(c), P = r.P, g = c.cap, up = P < 5 ? 4 : P < 12 ? 7 : P < 25 ? 9 : 11, tier = P < 20 ? 0 : P < 35 ? 1 : 2, st = P >= 5, n = r.pts.stat; practice(c.kills * 12);
    wear({ g, q: P < 9 ? 3 : 4, up, x: (sl, i) => { const af = [9, 5, 24, 11].slice(0, g), o = { af, ar: af.map(() => [5e5, 5e5]), els: [['metal', 'fire', 'earth'][i % 3]] }; if (up >= 10 && !i) o.sp = { n: 'x', k: 0, lv: 5, xp: 0 }; if (P >= 14 && i < 3) { o.so = 1; o.cores = [core(P, tier, 4)]; } return o; } });
    Object.assign(EXT, { crit: 6, critDmg: st ? 24 : 18, physAtk: st ? 6.5 : 4, spellAtk: st ? 6.5 : 4, dr: st ? 1.5 : 0, def: st ? 6 : 0, dmg: st ? 1.5 : 0 }); if (c.i && c.i[0] >= 5) { EXT.spellAtk += 9; EXT.hp = 8; }      // 夥伴與丹藥
    for (const b of ['pf_feng', 'dish_noodle']) TL.addBuff(b); alloc({ [c.i ? 'spirit' : 'strength']: n * .6, vitality: n * .25, agility: n * .15 }); pickAttacks(P); pickBuff(P); spend(P, r.pts.skill); pickAttacks(P); pickBuff(P); return r;
  },
  best(c) {
    const r = realm(c), P = r.P, g = c.cap, up = P < 5 ? 5 : P < 12 ? 8 : P < 25 ? 12 : 15, tier = P < 12 ? 0 : P < 20 ? 1 : P < 35 ? 2 : 3, st = P >= 5, n = r.pts.stat, W = { dmg: 1.2, critDmg: .6, crit: 1.6, dmgSpell: .7, hp: .6, dr: .8, pen: .4, cdr: .8, dmgSword: .7, atkSpd: .4 }; practice(c.kills * 30);
    wear({ g, q: P < 5 ? 3 : P < 12 ? 4 : 5, up, x: sl => { const af = (g >= 3 ? [9, 5, 28, 26] : [9, 5]).slice(0, g), o = { af, ar: af.map(() => [9e5, 9e5]), els: ['metal'], ln: P < 9 ? 0 : P < 20 ? 2 : 3, f: 1, px: 1 }; if (up >= 10) o.sp = { n: 'x', k: sl === 'robe' ? 1 : 0, lv: 10, xp: 0 }; if (P >= 9) { o.so = 3; o.cores = [0, 1, 2].map(() => core(P, tier, 24, W)); } return o; } });
    Object.assign(EXT, { crit: 10, critDmg: st ? 48 : 36, physAtk: st ? 15 : 10, spellAtk: st ? 9 : 4, dr: st ? 3 : 0, def: st ? 12 : 0, dmg: st ? 3 : 0 }); if (c.i && c.i[0] >= 5) { EXT.spellAtk += 18; EXT.hp = 14; EXT.statusRes = 20; }
    for (const b of ['whet', 'pf_gu', 'pf_feng', 'pf_hu', 'pf_shen', 'dan_b2', 'dan_b3', 'dan_b4', 'dish_lingzhi']) TL.addBuff(b); alloc({ [c.i ? 'spirit' : 'strength']: n * .6, agility: n * .4 }); pickAttacks(P); pickBuff(P); spend(P, r.pts.skill); pickAttacks(P); pickBuff(P); bestStats(P, n); return r;
  }
};
// 一個角色對上同戰力的普通小怪（青狐的血；攻擊係數當作 1）
function sheet(c, who) {
  const r = builds[who](c), P = r.P; C.recalc(); const x = full(P), d = D(), M = XX.enemySys.stats('qinghu', Math.round(P), false), T = XX.enemySys.types.qinghu, taken = M.atk / T.atk * 100 / (100 + d.pdef) * (1 - Math.min(85, d.dr) / 100) * (1 - d.dodge / 100);
  return { P, dps: x.dps, hp: d.hpMax, atk: d.physAtk, matk: d.spellAtk, pdef: d.pdef, crit: d.crit, critDmg: d.critDmg, dodge: d.dodge, dr: d.dr, ehp: x.e.p, power: XX.equipUi.power(), mobHp: M.hp, mobAtk: M.atk / T.atk, ttk: M.hp / x.dps, hits: d.hpMax / taken, skills: [PL.equipped.melee, PL.equipped.ranged, PL.equipped.buff] };
}

// ---- 遊戲裡的表 ----
function tables() {
  const Z = XX.enemySys.zonePop, t = {}; t.realms = RT.map(r => ({ id: r.id, name: r.name, max: r.max, omax: r.omax || r.max, jump: r.jump, step: r.step, K: r.K }));
  t.zones = XX.world.zones.filter(z => Z[z.id] && z.lv && !/meadow/.test(z.kind)).map(z => { const p = Z[z.id]; return { id: z.id, name: z.name, lv: z.lv, cap: p.cap, max: p.maxRank, boss: p.boss || null, post: !(p.cap > 0) && !p.boss, lock: !!p.suppress, pow: !!p.power, mix: p.mix.map(m => [m[0], m[1]]) }; });
  t.types = {}; for (const k in XX.enemySys.types) { const q = XX.enemySys.types[k]; t.types[k] = { n: q.name, hp: q.hp, atk: q.atk, exp: q.expMul || 1, boss: !!q.boss, elite: !!q.elite }; }
  t.mob = []; for (let p = 1; p <= 70; p++) { const s = XX.enemySys.stats('qinghu', p, false), q = XX.enemySys.types.qinghu; t.mob[p] = { hp: s.hp / q.hp, atk: s.atk / q.atk, exp: s.exp / (q.expMul || 1), st: s.stones }; }
  const q1 = q => ({ id: q.id, name: q.name, st: (q.rw && q.rw.st) || 0, coin: (q.rw && q.rw.coin) || 0, exp: (q.rw && q.rw.exp) || 0, steps: q.steps.map(s => [s.k, +s.n || 0, +s.waves || 0]) }); t.ch = {}; for (const c in XX.saga.chapters) t.ch[c] = XX.saga.chapters[c].map(q1); t.sides = XX.saga.sides.map(q1);
  t.fuben = Object.values(XX.fuben.defs).map(d => ({ id: d.id, name: d.name, rw: { first: d.rw.first, daily: d.rw.daily, perP: d.rw.perP, E: d.rw.E, E2: d.rw.E2 } })); t.today = JSON.parse(JSON.stringify(XX.today ? XX.today.RULE : {})); t.raid = XX.qzForage && XX.qzForage.list ? XX.qzForage.list.filter(s => s.kind === 'raid').map(s => XX.ch2World.raidStones ? XX.ch2World.raidStones(s.id) : 0) : [];
  const H = XX.home; t.home = H && H.TIERS ? H.TIERS.map((q, i) => ({ name: q.name, st: [].concat(q.grow || []).reduce((a, g) => a + (g['靈石'] || 0), 0) + Object.values(H.fac).reduce((a, f) => { for (let k = (f.max[i - 1] | 0) || 0; i && k < (f.max[i] | 0); k++) a += ((f.cost[k] || {})['靈石']) || 0; return a; }, 0) })) : [];
  { const V = XX.mz && XX.mz.posts; t.posts = {}; if (V) { for (const q of V.list) if (q.c > 0 && !q.w) t.posts[q.zone] = (t.posts[q.zone] || 0) + 1; t.postWait = (V.tune.respawn[0] + V.tune.respawn[1]) / 2; } }      // 站崗的人：人數固定，倒下要等一陣子，強度跟著玩家
  t.hot = XX.aura.rankedHotspots ? XX.aura.rankedHotspots().map(h => h.base) : []; return t;
}
// 吸納一次的價錢與修為、怪的戰力差修正，直接按下去看
function price(P) { return XX.realm.absorbPrice ? XX.realm.absorbPrice() : 20; }

// ---- 真的打：把角色放進一個區域，開自動，量每分鐘幾隻、修為、靈石、受的傷 ----
async function fight(o, tick) {
  const A = XX.auto, P = S.player; A.stop(''); const c = o.c, r = builds[o.who](c); for (const k of ['k', 'p']) A.set(k, 0); A.set('r', 2); try { TL.take('pill_12', 999); } catch (e) { /* 沒有 */ } TL.give('pill_12', 5);
  const z = XX.world.zones.find(q => q.id === o.zone), s = z.spot || [z.x, z.z]; XX.enemySys.clear(); XX.teleport(s[0], s[1], 0); if (XX.solid.resetHero) XX.solid.resetHero(); for (let i = 0; i < 240; i++) await tick(i % 10 ? 0 : 1); PL.hp = PL.hpMax; PL.mp = PL.mpMax; if (PL.spMax > 0) PL.sp = PL.spMax; PL.dead = false;
  const out = { zone: o.zone, who: o.who, P: r.P, sec: 0, kills: 0, E: 0, st: 0, hpK: 0, rank: [0, 0, 0, 0, 0, 0, 0, 0], ring: 0, lvl: 0, hurt: 0, low: 1, end: '', fight: 0 }, g0 = R.gain, a0 = C.addStones, E1 = R.E(r.P); let on = true;
  R.gain = (n, src) => { if (on) out.E += n / E1; return Math.round(n); }; C.addStones = n => { if (on && n > 0) out.st += n; return PL.stones; };      // 只記帳，不升級：整段都是同一個戰力
  const k = e => { if (!on || !e || e.dummy) return; out.kills++; out.hpK += e.hpMax / XX.enemySys.stats('qinghu', e.p, false).hp; out.rank[e.rank | 0]++; out.lvl += e.p; if (e.extra) out.ring++; }; XX.on('enemyKilled', k);
  try { if (!A.start()) out.end = '開不起來：' + (A.lastStop || ''); let hp = PL.hp; while (A.on && out.sec < o.sec) { await tick(0); out.sec += 1 / 30; if (PL.hp < hp) out.hurt += (hp - PL.hp) / PL.hpMax; hp = PL.hp; out.low = Math.min(out.low, hp / PL.hpMax); const m = A.mode(); if (m && m.st === 'fight') out.fight += 1 / 30; if (PL.dead) { out.end = '倒下'; break; } } if (!A.on && !out.end) out.end = A.lastStop || '停了'; }
  finally { on = false; R.gain = g0; C.addStones = a0; A.stop(''); if (PL.dead) { PL.dead = false; C.respawn && C.respawn(); } }
  const m = 60 / Math.max(1, out.sec), n = Math.max(1, out.kills); return { ...out, sec: Math.round(out.sec), perMin: out.kills * m, Emin: out.E * m, stMin: out.st * m, hpK: out.hpK / n, lvl: out.lvl / n, hurtMin: out.hurt * m, busy: out.fight / Math.max(1, out.sec), Ekill: out.E / n, stKill: out.st / n };
}
window.BAL = { builds, fill, sheet, tables, fight, price, full, rot, EXT };
})();
