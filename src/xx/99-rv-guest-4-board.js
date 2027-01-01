// 99-rv-guest-4-board.js — 會客亭（四）：訂單架。誰託了什麼、要多少、給什麼；攢到幾張看亭子幾級（二級 1、三級 2、四級 3）。
//   · 只要做得出來的：田的品級種得到的作物、會做的菜、常見的山貨。不過期、不處罰；每天可以換一張。
//   · 靈石一天有上限（玄 60、地 120、天 180），滿了折成銅錢與種子。寄雲鶴在院裡，報酬多一成；料的星級高也多給。
//   XX.home.guest：orders()、orderOf(名字)、deliver(i)、swap(i)、cap()、make()（試驗用）。
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, V = H && H.guest; if (!V || !V.mem || !H.panel) return;
const TL = () => XX.townLife, F = () => XX.farm, G = () => XX.saga, rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, tryq = (f, d) => { try { return f(); } catch (e) { return d; } }, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), day = () => XX.day && XX.day.n | 0;
const it = id => TL().items[id] || {}, nm = id => it(id).name || id, say = t => XX.ui.toast(t), snd = n => tryq(() => H.place.snd(n)), tierNo = () => ({ di: 2, tian: 3 })[H.state().tier] || 1, CAP = [0, 60, 120, 180];
const slots = V.slots = () => clamp(H.level('guest') - 1, 0, 3), EVERY = 4;      // 每四個時刻多一張，直到滿
V.cap = () => { const m = V.mem(); if (m.sday !== day()) { m.sday = day(); m.st = 0; } return { max: CAP[tierNo()], left: Math.max(0, CAP[tierNo()] - (m.st | 0)) }; };

// ---- 誰要什麼：[東西, 最少, 最多, 緣由] -------------------------------------------------------------------------------------------------------------------------
const WANT = {
  沈嬸: [['crop_veg', 6, 10, '巷子裡要辦流水席，青菜不夠。你種的那個甜，大家都認得。'], ['crop_rice', 6, 9, '祠堂要熬臘八粥。別人的米也行，可是我想用你種的。'], ['dish_congee', 2, 3, '族長這幾天沒胃口，就念著一碗粥。我熬的他說太稠。'], ['honeysuckle', 4, 6, '孩子們嗓子疼，熬點金銀花水給他們喝。']],
  許大娘: [['crop_wheat', 6, 10, '磨坊的石磨修好了，頭一批麵，總得有好麥子開磨。'], ['crop_yam', 4, 7, '我家那口子說你種的薯比我的甜。我不信，拿來比一比。'], ['mint', 5, 8, '薄荷掛在牛棚，蚊子少一半。牛託我謝謝你。'], ['dish_yam', 2, 3, '下田的人手裡要有點熱的。你烤的薯，涼了也好吃。']],
  蘇清荷: [['tr_01', 3, 5, '藥櫃見底了。這個月練劍受傷的師弟，比上個月多三個。'], ['honeysuckle', 6, 9, '要熬一大鍋清熱的湯，外門每個人都喝一碗。'], ['herb', 6, 10, '艾草用來灸。越陳越好，不過新鮮的我可以自己放。'], ['dish_broth', 1, 2, '小安不肯喝藥。我想，做成湯他就不會發現了。'], ['tr_11', 1, 2, '有位師叔心神不寧，要一味清心的引子。']],
  林岫: [['crop_firefruit', 2, 4, '師父從前愛吃這個。我想放一碟在她的位子上。'], ['mint', 4, 6, '守夜的時候含一片，不會睏。幫師弟們一起拿。'], ['dish_mintcake', 2, 3, '新來的小師妹想家。她說她家那邊，夏天吃涼糕。'], ['crop_peach', 2, 3, '我答應過一個孩子，贏了就請他吃仙桃。']],
  田七: [['herb', 8, 12, '拿來鋪苗床，蟲不敢爬。我自己那片，被我鋪完了。'], ['tr_01', 3, 5, '上面要的數目我少報了一格……就一格！幫我補上好不好？'], ['crop_yam', 4, 6, '藥田旁邊挖了個坑，晚上想烤薯，坑有了，薯沒有。'], ['tr_02', 1, 2, '有人不信園子裡種得出百年參，我說我認識一個人。']],
  梅婆婆: [['honeysuckle', 5, 8, '編一道花籬。剪下來的枝我插回去，明年還你一片。'], ['crop_peach', 2, 4, '有個人牙不好，偏愛吃桃。要軟一點的。'], ['mint', 4, 7, '花圃角落空著一塊。種點聞得到、看不太見的東西。'], ['dish_wine', 1, 1, '月圓的時候，要有一點酒。一點就好。']],
  柳拂衣: [['crop_veg', 6, 9, '山裡的兔子生了十一隻。母兔說，她不好意思開口。'], ['crop_wheat', 6, 9, '過冬的鳥要經過這裡，我想在崖上撒一些。'], ['spiritFish', 2, 3, '有隻水獺受傷了，游不快。牠說牠以後會還。'], ['crop_yam', 4, 6, '楓谷的野豬答應不下山，條件是十條薯。我講到這個數。']],
  墨長老: [['mint', 4, 6, '夾在書裡防蠹。別告訴別人老夫用的是薄荷，他們以為是法術。'], ['crop_rice', 5, 8, '要熬漿糊補書。好書要用好米，將就不得。'], ['dish_mintcake', 1, 2, '方遠看書看到睡著，得有點東西讓他醒過來。'], ['tr_11', 1, 2, '老夫想畫青蓮，畫了十年都不像。擺一株在桌上看看。']]
};
const DISHV = { 1: 12, 2: 26, 3: 52, 4: 95 };
function maxTier() { return tryq(() => F().plots.reduce((a, p) => p.home ? Math.max(a, p.tier) : a, 1), 1); }
const can = q => { const id = q[0], c = tryq(() => F().CROPS[id], null); if (!it(id).name) return false; if (c) return c.tier <= maxTier(); if (id.startsWith('dish_')) return !!(H.cook && H.cook.taught(id) && H.owned('stove_farm') && H.level('stove') >= H.cook.get(id).lv); return true; };
// 值多少：市價與下的工夫（田要長多久、菜要幾樣料）
function worth(id, n) { const c = tryq(() => F().CROPS[id], null); if (c) { const q = (c.qty[0] + c.qty[1]) / 2; return { coin: (it(id).sell || 4) * n, work: c.growSec * n / q / 60 }; } if (id.startsWith('dish_')) { const d = H.cook.get(id); let w = 4, m = 0; for (const k in d.need) { const i = H.idOf(k), v = worth(i, d.need[k]); w += v.work; m += v.coin; } return { coin: Math.max(m * 1.15, DISHV[d.lv] || 12) * n, work: w * n }; } return { coin: (it(id).sell || 8) * n, work: 7 * n }; }
const SEEDS = [['seed_honeysuckle', 2], ['seed_tr01', 2], ['seed_peach', 1], ['seed_firefruit', 1], ['seed_tr02', 1], ['fert_spirit', 1]];
V.make = function (not) {
  const m = V.mem(), who = V.ROSTER.filter(p => V.avail(p) && !m.ord.some(o => o.p === p.name) && p.name !== not), R = []; for (const p of who) for (const q of WANT[p.name] || []) if (can(q) && !m.ord.some(o => o.id === q[0]) && !(m.last || []).includes(p.name + q[0])) R.push([p, q]); if (!R.length) { if ((m.last || []).length) { m.last = []; return V.make(not); } return null; }
  const [p, q] = R[rnd() * R.length | 0], n = q[1] + (rnd() * (q[2] - q[1] + 1) | 0), v = worth(q[0], n), k = WANT[p.name].indexOf(q), g = rnd() < .45 ? SEEDS[rnd() * (maxTier() > 1 ? 6 : 2) | 0] : null;
  m.last = [p.name + q[0]].concat(m.last || []).slice(0, 6); return { p: p.name, id: q[0], n, w: k, c: Math.max(6, Math.round(v.coin * 1.25)), s: clamp(Math.round(7 + v.work * .55), 8, 36), g: g ? g[0] : '', gn: g ? g[1] : 0, b: 4 };
};
const tidy = () => { const m = V.mem(); m.ord = m.ord.filter(o => o && V.who(o.p) && it(o.id).name && o.n > 0); return m; };
let nT = 0; function grow() {      // 亭子不在、或不在家，也照樣慢慢攢；不會少
  const m = tidy(), L = slots(), t = V.clock(); if (!L) return; if (m.next == null || m.next - t > EVERY + .5) m.next = m.ord.length ? t + EVERY : t; let ch = 0; while (m.ord.length < L && t >= m.next) { const o = V.make(); if (!o) { m.next = t + 1; break; } o.new = 1; m.ord.push(o); m.next = Math.max(m.next + EVERY, t - EVERY * 2); ch = 1; } if (m.ord.length >= L) m.next = t + EVERY; if (ch) { H.save(); H.panel.refresh(); }
}
V.orders = () => { grow(); return V.mem().ord; }; V.orderOf = n => V.orders().find(o => o.p === n) || null; V.grow = grow;
const bird = () => tryq(() => H.beast.val('send'), 0) || 0;
V.pay = function (o, star) { const c = V.cap(), k = 1 + bird(), s0 = Math.round(o.s * k), s = Math.min(s0, c.left), co = Math.round(o.c * k * (1 + .08 * (star || 0)) + (s0 - s) * 1.5); return { s, c: co, full: s < s0, bird: k > 1 }; };
const why = o => (WANT[o.p] && WANT[o.p][o.w] || [])[3] || '家裡用得上。', have = o => H.have(o.id);
V.deliver = function (o) {
  const m = V.mem(), i = m.ord.indexOf(o); if (i < 0) return { ok: false, why: '這張已經交了' }; const r = H.pay({ [o.id]: o.n }); if (!r.ok) return r; const v = V.pay(o, r.star); m.ord.splice(i, 1); m.st = (m.st | 0) + v.s; m.n = (m.n | 0) + 1; if (m.next == null || m.next < V.clock()) m.next = V.clock() + EVERY;
  if (v.s) XX.combat.addStones(v.s); TL().addCoins(v.c); if (o.g && it(o.g).name) TL().give(o.g, o.gn); tryq(() => G().addBond(o.p, null, 'errand')); H.save(true); tryq(() => XX.combat.save()); XX.emit('guestOrder', o); return { ok: true, v, got: [v.s ? '靈石 ' + v.s : '', '銅錢 ' + v.c + ' 文', o.g ? nm(o.g) + '×' + o.gn : ''].filter(Boolean).join('、') };
};
V.canSwap = () => V.mem().swap !== day();
V.swap = function (o) { const m = V.mem(), i = m.ord.indexOf(o); if (i < 0 || !V.canSwap()) return false; const q = V.make(o.p); if (!q) return false; m.swap = day(); q.new = 1; m.ord[i] = q; H.save(); return q; };
const THANK = { 沈嬸: '「這麼多！夠了夠了。你自己也留點。」', 許大娘: '「哎唷，這個好！我都捨不得拿去用了。」', 蘇清荷: '「幫大忙了。」她仔細點過一遍，在小冊子上打了一個勾，畫得很圓。', 林岫: '「多謝。」她雙手接過，抱得很緊，像抱著劍。', 田七: '「你是我的恩人！種田的恩人！」', 梅婆婆: '「好，好。這個人情，我記在花上。」', 柳拂衣: '「牠們說謝謝。……很多聲，你聽不見，我替你數了。」', 墨長老: '「嗯，品相不錯。」墨長老收進袖子裡，也不知那袖子怎麼裝得下。' };
V.orderTalk = function (g, o, menu) {
  const h = have(o), ok = h >= o.n, v = V.pay(o); o.new = 0; return V.dlg(g, '「' + why(o) + '」\n要：' + nm(o.id) + '×' + o.n + '（現有 ' + h + '）\n謝禮：' + [v.s ? '靈石 ' + v.s : '', '銅錢 ' + v.c + ' 文', o.g ? nm(o.g) + '×' + o.gn : ''].filter(Boolean).join('、'), [
    { label: '交給' + (/嬸|娘|婆/.test(g.p.name) ? '她' : '對方'), pri: ok, disabled: !ok, reason: '還不夠', note: ok ? '' : '還差 ' + (o.n - h), act: () => { const r = V.deliver(o); if (!r.ok) { say(r.why); return null; } snd('done'); say('獲得 ' + r.got); return menu(g, THANK[o.p] || '「多謝。」'); } }, { label: '改天再給', act: () => menu(g, '「不急，有了再說。」') }]);
};

// ---- 面板 -------------------------------------------------------------------------------------------------------------------------------------------------------
const rowNeed = o => [{ id: o.id, name: nm(o.id), n: o.n, have: have(o) }];
H.panel.reg('guest', { seal: '客', title: '會客亭', fac: 'guest', cols: 3, list() {
  const L = V.orders(), n = slots(), R = [], here = V.now(), c = V.cap(); if (!n) R.push({ empty: '架子還空著。會客亭升到二級，就有人來託你張羅東西。' }); else {
    R.push({ sec: '託付 ' + L.length + ' / ' + n, note: '今天還能賺靈石 ' + c.left }); L.forEach((o, i) => { const h = have(o), ok = h >= o.n; R.push({ key: 'o' + i, o, name: nm(o.id) + '×' + o.n, icon: o.id, sub: ok ? '可以交了' : h + ' / ' + o.n, cls: ok ? 'ok' : 'no', badge: V.who(o.p).seal, fresh: !!o.new }); }); if (!L.length) R.push({ empty: '都辦妥了。過一陣子又會有人託你。' }); }
  const W = V.ROSTER.filter(p => V.mem().met[p.name]); if (W.length) R.push({ sec: '來過的客人', note: here.length ? '現在：' + here.join('、') : '' }); for (const p of W) { const q = V.here(p.name); R.push({ key: 'p' + p.id, p, name: p.name, sub: q ? q.st === 'sit' ? '在亭裡喝茶' : '在院子裡' : p.title, cls: q ? 'ok' : '', badge: '', snap: px => seal(p, px), pk: 'gst_' + p.id }); } return R; },
  detail(q) {
    if (q.p) { const b = tryq(() => G().bond(q.p.name), 0) | 0, h = q.p.hours, H_ = v => ['子夜', '寅時', '清早', '上午', '正午', '午後', '黃昏', '入夜', '深夜'][Math.round(v / 3)], like = [...new Set((WANT[q.p.name] || []).map(e => e[0]))]; return { title: q.p.name, tag: q.p.title, snap: px => seal(q.p, px), pk: 'gst_' + q.p.id, text: V.here(q.p.name) ? '人就在院子裡，去打聲招呼吧。' : '有空就來，沒空就不來，不必等。', rows: [['交情', '<b>' + b + '</b>'], ['常來', H_(h[0]) + '到' + H_(h[1])], ['常託', like.map(i => esc(nm(i))).join('、')]] }; }
    const o = q.o; if (!o) return { title: '' }; const v = V.pay(o), ok = have(o) >= o.n, dish = o.id.startsWith('dish_'), crop = tryq(() => F().CROPS[o.id], null); o.new = 0;
    return { title: nm(o.id) + '×' + o.n, tag: o.p + '所託', icon: o.id, pk: o.id, html: '<p>「' + esc(why(o)) + '」</p><p style="color:#26221e">謝禮　' + [v.s ? '<b style="color:#2b6a56">靈石 ' + v.s + '</b>' : '', '銅錢 ' + v.c + ' 文', o.g ? esc(nm(o.g)) + '×' + o.gn : ''].filter(Boolean).join('、') + '</p>', rows: [v.full ? ['備註', '今天的靈石領滿了，其餘折成銅錢'] : null, v.bird ? ['寄雲鶴', '代為送去，謝禮多一成'] : null, ['哪裡有', dish ? '自家灶房煮' : crop ? '自家田裡種' : '湖渠裡捕']].filter(Boolean), need: rowNeed(o), note: ok ? '' : '不急，沒有期限', btns: [{ t: '換一張', s: V.canSwap() ? '今天可換一次' : '今天換過了', off: !V.canSwap(), fn() { const n = V.swap(o); if (!n) { snd('no'); return; } snd('put'); H.panel.refresh(); } }, { t: '交付', pri: true, off: !ok, fn() { const r = V.deliver(o); if (!r.ok) { snd('no'); say(r.why); return; } snd('done'); H.panel.stamp('辦妥了'); say(o.p + '收下了。獲得 ' + r.got); H.panel.refresh(); } }] };
  }, foot: () => '' });
// 名帖：一張小箋，一個字
function seal(p, px) { const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), s = px / 150; g.scale(s, s); g.translate(75, 75); g.rotate(-.03); g.fillStyle = 'rgba(60,40,20,.20)'; g.fillRect(-37, -55, 78, 116); const gr = g.createLinearGradient(0, -58, 0, 58); gr.addColorStop(0, '#f8efd8'); gr.addColorStop(1, '#ead9b4'); g.fillStyle = gr; g.fillRect(-40, -58, 80, 116); g.strokeStyle = 'rgba(150,110,50,.65)'; g.lineWidth = 1.4; g.strokeRect(-35, -53, 70, 106); const I = { 沈: '#4a5f86', 許: '#8a6440', 蘇: '#2f8a7a', 林: '#7a8792', 田: '#6d8a3c', 梅: '#b04a5c', 柳: '#a8783a', 墨: '#33302c' }[p.seal] || '#6b5a40'; g.fillStyle = I; g.font = '400 54px "Kaiti TC","STKaiti","KaiTi","BiauKai","TW-Kai",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.seal, 0, -10); g.fillStyle = '#b5301f'; g.fillRect(13, 27, 17, 17); g.fillStyle = '#f7ead0'; g.font = '400 13px "Kaiti TC","STKaiti","KaiTi",serif'; g.fillText('客', 21.5, 36); return c; }
const ready = () => V.mem().ord.filter(o => have(o) >= o.n).length;
XX.onReady(() => H.use('guest_home', { label: () => { const n = slots() ? ready() : 0; return n ? '看訂單・' + n + ' 張可交' : slots() ? '看訂單' : '會客亭'; }, prio: .25, r: 2.1, when: () => V.calm(), fn: () => H.panel.open('guest') }), 'guest:board');
IN._on.push({ tick(dt) { if (!H.isHome() || (nT -= dt) > 0) return; nT = 3; if (V.obj()) grow(); } });
XX.on('interiorEnter', () => { if (!H.isHome() || !slots()) return; nT = 1; });
})();
