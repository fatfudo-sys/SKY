// 99-rv-auto-1-rules.js — 田傀儡（一）：規則。傀儡台一級兩具、每具管 8 塊（二級四具、各 10 塊），照田的老作物收了再種。
//   收成直接進庫房（星等照留），種子先扣庫房、再扣行囊；庫房放不下整塊的收成就先不收，熟的在地裡等著，不會丟。
//   傀儡代收修為一半。人不在家時照樣做；離線（或一大段沒在跑）最多接著做 ROUNDS 輪，照先後次序補算。
//   管哪些田：離傀儡台最近的「份額」塊，玩家可以把某一塊改成「自己來」。玩家自己收的那塊，等一會兒（或離開家）才接著種。
//   XX.home.puppet：n()、per、fields()、job(w, x, z, 避開)、run(w, 工作)、setAuto(田, 開)、setNext(田, 作物)、restock()、data()、status()、NAMES
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, F = XX && XX.farm; if (!H || !F || !H.facility || !H.panel) return;
const TL = () => XX.townLife, say = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } }, hyp = Math.hypot, isO = v => !!v && typeof v === 'object' && !Array.isArray(v);
if (Array.isArray(XX.EVENTS)) XX.EVENTS.push('puppetChange', 'canalChange');
const PER = [0, 8, 10], NUM = [0, 2, 4], ROUNDS = 4, GRACE = 60, GAP = 90, ACT = 16;      // ACT：補算時一件農事（走過去、收、翻土、下種）算幾秒
H.facility('puppet', { item: 'puppet_home' });
H.item('puppet_home', { name: '傀儡台', k: 'fc_puppet', cat: 'fac', sz: 0, style: 'farm', cost: {}, el: '金', fac: 'puppet', one: 1, text: '兩具田傀儡歇腳、上油、充靈氣的地方。離它最近的田歸牠們照看' });

const PU = H.puppet = { PER, NUM, ROUNDS, NAMES: ['阿榫', '阿鉚', '阿楔', '阿錘'], KIND: ['木傀儡', '鐵傀儡', '木傀儡', '鐵傀儡'] };
const data = PU.data = () => { const d = H.data('puppet'); for (const k of ['off', 'last', 'sum']) if (!isO(d[k])) d[k] = {}; if (!Array.isArray(d.log)) d.log = []; return d; };
const seat = PU.seat = () => { for (const q of H.state().objs || []) if (q[1] === 'puppet_home') return { x: q[2] / 4, z: q[3] / 4, r: q[4] | 0 }; return null; };      // 收在庫房裡就都歇著
// 地階橫道旁、左右兩區田之間（docs/modules/home-earth.md）；放不下再照一般的找法
{ const WISH = { di: [12.5, 17.5], tian: [16, 34.25] }, f = H.facSpot; if (f) H.facSpot = function (id) { const w = id === 'puppet' && WISH[H.state().tier]; if (w && H.isHome()) for (const [a, b] of [[0, 0], [-.5, 0], [.5, 0], [0, -.5], [0, .5]]) { const c = IN.canPlace('fc_puppet', w[0] + a, w[1] + b, 0, {}); if (c.ok && IN.allReach({ k: 'fc_puppet', x: c.x, z: c.z, r: 0 })) return { x: c.x, z: c.z, r: 0 }; } return f.apply(this, arguments); }; }
PU.lv = () => Math.min(NUM.length - 1, H.level('puppet'));
PU.n = () => seat() ? NUM[PU.lv()] : 0;
PU.cap = () => PU.n() * PER[PU.lv()];

// ---- 誰管哪一塊：離台子最近的那些，再順著院子的長邊分成幾份 -----------------------------------------------------------------------------------
let CA = [], ck = ''; const MAP = new Map();
PU.fields = function () {
  const t = seat(), n = PU.n(), d = data(), L = F.plots; let k = n + '|' + (t ? t.x + ',' + t.z : ''); for (let i = F.OUT_N; i < L.length; i++) k += '|' + L[i].uid + ',' + L[i].x + ',' + L[i].z + (d.off[L[i].uid] ? '-' : '');
  if (k === ck) return CA; ck = k; CA = []; MAP.clear(); if (!n) return CA; const A = L.filter(p => p.home && !d.off[p.uid]).sort((a, b) => hyp(a.x - t.x, a.z - t.z) - hyp(b.x - t.x, b.z - t.z) || a.uid - b.uid).slice(0, PU.cap()); if (!A.length) return CA;
  const s = a => { const m = A.reduce((v, p) => v + p[a], 0) / A.length; return A.reduce((v, p) => v + (p[a] - m) ** 2, 0); }, ax = s('x') >= s('z') ? 'x' : 'z', bx = ax === 'x' ? 'z' : 'x'; A.sort((a, b) => a[ax] - b[ax] || a[bx] - b[bx]);
  const per = Math.min(PER[PU.lv()], Math.ceil(A.length / n)); A.forEach((p, i) => { const m = { p, w: Math.min(n - 1, i / per | 0) }; CA.push(m); MAP.set(p.uid, m); }); return CA;
};
PU.of = uid => { PU.fields(); return MAP.get(uid) || null; };
const grace = new Map();      // 玩家剛收過的田：先留給玩家自己種
const seedN = PU.seedN = c => (H.store.count(c.seed, 1) | 0) + (TL() ? TL().has(c.seed) | 0 : 0);
// 存量目標（傀儡台二級）：「靈芝保持 30」。庫房裡的加上田裡正在長的還不夠，空田就先種它；夠了，各田照種自己的老作物
PU.GOALS = 6; PU.goalOk = () => PU.lv() >= 2; const goals = PU.goals = () => { const d = data(); if (!isO(d.goal)) d.goal = {}; return d.goal; };
PU.setGoal = (id, n) => { const g = goals(); n = Math.max(0, Math.min(200, n | 0)); if (!n) delete g[id]; else if (g[id] || Object.keys(g).length < PU.GOALS) g[id] = n; else return false; H.save(true); XX.emit('puppetChange'); return true; };
PU.stock = id => { const c = F.crops[id]; if (!c) return 0; let n = H.store.count(id, 1) | 0; for (const p of F.plots) { const st = p.home && F.cropOf(p); if (st && st.crop === id) n += (c.qty[0] + c.qty[1]) / 2; } return n; };
function goalFor(p) { if (!PU.goalOk()) return null; const g = goals(); let B = null, b = 1; for (const id in g) { const c = F.crops[id]; if (!c || c.tier > p.tier || !canSeed(c)) continue; const k = PU.stock(id) / g[id]; if (k < b - 1e-6) { b = k; B = c; } } return B; }
const usual = PU.usual = p => { const c = F.crops[data().last[p.uid]]; return c && c.tier <= p.tier ? c : null; }, want = PU.want = p => goalFor(p) || usual(p);
const roomFor = c => H.store.cap() - H.store.used() >= F.mostOf(c) + 1;
const keep = (p, st) => { const d = data(); if (d.last[p.uid] && PU.goalOk() && goals()[st.crop] && d.last[p.uid] !== st.crop) return; d.last[p.uid] = st.crop; };      // 為了目標種的，不改這塊田的老作物
function takeSeed(c) {
  if (H.store.count(c.seed, 1) > 0) return !!H.store.takeV(c.seed, 1); const T = TL(); if (T && T.has(c.seed) > 0) return !!T.takeV(c.seed, 1);
  if (data().buy && T && T.coins() >= c.seedCost) { T.addCoins(-c.seedCost, 'seed_buy'); data().paid = (data().paid | 0) + c.seedCost; return true; } return false;
}
const canSeed = c => seedN(c) > 0 || data().buy && TL() && TL().coins() >= c.seedCost;
function give(id, n, v) { const k = v == null ? '0' : XX.vr.keyOf(v), a = H.store.add(id, n, 1, k !== '0' && (!XX.vr.allow || XX.vr.allow(id, k)) ? { [k]: n } : undefined); if (a < n) TL().give(id, n - a, v); }

// ---- 下一件事：就近，熟的先收，空的接著種，乾的澆水 -----------------------------------------------------------------------------------------------
const RANK = { sow: 0, reap: 0, water: 1.2 };
function taskOf(p) {
  const st = F.cropOf(p); if (st) { keep(p, st); if (F.isRipe(p)) return roomFor(F.crops[st.crop]) ? 'reap' : ''; return st.watered ? '' : 'water'; }
  const g = grace.get(p.uid); if (g != null) { if (XX.time - g < GRACE && H.isHome()) return ''; grace.delete(p.uid); } const c = want(p); return c && canSeed(c) ? 'sow' : '';
}
PU.task = taskOf;
PU.job = function (w, x, z, busy) { let B = null, b = 1e9; for (const m of PU.fields()) { if (m.w !== w || busy && busy(m.p.uid)) continue; const k = taskOf(m.p); if (!k) continue; const s = hyp(m.p.x - x, m.p.z - z) + RANK[k] * 6; if (s < b) { b = s; B = { p: m.p, k }; } } return B; };
// 真的動手（畫面演到那一下時叫）。q：安靜
PU.run = function (w, j, q) {
  const p = j.p, st = F.cropOf(p), d = data(), o = { puppet: w + 1, quiet: !!q };
  if (j.k === 'reap') { if (!st || !F.isRipe(p) || !roomFor(F.crops[st.crop])) return null; keep(p, st); const r = F.reap(p, { puppet: w + 1, quiet: !!q, give }); d.sum[r.cropId] = (d.sum[r.cropId] | 0) + r.qty; d.plots = (d.plots | 0) + 1; d.xp = (d.xp | 0) + r.xp; tally(r); H.save(); return r; }
  if (j.k === 'sow') { const c = want(p); if (st || !c || !takeSeed(c)) return null; return F.sowFor(p, c.id, Object.assign(o, j.at ? { at: j.at } : null)) ? c : null; }
  if (j.k === 'water') { if (!st || st.watered) return null; F.advance(p, st, F.now()); st.watered = true; H.save(); if (!q) { F.changed(); XX.emit('farmWater', { plotId: p.id, auto: 1, puppet: w + 1 }); } return st; } return null;
};
// 簿子：一個遊戲日一行，留最近十四行
function tally(r) { const d = data(), n = XX.day ? XX.day.n | 0 : 0; let e = d.log[0]; if (!e || e.d !== n) { d.log.unshift(e = { d: n, n: 0, c: {} }); if (d.log.length > 14) d.log.length = 14; } e.n++; e.c[r.cropId] = (e.c[r.cropId] | 0) + r.qty; }

// ---- 人不在家、離線 ----------------------------------------------------------------------------------------------------------------------------------
let lastT = 0, bud = 0, wi = 0;
function catchUp(t0, t) {
  const d = data(), M = PU.fields().map(m => ({ p: m.p, w: m.w, n: 0, at: 1e18 })), busy = []; if (!M.length) return 0; let done = 0;
  for (const m of M) { const st = F.cropOf(m.p); if (st) { keep(m.p, st); const l = F.advance(m.p, st, t); if (F.isRipe(m.p)) m.at = Math.max(t0, t - l * 1000); } else if (want(m.p)) m.at = t0; }
  for (let g = 0; g < 1200; g++) {
    let m = null; for (const q of M) if (q.at < t - 4000 && (!m || q.at < m.at)) m = q; if (!m) break; const at = Math.max(m.at, busy[m.w] || 0); if (at >= t - 4000) { m.at = 1e18; continue; } const st = F.cropOf(m.p);
    if (st) { if (m.n >= ROUNDS || !PU.run(m.w, { p: m.p, k: 'reap' }, 1)) { m.at = 1e18; continue; } m.n++; done++; m.at = at; }
    if (!PU.run(m.w, { p: m.p, k: 'sow', at: at + 6000 }, 1)) { m.at = 1e18; continue; } busy[m.w] = at + ACT * 1000; const s2 = F.cropOf(m.p), l = F.advance(m.p, s2, t); m.at = F.isRipe(m.p) ? t - l * 1000 : 1e18;
  }
  H.save(true); F.saveState(); F.changed(); return done;
}
PU.catchUp = catchUp;
F.auto = { before(t) {
  const d = data(), t0 = lastT || +d.t || t; lastT = t; if (!PU.n()) { d.t = t; return; }
  if (t - t0 > GAP * 1000) { d.t = t; catchUp(t0, t); return; } if (Math.abs(t - (+d.t || 0)) > 20000) { d.t = t; H.save(); }
  if (H.isHome()) return; const N = PU.n(); bud = Math.min(bud + N / ACT, 2); for (let i = 0; i < N && bud >= 1; i++) { wi = (wi + 1) % N; const s = seat(), j = PU.job(wi, s.x, s.z); if (j && PU.run(wi, j, 1)) bud -= 1; }
} };
XX.on('saveModeChanged', () => { lastT = 0; ck = ''; grace.clear(); });
XX.on('interiorLeave', () => grace.clear());
XX.on('farmPlant', e => { if (e.puppet) return; const p = F.plotById(e.plotId); if (p && p.home) { data().last[p.uid] = e.cropId; grace.delete(p.uid); H.save(); } });
XX.on('farmHarvest', e => { if (e.puppet) return; const p = F.plotById(e.plotId); if (p && p.home) { data().last[p.uid] = e.cropId; grace.set(p.uid, XX.time); } });

// ---- 現在怎麼樣（面板、提示用）------------------------------------------------------------------------------------------------------------------------
PU.status = function () {
  const L = PU.fields(), R = { n: PU.n(), cap: PU.cap(), L, full: 0, miss: {}, ripe: 0, dry: 0, grow: 0, idle: 0, wait: 0 };
  for (const m of L) { const st = F.cropOf(m.p); if (st) { if (F.isRipe(m.p)) { R.ripe++; if (!roomFor(F.crops[st.crop])) R.full++; } else { R.grow++; if (!st.watered) R.dry++; } } else { const c = want(m.p); if (!c) R.idle++; else if (grace.has(m.p.uid)) R.wait++; else if (!canSeed(c)) R.miss[c.id] = (R.miss[c.id] | 0) + 1; } } return R;
};
// 四輪要的種子還差多少
PU.needSeeds = function () { const N = {}; for (const m of PU.fields()) { const st = F.cropOf(m.p), c = st ? F.crops[st.crop] : want(m.p); if (c) N[c.id] = (N[c.id] | 0) + ROUNDS; } const R = { L: [], cost: 0, n: 0 }; for (const id in N) { const c = F.crops[id], k = Math.max(0, N[id] - seedN(c)); if (k) { R.L.push({ c, n: k }); R.cost += k * c.seedCost; R.n += k; } } return R; };
PU.restock = function () { const q = PU.needSeeds(), T = TL(); if (!q.n) return { ok: false, why: '種子都備足了' }; if (T.coins() < q.cost) return { ok: false, why: '銅錢不足（要 ' + q.cost + ' 文）' }; T.addCoins(-q.cost, 'seed_buy'); let bag = 0; for (const e of q.L) { const a = Math.max(0, Math.min(e.n, H.store.cap() - H.store.used() - 40)), k = a > 0 ? H.store.add(e.c.seed, a, 1) : 0; if (k < e.n) { T.give(e.c.seed, e.n - k); bag += e.n - k; } } H.save(true); XX.emit('farmChange'); return { ok: true, n: q.n, cost: q.cost, bag }; };
PU.setAuto = function (p, on) { const d = data(); if (on) delete d.off[p.uid]; else d.off[p.uid] = 1; ck = ''; H.save(true); XX.emit('puppetChange'); };
PU.setNext = function (p, id) { data().last[p.uid] = id; grace.delete(p.uid); H.save(true); XX.emit('puppetChange'); };
PU.setBuy = on => { data().buy = on ? 1 : 0; H.save(true); XX.emit('puppetChange'); };
const goods = c => Object.keys(c).filter(id => F.crops[id]).map(id => F.crops[id].name + ' ×' + c[id]).join('、'); PU.goods = goods;
// 回到家：說一次收了什麼、為什麼停著
let tell = 0, toldK = ''; const trouble = () => { const s = PU.status(), m = Object.keys(s.miss); return s.full ? ['full', '庫房放不下了，傀儡先停手。熟的作物還在田裡，不會壞。'] : m.length ? ['miss' + m.join(), '沒有' + m.map(id => F.crops[id].name).join('、') + '的種子了，傀儡種不下去。'] : null; }; PU.trouble = trouble;
XX.on('interiorEnter', () => { if (H.isHome()) { tell = 3.4; toldK = ''; } });
XX.reg('tick', function puppetTell(dt) {
  if (!H.isHome() || XX.state !== 'play' || !PU.n()) return; if ((tell -= dt) > 0) return; tell = 5; const d = data();
  if (d.away) { delete d.away; const n = d.plots | 0, t = goods(d.sum); d.sum = {}; d.plots = d.xp = d.paid = 0; H.save(); if (n && t) { say('傀儡替你收了 ' + n + ' 塊田，都放進庫房了：' + t); return; } }
  const q = trouble(), k = q ? q[0] : ''; if (k !== toldK) { toldK = k; if (q) say(q[1]); }
}, 'puppetTell');
XX.on('interiorLeave', () => { const d = data(); d.away = 1; d.sum = {}; d.plots = d.xp = d.paid = 0; });
XX.onReady(() => { if (PU.n() && !H.isHome()) data().away = 1; }, 'puppet:away');
})();
