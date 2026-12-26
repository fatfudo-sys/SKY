// 99-zq-react-3-people.js — 把每一種人物接到 99-zq-react-1-core.js：怎麼找到他、他在哪裡、家在哪裡、什麼時候不可以打擾
//   fig    XX.enemySys.figures 的有名人物（宗門、青州、劇情、路上的同門；46 figKit 骨架）        接手：o.rx（48-figbridge 與 87 syncFigs 讀）
//   crowd  47-route-build 的固定人物（神道弟子、山門護法、問道坪候補）                            接手：fig.set，放手時還原
//   town   煙雨鎮的具名鎮民（46 骨架）    townUp  煙雨鎮的尋常百姓（青州那套實例化人物）          接手：r.rx（48、99-qz-0e 讀；45 的行走暫停）
//   life   青州大路與城裡的人群                                                                  接手：a.rx（99-qz-0c 的 move／record 讀）
const XX = window.XX; if (!XX || !XX.react) return;
const R = XX.react, AD = R.adapters, CFG = R.cfg, { hypot, abs, atan2 } = Math, P = S.player, LIFE = XX.qzLife || null, QMG = XX.qingming || null, ES = XX.enemySys;
const FEM = /woman|girl/, KID = /(^|,)(kid|boy)(,|$)/, OLD = /(^|,)(oldman|old|granny)(,|$)/;
const CACHE = new WeakMap(), hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0; return h; };
let anon = 1;
function make(kind, o, f) {
  const p = Object.assign({ kind, A: AD[kind], o, name: '', title: '', role: '', look0: '', cls: '', senior: false, child: false, elder: false, fem: false, sc: 1, weapon: '', load: '', sit: false, stay: false, fixed: false, boat: false, life: false, a: null, rig: 'M', it: null,
    st: 'idle', t: 0, taken: false, seed: 0, look: false, speed: 0, dist: 0, rx: null, rxo: null, x: 0, y: 0, z: 0, hx: 0, hy: 0, hz: 0, hyaw: 0, te: null, tx: null, ty: 0, tz: null, td: 99, quiet: 0, nextT: 0, fol: null, ldr: null, newHome: false, side: 0, chase: false }, f);
  p.seed = ((p.name ? hash(p.name) : ++anon * 7919) % 997) / 997; p.weapon = p.weapon || R.weaponOf(p.look0);
  if (!p.life) { p.fem = FEM.test(p.look0); p.child = KID.test(p.look0) || p.sc < .85; p.elder = OLD.test(p.look0); p.rig = p.child ? 'K' : p.fem ? 'F' : 'M'; }
  if (!p.cls) p.cls = R.classify(p); p.senior = p.cls === 'cultivator' && R.seniorOf(p); return p;
}
R.of = o => (typeof o === 'string' ? CROWD[o] : CACHE.get(o)) || R.list.find(p => p.name === o) || null;
const BUSY = p => { const G = XX.saga, n = p.name; if (!n || !G) return false; const f = G.fight, r = G.run; return !!(f && f.fig && f.fig.name === n) || !!(r && r.fig && r.fig.name === n); };      // 護送、追逐中的人由劇情帶著走
const questNow = n => { const G = XX.saga; if (!n || !G || !G.actives) return false; try { for (const id of G.actives()) { const s = G.step(id); if (s && s.npc && s.npc.split('@')[0] === n) return true; } } catch (e) { /* saga */ } return false; };
const same = (p, near) => { p.newHome = false; return !near || !near(p.hx, p.hy, p.hz); };

// ---- 46 figKit 骨架的有名人物 ----
AD.fig = {
  alive: p => { const o = p.o; return !o.dead && !o.hide0 && ES.figures.indexOf(o) >= 0; },
  ready: p => { const o = p.o; return (o._v2 || o.figB != null) && !(o.hide && o.figB == null) && !o.gone && !o.interior && !o.mate && !o.ally && !(o.fade < 1) && !BUSY(p) && !(p.busyF && p.busyF()); },
  pos(p, q) { const o = p.o; q.x = o.x; q.y = o.y; q.z = o.z; q.yaw = o.yaw; },
  take(p) { p.stay = p.stay0 || questNow(p.name); p.o.rx = p.rx; },
  home(p, near) { const o = p.o; p.hx = o.x; p.hy = o.y; p.hz = o.z; p.hyaw = o.yaw; return same(p, near); }, apply() { }, give(p) { p.o.rx = null; }
};
const SERVES = n => !!(n.er || n.shop || n.buy || n.swap || n.svc || n.heal != null || n.buff || n.teach || n.game || n.dan || n.forge || n.duel || n.pal || n.where);
function figOf(o) {
  let p = CACHE.get(o); if (p) return p; const nm = o.name || o.who || '', n = nm && XX.people ? XX.people.of(nm) : null;
  p = make('fig', o, { name: nm, title: o.title || (n && n.title) || '', look0: o.look || '', sc: o.sc || 1, sit: o.pose === 'sit' }); p.stay = p.stay0 = !!nm && (!n || SERVES(n)); p.it = n && n.o || null; CACHE.set(o, p); return p;
}
R.figOf = figOf;      // 99-zr-greet-2-core.js：室內的人也要認得
// 沈家姑娘是 51-hero-body 的主角替身
const figOk = o => o && o.T && o.T.model === 'human' && !o.rival && !o.mate && !o.ally && !o.interior && !o.peer && !o.dead && !o.hp && (o.name || o.who || o.disc || o.cand || o.sl) && !/^(HERO|hero|沈家姑娘)$/.test(o.who || '');

// ---- 47 的固定人物 ----
const NOGL = [0, 0, 0, 0], CROWD = {}, FA = () => { const b = XX.route && XX.route.build; return b && b.fig ? b : null; }, FS = { x: 0, y: 0, z: 0, yaw: 0, anim: 0, animT: 0, head: 0, cmb: 0, glow: null };
AD.crowd = {
  alive: p => { const b = FA(); return !!(b && b.fig.get(b.crowd[p.o])); },
  ready: p => { const b = FA(), f = b && b.fig.get(b.crowd[p.o]); return !!(f && f.vis && f.fk) && !BUSY(p); },
  pos(p, q) { const b = FA(), f = b && b.fig.get(b.crowd[p.o]); if (!f) return; q.x = f.x; q.y = f.y; q.z = f.z; q.yaw = f.yaw; },
  take(p) { const b = FA(), f = b.fig.get(b.crowd[p.o]); p.sv = { x: f.x, y: f.y, z: f.z, yaw: f.yaw, anim: f.anim, animT: 1, head: f.head, cmb: f.cmb, glow: [0, 0, 0, 0] }; p.dr = {}; },
  home(p, near) { const s = p.sv; p.hx = s.x; p.hy = s.y; p.hz = s.z; p.hyaw = s.yaw; return same(p, near); },
  apply(p) { const b = FA(), id = b.crowd[p.o], f = b.fig.get(id); FS.yaw = f.yaw; FS.glow = NOGL; R.poseFig(p.rx, p.dr, FS, XX.time || 0, f); b.fig.set(id, FS); },
  give(p) { const b = FA(); if (b && p.sv) b.fig.set(b.crowd[p.o], p.sv); p.sv = null; }
};
function crowdOf(k, f) { let p = CROWD[k]; if (p) return p; const n = XX.people ? XX.people.list.find(n => n.crowd === k) : null; p = CROWD[k] = make('crowd', k, { name: n ? n.name : '', title: n ? n.title : '', look0: (f.look || '') + ',' + (n ? n.look || '' : 'sect'), sit: f.anim === 13, stay: true }); return p; }

// ---- 煙雨鎮 ----
const pose = r => XX.town.folkPose(r);
AD.town = {
  alive: p => !p.o.hidden && !!XX.town.ready,
  ready: p => { const r = p.o, s = pose(r); return !!(s && s.vis && !s.tk && !s.emote && !r.hidden && r._v2) && !BUSY(p); },
  pos(p, q) { const r = p.o, s = pose(r); q.x = r.x; q.y = r.y; q.z = r.z; q.yaw = s ? s.yaw : r.yaw; },
  take(p) { p.o.rx = p.rx; p.stay = p.stay0 || questNow(p.name); },
  home(p, near) { const r = p.o; p.hx = r.x; p.hy = r.y; p.hz = r.z; p.hyaw = r.yaw; return same(p, near); }, apply() { },
  give(p) { const s = pose(p.o); if (s && p.rx && p.o.walker) s.yaw = p.rx.yaw; p.o.rx = null; }
};
AD.townUp = Object.assign({}, AD.town, {
  ready: p => { const r = p.o, s = pose(r); return !!(r.up && s && s.vis && !s.tk && !s.emote && !r.hidden && p.a) && !BUSY(p); }, alive: p => AD.town.alive(p) && !!p.o.up,
  apply(p) { if (p.boat) { const r = p.o, q = p.rx; q.x = p.hx = r.x; q.y = r.y; q.z = p.hz = r.z; q.yaw = pose(r).yaw; } }
});
const LOADS = { pole: 'pole', faggot: 'hod', hod: 'hod', barrow: 'barrow', umbrella: 'umbrella', bundle: 'bundle', armbasket: 'basket', cane: 'cane', wash: 'wash', rod: 'rod', lantern: 'lantern', stool: 'stool', oar: 'oar', pole2: 'oar' }, HEAVY = /^(pole|hod|barrow)$/;
function lifeTraits(a) { const D = LIFE.fig.ARCH[a.key], rig = D.R.id, c = D.carry ? LOADS[D.carry[0]] || '' : ''; return { life: true, a, rig, fem: rig === 'F', child: rig === 'K', elder: !!D.old || /^o/.test(D.head && D.head[1] || ''), load: HEAVY.test(c) ? c : '', carry: c, sc: a.sc, sit: /^sit/.test(a.key) }; }
function townOf(r) {
  let p = CACHE.get(r); if (p) return p; const n = XX.people && XX.people.list.find(n => n.town === r.id), base = { name: r.name, title: r.title || '', role: r.role || '', look0: r.look || '', sc: r.scale || 1 };
  if (r.ambient) { const a = LIFE && LIFE.up && LIFE.up.rec.get(r.id); if (!a) return null; const L = lifeTraits(a), still = !!r.boat || /^(wash|fish|sit|pole)$/.test(r.anim) || !!(R.poseFixed && R.poseFixed(a)); p = make('townUp', r, Object.assign(base, L, { fixed: still, sit: r.anim === 'sit', boat: !!r.boat, stay: /Seller$/.test(r.id), it: r })); }
  else p = make('town', r, Object.assign(base, { stay: true, it: r }));
  p.stay0 = p.stay; if (n && !p.title) p.title = n.title || ''; CACHE.set(r, p); return p;
}

// ---- 青州的人群 ----
const K0 = { k: 0 };
AD.life = {
  alive: p => !!QMG && p.a.X < 1e5, ready: p => LIFE.ready && p.a.lt > 0 && !p.a.wet,
  pos(p, q) { const a = p.a; q.x = a.X; q.y = a.Y; q.z = a.Z; q.yaw = a.W; }, take(p) { p.a.rx = p.rx; p.s0 = p.a.s; p.d0 = p.a.dir; },
  back(p) { const a = p.a; if (!a.P || a.lead) return false; a.s = p.s0; a.dir = p.d0; return AD.life.home(p, null); },      // 受驚時走到的那一段
  // 走在路上的人回到路上離自己最近、附近沒有妖物的一段，朝遠離妖物的方向繼續走；站著的人回原位
  home(p, near) {
    const a = p.a, O = QMG.O; p.newHome = false; if (a.boat) return true;
    if (!a.P) { p.hx = p.h0.x; p.hy = p.h0.y; p.hz = p.h0.z; p.hyaw = p.h0.yaw; return !near || !near(p.hx, p.hy, p.hz); }
    const at = s => { K0.k = a.k; const l = a.lead ? a.lead.dir : a.dir, q = LIFE.pathAt(a.P, s, K0), lat = a.lat + a.dl, u = q[0] + q[3] * lat, v = q[1] - q[2] * lat; AT.x = O.x - u; AT.z = v + O.z; AT.y = LIFE.hL(u, v) + O.y; AT.yaw = -atan2(q[2] * l, q[3] * l); };
    if (near && !a.lead) {
      let b = 1e9, bs = 0; for (let d = -60; d <= 60; d += 4) { at(a.s + d); if (AT.y < O.y - .2 || near(AT.x, AT.y, AT.z) || p.tx != null && hypot(AT.x - p.tx, AT.z - p.tz) < 17) continue; const q = hypot(AT.x - p.rx.x, AT.z - p.rx.z) + abs(d) * .1; if (q < b) { b = q; bs = d; } }
      if (b > 1e8) return false; if (p.tx != null) { at(a.s + bs + 4); const d1 = hypot(AT.x - p.tx, AT.z - p.tz); at(a.s + bs - 4); if (hypot(AT.x - p.tx, AT.z - p.tz) < 45) a.dir = d1 > hypot(AT.x - p.tx, AT.z - p.tz) ? 1 : -1; } a.s += bs; p.newHome = true;
    } else if (a.lead) { a.s = a.lead.s + a.ds * a.d0; p.newHome = true; }
    at(a.s); p.hx = AT.x; p.hy = AT.y; p.hz = AT.z; p.hyaw = AT.yaw; return true;
  },
  apply(p) { if (!p.boat) return; const a = p.a, b = a.boat, q = p.rx, c = Math.cos(b.wyaw), s = Math.sin(b.wyaw); q.x = p.hx = b.wx - a.ox * c + a.oz * s; q.z = p.hz = b.wz + a.ox * s + a.oz * c; q.y = b.wy + a.oy; q.yaw = p.hyaw = b.wyaw - a.oyaw; },
  give(p) { const a = p.a; a.rx = null; a.mv = 0; if (a.P || a.boat) return; a.x = QMG.O.x - p.h0.x; a.z = p.h0.z - QMG.O.z; a.set = 0; }
};
const AT = { x: 0, y: 0, z: 0, yaw: 0 };
const ROLE = { official: '官員', monk: '遊方僧', merchant: '行商', guard: '城門守卒' };
function lifeOf(a) {
  let p = CACHE.get(a); if (p) return p; const still = !!a.boat || !!(R.poseFixed && R.poseFixed(a));
  p = make('life', a, Object.assign(lifeTraits(a), { cls: a.key === 'guard' ? 'martial' : 'mortal', title: ROLE[a.key] || '', weapon: a.key === 'guard' ? 'spear' : '', fixed: still, boat: !!a.boat })); if (!a.P && !a.boat) p.h0 = { x: a.X, y: a.Y, z: a.Z, yaw: a.W };
  CACHE.set(a, p); if (a.lead) { if (LIFE.fig.ARCH[a.lead.key]) { p.ldr = lifeOf(a.lead); p.ldr.fol = p; } else p.chase = true; } return p;      // 牽著牲口的人（chase）：牲口照走，回來時追上去
}

// ---- 名單：主角附近的人（每半秒重抄一次，陣列重複使用） ----
const near = (x, y, z) => abs(x - P.x) < CFG.near && abs(z - P.z) < CFG.near && abs(y - P.y) < 40;
R.gather = L => {
  L.length = 0; const low = QMG && QMG.inLower(), F = ES.figures;
  for (let i = 0; i < F.length; i++) { const o = F[i]; if (figOk(o) && near(o.x, o.y, o.z)) put(L, figOf(o), o.x, o.y, o.z); }
  if (low) { if (LIFE && LIFE.ready && LIFE.pathAt) { const A = LIFE.A, AR = LIFE.fig.ARCH; for (let i = 0; i < A.length && L.length < 360; i++) { const a = A[i]; if (!a.fn && !a.show && a.lt > 0 && near(a.X, a.Y, a.Z) && AR[a.key]) put(L, lifeOf(a), a.X, a.Y, a.Z); } } return; }
  const b = FA(); if (b && b.crowd) for (const k in b.crowd) { const f = b.fig.get(b.crowd[k]); if (f && f.vis && near(f.x, f.y, f.z)) put(L, crowdOf(k, f), f.x, f.y, f.z); }
  const T = XX.town; if (T && T.ready && T.npcs && T.folkPose) for (const r of T.npcs) if (!r.hidden && r.id !== 'yunshang' && near(r.x, r.y, r.z)) { const p = townOf(r); if (p) put(L, p, r.x, r.y, r.z); }
};
function put(L, p, x, y, z) { if (p.st === 'idle') { p.x = x; p.y = y; p.z = z; } else { p.x = p.rx.x; p.y = p.rx.y; p.z = p.rx.z; } L.push(p); }
