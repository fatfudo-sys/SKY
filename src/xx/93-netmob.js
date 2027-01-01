// 93-netmob.js — 共同打怪：官方 MMOG 裡，附近的玩家看到並攻打的是同一群怪
//   · 主持：每個野外區域（與世界首領 'wb'）同時只有一位玩家的電腦負責生成與驅動怪物（伺服器分派，'z' / 'zh'）。
//     其他人看到的是「鏡像」（e.rep）：位置、血量、狀態由主持者每秒約 8 次廣播（'en'）。
//   · 出招：主持者廣播招式與瞄準點，每台電腦各自演出並判定「自己」有沒有被打中。
//   · 傷害：打在鏡像上的傷害送回主持者結算（'eh'）；死亡由主持者宣布，凡出過手者（與附近隊友）都得到自己的一份
//     修為、靈石、掉落與任務計數，不分薄、不搶怪。
//   · 主持者離線、進選單、切到別的分頁：立刻交棒給區域內另一位玩家，怪物與血量原樣接手。
//   · 劇情／任務生成的怪（nk 'p'）由當事人驅動，別人也看得到、幫得上忙；切磋對手與修練塔不共享。
//   Hooks used by 70-enemies (ES.net.hooks) and 60-combat (XX.netmob.hit / status / died).
const XX = window.XX; if (!XX || !XX.enemySys || !XX.enemySys.net || !XX.mp) return;
const ES = XX.enemySys, N = ES.net, C = XX.combat, P = S.player, PL = XX.player, MP = XX.mp;
const hyp = Math.hypot, wall = () => performance.now(), TAU = Math.PI * 2;
const TU = { near: 130, far: 155, snapT: .125, keepT: 1.4, staleT: 6000, give: 60, credit: 60 };
const SID = Math.random().toString(36).slice(2, 7);
const ST = ['idle', 'wander', 'chase', 'windup', 'strike', 'recover', 'phase', 'return', 'flee'];
const reg = new Map();            // nid → enemy (own shared ones and puppets)
let hosts = {}, claimT = {}, seq = 0;
let qI = [], qS = [], qA = [], qV = [], snapT = 0, slowT = 0;
let out = new Map();              // owner id → { h: Map(nid → [...]), st: [] }
let outT = 0;
const want = new Map();           // owner id → Set(nid) whose description is missing
let wantT = 0;

const on = () => MP.online();
const me = () => MP.id();
const peers = () => MP.live();
const here = pr => MP.samePlace(pr);
const r2 = v => Math.round(v * 100) / 100;

// ---------------------------------------------------------------------------------------------------------------
// zones: who runs which
// ---------------------------------------------------------------------------------------------------------------
const zoneOf = id => { const zs = (XX.world && XX.world.zones) || []; for (const z of zs) if (z.id === id) return z; return null; };
const zoneDist = (z, o) => hyp(o.x - z.x, o.z - z.z) - z.r;
function claim(k) { const t = wall(); if (t - (claimT[k] || -1e9) < 1200) return; claimT[k] = t; MP.sendRaw({ t: 'z', op: 'claim', k }); }
// 70's spawner asks before it populates a zone: true = this computer runs it
function zone(z, d, range) {
  if (!on()) return true;
  const h = hosts[z.id];
  if (h === me()) {
    if (d > range + 30) { const to = heir(z.id); MP.sendRaw(to ? { t: 'z', op: 'give', k: z.id, to } : { t: 'z', op: 'free', k: z.id }); hosts[z.id] = to; }
    return true;
  }
  if (h) return false;
  if (d <= range && !MP.busy()) claim(z.id);
  return false;
}
// a player who can take the zone over: in range of it, awake, in the shared world
function heir(k) {
  let best = null, bd = 1e9; const z = zoneOf(k), b = k === 'wb' && XX.worldBoss ? XX.worldBoss.boss() : null;
  for (const pr of peers().values()) {
    if (pr.busy || pr.sp || !pr.placed || wall() - pr.seen > 3000) continue;
    const d = k === 'wb' ? (b ? hyp(pr.x - b.x, pr.z - b.z) : 0) : z ? zoneDist(z, pr) : 1e9;
    if (k !== 'wb' && d > 78) continue;
    if (d < bd) { bd = d; best = pr.id; }
  }
  return best;
}
// in a menu, paused, tab hidden: a frozen host would freeze everybody's monsters — hand them over
let busyAt = 0, handT = 0;
function handoff() {
  if (!on()) { busyAt = 0; return; }
  const t = wall();
  if (!MP.busy()) { busyAt = 0; return; }
  if (!busyAt) busyAt = t;
  if ((t - busyAt < 600 && !document.hidden) || t - handT < 500) return;
  handT = t;
  for (const k in hosts) if (hosts[k] === me()) { const to = heir(k); if (to) { MP.sendRaw({ t: 'z', op: 'give', k, to }); } }
}
// 進圍山（自己一個人的世界）：手上的區域都交出去；沒有人接得住的就放掉
function letGo() {
  if (!on()) return 0; let n = 0;
  for (const k in hosts) if (hosts[k] === me()) { const to = heir(k); if (!to && k === 'wb') continue; MP.sendRaw(to ? { t: 'z', op: 'give', k, to } : { t: 'z', op: 'free', k }); if (!to) delete hosts[k]; n++; }
  return n;
}
function onZh(k, h) {
  const had = hosts[k] === me();
  if (h) hosts[k] = h; else delete hosts[k];
  delete claimT[k];
  if (h === me()) { for (const e of ES.list.slice()) if (e.rep && e.nk === k) adopt(e); const zs = N.zst[k]; if (zs) zs.filled = zs.n > 0; return; }
  if (!h) return;                                       // nobody yet: whoever runs copies keeps them until someone claims
  const by = {}; let n = 0;
  for (const e of ES.list.slice()) if (!e.rep && e.nk === k) { if (had && e.nid && e.by) { by[e.nid] = e.by; n++; } demote(e, h); }
  if (n) MP.sendRaw({ t: 'eh', to: h, n: by });         // who already earned what
}
function adopt(e) {
  e.rep = false; e.src = ''; e.onMe = false; e.nShared = true; e.sT = 0; e.sKey = '';
  if (!e.by && e.my) e.by = { [me()]: e.my };
  if (e.state !== 'windup' && e.state !== 'strike' && e.state !== 'recover' && e.state !== 'phase') { e.state = e.aggro ? 'chase' : 'idle'; e.stT = 0; }
  e.cdG = Math.max(e.cdG || 0, N.now() + .4); e.tgT = 0; e.tg = null; e.nkx = e.nkz = 0;
}
function demote(e, h) {
  if (!e.nid) { ES.remove(e); return; }
  N.cancel(e); e.rep = true; e.src = h; e.state = e.aggro ? 'chase' : 'idle'; e.nx = e.x; e.nz = e.z; e.nyaw = e.yaw; e.nvx = e.nvz = 0; e.nT = wall(); e.kvx = e.kvz = 0; e.my = e.by ? e.by[me()] || 0 : 0; e.by = null; e.tg = null;
}

// ---------------------------------------------------------------------------------------------------------------
// whom a monster of mine is after
// ---------------------------------------------------------------------------------------------------------------
const alive = () => !(PL.dead || XX.state === 'dead');
const okPeer = pr => pr && peers().get(pr.id) === pr && here(pr) && !pr.dead;
const okT = t => t === P ? alive() && !MP.busy() : okPeer(t);
const attacking = e => (e.state === 'windup' || e.state === 'strike') && e.cur;
function target(e, dt) {
  if (e.tg && okT(e.tg) && (attacking(e) || (e.aggro && (e.tgT -= dt) > 0))) return e.tg;
  let best = P, bs = okT(P) ? score(e, P, me()) : -1e9;
  for (const pr of peers().values()) if (okPeer(pr)) { const s = score(e, pr, pr.id); if (s > bs) { bs = s; best = pr; } }
  e.tgT = 1.5; return e.tg = best;
}
const score = (e, t, id) => (e.aggro && e.by && e.by[id] ? Math.min(30, 60 * e.by[id] / (e.hpMax || 1)) + 4 : 0) - hyp(t.x - e.x, t.z - e.z);
// this player fell: does somebody else keep the fight going?
function fought(e) {
  if (!on() || e.rep || e.solo) return e.rep;
  for (const pr of peers().values()) if (okPeer(pr) && N.valid(e, pr, e.giveUp || 34)) { e.tg = pr; e.tgT = 1.5; return true; }
  return false;
}
function nearDist(e) { let d = alive() ? hyp(P.x - e.x, P.z - e.z) : 1e9; if (on()) for (const pr of peers().values()) if (okPeer(pr)) d = Math.min(d, hyp(pr.x - e.x, pr.z - e.z)); return d; }

// ---------------------------------------------------------------------------------------------------------------
// owner → others
// ---------------------------------------------------------------------------------------------------------------
const shareable = e => e.alive && !e.solo && !e.noKill && !e.dummy && !e.townCrate && !e.tower && MP.space() === '';
function info(e) {
  const d = {
    n: e.nid, t: e.type, x: r2(e.x), z: r2(e.z), w: r2(e.yaw), p: e.p, px: e.prefix || 'none', el: e.elite ? 1 : 0, sc: +e.sc.toFixed(3), nm: e.name, ti: e.title || '',
    hp: Math.round(e.hp), hm: Math.round(e.hpMax), at: e.atk, df: e.def, md: e.mdef, xp: e.exp, sn: e.stones, z0: e.zone || '', k: e.nk || 'p',
    hx: r2(e.hx), hz: r2(e.hz), cx: r2(e.cx || 0), cz: r2(e.cz || 0), ar: e.arenaR || 0, lq: [e.leash || 0, e.giveUp || 0, e.respawnT || 0], ph: e.phase
  };
  if (e.cmf || !e.T.boss) d.rk = e.rank;
  if (e.summon) d.su = 1;
  if (e.postI >= 0) d.po = e.postI;                     // [demon] 城寨裡的第幾個崗位：換了主持者也接得上
  if (e.body != null) d.bd = e.body;                    // [demon-folk] 哪一副身子：兩邊看見同一個人
  if (e.risen) d.rs = 1;                                // 血河鬼卒: it has already stood up once
  if (e.owner && e.owner.nid) d.ow = e.owner.nid;
  if (e.wb && XX.worldBoss) d.wb = XX.worldBoss.index();
  return d;
}
function share(e) {
  if (!e.nid) e.nid = SID + (seq++).toString(36);
  reg.set(e.nid, e);
}
function snap(e, t) {
  const fl = (e.aggro ? 1 : 0) | (e.cc ? 2 : 0), si = Math.max(0, ST.indexOf(e.state)), tg = e.aggro ? (e.tg && e.tg !== P ? e.tg.id : me()) : '';
  const key = r2(e.x) + ',' + r2(e.z) + ',' + Math.round(e.hp) + ',' + si + ',' + fl + ',' + e.yaw.toFixed(1) + tg;
  if (key === e.sKey && t - e.sT < TU.keepT) return null;
  e.sKey = key; e.sT = t;
  return [e.nid, r2(e.x), r2(e.z), r2(e.yaw), Math.max(0, Math.round(e.hp)), si, fl, tg, e.phase];
}
function hostTick(dt) {
  if ((snapT -= dt) <= 0) {
    snapT = TU.snapT;
    const L = ES.list, t = wall() / 1000, near = [];
    for (const pr of peers().values()) if (pr.placed && here(pr)) near.push(pr);
    const anyone = peers().size > 0;
    for (let i = 0; i < L.length; i++) {
      const e = L[i]; if (e.rep || !shareable(e)) continue;
      let d = 1e9; for (const pr of near) d = Math.min(d, hyp(pr.x - e.x, pr.z - e.z));
      const close = d < (e.nShared ? TU.far : TU.near);
      if (!close && !(e.wb && anyone)) { e.nShared = false; continue; }
      if (!e.nShared) { share(e); e.nShared = true; e.sKey = ''; if (close) qI.push(info(e)); }
      const s = snap(e, t); if (s) (close ? qS : qA).push(s);
    }
  }
  if (qI.length || qS.length || qV.length) flush();
  if (qA.length) { MP.sendRaw({ t: 'en', s: qA, all: 1 }); qA = []; }
}
function flush() {
  const m = { t: 'en' };
  if (qI.length) m.i = qI.splice(0, 40);
  if (qS.length) m.s = qS; if (qV.length) m.v = qV;
  MP.sendRaw(m); qS = []; qV = [];
}
const shared = e => on() && !!e.nid && !e.rep && e.nShared;
function attack(e, i, quick) {
  if (!shared(e)) return;
  const t = e.tg || P;
  qV.push(['a', e.nid, i, r2(e.x), r2(e.z), r2(t.x), r2(t.y), r2(t.z), r2(t.vx || 0), r2(t.vz || 0), quick ? 1 : 0, t === P ? me() : t.id, e.phase]);
}
function cancel(e) { if (shared(e)) qV.push(['c', e.nid]); }
function gone(e) { if (shared(e)) qV.push(['r', e.nid]); if (e.nid) reg.delete(e.nid); }
// combat is about to kill one of mine: tell everybody who earned it; returns whether this player did
function died(e) {
  if (!on() || !e.nid) return true;
  const by = e.by || {}, ids = new Set(Object.keys(by).filter(k => by[k] > 0)), mine = me();
  if (!ids.size || !e.nk || e.nk === 'p') ids.add(mine);
  const pid = {}; for (const id of [...ids]) { const q = id === mine ? myParty() : (peers().get(id) || {}).partyId; if (q) pid[q] = 1; }
  for (const pr of peers().values()) if (pr.partyId && pid[pr.partyId] && here(pr) && hyp(pr.x - e.x, pr.z - e.z) < TU.credit) ids.add(pr.id);
  if (myParty() && pid[myParty()] && hyp(P.x - e.x, P.z - e.z) < TU.credit) ids.add(mine);
  const ev = ['d', e.nid, [...ids], r2(e.x), r2(e.z)];
  if (e.wb) MP.sendRaw({ t: 'en', v: [ev], all: 1 }); else if (e.nShared) { qV.push(ev); flush(); }
  reg.delete(e.nid);
  return ids.has(mine);
}
const myParty = () => { try { return XX.social.party().id || ''; } catch (e) { return ''; } };

// ---------------------------------------------------------------------------------------------------------------
// my hits on somebody else's monster
// ---------------------------------------------------------------------------------------------------------------
function box(e) { let b = out.get(e.src); if (!b) out.set(e.src, b = { h: new Map(), st: [] }); return b; }
function hit(e, dmg, crit, el, dot) {             // dot: poison and burns travel apart from blows, so the owner can tell them
  e.lastHit = wall(); e.my = (e.my || 0) + dmg;
  const b = box(e), k = dot ? e.nid + '~' : e.nid, q = b.h.get(k);
  if (q) { q[1] += dmg; q[2] = q[2] || crit ? 1 : 0; q[4] += e.nkx || 0; q[5] += e.nkz || 0; }
  else { const a = [e.nid, dmg, crit ? 1 : 0, el || 'physical', e.nkx || 0, e.nkz || 0]; if (dot) a.push(1); b.h.set(k, a); }
  e.nkx = e.nkz = 0;
}
function status(e, id, stacks) { const b = box(e); if (b.st.length < 40) b.st.push([e.nid, id, stacks | 0]); }
function sendHits() {
  for (const [to, b] of out) {
    if (!b.h.size && !b.st.length) { out.delete(to); continue; }
    MP.sendRaw({ t: 'eh', to, h: [...b.h.values()].map(q => { q[1] = Math.round(q[1]); q[4] = r2(q[4]); q[5] = r2(q[5]); return q; }), st: b.st });
    out.delete(to);
  }
}
function onHits(from, m) {
  const pr = peers().get(from);
  if (m.n) for (const nid in m.n) { const e = reg.get(nid); if (e && !e.rep) { const by = e.by || (e.by = {}); for (const id in m.n[nid]) by[id] = Math.max(by[id] || 0, +m.n[nid][id] || 0); } }
  for (const q of m.st || []) { const e = reg.get(q[0]); if (e && !e.rep && e.alive && !e.noKill) C.applyStatus(e, String(q[1]), Math.max(1, Math.min(10, q[2] | 0)), { power: 0 }); }
  for (const q of m.h || []) {
    const e = reg.get(q[0]), dmg = +q[1]; if (!e || e.rep || !e.alive || e.noKill || !(dmg > 0) || !isFinite(dmg) || e.invuln > 0) continue;
    e.hp -= dmg; (e.by || (e.by = {}))[from] = ((e.by && e.by[from]) || 0) + dmg;
    if (!e.noKb && !e.boss) { e.kvx = (e.kvx || 0) + (+q[4] || 0); e.kvz = (e.kvz || 0) + (+q[5] || 0); }
    if (e.mundane) e.hitT = XX.time;
    otherHit(e, dmg, q[2]);
    try { N.aimed(e, pr || P, () => { e.dist = hyp((pr || P).x - e.x, (pr || P).z - e.z); e.onHit(dmg, { element: q[3], crit: !!q[2], dot: !!q[6], kb: 0, skill: null }); }); } catch (err) { XX.logErr('netmob.onHit', err); }
    if (e.hp <= 0) C.killEnemy(e, {});
  }
}
// damage dealt by others: a quieter number than one's own
function otherHit(e, dmg, crit) { if (e.mistT > 0) e.mistT = Math.min(e.mistT, XX.time + .25); e.fl = Math.min(1, e.fl + .35); if (hyp(P.x - e.x, P.z - e.z) < 45) { try { XX.ui.floatText(e.x + (Math.random() - .5) * .8, e.y + e.h + .35, e.z, (crit ? '✦' : '') + Math.round(dmg), '#a9bccb', .8); } catch (er) { /* hud */ } } }

// ---------------------------------------------------------------------------------------------------------------
// puppets
// ---------------------------------------------------------------------------------------------------------------
function make(from, d) {
  if (!d || !d.n || !ES.types[d.t]) return null;
  let e = reg.get(d.n);
  if (e && !e.alive) return null;
  if (e && !e.rep) { if (hosts[e.nk] === from) demote(e, from); else return e; }
  if (!e) {
    e = ES.spawn(d.t, +d.x, +d.z, { p: d.p, rank: d.rk, prefix: d.px, elite: !!d.el, zone: d.z0 || null, yaw: +d.w || 0, summon: !!d.su, net: { rep: true, src: from, nid: d.n, nk: d.k, body: d.bd, postI: d.po } });
    if (!e) return null;
    reg.set(d.n, e);
  }
  const q = d.sc / (e.sc || 1); if (Math.abs(q - 1) > .001) { e.reach += (e.r * q - e.r); e.r *= q; e.h *= q; e.sc = d.sc; }
  e.src = from; e.name = d.nm; e.title = d.ti; e.hpMax = d.hm; e.hp = d.hp; e.atk = d.at; e.def = d.df; e.mdef = d.md; e.exp = d.xp; e.stones = d.sn;
  e.hx = d.hx; e.hz = d.hz; e.cx = d.cx; e.cz = d.cz; e.arenaR = d.ar; e.phase = d.ph || 1;
  if (d.lq) { if (d.lq[0]) e.leash = d.lq[0]; if (d.lq[1]) e.giveUp = d.lq[1]; if (d.lq[2]) e.respawnT = d.lq[2]; }
  if (d.rs) e.risen = true;
  if (d.ow) e.owner = reg.get(d.ow) || e.owner;
  e.nx = +d.x; e.nz = +d.z; e.nyaw = +d.w || 0; e.nvx = e.nvz = 0; e.nT = wall(); if (e.lastHit == null) e.lastHit = -1e9;
  if (d.wb != null && XX.worldBoss) XX.worldBoss.adopt(e, d.wb);
  return e;
}
function onSnap(from, a) {
  let e = reg.get(a[0]);
  if (!e) { let s = want.get(from); if (!s) want.set(from, s = new Set()); s.add(a[0]); return; }
  if (!e.alive) return;
  if (!e.rep) { if (hosts[e.nk] === from) demote(e, from); else return; }
  const t = wall(), dt = (t - e.nT) / 1000; e.src = from;
  if (dt > .04 && dt < .6) { e.nvx = (a[1] - e.nx) / dt; e.nvz = (a[2] - e.nz) / dt; } else { e.nvx = e.nvz = 0; }
  e.nx = a[1]; e.nz = a[2]; e.nyaw = a[3]; e.nT = t; e.nst = ST[a[5]] || 'idle';
  const hp = +a[4], mine = t - (e.lastHit || -1e9) < 1500 && e.nst !== 'return';      // my own hits may not have reached the owner yet
  if (!mine && hp < e.hp - .5) otherHit(e, e.hp - hp, 0);
  e.hp = Math.max(1, mine ? Math.min(e.hp, hp) : hp);
  const was = e.aggro; e.aggro = !!(a[6] & 1); e.ncc = !!(a[6] & 2); e.onMe = a[7] === me();
  if (e.T.boss && e.aggro && !e.engaged && hyp(P.x - e.x, P.z - e.z) < 60) N.bossEngage(e);
  if (e.T.boss && was && !e.aggro && e.engaged) { e.engaged = false; e.phase = 1; XX.emit('bossEnd', e, false); }
  if (a[8] > e.phase && e.T.boss) N.bossSetPhase(e, a[8]);
}
function onEvent(from, v) {
  const e = reg.get(v[1]); if (!e || !e.rep || !e.alive || e.src !== from) return;
  if (v[0] === 'a') {
    if (hyp(P.x - e.x, P.z - e.z) > 110) return;
    e.x = v[3]; e.z = v[4]; if (v[12] > e.phase) e.phase = v[12];
    const live = v[11] === me() ? P : peers().get(v[11]) || null, aim = { x: v[5], y: v[6], z: v[7], vx: v[8], vz: v[9], dead: false };
    e.tgp = live || aim; N.attack(e, v[2], !!v[10], aim);
  } else if (v[0] === 'c') { N.cancel(e); if (e.state === 'windup') { e.state = 'chase'; e.stT = 0; } }
  else if (v[0] === 'r') { ES.remove(e); reg.delete(v[1]); }
  else if (v[0] === 'd') {
    e.x = v[3]; e.z = v[4]; reg.delete(v[1]); N.cancel(e);
    C.killEnemy(e, (v[2] || []).indexOf(me()) >= 0 ? {} : { noCredit: true });
  }
}
// called by 70's tick for every puppet
function puppet(e, dt) {
  const t = wall(), age = (t - e.nT) / 1000;
  if (t - e.nT > TU.staleT) { reg.delete(e.nid); ES.remove(e); return; }
  N.act(e, dt, e.tgp || P);                              // wind-ups, strikes, effects (no decisions)
  if (e.state === 'windup' || e.state === 'strike' || e.state === 'phase') return;
  if (e.state !== 'recover') e.state = e.nst === 'windup' || e.nst === 'strike' || e.nst === 'recover' || e.nst === 'phase' ? 'chase' : e.nst || 'idle';
  const k = 1 - Math.exp(-9 * dt), lead = Math.min(age, .3), tx = e.nx + e.nvx * lead, tz = e.nz + e.nvz * lead, dx = tx - e.x, dz = tz - e.z, d = hyp(dx, dz);
  const f = d > 14 ? 1 : k, mv = d > 14 ? 0 : d * k;
  e.x += dx * f; e.z += dz * f;
  let dy = e.nyaw - e.yaw; dy -= TAU * Math.round(dy / TAU); e.yaw += dy * k;
  const sp = dt > 0 ? mv / dt : 0; e.ph += mv * e.T.stride;
  e.mv += ((sp > .25 ? Math.max(.35, Math.min(1.2, sp / Math.max(1, e.T.speed))) : 0) - e.mv) * Math.min(1, dt * 8);
  N.settle(e);
}

// ---------------------------------------------------------------------------------------------------------------
// messages, tick
// ---------------------------------------------------------------------------------------------------------------
function offline() {
  hosts = {}; claimT = {}; out.clear(); want.clear(); qI = []; qS = []; qA = []; qV = [];
  for (const e of ES.list.slice()) if (e.rep) { if (!e.nk || e.nk === 'p') { reg.delete(e.nid); ES.remove(e); } else adopt(e); }
  for (const e of ES.list) e.nShared = false;
}
XX.on('mpMessage', m => {
  if (!m) return;
  switch (m.t) {
    case 'welcome': {
      hosts = {}; claimT = {};
      const z = m.zones || {}; for (const k in z) onZh(k, z[k]);
      break;
    }
    case 'zh': onZh(m.k, m.h); break;
    case 'en':
      for (const d of m.i || []) make(m.from, d);
      for (const a of m.s || []) onSnap(m.from, a);
      for (const v of m.v || []) onEvent(m.from, v);
      break;
    case 'eh': onHits(m.from, m); break;
    case 'eq': { const L = []; for (const n of (m.n || []).slice(0, 60)) { const e = reg.get(n); if (e && !e.rep && e.alive) L.push(info(e)); } if (L.length) MP.sendRaw({ t: 'en', i: L, all: 1 }); break; }
    case 'leave':
      for (const k of m.hz || []) if (hosts[k] === m.id) onZh(k, null);
      for (const e of ES.list.slice()) if (e.rep && e.src === m.id && (!e.nk || e.nk === 'p')) { reg.delete(e.nid); ES.remove(e); }
      break;
    case 'offline': offline(); break;
    default: break;
  }
  handoff();
});
XX.on('enemyHit', (e, dealt) => { if (e && !e.rep && on() && dealt > 0) (e.by || (e.by = {}))[me()] = ((e.by && e.by[me()]) || 0) + dealt; });
XX.reg('tick', function netmobTick(dt, raw) {
  if (!on()) return;
  const r = raw || dt || 0;
  hostTick(r);
  if ((outT -= r) <= 0) { outT = .08; if (out.size) sendHits(); }
  if ((wantT -= r) <= 0) { wantT = .5; for (const [id, s] of want) if (s.size) MP.sendRaw({ t: 'eq', to: id, n: [...s].slice(0, 60) }); want.clear(); }
  if ((slowT -= r) <= 0) {                                // the world boss follows the fight: its owner is somebody close to it
    slowT = 2; const b = hosts.wb === me() && XX.worldBoss ? XX.worldBoss.boss() : null;
    if (b && hyp(P.x - b.x, P.z - b.z) > 110) for (const pr of peers().values()) if (okPeer(pr) && !pr.sp && hyp(pr.x - b.x, pr.z - b.z) < 70) { MP.sendRaw({ t: 'z', op: 'give', k: 'wb', to: pr.id }); break; }
  }
}, 'netmobTick');
setInterval(handoff, 400);
document.addEventListener('visibilitychange', () => { if (document.hidden) handoff(); });

XX.netmob = {
  on, zone, target, fought, attack, cancel, gone, died, puppet, hit, status, nearDist, tune: TU,
  // the world boss: does this computer schedule and drive it?
  wbMine() { if (!on()) return true; if (hosts.wb === me()) return true; if (!hosts.wb && !MP.busy() && !(XX.wei && XX.wei.on)) claim('wb'); return false; },
  letGo, get hosts() { return Object.assign({}, hosts); }, get size() { return reg.size; }, find: n => reg.get(n)
};
N.hooks = XX.netmob;
