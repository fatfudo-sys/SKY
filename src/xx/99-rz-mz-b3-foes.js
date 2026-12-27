// 99-rz-mz-b3-foes.js — 魔宗的獸當敵手：血獒、頭獒、赤鱗貙、血鬃彘的招式；血獒成群時的圍法；跟著飼獸使走、主人倒了就亂；預先烘製、試驗台。
//   · 招式照例寫在 attacks 表（70-enemies），主持者按索引廣播。圍法只在主持者那邊算，另一邊看見的是位置。
//   · 圍法（drive）：同時只有兩隻貼身咬，其餘在五、六公尺外繞圈，輪流撲。飼獸使下令（goad）時三隻一起上。這樣玩家看得清誰要出手。
//   · 這裡不放獸進世界（獸欄坪的籠子在 b4-pens.js）。說明：docs/modules/demon-beasts.md
const XX = window.XX, F = XX && XX.mz && XX.mz.folk, B = F && F.beasts, ES = XX && XX.enemySys; if (!F || !F.cast || !B || !B.bodies || !ES || !ES.net) return;
const KIT = XX.mobKit, N = ES.net, FX = XX.fx || {}, P = S.player, rnd = Math.random, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, now = N.now, SELF = 'self';
const st = (id, chance, stacks, dur) => ({ id, chance, stacks: stacks || 1, dur });
const TU = B.tune = {
  front: 2, goaded: 3,             // 同時貼身的隻數；被下令時
  ring: [4.8, 6.4], packR: 18,     // 其餘的繞多遠；多近算同一群
  turn: [2.2, 3.8],                // 繞圈的每隔幾秒輪到一次撲
  lost: 2.6, lostR: 20,            // 主人倒了：愣幾秒；多近的算他的獸
  heel: [2.0, 3.2]                 // 跟著主人走的距離
};
const T = B.types = {
  mz_hound: { name: '血獒', element: 'physical', hp: .85, atk: 1.3, speed: 7.0, r: .55, h: 1.12, aggro: 16, reach: 1.9, stride: 3.0, pack: 3, assist: true, attacks: [
    { id: 'bite', anim: 'bite', shape: 'cone', min: 0, max: 2.5, cd: 2.4, wind: .62, act: .17, rec: .55, mult: .85, r: 2.8, angle: 95, lunge: 1.3 },
    { id: 'rip', anim: 'sweep', shape: 'cone', min: 0, max: 2.3, cd: 7.5, wind: .90, act: .55, rec: .75, mult: 1.15, r: 2.7, angle: 75, lunge: .9, status: st('bleed', .7), w8: .8 },
    { id: 'pounce', anim: 'dash', shape: 'dash', min: 3.6, max: 9.5, cd: 5.5, wind: .92, act: .27, rec: .80, mult: 1.1, len: 8.5, w: 1.6, kb: 2, w8: 1.6 },
    { id: 'howl', anim: 'cast', shape: SELF, min: 0, max: 14, cd: 22, wind: 1.1, act: 1.0, rec: .5, mult: 0, howl: true, w8: .4 }] },
  mz_houndlord: { name: '頭獒', element: 'physical', hp: 1.75, atk: 1.7, def: 1.35, speed: 6.2, r: .72, h: 1.42, aggro: 17, reach: 2.4, stride: 2.8, elite: true, sa: 1, assist: true, dieT: 2.8, attacks: [
    { id: 'bite', anim: 'bite', shape: 'cone', min: 0, max: 3.0, cd: 2.8, wind: .80, act: .18, rec: .65, mult: 1, r: 3.3, angle: 100, lunge: 1.4, kb: 2 },
    { id: 'rip', anim: 'sweep', shape: 'cone', min: 0, max: 2.9, cd: 8, wind: 1.0, act: .60, rec: 1.0, mult: 1.4, r: 3.2, angle: 80, lunge: 1, kb: 3, status: st('bleed', .9), w8: .9 },
    { id: 'pounce', anim: 'dash', shape: 'dash', min: 4.2, max: 11, cd: 7, wind: 1.1, act: .32, rec: 1.0, mult: 1.3, len: 10, w: 2.1, kb: 5, w8: 1.5 },
    { id: 'stamp', anim: 'slam', shape: 'circle', at: SELF, min: 0, max: 3.4, cd: 10, wind: 1.15, act: .22, rec: .95, mult: 1.1, r: 3.9, kb: 5, shake: .22, w8: .8 },
    { id: 'bark', anim: 'roar', shape: 'cone', min: 2, max: 6.5, cd: 11, wind: .95, act: .55, rec: .6, mult: .35, r: 7, angle: 70, kb: 4, status: st('slow', .9, 1, 1.8), w8: .7 },
    { id: 'rally', anim: 'cast', shape: SELF, min: 0, max: 16, cd: 20, wind: 1.3, act: 1.1, rec: .6, mult: 0, w8: 1.4, when: e => hounds(e, TU.packR).length > 0 }] },
  mz_chu: { name: '赤鱗貙', element: 'fire', hp: 1.5, atk: 1.75, def: 1.5, speed: 6.0, r: .72, h: 1.12, aggro: 15, reach: 2.4, stride: 2.4, sa: 1, dieT: 2.4, attacks: [
    { id: 'claw', anim: 'sweep', shape: 'cone', min: 0, max: 2.9, cd: 2.6, wind: .72, act: .18, rec: .6, mult: .95, r: 3.2, angle: 120, lunge: 1, status: st('bleed', .35) },
    { id: 'fang', anim: 'bite', shape: 'cone', min: 0, max: 2.8, cd: 5, wind: .92, act: .18, rec: .8, mult: 1.3, r: 3.1, angle: 70, lunge: 1.4, status: st('bleed', .6), w8: .9 },
    { id: 'pounce', anim: 'dash', shape: 'dash', min: 4, max: 11, cd: 6.5, wind: 1.05, act: .30, rec: .9, mult: 1.25, len: 10, w: 2, kb: 3, w8: 1.4 },
    { id: 'tail', anim: 'slam', shape: 'circle', at: SELF, min: 0, max: 3.2, cd: 8, wind: 1.05, act: .32, rec: .9, mult: 1.1, r: 3.8, kb: 6, w8: .9 }] },
  mz_zhi: { name: '血鬃彘', element: 'earth', hp: 1.7, atk: 1.55, def: 1.45, speed: 5.0, r: .80, h: 1.28, aggro: 13, reach: 2.3, stride: 2.6, sa: 2, dieT: 2.4, attacks: [
    { id: 'charge', anim: 'dash', shape: 'dash', min: 4, max: 13, cd: 6.5, wind: 1.1, act: .50, rec: 1.2, mult: 1.35, len: 12, w: 2.2, kb: 7, w8: 1.6 },
    { id: 'hook', anim: 'bite', shape: 'cone', min: 0, max: 2.8, cd: 2.8, wind: .80, act: .18, rec: .7, mult: 1.05, r: 3.1, angle: 100, lunge: .9, kb: 4 },
    { id: 'shake', anim: 'slam', shape: 'circle', at: SELF, min: 0, max: 3.4, cd: 9, wind: 1.1, act: .25, rec: .9, mult: .9, r: 3.8, kb: 3, status: st('bleed', .6), w8: .9 }] }
};
const CAST = { mz_hound: ['mzHoundA', 'mzHoundB'], mz_houndlord: ['mzHoundLord'], mz_chu: ['mzChu'], mz_zhi: ['mzZhi'] };
for (const id in T) { const t = T[id]; t.id = id; t.mz = t.mzBeast = true; t.def = t.def || 1; t.mdef = t.mdef || 1; t.dieT = t.dieT || 2.1; t.dieDis = .66; F.cast[id] = CAST[id]; t.model = CAST[id][0]; for (const a of t.attacks) { a.act = a.act || .2; if (a.w8 == null) a.w8 = 1; } ES.types[id] = t; }
B.kinds = Object.keys(T); F.outer.push('mz_hound', 'mz_houndlord');

// ===============================================================================================================
// 群：誰貼身、誰繞圈
// ===============================================================================================================
const isHound = o => o.type === 'mz_hound' || o.type === 'mz_houndlord';
function hounds(e, r) { const L = []; for (const o of ES.list) if (o !== e && o.alive && isHound(o) && hyp(o.x - e.x, o.z - e.z) < r) L.push(o); return L; }
const angd = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; else if (d < -PI) d += TAU; return d; };
// 名次每 .4 秒重排一次：頭獒永遠在前，其次離敵人近的；留一點偏袒給已經在前面的，免得兩隻一直互換
function rankOf(e, f) { const t = now(); if (!(t < (e.pkT || 0))) { const L = hounds(e, TU.packR).filter(o => o.aggro && (o.tg || P) === (e.tg || P)); L.push(e); const key = o => (o.type === 'mz_houndlord' ? -50 : 0) + hyp(o.x - f.x, o.z - f.z) - (o.pkF ? 2.5 : 0); L.sort((a, b) => key(a) - key(b) || a.id - b.id); let goad = 0; for (const o of L) if (o.enrage > t) goad = 1; const m = goad ? TU.goaded : TU.front; L.forEach((o, i) => { o.pkF = i < m; o.pkI = i - m; o.pkN = L.length - m; o.pkT = t + .4 + i * .003; }); } return e.pkF; }
function drive(e, dt, f, kb) {
  const t = now(); if (e.lostT > t) { if (!kb) { e.yaw += sin(t * 3 + e.slot) * dt * .9; } return true; }      // 主人倒了：站著愣住，東張西望
  if (rankOf(e, f)) { e.turnT = 0; return false; }
  if (!e.turnT) e.turnT = t + TU.turn[0] * .5 + rnd() * TU.turn[1]; if (t > e.turnT && e.dist > 3.6 && e.dist < 9 && t >= e.cdG) { const a = e.T.attacks.findIndex(q => q.id === 'pounce'); e.turnT = t + TU.turn[0] + rnd() * (TU.turn[1] - TU.turn[0]); if (a >= 0 && t >= e.cds[a] && !busyPounce(e)) { return false; } }
  if (kb || e.rooted) return true; const n = max(1, e.pkN), a0 = Math.atan2(e.x - f.x, e.z - f.z), R = TU.ring[0] + (e.pkI % 2 ? TU.ring[1] - TU.ring[0] : 0), dir = e.side, want = a0 + dir * (.45 + .25 * sin(t * .7 + e.slot)), x = f.x + sin(want) * R, z = f.z + cos(want) * R, far = e.dist > R + 3; void n;
  if (!N.move(e, x, z, e.T.speed * (far ? 1 : e.dist < R - 1.4 ? .75 : .42), dt) && rnd() < dt * 4) e.side = -e.side; if (!far && rnd() < dt * .12) e.side = -e.side; const face = Math.atan2(f.x - e.x, f.z - e.z); if (!far) e.yaw += angd(e.yaw, face) * min(1, dt * 1.6); return true;
}
const busyPounce = e => { for (const o of hounds(e, TU.packR)) if (o.cur && o.cur.id === 'pounce' && (o.state === 'windup' || o.state === 'strike')) return true; return false; };
T.mz_hound.drive = drive; T.mz_houndlord.drive = (e, dt, f, kb) => { if (e.lostT > now()) return drive(e, dt, f, kb); rankOf(e, f); return false; };

// ---- 主人 ----
B.follow = (e, keeper, i) => { e.master = keeper; e.heelA = (i || 0) % 2 ? 2.2 : -2.2; e.heelR = TU.heel[0] + ((i || 0) >> 1) * 1.4 + rnd() * (TU.heel[1] - TU.heel[0]) * .5; };
// 一個飼獸使帶幾隻獸（預設兩隻血獒）；o：{ p, zone, yaw, beasts: ['mz_hound', …], lord: true 換一隻頭獒 }
B.pack = (x, z, o) => { o = o || {}; const q = { p: o.p, zone: o.zone, yaw: o.yaw, passive: o.passive, rank: o.rank, prefix: o.prefix }, k = o.keeper === false ? null : ES.spawn('mz_keeper', x, z, q), L = []; const K = o.beasts || (o.lord ? ['mz_houndlord', 'mz_hound'] : ['mz_hound', 'mz_hound']); K.forEach((t, i) => { const a = (o.yaw || 0) + (i % 2 ? 1 : -1) * (.9 + (i >> 1) * .5), d = 2.2 + (i >> 1); const e = ES.spawn(t, x + sin(a) * d, z + cos(a) * d, q); if (!e) return; if (k) B.follow(e, k, i); L.push(e); }); return { keeper: k, beasts: L }; };
XX.on('enemyKilled', d => { if (!d || d.type !== 'mz_keeper') return; const t = now(); let n = 0; for (const o of ES.list) if (o.alive && !o.rep && o.T.mzBeast && (o.master === d || hyp(o.x - d.x, o.z - d.z) < TU.lostR)) { o.master = null; o.enrage = 0; if (o.aggro) { o.lostT = t + TU.lost * (.8 + rnd() * .4); if (o.state === 'windup') N.cancel(o); if (o.state === 'windup' || o.state === 'recover') { o.state = 'chase'; o.stT = 0; } n++; } } if (n) { try { XX.ui.floatText(d.x, d.y + 2.4, d.z, '獸失了主', '#e8c9a8', 1); } catch (er) { /* hud */ } } });
const lostDrive = f => (e, dt, a, kb) => e.lostT > now() ? drive(e, dt, a, kb) : f ? f(e, dt, a, kb) : false; T.mz_chu.drive = lostDrive(); T.mz_zhi.drive = lostDrive();

let scan = 0;
XX.reg('tick', function mzBeastTick(dt) {
  if ((XX.state !== 'play' && XX.state !== 'dead') || !(dt > 0)) return; const t = now(); scan -= dt; const sweep = scan <= 0; if (sweep) scan = .35;
  for (const e of ES.list) { if (!e || !e.alive || !e.T.mzBeast) continue;
    const m = e.master; if (sweep && m && !e.rep) { if (!m.alive) e.master = null; else if (!e.aggro) { const a = m.yaw + e.heelA; e.hx = m.x + sin(a) * e.heelR; e.hz = m.z + cos(a) * e.heelR; const d = hyp(e.hx - e.x, e.hz - e.z); if (e.state === 'idle' && (d > 1.8 || m.state === 'wander' && d > .9) || e.state === 'wander') { e.tx = e.hx; e.tz = e.hz; if (e.state === 'idle' && d > .9) { e.state = 'wander'; e.stT = 0; } } if (m.aggro) N.setAggro(e, false); } else if (!m.aggro && !m.rep) N.setAggro(m, false); }
    const a = e.cur; if (!a || e.state !== 'strike') { if (e.state !== 'strike') e.did = 0; continue; } if (e.did === 2) continue; e.did = 2;
    if (a.id === 'rally') { for (const o of hounds(e, TU.packR)) { o.enrage = t + 7; o.lostT = 0; if (!e.rep && !o.rep) N.setAggro(o, false); } try { FX.ring && FX.ring({ x: e.x, y: e.y + .2, z: e.z, r: 7, element: 'fire', dur: .8 }); XX.ui.floatText(e.x, e.y + e.h + .5, e.z, '呼群', '#ff9a55', 1.05); } catch (er) { /* fx */ } }
    else if (a.id === 'shake') { try { FX.burst && FX.burst(e.x, e.y + 1, e.z, 1.6, 'metal', .8); } catch (er) { /* fx */ } } }
}, 'mzBeastTick');

// ===============================================================================================================
// 試驗台：#mzbeast 全部站一排；#mzhunt 一個飼獸使帶兩隻血獒與頭獒，真的打
// ===============================================================================================================
B.stage = o => { o = o || {}; const L = []; if (o.fight) { const q = B.pack(P.x, P.z + 12, { p: o.p || 30, beasts: o.beasts || ['mz_hound', 'mz_hound', 'mz_houndlord', 'mz_hound'], rank: 1, prefix: 'none', yaw: PI }); return [q.keeper, ...q.beasts]; } let n = 0; for (const k of B.kinds) for (let i = 0; i < F.cast[k].length; i++) { const e = ES.spawn(k, P.x + (n - 2) * 2.4, P.z + 7, { p: 30, yaw: PI * .8, rank: 1, prefix: 'none', passive: true }); n++; if (!e) continue; F.dress(e, i); e.idleDur = 1e9; L.push(e); } return L; };
const hs = /(?:^#|[#&])(mzbeast|mzhunt)\b/.exec(location.hash || ''); if (hs) { let w = 3; XX.reg('tick', function mzBeastStage(dt) { if (w < 0 || XX.state !== 'play') return; w -= dt; if (w < 0) B.stage({ fight: hs[1] === 'mzhunt' }); }, 'mzBeastStage'); }
