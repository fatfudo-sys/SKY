// 99-rz-mz-c1-posts.js — 魔宗城寨的駐守：校場操練、提燈巡哨、獸欄坪的飼獸使、上殿臺的血衛；第三章之後的殘部；壇心何時清靜。
//   · 每個敵手有固定的崗位（POST）：站哪、面向哪、白天還是夜裡、第三章之後還在不在。崗位由腳下的家（hx, hz）認回，換了主持者、鏡像都對得上。
//   · 分三個區：mz_yard（校場、巡哨）、mz_kennel（獸欄坪）、mz_top（上殿臺）。zonePop 的 cap 是 0：70-enemies 只管誰主持、牽繩與回家，人由這裡放。
//   · 妖怪不上階：每個崗位、每條巡線都在同一層地上。壇心那一區仍由 70-enemies 補怪，這裡只調上限。
//   · 一起在場不超過 TU.cap。比武、劇情開打時不補人。說明：docs/modules/demon.md「住在裡面的人」
const XX = window.XX, Z = XX && XX.mz, F = Z && Z.folk, B = F && F.beasts, ES = XX && XX.enemySys; if (!Z || !Z.L || !Z.W || !Z.L.yard || !F || !F.cast || !B || !B.pack || !ES || !ES.net || !ES.zonePop) return;
const N = ES.net, P = S.player, L = Z.L, A = Z.air, rnd = Math.random, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, now = N.now, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, angd = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; else if (d < -PI) d += TAU; return d; };
const tryq = f => { try { return f(); } catch (e) { return null; } };
const TU = { cap: 38, room: 40, near: 18, far: 42, drop: 34, respawn: [48, 80], leash: 30, giveUp: 30, range: 78, calmCap: 0, altarCap: 9 };
const V = Z.posts = { on: true, tune: TU, list: [], live: [], busy: false };

// ---- 三個區 ----
const ZONES = { mz_yard: { d: L.yard.d, s: L.yard.s, r: 24, lv: [36, 42] }, mz_kennel: { d: L.pen.d, s: L.pen.s, r: 13, lv: [36, 42] }, mz_top: { d: 58, s: 4, r: 36, lv: [43, 50] } };
const ZW = XX.world && XX.world.zones, base = ZW && ZW.find(q => q.id === 'qz_blood_altar'); if (!base) return;
for (const id in ZONES) { const q = ZONES[id], w = Z.W(q.d, q.s); q.id = id; q.x = w[0]; q.z = w[1]; ZW.push({ id, name: base.name, kind: 'scenic', x: q.x, z: q.z, r: q.r, lv: q.lv, element: base.element, prio: 3, qz: true }); q.z0 = ZW[ZW.length - 1]; ES.zonePop[id] = { cap: 0, mix: [], tune: { leash: TU.leash, giveUp: TU.giveUp, respawn: 60 } }; }
// 校場、獸欄坪也算分壇的地界：任務、懸賞在那裡打倒的也數
{ const Q = XX.qingzhou, at0 = Q && Q.at; if (at0) Q.at = (x, z, m) => at0(x, z, m) || (hyp(x - ZONES.mz_yard.x, z - ZONES.mz_yard.z) < 24 + (m || 0) || hyp(x - ZONES.mz_kennel.x, z - ZONES.mz_kennel.z) < 13 + (m || 0) ? Q.region('qz_blood_altar') : null); }

// ===============================================================================================================
// 崗位。w：day 白天 / night 夜裡（省略 = 都在）；c：第三章之後（1 還在，0 走了，2 只有之後才在）
// ===============================================================================================================
const Y = L.yard, G = L.pen, at = (r, a) => [Y.d + cos(a) * r, Y.s + sin(a) * r], yawTo = (p, q) => { const a = Z.W(p[0], p[1]), b = Z.W(q[0], q[1]); return Math.atan2(b[0] - a[0], b[1] - a[1]); };
const add = (zone, kind, p, look, o) => { const w = Z.W(p[0], p[1]), q = Object.assign({ i: V.list.length, zone, kind, d: p[0], s: p[1], x: w[0], z: w[1], yaw: yawTo(p, look), c: 1, dead: -1e9, wait: 0, role: 'stand' }, o || null); if (q.pts) q.pts = q.pts.map(a => Z.W(a[0], a[1])); V.list.push(q); return q; };
// 校場：教頭領著兩排教眾操刀；兩個對著木人練；血符師在點將臺下看
const FA = -2.38, ahead = r => at(r, FA + .9);
add('mz_yard', 'mz_blade', at(10.7, -1.93), at(10.7, FA), { role: 'chief', w: 'day', c: 0 });
for (let k = 0; k < 6; k++) { const r = 8.7 + (k % 3) * 2.1, a = FA - (k > 2 ? .23 : 0); add('mz_yard', 'mz_novice', at(r, a), ahead(r), { role: 'drill', w: k === 1 || k === 4 ? 'day' : null, c: 0, lag: (k % 3) * .05 + (k > 2 ? .06 : 0) }); }
for (const [a, k] of [[.14, 0], [.62, 1]]) add('mz_yard', 'mz_novice', at(10.6, a), at(12.2, a), { role: 'dummy', w: 'day', c: 0, lag: k * 1.3 });
add('mz_yard', 'mz_seal', at(9.4, -1.42), at(4, -2.4), { c: 0 });
// 巡哨：執燈的領頭，兩個教眾跟著，在校場口與步道之間來回；夜裡多一盞
{ const R = [at(9.5, 1.7), [-25, -36.5], [-20, -29.5], [-25, -36.5]], h = add('mz_yard', 'mz_lantern', R[0], R[1], { role: 'patrol', pts: R, c: 0 }); for (const k of [1, 2]) add('mz_yard', 'mz_novice', [R[0][0] + (k - 1.5) * 1.4, R[0][1] - 1.6], R[1], { role: 'file', lead: h.i, k, c: 0 });
  const R2 = [at(16.4, -2.62), at(9.2, -2.9), at(9.4, 2.6)]; add('mz_yard', 'mz_lantern', R2[0], R2[1], { role: 'patrol', pts: [R2[0], R2[1], R2[2], R2[1]], w: 'night', c: 0 }); }
// 夜裡在壇邊來回走的一隊：一盞燈、兩個教眾（傳送陣那一角不去）。劇情開打時不理人（altar）
{ const ring = [[19, 12], [20.5, -4], [8, -15.5], [-10, -17], [8, -15.5], [20.5, -4], [19, 12], [2, 20]], h = add('mz_yard', 'mz_lantern', ring[0], ring[1], { role: 'patrol', pts: ring, w: 'night', c: 0, altar: 1 }); for (const k of [1, 2]) add('mz_yard', 'mz_novice', [ring[0][0] + (k - 1.5) * 1.4, ring[0][1] + 1.8], ring[1], { role: 'file', lead: h.i, k, w: 'night', c: 0, altar: 1 }); }
// 第三章之後：校場只剩幾個不肯走的
add('mz_yard', 'mz_blade', at(11, -2.3), at(0, 0), { role: 'roam', c: 2 }); add('mz_yard', 'mz_novice', at(9.5, 1.7), at(20, 1.25), { role: 'roam', c: 2 }); add('mz_yard', 'mz_novice', at(12.5, -2.6), at(0, 0), { role: 'roam', c: 2 });
// 獸欄坪：飼獸使帶兩隻血獒。之後主人不在了，獸還在
{ const k = add('mz_kennel', 'mz_keeper', [G.d - 2.5, G.s - 1], [G.d + 6, G.s + 6], { role: 'roam', c: 0 }); for (const i of [0, 1]) add('mz_kennel', 'mz_hound', [G.d - 3.4 + i * 2.4, G.s + 1.6 - i * 1.2], [G.d - 9, G.s - 4], { role: 'heel', lead: k.i, k: i }); }
// 上殿臺：兩名血衛守階，提燈的帶兩把刀繞東側，執幡、血符師在前庭，西側是頭獒與牠的主人。殿基是實心的（臺面 104、殿基 106），d 45.5 以後、s −18…22 之間不能放人。壇心靜了以後，殘部都退守在這裡
for (const s of [-7.6, 11.6]) add('mz_top', 'mz_guard', [46.6, s], [30, s]);
add('mz_top', 'mz_banner', [46.6, 14.5], [30, 8]); add('mz_top', 'mz_seal', [48.6, 22], [36, 14]); add('mz_top', 'mz_novice', [58, -20.4], [44, -18]);
{ const R = [[46.4, 18], [46.6, 26.4], [56, 25.6], [64.4, 25.4], [56, 25.6], [46.6, 26.4]], h = add('mz_top', 'mz_lantern', R[2], R[3], { role: 'patrol', pts: R }); for (const k of [1, 2]) add('mz_top', 'mz_blade', [R[2][0] - 1.7 * k, R[2][1] + (k - 1.5)], R[3], { role: 'file', lead: h.i, k });
  const m = add('mz_top', 'mz_keeper', [47.6, -14.5], [36, -10], { role: 'roam' }); add('mz_top', 'mz_houndlord', [47, -11.6], [36, -8], { role: 'heel', lead: m.i, k: 0 }); add('mz_top', 'mz_hound', [47.4, -17.4], [36, -14], { role: 'heel', lead: m.i, k: 1 }); }

// 落在石頭、木樁裡的崗位挪到旁邊；階面還沒進實體網格之前先不挪
let settled = false;
function settle() { const SOL = XX.solid; if (!SOL || !SOL.on || !Z.foeWall) return false; const free = (x, z, h0) => { const h = hAt(x, z); return abs(h - h0) < .9 && SOL.heroGround(x, z, h + 3) - h < .45 && !Z.foeWall(x, z, h, .5) && N.canStand(ES.types.mz_novice, x, z, null); }; for (const q of V.list) { const h0 = (q.zone === 'mz_top' ? 104 : q.zone === 'mz_kennel' ? 90 : 80) + Z.OY; const fix = (x, z) => { if (free(x, z, h0)) return [x, z]; for (let r = .5; r < 4; r += .5) for (let k = 0; k < 12; k++) { const a = k * .5236 + r, X = x + sin(a) * r, W = z + cos(a) * r; if (free(X, W, h0)) return [X, W]; } return null; }; const p = fix(q.x, q.z); q.bad = !p; if (p) { q.moved = hyp(p[0] - q.x, p[1] - q.z); q.x = p[0]; q.z = p[1]; } if (q.pts) q.pts = q.pts.map(a => fix(a[0], a[1])).filter(Boolean); } return settled = true; }
V.settle = settle;

// ===============================================================================================================
// 誰該在：白天、夜裡、第三章之後
// ===============================================================================================================
const night = () => { const h = +S.tod; return h >= 18.6 || h < 5.4; }, calm = () => A.calm > .5;
V.night = night; V.wants = (q, n, c) => (c ? q.c > 0 : q.c < 2) && (!q.w || (q.w === 'night') === n);
const zname = {}; for (const id in ZONES) zname[id] = 1;
// 認崗位：同區、同種類裡家最近的那一個，每個崗位只認一人
function match() {
  for (const q of V.list) q.e = null; const lo = []; V.live.length = 0;
  for (const e of ES.list) { if (!e.alive || !zname[e.zone] || e.summon) continue; V.live.push(e); const q = V.list[e.postI]; if (q && q.zone === e.zone && q.kind === e.type && !q.e) q.e = e; else { e.postI = -1; lo.push(e); } }
  for (const e of lo) { let b = null, bd = 70; for (const q of V.list) { if (q.e || q.zone !== e.zone || q.kind !== e.type) continue; const d = hyp(e.hx - q.x, e.hz - q.z); if (d < bd) { bd = d; b = q; } } if (b) { b.e = e; e.postI = b.i; } }
  for (const q of V.list) { const e = q.e; if (e && !e.rep && !(e.master && e.master.alive) && hyp(e.hx - q.x, e.hz - q.z) > 9) { e.hx = q.x; e.hz = q.z; } }
}
const story = () => !!(XX.duelRing && XX.duelRing.on || tryq(() => XX.saga.fight || XX.saga.run)); V.story = story;
const power = () => +tryq(() => XX.realm.ready ? XX.realm.P() : XX.player.lv) || 1;
const seen = (x, z) => XX.sphereVisible ? XX.sphereVisible(x, hAt(x, z) + 1, z, 1.4) : true;
function put(q, z) {
  const p = clamp(power() + rnd(), z.lv[0], 90), e = ES.spawn(q.kind, q.x, q.z, { p: max(z.lv[0], p), zone: q.zone, yaw: q.yaw, rank: q.kind === 'mz_guard' || q.kind === 'mz_houndlord' ? 3 : rnd() < .2 ? 2 : 1, prefix: 'none', net: { nk: q.zone, postI: q.i } }); if (!e) return null;
  e.idleDur = 1e9; e.leash = q.pts || q.lead != null ? 44 : TU.leash; q.e = e; q.ip = 0; q.wait = now() + 1 + rnd() * 2; return e;
}
let scan = 0, wasOn = {};
function spawner() {
  if (!ES.tune.spawner && !V.force) { match(); return; }
  const n = night(), c = calm(), t = now(), hold = V.busy = story(); match();
  for (const id in ZONES) {
    const z = ZONES[id], d = hyp(P.x - z.x, P.z - z.z) - z.r; if (d > TU.range) { wasOn[id] = false; continue; } if (XX.netmob && !XX.netmob.zone(z.z0, d, TU.range)) continue;
    const first = !wasOn[id]; wasOn[id] = true;
    for (const q of V.list) { if (q.zone !== id) continue; const e = q.e, want = V.wants(q, n, c);
      if (q.had && !e) { q.had = false; if (t - (q.gone || -1e9) < 3) q.dead = t + TU.respawn[0] + rnd() * (TU.respawn[1] - TU.respawn[0]); } if (e) { q.had = true; if (!want && !e.aggro && !e.rep) { const D = hyp(P.x - e.x, P.z - e.z); if (D > TU.drop && (D > 70 || !seen(e.x, e.z))) { q.had = false; ES.remove(e); q.e = null; } } continue; }
      if (!want || q.bad || hold || t < q.dead || ES.list.length >= TU.room || F.count() >= TU.cap || q.lead != null && q.role === 'file' && !V.list[q.lead].e) continue;
      const D = hyp(P.x - q.x, P.z - q.z); if (D < TU.near || D < TU.far && !first && seen(q.x, q.z) || first && D < 26 && seen(q.x, q.z)) continue; put(q, z);
    }
  }
}
XX.on('enemyKilled', e => { if (e && e.postI >= 0 && V.list[e.postI]) V.list[e.postI].gone = now(); });

// ===============================================================================================================
// 平時在做什麼。主持者決定走去哪裡；操練的動作兩邊各自照鐘算，不必傳
// ===============================================================================================================
const walk = (e, x, z) => { e.tx = x; e.tz = z; if (e.state === 'idle') { e.state = 'wander'; } e.stT = 0; };
const face = (e, yaw, dt, k) => { e.yaw += clamp(angd(e.yaw, yaw), -dt * (k || 2.4), dt * (k || 2.4)); };
const MOVES = ['sweep', 'bite', 'slam'], BEAT = 2.5;
V.beat = () => { const t = XX.time / BEAT, i = Math.floor(t); return { i, u: (t - i) * BEAT, k: MOVES[i % 3], rest: i % 9 === 8 }; };      // 每操八下歇一下
const strike = (m, ak, u) => { m.ak = ak; m.pull = sst(.15, .95, u) * (1 - sst(1.02, 1.14, u)); m.hit = sst(1.02, 1.16, u) * (1 - sst(1.45, 2.05, u)); m.wp = m.pull; };
const drilling = () => { const q = V.list[0], e = q.e; return !!(e && !e.aggro && !night() && !calm()); }; V.drilling = drilling;
function habits(dt) {
  const t = now(), b = V.beat(), dr = drilling(), n = night();
  for (const q of V.list) { const e = q.e; if (!e || !e.alive) continue;
    const quiet = !e.aggro && (e.state === 'idle' || e.state === 'wander'), still = quiet && e.state === 'idle' && hyp(e.x - q.x, e.z - q.z) < 1.1; let m = null;
    if (still && (q.role === 'drill' || q.role === 'chief')) { if (dr && !b.rest) { m = e.mime || {}; const u = b.u - (q.role === 'chief' ? -.10 : q.lag); if (q.role === 'chief' && b.i % 3 !== 2) { m.ak = 'cast'; m.pull = .45 * sst(.2, .8, u) * (1 - sst(1.2, 1.7, u)); m.hit = 0; m.wp = m.pull; } else strike(m, b.k, u); } else if (n && q.role === 'drill') { m = e.mime || {}; m.ak = 'cast'; m.pull = .52 + .08 * sin(XX.time * .8); m.hit = 0; m.wp = 0; } }
    else if (still && q.role === 'dummy') { m = e.mime || {}; const u = (XX.time + q.lag) % 7.8, i = Math.floor(u / 2.1); if (i < 3) strike(m, MOVES[(i + q.i) % 2], u - i * 2.1); else { m.pull = m.hit = 0; m.ak = ''; } }
    e.mime = m && (m.pull > .001 || m.hit > .001) ? m : m ? m : null;
    if (q.altar && !e.rep) { if (V.busy && !e.aggro) e.passive = q.hush = true; else if (q.hush && !V.busy) e.passive = q.hush = false; }
    if (e.rep || !quiet) continue;
    if (q.role === 'patrol') { if (e.state === 'wander') { if (e.stT > 7) e.stT = 1; continue; } e.idleDur = 1e9; if (q.pts && q.pts.length > 1 && t > q.wait) { if (q.ip == null || q.ip >= q.pts.length) { /* 從別人手上接過來的：由最近的一站走起 */ let bd = 1e9; q.ip = 0; q.pts.forEach((p, i) => { const d = hyp(p[0] - e.x, p[1] - e.z); if (d < bd) { bd = d; q.ip = i; } }); } const a = q.pts[q.ip]; if (hyp(a[0] - e.x, a[1] - e.z) < 1.4 || q.try > 3) { q.ip = (q.ip + 1) % q.pts.length; q.try = 0; if (q.ip % 2 && !(e.stT < 2)) { q.wait = t; } if (rnd() < .5) { q.wait = t + 1.5 + rnd() * 3; continue; } } const g = q.pts[q.ip]; q.try = (q.try || 0) + 1; q.wait = t + .3; walk(e, g[0], g[1]); } }
    else if (q.role === 'file') { const l = V.list[q.lead].e; e.idleDur = 1e9; if (!l) { if (hyp(e.x - q.x, e.z - q.z) > 1 && e.state === 'idle') walk(e, q.x, q.z); continue; } const x = l.x - sin(l.yaw) * 1.7 * q.k + cos(l.yaw) * (q.k - 1.5) * .9, z = l.z - cos(l.yaw) * 1.7 * q.k - sin(l.yaw) * (q.k - 1.5) * .9, D = hyp(x - e.x, z - e.z); if (D > .9 || e.state === 'wander' && D > .45) walk(e, x, z); else face(e, l.yaw, dt); if (l.aggro) N.setAggro(e, false); }
    else if (q.role === 'heel') { const l = V.list[q.lead].e; if (l && l.alive && !l.rep && e.master !== l) B.follow(e, l, q.k); }
    else if (q.role === 'roam') { e.idleDur = 1e9; if (e.state === 'idle' && t > q.wait) { q.wait = t + 4 + rnd() * 7; const a = rnd() * TAU, D = rnd() * 3.6, x = q.x + sin(a) * D, z = q.z + cos(a) * D; if (abs(hAt(x, z) - hAt(q.x, q.z)) < .5 && !Z.foeWall(x, z, hAt(x, z), .4)) walk(e, x, z); } }
    else { e.idleDur = 1e9; if (e.state !== 'idle') continue; if (hyp(e.x - q.x, e.z - q.z) > .9) { e.hx = q.x; e.hz = q.z; walk(e, q.x, q.z); } else face(e, q.yaw + (q.role === 'stand' ? .35 * sin(t * .21 + q.i * 2) * sst(.2, .8, abs(sin(t * .13 + q.i))) : 0), dt); }
  }
}

// ===============================================================================================================
// 壇心：第三章之後清靜，由雲夢弟子守著（99-rz-mz-c3-voice.js）；有任務、懸賞要在這裡打，或開著自動時照舊
// ===============================================================================================================
const pop = ES.zonePop.qz_blood_altar; let need = false;
V.need = () => { if (tryq(() => XX.auto && XX.auto.on)) return true; const S_ = tryq(() => XX.saga); if (S_ && S_.actives) for (const id of tryq(() => S_.actives()) || []) { const s = tryq(() => S_.step(id)); if (!s) continue; if (s.at === 'qz_blood_altar' && /kill|boss|wave|hold|duel/.test(s.k) || s.types && s.types.some(k => /^qz_(blood|corpse)_/.test(k))) return true; } return (tryq(() => XX.qzCity.active()) || []).indexOf('b_qz_blood_altar') >= 0; };
{ const Q = XX.qingzhou, r = Q && Q.region && Q.region('qz_blood_altar'), sp = r && r.spot; if (sp) { const a0 = sp.avoid; sp.avoid = (x, z, y) => !!(a0 && a0(x, z, y)) || calm() && !need && hyp(x - r.x, z - r.z) < 27; } }
function altar() { need = V.need(); if (pop) pop.cap = calm() && !need ? TU.calmCap : TU.altarCap; if (!(calm() && !need)) return; const L_ = ES.list.filter(e => e.alive && e.zone === 'qz_blood_altar' && !e.rep && !e.boss && !e.aggro && !e.summon); for (const e of L_) { if (L_.length <= TU.calmCap) break; const D = hyp(P.x - e.x, P.z - e.z); if (D > TU.drop && !seen(e.x, e.z)) { ES.remove(e); L_.splice(L_.indexOf(e), 1); break; } } }

let ta = 0;
XX.reg('tick', function mzPosts(dt) {
  if (XX.state !== 'play' && XX.state !== 'dead' || !(dt > 0)) return; if (!V.on || XX.interior && XX.interior.active) return; const D = hyp(P.x - ZONES.mz_top.x, P.z - ZONES.mz_top.z); if (D > 260) { if (V.live.length) { V.live.length = 0; for (const q of V.list) q.e = null; } return; }
  scan -= dt; if (scan <= 0) { scan = .5; if (!settled && !settle()) return; spawner(); } if ((ta -= dt) <= 0) { ta = 2; altar(); } habits(min(dt, .1));
}, 'mzPosts');
