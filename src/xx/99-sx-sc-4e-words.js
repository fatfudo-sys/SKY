// 99-sx-sc-4e-words.js — 〈獸潮〉路過聽見的話：走近校場裡、牆頭上的人，他們自己會說一句。每句一輪只說一次（記在 SC.bag().said），不停住你、不搶別人的話。
//   獸不是壞的：受傷的人說的也是「擠的」「撞的」。說明：docs/modules/fuben-shouchao.md 第 10 節
const XX = window.XX, MD = XX && XX.modi, SC = XX && XX.shouchao, W = XX && XX.wangu; if (!MD || !MD.floor || !SC || !W) return;
const P = S.player, hyp = Math.hypot, V = () => SC.waves || {}, calm = () => !V().ph || V().ph === 'idle' || V().ph === 'ready' && V().t > 5, done = () => V().ph === 'done' && V().end == null;
const NM = n => () => { const f = SC.named && SC.named.by[n]; return f && !f.hide ? [f.fx, f.fz, f.fy] : null; };
/** [代號, 誰, 那句話, 在哪（x, z, 高）或函式, 多近, 什麼時候] */
const L1 = [
  ['w_hurt', '傷兵', '「不是咬的，是擠的。\n牠們連看都沒看我一眼。」', [-16.6, -50.6, 0], 4.6, calm],
  ['w_aid', '醫官', '「藥包一半給人，一半綁在箭上。\n睡一覺就好，獸也一樣。」', [-11.8, -50.8, 0], 3.4, calm],
  ['w_fire', '守軍', '「我數過腳印。\n大的走外頭，小的走裡頭。」', [15.8, -40.2, 0], 4.2, calm],
  ['w_tiger', '虎嘯天', '「我在谷裡住了二十年，\n沒見過牠們這樣跑。」', NM('虎嘯天'), 4.2, () => calm() && (V().w || 0) < 2],
  ['w_stone', '石破天', '「這一段歸我。\n你去顧東邊！」', NM('石破天'), 5, calm],
  ['w_bow', '弩手', '「一架要兩個人拉。\n你一個人就轉得動？」', [21.4, -14.4, 12], 4, () => calm() && (V().w || 0) >= 1],
  ['w_gate', '守軍', '「門還熱著。\n牠們剛剛就貼在後面喘。」', [0, -23.4, 0], 6, () => calm() && (V().w || 0) >= 2],
  ['w_open', '韓鎮', '「鼓在谷裡，一共三面。\n破了鼓，牠們就認得路回家。」', NM('韓鎮'), 9, done]
];
const L2 = [
  ['x_tiger', '虎嘯天', '「狼和豕怕那個鼓聲。\n鼓一破，牠們自己會走。」', NM('虎嘯天'), 6, () => !MD.run.done.has('v1')],
  ['x_king', '虎嘯天', '「……牠在哭。你聽。」', NM('虎嘯天'), 9, () => MD.run.done.has('piper') && !MD.run.done.has('king') && !(SC.foe && SC.foe.king && SC.foe.king() && SC.foe.king().scB && SC.foe.king().scB.live)]
];
let t = 0; const words = SC.words = { L1, L2 };
const near = q => { const s = MD.live, a = typeof q[3] === 'function' ? q[3]() : q[3]; return !!a && hyp(P.x - s.x - a[0], P.z - s.z - a[1]) < q[4] && Math.abs(P.y - s.y - (a[2] || 0)) < 3; };
for (const f of [1, 2]) MD.floor('shouchao', f, { enter() { t = 4; }, tick(dt, run) { if ((t -= dt) > 0) return; t = .5; if (W.saying || run.past || XX.player.dead || W.busy() || XX.enemies.some(e => e.alive && e.md && e.aggro) || SC.bow && SC.bow.cur >= 0) return; const bag = SC.bag(); if (f === 1 && !(bag && bag.said.includes('come'))) return; for (const q of f === 1 ? L1 : L2) if (q[5]() && near(q) && SC.once(q[0], q[1], q[2])) { t = 7; return; } } });
// 牆上的兵看見獸翻上來時喊的話：城裡那一套（「妖怪」「殺人」）不合這一夜，換成守關的人會喊的
const CRY = ['「牆上來了一隻！」', '「趕下去就好，別傷牠！」', '「蹲低！護著弦！」', '「往左讓！讓牠過去！」', '「{大俠}，這邊！」', '「牠也在發抖……」'];
XX.onReady(() => { if (XX.react) XX.react.criesIn = () => MD.run && MD.run.F.dun.id === 'shouchao' ? CRY : null; }, 'shouchao:cries');
void words;
