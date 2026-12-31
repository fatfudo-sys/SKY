// 98-prices.js — 價格的總規則（XX.prices）。說明見 docs/modules/prices.md，檢查用 tools/test-prices.mjs
//   · 1 靈石 = 20 文。
//   · 店裡用銅錢賣的東西，人物也用銅錢收：出價是「任何一天可能出現的最低買價」的八成，交情再好也至少低一文。
//   · 店裡只收靈石的東西，人物照自己的價收，但一樣不超過上面那條線。
//   · 哪裡都不賣的東西，照人物自己的價。
//   最低買價從現有的資料表即時算：鎮上、靈田、丹道四處（行情與銘牌都算最低）、坊市、醫館、人物的攤子（交情最深、談到最低）。
//   青州的店鋪自己照最好的出路往上加價（99-rk-shop-1-list.js），所以不列進來。
const XX = window.XX; if (!XX) return;
const ST = 20, KEEN = .8, LOWEST = .8;      // KEEN：收價是最低買價的幾成；LOWEST：交情最深時的折扣
// 坊市與青州醫館的貨與價（靈石）；99-qz-market.js、99-qz-city.js 用同一張表
const WARES = {
  clinic: [['pill_11', 30], ['pill_12', 70], ['pill_13', 70], ['pill_41', 90], ['pill_14', 260]],
  goods: [['q2_array_stone', 90], ['q2_beast_talisman', 80], ['yh_drill', 260], ['mt_spirit', 60], ['dan_page', 90], ['qi_page', 90], ['tr_38', 170], ['tr_23', 480]],
  city: [['pill_11', 30], ['pill_12', 70], ['pill_13', 70], ['pill_14', 260]]
};
// 散在各模組的單件：靈土花肥、拓脈丹、穿靈鑽（文）
const SINGLE = { fert_spirit: [15, '靈田'], dt_01: [260, '葉郎中'], yh_drill: [300, '吳貨郎'] };
let T = null, Tk = '';
/** 全部的最低買價：{ 物品: { v: 文, coin: 有沒有哪裡收銅錢, who } } */
function lows() {
  const TL = XX.townLife, F = XX.farm, PE = XX.people, D = XX.dan, k = [XX.day ? XX.day.n | 0 : 0, PE ? PE.list.length : 0, D ? 1 : 0, F ? 1 : 0].join(); if (T && Tk === k) return T;
  const o = {}, B = (id, v, coin, who) => { if (!(v > 0)) return; const q = o[id] || (o[id] = { v: Infinity, coin: false, who }); if (v < q.v) { q.v = v; q.who = who; } if (coin) q.coin = true; };
  for (const id in TL && TL.prices || {}) B(id, TL.prices[id], true, '鎮上'); for (const c of Object.values(F && F.crops || {})) if (c.seed) B(c.seed, c.seedCost, true, '靈田'); for (const id in SINGLE) B(id, SINGLE[id][0], true, SINGLE[id][1]);
  for (const w in WARES) for (const [id, p] of WARES[w]) B(id, p * ST, false, w === 'city' ? '青州醫館' : '坊市');
  for (const v in D && D.venues || {}) { const V = D.venues[v], c = V.cur === '文'; for (const w of [].concat(V.mats || [], V.pills || [])) B(w[0], D.lowPrice(v, w[0]) * (c ? 1 : ST), c, V.full || V.n); }
  for (const n of PE ? PE.list : []) for (const [id, p] of (n.listed ? n.listed() : n.shop) || []) B(id, Math.max(1, Math.round(Math.max(1, Math.round(p * (n.haggle || 1))) * LOWEST)) * (n.cash ? 1 : ST), !!n.cash, n.name);
  T = o; Tk = k; return o;
}
const low = id => lows()[id] || null;
/** 人物收一樣東西給多少。price：他自己的價（他用的那種錢）；up：交情加成 1–1.2；cash：他平常用銅錢。回傳 { p, u } */
function offer(id, price, up, cash) {
  const l = low(id), u = cash ? '文' : '靈石', own = Math.round(price * up); if (!l) return { p: own, u };
  const top = Math.max(1, Math.min(Math.ceil(l.v) - 1, Math.floor(Math.floor(KEEN * l.v) * up + 1e-9))); if (l.coin) return { p: top, u: '文' };
  return { p: Math.max(1, Math.min(own, cash ? top : Math.floor(top / ST))), u };
}
/** 同上，換成文 */
const worth = (id, price, up, cash) => { const q = offer(id, price, up, cash); return q.p * (q.u === '文' ? 1 : ST); };
XX.prices = { ST, wares: WARES, single: SINGLE, lows, low, offer, worth };
