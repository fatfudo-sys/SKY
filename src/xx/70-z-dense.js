// 70-z-dense.js — 妖怪刷新的總規則：主角走進（或靠近）任何一處有妖怪的地方，那裡的怪更多、回得更快，走幾秒就有得打。
//   一條規則管全部的區域，後來加的也算：只要 zonePop 裡有數量（cap > 0）就適用，不必登記。
//     · 上限：人在區內或離邊界 TU.reach 公尺以內時，cap × TU.more（低畫質、手機 × TU.lite）；離開了就回到原來的數量。
//     · 回來：一般 32～60 秒縮成四分之一（TU.back 秒之間）；精英以上仍要等原來那麼久，不會因此變多。
//     · 身邊：每半秒看一次，主角三十幾公尺內不夠 TU.near 隻，就在 20～34 公尺外、看不見的地方補一群。滿了就把遠處閒著、看不見的收掉一隻。
//     · 不欺負人：同時追著人的上限照舊（aggroCap 8），同時出手的最多 TU.turn 隻（圍著的超過 TU.crowd 隻時兩隻）；打坐、對話、安全處、剛倒下或剛傳送，身邊都不補。
//     · 凡人，和比當地弱太多的人（TU.weak）：照原來的數量。
//   不受影響：野兔草坡、只有首領的地方、首領的重生時間、cap 0 的區域（魔宗城寨自己排崗哨）、任務壓住的區域（pop.suppress）。
//   個別調整寫在 zonePop[id].dense：false = 不用這條規則；{ more, lite, back, near, turn, ring, seenD, gap } = 蓋掉這一處的數字。
//   聯機：只有主持那一區的電腦在刷，身邊的數量替區裡最多三個人各看一次（93-netmob 不必改）。
//   API XX.dense { on, tune, limit, cap(zone, pop), near(), guard(zoneId), info() }；70-enemies.js 用 back / turn / begin / near / grade / made / every / ringPoint。
(() => {
'use strict';
const XX = window.XX, ES = XX && XX.enemySys; if (!ES || !ES.net || !ES.net.spawnGroup) return;
const N = ES.net, T = ES.tune, P = S.player, PL = XX.player, hyp = Math.hypot, min = Math.min, max = Math.max, rnd = Math.random, TAU = Math.PI * 2, now = N.now;
const TU = {
  reach: 25, more: 1.8, lite: 1.35, floor: [9, 8],              // floor：原來很少的地方（鏡湖 4 隻），人在的時候至少到這個數
  back: [10, 20], backK: .25, hold: 1,                          // 秒；原來重生時間的幾成；精英照原來時間的幾倍
  near: { ultra: 7, high: 7, med: 6, low: 5 }, nearR: 36, ring: [20, 34], seenD: 30, eyes: 3,
  live: { ultra: 54, high: 54, med: 44, low: 32, phone: 30 },   // 全部活著的妖怪；mobKit 一次最多畫 64 隻，留給野獸、野兔、首領
  guarded: 40, room: 36,                                        // 靠近城寨時的總數上限（它的崗哨數到 40 就不再站人），和清到剩幾隻
  retireD: 48, over: [4, 1], grace: 4, jump: 2.5, busy: 5, turn: 3, crowd: 4, far: 20, weak: 4,
  stones: .6, bare: .4                                          // 補在身邊的：靈石打折；四成不掉裝備與妖核
};
// 兩處窄洞和血祭壇：少加一點；祭壇的數量不變，只是回得快
const OWN = { qz_bone_cave: { more: 1.45, lite: 1.12, back: 14 }, qz_mine_cave: { more: 1.5, lite: 1.17, back: 18 }, qz_blood_altar: { more: 1, lite: 1, back: 16 } };
const GUARD = new Set();                                        // 這些區域附近總數壓在 guarded 以下；mz_ 開頭的自動算
const TOUCH = typeof IS_TOUCH !== 'undefined' && IS_TOUCH, Q = () => typeof qName === 'string' ? qName : 'med', slim = () => TOUCH || Q() === 'low' || typeof AQ !== 'undefined' && AQ.on && AQ.lvl >= 3;
const W = () => XX.world || {}, of = (z, pop) => pop.dense || OWN[z.id] || TU;
const pick = (o, k) => o[k] != null ? o[k] : TU[k];
const DIST = {};                                                // 區域 id → 最近的人離它的邊界多遠（在裡面是負的）
const EYES = [], zd = (z, x, y) => z.r == null ? max(z.x0 - x, x - z.x1, z.z0 - y, y - z.z1) : hyp(x - z.x, y - z.z) - z.r;
let limit = T.maxActive, guarded = false, slowT = -9, graceT = -9, lx = 1e9, lz = 1e9, myP = 1, mortal = false, tried = -9;

const applies = (z, pop) => D.on && pop.cap > 0 && !pop.meadow && pop.dense !== false && !mortal && !(z.lv && z.lv[0] > myP + TU.weak && !pop.power);
function cap(z, pop) { const d = DIST[z.id]; return d > TU.reach || d == null || !applies(z, pop) ? pop.cap : max(pop.cap, Math.round(pop.cap * pick(of(z, pop), slim() ? 'lite' : 'more')), of(z, pop) === TU ? TU.floor[slim() ? 1 : 0] : 0); }
function limits(zones) {
  guarded = false; for (const z of zones) if ((GUARD.has(z.id) || z.id.startsWith('mz_')) && zd(z, P.x, P.z) < T.activeRange + 30) { guarded = true; break; }
  const L = TU.live; limit = !D.on ? T.maxActive : TOUCH ? L.phone : slim() ? L.low : L[Q()] || L.med; if (guarded) limit = min(limit, TU.guarded); D.limit = limit;
  try { const R = XX.realm; mortal = !!(R && R.ready && R.isMortal()); myP = R && R.ready ? R.P() : PL.lv || 1; } catch (e) { mortal = false; }
}
const seen = (x, z, y) => !!XX.sphereVisible && XX.sphereVisible(x, y + 1, z, 1.6);
const eyeD = (x, z) => { let b = 1e9; for (const o of EYES) b = min(b, hyp(o.x - x, o.z - z)); return b; };

// ---- 每半秒一次，在刷怪之前 ----
function begin(zones, tm) {
  if (tm - slowT > 1) { slowT = tm; limits(zones); }
  if (hyp(P.x - lx, P.z - lz) > 14) graceT = max(graceT, tm + TU.jump); lx = P.x; lz = P.z; if (XX.state !== 'play' || PL.dead) graceT = max(graceT, tm + 1.5);
  EYES.length = 0; EYES.push(P); const MP = XX.mp;
  if (MP && MP.online && MP.online()) for (const o of MP.live().values()) if (o.placed && MP.samePlace(o)) EYES.push(o);
  for (const z of zones) { let d = zd(z, P.x, P.z); for (let i = 1; i < EYES.length; i++) d = min(d, zd(z, EYES[i].x, EYES[i].z)); DIST[z.id] = d; }
  if (D.on && ES.list.length > (guarded ? TU.room : limit)) { retire(null); retire(null); }
  tried = -9; return limit;
}
// 收掉一隻遠處閒著、誰也看不見的
function retire(zid) {
  let b = null, bd = TU.retireD; const L = ES.list;
  for (let i = 0; i < L.length; i++) {
    const e = L[i]; if (!e.alive || e.rep || e.boss || e.aggro || e.summon || e.owner || e.saga || e.solo || e.rank > 3 || !e.zone || e.nk !== e.zone || zid && e.zone !== zid || e.state !== 'idle' && e.state !== 'wander' || e.hp < e.hpMax) continue;
    const p = ES.zonePop[e.zone]; if (!p || !(p.cap > 0) || p.meadow) continue; const d = eyeD(e.x, e.z); if (d > bd && !(d < 130 && seen(e.x, e.z, e.y))) { bd = d; b = e; }
  }
  if (!b) return false; const q = ES.wanted ? (() => { try { return ES.wanted(); } catch (e) { return null; } })() : null; if (q && q.indexOf(b.type) >= 0) return false;
  ES.remove(b); return true;
}
function count(o) { let n = 0; const L = ES.list, r = TU.nearR; for (let i = 0; i < L.length; i++) { const e = L[i]; if (e.alive && !e.boss && !e.mundane && !e.passive && hyp(e.x - o.x, e.z - o.z) < r) n++; } return n; }
const wantN = (z, pop) => { const n = of(z, pop).near; return n != null && typeof n === 'number' ? n : TOUCH ? TU.near.low : slim() ? TU.near.low : TU.near[Q()] || 6; };
// 有誰身邊不夠：補一群。回傳 true = 這一輪這一區不必再照一般的補
const RING = { x: 0, z: 0 };
function near(z, pop, zs, tm) {
  if (DIST[z.id] > TU.reach || !applies(z, pop) || tm < graceT || tm < (zs.nt || 0) || XX.state !== 'play') return false;
  if (ES.inCombat >= TU.busy) return false; const want = wantN(z, pop), sf = W().isSafe; let m = 0;
  for (const o of EYES) {
    if (m >= TU.eyes) break; if (zd(z, o.x, o.z) > TU.reach) continue; m++; if (o === P && (PL.meditating || PL.stealth) || o.dead || sf && sf(o.x, o.z)) continue;
    const n = count(o); if (n >= want) continue; if (n >= 4 && tm - (zs.kt || -9) < 2.5) continue;      // 剛打倒一隻、身邊還有：先讓他打
    if (zs.n >= cap(z, pop) && !retire(z.id) && zs.n >= cap(z, pop) + TU.over[slim() ? 1 : 0]) continue;      // 都散在遠處又收不掉（看得見）：多容幾隻
    if (ES.list.length >= limit && !retire(null)) continue;
    RING.x = o.x; RING.z = o.z; RING.y = o.y; const made = N.spawnGroup(z, pop, 0, zs.next, RING); if (!made) { D.stat.miss++; continue; }
    zs.next = null; for (let k = 0; k < made && zs.pending.length; k++) zs.pending.shift(); zs.nt = tm + .6; zs.t = max(zs.t, tm + .6); D.stat.near += made; return true;
  }
  return false;
}
// 環上的一點：先挑環上的位置，再照這一區自己的規矩（W.randomPoint）驗。區域的隨機點是「角度、半徑」兩個亂數，這裡反過來把它們算好餵進去
let fa = 0, fb = 0, fk = 0; const feed = () => fk++ & 1 ? fb : fa;
function ringPoint(z, o) {
  const w = W(), dz = ES.zonePop[z.id].dense || {}, RG = dz.ring || TU.ring, r0 = RG[0], r1 = RG[1], sd = dz.seenD || TU.seenD; let far = null;
  const ok = p => { const d = hyp(p.x - o.x, p.z - o.z); if (d < r0 || d > max(r1, TU.nearR) + 4) return false; if (Math.abs(hAt(p.x, p.z) - (o.y == null ? hAt(o.x, o.z) : o.y)) > 14 || N.inBuilding(p.x, p.z, 1.5) || !N.canStand(ES.types.qinghu, p.x, p.z, null)) return false; for (const e of EYES) if (e !== o && hyp(p.x - e.x, p.z - e.z) < 26) return false; const L = ES.list; for (let i = 0; i < L.length; i++) if (hyp(L[i].x - p.x, L[i].z - p.z) < (dz.gap || 5)) return false; return true; };
  for (let k = 0; k < 30; k++) {      // 山谷、水邊好站的地方少：後面幾次找遠一點
    let p = null;
    if (z.pick || z.r == null) p = z.pick ? z.pick(rnd, 6) : w.randomPoint(z, rnd, 4);
    else {
      const a = rnd() * TAU, d = r0 + rnd() * (r1 + (k > 11 ? 6 : 0) - r0), x = o.x + Math.cos(a) * d - z.x, y = o.z + Math.sin(a) * d - z.z, R = hyp(x, y), i0 = z.qz ? 8 : 0; if (R > z.r || R < i0 + .1) continue;
      fa = Math.atan2(y, x) / TAU; if (fa < 0) fa += 1; fb = ((R - i0) / (z.r - i0)) ** 2; fk = 0; p = w.randomPoint(z, feed, 1);
    }
    if (!p || !ok(p)) continue; if (!seen(p.x, p.z, hAt(p.x, p.z))) return p; if (!far && hyp(p.x - o.x, p.z - o.z) >= sd) far = p;
  }
  return far;
}
// 多久回來；精英以上另外記著：那段時間裡這一區補上來的都是普通的，精英不會比從前多
function back(e, zs) {
  const base = e.respawnT || T.respawn, el = e.rank >= 3 || e.elite, z = e.zone && (W().zones || []).find(q => q.id === e.zone), pop = z && ES.zonePop[e.zone]; zs.kt = now();
  if (!pop || !applies(z, pop) || DIST[e.zone] > TU.reach) return el ? max(T.respawnElite, base) : base;
  if (el) (zs.hold || (zs.hold = [])).push(now() + max(T.respawnElite, base) * TU.hold); const b = of(z, pop).back; return typeof b === 'number' ? b : min(TU.back[1], max(TU.back[0], base * TU.backK));
}
function grade(o, t, z, pop, zs, ring) {      // 出生前定階位
  const h = zs.hold; if (h) for (let i = h.length - 1; i >= 0; i--) if (h[i] <= now()) h.splice(i, 1); if (t.elite || t.boss) return; if (!applies(z, pop) || DIST[z.id] > TU.reach) { if (pop.maxRank != null) { o.elite = false; o.rank = min(pop.maxRank, (rnd() * 3) | 0); } return; }      // maxRank：人還沒走到、先鋪好的那一批也算
  if (ring || h && h.length || pop.maxRank != null) { const r = rnd(); o.elite = false; o.rank = min(pop.maxRank == null ? 3 : pop.maxRank, r < .2 ? 0 : r < .66 ? 1 : ring && r > .94 && !(h && h.length) ? 3 : 2); }
}
function made(m, zs, ring) { if (!ring) return; m.extra = 1; m.stones = Math.round(m.stones * TU.stones); if (rnd() < TU.bare) m.noDrop = true; }
// 一般的補怪離人多遠：青州各區原來是 14 公尺，回得快了就顯得近，拉到 TU.far；洞裡（自己挑點）和另外寫了 dense 的照舊
const minD = (z, pop) => { const d = pop.tune && pop.tune.minSpawnDist || T.minSpawnDist; return D.on && !z.pick && !pop.meadow && !pop.dense ? max(d, TU.far) : d; };
const close = (x, z, zn, pop) => D.on && !zn.pick && !pop.meadow && !pop.dense && (eyeD(x, z) < TU.far - 1 || eyeD(x, z) < TU.seenD && seen(x, z, hAt(x, z)));      // 一群裡的同伴：太靠近、或近處看得見，就換到另一側
const every = z => DIST[z.id] <= TU.reach ? 1.1 : T.spawnEvery;
// 輪到誰出手：圍著同一個人的，最多幾隻同時在出招
function turn(e, foe, tm) {
  if (!D.on || e.boss || e.wb || !e.zone) return true; const p = ES.zonePop[e.zone]; let lim = p && p.dense && p.dense.turn || TU.turn, n = 0; const L = ES.list, t = foe === P ? null : foe;
  if (lim > 2) { let m = 0; for (let i = 0; i < L.length; i++) { const o = L[i]; if (o.alive && o.aggro && (o.tg && o.tg !== P ? o.tg : null) === t && hyp(o.x - foe.x, o.z - foe.z) < 14) m++; } if (m > TU.crowd) lim = 2; }      // 圍上來的多了，反而一次少出手一隻
  for (let i = 0; i < L.length; i++) { const o = L[i]; if (o !== e && (o.state === 'windup' || o.state === 'strike' || o.isUnder) && o.alive && (o.tg && o.tg !== P ? o.tg : null) === t && ++n >= lim) { e.cdG = tm + .15 + rnd() * .3; return false; } } return true;
}
const D = XX.dense = { on: true, tune: TU, own: OWN, limit, stat: { near: 0, miss: 0 }, cap, near, begin, back, grade, made, every, minD, close, turn, ringPoint, count: () => count(P), guard: id => GUARD.add(id),
  info: () => ({ limit, guarded, live: ES.list.length, near: count(P), want: slim() ? TU.near.low : TU.near[Q()] || 6, grace: max(0, graceT - now()), zones: Object.keys(DIST).filter(k => DIST[k] <= TU.reach && ES.zonePop[k]).map(k => { const z = (W().zones || []).find(q => q.id === k), s = N.zst[k]; return [k, s ? s.n : 0, cap(z, ES.zonePop[k]), Math.round(DIST[k])]; }) }) };
N.dense = D;
for (const k of ['respawn', 'playerDead', 'interiorLeave']) XX.on(k, () => { graceT = now() + TU.grace; });
})();
