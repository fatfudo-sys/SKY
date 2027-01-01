// 99-rw-tian-1-table.js — 天階的飯桌：望虹樓的秦娘子教「雲夢團圓席」，在家開席請客。
//   · 灶房五級、會做靈芝素宴或青蓮羹之後，秦娘子才肯教（一次，不收錢）。
//   · 家裡有客人時，客人的選項裡多「開席請客」：用掉一份團圓席，在場的客人每位算一起吃過飯（親密度照 53-ren.js 的 feast，越熟加得越少），自己也吃到；同住的道侶一起坐下，算今天一起吃過飯。每個遊戲日一席。
//   XX.home.feast：ok()、serve()
(() => {
'use strict';
const XX = window.XX, H = XX && XX.home, V = H && H.guest, C = H && H.cook; if (!V || !C || !C.get('dish_feast')) return;
const TL = () => XX.townLife, tryq = (f, d) => { try { return f(); } catch (e) { return d; } }, say = t => { try { XX.ui.toast(t); } catch (e) { /* hud */ } }, day = () => XX.day ? XX.day.n | 0 : 0, ID = 'dish_feast', leave = t => ({ label: t || '好', leave: true, act: () => null });
C.innTeach = function (ch, dlg, back) {
  if (C.taught(ID)) return; const lv = H.level('stove'), w = !H.owned('stove_farm') ? '家裡要先有灶' : lv < 5 ? '灶房要五級' : !(C.known('dish_lingzhi') || C.known('dish_lotus')) ? '先會做一道四級菜' : '';
  ch.push({ label: '學做雲夢團圓席', disabled: !!w, reason: w, note: w, act: () => dlg('「我教你可以，先答一題。」秦娘子把算盤一推，「團圓席十八樣，最要緊的是哪一樣？」', [
    { label: '坐下來的人', pri: true, act: () => { C.learn(ID); say('學會了菜譜：雲夢團圓席'); tryq(() => H.place.snd('done')); return dlg('秦娘子愣了一下，笑了。「我娘也是這麼說的。」她把方子抄給你，一個字一個字吹乾了墨，「拿去，不收錢。哪天你擺了這一桌，記得，先等人到齊再開動。」\n（學會《雲夢團圓席》，回家在灶房做。）', [{ label: '還有別的事', act: back }, leave('告辭')]); } },
    { label: '火候', act: () => dlg('「火候是廚子的事，不是客人的事。」秦娘子敲敲算盤，「再想想。」', [{ label: '再答一次', act: back }, leave('回去想想')]) }]) });
};
const FT = H.feast = { ok: () => TL().has(ID) > 0 && H.data('cook').feast !== day() && V.list.some(g => g.st !== 'go') };
FT.serve = function () {
  if (!FT.ok()) return null; const L = V.list.filter(g => g.st !== 'go'); if (!C.eat(ID)) return null; H.data('cook').feast = day(); let up = 0; for (const g of L) { if (tryq(() => XX.saga.addBond(g.p.name, null, 'feast')) > 0) up++; g.tea = 1; } const M = H.mate, live = M && M.act && M.living(); if (live && M.data().meal !== day()) { M.data().meal = day(); XX.daolv.addAff(M.id(), null, 'feast'); XX.emit('mateMeal', M.id()); } H.save(true); XX.emit('homeFeast', L.length); return { n: L.length, up, mate: live ? M.name() : '' };
};
if (Array.isArray(XX.EVENTS)) XX.EVENTS.push('homeFeast');
const W = { 沈嬸: '「這麼一大桌！」沈嬸先替每個人都盛了飯，最後才坐下，「我數過了，一個都沒少。」', 許大娘: '「好啊！這菜我認得，是我家那塊地的脾氣！」許大娘的筷子快得看不見。', 蘇清荷: '蘇清荷每樣都嘗了一小口，眼睛越來越彎。「都好。連鹽都放對了。」她很羨慕地說。', 林岫: '林岫坐在最靠邊的位子，被大家一人一筷，碗堆成了小山。「……太多了。」她沒有放下碗。', 田七: '「我可以每樣都吃嗎？」田七小聲問。所有人都說可以。他低頭扒飯，很久沒有抬頭。', 梅婆婆: '「我吃得慢，你們別等我。」梅婆婆說。結果每個人都放慢了筷子。', 柳拂衣: '柳拂衣把米粒排在欄杆上，雀兒站成一排。「牠們也算一桌。」', 墨長老: '「老夫吃過三次團圓席。」墨長老慢慢地說，「第一次，是師父還在的時候。」他舉起杯子，「這是第四次。好。」' };
V.extra = function (g, c, menu) { if (!TL().has(ID) || !C.taught(ID)) return; const did = H.data('cook').feast === day(); c.push({ label: '開席請客', pri: !did, disabled: did, reason: did ? '今天開過席了' : '', note: did ? '' : '和每位客人一起吃飯', act: () => { const n = V.list.length, r = FT.serve(); if (!r) return menu(g, '「……」'); void n; return menu(g, (W[g.p.name] || '「好豐盛的一桌！」') + '\n（' + r.n + ' 位客人' + (r.mate ? '和' + r.mate : '') + '一起坐下' + (r.up ? '，交情更深了' : '，吃得很飽') + '。）'); } }); };
})();
