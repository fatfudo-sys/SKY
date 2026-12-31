// 99-rz-n1-modi-core.js — 地底樓層（燈井，以及以後的大地城）的底座：用資料登記地城與樓層、兩個輪用的空中格位、整層的載入與卸載、地形、外面世界的休息、洞內光線。
//   API XX.modi：
//     dungeon(id, 資料) 一座地城    floor(地城, 層, 資料＋掛鉤) 一層；同一層可以在好幾個檔案裡補（資料合併，掛鉤累加）
//     load(地城, 層) → 分幀建好放進空著的格位    use(格) 換到這一格    free(格) 整層放掉    live 目前這一格（null = 人在地面）
//   流場與視線在 n3-path、走一趟的流程（進出、存點、難度、獎勵）在 n4-run、門與畫面在 n5-ui。介面說明見 docs/modules/modi.md
const XX = window.XX, K = XX && XX.qzKit, R = XX && XX.rsite; if (!K || !K.buildGroup || !R || !R.cave || !XX.solid || !XX.solid.removeSet) return;
const P = S.player, SOL = XX.solid, hyp = Math.hypot, err = (w, e) => XX.logErr && XX.logErr('modi:' + w, e);
const CX = 430, CZ = 215, Y0 = 300, RAD = 58;                         // 格位中心 (430, 300, ±215)；y 300 上下都沒有別的東西：秘境與塔在 y 150，山頭最高 200 出頭

const MD = XX.modi = {
  live: null, hide: true, R: RAD, Y: Y0,
  // light：燈烘在石頭上的顏色（紅不要超過 1.19：再高會走城寨窗光的黃綠分支）；樓層可用 lampLight 換
  light: [1.16, .30, .13],
  slots: [0, 1].map(i => ({ i, x: CX, y: Y0, z: i ? -CZ : CZ, grp: 'md' + i, fl: null, ready: false })),
  duns: Object.create(null), stat: { loads: 0, ms: 0, max: 0 }
};

// ================= 登記 =================
// 掛鉤：build 蓋東西（整層載入時一次）、enter 進到這層、leave、tick(dt, run)、draw / drawFx / shadow 自己畫的東西、wake(組) 一組醒了、clear(組) 一組清空、
//       wave(組, 第幾波)、spawn(e, 組) 每隻敵人生出來、bossUp(e)、bossDown(e)、rest(燈)、fall(run, 原因)、unload。同一個掛鉤可以有好幾個，照登記的先後叫
const HOOKS = MD.HOOKS = ['build', 'enter', 'leave', 'tick', 'draw', 'drawFx', 'shadow', 'wake', 'clear', 'wave', 'spawn', 'bossUp', 'bossDown', 'rest', 'fall', 'unload'];
MD.dungeon = (id, d) => { const D = MD.duns[id] || (MD.duns[id] = { id, floors: [], name: id }); if (d) { if (d.save && D.save) d = Object.assign({}, d); Object.assign(D, d); } return D; };
MD.floor = (dun, f, part) => {
  const D = MD.dungeon(dun); let F = D.floors[f]; if (!F) { F = D.floors[f] = { dun: D, f, name: '第' + f + '層', H: {}, groups: [], doors: [], lamps: [], marks: {} }; for (const h of HOOKS) F.H[h] = []; }
  if (part) for (const k in part) { const v = part[k]; if (HOOKS.includes(k)) F.H[k].push(v); else if (k === 'groups' || k === 'doors' || k === 'lamps' || k === 'fires') for (const g of v) { const i = (F[k] = F[k] || []).findIndex(q => q.id === g.id); if (i >= 0) F[k][i] = Object.assign({}, F[k][i], g); else F[k].push(g); } else if (k === 'warm') F.warm = [...new Set([...(F.warm || []), ...v])]; else if (k === 'marks' || k === 'mood' || k === 'shell') F[k] = Object.assign({}, F[k], v); else F[k] = v; }      // 同一個 id 的組、門、燈：後寫的欄位蓋掉先寫的
  return F;
};
MD.has = (dun, f) => { const D = MD.duns[dun], F = D && D.floors[f]; return !!(F && F.halls); };
MD.run_ = (F, hook, ...a) => { let r; if (F) for (const fn of F.H[hook]) try { const v = fn(...a); if (v !== undefined) r = v; } catch (e) { fn.bad = (fn.bad | 0) + 1; err(F.dun.id + F.f + '.' + hook, e); if (fn.bad > 2) F.H[hook] = F.H[hook].filter(q => q !== fn); } return r; };      // 連錯三次就不再叫它

// ================= 一層的地形：R.cave 的定義搬到格位上 =================
const caveOf = (F, s) => { const C = R.cave({ rough: F.rough == null ? 0 : F.rough, blend: F.blend,
  halls: F.halls.map(a => Object.assign({}, a, { x: a.x + s.x, z: a.z + s.z, h: a.h + s.y })), ways: (F.ways || []).map(a => Object.assign({}, a, { p: a.p.map(q => [q[0] + s.x, q[1] + s.z, q[2] + s.y]) })),
  floor: F.floor && ((x, z, h) => F.floor(x - s.x, z - s.z, h - s.y) + s.y) });
  // area = { at(x, z) → [d 離邊距離（裡面為負）, h 地高], box: [x0, z0, x1, z1] }：形狀不是圓廳與通道的樓層（城牆、直階、方校場）自己說哪裡走得、多高；halls 仍要寫（組、小地圖用）
  if (F.area) { const at = C.at, A = F.area, B = A.box; C.at = (x, z) => { const q = at(x, z), a = A.at(x - s.x, z - s.z); q.d = a[0]; q.h = a[1] + s.y; return q; }; C.x0 = B[0] + s.x; C.z0 = B[1] + s.z; C.x1 = B[2] + s.x; C.z1 = B[3] + s.z; C.inside = (x, z, m) => C.at(x, z).d < -(m || 0); }
  if (F.hole) { const at = C.at; C.at = (x, z) => { const q = at(x, z), h = F.hole(x - s.x, z - s.z); q.hc = q.h; if (h != null) q.h = h + s.y; return q; }; } return C; };      // hole(x, z) → 洞底的高（或 null）：地上開洞，頂照原來的高
MD.slotAt = (x, z) => x > CX - RAD - 6 && x < CX + RAD + 6 ? z > CZ - RAD - 6 && z < CZ + RAD + 6 ? MD.slots[0] : z < -CZ + RAD + 6 && z > -CZ - RAD - 6 ? MD.slots[1] : null : null;
MD.owns = (x, z) => !!MD.live && MD.slotAt(x, z) === MD.live;
MD.eyeIn = e => { const s = MD.live; return !!s && Math.abs(e[0] - s.x) < RAD + 30 && Math.abs(e[2] - s.z) < RAD + 30 && Math.abs(e[1] - s.y) < 90; };
MD.toWorld = (x, z) => [x + MD.live.x, z + MD.live.z]; MD.toLocal = (x, z) => [x - MD.live.x, z - MD.live.z];
MD.ground = (x, z) => MD.live.cv.at(x, z).h;                          // 世界座標；只有地形（箱子、臺子上面用 XX.solid.heroGround）
if (typeof hAt === 'function') { const h0 = hAt, h1 = function (x, z) { const s = MD.live; if (s && x > CX - RAD - 6 && x < CX + RAD + 6 && Math.abs(z - s.z) < RAD + 6) { const q = s.cv.at(x, z); return q.d < 2.5 ? q.h : s.y - 60; } return h0(x, z); }; for (const k in h0) h1[k] = h0[k]; h1.modi = true; hAt = h1; }   // eslint-disable-line no-global-assign -- 只有人在地底時才換掉

if (typeof rbUpdate === 'function') { const u0 = rbUpdate; rbUpdate = function () { if (!MD.live) return u0.apply(this, arguments); }; }      // eslint-disable-line no-global-assign -- 草地上的兔子不跟著人搬到地底

// ================= 建造時給掛鉤用的把手 =================
// o = { F 這一層, run, x, y, z 格位中心, add(件), at(x, z, yaw, fn, 選項), lamp(燈), mover(機關), block(x, z, r 或 [寬, 深, yaw]), h(x, z) 地高（相對 y）, inside(x, z, 離壁), rng(種子) }
// 座標都以這一層的中心為原點、y = 0 為基準；fn(b, lod)：0 近、1 中、2 遠（影子也用它）、3 碰撞
function handle(s) {
  const F = s.fl, o = { F, slot: s, x: s.x, y: s.y, z: s.z, cv: s.cv, K, M: K.M };
  o.h = (x, z) => s.cv.at(x + s.x, z + s.z).h - s.y; o.inside = (x, z, m) => s.cv.inside(x + s.x, z + s.z, m || 0); o.d = (x, z) => s.cv.at(x + s.x, z + s.z).d;
  const near = (x, z, r) => { const a = []; for (const l of s.lamps) if (!l.nb && hyp(l.x - x, l.z - z) < l.R * 2.6 + r) a.push(l.x, l.y, l.z, l.R * 1.2, (l.k || 1) * (l.b == null ? .85 : l.b)); return a.length ? a : null; };
  const lit = (it, x, z) => { const r = it.r || 6; let L; return () => L === undefined ? L = near(x, z, r) : L; };                   // 燈光烘在頂點：低畫質沒有光池也看得到
  o.add = it => { const x = it.x + s.x, z = it.z + s.z, L = lit(it, x, z), fn = it.fn; return K.add(Object.assign({ k: 'modi' }, it, { x, z, fn(b, lod) { b.push(s.x, s.y, s.z, 0); b.lt = it.dark || lod === 3 ? null : L(); fn(b, lod); b.pop(); b.lt = null; } })); };
  o.at = (x, z, yaw, fn, q) => { const y = q && q.y != null ? q.y : o.h(x, z), X = x + s.x, Z = z + s.z, L = lit(q || {}, X, Z); return K.add(Object.assign({ k: 'modi' }, q, { x: X, z: Z, y: undefined, fn(b, lod) { b.push(X, s.y + y, Z, yaw || 0); b.lt = q && q.dark || lod === 3 ? null : L(); fn(b, lod); b.pop(); b.lt = null; } })); };
  // 燈：{ x, y, z, R 光照半徑, k 強度, h 光暈半徑, c 色, id, b 烘進石頭的份量（預設 .85，0 = 不烘） }；up：y 從地面算起
  o.lamp = l => { const q = Object.assign({ R: 7, k: 1, h: .24, c: [1, .30, .12], ck: 0 }, l, { x: l.x + s.x, y: (l.up ? o.h(l.x, l.z) : 0) + l.y + s.y, z: l.z + s.z }); s.lamps.push(q); if (l.b === 0) q.nb = true; return K.lamp(q); };
  o.mover = m => { const q = R.mover(Object.assign({}, m, { x: m.x + s.x, y: (m.up ? o.h(m.x, m.z) : 0) + m.y + s.y, z: m.z + s.z, grp: s.grp })); s.movers.push(q); return q; };
  o.block = (x, z, r) => s.blocks.push([x + s.x, z + s.z, r]);        // 敵人不走進這裡（碰撞級已經擋得住的不必寫）
  o.rng = n => K.parts && K.parts.rng ? K.parts.rng(n) : (() => { let a = n * 1e6 | 0; return () => { a = Math.imul(a ^ a >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; return ((a ^ a >>> 13) >>> 0) / 4294967296; }; })();
  return o;
}

// ================= 載入與卸載 =================
// load 回傳格位；s.job 是還沒做完的部分，由 pump() 在時間預算內推。step(秒預算) 也可以自己叫（黑幕後面一次做完）
MD.slotFor = (dun, f) => MD.slots.find(s => s.fl && s.fl.dun.id === dun && s.fl.f === f) || null;
MD.load = function (dun, f) {
  const had = MD.slotFor(dun, f); if (had) return had; if (!MD.has(dun, f) || !K.on) return null;
  const s = MD.slots.find(q => !q.fl && q !== MD.live) || MD.slots.find(q => q !== MD.live); if (!s) return null; if (s.fl) MD.free(s);
  Object.assign(s, { fl: MD.floor(dun, f), ready: false, lamps: [], movers: [], blocks: [], set: null, grid: null, why: '', t0: performance.now(), cpu: 0 }); s.cv = caveOf(s.fl, s); s.job = build(s); return s;
};
function* build(s) {
  const o = s.o = handle(s); let L = null;
  K.lampGroup(s.grp, () => { L = K.collect(s.grp, () => { if (MD.shell && s.fl.shell && s.fl.shell.kind) MD.shell[s.fl.shell.kind](o, s.fl.shell); MD.run_(s.fl, 'build', o); }); }); K.lampOn(s.grp, false); yield;
  const G = yield* K.buildGroup(s.grp, L), D = yield* K.soupOf(G.col); G.col = null; s.mesh = G; if (D.length) s.set = yield* SOL.addSoupG(D, 6, null, 'modi:' + s.i, true);
  if (MD.fires) yield* MD.fires.build(s); if (MD.path) s.grid = yield* MD.path.build(s); s.ready = true;
}
MD.pump = function (ms) {      // 回傳還有沒有沒做完的
  const t0 = performance.now(); let left = false;
  for (const s of MD.slots) { if (!s.job) continue; let t = performance.now();
    try { while (s.job) { const r = s.job.next(), n = performance.now(); MD.stat.max = Math.max(MD.stat.max, n - t); s.cpu += n - t; t = n; if (r.done) { s.job = null; MD.stat.loads++; MD.stat.ms = Math.round(s.cpu); MD.stat.wall = Math.round(n - s.t0); } else if (n - t0 > ms) break; } }
    catch (e) { err('build', e); s.why = String(e && e.message || e); s.job = null; s.ready = false; }
    if (s.job) left = true; if (performance.now() - t0 > ms) break; }
  return left;
};
MD.free = function (s) {
  if (!s || !s.fl) return false; if (MD.live === s) MD.use(null); MD.run_(s.fl, 'unload', s); s.job = null;
  K.freeGroup(s.grp); K.dropLamps(s.grp); if (s.set) SOL.removeSet(s.set); for (const m of s.movers) R.moverOff(m);
  Object.assign(s, { fl: null, ready: false, set: null, mesh: null, grid: null, cv: null, o: null, lamps: [], movers: [], blocks: [] }); return true;
};
const hideOf = F => F.hide !== undefined ? !!F.hide : F.dun.hide !== undefined ? !!F.dun.hide : MD.hide;      // 外面的世界要不要收起來：樓層、地城、總開關，先寫的先算
// 換到這一格（null = 回地面）。只換「現在在哪一層」；人由 n4-run 搬
MD.use = function (s) {
  if (s === MD.live) return; const a = MD.live; if (a) { MD.run_(a.fl, 'leave', a); K.lampOn(a.grp, false); }
  MD.live = s && s.ready ? s : null; XX.hideOut = !!MD.live && hideOf(MD.live.fl); K.light = MD.live ? MD.live.fl.lampLight || MD.light : null; XX.outGate = MD.live ? gate : null;
  if (MD.live) { K.lampOn(s.grp, true); const F = s.fl; MD.zone = { id: 'modi_' + F.dun.id + F.f, name: F.dun.name + '・' + F.name, kind: 'modi', interior: true, sub: F.line || F.sub || F.dun.name, x: s.x, z: s.z, r: RAD, safe: false, lv: null }; } else MD.zone = null;
  if (typeof SM !== 'undefined') SM.dirty = true;
};
// 別的系統要知道「主角現在不在外面的世界」：回傳在哪一種地方，空字串 = 在外面。單人的空間以後都在這裡加一行，不必每個模組各問一次
XX.away = () => { try { return MD.busy && MD.busy() ? 'modi' : XX.tower && XX.tower.busy && XX.tower.busy() ? 'tower' : XX.mijing && XX.mijing.busy && XX.mijing.busy() ? 'mijing' : XX.interior && XX.interior.active ? 'interior' : ''; } catch (e) { return ''; } };
MD.name = () => MD.live ? MD.live.fl.dun.name : '';
MD.within = t => !!(t && isFinite(t.x) && MD.owns(t.x, t.z) && !(t.y < Y0 - 60));
// 目前的量（測試用）：十進十出之後要回到原值
MD.counts = () => ({ sets: SOL.sets().length, tris: SOL.stats.tris, bodies: SOL.stats.bodies, lamps: K.lamps.length, cells: K.cellList.length, items: K.items.length, l2: Math.round(K.stats.l2), col: Math.round(K.stats.col), mb: +K.stats.mb.toFixed(2), movers: R.movers.length, groups: K.groups.size, foes: XX.enemies.length, inter: XX.playerFx && XX.playerFx.interactables ? XX.playerFx.interactables.length : 0 });

// ================= 看得見什麼 =================
for (const s of MD.slots) K.gate[s.grp] = () => MD.live === s;
{ const n0 = K.nearSpace; K.nearSpace = e => MD.eyeIn(e) || n0(e); const s0 = K.sealed; K.sealed = e => MD.eyeIn(e) || (s0 ? s0(e) : false); }
XX.world.unsafe.push({ x: CX, z: CZ, r: RAD + 6, on: () => !!MD.live }, { x: CX, z: -CZ, r: RAD + 6, on: () => !!MD.live });

// 外面的世界休息：引擎那一半看 XX.hideOut（地形、草木、水、天）；模組登記的畫圖只留名單上的，每幀的工作停掉名單上的。
// 以後的模組要在地底也畫：fn.modi = true，或 MD.keep(名字)
const DRAW = MD.draws = new Set(['enemiesDraw', 'enemiesShadow', 'enemiesGhosts', 'route:fig', 'route:figShadow', 'playerFx', 'combatFx', 'combatMotes', 'qzbuild:space', 'qzbuild:spaceSh', 'qz:pools', 'qz:halos', 'rsite:movers', 'rsite:moversSh']);
const REST = MD.rests = new Set(['waterFish', 'worldGatherEcoTick', 'worldGatherWildlife', 'qingming:tick', 'qzBeastsTick', 'qzCityTick', 'qzRemnantTick', 'ziyunFootTick', 'worldBossTick', 'peopleTick', 'worldRescue', 'worldFaceGuard', 'fdCub', 'ch2WorldTick', 'cliffPush', 'cliffCam', 'town:folkTick', 'qzLife:build', 'upfolk:tick', 'mijingTick']);
MD.keep = (n, on) => { if (on === false) { DRAW.delete(n); REST.add(n); } else { DRAW.add(n); REST.delete(n); } };
const LISTS = { draw: 1, drawOcc: 1, drawFx: 1, drawFxLate: 1, drawShadow: 1 };
function gate(list, fn) { const l = fn.label || fn.name; if (LISTS[list]) return fn.modi === true || DRAW.has(l) || /^(mob|vfx|xv|gpuFx|post|hero)/.test(l); return list !== 'tick' && list !== 'lateTick' || !REST.has(l); }

// ================= 光 =================
// 樓層的 mood = { amb, sun, dir, hor, fog, dark }（同 R.mood）；以後要隨狀況變：F.moodAt(eye) → 部分欄位
{ const now = { amb: [.20, .17, .20], sun: [0, 0, 0], hor: [.05, .02, .025], fog: .5, dark: 1 }, get = k => { const F = MD.live && MD.live.fl, a = F && F.moodNow, m = F && F.mood; return a && a[k] !== undefined ? a[k] : m && m[k] !== undefined ? m[k] : now[k]; };
  const md = { k: e => MD.eyeIn(e) ? 1 : 0 }; for (const k of ['amb', 'sun', 'dir', 'hor', 'fog', 'dark']) Object.defineProperty(md, k, { get: () => get(k) }); R.mood(md);
  // 地面上是中午還是半夜，底下都一樣：霧色、日夜的調色固定（mood.mist 可換霧色）
  const DOWN = [0, -.6, .8], L0 = window.XX_light; window.XX_light = function modiLight(l) { if (typeof L0 === 'function') L0(l); const e = S.cam && S.cam.pos; if (!e || !MD.eyeIn(e)) return; const h = get('hor'); l.mist = get('mist') || [h[0] * 1.7 + .02, h[1] * 1.7 + .02, h[2] * 1.7 + .02]; l.night = 1; l.moonUp = 0; l.morn = 0; l.keySun = false; l.sunDir = DOWN; if (l.disk) l.disk = [0, 0, 0]; const A = XX.atmo; if (A) { A.night = 1; A.lamp = 1; } }; }

// ================= 每幀 =================
const passes = (list, hook, label) => { const f = c => { const s = MD.live; if (s && s.fl.H[hook].length) MD.run_(s.fl, hook, c, s); }; f.label = label; f.modi = true; if (XX[list]) XX[list].push(f); };
XX.onReady(() => { passes('draw', 'draw', 'modi:draw'); passes('drawFx', 'drawFx', 'modi:drawFx'); passes('drawShadow', 'shadow', 'modi:shadow'); }, 'modi:passes');
