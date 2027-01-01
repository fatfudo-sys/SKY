// 98-today.js — 每日次數：四個計數（修行、委託、首領與副本、市集）、一條規則、一個存檔欄位；「今日」面板的內容。docs/modules/today.md
//   XX.today.left(kind, who)  今天還剩幾次（who：每人、每地各算時給名字）　use(kind, who) 記一次，回 true / false　why(kind, who) 滿了的說法，'' ＝還可以
//   XX.today.now()  不會倒退的時鐘（毫秒），採收與靈脈也用它　XX.today.view(sect, esc)、click(a, i)  任務錄「今日」一頁
//   存檔鍵 today：{ m 見過最晚的時刻, k 那一天, n { 'kind' 總數, 'kind:who' 各別 }, b 對時已等了多久 }。過了玩家當地的午夜就清掉 n。
//   裝置的時鐘比 m 早：m 不退，只跟著遊戲時間走；差五分鐘以上、又玩滿十分鐘，就改照裝置的時鐘（事件 todayResync，參數是往回調了幾毫秒），次數照留，到下一個午夜才清。
(() => {
'use strict';
const XX = window.XX; if (!XX || !XX.save) return;
const tryq = f => { try { return f(); } catch (e) { return null; } }, isO = v => !!v && typeof v === 'object' && !Array.isArray(v);
const CN = ['零', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十'];

// g 屬於哪個計數；n 一天總數；each 每一處（每個人）一天幾次；full 滿了怎麼說
const RULE = {
  absorb: { g: 'cult', name: '吸納靈石', n: 10, full: '今日吸納已滿十次，經脈需要歇一歇。' },
  raid:   { g: 'mkt', name: '掠奪', n: 3, each: 1, full: '今日已掠奪三次，各處都加了守備。', fullEach: '這一處今日已掠奪過，庫裡空了。' },
  bet:    { g: 'mkt', name: '下注', each: 1, fullEach: '今日已賭過一次，明日再賭。' },
  riddle: { g: 'mkt', name: '燈謎彩金', each: 1, fullEach: '今日的彩金已領，再猜只當解悶。' }
};
const GROUP = [['cult', '修行'], ['job', '委託'], ['boss', '首領與副本'], ['mkt', '市集']], RESET = '午夜重新計數。';

const keyOf = t => { const d = new Date(t); return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); };
const GAP = 3e5, WAIT = 6e5; let last = null, src = null;
// 對時：等的時間也存檔，分幾次玩一樣算。真的對時只在 tick 裡做，別人算到一半時鐘不會變
function wait(v, dt) { const b = Number.isFinite(v.b) && v.b > 0 ? v.b : 0; v.b = b + dt; if (Math.floor(v.b / 3e4) > Math.floor(b / 3e4)) XX.save.set('today', v); }
function resync(v) {
  const d = Date.now(), by = v.m - d; v.b = 0; if (by <= 0) return; v.m = d; v.k = keyOf(d); XX.save.set('today', v); XX.emit('todayResync', by);
  try { XX.ui.toast('已照裝置現在的時間對時。今日用過的次數照算，午夜重新計數。'); } catch (e) { /* hud */ }
}
function SV() {
  let v = XX.save.get('today', null);
  if (!isO(v)) { v = { m: 0, k: 0, n: {} }; XX.save.set('today', v); }
  if (!isO(v.n)) v.n = {}; if (!Number.isFinite(v.m)) v.m = 0; if (!Number.isFinite(v.k)) v.k = 0;
  const p = performance.now(), d = Date.now(), dt = src === v && last != null ? Math.max(0, p - last) : 0; src = v; last = p;
  if (d >= v.m) { v.m = d; v.b = 0; } else { v.m += dt; if (v.m - d > GAP) wait(v, dt); else v.b = 0; }
  const k = keyOf(v.m); if (k > v.k) { v.k = k; v.n = {}; XX.save.set('today', v); }
  return v;
}
const T = XX.today = {
  RULE, RESET, now: () => SV().m, day: () => SV().k,
  used(kind, who) { return SV().n[who == null ? kind : kind + ':' + who] | 0; },
  left(kind, who) { const r = RULE[kind]; if (!r) return Infinity; let n = Infinity; if (r.n) n = r.n - T.used(kind); if (r.each && who != null) n = Math.min(n, r.each - T.used(kind, who)); return Math.max(0, n); },
  why(kind, who) { const r = RULE[kind]; if (!r || T.left(kind, who) > 0) return ''; return (r.n && T.used(kind) >= r.n ? r.full : r.fullEach || r.full) + RESET; },
  use(kind, who) { if (T.left(kind, who) < 1) return false; const v = SV(); v.n[kind] = (v.n[kind] | 0) + 1; if (who != null) v.n[kind + ':' + who] = (v.n[kind + ':' + who] | 0) + 1; XX.save.set('today', v); XX.emit('todayUse', kind, who); return true; },
  // 多久之後（分鐘）→ 一句話
  span(ms) { const m = Math.max(1, Math.ceil(ms / 6e4)); return m < 60 ? m + ' 分鐘' : Math.floor(m / 60) + ' 小時' + (m % 60 ? ' ' + (m % 60) + ' 分' : ''); }
};
if (XX.EVENTS) for (const e of ['todayUse', 'todayResync']) if (!XX.EVENTS.includes(e)) XX.EVENTS.push(e);

// ---------------------------------------------------------------------------------------------
// 「今日」面板：任務錄的一頁
// ---------------------------------------------------------------------------------------------
const num = (left, max) => left + '/' + max, btn = (a, i, t) => '<button data-a="' + a + '" data-i="' + (i || '') + '">' + t + '</button>';
const saved = (key, k) => { const v = XX.save.get(key, null); return isO(v) && v.day === k ? v : null; };
// 別處自己有每日次數的活動：只讀出來，次數由它們自己管
function others(k) {
  const o = { cult: [], job: [], boss: [], mkt: [] }, add = (g, name, left, max, note) => { if (max > 0) o[g].push([name, Math.max(0, left), max, note || '']); };
  const main = (tryq(() => XX.townLife.state.main) | 0) >= 1, joined = !!tryq(() => XX.townLife.joined()), ppl = tryq(() => XX.people.state), pd = ppl && ppl.day === k && isO(ppl.d) ? ppl.d : {}, qz = !!tryq(() => XX.ch2World.state.chapter >= 1);
  if (joined) add('cult', '桑榆聚氣', pd.juqi ? 0 : 1, 1, '洗靈池・十分鐘內打坐進境 ×1.5');
  if (qz && tryq(() => XX.people.of('霍青崖')) && tryq(() => XX.realm.state().i.r >= 2)) add('job', '霍青崖的懸賞', pd.hb && pd.hb.done ? 0 : 1, 1, '一天一張牌子');
  if (tryq(() => XX.home.level('guest') > 1)) { const c = tryq(() => XX.home.guest.cap()); if (c) add('job', '會客亭收購', c.left, c.max, '今日還能換的靈石'); }
  if (main) for (const [id, nm] of [['mole', '田鼠鬧秋'], ['hare', '比獵兔']]) { const n = tryq(() => XX.hd.left(id)); if (n != null) add('job', nm, n, XX.hd.CAP, '謝禮，領滿後純玩'); }
  if (joined) { const v = saved('fieldPest', k); for (const a of Object.values(tryq(() => XX.pest.areas) || {})) if (a && a.name && (!a.qz || qz)) add('job', a.name + '除蟲', 3 - ((v && v.n && v.n[a.id]) | 0), 3, '整份謝禮，之後三成'); }
  if (main && tryq(() => XX.intrude.enabled())) { const v = saved('intrude', k); add('boss', '擊退入侵妖物', 3 - ((v && v.n) | 0), 3, '整份謝禮'); }
  if (qz) { const v = saved('fort', k); add('boss', '汴河寨守寨', 3 - ((v && v.n) | 0), 3, '整份謝禮，之後兩成半'); }
  if (qz && XX.fuben) for (const D of tryq(() => XX.fuben.list()) || []) { const q = tryq(() => XX.fuben.quote(D, 0)); if (q) add('boss', D.name, q.fresh ? 1 : 0, 1, '今日首通，之後減半'); }
  return o;
}
// 能下注、能猜燈謎的人：宗門的人入門後才列，青州的人到了青州才列
const folk = f => { const jo = !!tryq(() => XX.townLife.joined()), qz = !!tryq(() => XX.ch2World.state.chapter >= 1); return (XX.people ? XX.people.list : []).filter(n => (n.area === 'sect' ? jo : n.area !== 'city' || qz) && (!n.where || tryq(n.where)) && f(n)); };
function names(L, kind, esc) { const no = L.filter(n => T.left(kind, n.name) > 0), yes = L.length - no.length; return '<em>' + (no.length ? '還可以找：' + esc(no.slice(0, 12).map(n => n.name).join('、') + (no.length > 12 ? ' 等 ' + no.length + ' 人' : '')) : '今日都已找過。' + RESET) + (yes && no.length ? '\n已找過 ' + yes + ' 人' : '') + '</em>'; }
T.view = function (sect, esc) {
  const v = SV(), o = others(v.k), R = XX.realm, st = R && R.ready && R.state(), Q = XX.qzForage, W = XX.ch2World, qz = !!(W && Q && W.state.chapter >= 1), own = { cult: '', job: '', boss: '', mkt: '' };
  const mid = new Date(v.m); mid.setHours(24, 0, 0, 0);
  if (st && st.i) { const n = T.left('absorb'), p = R.absorbPrice ? R.absorbPrice() : 0; own.cult += sect({ name: '吸納靈石　' + num(n, RULE.absorb.n) }, '<em>' + (n ? '一次 ' + p + ' 靈石・身上 ' + (XX.player.stones | 0) : esc(RULE.absorb.full + RESET)) + '</em>', n ? btn('td-absorb', '', '吸納') : ''); }
  if (qz) {
    own.mkt += sect({ name: '掠奪敵對據點　' + num(T.left('raid'), RULE.raid.n) }, '<em>' + (T.left('raid') ? '親自到庫房前，打退守衛。每處一天一次。' : RULE.raid.full + RESET) + '</em>');
    for (const id of Q.raids()) { const w = Q.raidWhy(id), n = W.NODES[id]; own.mkt += sect({ name: '　' + n.name }, '<em>' + esc(w || '靈石 ' + Q.pay(id) + '・守衛三人') + '</em>', w ? '' : btn('td-raid', id, '前往')); }
  }
  if (XX.dao) { const d = XX.dao.view(); own.cult += sect({ name: '道韻　今日得 ' + d.today }, '<em>' + esc(d.today >= d.limit ? '今日所得已多，再做只添一點。' + RESET : (d.twice > 0 ? '今天頭 ' + XX.dao.TU.twice + ' 分鐘加倍，還有 ' + Math.ceil(d.twice) + ' 分。' : '做得越久，得的越多。') + (d.pool > 0 ? '打坐與自動還能好好積 ' + Math.ceil(d.pool) + ' 分。' : '打坐與自動今日已滿，只添一點。')) + '</em>'); }
  const B = folk(n => n.dan || n.forge), F = folk(n => n.duel && n.duel[2]), G = folk(n => n.game === 'riddle');
  if (B.length) own.mkt += sect({ name: '煉丹、煉器下注　' + num(B.filter(n => T.left('bet', n.name) > 0).length, B.length) + ' 人' }, names(B, 'bet', esc));
  if (F.length) own.mkt += sect({ name: '比試下注　' + num(F.filter(n => T.left('bet', n.name) > 0).length, F.length) + ' 人' }, names(F, 'bet', esc));
  if (G.length) own.mkt += sect({ name: '燈謎彩金　' + num(G.filter(n => T.left('riddle', n.name) > 0).length, G.length) + ' 人' }, names(G, 'riddle', esc));
  let h = '<p>' + (v.m - Date.now() > GAP ? '裝置的時間比上次記下的早。再玩 ' + T.span(WAIT - (v.b || 0)) + '，就改照裝置現在的時間；用過的次數照算。' : '距離午夜還有 ' + T.span(mid - v.m) + '，到時一起重新計數。') + '</p>';
  for (const [g, nm] of GROUP) { const L = o[g].map(r => sect({ name: r[0] + '　' + num(r[1], r[2]) }, '<em>' + esc(r[1] ? r[3] : '今日已滿。' + RESET) + '</em>')).join(''); if (own[g] || L) h += '<h3>' + nm + '</h3>' + own[g] + L; }
  if (qz) {
    const L = W.veins(); h += '<h3>不計次數的進帳</h3>';
    if (L.length) { const s = L.reduce((a, q) => a + q.st, 0); h += sect({ name: '靈脈　' + s + ' 靈石' }, '<em>' + esc(L.map(q => q.name + ' ' + q.st + '/' + q.max).join('、')) + '\n每處每小時 ' + W.VEIN.rate + '，最多存 ' + W.VEIN.hours + ' 小時</em>', s ? btn('td-veins', '', '收取') : ''); }
    h += Q.harvests().map(id => { const ms = W.harvestLeft(id); return sect({ name: '採收・' + W.NODES[id].name }, '<em>' + (ms > 0 ? '再生中，還要 ' + T.span(ms) : '可以採收') + '</em>', ms > 0 ? '' : btn('td-harv', id, '前往')); }).join('');
  }
  return h;
};
/** 回 true ＝關掉任務錄 */
T.click = function (a, i) {
  if (a === 'td-absorb') { XX.realm.absorbStones(); return false; }
  if (a === 'td-veins') { XX.ch2World.collectVeins(); return false; }
  if (a === 'td-raid' || a === 'td-harv') { XX.qzForage.go(i, a === 'td-raid' ? 'raid' : 'harv'); return true; }
  return false;
};
let t = 0; XX.reg('tick', dt => { if ((t += dt) < 1) return; t = 0; if (XX.state === 'title') return; const v = SV(); if (v.b >= WAIT) resync(v); }, 'today');
})();
