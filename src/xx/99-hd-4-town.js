// 99-hd-4-town.js — 田鼠鬧秋、比獵兔、山君尋子放在同一個鎮上：不同時發生，並在鏢局告示上各貼一張紙條
//   比試中與結算時：山君、闖鎮的小妖物都不來；等著的時間照走，比完至少再隔 CALM 秒才輪到牠
//   山君在鎮外、或小虎正跟著走：兩個小活動先不開，地圖記號與「！」一併收起（XX.hd.held）
window.XX.onReady(function hdTown() {
const XX = window.XX, HD = XX.hd, HT = XX.hdTiger, TL = XX.townLife, CALM = 40; if (!HD) return;
const on = () => !!HD.cur || HD.carding, tiger = HT && HT.D && HT.why;
if (tiger) {
  const w0 = HT.why, s0 = HT.start;
  HT.why = function (soft) { return on() ? '鎮上比試' : w0.apply(this, arguments); };
  HT.start = function () { return on() ? '鎮上比試' : s0.apply(this, arguments); };
  HD.hold.push(() => { if (HT.film) return '眼下正有要緊的事。'; if (HT.ev) return '山君還在鎮外徘徊。'; return HT.D().ph === 'bring' ? '得先把小虎送回山君身邊。' : ''; });
  XX.on('hdEnd', () => { const d = HT.D(); if ((d.ph === 'wait' || d.ph === 'hunt') && d.left < CALM) { d.left = CALM; HT.keep(); } });
}
const I = XX.intrude; if (I && I.why) { const w0 = I.why; I.why = function () { return on() ? '鎮上比試' : w0.apply(this, arguments); }; }

// ---- 告示：說完差事，底下另有幾張紙條；只在剛翻開的時候唸 ----
const BEAST = { hunt: '青冥林有山君下山，在鎮外徘徊尋物。見著了莫慌，也莫逼近。', seek: '山君守在林口不走，想是丟了幼崽。見到小腳印、軟毛的，請告訴{少俠}。', bring: '小虎找著了。請各家讓開路，叫牠平安回林口去。' };
const notes = HD.notes = () => {
  const L = []; if (HD.open()) { if (HD.mole && HD.mole.ripe()) L.push('何老爹：東畈靈米熟了，田鼠鬧得兇。誰來幫手趕一陣，送米送錢。'); L.push('東郊草坡比獵兔，九十息見高下。'); }
  const t = tiger && BEAST[HT.D().ph]; if (t) L.push(t); return L;
};
const U = XX.ui, t0 = U && U.talk; if (t0 && TL) {
  let shut = true; U.talk = function (d) {
    try { const b = d && d.id === 'noticeboard'; if (b && (shut || !(U.talkOpen && U.talkOpen()))) { const L = notes(); if (L.length) d.text += '\n\n旁邊另貼著紙條：\n' + L.map(s => '「' + s + '」').join('\n'); } shut = !b; } catch (e) { XX.logErr('hd.board', e); } return t0.apply(this, arguments);
  }; for (const k in t0) U.talk[k] = t0[k];
}
HD.town = { CALM, on };
});
