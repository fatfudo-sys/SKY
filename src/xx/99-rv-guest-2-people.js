// 99-rv-guest-2-people.js — 會客亭（二）：來客。誰會來、什麼時候來、從院門走進來、坐下喝茶、起身看看田與靈獸、告辭。
//   · 人都是原來就有的人（沈嬸、許大娘、蘇清荷、林岫、田七、梅婆婆、柳拂衣、墨長老），外貌用同一個名字交給 figKit：日後有更細緻的模型會自己換上。
//   · 一個人不會在兩處：主角在家時外面是停住的；剛在外面照過面的人不會已經坐在亭裡；任務要找的人、同行的人、還不認識的人不來。主角出門，客人也跟著散了。
//   · 每三個時刻（遊戲裡三小時）換一批，同一段時間裡出門再回來，還是那幾位。演出、佈置時不出現。來了不催，走了下次再來。
//   XX.home.guest：now() 在場的人、here(名字)、block(fn) 不讓某人來（fn(名字) 回 true）、send(名字) 叫來一位、clear()。說明：docs/modules/guests.md。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, V = H && H.guest; if (!V || !V.pav) return;
const P = S.player, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, sin = Math.sin, cos = Math.cos, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(sin(a), cos(a)), sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, tryq = (f, d) => { try { return f(); } catch (e) { return d; } };
const PV = V.pav, G = () => XX.saga, now = () => XX.time || 0, M = IN.kit.M, C = IN.kit.C;

// ---- 名冊：hours 會來的時辰（起、迄）；at 第一章第幾回之後認識；npc 鎮上與第一章的編號（任務指到他就不來）---------------------------------------------------------------
const chap = () => tryq(() => XX.ch1.state.chapter | 0, 0), joined = () => !!tryq(() => XX.townLife.joined(), false), late = () => !!tryq(() => G().state.m >= 0, false);
V.ROSTER = [
  { id: 'shen', name: '沈嬸', title: '沈家嬸嬸', seal: '沈', look: 'woman,indigo,apron,bun', hours: [6, 19], npc: ['shenShen'], sp: .95 },
  { id: 'xu', name: '許大娘', title: '鎮西農婦', seal: '許', look: 'woman,brown,headscarf', hours: [6, 18], npc: ['xuDaniang'], sp: 1.0 },
  { id: 'su', name: '蘇清荷', title: '丹房師姐', seal: '蘇', look: 'woman,young,teal,topknot', hours: [9, 21], npc: ['su', 'suQinghe'], at: 23, dl: 'su', sp: 1.15 },
  { id: 'lin', name: '林岫', title: '雲夢執劍師姐', seal: '林', look: 'woman,young,white,topknot,sword', hours: [15, 24], npc: ['lin', 'linSect'], at: 25, dl: 'lin', sp: 1.2 },
  { id: 'tian', name: '田七', title: '藥田弟子', seal: '田', look: 'man,young,sect,douli,basket', hours: [6, 18], npc: [], at: 19, sp: 1.2 },
  { id: 'mei', name: '梅婆婆', title: '花圃管事', seal: '梅', look: 'woman,old,teal,headscarf,basket', hours: [9, 21], npc: [], at: 19, sp: .8 },
  { id: 'liu', name: '柳拂衣', title: '御獸弟子', seal: '柳', look: 'man,young,sect,ochre,headband', hours: [6, 21], npc: [], at: 19, sp: 1.15 },
  { id: 'mo', name: '墨長老', title: '藏經塔守閣長老', seal: '墨', look: 'man,old,black,staff', hours: [12, 24], npc: ['mo', 'elderMo'], at: 20, sp: .85 }
];
const BY = {}; for (const p of V.ROSTER) BY[p.name] = p; V.who = n => BY[n] || V.ROSTER.find(p => p.id === n) || null;
const BLOCK = []; V.block = f => { if (typeof f === 'function') BLOCK.push(f); };
const known = p => !p.at || late() || joined() && chap() >= p.at;
// 任務現在要找的人、正在同行的人：留在外面
let nq = null, nqT = -9; function needs() {
  const t = now(); if (nq && t - nqT < 2.5) return nq; nqT = t; const R = nq = new Set(), g = G(), add = n => { if (n) R.add(String(n).split('@')[0]); };
  if (g) { tryq(() => { for (const id of g.actives()) { const s = g.step(id), q = g.quests[id]; if (s) { add(s.npc); for (const f of [].concat(s.foes || [])) add(f && f.name); } if (q && q.mate) for (const m of q.mate) add(m); } }); tryq(() => { for (const m of g.mates) add(m.name); for (const n in g.comp) add(n); }); }
  tryq(() => { const q = XX.townLife.quest(), i = q && q.target && q.target.id; if (i) for (const p of V.ROSTER) if (p.npc.includes(i)) R.add(p.name); }); return R;
}
V.avail = p => known(p) && !needs().has(p.name) && !BLOCK.some(f => tryq(() => f(p.name), false));
const lv = () => Math.min(4, H.level('guest')), hourOk = (p, h) => h >= p.hours[0] && h < p.hours[1];

// ---- 排班：三個時刻一段；同一段裡怎麼進出都是同一批人 --------------------------------------------------------------------------------------------------------------
const hash = (a, b) => { let h = Math.imul((a | 0) ^ 0x9e37, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }, clock = V.clock = () => ((XX.day && XX.day.n) | 0) * 24 + S.tod, blockNo = () => Math.floor(clock() / 3);
const CNT = [[0], [.22, 1], [.10, .50, 1], [.06, .28, .66, 1], [.04, .20, .50, .82, 1]];      // 各級：0、1、2…位的機會（累加）
V.plan = function () {
  const b = blockNo(), L = lv(), h = (b % 8) * 3 + 1.5, u = hash(b, 11); if (!L) return []; let n = CNT[L].findIndex(q => u < q); if (n < 0) n = L; const eve = h > 21 || h < 5; if (h < 5) return []; if (eve) n = Math.min(n, 1);
  return V.ROSTER.map((p, i) => [p, hash(b, 31 + i * 7) - Math.min(.18, tryq(() => G().bond(p.name), 0) * .003)]).filter(e => hourOk(e[0], h)).sort((a, c) => a[1] - c[1]).map(e => e[0]).filter(V.avail).slice(0, n);
};

// ---- 外面照過面的 ------------------------------------------------------------------------------------------------------------------------------------------------
const SEEN = {}; let sT = 0;
const outside = p => tryq(() => { const f = G() && G().folk[p.name]; if (f) return f(); for (const i of p.npc) { const r = XX.town && XX.town.npc && XX.town.npc(i); if (r) return r; } return null; }, null);
XX.reg('tick', Object.assign(function homeGuestSeen(dt) {
  if ((sT -= dt) > 0) return; sT = 1.5; const t = now(); if (IN.active) { if (!H.isHome()) for (const n of IN.people) if (n.fig && BY[n.q.name]) SEEN[n.q.name] = t; return; }
  if (!V.ROSTER || !H.state) return; for (const p of V.ROSTER) { const o = outside(p); if (o && !o.hid && hyp(o.x - P.x, o.z - P.z) < 45 && (o.y == null || Math.abs(o.y - P.y) < 25)) SEEN[p.name] = t; }
}, { label: 'homeGuestSeen' }));
const fresh = (p, s) => SEEN[p.name] == null || now() - SEEN[p.name] > s;

// ---- 杯子：放在桌上，喝的時候跟著手起落 -------------------------------------------------------------------------------------------------------------------------------
IN.kind('fc_cup', { size: [.5, .5], h: .06, layer: 'rug', walk: 1, solid: false, contact: 0, noFade: 1, nobatch: 1, shadow: false, key: o => '' + (o.lv || 1), build(b, o) { const k = o.lv | 0, c = k > 2 ? [.93, .95, .90] : k > 1 ? IN.kit.parts.CER.green : [.62, .50, .38]; b.mat(M.CERAMIC, c).aux(0); b.lathe(0, 0, 0, [[.017, 0], [.022, .010], [.037, .042], [.033, .042], [.023, .020], [0, .016]], 14); b.mat(M.POND, [.40, .34, .10]); IN.kit.farm.disc(b, 0, .033, 0, .031, 10); } });

// ---- 在場的人 --------------------------------------------------------------------------------------------------------------------------------------------------
const L = []; let nextT = 0, planT = 0, room = '', first = false, quiet = false, told = -99, steamT = 0, homeT = 0;
V.now = () => L.map(g => g.p.name); V.here = n => L.find(g => g.p.name === n) || null; V.list = L;
V.busyIn = () => L.some(g => g.st === 'sit'); V.open = () => L.some(g => g.talk && g.st === 'sit');
const calm = V.calm = () => XX.state !== 'title' && !IN.busy && !H.hush && !(H.place && H.place.on) && !(H.sect.scene && H.sect.scene.on) && !(H.dawn && H.dawn.state && H.dawn.state.on) && !H.facPlaying && !(H.cook && H.cook.fireState && H.cook.fireState.on) && !tryq(() => G().playing && G().playing(), false) && !XX.player.dead;
const gate = () => { const d = IN.room.doors.find(q => !q.to || q.to === 'exit') || IN.room.doors[0], y = d.yaw == null ? PI : d.yaw; return { x: d.x, z: d.z, in: [d.x + sin(y) * .9, d.z + cos(y) * .9], out: [d.x - sin(y) * .1, d.z - cos(y) * .1], yaw: y }; };
const seatYaw = (o, s) => { const a = V.loc(o, s[0], s[1]), t = V.loc(o, PV.table[0], PV.table[1]); return Math.atan2(t[0] - a[0], t[1] - a[1]); };
const inner = (o, s) => { const w = s[0] < 0 ? -1 : 1, R = [PV.door]; if (s[1] < 0) R.push([w * .50, .62], [w * .60, -.34]); else R.push([w * .46, .78]); R.push(s); return R.map(q => V.loc(o, q[0], q[1])); };
const inPav = (o, x, z) => o && !o.held && Math.abs(x - o.x) < 1.70 && Math.abs(z - o.z) < 1.70;
const yAt = (x, z) => { const o = V.obj(); return inPav(o, x, z) ? o.y + V.floor(o) : IN.heightAt(x, z); };
function make(p, seat, x, z, yaw) {
  const g = { p, seat, st: '', x, z, y: yAt(x, z), yaw, path: null, i: 0, t: 0, sat: 0, head: 0, hw: 0, ht: 0, sip: -1, sipT: 4 + rnd() * 7, fade: 0, fk: 1, cb: null, wait: 0, cup: null, talk: 0, poi: null, mv: 0 };
  const rec = tryq(() => XX.town.npc(p.npc[0]), null), dl = tryq(() => G().dsl.look[p.name], null), look = p.look || rec && rec.look || dl && dl[1];
  g.n = IN.addPerson({ id: 'guest_' + p.id, who: p.name, name: p.name, look, title: p.title, seal: p.seal, x, z, yaw, pose: '', when: () => !g.gone });
  g.off = IN.interact({ id: 'in_talk', x, z, y: g.y, r: 2.4, prio: 1.1, label: () => '與' + p.name + '說話', off: () => g.gone || quiet || g.fade < .6 || g.st === 'go' || !V.talkTo, fn: () => { face(g); V.talkTo(g); } }); L.push(g); return g;
}
function kill(g) { g.gone = true; if (g.off) g.off(); g.off = null; dropCup(g); const f = g.n.fig, F = XX.enemySys && XX.enemySys.figures; if (f) { f.dead = f.hide = true; const i = F.indexOf(f); if (i >= 0) F.splice(i, 1); g.n.fig = null; } const k = IN.people.indexOf(g.n); if (k >= 0) IN.people.splice(k, 1); const j = L.indexOf(g); if (j >= 0) L.splice(j, 1); }
V.clear = () => { for (const g of L.slice()) kill(g); };
function dropCup(g) { if (g.cup && !g.cup.gone) IN.remove(g.cup); g.cup = null; }
function sitDown(g, now_) {
  const o = V.obj(); if (!o) return; const s = PV.seats[g.seat], w = V.loc(o, s[0], s[1]); g.st = 'sit'; g.x = w[0]; g.z = w[1]; g.y = o.y + V.floor(o); g.ty = seatYaw(o, s); if (now_) g.yaw = g.ty; g.path = null; g.cb = null; g.poi = null; g.t = 24 + rnd() * 34; g.pose = 'sit';
  dropCup(g); const dx = PV.table[0] - s[0], dz = PV.table[1] - s[1], l = hyp(dx, dz), c = V.loc(o, s[0] + dx * (1 - .275 / l), s[1] + dz * (1 - .275 / l)), k = clamp(o.opt.lv | 0, 1, 3); g.c0 = [c[0], g.y + [0, .652, .707, .692][k], c[1]]; g.cup = IN.add('fc_cup', c[0], c[1], 0, { free: true, fixed: true, lv: k }, true); if (g.cup) g.cup.y = g.c0[1];
}
const face = g => { const a = IN.toRoom(P.x, P.z); g.ty = g.st === 'sit' ? g.ty : Math.atan2(a[0] - g.x, a[1] - g.z); };
function route(g, x, z, tail, cb) { const o = V.obj(), sit = inPav(o, g.x, g.z), a = [], out = V.loc(o, PV.out[0], PV.out[1]); let sx = g.x, sz = g.z; if (sit) { a.push([g.x, g.z]); for (const q of inner(o, PV.seats[g.seat]).reverse().slice(1)) a.push(q); a.push(out); sx = out[0]; sz = out[1]; } const p = IN.path(sx, sz, x, z); if (!p) return false; for (const q of sit ? p.slice(1) : p) a.push(q); for (const q of tail || []) a.push(q); g.path = a; g.i = 1; g.cb = cb; g.pose = ''; g.wait = 0; g.stuck = 0; dropCup(g); g.sip = -1; return true; }
function come(g) { const o = V.obj(), t = V.loc(o, PV.out[0], PV.out[1]); g.st = 'come'; if (!route(g, t[0], t[1], inner(o, PV.seats[g.seat]), () => sitDown(g))) { g.st = 'sit'; sitDown(g, true); } }
function leave(g) { const d = gate(); g.st = 'go'; g.pose = ''; if (!route(g, d.in[0], d.in[1], [d.out], () => { g.fk = 0; })) g.fk = 0; }
V.leave = n => { const g = V.here(n); if (g && g.st !== 'go') leave(g); };

// ---- 起身走走：看田、看靈獸、看花木水石 ----------------------------------------------------------------------------------------------------------------------------
function spotBy(x, z, r) { let b = null, bd = 1e9; const n = 10; for (let i = 0; i < n; i++) { const a = i / n * TAU, sx = x + sin(a) * r, sz = z + cos(a) * r, o = IN.objectAt(sx, sz, [1]); if (o || !IN.reachable(sx, sz)) continue; if (L.some(g => hyp(g.x - sx, g.z - sz) < .8) || H.live && H.live.taken(sx, sz, null)) continue; const p = V.obj(), d = hyp(sx - p.x, sz - p.z); if (d < bd) { bd = d; b = [sx, sz]; } } return b; }
V.sights = function () {      // 院子裡值得一看的：{ k 種類, x, z, … }
  const R = [], o = V.obj(), near = (x, z) => o && hyp(x - o.x, z - o.z) < 16, F = XX.farm; if (!o) return R;
  tryq(() => { for (const p of F.plots) { if (!p.home) continue; const c = F.cropOf(p); if (c && c.crop && near(p.x, p.z)) R.push({ k: 'crop', id: c.crop, x: p.x, z: p.z, r: 1.45, w: F.isRipe(p) ? 1 : .5, ripe: F.isRipe(p) }); } });
  tryq(() => { for (const a of H.beast.acts || []) if (near(a.x, a.z)) R.push({ k: 'beast', b: a.b, x: a.x, z: a.z, r: 1.2, w: 3 }); });
  for (const a of H.puppet && H.puppet.acts || []) if (near(a.x, a.z)) R.push({ k: 'puppet', id: 'puppet', a, x: a.x, z: a.z, r: a.seat ? 1.6 : 1.1, w: 2 });
  for (const q of IN.objs) if (q.opt.it && !q.held && !q.kin && near(q.x, q.z) && /^(flower|lotus|h_lotus|maple|pine_yard|plum|c_plum|rock|bamboo|trellis|h_pine|bed_flower|orchid|m_|pond)/.test(q.opt.it) && IN.houseAt(q.x, q.z) < 0) R.push({ k: 'item', id: q.opt.it, x: q.x, z: q.z, r: Math.max(q.w, q.d) / 2 + .55, w: 1 });
  return R;
};
function stroll(g) {
  const R = V.sights(); if (!R.length) return false; const love = { tian: 'crop', xu: 'crop', shen: 'crop', liu: 'beast', mei: 'item' }[g.p.id]; let sum = 0; for (const q of R) sum += q.w = q.w * (q.k === love ? 4 : 1); let u = rnd() * sum, s = R[0]; for (const q of R) if ((u -= q.w) <= 0) { s = q; break; }
  const at = spotBy(s.x, s.z, s.r); if (!at) return false; g.st = 'walk'; return route(g, at[0], at[1], null, () => { g.st = 'look'; g.poi = s; g.t = 7 + rnd() * 7; g.ty = Math.atan2(s.x - g.x, s.z - g.z); g.pose = ''; g.nod = 2 + rnd() * 2; }) || (sitDown(g), false);
}
function backTo(g) { const o = V.obj(), t = V.loc(o, PV.out[0], PV.out[1]); g.st = 'come'; g.poi = null; if (!route(g, t[0], t[1], inner(o, PV.seats[g.seat]), () => sitDown(g))) leave(g); }

// ---- 每幀 ----------------------------------------------------------------------------------------------------------------------------------------------------------
function move(g, dt) {
  const t = g.path[g.i]; if (!t) { const f = g.cb; g.path = null; g.mv = 0; if (f) f(); return; }
  const dx = t[0] - g.x, dz = t[1] - g.z, l = hyp(dx, dz), a = IN.toRoom(P.x, P.z), px = a[0] - g.x, pz = a[1] - g.z;
  if (hyp(px, pz) < .75 && px * dx + pz * dz > 0 && g.wait < 2.2) { g.wait += dt; g.mv = 0; return; }      // 主角擋在前面：先等一等，再側身過去
  if (hyp(px, pz) > 1.2) g.wait = 0; for (const q of L) if (q !== g && q.path && q.st !== 'sit' && L.indexOf(q) < L.indexOf(g) && hyp(q.x - g.x, q.z - g.z) < .7 && g.stuck < 2) { g.stuck += dt; g.mv = 0; return; }
  const v = g.p.sp * dt; if (l <= v) { g.x = t[0]; g.z = t[1]; g.i++; } else { g.x += dx / l * v; g.z += dz / l * v; g.yaw += wrap(Math.atan2(dx, dz) - g.yaw) * Math.min(1, dt * 7); } g.mv = .35;
}
function live(g, dt) {
  const f = g.n.fig; if (g.talk && !(XX.ui && XX.ui.talkOpen && XX.ui.talkOpen())) { if ((g.talk += dt) > 1.2) g.talk = 0; } else if (g.talk) g.talk = 1e-3;
  const T = g.talk > 0;
  if (g.path && !T) move(g, dt); else g.mv = 0;
  if (g.st === 'sit') {
    g.sat += dt; const o = V.obj(); g.yaw += wrap(g.ty - g.yaw) * Math.min(1, dt * 5);
    if (!T && (g.t -= dt) <= 0) { g.t = 26 + rnd() * 40; if (!V.wet() && !L.some(q => q !== g && q.st !== 'sit') && rnd() < .7) stroll(g); }
    if (o && g.st === 'sit' && g.sip < 0 && !T && (g.sipT -= dt) <= 0) g.sip = 0;
    if (g.sip >= 0) { g.sip += dt; if (g.sip > 3.6) { g.sip = -1; g.sipT = 8 + rnd() * 12; } }
  } else if (g.st === 'look') { g.yaw += wrap(g.ty - g.yaw) * Math.min(1, dt * 5); if (g.poi && (g.poi.b || g.poi.a)) tryq(() => { const a = g.poi.a || H.beast.acts.find(q => q.b === g.poi.b); if (a) g.ty = Math.atan2(a.x - g.x, a.z - g.z); }); if ((g.nod -= dt) < 0) { g.pose = g.pose ? '' : rnd() < .5 ? 'nod' : 'talk'; g.nod = g.pose ? 1.6 : 3; } if (!T && (g.t -= dt) <= 0) { g.pose = ''; backTo(g); } }
  if (T && g.st !== 'sit') g.yaw += wrap(g.ty - g.yaw) * Math.min(1, dt * 7);
  // 頭：看主角、看同桌、看院子
  { const a = IN.toRoom(P.x, P.z), d = hyp(a[0] - g.x, a[1] - g.z); if ((g.ht -= dt) <= 0) { g.ht = 2.2 + rnd() * 3.5; const o = L.filter(q => q !== g && hyp(q.x - g.x, q.z - g.z) < 2.6); g.at = d < 4.5 && rnd() < .55 ? 1 : o.length && rnd() < .6 ? o[rnd() * o.length | 0] : rnd() * 1.1 - .55; } let w = typeof g.at === 'number' && g.at !== 1 ? g.at : 0; if (T || g.at === 1) w = Math.atan2(a[0] - g.x, a[1] - g.z) - g.yaw; else if (g.at && g.at.p) w = Math.atan2(g.at.x - g.x, g.at.z - g.z) - g.yaw; w = clamp(wrap(w), -.95, .95); if (g.sip > .3 && g.sip < 3.2 || g.path) w = 0; g.head += (w - g.head) * (1 - Math.exp(-dt * 4)); }
  const y = g.st === 'sit' ? g.y : yAt(g.x, g.z); g.y += (y - g.y) * Math.min(1, dt * 10); g.fade = clamp(g.fade + (g.fk ? dt * 1.6 : -dt * 1.4), 0, 1); if (!g.fk && g.fade <= 0) { kill(g); return; }
  const k = g.sip < 0 ? 0 : sst(0, .9, g.sip) * (1 - sst(2.4, 3.5, g.sip)); if (g.cup && !g.cup.gone) { const c = g.c0, s = tryq(() => f.sc || 1, 1), m = [g.x + sin(g.yaw) * .165 - cos(g.yaw) * .035, g.y + 1.07 * s, g.z + cos(g.yaw) * .165 + sin(g.yaw) * .035]; g.cup.x = c[0] + (m[0] - c[0]) * k; g.cup.z = c[2] + (m[2] - c[2]) * k; g.cup.y = c[1] + (m[1] - c[1]) * k + .06 * sin(k * PI); }
  if (f) { const w = IN.toWorld(g.x, g.z); f.x = w[0]; f.z = w[1]; f.y = IN.O[1] + g.y; f.yaw = g.yaw; f.mv = g.mv; f.pose = T && g.st !== 'sit' ? 'talk' : g.mv ? '' : g.pose || ''; f.head = g.head; f.sip = k; f.fade = g.fade; f.hide = false; } g.n.x = g.x; g.n.z = g.z; g.n.yaw = g.yaw;
  if (g.off && g.off.it) { const w = IN.toWorld(g.x, g.z); g.off.it.x = w[0]; g.off.it.z = w[1]; g.off.it.y = IN.O[1] + g.y; }
}
V.wet = () => !!tryq(() => { const w = XX.atmo && XX.atmo.wx; return w && (w.mode === 'rain' || w.mode === 'storm'); }, false);
const freeSeat = () => { const n = Math.min(PV.seats.length, Math.max(1, lv())), T = [[0], [0, 1], [0, 1, 3], [0, 1, 3, 2]][n - 1].filter(i => !L.some(g => g.seat === i)); return T.length ? T[rnd() * T.length | 0] : -1; };
V.send = function (name, seated) { const p = V.who(name), o = V.obj(); if (!p || !o || o.held || V.here(p.name)) return false; const s = freeSeat(); if (s < 0) return false; const d = gate(), g = make(p, s, d.out[0], d.out[1], d.yaw); if (seated) { sitDown(g, true); g.fade = 1; g.sat = 40; } else come(g); return g; };
function tell(g, here) { if (now() - told < 20) return; told = now(); tryq(() => XX.ui.toast(here ? g.p.name + '在會客亭裡喝茶' : g.p.name + '來坐坐了')); if (!here) tryq(() => H.place.snd('step')); }
IN._on.push({
  close() { L.length = 0; room = ''; quiet = false; },      // 人與互動點由引擎收掉
  tick(dt) {
    if (!H.isHome()) { if (L.length) V.clear(); return; } const o = V.obj(); if (!o || !lv()) { if (L.length && !quiet) V.clear(); return; }
    if (room !== IN.room.id) { room = IN.room.id; first = true; planT = 0; nextT = 0; homeT = 0; }
    const q = !calm() || o.held; if (q !== quiet) { quiet = q; if (q) for (const g of L.slice()) { if (g.n.fig) { g.n.fig.hide = true; g.n.fig.fade = 0; } g.fade = 0; g.talk = 0; dropCup(g); if (g.st === 'go') kill(g); } else for (const g of L) sitDown(g, true); }      // 演出、佈置：先不在畫面上；結束後人在位子上
    if (quiet) { for (const g of L) if (g.n.fig) { g.n.fig.hide = true; g.n.fig.fade = 0; } return; } homeT += dt;
    if (!V.freeze && (planT -= dt) <= 0) {
      planT = 2; const W = V.plan(), late_ = (clock() / 3) % 1;
      if (first) { first = false; let k = null; for (const p of W) if (fresh(p, 150) && !(late_ < .10)) { const g = V.send(p.name, true); if (g) k = k || g; } if (k) tell(k, true); nextT = 7 + rnd() * 9; }
      else { for (const g of L.slice()) if (!W.includes(g.p) && !g.kept && g.st === 'sit' && !g.talk && (g.sat > 45 || needs().has(g.p.name))) { leave(g); break; } if (nextT <= 0) for (const p of W) if (!V.here(p.name) && fresh(p, 40) && !(g0(p))) { const g = V.send(p.name); if (g) { tell(g); nextT = 9 + rnd() * 8; } break; } }
    }
    nextT -= dt; for (const g of L.slice()) live(g, dt);
    if (L.length && (steamT -= dt) < 0 && typeof spawnPart === 'function' && parts.length < 1000) { steamT = qName === 'low' ? .9 : .34; const c = V.loc(o, PV.table[0] - .03, PV.table[1] - .02), y = o.y + V.floor(o) + .84; spawnPart(IN.O[0] + c[0] + (rnd() - .5) * .03, IN.O[1] + y, IN.O[2] + c[1] + (rnd() - .5) * .03, (rnd() - .5) * .03, .13 + rnd() * .05, (rnd() - .5) * .03, [.92, .94, .95], .030 + rnd() * .02, .16, 1.5 + rnd() * .6, 3); const e = parts[parts.length - 1]; if (e) e.g = 0; }
  }
});
const LEFT = {}, g0 = p => LEFT[p.name] === blockNo(); V.done = g => { LEFT[g.p.name] = blockNo(); };      // 已經告辭的，這一段不再來
XX.on('todJump', () => { if (H.isHome() && !quiet) { V.clear(); first = true; planT = 0; } });      // 睡了一覺：換一批人
})();
