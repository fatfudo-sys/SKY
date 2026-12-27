// 99-rq-field-4-soil.js — 靈田的品級與田契：一品到四品的田長什麼樣、育苗棚（升品、換土）、鎮西與外門藥圃的田契搬進院子、舊地的牌子。
//   規則：升品看育苗棚幾級（二品 1 級、三品 2 級、四品 3 級）和洞府幾階（CAPN）。田的品級與五行存在 XX.home 的 field[編號] = { el, g }。
//   田契：鎮西 5–8、外門藥圃 1–6 已經能種的，搬到玩家院子裡空著的位子（SPOT），品級照舊；放不下的留在原地照種。搬走的記在 farm.moved。
//   XX.farm：canUp(id)、upgrade(id)、upMany(品級)、canSoil(id)、soil(id, 五行)、deeds()、claim()。說明：docs/modules/farming.md
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, F = XX && XX.farm, Kt = IN && IN.kit; if (!H || !F || !Kt || !Kt.farm || !H.panel) return;
const { M, C, parts: Q } = Kt, { paint, leaf } = Kt.farm, PI = Math.PI, TAU = PI * 2, cos = Math.cos, sin = Math.sin, TL = () => XX.townLife, say = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } }, snd = k => { try { H.place.snd(k); } catch (e) { /* audio */ } };
const G = F.GRADE, SOIL_K = [1, 1, 1.25, 1.5, 1.8], ELS = ['metal', 'wood', 'water', 'fire', 'earth'];

// ---- 一塊田（兩公尺見方）：木框 → 竹欄石角 → 青石嵌玉 → 白玉銅角；土色隨五行偏一點 ---------------------------------------------------------------------
const TONE = { earth: [1.05, .98, .88], wood: [.90, 1.02, .82], water: [.86, .94, 1.04], fire: [1.18, .90, .80], metal: [1.12, 1.08, 1.0], balanced: [1, 1, 1] }, BASE = [0, [.52, .42, .33], [.44, .345, .265], [.37, .29, .225], [.33, .265, .22]];
IN.kind('field', { size: [2, 2], h: .16, walk: 1, contact: .7, lod: 2, on: ['grass', 'soil', 'outdoor'], key: o => (o.g || 1) + '|' + (o.el || 'earth'), build(b, o, lod) {
  const g = Math.max(1, Math.min(4, o.g || 1)), w = 1.92, n = 5, t = TONE[o.el] || TONE.earth, s0 = BASE[g], r = Q.rng(.31 + g * .13); b.mat(M.SOIL, [s0[0] * t[0], s0[1] * t[1], s0[2] * t[2]]).aux(0);
  Q.surf(b, (i, j) => { const x = (i - .5) * (w - .14), z = (j - .5) * (w - .14); return [x, .055 + .045 * cos((x / (w - .14) + .5) * n * TAU + PI) + .008 * sin(x * 23 + z * 31), z, x, z]; }, lod ? 20 : 40, lod ? 2 : 6, true, i => .72 + .28 * (.5 + .5 * cos(i * n * TAU + PI)));
  const four = fn => { for (let i = 0; i < 4; i++) { b.push(0, 0, 0, i * PI / 2); fn(i); b.pop(); } }, e = w / 2 - .035;      // 四邊一樣的框，轉四次
  if (g === 1) { for (const s of [-1, 1]) { b.mat(M.WOOD, C.mid); b.seed(s * 40 + 90); b.box(s * e, -.03, 0, .07, .17, w, { ch: .014, a0: .7 }); b.box(0, -.03, s * e, w - .14, .16, .07, { ch: .014, a0: .7 }); } for (const s of [-1, 1]) for (const q of [-1, 1]) b.box(s * e, -.03, q * e, .10, .24, .10, { ch: .018 }); return; }
  if (g === 2) {      // 深色厚板，上面一根青竹，竹節用棕繩綁在石角上
    four(i => { b.mat(M.WOOD, [.66, .52, .40]); b.seed(i * 50 + 30); b.box(0, -.03, e, w - .16, .15, .075, { ch: .014, a0: .7 }); b.mat(M.BAMBOO, [.86, 1.02, .66]).aux(0); b.pole([-e + .06, .148, e], [e - .06, .148, e], .030, .028, lod ? 5 : 8, 0); paint(b, [.60, .46, .28]); for (const x of [-.44, .44]) { b.push(x, .10, e, 0, 0, 0); b.box(0, -.10, 0, .030, .185, .088, { skip: 0 }); b.pop(); } });
    for (const s of [-1, 1]) for (const q of [-1, 1]) { b.mat(M.STONE, C.stone, .92 + r() * .14); b.seed(r() * 255); b.box(s * e, -.05, q * e, .165, .26, .165, { ch: .028, a0: .65 }); } return;
  }
  const hi = g > 3, ST = hi ? [1.30, 1.31, 1.28] : [.86, .91, .90], JD = hi ? [.98, .80, .42] : [.30, .54, .43];      // 青石／白玉的邊、嵌進去的玉線／金線
  four(i => { for (const s of [-1, 1]) { b.mat(M.STONE, ST, .95 + r() * .10); b.seed(i * 60 + s * 25 + 60); b.box(s * (e - .06) / 2, -.05, e - .012, e - .068, .205, .125, { ch: lod ? 0 : .020, a0: .62 }); } b.mat(M.CERAMIC, JD).aux(0); b.box(0, .150, e - .012, w - .36, .011, .020, { ch: .004, skip: 0 });
    if (!lod) { b.mat(M.STONE, ST, .80); for (const x of [-.55, 0, .55]) { b.push(x, .055, e + .0525, 0); b.beam([-.13, 0, 0], [-.06, .035, 0], .016, .008); b.beam([-.06, .035, 0], [.0, 0, 0], .016, .008); b.beam([0, 0, 0], [.06, .035, 0], .016, .008); b.beam([.06, .035, 0], [.13, 0, 0], .016, .008); b.pop(); } } });
  for (const s of [-1, 1]) for (const q of [-1, 1]) { b.mat(M.STONE, ST, .98 + r() * .08); b.seed(r() * 255); b.box(s * (e - .012), -.05, q * (e - .012), .205, .30, .205, { ch: .032, a0: .62 }); if (hi) { b.mat(M.BRONZE); b.lathe(s * (e - .012), .225, q * (e - .012), [[.118, 0], [.118, .018], [.09, .028]], 4); } b.mat(M.CERAMIC, JD).aux(0); b.lathe(s * (e - .012), .245, q * (e - .012), [[.052, 0], [.060, .018], [.046, .046], [0, .060]], lod ? 7 : 12); }
  // 好土：碎玉似的亮點，伏在壟上
  const m = lod ? 14 : hi ? 46 : 30; b.mat(M.GLOW, hi ? [1, .84, .46] : [.50, .92, .70], hi ? .34 : .26).aux(0); for (let i = 0; i < m; i++) { const k = r() * 5 | 0, x = (k - 2) * .356 + (r() - .5) * .16, z = (r() - .5) * 1.66, y = .106 + .003 * r(), a = r() * TAU, l = .007 + r() * .007; b.face([x + cos(a) * l, y, z + sin(a) * l], [x + cos(a + 2.1) * l, y, z + sin(a + 2.1) * l], [x + cos(a + 4.2) * l, y, z + sin(a + 4.2) * l], [x + cos(a + 5) * l, y, z + sin(a + 5) * l]); }
} });

// ---- 田的樣子跟著存檔 -----------------------------------------------------------------------------------------------------------------------------
{ const o0 = H.optOf; H.optOf = function (id, uid) { const q = o0(id, uid); if (id === 'field') { const r = uid > 0 && H.state().field[uid]; q.g = r && r.g || 1; q.el = r && r.el || 'earth'; } return q; }; }
const recOf = p => H.state().field[p.uid], tierNo = () => H.tier().no;
const NEEDL = [0, 0, 1, 2, 3], COST = [null, null, { 靈土花肥: 2, 靈石: 10 }, { 靈土花肥: 4, 竹靈髓: 2, 靈石: 40 }, { 靈土花肥: 8, 古木心: 2, 靈石: 150 }], SOILC = { 靈土花肥: 1, 靈石: 5 };
const CAPN = [null, null, [0, 4, 99, 99, 99], [0, 0, 6, 16, 99], [0, 0, 0, 4, 99]];      // [品級][洞府幾階]：那一品以上最多幾塊
const nGrade = g => { const s = H.state(); let n = 0; for (const u of s.objs.filter(q => q[1] === 'field').map(q => q[0]).concat(s.store.furn.field || [])) if (((s.field[u] || {}).g | 0 || 1) >= g) n++; return n; };
const capText = g => { const c = CAPN[g][tierNo()]; return c >= 99 ? '' : c; };
F.canUp = function (id) {
  const p = typeof id === 'string' ? F.plotById(id) : id; if (!p || !p.home) return { ok: false, why: '只有院子裡的田能升' }; const g = p.tier + 1; if (g > 4) return { ok: false, top: 1, why: '已經是最好的田了' }; const T = tierNo(), cap = CAPN[g][T], base = { g, cost: COST[g], cap, n: nGrade(g) };
  if (!cap) { const i = CAPN[g].findIndex(q => q > 0); return Object.assign(base, { ok: false, top: 1, why: H.TIERS[i].name + '才養得出' + G[g] + '田' }); } if (H.level('nursery') < NEEDL[g]) return Object.assign(base, { ok: false, lock: 1, why: '育苗棚 ' + NEEDL[g] + ' 級才能升' + G[g] }); if (base.n >= cap) return Object.assign(base, { ok: false, full: 1, why: H.TIERS[T].name + '最多 ' + cap + ' 塊' + G[g] + '田' }); const m = H.short(COST[g]); return Object.assign(base, m.length ? { ok: false, short: m, why: '還差' + m.map(q => q[0] + '×' + q[1]).join('、') } : { ok: true });
};
const lift = (p, g) => { F.progress(p); const r = recOf(p); r.g = g; F.sync(); };
F.upgrade = function (id) { const p = F.plotById(id), q = F.canUp(p); if (!q.ok) return q; const e = H.pay(q.cost); if (!e.ok) return e; lift(p, q.g); H.save(true); F.changed(); XX.emit('fieldGrade', p.uid, q.g); return { ok: true, g: q.g }; };
// 同一品的一次升完：升得起幾塊就幾塊
F.manyUp = function (g) { const t = g + 1, L = F.plots.filter(p => p.home && p.tier === g), a = L[0] && F.canUp(L[0]); if (!a || !a.ok) return { n: 0, L: [] }; let n = Math.min(L.length, a.cap - a.n); for (const k in COST[t]) n = Math.min(n, Math.floor(H.have(k) / COST[t][k])); const c = {}; for (const k in COST[t]) c[k] = COST[t][k] * n; return { n, L: L.slice(0, n), cost: c, g: t }; };
F.upMany = function (g) { const q = F.manyUp(g); if (!q.n) return 0; if (!H.pay(q.cost).ok) return 0; const ids = q.L.slice(); for (const p of ids) lift(p, q.g); H.save(true); F.changed(); for (const p of ids) XX.emit('fieldGrade', p.uid, q.g); return ids.length; };
F.canSoil = function () { if (H.level('nursery') < 2) return { ok: false, lock: 1, why: '育苗棚 2 級才能換土', cost: SOILC }; const m = H.short(SOILC); return m.length ? { ok: false, short: m, cost: SOILC, why: '還差' + m.map(q => q[0] + '×' + q[1]).join('、') } : { ok: true, cost: SOILC }; };
F.soil = function (id, el) { const p = F.plotById(id), q = F.canSoil(); if (!p || !p.home || !ELS.includes(el)) return { ok: false, why: '換不了' }; if (p.el === el) return { ok: false, why: '這塊田本來就屬' + F.elLabel(el) }; if (!q.ok) return q; const e = H.pay(SOILC); if (!e.ok) return e; F.progress(p); recOf(p).el = el; F.sync(); H.save(true); F.changed(); XX.emit('fieldGrade', p.uid, p.tier); return { ok: true, el }; };

// ---- 田契：鎮西、外門藥圃的田搬進院子 -------------------------------------------------------------------------------------------------------------------
const SPOT = { cabin: [], huang: [[21.5, 11], [21.5, 13.5]], xuan: [[9.5, 26], [12, 26], [24.5, 27], [27, 27], [29.5, 27], [24.5, 29.5], [27, 29.5], [29.5, 29.5], [21.5, 11], [21.5, 13.5]],
  // 地階：先補原定的二十二塊，再右邊那一畦的第三行、左下八塊，擴地以後是門裡與工房南邊
  di: [[11.5, 11], [14, 11], [11.5, 13.5], [14, 13.5], [18.75, 11], [21.25, 11], [23.75, 11], [18.75, 13.5], [21.25, 13.5], [23.75, 13.5], [9.5, 21], [12, 21], [9.5, 23.5], [12, 23.5], [4.5, 21], [7, 21], [4.5, 23.5], [7, 23.5], [20.25, 24.5], [22.75, 24.5], [20.25, 27], [22.75, 27], [25.25, 24.5], [25.25, 27], [12, 27], [9.5, 27], [7, 27], [4.5, 27], [12, 29.5], [9.5, 29.5], [7, 29.5], [4.5, 29.5], [12, 38], [9.5, 38], [7, 38], [4.5, 38], [12, 40.5], [9.5, 40.5], [7, 40.5], [4.5, 40.5], [38, 31], [40.5, 31], [38, 33.5], [40.5, 33.5]] };
const DEED = { town: 1, outer: 1, inner: 1, heaven: 1 };
F.deeds = () => F.plots.filter(p => DEED[p.zone] && (p.zone !== 'inner' || tierNo() >= 3) && (p.zone !== 'heaven' || tierNo() >= 4) && !F.state.moved[p.id] && F.canUsePlot(p).ok);      // 拿得到、還沒落地的
F.deedRoom = () => { const t = H.tier(); return t.no ? Math.max(0, t.field[1] - t.fields) : 0; };
F.deedN = () => Math.min(F.deedRoom(), F.deeds().length);
const bak = () => { try { const k = (XX.save.key || 'sky') + '_farm_v2'; if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ t: Date.now(), farm: F.state, field: H.state().field })); } catch (e) { /* storage */ } };
function redeem(p) {      // 一張田契落地：原地的田歸還，長著的算熟，花錢開墾的退 30 文。回傳新田的品級與五行
  bak(); const S_ = F.state, st = F.cropOf(p); if (st) { S_.pend.push({ crop: st.crop, f: st.fertilized ? 1 : 0, t: 2 }); delete S_.plots[p.id]; } if (S_.unlocked[p.id]) { delete S_.unlocked[p.id]; if (TL()) TL().addCoins(30, 'farm_deed'); } S_.moved[p.id] = 1; H.state().extra = (H.state().extra | 0) + 1; return { el: p.el, g: p.tier };
}
function put(at, rec) { const c = IN.canPlace('field', at[0], at[1], 0, {}); if (!c.ok || Math.abs(c.x - at[0]) > .01 || Math.abs(c.z - at[1]) > .01) return false; const s = H.state(), uid = s.nid++; s.field[uid] = rec(); const o = IN.add('field', c.x, c.z, 0, H.optOf('field', uid), true); if (!o) return false; s.objs.push([uid, 'field', Math.round(o.x * 4), Math.round(o.z * 4), 0]); H.kin(o); return o; }
const DEF = ['wood', 'fire', 'metal', 'water', 'earth'];
F.deedNote = () => { const n = F.deeds().length; if (!n || !tierNo()) return ''; const t = H.tier(); if (F.deedRoom() <= 0) return n + ' 張田契等著：這一階的田滿了，升階後再搬'; return n + ' 張田契等著：' + (H.state().grown < t.grow.length ? '擴了地就有位子，' : '') + '也可以到「佈置」的靈田自己擺'; };
F.claim = function () {      // 站在自己院子裡時：該有的田補齊，田契能落地的都落地。回傳 { n 新開的, d 田契 }
  if (!H.isHome()) return null; manual(); const s = H.state(), L = (SPOT[s.tier] || []).slice(), D = F.deeds(), R = { n: 0, d: 0, from: {}, at: [] }; let need = H.tier().fields - H.owned('field'), room = F.deedRoom();
  for (const at of L) { if (need > 0) { const o = put(at, () => ({ el: DEF[R.n % 5], g: 1 })); if (o) { need--; R.n++; R.at.push(o); } } else if (room > 0 && D.length) { const p = D[0]; let o = put(at, () => ({ el: p.el, g: p.tier })); if (o) { redeem(p); D.shift(); room--; R.d++; R.from[p.zone] = (R.from[p.zone] | 0) + 1; R.at.push(o); } } else break; }
  if (R.n + R.d) { H.sync(); F.saveState(); H.save(true); F.sync(); F.changed(); XX.emit('homeChanged'); } return R;
};
// 自己從「佈置 → 靈田」擺的那幾塊：收起佈置時認領田契
function manual() { const over = H.owned('field') - H.tier().fields, D = F.deeds(); if (over <= 0) return 0; const s = H.state(), U = s.objs.filter(q => q[1] === 'field').map(q => q[0]).concat(s.store.furn.field || []).sort((a, b) => b - a); let n = 0; for (let i = 0; i < over && D.length; i++) { const r = redeem(D.shift()), u = U[i], c = s.field[u] || {}; s.field[u] = Object.assign(c, { el: r.el, g: Math.max(r.g, c.g | 0) }); n++; } if (n) { F.saveState(); H.save(true); F.sync(); F.changed(); } return n; }
if (H.items.field) { const g0 = H.items.field.grant; H.items.field.grant = () => g0() + F.deedN(); H.items.field.name = '靈田'; H.items.field.text = '四格見方。塊數看洞府幾階；品級到育苗棚升。種著東西時只能搬，不能收'; }
const ZN = { town: '鎮西園圃', outer: '外門藥圃', inner: '內門五行靈園', heaven: '聽濤仙田' };
let wait = 0; XX.on('interiorEnter', () => { wait = 2.2; }); XX.on('homeExpanded', () => { wait = 2.2; });
XX.on('homePlace', on => { if (!on && H.isHome()) { const n = manual(); if (n) say(n + ' 張田契落地，換成院子裡的田了'); wait = .8; } });
XX.reg('tick', Object.assign(function fieldDeeds(dt) {
  if (!H.isHome() || XX.state !== 'play' || IN.busy || H.hush || H.place.on || H.panel.on || H.cook && H.cook.fireState.on || H.sect && H.sect.scene && H.sect.scene.on || H.dawn && H.dawn.state.on) return; if (wait > 0) { wait -= dt; return; } wait = 6; if (!tierNo() || !F.deedN() && H.tier().fields <= H.owned('field')) return;
  const R = F.claim(); if (!R || !(R.n + R.d)) return; snd('done'); for (const o of R.at) burst(o); const t = Object.keys(R.from).map(z => ZN[z] + ' ' + R.from[z] + ' 塊').join('、'); say(R.d ? '田契落地：' + t + '連土搬進了院子' : '院子裡多開好 ' + R.n + ' 塊田');
}, { label: 'fieldDeeds' }));
const burst = o => { const O = IN.O, n = qName === 'low' ? 8 : 26; for (let i = 0; i < n && parts.length < 1400; i++) { const a = Math.random() * TAU, q = .7 + Math.random() * .4; spawnPart(O[0] + o.x + cos(a) * q, O[1] + o.y + .1, O[2] + o.z + sin(a) * q, cos(a) * .3, .3 + Math.random() * .5, sin(a) * .3, [.58, .47, .35], .035 + Math.random() * .03, 1, .6 + Math.random() * .5, 3); } };
XX.on('fieldGrade', uid => { const o = H.isHome() && H.byUid(uid); if (o) { burst(o); if (F.scene) F.scene.bind(); } });

// ---- 育苗棚的面板（棚子本身是設施：99-rq-fac-*.js）----------------------------------------------------------------------------------------------------
XX.onReady(() => H.use('nursery', { label: '育苗棚・升田換土', prio: .3, r: 1.7, fn: () => H.panel.open('nursery') }), 'field:nursery');
const parts_ = (g, el) => [{ k: 'field', opt: { g, el } }, { k: 'f_sign', x: -.84, z: .84, opt: { el, g, yaw: -PI / 4 } }], EC = { metal: '白', wood: '青', water: '黑', fire: '赤', earth: '黃' }, needs = c => Object.keys(c || {}).map(k => ({ id: k === '靈石' ? k : H.idOf(k) || k, name: k, n: c[k], have: H.have(k) }));
const mark = p => '<b>' + F.elLabel(p.el) + '</b>・' + G[p.tier], xpk = g => .8 + F.POW[g] * .25;
H.panel.reg('nursery', { seal: '田', title: '育苗棚', fac: 'nursery', cols: 3, tabs: () => [['up', '升品'], ['el', '換土', H.level('nursery') < 2 ? '育苗棚 2 級' : '']],
  list(tab) { F.sync(); const L = F.plots.filter(p => p.home); if (!L.length) return [{ empty: '院子裡還沒有田' }]; const R = [], K = tab === 'up' ? [1, 2, 3, 4] : [0];
    for (const g of K) { const T = g ? L.filter(p => p.tier === g) : L; if (!T.length) continue; if (g) { const c = g < 4 && CAPN[g + 1][tierNo()]; R.push({ sec: G[g] + '田 ' + T.length + ' 塊', note: c && c < 99 ? G[g + 1] + '最多 ' + c + ' 塊，現有 ' + nGrade(g + 1) : '' }); }
      for (const p of T) { const q = F.canUp(p), st = F.cropOf(p); R.push({ key: p.id, name: p.name.replace(/^院中..田・/, '田・'), sub: tab === 'up' ? q.ok ? '可升' + G[q.g] : q.top ? G[p.tier] : q.lock ? '棚 ' + NEEDL[q.g] + ' 級' : q.full ? '名額已滿' : '料不夠' : F.elLabel(p.el) + '行', cls: tab === 'up' ? q.ok ? 'ok' : q.short ? 'no' : '' : '', badge: st ? F.crops[st.crop].name.slice(-2) : '', parts: parts_(p.tier, p.el), pk: 'fld' + p.tier + p.el }); } } return R; },
  detail(it) {
    const p = F.plotById(it.key); if (!p) return { title: '' }; const tab = H.panel.tabNow ? H.panel.tabNow() : 'up', st = F.cropOf(p);
    if (tab === 'el') { const q = F.canSoil(); return { title: p.name, tag: G[p.tier] + '・' + F.elLabel(p.el) + '行', parts: parts_(p.tier, p.el), pk: 'fld' + p.tier + p.el, text: '挑一種土換上。土與作物同一行長得最快，相生次之。', rows: [['同行', '生長 <b>×1.35</b>'], ['相生', '生長 <b>×1.18</b>'], st ? ['現在種著', F.crops[st.crop].name + '（' + F.elLabel(F.crops[st.crop].el) + '）'] : null].filter(Boolean), need: needs(SOILC), note: q.ok ? '' : q.why, bad: !!q.short, btns: ELS.map(e => ({ t: F.elLabel(e), s: EC[e] + '土', off: !q.ok || e === p.el, fn() { const r = F.soil(p.id, e); if (!r.ok) { snd('no'); say(r.why); return; } snd('put'); H.panel.stamp('換上' + EC[e] + '土'); H.panel.refresh(); } })) }; }
    const q = F.canUp(p), g = q.g || p.tier, m = F.manyUp(p.tier), up = !q.top; return { title: p.name, tag: F.elLabel(p.el) + '行' + (st ? '・種著' + F.crops[st.crop].name : ''), parts: up ? parts_(g, p.el) : parts_(p.tier, p.el), pk: 'fld' + (up ? g : p.tier) + p.el, text: up ? ['', '', '換厚土、圍竹欄。二階的桃、棗、野參從此種得。', '青石砌邊、玉線鎮土。三階靈草種得，收成多一份。', '白玉為框，夜裡土上浮著微光。'][g] : '',
      rows: up ? [['生長', '×' + SOIL_K[p.tier] + ' → <b>×' + SOIL_K[g] + '</b>'], ['修為', '×' + xpk(p.tier).toFixed(2) + ' → <b>×' + xpk(g).toFixed(2) + '</b>'], ['能種', G[p.tier].replace('品', '階') + ' → <b>' + G[g].replace('品', '階') + '</b>以下的作物']] : [['生長', '<b>×' + SOIL_K[p.tier] + '</b>'], ['修為', '<b>×' + xpk(p.tier).toFixed(2) + '</b>']], need: up ? needs(q.cost) : null, note: q.ok ? (st ? '正在長的作物照樣長，不必先收' : '') : q.why, bad: !!q.short,
      btns: up ? [m.n > 1 ? { t: '升 ' + m.n + ' 塊', s: m.cost.靈石 + ' 靈石', off: !q.ok, fn() { const n = F.upMany(p.tier); if (n) { snd('done'); H.panel.stamp(n + ' 塊' + G[g] + '田'); H.panel.refresh(); } } } : null, { t: '升' + G[g], pri: true, off: !q.ok, fn() { const r = F.upgrade(p.id); if (!r.ok) { snd('no'); say(r.why); return; } snd('done'); H.panel.stamp(G[r.g] + '田'); const nx = F.plots.find(e => e.home && e.tier === r.g - 1); if (nx) H.panel.select(nx.id); H.panel.refresh(); } }].filter(Boolean) : null };
  }
});

// ---- 田七：問問藥圃的田契 -------------------------------------------------------------------------------------------------------------------------------
XX.onReady(() => { const q = XX.people && XX.people.of && XX.people.of('田七'); if (!q) return; const m0 = q.more; q.more = (add, n) => { if (m0) m0(add, n); const L = F.plots.filter(p => p.zone === 'outer'), a = L.filter(p => F.state.moved[p.id]).length, b = L.filter(p => !F.state.moved[p.id] && F.canUsePlot(p).ok).length; if (!a && !b) return;
  const t = a ? b ? '「你有 ' + a + ' 塊已經連土搬回院子了，剩下 ' + b + ' 塊我替你插著牌子，誰也不敢動。院子擴了再來搬。」' : '「六塊全搬走啦？那塊地我也沒讓它閒著，師弟們輪著種。土是有感情的，搬回去記得先澆一次水。」' : '「外門藥圃那 ' + b + ' 塊寫的是你的名字。有了自己的院子，田契會跟著你走，連土一起。」';
  add('問問外門藥圃的田', () => ({ id: 'ppl', seal: '田', name: '田七', title: n.title, text: t, choices: [{ label: '還有別的事', act: () => XX.people.menu(n) }, { label: '告辭', act: () => null }] })); }; }, 'field:tianqi');

// ---- 舊地：立一塊木牌 -----------------------------------------------------------------------------------------------------------------------------------
{ const K = XX.qzKit; if (K && K.add && !XX.fields) for (const [x, z, t] of [[-58.2, -325.1, '鎮西園圃'], [29.3, -22.3, '外門藥圃'], [-27.8, 49.4, '五行靈園']]) { const y = hAt(x, z); K.add({ x, z, k: 'home', fn(b, lod) { b.push(x, y, z, PI); b.mat(M.WOOD, C.dark); for (const s of [-1, 1]) b.box(s * .74, -.35, 0, .09, 1.62, .09, { ch: lod ? 0 : .014 }); b.mat(M.PLANK, [.52, .38, .25]); b.box(0, .62, .012, 1.40, .42, .045, { ch: lod ? 0 : .010, skip: 0 }); if (lod < 3) { b.mat(M.WOOD, C.mid); b.box(0, 1.05, .01, 1.62, .06, .10, { ch: .012, skip: 0 }); b.box(0, .57, .01, 1.46, .045, .075, { ch: .01, skip: 0 }); b.push(0, 1.16, 0); Q.roof(b, Math.max(1, lod), { kind: 'gable', hw: .74, hd: .10, ov: .16, ovx: .10, cy: 0, rh: .16, up: 0, wood: C.dark, sd: 7, noEnd: 1 }); b.pop(); } if (lod < 2 && Kt.text) { b.mat(M.CLOTH, [.95, .88, .68]).aux(1); Kt.text(b, t, 0, .83, .037, .235, { n: lod ? 12 : 22, gap: 1.28 }); }
  if (lod < 2) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) leaf(b, [s * .74 + (i % 3 - 1) * .06, 0, .05 * (i % 2)], i * 2.4, 1.0, .22 + (i % 3) * .05, .022, [.36, .46, .20], 12); b.pop(); } }); } }
F.soilTest = { SPOT, CAPN, COST, nGrade, manual, redeem };
})();
