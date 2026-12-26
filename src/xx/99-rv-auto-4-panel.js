// 99-rv-auto-4-panel.js — 田傀儡（四）：傀儡台的面板。哪一塊歸誰照看、下一輪種什麼、種子還夠幾輪、簿子上收過什麼。
//   外殼用 XX.home.panel（99-rn-home-4-panel.js），滑鼠、觸控、手把都照那一套。
(() => {
'use strict';
const XX = window.XX, H = XX && XX.home, K = H && H.panel, PU = H && H.puppet, F = XX && XX.farm; if (!K || !PU || !PU.fields) return;
const G = ['', '一品', '二品', '三品', '四品'], esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), snd = k => { try { H.place.snd(k); } catch (e) { /* audio */ } }, say = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } };
const field = (p, w) => ({ parts: [{ k: 'field', opt: { g: p.tier, el: p.el } }, { k: 'f_sign', x: -.84, z: .84, opt: { el: p.el, g: p.tier, yaw: -Math.PI / 4 } }].concat(w == null ? [] : [{ k: 'pt_puppet', x: .12, z: .10, y: .09, opt: { who: w, fig: 1 } }]), pk: 'pfd' + p.tier + p.el + (w == null ? '' : 'w' + (w & 1)) });
const nm = p => p.name.replace(/^院中..田・/, '田・').replace(/^院中/, ''), left = s => s < 60 ? '快熟了' : s < 3600 ? Math.ceil(s / 60) + ' 分鐘' : (s / 3600).toFixed(1) + ' 小時';
const card = (p, w) => { const st = F.cropOf(p); return st ? { icon: st.crop } : field(p, w); };      // 種著東西的看作物，空田看田與照看的傀儡
const now = p => { const st = F.cropOf(p); return !st ? '空著' : F.isRipe(p) ? F.crops[st.crop].name + '，熟了' : F.crops[st.crop].name; };
const act = r => { snd('put'); void r; K.refresh(); };

function fields() {
  F.sync(); const A = F.plots.filter(p => p.home), R = [], own = PU.fields(); if (!PU.n()) return [{ empty: '傀儡台收起來了。到「佈置」把它擺回院子裡，兩具傀儡才會出來做事。' }]; if (!A.length) return [{ empty: '院子裡還沒有田' }];
  for (let w = 0; w < PU.n(); w++) { const L = own.filter(m => m.w === w); R.push({ sec: PU.NAMES[w] + '照看 ' + L.length + ' 塊', note: PU.KIND[w] + '・最多 ' + PU.PER[PU.lv()] + ' 塊' }); for (const m of L) { const p = m.p, k = PU.task(p), st = F.cropOf(p), c = PU.want(p), miss = !st && c && !k && !PU.seedN(c); R.push(Object.assign({ key: p.id, name: nm(p), sub: st ? F.elLabel(p.el) + '・' + now(p) : miss ? '缺種子' : c ? '等著種' : '不知道種什麼', cls: miss ? 'no' : st && F.isRipe(p) ? 'ok' : '', badge: st && F.isRipe(p) ? '熟' : '' }, card(p, w))); } }
  const rest = A.filter(p => !PU.of(p.uid)), D = PU.data(), me = rest.filter(p => D.off[p.uid]), ex = rest.filter(p => !D.off[p.uid]);
  if (me.length) R.push({ sec: '自己來 ' + me.length + ' 塊' }, ...me.map(p => Object.assign({ key: p.id, name: nm(p), sub: now(p) }, card(p)))); if (ex.length) R.push({ sec: '顧不到的 ' + ex.length + ' 塊', note: '離傀儡台最近的先顧' }, ...ex.map(p => Object.assign({ key: p.id, name: nm(p), sub: now(p) }, card(p)))); return R;
}
// 下一輪能種的：手上有種子的在前，同一行的在前
function choices(p) { const w = PU.want(p); return Object.values(F.crops).filter(c => c.tier <= p.tier && c.seed && (PU.seedN(c) > 0 || w && w.id === c.id)).sort((a, b) => (b.el === p.el) - (a.el === p.el) || b.tier - a.tier).slice(0, 9); }
function fieldOne(q) {
  const p = F.plotById(q.key); if (!p) return { title: '' }; const m = PU.of(p.uid), off = !!PU.data().off[p.uid], st = F.cropOf(p), w = PU.want(p), L = m ? choices(p) : [];
  return Object.assign({ title: p.name, tag: G[p.tier] + '・' + F.elLabel(p.el) + '行' }, field(p, m ? m.w : null), {
    rows: [['現在', st ? '<b>' + esc(F.crops[st.crop].name) + '</b>　' + (F.isRipe(p) ? '熟了' : left(F.progress(p).remainSec)) : '空著'], m ? ['接著種', w ? '<b>' + esc(w.name) + '</b>　種子 ' + PU.seedN(w) + ' 包' : '<span class="lk">先自己種一次，或在下面挑一種</span>'] : null, ['照看', m ? PU.NAMES[m.w] : off ? '自己來' : '份額之外']].filter(Boolean),
    note: m ? L.length ? '下一輪種什麼' : '' : off ? '交給傀儡後，收、種、澆水都不用管' : '把別塊改成「自己來」，或把傀儡台挪近一點，就輪得到這塊',
    chips: L.map(c => ({ t: c.name + ' ' + PU.seedN(c), off: !!w && w.id === c.id, fn() { PU.setNext(p, c.id); snd('put'); say(p.name.replace(/^院中..田・/, '田・') + '下一輪改種' + c.name); K.refresh(); } })),
    btns: off ? [{ t: '交給傀儡', pri: 1, fn() { PU.setAuto(p, true); act(); } }] : [{ t: '這塊自己來', fn() { PU.setAuto(p, false); act(); } }] });
}
const used = () => { const N = {}; for (const m of PU.fields()) { const st = F.cropOf(m.p), c = st ? F.crops[st.crop] : PU.want(m.p); if (c) N[c.id] = (N[c.id] | 0) + 1; } return N; };
function seeds() { const N = used(), k = Object.keys(N); if (!k.length) return [{ empty: '傀儡照看的田都還空著。先親手種一次，牠們就記得了。' }]; return [{ sec: '每收一輪要用的種子', note: '先用庫房的，再用行囊的' }].concat(k.map(id => { const c = F.crops[id], n = PU.seedN(c), r = n / N[id] | 0; return { key: id, name: c.name, icon: c.seed, sub: n ? '夠 ' + (r > 99 ? '99+' : r) + ' 輪' : '用完了', cls: r < 1 ? 'no' : r >= PU.ROUNDS ? 'ok' : '', badge: '×' + n }; })); }
function seedOne(q) {
  const c = F.crops[q.key]; if (!c) return { title: '' }; const n = PU.seedN(c), k = used()[c.id] | 0, need = PU.needSeeds(), T = XX.townLife, buy = !!PU.data().buy;
  return { title: c.name + '的種子', tag: F.elLabel(c.el) + '行', icon: c.seed, rows: [['一輪', k + ' 塊田，用 ' + k + ' 包'], ['存著', '<b>' + n + ' 包</b>　庫房 ' + H.store.count(c.seed, 1) + '、行囊 ' + (T.has(c.seed) | 0)], ['一包', c.seedCost + ' 文'], ['缺種時', buy ? '<b>傀儡自己去買</b>' : '停下來等你']],
    note: need.n ? '人不在時最多接著做四輪。備足四輪要 ' + need.n + ' 包、' + need.cost + ' 文' : '四輪的種子都備足了',
    btns: [{ t: buy ? '不要自己買' : '缺了自己買', s: buy ? '現在會花銅錢' : '花行囊裡的銅錢', fn() { PU.setBuy(!buy); act(); } }, { t: '備足四輪', s: need.n ? need.cost + ' 文' : '', pri: 1, off: !need.n, fn() { const r = PU.restock(); if (!r.ok) { snd('no'); say(r.why); return; } snd('done'); K.stamp('種子備足'); if (r.bag) say('庫房放不下，' + r.bag + ' 包放進行囊'); K.refresh(); } }] };
}
const dayN = d => { const n = (XX.day ? XX.day.n | 0 : 0) - d; return n <= 0 ? '今天' : n === 1 ? '昨天' : n + ' 天前'; };
function book() { const L = PU.data().log; if (!L.length) return [{ empty: '簿子還是空的。等第一批作物熟了，牠們會一筆一筆記下來。' }]; return L.map((e, i) => { const id = Object.keys(e.c).sort((a, b) => e.c[b] - e.c[a])[0]; return { key: 'd' + i, name: dayN(e.d), sub: '收 ' + e.n + ' 塊', icon: F.crops[id] ? F.crops[id].item || id : id }; }); }
function bookOne(q) { const e = PU.data().log[+q.key.slice(1)]; if (!e) return { title: '' }; return { title: dayN(e.d) + '的收成', tag: '共 ' + e.n + ' 塊田', icon: q.icon, rows: Object.keys(e.c).sort((a, b) => e.c[b] - e.c[a]).map(id => [F.crops[id] ? F.elLabel(F.crops[id].el) + '行' : '', '<b>' + esc(F.crops[id] ? F.crops[id].name : id) + '</b>　×' + e.c[id]]), text: '傀儡收的都放進庫房。牠們代勞，修為只得一半。' }; }
// 存量（二級）：想讓庫房常備幾份，傀儡遇到空田就先種不夠的
const maxT = () => F.plots.reduce((m, p) => p.home ? Math.max(m, p.tier) : m, 1);
function goalList() {
  const g = PU.goals(), A = Object.values(F.crops).filter(c => c.seed && c.tier <= maxT()), on = A.filter(c => g[c.id]), off = A.filter(c => !g[c.id]), one = c => { const n = H.store.count(c.id, 1) | 0, t = g[c.id]; return { key: c.id, name: c.name, icon: c.id, sub: t ? '庫房 ' + n + '／' + t : '庫房 ' + n, cls: t ? n >= t ? 'ok' : PU.seedN(c) ? '' : 'no' : '', badge: t && n >= t ? '足' : '' }; };
  return (on.length ? [{ sec: '常備 ' + on.length + ' 種', note: '不夠時空田先種這些' }, ...on.map(one)] : [{ sec: '還沒有定常備的作物', note: '最多 ' + PU.GOALS + ' 種' }]).concat(off.length ? [{ sec: '其他作物' }, ...off.map(one)] : []);
}
function goalOne(q) {
  const c = F.crops[q.key]; if (!c) return { title: '' }; const t = PU.goals()[c.id] | 0, full = !t && Object.keys(PU.goals()).length >= PU.GOALS, n = H.store.count(c.id, 1) | 0, gr = Math.round(PU.stock(c.id) - n);
  return { title: c.name, tag: F.elLabel(c.el) + '行・' + G[c.tier] + '田起', icon: c.id, rows: [['庫房', '<b>' + n + '</b>' + (t ? '　目標 ' + t : '')], ['田裡在長', gr ? '約 ' + gr + ' 份' : '沒有'], ['種子', PU.seedN(c) + ' 包']], note: full ? '已經有 ' + PU.GOALS + ' 種了，先取消一種' : t ? '夠了以後，各塊田照種自己的老作物' : '庫房裡想常備幾份？',
    chips: full ? [] : [10, 20, 30, 50, 100].map(k => ({ t: '' + k, off: t === k, fn() { PU.setGoal(c.id, k); snd('put'); say('常備' + c.name + ' ' + k + ' 份'); K.refresh(); } })), btns: t ? [{ t: '取消常備', fn() { PU.setGoal(c.id, 0); act(); } }] : [] };
}
K.reg('puppet', { seal: '傀', title: '傀儡台', fac: 'puppet', cols: 3, tabs: () => [['field', '田地'], ['seed', '種子']].concat(PU.goalOk() ? [['goal', '常備']] : [], [['log', '簿子']]), list: t => t === 'seed' ? seeds() : t === 'goal' ? goalList() : t === 'log' ? book() : fields(),
  detail: q => (K.tabNow() === 'seed' ? seedOne : K.tabNow() === 'goal' ? goalOne : K.tabNow() === 'log' ? bookOne : fieldOne)(q) });
XX.on('puppetChange', K.refresh); XX.on('farmChange', () => { if (K.kind === 'puppet') K.refresh(); });
})();
