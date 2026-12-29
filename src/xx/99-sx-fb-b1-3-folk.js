// 99-sx-fb-b1-3-folk.js — 〈汴河水寨・冬衣〉裡的人與東西：貨倉前被綁的船工與暈船的帳房、撐篙的老槳頭、岸邊垂釣的滄溟散人、貨船上的八包冬衣。
//   人用青州的人群（XX.qzLife：有臉、有衣、各自一個樣子），坐著的底下有矮凳。綁著／解開看 SZ.bag().crew（裡面記 id），規矩那一份只要記帳，樣子這裡自己換。
//   貨船上的包：XX.shuizhai.deco.bale(id, 有沒有)（id = SZ.bales 的 'k0'…'k7'），打落水時收起、撈回來再放上。
const XX = window.XX, MD = XX && XX.modi, FB = XX && XX.fuben, NS = FB && FB.shui, A = NS && NS.art; if (!MD || !MD.floor || !A) return;
const PI = Math.PI, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, WY = -1.2, err = (w, e) => XX.logErr && XX.logErr('shui:folk.' + w, e);
const CREW = ['boatman', 'labour', 'farmer', 'clerk', 'labour', 'farmer'];      // 第四個穿長衫的是帳房
const ROPE_Y = .80;
const F = NS.folk = { people: [], crew: [], off: new Set() };
const still = () => {};
function person(s, key, x, y, z, yaw, o) {
  const L = XX.qzLife; if (!L || !L.person || !L.fig || !L.fig.ARCH[key]) return null;
  try { const a = L.person(key, { fn: still, X: s.x + x, Y: s.y + y, Z: s.z + z, W: yaw, fk: 1 }, Object.assign({ list: F.people }, o)); a.lt = 0; return a; } catch (e) { err(key, e); return null; }
}
const freed = () => { const SZ = XX.shuizhai, b = SZ && SZ.bag && SZ.bag(), won = MD.run && MD.run.won; return id => won || !!(b && b.crew.includes(id)); };

function people(run) {
  const s = run.s, SZ = XX.shuizhai, L = XX.qzLife; F.people.length = 0; F.crew = []; if (!L || !SZ) return;
  // 老槳頭：站在回去的那條舢板上
  const ex = run.F.exit; if (ex) person(s, 'punter', ex.x + 1.9, WY + .12, ex.z - 1.6, -.5 + PI, {});
  if (run.F.f === 1) { const d = hyp(-.45, 1), dx = -.45 / d, dz = 1 / d; person(s, 'elder', 8.6 - dx * .8, WY + .12, -51 - dz * .8, Math.atan2(dx, dz), { stand: 'sit' }); }      // 滄溟散人
  for (const [i, c] of (SZ.crew[run.F.f] || []).entries()) { const key = CREW[i % CREW.length]; F.crew.push({ c, sit: person(s, key, c.x, 0, c.z, c.yaw, { stand: 'sit' }), up: person(s, key, c.x + sin(c.yaw) * .35, 0, c.z + cos(c.yaw) * .35, c.yaw, {}) }); }
  L.deep = F.people; for (const k of ['qzLife:build', 'qzLife:draw', 'qzLife:shadow']) MD.keep(k); sync();
}
// 繩子與貨船上的包：各是一件整批重建的機關
function remake(slot, name, state, build, at) {
  const R = XX.rsite; if (!R || !slot.o) return; const have = F[name]; if (have && have.state === state && have.slot === slot && slot.movers.includes(have.m)) return;
  if (have && have.m) { const i = have.slot.movers.indexOf(have.m); if (i >= 0) have.slot.movers.splice(i, 1); R.moverOff(have.m); }
  F[name] = state === '' ? null : { state, slot, m: slot.o.mover(Object.assign({ solid: false, far: 75, r: 10, build }, at)) };
}
function sync() {
  const run = MD.run, SZ = XX.shuizhai; if (!run || !SZ || run.F.dun.id !== 'shuizhai') return; const s = run.s, free = freed(); let key = '';
  for (const q of F.crew) { const u = free(q.c.id); if (q.sit) q.sit.fk = u ? 0 : 1; if (q.up) q.up.fk = u ? 1 : 0; key += u ? '' : q.c.id + ';'; }
  remake(s, 'ropes', key, b => { const M = XX.qzKit.M; for (const q of F.crew) { if (free(q.c.id)) continue; b.push(q.c.x - 33, 0, q.c.z + 2, q.c.yaw); b.mat(M.CLOTH, [.66, .52, .30], 1).aux(0);
    for (let i = 0; i < 3; i++) b.lathe(0, ROPE_Y + i * .07, -.02, [[.185, 0], [.215, .022], [.185, .044]], 12, 1, .8);
    A.rope(b, 0, [0, ROPE_Y + .08, -.19], [.05, .02, -.55], .04, .025); A.coil(b, 1, .1, 0, -.62, .17); b.pop(); } }, { x: 33, y: 0, z: -2 });
  const sh = SZ.ship && SZ.ship[run.F.f]; if (sh) { const ids = (SZ.bales[run.F.f] || []).map(q => q.id), k = ids.filter(id => !F.off.has(id)).join(',');
    remake(s, 'bales', k, b => { ids.forEach((id, i) => { if (F.off.has(id)) return; const d = A.DECK[i % A.DECK.length]; b.push(d[0], A.DY, d[1], (i * 37 % 10 - 5) * .06); A.bale(b, 0, .98 + (i % 3) * .06, (i * 53 % 10) / 10); b.pop(); }); A.shoes(b, 0, -5.8, A.DY + .01, -.75, .5); for (const [dx, dz, yaw, c] of [[-2.9, -1.55, -.3, null], [-.2, -1.6, .8, [.2, .3, .55]], [2.0, -1.5, -.9, null]]) { b.push(dx, A.DY + .01, dz, 0); A.shoes(b, 0, 0, 0, 0, yaw, c); b.pop(); } }, { x: sh.x, y: WY, z: sh.z }); }
}

XX.onReady(function szFolk() {
  const SZ = XX.shuizhai; if (!SZ || !MD.duns.shuizhai) return;
  SZ.deco = { bale(id, on) { if (on) F.off.delete(id); else F.off.add(id); sync(); }, sync, people: F.people };
  SZ.crewDrawn = true;      // 船工由這裡畫（有繩、有矮凳），規矩那一份只記帳
  let slow = 0;
  const stools = o => { for (const c of SZ.crew[o.F.f] || []) o.at(c.x, c.z, c.yaw, (b, lod) => { if (lod === 3) return; A.stool(b, lod, 0, 0, -.04); }, { y: 0, r: 1.5 }); };
  for (const f of [1, 2]) MD.floor('shuizhai', f, {
    build: stools,
    enter(run) { F.off.clear(); F.ropes = F.bales = null; people(run); },
    tick(dt) { const L = XX.qzLife; if (L && F.people.length && L.deep !== F.people) L.deep = F.people; if ((slow -= dt) <= 0) { slow = .3; sync(); } },
    leave() { const L = XX.qzLife; if (L && L.deep === F.people) L.deep = null; F.people.length = 0; F.crew = []; F.ropes = F.bales = null; }
  });
}, 'shuizhai:folk');
