// 99-hd-3-tiger-5-folk.js — 山君尋子（三）：陳老獵與鎮民的話，隨著事情一路變
//   不改任何人原本的對話：說完話的選項裡多一條「山君的事」，問完可以回到剛才的話。街上另有幾句飄過的閒談。
window.XX.onReady(function hdTigerFolk() {
const XX = window.XX, HT = XX.hdTiger, U = XX.ui; if (!HT || !HT.D || !HT.hint || !U || !U.talk) return;
const P = S.player, D = HT.D, WT = XX.world.town, tryq = (f, d) => { try { return f(); } catch (e) { return d; } }, HUNTER = '陳老獵';
const NAMES = new Set([HUNTER, '沈嬸', '沈族長', '秦師父', '阿武', '許掌櫃', '葉郎中', '吳貨郎', '阿蓮', '錢朝奉', '徐伯', '許大娘', '林大娘', '阿順', '老趙', '老船夫']);
// 事情走到哪一步：'' 還沒發生
const stage = HT.stage = () => { const d = D(); if (d.ph === 'wait') return d.run ? 'peace' : ''; if (d.ph === 'hunt') return d.run ? 'again' : 'h' + Math.min(5, d.n); return d.ph === 'rest' ? (d.days >= HT.cfg.rest - 1 ? 'thanks' : 'peace') : d.ph; };
const CHEN = {
  h0: '虎嘯？不是虎嘯岩那頭，那頭已經沒了。這一聲更沉，是從西邊深山過來的。老漢年輕時遠遠見過一頭，背上一道霜白，獵戶都叫牠「霜脊山君」。牠從不下山，怎麼會……',
  h1: '你同牠交過手了？傷著人沒有？……沒有。這就怪了。真要吃人的虎，不會大白天站在街口叫。',
  h2: '老漢去看過牠踩的印子。走走停停，繞著屋角、柴堆、竹簍打轉。那不是找食的走法。',
  h3: '你聽牠叫的那個調子，尾音往上揚。母鹿丟了小鹿，也是這麼叫的。老漢打了一輩子獵，這聲音聽得出來。',
  h4: '林子裡的狼和豬平日見了牠就躲，如今倒肯替牠出頭。獸類也曉得輕重。{少俠}，下手留幾分。',
  h5: '老漢想明白了。開春時我在西山見過牠的腳印，旁邊還有一行小的。現在，只剩大的了。',
  seek: '牠不打了，在林口坐著，是不是？牠是把這件事託給你了。小東西走不遠，留意軟毛、小腳印，還有牠啃過的東西。',
  bring: '找著了？好，好……快帶去林口。別讓牠等。',
  thanks: '老漢今早在林口看見兩行腳印，一大一小，往西邊去了。那副舊夾子是我年輕時埋的，忘了收。我已經把林子走了一遍，能起的都起了。',
  again: '又跑出來了？這小東西，腿長硬了，心也野了。大的又急得下了山。勞煩你，再跑一趟。',
  peace: '前幾日牠們就在林子邊上曬太陽，見了老漢也不躲。老漢把弓掛起來了，看看就好。'
};
const TOWN = {
  h0: ['山君下山了！這幾天把門閂好，孩子別放出去。', '白額山君不是已經……怎麼又來一頭？'], h1: ['牠從我門前走過去，看了我一眼，就走了。我腿軟了半天。', '你把牠打跑了？可牠怎麼沒傷人呢。'], h2: ['我那只空竹簍，叫牠翻過來又翻過去，什麼也沒拿。', '昨夜牠在西園那頭叫了半宿，聽得人心裡發酸。'],
  h3: ['晾在外頭的小衣裳，少了一件，又在巷口找著了，疊得好好的，只沾了幾根毛。', '虎子說，那老虎看他的時候，眼睛像他娘找他回家吃飯的時候。'], h4: ['有人說要請獵戶來圍牠，沈族長沒答應。', '牠又瘦了。唉，也不知道在找什麼。'], h5: ['牠是不是丟了孩子？', '我家那個走丟半個時辰，我把整條河都喊遍了。牠都喊了幾天了。'],
  seek: ['大老虎坐在林口，不吵也不鬧。真有小的，咱們也幫著留意。', '湖邊、西園、林口，都有人說看見過小腳印。'], bring: ['哎呀，這麼小一隻！快送回去。', '別叫虎子瞧見，他要跟著跑的。'],
  thanks: ['那天的事，鎮上都傳開了。{少俠}，多謝你沒有傷牠。', '虎子把那只啃壞的藤球收在枕頭底下，說是老虎的。'], again: ['小老虎又跑出來玩了？做爹娘的，真是操不完的心。', '這回大夥兒不怕了，只是牠一吼，瓦還是要掉。'], peace: ['傍晚往林子邊上看，運氣好，能看見一大一小。', '如今夜裡聽見虎嘯，反倒睡得踏實。']
};
const CHAT = { h0: ['剛才那聲音，是虎嘯嗎？', '山君下山了，快進屋！'], h1: ['牠沒咬人，真怪。', '那虎背上有一道白的。'], h2: ['牠把我的竹簍翻了一遍。', '昨夜又叫了半宿。'], h3: ['那叫聲，像在喊誰。', '牠連雞都沒叼一隻。'], h4: ['牠瘦了。', '到底在找什麼呢……'], h5: ['是不是丟了小的？', '聽得我心裡發酸。'], seek: ['小腳印？湖邊好像有。', '林口那頭坐著一隻大的。'], bring: ['看，小老虎！', '好小的一隻，快送回去。'], thanks: ['牠們回林子去了。', '總算團圓了。'], again: ['又走丟啦？', '別怕，牠是來找孩子的。'], peace: ['林子邊上那一大一小，你看見沒有？', '昨晚月亮底下有兩個影子。'] };
const hash = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
HT.lineOf = name => { const s = stage(); if (!s) return ''; if (name === HUNTER) return CHEN[s] || ''; const L = TOWN[s]; return L ? L[hash(name) % L.length] : ''; };
function ask(d) {
  const s = stage(), n = d.name, t = HT.lineOf(n), back = { label: '回到剛才的話', act: () => d, leave: true }, more = (s === 'seek' || s === 'bring') && { label: '該往哪裡找', act: () => ({ seal: d.seal, name: n, title: d.title, text: HT.hint() || '再四處看看。', choices: [back] }) };
  return { seal: d.seal, name: n, title: d.title, text: t, choices: [more, back].filter(Boolean) };
}
// 只在一段話的開頭加一條；沒有得選、正在打、已經加過的都不動
const talk0 = U.talk; U.talk = function (d) {
  try { if (d && typeof d === 'object' && !d._hd && !d.fight && NAMES.has(d.name) && Array.isArray(d.choices) && d.choices.length && d.choices.length < 6 && stage() && !HT.film) { d._hd = 1; const c = { label: stage() === 'peace' || stage() === 'thanks' ? '那一大一小' : '山君的事', small: 1, _hd: 1, act: () => ask(d) }, L = d.choices.slice(); L.splice(L.length > 1 ? L.length - 1 : 1, 0, c); d.choices = L; } } catch (e) { XX.logErr('hdTiger.talk', e); } return talk0.apply(this, arguments);
};
// 街上的閒談：主角身邊的人偶爾飄過一句
let t = 14; XX.reg('tick', function hdTigerChat(dt) {
  if (!(dt > 0) || XX.state !== 'play' || (t -= dt) > 0) return; t = 11 + Math.random() * 12; const s = stage(), L = CHAT[s], R = XX.react; if (!L || !R || HT.film || !HT.near(P.x, P.z) || XX.interior && XX.interior.active || (s === 'peace' && Math.random() < .75) || U.talkOpen && U.talkOpen()) return;
  if (HT.ev && HT.ev.st === 'fight') return; tryq(() => R.gather(R.list)); let b = null, bd = 13; for (const p of R.list) { if (p.cls !== 'mortal' || p.st && p.st !== 'idle') continue; const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < bd && d > 1.5 && Math.abs(p.y - P.y) < 3 && Math.random() < .6) { bd = d; b = p; } } if (b) { const q = b.rx || b; tryq(() => U.floatText(q.x, q.y + 2.6 * (b.child ? .72 : 1), q.z, L[(Math.random() * L.length) | 0], '#f3e6c4', .84)); } else t = 4;
}, 'hdTigerChat'); void WT;
});
