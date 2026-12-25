// 99-rn-home-6-craft.js — 洞府（六）：工房（做家具）與庫房。
//   新做的十八件農家款家具；工房面板依款式分頁，做好的進庫房，也可以立刻去擺。庫房面板放、取收成與材料，家具也在這裡看得到。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, HOME = XX && XX.home, K = HOME && HOME.panel, PM = HOME && HOME.place, TL = XX && XX.townLife; if (!K || !TL || !IN.kinds.c_tub) return;
const items = HOME.items, clamp = (v, a, b) => v < a ? a : v > b ? b : v, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), say = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } };

// ---- 農家款十八件。小件 4–10、大件 20–40；竹器用青竹 ---------------------------------------------------------------------------------------------------
const I = (id, name, k, cat, sz, el, cost, text, o) => HOME.item(id, Object.assign({ name, k, cat, sz, el, cost, text, made: 1 }, o));
I('tub', '浴桶', 'c_tub', 'furn', 'm', '水', { 木材: 20 }, '杉木箍的大桶，水面漂著花瓣，旁邊搭著布巾');
I('loom', '織布機', 'c_loom', 'furn', 'l', '木', { 木材: 30, 蛛絲: 2 }, '機上還有一匹織到一半的藍布');
I('rocker', '竹躺椅', 'c_rocker', 'furn', 's', '木', { 青竹: 10 }, '午後搬到屋簷下，搭一條薄毯');
I('daybed', '竹榻', 'c_day', 'furn', 'm', '木', { 青竹: 16, 木材: 4 }, '涼蓆與小枕，夏天在上頭喝茶、打盹');
I('reed', '葦屏', 'c_reed', 'furn', 's', '木', { 青竹: 6, 木材: 2 }, '葦稈編的矮屏，隔出一角清靜');
I('vegrack', '菜架', 'c_vegrack', 'furn', 's', '土', { 木材: 10 }, '三層架，青菜、蘿蔔、瓜果各就各位');
I('basket', '菜籃', 'c_basket', 'furn', 's', '木', { 青竹: 4 }, '剛從田裡提回來的一籃菜');
I('wine', '酒架', 'c_wine', 'furn', 's', '水', { 木材: 10 }, '橫放著幾罈自家釀的米酒');
I('brazier', '炭盆', 'c_brazier', 'furn', 'lamp', '火', { 木材: 6, 舊鐵料: 1 }, '紅炭暖一屋子，夜裡也有光');
I('lamp_bamboo', '竹燈', 'c_lamp', 'furn', 'lamp', '火', { 青竹: 6 }, '竹篾編的燈罩，影子落在牆上像細雨');
I('lotus_vat', '睡蓮缸', 'c_lotus', 'out', 's', '水', { 木材: 8 }, '大陶缸養著兩朵睡蓮，屋裡屋外都能擺');
I('w_corn', '玉米串', 'c_corn', 'wall', 's', '土', { 木材: 4 }, '秋天收下來的，掛在牆上曬');
I('w_plaque', '竹匾畫', 'c_plaque', 'wall', 's', '木', { 青竹: 5 }, '圓竹匾裡用五穀貼成的一枝花');
I('w_nianhua', '年畫', 'c_nianhua', 'wall', 's', '火', { 木材: 4 }, '年年有餘，邊角被太陽曬得有點捲');
I('fishrack', '曬魚架', 'c_fishrack', 'out', 'm', '水', { 木材: 20 }, '吹一天風、曬三天日頭');
I('cart', '獨輪車', 'c_cart', 'out', 'm', '土', { 木材: 24, 舊鐵料: 2 }, '推過田埂的老車，停著也好看');
I('scarecrow', '稻草人', 'c_scare', 'out', 's', '土', { 木材: 8 }, '戴著舊斗笠守田，麻雀看久了就不怕它');
I('swing', '竹鞦韆', 'c_swing', 'out', 'l', '木', { 青竹: 24, 木材: 8 }, '老竹搭的架子，坐上去吱呀吱呀');
for (const [id, n] of [['w_hang', '鍋鏟掛桿'], ['w_herbs', '草藥與蒜串']]) if (items[id]) items[id].name = n;      // 名字對上畫的東西

// ---- 做一件：付料、進庫房 ----------------------------------------------------------------------------------------------------------------------
const CR = HOME.craft = {}, STY = Object.keys(HOME.STYLES), lvOf = q => STY.indexOf(q.style) + 1;
CR.can = function (id, n) { const q = items[id]; if (!q || q.gift || q.grant || !Object.keys(q.cost).length) return { ok: false, why: '這件做不來' }; if (q.one && HOME.owned(id)) return { ok: false, why: '家裡只要一座；可以搬，也可以升級' }; if (HOME.level('bench') < lvOf(q)) return { ok: false, lock: 1, why: '工房 ' + lvOf(q) + ' 級才做得來' + HOME.STYLES[q.style] + '款' }; const c = {}; for (const k in q.cost) c[k] = q.cost[k] * (n || 1); const m = HOME.short(c); return m.length ? { ok: false, short: m, cost: c, why: '還差' + m.map(e => e[0] + '×' + e[1]).join('、') } : { ok: true, cost: c }; };
CR.make = function (id) { const c = CR.can(id); if (!c.ok) return c; const p = HOME.pay(c.cost); if (!p.ok) return p; HOME.store.add(id, 1); HOME.save(true); XX.emit('homeCrafted', id); return { ok: true }; };
let NB = null;
function saw() {      // 鋸兩下、敲三下
  if (!S.sfx) return; try { AC = AC || new AudioContext(); const t = AC.currentTime, o = AC.destination; if (!NB) { NB = AC.createBuffer(1, AC.sampleRate * .5 | 0, AC.sampleRate); const b = NB.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; } for (const [s, f] of [[0, 1500], [.20, 1150], [.40, 1500]]) { const a = AC.createBufferSource(), g = AC.createGain(), w = AC.createBiquadFilter(); a.buffer = NB; w.type = 'bandpass'; w.frequency.value = f; w.Q.value = 1.4; g.gain.setValueAtTime(.0001, t + s); g.gain.linearRampToValueAtTime(.09, t + s + .08); g.gain.linearRampToValueAtTime(.0001, t + s + .18); a.connect(w); w.connect(g); g.connect(o); a.start(t + s); a.stop(t + s + .2); } for (const s of [.66, .80, .94]) { const q = AC.createOscillator(), g = AC.createGain(); q.type = 'triangle'; q.frequency.setValueAtTime(430, t + s); q.frequency.exponentialRampToValueAtTime(150, t + s + .07); g.gain.setValueAtTime(.0001, t + s); g.gain.exponentialRampToValueAtTime(.16, t + s + .004); g.gain.exponentialRampToValueAtTime(.0001, t + s + .10); q.connect(g); g.connect(o); q.start(t + s); q.stop(t + s + .12); } } catch (e) { /* no audio */ }      // eslint-disable-line no-global-assign
}

// ---- 工房面板 ------------------------------------------------------------------------------------------------------------------------------------
const partsOf = q => { const L = [{ k: q.k, opt: q.opt }]; for (const e of q.kin || []) if (e.k !== 'c_chimney') L.push({ k: e.k, opt: e.opt, x: e.x, z: e.z }); return L; }, SIZE = q => { const k = IN.kinds[q.k], s = q.opt && q.opt.size || k.size || [1, 1]; return '佔 ' + s[0] * 2 + ' × ' + s[1] * 2 + ' 格'; }, CAT = { fac: '設施', furn: '家具', wall: '牆飾', floor: '鋪地', out: '戶外' };
let busy = 0;
K.reg('bench', { seal: '工', title: '工房', fac: 'bench', onOpen() { busy = 0; },
  tabs: () => STY.map((s, i) => [s, HOME.STYLES[s] + '款', HOME.level('bench') < i + 1 ? '工房 ' + (i + 1) + ' 級' : '']),
  list(s) {
    const R = [], lk = HOME.level('bench') < STY.indexOf(s) + 1; for (const c of ['furn', 'wall', 'out', 'floor']) { const L = Object.values(items).filter(q => q.style === s && q.cat === c && !q.fac && !q.gift && Object.keys(q.cost).length); if (!L.length) continue; L.sort((a, b) => (b.made | 0) - (a.made | 0)); R.push({ sec: CAT[c], note: L.length + ' 件' }); for (const q of L) { const n = HOME.store.count(q.id), a = CR.can(q.id); R.push({ key: q.id, name: q.name, parts: partsOf(q), pk: 'it' + q.id, lock: lk ? a.why : '', sub: Object.keys(q.cost).filter(k => q.cost[k] > 0).map(k => k + ' ' + q.cost[k]).join(' ') || '不用材料', cls: lk || a.ok ? '' : 'no', badge: n ? '庫 ' + n : '' }); } }
    if (!R.length) R.push({ empty: HOME.STYLES[s] + '款要等工房升到 ' + (STY.indexOf(s) + 1) + ' 級，那時就畫得出樣子了。' }); return R;
  },
  detail(it) {
    const q = items[it.key], a = CR.can(q.id), n = HOME.store.count(q.id), pl = HOME.placed(q.id), D = { title: q.name, tag: CAT[q.cat] + (q.el ? '・' + q.el : ''), parts: partsOf(q), pk: 'it' + q.id, text: q.text || '', rows: [['大小', SIZE(q)], ['靈韻', '<b>+' + q.aura + '</b>　承載 ' + q.load], ['現有', (pl ? '擺著 ' + pl + ' 件' : '') + (pl && n ? '、' : '') + (n ? '庫房 ' + n + ' 件' : '') || '還沒有']], need: Object.keys(q.cost).filter(k => q.cost[k] > 0).map(k => ({ id: HOME.idOf(k) || k, name: k, n: q.cost[k], have: HOME.have(k) })), btns: [] };
    if (a.lock) { D.note = a.why; return D; } if (!a.ok) { D.note = a.why + (a.short && a.short.some(e => e[0] === '木材' || e[0] === '青竹') ? '。砍柴、砍竹，或向吳貨郎買' : ''); D.bad = true; } if (n) D.btns.push({ t: '去擺放', s: '庫房 ' + n, fn: () => place(q.id) });
    D.btns.push({ t: '做一件', pri: true, off: !a.ok || !!busy, fn: () => { if (busy) return; busy = 1; saw(); K.refresh(); const id = q.id; setTimeout(() => { busy = 0; const r = CR.make(id); if (!r.ok) { say(r.why); K.refresh(); return; } PM.snd('done'); K.stamp('做好了'); K.refresh(); if (!K.on) say(items[id].name + '做好了，收在庫房'); }, 1150); } }); return D;
  } });
function place(id) { const c = items[id].cat; K.close(); if (PM.open('store')) setTimeout(() => { if (PM.on && !PM.hand) { const L = HOME.ui.list(), i = L.findIndex(q => q.item === id); if (i >= 0) HOME.ui.choose(i); else PM.take(id); } }, 30); void c; }
CR.place = place;

// ---- 庫房面板 ------------------------------------------------------------------------------------------------------------------------------------
// 能收進庫房的：收成、花草、食材與木竹石料。裝備、丹藥、任務物品留在行囊
const good = id => { const q = TL.items[id]; if (!q || q.gear || q.dish) return false; const f = XX.farm && XX.farm.crops; if (f && (f[id] || Object.values(f).some(c => c.seed === id))) return true; return q.kind === 'mat' || q.kind === 'use' && (q.buff === 'farm_meal' || q.buff === 'ration') || q.kind === 'treasure'; }, harvest = id => { const f = XX.farm && XX.farm.crops; return !!(f && f[id]) || id === 'spiritFish'; };
HOME.store.accepts = good;
HOME.store.put = function (id, n) { if (!good(id)) return 0; n = Math.min(n, TL.has(id) | 0, HOME.store.cap() - HOME.store.used()); if (n <= 0) return 0; const mx = TL.takeV(id, n); if (!mx) return 0; const k = HOME.store.add(id, n, 1, mx); if (k < n) TL.give(id, n - k); return k; };      // n 不超過空位，所以一定全收得下
HOME.store.get = function (id, n) { n = Math.min(n, HOME.store.count(id, 1)); if (n <= 0) return 0; const mx = HOME.store.takeV(id, n); if (!mx) return 0; TL.give(id, n, mx); return n; };
HOME.store.putAll = function () { let n = 0; for (const id in Object.assign({}, TL.state.bag)) if (harvest(id)) n += HOME.store.put(id, TL.has(id)); return n; };
let q_ = 0, qk = ''; const icon = (id, n, sub, where) => ({ key: where + id, id, where, name: (TL.items[id] || {}).name || id, icon: id, sub, badge: n > 1 ? String(n) : '' });
K.reg('store', { seal: '庫', title: '庫房', fac: 'store', onOpen() { q_ = 0; },
  tabs: () => [['goods', '收成與材料'], ['furn', '家具']],
  list(t) {
    const R = []; if (t === 'furn') { const L = HOME.store.furniture(); if (!L.length) return [{ empty: '還沒有收著的家具。工房做好的、佈置時收納的，都會放在這裡。' }]; R.push({ sec: '收著的家具', note: '不佔收成的格子' }); for (const q of L) R.push({ key: 'f' + q.id, id: q.id, where: 'f', name: q.name, parts: partsOf(items[q.id]), pk: 'it' + q.id, sub: '庫房 ' + q.n, cls: 'ok' }); return R; }
    const L = HOME.store.list(), B = Object.keys(TL.state.bag).filter(id => TL.has(id) > 0 && good(id)).sort((a, b) => harvest(b) - harvest(a)); R.push({ sec: '庫房裡', note: HOME.store.used() + ' / ' + HOME.store.cap() + ' 份' }); if (L.length) for (const q of L) R.push(icon(q.id, q.n, '庫房 ' + q.n, 's')); else R.push({ empty: '庫房還空著。收成放進來，做菜、做家具時會直接取用。' }); R.push({ sec: '身上帶著', note: '點一樣，放進庫房' }); if (B.length) for (const id of B) R.push(icon(id, TL.has(id), '行囊 ' + TL.has(id), 'b')); else R.push({ empty: '身上沒有能收進庫房的東西。' }); return R;
  },
  detail(it) {
    const id = it.id; if (it.where === 'f') { const q = items[id]; return { title: q.name, tag: CAT[q.cat] || '靈田', parts: partsOf(q), pk: 'it' + id, text: q.text || '', rows: [['庫房', HOME.store.count(id) + ' 件'], ['大小', SIZE(q)]], btns: [{ t: '去擺放', pri: true, fn: () => place(id) }] }; }
    const s = HOME.store, a = TL.items[id] || {}, F = XX.farm, inS = it.where === 's' || (qk !== it.key && (q_ = 0, qk = it.key), it.where === 's'), mx = inS ? s.count(id) : TL.has(id) | 0, room = s.cap() - s.used(), n = clamp(q_ || mx, 1, Math.max(1, mx)), rows = [['庫房', s.count(id) + ' 份'], ['行囊', (TL.has(id) | 0) + ' 份']]; if (a.sell && F && F.crops && F.crops[id]) rows.push(['出售', a.sell + ' 文；一天賣超過 ' + s.buyLimit() + ' 份就跌價']);
    const go = (fn, all) => { const k = fn(id, all ? mx : n); if (!k) { say(inS ? '沒有了' : room <= 0 ? '庫房滿了' : '放不進去'); PM.snd('no'); } else PM.snd('store'); q_ = 0; K.refresh(); };
    const d = { title: a.name || id, tag: inS ? '收在庫房' : '身上帶著', icon: id, text: a.desc || '', rows, count: mx > 1 ? { n, max: mx, text: n + ' 份', set: v => { q_ = v; } } : null, btns: [{ t: inS ? '取出' : '放進庫房', s: n + ' 份', pri: true, off: !inS && room <= 0, fn: () => go(inS ? s.get : s.put) }] };
    if (!inS) { if (room <= 0) { d.note = '庫房滿了。升級可以多放一些'; d.bad = true; } if (Object.keys(TL.state.bag).some(harvest)) d.btns.push({ t: '收成全放', off: room <= 0, fn: () => { const k = s.putAll(); say(k ? '放進庫房 ' + k + ' 份' : '沒有收成可放'); PM.snd(k ? 'store' : 'no'); K.refresh(); } }); } return d;
  } });
XX.on('homeStore', () => { q_ = 0; });
XX.onReady(() => { HOME.use('bench_farm', { label: '做家具', prio: .3, fn: () => K.open('bench') }); HOME.use('store_farm', { label: '打開庫房', prio: .3, fn: () => K.open('store') }); }, 'home:craft');
// 物品頁的「用途」：這樣材料做得出哪些家具
if (HOME.cook) { const u0 = HOME.cook.uses; HOME.cook.uses = (id, add) => { u0(id, add); const nm = (TL.items[id] || {}).name, L = Object.values(HOME.items).filter(i => nm && i.cost && i.cost[nm] && HOME.level('bench') >= lvOf(i)).map(i => i.name); if (L.length) add('家具', L.slice(0, 4).join('、') + (L.length > 4 ? ' 等 ' + L.length + ' 件' : '')); }; }
})();
