// 92-a-stars.js — 材料的星等：哪些東西有星、從哪裡來、怎麼合、怎麼自動挑（docs/modules/craft.md §2）
//   XX.stars { able, isPill, mix, tag, label, short, avg, sum, pick, combine, combineInfo, drop, treasure, MAX }
//   數量與成色記在行囊（TL.state.vr，見 84-a-variants.js）；這裡只管規則。採集與農作的星＝那一次的品質（下品～極品＝0～3 星）。
const XX = window.XX, TL = XX && XX.townLife, VR = XX && XX.vr, CD = XX && XX.craftData; if (!TL || !VR || !CD) return;
const ITEMS = TL.items, MAX = 3, N3 = ['素', '一', '二', '三'];
if (Array.isArray(XX.EVENTS)) for (const e of ['starsCombined']) if (!XX.EVENTS.includes(e)) XX.EVENTS.push(e);

// ---- 哪些有星、哪些有紋 ----
const NO = /^(seed_|it_|q2_|dt_|yh_|mt_(sand|spirit|soul)$|fert_|(dan|qi)_page$|wood$|ration$|qingcha$|oldCoin$|antiqueCoin$)/;
const PILLS = new Set(); for (const r of CD.RECIPES) if (r.type === 'alchemy' && !r.tool) PILLS.add(r.out);
const isPill = id => PILLS.has(id);
const able = id => { const it = ITEMS[id]; return !!it && !it.gen && (it.kind === 'mat' || it.kind === 'treasure') && !NO.test(id) && !isPill(id); };
VR.allow = (id, k) => (isPill(id) ? true : able(id) && k[0] !== 'p');
/** 早先存進去、現在認得出是不該有成色的，一律當素品 */
function prune() { const v = TL.state && TL.state.vr; if (!v) return; for (const id in v) if (ITEMS[id]) { for (const k in v[id]) if (!VR.allow(id, k)) delete v[id][k]; if (!VR.sum(v[id])) delete v[id]; } }

// ---- 看 ----
const mix = id => TL.mix(id);
/** 接在名字後面的記號：材料「★★」、丹藥「・二紋」「・完美鋒芒」；素品是空字串 */
function tag(id, k) {
  k = VR.keyOf(k); if (k === '0') return ''; if (isPill(id)) return k[0] === 'p' ? '・完美' + (XX.pills ? XX.pills.bonusName(k) : '') : '・' + N3[+k] + '紋';
  return ' ' + '★'.repeat(VR.star(k));
}
const label = (id, k) => (ITEMS[id] ? ITEMS[id].name : id) + tag(id, k);
const short = (id, k) => { k = VR.keyOf(k); return isPill(id) ? (k === '0' ? '無紋' : k[0] === 'p' ? '完美' + (XX.pills ? XX.pills.bonusName(k) : '') : N3[+k] + '紋') : k + ' 星'; };
/** 一爐用料的平均星等：L＝[[id, 份數成色表]…]，不分星的材料不算進去 */
function avg(L) { let n = 0, s = 0; for (const [id, m] of L) { if (!able(id)) continue; for (const k in m) { n += m[k]; s += m[k] * VR.star(k); } } return n ? s / n : 0; }

// ---- 自動選料：mode 'low' 先用低星、'high' 先用高星 ----
const pick = (id, n, mode) => VR.pull(TL.has(id), TL.state.vr[id], n, mode === 'high' ? 'high' : 'low');

// ---- 三合一：三份同星 → 一份高一星，付少許靈石 ----
const COST = [0, 1, 3, 8];                                             // 合出 1／2／3 星，每份基本靈石
const worth = id => Math.max(1, Math.min(6, Math.round(((ITEMS[id] && ITEMS[id].sell) || 6) / 20)));      // 越貴重的材料，合起來越費靈石
function combineInfo(id, star) {
  star = star | 0; if (!able(id) || star < 0 || star >= MAX) return { ok: false, reason: star >= MAX ? '已是三星' : '這種東西沒有星等', max: 0, stones: 0 };
  const have = mix(id)[star] | 0, stones = COST[star + 1] * worth(id), ps = XX.player.stones | 0, max = Math.min(Math.floor(have / 3), Math.floor(ps / stones));
  return { ok: max > 0, reason: have < 3 ? '要三份 ' + star + ' 星的' + ITEMS[id].name + '（現有 ' + have + '）' : max < 1 ? '靈石不足（需 ' + stones + '）' : '', have, max, stones, to: star + 1 };
}
function combine(id, star, n) {
  const c = combineInfo(id, star); if (!c.ok) return c; n = Math.max(1, Math.min(c.max, n | 0 || 1));
  if (!TL.take(id, 3 * n, String(star | 0))) return { ok: false, reason: '材料不足' };
  XX.combat.addStones(-c.stones * n); TL.give(id, n, c.to); XX.emit('starsCombined', id, c.to, n); return { ok: true, id, to: c.to, n, stones: c.stones * n };
}

// ---- 來源：妖物越強、秘境越深，星等越高 ----
const roll = p => { const r = Math.random(); let s = 0; for (let i = 2; i >= 0; i--) { s += p[i]; if (r < s) return i + 1; } return 0; };      // p＝[一星, 二星, 三星] 的機會
const DROP = { normal: [.12, .02, 0], elite: [.42, .15, .03], boss: [.5, .37, .13] }, TREASURE = [[.3, .08, 0], [.38, .16, .04], [.4, .3, .1], [.32, .4, .2]];
const drop = e => roll(DROP[e && e.boss ? 'boss' : e && e.elite ? 'elite' : 'normal']);
const treasure = tier => roll(TREASURE[Math.max(0, Math.min(3, tier | 0))]);

XX.stars = { MAX, able, isPill, mix, tag, label, short, avg, sum: VR.sum, pick, combine, combineInfo, drop, treasure, prune, odds: { DROP, TREASURE } };
XX.onReady(prune, 'stars.prune'); XX.on('saveModeChanged', prune);
